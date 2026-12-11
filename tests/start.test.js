require('./slot.js').testGuard();
// The first-launch question (core.js CHOICE, MEMBER, playerStart's prior; model.js startSet, startMerge; docs/LEARNING.md
// "The first-launch question"): the core rules, then model.js's own code run in Node on stubs (as tests/intro.test.js).
const test = require('node:test');
const cut = require('./block.js'); // the block of a browser file a test runs, its markers checked
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const {CHOICE, MEMBER, START, LEVEL, playerStart, startVars} = C;
// The answer one band below c (the former fallback card's silent ease took it: records of it are still read).
const below = c => (CHOICE.opts[CHOICE.opts.findIndex(o => o[0] === c) - 1] || [])[0];

let CLOCK = 1.8e12;
function model({P = {}, slate = ['A', 'B', 'C', 'D', 'E', 'F'], basics = false} = {}) {
  const src = fs.readFileSync(path.join(__dirname, '..', 'model.js'), 'utf8'),
    block = cut(src, '// First meeting with a genus (Pierre', '// Comeback after a break (Pierre');
  const saved = {},
    ctx = {
      ...require('./subj.stub.js')(), // the corals as the current subject
      P,
      LEVEL,
      CB: {},
      COMEBACK: {KEY: 'reefid-comeback'},
      n: 0,
      Date: {now: () => ++CLOCK},
      slateGenera: () => slate,
      syncSoon: () => {},
      basicsDue: () => !basics && ctx.SUBJ.pages.includes('basics'), // app.js: the subject's basics module not done yet
      document: {querySelectorAll: () => []},
      ...C,
      ...require('./subj.stub.js')(),
      store: {get: (k, d) => (k in saved ? JSON.parse(saved[k]) : d), set: (k, v) => (saved[k] = JSON.stringify(v))}
    };
  ctx.answersSoFar = () => ctx.n;
  ctx.cbSave = () => {}; // the answer clock's record (model.js tally) kept in CB only
  ctx.drops = 0;
  ctx.dropPlans = () => ctx.drops++;
  vm.createContext(ctx);
  vm.runInContext(
    block +
      require('./clock.js')() +
      '\nthis.M = {INTRO, introAdd, introReset, holdStep, setHold: h => (HOLDS = h), startOf, startV, startSet, startMerge, startResume: typeof startResume === "function" ? startResume : () => {}};',
    ctx
  );
  const M = ctx.M;
  M.ctx = ctx;
  M.saved = saved;
  return M;
}

test('the question: three answers, in order, each with its variables; "new" is the default player of before', () => {
  assert.deepStrictEqual(
    CHOICE.opts.map(o => o[0]),
    ['new', 'imr', 'know']
  );
  // One variable only, p (the basics module is offered to every new player, not by the answer).
  CHOICE.opts.forEach(o => assert.deepStrictEqual(Object.keys(o[1]), ['p'], o[0]));
  // The IMR question's two answers are the record's existing ones (no new field: old records read alike).
  assert.deepStrictEqual([MEMBER.yes, MEMBER.no, MEMBER.via], ['imr', 'new', 'member']);
  assert.ok(CHOICE.opts.some(o => o[0] === MEMBER.yes) && CHOICE.opts.some(o => o[0] === MEMBER.no));
  assert.strictEqual(C.startCheck, undefined, 'no fallback check any more');
  assert.strictEqual(C.startInfer, undefined, 'no inferred answer any more');
  CHOICE.opts.forEach(o => assert.ok(typeof o[1].p === 'number', o[0]));
  assert.deepStrictEqual(startVars(), startVars('new'), 'no answer: the default player');
  assert.strictEqual(startVars('new').p, 0, 'new: the level of before');
  assert.ok(startVars('new').p < startVars('imr').p && startVars('imr').p < startVars('know').p);
});

