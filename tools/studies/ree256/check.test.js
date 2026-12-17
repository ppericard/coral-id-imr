require('../../../tests/slot.js').testGuard();
// REE-256's gate check (tools/studies/ree256/): the extract's pseudonymiser (extract.js) and the B1-B4 run (check.js,
// docs/reviews/2026-11-23-one-id-scheme.md §4 part B) on a synthetic extract: made-up players and answers on the real units,
// the sheet's own script on the in-memory sheet of tests/gas.js. Never the real sheet (rule D1), no real name (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..', '..', '..'),
  DIR = __dirname;
const E = require(path.join(DIR, 'extract.js')),
  K = require(path.join(DIR, 'check.js'));
const C = require('../../../core.js');

// ---- the pseudonymiser ----

const reply = values => ({range: 'x', values});
const row = (name, subj = '') => {
  const r = Array(E.LOG.length).fill('');
  r[0] = name;
  r[1] = '2026-11-20 09:00';
  r[17] = subj;
  return r;
};

test('extract.js: every name a pseudonym, one per name whatever its case, the code hash never read, the map apart', () => {
  const X = E.pseudonymise({
    answers: [reply([E.LOG, row('Zed Q', 'fish'), row('zed q', 'fish')]), reply([row('~anon dev9'), row('Yan R', 'seaslug')])],
    progress: reply([
      ['Name', 'Revision', 'Data'],
      ['Yan R', '3', '{"a":', '1}']
    ]),
    rasAF: reply([
      ['Name', 'Updated', 'Learned', 'Seen', 'Total', 'Review first'],
      ['ZED Q', '12/1/2026', '0', '3', '40']
    ]),
    rasHJ: reply([
      ['Data', 'Progress', 'Board'],
      ['@Progress data', '5', '1']
    ]),
    byGenus: reply([['Name', 'Learned', 'Acropora']])
  });
  assert.deepStrictEqual(
    X.answers.slice(1).map(r => r[0]),
    ['P1', 'P1', '~anon P2', 'P3']
  );
  assert.deepStrictEqual(X.map, {P1: 'Zed Q', '~anon P2': '~anon dev9', P3: 'Yan R'});
  assert.deepStrictEqual(X.ras, [E.RAS, ['P1', '12/1/2026', '0', '3', '40', '', '', '@Progress data', '5', '1']]);
  assert.deepStrictEqual(X.progress, [
    ['Name', 'Revision', 'Data'],
    ['P3', '3', '{"a":', '1}']
  ]);
  assert.deepStrictEqual(X.byGenus, ['Name', 'Learned', 'Acropora']);
  assert.ok(X.answers.every(r => r.length === E.LOG.length));
  assert.ok(!/Zed|Yan|dev9/.test(JSON.stringify([X.answers, X.progress, X.ras])), 'no name left in the extract');
  assert.deepStrictEqual(E.summary(X), {rows: 4, subjects: {fish: 2, coral: 1, seaslug: 1}, players: 3, accounts: 1, copies: 1});
  assert.throws(() => E.pseudonymise({answers: [reply([['Who', 'Time']])]}), /header/);
});

test('extract.js and check.js refuse to write or read per-player files inside the repository (rule D2)', () => {
  const a = spawnSync(
    process.execPath,
    [path.join(DIR, 'extract.js'), os.tmpdir(), path.join(ROOT, 'x.json'), path.join(os.tmpdir(), 'm.json')],
    {
      encoding: 'utf8'
    }
  );
  assert.strictEqual(a.status, 2, a.stderr);
  const b = spawnSync(
    process.execPath,
    [path.join(DIR, 'check.js'), path.join(ROOT, 'x.json'), '--switched', 'seaslug', '--before', ROOT],
    {
      encoding: 'utf8'
    }
  );
  assert.strictEqual(b.status, 2, b.stderr);
});

// ---- the check, on a synthetic extract ----

// Made-up players and answers on the real units, in the ids of before the scheme (fixture.js, shared with rewrite.test.js).
const {UNITS, answers, fixture} = require(path.join(DIR, 'fixture.js'));

// The subjects main has switched (6a, 6b), and the one left (the corals, 6c's): read from core.js, so the test follows main.
const SWITCHED = C.idSwitchedList(),
  LEFT = ['coral', 'fish', 'seaslug'].filter(k => !SWITCHED.includes(k));

