// One page of the app's sync (sync.js as the page runs it, app.js's globals stubbed, Node's own CompressionStream) on the
// sync script on an in-memory sheet (tests/gas.js), every request recorded with its bytes: for tests/lightsave.test.js
// and tools/syncperf.js (bytes and round trips per answer). Nothing leaves this process (rule D1).
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const {loadCodeGs, bodyOf, holdsCode} = require('./gas.js');
const {held} = require('./stm.stub.js');

const ROOT = path.join(__dirname, '..'),
  // the corals' data as the app holds it (core.js idsOfFile: each genus its unit in the scheme, REE-256 step 6c); DJSON is the file
  // as the sheet reads it from GitHub
  DATA = C.idsOfFile(require('../data.json'), 'data.json', true),
  DJSON = fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8'),
  CJSON = fs.readFileSync(path.join(ROOT, 'curation.json'), 'utf8'),
  SV = C.SHEET_FLOOR; // the replies' script version by default: the gate floor, the oldest script the app still knows
// data.json from GitHub, as the script reads it (Code.gs gen_), and curation.json, whose look-alike pairs the coral replay
// lays over it (Code.gs subjRpl_; design note v2, step 8).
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
// A page of the app (its own sync.js, a fresh page: its first sync loads) on the sheet s, whose replies say script
// version v (core.js SHEET_FLOOR by default; Code.gs's VERSION is assigned at merge, rule D3). net(kind, body, n): what
// the n-th request gets instead of the sheet's reply (an Error to throw, a reply object), or undefined for the sheet's;
// lost(kind, body, n): the sheet applies it, then the reply never comes. url: the sheet's address (app.js SYNC_URL), another
// one for a sheet restored from its backup (sync.js ACKED). heard: this visit has had a reply from the script (sync.js
// verSeen), so a load below the POST gate is not preceded by its version probe (tests/loadpost.test.js sets it false).
// units: {subject: () => its replay's units, null while not in} for the other subjects the sheet replays (app.js UNITS
// gen, with an empty variant table once in), and a subject switch that really switches (app.js inSubject: SUBJ, its
// progress P and its keys), as tests/fishadopt.test.js runs it; without it, the corals alone (tests/subj.stub.js).
const URL0 = 'https://script.google.com/macros/s/test/exec';
function page(
  s,
  {v = SV, SYNC = null, P = {}, ls = {}, net = () => undefined, lost = () => false, zip = true, url = URL0, heard = true, units = null} = {}
) {
  const prog = fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'),
    appjs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'),
    groups = /const GROUPS_KEY = [\s\S]*?\nconst subjOpen = .*\n/.exec(appjs)[0],
    reqs = [];
  const answer = (u, o) => {
    const url = new URL(String(u)),
      post = !!(o && o.body),
      body = post ? bodyOf(o.body) : Object.fromEntries(url.searchParams),
      n = reqs.length,
      r = {kind: post ? 'post' : 'get', url: String(u), body, raw: post ? o.body : '', up: String(u).length + (post ? o.body.length : 0)};
    reqs.push(r);
    const f = net(r.kind, body, n);
    if (f instanceof Error) return Promise.reject(f);
    let j = f || (post ? s.post(JSON.parse(o.body)) : s.get(body));
    j = {...j, v};
    if (!f && lost(r.kind, body, n)) return Promise.reject(new TypeError('Failed to fetch'));
    r.reply = j;
    r.down = JSON.stringify(j).length;
    return Promise.resolve({status: 200, json: () => JSON.parse(JSON.stringify(j))});
  };
  const ctx = {
    ...C,
    console,
    crypto: require('crypto').webcrypto,
    ...(zip ? {CompressionStream, Response, btoa} : {}),
    localStorage: storage({'reefid-sheet-v': String(v), ...ls}),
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
    ...require('./subj.stub.js')(),
    SYNC_URL: url,
    LOCAL: false,
    SYNC,
    DATA,
    P,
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
    prog: () => {}
  };
  if (units) {
    const ls0 = ctx.localStorage,
      get = (k, d) => (ls0.getItem(k) === null ? d : JSON.parse(ls0.getItem(k)));
    // (slate: the units a save's summary reports, none here, as tests/fishadopt.test.js)
    ctx.UNITS = {
      coral: {slate: () => []},
      ...Object.fromEntries(Object.entries(units).map(([id, gen]) => [id, {slate: () => [], gen, vars: () => (gen() ? {} : null)}]))
    };
    ctx.sKey = name => C.subjKey(ctx.SUBJ.id, name);
    ctx.sDev = name => C.subjDev(ctx.SUBJ.id, name);
    ctx.inSubject = (id, fn) => {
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
    };
  }
  // the served models, held as a device that read ?stm=1 holds them (tests/stm.stub.js); a test overrides them
  Object.assign(ctx, held(ctx));
  vm.createContext(ctx);
  vm.runInContext(
    `const store = {get(k, d) { const v = keyGet(localStorage, k); return v === null ? d : JSON.parse(v); }, set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }, drop(k) { localStorage.removeItem(k); }, raw(k, t) { localStorage.setItem(k, t); }};
     const save = () => store.set(subjKey(SUBJ.id, 'progress'), P);\n` +
      /const loadData = [\s\S]*?;\n/.exec(prog)[0] +
      /const progData = [\s\S]*?\n};\n/.exec(prog)[0] +
      groups +
      fs.readFileSync(path.join(ROOT, 'sync.js'), 'utf8') +
      '\nbindSync = () => {};\nthis.A = {syncPush, syncPull, syncGet, sheetV, store, rvApplied, saveWait, SAVE_WAIT, setSaveMs: x => (saveMs = x), ACKED, ackedOf, anonResend, sendReports, signOutClear, repQueue, repScrub, repImgPend};' +
      (heard ? '\nverSeen = true;' : ''),
    ctx
  );
  const A = ctx.A;
  A.ctx = ctx;
  A.reqs = reqs;
  // One answer played here, as quiz.js answer leaves it: the record moved, the answer queued, a save due.
  A.play = (id, g = 'coral:genus:Acropora', ok = 1, t = T(n++)) => {
    const P = ctx.P,
      x = (P[g] = P[g] || {ok: 0, ko: 0, h: ''});
    x[ok ? 'ok' : 'ko']++;
    x.h = ((x.h || '') + (ok ? 1 : 0)).slice(-10);
    x.at = Date.parse(t); // as the game stamps it: two devices' records of one genus never read the same
    ctx.SYNC.log = [...(ctx.SYNC.log || []), qa(id, g, ok, t)];
    ctx.SYNC.dirty = true;
    A.store.set('reefid-sync-coral-progress', P);
  };
  return A;
}
let n = 0;
const T = i => new Date(Date.UTC(2026, 10, 8, 2, 0, 0) + 1000 * i).toISOString();
const qa = (id, g, ok, t) => ({
  id,
  t,
  g,
  a: ok ? g : g === 'coral:genus:Acropora' ? 'coral:genus:Montipora' : 'coral:genus:Acropora',
  ok: ok ? 1 : 0,
  m: 'quiz',
  ph: C.idDown(g).toLowerCase() + '-wide-1',
  ch: ['Acropora', 'Montipora', 'Porites', 'Pocillopora'].map(n => C.idUp(n, 'coral')).join(' '),
  e: 0.8,
  th: 1,
  nw: 1
});
module.exports = {page, qa, T, SV, DATA, withData, loadCodeGs, storage, URL0, holdsCode};
