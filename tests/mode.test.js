'use strict';
require('./slot.js').testGuard();
// tools/mode.py switches the integrator's work mode at once, with no PR (REE-244; Pierre, 2026-12-04 20:57 Manila): it
// writes the git-ignored .claude/work-mode that tools/brief.py `mode_name` reads. Offline: a temporary checkout holding a
// copy of the script (it finds its checkout next to itself), never the real one (rule D1).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..');

function setup(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mode-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  fs.mkdirSync(path.join(root, 'tools'));
  for (const f of ['mode.py', 'brief.py']) fs.copyFileSync(path.join(ROOT, 'tools', f), path.join(root, 'tools', f));
  return root;
}
const mode = (root, ...a) => spawnSync('python3', [path.join(root, 'tools/mode.py'), ...a], {encoding: 'utf-8', cwd: '/', timeout: 20000});
const file = root => path.join(root, '.claude/work-mode');

test('mode.py writes the mode and his words; the brief reads it back at once', t => {
  const root = setup(t);
  assert.match(mode(root).stdout, /^Mode: pilote \(no \.claude\/work-mode: pilote\)$/m);
  let r = mode(root, 'auto', 'Pierre,', '2026-12-04 21:05', '«mode auto»');
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(fs.readFileSync(file(root), 'utf-8'), 'auto\nPierre, 2026-12-04 21:05 «mode auto»\n');
  assert.match(r.stdout, /^Mode: auto \(\.claude\/work-mode\) · Pierre, 2026-12-04 21:05 «mode auto»$/m);
  const brief = () =>
    spawnSync('python3', [path.join(root, 'tools/brief.py'), '--time'], {
      encoding: 'utf-8',
      cwd: '/',
      env: {...process.env, CLAUDE_PROJECT_DIR: root}
    }).stdout;
  const name = () =>
    spawnSync('python3', ['-c', 'import runpy,sys;print(runpy.run_path(sys.argv[1])["mode_name"]())', path.join(root, 'tools/brief.py')], {
      encoding: 'utf-8',
      cwd: '/'
    }).stdout.trim();
  assert.strictEqual(name(), 'auto');
  r = mode(root, 'pilote');
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(fs.readFileSync(file(root), 'utf-8'), 'pilote\n', 'a switch replaces the file whole');
  assert.strictEqual(name(), 'pilote');
  assert.ok(brief().length > 0);
  assert.ok(!fs.existsSync(file(root) + '.tmp'), 'no temporary file left');
});

test('mode.py refuses anything but auto or pilote, and writes nothing', t => {
  const root = setup(t);
  for (const bad of [['maybe'], ['AUTO'], ['--now']]) {
    const r = mode(root, ...bad);
    assert.strictEqual(r.status, 2, bad.join(' '));
    assert.match(r.stderr, /usage: python3 tools\/mode\.py auto\|pilote/);
  }
  assert.ok(!fs.existsSync(file(root)));
});

test('.claude/work-mode is git-ignored, so it never blocks a pull --ff-only', () => {
  const r = spawnSync('git', ['check-ignore', '.claude/work-mode', '.claude/work-mode.tmp'], {cwd: ROOT, encoding: 'utf-8'});
  assert.strictEqual(r.status, 0, 'both paths ignored');
  assert.strictEqual(r.stdout.trim().split('\n').length, 2);
  assert.strictEqual(spawnSync('git', ['ls-files', '.claude/work-mode'], {cwd: ROOT, encoding: 'utf-8'}).stdout, '');
});
