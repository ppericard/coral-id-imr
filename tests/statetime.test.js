require('./slot.js').testGuard();
// The response time as a dimension of the player state (REE-406, lane T2; core/ability.js stateObs, stateParts,
// stateStep; docs/LEARNING.md "The player state"): the seconds and the enlarging mark observed beside the answer, one
// joint update. Made-up players and answers only (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  crypto = require('crypto');
const C = require('../core.js');
const T6 = require('../tools/studies/ree395/rewrite-pr6/replay.js');

// A seeded generator (mulberry32) and a normal draw: every run meets the same players.
const rng = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const normal = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
const sha = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');

// ---- A fixed made-up log in the replay's row layout: seconds, enlarging marks, ranks, typed and two-name questions.
const UNITS = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee', 'Ff'];
const GEN = Object.fromEntries(UNITS.map(u => [u, {look: [], fam: ''}]));
function madeUpLog(n = 360, seed = 11) {
  const R = rng(seed),
    rows = [];
  for (let i = 0; i < n; i++) {
    const p = 'p' + (i % 4),
      t = UNITS[Math.floor(R() * UNITS.length)],
      ok = R() < 0.75 ? 1 : 0,
      typed = i % 13 === 0,
      wrong = UNITS.find(u => u !== t),
      r = [
        p,
        1000 + i,
        t,
        ok ? t : wrong,
        ok,
        typed ? 'quiz|t' : i % 7 === 0 ? 'quiz|k2' : i % 9 === 0 ? 'again' : 'quiz',
        i % 5 === 0 ? `${t}-${i % 4}.jpg ${t}-${(i + 1) % 4}.jpg` : `${t}-${i % 4}.jpg`,
        null,
        null,
        '',
        typed ? '' : UNITS.slice(0, 4).join(' ')
      ];
    r[12] = i % 17 === 0 ? null : Math.round(Math.exp(1.3 + 0.5 * normal(R)) * 10) / 10;
    r[13] = i % 23 === 0 ? null : R() < 0.1 ? 1 : 0;
    r[C.LOG_SUBJ] = 'coral';
    r[18] = 'genus';
    r[C.LOG_SC] = {d: Math.round((R() - 0.5) * 200) / 100, m: 0, i: 0, ...(i % 11 === 0 ? {r: 0.8} : {})};
    r[C.LOG_RID] = 'a' + i;
    for (let j = 0; j < r.length; j++) if (r[j] === undefined) r[j] = null;
    rows.push(r);
  }
  return rows;
}
// A model with made-up numbers in the shape the core reads (core.js stateParts M).
const model = () => ({
  v: 'test',
  c: 0.5,
  p: {root: [1, 0.001], unit: [0.5, 0.002]},
  b: [{id: 'unit', sign: -1, sd: 0.6, q: 0, nodes: {Aa: [0.3, 0.05], Bb: [-0.2, 0.04]}}]
});

// ---- What today's state gives on the made-up log, recorded on main before the time's dimension (#1840's head,
// 086926d4): the core's replay under the state, the Elo's, and PR 6's replay tool on the same rows.
function today(rows) {
  const st = C.replayProgress(rows, {gen: GEN, state: {M: model(), keys: r => ({unit: r[2]})}}),
    elo = C.replayProgress(rows, {gen: GEN}),
    x6 = rows.map(r => ({p: r[0], u: r[2], sp: '', fmt: 'k4', y: r[4], row: r})),
    R6 = T6.replays(x6, GEN),
    e6 = new Map();
  R6.players.forEach(p =>
    R6.state(p, T6.modelOf({c: 0.5, sd: {player: 1, pu: 0.5, unit: 0.6}, nodes: {unit: {Aa: [0.3, 0.05]}}}, [0.001, 0.002]), false, e6)
  );
  return {st, elo, pr6: [...e6.values()]};
}
const TODAY = 'c87c9f54011001fbf60c07fac968f61102d54fb5f004818743cabe45aae7c5fe';

test('switched off, against main: the state, the Elo and PR 6 replay give the bytes of before', () => {
  const T = today(madeUpLog());
  assert.ok(T.pr6.length > 300 && T.pr6.every(e => typeof e === 'number'), 'PR 6 replay scored the rows');
  assert.strictEqual(sha(T), TODAY);
  assert.ok(!/"(tp|zh)"/.test(JSON.stringify(T)), 'no pace and no habit without a time block');
});

