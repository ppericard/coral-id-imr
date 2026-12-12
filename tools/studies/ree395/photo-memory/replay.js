// REE-395, the state's photo memory: the replay that estimates the memory part and judges the player state with and
// without it on the real answer log (tools/studies/ree395/photo-memory/README.md; rule L12). Read-only and offline: it
// reads the export of prep.js and the folds of ../rewrite-pr6/folds.py (its `pure` fit: the model PR 6's state starts
// from), both outside the repository, and prints aggregates only (devices as D1, D2...).
//
//   node tools/studies/ree395/photo-memory/replay.js <export-ob.json> <folds.json> [--json <report.json>] [--state <state.json>]
//        [--baseline v1|live]
//
// The predictions of each answer, each made before the answer:
//   base    the player state as PR 6 built it (../rewrite-pr6/replay.js, its `pure` build), replayed from the first row
//           of the extract; for a test player the pooled side is the fit of the other players and the two process
//           noises are estimated on them;
//   photo   the same with the photo memory (core.js stateParts, M.p.photo), a memory being of the observation shown
//           (prep.js `ob`). Its two numbers are estimated on the other players, with the two noises (ESTIMATE): its
//           spread and its rate (how fast a memory goes back to nothing, per answer of the player) are those that
//           predict best the others' returns, the answers that show an observation the player had met, the only ones a
//           memory speaks of. The spread is then shrunk toward 0, "no memory", by how far the players' own gains on
//           their returns stand from chance (shrink): few returns, or gains no clearer than their noise, keep nothing;
//   raw     the photo arm without the shrinkage: the spread that predicts the others' returns best, as it comes.
//           Exploratory, added after the first real run, where the shrinkage kept nothing: shown beside, with its own
//           reading of the bar, which stays judged on `photo`;
//   today   today's scorer replayed (core.js scoreAnswer, the Elo steps) as frozen in the baseline named (--baseline: v1
//           by default, tools/baseline/; live: this checkout's core.js), read with the format's logged offset;
//   logged  the Expected the app logged at the time, read the same way: the full prediction the served selection reads.
//
// The model with a memory of spread s (modelOf). The pooled fit has no memory level: what a player holds of each photo
// is folded into its curve, which is flatter for it. With the memory in the model the same answers are a steeper curve:
// every mean and spread of the fit times k = sqrt(1 + ST_LN s^2), ST_LN the constant of the state's own approximation
// (core.js). At that k the chance of a question on a photo never shown is the fit's own, so the memory changes a
// prediction only where the player has met the photo. The pooled marginal-likelihood fit itself cannot give s: on
// simulated answers shaped like the log it returns a tenth of a known spread (the note's addendum).
//
// THE BAR (Pierre's decision of 2026-12-08 05:21 Manila builds the part; declared here before the real run):
//   1. the return of a missed photo: on the answers that show a photo the device missed the last time it saw it, the
//      absolute right minus expected, pooled over the test players' answers, with the part at or below the logged
//      Expected's on the same answers. Read from BAR.back answers; under that, "the measure cannot tell";
//   2. overall: the prediction not worse with the part. The measure is the mean over the test players of their own mean
//      next-answer log-loss, without the part minus with it; "not worse" is a mean at or above 0, or one below 0 within
//      chance (the exact sign-flip test over the players, two-sided, BAR.alpha). The mean, its interval, the players
//      better and worse and the p are shown either way.
// A subject's bar is met when both hold; a subject where 1 cannot be read is judged on 2 and says so. Calibration, the
// part against today and logged, the first 100 answers left out, the formats and PR 1's burst reading are shown beside,
// exploratory. Players are the unit; a test player has at least 100 answers PR 5's fit reads in the subject.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const T6 = require('../rewrite-pr6/replay.js');
const BL = require(path.join(REPO, 'tools', 'baseline', 'load.js'));
// Today's scorer, the today arm's (and the logged Expected's reading): the frozen baseline the command line names
// (--baseline, v1 by default; live: this checkout's core.js; tools/baseline/README.md), this checkout's core.js when
// the file is required.
let TODAY = C;
// How the search weighs the others' answers (PR 6's meanLoss): --weigh, 'answers' by default (the runs of 2026-12-08);
// 'players' is the weighting the first run of REE-478's refit tried, which nothing serves; the other weighting is
// estimated on every player beside it for the record.
let WEIGH = 'answers';

