// Within reach (model.js reachOf; docs/LEARNING.md "Within reach"; REE-373, REE-378): the readings of the change, offline.
//
//   node tools/reachsim.js --sim before.json after.json     two tools/learnsim.js --out files on the same seeds (the app
//                                                           before, with --root, and after): per profile
//   node tools/reachsim.js --log answers.json --lo lo.json --stats stats.json [--starts tab.json ...] [--data data.json]
//                          [--from TIME] [--tz 8] [--min 20] [--units]
//                                                           the real answer log, replayed one answer at a time (rule L12)
//
// --sim, per profile, mean over the runs: the right % in each block of 50 answers and the aim then (model.js aimP); the
// share of answers on a unit out of reach (its reach under OUT when asked: learnsim reach); the units met out of reach;
// how long a unit out of reach waits (from the question it falls under OUT): answers until it is asked again, and until
// it is back within reach, the median over the episodes that ended and the share that ended before the run did; the
// units met and learned at the last checkpoint.
//
// --log: the faithful replay of the real log, read only (rule L12; the tool never talks to the sheet, it reads files
// exported from it, rule D1; it prints pseudonyms P1, P2... by first answer, never a name, rule D2).
//   answers.json  the Answers tab as a Sheets values reply ({values: [[header], ...rows]}) or the rows alone.
//   --starts      the players' first-launch history ("starts", core.js replayProgress), as the sheet's own replay passes it
//                 (Code.gs replay_, startOf_): a Sheets values reply of the RAs tab and/or the Progress data tab (each
//                 player's saved data, from which the first-launch record and the progress reset are read as Code.gs
//                 does), or a map {name: record} of records; repeat --starts for several files. A player with no record
//                 replays as the sheet replays one, with the default player's prior (0): the tool says how many that is.
//                 Without --starts every player is replayed as new to corals (the earlier tool's limit).
//   --lo          each unit's easiest question, learnsim --out reachLo ({unit: [d, sd, dOne, sdOne]}): the app's draw data.
//   --stats       the served ?stats=1 reply (learnsim --stats): the format offsets (fmt), genus offsets (gd), photo memory,
//                 mix-ups and photo time terms the replay takes.
//   --data        data.json (the units' look-alikes and families), the repo's by default.
//   --tz          the hours the tab's time text is ahead of UTC (the spreadsheet's time zone, Asia/Taipei: 8, no daylight
//                 saving), so that an answer's time is a real instant, comparable with the first-launch history's.
//   --from TIME   only players whose first coral answer is at or after TIME (the tab's time text, '2026-12-01 12:00').
//   --min N       only players with N answers at least (20); --units: each player's units at the end.
// Each player's answers go in time order (a stable sort: a batch an offline device sent late sits after newer answers in
// the tab), each answer once by its id (Code.gs onceById_), those after the player's last progress reset only, through
// core.js replayProgress one answer at a time from the state before it, with that player's starts: the first-launch
// answer's prior at that moment (core.js startPriorAt) steps every ability, as the app's own does. Before each answer, the
// reach is model.js's own reachOf, its code run on the replayed state (reachReader: the abilities, the unit's easiest
// question from --lo, the format offsets from --stats; REACH, FORMAT, aimOff, shaky and level are model.js's, not copies):
// - a draw question: the reach of the unit asked, in the draw's format;
// - an Again or a duel slipped in (quiz formats again, qduel): the chance reachPick gives the pair, the best reach of its two
//   units in the question's own format, and the reach of the unit asked.
// Every answer moves the replayed progress, but a question counts as the draw's only by the route it came by (routeOf): the
// photo quiz's weighted draw (draw), not the custom quiz (drawn among the player's selection), the Duel tab (planDuel) or the
// live game (liveLog), which choose their questions apart from it and have no gate. The repeat window (model.js lastQs, the last
// 4 drawn) takes the draw, custom and duel-slipped-in answers, never an Again (it returns before the draw), the Duel tab or
// live; the draw's share is read before a draw question and a duel slipped in only.
// It prints, per player: the answers, the right %; the draw questions on units out of reach (reach < 0.5) and their right %; the
// draw's share on units out of reach before the rule (the draw weight, model.js drawW, x 0.1 for the last 4 drawn) and after
// it (x the reach); the Agains and duels (share, right %, others' right %), the gate's mean and the right % where it is at
// or over 0.5 and under; a hindsight right % (arithmetic, not a replay). Then, pooled, the Agains and duels by their gate,
// with the full expectation: the logged e with the format's offset added back inside the sigmoid and the comeback's recall R
// (scoring record) outside it, as core.js scoreAnswer has it. The draw's figures are not pooled across players (that reading
// is REE-377's own); each record keeps its reach, share, route and window for it.
// The draw's pool is the units the player has opened (model.js introduced): a unit only a live game answered stays closed
// (introLive) until its card, which the saved intro map (the RAs and Progress data tabs) dates. Players named "~deleted <id>"
// (a deleted account's answers, kept for the photo statistics) are no player.
// One-step and model-based: the draw is read on the state the player was in, not on what they would have answered.
// Limits: the exam is not replayed (a unit's exam question is outside the reach rule); the learned mark (mx) is not either
// (replayedOf takes it from the saved copy), which can make a learned unit look shaky; the photo ratings are those served
// now (--stats), not the ones of the answer's time; an Again or duel whose pair is of the mimicry class bypasses the gate in
// the app (quiz.js mim, REE-378 part 2) and is counted in it here; the app plans questions up to AHEAD ahead, the replay
// reads the state just before the answer.
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const {idRowsIn} = require('../idin.js');
const cut = require('../tests/block.js');

