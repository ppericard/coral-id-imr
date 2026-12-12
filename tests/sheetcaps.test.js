require('./slot.js').testGuard();
// The sheet's column caps for the one id scheme (REE-256 step 3, docs/reviews/2026-11-23-one-id-scheme.md §2.8; Pierre,
// 2026-11-27: "the sheet's column caps raised"): a unit 64 characters, the Choices 800, a Mode 200, the Reports tab's
// Expected, Answered and Suggested genus 64, and a value over its cap written blank, never cut. Code.gs on the in-memory
// sheet (tests/gas.js), made-up players only: nothing reaches the real sheet (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  vm = require('vm');
const {loadCodeGs} = require('./gas.js');

const prog = {'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 1, ko: 0}})};
// A letters-only text of exactly n characters, starting with `lead` (a unit id's shape, or a mode's). The lead's first word
// is no subject, so the sheet takes it for a unit as it stands: an id of the new form is brought to the form the sheet
// keeps before the caps read it (tests/idboth.test.js), and these tests are about the caps.
const of = (n, lead = 'unit:genus:') => lead + 'A'.repeat(n - lead.length);
const ans = (id, extra = {}) => ({
  id,
  t: '2026-11-01T00:00:00Z',
  g: 'Acropora',
  a: 'Acropora',
  ok: 1,
  m: 'quiz',
  ph: 'acropora-1',
  ...extra
});
// The Answers tab's columns by header, the first row after it.
function logged(answers) {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog, summary: {}, answers});
  const A = s.sheets.Answers,
    H = A.rows[0],
    col = n => H.indexOf(n);
  return A.rows
    .slice(1)
    .map(r => ({g: r[col('Genus shown')], a: r[col('Answered')], m: r[col('Mode')], ch: r[col('Choices')], id: r[col('Id')]}));
}

test('the longest ids today are stored whole, as before', () => {
  // A 33-character id (the longest of the new form, seaslug:sciname:xgoniobranchussp5, is that long): six choices of it
  // take 203 characters, past the old cap of 200.
  const id = 'unit:sciname:xgoniobranchussp5xyz',
    six = Array(6).fill(id).join(' ');
  assert.strictEqual(id.length, 33);
  assert.strictEqual(six.length, 203);
  const [r] = logged([ans('c1', {g: id, a: id, m: 'quiz-duel|' + id + '|' + id, ch: six})]);
  assert.deepStrictEqual([r.g, r.a, r.m, r.ch], [id, id, 'quiz-duel|' + id + '|' + id, six]);
  const [old] = logged([ans('c2', {m: 'quiz', ch: 'Acropora Montipora Porites Pocillopora'})]);
  // (the corals' bare names, kept in the scheme since step 6c: 'coral:genus:Acropora' is 21 characters, four choices 91 characters)
  assert.deepStrictEqual(
    [old.g, old.a, old.m, old.ch],
    [
      'coral:genus:Acropora',
      'coral:genus:Acropora',
      'quiz',
      'coral:genus:Acropora coral:genus:Montipora coral:genus:Porites coral:genus:Pocillopora'
    ]
  );
});

test('a unit: 64 characters kept, 65 written blank and never cut (Genus shown, Answered)', () => {
  const [at, over, between] = logged([
    ans('u1', {g: of(64), a: of(64)}),
    ans('u2', {g: of(65), a: of(65)}),
    ans('u3', {g: of(41), a: of(41)}) // past the old cap of 40, within the new one
  ]);
  assert.deepStrictEqual([at.g, at.a], [of(64), of(64)]);
  assert.deepStrictEqual([over.g, over.a], ['', ''], 'blank, not its first 64 characters');
  assert.deepStrictEqual([between.g, between.a], [of(41), of(41)]);
});

test('a Mode: 200 characters kept, 201 written blank; a duel of two ids of 64 is whole', () => {
  const duel = 'quiz-duel|' + of(64) + '|' + of(64),
    [at, over, d, between] = logged([
      ans('m1', {m: of(200, 'quiz-')}),
      ans('m2', {m: of(201, 'quiz-')}),
      ans('m3', {m: duel}),
      ans('m4', {m: of(81, 'quiz-')}) // past the old cap of 80
    ]);
  assert.strictEqual(duel.length, 139);
  assert.strictEqual(at.m, of(200, 'quiz-'));
  assert.strictEqual(over.m, '', 'blank, not its first 200 characters');
  assert.strictEqual(d.m, duel);
  assert.strictEqual(between.m, of(81, 'quiz-'));
});

