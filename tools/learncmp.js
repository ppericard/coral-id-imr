// The paired comparison of two learnsim runs (rule L11; docs/LEARNING.md "Validating a learning change"): reads two
// tools/learnsim.js --out files made on the same seeds (before and after a change), pairs their runs by (profile, seed)
// and judges every guardrail of LEARNING.md's table at the checkpoints both files reach, and the primary measure the PR
// declared before running. Offline, reads two files, writes nothing but --json.
//
//   node tools/learncmp.js before.json after.json [--primary hard@300:down] [--cost met@100:-3,know@300:-0.03]
//                          [--looks 1] [--subject coral|fish] [--json out.json]
//   node tools/learncmp.js --list            the measures and the guardrails, their margins and checkpoints
//
// --primary MEASURE@CHECKPOINT:up|down: the one primary measure, its checkpoint and its direction (rule L11). Tested
// pooled over the profiles with a stratified sign-flip test on the (profile, seed) pairs: each pair's difference after -
// before divided by its profile's root mean square difference (so a profile with a large spread does not outweigh the
// others; a scale that a sign flip leaves unchanged keeps the test exact: the statistics study §3.2 standardises by the
// profile's spread), T their sum, p two-sided over every sign pattern up to 20 pairs, else 100,000 draws from a fixed
// seed. Clear when p <= 0.05 / looks and T goes the declared way. Only then, per profile:
// the paired t's two-sided p, Holm over the profiles.
// --cost MEASURE@CHECKPOINT:BOUND,...: a cost the change is expected to bring, declared before running (rule L11): that
// guardrail is judged against the accepted bound (signed, on the side of harm) instead of its margin, and says so.
// --looks K: the looks declared before running (rule L11, progressive): each look reads the one-sided bound at
// 1 - 0.10 / K and the primary at 0.05 / K (Bonferroni). Default 1: 90% bounds, the primary at 0.05.
// --subject: only for files written before learnsim recorded it (the corals' units met keep their margin of 2 genera).
// Breaks (learnsim --breaks): the measures of kind 'break' (cbLen, cbLong, cbRight, afterRight, held,
// holdAfter, open15) are read after each break both files took, per profile, with their one-sided bounds either side
// (no margin is set for them); one of them may be the primary (--primary cbLen@1d:down).
//
// Guardrails (GUARDRAILS below, LEARNING.md's table): per guardrail, checkpoint and profile, the paired difference after
// - before over the seeds, its one-sided bound on the side of harm (paired t on n - 1 degrees of freedom), and the
// verdict: held when the bound stays inside the margin, breached when the mean itself crosses it, unclear otherwise
// (one step up, rule L11). A guardrail no measure of these files reads is listed as not measured. r: the correlation of
// before and after over the seeds (near 0, the pairing bought nothing: the study §3.1).
const fs = require('fs');
const {signFlip, tQuantile, tCdf} = require('./abilityeval.js');
const {holm} = require('./fieldeval.js');
const C = require('../core.js');

const num = x => typeof x === 'number' && isFinite(x),
  mean = v => (v.length ? v.reduce((a, x) => a + x, 0) / v.length : NaN),
  sd = v => {
    const m = mean(v);
    return v.length > 1 ? Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / (v.length - 1)) : NaN;
  };