const OUT = 0.5, // a unit is out of reach under this (learnsim REACH_OUT): about 0.8 logits above the target
  BLOCK = 50;
const mean = L => (L.length ? L.reduce((a, x) => a + x, 0) / L.length : NaN),
  median = L => {
    if (!L.length) return NaN;
    const s = L.slice().sort((a, b) => a - b);
    return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  },
  pc = x => (isFinite(x) ? Math.round(100 * x) + '%' : '-'),
  f1 = x => (isFinite(x) ? x.toFixed(1) : '-');

// One run's reach record ([unit, reach, right, aim, units met out of reach] per question): its measures.
function runMeasures(R) {
  const blocks = [];
  for (let i = 0; i < R.length; i += BLOCK) {
    const B = R.slice(i, i + BLOCK);
    blocks.push({right: mean(B.map(q => q[2])), aim: mean(B.map(q => q[3]))});
  }
  // Episodes: a unit enters the out list at question i; it waits until asked (t === g) and until it leaves the list.
  const asked = [],
    back = [];
  let ended = {asked: 0, back: 0, n: 0};
  const open = new Map(); // unit -> {at, askedAt}
  R.forEach((q, i) => {
    const out = new Set(q[4]);
    out.forEach(g => {
      if (!open.has(g)) open.set(g, {at: i, askedAt: null});
    });
    open.forEach((e, g) => {
      if (e.askedAt === null && q[0] === g && i > e.at) e.askedAt = i;
      if (!out.has(g)) {
        ended.n++;
        ended.back++;
        back.push(i - e.at);
        if (e.askedAt !== null) (ended.asked++, asked.push(e.askedAt - e.at));
        open.delete(g);
      }
    });
  });
  open.forEach(e => {
    ended.n++;
    if (e.askedAt !== null) (ended.asked++, asked.push(e.askedAt - e.at));
  });
  const con = R.filter(q => q[5] === 'a' || q[5] === 'd');
  return {
    blocks,
    conShare: con.length / R.length,
    conRight: mean(con.map(q => q[2])),
    restRight: mean(R.filter(q => !(q[5] === 'a' || q[5] === 'd')).map(q => q[2])),
    allRight: mean(R.map(q => q[2])),
    // A question with no reach measured (null: an app without drawPhotos, learnsim loOf) is left out.
    outShare: mean(R.filter(q => q[1] !== null).map(q => (q[1] < OUT ? 1 : 0))),
    outRight: mean(R.filter(q => q[1] !== null && q[1] < OUT).map(q => q[2])),
    outMet: mean(R.map(q => q[4].length)),
    asked,
    back,
    ended
  };
}

function simSummary(file) {
  const J = JSON.parse(fs.readFileSync(file, 'utf8')),
    runs = J.runs || [],
    byP = {};
  runs.forEach(r => (byP[r.profile] = byP[r.profile] || []).push(r));
  const out = {};
  Object.entries(byP).forEach(([p, L]) => {
    const M = L.filter(r => Array.isArray(r.reach)).map(r => runMeasures(r.reach)),
      nb = Math.max(0, ...M.map(m => m.blocks.length)),
      last = L.map(r => (r.rows || [])[r.rows.length - 1] || {}),
      ep = M.reduce((a, m) => ({n: a.n + m.ended.n, asked: a.asked + m.ended.asked, back: a.back + m.ended.back}), {n: 0, asked: 0, back: 0});
    out[p] = {
      runs: M.length,
      blocks: [...Array(nb).keys()].map(b => ({
        right: mean(M.filter(m => m.blocks[b]).map(m => m.blocks[b].right)),
        aim: mean(M.filter(m => m.blocks[b]).map(m => m.blocks[b].aim))
      })),
      allRight: mean(M.map(m => m.allRight)),
      conShare: mean(M.map(m => m.conShare)),
      conRight: mean(M.map(m => m.conRight).filter(isFinite)),
      restRight: mean(M.map(m => m.restRight).filter(isFinite)),
      outShare: mean(M.map(m => m.outShare)),
      outRight: mean(M.map(m => m.outRight).filter(isFinite)),
      outMet: mean(M.map(m => m.outMet)),
      askedMed: median(M.flatMap(m => m.asked)),
      backMed: median(M.flatMap(m => m.back)),
      askedShare: ep.n ? ep.asked / ep.n : NaN,
      backShare: ep.n ? ep.back / ep.n : NaN,
      episodes: ep.n,
      met: mean(last.map(x => x.met).filter(x => x !== undefined)),
      learned: mean(last.map(x => x.learned).filter(x => x !== undefined))
    };
  });
  return out;
}

