// REE-414, the perimeters study (docs/reviews/2026-12-10-ree414-perimeters.md; its section 1 was declared and committed
// before the run). Read-only and offline: it reads the export of ../ree395/rewrite-pr6/prep.js and the folds of
// ./folds_pure.py, both kept outside the repository, and prints aggregates only: no device id, no name, no row of one
// device (rules D1, D2, L12). Nothing here is served or changes the app.
//
//   node tools/studies/ree414/perimeters.js <export.json> <folds.json> [--json <report.json>] [--draws 400] [--boot 2000]
//
// It runs ./replay.js's subject() once per perimeter, every comparison between devices on its one scale (the expected
// success on the perimeter's reference draw). The perimeters, from the data's own fields:
//   corals  imr: core.js slateOf(data.json), the slate the IMR course teaches (Millepora in, the bonus genera out);
//           all: core.js gameOf(data.json), the slate and the bonus genera;
//   fish    c1, c12: the families of circle 1, and of circles 1 and 2, in the structure in force (fish.json with
//           curation.json's structure: core.js structApply, then treeGen's c1 and c2); all: every family the game asks.
// The whole subject runs first: it gives Pierre's hypothesis (progress, answers and active days against the level) and
// the strong devices (the top third by level among those with 30 answers or more), whose first pass every perimeter
// then reports. Every perimeter reports the hysteresis sweep: enter at a width D, leave above r D.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const ST = path.join(REPO, 'tools', 'studies', 'ree395');
const RP = require('./replay.js');
const SRV = require(path.join(ST, 'switchon', 'served.js'));

const RATIOS = [1, 1.1, 1.25, 1.5, 2],
  STRONG = 1 / 3, // the top third by level
  MIN = 30; // a device counts in the hypothesis and the strong set from 30 answers (study A's)
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));

// The perimeters of a subject: [{id, units(s, doc, U0) -> the end units}]; the whole subject last but run first.
function perimetersOf(s) {
  if (s === 'coral') return [{id: 'imr', units: (_, doc) => C.slateOf(doc)}, {id: 'all', units: (_, doc, U0) => U0}];
  if (s === 'fish') {
    const circles = () => {
      const S = C.subjectOf('fish'),
        F = C.structApply(S, read(path.join(REPO, 'fish.json')), read(path.join(REPO, 'curation.json'))),
        X = C.treeGen(F, {});
      return {c1: X.c1, c2: X.c2};
    };
    return [
      {id: 'c1', units: () => circles().c1},
      {id: 'c12', units: () => [...circles().c1, ...circles().c2]},
      {id: 'all', units: (_, doc, U0) => U0}
    ];
  }
  return [];
}

if (require.main !== module) {
  module.exports = {perimetersOf, RATIOS};
  return;
}
const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [EXPORT, FOLDS] = argv;
if (!EXPORT || !FOLDS) throw new Error('usage: perimeters.js <export.json> <folds.json> [--json <report.json>] [--draws 400] [--boot 2000]');
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if (inside(EXPORT) || inside(FOLDS) || (opt('--json') && inside(opt('--json')))) throw new Error('the export, the folds and the report stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree414/perimeters.js'); // one heavy run at a time (rule W24)
const draws = Math.max(50, Number(opt('--draws')) || 400);
const base = {
  models: SRV.build(),
  mem: read(path.join(ST, 'photo-memory', 'state.json')),
  params: read(path.join(ST, 'rewrite-pr5', 'params.json')),
  draws,
  boot: Math.max(100, Number(opt('--boot')) || 2000),
  Z0: RP.normals(draws, RP.rng(10)),
  ratios: RATIOS
};
const X = read(EXPORT),
  F = read(FOLDS).subjects,
  report = {v: 1, draws, boot: base.boot, ratios: RATIOS, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, subjects: {}};
['coral', 'fish'].forEach(s => {
  const xs = X.rows.filter(x => x.s === s),
    P = perimetersOf(s),
    all = P.find(p => p.id === 'all'),
    levels = new Map(),
    out = (report.subjects[s] = {perimeters: {}});
  const t0 = Date.now();
  // the whole subject first: the hypothesis and the strong devices
  const whole = RP.subject(s, xs, F[s], {...base, hypothesis: true, levels});
  const ranked = [...levels.entries()].sort((a, b) => b[1] - a[1]),
    strong = new Set(ranked.slice(0, Math.max(1, Math.round(ranked.length * STRONG))).map(x => x[0]));
  out.hypothesis = whole.hypothesis;
  out.strongDevices = strong.size;
  P.forEach(p => {
    const o = p.id === 'all' ? RP.subject(s, xs, F[s], {...base, strong}) : RP.subject(s, xs, F[s], {...base, strong, units: p.units});
    out.perimeters[p.id] = o;
    console.log(`== ${s} ${p.id}: ${o.units} units; ${o.devices} devices`);
  });
  if (!all) throw new Error(s + ': no whole perimeter');
  console.log(`== ${s}: ${((Date.now() - t0) / 1000).toFixed(1)} s; hypothesis ${JSON.stringify(out.hypothesis)}`);
});
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(report, null, 1));
