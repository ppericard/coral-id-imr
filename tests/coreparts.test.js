require('./slot.js').testGuard();
// core.js is built from its parts, core/*.js (tools/sync_core.py; architecture review of 2026-11-18, R6, step 4 of its
// migration path): core.js is the parts joined in the order of core/parts.txt inside its wrapper, byte for byte, and each part
// parses on its own. An edit made in core.js instead of its part is carried back by --fix; an edit in a part rebuilds
// core.js and its copy in the sheet script. The cases on a throwaway git repository holding copies of the real files.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  vm = require('vm'),
  {spawnSync, execFileSync} = require('child_process');

const ROOT = path.join(__dirname, '..'),
  TOOL = path.join(ROOT, 'tools', 'sync_core.py'),
  GS = 'tools/sync/Code.gs';
const tool = (root, ...a) => spawnSync('python3', [TOOL, '--root', root, ...a], {encoding: 'utf-8'});
const parts = execFileSync('python3', [TOOL, '--list'], {encoding: 'utf-8'}).trim().split('\n');
const read = (root, f) => fs.readFileSync(path.join(root, f), 'utf-8');

test('core.js is its parts joined, byte for byte, and Code.gs holds it (tools/sync_core.py --check)', () => {
  const r = tool(ROOT, '--check');
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const core = read(ROOT, 'core.js'),
    body = parts.map(f => read(ROOT, f)).join('');
  assert.ok(core.includes(body), 'the parts, in order, are core.js between its wrapper lines');
  assert.strictEqual(core.length - body.length, core.indexOf(body) + '})(this);\n'.length, 'nothing but the wrapper around them');
  assert.deepStrictEqual(
    fs
      .readdirSync(path.join(ROOT, 'core'))
      .filter(f => f !== 'parts.txt')
      .sort(),
    parts.map(f => path.basename(f)).sort(),
    'every file of core/ is a part, but the list that names them'
  );
});

test('the parts and their order are in core/parts.txt, not in the tool (REE-365)', () => {
  assert.doesNotMatch(read(ROOT, 'tools/sync_core.py'), /^PARTS = \[/m, 'no list of parts left in the tool');
  const names = read(ROOT, 'core/parts.txt')
    .split('\n')
    .map(l => l.split('#')[0].trim())
    .filter(Boolean);
  assert.deepStrictEqual(
    parts,
    names.map(n => 'core/' + n),
    '--list is the file'
  );
  assert.ok(names.length > 20 && names[names.length - 1] === 'exports.js');
});

test('each part parses on its own, as a run of whole statements of the one function', () => {
  for (const f of parts) assert.doesNotThrow(() => new vm.Script('(function (root) {\n' + read(ROOT, f) + '})', {filename: f}), f);
});

test('--where names the part and its line that hold a line of core.js', () => {
  const first = read(ROOT, parts[0]).split('\n').length - 1; // lines of the first part
  assert.strictEqual(tool(ROOT, '--where', '4').stdout.trim(), parts[0] + ':1');
  assert.strictEqual(tool(ROOT, '--where', String(3 + first + 2)).stdout.trim(), parts[1] + ':2');
  assert.match(tool(ROOT, '--where', '1').stdout, /wrapper/);
});

// A throwaway repository with copies of core.js, its parts and Code.gs, committed.
function repo() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'coreparts-'));
  const git = (...a) => execFileSync('git', ['-C', d, ...a], {encoding: 'utf-8'});
  for (const f of ['core.js', GS, 'core/parts.txt', ...parts]) {
    fs.mkdirSync(path.dirname(path.join(d, f)), {recursive: true});
    fs.copyFileSync(path.join(ROOT, f), path.join(d, f));
  }
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.com');
  git('config', 'user.name', 'T');
  git('add', '-A');
  git('commit', '-q', '-m', 'main');
  const write = (f, s) => fs.writeFileSync(path.join(d, f), s);
  const commit = () => {
    git('add', '-A'); // a part added or renamed is a new file
    git('commit', '-q', '-m', 'step');
  };
  return {d, git, write, commit, read: f => read(d, f), done: () => fs.rmSync(d, {recursive: true, force: true})};
}