function sim(files) {
  const S = files.map(simSummary),
    names = files.map(f => path.basename(f, '.json'));
  const profiles = [...new Set(S.flatMap(s => Object.keys(s)))];
  console.log('Within reach, simulated (tools/learnsim.js --out): mean over the runs of each profile.');
  console.log('right/aim: the right % in each block of 50 answers / the mean aim (model.js aimP) over it.');
  console.log(`out: answers on a unit out of reach (reach under ${OUT}) and their right %; met out: units met out of reach,`);
  console.log('mean over the questions; wait asked / back: answers from falling out of reach until asked again / back within');
  console.log('reach, median over the episodes that ended (share ended); met, learned: at the last checkpoint.\n');
  profiles.forEach(p => {
    console.log(p);
    S.forEach((s, i) => {
      const x = s[p];
      if (!x) return;
      const bl = x.blocks.map(b => `${pc(b.right)}/${pc(b.aim)}`).join(' ');
      console.log(
        `  ${names[i].padEnd(14)} runs ${x.runs}  right/aim by 50: ${bl}\n` +
          `  ${''.padEnd(14)} right ${pc(x.allRight)}; Again and duels ${pc(x.conShare)} (right ${pc(x.conRight)}), others right ${pc(x.restRight)}\n` +
          `  ${''.padEnd(14)} out ${pc(x.outShare)} (right ${pc(x.outRight)}), met out ${f1(x.outMet)}; wait asked ${f1(x.askedMed)} (${pc(x.askedShare)}), back ${f1(x.backMed)} (${pc(x.backShare)}) over ${x.episodes} episodes; met ${f1(x.met)}, learned ${f1(x.learned)}`
      );
    });
  });
}

// ---- --log: the real log, one answer at a time

const argAll = k => process.argv.reduce((L, a, i, A) => (a === '--' + k && A[i + 1] && !A[i + 1].startsWith('--') ? [...L, A[i + 1]] : L), []);
const arg = (k, d = null) => argAll(k)[0] ?? d;
const lc = s => String(s).toLowerCase(),
  sig = x => 1 / (1 + Math.exp(-x)),
  logit = p => Math.log(p / (1 - p));

// The tab's time text ('2026-12-01 14:05', to the minute, in the spreadsheet's clock: tz hours ahead of UTC) as the real
// instant it is, in ms; a number is ms already, a text that holds its own zone is read as it says.
function timeOf(x, tz = 8) {
  if (typeof x === 'number') return x;
  const s = String(x === undefined || x === null ? '' : x).trim(),
    m = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)(:\d\d(?:\.\d+)?)?$/.exec(s);
  if (m) return Date.parse(`${m[1]}T${m[2]}${m[3] || ':00'}Z`) - tz * 3600000;
  return Date.parse(s) || 0;
}

// The sheet's Answers row (values, strings) as a replay row (Code.gs rowOf_).
const SC_COL = 22;
const num = x => (x === '' || x === null || x === undefined || !isFinite(Number(x)) ? null : Number(x));
const rowOf = (who, r, tz = 8) => {
  const row = [who, timeOf(r[1], tz), String(r[2]), String(r[3]), Number(r[4]) ? 1 : 0, String(r[5] || ''), String(r[6] || ''), num(r[8]), num(r[9]), num(r[10]), String(r[11] || ''), null, num(r[12])];
  while (row.length < C.LOG_SC) row.push(null);
  row.push(C.scoreRec(r[SC_COL]));
  while (row.length < C.LOG_RID) row.push(null);
  row.push(String(r[7] || ''));
  return row;
};
// Each id once, the first row of it in the tab's order (Code.gs onceById_); a row with no id is kept.
const onceById = rs => {
  const got = new Set();
  return rs.filter(r => {
    const k = String(r[7] || '');
    if (!k) return true;
    if (got.has(k)) return false;
    got.add(k);
    return true;
  });
};