// The checkpoint row of a run (learnsim rows: {q, ...} at each checkpoint).
const rowAt = (run, cp) => (run.rows || []).find(r => r.q === cp) || null;
// Mean over the units met at a checkpoint of bar - D* (learnsim's field row f: gs the bar shown, ds the judge's D*).
const overOf = f => {
  if (!f || !f.gs || !f.ds) return null;
  const ks = Object.keys(f.gs).filter(g => num(f.gs[g]) && num(f.ds[g]));
  return ks.length ? mean(ks.map(g => f.gs[g] - f.ds[g])) : null;
};
// The share of photos under ease 4 among the questions 1..cp on a unit under Open Water (learnsim preOW: per question
// [1 if under Open Water, the lowest judged ease shown, 0 for none]); a photo with no judged ease is never one of them
// (model.js RARE). None when no photo of the run has a judged ease (the corals).
// The units at a level at a checkpoint, every kind but the corals' bonus genera (learnsim rows kinds: {kind: {ow, adv}}).
const levels = (run, cp, k) => {
  const K = (rowAt(run, cp) || {}).kinds;
  return K ? Object.entries(K).reduce((t, [kd, o]) => t + (kd === 'bonus' ? 0 : o[k] || 0), 0) : null;
};
// The answer at which the first unit (the corals' bonus genera left out) reached Open Water; none if no unit did.
const firstOW = run => {
  const A = Object.entries(run.owAt || {})
    .filter(([g]) => (run.kinds || {})[g] !== 'bonus')
    .map(([, a]) => a);
  return A.length ? Math.min(...A) : null;
};
// Answers on photos under ease 4 (judged), whatever the unit's level, and answers per distinct photo shown, questions 1..cp.
const hardAnswers = (run, cp) => {
  const P = (run.preOW || []).slice(0, cp);
  return P.some(x => x[1] > 0) ? P.filter(x => x[1] > 0 && x[1] < 4).length : null;
};
const perPhoto = (run, cp) => {
  const E = (run.expo || []).slice(0, cp),
    n = E.reduce((t, e) => t + e.length - 2, 0),
    u = new Set(E.flatMap(e => e.slice(2))).size;
  return u ? n / u : null;
};
// The one draw's measures (REE-245; the rated world's per-question true success zq and the aim za then, tools/ratedworld.js):
// zone, the mean |q - a| over questions 1..cp (how far the true chance of a right answer sits from the aim, either way), and
// tooHard, the share of those questions a player more likely gets wrong than right (q < 0.5). q is what the simulated learner
// does (it guesses among every choice shown); zoneK and tooHardK read the same questions with the engine's guess rate (1 / k,
// the plausible choices: zk), the design's own wording, as a sensitivity. None for a file without them.
const zqOf = (run, cp, f = 'zq') => {
  const Q = (run[f] || []).slice(0, cp),
    A = (run.za || []).slice(0, cp);
  return Q.length && Q.length === A.length ? {Q, A} : null;
};
const zone = (run, cp, f) => {
  const z = zqOf(run, cp, f);
  return z ? z.Q.reduce((t, q, i) => t + Math.abs(q - z.A[i]), 0) / z.Q.length : null;
};
const tooHard = (run, cp, f) => {
  const z = zqOf(run, cp, f);
  return z ? z.Q.filter(q => q < 0.5).length / z.Q.length : null;
};
// Photos rated per 1,000 answers (Pierre, 2026-11-24 14:47: the draw must keep favouring the rating of photos; direction
// up), read on the players of one seed pooled, as a small population in one world: each photo's answers over the profiles'
// runs, counted up to RATE.N (model.js PDIFF.W: the answers' weight that equals the judged ease's prior), summed and divided
// by RATE.N (a photo's worth of rating), per 1,000 answers of the pooled runs. A draw that spreads its first answers over
// more photos gathers more; one that returns to the same easy photos gathers less.
const RATE = {N: 5};
const ratedOf = (runs, cp) => {
  const n = new Map();
  let a = 0;
  for (const r of runs) {
    const E = (r.expo || []).slice(0, cp);
    if (E.length < cp) return null;
    a += E.length;
    E.forEach(e => e.slice(2).forEach(f => n.set(f, (n.get(f) || 0) + 1)));
  }
  let t = 0;
  n.forEach(c => (t += Math.min(c, RATE.N)));
  return a ? (1000 * t) / RATE.N / a : null;
};
// The share of questions 1..cp showing a colony (observation) or a photo already shown in the NEAR - 1 questions before it
// (model.js SEENQ: no photo twice in a few questions; NEAR = model.js RECENT).
const NEAR = 10;
const nearRep = (run, cp) => {
  const E = (run.expo || []).slice(0, cp);
  if (!E.length) return null;
  const k = E.filter((e, i) => E.slice(Math.max(0, i - NEAR + 1), i).some(x => x[1] === e[1] || x.slice(2).some(f => e.includes(f, 2)))).length;
  return k / E.length;
};
// The share of answers 1..cp on the fish scientific genera (kind genus in a run whose slate is families: learnsim kinds),
// the measure of "families met first"; none for the corals, whose slate units are genera.
const genShare = (run, cp) => {
  const K = run.kinds || {},
    E = (run.expo || []).slice(0, cp);
  return Object.values(K).includes('family') && E.length ? E.filter(e => K[e[0]] === 'genus').length / E.length : null;
};
// The photo variants on their unit's mastery (model.js varKind, varF): learnsim preOW's third,
// fourth and fifth fields, 1 if a photo shown had a judged phase, the answers its unit had before the question, and the
// variant kind shown (0 none, 1 an early-class juvenile, 2 another juvenile, 3 a late-class one, 4 a sex or colour phase;
// model.js VAR_KINDS). phEarly: the share of questions with a phase photo among those asked in a unit's first PHN
// answers; phLate: the same once the unit had 2 PHN answers or more; phAns: the questions that showed one, 1..cp;
// phEasy and phOther: phEarly for the early-class juveniles, and for every other variant (the levels study's criteria 2
// and 3, docs/reviews/2026-11-17-levels-and-shares-study.md §6). None for a file without these fields or with no phase
// photo anywhere in the run.
const PHN = 10;
const phRows = (run, cp, n = 4) => {
  const P = (run.preOW || []).slice(0, cp);
  return P.length && P.every(x => x.length >= n) ? P : null;
};
const phShare = (run, cp, inWin, has = x => x[2], n = 4) => {
  const P = phRows(run, cp, n),
    W = P ? P.filter(x => inWin(x[3])) : [];
  return W.length ? W.filter(has).length / W.length : null;
};
const phEarly = (run, cp) => phShare(run, cp, m => m < PHN),
  phLate = (run, cp) => phShare(run, cp, m => m >= 2 * PHN),
  phEasy = (run, cp) => phShare(run, cp, m => m < PHN, x => x[4] === 1, 5),
  phOther = (run, cp) => phShare(run, cp, m => m < PHN, x => x[4] > 1, 5),
  phAns = (run, cp) => {
    const P = phRows(run, cp);
    return P ? P.filter(x => x[2]).length : null;
  };
// The fish species level: the families at Advanced (kind family: the slate's), the measure of "the
// families' pace not slowed" while species share the draw; the share of answers 1..cp on the species units. None for the
// corals (no unit of either kind).
const famAdv = (run, cp) => {
  const K = (rowAt(run, cp) || {}).kinds;
  return K && K.family ? (K.family.adv ?? null) : null;
};
// The fish scientific genera at Advanced (kind genus), the level the species by their scientific names take their
// questions from (docs/reviews/2026-11-18-species-step2-plan.md §4); the share of answers 1..cp on those species (kind
// species:sci, learnsim kinds). None for the corals.
const genAdv = (run, cp) => {
  const K = (rowAt(run, cp) || {}).kinds;
  return K && K.family ? ((K.genus || {}).adv ?? 0) : null;
};
const sciShare = (run, cp) => {
  const K = run.kinds || {},
    E = (run.expo || []).slice(0, cp);
  return Object.values(K).includes('family') && E.length ? E.filter(e => K[e[0]] === 'species:sci').length / E.length : null;
};
const spShare = (run, cp) => {
  const K = run.kinds || {},
    E = (run.expo || []).slice(0, cp);
  return Object.values(K).includes('family') && E.length ? E.filter(e => K[e[0]] === 'species').length / E.length : null;
};
// A level opens in a group (rule L4; the rated world's uo, per question: 1 when a question below the base level, among
// choices, names a unit never opened as a wrong choice, 0 when not, null for the others): unopen, their share among the
// questions 1..cp below the base (none for a file without uo or with no such question); firstGen, firstSp, the question
// that first asked a fish scientific genus, a species (by its common or its scientific name).
const unopen = (run, cp) => {
  const U = (run.uo || []).slice(0, cp).filter(x => x !== null && x !== undefined);
  return U.length ? U.filter(x => x).length / U.length : null;
};
const firstOf = (run, kinds) => {
  const K = run.kinds || {},
    i = Object.values(K).includes('family') ? (run.expo || []).findIndex(e => kinds.includes(K[e[0]])) : -1;
  return i < 0 ? null : i + 1;
};
const hardShare = (run, cp) => {
  const P = (run.preOW || []).slice(0, cp);
  if (!P.length || !P.some(x => x[1] > 0)) return null;
  const U = P.filter(x => x[0]);
  return U.length ? U.filter(x => x[1] > 0 && x[1] < 4).length / U.length : null;
};
// A run's record of one break (learnsim --breaks: per run, breaks [{brk, cbLen, cbOk, held, after, afterOk, holdAfter,
// opens, ...}], each break from the same first session); none when the run did not take that break.
const brkOf = (run, b) => (run.breaks || []).find(x => x.brk === b) || null;
// learnsim's cap on the questions of one break, the comeback and the --after questions together (tools/learnsim.js,
// "Breaks"): a break that reached it may have fewer --after questions than asked.
const BRK_CAP = 200,
  cut = x => (x.cbLen || 0) + (x.after || 0) >= BRK_CAP;
