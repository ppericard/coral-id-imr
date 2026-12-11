require('./slot.js').testGuard();
// One logged answer, end to end (docs/spec/answer.md; REE-284, the A27/F27 reconciliation's item 2): the written contract
// of an answer checked through the real code of every stage, on synthetic answers and the in-memory sheet (tests/gas.js;
// rule D1, nothing leaves this process). The device's recorder (quiz.js recordAnswer, logAnswer, winkAnswer, run from
// their source, model.js stubbed, core.js's scorer for real), the sender (sync.js syncOnce: every answer as queued), the
// sheet's intake (Code.gs doPost_, freshAnswers_, logAnswers_), its replay (replay_, core.js replayProgress) and the
// device's adoption (sync.js replayAdoptS, core.js replayAdopted, rule D9). The field table of docs/spec/answer.md is read
// here: a field added to an answer, a column or a replayed field needs its row there. A test named GAP pins today's
// behaviour where the code breaks the written contract (docs/spec/answer.md "Where the code breaks it"): it passes on
// today's code, and is turned round when the gap is closed (a separate PR, after Pierre's answer where one is needed).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const block = require('./block.js');
const C = require('../core.js');
const {loadCodeGs, bodyOf} = require('./gas.js');
const {held, STM} = require('./stm.stub.js');
const {synthLog} = require('./anslog.js');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  QUIZ = read('quiz.js'),
  CODE = read('tools/sync/Code.gs'),
  SPEC = read('docs/spec/answer.md'),
  DATA = require('../data.json'),
  DJSON = read('data.json'),
  CJSON = read('curation.json');
const whole = (src, from, file) => block(src, from, '\n}\n', {through: true, file});
const RECSRC = whole(QUIZ, 'function recordAnswer({', 'quiz.js'),
  LOGSRC = whole(QUIZ, 'function logAnswer(ans) {', 'quiz.js'),
  WINKSRC = whole(QUIZ, 'function winkAnswer(n, id, ids, p, tm) {', 'quiz.js'),
  // The Context field (cxField) and the name forms of Offered (choiceSub, nameForm), from their source too.
  CXSRC = block(QUIZ, 'const cxField = ', '\n', {file: 'quiz.js'}),
  FORMSRC = block(QUIZ, 'const choiceSub = ', "\n// A new question's clock", {file: 'quiz.js'});

// The field table of docs/spec/answer.md ("## The fields"): one row per key of a logged answer, its Answers column, and
// whether the replay reads it. No cell holds a pipe.
const FIELDS = SPEC.slice(SPEC.indexOf('\n## The fields'))
  .split('\n')
  .map(l => /^\| `([a-z]+)` \| ([A-Z][A-Za-z ]+) \| [^|]+ \| [^|]+ \| (yes|no) \|$/.exec(l))
  .filter(Boolean)
  .map(m => ({key: m[1], col: m[2], replayed: m[3] === 'yes'}));
const LOG = vm.runInContext('LOG', loadCodeGs().ctx);

// data.json and curation.json from GitHub main, as the script reads them for the corals' replay (Code.gs gen_, subjRpl_).
const withData = () => ({
  fetch: url =>
    /\/main\/data\.json$/.test(url)
      ? {getResponseCode: () => 200, getContentText: () => DJSON}
      : /\/main\/curation\.json$/.test(url)
        ? {getResponseCode: () => 200, getContentText: () => CJSON}
        : null
});
const copy = o => (o === undefined ? o : JSON.parse(JSON.stringify(o)));
// deepStrictEqual on plain copies: the queues, records and rows are made in other contexts (vm), whose arrays and objects
// have other prototypes.
const eq = (a, b, why) => assert.deepStrictEqual(copy(a), copy(b), why);
const T0 = Date.UTC(2026, 10, 20, 1, 0, 0),
  at = i => new Date(T0 + i * 20e3).toISOString();
const ph = (...f) => f.map(x => ({f: x, view: 'wide'}));

// The device's recorder: quiz.js recordAnswer, logAnswer and winkAnswer from their source, with core.js's scorer, answer
// id and content version for real and model.js / app.js stubbed (as tests/liveclass.test.js recApp). SUBJ: the subject
// on screen; SYNC: the account whose queue (SYNC.log) logAnswer fills; extra: stubs replaced. ctx.P is the device's
// progress of that subject.
const DIFF = {'acropora-wide-1': 0.35, 'porites-wide-2': -0.2, 'pocillopora-wide-3': 0.6},
  GD = {'coral:genus:Acropora': 0.1, 'coral:genus:Porites': -0.05};
