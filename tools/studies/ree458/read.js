// REE-458: how fast the player state finds a player's level from the first answers, and what the first-launch answer
// adds to it (docs/reviews/2026-12-10-level-from-first-answers.md, its section 1 declared before the run). Read-only and
// offline: it reads the export of ../ree395/rewrite-pr6/prep.js, kept outside the repository, and prints aggregates only,
// devices as local labels D1, D2... (rules D1, D2, L12). Every rule it runs is the engine's: core.js replayProgress with
// the state as the sheet serves it (../ree395/switchon/levels.js stateSetup, liveRow), stateRoot, stateLv, and the
// removed level question's startCheck, CHOICE (kept in ./startrules.js, REE-475), START; only the root's prior (the served model's pr) changes between the arms.
//
//   node tools/studies/ree458/read.js <export.json> [--json <out.json>]
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const H = require('./startrules.js'); // the removed level question's rules, as served when the study ran (REE-475)
const {stateSetup, liveRow} = require(path.join(__dirname, '..', 'ree395', 'switchon', 'levels.js'));

// The rules of the reading, declared in the note's section 1 before any row was read.
const RULE = {
  TOL: 0.005, // a first logged Ability read as an answer (0.8 x p, under today's priors and the earlier ones)
  READ: [
    [0, 'new'],
    [0.32, 'imr'],
    [0.4, 'imr'],
    [0.8, 'know'],
    [1.0, 'know']
  ],
  FRESH_TOL: 0.01, // a first logged Ability read as the state's fresh start (stateLv of the served root, to 0.01)
  // Added for the re-run on whole histories (REE-481; the note's section 8): the first-launch question shipped on these
  // dates (#428 for the corals, #538 for every other subject), so a first row logged before them holds no answer and
  // reads as unread, whatever its Ability (the Elo then started every player at 0).
  ASKED: {coral: Date.parse('2026-11-04T09:30:00+08:00'), other: Date.parse('2026-11-05T07:04:00+08:00')},
  CAP: 200, // the replayable answers replayed per device and subject (rule L11's cap)
  WIN: [
    [1, 20],
    [21, 40],
    [41, 60]
  ],
  M: [0.05, 0.02], // Q1's margins on the chance of a right answer: primary, secondary
  GRID: Array.from({length: 17}, (_, i) => -2 + 0.25 * i), // the oracle's root means, around c, state logits
  NARROW: 0.25, // the exploratory arm's variance
  QUICK: [20, 0.01], // the reading: n*(0.05) <= 20 and the oracle's gain in 21-40 <= 0.01 nats ...
  SLOW: [40, 0.02], // ... or n*(0.05) > 40 or that gain > 0.02
  MOST: 2 / 3,
  FEW: 3, // fewer devices read in a subject: the measure cannot tell
  SIGN: 5 // a sign test from this many devices
};
const SUBJECTS = ['coral', 'fish', 'seaslug'];

const r3 = x => (x === null || x === undefined || !isFinite(x) ? null : Math.round(x * 1000) / 1000);
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const median = a => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y),
    h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const range = a => (a.length ? [r3(Math.min(...a)), r3(Math.max(...a))] : null);
const ll = (p, y) => -Math.log(Math.min(1 - 1e-6, Math.max(1e-6, y ? p : 1 - p)));
// An exact two-sided sign test: k successes of n, null under RULE.SIGN devices.
function signP(k, n) {
  if (n < RULE.SIGN) return null;
  const pmf = i => {
    let c = 1;
    for (let j = 0; j < i; j++) c = (c * (n - j)) / (j + 1);
    return c / 2 ** n;
  };
  const tail = Math.min(k, n - k);
  let p = 0;
  for (let i = 0; i <= tail; i++) p += pmf(i);
  return r3(Math.min(1, 2 * p));
}

// The answer a first logged Ability reads (RULE.READ), 'fresh' for the state's fresh start, null for none.
// t and s, when given: the first row's time (ms) and its subject; a row logged before the question shipped reads nothing.
function choiceOf(th, fresh, t, s) {
  if (typeof th !== 'number' || !isFinite(th)) return null;
  if (typeof t === 'number' && t < (s === 'coral' ? RULE.ASKED.coral : RULE.ASKED.other)) return null;
  const hit = RULE.READ.find(([v]) => Math.abs(th - v) <= RULE.TOL);
  if (hit) return hit[1];
  return Math.abs(th - fresh) <= RULE.FRESH_TOL ? 'fresh' : null;
}

