// REE-414, the low-coverage study (docs/reviews/2026-12-10-ree414-low-coverage.md; its section 1 was declared and
// committed before the run). Read-only and offline: it reads the export of ../ree395/rewrite-pr6/prep.js and the folds
// of ./folds_pure.py, both kept outside the repository, and prints aggregates only: no device id, no name, no row of one
// device (rules D1, D2, L12). Nothing here is served or changes the app.
//
//   node tools/studies/ree414/lowcov.js <export.json> <folds.json> [--json <report.json>] [--draws 400] [--boot 2000]
//
// It runs ./replay.js's subject() on the whole subject (the one scale, step 1's correction 6) and reads, through its
// extra hook, every device's path, rows, model and the daily boards:
//   gates     n200 (200 answers) and W20 (S's 90% width at most 20 points of expected success; on the daily boards a
//             device admitted stays while the width is at most 25: r = 1.25); the gate moment is the first path point
//             (every 5 answers) that admits the device;
//   q1        the units opened (a part of its own in the state) and the coverage (their share) at the gate moment;
//   q2        the state frozen at the gate moment predicts the device's later judged answers to the end of the log
//             (replay.js arms, the tree arm): first answers in units not opened at the gate against the rest (answers on
//             units opened at the gate); per device the mean right minus expected of each and their difference; by
//             coverage band at the gate; 95% intervals over resamples of whole devices;
//   q3        devices admitted with under 50% coverage against the others: the largest fall of rootS and S after the gate
//             moment, their change to the end of the log; on the daily boards, order flips per admitted pair-day;
//   q4        candidate gates on the daily rosters (admitted share, misordered pairs against L) and along the paths:
//             n200 and W20 with a coverage floor (25%, 50%); W20 on S with each unopened unit's variance widened by the
//             square of the measured bias (in logits); W20 on S over the opened units only.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const ST = path.join(REPO, 'tools', 'studies', 'ree395');
const RP = require('./replay.js');
const SRV = require(path.join(ST, 'switchon', 'served.js'));

const D20 = 20,
  RATIO = 1.25,
  LOW = 0.5, // question 3's low coverage
  BANDS = [
    ['under 25%', c => c < 0.25],
    ['25-50%', c => c >= 0.25 && c <= 0.5],
    ['over 50%', c => c > 0.5]
  ],
  FLOORS = [0.25, 0.5];
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const q = (a, p) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y),
    i = (s.length - 1) * p,
    lo = Math.floor(i);
  return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo);
};
const r1 = x => (x === null || !isFinite(x) ? null : Math.round(x * 10) / 10),
  r3 = x => (x === null || !isFinite(x) ? null : Math.round(x * 1000) / 1000);
const dist = (a, f = r1) => (a.length ? {n: a.length, min: f(Math.min(...a)), q1: f(q(a, 0.25)), med: f(q(a, 0.5)), q3: f(q(a, 0.75)), max: f(Math.max(...a))} : {n: 0});
const sigmInv = p => Math.log(p / (1 - p));

// S and its 90% width (points of expected success) from records P on model R: the inherited parts widened by vAdd
// (logit^2), or over the opened units only (open)
function sOf(P, R, U, {vAdd = 0, open = false} = {}) {
  const G = P[C.LEVEL],
    met = U.map(u => Array.isArray((P[u] || {}).st)),
    dev = i => (met[i] ? P[U[i]].st : [0, R.vu + vAdd]);
  let key = 'leaf';
  if (open) {
    const cs = R.cells.leaf.filter(c => met[c.i]),
      w = cs.reduce((s, c) => s + c.w, 0);
    if (!cs.length) return null;
    R.cells.__open = cs.map(c => ({...c, w: c.w / w}));
    key = '__open';
  }
  const d = [...R.draws(G.st, dev, key)];
  return {S: mean(d), WS: 100 * (q(d, 0.95) - q(d, 0.05)), met: met.filter(Boolean).length};
}

