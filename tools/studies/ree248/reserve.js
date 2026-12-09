// REE-248: the per-player reserve today (core.js reserveOf, the app's own allocation) against a reserve sized from the
// exams' structure, per subject, from the committed data files only. Read-only: nothing is fetched, sent or written.
//
//   node tools/studies/ree248/reserve.js [--ids 5]
//
// Units: tools/studies/ree319/units.js (each subject's units as the app builds them). Per species (a coral genus is its
// own species: reserveOf keys a photo with no species by its unit):
//   n  observations in play (the game photos of every unit, as reserveOf counts them)
//   e  eligible observations (reserveOf itself with RESERVE lifted: never Pierre's own, a reference-level photo or a
//      card's, rule P1)
//   r  reserved today (reserveOf with today's RESERVE)
//   m  the exams' demand on the species in one pass, from the structure alone: 2 for each species unit with a box
//      (core.js replay.js bxStep: right on two different days), plus its part of each unit exam above it, MX_EXAM.n
//      (core.js, = model.js EXAM.n) dealt over the unit's species in turn, the most eligible first; at most e.
// A unit's pool is the union of its species' reserved observations (reserveSplit holds a reserved observation on every
// unit that has it). Its need is its own MX_EXAM.n, and with its species' boxes, the whole pass.
const path = require('path');
const {C, subjects} = require(path.join(__dirname, '..', 'ree319', 'units.js'));

const arg = (k, d) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : d;
};
const IDS = Array.from({length: +arg('--ids', 5)}, (_, i) => '~anon ree248-' + i);
const EXN = C.MX_EXAM.n,
  BOXN = 2;

// The game photos of unit g (core/tree.js resGame, unitPics).
const game = (g, v) => {
  const s = ((g && g.sl) || {})[v];
  return (s ? s.game : ((g && g.views) || {})[v]) || [];
};
const pics = g => [...new Set(Object.keys({...(g.views || {}), ...(g.sl || {})}).flatMap(v => game(g, v)))];

const med = a => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y),
    h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : 0);
const bySp = R => {
  const M = new Map();
  R.forEach(k => {
    const s = k.slice(0, k.indexOf(' '));
    M.set(s, (M.get(s) || 0) + 1);
  });
  return M;
};

