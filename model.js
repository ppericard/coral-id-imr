// IMR Reef ID: the learning model (docs/LEARNING.md explains every rule). Which unit comes next (weighted, the
// progressive opening OPEN), which photos (photoSet, PICKD, online calibration CAL), how hard they are (photoDiff, the
// sheet's PSTAT and genus offsets PGD), the ability per unit (core.js ELO, ability; Elo after Pelánek 2016, no decay
// between sessions; answers scored by core.js scoreAnswer), progress (core.js DOM, barOf, examOpen; PROG for a record
// not rebuilt yet), the mastery exam (EXAM) and the wrong choices (TRAP, distractors, pooledConf). A classic script
// loaded right after progress.js (index.html order); app.js waits for every script (window.BOOT) before its first page.
// The draw: every question draws from all the unit's game photos, weighted by how close each photo's difficulty
// (photoDiff) is to the player's target for this unit and format (the difficulty controller, below). Photos never seen
// get a bonus (bigger when the player is doing well; never for who took the photo, rule P1), photos already shown weigh
// less the better they are remembered (PMEM), the colony of the last 2 questions is held back, a colony shown or
// planned in the session's last RECENT questions waits while the unit has another (SEENQ), and at least VARIETY
// colonies stay in rotation. All photos of a question come from one observation.
// PICKD.P is core.js TARGET_P (0.8), the game's reference; PICKD.AIM is core.js AIM (aimP, below).
const PICKD = {P: TARGET_P, AIM, SIGMA: 0.7, VARIETY: 3, FLOOR: 0.05, SINGLE: DOM.SINGLE};
// Until a unit reaches Open Water (LV_AT[0]), its photos under ease RARE.E make at most RARE.SHARE of the photos drawn,
// whatever their number (rareCap): no wall, they still come, rarely. A unit with fewer than RARE.FEW observations at
// ease RARE.E or more, among those the draw can show at full weight, rotates its RARE.FEW easiest instead (rareHard).
// The factor applies to the choice of the observation (by the hard share of its weight) and of its photo. Photos with
// no judged ease (every coral photo) are never capped. docs/LEARNING.md "Rarely under ease 4 before Open Water".
const RARE = {E: 4, FEW: 12, SHARE: 0.1};
// One draw at every level (docs/reviews/2026-11-24-one-draw-at-every-level.md, REE-245): a switch, OFF, so today's draw is
// unchanged and nothing here runs until a later PR turns it on, after the declared level-2 simulation is read. Pierre,
// 2026-11-24 13:50: one continuous mechanism at every level, no phase. On, photoSet has no RARE (no cap, no Open Water
// switch, no keep, no rare clause of whole), no variety lift (the raise of the best PICKD.VARIETY observations) and no
// floor (drawFloor), and each observation's score is divided by the pool's density at its difficulty (densOf: w = T / rho
// x M), so the draw picks a difficulty first and then a photo. The arms of the simulation (tools/learnsim.js --draw):
//   floor - the floor stays (the variety lift still goes), for the exposure that rates photos;
//   memT  - the targeting reads a photo with the player's memory of it (its difficulty plus the memory's offset, as the player
//           expects it) and the memory factor goes (Pierre, 2026-11-24 14:47: test it as an arm); the never-seen bonus stays;
//   ref   - false: no calib.ref bonus for a reference-level photo never seen (the one ease threshold left in the draw);
//   none  - not the one draw: today's draw with RARE alone taken out and nothing in its place, the simulation's positive
//           control (a known harm for a beginner); never on in the app.
const ONE = {on: false, floor: false, memT: false, ref: true, none: false};
// The pool's density at each observation's difficulty (the one draw's rho): for each observation of L ({d, s, c}: its
// difficulty estimate, the targeting's width for it, how much it counts: its variants factor), the sum over every
// observation j of c_j exp(-((d - d_j) / s) ^ 2 / 2), itself included. Observations with the same (d, s) are summed once
// (the fish's judged-ease prior gives a handful of values), the rest in order of d, stopping where the Gaussian is nil.
// Returns a function of an observation of L.
function densOf(L) {
  const G = new Map();
  L.forEach(o => {
    const g = G.get(o.d + '|' + o.s);
    if (g) g.c += o.c;
    else G.set(o.d + '|' + o.s, {d: o.d, s: o.s, c: o.c});
  });
  const A = [...G.values()].sort((a, b) => a.d - b.d),
    r = new Map(),
    reach = 7; // exp(-24.5) of the peak
  A.forEach((g, i) => {
    let t = g.c;
    for (let j = i - 1; j >= 0 && g.d - A[j].d <= reach * g.s; j--) t += A[j].c * Math.exp(-0.5 * ((g.d - A[j].d) / g.s) ** 2);
    for (let j = i + 1; j < A.length && A[j].d - g.d <= reach * g.s; j++) t += A[j].c * Math.exp(-0.5 * ((A[j].d - g.d) / g.s) ** 2);
    r.set(g.d + '|' + g.s, t);
  });
  return o => r.get(o.d + '|' + o.s);
}
// How hard a photo of ease e counts under the cap, 0 to 1, from the eases of the observations the draw can show at full
// weight (each by its easiest such photo; eo, easiest first). Every observation at ease RARE.E or more rotates, and at
// least the RARE.FEW easiest: the observations at the last ease taken (b) share what is left of the RARE.FEW equally,
// each easy for that share and hard for the rest; under b, hard. So the rotation holds max(RARE.FEW, the observations
// at ease RARE.E or more) observations' worth of weight (the whole unit when smaller): an easy adult added takes one
// share from those at b, never all of them. A bar on the RARE.FEW-th easiest (3 then) that rotated every observation at
// its ease took a family from its 12 observations at ease 3 or more to its 3 easy adults when a third was judged
// (REE-197).
function rareHard(eo) {
  if (!eo.length) return () => 0;
  const b = eo[Math.min(RARE.FEW, eo.length) - 1];
  if (b >= RARE.E) return e => (e < RARE.E ? 1 : 0);
  const above = eo.filter(e => e > b).length,
    f = Math.min(1, (Math.min(RARE.FEW, eo.length) - above) / eo.filter(e => e === b).length);
  return e => (e < b ? 1 : e === b ? 1 - f : 0);
}
// The cap holds only on units of the subject's own rank (core.js unitRankOf: the fish families, the sea slugs' genera):
// a fish genus's player already knows its family, and capping it held back its hard photos' ratings.
const rareOn = n => (rankOf(n) || unitRankOf(SUBJ)) === unitRankOf(SUBJ);
// The factor the hard photos' weights take so they make at most `share` of the draw (1 when they already do, or when
// nothing else can be drawn). sc: each observation's weight; hardOf(k): the share of observation k's photo weight that
// is hard (0 to 1). Exact for a question showing one photo (the fish); for several views, the share of the photos drawn.
function rareCap(keys, sc, hardOf, share = RARE.SHARE) {
  let mh = 0,
    me = 0;
  keys.forEach(k => ((mh += sc[k] * hardOf(k)), (me += sc[k] * (1 - hardOf(k)))));
  return me > 0 && mh > (share / (1 - share)) * me ? ((share / (1 - share)) * me) / mh : 1;
}
// One difficulty controller (docs/LEARNING.md "One difficulty controller"; after Papousek, Pelanek & Stanislav 2014),
// two steps to one target:
// 1. The format of a question on unit n follows its ability (FORMAT, below): how many of the 3 wrong choices are
//    look-alike traps, then more and more single-view questions, so each view is learned on its own (rule L3). Typed
//    questions (TYPED, typedP) are a third lever with their own rule.
// 2. The photo makes up the rest: aimed aimOff(k) below the ability (PICKD.SINGLE lower for one view alone), so that with
//    the format's guess rate (1 in k plausible choices, plausibleK; none typed) the question is right with the chance
//    aimed for, whatever its format.
// The chance aimed for follows the global level (PICKD.AIM, core.js aimOf; docs/LEARNING.md "Beginners and experts"):
// 85% up to a level of 0.5, 75% from 1.5, linear between, flat outside. The miss weight (core.js pgMissW) and the
// sheet's replay take the same aim.
const aimP = () => aimOf((P[LEVEL] || {}).th || 0);
// df: the format's offset (core.js fmtOff, the subject's pfmt; docs/LEARNING.md "Per-format offsets"): a format the
// players find easier than its guess rate allows (df > 0) gets a photo that much harder; 0 without sheet offsets.
const aimOff = (k = 4, df = 0) => {
  const x = (aimP() - 1 / k) / (1 - 1 / k);
  return Math.log(x / (1 - x)) - df;
};
// The schedule of the format (step 1): points [ability, look-alike traps, share of single-view questions], linear
// between, flat outside. No trap on a unit's first question, one from 0.18 (the first right answer), all three from 0.54
// (about 5 right answers), rounded at random between (trapsFor); single views from none at 0.54 to 85% from 1.8.
const FORMAT = [
  [0, 0, 0],
  [0.54, 3, 0],
  [1.8, 3, 0.85]
];
const formatAt = th => {
  const F = FORMAT;
  if (th <= F[0][0]) return F[0].slice(1);
  for (let i = 1; i < F.length; i++)
    if (th <= F[i][0]) {
      const [x0, ...a] = F[i - 1],
        [x1, ...b] = F[i],
        f = (th - x0) / (x1 - x0);
      return a.map((y, k) => y + (b[k] - y) * f);
    }
  return F[F.length - 1].slice(1);
};
// The chance of a single-view question (colony, closer or corallites alone; FORMAT): beginners see every view of the
// colony. A single view counts as harder (SINGLE), so easier photos are picked for it; the others show after the answer.
const singleP = (n, shift = 0) => formatAt(ability(n) + shift)[1];
// Online calibration (docs/LEARNING.md "Photo exposure"): a photo with few answers from all the players (the sheet's
// count) is drawn more often, x (1 + CAL.B / (1 + answers / CAL.N)): x3 with none, x2 after 2, x1.5 after 6; it
// multiplies the targeting, never replaces it. CAL.RATE of the questions are calibration questions: the observation is
// chosen on the targeting and that bonus alone, among those the player has never seen, a single view showing alone;
// only on a unit the player holds (met, not shaky) and never in a comeback. CAL.U: the prior's variance for a photo
// nobody has answered (difficulty units), so the targeting is wider for it, narrowing as U / (1 + answers / CAL.N).
const CAL = {B: 2, N: 2, RATE: 0.3, U: 1};
const nAnswers = p => {
  const o = PSTAT[p.f];
  return o ? (o[3] ?? o[1]) : 0;
};
// a: nAnswers(p), passed in by a caller that reads it once for the photo's several factors (drawPhotosCalc), as calSd's.
const calBonus = (p, a = nAnswers(p)) => 1 + CAL.B / (1 + a / CAL.N);
// The prior's variance: the subject's (SUBJECTS calib u, core.js calibOf), else CAL.U (the corals). Fish photos carry a
// judged ease, so a narrower targeting lets it lead while answers are few (docs/LEARNING.md "The fish draw in big pools").
const calU = () => calibOf(SUBJ).u ?? CAL.U;
// u: calU(), passed in by a caller that reads it once for many photos (drawPhotosCalc); a: nAnswers(p), as calBonus's.
const calSd = (p, u = calU(), a = nAnswers(p)) => Math.sqrt(PICKD.SIGMA ** 2 + u / (1 + a / CAL.N));
// The calibration set (calibration-set.json, written by tools/calibset.js, read by app.js into CALSET: {subject id:
// {unit: [photo files]}}; docs/LEARNING.md "The calibration set"): a fixed set of game photos, each weighing CSET.B
// times as much while the sheet's plain count of its answers is under CSET.N, so each gathers the answers that measure
// its difficulty, for a placement test built on them later. photoSet applies it only on a unit the player holds and to
// a photo within one width of the question's target: it never pulls a photo that does not suit the player. A normal
// question in every way: the factor multiplies the photo's weight and nothing else (its targeting, memory, format and
// scoring are any photo's). A subject without a set, or a file that could not come, draws as before (factor 1).
const CSET = {B: 2, N: 20};
let CALSET = {},
  SETF = null;
// The current subject's members, one Set, made again when the subject or the file changes.
const setFiles = () => {
  if (!SETF || SETF.s !== SUBJ.id || SETF.c !== CALSET)
    SETF = {s: SUBJ.id, c: CALSET, f: new Set(Object.values((CALSET && CALSET[SUBJ.id]) || {}).flat())};
  return SETF.f;
};
// F: setFiles() and a: nAnswers(p), passed in by a caller that reads them once (drawPhotosCalc); each is read only where
// it was (the answers only for a member of the set).
const setBonus = (p, F = null, a) => ((F || setFiles()).has(p.f) && (a === undefined ? nAnswers(p) : a) < CSET.N ? CSET.B : 1);
// The draw's floor for a unit of nObs observations (photoSet): PICKD.FLOOR of the best one's weight each, shared over the
// subject's pool when the unit has more (SUBJECTS calib pool; unbounded for the corals), so in a big pool the floor's
// mass does not drown the prior's lean.
const drawFloor = nObs => PICKD.FLOOR * Math.min(1, calibOf(SUBJ).pool / Math.max(1, nObs));
// The memory of each colony (observation) of a question's draw: the record [shown, right] of its most remembered
// photo (core.js memBucket, then the most shown), whatever its view; none when no photo of it was ever shown.
const colonyMem = (obs, ps) =>
  Object.fromEntries(
    Object.entries(obs).map(([k, o]) => [
      k,
      Object.values(o)
        .flat()
        .map(p => ps[p.f])
        .filter(h => h && h[0])
        .reduce((a, h) => (!a || memBucket(h) > memBucket(a) || (memBucket(h) === memBucket(a) && h[0] > a[0]) ? h : a), undefined)
    ])
  );
// The session's window of photos (docs/LEARNING.md "No photo twice in a few questions"): the photo memory (s.ps) and the
// colonies held back (s.ro) are written at an answer, but the quiz plans up to AHEAD questions ahead (quiz.js planNext), so
// a question planned behind another on the unit would draw the same colony. The draw also reads the photos of the last
// RECENT questions shown (seenAdd: quiz.js question, live.js liveBuild) and of those planned (the NEXTQ queue), by file
// and by observation. In memory only, nothing synced; RECENT is the game's own "recent" (10), wider than AHEAD.
let SEENQ = [];
// The photos of question q (its arguments: [cur, unit, choices, prompt, set]): those shown, hinted or revealed, or a Find
// the X's four tiles.
const qPhotos = q => {
  const set = (q && q[4]) || {};
  return set.find ? set.find.map(x => x.p) : [...(set.shown || []), ...(set.hint ? [set.hint] : []), ...(set.reveal || [])];
};
// A question shown, once however often its page is drawn again.
const seenAdd = q => {
  const set = q && q[4];
  if (set && !(SEENQ.length && SEENQ[SEENQ.length - 1].s === set)) SEENQ = [...SEENQ, {s: set, L: qPhotos(q)}].slice(-RECENT);
};
// How many questions ago each photo file and observation of the window came (0: the latest, the last planned if any).
function seenAges() {
  const plan = [];
  if (typeof NEXTQ !== 'undefined') for (let x = NEXTQ; x; x = x.next) plan.push(qPhotos(x.args));
  const W = [...SEENQ.map(e => e.L), ...plan].slice(-RECENT),
    a = {};
  W.forEach((L, i) => L.filter(Boolean).forEach(p => [p.f, p.o].forEach(k => k && (a[k] = W.length - 1 - i))));
  return a;
}
// Of L (observations or photos; photosOf(x): its photos), those outside the window, else those shown longest ago in it.
function leastRecent(L, photosOf, ages = seenAges()) {
  const age = x => Math.min(...photosOf(x).flatMap(p => [p.f, p.o].map(k => (k && k in ages ? ages[k] : Infinity))));
  const ag = L.map(age),
    out = L.filter((x, i) => ag[i] === Infinity);
  if (out.length || !L.length) return out;
  const m = Math.max(...ag);
  return L.filter((x, i) => ag[i] === m);
}
// The draw's data of unit n (photoSet), what depends on the data alone: the photos each view it needs may show, and each
// photo's values. The Colony slot takes a colony photo whatever its growth form, "x" (too close to see it) included: the
// literature has shown growth form to be a poor guide to a genus (Pierre, 2026-12-01, REE-366). Bonus genera: Research Grade only (gamePhotoOk). A two-level genus's close-ups may still sit in "medium" (extra genera
// from tools/build_extra.py, e.g. Sandalolitha): they count as its close-up level, so its corallites milestone is
// reachable. Each photo's values (d, by the photo object): its difficulty (d: photoDiff), its targeting's width (sd:
// calSd), the calibration's factors (cb: calBonus; sb: setBonus), whether it is a reference-level photo (ref: refLevel),
// its variant kind (k: varKindOf on its home's juvenile classes) and its mimicry entry (m: mimIn, varOf). A view of the
// data version per unit (drawPhotos; computed where a part of this file runs alone): every draw on the unit weighed each
// photo again, several times a draw. The player's part (the target, the memory, the ramps) stays in photoSet.
// What reads the same for every photo of the unit is read once (calU, photoDiffOf, setFiles), and each photo's answers
// (nAnswers) once for its three factors: a fish family's first draw in a visit weighed its thousand photos or more.
// lo, one: the easiest questions the unit can give, its reach read from them (reachOf; easiestOf below).
const drawPhotosCalc = n => {
  const g = GX(n),
    two = g.levels === 2,
    need = two ? ['wide', 'macro'] : ['wide', 'medium', 'macro'],
    calu = calU(),
    dc = photoDiffOf(n),
    sf = setFiles(),
    home = GX(varHome(n)) || {},
    pics = {},
    held = {},
    bare = new Map(),
    d = new Map();
  for (const v of need) {
    pics[v] = [...gamePics(n, v), ...(two && v === 'macro' ? gamePics(n, 'medium') : [])].filter(p => gamePhotoOk(n, p));
    // This player's reserved photos of the view (core.js heldOf), as practice copies without their ho mark (one per
    // photo across the views), for the take-back (photoSet takeBack): never in pics, so nothing else reads them.
    held[v] = [...heldOf(g, v), ...(two && v === 'macro' ? heldOf(g, 'medium') : [])]
      .filter(p => gamePhotoOk(n, p))
      .map(p => bare.get(p) || bare.set(p, (({ho, ...q}) => q)(p)).get(p));
    for (const p of [...pics[v], ...held[v]]) {
      if (!d.has(p)) {
        const a = nAnswers(p);
        d.set(p, {
          d: photoDiff(n, p, dc),
          sd: calSd(p, calu, a),
          cb: calBonus(p, a),
          sb: setBonus(p, sf, a),
          ref: refLevel(p),
          k: varKindOf(p, home.juv),
          m: home.mim ? mimIn(home.mim, p) : null
        });
      }
    }
  }
  return {pics, held, d, ...easiestOf(pics, d, two), sq: shadowQs(pics, d, two)};
};
const drawPhotos = typeof dataViewBy === 'function' ? dataViewBy('drawPhotos', drawPhotosCalc) : drawPhotosCalc;
// The easiest questions among some photos of a unit, {lo, one}, each {d, sd} or null with no photo: the one rule for the
// unit's whole draw (drawPhotosCalc) and for the photos a drill may show (mimDrill), so a question and its reach read the
// same photos. pics: the photos by view, d: each photo's values (drawPhotosCalc d), two: the unit's levels, ok: the photos
// counted (all of them without it). Per observation as a question shows it and the scorer counts it (quiz.js solo), the
// lowest d. lo: the question showing the views together, on the views photoSet scores and shows it with (shownViews):
// both, the mean of each one's easiest photo (sd the mean of their widths); one of them, its easiest photo PICKD.SINGLE
// harder (shown alone: a colony with wide and corallites photos shows its wide one, the corallites as the hint); none (a
// corallites photo only), no such question. one: its easiest photo of any view alone, PICKD.SINGLE harder, the
// single-view question, which reachOf reads only where it can be drawn. lo also names the photos it is made of (ph, one per
// shown view), whose memory the shadow's prediction reads (shadowOffers).
const easiestOf = (pics, d, two, ok = null) => {
  // each observation's easiest photo per view, and the photo itself
  const best = new Map(),
    at = new Map();
  for (const v of Object.keys(pics))
    for (const p of pics[v]) {
      if (ok && !ok(p)) continue;
      const e = d.get(p),
        o = best.get(p.o || p.f) || {},
        a = at.get(p.o || p.f) || {};
      if (!o[v] || e.d < o[v].d) ((o[v] = e), (a[v] = p));
      best.set(p.o || p.f, o);
      at.set(p.o || p.f, a);
    }
  const shownV = shownViews(two);
  let lo = null,
    one = null;
  best.forEach((o, k) => {
    const L = shownV.filter(v => o[v]).map(v => o[v]),
      ph = shownV.filter(v => o[v]).map(v => at.get(k)[v]),
      e = Object.values(o).reduce((a, x) => (!a || x.d < a.d ? x : a), null),
      s = {d: e.d + PICKD.SINGLE, sd: e.sd},
      q =
        L.length > 1
          ? {d: L.reduce((t, x) => t + x.d, 0) / L.length, sd: L.reduce((t, x) => t + x.sd, 0) / L.length}
          : L.length
            ? {d: L[0].d + PICKD.SINGLE, sd: L[0].sd}
            : null;
    if (q) q.ph = ph;
    if (q && (!lo || q.d < lo.d)) lo = q;
    if (!one || s.d < one.d) one = s;
  });
  return {lo, one};
};
// The questions the shadow selectors offer beside the unit's easiest (lo, easiestOf), per unit and by the same rule of a
// question per observation, as it is shown and scored: each shown view at one of its photos, the mean of their difficulties
// (and widths), a single shown view PICKD.SINGLE harder, none where no shown view has a photo (docs/LEARNING.md "Selection in
// shadow"; shadowDraw). Each question is {d, sd, ph}: ph the photos whose memory the prediction reads (famOf). hi: the
// hardest, each view at its hardest photo, the highest over the observations (lo's rule the other way); oq: every
// observation at the mean of each view's photos, so a random observation is one index. null and [] with no question.
const shadowQs = (pics, d, two) => {
  const sv = shownViews(two),
    obs = new Map();
  for (const v of sv)
    for (const p of pics[v] || []) {
      const e = d.get(p),
        k = p.o || p.f,
        o = obs.get(k) || {},
        x = o[v] || (o[v] = {hi: p, s: 0, sd: 0, ps: []});
      if (e.d > d.get(x.hi).d) x.hi = p;
      x.s += e.d;
      x.sd += e.sd;
      x.ps.push(p);
      obs.set(k, o);
    }
  let hi = null;
  const oq = [],
    mean = L => L.reduce((t, x) => t + x, 0) / L.length;
  obs.forEach(o => {
    const L = sv.filter(v => o[v]).map(v => o[v]);
    if (!L.length) return;
    const one = L.length === 1 ? PICKD.SINGLE : 0,
      ps = L.map(x => x.hi),
      b = {d: mean(ps.map(p => d.get(p).d)) + one, sd: mean(ps.map(p => d.get(p).sd)), ph: ps};
    if (!hi || b.d > hi.d) hi = b;
    oq.push({d: mean(L.map(x => x.s / x.ps.length)) + one, sd: mean(L.map(x => x.sd / x.ps.length)), ph: L.flatMap(x => x.ps)});
  });
  return {hi, oq};
};
// The views a question showing a colony's views together scores it on and shows (photoSet), the corallites as the hint
// of a three-level unit; one place for photoSet and the easiest question (drawPhotosCalc lo).
const shownViews = two => (two ? ['wide', 'macro'] : ['wide', 'medium']);
// The take-back (docs/spec/reserve.md; docs/reviews/2026-12-04-reserve-from-the-exams.md section 4.3): the practice
// draw's photos of unit n by view (pics: drawPhotos pics), with this player's reserved photos (held: drawPhotos held,
// practice copies with no ho mark, so their answers are not logged |h) of each species that has no never-shown
// observation left that this draw can show (ok: its skip, its keep and the variants it still holds back), every view it
// needs together: a question draws one observation across its views, so a reserved colony comes back whole, and only
// when no other new one of its species can be shown instead. So the reserve never makes practice repeat a photo: it only
// orders a species' new photos, the reserved ones last. Species: the photo's sp, else the unit (a coral genus). Never
// shown as the exam reads it (examSet): on no unit (shownAll) and by observation, whatever photo or view of it was shown
// (rule L3). pics itself when nothing comes back. One pass over the photos, plain loops: it runs on every draw of a unit
// with a reserve.
function takeBack(n, need, pics, held, ok) {
  if (!held) return pics;
  const left = new Set();
  for (const v of need) for (const p of held[v] || []) left.add(String(p.sp || n));
  if (!left.size) return pics;
  const seen = shownAll(),
    met = new Set();
  for (const v of need) {
    for (const p of pics[v]) if (seen.has(p.f)) met.add(p.o || p.f);
    for (const p of held[v]) if (seen.has(p.f)) met.add(p.o || p.f);
  }
  // A species with a new observation the draw can show keeps its reserve out.
  for (const v of need) {
    if (!left.size) break;
    for (const p of pics[v]) {
      const s = String(p.sp || n);
      if (left.has(s) && !met.has(p.o || p.f) && ok(p)) left.delete(s);
    }
  }
  if (!left.size) return pics;
  const out = {};
  for (const v of need) {
    const back = held[v].filter(p => left.has(String(p.sp || n)));
    out[v] = back.length ? pics[v].concat(back) : pics[v];
  }
  return out;
}
// skip: a photo file left out when the colony has others to show (the photo of the genus card just shown).
// shift: added to the ability for this question (a comeback question after a break: ln R, comebackShift, below).
// k: the question's plausible choices (plausibleK; 2 for an Again or a duel, Infinity typed), so the photo is aimed for
// PICKD.P in that format (aimOff); f: its format (core.js fmtOf: 'k4', 'again', 'duel', 'typed'…), whose offset the aim
// takes (fmtOff, the subject's pfmt). keep: the photos it may show, when not all of them (Find the X: the tiles).
// alt: how many other observations to offer beside the one drawn (the bracket's offers: quiz.js planPhoto), as alts.
function photoSet(n, skip, shift = 0, k = 4, f = '', keep = null, alt = 0) {
  const g = GX(n),
    two = g.levels === 2,
    need = two ? ['wide', 'macro'] : ['wide', 'medium', 'macro'];
  const shownV = shownViews(two);
  // The unit's photos by view and each photo's data values (drawPhotos), read once for the whole draw; this player's
  // reserved photos join them where a species has no other new photo this draw can show (takeBack, after the variants).
  const dp = drawPhotos(n),
    D = dp.d;
  let base = dp.pics;
  // all: every photo the unit may show, before keep (the variants' count of observations at full weight, below).
  const pics = (v, all = false) => base[v].filter(p => p.f !== skip && (all || !keep || keep(p)));
  // Only on a genus the player already holds (met, not shaky): a genus still being learned keeps whole colonies.
  // No calibration question in a comeback (shift): one unusual photo alone is not a restart.
  // The calibration set's factor (setBonus, in w below) holds to the same condition, and to a photo within one width of
  // the target, so it never pulls a photo onto a genus still being learned or away from the player's level
  // (docs/LEARNING.md "The calibration set").
  const held = level(n)[0] !== 'new' && !shaky(n),
    calQ = !shift && held && Math.random() < CAL.RATE,
    single = calQ || Math.random() < singleP(n, shift),
    s = P[n] || {},
    ro = s.ro || [],
    // The subject's calibration, read once for the whole draw (calibOf builds a new object; w reads it per photo).
    cal = calibOf(SUBJ),
    // The start's lean (SUBJECTS calib early): the target sits `early` logits lower on a unit with few answers, so the
    // easy photos come first, fading as PDIFF.W / (PDIFF.W + answers on it); 0 for the corals.
    lean = cal.early * (PDIFF.W / (PDIFF.W + (s.ok || 0) + (s.ko || 0))),
    tgt = ability(n) + shift - aimOff(k, fmtOff(pfmt(), f)) - (single ? PICKD.SINGLE : 0) - lean,
    pm = pmem();
  // Photo variants on the unit's own mastery (docs/LEARNING.md "Juveniles and colour phases on their unit's mastery"):
  // each juvenile, sex or colour phase photo weighs its kind's ramp on this unit's bar (varOf: core.js varKindOf, VAR_AT,
  // varRamp), every other photo 1. Weights only: the prior and the scoring are untouched. Nothing is held back on a unit
  // with fewer than PICKD.VARIETY observations at full weight among all its photos (keep aside).
  let V = varOf(
    n,
    need.flatMap(v => pics(v, true)),
    D
  );
  // The take-back: a new photo counts only if this draw can show it (its skip, its keep, a variant released); the
  // variants are weighed again over the photos with those taken back.
  const tb = takeBack(n, need, base, dp.held, p => p.f !== skip && (!keep || keep(p)) && (!V.on || V.f(p) > 0));
  if (tb !== base) {
    base = tb;
    V = varOf(
      n,
      need.flatMap(v => pics(v, true)),
      D
    );
  }
  // The one draw's memory arm (ONE.memT): the targeting reads a photo seen with its memory, its difficulty plus the bucket's
  // offset (negative: easier), in place of the memory factor.
  const memT = ONE.on && ONE.memT;
  const h = [...recent(n).slice(-5)],
    hot = h.length ? h.filter(x => x === '1').length / h.length : 0.5;
  // Before Open Water, the hard photos' factor (RARE, rareCap below; 1 otherwise) and how hard each photo counts (0 to 1).
  let hardF = 1,
    hard = () => 0;
  // off: extra difficulty when the colony only has one view, so the question will show it alone (SINGLE).
  const w = (p, off = 0) => {
    const e = D.get(p),
      k = mem[p.o || p.f],
      x = (e.d + off + (memT && k ? pm[memBucket(k)] : 0) - tgt) / e.sd;
    let r = Math.exp((-x * x) / 2) * e.cb * (held && Math.abs(x) <= 1 ? e.sb : 1);
    // Photo memory (docs/LEARNING.md "Photo memory"): a photo already shown weighs e^offset of its memory bucket (core.js
    // MEM, the subject's pmem), dividing out the odds memory adds to a right answer on it: soft, the least remembered
    // come first. Capped at 1, e^min(0, offset): a bucket fitted harder than new (the corals' "shown, never right") never
    // weighs a photo above what it would weigh with no memory, so a missed photo is not pushed back
    // (docs/decisions/2026-12-05-missed-photo-weight-cap.md); the expectation keeps the offset itself. A reference-level photo never seen (core.js refLevel: judged ease 4 or 5 with the reference look,
    // whatever its source) weighs the subject's calibration ref times more (SUBJECTS calib: 3 for fish, 1 for the
    // corals), whoever took it: no photo weighs more for its source (rule P1).
    if (!k) r *= (1 + 1.5 * hot) * (e.ref && ONE.ref ? cal.ref : 1);
    else if (!memT) r *= Math.exp(Math.min(0, pm[memBucket(k)]));
    if (V.on) r *= V.f(p);
    return hardF < 1 ? r * (1 - hard(p) * (1 - hardF)) : r;
  };
  const obs = {};
  need.forEach(v =>
    pics(v).forEach(p => {
      const k = p.o || p.f;
      (obs[k] = obs[k] || {})[v] = (obs[k][v] || []).concat([p]);
    })
  );
  const keys = Object.keys(obs);
  if (!keys.length && skip) return photoSet(n); // the card's photo was its only one
  // The variety and the floor below lift an observation only by its best photo's variant factor (V above), so neither
  // brings a held-back photo back.
  const vObs = V.on ? Object.fromEntries(keys.map(k => [k, Math.min(1, Math.max(...Object.values(obs[k]).flat().map(V.f)))])) : null;
  const phMul = k => (V.on ? vObs[k] : 1);
  // A colony counts as seen whatever view of it was shown: every photo of an observation takes the memory of its most
  // remembered photo (colonyMem), so an unseen close-up of a known colony loses the never-seen bonus. The expectation and
  // the progress still read each photo's own record (famOf, pgMemW).
  const mem = colonyMem(obs, s.ps || {});
  // Each observation's photos, every view, listed once (ph below reads them several times).
  const phs = Object.fromEntries(keys.map(k => [k, Object.values(obs[k]).flat()]));
  // All the photos of a question come from ONE observation: views of different colonies shown together would read as
  // one coral. Colonies with more views are favoured by cov, the share of the views they have (fish: one view, no
  // effect). A colony with a single view gives a single-view question, never topped up from another.
  const score = k => {
    const o = obs[k],
      vs = (single ? need : shownV).filter(v => o[v]);
    if (!vs.length) return 0;
    const nv = need.filter(v => o[v]).length,
      off = !single && nv === 1 ? PICKD.SINGLE : 0,
      cov = nv / need.length;
    const m = vs.reduce((t, v) => t + Math.max(...o[v].map(p => w(p, off))), 0) / vs.length;
    return m * (calQ ? 1 : cov) * (ro.includes(k) ? 0.15 : 1);
  };
  const sc = Object.fromEntries(keys.map(k => [k, score(k)]));
  // The one draw (ONE.on): each observation's weight divided by the density of the pool at its difficulty (densOf), so the
  // draw chooses how hard first, by the targeting, then which observation at that difficulty. d: the mean difficulty of its
  // photos (with the memory's offset in the memT arm), s: the width of its first photo, c: its variants factor.
  if (ONE.on) {
    const L = keys
        .filter(k => sc[k] > 0)
        .map(k => {
          const ps = phs[k];
          return {
            k,
            d: ps.reduce((t, p) => t + D.get(p).d, 0) / ps.length + (memT && mem[k] ? pm[memBucket(mem[k])] : 0),
            s: D.get(ps[0]).sd,
            c: phMul(k)
          };
        }),
      rho = densOf(L);
    L.forEach(o => (sc[o.k] /= rho(o)));
  }
  // Rarely under ease 4 before Open Water (RARE): each observation's hard part, the share of its photos' weight under
  // the bar, each photo by how hard it counts (rareHard; its photo is drawn on those weights); the cap itself comes last,
  // below. The RARE.FEW easiest are observations the draw can show at full weight, each by its easiest such photo: a
  // variant the unit still holds back (V) and a second photo of one observation are no easy observation of their own.
  // Counted by photo, a family with two easy adults, an easy juvenile held back and the rest at ease 3 kept its bar at
  // 4, so 90% of its questions went to those two photos (REE-189, a remora photo seen 3 times in 14 minutes).
  const ph = k => phs[k],
    ease = L =>
      L.map(p => p.e || 0)
        .filter(Boolean)
        .sort((a, b) => b - a),
    es = ease(keys.flatMap(ph)),
    rare = !ONE.on && !ONE.none && es.length > 0 && rareOn(n) && genScore(n) + 1e-9 < LV_AT[0],
    hs = {};
  if (rare) {
    const eo = ease(keys.filter(k => sc[k] > 0 && phMul(k) >= 1).map(k => ({e: Math.max(0, ...ease(ph(k).filter(p => V.f(p) >= 1)))}))),
      hardOf = rareHard(eo.length ? eo : es),
      sum = (L, f = () => 1) => L.reduce((t, p) => t + w(p) * f(p), 0);
    hard = p => (p.e > 0 ? hardOf(p.e) : 0);
    keys.forEach(k => {
      const t = sum(ph(k));
      hs[k] = t ? sum(ph(k), hard) / t : 0;
    });
  }
  // A calibration question draws among the colonies this player has never seen, while the unit has one the draw can
  // show, still on the targeting and the calibration bonus. Before Open Water with every easy colony seen, the seen easy
  // ones stay (only the seen hard ones go), so the exploration never passes the cap.
  if (calQ && keys.some(k => sc[k] > 0 && !mem[k])) {
    const keep = rare && !keys.some(k => sc[k] > 0 && !mem[k] && hs[k] < 1);
    keys.forEach(k => mem[k] && !(keep && hs[k] < 1) && (sc[k] = 0));
  }
  // A colony in the session's window (SEENQ) waits while another can be drawn, before the variety, the floor and the cap,
  // which then work on the others. It never leaves only colonies the draw holds back (before Open Water the hard ones,
  // RARE; the variants not released yet, V): with every colony at full weight in the window, the one of them shown
  // longest ago stays, as the exploration keeps the seen easy ones above.
  const live = keys.filter(k => sc[k] > 0),
    fresh = new Set(leastRecent(live, k => phs[k])),
    whole = k => !(rare && hs[k] >= 1) && phMul(k) >= 1;
  if (live.some(whole) && ![...fresh].some(whole)) leastRecent(live.filter(whole), k => phs[k]).forEach(k => fresh.add(k));
  live.forEach(k => fresh.has(k) || (sc[k] = 0));
  const top = Math.max(0, ...Object.values(sc));
  if (!ONE.on)
    keys
      .filter(k => sc[k] > 0)
      .sort((a, b) => sc[b] - sc[a])
      .slice(0, PICKD.VARIETY)
      .forEach(k => {
        if (!ro.includes(k)) sc[k] = Math.max(sc[k], 0.5 * top * phMul(k));
      });
  const floor = drawFloor(keys.length);
  if (!ONE.on || ONE.floor)
    keys.forEach(k => {
      if (sc[k] > 0) sc[k] = Math.max(sc[k], floor * top * phMul(k));
    });
  // Rarely under ease 4 before Open Water (RARE): last, so neither the variety nor the floor lifts the hard ones back.
  if (rare) {
    hardF = rareCap(keys, sc, k => hs[k]);
    if (hardF < 1) keys.forEach(k => (sc[k] *= 1 - hs[k] + hardF * hs[k]));
  }
  const k0 = top ? wpick(keys, k => sc[k]) : keys.length ? pick(keys) : null;
  const lab = v => (two && v === 'macro' ? 'close' : v);
  // The question observation o gives: its photos as shown.
  const shownOf = o => {
    const one = v => {
      const L = o[v] || [];
      return L.length ? {...wpick(L, w), view: v} : null;
    };
    const has = need.filter(v => (o[v] || []).length);
    if (single || has.length === 1) {
      // A calibration question shows the view whose photo the players have answered least.
      const v = !has.length ? null : calQ ? wpick(has, x => Math.max(...o[x].map(p => w(p) * D.get(p).cb ** 2))) : pick(has);
      if (v) {
        const p = one(v);
        return {shown: [{...p, view: lab(v)}], hint: null, reveal: has.filter(x => x !== v).map(x => ({...pick(o[x]), view: lab(x)}))};
      }
      return {shown: [], hint: null};
    }
    // Two-level genera (e.g. Plerogyra, mushroom corals) show colony + close-up, with no hint.
    if (two) {
      const m = one('macro');
      return {shown: [one('wide'), m && {...m, view: 'close'}].filter(Boolean), hint: null};
    }
    // A colony with only closer + corallites shows the closer view, the corallites as the hint.
    return {shown: [one('wide'), one('medium')].filter(Boolean), hint: one('macro')};
  };
  const first = shownOf(k0 === null ? {} : obs[k0]);
  if (!alt || !top) return first;
  // The other offers of this question (alt of them at most): other observations by the same weights, each drawn once, after
  // the first so the first is the one draw's own on a seed. alts lists them all, the first included; gen, the generator's
  // record of them (genRec), what a reading of the answers weighs them by.
  const alts = [first],
    took = new Set([k0]);
  for (let i = 0; i < alt && keys.some(k => sc[k] > 0 && !took.has(k)); i++) {
    const k = wpick(keys, x => (took.has(x) ? 0 : sc[x]));
    took.add(k);
    alts.push(shownOf(obs[k]));
  }
  return {...first, alts, gen: genRec(keys, sc, [...took], mem, calQ)};
}
// The offer generator's version (the record's gv): raised by one whenever the way photoSet samples a question's offers
// changes (the weights sc, the draws without replacement), or what the record says of it, so a reading never mixes two
// generators' chances.
const GEN_V = 1;
// An observation's tag in the record (ob): 5 characters of a hash of its key (p.o, else p.f), which a reader matches against
// the unit's observations (tools/studies/ree395/selrecord.js) instead of the key itself (an iNaturalist URL).
const obsTag = k => hash53(String(k)).slice(-5).padStart(5, '0');
// The generator's record of a question's offers (photoSet; logged as the record's g, core.js genPack): gv its version, ob the
// offers' observations (obsTag), in the order drawn, the first the one draw's own; si each one's share of the weight still
// left when it was drawn (its weight sc, given the question's single-view and calibration coins, over the weights of the
// observations not yet drawn), its chance to be drawn then: each draw takes an offer by its weight among those left, so
// the chance of the offers in their order is the product of these factors, and in any order follows from them
// (tools/studies/ree395/selrecord.js setChance), offline. Each factor is rounded on its own (4 significant digits), so
// none divides by a remainder the rounding of the others swamps near the pool's end (Codex on #1830, comment
// 4831461931: shares of the whole .75, .24, .0092 read the third offer's chance 0.92 for 1); mb each one's photo memory
// for this player, its colony's bucket (core.js memBucket: 0 never shown, 1 shown and never right, 2 right once, 3 right
// twice or more), one digit an offer; cq 1 on a calibration question (rule L3's exploring share, CAL.RATE). One pass over the weights: it runs on every
// question the bracket builds, the Wrasses' 3,800 photos included (Codex on #1830: the inclusion chances, every ordered
// pair of observations, cost about 200 ms there).
function genRec(keys, sc, took, mem, calQ) {
  let W = 0;
  for (const k of keys) if (sc[k] > 0) W += sc[k];
  // the weight left before each draw: W less the offers drawn before it (at least the offer's own, against round-off)
  const wk = k => Math.max(0, sc[k] || 0),
    si = [];
  for (const k of took) {
    si.push(Number((wk(k) / Math.max(W, wk(k))).toPrecision(4)));
    W -= wk(k);
  }
  return {
    gv: GEN_V,
    ob: took.map(obsTag),
    si: si[0] > 0 ? si : undefined,
    mb: took.map(k => memBucket(mem[k])).join(''),
    cq: calQ ? 1 : undefined
  };
}
// Whether photoSet(n) shows a photo, told without drawing one (app.js pool asks it of every unit several times a
// question, and a draw costs a millisecond or more on a big fish family): photoSet shows one exactly when some photo of
// n passes its filters (gamePhotoOk, a name) in a view it needs. The filters are copied from photoSet;
// tests/photoany.test.js compares the two.
function photoAny(n) {
  const g = GX(n),
    two = g.levels === 2,
    need = two ? ['wide', 'macro'] : ['wide', 'medium', 'macro'];
  return need.some(v =>
    [...gamePics(n, v), ...(two && v === 'macro' ? gamePics(n, 'medium') : [])].some(p => gamePhotoOk(n, p) && p.f !== undefined)
  );
}
// photoAny kept per unit and per data version (it reads the data alone: the unit's photos, gamePhotoOk), for the units
// in play (app.js poolCalc), which asked it of every unit at every answer. Where a part of this file runs alone,
// photoAny itself. photoAnyFn(): for a loop with nothing written during it (the version read once, then each unit a
// lookup: app.js keyView's fn).
const photoAnyBy = typeof dataViewBy === 'function' ? dataViewBy('photoAny', photoAny) : photoAny;
const photoAnyFn = () => (photoAnyBy.fn ? photoAnyBy.fn() : photoAnyBy);
// The photo variants of unit n (core.js varKindOf, VAR_AT): a unit's home, the record at its subject's unit rank
// it hangs from (itself for a family; a fish genus's or species' family, a fish species by its scientific name through its
// genus), holds its juvenile classes (juv) and its thresholds' overrides (varAt); a unit's own varAt wins over its home's
// for a kind, the default table VAR_AT last.
const varHome = n => {
  const rk = x => (typeof rankOf === 'function' ? rankOf(x) : '');
  let x = n;
  for (let i = 0; i < 4 && rk(x) !== ''; i++) {
    const g = GX(x) || {},
      up = g.parent || g.family;
    if (!up) break;
    x = up;
    if (!GX(x)) break;
  }
  return x;
};
const varAtOf = (n, v) => ((GX(n) || {}).varAt || {})[v] || ((GX(varHome(n)) || {}).varAt || {})[v] || VAR_AT[v] || [0, 0];
const varKind = (n, p) => varKindOf(p, (GX(varHome(n)) || {}).juv);
// The mimicry class (docs/LEARNING.md "The mimicry class"): a photo of a species a source says resembles another (its
// home's mim, app.js mimLay: its juvenile photos, or every photo) comes into its unit's draw on its unit's bar from Open
// Water once a unit of the species it resembles is met (MIM_AT.met), and at Advanced while none is (MIM_AT.alone), so it
// never waits on a unit the player may not open. The draw only: its kind and its group for "Learned" stay its phase's
// (core.js varKindOf, varUnit), as the sheet's replay reads them. A pair inside the unit asked (two blennies of one
// family, asked as the family) holds nothing back: the photo asks the same name as its model. The model's units met are
// counted without the unit asked and its home, so a genus waits on the model's genus, not on the family they share.
const MIM_AT = {met: [0.5, 0.8], alone: [0.8, 0.8]};
// mimIn: the entry of photo p among a unit's entries L, null for none.
const mimIn = (L, p) => (L && p && L.find(m => m.sp === p.sp && (m.st !== 'juvenile' || phaseOf(p) === 'juvenile'))) || null;
const mimOf = (n, p) => mimIn((GX(varHome(n)) || {}).mim, p);
const mimAt = (m, n) => (m.m.some(id => id !== n && id !== varHome(n) && GX(id) && introduced(id)) ? MIM_AT.met : MIM_AT.alone);
// The variant factors of unit n over its photos L (photoSet's, examSet's): kind(p), its kind; f(p), its weight now, its
// kind's ramp on the unit's bar (genScore), a photo of the mimicry class its own ramp (mimOf, mimAt), 1 for a photo with
// no variant; on, whether anything is held back: false when nothing is, or when fewer than PICKD.VARIETY observations of L
// are at full weight (the fallback: nothing held back, f then 1 everywhere). D: the draw's data of n (drawPhotos d),
// whose kind and mimicry entry a photo of it takes from there; any other photo computes them.
function varOf(n, L, D = null) {
  const juv = (GX(varHome(n)) || {}).juv,
    F = {},
    ML = (GX(varHome(n)) || {}).mim,
    MF = new Map(),
    kind = p => varKindOf(p, juv),
    f0 = p => {
      const e = D && D.get(p),
        m = e ? e.m : ML ? mimIn(ML, p) : null;
      if (m && !m.m.includes(n)) {
        if (!MF.has(m)) MF.set(m, varRamp(genScore(n), mimAt(m, n)));
        return MF.get(m);
      }
      const v = e ? e.k : kind(p);
      if (!v) return 1;
      if (!(v in F)) F[v] = varRamp(genScore(n), varAtOf(n, v));
      return F[v];
    };
  // Each photo's factor computed once: some held back, and enough observations at full weight.
  const fs = L.map(f0),
    on = fs.some(x => x < 1) && new Set(L.filter((p, i) => fs[i] >= 1).map(p => p.o || p.f)).size >= PICKD.VARIETY;
  return {on, kind, f: on ? f0 : () => 1};
}
// The mimicry class drilled (docs/LEARNING.md "The mimicry class"). mimUnit: on a question about unit t, the unit at t's
// rank of the species a photo p of the class resembles (its entry's m), the trap that photo sets; null for a photo of no
// class, or when the pair sits inside t (two blennies asked as their family).
const mimUnit = (t, p) => {
  const m = p ? mimOf(t, p) : null,
    u = m ? m.m.find(x => GX(x) && rankKind(x) === rankKind(t)) : null;
  return u && u !== t ? u : null;
};
// mimMix: the entry of the mimicry pair a wrong answer c mixed up on photo p of unit t (the answer's feedback shows its
// marks, quiz.js fbLine): p of either species of the pair at the stage that resembles, c the other species' unit at t's
// rank; null otherwise (a right answer, none, an ordinary miss, a pair inside one unit). Both ways: a photo of the class
// taken for the species it resembles (mimUnit), or a photo of the species resembled (the other side of its duel and
// Again) taken for the class's unit, a pair that names that species' juveniles first when the photo is one (the cleaner
// wrasse's young, resembled by one blenny's young, all of it by another's). The feedback only: the draw and the scoring
// read mimUnit.
const mimMix = (t, p, c) => {
  if (!p || !c || c === t || !GX(c) || rankKind(c) !== rankKind(t)) return null;
  if (mimUnit(t, p) === c) return mimOf(t, p);
  const juv = m => (m.pair.st || {}).b === 'juvenile',
    L = ((GX(varHome(c)) || {}).mim || []).filter(
      m => m.u.includes(c) && m.m.includes(t) && p.sp === m.pair.b && (!juv(m) || phaseOf(p) === 'juvenile')
    );
  return L.find(juv) || L[0] || null;
};
// The photos among L (the draw's photos of unit n; D: their values, drawPhotos d) that weigh something now (varOf: the
// variants' and the class's ramps, f > 0): the photos photoSet can show, which draws a photo of weight 0 only when every
// one weighs 0 (never: some photo weighs 1 whenever the ramps hold one back).
const weighedOf = (n, L, D = null) => {
  const V = varOf(n, L, D);
  return L.filter(p => V.f(p) > 0);
};
// Whether unit n's draw gives some photo keep accepts a weight now (weighedOf), so a drill kept to such photos never shows
// one its unit still holds back.
const drawHas = (n, keep) =>
  weighedOf(
    n,
    ['wide', 'medium', 'macro'].flatMap(v => gamePics(n, v)).filter(p => gamePhotoOk(n, p))
  ).some(keep);
