require('./slot.js').testGuard();
// The level question's removal study (tools/studies/level-question/sim.js): the rolling margin (n_found), the window
// shares, R's Open all test, the world's model of the state, and a short corals run every answer of which the player
// state scores. Simulated players only; no sheet is read (rule D1).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const C = require('../core.js');
const RW = require('../tools/ratedworld.js');
const S = require('../tools/studies/level-question/sim.js');

test('n_found: the first answer from which the rolling mean error stays within the margin to the end', () => {
  const big = Array(12).fill(1),
    small = Array(20).fill(0.1);
  // a 10-answer window with b errors of 1 and the rest 0.1 averages 0.1 + 0.09 b: at most 0.5 with 4 of them, the window
  // of answers 9 to 18
  assert.strictEqual(S.nFound([...big, ...small], 0.5, 10), 18);
  assert.strictEqual(S.nFound(Array(30).fill(0.1), 0.5, 10), 10, 'from the first full window');
  assert.strictEqual(S.nFound([...small, ...big], 0.5, 10), null, 'never stays: none');
  // one error of 2 at the end: its window averages 0.29, still within
  assert.strictEqual(S.nFound([...small, 2], 0.5, 10), 10);
  assert.strictEqual(S.nFound([...small, 5], 0.5, 10), null, 'one error of 5 at the end: 0.59, past the margin at the last answer');
});

test('a window share counts the answers there are, 1-based and inclusive', () => {
  const xs = [1, 0, 1, 1, 0];
  assert.strictEqual(
    S.share(xs, [1, 2], x => x === 1),
    0.5
  );
  assert.strictEqual(
    S.share(xs, [3, 10], x => x === 1),
    2 / 3
  );
  assert.strictEqual(
    S.share(xs, [6, 10], x => x === 1),
    null
  );
});

test("R's rule: the units left clear shaky's bar on average at the level's lower bound", () => {
  // shaky's expected success on an average photo: 0.25 + 0.75 sig(L - d)
  assert.strictEqual(S.offerDue(2, [0, 0, 0], 0.6), true);
  assert.strictEqual(S.offerDue(-1, [0, 0, 0], 0.6), false);
  assert.strictEqual(S.offerDue(2, [], 0.6), false, 'nothing left to open: no offer');
  // on average, not each: one hard unit among easy ones does not block it
  assert.strictEqual(S.offerDue(1, [-1, -1, 3], 0.6), true);
});

test("the world's model: the served player side, a neutral root or the answer's prior, the readers' scale the identity", () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'tools', 'sync', 'src', 'statemodel.gs'), 'utf8'),
    served = vm.runInNewContext(src + '\nSTATE_MODEL_;', {}).coral,
    M = S.worldModel(served, -0.5, 4, {know: [2.5, 4]});
  assert.deepStrictEqual(C.stateRoot(M, ''), [-0.5, 4]);
  assert.deepStrictEqual(C.stateRoot(M, 'know'), [2.5, 4]);
  assert.strictEqual(M.p.root[1], served.p.root[1], "the served root's process noise");
  assert.deepStrictEqual(M.p.unit, served.p.unit);
  assert.strictEqual(C.stateLv(C.stateSc(M), 1.7), 1.7);
});

test('a short corals run: every answer scored by the state, the measures read', () => {
  const U = RW.unitsOf('coral'),
    pop = S.population(U, 'coral'),
    src = fs.readFileSync(path.join(__dirname, '..', 'tools', 'sync', 'src', 'statemodel.gs'), 'utf8'),
    served = vm.runInNewContext(src + '\nSTATE_MODEL_;', {}).coral,
    trace = [];
  assert.ok(pop.starts.beginner < pop.starts.lectureRA && pop.starts.lectureRA < pop.starts.expert);
  const r = S.runOne({U, subject: 'coral', learner: 'count', arm: 'R', profile: 'expert', seed: 3, pop, served, N: 25, trace});
  assert.strictEqual(trace.length, 25);
  trace.forEach(x => assert.ok(typeof x.root === 'number', 'the state holds the root after each answer'));
  // the first answer is predicted from the neutral root
  assert.ok(Math.abs(trace[0].th0 - Math.round(pop.c * 1e3) / 1e3) < 1e-3);
  assert.strictEqual(r.band.length, 3);
  assert.ok(r.offer === null || r.offer >= S.PLAN.offerFrom);
});
