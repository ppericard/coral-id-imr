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

// ---- the projection and the game pool agree on a growth form not visible (Codex finding on #1660, REE-366) ----

test("the Gap projection and admin.js gamePool agree: a sure Colony candidate judged fm 'x' is projected and counted alike", () => {
  const fs = require('fs'),
    path = require('path'),
    vm = require('vm'),
    block = require('./block.js'),
    ADMIN = fs.readFileSync(path.join(__dirname, '..', 'admin.js'), 'utf8'),
    // a multi-form coral genus G, its Colony view holding two colonies in the games
    held = [
      {f: 'h1', o: 'o1'},
      {f: 'h2', o: 'o2'}
    ],
    cand = {f: 'c1', o: 'o3', j: best('wide', {fm: 'x'})},
    ctx = vm.createContext({
      DRAFT: {use: {}},
      GX: () => ({}),
      isGame: () => true,
      hidden: () => false,
      viewOf: () => 'wide',
      photos: () => ctx.PHOTOS,
      PHOTOS: held
    });
  vm.runInContext(block(ADMIN, '\nfunction gamePool(', '\n}\n', {through: true, file: 'admin.js'}) + '\nthis.gamePool = gamePool;', ctx);
  const colonies = () => new Set(ctx.gamePool('G', 'wide').map(p => p.o || p.f)).size;
  assert.strictEqual(colonies(), 2);
  // projected: the auto-sort takes the candidate as a sure add (the form 'x' stops nothing), and the cell counts its colony
  const s = AS.autoTake(cand, null, false, ['wide', 'medium', 'macro'], v => v, true);
  assert.deepStrictEqual(s, {keep: 'add', view: 'wide', quality: 2, form: 'x', crop: null});
  const R = AS.cellRoom(
    () => held.map(p => p.o),
    () => 8
  );
  assert.strictEqual(R.fits('G', 'wide', cand), true);
  const projected = R.after('G', 'wide');
  assert.strictEqual(projected, 3);
  // adopted: the real gamePool counts the same colony, its growth form being no reason to leave it out
  ctx.PHOTOS = [...held, {f: 'c1', o: 'o3'}];
  assert.strictEqual(colonies(), projected, 'projected and counted alike');
});
