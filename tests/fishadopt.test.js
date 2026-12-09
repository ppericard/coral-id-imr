require('./slot.js').testGuard();
// The fish progress replayed by the sheet, adopted by the app: sync.js replayAdoptS for another subject than the
// corals, the log the only reference (no floor from fish rules version 2), under its own rules versions (core.js
// FISH_RVS), from a script that replays it under this app's rules (any at or above the gate floor core.js SHEET_FLOOR).
// The app's own sync.js run in Node on stubs, against the sync script on an in-memory sheet (tests/gas.js); nothing
// leaves this process (rule D1). The harness is tests/adopt.test.js's, with a subject switch (inSubject) that really
// switches: SUBJ, its progress P and its keys.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const {loadCodeGs, bodyOf, madeBefore} = require('./gas.js');
const {held} = require('./stm.stub.js');

const ROOT = path.join(__dirname, '..'),
  DATA = require('../data.json'),
  DJSON = fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8'),
  FJSON = fs.readFileSync(path.join(ROOT, 'fish.json'), 'utf8'),
  CJSON = fs.readFileSync(path.join(ROOT, 'curation.json'), 'utf8'),
  FGEN = C.treeReplayGen(C.idsOfFile(JSON.parse(FJSON), 'fish.json')),
  FS = C.subjectOf('fish'),
  SV = Number(/const VERSION = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'tools', 'sync', 'Code.gs'), 'utf8'))[1]);
const withFiles = () => ({
  fetch: url =>
    /\/main\/data\.json$/.test(url)
      ? {getResponseCode: () => 200, getContentText: () => DJSON}
      : /\/main\/fish\.json$/.test(url)
        ? {getResponseCode: () => 200, getContentText: () => FJSON}
        : /\/main\/curation\.json$/.test(url) // the structure the fish replay applies (Code.gs subjCur_)
          ? {getResponseCode: () => 200, getContentText: () => CJSON}
          : null
});
function storage(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
    key: i => [...m.keys()][i],
    get length() {
      return m.size;
    }
  };
}
function app({ls = {}, SYNC = null, sheet = null} = {}) {
  const prog = fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'),
    appjs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'),
    groups = /const GROUPS_KEY = [\s\S]*?\nconst subjOpen = .*\n/.exec(appjs)[0],
    loadData = /const loadData = [\s\S]*?;\n/.exec(prog)[0],
    progData = /const progData = [\s\S]*?\n};\n/.exec(prog)[0],
    sent = [],
    cards = [];
  const answer = (u, o) => {
    const url = new URL(String(u)),
      body = o && o.body ? bodyOf(o.body) : null; // a light save unwrapped, as the script reads it
    sent.push(body || Object.fromEntries(url.searchParams));
    const j = sheet ? (body ? sheet.post(body) : sheet.get(Object.fromEntries(url.searchParams))) : {ok: false};
    // A reply that never came (the sheet's stub answers an Error: it may have applied the request all the same).
    if (j instanceof Error) return Promise.reject(j);
    return Promise.resolve({json: () => JSON.parse(JSON.stringify(j))});
  };
  const ls0 = storage(ls),
    get = (k, d) => (ls0.getItem(k) === null ? d : JSON.parse(ls0.getItem(k)));
  let ctx = null;
  ctx = {
    ...C,
    console,
    crypto: require('crypto').webcrypto,
    localStorage: ls0,
    sessionStorage: storage(),
    location: {hash: '', reload: () => {}},
    hashNow: () => '',
    IS_ADMIN: false,
    showSubj: () => {},
    document: {
      addEventListener: () => {},
      getElementById: () => ({}),
      querySelector: () => null,
      querySelectorAll: () => [],
      visibilityState: 'visible'
    },
    window: {addEventListener: () => {}},
    navigator: {onLine: true, userAgent: 'Mozilla/5.0 (node test)'},
    setInterval: () => 0,
    setTimeout: () => 0,
    clearTimeout: () => {},
    SUBJ: C.subjectOf('coral'),
    SUBJECTS: C.SUBJECTS,
    sKey: name => C.subjKey(ctx.SUBJ.id, name),
    sDev: name => C.subjDev(ctx.SUBJ.id, name),
    // The subject switch as app.js runs it: the subject, its progress (P) and its keys, back afterwards.
    inSubject: (id, fn) => {
      const S = C.subjectOf(id);
      if (S === ctx.SUBJ) return fn();
      const was = ctx.SUBJ,
        wasP = ctx.P;
      ls0.setItem(C.subjKey(was.id, 'progress'), JSON.stringify(wasP));
      ctx.SUBJ = S;
      ctx.P = get(C.subjKey(id, 'progress'), {}) || {};
      try {
        return fn();
      } finally {
        ls0.setItem(C.subjKey(id, 'progress'), JSON.stringify(ctx.P));
        ctx.SUBJ = was;
        ctx.P = wasP;
      }
    },
    SUBJ_VISIT: 0,
    SYNC_URL: 'https://script.google.com/macros/s/test/exec',
    LOCAL: false,
    SYNC,
    DATA,
    P: get('reefid-sync-coral-progress', {}) || {},
    // Its variant table (app.js UNITS vars: null until the whole game pool is in): an empty one, none of these units' photos a variant.
    UNITS: {coral: {slate: () => []}, fish: {slate: () => [], gen: () => FGEN, vars: () => ({})}},
    PMEM: undefined,
    PCONF: {},
    PFMT: {},
    ACHK: 'reefid-sync-ach',
    sheetFetch: answer,
    fetch: answer,
    mxRecalc: f => f(),
    answersSoFar: () => 0,
    achMerge: () => {},
    route: () => {},
    rvNoticeAdd: (from, to, pct) => cards.push([ctx.SUBJ.id, from, to, pct]),
    slateGenera: () => [],
    scaleUnits: () => [], // app.js: the units of the global % (UNITS scale)
    level: () => ['new'],
    progPct: () => 0,
    boardOn: () => true,
    BOARD: 'reefid-sync-board',
    boardT: () => 0,
    showBoardSet: () => {},
    INTRO: {KEY: 'reefid-sync-coral-intro', OFFER: {KEY: 'reefid-sync-coral-intro-offer'}},
    introMerge: () => {},
    introReset: () => {},
    startMerge: () => {},
    BASICS_KEY: 'reefid-basics',
    Q: {},
    saveQ: () => {},
    showBon: () => {},
    prog: () => {},
    // The opening hold each sync hands model.js holdSync: the subject on screen then, the sheet's sum, the queued
    // answers added (all of that subject) and the ids the sheet counted.
    holdSync: (h, log, ids) => holds.push({s: ctx.SUBJ.id, h, log: (log || []).map(a => a.s || 'coral'), ids: (ids || []).length})
  };
  const holds = [];
  // the served models, held as a device that read ?stm=1 holds them (tests/stm.stub.js)
  Object.assign(ctx, held(ctx));
  vm.createContext(ctx);
  vm.runInContext(
    `const store = {get(k, d) { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }, set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }, drop(k) { localStorage.removeItem(k); }, raw(k, t) { localStorage.setItem(k, t); }};
     const save = () => store.set(subjKey(SUBJ.id, 'progress'), P);\n` +
      loadData +
      progData +
      groups +
      fs.readFileSync(path.join(ROOT, 'sync.js'), 'utf8') +
      '\nbindSync = () => {};\nthis.A = {replayAdopt, replaysAdopt, rvApplied, rvKey, syncGet, syncPush, syncPull, sendAnon, store};\nverSeen = true;', // a visit that has heard the script: no version probe before a load (sync.js loadProbe)
    ctx
  );
  const A = ctx.A;
  A.ctx = ctx;
  A.sent = sent;
  A.cards = cards;
  A.holds = holds;
  // Out of the vm's realm (plain objects), for deepStrictEqual.
  A.fish = () => JSON.parse(JSON.stringify(ctx.SUBJ === FS ? ctx.P : get(C.subjKey('fish', 'progress'), {})));
  A.base = () => JSON.parse(JSON.stringify(ctx.SYNC.fbase || {}));
  return A;
}
const T = i => new Date(Date.UTC(2026, 10, 7, 6, 0, i)).toISOString();
// Fish answers as the app logs them (quiz.js answer: subject, rank, scoring record), 1 in 3 a mix-up with the butterflyfishes.
const fa = (id, i) => ({
  id,
  t: T(i),
  s: 'fish',
  rk: 'family',
  g: 'fish:family:Damselfishes',
  a: i % 3 === 2 ? 'fish:family:Butterflyfishes' : 'fish:family:Damselfishes',
  ok: i % 3 === 2 ? 0 : 1,
  m: 'quiz|c',
  ph: 'fi' + (100 + (i % 4)),
  ch: 'fish:family:Damselfishes fish:family:Butterflyfishes fish:family:Angelfishes fish:family:Wrasses',
  e: 0.8,
  th: 1,
  sc: {d: 0, r: 1}
});
const F = Array.from({length: 9}, (_, i) => fa('f' + i, i));
// The fish record a device holds today: the damselfishes under the former moving average far above what the 9 answers
// replay to, a family with no logged answer, a level.
const today = {
  'fish:family:Damselfishes': {ok: 6, ko: 0, h: '111111', pg: 0.9},
  'fish:family:Angelfishes': {ok: 2, ko: 0, h: '11', pg: 0.3},
  '~level': {ok: 8, ko: 0, th: 1.2}
};
const bar = (P, n) => C.scoreOf(P[n], P, n);
// The in-memory sheet's replies as the script that replays fish says them (its VERSION is assigned at merge).
const atv = (s, v = C.SHEET_FLOOR) => ({get: q => ({...s.get(q), v}), post: b => ({...s.post(b), v})}),
  FRV = C.rvOf('fish');
