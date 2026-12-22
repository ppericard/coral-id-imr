// REE-474: does a learning rate per player predict their next answer better, in the app's own engine? The test of
// docs/reviews/2026-12-22-learning-rate-test.md, sections 4 and 9, whose rules were committed before a row was read.
// Read-only and offline: nothing is served. It reads the export of ../ree395/refit/prep.js and the fits of ratefit.py,
// both outside the repository, and writes a private report there; asked, the record: aggregates only, no player.
//
//   node tools/studies/ree474/ratetest.js run <export-refit.json> <fits.json> --report <report.json> [--jobs n]
//   node tools/studies/ree474/ratetest.js read <report.json> [--low-short yes|no] [--record]    the tables and the words
//   node tools/studies/ree474/ratetest.js --check                                 the rules applied again to the record
//
// Nothing of the engine is written here: every replay is core.js replayProgress under a model ../ree395/refit/refit.js
// assembles, the drift and the memory are its search (estimate), the statistics ../ree395/rewrite-pr6/replay.js paired.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const RF = require('../ree395/refit/refit.js'),
  T6 = require('../ree395/rewrite-pr6/replay.js'),
  SRV = require('../ree395/switchon/served.js'),
  M = require('./margin.js');
// The first run's record is kept as it was read: its corals had lost their growth forms (the note's section 10.1).
const RECORD = path.join(__dirname, 'results-rate.json'),
  FIRST = path.join(__dirname, 'results-rate-first.json');
const RULE = {
  alpha: 0.05,
  min_judged: 100,
  min_players: 5,
  block: 50,
  from: 100,
  settled: 500,
  every: 10,
  span: 20,
  sd_floor: 0.02,
  today: [0.000125, 0.000206], // the served drifts; a fold's pair under half of either is `low` (section 9.1)
  later: 16383 // the last row read before this test (amendment 8)
};
const SUBJECTS = ['coral', 'fish'],
  GROWTH = ['shared', 'subject'],
  ARMS = ['control', ...GROWTH],
  CONTRASTS = [
    ['shared', 'control'],
    ['subject', 'control'],
    ['subject', 'shared']
  ],
  BESIDE = [
    ['shared', 'live'],
    ['subject', 'live'],
    ['control', 'live']
  ],
  KINDS = ['first', 'fresh', 'repeat', 'unknown'],
  BANDS = {'100 to 299': [100, 299], '300 to 999': [300, 999], '1000 or more': [1000, Infinity]};
const CANNOT = 'the measure cannot tell';
const PTS = 400 / Math.LN10;
const r4 = x => Math.round(x * 1e4) / 1e4;
const mean = a => (a.length ? a.reduce((t, x) => t + x, 0) / a.length : NaN);
const logloss = (p, y) => -Math.log(Math.min(1 - 1e-12, Math.max(1e-12, y ? p : 1 - p)));