// A player's first-launch record and progress reset in their saved data (Code.gs startOf_ and resetOf_, the corals': the
// keys reefid-sync-coral-start and -reset, the reset under its older name first). null: no saved data that reads.
const jparse = s => {
  try {
    return typeof s === 'string' ? JSON.parse(s) : s;
  } catch (e) {
    return undefined;
  }
};
// rename-app: keep-begin (the keys under their older names first, as Code.gs DATA_KEYS_ and dataKey_ read them)
const DATA_KEYS = {reset: ['imr-coral-reset', 'reefid-sync-coral-reset'], intro: ['imr-coral-intro', 'reefid-sync-coral-intro']};
// rename-app: keep-end
const keyed = (d, [older, newer]) => (d[older] !== undefined ? d[older] : d[newer]);
// The intro map (model.js introMap: {unit: [answers when shown, 1 if ready at once, time shown, kind, the answer clock]},
// kind s, c or a: opened by a card, the first cards or Open all; b: closed, by One at a time or a live game's answer on a
// unit not opened), as an object, {} when it does not read.
const introOf = x => {
  const m = jparse(x);
  return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
};
function dataOf(json) {
  const d = jparse(json);
  if (!d || typeof d !== 'object') return null;
  const o = jparse(d['reefid-sync-coral-start'] || 'null'),
    r = jparse(keyed(d, DATA_KEYS.reset) || '""');
  return {start: o && typeof o === 'object' ? o : null, reset: typeof r === 'string' && r ? Date.parse(r) || 0 : 0, intro: introOf(keyed(d, DATA_KEYS.intro))};
}
// The players' saved data from exports of the sheet, as a Map by lower-case name: {start, reset, intro}. A file is a Sheets
// values reply of the RAs tab (the data in column H, '@Progress data' when it is too long to sit there) or of the Progress data
// tab (the data in the columns from C on, joined), whose rows win as in Code.gs; or a map {name: record} (or {name: {start,
// reset, intro}}) of first-launch records. Several files merge, a later one over an earlier.
function startsFrom(files) {
  const ras = new Map(),
    big = new Map(),
    plain = new Map();
  files.forEach(J => {
    const V = Array.isArray(J) ? J : J && Array.isArray(J.values) ? J.values : null;
    if (V) {
      const progress = V[0] && String(V[0][1]) === 'Revision';
      V.slice(V[0] && V[0][0] === 'Name' ? 1 : 0).forEach(r => {
        if (!r || !r[0]) return;
        if (progress) big.set(lc(r[0]), r.slice(2).map(String).join(''));
        else {
          const h = String(r[7] || '');
          if (h && h !== '@Progress data') ras.set(lc(r[0]), h);
        }
      });
    } else if (J && typeof J === 'object')
      Object.entries(J).forEach(([k, v]) => {
        if (!v || typeof v !== 'object') return;
        plain.set(
          lc(k),
          'start' in v || 'reset' in v || 'intro' in v
            ? {start: v.start || null, reset: v.reset ? Date.parse(v.reset) || 0 : 0, intro: introOf(v.intro)}
            : {start: v, reset: 0, intro: {}}
        );
      });
  });
  const out = new Map(plain);
  new Set([...ras.keys(), ...big.keys()]).forEach(k => {
    const x = dataOf(big.has(k) ? big.get(k) : ras.get(k));
    if (x) out.set(k, x);
  });
  return out;
}

