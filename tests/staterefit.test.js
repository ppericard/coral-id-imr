require('./slot.js').testGuard();
// The refit of the served player state, built switched off (REE-478; docs/decisions/2026-12-11-engine-refit.md;
// tools/studies/ree395/refit/README.md): the refit's models as the sheet holds them beside the served ones, the one
// switch in the core (STATE_REFIT) off and, in a test only, on; what the sheet script serves and which photo records its
// replay reads in each position; the refit tool's own arithmetic on made-up players; its record against itself.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const SRV = require('../tools/studies/ree395/switchon/served.js');
const RF = require('../tools/studies/ree395/refit/refit.js');
const {loadCodeGs} = require('./gas.js');

const ROOT = path.join(__dirname, '..'),
  text = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  json = f => JSON.parse(text(f)),
  wire = o => JSON.parse(JSON.stringify(o));
const tableOf = (f, name) => new Function(text(f).replace(`\nconst ${name} = `, '\nreturn '))();
const STM = tableOf('tools/sync/src/statemodel.gs', 'STATE_MODEL_'),
  REFIT = tableOf('tools/sync/src/staterefit.gs', 'STATE_REFIT_'),
  RECORD = json('tools/studies/ree395/refit/refit.json'),
  PRIORS = json('tools/studies/ree395/switchon/priors.json');
const SUBJ = ['coral', 'fish', 'seaslug'];
const r4 = x => Math.round(x * 1e4) / 1e4;
// The refit switched on in a core module (a test only): each subject's prepared entry at the end of its list, taken
// out again whatever fn does.
function withRefit(core, fn) {
  const added = SUBJ.map(s => {
    const L = core.rvsOf(s),
      e = core.STATE_REFIT_RVS[s];
    L.push(e);
    return [L, e];
  });
  try {
    return fn();
  } finally {
    added.forEach(([L, e]) => L.splice(L.indexOf(e), 1));
  }
}

test('the two served copies: staterefit.gs is what served.js builds from the record, and statemodel.gs is today’s', () => {
  assert.strictEqual(
    text('tools/sync/src/staterefit.gs'),
    SRV.refitText(SRV.buildRefit()),
    'node tools/studies/ree395/switchon/served.js --fix'
  );
  assert.strictEqual(text('tools/sync/src/statemodel.gs'), SRV.gsText(SRV.build()), 'the served models are not the refit’s');
  assert.deepStrictEqual(Object.keys(REFIT), SUBJ);
  SUBJ.forEach(s => {
    assert.ok(/^m[0-9a-z]+$/.test(REFIT[s].v) && REFIT[s].v !== STM[s].v, s + ': a model of its own');
    assert.strictEqual(
      REFIT[s].v,
      SRV.fp(Object.fromEntries(Object.entries(REFIT[s]).filter(([k]) => k !== 'v'))),
      s + ': its version covers every part'
    );
  });
});

test('the record holds: the rule applied again to each recorded test gives its verdict, and the parts on are the state file’s', () => {
  assert.deepStrictEqual(RF.check(), []);
  // a changed copy fails: a part switched on that no test passes
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'refit-')),
    bad = wire(RECORD),
    s = Object.keys(bad.subjects).find(k => bad.subjects[k].tests && bad.subjects[k].tests.some(t => !t.passes));
  try {
    if (s) {
      bad.subjects[s].on = [...bad.subjects[s].on, bad.subjects[s].tests.find(t => !t.passes).part];
      fs.writeFileSync(path.join(tmp, 'refit.json'), JSON.stringify(bad));
      assert.ok(RF.check(path.join(tmp, 'refit.json')).length > 0, 'a part on that failed its test is a problem');
    }
    const lost = wire(RECORD),
      any = Object.keys(lost.subjects).find(k => (lost.subjects[k].tests || []).length);
    lost.subjects[any].tests[0].gains[0] += 0.01;
    fs.writeFileSync(path.join(tmp, 'refit.json'), JSON.stringify(lost));
    assert.ok(RF.check(path.join(tmp, 'refit.json')).length > 0, 'figures that are not those of the recorded gains are a problem');
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
});

