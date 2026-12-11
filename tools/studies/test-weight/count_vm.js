// Preloaded into every node process of a timed test file (NODE_OPTIONS=--require, set by time_files.js; REE-425): counts
// what the file does without changing it. At exit it writes TW_OUT/vm/<pid>.json with the test file it belongs to
// (TW_FILE), its own argv, and:
//   contexts   vm.createContext calls (and runInNewContext, which makes one)
//   runs       vm code runs (runInContext, runInNewContext, Script) and the characters of code they ran
//   reads      fs.readFileSync of repository files outside tests/: calls, characters, and the files
//   spawns     child processes started (child_process spawn/exec/fork, sync or not)
// Only active when TW_OUT is set.
const OUT = process.env.TW_OUT;
if (OUT) {
  const fs = require('fs'),
    path = require('path'),
    vm = require('vm'),
    cp = require('child_process'),
    ROOT = path.join(__dirname, '..', '..', '..'),
    TESTS = path.join(ROOT, 'tests') + path.sep,
    c = {contexts: 0, runs: 0, runChars: 0, reads: 0, readChars: 0, readFiles: {}, spawns: 0};
  const origCreate = vm.createContext;
  vm.createContext = function (...a) {
    c.contexts++;
    return origCreate.apply(this, a);
  };
  const origRun = vm.runInContext;
  vm.runInContext = function (code, ...a) {
    c.runs++;
    c.runChars += typeof code === 'string' ? code.length : 0;
    return origRun.call(this, code, ...a);
  };
  const origNew = vm.runInNewContext;
  vm.runInNewContext = function (code, ...a) {
    c.contexts++;
    c.runs++;
    c.runChars += typeof code === 'string' ? code.length : 0;
    return origNew.call(this, code, ...a);
  };
  const OrigScript = vm.Script;
  vm.Script = class extends OrigScript {
    constructor(code, ...a) {
      super(code, ...a);
      c.runs++;
      c.runChars += typeof code === 'string' ? code.length : 0;
    }
  };
  const origRead = fs.readFileSync;
  fs.readFileSync = function (p, ...a) {
    const r = origRead.call(this, p, ...a);
    try {
      const abs = typeof p === 'string' ? path.resolve(p) : null;
      if (abs && abs.startsWith(ROOT + path.sep) && !abs.startsWith(TESTS) && !abs.includes(`${path.sep}node_modules${path.sep}`)) {
        const rel = path.relative(ROOT, abs);
        c.reads++;
        c.readChars += r.length;
        c.readFiles[rel] = (c.readFiles[rel] || 0) + 1;
      }
    } catch {}
    return r;
  };
  for (const k of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork']) {
    const o = cp[k];
    cp[k] = function (...a) {
      c.spawns++;
      return o.apply(this, a);
    };
  }
  process.on('exit', () => {
    try {
      fs.mkdirSync(path.join(OUT, 'vm'), {recursive: true});
      fs.writeFileSync(
        path.join(OUT, 'vm', process.pid + '.json'),
        JSON.stringify({file: process.env.TW_FILE || null, argv: process.argv.slice(1), ...c})
      );
    } catch {}
  });
}
