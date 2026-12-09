// REE-395, the state's photo memory: what each answer's memory is of (tools/studies/ree395/photo-memory/README.md).
// Read-only. It reads the export of ../rewrite-pr6/prep.js (outside the repository) and the public photo records of a
// checkout, and writes the same export with one more field per row, outside the repository too:
//   ob  the observations of the photos shown, each once: a photo's record names its observation (`o`: a colony, an
//       iNaturalist observation), as the draw reads it (model.js colonyMem: a colony counts as seen whatever view of it
//       was shown); a photo without a record, or whose record names none, is its own.
//
//   node tools/studies/ree395/photo-memory/prep.js <export.json> <export-ob.json> [--repo <checkout>]
'use strict';
const fs = require('fs'),
  path = require('path');
const P5 = require('../rewrite-pr5/prep.js');

// The public files that hold a subject's photo records, the game's first. A subject without a list: every photo is its
// own observation.
const FILES = {coral: ['data.json', 'data/cand.json'], fish: ['fish-game.json', 'fish-photos.json', 'data/fish-cand.json'], seaslug: ['seaslug-game.json', 'data/seaslug-cand.json']};

// {photo file: its observation} over the photo records of some parsed files: any object with a file name `f`; the first
// record that names an observation wins.
function obsOf(docs) {
  const out = {};
  const walk = x => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== 'object') return;
    if (typeof x.f === 'string' && x.f && !(out[x.f] && out[x.f] !== x.f)) out[x.f] = String(x.o || x.f);
    Object.values(x).forEach(y => y && typeof y === 'object' && walk(y));
  };
  docs.forEach(walk);
  return out;
}
const words = x =>
  String(x || '')
    .split(/\s+/)
    .filter(Boolean);
// The observations of a row's photos, each once, in the photos' order.
const rowObs = (photos, obs) => [...new Set(words(photos).map(f => obs[f] || f))];

if (require.main !== module) {
  module.exports = {obsOf, rowObs, FILES};
  return;
}

const argv = process.argv.slice(2);
const i = argv.indexOf('--repo');
const REPO = path.resolve(i > 0 ? argv[i + 1] : path.join(__dirname, '..', '..', '..', '..'));
const [SRC, OUT] = argv;
if (!SRC || !OUT) throw new Error('usage: prep.js <export.json> <export-ob.json> [--repo <checkout>]');
if (P5.inside(REPO, SRC) || P5.inside(REPO, OUT)) throw new Error('the exports stay outside the repository (rule D2)');
const X = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const maps = {};
const said = [];
[...new Set(X.rows.map(x => x.s))].forEach(s => {
  maps[s] = obsOf((FILES[s] || []).filter(f => fs.existsSync(path.join(REPO, f))).map(f => JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'))));
  const rows = X.rows.filter(x => x.s === s),
    files = new Set(rows.flatMap(x => words(x.row[6])));
  rows.forEach(x => (x.ob = rowObs(x.row[6], maps[s])));
  said.push(
    `${s}: ${files.size} photos in the log, ${[...files].filter(f => maps[s][f]).length} with a record, ` +
      `${[...files].filter(f => maps[s][f] && maps[s][f] !== f).length} with an observation named; ` +
      `${rows.filter(x => x.ob.length > 1).length} of ${rows.length} answers show two observations or more`
  );
});
fs.writeFileSync(OUT, JSON.stringify(X));
console.log(said.join('\n'));
