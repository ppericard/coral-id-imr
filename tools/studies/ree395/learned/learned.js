// REE-407 (part of REE-395): what a bar for "learned" on the engine's own estimate would mean on the real answer log
// (tools/studies/ree395/learned/README.md; rule L12). Read-only and offline: it reads the export of
// ../photo-memory/prep.js and the folds of ../rewrite-pr6/folds.py, both outside the repository, and prints aggregates
// only (devices as D1, D2..., never a name).
//
//   node tools/studies/ree395/learned/learned.js <export-ob.json> <folds.json> [--json <report.json>]
//   node tools/studies/ree395/learned/learned.js --check        (results.json against this file's own rules; no data)
//
// THE ENGINE'S STATE. The player state of core.js (stateParts, stateStep), with the model Pierre chose for the switch
// on (2026-12-08 07:39 Manila, «Ok pour b»): PR 6's `pure` fit, and for a subject with a photo memory the part without
// its shrinkage (../photo-memory/state.json `unshrunk.estimate`). Each test player (100 answers or more the fit reads)
// is replayed from the first row of the extract with the pooled side fitted on the other players (the fold); the two
// noises and the memory's two numbers are those of ../photo-memory/state.json, estimated on every player (a limit: the
// test player's answers are in them). The replay is the core's own (replayProgress); this tool steps the same parts
// beside it to read them, and stops if the two chances differ on any answer.
//
// THE ESTIMATE READ (declared before the run). For a player and a unit, before each of the player's answers on it and
// at the end of the log: the chance the state gives a question on that unit with a photo never met, no guess (g = 0),
// no lapse (R = 1), no format part and the specimen's species left at its unit's mean.
//   E      that chance, the uncertainty left on the player and the node folded in by the state's own formula;
//   Eany   the same with the spread of the species level folded in (a specimen of any species of the unit);
//   Ehard  the same for a specimen whose species part sits in the hardest tenth (1.2816 spreads), where the model has
//          a species level; null elsewhere: the model then has no spread inside a unit to read "degraded" from;
//   zb     how many standard deviations of what is still unknown (the player's parts, the unit's node) separate the
//          estimate from a bar b: the certainty that the chance is at or above b is Phi(zb).
//   Eown   the same chance from the player's answers on that unit alone, as rule L9's bar reads a unit ("from their
//          own answers on that unit only"): one part for the player on the unit, which starts at the subject's pooled
//          mean with the spread of a player's level and of a unit together, and moves with the answers on the unit
//          only, by the state's own step; the pooled parts and the photo memory as the state holds them.
// RULES compared (RULES below): the estimate at or above a bar (P80, P90, P95), the same from the unit's own answers
// (O80, O90, O95), a bar with a stated certainty (C90@90: 90% certain the chance is at least 0.90; C95@90, C90@95,
// C95@95), and the hardest tenth at 0.90 (H90).
// A rule awards a player's unit at the first of their answers on it before which it holds.
//
// THE READINGS (players as the unit, rules L11 and L12; exact sign-flip tests over the players, as PR 5 and PR 6):
//   1. first sight: the answers that show an observation the player has never met, by player, by experience (answers
//      before), by band of the estimate and on harder photos, right against expected. "Knowing rate" is the right rate
//      corrected for the guess, (right - g) / (1 - g), whose expectation is the chance without the guess;
//   2. breaks: right minus expected in the first answers after a break, by its length (the calendar), and by the time
//      and the answers since the player's last answer on the unit;
//   3. each rule: the units and players it awards in the extract and at its end, the answers it took, and what the
//      later first-sight answers on awarded and not awarded units show (false and missed awards);
//   4. the arithmetic of each rule in the model's own world (a mechanics reading, rule L11): a player whose level is
//      settled and gives a known chance q on a typical unseen specimen, a unit of average difficulty they know as their
//      level says; how many answers on it before each rule awards, and how often it awards a player below the bar.
// Limits a cell of answers: a player informs a cell from MIN answers in it; under MIN_PLAYERS players the cell is shown
// without a test.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const T6 = require('../rewrite-pr6/replay.js');
const PM = require('../photo-memory/replay.js');

