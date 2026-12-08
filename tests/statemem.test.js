require('./slot.js').testGuard();
// The player state's photo memory (core/ability.js stateParts, stateMem; docs/LEARNING.md "The player state";
// docs/decisions/2026-12-08-photo-memory-part.md), switched off with the state: the part's arithmetic, its clock, its
// place in the chance and out of the ability, the replay with and without it, and the tool that estimates it
// (tools/studies/ree395/photo-memory/replay.js) on simulated players: a memory effect recovered, none where there is
// none. Made-up players and photos only (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const T = require('../tools/studies/ree395/photo-memory/replay.js');
const PREP = require('../tools/studies/ree395/photo-memory/prep.js');
const ROOT = path.join(__dirname, '..');
const sig = x => 1 / (1 + Math.exp(-x));
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} ${a} vs ${b}`);
const mean = a => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
const rng = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const normal = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
// A model with made-up numbers; photo: the memory's [spread, rate], none without.
const model = photo => ({c: 0.5, p: {root: [1, 0], unit: [0.5, 0], ...(photo ? {photo} : {})}, b: []});
const UNITS = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee'];
const GEN = Object.fromEntries(UNITS.map(u => [u, {look: [], fam: ''}]));

test('a memory part: 0 with the memory spread when never met, read without a write, kept when the answer is scored', () => {
  const M = model([0.8, 0]),
    P = {};
  const parts = C.stateParts({M, keys: {}, ph: ['o1']}, P, 'u1', undefined, false);
  assert.strictEqual(parts.length, 3, 'the root, the unit, the memory');
  assert.deepStrictEqual(parts[2], [[0, 0.8 * 0.8, 0], 1, 0, false]);
  assert.deepStrictEqual(P, {}, 'a read writes nothing');
  // no memory without keys, and none in a model without the part, whatever the caller names
  assert.strictEqual(C.stateParts({M, keys: {}}, P, 'u1', undefined, false).length, 2);
  assert.strictEqual(C.stateParts({M, keys: {}, ph: []}, P, 'u1', undefined, false).length, 2);
  assert.strictEqual(C.stateParts({M: model(), keys: {}, ph: ['o1']}, P, 'u1', undefined, false).length, 2);
  // several keys: each once, each a share; a name no record can hold is left out
  const two = C.stateParts({M, keys: {}, ph: ['o1', 'o2', 'o1', '', 7, '__proto__']}, P, 'u1', undefined, false);
  assert.deepStrictEqual(
    two.slice(2).map(p => p[1]),
    [0.5, 0.5]
  );
  // scored: the parts are kept in the global level's record, whatever unit asked
  C.stateStep(C.stateParts({M, keys: {}, ph: ['o1']}, P, 'u1', undefined, true), false, 0.25);
  C.stateStep(C.stateParts({M, keys: {}, ph: ['o2']}, P, 'u2', undefined, true), true, 0.25);
  assert.deepStrictEqual(Object.keys(P[C.LEVEL].sm), ['o1', 'o2']);
  assert.ok(P[C.LEVEL].sm.o1[0] < 0 && P[C.LEVEL].sm.o2[0] > 0, 'a miss lowers the memory of its photo, a right answer raises it');
  assert.ok(P[C.LEVEL].sm.o1[1] < 0.64 && P[C.LEVEL].sm.o2[1] < 0.64, 'and each is better known');
  assert.ok(!('sm' in P.u1) && !('sm' in P.u2));
  // the same photo under another unit meets the same memory
  const again = C.stateParts({M, keys: {}, ph: ['o1']}, P, 'u2', undefined, false);
  assert.strictEqual(again[2][0][0], P[C.LEVEL].sm.o1[0]);
});

test('weights: a question takes the mean of its memories, the surprise and the uncertainty by each share', () => {
  const a = [0.4, 0.6],
    b = [-0.2, 0.3],
    x = [0.1, 1];
  const parts = [
    [x, 1, 0, false],
    [a, 0.5, 0, false],
    [b, 0.5, 0, false]
  ];
  const m = 0.1 + 0.5 * 0.4 - 0.5 * 0.2,
    V = 1 + 0.25 * 0.6 + 0.25 * 0.3,
    g = 0.25,
    s = sig(m),
    p = g + (1 - g) * s,
    d1 = (1 - g) * s * (1 - s),
    gr = ((0 - p) * d1) / (p * (1 - p)),
    h = (d1 * d1) / (p * (1 - p)),
    den = 1 + V * h;
  const eta = C.stateEta(parts);
  close(eta.m, m, 1e-12);
  close(eta.V, V, 1e-12);
  C.stateStep(parts, false, g);
  close(x[0], 0.1 + gr / den, 1e-4);
  close(a[0], 0.4 + (0.5 * 0.6 * gr) / den, 1e-4, 'half the weight, half the move');
  close(b[0], -0.2 + (0.5 * 0.3 * gr) / den, 1e-4);
  close(a[1], 0.6 - (0.25 * 0.36 * h) / den, 1e-4, 'and a quarter of the information');
  close(x[1], 1 - h / den, 1e-4);
});

test('the clock is the player answers: a memory goes back toward nothing at the model rate, and stays at rate 0', () => {
  const P = {[C.LEVEL]: {ok: 30, ko: 10, st: [0.5, 0.2], sm: {o1: [-0.6, 0.3, 20]}}};
  const read = (rate, counted) => C.stateParts({M: model([0.8, rate]), keys: {}, ph: ['o1']}, P, 'u1', undefined, false, counted)[2][0];
  assert.deepStrictEqual(read(0, 0), [-0.6, 0.3, 40], 'rate 0: as it was left, read at the answer count');
  const f = Math.exp(-0.05 * 20),
    x = read(0.05, 0);
  close(x[0], -0.6 * f, 1e-12, 'twenty answers later, the mean nearer 0');
  close(x[1], 0.64 + (0.3 - 0.64) * f * f, 1e-12, 'and the variance nearer the memory spread');
  assert.ok(x[1] > 0.3 && x[1] < 0.64);
  const y = read(0.05, 1);
  close(y[0], -0.6 * Math.exp(-0.05 * 19), 1e-12, 'the counts already hold the answer being scored');
  assert.strictEqual(y[2], 39);
  assert.deepStrictEqual(P[C.LEVEL].sm.o1, [-0.6, 0.3, 20], 'a read leaves the record as it was');
  // a long time after, at a rate above 0, the photo is as one never met
  const far = C.stateParts(
    {M: model([0.8, 0.05]), keys: {}, ph: ['o1']},
    {[C.LEVEL]: {ok: 5000, ko: 0, st: [0.5, 0.2], sm: P[C.LEVEL].sm}},
    'u1',
    undefined,
    false
  )[2][0];
  close(far[0], 0, 1e-9);
  close(far[1], 0.64, 1e-9);
});

// A fixed made-up log in the replay's row layout: 240 answers of two players on 9 photos a unit, so photos come back.
function fixedLog(n = 240) {
  const R = rng(7),
    rows = [];
  for (let i = 0; i < n; i++) {
    const t = UNITS[Math.floor(R() * UNITS.length)],
      ok = R() < 0.7 ? 1 : 0,
      r = [
        i % 3 ? 'p1' : 'p2',
        1000 + i,
        t,
        ok ? t : UNITS.find(u => u !== t),
        ok,
        i % 7 === 0 ? 'quiz|k2' : 'quiz',
        `${t}-${i % 9}.jpg`,
        null,
        null,
        '',
        UNITS.slice(0, 4).join(' ')
      ];
    r[12] = 3 + (i % 5);
    r[C.LOG_SUBJ] = 'coral';
    r[C.LOG_SC] = {d: Math.round((R() - 0.5) * 200) / 100, m: 0, i: 0, ...(i % 5 === 0 ? {f: -0.5} : {})};
    r[C.LOG_RID] = 'a' + i;
    for (let j = 0; j < r.length; j++) if (r[j] === undefined) r[j] = null;
    rows.push(r);
  }
  return rows;
}

test('in the chance, never in the ability; in a replay asked for it, and nowhere with the switch off', () => {
  const rows = fixedLog();
  const before = JSON.stringify(rows);
  const off = JSON.stringify(C.replayProgress(rows, {gen: GEN}));
  const seen = [];
  const on = C.replayProgress(rows, {gen: GEN, state: {M: model([0.8, 0.01])}, onAnswer: (r, a) => seen.push([r, a.e])});
  ['p1', 'p2'].forEach(p => {
    const P = on[p].P,
      sm = P[C.LEVEL].sm;
    // without a caller's keys the memory is of the photos shown, each with its mean, its variance and its clock
    assert.deepStrictEqual(Object.keys(sm).sort(), [...new Set(rows.filter(r => r[0] === p).map(r => r[6]))].sort());
    Object.values(sm).forEach(x => assert.ok(x.length === 3 && x[1] > 0 && x[1] < 0.64 && Number.isInteger(x[2])));
    UNITS.forEach(u =>
      close(C.abilityOf(P, u), P[C.LEVEL].st[0] + P[u].st[0], 1e-4, 'the ability is the root and the unit: no memory in it')
    );
  });
  // the chance of each answer is the engine's own on the same parts, the memory among them
  const Q = {p1: {}, p2: {}},
    M2 = model([0.8, 0.01]);
  let moved = 0;
  seen.forEach(([r, e]) => {
    const k = C.kOf(r[5], r[10]),
      P = Q[r[0]];
    // scoreAnswer counts the answer before the state reads its clock (stateScore: counted 1)
    const L = (P[C.LEVEL] = P[C.LEVEL] || {ok: 0, ko: 0});
    L[r[4] ? 'ok' : 'ko']++;
    const parts = C.stateParts({M: M2, keys: {}, ph: [r[6]]}, P, r[2], undefined, true, 1);
    if (parts[2][0][0] !== 0) moved++;
    close(e, C.stateStep(parts, !!r[4], 1 / k).e, 1e-12, 'the chance of row ' + r[C.LOG_RID]);
  });
  assert.ok(moved > 100, 'most answers met a photo already shown: ' + moved);
  // the caller's keys instead of the photos (an observation with several photos is one memory)
  const byUnit = C.replayProgress(rows, {gen: GEN, state: {M: model([0.8, 0]), ph: r => ['obs-' + r[2]]}});
  assert.deepStrictEqual(Object.keys(byUnit.p1.P[C.LEVEL].sm).sort(), UNITS.map(u => 'obs-' + u).sort());
  // a model without the part: the same bytes whatever the caller names, and no memory kept
  const none = JSON.stringify(C.replayProgress(rows, {gen: GEN, state: {M: model()}}));
  assert.strictEqual(JSON.stringify(C.replayProgress(rows, {gen: GEN, state: {M: model(), ph: r => ['x' + r[2]]}})), none);
  assert.ok(!none.includes('"sm"'));
  // the switch off: the same bytes after the state has run on the same rows, the rows untouched, no state and no memory
  assert.strictEqual(JSON.stringify(C.replayProgress(rows, {gen: GEN})), off);
  assert.strictEqual(JSON.stringify(rows), before);
  assert.ok(!off.includes('"sm"') && !off.includes('"st"'));
  // through scoreAnswer: the keys ride in q.st; without the part's keys the answer is scored without a memory
  const P1 = {},
    q = {t: 'Aa', c: '', ok: false, k: 4, chs: UNITS.slice(0, 4), ph: ['a.jpg'], d0: 0, st: {M: model([0.8, 0]), keys: {}, ph: ['o9']}};
  C.scoreAnswer(P1, q);
  assert.deepStrictEqual(Object.keys(P1[C.LEVEL].sm), ['o9']);
  const P2 = {};
  C.scoreAnswer(P2, {...q, st: {M: model([0.8, 0]), keys: {}}});
  assert.ok(!('sm' in P2[C.LEVEL]));
});

test("the tool's model: with a memory the fit is steeper by k, and a photo never shown keeps its chance", () => {
  const fold = {c: 0.6, sd: {player: 0.9, pu: 0.4, fmt: 0.005, unit: 0.6}, nodes: {fmt: {k4: [0, 0]}, unit: {a: [0.3, 0.04]}}};
  const base = T.modelOf(fold, [0.001, 0, 0, 0]),
    low = T.modelOf(fold, [0.001, 0, 0.01, 0.5]),
    M = T.modelOf(fold, [0.001, 0, 1.2, 0.002]),
    k = Math.sqrt(1 + C.ST_LN * 1.44);
  assert.ok(!base.p.photo && !low.p.photo, 'a spread under the boundary is no memory');
  assert.deepStrictEqual(low, base);
  assert.deepStrictEqual(M.p.photo, [1.2, 0.002]);
  close(M.c, 0.6 * k, 1e-4);
  close(M.p.root[0], 0.9 * k, 1e-4);
  close(M.b[0].nodes.a[0], 0.3 * k, 1e-4);
  close(M.b[0].nodes.a[1], 0.04 * k * k, 1e-4);
  assert.strictEqual(M.p.root[1], 0.001, 'the noises are estimated on the model as it is handed');
  // the chance on a photo never shown is the fit's own, for a new player and for one with a state
  const chance = (Mx, P, ph) => {
    const {m, V} = C.stateEta(C.stateParts({M: Mx, keys: {unit: 'a'}, ph, fix: true}, P, 'a', undefined, false));
    return C.stateChance(m, V, 0.25);
  };
  close(chance(M, {}, ['new']), chance(base, {}, ['new']), 2e-4);
  const P = {[C.LEVEL]: {ok: 9, ko: 3, st: [1.1, 0.2]}, a: {st: [-0.3, 0.1]}},
    Pk = {[C.LEVEL]: {ok: 9, ko: 3, st: [1.1 * k, 0.2 * k * k], sm: {old: [-0.7, 0.5, 4]}}, a: {st: [-0.3 * k, 0.1 * k * k]}};
  close(chance(M, Pk, ['new']), chance(base, P, ['new']), 2e-4);
  assert.ok(chance(M, Pk, ['old']) < chance(M, Pk, ['new']) - 0.03, 'and lower on one the player missed');
});

test('the shrinkage: gains no clearer than their noise keep nothing, clear ones nearly all', () => {
  assert.deepStrictEqual(T.shrink([]), {keep: 0, t: 0});
  assert.deepStrictEqual(T.shrink([0.01]), {keep: 0, t: 0}, 'one player cannot tell');
  assert.strictEqual(T.shrink([-0.01, -0.02, 0.01]).keep, 0, 'a loss keeps nothing');
  assert.strictEqual(T.shrink([0.03, -0.02, 0.01, -0.01]).keep, 0, 'a gain within its noise keeps nothing');
  const s = T.shrink([0.01, 0.012, 0.008, 0.011, 0.009]);
  close(s.keep, 1 - 1 / (s.t * s.t), 1e-12);
  assert.ok(s.t > 10 && s.keep > 0.99);
  const mid = T.shrink([0.02, 0.0, 0.03, 0.005]);
  assert.ok(mid.keep > 0.3 && mid.keep < 0.9, 'in between, a share: ' + mid.keep);
});

// Simulated players, as the log's are shaped: an answer shows an observation never met, or (2 in 5) one met before; a
// player's memory of an observation is one deviation, drawn once, that every return meets (spread 0: no memory).
function world(seed, spread, players = 10, answers = 400, back = 0.4) {
  const R = rng(seed),
    rows = [];
  for (let pi = 0; pi < players; pi++) {
    const p = 'p' + pi,
      a = 0.9 * normal(R),
      met = [];
    for (let i = 0; i < answers; i++) {
      let o;
      if (met.length && R() < back) o = met[Math.floor(R() * met.length)];
      else met.push((o = {id: `o${pi}-${i}`, u: UNITS[Math.floor(R() * UNITS.length)], m: spread * normal(R)}));
      const ok = R() < 0.25 + 0.75 * sig(0.8 + a + o.m) ? 1 : 0,
        r = [
          p,
          1000 + pi * 10000 + i,
          o.u,
          ok ? o.u : UNITS.find(u => u !== o.u),
          ok,
          'quiz',
          o.id + '.jpg',
          0.5,
          0,
          '',
          UNITS.slice(0, 4).join(' ')
        ];
      r[C.LOG_SUBJ] = 'coral';
      r[C.LOG_SC] = {d: 0, m: 0, i: 0};
      r[C.LOG_RID] = `a${pi}-${i}`;
      for (let j = 0; j < r.length; j++) if (r[j] === undefined) r[j] = null;
      rows.push({p, u: o.u, sp: '', fmt: 'k4', y: ok, fit: true, row: r, ob: [o.id], m: o.m});
    }
  }
  return rows;
}
// The pooled fit such a world gives: without a memory level, the truth flatter by k.
const foldOf = spread => {
  const k = Math.sqrt(1 + C.ST_LN * spread * spread);
  return {c: 0.8 / k, sd: {player: 0.9 / k, pu: 0.01, unit: 0.01}, nodes: {unit: {}}};
};
// Right minus expected on the returns after a miss and after a right answer, under model numbers q.
function returns(rows, R, fold, q) {
  const out = new Map(),
    last = {},
    cells = {missed: [], right: []};
  R.players.forEach(p => R.state(p, T.modelOf(fold, q), true, out));
  rows.forEach(x => {
    const k = x.p + '|' + x.ob[0];
    if (last[k] !== undefined) cells[last[k] ? 'right' : 'missed'].push(x.y - out.get(x));
    last[k] = x.y;
  });
  return {missed: mean(cells.missed), right: mean(cells.right), n: cells.missed.length};
}

test('the part recovers a simulated memory effect, and is zero with no effect', () => {
  const TRUE = 1.2;
  // with a memory: the spread comes back near the truth, most of it kept, a memory that stays
  const rows = world(3, TRUE),
    R = T.replays(rows, GEN),
    E = T.estimate(R, R.players, foldOf(TRUE), () => true);
  assert.ok(rows.filter(x => x.met).length > 1200, 'the world has returns');
  assert.ok(E.raw > 0.8 * TRUE && E.raw < 1.25 * TRUE, 'the spread that predicts the returns best: ' + E.raw);
  assert.ok(E.keep > 0.6 && E.q[2] > 0.7 * TRUE && E.q[2] <= E.raw, `most of it is kept: ${E.keep}, ${E.q[2]}`);
  assert.ok(E.q[3] < 0.001, 'no fading where the memory stays: ' + E.q[3]);
  assert.ok(E.back.none - E.back.loss > 0.005, 'the returns are predicted better with it');
  // the return of a missed photo: far too much expected without the part, about right with it
  const fold = foldOf(TRUE),
    off = returns(rows, R, fold, [E.q[0], E.q[1], 0, 0]),
    on = returns(rows, R, fold, E.q);
  assert.ok(off.n > 250);
  assert.ok(off.missed < -0.08, 'without the part the missed return is over-predicted: ' + off.missed);
  assert.ok(Math.abs(on.missed) < 0.03, 'with it, within 3 points: ' + on.missed);
  assert.ok(Math.abs(on.right) <= Math.abs(off.right) + 0.005, 'and the return of one answered right is no further off');
  // each memory follows the deviation that was drawn, for the observations met three times or more
  const P = C.replayProgress(
    rows.filter(x => x.p === 'p0').map(x => x.row),
    {gen: GEN, state: {M: T.modelOf(fold, E.q), keys: () => ({}), ph: r => [r[6].replace('.jpg', '')], fix: true}}
  ).p0.P;
  const times = {},
    truth = {};
  rows
    .filter(x => x.p === 'p0')
    .forEach(x => {
      times[x.ob[0]] = (times[x.ob[0]] || 0) + 1;
      truth[x.ob[0]] = x.m;
    });
  const ids = Object.keys(times).filter(o => times[o] >= 3),
    est = ids.map(o => P[C.LEVEL].sm[o][0]),
    tru = ids.map(o => truth[o]),
    me = mean(est),
    mt = mean(tru),
    r =
      mean(est.map((v, i) => (v - me) * (tru[i] - mt))) / Math.sqrt(mean(est.map(v => (v - me) ** 2)) * mean(tru.map(v => (v - mt) ** 2)));
  assert.ok(ids.length > 30 && r > 0.4, `the memories follow the truth: r = ${r} over ${ids.length}`);
  // without a memory: nothing is kept, the model has no part, the predictions are the state's own
  const rows0 = world(3, 0),
    R0 = T.replays(rows0, GEN),
    E0 = T.estimate(R0, R0.players, foldOf(0), () => true);
  assert.strictEqual(E0.q[2], 0, `no memory where the answers hold none (as it comes ${E0.raw}, kept ${E0.keep})`);
  assert.strictEqual(E0.q[3], 0);
  assert.ok(!T.modelOf(foldOf(0), E0.q).p.photo);
  assert.strictEqual(E0.back.none, E0.back.loss);
});

test('the bar: the missed return against the logged prediction, the overall prediction not worse', () => {
  const miss = (photo, logged, n = 100) => ({
    answers: n,
    photo: {pooled: photo},
    raw: {pooled: photo},
    base: {pooled: -0.05},
    logged: {pooled: logged}
  });
  const all = (meanGain, p) => ({
    vs_base: {mean: meanGain, ci95: [0, 0], better: 5, worse: 5, p},
    raw_base: {mean: meanGain, ci95: [0, 0], better: 5, worse: 5, p}
  });
  assert.strictEqual(T.bar(miss(-0.015, -0.017), all(0.001, 0.4)).met, true);
  assert.strictEqual(T.bar(miss(-0.05, -0.017), all(0.001, 0.4)).met, false, 'the missed return further off than the logged prediction');
  assert.strictEqual(T.bar(miss(0.01, -0.017), all(-0.001, 0.6)).met, true, 'a loss within chance is not worse');
  assert.strictEqual(T.bar(miss(0.01, -0.017), all(-0.004, 0.01)).met, false, 'a loss beyond chance is worse');
  const few = T.bar(miss(-0.05, -0.017, T.BAR.back - 1), all(0, 1));
  assert.deepStrictEqual([few.back.read, few.met, few.on], [false, true, 'the overall reading alone']);
});

test("prep: a photo's observation from the public records, itself without one", () => {
  const obs = PREP.obsOf([
    {gen: {A: {ph: [{f: 'a1', o: 'x'}, {f: 'a2', o: 'x'}, {f: 'a3'}]}}},
    {
      cand: [
        {f: 'a3', o: 'y'},
        {f: 'a1', o: 'z'}
      ]
    }
  ]);
  assert.deepStrictEqual(obs, {a1: 'x', a2: 'x', a3: 'y'});
  assert.deepStrictEqual(PREP.rowObs('a1 a2 a9', obs), ['x', 'a9']);
});

test('state.json: the model with the part the answers keep, the bar as measured, aggregates only', () => {
  const dir = path.join(ROOT, 'tools', 'studies', 'ree395'),
    S = JSON.parse(fs.readFileSync(path.join(dir, 'photo-memory', 'state.json'), 'utf8')),
    S6 = JSON.parse(fs.readFileSync(path.join(dir, 'rewrite-pr6', 'state.json'), 'utf8'));
  assert.deepStrictEqual(S.log, S6.log, "the same rows of the log as PR 6's state");
  assert.deepStrictEqual(S.bar, T.BAR, 'the bar the tool declares');
  assert.deepStrictEqual(Object.keys(S.subjects).sort(), Object.keys(S6.subjects).sort());
  Object.entries(S.subjects).forEach(([s, o]) => {
    if (S6.subjects[s].verdict) return assert.deepStrictEqual(o, {verdict: S6.subjects[s].verdict});
    const M = T.stateModel(o),
      M6 = T.stateModel(S6.subjects[s]);
    assert.strictEqual(!!M.p.photo, !!o.part, s + ': a memory in the model only when the answers keep one');
    if (!o.part) {
      // no memory kept: PR 6's model, number for number
      assert.strictEqual(M.c, M6.c, s);
      assert.deepStrictEqual([M.p.root[0], M.p.unit[0]], [M6.p.root[0], M6.p.unit[0]], s);
      assert.deepStrictEqual(M.b, M6.b, s + ": PR 6's levels as they are");
    } else {
      assert.deepStrictEqual(M.p.photo, [o.part.spread, o.part.rate]);
      assert.ok(o.part.spread >= T.SD_FLOOR && o.part.rate >= 0 && o.part.rate <= 1, s);
      close(M.c, M6.c * Math.sqrt(1 + C.ST_LN * o.part.spread ** 2), 2e-4, s + ": PR 6's root times k");
    }
    // the bar follows from its own figures
    const b = o.bar;
    if (b.missed) assert.strictEqual(b.missed.met, Math.abs(b.missed.with) <= Math.abs(b.missed.logged), s);
    assert.strictEqual(b.overall.met, b.overall.gain >= 0 || b.overall.p > S.bar.alpha, s);
    assert.strictEqual(b.met, b.overall.met && (!b.missed || b.missed.met), s);
    // the arm without the shrinkage: what was kept of its spread is the part's
    const u = o.unshrunk;
    assert.ok(u.estimate.length === 4 && u.kept.share >= 0 && u.kept.share <= 1, s);
    if (o.part) close(o.part.spread, u.estimate[2] * Math.sqrt(u.kept.share), 0.02 * u.estimate[2] + 1e-3, s);
    else assert.ok(u.estimate[2] * Math.sqrt(u.kept.share) < T.SD_FLOOR, s + ': nothing kept, no part');
    M.b.forEach(L => Object.keys(L.nodes).forEach(k => assert.ok(!/^[DP]\d+($|\|)/.test(k), `${s} ${L.id}: ${k} is no player`)));
  });
  assert.ok(!/"D\d+"/.test(JSON.stringify(S)), 'no device label');
});

test('no game file and no part of the sheet script names a photo memory', () => {
  const files = [
    ...fs.readdirSync(ROOT).filter(f => /\.(js|html)$/.test(f) && f !== 'core.js'),
    ...fs.readdirSync(path.join(ROOT, 'tools', 'sync', 'src')).map(f => path.join('tools', 'sync', 'src', f))
  ];
  assert.deepStrictEqual(
    files.filter(f => /\bstateMem\b|\.sm\b|\bST_LN\b/.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))),
    []
  );
});