test('the Choices: 800 characters kept, 801 written blank; 12 ids of 64 are whole', () => {
  const twelve = Array(12).fill(of(64)).join(' '),
    at = of(800, ''),
    [a12, a800, a801, a201] = logged([
      ans('h1', {ch: twelve}),
      ans('h2', {ch: at}),
      ans('h3', {ch: of(801, '')}),
      ans('h4', {ch: of(201, '')}) // past the old cap of 200
    ]);
  assert.strictEqual(twelve.length, 779);
  assert.strictEqual(a12.ch, twelve);
  assert.strictEqual(a800.ch, at);
  assert.strictEqual(a801.ch, '', 'blank, not its first 800 characters');
  assert.strictEqual(a201.ch, of(201, ''));
});

test('one cell over its cap leaves the others of its row, and the row, logged', () => {
  const [r] = logged([ans('o1', {g: of(65), ch: of(801, ''), m: of(201, 'quiz-'), a: 'Montipora'})]);
  assert.deepStrictEqual([r.g, r.ch, r.m], ['', '', ''], 'each over its cap, blank');
  assert.strictEqual(r.a, 'coral:genus:Montipora', 'the answered unit within its cap');
  assert.strictEqual(r.id, 'o1', 'the row is still logged');
});

test('the Reports tab: Expected and Answered 64 characters kept, 65 blank; Suggested genus 64 characters', () => {
  const s = loadCodeGs(),
    u64 = 'B' + 'o'.repeat(63),
    u65 = u64 + 'o',
    rep = (id, extra) => ({
      id,
      t: '2026-11-01T00:00:00Z',
      why: 'wrong',
      g: 'Acropora',
      a: 'Montipora',
      fix: '',
      note: 'n',
      m: 'quiz',
      ph: 'acropora-1',
      ...extra
    });
  s.post({name: 'Ana', pin: '1234', data: prog, summary: {}});
  s.post({
    rname: 'Ana',
    rpin: '1234',
    reports: [rep('p1', {g: u64, a: u64, fix: u64}), rep('p2', {g: u65, a: u65, fix: u65}), rep('p3', {g: 'B' + 'o'.repeat(40)})]
  });
  const R = s.sheets.Reports,
    H = R.rows[0],
    col = n => H.indexOf(n),
    row = i => ({e: R.rows[i][col('Expected')], a: R.rows[i][col('Answered')], f: R.rows[i][col('Suggested genus')]});
  assert.deepStrictEqual(row(1), {e: u64, a: u64, f: u64});
  assert.deepStrictEqual([row(2).e, row(2).a], ['', ''], 'blank, never cut');
  assert.strictEqual(row(2).f, u64, 'the free text of a suggestion is cut at its cap, as it always was');
  assert.strictEqual(row(3).e, 'B' + 'o'.repeat(40), 'past the old cap of 40, within the new one');
});

// A choice id is a unit of the scheme (REE-256 S2: lvQ_ checks the grammar, whose own cap is 64 characters): the longest a
// subject of today can spell is kept, and an id of no subject (unit:genus:…) is refused whatever its length.
test('the live game takes the longest choice id of the scheme and refuses one that is no unit of it', () => {
  const s = loadCodeGs(),
    q = id => ({
      ph: [{f: 'acropora-1', u: 'img/acropora-1-m.webp', v: 'wide'}],
      ch: [
        [id, 'A'],
        ['coral:genus:Acropora', 'B'],
        ['coral:genus:Porites', 'C'],
        ['coral:genus:Pocillopora', 'D']
      ],
      k: 1
    }),
    lvQ = o => JSON.parse(JSON.stringify(vm.runInContext('lvQ_(' + JSON.stringify(o) + ')', s.ctx)));
  const longest = 'seaslug:sciname:A' + 'a'.repeat(39);
  assert.strictEqual(lvQ(q(longest)).ch[0][0], longest);
  assert.strictEqual(lvQ(q(longest + 'a')), null, 'a Key of 41 characters');
  assert.strictEqual(lvQ(q(of(64))), null);
});
