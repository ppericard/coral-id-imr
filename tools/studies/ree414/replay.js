// REE-414, step 1: the level replay. Does a whole-tree reference score order players better than the root Elo on their
// later identification of observations they had never seen? (docs/reviews/2026-12-09-ree414-level-replay.md; its
// section 1 was declared and committed before the run). Read-only and offline: it reads the export of
// ../ree395/rewrite-pr6/prep.js and the folds of ./folds_pure.py, both kept outside the repository, and prints aggregates
// only: no device id, no name, no row of one device (rules D1, D2, L12). Nothing here is served or changes the app.
//
//   node tools/studies/ree414/replay.js <export.json> <folds.json> [--json <report.json>] [--draws 400] [--boot 2000]
//
// The private input (never the Name column, the Activity tab or any column with names): the Answers tab's columns B to
// O, R to W and Y, as prep.js reads them. The device is the players' stand-in.
//
// Each device is replayed through core.js replayProgress with the state on (core.js stateOpt, the subject's photo
// records), its model built the served way (../ree395/rewrite-pr6/timereplay.js foldModel) from PR 6's "pure" fit
// without that device (a device under 100 answers: the fit on every device). At a cutoff the state is frozen and read:
//   root    the root's mean and variance; the root Elo in the points players see (study A's pts, core.js eloShow);
//   S       the whole-tree reference score of benchmark ref-1 (provisional, not Pierre's decision): the expected share
//           right over the subject's end units U (study A's list) with equal weight per unit, then per observation
//           within it; guess 0, the format level's spread and the photo memory's spread integrated (logistic-normal,
//           core.js ST_LN); a unit never answered at 0 with the model's unit spread. DRAWS draws, each with one root,
//           one deviation per unit and one value per pooled node, shared by every observation that reads it, the score
//           averaged within a draw, the 5% and 95% quantiles over draws. ref-1f: equal weight per child at each fork
//           (corals: coral family, genus, confirmed species, observation).
//   refPts  S and its ends mapped through B(a), the reference score of a player whose root is exactly a and whose
//           deviations are unknown, back to a root, then to points; W the width of that 90% interval.
//   A       study A's level (the root plus the mean deviation over U) and its standard deviation, and its lower bound
//           at 1.28 standard deviations.
// The judged answers in the window after a cutoff (the device's next WINDOW answers): a unit of U, a scoring record,
// a row PR 5's fit reads (prep.js fit), an observation never shown to the device before. Each is predicted from the
// frozen state by two arms: tree (the state as it is) and root (the unit's deviation unknown: 0 with the unit spread),
// with the question's real format, guess and pooled parts (core.js stateParts, stateEta, stateChance). The later
// performance L: the MAP ability from the judged answers alone, each predicted from the pooled side only, weighted
// equally per unit sampled then per observation, the model's root as the prior.
// Cutoffs: every day at 00:00 Manila (primary) and the device's 25th to 400th answer (secondary).
//
// One scale. Each device is read in its own model, whose logits move with that model's centre and pooled
// difficulties, so no logit or point is compared across devices. Every quantity two devices are compared on (a score,
// a gate's width, the later outcome, every pair's order) is an expected success on the reference draw ref-1, through
// the device's own model's B: the root Elo's reading rootS = B(root mean), S, A's level and lower bound through B, the
// widths WS and rootWS, the outcome L = B(later ability) (laterS). Points (refPts, root, W, A) are for display only.
'use strict';
const fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..', '..');
const C = require(path.join(REPO, 'core.js'));
const ST = path.join(REPO, 'tools', 'studies', 'ree395');
const P5 = require(path.join(ST, 'rewrite-pr5', 'prep.js'));
const TR = require(path.join(ST, 'rewrite-pr6', 'timereplay.js'));
const SRV = require(path.join(ST, 'switchon', 'served.js'));

const WINDOW = 100, // the answers after a cutoff whose judged ones are the outcome
  MIN_BEFORE = 10, // a device's answers in the subject before a daily cutoff to be in its roster
  MIN_JUDGED = 20, // its judged answers in the window
  MIN_ROSTER = 3, // devices in a roster for a concordance
  STEP = 5, // a device's path is read every STEP answers
  COUNTS = [25, 50, 100, 200, 400],
  SHOW = 200, // progress.js ELO_MIN
  Z90 = 1.6449, // two-sided 90%: the interval's ends
  KA = 1.2816, // study A's lower bound
  DS = Array.from({length: 50}, (_, i) => i + 1), // D swept: the 90% width on the one scale, in points of expected success (%)
  BANDS = [0, 0.5, 0.8],
  CELL = 10, // a device's own figure in a band from this many judged answers
  DAY = 86400000,
  MANILA = 8 * 3600000;
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const sigm = x => 1 / (1 + Math.exp(-x));
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const sorted = a => [...a].sort((x, y) => x - y);
const q = (a, p) => {
  if (!a.length) return null;
  const s = sorted(a),
    i = (s.length - 1) * p,
    lo = Math.floor(i);
  return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo);
};
const r0 = x => (x === null || x === undefined || !isFinite(x) ? null : Math.round(x)),
  r3 = x => (x === null || x === undefined || !isFinite(x) ? null : Math.round(x * 1000) / 1000),
  r4 = x => (x === null || x === undefined || !isFinite(x) ? null : Math.round(x * 1e4) / 1e4);
const dist = (a, f = r0) => (a.length ? {n: a.length, min: f(Math.min(...a)), med: f(q(a, 0.5)), max: f(Math.max(...a))} : {n: 0});
const ll = (p, y) => -Math.log(Math.min(1 - 1e-12, Math.max(1e-12, y ? p : 1 - p)));
const words = x =>
  String(x || '')
    .split(/\s+/)
    .filter(Boolean);