test('playerStart: the answers are shrunk towards the level said, not towards 0; p 0 is the rule of before', () => {
  const P = {[LEVEL]: {ok: 8, ko: 2, th: 0.6}};
  // The rule before: W x th x m / (m + N).
  assert.strictEqual(playerStart(P, 'X'), Math.round(START.W * 0.6 * (10 / 20) * 100) / 100);
  assert.strictEqual(playerStart(P, 'X', 0), playerStart(P, 'X'));
  assert.strictEqual(playerStart({}, 'X', 1), START.W, 'no answers: W x p');
  assert.strictEqual(playerStart(P, 'X', 1), Math.round(((START.W * (10 * 0.6 + START.N * 1)) / 20) * 100) / 100);
  // The prior fades as the answers build up.
  const many = {[LEVEL]: {ok: 400, ko: 100, th: 0.2}};
  assert.ok(Math.abs(playerStart(many, 'X', startVars('know').p) - playerStart(many, 'X')) < 0.03);
  assert.strictEqual(playerStart({}, 'X', 9), START.HI, 'clamped');
});

test('stored and its variables set: the answer, when, how', () => {
  const slate = Array.from({length: 12}, (_, i) => 'G' + i),
    M = model({slate});
  assert.strictEqual(M.startOf(), null);
  assert.deepStrictEqual(M.startV(), startVars('new'));
  M.startSet('bogus', 'tour');
  assert.strictEqual(M.startOf(), null, 'an unknown answer is not stored');
  M.startSet('know', 'tour');
  const o = M.startOf();
  assert.strictEqual(o.c, 'know');
  assert.strictEqual(o.via, 'tour');
  assert.strictEqual(o.at, 0);
  assert.deepStrictEqual(
    o.h.map(x => x[0]),
    ['know']
  );
  assert.ok(M.ctx.drops > 0, 'the questions planned with the old level are dropped');
  assert.deepStrictEqual(M.startV(), startVars('know'));
  // No offer to open all genera: nothing offers it, whatever the answer and the level.
  M.introAdd(slate.slice(0, 10), true, 's');
  M.ctx.P[LEVEL] = {ok: 15, ko: 4, th: 1};
  M.ctx.n = 60;
  assert.strictEqual(vm.runInContext('typeof introAdd + typeof introOffer', M.ctx), 'functionundefined');
  assert.deepStrictEqual(Object.keys(M.INTRO.OFFER), ['KEY'], 'the record of Open all only');
  M.startSet('new', 'fallback');
  assert.deepStrictEqual(
    M.startOf().h.map(x => [x[0], x[3]]),
    [
      ['know', 'tour'],
      ['new', 'fallback']
    ]
  );
});

// An ease in a record of the former fallback card (a record is read as it was) survives a merge with the other device's same
// answer; the questions planned ahead are dropped when the start variables in force change.
test('synced: the ease of a former record is merged by its own time, and a change of the variables in force drops the plans', () => {
  const A = model(),
    B = model();
  A.startSet('know', 'tour');
  const rec = A.startOf();
  // Coral basics had been taken on B: an ease event in its history, one band down.
  B.ctx.store.set(C.startKey('coral'), C.startNorm({...rec, h: [...rec.h, [below('know'), 40, rec.t + 5, 'ease', 'know', rec.t]]}));
  const drops = A.ctx.drops;
  A.startMerge(JSON.stringify(B.startOf()));
  assert.deepStrictEqual(A.startOf().ease, B.startOf().ease, "B's ease kept");
  assert.deepStrictEqual(A.startV(), startVars('imr'));
  assert.ok(A.ctx.drops > drops, 'the plans dropped: the variables in force changed');
  // No change in force: no drop.
  const d2 = A.ctx.drops;
  A.startMerge(JSON.stringify(A.startOf()));
  assert.strictEqual(A.ctx.drops, d2);
});