function recorder(SUBJ, SYNC, extra = {}) {
  const P = {},
    zero = () => 0;
  const ctx = {
    console,
    crypto: require('crypto').webcrypto,
    P,
    SUBJ,
    SYNC,
    SYNC_URL: 'https://script.google.com/macros/s/test/exec',
    PICKD: {SINGLE: 0.5},
    GX: n => (n ? {} : null),
    st: n => P[n] || (P[n] = {ok: 0, ko: 0, streak: 0}), // app.js st
    dropPlans() {},
    mxRecalc: f => f(),
    memRecalc() {},
    pmem: zero,
    scoreInputs: C.scoreInputs,
    scoreAnswer: C.scoreAnswer,
    scoreLog: C.scoreLog,
    contrastQ: C.contrastQ,
    fmtOf: C.fmtOf,
    fmtOff: C.fmtOff,
    pfmt: () => ({}),
    photoDiff: (t, p) => DIFF[p.f] || 0,
    famOf: () => -0.12,
    confTerm: zero,
    pgLook: () => false,
    startP: zero,
    genusDiff: t => GD[t] || 0,
    photoTimeQ: () => undefined, // no photo time term (quiz.js photoTimeQ: stubbed)
    varRight() {},
    EXAM: {n: 5},
    TYPED: {exam: 2},
    examPassed: () => false,
    // model.js: a species' box and group exam (these answers' units are families and corals: none)
    boxQual: () => false,
    boxAnswer() {},
    grpLearn: () => [],
    mxKept: () => true,
    speciesShown: () => '',
    rankOf: () => '',
    unitRankOf: C.unitRankOf,
    unitName: () => '',
    answerId: C.answerId,
    // quiz.js cvField (app.js contentVer): the content version of the units in force, made by core.js.
    cvField: () => ({cv: C.contentVersion(SUBJ, {}, ['d1', 'p1'], '')}),
    TYPEDQ_RJ: 10,
    HOLDS: 0,
    holdStep() {},
    startStep() {},
    comebackStep() {},
    answeredAt() {},
    save() {},
    renamedId: C.renamedId,
    unitIn: C.unitIn,
    WINK_MODE: C.WINK_MODE,
    // The Context (quiz.js cxField: core.js ctxOf, rvOf; sync.js appVer, the build stamp app() below reads) and the
    // Offered (core.js offerOf; app.js uplain and kindOf: a coral genus, a scientific label of no kind).
    ctxOf: C.ctxOf,
    rvOf: C.rvOf,
    appVer: () => '900-abc1234',
    offerOf: C.offerOf,
    uplain: () => false,
    kindOf: () => '',
    // The selection record (quiz.js recordAnswer adds pd to the question's sl: model.js selRec and r2, core.js holdE).
    selRec: o => Object.fromEntries(C.SEL_KEYS.filter(k => o[k] !== undefined && o[k] !== '').map(k => [k, o[k]])),
    r2: x => Math.round(x * 100) / 100,
    holdE: C.holdE,
    // model.js stateQ: the player state's inputs of a question, under the subject's rules in force with the model the
    // sheet serves (tests/stm.stub.js STM, the scheme's ids the device holds), the first-launch answer none
    stateQ: x => (C.stateOn(SUBJ.id) ? C.stateQuestion(STM[SUBJ.id], x.t, C.fmtOf(x.mq, (x.chs || []).length), x.seen, '') : null),
    ...extra
  };
  vm.createContext(ctx);
  vm.runInContext(RECSRC + LOGSRC + WINKSRC + CXSRC + ';\n' + FORMSRC, ctx);
  return ctx;
}
const CORAL = () => C.subjectOf('coral');
const CH = ['coral:genus:Acropora', 'coral:genus:Montipora', 'coral:genus:Pocillopora', 'coral:genus:Porites'];
// Three coral answers that carry every field a coral answer can: a right photo-quiz answer with its seconds, a photo
// enlarged and its question's selection record (sl: quiz.js selPlan, model.js shadowDraw; the answer adds pd), a Find the X
// miss (the photo tapped, pa), a typed miss (the text, its spelling step, a try refused).
const SL = {
  v: 1,
  t: 0.85,
  r: 'draw',
  pp: 0.77,
  sa: ['coral:genus:Montipora', 0.81],
  sb: ['coral:genus:Porites', 0.9],
  fb: 'one',
  pl: 'k3x9a0b2'
};
const CORAL_Q = [
  {
    cur: 'quiz',
    mq: 'quiz',
    target: 'coral:genus:Acropora',
    c: 'coral:genus:Acropora',
    k: 4,
    chs: CH,
    ph: ph('acropora-wide-1'),
    tm: {rt: 4.2, zm: 1},
    sl: SL
  },
  {
    cur: 'quiz',
    mq: 'quiz|f',
    target: 'coral:genus:Porites',
    c: 'coral:genus:Montipora',
    k: 4,
    chs: CH,
    ph: ph('porites-wide-2'),
    tm: {rt: 7.5},
    tap: {f: 'montipora-wide-9'},
    // its four tiles, the choices (quiz.js answer: SHOWNQ[4].find), the photo of the unit asked among them
    fx: [
      {n: 'coral:genus:Acropora', p: {f: 'acropora-wide-4'}},
      {n: 'coral:genus:Montipora', p: {f: 'montipora-wide-9'}},
      {n: 'coral:genus:Pocillopora', p: {f: 'pocillopora-wide-5'}},
      {n: 'coral:genus:Porites', p: {f: 'porites-wide-2'}}
    ]
  },
  {
    cur: 'quiz',
    mq: 'quiz|t',
    target: 'coral:genus:Pocillopora',
    c: 'coral:genus:Porites',
    k: Infinity,
    chs: [],
    ph: ph('pocillopora-wide-3'),
    tm: {rt: 11},
    tq: {text: 'porites', sp: {r: 0}, rj: ['pocilopra']}
  }
];
const coralAnswers = (D, from = 0) => CORAL_Q.forEach((q, i) => D.recordAnswer({...q, at: at(from + i)}));
// A fish answer (the names at its rank and the species shown, tn ta sp) and a surprise card's (winkAnswer), in the same
// account's queue: every subject's answers go one way (quiz.js logAnswer).
// (the fish's units are spelt in the id scheme since step 6b of REE-256)
const FAM = ['fish:family:Damselfishes', 'fish:family:Wrasses', 'fish:family:Gobies', 'fish:family:Blennies'];
function fishAnswers(SYNC) {
  const F = recorder(C.subjectOf('fish'), SYNC, {
    rankOf: () => 'family',
    uplain: () => true, // a fish family: its common name, upright
    unitName: n => C.idParts(n).key,
    speciesShown: () => 'Chromis ternatensis'
  });
  F.recordAnswer({cur: 'quiz', mq: 'quiz', target: FAM[0], c: FAM[1], k: 4, chs: FAM, ph: ph('fi100200300'), tm: {rt: 3.1}, at: at(3)});
  F.logAnswer(
    F.winkAnswer('fish:family:Groupers', 'fish:family:Groupers', ['fish:family:Groupers', ...FAM.slice(1)], {f: 'fi100200301'}, {rt: 2})
  );
  return F;
}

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
// The device's sync code: sync.js as the page runs it, app.js's globals stubbed, talking to the in-memory sheet (as
// tests/adopt.test.js app). sheet: {get, post} (a loadCodeGs() sheet or a wrapper; a post answering an Error is a reply
// that never came). v: the script version every reply says (an older sheet); av: false, a page with no build stamp
// (appVer ''). seen: the device has seen that version in an earlier reply (sync.js SHEETV: the photo statistics at launch,
// an earlier save), else it knows none (sheetV: the floor). extra: globals replaced (rvOf: the rules this app knows).
const VERSION = vm.runInContext('VERSION', loadCodeGs().ctx),
  // The version the device reads in the sheet's replies by default: the script's own, or past every gate when a branch
  // adds one above it (its gate waits for the integrator's assign, rule D3; the script that stores the field is the
  // next version, this one's code).
  SAYS = Math.max(
    VERSION,
    ...Object.keys(C)
      .filter(k => /_SHEET$/.test(k) && Number.isFinite(C[k]))
      .map(k => C[k])
  );
