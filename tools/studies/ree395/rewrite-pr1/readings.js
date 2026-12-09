// REE-395 rewrite, PR 1: four read-only readings of the real answer log (tools/studies/ree395/rewrite-pr1/README.md;
// the note: docs/reviews/2026-12-07-engine-rewrite-pr1-readings.md). Players are the unit (rules L11, L12); devices stand
// in for players (D1, D2... local labels, never a name). Nothing here changes the app or the sheet, and no test reaches
// the sheet (rule D1). It fits no model of the app: each reading is a count, a pooled rate with shrinkage, or a
// comparison of two predictions on the same rows.
//
//   node tools/studies/ree395/rewrite-pr1/readings.js <raw dir> [--repo <checkout>] [--json <out.json>]
'use strict';
const fs = require('fs'),
  path = require('path');

/* ---------- pure helpers (tests/ree395rw1.test.js) ---------- */
const sig = x => 1 / (1 + Math.exp(-x));
const logit = p => Math.log(p / (1 - p));
const clip = (p, a = 1e-4) => Math.min(1 - a, Math.max(a, p));
// The distribution of N, the number of wrong names not ruled out, each b kept with its own chance q[b] (Poisson binomial).
function keptDist(q) {
  let d = [1];
  q.forEach(x => {
    const n = new Array(d.length + 1).fill(0);
    d.forEach((p, i) => {
      n[i] += p * (1 - x);
      n[i + 1] += p * x;
    });
    d = n;
  });
  return d;
}
// The computed guess (S5 section 4.3, the Nedelsky rule): G = E[1 / (1 + N)], the chance of the key when the player
// did not recognise the photo and picks at random among the key and the wrong names they could not rule out.
const guessFrom = q => keptDist(q).reduce((t, p, n) => t + p / (1 + n), 0);
// The share of each wrong name among the wrong answers under the same rule: P(b) ∝ q_b E[1 / (2 + N_-b)], N_-b the
// others kept. Returns the shares (summing to 1), or uniform shares when every q is 0.
function wrongShares(q) {
  const w = q.map((x, i) => x * keptDist(q.filter((_, j) => j !== i)).reduce((t, p, n) => t + p / (2 + n), 0));
  const s = w.reduce((a, b) => a + b, 0);
  return s > 0 ? w.map(x => x / s) : q.map(() => 1 / q.length);
}
// Empirical Bayes shrinkage of estimates y with sampling variances v toward their weighted mean (method of moments):
// returns {mu, tau2, post: [{m, sd}]}, the spread tau2 of the true effects net of the sampling noise.
function ebShrink(y, v) {
  const w = v.map(x => 1 / x),
    W = w.reduce((a, b) => a + b, 0),
    mu = y.reduce((t, x, i) => t + w[i] * x, 0) / W;
  const Q = y.reduce((t, x, i) => t + w[i] * (x - mu) ** 2, 0),
    W2 = w.reduce((a, b) => a + b * b, 0),
    tau2 = Math.max(0, (Q - (y.length - 1)) / (W - W2 / W)); // DerSimonian-Laird
  const post = y.map((x, i) => {
    const k = tau2 / (tau2 + v[i]);
    return {m: mu + k * (x - mu), sd: Math.sqrt(k * v[i])};
  });
  return {mu, tau2, post};
}
// The Mantel-Haenszel odds ratio of a miss on the species against its unit's other species, over strata (players):
// each stratum [missS, rightS, missO, rightO]. null when no stratum informs it.
function mhOdds(strata) {
  let num = 0,
    den = 0;
  strata.forEach(([a, b, c, d]) => {
    const n = a + b + c + d;
    if (!n) return;
    num += (a * d) / n;
    den += (b * c) / n;
  });
  return den > 0 ? num / den : null;
}
if (require.main !== module) {
  module.exports = {keptDist, guessFrom, wrongShares, ebShrink, mhOdds};
  return;
}

