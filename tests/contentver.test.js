require('./slot.js').testGuard();
// Content versions and duplicate-safe answers (ROADMAP; Pierre, 2026-11-18: "Bonne idée. A implémenter rapidement parce
// que le contenu évolue vite"). Each logged answer carries the content version its subject's units were built from on the
// device (core.js contentVersion, app.js contentVer: the data files' versions, the subject's part of the curation, the
// structure stamp), kept in the Answers tab's last column, Content version, sent whole with the
// answer (rule D4: no gate left, core.js SHEET_FLOOR); and its id is its attempt id (core.js answerId; live.js liveAid), which the sheet logs once whatever the retries.
// Every sheet check runs on the in-memory sheet (tests/gas.js, rule D1).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const block = require('./block.js');
const {loadCodeGs} = require('./gas.js');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CORAL = C.subjectOf('coral'),
  TREEU = C.subjectOf('fish'),
  SEA = C.subjectOf('seaslug');
// The sheet's checks on an id (core.js logIdOk, and the 20 characters Code.gs logAnswers_ keeps) and on a content version (CV).
const ID = /^[a-z0-9]{1,20}$/,
  CVRE = /^c[a-z0-9]{1,15}$/;

// ---- The attempt id ----

test('core.js answerId: 16 characters of a-z and 0-9, a letter first, the time then 8 random ones; under the sheet’s 20', () => {
  const now = Date.parse('2026-11-18T02:00:00Z'),
    id = C.answerId(now, [0, 1, 35, 36, 71, 255, 100, 200]);
  // byte % 36 into a-z then 0-9: 0 a, 1 b, 35 9, 36 a, 71 9, 255 d, 100 2, 200 u
  assert.strictEqual(id, now.toString(36) + 'ab9a9d2u');
  assert.strictEqual(id.length, 16);
  assert.match(id, /^[a-z][a-z0-9]{15}$/);
  // The device's crypto: never twice in many answers of the same millisecond, always the sheet's form.
  const L = Array.from({length: 20000}, () => C.answerId(now));
  assert.strictEqual(new Set(L).size, L.length);
  assert.ok(L.every(x => ID.test(x) && x.length === 16 && x.startsWith(now.toString(36))));
  // The clock as it is now: a letter first (the sheet never reads it as a number).
  assert.match(C.answerId(), /^[a-z][a-z0-9]{15}$/);
});

test('core.js answerId: without crypto (never a browser the app runs in) it still makes the same form', () => {
  const ctx = {Math, Date, JSON, Uint8Array, Array, Number, String, Object, Set, Map};
  vm.createContext(ctx);
  vm.runInContext(read('core.js'), ctx);
  const id = vm.runInContext('answerId()', ctx);
  assert.match(id, /^[a-z][a-z0-9]{15}$/);
});

// live.js's pure helpers, with core.js's answerId for the fallback.
function liveModule() {
  const ctx = {console, Math, Date, JSON, answerId: C.answerId};
  vm.createContext(ctx);
  vm.runInContext(/\/\/ pure: begin[\s\S]*?\/\/ pure: end/.exec(read('live.js'))[0] + '\nthis.X = {liveAid};', ctx);
  return ctx.X;
}

test('live.js liveAid: one id per player and question, however often it is logged; a random one without them', () => {
  const {liveAid} = liveModule();
  assert.strictEqual(liveAid('0a1b2c3d4e', 0), 'l0a1b2c3d4eq0');
  assert.strictEqual(liveAid('0a1b2c3d4e', 19), 'l0a1b2c3d4eqj');
  assert.strictEqual(liveAid('0a1b2c3d4e', 19), liveAid('0a1b2c3d4e', 19));
  assert.notStrictEqual(liveAid('0a1b2c3d4e', 1), liveAid('0a1b2c3d4f', 1));
  // The separator: a pid of another length never makes another player's id.
  assert.notStrictEqual(liveAid('0a1b2c3d4e1', 1), liveAid('0a1b2c3d4e', 11));
  // At most 20 characters, the sheet's form, for the longest pid the script accepts and the largest question number.
  assert.ok(ID.test(liveAid('a'.repeat(16), 1295)) && liveAid('a'.repeat(16), 1295).length <= 20);
  // An answer kept from before (no pid), or anything else: a random attempt id.
  for (const [p, q] of [
    [undefined, 3],
    ['0a1b2c3d4e', undefined],
    ['0A1B2C3D4E', 1],
    ['short', 1],
    ['0a1b2c3d4e', -1],
    ['0a1b2c3d4e', 1.5],
    ['0a1b2c3d4e', 1296]
  ]) {
    const id = liveAid(p, q);
    assert.match(id, /^[a-z][a-z0-9]{15}$/, `${p} ${q}`);
    assert.notStrictEqual(id, liveAid(p, q));
  }
});

