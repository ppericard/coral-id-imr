require('./slot.js').testGuard();
// The ultimate exam in the shared core (REE-27 step 3; docs/reviews/2026-11-23-fish-species-exams-design.md section 4;
// docs/decisions/2026-12-03-ultimate-exam-core.md): the cap in core.js treeScore (the app, the sheet's board and the
// achievements read one %), its answers' own format (fmtOf |u) and the passed mark (um) and the exam under way (ux) on the
// level record, kept by the merge of two devices, of two accounts and by the replay.
const test = require('node:test'),
  assert = require('node:assert');
const C = require('../core.js');
const {loadCodeGs} = require('./syncpage.js');

const K = C.subjectOf('fish').score,
  L = C.LEVEL;
// A tree that reaches species: two families, three species, every kind of unit (as tests/treescore.test.js).
const T = {
  f: [
    ['f:A', 2, 1],
    ['f:B', 0.5, 3]
  ],
  s: [
    [1, 'g:X', 's:1', ['n:1a', 'n:1b'], 1],
    [1, 'g:X', 's:2', ['n:2'], 1],
    [0.5, 'g:Y', 's:3', ['n:3'], 3]
  ]
};
const ALL = ['f:A', 'f:B', 'g:X', 'g:Y', 's:1', 's:2', 's:3', 'n:1a', 'n:1b', 'n:2', 'n:3'];
const know = (units, lv) => ({...Object.fromEntries(units.map(u => [u, {ok: 9, ko: 0, mx: 1}])), ...(lv ? {[L]: lv} : {})});

test('treeScore: without a passed ultimate exam the % stops at 99, its % before the cap kept (pre)', () => {
  const R = C.treeScore(know(ALL), T, K);
  assert.strictEqual(R.pre, 100, 'everything learned: 100 before the cap');
  assert.strictEqual(R.pct, 99, 'shown: 99 until the ultimate exam is passed');
  assert.ok(Math.abs(R.raw - 1) < 1e-12, 'the score itself is unchanged: ' + R.raw);
  assert.strictEqual(C.treeScore(know(ALL, {ok: 9, ko: 1, th: 1}), T, K).pct, 99, 'a level record without um changes nothing');
  assert.strictEqual(C.treeScore(know(ALL, {ok: 9, ko: 1, ux: {k: 40, ok: 39, ts: 5, at: 900}}), T, K).pct, 99, 'under way: 99');
  // Below the cap nothing moves: every % from 0 to 98 is the one it was.
  const part = C.treeScore(know(['f:A', 'f:B', 'g:X', 'g:Y']), T, K);
  assert.ok(part.pct < 99 && part.pct === part.pre, JSON.stringify([part.pct, part.pre]));
  assert.strictEqual(C.treeScore({}, T, K).pct, 0);
  assert.strictEqual(C.ULT.cap, 99);
});

test('treeScore: once the ultimate exam is passed (um), 100 while the rounded score stays at 99 or more, the score below that', () => {
  const um = {ok: 900, ko: 40, th: 2, um: 1764000000000};
  assert.strictEqual(C.treeScore(know(ALL, um), T, K).pct, 100);
  // A score that slips to 99 (one common name back at half its bar) still shows 100; lower, it follows the score.
  const P99 = know(ALL, um);
  P99['n:3'] = {ok: 5, ko: 1, dp: C.DOM_PRIOR, ds: 0.5};
  const R99 = C.treeScore(P99, T, K);
  assert.strictEqual(R99.pre, 99, 'the score before the cap');
  assert.strictEqual(R99.pct, 100);
  const low = know(['f:A', 'f:B', 'g:X', 'g:Y'], um),
    Rl = C.treeScore(low, T, K);
  assert.strictEqual(Rl.pct, Rl.pre, 'below 99: the score as it is');
  assert.ok(Rl.pct < 99);
  // ultPct, the one rule, for any % and level record.
  assert.strictEqual(C.ultPct(100, {}), 99);
  assert.strictEqual(C.ultPct(99, {[L]: {um: 1}}), 100);
  assert.strictEqual(C.ultPct(98, {[L]: {um: 1}}), 98);
  assert.strictEqual(C.ultPct(42, null), 42);
});

test("the sheet's board ranks by the capped %, as My progress: 99 before the ultimate exam, 100 once passed", () => {
  const s = loadCodeGs(),
    U = {
      f: [['fish:family:Family0', 3, 1]],
      s: [[3, 'fish:genus:Genus0', 'fish:sciname:s0', ['fish:species:s0'], 1]]
    },
    P = {
      'fish:family:Family0': {ok: 9, ko: 0, mx: 1},
      'fish:genus:Genus0': {ok: 9, ko: 0, mx: 1},
      'fish:sciname:s0': {ok: 9, ko: 0, mx: 1},
      'fish:species:s0': {ok: 9, ko: 0, mx: 1},
      [L]: {ok: 220, ko: 30, th: 1}
    },
    data = Q => ({
      'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 3, ko: 0}}),
      'reefid-sync-fish-progress': JSON.stringify(Q)
    }),
    post = (name, Q) =>
      s.post({name, pin: '1234', data: data(Q), summary: {board: 1, boards: {fish: U}}, answers: [], idform: C.idSwitchedList()});
  assert.strictEqual(C.treeScore(P, U, K).pre, 100);
  assert.strictEqual(post('Ana', P).ok, true);
  assert.strictEqual(post('Bea', {...P, [L]: {...P[L], um: 1764000000000}}).ok, true);
  const rows = s.get({board: '1', s: 'fish'}).rows;
  assert.deepStrictEqual(
    rows.map(r => [r[0], r[1]]),
    [
      ['Bea', 100],
      ['Ana', 99]
    ]
  );
});

