// REE-395, the player state's switch-on plumbing: the model the sheet serves, per subject
// (tools/studies/ree395/switchon/README.md; docs/decisions/2026-12-08-player-state-served.md). Offline only.
//
//   node tools/studies/ree395/switchon/served.js --priors <raw dir> [--json <priors.json>]
//       reads the Sheets connector's saved replies of the Answers tab (columns J Ability, R Subject, Y Device, from row 2;
//       outside the repository, deleted after the run) and writes the aggregates: each subject's typical level and the
//       first-launch priors (priors.json). Never reads column A (Name). The device is the unit; no device id is written.
//   node tools/studies/ree395/switchon/served.js --fix | --check
//       builds the served models from the committed study files (PR 6's state.json, the photo memory's state.json,
//       priors.json, the time block of rewrite-pr5's params.json, the guess of rewrite-pr7's guess.json where it is
//       served: GUESS_SERVED) and writes (or checks) tools/sync/src/statemodel.gs,
//       the sheet's copy; and, from ../refit/state.json, the refit's models built switched off (servedRefit),
//       tools/sync/src/staterefit.gs.
'use strict';
const fs = require('fs'),
  path = require('path');

const ROOT = path.join(__dirname, '..', '..', '..', '..');
const HERE = __dirname;
const PR6 = path.join(ROOT, 'tools', 'studies', 'ree395', 'rewrite-pr6', 'state.json');
const MEMF = path.join(ROOT, 'tools', 'studies', 'ree395', 'photo-memory', 'state.json');
const PARAMS = path.join(ROOT, 'tools', 'studies', 'ree395', 'rewrite-pr5', 'params.json');
const PRIORS = path.join(HERE, 'priors.json');
const GUESSF = path.join(ROOT, 'tools', 'studies', 'ree395', 'rewrite-pr7', 'guess.json');
const GS = path.join(ROOT, 'tools', 'sync', 'src', 'statemodel.gs');
const REFIT = path.join(ROOT, 'tools', 'studies', 'ree395', 'refit', 'state.json');
const GS_REFIT = path.join(ROOT, 'tools', 'sync', 'src', 'staterefit.gs');

// The rules of the estimate, declared before the real run.
// CHOICE: the first-launch answers, by the ability the app logs on a device's first answer in a subject (core.js
//   playerStart with no answer yet: START.W x the answer's p, 0, 0.4 and 1.0); another first value: the device started
//   before the log's Device column, or answered first on a unit it had met: no choice read, left out of the priors.
// MIN: a device's level is read from MIN answers in the subject; LAST: the mean logged ability of its last LAST answers.
// SHOWN: the typical level is the median of the devices with SHOWN answers or more (the level shows from 200: progress.js
//   ELO_MIN), of every device with MIN or more when fewer than FEW have that many.
const RULE = {CHOICE: {new: 0, imr: 0.4, know: 1.0}, TOL: 0.005, MIN: 30, LAST: 50, SHOWN: 200, FEW: 3};

const median = a => {
  const v = [...a].sort((x, y) => x - y),
    h = v.length >> 1;
  return v.length ? (v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2) : null;
};
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const r4 = x => Math.round(x * 1e4) / 1e4;

// The first-launch answer a device's first logged ability says, null for none.
function choiceOf(th) {
  if (typeof th !== 'number' || !isFinite(th)) return null;
  const hit = Object.keys(RULE.CHOICE).find(c => Math.abs(th - RULE.CHOICE[c]) <= RULE.TOL);
  return hit || null;
}

// The devices of a subject from rows {dev, s, th} in the log's order: {dev: {c, n, lv}}, lv the mean logged ability of
// the last LAST answers (null under MIN).
function devicesOf(rows, s) {
  const by = new Map();
  rows.forEach(r => {
    if (r.s !== s || !r.dev || typeof r.th !== 'number' || !isFinite(r.th)) return;
    if (!by.has(r.dev)) by.set(r.dev, []);
    by.get(r.dev).push(r.th);
  });
  const out = [];
  by.forEach(ths => out.push({c: choiceOf(ths[0]), n: ths.length, lv: ths.length >= RULE.MIN ? mean(ths.slice(-RULE.LAST)) : null}));
  return out;
}

