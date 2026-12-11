// REE-495's five follow-ups (REE-496 to REE-500): the keys of the parts the state lacks, on the fit's own rows
// (tools/studies/ree495/README.md; docs/reviews/2026-12-11-state-missing-parts.md, section 1.5). Read-only and offline:
// it reads the export of ../ree395/photo-memory/prep.js (outside the repository) and the public photo records of a
// checkout, and writes the same export with these fields on each row, outside the repository too:
//   own   {pair, mixed, species}: the keys of the player's own parts (levelfit.py factor 'own:<key>')
//           pair     each unordered pair of the unit asked and a wrong alternative's unit offered (names, or a Find the
//                    X's tiles: ../ree395/rewrite-pr7/replay.js question), 'a|b' in sorted order; none for a typed name
//           mixed    those pairs this player has already mixed up in the subject, either way round (an earlier answer
//                    of theirs that asked one of the two and gave the other)
//           species  the photo's confirmed species (the row's sp, core.js stateTaxon) when it is below the unit asked
//                    (the unit's name is not that species)
//   kind  the unit and the photo's judged phase ('unit|juvenile'), for a fish photo whose phase is set
//         (analysis.js photoMetaFish; one value over the photos of the unit asked, ../ree395/survey-b/count.js oneValue)
//   du    the days since this player's previous answer on the unit in the subject (null for the first)
//   R     the recall the game logged in the scoring record (1 when the record holds none; null without a record)
//
//   node tools/studies/ree495/prep.js <export-ob.json> <export-495.json> [--repo <checkout>]
'use strict';
const fs = require('fs'),
  path = require('path');
const P5 = require('../ree395/rewrite-pr5/prep.js');
const {oneValue} = require('../ree395/survey-b/count.js');

const DAY = 864e5;
const NO_KIND = ['', 'unknown', 'partly unknown', 'mixed'];
const words = x =>
  String(x || '')
    .split(/\s+/)
    .filter(Boolean);
const pairKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
// The unit's own name, the last part of its id ('coral:genus:Acropora' -> 'Acropora').
const unitName = u => String(u || '').split(':').pop();

// Adds the fields above to rows (one subject or several), in place. C: core.js; question: rewrite-pr7's reading of a
// row's question; metaF: {photo file: [ease, phase, ...]} of the fish (analysis.js photoMetaFish).
function annotate(rows, C, question, metaF) {
  const by = {};
  rows.forEach(x => (by[x.s + '\n' + x.p] = by[x.s + '\n' + x.p] || []).push(x));
  Object.values(by).forEach(rs => {
    rs.sort((a, b) => (a.row[1] || 0) - (b.row[1] || 0) || a.r - b.r);
    const mixed = new Set(),
      lastOn = {};
    rs.forEach(x => {
      const Q = question(x),
        pairs = [...new Set(Q.wr.map(b => pairKey(Q.t, b)))];
      x.own = {pair: pairs, mixed: pairs.filter(k => mixed.has(k)), species: x.sp && x.sp !== unitName(x.u) ? [x.sp] : []};
      const ph = P5.keyPhotos(x.row[5], words(x.row[6])),
        phase = x.s === 'fish' && ph.length ? oneValue(ph, f => (metaF[f] || [])[1]) : '';
      x.kind = NO_KIND.includes(phase) ? null : x.u + '|' + phase;
      const t = x.row[1] || 0;
      x.du = Object.prototype.hasOwnProperty.call(lastOn, x.u) ? Math.max(0, (t - lastOn[x.u]) / DAY) : null;
      lastOn[x.u] = t;
      const sc = x.row[C.LOG_SC];
      x.R = sc && typeof sc === 'object' ? (typeof sc.r === 'number' ? sc.r : 1) : null;
      // after the answer: a wrong unit given is a mix-up of the pair from now on
      if (!Q.ok && Q.a && Q.a !== Q.t) mixed.add(pairKey(Q.t, Q.a));
    });
  });
  return rows;
}

if (require.main !== module) {
  module.exports = {annotate, pairKey, unitName};
  return;
}

const argv = process.argv.slice(2);
const i = argv.indexOf('--repo');
const REPO = path.resolve(i > 0 ? argv[i + 1] : path.join(__dirname, '..', '..', '..'));
const [SRC, OUT] = argv;
if (!SRC || !OUT) throw new Error('usage: prep.js <export-ob.json> <export-495.json> [--repo <checkout>]');
if (P5.inside(REPO, SRC) || P5.inside(REPO, OUT)) throw new Error('the exports stay outside the repository (rule D2)');
const C = require(path.join(REPO, 'core.js')),
  A = require(path.join(REPO, 'analysis.js')),
  {question} = require('../ree395/rewrite-pr7/replay.js');
const metaF = A.photoMetaFish(JSON.parse(fs.readFileSync(path.join(REPO, 'fish-game.json'), 'utf8')));
const X = JSON.parse(fs.readFileSync(SRC, 'utf8'));
annotate(X.rows, C, question, metaF);
fs.writeFileSync(OUT, JSON.stringify(X));
// what the keys cover, per subject, on the rows the fit reads: counts only
const S = {};
X.rows
  .filter(x => x.fit)
  .forEach(x => {
    const c = (S[x.s] = S[x.s] || {rows: 0, pair: 0, mixed: 0, species: 0, kind: 0, du: 0, R: 0});
    c.rows++;
    if (x.own.pair.length) c.pair++;
    if (x.own.mixed.length) c.mixed++;
    if (x.own.species.length) c.species++;
    if (x.kind) c.kind++;
    if (x.du !== null) c.du++;
    if (x.R !== null) c.R++;
  });
console.log('rows the fit reads with a key, per subject:', JSON.stringify(S));
