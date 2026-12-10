// The harness of the rareease*.test.js files (rarely under ease 4 before Open Water; split in three files so node --test
// runs them in parallel processes). model.js photoSet runs in Node, whole, through tests/load.js, without app.js (as the
// tools run it), with the game around it stubbed.
const C = require('../core.js'),
  {load, modelAlone} = require('./load.js');
// What the engine returns of the page.
const OUT =
  'photoSet seenAdd RARE ONE densOf rareCap rareHard varOf MIM_AT mimOf varLeft varRight varUnitOf examSet examPassed EXAM TYPED PICKD P shownAll';

// The draw of model.js (PICKD to the end of photoSet, photoDiff, wpick) with the game around it stubbed: one unit, n,
// its photos L (one per observation, the fish's single view), the player's ability th and progress score sc on it.
// The player's records and the statistics are set once model.js has loaded, as the old cut of model.js had them.
function engine(
  subject,
  L,
  {
    th = 1.2,
    score = 0.3,
    ok = 2,
    lv = 'new',
    ps = {},
    rank = '',
    PMEM = [0, -0.45, -1.1, -1.7],
    PFMT = {},
    fmtOff = () => 0,
    PSTAT = {},
    calib = {}, // fields merged over the subject's draw calibration (core.js SUBJECTS calib), as learnsim --calib does
    juv = null, // the unit's juvenile classes (fish.json juv: model.js varKind)
    varAt = null, // its variant thresholds' overrides (fish.json varAt: model.js varAtOf)
    ex = null, // its mastery exam under way (s.ex: model.js examSet)
    held = null, // the player's reserved photos of the unit (g.held {view: [photo]}, core.js reserveSplit; an array: wide)
    mim = null, // its mimicry class entries (app.js mimLay: model.js mimOf)
    met = () => false, // whether a unit is met (model.js introduced: mimAt)
    others = {}, // the player's records of other units (P: model.js shownAll)
    calset = {}, // the calibration set as app.js reads it (model.js CALSET: {subject id: {unit: [files]}})
    last = [] // the player's last answers on the unit, '1' right and '0' wrong (model.js recent: the never-seen bonus)
  } = {}
) {
  let s = 12345;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647,
    M = Object.create(Math);
  M.random = rnd;
  const SUBJ = C.subjectOf(subject),
    cal = {...C.calibOf(SUBJ), ...calib};
  const stubs = {
    Math: M,
    SUBJ,
    // The subject's calibration, built once: photoSet asks for it at every photo weight (a new object each time).
    calibOf: s => (s === SUBJ ? cal : C.calibOf(s)),
    LEVEL: '_level',
    fmtOff,
    GX: n =>
      n === 'u' || !(n in others)
        ? {
            levels: 3,
            views: {wide: L},
            ...(juv ? {juv} : {}),
            ...(varAt ? {varAt} : {}),
            ...(held ? {held: Array.isArray(held) ? {wide: held} : held} : {}),
            ...(mim ? {mim} : {})
          }
        : others[n].gx || {views: {wide: []}},
    introduced: met,
    imrFormsOf: () => ['a'],
    gamePics: (n, v) => (v === 'wide' ? L : []),
    VIEWS: [['wide']], // read by model.js easeMid (a judged photo's prior centred on its unit's mean ease)
    gamePhotoOk: () => true,
    level: () => [lv],
    rankOf: () => rank,
    shaky: () => false,
    recent: () => last,
    ability: () => th,
    genScore: () => score,
    LV_AT: [0.5, 0.8, 0.95],
    pick: a => a[Math.floor(rnd() * a.length)]
  };
  const {app} = load(['model.js'], {stubs: {...modelAlone(SUBJ), ...stubs}});
  Object.assign(app, {
    P: {...others, u: {ok, ko: 0, th, ps, ...(ex ? {ex} : {})}},
    PSTAT,
    PTM: {},
    PGD: {},
    PMEM,
    PFMT,
    CALSET: calset
  });
  return Object.fromEntries(OUT.split(' ').map(k => [k, app[k]]));
}
// A pool like a starter family's, but harder still: 12 easy photos (ease 4-5) against 240 under ease 4.
const pool = () => {
  const L = [];
  for (let i = 0; i < 12; i++) L.push({f: `easy${i}`, o: `oe${i}`, e: 4 + (i % 2)});
  for (let i = 0; i < 240; i++) L.push({f: `hard${i}`, o: `oh${i}`, e: 1 + (i % 3)});
  return L;
};
// How many draws a check takes (test-suite audit, 2026-11-09: 3,000 each made these files 60 s of the run; a draw is
// about 2.5 ms, model.js photoSet's own cost on 252 photos). The draws are seeded, so a check passes or fails the same
// at every run; the counts say how far a change to the draw can move its result. CAP, for "at most about RARE.SHARE"
// (bound SHARE + 0.03): the shares measured are 0.094 to 0.111, so the bound is 2.5 to 3.4 standard errors away at 1,500
// draws (SE 0.008 at 0.1; 4.5 at 3,000); a cap broken to a 0.16 share fails at 99.9%, to 0.20 for sure (the #729 bugs
// drew 36% and 91%). BACK, for "they come back" (above 0.3; above 0.85 for the corals): 0.67 to 0.95 measured, more
// than 8 standard errors away at 300 draws.
const DRAWS = {CAP: 1500, BACK: 300};
const share = (E, L, N = DRAWS.CAP) => {
  const e = Object.fromEntries(L.map(p => [p.f, p.e]));
  let under = 0,
    tot = 0;
  for (let i = 0; i < N; i++)
    E.photoSet('u', null, 0, 4, 'k4').shown.forEach(x => {
      tot++;
      if (e[x.f] && e[x.f] < 4) under++;
    });
  return under / tot;
};

module.exports = {engine, pool, share, DRAWS};