// The subject's arms: the served state with the root's prior pr for every answer (the same [mean, variance] for each, or
// each answer's own), the model otherwise as served.
const withPr = (state, pr) => ({...state, M: {...state.M, pr}});
const allPr = x => ({new: x, imr: x, know: x});
// The declared prior of each answer on the state's scale: c + k (0.8 p - t0), the map served.js uses from the readers'
// scale (where the Elo started a fresh player, START.W x p) to the state's; variance V.
function declaredPr(M, V) {
  const [c, t0, k] = C.stateSc(M),
    out = {};
  H.CHOICE.opts.forEach(([id, v]) => (out[id] = [c + k * (C.START.W * v.p - t0), V]));
  return out;
}

// One replay of a device's rows (sorted, first CAP replayable answers): the state's chance before each replayable
// answer and what the fallback window reads of it.
function replay(rows, d, gen, state, c) {
  const E = [];
  C.replayProgress(rows, {
    gen,
    state,
    starts: c ? {[d]: {c, t: 0, at: 0}} : {},
    onAnswer: (r, x) => E.push({r, e: x.e, dm: x.d + (x.fam || 0) + (x.cf || 0), g: x.k > 0 && isFinite(x.k) ? Math.round(1000 / x.k) / 1000 : 0})
  });
  return E;
}
// The global level (readers' scale) after the device's n-th replayable answer: a replay of the rows up to it.
function levelAt(rows, E, n, d, gen, state, c) {
  if (E.length < n) return null;
  const upto = rows.slice(0, rows.indexOf(E[n - 1].r) + 1),
    P = (C.replayProgress(upto, {gen, state, starts: c ? {[d]: {c, t: 0, at: 0}} : {}})[d] || {}).P || {};
  return (P[C.LEVEL] || {}).th;
}
// The mean log-loss of the answers a..b (1-based) of a replay, null when the device has not all of them.
const winLL = (E, Y, [a, b]) => (E.length < b ? null : mean(E.slice(a - 1, b).map((x, i) => ll(x.e, Y[a - 1 + i]))));
// The gain of arm B over the neutral arm A in a window (nats per answer, positive: B predicts better); null when the device
// has not the whole window (never 0 from two missing windows).
const gainOf = (A, B, Y, w) => {
  const a = winLL(A, Y, w),
    b = winLL(B, Y, w);
  return a === null || b === null ? null : r3(a - b);
};
// Q1: the answers after which the two replays' chances stay within m: 0 if never apart, '>' + n if still apart at the end.
function settle(A, B, m) {
  const n = Math.min(A.length, B.length);
  let last = 0;
  for (let i = 0; i < n; i++) if (Math.abs(A[i].e - B[i].e) > m) last = i + 1;
  return last === n && n ? '>' + n : last;
}
const settleNum = x => (typeof x === 'number' ? x : Infinity);