test('the app: every answer logged gets its attempt id from answerId (live: liveAid) and its content version from cvField', () => {
  const quiz = read('quiz.js'),
    live = read('live.js');
  // No answer id made the old way anywhere an answer is logged.
  assert.doesNotMatch(quiz, /id: Date\.now\(\)\.toString\(36\)/);
  assert.doesNotMatch(live, /id: Date\.now\(\)\.toString\(36\)/);
  // quiz.js recordAnswer (the photo quiz's answers and the live ones: live.js passes its liveAid) and winkAnswer.
  assert.strictEqual((quiz.match(/^\s+id: answerId\(\),$/gm) || []).length, 1, 'quiz.js winkAnswer');
  assert.strictEqual((quiz.match(/^\s+id: id \|\| answerId\(\),$/gm) || []).length, 1, 'quiz.js recordAnswer');
  assert.ok(live.includes('id: liveAid(o.pid, o.qi),'));
  assert.ok(live.includes('{qi: x.qi, pid: LV.pid, s: j.s,'), 'the waiting answer keeps its player id');
  assert.strictEqual((quiz.match(/^\s+\.\.\.cvField\(\)$/gm) || []).length, 2, 'quiz.js recordAnswer and winkAnswer');
  // live.js logs through quiz.js recordAnswer: no log row of its own.
  assert.strictEqual((live.match(/^\s+\.\.\.cvField\(\)$/gm) || []).length, 0);
  assert.ok(live.includes('recordAnswer({'));
  // Both of sync.js's sends carry the queue as it is: no gate trims cv (core.js SHEET_FLOOR is past the version that stores it).
  const sync = read('sync.js');
  assert.ok(sync.includes('answers: log,'));
  assert.ok(sync.includes('anonAnswers: batch,'));
  assert.ok(!('logOut' in C));
});

// ---- The content version ----

const CUR = () => ({
  v: 1,
  genera: {Acropora: {cover: 'acropora-1'}},
  quality: {'acropora-1': 3},
  exclude: {'acropora-2': 'excluded'},
  content: {nodes: {}},
  fish: {add: {fi1: 's001'}, seen: {fi2: 1}, content: {nodes: {}}},
  seaslug: {add: {ss1: 's9'}}
});
const FILES = ['a1b2c3d4e5', 'f0f0f0f0f0', '0123456789', 'h1x2'];
const cv = (S, cur = CUR(), files = FILES, st = '') => C.contentVersion(S, cur, files, st);

test('core.js contentVersion: a letter first and 12 characters at most, the same for the same content, per subject', () => {
  for (const S of [CORAL, TREEU, SEA]) {
    assert.match(cv(S), CVRE, S.id);
    assert.ok(cv(S).length <= 12);
    assert.strictEqual(cv(S), cv(S), 'deterministic');
  }
  // Each subject its own (the same files and curation, another part of it).
  assert.strictEqual(new Set([cv(CORAL), cv(TREEU), cv(SEA)]).size, 3);
  // Nothing at all yet: still a version, the sheet's form.
  assert.match(C.contentVersion(CORAL, null, [], ''), CVRE);
  assert.match(C.contentVersion(TREEU, undefined, [null, undefined, ''], undefined), CVRE);
});

