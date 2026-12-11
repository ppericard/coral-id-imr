// REE-478, the refit: the replay's rows with what the photo parts read (README.md beside this file).
// Read-only. It reads the export of ../photo-memory/prep.js (the rows of ../rewrite-pr6/prep.js with what each answer's
// memory is of, outside the repository) and the public content files of a checkout, and writes the same export with
// three more fields per row, outside the repository too. Nothing new is computed here: each field is another study's,
// by that study's own code.
//   ph   the photos that describe the question (../rewrite-pr5/prep.js keyPhotos: a Find the X's own tile alone)
//   st   those photos as one node (../photo-part/prep.js shownOf: one photo itself, several sorted and joined)
//   z    their descriptors, each column centred on its list's mean (../photo-prior/prep.js centred, questionZ); zn: how
//        many of them carry a descriptor
//
//   node tools/studies/ree395/refit/prep.js <export-ob.json> <export-refit.json> [--repo <checkout>]
'use strict';
const fs = require('fs'),
  path = require('path');
const P5 = require('../rewrite-pr5/prep.js'),
  PP = require('../photo-part/prep.js'),
  PR = require('../photo-prior/prep.js');

const words = x =>
  String(x || '')
    .split(/\s+/)
    .filter(Boolean);
// rows: the export's rows (each with the row the replay reads: its mode fifth, its photos sixth); Z: every photo's
// centred columns (PR.centred). Adds ph, st, z and zn to each row.
function addPhoto(rows, Z) {
  rows.forEach(x => {
    const ph = P5.keyPhotos(String(x.row[5] || ''), words(x.row[6]));
    x.ph = ph;
    x.st = PP.shownOf(ph);
    Object.assign(x, PR.questionZ(Z, ph));
  });
  return rows;
}

if (require.main !== module) {
  module.exports = {addPhoto};
  return;
}

const argv = process.argv.slice(2);
const i = argv.indexOf('--repo');
const REPO = path.resolve(i > 0 ? argv[i + 1] : path.join(__dirname, '..', '..', '..', '..'));
const [SRC, OUT] = argv;
if (!SRC || !OUT) throw new Error('usage: prep.js <export-ob.json> <export-refit.json> [--repo <checkout>]');
if (P5.inside(REPO, SRC) || P5.inside(REPO, OUT)) throw new Error('the exports stay outside the repository (rule D2)');
const rd = f => {
  const p = path.join(REPO, f);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
};
const S = {C: require(path.join(REPO, 'core.js')), A: require(path.join(REPO, 'analysis.js')), rd};
const X = JSON.parse(fs.readFileSync(SRC, 'utf8'));
if (!X.rows.length || !('ob' in X.rows[0])) throw new Error('an export of ../photo-memory/prep.js (each row with its ob)');
addPhoto(X.rows, PR.centred(PR.described(S)));
fs.writeFileSync(OUT, JSON.stringify(X));
const by = {};
X.rows.forEach(x => {
  const n = (by[x.s] = by[x.s] || {answers: 0, photo: 0, described: 0, several: 0});
  n.answers++;
  if (x.ph.length) n.photo++;
  if (x.ph.length && x.zn === x.ph.length) n.described++;
  if (x.ph.length > 1) n.several++;
});
console.log(JSON.stringify(by));
