require('./slot.js').testGuard();
// The replays read what the game read (REE-395, Part of; the T3 replay study, docs/reviews/2026-12-08-response-time-t3-
// replay.md, Summary point 6): under the player state, a replay of the answer log meets the inputs the live game gave
// the state, so an adopted replay (rule D9) keeps the record the device made.
// - The rows of every replay carry the enlarging mark (13) and the rank asked (18): core.js logRow (the device's own
//   answers) and Code.gs rowOf_ (the Answers tab) alike, the time block's format cell and mark as the game read them.
// - Every replay reads the served model in the id form of the rows it replays: the sheet's (Code.gs stateRpl_: idKept,
//   the form answerRows_ brings every row to), the admin's (idin.js idStmIn, the form its pages compute in), the app's
//   (?stm=1 in the form it asks).
// Switched off again (a further rules version that says state: false), nothing changes from the Elo, byte for byte.
// Made-up players and answers only, on the in-memory
// sheet (tests/gas.js): nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const {idRowsIn, idStmIn} = require('../idin.js');
const {loadCodeGs} = require('./gas.js');

const ROOT = path.join(__dirname, '..'),
  // (data.json is read in the corals' spelling of before the scheme, tests/oldcoral.js: this test writes the corals' bare ids)
  text = f => (f === 'data.json' ? JSON.stringify(require('./oldcoral.js').oldData()) : fs.readFileSync(path.join(ROOT, f), 'utf8')),
  wire = o => JSON.parse(JSON.stringify(o));
const FILES = Object.fromEntries(
  ['data.json', 'fish.json', 'curation.json', 'seaslug.json', 'seaslug-game.json', 'fish-game.json', 'fish-photos.json'].map(f => [
    f,
    text(f)
  ])
);
const fetchOf = files => url => {
  const m = /\/main\/([^/]+)$/.exec(url);
  return m && m[1] in files ? {getResponseCode: () => 200, getContentText: () => files[m[1]]} : null;
};
const D = JSON.parse(FILES['data.json']);
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const split = x =>
  String(x || '')
    .split(/\s+/)
    .filter(Boolean);
const unitNodes = M => (M.b.find(L => L.id === 'unit') || {}).nodes || {};
const SUBJ = {
  coral: {rk: 'genus', units: ['Acropora', 'Porites', 'Montipora', 'Pocillopora', 'Goniopora'].map(u => 'coral:genus:' + u)},
  fish: {rk: 'family', units: ['Angelfishes', 'Anthias', 'Barracudas', 'Butterflyfishes'].map(u => 'fish:family:' + u)}
};
// A coral unit's photos as data.json holds them ({f, t, o}: the state's species and observation), a fish unit's made up
// (no photo record: its own observation, no species), as the game's seen photos are.
const photosOf = (sid, u) =>
  sid === 'coral'
    ? Object.values(D.gen[C.idIn(u)].views).flat().slice(0, 4)
    : [0, 1, 2].map(j => ({f: C.idIn(u).replace(/\W/g, '').toLowerCase() + '-' + j}));

// The served model of each subject with a time block whose cells are the formats the sessions play (the links at 0, as
// served), so a row read in the game's form finds its cell.
const formats = sid => {
  const L = [];
  for (const m of ['quiz', 'quiz|k2', 'quiz|t'])
    for (const n of [1, 2]) L.push(C.fmtCell(m, m === 'quiz|t' ? 0 : m === 'quiz|k2' ? 2 : 4, n, SUBJ[sid].rk));
  return L;
};
const timeBlock = sid => ({
  sigma: 0.48,
  cells: Object.fromEntries(formats(sid).map((c, i) => [c, [1.1 + 0.05 * i, 1.5 + 0.03 * i]])),
  cell0: [1.32, 1.57],
  pace: [0.44, 0.0006],
  b: [
    {id: 'unit', sd: 0.135, nodes: {[SUBJ[sid].units[0]]: [0.1, 0.01]}},
    {id: 'photo', sd: 0.2, nodes: {}}
  ],
  link: {},
  decided: {R: 'made up: a test', W: 'made up: a test'},
  enl: {base: -2.9, eta: 0.57, habit: [1.17, 0.0075], b: [{id: 'photo', sd: 0.53, nodes: {}}]}
});

