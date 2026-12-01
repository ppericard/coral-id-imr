require('./slot.js').testGuard();
// Coverage's shared columns, Obs. Dauin and Own (REE-361; rule S1: every subject, one engine), their pure parts in
// autosort.js: the usable observations the app holds (covObs), and treeCov's rows carrying the counts. Their admin.js side
// (the renderer, the sort, the parity of every subject's page) is in tests/montcovtile.test.js, with the Coverage frame.
// Fixtures only, no network.
const test = require('node:test'),
  assert = require('node:assert');
const AS = require('../autosort.js');

// ---- the usable observations: covObs ----

test('covObs: one observation once, near Dauin by loc, his by own, his photos in play apart', () => {
  const held = [
      {f: 'a1', o: 'A', loc: 'dauin', own: true},
      {f: 'a2', o: 'A', loc: 'dauin', own: true}, // a second photo of observation A
      {f: 'b', o: 'B', loc: 'ph'},
      {f: 'reefid-1'} // a lecture photo: no observation, no place
    ],
    wait = [
      {f: 'c', o: 'C', loc: 'dauin'},
      {f: 'a3', o: 'A', loc: 'dauin', own: true} // a candidate of an observation already held
    ];
  assert.deepStrictEqual(AS.covObs(held, wait), {dauin: 2, own: 1, ownIn: 2});
  // a coral genus: every photo of its page held, its game pool apart for his photos in play
  assert.deepStrictEqual(AS.covObs(held, wait, [held[0]]), {dauin: 2, own: 1, ownIn: 1});
  assert.deepStrictEqual(AS.covObs(null, null), {dauin: 0, own: 0, ownIn: 0});
});

test("treeCov: every row carries the usable observations, a genus or family adding up its species'", () => {
  const U = [{id: 'f:F', name: 'F', species: ['s1', 's2'], genera: [{id: 'g:G', name: 'G', species: ['s1', 's2']}], phase: []}],
    play = {s1: [{f: 'a', o: 'A', loc: 'dauin', own: true}], s2: [{f: 'b', o: 'B', loc: 'ph'}]},
    cand = {s1: [{f: 'c', o: 'C', loc: 'dauin'}], s2: [{f: 'd', o: 'D', loc: 'dauin', own: true}]},
    species = {s1: {name: 'S one'}, s2: {name: 'S two'}},
    C = AS.treeCov(U, play, species, cand, {seen: {d: 1}});
  const pick = r => ({dauin: r.dauin, own: r.own, ownIn: r.ownIn});
  assert.deepStrictEqual(C.sp.map(pick), [
    {dauin: 2, own: 1, ownIn: 1},
    {dauin: 0, own: 0, ownIn: 0} // its candidate is rejected: not usable
  ]);
  assert.deepStrictEqual(pick(C.gen[0]), {dauin: 2, own: 1, ownIn: 1});
  assert.deepStrictEqual(pick(C.fam[0]), {dauin: 2, own: 1, ownIn: 1});
});
