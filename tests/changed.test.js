'use strict';
require('./slot.js').testGuard();
// tests/changed.js: the unit test files that cover a change (REE-465, rule W14), and `node tests/run.js --changed`, which
// runs them. The logic is tried on a small made-up repository in a temporary folder; the real one is checked against the
// plain text of its own tests.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');
const changed = require('./changed.js'),
  run = require('./run.js');
const ROOT = path.join(__dirname, '..');

// A repository of files {path: text}, in a folder of its own that the test removes.
function repo(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'changed-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  for (const [f, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, f)), {recursive: true});
    fs.writeFileSync(path.join(root, f), text);
  }
  return root;
}

// The made-up repository: model.js loaded by a helper (a vm loader, as tests/answer.js does), a test of its own source, a
// part of core.js, a tool that requires another, and docs.
const FILES = {
  'model.js': 'var model = 1;\n',
  'app.js': 'var app = 1;\n',
  'core.js': 'var core = 1;\n',
  'core/keys.js': 'var keys = 1;\n',
  'core/parts.txt': 'keys.js\n',
  'tools/a.js': "const b = require('./b.js');\n",
  'tools/b.js': 'module.exports = 1;\n',
  'tools/learn.py': 'print(1)\n',
  'docs/rules/ship.md': '# ship\n',
  'README.md': '# readme\n',
  'tests/loader.js':
    "const fs = require('fs'), path = require('path');\nmodule.exports = () => fs.readFileSync(path.join(__dirname, '..', 'model.js'), 'utf8');\n",
  'tests/outer.js': "module.exports = require('./loader.js');\n",
  'tests/viahelper.test.js': "require('./slot.js').testGuard();\nconst load = require('./loader.js');\n",
  'tests/twohops.test.js': "const load = require('./outer.js');\n",
  'tests/direct.test.js': "const app = require('../app.js');\n",
  'tests/listed.test.js': "for (const f of ['app.js', 'model.js']) fs.readFileSync(path.join(ROOT, f));\n",
  'tests/core.test.js': "const C = require('../core.js');\n",
  'tests/tool.test.js': "const T = require('../tools/a.js');\nrun('python3', [path.join(ROOT, 'tools', 'learn.py')]);\n",
  'tests/comment.test.js': "// reads model.js, don't forget app.js\nconst x = 1; // and 'model.js'\n/* 'model.js' */\n",
  'tests/apostrophe.test.js': "// Pierre's rule: it's the app\nconst s = require('../model.js');\n",
  'tests/smoked.test.js': "const x = require('./pages.smoke.js');\n",
  'tests/pages.smoke.js': "require('../app.js');\n",
  'tests/docs.test.js': "fs.readFileSync(path.join(ROOT, 'docs', 'rules', 'ship.md'));\nfs.readFileSync(path.join(ROOT, 'README.md'));\n",
  'tests/none.test.js': 'const a = 1;\n'
};
const sel = (t, files, root = repo(t, FILES)) => changed.select(files, root);

test('a change to model.js selects the tests that load it through a helper, directly or in a list', t => {
  assert.deepStrictEqual(sel(t, ['model.js']), [
    'tests/apostrophe.test.js',
    'tests/listed.test.js',
    'tests/twohops.test.js',
    'tests/viahelper.test.js'
  ]);
});

test('a change to a test helper selects every test that uses it, and a test that changed selects itself', t => {
  const root = repo(t, FILES);
  assert.deepStrictEqual(sel(t, ['tests/loader.js'], root), ['tests/twohops.test.js', 'tests/viahelper.test.js']);
  assert.deepStrictEqual(sel(t, ['tests/outer.js'], root), ['tests/twohops.test.js']);
  assert.deepStrictEqual(sel(t, ['tests/none.test.js'], root), ['tests/none.test.js']);
  assert.deepStrictEqual(sel(t, ['tests/direct.test.js', 'tests/core.test.js'], root), ['tests/core.test.js', 'tests/direct.test.js']);
});

test('a docs change selects nothing, whatever reads the docs; in a mixed change only the code counts', t => {
  const root = repo(t, FILES);
  assert.deepStrictEqual(sel(t, ['docs/rules/ship.md', 'README.md', 'docs/new/anything.json', 'LICENSE'], root), []);
  assert.deepStrictEqual(sel(t, ['docs/rules/ship.md', 'tests/core.test.js'], root), ['tests/core.test.js']);
  assert.deepStrictEqual(sel(t, [], root), []);
});