const seed = (s, data) => s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}', ...data}, summary: {}, answers: F});

test('the fish replay adopted from the script that replays it: the log alone, no floor, its own rules version, no card', async () => {
  const s = loadCodeGs(withFiles()),
    data = {'reefid-sync-fish-progress': JSON.stringify(today)};
  seed(s, data);
  const a = app({
    sheet: atv(s),
    ls: {'reefid-sync-fish-progress': JSON.stringify(today), 'reefid-sync-coral-rv': String(C.RV)},
    SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, fbase: JSON.parse(JSON.stringify(today)), srv: 1}
  });
  await a.syncPush(); // the first load asks for the fish replay already (sheetV: the gate floor, core.js SHEET_FLOOR)
  assert.ok(
    a.sent.some(b => (b.rvs && b.rvs.fish === 0) || b.rv_fish === '0'),
    'asked with its own rules version'
  );
  const P = a.fish(),
    want = C.replayProgress(
      F.map(x => C.logRow(x, 'ana')),
      {gen: FGEN}
    ).ana.P;
  assert.strictEqual(a.rvApplied(FS), FRV, 'its own rules version');
  assert.strictEqual(a.rvApplied(), C.RV, "the corals' untouched");
  assert.ok(!a.sent.some(b => (b.rv !== undefined && Number(b.rv) < C.RV) || b.rv === '0'), 'no coral replay asked for');
  // No floor: the damselfishes' bar is the replay's, lower than the saved one, its answers the log's (9), under
  // the rules version.
  assert.ok(bar(want, 'fish:family:Damselfishes') < bar(today, 'fish:family:Damselfishes'));
  assert.ok(Math.abs(bar(P, 'fish:family:Damselfishes') - bar(want, 'fish:family:Damselfishes')) < 1e-9);
  assert.deepStrictEqual(
    [P['fish:family:Damselfishes'].ok, P['fish:family:Damselfishes'].ko, P['fish:family:Damselfishes'].rv],
    [6, 3, FRV]
  );
  // The butterflyfishes (a false alarm, never held here): the replay's, under its rules version.
  assert.strictEqual(P['fish:family:Butterflyfishes'].rv, FRV);
  assert.deepStrictEqual(P['fish:family:Butterflyfishes'].dp, want['fish:family:Butterflyfishes'].dp);
  // No logged answer: its saved answers go (rule D9).
  assert.ok(!P['fish:family:Angelfishes']);
  // The adopted version goes with the next save (a light one: its delta); the merge baseline is the replay's.
  assert.strictEqual(JSON.parse(C.keysIn(s.get({name: 'Ana', pin: '1234', idform: 'fish'}).data)['reefid-sync-fish-rv']), FRV);
  assert.deepStrictEqual(a.base()['fish:family:Damselfishes'].ds, P['fish:family:Damselfishes'].ds);
  assert.strictEqual(a.base()['fish:family:Butterflyfishes'].rv, FRV);
  // Told as the fish subject's (progress.js rvNoticeAdd sid), with no card due (no card for a recalculation).
  assert.deepStrictEqual(
    a.cards.map(c => c.slice(0, 3)),
    [['fish', 0, FRV]]
  );
  assert.deepStrictEqual(C.rvMsgs(0, FRV, false, 'fish'), []);
  // Adopted once: the next sync asks with the version applied and gets nothing more.
  const n = a.cards.length;
  await a.syncPush();
  assert.strictEqual(a.cards.length, n);
  assert.ok(!a.sent.slice(-2).some(b => b.rvs && b.rvs.fish < FRV));
});

