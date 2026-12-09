require('./slot.js').testGuard();
// Auto › Undo (admin.js autoUndo, which runs autosort.js autoUndoDraft) on an applied Check (!): the undone code keeps that
// the Check wrote its add alone, so Undo adds no comparison his answer did not write (Codex on #1865;
// docs/decisions/2026-12-10-check-into-play.md).
const test = require('node:test'),
  assert = require('node:assert'),
  AS = require('../autosort.js');
const cmp = D => AS.autoCompare(D).map(c => `${c.field}.${c.ok ? 'ok' : 'no'}.${c.how}`);

test('Auto › Undo of an applied Check moved to another view, rated Good and Massive: no new disagreement', () => {
  // applied by autoRun (its add in Colony only), then moved to Close-up on the genus page (a candidate's move rewrites its
  // add: admin.js ACT.move), rated Good and given Massive by hand: a view correction, his quality and form not compared
  const D = {
    auto: {'2026-12-09': {c: '!aw2B'}},
    genera: {G: {add: {c: 'medium'}}},
    quality: {c: 3},
    gf: {c: 'M'}
  };
  const before = cmp(D);
  assert.deepStrictEqual(before, ['view.no.fix']);
  const U = AS.autoUndoDraft(D, 'c', 'G', null);
  assert.strictEqual(U.auto['2026-12-09'].c, '-aw..', 'undone, its quality and form never applied');
  assert.deepStrictEqual(U.genera.G.add, {c: 'medium'}, 'the moved add stays his (not in the view the Check chose)');
  assert.deepStrictEqual([U.quality, U.gf], [{c: 3}, {c: 'M'}], 'his rating and form stay');
  assert.deepStrictEqual(cmp(U), before, 'zero extra disagreements');
  assert.strictEqual(D.auto['2026-12-09'].c, '!aw2B', 'the draft given is not changed');
});

test('Auto › Undo of an applied Check left as it was: its add goes, a rating of his stays', () => {
  const U = AS.autoUndoDraft({auto: {'2026-12-09': {c: '!aw2B@t1'}}, genera: {G: {add: {c: 'wide'}}}, quality: {c: 2}}, 'c', 'G');
  assert.strictEqual(U.auto['2026-12-09'].c, '-aw..@t1');
  assert.ok(!U.genera.G, 'its add taken back');
  assert.deepStrictEqual(U.quality, {c: 2}, 'a rating of his stays, even equal to the judgement');
  assert.deepStrictEqual(AS.autoCompare(U), []);
});

test('Auto › Undo of a plain auto add takes back what it wrote, and nothing of a Check not applied', () => {
  const D = {auto: {d: {a: 'aw2B#', h: '?aw2B'}}, genera: {G: {add: {a: 'wide'}}}, quality: {a: 2}, gf: {a: 'B'}, crop: {a: [0, 0, 1, 1]}},
    U = AS.autoUndoDraft(D, 'a', 'G', [0, 0, 1, 1]);
  assert.strictEqual(U.auto.d.a, '-aw2B#');
  assert.deepStrictEqual([U.genera.G, U.quality, U.gf, U.crop], [undefined, undefined, undefined, undefined]);
  assert.strictEqual(AS.autoUndoDraft(D, 'h', 'G'), null, 'a Check not applied wrote nothing');
  assert.strictEqual(AS.autoUndoDraft(U, 'a', 'G'), null, 'already undone');
});
