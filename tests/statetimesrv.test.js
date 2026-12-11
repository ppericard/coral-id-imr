require('./slot.js').testGuard();
// The time block in the model the sheet serves (REE-406 lane T4; docs/decisions/2026-12-08-response-time-in-the-state.md;
// tools/studies/ree395/switchon/served.js timeOf): each subject's M.t written from the offline fit's block
// (rewrite-pr5 params.json), only what the fit judged, the links at their decided size (0 when off), read by a device
// only from the script that serves it (core.js STATE_TIME_SHEET, rule D4). The state's switch stays off; with it on (here
// only), the block adds the pace and the habit and moves nothing else while every link is at 0. Made-up answers only:
// no sheet, no real data (rules D1, L12).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const SRV = require('../tools/studies/ree395/switchon/served.js');
const ROOT = path.join(__dirname, '..');
const GS = fs.readFileSync(path.join(ROOT, 'tools', 'sync', 'src', 'statemodel.gs'), 'utf8');
const STM = new Function(GS.replace('\nconst STATE_MODEL_ = ', '\nreturn '))();
const PARAMS = JSON.parse(fs.readFileSync(SRV.PARAMS, 'utf8'));
const copy = x => JSON.parse(JSON.stringify(x));
const blockOf = s => PARAMS.subjects[s].time;
const partOf = (s, id) => blockOf(s).parts.find(p => p.id === id);
const kOf = s => (STM[s].sc && STM[s].sc.k) || 1;

test("the served block is the fit's, field by field: the corals with their enlarging side, the fish without, no sea slugs", () => {
  assert.strictEqual(GS, SRV.gsText(SRV.build()), 'statemodel.gs is what served.js builds (served.js --fix)');
  ['coral', 'fish'].forEach(s => {
    const T = blockOf(s),
      t = STM[s].t;
    assert.ok(t, s + ' serves a block');
    assert.strictEqual(t.sigma, T.sigma);
    assert.deepStrictEqual(t.cell0, T.cell_default);
    assert.deepStrictEqual(t.pace, [T.pace.sd, T.pace.noise]);
    // every format cell with a mean, its two means; one without either falls to cell0 in the core, so it is left out
    Object.entries(T.cells).forEach(([c, [r, w]]) =>
      r === null && w === null ? assert.ok(!(c in t.cells), c) : assert.deepStrictEqual(t.cells[c], [r, w], c)
    );
    assert.deepStrictEqual(Object.keys(t.cells).sort(), Object.keys(t.cells));
    // the unit's time intensity, on in both: its spread and every node's [mean, variance]
    const U = partOf(s, 'U');
    assert.ok(U.on);
    assert.deepStrictEqual(t.b, [
      {id: 'unit', sd: U.sd, nodes: Object.fromEntries(Object.entries(U.nodes).map(([k, [m, v]]) => [k, [m, v]]))}
    ]);
    assert.ok(!partOf(s, 'P').on && !t.b.some(L => L.id === 'photo'), "each photo's time intensity is off: not served");
    // every time link judged and off: 0; nothing decided, so no player-side decision is served
    assert.deepStrictEqual(Object.keys(t.link).sort(), s === 'coral' ? ['E', 'EX', 'R', 'W', 'X'] : ['R', 'W', 'X']);
    Object.values(t.link).forEach(x => assert.strictEqual(x, 0));
    assert.ok(!('decided' in t));
  });
  // the corals' enlarging side: the photos' propensity (on), the base, the habit, eta on the served model's scale
  const E = blockOf('coral').enlarging,
    EP = partOf('coral', 'EP'),
    enl = STM.coral.t.enl;
  assert.ok(EP.on);
  assert.strictEqual(enl.base, E.base);
  assert.deepStrictEqual(enl.habit, [E.habit.sd, E.habit.noise]);
  assert.ok(Math.abs(enl.eta - E.eta_mean * kOf('coral')) < 1e-4, 'eta times k');
  assert.strictEqual(enl.b.length, 1);
  assert.strictEqual(enl.b[0].id, 'photo');
  assert.strictEqual(enl.b[0].sd, EP.sd);
  // gamma and kappa_e at 0: the propensity's 1,547 nodes are not served, the level keeps its spread (served.js enlB)
  assert.ok(Object.keys(EP.nodes).length > 1000);
  assert.deepStrictEqual(enl.b[0].nodes, {});
  assert.ok(GS.length < 20000, 'the served models stay small: ' + GS.length);
  // the fish: the enlarging families cannot tell (one test player with 10 enlarged answers): no enlarging side, no E, EX
  assert.strictEqual(blockOf('fish').enlarging, null);
  assert.ok(!('enl' in STM.fish.t));
  // the sea slugs: the measure cannot tell: no block at all
  assert.ok(blockOf('seaslug').verdict);
  assert.ok(!('t' in STM.seaslug));
  // the unit nodes in the served ids, the photos as the game names them (the files a question shows: core.js stateObs fs)
  assert.ok(Object.keys(STM.coral.t.b[0].nodes).every(k => k.startsWith('coral:genus:')));
  assert.ok(Object.keys(STM.fish.t.b[0].nodes).every(k => k.startsWith('fish:')));
  const DATA = fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8');
  const files = Object.keys(EP.nodes);
  assert.ok(files.filter(f => DATA.includes(`"f":"${f}"`)).length > files.length * 0.9, 'the propensity keyed by photo file');
});