test('core.js contentVersion: it changes whenever a data file, the subject’s curation or the structure in force does', () => {
  for (const S of [CORAL, TREEU, SEA]) {
    const base = cv(S),
      k = S.admin.cur;
    // A data file changed (its deploy hash), one more or one fewer, or the same files in another order.
    assert.notStrictEqual(cv(S, CUR(), ['a1b2c3d4e6', ...FILES.slice(1)]), base, S.id);
    assert.notStrictEqual(cv(S, CUR(), FILES.slice(0, 3)), base, S.id);
    assert.notStrictEqual(cv(S, CUR(), [...FILES].reverse()), base, S.id);
    // A file not in yet ('-': the game photos of a tree subject still on their way) is another content.
    assert.notStrictEqual(cv(S, CUR(), [...FILES.slice(0, 3), null]), base, S.id);
    // The structure stamp in force (structStamp: '' on the base's circles and pairs).
    assert.notStrictEqual(cv(S, CUR(), FILES, '1x2y3z'), base, S.id);
    // Its own curation: a photo left out, a cover, a content edit.
    const c1 = CUR();
    if (k) c1[k].add.new1 = 's002';
    else c1.quality['acropora-1'] = 2;
    assert.notStrictEqual(cv(S, c1), base, S.id);
    // The exclusions every subject reads (CUR_SHARED: treeGone, treePhotos read the root's exclude).
    const c2 = CUR();
    c2.exclude['fi9'] = 'excluded';
    assert.notStrictEqual(cv(S, c2), base, S.id);
  }
});

test('core.js contentVersion: another subject’s curation leaves a subject’s version as it is', () => {
  // A fish Publish: the corals' and the sea slugs' versions stay.
  const f = CUR();
  f.fish.add.fi5 = 's003';
  f.fish.seen.fi6 = 1;
  assert.strictEqual(cv(CORAL, f), cv(CORAL));
  assert.strictEqual(cv(SEA, f), cv(SEA));
  assert.notStrictEqual(cv(TREEU, f), cv(TREEU));
  // The corals' own choices (quality, covers, crops: the root): the tree subjects' versions stay.
  const c = CUR();
  c.quality['acropora-9'] = 1;
  c.genera.Porites = {cover: 'porites-1'};
  c.crop = {'porites-1': [0, 0, 1, 1]};
  assert.strictEqual(cv(TREEU, c), cv(TREEU));
  assert.strictEqual(cv(SEA, c), cv(SEA));
  assert.notStrictEqual(cv(CORAL, c), cv(CORAL));
  // The curation's parts as curPart takes them.
  assert.deepStrictEqual(Object.keys(C.curPart(TREEU, CUR())).sort(), ['exclude', 'fish']);
  assert.deepStrictEqual(Object.keys(C.curPart(SEA, CUR())).sort(), ['exclude', 'seaslug']);
  assert.deepStrictEqual(Object.keys(C.curPart(CORAL, CUR())).sort(), ['content', 'exclude', 'genera', 'quality', 'v']);
  assert.strictEqual(C.curPart(CORAL, null), null);
  assert.deepStrictEqual(C.CUR_SHARED, ['exclude']);
});

test('core.js contentVersion: on the real curation, each subject’s version moves only with its own part', () => {
  const cur = JSON.parse(read('curation.json')),
    v = S => cv(S, cur);
  for (const S of [CORAL, TREEU, SEA]) assert.match(v(S), CVRE);
  const fish0 = v(TREEU),
    coral0 = v(CORAL);
  cur.fish.seen = {...cur.fish.seen, zz9: 1};
  assert.notStrictEqual(v(TREEU), fish0);
  assert.strictEqual(v(CORAL), coral0);
  // The only root key the tree subjects read is the exclusions (core.js CUR_SHARED): treeGone and treePhotos read
  // cur.exclude, and no other key of the root (the tree engine reads its own part, cur.fish, through treeCur).
  const src = read('core.js'),
    tree = block(src, 'const treeGone = (cur, F = (cur && cur.fish) || {}) =>', '// mine: Pierre');
  assert.deepStrictEqual([...new Set(tree.match(/\bcur && cur\.(\w+)/g))].sort(), ['cur && cur.exclude', 'cur && cur.fish']);
});

// ---- app.js: the files' versions and the content version of the units in force ----