const brkGet = f => (r, b) => {
  const x = brkOf(r, b);
  return x ? f(x) : null;
};
// Every measure learncmp reads, each a function of (run, checkpoint) giving a number or null. kind: 'row' at a learnsim
// checkpoint, 'window' over the questions 1..checkpoint, 'run' over the whole run (checkpoint 'run'), 'break' after a
// learnsim --breaks break (checkpoint its name: 1d, 3d, 1w...). dg: digits.
const MEASURES = {
  know: {
    label: 'True knowledge (D*, or knowSlate in the app world)',
    kind: 'row',
    dg: 3,
    get: (r, cp) => {
      const w = rowAt(r, cp);
      return w ? (num(w.dStar) ? w.dStar : num(w.knowSlate) ? w.knowSlate : null) : null;
    }
  },
  over: {label: 'E = bar - D*, units met', kind: 'row', dg: 3, get: (r, cp) => overOf((rowAt(r, cp) || {}).f)},
  met: {label: 'Units met', kind: 'row', dg: 1, get: (r, cp) => (rowAt(r, cp) || {}).met ?? null},
  // Units learned (s.mx: the mastery exam passed; learnsim and the rated world's rows).
  learned: {label: 'Units learned (exam passed)', kind: 'row', dg: 1, get: (r, cp) => (rowAt(r, cp) || {}).learned ?? null},
  hard: {label: 'Share under ease 4 before Open Water', kind: 'window', dg: 3, get: hardShare},
  right: {label: 'Right % since the previous checkpoint', kind: 'row', dg: 1, get: (r, cp) => (rowAt(r, cp) || {}).right ?? null},
  prog: {label: "The app's progress %", kind: 'row', dg: 1, get: (r, cp) => (rowAt(r, cp) || {}).prog ?? null},
  thErr: {label: '|Elo - logit(know)|, units met', kind: 'row', dg: 3, get: (r, cp) => (rowAt(r, cp) || {}).thErr ?? null},
  // The levels and the score (learnsim rows' kinds, score, plateau; the run's owAt, c3).
  score: {label: 'The global score as shown', kind: 'row', dg: 1, get: (r, cp) => ((rowAt(r, cp) || {}).score || {}).pct ?? null},
  entries: {label: 'Score component: Entries', kind: 'row', dg: 3, get: (r, cp) => ((rowAt(r, cp) || {}).score || {}).entries ?? null},
  credit: {label: 'Score component: credit', kind: 'row', dg: 3, get: (r, cp) => ((rowAt(r, cp) || {}).score || {}).credit ?? null},
  firstOW: {label: 'Answers to the first unit at Open Water', kind: 'run', dg: 1, get: r => firstOW(r)},
  unitsOW: {label: 'Units at Open Water', kind: 'row', dg: 1, get: (r, cp) => levels(r, cp, 'ow')},
  unitsAdv: {label: 'Units at Advanced', kind: 'row', dg: 1, get: (r, cp) => levels(r, cp, 'adv')},
  plateau: {label: 'Longest plateau of the shown score', kind: 'run', dg: 0, get: r => ((r.rows || []).slice(-1)[0] || {}).plateau ?? null},
  c3: {label: 'Answer at which circle 3 was met', kind: 'run', dg: 1, get: r => (r.c3 || {}).met ?? null},
  // Photo exposure (learnsim expo and preOW, questions 1..N): answers on photos under ease 4, answers per photo shown.
  hardAns: {label: 'Answers on photos under ease 4', kind: 'window', dg: 1, get: (r, cp) => hardAnswers(r, cp)},
  perPhoto: {label: 'Answers per photo shown', kind: 'window', dg: 3, get: (r, cp) => perPhoto(r, cp)},
  near: {label: `Share of questions showing a colony shown in the ${NEAR - 1} before`, kind: 'window', dg: 3, get: (r, cp) => nearRep(r, cp)},
  zone: {label: 'Zone: mean |true success - aim|, questions 1..N', kind: 'window', dg: 4, get: (r, cp) => zone(r, cp)},
  tooHard: {label: 'Questions more likely wrong than right (true success under 0.5)', kind: 'window', dg: 3, get: (r, cp) => tooHard(r, cp)},
  zoneK: {label: 'Zone on the engine\'s guess rate (1 / plausible choices)', kind: 'window', dg: 4, get: (r, cp) => zone(r, cp, 'zk')},
  tooHardK: {label: 'Too hard on the engine\'s guess rate', kind: 'window', dg: 3, get: (r, cp) => tooHard(r, cp, 'zk')},
  genShare: {label: 'Share of answers on the scientific genera (fish)', kind: 'window', dg: 3, get: (r, cp) => genShare(r, cp)},
  famAdv: {label: 'Families at Advanced (fish)', kind: 'row', dg: 1, get: (r, cp) => famAdv(r, cp)},
  spShare: {label: 'Share of answers on the species (fish)', kind: 'window', dg: 3, get: (r, cp) => spShare(r, cp)},
  genAdv: {label: 'Scientific genera at Advanced (fish)', kind: 'row', dg: 1, get: (r, cp) => genAdv(r, cp)},
  sciShare: {label: 'Share of answers on the species by their scientific names (fish)', kind: 'window', dg: 3, get: (r, cp) => sciShare(r, cp)},
  unopen: {label: 'Share of questions below the base naming a unit never opened', kind: 'window', dg: 3, get: (r, cp) => unopen(r, cp)},
  firstGen: {label: 'Question that first asked a scientific genus (fish)', kind: 'run', dg: 1, get: r => firstOf(r, ['genus'])},
  firstSp: {label: 'Question that first asked a species (fish)', kind: 'run', dg: 1, get: r => firstOf(r, ['species', 'species:sci'])},
  // The photo variants on their unit's mastery (phEarly, phLate, phEasy, phOther, phAns above).
  phEarly: {label: `Share of phase photos in a unit's first ${PHN} answers`, kind: 'window', dg: 3, get: phEarly},
  phLate: {label: `Share of phase photos once a unit has ${2 * PHN} answers`, kind: 'window', dg: 3, get: phLate},
  phEasy: {label: `Share of early-class juveniles in a unit's first ${PHN} answers`, kind: 'window', dg: 3, get: phEasy},
  phOther: {label: `Share of other variants in a unit's first ${PHN} answers`, kind: 'window', dg: 3, get: phOther},
  phAns: {label: 'Answers on phase photos', kind: 'window', dg: 1, get: phAns},
  // After a break (learnsim --breaks, --after N): the comeback and the N questions after it.
  cbLen: {label: 'Comeback questions after the break', kind: 'break', dg: 1, get: brkGet(x => x.cbLen)},
  cbLong: {label: 'Comebacks of 40 questions or more (a whole visit)', kind: 'break', dg: 2, get: brkGet(x => (x.cbLen >= 40 ? 1 : 0))},
  cbRight: {label: 'Right % during the comeback', kind: 'break', dg: 1, get: brkGet(x => (x.cbLen ? (100 * x.cbOk) / x.cbLen : null))},
  afterRight: {label: 'Right % in the questions after the comeback', kind: 'break', dg: 1, get: brkGet(x => (x.after ? (100 * x.afterOk) / x.after : null))},
  held: {label: 'Answers with no genus opening after the break (floor, comeback)', kind: 'break', dg: 1, get: brkGet(x => x.held)},
  // Counts over a window after the comeback: none when the window was cut (learnsim stops a break at
  // BRK_CAP questions in all, so a long comeback can leave fewer answers after it, and a count over less time is no pair).
  holdAfter: {label: 'Answers after the comeback with the opening hold on', kind: 'break', dg: 2, get: brkGet(x => (cut(x) ? null : x.holdAfter))},
  open15: {
    label: 'Genera opened on their cards in the first 15 answers after the comeback',
    kind: 'break',
    dg: 2,
    get: brkGet(x => (x.after < 15 ? null : (x.opens || []).filter(q => q <= 15).length))
  },
  // The sheet's photo ratings in the rated world's population (--app sheet, tools/ratedworld.js runPop): one value per
  // seed (the population shares them), at the checkpoints of the players' answers; harm: +1 when higher is worse.
  rateErr: {label: 'Photo rating error against the truth (centred RMS, photos answered)', kind: 'pop', dg: 4, harm: 1, get: (p, cp) => popAt(p, cp, 'err')},
  rateErrW: {label: 'Photo rating error, weighed by answers', kind: 'pop', dg: 4, harm: 1, get: (p, cp) => popAt(p, cp, 'errW')},
  rateCorr: {label: 'Correlation of the photo ratings with the truth', kind: 'pop', dg: 4, harm: -1, get: (p, cp) => popAt(p, cp, 'corr')},
  gdErr: {label: 'Genus offset error against the truth (centred RMS)', kind: 'pop', dg: 4, harm: 1, get: (p, cp) => popAt(p, cp, 'gdErr')}
};
// A population measure at a checkpoint (a pop record of runPop: at [{q, err, errW, corr, gdErr}]).
function popAt(p, cp, k) {
  const a = ((p && p.at) || []).find(x => x.q === cp);
  return a && num(a[k]) ? a[k] : null;
}
// The guardrails read on the players of one seed pooled (one value per seed, as the population measures): photos rated per
// 1,000 answers (ratedOf), must not fall by more than a twentieth (Pierre, 2026-11-24 14:47: the draw keeps favouring the
// rating of photos, even at a cost to the players now).
const SEED_GUARDRAILS = [{m: 'rated', label: 'Photos rated per 1,000 answers (the seed\'s profiles pooled)', cps: [300, 1000, 3000], harm: -1, abs: 0, rel: 0.05, dg: 2, get: ratedOf}];
// LEARNING.md "Guardrails and margins": harm -1 when lower is worse, +1 when higher is; the margin is abs, or rel times
// the before mean when larger ("the larger"); coralRel: the corals' own rel (units met: 2 genera, no relative margin).
const GUARDRAILS = [
  {m: 'know', cps: [300, 600, 1000, 3000], harm: -1, abs: 0.02},
  {m: 'over', cps: [300, 600, 1000, 3000], harm: 1, abs: 0.03},
  {m: 'score', cps: [1000, 3000], harm: -1, abs: 1},
  {m: 'firstOW', cps: ['run'], harm: 1, abs: 10, rel: 0.2},
  {m: 'unitsOW', cps: [300, 1000], harm: -1, abs: 2, rel: 0.05},
  {m: 'plateau', cps: ['run'], harm: 1, abs: 0, rel: 0.2},
  {m: 'hard', cps: [300, 1000], harm: 1, abs: 0.05},
  // The one draw's guardrails (REE-245, Pierre 2026-11-24 14:47 «oui» to replacing `hard` by them): questions the player more
  // likely misses than gets right, two in 100, the scale of `know`'s margin; a recent colony shown again, three in 100, a
  // little over one a session; answers per photo shown, a twentieth more on the photos already shown.
  {m: 'tooHard', cps: [300], harm: 1, abs: 0.02},
  {m: 'near', cps: [300, 1000], harm: 1, abs: 0.03},
  {m: 'perPhoto', cps: [300, 1000, 3000], harm: 1, abs: 0, rel: 0.05},
  {m: 'met', cps: [100, 300], harm: -1, abs: 2, rel: 0.05, coralRel: 0},
  // The fish families' pace at Advanced (not slowed by the species level), with the margin of the units at Open Water;
  // not measured for the corals.
  {m: 'famAdv', cps: [300, 600, 1000, 3000, 10000], harm: -1, abs: 2, rel: 0.05}
];
// Also measured, no margin (exploratory unless a PR declares bounds for them before running): the right rate, the shares
// of answers on the fish scientific genera and on the species, the scientific genera at Advanced (the species step 2
// plan's primary, read with the families' margin in its PR, #1273: too spread out over seeds to stand as a guardrail),
// at each checkpoint both files reach, with the one-sided bounds either side.
const WATCH = {ms: ['right', 'zone', 'zoneK', 'tooHardK', 'genShare', 'spShare', 'genAdv', 'sciShare'], cps: [300, 600, 1000, 3000, 10000]};
// The margin's size for a guardrail on the before mean b (the larger of abs and rel x |b|).
function marginOf(g, b, subject) {
  const rel = subject === 'coral' && 'coralRel' in g ? g.coralRel : g.rel || 0;
  return Math.max(g.abs || 0, rel * Math.abs(num(b) ? b : 0));
}
// Paired statistics of before / after values (same order): n, the means, the mean difference, its spread and standard
// error, the before/after correlation r, and the one-sided bound at level conf on the side of harm (harm -1: the lower
// bound; +1: the upper), a paired t on n - 1 degrees of freedom.
function paired(B, A, harm, conf = 0.9) {
  const ix = B.map((b, i) => i).filter(i => num(B[i]) && num(A[i])),
    b = ix.map(i => B[i]),
    a = ix.map(i => A[i]),
    d = ix.map(i => A[i] - B[i]),
    n = d.length,
    md = mean(d),
    s = sd(d),
    se = n > 1 ? s / Math.sqrt(n) : NaN,
    t = n > 1 ? tQuantile(conf, n - 1) : NaN,
    sb = sd(b),
    sa = sd(a),
    r = n > 2 && sb > 0 && sa > 0 ? b.reduce((x, v, i) => x + (v - mean(b)) * (a[i] - mean(a)), 0) / (n - 1) / sb / sa : NaN;
  return {n, before: mean(b), after: mean(a), d: md, sd: s, se, r, bound: n > 1 ? md + harm * t * se : NaN, worse: d.filter(x => harm * x > 0).length};
}
// held / unclear / breached for a guardrail with margin size M on the side of harm (rule L11).
function verdict(p, harm, M) {
  if (!p.n) return 'not measured';
  if (harm * p.d > M) return 'breached';
  if (num(p.bound) && harm * p.bound <= M) return 'held';
  return 'unclear';
}
// The stratified sign-flip test of the primary (above): pairs [{profile, d}], two-sided p.
function stratSignFlip(pairs, {exact = 20, draws = 100000, seed = 1} = {}) {
  const by = {};
  pairs.forEach(x => (by[x.profile] = by[x.profile] || []).push(x.d));
  const rms = Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.sqrt(mean(v.map(x => x * x)))])),
    z = pairs.map(x => (rms[x.profile] > 0 ? x.d / rms[x.profile] : 0)),
    T = z.reduce((a, x) => a + x, 0),
    sf = signFlip(z, {exact, draws, seed});
  return {n: z.length, T, p: sf.p, exact: sf.exact, draws: sf.draws};
}
// MEASURE@CHECKPOINT (checkpoint a number, 'run', or a break's name for a 'break' measure: 30m, 8h, 1d, 1w, 1mo).
const BRK = /^\d+(?:\.\d+)?(?:mo|m|h|d|w)$/;
function parseAt(s) {
  const m = /^(\w+)@(\d+|run|\d+(?:\.\d+)?(?:mo|m|h|d|w))$/.exec(s || '');
  if (!m || !MEASURES[m[1]]) throw new Error(`bad measure ${s}: MEASURE@CHECKPOINT, MEASURE one of ${Object.keys(MEASURES).join(', ')}`);
  if ((MEASURES[m[1]].kind === 'break') !== BRK.test(m[2])) throw new Error(`bad measure ${s}: a break measure takes a break's name (1d), the others a number or run`);
  return [m[1], m[2] === 'run' ? 'run' : BRK.test(m[2]) ? m[2] : Number(m[2])];
}
const key = (m, cp) => `${m}@${cp}`;