// Rule D9: a device holding its fish record twice under fish rules version 1 takes the
// log's counts on every unit at its next sync, and its save puts them on the sheet.
test('a device holding its fish record twice: every unit takes the log, on the device and on the sheet', async () => {
  const s = loadCodeGs(withFiles()),
    want = C.replayedOf(
      {
        P: C.replayProgress(
          F.map(x => C.logRow(x, 'ana')),
          {gen: FGEN}
        ).ana.P
      },
      {},
      FRV - 1
    ),
    twice = Object.fromEntries(Object.entries(want).map(([u, r]) => [u, {...r, ok: 2 * (r.ok || 0), ko: 2 * (r.ko || 0)}])),
    n = x => ((x && x.ok) || 0) + ((x && x.ko) || 0),
    data = {'reefid-sync-fish-progress': JSON.stringify(twice), 'reefid-sync-fish-rv': JSON.stringify(FRV - 1)};
  seed(s, data);
  const a = app({
    sheet: atv(s, SV),
    ls: {...data, 'reefid-sync-coral-rv': String(C.RV)},
    SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, fbase: JSON.parse(JSON.stringify(twice)), srv: 1}
  });
  a.store.set('reefid-sheet-v', SV);
  await a.syncPush();
  await a.syncPull();
  const P = a.fish(),
    saved = JSON.parse(C.keysIn(s.get({name: 'Ana', pin: '1234', idform: 'fish'}).data)['reefid-sync-fish-progress']);
  assert.strictEqual(a.rvApplied(FS), FRV);
  // Every unit (the level's count keeps main's rule, the larger: a follow-up).
  Object.keys(want)
    .filter(u => u !== '~level')
    .forEach(u => {
      assert.strictEqual(n(P[u]), n(want[u]), u + ': the log on the device');
      assert.strictEqual(n(saved[u]), n(want[u]), u + ': the log on the sheet');
    });
});

test('a fish reset made on this device while the save was on its way: its replay is not adopted (the cutoff)', () => {
  const s = loadCodeGs(withFiles());
  seed(s, {});
  const a = app({sheet: s, ls: {'reefid-sync-fish-reset': JSON.stringify(T(30))}, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}}),
    j = {...s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, answers: [], rvs: {fish: 0}}), v: C.SHEET_FLOOR};
  assert.ok(j.replays && j.replays.fish);
  assert.strictEqual(a.replaysAdopt(j, [], {fish: ''}), false, 'sent before the reset');
  assert.strictEqual(a.rvApplied(FS), 0);
  assert.strictEqual(a.replaysAdopt(j, [], {fish: T(30)}), true);
});

// A device that never signed in (ROADMAP "Fish progress replayed", REE-59): its anonymous send asks for the fish
// replay as a signed-in save does (rvs, its reset sreset), and adopts the replay of its own answers since that reset.
const settle = () => new Promise(r => setImmediate(r)).then(() => new Promise(r => setImmediate(r)));
test('a device that never signed in: its anonymous send asks for its fish replay and adopts it (no floor), since its fish reset', async () => {
  const s = loadCodeGs(withFiles()),
    id = 'abcdefghij';
  assert.ok(s.post({anon: id, anonAnswers: F}).log, 'nine fish answers logged under the anonymous id');
  const queued = [{...fa('q1', 40), a: 'fish:family:Damselfishes', ok: 1}],
    a = app({
      sheet: atv(s),
      ls: {
        'reefid-anon-id': JSON.stringify(id),
        'reefid-anonq': JSON.stringify(queued),
        'reefid-sync-fish-progress': JSON.stringify(today),
        'reefid-sync-coral-rv': String(C.RV)
      }
    });
  a.sendAnon();
  await settle();
  const b = a.sent[0];
  assert.deepStrictEqual([b.anon, b.rvs && b.rvs.fish, b.sreset], [id, 0, undefined], 'asked with its fish rules version, no reset');
  assert.strictEqual(a.rvApplied(FS), FRV, 'adopted under its own rules version');
  const P = a.fish(),
    want = C.replayProgress(
      F.map(x => C.logRow(x, '~anon ' + id)),
      {gen: FGEN}
    )['~anon ' + id].P;
  assert.ok(
    Math.abs(
      bar(P, 'fish:family:Damselfishes') -
        bar(
          C.replayProgress(
            [...F, ...queued].map(x => C.logRow(x, 'z')),
            {gen: FGEN}
          ).z.P,
          'fish:family:Damselfishes'
        )
    ) < 1e-9,
    'the log, the queued answer on top'
  );
  assert.ok(bar(want, 'fish:family:Damselfishes') < bar(today, 'fish:family:Damselfishes'), 'no floor (Q330)');
  assert.ok(!P['fish:family:Angelfishes'], 'no logged answer: its saved answers go (rule D9)');
  assert.deepStrictEqual(
    a.cards.map(c => c.slice(0, 3)),
    [['fish', 0, FRV]]
  );

  // A fish reset on this device: the send says it, and the replay starts there (the queued answer alone).
  const c = app({
    sheet: atv(s),
    ls: {
      'reefid-anon-id': JSON.stringify(id),
      'reefid-anonq': JSON.stringify([{...fa('q2', 60), a: 'fish:family:Damselfishes', ok: 1}]),
      'reefid-sync-fish-reset': JSON.stringify(T(50)),
      'reefid-sync-coral-rv': String(C.RV)
    }
  });
  c.sendAnon();
  await settle();
  assert.deepStrictEqual(c.sent[0].sreset, {fish: T(50)});
  assert.strictEqual(c.rvApplied(FS), FRV);
  assert.deepStrictEqual(
    [c.fish()['fish:family:Damselfishes'].ok, c.fish()['fish:family:Damselfishes'].ko],
    [1, 0],
    'only the answer since the reset'
  );
});