// ---- The models of an arm. rate: the fit's [mean, spread] for the subject, null for none; the pooled side's scale k (the
// photo memory's factor, served.js baseOf) is the rate's too. Every arm but `live` keeps its covariances (cov: 1).
const withRate = rate => X => ({...X, cov: 1, p: {...X.p, rate: rate ? [r4(rate[0] * X.sc.k), rate[1] > RULE.sd_floor ? r4(rate[1] * X.sc.k) : 0] : [0, 0]}});
const asServed = X => X;
// The player's covariances of two questions' parts, at the state they are frozen in, and what the memories and the pooled
// nodes add: the 50-answer forecast's count (section 9.5). a, b: {L: the log count, units: [...], mem: Map, pool: Map}.
function shared(P, a, b, extra) {
  const G = P[C.LEVEL],
    A = G.st[1] + extra.level,
    B = Array.isArray(G.lr) ? G.lr[1] : 0,
    c = (G.co || [0])[0],
    co = u => (P[u] && Array.isArray(P[u].co) ? P[u].co : [0, 0]),
    det = A * B - c * c,
    via = ([x, r], [y, s]) => (B > 0 && det > 1e-9 * A * B ? (x * (B * y - c * s) + r * (A * s - c * y)) / det : G.co ? (x * y) / A : 0);
  let t = A + (a.L + b.L) * c + a.L * b.L * B;
  b.units.forEach(u => (t += co(u)[0] + a.L * co(u)[1]));
  a.units.forEach(u => (t += co(u)[0] + b.L * co(u)[1]));
  a.units.forEach(u => b.units.forEach(v => (t += u === v ? extra.unit(u) : via(co(u), co(v)))));
  a.mem.forEach(([w, v], k) => b.mem.has(k) && (t += w * b.mem.get(k)[0] * v));
  a.pool.forEach((v, k) => b.pool.has(k) && (t += v));
  return t;
}
// Every whole block of RULE.block scored answers from the RULE.from-th: the state frozen at its start, the practice
// counts, the answer clock and the drift advanced; the number right forecast with its variance. [{n, z, score, inside}].
function forecasts(ctx, p, X, opt) {
  const sorted = [...ctx.mine[p]].sort((a, b) => a.row[1] - b.row[1]),
    scored = ctx.replay(p, opt).seq,
    [qr, qu] = [X.p.root[1], X.p.unit[1]],
    v0 = X.p.unit[0] * X.p.unit[0],
    mem = Array.isArray(X.p.photo) ? X.p.photo[0] * X.p.photo[0] : null,
    out = [];
  for (let n = RULE.from; n + RULE.block <= scored.length; n += RULE.block) {
    const upto = sorted.indexOf(scored[n - 1]),
      P = ctx.records(p, opt, upto + 1),
      asked = {};
    if (!P || !P[C.LEVEL] || !Array.isArray(P[C.LEVEL].st)) continue;
    const blk = scored.slice(n, n + RULE.block),
      qs = [];
    let mu = 0,
      v = 0;
    blk.forEach((x, j) => {
      const q = RF.questionOf(ctx, opt, x.row),
        G = P[C.LEVEL],
        reads = [q.t, ...(q.from && q.from !== q.t && P[q.from] && Array.isArray(P[q.from].st) ? [q.from] : [])],
        Pj = {...P, [C.LEVEL]: {...G, ok: (G.ok || 0) + j, st: [G.st[0], G.st[1] + j * qr]}};
      // a unit's record as the block has advanced it: its answers so far, and its drift at each that read it
      reads.forEach(u => {
        const k = asked[u] || {n: 0, q: 0},
          r = P[u] || {};
        Pj[u] = {...r, ok: (r.ok || 0) + k.n, ...(k.q || r.st ? {st: r.st ? [r.st[0], r.st[1] + k.q * qu] : [0, v0 + k.q * qu]} : {})};
      });
      const a = C.statePredict(Pj, q.st, q.t, q.from, q.k, q.chs, q.R),
        g = C.statePredict(Pj, q.st, q.t, q.from, q.k, q.chs, 0).e,
        s = q.R > 0 && g < 1 ? Math.min(1, Math.max(0, (a.e - g) / ((1 - g) * q.R))) : 0,
        keys = [...new Set((q.st.ph || []).filter(k => typeof k === 'string' && k))],
        sm = G.sm || {};
      qs.push({
        j,
        d1: ((1 - g) * q.R * s * (1 - s)) / Math.sqrt(1 + C.ST_LN * a.V),
        L: Array.isArray(G.lr) ? Math.log(1 + (Pj[q.t].ok || 0) + (Pj[q.t].ko || 0)) : 0,
        units: reads,
        was: Object.fromEntries(reads.map(u => [u, (asked[u] || {q: 0}).q])),
        mem: new Map(mem === null ? [] : keys.map(k => [k, [1 / keys.length, Array.isArray(sm[k]) ? sm[k][1] : mem]])),
        pool: new Map((opt.M.b || []).map(L => [L, (q.st.keys || {})[L.id]]).filter(([, k]) => typeof k === 'string' && k).map(([L, k]) => [L.id + '\n' + k, Array.isArray(L.nodes[k]) ? L.nodes[k][1] : L.sd * L.sd]))
      });
      mu += a.e;
      v += a.e * (1 - a.e);
      reads.forEach((u, i) => {
        const k = (asked[u] = asked[u] || {n: 0, q: 0});
        k.q++;
        if (!i) k.n++;
      });
    });
    // two answers share a part's variance as it stands at the earlier one, one step's noise in
    for (let i = 0; i < qs.length; i++)
      for (let j = i + 1; j < qs.length; j++)
        v +=
          2 *
          qs[i].d1 *
          qs[j].d1 *
          shared(P, qs[i], qs[j], {level: (i + 1) * qr, unit: u => (P[u] && P[u].st ? P[u].st[1] : v0) + (qs[i].was[u] + 1) * qu});
    const err = blk.reduce((t, x) => t + x.y, 0) - mu,
      z = err / Math.sqrt(v);
    out.push({n, z, score: Math.log(v) + z * z, inside: Math.abs(z) <= 1.96 ? 1 : 0});
  }
  return out;
}
// The level shown of a player's records under model X, in points: the root and what the rate gained over the units of the
// subject (section 9.5: those the model's pooled side holds).
function shown(P, X) {
  const G = (P || {})[C.LEVEL];
  if (!G || !Array.isArray(G.st)) return null;
  const units = Object.keys((X.b.find(L => L.id === 'unit') || {nodes: {}}).nodes),
    g = Array.isArray(G.lr) && units.length ? mean(units.map(u => Math.log(1 + ((P[u] || {}).ok || 0) + ((P[u] || {}).ko || 0)))) : 0;
  return C.eloShow(C.stateLv(G.sc, G.st[0] + (Array.isArray(G.lr) ? G.lr[0] * g : 0)), G.sc);
}