// The two files compared: {settings, pairs, profiles, guardrails: [...], primary}.
function compare(B, A, {primary = null, costs = {}, looks = 1, subject = null} = {}) {
  const subj = A.subject || B.subject || subject;
  if (!subj) throw new Error('the files do not say their subject (learnsim before it recorded it): pass --subject coral or fish');
  const conf = 1 - 0.1 / looks,
    alpha = 0.05 / looks,
    idx = F => new Map((F.runs || []).map(r => [`${r.profile}:${r.seed}`, r])),
    IB = idx(B),
    IA = idx(A),
    keys = [...IB.keys()].filter(k => IA.has(k)),
    // The profiles in the file's own order (learnsim --profiles), then any other.
    profiles = [...new Set([...Object.keys(B.profiles || {}), ...keys.map(k => IB.get(k).profile)])].filter(p => keys.some(k => IB.get(k).profile === p)),
    only = [...IB.keys()].filter(k => !IA.has(k)).concat([...IA.keys()].filter(k => !IB.has(k)));
  // The settings that should match for a paired comparison (a change under test may differ on purpose: shown, not refused).
  const SET = ['subject', 'questions', 'seeds', 'seed0', 'learnerKind', 'tau', 'truth', 'stats', 'sheetv', 'world', 'dist', 'app', 'times', 'gap', 'draw', 'easeNoise'],
    differ = SET.filter(k => JSON.stringify(B[k] ?? null) !== JSON.stringify(A[k] ?? null)).map(k => `${k} ${JSON.stringify(B[k] ?? null)} / ${JSON.stringify(A[k] ?? null)}`);
  const reach = (F, m, cp) => {
    const M = MEASURES[m];
    if (cp === 'run') return M.kind === 'run';
    if (M.kind === 'break') return (F.runs || []).some(r => !!brkOf(r, cp));
    if (M.kind === 'window') return (F.questions || 0) >= cp;
    return M.kind === 'row' && (F.checkpoints || []).includes(cp);
  };
  const cell = (m, cp, harm, prof) => {
    const K = keys.filter(k => IB.get(k).profile === prof),
      g = MEASURES[m].get;
    return paired(
      K.map(k => g(IB.get(k), cp)),
      K.map(k => g(IA.get(k), cp)),
      harm,
      conf
    );
  };
  const guardrails = GUARDRAILS.map(G => {
    const M = MEASURES[G.m],
      cps = G.cps.filter(cp => reach(B, G.m, cp) && reach(A, G.m, cp));
    // A checkpoint counts as measured only where some profile has a valid pair: a measure every run gives null for
    // (coral photos with no judged ease, a file without preOW) is not measured, never "held".
    const at = (M.get ? cps : [])
      .map(cp => {
        const cost = costs[key(G.m, cp)],
          per = profiles.map(prof => {
            const p = cell(G.m, cp, G.harm, prof),
              Msize = num(cost) ? G.harm * cost : marginOf(G, p.before, subj);
            return {profile: prof, ...p, margin: G.harm * Msize, cost: num(cost), verdict: verdict(p, G.harm, Msize)};
          });
        return {cp, per};
      })
      .filter(a => a.per.some(x => x.n > 0));
    return {m: G.m, label: M.label, harm: G.harm, measured: at.length > 0, at};
  });
  // The seed-level guardrails (SEED_GUARDRAILS): per seed, the profiles' runs pooled in each file, over the seeds and profiles both
  // files hold whole, the paired difference, its one-sided bound and the verdict against the margin (a relative one on the
  // before mean).
  const bySeed = F => {
      const m = new Map();
      (F.runs || []).forEach(r => m.set(r.seed, [...(m.get(r.seed) || []), r]));
      return m;
    },
    SB = bySeed(B),
    SA = bySeed(A),
    seedGuards = SEED_GUARDRAILS.map(G => ({
      m: G.m,
      label: G.label,
      dg: G.dg,
      harm: G.harm,
      at: G.cps
        .filter(cp => (B.questions || 0) >= cp && (A.questions || 0) >= cp)
        .map(cp => {
          const S = [...SB.keys()].filter(k => SA.has(k) && profiles.every(p => SB.get(k).some(r => r.profile === p) && SA.get(k).some(r => r.profile === p))).sort((a, b) => a - b),
            pick = (M, k) => M.get(k).filter(r => profiles.includes(r.profile)),
            p = paired(S.map(k => G.get(pick(SB, k), cp)), S.map(k => G.get(pick(SA, k), cp)), G.harm, conf),
            Msize = marginOf(G, p.before, subj);
          return {cp, ...p, margin: G.harm * Msize, verdict: verdict(p, G.harm, Msize)};
        })
        .filter(x => x.n > 0)
    })).filter(G => G.at.length);
  // The population measures (both files from --app sheet): per seed, every checkpoint both reach, the paired difference,
  // its one-sided bound on the side of harm and the exact sign-flip over the seeds (two-sided).
  const pops = {},
    popIdx = F => new Map((F.pop || []).map(p => [p.seed, p])),
    PB = popIdx(B),
    PA = popIdx(A),
    seeds = [...PB.keys()].filter(k => PA.has(k)).sort((a, b) => a - b);
  if (seeds.length)
    Object.entries(MEASURES)
      .filter(([, M]) => M.kind === 'pop')
      .forEach(([m, M]) => {
        pops[m] = (A.checkpoints || [])
          .filter(cp => (B.checkpoints || []).includes(cp))
          .map(cp => {
            const b = seeds.map(k => M.get(PB.get(k), cp)),
              a = seeds.map(k => M.get(PA.get(k), cp)),
              p = paired(b, a, M.harm, conf),
              d = seeds.map((k, i) => (num(a[i]) && num(b[i]) ? a[i] - b[i] : null)).filter(num);
            return {cp, ...p, p: signFlip(d).p};
          });
      });
  let prim = null,
    primarySkipped = null;
  // An arm cut by the budget before any run finished (`cut`, no runs, no seeds: the file learnsim writes, or the
  // workflow's stub for a run killed at its limit) leaves no pair for any primary, population ones included: the
  // primary is not read, and the report says why. An arm with no `cut` mark and no shared seed still throws below.
  const emptyCut = [['before', B], ['after', A]].filter(([, F]) => F.cut && !(F.runs || []).length && !(F.pop || []).length).map(([side]) => side);
  if (primary && emptyCut.length) {
    primarySkipped = {m: primary.at[0], cp: primary.at[1], dir: primary.dir, sides: emptyCut};
    primary = null;
  }
  if (primary && MEASURES[primary.at[0]].kind === 'pop') {
    const [m, cp] = primary.at,
      dir = primary.dir === 'up' ? 1 : -1,
      M = MEASURES[m],
      P = seeds.map(k => ({seed: k, b: M.get(PB.get(k), cp), a: M.get(PA.get(k), cp)})).filter(x => num(x.b) && num(x.a)),
      d = P.map(x => x.a - x.b),
      sf = signFlip(d),
      T = d.reduce((t, x) => t + x, 0);
    if (!P.length) throw new Error(`${key(m, cp)}: no seed both files hold (--app sheet runs)`);
    prim = {m, cp, dir: primary.dir, label: M.label, alpha, pop: true, n: P.length, T, p: sf.p, exact: sf.exact, draws: sf.draws, way: d.filter(x => dir * x > 0).length, clear: sf.p <= alpha && dir * T > 0, ...paired(P.map(x => x.b), P.map(x => x.a), -dir, conf), per: []};
    primary = null;
  }
  if (primary) {
    const [m, cp] = primary.at,
      dir = primary.dir === 'up' ? 1 : -1,
      g = MEASURES[m].get;
    if (!g) throw new Error(`${m} is not in learnsim's files yet`);
    if (!(reach(B, m, cp) && reach(A, m, cp))) throw new Error(`${key(m, cp)}: a checkpoint the files do not both reach`);
    const P = keys
        .map(k => ({profile: IB.get(k).profile, b: g(IB.get(k), cp), a: g(IA.get(k), cp)}))
        .filter(x => num(x.b) && num(x.a))
        .map(x => ({...x, d: x.a - x.b})),
      sf = stratSignFlip(P),
      clear = sf.p <= alpha && dir * sf.T > 0;
    const per = profiles.map(prof => {
      const p = paired(
          P.filter(x => x.profile === prof).map(x => x.b),
          P.filter(x => x.profile === prof).map(x => x.a),
          -dir,
          conf
        ),
        tt = p.n > 1 ? (p.se > 0 ? p.d / p.se : p.d === 0 ? 0 : Math.sign(p.d) * Infinity) : NaN,
        pt = num(tt) ? 2 * (1 - tCdf(Math.abs(tt), p.n - 1)) : tt === 0 ? 1 : p.n > 1 ? 0 : NaN;
      return {profile: prof, ...p, way: P.filter(x => x.profile === prof && dir * x.d > 0).length, pt};
    });
    const ph = holm(per.map(x => x.pt));
    per.forEach((x, i) => {
      x.holm = clear ? ph[i] : null;
      x.clear = clear && ph[i] <= alpha && dir * x.d > 0;
    });
    prim = {m, cp, dir: primary.dir, label: MEASURES[m].label, alpha, ...sf, way: P.filter(x => dir * x.d > 0).length, clear, per};
  }
  // After the breaks both files took (learnsim --breaks): every break measure per break and profile, the paired difference
  // and its one-sided bounds at conf on either side (no margin: LEARNING.md sets none for them; a change declares which
  // side is its cost before running, rule L11).
  const brks = [...new Set(keys.flatMap(k => (IB.get(k).breaks || []).map(x => x.brk)))].filter(b => keys.some(k => brkOf(IA.get(k), b))),
    breaks = brks.map(b => ({
      brk: b,
      ms: Object.entries(MEASURES)
        .filter(([, M]) => M.kind === 'break')
        .map(([m]) => ({
          m,
          per: profiles.map(prof => {
            const lo = cell(m, b, -1, prof),
              hi = cell(m, b, 1, prof);
            return {profile: prof, ...lo, lo: lo.bound, hi: hi.bound, bound: undefined};
          })
        }))
    }));
  // Also measured (WATCH): the paired difference and its one-sided bounds either side, where some profile has a pair.
  const watch = WATCH.ms.flatMap(m =>
    WATCH.cps
      .filter(cp => reach(B, m, cp) && reach(A, m, cp))
      .map(cp => ({
        m,
        cp,
        per: profiles.map(prof => {
          const lo = cell(m, cp, -1, prof),
            hi = cell(m, cp, 1, prof);
          return {profile: prof, ...lo, lo: lo.bound, hi: hi.bound, bound: undefined};
        })
      }))
      .filter(x => x.per.some(p => p.n > 0))
  );
  // A file stopped by the 40-minute budget (tools/checkbudget.js, rule L11): its `cut`, kept to say so in the report.
  const cut = [['before', B.cut], ['after', A.cut]].filter(([, c]) => c).map(([side, c]) => ({side, ...c}));
  return {subject: subj, looks, conf, alpha, pairs: keys.length, profiles, only, differ, guardrails, seedGuards, primary: prim, primarySkipped, pops, seeds, breaks, watch, cut};
}