// The photos a pair's drill shows on its unit n (photoSet keep): on the resembling side's units (app.js mimLay u) the
// photos of the class, on the side resembled (m) its species at the stage that is resembled; never, as on the card, a
// photo taken outside the region of a species whose look varies by region (ra, rb: loc world); null for another unit.
const mimSide = (m, n) =>
  m.u.includes(n)
    ? p => mimIn([m], p) === m && !(m.ra && p.loc === 'world')
    : m.m.includes(n)
      ? p => p.sp === m.pair.b && ((m.pair.st || {}).b !== 'juvenile' || phaseOf(p) === 'juvenile') && !(m.rb && p.loc === 'world')
      : null;
// The drill of pair id on unit n of the two units asked (an Again or a duel), one object for the photos the question may
// show and its easiest question: {keep, view}. keep: the photos mimSide allows (photoSet's keep) when that side's draw
// holds such a photo now, null otherwise (any photo of n, as for every pair). view: the unit's easiest questions ({lo,
// one}, which reachOf reads) over exactly the photos photoSet can show under the keep, those it allows that weigh
// something (weighedOf), by the rule of the unit's whole draw (easiestOf); with no keep, the unit's own drawPhotos.
const mimDrill = (id, pair, n) => {
  const m = id ? pair.flatMap(x => (GX(varHome(x)) || {}).mim || []).find(e => e.pair.id === id) : null,
    keep = m ? mimSide(m, n) : null;
  if (!keep) return {keep: null, view: drawPhotos(n)};
  const dp = drawPhotos(n),
    ok = new Set(weighedOf(n, Object.values(dp.pics).flat(), dp.d).filter(keep));
  return ok.size ? {keep, view: easiestOf(dp.pics, dp.d, GX(n).levels === 2, p => ok.has(p))} : {keep: null, view: dp};
};
const mimKeep = (id, pair, n) => (id ? mimDrill(id, pair, n).keep : null);
// The drills of pair id on each of the units L (mimDrill), by unit: reachPick reads their views, photoSet their keeps.
const mimDrills = (id, pair, L) => Object.fromEntries(L.map(n => [n, mimDrill(id, pair, n)]));
// The class's duels among the units of list, at the subject's own rank as every duel: [a, b] for each entry of a family a
// whose species resembled is of another family b of list, its pair's id in mim, once ok(m) holds and both sides' draws
// hold their photos now (drawHas), so its two sides take turns as in any duel.
function mimPairs(list, ok = () => true) {
  const out = [];
  for (const a of list.filter(x => !rankOf(x)))
    for (const m of (GX(a) || {}).mim || []) {
      const b = m.fb;
      if (b !== a && list.includes(b) && ok(m) && drawHas(a, mimSide(m, a)) && drawHas(b, mimSide(m, b)))
        out.push(Object.assign([a, b], {mim: m.pair.id}));
    }
  return out;
}
// The mastery exam's photos of unit n by view (examSet): its game photos alone, never a photo of several, this player's
// reserved photos of the view (core.js reserveSplit, heldOf: g.held) among them: the exam draws from those first, and
// the variant groups (varUnitOf) read the unit's photos whole, as the sheet's replay does (core.js treeVarTable, made
// without any reserve).
function examPics(n) {
  const g = GX(n),
    two = g.levels === 2,
    need = two ? ['wide', 'macro'] : ['wide', 'medium', 'macro'],
    gameOk = p => gamePhotoOk(n, p) && !p.multi,
    of = v => [...gamePics(n, v), ...heldOf(g, v)];
  const pics = v => [...of(v), ...(two && v === 'macro' ? of('medium') : [])].filter(gameOk);
  return {two, need, pics};
}
// "Learned" asks each variant group (docs/LEARNING.md "Juveniles and colour phases on their unit's mastery"): the groups
// of unit n (core.js VAR_GROUPS: juveniles, sexes and colour phases) with a photo released by its mastery (varOf) and
// none answered right yet (s.ps). While one is left, the exam's next question draws its photo (examSet) and the exam is
// not passed (examPassed); [] for a unit with no variant (the corals). Through core.js varUnit and varLeftOf, as the
// sheet's replay (rules D8, D9: core.js treeVarTable, replayedOf), so the app and the sheet decide alike.
function varUnitOf(n) {
  if (!GX(n)) return null;
  const {need, pics} = examPics(n);
  return varUnit(need.flatMap(pics), (GX(varHome(n)) || {}).juv, v => varAtOf(n, v));
}
// A group the answer log left (s.vl: core.js replayProgress vars, kept by replayedOf) stays left, though s.ps, merged
// with this device's saved copy, holds a right answer the log lacks (rule D9), until a right answer
// on it here (varRight): the same groups as the sheet's replay.
function varLeft(n) {
  if (!GX(n)) return [];
  const U = varUnitOf(n),
    x = genScore(n),
    s = P[n] || {},
    left = varLeftOf(U, x, s.ps),
    log = Array.isArray(s.vl) ? s.vl : [];
  return log.length ? varLeftOf(U, x, {}).filter(g => left.includes(g) || log.includes(g)) : left;
}
// A right answer on unit n's photos L (quiz.js answer) clears their variant groups from those the log left (s.vl).
function varRight(n, L) {
  const s = P[n];
  if (!s || !Array.isArray(s.vl)) return;
  const got = new Set((L || []).map(p => varGroup(varKind(n, p))));
  s.vl = s.vl.filter(g => !got.has(g));
  if (!s.vl.length) delete s.vl;
  if (typeof stateBump === 'function') stateBump('rec'); // the records: an input of the views (app.js)
}
// The exam passed (quiz.js answer, the rated world): EXAM.n right, TYPED.exam of them typed, and no variant group left.
const examPassed = (n, ex) => ex.k >= EXAM.n && (ex.t || 0) >= TYPED.exam && !varLeft(n).length;
// This player's reserve (core.js reserveOf, reserveSplit; docs/LEARNING.md "The reserve in the game"): a unit's held
// lists (g.held, by view), never in its views, so no card, sheet or list shows them. The mastery exam asks them first
// (examSet), unannounced and counted like any answer, logged |h (quiz.js answer); practice takes a species' back once it
// has no other new photo of it (takeBack: copies with no ho mark, never logged |h). shownAll: the photos this player
// was ever shown, on any unit of the subject (each unit's s.ps: {file: [shown, right]}).
const shownAll = () =>
  new Set(
    Object.values(P).flatMap(s => (s && s.ps && typeof s.ps === 'object' ? Object.keys(s.ps).filter(f => (s.ps[f] || [0])[0] > 0) : []))
  );
// The next exam question of genus n: one photo alone, in a view the exam has not shown yet when it can, the hardest of
// the first pool that has one: this player's reserved observations never shown to them, then any observation never shown
// to them, else the least seen of those never answered right, else the least seen; while a variant group of the unit is
// left (varLeft), among that group's released photos (the first group left). Null when the genus has no game photo.
function examSet(n) {
  const s = P[n] || {},
    ps = s.ps || {},
    done = (s.ex || {}).v || [],
    {two, need, pics: all} = examPics(n);
  const lab = v => (two && v === 'macro' ? 'close' : v);
  const left = varLeft(n),
    V = left.length ? varOf(n, need.flatMap(all)) : null,
    inG = p => varGroup(V.kind(p)) === left[0] && V.f(p) > 0,
    pics = V && need.some(v => all(v).some(inG)) ? v => all(v).filter(inG) : all;
  const vs = need.filter(v => pics(v).length),
    todo = vs.filter(v => !done.includes(lab(v)));
  if (!vs.length) return null;
  const v = pick(todo.length ? todo : vs),
    // Never a photo, or a sibling of one, in the session's window (SEENQ) while another is left: a question planned
    // before this one is not in the photo memory yet.
    L = leastRecent(pics(v), p => [p]),
    // The pool: this player's reserved observations never shown to them (the honest exam); else any observation never
    // shown to them (a photo answered wrong has been seen, and its answer shown); else the least seen of those never
    // answered right; else the least seen. The hardest of the pool is asked. Never shown: on no unit (shownAll: a fish's
    // family and its genus share photos), and by observation, whatever photo or view of it was shown (rules L3, P4): a
    // sibling photo of a fish or a colony already met waits.
    seen = shownAll(),
    obs = p => p.o || p.f,
    seenObs = new Set(
      need
        .flatMap(all)
        .filter(p => seen.has(p.f) || (ps[p.f] || [0])[0])
        .map(obs)
    ),
    never = p => !seen.has(p.f) && !(ps[p.f] || [0])[0] && !seenObs.has(obs(p)),
    held = L.filter(p => p.ho && never(p)),
    fresh = L.filter(never),
    unright = L.filter(p => !(ps[p.f] || [0, 0])[1]),
    least = M =>
      M.slice()
        .sort((a, b) => (ps[a.f] || [0])[0] - (ps[b.f] || [0])[0])
        .slice(0, 3),
    pool = held.length ? held : fresh.length ? fresh : least(unright.length ? unright : L);
  const p = pool.reduce((a, b) => (photoDiff(n, b) > photoDiff(n, a) ? b : a));
  return {shown: [{...p, view: lab(v)}], hint: null, reveal: [], exam: true};
}
// Weighted random pick (weights from f).
function wpick(L, f) {
  const ws = L.map(x => Math.max(0, f(x))),
    t = ws.reduce((a, b) => a + b, 0);
  if (!t) return pick(L);
  let r = Math.random() * t;
  for (let i = 0; i < L.length; i++) {
    r -= ws[i];
    if (r <= 0) return L[i];
  }
  return L[L.length - 1];
}
// Which genus to ask next (docs/LEARNING.md "One draw weight"): a genus weighs what the model does not yet know the
// player holds, drawW = 1 - x c, with x = sig(ability - genusDiff), the chance to recognise an average photo of it, and
// c = m / (m + ELO.n), how sure the Elo is after m answers. Never asked: 1; badly known or barely measured: near 1;
// known and measured: near 1 - x. A genus ready for its next exam question weighs 1 and waits (x 0.05) between two;
// one asked in the last 4 questions is mostly held back (x 0.1), so the work spreads.
// Within reach (reachOf; docs/LEARNING.md "Within reach"; REE-373): outside the exam, the weight is also multiplied by how
// well the genus's easiest question fits this player's target now, so a genus they cannot answer near the aim yet is set
// aside, softly, and the questions go to the genera they can answer.
// th: ability(n), passed in by a caller that reads it once for both (weight); dp: drawPhotos, or its lookup for a loop
// with nothing written during it (drawPhotos.fn(): weighted).
let lastQs = [];
const drawW = (n, th = ability(n)) => {
  const s = P[n] || {},
    m = (s.ok || 0) + (s.ko || 0);
  return 1 - (sig(th - genusDiff(n)) * m) / (m + ELO.n);
};
// Within reach (docs/LEARNING.md "Within reach"; the decision: docs/decisions/2026-12-02-within-reach.md): a unit with no
// question near the aim for this player is not forced on them. The target a question on n aims its photo at (photoSet:
// ability - aimOff, its format's offset taken) against the difficulty of n's easiest question, its easiest photos the draw may show as a question
// shows them (drawPhotos lo): when even that question sits above the target, the best chance this player has on n is
// under the aim, and no photo can bring it up. The factor is the photo draw's own targeting weight, exp(-z^2 / 2), z its
// distance above the target in its targeting width (calSd), raised to REACH (one switch: 0 turns it off, 1 the photo
// draw's own width): 1 at the target or below it, half at about 0.8 logits above it with well-rated photos, 0.02 at 2.
// The format is the most generous a question on n could have at its ability (FORMAT): 2 plausible choices ('k2') while
// it gets fewer than 2 traps, else 4.
// Soft, never 0: the genus is still asked now and then, and it comes back as its ability rises, which the global level
// lifts while the player answers the other genera (core.js levelMove), or as its photos' ratings move. The hold's ease and
// the start's lean are left out: they lower a question's target on purpose and would set more genera aside.
// f: the format of a 2-choice contrast question ('again', 'qduel': reachPick), whose own offset it takes, else the draw's.
// The easiest question: the views shown together (lo), or one view alone (one) where that format can be drawn: single
// views at this ability (FORMAT), or a calibration question on a unit held (met, not shaky: photoSet's calQ).
const REACH = 1;
const reachOf = (n, th = ability(n), dp = drawPhotos, f = '') => {
  const D = REACH ? dp(n) : null;
  if (!D || !D.lo) return 1;
  const fm = formatAt(th),
    lo = D.one && D.one.d < D.lo.d && (fm[1] > 0 || (level(n)[0] !== 'new' && !shaky(n))) ? D.one : D.lo,
    few = f || fm[0] < 2,
    z = Math.max(0, lo.d - th + aimOff(few ? 2 : 4, fmtOff(pfmt(), f || (few ? 'k2' : 'k4')))) / lo.sd;
  return Math.exp((-REACH * z * z) / 2);
};
// The contrast questions under the same rule (docs/LEARNING.md "Within reach"; quiz.js CONTRAST: an Again after a
// mix-up, a duel slipped in): the 2-choice question on one of the units L, in format f, is asked with the chance of the
// best reach among them, on a unit drawn by its reach; null: not now (quiz.js planPhoto: the Again's pair waits in its
// place, holding back neither a duel nor a Find the X, and is tried again at the next question; no duel this time).
// Every unit within reach: asked, as before. drill: the drills of a pair of the mimicry class on L (mimDrills), whose
// photos the question shows (photoSet keep): each unit's reach reads the drill's view, the photos that question may show,
// not the unit's whole draw.
const reachPick = (L, f, drill = null) => {
  const r = L.map(n => reachOf(n, ability(n), drill && drill[n] ? () => drill[n].view : drawPhotos, f));
  return L.length && Math.random() < Math.max(...r) ? wpick(L, n => r[L.indexOf(n)]) : null;
};
// rc: a Map that takes the unit's reach (a unit at its exam has none), for the shadow's shortlist (DRAWN, shadowDraw).
const weight = (n, dp = drawPhotos, rc = null) => {
  const th = ability(n),
    w1 = drawW(n, th);
  let w;
  if (examOn(n)) w = examReady(n) ? 1 : w1 * 0.05;
  else {
    const r = reachOf(n, th, dp);
    if (rc) rc.set(n, r);
    w = w1 * r;
  }
  return lastQs.includes(n) ? w * 0.1 : w;
};
// Progressive path (Pierre's rule: docs/LEARNING.md "Which genus comes next: the progressive path", "One opening rule").
// A question may open a genus (its card) when the path allows one (quiz.js planPhoto: no opening hold, not in the floor
// of a visit or a comeback, the pace openPace, the right-answer rule openRight), then does with the chance openChance =
// 1 - shaky / OPEN.K: a slope, and a work-in-progress limit (none opens while K genera met are shaky). The genus opened
// is drawn among those not met yet (openPick): the easiest (genusDiff) first, softly (OPEN.T), and the most common near
// Dauin (core.js commonFactor of data.json cm, relative to the median of the genera not met yet).
// STUCK, STUCK_FROM (docs/LEARNING.md "A unit stuck shaky"): once the player has STUCK_FROM answers (answersSoFar), a
// unit still shaky after STUCK of its own answers stops taking a place among the K. Every subject.
const OPEN = {K: 8, P: 0.6, T: 3, DATA: 300, MAX: 3, WIN: 15, STUCK: 10, STUCK_FROM: 200};
// How much the easy-first order is trusted: the players' weighed answers behind the photo ratings over OPEN.DATA, up to
// 1; without them every genus offset is 0 and the order stays random. Answers only: the judged ease never ranks units
// (genusDiff), so it adds nothing to how far their offsets are trusted.
const easyTrust = () => Math.min(1, Object.values(PSTAT).reduce((t, o) => t + (o[1] || 0), 0) / OPEN.DATA);
// Difficulty of a genus (docs/LEARNING.md "One genus difficulty"): the sheet's genus offset (PGD, ?stats=1 gd: the
// hierarchical photo Elo's estimate of the part of a photo's difficulty its genus shares), the one estimate everywhere
// (drawW, shaky, stability, openPick), for every subject; adding or curating out a photo never moves it. The judged
// ease (p.e) places a photo among its own unit's photos only and never ranks units (photoDiff, easeMid): its prior's
// mean over the unit is 0. 0 offline before the sheet's first reply. Kept per unit (GDIFF) for the data version it was
// made in (app.js DATA_V, GDV): the photo statistics, the data and the tree in force and the subject each move that
// version. Where model.js runs without app.js (the tools, the unit tests), it is cleared by hand.
let GDIFF = {};
let GDV = null;
const genusDiff = n => {
  if (typeof DATA_V === 'number' && GDV !== DATA_V) ((GDIFF = {}), (GDV = DATA_V));
  if (n in GDIFF) return GDIFF[n];
  return (GDIFF[n] = Math.round(((PGD[n] || [0])[0] || 0) * 100) / 100);
};
// Shaky: met, not mastered, and the expected success on an average photo of the genus (4 choices, at its genusDiff)
// still under OPEN.P. The genus ability allows for how hard the questions were and starts from the global level
// (playerStart), so the signal holds at any level from the first answer. Alternatives tried: docs/LEARNING.md.
const shaky = n => {
  const s = P[n] || {};
  // The bar moves with the success aimed for (aimP): OPEN.P at PICKD.P, 0.05 higher for a beginner aimed at 85%, 0.05
  // lower for a strong player at 75%, so a beginner opens a new genus only once those met are a little more solid.
  return ((s.ok || 0) + (s.ko || 0) > 0 || !!s.h) && !s.mx && 0.25 + 0.75 * sig(ability(n) - genusDiff(n)) < OPEN.P + aimP() - PICKD.P;
};
// The chance that a question the path allows to open a genus opens one: the free share of OPEN.K places for shaky
// genera. Only genera open now take a place (introduced): one closed again by "One at a time" (introBack) is never asked
// until its card reopens it, so it would hold the opening at 0 for good. Nor, once the player has OPEN.STUCK_FROM
// answers, does a genus still shaky after OPEN.STUCK of its own: it stays shaky but stops holding the others back.
const openChance = list => {
  const late = answersSoFar() >= OPEN.STUCK_FROM,
    stuck = n => late && ((P[n] || {}).ok || 0) + ((P[n] || {}).ko || 0) >= OPEN.STUCK;
  return Math.max(0, 1 - list.filter(n => introduced(n) && shaky(n) && !stuck(n)).length / OPEN.K);
};
// The rank share (docs/LEARNING.md "The rank share"): a unit that hangs from another (its record's parent: a fish
// scientific genus or species from its family) may open and be asked, but the units hanging from one level together
// take a share of the questions set by how much of that level the player masters.
// - Inputs: each unit's parent (GX(n).parent; none on the slate), the parent's level (rankOf: '' for the slate), and
//   the parents' bars (genScore) against their threshold (GX(p).shareAt, a bar from 0 to 1, else LV_AT[SHARE.AT]:
//   Advanced), so a level or one unit can set its own in its data.
// - Output, per level L: m(L), the share of L's units in play (pool: met, or may open now) at their threshold, and
//   cap(L) = m(L)^SHARE.POW: at most that share of the draw goes to the units hanging from L (shareW, in weighted), and
//   one more of them opens only while their share is under it (shareRoom, quiz.js planPhoto).
// Never capped: a unit with no parent (the slate, the coral bonus genera), a unit the subject frees (app.js shareFree),
// a unit whose parent is no unit of the game (the sea slugs' genera hang from nothing).
const SHARE = {AT: 1, POW: 2};
// The level n hangs from (its parent's rank), null for none; inPool: the units of the game (a parent outside: none).
const shareLv = (n, inPool) => {
  const p = (GX(n) || {}).parent;
  return p && (!inPool || inPool.has(p)) ? (typeof rankOf === 'function' ? rankOf(p) : '') : null;
};
let SHARES = null;
const sharesNow = () => {
  const tick = SUBJ.id + '|' + answersSoFar() + '|' + (typeof Q === 'object' ? JSON.stringify(Q) : '');
  if (SHARES && SHARES.tick === tick) return SHARES;
  const L = typeof pool === 'function' ? pool() : slateGenera(),
    inPool = new Set(L),
    free = new Set(typeof shareFree === 'function' ? shareFree() : []),
    lv = new Map(L.map(n => [n, free.has(n) ? null : shareLv(n, inPool)])),
    cap = {},
    w = {},
    // nothing is written in this pass: the units met and their readiness read once (introducedFn, introReadyFn)
    met = typeof introducedFn === 'function' ? introducedFn() : introduced;
  new Set([...lv.values()].filter(x => x !== null)).forEach(k => {
    const up = L.filter(u => (typeof rankOf === 'function' ? rankOf(u) : '') === k && (met(u) || mayOpen(u))),
      at = u => (typeof (GX(u) || {}).shareAt === 'number' ? GX(u).shareAt : LV_AT[SHARE.AT]),
      m = up.length ? up.filter(u => genScore(u) >= at(u)).length / up.length : 0;
    cap[k] = Math.pow(m, SHARE.POW);
  });
  // The draw's weights of the units met (drawW), by level hung from ('' key for those hanging from none: '~').
  L.filter(typeof introReadyFn === 'function' ? introReadyFn() : introReady).forEach(n => {
    const k = lv.get(n) === null ? '~' : lv.get(n);
    w[k] = (w[k] || 0) + drawW(n);
  });
  return (SHARES = {tick, inPool, free, lv, cap, w});
};
const shareLvNow = (S, n) => (S.lv.has(n) ? S.lv.get(n) : S.free.has(n) ? null : shareLv(n, S.inPool));
// The weights ws of the units list (weighted), those hanging from a level scaled down so that together they take at most
// its cap of the total (the others keep theirs). None scaled when the list holds only them.
const shareW = (list, ws) => {
  if (list.every(n => shareLv(n) === null)) return ws;
  const S = sharesNow(),
    k = list.map(n => shareLvNow(S, n)),
    out = ws.slice();
  Object.entries(S.cap).forEach(([lv, c]) => {
    if (c >= 1) return;
    let g = 0,
      o = 0;
    out.forEach((x, i) => (k[i] === lv ? (g += x) : (o += x)));
    if (g > 0 && o > 0 && g / (g + o) > c) {
      const f = (c * o) / ((1 - c) * g);
      out.forEach((x, i) => k[i] === lv && (out[i] = x * f));
    }
  });
  return out;
};
// Whether unit n may open now as far as the rank share goes: always for a unit hanging from none; else while the units met
// that hang from its level take less of the draw (drawW) than its cap.
const shareRoom = n => {
  if (shareLv(n) === null) return true;
  const S = sharesNow(),
    lv = shareLvNow(S, n);
  if (lv === null) return true;
  const c = S.cap[lv] || 0,
    g = S.w[lv] || 0,
    t = Object.values(S.w).reduce((a, x) => a + x, 0);
  return c >= 1 || (c > 0 && (t > 0 ? g / t : 0) < c);
};
// The opening's pace (docs/LEARNING.md "One opening rule", "Opening pace"): the genera opened on a card
// (the first cards, or one of their own) in the last OPEN.WIN answers, as at `at` (the answers count at which the
// question will show). The window counts the answers since each card on the answer clock (tally, introMark), so a count
// gone down (rule D9) does not bring an old card back into it.
// The genera opened on a card, each with its mark on the answer clock, in the intro map's order (cardsCalc): a view of the
// state version in the app (the intro map is its input); the window, on the clock, is read at each call.
const cardsCalc = () =>
  Object.entries(introMap())
    .filter(([n, e]) => /^[sc]$/.test(e[3] || (e[1] ? 's' : 'c')) && !closed(n))
    .map(([n, e]) => [n, introMark(e)]);
