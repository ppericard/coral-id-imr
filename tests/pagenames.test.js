require('./slot.js').testGuard();
// The one-shot migration of the Pages tab's page names (Code.gs ONCE_ pagenames, tools/sync/src/once.gs; REE-256, REE-384,
// Codex on #1760): learn.genera and learn.genus (the corals' rank, logged for the page of every subject) become learn.units and
// learn.sheet, the subject's prefix kept, so Stops counts the sheets opened before the rename. Against the in-memory sheet
// only (rule D1); made-up players, nothing read from or written to the real one.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const {loadCodeGs} = require('./gas.js');
const C = require('../core.js');

const run = (s, js) => vm.runInContext(js, s.ctx);
const TOK = 'ghp_write000000000000000000';
const ADMIN = fs.readFileSync(path.join(__dirname, '..', 'admin.js'), 'utf8');
const cut = (src, a, b) => src.slice(src.indexOf(a), src.indexOf(b));
// Stops' reading of one visit summary (admin.js sheetVisit), as tests/health.test.js takes it.
const {sheetVisit} = new Function(cut(ADMIN, '// sheetsbysubj: begin', '// sheetsbysubj: end') + '\nreturn {sheetVisit};')();
const [CORAL, FISHSUBJ, SLUG] = ['coral', 'fish', 'seaslug'].map(id => C.subjectOf(id));
const pg = (id, r, x = {}) => ({
  id,
  t: '2026-12-02T10:00:00Z',
  k: 'pages',
  pg: 'quiz',
  av: '259',
  ua: 'Chrome 140 mobile',
  vi: 'visit' + id,
  na: 5,
  r,
  g: {},
  ...x
});
// The Pages tab as the admin reads it: [visit id → its summary].
const read = s => {
  const o = {};
  s.post({readEvents: 1, pages: 1, token: TOK}).rows.forEach(r => (o[JSON.parse(r[7]).vi.slice(5)] = JSON.parse(r[7])));
  return o;
};
const fill = s => {
  s.post({
    dev: 'dev0000009',
    events: [
      pg(
        'a',
        {'learn.genera': [1, 30], 'learn.genus': [2, 40], 'practice.quiz': [1, 5], 'learn.look-alikes': [1, 9]},
        {g: {Acropora: [2, 40, 'learn', 1]}}
      ),
      pg('b', {'fish.learn.genera': [1, 5], 'fish.learn.genus': [3, 70], 'fish.practice.quiz': [1, 200]}),
      pg('c', {'seaslug.learn.genus': [1, 10], 'seaslug.learn.genera': [2, 12]}),
      pg('d', {'fish.learn.sheet': [1, 1], 'fish.learn.units': [1, 2], home: [1, 3]}),
      pg('e', {'fish.learn.genus': [1, 10], 'fish.learn.sheet': [2, 20]}),
      pg('f', {genus: [1, 1], quiz: [1, 1], 'learn.genus': [1, 1], 'fishy.learn.genus': [1, 1]})
    ]
  });
};
const snap = s => JSON.stringify(s.sheets.Pages.rows);

test('the Pages tab: old names renamed with their prefix kept, new ones and the rest untouched, a second run changes nothing', () => {
  const s = loadCodeGs();
  fill(s);
  const before = read(s),
    rowsBefore = JSON.parse(snap(s));
  assert.deepStrictEqual(before.b.r, {'fish.learn.genera': [1, 5], 'fish.learn.genus': [3, 70], 'fish.practice.quiz': [1, 200]});
  const m = run(s, 'ONCE_.pagenames()');
  assert.strictEqual(m, 'page names: 8 keys renamed in 5 of 6 Pages rows', m);
  const after = read(s);
  assert.deepStrictEqual(after.a.r, {'learn.units': [1, 30], 'learn.sheet': [2, 40], 'practice.quiz': [1, 5], 'learn.look-alikes': [1, 9]});
  assert.deepStrictEqual(after.a.g, before.a.g, "the corals' genus sheets by name are left as they are");
  assert.deepStrictEqual(after.b.r, {'fish.learn.units': [1, 5], 'fish.learn.sheet': [3, 70], 'fish.practice.quiz': [1, 200]});
  assert.deepStrictEqual(after.c.r, {'seaslug.learn.sheet': [1, 10], 'seaslug.learn.units': [2, 12]});
  assert.deepStrictEqual(after.d, before.d, 'a row with only the new names is not touched');
  assert.deepStrictEqual(after.e.r, {'fish.learn.sheet': [3, 30]}, 'an old and a new name that meet add their counts');
  assert.deepStrictEqual(
    after.f.r,
    {genus: [1, 1], quiz: [1, 1], 'learn.sheet': [1, 1], 'fishy.learn.genus': [1, 1]},
    'an older name (genus, quiz) and a prefix of no subject are left as they are'
  );
  // Only the Detail column of those rows changed: the other columns, the row order and the count are as they were.
  const rowsAfter = JSON.parse(snap(s)),
    D = 6;
  assert.strictEqual(rowsAfter.length, rowsBefore.length);
  rowsAfter.forEach((r, i) =>
    assert.deepStrictEqual(
      r.filter((x, j) => j !== D),
      rowsBefore[i].filter((x, j) => j !== D),
      'row ' + i
    )
  );
  // Idempotent: the second run renames nothing and writes nothing.
  const once = snap(s);
  assert.strictEqual(run(s, 'ONCE_.pagenames()'), 'page names: 0 keys renamed in 0 of 6 Pages rows');
  assert.strictEqual(snap(s), once);
});

test('Stops counts the fish and sea slug sheets opened before the rename once the tab is migrated (Codex on #1760)', () => {
  const s = loadCodeGs();
  fill(s);
  const total = S =>
    Object.values(read(s))
      .map(x => sheetVisit(x, S))
      .filter(Boolean)
      .reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]);
  // Before: the openings logged under the old name are not read (nothing reads an old name; no dual read, rule W3).
  assert.deepStrictEqual(total(FISHSUBJ), [1 + 2, 1 + 20], 'only the rows with the new name, before');
  run(s, 'ONCE_.pagenames()');
  // After: the fish rows b (3, 70 s), d (1, 1 s) and e (1+2, 10+20 s) all count; the sea slug row c (1, 10 s).
  assert.deepStrictEqual(total(FISHSUBJ), [3 + 1 + 3, 70 + 1 + 30]);
  assert.deepStrictEqual(total(SLUG), [1, 10]);
  // The corals are counted from the genus sheets by name, as before.
  assert.deepStrictEqual(sheetVisit(read(s).a, CORAL), [2, 40]);
});

test('an empty or missing Pages tab: nothing to migrate, no error', () => {
  const s = loadCodeGs();
  assert.strictEqual(run(s, 'ONCE_.pagenames()'), 'page names: no Pages rows');
});
