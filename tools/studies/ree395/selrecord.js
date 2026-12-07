// REE-395, the engine rewrite's step 2 (docs/reviews/2026-12-07-engine-reference-model-comparison.md section 7.1): the reader
// of the full selection record. From one row of the Answers tab (its Context's s, docs/spec/answer.md "Context") it rebuilds
// the question's offer set and each offer's chances: the offer generator's (si, its chance to be among the offers: model.js
// photoSet, genRec) and the pick's (sv, its chance to be served given them: model.js bracketPick, servedChances), with its
// full prediction (of), its photo memory for the player (mb) and the observation it is (ob, matched against the unit's
// observations). A weighted reading of first-met answers reads them from here. Read-only: it fetches nothing, writes
// nothing, and reads no real row by itself (rule D1); the rows are given to it.
//
//   node tools/studies/ree395/selrecord.js <coral|fish|seaslug> <unit> '<the Context cell>'
//
// prints the offers as JSON, each matched to its observation key in the committed data (tools/ratedworld.js unitsOf). A
// tag matched by no observation (a photo hidden since, or a reserved photo the draw took back, which the game views do not
// list) or by more than one is left with key null and said so (keys: every match).
const C = require('../../../core.js');

// The record's memory buckets (core.js memBucket), as the readings name them: new, missed (shown and never right), shown
// (right once, or twice or more).
const MEMORY = ['new', 'missed', 'shown', 'shown'];
// An observation's tag, as model.js obsTag makes it (tests/selrecord.test.js checks they agree).
const tagOf = k => C.hash53(String(k)).slice(-5).padStart(5, '0');
// The selection record of a Context cell (text or object): its s as the sheet kept it (core.js selCheck), or null.
function recordOf(cx) {
  let o = cx;
  if (typeof cx === 'string') {
    try {
      o = JSON.parse(cx);
    } catch {
      return null;
    }
  }
  return o && typeof o === 'object' && o.s ? C.selCheck(o.s) : null;
}
// The offers of record s, keys: the unit's observation keys (p.o, else p.f) to match the tags against (none: unmatched).
// null when the record has no generator's keys (before gv, or a route the bracket does not build).
function offersOf(s, keys = []) {
  if (!s || !s.gv || !Array.isArray(s.ob)) return null;
  const byTag = new Map();
  for (const k of new Set(keys)) byTag.set(tagOf(k), [...(byTag.get(tagOf(k)) || []), k]);
  return {
    gv: s.gv,
    route: s.r,
    calibration: s.cq === 1,
    offers: s.ob.map((tag, i) => {
      const m = byTag.get(tag) || [];
      return {
        i,
        tag,
        key: m.length === 1 ? m[0] : null,
        keys: m,
        p: Array.isArray(s.of) ? s.of[i] : null,
        si: Array.isArray(s.si) ? s.si[i] : null,
        sv: Array.isArray(s.sv) ? s.sv[i] : null,
        mb: s.mb ? Number(s.mb[i]) : null,
        memory: s.mb ? MEMORY[Number(s.mb[i])] : null
      };
    })
  };
}
// The observation keys of unit n in a subject's committed data, every view.
function unitKeys(subject, n) {
  const RW = require('../../ratedworld.js'),
    U = RW.unitsOf(subject === 'coral' ? 'coral' : 'fish');
  return Object.values(U.views(n))
    .flat()
    .map(p => p.o || p.f);
}

module.exports = {MEMORY, tagOf, recordOf, offersOf, unitKeys};

if (require.main === module) {
  const [subject, n, cx] = process.argv.slice(2);
  if (!subject || !n || !cx) {
    console.error("usage: node tools/studies/ree395/selrecord.js <coral|fish|seaslug> <unit> '<the Context cell>'");
    process.exit(2);
  }
  const s = recordOf(cx);
  console.log(JSON.stringify(s ? offersOf(s, unitKeys(subject, n)) : null, null, 1));
}
