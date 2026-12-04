require('./slot.js').testGuard();
// Strict arguments for the apply, fetch and build tools (REE-385, the second part; the judging tools are
// tests/toolargs.test.js). These tools used to test `'--x' in sys.argv`, so `--help` or a mistyped flag fell through to the
// default action, which for most of them is a write (data.json, data/, curation-play.json, the R2 upload folder) and for
// some a run of iNaturalist or R2 requests. Each now answers -h / --help with its usage (exit 0) and an unknown flag or
// argument with its usage (exit 2) before anything is read, fetched or written (tools/cliargs.py; fetch_fish.py,
// fetch_fishbase.py and fetch_seaslugs.py were argparse already).
// Run on a scratch copy: nothing in it may change (every file's hash and the list of files), and no Python process may open
// a network connection (a sitecustomize in PYTHONPATH logs any socket connect and refuses it). Nothing here runs a tool's
// real action against R2 or iNaturalist: r2_move.py is only ever called with --help or an unknown flag.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  crypto = require('crypto'),
  {spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..');

// The tools that take no argument at all (their bare call is the action), and the ones with flags or words.
const APPLY = fs
  .readdirSync(path.join(ROOT, 'tools'))
  .filter(f => /^apply_.*\.py$/.test(f))
  .sort();
const OTHERS = [
  'fetch_approved.py',
  'fetch_imr_originals.py',
  'fetch_local.py',
  'fetch_fish.py',
  'fetch_fishbase.py',
  'fetch_seaslugs.py',
  'commonness.py',
  'coral_presence.py',
  'curplay.py',
  'photo_metrics.py',
  'r2_move.py',
  'tree_section.py'
];
const TOOLS = [...APPLY, ...OTHERS];

// A scratch copy of what the tools read and write (not .git, not the images), with the root JSON and JS files.
function scratch() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toolargs2-'));
  for (const d of ['tools', 'data', 'judging', 'core', 'instances'])
    if (fs.existsSync(path.join(ROOT, d))) fs.cpSync(path.join(ROOT, d), path.join(dir, d), {recursive: true});
  for (const f of fs.readdirSync(ROOT)) if (/\.(json|js)$/.test(f)) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
  // Python refuses every network connection and logs the attempt.
  const guard = path.join(dir, '.nonet');
  fs.mkdirSync(guard);
  fs.writeFileSync(
    path.join(guard, 'sitecustomize.py'),
    [
      'import os, socket',
      "LOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'attempts.log')",
      'def _refuse(*a, **k):',
      "    with open(LOG, 'a') as fh: fh.write(repr(a)[:200] + '\\n')",
      "    raise OSError('network refused by tests/toolargs2.test.js')",
      'socket.socket.connect = _refuse',
      'socket.getaddrinfo = _refuse',
      ''
    ].join('\n')
  );
  return dir;
}

// {relative path: content hash} of every file of the scratch copy (not Python's caches nor the network guard).
function snapshot(dir) {
  const out = {};
  const walk = rel => {
    for (const e of fs.readdirSync(path.join(dir, rel), {withFileTypes: true})) {
      const r = path.join(rel, e.name);
      if (e.name === '__pycache__' || r === '.nonet') continue;
      if (e.isDirectory()) walk(r);
      else
        out[r] = crypto
          .createHash('sha1')
          .update(fs.readFileSync(path.join(dir, r)))
          .digest('hex');
    }
  };
  walk('.');
  return out;
}

const run = (dir, tool, ...args) =>
  spawnSync('python3', [path.join(dir, 'tools', tool), ...args], {
    cwd: dir,
    encoding: 'utf8',
    maxBuffer: 64 << 20,
    env: {...process.env, PYTHONPATH: path.join(dir, '.nonet'), HTTP_PROXY: '', HTTPS_PROXY: '', http_proxy: '', https_proxy: ''}
  });
const USAGE = /usage|python3 tools\//i;
const attempts = dir =>
  fs.existsSync(path.join(dir, '.nonet', 'attempts.log')) ? fs.readFileSync(path.join(dir, '.nonet', 'attempts.log'), 'utf8') : '';