function device(d, xs, setup, fresh, s) {
  const {gen, state} = setup,
    M = state.M,
    V = M.p.root[0] * M.p.root[0],
    c0 = C.stateSc(M)[0],
    choice = choiceOf(xs[0].row[8], fresh, xs[0].row[1], s),
    declared = choice && choice !== 'fresh' ? choice : null,
    all = xs.map(liveRow).map((r, i) => [r, i]);
  // the replay's own order (by time, the tab's order within a minute), so a prefix is a prefix of what it replays
  all.sort((a, b) => a[0][1] - b[0][1] || a[1] - b[1]);
  let rows = all.map(a => a[0]);
  const full = replay(rows, d, gen, state, '');
  if (full.length > RULE.CAP) rows = rows.slice(0, rows.indexOf(full[RULE.CAP - 1].r) + 1);
  const byRow = new Map(all.map(a => [a[0], xs[a[1]]])),
    neutral = replay(rows, d, gen, state, ''),
    Y = neutral.map(x => (byRow.get(x.r) || {}).y),
    out = {dev: d, first: r3(xs[0].row[8]), choice: choice || 'unread', answers: full.length, replayed: neutral.length};
  // the calendar days the device played the subject on (Dauin's day, UTC+8; the rows' times are to the minute)
  const days = new Set(xs.map(x => new Date(x.row[1] + 8 * 36e5).toISOString().slice(0, 10)));
  out.days = days.size;
  if (!choice) return out;
  const D = declaredPr(M, V),
    arm = (pr, c) => replay(rows, d, gen, withPr(state, pr), c),
    newA = arm(allPr(D.new), 'new'),
    knowA = arm(allPr(D.know), 'know');
  // Q1, the extremes (every fresh device)
  out.q1Extremes = Object.fromEntries(RULE.M.map(m => [m, settle(newA, knowA, m)]));
  out.llNeutral = RULE.WIN.map(w => r3(winLL(neutral, Y, w)));
  // Q2, the oracle: the root's mean on the grid with the lowest log-loss over answers 1-20
  if (neutral.length >= RULE.WIN[0][1]) {
    let best = null;
    RULE.GRID.forEach(g => {
      const A = arm(allPr([c0 + g, V]), 'new'),
        l = winLL(A, Y, RULE.WIN[0]);
      if (!best || l < best.l) best = {g, l, A};
    });
    const lv = C.stateLv(C.stateSc(M), c0 + best.g);
    out.oracle = {
      mean: r3(c0 + best.g),
      level: r3(lv),
      edge: best.g === RULE.GRID[0] || best.g === RULE.GRID[RULE.GRID.length - 1],
      gain: RULE.WIN.map(w => gainOf(neutral, best.A, Y, w)),
      // exploratory: the answer whose band (startBand, as startCheck reads a level) holds the oracle's start
      band: H.CHOICE.opts
        .map(o => o[0])
        .find(id => {
          const b = H.startBand(id);
          return lv > b[0] && lv <= b[1];
        })
    };
  }
  // Q3 inputs, the window as the app fills it (every replayable answer from the first), with the neutral level; for an
  // unknown answer, every answer's verdict (exploratory)
  const met = new Set(),
    W = neutral.slice(0, Math.max(...H.CHOICE.AT)).map(x => {
      const e = byRow.get(x.r);
      met.add(e.u);
      return [Math.round(x.dm * 100) / 100, x.g, e.y, e.nu === 0 ? 1 : 0, met.size];
    }),
    verdicts = c =>
      Object.fromEntries(
        H.CHOICE.AT.map(n => {
          if (W.length < n) return [n, 'short'];
          const lv = levelAt(rows, neutral, n, d, gen, state, '');
          return [n, H.startCheck(W.slice(0, n).map(w => w.slice(0, 4)), c, lv, W[n - 1][4], 0) || 'none'];
        })
      );
  out.levels = [20, 40, 60].map(n => r3(levelAt(rows, neutral, n, d, gen, state, '')));
  if (declared) {
    const decl = arm(D, declared),
      narrow = arm(
        Object.fromEntries(Object.keys(D).map(k => [k, [D[k][0], RULE.NARROW]])),
        declared
      );
    out.declaredMean = r3(D[declared][0]);
    out.q1 = Object.fromEntries(RULE.M.map(m => [m, settle(decl, neutral, m)]));
    out.gainDeclared = RULE.WIN.map(w => gainOf(neutral, decl, Y, w));
    // exploratory (section 1.5): the declared means with a narrow variance
    out.narrow = {q1: Object.fromEntries(RULE.M.map(m => [m, settle(narrow, neutral, m)])), gain: RULE.WIN.map(w => gainOf(neutral, narrow, Y, w))};
    out.q3 = verdicts(declared);
  } else out.q3Any = Object.fromEntries(H.CHOICE.opts.map(([id]) => [id, verdicts(id)]));
  return out;
}