test('a core part selects the tests of the generated core.js, and core.js itself too', t => {
  const root = repo(t, FILES);
  assert.deepStrictEqual(sel(t, ['core/keys.js'], root), ['tests/core.test.js']);
  assert.deepStrictEqual(sel(t, ['core/parts.txt'], root), ['tests/core.test.js']);
  assert.deepStrictEqual(sel(t, ['core.js'], root), ['tests/core.test.js']);
});

test('a source is followed through the files it requires; a tool joined from pieces is found by its name', t => {
  const root = repo(t, FILES);
  assert.deepStrictEqual(sel(t, ['tools/b.js'], root), ['tests/tool.test.js']);
  assert.deepStrictEqual(sel(t, ['tools/learn.py'], root), ['tests/tool.test.js']);
});

test('a comment names no file, an apostrophe hides no string, a smoke is no coverage, the slot guard is no file', t => {
  const root = repo(t, FILES);
  assert.ok(!sel(t, ['model.js', 'app.js'], root).includes('tests/comment.test.js'));
  assert.ok(sel(t, ['model.js'], root).includes('tests/apostrophe.test.js'));
  // pages.smoke.js loads app.js, but the unit test that names the smoke does not run it
  assert.ok(!sel(t, ['app.js'], root).includes('tests/smoked.test.js'));
  assert.deepStrictEqual(sel(t, ['tests/pages.smoke.js'], root), ['tests/smoked.test.js']);
  fs.writeFileSync(path.join(root, 'tests/slot.js'), "module.exports = require('../model.js');\n");
  assert.deepStrictEqual(sel(t, ['tests/slot.js'], root), []);
});

test('a relative require without its extension is followed; a shell script a test names is found', t => {
  const root = repo(t, {
    'model.js': 'var model = 1;\n',
    'tests/blk.js': 'module.exports = 1;\n',
    'tests/noext.test.js': "const blk = require('./blk'),\n  M = require('../model');\n",
    'tests/dir.test.js': "const d = require('./lib');\n",
    'tests/lib/index.js': 'module.exports = 1;\n',
    'tools/run.sh': 'echo 1\n',
    'tools/queue/other.sh': 'echo 2\n',
    'tests/shell.test.js': "run('bash', [path.join(ROOT, 'tools', 'run.sh')]);\nrun('bash', ['tools/queue/other.sh']);\n"
  });
  assert.deepStrictEqual(changed.select(['tests/blk.js'], root), ['tests/noext.test.js']);
  assert.deepStrictEqual(changed.select(['model.js'], root), ['tests/noext.test.js']);
  assert.deepStrictEqual(changed.select(['tests/lib/index.js'], root), ['tests/dir.test.js']);
  assert.deepStrictEqual(changed.select(['tools/run.sh'], root), ['tests/shell.test.js']);
  assert.deepStrictEqual(changed.select(['tools/queue/other.sh'], root), ['tests/shell.test.js']);
});

test('a deleted or renamed file is still found by the name a test joins its path from', t => {
  const root = repo(t, {
    'tools/kept.py': 'print(1)\n',
    'tests/join.test.js': "run('python3', [path.join(ROOT, 'tools', 'gone.py')]);\nrun('python3', [path.join(ROOT, 'tools', 'kept.py')]);\n"
  });
  // tools/gone.py is not on disk: the change deleted it (or renamed it away)
  assert.deepStrictEqual(changed.select(['tools/gone.py'], root), ['tests/join.test.js']);
  assert.deepStrictEqual(changed.select(['tools/kept.py'], root), ['tests/join.test.js']);
  assert.deepStrictEqual(changed.select(['tools/other.py'], root), []);
});

test('covering says which changed file selects each test', t => {
  const m = changed.covering(['model.js', 'app.js'], repo(t, FILES));
  assert.deepStrictEqual(m.get('tests/listed.test.js'), ['model.js', 'app.js']);
  assert.deepStrictEqual(m.get('tests/direct.test.js'), ['app.js']);
});

test('a deleted file still selects the tests that name it', t => {
  const root = repo(t, FILES);
  fs.rmSync(path.join(root, 'app.js'));
  assert.deepStrictEqual(sel(t, ['app.js'], root), ['tests/direct.test.js', 'tests/listed.test.js']);
});

