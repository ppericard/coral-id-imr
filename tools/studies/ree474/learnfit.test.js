'use strict';
require('../../../tests/slot.js').testGuard();
// @slow: the growth parts fitted on made-up players, each player left out in turn (planted learning, and none)
// REE-474: the fit's side of the study (tools/studies/ree474/learnfit.py) and the held-out filter's new inputs in
// tools/studies/ree395/rewrite-pr5/levelfit.py (a player's own slope, the process noise, the trace), on simulated
// answers with made-up players (test_check.py; rules D1, D2). With numpy and scipy (tools/requirements.txt;
// skipped without them). Q316_PYTHON: another python3.
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path'),
  {spawnSync} = require('child_process');

const PY = process.env.Q316_PYTHON || 'python3';
const sci = spawnSync(PY, ['-c', 'import numpy, scipy'], {encoding: 'utf8'}).status === 0;

test(
  'the filter without a side is unchanged; planted learning passes the gate and raises the level; none passes when nobody learns',
  {skip: !sci && 'no numpy/scipy'},
  () => {
    const r = spawnSync(PY, ['-B', path.join(__dirname, 'test_check.py'), '7'], {encoding: 'utf8', timeout: 600000});
    assert.strictEqual(r.status, 0, r.stdout + r.stderr);
    const X = JSON.parse(r.stdout.trim().split('\n').pop());
    // the held-out filter: no side is a side with nothing in it, to the last digit; a noise keeps the variance up
    assert.strictEqual(X.filter.same, true);
    assert.ok(X.filter.falls, 'without noise the level’s variance only falls');
    assert.ok(X.filter.va_last[1] > 5 * X.filter.va_last[0], 'with a noise it stays up');
    // study B's growth (REE-480, studyb.py): no slope is the filter itself, a root slope raises every later answer's
    // chance and not the first; 9 x 36 recipes, a root noise of 0 folds its multipliers; ties go to the smaller change
    assert.deepStrictEqual(X.grow, {same: true, first_same: true, later_higher: true});
    assert.deepStrictEqual(X.studyb.recipes, [324, 108]);
    assert.deepStrictEqual(X.studyb.tie, [true, false, true, true]);
    assert.deepStrictEqual(X.studyb.loss_clip, [20.723, 20.723]);
    // planted learning (each player's own rate per log of practice on a unit)
    assert.strictEqual(X.planted.on.length, 1, 'one growth part switches on: two that carry one signal do not both pass');
    assert.deepStrictEqual(X.planted.steps_ok, X.planted.on, 'and the rule applied again to the recorded steps gives it');
    const on = X.planted.growth[X.planted.on[0]];
    assert.ok(on[1] > 0.003, 'with a held-out gain');
    assert.ok(X.planted.rate > 0.3 && X.planted.rate < 0.9, 'the pooled rate is found (planted 0.6): ' + X.planted.rate);
    assert.ok(X.planted.spread > 0.1 && X.planted.spread < 0.8, 'and the players’ spread around it (planted 0.3): ' + X.planted.spread);
    // the level over a player's units rises through the growth part, which the base has not
    X.curves.forEach(c => {
      assert.strictEqual(c.base[2], 0, 'the base has no growth part');
      assert.ok(c.grow_u[2] > 100, 'the growth part holds the learning, in points: ' + c.grow_u[2]);
    });
    assert.ok(
      X.r6.sd_under_half_at > 15 && X.r6.sd_under_half_at < 60,
      'a level is known to half a logit after a few dozen answers at the aim'
    );
    assert.ok(X.r6.info[0] > 0.05 && X.r6.info[0] < 0.2);
    // nobody learns: nothing passes
    assert.deepStrictEqual(X.flat.on, [], JSON.stringify(X.flat));
    assert.deepStrictEqual(X.flat.noise, []);
    // R7: a level is found from the answer where the error stays small to the end, one stray answer aside; never, when
    // it ends off
    assert.deepStrictEqual(X.found, [10, 28, null, 10, 10]);
    // a typical player is found at once and without bias; an expert is known long before being found, still under their
    // level at answer 50, and later still when the questions are capped at what suits a typical player
    const [T, E] = [X.r7.typical, X.r7.expert];
    assert.ok(T.aim[0] <= 20 && Math.abs(T.aim[2]) < 0.1, JSON.stringify(T));
    assert.ok(E.aim[0] > E.aim[1] + 10, 'sure before right: ' + JSON.stringify(E));
    assert.ok(E.aim[2] < -0.2, 'under their level at answer 50');
    assert.ok(E.capped[0] > E.aim[0] && E.capped[3] > E.aim[3], 'easier questions, more of them right, found later');
  }
);
