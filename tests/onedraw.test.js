require('./slot.js').testGuard();
// One draw at every level (model.js ONE, densOf; docs/reviews/2026-11-24-one-draw-at-every-level.md, REE-245): the switch is OFF,
// so the draw is today's; ON, photoSet has no RARE, no variety lift and no floor, and each observation's weight is divided by the
// pool's density at its difficulty. The harness and the draws: tests/rareease.js. The simulation that decides the mechanics:
// tools/learnsim.js --world rated --draw one (docs/LEARNING.md "One draw at every level: the level-2 simulation").
const test = require('node:test'),
  assert = require('node:assert');
const {engine, pool, share} = require('./rareease.js');

const N = 800;
const on = (E, o = {}) => (Object.assign(E.ONE, {on: true}, o), E);

test('the switch is off, and its arms are neutral', () => {
  const E = engine('fish', pool());
  assert.deepStrictEqual({...E.ONE}, {on: false, floor: false, memT: false, ref: true, none: false});
});

test('densOf: observations at one difficulty weigh together what one would; a far one is alone', () => {
  const E = engine('fish', pool()),
    L = [...Array.from({length: 20}, () => ({d: -1, s: 0.86, c: 1})), {d: 3, s: 0.86, c: 1}],
    rho = E.densOf(L);
  assert.ok(Math.abs(rho(L[0]) - 20) < 1e-3, `20 at one difficulty: ${rho(L[0])}`);
  assert.ok(Math.abs(rho(L[20]) - 1) < 1e-3, 'a lone far observation');
  // A near one adds a Gaussian share, on the width of the one it is read from.
  const near = [
      {d: 0, s: 1, c: 1},
      {d: 1, s: 1, c: 1},
      {d: 0, s: 1, c: 0.5}
    ],
    r = E.densOf(near);
  assert.ok(Math.abs(r(near[0]) - (1 + Math.exp(-0.5) + 0.5)) < 1e-9, 'the variants factor counts, the distance in widths');
  // The same (difficulty, width) is one group; another width is read on its own.
  const mixed = [
      {d: 0, s: 1, c: 1},
      {d: 0, s: 2, c: 1}
    ],
    m = E.densOf(mixed);
  assert.ok(Math.abs(m(mixed[0]) - 2) < 1e-9 && Math.abs(m(mixed[1]) - 2) < 1e-9, 'distance 0 for both');
});

test('on a unit whose photos share one estimate the density changes nothing (a coral genus with no answers)', () => {
  const L = pool().map(({e, ...p}) => p),
    A = engine('coral', L),
    B = on(engine('coral', L)),
    seq = E =>
      Array.from({length: 150}, () =>
        E.photoSet('u', null, 0, 4, 'k4')
          .shown.map(x => x.f)
          .join()
      );
  assert.deepStrictEqual(seq(B), seq(A));
});

test('there is no step at Open Water: the share under ease 4 rises with the player, on both sides of the bar', () => {
  const L = pool(),
    at = (score, o) => share(on(engine('fish', L, {th: 1.2, score, ok: 12}), o), L, N),
    below = at(0.49),
    above = at(0.5);
  assert.ok(
    Math.abs(below - above) < 0.08,
    `under ease 4 at a bar of 0.49 and 0.5: ${(100 * below).toFixed(1)}% and ${(100 * above).toFixed(1)}%`
  );
  // Today's draw steps from the cap (at most about RARE.SHARE) to the targeting.
  const M = engine('fish', L, {th: 1.2, score: 0.49, ok: 12}),
    P = engine('fish', L, {th: 1.2, score: 0.5, ok: 12});
  assert.ok(share(P, L, 300) - share(M, L, 300) > 0.4, 'main: the step the one draw takes away');
});

test('an expert on a new unit meets hard photos from the first questions, where the cap held them to a tenth', () => {
  const L = pool(),
    main = engine('fish', L, {th: 3.0, score: 0.05, ok: 1}),
    one = on(engine('fish', L, {th: 3.0, score: 0.05, ok: 1}));
  assert.ok(share(main, L, 300) <= main.RARE.SHARE + 0.05);
  assert.ok(share(one, L, 300) > 0.5, "under ease 4: most of an expert's draws");
});