const BAR = {back: 30, alpha: 0.05};
const MIN_CELL = 20; // a player informs a format from this many answers in it (exploratory rows)
const BURST = {skip: 100, window: 20, min: 10}; // PR 1's reading, its numbers
// The search's bounds, on log10: a noise or a rate from 1e-6 to 1 per answer (PR 6's), the memory's spread between the
// bounds of Q316's estimator (tools/studies/q316/fit.py SD_LO, SD_HI); 0 is tried for each. rounds: PR 6's two.
// min: a player informs the memory's shrinkage from this many returns (PR 1's number for a device's own figure).
const ESTIMATE = {rate: [-6, 0], spread: [Math.log10(0.005), Math.log10(5)], rounds: 2, min: 10};
const {SD_FLOOR, signFlip, paired, gap} = T6;
const clip = p => Math.min(1 - 1e-12, Math.max(1e-12, p));
const logloss = (p, y) => -Math.log(clip(y ? p : 1 - p));
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const r4 = x => Math.round(x * 1e4) / 1e4;

// ---- The model of a fold (core.js stateParts M). q: [root noise, unit noise, the memory's spread, its rate]. A spread
// under Q316's boundary is no memory: PR 6's model as it is. Above it, the fit's means and spreads times k (the
// header), the nodes' variances times its square, and the memory.
const hasPhoto = q => (q[2] || 0) >= SD_FLOOR;
function modelOf(fold, q) {
  const M = T6.modelOf(fold, q);
  if (!hasPhoto(q)) return M;
  const s = q[2],
    k = Math.sqrt(1 + C.ST_LN * s * s);
  M.c = r4(M.c * k);
  ['root', 'unit'].forEach(n => (M.p[n][0] = r4(M.p[n][0] * k)));
  M.p.photo = [s, q[3] || 0];
  M.b.forEach(L => {
    L.sd = r4(L.sd * k);
    Object.keys(L.nodes).forEach(n => (L.nodes[n] = [r4(L.nodes[n][0] * k), r4(L.nodes[n][1] * k * k)]));
  });
  return M;
}
// A subject's model as state.json keeps it, in the shape the core reads (PR 6's reader: the head, then the levels).
const stateModel = T6.stateModel;

// ---- One subject's replays. rows: the export's rows of the subject; gen: its replay units. T: today's scorer (a core
// module: a baseline's, tools/baseline/load.js) and genT its replay units, built by its own code; this checkout's by
// default.
function replays(rows, gen, T = C, genT = gen) {
  const byRow = new Map(rows.map(x => [x.row, x]));
  const players = [...new Set(rows.map(x => x.p))];
  const mine = {};
  players.forEach(p => (mine[p] = rows.filter(x => x.p === p).map(x => x.row)));
  // met: the answer shows an observation its player had been shown before (in the replay's order: by time, the rows of
  // one instant as they come)
  players.forEach(p => {
    const seen = new Set();
    rows
      .filter(x => x.p === p)
      .sort((a, b) => a.row[1] - b.row[1])
      .forEach(x => {
        x.met = (x.ob || []).some(o => seen.has(o));
        (x.ob || []).forEach(o => seen.add(o));
      });
  });
  const keys = r => {
    const x = byRow.get(r);
    return {unit: x.u, species: x.sp || '', fmt: x.fmt};
  };
  const ph = r => byRow.get(r).ob || [];
  const today = () => {
    const out = new Map();
    players.forEach(p => T.replayProgress(mine[p], {gen: genT, onAnswer: (r, a) => out.set(byRow.get(r), a.e)}));
    return out;
  };
  const state = (p, M, fix, out) => C.replayProgress(mine[p], {gen, state: {M, keys, ph, fix}, onAnswer: (r, a) => out.set(byRow.get(r), a.e)});
  return {players, today, state};
}