test('answers logged from a refused save (SYNC.lg): the replay of every subject is adopted again until a save carries them', () => {
  const s = loadCodeGs(withFiles());
  seed(s, {});
  const a = app({
      sheet: s,
      ls: {'reefid-sync-fish-rv': String(FRV), 'reefid-sync-coral-rv': String(C.RV)},
      SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, lg: 1}
    }),
    j = {...s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, answers: [], rvs: {fish: 0}}), v: C.SHEET_FLOOR};
  assert.strictEqual(j.replays.fish.rv, FRV);
  // The same version again for fish, its baseline lacking the logged answers.
  assert.strictEqual(a.replaysAdopt(j, [], undefined), true);
  const once = JSON.stringify(a.store.get('reefid-sync-fish-progress', {}));
  // The flag holds until a save carries the answers: the saved copy lacks them still, and another device saving over it
  // meanwhile would have them dropped at the next merge (sync.js lgFor).
  assert.ok(a.ctx.SYNC.lg, 'kept until a save');
  assert.strictEqual(a.replaysAdopt(j, [], undefined), true, 'adopted again while it holds');
  assert.strictEqual(JSON.stringify(a.store.get('reefid-sync-fish-progress', {})), once, 'to the same progress');
  delete a.ctx.SYNC.lg; // a save came through (syncOnce)
  assert.strictEqual(a.replaysAdopt(j, [], undefined), false, 'then once per version, as the corals');
});

// Answers logged from a refused save (SYNC.lg) while the fish units are not in yet: the fish replay cannot be adopted,
// and a plain merge would count those answers twice (a baseline of 6, 9 here, a saved replay of 9: 12).
test('a refused save while the fish units are not in: no merge, the replay of the whole log once they are', async () => {
  const s = loadCodeGs(withFiles()),
    rec = C.replayProgress(
      F.map(x => C.logRow(x, 'ana')),
      {gen: FGEN}
    ).ana.P,
    saved = C.replayedOf({P: rec}, {}, FRV), // another device adopted the replay of the 9 and saved it
    base = C.replayedOf(
      {
        P: C.replayProgress(
          F.slice(0, 6).map(x => C.logRow(x, 'ana')),
          {gen: FGEN}
        ).ana.P
      },
      {}
    ),
    here = C.replayedOf({P: rec}, {}); // this device: the 6 of the baseline, then 3 logged by a refused save
  seed(s, {'reefid-sync-fish-progress': JSON.stringify(saved), 'reefid-sync-fish-rv': JSON.stringify(FRV)});
  const n = P => ((P['fish:family:Damselfishes'] || {}).ok || 0) + ((P['fish:family:Damselfishes'] || {}).ko || 0),
    a = app({
      sheet: atv(s),
      ls: {
        'reefid-sync-fish-progress': JSON.stringify(here),
        'reefid-sync-fish-rv': JSON.stringify(FRV),
        'reefid-sync-coral-rv': String(C.RV)
      },
      SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, fbase: base, lg: 1, lgOk: ['coral'], srv: 0}
    });
  a.store.set('reefid-sheet-v', C.SHEET_FLOOR);
  const gen = a.ctx.UNITS.fish.gen;
  a.ctx.UNITS.fish.gen = () => null; // the fish data not loaded on this device yet
  await a.syncPull();
  assert.strictEqual(n(a.fish()), 9, 'not merged: was 12');
  assert.strictEqual(a.rvApplied(FS), 0, 'the replay of the whole log asked for again');
  a.ctx.UNITS.fish.gen = gen;
  await a.syncPull();
  assert.ok(
    a.sent.some(b => b.rv_fish === '0'),
    'asked once the units are in'
  );
  assert.strictEqual(n(a.fish()), 9);
  assert.strictEqual(a.rvApplied(FS), FRV);
});

// A save whose reply is lost, then another device's save, on the fish side: the sheet wrote the save, its reply never
// came, another device saved over it; a plain merge would count the lost save's answers twice. Its fate unknown
// (SYNC.lg, sync.js fateUnknown), the fish replay of the log counts each answer once by its id, from the gate floor's
// script (core.js SHEET_FLOOR) as from the current one.
test('fish: a save whose reply never came, then another device saved over it: its answers count once', async () => {
  for (const v of [C.SHEET_FLOOR, SV]) {
    const s = loadCodeGs(withFiles());
    let lose = false;
    const sheet = {
        get: q => ({...s.get(q), v}),
        post: b => {
          const r = {...s.post(b), v};
          return lose && b.name && !(lose = false) ? new TypeError('Failed to fetch') : r;
        }
      },
      dev = () => {
        const a = app({sheet, ls: {'reefid-subject': JSON.stringify('fish')}, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}});
        a.ctx.SUBJ = FS; // on the fish side
        a.ctx.P = {};
        a.store.set('reefid-sheet-v', v);
        return a;
      },
      play = (a, i) => {
        const x = fa('l' + i, i),
          r = (a.ctx.P[x.g] = a.ctx.P[x.g] || {ok: 0, ko: 0, h: ''});
        r[x.ok ? 'ok' : 'ko']++;
        r.h = (r.h + x.ok).slice(-10);
        a.ctx.SYNC.log = [...a.ctx.SYNC.log, x];
        a.ctx.SYNC.dirty = true;
        a.store.set('reefid-sync-fish-progress', a.ctx.P);
      },
      n = P => Object.keys(P).reduce((t, u) => (u === '~level' ? t : t + (P[u].ok || 0) + (P[u].ko || 0)), 0),
      rows = () => s.sheets.Answers.rows.slice(1).filter(r => r[0] === 'Ana').length,
      saved = () => n(JSON.parse(C.keysIn(s.get({name: 'Ana', pin: '1234', idform: 'fish'}).data)['reefid-sync-fish-progress'] || '{}')),
      A = dev(),
      B = dev();
    play(A, 0);
    await A.syncPush();
    await B.syncPull();
    play(A, 1);
    play(A, 2);
    lose = true;
    await A.syncPush();
    assert.ok(!lose && rows() === 3 && A.ctx.SYNC.log.length === 2, `v${v}: logged and written, the reply lost`);
    await B.syncPull(); // the other device loads the copy the lost save wrote
    play(B, 3);
    await B.syncPush(); // and saves over it
    play(A, 4);
    await A.syncPush();
    await A.syncPull();
    await B.syncPull();
    assert.deepStrictEqual(
      [rows(), n(A.fish()), n(B.fish()), saved(), A.ctx.SYNC.log.length, !!A.ctx.SYNC.lg],
      [5, 5, 5, 5, 0, false],
      `v${v}: every answer once`
    );
    assert.strictEqual(A.rvApplied(FS), FRV, `v${v}: the fish replay adopted`);
  }
});

