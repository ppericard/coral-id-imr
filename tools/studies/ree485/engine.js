// REE-485: the level's drift and the photo memory in the state's own replay (tools/studies/ree485/README.md;
// docs/reviews/2026-12-11-level-drift.md, sections 1.3 and 1.5 M4). Read-only and offline: it reads the export of
// ../ree395/photo-memory/prep.js and the folds of ../ree395/rewrite-pr6/folds.py, both outside the repository, and
// writes aggregates only: one unlabeled entry per test player, in the order of their answer counts.
//
//   node tools/studies/ree485/engine.js <export-ob.json> <folds.json> [--out <results.json>]
//
// Nothing of the replay is copied or changed: the models are ../ree395/photo-memory/replay.js modelOf's (the fit of every
// player, its `pure` variant, the pooled side held as served: fix), the replays its `replays` (core.js replayProgress,
// stateStep). The answers read are the replay's: those with a logged Expected and a scoring record.
//   drift   each player's loss over GRID of level drifts (unit drift 0), with the memory at 0 and at today's served
//           spread: the grid's best value with answers pooled, with players equal (every player; those of 100 answers
//           the fit reads), and each test player's own
//   memory  the loss on the returns (answers that show an observation the player had met) over SPREADS of the memory's
//           spread, at each drift of DRIFTS: the best spread with answers pooled, with players equal among every player
//           with a return (the search of REE-478's refit) and among those of MIN_RETURNS returns
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const PM = require('../ree395/photo-memory/replay.js');
const T6 = require('../ree395/rewrite-pr6/replay.js');

// Declared before the rows were read (the note's 1.4 and 1.5).
const GRID = [0, 1e-5, 3e-5, 1e-4, 3e-4, 1e-3, 3e-3, 1e-2, 3e-2, 1e-1];
const SPREADS = [0, 0.1, 0.2, 0.35, 0.5, 0.7, 1, 1.4, 2];
const MIN_RETURNS = 10;
const MIN_ANSWERS = 100; // levelfit.py RULE min_answers
// The memory's spread served today (the corals'), and the drifts the memory is read at: none, today's served, REE-478's
// refit (#1911). The fish are served no memory: their drift grid reads the corals' spread beside none.
const SERVED_SPREAD = 0.984;
const DRIFTS = {coral: [0, 0.000347, 0.00408], fish: [0, 0.00158, 0.000148]};

const logloss = (p, y) => -Math.log(Math.min(1 - 1e-12, Math.max(1e-12, y ? p : 1 - p)));
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const argmin = a => a.reduce((k, x, i) => (x < a[k] ? i : k), 0);

function subject(s, rows, F) {
  const V = F.variants.pure;
  if (!V || Object.keys(V.folds).length < 5) return {verdict: 'the measure cannot tell'};
  const R = PM.replays(rows, T6.genOf(C, s));
  const judged = x => x.fit && typeof x.e === 'number' && !!x.row[C.LOG_SC];
  const fitN = {};
  rows.forEach(x => x.fit && (fitN[x.p] = (fitN[x.p] || 0) + 1));
  // the test players in the order of their answer counts (drift.py's order)
  const test = Object.keys(V.folds).sort((a, b) => fitN[b] - fitN[a] || (a < b ? -1 : a > b ? 1 : 0));
  // per player [sum of the losses, their number] of a model's replay on the rows keep(x) accepts
  const sums = (q, keep) => {
    const out = new Map(),
      by = {};
    R.players.forEach(p => R.state(p, PM.modelOf(V.full, q), true, out));
    out.forEach((e, x) => {
      if (typeof e !== 'number' || !judged(x) || !keep(x)) return;
      const t = (by[x.p] = by[x.p] || [0, 0]);
      t[0] += logloss(e, x.y);
      t[1]++;
    });
    return by;
  };
  const pooled = by => {
    const v = Object.values(by);
    return v.reduce((t, x) => t + x[0], 0) / Math.max(1, v.reduce((t, x) => t + x[1], 0));
  };
  const equal = (by, ok) => mean(Object.keys(by).filter(ok).map(p => by[p][0] / by[p][1]));
  const out = {players: R.players.length, test: test.length, judged: rows.filter(judged).length, drift: {}, memory: {}};
  out.judgedPerTest = test.map(p => rows.filter(x => x.p === p && judged(x)).length);
  const kept = {}; // each drift's per-player sums, for the value shared by the subjects (not written)
  [0, SERVED_SPREAD].forEach(sp => {
    const runs = GRID.map(q => sums([q, 0, sp, 0], () => true));
    kept[String(sp)] = runs.map(by => Object.keys(by).map(p => [...by[p], (fitN[p] || 0) >= MIN_ANSWERS]));
    const curve = f => runs.map(f),
      a = curve(pooled),
      b = curve(by => equal(by, () => true)),
      c = curve(by => equal(by, p => (fitN[p] || 0) >= MIN_ANSWERS));
    out.drift[String(sp)] = {
      answers: {best: GRID[argmin(a)], loss: a},
      players_all: {best: GRID[argmin(b)], loss: b},
      players_100: {best: GRID[argmin(c)], loss: c},
      // each test player's own: the grid's best drift and its gain over none, per answer; null with no judged answer
      own: test.map(p => {
        if (!runs[0][p]) return null;
        const l = runs.map(by => by[p][0] / by[p][1]),
          k = argmin(l);
        return [GRID[k], l[0] - l[k], runs[0][p][1]];
      })
    };
  });
  const returns = {};
  rows.forEach(x => judged(x) && x.met && (returns[x.p] = (returns[x.p] || 0) + 1));
  out.returns = {answers: Object.values(returns).reduce((t, n) => t + n, 0), players: Object.keys(returns).length, perTest: test.map(p => returns[p] || 0), other: R.players.filter(p => !test.includes(p)).map(p => returns[p] || 0)};
  (DRIFTS[s] || [0]).forEach(q => {
    const runs = SPREADS.map(sp => sums([q, 0, sp, 0], x => x.met));
    const curve = f => runs.map(f),
      a = curve(pooled),
      b = curve(by => equal(by, () => true)),
      c = curve(by => equal(by, p => by[p][1] >= MIN_RETURNS));
    out.memory[String(q)] = {
      answers: {best: SPREADS[argmin(a)], loss: a},
      players_all: {best: SPREADS[argmin(b)], loss: b},
      players_10: {best: SPREADS[argmin(c)], loss: c, players: Object.values(runs[0]).filter(x => x[1] >= MIN_RETURNS).length}
    };
  });
  Object.defineProperty(out, 'kept', {value: kept, enumerable: false});
  return out;
}

