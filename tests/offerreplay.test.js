require('./slot.js').testGuard();
// @slow: the app started three times on the fish data and twice on the corals', as its page starts (about 9 s)
// The offers over the whole tree rebuilt offline on the app's own code (REE-462; docs/reviews/2026-12-11-offer-replay.md;
// tools/studies/ree395/offerreplay.js). The app is started as its page starts, by the shared loader on a fake page, from
// the storage a device held; its fetch answers the tree's own files and nothing else (rule D1). Made-up records only, no
// real row and no name (rule D2). The working tree stands for a deploy: its files are the ones a deploy serves.
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path');
const C = require('../core.js'),
  OR = require('../tools/studies/ree395/offerreplay.js');
const ROOT = path.join(__dirname, '..'),
  NOW = Date.UTC(2026, 11, 11, 6, 0);

// The storage of a made-up fish player part-way in: ten units of the pool answered, two mixed up, a first-launch answer.
function device(L) {
  const P = {[C.LEVEL]: {ok: 60, ko: 15}};
  L.slice(0, 10).forEach((n, i) => (P[n] = {ok: 3 + i, ko: 2, h: '10110', ps: {}, at: NOW - 6e5}));
  P[L[0]].conf = {[L[1]]: 2};
  // the device's anonymous id, which seeds the photos kept for the player's exam (app.js resId)
  return {[C.subjKey('fish', 'progress')]: P, [C.startKey('fish')]: {c: 'know', h: [['know', 0, 0]]}, 'reefid-anon-id': 'abcde12345'};
}

test("the app's own offers, rebuilt from the storage a device held: byte for byte, and the marks pick the input", async () => {
  const {app: A, asked} = await OR.pageOf(ROOT, 'fish', {}, NOW);
  assert.strictEqual(A.SUBJ.id, 'fish');
  // its data from the tree; anything else it asks for (the sheet) is never answered (offerreplay.js fetchOf)
  assert.ok(
    ['data.json', 'fish.json', 'fish-game.json'].every(f => asked.some(u => u.replace(/\?.*/, '') === f)),
    asked.join(' ')
  );
  const L = A.pool(),
    kept = device(L);
  // the device: its offers as quiz.js answer makes them, and their marks
  const {app: D} = await OR.pageOf(ROOT, 'fish', kept, NOW),
    W = OR.offersNow(D);
  assert.ok(W && C.offRead(W.rec), 'a record');
  assert.strictEqual(W.marks.fl, 'know');
  // the server: a fresh page from the same storage gives the same record and marks
  const {app: S} = await OR.pageOf(ROOT, 'fish', kept, NOW),
    R = OR.offersNow(S);
  assert.strictEqual(R.rec, W.rec);
  assert.deepStrictEqual({...R.marks}, {...W.marks});
  assert.deepStrictEqual(OR.compare(W.rec, R.rec).same, true);
  // the units in play: a device with one unit more in play (its pool's stamp) is found by its mark
  const extra =
      Object.keys(S.TREEU.gen).find(n => !L.includes(n) && n.includes(':family:')) || Object.keys(S.TREEU.gen).find(n => !L.includes(n)),
    more = OR.poolFor(S, S.poolStamp([...L, extra]));
  assert.deepStrictEqual([more.how, more.play.includes(extra)], ['one in', true]);
  const less = OR.poolFor(S, S.poolStamp(L.filter(n => n !== L[4])));
  assert.deepStrictEqual([less.how, less.play.includes(L[4])], ['one out', false]);
  assert.strictEqual(OR.poolFor(S, 'zzzzzzzz').how, 'not found');
  // the units met and ready: a card shown on a unit not answered yet (ready at once) moves mt; the rebuild without it
  // finds it by the mark, and its offers are then the device's
  const card = L[12];
  D.store.set(D.INTRO.KEY, {...D.introMap(), [card]: [75, 1, NOW - 1000, 's', 75]});
  D.INTROS = null;
  D.stateBump();
  const W2 = OR.offersNow(D);
  assert.notStrictEqual(W2.marks.mt, W.marks.mt);
  assert.deepStrictEqual(OR.metFor(S, L, W2.marks.mt), {how: 'one more, ready'});
  assert.strictEqual(OR.offersNow(S).rec, W2.rec);
  assert.deepStrictEqual(OR.metFor(S, L, W2.marks.mt), {how: 'as is'});
});

