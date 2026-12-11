require('../../../tests/slot.js').testGuard();
// REE-458's study (tools/studies/ree458/read.js): the answer read from a device's first logged Ability, the declared
// priors on the state's scale, the answers after which two replays agree, the sign test; on synthetic inputs and the
// served models. No sheet is read (rule D1).
const test = require('node:test');
const assert = require('node:assert');
const C = require('../../../core.js');
const {choiceOf, declaredPr, settle, signP} = require('./read.js');

test('the first logged Ability reads the answer under both sets of priors, the state fresh start, or nothing', () => {
  // 0.8 x p: today's priors 0, 0.5, 1.25 and the earlier 0, 0.4, 1.0
  assert.strictEqual(choiceOf(0, 0.57), 'new');
  assert.strictEqual(choiceOf(0.4, 0.57), 'imr');
  assert.strictEqual(choiceOf(0.32, 0.57), 'imr');
  assert.strictEqual(choiceOf(1, 0.57), 'know');
  assert.strictEqual(choiceOf(0.8, 0.57), 'know');
  assert.strictEqual(choiceOf(0.5712, 0.5712), 'fresh');
  assert.strictEqual(choiceOf(0.21, 0.57), null);
  assert.strictEqual(choiceOf(null, 0.57), null);
  // a first row logged before the subject's first-launch question shipped holds no answer (REE-481's whole histories)
  assert.strictEqual(choiceOf(0, 0.57, Date.parse('2026-11-03T12:00:00+08:00'), 'coral'), null);
  assert.strictEqual(choiceOf(0, 0.57, Date.parse('2026-11-04T12:00:00+08:00'), 'coral'), 'new');
  assert.strictEqual(choiceOf(0, 0.57, Date.parse('2026-11-04T12:00:00+08:00'), 'fish'), null);
  assert.strictEqual(choiceOf(0.4, 0.57, Date.parse('2026-11-06T12:00:00+08:00'), 'fish'), 'imr');
});

test('the declared priors sit where the Elo started a fresh player, on the state scale, in the answers order', () => {
  const M = {c: 0.6, p: {root: [1, 0]}, sc: {t0: 0.5, k: 1.2}},
    D = declaredPr(M, 1);
  // c + k (0.8 p - t0); the readers' map turned round (stateLv) gives 0.8 p back
  C.CHOICE.opts.forEach(([id, v]) => {
    assert.ok(Math.abs(C.stateLv(C.stateSc(M), D[id][0]) - C.START.W * v.p) < 1e-3, id);
    assert.strictEqual(D[id][1], 1);
  });
  assert.ok(D.new[0] < D.imr[0] && D.imr[0] < D.know[0]);
});

test('two replays settle after the last answer whose chances differ by more than the margin', () => {
  const E = a => a.map(e => ({e}));
  assert.strictEqual(settle(E([0.5, 0.6, 0.7]), E([0.5, 0.6, 0.7]), 0.05), 0);
  assert.strictEqual(settle(E([0.3, 0.6, 0.7, 0.7]), E([0.5, 0.5, 0.72, 0.7]), 0.05), 2);
  assert.strictEqual(settle(E([0.3, 0.6, 0.7]), E([0.5, 0.6, 0.8]), 0.05), '>3');
});

test('the sign test is exact, two-sided, and silent under five devices', () => {
  assert.strictEqual(signP(3, 4), null);
  assert.strictEqual(signP(5, 5), 0.063);
  assert.strictEqual(signP(0, 5), 0.063);
  assert.strictEqual(signP(3, 6), 1);
});