// Every device of the account adopts the same record: a second device that never adopted the replay, its progress as
// the account's before it, pulls the first one's save and holds the same record, nothing counted twice.
test("a second device pulls the first one's adopted fish replay: the same record, nothing counted twice", async () => {
  const s = loadCodeGs(withFiles());
  seed(s, {'reefid-sync-fish-progress': JSON.stringify(today)});
  const dev = () =>
      app({
        sheet: atv(s),
        ls: {'reefid-sync-fish-progress': JSON.stringify(today), 'reefid-sync-coral-rv': String(C.RV)},
        SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, fbase: JSON.parse(JSON.stringify(today)), srv: 1}
      }),
    A = dev(),
    B = dev(),
    n = (P, u) => ((P[u] || {}).ok || 0) + ((P[u] || {}).ko || 0);
  await A.syncPush();
  B.store.set('reefid-sheet-v', C.SHEET_FLOOR);
  await B.syncPull();
  assert.deepStrictEqual(B.fish()['fish:family:Damselfishes'], A.fish()['fish:family:Damselfishes'], 'the same record on both');
  assert.strictEqual(n(B.fish(), 'fish:family:Damselfishes'), 9);
  // B answers nothing more, A saves again, B pulls: still 9 (the shared baseline is the replay).
  await A.syncPush();
  await B.syncPull();
  assert.strictEqual(n(B.fish(), 'fish:family:Damselfishes'), 9);
});

// A refused save's answers, all logged, recovered by the replay: the shared baseline must be the
// replay's record (its 9 answers), or another device's save of the same replay adds them again (a baseline of 6, 9
// here: 12). A higher saved bar is not kept (no floor).
test('a refused save recovered by the replay: the baseline takes the replay, nothing counted twice', async () => {
  const s = loadCodeGs(withFiles()),
    six = C.replayedOf(
      {
        P: C.replayProgress(
          F.slice(0, 6).map(x => C.logRow(x, 'ana')),
          {gen: FGEN}
        ).ana.P
      },
      {}
    ),
    nine = C.replayedOf(
      {
        P: C.replayProgress(
          F.map(x => C.logRow(x, 'ana')),
          {gen: FGEN}
        ).ana.P
      },
      {}
    ),
    n = P => ((P['fish:family:Damselfishes'] || {}).ok || 0) + ((P['fish:family:Damselfishes'] || {}).ko || 0);
  // The saved copy: the 6 of the baseline (the save of the 3 more was refused; they are logged), today's high bar on it.
  const savedHigh = {...six, 'fish:family:Damselfishes': {...six['fish:family:Damselfishes'], ds: 0.9}};
  seed(s, {'reefid-sync-fish-progress': JSON.stringify(savedHigh)});
  const here = {...nine, 'fish:family:Damselfishes': {...nine['fish:family:Damselfishes'], ds: 0.9}},
    a = app({
      sheet: atv(s),
      ls: {'reefid-sync-fish-progress': JSON.stringify(here), 'reefid-sync-coral-rv': String(C.RV)},
      SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, fbase: savedHigh, lg: 1, lgOk: ['coral'], srv: 0}
    });
  a.store.set('reefid-sheet-v', C.SHEET_FLOOR);
  await a.syncPull();
  assert.strictEqual(a.rvApplied(FS), FRV, 'recovered by the replay');
  assert.strictEqual(n(a.fish()), 9);
  assert.strictEqual(n(a.base()), 9, 'the baseline counts the logged answers (was 6)');
  assert.ok(bar(a.fish(), 'fish:family:Damselfishes') < bar(savedHigh, 'fish:family:Damselfishes'), "the replay's bar: no floor");
  // Another device saves the same replay; this one pulls: 9, not 12.
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {
      'reefid-sync-coral-progress': '{}',
      'reefid-sync-fish-progress': JSON.stringify(a.fish()),
      'reefid-sync-fish-rv': JSON.stringify(FRV)
    },
    summary: {},
    answers: []
  });
  await a.syncPull();
  assert.strictEqual(n(a.fish()), 9);
});