// A progress reset keeps the first-launch answer: it is about the player, not the progress.
test('a progress reset keeps the answer, and the fields of a former record as they are', () => {
  const M = model();
  M.startSet('know', 'tour');
  const o = M.startOf();
  M.introReset();
  assert.deepStrictEqual(M.startOf(), o, 'nothing rewritten');
  M.startSet(MEMBER.yes, MEMBER.via);
  assert.strictEqual(M.startOf().c, 'imr');
  assert.strictEqual(M.startOf().via, 'member');
  assert.deepStrictEqual(M.startV(), startVars('imr'), 'a yes keeps the imr answer prior');
  M.startSet(MEMBER.no, MEMBER.via);
  assert.strictEqual(M.startOf().c, 'new');
  assert.deepStrictEqual(M.startV(), startVars('new'), 'a no is the default player');
  assert.strictEqual(
    M.startOf().h.some(x => x[0] === 'imr' && x[3] === 'member'),
    true,
    'the yes stays in the history: imrSaid reads it'
  );
  assert.strictEqual(M.startOf().w, undefined, 'no fallback window is written any more');
});

// An existing player who answers the welcome question on a new device before signing in: the
// newer local answer wins, but the account's earlier answers stay in the history, so the replay (core.js startPriorAt)
// keeps their priors for the answers played under them.
test('synced: both histories of answers are merged, oldest first, whichever answer wins', () => {
  const T1 = Date.now() - 100000,
    acct = {c: 'imr', t: T1, at: 0, via: 'tour', w: [], fb: {}, h: [['imr', 0, T1, 'tour']]},
    B = model();
  B.startSet('know', 'tour'); // the new device, later
  const T2 = B.startOf().t;
  B.startMerge(JSON.stringify(acct));
  const o = B.startOf();
  assert.strictEqual(o.c, 'know', 'the latest answer wins');
  assert.deepStrictEqual(
    o.h.map(x => [x[0], x[2]]),
    [
      ['imr', T1],
      ['know', T2]
    ]
  );
  assert.strictEqual(C.startPriorAt(o, T1 + 1), startVars('imr').p, 'the answers between the two keep the IMR prior');
  assert.strictEqual(C.startPriorAt(o, T2), startVars('know').p);
  // The other way (the account's device gets the new answer): the same history, no duplicate on a second merge.
  const A = model();
  A.ctx.store.set(C.startKey('coral'), acct);
  A.startMerge(JSON.stringify(o));
  A.startMerge(JSON.stringify(o));
  assert.deepStrictEqual(A.startOf().h, o.h);
  // A record of an older app, without h: its own answer counts.
  const D = model();
  D.startSet('know', 'tour');
  D.startMerge(JSON.stringify({c: 'imr', t: T1, at: 3, via: 'card'}));
  assert.deepStrictEqual(
    D.startOf().h.map(x => x[0]),
    ['imr', 'know']
  );
});

// An ease taken under an earlier answer stays in force for the answers played under it when a
// newer answer from another device wins (an event in the history, core.js startEvents), and never applies to that newer
// answer.
test("synced: an earlier answer's ease keeps its prior when a newer answer wins", () => {
  // Both record forms: the ease as a field of the record (an older record), and as an event in the history.
  const old = {c: 'know', t: 100, at: 0, via: 'tour', w: [], fb: {}, h: [['know', 0, 100, 'tour']], ease: ['imr', 40, 200]},
    now = C.startNorm({
      ...old,
      h: [
        ['know', 0, 100, 'tour'],
        ['imr', 40, 200, 'ease', 'know']
      ]
    });
  delete now.ease;
  for (const acct of [old, now]) {
    const B = model();
    B.startSet('new', 'tour'); // a new device, later, before signing in
    const T3 = B.startOf().t;
    B.startMerge(JSON.stringify(acct));
    const o = B.startOf();
    assert.strictEqual(o.c, 'new');
    assert.strictEqual(o.ease, undefined, 'the ease of "know" never applies to "new"');
    assert.strictEqual(C.startPriorAt(o, 150), startVars('know').p);
    assert.strictEqual(C.startPriorAt(o, 250), startVars('imr').p, 'between the ease and the newer answer: the eased prior');
    assert.strictEqual(C.startPriorAt(o, T3), startVars('new').p);
  }
});

