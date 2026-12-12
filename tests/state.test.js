require('./slot.js').testGuard();
// The player state (core/ability.js stateParts, stateStep, stateScore; docs/LEARNING.md "The player state"): a mean and a
// variance per part, one surprise per answer shared by the variances, switched off. The engine's arithmetic, known
// parameters recovered on simulated players, an absent node, and the switch: off, every score is today's.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const ROOT = path.join(__dirname, '..');
const sig = x => 1 / (1 + Math.exp(-x));
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} ${a} vs ${b}`);
// A seeded generator (mulberry32) and a normal draw: every run meets the same players.
const rng = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const normal = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
// A model with made-up numbers: the root at c, the player spreads, one pooled level of units and one of kinds.
const model = (o = {}) => ({
  c: 0.5,
  p: {root: [1, o.qr || 0], unit: [0.5, o.qu || 0]},
  b: [
    {id: 'unit', sign: -1, sd: 0.7, q: 0, nodes: o.units || {}},
    {id: 'kind', sign: -1, sd: 0.8, q: 0, nodes: o.kinds || {}}
  ]
});

test('one answer: the surprise is shared by the variances, a fixed part stays', () => {
  const a = [0.2, 1],
    b = [0.1, 0.25],
    d = [0.3, 0.5],
    f = [0.4, 2];
  const parts = [
    [a, 1, 0, false],
    [b, 1, 0, false],
    [d, -1, 0, false],
    [f, -1, 0, true]
  ];
  const g = 0.25,
    m = 0.2 + 0.1 - 0.3 - 0.4,
    V = 1 + 0.25 + 0.5 + 2,
    s = sig(m),
    p = g + (1 - g) * s,
    d1 = (1 - g) * s * (1 - s),
    gr = ((1 - p) * d1) / (p * (1 - p)),
    h = (d1 * d1) / (p * (1 - p)),
    den = 1 + V * h;
  assert.deepStrictEqual(C.stateEta(parts), {m, V});
  const res = C.stateStep(parts, true, g);
  close(res.e, g + (1 - g) * sig(m / Math.sqrt(1 + (Math.PI / 8) * V)), 1e-12, 'the chance folds the uncertainty in');
  close(a[0], 0.2 + gr / den, 1e-4, 'the widest part takes the most');
  close(b[0], 0.1 + (0.25 * gr) / den, 1e-4);
  close(d[0], 0.3 - (0.5 * gr) / den, 1e-4, 'a difficulty moves the other way');
  close((a[0] - 0.2) / (b[0] - 0.1), 4, 0.02, 'shares follow the variances');
  close(a[1], 1 - h / den, 1e-4);
  close(b[1], 0.25 - (0.0625 * h) / den, 1e-4);
  assert.deepStrictEqual(f, [0.4, 2], 'a fixed part is read, never moved');
  // a miss moves every part the other way; the information is never negative, so no variance grows
  const x = [0, 1],
    y = [0, 1];
  C.stateStep([[x, 1, 0, false]], false, 0.25);
  C.stateStep([[y, 1, 0, false]], true, 0.25);
  assert.ok(x[0] < 0 && y[0] > 0 && x[1] < 1 && y[1] < 1);
});

test('a practice curve, when the model has one, reads the answers before this one and never moves', () => {
  const M = {...model(), prac: [-0.1, 0.25]},
    P = {[C.LEVEL]: {ok: 30, ko: 10}, u1: {ok: 3, ko: 1}};
  const curve = counted => C.stateParts({M, keys: {}}, P, 'u1', undefined, false, counted).find(p => p[3]);
  close(curve(0)[0][0], -0.1 * Math.log(41) + 0.25 * Math.log(5), 1e-12);
  close(curve(1)[0][0], -0.1 * Math.log(40) + 0.25 * Math.log(4), 1e-12, 'the counts already hold the answer being scored');
  assert.deepStrictEqual([curve(0)[0][1], curve(0)[1], curve(0)[2]], [0, 1, 0], 'no variance, no noise');
  assert.strictEqual(C.stateParts({M: model(), keys: {}}, P, 'u1', undefined, false).length, 2, 'no curve without one');
  const fresh = C.stateParts({M, keys: {}}, {}, 'u1', undefined, false).find(p => p[3]);
  assert.strictEqual(fresh[0][0], 0, 'a first answer starts the curve at 0');
});

test('one recall lapse per question, whatever the number of parts', () => {
  const two = [
      [[0.6, 0.3], 1, 0, false],
      [[0.4, 0.2], 1, 0, false]
    ],
    four = [
      [[0.5, 0.2], 1, 0, false],
      [[0.3, 0.1], 1, 0, false],
      [[0.4, 0.1], 1, 0, false],
      [[0.2, 0.1], -1, 0, false]
    ];
  const R = 0.5,
    e2 = C.stateStep(two, true, 0.25, R).e,
    e4 = C.stateStep(four, true, 0.25, R).e;
  close(e2, 0.25 + 0.75 * R * sig(1 / Math.sqrt(1 + (Math.PI / 8) * 0.5)), 1e-12);
  close(e4, e2, 1e-12, 'the same sum and uncertainty in four parts: the same chance, R once');
  assert.ok(C.stateChance(5, 0, 0.25, R) <= 0.25 + 0.75 * R, 'never above the lapse');
});

test('variances shrink with answers, and grow by the process noise before one', () => {
  const x = [0, 1];
  let last = 1;
  for (let i = 0; i < 200; i++) {
    C.stateStep([[x, 1, 0, false]], i % 5 !== 0, 0.25);
    assert.ok(x[1] <= last, `answer ${i}: ${x[1]} after ${last}`);
    last = x[1];
  }
  assert.ok(last < 0.1, 'two hundred answers leave little uncertainty: ' + last);
  // with noise the variance settles above 0: the state keeps listening
  const y = [0, 1];
  for (let i = 0; i < 2000; i++) C.stateStep([[y, 1, 0.01, false]], i % 5 !== 0, 0.25);
  assert.ok(y[1] > 0.05 && y[1] < 1, 'the variance settles where the noise and the answers balance: ' + y[1]);
  assert.strictEqual(C.stateEta([[[0, 0.2], 1, 0.05, false]]).V, 0.25, 'the prediction counts the noise the next answer adds');
});

test('known parameters recovered on simulated players, on both sides', () => {
  const R = rng(20261208),
    units = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8'],
    beta = Object.fromEntries(units.map(u => [u, 0.7 * normal(R)]));
  const mb = units.reduce((s, u) => s + beta[u], 0) / units.length;
  units.forEach(u => (beta[u] -= mb));
  const M = model(),
    truth = [],
    P = [];
  for (let i = 0; i < 60; i++) truth.push({root: M.c + normal(R), dev: Object.fromEntries(units.map(u => [u, 0.5 * normal(R)]))});
  truth.forEach(() => P.push({}));
  for (let n = 0; n < 400; n++)
    truth.forEach((T, i) => {
      const u = units[Math.floor(R() * units.length)],
        g = n % 3 ? 0.25 : 0,
        ok = R() < g + (1 - g) * sig(T.root + T.dev[u] - beta[u]);
      C.stateStep(C.stateParts({M, keys: {unit: u}}, P[i], u, undefined, true), ok, g);
    });
  // the pooled side: each unit's difficulty, unknown at the start (0 with the level's spread)
  units.forEach(u => {
    close(M.b[0].nodes[u][0], beta[u], 0.3, 'the difficulty of ' + u);
    assert.ok(M.b[0].nodes[u][1] < 0.05, 'its variance shrank from 0.49: ' + M.b[0].nodes[u][1]);
  });
  // the player's side: the ability on each unit against the truth
  const est = [],
    tru = [];
  truth.forEach((T, i) =>
    units.forEach(u => {
      est.push(C.abilityOf(P[i], u));
      tru.push(T.root + T.dev[u]);
    })
  );
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length,
    me = mean(est),
    mt = mean(tru),
    cov = mean(est.map((x, i) => (x - me) * (tru[i] - mt))),
    r = cov / Math.sqrt(mean(est.map(x => (x - me) ** 2)) * mean(tru.map(x => (x - mt) ** 2)));
  assert.ok(r > 0.85, 'the abilities follow the truth: r = ' + r);
  close(me, mt, 0.15, 'no bias in the mean ability');
  const roots = P.map(p => p[C.LEVEL].st);
  assert.ok(
    roots.every(x => x[1] < 0.1),
    'every root variance shrank from 1'
  );
  close(mean(roots.map((x, i) => Math.abs(x[0] - truth[i].root))), 0, 0.35, 'the roots are near the truth');
  // a calibrated uncertainty: the true root lies within two standard deviations for most players
  const inside = roots.filter((x, i) => Math.abs(x[0] - truth[i].root) <= 2 * Math.sqrt(x[1] + 0.02)).length;
  assert.ok(inside >= 45, `the truth within the stated uncertainty for ${inside} of 60 roots`);
});

test('an absent node predicts its parent value, with its uncertainty', () => {
  const M = model({units: {u1: [0.4, 0.05]}});
  const P = {[C.LEVEL]: {st: [0.9, 0.2]}, fam: {st: [-0.3, 0.1]}, u1: {st: [0.25, 0.08]}};
  // the player's side: a unit never met is its parent, the root; with the unit it starts from, that unit
  assert.strictEqual(C.abilityOf(P, 'new'), 0.9);
  assert.strictEqual(C.abilityOf(P, 'new', 0, 'fam'), 0.6);
  assert.strictEqual(C.abilityOf(P, 'u1'), 1.15);
  assert.strictEqual(C.abilityOf(P, C.LEVEL), 0.9);
  const eta = (t, from, keys) => C.stateEta(C.stateParts({M, keys}, P, t, from, false));
  const known = eta('u1', undefined, {unit: 'u1'}),
    fresh = eta('new', undefined, {unit: 'u1'});
  close(fresh.m, known.m - 0.25, 1e-12, 'the mean is the parent: the unit adds 0');
  close(fresh.V, known.V - 0.08 + 0.25, 1e-12, 'with the level spread as its uncertainty');
  // the pooled side: a node without data is 0 with its level's spread; a level the question has no node at is left out
  const none = eta('u1', undefined, {}),
    hasKind = eta('u1', undefined, {unit: 'u1', kind: 'never seen'}),
    noUnit = eta('u1', undefined, {unit: 'other'});
  close(none.m, 0.9 + 0.25, 1e-12);
  close(known.m, none.m - 0.4, 1e-12);
  close(hasKind.m, known.m, 1e-12, 'a kind without data predicts what its parent does');
  close(hasKind.V, known.V + 0.64, 1e-12);
  close(noUnit.m, none.m, 1e-12);
  close(noUnit.V, none.V + 0.49, 1e-12);
  // nothing was written by a read
  assert.deepStrictEqual(Object.keys(P).sort(), [C.LEVEL, 'fam', 'u1'].sort());
  assert.deepStrictEqual(M.b[0].nodes, {u1: [0.4, 0.05]});
  assert.deepStrictEqual(M.b[1].nodes, {});
  // a unit that starts from another: the answer moves the root, that unit and its own part
  const parts = C.stateParts({M, keys: {}}, P, 'sp', 'fam', true);
  assert.strictEqual(parts.length, 3);
  C.stateStep(parts, true, 0);
  assert.ok(P.fam.st[0] > -0.3 && P.sp.st[0] > 0 && P[C.LEVEL].st[0] > 0.9);
  // fix: the pooled parts are read with their variance, never moved, never written
  const M2 = model({units: {u1: [0.4, 0.05]}}),
    P2 = {};
  C.stateStep(C.stateParts({M: M2, keys: {unit: 'u1', kind: 'k'}, fix: true}, P2, 'u1', undefined, true), false, 0.25);
  assert.deepStrictEqual(M2.b[0].nodes, {u1: [0.4, 0.05]});
  assert.deepStrictEqual(M2.b[1].nodes, {});
  assert.ok(P2[C.LEVEL].st[0] < 0.5 && P2.u1.st[0] < 0);
});

// ---- The switch. A fixed made-up log, in the replay's row layout, each row with its scoring record.
const UNITS = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee'];
const GEN = Object.fromEntries(UNITS.map(u => [u, {look: [], fam: ''}]));
function fixedLog(n = 240) {
  const R = rng(7),
    rows = [];
  for (let i = 0; i < n; i++) {
    const p = i % 3 ? 'p1' : 'p2',
      t = UNITS[Math.floor(R() * UNITS.length)],
      ok = R() < 0.7 ? 1 : 0,
      typed = i % 11 === 0,
      wrong = UNITS.find(u => u !== t),
      r = [
        p,
        1000 + i,
        t,
        ok ? t : wrong,
        ok,
        typed ? 'quiz|t' : i % 7 === 0 ? 'quiz|k2' : 'quiz',
        `${t}-${i % 9}.jpg`,
        null,
        null,
        '',
        typed ? '' : UNITS.slice(0, 4).join(' ')
      ];
    r[12] = 3 + (i % 5);
    r[C.LOG_SUBJ] = 'coral';
    r[C.LOG_SC] = {
      d: Math.round((R() - 0.5) * 200) / 100,
      m: 0,
      i: 0,
      ...(i % 13 === 0 ? {r: 0.8} : {}),
      ...(i % 5 === 0 ? {f: -0.5} : {})
    };
    r[C.LOG_RID] = 'a' + i;
    for (let j = 0; j < r.length; j++) if (r[j] === undefined) r[j] = null;
    rows.push(r);
  }
  return rows;
}
const strip = out => JSON.parse(JSON.stringify(out, (k, v) => (['th', 'lt', 'vr', 'st', 'sc', 'sv', 'sm'].includes(k) ? undefined : v)));

test('the switch off: no state anywhere, and the scores of a replay that never heard of it', () => {
  const rows = fixedLog();
  const off = C.replayProgress(rows, {gen: GEN});
  for (const state of [undefined, null, false, 0]) assert.deepStrictEqual(C.replayProgress(rows, {gen: GEN, state}), off);
  assert.ok(!JSON.stringify(off).includes('"st"'), 'no record holds a state');
  // today's ability steps, taken by hand with the Elo's own functions on the same answers, give the same abilities
  const P = {};
  rows
    .filter(r => r[0] === 'p1')
    .forEach(r => {
      const sc = r[C.LOG_SC],
        k = C.kOf(r[5], r[10]),
        dm = sc.d + (sc.f || 0),
        s = (P[r[2]] = P[r[2]] || {ok: 0, ko: 0}),
        L = P[C.LEVEL];
      s[r[4] ? 'ok' : 'ko']++;
      const rw = C.rtWeight(L, r[12], k, !!r[4], 0);
      C.eloStep(P, r[2], s, !!r[4], dm, k, rw);
      if (L) L[r[4] ? 'ok' : 'ko']++;
      else P[C.LEVEL] = C.levelSeed(P);
      C.eloStep(P, C.LEVEL, P[C.LEVEL], !!r[4], dm, k, rw);
      s.lt = P[C.LEVEL].th;
      C.rtAdd(P[C.LEVEL], r[12], k);
    });
  UNITS.concat(C.LEVEL).forEach(u => assert.strictEqual(off.p1.P[u].th, P[u].th, 'the ability of ' + u));
});

test('the switch on, in a replay asked for it: the ability moves by the state, nothing else changes', () => {
  const rows = fixedLog();
  const seen = [],
    M = model({qr: 0.001, qu: 0.002});
  const off = C.replayProgress(rows, {gen: GEN});
  const on = C.replayProgress(rows, {gen: GEN, state: {M, keys: r => ({unit: r[2]})}, onAnswer: (r, a) => seen.push([r, a.e, a.th])});
  assert.deepStrictEqual(strip(on), strip(off), 'the bar, the counts, the photos and the mix-ups are the same');
  assert.notDeepStrictEqual(on, off);
  ['p1', 'p2'].forEach(p => {
    const P = on[p].P;
    assert.ok(Array.isArray(P[C.LEVEL].st) && P[C.LEVEL].st[1] < 1, 'the root holds a mean and a variance');
    UNITS.forEach(u => {
      assert.ok(Array.isArray(P[u].st) && P[u].st[1] < 0.25);
      close(C.abilityOf(P, u), P[C.LEVEL].st[0] + P[u].st[0], 1e-4, 'the ability read from the state');
      // the Elo fields hold the unit as it stood at its last own answer, and the level then
      close(P[u].th + P[C.LEVEL].th - P[u].lt, C.abilityOf(P, u), 2e-4, 'th and lt carry the root moves since');
    });
    assert.strictEqual(P[C.LEVEL].th, P[C.LEVEL].st[0]);
  });
  assert.strictEqual(Object.keys(M.b[0].nodes).length, UNITS.length, 'the pooled side moved with the answers');
  // the replay's chance and ability before each answer are the engine's own, on the same parts (the seconds weigh no
  // state step: their links to the ability start at 0, REE-406)
  const M2 = model({qr: 0.001, qu: 0.002}),
    Q = {p1: {}, p2: {}};
  assert.strictEqual(seen.length, rows.length);
  seen.forEach(([r, e, th]) => {
    const k = C.kOf(r[5], r[10]),
      P = Q[r[0]],
      th0 = Array.isArray((P[C.LEVEL] || {}).st) ? C.abilityOf(P, r[2]) : M2.c,
      res = C.stateStep(
        C.stateParts({M: M2, keys: {unit: r[2]}}, P, r[2], undefined, true),
        !!r[4],
        isFinite(k) ? 1 / k : 0,
        r[C.LOG_SC].r === undefined ? 1 : r[C.LOG_SC].r
      );
    close(e, res.e, 1e-12, 'the chance of row ' + r[C.LOG_RID]);
    close(th, th0, 1e-12, 'the ability before row ' + r[C.LOG_RID]);
  });
  // fix: a device's replay reads the pooled side and leaves it as served
  const M3 = model({units: {Aa: [0.2, 0.1]}});
  C.replayProgress(rows, {gen: GEN, state: {M: M3, keys: r => ({unit: r[2]}), fix: true}});
  assert.deepStrictEqual(M3.b[0].nodes, {Aa: [0.2, 0.1]});
});

test('no game file and no part of the sheet script builds the state by hand: they pass it through the switch', () => {
  // The game and the sheet reach the state only through core.js stateQuestion and stateFor, which the switch gates (a
  // rules version with state: true, core.js rvState; tests/statesrv.test.js); the tests and the replay tools call it as
  // they like.
  const files = [
    ...fs.readdirSync(ROOT).filter(f => /\.(js|html)$/.test(f) && f !== 'core.js'),
    ...fs.readdirSync(path.join(ROOT, 'tools', 'sync', 'src')).map(f => path.join('tools', 'sync', 'src', f))
  ];
  const bad = files.filter(f =>
    /\bstate(Parts|Step|Eta|Chance)\b|\bst:\s*\{M\b|\bstate:\s*\{M\b/.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))
  );
  assert.deepStrictEqual(bad, []);
  // switched on by a rules version (rule D5; docs/decisions/2026-12-08-player-state-switched-on.md), each refit another
  // naming its model (docs/decisions/2026-12-11-engine-refit.md), never by hand
  ['coral', 'fish', 'seaslug'].forEach(s => {
    const on = C.rvsOf(s).filter(e => e.state === true);
    assert.ok(
      on.length >= 1 && on.every(e => typeof e.sv === 'string' && e.sv),
      'rules versions switch it on, each naming its model, ' + s
    );
  });
});

// ---- The replay tool's own arithmetic, and the estimated numbers it committed.
const T = require('../tools/studies/ree395/rewrite-pr6/replay.js');
test('the replay tool: the sign-flip test, the calibration gap, a level under the floor', () => {
  assert.strictEqual(T.signFlip([1, 1, 1, 1]), 2 / 16);
  assert.strictEqual(T.signFlip([1, -1]), 1);
  const P = T.paired([0.02, 0.01, 0.03, -0.01, 0.02]);
  assert.strictEqual(P.better, 4);
  assert.strictEqual(P.worse, 1);
  close(P.mean, 0.014, 1e-12);
  assert.ok(P.ci95[0] < P.mean && P.ci95[1] > P.mean);
  close(T.gap([0.2, 0.2, 0.8, 0.8], [0, 0, 1, 1], 2), 0.2, 1e-12);
  const M = T.modelOf(
    {c: 1, sd: {player: 1, pu: 0.5, fmt: 0.005, unit: 0.6}, nodes: {fmt: {k4: [0, 0]}, unit: {a: [0.1, 0.2]}}},
    [0.1, 0.2]
  );
  assert.deepStrictEqual(
    M.b.map(L => [L.id, L.sign]),
    [['unit', -1]],
    'a spread under the floor is no level'
  );
  assert.deepStrictEqual(M.p, {root: [1, 0.1], unit: [0.5, 0.2]});
});

test('the process noises estimated on simulated players: more for a level that walks than for one that does not', () => {
  const sim = drift => {
    const R = rng(99),
      rows = [],
      lv = {};
    for (let i = 0; i < 1500; i++) {
      const p = 'p' + (i % 6),
        t = UNITS[Math.floor(R() * UNITS.length)];
      lv[p] = lv[p] === undefined ? normal(R) : lv[p] + drift * normal(R);
      const ok = R() < 0.25 + 0.75 * sig(lv[p]) ? 1 : 0,
        r = [p, 1000 + i, t, ok ? t : UNITS.find(u => u !== t), ok, 'quiz', `${t}-${i}.jpg`, 0.5, 0, '', UNITS.slice(0, 4).join(' ')];
      r[C.LOG_SUBJ] = 'coral';
      r[C.LOG_SC] = {d: 0, m: 0, i: 0};
      r[C.LOG_RID] = 'a' + i;
      for (let j = 0; j < r.length; j++) if (r[j] === undefined) r[j] = null;
      rows.push({p, u: t, sp: '', fmt: 'k4', y: ok, fit: true, row: r});
    }
    const fold = {c: 0, sd: {player: 1, pu: 0.02, unit: 0.02}, nodes: {unit: {}}};
    const Rp = T.replays(rows, GEN);
    return T.noises(Rp, Rp.players, fold, () => true);
  };
  const still = sim(0),
    moving = sim(0.15);
  // A noise helps a little even where nothing moves: it also stands for what the filter's approximation leaves out.
  const gain = o => o.loss0 - o.loss;
  assert.ok(gain(still) >= 0 && gain(still) < 0.006, 'a level that does not move gains little from a noise: ' + gain(still));
  assert.ok(moving.q[0] > 2 * still.q[0], 'a level that walks takes more noise: ' + moving.q[0] + ' against ' + still.q[0]);
  assert.ok(gain(moving) > 0.008 && gain(moving) > 2 * gain(still), 'and gains more from it: ' + gain(moving));
});

test('state.json: the model the state starts from, on the levels PR 5 switched on, aggregates only', () => {
  const dir = path.join(ROOT, 'tools', 'studies', 'ree395'),
    S = JSON.parse(fs.readFileSync(path.join(dir, 'rewrite-pr6', 'state.json'), 'utf8')),
    P5 = JSON.parse(fs.readFileSync(path.join(dir, 'rewrite-pr5', 'params.json'), 'utf8'));
  // the rows of the fit it starts from, or a refit's wider log (REE-478: every row from the first, by player), whose
  // values PR 5's own intervals and nodes, fitted on fewer rows, no longer bound
  const same = S.log.first_row === P5.log.first_row && S.log.last_row === P5.log.last_row;
  assert.ok(same || (S.log.first_row <= P5.log.first_row && S.log.last_row >= P5.log.last_row), "the fit's rows, or a refit holding them");
  assert.deepStrictEqual(S.rule, T.RULE, 'the acceptance rule the tool declares');
  assert.deepStrictEqual(Object.keys(S.subjects).sort(), Object.keys(P5.subjects).sort());
  const fmts = ['again', 'duel', 'exam', 'find', 'k2', 'k3', 'k4', 'live', 'qduel', 'typed', 'ultimate'];
  Object.entries(S.subjects).forEach(([s, o]) => {
    const head = P5.subjects[s].head,
      on = P5.subjects[s].levels.filter(L => L.on);
    if (head.verdict) return assert.deepStrictEqual(o, {verdict: head.verdict}, s + ': nothing measured, nothing estimated');
    // the build follows from the recorded steps: a part is in only when its step passed, in order
    let build = 'pure';
    o.selection.forEach(t => {
      assert.strictEqual(t.passes && !(t.gain > 0 && t.holm <= S.rule.alpha), false, `${s} ${t.part}: passes only beyond chance`);
      if (t.passes && t.on === build) build = t.part;
    });
    assert.strictEqual(o.build, build, s + ': the build the steps give');
    const M = T.stateModel(o);
    assert.ok(typeof M.c === 'number' && isFinite(M.c));
    ['root', 'unit'].forEach(k => {
      const ci = head.player_side[k === 'root' ? 'player' : 'pu'].ci95;
      if (same) assert.ok(M.p[k][0] >= ci[0] && M.p[k][0] <= ci[1], `${s} ${k}: a spread within PR 5's interval`);
      assert.ok(M.p[k][0] > 0, `${s} ${k}: a spread`);
      assert.ok(M.p[k][1] >= 0 && M.p[k][1] <= 1, `${s} ${k}: a noise within the search's bounds`);
    });
    assert.strictEqual(!!M.prac, o.build !== 'pure', s + ': a practice curve only in a build that has it');
    // the pooled levels: those PR 5 switched on, the formats when their spread is a spread, the memory in its build
    const extra = ['fmt', ...(o.build === 'mem' ? ['mem'] : [])];
    assert.deepStrictEqual(
      M.b.map(L => L.id).filter(id => !extra.includes(id)),
      on.map(L => L.id),
      s + ': the levels switched on'
    );
    M.b.forEach(L => {
      assert.ok(L.sd >= T.SD_FLOOR && L.q === 0 && [1, -1].includes(L.sign), `${s} ${L.id}`);
      const p5 = on.find(x => x.id === L.id);
      if (p5 && same) assert.deepStrictEqual(Object.keys(L.nodes).sort(), Object.keys(p5.nodes).sort(), `${s} ${L.id}: PR 5's nodes`);
      if (p5 && same) assert.ok(L.sd >= p5.ci95[0] && L.sd <= p5.ci95[1], `${s} ${L.id}: a spread within PR 5's interval`);
      Object.entries(L.nodes).forEach(([k, v]) => {
        assert.ok(!/^[DP]\d+($|\|)/.test(k), `${s} ${L.id}: ${k} is no player`);
        if (L.id === 'fmt') assert.ok(fmts.includes(k), `${s}: ${k} is a format`);
        assert.ok(v.length === 2 && v[1] >= 0 && v[1] <= L.sd ** 2 * 1.01 + 1e-4, `${s} ${L.id} ${k}: a variance within the spread`);
      });
    });
    // the core reads it as it is: a question on a unit of the fit, one never met, a level without a node
    const unit = Object.keys(M.b.find(L => L.id === 'unit').nodes)[0],
      parts = C.stateParts({M, keys: {unit, species: 'Never seen', fmt: 'k4'}, fix: true}, {}, unit, undefined, false),
      {m, V} = C.stateEta(parts);
    assert.ok(isFinite(m) && V > 0 && C.stateChance(m, V, 0.25) > 0.25);
  });
});