// The report, Markdown ready for a PR.
function report(R, nameB = 'before', nameA = 'after') {
  const f = (x, dg) => (num(x) ? (x >= 0 ? '+' : '') + x.toFixed(dg) : x === Infinity ? '+inf' : x === -Infinity ? '-inf' : '-'),
    v = (x, dg) => (num(x) ? x.toFixed(dg) : '-'),
    pv = p => (!num(p) ? '-' : p < 1e-3 ? p.toExponential(1) : p.toFixed(4)),
    L = [];
  L.push(`Paired comparison: ${nameB} -> ${nameA}, ${R.subject}, ${R.pairs} pairs (${R.profiles.join(', ')})`);
  L.push(`Looks declared: ${R.looks} (one-sided bounds at ${(100 * R.conf).toFixed(1)}%, the primary at ${R.alpha.toFixed(4)})`);
  (R.cut || []).forEach(c =>
    L.push(
      `**CUT (${c.side}): the run stopped at its ${c.budgetMin}-minute budget with ${c.done} of ${c.planned} runs.** Only the ${R.pairs} complete pairs are compared: a clear result stands, but a result short of the level's seeds is "the measure cannot tell", never read as no effect (rule L11).`
    )
  );
  if (R.primarySkipped) {
    const S = R.primarySkipped;
    L.push(
      `**Primary ${key(S.m, S.cp)}, ${S.dir}, not read: the ${S.sides.join(' and ')} arm was cut before any run finished, so no pair exists.** The measure cannot tell (rule L11): never read as no effect.`
    );
  }
  if (R.differ.length) L.push(`Settings that differ: ${R.differ.join('; ')}`);
  if (R.only.length) L.push(`Runs in one file only, left out: ${R.only.join(', ')}`);
  if (R.primary && R.primary.pop) {
    const P = R.primary,
      dg = MEASURES[P.m].dg;
    L.push('');
    L.push(`**Primary: ${P.label}, ${key(P.m, P.cp)}, ${P.dir}** (declared before running; one value per seed)`);
    L.push(
      `${v(P.before, dg)} -> ${v(P.after, dg)}, paired difference ${f(P.d, dg)} (sd ${v(P.sd, dg)}); exact sign-flip over the ${P.n} seeds: p ${pv(P.p)} two-sided, ${P.way} of ${P.n} seeds ${P.dir}: ` +
        (P.clear ? `**clear (${P.dir})**` : P.p <= P.alpha ? '**significant against the declared direction**' : 'no clear difference')
    );
  } else if (R.primary) {
    const P = R.primary,
      dg = MEASURES[P.m].dg;
    L.push('');
    L.push(`**Primary: ${P.label}, ${key(P.m, P.cp)}, ${P.dir}** (declared before running)`);
    L.push(
      `Pooled stratified sign-flip: T ${f(P.T, 2)}, p ${pv(P.p)} two-sided (${P.exact ? 'exact, ' + P.draws + ' patterns' : P.draws + ' draws'}), ${P.way} of ${P.n} pairs ${P.dir}: ` +
        (P.clear ? `**clear (${P.dir})**` : P.p <= P.alpha ? 'significant against the declared direction: no claim' : 'no clear difference')
    );
    L.push('');
    L.push('| Profile | Before -> after | Paired difference | Pairs ' + P.dir + ' | Paired t p | Holm | Verdict |');
    L.push('|---|---|---|---|---|---|---|');
    P.per.forEach(x =>
      L.push(
        `| ${x.profile} | ${v(x.before, dg)} -> ${v(x.after, dg)} | ${f(x.d, dg)} | ${x.way}/${x.n} | ${pv(x.pt)} | ${x.holm === null ? 'not tested (pooled not clear)' : pv(x.holm)} | ${x.clear ? 'clear' : x.holm === null ? '-' : 'no clear difference'} |`
      )
    );
  }
  L.push('');
  L.push(`**Guardrails** (one-sided ${(100 * R.conf).toFixed(1)}% bound of the paired difference on the side of harm; cell: before -> after, difference [bound], verdict)`);
  L.push('');
  L.push(`| Guardrail | At | Margin | ${R.profiles.join(' | ')} |`);
  L.push(`|---|---|---|${R.profiles.map(() => '---|').join('')}`);
  const bad = [],
    none = [];
  R.guardrails.forEach(G => {
    if (!G.measured) return none.push(G.label);
    const dg = MEASURES[G.m].dg;
    G.at.forEach(({cp, per}) => {
      const ms = [...new Set(per.map(x => f(x.margin, dg) + (x.cost ? ' (cost declared)' : '')))];
      L.push(
        `| ${G.label} | ${cp} | ${ms.length === 1 ? ms[0] : per.map(x => f(x.margin, dg)).join(' / ')} | ` +
          per
            .map(x => {
              if (x.verdict === 'not measured') none.push(`${G.label} at ${cp} for ${x.profile}`);
              else if (x.verdict !== 'held') bad.push(`${G.m}@${cp} ${x.profile}: ${x.verdict}`);
              return x.n ? `${v(x.before, dg)} -> ${v(x.after, dg)}, ${f(x.d, dg)} [${f(x.bound, dg)}] ${x.verdict}` : '-';
            })
            .join(' | ') +
          ' |'
      );
    });
  });
  (R.seedGuards || []).forEach(G => {
    L.push('');
    L.push(`**${G.label}** (one value per seed; before -> after, difference [one-sided ${(100 * R.conf).toFixed(1)}% bound on the side of harm], verdict)`);
    L.push('');
    L.push('| At | Seeds | Margin | Before -> after | Difference [bound] | Verdict |');
    L.push('|---|---|---|---|---|---|');
    G.at.forEach(x => {
      L.push(`| ${x.cp} | ${x.n} | ${f(x.margin, G.dg)} | ${v(x.before, G.dg)} -> ${v(x.after, G.dg)} | ${f(x.d, G.dg)} [${f(x.bound, G.dg)}] | ${x.verdict} |`);
      if (x.verdict !== 'held' && x.verdict !== 'not measured') bad.push(`${G.m}@${x.cp}: ${x.verdict}`);
    });
  });
  L.push('');
  L.push(
    bad.length
      ? `Not held: ${bad.join('; ')} (unclear: one step up; breached, or a cost not declared: to Pierre; rule L11).`
      : none.length
        ? 'Every guardrail cell measured is held (some are not measured: below).'
        : 'Every guardrail measured is held.'
  );
  if (none.length) L.push(`Not measured by these files: ${none.join('; ')}.`);
  if (R.watch && R.watch.length) {
    L.push('');
    L.push(`**Also measured** (cell: before -> after, paired difference [one-sided ${(100 * R.conf).toFixed(1)}% bounds either side]; no margin is set for these)`);
    L.push('');
    L.push(`| Measure | At | ${R.profiles.join(' | ')} |`);
    L.push(`|---|---|${R.profiles.map(() => '---|').join('')}`);
    R.watch.forEach(({m, cp, per}) => {
      const dg = MEASURES[m].dg;
      L.push(`| ${MEASURES[m].label} | ${cp} | ${per.map(x => (x.n ? `${v(x.before, dg)} -> ${v(x.after, dg)}, ${f(x.d, dg)} [${f(x.lo, dg)}, ${f(x.hi, dg)}]` : '-')).join(' | ')} |`);
    });
  }
  if (R.breaks && R.breaks.length) {
    L.push('');
    L.push(`**After a break** (cell: before -> after, paired difference [one-sided ${(100 * R.conf).toFixed(1)}% bounds either side]; no margin is set for these)`);
    R.breaks.forEach(({brk, ms}) => {
      L.push('');
      L.push(`| ${brk} | ${R.profiles.join(' | ')} |`);
      L.push(`|---|${R.profiles.map(() => '---|').join('')}`);
      ms.forEach(({m, per}) => {
        const dg = MEASURES[m].dg;
        L.push(`| ${MEASURES[m].label} | ${per.map(x => (x.n ? `${v(x.before, dg)} -> ${v(x.after, dg)}, ${f(x.d, dg)} [${f(x.lo, dg)}, ${f(x.hi, dg)}]` : '-')).join(' | ')} |`);
      });
    });
  }
  if (R.seeds && R.seeds.length) {
    L.push('');
    L.push(`**The sheet's photo ratings** (one value per seed, ${R.seeds.length} seeds; before -> after, paired difference [one-sided ${(100 * R.conf).toFixed(1)}% bound on the side of harm], exact sign-flip p two-sided)`);
    L.push('');
    L.push('| Measure | At | Before -> after | Difference [bound] | Seeds worse | p |');
    L.push('|---|---|---|---|---|---|');
    Object.entries(R.pops).forEach(([m, at]) => {
      const dg = MEASURES[m].dg;
      at.forEach(x => L.push(`| ${MEASURES[m].label} | ${x.cp} | ${v(x.before, dg)} -> ${v(x.after, dg)} | ${f(x.d, dg)} [${f(x.bound, dg)}] | ${x.worse}/${x.n} | ${pv(x.p)} |`));
    });
  }
  return L.join('\n');
}

