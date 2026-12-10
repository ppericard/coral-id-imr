require('./slot.js').testGuard();
// The device's side of the full replay (sync.js replayAdopt, signIn, sendAnon; docs/LEARNING.md "Full replay") and the
// learned-based achievements taken back (progress.js achRecheck): the app's own code run in Node on stubs (localStorage,
// the page), against the sync script on an in-memory sheet (tests/gas.js) where it talks to the sheet. Nothing leaves
// this process (rule D1).
const test = require('node:test');
const cut = require('./block.js'); // the block of a browser file a test runs, its markers checked
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const {loadCodeGs, bodyOf} = require('./gas.js');
const {held, STM} = require('./stm.stub.js');

const ROOT = path.join(__dirname, '..'),
  // the corals' data as the app holds it (core.js idsOfFile: each genus its unit in the scheme); DJSON is the file as the sheet reads it
  DATA = C.idsOfFile(require('../data.json'), 'data.json', true),
  DJSON = fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8'),
  CJSON = fs.readFileSync(path.join(ROOT, 'curation.json'), 'utf8');
// data.json from GitHub, as the script reads it (Code.gs gen_), and curation.json, whose look-alike pairs the coral
// replay lays over it (Code.gs subjRpl_; design note v2, step 8).
const withData = () => ({
  fetch: url =>
    /\/main\/data\.json$/.test(url)
      ? {getResponseCode: () => 200, getContentText: () => DJSON}
      : /\/main\/curation\.json$/.test(url)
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
// sync.js as the page runs it, with app.js's globals stubbed (store as app.js has it, loadData as progress.js has it).
// sheet: a loadCodeGs() sheet the requests go to (sheetFetch for a signed-in player, fetch for anonymous answers).
function app({ls = {}, P = {}, SYNC = null, sheet = null} = {}) {
  const prog = fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'),
    // The beta groups as app.js keeps them (GROUPS_KEY, subjGroups, subjOpen), run as the page runs them.
    appjs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'),
    groups = /const GROUPS_KEY = [\s\S]*?\nconst subjOpen = .*\n/.exec(appjs)[0],
    loadData = /const loadData = [\s\S]*?;\n/.exec(prog)[0],
    progData = /const progData = [\s\S]*?\n};\n/.exec(prog)[0],
    sent = [],
    got = [];
  const answer = (u, o) => {
    const url = new URL(String(u)),
      body = o && o.body ? bodyOf(o.body) : null; // a light save unwrapped
    sent.push(body || Object.fromEntries(url.searchParams));
    const j = sheet ? (body ? sheet.post(body) : sheet.get(Object.fromEntries(url.searchParams))) : {ok: false};
    got.push(j);
    // A reply that never came (the sheet's stub answers an Error: it may have applied the request all the same).
    if (j instanceof Error) return Promise.reject(j);
    return Promise.resolve({json: () => JSON.parse(JSON.stringify(j))});
  };
  const ctx = {
    ...C,
    console,
    crypto: require('crypto').webcrypto,
    localStorage: storage(ls),
    sessionStorage: storage(),
    location: {hash: '', reload: () => ctx.reloads++},
    hashNow: () => '', // app.js: the page key on screen (Home)
    reloads: 0,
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
    ...require('./subj.stub.js')(), // the corals as the current subject
    SYNC_URL: 'https://script.google.com/macros/s/test/exec',
    LOCAL: false,
    SYNC,
    DATA,
    P,
    PMEM: undefined,
    PCONF: {},
    PFMT: {}, // the per-format offsets (model.js): none from this test's sheet
    ACHK: 'reefid-sync-ach',
    sheetFetch: answer,
    fetch: answer,
    mxRecalc: f => f(),
    answersSoFar: () => 0,
    achMerge: () => {},
    route: () => {},
    // What a sync (syncOnce, mergeSaved) touches besides the progress.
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
    // The first-launch question (model.js startMerge; its record goes to the replay as starts, app.js BASICS_KEY).
    startMerge: () => {},
    BASICS_KEY: 'reefid-basics',
    Q: {},
    saveQ: () => {},
    showBon: () => {},
    prog: () => {}
  };
  // the served models, held as a device that read ?stm=1 holds them (tests/stm.stub.js); a test overrides them
  Object.assign(ctx, held(ctx));
  vm.createContext(ctx);
  vm.runInContext(
    `const store = {get(k, d) { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }, set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }, drop(k) { localStorage.removeItem(k); }, raw(k, t) { localStorage.setItem(k, t); }};
     const save = () => store.set('reefid-sync-coral-progress', P);\n` +
      loadData +
      progData +
      groups +
      fs.readFileSync(path.join(ROOT, 'sync.js'), 'utf8') +
      '\nbindSync = () => {};\nthis.A = {replayAdopt, rvApplied, syncGet, syncPush, syncPull, signIn, sendAnon, store, RVK, subjOpen};\nverSeen = true;', // a visit that has heard the script: no version probe before a load (sync.js loadProbe)
    ctx
  );
  const A = ctx.A;
  A.ctx = ctx;
  A.sent = sent;
  A.got = got; // the replies, in the order of sent
  A.count = g => ((ctx.P[g] || {}).ok || 0) + ((ctx.P[g] || {}).ko || 0);
  return A;
}
const copy = o => JSON.parse(JSON.stringify(o));
const T = i => new Date(Date.UTC(2026, 10, 3, 6, 0, i)).toISOString();
const qa = (id, i) => ({
  id,
  t: T(i),
  g: 'coral:genus:Acropora',
  a: i % 4 === 3 ? 'coral:genus:Montipora' : 'coral:genus:Acropora',
  ok: i % 4 === 3 ? 0 : 1,
  m: 'quiz',
  ph: 'acropora-wide-' + (i % 5),
  ch: 'Acropora Montipora Porites Pocillopora',
  e: 0.8,
  th: 1,
  nw: 1
});
const settle = () => new Promise(r => setImmediate(r)).then(() => new Promise(r => setImmediate(r)));

test("signing in to an existing account takes the account's rules version, 0 when its data has none (Codex review #399)", async () => {
  // A device that adopted its anonymous replay (rv = RV), then signs in to an account never replayed.
  const a = app({ls: {'reefid-sync-coral-rv': String(C.RV)}});
  assert.strictEqual(a.rvApplied(), C.RV);
  a.signIn('Ana', '1234', {found: true, data: {'reefid-sync-coral-progress': '{}', 'reefid-sync-coral-quiz': '{}'}});
  assert.strictEqual(a.rvApplied(), 0, 'the anonymous marker would stop the account from ever getting its replay');
  await a.syncGet().catch(() => {}); // (the load is sent a tick later, after the version probe's check)
  assert.strictEqual(a.sent[0].rv, '0', 'the next load asks for the replay');
  // An account replayed on another device brings its own version.
  const b = app({ls: {'reefid-sync-coral-rv': '0'}});
  b.signIn('Ana', '1234', {found: true, data: {'reefid-sync-coral-progress': '{}', 'reefid-sync-coral-rv': String(C.RV)}});
  assert.strictEqual(b.rvApplied(), C.RV);
  // A new account keeps this device's (its progress is the one adopted here, and goes to the new name as it is).
  const c = app({ls: {'reefid-sync-coral-rv': String(C.RV)}});
  c.signIn('Ana', '1234', {found: false});
  assert.strictEqual(c.rvApplied(), C.RV);
});

test('a load after a lost reply: the replay covers every queued answer the sheet already logged (Codex review #399)', async () => {
  // 601 answers sent and logged, the reply lost: all still queued here, with one new answer.
  const s = loadCodeGs(withData()),
    L = Array.from({length: 601}, (_, i) => qa('r' + i, i)),
    fresh = qa('r601', 601);
  assert.ok(s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: L}).log);
  const SYNC = {name: 'Ana', pin: '1234', log: [...L, fresh]},
    a = app({sheet: s, SYNC});
  const j = await a.syncGet();
  assert.strictEqual(a.sent[0].pt, String(Date.parse(L[0].t)), 'the load says when the queue starts');
  assert.ok(j.replay && j.replay.n === 601 && j.replay.ids.length === 601, JSON.stringify(j).slice(0, 200));
  assert.strictEqual(a.replayAdopt(j.replay, a.ctx.SYNC.log, j.v), true);
  assert.strictEqual(a.count('coral:genus:Acropora'), 602, 'each answer once: the replay of 601, the new one on top (was 703)');
});

test("an anonymous device's replay starts at its progress reset, and its send says where its queue starts (Codex review #399)", async () => {
  const s = loadCodeGs(withData()),
    id = 'abcdefghij',
    before = Array.from({length: 5}, (_, i) => qa('b' + i, i)),
    after = [qa('c1', 20), qa('c2', 21)];
  // Answers sent before a progress reset, then the reset, then two answers queued here.
  assert.ok(s.post({anon: id, anonAnswers: before}).log);
  const a = app({
    sheet: s,
    ls: {'reefid-anon-id': JSON.stringify(id), 'reefid-anonq': JSON.stringify(after), 'reefid-sync-coral-reset': JSON.stringify(T(10))}
  });
  a.sendAnon();
  await settle();
  assert.deepStrictEqual([a.sent[0].reset, a.sent[0].pt], [T(10), Date.parse(T(20))]);
  assert.strictEqual(a.rvApplied(), C.RV, 'the replay was adopted');
  assert.strictEqual(a.count('coral:genus:Acropora'), 2, 'only the answers since the reset (was 7)');
});