// A seeded generator (mulberry32) and standard normals (Box-Muller): the same draws for every device.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function normals(n, R) {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i += 2) {
    const u = Math.max(1e-12, R()),
      v = R(),
      m = Math.sqrt(-2 * Math.log(u));
    out[i] = m * Math.cos(2 * Math.PI * v);
    if (i + 1 < n) out[i + 1] = m * Math.sin(2 * Math.PI * v);
  }
  return out;
}

// ---- The reference draw: cells {u, sp, w} of the subject's end units U, per weighting.
function cellsOf(s, U, M, gen, doc) {
  const lv = id => (M.b || []).find(L => L.id === id),
    deep = !!lv('species') || Array.isArray(M.p.photo);
  const leaf = new Map(),
    fork = new Map(),
    add = (m, u, sp, w) => m.set(u + '\u0000' + sp, (m.get(u + '\u0000' + sp) || 0) + w);
  if (!deep) {
    // no pooled part below the unit and no photo memory: every observation of a unit has the same chance
    U.forEach(u => (add(leaf, u, '', 1 / U.length), add(fork, u, '', 1 / U.length)));
  } else {
    if (s !== 'coral') throw new Error(s + ': a model with parts below the unit needs its observations walked (only the corals have it)');
    // the photos in play: every photo record of data.json but its candidates (cand), by its unit (the taxon's genus)
    const obs = new Map(U.map(u => [u, new Map()]));
    const walk = x => {
      if (Array.isArray(x)) return x.forEach(walk);
      if (!x || typeof x !== 'object') return;
      if (typeof x.f === 'string' && typeof x.t === 'string') {
        const u = x.t.split(' ')[0];
        if (obs.has(u)) {
          const o = C.obsKey(x.o, x.f),
            sp = C.stateKeys('', '', [C.stateTaxon(x)]).species || '';
          if (!obs.get(u).has(o)) obs.get(u).set(o, sp);
        }
      }
      Object.keys(x).forEach(k => typeof x[k] === 'object' && x[k] && walk(x[k]));
    };
    Object.keys(doc)
      .filter(k => k !== 'cand')
      .forEach(k => walk(doc[k]));
    const fams = new Map();
    U.forEach(u => {
      const f = (gen[u] || {}).fam || '?';
      if (!fams.has(f)) fams.set(f, []);
      fams.get(f).push(u);
    });
    U.forEach(u => {
      const O = [...obs.get(u).values()];
      if (!O.length) {
        add(leaf, u, '', 1 / U.length);
        add(fork, u, '', 1 / fams.size / fams.get((gen[u] || {}).fam || '?').length);
        return;
      }
      O.forEach(sp => add(leaf, u, sp, 1 / U.length / O.length));
      const kids = new Map();
      O.forEach(sp => kids.set(sp, (kids.get(sp) || 0) + 1));
      const wu = 1 / fams.size / fams.get((gen[u] || {}).fam || '?').length;
      kids.forEach((n, sp) => add(fork, u, sp, wu / kids.size));
    });
  }
  const list = m => [...m].map(([k, w]) => ({u: k.split('\u0000')[0], sp: k.split('\u0000')[1], w}));
  return {leaf: list(leaf), fork: list(fork), deep};
}

// ---- A model's constants for the reference draw, and its curve B(a).
function refModel(M, cells, U, SP, Z) {
  const lv = id => (M.b || []).find(L => L.id === id),
    LU = lv('unit'),
    LS = lv('species'),
    LF = lv('fmt'),
    node = (L, k) => (L ? (Array.isArray(L.nodes[k]) ? L.nodes[k] : [0, L.sd * L.sd]) : [0, 0]),
    vfmt = LF ? LF.sd * LF.sd : 0,
    vph = Array.isArray(M.p.photo) ? M.p.photo[0] * M.p.photo[0] : 0,
    den = Math.sqrt(1 + C.ST_LN * (vfmt + vph)),
    ui = new Map(U.map((u, i) => [u, i])),
    si = new Map(SP.map((s, i) => [s, i])),
    prep = list =>
      list.map(c => {
        const nu = node(LU, c.u),
          ns = c.sp && LS ? node(LS, c.sp) : [0, 0];
        return {i: ui.get(c.u), j: c.sp ? si.get(c.sp) : -1, w: c.w, nm: (LU ? LU.sign : 0) * nu[0], ns: Math.sqrt(nu[1]), sg: LU ? LU.sign : 0, sm: (LS ? LS.sign : 0) * ns[0], ss: Math.sqrt(ns[1]), sgs: LS ? LS.sign : 0};
      }),
    vu = M.p.unit[0] * M.p.unit[0],
    sc = C.stateSc(M),
    per = C.ELO_SHOW.P / sc[2],
    pts = x => C.ELO_SHOW.B + C.ELO_SHOW.E * sc[1] + per * (x - sc[0]);
  const R = {M, den, vu, sc, per, pts, cells: {leaf: prep(cells.leaf), fork: prep(cells.fork)}, Z};
  // S per draw for a root [m, v] and the deviations dev(u index) -> [m, v]
  R.draws = (root, dev, w) => {
    const K = Z.K,
      out = new Float64Array(K),
      cs = R.cells[w],
      nU = U.length,
      dm = new Float64Array(nU),
      ds = new Float64Array(nU);
    for (let i = 0; i < nU; i++) {
      const d = dev(i);
      dm[i] = d[0];
      ds[i] = Math.sqrt(d[1]);
    }
    const sr = Math.sqrt(root[1]);
    for (let d = 0; d < K; d++) {
      const a = root[0] + sr * Z.z0[d],
        o1 = d * nU,
        o3 = d * SP.length;
      let S = 0;
      for (const c of cs) {
        let m = a + dm[c.i] + ds[c.i] * Z.z1[o1 + c.i] + c.nm + c.sg * c.ns * Z.z2[o1 + c.i];
        if (c.j >= 0) m += c.sm + c.sgs * c.ss * Z.z3[o3 + c.j];
        S += c.w * sigm(m / den);
      }
      out[d] = S;
    }
    return out;
  };
  // B(a) on a grid, per weighting: a player whose root is exactly a, every deviation unknown
  R.grid = {};
  const A = Array.from({length: 241}, (_, i) => M.c - 6 + 0.05 * i);
  ['leaf', 'fork'].forEach(w => {
    R.grid[w] = A.map(a => [a, mean([...R.draws([a, 0], () => [0, vu], w)])]);
  });
  // B itself: a root a (the model's logits) to the expected success on the reference draw, the one scale every
  // quantity compared across devices is put on (the doc's section "One scale")
  R.fwd = (a, w = 'leaf') => {
    const G = R.grid[w];
    if (a <= G[0][0]) return G[0][1];
    if (a >= G[G.length - 1][0]) return G[G.length - 1][1];
    const i = Math.min(G.length - 2, Math.floor((a - G[0][0]) / 0.05)),
      f = (a - G[i][0]) / (G[i + 1][0] - G[i][0]);
    return G[i][1] + f * (G[i + 1][1] - G[i][1]);
  };
  // S back to a root through B, then to points: for display only, never compared across devices
  R.toPts = (S, w) => {
    const G = R.grid[w];
    if (S <= G[0][1]) return pts(G[0][0]);
    if (S >= G[G.length - 1][1]) return pts(G[G.length - 1][0]);
    let lo = 0,
      hi = G.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (G[mid][1] <= S) lo = mid;
      else hi = mid;
    }
    const f = (S - G[lo][1]) / (G[hi][1] - G[lo][1] || 1);
    return pts(G[lo][0] + f * (G[hi][0] - G[lo][0]));
  };
  return R;
}

