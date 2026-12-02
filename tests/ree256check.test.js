require('./slot.js').testGuard();
// REE-256's gate check (tools/studies/ree256/): the extract's pseudonymiser (extract.js) and the B1-B4 run (check.js,
// docs/reviews/2026-11-23-one-id-scheme.md §4 part B) on a synthetic extract: made-up players and answers on the real units,
// the sheet's own script on the in-memory sheet of tests/gas.js. Never the real sheet (rule D1), no real name (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..'),
  DIR = path.join(ROOT, 'tools', 'studies', 'ree256');
const E = require(path.join(DIR, 'extract.js')),
  K = require(path.join(DIR, 'check.js'));
const C = require('../core.js');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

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

// Four units of each subject with photos in its game pool, in the ids its log holds (old form), and their photos.
const UNITS = Object.fromEntries(
  ['coral', 'fish', 'seaslug'].map(sid => {
    const S = C.subjectOf(sid),
      pool = C.unitPool(S, S.pool.files.map(J)),
      want = {coral: /^[A-Z]/, fish: /^f:/, seaslug: /^g:/}[sid];
    const L = Object.entries(pool)
      .filter(([u, cols]) => want.test(u) && cols.length >= 2)
      .slice(0, 4)
      .map(([u, cols]) => ({u, f: cols.map(c => c[0])}));
    assert.strictEqual(L.length, 4, sid + ' has units with photos');
    return [sid, L];
  })
);
const RANK = {coral: 'genus', fish: 'family', seaslug: 'genus'};
const hm = i =>
  `2026-11-${String(10 + Math.floor(i / 600)).padStart(2, '0')} ${String(8 + Math.floor((i % 600) / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`;
// n answers of player who in subject sid, from minute t0: a choice question, every fourth one missed, a duel now and then
// for the corals, an "I don't know" now and then.
function answers(who, sid, n, t0) {
  const U = UNITS[sid];
  return Array.from({length: n}, (_, k) => {
    const i = t0 + k,
      g = U[k % 4],
      h = U[(k + 1) % 4],
      wrong = k % 4 === 3,
      r = Array(E.LOG.length).fill('');
    r[0] = who;
    r[1] = hm(i);
    r[2] = g.u;
    r[3] = k % 11 === 10 ? '' : wrong ? h.u : g.u;
    r[4] = wrong || k % 11 === 10 ? '0' : '1';
    r[5] = sid === 'coral' && k % 7 === 5 ? `quiz-duel|${g.u}|${h.u}` : 'quiz';
    r[6] = g.f[k % g.f.length];
    r[7] = `${who.replace(/\W/g, '')}${sid}${k}`;
    r[8] = '0.7';
    r[9] = '0.5';
    r[10] = k < 4 ? '1' : '0';
    r[11] = U.map(x => x.u).join(' ');
    r[12] = '3.2';
    r[13] = '0';
    r[14] = '480';
    r[17] = sid === 'coral' && k % 2 ? '' : sid;
    r[18] = sid === 'coral' && k % 2 ? '' : RANK[sid];
    r[22] = '{"d":0,"r":1}';
    r[28] = JSON.stringify([
      ['t', g.u, g.f[0]],
      ['c', h.u, 's']
    ]);
    return r;
  });
}
const copyOf = extra => ({
  'reefid-sync-coral-progress': JSON.stringify({
    [UNITS.coral[0].u]: {ok: 2, ko: 1, conf: {[UNITS.coral[1].u]: 1}},
    '~level': {ok: 3, ko: 1, th: 0.2}
  }),
  'reefid-sync-fish-progress': JSON.stringify({[UNITS.fish[0].u]: {ok: 1, ko: 0}, '~level': {ok: 1, ko: 0, th: 0.1}}),
  'reefid-sync-seaslug-progress': JSON.stringify({
    [UNITS.seaslug[0].u]: {ok: 1, ko: 0, off: {[UNITS.seaslug[1].u]: 2}},
    '~level': {ok: 1, ko: 0, th: 0},
    ...extra
  }),
  'reefid-sync-seaslug-intro': JSON.stringify({[UNITS.seaslug[0].u]: [3, 1, 1000, 's', 3]})
});
function fixture(extra = {}) {
  const A = [E.LOG.slice()];
  [
    ['P1', 0],
    ['P2', 1000],
    ['~anon P3', 2000]
  ].forEach(([who, t]) => ['coral', 'fish', 'seaslug'].forEach((sid, j) => A.push(...answers(who, sid, 24, t + j * 100))));
  const ras = [E.RAS.slice(), ...['P1', 'P2'].map(w => [w, '12/1/2026', '0', '2', '40', '', '', '@Progress data', '5', '1'])],
    progress = [['Name', 'Revision', 'Data'], ...['P1', 'P2'].map((w, i) => [w, '1', JSON.stringify(copyOf(i ? {} : extra))])];
  return {answers: A, ras, progress, byGenus: ['Name', 'Learned', ...UNITS.coral.map(x => x.u)]};
}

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
