require('./slot.js').testGuard();
// The computed guess (core/ability.js stateGuess, guessQ; REE-395, the engine rewrite's PR 7;
// docs/decisions/2026-12-09-computed-guess-switched-off.md): the guess part of the state's chance from what the player
// could not rule out among the names offered, read only from a model that carries it (M.gs), switched off with the
// state. The arithmetic, the classes of a pair, the switch (no block: every score as before), a name typed, the
// served ids renamed, and the offline estimate (tools/studies/ree395/rewrite-pr7/guess.js) on simulated answers.
const test = require('node:test'),
  assert = require('node:assert');
const C = require('../core.js');
const GU = require('../tools/studies/ree395/rewrite-pr7/guess.js');
const RG = require('../tools/studies/ree395/rewrite-pr7/replay.js');
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} ${a} vs ${b}`);
const rng = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const UNITS = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee'];
// Aa and Bb declared look-alikes; Aa, Cc share a form; Dd and Ee share none with anyone.
const U = {Aa: [['Bb'], ['M']], Bb: [['Aa'], ['B']], Cc: [[], ['M', 'S']], Dd: [[], ['T']], Ee: [[], []]};
const block = (o = {}) => ({q: o.q || {}, q0: {look: 0.8, form: 0.4, far: 0.1, all: 0.3, ...(o.q0 || {})}, u: o.u || U});
const model = gs => ({
  c: 0.5,
  p: {root: [1, 0], unit: [0.5, 0]},
  b: [{id: 'unit', sign: -1, sd: 0.7, q: 0, nodes: {}}],
  ...(gs ? {gs} : {})
});

test('the guess is E[1 / (1 + N)] over the wrong names offered, each kept with its own chance', () => {
  const M = q0 => model(block({u: {}, q0: {all: q0}}));
  close(C.stateGuess(M(1), 'Aa', ['Aa', 'Bb', 'Cc', 'Dd']), 1 / 4, 1e-12, 'every name kept: 1 in 4');
  close(C.stateGuess(M(0), 'Aa', ['Aa', 'Bb', 'Cc', 'Dd']), 1, 1e-12, 'every name ruled out: the key');
  close(C.stateGuess(M(0.5), 'Aa', ['Aa', 'Bb']), 0.5 + 0.5 / 2, 1e-12, 'one wrong name, kept half the time');
  // two names at 0.5 each: N = 0, 1, 2 with 1/4, 1/2, 1/4
  close(C.stateGuess(M(0.5), 'Aa', ['Bb', 'Cc', 'Aa']), 1 / 4 + 1 / 2 / 2 + 1 / 4 / 3, 1e-12);
  assert.strictEqual(C.stateGuess(model(), 'Aa', ['Aa', 'Bb']), null, 'no block: none');
  assert.strictEqual(C.stateGuess(M(0.5), 'Aa', ['Aa']), null, 'no wrong name offered: none');
  assert.strictEqual(C.stateGuess(M(0.5), 'Aa', []), null);
  // the same arithmetic as the offline tool's
  close(C.stateGuess(M(0.3), 'Aa', ['Aa', 'Bb', 'Cc', 'Dd']), GU.guessOf([0.3, 0.3, 0.3]), 1e-12);
});

test("a pair's rate: its own, else its class's (look, form, far), else all", () => {
  const M = model(block({q: {Aa: {Dd: 0.05}}}));
  const g = (t, b) => C.stateGuess(M, t, [t, b]);
  close(g('Aa', 'Bb'), 1 - 0.8 / 2, 1e-12, 'a declared look-alike');
  close(g('Bb', 'Aa'), 1 - 0.8 / 2, 1e-12, 'either way round');
  close(g('Aa', 'Cc'), 1 - 0.4 / 2, 1e-12, 'a form shared');
  close(g('Cc', 'Dd'), 1 - 0.1 / 2, 1e-12, 'far');
  close(g('Aa', 'Dd'), 1 - 0.05 / 2, 1e-12, "the pair's own estimate wins");
  close(g('Dd', 'Aa'), 1 - 0.1 / 2, 1e-12, 'a directed pair: the other way is its class');
  close(g('Aa', 'Zz'), 1 - 0.3 / 2, 1e-12, 'a unit the model does not describe: all');
  // a class the block lacks falls back on all; no rate at all: none (the caller keeps 1 / k)
  close(C.stateGuess(model({q: {}, q0: {all: 0.2}, u: U}), 'Cc', ['Cc', 'Dd']), 0.9, 1e-12);
  assert.strictEqual(C.stateGuess(model({q: {}, q0: {}, u: U}), 'Cc', ['Cc', 'Dd']), null);
  assert.strictEqual(C.stateGuess(model({q: {Aa: {Bb: 2}}, q0: {}, u: U}), 'Aa', ['Aa', 'Bb']), null, 'a rate outside [0, 1] is no rate');
  // the tool reads the block as the core does
  const R = rng(3),
    names = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee', 'Zz'];
  for (let i = 0; i < 50; i++) {
    const t = names[Math.floor(R() * 5)],
      wr = names.filter(n => n !== t && R() < 0.6);
    if (!wr.length) continue;
    const gs = block({q: {Aa: {Dd: 0.05}, Cc: {Bb: 0.7}}});
    close(C.stateGuess(model(gs), t, [t, ...wr]), GU.guessOf(wr.map(b => GU.pairQ(gs, t, b))), 1e-12);
  }
});

// A small log (the state test's shape): four names offered, some typed, some 2-plausible.
function fixedLog(n = 200) {
  const R = rng(11),
    rows = [];
  for (let i = 0; i < n; i++) {
    const p = i % 3 ? 'p1' : 'p2',
      t = UNITS[Math.floor(R() * 4)],
      ok = R() < 0.7 ? 1 : 0,
      typed = i % 11 === 0,
      chs = UNITS.slice(0, 4),
      wrong = chs.find(u => u !== t),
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
        typed ? '' : chs.join(' ')
      ];
    r[12] = 3 + (i % 5);
    r[C.LOG_SUBJ] = 'coral';
    r[C.LOG_SC] = {d: Math.round((R() - 0.5) * 200) / 100, m: 0, i: 0};
    r[C.LOG_RID] = 'a' + i;
    for (let j = 0; j < r.length; j++) if (r[j] === undefined) r[j] = null;
    rows.push(r);
  }
  return rows;
}
const GEN = Object.fromEntries(UNITS.map(u => [u, {look: [], fam: ''}]));

test('the switch: without the block every score is as before; with it, the chance is G + (1 - G) s on the same s', () => {
  const rows = fixedLog(),
    keys = r => ({unit: r[2]});
  const off = C.replayProgress(rows, {gen: GEN});
  const st0 = [],
    st1 = [];
  const a = C.replayProgress(rows, {gen: GEN, state: {M: model(), keys}, onAnswer: (r, x) => st0.push([r, x.e, x.k])});
  const b = C.replayProgress(rows, {gen: GEN, state: {M: model(), keys}});
  assert.deepStrictEqual(a, b, 'a model without the block: the same replay twice');
  assert.ok(!JSON.stringify(off).includes('"st"'), 'the state itself stays off without its option');
  // with the block, the first answer of each player is predicted from the same parts: its chance is the computed
  // guess's on the recognition the state without it had
  const gs = block();
  C.replayProgress(rows, {gen: GEN, state: {M: model(gs), keys}, onAnswer: (r, x) => st1.push([r, x.e])});
  assert.strictEqual(st1.length, st0.length);
  ['p1', 'p2'].forEach(p => {
    const i = st0.findIndex(([r]) => r[0] === p),
      [r, e0, k] = st0[i],
      s = isFinite(k) ? (e0 - 1 / k) / (1 - 1 / k) : e0,
      t = r[2],
      G = isFinite(k)
        ? GU.guessOf(
            UNITS.slice(0, 4)
              .filter(x => x !== t)
              .map(x => GU.pairQ(gs, t, x))
          )
        : 0;
    close(st1[i][1], G + (1 - G) * s, 1e-9, 'the first answer of ' + p);
  });
  // a name typed has no guess, with or without the block
  const typed = st0.map(([r], i) => i).filter(i => /\|t/.test(st0[i][0][5]));
  const p1First = st0.findIndex(([r]) => r[0] === 'p1');
  assert.ok(typed.length > 0);
  if (/\|t/.test(st0[p1First][0][5])) close(st1[p1First][1], st0[p1First][1], 1e-12);
  // the guess changes the chances, and so the steps
  assert.ok(st1.some(([, e], i) => Math.abs(e - st0[i][1]) > 1e-6));
});

test("the served models' ids: the guess's pairs and descriptors are renamed as the unit level's", () => {
  const M = {...model(), gs: {q0: {all: 0.3}, q: {'x:A': {'x:B': 0.5}}, u: {'x:A': [['x:B'], ['M']], 'x:B': [[], ['M']]}}};
  const ask = id => String(id).replace('x:', '');
  const out = C.stateModelsAsk({s: M}, ask).s;
  assert.deepStrictEqual(out.gs, {q0: {all: 0.3}, q: {A: {B: 0.5}}, u: {A: [['B'], ['M']], B: [[], ['M']]}});
  assert.deepStrictEqual(M.gs.q, {'x:A': {'x:B': 0.5}}, 'the served model is untouched');
  assert.ok(!('gs' in C.stateModelsAsk({s: model()}, ask).s), 'no block: none added');
});

test('the offline estimate recovers the rates of simulated pairs, by class and by pair', () => {
  // players who recognise with chance s and otherwise pick at random among the key and the names they could not rule
  // out, each kept with its pair's true rate
  const truth = {look: 0.85, form: 0.45, far: 0.08},
    special = {Cc: {Aa: 0.95}}, // a form pair kept far more than its class
    R = rng(5),
    rows = [];
  for (let i = 0; i < 30000; i++) {
    const t = UNITS[Math.floor(R() * 5)],
      wr = UNITS.filter(n => n !== t)
        .sort(() => R() - 0.5)
        .slice(0, 3),
      s = 0.2 + 0.6 * R(),
      q = wr.map(b => ((special[t] || {})[b] !== undefined ? special[t][b] : truth[GU.classOf(U, t, b)]));
    let ok,
      a = t;
    if (R() < s) ok = true;
    else {
      const kept = wr.filter((b, j) => R() < q[j]),
        pool = [t, ...kept];
      a = pool[Math.floor(R() * pool.length)];
      ok = a === t;
    }
    rows.push({t, wr, s, ok, a});
  }
  const G = GU.fitGuess(rows, U, {mode: 'class'});
  close(G.gs.q0.look, truth.look, 0.06, 'look');
  close(G.gs.q0.far, truth.far, 0.03, 'far');
  close(G.gs.q.Cc.Aa, 0.95, 0.08, 'a pair of its own');
  close(G.gs.q.Dd.Ee, truth.far, 0.05);
  assert.ok(G.n.picks > 1000 && G.iter < 200);
  // pooled: one rate for every pair; the classes then all take it
  const P = GU.fitGuess(rows, U, {mode: 'pooled'});
  assert.deepStrictEqual(P.gs.u, {});
  assert.ok(P.gs.q0.look === P.gs.q0.all && P.gs.q0.far === P.gs.q0.all);
  // classes only: no pair of its own
  assert.deepStrictEqual(GU.fitGuess(rows, U, {mode: 'classOnly'}).gs.q, {});
  // the shares of the wrong answers follow the rates
  const sh = GU.wrongShares([0.9, 0.1, 0.1]);
  close(
    sh.reduce((x, y) => x + y, 0),
    1,
    1e-12
  );
  assert.ok(sh[0] > 0.7);
  assert.deepStrictEqual(GU.wrongShares([0, 0]), [0.5, 0.5]);
});

test('every format: a Find the X trains the guess and takes it from its tiles’ units, as a naming question from its names’', () => {
  // the judge: any answer with wrong alternatives offered joins the estimate, a tile tapped as a name chosen (its format kept)
  const row = mode => ['p', 0, 'Aa', 'Bb', 0, mode, '', null, null, '', 'Aa Bb Cc Dd'],
    a = {e: 0.7, k: 4};
  const named = RG.trainRow({fit: true, fmt: 'k4', row: row('quiz')}, a);
  assert.deepStrictEqual(named.wr, ['Bb', 'Cc', 'Dd']);
  close(named.s, (0.7 - 0.25) / 0.75, 1e-12);
  const find = RG.trainRow({fit: false, fmt: 'find', row: row('quiz|f')}, a);
  assert.deepStrictEqual(
    [find.t, find.wr, find.a, find.ok, find.f],
    ['Aa', ['Bb', 'Cc', 'Dd'], 'Bb', false, 'find'],
    'a tile of Bb tapped: a pick of Bb'
  );
  assert.strictEqual(RG.trainRow({fit: true, row: row('quiz')}, {e: 0.7, k: Infinity}), null, 'typed');
  assert.strictEqual(RG.trainRow({fit: true, row: [...row('quiz').slice(0, 10), 'Aa']}, a), null, 'no wrong alternative offered');
  assert.ok(RG.judgedRow({fit: false, fmt: 'find', e: 0.7, row: Object.assign([], {[C.LOG_SC]: {d: 0}})}), 'a Find the X is judged');
  // the core: the same parts and answer, as a naming question and as a Find the X, under a model with the block (a fresh
  // model each time: the pooled side moves with an answer); pooled across formats, both take the same guess
  const q = (fx, M = model(block()), fmt = fx ? 'find' : 'k4') => ({
    t: 'Cc',
    c: fx ? '' : 'Dd',
    ok: false,
    k: 4,
    chs: ['Aa', 'Bb', 'Cc', 'Dd'],
    ph: [],
    d0: 0,
    ...(fx ? {fx: true} : {}),
    st: {M, keys: {unit: 'Cc', fmt}}
  });
  const s = C.scoreAnswer({}, q(false, model())).e,
    r = (s - 0.25) / 0.75,
    G = GU.guessOf(['Aa', 'Bb', 'Dd'].map(b => GU.pairQ(block(), 'Cc', b)));
  close(C.scoreAnswer({}, q(true)).e, G + (1 - G) * r, 1e-9, 'a Find the X takes the computed guess from its tiles');
  close(C.scoreAnswer({}, q(false)).e, G + (1 - G) * r, 1e-9, 'a naming question from its names');
});

test("the format parts: a format's factor, a pair's own rate on a format, a format read the other way round", () => {
  const base = block({q: {Cc: {Aa: 0.5}, Aa: {Cc: 0.9}}}),
    g = (gs, f) => C.stateGuess(model(gs), 'Cc', ['Cc', 'Aa'], f);
  close(g(base, 'find'), 1 - 0.5 / 2, 1e-12, 'no part: pooled across the formats');
  close(g({...base, f: {find: 0.4}}, 'find'), 1 - 0.2 / 2, 1e-12, "the format's factor");
  close(g({...base, f: {find: 0.4}}, 'k4'), 1 - 0.5 / 2, 1e-12, 'another format keeps the shared rate');
  close(g({...base, f: {find: 3}}, 'find'), 1 - 1 / 2, 1e-12, 'at most 1');
  close(g({...base, f: {find: 0.4}, qf: {find: {Cc: {Aa: 0.7}}}}, 'find'), 1 - 0.7 / 2, 1e-12, "the pair's own rate on the format");
  close(g({...base, r: {find: 1}}, 'find'), 1 - 0.9 / 2, 1e-12, 'read the other way round: Aa asked, Cc offered');
  // the tool reads them as the core does
  const gs = {...base, f: {find: 0.4}, qf: {find: {Cc: {Bb: 0.33}}}, r: {}};
  ['Aa', 'Bb', 'Dd'].forEach(b => close(C.stateGuess(model(gs), 'Cc', ['Cc', b], 'find'), 1 - GU.pairQ(gs, 'Cc', b, 'find') / 2, 1e-12, b));
  // the served ids: a format's own pairs are renamed too
  const out = C.stateModelsAsk(
    {s: {...model(), gs: {q0: {all: 0.3}, q: {}, u: {}, qf: {find: {'x:A': {'x:B': 0.2}}}, f: {find: 0.5}}}},
    id => id.replace('x:', '')
  ).s;
  assert.deepStrictEqual(out.gs.qf, {find: {A: {B: 0.2}}});
  assert.deepStrictEqual(out.gs.f, {find: 0.5});
});

test("the deviations' spread is the data's: none when the formats agree, found when one departs", () => {
  // simulated players on two formats with the same pair table, then with one format whose pairs depart
  const sim = (depart, seed) => {
    const R = rng(seed),
      rows = [],
      truth = {look: 0.85, form: 0.45, far: 0.08};
    for (let i = 0; i < 40000; i++) {
      const f = i % 2 ? 'k4' : 'find',
        t = UNITS[Math.floor(R() * 5)],
        wr = UNITS.filter(n => n !== t)
          .sort(() => R() - 0.5)
          .slice(0, 3),
        s = 0.2 + 0.6 * R(),
        q = wr.map(b => {
          const x = truth[GU.classOf(U, t, b)];
          // on the departing format, half the pairs kept 4 times as often, the other half a quarter as often
          return f === 'find' && depart ? Math.min(1, ((t + b).length + t.charCodeAt(0) + b.charCodeAt(1)) % 2 ? x * 4 : x / 4) : x;
        });
      let ok,
        a = t;
      if (R() < s) ok = true;
      else {
        const pool = [t, ...wr.filter((b, j) => R() < q[j])];
        a = pool[Math.floor(R() * pool.length)];
        ok = a === t;
      }
      rows.push({t, wr, s, ok, a, f});
    }
    return rows;
  };
  const same = GU.fitGuess(sim(false, 9), U, {mode: 'class', level: true, dev: true});
  assert.ok(same.dev.beta > 50, 'the same table: the deviations shrink to nothing (beta ' + same.dev.beta + ')');
  const apart = GU.fitGuess(sim(true, 9), U, {mode: 'class', level: true, dev: true});
  assert.ok(apart.dev.beta < 5 && apart.dev.cv > 0.4, 'one format departs: a spread is found (cv ' + apart.dev.cv + ')');
  assert.ok(apart.gs.qf && apart.gs.qf.find, "the departing format's own rates are kept");
  // the negative binomial at a huge beta is the Poisson's
  const cells = [
    {y: 2, mu: 1.5},
    {y: 0, mu: 0.7}
  ];
  const pois = cells.reduce((t, c) => t + c.y * Math.log(c.mu) - c.mu - (c.y === 2 ? Math.log(2) : 0), 0);
  close(GU.nbLogLik(cells, 1e7), pois, 1e-4);
});

test('the state switched on: only the corals’ served model carries a guess block (the refit of REE-478), every other subject keeps 1 / k', () => {
  const served = require('../tools/studies/ree395/rewrite-pr6/timereplay.js').replayInputs().models,
    ids = Object.keys(served);
  assert.ok(ids.length >= 2, 'the served models are read');
  assert.deepStrictEqual(
    ids.filter(s => 'gs' in served[s]),
    ['coral'],
    'the corals’ class rates, which passed their test; no other block served'
  );
  ids.forEach(s => {
    assert.ok(C.stateOn(s), s + ': the state is switched on (#1846)');
    const {gs, ...state} = served[s];
    assert.deepStrictEqual(RG.withoutGuess(served[s]), state, s + ': the judge keeps the current model without its guess');
    if (!('gs' in served[s])) assert.strictEqual(C.stateGuess(served[s], 'a', ['a', 'b', 'c']), null, s + ': the guess stays 1 / k');
  });
  // the corals' block: class rates alone, no pair of its own (Pierre, 2026-12-10, «ok pour ta recommandation»)
  assert.deepStrictEqual(Object.keys(served.coral.gs).sort(), ['q0', 'u']);
});

test("the judge's question and the served block's form", () => {
  const x = {row: ['p', 0, 'Aa', 'Bb', 0, 'quiz', '', null, null, '', 'Bb Aa Cc Cc']};
  assert.deepStrictEqual(RG.question(x), {t: 'Aa', wr: ['Bb', 'Cc'], a: 'Bb', ok: false, f: ''});
  // Holm over the format parts: a part passes only on a positive gain within the corrected level
  const H = RG.holm([
    {part: 'a', mean: 0.01, p1: 0.01},
    {part: 'b', mean: 0.01, p1: 0.06},
    {part: 'c', mean: -0.01, p1: 0.001}
  ]);
  assert.deepStrictEqual(
    H.map(x => [x.part, x.passes]),
    [
      ['a', true],
      ['b', false],
      ['c', false]
    ]
  );
  const gs = {q0: {all: 0.3}, q: {Acropora: {Montipora: 0.5}}, u: {Acropora: [['Montipora'], ['B']], Montipora: [[], ['E', 'B']]}};
  const out = RG.servedBlock('coral', gs);
  const up = C.idAsk(['coral']);
  assert.deepStrictEqual(Object.keys(out.q), [up('Acropora', 'coral')]);
  assert.deepStrictEqual(out.u[up('Montipora', 'coral')], [[], ['B', 'E']]);
  assert.deepStrictEqual(out.u[up('Acropora', 'coral')][0], [up('Montipora', 'coral')]);
});

test("the corals' descriptors keep each genus's growth forms, by either spelling of its id, as the served guess holds them", () => {
  const served = require('../tools/studies/ree395/switchon/served.js').buildRefit().coral.gs.u,
    up = C.idAsk(['coral']),
    names = ['Acropora', 'Montipora', 'Porites', 'Galaxea'];
  for (const list of [names, names.map(n => up(n, 'coral'))]) {
    const u = RG.subjectDescriptors('coral', {}, list);
    list.forEach((n, i) => {
      const forms = served[up(names[i], 'coral')][1];
      assert.ok(forms.length > 0, n);
      assert.deepStrictEqual([...u[n][1]].sort(), [...forms].sort(), n);
    });
  }
});
