// REE-474: one answer's update against numerical integration (docs/reviews/2026-12-22-learning-rate-test.md section 8.2).
// The question's sum is a normal of mean m and variance V before the answer; the exact posterior is that prior times the
// chance g + (1 - g) R sig(eta) of a right answer (1 minus it, of a miss), integrated on a fine grid. Read beside it: the
// step core.js serves (stateStep) and the one it takes with its covariances (stateBits at V, stateStepCov).
//
//   node tools/studies/ree474/step.js
'use strict';
const path = require('path');
const C = require(path.join(__dirname, '..', '..', '..', 'core.js')),
  {needsCov} = require('./margin.js');
const GRID = {m: [-2, 0, 1, 2.5], V: [0.01, 0.1, 0.5, 1, 2], g: [0, 0.25, 0.5], R: [1, 0.8]};
const sig = x => 1 / (1 + Math.exp(-x));

// {right, wrong: the move of the mean, var: the variance taken off, averaged over the two answers by their chances}
function exact(m, V, g, R) {
  const N = 4000,
    sd = Math.sqrt(V),
    Z = [0, 0],
    A = [0, 0],
    B = [0, 0];
  for (let i = 0; i <= N; i++) {
    const t = -10 + (20 * i) / N,
      w = Math.exp((-t * t) / 2) * (i === 0 || i === N ? 0.5 : 1),
      p = g + (1 - g) * R * sig(m + sd * t);
    [p, 1 - p].forEach((q, j) => {
      Z[j] += w * q;
      A[j] += w * q * sd * t;
      B[j] += w * q * V * t * t;
    });
  }
  const mean = j => A[j] / Z[j],
    left = j => B[j] / Z[j] - mean(j) ** 2;
  return {right: mean(0), wrong: mean(1), var: V - (Z[0] * left(0) + Z[1] * left(1)) / (Z[0] + Z[1])};
}
function served(m, V, g, R) {
  const move = ok => {
    const x = [m, V];
    C.stateStep([[x, 1, 0, false]], ok, g, R, 1, [], y => y);
    return [x[0] - m, V - x[1]];
  };
  return {right: move(true)[0], wrong: move(false)[0], var: move(true)[1]};
}
function averaged(m, V, g, R) {
  needsCov('step.js');
  const [a, b] = [true, false].map(ok => C.stateBits(m, ok, g, R, 1, V));
  return {right: V * a.gr, wrong: V * b.gr, var: V * V * a.h};
}
// The largest error of each step over the grid, per variance V, in logits (var: as a share of V).
function errors() {
  return GRID.V.map(V => {
    const out = {V, served: {right: 0, wrong: 0, var: 0}, averaged: {right: 0, wrong: 0, var: 0}};
    for (const m of GRID.m)
      for (const g of GRID.g)
        for (const R of GRID.R) {
          const x = exact(m, V, g, R);
          for (const [k, f] of [
            ['served', served],
            ['averaged', averaged]
          ]) {
            const y = f(m, V, g, R);
            for (const q of ['right', 'wrong', 'var']) out[k][q] = Math.max(out[k][q], Math.abs(y[q] - x[q]) / (q === 'var' ? V : 1));
          }
        }
    return out;
  });
}

if (require.main !== module) module.exports = {GRID, exact, served, averaged, errors};
else {
  needsCov('step.js', true);
  const f = o => `right ${o.right.toFixed(4)}, miss ${o.wrong.toFixed(4)}, variance ${(100 * o.var).toFixed(2)}% of V`;
  errors().forEach(e => console.log(`V ${e.V}: served ${f(e.served)} | averaged ${f(e.averaged)}`));
  for (const [m, V, g] of [
    [1, 0.41, 0.25],
    [1, 2, 0.25],
    [2.5, 2, 0.25],
    [-2, 2, 0.25]
  ]) {
    const s = o => `${o.right.toFixed(3)} / ${o.wrong.toFixed(3)} / ${o.var.toFixed(3)}`;
    console.log(`m ${m}, V ${V}, g ${g}: exact ${s(exact(m, V, g, 1))}; served ${s(served(m, V, g, 1))}; averaged ${s(averaged(m, V, g, 1))}`);
  }
}