// ---- One player left out. ctxs: {subject: refit.js context, its priors on it}; fits: ratefit.py's; kinds: {row: [class,
// earlier answers on the unit]}. Returns {N: the numbers, rate, s: {subject: {n, rows: [[row, y, format, class, earlier,
// the chance per arm]], forecasts, fall, level}}}.
const ALL = [...ARMS, 'live'];
function contexts(rows, priors) {
  const K = RF.content(),
    out = {};
  SUBJECTS.forEach(s => {
    const ctx = RF.context(
      s,
      rows.filter(x => x.s === s),
      K
    );
    ctx.prior = (priors[s] || {});
    ctx.replay = (p, opt) => ctx.stateWith(p, opt);
    ctx.records = (p, opt, n) =>
      (
        C.replayProgress(
          [...ctx.mine[p]]
            .sort((a, b) => a.row[1] - b.row[1])
            .slice(0, n)
            .map(x => x.row),
          {gen: ctx.gen, state: opt}
        )[p] || {}
      ).P;
    out[s] = ctx;
  });
  return out;
}
function numbersOf(ctxs, fits, p, arm, hold = null) {
  const set = s => {
    const fit = fits[p][arm === 'live' ? 'control' : arm][s];
    if (fit.players.includes(p)) throw new Error(`${s} ${arm}: a fit that read the player it would predict`);
    const dress = arm === 'live' ? asServed : withRate(fit.rate);
    return {ctx: {...ctxs[s], optOf: X => ctxs[s].optOf(dress(X))}, dress, players: ctxs[s].players.filter(x => x !== p), fit};
  };
  const sets = Object.fromEntries(SUBJECTS.map(s => [s, set(s)])),
    N = RF.estimate(Object.values(sets), {memory: ['coral'], fixed: hold ? {q: hold} : null});
  // the models: the corals' computed guess is estimated under the model without it, on the same other players
  const models = Object.fromEntries(
    SUBJECTS.map(s => {
      const {ctx, dress, players, fit} = sets[s],
        num = {q: N.q, mem: N.mem[s] || null},
        bare = dress(RF.modelOf(ctx, fit, num)),
        gs = s === 'coral' ? RF.guessOf(ctxs[s], bare, players) : null;
      return [s, gs ? dress(RF.modelOf(ctx, fit, num, gs)) : bare];
    })
  );
  return {N, models};
}
function foldOf(ctxs, F, p) {
  M.needsCov('ratetest.js'); // without it the three arms would run another update, silently
  const built = {control: numbersOf(ctxs, F.fits, p, 'control')},
    q = built.control.N.q;
  GROWTH.forEach(a => (built[a] = numbersOf(ctxs, F.fits, p, a, q)));
  built.live = numbersOf(ctxs, F.fits, p, 'live');
  const out = {
    N: Object.fromEntries(ALL.map(a => [a, built[a].N])),
    rate: Object.fromEntries(GROWTH.map(a => [a, Object.fromEntries(SUBJECTS.map(s => [s, F.fits[p][a][s].rate]))])),
    s: {}
  };
  SUBJECTS.filter(s => F.test[s].includes(p)).forEach(s => {
    const ctx = ctxs[s],
      opt = Object.fromEntries(ALL.map(a => [a, ctx.optOf(built[a].models[s])])),
      at = Object.fromEntries(ALL.map(a => [a, ctx.replay(p, opt[a]).at])),
      xs = ctx.mine[p].filter(x => ctx.judged(x) && ALL.every(a => typeof (at[a].get(x) || {}).e === 'number')),
      total = ctx.mine[p].length,
      level = {},
      fall = {},
      ahead = {};
    ALL.forEach(a => {
      const X = built[a].models[s];
      ahead[a] = forecasts(ctx, p, X, opt[a]);
      level[a] = shown(ctx.records(p, opt[a], total), X);
      if (total < RULE.settled + RULE.span) return;
      const lv = [];
      for (let n = RULE.settled; n <= total; n += RULE.every) lv.push(shown(ctx.records(p, opt[a], n), X));
      const step = RULE.span / RULE.every;
      fall[a] = Math.max(...lv.slice(step).map((x, i) => lv[i] - x));
    });
    out.s[s] = {
      n: xs.length,
      rows: xs.map(x => [x.r, x.y, x.fmt, ...((F.kinds || {})[x.r] || ['unknown', null]), ALL.map(a => at[a].get(x).e)]),
      ahead,
      level,
      fall
    };
  });
  return out;
}