const Z = {80: 0.8416, 90: 1.2816, 95: 1.6449}; // the normal quantiles of the certainties compared
const HARD_Z = 1.2816; // the hardest tenth of a level's spread
const RULES = [
  ['P80', e => e.E >= 0.8],
  ['P90', e => e.E >= 0.9],
  ['P95', e => e.E >= 0.95],
  ['O80', e => e.Eown >= 0.8],
  ['O90', e => e.Eown >= 0.9],
  ['O95', e => e.Eown >= 0.95],
  ['C90@90', e => e.z90 >= Z[90]],
  ['C95@90', e => e.z90 >= Z[95]],
  ['C90@95', e => e.z95 >= Z[90]],
  ['C95@95', e => e.z95 >= Z[95]],
  ['H90', e => e.Ehard !== null && e.Ehard >= 0.9]
];
const BAR_OF = {P80: 0.8, P90: 0.9, P95: 0.95, O80: 0.8, O90: 0.9, O95: 0.95,'C90@90': 0.9, 'C95@90': 0.9, 'C90@95': 0.95, 'C95@95': 0.95, H90: 0.9};
const MIN = 10; // a player informs a cell from this many answers in it (PR 1's number for a device's own figure)
const MIN_PLAYERS = 5; // rule L11's default gate: under it a cell has no test
const WARM = 100; // "experienced": past the player's first 100 answers of the subject in the extract (PR 6's reading)
const VISIT = 30 * 60e3; // a new visit: 30 minutes without an answer (rule L1's first exception)
const DAY = 864e5;
const CHECK = 10; // the checkpoint of the false and missed awards: a unit's tenth answer by the player
const LATER = 5; // a unit is judged on at least this many later first-sight answers
const SIM = {runs: 2000, max: 200, q: [0.7, 0.8, 0.85, 0.9, 0.95, 0.98], within: [10, 20, 50, 100, 200], seed: 407};
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const median = a => {
  const o = [...a].sort((x, y) => x - y);
  return o.length ? (o.length % 2 ? o[(o.length - 1) / 2] : (o[o.length / 2 - 1] + o[o.length / 2]) / 2) : NaN;
};
const quart = (a, f) => {
  const o = [...a].sort((x, y) => x - y);
  return o.length ? o[Math.min(o.length - 1, Math.floor(f * o.length))] : NaN;
};
const logit = p => Math.log(p / (1 - p));
const sigm = x => 1 / (1 + Math.exp(-x));
const r3 = x => (typeof x === 'number' && isFinite(x) ? Math.round(x * 1e3) / 1e3 : null);
const r4 = x => (typeof x === 'number' && isFinite(x) ? Math.round(x * 1e4) / 1e4 : null);

// ---- The estimate of a unit for a player's records P under model M (the header). t, from: the unit and the unit it
// starts from, as the replay names them; key: the unit's pooled node.
function estimate(M, P, t, from, key, own) {
  const mem = Array.isArray(M.p.photo),
    parts = C.stateParts({M, keys: {unit: key}, ph: mem ? ['~never met~'] : [], fix: false}, P, t, from, false, 0),
    {m, V} = C.stateEta(parts),
    mine = C.stateEta(C.stateParts({M, keys: {}, ph: [], fix: false}, P, t, from, false, 0)), // the player's own parts
    o = own || ownStart(M),
    Vs = mem ? M.p.photo[0] ** 2 : 0, // what a photo never met adds: not something more answers on the unit remove
    Vk = Math.max(1e-12, V - Vs), // what is still unknown of the player and of the node
    sp = (M.b || []).find(L => L.id === 'species'),
    tau = sp ? sp.sd : 0,
    zb = b => (m - logit(b) * Math.sqrt(1 + C.ST_LN * Vs)) / Math.sqrt(Vk);
  return {
    m,
    V,
    Vk,
    E: C.stateChance(m, V, 0, 1),
    Eany: C.stateChance(m, V + tau * tau, 0, 1),
    Ehard: tau > 0 ? C.stateChance(m - HARD_Z * tau, V, 0, 1) : null,
    Eown: C.stateChance(o[0] + (m - mine.m), o[1] + (V - mine.V), 0, 1),
    z80: zb(0.8),
    z90: zb(0.9),
    z95: zb(0.95)
  };
}
// The own-answers part of a unit never answered: the subject's pooled mean, a player's level and a unit's spread.
function ownStart(M) {
  return [M.c, M.p.root[0] ** 2 + M.p.unit[0] ** 2];
}
// One answer on the own-answers part: the question's other parts as the state holds them before the answer (the photo
// memory, the pooled nodes), counted in the uncertainty and not moved.
function ownStep(own, M, P, t, from, st, y, g, Rr) {
  const all = C.stateParts(st, P, t, from, false, 0),
    n = C.stateParts({M, keys: {}, ph: [], fix: false}, P, t, from, false, 0).length;
  C.stateStep([[own, 1, 0, false], ...all.slice(n).map(([x, sg, q]) => [[x[0], x[1]], sg, q, true])], y, g, Rr);
}
const holds = e => RULES.filter(([, f]) => f(e)).map(([id]) => id);

// ---- The model of a subject's fold with the numbers of ../photo-memory/state.json (the header).
const numbers = o => (o.unshrunk && o.unshrunk.estimate) || [o.model.p.root[1], o.model.p.unit[1], 0, 0];