test('--fix: an edit made in core.js is carried back into its part, an edit in a part rebuilds core.js, both at once stops', () => {
  const r = repo();
  try {
    // In core.js, inside the second part: carried back there, and Code.gs takes the new core.js.
    const mark = r.read(parts[1]).split('\n')[0] + '\n';
    r.write('core.js', r.read('core.js').replace(mark, mark + '  // a hand edit\n'));
    const bad = tool(r.d, '--check');
    assert.strictEqual(bad.status, 1, bad.stdout);
    assert.match(bad.stderr, /core\.js is not its parts joined/);
    const fix = tool(r.d, '--fix');
    assert.strictEqual(fix.status, 0, fix.stdout + fix.stderr);
    assert.match(fix.stdout, new RegExp('core\\.js carried back into ' + parts[1]));
    assert.ok(r.read(parts[1]).startsWith(mark + '  // a hand edit\n'));
    assert.strictEqual(r.read(parts[0]), read(ROOT, parts[0]), 'the other part untouched');
    assert.ok(r.read(GS).includes('  // a hand edit\n'), 'Code.gs holds the new core.js');
    assert.strictEqual(tool(r.d, '--check').status, 0);
    r.commit();
    // In a part: core.js is written from the parts.
    r.write(parts[0], r.read(parts[0]) + '  // a part edit\n');
    const fix2 = tool(r.d, '--fix');
    assert.strictEqual(fix2.status, 0, fix2.stdout + fix2.stderr);
    assert.match(fix2.stdout, /core\.js written from its parts/);
    assert.ok(r.read('core.js').includes('  // a part edit\n' + mark));
    assert.strictEqual(tool(r.d, '--check').status, 0);
    r.commit();
    // Both: nothing written, the two ways out named.
    r.write(parts[0], r.read(parts[0]) + '  // in the part\n');
    r.write('core.js', r.read('core.js').replace(mark, mark + '  // in core.js\n'));
    const both = tool(r.d, '--fix');
    assert.strictEqual(both.status, 1, both.stdout);
    assert.match(both.stderr, /both changed since HEAD: .*--cut/);
    assert.ok(!r.read('core.js').includes('// in the part'), 'core.js left as it was');
    // --cut takes core.js whole.
    const c = tool(r.d, '--cut');
    assert.strictEqual(c.status, 0, c.stdout + c.stderr);
    assert.ok(r.read(parts[1]).includes('  // in core.js\n') && !r.read(parts[0]).includes('// in the part'));
    assert.strictEqual(tool(r.d, '--check').status, 0);
  } finally {
    r.done();
  }
});

test("--fix from the merge queue's shadow root (tools/queue/lib.sh trusted_root: links into the PR's checkout)", () => {
  const r = repo(),
    t = fs.mkdtempSync(path.join(os.tmpdir(), 'coreparts-shadow-'));
  try {
    // As trusted_root lays it out: each top-level entry a link to the checkout's, tools/ a folder whose data files link.
    fs.symlinkSync(path.join(r.d, 'core.js'), path.join(t, 'core.js'));
    fs.symlinkSync(path.join(r.d, 'core'), path.join(t, 'core'));
    fs.mkdirSync(path.join(t, 'tools', 'sync'), {recursive: true});
    fs.symlinkSync(path.join(r.d, GS), path.join(t, GS));
    const mark = r.read(parts[1]).split('\n')[0] + '\n';
    r.write('core.js', r.read('core.js').replace(mark, mark + '  // a hand edit\n'));
    const f = tool(t, '--fix');
    assert.strictEqual(f.status, 0, f.stdout + f.stderr);
    assert.ok(r.read(parts[1]).startsWith(mark + '  // a hand edit\n'), "carried into the checkout's part");
    assert.ok(r.read(GS).includes('  // a hand edit\n'));
    assert.strictEqual(tool(r.d, '--check').status, 0);
  } finally {
    fs.rmSync(t, {recursive: true, force: true});
    r.done();
  }
});

