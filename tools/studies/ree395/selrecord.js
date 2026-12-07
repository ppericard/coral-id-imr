// REE-395, the engine rewrite's step 2 (docs/reviews/2026-12-07-engine-reference-model-comparison.md section 7.1): the reader
// of the full selection record. From one row of the Answers tab (its Context's s, docs/spec/answer.md "Context") it rebuilds
// the question's offer set and each offer's chances: the offer generator's (its share of the draw's weights, logged by
// model.js photoSet, genRec, from which setChance gives the chance of the offers drawn, exactly) and the pick's (sv, its
// chance to be served given them: model.js bracketPick, servedChances), with its full prediction (of), its photo memory
// for the player (mb) and the observation it is (ob, matched against the unit's observations). A weighted reading of first-met answers reads them from here. Read-only: it fetches nothing, writes
// nothing, and reads no real row by itself (rule D1); the rows are given to it.
//
//   node tools/studies/ree395/selrecord.js <coral|fish|seaslug> <unit as logged, e.g. fish:family:Wrasses> '<the Context cell>'
//
// prints the offers as JSON, each matched to its observation key in the committed data (tools/ratedworld.js treeUnits). A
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
// The chance of the offers drawn, from their shares q (each one's weight over the weights the draw chose among, in the
// order drawn): each draw takes an offer by its weight among those left (model.js photoSet, wpick), so the offers come in
// that order with the chance q1 * q2 / (1 - q1) * q3 / (1 - q1 - q2) ..., and as a set (any order) with the sum of that
// over their orders. Exact from the shares alone: no other observation's weight enters. The shares are logged to 3
// significant digits, so the chance is as close. {order, set}.
function setChance(q) {
  const ord = L => {
    let p = 1,
      used = 0;
    for (const x of L) {
      if (!(1 - used > 0)) return 0;
      p *= x / (1 - used);
      used += x;
    }
    return p;
  };
  const perms = L => (L.length < 2 ? [L] : L.flatMap((x, i) => perms([...L.slice(0, i), ...L.slice(i + 1)]).map(r => [x, ...r])));
  return {order: ord(q), set: perms(q).reduce((t, L) => t + ord(L), 0)};
}
// The offers of record s, keys: the unit's observation keys (p.o, else p.f) to match the tags against (none: unmatched).
// null when the record has no generator's text g (core.js genRead; before it, or a route the bracket does not build).
function offersOf(s, keys = []) {
  const g = s && C.genRead(s.g);
  if (!g) return null;
  const byTag = new Map();
  for (const k of new Set(keys)) byTag.set(tagOf(k), [...(byTag.get(tagOf(k)) || []), k]);
  return {
    gv: g.gv,
    route: s.r,
    calibration: g.cq === 1,
    chance: setChance(g.si),
    offers: g.ob.map((tag, i) => {
      const m = byTag.get(tag) || [];
      return {
        i,
        tag,
        key: m.length === 1 ? m[0] : null,
        keys: m,
        p: Array.isArray(s.of) ? s.of[i] : null,
        share: g.si[i],
        sv: g.sv[i],
        mb: Number(g.mb[i]),
        memory: MEMORY[Number(g.mb[i])]
      };
    })
  };
}
// The observation keys of unit n in a subject's committed data, every view: n as the log holds it (subject:rank:Key) or
// as the files do, brought to the files' spelling by the app's own helper (core.js idDown).
function unitKeys(subject, n) {
  const RW = require('../../ratedworld.js'),
    U = RW.treeUnits(subject);
  return Object.values(U.views(C.idDown(n)))
    .flat()
    .map(p => p.o || p.f);
}

module.exports = {MEMORY, tagOf, recordOf, setChance, offersOf, unitKeys};

if (require.main === module) {
  const [subject, n, cx] = process.argv.slice(2);
  if (!subject || !n || !cx) {
    console.error("usage: node tools/studies/ree395/selrecord.js <coral|fish|seaslug> <unit> '<the Context cell>'");
    process.exit(2);
  }
  const s = recordOf(cx);
  console.log(JSON.stringify(s ? offersOf(s, unitKeys(subject, n)) : null, null, 1));
}