// The full prediction: the chance read with the format's logged offset (core.js holdE), as the opening hold reads it;
// T: the scorer whose holdE reads it (today's). PR 6's.
const full = T6.full;

// The search on one number: a golden section of f over [lo, hi], twelve steps (PR 6's, with its bounds given). Returns
// [the point, f there]. The refit's joint search (../refit/refit.js) uses it too.
const GOLD = (Math.sqrt(5) - 1) / 2;
function golden(f, [lo, hi]) {
  let a = lo,
    b = hi,
    c = b - GOLD * (b - a),
    d = a + GOLD * (b - a),
    fc = f(c),
    fd = f(d);
  for (let i = 0; i < 12; i++) {
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - GOLD * (b - a);
      fc = f(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + GOLD * (b - a);
      fd = f(d);
    }
  }
  return fc < fd ? [c, fc] : [d, fd];
}

// ---- The memory's spread and rate, estimated with the two process noises: the four numbers that give the others'
// answers the lowest next-answer log-loss, the pooled side held (those players' answers are already in it). PR 6's
// search with two more coordinates: a golden section on log10 of each in turn, ESTIMATE.rounds times, 0 tried for each;
// from no memory, so the first pass finds the noises PR 6 finds. A spread that ends under Q316's boundary is 0.
function estimate(R, train, fold, judged, unshrunk = false, weigh = WEIGH) {
  const run = q => {
    const out = new Map();
    train.forEach(p => R.state(p, modelOf(fold, q), true, out));
    return out;
  };
  // back: only the answers that show an observation the player had met (the only ones a memory speaks of); the loss
  // weighed as weigh says (PR 6's meanLoss: pooled over the answers, or each player's mean then the mean over them)
  const loss = (q, back) => T6.meanLoss(run(q), x => judged(x) && (!back || x.met), weigh);
  // What is kept of a spread (the header's shrinkage): from each player's own gain on their returns, the memory against
  // none. {keep, t, players}.
  const kept = q => {
    const sums = out => {
      const o = {};
      out.forEach((e, x) => {
        if (!judged(x) || typeof e !== 'number' || !x.met) return;
        const t = (o[x.p] = o[x.p] || [0, 0]);
        t[0] += logloss(e, x.y);
        t[1]++;
      });
      return o;
    };
    const a = sums(run(q.map((x, j) => (j >= 2 ? 0 : x)))),
      b = sums(run(q)),
      g = Object.keys(a)
        .filter(p => a[p][1] >= ESTIMATE.min)
        .map(p => (a[p][0] - b[p][0]) / a[p][1]);
    return {...shrink(g), players: g.length};
  };
  let q = [1e-3, 1e-3, 0, 0],
    raw = 0,
    K = {keep: 0, t: 0, players: 0};
  for (let round = 0; round < ESTIMATE.rounds; round++)
    for (let i = 0; i < 4; i++) {
      if (i === 3 && !hasPhoto(q)) continue; // no memory: no rate to estimate
      // a noise is judged on every answer (PR 6's), the memory's spread and rate on the returns
      const at = v => q.map((x, j) => (j === i ? v : x)),
        f = v => loss(at(v), i >= 2),
        [x, fx] = golden(v => f(10 ** v), i === 2 ? ESTIMATE.spread : ESTIMATE.rate),
        f0 = f(0);
      if (i !== 2) {
        if (Math.min(fx, f0) < f(q[i])) q[i] = f0 <= fx ? 0 : 10 ** x;
        continue;
      }
      // the spread that predicts the returns best, then what the players' own gains keep of it
      raw = f0 <= fx ? 0 : 10 ** x;
      K = raw >= SD_FLOOR ? kept(at(raw)) : {keep: 0, t: 0, players: 0};
      q[2] = unshrunk ? raw : raw * Math.sqrt(K.keep);
      if (!hasPhoto(q)) q = [q[0], q[1], 0, 0];
    }
  q = q.map(x => Number(x.toPrecision(3)));
  if (!hasPhoto(q)) q = [q[0], q[1], 0, 0];
  // none: the same noises without the memory; stay: with a memory that never fades (the reading "decays or persists");
  // each on every answer, and on the returns (back)
  const none = [q[0], q[1], 0, 0],
    stay = [q[0], q[1], q[2], 0];
  return {q, raw: Number(raw.toPrecision(3)), ...K, loss: loss(q), none: loss(none), stay: loss(stay), back: {loss: loss(q, true), none: loss(none, true), stay: loss(stay, true)}};
}
// The shrinkage of an estimated variance toward 0, "no memory": the empirical-Bayes factor of one estimate x with
// standard error se under a prior centred on 0, max(0, 1 - se^2 / x^2) = max(0, 1 - 1 / t^2). x is the mean over the
// players of their own gain on their returns (log-loss without the memory minus with it), se its standard error, players
// as the unit. A gain that is not above 0, or fewer than two players to tell, keeps nothing.
function shrink(g) {
  const n = g.length,
    m = mean(g);
  if (n < 2 || !(m > 0)) return {keep: 0, t: n < 2 ? 0 : -1};
  const se = Math.sqrt(g.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1) / n),
    t = se > 0 ? m / se : Infinity;
  return {keep: Math.max(0, 1 - 1 / (t * t)), t};
}

