'use strict';
require('./slot.js').testGuard();
// The photo memory factor in the draw, capped at 1 (model.js photoSet; docs/LEARNING.md "Photo memory",
// docs/decisions/2026-12-05-missed-photo-weight-cap.md): a colony already shown weighs e^min(0, offset) of its memory
// bucket, so it never weighs more than with no memory. The corals' fitted offset of "shown, never right" is positive
// (harder than new), and the factor e^offset used to push a missed photo above an unseen one; a negative offset (the
// fish's and sea slugs' prior, the corals' other buckets) weighs as before. The draw through tests/rareease.js, seeded.
const test = require('node:test'),
  assert = require('node:assert');
const C = require('../core.js');
const {engine} = require('./rareease.js');

// 10 colonies never seen and 10 shown and never answered right (bucket 1), all at the same difficulty, one view each.
const L = Array.from({length: 20}, (_, i) => ({f: `p${i}`, o: `o${i}`})),
  missed = Object.fromEntries(L.slice(10).map(p => [p.f, [1, 0]])),
  // The player missed their last 5 answers on the unit: no never-seen bonus (× 1 + 1.5 × 0), the case where a missed
  // colony outweighed a new one.
  last = ['0', '0', '0', '0', '0'];
const N = 2000;
// The share of the draws that showed a missed colony.
const missedShare = E => {
  let m = 0;
  for (let i = 0; i < N; i++) if (E.photoSet('u', null, 0, 4, 'k4').shown.some(p => p.f in missed)) m++;
  return m / N;
};
// The share a missed colony takes when it weighs f against 1 for a new one, 10 of each.
const expected = f => f / (1 + f);

test('a missed coral photo never weighs more than an unseen one when its fitted offset is positive', () => {
  // A snapshot of the live sheet's coral offsets (?stats=1 mem): shown never right is harder than new (+0.43).
  const CORAL = [0, 0.43, -0.68, -1.42];
  const got = missedShare(engine('coral', L, {ps: missed, last, PMEM: CORAL}));
  // Capped: × 1, half the draws (SE about 0.011 at 2,000 draws); uncapped it was × e^0.43 = 1.54, a 0.61 share.
  assert.ok(Math.abs(got - expected(1)) < 0.04, `missed share ${got.toFixed(3)}, want about ${expected(1).toFixed(3)}`);
  assert.ok(got < expected(Math.exp(0.43)) - 0.06, `missed share ${got.toFixed(3)}: the positive offset still pushes it`);
});

test('a negative offset weighs as before: the corals fitted below new, the fish and sea slugs on the prior', () => {
  const below = [0, -0.45, -1.1, -1.7];
  const coral = missedShare(engine('coral', L, {ps: missed, last, PMEM: below}));
  assert.ok(Math.abs(coral - expected(Math.exp(-0.45))) < 0.04, `coral missed share ${coral.toFixed(3)}`);
  // The fish and the sea slugs read the prior whatever the sheet serves (model.js pmem): e^-0.5, held back.
  for (const sid of ['fish', 'seaslug']) {
    const got = missedShare(engine(sid, L, {ps: missed, last, PMEM: [0, 0.43, -0.68, -1.42]}));
    assert.ok(Math.abs(got - expected(Math.exp(C.MEM.PRIOR[1]))) < 0.04, `${sid} missed share ${got.toFixed(3)}`);
  }
});
