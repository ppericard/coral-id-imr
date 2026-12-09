require('./slot.js').testGuard();
// The offers over the whole tree rebuilt offline (Pierre, 2026-12-10 06:05: «s'il suffit de rajouter les versions au
// journal pour pouvoir recalculer, ben oui, dans ce cas-là, on peut le faire si ça prend pas beaucoup de place»; the
// decision: docs/decisions/2026-12-10-offer-inputs-logged.md; docs/spec/answer.md "Context"). The selection record logs,
// beside the offers (o), the marks of the inputs the device read that the answer log does not hold (model.js offerMarks:
// pl, ps, mt, md, fl, im); tools/studies/ree395/offerreplay.js rebuilds the offers from a logged record and the inputs
// kept by those marks. Two made-up devices record their answers; a third engine (the server's) rebuilds each, byte for
// byte, from the records as the sheet keeps them (core.js selCheck) and the inputs found by their marks; one mark pointing
// to another device's input changes the rebuild. model.js in a vm on the committed corals' and fish's units
// (tools/ratedworld.js engine); made-up players, models and numbers only: nothing reaches the real sheet (rule D1), no real
// name (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  vm = require('vm');
const C = require('../core.js'),
  RW = require('../tools/ratedworld.js'),
  OR = require('../tools/studies/ree395/offerreplay.js');

// The engine of a subject, a player part-way in (as tests/offers.test.js engine): twelve units met with answers, mix-ups,
// the subject's look-alike pairs and tiles for six units met. The units, pairs and tiles are the content: the same for
// every engine of a subject, as the versioned files are.
function engine(subject) {
  const U0 = RW.unitsOf(subject === 'coral' ? 'coral' : 'fish'),
    {ctx} = RW.engine(U0, RW.world(U0, 3), {app: 'truth', seed: 1}),
    F = vm.runInContext('({wholeOffers, introAdd, selRec, answersSoFar})', ctx),
    pool = ctx.pool(),
    first = pool.slice(0, 12),
    out = pool.find(n => !first.includes(n));
  ctx.P['~level'] = {ok: 60, ko: 15, th: 0.6};
  F.introAdd(first, true);
  first.forEach((n, i) => (ctx.P[n] = {ok: 4 + i, ko: 2, th: -0.8 + 0.25 * i, h: '1101101', ps: {}}));
  ctx.P[first[0]].conf = {[first[1]]: 2};
  ctx.P[first[3]].conf = {[first[0]]: 1};
  const kind = ctx.kindRank(first[0]),
    tiled = first.filter(n => ctx.kindRank(n) === kind).slice(0, 6);
  Object.assign(ctx.UNITS[ctx.SUBJ.id], {
    pairs: () => [
      [first[4], first[5]],
      [first[6], out]
    ],
    tiles: n => (tiled.includes(n) ? (ctx.GX(n).views.wide || []).slice(0, 3) : [])
  });
  ctx.findRank = () => true;
  return {ctx, F, pool, first, out};
}
// A made-up state model (core/ability.js stateParts' M), as tests/offers.test.js's.
const MODEL = {
  v: 'test',
  c: 0.4,
  p: {root: [1, 0.001], unit: [0.8, 0.002], photo: [1.2, 0.05]},
  b: [
    {
      id: 'fmt',
      sign: 1,
      sd: 0.3,
      nodes: {
        k4: [0.2, 0.01],
        k3: [0.3, 0.01],
        k2: [0.5, 0.02],
        again: [0.4, 0.02],
        qduel: [0.3, 0.02],
        find: [0.1, 0.03],
        typed: [-1, 0.05]
      }
    }
  ]
};
// One answer recorded on device E: the offers as quiz.js answer makes them (model.js wholeOffers on the answers count),
// the record as the sheet keeps it (core.js selCheck, with a draw's own keys) and the inputs the device held.
function record(E, play, M) {
  const W = E.F.wholeOffers({at: E.F.answersSoFar(), play, M}),
    s = C.selCheck(JSON.parse(JSON.stringify(E.F.selRec({v: 4, t: 0.85, r: 'draw', pp: 0.8, pd: 0.8, ...W.marks, o: W.rec}))));
  assert.ok(s && s.o === W.rec, 'the sheet keeps the record whole');
  return {s, inputs: OR.inputsOf(E, play, M)};
}