// The event list merges the same whichever way round: two devices' histories from a common start,
// each adding answers and eases at random times; union(A, B) and union(B, A) hold the same events, the same current
// answer and ease, and give the same prior at every time.
test('synced: merging A into B and B into A gives the same history and the same priors (property)', () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647),
    pick = a => a[Math.floor(rnd() * a.length)],
    opts = CHOICE.opts.map(o => o[0]);
  for (let run = 0; run < 200; run++) {
    const base = [[pick(opts), 0, 1000, 'tour']],
      dev = () => {
        let h = [...base],
          t = 1000;
        for (let k = Math.floor(rnd() * 4); k > 0; k--) {
          t += 1 + Math.floor(rnd() * 50);
          const cur = C.startStateAt(C.startEventsOf({h}), Infinity).ch[0],
            down = below(cur);
          h = [...h, rnd() < 0.5 && down ? [down, k, t, 'ease', cur] : [pick(opts), k, t, pick(['card', 'fallback'])]];
        }
        return C.startNorm({h, w: [], fb: {}});
      },
      A = dev(),
      B = dev(),
      AB = C.startUnion(A, B),
      BA = C.startUnion(B, A);
    assert.deepStrictEqual(AB.h, BA.h, `run ${run}: the same events`);
    assert.deepStrictEqual([AB.c, AB.t, AB.ease], [BA.c, BA.t, BA.ease], `run ${run}: the same answer and ease`);
    assert.deepStrictEqual(C.startUnion(AB, A).h, AB.h, `run ${run}: merging again adds nothing`);
    for (let t = 999; t <= 1250; t++) assert.strictEqual(C.startPriorAt(AB, t), C.startPriorAt(BA, t), `run ${run}: prior at ${t}`);
  }
});

// The history keeps every event (no cap at 10): the replay needs the earliest answers' prior.
test('the history keeps every event: the earliest answers keep their prior', () => {
  const h = Array.from({length: 11}, (_, i) => ['know', i, 100 * (i + 1), i ? 'card' : 'tour']),
    o = C.startNorm({h, w: [], fb: {}});
  assert.strictEqual(o.h.length, 11);
  assert.strictEqual(C.startPriorAt(o, 150), startVars('know').p, 'between the 1st and the 2nd event');
  assert.strictEqual(C.startPriorAt(C.startUnion(o, {h: [['imr', 0, 50, 'tour']], w: [], fb: {}}), 150), startVars('know').p);
  assert.ok(C.START_CAP >= 200, 'only a safety bound');
});

// The union is lossless: three devices each build their own history (answers, often the same answer
// given independently on several devices, and eases bound to the device's answer in force); merged in any order, the
// prior at every time is the one computed straight from the definition over all events, nothing is dropped, and the
// union is commutative and associative.
test('synced: the union of histories is lossless, commutative and associative (property)', () => {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647),
    opts = CHOICE.opts.map(o => o[0]),
    pick = a => a[Math.floor(rnd() * a.length)],
    // The prior at t from the definition: the last answer at or before t, or the band below it while the latest event
    // after it is an ease bound to that very answer event (same answer and time; a choice before an ease at one time).
    ref = (ev, t) => {
      let c = null,
        e = null;
      ev.filter(x => x[2] <= t)
        .sort((a, b) => a[2] - b[2] || (a[3] === 'ease') - (b[3] === 'ease'))
        .forEach(x => (x[3] === 'ease' ? c && x[4] === c[0] && x[5] === c[2] && (e = x[0]) : ((c = x), (e = null))));
      return e ? startVars(e).p : c ? startVars(c[0]).p : 0;
    };
  for (let run = 0; run < 100; run++) {
    const devs = [0, 1, 2].map(d => {
      const h = [];
      let t = 1000 + d,
        cur = null;
      for (let k = 0; k < 6 + Math.floor(rnd() * 20); k++) {
        t += 3 * (1 + Math.floor(rnd() * 20)); // distinct times across devices (offset d): one order whatever the merge
        const down = cur && below(cur[0]);
        if (cur && down && rnd() < 0.3) h.push([down, k, t, 'ease', cur[0], cur[2]]);
        else h.push((cur = [rnd() < 0.5 ? 'know' : pick(opts), k, t, pick(['tour', 'card', 'fallback'])]));
      }
      return h;
    });
    const all = devs.flat(),
      R = devs.map(h => C.startNorm({h, w: [], fb: {}})),
      U = C.startUnion(C.startUnion(R[0], R[1]), R[2]),
      V = C.startUnion(R[2], C.startUnion(R[1], R[0])),
      W = C.startUnion(R[0], C.startUnion(R[1], R[2]));
    assert.deepStrictEqual(U.h, V.h, `run ${run}: commutative`);
    assert.deepStrictEqual(U.h, W.h, `run ${run}: associative`);
    assert.strictEqual(U.h.length, all.length, `run ${run}: nothing dropped`);
    const end = Math.max(...all.map(x => x[2]));
    for (let q = 990; q <= end + 5; q++) assert.strictEqual(C.startPriorAt(U, q), ref(all, q), `run ${run}: prior at ${q}`);
  }
});

