require('./slot.js').testGuard();
// Lane T3 of the response-time dimension (REE-406): the replay that judges the state with its time block
// (tools/studies/ree395/rewrite-pr6/timereplay.js). Made-up players, answers and models only (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert');
const C = require('../core.js');
const TR = require('../tools/studies/ree395/rewrite-pr6/timereplay.js');
const SRV = require('../tools/studies/ree395/switchon/served.js');
const fs = require('fs'),
  path = require('path');

const rng = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const normal = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());

// A made-up log in the replay's row layout: seconds (some blank), enlarging marks (some blank, read only in the live form),
// ranks, a typed question now and then.
const UNITS = ['Aa', 'Bb', 'Cc', 'Dd'];
const GEN = Object.fromEntries(UNITS.map(u => [u, {look: [], fam: ''}]));
function madeUpLog(n = 300, seed = 5, live = false) {
  const R = rng(seed),
    rows = [];
  for (let i = 0; i < n; i++) {
    const t = UNITS[Math.floor(R() * UNITS.length)],
      ok = R() < 0.75 ? 1 : 0,
      typed = i % 13 === 0,
      r = [
        'p' + (i % 3),
        1000 + i,
        t,
        ok ? t : UNITS.find(u => u !== t),
        ok,
        typed ? 'quiz|t' : i % 7 === 0 ? 'quiz|k2' : 'quiz',
        `${t}-${i % 4}.jpg`,
        null,
        null,
        '',
        typed ? '' : UNITS.join(' ')
      ];
    r[12] = i % 17 === 0 ? null : Math.round(Math.exp(1.3 + 0.5 * normal(R)) * 10) / 10;
    r[13] = live ? (i % 23 === 0 ? null : R() < 0.1 ? 1 : 0) : null;
    r[C.LOG_SUBJ] = 'coral';
    r[18] = live ? 'genus' : null;
    r[C.LOG_SC] = {d: Math.round((R() - 0.5) * 200) / 100, m: 0, i: 0};
    r[C.LOG_RID] = 'a' + i;
    for (let j = 0; j < r.length; j++) if (r[j] === undefined) r[j] = null;
    rows.push(r);
  }
  return rows;
}
const TIME = () => ({
  sigma: 0.48,
  cells: {'quiz:k4:1:genus': [1.25, 1.6], 'quiz:k2:1:genus': [1.1, null]},
  cell0: [1.32, 1.57],
  pace: [0.44, 0.0006],
  b: [{id: 'unit', sd: 0.135, nodes: {Bb: [0.1, 0.01], Cc: [-0.2, 0.02]}}],
  link: {R: 0, W: 0, X: 0}
});
const model = () => ({
  v: 'test',
  c: 0.5,
  p: {root: [1, 0.001], unit: [0.5, 0.002]},
  b: [{id: 'unit', sign: -1, sd: 0.6, q: 0, nodes: {Aa: [0.3, 0.05], Bb: [-0.2, 0.04]}}],
  t: TIME()
});
const opt = M => ({gen: GEN, state: {...C.stateOpt(M, {}), keys: r => ({unit: String(r[2])})}});

test('the state with and without its time block: every chance, ability and record byte the same but the pace, links at 0', () => {
  for (const live of [false, true]) {
    const rows = madeUpLog(300, 5, live),
      seen = [[], []];
    const run = (M, k) => C.replayProgress(rows, {...opt(M), onAnswer: (r, a) => seen[k].push([r[C.LOG_RID], a.e, a.th])});
    const a = run(model(), 0),
      b = run(TR.withoutTime(model()), 1);
    assert.ok(seen[0].length > 250);
    assert.deepStrictEqual(seen[0], seen[1]);
    Object.keys(a).forEach(p => {
      const {tp, zh, ...rest} = a[p].P[C.LEVEL];
      assert.ok(Array.isArray(tp), p + ': the pace kept');
      assert.deepStrictEqual({...a[p], P: {...a[p].P, [C.LEVEL]: rest}}, b[p]);
    });
  }
  assert.ok(!('t' in TR.withoutTime(model())) && 'b' in TR.withoutTime(model()));
});

test("the tool's pace is the core's, to the last digit, in both forms of the rows", () => {
  for (const live of [false, true]) {
    const rows = madeUpLog(300, 9, live);
    ['p0', 'p1', 'p2'].forEach(p => {
      const mine = rows.filter(r => r[0] === p),
        stepped = new Set(),
        o = opt(model()),
        K = o.state.keys;
      o.state.keys = r => (stepped.add(r), K(r));
      const P = C.replayProgress(mine, o)[p].P,
        T = TR.paceTrack(mine, stepped, model());
      assert.ok(T.at.size > 50, 'timed answers read');
      assert.deepStrictEqual(T.tp, P[C.LEVEL].tp, `${p} ${live ? 'live' : 'replay'}`);
      // an enlarged or typed answer's seconds are not read
      mine.forEach(r => (r[13] === 1 || r[5] === 'quiz|t') && assert.ok(!T.at.has(r)));
    });
  }
});

