require('./slot.js').testGuard();
// The learning rate, one more part of the player state (core/ability.js stateRate, stateTh, stateParts; REE-474;
// docs/reviews/2026-12-14-learning-term-design.md section 2), inert: only a model that carries M.p.rate reads it and no
// served model does. What it does under a made-up model, and that without one every replay is the engine's of before.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const V1 = require('../tools/baseline/load.js').core('v1');
const ROOT = path.join(__dirname, '..');
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} ${a} vs ${b}`);
const copy = o => JSON.parse(JSON.stringify(o));
const tableOf = (f, name) => new Function(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(`\nconst ${name} = `, '\nreturn '))();
const SERVED = [tableOf('tools/sync/src/statemodel.gs', 'STATE_MODEL_'), tableOf('tools/sync/src/staterefit.gs', 'STATE_REFIT_')];
const rng = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const UNITS = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee'];
const GEN = Object.fromEntries(UNITS.map(u => [u, {look: [], fam: ''}]));
// A made-up model with every kind of part a served one holds; o.rate adds the learning rate.
const model = (o = {}) => ({
  v: 'test',
  c: 0.5,
  p: {root: [1, o.qr === undefined ? 0.0002 : o.qr], unit: [0.5, 0.0003], photo: [0.6, 0.002], ...(o.rate ? {rate: o.rate} : {})},
  b: [
    {id: 'unit', sign: -1, sd: 0.6, q: 0, nodes: {Aa: [0.3, 0.05], Bb: [-0.2, 0.04]}},
    {id: 'photo', sign: -1, sd: 0.4, q: 0, nodes: {'Aa-1.jpg': [0.2, 0.03]}}
  ],
  sc: {t0: 0.8, k: 1.07},
  t: {
    sigma: 0.48,
    cells: {},
    cell0: [1.32, 1.57],
    pace: [0.44, 0.0006],
    b: [{id: 'unit', sd: 0.135, nodes: {Bb: [0.1, 0.01]}}],
    enl: {base: -1.2, eta: 0.6, habit: [1.1, 0.001], b: []},
    link: {R: 0, W: 0, X: 0, E: 0, EX: 0}
  }
});
// A fixed made-up log in the replay's row layout, each row with its scoring record.
function madeUpLog(n = 600) {
  const R = rng(17),
    rows = [];
  for (let i = 0; i < n; i++) {
    const t = UNITS[Math.floor(R() * UNITS.length)],
      ok = R() < 0.7 ? 1 : 0,
      typed = i % 11 === 0,
      r = [
        'p' + (i % 3),
        1e6 + i * 60000,
        t,
        ok ? t : UNITS.find(u => u !== t),
        ok,
        typed ? 'quiz|t' : 'quiz',
        `${t}-${i % 9}.jpg`,
        null,
        null,
        ''
      ];
    r[10] = typed ? '' : UNITS.slice(0, 4).join(' ');
    r[12] = 2 + (i % 7);
    r[13] = i % 8 ? 0 : 1;
    r[18] = 'genus';
    r[C.LOG_SUBJ] = 'coral';
    r[C.LOG_SC] = {d: Math.round((R() - 0.5) * 200) / 100, m: 0, i: 0, ...(i % 13 ? {} : {r: 0.8})};
    r[C.LOG_RID] = 'a' + i;
    for (let j = 0; j < r.length; j++) if (r[j] === undefined) r[j] = null;
    rows.push(r);
  }
  return rows;
}
const replay = (core, rows, M) => {
  const seen = [],
    state = {M: copy(M), keys: r => ({unit: r[2], photo: r[6]}), ph: r => [r[6]], fix: true},
    out = core.replayProgress(rows, {gen: GEN, state, onAnswer: (r, a) => seen.push([r[C.LOG_RID], a.e, a.th])});
  return {out, seen};
};

test('inert: no served model carries a rate, and without one a replay is the engine’s of before, byte for byte', () => {
  SERVED.forEach(T => Object.keys(T).forEach(s => assert.ok(!('rate' in T[s].p), s + ': no learning rate served')));
  // v1: the engine frozen before the rate existed (tools/baseline/)
  const rows = madeUpLog(),
    now = replay(C, rows, model()),
    then = replay(V1, rows, model());
  assert.strictEqual(now.seen.length, rows.length);
  assert.strictEqual(JSON.stringify(now), JSON.stringify(then), 'every chance, ability and record');
  assert.ok(!JSON.stringify(now.out).includes('"lr"'), 'no record holds a rate');
  // a block that is not a mean and a spread is no rate
  for (const rate of [[0.2], [0.2, -1], [0.2, null], ['0.2', 0.1]])
    assert.strictEqual(JSON.stringify(replay(C, rows, model({rate}))), JSON.stringify(now), JSON.stringify(rate));
});

test('the part: it loads the log of 1 + the answers before this one, and the surprise moves it as every part', () => {
  const M = model({rate: [0.2, 0.1]}),
    st = {M, keys: {}, fix: true},
    P = {[C.LEVEL]: {ok: 9, ko: 3, st: [0.5, 0.1]}, Aa: {ok: 5, ko: 2, st: [0.1, 0.05]}, Bb: {ok: 1, ko: 0}};
  const part = (t, counted) => C.stateParts(st, P, t, undefined, false, counted)[2];
  assert.deepStrictEqual(part('Aa', 0), [[0.2, 0.1 * 0.1], Math.log(8), 0, false]);
  assert.strictEqual(part('Aa', 1)[1], Math.log(7), 'the counts already hold the answer being scored');
  assert.strictEqual(part('Bb', 1)[1], 0, 'nothing on a unit met for the first time');
  assert.ok(!('lr' in P[C.LEVEL]), 'nothing written unless asked');
  const parts = C.stateParts(st, P, 'Aa', undefined, true, 1),
    before = copy(parts.map(p => p[0]));
  assert.strictEqual(P[C.LEVEL].lr, parts[2][0], "kept in the global level's record");
  C.stateStep(parts, true, 0.25, 1, 1, [], x => x);
  const moved = parts.map((p, i) => (p[0][0] - before[i][0]) / (p[1] * (before[i][1] + p[2])));
  close(moved[2], moved[0], 1e-12, 'its variance times its loading times the one surprise');
  assert.ok(P[C.LEVEL].lr[0] > 0.2 && P[C.LEVEL].lr[1] < 0.01, 'a right answer raises it, and it is surer');
  // a first answer on a unit says nothing of it
  const lr = copy(P[C.LEVEL].lr);
  C.stateStep(C.stateParts(st, P, 'Bb', undefined, true, 1), false, 0.25, 1, 1, [], x => x);
  assert.deepStrictEqual(P[C.LEVEL].lr, lr);
});

test("a unit's ability holds what the player gained by answering it; the level does not", () => {
  const M = model({rate: [0.25, 0.1]}),
    rows = madeUpLog().filter(r => r[0] === 'p0'),
    P = {},
    sc = C.stateSc(M),
    seen = replay(C, rows, M).seen;
  assert.strictEqual(seen.length, rows.length);
  rows.forEach((r, i) => {
    const had = !!P[C.LEVEL],
      th0 = had ? C.abilityOf(P, r[2]) : C.stateLv(sc, M.c);
    const st = {M, keys: {unit: r[2], photo: r[6]}, ph: [r[6]], fix: true},
      e = C.statePredict(P, st, r[2], undefined, C.kOf(r[5], r[10]), [], r[C.LOG_SC].r || 1).e;
    // the replay's ability and chance before the answer are what the readers held before it, this answer not counted
    close(seen[i][2], th0, 1e-12, 'the ability before answer ' + i);
    close(seen[i][1], e, 1e-12, 'the chance before answer ' + i);
    Object.assign(
      P,
      C.replayProgress(rows.slice(0, i + 1), {gen: GEN, state: {M, keys: x => ({unit: x[2], photo: x[6]}), ph: x => [x[6]], fix: true}}).p0
        .P
    );
  });
  const G = P[C.LEVEL];
  UNITS.forEach(u => {
    const x = G.st[0] + P[u].st[0] + G.lr[0] * Math.log(1 + P[u].ok + P[u].ko);
    close(C.stateTh(P, u), x, 5.1e-5, u);
  });
  close(C.stateTh(P, C.LEVEL), G.st[0], 5.1e-5, 'the level: the root alone');
  close(C.stateTh(P, 'never met'), G.st[0], 5.1e-5, 'a unit never met: the level');
  assert.ok(!Object.keys(P).some(u => u !== C.LEVEL && 'lr' in P[u]), 'one rate per player and subject');
  // the value of a question reads the rate as a part two practised units share, and none on a unit never met
  const q = t => ({st: {M, keys: {unit: t}, ph: [], fix: true}, t, k: 4, chs: []}),
    names = C.stateValue(P, [q('Aa'), q('never met')], []).offers.map(o => o.parts.map(x => x[0]));
  assert.ok(names[0].includes(C.LEVEL + '\nlr') && !names[1].includes(C.LEVEL + '\nlr'));
});

test('a spread of 0: one pooled rate, read and never moved, whatever the record holds', () => {
  const rows = madeUpLog(),
    pooled = replay(C, rows, model({rate: [0.2, 0]})).out;
  Object.values(pooled).forEach(x => assert.deepStrictEqual(x.P[C.LEVEL].lr, [0.2, 0]));
  // the practice curve of the fit (M.prac) at the same slope is the same part of the chance
  const P = {[C.LEVEL]: {ok: 30, ko: 10, st: [0.5, 0.1], lr: [0.9, 0.01]}, Aa: {ok: 3, ko: 1}},
    eta = M => C.stateEta(C.stateParts({M, keys: {}}, P, 'Aa', undefined, false));
  assert.deepStrictEqual(eta(model({rate: [0.2, 0]})), eta({...model(), prac: [0, 0.2]}));
});

test('under a rate the parts keep 8 decimals: with no noise the margin goes on narrowing, at 4 it stops', () => {
  const run = rate => {
    const P = {[C.LEVEL]: {ok: 0, ko: 0}};
    for (let i = 0; i < 3000; i++) {
      const M = {c: 0, p: {root: [1, 0], unit: [0.0001, 0], ...(rate ? {rate} : {})}, b: []};
      C.scoreAnswer(
        P,
        C.scoreIn({t: 'Aa', c: i % 5 ? 'Aa' : 'Bb', ok: i % 5 > 0, k: 4, chs: [], d0: 0, st: {M, keys: {}, ph: [], fix: true}})
      );
    }
    return P[C.LEVEL].st[1];
  };
  const four = run(null),
    eight = run([0, 0]);
  assert.ok(four > 0.015, 'the rounding holds the variance up: ' + four);
  assert.ok(eight < 0.006, 'no floor but what the answers tell: ' + eight);
});

// Toward their own, not at it: the state keeps no covariance between the level and the rate, so a rate far from the start
// is only partly recovered (0.31 of 0.45 here). Whether that is good enough is REE-474's mechanics check, not this test's.
test('players who gain at different rates move from one start toward their own', () => {
  const R = rng(5),
    M = {c: 0, p: {root: [1, 0], unit: [0.3, 0], rate: [0.2, 0.2]}, b: []},
    sig = x => 1 / (1 + Math.exp(-x)),
    units = Array.from({length: 20}, (_, i) => 'u' + i),
    of = own => {
      let s = 0;
      for (let p = 0; p < 12; p++) {
        const P = {},
          n = {};
        for (let i = 0; i < 1500; i++) {
          // units open one after the other, so practised and new ones are asked side by side
          const t = units[Math.floor(R() * Math.min(20, 3 + i / 60))],
            ok = R() < 0.25 + 0.75 * sig(-0.3 + own * Math.log(1 + (n[t] || 0)));
          n[t] = (n[t] || 0) + 1;
          C.scoreAnswer(P, C.scoreIn({t, c: ok ? t : 'x', ok, k: 4, chs: [], d0: 0, st: {M, keys: {}, ph: [], fix: true}}));
        }
        s += P[C.LEVEL].lr[0] / 12;
      }
      return s;
    };
  const flat = of(0),
    fast = of(0.45);
  assert.ok(flat < 0.1, 'no gain: from 0.2 down to ' + flat);
  assert.ok(fast > 0.25 && fast < 0.5, 'a fast learner: from 0.2 up to ' + fast);
});

test('the rate travels with its state: the light save, two devices, two accounts, an adopted replay; it goes without it', () => {
  const key = C.subjKey('coral', 'progress'),
    lvl = (lr, n) => ({ok: n, ko: 2, th: 0.6, st: [0.6, 0.2], sc: [0.5, 0.5, 1], sv: 'test', lr}),
    B = {[C.LEVEL]: lvl([0.2, 0.01], 10)},
    mine = {[C.LEVEL]: lvl([0.3, 0.008], 12)},
    dz = C.dataDelta({[key]: JSON.stringify(B)}, {[key]: JSON.stringify(mine)}, C.DZ_DEEP);
  assert.strictEqual(C.dataPatch({[key]: JSON.stringify(B)}, copy(dz))[key], JSON.stringify(mine));
  assert.deepStrictEqual(C.mergeProgress(B, mine, copy(B))[C.LEVEL].lr, [0.3, 0.008], 'the device that played');
  assert.deepStrictEqual(C.mergeProgress(B, copy(B), mine)[C.LEVEL].lr, [0.3, 0.008], 'whichever side it is');
  const two = JSON.parse(C.mergeUsers({[key]: JSON.stringify(mine)}, {[key]: JSON.stringify({[C.LEVEL]: lvl([0.1, 0.02], 3)})})[key]);
  assert.deepStrictEqual(two[C.LEVEL].lr, [0.3, 0.008], 'the account that answered more');
  assert.deepStrictEqual(C.replayedOf({P: mine}, B)[C.LEVEL].lr, [0.3, 0.008], "the log's");
  assert.strictEqual(C.replayedOf({P: {[C.LEVEL]: {ok: 12, ko: 2, th: 0.7}}}, B)[C.LEVEL].lr, undefined, 'an Elo replay has none');
  // an answer scored without the model, then one by a model without a rate, on a record that holds one
  const q = st => C.scoreIn({t: 'Aa', c: 'Aa', ok: true, k: 4, chs: [], d0: 0, ...(st ? {st} : {})});
  for (const st of [null, {M: model(), keys: {}, ph: [], fix: true}]) {
    const P = copy({...mine, Aa: {ok: 3, ko: 1, th: 0.5, st: [0.1, 0.2]}});
    C.scoreAnswer(P, q(st));
    assert.ok(!('lr' in P[C.LEVEL]), st ? 'a model without a rate' : 'no model');
  }
});