function appVer(extra = {}) {
  const ctx = {JSON, Math, Promise, Error, String, Symbol, WeakMap, hash53: C.hash53, contentVersion: C.contentVersion, ...extra};
  vm.createContext(ctx);
  const src = read('app.js');
  vm.runInContext(block(src, 'const FILEV = Symbol(', '// Unstable connection (Pierre, 2026-11-01)', {file: 'app.js'}), ctx);
  vm.runInContext(block(src, 'function contentVer(S) {', '\n}\n', {file: 'app.js', through: true}), ctx);
  vm.runInContext('this.X = {okJson, fileVer, contentVer}', ctx);
  return Object.assign(ctx.X, {ctx});
}
const resp = (url, j) => ({ok: true, url, json: () => Promise.resolve(j)});
// Inputs as build and treeBuild keep them on the units they make (not enumerable).
const made = (o, cvIn) => Object.defineProperty(o, 'cvIn', {value: {v: '', ...cvIn}});

test('app.js fileVer: a file read with ?v= has that version, a copy by spread too; one without, a hash of its content made once', async () => {
  const X = appVer();
  const d = await X.okJson(resp('https://x.example/coral/data.json?v=0123abcdef', {gen: {}}));
  assert.strictEqual(X.fileVer(d), '0123abcdef');
  // Out of sight: no JSON, key list or structured clone holds it.
  assert.deepStrictEqual(Object.keys(d), ['gen']);
  assert.strictEqual(JSON.stringify(d), '{"gen":{}}');
  // A copy by spread keeps it (fish-game.json through core.js treeGameRead).
  assert.strictEqual(X.fileVer({...d, photos: {}}), '0123abcdef');
  assert.strictEqual(X.fileVer(C.treeGameRead({...d, photos: {}})), '0123abcdef');
  // A copy never deployed: its frozen number.
  assert.strictEqual(X.fileVer(await X.okJson(resp('/fish.json?v=6', {a: 1}))), '6');
  // No ?v= (the sea slugs' files): a hash of its content, the same for the same content, another for another.
  const s1 = await X.okJson(resp('/seaslug.json', {g: [1, 2]})),
    s2 = await X.okJson(resp('/seaslug.json', {g: [1, 2]})),
    s3 = await X.okJson(resp('/seaslug.json', {g: [1, 3]}));
  assert.match(X.fileVer(s1), /^h[0-9a-z]+$/);
  assert.strictEqual(X.fileVer(s1), X.fileVer(s2));
  assert.notStrictEqual(X.fileVer(s1), X.fileVer(s3));
  // Made once per object: a change to it afterwards does not move it (the units were made from it as read).
  const h = X.fileVer(s1);
  s1.g.push(9);
  assert.strictEqual(X.fileVer(s1), h);
  assert.strictEqual(X.fileVer(null), '-');
  assert.strictEqual(X.fileVer(undefined), '-');
  // A failure is still one.
  await assert.rejects(X.okJson({ok: false, status: 404}), /HTTP 404/);
});

test('app.js contentVer: the corals’ from DATA, a tree subject’s from its own units, made once per build; none before', async () => {
  let calls = 0;
  const X = appVer({
      UNITS: {coral: {}, fish: {get: {}}, seaslug: {get: {}}},
      TREE_OF: {},
      TREE_AT: 'fish',
      DATA: null,
      TREEU: null,
      contentVersion: (...a) => (calls++, C.contentVersion(...a))
    }),
    G = X.ctx;
  assert.strictEqual(X.contentVer(CORAL), '', 'no units made yet');
  assert.strictEqual(X.contentVer(TREEU), '');
  assert.strictEqual(X.contentVer(undefined), '');
  const raw = await X.okJson(resp('/data.json?v=aaaaaaaaaa', {gen: {}})),
    fj = await X.okJson(resp('/fish.json?v=bbbbbbbbbb', {families: []})),
    gm = await X.okJson(resp('/fish-game.json?v=cccccccccc', {photos: {}})),
    cur = CUR(),
    files = [raw, {gf: {}}, {q: 1}, {}];
  G.DATA = made({gen: {}}, {S: CORAL, cur, st: '', files});
  G.TREEU = made({gen: {}}, {S: TREEU, cur, st: 'st1', files: [fj, {photos: {}}, {}, {photos: {}}]});
  const c = X.contentVer(CORAL),
    f = X.contentVer(TREEU);
  assert.match(c, CVRE);
  assert.match(f, CVRE);
  assert.notStrictEqual(c, f);
  assert.strictEqual(X.contentVer(SEA), '', 'the sea slugs’ units not made yet');
  // As the core makes it from the same inputs.
  assert.strictEqual(c, C.contentVersion(CORAL, cur, files.map(X.fileVer), ''));
  assert.strictEqual(X.fileVer(raw), 'aaaaaaaaaa');
  // Its first answer makes it; the next ones read it.
  X.contentVer(CORAL);
  X.contentVer(TREEU);
  assert.strictEqual(calls, 2);
  // The fish's game photos came: new units, another version; the corals' stay.
  G.TREEU = made({gen: {}}, {S: TREEU, cur, st: 'st1', files: [fj, {photos: {}}, {}, C.treeGameRead(gm)]});
  assert.notStrictEqual(X.contentVer(TREEU), f);
  assert.strictEqual(X.contentVer(CORAL), c);
  // A tree subject not in force: its own units' (TREE_OF), never the units of the one in force.
  G.TREE_OF.seaslug = {TREEU: made({gen: {}}, {S: SEA, cur, st: '', files: [{a: 1}, {photos: {}}, {}, {photos: {}}]})};
  const sv = X.contentVer(SEA);
  assert.match(sv, CVRE);
  assert.notStrictEqual(sv, X.contentVer(TREEU));
  G.TREE_AT = 'seaslug';
  G.TREEU = G.TREE_OF.seaslug.TREEU;
  assert.strictEqual(X.contentVer(SEA), sv);
  // A failure never stops the answer: no version.
  const Y = appVer({
    UNITS: {coral: {}},
    DATA: made({}, {S: CORAL, cur, st: '', files: []}),
    contentVersion: () => {
      throw new Error('x');
    }
  });
  assert.strictEqual(Y.contentVer(CORAL), '');
});