// ---- The answer alone: today's update, byte for byte. stepToday is core/ability.js stateStep as it was on main at
// 086926d4, copied: the update with no other observation must stay it.
const r4 = x => Math.round(x * 1e4) / 1e4;
function stepToday(parts, ok, g, R = 1, w = 1) {
  const {m, V} = C.stateEta(parts),
    s = 1 / (1 + Math.exp(-m)),
    p = Math.min(1 - 1e-9, Math.max(1e-9, g + (1 - g) * R * s)),
    d1 = (1 - g) * R * s * (1 - s),
    gr = (w * (((ok ? 1 : 0) - p) * d1)) / (p * (1 - p)),
    h = (w * (d1 * d1)) / (p * (1 - p)),
    den = 1 + V * h;
  parts.forEach(([x, sg, q, fix]) => {
    if (fix) return;
    const v = x[1] + q;
    x[0] = r4(x[0] + (sg * v * gr) / den);
    x[1] = r4(v - (sg * sg * v * v * h) / den);
  });
  return {e: C.stateChance(m, V, g, R), m, V};
}
const randomParts = R => {
  const n = 1 + Math.floor(R() * 6);
  return Array.from({length: n}, (_, i) => [
    [r4(normal(R)), r4(0.01 + R())],
    i && R() < 0.3 ? -1 : R() < 0.2 ? 1 / (1 + Math.floor(R() * 3)) : 1,
    R() < 0.5 ? 0 : r4(R() * 0.01),
    i > 0 && R() < 0.2
  ]);
};

test('the answer alone: the update is today stateStep, byte for byte, with or without an empty list of observations', () => {
  const R = rng(5);
  for (let i = 0; i < 3000; i++) {
    const a = randomParts(R),
      b = JSON.parse(JSON.stringify(a)),
      c = JSON.parse(JSON.stringify(a)),
      ok = R() < 0.7,
      g = [0, 0.25, 0.5, 1 / 3][i % 4],
      Rc = R() < 0.2 ? 0.7 : 1,
      w = R() < 0.2 ? 0.5 : 1;
    const ra = stepToday(a, ok, g, Rc, w),
      rb = C.stateStep(b, ok, g, Rc, w),
      rc = C.stateStep(c, ok, g, Rc, w, []);
    assert.deepStrictEqual(rb, ra);
    assert.deepStrictEqual(rc, ra);
    assert.deepStrictEqual(b, a);
    assert.deepStrictEqual(c, a);
  }
});

// ---- The core's step against the offline fit's own filter (tests/statetime_ref.py: timefit.py step).
const {spawnSync} = require('child_process'),
  path = require('path');
