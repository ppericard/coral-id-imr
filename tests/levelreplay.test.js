require('./slot.js').testGuard();
// REE-414 step 1, the level replay's tool (tools/studies/ree414/replay.js; docs/reviews/2026-12-09-ree414-level-replay.md):
// its pieces on made-up cases and the real served models. Made-up players only; nothing leaves this process and nothing
// reads the sheet (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const L = require('../tools/studies/ree414/replay.js');

const ROOT = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const MODELS = L.context(50, 100).models;
const asked = s => C.stateModelsAsk({[s]: MODELS[s]}, C.idAsk(C.idForm('')))[s];

test("the level, perimeter and low-coverage replays can score with each subject's current rules", () => {
  for (const s of ['coral', 'fish', 'seaslug']) {
    const rv = C.rvOf(s);
    assert.strictEqual(MODELS[s].v, C.stateSv(s, rv), s);
    assert.ok(C.stateFor(s, rv, {[s]: asked(s)}, {}), s);
  }
});

test("the frozen tree arm reads an unseen photo's descriptors as the replay does", () => {
  const M = asked('fish'),
    photo = {f: 'unseen.jpg', e: 5},
    unit = Object.keys(M.b.find(l => l.id === 'unit').nodes)[0],
    opt = C.stateOpt(M, C.statePhotoMap([[photo]])),
    row = ['P1', 1000, unit, unit, 1, 'quiz', photo.f, null, null, '', unit + ' other'],
    st = C.stateQuestion(M, unit, C.fmtOf('quiz', 2), [photo], ''),
    expected = C.statePredict({}, st, unit, '', 2, [unit, 'other']);
  assert.strictEqual(L.arms({}, row, {M, vu: M.p.unit[0] ** 2}, opt).tree, expected.e);
});

test('replay.js: the seeded draws repeat and are standard normals', () => {
  const a = L.normals(4000, L.rng(5)),
    b = L.normals(4000, L.rng(5));
  assert.deepStrictEqual([...a], [...b]);
  const m = a.reduce((s, x) => s + x, 0) / a.length,
    v = a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length;
  assert.ok(Math.abs(m) < 0.05 && Math.abs(v - 1) < 0.08, `mean ${m}, variance ${v}`);
});

test('replay.js: the reference cells weigh 1 in both weightings, per subject', () => {
  [
    ['coral', 'data.json'],
    ['fish', 'fish.json']
  ].forEach(([s, f]) => {
    const doc = read(f),
      S = C.subjectOf(s),
      gen = S.replayed.gen(doc),
      U = s === 'coral' ? C.gameOf(doc) : Object.keys(gen).filter(k => k.startsWith('f:')),
      cells = L.cellsOf(s, U, asked(s), gen, doc);
    ['leaf', 'fork'].forEach(w => {
      const sum = cells[w].reduce((a, c) => a + c.w, 0);
      assert.ok(Math.abs(sum - 1) < 1e-9, `${s} ${w}: ${sum}`);
      assert.deepStrictEqual([...new Set(cells[w].map(c => c.u))].sort(), [...U].sort(), `${s} ${w}: every unit has weight`);
    });
    // per unit, leaf weighting gives every unit 1 / |U|
    U.forEach(u => {
      const w = cells.leaf.filter(c => c.u === u).reduce((a, c) => a + c.w, 0);
      assert.ok(Math.abs(w - 1 / U.length) < 1e-9);
    });
    assert.strictEqual(cells.deep, s === 'coral', 'only the corals have parts below the unit');
  });
});

test('replay.js: a player with no unit evidence reads back at its root; a better deviation reads higher', () => {
  const s = 'coral',
    doc = read('data.json'),
    gen = C.subjectOf(s).replayed.gen(doc),
    U = C.gameOf(doc),
    M = asked(s),
    cells = L.cellsOf(s, U, M, gen, doc),
    SP = [...new Set([...cells.leaf, ...cells.fork].map(c => c.sp).filter(Boolean))].sort(),
    K = 200,
    Z = {
      K,
      z0: L.normals(K, L.rng(1)),
      z1: L.normals(K * U.length, L.rng(2)),
      z2: L.normals(K * U.length, L.rng(3)),
      z3: L.normals(K * SP.length, L.rng(4))
    },
    R = L.refModel(M, cells, U, SP, Z),
    a = M.c + 0.3;
  ['leaf', 'fork'].forEach(w => {
    const d = R.draws([a, 0], () => [0, R.vu], w),
      S = d.reduce((x, y) => x + y, 0) / d.length;
    assert.ok(Math.abs(R.toPts(S, w) - R.pts(a)) < 1, `${w}: ${R.toPts(S, w)} against ${R.pts(a)}`);
    const up = R.draws([a, 0], () => [0.5, R.vu], w).reduce((x, y) => x + y, 0) / K;
    assert.ok(up > S, `${w}: a deviation of +0.5 on every unit raises the score`);
  });
  // the root's points are core.js eloShow's, to the rounding
  assert.strictEqual(Math.round(R.pts(a)), C.eloShow(C.stateLv(C.stateSc(M), a), C.stateSc(M)));
});