// ---- The readings.
const ARMS = ['photo', 'raw', 'base', 'today', 'logged'];
// One cell of answers: per arm its log-loss (the mean of the players' means), expected % and calibration gap; the part
// against each other arm, per player (positive: the part predicts better).
function cell(xs, min) {
  const ps = [...new Set(xs.map(x => x.p))].filter(p => xs.filter(x => x.p === p).length >= min);
  const per = arm => ps.map(p => mean(xs.filter(x => x.p === p).map(x => logloss(x.pred[arm], x.y))));
  const out = {answers: xs.length, players: ps.length, right: mean(xs.map(x => x.y))};
  ARMS.forEach(a => {
    out[a] = {logloss: mean(per(a)), expected: mean(xs.map(x => x.pred[a])), gap: gap(xs.map(x => x.pred[a]), xs.map(x => x.y))};
  });
  const w = per('photo');
  ['base', 'today', 'logged'].forEach(a => (out['vs_' + a] = paired(per(a).map((v, i) => v - w[i]))));
  const u = per('raw');
  ['base', 'logged'].forEach(a => (out['raw_' + a] = paired(per(a).map((v, i) => v - u[i]))));
  return out;
}
// Right minus expected of a set of answers: pooled, and the mean of the devices' own (those with BURST.min answers).
// closer, further: the devices whose own figure is nearer 0 with the part than without, and those further from it.
function surprise(xs) {
  const out = {answers: xs.length, right: mean(xs.map(x => x.y))};
  const ps = [...new Set(xs.map(x => x.p))].filter(p => xs.filter(x => x.p === p).length >= BURST.min);
  out.devices = ps.length;
  const own = {};
  ARMS.forEach(a => {
    own[a] = ps.map(p => mean(xs.filter(x => x.p === p).map(x => x.y - x.pred[a])));
    out[a] = {pooled: mean(xs.map(x => x.y - x.pred[a])), device: mean(own[a]), lower: own[a].filter(v => v < 0).length};
  });
  ['photo', 'raw'].forEach(a => {
    out[a].closer = own[a].filter((v, i) => Math.abs(v) < Math.abs(own.base[i])).length;
    out[a].further = own[a].filter((v, i) => Math.abs(v) > Math.abs(own.base[i])).length;
  });
  return out;
}
// The bar of a subject from its readings (the header's rule). missed: the surprise of the returns of a missed photo;
// all: the cell of every judged answer.
function bar(missed, all, arm = 'photo') {
  const back =
    missed.answers < BAR.back
      ? {read: false, why: `under ${BAR.back} such answers: the measure cannot tell`}
      : {read: true, photo: missed[arm].pooled, base: missed.base.pooled, logged: missed.logged.pooled, met: Math.abs(missed[arm].pooled) <= Math.abs(missed.logged.pooled)};
  const d = arm === 'photo' ? all.vs_base : all.raw_base,
    overall = {gain: d.mean, ci95: d.ci95, better: d.better, worse: d.worse, p: d.p, met: d.mean >= 0 || d.p > BAR.alpha};
  return {back, overall, met: overall.met && (!back.read || back.met), on: back.read ? 'both readings' : 'the overall reading alone'};
}