const PY = process.env.Q316_PYTHON || 'python3';
const CELLS = ['quiz:k4:1:genus', 'quiz:k2:1:genus', 'again:k4:2:genus'];
// Made-up answers in timefit.py's row form: seconds (some blank), enlarging marks (some blank), typed questions, two
// photos at times, a unit that starts from another (Ff from Ee).
function fitRows(seed, n = 420) {
  const R = rng(seed),
    rows = [];
  for (let i = 0; i < n; i++) {
    const t = UNITS[Math.floor(R() * UNITS.length)],
      typed = i % 15 === 0,
      k = typed ? null : [4, 4, 2, 3][i % 4];
    rows.push({
      p: 'p' + (i % 5),
      t,
      u: t,
      from: t === 'Ff' ? 'Ee' : null,
      sp: '',
      fmt: '',
      y: R() < 0.75 ? 1 : 0,
      k,
      R: i % 19 === 0 ? 0.8 : 1,
      st: 1,
      sec: i % 17 === 0 ? null : Math.round(Math.exp(1.3 + 0.55 * normal(R)) * 10) / 10,
      enl: i % 29 === 0 ? null : R() < 0.12 ? 1 : 0,
      ph: i % 6 === 0 ? [`${t}-${i % 3}.jpg`, `${t}-${(i + 1) % 3}.jpg`] : [`${t}-${i % 3}.jpg`],
      cell: CELLS[i % 3]
    });
  }
  return rows;
}
const POOL = {c: 0.4, sdp: 0.9, sdu: 0.45, q0: 0.0008, q1: 0.0015, sd: 0.6, nodes: {Aa: [0.3, 0.05], Cc: [-0.4, 0.06]}};
const copy = x => JSON.parse(JSON.stringify(x));
// The served form of a time block (core/ability.js stateObs) from the fit's numbers, and the core's model around it.
const coreModel = t => ({
  v: 'test',
  c: POOL.c,
  p: {root: [POOL.sdp, POOL.q0], unit: [POOL.sdu, POOL.q1]},
  b: [{id: 'unit', sign: -1, sd: POOL.sd, q: 0, nodes: copy(POOL.nodes)}],
  ...(t ? {t} : {})
});
const TIME = (L = {}) => ({
  sigma: 0.48,
  cells: {[CELLS[0]]: [1.25, 1.6], [CELLS[1]]: [1.1, null]},
  cell0: [1.32, 1.57],
  pace: [0.44, 0.0006],
  b: [
    {id: 'unit', sd: 0.135, nodes: {Bb: [0.1, 0.01]}},
    {id: 'photo', sd: 0.2, nodes: {}}
  ],
  link: L,
  decided: {R: 'made up: a test', W: 'made up: a test'}
});
const ENL = (L = {}) => ({
  enl: {base: -2.9, eta: 0.57, habit: [1.17, 0.0075], b: [{id: 'photo', sd: 0.53, nodes: {}}]},
  link: L,
  decided: {E: 'made up: a test'}
});
// The same world for timefit.py: its T or E, the pooled nodes TN.
function fitWorld(t, fix, rows) {
  const w = {
    model: {c: POOL.c, sdp: POOL.sdp, sdu: POOL.sdu, q0: POOL.q0, q1: POOL.q1, levels: [['unit', -1, POOL.sd, copy(POOL.nodes)]]},
    fix,
    rows,
    T: null,
    E: null,
    TN: null
  };
  const link = id => C.stateLink(t, id);
  if (t.sigma) {
    const mu = [];
    Object.entries(t.cells).forEach(([c, v]) => v.forEach((x, i) => typeof x === 'number' && mu.push([c, i ? 0 : 1, x])));
    w.T = {
      LR: link('R'),
      LW: link('W'),
      kap: link('X'),
      sd_s: t.pace[0],
      q_s: t.pace[1],
      sd_tu: t.b[0].sd,
      sd_tp: t.b[1].sd,
      fix,
      mu,
      mu0: [
        [1, t.cell0[0]],
        [0, t.cell0[1]]
      ],
      by_y: true,
      sig2: t.sigma * t.sigma
    };
    w.TN = {tu: copy(t.b[0].nodes), tp: copy(t.b[1].nodes)};
  } else {
    const E = t.enl;
    w.E = {sd_a: E.habit[0], q_a: E.habit[1], sd_ep: E.b[0].sd, kap: link('EX'), gam: link('E'), a0: E.base, mref: E.eta, fix};
    w.TN = {ep: copy(E.b[0].nodes)};
  }
  return w;
}
// The core on the same rows, as stateScore takes an answer: its observations, its parts, one joint step.
function coreRun(M, fix, rows) {
  const P = {},
    e = [];
  rows.forEach(r => {
    const Q = (P[r.p] = P[r.p] || {}),
      st = {M, keys: {unit: r.u}, fix, cell: r.cell, fs: r.ph, ...(r.enl === null ? {} : {zm: r.enl})},
      q = {ok: !!r.y, sec: r.sec, k: r.k === null ? Infinity : r.k},
      obs = C.stateObs(M, st, q);
    e.push(C.stateStep(C.stateParts(st, Q, r.t, r.from || undefined, true, 0, obs), !!r.y, r.k ? 1 / r.k : 0, r.R, 1, obs).e);
  });
  return {P, e};
}
const fitRun = w => {
  const r = spawnSync(PY, ['-B', path.join(__dirname, 'statetime_ref.py')], {input: JSON.stringify(w), encoding: 'utf8', timeout: 60000});
  assert.strictEqual(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};
// Every part of both, in one spelling (JSON writes -0 as 0). Read as served (fix), the fit writes a node it met into its
// copy and never moves it, at 0 with the level's spread; the core reads it so and leaves the served model as it came.
function sameParts(core, fit, M, why, fix) {
  const J = x => JSON.stringify(x === undefined ? null : x),
    nodes = (L, F) => {
      if (!fix) return assert.strictEqual(J(L.nodes), J(F), `${why}: the ${L.id} level`);
      Object.entries(F).forEach(([k, x]) => assert.strictEqual(J(x), J(L.nodes[k] || [0, L.sd * L.sd]), `${why}: ${L.id} ${k}`));
    };
  Object.entries(fit.players).forEach(([p, F]) => {
    const Q = core.P[p];
    assert.strictEqual(J(Q[C.LEVEL].st), J(F.root), `${why}: the root of ${p}`);
    Object.entries(F.u).forEach(([u, x]) => assert.strictEqual(J(Q[u].st), J(x), `${why}: ${p} ${u}`));
    assert.strictEqual(J(Q[C.LEVEL].tp), J(F.sp), `${why}: the pace of ${p}`);
    assert.strictEqual(J(Q[C.LEVEL].zh), J(F.hab), `${why}: the habit of ${p}`);
  });
  assert.strictEqual(J(M.b[0].nodes), J(fit.levels[0]), why + ': the pooled units');
  if (M.t.sigma) {
    nodes(M.t.b[0], fit.TN.tu);
    nodes(M.t.b[1], fit.TN.tp);
  } else nodes(M.t.enl.b[0], fit.TN.ep);
}

test('the core against the offline fit (timefit.py step), on made-up answers: every part to the last digit', () => {
  const cases = [
    ['seconds, every link at 0', TIME(), false],
    ['seconds, L_right, L_wrong and kappa on', TIME({R: 0.4, W: -0.2, X: 0.5}), false],
    ['seconds, the links on, the pooled side read as served', TIME({R: 0.4, W: -0.2, X: 0.5}), true],
    ['the mark, every link at 0', ENL(), false],
    ['the mark, gamma and kappa_e on', ENL({E: 0.3, EX: 0.6}), false]
  ];
  cases.forEach(([why, t, fix], i) => {
    const rows = fitRows(100 + i),
      M = coreModel(copy(t)),
      fit = fitRun(fitWorld(t, fix, rows)),
      core = coreRun(M, fix, rows);
    assert.strictEqual(core.e.length, fit.e.length);
    core.e.forEach((e, j) => assert.ok(Math.abs(e - fit.e[j]) <= 1e-12, `${why}: the chance of row ${j}, ${e} against ${fit.e[j]}`));
    sameParts(core, fit, M, why, fix);
    if (fix) assert.strictEqual(JSON.stringify(M.t), JSON.stringify(t), why + ': the served block as it came');
    // the observations were read: the pace or the habit moved, and with a link on the ability moved by them
    const G = core.P.p1[C.LEVEL];
    assert.ok(Array.isArray(t.sigma ? G.tp : G.zh), why);
  });
});

test('the seconds and the mark together: each observation updates what loads on it, the mark apart while gamma is 0', () => {
  const rows = fitRows(150),
    both = coreRun(coreModel({...TIME({R: 0.4, W: -0.2, X: 0.5}), enl: ENL().enl}), false, rows),
    time = coreRun(coreModel(TIME({R: 0.4, W: -0.2, X: 0.5})), false, rows),
    mark = coreRun(coreModel(ENL()), false, rows);
  assert.deepStrictEqual(both.e, time.e);
  Object.keys(time.P).forEach(p => {
    Object.keys(time.P[p]).forEach(u => assert.deepStrictEqual(both.P[p][u].st, time.P[p][u].st, `${p} ${u}`));
    assert.deepStrictEqual(both.P[p][C.LEVEL].tp, time.P[p][C.LEVEL].tp, p + ': the pace');
    both.P[p][C.LEVEL].zh.forEach((x, i) => assert.ok(Math.abs(x - mark.P[p][C.LEVEL].zh[i]) <= 1e-4, p + ': the habit'));
  });
  // with gamma on too, the three observations move the ability together
  const all = coreRun(
    coreModel({...TIME({R: 0.4, W: -0.2, X: 0.5, E: 0.3}), enl: ENL().enl, decided: {R: 'a', W: 'a', E: 'a'}}),
    false,
    rows
  );
  assert.notDeepStrictEqual(all.P.p1[C.LEVEL].st, time.P.p1[C.LEVEL].st);
  assert.ok(Object.values(all.P).every(Q => Q[C.LEVEL].st.every(isFinite) && Q[C.LEVEL].st[1] > 0 && Q[C.LEVEL].zh[1] > 0));
});

test('a link at 0: the ability parts and the chances are those of the state without the time block, byte for byte', () => {
  [TIME(), ENL(), {...TIME(), ...ENL(), decided: {}}].forEach((t, i) => {
    const rows = fitRows(200 + i),
      a = coreRun(coreModel(copy(t)), false, rows),
      b = coreRun(coreModel(null), false, rows);
    assert.deepStrictEqual(a.e, b.e);
    Object.keys(b.P).forEach(p =>
      Object.keys(b.P[p]).forEach(u => assert.deepStrictEqual(a.P[p][u].st, b.P[p][u].st, `${p} ${u}: the ability parts`))
    );
    assert.ok(
      Object.values(a.P).every(Q => Array.isArray(Q[C.LEVEL].tp) || Array.isArray(Q[C.LEVEL].zh)),
      'the time observed'
    );
  });
});

// ---- A planted link recovered: made-up players whose seconds fall with their ability on the question (L 0.6, both
// outcomes); the size that predicts their seconds best, searched with the core's own step, is near the planted one.
function planted(L, seed = 3) {
  const R = rng(seed),
    d = Object.fromEntries(UNITS.map(u => [u, 0.5 * normal(R)])),
    rows = [],
    th = {};
  for (let p = 0; p < 12; p++) {
    const id = 'p' + p,
      a = 0.8 + 0.8 * normal(R),
      pace = 0.3 * normal(R);
    th[id] = a;
    for (let i = 0; i < 150; i++) {
      const u = UNITS[Math.floor(R() * UNITS.length)],
        eta = a - d[u],
        y = R() < 0.25 + 0.75 / (1 + Math.exp(-eta)) ? 1 : 0,
        sec = Math.min(600, Math.round(Math.exp(1.4 + pace - L * eta + 0.4 * normal(R)) * 10) / 10);
      rows.push({p: id, t: u, u, from: null, y, k: 4, R: 1, sec, enl: 0, ph: [`${u}-${i % 5}.jpg`], cell: CELLS[0]});
    }
  }
  return {rows, d, th};
}
function plantedFit(W, L) {
  const M = {
      c: 0.8,
      p: {root: [0.8, 0], unit: [0.2, 0]},
      b: [{id: 'unit', sign: -1, sd: 0.5, q: 0, nodes: Object.fromEntries(Object.entries(W.d).map(([u, x]) => [u, [x, 0.0001]]))}],
      t: {sigma: 0.4, cells: {}, cell0: [1.4, 1.4], pace: [0.3, 0], link: {R: L, W: L}, decided: {R: 'made up', W: 'made up'}}
    },
    P = {};
  let nll = 0,
    n = 0,
    ll = 0;
  W.rows.forEach(r => {
    const Q = (P[r.p] = P[r.p] || {}),
      st = {M, keys: {unit: r.u}, fix: true, cell: r.cell, fs: r.ph},
      q = {ok: !!r.y, sec: r.sec, k: 4},
      obs = C.stateObs(M, st, q),
      res = C.stateStep(C.stateParts(st, Q, r.t, undefined, true, 0, obs), !!r.y, 0.25, 1, 1, obs);
    const [pr, S] = res.o[0];
    nll += 0.5 * Math.log(S) + (Math.log(r.sec) - pr) ** 2 / (2 * S);
    ll -= Math.log(r.y ? res.e : 1 - res.e);
    n++;
  });
  return {nll: nll / n, ll: ll / n};
}

test('a planted link recovered: the size that predicts the seconds best, with the core step, is near the planted one', () => {
  const W = planted(0.6),
    grid = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2],
    fits = grid.map(L => plantedFit(W, L)),
    best = grid[fits.reduce((b, f, i) => (f.nll < fits[b].nll ? i : b), 0)];
  assert.ok(best >= 0.4 && best <= 0.8, 'the size found: ' + best + ' ' + JSON.stringify(fits));
  assert.ok(fits[0].nll - fits[grid.indexOf(best)].nll > 0.02, 'clearly better than none: ' + JSON.stringify(fits));
  // with nothing planted, the search lands at or near 0
  const W0 = planted(0, 4),
    f0 = grid.map(L => plantedFit(W0, L).nll);
  assert.ok(f0.indexOf(Math.min(...f0)) <= 1, 'nothing planted: ' + JSON.stringify(f0));
});