function list() {
  const L = ['Measures (MEASURE for --primary and --cost; row: at a learnsim checkpoint, window: questions 1..N, run: the whole run, break: after a --breaks break, MEASURE@1d):'];
  Object.entries(MEASURES).forEach(([k, M]) => L.push(`  ${k.padEnd(8)} ${M.kind.padEnd(6)} ${M.label}${M.get ? '' : ' (not in the files yet)'}`));
  L.push('Guardrails (LEARNING.md "Guardrails and margins"):');
  GUARDRAILS.forEach(G =>
    L.push(
      `  ${G.m.padEnd(8)} at ${G.cps.join(', ')}; harm ${G.harm < 0 ? 'lower' : 'higher'}; margin ${G.abs || 0}${G.rel ? ` or ${100 * G.rel}% of the before mean, the larger` : ''}${'coralRel' in G ? ' (corals: ' + G.abs + ')' : ''}`
    )
  );
  SEED_GUARDRAILS.forEach(G =>
    L.push(`  ${G.m.padEnd(8)} at ${G.cps.join(', ')}; per seed, the profiles pooled; harm ${G.harm < 0 ? 'lower' : 'higher'}; margin ${100 * G.rel}% of the before mean (${G.label})`)
  );
  return L.join('\n');
}

module.exports = {
  MEASURES,
  GUARDRAILS,
  SEED_GUARDRAILS,
  RATE,
  ratedOf,
  zone,
  tooHard,
  WATCH,
  marginOf,
  paired,
  verdict,
  stratSignFlip,
  parseAt,
  compare,
  report,
  hardShare,
  overOf,
  levels,
  firstOW,
  hardAnswers,
  perPhoto,
  NEAR,
  nearRep,
  genShare,
  famAdv,
  genAdv,
  sciShare,
  spShare,
  unopen,
  firstOf,
  PHN,
  phEarly,
  phLate,
  phEasy,
  phOther,
  phAns
};

