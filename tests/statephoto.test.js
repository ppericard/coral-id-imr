require('./slot.js').testGuard();
// The photo node of the player state and its descriptor prior (REE-494; docs/reviews/2026-12-11-photo-prior-part.md),
// built switched off: a question names the photos it shows as one pooled node and carries their descriptors; a level
// with a descriptor prior starts a photo it holds no node for at what its descriptors give, centred on the unit asked;
// the game's question and a replay's row read the same; and no served model carries such a level, so no score moves.
// Made-up photos, units and models only (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path');
const C = require('../core.js'),
  {load, modelAlone} = require('./load.js'),
  SV = require(path.join('..', 'tools', 'studies', 'ree395', 'switchon', 'served.js'));

const U = 'fish:family:Made',
  EASY = {f: 'easy.jpg', o: 'https://www.inaturalist.org/observations/1', t: 'Aaa bbb', e: 5, jt: 'p1g0sl1'},
  HARD = {f: 'hard.jpg', o: 'https://www.inaturalist.org/observations/2', t: 'Aaa bbb', e: 1, jt: 'o0d2bs1jw', cr: [0, 0, 1, 1]},
  BARE = {f: 'bare.jpg', t: 'Aaa bbb'};
// A model whose every spread is 0, so a typed question's chance is the logistic of the sum of its parts.
const model = L => ({v: 'made-up', c: 1, p: {root: [0, 0], unit: [0, 0]}, b: L ? [L] : []});
const W = {ease: 0.5, 'pose=o': 0.2, 'size=s': 0.1},
  CENTRE = 0.5 * -3 + 0.2 * 0.5, // the weights times the unit's mean descriptors: a mean ease of 3, half its photos oblique
  LEVEL = {id: 'photo', sign: -1, sd: 0, q: 0, nodes: {}, w: W, c: {[U]: CENTRE}};
const logit = p => Math.log(p / (1 - p));
// The sum of a typed question's parts under model M (no guess, no spread: the chance is its logistic).
const eta = (M, seen, t = U) => logit(C.statePredict({}, C.stateQuestion(M, t, 'typed', seen, ''), t, '', NaN, []).e);
const near = (a, b, d = 1e-3) => Math.abs(a - b) < d;

test('the photos shown are one pooled node: a photo alone itself, a set together one node, whatever the order', () => {
  assert.strictEqual(C.stateKeys(U, 'k4', [], ['b.jpg']).photo, 'b.jpg');
  assert.strictEqual(C.stateKeys(U, 'k4', [], ['b.jpg', 'a.jpg']).photo, 'a.jpg b.jpg');
  assert.strictEqual(C.stateKeys(U, 'k4', [], ['a.jpg', 'b.jpg']).photo, 'a.jpg b.jpg');
  assert.ok(!('photo' in C.stateKeys(U, 'k4', [], [])) && !('photo' in C.stateKeys(U, 'k4', [])), 'no photo shown: no node');
  assert.strictEqual(C.stateQuestion(model(), U, 'k4', [HARD, EASY], '').keys.photo, 'easy.jpg hard.jpg');
});

test("a photo's descriptors come from its record: the ease, a column per value of its tags, its view, its quality, its crop", () => {
  assert.deepStrictEqual(C.statePhotoDesc(EASY), {
    ease: -5,
    'pose=p': 1,
    'whole=1': 1,
    'light=g': 1,
    'colour=0': 1,
    'clarity=s': 1,
    'size=l': 1,
    'count=1': 1,
    cropped: 0
  });
  const h = C.statePhotoDesc(HARD);
  assert.deepStrictEqual(
    [h.ease, h['pose=o'], h['whole=0'], h['colour=2'], h['clarity=b'], h['size=s'], h.cropped],
    [-1, 1, 1, 1, 1, 1, 1]
  );
  assert.ok(!Object.keys(h).some(k => /=j|=w$/.test(k)), 'the flags past the seven tags are no descriptor');
  assert.deepStrictEqual(C.statePhotoDesc({f: 'c.jpg', vw: 'macro', ql: 2}), {'view=macro': 1, 'quality=2': 1, cropped: 0});
  for (const p of [BARE, null, {f: 'x', e: 9, jt: 'p1'}, {f: 'y', cr: [0, 0, 1, 1]}])
    assert.deepStrictEqual(C.statePhotoDesc(p), {}, JSON.stringify(p));
});

