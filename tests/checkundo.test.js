require('./slot.js').testGuard();
// admin.js autoUndo (Auto › Undo) on an applied Check (!), run as it is in a vm on stubs: the undone code keeps that the
// Check wrote its add alone, so Undo adds no comparison his answer did not write (Codex on #1865;
// docs/decisions/2026-12-10-check-into-play.md).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block.js');
const ROOT = path.join(__dirname, '..'),
  ADMIN = fs.readFileSync(path.join(ROOT, 'admin.js'), 'utf8'),
  AS = require('../autosort.js');

const undoIn = DRAFT => {
  const ctx = vm.createContext({
    ...AS,
    DRAFT,
    PHOTOS: {c: {f: 'c', genus: 'G'}},
    CK: f => 'cand:' + f,
    same: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    aOf: f => AS.autoIdx(ctx.DRAFT)[f],
    saveDraft: () => {},
    render: () => {},
    toast: () => {}
  });
  vm.runInContext(
    block(ADMIN, '\nfunction autoUndo(f) {', '\n}\n', {through: true, file: 'admin.js'}) + '\nthis.autoUndo = autoUndo;',
    ctx
  );
  ctx.autoUndo('c');
  return ctx.DRAFT;
};

test('Auto › Undo of an applied Check moved to another view, rated Good and Massive: no new disagreement', () => {
  // applied by autoRun (its add in Colony only), then moved to Close-up on the genus page, rated Good and given Massive
  // by hand: a view correction, his quality and form not compared (the Check never wrote them)
  const D = {
    auto: {'2026-12-09': {c: '!aw2B'}},
    // a candidate's move rewrites its add (admin.js ACT.move)
    genera: {G: {add: {c: 'medium'}}},
    quality: {c: 3},
    gf: {c: 'M'}
  };
  const before = AS.autoCompare(D).map(c => `${c.field}.${c.ok ? 'ok' : 'no'}.${c.how}`);
  assert.deepStrictEqual(before, ['view.no.fix']);
  const U = undoIn(JSON.parse(JSON.stringify(D)));
  assert.strictEqual(U.auto['2026-12-09'].c, '-aw..', 'undone, its quality and form never applied');
  assert.deepStrictEqual(U.genera.G.add, {c: 'medium'}, 'the moved add stays his (not in the view the Check chose)');
  assert.deepStrictEqual([U.quality, U.gf], [{c: 3}, {c: 'M'}], 'his rating and form stay');
  assert.deepStrictEqual(
    AS.autoCompare(U).map(c => `${c.field}.${c.ok ? 'ok' : 'no'}.${c.how}`),
    before,
    'zero extra disagreements'
  );
});

test('Auto › Undo of an applied Check left as it was: its add goes, the photo is a candidate again', () => {
  const U = undoIn({auto: {'2026-12-09': {c: '!aw2B@t1'}}, genera: {G: {add: {c: 'wide'}}}, quality: {c: 2}});
  assert.strictEqual(U.auto['2026-12-09'].c, '-aw..@t1');
  assert.ok(!U.genera.G, 'its add taken back');
  assert.deepStrictEqual(U.quality, {c: 2}, 'a rating of his stays, even equal to the judgement');
  assert.deepStrictEqual(AS.autoCompare(U), []);
  // a plain applied add keeps its whole code
  assert.strictEqual(AS.autoUndoCode('aw2B#'), '-aw2B#');
});