// model.js's own reach (reachOf, drawW, and the contrast gate's reachPick) run on a replayed state: its code blocks cut
// from model.js and run in a vm, with what the page holds stubbed from the replay: the progress P, the abilities (core.js
// abilityOf with the prior the first-launch history gives then and the unit a species starts from), each unit's easiest
// question (lo: {unit: [d, sd, dOne, sdOne] | null}, drawPhotos), the format offsets (stats.fmt, pfmt) and the genus offsets
// (stats.gd, PGD). REACH, FORMAT, formatAt, aimP, aimOff, shaky, level, OPEN, genusDiff are model.js's; a change to them is
// read here with no change to this tool. o.model: another source of model.js (a test's mutant).
function reachReader(o = {}) {
  const model = o.model || fs.readFileSync(path.join(__dirname, '..', 'model.js'), 'utf8'),
    pick = (a, b, x) => cut(model, a, b, {file: 'model.js', ...x}),
    lo = o.lo || {},
    st = o.stats || {},
    gen = o.gen || {};
  const src = [
    pick('const OPEN = {', ';\n', {through: 1}),
    pick('const FORMAT = [', 'const singleP = '),
    pick('const aimP = () => ', '// The schedule of the format (step 1)'),
    pick('let GDIFF = {};', '// Shaky: met, not mastered'),
    pick('const shaky = n => {', '\n};\n', {through: 1}),
    pick('function level(n) {', '\n}\n', {through: 1}),
    pick('let lastQs = [];', '// Progressive path (Pierre'),
    pick('function wpick(L, f) {', '\n}\n', {through: 1})
  ].join('\n');
  const q = x => (Array.isArray(x) && x.length >= 2 ? {d: x[0], sd: x[1]} : null),
    data = n => {
      const x = lo[n];
      return {lo: q(x), one: x && x.length >= 4 ? q(x.slice(2)) : null};
    };
  const ctx = {
    P: {},
    prior: 0,
    LEVEL: C.LEVEL,
    PICKD: {P: C.TARGET_P, AIM: C.AIM},
    aimOf: C.aimOf,
    fmtOff: C.fmtOff,
    pfmt: () => st.fmt || {},
    sig,
    ELO: C.ELO,
    PGD: st.gd || {},
    ability: n => C.abilityOf(ctx.P, n, ctx.prior, (gen[n] || {}).from),
    drawPhotos: Object.assign(n => data(n), {fn: () => data}),
    shareW: (list, ws) => ws,
    examOn: () => false, // the exam is not replayed
    examReady: () => false,
    pick: L => L[Math.floor(Math.random() * L.length)],
    rnd: () => Math.random()
  };
  vm.createContext(ctx);
  vm.runInContext('Math.random = () => rnd();', ctx);
  vm.runInContext(src + '\nthis.M = {reachOf, reachPick, drawW, aimP, REACH, setLast: L => (lastQs = L)};', ctx);
  const M = ctx.M;
  return {
    // The state the next answer is read on: the progress P and the first-launch answer's prior then.
    at(P, prior = 0) {
      ctx.P = P || {};
      ctx.prior = prior;
    },
    ability: n => ctx.ability(n),
    aim: () => M.aimP(),
    // The reach of unit n for a question in format f ('' the draw's: its most generous format; 'again', 'qduel').
    reach: (n, f = '') => M.reachOf(n, ctx.ability(n), ctx.drawPhotos, f),
    // The chance reachPick gives a contrast question on the units L in format f: the best reach among them.
    gate: (L, f) => Math.max(...L.map(n => M.reachOf(n, ctx.ability(n), ctx.drawPhotos, f))),
    // model.js reachPick itself, on a chosen random draw (a test's cross-check of gate).
    pickWith: (L, f, r) => ((ctx.rnd = () => r), M.reachPick(L, f)),
    drawW: n => M.drawW(n, ctx.ability(n)),
    setLast: L => M.setLast(L),
    REACH: M.REACH
  };
}

// One player's replay, an answer at a time: onStep(row, P, prior, i) before each answer, with the progress P before it
// and the prior the first-launch history gives at its time (core.js startPriorAt); then core.js replayProgress with that
// history as starts ('p' is the replay id) steps the state by the answer. Returns the state after the last answer.
function replayPlayer(L, start, opts, onStep) {
  let state = null;
  L.forEach((r, i) => {
    const P = state && state.p ? state.p.P : {};
    onStep(r, P, C.startPriorAt(start, r[1]), i);
    state = C.replayProgress([r], {...opts, start: state || undefined, starts: start ? {p: start} : {}});
  });
  return state;
}

// The players of the Answers tab (a Sheets values reply, or its rows), coral rows only: [{key, first, L}] in time order of
// their first answer: L the replay rows (after the last progress reset, each id once, in time order: a stable sort), first
// the time of their first answer. starts: startsFrom's map. The answers a deleted account left ("~deleted <id>", Code.gs
// anonFlag_ 2: they rate the photos, no ability, and their records are gone) are no player.
function logPlayers(V, {tz = 8, starts = new Map()} = {}) {
  const H = V[0][0] === 'Name' ? 1 : 0,
    rows = idRowsIn(C.subjRows(V.slice(H))),
    by = new Map();
  rows.forEach(r => (by.has(lc(r[0])) ? by.get(lc(r[0])).push(r) : by.set(lc(r[0]), [r])));
  return [...by]
    .filter(([key]) => key.indexOf('~deleted ') !== 0)
    .map(([key, R], order) => {
      const reset = (starts.get(key) || {}).reset || 0,
        times = R.map(r => timeOf(r[1], tz)).filter(x => x);
      return {
        key,
        order,
        first: times.length ? Math.min(...times) : 0,
        L: onceById(R.filter(r => timeOf(r[1], tz) > reset))
          .map(r => rowOf('p', r, tz))
          .sort((a, b) => a[1] - b[1])
      };
    })
    .sort((a, b) => a.first - b.first || a.order - b.order);
}