test("a test player's model is built the served way from the fold, its time block as served", () => {
  const fold = {
    c: 0.4,
    sd: {player: 0.9, pu: 0.45, fmt: 0.3, unit: 0.6, tiny: 0.001},
    nodes: {fmt: {k2: [0.5, 0.04]}, unit: {Aa: [0.2, 0.05]}, tiny: {x: [0, 0]}}
  };
  const served = {...model(), p: {root: [1, 0.0002], unit: [0.5, 0.001]}, pr: {new: [0.5, 1]}, sc: {t0: 0.6, k: 1}};
  const T = TIME();
  const M = TR.foldModel({baseOf: SRV.baseOf, timeOf: () => T}, served, fold, 'coral', null, {});
  assert.strictEqual(M.c, 0.4);
  assert.deepStrictEqual(M.p, {root: [0.9, 0.0002], unit: [0.45, 0.001]});
  assert.deepStrictEqual(
    M.b.map(L => L.id),
    ['fmt', 'unit'],
    'a level under the spread floor is left out'
  );
  assert.deepStrictEqual(M.t, T);
  assert.deepStrictEqual([M.pr, M.sc], [served.pr, served.sc]);
  // the photo memory's factor k: every mean and spread times k, as served.js serves it
  const mem = {subjects: {coral: {unshrunk: {k: 1.2, estimate: [0.001, 0.002, 0.5, 0.01]}}}};
  const Mk = TR.foldModel({baseOf: SRV.baseOf, timeOf: (t, k) => ({k})}, served, fold, 'coral', mem, {});
  assert.strictEqual(Mk.c, 0.48);
  assert.deepStrictEqual(Mk.p.photo, [0.5, 0.01]);
  assert.deepStrictEqual(Mk.t, {k: 1.2});
});

test('--served reads both tables and the rules of the chosen checkout, independently for each subject', t => {
  const root = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ree510-served-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  for (const file of ['core.js', 'tools/studies/ree395/switchon/served.js', 'tools/studies/ree395/rewrite-pr5/params.json']) {
    fs.mkdirSync(path.dirname(path.join(root, file)), {recursive: true});
    fs.copyFileSync(path.join(__dirname, '..', file), path.join(root, file));
  }
  const other = require(path.join(root, 'core.js')),
    dir = path.join(root, 'tools', 'sync', 'src'),
    first = {coral: {v: 'original', p: {}}, fish: {v: 'first', p: {}}},
    refit = {coral: {v: 'updated', p: {}}, fish: {v: 'second', p: {}}};
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(path.join(dir, 'statemodel.gs'), SRV.gsText(first));
  fs.writeFileSync(path.join(dir, 'staterefit.gs'), SRV.refitText(refit));
  for (const [s, sv] of [
    ['coral', 'updated'],
    ['fish', 'first']
  ])
    other.rvsOf(s).push({v: other.rvOf(s) + 1, state: true, sv});
  assert.deepStrictEqual(TR.replayInputs(root).models, {coral: refit.coral, fish: first.fish});
});

test('the time and guess studies keep the served scale and memory around the held-out fit', () => {
  const {SRV, models, mem, params} = TR.replayInputs(),
    fold = {c: 1, sd: {player: 1, pu: 0.5, unit: 0.6}, nodes: {unit: {Aa: [0.2, 0.05]}}};
  for (const s of ['coral', 'fish']) {
    const served = models[s],
      M = TR.foldModel(SRV, served, fold, s, mem, params);
    assert.strictEqual(M.c, served.sc.k, s + ': the fold scaled by the current factor');
    assert.strictEqual(M.p.root[1], served.p.root[1], s);
    assert.strictEqual(M.p.unit[1], served.p.unit[1], s);
    assert.deepStrictEqual(M.p.photo, served.p.photo, s);
    assert.deepStrictEqual(M.t, served.t, s);
    assert.deepStrictEqual(Object.keys(M.b.find(l => l.id === 'unit').nodes), ['Aa'], s + ': the fold keeps its own nodes');
  }
});

test("a format cell's mean over both outcomes; the subject's own where the fit holds none", () => {
  const TB = {cells: {a: [1, 2, 30, 10], b: [1.5, null, 40, 5]}, cell_default: [1.2, 1.8]};
  assert.strictEqual(TR.cellMean(TB, 'a'), 1.25);
  assert.strictEqual(TR.cellMean(TB, 'b'), (40 * 1.5 + 5 * 1.8) / 45);
  assert.strictEqual(TR.cellMean(TB, 'none'), (70 * 1.2 + 15 * 1.8) / 85);
});

test('the thirds of the time: a planted slowness that misses is read in the slow third, for every player', () => {
  const R = rng(3),
    xs = [];
  for (let i = 0; i < 900; i++) {
    const z = normal(R) * 0.6,
      e = 0.75,
      y = R() < e - 0.15 * z ? 1 : 0,
      pred = Object.fromEntries([...TR.ARMS, 'logged', 'sheet'].map(a => [a, e]));
    xs.push({p: 'p' + (i % 6), y, z, pred});
  }
  const T = TR.thirds(xs, x => x.z);
  assert.ok(T.cuts[0] < 0 && T.cuts[1] > 0);
  assert.ok(T.rows.fast.time.device > 0.05 && T.rows.slow.time.device < -0.05);
  assert.strictEqual(T.rows.slow.time.lower, 6);
  assert.ok(T.slope.time.mean < 0 && T.slope.time.worse === 6);
});