// ---- The player-side links wait for a decision (Pierre, 2026-12-08, REE-406 Q2: a view, not a decision).
test('a player-side link stays 0 until the served model names its decision; the pooled side is read as the fit gives it', () => {
  const link = {R: 0.5, W: -0.3, X: 0.4, E: 0.2, EX: 0.1};
  assert.deepStrictEqual(
    ['R', 'W', 'X', 'E', 'EX'].map(id => C.stateLink({link}, id)),
    [0, 0, 0.4, 0, 0.1]
  );
  for (const decided of [undefined, null, {}, {R: ''}, {R: '   '}, {R: 1}, {R: true}, {R: ['Pierre']}, 'R'])
    assert.strictEqual(C.stateLink({link, decided}, 'R'), 0, JSON.stringify(decided));
  const one = {link, decided: {R: 'Pierre, 2027-01-05, REE-406 Q2: «ok» (made up)'}};
  assert.deepStrictEqual(
    ['R', 'W', 'X', 'E', 'EX'].map(id => C.stateLink(one, id)),
    [0.5, 0, 0.4, 0, 0.1]
  );
  for (const x of [NaN, Infinity, '0.5', null, undefined])
    assert.strictEqual(C.stateLink({link: {R: x, X: x}, decided: {R: 'yes'}}, 'R') + C.stateLink({link: {X: x}}, 'X'), 0, String(x));
  assert.strictEqual(C.stateLink({}, 'X'), 0, 'no link: 0');
  // in the engine: the links recorded on without a decision move nothing a block without them would not
  const rows = fitRows(300),
    base = TIME(),
    noDecision = {...TIME({R: 0.5, W: -0.3}), decided: {}},
    run = t => coreRun(coreModel(copy(t)), false, rows);
  const a = run(base),
    b = run(noDecision),
    c = run({...noDecision, decided: {R: 'made up: a test'}});
  assert.deepStrictEqual(b.P, a.P, 'without its decision a player-side link is 0');
  assert.deepStrictEqual(b.e, a.e);
  assert.notDeepStrictEqual(c.P.p1[C.LEVEL].st, a.P.p1[C.LEVEL].st, 'with it, the seconds move the ability');
  const e0 = run(ENL()),
    e1 = run({...ENL({E: 0.3}), decided: {}});
  assert.deepStrictEqual(e1.P, e0.P, 'gamma waits for its decision too');
});