// The route a logged question came by (quiz.js; the mode and the number of choices say it): 'again' and 'qduel' (the contrast
// questions, gated by reachPick), 'custom' (the custom quiz, quiz|s: drawn among the player's selection, customDraw), 'draw'
// (the photo quiz's weighted draw: plain, typed, Find the X, exam, comeback), 'duel' (the Duel tab, planDuel) and 'live' (the
// live game, liveLog: the trainer's questions), 'other' (any mode this tool does not know).
function routeOf(mode, nch) {
  const m = String(mode || ''),
    fk = C.fmtOf(m, nch);
  if (/^live(\||$)/.test(m)) return 'live';
  if (/^quiz-duel/.test(m)) return 'duel';
  if (!/^quiz/.test(m)) return 'other';
  if (nch === 2 && fk === 'again') return 'again';
  if (nch === 2 && fk === 'qduel') return 'qduel';
  return /^quiz\|s(\||$)/.test(m) ? 'custom' : 'draw';
}
// The routes that move the repeat window (nextTarget), and those before which the weighted draw ran.
const WINDOW = ['draw', 'custom', 'qduel'],
  DREW = ['draw', 'qduel'];
const LOG_SC = C.LOG_SC;

// The answer's full expectation: the logged e is g + (1 - g) R sig(S (th - dm)) (core.js scoreAnswer: g the guess rate, R the
// comeback's recall and S the shared slope, both in the scoring record), without its format's offset df, which moves the
// sigmoid's argument by S df (eloStep takes dm - df). R stays outside the sigmoid. null: no usable expectation.
function fullExpectation(e, k, sc, df) {
  const g = k === Infinity ? 0 : 1 / k,
    Rr = sc && typeof sc.r === 'number' && sc.r > 0 ? sc.r : 1,
    S = sc && typeof sc.s === 'number' && sc.s > 0 ? sc.s : 1;
  if (e === null || !(e > g)) return null;
  const x = Math.min(0.999, Math.max(0.001, (e - g) / (1 - g) / Rr));
  return g + (1 - g) * Rr * sig(logit(x) + S * df);
}