const cardsNow = typeof stateView === 'function' ? stateView('cards', cardsCalc) : cardsCalc;
const openRecent = (at = answersSoFar()) => {
  const c = tally() + at - answersSoFar();
  return cardsNow()
    .filter(([, m]) => c - m < OPEN.WIN)
    .map(([n]) => n);
};
// No new genus while one opened in the last OPEN.WIN answers has not been asked yet (its card read, its question still
// to come), nor once OPEN.MAX of them have opened: about 3 new genera per 15 answers at most, whatever openChance says.
// Both read the same window, so a genus whose question is slow to come holds the next card OPEN.WIN answers at most.
// soon: the genera of the questions already on screen or planned before this one (quiz.js planNext), asked by then.
const openPace = (at = answersSoFar(), soon = []) => {
  const L = openRecent(at);
  return L.length < OPEN.MAX && L.every(n => askedOpen(n) || soon.includes(n));
};
// The genera opened on a card in the last OPEN.WIN answers whose question is still to come once they are ready (quiz.js
// planPhoto, tools/ratedworld.js): the question asks one of them first, so the opening's pace is openPace's ceiling, not
// the luck of the draw. list: the units in play; soon as openPace's.
const openDue = (at, list, soon = []) =>
  openRecent(at).filter(n => !askedOpen(n) && !soon.includes(n) && introReady(n) && list.includes(n));
// An opening only after a right answer (docs/LEARNING.md "An opening only after a right answer": a new genus must not
// feel like a reward for a miss): the path opens a genus only when the last graded answer was right, or there was none;
// the opening is deferred, not lost. Every graded answer counts, whatever the game: the global record's recent results
// (P[LEVEL].h, newest last, written by quiz.js answer). at: the answers count at which the question will show; planned
// ahead (at > answersSoFar()) it may hold a card: a miss drops every question planned (quiz.js dropPlans), and
// quizPhoto checks again when it shows one.
function openRight(at = answersSoFar()) {
  return at > answersSoFar() || !((P[LEVEL] || {}).h || '').endsWith('0');
}
// Whether the player ever answered "I'm at IMR" to the subject's first-launch question, whatever the answer in force now
// (docs/decisions/2026-11-18-decisions-from-app-comments.md): an imr answer in the record's history (the card, the tour,
// the fallback card; h: core.js startEvents, startUnion, merged as a union across devices), or a fallback card shown on
// an imr answer (fb, keyed by the imr answer then its direction). An inferred answer (startInfer) and the ease events
// are no answer.
// Read for every unit: the stored record parsed once while it stays the same (sync.js keptBy).
const imrOf = o =>
  startEventsOf(o).some(x => x[0] === 'imr' && x[3] !== 'ease' && x[3] !== 'inferred') ||
  Object.keys((o && typeof o.fb === 'object' && o.fb) || {}).some(k => k.split('-')[0] === 'imr');
const imrSaidCalc = () => {
  const k = startKey(SUBJ.id);
  return typeof keptBy === 'function' ? keptBy(k, null, 'imrSaid', imrOf) : imrOf(store.get(k, null));
};
// In the app, a view of the state version (app.js stateView: the subject and its first-launch record are inputs): the
// names shown read it once per unit.
const imrSaid = typeof stateView === 'function' ? stateView('imrSaid', imrSaidCalc) : imrSaidCalc;
// Families met first: while a unit of the slate in play is still to open (in fresh: those not met that may open now),
// the units of a set that opens after the slate (app.js setLater: the fish scientific genera once accepted) wait. After
// Open all (openedAll: a unit opened by it and not closed again) nothing waits.
const openedAll = () => Object.values(introMap()).some(e => (e || [])[3] === 'a');
const laterWaits = fresh => {
  if (typeof setLater !== 'function') return [];
  const sl = new Set(slateGenera());
  return fresh.some(n => sl.has(n)) && !openedAll() ? fresh.filter(n => !sl.has(n) && setLater(n)) : [];
};
// Confusion groups (docs/LEARNING.md "Confusion groups"): look-alike units open close together. The units of one rank in
// play (pool(), app.js rankOf) are grouped, the same for every player, recomputed with the pooled stats:
// 1. declared pairs (a teacher's look-alikes, `look`; declaredOf) merge first, the most confused first (groupConf), ties
//    alphabetical, while the group stays at GROUP.MAX units or fewer; the data never split them;
// 2. then average linkage on the pooled score: the two groups whose pairs have the highest mean merge, while that mean is
//    CONF.TRAP or more and the group stays at GROUP.MAX or fewer (ties alphabetical).
// A unit in no group is a lone unit; a declared pair the cap kept apart pulls nothing. MAX 3: the size of the
// interleaving studies.
const GROUP = {MAX: 3};
// A unit's declared look-alikes: `decl` where its record lists them apart from `look` (app.js treeGenera: a fish scientific
// genus's `look` holds every sibling genus by construction, its `decl` the genera of its IMR sub-entry), else `look`.
const declaredOf = n => (GX(n) || {}).decl || (GX(n) || {}).look || [];
const declared = (t, n) => declaredOf(t).includes(n) || declaredOf(n).includes(t);
// The pair's pooled score for grouping: pooledConf's, on the declared test (the same score for the corals and the fish
// families, whose `look` is what a teacher declared; for the fish genera, siblings start at the family prior).
const groupConf = (t, n) => confScore(PCONF[t < n ? t + '|' + n : n + '|' + t], confPrior(t, n, declared(t, n)));
// A unit's part of a pair's group score: its declared look-alikes (declaredOf), its data look-alikes (dataSeed) and its
// family, a view of the data version per unit (computed where a part of this file runs alone); its growth forms are
// formsOf's. groupsOfRank scores every pair of a rank (tens of thousands on a long fish history) whenever the units in play
// or the pooled stats change, and each pair read its two records and their forms again. null for a name with no record.
const groupUnitCalc = n => {
  const g = GX(n);
  return g ? {decl: g.decl || g.look || [], dl: g.dl || [], fam: g.fam} : null;
};
const groupUnit = typeof dataViewBy === 'function' ? dataViewBy('groupUnit', groupUnitCalc) : groupUnitCalc;
// declared and groupConf for a loop with nothing written during it (groupsOfRank): the views read once, then each pair from
// its two units' parts, the same tests in the same order; a pair with a unit that has no record as declared and
// groupConf compute it. pairs(L): the pairs of L (sorted) that may be an edge of the groups, below.
function groupPairFn() {
  const U = groupUnit.fn ? groupUnit.fn() : groupUnit,
    F = typeof formsOf === 'function' ? (formsOf.fn ? formsOf.fn() : formsOf) : imrFormsOf;
  return {
    // The pairs [a, b] of L (sorted) that may be declared or score CONF.TRAP or more, in the order of the loop over every
    // pair (a's place in L, then b's). Without a pooled count a pair's score is its prior (confScore), and of the priors
    // only a look-alike's (CONF.LOOK) reaches CONF.TRAP: so the pairs that may be an edge are the declared and data
    // look-alikes (each unit's decl and dl) and the pairs the pooled stats count (PCONF's keys, each read at every '|').
    // Any other pair is never declared and scores its family's, form's or base prior, under CONF.TRAP. Every pair when that
    // does not hold: a unit with no record or lists of another shape, a name twice in L, a lower prior that would reach
    // CONF.TRAP. A long fish history holds about 25,000 pairs, a few hundred of them look-alikes or counted.
    pairs: L => {
      const N = L.length,
        at = new Map(L.map((n, i) => [n, i])),
        every = () => L.flatMap((a, i) => L.slice(i + 1).map(b => [a, b]));
      if (
        at.size !== N ||
        !PCONF ||
        typeof PCONF !== 'object' ||
        [CONF.FAM, CONF.FORM, CONF.BASE].some(p => confScore(undefined, p) >= CONF.TRAP) ||
        L.some(n => {
          const u = U(n);
          return !u || !Array.isArray(u.decl) || !Array.isArray(u.dl);
        })
      )
        return every();
      const S = new Set(),
        add = (x, y) => {
          const i = at.get(x),
            j = at.get(y);
          if (i !== undefined && j !== undefined && i !== j) S.add(i < j ? i * N + j : j * N + i);
        };
      L.forEach(n => {
        const u = U(n);
        u.decl.forEach(m => add(n, m));
        u.dl.forEach(m => add(n, m));
      });
      for (const k of Object.keys(PCONF))
        for (let x = k.indexOf('|'); x >= 0; x = k.indexOf('|', x + 1)) add(k.slice(0, x), k.slice(x + 1));
      return [...S].sort((x, y) => x - y).map(c => [L[Math.floor(c / N)], L[c % N]]);
    },
    decl: (t, n) => {
      const a = U(t),
        b = U(n);
      return a && b ? a.decl.includes(n) || b.decl.includes(t) : declared(t, n);
    },
    conf: (t, n) => {
      const a = U(t),
        b = U(n);
      if (!a || !b) return groupConf(t, n);
      return confScore(
        PCONF[t < n ? t + '|' + n : n + '|' + t],
        a.decl.includes(n) || b.decl.includes(t) || a.dl.includes(n) || b.dl.includes(t)
          ? CONF.LOOK
          : b.fam === a.fam
            ? CONF.FAM
            : F(n).some(f => F(t).includes(f))
              ? CONF.FORM
              : CONF.BASE
      );
    }
  };
}
// The groups of the units L (one rank): {unit: its group, members in alphabetical order}; a lone unit has none.
function groupsOfRank(L) {
  // declared and groupConf below: the loop's own (groupPairFn), the same values
  const {decl: declared, conf: groupConf, pairs} = groupPairFn();
  L = [...L].sort();
  // sc: each pair's score (a < b), computed when first read: the edges' below, the others' only when the average linkage
  // reads a pair inside two groups an edge joins.
  const cl = new Map(L.map(n => [n, [n]])),
    sc = new Map(),
    s = (a, b) => {
      const k = a < b ? a + '|' + b : b + '|' + a;
      if (!sc.has(k)) sc.set(k, a < b ? groupConf(a, b) : groupConf(b, a));
      return sc.get(k);
    },
    merge = (A, B) => {
      const C = [...A, ...B].sort();
      C.forEach(n => cl.set(n, C));
    },
    edges = [];
  // Only the pairs that may be an edge are scored here (groupPairFn pairs), in the order of the loop over every pair.
  pairs(L).forEach(([a, b]) => {
    const v = s(a, b);
    if (declared(a, b) || v >= CONF.TRAP) edges.push([a, b, v]);
  });
  // 1. Declared pairs, the most confused first.
  edges
    .filter(([a, b]) => declared(a, b))
    .sort((x, y) => y[2] - x[2] || (x[0] + '|' + x[1] < y[0] + '|' + y[1] ? -1 : 1))
    .forEach(([a, b]) => {
      const A = cl.get(a),
        B = cl.get(b);
      if (A !== B && A.length + B.length <= GROUP.MAX) merge(A, B);
    });
  // 2. Average linkage: a mean of CONF.TRAP or more needs one pair at CONF.TRAP or more, so only groups an edge joins.
  for (;;) {
    let best = null;
    edges.forEach(([a, b]) => {
      const A = cl.get(a),
        B = cl.get(b);
      if (A === B || A.length + B.length > GROUP.MAX) return;
      const m = A.reduce((t, x) => t + B.reduce((u, y) => u + s(x, y), 0), 0) / (A.length * B.length),
        k = [A[0], B[0]].sort().join('|');
      if (m >= CONF.TRAP && (!best || m > best[0] || (m === best[0] && k < best[1]))) best = [m, k, A, B];
    });
    if (!best) break;
    merge(best[2], best[3]);
  }
  const out = {};
  cl.forEach((C, n) => C.length > 1 && (out[n] = C));
  return out;
}
// The groups of the units in play, every rank (of), rebuilt only when their inputs change (the clustering takes tens of
// milliseconds): the units in play (pool()) or the pooled stats (a new PCONF object). The units in play are read again
// only when something that moves them may have changed (the subject, the answers count, the settings Q).
let GROUPS = null;
const groupsNow = () => {
  const tick = SUBJ.id + '|' + answersSoFar() + '|' + (typeof Q === 'object' ? JSON.stringify(Q) : '');
  if (GROUPS && GROUPS.tick === tick && GROUPS.pc === PCONF) return GROUPS;
  const L = typeof pool === 'function' ? pool() : slateGenera(),
    key = L.join('|');
  if (GROUPS && GROUPS.key === key && GROUPS.pc === PCONF) return Object.assign(GROUPS, {tick});
  const by = {};
  L.forEach(n => (by[rankKind(n)] = by[rankKind(n)] || []).push(n));
  GROUPS = {tick, key, pc: PCONF, of: Object.assign({}, ...Object.values(by).map(groupsOfRank))};
  return GROUPS;
};
const groupMap = () => groupsNow().of;
// The other members of n's group (none for a lone unit).
const groupMates = n => (groupMap()[n] || []).filter(m => m !== n);
// The group partners of n still to meet that can open (mayOpen: a unit behind a gate holds nobody back).
const matesLeft = n => groupMates(n).filter(m => !introduced(m) && mayOpen(m));
// The genus to open among those not met yet (fresh), after the filters above (the starter core, "I'm at IMR"):
// 1. a group partner of a unit met: once a group has a member open, its others are the next openings, one at a time;
// 2. otherwise a new group or lone unit, drawn with the weight below on the group's means (genusDiff, cm), then its
//    member by the same weight. The first cards (introStart, first: true) are drawn unit by unit, no partner first.
// The weight: the easiest first, softly (OPEN.T, as far as easyTrust allows), and the most common near Dauin
// (commonFactor). A unit waits while a unit its record says it opens after (`after`: a ★ genus's references, written by
// the corals' build, core.js starAfter) is in the list and not met (core.js afterWaits), partners included; should every
// unit left wait, they all open.
// met: the genera already met (introStart passes the cards drawn before it in the same batch as met too).
const easyWeights = (gd, cm) => {
  const lo = Math.min(...gd),
    tr = easyTrust(),
    cf = commonFactor(cm);
  return gd.map((d, k) => Math.exp(-OPEN.T * tr * (d - lo)) * cf[k]);
};
const easyDraw = L => {
  const w = easyWeights(
    L.map(genusDiff),
    L.map(n => (GX(n) || {}).cm)
  );
  return wpick(
    L.map((n, k) => [n, w[k]]),
    x => x[1]
  )[0];
};
// A group's mean commonness, over the members that have one (none: commonFactor's neutral 1).
const meanCm = u => {
  const v = u.map(n => (GX(n) || {}).cm).filter(x => typeof x === 'number' && x >= 0);
  return v.length ? v.reduce((a, x) => a + x, 0) / v.length : undefined;
};
function openPick(fresh, list = fresh, met = introduced, {first: firstCards = false} = {}) {
  const wait = laterWaits(fresh);
  if (wait.length) fresh = fresh.filter(n => !wait.includes(n));
  // The starter core first: units whose record says
  // `first` (fish.json start: the Butterflyfishes, Angelfishes, Damselfishes, Surgeonfishes) open before any other,
  // as long as one is left; then the rule below. Data, not code: the corals have none.
  const first = fresh.filter(n => (GX(n) || {}).first);
  if (first.length) fresh = first;
  // "I'm at IMR", ever answered (imrSaid): the units the IMR course teaches (their IMR tag imrName: fish.json imr on
  // families and genera) open before the others. Data, not code: the corals have none.
  if (imrSaid()) {
    const tagged = fresh.filter(n => (GX(n) || {}).imrName);
    if (tagged.length) fresh = tagged;
  }
  const free = n => !afterWaits(GX(n), list, met),
    ok = fresh.filter(free);
  if (ok.length) fresh = ok;
  if (firstCards) return easyDraw(fresh);
  // 1. Group partners of a unit met.
  const G = groupMap(),
    mates = fresh.filter(n => groupMates(n).some(met));
  if (ok.length && mates.length) return easyDraw(mates);
  // 2. A new group or lone unit: each group as its members in fresh (a lone unit alone).
  const units = [],
    seen = new Set();
  fresh.forEach(n => {
    if (seen.has(n)) return;
    const u = (G[n] || [n]).filter(m => fresh.includes(m));
    u.forEach(m => seen.add(m));
    units.push(u);
  });
  const w = easyWeights(
      units.map(u => u.reduce((t, n) => t + genusDiff(n), 0) / u.length),
      units.map(meanCm)
    ),
    u = wpick(
      units.map((x, i) => [x, w[i]]),
      x => x[1]
    )[0];
  return u.length > 1 ? easyDraw(u) : u[0];
}
// A level opens in a group (rule L4; docs/LEARNING.md "A level opens in a group"; Pierre, 2026-11-20): a level below the
// subject's base (its class, rankKind: a fish scientific genus, a species by its common or its scientific name, a sea
// slug species) opens INTRO.START close units together, shown as first cards and asked first, so its first questions
// are among units opened, never one unit among three never seen. The base keeps its own first cards (quiz.js introStart)
// and opens one at a time after them; so does a level once it holds INTRO.START units met. One engine: no subject named.
// - lvlNeed(k, list): how many units class k still needs before its questions stand among units opened: INTRO.START less
//   those met, at most what the class has with a photo (a class of fewer opens them all, so none waits for good); 0 for
//   the base. Its units: every unit of the class in the game (app.js rankUnits), else those of list.
// - openFresh(fresh, list): the units of fresh (not met, may open now) the path may open now, each within the rank share
//   (shareRoom), as before; a level short of INTRO.START units met only when it has as many of them ready to open as it
//   needs (exposed: app.js spPlay, sciPlay), else none of it. The room is each unit's, as before, not room for the four
//   at once: that wait cost more than twice the answers before the first species (the bound declared, LEARNING.md "A
//   level opens in a group").
// - openGroup(u, fresh, list): the cards for u, the unit openPick drew: u alone, or, for a level short, u and the units
//   of its class nearest to it (the same parent, then the same grandparent, then any), each drawn as the first cards are.
// - levelTop(list): a level holding units met but fewer than it needs (a group left half-way, a record from before the
//   groups) gets the rest of its group at once, as the first cards are completed, with what is ready to open.
// In the app (app.js rankUnits, dataViewBy) a class's units with a photo are a view of the data version (lvlAllCalc, read
// by class), and its need a view of the state version (lvlNeedCalc): the planner asks them several times a question.
// Outside it (the rated world, the tests), computed from list.
const lvlAllCalc = (k, list) => (typeof rankUnits === 'function' ? rankUnits(k) : list).filter(n => rankKind(n) === k && photoAny(n));
const lvlNeedCalc = (k, list) => {
  if (!k) return 0;
  const L = lvlAll(k, list);
  return Math.max(0, Math.min(INTRO.START, L.length) - L.filter(introducedFn()).length);
};
const lvlViews =
  typeof dataViewBy === 'function' && typeof rankUnits === 'function'
    ? {all: dataViewBy('lvlAll', k => lvlAllCalc(k)), need: stateViewBy('lvlNeed', k => lvlNeedCalc(k))}
    : null;
const lvlAll = (k, list) => (lvlViews ? lvlViews.all(k) : lvlAllCalc(k, list));
const lvlNeed = (k, list) => (lvlViews ? lvlViews.need(k) : lvlNeedCalc(k, list));
const openFresh = (fresh, list) => {
  const by = new Map(),
    kr = rankKindFn();
  fresh.forEach(n => by.set(kr(n), [...(by.get(kr(n)) || []), n]));
  return [...by].flatMap(([k, U]) => {
    const w = lvlNeed(k, list),
      ok = U.filter(n => shareRoom(n));
    return !w || ok.length >= w ? ok : [];
  });
};
// The units of fresh nearest to u, closest first: its parent's, then its grandparent's, then the rest.
const lvlNear = (u, fresh) => {
  const par = n => (GX(n) || {}).parent,
    gp = n => (GX(par(n)) || {}).parent;
  return [n => par(n) === par(u), n => !!gp(u) && gp(n) === gp(u), () => true].map(f => fresh.filter(f)).find(T => T.length) || [];
};
const lvlFill = (L, fresh, w) => {
  const met = n => introduced(n) || L.includes(n);
  for (let left = fresh.filter(n => !L.includes(n)); L.length < w && left.length; left = left.filter(n => !L.includes(n))) {
    const T = lvlNear(L[0], left);
    L.push(openPick(T, T, met, {first: true}));
  }
  return L;
};
const openGroup = (u, fresh, list) => {
  const k = rankKind(u),
    w = lvlNeed(k, list);
  return w
    ? lvlFill(
        [u],
        fresh.filter(n => rankKind(n) === k),
        w
      )
    : [u];
};
const levelTop = list => {
  const kr = rankKindFn(),
    ks = [...new Set(list.filter(introducedFn()).map(kr))].filter(Boolean);
  for (const k of ks) {
    const w = lvlNeed(k, list),
      U = w ? list.filter(n => kr(n) === k && !introduced(n) && mayOpen(n)) : [];
    if (!U.length) continue;
    // Nearest to a unit of the class already met (its group's), the first drawn as the first cards are.
    const m = list.find(n => kr(n) === k && introduced(n)),
      T = lvlNear(m, U),
      u = openPick(T, T, introduced, {first: true});
    return lvlFill([u], U, Math.min(w, U.length));
  }
  return [];
};
// First meeting with a genus (Pierre's rule: docs/LEARNING.md "First meeting with a genus"): a player starting from zero
// first meets INTRO.START genera on cards (name, cover photo, ID tips) and is asked about those; new genera then come one
// at a time, each on its card, never as the answer of the question right after it: a genus met on a single card can be
// asked from INTRO.GAP answers on, and a new card waits while one is still to be asked (openPace) and while introHold
// (below). Which genus opens and when is the progressive path's (weighted, OPEN). Kept per subject
// (reefid-sync-<subject>-intro: genus -> [answers when shown, 1 if ready at once, time, kind, the answer clock then]); a
// genus already asked counts as met. The gaps after a card (INTRO.GAP, OPEN.WIN) count on the answer clock (tally,
// introMark); the answers count when shown stays the card's history (the admin's player journey). Bonus genera (app.js
// Q.bon) open the same way, on their own card.
// OFFER: the record of Open all (introAll) and of the back card (introBack). Both synced with the progress (sync.js
// introMerge).
const INTRO = {
  get KEY() {
    return sKey('intro'); // reefid-sync-<subject>-intro (app.js SUBJ)
  },
  START: 4,
  GAP: 2,
  HOLD: 1.5,
  SLACK: 0.1,
  OFFER: {
    get KEY() {
      return sKey('intro-offer');
    }
  }
};
let INTROS = null;
const introMap = () => {
  if (INTROS) return INTROS;
  const m = store.get(INTRO.KEY, {});
  return (INTROS = m && typeof m === 'object' && !Array.isArray(m) ? m : {});
};
// An entry's mark on the answer clock (tally): its own (e[4]); an entry from before the clock, its answers count, which
// the clock started at.
const introMark = e => (typeof e[4] === 'number' ? e[4] : Number(e[0]) || 0);
// kind (readiness and answer count alone cannot tell them apart once synced): 's' one of the first
// cards, 'c' a card of its own (or a duel's), 'a' opened with Open all genera.
const introAdd = (L, start, kind = start ? 's' : 'c') => {
  const m = introMap(),
    a = answersSoFar(),
    c = tally();
  // [answers so far, 1 when ready at once (first cards, Open all, a duel's), time shown, kind, the answer clock] (answers
  // so far, time and kind: the admin's player journey).
  L.forEach(n => (m[n] = [a, start ? 1 : 0, Date.now(), kind, c]));
  store.set(INTRO.KEY, m);
  syncSoon(); // sent at once, not with the next answer: a card left without answering is met on the other devices too
};
const asked = n => !!((P[n] || {}).ok || (P[n] || {}).ko);
// Asked since the path opened it: an answer at or after the time of its entry (the card, the first cards, Open all: e[2]),
// read from the unit's last answer (s.at, answeredAt; the replay keeps the later of the two). The readers that wait for
// the card's own question (openPace, openDue, introReady, the circles' and the bonus offer's "every unit asked", the
// all-met card) read this, not asked: a live game's answers before the card (introLive; rule L4) and those before a card
// that reopens a unit closed by One at a time count as evidence, never as the card's question. An entry with no time,
// or a record with no s.at (both older): any answer, as asked.
const askedOpen = n => {
  if (!asked(n)) return false;
  const e = introMap()[n],
    at = (P[n] || {}).at;
  return !e || !(Number(e[2]) > 0) || typeof at !== 'number' || at >= e[2];
};
// Closed again by "One at a time" (introBack, below), or answered in another mode before the path opened it (introLive,
// below): kind 'b' wins over the answers already given until a card (or Open all) opens the genus again and replaces
// the mark; the unit keeps its answers.
const closed = n => (introMap()[n] || [])[3] === 'b';
// A live game's answer on a unit the path has not opened (live.js liveLog; rule L4: another mode's answers count as
// evidence on a locked unit, never opening it): the unit gets the closed mark 'b' with no time (0), so its answers
// count and it waits for its card. With no time, the mark never replaces an entry another device holds and any timed
// opening replaces it (introMerge); One at a time's own marks carry their time. Nothing for a unit already met (a card,
// an answer, Open all) or closed.
const introLive = n => {
  if (introduced(n) || closed(n)) return;
  const m = introMap();
  m[n] = [answersSoFar(), 0, 0, 'b'];
  store.set(INTRO.KEY, m);
};
const introducedCalc = n => !closed(n) && (asked(n) || n in introMap());
// In the app, the units met are a view of the state version (app.js stateView): metCalc names them once per version, from
// the only units that can be (a record's key or an intro map entry), and a read is one lookup. The same answer as
// introducedCalc by construction; a name only the prototype of an object holds ('constructor') is computed when read.
const metCalc = () => {
  const m = introMap();
  return new Set([...Object.keys(P), ...Object.keys(m)].filter(introducedCalc));
};
// With VIEW_CHECK on, each read is compared with introducedCalc (metCheck): the value read, not the whole Set.
const metNow = typeof stateView === 'function' ? stateView('met', metCalc, true) : null;
const metCheck = (S, n) => {
  const v = S.has(n);
  if (v !== introducedCalc(n)) viewDiff('state', 'met');
  return v;
};
// introducedFn: introduced for a loop over many units with nothing written during it (the sets' units in play, a level's
// need, the wrong choices): one read of the view for the whole loop (as lvSteps).
const introducedFn = () => {
  if (!metNow) return introducedCalc;
  const S = metNow();
  return n => (typeof n !== 'string' || n in Object.prototype ? introducedCalc(n) : VIEW_CHECK.on ? metCheck(S, n) : S.has(n));
};
const introduced = metNow
  ? n => (typeof n !== 'string' || n in Object.prototype ? introducedCalc(n) : VIEW_CHECK.on ? metCheck(metNow(), n) : metNow().has(n))
  : introducedCalc;
// Whether unit n is ready to be asked, as far as its record and its intro map entry say (readyPart): true (asked since its
// card, or ready at once), the mark on the answer clock from which it is (its card's gap, INTRO.GAP), or undefined
// (closed, or never met). The clock itself (tally) is read at each read for a unit that waits, as before: it moves with
// the answer count, which no version follows, and its first read in an answer may write the comeback's record.
const readyPart = n => {
  if (closed(n)) return undefined;
  if (askedOpen(n)) return true;
  const e = introMap()[n];
  return !e ? undefined : e[1] ? true : introMark(e) + INTRO.GAP;
};
const introReadyCalc = n => {
  const v = readyPart(n);
  return v === true || (typeof v === 'number' && tally() >= v);
};
// In the app, the units' parts are a view of the state version (app.js stateView), as the units met (metCalc): readyCalc
// keeps them for the only units that can be ready (a record's key or an intro map entry), and a read is one lookup and,
// for a unit that waits, the clock. The same answer as introReadyCalc by construction; a name only the prototype of an
// object holds is computed when read. With VIEW_CHECK on, each read compares its part with readyPart (readyCheck).
const readyCalc = () => {
  const M = new Map();
  for (const n of new Set([...Object.keys(P), ...Object.keys(introMap())])) {
    const v = readyPart(n);
    if (v !== undefined) M.set(n, v);
  }
  return M;
};
const readyNow = typeof stateView === 'function' ? stateView('ready', readyCalc, true) : null;
const readyCheck = (M, n) => {
  const v = M.get(n);
  if (!viewSame(v, readyPart(n))) viewDiff('state', 'ready');
  return v;
};
// introReadyFn: introReady for a loop over many units with nothing written during it (unlocked, the rank share's weights,
// the photo quiz's units met): one read of the view for the whole loop, as introducedFn.
const introReadyFn = () => {
  if (!readyNow) return introReadyCalc;
  const M = readyNow();
  return n => {
    if (typeof n !== 'string' || n in Object.prototype) return introReadyCalc(n);
    const v = VIEW_CHECK.on ? readyCheck(M, n) : M.get(n);
    return v === true || (typeof v === 'number' && tally() >= v);
  };
};
const introReady = readyNow
  ? n => {
      if (typeof n !== 'string' || n in Object.prototype) return introReadyCalc(n);
      const v = VIEW_CHECK.on ? readyCheck(readyNow(), n) : readyNow().get(n);
      return v === true || (typeof v === 'number' && tally() >= v);
    }
  : introReadyCalc;