test('--fix after a commit that left core.js and its parts apart: nothing guessed, --join or --cut says which', () => {
  const r = repo();
  try {
    r.write(parts[0], r.read(parts[0]) + '  // a part edit, committed without --fix\n');
    r.commit();
    const f = tool(r.d, '--fix');
    assert.strictEqual(f.status, 1, f.stdout);
    assert.match(f.stderr, /already disagree in the last commit.*--join writes core\.js from the parts/);
    const j = tool(r.d, '--join');
    assert.strictEqual(j.status, 0, j.stdout + j.stderr);
    assert.ok(r.read('core.js').includes('  // a part edit, committed without --fix\n'));
    assert.strictEqual(tool(r.d, '--check').status, 0);
  } finally {
    r.done();
  }
});

test('--fix in a merge: an edit a branch made in core.js alone (a branch from before the parts) is carried into its part', () => {
  const r = repo();
  try {
    const mark = r.read(parts[1]).split('\n')[0] + '\n';
    r.git('checkout', '-q', '-b', 'old');
    r.write('core.js', r.read('core.js').replace(mark, mark + '  // the branch, in core.js\n'));
    r.commit();
    r.git('checkout', '-q', 'main');
    r.write(parts[0], '  // main, in its part\n' + r.read(parts[0]));
    assert.strictEqual(tool(r.d, '--fix').status, 0);
    r.commit();
    r.git('checkout', '-q', 'old');
    r.git('merge', '-q', '--no-ff', '--no-commit', 'main');
    const f = tool(r.d, '--fix');
    assert.strictEqual(f.status, 0, f.stdout + f.stderr);
    assert.match(f.stdout, new RegExp('core\\.js carried back into ' + parts[1]));
    assert.ok(r.read(parts[0]).startsWith('  // main, in its part\n'), "main's edit kept");
    assert.ok(r.read(parts[1]).includes(mark + '  // the branch, in core.js\n'), "the branch's edit in its part");
    assert.strictEqual(tool(r.d, '--check').status, 0);
  } finally {
    r.done();
  }
});

test('--check refuses a file of core/ outside PARTS, a part whose first line is not unique, and an edit of the wrapper', () => {
  const r = repo();
  try {
    r.write('core/extra.js', '  const x = 1;\n');
    assert.match(tool(r.d, '--check').stderr, /core\/extra\.js not in core\/parts\.txt/);
    fs.rmSync(path.join(r.d, 'core/extra.js'));
    // The second part's first line also ends the first part: core.js could not be cut there.
    const mark = r.read(parts[1]).split('\n')[0] + '\n';
    r.write(parts[0], r.read(parts[0]) + mark);
    const dup = tool(r.d, '--fix');
    assert.strictEqual(dup.status, 1, dup.stdout);
    assert.match(dup.stderr, /first line is not unique in core\.js/);
    assert.match(tool(r.d, '--check').stderr, /first line is not unique in core\.js/);
    r.git('checkout', '-q', '--', '.');
    // The wrapper lives in the tool: an edit of core.js's first line cannot be carried back.
    r.write('core.js', r.read('core.js').replace('(function (root) {', '(function (root, x) {'));
    const w = tool(r.d, '--fix');
    assert.strictEqual(w.status, 1, w.stdout);
    assert.match(w.stderr, /OPEN and CLOSE: change them there/);
  } finally {
    r.done();
  }
});

// The merge queue's shadow root over the checkout r: main's tools/ (here, the real tool through --root), every other top-level
// entry a link into the PR's checkout (tools/queue/lib.sh trusted_root), so core/ and its list are the PR's.
function shadow(r) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'coreparts-shadow-'));
  fs.symlinkSync(path.join(r.d, 'core.js'), path.join(t, 'core.js'));
  fs.symlinkSync(path.join(r.d, 'core'), path.join(t, 'core'));
  fs.mkdirSync(path.join(t, 'tools', 'sync'), {recursive: true});
  fs.symlinkSync(path.join(r.d, GS), path.join(t, GS));
  return t;
}