// REE-294 (b): the instance's course file (core.js COURSE_FILE) laid on data.json where data.json lacks the lecture's
// records (app.js courseIn) is a data file the corals' units are made from: its version counts in theirs whenever it was
// laid on, and today's (data.json holding the records, the file never fetched) stays as it was.
test('app.js courseIn: the course file laid on counts in the corals’ content version; data.json alone keeps today’s', async () => {
  const src = read('app.js'),
    LAY = JSON.parse(read(C.COURSE_FILE)),
    RAW = JSON.parse(read('data.json')),
    S2 = JSON.parse(JSON.stringify(RAW));
  delete S2.course;
  S2.cmp = S2.cmp.filter(r => r.imr !== true);
  // the course file the stub serves (o: its records), and the fetches made
  // (served with the deploy's ?v=, ver: the hash of the bytes served, tools/stamp_versions.py)
  let serve = LAY,
    ver = 'eeeeeeeeee',
    fail = false;
  const asked = [],
    getR = u => (
      asked.push(u),
      fail
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(resp(u.replace(/\?v=\w+$/, '?v=' + ver), JSON.parse(JSON.stringify(serve))))
    );
  const X = appVer({getR, courseLoad: C.courseLoad});
  vm.runInContext(block(src, 'const courseIn = ', '\nPromise.all([', {file: 'app.js'}), X.ctx);
  vm.runInContext('this.X.courseIn = courseIn', X.ctx);
  const cv = d => C.contentVersion(CORAL, CUR(), [d, {gf: {}}, {q: 1}, {}].map(X.fileVer), '');
  const data = j => X.okJson(resp('/data.json?v=dddddddddd', j));
  // Today: data.json holds the records, nothing fetched, data.json's own version as before.
  const today = await X.courseIn(await data(JSON.parse(JSON.stringify(RAW))));
  assert.deepStrictEqual(asked, []);
  assert.strictEqual(X.fileVer(today), 'dddddddddd');
  // Step S2: the file laid on; its version counts, and data.json's still does.
  const laid = await X.courseIn(await data(JSON.parse(JSON.stringify(S2))));
  assert.deepStrictEqual(asked, ['instances/imr/course.json?v=1']);
  assert.strictEqual(JSON.stringify(laid), JSON.stringify(RAW), 'the same data as today');
  assert.notStrictEqual(cv(laid), cv(today), 'another file read: another version');
  // Other course records (another ?v= of the file): another version.
  const acro = 'coral:genus:Acropora';
  serve = {...LAY, course: {...LAY.course, [acro]: LAY.course[acro].slice(1)}};
  ver = 'ffffffffff';
  const other = await X.courseIn(await data(JSON.parse(JSON.stringify(S2))));
  assert.notStrictEqual(cv(other), cv(laid));
  // The file could not be read: data.json alone, a version of its own, not the one with the file.
  fail = true;
  const failed = await X.courseIn(await data(JSON.parse(JSON.stringify(S2))));
  assert.strictEqual(X.fileVer(failed), 'dddddddddd');
  assert.notStrictEqual(cv(failed), cv(laid));
  // Made the same way twice: the same version (a stable id, not a random one).
  fail = false;
  serve = LAY;
  ver = 'eeeeeeeeee';
  assert.strictEqual(cv(await X.courseIn(await data(JSON.parse(JSON.stringify(S2))))), cv(laid));
});

