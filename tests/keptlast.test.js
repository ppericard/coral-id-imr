'use strict';
require('./slot.js').testGuard();
// The corals' first-answer check without the scan of the whole log (REE-265 round 2, step 1;
// docs/reviews/2026-12-04-incremental-state-round-2.md 4.2 and 4.6 (6)). quiz.js answer asks, at each answer signed out of
// a subject with an anonymous base (SUBJECTS anonBase: the corals), whether the device's log LOG0 still holds an answer of
// that subject, to remember the progress before its first one (ANONB). Today's question filtered the whole capped log:
// !subjEntries(keptGet(LOG0, []), id).length. sync.js keptLast keeps, per subject, the position of its newest entry that
// subjEntries keeps (no surprise card), moved by each push (keptPush) and found again from the newest entry when another
// writer changed the list. Here both questions are asked before every answer of long random streams of every subject,
// surprise cards included, at the real cap (2,000), cut by the other writers of LOG0 (a sign-in's removal, a restore's
// store.set, another tab, a full storage, a reload), and they agree every time; the cross-subject eviction case (the
// last coral answer pushed out of the cap by 2,000 answers of other subjects and surprise cards) is played by name.
const test = require('node:test'),
  assert = require('node:assert');
const C = require('../core.js'),
  {keptPage, memStorage, read} = require('./kept.js');

const rng = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (r, L) => L[Math.floor(r() * L.length)];
const LOG = 'reefid-log0',
  CAP = 2000, // quiz.js logAnswer
  SUBJ = ['coral', 'fish', 'seaslug'];
// An entry as quiz.js logAnswer writes it: its subject (s; none: the corals', core.js ansSubject), a surprise card's mode.
const entry = (s, i, wink = false) => ({id: 'a' + i, s, g: 'G' + (i % 7), ok: i % 3 ? 1 : 0, m: wink ? C.WINK_MODE : 'quiz'});
// Today's question and the new one.
const today = (pg, id) => !C.subjEntries(pg.keptGet(LOG, []), id).length;
const kept = (pg, id) => pg.keptLast(LOG, id) < 0;

// Small caps make every case frequent (a subject's last answer leaving the cap, a run of another subject longer than
// the cap); the real cap is played too, and by name in the next test.
const RUNS = [
  ...[false, true].flatMap(check =>
    [false, true].flatMap(tasks => [7, 60].flatMap(cap => [1, 2, 3].map(seed => ({check, tasks, cap, seed, steps: 1500}))))
  ),
  {check: false, tasks: true, cap: CAP, seed: 1, steps: 3000},
  {check: false, tasks: false, cap: CAP, seed: 2, steps: 3000}
];
test('random streams of every subject: the kept check equals today’s filter before every answer', () => {
  let asked = 0,
    flips = 0;
  for (const {check, tasks, cap, seed, steps} of RUNS) {
    const r = rng(seed * 104729 + (check ? 1 : 0) + (tasks ? 2 : 0) + cap * 8),
      ls = memStorage(),
      w = cap === CAP ? 0.1 : 1, // the other writers: rarer at the real cap, so the log fills it
      at = `check ${check}, tasks ${tasks}, cap ${cap}, seed ${seed}`;
    let pg = keptPage({check, tasks, ls}),
      n = 0,
      // A run of one subject's answers at a time (a player plays a subject, then another), surprise cards among them.
      s = pick(r, SUBJ);
    const prev = {};
    for (let step = 0; step < steps; step++) {
      if (tasks && r() < 0.3) pg.endTask();
      const x = r() / w;
      if (x < 0.002)
        pg.store.drop(LOG); // a sign-in hands the log over (sync.js signIn), a sign-out removes it
      else if (x < 0.004) {
        // a restore or another writer sets a list as it is: the positions found again from it
        const L = pg.store.get(LOG, []);
        pg.store.set(LOG, Array.isArray(L) ? L.slice(Math.floor(r() * L.length)) : []);
      } else if (x < 0.006) {
        // another tab of the app appends its own answer (the storage area is shared), seen at the next task
        if (tasks) pg.endTask();
        const L = pg.store.get(LOG, []);
        ls.raw.set(LOG, JSON.stringify([...(Array.isArray(L) ? L : []), entry(pick(r, SUBJ), 'o' + n++)].slice(-cap)));
      } else if (x < 0.007)
        pg = keptPage({check, tasks, ls}); // a reload: nothing kept
      else if (x < 0.009) ls.full = !ls.full; // a full storage: the push writes nothing, the positions stay the text's
      if (r() < (cap === CAP ? 0.001 : 0.03)) s = pick(r, SUBJ);
      // Before the answer, the check quiz.js answer makes (for the subject played; here for every subject).
      for (const id of SUBJ) {
        const want = today(pg, id);
        assert.strictEqual(kept(pg, id), want, `${at}, step ${step}: ${id}`);
        if (prev[id] !== undefined && prev[id] !== want) flips++;
        prev[id] = want;
        asked++;
      }
      const sub = r() < 0.05 ? '' : s; // an entry without a subject is the corals'
      pg.keptPush(LOG, entry(sub, n++, r() < 0.03), cap);
    }
    ls.full = false;
  }
  assert.strictEqual(
    asked,
    RUNS.reduce((t, x) => t + x.steps * SUBJ.length, 0)
  );
  assert.ok(flips > 500, `the answer changed ${flips} times (a subject's first answer, its last leaving the cap)`);
});