test('check.js: the sea slugs switched off then on in one checkout: B1 to B4 pass, the others byte for byte (B2)', () => {
  const {result, summary} = K.check({extract: fixture(), switched: 'seaslug', before: ROOT});
  const s = summary.subjects;
  assert.strictEqual(summary.pass, true, JSON.stringify(summary));
  assert.deepStrictEqual(
    ['coral', 'fish', 'seaslug'].map(k => [s[k].check, s[k].rows, s[k].players, s[k].replays.compared, s[k].replays.equal]),
    [
      ['B2', 72, 3, 3, 3],
      ['B2', 72, 3, 3, 3],
      ['B1', 72, 3, 3, 3]
    ]
  );
  assert.strictEqual(s.seaslug.replays.mappedBackEqual, 3, 'the record an app that does not name the subject gets');
  assert.strictEqual(s.seaslug.replays.answers, 72);
  assert.ok(s.seaslug.replays.records >= 4 * 3 && s.seaslug.replays.none === 0, 'the replays were made');
  assert.ok(s.seaslug.stats.photos > 0, 'the pooled statistics were made');
  assert.deepStrictEqual(s.seaslug.board, {listed: 2, equal: true});
  assert.deepStrictEqual(s.seaslug.copies.unknown, {});
  assert.strictEqual(s.seaslug.copies.copies, 2);
  assert.ok(s.seaslug.logUnits.seen > 72 && !Object.keys(s.seaslug.logUnits.unknown).length);
  // the full result holds the pseudonyms; the summary none
  assert.ok(Object.keys(result.subjects.seaslug.diffs).length === 0);
  assert.ok(!/P1|P2|P3/.test(JSON.stringify(summary)), 'the printed summary names no player');
  // a checkout that does not switch the subject asked for: refused (the corals until step 6c)
  LEFT.forEach(k => assert.throws(() => K.check({extract: fixture(), switched: k, before: ROOT}), new RegExp('does not switch ' + k)));
});

test('check.js: the fish switched off then on in one checkout (6b): B1 to B4 pass, the others byte for byte (B2)', t => {
  if (!SWITCHED.includes('fish')) return t.skip('main does not switch the fish');
  const {summary} = K.check({extract: fixture(), switched: 'fish', before: ROOT});
  const s = summary.subjects;
  assert.strictEqual(summary.pass, true, JSON.stringify(summary));
  assert.deepStrictEqual(
    ['coral', 'fish', 'seaslug'].map(k => [s[k].check, s[k].replays.compared, s[k].replays.equal]),
    [
      ['B2', 3, 3],
      ['B1', 3, 3],
      ['B2', 3, 3]
    ]
  );
  assert.strictEqual(s.fish.replays.mappedBackEqual, 3);
  assert.ok(s.fish.replays.records >= 4 * 3);
  assert.deepStrictEqual([s.fish.copies.unknown, s.fish.logUnits.unknown], [{}, {}]);
  assert.deepStrictEqual(s.fish.board, {listed: 2, equal: true});
});

test('check.js: a planted id bug on the switched side stops the switch, naming the units (B1, B3, B4)', () => {
  // the rows of the sea slugs read with their genera as families: a wrong rank in the kept form
  const plant =
    "{ const f = CORE_.idRowKept; CORE_.idRowKept = r => { const o = f(r); if (!Array.isArray(o) || o[17] !== 'seaslug') return o; const x = o.slice(); [2, 3, 11].forEach(j => (x[j] = String(x[j]).split(':genus:').join(':family:'))); return x; }; }";
  const {summary} = K.check({extract: fixture(), switched: 'seaslug', before: ROOT, plant});
  const s = summary.subjects.seaslug;
  assert.strictEqual(summary.pass, false);
  assert.ok(s.replays.equal < s.replays.compared);
  const g = C.idUp(UNITS.seaslug[0].u, 'seaslug');
  assert.ok(s.replayDiffUnits.includes(g + ' (only before)'), s.replayDiffUnits.join(', '));
  assert.ok(Object.keys(s.logUnits.unknown).some(u => /^seaslug:family:/.test(u)));
  assert.deepStrictEqual([summary.subjects.coral.replays.equal, summary.subjects.fish.replays.equal], [3, 3], 'the others untouched');
});

test('check.js: a saved copy with a key no table knows is reported (B4)', () => {
  const {summary} = K.check({extract: fixture({'g:Nopea': {ok: 1, ko: 0}, _sbasics: {ok: 1}}), switched: 'seaslug', before: ROOT});
  assert.deepStrictEqual(summary.subjects.seaslug.copies.unknown, {'g:Nopea': 1}, 'a feat is a known non-unit key');
  assert.strictEqual(summary.pass, false);
});