function subject(s, rows, F) {
  const gen = T6.genOf(C, s),
    T = TODAY;
  const R = replays(rows, gen, T, T === C ? gen : T6.genOf(T, s));
  const out = {answers: rows.filter(x => x.fit).length, devices: R.players.length, test: F.test.length};
  const V = F.variants.pure;
  if (!V || !Object.keys(V.folds).length) {
    out.verdict = 'the measure cannot tell';
    return out;
  }
  const judgedRow = x => x.fit && typeof x.e === 'number' && !!x.row[C.LOG_SC];
  const today = R.today();
  // each answer's place in its device's answers of the subject, the units met for the first time in the previous ones
  // (PR 1's burst), and the device's last answer on a question that showed one of its photos (PR 6's reading, by photo)
  const seenU = {},
    firsts = {},
    count = {},
    lastOn = {};
  rows.forEach(x => {
    const n = (count[x.p] = (count[x.p] || 0) + 1),
      f = (firsts[x.p] = firsts[x.p] || []);
    x.newUnits = f.filter(i => i >= n - BURST.window && i < n).length;
    x.nth = n;
    const k = x.p + '|' + x.u;
    if (!seenU[k]) {
      seenU[k] = 1;
      f.push(n);
    }
    const fsOf = String(x.row[6] || '')
      .split(/\s+/)
      .filter(Boolean);
    const prev = fsOf.map(f2 => lastOn[x.p + '|' + f2]).filter(v => v !== undefined);
    x.back = !prev.length ? 'new' : prev.some(v => v === 0) ? 'missed' : 'right';
    fsOf.forEach(f2 => (lastOn[x.p + '|' + f2] = x.y));
  });
  // each test player from the others' fold: PR 6's state, then the state with the memory the others' answers estimate
  const preds = {base: new Map(), photo: new Map(), raw: new Map()};
  out.c = V.full.c;
  out.sd = V.full.sd;
  out.folds = {};
  F.test.forEach(p => {
    const others = R.players.filter(x => x !== p),
      N = T6.noises(R, others, V.folds[p], judgedRow, WEIGH),
      E = estimate(R, others, V.folds[p], judgedRow),
      U = estimate(R, others, V.folds[p], judgedRow, true);
    out.folds[p] = {noises: N.q, q: E.q, raw: U.q, keep: E.keep, t: E.t, players: E.players, gain: U.back.none - U.back.loss, fade: U.back.stay - U.back.loss};
    R.state(p, modelOf(V.folds[p], U.q), false, preds.raw);
    R.state(p, T6.modelOf(V.folds[p], N.q), false, preds.base);
    R.state(p, modelOf(V.folds[p], E.q), false, preds.photo);
  });
  const all = estimate(R, R.players, V.full, judgedRow),
    allRaw = estimate(R, R.players, V.full, judgedRow, true);
  const other = T6.WEIGHS.find(w => w !== WEIGH);
  out.every = {
    weigh: WEIGH,
    // the arm without the shrinkage on every player under the other weighting, for the record (not served)
    rawOther: {weigh: other, q: estimate(R, R.players, V.full, judgedRow, true, other).q},
    noises: T6.noises(R, R.players, V.full, judgedRow, WEIGH).q,
    q: all.q,
    raw: allRaw.q,
    keep: all.keep,
    t: all.t,
    players: all.players,
    gain: allRaw.back.none - allRaw.back.loss,
    fade: allRaw.back.stay - allRaw.back.loss
  };
  const xs = rows.filter(x => F.test.includes(x.p) && judgedRow(x) && typeof today.get(x) === 'number' && typeof preds.base.get(x) === 'number' && typeof preds.photo.get(x) === 'number' && typeof preds.raw.get(x) === 'number');
  out.judged = xs.length;
  xs.forEach(x => (x.pred = {photo: preds.photo.get(x), raw: preds.raw.get(x), base: preds.base.get(x), today: full(today.get(x), x, T), logged: full(x.e, x, T)}));
  out.all = cell(xs, 1);
  out.warm = cell(xs.filter(x => x.nth > BURST.skip), 1);
  // the test players with a judged answer (one whose answers all predate the logged Expected is never judged: PR 6's)
  out.perPlayer = F.test.filter(p => xs.some(x => x.p === p)).map(p => {
    const mine = xs.filter(x => x.p === p);
    return [p, mine.length, ...ARMS.map(a => mean(mine.map(x => logloss(x.pred[a], x.y))))];
  });
  out.formats = {};
  [...new Set(xs.map(x => x.fmt))].sort().forEach(f => (out.formats[f] = cell(xs.filter(x => x.fmt === f), MIN_CELL)));
  out.back = {};
  ['new', 'missed', 'right'].forEach(k => (out.back[k] = surprise(xs.filter(x => x.back === k))));
  // PR 1's burst, on every answer and on those that show a photo never shown: a memory can only be of the others
  out.burst = {};
  out.burstNew = {};
  [['0', n => n === 0], ['1', n => n === 1], ['2', n => n === 2], ['3+', n => n >= 3]].forEach(([k, f]) => {
    const b = xs.filter(x => x.nth > BURST.skip && f(x.newUnits));
    out.burst[k] = surprise(b);
    out.burstNew[k] = surprise(b.filter(x => x.back === 'new'));
  });
  out.bar = bar(out.back.missed, out.all);
  out.barRaw = bar(out.back.missed, out.all, 'raw');
  return out;
}