// The typical level of a subject on today's scale (the readers' scale): the median level of the devices shown a level.
function typical(D) {
  const L = D.filter(d => d.lv !== null);
  const shown = L.filter(d => d.n >= RULE.SHOWN);
  const use = shown.length >= RULE.FEW ? shown : L;
  return use.length ? {t0: r4(median(use.map(d => d.lv))), devices: use.length, shown: shown.length >= RULE.FEW} : null;
}

// The first-launch priors of a subject on the state's scale: each device's level read on it (c + k (lv - t0), the
// readers' map turned round: core.js stateLv), the mean of the devices that gave each answer, shrunk toward the pooled
// mean c by the empirical-Bayes factor tau2 / (tau2 + s2 / n) (tau2 the spread of the answers' means beyond their noise,
// by moments; s2 the devices' pooled spread within an answer), with the root's own spread as its wide variance. An
// answer no device gave keeps c. Returns {pr: {answer: [mean, variance]}, by: {answer: {devices, mean}}, tau2, s2}.
function priorsOf(D, {c, k, t0, sd}) {
  const th = d => c + k * (d.lv - t0);
  const G = {};
  D.filter(d => d.lv !== null && d.c).forEach(d => (G[d.c] = G[d.c] || []).push(th(d)));
  const ids = Object.keys(RULE.CHOICE);
  const groups = ids.filter(a => (G[a] || []).length);
  const n = a => G[a].length,
    m = a => mean(G[a]);
  // the spread within an answer: the fit's player spread (the root's, estimated on every device's answers), or the
  // devices' own pooled spread when it is wider. The devices' own is read from a few degrees of freedom and from levels the
  // Elo shrinks, so alone it would take a mean of one or two devices for an answer's start (the first run, kept in the
  // output as s2_devices).
  const ss = groups.reduce((t, a) => t + G[a].reduce((u, x) => u + (x - m(a)) ** 2, 0), 0),
    df = groups.reduce((t, a) => t + n(a) - 1, 0),
    s2d = df > 0 ? ss / df : null,
    s2 = Math.max(sd * sd, s2d || 0);
  const ms = groups.map(m),
    vb = groups.length > 1 ? ms.reduce((t, x) => t + (x - mean(ms)) ** 2, 0) / (groups.length - 1) : 0,
    tau2 = Math.max(0, vb - mean(groups.map(a => s2 / n(a))) || 0);
  const pr = {},
    by = {};
  ids.forEach(a => {
    const N = (G[a] || []).length,
      B = N && tau2 > 0 ? tau2 / (tau2 + s2 / N) : 0;
    pr[a] = [r4(N ? c + B * (m(a) - c) : c), r4(sd * sd)];
    by[a] = {devices: N, mean: N ? r4(m(a)) : null, shrink: r4(B)};
  });
  return {pr, by, tau2: r4(tau2), s2: r4(s2), s2_devices: s2d === null ? null : r4(s2d), between: r4(vb)};
}

