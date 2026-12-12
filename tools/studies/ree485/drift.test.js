'use strict';
// REE-485: the study's tool (tools/studies/ree485/drift.py) and the two keys it adds to the held-out filter's side in
// tools/studies/ree395/rewrite-pr5/levelfit.py (vol, learn), on simulated answers with made-up players (test_check.py;
// rules D1, D2), and the committed record against its own check. Standard library only on the Python side.
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path'),
  {spawnSync} = require('child_process');

const PY = process.env.Q316_PYTHON || 'python3';
const run = args => spawnSync(PY, ['-B', ...args], {encoding: 'utf8', timeout: 300000});

test('the filter with its two new keys, the volatility step, the search, the gate and the weights, on made-up players', () => {
  const r = run([path.join(__dirname, 'test_check.py'), '3']);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const X = JSON.parse(r.stdout.trim().split('\n').pop());
  // the filter is what it was without the keys; a drift that never moves is the fixed drift; no drift stays none
  assert.deepStrictEqual(X.filter, {same: true, tau0: true, zero: true});
  // learn: an answer refused is predicted and moves no part
  assert.strictEqual(X.learn.never_moves, true);
  assert.strictEqual(X.learn.odd_rows_move_nothing, true);
  assert.ok(X.learn.even_rows_move > 150, 'the answers accepted move the level');
  assert.strictEqual(X.learn.predicted, 400);
  // ... also with a drift on the root and the unit: a refused answer leaves every variance as it was
  assert.deepStrictEqual(X.learn_drift, {never_moves: true, odd_rows_keep_state: true, same_as_without_them: true});
  // one step: a surprising answer raises the drift, an expected one lowers it
  assert.ok(X.step.up > 0.01 && X.step.down < 0.01, JSON.stringify(X.step));
  // a rating period of 15 answers tells a level that stays from one that moves; one answer a period tells nothing
  assert.ok(X.vol.still15 < X.vol.walk15 - 0.3, 'a period of 15: ' + JSON.stringify(X.vol));
  assert.ok(Math.abs(X.vol.still1 - X.vol.start) < 0.15 && Math.abs(X.vol.walk1 - X.vol.start) < 0.15, 'one answer a period: ' + JSON.stringify(X.vol));
  // the search finds a known minimum, and 0 where 0 is best
  assert.ok(Math.abs(Math.log10(X.search[0]) + 2.5) < 0.05, 'the minimum at 10^-2.5: ' + X.search[0]);
  assert.strictEqual(X.search[1], 0);
  // the gate: an arm better for every player passes under max-T, and the rule names it; nothing better: shared
  assert.deepStrictEqual(X.gate.passes, [true, false, false]);
  assert.strictEqual(X.gate.recommendation, 'vol');
  assert.strictEqual(X.gate.flat, 'shared');
  // the weights: answers pooled (13 / 110), players equal (0.1 and 0.3), the random-effects weights between them
  assert.ok(Math.abs(X.weigh[0] - 13 / 110) < 1e-12 && Math.abs(X.weigh[1] - 0.2) < 1e-12);
  assert.ok(X.weigh[2] > X.weigh[0] && X.weigh[2] < X.weigh[1]);
  // the band's floor: REE-478's ±119 points for the fish's served drift
  assert.ok(Math.abs(X.floor - 119) < 1, 'floor ' + X.floor);
  // the power: about the level with no true gain, near 1 with a clear one
  assert.ok(X.power[0] < 0.1 && X.power[1] > 0.95, JSON.stringify(X.power));
  // the forecast's variance: each answer's own mu(1 - mu) plus the state's covariance between distinct answers only,
  // the exact variance on a case enumerated in test_check.py (0.70 + 2 * (0.02 + 0.06 + 0.03) = 0.92); the diagonal
  // counted twice, as before Codex's finding on #1922, is 0.14 too wide (1.06)
  assert.ok(Math.abs(X.count_var.exact - 0.92) < 1e-12, JSON.stringify(X.count_var));
  assert.ok(Math.abs(X.count_var.formula - X.count_var.exact) < 1e-12, JSON.stringify(X.count_var));
  assert.ok(Math.abs(X.count_var.diagonal_twice - X.count_var.exact - 0.14) < 1e-12, JSON.stringify(X.count_var));
});

test('the committed record gives its own figures again, and holds no player label', () => {
  const r = run([path.join(__dirname, 'drift.py'), '--check']);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
});