// Another device saves fish answers under no fish rules version (it never adopted it): this one,
// which adopted the fish replay, takes its version back to 0 (mergeSubject) and must ask for the replay again at once,
// as for the corals (syncPull: syncSoon when a rules version went back).
test('a saved copy without the fish rules version: the fish replay asked for again at once', async () => {
  const s = loadCodeGs(withFiles());
  seed(s, {'reefid-sync-fish-progress': JSON.stringify(today)});
  const a = app({
    sheet: atv(s),
    ls: {'reefid-sync-fish-progress': JSON.stringify(today), 'reefid-sync-coral-rv': String(C.RV)},
    SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, fbase: JSON.parse(JSON.stringify(today)), srv: 1}
  });
  await a.syncPush();
  assert.strictEqual(a.rvApplied(FS), FRV);
  // Another device's save of its fish progress under no fish rules version (it never adopted the fish replay), with the
  // corals' version as this one's.
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {
      'reefid-sync-coral-progress': '{}',
      'reefid-sync-coral-rv': JSON.stringify(C.RV),
      'reefid-sync-fish-progress': JSON.stringify(today),
      'reefid-sync-fish-rv': '0'
    },
    summary: {},
    answers: [fa('f9', 9)]
  });
  a.ctx.SYNC.dirty = false;
  await a.syncPull();
  assert.strictEqual(a.rvApplied(FS), 0, 'its version back');
  assert.strictEqual(a.rvApplied(), C.RV, "the corals' unchanged");
  assert.strictEqual(a.ctx.SYNC.dirty, true, 'a save scheduled: it brings the replay again');
});

// Rule D9: a fish player's saved answers from before the fish log (30 saved, 20 logged) are in no log: the adoption
// takes the log's counts, its level's too, with no floor.
test("a device with more answers than the log (played before the fish log): the log's counts and level, no floor (Q330)", async () => {
  const s = loadCodeGs(withFiles()),
    dp = C.domFromCounts({ok: 6, ko: 0, h: '111111'}, 0.5, 4, 0).dp,
    high = {
      'fish:family:Damselfishes': {ok: 6, ko: 0, h: '111111', u: 6, dp, ds: 0.9},
      'fish:family:Wrasses': {
        ok: 2,
        ko: 0,
        h: '11',
        u: 2,
        dp,
        ds: 0.3,
        conf: {'fish:family:Damselfishes': 2},
        off: {'fish:family:Damselfishes': 2}
      },
      '~level': {ok: 30, ko: 0, th: 1, tyk: {f: 10}}
    },
    typed = Array.from({length: 10}, (_, i) => ({...fa('t' + i, i), m: 'quiz|t', a: 'fish:family:Damselfishes', ok: 1, ch: ''})),
    other = Array.from({length: 10}, (_, i) => ({
      ...fa('o' + i, 20 + i),
      g: 'fish:family:Angelfishes',
      a: 'fish:family:Angelfishes',
      ok: 1,
      ch: 'fish:family:Angelfishes fish:family:Butterflyfishes fish:family:Groupers fish:family:Snappers'
    }));
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {'reefid-sync-coral-progress': '{}', 'reefid-sync-fish-progress': JSON.stringify(high)},
    summary: {},
    answers: [...typed, ...other]
  });
  const a = app({
    sheet: atv(s),
    ls: {'reefid-sync-fish-progress': JSON.stringify(high), 'reefid-sync-coral-rv': String(C.RV)},
    SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, fbase: JSON.parse(JSON.stringify(high)), srv: 1}
  });
  await a.syncPush();
  assert.strictEqual(a.rvApplied(FS), FRV);
  const P = a.fish(),
    n = x => ((x && x.ok) || 0) + ((x && x.ko) || 0);
  assert.strictEqual(n(P['~level']), 20, "the level's count: the log's 20 answers (fish rules version 7)");
  assert.strictEqual(n(P['fish:family:Damselfishes']), 10, "the log's 10 typed answers");
  assert.ok(!P['fish:family:Wrasses'], 'a unit the log has no answer on: its saved answers go');
  assert.deepStrictEqual(a.base()['~level'].ok, P['~level'].ok, 'the same in the shared baseline');
});

// This device's unsent typed answer goes on top of the replay in its own progress, never into the
// shared baseline (a merge with another device's copy of the replay would take it away from the denominator).
test("an unsent typed answer at adoption: its typed opportunity in this device's progress only, not the baseline", () => {
  const s = loadCodeGs(withFiles());
  seed(s, {'reefid-sync-fish-progress': JSON.stringify(today)});
  const a = app({sheet: atv(s), SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, fbase: {}, srv: 1}}),
    j = {...s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, answers: [], rvs: {fish: 0}}), v: C.SHEET_FLOOR},
    mine = {...fa('u1', 50), m: 'quiz|t', a: 'fish:family:Damselfishes', ok: 1, ch: ''};
  assert.ok(!((j.replays.fish.rec['~level'] || {}).tyk || {}).f, 'the replay has no typed answer');
  assert.strictEqual(a.replaysAdopt(j, [mine], undefined), true);
  assert.ok(((a.fish()['~level'] || {}).tyk || {}).f >= 1, "in this device's progress");
  assert.ok(!((a.base()['~level'] || {}).tyk || {}).f, 'not in the shared baseline');
});

// Under a fish rules version that reads the variant table (core.js rvVars), this device's queued
// answers wait for the table (app.js UNITS fish vars: null until fish-game.json is in) before the replay is adopted, and
// its version is not marked applied meanwhile; a replay with nothing queued needs no table.
test('queued answers and no variant table yet: the fish replay waits, its version not marked applied', () => {
  assert.ok(C.rvVars('fish', FRV), 'the fish rules version in force reads the table');
  const s = loadCodeGs(withFiles());
  seed(s, {'reefid-sync-fish-progress': JSON.stringify(today)});
  const fresh = () => app({sheet: atv(s), SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, fbase: {}, srv: 1}}),
    j = {...s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, answers: [], rvs: {fish: 0}}), v: C.SHEET_FLOOR},
    mine = {...fa('u1', 50), a: 'fish:family:Damselfishes', ok: 1};
  const a = fresh();
  a.ctx.UNITS.fish.vars = () => null;
  assert.strictEqual(a.replaysAdopt(j, [mine], undefined), false);
  assert.strictEqual(a.rvApplied(FS), 0, 'not marked applied');
  a.ctx.UNITS.fish.vars = () => ({});
  assert.strictEqual(a.replaysAdopt(j, [mine], undefined), true, 'adopted once the table is in');
  assert.strictEqual(a.rvApplied(FS), FRV);
  const b = fresh();
  b.ctx.UNITS.fish.vars = () => null;
  assert.strictEqual(b.replaysAdopt(j, [], undefined), true, 'nothing queued: no table needed');
});

