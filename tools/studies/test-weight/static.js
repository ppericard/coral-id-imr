// Static measures of the unit-test suite (REE-425, the test-suite weight review). Reads the repository; writes nothing in it.
//   node tools/studies/test-weight/static.js OUTDIR
// Writes OUTDIR/static.json and OUTDIR/history-names.txt, OUTDIR/edge-names.txt (test names to sample by hand), and
// prints the summary tables the review quotes. Every figure is a count of text patterns: what each pattern catches and
// misses is said next to it.
const fs = require('fs'),
  path = require('path');

const ROOT = path.join(__dirname, '..', '..', '..'),
  OUT = path.resolve(process.argv[2] || '.'),
  T = path.join(ROOT, 'tests'),
  read = f => fs.readFileSync(f, 'utf8'),
  lines = s => s.split('\n').length - (s.endsWith('\n') ? 1 : 0);
fs.mkdirSync(OUT, {recursive: true});

// ---- 1. Inventory: app and tests, in lines ----
const ls = (dir, re) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter(f => re.test(f))
        .map(f => path.join(dir, f))
    : [];
const sumLines = files => files.reduce((a, f) => a + lines(read(f)), 0);
const appRoot = ls(ROOT, /\.(js|css|html)$/).filter(f => path.basename(f) !== 'core.js'),
  appCore = ls(path.join(ROOT, 'core'), /\.js$/),
  sheet = ls(path.join(ROOT, 'tools', 'sync', 'src'), /\.gs$/),
  testFiles = ls(T, /\.test\.js$/).sort(),
  smokes = ls(T, /\.smoke\.js$/),
  helpers = ls(T, /\.(js|py)$/).filter(f => !/\.(test|smoke)\.js$/.test(f));
const inventory = {
  appRoot: {files: appRoot.length, lines: sumLines(appRoot), note: 'root *.js, *.css, *.html, without the built core.js'},
  appCore: {files: appCore.length, lines: sumLines(appCore), note: 'core/*.js (built into core.js)'},
  sheet: {files: sheet.length, lines: sumLines(sheet), note: 'tools/sync/src/*.gs'},
  unit: {files: testFiles.length, lines: sumLines(testFiles)},
  helpers: {files: helpers.length, lines: sumLines(helpers), note: 'tests/*.js and *.py that are neither tests nor smokes'},
  smokes: {files: smokes.length, lines: sumLines(smokes)},
  fixtures: {
    bytes: (function du(d) {
      return fs.readdirSync(d, {withFileTypes: true}).reduce((a, e) => {
        const p = path.join(d, e.name);
        return a + (e.isDirectory() ? du(p) : fs.statSync(p).size);
      }, 0);
    })(path.join(T, 'fixtures')),
  },
};

// ---- helpers on source text ----
// The balanced {...} or (...) starting at s[i] (skipping strings, template literals, comments; regex literals are rare
// enough in these arguments to ignore).
function balanced(s, i) {
  const open = s[i],
    close = {'{': '}', '(': ')', '[': ']'}[open];
  let d = 0;
  for (let j = i; j < s.length; j++) {
    const ch = s[j];
    if (ch === '"' || ch === "'" || ch === '`') {
      for (j++; j < s.length && s[j] !== ch; j++) if (s[j] === '\\') j++;
      continue;
    }
    if (ch === '/' && s[j + 1] === '/') {
      j = s.indexOf('\n', j);
      if (j < 0) return s.slice(i);
      continue;
    }
    if (ch === '/' && s[j + 1] === '*') {
      j = s.indexOf('*/', j + 2) + 1;
      continue;
    }
    if (ch === open) d++;
    else if (ch === close && --d === 0) return s.slice(i, j + 1);
  }
  return s.slice(i);
}
// Top-level keys of an object literal text "{a, b: 1, ...c, 'd': 2, e() {}}".
function keys(obj) {
  const body = obj.slice(1, -1),
    parts = [];
  let d = 0,
    cur = '';
  for (let j = 0; j < body.length; j++) {
    const ch = body[j];
    if (ch === '"' || ch === "'" || ch === '`') {
      let k = j + 1;
      for (; k < body.length && body[k] !== ch; k++) if (body[k] === '\\') k++;
      cur += body.slice(j, k + 1);
      j = k;
      continue;
    }
    if ('{([' .includes(ch)) d++;
    if ('})]'.includes(ch)) d--;
    if (ch === ',' && d === 0) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  parts.push(cur);
  return parts
    .map(p => p.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim())
    .filter(Boolean)
    .map(p => {
      const m = /^(\.\.\.)?\s*(?:async\s+)?(?:get\s+|set\s+)?(?:'([^']+)'|"([^"]+)"|([\w$]+))/.exec(p);
      return m ? (m[1] ? '...' : '') + (m[2] || m[3] || m[4]) : null;
    })
    .filter(Boolean);
}

