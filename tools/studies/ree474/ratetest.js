// REE-474: does a learning rate per player predict their next answer better, in the app's own engine? The test of
// docs/reviews/2026-12-22-learning-rate-test.md, sections 4 and 9, whose rules were committed before a row was read.
// Read-only and offline: nothing is served. It reads the export of ../ree395/refit/prep.js and the fits of ratefit.py,
// both outside the repository, and writes a private report there; asked, the record: aggregates only, no player.
//
//   node tools/studies/ree474/ratetest.js run <export-refit.json> <fits.json> --report <report.json> [--jobs n]
//   node tools/studies/ree474/ratetest.js read <report.json> [--low-short yes|no] [--record]    the tables and the words
//   node tools/studies/ree474/ratetest.js --check                                 the rules applied again to the record
//
// The 50-answer forecast, the worst fall and the level shown were read here and are withdrawn: two faults in their code (the
// note's section 13), which this file no longer holds. The gate never used them.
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
  KINDS = ['first', 'fresh', 'repeat', 'unknown'];
const CANNOT = 'the measure cannot tell';
const r4 = x => Math.round(x * 1e4) / 1e4;
const mean = a => (a.length ? a.reduce((t, x) => t + x, 0) / a.length : NaN);
const logloss = (p, y) => -Math.log(Math.min(1 - 1e-12, Math.max(1e-12, y ? p : 1 - p)));

// ---- The models of an arm. rate: the fit's [mean, spread] for the subject, null for none; the pooled side's scale k (the
// photo memory's factor, served.js baseOf) is the rate's too. Every arm but `live` keeps its covariances (cov: 1).
const withRate = rate => X => ({...X, cov: 1, p: {...X.p, rate: rate ? [r4(rate[0] * X.sc.k), rate[1] > RULE.sd_floor ? r4(rate[1] * X.sc.k) : 0] : [0, 0]}});
const asServed = X => X;
// ---- One player left out. ctxs: {subject: refit.js context, its priors on it}; fits: ratefit.py's; kinds: {row: [class,
// earlier answers on the unit]}. Returns {N: the numbers, rate, s: {subject: {n, rows: [[row, y, format, class, earlier,
// the chance per arm]]}}}.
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
      xs = ctx.mine[p].filter(x => ctx.judged(x) && ALL.every(a => typeof (at[a].get(x) || {}).e === 'number'));
    out.s[s] = {
      n: xs.length,
      rows: xs.map(x => [x.r, x.y, x.fmt, ...((F.kinds || {})[x.r] || ['unknown', null]), ALL.map(a => at[a].get(x).e)])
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
  module.exports = {RULE, ALL, GROWTH, contexts, numbersOf, foldOf, withRate, readingOf, outcomeOf, holm, contrast, lowPair, check, RECORD, FIRST, WORDS};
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