test('a question takes the mean of its photos, and a photo that describes nothing counts 0', () => {
  const one = C.stateDesc([HARD]);
  assert.deepStrictEqual([one.k, one.z.ease, one.z['pose=o']], [1, -1, 1]);
  const two = C.stateDesc([HARD, EASY]);
  assert.deepStrictEqual([two.k, two.z.ease, two.z['pose=o'], two.z['pose=p']], [1, -3, 0.5, 0.5]);
  const half = C.stateDesc([HARD, BARE]);
  assert.deepStrictEqual([half.k, half.z.ease, half.z.cropped], [0.5, -0.5, 0.5]);
  assert.deepStrictEqual(C.stateDesc([BARE]), {z: {}, k: 0});
  assert.deepStrictEqual(C.stateDesc([]), {z: {}, k: 0});
  // a question carries them only under a model one of whose levels reads them
  assert.deepStrictEqual(C.stateQuestion(model(LEVEL), U, 'k4', [HARD, EASY], '').desc, two);
  assert.ok(!('desc' in C.stateQuestion(model(), U, 'k4', [HARD, EASY], '')));
  assert.ok(!('desc' in C.stateOpt(model(), {})) && 'desc' in C.stateOpt(model(LEVEL), {}));
});

test('a level with a descriptor prior: a photo no node holds starts at what its descriptors give, centred on its unit', () => {
  const none = model(),
    M = model(LEVEL);
  // the photo judged hard is predicted harder than its unit, the easy one easier, by the weights on their descriptors
  // less the unit's centre: a difficulty, counted against
  const hard = 0.5 * -1 + 0.2 * 1 + 0.1 * 1 - CENTRE,
    easy = 0.5 * -5 - CENTRE;
  assert.ok(near(eta(M, [HARD]) - eta(none, [HARD]), -hard), 'hard');
  assert.ok(near(eta(M, [EASY]) - eta(none, [EASY]), -easy), 'easy');
  assert.ok(hard > 0 && easy < 0);
  // several photos: the mean of their descriptors
  assert.ok(near(eta(M, [HARD, EASY]) - eta(none, [HARD, EASY]), -(hard + easy) / 2));
  // a photo that describes nothing falls back to its unit; beside a described one, it counts for its share
  assert.ok(near(eta(M, [BARE]), eta(none, [BARE])));
  assert.ok(near(eta(M, [HARD, BARE]) - eta(none, [HARD, BARE]), -hard / 2));
  // a unit the level holds no centre for: the descriptors alone
  assert.ok(near(eta(M, [HARD], 'fish:family:Other') - eta(none, [HARD], 'fish:family:Other'), -(hard + CENTRE)));
  // a node the level holds is read as served: the answers moved it from its prior
  const held = model({...LEVEL, nodes: {'hard.jpg': [0.7, 0]}});
  assert.ok(near(eta(held, [HARD]) - eta(none, [HARD]), -0.7));
  assert.ok(near(eta(held, [EASY]) - eta(none, [EASY]), -easy), 'the others keep their prior');
  // a level without weights starts every node at its parent's value, as before
  assert.ok(near(eta(model({...LEVEL, w: undefined, c: undefined}), [HARD]), eta(none, [HARD]), 1e-12));
  // the prior is read, never written: a device reads the pooled side as served
  const before = JSON.stringify(M);
  C.scoreAnswer({}, C.scoreIn({t: U, c: U, ok: false, k: 4, chs: [], d0: 0, st: C.stateQuestion(M, U, 'k4', [HARD], '')}));
  assert.strictEqual(JSON.stringify(M), before);
});

test("a replay's row reads what the game's question reads: the node, the descriptors, the prior", () => {
  const pm = C.statePhotoMap([{photos: {t01: [EASY, HARD, BARE]}}]);
  assert.deepStrictEqual(pm['hard.jpg'], ['', 'i2', {e: 1, jt: 'o0d2bs1jw', cr: 1}]);
  assert.deepStrictEqual(pm['bare.jpg'], ['', ''], 'a record without a descriptor keeps its two entries');
  const M = model(LEVEL),
    o = C.stateOpt(M, pm),
    row = [];
  row[2] = U;
  row[5] = 'quiz';
  row[10] = 'A B C D';
  for (const seen of [[HARD], [EASY, HARD], [HARD, BARE], [BARE]]) {
    row[6] = seen.map(p => p.f).join(' ');
    const q = C.stateQuestion(M, U, 'k4', seen, '');
    assert.strictEqual(o.keys(row).photo, q.keys.photo, row[6]);
    assert.deepStrictEqual(o.desc(row), q.desc, row[6]);
  }
  row[6] = 'gone.jpg';
  assert.deepStrictEqual(o.desc(row), {z: {}, k: 0}, 'a photo no record holds describes nothing');
});