// The app's function names: `function NAME(`, `const/let/var NAME = (...) =>`, `NAME = function`, `async function`.
const appSrc = [...appRoot.filter(f => f.endsWith('.js')), ...appCore];
const defs = new Map();
for (const f of appSrc) {
  const s = read(f),
    rel = path.relative(ROOT, f);
  const re = /(?:\bfunction\s+([A-Za-z_$][\w$]*)\s*\(|(?:\b(?:const|let|var)\s+|,\s*\n?\s*)([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function\b|\([^()]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>))/g;
  let m;
  while ((m = re.exec(s))) {
    const n = m[1] || m[2];
    if (n.length < 4) continue;
    if (!defs.has(n)) defs.set(n, new Set());
    defs.get(n).add(rel);
  }
}
// Names too generic to say which function a test is about.
const GENERIC = new Set(
  'test then catch push render status load save find filter slice split some every keys values entries assign parse stringify join call apply bind match replace includes indexOf start close open sort error warn reset clear click setTimeout fetch resolve reject'.split(
    ' '
  )
);

// Names the test helpers define (tests/*.js that are not tests): a call to one is the helper, not the app.
const helperDefs = new Set();
for (const f of helpers.filter(h => h.endsWith('.js')))
  for (const m of read(f).matchAll(/(?:\bfunction\s+|\b(?:const|let|var)\s+|,\s*)([A-Za-z_$][\w$]*)\s*(?:\(|=)/g)) helperDefs.add(m[1]);

// Split a test file into its tests: from each `test(`/`it(` at the start of a line (any indent) to the next.
function chunks(s) {
  const re = /^[ \t]*(?:test|it)(?:\.(?:skip|only|todo))?\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`|([^,]+))/gm,
    at = [];
  let m;
  while ((m = re.exec(s))) at.push({i: m.index, name: m[1] ?? m[2] ?? m[3] ?? m[4] ?? ''});
  return at.map((a, k) => ({name: a.name, body: s.slice(a.i, k + 1 < at.length ? at[k + 1].i : s.length)}));
}

const HISTORY =
  /\b(old|older|legacy|migrat\w*|former(ly)?|no longer|removed?|renamed|retired|obsolete|deprecated|back-?compat\w*|before the rename|pre-v?\d+|v[0-9]\b|earlier (version|format|sheet|log|save)s?|still (reads?|accepts?|works?|loads?|takes?)|the previous|upgrade[sd]?)\b/i;
const EDGE =
  /\b(empty|missing|null|undefined|NaN|malformed|corrupt\w*|garbage|truncated|duplicate[sd]?|never|edge|zero|negative|unknown|bad|broken|invalid|nonsense|absent|out of range|overflow|crash\w*|throws?|no-op)\b/i;

const files = [];
const ctxKeyFiles = new Map(),
  ctxSets = [],
  fnTests = new Map();
const historyNames = [],
  edgeNames = [];
for (const f of testFiles) {
  const s = read(f),
    base = path.basename(f),
    tests = chunks(s);
  // Source files read: readFileSync(...'name.ext'...) or a read helper given an app file name.
  const srcFiles = [...new Set([...s.matchAll(/['"`]([\w./-]+\.(?:js|css|html|gs|json))['"`]/g)].map(m => m[1]))].filter(n =>
    fs.existsSync(path.join(ROOT, n.replace(/^\.\.\//, '')))
  );
  // Variables that hold source text: NAME = ...readFileSync(... / read(... / block(..., or a .gs/.js path read.
  const srcVars = new Set();
  for (const m of s.matchAll(/\b([A-Za-z_$][\w$]*)\s*=\s*(?:fs\.)?(?:readFileSync|read\w*|src\w*|block)\s*\(/g)) srcVars.add(m[1]);
  for (const m of s.matchAll(/\b([A-Za-z_$][\w$]*)\s*=\s*\w+\.(?:readFileSync)\s*\(/g)) srcVars.add(m[1]);
  srcVars.delete('test');
  const sv = [...srcVars].map(v => v.replace(/\$/g, '\\$')).join('|'),
    pinRe = sv
      ? new RegExp(
          `assert\\.(?:match|doesNotMatch)\\(\\s*(?:${sv})\\b|\\.test\\(\\s*(?:${sv})\\b|\\b(?:${sv})\\.(?:includes|indexOf|match|search|split)\\(|assert(?:\\.ok)?\\(\\s*!?\\s*(?:${sv})\\.(?:includes|indexOf|match)|\\bblock\\(\\s*(?:${sv})\\b`,
          'g'
        )
      : null,
    assertRe = /\bassert(?:\.\w+)?\(/g;
  let pinTests = 0,
    pureTests = 0,
    pinCount = 0;
  const per = [];
  for (const t of tests) {
    const pins = pinRe ? (t.body.match(pinRe) || []).length : 0,
      asserts = (t.body.match(assertRe) || []).length,
      runs = /runInContext|runInNewContext|createContext|new Function|require\(/.test(t.body),
      // Pure pin: every assertion reads source text and the test runs no code of the app.
      pure = pins > 0 && !runs && pins >= asserts;
    pinCount += pins;
    if (pins) pinTests++;
    if (pure) pureTests++;
    if (HISTORY.test(t.name)) historyNames.push(`${base}\t${t.name}`);
    if (EDGE.test(t.name)) edgeNames.push(`${base}\t${t.name}`);
    // Functions of the app the test calls (defined in the app, not in this test file, not generic).
    const called = new Set();
    for (const m of t.body.matchAll(/(?:(?<![\w$.])|(?<=\b(?:ctx|c|C|core|sb|g|w|M|A|Q|S|api|mod|m|x|win|app)\.))([A-Za-z_$][\w$]*)\s*\(/g)) {
      const n = m[1];
      if (defs.has(n) && !GENERIC.has(n) && /^[a-z_$][\w$]*[A-Z]/.test(n) && !helperDefs.has(n) && defs.get(n).size <= 2) called.add(n);
    }
    const assertLines = t.body.split('\n').filter(l => /\bassert\b/.test(l));
    for (const n of called) {
      if (new RegExp(`(?:function\\s+${n.replace(/\$/g, '\\$')}\\s*\\(|(?:const|let|var)\\s+${n.replace(/\$/g, '\\$')}\\s*=)`).test(s)) continue;
      if (!fnTests.has(n)) fnTests.set(n, {tests: 0, files: new Set(), asserted: 0, aFiles: new Set()});
      const g = fnTests.get(n);
      g.tests++;
      g.files.add(base);
      // Under test: called on an assertion line (assert.equal(fn(x), y)); otherwise it may only build a fixture.
      if (assertLines.some(l => new RegExp(`(?<![\\w$])${n.replace(/\$/g, '\\$')}\\s*\\(`).test(l))) {
        g.asserted++;
        g.aFiles.add(base);
      }
    }
    per.push({name: t.name, pins, asserts, pure, lines: lines(t.body)});
  }
  // Hand-built contexts: the object literal given to createContext / runInNewContext (or the variable it names).
  const ctxLits = [];
  for (const m of s.matchAll(/(?:createContext|runInNewContext)\s*\(/g)) {
    let arg = s.slice(m.index + m[0].length);
    if (m[0].startsWith('runInNewContext')) {
      // second argument
      const first = balanced('(' + arg, 0);
      arg = arg.slice(first.length - 1).replace(/^\s*,\s*/, '');
    }
    arg = arg.replace(/^\s+/, '');
    if (arg[0] === '{') ctxLits.push(keys(balanced(arg, 0)));
    else {
      const v = /^([A-Za-z_$][\w$]*)/.exec(arg);
      if (v) {
        const d = new RegExp(`\\b${v[1].replace(/\$/g, '\\$')}\\s*=\\s*\\{`).exec(s);
        if (d) ctxLits.push(keys(balanced(s, d.index + d[0].length - 1)));
      }
    }
  }
  const ctxKeys = [...new Set(ctxLits.flat())];
  for (const k of ctxKeys) ctxKeyFiles.set(k, (ctxKeyFiles.get(k) || 0) + 1);
  if (ctxLits.length) ctxSets.push({file: base, keys: ctxKeys, literals: ctxLits.length});
  files.push({
    file: base,
    slow: /^\/\/ @slow\b/m.test(s.slice(0, 1024)),
    lines: lines(s),
    tests: tests.length,
    usesVm: /require\(['"](?:node:)?vm['"]\)/.test(s),
    ctxCalls: (s.match(/createContext\s*\(|runInNewContext\s*\(/g) || []).length,
    newFunction: (s.match(/new Function\(/g) || []).length,
    blockCuts: (s.match(/\bblock\(/g) || []).length,
    assertMatch: (s.match(/assert\.(?:match|doesNotMatch)\(/g) || []).length,
    srcFiles,
    srcVars: [...srcVars],
    pinCount,
    pinTests,
    pureTests,
    ctxKeys,
    per,
  });
}

// ---- Shared-loader potential: which browser globals the contexts list ----
const BROWSER = ['window', 'document', 'localStorage', 'sessionStorage', 'navigator', 'location', 'fetch', 'setTimeout', 'clearTimeout', 'console', 'Date', 'Math', 'JSON', 'performance', 'history', 'addEventListener', 'requestAnimationFrame', 'indexedDB', 'caches', 'URL', 'Promise', 'Set', 'Map'];
const browserUse = BROWSER.map(k => [k, ctxKeyFiles.get(k) || 0]).sort((a, b) => b[1] - a[1]);
const topKeys = [...ctxKeyFiles.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40);
// A file "could share one loader" when its context lists at least 3 browser globals or loads core.js into it.
const shareable = ctxSets.filter(c => c.keys.filter(k => BROWSER.includes(k)).length >= 3);
// Which app files the vm-using files load (static), grouped.
const byApp = new Map();
for (const f of files.filter(x => x.usesVm))
  for (const a of f.srcFiles.filter(n => /\.(js|gs)$/.test(n))) byApp.set(a, (byApp.get(a) || 0) + 1);

const fnGroups = [...fnTests.entries()]
  .map(([n, g]) => ({
    fn: n,
    defined: [...defs.get(n)].join(' '),
    tests: g.tests,
    files: g.files.size,
    asserted: g.asserted,
    aFiles: g.aFiles.size,
    fileList: [...g.aFiles].sort(),
  }))
  .sort((a, b) => b.asserted - a.asserted);

const tot = k => files.reduce((a, f) => a + f[k], 0);
const summary = {
  inventory,
  testFiles: files.length,
  tests: tot('tests'),
  vmFiles: files.filter(f => f.usesVm).length,
  newFunctionFiles: files.filter(f => f.newFunction).length,
  ctxCallFiles: files.filter(f => f.ctxCalls).length,
  ctxLiteralFiles: ctxSets.length,
  shareableFiles: shareable.length,
  blockFiles: files.filter(f => f.blockCuts).length,
  blockCuts: tot('blockCuts'),
  assertMatch: tot('assertMatch'),
  assertMatchFiles: files.filter(f => f.assertMatch).length,
  pinCount: tot('pinCount'),
  pinTests: tot('pinTests'),
  pureTests: tot('pureTests'),
  pureFiles: files.filter(f => f.pureTests).length,
  allPureFiles: files.filter(f => f.tests && f.pureTests === f.tests).map(f => f.file),
  historyNames: historyNames.length,
  edgeNames: edgeNames.length,
  browserUse,
  topKeys,
  byApp: [...byApp.entries()].sort((a, b) => b[1] - a[1]),
  fnGroupsTop: fnGroups.slice(0, 40).map(g => ({...g, fileList: g.fileList.slice(0, 12)})),
};
fs.writeFileSync(path.join(OUT, 'static.json'), JSON.stringify({summary, files, ctxSets, fnGroups}, null, 1));
fs.writeFileSync(path.join(OUT, 'history-names.txt'), historyNames.join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'edge-names.txt'), edgeNames.join('\n') + '\n');
const {fnGroupsTop, ...rest} = summary;
console.log(JSON.stringify(rest, null, 1));
console.log('\nfunction under test: tests asserting on it, their files | tests calling it, their files (defined in)');
for (const g of fnGroupsTop.slice(0, 40))
  console.log(
    `${String(g.asserted).padStart(5)} ${String(g.aFiles).padStart(4)} | ${String(g.tests).padStart(5)} ${String(g.files).padStart(4)}  ${g.fn}  (${g.defined})  ${g.fileList.slice(0, 8).join(' ')}`
  );