// ---- Printing.
const f4 = x => (typeof x === 'number' && isFinite(x) ? x.toFixed(4) : '-');
const f5 = x => (typeof x === 'number' && isFinite(x) ? x.toFixed(5) : '-');
const pc = x => (typeof x === 'number' && isFinite(x) ? (100 * x).toFixed(1) : '-');
const sg = x => (typeof x === 'number' && isFinite(x) ? (x >= 0 ? '+' : '') + (100 * x).toFixed(1) : '-');
function show(s, o) {
  console.log(`\n== ${s}: ${o.answers} answers the fit reads, ${o.devices} devices, ${o.test} test players`);
  if (o.verdict) return console.log('   ' + o.verdict);
  console.log(`   the fit: c ${o.c} sd ${JSON.stringify(o.sd)}`);
  const est = e => `[root noise, unit noise, spread, rate] kept ${JSON.stringify(e.q)}, as it comes ${JSON.stringify(e.raw)}, the share kept ${f4(e.keep)} (t ${f4(e.t)} over ${e.players} players); on the returns, as it comes: gained over no memory ${f5(e.gain)}, over a memory that never fades ${f5(e.fade)}`;
  console.log(`   on every player, weighed by ${o.every.weigh}: PR 6's noises ${JSON.stringify(o.every.noises)}; ${est(o.every)}`);
  console.log(`   as it comes, weighed by ${o.every.rawOther.weigh}: ${JSON.stringify(o.every.rawOther.q)}`);
  Object.keys(o.folds).forEach(p => console.log(`   without ${p}: ${est(o.folds[p])}`));
  const vs = (name, d) => ` | ${name} ${f4(d.mean)} [${f4(d.ci95[0])}, ${f4(d.ci95[1])}] p ${f4(d.p)} ${d.better}/${d.worse}`;
  const line = (name, c) =>
    console.log(
      `   ${name.padEnd(9)} n ${String(c.answers).padStart(5)} pl ${String(c.players).padStart(2)} right ${pc(c.right)}` +
        ARMS.map(a => ` | ${a} ll ${f4(c[a].logloss)} exp ${pc(c[a].expected)} gap ${f4(c[a].gap)}`).join('') +
        vs('base-photo', c.vs_base) +
        vs('base-raw', c.raw_base) +
        vs('logged-raw', c.raw_logged) +
        vs('today-photo', c.vs_today) +
        vs('logged-photo', c.vs_logged)
    );
  const sur = (name, c) =>
    console.log(
      `   ${name.padEnd(8)} n ${String(c.answers).padStart(5)} dev ${c.devices} right ${pc(c.right)}` +
        ARMS.map(a => ` | ${a} pooled ${sg(c[a].pooled)} device ${sg(c[a].device)} lower ${c[a].lower}`).join('') +
        ` | nearer 0 than base, further: photo ${c.photo.closer}, ${c.photo.further}; raw ${c.raw.closer}, ${c.raw.further}`
    );
  console.log(`   judged ${o.judged}`);
  line('all', o.all);
  line('past 100', o.warm);
  Object.keys(o.formats).forEach(k => line(k, o.formats[k]));
  console.log('   per player (photo/raw/base/today/logged): ' + o.perPlayer.map(r => `${r[0]} n${r[1]} ${r.slice(2).map(f4).join('/')}`).join('; '));
  console.log('   the photo before: new, missed, right (right minus expected, points)');
  Object.keys(o.back).forEach(k => sur(k, o.back[k]));
  console.log('   burst: new units in the previous 20 answers (right minus expected, points)');
  Object.keys(o.burst).forEach(k => sur(k, o.burst[k]));
  console.log('   burst, on photos never shown');
  Object.keys(o.burstNew).forEach(k => sur(k, o.burstNew[k]));
  const said = (name, b) =>
    console.log(
      `   ${name}: ${b.met ? 'met' : 'MISSED'} (on ${b.on}); the missed return: ` +
        (b.back.read ? `with ${sg(b.back.photo)} base ${sg(b.back.base)} logged ${sg(b.back.logged)}: ${b.back.met ? 'met' : 'missed'}` : b.back.why) +
        `; overall: without minus with ${f4(b.overall.gain)} [${f4(b.overall.ci95[0])}, ${f4(b.overall.ci95[1])}] ${b.overall.better}/${b.overall.worse} p ${f4(b.overall.p)}: ${b.overall.met ? 'not worse' : 'worse'}`
    );
  said('THE BAR', o.bar);
  said('the same reading of the arm without the shrinkage (exploratory)', o.barRaw);
}