test('only what the fit judged is served: a level only when on, a link at its size when on and 0 when off, none unjudged', () => {
  const T = copy(blockOf('coral')),
    set = (id, x) =>
      Object.assign(
        T.parts.find(p => p.id === id),
        x
      );
  // a photo time intensity switched on: its level served; a level off keeps nothing
  set('P', {on: true, why: 'held-out gain beyond chance', nodes: {'a.jpg': [0.1, 0.02, 9]}});
  let t = SRV.timeOf(T, 1);
  assert.deepStrictEqual(t.b[1], {id: 'photo', sd: T.parts.find(p => p.id === 'P').sd, nodes: {'a.jpg': [0.1, 0.02]}});
  set('U', {on: false, why: 'held-out gain within chance'});
  t = SRV.timeOf(T, 1);
  assert.deepStrictEqual(
    t.b.map(L => L.id),
    ['photo']
  );
  // links on: at their size, on the served model's scale (k: R, W, E over k; X, EX times k)
  set('R', {on: true, size: 0.3, why: 'held-out gain beyond chance'});
  set('X', {on: true, size: 0.5, why: 'held-out gain beyond chance'});
  set('EX', {on: true, size: 0.2, why: 'held-out gain beyond chance'});
  t = SRV.timeOf(T, 1.25);
  assert.deepStrictEqual(t.link, {R: 0.24, W: 0, X: 0.625, E: 0, EX: 0.25});
  // an enlarging link on (EX here, E alike): the photos' propensity is served with its nodes again
  const EPn = T.parts.find(p => p.id === 'EP').nodes;
  assert.strictEqual(Object.keys(t.enl.b[0].nodes).length, Object.keys(EPn).length);
  Object.entries(EPn).forEach(([f, [m, v]]) => assert.deepStrictEqual(t.enl.b[0].nodes[f], [m, v], f));
  const T2 = copy(T);
  Object.assign(
    T2.parts.find(p => p.id === 'EX'),
    {on: false}
  );
  Object.assign(
    T2.parts.find(p => p.id === 'E'),
    {on: true, size: 0.1}
  );
  assert.strictEqual(Object.keys(SRV.timeOf(T2, 1).enl.b[0].nodes).length, Object.keys(EPn).length);
  Object.assign(
    T2.parts.find(p => p.id === 'E'),
    {on: false}
  );
  assert.deepStrictEqual(SRV.timeOf(T2, 1).enl.b, [{id: 'photo', sd: T2.parts.find(p => p.id === 'EP').sd, nodes: {}}]);
  // a link the fit could not judge is left out (the core reads it as 0 all the same)
  set('W', {on: false, why: 'not testable on this base'});
  set('E', {on: false, why: 'the measure cannot tell'});
  t = SRV.timeOf(T, 1);
  assert.deepStrictEqual(Object.keys(t.link).sort(), ['EX', 'R', 'X']);
  // a player-side link on, with no decision served: the core keeps it at 0 (stateLink), the pooled side's is read
  assert.ok(!('decided' in t));
  assert.strictEqual(C.stateLink(t, 'R'), 0);
  assert.strictEqual(C.stateLink(t, 'X'), 0.5);
  // the enlarging side only where the fit could tell; the photos' propensity only when on
  const F = copy(T);
  F.enlarging = null;
  assert.ok(!('enl' in SRV.timeOf(F, 1)));
  assert.ok(!('E' in SRV.timeOf(F, 1).link) && !('EX' in SRV.timeOf(F, 1).link));
  Object.assign(
    T.parts.find(p => p.id === 'EP'),
    {on: false, why: 'held-out gain within chance'}
  );
  assert.deepStrictEqual(SRV.timeOf(T, 1).enl.b, []);
  // a subject whose block cannot tell, or none: no block
  assert.strictEqual(SRV.timeOf(blockOf('seaslug'), 1), null);
  assert.strictEqual(SRV.timeOf(undefined, 1), null);
  assert.strictEqual(SRV.timeOf({...copy(blockOf('fish')), sigma: null}, 1), null);
});