test('fmtOf: an ultimate exam question (|u) is its own format, typed first as for the mastery exam; analysis.js reads it alike', () => {
  const A = require('../analysis.js');
  for (const [m, n, f] of [
    ['quiz|u', 4, 'ultimate'],
    ['quiz|h|u', 4, 'ultimate'],
    ['quiz|sc|u', 4, 'ultimate'],
    ['quiz|u|k3', 4, 'ultimate'],
    ['quiz|u', 2, 'ultimate'],
    ['quiz|u|t', 0, 'typed'],
    ['quiz|u|x', 4, 'ultimate'],
    // never read from another suffix that starts with u, nor from a unit's id
    ['quiz|un', 4, 'k4'],
    ['quiz-duel|u:a|u:b', 2, 'duel'],
    ['quiz|x', 4, 'exam']
  ]) {
    assert.strictEqual(C.fmtOf(m, n), f, m + ' ' + n);
    assert.strictEqual(A.fmtOf(m, n), f, 'analysis.js ' + m + ' ' + n);
  }
  assert.ok(
    A.FORMATS.some(([k]) => k === 'ultimate') && A.FMT_PLAIN.ultimate,
    'the Formats report has an Ultimate exam row and its plain words'
  );
});

test("the sheet's format fit gives the ultimate exam its own offset, its answers out of the 4-choice one", () => {
  // Rows as readAnswers gives them: [id, t, shown, answered, ok, mode, photos, _, e, _, choices]; one trusted player.
  const row = (i, mode, ok) => ['p1', i, 'A', ok ? 'A' : 'B', ok ? 1 : 0, mode, 'A-1', 0.6, null, null, 'A B C D'],
    rows = [];
  for (let i = 0; i < 60; i++) rows.push(row(i, 'quiz', i % 3 !== 0));
  for (let i = 60; i < 90; i++) rows.push(row(i, 'quiz|u', i % 5 !== 0));
  const out = C.fmtOffsetsOf(rows);
  assert.ok(out.ultimate && out.ultimate[1] === 30, JSON.stringify(out));
  assert.strictEqual(out.k4[1], 60, 'the 4-choice offset reads only its own answers');
  assert.deepStrictEqual(C.fmtPoint('quiz|u', 0.6, 'A B C D', 1), ['ultimate', 0.6, 0.25, 1]);
});

test('mergeProgress (two devices): the level keeps the larger um and the later ux', () => {
  const b = {[L]: {ok: 10, ko: 1, th: 1}},
    p = {[L]: {ok: 12, ko: 1, th: 1.1, um: 2000, ux: {k: 150, ok: 145, ts: 1900, at: 500}}},
    r = {[L]: {ok: 11, ko: 1, th: 1, ux: {k: 3, ok: 3, ts: 1500, at: 420}}};
  // This device passed (um) and the other holds an earlier session: um kept, the later ux kept.
  let M = C.mergeProgress(b, p, r)[L];
  assert.strictEqual(M.um, 2000);
  assert.deepStrictEqual(M.ux, {k: 150, ok: 145, ts: 1900, at: 500});
  // Pulled from the device that passed, this one not moved since: both kept.
  M = C.mergeProgress(b, {[L]: {...b[L]}}, p)[L];
  assert.strictEqual(M.um, 2000);
  assert.strictEqual(M.ux.ts, 1900);
  // This device answered since (its model wins) but never passed: the other's um is never lost, the later ux wins.
  M = C.mergeProgress(b, {[L]: {ok: 13, ko: 1, th: 1.2, ux: {k: 5, ok: 5, ts: 2100, at: 520}}}, p)[L];
  assert.strictEqual(M.um, 2000);
  assert.strictEqual(M.ux.ts, 2100);
  // Both passed: the larger.
  assert.strictEqual(C.mergeProgress(b, {[L]: {ok: 12, ko: 1, um: 2500}}, {[L]: {ok: 11, ko: 1, um: 2000}})[L].um, 2500);
  // Neither: none.
  M = C.mergeProgress(b, {[L]: {ok: 12, ko: 1}}, {[L]: {ok: 11, ko: 1}})[L];
  assert.ok(!('um' in M) && !('ux' in M), JSON.stringify(M));
});

test('mergeUsers (two accounts): the level keeps the larger um and the later ux, whichever account answered more', () => {
  const key = 'reefid-sync-fish-progress',
    A = {[key]: JSON.stringify({[L]: {ok: 900, ko: 40, th: 2, um: 3000, ux: {k: 150, ok: 146, ts: 2900, at: 900}}})},
    B = {[key]: JSON.stringify({[L]: {ok: 1200, ko: 60, th: 2.1, ux: {k: 2, ok: 2, ts: 1000, at: 1200}}})},
    M = JSON.parse(C.mergeUsers(A, B)[key])[L];
  assert.strictEqual(M.um, 3000);
  assert.strictEqual(M.ux.ts, 2900);
  const N = JSON.parse(C.mergeUsers(B, B)[key])[L];
  assert.ok(!('um' in N), 'none on either: none');
});

test("the replay keeps the level's um and ux (the device's, not the log's)", () => {
  const rep = {P: {[L]: {ok: 20, ko: 2, th: 1.4}}},
    saved = {[L]: {ok: 20, ko: 2, th: 1.3, um: 4000, ux: {k: 150, ok: 147, ts: 3900, at: 22}}},
    M = C.replayedOf(rep, saved)[L];
  assert.strictEqual(M.um, 4000);
  assert.deepStrictEqual(M.ux, saved[L].ux);
  assert.strictEqual(M.th, 1.4, "the ability the log's");
});
