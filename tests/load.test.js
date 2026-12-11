require('./slot.js').testGuard();
// tests/load.js, the one loader of the app's browser files for the unit tests (REE-425): the files whole, in their page's
// order, on the whole core and a fake page, with the stubs each test states. The class it ends: on 2026-12-10 one new
// core.js function broke 71 tests in 15 files that listed the core's exports by hand.
const test = require('node:test'),
  assert = require('node:assert');
const C = require('../core.js'),
  {load, modelAlone, servingOrder, pages} = require('./load.js');

// model.js alone: what app.js gives it at load.
const MODEL = modelAlone();

test('the serving order: index.html tier by tier, admin.html script by script, core.js first in both', () => {
  const P = pages();
  assert.strictEqual(P.app[0], 'core.js');
  assert.strictEqual(P.admin[0], 'core.js');
  const at = f => P.app.indexOf(f);
  for (const f of ['app.js', 'sync.js', 'model.js', 'quiz.js', 'progress.js', 'learn.js']) assert.ok(at(f) > 0, f);
  assert.ok(at('app.js') < at('sync.js') && at('sync.js') < at('model.js') && at('model.js') < at('quiz.js'));
  assert.ok(P.admin.indexOf('autosort.js') < P.admin.indexOf('admin.js'));
  // every page script, and nothing else (a stylesheet, a preload of no tier, an inline script)
  assert.deepStrictEqual(
    servingOrder(
      '<link rel="stylesheet" href="a.css"><link data-tier="2" href="b.js?v=3"><script>x()</script>' +
        '<link rel="preload" href="a.js?v=1" as="script" data-tier="1"><link rel="preload" href="z.js"><script src="c.js"></script>'
    ),
    ['c.js', 'a.js', 'b.js']
  );
  // tag and attribute names in any case, as HTML reads them (CodeQL alert 64 on #1892)
  assert.deepStrictEqual(
    servingOrder('<SCRIPT SRC="d.js"></SCRIPT><Script Src="e.js?v=2"></Script><LINK DATA-TIER="1" HREF="f.js"><LINK HREF="g.js">'),
    ['d.js', 'e.js', 'f.js']
  );
});

test('the whole core reaches the page: every export, without a list (a new core function needs no test change)', () => {
  const {app} = load(['model.js'], {stubs: MODEL});
  const missing = Object.keys(C).filter(k => app[k] !== C[k]);
  assert.deepStrictEqual(missing, [], 'core exports the page does not see as the core gives them');
  assert.ok(Object.keys(C).length > 400, 'the core, entire');
});

test('the files run in their page’s order, whatever order the test names them in', () => {
  const ORDER = [],
    mark = f => s => s + `\nORDER.push('${f}');\n`;
  load(['quiz.js', 'model.js', 'sync.js', 'app.js'], {
    stubs: {ORDER},
    edit: {'quiz.js': mark('quiz.js'), 'model.js': mark('model.js'), 'sync.js': mark('sync.js'), 'app.js': mark('app.js')}
  });
  assert.deepStrictEqual(ORDER, ['app.js', 'sync.js', 'model.js', 'quiz.js']);
});

test('a stub a file declares replaces it at its declaration: its own value is never computed, every reader gets the stub', () => {
  const RAN = [],
    edit = {
      'model.js': s =>
        s +
        '\nconst LOAD_A = (RAN.push("const"), 1);\nconst LOAD_B = LOAD_A + 1;\nlet LOAD_C;\nconst LOAD_D = () => LOAD_C;\n' +
        'function LOAD_F() {\n  return RAN.push("function"), 1;\n}\nconst LOAD_G = LOAD_F();\n'
    };
  const {app} = load(['model.js'], {stubs: {...MODEL, RAN, LOAD_A: 7, LOAD_C: 'c', LOAD_F: () => 2}, edit});
  assert.deepStrictEqual([app.LOAD_A, app.LOAD_B, app.LOAD_D(), app.LOAD_G], [7, 8, 'c', 2]);
  assert.deepStrictEqual(RAN, [], 'the replaced declarations never ran');
  // a real one: model.js's own LV_AT and shaky, read by its own code
  const lv = [0.1, 0.2, 0.3];
  const {app: M, page} = load(['model.js'], {stubs: {...MODEL, LV_AT: lv, shaky: () => 'stub'}});
  assert.strictEqual(M.LV_AT, lv);
  assert.strictEqual(M.shaky('Acropora'), 'stub');
  // a stubbed const can be stubbed again later, as a global could; the code reads the new one
  M.shaky = () => 'again';
  assert.strictEqual(page.run('shaky("Acropora")'), 'again');
  // the same file without the stubs: its own
  const own = load(['model.js'], {stubs: MODEL}).app;
  assert.deepStrictEqual([...own.LV_AT], [0.5, 0.8, C.DOM.EX]);
});