// "I've had the IMR lecture": an RA has seen every genus in the lecture, so one card at a time would hold them back. On
// the first cards and in My progress, one tap opens at once, without cards, every unit the lecture teaches (app.js
// UNITS core: the fish circle 1; the corals' whole slate). The bonus genera (opt-in, app.js BONUS) and the later fish
// circles (app.js treeGate) still open one at a time.
const unitsNow = () => (typeof UNITS === 'object' && UNITS[SUBJ.id]) || {};
const slateCore = () => (unitsNow().core || slateGenera)();
const introLeft = () => slateCore().filter(n => !introduced(n));
// Whether a unit may open now (app.js UNITS gate: the fish circles 2 and 3 wait for their thresholds) and, for a part of
// the slate opened by choice, once the player said yes (app.js UNITS opens, openShut: fish circle 3); always for a
// subject with neither. The opening's candidates only (quiz.js introStart, planPhoto): a unit already open stays open.
const mayOpen = n => !(typeof openShut === 'function' && openShut(n)) && (U => !U.gate || U.gate(n))(unitsNow());
// One progression path for every game (docs/LEARNING.md "One progression path for every game"): the genera this player
// has unlocked, met on the path (a card, an answer, Open all) and ready (introReady), among those in play. The photo
// quiz opens genera one at a time (its cards, the ★ rule: core.js afterWaits); every other game draws from these only and
// opens none, so the ★ rule holds there by construction.
const unlocked = (list = pool()) => list.filter(introReadyFn());
// via: where the player opened them ('card' the first cards, 'progress' My progress; 'offer' in an older record, the
// offer card), kept for the admin's player journey.
// n: how many opened at once; h: the drop since then (holdStep, below); a choice already made on the back card (bk, bat,
// bn, bt) is kept, so the card is never made again.
const introAll = via => {
  const L = introLeft(),
    o = store.get(INTRO.OFFER.KEY, null) || {};
  introAdd(L, true, 'a');
  store.set(INTRO.OFFER.KEY, {
    at: answersSoFar(),
    open: 1,
    via,
    t: Date.now(),
    n: L.length,
    h: 0,
    ...(o.bk ? {bk: o.bk, bat: o.bat, bn: o.bn, bt: o.bt} : {})
  });
};
// Back to one at a time (docs/LEARNING.md "First meeting with a genus"): after Open all, the record keeps h, the opening
// hold's own CUSUM (holdNext, same expectation e and allowance INTRO.SLACK) over the answers given since. The card is due
// once h reaches 2 x INTRO.HOLD (about three answers' worth of misses beyond the expected success): undoing a choice
// needs more evidence than pausing new cards. Offered once: "Keep them all" or "One at a time" is kept with the record
// (bk), synced (introMerge: the latest decision wins).
const backOpen = () => Object.keys(introMap()).filter(n => introMap()[n][3] === 'a');
const backDue = () => {
  const o = store.get(INTRO.OFFER.KEY, null);
  return !!(o && o.open && !o.bk && (Number(o.h) || 0) >= 2 * INTRO.HOLD && backOpen().length);
};
// "One at a time" closes every genus opened by Open all (kind 'a'), answered or not: the mark 'b'
// takes it out of the draw (introduced, introReady false) until the progressive path opens it again on its card, one at
// a time, with the progress it had (answers, ability and log are kept). Genera opened before (first cards, own cards)
// stay open. keep: "Keep them all", nothing changes. Either way, kept with the record for the admin's player journey.
const introBack = keep => {
  const o = store.get(INTRO.OFFER.KEY, null) || {},
    L = keep ? [] : backOpen(),
    m = introMap(),
    a = answersSoFar(),
    now = Date.now();
  L.forEach(n => (m[n] = [a, 0, now, 'b']));
  if (L.length) store.set(INTRO.KEY, m);
  store.set(INTRO.OFFER.KEY, {...o, bk: keep ? 'keep' : 'one', bat: a, bn: L.length, bt: now});
  syncSoon();
  return L;
};
// Another device's cards (synced): a genus met there is met here too, and ready (its card was seen); Open all and the
// back card's choice, made on one device, hold on another. Progress reset: the cards start over with it.
function introMerge(m, o) {
  try {
    m = renameUnits(SUBJ, JSON.parse(m || 'null')); // the old unit ids another device may still save (core.js SUBJECTS renamed)
    o = JSON.parse(o || 'null');
  } catch (e) {
    return;
  }
  if (m && typeof m === 'object' && !Array.isArray(m)) {
    const L = introMap();
    let ch = false;
    // A genus closed by "One at a time" ('b') on one device is closed here too, and one opened again since by its card
    // on one device is open here too: between a mark and an opening, the later one (its time) wins. A card ('c') later
    // than an Open all ('a') can only be a reopening after a 'b' mark, so it is kept too: a delayed 'b' older than that
    // reopening must not close the genus again (a@100, then c@300, then b@200). A live game's mark (introLive: 'b' with
    // no time) is older than any timed entry: it never replaces one, and any timed opening replaces it.
    // Its mark on the answer clock (e[4], introMark) comes with it: equal to its answers count until a count goes down.
    const later = (h, e) => (e[3] === 'b' || h[3] === 'b' || (h[3] === 'a' && e[3] === 'c')) && (e[2] || 0) > (h[2] || 0);
    let open = false; // a genus closed or reopened here: the questions planned ahead may be about it (or offer it)
    Object.entries(m).forEach(([n, e]) => {
      if (!Array.isArray(e)) return;
      const h = L[n];
      if (h && later(h, e) && (e[3] === 'b') !== (h[3] === 'b')) open = true;
      if (!h || later(h, e))
        ch = L[n] = [e[0] || 0, e[3] === 'b' ? 0 : 1, e[2] || 0, e[3] || (e[1] ? 's' : 'c'), ...(typeof e[4] === 'number' ? [e[4]] : [])];
    });
    if (ch) store.set(INTRO.KEY, L);
    // The planned questions (quiz.js takePlan) only check the answer count and the pool, so they are dropped and drawn
    // again with the genera as they now are.
    if (open && typeof dropPlans === 'function') dropPlans();
  }
  // The latest decision wins (its time t): declined on one device, then Open all on another, must not go back to the
  // decline at the next sync. Without times, the one already here stays.
  // The back card's choice (bt) is a decision too.
  const here = store.get(INTRO.OFFER.KEY, null),
    tt = x => Math.max(x.t || 0, x.bt || 0);
  if (o && typeof o === 'object' && (!here || tt(o) > tt(here))) store.set(INTRO.OFFER.KEY, o);
}
// at: a progress reset made on another device (its time, sync.js mergeSubject); none: made here.
const introReset = at => {
  INTROS = {};
  HOLDS = 0; // the opening hold starts over with the progress (holdStep, below; called after this file has run)
  store.set(HOLDK(), 0);
  CB = {r: 0, t: 0, ok: 0, f: 0}; // and the comeback (below)
  store.set(COMEBACK.KEY, CB);
  store.set(INTRO.KEY, {});
  store.set(INTRO.OFFER.KEY, null);
  // The first-launch question's answer is kept; its fallback window starts over with the answers (each subject's own: a
  // fish reset leaves the corals' window, which counts coral answers).
  if (startOn()) startRestart(at);
};
// The first-launch question (core.js CHOICE; docs/LEARNING.md "The first-launch question"), one per subject (SUBJECTS
// start). The answer is kept in reefid-sync-<subject>-start (startK; synced): {c the choice, t its time, at the answers
// count then, via (tour, card, fallback, inferred), ease the silent band below taken with Coral basics on the "lower"
// card ([c, answers, time], startEase), n and s the fallback window (answers counted since the choice, up to the last of
// CHOICE.AT, and the sum of their surprise, right - e), fb the fallback cards shown ({'<choice>-lo' / '-hi': [answers,
// time]}), h the choices made [c, at, t, via], for the admin's player journey}. Only its variables (startV) reach the
// model: the level a genus never answered starts from (ability, core.js playerStart).
const startS = () => SUBJ || SUBJECTS[0]; // the subject on screen
const startK = () => startKey(startS().id); // its record (core.js startKey)
const startRec = o => (o && typeof o === 'object' && startOpt(o.c) ? o : null);
const startOf = () => startRec(store.get(startK(), null));
// A subject without a question of its own (no SUBJECTS start) plays as the default player.
const startOn = () => !!startS().start;
// The variables in force: the answer given, or the band below it once the gentle "lower" card's Coral basics was taken
// (startEase: ease [c, answers, time], kept apart from the answer, which is never relabelled).
const startEff = o => (o && Array.isArray(o.ease) && startOpt(o.ease[0]) ? o.ease[0] : o && o.c);
// Read for every unit (ability, startP): the answer in force kept while the stored record stays the same (sync.js keptBy).
const startEffOf = o => startEff(startRec(o));
const startV = () => {
  if (!startOn()) return startVars(null);
  const k = startK();
  return startVars(typeof keptBy === 'function' ? keptBy(k, null, 'startV', startEffOf) : startEffOf(store.get(k, null)));
};
// The gentle "lower" card's Coral basics (quiz.js startFbShow): the start variables move silently one band down from
// those in force (know -> IMR course values, IMR course -> new: the prior); the answer stays.
function startEase() {
  const o = startOf(),
    d = o && startNext(startEff(o), 'lo')[0];
  if (!d) return;
  // An ease event in the history (core.js startEvents): from now until the next answer given, bound to this answer's
  // choice event (its time).
  store.set(
    startK(),
    startNorm({...o, h: startEventsOf({...o, h: [...startEvents(o), [d, answersSoFar(), Date.now(), 'ease', o.c, o.t]]})})
  );
  if (typeof dropPlans === 'function') dropPlans();
  if (typeof syncSoon === 'function') syncSoon();
}
function startSet(c, via) {
  if (!startOpt(c)) return;
  const o = startOf(),
    a = answersSoFar(),
    t = Date.now();
  // A choice event appended to the history (core.js startEvents; an earlier ease does not carry over: startNorm).
  store.set(
    startK(),
    startNorm({c, t, at: a, via, w: [], fb: (o && o.fb) || {}, h: startEventsOf({h: [...startEvents(o), [c, a, t, via]]})})
  );
  // The questions chosen ahead were planned with the old starting level.
  if (typeof dropPlans === 'function') dropPlans();
  if (typeof syncSoon === 'function') syncSoon();
}
// A progress reset: the answer stays (it is about the player, not the progress), its window counts from 0 again, from a
// new epoch wt, so a window saved before the reset never wins a merge over the new one. A reset made
// here starts a new epoch now; one made on another device (at: its time) takes that time as the epoch, and leaves a
// window already counted since it (merged from that device by startMerge) as it is: never a newer epoch than the
// reset's, which would win back on the device that made it and empty the window it has counted since.
function startRestart(at) {
  const o = startOf();
  if (!o) return;
  const e = typeof at === 'number' && isFinite(at) ? at : Math.max(Date.now(), startWt(o) + 1);
  if (startWt(o) >= e) return; // the window already counts from that reset, or from an answer given after it
  store.set(startK(), {...o, at: 0, w: [], v: null, hd: 0, wt: e});
}
// startWt, the window's epoch: core.js.
// The fallback window (quiz.js answer): each answer after the choice, up to the last of CHOICE.AT, as [its difficulty (dm, as the
// ability step takes it), the guess rate 1 / k, right, the genus's first answer]; hd once the opening hold has been on
// at one of them. At each checkpoint (CHOICE.AT: 40 and 60 answers) the verdict (core.js startCheck), on the global level and
// the slate genera met then, is kept as v until its card shows (startDue).
function startStep(d, k, good, first) {
  const o = startOf();
  if (!o || !startOn() || typeof d !== 'number' || !isFinite(d)) return; // an answer of the subject on screen (startK)
  const w = Array.isArray(o.w) ? o.w : [];
  if (w.length >= Math.max(...CHOICE.AT)) return;
  const W = [...w, [Math.round(d * 100) / 100, k > 0 && isFinite(k) ? Math.round(1000 / k) / 1000 : 0, good ? 1 : 0, first ? 1 : 0]],
    hd = o.hd || (introHold() ? 1 : 0),
    v = startCheck(W, o.c, (P[LEVEL] || {}).th, slateGenera().filter(introduced).length, hd);
  store.set(startK(), {...o, w: W, hd, ...(v ? {v} : {})});
}
// The fallback card due: 'lo' (clearly harder than the choice predicts) or 'hi' (clearly easier), once per inconsistency:
// once per answer and direction (fb '<choice>-lo'), so a player who moved from "I know corals well" to "I had the IMR
// coral course" and still struggles is told once more, never twice about the same answer; and only when it has
// something to offer: a lower choice or Coral basics not done yet ('lo'), a higher choice ('hi').
// Never for a subject whose units say startFb false (app.js UNITS: the fish, until their level is better calibrated;
// docs/FISH_PATH.md).
const startDue = () => {
  if (!startOn() || (typeof UNITS === 'object' && (UNITS[startS().id] || {}).startFb === false)) return null;
  const o = startOf(),
    d = o && o.v;
  // An inferred answer (an existing player, never asked) is not checked: the player said nothing to correct. After an
  // answer changed on a fallback card, never the other way back (simulated, a lecture-level RA moved up at 60 answers was
  // then told to go back down on the harder genera opened next: a contradiction, not a correction).
  if (!d || o.via === 'inferred' || (o.fb || {})[o.c + '-' + d] || startBack(o, d)) return null;
  // 'lo' is the basics offer (quiz.js startFbShow): none once it is done, nor for a subject without one (app.js basicsDue);
  // 'hi' offers the higher answers.
  return d === 'lo' ? (basicsDue() ? d : null) : startNext(o.c, d).length ? d : null;
};
// The opposite of the last move made on a fallback card ('lo' after moving up, 'hi' after moving down, the silent
// move down of Coral basics on the "lower" card included).
const startBack = (o, d) => {
  if (d === 'hi' && Array.isArray(o.ease)) return true;
  const h = startEvents(o).filter(x => x[3] !== 'ease'), // the answers given (core.js startEvents)
    i = c => CHOICE.opts.findIndex(x => x[0] === c),
    a = h[h.length - 2],
    b = h[h.length - 1];
  if (!a || !b || b[3] !== 'fallback') return false;
  return d === (i(b[0]) > i(a[0]) ? 'lo' : 'hi');
};
// Marked when shown, so it never comes again even if left unanswered.
const startShown = d => {
  const o = startOf();
  if (o) store.set(startK(), {...o, v: null, fb: {...(o.fb || {}), [o.c + '-' + d]: [answersSoFar(), Date.now()]}});
};
// Another device's record (sync.js mergeSaved): the union of the two histories (core.js startUnion: the latest answer,
// the ease in force on it, every earlier answer and ease kept with its time, so the replay keeps each one's prior; the
// window of the record that holds the current answer, on the same answer the later reset epoch then the longer window;
// the fallback cards shown on either). The questions planned ahead are dropped when the variables in force change.
// id: the subject whose record it is (each has its own, core.js startKey), the one on screen by default.
function startMerge(json, id = startS().id) {
  let r = null;
  try {
    r = JSON.parse(json || 'null');
  } catch (e) {}
  if (!r || typeof r !== 'object' || !startOpt(r.c)) return;
  const k = startKey(id),
    h = store.get(k, null),
    o = h && typeof h === 'object' && startOpt(h.c) ? h : null,
    m = savedJoin(k, o, r), // core.js SAVED_MERGE start: the rule of every merge of two records
    before = o && startEff(o);
  if (!m) return;
  store.set(k, m);
  if (id === startS().id && (!o || before !== startEff(m)) && typeof dropPlans === 'function') dropPlans();
}
// The question waiting on its card (quiz.js startAskShow) answered on another device: the quiz goes on. Called by
// sync.js mergeSaved once every record is merged (never from startMerge, which runs before the progress and cards are).
function startResume() {
  if (startOf()) document.querySelectorAll('.unlock.startq:not(.basicsq)').forEach(d => d.ulDone && d.ulDone());
}
// Opening held while the player does clearly worse than expected (docs/LEARNING.md "First meeting with a genus", "Held
// while the player falls behind"; Pierre's words: docs/decisions/2026-11-18-decisions-from-app-comments.md). A CUSUM
// (Page 1954) of how far the answers fall below the success the game expected (each answer's full prediction, e with its
// format offset: holdRead, below; the logged e alone before the script of HOLD_SHEET), less INTRO.SLACK an
// answer, never below 0: a run of misses adds up however long it lasts, and right answers pay the debt back by what they
// beat the expectation by. No new card while it is INTRO.HOLD or more. SLACK keeps a player the game slightly overrates
// from being held for good. Kept on the device (reefid-hold) across visits and, for a signed-in player, rebuilt by the
// sheet from all their answers (holdSync, below); cleared with the progress. Comeback questions count with the
// expectation they really had (logged |c); old gentle-restart answers (logged |w) are left out.
const HOLDK = () => sDev('hold'); // reefid-hold for corals (core.js subjDev)
let HOLDS = Number(store.get(HOLDK(), 0)) || 0;
const introHold = () => HOLDS >= INTRO.HOLD;
// Easier questions while the hold is on (docs/LEARNING.md "Decision log"): the ability the photos and the format (traps,
// single views) aim at is lowered by how far the sum h has gone past INTRO.HOLD, in logits: 0 at the threshold (no
// cliff), 1 for each answer's worth of misses beyond it. h is already in success units, the scale the Elo steps the
// ability on. Never on an exam question.
const holdEase = () => Math.min(0, INTRO.HOLD - HOLDS);
// slack: the allowance an answer (INTRO.SLACK for the hold; the comeback's CUSUM passes the rust a question repairs
// plus INTRO.SLACK).
const holdNext = (h, e, good, slack = INTRO.SLACK) =>
  Math.max(0, Math.round((h + (Number(e) || 0) - (good ? 1 : 0) - slack) * 1000) / 1000);
// The expectation the hold reads for an answer (REE-376; Pierre, 2026-12-02 07:28, «2 oui»): its full prediction, the
// logged e with its format offset (core.js holdE: a's e, m, ch and sc, the scoring record), as the sheet's hold_ reads
// each row, from the script that does so (HOLD_SHEET, rule D4); before, the logged e alone, as that script sums.
// v: the version of the script whose sum the answer joins (a reply's own v, holdSync), else the one last seen (sync.js
// sheetV; 0 without it: the logged e).
// An answer the player state scored with a format part of its own (its record's b) reads its e alone from the script of
// HOLD_STATE_SHEET (core.js holdE; REE-472), as that script sums; before, with the offset.
const holdFull = (v, N = HOLD_SHEET) => Number(v === undefined ? (typeof sheetV === 'function' ? sheetV() : 0) : v) >= N;
const holdRead = (a, v) => (holdFull(v) ? holdE(Number(a.e), a.m, a.ch, a.sc, holdFull(v, HOLD_STATE_SHEET)) : a.e);
// a: the answer (quiz.js answer's log entry) read by holdRead, or the expectation itself (a number, as read already).
function holdStep(a, good) {
  const e = a && typeof a === 'object' ? holdRead(a) : a;
  HOLDS = holdNext(HOLDS, e, good);
  store.set(HOLDK(), HOLDS);
  // The same sum since Open all, from 0, until the back card is answered (backDue, above). Each device counts its own
  // answers (the record goes with the progress; a newer decision replaces it).
  const o = store.get(INTRO.OFFER.KEY, null);
  if (o && o.open && !o.bk) store.set(INTRO.OFFER.KEY, {...o, h: holdNext(Number(o.h) || 0, e, good)});
}
// Synced: each load of the saved progress (sync.js mergeSaved) brings h, the same sum over every answer the sheet has
// logged for the player since their last reset (Code.gs hold_, |w answers left out); the answers of this device the
// sheet has not confirmed yet (log) are added on top, but an old gentle-restart answer (|w: core.js modeFlags). So the hold is the same on every device. Without h from the sheet,
// or not signed in: this device's own.
// ids: the answers the sheet counted lately (a send whose reply was lost stays in the log though the sheet has it; it is
// not added twice). v: the version of the script that sent h (sync.js holdAdopt: the reply's v): its sum reads the full
// prediction from HOLD_SHEET (holdRead), and so do the queued answers added to it.
function holdSync(h, log, ids, v) {
  if (typeof h !== 'number' || !isFinite(h)) return;
  const reset = store.get(sKey('reset'), '') || '',
    had = new Set(Array.isArray(ids) ? ids.map(String) : []);
  const x = (log || []).reduce(
    (t, a) => (a && !had.has(String(a.id)) && !modeFlags(a.m).w && String(a.t || '') > reset ? holdNext(t, holdRead(a, v), a.ok) : t),
    Math.max(0, h)
  );
  if (x !== HOLDS) {
    HOLDS = x;
    store.set(HOLDK(), HOLDS);
  }
}
// Comeback after a break (Pierre's rule: docs/LEARNING.md "Comeback after a break"). Time is used here and only here
// (rule L1): progress (s.pg), mastery (s.mx) and the ability (s.th) never decay with time.
// - Recall t days after a genus's last answer (s.at), FSRS's curve: R = (1 + F t / S)^C, S the stability in days.
// - Stability: from FSRS's S0 to S1, log-linear in x = sig(ability - genusDiff) (1 once learned), times G for each
//   further day the genus was answered right (s.dd: spaced days count, not answers in one sitting).
// - Rust: the right answers the break is expected to have cost, summed over the genera answered (rustOf). A comeback
//   starts at a new visit whose gap left rust.
// - Its questions (quiz.js planPhoto): genera answered right, the surest half until one is right, then the most rusted
//   half; the usual choices (trapsFor), photos aimed at ability + ln R; no card, duel or exam; logged |c.
// - It ends by the answers: a CUSUM like the hold's (holdNext), allowance the rust a question repairs plus INTRO.SLACK.
// - SESSION.GAP: a new visit starts after 30 minutes without an answer (the web-analytics session timeout), never at a
//   page load. From a new visit, and during a comeback, the first COMEBACK.FLOOR answers open no genus. Neither applies
//   with fewer than 2 genera answered right.
// Kept on the device (reefid-comeback: r rust, t time accounted, ok right answers in it, f the answer clock until which
// no genus opens, c and n the answer clock below); the times per genus (s.at; s.dd, s.dl: days answered right, the last
// one) are in the synced progress, the player's last answer in P[LEVEL].at.
const FSRS = {F: 19 / 81, C: -0.5, S0: 0.4, S1: 15.7, G: 2.5};
const SESSION = {GAP: 30 * 60000};
const COMEBACK = {
  get KEY() {
    return sDev('comeback'); // reefid-comeback for corals
  },
  FLOOR: 10
};
const DAY = 864e5;
const cbLoad = () =>
  (o =>
    o && typeof o === 'object'
      ? {
          r: +o.r || 0,
          t: +o.t || 0,
          ok: +o.ok || 0,
          f: +o.f || 0,
          ...(typeof o.c === 'number' && typeof o.n === 'number' ? {c: o.c, n: o.n} : {})
        }
      : {r: 0, t: 0, ok: 0, f: 0})(store.get(COMEBACK.KEY, null));
let CB = cbLoad();
const cbSave = () => store.set(COMEBACK.KEY, CB);
// The answer clock (rule D9; docs/reviews/2026-11-09-level-count-checkpoints.md, "answers since an event"): the answers
// counted on this device since the progress began, never going down. It moves up with the level's answer count
// (answersSoFar: an answer, another device's answers merged in) and stays where it is when that count goes down (the
// answer log's count replacing one that counted answers twice, rule D9), so a checkpoint kept on the clock counts the
// answers given since it whatever the count does: a card's mark (introMark), the comeback's floor (CB.f), an exam's
// last question (quiz.js ex.at), a surprise card (quiz.js winkShow), the prompts' spacing (quiz.js promptMark,
// pulseAsk), the "Not now" of a part opened by choice (app.js openNo, openOf). It starts at the count, so a checkpoint kept at the count before it is a clock value too, and it is kept
// with the comeback's record (c the clock, n the count it last saw): it starts over with the progress (introReset)
// and at sign-out with it. Thresholds on the count itself (OPEN.STUCK_FROM, CHOICE.ASK, WINK.AT, PULSE.FIRST) read the
// count, which rule D9 lets move.
// A clock that starts (a new device, a sign-in, a reset) starts at the latest synced mark if that is ahead of the count
// (clockMarks).
function tally() {
  const a = answersSoFar();
  if (typeof CB.c === 'number' && typeof CB.n === 'number') {
    if (a === CB.n) return CB.c;
    if (a > CB.n) CB.c += a - CB.n;
    CB.n = a;
  } else [CB.c, CB.n] = [Math.max(a, clockMarks()), a];
  cbSave();
  return CB.c;
}
// The latest mark another device of the account may have kept on its own clock and synced here: an exam's last question
// (s.ex.at, in the progress), a card's (introMark), a surprise card shown (quiz.js winkSeen), the last "Not now" to a
// part opened by choice (Q[k + 'A'], app.js openNo: synced with the choice, sync.js mergeSubject). Once a count has gone down
// (rule D9) two devices' clocks can differ by the doubles each counted (a new device's starts at the log's count), so a
// mark from a device ahead would hold a gap back here by the difference (Codex, #1497).
function clockMarks() {
  let m = 0;
  const up = x => typeof x === 'number' && isFinite(x) && x > m && (m = x);
  Object.keys(typeof P === 'object' && P ? P : {}).forEach(n => n !== LEVEL && P[n] && P[n].ex && up(P[n].ex.at));
  // the ultimate exam's last answer or failure (ux.at: ultAnswer), whose wait counts on the clock
  if (typeof P === 'object' && P && P[LEVEL] && P[LEVEL].ux) up(P[LEVEL].ux.at);
  if (typeof introMap === 'function') Object.values(introMap()).forEach(e => Array.isArray(e) && up(introMark(e)));
  if (typeof winkSeen === 'function') Object.values(winkSeen()).forEach(up);
  if (typeof opensNow === 'function' && typeof Q === 'object' && Q) opensNow().forEach(S => up(Q[S.k + 'A']));
  return m;
}
// After a sync brought other devices' marks in (sync.js mergeSubject): the clock moves up to the latest of them when it is
// behind (as a Lamport clock), so no synced mark is ahead of it; a mark of this device's is then due as much sooner.
function clockSync() {
  const c = tally(),
    m = clockMarks();
  if (m > c) ((CB.c = m), cbSave());
  return CB.c;
}
const recallOf = (days, S) => (1 + (FSRS.F * Math.max(0, days)) / S) ** FSRS.C;
// The local calendar day of a time (days answered right, s.dd).
const dayNo = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / DAY);
function stability(n) {
  const s = P[n] || {},
    x = s.mx ? 1 : sig(ability(n) - genusDiff(n));
  return FSRS.S0 * (FSRS.S1 / FSRS.S0) ** x * FSRS.G ** Math.max(0, (s.dd || 1) - 1);
}
// The player's last answer (P[LEVEL].at, synced); progress saved before it existed: the last answer of this subject in
// the log kept on the device, if any (core.js subjEntries: every subject's answers are logged).
const lastAt = () => {
  const a = (P[LEVEL] || {}).at;
  if (a) return a;
  let L = [];
  try {
    L = subjEntries(
      (typeof SYNC !== 'undefined' && SYNC && SYNC.log) ||
        (typeof LOG0 !== 'undefined' && (typeof keptGet === 'function' ? keptGet(LOG0, []) : store.get(LOG0, []))) || // read only
        [],
      SUBJ.id
    );
  } catch (e) {}
  return (L.length && Date.parse(L[L.length - 1].t)) || 0;
};
// Recall of genus n at time t (a genus with no time of its own: the player's last answer). stab: its stability (rustAdd
// reads it once for two times).
const recallAt = (n, t = Date.now(), last = lastAt(), stab = stability) => {
  const a = (P[n] || {}).at || last;
  return a && t > a ? recallOf((t - a) / DAY, stab(n)) : 1;
};
// o: the aim's offset for 4 choices (aimOff(4)), read once by a loop with nothing written during it.
const rustOf = (R, o = aimOff(4)) => (1 - 1 / 4) * (1 - R) * sig(o - Math.log(R));
// The rust the genera A gathered from time `from` to `now` (rustNow): each one's stability and the aim read once, the sum
// as it always was (in A's order, each genus's two terms in turn). Reads the clock, so never a view.
const rustAdd = (A, from, now, last) => {
  const o = aimOff(4);
  return A.reduce((t, n) => {
    let S;
    const st = () => (S === undefined ? (S = stability(n)) : S);
    return t + rustOf(recallAt(n, now, last, st), o) - rustOf(recallAt(n, from, last, st), o);
  }, 0);
};
// Outside a visit and a comeback the rust is not counted (rustNow). The genus difficulties its sum would read are still
// made (genusDiff), so the memo (GDIFF) holds what the sum would leave in it. Its values do not depend on it: the memo
// follows the data version (genusDiff). The units: those asked whose recall a stability reads (a time of their own or the
// player's last answer, before now), not learned.
const rustSkip = (now, last) =>
  cbPlay().forEach(n => {
    const s = P[n] || {},
      a = s.at || last;
    if ((s.ok || s.ko) && a && now > a && !s.mx && !(typeof GDIFF === 'object' && n in GDIFF)) genusDiff(n);
  });
