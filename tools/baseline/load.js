// The frozen engine baselines (tools/baseline/README.md): a version's files as they stood on a main commit, checked
// byte for byte against versions.json before anything runs, and loaded apart from the live engine, so no later edit of
// core.js or model.js reaches them. Offline only: nothing here is served to players or loaded by the app or the sheet.
//
//   const BL = require('./tools/baseline/load.js');
//   BL.core('v1')       // the version's core.js as a module of its own: replayProgress, scoreAnswer, holdE, rtWeight...
//   BL.selectors('v1')  // the version's selectors from its model.js: bracketPick, selectA, selectB, fullP... (setP sets
//                       // the records selectors A and B read)
//   BL.modelSource('v1')  // the version's whole model.js, for a tool that runs it in a vm (tools/ratedworld.js's way)
//   BL.scorer('v1' | 'live', C)  // a replay's today arm: the version's core, or C (the checkout's) for 'live'
'use strict';
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  vm = require('vm');

const DIR = __dirname;
const VERSIONS = JSON.parse(fs.readFileSync(path.join(DIR, 'versions.json'), 'utf8'));
const versions = () => Object.keys(VERSIONS).filter(v => /^v\d+$/.test(v));
const entry = v => {
  if (!versions().includes(v)) throw new Error(`no baseline ${v} (tools/baseline/versions.json has ${versions().join(', ')})`);
  return VERSIONS[v];
};

// A file's git blob id (what git hash-object gives): the same id as the file on the commit it was copied from.
const blobOf = buf => crypto.createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');

// A version's file, its bytes checked against versions.json (dir: the folder of the versions, this one by default; a
// test points it at a changed copy). Throws on any difference: a baseline that changed is no baseline.
function read(v, name, dir = DIR) {
  const f = entry(v).files[name];
  if (!f) throw new Error(`baseline ${v} has no ${name}`);
  const buf = fs.readFileSync(path.join(dir, v, name));
  if (sha256(buf) !== f.sha256 || blobOf(buf) !== f.blob)
    throw new Error(`baseline ${v}: ${name} is not the file frozen from ${entry(v).commit} (cut a new version instead)`);
  return buf.toString('utf8');
}

// The version's core.js as a module of its own (never the live core.js's module), its bytes checked first.
const CORES = {};
function core(v, dir = DIR) {
  const key = v + '\0' + dir;
  if (!CORES[key]) {
    const src = read(v, 'core.js', dir),
      file = path.join(dir, v, 'core.js'),
      m = {exports: {}};
    // as Node runs a CommonJS file (this: its exports), from the bytes just checked
    vm.runInThisContext(require('module').wrap(src), {filename: file}).call(m.exports, m.exports, require, m, file, path.dirname(file));
    CORES[key] = m.exports;
  }
  return CORES[key];
}

// The text between a marker and the next end marker, the marker found exactly once.
function cut(src, a, b) {
  const i = src.indexOf(a);
  if (i < 0 || src.indexOf(a, i + 1) >= 0) throw new Error(`a selector cut's marker is not in the file once: ${a}`);
  const j = src.indexOf(b, i);
  if (j < 0) throw new Error(`a selector cut's end marker is missing: ${JSON.stringify(b)}`);
  return src.slice(i, j);
}
// Selectors from a model.js text: the cuts run in a vm with the core module's functions as its globals and an empty P
// (the player's records, which selectors A and B read: setP replaces it); the names listed returned, with setP.
function selectorsOf(src, C, {cuts, names}) {
  const ctx = vm.createContext({...C, P: {}}),
    S = vm.runInContext(cuts.map(([a, b]) => cut(src, a, b)).join('\n') + `\n({${names.join(', ')}})`, ctx);
  S.setP = P => (ctx.P = P);
  return S;
}
// The version's selectors, from its own model.js and its own core.
const selectors = (v, dir = DIR) => selectorsOf(read(v, 'model.js', dir), core(v, dir), entry(v).selectors);

// The version's whole model.js, its bytes checked.
const modelSource = (v, dir = DIR) => read(v, 'model.js', dir);

// A replay's today arm (tools/studies/ree395/: --baseline): the version's core, or live, the checkout's core.js C as it is.
const scorer = (name, C) => (name === 'live' ? C : core(name));

module.exports = {versions, entry, read, core, selectors, selectorsOf, modelSource, scorer, blobOf, sha256, DIR};