// An ease applies only to the choice event it eased, not to an independent choice of the same
// answer from another device (know@100 eased at 300, merged with know@200: "know" again from 200 on).
test('synced: an ease applies only to the choice event it eased', () => {
  const A = C.startNorm({
      h: [
        ['know', 0, 100, 'tour'],
        ['imr', 5, 300, 'ease', 'know', 100]
      ],
      w: [],
      fb: {}
    }),
    B = C.startNorm({h: [['know', 0, 200, 'card']], w: [], fb: {}});
  for (const U of [C.startUnion(A, B), C.startUnion(B, A)]) {
    assert.strictEqual(C.startPriorAt(U, 150), startVars('know').p);
    assert.strictEqual(C.startPriorAt(U, 350), startVars('know').p, 'the ease of know@100 does not ease know@200');
    assert.strictEqual(U.ease, undefined);
  }
  // An ease written before the binding: bound to the latest choice of its answer at or before it, in its own record.
  const old = C.startNorm({
    h: [
      ['know', 0, 100, 'tour'],
      ['imr', 5, 300, 'ease', 'know']
    ],
    w: [],
    fb: {}
  });
  assert.strictEqual(old.h[1][5], 100);
  assert.strictEqual(C.startPriorAt(C.startUnion(old, B), 350), startVars('know').p);
  assert.strictEqual(C.startPriorAt(old, 350), startVars('imr').p, 'alone, it still eases its own answer');
});

test('synced: the latest answer wins, the cards shown on either device count; a progress reset keeps the answer', () => {
  const A = model(),
    B = model();
  A.startSet('imr', 'tour');
  B.startSet('know', 'card'); // later
  B.ctx.store.set(C.startKey('coral'), {...B.startOf(), fb: {'know-hi': [3, 1]}}); // a card of the former question
  A.startMerge(JSON.stringify(B.startOf()));
  assert.strictEqual(A.startOf().c, 'know', 'the later answer');
  A.ctx.store.set(C.startKey('coral'), {...A.startOf(), fb: {...A.startOf().fb, 'know-lo': [5, 2]}});
  B.startMerge(JSON.stringify(A.startOf()));
  assert.deepStrictEqual(Object.keys(B.startOf().fb).sort(), ['know-hi', 'know-lo'], 'both cards counted');
  const old = {...A.startOf(), c: 'new', t: 1, fb: {}};
  A.startMerge(JSON.stringify(old));
  assert.strictEqual(A.startOf().c, 'know', 'an older answer never wins');
  A.startMerge('{bad json');
  A.startMerge(JSON.stringify({c: 'bogus', t: 9e15}));
  assert.strictEqual(A.startOf().c, 'know', 'broken records are ignored');
  // Reset: the answer stays, the cards shown stay shown.
  A.introReset();
  const r = A.startOf();
  assert.strictEqual(r.c, 'know');
  assert.ok(r.fb['know-lo'] && r.fb['know-hi'], 'the cards shown stay shown');
});