// The genera in play (the slate, and the bonus genera when the player has them on): those a comeback measures and asks.
// A unit closed (a live game's answers before its card, model.js introLive; One at a time) is neither: its answers do not
// start a comeback, whose floor would hold back the first cards while no unit is open (rule L4).
// In the app, both are views of the state version (app.js stateView): the comeback asks them several times an answer.
const cbPlayCalc = () => [...slateGenera(), ...bonusList()].filter(n => !closed(n));
const cbGeneraCalc = () => cbPlay().filter(n => (P[n] || {}).ok > 0);
const cbPlay = typeof stateView === 'function' ? stateView('cbPlay', cbPlayCalc) : cbPlayCalc;
const cbGenera = typeof stateView === 'function' ? stateView('cbGenera', cbGeneraCalc) : cbGeneraCalc;
// Brings the comeback up to now (when a question is planned or answered): a new visit sets the floor, and the rust of
// its gap starts a comeback; a gap during a comeback adds to it.
// Returns true when a new visit starts here (a gap of SESSION.GAP or more since the last answer): questions planned or
// shown before it were planned on the old recall.
function rustNow(now = Date.now()) {
  const last = lastAt();
  if (!last || now <= last) return false;
  if (cbGenera().length < 2) {
    if (CB.r || CB.f) ((CB = {...CB, r: 0, t: now, ok: 0, f: 0}), cbSave()); // the answer clock (c, n) goes on
    return false;
  }
  const on = CB.r > 0,
    from = on ? Math.max(last, CB.t) : last,
    floor = () => (CB.f = Math.max(CB.f, tally() + COMEBACK.FLOOR));
  const visit = now - last >= SESSION.GAP;
  if (visit) floor();
  // The rust counts only in a comeback or at a new visit; any other answer reads none of it (rustSkip).
  if (now > from && (on || visit)) {
    const add = rustAdd(cbPlay().filter(asked), from, now, last);
    if (on) CB.r += add;
    else if (add > 0) {
      CB.r = add;
      CB.ok = 0;
      floor();
    }
  } else if (now > from) rustSkip(now, last);
  CB.t = now;
  cbSave();
  return visit;
}
// No genus opens (card, open-all or bonus genera offer) during the floor of a visit or a comeback (on the answer clock).
const noOpen = () => CB.r > 0 || tally() < CB.f;
// The genera a comeback question is drawn from, or null when no comeback runs: genera answered right, the surest half
// until one is right in this comeback, then the most rusted half. Fewer than 2: no comeback.
function comebackOf(met) {
  if (!(CB.r > 0)) return null;
  const L = met.filter(n => (P[n] || {}).ok > 0);
  if (L.length < 2) {
    CB.r = 0;
    cbSave();
    return null;
  }
  const now = Date.now(),
    last = lastAt(),
    R = Object.fromEntries(L.map(n => [n, recallAt(n, now, last)])),
    h = Math.ceil(L.length / 2);
  L.sort((a, b) => R[b] - R[a]);
  return CB.ok ? L.slice(-h) : L.slice(0, h);
}
// A comeback answer: right or wrong against the recall-adjusted chance p (R the genus's recall, th its ability, d the
// photo's difficulty, k the plausible choices); l = the rust it repairs. The allowance an answer is l plus INTRO.SLACK
// (docs/LEARNING.md "The comeback's tolerance"), so a player slightly below expectation does not stay in it for good.
function comebackStep(R, th, d, k, good) {
  const x = (1 - 1 / k) * sig(th - d),
    p = 1 / k + x * R;
  if (good) CB.ok++;
  CB.r = holdNext(CB.r, p, good, x * (1 - R) + INTRO.SLACK);
  cbSave();
}
// The times an answer leaves in the progress: the genus's last answer and days answered right, the player's last answer.
// now: when it was given (a live answer recorded later, quiz.js recordAnswer at); a later answer's time is kept, so an
// answer recorded late never reads as given after a card shown since (askedOpen).
function answeredAt(s, good, now = Date.now()) {
  s.at = Math.max(Number(s.at) || 0, now);
  // A day counts once, and only after the last one counted: an answer recorded late on an earlier day neither counts
  // it again nor moves the last day back (Codex review #1234).
  const d = dayNo(now);
  if (good && !(s.dl >= d)) {
    s.dd = (s.dd || 0) + 1;
    s.dl = d;
  }
  if (P[LEVEL]) P[LEVEL].at = Math.max(Number(P[LEVEL].at) || 0, now);
  if (typeof stateBump === 'function') stateBump('rec'); // the records: an input of the views (app.js)
}
// DRAWN: the list the last draw weighed and each unit's reach in it, which the shadow's shortlist reads again (shadowDraw).
let DRAWN = null;
function weighted(list) {
  // The draw's data read once for the loop (drawPhotos.fn: nothing is written during it); the rank share (SHARE).
  const dp = typeof drawPhotos.fn === 'function' ? drawPhotos.fn() : drawPhotos,
    rc = new Map(),
    w = shareW(
      list,
      list.map(n => weight(n, dp, rc))
    );
  DRAWN = {list, rc};
  const t = w.reduce((a, x) => a + x, 0);
  let r = Math.random() * t;
  for (let i = 0; i < list.length; i++) {
    r -= w[i];
    if (r <= 0) return list[i];
  }
  return list[list.length - 1];
}
// draw: the photo quiz's progressive path (weighted); the custom quiz draws among its selection with customDraw.
function nextTarget(list, draw = weighted) {
  let n,
    k = 0;
  do {
    n = draw(list);
  } while (n === last && list.length > 1 && ++k < 10);
  last = n;
  lastQs = [...lastQs, n].slice(-4);
  return n;
}
// Question selection in shadow (docs/LEARNING.md "Selection in shadow"; docs/reviews/2026-12-02-selection-record-design.md).
// On each ordinary draw the device also computes what two candidate selectors would have chosen among the same offers, and
// the chance of the question served, and keeps them in a record on the question (quiz.js planPhoto): the soft reach weight
// (selector A) and the bracket around the aim (selector B). Nothing is served from it: the selectors read the player's state
// and the draw's views, write nothing (no seen mark, no lastQs, no queue, no key), and draw their random numbers from a
// generator of their own, so the served sequence on a seed is the same with SHADOW on or off. SHADOW 0 turns it off.
// SEL_V: the selection policy version, raised by one whenever the served policy or a shadow selector changes (each
// version's line: docs/LEARNING.md "Selection in shadow"). 5: the served rule reads the prediction the answer is scored
// with (planP, REE-436); 6, the value draw serves (SERVE 2).
const SHADOW = 1;
// SERVE: the rule that serves the photo quiz's questions. 0 today's baseline rule, 1 the bracket (below: "The bracket"),
// 2 the value draw on the offers over the whole tree (valueDraw; quiz.js planValue; docs/LEARNING.md "The value draw
// served"; REE-492), built switched off. Declared before SEL_V, which reads it: the version moves only where the value
// draw serves, so with SERVE 1 every record and every seeded number is the bracket's.
const SERVE = 1;
const SEL_V = SERVE === 2 ? 6 : 5;
// SHADOW_K: the units shortlisted (the served unit comes on top); SHADOW_OBS: the observations offered at random on each,
// beside its easiest and hardest question; SHADOW_BAND: the half-width of B's band around the aim, SHADOW_WIDE the half-width
// of the band B looks in before it falls back to the hard, easy and gap cases. Starting values, changed only on the real log.
const SHADOW_K = 6;
const SHADOW_OBS = 2;
const SHADOW_BAND = 0.1;
const SHADOW_WIDE = 0.2;
// The full prediction of a question: its plausible choices k (the guess rate 1 / k; Infinity typed, none), the recall R of a
// comeback, the player's ability th against the question's difficulty dm (photo, photo memory, mix-ups) with the format's
// offset df (core.js scoreAnswer's expectation, the format offset added: core.js holdE reads a logged row the same way).
const fullP = (th, dm, df = 0, k = 4, R = 1) => 1 / k + (1 - 1 / k) * R * sig(th - dm + df);
// A seeded generator (mulberry32) from a number; a number from a text (hash53).
const seededRng = seed => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const seedOf = text => parseInt(hash53(text).slice(0, 6), 36);
// The index drawn with a chance proportional to the weights w (uniform when none is positive).
const rngIdx = (w, rng) => {
  const t = w.reduce((a, x) => a + Math.max(0, x), 0);
  if (!(t > 0)) return Math.floor(rng() * w.length);
  let r = rng() * t;
  for (let i = 0; i < w.length; i++) if (w[i] > 0 && (r -= w[i]) <= 0) return i;
  return w.length - 1;
};
// The pool's stamp (the record's pl): 8 characters of a hash of the sorted units the ordinary draw may choose from after the
// player's settings (app.js pool), kept per list (the pool is one array until the state version moves).
const POOLSTAMPS = new WeakMap();
const poolStamp = play => {
  if (!POOLSTAMPS.has(play))
    POOLSTAMPS.set(
      play,
      hash53([...play].sort().join('\n'))
        .slice(-8)
        .padStart(8, '0')
    );
  return POOLSTAMPS.get(play);
};
// The aim both selectors read: T, the aim at the player's level (aimP), and T', which the opening hold's ease moves up on
// log-odds, to T + SHADOW_BAND at most (eased: only then is it recorded as the temporary aim).
const shadowAim = () => {
  const T = aimP(),
    e = holdEase();
  return e < 0 ? {T, Tp: Math.min(T + SHADOW_BAND, sig(Math.log(T / (1 - T)) - e)), eased: true} : {T, Tp: T, eased: false};
};
// The chance an offer would have: unit n at ability th, question q ({d, sd, ph}), k plausible choices, format offset df. The
// offer predictor is fullP with the personal mix-up cost 0 (a candidate has no choices drawn yet, and that cost depends on
// them: confTerm), every other term the scorer's. x is the logit the aim is compared on (shadowOffers, aimLogit).
const shadowOffer = (n, th, q, k, df, srv = false) => {
  const dm = q.d + famOf(n, q.ph);
  return {n, p: fullP(th, dm, df, k), x: th - dm + df, g: 1 / k, sd: q.sd, srv};
};
// The logit of the aim T in an offer's format: the chance T is 1/k + (1 - 1/k) sig(x).
const aimLogit = (T, g) => {
  const y = (Math.min(0.999, Math.max(g + 0.001, T)) - g) / (1 - g);
  return Math.log(y / (1 - y));
};
// The offers of unit n, up to 2 + SHADOW_OBS complete questions, as shown: its easiest (lo), its hardest and SHADOW_OBS
// observations drawn at random (shadowQs), each in the format the schedule gives the unit at its ability (as reachOf): 2
// plausible choices while it gets fewer than 2 traps, else 4. dp: drawPhotos, or its lookup for a loop.
const shadowOffers = (n, dp, rng) => {
  const D = dp(n),
    S = D && D.sq;
  if (!S || !D.lo) return [];
  const th = ability(n),
    few = formatAt(th)[0] < 2,
    k = few ? 2 : 4,
    df = fmtOff(pfmt(), few ? 'k2' : 'k4'),
    rest = S.oq.map((x, i) => i),
    qs = [D.lo, S.hi];
  for (let i = 0; i < SHADOW_OBS && rest.length; i++) qs.push(S.oq[rest.splice(Math.floor(rng() * rest.length), 1)[0]]);
  return qs.map(q => shadowOffer(n, th, q, k, df));
};
// The units the offers come from: up to SHADOW_K of the draw's units, drawn without replacement with a chance proportional
// to their reach after the rank share (shareW), the units at their exam left out (they have no reach in rc), and the served
// unit t on top whatever the draw gave it.
const shadowUnits = (list, t, rc, rng) => {
  const L = list.filter(n => rc.has(n)),
    w = shareW(
      L,
      L.map(n => rc.get(n))
    ),
    out = [];
  for (let i = 0; i < SHADOW_K && L.length; i++) {
    const j = rngIdx(w, rng);
    out.push(L[j]);
    L.splice(j, 1);
    w.splice(j, 1);
  }
  return out.includes(t) ? out : [...out, t];
};
// What a unit weighs in both selectors beyond its offers' chances: the lift of a unit with few answers m, 1 + 1 / sqrt(1 +
// m), and the hold-back of a unit asked in the last four questions (last4: lastQs as the draw found it, before the served
// choice), as weight does.
const shadowUnitW = (n, last4) => {
  const s = P[n] || {},
    m = (s.ok || 0) + (s.ko || 0);
  return (1 + 1 / Math.sqrt(1 + m)) * (last4.includes(n) ? 0.1 : 1);
};
// Selector A, the soft reach weight: an offer weighs the photo draw's targeting weight exp(-z^2 / 2), z its distance from the
// aim T' in logits over its width, on both sides; a unit weighs its best offer times shadowUnitW; a unit is drawn by that
// weight, then its offer by its own. ow: each offer's weight, units and uw: the units and their weights.
const selectA = (offers, Tp, last4, rng) => {
  const ow = offers.map(o => Math.exp(-(((o.x - aimLogit(Tp, o.g)) / o.sd) ** 2) / 2)),
    units = [...new Set(offers.map(o => o.n))],
    uw = units.map(n => Math.max(...ow.filter((x, i) => offers[i].n === n)) * shadowUnitW(n, last4)),
    n = units[rngIdx(uw, rng)],
    mine = offers.map((o, i) => i).filter(i => offers[i].n === n);
  return {
    offer:
      offers[
        mine[
          rngIdx(
            mine.map(i => ow[i]),
            rng
          )
        ]
      ],
    ow,
    units,
    uw
  };
};
// Selector B, the bracket: among the offers within T +- SHADOW_BAND, one below T' (L) and one at or above it (H) are drawn,
// each by shadowUnitW, and H is taken with the chance (T' - pL) / (pH - pL), else L, so the expected chance is T'. When the
// band cannot bracket, fb says why and the offer is: one (one side only) the closest to T' on it; near (none in the band,
// some within SHADOW_WIDE of T) the closest to T'; with none there, hard (all below) the likeliest, easy (all above) the
// least likely, gap (extremes on both sides, never paired) the likeliest, the safer. The sample is bounded, so these say
// "none among the offers sampled".
const selectB = (offers, T, Tp, last4, rng) => {
  const within = h => offers.filter(o => Math.abs(o.p - T) <= h + 1e-9),
    // the closest to T' among L, ties at random
    closest = L => {
      const d = L.map(o => Math.abs(o.p - Tp)),
        m = Math.min(...d),
        tie = L.filter((o, i) => d[i] <= m + 1e-12);
      return tie[Math.floor(rng() * tie.length)];
    },
    band = within(SHADOW_BAND),
    lows = band.filter(o => o.p < Tp),
    highs = band.filter(o => o.p >= Tp);
  if (lows.length && highs.length) {
    const L =
        lows[
          rngIdx(
            lows.map(o => shadowUnitW(o.n, last4)),
            rng
          )
        ],
      H =
        highs[
          rngIdx(
            highs.map(o => shadowUnitW(o.n, last4)),
            rng
          )
        ],
      ph = (Tp - L.p) / (H.p - L.p);
    return {offer: rng() < ph ? H : L, fb: '', mix: {L, H, ph}};
  }
  if (lows.length || highs.length) return {offer: closest(lows.length ? lows : highs), fb: 'one'};
  const wide = within(SHADOW_WIDE);
  if (wide.length) return {offer: closest(wide), fb: 'near'};
  const below = offers.filter(o => o.p < T),
    above = offers.filter(o => o.p > T),
    safe = offers.reduce((a, o) => (o.p > a.p ? o : a)),
    risky = offers.reduce((a, o) => (o.p < a.p ? o : a));
  return below.length && above.length ? {offer: safe, fb: 'gap'} : below.length ? {offer: safe, fb: 'hard'} : {offer: risky, fb: 'easy'};
};
// The question served, as the scorer will see it, from the planned one: the unit t asked, its choices chs (none typed), the
// plausible choices k (Infinity typed) and the photos shown. pp: its full prediction (every term of the scorer's expectation,
// the format offset added); po: the offer predictor's (the same with the mix-up cost 0), th and d (photo and memory) its
// terms, df the format's offset. scoreInputs builds the scorer's inputs, so a term is never counted twice. mq: the mode the
// answer will be logged with, for its format's offset (core.js fmtOf; the ordinary draw's by default); R: a comeback's recall.
const plannedP = (t, chs, k, typed, shown, mq = 'quiz' + (k < 4 ? '|k' + k : '') + (typed ? '|t' : ''), R = 1) => {
  const x = scoreInputs(
      {t, c: t, ok: true, k, chs, seen: shown, unseen: null, fx: null, R, Rc: 1, mq, timed: false},
      {unit: GX, single: PICKD.SINGLE, photoDiff, famOf, confTerm, pgLook, startP, genusDiff, photoTimeQ: () => 0, pfmt}
    ),
    th = ability(t),
    d = x.d0 + x.fam;
  return {pp: fullP(th, d + x.cf, x.df, k, x.R), po: fullP(th, d, x.df, k, x.R), th, d, df: x.df, cf: x.cf, k, R: x.R};
};
// plannedP's reply for another offer of a question already planned (a: its reply for the first offer): the same unit,
// choices, format and recall on the photos shown, so only the photos' terms are read again, the scorer's own (core.js
// scoreInputs d0 and fam, rounded as scoreIn rounds them). plannedP gives the same numbers for it, at more reads.
const offerP = (t, a, shown) => {
  const d0 = (shown.length === 1 ? PICKD.SINGLE : 0) + shown.reduce((s, p) => s + photoDiff(t, p), 0) / Math.max(1, shown.length),
    d = Math.round(d0 * 1000) / 1000 + Math.round((famOf(t, shown) || 0) * 1000) / 1000;
  return {...a, d, pp: fullP(a.th, d + a.cf, a.df, a.k, a.R), po: fullP(a.th, d, a.df, a.k, a.R)};
};
// The planned chance of a question (SEL_V 5; REE-436, the status review's drift D1): the prediction its answer will be
// scored with, so the bracket aims with the scorer's own number. While the subject's state is on and its model served
// (stateM), the player state's chance (offerChance: core.js statePredict on the scorer's own inputs), {pp}; otherwise
// today's full prediction (plannedP's reply, with the terms the shadow and offerP read). Before it the bracket read plannedP
// while the state scored: a gap whose sign followed the format (docs/reviews/2026-12-10-bracket-real-log.md section 4).
// Arguments as plannedP's; M the model (stateM's).
const planP = (t, chs, k, typed, shown, mq = 'quiz' + (k < 4 ? '|k' + k : '') + (typed ? '|t' : ''), R = 1, M = stateM()) =>
  M
    ? {pp: offerChance({t, chs: typed ? [] : chs, k: typed ? Infinity : k, shown, mq}, M, startEff(startOf()) || '', R).p}
    : plannedP(t, chs, k, typed, shown, mq, R);
// The selection record (core.js SEL_KEYS, selCheck; docs/reviews/2026-12-02-selection-record-design.md section 2.1), its keys
// in their order: v the policy version, t the aim, ta the temporary aim, r the route, pp the planned prediction, pd the
// prediction as scored, wa an Again's waiting age, sa and sb the selectors' choices [unit, chance], fb B's fallback, pl the
// pool's stamp; from the bracket served (quiz.js brkServe): of its offers' chances (tb, the target off the aim, is no
// longer sent since the running balance was cut; the sheet still keeps it),
// bf why it could not bracket, s0 and r0 what the baseline rule would have served. A key with no value is left out.
const selRec = o => Object.fromEntries(SEL_KEYS.filter(k => o[k] !== undefined && o[k] !== '').map(k => [k, o[k]]));
const r2 = x => Math.round(x * 100) / 100;
// The shadow of one ordinary draw (quiz.js planPhoto): t the unit served, list the units the draw chose among (the list
// nextTarget got), play the units in play (app.js pool), at the answers count the question shows at, last4 lastQs before the
// served choice, shown, chs, k, typed the served question's photos, choices, plausible choices and format. null when off.
// {rec, po, ...}: the record (route draw) and the served offer's chance, and for a test the offers and each selector's reply.
// The shortlist reads the reach the draw just computed (DRAWN), else computes it; the random numbers are seeded from the
// answers count and the served unit.
function shadowDraw({t, list, play, at, last4, shown, chs, k, typed, pl = null}) {
  if (!SHADOW || !shown.length) return null;
  const dp = typeof drawPhotos.fn === 'function' ? drawPhotos.fn() : drawPhotos,
    rc = DRAWN && DRAWN.list === list ? DRAWN.rc : list.reduce((m, n) => (weight(n, dp, m), m), new Map()),
    rng = seededRng(seedOf(`${SUBJ.id}|${at}|${t}|${SEL_V}`)),
    {T, Tp, eased} = shadowAim(),
    // pl: the served question's planned chance when the bracket already read it (quiz.js brkServe), else planP's: the
    // record's pp. The selectors are unchanged: they compare today's offer predictor (plannedP's po and its terms) across
    // units, so a planned chance from the state (no po) is read again by plannedP for them.
    pc = pl || planP(t, chs, k, typed, shown),
    sv = typeof pc.po === 'number' ? pc : plannedP(t, chs, k, typed, shown),
    served = {
      n: t,
      p: sv.po,
      x: sv.th - sv.d + sv.df,
      g: 1 / k,
      sd: shown.reduce((a, p) => a + calSd(p), 0) / shown.length,
      srv: true
    },
    offers = [...shadowUnits(list, t, rc, rng).flatMap(n => shadowOffers(n, dp, rng)), served],
    A = selectA(offers, Tp, last4, rng),
    B = selectB(offers, T, Tp, last4, rng),
    rec = selRec({
      v: SEL_V,
      t: r2(T),
      ta: eased ? r2(Tp) : undefined,
      r: 'draw',
      pp: r2(pc.pp),
      sa: [A.offer.n, r2(A.offer.p)],
      sb: [B.offer.n, r2(B.offer.p)],
      fb: B.fb,
      pl: poolStamp(play)
    });
  return {rec, po: sv.po, offers, A, B};
}
// The bracket, the rule served (docs/LEARNING.md "The bracket"; the decision: docs/decisions/2026-12-07-bracket-served.md).
// A question of the photo quiz's ordinary draw, an Again or a duel slipped in is built as several complete offers (the same
// unit, format and choices, each on another observation: photoSet alt), each with its planned chance (planP: the prediction
// its answer will be scored with, the state's while it is on; SEL_V 5); the one served is chosen so that its expected
// chance is the aim, question by question. Offers whose chances are equal (a model with no part for the photo or the
// specimen: today's fish and sea slugs) leave nothing to pick: the first, the photo draw's own, is served:
// - the target Ts is the aim in force (shadowAim's T', the opening hold's ease in it), per question: nothing is carried
//   from one question to the next (bracketAim). A running balance was cut under rule W27 (Codex's third finding on it):
//   a planned question dropped or redrawn could leave its count behind;
// - among the offers within SHADOW_BAND of T, the nearest below Ts (L) and the nearest at or above it (H) are mixed, H with
//   the chance (Ts - pL) / (pH - pL), so the expected chance is Ts (bracketPick); with one side only, the nearest to Ts on
//   it (fb one);
// - with no offer in the band, the likeliest is served when all are too hard (fb hard) or the offers lie on both sides
//   (gap), the least likely when all are too easy (easy); but an Again or a duel whose offers are all too hard is not
//   served (bracketServes; quiz.js planPhoto: the Again waits in its queue, as a pair out of reach does). The unit of the
//   ordinary draw is the draw's (weight, with its soft reach), so a unit out of reach is still asked now and then, under
//   the aim, and its record says so (bf). An Again or a duel is built through photoSet as any question (its reserved
//   photos taken back included) and judged on its built offers: no preflight (cut under rule W27, its second finding).
// SERVE 0 serves today's rule again (the frozen baseline: one draw a question, the Again and the duel served as proposed);
// with SERVE 1 the record keeps what that rule would have served on the same proposals (s0, r0). SERVE is declared with
// SEL_V, above; with SERVE 2 the bracket serves only where the value draw has no offer (quiz.js planPhoto).
const bracketOn = () => !!SERVE;
// Whether the value draw serves the photo quiz's questions (SERVE 2): quiz.js planPhoto, answer.
const valueOn = () => SERVE === 2;
// The aim the bracket reads: T, T' and eased as shadowAim's, Ts the target of this question: the aim in force.
const bracketAim = () => {
  const A = shadowAim();
  return {...A, Ts: A.Tp};
};
// The offer served among the chances ps: {i: its index, fb: '' in a bracket, else why not, ph: H's chance in a bracket, L
// and H the two offers it mixes}.
// rnd: the game's random numbers (one read, in a bracket only). One pass, plain reads: it runs on every question.
const bracketPick = (ps, T, Ts, rnd = Math.random) => {
  // L, H: the nearest offer in the band below Ts, and at or above it; top, low: the likeliest and the least likely of all
  let L = -1,
    H = -1,
    top = 0,
    low = 0,
    below = false,
    above = false;
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    if (p > ps[top]) top = i;
    if (p < ps[low]) low = i;
    if (p < T) below = true;
    else if (p > T) above = true;
    if (Math.abs(p - T) > SHADOW_BAND + 1e-9) continue;
    if (p < Ts) {
      if (L < 0 || p > ps[L]) L = i;
    } else if (H < 0 || p < ps[H]) H = i;
  }
  if (L >= 0 && H >= 0) {
    const ph = (Ts - ps[L]) / (ps[H] - ps[L]);
    return {i: rnd() < ph ? H : L, fb: '', ph, L, H};
  }
  if (L >= 0 || H >= 0) return {i: L >= 0 ? L : H, fb: 'one'};
  return below && above ? {i: top, fb: 'gap'} : below ? {i: top, fb: 'hard'} : {i: low, fb: 'easy'};
};
// Each of n offers' chance to be served given the set, from the pick pk (bracketPick): in a bracket, H's ph and L's 1 - ph;
// otherwise 1 for the offer picked, which no random number chose. The record's sv.
const servedChances = (n, pk) => {
  const sv = new Array(n).fill(0);
  if (pk.fb === '') {
    sv[pk.H] = pk.ph;
    sv[pk.L] = 1 - pk.ph;
  } else sv[pk.i] = 1;
  return sv;
};
// Whether an Again or a duel is served on its pick: unless all its offers are under the band (fb hard), the case the
// bracket is there for. One whose offers are all above the band is served as the ordinary draw would serve it (the least
// likely, fb easy; the likeliest of a gap): a contrast question too easy for the band is no question under the aim.
const bracketServes = pk => pk.fb !== 'hard';
// What a look-alike pair weighs in the duel slipped into the photo quiz under the bracket (quiz.js duelPick): its two
// units' draw weights, times the pair's confusion score for this player (confOf: everyone's mix-up rate on the pair as the
// prior, the player's own answers on it on top), in place of the baseline's steps of 3, 2 and 1.
// For one draw over many pairs, with nothing written during it: each unit's weight read once, the pairs' pooled scores
// through one read of their views (pooledConfFn).
const pairWorthFn = () => {
  const dp = typeof drawPhotos.fn === 'function' ? drawPhotos.fn() : drawPhotos,
    pc = pooledConfFn(),
    W = new Map(),
    w = n => (W.has(n) ? W.get(n) : W.set(n, weight(n, dp)).get(n));
  return (a, b) => (w(a) + w(b)) * confOf(a, b, pc);
};
// Complete offers over the whole tree, in shadow (docs/LEARNING.md "Offers over the whole tree"; the decision:
// docs/decisions/2026-12-09-whole-tree-offers-shadow.md; the reference model's synthesis, section 6.7). The value draw to
// come chooses among complete questions with no unit drawn first: O, a bounded
// set of complete offers sampled over the whole universe, each with the probability it was sampled with. This builds O on
// every photo-quiz question and logs it in the question's selection record (o: core.js offPack), beside what is served,
// which it never changes: nothing here is served, and it is made as the question is answered, before the answer moves
// anything (quiz.js answer), once an answer whatever the planner made and dropped.
// - The universe: every unit met and in play, at any rank (the units in play, app.js pool, that are ready: introReadyFn),
//   in every format today's builders make. Five strata (core.js OFF_S): n, four names with 0 to 3 look-alike traps (four
//   cells a unit); a, an Again, two names, for each side met of a pair the player has mixed up (P[a].conf), the other in
//   play and open, whenever the mix-up was (no queue, no spacing: when it is worth asking is the value's); d, a duel, two
//   names, for each side of a look-alike pair both met (the subject's pairs, app.js UNITS pairs, and the look-alikes from
//   the data, dataLooks); f, a Find the X, for each unit with tiles whose class has three more (quiz.js planFind's rule);
//   t, typed, every unit met. The gates of today's schedule (traps by ability, the typed share, the contrast queue's
//   spacing and chances) are not read: the prediction and the value say whether an offer is worth asking.
// - The sample: OFFER_M offers, shared out over the strata that have cells in turn (OFFER_S's order), each stratum's drawn
//   uniformly without replacement, so an offer of a stratum of N cells given m is sampled with the chance m / N; its
//   observation uniformly among its unit's (one photo of each shown view uniformly; a Find the X: one of its unit's
//   tiles). The random numbers are a generator of their own, seeded by the subject and the answers count, never the unit
//   served: nothing is drawn first. Today's builders read Math.random (distractors), so the game's own generator is set
//   aside while they run and given back as it was: the served sequence on a seed is the same with it on or off.
// - The chance: the player state's when the subject's state model is served (stateM: stateQuestion's inputs, the parts
//   read without moving them, the computed guess when the model carries it), with the variance of its logit; else today's
//   full prediction (plannedP's pp), with none. A comeback's recall when the question is one.
// OFFERS 0 turns it off. OFFER_V: the generator's version, raised whenever the universe, the sample or the chance changes:
// 1 (#1857); 2, the units in play sorted before anything is drawn (offerPlay), so the offers do not move with the pool's
// order and the record's pl (the sorted units' stamp) names the pool they read (the integrator's call, Codex on #1875);
// 3, where the value draw serves (SERVE 2), one 2-choice format: the Again's pairs are duel offers (offerCells; Pierre,
// 2026-12-11 14:51 Manila: «Le Again disparaît et le seul format qui reste c'est le duel»).
// OFFER_M and OFFER_S: starting values (the integrator's, labelled so).
const OFFERS = 1;
const OFFER_V = SERVE === 2 ? 3 : 2;
const OFFER_M = 8;
const OFFER_S = ['n', 'a', 'd', 'f', 't'];
// What the data alone says, kept per subject and data version (the pooled pairs' part per their reply), so a question
// reads each pair and unit once: pairs, the subject's look-alike pairs (app.js UNITS pairs); look, whether a pooled or
// seeded pair is a look-alike from the data (isDataLook, as dataLooks reads them); dl, each unit's seeded pairs; fx, each
// unit's class when a Find the X can ask it (quiz.js findRank, with tiles), else null; named, whether a pair is one
// label names on either side (choiceNames, as quiz.js duelPick), which is no duel and no Again; ck, each unit's label
// (choiceKeyFn) and tk, the labels of its own names (choiceKeys), as distractors reads them. Kept per IMR answer too.
let OFFER_DATA = null;
const offerData = () => {
  // the labels also read the player's IMR answer (a species named by its common name: choiceKeyFn), which the data
  // version does not follow
  const dv = typeof dataNow === 'function' ? dataNow() : 0,
    imr = (SUBJ.names || []).includes('cn') && typeof imrNow === 'function' && imrNow() ? 1 : 0;
  if (!OFFER_DATA || OFFER_DATA.dv !== dv || OFFER_DATA.id !== SUBJ.id || OFFER_DATA.imr !== imr) {
    const U = (typeof UNITS === 'object' && UNITS && UNITS[SUBJ.id]) || {},
      nm = new Map(),
      named = (a, b) => {
        const k = a < b ? a + '|' + b : b + '|' + a;
        return nm.has(k) ? nm.get(k) : nm.set(k, a === b || choiceNames(a, b) || choiceNames(b, a)).get(k);
      };
    OFFER_DATA = {
      dv,
      id: SUBJ.id,
      imr,
      ck: new Map(),
      tk: new Map(),
      nm,
      named,
      pairs: typeof U.pairs === 'function' ? U.pairs() : [],
      tiles: typeof U.tiles === 'function' && typeof findRank === 'function' ? U.tiles : null,
      pc: PCONF,
      look: new Map(),
      dl: new Map(),
      fx: new Map()
    };
  }
  const D = OFFER_DATA;
  if (D.pc !== PCONF) ((D.pc = PCONF), (D.look = new Map()), (D.pcm = new Map()));
  D.isLook = (k, a, b) => (D.look.has(k) ? D.look.get(k) : D.look.set(k, isDataLook(a, b) && !D.named(a, b)).get(k));
  return D;
};
// The duels' pairs among the units in play play: the subject's, and the look-alikes from the data (dataLooks(play)'s).
const offerDuels = (play, D) => {
  const inPlay = new Set(play),
    keys = new Set(Object.keys(PCONF)),
    out = D.pairs.slice();
  for (const a of play) (D.dl.has(a) ? D.dl.get(a) : offerDl(D, a)).forEach(k => keys.add(k));
  for (const k of keys) {
    const [a, b] = k.split('|');
    if (inPlay.has(a) && inPlay.has(b) && D.isLook(k, a, b)) out.push([a, b]);
  }
  return out;
};
// Unit a's seeded pairs (its record's dl), kept in the data's part D.
const offerDl = (D, a) =>
  D.dl.has(a)
    ? D.dl.get(a)
    : D.dl
        .set(
          a,
          ((GX(a) || {}).dl || []).map(b => (a < b ? a + '|' + b : b + '|' + a))
        )
        .get(a);