function app({sheet, SYNC = null, P = {}, ls = {}, v = SAYS, av = true, seen = true, extra = {}} = {}) {
  if (seen) ls = {'reefid-sheet-v': JSON.stringify(v), ...ls};
  const prog = read('progress.js'),
    appjs = read('app.js'),
    groups = /const GROUPS_KEY = [\s\S]*?\nconst subjOpen = .*\n/.exec(appjs)[0],
    loadData = /const loadData = [\s\S]*?;\n/.exec(prog)[0],
    progData = /const progData = [\s\S]*?\n};\n/.exec(prog)[0],
    sent = [],
    got = [];
  const answer = (u, o) => {
    const url = new URL(String(u)),
      body = o && o.body ? bodyOf(o.body) : null;
    sent.push(body || Object.fromEntries(url.searchParams));
    let j = body ? sheet.post(body) : sheet.get(Object.fromEntries(url.searchParams));
    if (j instanceof Error) return (got.push(j), Promise.reject(j));
    if (v !== undefined) j = {...j, v};
    got.push(j);
    return Promise.resolve({json: () => copy(j)});
  };
  const stamp = sel =>
    !av ? null : /^link/.test(sel) ? {href: 'https://x.test/app.js?v=abc1234'} : /^meta/.test(sel) ? {content: '900'} : null;
  const ctx = {
    ...C,
    console,
    crypto: require('crypto').webcrypto,
    localStorage: storage(ls),
    sessionStorage: storage(),
    location: {hash: '', reload() {}},
    hashNow: () => '',
    IS_ADMIN: false,
    showSubj() {},
    document: {
      addEventListener() {},
      getElementById: () => ({}),
      querySelector: stamp,
      querySelectorAll: () => [],
      visibilityState: 'visible'
    },
    window: {addEventListener() {}},
    navigator: {onLine: true, userAgent: 'Mozilla/5.0 (node test)'},
    setInterval: () => 0,
    setTimeout: () => 0,
    clearTimeout() {},
    ...require('./subj.stub.js')(),
    SYNC_URL: 'https://script.google.com/macros/s/test/exec',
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
    achMerge() {},
    route() {},
    slateGenera: () => [],
    scaleUnits: () => [],
    level: () => ['new'],
    progPct: () => 0,
    boardOn: () => true,
    BOARD: 'reefid-sync-board',
    boardT: () => 0,
    showBoardSet() {},
    INTRO: {KEY: 'reefid-sync-coral-intro', OFFER: {KEY: 'reefid-sync-coral-intro-offer'}},
    introMerge() {},
    introReset() {},
    startMerge() {},
    BASICS_KEY: 'reefid-basics',
    Q: {},
    saveQ() {},
    showBon() {},
    prog() {},
    ...extra
  };
  // the served models, held as a device that read ?stm=1 holds them (tests/stm.stub.js), unless the test passes its own
  if (!('stateModels' in extra)) Object.assign(ctx, held(ctx));
  vm.createContext(ctx);
  vm.runInContext(
    `const store = {get(k, d) { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }, set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }, drop(k) { localStorage.removeItem(k); }, raw(k, t) { localStorage.setItem(k, t); }};
     const save = () => store.set('reefid-sync-coral-progress', P);\n` +
      loadData +
      progData +
      groups +
      read('sync.js') +
      '\nbindSync = () => {};\nthis.A = {syncPush, syncPull, rvApplied, sheetV, store, sendAnon, loadStats};',
    ctx
  );
  return Object.assign(ctx.A, {ctx, sent, got});
}
const saves = A => A.sent.filter(b => Array.isArray(b.answers));
const answersTab = s => {
  const [H, ...R] = s.sheets.Answers.rows;
  return {H, R, byId: id => R.find(r => r[H.indexOf('Id')] === id)};
};
// What logAnswers_ writes in a field's column, from the entry sent: blank for a field the entry has none of; the Context
// always, the script's version added, then the selection record as s when it checks (Code.gs context_: cx and sl share it).
const cellOf = (a, key) =>
  key === 'cx' || key === 'sl'
    ? JSON.stringify({...C.ctxRec(a.cx), v: VERSION, ...(C.selCheck(a.sl) ? {s: C.selCheck(a.sl)} : {})})
    : a[key] === undefined
      ? ''
      : ['sc', 'rj', 'of'].includes(key)
        ? JSON.stringify(a[key])
        : a[key];
const cellIs = (cell, a, key) => (key === 't' ? new Date(cell).getTime() === Date.parse(a.t) : cell === cellOf(a, key));

test('the field table of docs/spec/answer.md names every key the producers build, every column the sheet writes, and what the replay reads', () => {
  const keys = FIELDS.map(f => f.key);
  assert.ok(keys.length >= 20, 'the table is read: ' + keys.join(' '));
  assert.strictEqual(new Set(keys).size, keys.length, 'a key once');
  // The Answers columns: the table's, and the two a send gives every row (the account's name, the device's id: Code.gs
  // logAnswers_ name, dev), in Code.gs LOG; none left out. Two keys share one column: cx and sl, the Context.
  eq([...new Set([...FIELDS.map(f => f.col), 'Name', 'Device'])].sort(), [...LOG].sort());
  eq(
    FIELDS.filter(f => f.col === 'Context').map(f => f.key),
    ['cx', 'sl']
  );
  // Code.gs logAnswers_ reads exactly the table's keys from an entry (the rest of an entry is never stored).
  const intake = whole(CODE, 'function logAnswers_(name, answers, seen0, dev){', 'Code.gs');
  eq([...new Set(intake.match(/\ba\.[a-z]+\b/g).map(x => x.slice(2)))].sort(), [...keys].sort());
  // The replay reads (core.js logRow, the device's own rows; Code.gs rowOf_ reads the same columns) the rows marked yes.
  const replayed = [
    ...new Set(
      C.logRow
        .toString()
        .match(/\ba\.[a-z]+\b/g)
        .map(x => x.slice(2))
    )
  ].sort();
  eq(
    replayed,
    FIELDS.filter(f => f.replayed)
      .map(f => f.key)
      .sort()
  );
  // The producers build only keys of the table, and between them every one (the fish answer gives tn, ta, sp).
  const SYNC = {name: 'Ana', pin: '1234', log: []};
  coralAnswers(recorder(CORAL(), SYNC));
  fishAnswers(SYNC);
  const built = new Set(SYNC.log.flatMap(a => Object.keys(a)));
  eq(
    [...built].filter(k => !keys.includes(k)),
    [],
    'keys outside the table'
  );
  eq(
    keys.filter(k => !built.has(k)),
    [],
    'keys these synthetic answers do not exercise'
  );
  // No version gate trims a field of the copy sent: the floor is the version that stores them all (core.js SHEET_FLOOR), and
  // the spec says so.
  assert.ok(!('logOut' in C), 'no logOut: the queue is sent as it is');
  assert.ok(SPEC.includes('The app sends every field'), 'docs/spec/answer.md says no gate trims the copy sent');
});

test('one answer end to end: built, queued, sent, logged, replayed and adopted with the same fields and the same id', async () => {
  const s = loadCodeGs(withData()),
    SYNC = {name: 'Ana', pin: '1234', log: []},
    D = recorder(CORAL(), SYNC);
  coralAnswers(D);
  fishAnswers(SYNC);
  // Built and queued: each answer once, its attempt id made on the device (core.js answerId: 16 characters).
  const queue = copy(SYNC.log),
    ids = queue.map(a => a.id);
  assert.strictEqual(queue.length, 5);
  assert.strictEqual(new Set(ids).size, 5);
  ids.forEach(id => assert.match(id, /^[a-z0-9]{16}$/));
  queue.forEach(a => assert.match(a.cv, /^c[a-z0-9]{1,15}$/));
  const before = copy(D.P);
  // Sent: the save carries the queue as it is (this sheet is past every gate), the app's version, the rules version it
  // applied (0 on a new device) and the device's id.
  const A = app({sheet: s, SYNC, P: D.P});
  await A.syncPush();
  const [body] = saves(A);
  eq(body.answers, queue);
  assert.match(body.av, /^900-abc1234$/);
  assert.strictEqual(body.rv, 0);
  assert.match(body.dev, /^[a-z0-9]{8,16}$/);
  // Logged: one row per answer, each field in its column (the table), the account's name and the device's id in each.
  const {H, R, byId} = answersTab(s);
  eq(H, [...LOG]);
  assert.strictEqual(R.length, 5);
  for (const a of queue) {
    const r = byId(a.id);
    assert.ok(r, 'logged: ' + a.id);
    assert.strictEqual(r[H.indexOf('Name')], 'Ana');
    assert.strictEqual(r[H.indexOf('Device')], body.dev);
    for (const f of FIELDS) assert.ok(cellIs(r[H.indexOf(f.col)], a, f.key), `${a.m} ${f.key}: ${JSON.stringify(r[H.indexOf(f.col)])}`);
  }
  // Acknowledged: the reply says log, and the queue is empty.
  const reply = A.got.find(j => j && j.log);
  assert.strictEqual(reply.v, SAYS, 'every reply says the script version');
  eq(SYNC.log, []);
  // Replayed: the reply to a save that applied rules 0 carries the corals' replay under the sheet's rules version, over
  // the corals' answers only (the fish answer is the fish replay's, the surprise card nobody's), ids included.
  assert.strictEqual(reply.replay.rv, C.rvOf('coral'));
  assert.strictEqual(reply.replay.n, 3);
  eq([...reply.replay.ids].sort(), ids.slice(0, 3).sort());
  // Adopted (rule D9): the version marked applied, and the device's state is the replay's: every field the device's
  // record holds is the same after the adoption, no unit more or less; the adoption adds its marks (pm, rv) and the
  // time of the unit's last answer (at, model.js answeredAt, stubbed here).
  assert.strictEqual(A.rvApplied(), C.RV);
  eq(Object.keys(D.P).sort(), Object.keys(before).sort());
  // Lost: only u, the scorer's count of answers that moved a unit's bar, which the replay keeps for itself (core.js
  // replayedOf reads it, REPLAYED leaves it out; nothing on the device reads it). Added: the adoption's marks (pm, rv),
  // the time of the last answer (at: model.js answeredAt, stubbed here) and an empty photo record on a unit only named.
  for (const g of Object.keys(before)) {
    const lost = Object.keys(before[g]).filter(f => JSON.stringify(D.P[g][f]) !== JSON.stringify(before[g][f])),
      added = Object.keys(D.P[g]).filter(f => !(f in before[g]));
    eq(lost, 'u' in before[g] ? ['u'] : [], `${g}: fields changed by the adoption`);
    assert.ok(
      added.every(f => ['at', 'pm', 'rv', 'ps'].includes(f)),
      `${g}: added ${added}`
    );
    if (added.includes('ps')) eq(D.P[g].ps, {}, g);
  }
});