/* ---------- the extract ---------- */
const argv = process.argv.slice(2);
const opt = k => {
  const i = argv.indexOf(k);
  return i > 0 ? argv[i + 1] : null;
};
const RAW = argv[0];
if (!RAW) throw new Error('usage: readings.js <raw dir> [--repo <checkout>] [--json <out.json>]');
const REPO = path.resolve(opt('--repo') || path.join(__dirname, '..', '..', '..', '..'));
const {load} = require('./log.js');
const L = load(RAW, REPO);
const {rows, C, A, rd} = L;
const SUBJ = ['coral', 'fish', 'seaslug'];
const scored = rows.filter(r => !r.wink && r.fmt !== 'live');
const inc = (o, k, n = 1) => (o[k] = (o[k] || 0) + n);
const r1 = x => (x === null || !isFinite(x) ? null : Math.round(x * 10) / 10);
const r2 = x => (x === null || !isFinite(x) ? null : Math.round(x * 100) / 100);
const r3 = x => (x === null || !isFinite(x) ? null : Math.round(x * 1000) / 1000);
const pct = (a, b) => (b ? r1((100 * a) / b) : null);
const median = L0 => {
  const s = L0.filter(x => x !== null && isFinite(x)).sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null;
};
const short = u => String(u).replace(/^[a-z]+:[a-z]+:/, '');
const R = {
  read: {
    rows: rows.length,
    first: rows[0].time,
    last: rows[rows.length - 1].time,
    lastRow: rows[rows.length - 1].row,
    devices: L.devices,
    rowsWithDevice: rows.filter(r => r.dev).length,
    bySubject: Object.fromEntries(SUBJ.map(s => [s, scored.filter(r => r.s === s).length]))
  }
};

/* ========== 1. Atypical species: each species' misses against its unit's other species ========== */
// Every scored answer with a species below its unit (the Species shown, else the photo's record), in every unit of
// every subject. Pooled: the log odds of a miss on the species against the unit's other species, with its sampling
// variance; shrunk toward the subject's mean by the spread of the species (ebShrink). Per player: the Mantel-Haenszel
// odds over devices, and how many devices miss the species more often than the unit's others. Right − expected: the app's
// full prediction (core.js holdE), which already holds the photo's own difficulty.
const MIN_SP = 10;
function atypical(s) {
  const L0 = scored.filter(r => r.s === s && r.tax && r.u);
  const U = {};
  L0.forEach(r => {
    const u = (U[r.u] = U[r.u] || {sp: {}, n: 0, miss: 0});
    u.n++;
    u.miss += 1 - r.right;
    const x = (u.sp[r.tax] = u.sp[r.tax] || {n: 0, miss: 0, wrong: {}, dev: {}, ne: 0, se: 0});
    x.n++;
    x.miss += 1 - r.right;
    if (!r.right && r.a && r.a !== r.u) inc(x.wrong, r.a);
    if (r.ef !== null) {
      x.ne++;
      x.se += r.right - r.ef;
    }
    if (r.dev) {
      const d = (x.dev[r.dev] = x.dev[r.dev] || [0, 0]);
      d[0]++;
      d[1] += 1 - r.right;
    }
  });
  const sp = [];
  Object.entries(U).forEach(([u, X]) => {
    const names = Object.keys(X.sp);
    if (names.length < 2) return;
    // per device, the unit's totals
    const udev = {};
    names.forEach(t =>
      Object.entries(X.sp[t].dev).forEach(([d, [n, m]]) => {
        const z = (udev[d] = udev[d] || [0, 0]);
        z[0] += n;
        z[1] += m;
      })
    );
    names.forEach(t => {
      const x = X.sp[t],
        nO = X.n - x.n,
        mO = X.miss - x.miss;
      if (!nO) return;
      const a = x.miss + 0.5,
        b = x.n - x.miss + 0.5,
        c = mO + 0.5,
        d = nO - mO + 0.5;
      const strata = Object.entries(x.dev).map(([dv, [n, m]]) => [m, n - m, udev[dv][1] - m, udev[dv][0] - n - (udev[dv][1] - m)]);
      const inf = strata.filter(([a1, b1, c1, d1]) => a1 + b1 >= 3 && c1 + d1 >= 3);
      // the unit's other species' right − expected
      let oNe = 0,
        oSe = 0;
      names.forEach(o => {
        if (o !== t) {
          oNe += X.sp[o].ne;
          oSe += X.sp[o].se;
        }
      });
      sp.push({
        unit: short(u),
        species: t,
        answers: x.n,
        missPct: pct(x.miss, x.n),
        unitOthersAnswers: nO,
        unitOthersMissPct: pct(mO, nO),
        lor: Math.log((a * d) / (b * c)),
        v: 1 / a + 1 / b + 1 / c + 1 / d,
        devices: Object.keys(x.dev).length,
        mhOR: r2(mhOdds(strata)),
        devicesInformative: inf.length,
        devicesWorse: inf.filter(([a1, b1, c1, d1]) => a1 / (a1 + b1) > c1 / (c1 + d1)).length,
        rmePts: x.ne ? r1((100 * x.se) / x.ne) : null,
        othersRmePts: oNe ? r1((100 * oSe) / oNe) : null,
        confusedWith: Object.entries(x.wrong)
          .sort((p, q) => q[1] - p[1])
          .slice(0, 3)
          .map(([w, n]) => short(w) + ' ' + n)
          .join(', ')
      });
    });
  });
  const all = sp.length,
    byN = k => sp.filter(x => x.answers >= k).length,
    with30 = byN(30),
    units2 = new Set(sp.map(x => x.unit)).size;
  // Shrinkage over the species with MIN answers or more: below it the 0.5 correction's bias and the noise swamp the spread
  // (most fish species have 5 answers or fewer).
  const E = sp.filter(x => x.answers >= MIN_SP);
  if (E.length < 3) return {answers: L0.length, units: Object.keys(U).length, species: all, speciesWith10: E.length, note: 'too few species with ' + MIN_SP + ' answers'};
  const eb = ebShrink(
    E.map(x => x.lor),
    E.map(x => x.v)
  );
  // A species is flagged when its shrunk log odds stand 1.645 posterior sd above (atypical) or below (easier) the
  // subject's typical species (mu); with no spread left after the noise (tau 0), none is.
  E.forEach((x, i) => {
    const m = eb.post[i].m,
      sd = eb.post[i].sd;
    x.shrunkLor = r2(m);
    x.sd = r2(sd);
    x.oddsShrunk = r2(Math.exp(m));
    x.flag = eb.tau2 > 0 && m - 1.645 * sd > eb.mu ? 'atypical' : eb.tau2 > 0 && m + 1.645 * sd < eb.mu ? 'easier' : '';
    x.lor = r2(x.lor);
    delete x.v;
  });
  E.sort((a, b) => b.shrunkLor - a.shrunkLor || b.lor - a.lor);
  const raw = E.slice().sort((a, b) => b.lor - a.lor);
  return {
    answers: L0.length,
    units: Object.keys(U).length,
    unitsWithTwoSpecies: units2,
    species: all,
    speciesWith10: E.length,
    speciesWith30: with30,
    rawTop: raw.slice(0, 10).map(x => ({unit: x.unit, species: x.species, answers: x.answers, missPct: x.missPct, othersMissPct: x.unitOthersMissPct, mhOR: x.mhOR, devicesWorse: x.devicesWorse + '/' + x.devicesInformative, confusedWith: x.confusedWith})),
    tauLogit: r2(Math.sqrt(eb.tau2)),
    meanLor: r2(eb.mu),
    flaggedAtypical: E.filter(x => x.flag === 'atypical').length,
    flaggedEasier: E.filter(x => x.flag === 'easier').length,
    atypicalWithMajorityDevicesWorse: E.filter(x => x.flag === 'atypical' && x.devicesInformative >= 3 && x.devicesWorse * 2 > x.devicesInformative).length,
    top: E.slice(0, 15),
    easiest: E.slice(-5),
    heliofungia: sp.filter(x => /^Heliofungia/.test(x.species))
  };
}
R.atypical = Object.fromEntries(SUBJ.map(s => [s, atypical(s)]));