// A progress reset on the device, as app.js's Reset progress button makes it.
const resetHere = (a, t) => {
  a.ctx.P = {};
  a.store.set('reefid-sync-coral-reset', t);
  a.store.set('reefid-sync-coral-progress', {});
};
test('a progress reset while a send is on its way: its replay, from the old cutoff, is not adopted (Codex review #399)', async () => {
  // Anonymous: five answers logged, two more queued here; the player resets while the send carrying them is out.
  const s = loadCodeGs(withData()),
    id = 'abcdefghij',
    before = Array.from({length: 5}, (_, i) => qa('b' + i, i));
  assert.ok(s.post({anon: id, anonAnswers: before}).log);
  let during = null;
  const sheet = {get: q => s.get(q), post: b => (r => (during && during(), (during = null), r))(s.post(b))},
    a = app({sheet, ls: {'reefid-anon-id': JSON.stringify(id), 'reefid-anonq': JSON.stringify([qa('c1', 20), qa('c2', 21)])}});
  during = () => resetHere(a, T(30));
  a.sendAnon();
  await settle();
  assert.ok(a.sent[0].rv === 0 && !a.sent[0].reset, 'sent before the reset');
  assert.deepStrictEqual([a.count('coral:genus:Acropora'), a.rvApplied()], [0, 0], 'the discarded progress stays out (was 7 and applied)');
  // The next send carries the new reset: its replay starts there and is adopted.
  a.store.set('reefid-anonq', [qa('d1', 40)]);
  a.sendAnon();
  await settle();
  assert.deepStrictEqual([a.sent[1].reset, a.count('coral:genus:Acropora'), a.rvApplied()], [T(30), 1, C.RV]);

  // Signed in: the load's replay failed (the sheet's lock was busy), the save's reply brings it, the reset came between.
  const t = loadCodeGs(withData());
  t.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: before});
  let strip = true;
  const sh = {
      get: q => (r => (strip && delete r.replay, r))(t.get(q)),
      post: b => (r => (during && during(), (during = null), r))(t.post(b))
    },
    d = app({sheet: sh, SYNC: {name: 'Ana', pin: '1234', dirty: true, log: [qa('c1', 20), qa('c2', 21)]}});
  during = () => resetHere(d, T(30));
  await d.syncPush();
  assert.ok(d.sent[1].answers.length === 2 && d.sent[1].rv === 0, 'the save went out before the reset');
  assert.deepStrictEqual([d.count('coral:genus:Acropora'), d.rvApplied()], [0, 0], 'the discarded progress stays out (was 7 and applied)');
  strip = false;
  await d.syncPush();
  assert.deepStrictEqual([d.count('coral:genus:Acropora'), d.rvApplied()], [0, C.RV], 'the next save, with the reset, gets its replay');
});

test('two devices adopt the replay of a log ahead of the saved copy: no answer counted twice (Codex review #399)', async () => {
  // Two answers logged, the progress write lost: the saved copy is empty.
  const s = loadCodeGs(withData());
  s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: [qa('a0', 0), qa('a1', 1)]});
  const dev = () => app({sheet: s, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}}),
    A = dev(),
    B = dev();
  await A.syncPull();
  await B.syncPull();
  assert.deepStrictEqual(
    [A.count('coral:genus:Acropora'), B.count('coral:genus:Acropora'), A.rvApplied(), B.rvApplied()],
    [2, 2, C.RV, C.RV]
  );
  // A saves its adoption first; its own load before the save still finds the empty copy of the older rules.
  await A.syncPush();
  assert.strictEqual(A.count('coral:genus:Acropora'), 2, 'the older saved copy does not undo the replay');
  assert.strictEqual(
    JSON.parse(C.keysIn(s.get({name: 'Ana', pin: '1234', idform: 'coral'}).data)['reefid-sync-coral-progress'])['coral:genus:Acropora'].ok,
    2
  );
  // B loads A's save: the same two answers, not four.
  await B.syncPull();
  assert.strictEqual(B.count('coral:genus:Acropora'), 2, 'was 4');
  // B answers once more, saves; A loads it: three.
  B.ctx.SYNC.log = [qa('a2', 2)];
  B.ctx.P['coral:genus:Acropora'].ok++;
  await B.syncPush();
  await A.syncPull();
  assert.deepStrictEqual([B.count('coral:genus:Acropora'), A.count('coral:genus:Acropora')], [3, 3]);
});

test('answers saved by a device still on the previous app version, after this one adopted the replay, are kept (Codex review #399)', async () => {
  const s = loadCodeGs(withData());
  s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: [qa('a0', 0), qa('a1', 1)]});
  const A = app({sheet: s, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}});
  await A.syncPull();
  await A.syncPush();
  assert.deepStrictEqual([A.count('coral:genus:Acropora'), A.rvApplied()], [2, C.RV]);
  // A device on the app before the replay: it loads A's copy, answers once, saves its merge (no rules version in its
  // data: it does not know the key; no rv in its request).
  // An app from before the rename to IMR Reef ID saves only the old key names (its own storage), and the renamed app's
  // saves carry a copy under them (core.js withLegacy) that such an app reads.
  // rename-app: keep-begin
  const saved = s.get({name: 'Ana', pin: '1234'}).data,
    Q = JSON.parse(saved['imr-coral-progress']);
  // (that older app asked for no subject in the scheme: the sheet answered it in the names, and it saves them so)
  Q.Acropora.ok++;
  Q.Acropora.h += '1';
  const old = Object.fromEntries(Object.entries(saved).filter(([k]) => k.startsWith('imr-coral-')));
  old['imr-coral-progress'] = JSON.stringify(Q);
  delete old['imr-coral-rv'];
  // rename-app: keep-end
  assert.ok(s.post({name: 'Ana', pin: '1234', data: old, summary: {}, answers: [qa('a2', 2)], av: '180'}).ok);
  // A loads it: its copy under older rules is not merged, but A asks for the replay again (rules version back to the
  // copy's, a save due), and the save brings it: three answers, and the sheet's copy keeps them.
  await A.syncPull();
  assert.deepStrictEqual([A.rvApplied(), A.ctx.SYNC.dirty], [0, true]);
  await A.syncPush();
  assert.strictEqual(A.count('coral:genus:Acropora'), 3, "was 2: the older client's answer was dropped, then overwritten");
  assert.strictEqual(A.rvApplied(), C.RV);
  const back = JSON.parse(s.get({name: 'Ana', pin: '1234', idform: 'coral'}).data['reefid-sync-coral-progress'])['coral:genus:Acropora'];
  assert.strictEqual(back.ok + back.ko, 3);
});

test('after a recovery from an older client, the saved copy reaches the rules version and the replays stop (Codex review #399)', async () => {
  const s = loadCodeGs(withData());
  s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: [qa('a0', 0), qa('a1', 1)]});
  const A = app({sheet: s, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}});
  await A.syncPull();
  await A.syncPush();
  // A device on the app before the replay saves one more answer, with no rules version in its data.
  // An app from before the rename to IMR Reef ID saves only the old key names (its own storage), and the renamed app's
  // saves carry a copy under them (core.js withLegacy) that such an app reads.
  // rename-app: keep-begin
  const saved = s.get({name: 'Ana', pin: '1234'}).data,
    Q = JSON.parse(saved['imr-coral-progress']);
  Q.Acropora.ok++; // (an older app: the names)
  Q.Acropora.h += '1';
  const old = Object.fromEntries(Object.entries(saved).filter(([k]) => k.startsWith('imr-coral-')));
  old['imr-coral-progress'] = JSON.stringify(Q);
  delete old['imr-coral-rv'];
  // rename-app: keep-end
  assert.ok(s.post({name: 'Ana', pin: '1234', data: old, summary: {}, answers: [qa('a2', 2)], av: '180'}).ok);
  // A recovers it (the replay again), then syncs four more times with nothing new: one save brings its rules version to
  // the saved copy, and no later reply carries a replay (was: the saved copy back to 0 and a full replay at every sync).
  await A.syncPush();
  assert.deepStrictEqual([A.count('coral:genus:Acropora'), A.rvApplied()], [3, C.RV]);
  const from = A.got.length;
  for (let i = 0; i < 4; i++) {
    A.ctx.SYNC.dirty = true;
    await A.syncPush();
  }
  const savedRv = () => JSON.parse(s.get({name: 'Ana', pin: '1234'}).data['reefid-sync-coral-rv'] || '0');
  assert.strictEqual(savedRv(), C.RV, 'the saved copy stayed at rules version 0');
  // Each sync a load then a save, or the save alone (the lighter saves, sync.js skipPull).
  assert.ok(A.got.length - from >= 4, 'four syncs');
  assert.deepStrictEqual(
    A.got.slice(from).filter(j => j.replay),
    [],
    'a replay sent again at every sync'
  );
  assert.deepStrictEqual([A.count('coral:genus:Acropora'), A.rvApplied()], [3, C.RV]);
  const back = JSON.parse(s.get({name: 'Ana', pin: '1234', idform: 'coral'}).data['reefid-sync-coral-progress'])['coral:genus:Acropora'];
  assert.strictEqual(back.ok + back.ko, 3);
});

test('a saved copy of the same rules version but behind the log does not undo the replay adopted here (Codex review #399)', async () => {
  // Two answers adopted and saved (rules version 1) by A; a third logged by a save refused as stale: in the log, not in
  // the saved copy.
  const s = loadCodeGs(withData());
  s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: [qa('a0', 0), qa('a1', 1)]});
  const A = app({sheet: s, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}});
  await A.syncPull();
  await A.syncPush();
  const r = s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, at: -1, answers: [qa('a2', 2)]});
  assert.strictEqual(r.error, 'stale');
  // B, never replayed, loads: the replay of the three answers is adopted. Its save must keep them.
  const B = app({sheet: s, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}});
  await B.syncPull();
  assert.deepStrictEqual([B.count('coral:genus:Acropora'), B.rvApplied()], [3, C.RV]);
  B.ctx.SYNC.dirty = true;
  await B.syncPush();
  await B.syncPush();
  assert.strictEqual(B.count('coral:genus:Acropora'), 3, 'was 2: the copy behind the log took the third answer away');
  const back = JSON.parse(s.get({name: 'Ana', pin: '1234', idform: 'coral'}).data['reefid-sync-coral-progress'])['coral:genus:Acropora'];
  assert.strictEqual(back.ok + back.ko, 3);
});

test('the recalculation card compares the progress before the sync, even when the pull brings the recalculated copy (Codex review #399)', async () => {
  // A adopts and saves the replay of 4 answers; B still holds a progress from the former model (95% on Acropora).
  const s = loadCodeGs(withData());
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {'reefid-sync-coral-progress': '{}'},
    summary: {},
    answers: [0, 1, 2, 3].map(i => qa('a' + i, i))
  });
  const A = app({sheet: s, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}});
  await A.syncPull();
  await A.syncPush();
  const old = {'coral:genus:Acropora': {ok: 3, ko: 1, h: '1101', pg: 0.95}},
    B = app({sheet: s, P: copy(old), SYNC: {name: 'Ana', pin: '1234', log: [], base: copy(old)}}),
    seen = [];
  B.ctx.slateGenera = B.ctx.scaleUnits = () => ['coral:genus:Acropora'];
  B.ctx.rvNoticeAdd = (from, to, pct) => seen.push([...pct]); // a plain array of this realm
  const before = C.pctOf(old, ['coral:genus:Acropora']);
  await B.syncPull();
  assert.strictEqual(B.rvApplied(), C.RV);
  const after = C.pctOf(B.ctx.P, ['coral:genus:Acropora']);
  assert.notStrictEqual(before, after);
  assert.deepStrictEqual(seen, [[before, after]], 'was [after, after]: no card');
});