test('replay.js: the later ability is recovered from made-up answers', () => {
  const truth = 1.4,
    R = L.rng(9),
    xs = [];
  for (let i = 0; i < 4000; i++) {
    const eta = -1 + 2 * R(),
      p = 0.25 + 0.75 * (1 / (1 + Math.exp(-(truth + eta) / Math.sqrt(1 + C.ST_LN * 0.3))));
    xs.push({y: R() < p ? 1 : 0, eta, V: 0.3, g: 0.25, R: 1, w: 1});
  }
  const th = L.later(xs, 0, 1);
  assert.ok(Math.abs(th - truth) < 0.15, `recovered ${th}`);
});

// One scale: a model whose centre is +1 and whose every pooled difficulty eta is -1 gives every chance unchanged and
// every ability +1 (the player's root included). Nothing stored for comparison across devices may move.
test('replay.js: a centre +1 and every eta -1 leave every compared score, outcome, width and order unchanged', () => {
  const s = 'coral',
    doc = read('data.json'),
    gen = C.subjectOf(s).replayed.gen(doc),
    U = C.gameOf(doc),
    M0 = asked(s),
    LU = M0.b.find(b => b.id === 'unit'),
    // every unit with a node of its own in both models, so the shift reaches each one
    full = {
      ...M0,
      b: M0.b.map(b => (b === LU ? {...b, nodes: Object.fromEntries(U.map(u => [u, LU.nodes[u] || [0, LU.sd * LU.sd]]))} : b))
    },
    // the unit level counts against (sign -1): a node +1 is an eta -1
    shifted = {
      ...full,
      c: full.c + 1,
      b: full.b.map(b =>
        b.id === 'unit' ? {...b, nodes: Object.fromEntries(Object.entries(b.nodes).map(([k, [m, v]]) => [k, [m + 1, v]]))} : b
      )
    },
    cells = L.cellsOf(s, U, full, gen, doc),
    SP = [...new Set([...cells.leaf, ...cells.fork].map(c => c.sp).filter(Boolean))].sort(),
    K = 100,
    Z = {
      K,
      z0: L.normals(K, L.rng(1)),
      z1: L.normals(K * U.length, L.rng(2)),
      z2: L.normals(K * U.length, L.rng(3)),
      z3: L.normals(K * SP.length, L.rng(4))
    },
    A = L.refModel(full, cells, U, SP, Z),
    B = L.refModel(shifted, cells, U, SP, Z),
    wOf = U.map(() => 1 / U.length),
    // three made-up devices: their root and a few units of their own
    devs = [
      [0.2, 0.05, {Acropora: [0.4, 0.1], Porites: [-0.3, 0.2]}],
      [0.9, 0.02, {Pocillopora: [0.1, 0.05]}],
      [0.5, 0.2, {}]
    ],
    rec = ([m, v, units], d) => ({
      [C.LEVEL]: {st: [m + d, v], ok: 30, ko: 10},
      ...Object.fromEntries(Object.entries(units).map(([u, st]) => [u, {st}]))
    }),
    near = (x, y, what) => assert.ok(Math.abs(x - y) < 1e-9, `${what}: ${x} against ${y}`);
  const zs = devs.map(d => [L.snap(rec(d, 0), A, U, wOf), L.snap(rec(d, 1), B, U, wOf)]);
  zs.forEach(([a, b], i) => {
    near(a.rootS, b.rootS, `device ${i} rootS`);
    near(a.rootWS, b.rootWS, `device ${i} rootWS`);
    near(a.AS, b.AS, `device ${i} AS`);
    near(a.LBS, b.LBS, `device ${i} LBS`);
    ['leaf', 'fork'].forEach(w => {
      near(a[w].S, b[w].S, `device ${i} ${w} S`);
      near(a[w].WS, b[w].WS, `device ${i} ${w} WS`);
      assert.ok(Math.abs(a[w].pts - b[w].pts) < 1e-6, `device ${i} ${w}: the points shown do not move either`);
    });
  });
  // every pair's order on every compared score is the same
  ['rootS', 'AS', 'LBS', z => z.leaf.S].forEach(k => {
    const f = typeof k === 'function' ? k : z => z[k],
      oa = zs.map(([a]) => f(a)),
      ob = zs.map(([, b]) => f(b));
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) assert.strictEqual(Math.sign(oa[i] - oa[j]), Math.sign(ob[i] - ob[j]));
  });
  // the later outcome: the same answers, every eta -1 under the shifted model
  const R = L.rng(21),
    xs = Array.from({length: 300}, () => ({y: R() < 0.7 ? 1 : 0, eta: -0.5 + R(), V: 0.4, g: 0.25, R: 1, w: 0.5 + R()})),
    la = L.laterS(xs, A),
    lb = L.laterS(
      xs.map(x => ({...x, eta: x.eta - 1})),
      B
    );
  assert.ok(Math.abs(la - lb) < 1e-6, `the later outcome on the one scale: ${la} against ${lb}`);
  assert.ok(
    Math.abs(
      L.later(xs, full.c, 1) +
        1 -
        L.later(
          xs.map(x => ({...x, eta: x.eta - 1})),
          full.c + 1,
          1
        )
    ) < 1e-6,
    'the raw later ability moves by 1'
  );
});