test('a resend after a lost reply is logged once; the acknowledgement drops from the queue only what that send carried', async () => {
  const s = loadCodeGs(withData()),
    SYNC = {name: 'Ana', pin: '1234', log: []},
    D = recorder(CORAL(), SYNC);
  coralAnswers(D);
  const first = SYNC.log.map(a => a.id);
  // The sheet logs the first save, its reply never comes; the next answer is given while the resend is on its way.
  let lose = true,
    during = null;
  const sheet = {
    get: q => s.get(q),
    post: b => {
      const r = s.post(b);
      if (b.ld) return r; // a load by POST (sync.js LOADPOST_SHEET) is no save: the resend is the next save, not the load before it
      if (during) (during(), (during = null));
      if (lose && b.answers) return ((lose = false), new Error('reply lost'));
      return r;
    }
  };
  const A = app({sheet, SYNC, P: D.P});
  await A.syncPush();
  assert.strictEqual(answersTab(s).R.length, 3, 'logged');
  eq(
    SYNC.log.map(a => a.id),
    first,
    'kept: the device does not know'
  );
  // The resend's reply acknowledges what it carried: the answer given meanwhile stays queued, and goes with the next save
  // (here at once: the reply brought the replay the device asked for, adopted, then saved again).
  during = () => D.recordAnswer({...CORAL_Q[0], at: at(9)});
  await A.syncPush();
  const [, resend, next] = saves(A);
  eq(
    resend.answers.map(a => a.id),
    first,
    'sent again as they are'
  );
  assert.strictEqual(next.answers.length, 1);
  const x = next.answers[0];
  assert.ok(!first.includes(x.id), 'the answer given during the resend, in the save after it');
  eq(
    answersTab(s).R.map(r => r[7]),
    [...first, x.id],
    'nothing logged twice'
  );
  eq(SYNC.log, []);
  // An id twice in one send, an id sent again by an anonymous send of the same device: logged once (Code.gs newIds_).
  const y = {...x, id: C.answerId()};
  assert.ok(s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, answers: [y, y], av: '900-x'}).log);
  assert.ok(s.post({anon: 'abcdefghij', anonAnswers: [x, y], av: '900-x'}).log);
  const {R, H} = answersTab(s);
  assert.strictEqual(R.length, 5);
  assert.strictEqual(R.filter(r => r[H.indexOf('Id')] === y.id).length, 1);
  assert.strictEqual(R.filter(r => r[H.indexOf('Name')] === '~anon abcdefghij').length, 0);
});

test('the script keeps only the fields it knows', async () => {
  // A field this script does not know (an app ahead of it), and one its scoring record does not: the same row as without.
  const SYNC = {name: 'Ana', pin: '1234', log: []};
  coralAnswers(recorder(CORAL(), SYNC));
  const [a] = SYNC.log,
    row = e => {
      const s = loadCodeGs();
      s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, answers: [e], av: '900-x'});
      return answersTab(s).byId(a.id);
    };
  eq(row({...a, zz: 'later', sc: {...a.sc, q9: 1}}), row(a));
});