/* ========== 2. The guess: the computed guess against plausibleK and confTerm ========== */
// Naming rows: 4 names shown, one photo-naming format (k4, k2, k3), the logged e and a known key among the choices. The
// app's prediction (today): holdE, i.e. g = 1/k (plausibleK) + (1 − g) R σ(z + offset), z net of confTerm (the record's c).
// The computed guess: the same recognition s = R σ(z + c) (confTerm taken back out, no format offset: the offsets
// correct the 1/k guess), and G = E[1 / (1 + N)] over the three wrong names shown, each kept with the chance q that the
// players of the training fold could not rule it out (directed pair: key shown, wrong name offered):
//   q = (picks + α q0) / (exposure + α), exposure = Σ (1 − s) E[1 / (2 + N_-b)] over the questions where it was offered,
// iterated to a fixed point (picks = q · exposure under the rule). Personal: the player's own earlier picks of that pair,
// shrunk to the pooled q (α_p), in time order. One player left out: q is estimated without the device scored.
const NAMING = new Set(['k4', 'k2', 'k3']);
// ALPHA: the pooled prior's weight, in expected picks (2 by default, declared before the run; --alpha for the note's
// sensitivity line); ALPHA_P: the player's own record's.
const ALPHA = Number(opt('--alpha') || 2),
  ALPHA_P = 3,
  ITER = 6;