test('app.js: build and treeBuild keep what their units were made from, out of sight; every data file reaches okJson', () => {
  const src = read('app.js'),
    flat = x => x.replace(/\s+/g, ' ');
  assert.ok(
    flat(src).includes(
      "Object.defineProperty(d, 'cvIn', {value: {S, cur: CUR, st: DATAST, files: [RAW, FORMS, AUTOQ, PICKS], v: ''}, configurable: true});"
    )
  );
  assert.ok(
    flat(src).includes(
      "Object.defineProperty(TREEU, 'cvIn', { value: {S, cur: CUR, st: TREEST, files: [TREERAW.f, TREERAW.ph, TREERAW.gm], v: ''}, configurable: true });"
    )
  );
  // Before DATA is set and after TREEU is made: what contentVer reads is the units in force.
  const b = block(src, 'function build() {', '\n}\n', {file: 'app.js'});
  assert.ok(b.indexOf("Object.defineProperty(d, 'cvIn'") < b.indexOf('DATA = d;'));
  const fb = block(src, 'const treeBuild = () => {', '\n};\n', {file: 'app.js'});
  assert.ok(fb.indexOf('TREEU = reserveOn(treeCurate(') >= 0);
  assert.ok(fb.indexOf('TREEU = reserveOn(treeCurate(') < fb.indexOf("Object.defineProperty(TREEU, 'cvIn'"));
  assert.ok(/getR\('data\.json\?v=\d+'\)[\s\S]{0,200}\.then\(okJson\)/.test(src));
  assert.ok(/getR\('forms\.json\?v=\d+'\)\s*\.then\(okJson\)/.test(src));
  assert.ok(/const json = u =>\s*getR\(u\)\s*\.then\(okJson\)/.test(src));
});

// ---- The sheet: the Content version column and the duplicate-safe log ----

const ans = (id, extra = {}) => ({
  id,
  t: `2026-11-18T01:${String(10 + (id.length % 40)).padStart(2, '0')}:00Z`,
  g: 'Acropora',
  a: 'Acropora',
  ok: 1,
  m: 'quiz',
  ph: 'acropora-1',
  ch: 'Acropora Montipora Porites Pocillopora',
  e: 0.5,
  ...extra
});
const save = (s, name, L, extra = {}) => s.post({name, pin: '1234', data: {}, summary: {}, answers: L, ...extra});
const tab = s => s.sheets.Answers.rows;
const cvs = s => {
  const R = tab(s),
    c = R[0].indexOf('Content version');
  return R.slice(1).map(r => [r[7], r[c] ?? '']);
};

test('Code.gs: Content version is the Answers column after Photo answered, before Context and Offered; every column before it stays where it was', () => {
  const s = loadCodeGs();
  save(s, 'Ana', [ans('a1', {cv: 'c1abc2def3gh'})]);
  const H = tab(s)[0],
    LOG = vm.runInContext('LOG', s.ctx);
  assert.deepStrictEqual([...H], [...LOG]);
  assert.strictEqual(H.length, 29, 'Context and Offered after it (tests/answercontract.test.js)');
  assert.strictEqual(H[26], 'Content version');
  assert.deepStrictEqual([...H.slice(27)], ['Context', 'Offered']);
  assert.strictEqual(H[25], 'Photo answered');
  assert.strictEqual(H[7], 'Id');
  assert.deepStrictEqual(cvs(s), [['a1', 'c1abc2def3gh']]);
});

