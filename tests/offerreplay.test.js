require('./slot.js').testGuard();
// @slow: the app started four times on the fish data, as its page starts (about 7 s)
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
  assert.strictEqual(kept[C.startKey('fish')].c, 'imr');
  assert.ok(OR.comeback({r: 'comeback'}) && OR.comeback({r: 'exam'}, 'quiz|c|x') && !OR.comeback({r: 'draw'}, 'quiz|k3'));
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
