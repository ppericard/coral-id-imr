// REE-395, the engine rewrite's step 2 (docs/reviews/2026-12-07-engine-reference-model-comparison.md section 7.1): the reader
// of the full selection record. From one row of the Answers tab (its Context's s, docs/spec/answer.md "Context") it rebuilds
// the question's offer set and each offer's chances: the offer generator's (its share of the weight left when it was drawn, logged by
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
// The chance of the offers drawn, from their shares c, in the order drawn (each one's weight over the weight still left
// when it was drawn: model.js genRec): each draw takes an offer by its weight among those left (model.js photoSet,
// wpick), so the offers come in that order with the chance c1 * c2 * c3 ..., and as a set (any order) with the sum over
// their orders of the same product taken in that order. The other orders' factors come from the offers' shares of the
// whole, q1 = c1, q2 = c2 (1 - c1), ..., and the weight no offer took, rest = (1 - c1) (1 - c2) ...: each is a product,
// so no remainder is taken by subtraction (Codex on #1830, comment 4831461931: near the pool's end, shares of the whole
// rounded one by one left a remainder their rounding swamped). Exact from the shares alone: no other observation's
// weight enters. The shares are logged to 4 significant digits (3 in the first rows), so the chance is as close. {order, set}.
function setChance(c) {
  const q = [];
  let rest = 1;
  for (const x of c) {
    q.push(x * rest);
    rest *= 1 - x;
  }
  // an order of the offers (their indices): each one's share of the whole over the shares of those not yet drawn, and rest
  const ord = L => {
    let p = 1;
    for (let i = 0; i < L.length; i++) {
      const left = rest + L.slice(i).reduce((t, j) => t + q[j], 0);
      if (!(left > 0)) return 0;
      p *= q[L[i]] / left;
    }
    return p;
  };
  const perms = L => (L.length < 2 ? [L] : L.flatMap((x, i) => perms([...L.slice(0, i), ...L.slice(i + 1)]).map(r => [x, ...r])));
  return {order: c.reduce((p, x) => p * x, 1), set: perms(c.map((x, i) => i)).reduce((t, L) => t + ord(L), 0)};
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
// The observation keys of unit n in a subject's committed data, every view: n as the log holds it, subject:rank:Key, which is
// how the rated world's units are spelt (tools/ratedworld.js reads the files as the app does, REE-256).
function unitKeys(subject, n) {
  const RW = require('../../ratedworld.js'),
    U = RW.treeUnits(subject);
  return Object.values(U.views(n))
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