// ---- What the frozen state says at a cutoff.
function snap(P, R, U, wOf) {
  const G = (P || {})[C.LEVEL];
  if (!G || !Array.isArray(G.st)) return null;
  const [mr, vr] = G.st,
    vu = R.vu,
    dev = i => (Array.isArray((P[U[i]] || {}).st) ? P[U[i]].st : [0, vu]);
  // On the one scale (expected success on the reference draw, a share): rootS, the root Elo's own reading (the root
  // alone, every deviation unknown: B of the root, the same order as the Elo shown within a model), its 90% width
  // rootWS; S and its 90% width WS. In points, for display only: root, rootW, pts, W.
  const sr = Math.sqrt(vr),
    out = {
      n: (G.ok || 0) + (G.ko || 0),
      mr,
      vr,
      rootS: R.fwd(mr),
      rootWS: R.fwd(mr + Z90 * sr) - R.fwd(mr - Z90 * sr),
      root: R.pts(mr),
      rootW: 2 * Z90 * R.per * sr
    };
  ['leaf', 'fork'].forEach(w => {
    const d = R.draws([mr, vr], dev, w),
      lo = q([...d], 0.05),
      hi = q([...d], 0.95),
      c = mean([...d]);
    out[w] = {S: c, lo, hi, WS: hi - lo, pts: R.toPts(c, w), W: R.toPts(hi, w) - R.toPts(lo, w)};
  });
  let sm = 0,
    sv = 0,
    met = 0,
    cov = 0;
  U.forEach((u, i) => {
    const own = Array.isArray((P[u] || {}).st),
      d = dev(i);
    sm += d[0];
    sv += d[1];
    if (own) {
      met++;
      cov += wOf[i];
    }
  });
  const lv = mr + sm / U.length,
    lvV = vr + sv / (U.length * U.length);
  // study A's level and its lower bound at KA standard deviations, read through B onto the one scale (AS, LBS); in
  // points for display (A, Asd, LB)
  out.AS = R.fwd(lv);
  out.LBS = R.fwd(lv - KA * Math.sqrt(lvV));
  out.A = R.pts(lv);
  out.Asd = R.per * Math.sqrt(lvV);
  out.LB = out.A - KA * out.Asd;
  out.met = met;
  out.cov = cov;
  return out;
}

// ---- The two arms on one held-out row, from the frozen records P; and the pooled-only predictor for L.
function arms(P, r, R, opt) {
  const M = R.M,
    t = String(r[2]),
    mode = String(r[5] || ''),
    chs = words(r[10]),
    k = C.kOf(mode, r[10]),
    keys = opt.keys(r),
    st = {M, keys, ph: opt.ph(r), c: '', fix: true},
    parts = C.stateParts(st, P, t, '', false, 0, []),
    gk = isFinite(k) ? C.stateGuess(M, t, chs, keys.fmt) : null,
    g = !isFinite(k) ? 0 : gk !== null ? gk : 1 / k,
    sc = C.scoreRec(r[C.LOG_SC]),
    Rr = sc && sc.r !== undefined ? sc.r : 1;
  const tree = C.stateEta(parts),
    alt = parts.map((x, i) => (i === 1 ? [[0, R.vu], x[1], x[2], x[3]] : x)),
    root = C.stateEta(alt),
    rootPart = parts[0];
  return {
    tree: C.stateChance(tree.m, tree.V, g, Rr),
    root: C.stateChance(root.m, root.V, g, Rr),
    // the pooled side alone: the root arm's linear predictor without the root's mean, its variance without the root's
    eta: root.m - rootPart[0][0],
    V: root.V - rootPart[0][1] - rootPart[2],
    g,
    R: Rr
  };
}
// L: the MAP ability from the judged answers xs ({y, eta, V, g, R, w}), the root's prior N(c, v0)
function later(xs, c, v0) {
  const W = xs.reduce((s, x) => s + x.w, 0),
    f = th => {
      let s = -((th - c) * (th - c)) / (2 * v0);
      xs.forEach(x => {
        const p = x.g + (1 - x.g) * x.R * sigm((th + x.eta) / Math.sqrt(1 + C.ST_LN * x.V));
        s += ((x.w * xs.length) / W) * -ll(p, x.y);
      });
      return s;
    };
  let a = c - 8,
    b = c + 8;
  const gr = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 80; i++) {
    const x1 = b - gr * (b - a),
      x2 = a + gr * (b - a);
    if (f(x1) < f(x2)) a = x1;
    else b = x2;
  }
  return (a + b) / 2;
}
// The later outcome on the one scale: the device's later ability, fitted in its own model's logits, read through that
// model's B as the expected success on the reference draw. A model's logits move with its centre and its pooled
// difficulties (a centre +1 and every eta -1 give the same chances and an ability +1); B moves with them, so this does
// not.
const laterS = (xs, R) => R.fwd(later(xs, R.M.c, R.M.p.root[0] * R.M.p.root[0]));