// Codex, PR #1728: B4 checks every row the log holds, a surprise card's too, which the replay leaves out.
test('check.js: a surprise card’s row is checked by B4 though the replay leaves it out', () => {
  const X = fixture(),
    w = answers('P1', 'seaslug', 1, 3000)[0];
  w[2] = w[3] = 'g:Nopea';
  w[5] = 'wink';
  w[7] = 'wink1';
  X.answers.push(w);
  const {summary} = K.check({extract: X, switched: 'seaslug', before: ROOT});
  assert.deepStrictEqual(summary.subjects.seaslug.logUnits.unknown, {'seaslug:genus:Nopea': 2});
  assert.strictEqual(summary.pass, false);
});

// Codex, PR #1728: a player whose rows one side loses is a difference, not a player left out of the comparison.
test('check.js: a player one side does not replay is a difference (B1, B3)', () => {
  const plant = "{ const f = subjRows_; subjRows_ = sid => f(sid).filter(r => !(sid === 'seaslug' && String(r[0]) === 'P2')); }";
  const {result, summary} = K.check({extract: fixture(), switched: 'seaslug', before: ROOT, plant});
  const s = summary.subjects.seaslug;
  assert.strictEqual(summary.pass, false);
  assert.deepStrictEqual([s.replays.compared, s.replays.equal, s.holdsDiffer], [3, 2, 1]);
  assert.deepStrictEqual(
    result.subjects.seaslug.diffs.map(d => [d.player, d.missing]),
    [['P2', 'after']]
  );
});

// Codex, PR #1728: an extract of the Answers tab alone (extract.js allows it) is checked, its copies counted as none.
test('check.js: an extract without saved copies or accounts runs the replay checks', () => {
  const X = fixture();
  X.ras = X.progress = null;
  const {summary} = K.check({extract: X, switched: 'seaslug', before: ROOT});
  assert.strictEqual(summary.pass, true, JSON.stringify(summary));
  assert.deepStrictEqual(summary.subjects.seaslug.copies, {copies: 0, keys: 0, unknown: {}, differFromReplay: 0});
  assert.strictEqual(summary.subjects.seaslug.replays.equal, 3);
});

// Codex, PR #1728 (second round): the saved copies are read without the RAs tab (only the board needs it), and the
// surprise cards met (the wink map, core.js idCopy) are audited with the other stores.
test('check.js: the saved copies are audited without the RAs tab, their surprise cards met included (B4)', () => {
  const X = fixture({'g:Nopea': {ok: 1, ko: 0}});
  X.ras = null;
  const {summary} = K.check({extract: X, switched: 'seaslug', before: ROOT});
  assert.deepStrictEqual(summary.subjects.seaslug.copies.unknown, {'g:Nopea': 1});
  assert.strictEqual(summary.subjects.seaslug.copies.copies, 2);
  assert.strictEqual(summary.pass, false);
  const Y = fixture();
  const d = JSON.parse(Y.progress[1][2]);
  d['reefid-sync-seaslug-wink'] = JSON.stringify({'g:Nopea': 3, [UNITS.seaslug[1].u]: 2});
  Y.progress[1][2] = JSON.stringify(d);
  const w = K.check({extract: Y, switched: 'seaslug', before: ROOT}).summary;
  assert.deepStrictEqual(w.subjects.seaslug.copies.unknown, {'g:Nopea': 1});
  assert.strictEqual(w.pass, false);
});

// Codex, PR #1728 (second round): a replay neither side could make (a content file missing) is no pass.
test('check.js: a replay not made fails the gate, though both sides agree', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ree256-files-'));
  try {
    ['data.json', 'curation.json', 'fish.json', 'fish-photos.json', 'seaslug.json', 'seaslug-game.json'].forEach(f =>
      fs.copyFileSync(path.join(ROOT, f), path.join(dir, f))
    );
    // no fish-game.json: the fish's variant table cannot be made (Code.gs subjVar_), so neither side replays the fish
    const {summary} = K.check({extract: fixture(), switched: 'seaslug', before: ROOT, files: dir});
    assert.ok(summary.subjects.fish.replays.none > 0, JSON.stringify(summary.subjects.fish.replays));
    assert.strictEqual(summary.pass, false);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('recDiff: the units that differ, each with its fields', () => {
  assert.deepStrictEqual(K.recDiff({a: {ok: 1, ko: 0}, b: {ok: 1}}, {a: {ok: 2, ko: 0}, c: {ok: 1}}), [
    {unit: 'a', fields: ['ok']},
    {unit: 'b', fields: ['only before']},
    {unit: 'c', fields: ['only after']}
  ]);
  assert.deepStrictEqual(K.recDiff({a: {ok: 1}}, {a: {ok: 1}}), []);
});