test('Context and Offered (REE-311 point 8, REE-26 point 11(b)): every format says what produced it and what it showed; logged only, the replay unchanged', async () => {
  const SYNC = {name: 'Ana', pin: '1234', log: []};
  coralAnswers(recorder(CORAL(), SYNC));
  fishAnswers(SYNC);
  // A duel (two names), a live answer (its labels alone, live.js liveLog) and a typed species by its scientific name.
  const D = recorder(CORAL(), SYNC, {
    kindOf: n => (n === 'coral:genus:Acropora' ? 'sci' : ''),
    rankOf: n => (n === 'coral:genus:Acropora' ? 'species' : '')
  });
  D.recordAnswer({
    cur: 'quiz-duel',
    mq: 'quiz-duel',
    target: 'coral:genus:Porites',
    c: 'coral:genus:Porites',
    k: 2,
    chs: ['coral:genus:Porites', 'coral:genus:Montipora'],
    ph: ph('porites-wide-2'),
    at: at(5)
  });
  D.recordAnswer({...CORAL_Q[0], cur: 'live', mq: 'live', form: () => 'c', at: at(6)});
  D.recordAnswer({...CORAL_Q[2], target: 'coral:genus:Acropora', ph: ph('acropora-wide-1'), at: at(7)});
  const [quiz, find, typed, fish, wink, duel, live, sci] = copy(SYNC.log),
    T = (u, f) => ['t', u, f],
    Cs = (L, f) => L.map(u => ['c', u, f]);
  eq(quiz.of, [T('coral:genus:Acropora', 'acropora-wide-1'), ...Cs(CH, 's')], '4 choices: the photo asked, then the names in order');
  eq(
    find.of,
    [
      ['a', 'coral:genus:Porites', 's'],
      ['d', 'coral:genus:Acropora', 'acropora-wide-4'],
      ['d', 'coral:genus:Montipora', 'montipora-wide-9'],
      ['d', 'coral:genus:Pocillopora', 'pocillopora-wide-5'],
      T('coral:genus:Porites', 'porites-wide-2')
    ],
    'Find the X: the name asked, then the four tiles, the decoys d'
  );
  eq(typed.of, [T('coral:genus:Pocillopora', 'pocillopora-wide-3'), ['r', 'genus', 'names']], 'typed: the option set as its rule');
  eq(sci.of, [T('coral:genus:Acropora', 'acropora-wide-1'), ['r', 'species:sci', 'names']], 'a species typed by its scientific name');
  eq(fish.of, [T('fish:family:Damselfishes', 'fi100200300'), ...Cs(FAM, 'c')], 'a fish family by its common name');
  eq(wink.of, [T('fish:family:Groupers', 'fi100200301'), ...Cs(['fish:family:Groupers', ...FAM.slice(1)], 'c')], 'a surprise card');
  eq(duel.of, [T('coral:genus:Porites', 'porites-wide-2'), ...Cs(['coral:genus:Porites', 'coral:genus:Montipora'], 's')], 'a duel');
  eq(live.of, [T('coral:genus:Acropora', 'acropora-wide-1'), ...Cs(CH, 'c')], 'a live answer, its form as given');
  for (const a of [quiz, find, typed, duel, live, sci])
    eq(
      a.cx,
      {b: '900-abc1234', r: C.rvOf('coral'), f: C.SEL_FMT},
      'the build, the coral rules version, the format (3: the corals’ units are spelt in the scheme, and the selection record)'
    );
  // (record format 3: the fish's units are spelt in the id scheme, ansFmtOf)
  for (const a of [fish, wink]) eq(a.cx, {b: '900-abc1234', r: C.rvOf('fish'), f: C.SEL_FMT}, "the fish's own rules version");
  assert.notStrictEqual(C.rvOf('fish'), C.rvOf('coral'), 'two rules versions told apart');
  for (const a of SYNC.log) assert.ok(C.offerRec(a.of), `${a.m}: the sheet keeps it whole`);
  // Logged: the Context with the script's version added, the Offered as sent.
  const s = loadCodeGs(withData()),
    sent = copy(SYNC.log);
  const A = app({sheet: s, SYNC, P: {}});
  await A.syncPush();
  const {H, byId} = answersTab(s),
    cx = H.indexOf('Context'),
    of = H.indexOf('Offered');
  eq(H.slice(-2), ['Context', 'Offered'], 'the two new columns at the end');
  assert.strictEqual(byId(find.id)[cx], JSON.stringify({b: '900-abc1234', r: C.rvOf('coral'), f: C.SEL_FMT, v: VERSION}));
  assert.strictEqual(byId(quiz.id)[cx], JSON.stringify({b: '900-abc1234', r: C.rvOf('coral'), f: C.SEL_FMT, v: VERSION, s: quiz.sl}));
  for (const a of sent) assert.strictEqual(byId(a.id)[of], JSON.stringify(a.of), a.m);
  // An old app (no cx, no of): the Context says the script that logged it, the Offered is blank. A Context field that
  // fails its check is left out; an Offered with one item that fails is blank, never a part of what was shown.
  const one = (e, x) => {
    const t = loadCodeGs();
    t.post({name: 'Ana', pin: '1234', data: {}, summary: {}, answers: [e], av: '900-x'});
    return answersTab(t).byId(e.id)[LOG.indexOf(x)];
  };
  const bare = (({cx: _, of: __, sl: ___, ...x}) => x)(quiz);
  assert.strictEqual(one(bare, 'Context'), JSON.stringify({v: VERSION}));
  assert.strictEqual(one(bare, 'Offered'), '');
  assert.strictEqual(one({...bare, cx: {b: '=HYPERLINK("x")', r: -1, f: 1, v: 999}}, 'Context'), JSON.stringify({f: 1, v: VERSION}));
  for (const bad of [
    [...quiz.of, ['x', 'coral:genus:Acropora', 's']],
    [...quiz.of, ['c', 'coral:genus:Acropora', 'latin']],
    [...quiz.of, ['t', '=1+1', 'p1']],
    [...quiz.of, ['t', 'coral:genus:Acropora', 'a b']],
    [...quiz.of, ['r', 'Genus', 'names']],
    [...quiz.of, ['c', 'coral:genus:Acropora']],
    'not a list',
    []
  ])
    assert.strictEqual(one({...quiz, of: bad}, 'Offered'), '', JSON.stringify(bad));
  // The caps (core.js OF_MAX), sized for the long readable ids to come (REE-311 point 9: subject:rank:Key, at most 33
  // characters measured): a Find the X on such ids and 32-character photos is kept whole, far under the cell's cap; a unit
  // past 80 characters, a 13th item or a cell past 2,000 characters is not. The ids name no subject: the sheet brings an id of
  // the new form to the form it keeps before the cap reads it (tests/idboth.test.js).
  const long = n => ('unit:species:' + n.repeat(40)).slice(0, 33),
    lf = ['a', 'b', 'c', 'd'].map(x => [long(x), ('fi' + x).padEnd(32, '9')]),
    big = offer => one({...quiz, of: offer}, 'Offered');
  const lfx = C.offerOf({t: lf[0][0], tiles: lf, form: () => 'cs'});
  assert.strictEqual(big(lfx), JSON.stringify(lfx));
  assert.ok(JSON.stringify(lfx).length < C.OF_MAX.cell / 4, JSON.stringify(lfx).length);
  assert.strictEqual(big([['t', 'A' + 'x'.repeat(C.OF_MAX.unit), 'p1']]), '');
  assert.strictEqual(big(Array.from({length: C.OF_MAX.n + 1}, () => ['t', 'coral:genus:Acropora', 'p1'])), '');
  assert.strictEqual(big(Array.from({length: C.OF_MAX.n}, () => ['t', 'A'.repeat(80), 'p'.repeat(80)])), '', 'past 2,000 characters');
  // Logged only: the replay of the same answers with and without the two fields is the same (rule D5 untouched).
  const replay = L => {
    const t = loadCodeGs(withData());
    t.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: L, av: '900-x'});
    return t.get({name: 'Ana', pin: '1234', rv: '0', av: '900-x'}).replay;
  };
  const without = sent.map(({cx: _, of: __, sl: ___, ...x}) => x);
  eq(replay(sent).rec, replay(without).rec);
  eq(C.logRow(sent[0], 'me'), C.logRow(without[0], 'me'), "the device's own rows too");
});

// The selection record (REE-377 step 2; docs/LEARNING.md "Selection in shadow"; docs/spec/answer.md "Context"): the entry's
// sl, which the answer completes with pd, is kept in the Context as s after the script's version; each key checked, an
// unknown one left out, a record with a key that fails (or past SEL_MAX characters, or with no v or route) left out whole,
// the answer logged as ever. Logged only: the sheet's replay and the device's rows are the same with it and without it, so
// no rules version (rule D5).
// The ultimate exam's question (quiz.js quizUltimate, the game stubbed): shown with its record, route exam, from its first
// showing (the one its answer logs: selShow), and again when it comes back unanswered.
test('the selection record: an ultimate exam question shows with it, route exam, first drawn or come back', () => {
  const src = whole(QUIZ, 'function quizUltimate() {', 'quiz.js'),
    shown = [],
    ctx = {
      ULTRUN: {s: 'fish', q: null, on: true},
      ultState: () => 'run',
      ultOf: () => ({t0: 5, k: 3}),
      ultQuestion: () => ({t: 'A', ch: ['A', 'B', 'C', 'D'], set: {shown: [{f: 'a1'}], ult: 1}, typed: false}),
      pool: () => ['A', 'B', 'C', 'D'],
      introduced: () => true,
      selPlan: (q, r) => ({v: 1, r, pp: 0.7, of: q[1]}),
      selShow: (cur, t, sl) => shown.push([cur, t, sl]),
      question() {},
      GX: () => ({}),
      SUBJ: {one: 'family'},
      $v: {querySelector: () => null},
      ultBar: () => ''
    };
  vm.createContext(ctx);
  vm.runInContext(src + '\nthis.quizUltimate = quizUltimate;', ctx);
  ctx.quizUltimate();
  ctx.quizUltimate(); // come back unanswered: the kept question
  eq(shown, [
    ['quiz', 'A', {v: 1, r: 'exam', pp: 0.7, of: 'A'}],
    ['quiz', 'A', {v: 1, r: 'exam', pp: 0.7, of: 'A'}]
  ]);
});