test('switched off: the refit’s rules versions are prepared and in no list, and the models served are today’s', () => {
  assert.strictEqual(C.STATE_REFIT, false);
  SUBJ.forEach(s => {
    const e = C.STATE_REFIT_RVS[s];
    assert.ok(!C.rvsOf(s).includes(e), s + ': in no list');
    assert.strictEqual(e.v, C.rvOf(s) + 1, s + ': the next rules version of its list');
    assert.deepStrictEqual([e.msg, e.state], [null, true], s + ': no card (rules D5, D6)');
    assert.strictEqual(e.sv, REFIT[s].v, s + ': it names the refitted model the sheet holds');
    assert.ok(typeof e.why === 'string' && e.why.length > 80 && /REE-478/.test(e.why), s + ': it says why');
    assert.strictEqual(C.stateSv(s, C.rvOf(s)), STM[s].v, s + ': the rules in force name the model served today');
    assert.strictEqual(C.stateServing([STM, REFIT])[s], STM[s], s + ': served');
  });
});

test('switched on (a test only): each subject’s rules name its refitted model, the sheet serves it, another fit’s model is refused', () => {
  withRefit(C, () => {
    SUBJ.forEach(s => {
      const rv = C.rvOf(s);
      assert.strictEqual(rv, C.STATE_REFIT_RVS[s].v, s);
      assert.strictEqual(C.stateOn(s), true, s);
      assert.strictEqual(C.stateSv(s, rv), REFIT[s].v, s);
      assert.strictEqual(C.stateServing([STM, REFIT])[s], REFIT[s], s + ': the sheet serves the model its rules name');
      assert.strictEqual(C.stateModelOf(s, rv, STM), null, s + ': a device holding today’s model does not score with it');
      assert.strictEqual(C.stateModelOf(s, rv, REFIT), REFIT[s], s);
      assert.strictEqual(C.stateSv(s, rv - 1), STM[s].v, s + ': the version before keeps the model it was made with');
    });
  });
  SUBJ.forEach(s => assert.strictEqual(C.stateServing([STM, REFIT])[s], STM[s], s + ': off again'));
  // a table that lacks a subject, or holds no model its rules name: the first table's
  assert.strictEqual(C.stateServing([STM, {fish: {...REFIT.fish, v: 'mother'}}]).fish, STM.fish);
  assert.deepStrictEqual(C.stateServing([]), {});
});

test('the refit’s models: the parts on, one pair of noises for every subject, the priors at each model’s own mean', () => {
  const N = RECORD.numbers.shared;
  ['coral', 'fish'].forEach(s => {
    const M = REFIT[s],
      on = RECORD.subjects[s].on,
      ph = M.b.find(L => L.id === 'photo');
    assert.deepStrictEqual([M.p.root[1], M.p.unit[1]], N.q, s + ': the shared noises');
    assert.strictEqual(!!ph, on.includes('photo') || on.includes('desc'), s + ': a photo level only when a photo part is on');
    if (ph) {
      assert.strictEqual(Object.keys(ph.nodes).length > 0, on.includes('photo'), s + ': nodes with the part per photo');
      assert.strictEqual('w' in ph, on.includes('desc'), s + ': weights with the descriptor prior');
      assert.strictEqual(C.statePriored(M), on.includes('desc'), s);
    }
    assert.strictEqual(
      'gs' in M,
      on.includes('guess') && SRV.GUESS_SERVED[s] === 'classes',
      s + ': the guess only where decided and passed'
    );
    assert.strictEqual(Array.isArray(M.p.photo), !!(N.mem[s] && N.mem[s][0] >= 0.02), s + ': the photo memory as estimated');
  });
  assert.strictEqual(Array.isArray(REFIT.fish.p.photo), false, 'the fish have no memory: no decision covers one');
  assert.deepStrictEqual([REFIT.seaslug.p.root[1], REFIT.seaslug.p.unit[1]], N.q, 'the sea slugs: the two others pooled, the same noises');
  assert.deepStrictEqual(REFIT.seaslug.b, []);
  SUBJ.forEach(s => {
    const M = REFIT[s];
    Object.values(M.pr).forEach(x =>
      assert.deepStrictEqual(x, [M.c, r4(M.p.root[0] ** 2)], s + ': each first-launch answer starts at the model’s own mean')
    );
    assert.strictEqual('t' in M, 't' in STM[s], s + ': the time block as today');
  });
});

