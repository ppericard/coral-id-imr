#!/usr/bin/env node
// The fish photos tests/bracket.test.js plays, pinned (tests/fixtures-bracket-fish.json). Its runs on the fish (and on the
// sea slugs, which play the fish world) draw their photos among the twelve fish units the made-up player has met, and a
// bot's refill of the candidate photos (fish-game.json) adds photos to them: the draw among a unit's photos then moves
// every later random number, and the one seed the test reads (rule L11: one look) lands elsewhere (main red at 328ca221,
// the baseline's Again on the fish at -0.027 for -0.071 the commit before, with no change of code). The test plays these
// units' photos as this file holds them, whatever a refill did since; their other units and the world are the live ones.
//
//   node tools/bracket_fixture.js [--at REF]  writes the file from this tree's data (fish.json, fish-photos.json,
//                                             fish-game.json, curation.json), checked equal to REF's (default HEAD),
//                                             with REF's commit
//   node tools/bracket_fixture.js --check     says whether the file matches this tree's data (no write)
// The file holds 57e1f4e's data (git checkout 57e1f4e -- fish-game.json fish-photos.json, then --at 57e1f4e), the last
// commit on which the test passed on the live data: the state its one look was declared on.
//
// Rebuild it only on purpose (a change of the units' shape the engine reads), and say in the PR what the test then reads.
const fs = require('fs'),
  path = require('path'),
  {spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..'),
  OUT = path.join(ROOT, 'tests', 'fixtures-bracket-fish.json'),
  RW = require('./ratedworld.js');
// The units the test's made-up player has met: the first twelve of the pool (tests/bracket.test.js engine).
const MET = 12;
// The fields of a photo the draw and the prediction read; the others (where it comes from, its credit, its licence, its
// crop) are left out to keep the file small (2.2 MB for 4.9). The test's runs read the same with them and without them
// (checked when the file was made: the console lines of its "after a miss" tests, word for word; leaving out t, jt and
// from as well changed them).
const DROP = ['src', 'a', 'lic', 'bb', 'ar', 'xc', 'rep', 'via', 'xn', 'nd', 'iv', 'ct', 'auto', 'cr'];
const slim = p => Object.fromEntries(Object.entries(p).filter(([k]) => !DROP.includes(k)));

const DATA = ['fish.json', 'fish-photos.json', 'fish-game.json', 'curation.json'];
const git = a => spawnSync('git', a, {cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28});
// The commit whose fish data this tree holds: ref (default HEAD), each data file checked equal to the ref's.
function commitOf(ref) {
  const sha = git(['rev-parse', '--verify', ref + '^{commit}']).stdout.trim();
  if (!sha) throw new Error(`no commit ${ref}`);
  const off = DATA.filter(f => git(['show', `${sha}:${f}`]).stdout !== fs.readFileSync(path.join(ROOT, f), 'utf8'));
  if (off.length) throw new Error(`this tree's ${off.join(', ')} differ from ${ref}'s: check them out first (git checkout ${ref} -- ${off.join(' ')})`);
  return sha;
}
function build(ref = 'HEAD') {
  const at = commitOf(ref),
    U = RW.unitsOf('fish'),
    W = RW.world(U, 3),
    {ctx} = RW.engine(U, W, {app: 'truth', seed: 1}),
    met = ctx.pool().slice(0, MET);
  return {
    about: 'the photos of the fish units tests/bracket.test.js plays, pinned so that a refill of the candidate photos moves none of its runs (tools/bracket_fixture.js)',
    at,
    met,
    views: Object.fromEntries(met.map(n => [n, Object.fromEntries(Object.entries(U.views(n)).map(([v, L]) => [v, L.map(slim)]))]))
  };
}
const text = j => '{\n' + Object.entries(j).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n';

if (require.main === module) {
  const i = process.argv.indexOf('--at'),
    j = build(i > 0 ? process.argv[i + 1] : 'HEAD');
  if (process.argv.includes('--check')) {
    const old = JSON.parse(fs.readFileSync(OUT, 'utf8')),
      same = JSON.stringify(old.met) === JSON.stringify(j.met) && JSON.stringify(old.views) === JSON.stringify(j.views);
    console.log(same ? 'the pinned photos are this tree\'s' : `the pinned photos (taken on ${old.at.slice(0, 8)}) differ from this tree's`);
  } else {
    fs.writeFileSync(OUT, text(j));
    const n = Object.values(j.views).reduce((t, v) => t + Object.values(v).flat().length, 0);
    console.log(`${path.relative(ROOT, OUT)}: ${j.met.length} units, ${n} photos, taken on ${j.at.slice(0, 8)}`);
  }
}
module.exports = {build, MET};