// ---- The reading. folds: {player: foldOf's}. Everything per subject, over its judged players.
const lowPair = q => q[0] < RULE.today[0] / 2 || q[1] < RULE.today[1] / 2;
const strip = t => ({players: t.players, mean: t.mean, ci95: t.ci95, p1: t.p1, better: t.better, worse: t.worse});
function contrast(loss, [a, b]) {
  const g = loss.map(l => l[b] - l[a]),
    sum = g.reduce((t, x) => t + x, 0),
    one = g.map(x => (sum - x) / (g.length - 1));
  return {of: a, over: b, ...strip(T6.paired(g)), without_one: [Math.min(...one), Math.max(...one)], gains: [...g].sort((x, y) => x - y)};
}
function holm(T) {
  let last = 0;
  T.map((_, i) => i)
    .sort((i, j) => T[i].p1 - T[j].p1)
    .forEach((i, k) => {
      last = T[i].holm = Math.max(last, Math.min(1, T[i].p1 * (T.length - k)));
      T[i].passes = T[i].mean > 0 && T[i].holm <= RULE.alpha;
    });
  return T;
}
// The words of section 9.3 on one subject's tables: tests (the three contrasts), beside (over live).
function outcomeOf(tests, beside) {
  const arm = GROWTH.filter(a => tests.find(t => t.of === a && t.over === 'control').passes && beside.find(t => t.of === a).mean >= 0);
  return arm.length ? {outcome: 'helps', arms: arm} : {outcome: 'not shown'};
}
const lossOf = (rows, take = () => true) => {
  const xs = rows.filter(take);
  return xs.length ? Object.fromEntries(ALL.map((a, i) => [a, mean(xs.map(x => logloss(x[5][i], x[1])))])) : null;
};
function cell(ps, take) {
  const L = ps.map(p => [lossOf(p.rows, take), p.rows.filter(take).length]).filter(([l]) => l),
    out = {players: L.length, answers: L.reduce((t, x) => t + x[1], 0)};
  if (L.length < RULE.min_players) return out; // counts alone, under five players
  out.loss = Object.fromEntries(ALL.map(a => [a, mean(L.map(([l]) => l[a]))]));
  out.gain = [...CONTRASTS, ...BESIDE].map(c => {
    const t = contrast(
      L.map(([l]) => l),
      c
    );
    return {of: t.of, over: t.over, mean: t.mean, ci95: t.ci95, better: t.better, worse: t.worse};
  });
  return out;
}
function tableOf(ps) {
  if (ps.length < RULE.min_players) return {players: ps.length, outcome: 'cannot tell'};
  const loss = ps.map(p => lossOf(p.rows)),
    tests = holm(CONTRASTS.map(c => contrast(loss, c))),
    beside = BESIDE.map(c => contrast(loss, c));
  return {players: ps.length, answers: ps.reduce((t, p) => t + p.n, 0), loss: Object.fromEntries(ALL.map(a => [a, mean(loss.map(l => l[a]))])), tests, beside, ...outcomeOf(tests, beside)};
}
const range = v => (v.length ? [Math.min(...v), Math.max(...v)] : null);
const middle = v => [...v].sort((a, b) => a - b)[v.length >> 1];
// low: whether arrow was clearly short at the lowest pair met (true, false; null: no fold is low, or not run yet).
function readingOf(folds, F, low = null) {
  const all = Object.values(folds),
    out = {
      rule: RULE,
      people: all.length,
      drift: {pairs: {level: range(all.map(f => f.N.control.q[0])), unit: range(all.map(f => f.N.control.q[1]))}, live: {level: range(all.map(f => f.N.live.q[0])), unit: range(all.map(f => f.N.live.q[1]))}},
      memory: Object.fromEntries(ALL.map(a => [a, {spread: range(all.map(f => (f.N[a].mem.coral || [0])[0])), rate: range(all.map(f => (f.N[a].mem.coral || [0, 0])[1]))}])),
      rates: Object.fromEntries(GROWTH.map(a => [a, Object.fromEntries(SUBJECTS.map(s => [s, {mean: range(all.map(f => f.rate[a][s][0])), spread: range(all.map(f => f.rate[a][s][1]))}]))])),
      low: null,
      subjects: {}
    };
  const lows = all.filter(f => lowPair(f.N.control.q)).map(f => f.N.control.q);
  if (lows.length) out.low = {folds: lows.length, pair: [Math.min(...lows.map(q => q[0])), Math.min(...lows.map(q => q[1]))], arrow_short: low};
  SUBJECTS.forEach(s => {
    const judged = all.filter(f => f.s[s] && f.s[s].n >= RULE.min_judged),
      ps = judged.map(f => f.s[s]),
      T = {test: F.test[s].length, answers_fitted: F.answers[s], ...tableOf(ps)};
    if (out.low && low !== false) {
      // a pair below the bar, and the update short there (or not read yet): with and without those folds
      T.without_low = tableOf(judged.filter(f => !lowPair(f.N.control.q)).map(f => f.s[s]));
      if (T.outcome === 'helps' && T.without_low.outcome !== 'helps') T.outcome = 'cannot tell';
    }
    if (ps.length >= RULE.min_players) {
      T.kinds = Object.fromEntries(KINDS.map(k => [k, cell(ps, x => x[3] === k)]));
      T.kinds['fresh after 20'] = cell(ps, x => x[3] === 'fresh' && x[4] >= 20);
      T.formats = Object.fromEntries([...new Set(ps.flatMap(p => p.rows.map(x => x[2])))].sort().map(f => [f, cell(ps, x => x[2] === f)]));
      const later = ps.map(p => ({...p, rows: p.rows.filter(x => x[0] > RULE.later)})).filter(p => p.rows.length >= RULE.min_judged);
      T.later = {players: later.length, ...(later.length < RULE.min_players ? {verdict: CANNOT} : cell(later, () => true))};
      const rows = ps.flatMap(p => p.rows);
      T.calibration = Object.fromEntries(ALL.map((a, i) => [a, T6.gap(rows.map(x => x[5][i]), rows.map(x => x[1]))]));
      T.ahead = Object.fromEntries(
        ALL.map(a => {
          const each = ps.map(p => p.ahead[a]).filter(x => x.length),
            sum = xs => ({blocks: xs.length, inside: mean(xs.map(x => x.inside)), z2: mean(xs.map(x => x.z * x.z)), z: mean(xs.map(x => x.z))});
          return [a, {players: each.length, score: mean(each.map(x => mean(x.map(y => y.score)))), ...sum(each.flat()), bands: Object.fromEntries(Object.entries(BANDS).map(([b, [lo, hi]]) => [b, sum(each.flat().filter(x => x.n >= lo && x.n <= hi))]))}];
        })
      );
      const settled = ps.filter(p => typeof p.fall.live === 'number');
      T.fall = {players: settled.length, ...(settled.length >= RULE.min_players ? Object.fromEntries(ALL.map(a => [a, middle(settled.map(p => p.fall[a]))])) : {})};
      T.level_change = Object.fromEntries(
        ARMS.map(a => {
          const d = ps.map(p => p.level[a] - p.level.live);
          return [a, {median: middle(d), range: range(d)}];
        })
      );
    }
    out.subjects[s] = T;
  });
  return out;
}
const WORDS = {
  helps: 'A personal learning rate helps predict the next answer.',
  'not shown':
    'A gain from a learning rate is not shown. This does not say that players do not learn, nor that the rate is useless: the test sees an effect of the size read so far less than half the time.',
  'cannot tell': 'The measure cannot tell.'
};
function check(file = RECORD) {
  const J = JSON.parse(fs.readFileSync(file, 'utf8')),
    bad = [];
  if (JSON.stringify(J.rule) !== JSON.stringify(RULE)) bad.push("the record's rule is not the tool's");
  if (/"P\d+"/.test(JSON.stringify(J))) bad.push('a player label');
  Object.entries(J.subjects).forEach(([s, T]) => {
    if (!T.tests) return;
    const again = holm(T.tests.map(t => ({...t, ...strip(T6.paired(t.gains))})));
    if (JSON.stringify(again.map(t => [t.mean, t.p1, t.holm, t.passes])) !== JSON.stringify(T.tests.map(t => [t.mean, t.p1, t.holm, t.passes]))) bad.push(s + ': the gains give other figures');
    const o = outcomeOf(again, T.beside).outcome,
      want = o === 'helps' && T.without_low && T.without_low.outcome !== 'helps' ? 'cannot tell' : o;
    if (want !== T.outcome) bad.push(s + ': the rules give another outcome');
  });
  return bad;
}

