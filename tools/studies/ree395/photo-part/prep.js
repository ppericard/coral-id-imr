// REE-437, step 3 of the engine rewrite: the fit's rows with the photo part's keys (README.md beside this file).
// Read-only. The rows are the offline fit's own (../rewrite-pr5/prep.js rowsOf: the same private replies, the same
// columns, players as P1, P2... from column A when given, else devices as D1, D2...; never column B, P, Q or X); this
// file only adds to each row what three levels read:
//   o    the specimen: the observation its photos come from (core.js statePhotoMap, obsKey: the key of the state's
//        photo memory; a photo without one is its own); '' when the photos shown come from several, or there is none
//   kn   whether every photo shown has a record in today's content files (a count for the run's reading; no level)
//   st   the photos shown: one photo's file, or the files of a question that shows several, sorted and joined: one
//        node, so one set of parameters (the Codex finding on #1820 carried on REE-395, 2026-12-09)
//   key  the hand-made groups the unit sits in: {rank: node} for each ranked node above it in the subject's Key view
//        (data/<subject>-tree.json views.key, read through taxtree.js), from the unit up
// The export stays outside the repository (rule D2).
//
//   node tools/studies/ree395/photo-part/prep.js <raw dir> <export.json> [--repo <checkout>]
'use strict';
const fs = require('fs'),
  path = require('path');
const P5 = require('../rewrite-pr5/prep.js');

// The specimen of the photos ph under the core's photo map pm ({file: [taxon, observation]}).
const specimenOf = (C, pm, ph) => {
  const O = [...new Set(ph.map(f => (pm[f] && pm[f][1]) || C.obsKey('', f)))];
  return O.length === 1 ? O[0] : '';
};
// The photos shown as one node: a photo alone is itself, several are their set.
const shownOf = ph => [...ph].sort().join(' ');
// A subject's Key view as a tree (taxtree.js), null when its section or the view is not there.
function keyTree(TT, sec) {
  const V = TT.ttSection(sec, 'key');
  return V ? TT.ttBuild(V.nodes) : null;
}
// The ranked nodes above unit u in the Key view T, from the unit up: {rank: node id}. The view's nodes carry the ids
// the content files hold (core.js idDown of the scheme's id); a group with no rank (the units in no group) is no node.
function keyOf(TT, T, C, u) {
  const out = {};
  if (!T) return out;
  const P = TT.ttPath(T, C.idDown(u));
  for (let i = P.length - 2; i >= 0; i--) {
    const n = T.node.get(P[i]);
    if (n.rank && !(n.rank in out)) out[n.rank] = String(n.id);
  }
  return out;
}

// X: ../rewrite-pr5/prep.js rowsOf's result; S: {C: core.js, TT: taxtree.js, rd: a checkout's JSON reader (null for a
// file that is not there)}. Adds o, st and key to each row, and the Key nodes' names to X.nodes.
function addParts(X, S) {
  const {C, TT, rd} = S;
  const pm = C.statePhotoMap([rd('data.json'), rd('fish-game.json'), rd('seaslug-game.json')]);
  const trees = {};
  X.rows.forEach(r => {
    if (!(r.s in trees)) trees[r.s] = keyTree(TT, rd(`data/${r.s}-tree.json`));
    const ph = r.ph || [];
    r.o = ph.length ? specimenOf(C, pm, ph) : '';
    // kn: every photo shown has a record in today's content files (a photo gone since stands as its own specimen)
    r.kn = ph.length > 0 && ph.every(f => Object.prototype.hasOwnProperty.call(pm, f));
    r.st = shownOf(ph);
    r.key = keyOf(TT, trees[r.s], C, r.u);
    Object.entries(r.key).forEach(([rank, id]) => {
      X.nodes[r.s + '|' + id] = {name: trees[r.s].node.get(id).name, rank};
    });
  });
  return X;
}

if (require.main !== module) {
  module.exports = {addParts, specimenOf, shownOf, keyTree, keyOf};
  return;
}

const argv = process.argv.slice(2);
const i = argv.indexOf('--repo');
const REPO = path.resolve(i > 0 ? argv[i + 1] : path.join(__dirname, '..', '..', '..', '..'));
const [RAW, OUT] = argv;
if (!RAW || !OUT) throw new Error('usage: prep.js <raw dir> <export.json> [--repo <checkout>]');
if (P5.inside(REPO, OUT) || P5.inside(REPO, RAW)) throw new Error('the raw replies and the export stay outside the repository (rule D2)');
const rd = f => {
  const p = path.join(REPO, f);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
};
const S = {C: require(path.join(REPO, 'core.js')), A: require(path.join(REPO, 'analysis.js')), TT: require(path.join(REPO, 'taxtree.js')), rd};
const B = {cg: P5.block(RAW, 'cg-'), l: P5.block(RAW, 'l-'), rv: P5.block(RAW, 'rv-'), y: P5.block(RAW, 'y-'), a: P5.block(RAW, 'a-')};
const X = addParts(P5.rowsOf(B, S), S);
fs.writeFileSync(OUT, JSON.stringify({v: 1, rows: X.rows, nodes: X.nodes, first: Math.min(...B.cg.keys()), last: Math.max(...B.cg.keys())}));
// Per subject: the answers, those with a photo logged, with every photo found in today's records (and the devices with
// 100 such answers or more: the fit's gate on the answers with a record), with one specimen, with several photos, with a
// Key group.
const by = {};
X.rows.forEach(r => {
  const n = (by[r.s] = by[r.s] || {answers: 0, photo: 0, record: 0, specimen: 0, several: 0, keyed: 0, dev: {}});
  n.answers++;
  if ((r.ph || []).length) n.photo++;
  if (r.kn) {
    n.record++;
    n.dev[r.p] = (n.dev[r.p] || 0) + 1;
  }
  if (r.o) n.specimen++;
  if ((r.ph || []).length > 1) n.several++;
  if (Object.keys(r.key).length) n.keyed++;
});
Object.values(by).forEach(n => {
  n.devices_100_record = Object.values(n.dev).filter(x => x >= 100).length;
  delete n.dev;
});
console.log(`rows ${X.rows.length}; players ${X.players} (by ${X.keyedBy}); left out ${JSON.stringify(X.left)}; ${JSON.stringify(by)}`);
