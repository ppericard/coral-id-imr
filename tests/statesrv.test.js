require('./slot.js').testGuard();
// The player state's switch-on plumbing (docs/LEARNING.md "The player state", its switch; the decision of 2026-12-08,
// docs/decisions/2026-12-08-player-state-served.md): the model the sheet serves, the readers on its scale, the
// first-launch priors, the sea slugs' start, the record's parts through merges and lighter saves, and the switch itself,
// on in every subject from its rules version (docs/decisions/2026-12-08-player-state-switched-on.md). Under the rules
// before it, everything is as before, byte for byte; under the rules in force, every reader reads the state through one
// map.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const SRV = require('../tools/studies/ree395/switchon/served.js');
const ROOT = path.join(__dirname, '..');
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} ${a} vs ${b}`);
const rng = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const normal = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
const SUBJ = ['coral', 'fish', 'seaslug'];

// The models the sheet holds, as its two tables hold them: the models of the switch-on (tools/sync/src/statemodel.gs,
// STM0) and the refit's (tools/sync/src/staterefit.gs: REE-478, switched on 2026-12-11). STM: the models it serves, each
// subject's the one its rules in force name (core.js stateServing, Code.gs stmNow_).
const GS = fs.readFileSync(path.join(ROOT, 'tools', 'sync', 'src', 'statemodel.gs'), 'utf8');
const gsModels = () =>
  new Function(/\nconst STATE_MODEL_ = (\{.*\});\n$/.test(GS) ? GS.replace('\nconst STATE_MODEL_ = ', '\nreturn ') : 'throw 1')();
const STM0 = gsModels();
const gsRefit = () =>
  new Function(
    fs.readFileSync(path.join(ROOT, 'tools', 'sync', 'src', 'staterefit.gs'), 'utf8').replace('\nconst STATE_REFIT_ = ', '\nreturn ')
  )();
const REFIT = gsRefit();
const STM = C.stateServing([STM0, REFIT]);

// A made-up log in the replay's row layout (tests/state.test.js fixedLog's shape), on coral units, with photos.
const UNITS = ['coral:genus:Aa', 'coral:genus:Bb', 'coral:genus:Cc', 'coral:genus:Dd'];
const GEN = Object.fromEntries(UNITS.map(u => [u, {look: [], fam: ''}]));
function log(n = 160, who = ['p1', 'p2']) {
  const R = rng(11),
    rows = [];
  for (let i = 0; i < n; i++) {
    const p = who[i % who.length],
      t = UNITS[Math.floor(R() * UNITS.length)],
      ok = R() < 0.72 ? 1 : 0,
      r = [
        p,
        1000 + i,
        t,
        ok ? t : UNITS.find(u => u !== t),
        ok,
        i % 6 === 0 ? 'quiz|k2' : 'quiz',
        `ph${i % 17}.jpg`,
        null,
        null,
        '',
        UNITS.join(' ')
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
// The photo records of that log: each photo's species and observation (two photos of one colony share it).
const PM = Object.fromEntries(
  Array.from({length: 17}, (_, i) => [`ph${i}.jpg`, [`Aa ${'abcde'[i % 5]}x`, i % 2 ? 'i' + (100 + (i >> 1)) : '']])
);
// Two accounts' progress merged (core.js mergeUsers, which merges each subject's records with mergeUserP).
const PK = 'reefid-sync-coral-progress';
const mergeAcc = (A, B) => JSON.parse(C.mergeUsers({[PK]: JSON.stringify(A)}, {[PK]: JSON.stringify(B)})[PK]);
// The switch as the rules in force set it (RVS 19, FISH_RVS 12, SEASLUG_RVS 9: the decision of 2026-12-08,
// docs/decisions/2026-12-08-player-state-switched-on.md): fn gets the subject's rules version in force.
function withOn(sid, fn) {
  assert.ok(C.stateOn(sid), sid + ': the rules in force switch the state on');
  return fn(C.rvOf(sid));
}
// A subject's last rules version before the switch (the Elo's rules).
const rvElo = s =>
  C.rvsOf(s)
    .filter(e => !C.rvState(s, e.v))
    .pop().v;

test('the switch is on in every subject: its rules version says state, names the served model, and every replay takes it', () => {
  // the rules versions that switched it on, and those in force (the corals' 20: a photo read down to its confirmed taxon,
  // the same served model; docs/decisions/2026-12-09-taxon-counts-when-confirmed.md; the fish's 13: the Flounders and the
  // Soles a look-alike pair, the same served model; docs/decisions/2026-12-12-flounders-soles-pair.md; then the refit of
  // REE-478, a further entry per subject naming its refitted model: core.js STATE_REFIT, tests/staterefit.test.js).
  const planned = {coral: 19, fish: 12, seaslug: 9},
    inForce = {coral: 21, fish: 14, seaslug: 10};
  assert.strictEqual(C.STATE_REFIT, true, 'the refit is switched on');
  SUBJ.forEach(s => {
    assert.strictEqual(C.stateOn(s), true, s);
    const on = C.rvsOf(s).filter(e => e.state === true);
    assert.deepStrictEqual(
      on.map(e => [e.v, e.sv, e.msg]),
      [
        [planned[s], STM0[s].v, null],
        [inForce[s], REFIT[s].v, null]
      ],
      s + ': the planned entry, naming the model of the switch-on, then the refit’s, naming its own; no card (rules D5, D6)'
    );
    assert.strictEqual(STM[s], REFIT[s], s + ': the sheet serves the refitted model');
    assert.strictEqual(C.rvOf(s), inForce[s], s + ': the last of its list');
    assert.strictEqual(C.stateSv(s, C.rvOf(s)), STM[s].v, s + ': the rules in force name the served model');
    assert.strictEqual(rvElo(s), planned[s] - 1, s + ': the Elo up to the version before');
    assert.strictEqual(C.stateFor(s, rvElo(s), STM, PM), undefined, s + ': a replay under the rules before takes none');
    assert.ok(C.stateFor(s, C.rvOf(s), STM, PM).M === STM[s], s + ': every replay under the rules in force takes the served model');
  });
  assert.ok(C.stateAny(), 'the app and the admin ask the sheet for the models');
  assert.ok(C.STATE_SHEET > C.SHEET_FLOOR, 'the model is read only from a script that serves it (rule D4)');
});

test('switched off again by a further rules version that says state: false (a test only), and on again with a refit', () => {
  const L = C.rvsOf('fish'),
    off = {v: C.rvOf('fish') + 1, at: '2026-12-09', why: 'test: off', msg: null, state: false},
    again = {v: C.rvOf('fish') + 2, at: '2026-12-10', why: 'test: on again', msg: null, state: true, sv: 'mrefit'};
  L.push(off);
  try {
    assert.strictEqual(C.stateOn('fish'), false, 'off from its version');
    assert.strictEqual(C.rvState('fish', off.v - 1), true, 'the version before still replays with the state');
    assert.strictEqual(C.stateSv('fish', off.v), '');
    assert.strictEqual(C.stateFor('fish', off.v, STM, PM), undefined, 'a replay under it: the Elo');
    assert.strictEqual(C.stateOn('coral'), true, 'the other subjects as they were');
    L.push(again);
    assert.strictEqual(C.stateOn('fish'), true);
    assert.strictEqual(C.stateSv('fish', again.v), 'mrefit', 'the model its own entry names');
    assert.strictEqual(C.stateModelOf('fish', again.v, STM), null, 'not the fit served before');
  } finally {
    L.splice(L.indexOf(off), L.includes(again) ? 2 : 1);
  }
  assert.strictEqual(C.stateOn('fish'), true);
});

test('the rules before the switch: the replay through the plumbing is the replay of before, byte for byte', () => {
  const rows = log();
  const before = JSON.stringify(C.replayProgress(rows, {gen: GEN}));
  const now = JSON.stringify(C.replayProgress(rows, {gen: GEN, state: C.stateFor('coral', rvElo('coral'), STM, PM)}));
  assert.strictEqual(now, before);
  assert.ok(!/"(st|sm|sc|sv)":/.test(now), 'no state field anywhere');
  // the game's question: a model whose state reads null gives the inputs of before
  const x = {t: UNITS[0], c: UNITS[0], ok: true, k: 4, chs: UNITS, seen: [{f: 'ph1.jpg', o: 'x', t: 'Aa sp1'}], mq: 'quiz', sec: 4};
  const model = {
    unit: () => ({}),
    single: 0.2,
    photoDiff: () => 0.1,
    famOf: () => 0,
    confTerm: () => 0,
    pgLook: () => false,
    startP: () => 0,
    genusDiff: () => 0,
    photoTimeQ: () => 0
  };
  const q0 = C.scoreInputs(x, model),
    q1 = C.scoreInputs(x, {...model, state: () => null});
  assert.deepStrictEqual(Object.keys(q1).sort(), Object.keys(q0).sort());
  assert.ok(!('st' in q1));
  // the merge, the replay's adoption and a lighter save of records without a state: as before, no state field made
  const B = {[C.LEVEL]: {ok: 3, ko: 1, th: 0.2}, a: {ok: 2, ko: 0, th: 0.1}},
    L = {[C.LEVEL]: {ok: 5, ko: 1, th: 0.3, h: '11'}, a: {ok: 4, ko: 0, th: 0.2, h: '11'}},
    Rr = {[C.LEVEL]: {ok: 3, ko: 1, th: 0.2}, a: {ok: 2, ko: 0, th: 0.1}};
  assert.ok(!/"(st|sm|sc|sv)":/.test(JSON.stringify(C.mergeProgress(B, L, Rr))));
  assert.ok(!/"(st|sm|sc|sv)":/.test(JSON.stringify(mergeAcc(L, Rr))));
});

test('with the switch on: every replay takes the served model, its photos named by their observation', () =>
  withOn('coral', rv => {
    assert.strictEqual(C.stateOn('coral'), true);
    const o = C.stateFor('coral', rv, STM, PM);
    assert.ok(o && o.M === STM.coral && o.fix === true);
    const r = log(1)[0];
    assert.deepStrictEqual(o.keys(r), {fmt: C.fmtOf(r[5], 4), unit: r[2], species: 'Aa ax', photo: 'ph0.jpg'});
    assert.deepStrictEqual(o.ph(r), ['ph0.jpg'], 'a photo with no observation is its own');
    assert.deepStrictEqual(o.ph({...r, 6: 'ph1.jpg ph3.jpg'}), ['i100', 'i101']);
    assert.strictEqual(C.stateFor('coral', rvElo('coral'), STM, PM), undefined, 'an older rules version replays with the Elo');
    const rep = C.replayProgress(log(), {gen: GEN, state: o});
    const G = rep.p1.P[C.LEVEL];
    assert.ok(Array.isArray(G.st) && G.sv === STM.coral.v);
    assert.deepStrictEqual(G.sc, [STM.coral.c, STM.coral.sc.t0, STM.coral.sc.k]);
    assert.ok(Object.keys(G.sm).length > 3, 'the photo memory kept, by observation');
    assert.ok(Object.keys(G.sm).every(k => /^(i\d+|ph\d+\.jpg)$/.test(k)));
    assert.deepStrictEqual(STM.coral.b[0].nodes, gsRefit().coral.b[0].nodes, 'the served model never moves');
  }));

test('the scale: Elo-type, 174 points per logit around the typical level, the corals divided by their factor', () => {
  // today: 1000 + 200 x the level, unchanged without a scale
  assert.strictEqual(C.eloShow(0.5), 1100);
  assert.strictEqual(C.eloShow(0.5, null), 1100);
  assert.strictEqual(C.eloShow(undefined), '–');
  close(C.ELO_SHOW.P, 400 / Math.LN10, 1e-12);
  SUBJ.forEach(s => {
    const M = STM[s],
      sc = C.stateSc(M),
      [c, t0, k] = sc;
    assert.strictEqual(C.stateLv(sc, c), Math.round(t0 * 1e4) / 1e4, s + ': a typical player reads as the typical level of today');
    assert.strictEqual(C.eloShow(C.stateLv(sc, c), sc), Math.round(1000 + 200 * t0), s + ': and shows what a typical player shows today');
    // one logit of the readers' scale is 174 points; one logit of the state's own scale is 174 / k
    close(C.eloShow(t0 + 1, sc) - C.eloShow(t0, sc), 174, 1, s);
    close(C.stateLv(sc, c + 1) - C.stateLv(sc, c), 1 / k, 1e-4, s);
  });
  // the corals' factor is their photo memory's, of the fit each model was made with
  const mem = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/studies/ree395/photo-memory/state.json'), 'utf8')),
    refit = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/studies/ree395/refit/state.json'), 'utf8'));
  close(STM0.coral.sc.k, mem.subjects.coral.unshrunk.k, 1e-4, 'the corals of the switch-on: the photo memory factor');
  close(STM.coral.sc.k, refit.subjects.coral.mem.k, 1e-4, 'the corals: the refit’s photo memory factor');
  close(
    C.eloShow(STM.coral.sc.t0 + 1 / STM.coral.sc.k, C.stateSc(STM.coral)) - C.eloShow(STM.coral.sc.t0, C.stateSc(STM.coral)),
    174 / STM.coral.sc.k,
    1,
    'a logit of the corals state is 174 / k points'
  );
  assert.strictEqual(STM.fish.sc.k, 1);
  // no scale, or a broken one: the identity
  assert.strictEqual(C.stateLv(undefined, 0.42), 0.42);
  assert.strictEqual(C.stateLv([0, 0, 0], 0.42), 0.42);
});

test('every reader on the readers scale, with the switch on', () =>
  withOn('coral', rv => {
    const M = STM.coral,
      sc = C.stateSc(M),
      rep = C.replayProgress(log(), {gen: GEN, state: C.stateFor('coral', rv, STM, PM)}).p1.P,
      G = rep[C.LEVEL];
    // the ability every reader takes (the draw against the photos' difficulty, abilityOf; the typed trial, s.th): the
    // state's own value through the one map
    UNITS.forEach(u => {
      if (!rep[u]) return;
      const x = C.stateTh(rep, u);
      close(C.abilityOf(rep, u), C.stateLv(sc, x), 1e-12, 'abilityOf ' + u);
      close(rep[u].th + G.th - rep[u].lt, C.abilityOf(rep, u), 3e-4, 'th and lt carry the root since ' + u);
    });
    // the global level (the aim, the fallback card, the level shown, the boards, the Elo achievements, the sheet's
    // abilities): its th, on the readers' scale
    close(G.th, C.stateLv(sc, G.st[0]), 1e-12);
    assert.strictEqual(C.aimOf(G.th), C.aimOf(C.stateLv(sc, G.st[0])));
    assert.strictEqual(C.eloShow(G.th, G.sc), Math.round(1000 + 200 * sc[1] + C.ELO_SHOW.P * (G.th - sc[1])));
    // the level shown keeps the Elo's order: a stronger root shows more
    const P2 = JSON.parse(JSON.stringify(rep));
    P2[C.LEVEL].st[0] += 0.5;
    assert.ok(C.eloShow(C.abilityOf(P2, C.LEVEL), sc) > C.eloShow(C.abilityOf(rep, C.LEVEL), sc));
    // playerStart and levelSeed (a unit never answered, the global level's seed) read th as they always did
    assert.strictEqual(typeof C.playerStart(rep, '', 0), 'number');
  }));

test('a record the state made, scored without its model: the Elo steps it from th, the state goes, every reader follows', () =>
  withOn('coral', rv => {
    const P = C.replayProgress(log(), {gen: GEN, state: C.stateFor('coral', rv, STM, PM)}).p1.P,
      u = UNITS.find(x => P[x]),
      before = C.abilityOf(P, u),
      th0 = P[C.LEVEL].th;
    for (let i = 0; i < 10; i++) C.scoreAnswer(P, C.scoreIn({t: u, c: u, ok: true, k: 4, chs: UNITS, d0: 0}));
    assert.ok(!Object.values(P).some(x => x && x.st), 'no state part left');
    assert.ok(!('sm' in P[C.LEVEL]) && !('sc' in P[C.LEVEL]) && !('sv' in P[C.LEVEL]));
    assert.ok(P[C.LEVEL].th > th0, 'the Elo moved the level');
    assert.ok(C.abilityOf(P, u) > before, 'and the ability the draw reads moved with it');
    // the Elo's own reading of the same records: one representation
    const lv = P[C.LEVEL];
    assert.strictEqual(C.abilityOf(P, C.LEVEL), Math.min(C.ELO.hi, Math.max(C.ELO.lo, lv.th)));
  }));

test('the game question under the state: the served model, its keys and the observations shown, the root at the answer prior', () => {
  const M = {...STM.coral, pr: {...STM.coral.pr, know: [1.9, 1.2]}};
  const seen = [
    {f: 'a.jpg', o: 'https://www.inaturalist.org/observations/42', t: 'Acropora cytherea', ct: 'Acropora cytherea'},
    {f: 'b.jpg', o: 'https://www.inaturalist.org/observations/42', t: 'Acropora cytherea', ct: 'Acropora cytherea'},
    {f: 'c.jpg', t: ''}
  ];
  const st = C.stateQuestion(M, 'coral:genus:Acropora', 'k4', seen, 'know');
  // the photos shown are one node of their own, whatever their order
  assert.deepStrictEqual(st.keys, {fmt: 'k4', unit: 'coral:genus:Acropora', species: 'Acropora cytherea', photo: 'a.jpg b.jpg c.jpg'});
  // confirmed only at the genus (ct; docs/decisions/2026-12-09-taxon-counts-when-confirmed.md): the unit alone
  assert.deepStrictEqual(C.stateQuestion(M, 'coral:genus:Acropora', 'k4', [{...seen[0], ct: 'Acropora'}], 'know').keys, {
    fmt: 'k4',
    unit: 'coral:genus:Acropora',
    photo: 'a.jpg'
  });
  assert.deepStrictEqual(st.ph, ['i42', 'c.jpg'], 'one memory per observation');
  assert.strictEqual(st.fix, true);
  const P = {},
    q = C.scoreIn({t: 'coral:genus:Acropora', c: 'coral:genus:Acropora', ok: true, k: 4, chs: [], d0: 0, st});
  const res = C.scoreAnswer(P, q);
  close(res.th0, C.stateLv(C.stateSc(M), 1.9), 1e-12, 'the first answer starts the root at its prior');
  assert.ok(P[C.LEVEL].st[0] > 1.9 && P[C.LEVEL].st[1] < 1.2);
  assert.deepStrictEqual(Object.keys(P[C.LEVEL].sm).sort(), ['c.jpg', 'i42']);
  // an answer no prior is known for: the pooled mean with the root's spread
  assert.deepStrictEqual(C.stateRoot(M, ''), [M.c, M.p.root[0] * M.p.root[0]]);
  assert.deepStrictEqual(C.stateRoot(M, 'unknown'), [M.c, M.p.root[0] * M.p.root[0]]);
});

test('the response time: no weight on the state today (its links at 0), the room for its part through q.st.w', () => {
  const mk = () => [[[0.5, 1], 1, 0, false]];
  const a = mk(),
    b = mk(),
    c = mk();
  C.stateStep(a, true, 0.25);
  C.stateStep(b, true, 0.25, 1, 1);
  C.stateStep(c, true, 0.25, 1, 0.5);
  assert.deepStrictEqual(a, b);
  assert.ok(c[0][0][0] < a[0][0][0] && c[0][0][1] > a[0][0][1], 'half an answer: half the information');
  // a slow right answer: rtWeight below 1 for the Elo, the state's step as a timeless one; a weight handed in moves it
  const M = STM.fish,
    base = {t: 'fish:family:Anthias', c: 'fish:family:Anthias', ok: true, k: 4, chs: [], d0: 0, sec: 60, timed: true};
  const P0 = {[C.LEVEL]: {ok: 20, ko: 0, rt: {40: 20}, th: 1}},
    run = (st, P = JSON.parse(JSON.stringify(P0))) => (C.scoreAnswer(P, C.scoreIn({...base, st})), P);
  const slow = run({M, keys: {}, fix: true}),
    none = run({M, keys: {}, fix: true}, {[C.LEVEL]: {ok: 20, ko: 0, th: 1}}),
    half = run({M, keys: {}, fix: true, w: 0.5});
  assert.ok(C.rtWeight(P0[C.LEVEL], 60, 4, true, 0) < 1, 'the Elo would weigh it less');
  assert.deepStrictEqual(slow[C.LEVEL].st, none[C.LEVEL].st, 'the state does not');
  assert.ok(half[C.LEVEL].st[0] < slow[C.LEVEL].st[0], "the time part's weight, when it gives one");
});

test('the served models in the form an app holds: the units renamed, the rest as served', () => {
  const ask = (id, s) => (s === 'coral' ? id.replace(/^coral:genus:/, '') : id);
  const out = C.stateModelsAsk(STM, ask);
  assert.ok(Object.keys(out.coral.b.find(L => L.id === 'unit').nodes).every(k => !k.includes(':')));
  assert.deepStrictEqual(
    out.coral.b.find(L => L.id === 'fmt'),
    STM.coral.b.find(L => L.id === 'fmt')
  );
  assert.deepStrictEqual(out.fish, {...STM.fish, b: STM.fish.b.map(L => ({...L}))});
  assert.ok(
    Object.keys(STM.coral.b.find(L => L.id === 'unit').nodes).every(k => k.startsWith('coral:genus:')),
    'served copy untouched'
  );
});

test('first-launch priors: one mean per answer from the devices that gave it, shrunk toward the pooled mean, wide variance', () => {
  assert.strictEqual(SRV.choiceOf(0), 'new');
  assert.strictEqual(SRV.choiceOf(0.4), 'imr');
  assert.strictEqual(SRV.choiceOf(1), 'know');
  assert.strictEqual(SRV.choiceOf(0.37), null);
  // simulated devices: three answers whose players differ by a known amount on the state's scale
  const sim = (n, seed) => {
    const R = rng(seed),
      D = [],
      truth = {new: -0.6, imr: 0, know: 0.8};
    Object.keys(truth).forEach(c =>
      Array.from({length: n}).forEach(() => {
        const theta = 0.6 + truth[c] + 0.5 * normal(R);
        D.push({c, n: 300, lv: 0.57 + (theta - 0.6) / 1.17});
      })
    );
    return D;
  };
  const base = {c: 0.6, k: 1.17, t0: 0.57, sd: 0.5};
  const many = SRV.priorsOf(sim(60, 3), base);
  close(many.pr.new[0], 0.0, 0.15, 'many devices: near the truth');
  close(many.pr.know[0], 1.4, 0.15);
  assert.ok(many.by.new.shrink > 0.9);
  ['new', 'imr', 'know'].forEach(a => assert.strictEqual(many.pr[a][1], 0.25, 'the root spread as its variance'));
  // a handful of devices: shrunk most of the way, the order kept
  const few = SRV.priorsOf(sim(2, 5), base);
  assert.ok(Math.abs(few.pr.know[0] - 0.6) < Math.abs(many.pr.know[0] - 0.6));
  // no difference between the answers: every answer at the pooled mean
  const R = rng(9),
    same = ['new', 'imr', 'know'].flatMap(c => Array.from({length: 4}, () => ({c, n: 300, lv: 0.57 + (0.5 * normal(R)) / 1.17})));
  const none = SRV.priorsOf(same, base);
  ['new', 'imr', 'know'].forEach(a => close(none.pr[a][0], 0.6, 0.12, a));
  // an answer nobody gave keeps the pooled mean
  const lone = SRV.priorsOf(
    sim(30, 7).filter(d => d.c !== 'know'),
    base
  );
  assert.strictEqual(lone.pr.know[0], 0.6);
  assert.strictEqual(lone.by.know.devices, 0);
  // the devices read from a log: first value, level from the last answers, MIN answers
  const rows = [
    ...Array.from({length: 40}, (_, i) => ({dev: 'd1', s: 'coral', th: i ? 0.8 : 0.4})),
    ...Array.from({length: 10}, () => ({dev: 'd2', s: 'coral', th: 0})),
    {dev: 'd3', s: 'fish', th: 0}
  ];
  const D = SRV.devicesOf(rows, 'coral');
  assert.deepStrictEqual(
    D.map(d => [d.c, d.n, d.lv === null ? null : Math.round(d.lv * 1e4) / 1e4]),
    [
      ['imr', 40, 0.79],
      ['new', 10, null]
    ]
  );
});

test('the served models: built from the committed studies, the corals with their unshrunk memory, the sea slugs from above', () => {
  assert.strictEqual(
    GS,
    SRV.gsText(SRV.build()),
    'statemodel.gs is what served.js builds (node tools/studies/ree395/switchon/served.js --fix)'
  );
  const pr6 = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/studies/ree395/rewrite-pr6/state.json'), 'utf8')),
    mem = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/studies/ree395/photo-memory/state.json'), 'utf8')),
    pri = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/studies/ree395/switchon/priors.json'), 'utf8'));
  const k = mem.subjects.coral.unshrunk.k;
  close(STM0.coral.c, pr6.subjects.coral.model.c * k, 1e-4);
  assert.deepStrictEqual(STM0.coral.p.photo, [mem.subjects.coral.unshrunk.estimate[2], mem.subjects.coral.unshrunk.estimate[3]]);
  close(STM0.coral.p.unit[0], pr6.subjects.coral.model.p.unit[0] * k, 1e-4);
  assert.strictEqual(STM0.fish.p.photo, undefined, 'the fish keep no memory');
  // the sea slugs: no data of their own, the coarser level's spread (the corals' and the fish's pooled)
  const sq = (a, b) => Math.sqrt((a * a + b * b) / 2);
  close(STM0.seaslug.p.unit[0], sq(STM0.coral.p.unit[0], STM0.fish.p.unit[0]), 1e-4);
  close(STM0.seaslug.p.root[0], sq(STM0.coral.p.root[0], STM0.fish.p.root[0]), 1e-4);
  close(STM0.seaslug.c, (STM0.coral.c + STM0.fish.c) / 2, 1e-4);
  assert.deepStrictEqual(STM0.seaslug.b, []);
  SUBJ.forEach(s => {
    const M = STM0[s];
    assert.ok(/^m[0-9a-z]+$/.test(M.v), s);
    assert.strictEqual(
      M.v,
      SRV.fp({...M, v: undefined, ...{}}) === M.v ? M.v : SRV.fp(Object.fromEntries(Object.entries(M).filter(([x]) => x !== 'v')))
    );
    assert.deepStrictEqual(M.pr, pri.subjects[s].pr, s + ': the priors as estimated');
    assert.strictEqual(M.sc.t0, pri.subjects[s].t0);
    Object.values(M.pr).forEach(([m, v]) => assert.ok(v >= M.p.root[0] ** 2 - 1e-3, s + ': a wide variance'));
  });
  // aggregates only: no device id, no name
  const txt = fs.readFileSync(path.join(ROOT, 'tools/studies/ree395/switchon/priors.json'), 'utf8');
  assert.ok(!/"dev"|kj7|"name"/i.test(txt));
});

test('the computed guess served: the corals’ class rates alone, only while their acceptance passes (REE-438)', () => {
  const G = pass => ({
    subjects: {
      coral: {
        classes: {passes: pass, q0: {all: 0.7, look: 1, form: 0.68, far: 0.22}},
        gs: {q0: {all: 0.66}, q: {a: {b: 0.5}}, u: {a: [['b'], ['f']]}}
      },
      fish: {classes: {passes: true, q0: {all: 0.7}}, gs: {q0: {}, q: {}, u: {}}}
    }
  });
  assert.deepStrictEqual(
    SRV.guessOf(G(true), 'coral'),
    {q0: {all: 0.7, look: 1, form: 0.68, far: 0.22}, u: {a: [['b'], ['f']]}},
    'the class rates and the descriptors, no pair of its own'
  );
  assert.strictEqual(SRV.guessOf(G(false), 'coral'), null, 'its acceptance does not pass: none');
  assert.strictEqual(SRV.guessOf(G(true), 'fish'), null, 'a subject the decision does not name: none, whatever its figures');
  // the models of the switch-on carry no block; the refit's corals carry theirs, which passed (tests/staterefit.test.js)
  SUBJ.forEach(s => assert.ok(!('gs' in STM0[s]), s));
  assert.deepStrictEqual(
    SUBJ.filter(s => 'gs' in STM[s]),
    ['coral']
  );
});

test("a rules version's model: the one its sv names, never an earlier fit's (stateModelOf, stateFor)", () => {
  const L = C.rvsOf('fish'),
    e1 = {v: C.rvOf('fish') + 1, at: '2026-12-08', why: 'test', msg: null, state: true, sv: 'mfirst'},
    e2 = {v: C.rvOf('fish') + 2, at: '2026-12-09', why: 'test refit', msg: null, state: true, sv: STM.fish.v};
  L.push(e1, e2);
  try {
    const old = {fish: {...STM.fish, v: 'mfirst'}};
    assert.strictEqual(C.stateSv('fish', e1.v), 'mfirst');
    assert.strictEqual(C.stateSv('fish', e2.v), STM.fish.v);
    assert.strictEqual(C.stateSv('fish', e1.v - 1), STM.fish.v, 'the entry in force before: the model served today');
    assert.strictEqual(C.stateSv('fish', 12), STM0.fish.v, "the switch-on's own entry: the model served then");
    assert.strictEqual(C.stateSv('fish', rvElo('fish')), '', 'none before it');
    assert.strictEqual(C.stateModelOf('fish', e2.v, old), null, "the earlier fit's model under the refit's version: none");
    assert.strictEqual(C.stateFor('fish', e2.v, old, {}), undefined);
    assert.strictEqual(C.stateModelOf('fish', e1.v, old), old.fish, 'under its own version, it is the one');
    assert.strictEqual(C.stateModelOf('fish', e2.v, STM), STM.fish);
    assert.ok(C.stateFor('fish', e2.v, STM, {}).M === STM.fish);
  } finally {
    L.splice(L.indexOf(e1), 2);
  }
});

test('a refit is a rules version: a version that switches the state on names the model it was made with', () => {
  // The switch-on entry named the model served then; a refit appends a new one naming the refit's (rule D5), so every
  // player is replayed with the model the sheet serves, and each earlier entry keeps the fit it was made with.
  SUBJ.forEach(s =>
    C.rvsOf(s)
      .filter(e => e.state)
      .forEach(e => assert.ok(/^m[0-9a-z]+$/.test(e.sv), s + ' rules version ' + e.v + ' names a model'))
  );
  const last = s =>
    C.rvsOf(s)
      .filter(e => e.state)
      .pop();
  SUBJ.forEach(s => assert.ok(!C.stateOn(s) || (last(s) && last(s).sv === STM[s].v)));
});

test('merges, adoption and lighter saves carry the state and the photo memory', () => {
  const sm = {i1: [0.3, 0.5, 12], i2: [-0.2, 0.6, 30]},
    sc = [0.6, 0.57, 1.17];
  const B = {
    [C.LEVEL]: {ok: 10, ko: 2, th: 0.5, st: [0.6, 0.4], sm: {i1: [0.1, 0.8, 5]}, sc, sv: 'm1'},
    a: {ok: 5, ko: 1, th: 0.4, st: [0.1, 0.2]}
  };
  const L = {
    [C.LEVEL]: {ok: 12, ko: 2, th: 0.55, h: '11', st: [0.65, 0.38], sm, sc, sv: 'm1'},
    a: {ok: 7, ko: 1, th: 0.5, h: '11', st: [0.15, 0.18]}
  };
  const R = {[C.LEVEL]: {ok: 10, ko: 2, th: 0.5, st: [0.6, 0.4], sm: {i1: [0.1, 0.8, 5], i9: [0.4, 0.5, 9]}, sc, sv: 'm1'}, a: B.a};
  const out = C.mergeProgress(B, L, R);
  assert.deepStrictEqual(out[C.LEVEL].st, [0.65, 0.38], 'the device that played: its root');
  assert.deepStrictEqual(out.a.st, [0.15, 0.18], 'and its unit part, with its th');
  assert.deepStrictEqual(out[C.LEVEL].sm, {i1: [0.3, 0.5, 12], i2: [-0.2, 0.6, 30], i9: [0.4, 0.5, 9]}, 'every observation met on either');
  assert.deepStrictEqual([out[C.LEVEL].sc, out[C.LEVEL].sv], [sc, 'm1']);
  // two accounts: the part goes with the account that answered more, the memories are the union
  const U = mergeAcc(L, R);
  assert.deepStrictEqual(U[C.LEVEL].st, L[C.LEVEL].st);
  assert.deepStrictEqual(Object.keys(U[C.LEVEL].sm).sort(), ['i1', 'i2', 'i9']);
  assert.deepStrictEqual(U[C.LEVEL].sm.i1, sm.i1, 'the account that answered more wins on an observation both met');
  // the replay adopted: the log's state, the device's own dropped
  const rep = {
    P: {
      [C.LEVEL]: {ok: 12, ko: 2, th: 0.6, st: [0.7, 0.3], sm: {i3: [0.2, 0.4, 11]}, sc, sv: 'm2'},
      a: {ok: 7, ko: 1, u: 8, th: 0.5, st: [0.2, 0.1]}
    }
  };
  const ad = C.replayedOf(rep, L, 19);
  assert.deepStrictEqual(ad[C.LEVEL].st, [0.7, 0.3]);
  assert.deepStrictEqual(ad[C.LEVEL].sm, {i3: [0.2, 0.4, 11]});
  assert.strictEqual(ad[C.LEVEL].sv, 'm2');
  assert.deepStrictEqual(ad.a.st, [0.2, 0.1]);
  const elo = C.replayedOf({P: {[C.LEVEL]: {ok: 12, ko: 2, th: 0.6}, a: {ok: 7, ko: 1, u: 8, th: 0.5}}}, L, 18);
  assert.ok(!('st' in elo[C.LEVEL]) && !('sm' in elo[C.LEVEL]) && !('st' in elo.a), 'a replay under the Elo drops the state');
  // a lighter save: the delta carries the record with its parts, and the sheet rebuilds the same copy
  const key = 'reefid-sync-coral-progress',
    base = {[key]: JSON.stringify(B)},
    now = {[key]: JSON.stringify(L)},
    d = C.dataDelta(base, now),
    back = C.dataPatch(base, d);
  assert.deepStrictEqual(JSON.parse(back[key]), L);
  assert.strictEqual(C.dataSum(back), C.dataSum(now));
});