// ---- The served models.
// The model each subject's state starts from, in the shape core.js stateParts reads, with a version, the first-launch
// priors and the readers' scale. coral: PR 6's fit times the photo memory's factor k with its unshrunk memory (Pierre,
// 2026-12-08 07:39, «Ok pour b»; photo-memory README "To take the arm without the shrinkage"); fish: PR 6's fit (no
// memory: k 1); sea slugs: no data of their own, every part from the coarser level above, the corals' and the fish's
// pooled (equal weight per subject: a mean of the two means, the root of the mean of the two variances).
const round = (x, d = 6) => Math.round(x * 10 ** d) / 10 ** d;
function baseOf(pr6, mem, s) {
  const S = pr6.subjects[s];
  const u = mem && mem.subjects[s] && mem.subjects[s].unshrunk;
  const k = u && u.estimate[2] > 0 ? u.k : 1;
  const M = {
    c: round(S.model.c * k, 4),
    p: {
      root: [round(S.model.p.root[0] * k, 4), u ? u.estimate[0] : S.model.p.root[1]],
      unit: [round(S.model.p.unit[0] * k, 4), u ? u.estimate[1] : S.model.p.unit[1]]
    },
    b: S.levels.map(L => ({
      ...L.meta,
      sd: round(L.meta.sd * k, 4),
      nodes: Object.fromEntries(Object.entries(L.nodes).map(([key, [m, v]]) => [key, [round(m * k, 4), round(v * k * k, 4)]]))
    }))
  };
  if (u && u.estimate[2] > 0) M.p.photo = [u.estimate[2], u.estimate[3]];
  return {M, k: round(k, 4)};
}
function pooledOf(A, B) {
  const sq = (a, b) => round(Math.sqrt((a * a + b * b) / 2), 4);
  return {
    c: round((A.c + B.c) / 2, 4),
    p: {
      root: [sq(A.p.root[0], B.p.root[0]), round((A.p.root[1] + B.p.root[1]) / 2, 6)],
      unit: [sq(A.p.unit[0], B.p.unit[0]), round((A.p.unit[1] + B.p.unit[1]) / 2, 6)]
    },
    b: []
  };
}
// A short version of a model (its numbers' fingerprint): what a replay under it is keyed by (core.js stateVer).
function fp(o) {
  const s = JSON.stringify(o);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return 'm' + h.toString(36);
}
// ---- The time block served (REE-406, lane T4; docs/decisions/2026-12-08-response-time-in-the-state.md).
// The served form core.js reads (stateObs, stateTime: M.t), written from the offline fit's block (rewrite-pr5 params.json
// subjects.<id>.time, timefit.py; its README "The time block"), field by field. Only what the fit judged is served
// (Pierre, 2026-12-08, REE-406 Q1: the time observed from day one, its links to the ability at 0, each switching on at
// the refit where its test passes):
// - a subject whose block says "the measure cannot tell" (verdict) gets no block;
// - the seconds' model (sigma, the format cells' means, the pace) is the observation's own model, always fitted;
// - a level (U, P, EP) is served with its nodes only when it is on; one off or not judged is left out (the core reads no
//   such level);
// - a link (R, W, X, E, EX) the fit judged is served at its size when on, 0 when off; one not judged ("the measure cannot
//   tell", "not testable on this base") is left out, which the core reads as 0 too (stateLink);
// - the enlarging side only where the fit could tell (enlarging), with the photos' propensity when EP is on, its nodes
//   only while an enlarging link (E, EX) is not 0 (enlB, below).
// A node keeps [mean, variance] (its answer count stays in params.json); a format cell keeps [right, wrong] means and is
// left out when both are null (the core then reads cell0 for both, as for a cell it does not hold).
// The scale: the block was fitted on PR 6's state, whose logits the served corals' model reads times k (baseOf, the photo
// memory's factor). Only the links and the ability's mean the enlarging link is centred on read the ability, so they
// follow it: a link on the seconds or the mark (R, W, E) over k, a link on the difficulty (X, EX) and eta times k. The
// rest (log seconds, logits of enlarging) is on its own scale.
// DECIDED: the decision that lets a player-side link (R, W, E) move the ability, {id: its source, who and when, as text}.
// None is made (Pierre's view on Q2, 2026-12-08, is not a decision), so none is served and the core keeps those links at
// 0 whatever their size (stateLink).
// The photos' enlarging propensity without its nodes while the enlarging links are 0 (the integrator's call on #1843):
// with gamma (E) and kappa_e (EX) both 0, a photo's propensity moves neither the ability nor the difficulty, only the
// prediction of the mark, so its 1,547 coral nodes (67 KB a reply) are not served. The level keeps its spread with no
// node: the core reads every photo at 0 with that spread (stateParts, a pooled node it does not hold), the propensity the
// fit gives a photo it never saw enlarged or not. The base and the habit stay, so the mark is observed from day one.
// The fit keeps estimating the nodes (params.json); the refit at which E or EX switches on serves them again.
const enlB = (B, link) => (link.E || link.EX ? B : B.map(L => ({...L, nodes: {}})));
const JUDGED = ['held-out gain beyond chance', 'held-out gain within chance'];
const DECIDED = {};
function timeOf(T, k = 1) {
  if (!T || T.verdict || !(T.sigma > 0) || !T.pace || !Array.isArray(T.cell_default)) return null;
  const part = id => (T.parts || []).find(p => p.id === id) || null,
    judged = p => !!p && JUDGED.includes(p.why),
    on = id => judged(part(id)) && part(id).on === true,
    level = (id, as) =>
      on(id)
        ? [{id: as, sd: part(id).sd, nodes: Object.fromEntries(Object.entries(part(id).nodes || {}).map(([key, [m, v]]) => [key, [m, v]]))}]
        : [],
    E = T.enlarging && typeof T.enlarging === 'object' ? T.enlarging : null,
    SCALE = {R: 1 / k, W: 1 / k, X: k, E: 1 / k, EX: k},
    link = {};
  ['R', 'W', 'X', ...(E ? ['E', 'EX'] : [])].forEach(id => {
    const p = part(id);
    if (judged(p)) link[id] = p.on && typeof p.size === 'number' ? round(p.size * SCALE[id], 4) : 0;
  });
  const cells = {};
  Object.keys(T.cells || {})
    .sort()
    .forEach(c => {
      const [r, w] = T.cells[c];
      if (r !== null || w !== null) cells[c] = [r, w];
    });
  const out = {
    sigma: T.sigma,
    cells,
    cell0: [T.cell_default[0], T.cell_default[1]],
    pace: [T.pace.sd, T.pace.noise],
    b: [...level('U', 'unit'), ...level('P', 'photo')],
    ...(E ? {enl: {base: E.base, eta: round(E.eta_mean * k, 4), habit: [E.habit.sd, E.habit.noise], b: enlB(level('EP', 'photo'), link)}} : {}),
    link
  };
  const dec = Object.fromEntries(Object.entries(DECIDED).filter(([id, x]) => link[id] && typeof x === 'string' && x.trim()));
  if (Object.keys(dec).length) out.decided = dec;
  return out;
}
// ---- The computed guess served (core.js stateGuess, M.gs; REE-438, docs/reviews/2026-12-11-engine-refit.md).
// GUESS_SERVED: the form served per subject, as decided: the corals' class rates alone (Pierre, 2026-12-10 06:46 Manila,
// «ok pour ta recommandation»: the status review's Q3 (a), class rates only), no pair of its own. A subject's block is
// served only while its form's acceptance in rewrite-pr7's guess.json passes (the fit's rule, judged at each refit);
// otherwise none, and the state keeps 1 / k. The block: the class rates estimated on every device (q0) and the units'
// descriptors the class of a pair is read from (u: each unit's look-alikes and forms), in the scheme's ids.
const GUESS_SERVED = {coral: 'classes'};
function guessOf(G, s) {
  const S = ((G || {}).subjects || {})[s];
  if (GUESS_SERVED[s] !== 'classes' || !S || !S.classes || S.classes.passes !== true || !S.gs || !S.classes.q0) return null;
  return {q0: S.classes.q0, u: S.gs.u};
}
// ---- The photo level with its descriptor prior (REE-494; docs/reviews/2026-12-11-photo-prior-part.md), switched off.
// The served form core.js reads (stateKeys' photo key, statePrior: a level's w and c), written from the two levels of
// the offline fit's photo part as a refit records them (B: {levels: [desc with its weights_joint, photo with its
// tau_joint and nodes]}; ../photo-prior judged them, its record keeps no node), only what the fit switched on:
// - the descriptor prior (desc on): w, the weights at the fit with every level on, and c, each unit's centre (the
//   weights times the mean descriptors of that unit's photos: X.c, which the refit computes from the content files), so
//   a photo no node holds starts at what its descriptors give, centred on its unit;
// - the photo's own part (photo on): its spread and its nodes, each the node's prior mean (X.prior(key): what the
//   descriptors of its photos give, centred) plus its fitted effect; off: no node and no spread, every photo read at
//   its prior alone.
// k: the subject's scale (baseOf). served() adds the level to the subjects it is handed for (photo: {subject: the
// level}); build() hands none, so no served model holds it until a refit of the levels with it in, the state's replay
// and a rules version per subject switch it on.
function photoOf(B, k = 1, X = {}) {
  const lv = id => ((B && B.levels) || []).find(t => t.id === id) || {},
    d = lv('desc'),
    p = lv('photo');
  if (!d.on && !p.on) return null;
  const prior = d.on && typeof X.prior === 'function' ? X.prior : () => 0,
    each = (o, f) => Object.fromEntries(Object.entries(o || {}).map(([key, v]) => [key, f(v, key)]));
  return {
    id: 'photo',
    sign: -1,
    sd: p.on ? round(p.tau_joint * k, 4) : 0,
    q: 0,
    nodes: p.on ? each(p.nodes, ([m, v], key) => [round((prior(key) + m) * k, 4), round(v * k * k, 4)]) : {},
    ...(d.on ? {w: each(d.weights_joint, ([x]) => round(x * k, 4)), c: each(X.c, x => round(x * k, 4))} : {})
  };
}
// ---- The first-launch priors on the model's own scale. priors.json records, per answer, the mean of the devices that
// gave it and what the shrinkage keeps of it (by: {answer: {shrink}}). While it keeps nothing (shrink 0 for every answer:
// every run so far), each answer starts at the pooled mean with the root's spread as its variance (priorsOf), and those
// are the model's own c and spread: a refit moves them, so the priors are read from the model being built. The first
// run of REE-478 served the earlier fit's two numbers under the refitted model, so a player who had answered the
// first-launch question started away from the pooled mean (docs/reviews/2026-12-11-engine-refit.md, section 11). A kept
// difference between the answers was estimated on one model's scale: it is served as recorded, and --priors is run
// again at a refit.
function prOf(P, M) {
  const ids = Object.keys((P && P.pr) || {}),
    by = (P && P.by) || {};
  if (!ids.length || !ids.every(a => by[a] && by[a].shrink === 0)) return (P && P.pr) || {};
  return Object.fromEntries(ids.map(a => [a, [M.c, r4(M.p.root[0] * M.p.root[0])]]));
}
// One subject's served model from its base (M and k: baseOf, or pooledOf with k 1) and what it carries beside: P its
// block of priors.json (the first-launch priors, the readers' typical level), T the offline fit's time block, gs its
// computed guess (null: none), photo its photo level (null: none). Its version covers every part.
function assemble(M, k, {P = {}, T = null, gs = null, photo = null} = {}) {
  const t = timeOf(T, k);
  const X = {
    ...M,
    ...(photo ? {b: [...M.b, photo]} : {}),
    pr: prOf(P, M),
    sc: {t0: P.t0 === undefined ? 0 : P.t0, k},
    ...(t ? {t} : {}),
    ...(gs ? {gs} : {})
  };
  return {v: fp(X), ...X};
}
// photo: {subject: its photo level, or a function of the subject's scale k that gives it (photoOf)}.
function served(pr6, mem, priors, params, guess, photo = {}) {
  const coral = baseOf(pr6, mem, 'coral'),
    fish = baseOf(pr6, mem, 'fish'),
    slug = {M: pooledOf(coral.M, fish.M), k: 1};
  const out = {};
  [
    ['coral', coral],
    ['fish', fish],
    ['seaslug', slug]
  ].forEach(([s, {M, k}]) => {
    out[s] = assemble(M, k, {
      P: (priors.subjects || {})[s] || {},
      T: (((params || {}).subjects || {})[s] || {}).time,
      gs: guessOf(guess, s),
      photo: typeof photo[s] === 'function' ? photo[s](k) : photo[s] || null
    });
  });
  return out;
}
// ---- The refit built switched off (REE-478; ../refit/README.md; docs/reviews/2026-12-11-engine-refit.md). The models
// of ../refit/state.json, the record of the parts each subject's refitted model carries, assembled by the functions
// above: per subject its fit (model, levels: PR 6's shape), its photo memory (mem: the estimate and its factor k, or
// null), its photo level (photo: the fit's two levels with each node's prior and each unit's centre, or null) and its
// computed guess (gs: the class rates and the units' descriptors, or null; served for the subjects of GUESS_SERVED).
// The first-launch priors and the time block are today's (priors.json, params.json); the readers' typical level is
// read from the model (typicalOf, below). Served only
// once a subject's rules in force name its model (core.js STATE_REFIT, stateServing): until then the sheet holds them
// in STATE_REFIT_ and reads STATE_MODEL_.
// The readers' scale of a refitted model, defined from the model alone (the note's section 17.1; Pierre, 2026-12-11
// 21:55, «les niveaux, il faut qu'ils soient définis de manière objective et mathématique»): a level is the log-odds of
// a right answer, luck aside, on the subject's median photo in the standard question. The record gives each subject
// the model's difficulty of that photo (R.scale: {subject: {ref}}, ../refit/refit.js photoRef, computed from the model
// built here and the content), and the typical level served is (the pooled mean - ref) / k: what a player at the
// model's own start reads. The start (c) is not moved. A subject the record gives no ref keeps today's typical level.
const typicalOf = (M, ref) => r4((M.c - ref) / M.sc.k);
// rescale: a model with another start and typical level (scale: {c, t0}; null: the model itself), its first-launch
// priors following the start (prOf) and its version covering both.
function rescale(model, P, scale) {
  if (!scale) return model;
  const Y = {...model, c: scale.c};
  delete Y.v;
  Y.pr = prOf(P, Y);
  Y.sc = {...model.sc, t0: scale.t0};
  return {v: fp(Y), ...Y};
}
function servedRefit(R, priors, params) {
  const S = (R && R.subjects) || {},
    ids = Object.keys(S),
    pick = f => ({subjects: Object.fromEntries(ids.map(s => [s, f(S[s])]).filter(([, x]) => x))});
  const photo = {};
  ids.forEach(s => {
    const P = S[s].photo;
    if (P) photo[s] = k => photoOf(P, k, {c: P.c || {}, prior: key => (P.prior || {})[key] || 0});
  });
  const out = served(
    pick(x => ({model: x.model, levels: x.levels})),
    pick(x => (x.mem ? {unshrunk: x.mem} : null)),
    priors,
    params,
    pick(x => (x.gs ? {classes: {passes: true, q0: x.gs.q0}, gs: {u: x.gs.u}} : null)),
    photo
  );
  const scale = (R && R.scale) || {};
  Object.keys(out).forEach(s => {
    const ref = scale[s] && typeof scale[s].ref === 'number' ? scale[s].ref : null;
    if (ref !== null) out[s] = rescale(out[s], (priors.subjects || {})[s] || {}, {c: out[s].c, t0: typicalOf(out[s], ref)});
  });
  return out;
}
const GS_HEAD = [
  "// The player state's model per subject (the model M of core.js's player state; docs/LEARNING.md \"The player state\"),",
  '// served on ?stm=1 (doGet_) and read by the replays when a subject\'s rules version switches the',
  '// state on (core.js rvState). Generated: node tools/studies/ree395/switchon/served.js --fix (from the studies\' state.json',
  '// files and priors.json; tests/statesrv.test.js checks it). Aggregates only.'
];
// The subjects' ids as bare keys (a subject's id is a name, never a quoted literal in the script's own code: rule S1's
// test), each model as JSON.
const table = (head, name, models) =>
  head.join('\n') +
  `\nconst ${name} = {` +
  Object.keys(models)
    .map(s => {
      if (!/^[a-z][a-z0-9]*$/.test(s)) throw new Error('a subject id the script cannot hold as a bare key: ' + s);
      return s + ': ' + JSON.stringify(models[s]);
    })
    .join(', ') +
  '};\n';