test('an anonymous send whose reply comes after signing in to an account: its replay is not adopted (Codex review #399)', async () => {
  const s = loadCodeGs(withData()),
    id = 'abcdefghij',
    acct = {
      'reefid-sync-coral-progress': JSON.stringify({'coral:genus:Acropora': {ok: 15, ko: 5, h: '1111111111', pg: 0.5}}),
      'reefid-sync-coral-quiz': '{}'
    };
  let during = null;
  const sheet = {get: q => s.get(q), post: b => (r => (during && during(), (during = null), r))(s.post(b))},
    a = app({sheet, ls: {'reefid-anon-id': JSON.stringify(id), 'reefid-anonq': JSON.stringify([qa('c1', 20)])}});
  // The player signs in to an existing account while the anonymous send is on its way (signIn then reloads the page).
  during = () => a.signIn('Ana', '1234', {found: true, data: acct});
  a.sendAnon();
  await settle();
  const P = a.store.get('reefid-sync-coral-progress', {});
  assert.strictEqual(
    P['coral:genus:Acropora'].ok + P['coral:genus:Acropora'].ko,
    20,
    "the account's progress stays (was 1: the anonymous replay)"
  );
  assert.strictEqual(a.rvApplied(), 0, "the account's rules version stays (its replay must still come)");
  assert.strictEqual(a.store.get('reefid-anonq', null), null, 'no anonymous queue made again');
});

// What every device must end with: the player's answers in the sheet's Answers tab (since their last reset), each once.
const rowsOf = (s, since = '') => s.sheets.Answers.rows.slice(1).filter(r => r[0] === 'Ana' && new Date(r[1]).toISOString() > since).length;
const total = P => Object.keys(P || {}).reduce((t, g) => (g === C.LEVEL ? t : t + (P[g].ok || 0) + (P[g].ko || 0)), 0);
const savedTotal = s => total(JSON.parse(s.get({name: 'Ana', pin: '1234'}).data['reefid-sync-coral-progress'] || '{}'));

test('the merge baseline after an adoption is the shared history: an unsent answer stays on top (Codex review #399)', async () => {
  // Two answers logged and saved under the older rules; A played them and has a third, not sent yet.
  const s = loadCodeGs(withData());
  const old = {'coral:genus:Acropora': {ok: 2, ko: 0, h: '11', pg: 0.3}};
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {'reefid-sync-coral-progress': JSON.stringify(old)},
    summary: {},
    answers: [qa('a0', 0), qa('a1', 1)]
  });
  let busy = 1;
  const flaky = {get: q => s.get(q), post: b => (b.name && busy-- > 0 ? {ok: false, error: 'busy'} : s.post(b))},
    A = app({
      sheet: flaky,
      SYNC: {name: 'Ana', pin: '1234', log: [qa('a2', 2)], base: old},
      P: {'coral:genus:Acropora': {ok: 3, ko: 0, h: '111', pg: 0.4}}
    }),
    B = app({sheet: s, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}});
  // A adopts the replay at its load, its save is refused: its answer stays unsent, on top of the replay.
  await A.syncPush();
  assert.deepStrictEqual([A.count('coral:genus:Acropora'), A.ctx.SYNC.log.length], [3, 1]);
  assert.strictEqual(
    A.ctx.SYNC.base['coral:genus:Acropora'].ok + A.ctx.SYNC.base['coral:genus:Acropora'].ko,
    2,
    'the baseline is the replay alone (was 3)'
  );
  // B adopts the replay of the two and saves it; then A syncs, and B again.
  await B.syncPull();
  await B.syncPush();
  await A.syncPush();
  await B.syncPull();
  await B.syncPush();
  assert.strictEqual(rowsOf(s), 3);
  assert.deepStrictEqual(
    [A.count('coral:genus:Acropora'), B.count('coral:genus:Acropora'), savedTotal(s)],
    [3, 3, 3],
    'was 2: the third answer lost'
  );
});

test('an unsent answer is left out of the replay baseline: another device saving the replay of the two keeps it (Codex review #399)', async () => {
  // Two answers logged (the saved copy, of the older rules, has them), a third on the same genus played here and not
  // sent yet. This device adopts the replay at a load: 3 here, the baseline the 2 of the log (not 3 and 3).
  const s = loadCodeGs(withData()),
    old = {'coral:genus:Acropora': {ok: 2, ko: 0, h: '11', pg: 0.3}};
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {'reefid-sync-coral-progress': JSON.stringify(old)},
    summary: {},
    answers: [qa('a0', 0), qa('a1', 1)]
  });
  const A = app({
    sheet: s,
    SYNC: {name: 'Ana', pin: '1234', log: [qa('a2', 2)], base: copy(old)},
    P: {'coral:genus:Acropora': {ok: 3, ko: 0, h: '111', pg: 0.4}}
  });
  const j = await A.syncGet();
  assert.ok(A.replayAdopt(j.replay, A.ctx.SYNC.log, j.v));
  const base = A.ctx.SYNC.base['coral:genus:Acropora'];
  assert.deepStrictEqual([A.count('coral:genus:Acropora'), base.ok + base.ko], [3, 2], 'the unsent answer went into the baseline');
  // Another device adopts the replay of the two and saves it; then this one syncs: three here, three in the sheet's copy.
  const B = app({sheet: s, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}});
  await B.syncPull();
  await B.syncPush();
  assert.strictEqual(savedTotal(s), 2);
  await A.syncPush();
  assert.deepStrictEqual(
    [rowsOf(s), A.count('coral:genus:Acropora'), A.ctx.SYNC.log.length, savedTotal(s)],
    [3, 3, 0, 3],
    'was 2: merged down'
  );
  await B.syncPull();
  assert.strictEqual(B.count('coral:genus:Acropora'), 3);
});

test('misses logged after the exam take the learned mark away as the game would, a mere recalculation keeps it (Codex review #399)', async () => {
  // A record learned at answer 30 (30 right answers on new photos: the replayed bar about 0.9; the exam passed then),
  // saved; then answers logged by a save refused as stale (in the log, never in the saved copy). The device adopts the
  // replay.
  const right = Array.from({length: 30}, (_, i) => ({...qa('r' + i, i), a: 'coral:genus:Acropora', ok: 1, ph: 'acropora-wide-' + i})),
    exam = Date.parse(T(30)),
    miss = (i, n) =>
      Array.from({length: n}, (_, j) => ({...qa('m' + i + j, i + j), a: 'coral:genus:Montipora', ok: 0, ph: 'acropora-close-' + (i + j)}));
  const run = async later => {
    const s = loadCodeGs(withData()),
      rec = {'coral:genus:Acropora': {ok: 30, ko: 0, h: '1111111111', pg: 0.9, mx: exam}};
    s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': JSON.stringify(rec)}, summary: {}, answers: right});
    if (later.length) assert.strictEqual(s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, at: -1, answers: later}).error, 'stale');
    const A = app({sheet: s, P: copy(rec), SYNC: {name: 'Ana', pin: '1234', log: [], base: copy(rec)}}),
      why = [];
    A.ctx.mxRecalc = (fn, w) => {
      fn();
      if (!A.ctx.P['coral:genus:Acropora'].mx) why.push(w('coral:genus:Acropora'));
    };
    await A.syncPull();
    assert.strictEqual(A.rvApplied(), C.RV);
    // The replay's own verdict: the last miss that left the bar under the keep rule (lm), after the exam or not.
    const lm = (s.get({name: 'Ana', pin: '1234', idform: 'coral', rv: '0'}).replay.rec['coral:genus:Acropora'] || {}).lm;
    return [A.ctx.P['coral:genus:Acropora'].mx, why, lm > exam];
  };
  const lost = async later => (await run(later)).slice(0, 2);
  // Lost as in the game (quiz.js answer, mxKept), with the rules card: 10 misses after the exam (was: pg 0.19 and still
  // learned, its exam never coming back), and already a few in a row (the domain-score bar under core.js DOM.KEEP: a
  // miss on these photos takes it 2-3 points, from about 0.86).
  assert.deepStrictEqual(await lost(miss(40, 10)), [undefined, ['rules']], '10 misses after the exam');
  assert.deepStrictEqual(await lost(miss(40, 4)), [undefined, ['rules']], '4 misses after the exam');
  // Kept: no answer after the exam (a recalculation alone) and misses before the exam (the bar was won back before it).
  assert.deepStrictEqual(await lost([]), [exam, []], 'no answer after the exam');
  assert.deepStrictEqual(await lost(miss(10, 2)), [exam, []], 'two misses before the exam');
  // One miss after it: as the replay's keep rule says (core.js keepsMark: the bar at DOM.KEEP or above after the miss),
  // the device adopts exactly that verdict (kept, or lost with the rules card).
  const [mx1, why1, lm1] = await run(miss(40, 1));
  assert.deepStrictEqual([mx1, why1], lm1 ? [undefined, ['rules']] : [exam, []], 'one miss after the exam: the replay decides');
});

// A device's learned marks lost in a sync, with the reason mxRecalc gave (the card this device shows).
const watchMarks = A => {
  const lost = [];
  A.ctx.mxRecalc = (fn, w) => {
    const m0 = Object.keys(A.ctx.P).filter(g => A.ctx.P[g] && A.ctx.P[g].mx);
    fn();
    m0.filter(g => !(A.ctx.P[g] || {}).mx).forEach(g => lost.push([g, typeof w === 'function' ? w(g) : w || 'bkt']));
  };
  return lost;
};
const rights = n => Array.from({length: n}, (_, i) => ({...qa('r' + i, i), a: 'coral:genus:Acropora', ok: 1, ph: 'acropora-wide-' + i}));
const misses = (i, n) =>
  Array.from({length: n}, (_, j) => ({...qa('m' + i + j, i + j), a: 'coral:genus:Montipora', ok: 0, ph: 'acropora-close-' + (i + j)}));

test("a learned mark that another device's saved replay revoked is announced on this device too (Codex review #399)", async () => {
  // Learned at answer 30; 10 misses after it logged by a refused save. B adopts the replay (the mark goes, its card)
  // and saves it; A, still on the older rules with the mark, loads that copy.
  const s = loadCodeGs(withData()),
    rec = {'coral:genus:Acropora': {ok: 30, ko: 0, h: '1111111111', pg: 0.9, mx: Date.parse(T(30))}};
  s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': JSON.stringify(rec)}, summary: {}, answers: rights(30)});
  s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, at: -1, answers: misses(40, 10)});
  const dev = () => app({sheet: s, P: copy(rec), SYNC: {name: 'Ana', pin: '1234', log: [], base: copy(rec)}}),
    B = dev(),
    A = dev(),
    lb = watchMarks(B),
    la = watchMarks(A);
  await B.syncPull();
  B.ctx.SYNC.dirty = true;
  await B.syncPush();
  assert.deepStrictEqual(lb, [['coral:genus:Acropora', 'rules']]);
  assert.strictEqual(JSON.parse(s.get({name: 'Ana', pin: '1234'}).data['reefid-sync-coral-rv']), C.RV);
  await A.syncPull();
  assert.strictEqual(A.ctx.P['coral:genus:Acropora'].mx, undefined);
  assert.deepStrictEqual(la, [['coral:genus:Acropora', 'rules']], 'the merge took the mark before mxRecalc saw it: no card here');
});