// The log's replay and readings. o: V (the tab's values), lo, stats, data (data.json), starts (startsFrom's map, none: every
// player new to corals), from (ms), tz, min, units. Returns {players: [{label, answers, recs, ...}], pooled, ...}.
function readLog(o) {
  const st = o.stats || {},
    fmt = st.fmt || {},
    lo = o.lo,
    starts = o.starts || new Map(),
    gen = Object.fromEntries(Object.entries((o.data || {}).gen || {}).map(([n, g]) => [n, {look: g.look || [], fam: g.fam, from: g.from}])),
    reader = reachReader({lo, stats: st, gen, model: o.model}),
    opts = {gen, mem: st.mem, conf: st.conf, fmt, gd: st.gd, photos: st.photos},
    all = logPlayers(o.V, {tz: o.tz, starts}),
    players = all.filter(p => p.first >= (o.from || 0));
  const out = {players: [], withStart: 0, seen: players.length, reach: reader.REACH};
  players.forEach((pl, pi) => {
    // Pseudonyms by first answer among the players read (never a name).
    if (pl.L.length < (o.min === undefined ? 20 : o.min)) return;
    const start = (starts.get(pl.key) || {}).start || null;
    if (start) out.withStart++;
    const recs = [],
      draw = {before: [], after: []},
      last = [];
    // Which units the player has opened (model.js introduced: not closed, and asked or in the intro map). A live game's answer
    // on a unit the path has not opened counts as evidence and keeps it closed (introLive, rule L4): an answer given by any
    // other route is a unit the quiz asked, so opened; else the saved intro map says, by its entry's time: opened by a card,
    // the first cards or Open all (kind s, c or a, from its time on), never a closed mark (kind b). The saved map is the
    // last state: a unit closed again by One at a time is read by its answers, a limit; without a saved map, by its answers.
    const intro = (starts.get(pl.key) || {}).intro || {},
      normal = new Set(),
      opened = (n, t) => {
        const e = intro[n];
        return normal.has(n) || (Array.isArray(e) && e[3] !== 'b' && !(Number(e[2]) > t));
      };
    const state = replayPlayer(pl.L, start, opts, (r, P, prior) => {
      reader.at(P, prior);
      const t = r[2],
        chs = String(r[10]).split(/\s+/).filter(Boolean),
        fk = C.fmtOf(r[5], chs.length),
        route = routeOf(r[5], chs.length),
        contrast = route === 'again' || route === 'qduel',
        // The units the draw can ask: answered, and opened (see opened below), not merely given an answer by a live game.
        met = Object.keys(P).filter(n => n !== C.LEVEL && (P[n].ok || 0) + (P[n].ko || 0) > 0 && n in lo && opened(n, r[1])),
        fresh = !((P[t] || {}).ok || (P[t] || {}).ko),
        drew = DREW.includes(route);
      reader.setLast(last.slice());
      // The draw as it stood before the answer, read where the app drew (before a draw question, or a duel slipped in; not
      // before an Again, the Duel tab or the live game): each unit in the pool weighs drawW (x 0.1 among the last 4 drawn)
      // before the rule, x its reach after it.
      const wb = {},
        R = {};
      met.forEach(n => {
        wb[n] = reader.drawW(n) * (last.includes(n) ? 0.1 : 1);
        R[n] = reader.reach(n, '');
      });
      const tb = met.reduce((a, n) => a + wb[n], 0),
        ta = met.reduce((a, n) => a + wb[n] * R[n], 0);
      let share = null;
      if (drew && met.length >= 2 && tb > 0 && ta > 0) {
        share = [met.filter(n => R[n] < OUT).reduce((a, n) => a + wb[n], 0) / tb, met.filter(n => R[n] < OUT).reduce((a, n) => a + wb[n] * R[n], 0) / ta];
        draw.before.push(share[0]);
        draw.after.push(share[1]);
      }
      recs.push({
        t,
        ok: r[4],
        fk,
        route,
        contrast,
        fresh,
        drew,
        share,
        last: last.slice(),
        e: fullExpectation(r[7], C.kOf(r[5], r[10]), r[LOG_SC], C.fmtOff(fmt, fk)),
        // The unit's reach in the question's own format; for a contrast question, the pair's gate too.
        reach: reader.reach(t, contrast ? fk : ''),
        gate: contrast ? reader.gate(chs, fk) : null,
        aim: reader.aim()
      });
      // The repeat window (model.js lastQs, the last 4 drawn) is moved by nextTarget only: a draw question, the custom quiz's
      // and the duel slipped in (which takes the place of the unit drawn). Not an Again, which returns before the draw,
      // nor the Duel tab or the live game, which choose their questions apart from it.
      if (WINDOW.includes(route)) {
        last.push(t);
        if (last.length > 4) last.shift();
      }
      if (route !== 'live') normal.add(t);
    });
    const P = state && state.p ? state.p.P : {};
    let units = null;
    if (o.units) {
      const lastT = pl.L.length ? pl.L[pl.L.length - 1][1] : 0;
      reader.at(P, C.startPriorAt(start, lastT));
      units = Object.keys(P)
        .filter(n => n !== C.LEVEL && n in lo)
        .sort((a, b) => (P[b].ok || 0) + (P[b].ko || 0) - (P[a].ok || 0) - (P[a].ko || 0))
        .map(n => {
          const x = recs.filter(c => c.t === n);
          return {n, answers: x.length, right: mean(x.map(c => c.ok)), expected: mean(x.filter(c => c.e !== null).map(c => c.e)), ability: reader.ability(n), reach: reader.reach(n, '')};
        });
    }
    out.players.push({label: 'P' + (pi + 1), answers: pl.L.length, start: !!start, recs, draw, units});
  });
  // Only the Agains and duels are pooled, by their gate (every player has the same gate rule); the draw's figures stay per
  // player: pooling them across players is a reading of its own (REE-377).
  out.pooled = {con: out.players.flatMap(p => p.recs.filter(c => c.contrast))};
  return out;
}

