// A full unit-test run under the machine slot (tests/slot.js; Pierre, 2026-11-05: "the automatic lock of the unit tests";
// rule W24): several agent sessions share one machine, and a full run is as heavy as a smoke.
//   node tests/run.js --changed [files]            what an agent runs before a push (rule W14): only the test files that cover what
//                                                  the branch changes against origin/main, or the files given (tests/changed.js says how a
//                                                  test covers a file); never the slow ones, unless --all. Up to LIGHT files run one at a
//                                                  time without the machine slot (the slot is for heavy runs); more go through it as one
//                                                  run. It prints how many of the test files it ran. GitHub runs the whole suite (REE-465).
//   node tests/run.js                              every tests/*.test.js but the slow ones, once a slot is free (a heavy run: not before each push)
//   node tests/run.js --all                        every tests/*.test.js, the slow statistical tests too (what CI and the merge train run)
//   node tests/run.js --test-name-pattern=merge    node --test options pass through
//   node tests/run.js tests/a.test.js tests/b.test.js   the files given, slow or not
// A test file is slow when a line of its first lines is `// @slow: <what it simulates>` (Pierre, 2026-11-19, Q414: the
// slow statistical tests out of the fast tier): a simulation or a fit that takes many seconds of CPU alone.
// One file stays unlocked, for the fast loop: node --test tests/x.test.js. On CI (CI set) it runs at once.
const fs = require('fs'),
  path = require('path'),
  {spawnSync} = require('child_process');

// --changed runs this many test files or fewer one by one, outside the slot (a file run alone is never locked: tests/slot.js).
const LIGHT = 8;

// The marker a slow test file carries among its first lines (after the slot guard, tests/slotguard.test.js).
const SLOW = /^\/\/ @slow\b/m,
  HEAD = 1024;

// Is this test file tagged slow? (Reads the file's first HEAD bytes.)
function isSlow(file) {
  const fd = fs.openSync(file, 'r'),
    buf = Buffer.alloc(HEAD);
  try {
    return SLOW.test(buf.toString('utf8', 0, fs.readSync(fd, buf, 0, HEAD, 0)));
  } finally {
    fs.closeSync(fd);
  }
}

// The node arguments: --test, the options given (--all is ours, not node's), then the files given or every tests/*.test.js
// (relative to the cwd; the slow ones only with --all).
// A file is a script name, a glob or an existing path: an option's value given as the next argument
// (--test-name-pattern merge) is none of them.
function args(argv) {
  const every = argv.includes('--all'),
    rest = argv.filter(a => a !== '--all'),
    files = rest.filter(a => !a.startsWith('-') && (/\.[cm]?[jt]s$/.test(a) || a.includes('*') || fs.existsSync(a))),
    all = fs
      .readdirSync(__dirname)
      .filter(f => f.endsWith('.test.js'))
      .sort()
      .filter(f => every || !isSlow(path.join(__dirname, f)))
      .map(f => path.relative(process.cwd(), path.join(__dirname, f)));
  return ['--test', ...rest, ...(files.length ? [] : all)];
}

// The slow files (tagged), sorted: what the default run leaves out.
const slowFiles = () =>
  fs
    .readdirSync(__dirname)
    .filter(f => f.endsWith('.test.js') && isSlow(path.join(__dirname, f)))
    .sort();

// What --changed runs: {total, picked, left, run, opts, light, changed}. total: the test files there are (every
// tests/*.test.js); picked: those covering the change; left: the slow ones among them, left out without --all; run: the
// rest, by name relative to the cwd; light: they run one at a time outside the slot. The changed files are the positional
// arguments, else the branch's against origin/main. opts: the options that pass through to node --test (the
// --name=value form: a value given as the next argument would read as a file).
function plan(argv, changed = require('./changed.js')) {
  const every = argv.includes('--all'),
    opts = argv.filter(a => a.startsWith('-') && a !== '--all' && a !== '--changed'),
    given = argv.filter(a => !a.startsWith('-')),
    files = given.length ? given : changed.changedFiles(),
    picked = changed.select(files).map(t => path.basename(t)),
    left = every ? [] : picked.filter(f => isSlow(path.join(__dirname, f))),
    run = picked.filter(f => !left.includes(f)).map(f => path.relative(process.cwd(), path.join(__dirname, f))),
    total = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).length;
  return {total, picked, left, run, opts, light: run.length <= LIGHT && !run.some(f => isSlow(path.resolve(f))), changed: files};
}

// Runs the plan and returns the exit code. Few files: one `node --test file` at a time, which stays unlocked. More: one
// `node --test` run of them all, once this process holds the machine slot (a several-file run would take it itself; held,
// its children see it and run at once).
async function runChanged(argv) {
  let p;
  try {
    p = plan(argv);
  } catch (e) {
    console.error(`tests/run.js --changed: cannot list the changed files (${e.message}); give them: node tests/run.js --changed <file>…`);
    return 2;
  }
  const said = `${p.run.length} of ${p.total} test files`;
  if (p.left.length)
    console.error(`tests/run.js --changed: ${p.left.length} slow tests left out (${p.left.join(', ')}); --all runs them (CI does)`);
  if (!p.run.length) {
    console.error(
      `tests/run.js --changed: no test file covers the ${p.changed.length} changed files: 0 of ${p.total} test files to run (GitHub runs the whole suite)`
    );
    return 0;
  }
  console.error(`tests/run.js --changed: ${said} cover the ${p.changed.length} changed files${p.light ? '' : ', in the machine slot'}`);
  const node = files => spawnSync(process.execPath, ['--test', ...p.opts, ...files], {stdio: 'inherit'}).status !== 0;
  let failed = 0;
  if (p.light) for (const f of p.run) failed += node([f]);
  else {
    const free = await require('./slot.js')('tests/run.js --changed');
    try {
      failed = node(p.run);
    } finally {
      free();
    }
  }
  console.error(`tests/run.js --changed: ran ${said}${failed ? ', some failed' : ''} (GitHub runs the whole suite)`);
  return failed ? 1 : 0;
}

module.exports = args;
module.exports.slowFiles = slowFiles;
module.exports.plan = plan;
module.exports.LIGHT = LIGHT;
if (require.main === module && process.argv.includes('--changed')) {
  runChanged(process.argv.slice(2)).then(code => process.exit(code));
} else if (require.main === module) {
  const argv = process.argv.slice(2),
    left = argv.includes('--all') || argv.some(a => /\.[cm]?[jt]s$/.test(a) && !a.startsWith('-')) ? [] : slowFiles();
  if (left.length)
    console.error(`tests/run.js: the fast tier; ${left.length} slow tests left out (${left.join(', ')}); --all runs them (CI does)`);
  require('./slot.js').run(process.execPath, args(argv), 'tests/run.js');
}