if (require.main === module) {
  const args = process.argv.slice(2),
    opt = k => {
      const i = args.indexOf('--' + k);
      return i >= 0 ? args[i + 1] : undefined;
    },
    files = args.filter((a, i) => !a.startsWith('--') && !(i && args[i - 1].startsWith('--')));
  if (args.includes('--list')) {
    console.log(list());
    process.exit(0);
  }
  if (files.length !== 2) {
    console.log('node tools/learncmp.js before.json after.json [--primary hard@300:down] [--cost met@100:-3] [--looks 1] [--json out.json] | --list');
    process.exit(1);
  }
  const P = opt('primary'),
    pm = P && /^(.+):(up|down)$/.exec(P);
  if (P && !pm) throw new Error('--primary MEASURE@CHECKPOINT:up|down');
  const costs = Object.fromEntries(
      (opt('cost') || '')
        .split(',')
        .filter(Boolean)
        .map(c => {
          const m = /^(.+):(-?[\d.]+)$/.exec(c);
          if (!m) throw new Error('--cost MEASURE@CHECKPOINT:BOUND');
          const at = parseAt(m[1]),
            G = GUARDRAILS.find(g => g.m === at[0]);
          if (!G || G.harm * Number(m[2]) <= 0) throw new Error(`--cost ${c}: a guardrail's accepted bound, on its side of harm`);
          return [key(...at), Number(m[2])];
        })
    ),
    looks = Number(opt('looks') || 1);
  if (!(looks >= 1 && Number.isInteger(looks))) throw new Error('--looks 1, 2, ...');
  const [B, A] = files.map(f => JSON.parse(fs.readFileSync(f, 'utf8'))),
    R = compare(B, A, {primary: pm ? {at: parseAt(pm[1]), dir: pm[2]} : null, costs, looks, subject: opt('subject') || null});
  console.log(report(R, `${files[0]} (${B.commit || '?'})`, `${files[1]} (${A.commit || '?'})`));
  if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify(R, null, 1));
}