const named = scored.filter(r => NAMING.has(r.fmt) && r.ch.length === 4 && r.ch.includes(r.u) && r.e !== null && r.e > 0 && r.e <= 1 && !r.typed);
named.forEach(r => {
  const g = C.guessOf(r.mode, r.choicesRaw),
    R0 = r.sc && typeof r.sc.r === 'number' ? r.sc.r : 1;
  const sr = clip((r.e - g) / ((1 - g) * R0), 1e-3);
  r.g = g;
  r.R = R0;
  r.cf = r.sc && r.sc.c ? r.sc.c : 0;
  r.sRec = R0 * sig(logit(sr) + r.cf); // recognition, confTerm taken back out
  r.wr = r.ch.filter(c => c !== r.u);
  r.look = r.sc ? (r.sc.l ? 'look-alike' : 'none') : 'no record';
});
function fitQ(train) {
  let q = {};
  const key = (t, b) => t + '|' + b;
  for (let it = 0; it < ITER; it++) {
    const pick = {},
      exp = {};
    train.forEach(r => {
      const qq = r.wr.map(b => (q[key(r.u, b)] === undefined ? 0.5 : q[key(r.u, b)]));
      r.wr.forEach((b, i) => {
        const k = key(r.u, b);
        const rest = keptDist(qq.filter((_, j) => j !== i)).reduce((t, p, n) => t + p / (2 + n), 0);
        inc(exp, k, (1 - r.sRec) * rest);
        if (!r.right && r.a === b) inc(pick, k);
      });
    });
    const Pk = Object.values(pick).reduce((a, b) => a + b, 0),
      Ek = Object.values(exp).reduce((a, b) => a + b, 0),
      q0 = Ek ? Math.min(1, Pk / Ek) : 0.5;
    const nq = {_q0: q0};
    Object.keys(exp).forEach(k => (nq[k] = Math.min(1, Math.max(0.01, ((pick[k] || 0) + ALPHA * q0) / (exp[k] + ALPHA)))));
    q = nq;
  }
  return q;
}
function guessReading(s) {
  const L0 = named.filter(r => r.s === s);
  const per = {};
  L0.filter(r => r.dev).forEach(r => inc(per, r.dev));
  const evalDevs = Object.keys(per).filter(d => per[d] >= 100);
  if (!evalDevs.length) return {rows: L0.length, devicesWith100: 0, note: 'no device with 100 naming answers'};
  const models = ['today', 'logged', 'computed', 'computedPersonal'];
  const dev = {},
    calib = Object.fromEntries(models.map(m => [m, {}])),
    byFmt = {},
    byLook = {},
    wrongName = {uniform: [], computed: [], computedPersonal: [], hitsComputed: 0, hitsUniform: 0, n: 0};
  const pooled = Object.fromEntries(models.map(m => [m, [0, 0]]));
  const ll = (p, y) => -(y ? Math.log(clip(p)) : Math.log(clip(1 - p)));
  evalDevs.forEach(d => {
    const q = fitQ(L0.filter(r => r.dev !== d)),
      q0 = q._q0;
    const own = {},
      ownE = {};
    const D = (dev[d] = Object.fromEntries(models.map(m => [m, 0])));
    D.n = 0;
    L0.filter(r => r.dev === d)
      .sort((a, b) => a.t - b.t || a.row - b.row)
      .forEach(r => {
        const qq = r.wr.map(b => (q[r.u + '|' + b] === undefined ? q0 : q[r.u + '|' + b]));
        const qp = r.wr.map((b, i) => {
          const k = r.u + '|' + b;
          return Math.min(1, Math.max(0.01, ((own[k] || 0) + ALPHA_P * qq[i]) / ((ownE[k] || 0) + ALPHA_P)));
        });
        const G = guessFrom(qq),
          Gp = guessFrom(qp);
        const P = {
          today: r.ef,
          logged: r.e,
          computed: G + (1 - G) * r.sRec,
          computedPersonal: Gp + (1 - Gp) * r.sRec
        };
        D.n++;
        models.forEach(m => {
          const l = ll(P[m], r.right);
          D[m] += l;
          pooled[m][0] += l;
          pooled[m][1]++;
          const bin = Math.min(9, Math.floor(P[m] * 10)),
            c = (calib[m][bin] = calib[m][bin] || [0, 0, 0]);
          c[0]++;
          c[1] += P[m];
          c[2] += r.right;
        });
        [
          [byFmt, r.fmt],
          [byLook, r.look]
        ].forEach(([T, k]) => {
          const c = (T[k] = T[k] || {n: 0, ok: 0, today: 0, computed: 0, computedPersonal: 0});
          c.n++;
          c.ok += r.right;
          c.today += P.today;
          c.computed += P.computed;
          c.computedPersonal += P.computedPersonal;
        });
        if (!r.right && r.wr.includes(r.a)) {
          const i = r.wr.indexOf(r.a),
            sh = wrongShares(qq),
            shp = wrongShares(qp);
          wrongName.n++;
          wrongName.uniform.push(Math.log(1 / 3));
          wrongName.computed.push(Math.log(clip(sh[i])));
          wrongName.computedPersonal.push(Math.log(clip(shp[i])));
          const mx = Math.max(...sh);
          if (sh[i] === mx) wrongName.hitsComputed += 1 / sh.filter(x => x === mx).length;
          wrongName.hitsUniform += 1 / 3;
        }
        // the player's own record of the pair, after the answer (time order)
        r.wr.forEach((b, i) => {
          const k = r.u + '|' + b;
          const rest = keptDist(qp.filter((_, j) => j !== i)).reduce((t, p, n) => t + p / (2 + n), 0);
          inc(ownE, k, (1 - r.sRec) * rest);
          if (!r.right && r.a === b) inc(own, k);
        });
      });
  });
  const mean = A0 => A0.reduce((a, b) => a + b, 0) / A0.length;
  const perDev = Object.entries(dev).map(([d, D]) => ({
    device: d,
    n: D.n,
    today: r3(D.today / D.n),
    logged: r3(D.logged / D.n),
    computed: r3(D.computed / D.n),
    computedPersonal: r3(D.computedPersonal / D.n)
  }));
  const diffs = m => perDev.map(x => x[m] - x.today);
  const fmtT = T =>
    Object.fromEntries(
      Object.entries(T).map(([k, c]) => [
        k,
        {n: c.n, rightPct: pct(c.ok, c.n), todayPct: pct(c.today, c.n), computedPct: pct(c.computed, c.n), computedPersonalPct: pct(c.computedPersonal, c.n)}
      ])
    );
  return {
    rows: L0.length,
    rowsScored: perDev.reduce((t, x) => t + x.n, 0),
    devicesWith100: evalDevs.length,
    pooledLogLoss: Object.fromEntries(models.map(m => [m, r3(pooled[m][0] / pooled[m][1])])),
    perDevice: perDev.sort((a, b) => b.n - a.n),
    devicesBetter: Object.fromEntries(['computed', 'computedPersonal', 'logged'].map(m => [m, diffs(m).filter(x => x < 0).length])),
    medianDiff: Object.fromEntries(['computed', 'computedPersonal', 'logged'].map(m => [m, r3(median(diffs(m)))])),
    calibration: Object.fromEntries(
      models.map(m => [
        m,
        Object.keys(calib[m])
          .sort((a, b) => a - b)
          .map(b => {
            const c = calib[m][b];
            return {bin: b / 10, n: c[0], predictedPct: pct(c[1], c[0]), rightPct: pct(c[2], c[0])};
          })
      ])
    ),
    byFormat: fmtT(byFmt),
    byLookAlike: fmtT(byLook),
    wrongName: wrongName.n
      ? {
          misses: wrongName.n,
          meanLogShareUniform: r3(mean(wrongName.uniform)),
          meanLogShareComputed: r3(mean(wrongName.computed)),
          meanLogShareComputedPersonal: r3(mean(wrongName.computedPersonal)),
          topPickPctComputed: pct(wrongName.hitsComputed, wrongName.n),
          topPickPctUniform: pct(wrongName.hitsUniform, wrongName.n)
        }
      : null
  };
}
R.guess = Object.fromEntries(SUBJ.map(s => [s, guessReading(s)]));