test('an exam in course ends at a miss logged after it began, as the game ends it (Codex review #399)', async () => {
  // 30 right answers, then an exam begun at answer 25 with 4 questions passed (saved); misses logged by a refused save.
  const run = async (later, ex) => {
    const s = loadCodeGs(withData()),
      rec = {'coral:genus:Acropora': {ok: 30, ko: 0, h: '1111111111', pg: 0.9, at: Date.parse(T(29)), ex}};
    s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': JSON.stringify(rec)}, summary: {}, answers: rights(30)});
    if (later.length) s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, at: -1, answers: later});
    const A = app({sheet: s, P: copy(rec), SYNC: {name: 'Ana', pin: '1234', log: [], base: copy(rec)}});
    await A.syncPull();
    assert.strictEqual(A.rvApplied(), C.RV);
    return (A.ctx.P['coral:genus:Acropora'].ex || {}).k;
  };
  const ex = {k: 4, v: ['wide'], at: 28, ts: Date.parse(T(25))},
    old = {k: 4, v: ['wide'], at: 28}; // saved before the exam had its start time: the genus's last answer instead
  assert.strictEqual(await run(misses(40, 1), ex), undefined, 'a miss after the exam began: was still 4 of 5');
  assert.strictEqual(await run(misses(40, 1), old), undefined, 'the same, an exam saved without its start');
  assert.strictEqual(await run([], ex), 4, 'no miss: kept');
  assert.strictEqual(await run(misses(10, 1), ex), 4, 'a miss before the exam began: kept');
});

test('answers queued here older than answers another device logged: no replay adopted until they are in the log (Codex review #399)', async () => {
  // 10 misses logged by another device at answers 100-109; this device, offline, played 20 right answers before them.
  const s = loadCodeGs(withData()),
    later = misses(100, 10);
  s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: later});
  const mine = rights(20),
    P = {'coral:genus:Acropora': {ok: 20, ko: 0, h: '1111111111', pg: 0.9}},
    A = app({sheet: s, P: copy(P), SYNC: {name: 'Ana', pin: '1234', log: mine, base: {}}});
  await A.syncPush();
  await A.syncPull();
  // The chronological replay of the 30: the 20 right answers, then the 10 misses.
  const a = A.ctx.P['coral:genus:Acropora'];
  assert.deepStrictEqual([A.ctx.SYNC.log.length, A.rvApplied(), a.ok, a.ko], [0, C.RV, 20, 10]);
  assert.strictEqual(a.h, '0000000000', 'the misses are the latest results (was ten right answers on top)');
  assert.ok(C.scoreOf(a) < 0.5, `bar ${C.scoreOf(a)} (was 0.96)`);
  assert.strictEqual(
    JSON.parse(s.get({name: 'Ana', pin: '1234', idform: 'coral'}).data['reefid-sync-coral-progress'])['coral:genus:Acropora'].h,
    '0000000000'
  );
});

test("anonymous answers older than the account's own join it at sign-in: the combined replay, in time order (Codex review #399)", async () => {
  for (const sent of [false, true]) {
    // The account: 10 misses, played on another device, replayed and saved under the current rules.
    const s = loadCodeGs(withData()),
      B = app({sheet: s, SYNC: {name: 'Ana', pin: '1234', log: misses(100, 10), base: {}, dirty: true}});
    await B.syncPush();
    await B.syncPush();
    assert.strictEqual(JSON.parse(s.get({name: 'Ana', pin: '1234'}).data['reefid-sync-coral-rv']), C.RV);
    // This device: 20 right answers played earlier without an account (still queued, or already sent anonymously).
    const id = 'abcdefghij',
      mine = rights(20),
      P20 = {'coral:genus:Acropora': {ok: 20, ko: 0, h: '1111111111', pg: 0.9}};
    if (sent) assert.ok(s.post({anon: id, anonAnswers: mine}).log);
    const A = app({
      sheet: s,
      P: copy(P20),
      ls: {
        'reefid-log0': JSON.stringify(mine),
        'reefid-anon-id': JSON.stringify(id),
        'reefid-anon-base': '{}',
        'reefid-sync-coral-progress': JSON.stringify(P20)
      }
    });
    A.signIn('Ana', '1234', s.get({name: 'Ana', pin: '1234'}));
    A.ctx.P = A.store.get('reefid-sync-coral-progress', {}); // what the page reloads with
    assert.strictEqual(A.rvApplied(), 0, `${sent ? 'sent' : 'queued'}: the account's version is not this progress's`);
    await A.syncPush();
    await A.syncPull();
    // Replayed in time order: the 20 right answers, then the 10 misses (was pg 0.93 and ten right answers last).
    const a = A.ctx.P['coral:genus:Acropora'],
      back = JSON.parse(s.get({name: 'Ana', pin: '1234', idform: 'coral'}).data['reefid-sync-coral-progress'])['coral:genus:Acropora'];
    assert.deepStrictEqual([A.rvApplied(), a.ok, a.ko, a.h], [C.RV, 20, 10, '0000000000'], sent ? 'sent' : 'queued');
    assert.ok(C.scoreOf(a) < 0.5, `${sent ? 'sent' : 'queued'}: bar ${C.scoreOf(a)}`);
    assert.deepStrictEqual([back.ok + back.ko, back.h], [30, '0000000000']);
  }
});

test("an answer logged by a refused save, then saved in another device's replay, is counted once (Codex review #399)", async () => {
  // A plays and saves two answers (rules version applied), then a third whose save is refused (logged, not saved).
  const s = loadCodeGs(withData());
  let refuse = false;
  // Refused: the sheet logs the answers, then the progress write fails (a light save's stale logs nothing).
  const refused = b => ({...s.post({name: b.name, pin: b.pin, summary: {}, answers: b.answers, at: -1}), error: 'save'}),
    sheetA = {get: q => s.get(q), post: b => (refuse && b.name ? refused(b) : s.post(b))},
    A = app({sheet: sheetA, SYNC: {name: 'Ana', pin: '1234', log: [qa('a0', 0), qa('a1', 1)], base: {}, dirty: true}});
  await A.syncPush();
  await A.syncPush();
  assert.deepStrictEqual([A.count('coral:genus:Acropora'), A.rvApplied(), savedTotal(s)], [2, C.RV, 2]);
  refuse = true;
  A.ctx.SYNC.log = [qa('a2', 2)];
  A.ctx.P['coral:genus:Acropora'].ok++;
  A.ctx.SYNC.dirty = true;
  await A.syncPush();
  refuse = false;
  assert.deepStrictEqual([rowsOf(s), A.count('coral:genus:Acropora'), A.ctx.SYNC.log.length, savedTotal(s)], [3, 3, 0, 2]);
  // B, a new device, adopts the replay of the three and saves it; then A syncs, twice.
  const B = app({sheet: s, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}, dirty: true}});
  await B.syncPush();
  assert.strictEqual(savedTotal(s), 3);
  await A.syncPush();
  await A.syncPush();
  await A.syncPull();
  assert.deepStrictEqual([A.count('coral:genus:Acropora'), savedTotal(s)], [3, 3], "was 4: the logged answer counted again as A's own");
});

test('an admin merge of two replayed accounts brings the replay of both histories in time order (Codex review #399)', async () => {
  // Two accounts of one person, each replayed and saved: 20 older right answers, 10 newer misses.
  const s = loadCodeGs(withData()),
    TOK = 'ghp_write000000000000000000',
    dev = (name, log) => app({sheet: s, SYNC: {name, pin: '1234', log, base: {}, dirty: true}}),
    O = dev('Old', rights(20)),
    A = dev('Ana', misses(100, 10));
  for (const d of [O, A]) {
    await d.syncPush();
    await d.syncPush();
  }
  // The admin merges Old into Ana (admin.js: the two saved copies through core.js mergeUsers, written by the sheet).
  const into = s.post({userData: 'Ana', token: TOK}),
    from = s.post({userData: 'Old', token: TOK});
  assert.ok(s.post({userMerge: {from: 'Old', into: 'Ana', data: C.mergeUsers(from.data, into.data), at: into.rev}, token: TOK}).ok);
  // Ana's device syncs: the 30 answers replayed in time order (was the merged model kept: pg 0.96, ten right last).
  await A.syncPull();
  await A.syncPush();
  await A.syncPull();
  const a = A.ctx.P['coral:genus:Acropora'],
    back = JSON.parse(s.get({name: 'Ana', pin: '1234', idform: 'coral'}).data['reefid-sync-coral-progress'])['coral:genus:Acropora'];
  assert.deepStrictEqual([a.ok, a.ko, a.h, A.rvApplied()], [20, 10, '0000000000', C.RV]);
  assert.ok(C.scoreOf(a) < 0.5, `bar ${C.scoreOf(a)}`);
  assert.deepStrictEqual([back.ok + back.ko, back.h], [30, '0000000000']);
});

