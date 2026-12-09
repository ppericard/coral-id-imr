// REE-395 rewrite, PR 7: the computed guess's offline estimate (tools/studies/ree395/rewrite-pr7/README.md; the note
// docs/reviews/2026-12-09-engine-rewrite-pr7-guess.md). Pure functions, no file read here: the judge (replay.js) and the
// tests (tests/guess.test.js) call them. Nothing here is served, and nothing reaches the sheet (rule D1).
//
// The block it estimates is the model's gs (core/ability.js stateGuess): {q: {t: {b: q}}, q0: {look, form, far, all},
// u: {unit: [look-alikes, forms]}, f: {format: m}, r: {format: 1}}. A question asks for unit t and offers alternatives,
// names or photos (a Find the X's tiles), each standing for a unit; an alternative of unit b is kept (not ruled out) with
// the chance q(t, b); a player who does not recognise the unit picks at random among the key and the alternatives kept
// (S5 section 4.3, the Nedelsky rule; PR 1's reading 2, which this generalises with the pair's class). One pair table for
// every format (Pierre, 2026-12-09 13:09 Manila: «le moteur ne devrait pas partir du principe qu'on cherche à trouver des
// noms à partir de photos»): a tile of b tapped when t was asked is a pick of b, as a name b chosen is.
//
// The estimate, on answers whose recognition s is known (the state's chance before the answer without the guess, read
// back as s = (e - 1/k) / (1 - 1/k)): a wrong answer giving b is a pick of b, and the expected picks of b under the rule
// are its rate times its exposure, the sum over the questions that offered it of (1 - s) E[1 / (2 + N_-b)], N_-b the
// other wrong alternatives kept. Iterated to a fixed point: each class's rate is its picks over its exposure, each pair's
// rate its picks plus ALPHA times its class's rate over its exposure plus ALPHA (shrunk toward its class, ALPHA = 2
// expected picks, PR 1's declared weight), within [Q_MIN, 1].
//
// The format parts, each an estimated part the judge's acceptance switches on (none: pooled across the formats):
//   level      o.level: each format f's factor m_f on every pair's rate of its questions (the rate read is min(1, m_f q)),
//              its picks plus ALPHA over its expected picks at m = 1 plus ALPHA (shrunk toward 1, "the same as every
//              format", with the same declared weight);
//   direction  o.rev: {format: 1}, the formats whose pairs are read the other way round (b asked, t offered: a tile of b
//              taken for t is the naming question's photo of b named t).
'use strict';

const ALPHA = 2; // PR 1's prior weight, in expected picks (declared there before its run)
const Q_MIN = 0.01; // PR 1's floor on a pair's rate (a pair is never ruled out for certain)
const ITER_MAX = 200;
const TOL = 1e-7;
const CLASSES = ['look', 'form', 'far'];

// The distribution of N, the number of wrong alternatives kept, each kept with its own chance (a Poisson binomial).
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
// g = E[1 / (1 + N)] (the core's stateGuess on the same chances).
const guessOf = q => keptDist(q).reduce((t, p, n) => t + p / (1 + n), 0);
// E[1 / (2 + N_-i)] for each wrong alternative i: its share of the picks, given it is kept.
const restOf = q => q.map((_, i) => keptDist(q.filter((x, j) => j !== i)).reduce((t, p, n) => t + p / (2 + n), 0));
// The share of each wrong alternative among the wrong answers under the rule (summing to 1; uniform when none is kept).
function wrongShares(q) {
  const r = restOf(q),
    w = q.map((x, i) => x * r[i]),
    s = w.reduce((a, b) => a + b, 0);
  return s > 0 ? w.map(x => x / s) : q.map(() => 1 / q.length);
}

// The class of the directed pair (t, b) under descriptors u ({unit: [looks, forms]}): the core's guessQ, read the same way.
function classOf(u, t, b) {
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);
  if (!has(u, t) || !has(u, b)) return 'all';
  const L = (x, i) => (Array.isArray(x) && Array.isArray(x[i]) ? x[i] : []);
  if (L(u[t], 0).includes(b) || L(u[b], 0).includes(t)) return 'look';
  if (L(u[t], 1).some(f => L(u[b], 1).includes(f))) return 'form';
  return 'far';
}
// A pair's base rate under block gs, as the core reads it (core/ability.js guessQ): its own, else its class's, else all.
function baseQ(gs, t, b) {
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k),
    own = has(gs.q, t) && has(gs.q[t], b) ? gs.q[t][b] : null;
  if (typeof own === 'number') return own;
  const c = gs.q0[classOf(gs.u, t, b)];
  return typeof c === 'number' ? c : gs.q0.all;
}
// The rate an alternative of b is kept with on a question on t of format f (the core's stateGuess): the pair read the
// other way round for a format in gs.r, times its format's factor in gs.f, at most 1.
function pairQ(gs, t, b, f) {
  const rev = !!(gs.r && gs.r[f] === 1),
    [x, y] = rev ? [b, t] : [t, b],
    own = gs.qf && gs.qf[f] && gs.qf[f][x] ? gs.qf[f][x][y] : undefined,
    m = gs.f && typeof gs.f[f] === 'number' ? gs.f[f] : 1;
  return typeof own === 'number' ? own : Math.min(1, baseQ(gs, x, y) * m);
}