test('a stub no loaded file declares is a global of the page: the files read it, and so does the test', () => {
  const U = {A: {levels: 3, views: {wide: [{f: 'a1', o: 'o1'}], medium: [], macro: []}}},
    {app} = load(['model.js'], {
      stubs: {...MODEL, GX: n => U[n], gamePics: (n, v) => U[n].views[v] || [], gamePhotoOk: () => true, imrFormsOf: () => ['a']}
    });
  assert.strictEqual(app.GX('A'), U.A);
  assert.ok(app.photoAny('A'), 'model.js photoAny read the stubbed game');
});

test('app.X reads and assigns a top-level binding as the page’s code sees it, a let of a file included', () => {
  const edit = {'model.js': s => s + '\nlet LOAD_V = 1;\nfunction loadV() {\n  return LOAD_V;\n}\n'},
    {app, page} = load(['model.js'], {stubs: MODEL, edit});
  assert.strictEqual(app.loadV(), 1);
  app.LOAD_V = 3;
  assert.strictEqual(app.loadV(), 3);
  assert.strictEqual(page.run('LOAD_V'), 3);
  // model.js's statistics, set after its load as the sheet's reply sets them
  app.PSTAT = {p: [0.6, 5]};
  assert.deepStrictEqual(page.run('PSTAT'), {p: [0.6, 5]});
  assert.throws(() => app.noSuchName, /the page has no noSuchName/);
  // a stubbed global assigned by the test: the code and the context object see the new value
  const B = load(['model.js'], {stubs: {...MODEL, GX: () => 1}});
  B.app.GX = () => 2;
  assert.strictEqual(B.page.run('GX()'), 2);
  assert.strictEqual(B.page.ctx.GX(), 2);
});