// Unit n's class when a Find the X can ask it (with tiles), else null, and then its label and its own names' labels, kept
// in D; kr, ck: rankKindFn's and choiceKeyFn's reads.
const offerFx = (D, n, kr, ck) => {
  if (!D.fx.has(n)) D.fx.set(n, findRank(n) && D.tiles(n).length ? kr(n) : null);
  if (D.fx.get(n) !== null) {
    if (!D.ck.has(n)) D.ck.set(n, ck(n));
    if (!D.tk.has(n)) D.tk.set(n, choiceKeys(n));
  }
  return D.fx.get(n);
};
// The data's part read ahead in idle time, as the draw's data is (app.js drawFillStep): unit n's seeded pairs and Find
// the X class and labels; with play, the units in play at the fill's end, their duels' pairs. So the first question after
// the data version moved finds them read; the values are the ones that question would read.
function offerWarm(n, play = null) {
  if (!OFFERS) return;
  const D = offerData();
  if (play) {
    // the label check of each duel's pair, and of each pair the player has mixed up so far (the Again's)
    offerDuels(play, D).forEach(([a, b]) => D.named(a, b));
    for (const a of play) for (const b of Object.keys((P[a] || {}).conf || {})) D.named(a, b);
    return;
  }
  offerDl(D, n);
  if (D.tiles) offerFx(D, n, rankKindFn(), choiceKeyFn());
}
// The universe of the units in play play: {units: those met, n: their name cells (4 a unit: units[i >> 2], i & 3 traps),
// a, d: [asked, other] a side each, f: the units a Find the X can ask (met, with tiles, three other labels of their
// class), fx: [unit, class] of the units met with tiles, t: the typed cells, ready: introReadyFn's read for this question}.
function offerCells(play) {
  const ready = introReadyFn(),
    D = offerData(),
    units = play.filter(n => ready(n)),
    met = new Set(units),
    inPlay = new Set(play),
    // the units in play closed again (introBack), read once a unit from one read of the intro map (as closed reads it)
    shut = new Map(),
    im = introMap(),
    // each pair once, then each side that may be asked: met, the other one open in play (an Again: again) or met (a duel);
    // a pair one label names on either side is none (offerData named, read only for a pair that may be asked)
    sides = (L, again) => {
      const seen = new Set(),
        out = [];
      for (const [a, b] of L) {
        if (a === b) continue;
        let ab = met.has(a),
          ba = met.has(b);
        if (again) {
          if (ab && !shut.has(b)) shut.set(b, !inPlay.has(b) || (im[b] || [])[3] === 'b');
          if (ba && !shut.has(a)) shut.set(a, !inPlay.has(a) || (im[a] || [])[3] === 'b');
          ab = ab && !shut.get(b);
          ba = ba && !shut.get(a);
        } else ((ab = ab && met.has(b)), (ba = ba && met.has(a)));
        const k = a < b ? a + '|' + b : b + '|' + a;
        if ((!ab && !ba) || seen.has(k)) continue;
        seen.add(k);
        if (D.nm.has(k) ? D.nm.get(k) : D.named(a, b)) continue;
        if (ab) out.push([a, b]);
        if (ba) out.push([b, a]);
      }
      return out;
    },
    mixed = [];
  for (const a of play) {
    const cf = (P[a] || {}).conf;
    if (cf) for (const b of Object.keys(cf)) if (cf[b] > 0) mixed.push([a, b]);
  }
  // Find the X: the units met with tiles, by class; a unit asks one when three other labels of its class can stand beside
  // it, as distractors leaves them (none of the names the unit itself carries, one unit a label: choiceKeys, choiceApart),
  // so the question has its four tiles (quiz.js planFind). cls: each class's labels and how many units carry each.
  const kr = D.tiles ? rankKindFn() : null,
    ck = D.tiles ? choiceKeyFn() : null,
    cls = new Map(),
    fx = [];
  for (const n of D.tiles ? units : []) {
    // read once a data version (offerFx; filled ahead in idle time: offerWarm)
    const k = D.fx.has(n) && (D.fx.get(n) === null || D.tk.has(n)) ? D.fx.get(n) : offerFx(D, n, kr, ck);
    if (k === null) continue;
    const L = cls.get(k) || cls.set(k, new Map()).get(k);
    L.set(D.ck.get(n), (L.get(D.ck.get(n)) || 0) + 1);
    fx.push([n, k]);
  }
  const f = fx.filter(([n, k]) => {
    const tk = D.tk.get(n),
      own = D.ck.get(n);
    let others = 0;
    for (const [l, c] of cls.get(k)) if (c - (l === own ? 1 : 0) > 0 && !tk.has(l)) others++;
    return others >= 3;
  });
  const a = sides(mixed, true),
    d = sides(offerDuels(play, D), false);
  // Where the value draw serves (OFFER_V 3), no Again: each side of a pair mixed up is a duel offer (a: none), once, as the
  // look-alike pairs' sides are, from the mix-up on and whenever it was; nothing schedules it after a miss.
  if (valueOn()) {
    const seen = new Set(d.map(x => x.join('>')));
    a.forEach(x => seen.has(x.join('>')) || (seen.add(x.join('>')), d.push(x)));
    a.length = 0;
  }
  return {
    units,
    n: units.length * 4,
    a,
    d,
    f: f.map(x => x[0]),
    fx,
    t: units,
    ready
  };
}
// The offers each stratum gives (OFFER_M in all, one a stratum in turn while it has cells left).
const offerAlloc = N => {
  const m = Object.fromEntries(OFFER_S.map(s => [s, 0]));
  for (let left = OFFER_M, moved = true; left > 0 && moved;) {
    moved = false;
    for (const s of OFFER_S)
      if (left > 0 && m[s] < N[s]) {
        m[s]++;
        left--;
        moved = true;
      }
  }
  return m;
};
// The observations of unit n a question can show, from its draw's data dp (drawPhotos: the reserve and the filters out):
// [{k: its key, o: {view: photos}, sv: the views it shows}], one with a shown view at least (shadowQs's rule); kept per
// draw's data.
const OFFER_OBS = new WeakMap();
const offerObs = (n, dp) => {
  if (OFFER_OBS.has(dp)) return OFFER_OBS.get(dp);
  const two = GX(n).levels === 2,
    sv = shownViews(two),
    m = new Map();
  for (const v of Object.keys(dp.pics))
    for (const p of dp.pics[v]) {
      const k = p.o || p.f,
        o = m.get(k) || {};
      (o[v] = o[v] || []).push(p);
      m.set(k, o);
    }
  const L = [];
  m.forEach((o, k) => {
    const s = sv.filter(v => o[v]);
    if (s.length) L.push({k, o, sv: s});
  });
  OFFER_OBS.set(dp, L);
  return L;
};
// One offer of stratum s, cell i of the universe C: {t the unit asked, f its format (core.js offRead), b the other unit
// of an Again or a duel, chs the units its alternatives stand for (none typed), k the plausible choices, mq the mode its
// answer would be logged with, shown its photos, k0 its observation's key, c the observations it was drawn among, mb its
// photo memory bucket, and but for a Find the X, ob its observation's photos by view and sv the views shown}; null when the
// unit has nothing to show. play: the units in play; known: introducedFn's.
function offerBuild(s, i, C, play, known, rng) {
  const at = L => L[Math.floor(rng() * L.length)];
  let t,
    f,
    b = '',
    chs,
    k,
    mq;
  if (s === 'n') {
    t = C.units[i >> 2];
    const traps = i & 3;
    // among the units in play, as the planner gives them (quiz.js planPhoto), the question's pair scores kept (sc)
    chs = [t, ...distractors(t, play, traps, known, true, C.sc)];
    k = traps < 2 ? plausibleK(t, chs) : chs.length;
    f = String(traps);
    mq = 'quiz' + (k < 4 ? '|k' + k : '');
  } else if (s === 'a' || s === 'd') {
    [t, b] = C[s][i];
    chs = [t, b];
    k = 2;
    f = s;
    mq = s === 'd' ? 'quiz|d|k2' : 'quiz|k2';
  } else if (s === 'f') {
    t = C.f[i];
    const kt = C.fx.find(x => x[0] === t)[1];
    chs = [
      t,
      ...distractors(
        t,
        C.fx.filter(x => x[0] !== t && x[1] === kt).map(x => x[0]),
        3,
        C.ready,
        false,
        C.sc
      )
    ];
    k = 4;
    f = 'f';
    mq = 'quiz|f';
  } else {
    t = C.t[i];
    chs = [];
    k = TYPED.k;
    f = 't';
    mq = 'quiz|t';
  }
  const ps = (P[t] || {}).ps || {};
  if (s === 'f') {
    const L = UNITS[SUBJ.id].tiles(t),
      p = at(L);
    // four tiles, as planFind asks (offerCells counts only the units that have them)
    return p && chs.length === 4 ? {t, f, b, chs, k, mq, shown: [p], k0: p.o || p.f, c: L.length, mb: memBucket(ps[p.f])} : null;
  }
  const L = offerObs(t, drawPhotos(t)),
    x = L.length ? at(L) : null;
  if (!x) return null;
  return {
    t,
    f,
    b,
    chs,
    k,
    mq,
    shown: x.sv.map(v => at(x.o[v])),
    k0: x.k,
    c: L.length,
    mb: memBucket(colonyMem({[x.k]: x.o}, ps)[x.k]),
    // the observation's photos by view and the views shown, for the question served from it (quiz.js planValue)
    ob: x.o,
    sv: x.sv
  };
}
// The chance of offer o: the player state's under model M ({p, sd: the spread of its logit}), the first-launch answer c
// setting where a new player's root starts (core.js stateQuestion, statePredict: the scorer's inputs, nothing moved); with
// no model, today's full prediction ({p, sd: null}). R: the recall.
function offerChance(o, M, c, R = 1) {
  if (!M) return {p: plannedP(o.t, o.chs, o.k, !isFinite(o.k), o.shown, o.mq, R).pp, sd: null};
  const x = statePredict(P, offerState(o, M, c), o.t, (GX(o.t) || {}).from, o.k, o.chs, R);
  return {p: x.e, sd: Math.sqrt(x.V)};
}
// The state's inputs of offer o under model M (core.js stateQuestion, with the photo files a time block reads), as its
// answer would be scored: offerChance's and the value draw's (valueDraw).
const offerState = (o, M, c) => ({...stateQuestion(M, o.t, fmtOf(o.mq, o.chs.length), o.shown, c), fs: o.shown.map(p => p.f)});
// The pair scores of one state, each pair read once whatever offer asks it (distractors sc): pc the pooled score
// (pooledConfFn's: the data's and the pooled pairs', so kept with offerData's), co the player's (confOf: the pooled score as
// the prior of the player's own record on the pair).
const offerScores = () => {
  const p0 = pooledConfFn(),
    D = offerData(),
    PM = D.pcm || (D.pcm = new Map()),
    CM = new Map(),
    pc = (a, b) => {
      const k = a + '|' + b;
      return PM.has(k) ? PM.get(k) : PM.set(k, p0(a, b)).get(k);
    },
    co = (a, b) => {
      const k = a + '|' + b;
      if (CM.has(k)) return CM.get(k);
      if (!PM.has(k)) PM.set(k, p0(a, b));
      return CM.set(k, confScore(pairConf(P, a, b), PM.get(k))).get(k);
    };
  return {pc, co, pm: PM};
};
// The universe of the units in play play with its pair scores (offerCells, offerScores; sc), kept while the state, the
// data, the subject and the pooled pairs stay as they are (app.js stateNow, dataNow): the questions planned ahead on one
// state read them once. Where a part of this file runs alone (no stateNow), made again at each call.
let OFFER_U = null;
const offerUniverse = play => {
  const key = typeof stateNow === 'function' && typeof dataNow === 'function' ? [stateNow(), dataNow(), SUBJ.id].join('|') : null;
  if (key !== null && OFFER_U && OFFER_U.key === key && OFFER_U.play === play && OFFER_U.pc === PCONF) return OFFER_U.C;
  const C = offerCells(play);
  C.sc = offerScores();
  OFFER_U = key === null ? null : {key, play, pc: PCONF, C};
  return C;
};
// The marks of the inputs the offers read that the answer log does not hold, logged beside o in the selection record
// (Pierre, 2026-12-10 06:05: «s'il suffit de rajouter les versions au journal pour pouvoir recalculer, ben oui, dans ce
// cas-là, on peut le faire si ça prend pas beaucoup de place»; the decision: docs/decisions/2026-12-10-offer-inputs-logged.md),
// so an offline replay (REE-462, to come) can take the inputs of those versions and check it rebuilt the device's offers:
// pl the units in play (poolStamp), ps the pooled statistics the device held (statsStamp), mt the effective sets of the
// units met and ready (offerMetStamp: the stamp names those sets, not the intro map they come from), md the served state model (its stamp; none with no model), fl the first-launch answer in
// force, im 1 when the player said "I'm at IMR" and the subject's labels read it (offerData). Already logged or rebuilt:
// the content (cv), the build (b), the rules version (r), the records and the answers count that seeds the sample (the
// replay of the log). core.js selStamp: 6 characters of a hash.
// The pooled statistics as the offers read them (the photo ratings, the pairs, the units' offsets, the photos' time terms,
// the photo memory and the format offsets in force), stamped once per reply (the maps are replaced, never changed in place).
let STATS_FP = null;
const statsStamp = () => {
  const L = [PSTAT, PCONF, PGD, PTM, pmem(), pfmt()];
  if (!STATS_FP || STATS_FP.L.some((x, i) => x !== L[i])) STATS_FP = {L, s: selStamp(JSON.stringify(L))};
  return STATS_FP.s;
};
// The units met and ready as the universe C reads them: its units (met, ready, in play), the units met among those in play
// play (the choices' known units: introducedFn), the Again's sides (the units closed again); kept with C.
const offerMetStamp = (C, play, known) =>
  C.mt ||
  (C.mt = selStamp(
    [
      C.units.slice().sort().join(','),
      play
        .filter(n => known(n))
        .sort()
        .join(','),
      C.a
        .map(x => x.join('>'))
        .sort()
        .join(',')
    ].join('|')
  ));
const MODEL_FP = new WeakMap();
const offerMarks = (C, play, known, M) => {
  const fl = startOn() ? startEff(startOf()) : '';
  if (M && !MODEL_FP.has(M)) MODEL_FP.set(M, selStamp(JSON.stringify(M)));
  return {
    pl: poolStamp(play),
    ps: statsStamp(),
    mt: offerMetStamp(C, play, known),
    md: M ? MODEL_FP.get(M) : '',
    fl: startOpt(fl) ? fl : '',
    im: offerData().imr ? 1 : ''
  };
};
// O on the question the planner makes at answers count at, the units in play play; R(n): a comeback's recall of unit n
// (none outside a comeback). {rec: the record's text (core.js offPack), marks: the inputs' marks (offerMarks), offers, N:
// each stratum's cells, m: the offers each gives, C: the universe}; null with no unit met. M: the state model (stateM's),
// c: the first-launch answer in force (read only with a model; given by the tests).
// The units in play sorted (OFFER_V 2): the universe, the choices and the sample read them in one order whatever the
// pool's (app.js spPlay and sciPlay put the species met first), as pl's stamp does; kept per list, so the universe kept
// for a pool (offerUniverse) is still found.
const OFFER_PLAY = new WeakMap();
const offerPlay = play => OFFER_PLAY.get(play) || OFFER_PLAY.set(play, [...play].sort()).get(play);
function wholeOffers({at, play: play0, R = null, M = stateM(), c = M ? startEff(startOf()) || '' : ''}) {
  const play = offerPlay(play0),
    C = offerUniverse(play),
    N = {n: C.n, a: C.a.length, d: C.d.length, f: C.f.length, t: C.t.length};
  if (!C.units.length) return null;
  const rng = seededRng(seedOf(`${SUBJ.id}|${at}|offers|${OFFER_V}`)),
    m = offerAlloc(N),
    known = introducedFn(),
    offers = [],
    mr = Math.random;
  Math.random = rng;
  try {
    for (const s of OFFER_S) {
      const I = new Set();
      while (I.size < m[s]) I.add(Math.floor(rng() * N[s]));
      for (const i of I) {
        const o = offerBuild(s, i, C, play, known, rng);
        if (o) offers.push({...o, s, ...offerChance(o, M, c, R ? R(o.t) : 1)});
      }
    }
  } finally {
    Math.random = mr;
  }
  if (!offers.length) return null;
  // the record: the offers in their order, fewer when one would pass the record's size (core.js OFF_MAX)
  let rec = '',
    kept = 0;
  for (let n = offers.length; n > 0 && !rec; n--) {
    const L = offers.slice(0, (kept = n));
    rec = offPack({
      v: OFFER_V,
      src: M ? 's' : 'e',
      N,
      of: L.map(o => ({f: o.f, u: obsTag(o.t), ob: obsTag(o.k0), b: o.b ? obsTag(o.b) : ''})),
      p: L.map(o => o.p),
      sd: L.map(o => o.sd),
      c: L.map(o => o.c),
      mb: L.map(o => o.mb).join('')
    });
  }
  // with what the value draw reads again (valueDraw): kept, the offers the record holds; the question's inputs
  return rec ? {rec, marks: offerMarks(C, play, known, M), offers, N, m, C, kept, at, play, R, M, c} : null;
}
// The selection record sl with the offers W (wholeOffers'), their inputs' marks and the value draw's pick on them (vd:
// valueTag, D the draw when already made), each left out as offerTag says; null when the offers do not fit (or none).
const offerSel = (sl0, W, D) => {
  const sl = W ? selRec({...sl0, ...W.marks, o: W.rec}) : null,
    fits = x => JSON.stringify({...x, pd: 0.55}).length <= SEL_MAX;
  if (!sl || !fits(sl)) return null;
  const vd = valueTag(W, D);
  return vd && fits({...sl, vd}) ? {...sl, vd} : sl;
};
// Question q ({sl}) with the offers and their inputs' marks in its selection record (o, offerMarks; pl then the offers'
// units in play, the same list the draw read), and what the value draw would have served of them (vd, valueTag), when it
// has one: quiz.js answer, before the answer is scored, the question long made. at, play, R as wholeOffers. Each is left
// out when the record with it and the prediction its answer adds (pd) would pass the sheet's cap (core.js SEL_MAX), which
// drops a record whole: vd first, then o. A failure costs the player nothing: q as it was. A record that holds its offers
// already keeps them: a question the value draw served (SERVE 2, quiz.js planValue) logs the offers it was drawn from.
function offerTag(q, at, play, R = null) {
  if (!OFFERS || !q || !q.sl || q.sl.o) return q;
  try {
    q.sl = offerSel(q.sl, wholeOffers({at, play, R})) || q.sl;
  } catch (e) {
    console.error('offers in shadow', e);
  }
  return q;
}
// The value draw, in shadow (docs/LEARNING.md "The value draw"; the decision: docs/decisions/2026-12-11-value-draw-shadow.md;
// the comparison of the two syntheses, docs/reviews/2026-12-07-engine-reference-model-comparison.md section 4.4 and its
// question 8 (a); the synthesis, docs/reviews/2026-12-05-engine-reference-model-synthesis.md section 6.7). Among the offers
// over the whole tree that a question's record holds (wholeOffers), the chance with which each would be served:
//   draw(a | O) = U_a e^(y P_a) / prop(a) / Z,   y solved so that the mean of P over the draw is the aim T'
// - P_a: the offer's chance, the state's (offerChance, core.js statePredict) as its answer would be scored;
// - prop(a): the chance it was sampled with, by the generator's design: m / N of its stratum times 1 / c of its
//   observations (wholeOffers);
// - U_a, its value at stage 0: how much its answer would narrow the predictions the objective is made of, the player
//   naming a fresh specimen of each unit in play unaided, covariance kept (section 4.4's correction: a sum of each part's
//   own variance changes when a skill is written as two parts, this does not):
//     U_a = lambda_a iota_a h_a / (1 + h_a V_a) sum_n w_n (sum_k s_k(a) s_k(n) v_k)^2
//   k the parts both questions read that an answer moves (the player's: the root, the unit, the unit it starts from; the
//   pooled parts are fixed on the device, the photo memory left out), s their loadings, v their variances with the step's
//   noise; h_a the information of its right-or-wrong answer and V_a the variance of its logit, as the state's step weighs
//   them: the rank-one step's fall in the variance of every target's logit, the state's own arithmetic (core.js
//   stateValue, in the state's home);
//   lambda_a = min(1, P_a with the specimen taken as new / P_a) the discount of a repeat [S4]; iota_a, the photos' ceiling,
//   1 (none is built: the synthesis's section 6.3); w_n equal over the units in play (no edition weights are declared:
//   the synthesis's section 4, "equally otherwise"), a factor the draw does not read; one band (no condition descriptor).
// - Fallbacks (the comparison's section 4.4, objection 6, study B's: the nearest acceptable offer). With offers of value on
//   one side of the aim only, no y exists (fb one): each offer of value is drawn by U / prop times its reach of the aim,
//   the "within reach" weight exp(-z^2 / 2) (reachOf's, above), z the distance of its chance from the aim on the logit
//   its format reads (offerLogit) over the spread of its own logit (the state's sd). An offer the state is unsure of
//   keeps its value's weight; one it places surely far from the aim loses it; with no spread left the draw is its own
//   limit, the offers of value nearest the aim, each by U / prop. So the value still chooses when every offer sits under
//   the aim, and no format is served for its guess rate alone
//   (docs/decisions/2026-12-11-value-draw-served.md). With no offer of value (no state served: no variance; or nothing to
//   narrow), the offers nearest the aim, each by 1 / prop (fb nv).
// Nothing here is logged or written: it reads the state and draws its one number from a generator of its own, seeded by
// the subject and the answers count. Logged in the question's selection record as vd (offerTag, valueTag; core.js
// vdPack; Pierre, 2026-12-11 10:18, the decision). Served only with SERVE 2 (quiz.js planValue; built switched off,
// REE-492). VALUE_V: the value draw's version, raised whenever its value, its draw or its fallbacks change: 1, the
// fallback one served the nearest offer of value; 2, it draws each by its value and its reach.
const VALUE_V = 2;
// The logit a chance c reads as in a format of guess part g with the recall R: c = g + (1 - g) R sig(x).
const offerLogit = (c, g, R = 1) => {
  const y = Math.min(0.999, Math.max(0.001, (c - g) / ((1 - g) * R)));
  return Math.log(y / (1 - y));
};
// An offer's reach of the aim T: exp(-z^2 / 2), z the distance of its chance p from T, both as offerLogit reads them, over
// the spread sd of its logit. 1 at the aim; with no spread, 1 at the aim and 0 elsewhere.
const offerReach = (p, sd, T, g, R = 1) => {
  const d = offerLogit(p, g, R) - offerLogit(T, g, R);
  return d === 0 ? 1 : sd > 0 ? Math.exp(-((d / sd) ** 2) / 2) : 0;
};
// The mean chance under the draw tilted by y: weights e^(lw + y p), lw the log of U / prop.
const valueMean = (ps, lw, y) => {
  const z = ps.map((p, i) => lw[i] + y * p),
    mx = Math.max(...z);
  let s = 0,
    sp = 0;
  z.forEach((t, i) => {
    const e = Math.exp(t - mx);
    s += e;
    sp += e * ps[i];
  });
  return sp / s;
};
// Each offer's chance to be served given the set, from their chances ps, values U and sampling chances prop, for the aim T:
// {pr, y: the tilt (null in a fallback), fb: '' the tilted draw, one or nv the fallbacks above}. y is found by halving an
// interval that holds it until it no longer shrinks (the mean moves with y, its derivative the draw's variance of P).
// reach(i): offer i's reach of the aim (offerReach), read only where no y exists; without it, or when no offer of value
// has any reach left, that fallback is its limit, the nearest.
const valueChances = (ps, U, prop, T, reach = null) => {
  const Q = ps.map((p, i) => i).filter(i => U[i] > 0),
    pr = ps.map(() => 0),
    // the offers of L nearest T, each by its weight w
    nearest = (L, w) => {
      const d = Math.min(...L.map(i => Math.abs(ps[i] - T))),
        top = L.filter(i => Math.abs(ps[i] - T) === d),
        t = top.reduce((a, i) => a + w(i), 0);
      top.forEach(i => (pr[i] = w(i) / t));
      return pr;
    };
  if (!Q.length)
    return {
      pr: nearest(
        ps.map((p, i) => i),
        i => 1 / prop[i]
      ),
      y: null,
      fb: 'nv'
    };
  const below = Q.some(i => ps[i] < T),
    above = Q.some(i => ps[i] > T);
  if (below !== above) {
    const w = Q.map(i => (reach ? (U[i] / prop[i]) * reach(i) : 0)),
      t = w.reduce((a, x) => a + x, 0);
    if (!(t > 0) || !isFinite(t)) return {pr: nearest(Q, i => U[i] / prop[i]), y: null, fb: 'one'};
    Q.forEach((i, j) => (pr[i] = w[j] / t));
    return {pr, y: null, fb: 'one'};
  }
  const qs = Q.map(i => ps[i]),
    lw = Q.map(i => Math.log(U[i] / prop[i]));
  let y = 0;
  if (below) {
    let lo = -1,
      hi = 1;
    while (valueMean(qs, lw, lo) > T) lo *= 2;
    while (valueMean(qs, lw, hi) < T) hi *= 2;
    for (let mid = (lo + hi) / 2; mid > lo && mid < hi; mid = (lo + hi) / 2) valueMean(qs, lw, mid) < T ? (lo = mid) : (hi = mid);
    y = (lo + hi) / 2;
  }
  const z = qs.map((p, j) => lw[j] + y * p),
    mx = Math.max(...z),
    e = z.map(t => Math.exp(t - mx)),
    t = e.reduce((a, x) => a + x, 0);
  Q.forEach((i, j) => (pr[i] = e[j] / t));
  return {pr, y, fb: ''};
};
// The value draw on the offers W (wholeOffers' reply), for the aim T (the bracket's: bracketAim's Ts, the aim in force):
// {i: the offer it would serve (its index in W.offers, among the W.kept the record holds), pr, y, fb (valueChances), U: each
// offer's value, prop: its sampling chance, lam: its repeat discount}; null without offers.
function valueDraw(W, T = bracketAim().Ts) {
  if (!W || !W.kept) return null;
  const {M, c} = W,
    L = W.offers.slice(0, W.kept),
    prop = L.map(o => W.m[o.s] / W.N[o.s] / o.c),
    U = L.map(() => 0),
    lam = L.map(() => 1);
  if (M) {
    // the offers' questions and the targets', each with its state inputs (stateQuestion's), as their predictions read them
    const qs = L.map(o => ({st: offerState(o, M, c), t: o.t, from: (GX(o.t) || {}).from, k: o.k, chs: o.chs, R: W.R ? W.R(o.t) : 1})),
      ts = offerPlay(W.play).map(n => ({st: stateQuestion(M, n, fmtOf('quiz|t', 0), [], c), t: n, from: (GX(n) || {}).from})),
      F = stateValue(P, qs, ts).offers;
    qs.forEach((q, i) => {
      // the specimen taken as new, as the state predicts it: each of its observations' keys (core.js obsKey: an
      // observation's id or a photo file, neither holding a line break) turned into one no answer ever wrote; the state
      // reads it as unseen when its served model has a photo memory, and reads no key when it has none (lambda 1)
      const pn = statePredict(P, {...q.st, ph: q.st.ph.map(k => k + '\n')}, q.t, q.from, q.k, q.chs, q.R).e;
      lam[i] = L[i].p > 0 ? Math.min(1, pn / L[i].p) : 1;
      U[i] = lam[i] * F[i].u;
    });
  }
  const X = valueChances(
      L.map(o => o.p),
      U,
      prop,
      T,
      // an offer's reach of the aim, its guess part the chance the state gives it with no recall
      M ? i => offerReach(L[i].p, L[i].sd, T, offerChance(L[i], M, c, 0).p, W.R ? W.R(L[i].t) : 1) : null
    ),
    r = seededRng(seedOf(`${SUBJ.id}|${W.at}|value|${VALUE_V}`))();
  let i = 0;
  for (let a = X.pr[0]; i < L.length - 1 && a <= r;) a += X.pr[++i];
  while (!(X.pr[i] > 0)) i--;
  return {...X, i, U, prop, lam};
}
// The value draw on the offers W as the record keeps it (core.js vdPack: its version, its pick, each offer's chance to be
// served, its fallback), '' when it fails: the offers are logged without it. D: the draw already made on W (valueDraw's).
const valueTag = (W, D) => {
  try {
    if (D === undefined) D = valueDraw(W);
    return D ? vdPack({v: VALUE_V, i: D.i, pr: D.pr, fb: D.fb}) : '';
  } catch (e) {
    console.error('value draw in shadow', e);
    return '';
  }
};
// Player ability per genus (s.th), on the photo difficulty's scale (0 = an average photo): an Elo step after each answer
// with a volatility (Glicko-2): core.js ELO, abilityOf, eloStep, shared with the sheet's replay. A genus never answered
// starts from the player's global level (core.js playerStart), so a strong player gets traps, single views and harder
// photos from its first question. No decay with time; the seconds taken weigh a right answer's step (core.js rtWeight;
// rule L1).
const RECENT = 10;
const recent = n => {
  const s = P[n] || {};
  return s.h ? s.h.slice(-RECENT) : '';
};
const misses = h => [...h].filter(x => x === '0').length;
// The ability: core.js ELO, abilityOf (a genus already answered: its own s.th plus the global level's move since its last
// own step, levelMove: the global + concept skill of Pelánek et al. 2017; docs/LEARNING.md "Global level and genus") and
// eloStep (the genus's step marks the level it was taken against, s.lt), shared with the sheet's replay: quiz.js answer
// steps both through core.js scoreAnswer. A genus never answered starts from the global level shrunk towards the
// first-launch answer's level (startV().p, core.js playerStart); the sheet replays that prior too, so an adopted replay
// never takes back what the game did live.
// In the app, a view of the state version (app.js stateView: the subject and its first-launch record are inputs), read
// once per unit by ability.
const startPCalc = () => startV().p;
const startP = typeof stateView === 'function' ? stateView('startP', startPCalc) : startPCalc;
// A unit whose record names the unit it starts from (from: a fish species, its family; core.js treeSpUnits) starts from
// that unit's ability when never answered (core.js abilityOf).
const ability = n => abilityOf(P, n, startP(), (GX(n) || {}).from);
// For My progress: where the genus's photo difficulty stands, and how many of its game photos the player has seen.
const photoBand = n => {
  const t = ability(n) - aimOff(4);
  return t < -0.5 ? 'easy' : t < 0.5 ? 'medium' : 'hard';
};
const seenOf = n => {
  const all = new Set(VIEWS.flatMap(([v]) => gamePics(n, v).map(p => p.f))),
    ps = (P[n] || {}).ps || {};
  return `${[...all].filter(f => ps[f]).length} of ${all.size} seen`;
};
// Photo difficulty (Elo): every RA's answers, rated by the sync sheet (?stats=1, tools/sync/Code.gs stats_). 0 = average
// photo, +1 = clearly harder. Few answers: pulled towards its genus's offset (photoDiff).
let PSTAT = (store.get('reefid-photo-stats', {}) || {}).photos || {};
// Genus offsets of the hierarchical photo Elo (?stats=1 gd, core.js GENUS_K; docs/LEARNING.md "Hierarchical photo
// Elo"): {genus: [offset, weighed answers]}, the part of a photo's difficulty its genus shares, learned from every answer
// on the genus. Offline before any reply, every prior is 0.
const gdOf = j => (j && j.gd && typeof j.gd === 'object' ? j.gd : {});
let PGD = gdOf(store.get('reefid-photo-stats', {}));
// Pairs of genera offered together and mixed up, every RA pooled (?stats=1 conf): see confOf.
let PCONF = (store.get('reefid-photo-stats', {}) || {}).conf || {};
// Photo memory (core.js MEM, ?stats=1 mem; docs/LEARNING.md "Photo memory"): how much easier a photo is for a player
// already shown it (s.ps: [shown, right]), in logits off its difficulty, by bucket (new 0, shown never right, right once,
// right twice or more), fitted by the sheet on every trusted answer; the prior offline. famOf: the offset of the photos
// of a question, as the player knows them now.
let PMEM = memOf((store.get('reefid-photo-stats', {}) || {}).mem);
// The offsets of the subject in play (pmem): PMEM is fitted on the one subject the sheet rates (Code.gs stats_, SUBJECTS
// offsets: the corals), so any other subject draws, scores and recalculates with the prior (core.js MEM.PRIOR, memOf of
// nothing): no coral offset touches another subject's answer.
const PMEM0 = memOf();
const pmem = () => (SUBJ.offsets ? PMEM : PMEM0);
// Per-format offsets (core.js fmtOffsetsOf, ?stats=1 fmt; docs/LEARNING.md "Per-format offsets"): {format: [offset,
// answers]}, how much easier (in logits) the players found each question format than its guess rate 1/k allows, added
// to the expectation of the ability steps (quiz.js answer) and taken off the photo's aim (aimOff); {} before any reply.
let PFMT = fmtsOf(store.get('reefid-photo-stats', {}));
// The format offsets of the subject in play (pfmt), as pmem: a subject the sheet does not rate aims and scores with every
// format at 0 (the app's own expectation before any fit, core.js FMT), never with a coral offset.
const PFMT0 = Object.freeze({});
const pfmt = () => (SUBJ.offsets ? PFMT : PFMT0);
// The player state's served models (core.js STATE_SHEET; docs/LEARNING.md "The player state", its switch): {v: the reply's
// script version, m: {subject: model}} from the sheet's ?stm=1 reply (sync.js loadStm), kept on the device (STM_KEY);
// null before any such reply. Read from the kept copy at its first use (pstm), then set by each reply.
const STM_KEY = 'reefid-state-models';
const pstmOf = x => (x && typeof x === 'object' && x.m && typeof x.m === 'object' ? {v: Number(x.v) || 0, m: x.m} : null);
let PSTM;
const pstm = () => (PSTM === undefined ? (PSTM = pstmOf(store.get(STM_KEY, null))) : PSTM);
// Every subject's model, from a script that serves it (STATE_SHEET, rule D4), its time block (M.t) only from the script
// that serves that (STATE_TIME_SHEET: core.js stateServed); null otherwise.
const stateModels = () => (x => (x ? stateServed(x.m, x.v) : null))(pstm());
// The model the subject on screen scores with: only while its rules switch the state on (core.js stateOn) and the model
// came from a script that serves it and is the fit its rules version names (core.js stateModelOf); null otherwise, and the
// game scores with the Elo as before.
const stateM = (S = SUBJ) => {
  if (!S || !stateOn(S.id)) return null;
  const M = stateModelOf(S.id, rvOf(S.id), stateModels());
  return M && typeof M === 'object' && M.p && typeof M.c === 'number' ? M : null;
};
// The state's inputs of a question (core.js scoreInputs model.state, stateQuestion): x as scoreInputs has it (t, mq,
// chs, seen); the first-launch answer in force (startEff) sets where a new player's root starts. null while off.
const stateQ = x => {
  const M = stateM();
  return M ? stateQuestion(M, x.t, fmtOf(x.mq, (x.chs || []).length), x.seen, startEff(startOf()) || '') : null;
};
// The subject's photo records as a replay under the state reads them (core.js statePhotoMap; sync.js replayAdopt).
const statePm = () =>
  statePhotoMap([DATA && DATA.gen, DATA && (DATA.x || {}).gen, typeof TREEU !== 'undefined' && TREEU ? TREEU.gen : null]);
// The readers' scale of the subject's level shown (core.js eloShow): the global level's own (sc, written by the state's
// answers) when it has one; while the state is on for the subject, the served model's (another player's level on a
// board); else none, today's display.
const eloSc = (G, S = SUBJ) => {
  if (G && Array.isArray(G.sc)) return G.sc;
  const M = stateM(S);
  return M ? stateSc(M) : null;
};
// Progress saved before the photo memory, recalculated once and silently (core.js memRecalc): every genus record not
// marked yet (s.pm), at load, after each pull of the synced progress (sync.js mergeSaved), and in quiz.js answer before a
// record's first answer. Saved and synced when it changed anything.
function memRecalcAll() {
  let ch = false;
  mxRecalc(() => {
    Object.keys(P).forEach(n => {
      if (n !== LEVEL && memRecalc(P[n], pmem())) ch = true;
    });
    return ch; // false: no record recalculated
  });
  if (ch) save();
  return ch;
}
// Each other subject's own pooled statistics (core.js SUBJECTS stats: the sea slugs; sync.js loadOwnStats), kept under
// its own key (OWN_STATS + its id) and joined to the corals' (PBASE, the reply loadStats keeps) in PSTAT, PGD and PCONF:
// their photos and units carry ids of their own (seaslug-…, g:Chromodoris), so each subject reads its own numbers in the
// same maps (the corals' come from the plain ?stats=1 and have no stats). The photo memory and the format offsets stay
// the corals' alone (SUBJECTS offsets: pmem, pfmt), as the sheet's replay of another subject reads (Code.gs rplMake_).
const OWN_STATS = 'reefid-photo-stats-';
let PBASE = store.get('reefid-photo-stats', {}) || {};
// The photos' time terms (core.js PTIME, ptimeInto: a photo's ?stats=1 entry's 6th to 8th numbers; docs/LEARNING.md "The
// photo's time term"), every subject's joined as the ratings are (ptmOf).
let PTM = {};
const ptmOf = ph => {
  const o = {};
  if (ph && typeof ph === 'object')
    Object.keys(ph).forEach(f => {
      if (Array.isArray(ph[f]) && ph[f].length >= 8) o[f] = ph[f].slice(5, 8);
    });
  return o;
};
function statsJoin(base = PBASE) {
  PBASE = base || {};
  const own = SUBJECTS.filter(S => S.stats)
      .map(S => store.get(OWN_STATS + S.id, null))
      .filter(o => o && typeof o === 'object'),
    join = (b, k) => Object.assign({}, b, ...own.map(o => (o[k] && typeof o[k] === 'object' ? o[k] : {})));
  PSTAT = join(PBASE.photos || {}, 'photos');
  PCONF = join(PBASE.conf || {}, 'conf');
  PGD = join(gdOf(PBASE), 'gd');
  PTM = Object.assign(ptmOf(PBASE.photos), ...own.map(o => ptmOf(o.photos)));
  GDIFF = {}; // genus difficulties follow the new photo stats and confusions
  if (typeof stateBump === 'function') stateBump(); // the photo statistics: an input of the views (app.js)
}
statsJoin();
// The domain-score bar for a subject the sheet does not replay (SUBJECTS replay false: fish; docs/LEARNING.md "The
// domain-score bar"): a unit record still under the former moving average (s.pg) is rebuilt on the device from its own
// counts (core.js domFromCounts: ok, ko and its last 10 results, each on a photo of the unit's average difficulty, one
// view, 4 choices), silently, once per record (s.dp), keeping a learned mark (core.js afterBkt). A replayed subject (the
// corals) waits for the sheet's replay instead (sync.js replayAdopt). Logged once per run that changed something
// (event 'recalc'); saved and synced then. Only a unit whose data is in (GX; app.js fishLoad), never before data.json is
// in (DATA): the rebuild is for good, never on a fallback difficulty; app.js start-up and fishLoad call it again once
// the data is built.
// "Learned" asks each variant group (core.js FISH_RVS): a learned mark whose unit has a variant group with no right
// answer in the log is taken away by the sheet's replay (core.js replayProgress vars, replayedOf; rules D8, D9), which
// every device adopts once (sync.js replayAdoptS, silently through mxRecalc: rule D6); never by a device on its own.
function domRecalcAll() {
  // Nor while the subject's data is still partial (app.js dataPartial: the fish units on their first photos only, before
  // fish-game.json): the rebuild reads the units' photo difficulties, and runs once the whole data is in (fishLoad).
  if (SUBJ.replay || !DATA || (typeof dataPartial === 'function' && dataPartial())) return false;
  const L = Object.keys(P).filter(
    n => n !== LEVEL && P[n] && typeof P[n].pg === 'number' && !domOn(P[n]) && (P[n].ok || 0) + (P[n].ko || 0) > 0 && !!GX(n)
  );
  L.forEach(n => {
    delete GDIFF[n]; // a difficulty cached before the data came
    const s = P[n],
      r = domFromCounts(s, genusDiff(n) + PICKD.SINGLE, 4, genusDiff(n));
    s.dp = r.dp;
    s.ds = r.ds;
    delete s.pg;
  });
  if (!L.length) return false;
  save();
  if (typeof ev === 'function') ev('recalc', {msg: `${SUBJ.id}: ${L.length} units rebuilt under the domain-score bar from their counts`});
  return true;
}
// Learned marks taken away by a recalculation (rule D6: silent for now). mxRecalc(fn) runs any recalculation of the
// progress (core.js memRecalc, the sheet's replay) and returns every genus whose s.mx it removed; a mark lost by misses
// in play (quiz.js mxKept) never goes through it. While MXL.QUIET, nothing is told and the learned-based achievements
// stay; a card or an achievement recheck still pending is dropped unseen (progress.js mxLostNotice, achRecheck). false
// brings the card and the recheck back (mxLost). Kept on this device only (MXL.KEY, outside the synced record): due
// {genus: s.mx}, the drops not told yet; told {genus: s.mx}, those told (also told to the account: sync.js toldAdd,
// core.js TOLD 'mx:<genus>@<s.mx>'); ach, achievements still to recheck; gone, the ids taken back, for the card.
// Cleared at sign-out (sync.js signOff).
const MXL = {KEY: 'reefid-mx-lost', QUIET: true};
const mxMarks = () =>
  Object.fromEntries(
    Object.keys(P)
      .filter(n => n !== LEVEL && P[n] && P[n].mx)
      .map(n => [n, P[n].mx])
  );