// ---- One subject: every test player replayed, each answer with what the state held before it.
function trace(s, rows, F, q, gen, metaOf) {
  const R = PM.replays(rows, gen);
  const out = {players: [], answers: [], ends: [], mismatch: 0, compared: 0};
  F.test.forEach(p => {
    const eng = new Map();
    R.state(p, PM.modelOf(F.variants.pure.folds[p], q), false, eng); // the core's replay, in its own order
    const M = PM.modelOf(F.variants.pure.folds[p], q),
      P = {},
      units = {},
      lastU = {},
      owns = {},
      ownN = {};
    let prev = null,
      sinceBreak = 0,
      breakLen = null,
      n = 0;
    eng.forEach((e, x) => {
      const r = x.row,
        t = String(r[2]),
        from = (gen[t] || {}).from,
        k = C.kOf(String(r[5] || ''), r[10]),
        g = isFinite(k) ? 1 / k : 0,
        sc = C.scoreRec(r[C.LOG_SC]),
        Rr = sc && typeof sc.r === 'number' ? sc.r : 1,
        time = r[1];
      if (prev !== null && time - prev >= VISIT) {
        sinceBreak = 0;
        breakLen = time - prev;
      }
      const est = estimate(M, P, t, from, x.u, owns[t]);
      // the same step as the core's (ability.js stateScore), on records this tool can read
      const st = {M, keys: {unit: x.u, species: x.sp || '', fmt: x.fmt}, ph: x.ob || [], fix: false};
      ownStep((owns[t] = owns[t] || ownStart(M)), M, P, t, from, st, !!x.y, g, Rr);
      (P[C.LEVEL] = P[C.LEVEL] || {ok: 0, ko: 0})[x.y ? 'ok' : 'ko']++;
      (P[t] = P[t] || {ok: 0, ko: 0})[x.y ? 'ok' : 'ko']++;
      const mine = C.stateStep(C.stateParts(st, P, t, from, true, 1), !!x.y, g, Rr).e;
      out.compared++;
      if (!(Math.abs(mine - e) < 1e-9)) out.mismatch++;
      const key = t,
        nu = ownN[key] || 0,
        tags = metaOf(x);
      if (x.fit)
        out.answers.push({
          p,
          u: key,
          y: x.y,
          g,
          e,
          R: Rr,
          est,
          rules: holds(est),
          first: !x.met,
          n,
          nu,
          fmt: x.fmt,
          sinceBreak,
          breakLen,
          gapU: lastU[key] === undefined ? null : time - lastU[key],
          ansU: units[key] === undefined ? null : n - units[key],
          hard: tags.hard,
          poor: tags.poor
        });
      ownN[key] = nu + 1;
      lastU[key] = time;
      units[key] = n;
      units['from:' + key] = from;
      units['key:' + key] = x.u;
      prev = time;
      sinceBreak++;
      n++;
    });
    // the end of the log: every unit the player answered
    Object.keys(ownN).forEach(u => {
      const est = estimate(M, P, u, units['from:' + u], units['key:' + u], owns[u]);
      out.ends.push({p, u, n: ownN[u], est, rules: holds(est)});
    });
    const root = P[C.LEVEL].st;
    out.players.push({p, answers: n, root: root[0], rootVar: root[1], scale: M.c});
  });
  return out;
}

// ---- Statistics over players (PR 6's: the t interval and the exact sign-flip test).
const paired = T6.paired;
// The players' own means of f over a cell of answers (a player informs it from MIN answers), and their test against 0.
function over(xs, f, test = true) {
  const ps = [...new Set(xs.map(x => x.p))],
    own = ps.map(p => xs.filter(x => x.p === p)).filter(a => a.length >= MIN),
    d = own.map(a => mean(a.map(f)));
  const o = {answers: xs.length, players: d.length, pooled: r4(mean(xs.map(f))), mean: r4(mean(d))};
  if (test && d.length >= MIN_PLAYERS) {
    const t = paired(d);
    Object.assign(o, {ci95: t.ci95.map(r4), p: r4(t.p), above: t.better, below: t.worse});
  }
  return o;
}
const know = x => (x.g < 1 ? (x.y - x.g) / (1 - x.g) : x.y); // the right answer corrected for the guess
const knowE = x => (x.g < 1 ? (x.e - x.g) / (1 - x.g) : x.e); // what the state expected of it
// One cell: right, knowing rate, expected, and right minus expected tested over the players.
function cell(xs) {
  if (!xs.length) return {answers: 0};
  const o = over(xs, x => x.y - x.e);
  return {
    answers: xs.length,
    players: o.players,
    right: r4(mean(xs.map(x => x.y))),
    expected: r4(mean(xs.map(x => x.e))),
    know: r4(mean(xs.map(know))),
    knowExpected: r4(mean(xs.map(knowE))),
    knowPlayers: r4(over(xs, know, false).mean),
    surprise: o
  };
}
const BANDS = [
  ['under 0.60', 0, 0.6],
  ['0.60 to 0.80', 0.6, 0.8],
  ['0.80 to 0.90', 0.8, 0.9],
  ['0.90 to 0.95', 0.9, 0.95],
  ['0.95 and over', 0.95, 2]
];

