// REE-494: the fit's rows with each question's photo descriptors (README.md beside this file).
// Read-only. The rows are the offline fit's own with step 3's keys (../rewrite-pr5/prep.js rowsOf, ../photo-part/prep.js
// addParts: st, the photos shown as one node); this file only adds to each row what the descriptor prior reads:
//   z    {column: value}: the mean, over the photos shown, of each photo's descriptors, every column centred on the mean
//        of the photos of its list in today's content files (a fish's or a sea slug's list in <subject>-game.json
//        photos; a coral's genus). A photo without a record, or without a descriptor, counts 0 for it: its list's mean,
//        so it falls back to its unit.
//   zn   how many of the photos shown carry at least one descriptor (a count for the run's reading; no level reads it)
//   e    the judged ease the photos shown share, when they have one (the reading by band of the ease; no level reads it)
// The descriptors (the reference model's list, docs/reviews/2026-12-05-engine-reference-model-synthesis.md section 5:
// view, framing, the seven judged tags, the ease index, crop), as each subject's records hold them:
//   ease           a number: the judged ease 1 to 5, counted against (a fish's or a sea slug's e)
//   <tag>=<value>  1 or 0 per value of each of the seven judged tags (judging/GRID.md "The code": pose, whole, light,
//                  colour, clarity, size, count; a fish's or a sea slug's jt), of a coral's view (the game's: wide,
//                  medium, macro: its zoom level) and of its quality 1 to 3 when it is rated
//   cropped        1 when the photo in play is a crop of its original (a record's cr; a coral's crop in curation.json)
// The export stays outside the repository (rule D2).
//
//   node tools/studies/ree395/photo-prior/prep.js <extract.json> <export.json> [--repo <checkout>]
//   node tools/studies/ree395/photo-prior/prep.js --coverage [--repo <checkout>]
//       the descriptors the content files hold, per subject (no log row is read)
'use strict';
const fs = require('fs'),
  path = require('path');
const P5 = require('../rewrite-pr5/prep.js'),
  PP = require('../photo-part/prep.js');

// A photo's columns before centring are the core's (core.js statePhotoDesc, the one reader the game and the replays
// use): a fish's or a sea slug's from its record's e, jt and cr; a coral's from the view the game shows it in (its zoom
// level), its quality 1 to 3 when it is rated (m: analysis.js photoMeta's [view, quality]) and its crop in curation.json.
const coralRec = (m, rated, cropped) => ({vw: String(m[0]), ...(rated ? {ql: m[1]} : {}), ...(cropped ? {cr: 1} : {})});
// The group of a column: a tag's columns ('pose=o') are one group, a number ('ease') its own.
const groupOf = c => c.split('=')[0];
// Every photo record of a coral genus in the content file, whatever its view: {file: genus}.
function coralLists(data) {
  const out = {},
    put = (g, L) => (Array.isArray(L) ? L : []).forEach(p => p && p.f && !(p.f in out) && (out[p.f] = g));
  const gen = {...((data && data.gen) || {}), ...((data && data.x && data.x.gen) || {})};
  Object.keys(gen).forEach(g => {
    Object.values(gen[g].views || {}).forEach(L => put(g, L));
    put(g, ((data && data.course) || {})[g]);
    put(g, ((data && data.cand) || {})[g]);
  });
  return out;
}
// The photos' columns of every subject, read from a checkout (S: {C, A, rd}): {raw: {file: {column: value}}, list:
// {file: its list}}. The first record of a file wins, as the fit's other readers.
function described(S) {
  const {C, A, rd} = S;
  const raw = {},
    list = {};
  for (const s of ['fish', 'seaslug']) {
    const G = rd(s + '-game.json') || {};
    Object.entries(G.photos || {}).forEach(([k, L]) =>
      (Array.isArray(L) ? L : []).forEach(p => {
        if (!p || !p.f || p.f in raw) return;
        raw[p.f] = C.statePhotoDesc(p);
        list[p.f] = s + '|' + k;
      })
    );
  }
  const data = rd('data.json'),
    cur = rd('curation.json') || {},
    qual = rd('quality.json') || {};
  if (data) {
    const meta = A.photoMeta(data, cur, qual, rd('data/metrics.json') || {}, C),
      G = coralLists(data);
    Object.entries(meta).forEach(([f, m]) => {
      if (f in raw) return;
      raw[f] = C.statePhotoDesc(coralRec(m, !!((cur.quality || {})[f] || (qual.q || {})[f]), !!(cur.crop || {})[f]));
      list[f] = 'coral|' + (G[f] || '');
    });
  }
  return {raw, list};
}
// The mean of each column over the photos of each list that carry its group: {list: {column: mean}}. A tag's column is
// 0 for a photo with another value of that tag, so its mean is that value's share of the list.
function centres(D) {
  const n = {},
    sum = {};
  Object.entries(D.raw).forEach(([f, d]) => {
    const l = D.list[f],
      N = (n[l] = n[l] || {}),
      T = (sum[l] = sum[l] || {});
    new Set(Object.keys(d).map(groupOf)).forEach(g => (N[g] = (N[g] || 0) + 1));
    Object.entries(d).forEach(([c, v]) => (T[c] = (T[c] || 0) + v));
  });
  const out = {};
  Object.keys(sum).forEach(l => (out[l] = Object.fromEntries(Object.entries(sum[l]).map(([c, t]) => [c, t / n[l][groupOf(c)]]))));
  return out;
}
// Each photo's columns centred on its list's mean: {file: {column: value}}, every column of the list whose group the
// photo carries (its own value of a tag 1, the others 0, each less the value's share of the list).
function centred(D) {
  const M = centres(D),
    z = {};
  Object.entries(D.raw).forEach(([f, d]) => {
    const groups = new Set(Object.keys(d).map(groupOf)),
      out = (z[f] = {});
    Object.entries(M[D.list[f]] || {}).forEach(([c, m]) => {
      if (groups.has(groupOf(c))) out[c] = (d[c] || 0) - m;
    });
  });
  return z;
}
// A question's columns from its photos' (ph: the files shown): the mean over the photos shown, a photo without a
// descriptor counting 0 for it. {z, zn}; the columns in one order, a column at 0 left out.
function questionZ(Z, ph) {
  const z = {};
  let zn = 0;
  ph.forEach(f => {
    const d = Z[f];
    if (!d || !Object.keys(d).length) return;
    zn++;
    Object.entries(d).forEach(([k, v]) => (z[k] = (z[k] || 0) + v / ph.length));
  });
  const out = {};
  Object.keys(z)
    .sort()
    .forEach(k => {
      const v = Math.round(z[k] * 1e6) / 1e6;
      if (v) out[k] = v;
    });
  return {z: out, zn};
}
// X: ../photo-part/prep.js addParts' result; adds z and zn to each row, and e, the judged ease its photos share (1 to 5;
// none when a photo has none or they differ), for the reading by band of the ease.
function addDesc(X, S) {
  const D = described(S),
    Z = centred(D);
  X.rows.forEach(r => {
    const ph = r.ph || [],
      es = [...new Set(ph.map(f => (D.raw[f] && 'ease' in D.raw[f] ? -D.raw[f].ease : null)))];
    Object.assign(r, questionZ(Z, ph));
    if (es.length === 1 && es[0]) r.e = es[0];
  });
  return X;
}
// The descriptors the content files hold, per subject: the photos described, their lists and, per group of columns,
// the photos that carry it by value.
function coverage(S) {
  const D = described(S),
    out = {};
  Object.entries(D.raw).forEach(([f, d]) => {
    const s = D.list[f].split('|')[0],
      o = (out[s] = out[s] || {photos: 0, lists: new Set(), values: {}});
    o.photos++;
    o.lists.add(D.list[f]);
    Object.entries(d).forEach(([c, v]) => {
      const g = groupOf(c),
        x = (o.values[g] = o.values[g] || {}),
        k = c === g ? String(v) : c.slice(g.length + 1);
      x[k] = (x[k] || 0) + 1;
    });
  });
  Object.values(out).forEach(o => (o.lists = o.lists.size));
  return out;
}