function reading(api, ctx) {
  const {D, board, U, agree, MIN_ROSTER} = api,
    RB = RP.rng(171),
    boot = (vals, f = mean) => {
      if (vals.length < 2) return null;
      const v = [];
      for (let b = 0; b < ctx.boot; b++) v.push(f(Array.from({length: vals.length}, () => vals[Math.floor(RB() * vals.length)])));
      return [r1(q(v, 0.025)), r1(q(v, 0.975))];
    },
    nU = U.length;
  const gates = {n200: z => z.n >= 200, W20: z => 100 * z.leaf.WS <= D20};
  const out = {units: nU, devices: D.length, q1: {}, q2: {}, q3: {}, q4: {}};
  const per = {};
  Object.keys(gates).forEach(g => {
    // q1: the gate moment and what is opened then
    const adm = D.map(d => {
      const z = d.path.find(gates[g]);
      return z ? {d, z, cov: z.met / nU} : null;
    }).filter(Boolean);
    out.q1[g] = {
      admitted: adm.length,
      of: D.length,
      unitsOpened: dist(adm.map(a => a.z.met), x => Math.round(x)),
      coverage: dist(adm.map(a => 100 * a.cov)),
      under25: adm.filter(a => a.cov < 0.25).length,
      atAnswers: dist(adm.map(a => a.z.at), x => Math.round(x))
    };
    // q2: the frozen state at the gate against the later answers
    const rows = adm.map(a => {
      const {d, z} = a,
        P = d.run(z.at),
        opened = new Set(U.filter(u => Array.isArray((P[u] || {}).st))),
        seenFirst = new Set(),
        first = [],
        rest = [];
      for (let i = z.at; i < d.rows.length; i++) {
        const f = d.info[i];
        if (!f.judged) continue;
        const x = RP.arms(P, d.rows[i], d.R, d.opt),
          v = {y: f.y, e: x.tree};
        if (opened.has(f.u)) rest.push(v);
        else if (!seenFirst.has(f.u)) {
          seenFirst.add(f.u);
          first.push(v);
        }
      }
      const re = xs => (xs.length ? mean(xs.map(v => v.y - v.e)) : null);
      return {cov: a.cov, nFirst: first.length, nRest: rest.length, first: re(first), rest: re(rest), pFirst: first.length ? mean(first.map(v => v.e)) : null};
    });
    per[g] = rows;
    const summary = sel => {
      const xs = rows.filter(r => sel(r.cov)),
        paired = xs.filter(r => r.first !== null && r.rest !== null),
        diff = paired.map(r => 100 * (r.first - r.rest));
      return {
        devices: xs.length,
        firstAnswers: xs.reduce((s, r) => s + r.nFirst, 0),
        restAnswers: xs.reduce((s, r) => s + r.nRest, 0),
        first: r1(mean(xs.filter(r => r.first !== null).map(r => 100 * r.first))),
        firstCi: boot(xs.filter(r => r.first !== null).map(r => 100 * r.first)),
        rest: r1(mean(xs.filter(r => r.rest !== null).map(r => 100 * r.rest))),
        paired: {devices: paired.length, mean: r1(mean(diff)), ci95: boot(diff), below0: diff.filter(x => x < 0).length},
        meanChanceFirst: r3(mean(xs.filter(r => r.pFirst !== null).map(r => r.pFirst)))
      };
    };
    out.q2[g] = {all: summary(() => true), bands: Object.fromEntries(BANDS.map(([k, f]) => [k, summary(f)]))};
    // q3: after the gate moment, the level's fall and change, low coverage against the rest
    const fall = adm.map(a => {
      const after = a.d.path.filter(z => z.at > a.z.at),
        end = a.d.path[a.d.path.length - 1];
      return {
        low: a.cov < LOW,
        fallRoot: after.length ? 100 * Math.max(0, a.z.rootS - Math.min(...after.map(z => z.rootS))) : 0,
        fallS: after.length ? 100 * Math.max(0, a.z.leaf.S - Math.min(...after.map(z => z.leaf.S))) : 0,
        endRoot: 100 * (end.rootS - a.z.rootS),
        endS: 100 * (end.leaf.S - a.z.leaf.S),
        endPts: end.root - a.z.root
      };
    });
    const grp = low => {
      const xs = fall.filter(x => x.low === low);
      return {
        devices: xs.length,
        fallRoot: dist(xs.map(x => x.fallRoot)),
        fallS: dist(xs.map(x => x.fallS)),
        endRoot: dist(xs.map(x => x.endRoot)),
        endS: dist(xs.map(x => x.endS)),
        endEloShownOwn: dist(
          xs.map(x => x.endPts),
          x => Math.round(x)
        )
      };
    };
    // the daily boards: admission (W20 kept while the width is at most r D), the coverage at the device's admission,
    // flips between consecutive days for pairs with a low-coverage device and for the others
    const ord = g === 'n200' ? z => z.rootS : z => z.leaf.S,
      state = new Map(),
      covAt = new Map();
    let prev = null;
    const flips = {low: [0, 0], other: [0, 0]};
    board.forEach(b => {
      const now = new Map();
      b.forEach(e => {
        const was = state.get(e.d.p) || false,
          inn = g === 'n200' ? gates.n200(e.z) : was ? 100 * e.z.leaf.WS <= RATIO * D20 : gates.W20(e.z);
        state.set(e.d.p, inn);
        if (inn) {
          if (!covAt.has(e.d.p)) covAt.set(e.d.p, e.z.met / nU);
          now.set(e.d.p, e.z);
        }
      });
      if (prev) {
        const both = [...now.keys()].filter(p => prev.has(p));
        for (let i = 0; i < both.length; i++)
          for (let j = i + 1; j < both.length; j++) {
            const a = Math.sign(ord(now.get(both[i])) - ord(now.get(both[j]))),
              c = Math.sign(ord(prev.get(both[i])) - ord(prev.get(both[j]))),
              k = covAt.get(both[i]) < LOW || covAt.get(both[j]) < LOW ? 'low' : 'other';
            flips[k][1]++;
            if (a && c && a !== c) flips[k][0]++;
          }
      }
      prev = now;
    });
    out.q3[g] = {low: grp(true), other: grp(false), flips: {withLow: {flips: flips.low[0], pairDays: flips.low[1]}, others: {flips: flips.other[0], pairDays: flips.other[1]}}};
  });

  // q4: the bias in logits for the widened candidate: W20's lowest band with 3 devices or more (else the next band)
  const pick = ['under 25%', '25-50%', 'over 50%'].map(k => [k, out.q2.W20.bands[k]]).find(([, x]) => x.paired.devices >= 3) || ['all', out.q2.W20.all];
  const b = pick[1].paired.mean === null ? 0 : pick[1].paired.mean / 100,
    p = pick[1].meanChanceFirst || 0.75,
    delta = Math.abs(b) / (p * (1 - p));
  out.q4.bias = {from: 'W20 ' + pick[0], points: r1(100 * b), meanChance: r3(p), logit: r3(delta), sign: b < 0 ? 'overestimated' : 'underestimated'};
  // the candidates, each {ok(snapshot), order, stay}: snapshot = {z (replay.js snap), wide, open} at a board entry or path point
  const cands = {
    n200: {ok: x => x.z.n >= 200, ord: x => x.z.rootS},
    W20: {ok: x => 100 * x.z.leaf.WS <= D20, stay: x => 100 * x.z.leaf.WS <= RATIO * D20, ord: x => x.z.leaf.S}
  };
  FLOORS.forEach(f => {
    cands['n200+cov' + 100 * f] = {ok: x => x.z.n >= 200 && x.z.met / nU >= f, ord: x => x.z.rootS};
    cands['W20+cov' + 100 * f] = {ok: x => 100 * x.z.leaf.WS <= D20 && x.z.met / nU >= f, stay: x => 100 * x.z.leaf.WS <= RATIO * D20, ord: x => x.z.leaf.S};
  });
  cands.W20wide = {ok: x => x.wide.WS <= D20, stay: x => x.wide.WS <= RATIO * D20, ord: x => x.wide.S};
  cands.W20open = {ok: x => !!x.open && x.open.WS <= D20, stay: x => !!x.open && x.open.WS <= RATIO * D20, ord: x => (x.open ? x.open.S : -1)};
  const vAdd = delta * delta,
    snapOf = (d, n, z) => {
      const P = d.run(n);
      return {z, wide: sOf(P, d.R, U, {vAdd}), open: sOf(P, d.R, U, {open: true})};
    };
  // along the paths: the first point each candidate admits, and the coverage then
  const paths = D.map(d => d.path.map(z => snapOf(d, z.at, z)));
  // the daily boards
  const boards = board.map(bd => bd.map(e => ({e, x: snapOf(e.d, e.n, e.z)})));
  Object.keys(cands).forEach(k => {
    const c = cands[k],
      firsts = paths.map(ps => ps.find(c.ok)).filter(Boolean),
      state = new Map();
    let roster = 0,
      adm = 0,
      pairs = 0,
      mis = 0;
    boards.forEach(bd => {
      bd.forEach(({e, x}) => {
        const was = state.get(e.d.p) || false;
        state.set(e.d.p, was && c.stay ? c.stay(x) : c.ok(x));
      });
      const m = bd.filter(({e}) => e.w);
      if (m.length < MIN_ROSTER) return;
      roster += m.length;
      const A = m.filter(({e}) => state.get(e.d.p));
      adm += A.length;
      for (let i = 0; i < A.length; i++)
        for (let j = i + 1; j < A.length; j++) {
          pairs++;
          mis += 1 - agree(c.ord(A[i].x), c.ord(A[j].x), A[i].e.w.L, A[j].e.w.L);
        }
    });
    out.q4[k] = {
      everAdmitted: firsts.length,
      firstAt: dist(
        firsts.map(x => x.z.at),
        x => Math.round(x)
      ),
      coverageThen: dist(firsts.map(x => (100 * x.z.met) / nU)),
      under25Then: firsts.filter(x => x.z.met / nU < 0.25).length,
      admittedShare: roster ? r3(adm / roster) : null,
      misorderedShare: pairs ? r3(mis / pairs) : null,
      admittedPairs: pairs
    };
  });
  return out;
}