const gateBands = [
  [0.9, 1.01],
  [0.5, 0.9],
  [0, 0.5]
];
// The report of readLog's result, as lines of text.
function reportLog(res, o = {}) {
  const lines = [],
    N = res.seen;
  lines.push(`Within reach on the real log: coral answers${o.fromText ? ` of the players who started at ${o.fromText} or later` : ''}, ${N} players read.`);
  lines.push(
    o.starts
      ? `First-launch history (starts): ${res.withStart} of the ${res.players.length} players reported have a record; the others replay with the default player's prior, as the sheet does.`
      : 'No --starts: every player replayed as new to corals (prior 0), which lowers the abilities of a player who answered otherwise.'
  );
  lines.push(`Reach: model.js reachOf (REACH ${res.reach}), one answer at a time on the state before it; out of reach: reach < ${OUT}.`);
  lines.push('Per player: answers; answers on a unit already answered and their right %; the draw questions among them that were on units');
  lines.push("out of reach, and their right %; the draw's share on units out of reach, before -> after the rule; the Agains and duels slipped");
  lines.push("in (share, right %, the other answers' right %), the gate's mean (reachPick: the best reach of the pair, in the question's format)");
  lines.push('and the right % where it is >= 0.5 and under.\n');
  res.players.forEach(p => {
    const A = p.recs.filter(c => !c.fresh),
      D = A.filter(c => c.route === 'draw'),
      out = D.filter(c => c.reach < OUT),
      con = p.recs.filter(c => c.contrast),
      rest = p.recs.filter(c => !c.contrast),
      cOk = con.filter(c => c.gate >= OUT),
      cLo = con.filter(c => c.gate < OUT);
    lines.push(
      `${p.label}${p.start || !o.starts ? '' : ' (no first-launch record)'}: ${p.answers} answers; on a unit already answered ${A.length}, right ${pc(mean(A.map(c => c.ok)))}; ` +
        `draw questions out of reach ${out.length} of ${D.length} (${pc(out.length / D.length)}), right ${pc(mean(out.map(c => c.ok)))}; draw on out of reach ${pc(mean(p.draw.before))} -> ${pc(mean(p.draw.after))}`
    );
    lines.push(
      `    Again and duels ${con.length} (${pc(con.length / p.answers)}), right ${pc(mean(con.map(c => c.ok)))}, others right ${pc(mean(rest.map(c => c.ok)))}; ` +
        `gate mean ${pc(mean(con.map(c => c.gate)))}; right where the gate is >= 0.5: ${pc(mean(cOk.map(c => c.ok)))} (${cOk.length}), under: ${pc(mean(cLo.map(c => c.ok)))} (${cLo.length})`
    );
    // Hindsight arithmetic, not a replay: each contrast question kept with its gate's chance, the rest of it taken at the
    // player's right rate on the other questions.
    const restR = mean(rest.map(c => c.ok)),
      hs = (rest.reduce((a, c) => a + c.ok, 0) + con.reduce((a, c) => a + c.gate * c.ok + (1 - c.gate) * restR, 0)) / p.answers;
    if (con.length) lines.push(`    hindsight: right ${pc(mean(p.recs.map(c => c.ok)))} -> about ${pc(hs)} (contrast questions kept at their gate's chance)`);
    (p.units || []).forEach(u =>
      lines.push(`    ${u.n.padEnd(16)} ${String(u.answers).padStart(3)} right ${pc(u.right)} expected ${pc(u.expected)}  ability ${f2(u.ability)} reach ${f2(u.reach)}`)
    );
  });
  const PC = res.pooled.con;
  lines.push(
    `\nAgain and duels pooled: ${PC.length}, right ${pc(mean(PC.map(c => c.ok)))}; the gate's mean ${pc(mean(PC.map(c => c.gate)))}; by gate: ` +
      gateBands
        .map(([a, b]) => {
          const L = PC.filter(c => c.gate >= a && c.gate < b),
            E = L.filter(c => c.e !== null);
          return `[${a}, ${Math.min(1, b)}) ${L.length} right ${pc(mean(L.map(c => c.ok)))} expected ${pc(mean(E.map(c => c.e)))}`;
        })
        .join('; ')
  );
  return lines.join('\n');
}
const f2 = x => (isFinite(x) ? x.toFixed(2) : '-');

function log() {
  const J = JSON.parse(fs.readFileSync(arg('log'), 'utf8')),
    tz = Number(arg('tz', 8)),
    from = arg('from', ''),
    files = argAll('starts'),
    res = readLog({
      V: Array.isArray(J) ? J : J.values,
      lo: JSON.parse(fs.readFileSync(arg('lo'), 'utf8')),
      stats: JSON.parse(fs.readFileSync(arg('stats'), 'utf8')),
      data: JSON.parse(fs.readFileSync(arg('data', path.join(__dirname, '..', 'data.json')), 'utf8')),
      starts: files.length ? startsFrom(files.map(f => JSON.parse(fs.readFileSync(f, 'utf8')))) : null,
      from: from ? timeOf(from, tz) : 0,
      tz,
      min: arg('min') === null ? undefined : Number(arg('min')),
      units: process.argv.includes('--units')
    });
  console.log(reportLog(res, {fromText: from, starts: files.length > 0}));
}

if (require.main === module) {
  if (process.argv.includes('--sim')) {
    const i = process.argv.indexOf('--sim');
    sim(process.argv.slice(i + 1).filter(a => !a.startsWith('--')));
  } else if (arg('log')) log();
  else console.log('usage: node tools/reachsim.js --sim before.json after.json | --log answers.json --lo lo.json --stats stats.json [--starts tab.json]');
}
module.exports = {DATA_KEYS, routeOf, fullExpectation, timeOf, rowOf, onceById, dataOf, startsFrom, reachReader, replayPlayer, logPlayers, readLog, reportLog, OUT};