// The perimeters study (tools/studies/ree414/perimeters.js; docs/reviews/2026-12-10-ree414-perimeters.md).
test('perimeters.js: the perimeters come from the data, nested, none empty', () => {
  const PM = require('../tools/studies/ree414/perimeters.js'),
    data = read('data.json'),
    fish = read('fish.json'),
    U0c = C.gameOf(data),
    U0f = Object.keys(C.subjectOf('fish').replayed.gen(fish)).filter(k => k.startsWith('f:')),
    pick = (s, doc, U0) =>
      Object.fromEntries(
        PM.perimetersOf(s).map(p => {
          const units = new Set(p.units(s, doc, U0));
          return [p.id, U0.filter(u => units.has(u))];
        })
      );
  const c = pick('coral', data, U0c),
    f = pick('fish', fish, U0f);
  assert.deepStrictEqual(c.imr, C.slateOf(data), 'the IMR corals are the slate');
  assert.ok(c.all.length === U0c.length && C.BONUS.every(g => c.all.includes(g) && !c.imr.includes(g)), 'all corals add the bonus genera');
  assert.ok(
    f.c1.length > 0 && f.c1.every(u => f.c12.includes(u)) && f.c12.every(u => f.all.includes(u)),
    'circle 1 within circles 1-2 within all'
  );
  assert.ok(f.c1.length < f.c12.length && f.c12.length < f.all.length);
  assert.deepStrictEqual(PM.perimetersOf('seaslug'), []);
});

test('replay.js: Spearman on small cases by hand', () => {
  assert.strictEqual(L.spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1);
  assert.strictEqual(L.spearman([1, 2, 3, 4], [4, 3, 2, 1]), -1);
  assert.strictEqual(L.spearman([1, 2], [2, 1]), null, 'under three values: nothing');
  assert.strictEqual(L.spearman([1, 1, 1], [1, 2, 3]), null, 'no spread: nothing');
  assert.ok(Math.abs(L.spearman([1, 2, 3, 4], [1, 3, 2, 4]) - 0.8) < 1e-12);
});

// The low-coverage study (tools/studies/ree414/lowcov.js; docs/reviews/2026-12-10-ree414-low-coverage.md).
test('lowcov.js: S over the opened units, and with the inherited part widened, on a made-up device', () => {
  const LC = require('../tools/studies/ree414/lowcov.js'),
    s = 'fish',
    doc = read('fish.json'),
    gen = C.subjectOf(s).replayed.gen(doc),
    U = Object.keys(gen).filter(k => k.startsWith('f:')),
    M = asked(s),
    cells = L.cellsOf(s, U, M, gen, doc),
    K = 200,
    Z = {
      K,
      z0: L.normals(K, L.rng(1)),
      z1: L.normals(K * U.length, L.rng(2)),
      z2: L.normals(K * U.length, L.rng(3)),
      z3: L.normals(1, L.rng(4))
    },
    R = L.refModel(M, cells, U, [], Z),
    // a device strong on its 3 opened families, the rest unopened
    P = {[C.LEVEL]: {st: [M.c, 0.05], ok: 50, ko: 10}, [U[0]]: {st: [1, 0.05]}, [U[1]]: {st: [1, 0.05]}, [U[2]]: {st: [1, 0.05]}};
  const base = LC.sOf(P, R, U),
    wide = LC.sOf(P, R, U, {vAdd: 1}),
    open = LC.sOf(P, R, U, {open: true});
  assert.strictEqual(base.met, 3);
  assert.ok(open.S > base.S, 'over the opened units alone, the strong families weigh everything');
  assert.ok(wide.WS >= base.WS, 'a wider inherited part never narrows the width');
  assert.ok(wide.WS - base.WS < 2, 'and, drawn unit by unit, it widens it little: the per-unit widening averages out');
  assert.strictEqual(LC.sOf({[C.LEVEL]: {st: [M.c, 0.05]}}, R, U, {open: true}), null, 'no unit opened: no level on opened units');
});