test("the model's version follows its block: a new v for the corals and the fish, the sea slugs' unchanged, the switch-on names it", () => {
  const pr6 = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/studies/ree395/rewrite-pr6/state.json'), 'utf8')),
    mem = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/studies/ree395/photo-memory/state.json'), 'utf8')),
    pri = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/studies/ree395/switchon/priors.json'), 'utf8'));
  const before = SRV.served(pr6, mem, pri),
    now = SRV.served(pr6, mem, pri, PARAMS);
  ['coral', 'fish', 'seaslug'].forEach(s => {
    const {v, t, ...rest} = now[s];
    assert.strictEqual(v, SRV.fp(t ? {...rest, t} : rest), s + ': v is the fingerprint of the model as served');
    assert.deepStrictEqual({...rest, v: before[s].v}, before[s], s + ': the rest of the model as before');
    assert.strictEqual(v !== before[s].v, !!t, s + ': a new version exactly where a block is served');
  });
  // the rules version in force names the model with its block (the switch-on's, docs/decisions/2026-12-08-player-state-
  // switched-on.md, then each refit's, docs/decisions/2026-12-11-engine-refit.md), so every replay under it reads the
  // block the sheet serves
  const refit = SRV.buildRefit();
  ['coral', 'fish', 'seaslug'].forEach(s => {
    const named = C.rvsOf(s).filter(e => 'sv' in e);
    assert.strictEqual(C.stateOn(s), true, s);
    assert.strictEqual(named[0].sv, now[s].v, s + ': the switch-on names the model with its block');
    assert.strictEqual(named[named.length - 1].sv, refit[s].v, s + ': the refit in force names its own');
    assert.strictEqual('t' in refit[s], 't' in now[s], s + ': which carries a block where the fit has one (on its own scale k)');
  });
});

test('the gate (rule D4): a device reads the block only from the script that serves it', () => {
  assert.ok(C.STATE_TIME_SHEET > C.STATE_SHEET && C.STATE_TIME_SHEET > C.SHEET_FLOOR);
  const served = copy(STM);
  assert.strictEqual(C.stateServed(served, C.STATE_SHEET - 1), null, 'no model below the state model script');
  assert.strictEqual(C.stateServed(served, undefined), null);
  const old = C.stateServed(served, C.STATE_TIME_SHEET - 1);
  ['coral', 'fish', 'seaslug'].forEach(s => {
    assert.ok(!('t' in old[s]), s + ': no block below its script');
    const {t, ...rest} = STM[s];
    assert.deepStrictEqual(old[s], rest, s + ': the rest as served');
  });
  assert.deepStrictEqual(served, STM, 'the reply untouched');
  assert.strictEqual(C.stateServed(served, C.STATE_TIME_SHEET), served, 'from its script: as served');
  assert.strictEqual(C.stateServed(served, String(C.STATE_TIME_SHEET + 3)), served);
  // the reply's units in the app's form: the block's unit nodes renamed with the pooled ones, its photos as served
  const ask = (id, s) => (s === 'coral' ? id.replace(/^coral:genus:/, '') : id),
    out = C.stateModelsAsk(STM, ask);
  assert.ok(Object.keys(out.coral.t.b[0].nodes).every(k => !k.includes(':')));
  assert.strictEqual(out.coral.t.enl, STM.coral.t.enl);
});

