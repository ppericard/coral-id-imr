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
const SRV = require('../tools/studies/ree395/switchon/served.js');

const ROOT = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const MODELS = SRV.build();
const asked = s => C.stateModelsAsk({[s]: MODELS[s]}, C.idAsk(C.idForm('')))[s];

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