test('the selection record: logged in the Context as s, each key checked, the replay unchanged with it or without it', async () => {
  const SYNC = {name: 'Ana', pin: '1234', log: []};
  coralAnswers(recorder(CORAL(), SYNC));
  const [quiz, find] = copy(SYNC.log);
  // The answer adds the prediction as scored (pd: the scorer's e with its format's offset, core.js holdE, to 0.01) to the
  // question's record, in the record's key order; an answer whose question has none carries none.
  eq(Object.keys(quiz.sl), ['v', 't', 'r', 'pp', 'pd', 'sa', 'sb', 'fb', 'pl']);
  eq({...quiz.sl, pd: undefined}, {...SL, pd: undefined});
  assert.strictEqual(quiz.sl.pd, Math.round(100 * C.holdE(quiz.e, quiz.m, quiz.ch, quiz.sc)) / 100);
  assert.ok(!('sl' in find), 'no record, no key');
  eq(C.selCheck(quiz.sl), quiz.sl, 'the sheet keeps it whole');
  const one = e => {
    const t = loadCodeGs();
    t.post({name: 'Ana', pin: '1234', data: {}, summary: {}, answers: [e], av: '900-x'});
    return JSON.parse(answersTab(t).byId(e.id)[LOG.indexOf('Context')]);
  };
  eq(one(quiz), {...quiz.cx, v: VERSION, s: quiz.sl});
  eq(Object.keys(one(quiz)), ['b', 'r', 'f', 'v', 's'], 'after the script’s version');
  // Every route the record names, and an Again's waiting age.
  for (const r of C.SEL_ROUTES) eq(one({...quiz, sl: {v: 1, r, pp: 0.5}}).s, {v: 1, r, pp: 0.5}, r);
  eq(one({...quiz, sl: {v: 1, t: 0.85, ta: 0.9, r: 'again', pp: 0.62, pd: 0.6, wa: 7}}).s, {
    v: 1,
    t: 0.85,
    ta: 0.9,
    r: 'again',
    pp: 0.62,
    pd: 0.6,
    wa: 7
  });
  // An unknown key is left out; a key that fails leaves the record out whole, never a part of it; the Context stays.
  eq(one({...quiz, sl: {...quiz.sl, zz: 'later'}}).s, quiz.sl);
  for (const bad of [
    {...quiz.sl, r: 'lottery'},
    {...quiz.sl, v: 0},
    {...quiz.sl, pp: 1.2},
    {...quiz.sl, pd: '0.8'},
    {...quiz.sl, wa: -1},
    {...quiz.sl, wa: 2.5},
    {...quiz.sl, sa: ['=HYPERLINK("x")', 0.8]},
    {...quiz.sl, sb: ['coral:genus:Porites']},
    {...quiz.sl, fb: 'other'},
    {...quiz.sl, pl: 'ABCDEFGH'},
    {...quiz.sl, t: NaN},
    (({v: _, ...x}) => x)(quiz.sl),
    (({r: _, ...x}) => x)(quiz.sl),
    {...quiz.sl, sa: ['A'.repeat(81), 0.5]},
    'a text',
    [1, 2]
  ]) {
    const cx = one({...quiz, sl: bad});
    assert.ok(!('s' in cx), JSON.stringify(bad));
    eq(cx, {...quiz.cx, v: VERSION}, 'the Context as without it');
  }
  // The cap (SEL_MAX) holds the longest record whose keys all check (units of 80 characters, every number at full length),
  // so it only ever stops something no key check would.
  const X = 0.12345678901234568,
    longest = {
      v: 9999,
      t: X,
      ta: X,
      r: 'comeback',
      pp: X,
      pd: X,
      wa: 99999,
      sa: ['A'.repeat(80), X],
      sb: ['B'.repeat(80), X],
      fb: 'near',
      pl: 'abcdefgh'
    };
  assert.ok(JSON.stringify(longest).length <= C.SEL_MAX, JSON.stringify(longest).length);
  eq(one({...quiz, sl: longest}).s, longest);
  // The long readable ids to come (REE-311 point 9, 33 characters) fit far under the cap.
  const longSl = {...quiz.sl, sa: ['coral:species:' + 'x'.repeat(19), 0.81], sb: ['coral:species:' + 'y'.repeat(19), 0.9]};
  eq(one({...quiz, sl: longSl}).s, longSl);
  assert.ok(JSON.stringify(longSl).length < C.SEL_MAX / 2, JSON.stringify(longSl).length);
  // Logged only: the replay of the same answers with and without the record is the same (rule D5), on the sheet and on the
  // device (core.js logRow).
  const replay = L => {
    const t = loadCodeGs(withData());
    t.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: L, av: '900-x'});
    return t.get({name: 'Ana', pin: '1234', rv: '0', av: '900-x'}).replay;
  };
  const sent = copy(SYNC.log),
    without = sent.map(({sl: _, ...x}) => x);
  eq(replay(sent).rec, replay(without).rec);
  eq(C.logRow(sent[0], 'me'), C.logRow(without[0], 'me'));
  // The readers stop before the Context (Code.gs READ_W): no reader takes the record.
  assert.strictEqual(vm.runInContext('READ_W', loadCodeGs().ctx), LOG.indexOf('Context'));
});

test('a device that sends no av: its answers are logged as any; the sheet notes an old app; no rv, no replay', () => {
  const SYNC = {name: 'Ana', pin: '1234', log: []};
  coralAnswers(recorder(CORAL(), SYNC));
  const [a, b, c] = SYNC.log,
    s = loadCodeGs(withData()),
    olds = () => (s.sheets.Events ? s.sheets.Events.rows.slice(1).filter(r => r[2] === 'old') : []).map(r => r[3]);
  // A save and an anonymous send as an app before 2026-11-03 makes them: no av, no rv.
  const j = s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: [a]});
  assert.ok(j.ok && j.log);
  assert.ok(!('replay' in j), 'an app that says no rules version cannot adopt a replay: none');
  assert.ok(s.post({anon: 'abcdefghij', anonAnswers: [b]}).log);
  const {H, byId} = answersTab(s);
  for (const x of [a, b]) for (const f of FIELDS) assert.ok(cellIs(byId(x.id)[H.indexOf(f.col)], x, f.key), `${f.key}`);
  assert.strictEqual(byId(b.id)[0], '~anon abcdefghij');
  eq(olds(), ['app before 2026-11-03: save (Ana)', 'app before 2026-11-03: anonymous answers (~anon abcdefghij)']);
  // With a rules version and still no av: the replay comes (av is not read by the intake or the replay).
  const k = s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: [c], rv: 0});
  assert.strictEqual(k.replay.rv, C.rvOf('coral'));
  assert.strictEqual(k.replay.n, 2, "the name's two coral answers (the anonymous one is the device's)");
});