test("an opt-in set whose units are not met moves pl and not mt: the record's pool is required (Codex on #1942)", async () => {
  const {app: A} = await OR.pageOf(ROOT, 'coral', {'reefid-anon-id': 'abcde12345'}, NOW),
    L = A.pool(),
    P = {[C.LEVEL]: {ok: 30, ko: 10}};
  L.slice(0, 8).forEach(n => (P[n] = {ok: 3, ko: 1, h: '1011', ps: {}, at: NOW - 6e5}));
  const {app: S} = await OR.pageOf(ROOT, 'coral', {[C.subjKey('coral', 'progress')]: P, 'reefid-anon-id': 'abcde12345'}, NOW),
    mt = OR.offersNow(S).marks.mt,
    qk = S.sKey('quiz'),
    q0 = S.store.get(qk, {}),
    setQ = q => (S.store.set(qk, q), S.subjectLoad(S.SUBJ)),
    k = S.SETS()
      .map(x => x.k)
      .find(x => {
        setQ({...q0, [x]: true});
        const more = S.pool().length > L.length;
        setQ(q0);
        return more;
      });
  assert.ok(k, 'a set that brings units into play');
  setQ({...q0, [k]: true});
  const pl = S.poolStamp(S.pool());
  assert.strictEqual(OR.offersNow(S).marks.mt, mt, 'its units not met: mt as before');
  setQ(q0);
  const I = OR.inputsFor(S, {mt, pl});
  assert.deepStrictEqual([I.pool, S.poolStamp(I.play), I.met], ['as is, ' + k + ' on', pl, 'as rebuilt']);
  // the next answer on the same page: its storage brings the default settings back (Codex on #1942)
  const {kept} = OR.keptOf({P0: P, u0: L[0], now: NOW, sl: {}, s: 'coral', TC: C});
  OR.deviceSet(S, kept);
  assert.strictEqual(S.pool().length, L.length, 'the set chosen for the row before is off again');
  // a pool one unit off (an answered unit out of play) and a card shown: the card is searched on the pool the offers
  // are made on (poolFor's, Codex on #1942)
  const play = L.filter(n => n !== L[0]),
    card = L[10],
    m0 = S.introMap();
  S.store.set(S.INTRO.KEY, {...m0, [card]: [40, 1, NOW - 1000, 's', 40]});
  S.subjectLoad(S.SUBJ);
  const C1 = S.offerCells(S.offerPlay(play)),
    want = {mt: S.offerMetStamp(C1, S.offerPlay(play), S.introducedFn()), pl: S.poolStamp(play)};
  S.store.set(S.INTRO.KEY, m0);
  S.subjectLoad(S.SUBJ);
  const J = OR.inputsFor(S, want);
  assert.deepStrictEqual([J.pool, J.met, S.poolStamp(J.play)], ['one out', 'as rebuilt, one more, ready', want.pl]);
});

test("a search that fails starts the next one from the device's own first-launch record (Codex on #1942)", async () => {
  // an IMR member: no mark in the record, a pool stamp no unit can match, so the search with the pool finds nothing and
  // the one without it starts from the first candidate (the device's record as rebuilt), not from the last one tried
  const start = {c: 'imr', h: [['imr', 0, 1]]},
    {app} = await OR.pageOf(ROOT, 'fish', {[C.startKey('fish')]: start, 'reefid-anon-id': 'abcde12345'}, NOW);
  assert.strictEqual(app.imrSaid(), true);
  const I = OR.inputsFor(app, {pl: 'zzzzzzzz'});
  assert.strictEqual(JSON.stringify(app.store.get(app.startK(), null)), JSON.stringify(start), 'the record as it was: ' + I.pool);
  assert.strictEqual(app.imrSaid(), true, 'still an IMR member');
});