test("Code.gs: a save's and an anonymous send's content versions are kept; anything else is blank, never a formula", () => {
  const s = loadCodeGs();
  const ok = C.contentVersion(CORAL, CUR(), FILES, '');
  assert.strictEqual(save(s, 'Ana', [ans('a1', {cv: ok}), ans('a2')]).ok, true);
  assert.ok(s.post({anon: 'abcdefghij', anonAnswers: [ans('a3', {cv: 'cz9'})], av: '1-x'}).log);
  const bad = [
    '=HYPERLINK("x")',
    '123456',
    '5e12',
    'C1ABC',
    'c',
    'c' + 'a'.repeat(16),
    'h1abc',
    'c1-2',
    ' c12',
    'c__proto__',
    42,
    {v: 1},
    ['c1']
  ];
  bad.forEach((v, i) => save(s, 'Ana', [ans('b' + i, {cv: v})]));
  assert.deepStrictEqual(cvs(s).slice(0, 3), [
    ['a1', ok],
    ['a2', ''],
    ['a3', 'cz9']
  ]);
  assert.deepStrictEqual(
    cvs(s)
      .slice(3)
      .map(r => r[1]),
    bad.map(() => ''),
    'blank'
  );
  assert.ok(
    !tab(s)
      .flat()
      .some(v => v && typeof v === 'object' && v.formula),
    'no formula anywhere'
  );
});

test('Code.gs: a tab made before the column gets its header at the next answer; its older rows read blank and unchanged', () => {
  const s = loadCodeGs();
  save(s, 'Ana', [ans('a1'), ans('a2')]);
  const A = tab(s);
  A.forEach(r => (r.length = 26));
  const before = A.slice(1).map(r => [...r]),
    rows0 = s.post({readAnswers: 1, token: 'ghp_write000000000000000000'}).rows;
  save(s, 'Ana', [ans('a3', {cv: 'cabc'})]);
  assert.strictEqual(A[0][26], 'Content version');
  assert.deepStrictEqual(
    A.slice(1, 3).map(r => r.slice(0, 26)),
    before
  );
  assert.deepStrictEqual(cvs(s), [
    ['a1', ''],
    ['a2', ''],
    ['a3', 'cabc']
  ]);
  // The readers read the older rows as before (the column is served to none of them).
  const rows1 = s.post({readAnswers: 1, token: 'ghp_write000000000000000000'}).rows;
  assert.deepStrictEqual(rows1.slice(0, 2), rows0);
  assert.strictEqual(rows1[2].length, rows0[0].length);
});

test('Code.gs: a retried send never logs an answer twice, a save’s, an anonymous send’s and a live answer’s alike', () => {
  const s = loadCodeGs();
  const L = [ans('mi4x0a1b2c3d4e5f', {cv: 'cabc'}), ans('mi4x0a1b2c3d4e60')];
  // The reply is lost: the device sends the same queue again, with one more answer.
  save(s, 'Ana', L);
  save(s, 'Ana', [...L, ans('mi4x0a1b2c3d4e61')]);
  assert.deepStrictEqual(
    tab(s)
      .slice(1)
      .map(r => r[7]),
    ['mi4x0a1b2c3d4e5f', 'mi4x0a1b2c3d4e60', 'mi4x0a1b2c3d4e61']
  );
  // Anonymous, then the same answers in the save after sign-in (LOG0): already there, not again.
  s.post({anon: 'abcdefghij', anonAnswers: [ans('an1'), ans('an2')], av: '1-x'});
  s.post({anon: 'abcdefghij', anonAnswers: [ans('an1'), ans('an2')], av: '1-x'});
  save(s, 'Bo', [ans('an1'), ans('an2'), ans('bo1')]);
  // A live answer logged again after a reload (live.js liveAid: the same id for the player and the question).
  save(s, 'Bo', [ans('l0a1b2c3d4eq3', {m: 'live'})]);
  save(s, 'Bo', [ans('l0a1b2c3d4eq3', {m: 'live'}), ans('l0a1b2c3d4eq4', {m: 'live'})]);
  const ids = tab(s)
    .slice(1)
    .map(r => r[7]);
  assert.strictEqual(new Set(ids).size, ids.length, 'every id once');
  assert.deepStrictEqual(ids.slice(3), ['an1', 'an2', 'bo1', 'l0a1b2c3d4eq3', 'l0a1b2c3d4eq4']);
});