if (require.main !== module) {
  module.exports = {RULE, ALL, GROWTH, contexts, numbersOf, foldOf, withRate, forecasts, readingOf, outcomeOf, holm, contrast, lowPair, check, RECORD, FIRST, WORDS};
  return;
}
const argv = process.argv.slice(2),
  opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null),
  inside = f => !path.relative(REPO, path.resolve(f)).startsWith('..'),
  read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
if (argv[0] === '--check') {
  const bad = [RECORD, FIRST].filter(f => fs.existsSync(f)).flatMap(f => check(f));
  console.log(bad.length ? bad.join('\n') : 'the records: OK');
  process.exit(bad.length ? 1 : 0);
} else if (argv[0] === '--cells') {
  M.needsCov('ratetest.js', true);
  // a worker: the players given by their place, one line of JSON each as it ends
  const X = read(opt('--export')),
    F = read(opt('--fits')),
    ctxs = contexts(X.rows, read(SRV.PRIORS).subjects || {});
  for (const i of argv[1].split(',').map(Number)) process.stdout.write(JSON.stringify({i, got: foldOf(ctxs, F, F.people[i])}) + '\n');
} else if (argv[0] === 'run') {
  M.needsCov('ratetest.js', true);
  const [, EXPORT, FITS] = argv,
    REPORT = opt('--report');
  if (!EXPORT || !FITS || !REPORT) throw new Error('usage: ratetest.js run <export-refit.json> <fits.json> --report <report.json> [--jobs n]');
  if ([EXPORT, FITS, REPORT].some(inside)) throw new Error('the export, the fits and the report stay outside the repository (rule D2)');
  require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree474/ratetest.js'); // one heavy run at a time (rule W24)
  const F = read(FITS),
    X = read(EXPORT),
    cells = F.people.map(p => ({p})),
    t0 = Date.now();
  M.spread(__filename, cells, Math.max(1, Number(opt('--jobs') || 1)), ['--export', EXPORT, '--fits', FITS]).then(why => {
    const folds = Object.fromEntries(cells.filter(c => c.got).map(c => [c.p, c.got]));
    fs.writeFileSync(REPORT, JSON.stringify({log: {first_row: X.first, last_row: X.last}, why, planned: cells.length, test: F.test, answers: F.answers, full: F.full, folds}));
    console.log(why || 'complete', Object.keys(folds).length, 'of', cells.length, 'players,', ((Date.now() - t0) / 60e3).toFixed(1), 'min');
    process.exit(why ? 1 : 0);
  });
} else if (argv[0] === 'read') {
  const J = read(argv[1]),
    low = {yes: true, no: false}[opt('--low-short')],
    out = {log: J.log, ...readingOf(J.folds, J, low === undefined ? null : low), full: J.full};
  // a run stopped by its clock: no figure is a result
  if (J.why) Object.values(out.subjects).forEach(T => (T.outcome = 'cannot tell'));
  const n5 = x => (typeof x === 'number' ? x.toFixed(5) : '–'),
    line = t => `${t.of} over ${t.over}: ${n5(t.mean)} [${t.ci95.map(n5).join(', ')}], ${t.better} better ${t.worse} worse` + (t.p1 === undefined ? '' : `, p ${t.p1.toFixed(4)}`) + (t.holm === undefined ? '' : `, corrected ${t.holm.toFixed(4)} ${t.passes ? 'passes' : 'does not pass'}`) + (t.without_one ? `, without one player ${t.without_one.map(n5).join(' to ')}` : '');
  console.log(JSON.stringify({log: out.log, people: out.people, drift: out.drift, memory: out.memory, rates: out.rates, low: out.low, full: Object.fromEntries(Object.entries(out.full).map(([a, o]) => [a, Object.fromEntries(Object.entries(o).map(([s, x]) => [s, x.rate]))]))}, null, 1));
  Object.entries(out.subjects).forEach(([s, T]) => {
    console.log(`\n== ${s}: ${T.players} judged players of ${T.test} left out, ${T.answers} judged answers. ${T.outcome.toUpperCase()}${T.arms ? ' (' + T.arms.join(', ') + ')' : ''}: ${WORDS[T.outcome]}`);
    if (!T.tests) return;
    console.log('  loss ' + ALL.map(a => `${a} ${n5(T.loss[a])}`).join(', '));
    [...T.tests, ...T.beside].forEach(t => console.log('  ' + line(t)));
    if (T.without_low) console.log('  without the low folds: ' + JSON.stringify(T.without_low));
    Object.entries({...T.kinds, ...Object.fromEntries(Object.entries(T.formats).map(([k, v]) => ['format ' + k, v])), 'after row 16383': T.later}).forEach(([k, c]) =>
      console.log(`  ${k}: ${c.players} players, ${c.answers === undefined ? '' : c.answers + ' answers'} ${c.loss ? ALL.map(a => n5(c.loss[a])).join(' / ') + '; ' + c.gain.map(line).join('; ') : c.verdict || ''}`)
    );
    console.log('  calibration gap ' + ALL.map(a => `${a} ${(100 * T.calibration[a]).toFixed(2)}`).join(', '));
    ALL.forEach(a => {
      const x = T.ahead[a],
        f = o => `${o.blocks} blocks, inside ${(100 * o.inside).toFixed(1)}%, z2 ${o.z2.toFixed(2)}, z ${o.z.toFixed(2)}`;
      console.log(`  50 ahead, ${a}: ${x.players} players, score ${x.score.toFixed(3)}, ${f(x)} | ` + Object.entries(x.bands).map(([b, o]) => `${b}: ${o.blocks ? f(o) : 'none'}`).join(' | '));
    });
    console.log('  worst fall of the level over 20 answers, median: ' + JSON.stringify(T.fall));
    console.log('  the level shown against live: ' + JSON.stringify(T.level_change));
  });
  if (argv.includes('--record')) {
    // each player's gain, sorted and unlabelled, only where --check needs it: the three contrasts (rule D2)
    Object.values(out.subjects).forEach(T => [T.beside, (T.without_low || {}).tests, (T.without_low || {}).beside].forEach(L => (L || []).forEach(t => delete t.gains)));
    fs.writeFileSync(RECORD, JSON.stringify(out, null, 1) + '\n');
    console.log('\nthe record written: results-rate.json');
  }
} else {
  console.error('usage: ratetest.js run <export-refit.json> <fits.json> --report <report.json> [--jobs n] | read <report.json> [--low-short yes|no] [--record] | --check');
  process.exit(2);
}