// On a shared device, signing out leaves the next player nothing of the last one's,
// Coral basics included (its completion would hide the next beginner's offers and block their achievement).
test('sign-out clears the first-launch answer and Coral basics with the progress', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'sync.js'), 'utf8'),
    // sync.js signOutClear (Sign out and deleting one's own account clear the device the same way)
    i = src.indexOf('function signOutClear('),
    list = src.slice(i, src.indexOf('].forEach', i));
  assert.ok(i > 0, 'signOutClear found');
  assert.match(src, /const signOff = \(\) => \{\s*signOutClear\(\);/, 'Sign out clears through it');
  // Every subject's record (reefid-sync-<subject>-start, core.js startKey) goes with that subject's other keys.
  assert.match(list, /\[[^\]]*'start'[^\]]*\]\.map\(k => subjKey\(S\.id, k\)\)/);
  // Every subject's basics module record (subjDev 'basics': Coral basics', Fish basics', Sea slug basics') goes too: one
  // device, several players.
  assert.match(list, /\[[^\]]*'basics'[^\]]*\]\.map\(k => subjDev\(S\.id, k\)\)/);
  assert.deepStrictEqual(
    C.SUBJECTS.filter(S => S.pages.includes('basics')).map(S => C.subjDev(S.id, 'basics')),
    ['reefid-basics', 'reefid-fish-basics', 'reefid-seaslug-basics'],
    'each subject with a basics module has its own record, the corals keeping theirs'
  );
});

// A glossary popup gives the same link before and after the Tools tier is in
// (Coral basics' step, Corallite anatomy's card, the Words list, or none), from one table in gloss.js (tier 1).
test('glossary links to Coral basics: one mapping, the same before the Tools tier loads', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'gloss.js'), 'utf8'),
    a = src.indexOf('const BASICS_WORDS'),
    b = src.indexOf('function showGloss');
  assert.ok(a > 0 && b > a, 'BASICS_WORDS and basicsHref in gloss.js, before showGloss');
  const ctx = {window: {}, ORG: C.ORG};
  vm.createContext(ctx);
  vm.runInContext(src.slice(a, b) + '\nthis.H = basicsHref;', ctx);
  assert.strictEqual(ctx.H('Septa'), 'basics|septa');
  assert.strictEqual(ctx.H('Coenosteum'), 'basics|walls|separate');
  assert.strictEqual(ctx.H('Columella'), 'lab-anatomy|con|columella', 'an anatomy word: its Corallite anatomy card');
  assert.strictEqual(ctx.H('Paliform lobes'), 'lab-anatomy|con|pali');
  assert.strictEqual(ctx.H('Verrucae'), 'basics|words', 'a word with no step: the Words list');
  assert.strictEqual(ctx.H('Solitary'), '', 'not a Coral basics word: no link');
});

// Another device's answer arriving while the question card waits must not resume
// the quiz before the rest of the saved progress is merged (sync.js mergeSaved calls startResume once it is done).
test("another device's answer: the waiting question card resumes only after the merge, not inside it", () => {
  const M = model();
  let resumed = 0;
  M.ctx.document = {querySelectorAll: () => [{ulDone: () => resumed++}]};
  const B = model();
  B.startSet('imr', 'tour');
  M.startMerge(JSON.stringify(B.startOf()));
  assert.strictEqual(M.startOf().c, 'imr');
  assert.strictEqual(resumed, 0, 'not inside startMerge');
  M.startResume();
  assert.strictEqual(resumed, 1, 'startResume, once the merge is done');
  const N = model();
  let r2 = 0;
  N.ctx.document = {querySelectorAll: () => [{ulDone: () => r2++}]};
  N.startResume();
  assert.strictEqual(r2, 0, 'no answer yet: the card stays');
});