/* ========== 3. The return after a miss: the same photo and the same pair, per device, by subject and SEL_V ========== */
// Per device, in time order over every scored answer. For each miss (and, as the baseline, each right answer): does the
// same photo come back within the next W answers of that device (any route), and does the mix-up pair (survey B's
// pairReturn) come back within 2 and within W? Windows of 50 and 200 answers, and to the end of the log (returns).
// The version is the miss's own selection record (Context s.v: SEL_V 1, 2, 3); rows before the record (v267, 2026-12-04
// 20:18) are "before the record".
const {pairReturn} = require('../survey-b/count.js');
const byDev = {};
scored.filter(r => r.dev && r.t !== null).forEach(r => (byDev[r.dev] = byDev[r.dev] || []).push(r));
Object.values(byDev).forEach(L0 => L0.sort((a, b) => a.t - b.t || a.row - b.row));
const verOf = r => (r.sel && r.sel.v ? 'v' + r.sel.v : 'before the record');
// One window W (in answers of the device): a finite W counts only the events followed by W answers (no censoring);
// W = Infinity reads to the end of the log, as survey B did, so a late event has less room to see a return.
function returns(W) {
  const ret = {},
    perDev = {};
  Object.entries(byDev).forEach(([d, L0]) => {
    L0.forEach((a, i) => {
      if ((isFinite(W) && i + W >= L0.length) || a.typed) return;
      const key = a.s + '|' + verOf(a) + '|' + (a.right ? 'right' : 'miss');
      const x = (ret[key] = ret[key] || {events: 0, photo: 0, photoRight: 0, pair2: 0, pairW: 0, routes: {}, dev: {}});
      x.events++;
      const dv = (x.dev[d] = x.dev[d] || [0, 0]);
      dv[0]++;
      let ph = false,
        p2 = false,
        pW = false;
      const end = Math.min(L0.length - 1, i + W);
      for (let j = i + 1; j <= end && !(ph && (a.right || pW)); j++) {
        const b = L0[j];
        if (!ph && a.photos.some(f => b.photos.includes(f))) {
          ph = true;
          x.photoRight += b.right;
          inc(x.routes, b.sel ? b.sel.r : b.fmt);
        }
        if (!a.right && !pW && pairReturn(a, b)) {
          pW = true;
          if (j - i <= 2) p2 = true;
        }
      }
      if (ph) {
        x.photo++;
        dv[1]++;
      }
      if (p2) x.pair2++;
      if (pW) x.pairW++;
    });
  });
  const cells = Object.fromEntries(
    Object.entries(ret)
      .sort()
      .map(([k, x]) => {
        const rates = Object.values(x.dev)
          .filter(([n]) => n >= 10)
          .map(([n, h]) => (100 * h) / n);
        return [
          k,
          {
            events: x.events,
            devices: Object.keys(x.dev).length,
            samePhotoPct: pct(x.photo, x.events),
            samePhotoDeviceMedianPct: r1(median(rates)),
            devicesWith10: rates.length,
            rightOnReturnPct: pct(x.photoRight, x.photo),
            pairWithin2Pct: k.endsWith('miss') ? pct(x.pair2, x.events) : null,
            pairInWindowPct: k.endsWith('miss') ? pct(x.pairW, x.events) : null,
            returnRoutes: x.routes
          }
        ];
      })
  );
  // per device: the same-photo return after a miss against after a right answer, devices with 10 of each
  Object.keys(ret).forEach(k => {
    if (!k.endsWith('|miss')) return;
    const base = k.slice(0, -5),
      M = ret[k],
      Rt = ret[base + '|right'];
    if (!Rt) return;
    const L1 = Object.keys(M.dev)
      .filter(d => Rt.dev[d] && M.dev[d][0] >= 10 && Rt.dev[d][0] >= 10)
      .map(d => ({misses: M.dev[d][0], missReturnPct: pct(M.dev[d][1], M.dev[d][0]), rightReturnPct: pct(Rt.dev[d][1], Rt.dev[d][0])}));
    if (L1.length)
      perDev[base] = {
        devices: L1.length,
        devicesHigherAfterMiss: L1.filter(x => x.missReturnPct > x.rightReturnPct).length,
        medianMissPct: r1(median(L1.map(x => x.missReturnPct))),
        medianRightPct: r1(median(L1.map(x => x.rightReturnPct))),
        list: L1
      };
  });
  return {window: isFinite(W) ? W : 'to the end of the log', cells, perDevice: perDev};
}
R.returns = {w50: returns(50), w200: returns(200), all: returns(Infinity)};