test('property: devices, unsent answers, lost replies, an older client and a reset in flight: every device ends with the rows of the log', async () => {
  // A small deterministic random generator, so a failure replays the same way.
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const G = ['coral:genus:Acropora', 'coral:genus:Porites', 'coral:genus:Montipora', 'coral:genus:Pocillopora'];
  for (let run = 0; run < 40; run++) {
    const s = loadCodeGs(withData());
    let clock = 0,
      during = null,
      calm = false,
      resetAt = '';
    const tick = () => new Date(Date.UTC(2026, 10, 3, 6, 0, 0) + 1000 * ++clock).toISOString();
    const ans = (id, g, ok) => ({
      id,
      t: tick(),
      g,
      a: ok ? g : G[(G.indexOf(g) + 1) % G.length],
      ok: ok ? 1 : 0,
      m: 'quiz',
      ph: g.toLowerCase() + '-wide-' + Math.floor(rnd() * 5),
      ch: G.join(' '),
      e: 0.8,
      th: 1,
      nw: 1
    });
    // Answers logged before any device here, with the progress write lost.
    const first = Array.from({length: 1 + Math.floor(rnd() * 3)}, (_, i) => ans('f' + run + i, G[i % 4], rnd() < 0.8));
    s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: first});
    // Two devices on this app; a save may be refused (busy), its reply lost once the sheet applied it (logged and
    // written, the device never told: ROADMAP "A save whose reply is lost, then another device's save"), and a reset may
    // come while a save is on its way.
    const sheetFor = () => ({
      get: q => s.get(q),
      post: b => {
        if (b.name && !calm && rnd() < 0.2) return {ok: false, error: 'busy'};
        const r = s.post(b);
        if (during) (during(), (during = null));
        return b.name && !calm && rnd() < 0.1 ? new TypeError('Failed to fetch') : r;
      }
    });
    const devs = [0, 1].map(() => app({sheet: sheetFor(), SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}}));
    let n = 0;
    const play = d => {
      const g = G[Math.floor(rnd() * 4)],
        ok = rnd() < 0.75,
        a = ans('d' + run + 'x' + n++, g, ok),
        P = d.ctx.P,
        x = (P[g] = P[g] || {ok: 0, ko: 0, h: ''});
      x[ok ? 'ok' : 'ko']++;
      x.h = ((x.h || '') + (ok ? 1 : 0)).slice(-10);
      d.ctx.SYNC.log = [...(d.ctx.SYNC.log || []), a];
      d.store.set('reefid-sync-coral-progress', P);
    };
    // A device still on the app from before the replay: it loads the saved copy, answers once, saves (no rules version).
    // (it asks for no subject in the scheme and sends none: its units are the names of before, the sheet translates them)
    const older = () => {
      const u = G[Math.floor(rnd() * 4)],
        g = C.idDown(u),
        ok = rnd() < 0.75,
        j = s.get({name: 'Ana', pin: '1234'}),
        data = {...(j.data || {})},
        P = JSON.parse(data['reefid-sync-coral-progress'] || '{}'),
        x = (P[g] = P[g] || {ok: 0, ko: 0, h: ''}),
        a = C.idEntry(ans('o' + run + 'x' + n++, u, ok), id => C.idDown(id));
      x[ok ? 'ok' : 'ko']++;
      x.h = ((x.h || '') + (ok ? 1 : 0)).slice(-10);
      delete data['reefid-sync-coral-rv'];
      data['reefid-sync-coral-progress'] = JSON.stringify(P);
      s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: [a], av: '180'});
    };
    for (let step = 0; step < 25; step++) {
      const x = rnd(),
        d = devs[Math.floor(rnd() * 2)];
      if (x < 0.45) play(d);
      else if (x < 0.7) await d.syncPush();
      else if (x < 0.85) await d.syncPull();
      else if (x < 0.95) older();
      else if (!resetAt) {
        // A reset on device d while its save is on its way.
        during = () => {
          resetAt = tick();
          d.ctx.P = {};
          d.store.set('reefid-sync-coral-reset', resetAt);
          d.store.set('reefid-sync-coral-progress', {});
        };
        play(d);
        await d.syncPush();
      }
    }
    // Every device saves until nothing changes (saves not refused any more), then loads. Saves only: a load between them
    // would set the version back to 0, so the next save's load would bring the replay and save the version, hiding a loop.
    calm = true;
    for (let round = 0; round < 4; round++)
      for (const d of devs) {
        d.ctx.SYNC.dirty = true;
        await d.syncPush();
      }
    for (const d of devs) await d.syncPull();
    const want = rowsOf(s, resetAt);
    devs.forEach((d, i) =>
      assert.strictEqual(total(d.ctx.P), want, `run ${run}: device ${i} counts ${total(d.ctx.P)} answers, the log ${want}`)
    );
    assert.strictEqual(savedTotal(s), want, `run ${run}: the saved copy`);
    // Converged: the saved copy and every device at the rules version, and no more replay in any reply (a saved version
    // stuck at 0 would make every save's reply carry the full replay again).
    const savedRv = Number(JSON.parse(s.get({name: 'Ana', pin: '1234'}).data['reefid-sync-coral-rv'] || '0'));
    assert.deepStrictEqual([savedRv, ...devs.map(d => d.rvApplied())], [C.RV, C.RV, C.RV], `run ${run}: the rules versions`);
    // Then saves and loads in any order.
    const from = devs.map(d => d.got.length);
    for (let step = 0; step < 10; step++) {
      const d = devs[Math.floor(rnd() * 2)];
      if (rnd() < 0.6) {
        d.ctx.SYNC.dirty = true;
        await d.syncPush();
      } else await d.syncPull();
    }
    devs.forEach((d, i) => {
      const again = d.got.slice(from[i]).filter(j => j.replay).length;
      assert.strictEqual(again, 0, `run ${run}: device ${i} got the replay again ${again} times after converging`);
      assert.strictEqual(total(d.ctx.P), want, `run ${run}: device ${i} after converging`);
    });
    assert.strictEqual(savedTotal(s), want, `run ${run}: the saved copy after converging`);
  }
});

test('the recalculation card is due only when the progress % moved by 5 points or more, either way (Pierre, 2026-11-03)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'),
    block = cut(src, 'const RVN = ', 'let rvT = 0;'),
    saved = {},
    ctx = {
      ...C,
      window: {},
      toldHas: () => false, // sync.js: no card told on another device
      store: {get: (k, d) => (k in saved ? JSON.parse(saved[k]) : d), set: (k, v) => (saved[k] = JSON.stringify(v))}
    };
  vm.createContext(ctx);
  vm.runInContext(block + '\nthis.add = rvNoticeAdd;', ctx);
  // The standard card, on the versions before the apology (rules version 9 has its own, below).
  const SV = C.RVS.find(x => x.msg === C.RV_SORRY).v; // rules version 9, the apology's
  const due = (pct, to = SV - 1) => {
    delete saved['reefid-rv-msg'];
    ctx.add(0, to, pct);
    return ctx.store.get('reefid-rv-msg', {}).due.includes(to);
  };
  assert.deepStrictEqual(
    [
      [60, 60],
      [60, 64],
      [60, 56],
      [60, 65],
      [60, 55],
      [83, 33]
    ].map(due),
    [false, false, false, true, true, true],
    'a card for 5 points or more only'
  );
  // Rules version 9's apology (core.js RV_SORRY): from 1 point, either way; the standard card is not
  // due beside it in the same jump.
  assert.deepStrictEqual(
    [
      [60, 60],
      [60, 61],
      [60, 59],
      [83, 33]
    ].map(p => due(p, SV)),
    [false, false, true, true],
    'the apology from 1 point down, never on a rise'
  );
  delete saved['reefid-rv-msg'];
  ctx.add(0, SV, [60, 50]);
  assert.deepStrictEqual(ctx.store.get('reefid-rv-msg', {}).due, [SV]);
  // A rise of 5 points or more: the standard card of the last version that has it, not the apology.
  delete saved['reefid-rv-msg'];
  ctx.add(0, SV, [50, 60]);
  assert.deepStrictEqual(ctx.store.get('reefid-rv-msg', {}).due, [SV - 1]);
  // From the version just before (no standard card in the jump): the standard card under the apology's version.
  delete saved['reefid-rv-msg'];
  ctx.add(SV - 1, SV, [50, 60]);
  assert.deepStrictEqual([ctx.store.get('reefid-rv-msg', {}).due, ctx.store.get('reefid-rv-msg', {}).std], [[SV], [SV]]);
  delete saved['reefid-rv-msg'];
  ctx.add(SV - 1, SV, [60, 50]);
  assert.deepStrictEqual([ctx.store.get('reefid-rv-msg', {}).due, ctx.store.get('reefid-rv-msg', {}).std], [[SV], undefined]);
});

// No card for a recalculation from rules version 10: a card queued before the upgrade (here rules version 9's apology,
// not seen yet) goes too, for the subject that jumps.
test('a jump to a rules version without a card drops the cards of that subject still due', () => {
  const src = fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'),
    block = cut(src, 'const RVN = ', 'let rvT = 0;'),
    saved = {},
    ctx = {
      ...C,
      window: {},
      toldHas: () => false,
      store: {get: (k, d) => (k in saved ? JSON.parse(saved[k]) : d), set: (k, v) => (saved[k] = JSON.stringify(v))}
    };
  vm.createContext(ctx);
  vm.runInContext(block + '\nthis.add = rvNoticeAdd;', ctx);
  ctx.store.set('reefid-rv-msg', {due: [9, 'fish:1'], told: [], pct: {9: [50, 40], 'fish:1': [10, 20]}});
  ctx.add(9, 10, [40, 30]);
  const M = ctx.store.get('reefid-rv-msg', {});
  assert.deepStrictEqual([M.due, M.pct], [['fish:1'], {'fish:1': [10, 20]}], "the corals' card gone, the fish one kept");
  ctx.add(1, 2, [20, 20], 'fish');
  assert.deepStrictEqual(ctx.store.get('reefid-rv-msg', {}).due, [], 'then the fish one, at its own version without a card');
});

// progress.js achRecheck on stubs: the learned mark taken away (MXL.ach), the snapshot of a player with none learned.
function ach(A, quiet = false) {
  const src = fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'),
    block = cut(src, 'const ACHK = ', 'const achList');
  const saved = {},
    ctx = {
      ...C,
      SYNC: {name: 'Ana'},
      synced: 0,
      MXL: {KEY: 'reefid-mx-lost', QUIET: quiet}, // model.js MXL (QUIET true there)
      ACHNEW: 'reefid-ach-new',
      achUnseen: () => [],
      achDot: () => {},
      noticesReady: () => true, // sync.js: the visit's first sync is over
      store: {get: (k, d) => (k in saved ? JSON.parse(saved[k]) : d), set: (k, v) => (saved[k] = JSON.stringify(v))}
    };
  ctx.syncSoon = () => ctx.synced++;
  ctx.ACH_L = () => C.ACH.filter(a => a.kind !== 'contrib'); // the subject on screen's list (progress.js): the corals'
  ctx.achSnap = () => ({total: 40, met: 40, q: [30, 20, 10], learned: 0, pct: 60, streak: 0, elo: 0, group: false, bonus: 0});
  vm.createContext(ctx);
  vm.runInContext(block + '\nthis.M = {achRecheck, achMerge, ACHK};', ctx);
  ctx.store.set('reefid-sync-ach', A);
  ctx.store.set('reefid-mx-lost', {ach: 1, due: {'coral:genus:Acropora': 1}});
  return {
    ...ctx.M,
    ctx,
    rec: () => ctx.store.get('reefid-sync-ach', null)
  };
}