// The full replay (core.js replayProgress, the sheet's replay_ and the app's own replay of its unsent answers) steps the
// ability with the first-launch answer in force at each answer, as the app does (startPriorAt; core.js RVS).
test('replay: the prior of the first-launch answer in force at each answer, as the app steps it', () => {
  const rec = {
    c: 'new',
    t: 5000,
    h: [
      ['know', 0, 1000, 'tour'],
      ['new', 20, 5000, 'fallback']
    ]
  };
  assert.strictEqual(C.startPriorAt(rec, 500), 0, 'before any answer: the default player');
  assert.strictEqual(C.startPriorAt(rec, 1000), startVars('know').p);
  assert.strictEqual(C.startPriorAt(rec, 4999), startVars('know').p);
  assert.strictEqual(C.startPriorAt(rec, 6000), startVars('new').p, 'after the change');
  assert.strictEqual(C.startPriorAt(null, 6000), 0);
  assert.strictEqual(C.startPriorAt({c: 'imr', t: 100}, 200), startVars('imr').p, 'a record without its history');
  assert.strictEqual(C.startPriorAt({c: 'bogus', t: 1, h: [['bogus', 0, 1]]}, 200), 0);
  // Two answers on genera never answered, after "I know corals well": the replay's abilities are the app's steps from
  // W x p, not from 0.
  const GEN = {A: {look: [], fam: 'x'}, B: {look: [], fam: 'y'}, C: {look: [], fam: 'z'}, D: {look: [], fam: 'w'}};
  const T = i => new Date(2000 + i * 1000).toISOString(),
    rows = [
      C.logRow({t: T(0), g: 'A', a: 'A', ok: 1, m: 'quiz', ph: 'a0', e: 0.8, th: 0, nw: 1, ch: 'A B C D'}, 'p'),
      C.logRow({t: T(1), g: 'B', a: 'C', ok: 0, m: 'quiz', ph: 'b0', e: 0.8, th: 0, nw: 1, ch: 'A B C D'}, 'p')
    ],
    plain = C.replayProgress(rows, {gen: GEN}).p.P,
    said = C.replayProgress(rows, {gen: GEN, starts: {p: {c: 'know', t: 1000, h: [['know', 0, 1000, 'tour']]}}}).p.P;
  // The app's own steps on the same answers (quiz.js answer: core.js scoreAnswer with the prior p).
  const app = {},
    p = startVars('know').p,
    step = (g, ok, d) => C.scoreAnswer(app, {t: g, c: ok ? g : 'C', ok, k: 4, chs: [], ph: [], d0: d, p, timed: false});
  const dOf = (e, th) => th - Math.log((e - 0.25) / 0.75 / (1 - (e - 0.25) / 0.75));
  step('A', true, dOf(0.8, 0));
  step('B', false, dOf(0.8, 0));
  assert.strictEqual(said.A.th, app.A.th, 'genus A as the app stepped it');
  assert.strictEqual(said.B.th, app.B.th, 'genus B as the app stepped it');
  assert.ok(said.A.th > plain.A.th, 'the prior lifts the start of a genus never answered');
  assert.notStrictEqual(said[C.LEVEL].th, plain[C.LEVEL].th);
});

// Rules versions: the first-launch prior moves the progress, so it has its version, with the standard card.
test('rules version: the first-launch prior has its RVS entry, with RV_CARD', () => {
  const x = C.RVS.find(v => /first-launch/i.test(v.why));
  assert.ok(x, 'an RVS entry for the first-launch prior');
  assert.strictEqual(x.msg, C.RV_CARD);
  assert.strictEqual(C.RV, C.RVS[C.RVS.length - 1].v);
});