// The sheet's "Replayed Fish" tab may stand empty, without its header: the script (Code.gs sheet_, find_) still stores
// and sends the replay. End to end at the current script (its own VERSION: light saves on), for a player who plays fish
// only, on the fish side, named like an Object property: asked, made, stored, adopted, told once.
test("today's script with an empty Replayed Fish tab: a fish-only player's replay asked, stored, adopted", async () => {
  for (const nm of ['Ana', 'constructor']) {
    const s = loadCodeGs(withFiles());
    // An account from before the refusal of reserved names (tests/gas.js madeBefore).
    madeBefore(s, () =>
      s.post({name: nm, pin: '1234', data: {'reefid-sync-fish-progress': JSON.stringify(today)}, summary: {}, answers: F})
    );
    s.ctx.SpreadsheetApp.getActiveSpreadsheet().insertSheet('Replayed Fish'); // as on the real sheet: empty, no header
    const a = app({
      sheet: s,
      ls: {'reefid-sync-fish-progress': JSON.stringify(today), 'reefid-subject': JSON.stringify('fish')},
      SYNC: {name: nm, pin: '1234', log: [], base: {}, fbase: JSON.parse(JSON.stringify(today)), srv: 1}
    });
    a.ctx.SUBJ = FS; // on the fish side
    a.ctx.P = JSON.parse(JSON.stringify(today));
    await a.syncPush();
    assert.strictEqual(a.store.get('reefid-sheet-v'), SV, "today's script");
    assert.ok(
      a.sent.some(b => (b.light && b.rvs && b.rvs.fish === 0) || (b.light === '1' && b.rv_fish === '0')),
      nm + ': asked with a light load or save'
    );
    const T = s.sheets['Replayed Fish'];
    assert.deepStrictEqual(
      Array.from(T.rows.slice(1), x => [x[0], x[1], x[2]]),
      [[nm, FRV, 9]],
      nm + ': stored'
    );
    assert.strictEqual(a.rvApplied(FS), FRV, nm + ': adopted');
    const P = a.fish();
    assert.deepStrictEqual(
      [P['fish:family:Damselfishes'].ok, P['fish:family:Damselfishes'].ko, P['fish:family:Damselfishes'].rv],
      [6, 3, FRV]
    );
    assert.ok(bar(P, 'fish:family:Damselfishes') < bar(today, 'fish:family:Damselfishes'), nm + ": the replay's bar, no floor (Q330)");
    assert.deepStrictEqual(
      a.cards.map(c => c.slice(0, 3)),
      [['fish', 0, FRV]],
      nm + ': told once, no card due'
    );
    assert.deepStrictEqual(C.rvMsgs(0, FRV, false, 'fish'), []);
    await a.syncPush();
    assert.strictEqual(a.cards.length, 1, nm + ': once');
    assert.strictEqual(JSON.parse(s.get({name: nm, pin: '1234'}).data['reefid-sync-fish-rv']), FRV, nm + ': saved');
  }
});

// The content editor's structure (sheet overlay step 3): the app says the stamp its progress was replayed with (sts) and
// the one of the units it holds (stn), adopts the replay the sheet makes under a new stamp at the same rules version, and
// keeps that stamp with its progress data.
test('a structure Publish: the replay made under the new stamp adopted at the same rules version, the stamp kept', async () => {
  const cur = {
      ...JSON.parse(CJSON),
      fish: {...JSON.parse(CJSON).fish, content: {nodes: {'fish:family:Butterflyfishes': {circle: {v: null, was: 1, t: 1}}}}}
    },
    st = C.structStamp(FS, C.idsOfFile(JSON.parse(FJSON), 'fish.json'), C.idsOfFile(cur, 'curation.json')),
    files = {
      fetch: url =>
        /\/main\/fish\.json$/.test(url)
          ? {getResponseCode: () => 200, getContentText: () => FJSON}
          : /\/main\/curation\.json$/.test(url)
            ? {getResponseCode: () => 200, getContentText: () => JSON.stringify(cur)}
            : withFiles().fetch(url)
    },
    gen = C.treeReplayGen(C.contentApply(FS, C.idsOfFile(JSON.parse(FJSON), 'fish.json'), C.idsOfFile(cur, 'curation.json'))),
    want = C.replayProgress(
      F.map(x => C.logRow(x, 'ana')),
      {gen}
    ).ana.P,
    ls = {
      'reefid-sync-fish-progress': JSON.stringify(today),
      'reefid-sync-coral-rv': String(C.RV),
      'reefid-sync-fish-rv': String(FRV)
    },
    SYNC = () => ({name: 'Ana', pin: '1234', log: [], base: {}, fbase: JSON.parse(JSON.stringify(today)), srv: 1});
  assert.ok(st);
  // The script that replays under it: asked with the empty stamp, the replay adopted, the stamp kept and saved.
  const s = loadCodeGs(files);
  seed(s, {'reefid-sync-fish-progress': JSON.stringify(today), 'reefid-sync-fish-rv': String(FRV)});
  const a = app({sheet: atv(s, C.SHEET_FLOOR), ls, SYNC: SYNC()});
  a.ctx.UNITS.fish.gen = () => gen;
  a.ctx.UNITS.fish.st = () => st;
  await a.syncPush();
  assert.ok(
    a.sent.some(b => b.st_fish === '' && b.sn_fish === st),
    'the load asks with the empty stamp and the one of its units'
  );
  assert.strictEqual(a.store.get('reefid-sync-fish-st', null), st);
  assert.strictEqual(a.rvApplied(FS), FRV);
  const P = a.fish();
  assert.deepStrictEqual(
    [P['fish:family:Damselfishes'].ok, P['fish:family:Damselfishes'].ko],
    [want['fish:family:Damselfishes'].ok, want['fish:family:Damselfishes'].ko]
  );
  assert.ok(!P['fish:family:Butterflyfishes'], 'the unit out of the game is no longer counted as the one wrongly given');
  // No card (rule D6): told as a replay at the same rules version, which has none.
  assert.ok(a.cards.every(c => c[0] === 'fish' && c[1] === FRV && c[2] === FRV));
  assert.deepStrictEqual(C.rvMsgs(FRV, FRV, false, 'fish'), []);
  // Applied: the next sync says it, gets nothing more, and the stamp is saved with the progress (rule D8: the
  // leaderboard's replays read it, Code.gs boardRpl_).
  const n = a.sent.length;
  await a.syncPush();
  assert.ok(a.sent.slice(n).some(b => b.sts && b.sts.fish === st && !b.stn));
  assert.ok(a.sent.slice(n).every(b => !b.sts || b.sts.fish === st));
  assert.strictEqual(a.store.get('reefid-sync-fish-st', null), st);
  assert.strictEqual(
    JSON.parse(s.get({name: 'Ana', pin: '1234', idform: 'fish'}).data['reefid-sync-fish-st']),
    st,
    'saved with the progress'
  );
  // Another device, still on the old structure, saves its copy over it (the butterflyfishes' record
  // in it, which the new structure's replay does not make; its stamp the base's, '', which it holds as a key: stsAsk).
  // This device never merges it into its own: it asks for the replay of the whole log again (its rules version back to
  // 0) and adopts it, the stamp in force kept.
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {
      'reefid-sync-coral-progress': '{}',
      'reefid-sync-fish-progress': JSON.stringify({...today, 'fish:family:Butterflyfishes': {ok: 0, ko: 2, h: '', dp: [1, 2]}}),
      'reefid-sync-fish-rv': String(FRV),
      'reefid-sync-fish-st': '""'
    },
    summary: {},
    answers: []
  });
  await a.syncPush();
  const Q = a.fish();
  assert.ok(!Q['fish:family:Butterflyfishes'], "the other structure's record not merged in");
  assert.deepStrictEqual(
    [Q['fish:family:Damselfishes'].ok, Q['fish:family:Damselfishes'].ko],
    [want['fish:family:Damselfishes'].ok, want['fish:family:Damselfishes'].ko]
  );
  assert.strictEqual(a.rvApplied(FS), FRV);
  assert.strictEqual(a.store.get('reefid-sync-fish-st', null), st);
  assert.ok(
    a.sent.some(b => b.rvs && b.rvs.fish === 0),
    'the replay asked for again'
  );
});