// A sheet with the state switched on (a test only: a rules version that says state: true) for the corals and the fish,
// each model with the time block above (own), else with the one it serves (#1843: the fit's cells, keyed by the rank asked).
// The same switch on in this process's core.
function sheetOn(own = true) {
  const s = loadCodeGs({fetch: fetchOf(FILES)});
  for (const sid of Object.keys(SUBJ)) {
    vm.runInContext(
      `(L => L.push({v: CORE_.rvOf('${sid}') + 1, at: '2026-12-08', why: 'test', msg: null, state: true}))(CORE_.rvsOf('${sid}'))`,
      s.ctx
    );
    if (own) vm.runInContext(`STATE_MODEL_.${sid}.t = ${JSON.stringify(timeBlock(sid))}`, s.ctx);
  }
  // Every replayProgress the sheet runs, kept with its rows and options.
  vm.runInContext(
    'globalThis.CALLS = []; (f => { CORE_.replayProgress = (rows, o) => { CALLS.push({rows, o}); return f(rows, o); }; })(CORE_.replayProgress)',
    s.ctx
  );
  return s;
}
const onHere = fn => {
  const added = Object.keys(SUBJ).map(sid => {
    const L = C.rvsOf(sid),
      e = {v: C.rvOf(sid) + 1, at: '2026-12-08', why: 'test', msg: null, state: true};
    L.push(e);
    return [L, e];
  });
  try {
    return fn();
  } finally {
    added.forEach(([L, e]) => L.splice(L.indexOf(e), 1));
  }
};

// A session the live game plays and scores (quiz.js recordAnswer: core.js scoreInputs with the device's model.js reads
// stubbed, the state's question from model.js stateQ), logged as quiz.js answer logs it: its seconds, its enlarging mark
// and its rank asked with it. M: the model as the app holds it; gen: the units.
function session(sid, M, gen, n, seed) {
  const R = rng(seed),
    U = SUBJ[sid].units,
    pick = L => L[Math.floor(R() * L.length)],
    P = {},
    log = [];
  const model = {
    unit: x => gen[x],
    single: 0.3,
    photoDiff: (t, p) => (p.f.length % 7) / 10 - 0.3,
    famOf: () => 0,
    confTerm: () => 0,
    pgLook: () => false,
    startP: () => 0,
    genusDiff: t => 0.1 + U.indexOf(t) / 20,
    photoTimeQ: () => 0.04,
    state: x => C.stateQuestion(M, x.t, C.fmtOf(x.mq, (x.chs || []).length), x.seen, '')
  };
  for (let i = 0; i < n; i++) {
    const t = pick(U),
      typed = R() < 0.15,
      k4 = R() < 0.3 ? 2 : 4,
      chs = typed ? [] : [t, ...U.filter(x => x !== t).slice(0, k4 - 1)].sort(),
      ok = R() < 0.65,
      c = ok ? t : typed ? (R() < 0.4 ? '' : pick(U.filter(x => x !== t))) : pick(chs.filter(x => x !== t)),
      all = photosOf(sid, t),
      seen = R() < 0.5 ? [pick(all)] : [all[0], all[1 + Math.floor(R() * (all.length - 1))]],
      mq = 'quiz' + (!typed && k4 < 4 ? '|k2' : '') + (typed ? '|t' : ''),
      rt = R() < 0.95 ? Math.round((2 + R() * 12) * 10) / 10 : undefined,
      zm = R() < 0.2 ? 1 : 0,
      rk = SUBJ[sid].rk;
    const q = C.scoreInputs(
        {t, c, ok, k: typed ? Infinity : k4, chs, seen, unseen: null, fx: null, R: 1, Rc: 1, like: null, z: null, mq, sec: rt, rk, zm},
        model
      ),
      res = C.scoreAnswer(P, q);
    log.push({
      id: sid.slice(0, 1) + 'a' + seed + 'x' + i,
      t: new Date(Date.UTC(2026, 11, 1) + i * 60e3 + (sid === 'fish' ? 30e3 : 0)).toISOString(),
      g: t,
      a: c,
      ok: ok ? 1 : 0,
      m: mq,
      ph: seen.map(p => p.f).join(' '),
      ch: chs.join(' '),
      e: Math.round(100 * res.e) / 100,
      th: res.th0,
      nw: 0,
      sc: C.scoreLog(q, res),
      ...(typeof rt === 'number' ? {rt} : {}),
      zm,
      s: sid,
      rk
    });
  }
  return {P, log};
}
// Every field the game keeps, the same in the replay (tests/scorer.test.js same).
function same(R, P, why) {
  assert.deepStrictEqual(Object.keys(R).sort(), Object.keys(P).sort(), `${why}: the units`);
  for (const g of Object.keys(P))
    for (const f of Object.keys(P[g]))
      assert.deepStrictEqual(R[g][f], P[g][f], `${why}: ${g}.${f} replayed ${JSON.stringify(R[g][f])}, game ${JSON.stringify(P[g][f])}`);
}
// The rows as the replays built them before: no enlarging mark, no rank.
const before = rows => rows.map(r => r.map((v, i) => (i === 13 || i === 18 ? null : v)));