// ---- One subject.
function subject(s, xs, F, ctx) {
  const {models, mem, params, Z0} = ctx,
    S = C.subjectOf(s),
    doc = read(path.join(REPO, S.replayed.file || (s === 'coral' ? 'data.json' : s + '.json'))),
    gen = S.replayed.gen(doc),
    pmFile = S.replay ? 'data.json' : S.replayed.file || ((S.pool || {}).files || [])[0],
    // pm: the photo records the state reads, as the sheet's replay reads them (Code.gs statePm_); om: every photo record
    // of the subject's content files, for the observation each photo shown belongs to (the fish's and the sea slugs'
    // game photos are in <subject>-game.json, which pm leaves out: their models read no photo below the unit)
    pm = C.statePhotoMap([read(path.join(REPO, pmFile))]),
    om = C.statePhotoMap(
      [pmFile, s + '-game.json', ...((S.pool || {}).files || [])]
        .filter((f, i, a) => a.indexOf(f) === i && fs.existsSync(path.join(REPO, f)))
        .map(f => read(path.join(REPO, f)))
    ),
    ask = C.idAsk(C.idForm('')),
    asked = M => C.stateModelsAsk({[s]: M}, ask)[s],
    servedRaw = models[s],
    V = ((F || {}).variants || {}).pure || {folds: {}};
  // U: the units of the rank the log asks most (study A's list)
  const pre = id => (String(id).includes(':') ? String(id).split(':')[0] + ':' : ''),
    tally = {};
  xs.forEach(x => (tally[pre(x.row[2])] = (tally[pre(x.row[2])] || 0) + 1));
  const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0],
    U0 = S.score ? Object.keys(gen).filter(k => pre(k) === top) : C.gameOf(doc),
    // a perimeter (perimeters.js): its end units among U0, the reference draw and the judged answers restricted to them
    U = ctx.units ? (P => U0.filter(u => P.has(u)))(new Set(ctx.units(s, doc, U0))) : U0,
    inU = new Set(U);
  if (!U.length) throw new Error(s + ': the perimeter holds no unit of the game');
  // a device's model: the fit without it, else the fit on every device, else (no fit for the subject) the served model
  const modelFor = p => (V.folds[p] || V.full ? asked(TR.foldModel(SRV, servedRaw, V.folds[p] || V.full, s, mem, params)) : asked(servedRaw));
  const M0 = modelFor('__none__'),
    cells = cellsOf(s, U, M0, gen, doc),
    SP = [...new Set([...cells.leaf, ...cells.fork].map(c => c.sp).filter(Boolean))].sort(),
    K = ctx.draws,
    Z = {K, z0: Z0.slice(0, K), z1: normals(K * U.length, rng(11)), z2: normals(K * U.length, rng(12)), z3: normals(Math.max(1, K * SP.length), rng(13))},
    wOf = U.map(u => cells.leaf.filter(c => c.u === u).reduce((a, c) => a + c.w, 0));
  const out = {units: U.length, cellsLeaf: cells.leaf.length, cellsFork: cells.fork.length, species: SP.length, answers: xs.length};
  const devs = [...new Set(xs.map(x => x.p))];
  out.devices = devs.length;
  out.heldOut = devs.filter(p => V.folds[p]).length;
  const D = [],
    check = {rows: 0, equal: 0, maxGap: 0},
    left = {notU: 0, noScore: 0, notFit: 0, seen: 0, noKey: 0};
  const t0 = Date.now();
  devs.forEach(p => {
    // the device's rows in time order (a stable sort: the rows of one minute keep the tab's order), as replayProgress
    // reads them, so a prefix of n rows is the n answers before a cutoff
    const mine = xs
        .map((x, i) => [x, i])
        .filter(([x]) => x.p === p)
        .sort((a, b) => a[0].row[1] - b[0].row[1] || a[1] - b[1])
        .map(([x]) => x),
      rows = mine.map(x => {
        const r = x.row.slice();
        r[13] = x.zm === 0 || x.zm === 1 ? x.zm : null;
        r[18] = x.rk || '';
        return r;
      }),
      M = modelFor(p),
      R = refModel(M, cells, U, SP, Z),
      opt = C.stateOpt(M, pm),
      gp = {gen, state: opt},
      run = n => (C.replayProgress(rows.slice(0, n), gp)[p] || {}).P || {};
    // the rows' flags: judged, unseen, the observation and unit
    const seen = new Set(),
      info = rows.map((r, i) => {
        const x = mine[i],
          fsAll = words(r[6]),
          key = P5.keyPhotos(String(r[5] || ''), fsAll),
          ob = f => C.obsKey((om[f] || [])[1], f),
          t = String(r[2]);
        let why = null;
        if (!inU.has(t)) why = 'notU';
        else if (!r[C.LOG_SC]) why = 'noScore';
        else if (!x.fit) why = 'notFit';
        else if (!key.length) why = 'noKey';
        else if (key.some(f => seen.has(ob(f)))) why = 'seen';
        fsAll.forEach(f => seen.add(ob(f)));
        return {judged: !why, why, o: key.length ? ob(key[0]) : '', u: t, y: r[4] ? 1 : 0, time: r[1]};
      });
    // the chance before each answer in the sequential replay (to check the frozen arms against it)
    const eSeq = new Map();
    C.replayProgress(rows, {...gp, onAnswer: (r, a) => eSeq.set(r, a.e)});
    const firstT = rows.length ? rows[0][1] : 0;
    // the path, every STEP answers
    const path_ = [],
      Pat = new Map();
    for (let n = STEP; n <= rows.length; n += STEP) {
      const P = run(n),
        z = snap(P, R, U, wOf);
      if (z) {
        z.at = n;
        z.time = rows[n - 1][1];
        path_.push(z);
      }
      if (COUNTS.includes(n)) Pat.set(n, P);
    }
    // the judged answers of the window after n answers, from the frozen records P
    const windowOf = (P, n) => {
      const J = [];
      for (let i = n; i < Math.min(rows.length, n + WINDOW); i++) {
        const f = info[i];
        if (!f.judged) continue;
        const a = arms(P, rows[i], R, opt);
        if (i === n && eSeq.has(rows[i])) {
          const gap = Math.abs(eSeq.get(rows[i]) - a.tree);
          check.rows++;
          if (gap < 1e-6) check.equal++;
          check.maxGap = Math.max(check.maxGap, gap);
        }
        J.push({...a, y: f.y, u: f.u, o: f.o, first: !Array.isArray((P[f.u] || {}).st) && !J.some(j => j.u === f.u), unmet: !Array.isArray((P[f.u] || {}).st)});
      }
      if (J.length < MIN_JUDGED) return null;
      // weights: equal per unit sampled, then per observation
      const byU = new Map();
      J.forEach(j => byU.set(j.u, (byU.get(j.u) || new Set()).add(j.o)));
      J.forEach(j => (j.w = 1 / byU.size / byU.get(j.u).size));
      const L = laterS(J, R);
      return {J, L};
    };
    info.forEach(f => {
      if (!f.judged) left[f.why]++;
    });
    const cuts = {count: {}, day: {}};
    COUNTS.forEach(n => {
      if (!Pat.has(n)) return;
      const z = path_.find(y => y.at === n),
        w = windowOf(Pat.get(n), n);
      if (z && w) cuts.count[n] = {z, ...w};
    });
    D.push({p, rows, info, path: path_, firstT, R, run, opt, windowOf, cuts, held: !!V.folds[p], n: rows.length});
  });
  // the daily cutoffs: every day at 00:00 Manila across the subject's log
  const times = xs.map(x => x.row[1]).filter(t => t > 0),
    dayOf = t => Math.floor((t + MANILA) / DAY),
    days = [];
  for (let d = dayOf(Math.min(...times)) + 1; d <= dayOf(Math.max(...times)); d++) days.push(d * DAY - MANILA);
  const board = days.map(() => []); // every device with an answer before the cutoff: its snapshot
  D.forEach(d => {
    days.forEach((T, k) => {
      const n = d.rows.filter(r => r[1] < T).length;
      if (!n) return;
      const P = d.run(n),
        z = snap(P, d.R, U, wOf);
      if (!z) return;
      const w = n >= MIN_BEFORE ? d.windowOf(P, n) : null;
      board[k].push({d, z, w, n});
      if (w) d.cuts.day[k] = {z, ...w};
    });
  });
  out.compute_s = Math.round((Date.now() - t0) / 1000);
  out.check = {...check, maxGap: r4(check.maxGap)};
  out.left = left;
  out.days = days.length;

  // ---- The rosters and the per-device measures.
  const devIdx = new Map(D.map((d, i) => [d.p, i]));
  const rosterOf = kind => {
    const R = [];
    if (kind === 'day')
      board.forEach((b, k) => {
        const m = b.filter(e => e.w);
        if (m.length >= MIN_ROSTER) R.push(m.map(e => ({i: devIdx.get(e.d.p), z: e.z, L: e.w.L, J: e.w.J})));
      });
    else
      COUNTS.forEach(n => {
        const m = D.filter(d => d.cuts.count[n]);
        if (m.length >= MIN_ROSTER) R.push(m.map(d => ({i: devIdx.get(d.p), z: d.cuts.count[n].z, L: d.cuts.count[n].L, J: d.cuts.count[n].J, n})));
      });
    return R;
  };
  const agree = (a, b, la, lb) => {
    const s = Math.sign(a - b),
      t = Math.sign(la - lb);
    return s === 0 ? 0.5 : s === t ? 1 : 0;
  };
  // every score compared across devices, on the one scale (snap): the root Elo's reading, S per weighting, study A's
  // level and lower bound
  const SCORES = {root: e => e.z.rootS, tree: e => e.z.leaf.S, fork: e => e.z.fork.S, A: e => e.z.AS, LB: e => e.z.LBS};
  // per resample: the device copies' mean concordance difference (score minus root); idx: the devices drawn, repeats
  // kept. The rosters are the original ones (MIN_ROSTER devices or more, rosterOf); within a resample a copy is compared
  // with every copy of another device, never with a copy of its own device.
  function concord(rosters, score, idx) {
    const copies = idx || D.map((_, i) => i),
      acc = new Map(); // copy position -> [sum, cutoffs]
    rosters.forEach(R => {
      const at = new Map(R.map(e => [e.i, e]));
      const here = copies.map((i, c) => [c, at.get(i)]).filter(([, e]) => e);
      here.forEach(([c, e]) => {
        let sd = 0,
          n = 0;
        here.forEach(([c2, f]) => {
          if (f.i === e.i) return;
          sd += agree(score(e), score(f), e.L, f.L) - agree(SCORES.root(e), SCORES.root(f), e.L, f.L);
          n++;
        });
        if (!n) return;
        const a = acc.get(c) || [0, 0, 0];
        a[0] += sd / n;
        a[1]++;
        acc.set(c, a);
      });
    });
    return [...acc.values()].map(a => a[0] / a[1]);
  }
  // plain concordance of a score (not a difference), per device
  function level(rosters, score) {
    const acc = new Map();
    rosters.forEach(R => {
      R.forEach(e => {
        let s = 0,
          n = 0;
        R.forEach(f => {
          if (f.i === e.i) return;
          s += agree(score(e), score(f), e.L, f.L);
          n++;
        });
        const a = acc.get(e.i) || [0, 0];
        a[0] += s / n;
        a[1]++;
        acc.set(e.i, a);
      });
    });
    return [...acc.values()].map(a => a[0] / a[1]);
  }
  const B = ctx.boot,
    RB = rng(97);
  const boot = (fn, nDev) => {
    const v = [];
    for (let b = 0; b < B; b++) {
      const idx = Array.from({length: nDev}, () => Math.floor(RB() * nDev)),
        x = fn(idx);
      if (x !== null && isFinite(x)) v.push(x);
    }
    return v.length ? [r4(q(v, 0.025)), r4(q(v, 0.975))] : null;
  };
  const tally3 = a => ({better: a.filter(x => x > 1e-12).length, worse: a.filter(x => x < -1e-12).length, tied: a.filter(x => Math.abs(x) <= 1e-12).length});
  out.concordance = {};
  ['day', 'count'].forEach(kind => {
    const Rs = rosterOf(kind);
    const o = (out.concordance[kind] = {rosters: Rs.length, sizes: dist(Rs.map(R => R.length)), devices: new Set(Rs.flatMap(R => R.map(e => e.i))).size});
    if (!Rs.length) {
      o.verdict = 'not enough data';
      return;
    }
    o.level = {};
    Object.keys(SCORES).forEach(k => (o.level[k] = r3(mean(level(Rs, SCORES[k])))));
    ['tree', 'fork', 'A', 'LB'].forEach(k => {
      const d = concord(Rs, SCORES[k]);
      o[k] = {mean: r4(mean(d)), ci95: boot(idx => mean(concord(Rs, SCORES[k], idx)), D.length), devices: d.length, ...tally3(d)};
    });
    if (kind === 'count')
      o.byCount = COUNTS.map(n => {
        const R = Rs.filter(x => x[0].n === n);
        if (!R.length) return {n, devices: 0};
        const d = concord(R, SCORES.tree);
        return {n, devices: R[0].length, treeMinusRoot: r4(mean(d)), ...tally3(d), root: r3(mean(level(R, SCORES.root))), tree: r3(mean(level(R, SCORES.tree)))};
      });
  });

  // ---- The predictions behind the ordering: per device over its daily cutoffs' judged answers.
  const per = D.map(d => Object.values(d.cuts.day).flatMap(c => c.J.map(j => ({...j, cov: c.z.cov}))));
  const sel = {all: j => true, first: j => j.first, rest: j => !j.first};
  out.predictions = {};
  Object.keys(sel).forEach(k => {
    const rows = per.map(J => J.filter(sel[k])).filter(J => J.length >= CELL);
    const llR = rows.map(J => mean(J.map(j => ll(j.root, j.y)))),
      llT = rows.map(J => mean(J.map(j => ll(j.tree, j.y)))),
      dLL = llR.map((x, i) => x - llT[i]),
      reR = rows.map(J => mean(J.map(j => j.y - j.root))),
      reT = rows.map(J => mean(J.map(j => j.y - j.tree))),
      dAbs = reR.map((x, i) => Math.abs(x) - Math.abs(reT[i]));
    const bootMean = a => boot(idx => mean(idx.map(i => a[i])), a.length);
    out.predictions[k] = {
      devices: rows.length,
      answers: rows.reduce((s, J) => s + J.length, 0),
      logloss: {root: r4(mean(llR)), tree: r4(mean(llT)), rootMinusTree: r4(mean(dLL)), ci95: bootMean(dLL), ...tally3(dLL)},
      rightMinusExpected: {root: r4(mean(reR)), rootCi: bootMean(reR), tree: r4(mean(reT)), treeCi: bootMean(reT), absRootMinusAbsTree: r4(mean(dAbs)), ci95: bootMean(dAbs), ...tally3(dAbs)}
    };
  });
  out.calibration = BANDS.map((lo, b) => {
    const hi = BANDS[b + 1] === undefined ? 1.01 : BANDS[b + 1],
      rows = per.map(J => J.filter(j => j.cov >= lo && j.cov < hi)).filter(J => J.length >= CELL);
    return {
      band: lo + '-' + (BANDS[b + 1] === undefined ? '1' : hi),
      devices: rows.length,
      answers: rows.reduce((s, J) => s + J.length, 0),
      rightMinusExpected: {root: r4(mean(rows.map(J => mean(J.map(j => j.y - j.root))))), tree: r4(mean(rows.map(J => mean(J.map(j => j.y - j.tree)))))},
      predicted: {root: r3(mean(rows.map(J => mean(J.map(j => j.root))))), tree: r3(mean(rows.map(J => mean(J.map(j => j.tree)))))},
      right: r3(mean(rows.map(J => mean(J.map(j => j.y)))))
    };
  });

  // ---- The scores themselves at the end of each device's path, and how far S and the root part.
  const ends = D.map(d => d.path[d.path.length - 1]).filter(Boolean);
  out.ends = {
    devices: ends.length,
    // on the one scale, in points of expected success (%)
    S: dist(ends.map(z => 100 * z.leaf.S), r3),
    treeMinusRootS: dist(ends.map(z => 100 * (z.leaf.S - z.rootS)), r3),
    forkMinusLeafS: dist(ends.map(z => 100 * (z.fork.S - z.leaf.S)), r3),
    WS: dist(ends.map(z => 100 * z.leaf.WS), r3),
    rootWS: dist(ends.map(z => 100 * z.rootWS), r3),
    // each device's own figures in Elo points, for display (never compared across devices)
    treeMinusRoot: dist(ends.map(z => z.leaf.pts - z.root)),
    W: dist(ends.map(z => z.leaf.W)),
    rootW: dist(ends.map(z => z.rootW)),
    cov: dist(ends.map(z => 100 * z.cov))
  };
  out.along = COUNTS.map(n => {
    const zs = D.map(d => d.path.find(z => z.at === n)).filter(Boolean);
    return {
      n,
      devices: zs.length,
      WS: dist(zs.map(z => 100 * z.leaf.WS), r3),
      rootWS: dist(zs.map(z => 100 * z.rootWS), r3),
      W: dist(zs.map(z => z.leaf.W)),
      rootW: dist(zs.map(z => z.rootW))
    };
  });
  // Display only: what a width D on the one scale is in Elo points for a typical device (the median S at the end of
  // the log), through the fit on every device's B. Nothing is compared or gated in points.
  const R0 = refModel(M0, cells, U, SP, Z),
    s0 = q(
      ends.map(z => z.leaf.S),
      0.5
    );
  out.dInPts = s0 === null ? null : {atS: r3(100 * s0), pts: Object.fromEntries(DS.map(Dv => [Dv, r0(R0.toPts(s0 + Dv / 200, 'leaf') - R0.toPts(s0 - Dv / 200, 'leaf'))]))};

  // ---- The gates, every width and order on the one scale.
  const gates = {n200: z => z.n >= SHOW, LB: z => z.n >= 1};
  DS.forEach(Dv => {
    gates['W' + Dv] = z => 100 * z.leaf.WS <= Dv;
    gates['R' + Dv] = z => 100 * z.rootWS <= Dv;
  });
  // the order each gate ranks by: the root Elo's reading (n200, a root width), A's lower bound, or S's central value
  const orderOf = g => (g === 'n200' ? z => z.rootS : g === 'LB' ? z => z.LBS : g[0] === 'R' ? z => z.rootS : z => z.leaf.S);
  out.gates = {};
  Object.keys(gates).forEach(g => {
    const ok = gates[g],
      ord = orderOf(g);
    // along each device's path
    const firsts = D.map(d => {
        const i = d.path.findIndex(ok);
        return i < 0 ? null : {at: d.path[i].at, days: (d.path[i].time - d.firstT) / DAY, lost: d.path.slice(i + 1).some(z => !ok(z))};
      }),
      got = firsts.filter(Boolean);
    // on the daily rosters with an outcome: admitted share and misordered admitted pairs against L
    let roster = 0,
      adm = 0,
      pairs = 0,
      mis = 0;
    board.forEach(b => {
      const m = b.filter(e => e.w);
      if (m.length < MIN_ROSTER) return;
      roster += m.length;
      const A = m.filter(e => ok(e.z));
      adm += A.length;
      for (let i = 0; i < A.length; i++)
        for (let j = i + 1; j < A.length; j++) {
          pairs++;
          mis += 1 - agree(ord(A[i].z), ord(A[j].z), A[i].w.L, A[j].w.L);
        }
    });
    // on the daily boards (every device with an answer before the cutoff): losses and flips between consecutive days
    let flips = 0,
      flipPairs = 0;
    const lostDev = new Set(),
      was = new Set();
    board.forEach((b, k) => {
      const A = b.filter(e => ok(e.z));
      b.forEach(e => {
        if (was.has(e.d.p) && !ok(e.z)) lostDev.add(e.d.p);
      });
      A.forEach(e => was.add(e.d.p));
      if (!k) return;
      const prev = new Map(board[k - 1].filter(e => ok(e.z)).map(e => [e.d.p, e.z]));
      const both = A.filter(e => prev.has(e.d.p));
      for (let i = 0; i < both.length; i++)
        for (let j = i + 1; j < both.length; j++) {
          flipPairs++;
          const a = Math.sign(ord(both[i].z) - ord(both[j].z)),
            c = Math.sign(ord(prev.get(both[i].d.p)) - ord(prev.get(both[j].d.p)));
          if (a && c && a !== c) flips++;
        }
    });
    out.gates[g] = {
      everPassed: got.length,
      of: D.length,
      firstAt: dist(got.map(x => x.at)),
      firstDays: dist(got.map(x => x.days), r3),
      lostOnPath: got.filter(x => x.lost).length,
      admittedShare: roster ? r3(adm / roster) : null,
      rosterEntries: roster,
      misorderedShare: pairs ? r3(mis / pairs) : null,
      admittedPairs: pairs,
      lostOnBoard: lostDev.size,
      flips,
      flipPairs
    };
    // the strong devices the caller names (perimeters.js: the top third by level on the whole subject): their first pass
    if (ctx.strong) {
      const mine = D.map((d, i) => (ctx.strong.has(d.p) ? firsts[i] || 'never' : null)).filter(x => x !== null),
        st = mine.filter(x => x !== 'never');
      out.gates[g].strong = {devices: mine.length, never: mine.length - st.length, firstAt: dist(st.map(x => x.at)), firstDays: dist(st.map(x => x.days), r3)};
    }
  });

  // ---- Hysteresis (perimeters.js): enter when WS <= D, leave when WS > r D, on each path and on the daily boards.
  if (ctx.ratios) {
    out.hysteresis = {};
    DS.forEach(Dv => {
      const o = (out.hysteresis[Dv] = {});
      ctx.ratios.forEach(r => {
        const enter = z => 100 * z.leaf.WS <= Dv,
          stay = z => 100 * z.leaf.WS <= r * Dv;
        // along each path, every 5 answers
        let fellDev = 0,
          exits = 0;
        D.forEach(d => {
          let inn = false,
            fell = false;
          d.path.forEach(z => {
            if (!inn && enter(z)) inn = true;
            else if (inn && !stay(z)) {
              inn = false;
              fell = true;
              exits++;
            }
          });
          if (fell) fellDev++;
        });
        // on the daily boards, each device's state carried from day to day
        const state = new Map(),
          lostDev = new Set();
        let roster = 0,
          adm = 0,
          pairs = 0,
          mis = 0;
        board.forEach(b => {
          b.forEach(e => {
            const was = state.get(e.d.p) || false,
              now = was ? stay(e.z) : enter(e.z);
            if (was && !now) lostDev.add(e.d.p);
            state.set(e.d.p, now);
          });
          const m = b.filter(e => e.w);
          if (m.length < MIN_ROSTER) return;
          roster += m.length;
          const A = m.filter(e => state.get(e.d.p));
          adm += A.length;
          for (let i = 0; i < A.length; i++)
            for (let j = i + 1; j < A.length; j++) {
              pairs++;
              mis += 1 - agree(A[i].z.leaf.S, A[j].z.leaf.S, A[i].w.L, A[j].w.L);
            }
        });
        o[r] = {fellDevices: fellDev, exits, lostOnBoard: lostDev.size, admittedShare: roster ? r3(adm / roster) : null, misorderedShare: pairs ? r3(mis / pairs) : null, admittedPairs: pairs};
      });
    });
  }

  // ---- Pierre's hypothesis (perimeters.js, the whole subject): progress, answers and activity against the level.
  if (ctx.hypothesis) {
    const pct = S.score ? (T => P => C.treeScore(P, T, S.score).pct)(C.treeBoardTree(doc)) : (L => P => C.pctOf(P, L))(C.gameOf(doc)),
      dayOf = t => Math.floor((t + MANILA) / DAY),
      rowsD = D.map(d => {
        const end = d.path[d.path.length - 1],
          at50 = d.path.find(z => z.at === 50);
        if (!end || end.n < 30) return null;
        return {
          p: d.p,
          level: end.rootS,
          pct: pct(d.run(d.rows.length)),
          n: d.rows.length,
          days: new Set(d.rows.map(r => dayOf(r[1]))).size,
          level50: at50 ? at50.rootS : null,
          after50: d.rows.length - 50
        };
      }).filter(Boolean);
    if (ctx.levels) rowsD.forEach(x => ctx.levels.set(x.p, x.level));
    const RB = rng(131),
      corr = (xs, f, g) => {
        const rho = spearman(xs.map(f), xs.map(g)),
          v = [];
        for (let b = 0; b < ctx.boot; b++) {
          const smp = Array.from({length: xs.length}, () => xs[Math.floor(RB() * xs.length)]),
            x = spearman(smp.map(f), smp.map(g));
          if (x !== null && isFinite(x)) v.push(x);
        }
        return {devices: xs.length, rho: r3(rho), ci95: v.length ? [r3(q(v, 0.025)), r3(q(v, 0.975))] : null};
      },
      late = rowsD.filter(x => x.level50 !== null && x.after50 > 0);
    out.hypothesis = {
      progress_level: corr(rowsD, x => x.pct, x => x.level),
      answers_level: corr(rowsD, x => x.n, x => x.level),
      activeDays_level: corr(rowsD, x => x.days, x => x.level),
      level50_answersAfter: corr(late, x => x.level50, x => x.after50),
      answers: dist(rowsD.map(x => x.n)),
      activeDays: dist(rowsD.map(x => x.days))
    };
  }
  // A caller's own reading on the replayed devices (lowcov.js): every device's rows, path, model and replay, the daily
  // boards, the units and the reference cells; it returns aggregates only.
  if (ctx.extra) out.extra = ctx.extra({s, D, board, U, cells, SP, Z, wOf, agree, MIN_ROSTER});
  return out;
}
// Spearman's rank correlation (ties share the mean rank); null under three values or with no spread.
function spearman(a, b) {
  if (a.length < 3) return null;
  const rk = v => {
    const idx = v.map((x, i) => i).sort((i, j) => v[i] - v[j]),
      out = new Array(v.length);
    for (let i = 0; i < idx.length; ) {
      let j = i;
      while (j + 1 < idx.length && v[idx[j + 1]] === v[idx[i]]) j++;
      for (let k = i; k <= j; k++) out[idx[k]] = (i + j) / 2 + 1;
      i = j + 1;
    }
    return out;
  };
  const ra = rk(a),
    rb = rk(b),
    ma = mean(ra),
    mb = mean(rb);
  let sab = 0,
    saa = 0,
    sbb = 0;
  ra.forEach((x, i) => {
    sab += (x - ma) * (rb[i] - mb);
    saa += (x - ma) ** 2;
    sbb += (rb[i] - mb) ** 2;
  });
  return saa && sbb ? sab / Math.sqrt(saa * sbb) : null;
}

