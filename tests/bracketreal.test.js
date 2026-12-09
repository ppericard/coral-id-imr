require('./slot.js').testGuard();
// The bracket's real-log reading (tools/studies/ree395/bracket-real/read.js): its reading of a question's kind from the
// logged offers (model.js bracketPick's rule) and its intervals, on synthetic inputs. No sheet is read (rule D1).
const test = require('node:test');
const assert = require('node:assert');
const {pickKind, wilson, ci} = require('../tools/studies/ree395/bracket-real/read.js');

test("a question's kind follows bracketPick: a bracket, one side, or why no offer was in the band", () => {
  const T = 0.85;
  assert.strictEqual(pickKind([0.8, 0.9], T, T), 'bracket');
  assert.strictEqual(pickKind([0.85], T, T), 'one'); // an exact match is at or above Ts: one side
  assert.strictEqual(pickKind([0.7, 0.9], T, T + 0.05), 'one'); // tests/bracket.test.js's case
  assert.strictEqual(pickKind([0.6, 0.7], T, T), 'hard');
  assert.strictEqual(pickKind([0.97, 0.99], 0.8, 0.8), 'easy');
  assert.strictEqual(pickKind([0.6, 0.99], 0.8, 0.8), 'gap');
  // the band is around T, the sides around Ts (the eased aim)
  assert.strictEqual(pickKind([0.84, 0.9], 0.8, 0.86), 'bracket');
  assert.strictEqual(pickKind([0.84, 0.95], 0.8, 0.86), 'one');
});

test("Wilson's interval holds the share, and the mean's interval narrows with the rows", () => {
  const w = wilson(8, 10);
  assert.ok(w.lo < 0.8 && w.hi > 0.8 && w.lo > 0.4 && w.hi < 1);
  assert.deepStrictEqual(wilson(0, 0), {n: 0});
  const a = ci([0, 1, 0, 1]),
    b = ci([0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1]);
  assert.strictEqual(a.mean, 0.5);
  assert.ok(b.hi - b.lo < a.hi - a.lo);
});
