require('./slot.js').testGuard();
// The score inputs (core.js scoreInputs): the question a game hands the scorer, built from the question and the model's reads
// handed in, so a test or a tool calls it without the page (the architecture audits' item 1, REE-284). quiz.js recordAnswer
// and the rated world (tools/ratedworld.js) both call it; the scorer's own tests (tests/scorer.test.js, tests/findx.test.js,
// tests/fishformat.test.js) score what it builds.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path');
const C = require('../core.js');

// The model's reads, stubbed: each photo's difficulty by its file; the units' records.
const DIFF = {a: 0.1234, b: 0.3, h: 2},
  UNITS = {A: {}, B: {from: 'FB'}, C: {from: 'FC'}};
const model = (extra = {}) => ({
  unit: n => UNITS[n],
  single: 0.5,
  photoDiff: (t, p) => DIFF[p.f],
  famOf: () => -0.1111,
  confTerm: () => 0.2222,
  pgLook: () => true,
  startP: () => 0.7,
  genusDiff: n => ({A: 0.4, B: -0.25})[n] || 0,
  photoTimeQ: L => L.length / 10,
  ...extra
});
const X = (extra = {}) => ({
  t: 'A',
  c: 'A',
  ok: true,
  k: 4,
  chs: ['A', 'B', 'C', 'D'],
  seen: [{f: 'a'}, {f: 'b'}],
  unseen: null,
  R: 1,
  Rc: 1,
  mq: 'quiz',
  sec: 4,
  ...extra
});

test('the photos seen: their mean difficulty, the one-view term for one alone, a hint left closed named and read nowhere else', () => {
  const two = C.scoreInputs(X(), model()),
    one = C.scoreInputs(X({seen: [{f: 'a'}]}), model()),
    hint = C.scoreInputs(X({seen: [{f: 'a'}], unseen: {f: 'h'}}), model());
  assert.deepStrictEqual(two.ph, ['a', 'b']);
  assert.strictEqual(two.d0, 0.212, 'the mean of 0.1234 and 0.3, rounded as logged');
  assert.strictEqual(one.d0, 0.623, 'one view alone: 0.5 more');
  assert.deepStrictEqual(
    [hint.ph, hint.d0, hint.hint, hint.ti],
    [['a'], 0.623, 'h', 0.1],
    'the hint is no photo seen: not in ph, d0 or the time term'
  );
  assert.strictEqual(two.hint, undefined);
});

test('rounded as logged (scoreIn), the look-alike test left unread, the model read for the units asked', () => {
  let looked = 0;
  const q = C.scoreInputs(X(), model({pgLook: () => (looked++, true)}));
  assert.deepStrictEqual([q.fam, q.cf, q.p, q.mu], [-0.111, 0.222, 0.7, 0.4]);
  assert.strictEqual(typeof q.look, 'function');
  assert.strictEqual(looked, 0, 'the scorer reads it only when it needs it');
  assert.strictEqual(q.look(), true);
  assert.strictEqual(looked, 1);
  const seen = [];
  C.scoreInputs(X({like: 'B'}), model({pgLook: (t, chs, like) => seen.push([t, chs.length, like])})).look();
  assert.deepStrictEqual(seen, [['A', 4, 'B']], 'the unit a photo of the mimicry class resembles goes to the look-alike test');
});

test('a timed answer carries its seconds and the photos time term, an untimed one neither', () => {
  const timed = C.scoreInputs(X(), model()),
    none = C.scoreInputs(X({timed: false}), model());
  assert.deepStrictEqual([timed.timed, timed.sec, timed.ti], [true, 4, 0.2]);
  assert.strictEqual(none.timed, false);
  assert.ok(!('sec' in none) && !('ti' in none) && !('photoTimeQ' in none));
});

test('the format: the sheet offsets of the mode and of the typed format, none without them', () => {
  const pfmt = () => ({k4: [0.15, 9], k2: [1.11, 9], typed: [-0.42, 9]});
  const a = C.scoreInputs(X(), model({pfmt})),
    b = C.scoreInputs(X({mq: 'quiz|k2'}), model({pfmt})),
    c = C.scoreInputs(X({mq: 'quiz|t', chs: []}), model({pfmt})),
    none = C.scoreInputs(X(), model());
  assert.deepStrictEqual([a.df, a.dt], [0.15, -0.42]);
  assert.deepStrictEqual([b.df, b.dt], [1.11, -0.42]);
  assert.deepStrictEqual([c.df, c.dt], [-0.42, -0.42]);
  assert.deepStrictEqual([none.df, none.dt], [0, 0]);
});

test('a miss carries the genus given, its start and the kind of its smaller fault; a right answer none of them', () => {
  const miss = C.scoreInputs(X({c: 'B', ok: false, z: 'g'}), model()),
    right = C.scoreInputs(X({z: 'g'}), model()),
    blank = C.scoreInputs(X({c: '', ok: false}), model());
  assert.deepStrictEqual([miss.cv, miss.muc, miss.cfrom, miss.z], [true, -0.25, 'FB', 'g']);
  for (const k of ['muc', 'cfrom', 'z']) assert.ok(!(k in right), `a right answer: no ${k}`);
  assert.strictEqual(right.cv, true);
  assert.deepStrictEqual(
    [blank.cv, 'muc' in blank, 'cfrom' in blank, 'z' in blank],
    [false, false, false, false],
    'nothing given: no unit'
  );
  // A unit never answered starts from the unit its record names.
  assert.strictEqual(C.scoreInputs(X({t: 'B', c: 'B'}), model()).from, 'FB');
  assert.ok(!('from' in C.scoreInputs(X(), model())));
});

test('a Find the X says so to the scorer, whatever its tiles', () => {
  assert.strictEqual(C.scoreInputs(X({fx: [{n: 'A'}]}), model()).fx, true);
  assert.strictEqual(C.scoreInputs(X({fx: []}), model()).fx, true);
  assert.ok(!('fx' in C.scoreInputs(X({fx: null}), model())));
  assert.ok(!('fx' in C.scoreInputs(X(), model())));
});

test('the recalls of a comeback: 1 when there is none; what it builds is what scoreAnswer scores', () => {
  const q = C.scoreInputs(X({R: undefined, Rc: undefined}), model());
  assert.deepStrictEqual([q.R, q.Rc], [1, 1]);
  const P = {A: {ok: 3, ko: 1, streak: 1, h: '1101'}},
    res = C.scoreAnswer(P, C.scoreInputs(X(), model()));
  assert.ok(typeof res.e === 'number' && res.e > 0 && res.e < 1);
  assert.strictEqual(C.scoreLog(C.scoreInputs(X(), model()), res).i, 0.2, 'the photos time term the answer time was netted of is logged');
});

test('one builder: neither the game nor the rated world assembles the inputs itself', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  for (const f of ['quiz.js', 'tools/ratedworld.js'])
    assert.ok(!/\bscoreIn\(/.test(read(f)), `${f} builds the inputs with scoreInputs, never scoreIn`);
  assert.ok(read('quiz.js').includes('scoreInputs('));
  assert.ok(read('tools/ratedworld.js').includes('scoreInputs('));
});
