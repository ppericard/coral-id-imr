require('./slot.js').testGuard();
// Coverage's shared columns, Obs. Dauin, Own and Gap (REE-361; rule S1: every subject, one engine), their pure parts in
// autosort.js: the usable observations the app holds (covObs), the auto-sort's filters and cell room the corals' Gap is
// computed with (autoTake, cellRoom, which admin.js autoRun uses too), the tree subjects' Gap (treeAfter on treeRun), and
// treeCov's rows carrying the counts. Their admin.js side (the renderer, the sort, the parity of every subject's page, the
// corals' Gap run on autoPlan) is in tests/montcovtile.test.js, with the Coverage frame. Fixtures only, no network.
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

// ---- the corals' after-gap: autoTake, cellRoom ----

const best = (v = 'wide', more = {}) => ({k: 'best', v, q: 2, fm: 'B', ...more});
const take = (p, x = null, done = false, views = ['wide', 'medium', 'macro'], checks = false) =>
  AS.autoTake(p, x, done, views, v => v, checks);

test('autoTake: the auto-sort filters, a waiting Check taken only with checks', () => {
  assert.deepStrictEqual(take({f: 'p', j: best()}), {keep: 'add', view: 'wide', quality: 2, form: 'B', crop: null});
  assert.strictEqual(take({f: 'p', j: best(), from: 'Other'}), null, 'sent here from another genus');
  assert.strictEqual(take({f: 'p'}), null, 'not judged');
  assert.strictEqual(take({f: 'p', j: best(), mf: 'soft'}), null, 'stopped by the metrics');
  assert.strictEqual(take({f: 'p', j: best()}, null, true), null, 'decided by the admin');
  assert.strictEqual(take({f: 'p', j: best('macro')}, null, false, ['wide', 'medium']), null, 'a view its genus does not take');
  const check = {d: {check: true}},
    undone = {d: {check: true, undone: true}},
    applied = {d: {kind: 'a'}};
  assert.strictEqual(take({f: 'p', j: best()}, check), null, 'autoRun: a logged photo is not planned again');
  assert.strictEqual(take({f: 'p', j: best()}, check, false, undefined, true).keep, 'add', 'the Gap column: a waiting Check counts');
  assert.strictEqual(take({f: 'p', j: best()}, undone, false, undefined, true), null, 'an undone decision never comes back');
  assert.strictEqual(take({f: 'p', j: best()}, applied, false, undefined, true), null, 'an applied decision is already in');
  // the cell it goes to is the genus's (cellView: a 2-level genus's Close-up is its Colony)
  assert.strictEqual(AS.autoTake({f: 'p', j: best('medium')}, null, false, ['wide', 'macro'], () => 'wide').view, 'wide');
});

test('cellRoom: a colony once, several corals take no room, nothing past the cap', () => {
  const R = AS.cellRoom(
    (n, v) => (n === 'G' && v === 'wide' ? ['o1', 'o2'] : []),
    () => 3
  );
  assert.strictEqual(R.after('G', 'wide'), 2);
  assert.strictEqual(R.fits('G', 'wide', {f: 'x', o: 'o1'}), true, 'a photo of a colony already in');
  assert.strictEqual(R.after('G', 'wide'), 2, 'adds no colony');
  assert.strictEqual(R.fits('G', 'wide', {f: 'm', o: 'o9', multi: true}), true, 'several corals: never in the games');
  assert.strictEqual(R.after('G', 'wide'), 2, 'takes no room');
  assert.strictEqual(R.fits('G', 'wide', {f: 'y', o: 'o3'}), true);
  assert.strictEqual(R.fits('G', 'wide', {f: 'z', o: 'o4'}), false, 'the cell is full');
  assert.strictEqual(R.after('G', 'wide'), 3);
  assert.strictEqual(R.after('G', 'macro'), 0);
});

test('cellRoom: the pool rule it is given decides what takes room, a several-corals photo by default', () => {
  // admin.js viewRoom passes the game pool's own rule (poolOk on the adopted photo); the tests of it on the real gamePool are
  // in tests/montcovtile.test.js.
  const have = () => ['o1'],
    R = AS.cellRoom(
      have,
      () => 2,
      (n, v, p) => !p.out
    );
  assert.strictEqual(R.fits('G', 'wide', {f: 'a', o: 'o2', out: true}), true, 'left out by the rule: no room taken');
  assert.strictEqual(R.after('G', 'wide'), 1);
  assert.strictEqual(R.fits('G', 'wide', {f: 'b', o: 'o2', multi: true}), true, 'the rule, not a built-in several-corals test, decides');
  assert.strictEqual(R.after('G', 'wide'), 2);
  assert.strictEqual(R.fits('G', 'wide', {f: 'c', o: 'o3'}), false);
  const D = AS.cellRoom(have, () => 2);
  assert.strictEqual(D.fits('G', 'wide', {f: 'm', o: 'o9', multi: true}), true, 'default rule: several corals take no room');
  assert.strictEqual(D.after('G', 'wide'), 1);
});

// ---- the tree subjects' after-gap: treeAfter on treeRun ----