// What the sheet replays with: its units, variant table and pooled stats, as rplMake_ reads them.
const sheetInputs = (s, sid) => {
  const st = C.subjectOf(sid).offsets ? s.ctx.statsServed_(sid) || s.ctx.stats_(undefined, sid) : {};
  return wire({gen: s.ctx.subjGen_(sid), vars: s.ctx.subjVar_(sid), st});
};
const appOpt = (I, state) => ({
  gen: I.gen,
  mem: I.st.mem,
  conf: I.st.conf,
  fmt: I.st.fmt || {},
  gd: I.st.gd,
  photos: I.st.photos,
  starts: {},
  ...(I.vars && Object.keys(I.vars).length ? {vars: I.vars} : {}),
  ...(state ? {state} : {})
});

test('the device and the sheet build the same replay row: the mark at 13, the rank at 18 (core.js logRank)', () => {
  const a = {
    id: 'x1',
    t: '2026-12-01T00:00:00.000Z',
    g: 'coral:genus:Acropora',
    a: 'coral:genus:Acropora',
    ok: 1,
    m: 'quiz',
    ph: 'p1',
    ch: '',
    rt: 4.2
  };
  const r = (x = {}) => C.logRow({...a, ...x}, 'me');
  assert.deepStrictEqual([r({zm: 1, rk: 'genus'})[13], r({zm: 1, rk: 'genus'})[18]], [1, 'genus']);
  assert.strictEqual(r({zm: 0})[13], 0);
  assert.strictEqual(r()[13], null, 'no mark logged: none');
  assert.strictEqual(r({zm: true})[13], 1, 'as the sheet writes it (Code.gs flag_)');
  // no rank, or one the sheet would not keep: the subject's, as the tab holds it (Code.gs logAnswers_ rank)
  assert.strictEqual(r()[18], 'genus');
  assert.strictEqual(r({s: 'fish'})[18], 'family');
  assert.strictEqual(r({s: 'seaslug', rk: 'genus'})[18], 'genus');
  assert.strictEqual(r({s: 'fish', rk: 'Genus!'})[18], 'family');
  assert.strictEqual(C.logRank('species', 'fish'), 'species');
  assert.strictEqual(r().length, C.LOG_RID + 1);
  assert.deepStrictEqual(r({zm: 1, rk: 'genus'}).slice(0, 13), r().slice(0, 13), 'the columns before as they were');
  assert.deepStrictEqual(r({zm: 1, rk: 'genus'}).slice(19), r().slice(19));
});