if (require.main !== module) {
  module.exports = {modelOf, stateModel, estimate, golden, shrink, replays, cell, surprise, bar, hasPhoto, BAR, ESTIMATE, SD_FLOOR, signFlip};
  return;
}
const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [EXPORT, FOLDS] = argv;
if (!EXPORT || !FOLDS)
  throw new Error('usage: replay.js <export-ob.json> <folds.json> [--json <report.json>] [--state <state.json>] [--baseline v1|live] [--weigh answers|players]');
const BASE = opt('--baseline') || 'v1';
WEIGH = opt('--weigh') || 'answers';
if (!T6.WEIGHS.includes(WEIGH)) throw new Error('--weigh: ' + T6.WEIGHS.join(' or '));
TODAY = BL.scorer(BASE, C);
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if (inside(EXPORT) || inside(FOLDS) || (opt('--json') && inside(opt('--json')))) throw new Error('the export, the folds and the report stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree395/photo-memory/replay.js'); // one heavy run at a time (rule W24)
const X = JSON.parse(fs.readFileSync(EXPORT, 'utf8')),
  F = JSON.parse(fs.readFileSync(FOLDS, 'utf8')).subjects;
const report = {v: 1, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, baseline: BASE, subjects: {}};
console.log(`today's scorer: ${BASE === 'live' ? "this checkout's core.js" : 'baseline ' + BASE + ' (tools/baseline/)'}`);
Object.keys(F).forEach(s => {
  const o = (report.subjects[s] = subject(s, X.rows.filter(x => x.s === s), F[s]));
  show(s, o);
});
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(report, null, 1));
// The model the state starts from with its photo memory, per subject (core.js stateParts M), aggregates only: PR 6's
// fit on every player times k, the memory's spread and rate and the two noises estimated on every player, and the
// bar's figures. A subject whose answers give the memory no spread keeps PR 6's model.
if (opt('--state')) {
  const r5 = x => Number(x.toFixed(5));
  const subjects = {};
  Object.keys(F).forEach(s => {
    const o = report.subjects[s];
    if (o.verdict) return (subjects[s] = {verdict: o.verdict});
    const q = o.every.q,
      b = o.bar,
      folds = Object.values(o.folds).map(f => f.q);
    subjects[s] = {
      part: hasPhoto(q)
        ? {spread: q[2], rate: q[3], folds: {with: folds.filter(hasPhoto).length, of: folds.length, spread: [Math.min(...folds.map(f => f[2])), Math.max(...folds.map(f => f[2]))]}}
        : null,
      bar: {
        met: b.met,
        on: b.on,
        missed: b.back.read ? {answers: o.back.missed.answers, with: r4(b.back.photo), without: r4(b.back.base), logged: r4(b.back.logged), met: b.back.met} : null,
        overall: {players: o.all.players, gain: r5(b.overall.gain), better: b.overall.better, worse: b.overall.worse, p: r4(b.overall.p), met: b.overall.met}
      },
      // the arm without the shrinkage, exploratory: its four numbers on every player, what the shrinkage keeps of its
      // spread and from what, the factor k its model is PR 6's times, and the same reading of the bar
      unshrunk: (u => ({
        estimate: u,
        weigh: o.every.weigh,
        other: o.every.rawOther,
        kept: {share: r4(o.every.keep), t: r4(o.every.t), players: o.every.players},
        k: r4(hasPhoto(u) ? Math.sqrt(1 + C.ST_LN * u[2] * u[2]) : 1),
        bar: (x => ({
          met: x.met,
          missed: x.back.read ? {with: r4(x.back.photo), met: x.back.met} : null,
          overall: {gain: r5(x.overall.gain), better: x.overall.better, worse: x.overall.worse, p: r4(x.overall.p), met: x.overall.met}
        }))(o.barRaw)
      }))(o.every.raw),
      model: modelOf(F[s].variants.pure.full, q)
    };
  });
  // one level per line, its nodes one per line: a later fit changes the lines of the nodes that moved
  const body = Object.entries(subjects)
    .map(([s, o]) => {
      if (!o.model) return ` ${JSON.stringify(s)}: ${JSON.stringify(o)}`;
      const {b, ...head} = o.model;
      const lv = L => {
        const {nodes, ...meta} = L;
        return `    {"meta": ${JSON.stringify(meta)}, "nodes": {\n${Object.entries(nodes).map(([k, v]) => `     ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n    }}`;
      };
      return ` ${JSON.stringify(s)}: {\n  "part": ${JSON.stringify(o.part)},\n  "bar": ${JSON.stringify(o.bar)},\n  "unshrunk": ${JSON.stringify(o.unshrunk)},\n  "model": ${JSON.stringify(head)},\n  "levels": [\n${b.map(lv).join(',\n')}\n  ]\n }`;
    })
    .join(',\n');
  fs.writeFileSync(opt('--state'), `{"v": 1, "log": ${JSON.stringify(report.log)}, "bar": ${JSON.stringify(BAR)}, "subjects": {\n${body}\n}}\n`);
}