// why: the reason a mark goes, for the card's words (progress.js mxLostText): 'bkt' (default), an exam passed under the
// former model (a record without s.pg); 'rules', a recalculation under a newer rules version (the sheet's full replay,
// sync.js replayAdopt, core.js RVS); a function of the genus for a recalculation that can do both.
// fn returns false when it changed no record (memRecalcAll's of a record already marked): no input of the views written.
function mxRecalc(fn, why = 'bkt') {
  const m0 = mxMarks();
  const changed = fn() !== false;
  if (changed && typeof stateBump === 'function') stateBump('rec'); // the records recalculated: an input of the views (app.js)
  const lost = Object.keys(m0).filter(n => !(P[n] || {}).mx);
  // Silent for now (MXL.QUIET): no mxLost, so no card and no achievement taken back.
  if (lost.length && !MXL.QUIET)
    mxLost(Object.fromEntries(lost.map(n => [n, m0[n]])), Object.fromEntries(lost.map(n => [n, typeof why === 'function' ? why(n) : why])));
  return lost;
}
function mxLost(L, why = {}) {
  const M = store.get(MXL.KEY, {}) || {},
    due = M.due || {},
    told = M.told || {},
    W = M.why || {};
  Object.keys(L).forEach(n => {
    if (told[n] === L[n]) return;
    due[n] = L[n];
    W[n] = why[n] || 'bkt';
  });
  store.set(MXL.KEY, {...M, due, told, why: W, ach: 1});
  // The achievements and the card now if their code is in and set up (progress.js, app.js SETUP 2), else at its set-up.
  if (typeof achRecheck === 'function' && window.APP_READY) (achRecheck(), mxLostNotice());
}
const famOf = (n, ph) => {
  const ps = (P[n] || {}).ps || {},
    hs = ph.map(p => ps[p.f]);
  return memFam(hs, pmem());
};
const sig = x => 1 / (1 + Math.exp(-x));
// A photo's difficulty: the sheet's rating (its genus's offset + its own residual) blended with the genus's offset as
// prior, weighing PDIFF.W answers (partial pooling: the photo keeps n / (n + W) of its residual); a photo nobody has
// answered is its genus's offset (docs/LEARNING.md "Hierarchical photo Elo"). A judged photo (p.e, its ease 1-5: the
// fish, the sea slugs; judging/FISH.md, judging/SEASLUG.md) adds its own prior: (its unit's mean ease, easeMid - ease) x
// the subject's calibration ease (SUBJECTS calib, core.js calibOf), so the 5 steps span the spread real photos show
// within a unit; it fades likewise as answers come. No wall: every photo can be drawn from the first question
// (docs/LEARNING.md "Fish: the starter core and judged photos").
// A photo shared by units of different ranks (a fish family and its scientific genus) is rated under the last unit that
// rated it, which the sheet names (o[4], from v189): its offset is swapped for the offset of the unit asked, so the rating
// keeps only the photo's own residual. A coral photo has one genus (o[4] is n), unless it was rated last under a genus it
// has since left (moved or renamed): it then takes its current genus's offset.
// The photo's time term (core.js ptimeOff: how much longer than their habit trusted players take on it, and how much
// more often they enlarge it) is added on top, fading as its rating gathers information, not answers (docs/LEARNING.md
// "The photo's time term"); 0 for a photo without one or before a script that serves them.
const PDIFF = {W: 5, MID: 3};
// The judged ease within its unit only (docs/decisions/2026-11-26-judged-ease-within-unit.md; docs/LEARNING.md "The
// judged ease, within its unit"): a judged photo's prior is centred on the mean judged ease of the unit asked (easeMid),
// not on the middle of the scale, so the ease places a photo among the photos of its own unit and never ranks one unit
// against another; a unit's difficulty is its offset, learned from answers (genusDiff). One rule for every subject and
// every rank (the fish, the sea slugs; the corals' photos carry none). The unit's photos (judgedOf): its game photos
// with a judged ease, its reserved ones too (core.js heldOf), so a player's reserve does not move it; PDIFF.MID when none
// has one (its judged photo then gets (PDIFF.MID - ease) x the step). Kept per unit record (EMID: photoDiff reads it for
// every photo it rates) for the data version it was made in (app.js DATA_V, EMV), as genusDiff's: a tree's new photos
// make it again; without app.js (the tools, the unit tests), a data build makes the records, so the memo, again.
const judgedOf = n => [...new Set([...VIEWS.flatMap(([v]) => gamePics(n, v)), ...heldOf(GX(n))])].filter(p => p.e);
let EMID = new WeakMap(),
  EMV = null;
const easeMid = n => {
  if (typeof DATA_V === 'number' && EMV !== DATA_V) ((EMID = new WeakMap()), (EMV = DATA_V));
  const g = GX(n);
  if (!g) return PDIFF.MID;
  if (!EMID.has(g)) {
    const L = judgedOf(n);
    EMID.set(g, L.length ? L.reduce((t, p) => t + p.e, 0) / L.length : PDIFF.MID);
  }
  return EMID.get(g);
};
// du: what photoDiff reads the same for every photo of unit n (photoDiffOf: the unit's offset, its mean judged ease, the
// subject's ease, the time term of a photo without one), passed in by a caller that reads it once for the unit's photos
// (drawPhotosCalc).
const photoDiffOf = n => ({gd: offsetAt(PGD, n), mid: easeMid(n), ease: calibOf(SUBJ).ease, tm0: ptimeOff(undefined, PDIFF.W)});
function photoDiff(n, p, du = null) {
  const prior = (du ? du.gd : offsetAt(PGD, n)) + (p.e ? ((du ? du.mid : easeMid(n)) - p.e) * (du ? du.ease : calibOf(SUBJ).ease) : 0),
    o = PSTAT[p.f],
    tm = du && PTM[p.f] === undefined ? du.tm0 : ptimeOff(PTM[p.f], PDIFF.W);
  if (!o) return prior + tm;
  const d = ratingAt(o, n, PGD); // core.js ratingAt: the rule the admin's photo pages read too
  return (o[1] * d + PDIFF.W * prior) / (o[1] + PDIFF.W) + tm;
}
// Progress of a genus (s.pg, a moving average of its answers; core.js PROG, pgStep, pgOf; docs/LEARNING.md "Progress
// (moving average) and mastery"): each answer weighs what it proves, w from 0 to 1, by core.js pgRightW, pgMissW and
// pgMemW (shared with the sheet's replay): the plausible choices k ((1 − 1/k) / (1 − 1/4): 4 weigh 1, 2 weigh 0.67;
// typed, in full) and the look-alikes (in full when a genus it gets confused with is among the choices, PROG.LOOK
// otherwise). A miss weighs in full on a photo at the player's level, less on a harder one; a right answer on a known
// photo, only what memory does not explain. Photo difficulty is left out of a right answer's weight (docs/LEARNING.md).
// pgLook: a genus the player gets confused with among the choices (the look-alike test, core.js scoreAnswer's look), or
// also, the unit the photo of the mimicry class resembles (mimUnit).
const pgLook = (t, chs, also = null) =>
  chs.some(n => n !== t && GX(n) && (n === also || pooledConf(t, n) >= CONF.TRAP || confusable(t, n)));
function pgWeight(t, chs, k) {
  return pgRightW(k, pgLook(t, chs));
}
// Silent mastery exam (Pierre's words: docs/decisions/2026-11-18-decisions-from-app-comments.md): its count is shown
// nowhere. Once a genus reaches the exam's entry (core.js examOpen: the domain score at DOM.EX; a record not rebuilt yet,
// s.pg at PROG.M), EXAM.n questions on it are slipped into the photo quiz, unannounced, at least EXAM.gap other answers
// apart (recognition, not short-term memory). Each is as hard as the game gets: one photo alone, the hardest of its view,
// the views taking turns, 3 look-alike traps (examSet, quizPhoto). All right, with a right answer on each variant group
// (examPassed): the genus is mastered (s.mx), Learned, 100%. Any miss on the genus, or the genus given as the answer for
// another one, ends it (s.ex dropped); it starts again at the entry.
const EXAM = {n: 5, gap: 8};
// Typed questions (docs/LEARNING.md "Typed questions"): the player types the name instead of picking 1 of 4 (recall,
// not recognition). Asked with the chance typedP(n), from the unit's progress (genScore): none below TYPED.from, then
// linear between the points TYPED.at ([progress, share]), flat after the last (core.js typedShare). The mastery exam
// needs TYPED.exam typed right answers among its EXAM.n (examTyped). No guess rate (TYPED.k; logged |t, core.js
// guessOf), so a right one moves the ability and the photos more, a miss less.
const TYPED = {
  from: 0.5,
  at: [
    [0.5, 0],
    [0.8, 0.3],
    [0.95, 0.5]
  ],
  exam: 2,
  k: Infinity
};
// The typed trial (REE-381; Pierre, 2026-12-01 19:58 Manila: «je suis d'accord avec un essai automatique réversible»;
// docs/LEARNING.md "Typed questions"): the share also reads the unit's own ability, which moves faster than its bar. A unit
// the player has answered right at least `right` times and whose own ability s.th is `ability` or more is asked typed with
// the chance `share` where its bar gives less (the bar's own share still counts: the larger of the two), whatever the bar
// says (a unit's questions are typed under TYPED.from only here). The unit's own estimate, not the read that leans on the
// global level for a unit of few answers (core.js abilityOf, levelMove): a good eye on a few units must not earn typed
// questions on the others (study A and B, REE-191). One rule for every subject (rule S1): a unit's own answers, never
// the subject or the rank. Automatic, behind this one switch: `on: false` gives the bar's share alone, as before.
// Starting values from logic, not fitted (REE-55).
const TYPED_TRIAL = {on: true, ability: 1.5, right: 2, share: 0.3};
const typedBar = n => typedShare(genScore(n), TYPED);
// Whether the trial gives unit n a larger typed share than its bar does (the question is then logged `|e`, quiz.js).
const typedTrial = n => {
  const s = P[n] || {};
  return TYPED_TRIAL.on && (s.ok || 0) >= TYPED_TRIAL.right && s.th >= TYPED_TRIAL.ability && TYPED_TRIAL.share > typedBar(n);
};
const typedP = n => (typedTrial(n) ? TYPED_TRIAL.share : typedBar(n));
// An exam question is typed while the typed answers it still needs fill the questions left (so all EXAM.n right always
// include TYPED.exam typed ones), else with the genus's usual typed share: the format of an exam question then says
// nothing a normal question at that level would not (an exam of typed questions only would give the exam away).
const examTyped = n => {
  // A species' group exam (rule L9: TYPED.exam typed right answers in all): the usual share, and the typed question the group
  // still lacks once everything else is done (grpDone), so the pass is never held back by the draw.
  if (grpOf(n)) {
    const S = grpSet(n);
    return (grpDone(S) && grpTyped(S) < TYPED.exam) || Math.random() < typedP(n);
  }
  const ex = (P[n] || {}).ex || {k: 0, t: 0};
  return TYPED.exam - (ex.t || 0) >= EXAM.n - (ex.k || 0) || Math.random() < typedP(n);
};
const answersSoFar = () => ((P[LEVEL] || {}).ok || 0) + ((P[LEVEL] || {}).ko || 0);
// The exam's entry: the bar at core.js examOpen and pair coverage (core.js looksLeft): the genus asked beside each
// of its declared look-alikes the player can be asked (the slate and the bonus genera turned on), either way, or mixed
// up with it. examLooks: those look-alikes, declared on either side as isLook reads them (Acropora lists Montipora,
// Montipora does not list Acropora: the pair is still one to compare); lookLeft: the ones not compared yet.
// The look-alikes come first (n's own list and lookRev's units that list n); when all are on the slate, the list is
// the slate's in its order, and the units in play (app.js bonusList, which reads every set's units: the costly part)
// are read only when one is off the slate. The same list, in the same order, as filtering every unit in play.
const examLooks = n => {
  const own = (GX(n) || {}).look || [],
    R = Array.isArray(own) ? lookRev() : null,
    sl = R && slateGenera();
  const C = R && new Set([...own, ...(R.by.get(n) || [])].filter(x => x !== n));
  if (R && sl.every(x => R.K.has(x) || !GX(x))) {
    const S = new Set(sl);
    if ([...C].every(x => S.has(x))) return [...S].filter(x => C.has(x));
  }
  const on = [...new Set([...slateGenera(), ...(typeof bonusList === 'function' ? bonusList() : [])])];
  // The index holds every record GX reads (a unit with none lists nothing): its look-alikes are C, read in on's order.
  if (R && on.every(x => R.K.has(x) || !GX(x))) return on.filter(x => C.has(x));
  return on.filter(x => x !== n && (own.includes(x) || ((GX(x) || {}).look || []).includes(n)));
};
// For examLooks, the units whose record lists a unit as its look-alike, over every record app.js GX reads (DATA.gen,
// DATA.x.gen, TREEU.gen; K their ids, by: a unit to the ids whose look lists it). In the app, a view of the data version
// (app.js dataView: the data and the tree in force are its inputs): made once per data version. Where there is no data
// view, made at most once per task, again when one of those maps is replaced. Null outside the app (no TREEU: the
// rated world, a test's stubs) or when a record's look is not a list, and examLooks then reads every unit in play.
let LOOKREV = null;
const lookRevCalc = () => {
  if (typeof TREEU === 'undefined' || typeof DATA !== 'object' || !DATA) return null;
  const M = [DATA.gen, (DATA.x || {}).gen, TREEU && TREEU.gen];
  if (!lookView && LOOKREV && LOOKREV.M.every((G, i) => G === M[i])) return LOOKREV.R;
  const K = new Set(M.flatMap(G => (G && typeof G === 'object' ? Object.keys(G) : []))),
    by = new Map();
  let ok = true;
  K.forEach(x => {
    const L = (GX(x) || {}).look;
    if (!L) return;
    if (!Array.isArray(L)) return void (ok = false);
    L.forEach(y => (by.has(y) ? by.get(y).push(x) : by.set(y, [x])));
  });
  const R = ok ? {K, by} : null;
  if (!lookView && typeof queueMicrotask === 'function') {
    LOOKREV = {M, R};
    queueMicrotask(() => (LOOKREV = null));
  }
  return R;
};
const lookView = typeof dataView === 'function' ? dataView('lookRev', lookRevCalc) : null;
const lookRev = lookView || lookRevCalc;
const lookLeft = n => looksLeft(P, n, examLooks(n));
// And its confusion group met (docs/LEARNING.md "Confusion groups"): the exam opens once the unit's group partners that
// can open (matesLeft) are met; an exam already under way (s.ex) goes on. A unit whose record says noex has no exam of its
// own (a fish species: docs/reviews/2026-11-14-species-step1.md; its bar topped out at 95%, and the reserve's unit list still
// skips it: core.js reserveOf), unless its record says exam: 'group' too and its group's exam is on (grpOn, below).
// In the app, a view of the state version per unit (app.js stateViewBy), as the bar.
const examOnCalc = n => {
  const s = P[n] || {},
    g = GX(n) || {};
  return !s.mx && (!g.noex || grpOn(g)) && examOpen(s, P, n) && !lookLeft(n).length && (!!s.ex || !matesLeft(n).length);
};
const examOn = typeof stateViewBy === 'function' ? stateViewBy('examOn', examOnCalc) : examOnCalc;
// The species' group exam (docs/reviews/2026-11-23-fish-species-exams-design.md §3; Q395, REE-27 step 2; the decision:
// docs/decisions/2026-12-02-species-group-exam.md). A species unit (exam: 'group') has no exam of its own: its group is the
// species under one parent (sibs: its family's for the common names, its genus's for the scientific ones). The set is the
// group's species at their entry (examOn: met, not learned): one that reaches its entry joins, one learned leaves. The exam
// asks the species of the set that still need it, one at a time, the least recently asked first (grpNext), unannounced as the
// mastery exam's questions are (examSet: the same photo rule), EXAM.gap answers apart for the whole group (its latest s.ex.at,
// on the answer clock). It is passed (grpPassed, quiz.js answer) when every species of the set has its box ticked (bx 1: core.js
// bxStep, the replay's too), no variant group is left (varLeft) and TYPED.exam of the group's exam answers were typed and right
// (rule L9; grpTyped: the typed answers kept on the set's s.ex): the whole set is learned together (s.mx). When all but the typed
// answers is done, the exam goes on with typed questions (grpNext, examTyped). A miss on a species unticks its box and ends
// its s.ex, typed answers included (quiz.js answer), and the rest of the exam goes on. It waits for the sheet script that replays the boxes
// (EXAMS_SHEET: rule D4); until then a species has no exam, as before. EXAMS_SHEET is the script that replays the boxes
// (v255, REE-27 step 1, #1718: an older script's replay would drop them at the next adoption), a version already live, so it
// needs no assignment at merge. Where there is no sync.js (the tools, the unit tests) the exam is on.
const EXAMS_SHEET = 255;
const examsOn = () => typeof sheetV !== 'function' || sheetV() >= EXAMS_SHEET;
const grpOn = (g = {}) => g.exam === 'group' && examsOn();
const grpOf = n => {
  const g = GX(n) || {};
  return grpOn(g) ? g : null;
};
// A box that waits for another day: one qualifying answer today (bx -(day + 2)); a second one today would not tick it.
const boxWait = n => {
  const b = (P[n] || {}).bx;
  return typeof b === 'number' && b < 0 && bxDay(Date.now()) <= -b - 2;
};
// What a species still asks of the exam: a variant group right (varLeft), or its box ticked on a day other than its first.
const grpNeeds = n => varLeft(n).length > 0 || ((P[n] || {}).bx !== 1 && !boxWait(n));
// The set of n's group now.
const grpSet = n => ((grpOf(n) || {}).sibs || []).filter(examOn);
// The typed right answers of the group's exam (s.ex.t, kept on each species of the set until a miss on it), and whether the
// set is done but for them: every species ticked, no variant group left.
const grpTyped = S => S.reduce((t, m) => t + (((P[m] || {}).ex || {}).t || 0), 0);
const grpDone = S => S.length > 0 && S.every(m => (P[m] || {}).bx === 1 && !varLeft(m).length);
// The species the group's exam asks next: of the set, those that still need it, the one asked least recently (s.ex.at; one never
// asked, or whose exam a miss ended, comes first), then in the group's order. '' when none does.
// In the app, a view of the state version per group (its first species: every species of the group asks, once per answer).
const grpNextCalc = n => {
  const at = m => ((P[m] || {}).ex || {at: -1}).at;
  const S = grpSet(n),
    L = S.filter(grpNeeds);
  // Done but for the typed answers: any species of the set will do (examTyped types the question).
  return (L.length || !grpDone(S) || grpTyped(S) >= TYPED.exam ? L : S).reduce((a, m) => (a && at(a) <= at(m) ? a : m), '');
};
const grpNextView = typeof stateViewBy === 'function' ? stateViewBy('grpNext', grpNextCalc) : grpNextCalc;
const grpNext = n => grpNextView(((GX(n) || {}).sibs || [n])[0]);
// The species a right answer on n learns now: the whole set, once every one of it has its box ticked, no variant group is left
// and TYPED.exam typed right answers of the group's exam are kept (rule L9).
const grpPassed = n => {
  const S = grpSet(n);
  return grpDone(S) && grpTyped(S) >= TYPED.exam ? S : [];
};
// The species' box at each answer, as the full replay keeps it (core.js replayProgress: bxStep, bxQualifies; the log is the
// reference, the next replay gives the same), for quiz.js answer and the rated world. boxQual, read before the scorer moves the
// bar and the photo memory: whether a right answer on species n qualifies (an exam question, or photos never shown, files, at
// Advanced). boxAnswer, after it: n's box, and the box of species c given as the answer for another ('' none), unticked by the
// miss; t the answer's time in ms.
const boxQual = (n, good, exq, files) => !!good && bxSpecies(n) && bxQualifies(exq, barOf(P[n] || {}, P, n), files, shownAll());
function boxAnswer(n, good, qual, c, t) {
  if (bxSpecies(n) && P[n]) {
    const b = bxStep(P[n].bx, good, qual, t);
    if (b === undefined) delete P[n].bx;
    else P[n].bx = b;
  }
  if (c && bxSpecies(c) && P[c]) delete P[c].bx;
}
// The units a right answer on species n learns now (grpPassed): their mark (s.mx, now) set, their exam record gone. [] when none.
function grpLearn(n) {
  const won = grpOf(n) ? grpPassed(n) : [];
  const now = Date.now();
  won.forEach(m => {
    P[m].mx = now;
    delete P[m].ex;
  });
  return won;
}
// The gap since the exam's last question (s.ex.at, quiz.js answer) counts on the answer clock (tally). A group's exam is
// spaced from the latest question of any of its species, and asks the next one (grpNext) only.
const examReady = n => {
  if (!examOn(n)) return false;
  if (!grpOf(n)) return !(P[n] || {}).ex || tally() - P[n].ex.at >= EXAM.gap;
  const last = Math.max(-Infinity, ...(GX(n).sibs || []).map(m => ((P[m] || {}).ex || {at: -Infinity}).at));
  return grpNext(n) === n && tally() - last >= EXAM.gap;
};
// The ultimate exam (REE-27 step 4; docs/reviews/2026-11-23-fish-species-exams-design.md §4; the decision:
// docs/decisions/2026-12-03-ultimate-exam-app.md). A subject with a score tree (core.js treeScore: its credit is its
// species', so it reaches species) shows at most ULT.cap until it is passed (core.js ultPct). It is announced: it opens on
// My progress once the % before the cap (treeScore pre) is ULT.cap or more, the player starts it there, can stop (leave
// the page) and resume; ULTX.n questions, at most ULTX.miss misses, stopping at the miss after that, when failing is
// certain. Its state is on the level record (core.js merge.js ultKeep): ux {t0 its start, k answered, ok right, ts the
// last change, at the answer clock then, e 'f' failed or 'p' passed}, never deleted (a merge keeps the later ts: a failure
// or a new start is a newer ux), and um, the time it was passed. After a failure it opens again ULTX.wait answers later on
// the answer clock (tally). Keyed on the subject's score tree, never on its name (rule S1): the fish and the sea slugs.
// Starting values, the integrator's calls (design note §8): the wait, the photo band (ULTX.band, the quantiles of the unit's
// rated difficulty), the draw by the score's weights with each family once, typed at the unit's usual share.
const ULTX = {n: 150, miss: 7, wait: 100, band: [0.5, 0.9]};
const ultTree = () => {
  const U = typeof UNITS === 'object' ? UNITS[SUBJ.id] : null;
  return SUBJ.score && U && U.tree ? U.tree() : null;
};
const ultOf = () => (P[LEVEL] || {}).ux || null;
const ultMiss = x => Math.max(0, ((x && x.k) || 0) - ((x && x.ok) || 0));
// 'off' (no score tree), 'passed' (um), 'run' (under way), 'wait' (failed, ULTX.wait answers not past), 'open' (the % before
// the cap at ULT.cap or more), else 'closed'.
function ultState() {
  if (!ultTree()) return 'off';
  const L = P[LEVEL] || {},
    x = L.ux;
  if (L.um) return 'passed';
  if (x && !x.e) return 'run';
  if (x && x.e === 'f' && tally() - (Number(x.at) || 0) < ULTX.wait) return 'wait';
  const h = headScore();
  // (its state lives on the level record, which the first answer makes: core.js scoreAnswer)
  return h && h.pre >= ULT.cap && P[LEVEL] ? 'open' : 'closed';
}
// The answers left before it opens again after a failure (0 when it is not waiting).
const ultWait = () => (ultState() === 'wait' ? Math.max(1, ULTX.wait - (tally() - (Number(ultOf().at) || 0))) : 0);
// Started (My progress's Start): a new ux, the last failure's replaced by a newer one. False when it is not open.
function ultStart() {
  if (ultState() !== 'open') return false;
  const now = Date.now();
  P[LEVEL].ux = {t0: now, k: 0, ok: 0, ts: now, at: tally()};
  if (typeof stateBump === 'function') stateBump('rec');
  return true;
}
// After an ultimate question was answered and recorded (quiz.js answer, the rated world): 'pass', 'fail' or 'run'.
function ultAnswer(good) {
  const x = ultOf();
  if (ultState() !== 'run') return '';
  const now = Date.now(),
    y = {...x, k: (x.k || 0) + 1, ok: (x.ok || 0) + (good ? 1 : 0), ts: now, at: tally()};
  if (ultMiss(y) > ULTX.miss) y.e = 'f';
  else if (y.k >= ULTX.n) ((y.e = 'p'), (P[LEVEL].um = now));
  P[LEVEL].ux = y;
  if (typeof stateBump === 'function') stateBump('rec');
  return y.e === 'p' ? 'pass' : y.e === 'f' ? 'fail' : 'run';
}
// The units it asks, with their weights: every unit of the score tree the player has met and has in play, each weighted as
// the score weighs it (core.js treeScoreTree: rankWeights over the species' observers), a trunk unit (a fish family, a sea
// slug genus) by its species, a genus off the trunk by its species, a species's units by its own. A genus on the trunk
// takes its species' weight once, as a trunk unit, never again from its species' genus place: the fish never meet it, and
// the sea slugs' genera would otherwise take 2/3 of the drawn questions (126 of 150 on genera, 84%, against 58% on the
// fish's families; docs/reviews/2026-12-04-seaslug-score-tree-study.md §3.4). One rule for every tree subject (rule S1).
// fam: whether it is a trunk unit (asked at least once each, in its slot).
function ultUnits() {
  const T = ultTree();
  if (!T) return [];
  const play = new Set(pool()),
    met = introducedFn(),
    w = new Map(),
    fam = new Set(),
    add = (n, x) => n && play.has(n) && met(n) && w.set(n, (w.get(n) || 0) + x);
  (T.f || []).forEach(([u, x]) => (add(u, x), fam.add(u)));
  (T.s || []).forEach(([x, g, sp, names]) => {
    if (!fam.has(g)) add(g, x);
    add(sp, x);
    (names || []).forEach(n => add(n, x / names.length));
  });
  return [...w].map(([n, x]) => ({n, w: x, fam: fam.has(n)}));
}
// Its photos of unit n: one photo alone (examPics: never a photo of several, this player's reserve among them) whose rated
// difficulty lies within the unit's ULTX.band quantiles (hard but recognisable: design note §4); then, as the mastery exam
// draws (examSet), this player's reserved observations never shown, else any observation never shown, else the least seen
// (an exam may reuse seen photos). [] when the unit has no such photo.
function ultPics(n) {
  const {two, need, pics} = examPics(n),
    lab = v => (two && v === 'macro' ? 'close' : v),
    L = need.flatMap(v => pics(v).map(p => ({...p, view: lab(v)})));
  if (!L.length) return [];
  const d = new Map(L.map(p => [p, photoDiff(n, p)])),
    ds = [...d.values()].sort((a, b) => a - b),
    q = x => ds[Math.min(ds.length - 1, Math.floor(x * (ds.length - 1) + 0.5))],
    [lo, hi] = [q(ULTX.band[0]), q(ULTX.band[1])],
    band = L.filter(p => d.get(p) >= lo - 1e-9 && d.get(p) <= hi + 1e-9);
  // Never a photo, or a sibling of one, in the session's window (SEENQ) while another is left, as examSet.
  const B = leastRecent(band.length ? band : L, p => [p]),
    ps = (P[n] || {}).ps || {},
    seen = shownAll(),
    obs = p => p.o || p.f,
    // an observation is seen when any of its photos was, in the band or not (as examSet reads the whole unit)
    seenObs = new Set(L.filter(p => seen.has(p.f) || (ps[p.f] || [0])[0]).map(obs)),
    never = p => !seen.has(p.f) && !(ps[p.f] || [0])[0] && !seenObs.has(obs(p)),
    held = B.filter(p => p.ho && never(p)),
    fresh = B.filter(never);
  return held.length
    ? held
    : fresh.length
      ? fresh
      : B.slice()
          .sort((a, b) => (ps[a.f] || [0])[0] - (ps[b.f] || [0])[0])
          .slice(0, 3);
}
// The unit of question k (0 from the first) of the exam started at t0: ULTX.n slots, the families' spread evenly among them
// in an order of their own for this exam (core.js hash53 of t0 and the unit, so a resumed exam keeps it), each asked once;
// every other question drawn by the units' weights, never one of the last 4 asked (ultLast) nor a family whose slot comes
// in the next 4, while another is left. skip: units with no photo to ask.
let ultLast = [];
function ultUnit(k, t0, skip = new Set()) {
  const W = ultUnits().filter(u => !skip.has(u.n)),
    key = new Map(W.filter(u => u.fam).map(u => [u.n, hash53(t0 + '|' + u.n)])),
    F = [...key.keys()].sort((a, b) => (key.get(a) < key.get(b) ? -1 : 1)),
    slot = i => {
      const j = Math.ceil((i * F.length) / ULTX.n);
      return j < F.length && Math.floor((j * ULTX.n) / F.length) === i ? F[j] : '';
    };
  if (slot(k)) return slot(k);
  const soon = [1, 2, 3, 4].map(i => slot(k + i)).filter(Boolean),
    R = W.filter(u => !ultLast.includes(u.n) && !soon.includes(u.n));
  return (R.length ? R : W).length ? wpick(R.length ? R : W, u => u.w).n : '';
}
// The next question: {t, set, typed, ch} (set as examSet's: one photo, no hint; ch the choices with every trap, as the
// mastery exam's; typed at the unit's usual share, typedP), or null when nothing can be asked. quiz.js shows it, the rated
// world plays it; the answer is logged |u (quiz.js answer; core.js fmtOf 'ultimate').
function ultQuestion() {
  const x = ultOf();
  if (ultState() !== 'run') return null;
  const skip = new Set();
  for (let i = 0; i < 20; i++) {
    const t = ultUnit(x.k || 0, x.t0 || x.ts || 0, skip);
    if (!t) return null;
    const L = ultPics(t);
    if (!L.length) {
      skip.add(t);
      continue;
    }
    ultLast = [...ultLast.filter(n => n !== t), t].slice(-4);
    const typed = Math.random() < typedP(t),
      ch = typed ? [] : shuffle([t, ...distractors(t, pool(), 3, introducedFn())]);
    return {t, set: {shown: [pick(L)], hint: null, reveal: [], ult: 1, ...(typed ? {typed: 1} : {})}, typed, ch};
  }
  return null;
}
// A learned genus stays learned through one miss and is lost on a second one before right answers bring it back up
// (core.js keepsMark: the domain score at DOM.KEEP or above, about one miss below the exam's entry; a record not rebuilt
// yet, s.pg at PROG.M × (1 − PROG.A)), so a single slip does not take it away.
const mxKept = n => keepsMark(P[n], P, n); // core.js keepsMark, the replay's rule too (replayProgress lm)
function missing(n) {
  const s = P[n] || {},
    m = [];
  if (s.mx) return m;
  const left = lookLeft(n),
    mates = s.ex ? [] : matesLeft(n).filter(x => !left.includes(x)),
    names = L => (typeof andList === 'function' ? andList : X => X.join(', '))(L.map(unameT));
  if (!examOpen(s, P, n))
    m.push(
      `more right answers, most of all on hard photos and typed ones (so far you would name about ${Math.round(100 * genScore(n))}% of its photos)`
    );
  if (left.length) m.push(`being asked beside its look-alike${left.length > 1 ? 's' : ''} ${names(left)}`);
  if (mates.length) m.push(`meeting its look-alike${mates.length > 1 ? 's' : ''} ${names(mates)}`);
  if (examOpen(s, P, n) && !left.length && !mates.length && grpOf(n)) {
    // A species: its group's exam (grpPassed), its box and the other species of the group at their entry.
    const rest = grpSet(n).filter(x => x !== n && (P[x] || {}).bx !== 1);
    if (s.bx !== 1) m.push('the species exam: right answers on two different days, some of them slipped unannounced into the Quiz');
    if (rest.length) m.push(`the others of its group at the exam, to finish theirs: ${names(rest)}`);
    const S = grpSet(n);
    if (s.bx === 1 && !rest.length && grpDone(S) && grpTyped(S) < TYPED.exam)
      m.push(
        `typed right answers in its group's exam: ${grpTyped(S)} of ${TYPED.exam} so far, among the questions slipped unannounced into the Quiz`
      );
  } else if (examOpen(s, P, n) && !left.length && !mates.length)
    m.push(
      `the mastery exam: ${EXAM.n} hard questions on it, slipped unannounced into the Quiz, all right, at least ${TYPED.exam} of them typed from memory`
    );
  // Its variant groups not answered right yet (varLeft): the exam asks them.
  const VW = {juv: 'its juveniles', ph: 'its sexes or colour phases'},
    vl = varLeft(n);
  if (vl.length) m.push(`a right answer on ${vl.map(g => VW[g]).join(' and on ')}`);
  return m;
}
// Progress of a genus, 0 to 1 (core.js scoreOf): the domain score up to 95% (barOf), each exam question passed fills a
// fifth of what is left, the passed exam makes it 100%.
// In the app, a unit's bar is a view of the state version (app.js stateViewBy, per unit): computed once per version.
const genScoreCalc = n => scoreOf(P[n], P, n); // the false-alarm correction reads the whole record (core.js faOf)
const genScore = typeof stateViewBy === 'function' ? stateViewBy('genScore', genScoreCalc) : genScoreCalc;
// Mastery levels (named steps on the way, a diver's ladder every RA knows; docs/ARCHITECTURE.md): the step of a genus
// from its % (genScore), the same colours on My progress. 0 not seen; 1 Snorkeler under 50%; 2 Open Water from 50%;
// 3 Advanced from 80%; 4 Divemaster from the mastery exam's entry (examOn: core.js examOpen, DOM.EX, and pair coverage);
// 5 Instructor, the exam passed (s.mx, "learned" in the code). The thresholds only name points on the % (after Khan
// Academy's Familiar 50 / Proficient 80 / Mastered 100).
const MASTERY = [
  ['Not seen', ''],
  ['Snorkeler', '<rect x="2.5" y="8" width="13" height="7.5" rx="3.2"/><path d="M9 15.5v-2.2M19.5 3v11a4.5 4.5 0 0 1-4.5 4.5h-1.5"/>'],
  ['Open Water', '<rect x="8" y="7" width="8" height="14" rx="3.2"/><path d="M10.5 7V4.5h3V7M12 4.5V2.5M15 3h3"/>'],
  // Two tanks side by side (a twinset: more gas, deeper dives), so the step up from Open Water's one tank reads at a glance.
  [
    'Advanced',
    '<rect x="3" y="7" width="7.5" height="14" rx="3"/><rect x="13.5" y="7" width="7.5" height="14" rx="3"/><path d="M5.5 7V4.5h2.5V7M16 7V4.5h2.5V7M8 4.5h8"/>'
  ],
  ['Divemaster', '<path d="M5 21.5V2.5"/><rect x="5" y="3.5" width="15" height="10.5" rx="1.2"/><path d="M5 14 20 3.5"/>'],
  ['Instructor', '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v4.8c0 1.6 2.7 3.2 6 3.2s6-1.6 6-3.2V11M22 9v6"/>']
];
const LV_AT = [0.5, 0.8, DOM.EX]; // Open Water, Advanced, Divemaster (the exam's entry: examOpen)
const lvStepCalc = n => {
  const k = level(n)[0];
  if (k === 'new') return 0;
  if (k === 'ok') return 5;
  const g = genScore(n) + 1e-9;
  return 1 + LV_AT.slice(0, 2).filter(x => g >= x).length + (examOn(n) ? 1 : 0);
};
// In the app, the levels are a view of the state version (app.js stateView): lvTable holds the level of every unit with a
// record (its bar and its exam entry computed once each per version), and a unit with no record is at 0 (level: 'new').
// lvSteps() reads one table for a whole loop (the achievements, My progress: one read of the view, not one per unit);
// lvStep(n) for one unit. The same values as lvStepCalc by construction: a key of P that names no unit of the data (GX)
// is left out of the table and computed when read. Outside the app (no stateView: the rated world, the tests), computed.
const lvTableCalc = () =>
  new Map(
    Object.keys(P)
      .filter(n => P[n] && GX(n))
      .map(n => [n, lvStepCalc(n)])
  );