test('where the scale is pinned: the way the record chose is the model’s, a subject with no way chosen keeps today’s typical level', () => {
  const A = RECORD.anchor.subjects,
    ST = json('tools/studies/ree395/refit/state.json').subjects;
  SUBJ.forEach(s => {
    const M = REFIT[s],
      w = A[s] && A[s].chosen !== 'A' ? A[s].ways[A[s].chosen] : null;
    assert.deepStrictEqual((ST[s] || {}).scale || null, w ? {c: w.c, t0: w.t0} : null, s + ': the scale recorded is the way chosen');
    assert.strictEqual(M.sc.t0, w ? w.t0 : PRIORS.subjects[s].t0, s + ': the typical level');
    if (w) assert.strictEqual(M.c, w.c, s + ': where the root starts');
    // a player at the root's start reads the typical level, whatever the way
    assert.strictEqual(C.stateLv(C.stateSc(M), C.stateRoot(M, '')[0]), M.sc.t0, s);
  });
  // the way chosen keeps every shown player within their band, with a median change of at most half a point
  Object.keys(A).forEach(s => {
    const o = A[s];
    if (o.chosen === 'A') return;
    const L = o.ways[o.chosen].levels;
    assert.strictEqual(L.within, o.shown, s);
    assert.ok(Math.abs(L.median) <= 0.5, s);
    assert.deepStrictEqual(o.ways[o.chosen].kept, {levels: true, start: true, cost: true}, s);
  });
  // the sea slugs are pooled from the two fits, before any scale: a scale on the corals does not move them
  const bare = {subjects: Object.fromEntries(Object.entries(ST).map(([s, P]) => [s, {...P, scale: undefined}]))},
    plain = SRV.servedRefit(bare, PRIORS, json('tools/studies/ree395/rewrite-pr5/params.json'));
  assert.deepStrictEqual(plain.seaslug, REFIT.seaslug);
  // served.js rescale: no scale is the model itself; a scale moves the start, the first-launch priors with it, the
  // typical level and the version, and nothing else
  const M = plain.coral,
    R = SRV.rescale(M, PRIORS.subjects.coral, {c: 0.5, t0: 0.7});
  assert.strictEqual(SRV.rescale(M, PRIORS.subjects.coral, null), M);
  assert.deepStrictEqual([R.c, R.sc, R.pr.new[0]], [0.5, {t0: 0.7, k: M.sc.k}, 0.5]);
  assert.notStrictEqual(R.v, M.v);
  assert.strictEqual(R.v, SRV.fp(Object.fromEntries(Object.entries(R).filter(([k]) => k !== 'v'))));
  assert.deepStrictEqual(Object.keys(R), Object.keys(M));
  ['p', 'b', 't', 'gs'].forEach(k => assert.deepStrictEqual(R[k], M[k], k));
});

test('served.js prOf: the priors follow the model while the answers keep nothing; a kept difference is served as recorded', () => {
  const M = {c: 0.9, p: {root: [0.7, 0]}},
    none = {pr: {new: [0.6, 1.2], imr: [0.6, 1.2]}, by: {new: {shrink: 0}, imr: {shrink: 0}}},
    kept = {pr: {new: [0.5, 1.2], imr: [0.7, 1.2]}, by: {new: {shrink: 0.4}, imr: {shrink: 0}}};
  assert.deepStrictEqual(SRV.prOf(none, M), {new: [0.9, 0.49], imr: [0.9, 0.49]});
  assert.deepStrictEqual(SRV.prOf(kept, M), kept.pr);
  assert.deepStrictEqual(SRV.prOf({}, M), {});
  // today's models: the same numbers as recorded, since they were estimated on these models
  SUBJ.forEach(s => assert.deepStrictEqual(STM[s].pr, PRIORS.subjects[s].pr, s));
});