test('achievements taken back: the removals are kept and synced even when this record held none of them (Codex review #399)', () => {
  // achMigrate already dropped learn1 at start-up; the sheet's copy still has it, earned under the former model.
  const a = ach({_v: 2, met10: 10}),
    sheetCopy = {_v: 2, met10: 10, learn1: 20};
  assert.deepStrictEqual(a.achRecheck(), [], 'nothing taken from this record');
  assert.strictEqual(typeof (a.rec()._gone || {}).learn1, 'number', 'the removal is kept');
  assert.strictEqual(a.ctx.synced, 1, 'and synced');
  a.achMerge(JSON.stringify(sheetCopy));
  assert.strictEqual(a.rec().learn1, undefined, "the sheet's stale copy does not bring it back");
  assert.strictEqual(a.rec().met10, 10);
  // Held here: taken back.
  const b = ach({_v: 2, met10: 10, learn1: 20});
  assert.deepStrictEqual(b.achRecheck(), ['learn1']);
  assert.strictEqual(b.rec().learn1, undefined);
});

// The learned mark silent (model.js MXL.QUIET): a recheck still pending from before the upgrade takes nothing back, and
// its flag goes.
test('the learned mark silent: a recheck pending from before takes no achievement back', () => {
  const a = ach({_v: 2, met10: 10, learn1: 20}, true);
  assert.strictEqual(a.achRecheck().length, 0);
  assert.strictEqual(a.rec().learn1, 20, 'kept');
  assert.ok(!a.ctx.store.get('reefid-mx-lost', {}).ach, 'the pending recheck dropped');
});

test('the learned mark silent: a card due from before goes to told unseen', () => {
  const src = fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'),
    block = cut(src, 'function mxLostNotice() {', '// The announcement card of a rules version'),
    saved = {
      'reefid-mx-lost': JSON.stringify({
        due: {'coral:genus:Acropora': 123},
        told: {'coral:genus:Porites': 7},
        why: {'coral:genus:Acropora': 'bkt'}
      })
    },
    shown = [],
    ctx = {
      MXL: {KEY: 'reefid-mx-lost', QUIET: true},
      noticeStop: () => {},
      noticeLater: () => false,
      cardShow: o => shown.push(o),
      store: {get: (k, d) => (k in saved ? JSON.parse(saved[k]) : d), set: (k, v) => (saved[k] = JSON.stringify(v))}
    };
  vm.createContext(ctx);
  vm.runInContext('let mxLostT = 0;\n' + block + '\nthis.go = mxLostNotice;', ctx);
  ctx.go();
  assert.deepStrictEqual(shown, [], 'no card');
  const M = ctx.store.get('reefid-mx-lost', {});
  assert.deepStrictEqual([M.due, M.told], [{}, {'coral:genus:Porites': 7, 'coral:genus:Acropora': 123}]);
});

// progress.js achMigrate and achPending (ACH_V 3: recounted on the player's current success), on the real
// achSnap over a made-up world of two subjects: every subject's achievements recounted on its own progress, the fish
// ones on the global score; a subject whose data is not in yet waits on the device; a stale device brings nothing back.
function migr(A, {fish = true, coralPct = 30, fishPct = 45} = {}) {
  const src = fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'),
    block = cut(src, 'const ACHK = ', 'function achCheck(');
  const saved = {},
    // Levels (lvSteps): corals 12 genera met, 6 at Open Water; fish 30 families met, 8 at Advanced, 2 learned.
    lv = {
      coral: Object.fromEntries(Array.from({length: 40}, (_, i) => ['G' + i, i < 6 ? 2 : i < 12 ? 1 : 0])),
      fish: Object.fromEntries(Array.from({length: 67}, (_, i) => ['f' + i, i < 2 ? 5 : i < 8 ? 3 : i < 30 ? 1 : 0])),
      // the sea slugs (their own achievements, core.js SEASLUG_ACH): in, nothing played
      seaslug: Object.fromEntries(Array.from({length: 78}, (_, i) => ['g' + i, 0]))
    },
    S = {coral: C.SUBJECTS[0], fish: C.SUBJECTS[1], seaslug: C.subjectOf('seaslug')},
    ctx = {
      ...C,
      SYNC: {name: 'Ana'},
      synced: 0,
      cur: 'coral',
      treePhotoIn: fish,
      MXL: {KEY: 'reefid-mx-lost'},
      ACHNEW: 'reefid-ach-new',
      LEVEL: '~level',
      ELO_MIN: 200,
      DATA: {gen: {}},
      P: {},
      achUnseen: () => [],
      achDot: () => {},
      huntsOf: () => [], // progress.js, after the part cut here: the subject's hunts, none in this world
      store: {get: (k, d) => (k in saved ? JSON.parse(saved[k]) : d), set: (k, v) => (saved[k] = JSON.stringify(v))}
    };
  const ids = s => (s === 'fish' && !ctx.treePhotoIn ? [] : Object.keys(lv[s]));
  Object.assign(ctx, {
    slateGenera: () => ids(ctx.cur),
    scaleUnits: () => ids(ctx.cur),
    lvSteps: () => n => lv[ctx.cur][n] || 0,
    shownGroup: () => '',
    bonusList: () => [],
    introduced: () => false,
    eloScore: () => 0,
    // the headline %: the fish's global score once their tree is in (model.js headScore), else the plain mean
    headPct: () => (ctx.cur === 'seaslug' ? 0 : ctx.cur === 'fish' && ctx.treePhotoIn ? fishPct : coralPct),
    UNITS: {
      coral: {},
      fish: {
        core: () => ids('fish').slice(0, 28),
        circles: () => (ctx.treePhotoIn ? [ids('fish').slice(0, 28), ids('fish').slice(28, 32), ids('fish').slice(32)] : []),
        tree: () => (ctx.treePhotoIn ? {f: [], s: []} : null),
        sets: [{k: 'sci', all: () => []}]
      },
      seaslug: {circles: () => [ids('seaslug').slice(0, 24), ids('seaslug').slice(24, 46), ids('seaslug').slice(46)]}
    },
    inSubject: (id, fn) => {
      const was = ctx.cur;
      ctx.cur = id;
      ctx.SUBJ = S[id];
      try {
        return fn();
      } finally {
        ctx.cur = was;
        ctx.SUBJ = S[was];
      }
    }
  });
  ctx.SUBJ = S.coral;
  ctx.syncSoon = () => ctx.synced++;
  vm.createContext(ctx);
  vm.runInContext(block + '\nthis.M = {achMigrate, achPending, achMerge, ACHK, ACHOLD, ACH_V};', ctx);
  if (A) ctx.store.set('reefid-sync-ach', A);
  return {...ctx.M, ctx, rec: () => ctx.store.get('reefid-sync-ach', null), old: () => ctx.store.get('reefid-ach-old', null)};
}

test('achievement recount (ACH_V 3): every subject on its own progress, fpct25 gone, fish % ones on the global score', () => {
  // A record of version 2 holding corals and fish achievements, some of them met on the families' mean only.
  const A = {
      _v: 2,
      met10: 10,
      q25a: 11,
      pct25: 12,
      learn1: 13,
      fmet5: 20,
      fq50a: 21,
      fpct25: 22,
      fpct50: 23,
      flearn1: 24,
      _best: 7,
      _fb: ['r:a']
    },
    m = migr(A);
  assert.strictEqual(m.ACH_V, 3);
  m.achMigrate();
  const B = m.rec();
  // Corals: met10 and q25a kept (12 met, 6 at Open Water), pct25 kept (30%), learn1 gone (none learned); pct10 new.
  assert.deepStrictEqual([B.met10, B.q25a, B.pct25, B.learn1], [10, 11, 12, undefined]);
  assert.ok(B.pct5 && B.pct10, 'met now, granted by the recount');
  // Fish: kept with their dates; fpct25 retired, fpct50 gone (45% on the score); the ladder below it granted; new ones met.
  assert.deepStrictEqual([B.fmet5, B.fq50a, B.flearn1, B.fpct25, B.fpct50], [20, 21, 24, undefined, undefined]);
  assert.ok(B.fpct10 && B.fpct20 && B.fpct30 && B.fpct40 && !B.fpct60);
  assert.ok(B.fq80a && !B.fcoreadv, '8 families at Advanced, not the whole IMR course');
  // The feats stay, the Contributions once; one sync; nothing waits.
  assert.deepStrictEqual([B._v, B._best, B._fb, B.fb1], [3, 7, ['r:a'], B.fb1]);
  assert.ok(B.fb1);
  assert.strictEqual(m.ctx.synced, 1);
  assert.strictEqual(m.old(), null);
  // Once per version: a second start-up changes nothing.
  m.achMigrate();
  assert.deepStrictEqual(m.rec(), B);
});

test('achievement recount: a subject whose data is not in waits on this device, then is recounted silently', () => {
  const m = migr({_v: 2, met10: 10, fmet5: 20, fpct25: 22, fpct50: 23}, {fish: false});
  m.achMigrate();
  assert.deepStrictEqual(
    [m.rec().met10, m.rec().fmet5, m.rec().fpct50],
    [10, undefined, undefined],
    'the fish ones are out of the synced record until tested'
  );
  assert.deepStrictEqual(m.old(), {fish: {fmet5: 20, fpct50: 23}}, 'retired ids do not even wait');
  // Nothing held: the fish still wait, so what their progress meets comes in silently once their data is in.
  const e = migr({_v: 2, met10: 10}, {fish: false});
  e.achMigrate();
  assert.deepStrictEqual(e.old(), {fish: {}});
  e.ctx.treePhotoIn = true;
  e.ctx.domRecalcAll = () => (e.ctx.rebuilt = e.ctx.cur);
  e.achPending();
  assert.ok(e.rec().fmet5 && e.rec().fpct40 && e.old() === null);
  assert.strictEqual(e.ctx.rebuilt, 'fish', 'the bars rebuilt in the fish subject before the test (Codex review #734)');
  // The fish data in before the shared data (a direct Fish link): it waits, then is recounted.
  const d = migr({_v: 2, fmet5: 20}, {fish: false});
  d.achMigrate();
  d.ctx.treePhotoIn = true;
  d.ctx.DATA = undefined;
  d.achPending();
  assert.deepStrictEqual(d.old(), {fish: {fmet5: 20}}, 'waits for data.json');
  d.ctx.DATA = {gen: {}};
  d.achPending();
  assert.ok(d.old() === null && d.rec().fmet5 === 20);
  m.achPending('coral'); // a check on the corals never visits the fish
  assert.ok(m.old());
  m.achPending(); // the fish data in, still missing: it waits again
  assert.ok(m.old());
  m.ctx.treePhotoIn = true;
  m.achPending();
  assert.strictEqual(m.old(), null);
  assert.deepStrictEqual([m.rec().fmet5, m.rec().fpct50, m.rec().fpct25, m.rec().met10], [20, undefined, undefined, 10]);
  assert.ok(m.rec().fpct40, 'what the score meets now');
});

