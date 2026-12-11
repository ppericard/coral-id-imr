require('./slot.js').testGuard();
// Strict arguments for the judging and import tools (REE-385). `python3 tools/judging_fish.py --help` once ran the stock
// import and rewrote data/suggest.json (an unknown flag fell through to the default action, a write). Every tool whose bare
// call writes now answers -h / --help with its usage (exit 0) and an unknown flag or command with its usage (exit 2), before
// anything is read or written (tools/cliargs.py). Run on a scratch copy of tools/, data/, judging/ and the root JSON files:
// nothing under data/ or judging/ (nor a root JSON file) may change. The documented commands keep working: the bare call
// still imports (on its own scratch copy).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  crypto = require('crypto'),
  {spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..');

// A scratch copy of what the tools read and write (not .git, not the images).
function scratch() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toolargs-'));
  for (const d of ['tools', 'data', 'judging', 'core', 'instances'])
    if (fs.existsSync(path.join(ROOT, d))) fs.cpSync(path.join(ROOT, d), path.join(dir, d), {recursive: true});
  // (the root .js files too: a tool that spells a unit calls core.js through tools/unitids.py when its data is read)
  for (const f of fs.readdirSync(ROOT)) if (/\.(json|js)$/.test(f)) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
  // judging/manifest.json is built, not committed (tools/judging_manifest.py): a minimal one lets judging_import.py load
  const man = path.join(dir, 'judging', 'manifest.json');
  if (!fs.existsSync(man))
    fs.writeFileSync(man, JSON.stringify({genera: {Acropora: {views: ['wide', 'medium', 'macro']}}, photos: [], forms: [{id: 'a'}]}));
  return dir;
}

// {relative path: content hash} of data/, judging/ and the root JSON files.
function snapshot(dir) {
  const out = {};
  const walk = rel => {
    for (const e of fs.readdirSync(path.join(dir, rel), {withFileTypes: true})) {
      const r = path.join(rel, e.name);
      if (e.isDirectory()) walk(r);
      else
        out[r] = crypto
          .createHash('sha1')
          .update(fs.readFileSync(path.join(dir, r)))
          .digest('hex');
    }
  };
  for (const d of ['data', 'judging']) if (fs.existsSync(path.join(dir, d))) walk(d);
  for (const f of fs.readdirSync(dir))
    if (f.endsWith('.json'))
      out[f] = crypto
        .createHash('sha1')
        .update(fs.readFileSync(path.join(dir, f)))
        .digest('hex');
  return out;
}

const run = (dir, tool, ...args) =>
  spawnSync('python3', [path.join(dir, 'tools', tool), ...args], {cwd: dir, encoding: 'utf8', maxBuffer: 64 << 20});
const USAGE = /usage|python3 tools\//i;
// The tools whose bare call writes (or, cand_gaps, fetches), and the words each takes after its flags.
const TOOLS = ['judging_fish.py', 'judging_cand.py', 'judging_import.py', 'judging_manifest.py', 'cand_gaps.py', 'fish_judge.py'];

test('--help and -h print the usage, exit 0 and change nothing', () => {
  const dir = scratch();
  try {
    const before = snapshot(dir);
    for (const t of TOOLS)
      for (const flag of ['--help', '-h']) {
        const r = run(dir, t, flag);
        assert.strictEqual(r.status, 0, `${t} ${flag}: exit ${r.status}\n${r.stderr.slice(-300)}`);
        assert.match(r.stdout, USAGE, `${t} ${flag}: no usage on stdout`);
        assert.doesNotMatch(r.stdout, /Imported \d+|file\(s\) pass|Nothing in judging/, `${t} ${flag} ran the import`);
      }
    assert.deepStrictEqual(snapshot(dir), before, 'a --help call changed data/, judging/ or a root JSON file');
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('an unknown flag or command prints the usage, exits 2 and changes nothing', () => {
  const dir = scratch();
  try {
    const before = snapshot(dir);
    for (const t of TOOLS)
      for (const args of [['--no-such-flag'], ['-x'], ['no-such-command'], ['--check', '--no-such-flag'], ['--no-such-flag', 'extra']]) {
        const r = run(dir, t, ...args);
        // fish_judge.py is argparse: its error is the usage too, exit 2
        assert.strictEqual(r.status, 2, `${t} ${args.join(' ')}: exit ${r.status}\n${r.stdout.slice(-300)}${r.stderr.slice(-300)}`);
        assert.match(r.stderr, USAGE, `${t} ${args.join(' ')}: no usage on stderr`);
        assert.doesNotMatch(r.stdout, /Imported \d+|file\(s\) pass/, `${t} ${args.join(' ')} ran the import`);
      }
    // a value flag with no value, and an unknown subject
    for (const [t, args] of [
      ['judging_fish.py', ['--by']],
      ['judging_fish.py', ['--subject', 'no-such-subject']],
      ['judging_cand.py', ['--by']],
      ['judging_import.py', ['--by']]
    ]) {
      const r = run(dir, t, ...args);
      assert.strictEqual(r.status, 2, `${t} ${args.join(' ')}: exit ${r.status}\n${r.stdout.slice(-300)}${r.stderr.slice(-300)}`);
    }
    assert.deepStrictEqual(snapshot(dir), before, 'an unknown argument changed data/, judging/ or a root JSON file');
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('the documented commands still run: todo reads only, the bare call still imports', () => {
  const dir = scratch();
  try {
    const before = snapshot(dir);
    let r = run(dir, 'judging_fish.py', 'todo');
    assert.strictEqual(r.status, 0, r.stderr.slice(-300));
    assert.match(r.stdout, /fish candidates not judged/);
    r = run(dir, 'judging_fish.py', '--subject', 'seaslug', 'todo');
    assert.strictEqual(r.status, 0, r.stderr.slice(-300));
    assert.match(r.stdout, /seaslug candidates not judged/);
    r = run(dir, 'judging_cand.py', 'todo');
    assert.strictEqual(r.status, 0, r.stderr.slice(-300));
    assert.match(r.stdout, /candidates not judged/);
    r = run(dir, 'judging_fish.py', '--check', 's001');
    assert.ok([0, 1].includes(r.status), r.stderr.slice(-300));
    assert.deepStrictEqual(snapshot(dir), before, 'a read-only command changed a file');
    // the bare call: check, then import (its output says so; the scratch copy takes the write)
    r = run(dir, 'judging_fish.py');
    assert.match(r.stdout, /species file\(s\) pass/, r.stderr.slice(-300));
    assert.doesNotMatch(r.stderr, /Traceback/);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