test('a level’s centres are renamed with its units, and a replay reads the game file only under a descriptor prior', () => {
  const M = {
      c: 0,
      p: {root: [1, 0], unit: [1, 0]},
      b: [
        {id: 'unit', sign: -1, sd: 0.5, q: 0, nodes: {'fish:family:Angelfishes': [0.1, 0.01]}},
        {id: 'photo', sign: -1, sd: 0.3, q: 0, nodes: {'a.jpg': [0.2, 0.01]}, w: {ease: 0.1}, c: {'fish:family:Angelfishes': 0.05}}
      ]
    },
    A = C.stateModelsAsk({fish: M}, C.idAsk(C.idForm('')))['fish'],
    unit = Object.keys(A.b[0].nodes)[0];
  assert.notStrictEqual(unit, 'fish:family:Angelfishes', 'the form of before spells a unit another way');
  assert.deepStrictEqual(Object.keys(A.b[1].c), [unit], 'the centre under the same id as the unit’s node');
  assert.deepStrictEqual(A.b[1].nodes, M.b[1].nodes, 'a photo’s node keeps its key');
  const fish = C.subjectOf('fish'),
    coral = C.subjectOf('coral'),
    plain = {...M, b: [M.b[0]]};
  assert.deepStrictEqual(C.statePmFiles(fish, plain), ['fish.json'], 'as every replay read before');
  assert.deepStrictEqual(C.statePmFiles(fish, M), ['fish.json', 'fish-game.json'], 'the file that holds the photos’ descriptors');
  assert.deepStrictEqual(C.statePmFiles(coral, M), ['data.json'], 'the corals’ records are in their one file');
  assert.deepStrictEqual(C.statePmFiles(fish, undefined), ['fish.json']);
});

// ---- The sheet script (tests/gas.js: nothing leaves this process, rule D1).
const FILES = Object.fromEntries(['data.json', 'fish.json', 'fish-game.json', 'seaslug.json'].map(f => [f, text(f)]));
function sheet() {
  const asked = [];
  const s = loadCodeGs({
    cacheMax: 100000,
    fetch: url => {
      const m = /\/main\/([^/]+)$/.exec(url);
      if (!m || !(m[1] in FILES)) return null;
      asked.push(m[1]);
      return {getResponseCode: () => 200, getContentText: () => FILES[m[1]]};
    }
  });
  return {s, asked, run: code => vm.runInContext(code, s.ctx)};
}

test('the sheet script, switched off: it serves STATE_MODEL_ and its replay reads the photo records it read before', () => {
  const {asked, run} = sheet();
  assert.strictEqual(JSON.stringify(wire(run('stmNow_()'))), JSON.stringify(STM));
  assert.strictEqual(JSON.stringify(wire(run('STATE_REFIT_'))), JSON.stringify(REFIT), 'the refit’s models are held beside');
  const pm = wire(run("statePm_('fish')"));
  assert.deepStrictEqual(asked, ['fish.json'], 'the fish’s units file alone');
  assert.deepStrictEqual(pm, {}, 'which holds no photo record');
  assert.ok(Object.keys(wire(run("statePm_('coral')"))).length > 1000, 'the corals’ records from data.json');
});

test('the sheet script, switched on (a test only): it serves each refitted model, and reads the descriptors a model starts a photo from', () => {
  const {asked, run} = sheet();
  SUBJ.forEach(s => run(`CORE_.rvsOf('${s}').push(CORE_.STATE_REFIT_RVS.${s})`));
  const now = wire(run('stmNow_()'));
  SUBJ.forEach(s => assert.strictEqual(now[s].v, REFIT[s].v, s + ': the model its rules name'));
  // the replay's state option names that model, its units in the form of the rows the sheet keeps
  withRefit(C, () =>
    ['coral', 'fish'].forEach(s => {
      const st = run(`stateRpl_('${s}')`);
      assert.strictEqual(st.M.v, REFIT[s].v, s);
      assert.strictEqual(typeof st.desc === 'function', C.statePriored(REFIT[s]), s + ': descriptors only under a prior that reads them');
    })
  );
  const pm = wire(run("statePm_('fish')")),
    want = C.statePmFiles(C.subjectOf('fish'), REFIT.fish);
  assert.deepStrictEqual(
    asked.filter(f => f.startsWith('fish')),
    want,
    'the files core.js statePmFiles names for the model in force'
  );
  if (C.statePriored(REFIT.fish)) {
    const G = JSON.parse(FILES['fish-game.json']),
      p = Object.values(G.photos)[0][0];
    assert.deepStrictEqual(
      pm[p.f][2],
      C.statePhotoMap([G])[p.f][2],
      'a fish photo’s judged ease and tags, as the game’s question reads them'
    );
    assert.ok(pm[p.f][2] && pm[p.f][2].e >= 1, 'an ease');
    // cached in parts under the script cache's 100 KB a value, and read back whole
    asked.length = 0;
    assert.deepStrictEqual(wire(run("statePm_('fish')")), pm);
    assert.deepStrictEqual(asked, [], 'from the cache');
  }
});