// One drift for every subject: the grid's best over the players of all the subjects together, answers pooled and players
// equal (the histories of MIN_ANSWERS answers the fit reads). memory: {subject: the spread its model carries}.
function shared(S, memory) {
  const runs = GRID.map((q, i) => Object.keys(S).flatMap(s => (S[s].kept ? S[s].kept[String(memory[s] || 0)][i] : [])));
  const a = runs.map(v => v.reduce((t, x) => t + x[0], 0) / Math.max(1, v.reduce((t, x) => t + x[1], 0))),
    b = runs.map(v => mean(v.filter(x => x[2]).map(x => x[0] / x[1])));
  return {answers: {best: GRID[argmin(a)], loss: a}, players_100: {best: GRID[argmin(b)], loss: b, histories: runs[0].filter(x => x[2]).length}};
}

if (require.main !== module) {
  module.exports = {subject, shared, GRID, SPREADS, DRIFTS, SERVED_SPREAD, MIN_RETURNS};
  return;
}
const argv = process.argv.slice(2);
const [EXPORT, FOLDS] = argv;
if (!EXPORT || !FOLDS) throw new Error('usage: engine.js <export-ob.json> <folds.json> [--out <results.json>]');
const OUT = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : path.join(__dirname, 'results.json');
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if (inside(EXPORT) || inside(FOLDS)) throw new Error('the export and the folds stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree485/engine.js'); // one heavy run at a time (rule W24)
const X = JSON.parse(fs.readFileSync(EXPORT, 'utf8')),
  F = JSON.parse(fs.readFileSync(FOLDS, 'utf8')).subjects;
const t0 = Date.now(),
  res = {declared: {grid: GRID, spreads: SPREADS, drifts: DRIFTS, served_spread: SERVED_SPREAD, min_returns: MIN_RETURNS}, subjects: {}};
Object.keys(F).forEach(s => {
  const o = (res.subjects[s] = subject(s, X.rows.filter(x => x.s === s), F[s]));
  if (o.verdict) return console.log(s, o.verdict);
  console.log(s, 'judged', o.judged, 'drift, no memory:', JSON.stringify({answers: o.drift['0'].answers.best, players_all: o.drift['0'].players_all.best, players_100: o.drift['0'].players_100.best}));
  Object.keys(o.memory).forEach(q => console.log(s, 'memory at drift', q, JSON.stringify({answers: o.memory[q].answers.best, players_all: o.memory[q].players_all.best, players_10: o.memory[q].players_10.best})));
});
// the value shared by the subjects: with no memory anywhere, and with each subject's memory as served today
res.shared = {none: shared(res.subjects, {}), served: shared(res.subjects, {coral: SERVED_SPREAD})};
console.log('shared drift: no memory', JSON.stringify({answers: res.shared.none.answers.best, players_100: res.shared.none.players_100.best}), 'as served', JSON.stringify({answers: res.shared.served.answers.best, players_100: res.shared.served.players_100.best}));
res.seconds = Math.round((Date.now() - t0) / 100) / 10;
const R = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {v: 1};
R.engine = res;
fs.writeFileSync(OUT, JSON.stringify(R, null, 1) + '\n');
console.log('engine done in', res.seconds, 's');
