require('../../../tests/slot.js').testGuard();
// REE-256's check of the one rewrite (rewrite.js) on a synthetic extract (fixture.js): made-up players and answers on the
// real units, the sheet's own script on the in-memory sheet of tests/gas.js. Never the real sheet (rule D1), no real name
// (rule D2). The rewrite itself, its key and its tabs one by one are tested in tests/idrewrite.test.js; here, the check
// the integrator runs on an extract before the rewrite runs on the sheet.
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path'),
  {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..', '..', '..'),
  DIR = __dirname;
const W = require(path.join(DIR, 'rewrite.js'));
const {UNITS, fixture} = require(path.join(DIR, 'fixture.js'));
const C = require('../../../core.js');

test('rewrite.js: on an extract in the ids of before the scheme, the rewrite passes: same replays, nothing left, every cell given back', () => {
  const {result, summary} = W.rewriteCheck({extract: fixture(), root: ROOT});
  assert.strictEqual(summary.pass, true, JSON.stringify(summary));
  assert.strictEqual(summary.rows, 216);
  // every row and both saved copies were in an old spelling, and the header of By genus
  assert.deepStrictEqual(summary.run.Answers.rows, 216);
  assert.deepStrictEqual([summary.run['Progress data'], summary.run['By genus']], [
    {rows: 2, cells: 2, left: 0, backup: 0},
    {rows: 1, cells: 4, left: 0, backup: 0}
  ]);
  assert.strictEqual(summary.sameCounts, true, 'the dry pass counts what the run writes');
  assert.strictEqual(summary.leftToRewriteAfter, 0);
  assert.deepStrictEqual(summary.oldSpellingsLeft, {answers: 0, copies: 0});
  assert.deepStrictEqual([summary.journal.backupCells, summary.journal.cellsNotGivenBack], [0, 0]);
  // the replays were made and compared, with the readers of two spellings and without them
  for (const k of ['replaysAfter', 'replaysReadersOff']) {
    const s = summary[k].subjects;
    assert.deepStrictEqual(
      ['coral', 'fish', 'seaslug'].map(sid => [s[sid].replays.compared, s[sid].replays.equal, s[sid].replays.none, s[sid].stats.equal, s[sid].holdsDiffer]),
      Array(3).fill([3, 3, 0, true, 0]),
      k
    );
    assert.ok(s.coral.replays.records >= 4 * 3 && s.coral.stats.photos > 0, 'the replays and the statistics were made');
  }
  assert.ok(!/P1|P2|P3/.test(JSON.stringify(summary)), 'the printed summary names no player');
  assert.ok(result.after.subjects.coral, 'the full result keeps each subject’s comparison');
});

test('rewrite.js: a rewrite that spells a unit wrongly is caught by the replays', () => {
  // the sea slugs' rows stored with their genera as families
  const plant =
    "{ const f = CORE_.idRowKept; CORE_.idRowKept = r => { const o = f(r); if (!Array.isArray(o) || o === r || String(r[17]) !== 'seaslug') return o;" +
    " const x = o.slice(); [2, 3, 11].forEach(j => (x[j] = String(x[j]).split(':genus:').join(':family:'))); return x; }; }";
  const {summary} = W.rewriteCheck({extract: fixture(), root: ROOT, plant});
  assert.strictEqual(summary.pass, false);
  assert.ok(summary.replaysAfter.subjects.seaslug.replays.equal < 3, 'the sea slugs’ replays differ');
  assert.strictEqual(summary.replaysAfter.subjects.coral.replays.equal, 3, 'the corals’ do not');
});

test('rewrite.js: invert gives back the cells a journal lists, and refuses a journal it cannot read', () => {
  const H = ['Time', 'Version', 'Kind', 'Tab', 'Column', 'Old', 'New', 'Cells', 'Rows'],
    id = C.idUp(UNITS.coral[0].u, 'coral'),
    row = (...r) => ['t', 1, ...r];
  const tabs = {
    Answers: [
      ['Name', 'Genus shown', 'Subject'],
      ['P1', id, 'coral'],
      ['P1', id, 'coral'],
      ['P1', 'x', 'fish']
    ],
    Reports: [
      ['Where', 'Id'],
      ['coral/practice/quiz', 'r1']
    ]
  };
  const journal = [
    H,
    row('id', '', '', UNITS.coral[0].u, id, '', ''),
    row('cells', 'Answers', 'Genus shown', '', '', 1, '2'),
    row('fill', 'Answers', 'Subject', '', 'coral', 2, '2-3'),
    row('prefix', 'Reports', 'Where', '', 'coral/', 1, '2'),
    row('backup', 'Answers', 'Genus shown', '', '', 1, '4')
  ];
  const back = W.invert(tabs, journal);
  // row 3 was in the scheme before the run (no 'cells' row lists it): it stays; row 4 is the backup's
  assert.deepStrictEqual(back.Answers.slice(1), [
    ['P1', UNITS.coral[0].u, ''],
    ['P1', id, ''],
    ['P1', 'x', 'fish']
  ]);
  assert.deepStrictEqual(back.Reports[1], ['practice/quiz', 'r1']);
  assert.strictEqual(tabs.Answers[1][1], id, 'the tabs given are not changed');
  assert.deepStrictEqual(W.rowsOf('2-4 9'), [2, 3, 4, 9]);
  assert.throws(() => W.invert(tabs, journal.concat([row('id', '', '', 'Other', id, '', '')])), /two old ids/);
  assert.throws(() => W.invert(tabs, journal.concat([row('cells', 'Answers', 'Nope', '', '', 1, '2')])), /does not have/);
});

test('rewrite.js refuses to read or write per-player files inside the repository (rule D2)', () => {
  const r = spawnSync(process.execPath, [path.join(DIR, 'rewrite.js'), path.join(ROOT, 'x.json')], {encoding: 'utf8'});
  assert.strictEqual(r.status, 2, r.stderr);
});