for (const subject of ['coral', 'fish']) {
  test(`${subject}: two devices' offers rebuilt offline from the log's marks and the inputs kept by them, byte for byte`, () => {
    // device A: the state model served, a first-launch answer, every unit in play
    const A = engine(subject);
    A.ctx.store.set(vm.runInContext('startK()', A.ctx), {c: 'know', t: 1, at: 0});
    const a = record(A, A.pool, MODEL);
    // device B: other records, another pooled-pairs reply, a card shown not asked yet, one unit fewer in play, no model
    const B = engine(subject);
    B.ctx.P[B.first[2]].conf = {[B.first[5]]: 3};
    B.ctx.P[B.first[7]].ok = 20;
    B.ctx.P['~level'].ok = 90;
    const [u, v] = B.first;
    vm.runInContext(`PCONF = ${JSON.stringify({[u < v ? u + '|' + v : v + '|' + u]: [400, 300]})}`, B.ctx);
    B.F.introAdd([B.out], true);
    const b = record(
      B,
      B.pool.filter(n => n !== B.first[11]),
      null
    );
    // the marks: every one present where it holds a value, each different between the two devices
    assert.strictEqual(a.s.md.length, 6);
    assert.strictEqual(a.s.fl, 'know');
    assert.ok(!('md' in b.s) && !('fl' in b.s) && !('im' in a.s) && !('im' in b.s));
    ['pl', 'ps', 'mt'].forEach(k => assert.notStrictEqual(a.s[k], b.s[k], k));
    assert.notStrictEqual(a.s.o, b.s.o);
    // the store of versioned inputs, each kept once by its mark
    const store = [a, b].reduce((st, x) => OR.keep(st, x.s, x.inputs), {play: {}, met: {}, stats: {}, models: {}});
    // the server: a fresh engine of the same content rebuilds each answer, in either order, from the record and its P
    const S = engine(subject);
    for (const x of [a, b, a]) {
      const r = OR.rebuild(S, x.s, {...store, P: x.inputs.P});
      assert.ok(r.same, `rebuilt\n${r.rec}\nlogged\n${r.logged}`);
      assert.strictEqual(r.rec, x.s.o);
      OR.MARKS.forEach(k => assert.strictEqual(r.marks[k][0], r.marks[k][1], k));
    }
    // one logged version pointing to the other device's input: the rebuild changes (and its own mark says which input
    // it read)
    for (const k of ['pl', 'ps', 'mt']) {
      const r = OR.rebuild(S, {...a.s, [k]: b.s[k]}, {...store, P: a.inputs.P});
      assert.ok(!r.same && r.rec !== a.s.o, k + ': another input, other offers');
    }
    // the model served or not
    const {md, ...noModel} = a.s;
    assert.ok(md && !OR.rebuild(S, noModel, {...store, P: a.inputs.P}).same, 'md: no model, other offers');
    // the same answer rebuilt again after those: unchanged (nothing kept from another answer's inputs)
    assert.ok(OR.rebuild(S, a.s, {...store, P: a.inputs.P}).same);
    // an input not kept: said, never guessed
    assert.deepStrictEqual(OR.rebuild(S, {...a.s, ps: 'zzzzzz'}, {...store, P: a.inputs.P}).missing, ['ps']);
  });
}

test('the marks in the record: checked by the sheet, a bad one refusing the record, an unknown key left out, within the cap', () => {
  const rec = {v: 4, r: 'draw', pl: 'abcd1234', ps: 'a1b2c3', mt: '00zz99', md: 'q1w2e3', fl: 'imr', im: 1};
  assert.deepStrictEqual(C.selCheck(rec), rec);
  assert.deepStrictEqual(Object.keys(C.selCheck({...rec, zz: 1})), Object.keys(rec));
  [
    ['ps', 'a1b2c'],
    ['ps', 'A1B2C3'],
    ['mt', 1],
    ['md', 'a1b2c3d'],
    ['fl', 'expert'],
    ['im', 0],
    ['im', true]
  ].forEach(([k, bad]) => assert.strictEqual(C.selCheck({...rec, [k]: bad}), null, k + ' ' + JSON.stringify(bad)));
  // the keys in their order, o last
  assert.deepStrictEqual(C.SEL_KEYS.slice(-7), ['pl', 'ps', 'mt', 'md', 'fl', 'im', 'o']);
  assert.strictEqual(C.selStamp('x').length, 6);
  // what they add to an answer: 61 characters at most (pl already in a draw's record; 16 more on another route)
  const marks = {ps: 'a1b2c3', mt: '00zz99', md: 'q1w2e3', fl: 'know', im: 1};
  assert.strictEqual(JSON.stringify({v: 4, ...marks}).length - JSON.stringify({v: 4}).length, 61);
});