if (require.main !== module) {
  module.exports = {subject, cellsOf, refModel, snap, arms, later, laterS, rng, normals, spearman, DS};
  return;
}
const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const [EXPORT, FOLDS] = argv;
if (!EXPORT || !FOLDS) throw new Error('usage: replay.js <export.json> <folds.json> [--json <report.json>] [--draws 400] [--boot 2000]');
const inside = f => {
  const rel = path.relative(REPO, path.resolve(f));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};
if (inside(EXPORT) || inside(FOLDS) || (opt('--json') && inside(opt('--json')))) throw new Error('the export, the folds and the report stay outside the repository (rule D2)');
require(path.join(REPO, 'tests', 'slot.js')).guard('tools/studies/ree414/replay.js'); // one heavy run at a time (rule W24)
const draws = Math.max(50, Number(opt('--draws')) || 400);
const ctx = {
  models: SRV.build(),
  mem: read(path.join(ST, 'photo-memory', 'state.json')),
  params: read(path.join(ST, 'rewrite-pr5', 'params.json')),
  draws,
  boot: Math.max(100, Number(opt('--boot')) || 2000),
  Z0: normals(draws, rng(10))
};
const X = read(EXPORT),
  F = read(FOLDS).subjects,
  report = {v: 1, draws, boot: ctx.boot, log: {tab: 'Answers', first_row: X.first, last_row: X.last}, subjects: {}};
['coral', 'fish', 'seaslug'].forEach(s => {
  const xs = X.rows.filter(x => x.s === s);
  if (!xs.length) return;
  const t0 = Date.now(),
    o = (report.subjects[s] = subject(s, xs, F[s], ctx));
  console.log(`== ${s}: ${o.answers} answers, ${o.devices} devices (${o.heldOut} held out); ${o.units} units; ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  console.log(JSON.stringify(o, null, 1));
});
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(report, null, 1));
