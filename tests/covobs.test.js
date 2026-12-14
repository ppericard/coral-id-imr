require('./slot.js').testGuard();
// Coverage's shared columns, Obs. Dauin, Own and Gap (REE-361; rule S1: every subject, one engine), their pure parts in
// autosort.js: the usable observations the app holds (covObs), the auto-sort's filters and cell room the corals' Gap is
// computed with (autoTake, cellRoom, which admin.js autoRun uses too), the tree subjects' Gap (treeAfter on treeRun), and
// treeCov's rows carrying the counts. Their admin.js side (the renderer, the sort, the parity of every subject's page, the
// corals' Gap run on autoPlan) is in tests/montcovtile.test.js, with the Coverage frame. Fixtures only, no network.
const test = require('node:test'),
  assert = require('node:assert');
const AS = require('../autosort.js'),
  {treeFix} = require('./covfix.js');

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
const take = (p, x = null, done = false, views = ['wide', 'medium', 'macro']) => AS.autoTake(p, x, done, views, v => v);

test('autoTake: the auto-sort filters, a Check not applied taken again (autoRun applies it, the Gap counts it)', () => {
  assert.deepStrictEqual(take({f: 'p', j: best()}), {keep: 'add', view: 'wide', quality: 2, form: 'B', crop: null});
  assert.strictEqual(take({f: 'p', j: best(), from: 'Other'}), null, 'sent here from another genus');
  assert.strictEqual(take({f: 'p'}), null, 'not judged');
  assert.strictEqual(take({f: 'p', j: best(), mf: 'soft'}), null, 'stopped by the metrics');
  assert.strictEqual(take({f: 'p', j: best()}, null, true), null, 'decided by the admin');
  assert.strictEqual(take({f: 'p', j: best('macro')}, null, false, ['wide', 'medium']), null, 'a view its genus does not take');
  const held = {d: AS.autoParse('?aw2B')},
    chkIn = {d: AS.autoParse('!aw2B')},
    undone = {d: AS.autoParse('-aw2B')},
    applied = {d: AS.autoParse('aw2B')};
  assert.strictEqual(take({f: 'p', j: best()}, held).keep, 'add', 'a Check not applied (?) waiting: taken (applied once it finds room)');
  assert.strictEqual(take({f: 'p', j: best()}, chkIn), null, 'an applied Check is already in');
  assert.strictEqual(take({f: 'p', j: best()}, undone), null, 'an undone decision never comes back');
  assert.strictEqual(take({f: 'p', j: best()}, applied), null, 'an applied decision is already in');
  // the cell it goes to is the genus's (cellView: a 2-level genus's Close-up is its Colony)
  assert.strictEqual(AS.autoTake({f: 'p', j: best('medium')}, null, false, ['wide', 'macro'], () => 'wide').view, 'wide');
});