const lvTable = typeof stateView === 'function' ? stateView('lvTable', lvTableCalc) : null;
const lvSteps = () => {
  if (!lvTable) return lvStepCalc;
  const T = lvTable();
  return n => (!P[n] ? 0 : T.has(n) ? T.get(n) : lvStepCalc(n));
};
const lvStep = n => lvSteps()(n);
// The icon of a level (24 px grid, 1.75 stroke, currentColor: the app's icon set), with its name for screen readers.
const lvIcon = (k, cls = 'lvi') =>
  MASTERY[k][1]
    ? `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${MASTERY[k][0]}">${MASTERY[k][1]}</svg>`
    : '';
const progPct = (L = slateGenera()) => Math.round((100 * L.reduce((t, n) => t + genScore(n), 0)) / L.length);
// The subject's global score and its components when it has one (core.js SUBJECTS score: the fish), from one computation
// (core.js treeScore over its tree, app.js UNITS tree); null otherwise.
// The sheet ranks the leaderboard by it (Code.gs board_), so the leaderboard and My progress show one scale.
// In the app, a view of the state version (app.js stateView): headScoreCalc computes it once per version for its readers
// (the header pill, My progress, the circle-3 gate app.js treeC3, the achievements); its readers never change it. Each
// unit's bar is read through genScore, the view the draw and the levels already compute in the same version, so an
// answer computes a met unit's bar once (core.js treeScore bar).
const headScoreCalc = () => {
  const U = typeof UNITS === 'object' ? UNITS[SUBJ.id] : null,
    T = SUBJ.score && U && U.tree ? U.tree() : null;
  return T ? treeScore(P, T, SUBJ.score, genScore) : null;
};
const headScore = typeof stateView === 'function' ? stateView('headScore', headScoreCalc) : headScoreCalc;
// The headline % (the header pill, My progress's ring, the achievements, the update card): the subject's global score,
// else the mean of its units' bars (progPct).
const headPct = (L = slateGenera()) => {
  const h = headScore();
  return h ? h.pct : progPct(L);
};
function level(n) {
  const s = P[n];
  if (!s || (s.ok + s.ko === 0 && !s.h)) return ['new', 'Not seen'];
  // "Review": shaky, the same chance x the draw weighs (drawW), under OPEN.P on an average photo with 4 choices.
  if (shaky(n)) return ['weak', 'Review'];
  if (s.mx) return ['ok', 'Learned'];
  return ['mid', 'Learning'];
}
// What a player is shown (My progress, the genus sheet): "Review" (an amber dot) only once the genus has REVIEW_MIN
// answers; before that it is still being learned, so a first session's misses do not read as a list of failures. The
// game itself still gives such a genus more questions (level).
const REVIEW_MIN = 5;
const shownLevel = n => {
  const l = level(n),
    s = P[n] || {};
  return l[0] === 'weak' && (s.ok || 0) + (s.ko || 0) < REVIEW_MIN ? ['mid', 'Learning'] : l;
};

// Wrong choices get harder as the player gets better at the target genus (Pierre's words:
// docs/decisions/2026-11-18-decisions-from-app-comments.md): how many of the 3 are look-alike traps (`look` both ways,
// then the confusion scores) follows the genus's ability on FORMAT (above), rounded at random; a mistake drops the
// ability, so the choices ease off again. While traps are few, the others are easy: genera sharing no IMR growth form
// with the target (imrFormsOf), other IMR lecture groups first; with two traps in, the last is any genus (family first).
const trapsFor = (t, shift = 0) => {
  const x = formatAt(ability(t) + shift)[0];
  return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0);
};
// Confusion score of genus n beside target t: how often players mix the two up when both are offered
// (every RA pooled, ?stats=1 conf), starting from a prior: the declared look-alikes (IMR lecture, Coral Finder) high, then
// the same family, then a shared growth form. With few answers the prior rules; with many, the real mix-ups do, so a pair
// nobody confuses fades and an undeclared pair players do confuse becomes a trap (core.js CONF, confScore).
const isLook = (t, n) => GX(t).look.includes(n) || GX(n).look.includes(t);
// Personal path: the pooled score is then the prior for this player's own answers on the pair
// (core.js pairConf: offered together, mixed up), worth CONF.W offers, so the player's weight is offers / (offers + 8).
// A pair this player keeps mixing up becomes a trap and a duel for them, one they now tell apart fades back to the pool.
// Performance only, never time.
// The pair's score over every player (pooled answers on top of the declared prior), before this player's own record.
// confPrior: the prior of a pair, look the declared test (isLook here; the confusion groups' own, declared, above).
// A data look-alike seeded by the subject's data (dataSeed, below) starts from the declared look-alikes' prior.
const confPrior = (t, n, look) =>
  look || dataSeed(t, n)
    ? CONF.LOOK
    : GX(n).fam === GX(t).fam
      ? CONF.FAM
      : imrFormsOf(n).some(f => imrFormsOf(t).includes(f))
        ? CONF.FORM
        : CONF.BASE;
// A pair's prior reads each unit's part of it: its declared look-alikes, its data look-alikes (dataSeed) and its family
// (confUnit), and its growth forms (formsOf), views of the data version per unit (computed where a part of this file
// runs alone): every pair read its two records and computed their forms again, many pairs a question. null for a name
// with no record (its pair is computed as confPrior is).
const confUnitCalc = n => {
  const g = GX(n);
  return g ? {look: g.look, dl: g.dl || [], fam: g.fam} : null;
};
const confUnit = typeof dataViewBy === 'function' ? dataViewBy('confUnit', confUnitCalc) : confUnitCalc;
const formsOf = typeof dataViewBy === 'function' ? dataViewBy('imrForms', n => imrFormsOf(n)) : n => imrFormsOf(n);
// U, F: confUnit and formsOf, or one read of each for a loop (pooledConfFn). The prior is confPrior(t, n, isLook(t, n)).
function pooledConf(t, n, U = confUnit, F = formsOf) {
  const k = PCONF[t < n ? t + '|' + n : n + '|' + t],
    a = U(t),
    b = U(n);
  if (!a || !b) return confScore(k, confPrior(t, n, isLook(t, n)));
  return confScore(
    k,
    a.look.includes(n) || b.look.includes(t) || a.dl.includes(n) || b.dl.includes(t)
      ? CONF.LOOK
      : b.fam === a.fam
        ? CONF.FAM
        : F(n).some(f => F(t).includes(f))
          ? CONF.FORM
          : CONF.BASE
  );
}
// pooledConf for a loop with nothing written during it: the units' parts read through one read of each view.
const pooledConfFn = () => {
  const U = confUnit.fn ? confUnit.fn() : confUnit,
    F = formsOf.fn ? formsOf.fn() : formsOf;
  return (t, n) => pooledConf(t, n, U, F);
};
// pc: pooledConf, or pooledConfFn's for a loop.
function confOf(t, n, pc = pooledConf) {
  return confScore(pairConf(P, t, n), pc(t, n));
}
// Traps = the genera most confused with the target (a little shuffle among close scores, so every likely pair gets tried).
const confusable = (t, n, pc) => confOf(t, n, pc) >= CONF.TRAP;
// Known mix-ups (docs/LEARNING.md "Known mix-ups"): a question on t among choices that hold a
// genus this player mixes up with t more than everyone does is that much harder for them (core.js confGap, in logits:
// the player's own score of the pair against the pooled one; the most over the choices). The expected success, the Elo
// step, the progress and the photo's aim all take it. Only with 3 or more plausible choices (k): on 2-choice contrast
// questions it made the prediction worse.
const confTerm = (t, chs, k) =>
  k >= 3 ? Math.max(0, ...chs.filter(n => n !== t && GX(n)).map(n => confGap(pairConf(P, t, n), pooledConf(t, n)))) : 0;
// Look-alikes from the data (core.js dataLook; docs/LEARNING.md "Look-alikes from the data"): a pair no
// source declares, offered together CONF.N times or more and mixed up so often that its pooled score (pooledConf)
// reaches CONF.TRAP. Such pairs join the declared ones in the duels and the Again (quiz.js duelPick) and on the genus
// sheet's "Don't confuse with" (learn.js lookHub). A seeded pair (dataSeed: one iNaturalist's identifications show) is
// one from the start, on the declared prior (confPrior), and stays one while its pooled score does: unlike a declared
// pair, the players' answers can drop it.
const isDataLook = (a, b) => {
  if (a === b || !GX(a) || !GX(b) || isLook(a, b)) return false;
  if (dataSeed(a, b)) return pooledConf(a, b) >= CONF.TRAP;
  const c = PCONF[a < b ? a + '|' + b : b + '|' + a];
  return !!c && c[0] >= CONF.N && dataLook(c, pooledConf(a, b));
};
// The data look-alikes a subject's data seeds (app.js treeGenera dl: the sea slug genera only iNaturalist's
// identifications show as look-alikes, tools/seaslug_game.py genus_looks), either way round.
function dataSeed(a, b) {
  return ((GX(a) || {}).dl || []).includes(b) || ((GX(b) || {}).dl || []).includes(a);
}
// The pairs of the list L that are look-alikes from the data, each [A, B] in alphabetical order: the pooled pairs (a pair
// never offered together cannot qualify) and the seeded ones (dataSeed).
const dataLooks = (L = [...slateGenera(), ...bonusList()]) => {
  const K = new Set(Object.keys(PCONF));
  L.forEach(a => ((GX(a) || {}).dl || []).forEach(b => K.add(a < b ? a + '|' + b : b + '|' + a)));
  return [...K]
    .map(k => k.split('|'))
    .filter(([a, b]) => L.includes(a) && L.includes(b) && isDataLook(a, b))
    .map(p => p.sort());
};
// A choice's label as its button shows it (app.js unameT: the unit's name), compared as typed (letters only, core.js
// typeNormAll: Yellowtail / Yellow-tail wrasse read as one). Two units may carry the same name (two fish species may
// share a common name), but a question never shows two choices of one label (distractors).
const labelKey = x =>
  String(x)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z]/g, '');
const choiceKey = n => labelKey((GX(n) || {}).name || n);
// The labels a choice must not carry on a question about unit t: its own, and every other name its record lists (also:
// a fish species' listed common names with their spellings, app.js treeGenera), since each of them names t too
// (typed, any of them is right). Outside IMR, "Longnose butterflyfish" is the main name of F. longirostris and
// a listed name of F. flavissimus: never a wrong choice on a photo of F. flavissimus.
const choiceKeys = t => new Set([choiceKey(t), ...((GX(t) || {}).also || []).map(labelKey)].filter(Boolean));
// Whether the choice o names unit t (its label is one of t's: choiceKeys), so it is never a wrong choice on a question
// about t, an "Again" included (quiz.js planPhoto).
const choiceNames = (o, t) => o !== t && choiceKeys(t).has(choiceKey(o));
// The units of L whose label no unit before them in L, nor any of taken, carries: the first of each label kept.
// key: choiceKey, or choiceKeyFn's for a loop.
const choiceApart = (L, taken = [], key = choiceKey) => {
  const seen = new Set(taken.map(key));
  return L.filter(n => !seen.has(key(n)) && seen.add(key(n)));
};
// The labels for a loop with nothing written during it (distractors): a view of the data version per unit and per IMR
// answer, the answer in the key (imrNow, read once): a species named by its common name is labelled with the player's
// first common name (app.js treeGenera name, cnFirst), the IMR name for a player at IMR, so each key's label is computed
// under its answer. Only a subject that names its species by their common names (SUBJECTS names cn: its tree's species
// units) has such labels; another reads no answer (0). Where a part of this file runs alone, choiceKey itself.
const choiceKeyView = typeof dataViewBy === 'function' ? dataViewBy('choiceKey', k => choiceKey(k.slice(2))) : null;
const choiceKeyFn = () => {
  if (!choiceKeyView) return choiceKey;
  const imr = (SUBJ.names || []).includes('cn') && typeof imrNow === 'function' && imrNow() ? 1 : 0,
    f = choiceKeyView.fn();
  return n => f(imr + ':' + n);
};
// The class of unit n a question's choices, groups and traps stay in (app.js kindRank: its rank and its kind of name, a
// species by its scientific name apart from one by its common name); its rank alone (rankOf) where app.js is not loaded.
// mimUnit, mimMix and groupsNow, above, read it too (once the file is in).
const rankKind = n => (typeof kindRank === 'function' ? kindRank(n) : typeof rankOf === 'function' ? rankOf(n) : '');
// rankKindFn(): rankKind for a loop with nothing written during it (app.js keyView fn: the data version read once, then
// each unit's class a lookup).
const rankKindFn = () => (typeof kindRank === 'function' ? (kindRank.fn ? kindRank.fn() : kindRank) : rankKind);
// wide: false keeps a ranked target's choices to list (the custom quiz's selection: it names no unit of its rank outside).
// sc: the pair scores of one question kept across its calls (offerScores: the offers over the whole tree), {pc: the
// pooled score, co: confOf's, pm: the pooled scores co has read, by 't|n'}, the same numbers; none: each read here.
function distractors(t, list, traps = trapsFor(t), known = introducedFn(), wide = true, sc = null) {
  // Choices of the target's class only (rankKind: its rank and kind of name): a fish scientific genus among genera, an
  // entry among entries, a species by its scientific name among the scientific names.
  // A ranked unit (a fish genus) may name any unit of its rank (app.js rankUnits): the ones in play stay first among the
  // genera met, the others make up the three (a family with one genus in play still gets three choices).
  // Never a choice of the target's label or of another name it lists (choiceKeys), nor two of one label (choiceApart):
  // of two units of one label, the one the rules below rank first is kept and the next one takes the other's place.
  // The loops below write nothing: each view they read is read once for all of them (rankKindFn, choiceKeyFn,
  // pooledConfFn, formsOf.fn), as known is (introducedFn); where a part of this file runs alone, the functions themselves.
  const rk = rankKind(t),
    tk = choiceKeys(t),
    kr = rankKindFn(),
    ck = choiceKeyFn(),
    pc = sc ? sc.pc : typeof pooledConfFn === 'function' ? pooledConfFn() : pooledConf,
    fm = typeof formsOf === 'function' ? (formsOf.fn ? formsOf.fn() : formsOf) : imrFormsOf;
  list = list.filter(n => kr(n) === rk);
  if (rk && wide) list = [...new Set([...list, ...rankUnits(rk)])];
  list = list.filter(n => n === t || !tk.has(ck(n)));
  // each pair's score read once (own: the player's, kept for the traps below)
  const own = new Map(),
    ranked = list
      .filter(n => n !== t)
      // the pair's score for this player (confOf), whose threshold is confusable's
      .map(n => [n, own.set(n, sc ? sc.co(t, n) : confOf(t, n, pc)).get(n) * (0.8 + 0.4 * Math.random())])
      .sort((a, b) => b[1] - a[1])
      .map(x => x[0]);
  // A player who tells every look-alike apart (an expert) still gets the hardest choices the level asks for: the traps
  // left over come from the pairs other players confuse most, then the declared look-alikes, instead of easy genera.
  // Traps only among the genera met (`known`): a look-alike never seen is no trap for a beginner, only a name to guess.
  const mine = ranked.filter(n => known(n) && own.get(n) >= CONF.TRAP),
    pooled = list
      .filter(n => n !== t && known(n) && !mine.includes(n))
      // (the offers' scores: read with the player's above)
      .map(n => [n, sc && sc.pm.has(t + '|' + n) ? sc.pm.get(t + '|' + n) : pc(t, n)])
      .filter(x => x[1] >= CONF.TRAP)
      .sort((a, b) => b[1] - a[1])
      .map(x => x[0]),
    look = choiceApart([...mine, ...pooled], [], ck),
    out = look.slice(0, traps),
    left = list.filter(n => n !== t && !look.includes(n));
  // Exactly `traps` traps when other genera met exist; genera never met only to make up the three.
  if (traps >= 2)
    return choiceApart(
      [...out, ...ranked.filter(n => known(n) && !look.includes(n)), ...look.slice(traps), ...ranked.filter(n => !known(n))],
      [],
      ck
    ).slice(0, 3);
  const T = GX(t);
  const tf = fm(t),
    apart = n => !fm(n).some(f => tf.includes(f));
  const easy = left.filter(apart),
    far = easy.filter(n => GX(n).ig !== T.ig);
  // Easy choices spread over different growth forms too: three mushroom corals beside a massive target would give the
  // answer away as the odd one out.
  // Easy wrong choices come from genera the player has already met (`known`: on a card or asked) before any other, even
  // at the cost of the spread of forms: a beginner is not asked to choose between names never seen, and the first
  // questions stay among the genera of the first cards.
  const rank = L => [
    ...shuffle(L.filter(n => far.includes(n))),
    ...shuffle(L.filter(n => easy.includes(n) && !far.includes(n))),
    ...shuffle(L.filter(n => !easy.includes(n)))
  ];
  const met = rank(left.filter(known)),
    other = rank(left.filter(n => !known(n))),
    used = new Set(out.flatMap(n => fm(n))),
    res = [...out];
  const add = (L, spread) =>
    L.forEach(n => {
      if (res.length >= 3 || !choiceApart([n], res, ck).length || (spread && fm(n).some(f => used.has(f)))) return;
      res.push(n);
      fm(n).forEach(f => used.add(f));
    });
  add(met, true);
  add(met, false);
  // Still short (a beginner who has met only a few genera): a look-alike met beats a name never seen.
  add(look.filter(known), false);
  add(other, true);
  add(other, false);
  return res.slice(0, 3);
}
// Elo, the progress and the photo's aim (aimOff) count a guess as 1 in (target + the plausible wrong choices) while traps
// are few (0 or 1): easy choices from other growth forms are not plausible, so such a question is scored as a 2- or
// 3-choice one (a right answer there proves less, and its photo is harder). From 2 traps on, every choice counts.
// also: the unit a photo of the mimicry class makes a trap (mimUnit), plausible on that photo whatever its scores.
const plausibleK = (t, choices, also = null) => {
  const tf = imrFormsOf(t);
  return Math.max(2, choices.filter(n => n === t || n === also || confusable(t, n) || imrFormsOf(n).some(f => tf.includes(f))).length);
};
// The choices ch of a question on t with u, the unit its photo of the mimicry class resembles (mimUnit), among them: in
// the place of the wrong choice that carries u's label, else of the weakest look-alike among them (the traps trapsFor
// gave, as distractors finds them), so the question keeps its number of traps, else of the one least confused with t;
// ch itself when u is there.
function mimTrap(t, ch, u) {
  const W = ch.filter(n => n !== t);
  if (!u || ch.includes(u) || !W.length) return ch;
  const look = W.filter(n => confusable(t, n) || pooledConf(t, n) >= CONF.TRAP),
    least = L => L.reduce((a, n) => (confOf(t, n) < confOf(t, a) ? n : a)),
    out = W.find(n => choiceKey(n) === choiceKey(u)) || least(look.length ? look : W);
  return ch.map(n => (n === out ? u : n));
}
// Custom quiz (docs/LEARNING.md "Custom quiz: the photo quiz on the genera the player picks"): the photo quiz limited to
// the genera the player picks (quiz.js quizCustom, planPhoto), with all its rules but the mastery exam (rule L9: the
// selection may hold no look-alike); only the genus asked and the wrong choices change:
// - the selection in play (customOf): the genera saved (CUSTOM.KEY, synced) that are in the game now (pool), in the
//   game's order; fewer than CUSTOM.MIN: no quiz;
// - the genus asked (customDraw): any selected genus, weighed as the photo quiz weighs those met (weight); no opening
//   path, so a genus not met yet is asked at once, its first-meeting card shown with that question (quiz.js);
// - the wrong choices (customChoices): from the selection first, with the photo quiz's rules (distractors), so a selected
//   look-alike group drills itself; a selection under 4 genera is topped up from the other genera in play.
// KEY: the subject on screen's selection (core.js subjKey: reefid-sync-<subject>-custom, the corals' the key they always
// had, so their saved selections stay); sync.js merges and clears each subject's own (rule D7).
const CUSTOM = {
  get KEY() {
    return sKey('custom');
  },
  MIN: 2
};
const customOf = (saved, play) => {
  const S = new Set(Array.isArray(saved) ? saved : []),
    L = play.filter(n => S.has(n));
  return L.length >= CUSTOM.MIN ? L : null;
};
const customDraw = sel => wpick(sel, weight);
function customChoices(t, sel, play, traps, known) {
  // Inside the selection alone (not wide: a ranked unit's rank-wide fallback is the photo quiz's), then topped up.
  const own = distractors(t, sel, traps, known, false);
  if (own.length >= 3) return own;
  const got = own.filter(n => known(n) && confusable(t, n)).length;
  // Never a label twice across the two (choiceApart).
  const rest = play.filter(n => !sel.includes(n) && choiceApart([n], own).length),
    out = choiceApart([
      ...own,
      ...distractors(t, rest, Math.max(0, traps - got), known, false) // the units in play only
    ]);
  // Only when the whole pool in play of the rank is short does the photo quiz's rank-wide fallback fill the three.
  return (out.length >= 3 ? out : choiceApart([...out, ...distractors(t, [...rest, ...out], Math.max(0, traps - got), known)], [t])).slice(
    0,
    3
  );
}
// The custom quiz's "My mix-ups" view: the genera in play grouped by the player's own confusions, most confused first.
// mixEdges: each pair of genera in play the player mixed up, weighed by how often, both ways (s.conf: the genus given
// instead of the one shown, typed answers included). lookEdges: the declared look-alikes (data.json look, IMR lecture
// and Coral Finder; isLook both ways), weighed by how much every player confuses them (pooledConf), for a player with no
// mix-up yet. mixClusters: greedy clusters, the heaviest pair first: two genera in no cluster start one, a genus joins
// the cluster of its partner when it is paired with at least half of its genera and it has fewer than CUSTOM.CLUSTER,
// two clusters never merge (a chain of look-alikes, A like B like C like D, would otherwise make one cluster of genera
// that do not look alike); each cluster weighs its pairs, heaviest first.
CUSTOM.CLUSTER = 6;
const mixEdges = play => {
  const E = [];
  play.forEach((a, i) =>
    play.slice(i + 1).forEach(b => {
      const w = (((P[a] || {}).conf || {})[b] || 0) + (((P[b] || {}).conf || {})[a] || 0);
      if (w > 0) E.push([a, b, w]);
    })
  );
  return E;
};
const lookEdges = play => {
  const E = [];
  // The declared pairs only (`declared`: a record's `decl`, else its `look`), never the siblings a fish genus's `look`
  // holds by construction: the view names their source (rule C2).
  play.forEach((a, i) => play.slice(i + 1).forEach(b => declared(a, b) && E.push([a, b, pooledConf(a, b)])));
  return E;
};
function mixClusters(edges, cap = CUSTOM.CLUSTER) {
  const of = new Map(),
    C = [],
    E = edges.filter(e => e[2] > 0),
    pair = new Set(E.flatMap(([a, b]) => [a + '|' + b, b + '|' + a]));
  E.sort((x, y) => y[2] - x[2] || (x[0] + '|' + x[1]).localeCompare(y[0] + '|' + y[1])).forEach(([a, b, w]) => {
    const ca = of.get(a),
      cb = of.get(b);
    if (!ca && !cb) {
      const c = {g: [a, b], w};
      C.push(c);
      of.set(a, c).set(b, c);
    } else if (ca && cb) {
      if (ca === cb) ca.w += w;
    } else {
      const c = ca || cb,
        n = ca ? b : a;
      if (c.g.length < cap && 2 * c.g.filter(x => pair.has(n + '|' + x)).length >= c.g.length) {
        c.g.push(n);
        of.set(n, c);
        c.w += w;
      }
    }
  });
  // Each cluster's weight once its members are final: every edge inside it, also one met before its second genus joined
  // (e.g. AD skipped while D could not join yet, then D joined through E).
  C.forEach(c => (c.w = E.reduce((t, [a, b, w]) => t + (of.get(a) === c && of.get(b) === c ? w : 0), 0)));
  return C.sort((x, y) => y.w - x.w);
}
// ---------- Look-alike pairs, shared by the quiz and the Learn pages ----------
// The quiz (its duels, mix-up montage and cards) and My progress read these, so they come with the quiz's tier; the Learn
// pages (learn.js: Look-alikes, the genus sheets, the Genera page) read them too and come later (docs/spec/loading.md
// "Load order in tiers").
// Starred genera are on the slate as look-alikes of surveyed genera. Those the lecture doesn't group are shown
// in the lecture group most of their Coral Finder look-alikes belong to (ties: the first listed look-alike).
// Millepora and the bonus genera: no lecture group (0). Both in core.js (lectureGroup, starRefs), where the opening of
// genera reads the same references (weighted, above: a ★ genus opens after the genera its card names).
function shownGroup(n) {
  return lectureGroup(DATA, n);
}
const starNote = n => {
  const L = starRefs(DATA, n);
  return L.length ? `★ look-alike of ${L.map(uname).join(', ')}` : '';
};
// The look-alike pairs of the slate (data.json gen look, either genus listing the other), each [A, B] in alphabetical
// order, once: the duels (app.js UNITS pairs) and the Look-alikes deck (learn.js classics).
function pairs() {
  const seen = new Set(),
    out = [];
  Object.keys(DATA.gen).forEach(a =>
    GX(a).look.forEach(b => {
      const k = [a, b].sort().join('|');
      if (onList(b) && !seen.has(k)) {
        seen.add(k);
        out.push(k.split('|'));
      }
    })
  );
  return out;
}
// The source that compares a and b (data.json lsrc), from whichever genus lists the other; '' when none.
const lsrcOf = (a, b) => (GX(a).lsrc || {})[b] || (GX(b).lsrc || {})[a] || '';
// Classic look-alikes: the pairs a source compares in so many words, the IMR lecture (lsrc "IMR Lecture 6...") or the
// Coral Finder text ("Coral Finder p. ..."): the Look-alikes deck (learn.js classics) and a duel's weight (quiz.js
// duelPick).
const isClassic = (a, b) => {
  const s = String(lsrcOf(a, b));
  return s.startsWith(ORG.short) || s.startsWith('Coral Finder p');
};
// How many times this player gave one of a and b for the other, both ways (P conf).
const mixedUp = (a, b) => ((P[a] && P[a].conf && P[a].conf[b]) || 0) + ((P[b] && P[b].conf && P[b].conf[a]) || 0);
// The two photos of two genera that make the best side by side (the quiz's mix-up montage, quiz.js; the Look-alikes
// montages, learn.js montage): same growth form first, then nearest the front and, when the photos come from all zoom
// levels ("All"), the nearest zoom levels. The same form is looked for in every photo of the lists, not only the first
// 6, so a plate genus is shown beside a plate look-alike when one exists; "x" (form not visible) matches nothing.
// Without a same-form pair, the best pair among the first 6 of each list.
const ZOOM = {wide: 0, medium: 1, macro: 2};
function photoPair(LA, LB, fa, fb) {
  let best = null;
  const A = fa ? [fa] : LA,
    B = fb ? [fb] : LB;
  const gap = (x, y) => (x.view && y.view ? 4 * Math.abs(ZOOM[x.view] - ZOOM[y.view]) : 0);
  A.forEach((x, i) =>
    B.forEach((y, j) => {
      const same = !!x.form && x.form !== 'x' && x.form === y.form;
      if (!same && (i >= 6 || j >= 6)) return;
      const sc = (same ? 0 : 1e6) + i + j + gap(x, y);
      if (!best || sc < best[0]) best = [sc, x, y];
    })
  );
  return best ? [best[1], best[2]] : [];
}
// Once the whole file is in (save, LEVEL and PMEM above): the progress saved before the photo memory, recalculated.
memRecalcAll();
domRecalcAll(); // a non-replayed subject's units, under the domain-score bar
// A switch of subject (app.js subjectLoad): this file's state is the subject's (its cards, opening hold and comeback, kept
// on the device under its keys; the genera's difficulty and the last ones asked). A record from before the photo memory
// is recalculated, as at start-up, unless the visit is a short one (keep: sync.js reading another subject).
if (typeof SUBJ_HOOKS !== 'undefined')
  SUBJ_HOOKS.push(keep => {
    INTROS = null;
    // the intro map read again: the player's, an input of the state views (app.js), swapped with the subject (swapBump)
    if (typeof swapBump === 'function') swapBump('rec');
    HOLDS = Number(store.get(HOLDK(), 0)) || 0;
    CB = cbLoad();
    GDIFF = {};
    if (keep) return;
    lastQs = [];
    last = null;
    memRecalcAll();
    domRecalcAll();
  });
// The subject on screen's memos the hook resets, after a visit that came back to the data version (app.js memoPut): each
// unit's difficulty put back (made for the version before it: GDV then the version now, an alias of it). The intro map
// is never put back: read again from the device, as before (another tab may have written it, and introAdd writes the
// whole map back). With the state version kept, it is read at once and compared with the map the views were made from
// (its text at the visit's start): another text is a write of nobody's known, so the state version moves.
if (typeof SUBJ_MEMOS !== 'undefined')
  SUBJ_MEMOS.push({
    get: () => ({t: INTROS ? JSON.stringify(INTROS) : null, GDIFF, GDV, dv: DATA_V}),
    put: (m, back) => {
      if (m.GDV === m.dv) ((GDIFF = m.GDIFF), (GDV = DATA_V));
      if (back.state && INTROS === null && m.t !== null && JSON.stringify(introMap()) !== m.t) stateBump('rec', null);
    }
  });
// The functions the views read (genScore, introduced, photoAny, imrSaid) are here now: a view made before this file came
// (app.js stateView) is made again.
if (typeof stateBump === 'function') stateBump();