// The switch off again (a test only): a further rules version that says state: false (core.js rvState: the last entry
// that says either wins; the way back, docs/decisions/2026-12-08-player-state-switched-on.md), here and in sheet s.
const offHere = (s, fn) => {
  const added = Object.keys(SUBJ).map(sid => {
    const L = C.rvsOf(sid),
      e = {v: C.rvOf(sid) + 1, at: '2026-12-09', why: 'test: off', msg: null, state: false};
    L.push(e);
    vm.runInContext(`(L => L.push(${JSON.stringify(e)}))(CORE_.rvsOf('${sid}'))`, s.ctx);
    return [L, e];
  });
  try {
    return fn();
  } finally {
    added.forEach(([L, e]) => L.splice(L.indexOf(e), 1));
  }
};

test('switched off again by a further rules version: every replay, the sheet replies and the served model give the bytes of before', () => {
  const s = loadCodeGs({fetch: fetchOf(FILES)});
  return offHere(s, () => switchedOff(s));
});
function switchedOff(s) {
  const M = {coral: wire(vm.runInContext('STATE_MODEL_.coral', s.ctx)), fish: wire(vm.runInContext('STATE_MODEL_.fish', s.ctx))};
  const gens = {coral: wire(s.ctx.subjGen_('coral')), fish: wire(s.ctx.subjGen_('fish'))};
  for (const sid of Object.keys(SUBJ)) {
    assert.strictEqual(C.stateOn(sid), false, 'the switch is off');
    assert.strictEqual(s.ctx.stateRpl_(sid), undefined, 'the sheet reads no model');
    const {log} = session(sid, M[sid], gens[sid], 120, 7);
    assert.ok(s.post({name: 'Ana', pin: '1111', data: {}, summary: {}, answers: log}).ok);
    const rows = log.map(a => C.logRow(a, 'ana')),
      I = sheetInputs(s, sid),
      now = JSON.stringify(C.replayProgress(rows, appOpt(I))),
      old = JSON.stringify(C.replayProgress(before(rows), appOpt(I)));
    assert.strictEqual(now, old, sid + ': the device replays the bytes of before');
    const sheet = JSON.stringify(s.ctx.rplMake_('ana', s.ctx.rplMine_('Ana', 0, sid), 0, null, sid));
    assert.strictEqual(sheet, JSON.stringify({rec: JSON.parse(old).ana.P}), sid + ': and the sheet');
  }
  // A load's replay reply too (replay_, the unprefixed rv: the corals'), and every subject's model as served.
  const rep = s.ctx.replay_('Ana', 0, 0, undefined, null, 'coral', undefined);
  assert.ok(rep && rep.n === 120);
  assert.strictEqual(
    JSON.stringify(rep.rec),
    JSON.stringify(wire(s.ctx.rplMake_('ana', s.ctx.rplMine_('Ana', 0, 'coral'), 0, null, 'coral')).rec)
  );
  const all = wire(vm.runInContext('STATE_MODEL_', s.ctx));
  assert.strictEqual(JSON.stringify(C.stateModelsAsk(all, C.idKept)), JSON.stringify(all), "the model in the rows' form is the model");
}