// ---- What is read as time.
test('typed answers, enlarged answers and answers without seconds are not read as time; the mark is read on its own', () => {
  const M = coreModel({...TIME(), ...ENL()}),
    st = (o = {}) => ({M, keys: {unit: 'Aa'}, cell: CELLS[0], fs: ['a.jpg'], ...o}),
    kinds = (s, q) => C.stateObs(M, s, q).map(o => (o.mark ? 'mark' : 'seconds'));
  assert.deepStrictEqual(kinds(st({zm: 0}), {ok: true, sec: 4.2, k: 4}), ['seconds', 'mark']);
  assert.deepStrictEqual(
    kinds(st({zm: 1}), {ok: true, sec: 4.2, k: 4}),
    ['mark'],
    'an enlarged answer: its seconds hold the time enlarged'
  );
  assert.deepStrictEqual(kinds(st({zm: 0}), {ok: true, sec: 4.2, k: Infinity}), ['mark'], 'a typed answer: its seconds hold the typing');
  assert.deepStrictEqual(kinds(st(), {ok: true, sec: 4.2, k: 4}), ['seconds'], 'no mark logged');
  for (const sec of [null, undefined, 0, 0.04, -3, NaN, '4']) assert.deepStrictEqual(kinds(st(), {ok: true, sec, k: 4}), [], String(sec));
  assert.deepStrictEqual(kinds(st(), {ok: true, sec: 4.2, k: 4, timed: false}), [], 'a question asked untimed');
  assert.deepStrictEqual(kinds(st(), {ok: true, sec: 4.2, k: 2}), ['seconds']);
  // the seconds as logged, in tenths, at most 600; the cell's mean by outcome, the subject's when the cell has none
  const sec = s => C.stateObs(M, st(), {ok: true, sec: s, k: 4})[0].y;
  assert.strictEqual(sec(4.24), Math.log(4.2));
  assert.strictEqual(sec(900), Math.log(600));
  const base = (cell, ok) => C.stateObs(M, st({cell}), {ok, sec: 3, k: 4})[0].base;
  assert.deepStrictEqual([base(CELLS[0], true), base(CELLS[0], false), base(CELLS[1], false), base('x', true)], [1.25, 1.6, 1.57, 1.32]);
  assert.strictEqual(base('__proto__', true), 1.32);
  // no time block, no observation; a block with no sigma reads no seconds, one with no enl no mark
  assert.deepStrictEqual(C.stateObs(coreModel(null), st({zm: 0}), {ok: true, sec: 4, k: 4}), []);
  assert.deepStrictEqual(C.stateObs(coreModel(ENL()), st({zm: 0}), {ok: true, sec: 4, k: 4}).length, 1);
  assert.deepStrictEqual(C.stateObs(coreModel(TIME()), st({zm: 0}), {ok: true, sec: 4, k: 4}).length, 1);
  // in the scorer: a typed answer leaves the pace as it was
  const P = {[C.LEVEL]: {ok: 3, ko: 0, tp: [0.1, 0.05]}},
    q = {t: 'Aa', c: 'Aa', ok: true, k: Infinity, chs: [], d0: 0, sec: 9, st: st({zm: 0})};
  C.scoreAnswer(P, C.scoreIn(q));
  assert.deepStrictEqual(P[C.LEVEL].tp, [0.1, 0.05]);
  assert.ok(Array.isArray(P[C.LEVEL].zh), 'its mark is read');
});