test('what the loader cannot do fails at once, naming the way out', () => {
  assert.throws(() => load([]), /name the files/);
  assert.throws(() => load(['core.js', 'model.js']), /core.js is handed over whole/);
  assert.throws(() => load(['nope.js']), /nope.js is served by no page/);
  assert.throws(() => load(['model.js', 'admin.js'], {stubs: MODEL}), /not all served by one page/);
  assert.throws(() => load(['model.js'], {stubs: MODEL, edit: {'quiz.js': s => s}}), /edit names quiz.js, which is not loaded/);
  // a name the files read at load and nobody gives
  assert.throws(() => load(['model.js']), /store is not defined \(load: running model.js: give store in stubs/);
  assert.throws(() => load(['admin.js']), /AUTO is not defined \(load: running admin.js: give AUTO in stubs, or load the file/);
  // a binding model.js sets again while it loads (statsJoin), and a name declared in a list
  assert.throws(() => load(['model.js'], {stubs: {...MODEL, PSTAT: {}}}), /PSTAT is set again while the files load.*app.PSTAT = /);
  // a destructuring: the loader cannot replace a name inside it
  const pattern = {'model.js': s => s + '\nconst {LOAD_K} = {LOAD_K: 1};\n'};
  assert.throws(() => load(['model.js'], {stubs: {...MODEL, LOAD_K: 3}, edit: pattern}), /declares LOAD_K where the loader cannot see it/);
});

test('a later name of a declaration list, on its own line, is replaced too; the names before and after it are the file’s', () => {
  const list = {'model.js': s => s + '\nconst LOAD_L = 1,\n  // a comment\n  LOAD_M = (RAN.push("M"), 2),\n  LOAD_N = LOAD_M + 1;\n'},
    RAN = [],
    {app} = load(['model.js'], {stubs: {...MODEL, RAN, LOAD_M: 3}, edit: list});
  assert.deepStrictEqual([app.LOAD_L, app.LOAD_M, app.LOAD_N, RAN], [1, 3, 4, []]);
  // a function's parameter list is not a declaration list
  const params = {'model.js': s => s + '\nfunction loadP(\n  a,\n  LOAD_Q = 5\n) {\n  return LOAD_Q;\n}\n'};
  assert.strictEqual(load(['model.js'], {stubs: MODEL, edit: params}).app.loadP(1), 5);
});

test('the fake page: the fetch is recorded and never answered (no test reaches the sheet), timers wait for flush', () => {
  const {page} = load(['app.js', 'sync.js']);
  assert.ok(
    page.fetches.some(x => /^data\.json\b/.test(x.url)),
    'app.js asked for the data: ' + page.fetches.map(x => x.url)
  );
  assert.strictEqual(page.run('document.readyState'), 'loading', 'the app waits for its page: it does not start');
  const n = page.timers.length;
  assert.ok(n > 0, 'sync.js set its timers');
  const T = load(['model.js'], {stubs: MODEL}).page,
    seen = [];
  T.run('setTimeout(() => (RUN.push(1), setTimeout(() => RUN.push(2), 5)), 10); setInterval(() => RUN.push("i"), 1);', 't');
  assert.deepStrictEqual(seen, []);
  T.ctx.RUN = seen;
  T.run('RUN = globalThis.RUN');
  assert.strictEqual(T.flush(), 3);
  assert.deepStrictEqual(seen, [1, 'i', 2]);
  assert.strictEqual(T.timers.length, 1, 'the interval stays queued');
  const id = T.run('setTimeout(() => RUN.push(3))');
  T.run(`clearTimeout(${id})`);
  T.flush();
  assert.deepStrictEqual(seen, [1, 'i', 2, 'i']);
});

test('the clock and the storage: stated by the test, or the page’s own', () => {
  const t = Date.UTC(2026, 11, 10, 12),
    {page} = load(['model.js'], {stubs: MODEL, now: t});
  assert.deepStrictEqual([page.run('Date.now()'), page.run('new Date().getTime()'), page.run('performance.now()')], [t, t, t]);
  assert.strictEqual(page.run('new Date(5).getTime()'), 5);
  page.clock.now += 1000;
  assert.strictEqual(page.run('Date.now()'), t + 1000);
  assert.strictEqual(load(['model.js'], {stubs: MODEL}).page.clock, null, 'no clock given: the real one');
  // storage: each page its own, empty; or the test's
  const A = load(['app.js']),
    B = load(['app.js']);
  A.page.localStorage.setItem('k', 'a');
  assert.strictEqual(B.page.localStorage.getItem('k'), null, 'a fresh page per load');
  const mine = {getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0};
  assert.strictEqual(load(['app.js'], {stubs: {localStorage: mine}}).page.localStorage, mine);
});

test('the core and the stubs are script-level bindings: read without a lookup through the context object', () => {
  const {app, page} = load(['model.js'], {stubs: {...MODEL, GX: () => 'gx'}});
  delete page.ctx.GX;
  delete page.ctx.subjectOf;
  assert.strictEqual(page.run('GX()'), 'gx');
  assert.strictEqual(app.subjectOf, C.subjectOf);
});

test('an interval cleared while flush runs it stays cleared: admin.js sugLater polls once, then loads (Codex review)', () => {
  let loads = 0;
  const {app, page} = load(['autosort.js', 'admin.js'], {stubs: {sugLoad: () => loads++}});
  page.flush(); // what admin.js set while it loaded
  app.sugLater();
  assert.deepStrictEqual(
    page.timers.map(t => [t.ms, !!t.every]),
    [[250, true]],
    'the poll queued'
  );
  page.flush();
  assert.strictEqual(loads, 1, 'no sheet read on its way: the poll stops itself and the suggestions load');
  assert.deepStrictEqual(page.timers, [], 'the poll cleared itself: not queued again');
  assert.strictEqual(page.flush(), 0);
  assert.strictEqual(loads, 1, 'the cancelled poll does not run again');
});
