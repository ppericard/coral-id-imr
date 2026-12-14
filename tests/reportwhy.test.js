require('./slot.js').testGuard();
// The sheet's Reports tab writes a report's reason in its subject's words (REE-533, rule S1): "Several fish species" on a
// fish report, as the app's dialog and the admin put it (sync.js REP_WHY, reports.js repWhyText), never "Several corals" on
// every subject's. The words are core.js SUBJECTS several; the admin's reader (reports_) maps each subject's text back to its
// key. Synthetic reports on the in-memory sheet (tests/gas.js): nothing leaves this process (rule D1).
const test = require('node:test'),
  assert = require('node:assert');
const {loadCodeGs} = require('./gas.js');
const {SUBJECTS} = require('../core.js');

const TOK = 'ghp_write000000000000000000';
const rep = (id, extra = {}) => ({
  id,
  t: '2026-12-09T00:00:00Z',
  why: 'multi',
  g: '',
  a: '',
  ph: '',
  fix: '',
  note: '',
  m: 'quiz',
  w: '',
  ...extra
});
const send = (s, reports) => s.post({rname: 'Zed', reports});
const reason = (s, id) =>
  s.sheets.Reports.getRange(1, 1, s.sheets.Reports.getLastRow(), 12)
    .getValues()
    .find(r => r[11] === id)[3];

test('Code.gs: a "several" report writes its subject\'s words, whichever page or unit it names', () => {
  const s = loadCodeGs(),
    several = id => SUBJECTS.find(S => S.id === id).several;
  assert.deepStrictEqual([several('coral'), several('fish'), several('seaslug')], ['corals', 'fish species', 'sea slug species']);
  assert.strictEqual(
    send(s, [
      rep('c1', {w: 'coral/practice/quiz'}),
      rep('c2'), // an address with no subject's prefix is the corals'
      rep('f1', {w: 'fish/practice/quiz'}),
      rep('f2', {g: 'f:Wrasses', w: 'fish/learn/family/Wrasses'}),
      rep('s1', {w: 'seaslug/practice/quiz'}),
      rep('f3', {w: 'fish/practice/quiz', why: 'photo'})
    ]).ok,
    true
  );
  assert.deepStrictEqual(
    ['c1', 'c2', 'f1', 'f2', 's1', 'f3'].map(id => reason(s, id)),
    ['Several corals', 'Several corals', 'Several fish species', 'Several fish species', 'Several sea slug species', 'Bad photo']
  );
});

test("Code.gs: the admin reads each subject's words back to the key multi, an old row too", () => {
  const s = loadCodeGs();
  send(s, [rep('f1', {w: 'fish/practice/quiz'}), rep('s1', {w: 'seaslug/practice/quiz'}), rep('c1')]);
  s.sheets.Reports.appendRow([new Date(), 'Bob', 0, 'Several corals', '', '', '', '', 'quiz', '', 'fish/practice/quiz', 'old1']); // as written before
  const why = s.post({readReports: 1, token: TOK}).rows.map(r => [r[0], r[4]]);
  assert.deepStrictEqual(why.sort(), [
    ['c1', 'multi'],
    ['f1', 'multi'],
    ['old1', 'multi'],
    ['s1', 'multi']
  ]);
});
