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
//   node tools/bracket_fixture.js --check     says which of the frozen files differ from this tree's (no write)
//
// The files: each data file read, gzipped (<file>.gz, its path kept); manifest.json: the commit, each file's SHA-256 (of its
// text, checked when the test reads it) and the units the test's made-up player has met per world (the corals', the fish's,
// which the sea slugs' settings play). Which files: those ratedworld reads while it builds the two worlds (dataFrom), so a
// new data file it reads joins the fixture at the next freeze, and the test refuses it until then.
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
function check() {
  const man = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')),
    {files, met} = read(),
    off = [...new Set([...Object.keys(man.files), ...Object.keys(files)])].filter(f => !(f in files) || man.files[f] !== sha(files[f])),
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
  } else {
    const i = process.argv.indexOf('--at'),
      man = write(i > 0 ? process.argv[i + 1] : 'HEAD'),
      kb = Object.keys(man.files).reduce((t, f) => t + fs.statSync(path.join(DIR, f + '.gz')).size, 0) / 1024;
    console.log(`${path.relative(ROOT, DIR)}: ${Object.keys(man.files).length} files (${Math.round(kb)} KB gzipped), taken on ${man.at.slice(0, 8)}`);
  }
}
module.exports = {read, check, MET, DIR, MANIFEST};
