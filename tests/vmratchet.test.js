require('./slot.js').testGuard();
// A ratchet on the unit tests that build a vm context by hand instead of loading the app through tests/load.js (REE-425;
// docs/reviews/2026-12-10-testing-practice.md R4). A hand-built context lists the globals the code needs, the core's
// exports among them: on 2026-12-10 one new core.js function broke 71 tests in 15 files, each with its own list. The count
// of files in tests/ that call createContext or runInNewContext may only fall: a new test loads the app with load(); a PR
// that moves a file to it lowers VM_USERS to the new count, in the same PR, and the test fails until it does (so the room
// left cannot be spent by a new hand-built context). tests/load.js, the one place that builds the page, and this file are
// not counted.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');

// The files of tests/ (the *.test.js and their helpers) that build a vm context, counted at REE-425's PR: 179 on main
// before it (abea0e59), 170 after it.
const VM_USERS = 170;

const EXEMPT = new Set(['load.js', 'vmratchet.test.js']),
  // vm.createContext(, vm.runInNewContext(, a script's .runInNewContext(, a destructured createContext(
  USES = /\b(?:createContext|runInNewContext)\s*\(/;

const users = (dir = __dirname) =>
  fs
    .readdirSync(dir)
    .filter(f => f.endsWith('.js') && !EXEMPT.has(f))
    .filter(f => USES.test(fs.readFileSync(path.join(dir, f), 'utf8')))
    .sort();

test('users() lists the files that build a vm context, and only those', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vmratchet-'));
  try {
    fs.writeFileSync(path.join(dir, 'a.test.js'), 'const c = vm.createContext({x: 1});\n');
    fs.writeFileSync(path.join(dir, 'b.js'), "vm.runInNewContext('1', {});\n");
    fs.writeFileSync(path.join(dir, 'c.test.js'), "const {app} = require('./load.js').load(['model.js']);\n");
    fs.writeFileSync(path.join(dir, 'load.js'), 'const ctx = vm.createContext({});\n');
    assert.deepStrictEqual(users(dir), ['a.test.js', 'b.js']);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('the pattern finds every way a test builds a context', () => {
  for (const s of [
    'vm.createContext(ctx);',
    'const c = vm.createContext({SUBJ});',
    "vm.runInNewContext(code, ctx, {filename: 'x'});",
    'new vm.Script(src).runInNewContext(ctx);',
    'const {createContext} = require("vm"); createContext({});',
    'createContext ({})'
  ])
    assert.ok(USES.test(s), s);
  for (const s of ['vm.runInContext(code, page.ctx);', '// a hand-built context', 'isContext(x)', 'createContexts(1)'])
    assert.ok(!USES.test(s), s);
});

test('REE-425: no new hand-built vm context; the count only falls, lowered with each move to tests/load.js', () => {
  const now = users();
  assert.ok(
    now.length <= VM_USERS,
    `${now.length} test files build a vm context, ${VM_USERS} allowed: load the app's files with tests/load.js ` +
      `(load(['model.js'], {stubs})) instead of listing a context by hand. List them with ` +
      `\`grep -lE "(createContext|runInNewContext)\\s*\\(" tests/*.js\` and compare with main.`
  );
  assert.strictEqual(
    now.length,
    VM_USERS,
    `${VM_USERS - now.length} test file(s) moved to tests/load.js: lower VM_USERS in tests/vmratchet.test.js to ${now.length}`
  );
});