test('autoTake: a Poor photo the run set aside comes back as a sure add (poorBack); nothing he touched, no other reject', () => {
  const poor = best('wide', {q: 1}),
    lg = code => ({day: '2026-12-01', code, d: AS.autoParse(code)});
  assert.deepStrictEqual(take({f: 'p', j: poor}, lg('r'), 'reject'), {
    keep: 'add',
    view: 'wide',
    quality: 1,
    form: 'B',
    crop: null,
    back: true
  });
  for (const code of ['?r', '-r', 'r@t5a1kq']) assert.strictEqual(take({f: 'p', j: poor}, lg(code), 'reject'), null, `${code}: his`);
  assert.strictEqual(take({f: 'p', j: poor}, null, 'reject'), null, 'his own reject (not logged)');
  assert.strictEqual(take({f: 'p', j: {k: 'dup', q: 1}}, lg('r'), 'reject'), null, 'a near-duplicate stays set aside');
  assert.strictEqual(take({f: 'p', j: {...poor, m: 1}}, lg('r'), 'reject'), null, 'several corals stay set aside');
  assert.strictEqual(take({f: 'p', j: best()}, lg('r'), 'reject'), null, 'a Fair photo the run rejected: not this route');
  assert.strictEqual(take({f: 'p', j: {...poor, u: ['quality']}}, lg('r'), 'reject'), null, 'a doubt: his');
  assert.strictEqual(take({f: 'p', j: poor}, lg('r'), true), null, 'added since');
  assert.strictEqual(take({f: 'p', j: poor}, lg('r')), null, 'no longer rejected: a candidate of his');
  assert.strictEqual(take({f: 'p', j: poor, mf: 'soft'}, lg('r'), 'reject'), null, 'stopped by the metrics');
  assert.strictEqual(take({f: 'p', j: poor, from: 'Other'}, lg('r'), 'reject'), null, 'sent here from another genus');
  assert.strictEqual(
    take({f: 'p', j: best('macro', {q: 1})}, lg('r'), 'reject', ['wide', 'medium']),
    null,
    'a view its genus does not take'
  );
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

test('cellRoom: the room is looked for and taken in the cell the games hold the photo in (a move the admin made on it)', () => {
  // admin.js viewRoom's where is viewOf on the adopted photo: a candidate with a move to Corallites counts there, whichever
  // view the auto-sort adds it to.
  const R = AS.cellRoom(
    (n, v) => (v === 'macro' ? ['o1'] : []),
    () => 2,
    undefined,
    (n, v, p) => (p.mv ? 'macro' : v)
  );
  assert.strictEqual(R.fits('G', 'wide', {f: 'a', o: 'o2', mv: true}), true);
  assert.strictEqual(R.after('G', 'macro'), 2, 'counted where the games hold it');
  assert.strictEqual(R.after('G', 'wide'), 0);
  assert.strictEqual(R.fits('G', 'wide', {f: 'b', o: 'o3', mv: true}), false, 'that cell is full');
  assert.strictEqual(R.fits('G', 'wide', {f: 'c', o: 'o4'}), true, 'a photo not moved: its own cell');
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
    F = {add: {z: 's1'}, auto: {'2026-11-29': {d: '?a'}}};
  assert.deepStrictEqual(AS.treeAfter(cands, sug, species, F, [], null, '2026-11-30'), {s1: 4}, 's2: nothing in play, nothing added');
  // the run's own adds without the Checks (autoRun's path): the Check is not one of them
  const run = AS.treeRun(cands, sug, species, F, '2026-11-30').F;
  assert.strictEqual((run.add || {}).d, undefined);
  // with checks, the run never draws a Check, and the draft it returns is never the admin's (treeAfter drops it)
  const all = AS.treeRun(cands, sug, species, F, '2026-11-30', null, true);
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
  const N = AS.treeRun(cands, sug, species, F, '2026-11-30', null, true).F,
    played = Object.values(AS.treePlay(cands, N, [], sug)).reduce((a, s) => a + s.size, 0);
  assert.ok(N.add.tagk && N.add.tagm, 'the run writes the add and keeps his tag');
  assert.strictEqual(AS.treeInPlay(N, 'tagk', 's1', sug), false);
  assert.strictEqual(AS.treeInPlay(N, 'tagm', 's1', sug), true, 'legacy m refined by the pass o');
  assert.strictEqual(AS.treeInPlay(N, 'tago', 's1', sug), true);
  assert.deepStrictEqual(AS.treeAfter(cands, sug, species, F, [], null, '2026-11-30'), {s1: 3});
  assert.strictEqual(played, 3, 'the same three observations, plain, tago and tagm, through treePlay');
  // no tag of his: the pass's own jt decides (k is never sure, so a run add is always in play)
  assert.deepStrictEqual(AS.treeAfter(cands, sug, species, {}, [], null, '2026-11-30'), {s1: 4});
});

test('treeAfter applies the play rules to the photos already held, against the run’s draft: a newer rejection removes an auto-added one (REE-370)', () => {
  // Codex on #1660 (thread 4752755868): the run's own add a (log code at, its tags copied) is judged a near-duplicate since
  // (a sure rejection, its pass dated after the add), so the run takes it out and the game's pool no longer holds it. The
  // projection must show the draft below target, not the observations the species holds now.
  const cands = {
      s1: [
        {f: 'a', o: 'A'},
        {f: 'b', o: 'B'}
      ]
    },
    sure = {k: 'best', e: 4, jt: 'p1g1sso'},
    F = {add: {a: 's1', b: 's1'}, tags: {a: 'p1g1sso', b: 'p1g1sso'}, auto: {'2026-11-28': {a: 'at'}}},
    species = {s1: {tgt: 3}},
    at = f => (f === 'a' ? '2026-11-29' : null),
    now = () => AS.treePlay(cands, F, [], {a: sure, b: sure}).s1.size;
  assert.strictEqual(now(), 2, 'in play now: a and b');
  const dup = {a: {k: 'dup'}, b: sure};
  const run = AS.treeRun(cands, dup, species, F, '2026-11-30', at, true);
  assert.strictEqual(run.R.out, 1, 'the run takes a out');
  assert.deepStrictEqual(AS.treeAfter(cands, dup, species, F, [], null, '2026-11-30', at), {s1: 1}, 'only b is left: below the 2 held now');
  // the photo the game plays by itself under the same photo id (a record of a: fi...) leaves with it, as the pool drops it
  const plays = [
    {f: 'fi77', sp: 's1', o: 'A', auto: true},
    {f: 'fi78', sp: 's1', o: 'C', auto: true}
  ];
  const c2 = {
      s1: [
        {f: 'fish-s1-cand-77', o: 'A'},
        {f: 'b', o: 'B'}
      ]
    },
    F2 = {
      add: {'fish-s1-cand-77': 's1', b: 's1'},
      tags: {'fish-s1-cand-77': 'p1g1sso', b: 'p1g1sso'},
      auto: {'2026-11-28': {'fish-s1-cand-77': 'at'}}
    },
    at2 = f => (f === 'fish-s1-cand-77' ? '2026-11-29' : null);
  assert.deepStrictEqual(
    AS.treeAfter(c2, {'fish-s1-cand-77': {k: 'dup'}, b: sure}, species, F2, plays, null, '2026-11-30', at2),
    {s1: 2},
    'b and the record of C; the record of A is gone with its photo id'
  );
  assert.deepStrictEqual(F.add, {a: 's1', b: 's1'}, 'the admin’s draft is left as it was');
  // no judgement newer than the add: nothing leaves
  assert.deepStrictEqual(
    AS.treeAfter(cands, dup, species, F, [], null, '2026-11-30', f => '2026-11-27'),
    {s1: 2}
  );
});

test('treePlay keeps its rule: an add in play is treeInPlay, the game records beside it, one observation once', () => {
  // The pin of treePlay's behaviour (the Gap's projection counts through it, tests/montcovtile.test.js runs it on random
  // drafts against the admin's own fuData): the rule as written before treeInPlay was extracted.
  const old = (cands, F, game, sug) => {
    F = F || {};
    const obsOf = {},
      out = {};
    Object.values(cands || {}).forEach(L => (L || []).forEach(p => p && p.f && (obsOf[p.f] = p.o || p.f)));
    Object.entries(F.add || {}).forEach(([f, sid]) => {
      const C = require('../core.js');
      if (C.treePhotoOn(F, f, sid) && !C.treeOther((F.tags || {})[f], ((sug || {})[f] || {}).jt))
        (out[sid] = out[sid] || new Set()).add(obsOf[f] || f);
    });
    (game || []).forEach(p => p && p.sp && (out[p.sp] = out[p.sp] || new Set()).add(p.o || p.f));
    return out;
  };
  const shape = P => Object.fromEntries(Object.entries(P).map(([k, s]) => [k, [...s].sort()]));
  for (let seed = 1; seed <= 400; seed++) {
    const X = treeFix(seed),
      game = AS.treeGameIn(X.plays, {...X.cur, fish: X.F});
    assert.deepStrictEqual(shape(AS.treePlay(X.cands, X.F, game, X.sug)), shape(old(X.cands, X.F, game, X.sug)), `seed ${seed}`);
  }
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