test('a beginner: the count of hard photos no longer outweighs the few easy ones (against RARE taken out alone)', () => {
  const L = pool(),
    start = {th: 0.5, score: 0.05, ok: 1},
    main = share(engine('fish', L, start), L, N),
    E0 = engine('fish', L, start);
  E0.ONE.none = true;
  const none = share(E0, L, N),
    one = share(on(engine('fish', L, start)), L, N);
  assert.ok(main <= E0.RARE.SHARE + 0.06, `main (the switch off) still caps it: ${(100 * main).toFixed(1)}%`);
  assert.ok(
    none - one > 0.03,
    `RARE taken out alone ${(100 * none).toFixed(1)}% against the one draw ${(100 * one).toFixed(1)}% under ease 4`
  );
});

test('the floor arm keeps the hard photos in the draw for their exposure; without it they weigh only their targeting', () => {
  // One easy photo against 400 hard ones, the ease weighing 1 so the two sit far apart: the floor shares 1.5 times the top
  // weight over the hard ones (calib pool 30).
  const L = [{f: 'a', o: 'a', e: 5}];
  for (let i = 0; i < 400; i++) L.push({f: `h${i}`, o: `h${i}`, e: 1});
  const hard = E => {
      let h = 0;
      for (let i = 0; i < N; i++) E.photoSet('u', null, 0, 4, 'k4').shown.forEach(x => (h += x.f === 'a' ? 0 : 1));
      return h / N;
    },
    opt = {th: 0.5, score: 0.05, ok: 1, calib: {ease: 1}},
    without = hard(on(engine('fish', L, opt))),
    withF = hard(on(engine('fish', L, opt), {floor: true}));
  assert.ok(withF > without + 0.3, `hard photos: ${(100 * without).toFixed(1)}% without the floor, ${(100 * withF).toFixed(1)}% with it`);
});

test('the memory arm: the targeting reads a photo seen with its memory, in place of the factor', () => {
  // A beginner (target far below every photo): a photo right twice before is easier by the bucket's offset for them, so it is
  // closer to the target; the factor of the other split lowers its weight instead.
  const L = [];
  for (let i = 0; i < 6; i++) L.push({f: `a${i}`, o: `a${i}`, e: 5});
  for (let i = 0; i < 6; i++) L.push({f: `b${i}`, o: `b${i}`, e: 3});
  const seen = Object.fromEntries([0, 1, 2].map(i => [`a${i}`, [4, 4]])),
    by = E => {
      let a = 0,
        t = 0;
      for (let i = 0; i < N; i++) E.photoSet('u', null, 0, 4, 'k4').shown.forEach(x => ((t += 1), (a += seen[x.f] ? 1 : 0)));
      return a / t;
    },
    opt = {th: 0.5, score: 0.05, ok: 4, ps: seen},
    split = by(on(engine('fish', L, opt))),
    memT = by(on(engine('fish', L, opt), {memT: true}));
  assert.ok(
    memT > split + 0.03,
    `a seen easy photo: ${(100 * split).toFixed(1)}% by the factor, ${(100 * memT).toFixed(1)}% read by the targeting`
  );
});

test('the ref arm: without the bonus a reference-level photo never seen weighs as any other', () => {
  const L = [{f: 'r', o: 'r', e: 5, jt: 'p1g0sl1'}];
  for (let i = 0; i < 9; i++) L.push({f: `x${i}`, o: `x${i}`, e: 5});
  const by = E => {
    let r = 0,
      t = 0;
    for (let i = 0; i < N; i++) E.photoSet('u', null, 0, 4, 'k4').shown.forEach(x => ((t += 1), (r += x.f === 'r' ? 1 : 0)));
    return r / t;
  };
  const withRef = by(on(engine('fish', L, {th: 0.5, score: 0.05, ok: 1}))),
    without = by(on(engine('fish', L, {th: 0.5, score: 0.05, ok: 1}), {ref: false}));
  assert.ok(withRef > 0.2, `with the bonus: ${(100 * withRef).toFixed(1)}% (3 in 12)`);
  assert.ok(without < 0.16 && without > 0.05, `without: ${(100 * without).toFixed(1)}% (1 in 10)`);
});