test('every apply, fetch and build tool: --help and -h print the usage, exit 0, change nothing, reach no network', () => {
  const dir = scratch();
  try {
    const before = snapshot(dir);
    for (const t of TOOLS)
      for (const flag of ['--help', '-h']) {
        const r = run(dir, t, flag);
        assert.strictEqual(r.status, 0, `${t} ${flag}: exit ${r.status}\n${r.stderr.slice(-300)}`);
        assert.match(r.stdout, USAGE, `${t} ${flag}: no usage on stdout`);
        assert.doesNotMatch(r.stderr, /Traceback/, `${t} ${flag}: ${r.stderr.slice(-300)}`);
      }
    assert.deepStrictEqual(snapshot(dir), before, 'a --help call changed a file');
    assert.strictEqual(attempts(dir), '', 'a --help call opened a network connection');
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('every apply, fetch and build tool: an unknown flag or argument prints the usage, exits 2, changes nothing, reaches no network', () => {
  const dir = scratch();
  try {
    const before = snapshot(dir);
    for (const t of TOOLS)
      for (const args of [['--no-such-flag'], ['-x'], ['no-such-argument'], ['--no-such-flag', 'extra']]) {
        const r = run(dir, t, ...args);
        assert.strictEqual(r.status, 2, `${t} ${args.join(' ')}: exit ${r.status}\n${r.stdout.slice(-300)}${r.stderr.slice(-300)}`);
        assert.match(r.stderr, USAGE, `${t} ${args.join(' ')}: no usage on stderr`);
        assert.doesNotMatch(r.stderr, /Traceback/, `${t} ${args.join(' ')}: ${r.stderr.slice(-300)}`);
      }
    // a value flag with no value, a value that is not a number, a directory that is not one
    for (const [t, args] of [
      ['fetch_approved.py', ['--out']],
      ['fetch_imr_originals.py', ['--out']],
      ['fetch_imr_originals.py', ['--cache']],
      ['fetch_local.py', ['--dauin']],
      ['fetch_local.py', ['--ph', 'many']],
      ['fetch_local.py', ['--tidy', 'no-such-genus']],
      ['fetch_local.py', ['--tidy', '--plan']],
      ['fetch_local.py', ['--plan', 'no-such-genus']],
      ['r2_move.py', ['--files']],
      ['r2_move.py', ['--img']],
      ['curplay.py', ['no/such/dir']],
      ['coral_presence.py', ['--offline', '--refresh']],
      ['tree_section.py', ['no-such-subject']],
      ['tree_section.py', ['--check', '--print', 'coral']]
    ]) {
      const r = run(dir, t, ...args);
      assert.strictEqual(r.status, 2, `${t} ${args.join(' ')}: exit ${r.status}\n${r.stdout.slice(-300)}${r.stderr.slice(-300)}`);
    }
    assert.deepStrictEqual(snapshot(dir), before, 'an unknown argument changed a file (or made one)');
    assert.strictEqual(attempts(dir), '', 'an unknown argument opened a network connection');
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('the documented calls still run: the read-only ones change nothing, the bare call of an offline writer still works', () => {
  const dir = scratch();
  try {
    let before = snapshot(dir);
    for (const [t, ...args] of [
      ['apply_book_rewrite.py', '--check'],
      ['apply_skeletons.py', '--check'],
      ['apply_coral_apart.py', '--check'],
      ['apply_coral_apart.py', '--list'],
      ['apply_imr_sources.py', '--check'],
      ['apply_imr_originals.py', '--check'],
      ['tree_section.py', '--check'],
      ['fetch_imr_originals.py', '--plan'],
      ['fetch_local.py', '--plan']
    ]) {
      const r = run(dir, t, ...args);
      assert.strictEqual(r.status, 0, `${t} ${args.join(' ')}: exit ${r.status}\n${r.stdout.slice(-300)}${r.stderr.slice(-300)}`);
    }
    assert.deepStrictEqual(snapshot(dir), before, 'a read-only documented call changed a file');
    // the bare call of the offline tools that write: still runs to its end (on the scratch copy)
    for (const t of [
      'apply_covers.py',
      'apply_cmp.py',
      'apply_no_share_alike.py',
      'apply_loc_fix.py',
      'apply_no_book.py',
      'apply_skeletons.py',
      'apply_book_rewrite.py',
      'apply_imr_sources.py',
      'apply_plain_sheets.py',
      'apply_name_roots.py'
    ]) {
      const r = run(dir, t);
      assert.strictEqual(r.status, 0, `${t}: exit ${r.status}\n${r.stdout.slice(-300)}${r.stderr.slice(-300)}`);
    }
    // the printed section, the one documented call tests/coraltree.test.js uses
    const r = run(dir, 'tree_section.py', '--print', 'coral');
    assert.strictEqual(r.status, 0, r.stderr.slice(-300));
    assert.strictEqual(attempts(dir), '', 'a documented offline call opened a network connection');
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