const gsText = models => table(GS_HEAD, 'STATE_MODEL_', models);
// The refit's models as the sheet holds them beside the served ones (tools/sync/src/staterefit.gs, STATE_REFIT_).
const REFIT_HEAD = [
  "// The player state's refitted models per subject (REE-478; docs/reviews/2026-12-11-engine-refit.md), switched on:",
  '// held beside STATE_MODEL_ and served in its place, subject by subject, while that subject\'s rules in force name its',
  '// model (core.js STATE_REFIT, stateServing; stmNow_). Generated: node tools/studies/ree395/switchon/served.js --fix (from',
  '// tools/studies/ree395/refit/state.json; tests/staterefit.test.js checks it). Aggregates only.'
];
const refitText = models => table(REFIT_HEAD, 'STATE_REFIT_', models);
const readJ = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const build = () => served(readJ(PR6), fs.existsSync(MEMF) ? readJ(MEMF) : null, readJ(PRIORS), readJ(PARAMS), fs.existsSync(GUESSF) ? readJ(GUESSF) : null);
const buildRefit = () => servedRefit(readJ(REFIT), readJ(PRIORS), readJ(PARAMS));

if (require.main !== module) {
  module.exports = {
    ...{RULE, choiceOf, devicesOf, typical, priorsOf, baseOf, pooledOf, timeOf, photoOf, JUDGED, GUESS_SERVED, guessOf},
    ...{prOf, assemble, rescale, typicalOf, served, servedRefit, gsText, refitText, build, buildRefit, fp, GS, GS_REFIT, REFIT, PARAMS, PRIORS}
  };
  return;
}