test('rtWeight stays on the Elo: a slow right answer moves the state as a quick one does while the links are at 0', () => {
  const P0 = {[C.LEVEL]: {ok: 20, ko: 0, rt: {40: 20}, th: 1}},
    run = sec => {
      const P = copy(P0),
        M = coreModel(TIME());
      C.scoreAnswer(
        P,
        C.scoreIn({
          t: 'Aa',
          c: 'Aa',
          ok: true,
          k: 4,
          chs: [],
          d0: 0,
          sec,
          st: {M, keys: {unit: 'Aa'}, cell: CELLS[0], fs: ['a.jpg'], zm: 0}
        })
      );
      return P;
    },
    slow = run(60),
    quick = run(2);
  assert.ok(C.rtWeight(P0[C.LEVEL], 60, 4, true, 0) < 1, 'the Elo would weigh it less');
  assert.deepStrictEqual(slow[C.LEVEL].st, quick[C.LEVEL].st);
  assert.deepStrictEqual(slow.Aa.st, quick.Aa.st);
  assert.ok(slow[C.LEVEL].tp[0] > quick[C.LEVEL].tp[0], 'the pace takes the seconds');
});

// ---- Switched off: without a time block every byte stays; with one, the level's record keeps the pace and the habit.
test('the replay under the state: without a time block the bytes of before; with one and the links at 0, only tp and zh added', () => {
  const rows = madeUpLog(),
    run = t => C.replayProgress(rows, {gen: GEN, state: C.stateOpt({...model(), ...(t ? {t} : {})}, {}, false)}),
    off = run(null),
    on = run({...TIME(), ...ENL()});
  assert.deepStrictEqual(off, C.replayProgress(rows, {gen: GEN, state: C.stateOpt(model(), {}, false)}));
  assert.ok(!/"(tp|zh)"/.test(JSON.stringify(off)));
  Object.keys(off).forEach(p => {
    const G = on[p].P[C.LEVEL];
    assert.ok(Array.isArray(G.tp) && G.tp[1] < 0.44 * 0.44, p + ': the pace kept, and learned');
    assert.ok(Array.isArray(G.zh) && G.zh[1] < 1.17 * 1.17, p + ': the habit kept, and learned');
    const {tp, zh, ...rest} = G;
    assert.deepStrictEqual({...on[p], P: {...on[p].P, [C.LEVEL]: rest}}, off[p], p + ': every other byte');
  });
});