test('the cross-subject eviction case: a coral answer pushed out of the cap by other subjects and surprise cards', () => {
  // (KEPT_CHECK, which parses the whole log again at every read and push, is on in the first test and every smoke)
  for (const tasks of [false, true]) {
    const pg = keptPage({tasks}),
      both = (id, where) => {
        const want = today(pg, id);
        assert.strictEqual(kept(pg, id), want, `tasks ${tasks}: ${where}`);
        return want;
      };
    let n = 0;
    // A signed-out player's first coral answer: none before it (ANONB remembered), one after.
    assert.strictEqual(both('coral', 'empty log'), true);
    pg.keptPush(LOG, entry('coral', n++), CAP);
    assert.strictEqual(both('coral', 'after the coral answer'), false);
    // Then C answers of other subjects, and surprise cards (a coral one too: never counted), push it out.
    for (let i = 0; i < CAP; i++) {
      if (tasks && i % 97 === 0) pg.endTask();
      // (asked at every answer here; today's filter, which reads the whole log, only now and then and at the edge)
      if (i % 50 === 0 || i >= CAP - 3) assert.strictEqual(both('coral', `${i} answers later`), false, 'still in the cap');
      else assert.strictEqual(kept(pg, 'coral'), false, `${i} answers later: still in the cap`);
      const wink = i % 10 === 0;
      pg.keptPush(LOG, entry(wink && i % 20 === 0 ? 'coral' : i % 2 ? 'fish' : 'seaslug', n++, wink), CAP);
    }
    assert.strictEqual(pg.keptGet(LOG, []).length, CAP);
    assert.ok(!pg.keptGet(LOG, []).some(a => a.id === 'a0'), 'the coral answer left the cap');
    // The next coral answer refreshes ANONB, as today's filter does.
    assert.strictEqual(both('coral', 'its last coral answer gone'), true);
    pg.keptPush(LOG, entry('coral', n++), CAP);
    assert.strictEqual(both('coral', 'after the next coral answer'), false);
    // One answer short of the cap: the coral answer stays (the fact ends exactly when today's filter's does).
    for (let i = 0; i < CAP - 1; i++) pg.keptPush(LOG, entry('fish', n++), CAP);
    assert.strictEqual(both('coral', 'C - 1 answers later'), false);
    pg.keptPush(LOG, entry('fish', n++), CAP);
    assert.strictEqual(both('coral', 'C answers later'), true);
  }
});

test('the check is O(1) an answer: no entry of the log is read again once its subject’s position is kept', () => {
  let calls = 0;
  const count = a => (calls++, C.ansSubject(a)),
    ls = memStorage(),
    L = Array.from({length: CAP}, (_, i) => entry(i < 10 ? 'coral' : 'fish', i));
  ls.raw.set(LOG, JSON.stringify(L));
  // A page that loads a full log whose last coral answer is the oldest but nine: the first ask finds it from the newest.
  const pg = keptPage({ls, tasks: true, extra: {ansSubject: count}});
  assert.strictEqual(pg.keptLast(LOG, 'coral'), 9);
  assert.strictEqual(calls, CAP - 9, 'the first ask: from the newest entry to the first that counts');
  let n = CAP;
  for (let i = 0; i < 20; i++) {
    calls = 0;
    pg.keptLast(LOG, 'coral');
    pg.keptPush(LOG, entry(i % 2 ? 'coral' : 'fish', n++), CAP);
    pg.keptLast(LOG, 'coral');
    if (i % 5 === 0) pg.endTask();
    assert.ok(calls <= 2, `answer ${i}: ${calls} entries read (the pushed one), not the log`);
  }
});

test('KEPT_CHECK: a kept position that disagrees with today’s filter throws', () => {
  const pg = keptPage({check: true});
  pg.store.set(LOG, [entry('coral', 0), entry('fish', 1)]);
  assert.strictEqual(pg.keptLast(LOG, 'coral'), 0);
  pg.KEPT.get(LOG).last.set('coral', 1); // forced: a position that went wrong
  assert.throws(() => pg.keptLast(LOG, 'coral'), /kept storage read: reefid-log0 newest coral differs/);
  pg.KEPT.get(LOG).last.set('coral', -1);
  assert.throws(() => pg.keptLast(LOG, 'coral'), /newest coral differs/);
  // Not a list, or nothing stored: none, as subjEntries of the default.
  pg.store.set(LOG, {not: 'a list'});
  assert.strictEqual(pg.keptLast(LOG, 'coral'), -1);
  pg.store.drop(LOG);
  assert.strictEqual(pg.keptLast(LOG, 'coral'), -1);
});

test('quiz.js answer asks the kept position, and logAnswer appends LOG0 through keptPush (which moves it)', () => {
  const quiz = read('quiz.js');
  assert.ok(quiz.includes('if (SUBJ.anonBase && !SYNC && SYNC_URL && keptLast(LOG0, SUBJ.id) < 0) store.set(ANONB, P);'));
  assert.ok(!/subjEntries\(keptGet\(LOG0/.test(quiz), 'no filter of the whole log at an answer');
  assert.match(quiz, /\n {2}else if \(SYNC_URL\) anonLog\(ans\);\n/);
  assert.match(read('sync.js'), /\nfunction anonLog\(ans\) \{\n {2}const kept = keptPush\(LOG0, ans, 2000\) !== false,/);
});