// The pair-and-format deviations (o.dev): each pair's rate on format f is its shared rate (through the format's factor)
// times a deviation lambda, lambda ~ Gamma(beta, beta) (mean 1, relative spread 1 / sqrt(beta)); the picks of a pair on a
// format given lambda are Poisson with mean lambda times their expected picks mu. beta is estimated by the marginal
// (negative binomial) likelihood over every pair-and-format cell, on a grid of log beta (the spread is the data's: at the
// grid's top, no deviation; at its foot, each cell on its own picks). cells: [{y: picks, mu: expected}]. Returns {beta,
// cv, logLik, cells}.
const lgam = x => {
  // Lanczos (g = 7, n = 9), for x > 0
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgam(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
};
const nbLogLik = (cells, beta) =>
  cells.reduce(
    (s, {y, mu}) =>
      s + lgam(y + beta) - lgam(beta) - lgam(y + 1) + beta * Math.log(beta / (beta + mu)) + (y > 0 ? y * Math.log(mu / (beta + mu)) : 0),
    0
  );
const BETA_GRID = Array.from({length: 131}, (_, i) => Math.exp(-4 + i * 0.1)); // e^-4 to e^9
function devSpread(cells) {
  const C = cells.filter(c => c.mu > 0);
  if (!C.length) return {beta: BETA_GRID[BETA_GRID.length - 1], cv: 0, logLik: 0, cells: 0, atTop: true};
  let best = null;
  BETA_GRID.forEach(b => {
    const l = nbLogLik(C, b);
    if (!best || l > best.logLik) best = {beta: b, logLik: l};
  });
  const atTop = best.beta === BETA_GRID[BETA_GRID.length - 1];
  return {beta: best.beta, cv: atTop ? 0 : 1 / Math.sqrt(best.beta), logLik: best.logLik, cells: C.length, atTop, atFoot: best.beta === BETA_GRID[0]};
}

// The estimate. rows: [{t, wr: [wrong alternatives' units offered], s: recognition in [0, 1], ok, a: the unit given, f:
// the format}]; u: the descriptors. o.mode: 'class' (each pair shrunk toward its class), 'pooled' (PR 1's: toward one
// pooled rate; the classes then all take it), 'classOnly' (each pair at its class's rate; no pair of its own). o.level:
// the format level (each format's factor); o.rev: {format: 1}, the formats read the other way round.
// Returns {gs, n: {rows, picks, byFormat}, iter}.
function fitGuess(rows, u, o = {}) {
  const mode = o.mode || 'class',
    alpha = typeof o.alpha === 'number' ? o.alpha : ALPHA,
    rev = o.rev || {},
    key = (t, b) => t + '\u0000' + b,
    R = rows.filter(r => r && r.wr && r.wr.length && typeof r.s === 'number' && isFinite(r.s)),
    pk = (r, b) => (rev[r.f] === 1 ? [b, r.t] : [r.t, b]);
  const pairs = new Map();
  R.forEach(r =>
    r.wr.forEach(b => {
      const [x, y] = pk(r, b),
        k = key(x, y);
      if (!pairs.has(k)) pairs.set(k, {t: x, b: y, c: mode === 'pooled' ? 'all' : classOf(u, x, y)});
    })
  );
  const fmts = [...new Set(R.map(r => r.f || ''))].sort();
  let q = new Map([...pairs.keys()].map(k => [k, 0.5])),
    m = Object.fromEntries(fmts.map(f => [f, 1])),
    q0 = {},
    it = 0;
  for (; it < ITER_MAX; it++) {
    const pick = new Map(),
      exp = new Map(),
      fp = {},
      fe = {};
    R.forEach(r => {
      const ks = r.wr.map(b => key(...pk(r, b))),
        mf = m[r.f || ''],
        qq = ks.map(k => Math.min(1, q.get(k) * mf)),
        rest = restOf(qq),
        s = Math.min(1, Math.max(0, r.s));
      r.wr.forEach((b, i) => {
        const k = ks[i],
          w = (1 - s) * rest[i];
        // the pair's exposure at its rate read through the format's factor (linear in the pair's rate while under 1)
        exp.set(k, (exp.get(k) || 0) + w * (qq[i] < 1 ? mf : qq[i] / Math.max(q.get(k), 1e-9)));
        fe[r.f || ''] = (fe[r.f || ''] || 0) + w * q.get(k);
        if (!r.ok && r.a === b) {
          pick.set(k, (pick.get(k) || 0) + 1);
          fp[r.f || ''] = (fp[r.f || ''] || 0) + 1;
        }
      });
    });
    const sum = {};
    pairs.forEach((P, k) => {
      [P.c, 'all'].forEach(c => {
        const x = (sum[c] = sum[c] || [0, 0]);
        x[0] += pick.get(k) || 0;
        x[1] += exp.get(k) || 0;
      });
    });
    q0 = {};
    Object.keys(sum).forEach(c => (q0[c] = sum[c][1] > 0 ? Math.min(1, Math.max(Q_MIN, sum[c][0] / sum[c][1])) : 0.5));
    let dmax = 0;
    const nq = new Map();
    pairs.forEach((P, k) => {
      const c0 = q0[P.c],
        v = mode === 'classOnly' ? c0 : Math.min(1, Math.max(Q_MIN, ((pick.get(k) || 0) + alpha * c0) / ((exp.get(k) || 0) + alpha)));
      dmax = Math.max(dmax, Math.abs(v - q.get(k)));
      nq.set(k, v);
    });
    q = nq;
    if (o.level)
      fmts.forEach(f => {
        const v = ((fp[f] || 0) + alpha) / ((fe[f] || 0) + alpha);
        dmax = Math.max(dmax, Math.abs(v - m[f]));
        m[f] = v;
      });
    if (dmax < TOL) break;
  }
  const r4 = x => Math.round(x * 1e4) / 1e4;
  const gs = {q: {}, q0: {}, u: {}};
  if (mode !== 'classOnly')
    pairs.forEach((P, k) => {
      gs.q[P.t] = gs.q[P.t] || {};
      gs.q[P.t][P.b] = r4(q.get(k));
    });
  gs.q0.all = r4(q0.all === undefined ? 0.5 : q0.all);
  CLASSES.forEach(c => (gs.q0[c] = r4(mode === 'pooled' ? gs.q0.all : q0[c] === undefined ? gs.q0.all : q0[c])));
  gs.u = mode === 'pooled' ? {} : u;
  if (o.level) gs.f = Object.fromEntries(fmts.filter(f => f).map(f => [f, r4(m[f])]));
  if (Object.keys(rev).length) gs.r = {...rev};
  // the pair-and-format deviations, on the converged shared rates (one pass): each cell's picks and expected picks
  let dev = null;
  if (o.dev) {
    const cell = new Map();
    R.forEach(r => {
      const ks = r.wr.map(b => key(...pk(r, b))),
        mf = m[r.f || ''],
        qq = ks.map(k => Math.min(1, q.get(k) * mf)),
        rest = restOf(qq),
        s = Math.min(1, Math.max(0, r.s));
      r.wr.forEach((b, i) => {
        const ck = (r.f || '') + '\u0001' + ks[i],
          c = cell.get(ck) || {f: r.f || '', k: ks[i], y: 0, mu: 0, offered: 0};
        c.mu += (1 - s) * rest[i] * qq[i];
        c.offered++;
        if (!r.ok && r.a === b) c.y++;
        cell.set(ck, c);
      });
    });
    const cells = [...cell.values()];
    dev = devSpread(cells);
    // a format's own spread, read the same way on its cells alone (where it can be told)
    dev.byFormat = Object.fromEntries(fmts.map(f => [f, devSpread(cells.filter(c => c.f === f))]));
    gs.qf = {};
    cells.forEach(c => {
      if (!c.f || !(c.mu > 0)) return;
      const P = pairs.get(c.k),
        base = Math.min(1, q.get(c.k) * m[c.f]),
        v = Math.min(1, Math.max(Q_MIN, (base * (c.y + dev.beta)) / (c.mu + dev.beta)));
      ((gs.qf[c.f] = gs.qf[c.f] || {})[P.t] = gs.qf[c.f][P.t] || {})[P.b] = r4(v);
    });
    dev.cellsOut = cells.map(c => ({f: c.f, t: pairs.get(c.k).t, b: pairs.get(c.k).b, y: c.y, mu: c.mu, offered: c.offered, shared: Math.min(1, q.get(c.k) * m[c.f])}));
  }
  const byFormat = {};
  R.forEach(r => {
    const x = (byFormat[r.f || ''] = byFormat[r.f || ''] || {rows: 0, picks: 0});
    x.rows++;
    if (!r.ok && r.wr.includes(r.a)) x.picks++;
  });
  return {gs, n: {rows: R.length, picks: R.filter(r => !r.ok && r.wr.includes(r.a)).length, byFormat}, iter: it + 1, dev};
}

// The units' descriptors of a subject in the rows' id form: {unit: [its look-alikes (gen look), its forms]} for every
// unit of units. looks(n): the unit's look-alike list; forms(n): its forms (none: []).
function descriptors(units, looks, forms) {
  const u = {};
  [...new Set(units)].sort().forEach(n => {
    const L = (looks(n) || []).filter(x => typeof x === 'string'),
      F = (forms(n) || []).filter(x => typeof x === 'string');
    u[n] = [L, F];
  });
  return u;
}

module.exports = {ALPHA, Q_MIN, CLASSES, keptDist, guessOf, restOf, wrongShares, classOf, baseQ, pairQ, devSpread, nbLogLik, fitGuess, descriptors};