function readings(T) {
  const A = T.answers,
    first = A.filter(x => x.first),
    out = {};
  // 1. first sight
  out.players = T.players
    .slice()
    .sort((a, b) => b.answers - a.answers)
    .map((pl, i) => {
      const mine = first.filter(x => x.p === pl.p),
        warm = mine.filter(x => x.n >= WARM),
        ends = T.ends.filter(x => x.p === pl.p),
        c = xs => (xs.length ? [xs.length, r3(mean(xs.map(x => x.y))), r3(mean(xs.map(x => x.e))), r3(mean(xs.map(know)))] : [0]);
      return {
        label: 'P' + (i + 1),
        answers: pl.answers,
        level: r3(pl.root),
        levelSd: r3(Math.sqrt(pl.rootVar)),
        pooledMean: r3(pl.scale),
        firstSight: c(mine),
        firstSightWarm: c(warm),
        firstSightHard: c(warm.filter(x => x.hard)),
        units: ends.length,
        E: [0.5, 0.8, 0.9, 0.95].map(b => ends.filter(x => x.est.E >= b).length),
        Emedian: r3(median(ends.map(x => x.est.E))),
        Emax: r3(Math.max(...ends.map(x => x.est.E)))
      };
    });
  out.firstSight = {
    all: cell(first),
    warm: cell(first.filter(x => x.n >= WARM)),
    seenBefore: cell(A.filter(x => !x.first)),
    hardWarm: cell(first.filter(x => x.n >= WARM && x.hard)),
    otherWarm: cell(first.filter(x => x.n >= WARM && x.hard === false)),
    poorWarm: cell(first.filter(x => x.n >= WARM && x.poor)),
    byChance: BANDS.map(([name, lo, hi]) => ({band: name, ...cell(first.filter(x => x.e >= lo && x.e < hi))})),
    byEstimate: BANDS.map(([name, lo, hi]) => ({band: name, ...cell(first.filter(x => x.est.E >= lo && x.est.E < hi))})),
    typed: cell(first.filter(x => x.g === 0))
  };
  // the players' own difference between harder photos and the others, past their first answers
  {
    const ps = [...new Set(first.map(x => x.p))],
      d = [];
    ps.forEach(p => {
      const w = first.filter(x => x.p === p && x.n >= WARM),
        h = w.filter(x => x.hard),
        o = w.filter(x => x.hard === false);
      if (h.length >= MIN && o.length >= MIN) d.push([mean(h.map(know)) - mean(o.map(know)), mean(h.map(x => x.y - x.e)) - mean(o.map(x => x.y - x.e))]);
    });
    out.firstSight.hardMinusOther = d.length >= MIN_PLAYERS ? {players: d.length, know: stat(d.map(x => x[0])), surprise: stat(d.map(x => x[1]))} : {players: d.length};
  }
  // 2. breaks: the first answers after a break against the answers deeper in a visit, each player's own difference
  const within = A.filter(x => x.sinceBreak >= MIN || x.breakLen === null);
  const cls = [
    ['30 minutes to a day', VISIT, DAY],
    ['1 to 7 days', DAY, 7 * DAY],
    ['7 days and more', 7 * DAY, Infinity]
  ];
  out.breaks = {within: cell(within), after: cls.map(([name, lo, hi]) => ({gap: name, ...diff(A.filter(x => x.breakLen !== null && x.sinceBreak < MIN && x.breakLen >= lo && x.breakLen < hi), within)}))};
  const known = A.filter(x => x.nu >= 3 && x.gapU !== null);
  const ucls = [
    ['under an hour', 0, 36e5],
    ['an hour to a day', 36e5, DAY],
    ['1 to 7 days', DAY, 7 * DAY],
    ['7 days and more', 7 * DAY, Infinity]
  ];
  const base = known.filter(x => x.gapU < 36e5);
  out.breaks.unit = ucls.map(([name, lo, hi], i) => {
    const xs = known.filter(x => x.gapU >= lo && x.gapU < hi);
    return {gap: name, meanR: r4(mean(xs.map(x => x.R))), ...(i ? diff(xs, base) : cell(xs))};
  });
  const acls = [
    ['under 20 answers', 0, 20],
    ['20 to 99', 20, 100],
    ['100 and more', 100, Infinity]
  ];
  const abase = known.filter(x => x.ansU < 20);
  out.breaks.unitAnswers = acls.map(([name, lo, hi], i) => {
    const xs = known.filter(x => x.ansU >= lo && x.ansU < hi);
    return {gap: name, ...(i ? diff(xs, abase) : cell(xs))};
  });
  // a unit the state already rates at 0.90 or more, met again on a photo never seen: after a day or more, and within
  const high = first.filter(x => x.est.E >= 0.9 && x.gapU !== null);
  out.breaks.high = {within: cell(high.filter(x => x.gapU < DAY)), after: cell(high.filter(x => x.gapU >= DAY))};
  // 3. the rules
  out.rules = RULES.map(([id]) => rule(id, T));
  return out;
}
function stat(d) {
  const t = paired(d);
  return {mean: r4(t.mean), ci95: t.ci95.map(r4), p: r4(t.p), above: t.better, below: t.worse};
}
// A cell, and each player's own right minus expected in it less the same in the base cell.
function diff(xs, base) {
  const o = cell(xs);
  const ps = [...new Set(xs.map(x => x.p))],
    d = [];
  ps.forEach(p => {
    const a = xs.filter(x => x.p === p),
      b = base.filter(x => x.p === p);
    if (a.length >= MIN && b.length >= MIN) d.push(mean(a.map(x => x.y - x.e)) - mean(b.map(x => x.y - x.e)));
  });
  o.againstBase = d.length >= MIN_PLAYERS ? {players: d.length, ...stat(d)} : {players: d.length, mean: r4(mean(d))};
  return o;
}