/* ========== 4. Stock per node and per condition band, and the burst after a card ========== */
// The stock: the photos the game holds per unit (corals: the curated slots, core.js applyCuration then applySlots, as
// analysis.js photoMeta builds them; fish and sea slugs: the tree game's photos), by each logged descriptor band. Per
// player: of the unit's photos, the share the device has been shown (any route).
const stock = {};
(() => {
  const data = rd('data.json'),
    cur = rd('curation.json'),
    qual = rd('quality.json'),
    met = rd('data/metrics.json');
  const meta = A.photoMeta(data, cur, qual, met);
  const d = JSON.parse(JSON.stringify(data));
  d.course = d.course || {};
  C.applyCuration(d, cur || {});
  C.applySlots(d, cur || {}, {autoq: (qual && qual.q) || {}});
  const sharp = Object.values(meta)
    .map(m => m[2])
    .filter(x => typeof x === 'number')
    .sort((a, b) => a - b);
  const tert = x => (typeof x !== 'number' ? 'unknown' : x <= sharp[Math.floor(sharp.length / 3)] ? 'low' : x <= sharp[Math.floor((2 * sharp.length) / 3)] ? 'mid' : 'high');
  const units = {};
  Object.entries(d.gen).forEach(([g, G]) => {
    const S = new Set();
    ['wide', 'medium', 'macro'].forEach(v => {
      const X = (G.sl || {})[v] || {};
      [...(X.game || []), ...(X.feat || []), ...(X.more || [])].forEach(p => p && p.f && S.add(p.f));
    });
    units['coral:genus:' + g] = [...S].map(f => {
      const m = meta[f] || [];
      return {f, view: m[0] || 'unknown', quality: ['unknown', 'poor', 'fair', 'good'][m[1] || 0], sharpness: tert(m[2]), source: m[3] || 'unknown'};
    });
  });
  stock.coral = units;
  [
    ['fish', 'fish-game.json'],
    ['seaslug', 'seaslug-game.json']
  ].forEach(([s, file]) => {
    const g = C.treeGameRead(rd(file)),
      M = A.photoMetaFish(g),
      U = {};
    Object.entries(g.photos || {}).forEach(([k, L0]) =>
      (L0 || []).forEach(p => {
        if (!p || !p.f) return;
        // the unit asked: the fish's family (the game's key), the sea slugs' genus (the photo's taxon; its family key
        // when the taxon names none)
        let u;
        const gen = /^([A-Z][a-z]+)( |$)/.exec(String(p.t || ''));
        if (s === 'seaslug' && gen) u = 'seaslug:genus:' + gen[1];
        else
          try {
            u = C.unitIn(C.subjectOf(s), k, p.sp || '');
          } catch (e) {
            u = k;
          }
        const m = M[p.f];
        (U[u] = U[u] || []).push({
          f: p.f,
          ease: m ? String(m[0]) : 'unknown',
          phase: m ? m[1] || 'none' : 'unknown',
          framing: m ? {p: 'profile', o: 'oblique', d: 'from above', h: 'head-on', t: 'tail'}[m[2]] || m[2] || 'none' : 'unknown'
        });
      })
    );
    stock[s] = U;
  });
})();
const BANDS = {coral: ['view', 'quality', 'sharpness', 'source'], fish: ['ease', 'phase', 'framing'], seaslug: ['ease', 'framing']};
R.stock = {};
SUBJ.forEach(s => {
  const U = stock[s],
    names = Object.keys(U),
    n = names.map(u => U[u].length);
  const bands = {};
  BANDS[s].forEach(b => {
    const levels = [...new Set(names.flatMap(u => U[u].map(p => p[b])))].sort();
    bands[b] = Object.fromEntries(
      levels.map(l => {
        const c = names.map(u => U[u].filter(p => p[b] === l).length);
        return [l, {photos: c.reduce((a, x) => a + x, 0), unitsWithNone: c.filter(x => x === 0).length, unitsUnder5: c.filter(x => x > 0 && x < 5).length, medianPerUnit: median(c)}];
      })
    );
  });
  // per player: share of the unit's photos shown, over (device, unit) pairs with 20 answers or more on the unit
  const seen = [];
  Object.entries(byDev).forEach(([d, L0]) => {
    const per = {};
    L0.filter(r => r.s === s).forEach(r => {
      const x = (per[r.u] = per[r.u] || {n: 0, ph: new Set()});
      x.n++;
      r.photos.forEach(f => x.ph.add(f));
    });
    Object.entries(per).forEach(([u, x]) => {
      const st = U[u];
      if (!st || x.n < 20) return;
      const S = new Set(st.map(p => p.f));
      const shown = [...x.ph].filter(f => S.has(f)).length;
      // per band level the unit holds: the photos this device has never been shown
      const thin = {};
      BANDS[s].forEach(b =>
        [...new Set(st.map(p => p[b]))].forEach(l => {
          const left = st.filter(p => p[b] === l && !x.ph.has(p.f)).length;
          thin[b + ': ' + l] = left;
        })
      );
      seen.push({share: shown / S.size, n: x.n, stock: S.size, left: S.size - shown, thin});
    });
  });
  R.stock[s] = {
    units: names.length,
    photos: n.reduce((a, x) => a + x, 0),
    photosPerUnit: {min: Math.min(...n), median: median(n), max: Math.max(...n)},
    unitsUnder10: n.filter(x => x < 10).length,
    unitsUnder20: n.filter(x => x < 20).length,
    bands,
    seenByPlayer: seen.length
      ? {
          devicesUnits: seen.length,
          medianSharePct: r1(100 * median(seen.map(x => x.share))),
          over50Pct: seen.filter(x => x.share > 0.5).length,
          over80Pct: seen.filter(x => x.share > 0.8).length,
          medianAnswersOnUnit: median(seen.map(x => x.n)),
          medianUnseenLeft: median(seen.map(x => x.left)),
          unseenUnder10: seen.filter(x => x.left < 10).length,
          // (device, unit) pairs whose unit holds the level, and how many of them have under 5 unseen photos in it
          thinLevels: Object.fromEntries(
            [...new Set(seen.flatMap(x => Object.keys(x.thin)))].sort().map(k => {
              const L1 = seen.filter(x => k in x.thin);
              return [k, {pairs: L1.length, under5Unseen: L1.filter(x => x.thin[k] < 5).length, none: L1.filter(x => x.thin[k] === 0).length}];
            })
          )
        }
      : null
  };
});
// The burst after a card (S6's K2): per device, an answer's right − expected (holdE) by how many units the device met for
// the first time in its previous 20 answers of that subject. A unit's first answer by the device stands for its card; the
// device's first 100 answers of the subject are left out (a player who started before the Device column met those
// units earlier, unlogged). Players as the unit: the mean over devices of each device's mean, with the pooled mean beside.
const BW = 20,
  SKIP = 100;