test('treeAfter: the observations in play plus treeRun adds, its target the cap, a waiting Check counted', () => {
  // s1: target 4, one observation in play (the admin's add z); the run fills it easiest first: d (a Check waiting, ease 5),
  // then a and b; c finds the species at its target.
  const sure = {k: 'best', e: 4, jt: 'p1g1sso'},
    cands = {
      s1: [
        {f: 'z', o: 'Z'},
        {f: 'a', o: 'A'},
        {f: 'b', o: 'B'},
        {f: 'c', o: 'C'},
        {f: 'd', o: 'D'}
      ],
      s2: [{f: 'e', o: 'E'}]
    },
    sug = {a: sure, b: sure, c: sure, d: {...sure, e: 5}, e: {k: 'best', e: 5, jt: 'p1g1ssx'}}, // e: not clear, set aside
    species = {s1: {tgt: 4}, s2: {tgt: 2}},
    F = {add: {z: 's1'}, auto: {'2026-11-29': {d: '?a'}}},
    play = {s1: [{f: 'z', o: 'Z'}], s2: []};
  assert.deepStrictEqual(AS.treeAfter(cands, sug, species, F, play, '2026-11-30'), {s1: 4, s2: 0});
  // the run's own adds without the Checks (autoRun's path): the Check is not one of them
  const run = AS.treeRun(cands, sug, species, F, '2026-11-30').F;
  assert.strictEqual((run.add || {}).d, undefined);
  // with checks, the run never draws a Check, and the draft it returns is never the admin's (treeAfter drops it)
  const all = AS.treeRun(cands, sug, species, F, '2026-11-30', true, null, true);
  assert.strictEqual(all.F.add.d, 's1');
  assert.strictEqual(all.F.add.c, undefined, 'past the target');
  assert.ok(!Object.values(all.F.auto['2026-11-30']).some(c => c[0] === '?'), 'no Check drawn');
  assert.deepStrictEqual(F, {add: {z: 's1'}, auto: {'2026-11-29': {d: '?a'}}}, 'the draft is left as it was');
});

test("treeAfter counts an add iff treePlay counts it on the run's draft: a tag he gave for other species keeps it out (REE-361)", () => {
  // The tree subjects' pool rule is treeInPlay, the one treePlay, the species' room and the phases use. A sure add whose
  // photo he tagged k (other species one could take for the subject) is never in play, so the Gap must not count it; one
  // tagged o (no risk of mistaking one) is, and his legacy m is refined by the pass's o, so it is too. A not-judged photo
  // adds nothing.
  const sure = {k: 'best', e: 4, jt: 'p1g1sso'},
    cands = {
      s1: [
        {f: 'plain', o: 'P'},
        {f: 'tagk', o: 'K'},
        {f: 'tago', o: 'O'},
        {f: 'tagm', o: 'M'},
        {f: 'nojt', o: 'N'}
      ]
    },
    sug = {plain: sure, tagk: sure, tago: sure, tagm: sure},
    species = {s1: {tgt: 10}},
    F = {tags: {tagk: 'p1g1ssk', tago: 'p1g1sso', tagm: 'p1g1ssm'}};
  const N = AS.treeRun(cands, sug, species, F, '2026-11-30', true, null, true).F,
    played = Object.values(AS.treePlay(cands, N, [], sug)).reduce((a, s) => a + s.size, 0);
  assert.ok(N.add.tagk && N.add.tagm, 'the run writes the add and keeps his tag');
  assert.strictEqual(AS.treeInPlay(N, 'tagk', 's1', sug), false);
  assert.strictEqual(AS.treeInPlay(N, 'tagm', 's1', sug), true, 'legacy m refined by the pass o');
  assert.strictEqual(AS.treeInPlay(N, 'tago', 's1', sug), true);
  assert.deepStrictEqual(AS.treeAfter(cands, sug, species, F, {s1: []}, '2026-11-30'), {s1: 3});
  assert.strictEqual(played, 3, 'the same three observations, plain, tago and tagm, through treePlay');
  // no tag of his: the pass's own jt decides (k is never sure, so a run add is always in play)
  assert.deepStrictEqual(AS.treeAfter(cands, sug, species, {}, {s1: []}, '2026-11-30'), {s1: 4});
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

test("a sure Colony candidate judged fm 'x' (growth form not visible) is projected as an add and takes its colony's room (REE-366)", () => {
  // The games count such a colony whatever its growth form (admin.js gamePool, Pierre 2026-12-01 13:20), so the Gap
  // projection must too: the auto-sort takes it, the cell counts its colony. The same photo through the real gamePool is in
  // tests/montcovtile.test.js.
  const cand = {f: 'c1', o: 'o3', j: best('wide', {fm: 'x'})},
    s = take(cand, null, false, undefined, true);
  assert.deepStrictEqual(s, {keep: 'add', view: 'wide', quality: 2, form: 'x', crop: null});
  const R = AS.cellRoom(
    () => ['o1', 'o2'],
    () => 8
  );
  assert.strictEqual(R.fits('G', 'wide', cand), true);
  assert.strictEqual(R.after('G', 'wide'), 3, 'two colonies and the one it adds');
});