// One-engine step 5, the app's half (docs/decisions/2026-11-20-one-hold-path-app.md): each subject adopts its own opening
// hold from the reply's holds (sync.js holdOf, holdAdopt; Code.gs holdsInto_), at the load and after the save, from the
// script that serves them. Each with this device's queued answers of its own subject only.
const HOLDS_SHEET = C.SHEET_FLOOR; // the script version the app reads
test("each subject's own opening hold from the sheet", async () => {
  // The fish's sum over F as Code.gs hold_ makes it (model.js holdNext: e - ok - INTRO.SLACK an answer, never below 0).
  const want = F.reduce((h, a) => Math.max(0, Math.round((h + a.e - a.ok - 0.1) * 1000) / 1000), 0);
  assert.ok(want > 0, String(want));
  for (const v of [HOLDS_SHEET]) {
    const s = loadCodeGs(withFiles());
    seed(s, {'reefid-sync-fish-progress': JSON.stringify(today)});
    // A coral answer queued here, not on the sheet yet: the corals' hold only.
    const coral = {id: 'c1', t: T(30), g: 'Acropora', a: 'Acropora', ok: 1, m: 'quiz', ph: 'acropora-1', e: 0.7, th: 0};
    const a = app({
      sheet: atv(s, v),
      ls: {'reefid-sync-fish-progress': JSON.stringify(today), 'reefid-sync-coral-rv': String(C.RV)},
      SYNC: {name: 'Ana', pin: '1234', log: [coral], base: {}, fbase: JSON.parse(JSON.stringify(today)), srv: 1}
    });
    await a.syncPush();
    const by = id => a.holds.filter(x => x.s === id);
    assert.ok(by('coral').length, `v${v}: the corals' hold adopted`);
    for (const x of by('coral')) assert.deepStrictEqual([x.h, x.log.every(s => s === 'coral')], [0, true], `v${v} corals`);
    assert.ok(
      by('coral').some(x => x.log.length === 1),
      `v${v}: the corals' queued answer on top at the load`
    );
    assert.ok(by('fish').length >= 2, 'the fish hold adopted at the load and after the save');
    for (const x of by('fish')) assert.deepStrictEqual([x.h, x.log], [want, []], "the fish's own, none of the corals' answers");
    // A subject with no answers gets its sheet's 0 after the save (its copy has no progress: no merge at the load).
    for (const x of by('seaslug')) assert.strictEqual(x.h, 0);
  }
  // A fish reset made here while a save is on its way (Codex review #1349): the save's reply brings the hold from before
  // it, which is not adopted (the device's started over); the corals', not reset, are. As replayAdoptS reads its cut.
  const s = loadCodeGs(withFiles());
  seed(s, {'reefid-sync-fish-progress': JSON.stringify(today)});
  let a = null,
    mark = -1;
  const sheet = atv(s, HOLDS_SHEET),
    during = {
      get: sheet.get,
      post: b => {
        a.ctx.localStorage.setItem(C.subjKey('fish', 'reset'), JSON.stringify(T(40)));
        mark = a.holds.length; // what the save's reply adopts comes after this
        return sheet.post(b);
      }
    };
  a = app({
    sheet: during,
    ls: {'reefid-sync-fish-progress': JSON.stringify(today), 'reefid-sync-coral-rv': String(C.RV)},
    SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, fbase: JSON.parse(JSON.stringify(today)), srv: 1}
  });
  await a.syncPush();
  assert.ok(mark >= 0, 'a save was sent');
  assert.ok(
    a.holds.slice(0, mark).some(x => x.s === 'fish'),
    'the load adopted the fish hold (no reset yet)'
  );
  assert.deepStrictEqual(
    [...new Set(a.holds.slice(mark).map(x => x.s))].sort(),
    ['coral', 'seaslug'],
    "the save's reply: the corals' and the sea slugs' holds, not the fish's (reset meanwhile)"
  );
});