test('a long-offline queue reaches a newer sheet: logged once in its own time, replayed in time order, adopted only under rules this app knows', async () => {
  // Device B logs three answers first; device A, offline, had answered three before them (an earlier t).
  const s = loadCodeGs(withData()),
    late = loadCodeGs(withData()),
    QA = {name: 'Ana', pin: '1234', log: []},
    QB = {name: 'Ana', pin: '1234', log: []},
    DA = recorder(CORAL(), QA),
    DB = recorder(CORAL(), QB);
  coralAnswers(DA, 0);
  coralAnswers(DB, 30);
  const offline = copy(QA.log),
    online = copy(QB.log),
    save = (sh, L) => sh.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: L, av: '900-x'});
  assert.ok(save(s, online).log);
  // A's app knows one rules version less than the sheet replays with (a sheet updated while A was away).
  const behind = id => C.rvOf(id) - 1,
    A = app({sheet: s, SYNC: QA, P: DA.P, extra: {rvOf: behind}});
  await A.syncPush();
  const {H, R} = answersTab(s);
  eq(
    R.map(r => r[H.indexOf('Id')]),
    [...online, ...offline].map(a => a.id),
    'each once, after the rows already there'
  );
  R.slice(3).forEach((r, i) => assert.strictEqual(new Date(r[1]).getTime(), Date.parse(offline[i].t), 'its own time, not the send'));
  eq(QA.log, [], 'acknowledged');
  const reply = A.got.find(j => j && j.log && j.replay);
  assert.strictEqual(reply.replay.rv, C.rvOf('coral'));
  assert.strictEqual(A.rvApplied(), 0, 'rules newer than the app knows: not adopted, not marked applied');
  // The replay is in time order whatever order the answers reached the tab: the same as a tab that got them in order.
  save(late, offline);
  save(late, online);
  const load = sh => sh.get({name: 'Ana', pin: '1234', rv: '0', av: '900-x'}).replay;
  eq(load(s).rec, load(late).rec);
  assert.strictEqual(load(s).n, 6);
  // The same device once its app knows the sheet's rules: adopted, the log's six answers its state (rule D9).
  const A2 = app({sheet: s, SYNC: QA, P: DA.P});
  await A2.syncPush();
  assert.strictEqual(A2.rvApplied(), C.RV);
  const n = g => (DA.P[g].ok || 0) + (DA.P[g].ko || 0);
  eq(['coral:genus:Acropora', 'coral:genus:Porites', 'coral:genus:Pocillopora'].map(n), [2, 2, 2]);
});

test('GAP: a queue past 2,000 answers drops its oldest, never sent (quiz.js logAnswer; the offline guarantee is open)', () => {
  const SYNC = {name: 'Ana', pin: '1234', log: []},
    D = recorder(CORAL(), SYNC);
  for (let i = 0; i < 2001; i++)
    D.logAnswer({id: 'q' + i, t: at(i), g: 'coral:genus:Acropora', a: 'coral:genus:Acropora', ok: 1, m: 'quiz'});
  assert.strictEqual(SYNC.log.length, 2000);
  assert.strictEqual(SYNC.log[0].id, 'q1', 'q0 is gone from the device before the sheet had it');
});

const settle = () => new Promise(r => setImmediate(r)).then(() => new Promise(r => setImmediate(r)));
test('a device that has seen no version yet sends its answers whole, a save and an anonymous send (REE-351)', async () => {
  // A new device whose photo statistics' reply (sync.js loadStats, sheetSeen) has not come: sheetV is the floor until a
  // reply says the version. Nothing is trimmed for want of it: the floor is the version that stores every field.
  const s = loadCodeGs(withData()),
    SYNC = {name: 'Ana', pin: '1234', log: []};
  coralAnswers(recorder(CORAL(), SYNC));
  const queue = copy(SYNC.log),
    A = app({sheet: s, SYNC, seen: false});
  assert.strictEqual(A.sheetV(), C.SHEET_FLOOR, 'no version seen: the floor');
  await A.syncPush();
  const [body] = saves(A);
  eq(body.answers, queue, 'sent as queued, pa and cv included');
  assert.ok(queue.some(a => a.pa) && queue.every(a => a.cv));
  eq(SYNC.log, [], 'acknowledged');
  const {H, byId} = answersTab(s);
  for (const a of queue) {
    assert.strictEqual(byId(a.id)[H.indexOf('Content version')], a.cv);
    assert.strictEqual(byId(a.id)[H.indexOf('Photo answered')], a.pa || '');
  }
  // Not signed in: no load comes first, and the anonymous send goes at once, whole, whatever version is known.
  const s2 = loadCodeGs(withData()),
    AN = {name: '', pin: '', log: []};
  coralAnswers(recorder(CORAL(), AN));
  const B = app({
    sheet: s2,
    seen: false,
    ls: {'reefid-anon-id': JSON.stringify('abcdefghij'), 'reefid-anonq': JSON.stringify(AN.log)},
    extra: {performance: {now: () => 0}, setTimeout: f => 0}
  });
  B.sendAnon();
  await settle();
  const sent = B.sent.find(b => Array.isArray(b.anonAnswers));
  eq(sent.anonAnswers, AN.log, 'whole');
  eq(B.store.get('reefid-anon-queue', []), [], 'acknowledged');
  eq(B.store.get('reefid-anonq', null), null, 'the old key moved in (sync.js anonQIn)');
  const t = answersTab(s2);
  for (const a of AN.log) assert.strictEqual(t.byId(a.id)[t.H.indexOf('Content version')], a.cv);
});

test('an answer whose id the sheet refuses stays queued, goes again with the next sends, and leaves after 3 with an Events line (REE-351)', async () => {
  const s = loadCodeGs(withData()),
    SYNC = {name: 'Ana', pin: '1234', log: []};
  coralAnswers(recorder(CORAL(), SYNC));
  const [a, b, c] = SYNC.log,
    bad = [{...b, id: 'Not-An-Id'}, (({id, ...x}) => x)(c)];
  assert.ok(C.logIdOk(a.id) && !C.logIdOk(bad[0].id) && !C.logIdOk(bad[1].id), 'core.js logIdOk: the sheet’s rule');
  SYNC.log = [a, ...bad];
  const A = app({sheet: s, SYNC}),
    evs = () => (A.store.get('reefid-evq', []) || []).filter(e => e.k === 'sync').map(e => e.msg);
  // (a push may save twice: a replay adopted from the save's reply is saved again at once, syncOnce)
  const carried = () => saves(A).filter(x => x.answers.some(e => e.id === bad[0].id)).length;
  for (let i = 0; i < 5 && SYNC.log.length; i++) {
    await A.syncPush();
    if (carried() < 3) (eq(SYNC.log, bad, `kept after ${carried()} sends`), eq(evs(), []));
  }
  eq(saves(A)[0].answers, [a, ...bad], 'the first send carries all three');
  assert.strictEqual(carried(), 3, 'sent three times in all');
  eq(SYNC.log, [], 'after the third send they leave the queue');
  eq(evs(), ['answers whose id the sheet refuses, dropped after 3 sends: 2'], 'never silently');
  eq(A.store.get('reefid-refused', null), null, 'their count goes with them');
  eq(
    answersTab(s).R.map(r => r[7]),
    [a.id],
    'only the one with a valid id logged'
  );
  // The anonymous queue alike.
  const s2 = loadCodeGs(withData()),
    AN = {name: '', pin: '', log: []};
  coralAnswers(recorder(CORAL(), AN));
  const [x, y] = AN.log,
    z = {...y, id: 'NO'},
    B = app({sheet: s2, ls: {'reefid-anon-id': JSON.stringify('abcdefghij'), 'reefid-anonq': JSON.stringify([x, z])}});
  B.sendAnon();
  await settle();
  // (queued under the old key, moved in at start-up; whole, as LOG0 does not hold them here)
  const Q = 'reefid-anon-queue';
  eq(B.store.get(Q, []), [z], 'the refused one kept');
  eq(
    answersTab(s2).R.map(r => r[7]),
    [x.id]
  );
  // Any refused id obeys the bound, one named as an object's member included (Codex review #1636): after 3 sends it leaves.
  B.store.set(Q, [{...y, id: '__proto__'}]);
  for (let i = 0; i < 4 && (B.store.get(Q, []) || []).length; i++) {
    B.sendAnon();
    await settle();
  }
  eq(B.store.get(Q, []), [], 'gone after 3 sends');
  eq(B.store.get('reefid-anon-refused', null), null);
  assert.strictEqual(B.sent.filter(b => Array.isArray(b.anonAnswers) && b.anonAnswers.some(a => a.id === '__proto__')).length, 3);
});