// ---- Where the pace and the habit travel: a light save, two devices, two accounts, a replay adopted, a score without the model.
test('the level record keeps the pace and the habit: the light save carries them, merges keep them with their state', () => {
  const key = C.subjKey('coral', 'progress'),
    lvl = (tp, zh, n = 10) => ({ok: n, ko: 2, th: 0.6, st: [0.6, 0.2], sc: [0.5, 0.5, 1], sv: 'test', tp, zh}),
    rest = Object.fromEntries(Array.from({length: 30}, (_, i) => ['u' + i, {ok: 5, ko: 1, h: '110111', st: [0.05 * i, 0.1]}])),
    base = {[key]: JSON.stringify({...rest, [C.LEVEL]: lvl([0.1, 0.05], [-0.4, 0.9]), Aa: {ok: 3, ko: 1, st: [0.1, 0.2]}})},
    now = {[key]: JSON.stringify({...rest, [C.LEVEL]: lvl([0.12, 0.049], [-0.38, 0.88], 11), Aa: {ok: 4, ko: 1, st: [0.12, 0.19]}})};
  for (const deep of [undefined, C.DZ_DEEP]) {
    const dz = C.dataDelta(base, now, deep),
      back = C.dataPatch(base, JSON.parse(JSON.stringify(dz)));
    assert.deepStrictEqual(dz[key].p[C.LEVEL].tp, [0.12, 0.049], 'sent with its record');
    assert.deepStrictEqual(dz[key].p[C.LEVEL].zh, [-0.38, 0.88]);
    assert.strictEqual(C.dataSum(back), C.dataSum(now), 'the sheet rebuilds the copy the device holds');
  }
  // two devices: the one that played keeps its own
  const B = {[C.LEVEL]: lvl([0, 0.19], [0, 1.37], 10)},
    mine = {[C.LEVEL]: lvl([0.2, 0.1], [0.3, 1], 12)},
    theirs = {[C.LEVEL]: lvl([0, 0.19], [0, 1.37], 10)};
  const m = C.mergeProgress(B, mine, theirs)[C.LEVEL];
  assert.deepStrictEqual([m.tp, m.zh], [mine[C.LEVEL].tp, mine[C.LEVEL].zh]);
  // two accounts: the one that answered more
  const A1 = {[key]: JSON.stringify({[C.LEVEL]: lvl([0.2, 0.1], [0.3, 1], 40)})},
    A2 = {[key]: JSON.stringify({[C.LEVEL]: lvl([-0.1, 0.1], [0.1, 1], 5)})},
    u = JSON.parse(C.mergeUsers(A1, A2)[key])[C.LEVEL];
  assert.deepStrictEqual(
    [u.tp, u.zh],
    [
      [0.2, 0.1],
      [0.3, 1]
    ]
  );
  // a replay adopted: the log's; one under the Elo has none, so the device drops its own
  const rep = {P: {[C.LEVEL]: {ok: 12, ko: 2, th: 0.7, tp: [0.3, 0.1]}}},
    saved = {[C.LEVEL]: lvl([0.2, 0.1], [0.3, 1], 12)},
    got = C.replayedOf(rep, saved)[C.LEVEL];
  assert.deepStrictEqual(got.tp, [0.3, 0.1]);
  assert.strictEqual(got.zh, undefined);
  // an answer scored without the model on a record the state made: its parts go, the pace and the habit with them
  const P = {[C.LEVEL]: lvl([0.2, 0.1], [0.3, 1], 12), Aa: {ok: 3, ko: 1, th: 0.5, st: [0.1, 0.2]}};
  C.scoreAnswer(P, C.scoreIn({t: 'Aa', c: 'Aa', ok: true, k: 4, chs: [], d0: 0, sec: 3}));
  assert.ok(!('tp' in P[C.LEVEL]) && !('zh' in P[C.LEVEL]) && !('st' in P[C.LEVEL]));
});