test('switched on: the sheet replay and the app replay of the same answers give the same records, every row on its unit node', () =>
  onHere(() => {
    const s = sheetOn();
    for (const sid of Object.keys(SUBJ)) {
      const served = wire(vm.runInContext(`STATE_MODEL_.${sid}`, s.ctx)),
        // the model as the app holds it: ?stm=1 asked in its form (sync.js idformParam)
        appM = C.stateModelsAsk({[sid]: served}, C.idAsk(C.idSwitchedList()))[sid],
        I = sheetInputs(s, sid),
        {P, log} = session(sid, appM, I.gen, 160, 11);
      assert.ok(Object.keys(I.gen).includes(SUBJ[sid].units[0]), sid + ': the sheet computes in the scheme form');
      assert.ok(s.post({name: 'Ana', pin: '1111', data: {}, summary: {}, answers: log}).ok);
      // The sheet's replay, its rows and model kept.
      const made = wire(s.ctx.rplMake_('ana', s.ctx.rplMine_('Ana', 0, sid), 0, null, sid)),
        call = vm.runInContext('CALLS', s.ctx).at(-1);
      assert.ok(made && call && call.o.state, sid + ': replayed under the state');
      const SM = call.o.state.M,
        nodes = unitNodes(SM),
        cells = SM.t.cells;
      assert.strictEqual(call.rows.length, 160);
      const miss = call.rows.filter(r => !(call.o.state.keys(r).unit in nodes));
      assert.deepStrictEqual(miss.length, 0, sid + ': every row finds its unit node');
      const cellOf = r => C.fmtCell(r[5], split(r[10]).length, split(r[6]).length, String(r[18] || ''));
      assert.ok(
        call.rows.every(r => cellOf(r) in cells),
        sid + ': every row finds its format cell'
      );
      assert.ok(call.rows.some(r => r[13] === 1) && call.rows.some(r => r[13] === 0), sid + ': the marks read');
      // The device's replay of the same answers (core.js logRow): the same records, byte for byte.
      const app = C.replayProgress(
        log.map(a => C.logRow(a, 'ana')),
        appOpt(I, C.stateOpt(appM, C.statePhotoMap([sid === 'coral' ? D : JSON.parse(FILES['fish.json'])])))
      ).ana;
      assert.strictEqual(JSON.stringify(made.rec), JSON.stringify(app.P), sid + ': the sheet replays what the device replays');
      // And what the game held, the pace and the enlarging habit included.
      const G = app.P[C.LEVEL];
      assert.ok(Array.isArray(G.tp) && Array.isArray(G.zh), sid + ': the pace and the habit kept');
      same(app.P, P, sid + ': the live game');
      // The rows as they were built before: another pace, the defect the replay rows had.
      const was = C.replayProgress(before(call.rows), call.o).ana.P[C.LEVEL];
      assert.notDeepStrictEqual(was.tp, G.tp, sid + ': without the mark and the rank the replay keeps another pace');
    }
  }));

test("the served time block (#1843): its cells, keyed by the rank asked, found by the sheet's replay as by the device's", () =>
  onHere(() => {
    const s = sheetOn(false);
    for (const sid of Object.keys(SUBJ)) {
      const served = wire(vm.runInContext(`STATE_MODEL_.${sid}`, s.ctx)),
        appM = C.stateModelsAsk({[sid]: served}, C.idAsk(C.idSwitchedList()))[sid],
        I = sheetInputs(s, sid),
        {P, log} = session(sid, appM, I.gen, 160, 17);
      assert.ok(served.t && served.t.cells, sid + ': the sheet serves a time block');
      assert.ok(s.post({name: 'Ana', pin: '1111', data: {}, summary: {}, answers: log}).ok);
      const made = wire(s.ctx.rplMake_('ana', s.ctx.rplMine_('Ana', 0, sid), 0, null, sid)),
        call = vm.runInContext('CALLS', s.ctx).at(-1),
        cells = call.o.state.M.t.cells,
        cellOf = r => C.fmtCell(r[5], split(r[10]).length, split(r[6]).length, String(r[18] || '')),
        // the rows whose format the fit served a cell for, as the game names it (the rank asked)
        hit = rows => rows.filter(r => cellOf(r) in cells).length,
        live = log.filter(a => C.fmtCell(a.m, split(a.ch).length, split(a.ph).length, a.rk) in cells).length;
      assert.ok(live > 40, sid + ': the game finds a served cell for most answers: ' + live);
      assert.strictEqual(hit(call.rows), live, sid + ': the replay rows the same ones');
      assert.strictEqual(hit(before(call.rows)), 0, sid + ': the rows built before, none');
      assert.ok(
        call.rows.every(r => call.o.state.keys(r).unit in unitNodes(call.o.state.M)),
        sid + ': every unit node'
      );
      const app = C.replayProgress(
        log.map(a => C.logRow(a, 'ana')),
        appOpt(I, C.stateOpt(appM, C.statePhotoMap([sid === 'coral' ? D : JSON.parse(FILES['fish.json'])])))
      ).ana;
      assert.strictEqual(JSON.stringify(made.rec), JSON.stringify(app.P), sid + ': the sheet replays what the device replays');
      assert.ok(Array.isArray(app.P[C.LEVEL].tp), sid + ': the pace kept');
      same(app.P, P, sid + ': the live game');
      assert.notDeepStrictEqual(
        C.replayProgress(before(call.rows), call.o).ana.P[C.LEVEL].tp,
        app.P[C.LEVEL].tp,
        sid + ': another pace before'
      );
    }
  }));