if (require.main !== module) {
  module.exports = {sOf, reading};
  return;
}
const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [EXPORT, FOLDS] = argv;
if (!EXPORT || !FOLDS) throw new Error('usage: lowcov.js <export.json> <folds.json> [--json <report.json>] [--draws 400] [--boot 2000]');
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if (inside(EXPORT) || inside(FOLDS) || (opt('--json') && inside(opt('--json')))) throw new Error('the export, the folds and the report stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree414/lowcov.js'); // one heavy run at a time (rule W24)
const draws = Math.max(50, Number(opt('--draws')) || 400);
const ctx = {
  models: SRV.build(),
  mem: read(path.join(ST, 'photo-memory', 'state.json')),
  params: read(path.join(ST, 'rewrite-pr5', 'params.json')),
  draws,
  boot: Math.max(100, Number(opt('--boot')) || 2000),
  Z0: RP.normals(draws, RP.rng(10))
};
ctx.extra = api => reading(api, ctx);
const X = read(EXPORT),
  F = read(FOLDS).subjects,
  report = {v: 1, draws, boot: ctx.boot, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, subjects: {}};
['coral', 'fish'].forEach(s => {
  const t0 = Date.now(),
    o = RP.subject(
      s,
      X.rows.filter(x => x.s === s),
      F[s],
      ctx
    );
  report.subjects[s] = {devices: o.devices, units: o.units, check: o.check, left: o.left, days: o.days, ...o.extra};
  console.log(`== ${s}: ${o.devices} devices, ${o.units} units; ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  console.log(JSON.stringify(report.subjects[s], null, 1));
});
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(report, null, 1));
