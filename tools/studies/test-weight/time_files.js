// Time every tests/*.test.js alone, one after another (REE-425, the test-suite weight review). Read-only on the tests.
// Run it once, in one slot session (rule W24):
//   node tests/slot.js --name test-weight -- node tools/studies/test-weight/time_files.js OUTDIR
// For each file: wall seconds, user+sys CPU seconds of the whole child tree (this process's cutime + cstime in
// /proc/self/stat, before and after), the TAP counts and the duration of each top-level test. Writes OUTDIR/times.json and OUTDIR/tap/<file>.tap; prints one line per file.
// A trivial test file is timed first, as the fixed cost of one `node --test` process.
// Each run starts with empty OUTDIR/vm and OUTDIR/tap: the counters are one file per process (PID), and analyse.js sums
// every file it finds, so a previous run's files would be added to this run's.
const fs = require('fs'),
  path = require('path'),
  {execFileSync} = require('child_process');

// CPU seconds of this process's finished children (and theirs, once waited for): cutime + cstime of /proc/self/stat, in
// clock ticks of 1/100 s (Linux's USER_HZ).
const childCpu = () => {
  const f = fs.readFileSync('/proc/self/stat', 'utf8').split(') ').pop().split(' ');
  return (+f[13] + +f[14]) / 100;
};

const ROOT = path.join(__dirname, '..', '..', '..'),
  OUT = path.resolve(process.argv[2] || path.join(ROOT, 'test-weight-out')),
  ONLY = process.argv.slice(3);
// The whole measurement is one heavy run: it takes the machine slot (rule W24); inside measure.sh's slot it runs at once.
require('../../../tests/slot.js').guard('tools/studies/test-weight/time_files.js');
for (const d of ['vm', 'tap']) fs.rmSync(path.join(OUT, d), {recursive: true, force: true});
fs.mkdirSync(path.join(OUT, 'tap'), {recursive: true});

// One file under `node --test`, from the repository root, CI unset so the guard stays inside our slot (REEFID_SLOT).
// Node is called directly with an argument list (no shell), so no command is built from a file name.
function run(file) {
  const opts = {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      CI: '',
      TW_OUT: OUT,
      TW_FILE: file,
      NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --require ${path.join(__dirname, 'count_vm.js')}`.trim(),
    },
  };
  try {
    return {status: 0, stdout: execFileSync(process.execPath, ['--test', '--test-reporter=tap', file], opts)};
  } catch (e) {
    // a failing file exits non-zero: its report is still the measure
    return {status: e.status ?? 1, stdout: String(e.stdout || '')};
  }
}
function timeOne(file) {
  const c0 = childCpu(),
    t0 = process.hrtime.bigint(),
    r = run(file),
    wall = Number(process.hrtime.bigint() - t0) / 1e9,
    cpu = childCpu() - c0,
    tap = r.stdout || '',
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