test('the served models in the form an app holds: the time block units renamed with the pooled ones, its photos as served', () => {
  const ask = (id, s) => (s === 'coral' ? id.replace(/^coral:genus:/, '') : id),
    t = {
      ...TIME(),
      b: [
        {id: 'unit', sd: 0.1, nodes: {'coral:genus:Acropora': [0.1, 0.01]}},
        {id: 'photo', sd: 0.2, nodes: {'x.jpg': [0, 0.04]}}
      ]
    },
    models = {
      coral: {...coreModel(t), b: [{id: 'unit', sign: -1, sd: 0.6, q: 0, nodes: {'coral:genus:Acropora': [0, 0.1]}}]},
      fish: coreModel(null)
    },
    out = C.stateModelsAsk(models, ask);
  assert.deepStrictEqual(Object.keys(out.coral.t.b[0].nodes), ['Acropora']);
  assert.deepStrictEqual(out.coral.t.b[1], t.b[1]);
  assert.strictEqual(Object.keys(models.coral.t.b[0].nodes)[0], 'coral:genus:Acropora', 'the models untouched');
  assert.ok(!('t' in out.fish));
});

test("the game's question: scoreInputs names the time block's inputs only for a question the state scores", () => {
  const model = st => ({
    unit: () => ({}),
    single: 0,
    photoDiff: () => 0,
    famOf: () => 0,
    confTerm: () => 0,
    pgLook: () => false,
    startP: () => 0,
    genusDiff: () => 0,
    photoTimeQ: () => 0,
    ...(st ? {state: () => st} : {})
  });
  const x = {
    t: 'Aa',
    c: 'Aa',
    ok: true,
    k: 4,
    chs: UNITS.slice(0, 4),
    seen: [{f: 'a.jpg'}, {f: 'b.jpg'}],
    mq: 'quiz',
    sec: 4.1,
    rk: 'genus',
    zm: 1
  };
  const q = C.scoreInputs(x, model({M: coreModel(TIME()), keys: {unit: 'Aa'}}));
  assert.deepStrictEqual([q.st.cell, q.st.fs, q.st.zm], [C.fmtCell('quiz', 4, 2, 'genus'), ['a.jpg', 'b.jpg'], 1]);
  assert.ok(!('st' in C.scoreInputs(x, model(null))));
  assert.ok(!('zm' in C.scoreInputs({...x, zm: undefined}, model({M: coreModel(null), keys: {}})).st));
  // the replay reads the same from the log's row (its mode, choices, photos and rank; its Enlarged column) and gives the
  // pace the game's question gives
  const cell = C.fmtCell('quiz', 4, 2, 'genus'),
    t = {...TIME(), ...ENL(), cells: {[cell]: [2.5, 2.5]}},
    r = madeUpLog(1)[0];
  Object.assign(r, {
    0: 'p1',
    2: 'Aa',
    3: 'Aa',
    4: 1,
    5: 'quiz',
    6: 'a.jpg b.jpg',
    10: UNITS.slice(0, 4).join(' '),
    12: 4.1,
    13: 0,
    18: 'genus'
  });
  const G = C.replayProgress([r], {gen: GEN, state: {M: coreModel(copy(t)), keys: () => ({unit: 'Aa'})}}).p1.P[C.LEVEL];
  const M = coreModel(copy(t)),
    P = {},
    st = C.scoreInputs({...x, seen: [{f: 'a.jpg'}, {f: 'b.jpg'}], zm: 0}, model({M, keys: {unit: 'Aa'}})).st,
    obs = C.stateObs(M, st, {ok: true, sec: 4.1, k: 4});
  C.stateStep(C.stateParts(st, P, 'Aa', undefined, true, 1, obs), true, 0.25, 1, 1, obs);
  assert.deepStrictEqual([G.tp, G.zh], [P[C.LEVEL].tp, P[C.LEVEL].zh]);
  assert.ok(G.tp[0] < -0.3, 'the cell named by the row, its mean 2.5 against 4.1 seconds: ' + G.tp);
});