test('switched off: no served model holds the level, and the new inputs move no score under the served models', () => {
  const served = SV.build();
  for (const s of Object.keys(served)) {
    assert.ok(!(served[s].b || []).some(L => L.id === 'photo' || L.w || L.c), s + ': no photo level, no descriptor prior');
    const unit = (served[s].b.find(L => L.id === 'unit') || {nodes: {}}).nodes,
      t = Object.keys(unit)[0] || U,
      run = seen => {
        const P = {};
        const st = C.stateQuestion(served[s], t, 'k4', seen, '');
        const r = C.scoreAnswer(P, C.scoreIn({t, c: t, ok: true, k: 4, chs: [], d0: 0, st}));
        return JSON.stringify([P, r]);
      };
    // the same photo with and without its descriptor fields: the same score, to the byte
    assert.strictEqual(run([HARD]), run([{f: HARD.f, o: HARD.o, t: HARD.t}]), s);
  }
});

test('served.js photoOf: only what the fit switched on, the nodes at their prior plus their effect, on the subject scale', () => {
  const B = (desc, photo) => ({
    levels: [
      {id: 'desc', on: desc, weights: {ease: [0.4, 0.1]}, ...(desc ? {weights_joint: {ease: [0.5, 0.1], 'pose=o': [0.2, 0.1]}} : {})},
      {id: 'photo', on: photo, ...(photo ? {tau_joint: 0.3, nodes: {'hard.jpg': [0.25, 0.04, 3]}} : {})}
    ]
  });
  const X = {c: {[U]: CENTRE}, prior: key => (key === 'hard.jpg' ? 1.1 : 0)};
  assert.strictEqual(SV.photoOf(B(false, false), 1, X), null);
  // the prior alone: its weights and each unit's centre, no node and no spread of its own
  assert.deepStrictEqual(SV.photoOf(B(true, false), 1, X), {
    id: 'photo',
    sign: -1,
    sd: 0,
    q: 0,
    nodes: {},
    w: {ease: 0.5, 'pose=o': 0.2},
    c: {[U]: CENTRE}
  });
  // both: a node is its prior plus its fitted effect; k scales every logit, a variance by its square
  assert.deepStrictEqual(SV.photoOf(B(true, true), 2, X), {
    id: 'photo',
    sign: -1,
    sd: 0.6,
    q: 0,
    nodes: {'hard.jpg': [2.7, 0.16]},
    w: {ease: 1, 'pose=o': 0.4},
    c: {[U]: 2 * CENTRE}
  });
  // the photo's own part without the prior: step 3's form, around 0
  assert.deepStrictEqual(SV.photoOf(B(false, true), 1, X), {id: 'photo', sign: -1, sd: 0.3, q: 0, nodes: {'hard.jpg': [0.25, 0.04]}});
  // the core reads what the generator writes: the node as served, the other photos at their prior
  const sure = B(true, true);
  sure.levels[1].nodes['hard.jpg'][1] = 0;
  const M = model(SV.photoOf(sure, 1, X));
  assert.ok(near(eta(M, [HARD]) - eta(model(), [HARD]), -1.35));
  // a photo the level holds no node for keeps the level's spread as its uncertainty, which the chance folds in
  const unsure = Math.sqrt(1 + C.ST_LN * 0.3 * 0.3);
  assert.ok(near(eta(M, [EASY]) * unsure - eta(model(), [EASY]), -(0.5 * -5 - CENTRE)));
});

test("the game's question (model.js stateQ) hands the state the photo node and the descriptors", () => {
  const M = model(LEVEL);
  const {app} = load(['model.js'], {stubs: {...modelAlone(), stateM: () => M, startOf: () => null, startEff: () => ''}});
  const st = app.stateQ({t: U, mq: 'quiz', chs: ['a', 'b', 'c', 'd'], seen: [HARD, EASY]});
  assert.strictEqual(st.keys.photo, 'easy.jpg hard.jpg');
  assert.deepStrictEqual(st.desc, C.stateDesc([HARD, EASY]));
  assert.strictEqual(st.M, M);
});