test('achievement recount: a stale device (record version 2) never brings back what the recount removed', () => {
  const m = migr({_v: 2, fmet5: 20, fpct25: 22, fpct50: 23});
  m.achMigrate();
  const before = m.rec();
  // The sheet's copy saved by a device not updated yet: fpct25 and fpct50 (earned even after the recount), and a feat.
  // The merge keeps every achievement of both and the older version (core.js achJoin; Codex review #1873, the restart
  // under W27), and the device recounts it right after (sync.js mergeSavedIn: achMigrate).
  m.achMerge(JSON.stringify({_v: 2, fmet5: 5, fpct25: 22, fpct50: Date.now() + 1000, fmetall: 30, _best: 9}));
  assert.strictEqual(m.rec()._v, 2, 'labelled with the older version, for the recount');
  m.achMigrate();
  const B = m.rec();
  assert.strictEqual(B._v, 3);
  assert.ok(before.fmet5 > 5, 'met before the merge, at a later date');
  assert.deepStrictEqual(
    [B.fpct25, B.fpct50, B.fmetall, B.fmet5],
    [undefined, undefined, undefined, 5],
    'the recount: what the progress does not meet is gone, what it meets keeps its earliest date'
  );
  assert.strictEqual(B._best, 9, 'its feats still join');
  // Another updated device's record (version 3) joins as usual, earliest date first.
  m.achMerge(JSON.stringify({_v: 3, fmet5: 5, fq50a: 40}));
  assert.deepStrictEqual([m.rec().fmet5, m.rec().fq50a], [5, 40]);
});

// The corals' last rules version before the player state (RVS 18): the Elo's rules, as a script before the switch-on
// replays them; and the photo records the device holds, as the state reads them (model.js statePm).
const RV_ELO = C.rvsOf('coral')
  .filter(e => !C.rvState('coral', e.v))
  .pop().v;
const PM_DEV = C.statePhotoMap([DATA.gen, DATA.x.gen]);
// This device's answers replayed on top of an adopted replay follow the rules of the script that sent it: the answer
// time weighs them under the Elo's rules (every script at or above the gate floor core.js SHEET_FLOOR does), as the
// sheet's own replay does; under the player state's (RVS 19), the state with the served model scores them.
test('a replay adopted replays the pending answers with the answer time, as the sheet (Codex review #444)', () => {
  // 20 right answers on Acropora, timed: fast ones first, slower later, so the weights are far from 1 once there is a median.
  const pending = Array.from({length: 20}, (_, i) => ({...qa('p' + i, i), a: 'coral:genus:Acropora', ok: 1, rt: i < 12 ? 6 : 2.5}));
  const rows = pending.map(a => C.logRow(a, '~me')),
    start = {'~me': {P: {}, n: 0, used: 0, rep: 0}},
    gen = {...DATA.x.gen, ...DATA.gen},
    th = time => C.replayProgress(rows, {gen, conf: {}, start, time})['~me'].P['coral:genus:Acropora'].th;
  assert.notStrictEqual(th(true), th(false), 'the time changes the ability on these answers');
  const a = app();
  assert.strictEqual(a.replayAdopt({rv: RV_ELO, n: 0, rec: {}, ids: []}, pending, C.SHEET_FLOOR), true);
  assert.strictEqual(a.ctx.P['coral:genus:Acropora'].th, th(true), `ability ${a.ctx.P['coral:genus:Acropora'].th}`);
  // under the player state's rules: the state with the model the device holds, as the sheet's replay under them
  const b = app(),
    st = C.replayProgress(rows, {gen, conf: {}, start, state: C.stateFor('coral', C.RV, STM, PM_DEV)})['~me'].P;
  assert.strictEqual(b.replayAdopt({rv: C.RV, n: 0, rec: {}, ids: []}, pending, C.SHEET_FLOOR), true);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(b.ctx.P[C.LEVEL].st)), st[C.LEVEL].st);
  assert.strictEqual(b.ctx.P['coral:genus:Acropora'].th, st['coral:genus:Acropora'].th);
  assert.strictEqual(b.ctx.P[C.LEVEL].sv, STM.coral.v);
});

// The first-launch prior follows the script that replays it (every script at or above the gate floor core.js
// SHEET_FLOOR applies it): this device's answers replayed on top of its replay apply it, as the sheet's own replay does.
test('a replay adopted replays the pending answers with the first-launch prior, as the sheet (Codex review #428)', () => {
  // The first answers on a genus never answered: their ability starts from the prior.
  const pending = Array.from({length: 6}, (_, i) => ({
    ...qa('s' + i, i),
    g: 'coral:genus:Pocillopora',
    a: 'coral:genus:Pocillopora',
    ok: 1
  }));
  const rows = pending.map(a => C.logRow(a, '~me')),
    start = {c: 'know', t: 1, at: 0, via: 'tour', h: [['know', 0, 1, 'tour']]},
    gen = {...DATA.x.gen, ...DATA.gen},
    th = on =>
      C.replayProgress(rows, {gen, conf: {}, start: {'~me': {P: {}, n: 0, used: 0, rep: 0}}, starts: on ? {'~me': start} : {}})['~me'].P[
        'coral:genus:Pocillopora'
      ].th;
  assert.notStrictEqual(th(true), th(false), 'the prior changes the ability on these answers');
  const a = app({ls: {[C.startKey('coral')]: JSON.stringify(start)}});
  // The replay says which history it applied (the same as this device's here). The Elo's rules (RV_ELO): the state's
  // start by first-launch answer is tests/statesrv.test.js's.
  assert.strictEqual(a.replayAdopt({rv: RV_ELO, n: 0, rec: {}, ids: [], fp: C.startFp(start)}, pending, C.SHEET_FLOOR), true);
  assert.strictEqual(a.ctx.P['coral:genus:Pocillopora'].th, th(true), `ability ${a.ctx.P['coral:genus:Pocillopora'].th}`);
  // Another history than this device's: not adopted, a save to follow (Code.gs sends the fingerprint it used).
  const b = app({ls: {[C.startKey('coral')]: JSON.stringify(start)}});
  assert.strictEqual(b.replayAdopt({rv: C.RV, n: 0, rec: {}, ids: []}, pending, C.SHEET_FLOOR), false);
});

// Signing in merges the first-launch record made here before (a newer answer and its history)
// with the account's (core.js startUnion) instead of taking the account's alone.
test("signing in keeps the first-launch answer given here before, and the account's history (Codex review #428)", () => {
  const here = {c: 'know', t: 200, at: 0, via: 'tour', w: [], fb: {}, h: [['know', 0, 200, 'tour']]},
    acct = {c: 'new', t: 100, at: 0, via: 'tour', w: [], fb: {}, h: [['new', 0, 100, 'tour']]},
    a = app({ls: {[C.startKey('coral')]: JSON.stringify(here)}});
  a.signIn('Ana', '1234', {found: true, data: {[C.startKey('coral')]: JSON.stringify(acct), 'reefid-sync-coral-progress': '{}'}});
  const o = JSON.parse(JSON.stringify(a.store.get(C.startKey('coral'), null))); // out of the page's realm
  assert.strictEqual(o.c, 'know', "this device's newer answer");
  assert.deepStrictEqual(
    o.h.map(x => [x[0], x[2]]),
    [
      ['new', 100],
      ['know', 200]
    ]
  );
  assert.strictEqual(C.startPriorAt(o, 150), C.startVars('new').p);
  assert.strictEqual(C.startPriorAt(o, 250), C.startVars('know').p);
});

// A replay made with another first-launch history than the device now holds (the sheet's,
// before this device's newer answer is saved) is not adopted: the save that follows carries the merged history, and
// its reply brings the replay made with it.
test('a replay made with another first-launch history is not adopted; the next save brings the right one (Codex review #428)', async () => {
  const s = loadCodeGs(withData()),
    K = C.startKey('coral'),
    L = Array.from({length: 12}, (_, i) => qa('h' + i, i)),
    acct = {c: 'new', t: 1, at: 0, via: 'tour', w: [], fb: {}, h: [['new', 0, 1, 'tour']]},
    here = {c: 'know', t: 2, at: 0, via: 'card', w: [], fb: {}, h: [['know', 0, 2, 'card']]};
  // The account: the answers logged and its history saved, under the former rules version.
  assert.ok(
    s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}', [K]: JSON.stringify(acct)}, summary: {}, answers: L}).log
  );
  const a = app({
    sheet: s,
    SYNC: {name: 'Ana', pin: '1234', log: [], base: {}},
    ls: {[K]: JSON.stringify(here), 'reefid-sync-coral-rv': '0'}
  });
  // model.js startMerge (stubbed in this harness): the union of the two histories.
  a.ctx.startMerge = j => {
    const r = JSON.parse(j || 'null');
    if (r) a.store.set(K, C.startUnion(a.store.get(K, null), r));
  };
  await a.syncPull();
  const merged = JSON.parse(JSON.stringify(a.store.get(K, null)));
  assert.deepStrictEqual(
    merged.h.map(x => x[0]),
    ['new', 'know']
  );
  assert.ok(a.rvApplied() < C.RV, "the replay made with the sheet's history alone is not adopted");
  // The save carries the merged history; its reply's replay is made with it, and adopted.
  await a.syncPush();
  assert.strictEqual(a.rvApplied(), C.RV);
  const st = s.get({stats: '1'}),
    want = C.replayProgress(
      L.map(x => C.logRow(x, 'ana')),
      // the sheet's replay under the rules in force: the state with the served model and data.json's photo records
      // (Code.gs statePm_), the first-launch history merged
      {
        gen: {...DATA.x.gen, ...DATA.gen},
        mem: st.mem,
        conf: st.conf,
        starts: {ana: merged},
        state: C.stateFor('coral', C.RV, STM, C.statePhotoMap([JSON.parse(DJSON)]))
      }
    ).ana.P;
  assert.strictEqual(a.ctx.P['coral:genus:Acropora'].th, want['coral:genus:Acropora'].th, 'the abilities from the merged history');
});