test('the band "imr" in force with no IMR answer is kept as a band, no membership made up (Codex on #1942)', async () => {
  // a "know" answer silently eased one band down (tests/start.test.js): effective imr, imrSaid false
  assert.deepStrictEqual(OR.startRecOf('imr', false), {c: 'know', h: [['know', 0, 0]], ease: ['imr', 0, 1]});
  assert.deepStrictEqual(OR.startRecOf('imr', true), {c: 'imr', h: [['imr', 0, 1]]});
  const {app} = await OR.pageOf(ROOT, 'fish', {'reefid-anon-id': 'abcde12345'}, NOW),
    L = app.pool(),
    marks = sl => {
      const {kept} = OR.keptOf({P0: device(L)[C.subjKey('fish', 'progress')], u0: L[0], now: NOW, sl, s: 'fish', TC: C});
      OR.deviceSet(app, kept);
      return {fl: app.startEff(app.store.get(app.startK(), null)), said: app.imrSaid(), m: OR.offersNow(app).marks};
    },
    eased = marks({fl: 'imr'}),
    member = marks({fl: 'imr', im: 1});
  assert.deepStrictEqual([eased.fl, eased.said, eased.m.fl, eased.m.im], ['imr', false, 'imr', '']);
  assert.deepStrictEqual([member.fl, member.said, member.m.fl, member.m.im], ['imr', true, 'imr', 1]);
});

test("a page given a device's next moment reads its state models again, on either side of the script version (Codex on #1942)", async () => {
  const {app} = await OR.pageOf(ROOT, 'fish', {'reefid-anon-id': 'abcde12345'}, NOW),
    models = {fish: {p: {}, c: 0}},
    at = v => {
      OR.deviceSet(app, {'reefid-state-models': v === null ? undefined : {v, m: models}});
      return app.stateModels();
    };
  assert.strictEqual(app.stateModels(), null, 'a fresh page without the models');
  // a row of the script that serves the models (model.js pstm keeps what it read once), then one of an earlier script
  assert.ok(at(C.STATE_TIME_SHEET), 'the models served');
  assert.strictEqual(at(C.STATE_SHEET - 1), null, 'before the script that serves them');
  assert.ok(at(C.STATE_TIME_SHEET), 'served again');
  assert.strictEqual(at(null), null, 'a device with none');
});

test('the records a device held, in the spelling of the deploy; a comeback apart', () => {
  const {u, kept} = OR.keptOf({
    P0: {[C.LEVEL]: {ok: 3, ko: 1}, 'f:Angelfishes': {ok: 3, ko: 1}},
    u0: 'f:Butterflyfishes',
    now: NOW,
    sl: {fl: 'imr', im: 1},
    v: 290,
    s: 'fish',
    TC: C,
    STM: null
  });
  const P = kept[C.subjKey('fish', 'progress')];
  assert.strictEqual(u, C.unitIn(C.subjectOf('fish'), 'f:Butterflyfishes'));
  assert.ok(P[C.unitIn(C.subjectOf('fish'), 'f:Angelfishes')], Object.keys(P).join(' '));
  // the answer's own unit, with no answer before, was met on its card; the first-launch answer as logged
  assert.deepStrictEqual(Object.keys(kept[C.subjKey('fish', 'intro')]), [u]);
  // ready: it is being asked (model.js readyPart would wait INTRO.GAP answers: Codex on #1942)
  assert.strictEqual(kept[C.subjKey('fish', 'intro')][u][1], 1);
  // the settings written as the defaults
  assert.deepStrictEqual(kept[C.subjKey('fish', 'quiz')], {});
  assert.strictEqual(kept[C.startKey('fish')].c, 'imr');
  // a record held for a wrong answer that named the unit counts no answer: its card is still restored (Codex on #1942)
  const held = OR.keptOf({
    P0: {[C.LEVEL]: {ok: 1, ko: 0}, 'f:Butterflyfishes': {ok: 0, ko: 0}},
    u0: 'f:Butterflyfishes',
    now: NOW,
    sl: {},
    s: 'fish',
    TC: C
  });
  assert.deepStrictEqual(Object.keys(held.kept[C.subjKey('fish', 'intro')]), [u]);
  // the IMR answer kept beside a later first-launch answer (im 1 with fl know: Codex on #1942), each as logged
  assert.deepStrictEqual(OR.startRecOf('know', true), {
    c: 'know',
    h: [
      ['imr', 0, 0],
      ['know', 0, 1]
    ]
  });
  assert.deepStrictEqual(OR.startRecOf('imr', true), {c: 'imr', h: [['imr', 0, 1]]});
  assert.strictEqual(OR.startRecOf('', false), undefined);
  assert.ok(OR.comeback({r: 'comeback'}) && OR.comeback({r: 'exam'}, 'quiz|c|x') && !OR.comeback({r: 'draw'}, 'quiz|k3'));
});