test('changedFiles: the branch against the commit where it left origin/main, plus the work not committed yet and new files', t => {
  const root = repo(t, {'a.js': '1\n', 'b.js': '1\n', 'c.js': '1\n', 'docs/d.md': '1\n', '.gitignore': 'ignored.js\n'});
  const git = (...a) => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], {
      cwd: root,
      encoding: 'utf8'
    });
    assert.strictEqual(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git('init', '-q');
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  assert.deepStrictEqual(changed.changedFiles(root), []);
  fs.writeFileSync(path.join(root, 'a.js'), '2\n');
  git('commit', '-qam', 'committed');
  fs.writeFileSync(path.join(root, 'b.js'), '2\n');
  fs.writeFileSync(path.join(root, 'new.js'), '1\n');
  fs.writeFileSync(path.join(root, 'ignored.js'), '1\n');
  fs.rmSync(path.join(root, 'c.js'));
  // main moves on: its new commit is not this branch's change
  git('checkout', '-q', '-b', 'other', 'origin/main');
  fs.writeFileSync(path.join(root, 'main-only.js'), '1\n');
  git('add', 'main-only.js');
  git('commit', '-qm', 'main moved');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  git('checkout', '-q', '-');
  assert.deepStrictEqual(changed.changedFiles(root), ['a.js', 'b.js', 'c.js', 'new.js']);
  assert.throws(() => changed.changedFiles(root, 'origin/nothing'), /git merge-base/);
});

// The docs list has one home, tools/smoke_scope.py DOCS, which changed.js reads; both then tell a doc the same way.
test('a path is a doc for the selector as it is for tools/smoke_scope.py (one list, read from it)', () => {
  const sample = ['docs/a.md', 'docs/x/y.json', 'README.md', 'AGENTS.md', 'LICENSE', '.github/pull_request_template.md'].concat([
    'tools/x.md',
    'tests/docs.test.js',
    'app.js',
    'docs',
    'a/README.md',
    '.github/workflows/checks.yml',
    'LICENSE.txt'
  ]);
  const r = spawnSync(
    'python3',
    [
      '-I',
      '-c',
      'import json, sys; sys.path.insert(0, sys.argv[1]); import smoke_scope as s; print(json.dumps([s.is_doc(p) for p in json.load(sys.stdin)]))',
      path.join(ROOT, 'tools')
    ],
    {input: JSON.stringify(sample), encoding: 'utf8'}
  );
  assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(JSON.parse(r.stdout), sample.map(changed.isDoc));
  assert.ok(changed.DOCS.length > 0 && sample.some(changed.isDoc) && !sample.every(changed.isDoc));
});

// The real repository, against the plain text of its tests (another way of reading than changed.js's).
const REAL = changed.index(ROOT),
  text = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('real repository: every test that requires tests/kept.js is selected by a change to it, and by one to what it loads', () => {
  const users = REAL.tests.filter(f => text(f).includes("require('./kept.js')"));
  assert.ok(users.length > 0);
  const sel = changed.select(['tests/kept.js'], ROOT, REAL);
  for (const u of users) assert.ok(sel.includes(u), u + ' requires tests/kept.js');
  // kept.js reads sync.js: the same tests are selected by a change to it
  assert.ok(text('tests/kept.js').includes("read('sync.js')") || text('tests/kept.js').includes('sync.js'));
  const bySync = changed.select(['sync.js'], ROOT, REAL);
  for (const u of users) assert.ok(bySync.includes(u), u + ' loads sync.js through tests/kept.js');
});

test('real repository: a test that loads model.js through a helper is selected by a change to model.js', () => {
  const helpers = fs
    .readdirSync(__dirname)
    .filter(
      f =>
        /^[a-z]+\.js$/.test(f) &&
        f !== 'slot.js' &&
        f !== 'changed.js' &&
        f !== 'run.js' &&
        /model\.js/.test(text('tests/' + f).replace(/^\s*\/\/.*$/gm, ''))
    );
  const users = REAL.tests.filter(f => helpers.some(h => text(f).includes(`require('./${h}')`) && !f.endsWith('.smoke.js')));
  assert.ok(users.length > 0, 'no test uses a helper that loads model.js');
  const sel = changed.select(['model.js'], ROOT, REAL);
  for (const u of users) assert.ok(sel.includes(u), u + ' loads model.js through a helper');
});

test('real repository: a docs change selects nothing; a core part selects what core.js selects', () => {
  assert.deepStrictEqual(changed.select(['docs/rules/ship.md', 'README.md', 'docs/ROADMAP.md'], ROOT, REAL), []);
  const core = changed.select(['core.js'], ROOT, REAL);
  assert.ok(core.length > 0);
  for (const part of fs.readdirSync(path.join(ROOT, 'core')).filter(f => f.endsWith('.js'))) {
    const sel = changed.select(['core/' + part], ROOT, REAL);
    assert.deepStrictEqual(
      core.filter(t => !sel.includes(t)),
      [],
      part
    );
  }
});

test('real repository: every test file is reachable from itself, and the slot guard selects no suite', () => {
  for (const t of REAL.tests) assert.deepStrictEqual(changed.select([t], ROOT, REAL).includes(t), true, t);
  assert.ok(changed.select(['tests/slot.js'], ROOT, REAL).length < REAL.tests.length / 4);
});