// The fish welcome question (docs/FISH_PATH.md): each subject asks its own question, in its own
// words (SUBJECTS start: the same answers, in the same order), kept in its own record (startKey): the coral answer stays
// the corals', the fish one sets the fish starting values, its window counts fish answers, and a subject without a basics
// module (the sea slugs) has no "lower" card and no basics offer.
test('per subject: the IMR question, its own record for each subject that asks it', () => {
  ['coral', 'fish'].forEach(id => {
    const S = C.subjectOf(id);
    assert.ok(S.start, `${id}: it asks the question`);
    assert.strictEqual(S.start.q, undefined, `${id}: the question's words are the app's, the same for every subject`);
    assert.deepStrictEqual(
      Object.keys(S.start.opts),
      CHOICE.opts.map(o => o[0]),
      `${id}: the words of every stored answer of CHOICE, in order`
    );
    CHOICE.opts.forEach(([c]) => assert.ok(C.startText(id, c)[0] && C.startText(id, c)[1], `${id} ${c}: words`));
  });
  assert.ok(C.startAsks('coral') && C.startAsks('fish'));
  assert.ok(
    !C.startAsks('seaslug') && C.subjectOf('seaslug').start,
    'the sea slugs (no IMR content) ask nothing; their old record is read'
  );
  assert.deepStrictEqual(
    CHOICE.opts.map(([c]) => C.startText('fish', c)[0]),
    ['I’m new to reef fish', 'I’m at IMR (Research Assistant programme)', 'I know reef fish well'],
    'the words of the answers the former question stored'
  );
  // An answer to the IMR question is worded as that question's, whatever the subject.
  assert.deepStrictEqual(C.startText('fish', 'imr', MEMBER.via), ['In the IMR programme', '']);
  assert.deepStrictEqual(C.startText('coral', 'new', MEMBER.via), ['Not in the IMR programme', '']);
  assert.strictEqual(C.startText('coral', 'know', MEMBER.via)[0], 'I know corals well', 'not a member answer: as before');
  assert.strictEqual(C.startText('fish', 'nope'), null);
  assert.strictEqual(C.startKey('fish'), 'reefid-sync-fish-start');
  assert.strictEqual(C.startKey('coral'), 'reefid-sync-coral-start', 'the corals keep their key');
  const M = model();
  M.startSet('know', 'tour');
  assert.deepStrictEqual(M.startV(), startVars('know'), "corals: the answer's prior");
  M.ctx.SUBJ = C.subjectOf('fish');
  assert.strictEqual(M.startOf(), null, "fish: not answered yet (the coral answer is the corals' own)");
  assert.deepStrictEqual(M.startV(), startVars('new'), 'fish, no answer: the default player');
  M.startSet('imr', 'card');
  assert.deepStrictEqual(M.startV(), startVars('imr'), "fish: its own answer's prior");
  assert.strictEqual(M.saved[C.startKey('fish')] && JSON.parse(M.saved[C.startKey('fish')]).c, 'imr');
  assert.strictEqual(JSON.parse(M.saved[C.startKey('coral')]).c, 'know', 'the coral answer untouched');
  M.ctx.SUBJ = C.subjectOf('coral');
  assert.deepStrictEqual(M.startV(), startVars('know'), 'back on the corals: their answer');
  // A record from another device merges into its own subject's record, whichever subject is on screen.
  const B = model();
  B.ctx.SUBJ = C.subjectOf('fish');
  B.startSet('know', 'card');
  const drops = M.ctx.drops;
  M.startMerge(JSON.stringify(B.startOf()), 'fish');
  assert.strictEqual(M.startOf().c, 'know', 'still the coral record on screen');
  assert.strictEqual(JSON.parse(M.saved[C.startKey('fish')]).c, 'know', 'the fish record merged: the latest answer');
  assert.strictEqual(M.ctx.drops, drops, "another subject's record: the plans on screen stay");
  assert.ok(
    C.subjectOf('coral').pages.includes('basics') &&
      C.subjectOf('fish').pages.includes('basics') &&
      C.subjectOf('seaslug').pages.includes('basics'),
    'a basics module for each subject: the corals, the fish and the sea slugs (Q437)'
  );
});