test('the replay counts an answer once when the log holds its id twice: the device’s rows and the sheet’s tab (REE-351)', () => {
  const SYNC = {name: 'Ana', pin: '1234', log: []};
  coralAnswers(recorder(CORAL(), SYNC));
  const row = C.logRow(SYNC.log[0], 'me'),
    once = C.replayProgress([row], {gen: DATA.gen}).me,
    twice = C.replayProgress([row, [...row]], {gen: DATA.gen}).me;
  assert.strictEqual(once.P['coral:genus:Acropora'].ok, 1);
  eq(twice, once, 'the same replay');
  // A row without an id (the admin's readAnswers rows, a study's) counts as it comes, as before.
  const bare = [...row];
  bare[C.LOG_RID] = undefined;
  assert.strictEqual(C.replayProgress([bare, [...bare]], {gen: DATA.gen}).me.P['coral:genus:Acropora'].ok, 2);
  // The sheet: a tab holding a row twice (a hand edit, a restore) replays as the tab with it once: the same record, n
  // and ids, also once its Replayed row is cached.
  const load = sh => sh.get({name: 'Ana', pin: '1234', rv: '0', av: '900-x'}).replay,
    tab = () => {
      const s = loadCodeGs(withData());
      s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: SYNC.log, av: '900-x'});
      return s;
    },
    clean = tab(),
    dup = tab(),
    R = dup.sheets.Answers.rows;
  R.push([...R[1]]);
  assert.strictEqual(R.length, 5, 'the tab holds one id twice');
  const want = load(clean);
  assert.strictEqual(want.n, 3);
  for (let i = 0; i < 2; i++) {
    const got = load(dup);
    eq([got.n, [...got.ids].sort(), got.rec], [want.n, [...want.ids].sort(), want.rec]);
  }
});

test('a device on the rules before the id guard takes its replay once, under the rules version that brought it (rule D5; REE-351)', async () => {
  // Every subject's list gained one version on the same day: the corals', the fish's and the sea slugs' (later versions
  // may follow it).
  for (const id of ['coral', 'fish', 'seaslug']) {
    const L = C.rvsOf(id),
      e = L.find(x => /REE-351/.test(x.why));
    assert.strictEqual(C.rvOf(id), L[L.length - 1].v, id);
    assert.ok(e && e.at === '2026-11-27' && e.msg === null, `${id}: the id guard's version, no card`);
  }
  // A tab that holds an answer twice; a device that applied the rules before (RV - 1), its record counted over it.
  const SYNC0 = {name: 'Ana', pin: '1234', log: []};
  coralAnswers(recorder(CORAL(), SYNC0));
  const s = loadCodeGs(withData());
  s.post({name: 'Ana', pin: '1234', data: {'reefid-sync-coral-progress': '{}'}, summary: {}, answers: SYNC0.log, av: '900-x'});
  const R = s.sheets.Answers.rows;
  R.push([...R[1]]);
  const SYNC = {name: 'Ana', pin: '1234', log: []},
    P = {'coral:genus:Acropora': {ok: 2, ko: 0, streak: 2, h: '11', ps: {}}},
    A = app({sheet: s, SYNC, P, ls: {'reefid-sync-coral-rv': JSON.stringify(C.RV - 1)}});
  await A.syncPush();
  const rp = A.got.filter(j => j && j.replay).map(j => j.replay);
  assert.ok(rp.length >= 1 && rp.every(r => r.rv === C.RV && r.n === 3), 'the replay under the new version, each id once');
  assert.strictEqual(A.rvApplied(), C.RV, 'adopted');
  assert.strictEqual(P['coral:genus:Acropora'].ok, 1, 'the answer counted once');
  // Adopted once: the next syncs ask with the new version and get no replay.
  const before = A.got.length;
  await A.syncPush();
  await A.syncPush();
  assert.ok(
    A.got.slice(before).every(j => !j || !j.replay),
    'no replay again'
  );
  assert.strictEqual(P['coral:genus:Acropora'].ok, 1);
});

test('GAP: tests/anslog.js writes an Answered the sheet never writes ("I don\'t know"; logAnswers_ writes it blank)', () => {
  const rows = synthLog(3000, 1),
    i = LOG.indexOf('Answered');
  assert.ok(
    rows.some(r => r[i] === "I don't know"),
    'the fixture writes it'
  );
  const SYNC = {name: 'Ana', pin: '1234', log: []};
  coralAnswers(recorder(CORAL(), SYNC));
  const s = loadCodeGs(),
    a = {...SYNC.log[2], a: "I don't know"};
  s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, answers: [a], av: '900-x'});
  assert.strictEqual(answersTab(s).byId(a.id)[i], '');
});

// Rule W19: the Context and Offered columns carry out a decision, so a dated record holds Pierre's approvals; the code
// comment and the spec link it and carry no dated quote.
test('the Context and Offered columns link their decision record, not dated history', () => {
  const rec = 'docs/decisions/2026-11-27-answers-context-offered-columns.md',
    name = path.basename(rec);
  assert.ok(fs.existsSync(path.join(ROOT, rec)), `${rec} exists`);
  const text = read(rec);
  for (const w of ['«oui»', '«ok»', 'REE-311', 'REE-26']) assert.ok(text.includes(w), `the record holds ${w}`);
  assert.ok(/PR: #1644\b/.test(text), 'the record names its PR');
  assert.ok(SPEC.includes(name), 'docs/spec/answer.md links the record');
  assert.ok(!/Pierre,\s*2026-11-27/.test(SPEC), 'docs/spec/answer.md quotes no dated decision');
  const rules = read('core/rules.js'),
    from = rules.indexOf("An answer's Context (the Answers' Context"),
    end = rules.indexOf('const CX_B'),
    note = rules.slice(from, end);
  assert.ok(from > 0 && end > from, 'the Context comment is found');
  assert.ok(note.includes(name), 'core/rules.js links the record at the Context');
  assert.ok(!/Pierre|2026-11-27/.test(note.replace(name, '')), 'the Context comment carries no dated quote');
});