test('run.js --changed: the plan counts the test files, leaves the slow ones out without --all, and runs few files outside the slot', () => {
  const p = run.plan(['--changed', 'tests/changed.test.js']);
  assert.deepStrictEqual(p.run, [path.relative(process.cwd(), path.join(__dirname, 'changed.test.js'))]);
  assert.strictEqual(p.total, fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).length);
  assert.strictEqual(p.light, true);
  assert.deepStrictEqual(p.left, []);
  // a docs change: nothing to run
  assert.deepStrictEqual(run.plan(['--changed', 'docs/rules/ship.md']).run, []);
  // options pass through
  assert.deepStrictEqual(run.plan(['--changed', '--test-name-pattern=x', 'tests/changed.test.js']).opts, ['--test-name-pattern=x']);
  // more than LIGHT files go through the slot as one run
  const many = run.plan(['--changed', 'core.js']);
  assert.ok(many.run.length > run.LIGHT);
  assert.strictEqual(many.light, false);
  // a slow file is left out, and --all brings it back, then through the slot
  const slow = run.slowFiles();
  if (slow.length) {
    const f = 'tests/' + slow[0];
    const left = run.plan(['--changed', f]);
    assert.ok(left.left.includes(slow[0]));
    assert.ok(!left.run.some(r => r.endsWith(slow[0])));
    const all = run.plan(['--changed', '--all', f]);
    assert.deepStrictEqual(all.left, []);
    assert.ok(all.run.some(r => r.endsWith(slow[0])));
    assert.strictEqual(all.light, false);
  }
});

test('run.js --changed: runs the covering files one by one and says how many ran, and none for a docs change', () => {
  const env = {...process.env, CI: ''}; // (outside this runner: its test context would make the child run no tests)
  delete env.NODE_TEST_CONTEXT;
  const runJs = path.join(__dirname, 'run.js'),
    go = (...a) => spawnSync(process.execPath, [runJs, '--changed', ...a], {env, encoding: 'utf8'});
  // (names put together here: a file this test names in a string is covered by it, and would run this test again)
  const none = go(['nothing', 'here.js'].join('-'));
  assert.strictEqual(none.status, 0, none.stderr);
  assert.match(none.stderr, /no test file covers the 1 changed files: 0 of \d+ test files to run/);
  const d = go('docs/rules/ship.md');
  assert.strictEqual(d.status, 0);
  assert.match(d.stderr, /0 of \d+ test files to run/);
  // one small test file (it is covered by itself alone), run for real
  // (--test-reporter=tap: the default reporter's summary differs between Node versions and from a terminal to a pipe)
  const one = go('--test-reporter=tap', ['tests/familyfloor', 'test', 'js'].join('.'));
  assert.strictEqual(one.status, 0, one.stdout + one.stderr);
  assert.match(one.stderr, /1 of \d+ test files cover the 1 changed files\n/);
  assert.match(one.stderr, /ran 1 of \d+ test files \(GitHub runs the whole suite\)/);
  assert.match(one.stdout, /# pass 3\b/);
  // more than LIGHT files: one run of them all, once this process holds the slot (a slot directory of its own; a name
  // pattern no test has, so the files load and run nothing)
  const some = fs
    .readdirSync(__dirname)
    .filter(f => f.endsWith('.test.js') && f !== path.basename(__filename))
    .slice(0, run.LIGHT + 2)
    .map(f => 'tests/' + f);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'changed-slot-')),
    many = spawnSync(
      process.execPath,
      [runJs, '--changed', '--test-reporter=tap', '--test-name-pattern=^no test has this name$', ...some],
      {
        env: {...env, SMOKE_SLOT_DIR: dir, SMOKE_SLOTS: '1', SLOT_MIN_FREE_GB: '0'},
        encoding: 'utf8'
      }
    );
  fs.rmSync(dir, {recursive: true, force: true});
  assert.strictEqual(many.status, 0, many.stdout + many.stderr);
  assert.match(many.stderr, /\d+ of \d+ test files cover the \d+ changed files, in the machine slot\n/);
  assert.match(many.stderr, /ran \d+ of \d+ test files \(GitHub runs the whole suite\)/);
  assert.match(many.stdout, /# fail 0\b/);
  assert.ok(
    some.every(f => many.stdout.includes('# Subtest: ' + f)),
    'every file given was run'
  );
  // the CLI of the selector: one file per line
  const s = spawnSync(process.execPath, [path.join(__dirname, 'changed.js'), 'tests/changed.js'], {encoding: 'utf8'});
  assert.ok(s.stdout.endsWith('\n') && s.stdout.split('\n').includes('tests/changed.test.js'), s.stdout);
});