R.burst = {};
SUBJ.forEach(s => {
  const per = {};
  const pool = {};
  Object.entries(byDev).forEach(([d, L0]) => {
    const M = L0.filter(r => r.s === s);
    const firstAt = {};
    M.forEach((r, i) => firstAt[r.u] === undefined && (firstAt[r.u] = i));
    const isOpen = M.map((r, i) => firstAt[r.u] === i && i >= SKIP);
    M.forEach((r, i) => {
      if (i < SKIP + BW || r.ef === null) return;
      let k = 0;
      for (let j = i - BW; j < i; j++) if (isOpen[j]) k++;
      const b = k >= 3 ? '3+' : String(k);
      const x = ((per[d] = per[d] || {})[b] = (per[d] || {})[b] || [0, 0]);
      x[0]++;
      x[1] += r.right - r.ef;
      const p = (pool[b] = pool[b] || [0, 0, 0]);
      p[0]++;
      p[1] += r.right - r.ef;
      p[2] += r.right;
    });
  });
  const T = {};
  ['0', '1', '2', '3+'].forEach(b => {
    const devs = Object.values(per)
      .map(x => x[b])
      .filter(x => x && x[0] >= 10);
    const p = pool[b] || [0, 0, 0];
    T[b] = {
      answers: p[0],
      rightPct: pct(p[2], p[0]),
      pooledRmePts: p[0] ? r1((100 * p[1]) / p[0]) : null,
      devicesWith10: devs.length,
      deviceMeanRmePts: devs.length ? r1((100 * devs.reduce((t, x) => t + x[1] / x[0], 0)) / devs.length) : null
    };
  });
  // per device: the difference between answers with one or more openings in the window and with none
  const dd = Object.values(per)
    .filter(x => x['0'] && x['0'][0] >= 20 && ['1', '2', '3+'].some(b => x[b]))
    .map(x => {
      const o = ['1', '2', '3+'].map(b => x[b] || [0, 0]).reduce((a, y) => [a[0] + y[0], a[1] + y[1]], [0, 0]);
      return o[0] >= 10 ? (100 * o[1]) / o[0] - (100 * x['0'][1]) / x['0'][0] : null;
    })
    .filter(x => x !== null);
  R.burst[s] = {window: BW, skipFirst: SKIP, byOpenings: T, devicesCompared: dd.length, devicesLowerAfterCards: dd.filter(x => x < 0).length, medianDiffPts: r1(median(dd))};
});

/* ---------- output ---------- */
const out = opt('--json');
if (out) fs.writeFileSync(out, JSON.stringify(R, null, 1));
console.log(JSON.stringify(R, null, 1));