function study(X) {
  const gen = X.gen,
    obs = new Map(), // species: Set of observations in play
    U = []; // exam units: [id, Set of species]
  const boxes = new Map(); // species: its species units with a box
  Object.entries(gen).forEach(([id, g]) => {
    if (!g || g.wink) return;
    const S = new Set();
    pics(g).forEach(p => {
      if (!p || !p.f) return;
      const s = String(p.sp || id);
      (obs.get(s) || obs.set(s, new Set()).get(s)).add(C.treeObs(p));
      S.add(s);
    });
    if (!g.noex && S.size) U.push([id, S]);
    if (g.exam === 'group' && g.sp) boxes.set(String(g.sp), (boxes.get(String(g.sp)) || 0) + 1);
  });
  const keep = {...C.RESERVE};
  Object.assign(C.RESERVE, {target: 1e9, keep: 0, floor: 0});
  const E = bySp(C.reserveOf(X, IDS[0]));
  Object.assign(C.RESERVE, keep);
  const today = IDS.map(id => C.reserveOf(X, id)),
    R = bySp(today[0]);
  const sizes = new Set(today.map(t => t.size));
  // The demand: boxes, then each unit exam's MX_EXAM.n dealt over its species in turn, the most eligible first, no
  // species past its eligible observations.
  const demand = withBoxes => {
    const m = new Map();
    obs.forEach((_, s) => m.set(s, withBoxes ? Math.min(E.get(s) || 0, BOXN * (boxes.get(s) || 0)) : 0));
    U.forEach(([, S]) => {
      const L = [...S].sort((a, b) => (E.get(b) || 0) - (E.get(a) || 0) || (a < b ? -1 : 1));
      let need = EXN;
      while (need > 0) {
        let took = false;
        for (const s of L) {
          if (need <= 0 || m.get(s) >= (E.get(s) || 0)) continue;
          m.set(s, m.get(s) + 1);
          need--;
          took = true;
        }
        if (!took) break;
      }
    });
    return m;
  };
  const m = demand(true),
    m0 = demand(false);
  const sp = [...obs.keys()],
    n = s => obs.get(s).size,
    N = sp.reduce((a, s) => a + n(s), 0),
    sum = M => sp.reduce((a, s) => a + (M.get(s) || 0), 0);
  const unitRows = (M, withBoxes) =>
    U.map(([id, S]) => {
      const pool = [...S].reduce((a, s) => a + (M.get(s) || 0), 0),
        need = EXN + (withBoxes ? [...S].reduce((a, s) => a + BOXN * (boxes.get(s) || 0), 0) : 0);
      return {id, pool, need};
    });
  const side = (M, label) => {
    const rows = unitRows(M, false),
      full = unitRows(M, true),
      cost = sp.map(s => (M.get(s) || 0) / n(s)),
      left = sp.map(s => n(s) - (M.get(s) || 0));
    return {
      rule: label,
      reserved: sum(M),
      share: pct(sum(M), N),
      speciesAtZero: sp.filter(s => !(M.get(s) || 0)).length,
      unitsEmpty: rows.filter(r => !r.pool).length,
      unitsUnderExam: rows.filter(r => r.pool < r.need).length,
      unitsUnderPass: full.filter(r => r.pool < r.need).length,
      unitPoolMedian: med(rows.map(r => r.pool)),
      perSpeciesMedian: med(sp.map(s => M.get(s) || 0)),
      perSpeciesMax: Math.max(...sp.map(s => M.get(s) || 0)),
      costMedian: pct(med(cost), 1),
      costMax: pct(Math.max(...cost), 1),
      leftMin: Math.min(...left),
      leftMedian: med(left)
    };
  };
  // Per species, how much of its eligible stock the members are (the share of practice's never-shown choice set aside
  // while it has others), and the species whose every eligible observation is a member.
  const narrow = M => ({
    membersOverEligibleMedian: pct(med(sp.filter(s => E.get(s)).map(s => (M.get(s) || 0) / E.get(s))), 1),
    membersAllEligible: sp.filter(s => E.get(s) && M.get(s) === E.get(s)).length,
    nonMembersMedian: med(sp.map(s => n(s) - (M.get(s) || 0))),
    nonMembersMin: Math.min(...sp.map(s => n(s) - (M.get(s) || 0)))
  });
  if (process.argv.includes('--detail')) {
    const name = s => (gen[s] && gen[s].name) || (Object.values(gen).find(g => g && String(g.sp) === s) || {}).name || s;
    console.log('  boxes per species', JSON.stringify([...boxes.values()].reduce((a, b) => ((a[b] = (a[b] || 0) + 1), a), {})));
    console.log('  members = every eligible', JSON.stringify(sp.filter(s => E.get(s) && m.get(s) === E.get(s)).map(s => [name(s), n(s), E.get(s)])));
    console.log('  no eligible', JSON.stringify(sp.filter(s => !E.get(s)).map(s => [name(s), n(s)])));
    console.log('  units under their exam', JSON.stringify(unitRows(m, false).filter(r => r.pool < r.need)));
    console.log('  units under the pass', JSON.stringify(unitRows(m, true).filter(r => r.pool < r.need)));
  }
  return {
    species: sp.length,
    observations: N,
    obsPerSpeciesMedian: med(sp.map(n)),
    eligible: sum(E),
    eligibleShare: pct(sum(E), N),
    examUnits: U.length,
    speciesUnitsWithBox: [...boxes.values()].reduce((a, b) => a + b, 0),
    todaySizeSameForEveryId: sizes.size === 1,
    today: side(R, 'today'),
    today_: narrow(R),
    demand: side(m, 'demand, boxes and unit exams'),
    demand_: narrow(m),
    demandNoBox: side(m0, 'demand, unit exams only'),
    demandNoBox_: narrow(m0)
  };
}

const out = {};
for (const [k, {X}] of Object.entries(subjects())) out[k] = study(X);
if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
else
  for (const [k, v] of Object.entries(out)) {
    const {today, today_, demand, demand_, demandNoBox, demandNoBox_, ...head} = v;
    console.log(k, JSON.stringify(head));
    [
      [today, today_],
      [demand, demand_],
      [demandNoBox, demandNoBox_]
    ].forEach(([a, b]) => console.log('  ' + JSON.stringify({...a, ...b})));
  }
