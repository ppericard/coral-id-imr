require('../../../tests/slot.js').testGuard();
// REE-483's study (tools/studies/ree483/value.js): the offers rebuilt from a selection record's o, the results' own
// record, the sign test. On the committed fish units and the served model, a made-up player state; no sheet is read
// (rule D1), no real name (rule D2).
const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const C = require('../../../core.js');
const V = require('./value.js');
const LV = require('../ree395/switchon/levels.js');

test('the offers of a record are rebuilt with the chances the device logged, and the value draw reads them as it read its own', () => {
  const G = V.engineOf('fish'),
    {ctx} = G,
    M = LV.stateSetup('fish').state.M,
    F = vm.runInContext('({wholeOffers, introAdd, introduced})', ctx),
    pool = ctx.pool(),
    first = pool.slice(0, 12);
  // a made-up player part-way in: twelve units met, each with a state part, one mix-up (an Again)
  ctx.P['~level'] = {ok: 60, ko: 15, th: 0.6, st: [1.2, 0.3]};
  F.introAdd(first, true);
  first.forEach((n, i) => (ctx.P[n] = {ok: 4 + i, ko: 2, th: 0, h: '1101101', ps: {}, st: [0.15 * (i - 6), 0.2]}));
  ctx.P[first[0]].conf = {[first[1]]: 2};
  G.F.setP(ctx.P);
  let rebuilt = 0;
  for (let at = 0; at < 6; at++) {
    const W = F.wholeOffers({at, play: pool, M, c: ''}),
      O = C.offRead(W.rec),
      R = V.offersOf(G, O, M, '');
    assert.strictEqual(R.miss, 0, 'every tag matched');
    assert.strictEqual(R.offers.length, W.kept);
    R.offers.forEach((o, i) => {
      const w = W.offers[i];
      assert.strictEqual(o.t, w.t, 'the unit');
      assert.strictEqual(o.s, w.s, 'the stratum');
      // the chance under the state, rebuilt, within the record's rounding of the logged one
      assert.ok(Math.abs(o.p - o.lp) <= 0.005 + 1e-9, `the chance ${o.p} against ${o.lp}`);
      assert.ok(Math.abs(o.p - w.p) < 1e-9, 'the device’s own chance, unrounded');
      if (w.s === 'n' && Number(o.f) < 2) assert.strictEqual(o.k, w.k, 'k read back from the chance');
      rebuilt++;
    });
    // the value draw on the rebuilt offers: the same values as on the device's own (the alternatives are not read)
    const D0 = G.F.valueDraw(W, 0.85),
      D1 = G.F.valueDraw({...W, offers: R.offers, m: G.F.offerAlloc(O.N)}, 0.85);
    D0.U.forEach((u, i) => assert.ok(Math.abs(u - D1.U[i]) <= 1e-9 * Math.max(1, u), `U of offer ${i}`));
    D0.prop.forEach((x, i) => assert.ok(Math.abs(x - D1.prop[i]) < 1e-12, 'the sampling chance'));
    D0.pr.forEach((x, i) => assert.ok(Math.abs(x - D1.pr[i]) < 1e-9, 'the chance to be served'));
    assert.strictEqual(D1.i, D0.i, 'the pick');
  }
  assert.ok(rebuilt >= 30, 'offers rebuilt: ' + rebuilt);
});

test("the root's information is the precision a rank-one step adds to it", () => {
  const M = LV.stateSetup('fish').state.M,
    P = {[C.LEVEL]: {ok: 10, ko: 2, st: [1.2, 0.4]}, 'f:Snappers': {ok: 3, ko: 1, st: [0.2, 0.3]}},
    q = {st: C.stateQuestion(M, 'f:Snappers', 'k4', [], ''), t: 'f:Snappers', from: undefined, k: 4, chs: ['f:Snappers', 'a', 'b', 'c'], R: 1},
    I = V.infoOf(P, q),
    // stateStep on copies: the root's variance after a step, against v (1 + h (V - v)) / (1 + h V)
    parts = C.stateParts(q.st, JSON.parse(JSON.stringify(P)), q.t, q.from, false),
    v = parts[0][0][1] + parts[0][2];
  C.stateStep(parts, true, 0.25, 1);
  assert.ok(Math.abs(I.vr - v) < 1e-12, 'the root part found');
  assert.ok(Math.abs(1 / parts[0][0][1] - 1 / v - I.j) < 2e-3 * I.j + 1e-3, `j ${I.j} against ${1 / parts[0][0][1] - 1 / v}`);
});

test("the results' record: the window's rows add up, players are pseudonyms, the sign test is exact", () => {
  const ok = {read: {}, subjects: {fish: {window: 5, left: {comeback: 1, unmatched: 0, unscored: 0}, players: {P3: {window: 4, faithful: 4}}}}};
  assert.ok(!(V.check(ok) instanceof Error));
  assert.ok(V.check({...ok, read: undefined}) instanceof Error);
  assert.ok(V.check({read: {}, subjects: {fish: {...ok.subjects.fish, window: 6}}}) instanceof Error, 'does not add up');
  assert.ok(V.check({read: {}, subjects: {fish: {...ok.subjects.fish, players: {Someone: {window: 4, faithful: 4}}}}}) instanceof Error, 'a name');
  assert.ok(V.check({read: {}, subjects: {fish: {...ok.subjects.fish, players: {P3: {window: 4, faithful: 5}}}}}) instanceof Error);
  assert.strictEqual(V.signTest(5, 5), 0.0625);
  assert.strictEqual(V.signTest(0, 1), 1);
  assert.ok(Math.abs(V.signTest(9, 10) - 0.021484375) < 1e-12);
});