const argv = process.argv.slice(2);
if (argv[0] === '--fix' || argv[0] === '--check') {
  let bad = false;
  [
    [GS, () => gsText(build())],
    [GS_REFIT, () => refitText(buildRefit())]
  ].forEach(([file, make]) => {
    const want = make(),
      have = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '',
      name = path.basename(file);
    if (argv[0] === '--fix') {
      if (want !== have) fs.writeFileSync(file, want);
      console.log(name + ' ' + (want === have ? 'up to date' : 'written'));
    } else if (want !== have) {
      console.error(`✗ tools/sync/src/${name} is not what served.js builds: node tools/studies/ree395/switchon/served.js --fix`);
      bad = true;
    } else console.log('✓ ' + name);
  });
  if (bad) process.exit(1);
} else if (argv[0] === '--priors') {
  const raw = path.resolve(argv[1] || '');
  if (!argv[1] || raw.startsWith(path.resolve(ROOT) + path.sep)) throw new Error('usage: --priors <raw dir outside the repository>');
  const col = f => readJ(path.join(raw, f)).values.map(v => (v && v.length ? v[0] : ''));
  const J = col('j.json'),
    R = col('r.json'),
    Y = col('y.json');
  const rows = Y.map((dev, i) => ({dev, s: R[i] || 'coral', th: J[i] === '' || J[i] === undefined ? NaN : Number(J[i])}));
  const pr6 = readJ(PR6),
    mem = fs.existsSync(MEMF) ? readJ(MEMF) : null;
  const coral = baseOf(pr6, mem, 'coral'),
    fish = baseOf(pr6, mem, 'fish'),
    M = {coral, fish, seaslug: {M: pooledOf(coral.M, fish.M), k: 1}};
  const out = {v: 1, log: {tab: 'Answers', columns: 'J R Y', rows: Y.length, with_device: rows.filter(r => r.dev).length}, rule: RULE, subjects: {}};
  Object.keys(M).forEach(s => {
    const D = devicesOf(rows, s),
      T = typical(D);
    const base = {devices: D.length, read: D.filter(d => d.lv !== null).length, choice: D.filter(d => d.lv !== null && d.c).length};
    if (!T) return (out.subjects[s] = {...base, t0: 0, pr: {}, note: 'no device with a level: no prior, the root at c'});
    const P = priorsOf(D, {c: M[s].M.c, k: M[s].k, t0: T.t0, sd: M[s].M.p.root[0]});
    out.subjects[s] = {...base, t0: T.t0, typical: T, ...P};
  });
  const txt = JSON.stringify(out, null, 1) + '\n';
  const j = argv.indexOf('--json');
  if (j > 0) fs.writeFileSync(argv[j + 1], txt);
  console.log(txt);
} else {
  console.error('usage: served.js --priors <raw dir> [--json <out>] | --fix | --check');
  process.exit(2);
}