test("live scoring and the replay of the device's own answers: byte-identical records, tp and zh included, whatever the stats", () =>
  onHere(() => {
    const s = loadCodeGs({fetch: fetchOf(FILES)});
    const M = {...wire(vm.runInContext('STATE_MODEL_.coral', s.ctx)), t: timeBlock('coral')},
      gen = wire(s.ctx.subjGen_('coral')),
      pm = C.statePhotoMap([D]);
    for (const seed of [3, 29]) {
      const {P, log} = session('coral', M, gen, 200, seed),
        rows = log.map(a => C.logRow(a, 'me'));
      assert.ok(log.some(a => a.zm === 1) && log.some(a => /\|t/.test(a.m)) && log.some(a => a.rt === undefined));
      for (const o of [
        {},
        {mem: [0, -1, -2, -3], conf: {'coral:genus:Acropora|coral:genus:Porites': [500, 400]}, gd: {'coral:genus:Porites': 2}}
      ]) {
        const R = C.replayProgress(rows, {gen, ...o, state: C.stateOpt(M, pm)}).me.P;
        same(R, P, `seed ${seed}`);
        assert.strictEqual(JSON.stringify(R[C.LEVEL].tp), JSON.stringify(P[C.LEVEL].tp));
        assert.strictEqual(JSON.stringify(R[C.LEVEL].zh), JSON.stringify(P[C.LEVEL].zh));
        // going on from the sheet's replay of the first answers (sync.js replayAdopt)
        const head = C.replayProgress(rows.slice(0, 80), {gen, ...o, state: C.stateOpt(M, pm)});
        same(C.replayProgress(rows.slice(80), {gen, ...o, start: head, state: C.stateOpt(M, pm)}).me.P, P, `seed ${seed}, on top`);
      }
    }
  }));

test("the admin's replay reads the model in the form its pages compute in (idin.js idStmIn): every row on its unit node", () =>
  onHere(() => {
    const s = loadCodeGs({fetch: fetchOf(FILES)});
    const models = wire(vm.runInContext('STATE_MODEL_', s.ctx)),
      M = {...models.coral, t: timeBlock('coral')},
      gen = wire(s.ctx.subjGen_('coral')),
      pm = C.statePhotoMap([D]),
      {log} = session('coral', M, gen, 120, 5);
    // The rows as the admin holds them (idAnswersIn: the old form), the model as the sheet serves it for the admin's idform.
    const rows = idRowsIn(log.map(a => C.logRow(a, 'p1')));
    assert.ok(
      rows.every(r => !/^coral:/.test(r[2])),
      'the pages compute in the old form'
    );
    const served = {...models, coral: M},
      keysOf = st => rows.map(r => st.keys(r).unit),
      raw = C.stateFor('coral', C.rvOf('coral'), served, pm),
      mine = C.stateFor('coral', C.rvOf('coral'), idStmIn(served), pm);
    assert.strictEqual(keysOf(raw).filter(k => k in unitNodes(raw.M)).length, 0, 'as served, no row finds its node (the defect)');
    assert.ok(
      keysOf(mine).every(k => k in unitNodes(mine.M)),
      'renamed, every row does'
    );
    assert.ok(
      Object.keys(mine.M.t.b[0].nodes).every(k => !/^coral:/.test(k)),
      "the time block's units too"
    );
    assert.deepStrictEqual(Object.keys(served.coral.b.find(L => L.id === 'unit').nodes).slice(0, 1), ['coral:genus:Acropora'], 'untouched');
    // admin.js passes the renamed models to stateFor
    const admin = text('admin.js');
    assert.ok(/const stateOptFor = [^\n]*stateFor\(S\.id, rvOf\(S\.id\), sstmIn\(\)/.test(admin));
    assert.ok(/const sstmIn = [^\n]*idStmIn\(SSTM\)/.test(admin));
  }));