test('Code.gs: the same answer twice in one send is logged once and counted once against the caps', () => {
  const s = loadCodeGs();
  save(s, 'Ana', [ans('d1'), ans('d1'), ans('d2'), ans('d1')]);
  assert.deepStrictEqual(
    tab(s)
      .slice(1)
      .map(r => r[7]),
    ['d1', 'd2']
  );
  const cap = k =>
    Object.entries(s.cache)
      .filter(([x]) => x.startsWith('cap:' + k + ':') && !x.endsWith(':alert'))
      .reduce((t, [, v]) => t + Number(v), 0);
  assert.strictEqual(cap('n:ana'), 2);
  s.post({anon: 'abcdefghij', anonAnswers: [ans('e1'), ans('e1')], av: '1-x'});
  assert.strictEqual(cap('a:abcdefghij'), 1);
  assert.deepStrictEqual(
    tab(s)
      .slice(1)
      .map(r => r[7]),
    ['d1', 'd2', 'e1']
  );
  // The merged name's path (gone: its answers go to the name it joined) reads the ids itself: once there too.
  const L = vm.runInContext('(n, A) => { logAnswers_(n, A, null, ""); return 1; }', s.ctx);
  L('Ana', [ans('f1'), ans('f1'), ans('d2')]);
  assert.deepStrictEqual(
    tab(s)
      .slice(1)
      .map(r => r[7]),
    ['d1', 'd2', 'e1', 'f1']
  );
});

test('Code.gs: an id longer than the 20 characters the tab keeps is compared as kept, so its resend is skipped', () => {
  const s = loadCodeGs(),
    long = 'abcdefghij0123456789xyz';
  save(s, 'Ana', [ans(long)]);
  save(s, 'Ana', [ans(long)]);
  assert.deepStrictEqual(
    tab(s)
      .slice(1)
      .map(r => r[7]),
    [long.slice(0, 20)]
  );
});

test('Code.gs: a send with no answer does not read the Id column', () => {
  const s = loadCodeGs();
  save(s, 'Ana', [ans('a1')]);
  const sh = s.sheets.Answers,
    get = sh.getRange.bind(sh);
  let idReads = 0;
  sh.getRange = (r, c, nr, nc) => {
    if (c === 8 && nc === 1) idReads++;
    return get(r, c, nr, nc);
  };
  save(s, 'Ana', []);
  save(s, 'Ana', undefined);
  assert.strictEqual(idReads, 0);
  save(s, 'Ana', [ans('a2')]);
  assert.strictEqual(idReads, 1, 'one read of the ids for a send that has answers');
});

test('Code.gs: a tab on a 26-column grid (a new Sheets tab) is read by every reader before the 27th column exists, then grows', () => {
  const s = loadCodeGs(),
    TOK = 'ghp_write000000000000000000';
  save(s, 'Ana', [ans('a1'), ans('a2')]);
  const sh = s.sheets.Answers;
  sh.rows.forEach(r => (r.length = 26));
  sh.maxCols = 26;
  // Every reader of the tab, before any answer brings the new column: a load, a save with no answer (its hold and
  // replay), the admin's reads, the stats and the 15-minute trigger.
  assert.ok(s.post({name: 'Ana', pin: '1234', load: 1}).ok !== undefined);
  assert.strictEqual(save(s, 'Ana', [], {rv: 0}).ok, true);
  assert.ok(s.post({readAnswers: 1, token: TOK}).ok);
  assert.ok(s.post({readLive: 1, token: TOK}).ok);
  assert.ok(s.post({readStats: 1, token: TOK}).ok);
  s.ctx.autoUpdate();
  assert.strictEqual(sh.maxCols, 26, 'nothing written past the grid yet');
  // The next answer adds the columns (Content version, and Context and Offered after it), then writes them.
  assert.strictEqual(save(s, 'Ana', [ans('a3', {cv: 'cabc'})]).ok, true);
  assert.strictEqual(sh.maxCols, 29);
  assert.strictEqual(sh.rows[0][26], 'Content version');
  assert.deepStrictEqual(cvs(s), [
    ['a1', ''],
    ['a2', ''],
    ['a3', 'cabc']
  ]);
});
