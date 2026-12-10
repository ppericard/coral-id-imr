// Time every tests/*.test.js alone, one after another (REE-425, the test-suite weight review). Read-only on the tests.
// Run it once, in one slot session (rule W24):
//   node tests/slot.js --name test-weight -- node tools/studies/test-weight/time_files.js OUTDIR
// For each file: wall seconds, user+sys CPU seconds of the whole child tree (bash `times`), the TAP counts and the
// duration of each top-level test. Writes OUTDIR/times.json and OUTDIR/tap/<file>.tap; prints one line per file.
// A trivial test file is timed first, as the fixed cost of one `node --test` process.
// Each run starts with empty OUTDIR/vm and OUTDIR/tap: the counters are one file per process (PID), and analyse.js sums
// every file it finds, so a previous run's files would be added to this run's.
const fs = require('fs'),
  path = require('path'),
  {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..', '..', '..'),
  OUT = path.resolve(process.argv[2] || path.join(ROOT, 'test-weight-out')),
  ONLY = process.argv.slice(3);
for (const d of ['vm', 'tap']) fs.rmSync(path.join(OUT, d), {recursive: true, force: true});
fs.mkdirSync(path.join(OUT, 'tap'), {recursive: true});

// One file under `node --test`, from the repository root, CI unset so the guard stays inside our slot (REEFID_SLOT).
// bash's `times` prints the shell's then its children's user/sys time: the second line is the test run's whole tree.
function timeOne(file) {
  const t0 = process.hrtime.bigint(),
    r = spawnSync(
      'bash',
      ['-c', 'node --test --test-reporter=tap "$1" 2>&1; s=$?; times; exit $s', 'time1', file],
      {
        cwd: ROOT,
        encoding: 'utf8',
        maxBuffer: 1 << 28,
        env: {
          ...process.env,
          CI: '',
          TW_OUT: OUT,
          TW_FILE: file,
          NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --require ${path.join(__dirname, 'count_vm.js')}`.trim(),
        },
      }
    ),
    wall = Number(process.hrtime.bigint() - t0) / 1e9,
    out = r.stdout || '',
    lines = out.trimEnd().split('\n'),
    times = lines.slice(-2),
    tap = lines.slice(0, -2).join('\n'),
    cpu = (times[1] || '')
      .split(/\s+/)
      .map(s => {
        const m = /^(\d+)m([\d.]+)s$/.exec(s);
        return m ? +m[1] * 60 + +m[2] : 0;
      })
      .reduce((a, b) => a + b, 0),
    count = k => {
      const m = new RegExp(`^# ${k} (\\d+)`, 'm').exec(tap);
      return m ? +m[1] : null;
    },
    // Top-level tests: "ok N - name" at column 0, followed by a YAML block with duration_ms.
    tests = [],
    re = /^(ok|not ok) \d+ - (.*)\n {2}---\n {2}duration_ms: ([\d.]+)/gm;
  let m;
  while ((m = re.exec(tap))) tests.push({name: m[2], ok: m[1] === 'ok', ms: +m[3]});
  return {
    file,
    load: +require('os').loadavg()[0].toFixed(2),
    code: r.status,
    wall: +wall.toFixed(2),
    cpu: +cpu.toFixed(2),
    tests: count('tests'),
    pass: count('pass'),
    fail: count('fail'),
    skipped: count('skipped'),
    top: tests,
    tap,
  };
}

const baseDir = fs.mkdtempSync(path.join(OUT, 'base-')),
  base = path.join(baseDir, 'trivial.test.js');
fs.writeFileSync(base, "require('node:test')('trivial', () => {});\n");
const results = [];
for (const file of [
  base,
  ...(ONLY.length
    ? ONLY
    : fs
        .readdirSync(path.join(ROOT, 'tests'))
        .filter(f => f.endsWith('.test.js'))
        .sort()
        .map(f => path.join('tests', f))),
]) {
  const r = timeOne(file),
    name = file === base ? '(trivial baseline)' : file;
  fs.writeFileSync(path.join(OUT, 'tap', path.basename(file) + '.tap'), r.tap);
  delete r.tap;
  r.file = name;
  results.push(r);
  fs.writeFileSync(path.join(OUT, 'times.json'), JSON.stringify({node: process.version, results}, null, 1));
  console.log(`${r.wall.toFixed(2).padStart(7)}s wall ${r.cpu.toFixed(2).padStart(7)}s cpu  ${String(r.tests).padStart(4)} tests  code ${r.code}  ${name}`);
}
const sum = k => results.slice(1).reduce((a, r) => a + r[k], 0);
console.log(`total: ${results.length - 1} files, ${sum('wall').toFixed(1)}s wall, ${sum('cpu').toFixed(1)}s cpu, ${sum('tests')} tests`);