test('each answer replayed once by its answer id, as the sheet replays it (Codex on #1942)', async () => {
  const row = (id, t) => {
    const r = ['P1', NOW + t, 'f:Angelfishes', 'f:Angelfishes', 1, 'quiz', 'a.jpg', 0.5, 0, '', 'f:Angelfishes f:Butterflyfishes'];
    r[C.LOG_SUBJ] = 'fish';
    r[C.LOG_RID] = id;
    return {p: 'P1', s: 'fish', r: t, zm: 0, rk: 'family', row: r};
  };
  const seen = [],
    left = {},
    rows = [row('aaaaaaaaaaaaaaa1', 1), row('aaaaaaaaaaaaaaa1', 2), row('aaaaaaaaaaaaaaa2', 3)];
  await OR.replayed('fish', rows, (x, P0) => seen.push([x.r, ((P0[C.LEVEL] || {}).ok || 0) + ((P0[C.LEVEL] || {}).ko || 0)]), left);
  assert.deepStrictEqual(
    seen.map(z => z[0]),
    [1, 3]
  );
  assert.deepStrictEqual(left, {duplicate: 1});
  assert.ok(seen[1][1] <= 1, 'the repeated answer counted once at most');
  // in the order of the answers' time, whatever the sheet's (an offline device's answers come later: Codex on #1942)
  const late = [];
  await OR.replayed(
    'fish',
    [row('bbbbbbbbbbbbbbb1', 5), row('bbbbbbbbbbbbbbb2', 4)].map((x, i) => ({...x, r: 10 + i})),
    (x, P0) => late.push([x.r, ((P0[C.LEVEL] || {}).ok || 0) + ((P0[C.LEVEL] || {}).ko || 0)])
  );
  assert.deepStrictEqual(late[0], [11, 0], 'the older answer first, with nothing before it');
});

test('a rebuilt record against the logged one, part by part', () => {
  const rec = '2s 8,2,0,0,2 0aaaaabbbbb,1cccccddddd,aaaaaacccccbbbbb,taaaaaeeeee .9,.8,.7,.6 1,1,1,1 3,4,5,6 0100',
    other = '2s 8,2,0,0,2 0aaaaabbbbb,1cccccfffff,aaaaaacccccbbbbb,tcccccddddd .9,.85,.7,.6 1,1,1,1 3,4,5,6 0000';
  assert.deepStrictEqual(OR.compare(rec, rec).same, true);
  const x = OR.compare(rec, other);
  assert.deepStrictEqual(
    [x.same, x.N.n, x.offers, x.cell, x.obs, x.chance, x.mb, Math.round(x.dp * 100) / 100],
    [false, true, 4, 3, 2, 2, 2, 0.05]
  );
  assert.deepStrictEqual(OR.compare(rec, null), {same: false, none: true});
});