if (require.main !== module) {
  module.exports = {coralRec, groupOf, coralLists, described, centres, centred, questionZ, addDesc, coverage};
  return;
}

const argv = process.argv.slice(2);
const i = argv.indexOf('--repo');
const REPO = path.resolve(i > 0 ? argv[i + 1] : path.join(__dirname, '..', '..', '..', '..'));
const rd = f => {
  const p = path.join(REPO, f);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
};
const S = {C: require(path.join(REPO, 'core.js')), A: require(path.join(REPO, 'analysis.js')), TT: require(path.join(REPO, 'taxtree.js')), rd};
if (argv[0] === '--coverage') {
  console.log(JSON.stringify(coverage(S)));
  return;
}
const [SRC, OUT] = argv;
if (!SRC || !OUT) throw new Error('usage: prep.js <extract.json> <export.json> [--repo <checkout>] | prep.js --coverage [--repo <checkout>]');
if (P5.inside(REPO, OUT) || P5.inside(REPO, SRC)) throw new Error('the extract and the export stay outside the repository (rule D2)');
const E = P5.blocksOf(SRC);
const X = addDesc(PP.addParts(P5.rowsOf(E.B, S), S), S);
fs.writeFileSync(OUT, JSON.stringify({v: 1, rows: X.rows, nodes: X.nodes, read: {...X.read, extract: E.extract}, first: E.first, last: E.last}));
// Per subject: the answers, the players, the players with 100 answers or more, the answers with a photo logged, with
// every photo described, with none described, and with several photos.
const by = {};
X.rows.forEach(r => {
  const n = (by[r.s] = by[r.s] || {answers: 0, photo: 0, described: 0, none: 0, several: 0, pl: {}});
  n.answers++;
  n.pl[r.p] = (n.pl[r.p] || 0) + 1;
  const k = (r.ph || []).length;
  if (k) n.photo++;
  if (k && r.zn === k) n.described++;
  if (k && !r.zn) n.none++;
  if (k > 1) n.several++;
});
Object.values(by).forEach(n => {
  n.players = Object.keys(n.pl).length;
  n.players_100 = Object.values(n.pl).filter(x => x >= 100).length;
  delete n.pl;
});
console.log(`rows read ${X.read.rows}, kept ${X.rows.length}, dropped ${JSON.stringify(X.read.dropped)}; players ${X.players} (by ${X.keyedBy}); ${JSON.stringify(by)}`);