test("a PR that adds, renames or removes a core part: main's tool, on the shadow root, takes the list from the PR (REE-365)", () => {
  const r = repo(),
    t = shadow(r);
  try {
    // Added: core/probe.js named in the PR's core/parts.txt, before the exports. Main's tool knows no such part of its own.
    r.write('core/probe.js', '  // probe: a part to add\n  const IDS_PROBE = 1;\n');
    r.write('core/parts.txt', r.read('core/parts.txt').replace(/^exports\.js/m, 'probe.js  # a probe\nexports.js'));
    assert.match(tool(t, '--check').stderr, /core\.js is not its parts joined/);
    const add = tool(t, '--fix');
    assert.strictEqual(add.status, 0, add.stdout + add.stderr);
    const core = r.read('core.js');
    assert.ok(core.includes('  const IDS_PROBE = 1;\n'), 'core.js holds the new part');
    const at = core.indexOf('IDS_PROBE');
    assert.ok(
      at > core.indexOf(read(ROOT, 'core/stats.js')) && at < core.indexOf(read(ROOT, 'core/exports.js')),
      'in the order the list gives'
    );
    assert.ok(r.read(GS).includes('  const IDS_PROBE = 1;\n'), 'and so does the copy in Code.gs');
    for (const root of [t, r.d]) assert.strictEqual(tool(root, '--check').status, 0, tool(root, '--check').stderr);
    assert.ok(tool(r.d, '--list').stdout.split('\n').includes('core/probe.js'));
    assert.match(tool(r.d, '--where', String(core.split('\n').findIndex(l => l.includes('IDS_PROBE')) + 1)).stdout, /core\/probe\.js:2/);
    r.commit();
    // Renamed: the part's file and its line in the list change together.
    fs.renameSync(path.join(r.d, 'core/probe.js'), path.join(r.d, 'core/probed.js'));
    r.write('core/parts.txt', r.read('core/parts.txt').replace(/^probe\.js/m, 'probed.js'));
    const mv = tool(t, '--fix');
    assert.strictEqual(mv.status, 0, mv.stdout + mv.stderr);
    assert.strictEqual(tool(r.d, '--check').status, 0);
    assert.ok(r.read('core.js').includes('IDS_PROBE'), 'the code is still in core.js');
    r.commit();
    // Removed: file and line gone, core.js without it.
    fs.rmSync(path.join(r.d, 'core/probed.js'));
    r.write('core/parts.txt', r.read('core/parts.txt').replace(/^probed\.js.*\n/m, ''));
    const rm = tool(t, '--fix');
    assert.strictEqual(rm.status, 0, rm.stdout + rm.stderr);
    assert.ok(!r.read('core.js').includes('IDS_PROBE') && !r.read(GS).includes('IDS_PROBE'));
    assert.strictEqual(tool(r.d, '--check').status, 0);
    assert.strictEqual(r.read('core.js'), read(ROOT, 'core.js'), 'back to the real core.js');
  } finally {
    fs.rmSync(t, {recursive: true, force: true});
    r.done();
  }
});

test('the list is data from the PR, so only plain names of files that are there are taken (nothing outside core/, no link, no repeat)', () => {
  const cases = [
    ['../tools/sync_core.py', /not a part name/],
    ['Ids.js', /not a part name/],
    ['a/b.js', /not a part name/],
    ['ids.js.js', /not a part name/],
    ['keys.js', /twice/],
    ['ghost.js', /no such file core\/ghost\.js/],
    ['link.js', /core\/link\.js is not a plain file/]
  ];
  for (const [line, why] of cases) {
    const r = repo();
    try {
      fs.symlinkSync(path.join(r.d, GS), path.join(r.d, 'core/link.js'));
      r.write('core/parts.txt', r.read('core/parts.txt') + line + '\n');
      const before = r.read('core.js');
      for (const mode of ['--check', '--fix', '--list']) {
        const o = tool(r.d, mode);
        assert.strictEqual(o.status, 1, line + ' ' + mode + ': ' + o.stdout);
        assert.match(o.stderr, /core\/parts\.txt/, line);
        assert.match(o.stderr, why, line + ' ' + mode);
      }
      assert.strictEqual(r.read('core.js'), before, 'nothing written');
    } finally {
      r.done();
    }
  }
  const r = repo();
  try {
    r.write('core/parts.txt', '# no part\n\n');
    assert.match(tool(r.d, '--check').stderr, /core\/parts\.txt names no part/);
    fs.rmSync(path.join(r.d, 'core/parts.txt'));
    assert.match(tool(r.d, '--check').stderr, /core\/parts\.txt: missing/);
  } finally {
    r.done();
  }
});