// ---- The refit tool's own arithmetic, on made-up players.
// Six made-up test players' folds of a subject: n judged answers each, each arm's mean loss given per player.
function foldsOf(arms, n = 200, players = 6) {
  const out = {};
  for (let i = 0; i < players; i++) {
    const A = {};
    Object.keys(arms).forEach(a => (A[a] = {ll: arms[a](i) * n, llMet: 0, nMet: 0, resMiss: 0, nMiss: 0}));
    out['P' + (i + 1)] = {
      n,
      arms: A,
      cover: {before: [4, 3, 6], pure: [4, 4, 3]},
      h: [10, 100],
      N: {q: [1e-4, 0], mem: null},
      own: {q: [2e-4, 0], mem: null},
      memRead: [0, 0]
    };
  }
  return out;
}
const FISH_ARMS = (photo, desc, both) => {
  const base = i => 0.4 + i / 100,
    arms = {pure: base, photo: i => base(i) - photo(i), desc: i => base(i) - desc(i), photod: i => base(i) - both(i)};
  Object.keys(arms).forEach(a => (arms[a + '+gs'] = arms[a]));
  return {...arms, none: base, own: base, 'pure+mem': base, before: base, today: i => base(i) + 0.02, logged: i => base(i) + 0.01};
};

test('the gates: forward selection among a step’s parts, Holm on one base, a part that fails stays off', () => {
  assert.deepStrictEqual([[], ['photo'], ['desc'], ['desc', 'photo'], ['photo', 'guess']].map(RF.armOf), [
    'pure',
    'photo',
    'desc',
    'photod',
    'photo+gs'
  ]);
  // the part per photo helps every player, the descriptor prior nobody beyond it
  let G = RF.gatesOf(
    'fish',
    foldsOf(
      FISH_ARMS(
        () => 0.004,
        i => (i % 2 ? 0.001 : -0.001),
        () => 0.004
      )
    )
  );
  assert.deepStrictEqual(G.on, ['photo']);
  assert.strictEqual(G.arm, 'photo');
  assert.deepStrictEqual(
    G.tests.map(t => [t.part, t.on, t.passes]),
    [
      ['photo', 'pure', true],
      ['desc', 'pure', false],
      ['desc', 'photo', false]
    ]
  );
  assert.strictEqual(G.tests[0].p1, 1 / 64, 'six players all better: the exact one-sided sign-flip p');
  assert.strictEqual(G.tests[0].holm, 2 / 64, 'two parts on one base: Holm');
  assert.ok(G.read.guess && !G.read.guess.passes && G.read.memory && !G.read.memory.passes, 'read and reported, never on');
  assert.ok(G.read.today.mean > 0, 'the build against today’s scorer');
  assert.deepStrictEqual(G.cover.pure, {forecasts: 24, inside: 24, share: 1, z2: 0.75});
  // both help, the prior for every player: it goes on first (the smaller p), then the part per photo on top of it
  G = RF.gatesOf(
    'fish',
    foldsOf(
      FISH_ARMS(
        i => (i === 0 ? -0.0005 : 0.002),
        () => 0.003,
        () => 0.006
      )
    )
  );
  assert.deepStrictEqual(G.on, ['desc', 'photo']);
  assert.strictEqual(G.arm, 'photod');
  // nothing helps: the base
  G = RF.gatesOf(
    'fish',
    foldsOf(
      FISH_ARMS(
        () => -0.001,
        () => -0.001,
        () => -0.001
      )
    )
  );
  assert.deepStrictEqual([G.on, G.arm], [[], 'pure']);
  // players under 100 judged answers are not judged; under five judged players the measure cannot tell
  const few = foldsOf(
    FISH_ARMS(
      () => 0.004,
      () => 0.004,
      () => 0.008
    )
  );
  few.P1.n = few.P2.n = 99;
  G = RF.gatesOf('fish', few);
  assert.deepStrictEqual([G.test, G.judged, G.verdict, G.on], [6, 4, 'the measure cannot tell', []]);
  assert.ok(Math.abs(RF.floorPts(0.0001, 0.1) - 60) <= 3, 'a noise of 0.0001 at an information of 0.1: a floor near 60 points');
});