function subject(s, xs) {
  const setup = stateSetup(s),
    M = setup.state.M,
    fresh = C.stateLv(C.stateSc(M), C.stateRoot(M, '')[0]),
    by = new Map();
  xs.forEach(x => (by.has(x.p) ? by.get(x.p).push(x) : by.set(x.p, [x])));
  const devs = [...by]
    .sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1)))
    .map(([d, a]) => device(d, a, setup, fresh, s));
  const read = devs.filter(x => x.choice !== 'unread'),
    decl = read.filter(x => x.q1),
    with40 = read.filter(x => x.oracle && x.oracle.gain[1] !== null),
    n05 = decl.map(x => settleNum(x.q1[0.05])),
    nx05 = read.filter(x => x.q1Extremes).map(x => settleNum(x.q1Extremes[0.05])),
    og = with40.map(x => x.oracle.gain[1]),
    wins = i => decl.filter(x => x.gainDeclared[i] !== null),
    sum = {
      rv: setup.rv,
      model: M.v,
      fresh: r3(fresh),
      rows: xs.length,
      devices: devs.length,
      choices: Object.fromEntries([...new Set(devs.map(x => x.choice))].map(c => [c, devs.filter(x => x.choice === c).length])),
      q1: {
        declaredVsNeutral05: {devices: decl.length, median: median(n05), range: range(n05.filter(isFinite)), open: n05.filter(x => !isFinite(x)).length},
        newVsKnow05: {devices: nx05.length, median: median(nx05), range: range(nx05.filter(isFinite)), open: nx05.filter(x => !isFinite(x)).length}
      },
      q2: {
        declaredBeatsNeutral: RULE.WIN.map((w, i) => {
          const a = wins(i),
            k = a.filter(x => x.gainDeclared[i] > 0).length;
          return {win: w.join('-'), devices: a.length, better: k, median: r3(median(a.map(x => x.gainDeclared[i]))), p: signP(k, a.length)};
        }),
        // an oracle on the grid's edge: its best start may lie beyond, so its gain is a lower bound
        oracleEdge: read.filter(x => x.oracle && x.oracle.edge).length,
        narrow: RULE.WIN.map((w, i) => {
          const a = decl.filter(x => x.narrow.gain[i] !== null);
          return {win: w.join('-'), devices: a.length, better: a.filter(x => x.narrow.gain[i] > 0).length, median: r3(median(a.map(x => x.narrow.gain[i])))};
        }),
        oracleGain: RULE.WIN.map((w, i) => {
          const a = read.filter(x => x.oracle && x.oracle.gain[i] !== null).map(x => x.oracle.gain[i]);
          return {win: w.join('-'), devices: a.length, median: r3(median(a)), range: range(a)};
        })
      },
      q3: {}
    };
  H.CHOICE.AT.forEach(n => {
    const a = decl.filter(x => x.q3[n] !== 'short');
    sum.q3[n] = {devices: a.length, lo: a.filter(x => x.q3[n] === 'lo').length, hi: a.filter(x => x.q3[n] === 'hi').length};
  });
  // the reading declared in section 1.7, on the devices with both figures
  const both = decl.filter(x => x.oracle && x.oracle.gain[1] !== null);
  const quick = both.filter(x => settleNum(x.q1[0.05]) <= RULE.QUICK[0] && x.oracle.gain[1] <= RULE.QUICK[1]).length,
    slow = both.filter(x => settleNum(x.q1[0.05]) > RULE.SLOW[0] || x.oracle.gain[1] > RULE.SLOW[1]).length;
  sum.reading = {
    devices: both.length,
    quick,
    slow,
    verdict:
      both.length < RULE.FEW ? 'cannot tell' : quick >= RULE.MOST * both.length ? 'quick' : slow >= RULE.MOST * both.length ? 'matters' : 'cannot tell'
  };
  // the same reading on the oracle alone, every read device (the declared answer unknown for some)
  sum.readingOracle = {devices: og.length, under01: og.filter(x => x <= RULE.QUICK[1]).length, over02: og.filter(x => x > RULE.SLOW[1]).length};
  return {summary: sum, devices: devs};
}

function run(file) {
  const X = JSON.parse(fs.readFileSync(file, 'utf8'));
  // the prep's record of the rows read, kept and dropped by reason (REE-481), when the export holds one
  const out = {extract: {first: X.first, last: X.last, rows: X.rows.length, ...(X.read ? {read: X.read} : {})}, rule: RULE, subjects: {}};
  SUBJECTS.forEach(s => {
    const xs = X.rows.filter(x => x.s === s);
    if (xs.length) out.subjects[s] = subject(s, xs);
  });
  return out;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (!args[0]) {
    console.error('usage: node tools/studies/ree458/read.js <export.json> [--json <out.json>]');
    process.exit(2);
  }
  const inside = f => {
    const rel = path.relative(REPO, path.resolve(f));
    return !rel.startsWith('..') && !path.isAbsolute(rel);
  };
  if (inside(args[0])) throw new Error('the export stays outside the repository (rule D2)');
  require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree458/read.js'); // one heavy run at a time (rule W24)
  const res = run(args[0]),
    j = args.indexOf('--json');
  if (j >= 0) fs.writeFileSync(args[j + 1], JSON.stringify(res, null, 1) + '\n');
  console.log(JSON.stringify(res, null, 1));
}
module.exports = {choiceOf, declaredPr, settle, signP, run, RULE};
