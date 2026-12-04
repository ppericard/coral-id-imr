require('./slot.js').testGuard();
// REE-395 survey B's count script (tools/studies/ree395/survey-b/count.js): its three classifying helpers, on
// synthetic inputs (Codex review of #1803). No sheet is read (rule D1).
const test = require('node:test');
const assert = require('node:assert');
const {pairReturn, oneValue, obsKey} = require('../tools/studies/ree395/survey-b/count.js');

test('a mix-up pair returns only when one of its two units is asked and the other offered', () => {
  const miss = {u: 'A', a: 'B'};
  assert.strictEqual(pairReturn(miss, {u: 'A', ch: ['A', 'B', 'C', 'D']}), true);
  assert.strictEqual(pairReturn(miss, {u: 'B', ch: ['B', 'A']}), true);
  // an unrelated unit asked with both confused units among the choices is no return
  assert.strictEqual(pairReturn(miss, {u: 'C', ch: ['C', 'A', 'B', 'D']}), false);
  assert.strictEqual(pairReturn(miss, {u: 'A', ch: ['A', 'C', 'D', 'E']}), false);
  assert.strictEqual(pairReturn({u: 'A', a: 'A'}, {u: 'A', ch: ['A']}), false);
});

test('a question takes a descriptor value only when every photo shown has that one value', () => {
  const M = {p1: 'good', p2: 'good', p3: 'fair'};
  const get = f => M[f];
  assert.strictEqual(oneValue(['p1', 'p2'], get), 'good');
  assert.strictEqual(oneValue(['p1', 'p3'], get), 'mixed');
  // a described photo beside one with no description is not a complete description
  assert.strictEqual(oneValue(['p1', 'gone'], get), 'partly unknown');
  assert.strictEqual(oneValue(['gone'], get), 'unknown');
});

test('devices per photo count every photo answered, a photo answered only without a device as 0', () => {
  const {devicesPer} = require('../tools/studies/ree395/survey-b/count.js');
  assert.deepStrictEqual(devicesPer({p1: 3, p2: 1}, {p1: new Set(['D1', 'D2'])}), [2, 0]);
});

test('an observation URL and its bare number are one observation key', () => {
  assert.strictEqual(obsKey('https://www.inaturalist.org/observations/7136703'), 'inat:7136703');
  assert.strictEqual(obsKey('7136703'), 'inat:7136703');
  assert.strictEqual(obsKey(7136703), 'inat:7136703');
  assert.strictEqual(obsKey(''), null);
});
