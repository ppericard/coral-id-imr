#!/usr/bin/env node
// The data tests/bracket.test.js plays, frozen (tests/fixtures/bracket/). Its runs read one seed each (rule L11: one look),
// and every input of the draw moved them: the photos a refill of the candidate photos adds (main red at 328ca221), a
// Publish of the curation (main red at 73badabb, the corals' Again after the Porites curation), the units in play and their
// order. So the test builds its units from a copy of every data file tools/ratedworld.js reads (the photos, the curation,
// data.json and the course, forms.json, quality.json, picks.json, fish.json, fish-photos.json, fish-game.json), taken here
// at one commit, and fails on a read of any other file of the repository that is not code. The engine (model.js, core.js)
// and the units' build (app.js, core.js) stay the live code: a code change is what the test is for.
//
//   node tools/bracket_fixture.js [--at REF]  writes the fixture from this tree's data, checked equal to REF's (default
//                                             HEAD), with REF's commit
//   node tools/bracket_fixture.js --check     says which of the frozen files differ in content from this tree's (no write;
//                                             a file's spelling of its units and its layout are not a difference)
//   node tools/bracket_fixture.js --respell   once, on a fixture frozen before the id scheme: each file with its units in the
//                                             scheme, checked one to one against the file it was
//
// The files: each data file read, gzipped (<file>.gz, its path kept); manifest.json: the commit, each file's SHA-256 (of its
// text, checked when the test reads it) and the units the test's made-up player has met per world (the corals', the fish's,
// which the sea slugs' settings play). Which files: those ratedworld reads while it builds the two worlds (dataFrom), so a
// new data file it reads joins the fixture at the next freeze, and the test refuses it until then.
//
// The scheme (REE-256, 2026-12-11): ratedworld reads each file as the app reads it (core.js idsOfFile), so the units are
// subject:rank:Key whichever spelling the file holds, and the fixture holds the scheme. --respell wrote it from the fixture
// of 73badabb: `was` in the manifest holds, for each file it changed, the SHA-256 of the file's value as it was (its
// canonical JSON), and `back` (below) turns the respelt file into that value again, so that tests/bracketfixture.test.js
// shows at every run that no key was lost and no value changed but its spelling (the genera of data.json carry their
// `name`, the one addition). The course file is not a file of units (its genus names are laid on data.json by core.js
// withCourse, in the spelling data.json holds): it stays as frozen, and so do the files idsOfFile moves nothing in (forms.json,
// quality.json, picks.json by photo, fish-photos.json, and fish-game.json, whose entries `t01`... are the lecture's, F1).
//
// Freeze again only on purpose (a change of the units' shape the engine reads, or new data the test should play), and
// say in the PR what the test then reads and what its runs print.
const fs = require('fs'),
  path = require('path'),
  zlib = require('zlib'),
  crypto = require('crypto'),
  {spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..'),
  DIR = path.join(ROOT, 'tests', 'fixtures', 'bracket'),
  MANIFEST = path.join(DIR, 'manifest.json'),
  C = require('../core.js'),
  RW = require('./ratedworld.js');
// The units the test's made-up player has met: the first twelve of the pool (tests/bracket.test.js engine).
const MET = 12;
const WORLDS = ['coral', 'fish'];
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const git = a => spawnSync('git', a, {cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28});

// The data files ratedworld reads to build the two worlds, with their text, and the units met in each.
function read() {
  const files = {};
  RW.dataFrom(f => JSON.parse((files[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'))));
  try {
    const met = {};
    for (const s of WORLDS) {
      const U = RW.unitsOf(s),
        {ctx} = RW.engine(U, RW.world(U, 3), {app: 'truth', seed: 1});
      met[s] = ctx.pool().slice(0, MET);
    }
    return {files, met};
  } finally {
    RW.dataFrom(null);
  }
}
// The commit whose data this tree holds: ref (default HEAD), each data file checked equal to the ref's.
function commitOf(ref, files) {
  const at = git(['rev-parse', '--verify', ref + '^{commit}']).stdout.trim();
  if (!at) throw new Error(`no commit ${ref}`);
  const off = Object.keys(files).filter(f => git(['show', `${at}:${f}`]).stdout !== files[f]);
  if (off.length) throw new Error(`this tree's ${off.join(', ')} differ from ${ref}'s: check them out first (git checkout ${ref} -- ${off.join(' ')})`);
  return at;
}
function write(ref = 'HEAD') {
  const {files, met} = read(),
    at = commitOf(ref, files);
  fs.rmSync(DIR, {recursive: true, force: true});
  for (const [f, text] of Object.entries(files)) {
    const out = path.join(DIR, f + '.gz');
    fs.mkdirSync(path.dirname(out), {recursive: true});
    fs.writeFileSync(out, zlib.gzipSync(text, {level: 9}));
  }
  const man = {
    about: 'the data tests/bracket.test.js plays, frozen so that no Publish and no refill of the candidate photos moves its runs (tools/bracket_fixture.js)',
    at,
    files: Object.fromEntries(Object.keys(files).sort().map(f => [f, sha(files[f])])),
    met
  };
  fs.writeFileSync(MANIFEST, '{\n' + Object.entries(man).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}\n');
  return man;
}
// A frozen file's text, checked against the manifest.
function frozenText(man, f) {
  const text = zlib.gunzipSync(fs.readFileSync(path.join(DIR, f + '.gz'))).toString('utf8');
  if (sha(text) !== man.files[f]) throw new Error(`${f}: not the file the manifest holds`);
  return text;
}
// A file's value with its units in the scheme, as the app reads the file (core.js idsOfFile), and its canonical text: two
// files are the same data when these are, whichever spelling and layout they were written in.
const canon = (f, v) => JSON.stringify(C.idsOfFile(v, f, true));
// A respelt file turned back to what it was: the units of the scheme as the ids in use before it (core.js idsRead, idDown),
// the genera of data.json without the `name` the respelling gave each (its key before). What --respell checks against `was`
// and tests/bracketfixture.test.js checks at every run: one to one, no key lost, no value changed but its spelling.
function back(f, v) {
  const out = C.idsRead(v, C.idDown),
    bare = G =>
      !G || typeof G !== 'object'
        ? G
        : Object.fromEntries(
            Object.entries(G).map(([k, r]) => {
              if (r && typeof r === 'object' && r.name === k) {
                const {name, ...rest} = r;
                return [k, rest];
              }
              return [k, r];
            })
          );
  if (f !== 'data.json' || !out || typeof out !== 'object') return out;
  return {...out, gen: bare(out.gen), ...(out.x ? {x: {...out.x, gen: bare(out.x.gen)}} : {})};
}
// The fixture frozen before the scheme, each file with its units in the scheme (above); the units met likewise, checked
// against the engine's pool on the respelt files. Refuses a file whose respelling is not one to one.
function respell() {
  const man = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  if (man.was) throw new Error('the fixture is respelt already (its manifest holds `was`)');
  const was = {},
    files = {};
  for (const f of Object.keys(man.files)) {
    const text = frozenText(man, f),
      old = JSON.parse(text),
      now = C.idsOfFile(old, f, true);
    if (JSON.stringify(now) === JSON.stringify(old)) {
      files[f] = text; // no unit in it (the course file, forms.json, quality.json, picks.json): as frozen
      continue;
    }
    const was0 = JSON.stringify(old);
    if (JSON.stringify(back(f, now)) !== was0) throw new Error(`${f}: its respelling is not one to one with the file frozen`);
    was[f] = sha(was0);
    files[f] = JSON.stringify(now);
  }
  RW.dataFrom(f => JSON.parse(files[f]));
  let met;
  try {
    met = {};
    for (const s of WORLDS) {
      const U = RW.unitsOf(s),
        {ctx} = RW.engine(U, RW.world(U, 3), {app: 'truth', seed: 1});
      met[s] = ctx.pool().slice(0, MET);
      // one to one with the units met before: the same units in the same order, each its old id of the scheme
      const was1 = man.met[s].map(n => C.idUp(n, s));
      if (JSON.stringify(met[s]) !== JSON.stringify(was1)) throw new Error(`${s}: the units met are not the frozen ones respelt`);
    }
  } finally {
    RW.dataFrom(null);
  }
  for (const [f, text] of Object.entries(files)) fs.writeFileSync(path.join(DIR, f + '.gz'), zlib.gzipSync(text, {level: 9}));
  const out = {
    about: man.about,
    at: man.at,
    respelt: 'REE-256, 2026-12-11: each file with its units in the scheme (tools/bracket_fixture.js --respell); `was` holds the SHA-256 of the value each changed file had',
    files: Object.fromEntries(Object.keys(files).sort().map(f => [f, sha(files[f])])),
    was,
    met
  };
  fs.writeFileSync(MANIFEST, '{\n' + Object.entries(out).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}\n');
  return out;
}
// Which frozen files differ in content from this tree's (a file's spelling and layout are not a difference), and which
// world's units met differ.
function check() {
  const man = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')),
    {files, met} = read(),
    off = [...new Set([...Object.keys(man.files), ...Object.keys(files)])].filter(
      f => !(f in files) || !(f in man.files) || canon(f, JSON.parse(frozenText(man, f))) !== canon(f, JSON.parse(files[f]))
    ),
    moved = WORLDS.filter(s => JSON.stringify(man.met[s]) !== JSON.stringify(met[s]));
  return {man, off, moved};
}

if (require.main === module) {
  if (process.argv.includes('--check')) {
    const {man, off, moved} = check();
    console.log(
      off.length || moved.length
        ? `the fixture (taken on ${man.at.slice(0, 8)}) differs from this tree: ${[...off, ...moved.map(s => s + "'s units met")].join(', ')}`
        : "the fixture holds this tree's data"
    );
  } else if (process.argv.includes('--respell')) {
    const man = respell();
    console.log(`${path.relative(ROOT, DIR)}: respelt in the scheme, ${Object.keys(man.was).length} files changed (${Object.keys(man.was).join(', ')})`);
  } else {
    const i = process.argv.indexOf('--at'),
      man = write(i > 0 ? process.argv[i + 1] : 'HEAD'),
      kb = Object.keys(man.files).reduce((t, f) => t + fs.statSync(path.join(DIR, f + '.gz')).size, 0) / 1024;
    console.log(`${path.relative(ROOT, DIR)}: ${Object.keys(man.files).length} files (${Math.round(kb)} KB gzipped), taken on ${man.at.slice(0, 8)}`);
  }
}
module.exports = {read, check, respell, back, frozenText, MET, DIR, MANIFEST};