// One rule on a subject's trace.
function rule(id, T) {
  const A = T.answers,
    bar = BAR_OF[id],
    byUnit = new Map();
  A.forEach(x => {
    const k = x.p + '|' + x.u;
    if (!byUnit.has(k)) byUnit.set(k, []);
    byUnit.get(k).push(x);
  });
  const award = {}; // the first own answer before which the rule held
  byUnit.forEach((xs, k) => {
    const i = xs.findIndex(x => x.rules.includes(id));
    if (i >= 0) award[k] = xs[i];
  });
  const awarded = Object.keys(award),
    players = new Set(awarded.map(k => k.split('|')[0]));
  const o = {
    rule: id,
    bar,
    units: byUnit.size,
    awarded: awarded.length,
    players: players.size,
    ownAnswers: awarded.length ? [quart(awarded.map(k => award[k].nu), 0.25), median(awarded.map(k => award[k].nu)), quart(awarded.map(k => award[k].nu), 0.75)] : null,
    playerAnswers: awarded.length ? [quart(awarded.map(k => award[k].n), 0.25), median(awarded.map(k => award[k].n)), quart(awarded.map(k => award[k].n), 0.75)] : null
  };
  // later first-sight answers: on awarded units from the award on, and on the others (and on awarded units before)
  const post = [],
    pre = [];
  byUnit.forEach((xs, k) => {
    const a = award[k];
    xs.forEach(x => {
      if (!x.first) return;
      (a && x.nu >= a.nu ? post : pre).push(x);
    });
  });
  o.after = cell(post);
  o.notAwarded = cell(pre);
  o.afterMissed = post.filter(x => !x.y).length;
  // the same on the judged units: the rule's verdict at the unit's CHECK-th answer by the player, against the later
  // first-sight answers on it (at least LATER of them): held when their knowing rate is at or above the bar
  const tab = {awardedHeld: 0, awardedNot: 0, notHeld: 0, notNot: 0};
  byUnit.forEach((xs, k) => {
    const later = xs.filter(x => x.nu >= CHECK && x.first);
    if (later.length < LATER) return;
    const a = award[k],
      on = !!a && a.nu <= CHECK,
      held = mean(later.map(know)) >= bar;
    tab[(on ? 'awarded' : 'not') + (held ? 'Held' : 'Not')]++;
  });
  o.judged = tab;
  // the end of the log
  const ends = T.ends,
    pass = ends.filter(x => x.rules.includes(id));
  o.today = {
    units: ends.length,
    pass: pass.length,
    players: new Set(pass.map(x => x.p)).size,
    perPlayer: T.players.map(pl => pass.filter(x => x.p === pl.p).length).sort((a, b) => b - a),
    answersOnPassing: pass.length ? median(pass.map(x => x.n)) : null
  };
  return o;
}

