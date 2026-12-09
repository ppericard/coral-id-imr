require('./slot.js').testGuard();
// REE-407's study tool (tools/studies/ree395/learned/learned.js; docs/reviews/2026-12-08-learned-level.md): the estimate
// it reads off the player state, the rules it compares, the model's own world, and its committed aggregates. Made-up
// players and models only (rules D1, D2): nothing here reads the answer log.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  {execFileSync} = require('child_process');
const C = require('../core.js');
const L = require('../tools/studies/ree395/learned/learned.js');
const TOOL = path.join(__dirname, '..', 'tools', 'studies', 'ree395', 'learned');
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} ${a} vs ${b}`);
const sig = x => 1 / (1 + Math.exp(-x));
// A made-up model in the shape core.js stateParts reads: a unit level, a species level, a photo memory or none.
const model = photo => ({
  c: 1,
  p: {root: [1, 0], unit: [0.5, 0], ...(photo ? {photo: [photo, 0]} : {})},
  b: [
    {id: 'unit', sign: -1, sd: 0.7, q: 0, nodes: {u1: [0.4, 0.04]}},
    {id: 'species', sign: -1, sd: 0.9, q: 0, nodes: {}}
  ]
});

test('the estimate of a unit never answered is the chance the state gives it, by hand', () => {
  const M = model(0),
    e = L.estimate(M, {}, 'U1', undefined, 'u1');
  // the root 1 with variance 1, the unit 0 with 0.25, the node 0.4 with 0.04, counted against
  close(e.m, 0.6, 1e-12, 'the sum');
  close(e.V, 1.29, 1e-12, 'the uncertainty');
  close(e.E, sig(0.6 / Math.sqrt(1 + (Math.PI / 8) * 1.29)), 1e-12, 'the chance');
  close(e.E, C.stateChance(0.6, 1.29, 0, 1), 1e-12, "the core's own chance");
  // the own-answers part starts where the state starts a new player, so the two readings agree before any answer
  close(e.Eown, e.E, 1e-12, 'own answers, before any');
  // the species spread folded in lowers a chance above a half; the hardest tenth lowers it more
  assert.ok(e.Eany < e.E && e.Ehard < e.Eany, 'any species, then the hardest tenth');
  close(e.Ehard, C.stateChance(0.6 - L.HARD_Z * 0.9, 1.29, 0, 1), 1e-12, 'the hardest tenth');
  assert.strictEqual(L.estimate({...M, b: [M.b[0]]}, {}, 'U1', undefined, 'u1').Ehard, null, 'no species level: no hardest tenth');
});

test('a photo memory adds what a photo never met leaves unknown, and no answer on the unit removes it', () => {
  const M = model(1),
    e = L.estimate(M, {}, 'U1', undefined, 'u1'),
    e0 = L.estimate(model(0), {}, 'U1', undefined, 'u1');
  close(e.V - e0.V, 1, 1e-12, "the memory's spread, squared");
  assert.ok(e.E < e0.E, 'the same level reads lower on a photo never met');
  // the certainty counts only what answers can still settle: the player's parts and the node
  close(e.Vk, 1.29, 1e-12, 'what is still unknown');
  close(e.z90, (0.6 - Math.log(9) * Math.sqrt(1 + Math.PI / 8)) / Math.sqrt(1.29), 1e-12, 'the distance to the 0.90 bar');
});

test('the rules nest: a higher bar, then a higher certainty, holds on fewer states', () => {
  const M = model(0);
  let last = [];
  for (const root of [4, 3.2, 2.4, 1.6, 0.8]) {
    const P = {[C.LEVEL]: {st: [root, 0.05]}, U1: {st: [0, 0.05]}},
      on = L.holds(L.estimate(M, P, 'U1', undefined, 'u1', [root, 0.1]));
    [
      ['P95', 'P90'],
      ['P90', 'P80'],
      ['O95', 'O90'],
      ['O90', 'O80'],
      ['C95@95', 'C90@95'],
      ['C95@90', 'C90@90'],
      ['C90@95', 'C90@90']
    ].forEach(([strict, lax]) => assert.ok(!on.includes(strict) || on.includes(lax), `${strict} without ${lax} at ${root}`));
    if (last.length)
      assert.ok(
        on.every(r => last.includes(r)),
        'a lower level holds nothing more'
      );
    last = on;
  }
  assert.ok(
    L.holds(L.estimate(M, {[C.LEVEL]: {st: [8, 0.01]}, U1: {st: [0, 0.01]}}, 'U1', undefined, 'u1', [8, 0.02])).length === L.RULES.length,
    'a level far above every bar'
  );
  assert.deepStrictEqual(L.holds(L.estimate(M, {}, 'U1', undefined, 'u1')), [], 'a new player holds none');
  assert.deepStrictEqual(Object.keys(L.BAR_OF).sort(), L.RULES.map(r => r[0]).sort(), 'every rule has its bar');
});

test("the own-answers part moves with the unit's answers only, and leaves the state's records alone", () => {
  const M = model(1),
    P = {[C.LEVEL]: {st: [2, 0.2], ok: 5, ko: 0}, U1: {st: [0.1, 0.2]}},
    before = JSON.stringify(P),
    own = L.ownStart(M),
    st = {M, keys: {unit: 'u1'}, ph: ['p1'], fix: false};
  assert.deepStrictEqual(own, [1, 1.25], 'the pooled mean, a level and a unit together');
  L.ownStep(own, M, P, 'U1', undefined, st, true, 0.25, 1);
  assert.ok(own[0] > 1 && own[1] < 1.25, 'a right answer raises it and settles it');
  assert.strictEqual(JSON.stringify(P), before, "the state's records are read, never written");
  assert.deepStrictEqual(M.b[0].nodes.u1, [0.4, 0.04], 'the pooled node is counted, never moved');
  const up = own[0];
  L.ownStep(own, M, P, 'U1', undefined, st, false, 0.25, 1);
  assert.ok(own[0] < up, 'a miss lowers it');
  // the state's level says 2; the own-answers reading does not borrow it
  const e = L.estimate(M, P, 'U1', undefined, 'u1', own);
  assert.ok(e.Eown < e.E, 'a strong level is not the unit earned');
});

test('the level that gives a chance on a typical specimen: exact without a memory, close to the state with one', () => {
  close(L.levelFor(0.9, 0), Math.log(9), 1e-9, 'no memory');
  const r = L.levelFor(0.9, 1);
  assert.ok(r > Math.log(9), 'a memory asks a higher level for the same chance');
  close(C.stateChance(r, 1, 0, 1), 0.9, 0.01, "the state's approximation of the same average");
});

test("the model's own world: a settled strong level passes at once, a weak one never, and more answers never take an award back", () => {
  const M = model(1),
    W = {rootVar: 0.05, nodeVar: 0.05, speciesShare: 0.5, speciesVar: 0.05, mix: [[0.25, null]]},
    T = L.world(M, W, {runs: 60, max: 60, q: [0.6, 0.98], within: [10, 30, 60], seed: 7});
  const of = (q, id) => T.find(t => t.q === q).rules.find(r => r.rule === id);
  assert.strictEqual(of(0.98, 'P90').atOnce, 1, 'a level at 0.98 holds the 0.90 bar before any answer on the unit');
  assert.strictEqual(of(0.98, 'O90').atOnce, 0, 'its own answers do not, before any');
  assert.strictEqual(of(0.6, 'P95').within[2], 0, 'a player at 0.60 never passes 0.95');
  assert.strictEqual(of(0.6, 'C90@90').within[2], 0, 'nor a 0.90 bar with a certainty');
  T.forEach(t => t.rules.forEach(r => assert.ok(r.within[0] <= r.within[1] && r.within[1] <= r.within[2], `${t.q} ${r.rule}`)));
  // the same seed gives the same table
  assert.deepStrictEqual(L.world(M, W, {runs: 60, max: 60, q: [0.6, 0.98], within: [10, 30, 60], seed: 7}), T);
});

test('the guess-corrected right rate and the cells over players', () => {
  close(L.know({y: 1, g: 0.25}), 1, 1e-12);
  close(L.know({y: 0, g: 0.25}), -1 / 3, 1e-12);
  const xs = [];
  for (let p = 0; p < 6; p++) for (let i = 0; i < 12; i++) xs.push({p: 'P' + p, y: i < 9 ? 1 : 0, g: 0.25, e: 0.7});
  const c = L.cell(xs);
  close(c.right, 0.75, 1e-9);
  close(c.know, 2 / 3, 1e-4);
  assert.strictEqual(c.players, 6);
  close(c.surprise.mean, 0.05, 1e-9, 'right minus expected, the mean of the players');
  assert.strictEqual(c.surprise.above, 6);
  assert.strictEqual(c.surprise.p, 0.0313, 'six players on one side: 2 of 64 patterns');
  assert.strictEqual(L.over(xs.slice(0, 30), x => x.y).players, 2, 'a player informs a cell from 10 answers');
  assert.strictEqual(L.over(xs.slice(0, 30), x => x.y).p, undefined, 'under five players: no test');
});

test('results.json: written under the tool rules, aggregates only', () => {
  const out = execFileSync(process.execPath, [path.join(TOOL, 'learned.js'), '--check'], {encoding: 'utf8'});
  assert.match(out, /written under these rules/);
  const R = JSON.parse(fs.readFileSync(path.join(TOOL, 'results.json'), 'utf8')),
    src = JSON.stringify(R);
  assert.deepStrictEqual(
    R.rules,
    L.RULES.map(r => r[0])
  );
  assert.ok(!/"D\d+"/.test(src), 'no device label');
  assert.ok(!/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(src), 'no address');
  ['coral', 'fish'].forEach(s => {
    const o = R.subjects[s];
    assert.strictEqual(o.rules.length, L.RULES.length, s);
    assert.ok(o.testPlayers >= L.MIN_PLAYERS, s + ': enough players to test');
    o.players.forEach((p, i) => assert.strictEqual(p.label, 'P' + (i + 1), 'players by rank, never by a name'));
    assert.strictEqual(o.world.table.length, L.SIM.q.length, s);
  });
  assert.strictEqual(R.subjects.seaslug.verdict, 'the measure cannot tell');
});