test('a player is predicted only from fits that never saw them: no fold where they have answers is refused', () => {
  const fit = name => ({c: 0, sd: {}, nodes: {}, name}),
    F = {fish: {test: ['P1'], variants: {pure: {full: fit('every player'), folds: {P1: fit('without P1')}}}}};
  assert.strictEqual(RF.fitsWithout(F, 'fish', 'P1', true).pure.name, 'without P1');
  assert.strictEqual(RF.fitsWithout(F, 'fish', null).pure.name, 'every player', 'the served numbers: every player');
  assert.strictEqual(RF.fitsWithout(F, 'fish', 'P2', false).pure.name, 'every player', 'no answer there: in no fit of it');
  assert.throws(() => RF.fitsWithout(F, 'fish', 'P2', true), /no fit without a player who has answers there/);
  // folds.py --cross names those players per subject (its own check, the list alone: no fit runs)
  const out = require('child_process').execFileSync('python3', [path.join(ROOT, 'tools/studies/ree395/rewrite-pr6/test_cross.py')], {
    encoding: 'utf8'
  });
  assert.strictEqual(out.trim(), 'ok');
});

test('the honesty reading asks a row’s question as the replay does, and counts its forecasts', () => {
  const K = RF.content(),
    gen = require('../tools/studies/ree395/rewrite-pr6/replay.js').genOf(C, 'coral'),
    units = Object.keys(gen).slice(0, 6),
    pm = C.statePhotoMap([json('data.json')]),
    met = new Set(),
    // one photo per observation, so a photo shown once is an observation shown once
    files = Object.keys(pm)
      .filter(f => {
        const o = C.obsKey(pm[f][1], f);
        return !met.has(o) && !!met.add(o);
      })
      .slice(0, 40);
  let seed = 7;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const xs = Array.from({length: 230}, (_, i) => {
    const t = units[Math.floor(R() * units.length)],
      ok = R() < 0.7,
      chs = [t, ...units.filter(u => u !== t).slice(0, 3)],
      row = C.logRow(
        {
          id: 'a' + i,
          t: new Date(Date.UTC(2026, 11, 1, 6, 0, i)).toISOString(),
          s: 'coral',
          g: t,
          a: ok ? t : chs[1],
          ok: ok ? 1 : 0,
          m: 'quiz',
          ph: files[i % files.length],
          ch: chs.join(' '),
          rt: 4,
          rk: 'genus',
          sc: {d: 0.1, m: 0, i: 0}
        },
        'p'
      );
    return {row, p: 'p', s: 'coral', fit: true, fmt: 'k4', e: 0.7, y: ok ? 1 : 0};
  });
  const ctx = RF.context('coral', xs, K),
    fit = {c: 0.5, sd: {player: 0.8, pu: 0.4, unit: 0.5}, nodes: {unit: {[C.unitIn(C.subjectOf('coral'), units[0])]: [0.3, 0.04]}}},
    M = RF.modelOf(ctx, fit, {q: [0.001, 0.0005], mem: [0.9, 0]});
  assert.deepStrictEqual(M.p.photo, [0.9, 0], 'the memory is in the model');
  assert.ok(Math.abs(M.c - 0.5 * Math.sqrt(1 + C.ST_LN * 0.81)) < 1e-3, 'the fit times the memory’s factor, as served.js builds it');
  const run = ctx.state('p', M);
  assert.strictEqual(run.seq.length, 230);
  // the chance of the first answer of a block, read from the records of a replay stopped before it, is the replay's own
  const opt = ctx.optOf(M),
    rows = xs.map(x => x.row);
  [100, 150].forEach(n => {
    const P = C.replayProgress(rows.slice(0, n), {gen: ctx.gen, state: opt}).p.P,
      q = RF.questionOf(ctx, opt, run.seq[n].row);
    assert.ok(Math.abs(C.statePredict(P, q.st, q.t, q.from, q.k, q.chs, q.R).e - run.at.get(run.seq[n]).e) < 1e-9, 'answer ' + n);
  });
  const [forecasts, inside, z2] = RF.honesty(ctx, 'p', M);
  assert.strictEqual(forecasts, 2, 'after 100 and 150 scored answers; the block after 200 is not whole');
  assert.ok(inside >= 0 && inside <= 2 && z2 >= 0 && isFinite(z2));
  // the same forecasts with each source of what two answers share added in turn: the second way is the reading above,
  // a source only widens the interval, and the pooled side counts (the two answers of a unit share its node)
  const H = RF.honestyWays(ctx, 'p', M);
  assert.deepStrictEqual(RF.WAYS, ['own', 'player', 'pooled', 'memory']);
  assert.deepStrictEqual([H.n, H.ways[1][0], H.ways[1][1]], [forecasts, inside, z2]);
  H.each.forEach(e => {
    assert.strictEqual(e.length, 6);
    assert.ok(e[2] > 0 && e[3] >= 0 && e[4] > 0 && e[5] >= 0, 'each source’s variance');
  });
  for (let w = 1; w < 4; w++) assert.ok(H.ways[w][0] >= H.ways[w - 1][0] && H.ways[w][1] <= H.ways[w - 1][1] + 1e-12, 'way ' + w);
  const sum = RF.honestSum({p: {build: H}}).build;
  assert.deepStrictEqual([sum.forecasts, sum.ways.player.inside], [2, inside]);
  assert.ok(Math.abs(sum.variance.own - (H.each[0][2] + H.each[1][2]) / 2) < 1e-5 && sum.most_outside <= 2);
  // where the scale is pinned: a refit whose pooled mean sits 0.3 above lowers the level shown; pinned on the present
  // level (B) the typical level rises and the change is 0; with today's typical level kept (D) the start comes back down
  ctx.prior = {};
  const B = SRV.rescale(M, {}, {c: r4(M.c + 0.3), t0: M.sc.t0}),
    A = RF.anchorOf(ctx, M, B);
  assert.strictEqual(A.shown, 1, '230 answers: a level is shown');
  assert.ok(A.ways.A.levels.median < -5, 'as the fit gives it, the level falls: ' + A.ways.A.levels.median);
  assert.deepStrictEqual([A.ways.A.c, A.ways.A.t0], [B.c, B.sc.t0]);
  assert.ok(Math.abs(A.ways.B.levels.median) <= 0.5 && A.ways.B.c === B.c && A.ways.B.t0 > B.sc.t0, 'B moves the typical level alone');
  assert.ok(
    Math.abs(A.ways.D.levels.median) <= 0.5 && A.ways.D.t0 === B.sc.t0 && Math.abs(A.ways.D.c - M.c) < 0.1,
    'D moves the start alone'
  );
  // one beginner cannot tell where beginners stand: a start above today's is then not kept, so B is not and D is
  assert.deepStrictEqual([A.beginners.players, A.beginners.level], [1, null]);
  assert.strictEqual(A.ways.B.kept.start, false);
  assert.deepStrictEqual(A.ways.D.kept, {levels: true, start: true, cost: true});
  assert.strictEqual(A.chosen, 'D');
  assert.deepStrictEqual(Object.keys(A.each[0]), ['today', 'half', 'A', 'B', 'C', 'D']);
  // the numbers searched: within the search's bounds, no memory where no answer shows an observation again
  const once = xs.slice(0, 40).map((x, i) => ({...x, row: Object.assign([...x.row], {6: files[i]})})),
    ctx1 = RF.context('coral', once, K),
    N = RF.estimate([{ctx: ctx1, players: ['p'], fit}], {memory: ['coral']});
  assert.ok(N.q.every(v => v >= 0 && v <= 1));
  assert.deepStrictEqual(N.mem.coral, [0, 0]);
});