// A beta subject opens to a group Pierre picks in the admin, not by one site-wide switch: the sheet's replies to a load
// and a save say which groups the signed-in player is in; the app opens the beta subject to them, for that account
// only, and closes it again when taken out (a reload on the corals when it was on screen).
test('beta groups (v48): the load and save replies open and close the beta subject for this account only', async t => {
  const s = loadCodeGs(withData()),
    TOK = 'ghp_write000000000000000000',
    fish = C.subjectOf('fish');
  // Fish opens to all: the group mechanics, kept for a subject that opens to a group, on fish set to 'group' here, in
  // the app (it shares core.js's objects) and in the sheet.
  fish.open = 'group';
  require('vm').runInContext("CORE_.SUBJECTS.find(S => S.id === 'fish').open = 'group'", s.ctx);
  t.after(() => (fish.open = 'all'));
  assert.ok(s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: []}).ok);
  const a = app({sheet: s, SYNC: {name: 'Ana', pin: '1234', log: [], base: {}}});
  await a.syncPull();
  assert.strictEqual(a.subjOpen(fish), false, 'in no group: closed');
  const g = s.post({groupMake: {n: 'Fish beta', beta: fish.id}, token: TOK}).group.id; // a group whose beta is fish
  assert.ok(s.post({userGroup: 'Ana', group: g, on: true, token: TOK}).ok);
  await a.syncPull();
  assert.strictEqual(a.subjOpen(fish), true, 'the load reply opens it');
  assert.deepStrictEqual(copy(a.store.get('reefid-groups', null)), {n: 'Ana', g: [fish.id], ids: [g]});
  // Another account on this device is in no group.
  const ana = a.store.get('reefid-account', null);
  a.store.set('reefid-account', {...ana, name: 'Ben'});
  assert.strictEqual(a.subjOpen(fish), false, "another account: not in Ana's group");
  a.store.set('reefid-account', ana);
  // Taken out: the next load's reply closes it; Fish on screen reloads the app (on the corals, app.js subjAt).
  assert.ok(s.post({userGroup: 'Ana', group: g, on: false, token: TOK}).ok);
  a.ctx.SUBJ = fish;
  await a.syncPull();
  a.ctx.SUBJ = C.subjectOf('coral');
  assert.strictEqual(a.subjOpen(fish), false, 'the load reply closes it');
  assert.ok(a.ctx.reloads > 0, 'Fish on screen: the app reloads');
  // Back in: the save's reply opens it too.
  assert.ok(s.post({userGroup: 'Ana', group: g, on: true, token: TOK}).ok);
  a.ctx.SYNC.dirty = true;
  a.ctx.SYNC.log = [];
  await a.syncPush();
  assert.ok(
    a.got.some(j => j.log && Array.isArray(j.groups)),
    'a save reply with the groups'
  );
  assert.strictEqual(a.subjOpen(fish), true, 'the save reply opens it');
  // An older script (no groups in its reply) changes nothing; signing in stores the account's groups before the reload.
  const b = app();
  b.signIn('Ana', '1234', {found: true, data: {'reefid-sync-coral-progress': '{}'}});
  assert.strictEqual(b.store.get('reefid-groups', null), null, 'no groups field: nothing stored');
  const c = app();
  c.signIn('Ana', '1234', {found: true, groups: [fish.id, 'nope'], data: {'reefid-sync-coral-progress': '{}'}});
  assert.deepStrictEqual(
    copy(c.store.get('reefid-groups', null)),
    {n: 'Ana', g: [fish.id]},
    'at sign-in, beta subjects only (no gids: no ids)'
  );
  assert.strictEqual(c.subjOpen(fish), true);
});

// Fish answers logged: queued with the corals', sent with them, filed under their subject
// by the sheet, and never replayed into the corals' progress.
test('fish answers: sent with the corals, filed under their subject, out of the coral replay', async () => {
  const s = loadCodeGs(withData()),
    id = 'fishdevice',
    fa = (k, i) => ({
      ...qa(k, i),
      g: 't01',
      a: 't01',
      ok: 1,
      ph: 'fi' + i,
      ch: 't01 t05',
      s: 'fish',
      rk: 'family',
      tn: 'Damselfish',
      ta: 'Damselfish',
      sp: 'Chromis viridis'
    }),
    q = [qa('c1', 1), fa('f1', 2), qa('c2', 3), fa('f2', 4)];
  const b = app({sheet: s, ls: {'reefid-anon-id': JSON.stringify(id), 'reefid-anonq': JSON.stringify(q)}});
  b.sendAnon();
  await settle();
  assert.deepStrictEqual(copy(b.sent[0].anonAnswers.map(x => x.id)), ['c1', 'f1', 'c2', 'f2'], 'every answer, the fish ones too');
  assert.deepStrictEqual(copy(b.store.get('reefid-anonq', [])), []);
  assert.ok(!b.ctx.P.t01, 'no fish entry in the coral progress');
  const A = s.sheets.Answers.rows.slice(1);
  assert.deepStrictEqual(
    A.map(r => [r[7], r[17], r[18], r[19]]).sort((x, y) => (x[0] < y[0] ? -1 : 1)),
    [
      ['c1', 'coral', 'genus', ''],
      ['c2', 'coral', 'genus', ''],
      ['f1', 'fish', 'family', 'Damselfishes'],
      ['f2', 'fish', 'family', 'Damselfishes']
    ],
    'v69: an old entry id (t01) filed under its family'
  );
  assert.strictEqual(b.got[0].replay.n, 2, "the device's replay counts its 2 coral rows");
  assert.ok(!b.got[0].replay.rec.t01, 'no fish unit in the replayed coral record');
});

test('a recheck that waits for the first sync runs as the subject it was asked for (Codex review #736)', () => {
  const a = ach({_v: 2, met10: 10, learn1: 20}),
    q = [],
    subj = [];
  a.ctx.SUBJ = {id: 'coral'};
  a.ctx.noticesReady = () => false;
  a.ctx.noticeLater = (k, fn) => q.push([k, fn]);
  a.ctx.inSubject = (id, fn) => (subj.push(id), fn());
  assert.strictEqual(JSON.stringify(a.achRecheck()), '[]', 'waits');
  assert.strictEqual(a.rec().learn1, 20, 'nothing taken back before the sync');
  a.ctx.SUBJ = {id: 'fish'}; // another subject on screen when the sync ends
  a.ctx.noticesReady = () => true;
  q.forEach(([, fn]) => fn());
  assert.deepStrictEqual([q.map(x => x[0]), subj], [['achRecheck:coral'], ['coral']]);
  assert.strictEqual(a.rec().learn1, undefined, "taken back on the corals' own snapshot");
});

// The device on every answer (Code.gs Device): a save and an anonymous send carry
// this device's id, the one its events carry (reefid-dev-id). The sheet here answers as the gate floor's version.
const asV = (s, v) => ({get: q => ({...s.get(q), v}), post: b => ({...s.post(b), v})});
const devCol = s => s.sheets.Answers.rows.slice(1).map(r => [r[7], r[s.sheets.Answers.rows[0].indexOf('Device')] ?? '']);

test('a signed-in save carries the device id, written in each of its answers', async () => {
  const s = loadCodeGs(withData()),
    a = app({
      sheet: asV(s, C.SHEET_FLOOR),
      ls: {'reefid-dev-id': JSON.stringify('k3v9q0x7mz')},
      SYNC: {name: 'Ana', pin: '1234', dirty: true, log: [qa('d1', 1), qa('d2', 2)]}
    });
  await a.syncPush();
  const sv = a.sent.find(b => b.answers);
  assert.ok(sv && sv.answers.length === 2, 'the save went out');
  assert.strictEqual(sv.dev, 'k3v9q0x7mz', 'the id its events carry');
  assert.deepStrictEqual(devCol(s), [
    ['d1', 'k3v9q0x7mz'],
    ['d2', 'k3v9q0x7mz']
  ]);
});

test('an anonymous send carries the device id, made once and kept (never the anonymous answer id), also before any reply', async () => {
  const s = loadCodeGs(withData()),
    a = app({
      sheet: asV(s, C.SHEET_FLOOR),
      ls: {'reefid-anon-id': JSON.stringify('abcdefghij'), 'reefid-anonq': JSON.stringify([qa('n1', 1)])}
    });
  a.sendAnon();
  await settle();
  const b = a.sent[0];
  assert.deepStrictEqual(copy(b.anonAnswers.map(x => x.id)), ['n1']);
  const id = a.store.get('reefid-dev-id', '');
  assert.match(b.dev, /^[a-z0-9]{10}$/);
  assert.strictEqual(b.dev, id, 'the device id, kept for its events');
  assert.notStrictEqual(b.dev, 'abcdefghij');
  assert.deepStrictEqual(devCol(s), [['n1', id]]);
});

// A rules version that switches the player state on names its model's version (sv): a device back after a refit, holding
// the earlier fit's model, adopts nothing and scores nothing on top until it holds the right one (Codex review #1837).
test("a replay under the player state is adopted only with the model its rules version names: an earlier fit's, none; the right one, the state's", () => {
  const GS = fs.readFileSync(path.join(ROOT, 'tools', 'sync', 'src', 'statemodel.gs'), 'utf8'),
    STM = new Function(GS.replace('\nconst STATE_MODEL_ = ', '\nreturn '))(),
    L = C.rvsOf('coral'),
    e = {v: C.rvOf('coral') + 1, at: '2026-12-08', why: 'test', msg: null, state: true, sv: STM.coral.v};
  L.push(e);
  try {
    const pending = Array.from({length: 6}, (_, i) => qa('m' + i, i)),
      rp = {rv: e.v, n: 0, rec: {}, ids: []};
    // the earlier fit's model in the device's cache: not adopted, nothing scored, the right model asked
    const a = app();
    Object.assign(a.ctx, {stateModels: () => ({coral: {...STM.coral, v: 'mearlier'}}), statePm: () => ({})});
    const before = JSON.stringify(a.ctx.P);
    assert.strictEqual(a.replayAdopt(rp, pending, C.STATE_SHEET), false);
    assert.strictEqual(JSON.stringify(a.ctx.P), before, 'nothing scored on top');
    assert.notStrictEqual(a.rvApplied(C.subjectOf('coral')), e.v, 'the version not marked applied');
    assert.ok(
      a.sent.some(x => x.stm),
      'the model asked'
    );
    // none at all: the same
    const b = app();
    Object.assign(b.ctx, {stateModels: () => null, statePm: () => ({})});
    assert.strictEqual(b.replayAdopt(rp, pending, C.STATE_SHEET), false);
    // the model that version names: adopted, the answers on top scored with it
    const c = app();
    Object.assign(c.ctx, {stateModels: () => ({coral: STM.coral}), statePm: () => ({})});
    assert.strictEqual(c.replayAdopt(rp, pending, C.STATE_SHEET), true);
    assert.strictEqual(c.ctx.P[C.LEVEL].sv, STM.coral.v);
    assert.ok(Array.isArray(c.ctx.P[C.LEVEL].st));
  } finally {
    L.splice(L.indexOf(e), 1);
  }
});