// A made-up corals' log in the replay's row layout (tests/statesrv.test.js log's), on served units and photos, with
// seconds (r[12]) and the enlarging mark (r[13]).
function log(n = 240) {
  const units = Object.keys(STM.coral.t.b[0].nodes).slice(0, 6),
    files = Object.keys(partOf('coral', 'EP').nodes).slice(0, 23),
    rows = [];
  let seed = 7;
  const R = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < n; i++) {
    const t = units[Math.floor(R() * units.length)],
      ok = R() < 0.7 ? 1 : 0,
      r = [
        ['p1', 'p2', 'p3'][i % 3],
        1000 + i,
        t,
        ok ? t : units.find(u => u !== t),
        ok,
        i % 7 === 0 ? 'quiz|k2' : 'quiz',
        files[i % files.length],
        null,
        null,
        '',
        units.slice(0, 4).join(' ')
      ];
    r[12] = i % 11 === 0 ? null : Math.round((2 + R() * 12) * 10) / 10;
    r[13] = i % 13 === 0 ? null : R() < 0.15 ? 1 : 0;
    r[C.LOG_SUBJ] = 'coral';
    r[C.LOG_SC] = {d: Math.round((R() - 0.5) * 200) / 100, m: 0, i: 0};
    r[C.LOG_RID] = 'a' + i;
    for (let j = 0; j < r.length; j++) if (r[j] === undefined) r[j] = null;
    rows.push(r);
  }
  return {rows, units};
}

test('switched on, the served block adds the pace and the habit, and moves nothing else while its links are 0', () => {
  const {rows, units} = log(),
    GEN = Object.fromEntries(units.map(u => [u, {look: [], fam: ''}])),
    // the rules version that names the model of statemodel.gs (STM): the one before the refit's (REE-478), whose own
    // model carries the same block (tests/staterefit.test.js)
    e = {v: C.STATE_REFIT_RVS.coral.v - 1};
  assert.ok(C.stateOn('coral'));
  {
    const run = models => C.replayProgress(rows, {gen: GEN, state: C.stateFor('coral', e.v, models, {})}),
      timed = run(STM),
      none = run(C.stateServed(STM, C.STATE_TIME_SHEET - 1));
    const out = copy(timed);
    let tp = 0,
      zh = 0;
    Object.values(out).forEach(pl => {
      const G = pl.P[C.LEVEL];
      assert.ok(Array.isArray(G.st));
      if (G.tp) tp++;
      if (G.zh) zh++;
      delete G.tp;
      delete G.zh;
    });
    assert.strictEqual(tp, 3, 'every player has a pace: the seconds were read');
    assert.strictEqual(zh, 3, 'and a habit: the marks were read');
    assert.strictEqual(JSON.stringify(out), JSON.stringify(none), 'every other byte as without the block');
    // what an answer adds to the saved record: the pace and the habit, two [mean, variance] pairs in the global level's
    Object.values(timed).forEach(pl => {
      const G = pl.P[C.LEVEL],
        extra = JSON.stringify({tp: G.tp, zh: G.zh}).length;
      assert.ok(extra < 80, String(extra));
    });
    // a photo with no served propensity node is read at 0 with the level's spread (core.js stateParts, the node of a
    // pooled level it does not hold): the replay is the one with every photo of the log served at [0, sd^2], byte for
    // byte, and not the one with the fit's nodes (which move the habit)
    const files = [...new Set(rows.map(r => r[6]))],
      at = nodes => {
        const M = copy(STM);
        M.coral.t.enl.b[0].nodes = nodes;
        return M;
      },
      sd = STM.coral.t.enl.b[0].sd,
      zeros = run(at(Object.fromEntries(files.map(f => [f, [0, sd * sd]])))),
      fitted = run(at(Object.fromEntries(files.map(f => [f, partOf('coral', 'EP').nodes[f].slice(0, 2)]))));
    assert.strictEqual(JSON.stringify(zeros), JSON.stringify(timed), 'a missing node: 0 with the spread');
    assert.notStrictEqual(JSON.stringify(fitted), JSON.stringify(timed), "the fit's nodes are read when served");
    const strip = P =>
      JSON.stringify(
        Object.fromEntries(
          Object.entries(copy(P)).map(([id, pl]) => {
            delete pl.P[C.LEVEL].zh;
            return [id, pl];
          })
        )
      );
    assert.strictEqual(strip(fitted), strip(timed), 'with E and EX at 0 they move only the habit, never the ability');
    // the served model untouched by the replays (the device reads it as served: fix)
    assert.strictEqual(JSON.stringify(STM), JSON.stringify(new Function(GS.replace('\nconst STATE_MODEL_ = ', '\nreturn '))()));
  }
});
