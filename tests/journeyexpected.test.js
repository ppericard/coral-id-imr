'use strict';
require('./slot.js').testGuard();
// Players › List › a journey: the Progress chart's "expected" line is the full prediction (the logged e with its format's
// offset, core.js holdE), not the raw e. admin-journey-pure.js on made-up rows [id, time, shown, answered, right, mode,
// photos, expected, ability, new photos, choices, ...], the scoring record at core.js LOG_SC.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  C = require('../core.js'),
  {jPred, jExpCurve, jExpLines} = require('../admin-journey-pure.js');

const T = 1e12,
  E = 0.693, // the raw e of a 2-choice coral question whose full prediction is about 0.82
  SC = {d: 0.4, o: 1.2};
const row = (i, sc, e = E) => {
  const r = ['p1', T + i * 6e4, 'Acropora', i % 5 ? 'Acropora' : 'Favia', i % 5 ? 1 : 0, 'quiz', `f${i}`, e, 0.1, 0, 'Acropora Favia'];
  r[C.LOG_SC] = sc;
  return r;
};
const full = C.holdE(E, 'quiz', 'Acropora Favia', SC),
  mean = a => a.reduce((n, x) => n + x, 0) / a.length,
  WIN = 20;

test('the full prediction is above the raw e when the format makes the question easier', () => {
  assert.ok(full > E + 0.05, `holdE ${full} against the raw ${E}`);
});

test('a row with a scoring record gives the full prediction, one without keeps the raw e', () => {
  assert.deepStrictEqual(jPred(row(0, SC)), [full, true]);
  assert.deepStrictEqual(jPred(row(0, null)), [E, false]);
  assert.strictEqual(jPred(row(0, SC, null)), null, 'no e: no expectation');
});

test('the curve is the full prediction where the record is logged, raw before, and says which', () => {
  // 30 answers without a scoring record, then 30 with one.
  const R = [...Array.from({length: 30}, (_, i) => row(i, null)), ...Array.from({length: 30}, (_, i) => row(30 + i, SC))],
    J = jExpCurve(R, WIN);
  assert.strictEqual(J.exp.length, 60);
  assert.strictEqual(J.exp[3], null, 'from the 5th answer');
  // Old stretch: the raw e, flagged.
  assert.ok(Math.abs(J.exp[10] - E) < 1e-9);
  assert.strictEqual(J.raw[10], true);
  // A window of 20 entirely in the logged stretch: the full prediction, not the raw one.
  assert.ok(Math.abs(J.exp[59] - full) < 1e-9, `${J.exp[59]} is the full prediction ${full}`);
  assert.ok(Math.abs(J.exp[59] - E) > 0.05, 'not the raw e');
  assert.strictEqual(J.raw[59], false);
  // The window that straddles the two stretches averages both and counts as raw until it is clear of the old rows.
  assert.ok(Math.abs(J.exp[39] - mean([...Array(10).fill(E), ...Array(10).fill(full)])) < 1e-9);
  assert.strictEqual(J.raw[48], true);
  assert.strictEqual(J.raw[49], false, 'the 20 answers up to the 50th all have a record');
});

test('a log with no record at all stays raw, one with all of them has no raw stretch', () => {
  const old = jExpCurve(
    Array.from({length: 25}, (_, i) => row(i, null)),
    WIN
  );
  assert.ok(old.raw.every(Boolean));
  const now = jExpCurve(
    Array.from({length: 25}, (_, i) => row(i, SC)),
    WIN
  );
  assert.ok(now.raw.every(x => !x));
  assert.ok(Math.abs(now.exp[24] - full) < 1e-9);
});

test('jExpLines: two lines that join, the raw one only where a raw answer is in the window', () => {
  const R = [...Array.from({length: 10}, (_, i) => row(i, null)), ...Array.from({length: 30}, (_, i) => row(10 + i, SC))],
    J = jExpCurve(R, WIN),
    [F, W] = jExpLines(J);
  assert.strictEqual(F[20], null, 'a window with a raw answer is not in the full line');
  assert.ok(W[20] != null);
  const last = J.raw.lastIndexOf(true);
  assert.ok(W[last + 1] != null && F[last + 1] != null, 'one point in both, so the lines join');
  assert.ok(F[last + 2] != null && W[last + 2] == null, 'clear of the old rows: the full line alone');
});

test('journeyOf reads its curve from jExpCurve, and the page loads the pure file first', () => {
  const root = path.join(__dirname, '..'),
    j = fs.readFileSync(path.join(root, 'admin-journey.js'), 'utf8'),
    html = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  assert.match(j, /const \{exp, raw\} = jExpCurve\(R, JOURNEY\.WIN\)/);
  assert.match(j, /jExpLines\(J\)/);
  assert.ok(
    html.indexOf('src="admin-journey-pure.js?') > 0 && html.indexOf('src="admin-journey-pure.js?') < html.indexOf('src="admin-journey.js?')
  );
});
