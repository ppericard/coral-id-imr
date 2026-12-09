// REE-395 rewrite, PR 7: the computed guess's offline estimate (tools/studies/ree395/rewrite-pr7/README.md; the note
// docs/reviews/2026-12-09-engine-rewrite-pr7-guess.md). Pure functions, no file read here: the judge (replay.js) and the
// tests (tests/guess.test.js) call them. Nothing here is served, and nothing reaches the sheet (rule D1).
//
// The block it estimates is the model's gs (core/ability.js stateGuess): {q: {t: {b: q}}, q0: {look, form, far, all},
// u: {unit: [look-alikes, forms]}}. A wrong name b offered on a question about t is kept (not ruled out) with the chance
// q(t, b); a player who does not recognise the photo picks at random among the key and the names kept (S5 section 4.3,
// the Nedelsky rule; PR 1's reading 2, branch claude/ree-395-rw1-readings, which this generalises with the pair's class).
//
// The estimate, on answers whose recognition s is known (the state's chance before the answer without the guess, read
// back as s = (e - 1/k) / (1 - 1/k)): a wrong answer naming b is a pick of b, and the expected picks of b under the rule
// are q(t, b) times its exposure, the sum over the questions that offered it of (1 - s) E[1 / (2 + N_-b)], N_-b the other
// wrong names kept. Iterated to a fixed point: each class's rate is its picks over its exposure, each pair's rate its
// picks plus ALPHA times its class's rate over its exposure plus ALPHA (shrunk toward its class, ALPHA = 2 expected picks,
// PR 1's declared weight), within [Q_MIN, 1].
'use strict';

const ALPHA = 2; // PR 1's prior weight, in expected picks (declared there before its run)
const Q_MIN = 0.01; // PR 1's floor on a pair's rate (a pair is never ruled out for certain)
const ITER_MAX = 200;
const TOL = 1e-7;
const CLASSES = ['look', 'form', 'far'];

// The distribution of N, the number of wrong names kept, each kept with its own chance (a Poisson binomial).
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
// E[1 / (2 + N_-i)] for each wrong name i: its share of the picks, given it is kept.
const restOf = q => q.map((_, i) => keptDist(q.filter((x, j) => j !== i)).reduce((t, p, n) => t + p / (2 + n), 0));
// The share of each wrong name among the wrong answers under the rule (summing to 1; uniform when no name is kept).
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

// A pair's rate under block gs, as the core reads it (core/ability.js guessQ): its own, else its class's, else all.
function pairQ(gs, t, b) {
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k),
    own = has(gs.q, t) && has(gs.q[t], b) ? gs.q[t][b] : null;
  if (typeof own === 'number') return own;
  const c = gs.q0[classOf(gs.u, t, b)];
  return typeof c === 'number' ? c : gs.q0.all;
}

// The estimate. rows: [{t, wr: [wrong names offered], s: recognition in [0, 1], ok, a: the name given}]; u: the
// descriptors. o.mode: 'class' (the declared rule: each pair shrunk toward its class), 'pooled' (PR 1's: toward one
// pooled rate; the classes then all take it), 'classOnly' (each pair at its class's rate; no pair of its own).
// Returns {gs, n: {rows, picks}, iter}.
function fitGuess(rows, u, o = {}) {
  const mode = o.mode || 'class',
    alpha = typeof o.alpha === 'number' ? o.alpha : ALPHA,
    key = (t, b) => t + '\u0000' + b,
    R = rows.filter(r => r && r.wr && r.wr.length && typeof r.s === 'number' && isFinite(r.s));
  const cls = {},
    pairs = new Map();
  R.forEach(r =>
    r.wr.forEach(b => {
      const k = key(r.t, b);
      if (!pairs.has(k)) pairs.set(k, {t: r.t, b, c: mode === 'pooled' ? 'all' : classOf(u, r.t, b)});
    })
  );
  let q = new Map([...pairs.keys()].map(k => [k, 0.5])),
    q0 = {},
    it = 0;
  for (; it < ITER_MAX; it++) {
    const pick = new Map(),
      exp = new Map();
    R.forEach(r => {
      const qq = r.wr.map(b => q.get(key(r.t, b))),
        rest = restOf(qq),
        s = Math.min(1, Math.max(0, r.s));
      r.wr.forEach((b, i) => {
        const k = key(r.t, b);
        exp.set(k, (exp.get(k) || 0) + (1 - s) * rest[i]);
        if (!r.ok && r.a === b) pick.set(k, (pick.get(k) || 0) + 1);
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
  if (mode === 'pooled') gs.u = {};
  else gs.u = u;
  return {gs, n: {rows: R.length, picks: R.filter(r => !r.ok && r.wr.includes(r.a)).length}, iter: it + 1};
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

module.exports = {ALPHA, Q_MIN, CLASSES, keptDist, guessOf, restOf, wrongShares, classOf, pairQ, fitGuess, descriptors};