// ---- 4. The model's own world (the header). M: the subject's model fitted on every player; W: {rootVar: the variance
// left on a settled level (the test players' median at the end of the log), mix: [[g, format node]] the questions of
// the subject's log}.
function rng(seed) {
  let a = seed >>> 0;
  const u = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  return {u, n};
}
// The level that gives chance q on a typical specimen never seen, the memory's spread s integrated exactly.
function levelFor(q, s) {
  const avg = r => {
    if (!s) return sigm(r);
    let a = 0,
      w = 0;
    for (let i = -60; i <= 60; i++) {
      const z = i / 10,
        f = Math.exp((-z * z) / 2);
      a += f * sigm(r + s * z);
      w += f;
    }
    return a / w;
  };
  let lo = -10,
    hi = 20;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (avg(mid) < q) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
function world(M, W, sim = SIM) {
  const G = rng(sim.seed),
    mem = Array.isArray(M.p.photo),
    s = mem ? M.p.photo[0] : 0,
    sp = (M.b || []).find(L => L.id === 'species'),
    fm = (M.b || []).find(L => L.id === 'fmt'),
    tau = sp ? sp.sd : 0;
  return sim.q.map(q => {
    const level = levelFor(q, s),
      first = RULES.map(() => []);
    for (let run = 0; run < sim.runs; run++) {
      const root = [level, W.rootVar],
        unit = [0, M.p.unit[0] ** 2],
        node = [0, W.nodeVar],
        own = ownStart(M),
        got = RULES.map(() => -1);
      for (let i = 0; i < sim.max; i++) {
        // the estimate before the answer, as estimate() reads it
        const m = root[0] + unit[0] - node[0],
          Vk = root[1] + M.p.root[1] + unit[1] + M.p.unit[1] + node[1],
          Vs = s * s,
          zb = b => (m - logit(b) * Math.sqrt(1 + C.ST_LN * Vs)) / Math.sqrt(Vk),
          e = {
            E: C.stateChance(m, Vk + Vs, 0, 1),
            Ehard: tau > 0 ? C.stateChance(m - HARD_Z * tau, Vk + Vs, 0, 1) : null,
            Eown: C.stateChance(own[0] - node[0], own[1] + node[1] + Vs, 0, 1),
            z80: zb(0.8),
            z90: zb(0.9),
            z95: zb(0.95)
          };
        RULES.forEach(([, f], j) => {
          if (got[j] < 0 && f(e)) got[j] = i;
        });
        if (got.every(v => v >= 0)) break;
        // a question of the log's mix on a specimen drawn from the unit: its species part known to the pooled side,
        // its photo never met
        const [g, f] = W.mix[Math.floor(G.u() * W.mix.length)],
          withSp = tau > 0 && G.u() < W.speciesShare,
          dsp = withSp ? tau * G.n() : 0,
          ph = s * G.n(),
          eta = level - dsp + (f ? f[0] : 0) + ph,
          y = G.u() < g + (1 - g) * sigm(eta);
        const parts = [
          [root, 1, M.p.root[1], false],
          [unit, 1, M.p.unit[1], false],
          [node, -1, 0, false]
        ];
        if (mem) parts.push([[0, s * s], 1, 0, false]);
        if (withSp) parts.push([[dsp, W.speciesVar], -1, 0, true]);
        if (f) parts.push([[f[0], f[1]], fm.sign, 0, true]);
        // the own-answers part first: it reads the other parts as they stand before the answer
        C.stateStep([[own, 1, 0, false], ...parts.slice(2).map(([x, sg, q0]) => [[x[0], x[1]], sg, q0, true])], y, g, 1);
        C.stateStep(parts, y, g, 1);
      }
      got.forEach((v, j) => first[j].push(v));
    }
    return {
      q,
      rules: RULES.map(([id], j) => {
        const a = first[j].filter(v => v >= 0);
        return {rule: id, within: sim.within.map(n => r4(first[j].filter(v => v >= 0 && v <= n).length / sim.runs)), median: a.length * 2 >= sim.runs ? median(first[j].map(v => (v < 0 ? Infinity : v))) : null, atOnce: r4(first[j].filter(v => v === 0).length / sim.runs)};
      })
    };
  });
}

// ---- What makes a photo harder (header, reading 1): the photo's own difficulty as the game logged it, less its
// unit's, in the top quarter of the subject's answers; "poor": the lowest judged class (corals: quality 1 of 3; fish:
// judged ease 1 or 2 of 5).
function metaFor(s, rows) {
  const A = require(path.join(REPO, 'analysis.js')),
    rd = f => JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'));
  const own = x => {
    const sc = C.scoreRec(x.row[C.LOG_SC]);
    return sc && typeof sc.d === 'number' && typeof sc.m === 'number' ? sc.d - sc.m : null;
  };
  const ds = rows
      .map(own)
      .filter(v => v !== null)
      .sort((a, b) => a - b),
    cut = ds.length ? ds[Math.floor(0.75 * ds.length)] : Infinity;
  let poorOf = () => null;
  if (s === 'coral') {
    const meta = A.photoMeta(rd('data.json'), rd('curation.json'), rd('quality.json'), rd('data/metrics.json'), C);
    poorOf = f => (meta[f] ? meta[f][1] === 1 : null);
  } else if (s === 'fish') {
    const meta = A.photoMetaFish(rd('fish-game.json'));
    poorOf = f => (meta[f] && typeof meta[f][0] === 'number' ? meta[f][0] <= 2 : null);
  }
  const words = v =>
    String(v || '')
      .split(/\s+/)
      .filter(Boolean);
  return {
    cut,
    of: x => {
      const d = own(x),
        ph = words(x.row[6]).map(poorOf);
      return {hard: d === null ? null : d >= cut, poor: ph.length && ph.every(v => v !== null) ? ph.some(Boolean) : null};
    }
  };
}

function subject(s, rows, F, numbersOf) {
  const S = C.subjectOf(s),
    file = S.replayed.file || (s === 'coral' ? 'data.json' : s + '.json'),
    gen = S.replayed.gen(JSON.parse(fs.readFileSync(path.join(REPO, file), 'utf8')));
  if (!F || !F.variants || !Object.keys(F.variants.pure.folds).length) return {verdict: 'the measure cannot tell', answers: rows.filter(x => x.fit).length};
  const q = numbersOf(s),
    meta = metaFor(s, rows),
    T = trace(s, rows, F, q, gen, meta.of);
  if (T.mismatch) throw new Error(`${s}: this tool's step and the core's replay differ on ${T.mismatch} of ${T.compared} answers`);
  const M = PM.modelOf(F.variants.pure.full, q),
    out = {answers: T.answers.length, testPlayers: T.players.length, compared: T.compared, numbers: q, hardCut: r3(meta.cut)};
  out.model = {
    root: M.c,
    rootSd: M.p.root[0],
    unitSd: M.p.unit[0],
    photo: M.p.photo || null,
    levels: M.b.map(L => [L.id, L.sd, Object.keys(L.nodes).length])
  };
  Object.assign(out, readings(T));
  const sp = M.b.find(L => L.id === 'species'),
    fm = M.b.find(L => L.id === 'fmt'),
    un = M.b.find(L => L.id === 'unit'),
    fit = rows.filter(x => x.fit);
  const W = {
    rootVar: median(T.players.map(p => p.rootVar)),
    nodeVar: median(Object.values(un.nodes).map(v => v[1])),
    speciesShare: fit.filter(x => x.sp).length / fit.length,
    speciesVar: sp ? median(Object.values(sp.nodes).map(v => v[1])) : 0,
    mix: fit.map(x => [x.g, fm ? fm.nodes[x.fmt] || [0, fm.sd * fm.sd] : null])
  };
  out.world = {rootVar: r4(W.rootVar), nodeVar: r4(W.nodeVar), speciesShare: r3(W.speciesShare), table: world(M, W)};
  // the arithmetic of the bars: the level a bar asks, and the chance on a typical specimen it amounts to
  const s2 = M.p.photo ? M.p.photo[0] ** 2 : 0,
    k = Math.sqrt(1 + C.ST_LN * s2);
  out.arithmetic = [0.8, 0.9, 0.95].map(b => ({
    bar: b,
    logits: r3(logit(b) * k),
    points: Math.round((400 / Math.LN10) * (logit(b) * k - M.c)),
    hardTenth: sp ? r3(sigm((logit(b) * k + HARD_Z * sp.sd) / k)) : null,
    anySpecies: sp ? r3(sigm((logit(b) * Math.sqrt(1 + C.ST_LN * (s2 + sp.sd ** 2))) / k)) : null
  }));
  return out;
}

// ---- Printing.
const pc = x => (typeof x === 'number' && isFinite(x) ? (100 * x).toFixed(1) : '-');
const sg = x => (typeof x === 'number' && isFinite(x) ? (x >= 0 ? '+' : '') + (100 * x).toFixed(1) : '-');
function line(name, c) {
  if (!c.answers) return console.log(`   ${name.padEnd(24)} no answer`);
  const t = c.surprise || {};
  console.log(
    `   ${name.padEnd(24)} n ${String(c.answers).padStart(5)} pl ${String(c.players).padStart(2)} right ${pc(c.right)} exp ${pc(c.expected)} know ${pc(c.know)} (exp ${pc(c.knowExpected)}, players ${pc(c.knowPlayers)})` +
      ` | right-exp pooled ${sg(t.pooled)} players ${sg(t.mean)}` +
      (t.ci95 ? ` [${sg(t.ci95[0])}, ${sg(t.ci95[1])}] p ${t.p} ${t.above}/${t.below}` : '') +
      (c.againstBase ? ` | vs base ${sg(c.againstBase.mean)}` + (c.againstBase.ci95 ? ` [${sg(c.againstBase.ci95[0])}, ${sg(c.againstBase.ci95[1])}] p ${c.againstBase.p} ${c.againstBase.above}/${c.againstBase.below}` : ` (${c.againstBase.players} players)`) : '')
  );
}
function show(s, o) {
  console.log(`\n== ${s}`);
  if (o.verdict) return console.log('   ' + o.verdict);
  console.log(`   ${o.answers} answers of ${o.testPlayers} test players; the core's replay and this tool's step agree on ${o.compared}; model ${JSON.stringify(o.model)}; hard photo from ${o.hardCut}`);
  console.log('  -- the bars in the model: ' + JSON.stringify(o.arithmetic));
  console.log('  -- players, most answers first: answers, level (sd), first sight [n, right, expected, know] all / past 100 / harder, units, units with E >= 0.5 0.8 0.9 0.95, median and highest E');
  o.players.forEach(p => console.log(`   ${p.label} ${p.answers} ${p.level} (${p.levelSd}) ${JSON.stringify(p.firstSight)} ${JSON.stringify(p.firstSightWarm)} ${JSON.stringify(p.firstSightHard)} units ${p.units} ${JSON.stringify(p.E)} ${p.Emedian} ${p.Emax}`));
  console.log('  -- first sight');
  ['all', 'warm', 'seenBefore', 'hardWarm', 'otherWarm', 'poorWarm', 'typed'].forEach(k => line(k, o.firstSight[k]));
  console.log('   harder minus other, each player: ' + JSON.stringify(o.firstSight.hardMinusOther));
  console.log('   by the chance of the question asked');
  o.firstSight.byChance.forEach(c => line(c.band, c));
  console.log("   by the unit's estimate E");
  o.firstSight.byEstimate.forEach(c => line(c.band, c));
  console.log('  -- breaks: the first answers after one, against deeper in a visit');
  line('within a visit', o.breaks.within);
  o.breaks.after.forEach(c => line(c.gap, c));
  console.log("   since the player's last answer on the unit (3 answers on it or more)");
  o.breaks.unit.forEach(c => line(c.gap + ' R ' + c.meanR, c));
  o.breaks.unitAnswers.forEach(c => line(c.gap, c));
  console.log('   a unit rated 0.90 or more, on a photo never seen: within a day, after');
  line('within a day', o.breaks.high.within);
  line('a day or more', o.breaks.high.after);
  console.log('  -- the rules');
  o.rules.forEach(r => {
    console.log(`   ${r.rule.padEnd(7)} awards ${r.awarded} of ${r.units} player-units, ${r.players} players; own answers at award ${JSON.stringify(r.ownAnswers)}, player's answers ${JSON.stringify(r.playerAnswers)}; judged ${JSON.stringify(r.judged)}; today ${JSON.stringify(r.today)}`);
    line('   after the award', r.after);
    line('   not awarded', r.notAwarded);
  });
  console.log("  -- the model's own world: root variance " + o.world.rootVar + ', node variance ' + o.world.nodeVar);
  o.world.table.forEach(w => console.log(`   q ${w.q}: ` + w.rules.map(r => `${r.rule} ${r.within.map(v => pc(v)).join('/')} med ${r.median === null ? '-' : r.median === Infinity ? 'inf' : r.median} at once ${pc(r.atOnce)}`).join(' | ')));
}

// ---- --check: results.json was written under this file's rules (no data read).
function check() {
  const Rj = JSON.parse(fs.readFileSync(path.join(__dirname, 'results.json'), 'utf8')),
    bad = [];
  if (JSON.stringify(Rj.rules) !== JSON.stringify(RULES.map(([id]) => id))) bad.push('rules');
  if (JSON.stringify(Rj.constants) !== JSON.stringify({Z, HARD_Z, MIN, MIN_PLAYERS, WARM, CHECK, LATER, SIM})) bad.push('constants');
  Object.entries(Rj.subjects).forEach(([s, o]) => {
    if (o.verdict) return;
    if (o.rules.map(r => r.rule).join() !== RULES.map(([id]) => id).join()) bad.push(s + ': rules');
    o.rules.forEach(r => {
      if (r.awarded > r.units || r.today.pass > r.today.units) bad.push(s + ': ' + r.rule + ' counts');
    });
    // a stricter rule never awards more: the bar, then the certainty
    const by = Object.fromEntries(o.rules.map(r => [r.rule, r]));
    [['P80', 'P90'], ['P90', 'P95'], ['O80', 'O90'], ['O90', 'O95'], ['C90@90', 'C95@90'], ['C90@95', 'C95@95'], ['C90@90', 'C90@95']].forEach(([a, b]) => {
      if (by[b].awarded > by[a].awarded || by[b].today.pass > by[a].today.pass) bad.push(`${s}: ${b} awards more than ${a}`);
    });
    if (JSON.stringify(o).match(/"D\d+"/)) bad.push(s + ': a device label');
  });
  if (bad.length) {
    console.error('results.json disagrees with learned.js: ' + bad.join('; '));
    process.exit(1);
  }
  console.log('results.json: written under these rules (' + Object.keys(Rj.subjects).join(', ') + ')');
}

if (require.main !== module) {
  module.exports = {estimate, ownStart, ownStep, holds, rule, readings, world, levelFor, cell, over, know, RULES, BAR_OF, Z, HARD_Z, SIM, MIN, MIN_PLAYERS};
  return;
}
const argv = process.argv.slice(2);
if (argv[0] === '--check') return check();
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [EXPORT, FOLDS] = argv;
if (!EXPORT || !FOLDS) throw new Error('usage: learned.js <export-ob.json> <folds.json> [--json <report.json>] | --check');
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if (inside(EXPORT) || inside(FOLDS)) throw new Error('the export and the folds stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree395/learned/learned.js'); // one heavy run at a time (rule W24)
const X = JSON.parse(fs.readFileSync(EXPORT, 'utf8')),
  F = JSON.parse(fs.readFileSync(FOLDS, 'utf8')).subjects,
  ST = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'photo-memory', 'state.json'), 'utf8')).subjects;
const report = {v: 1, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, rules: RULES.map(([id]) => id), constants: {Z, HARD_Z, MIN, MIN_PLAYERS, WARM, CHECK, LATER, SIM}, subjects: {}};
Object.keys(F).forEach(s => {
  const o = (report.subjects[s] = subject(s, X.rows.filter(x => x.s === s), F[s], k => numbers(ST[k])));
  show(s, o);
});
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(report, null, 1) + '\n');
