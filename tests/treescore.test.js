require('./slot.js').testGuard();
// The global score of the tree subjects (its formula, the commonness weights and the square-root display; docs/FISH_PATH.md
// "My progress (fish)"): core.js rankWeights, treeScore and treeScoreTree, and the subjects' constants (SUBJECTS score,
// core.js TREE_SCORE). The fish's tree, families on the trunk; the sea slugs', their genera on the trunk.
const test = require('node:test');
const assert = require('node:assert');
const C = require('../core.js');
const F = require('../fish.json');

const K = C.SUBJECTS.find(s => s.id === 'fish').score;
const near = (x, y, d = 1e-9) => assert.ok(Math.abs(x - y) <= d, `${x} ≠ ${y}`);

test('rankWeights: 1/√ of the rank by count, ties share their mean rank, zeros count the least, order free', () => {
  const w = C.rankWeights([10, 5, 5, 0, 0, 0]);
  near(w[0], 1);
  near(w[1], 1 / Math.sqrt(2.5));
  near(w[2], w[1]);
  near(w[3], 1 / Math.sqrt(5));
  assert.ok(w[5] === w[3] && w[3] > 0, 'every zero the same weight, never nothing');
  const v = C.rankWeights([0, 5, 'x', 10, 0, 5, null]);
  near(v[3], 1);
  near(v[1], v[5]);
  assert.ok(v[2] === v[0] && v[6] === v[0], 'anything but a positive number counts 0');
  assert.deepStrictEqual(C.rankWeights([]), []);
});

// A small tree with every kind of unit: two families of two circles, three species (one with two common names).
const T = {
  f: [
    ['f:A', 2, 1],
    ['f:B', 0.5, 3]
  ],
  s: [
    [1, 'g:X', 's:1', ['n:1a', 'n:1b'], 1],
    [1, 'g:X', 's:2', ['n:2'], 1],
    [0.5, 'g:Y', 's:3', ['n:3'], 3]
  ]
};
const units = {
  f: ['f:A', 'f:B'],
  g: ['g:X', 'g:Y'],
  sci: ['s:1', 's:2', 's:3'],
  com: ['n:1a', 'n:1b', 'n:2', 'n:3']
};
const know = (...kinds) => Object.fromEntries(kinds.flatMap(k => units[k]).map(u => [u, {mx: 1}]));

test('treeScore: the anchors of Q242 (√ of 25 / 55 / 80 / 85 / 90 / 100%)', () => {
  const pct = P => C.treeScore(P, T, K).pct;
  assert.strictEqual(pct({}), 0);
  assert.strictEqual(pct(know('f')), 50, 'families only');
  assert.strictEqual(pct(know('f', 'g')), 74, 'families and every genus: √0.55');
  assert.strictEqual(pct(know('f', 'com')), 89, 'every common name: √0.80');
  assert.strictEqual(pct(know('f', 'sci')), 92, 'every scientific name: √0.85');
  assert.strictEqual(pct(know('f', 'g', 'com')), 95, 'every common name and every genus: √0.90');
  // Both names of every species: 100 before the cap, shown 99 until the ultimate exam is passed (tests/ultimate.test.js).
  assert.strictEqual(C.treeScore(know('f', 'g', 'sci', 'com'), T, K).pre, 100, 'both names of every species');
  assert.strictEqual(pct(know('f', 'g', 'sci', 'com')), 99, 'both names of every species, the ultimate exam not passed');
  near(C.treeScore(know('f', 'com'), T, K).raw, 0.8);
  near(C.treeScore(know('f', 'sci'), T, K).raw, 0.85);
});

test('treeScore: components from the same computation, weighted, per circle', () => {
  // Family A only (weight 2 of 2.5), and the genus X (its two species weigh 2 of 2.5).
  const R = C.treeScore({'f:A': {mx: 1}, 'g:X': {mx: 1}}, T, K);
  near(R.entries, 2 / 2.5);
  near(R.genera, 2 / 2.5);
  near(R.common, 0);
  near(R.scientific, 0, 0);
  near(R.S, (2 * 0.5) / 2.5, 1e-12);
  near(R.credit, 0.8 * R.S);
  near(R.raw, 0.25 * R.entries + 0.75 * R.credit);
  assert.strictEqual(R.pct, Math.round(100 * Math.sqrt(R.raw)));
  near(R.by[1].entries, 1);
  near(R.by[3].entries, 0);
  near(R.by[1].genera, 1);
  // A common name half known: C is the mean of the species' names, so all of them are needed.
  const H = C.treeScore({'n:1a': {mx: 1}}, T, K);
  near(H.common, (1 * 0.5) / 2.5);
  // The genus credit is half the genus's bar, never above the species' own scientific bar.
  near(C.treeScore({'g:X': {mx: 1}, 's:1': {mx: 1}}, T, K).S, (1 + 0.5) / 2.5);
});

test('treeScore: a species with no common name at all (Q247) has no common branch; its scientific name alone takes it to 1', () => {
  const U = {
      f: [['f:A', 2, 1]],
      s: [
        [1, 'g:X', 's:1', ['n:1'], 1],
        [1, 'g:X', 's:2', null, 1]
      ]
    },
    R = C.treeScore({'f:A': {mx: 1}, 's:1': {mx: 1}, 's:2': {mx: 1}, 'n:1': {mx: 1}}, U, K);
  assert.strictEqual(R.pre, 100, 'everything known: 100% before the ultimate exam’s cap');
  near(R.common, 1, 1e-12); // over the one species that has a common name
  const Q = C.treeScore({'n:1': {mx: 1}}, U, K);
  near(Q.common, 1, 1e-12);
  near(Q.credit, 11 / 15 / 2, 1e-12);
  near(C.treeScore({'s:2': {mx: 1}}, U, K).credit, 1 / 2, 1e-12, 'its credit is S');
  assert.strictEqual(C.treeScore({'s:2': {mx: 1}}, U, K).units['s:2'], 1, 'each unit with its own bar');
});

test('treeScore: genera only, never a species, stays under its level (Pierre, 2026-11-08, Q257)', () => {
  // Scientific names ≤ 50% (half the genus's bar), the global ≤ the "families and every genus" anchor (√0.55 = 74%), whatever
  // the families' and genera's bars, on the small tree and on any random draw of bars.
  const top = Math.round(100 * Math.sqrt(0.55));
  const all = C.treeScore(know('f', 'g'), T, K);
  assert.ok(all.S <= 0.5 && all.scientific === 0 && all.common === 0, 'every family and genus mastered: S at most half');
  assert.strictEqual(all.pct, top);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 200; i++) {
    const P = Object.fromEntries(
      [...units.f, ...units.g].map(u => [u, rnd() < 0.3 ? {ok: 9, ko: 0, mx: 1} : {ok: 5, ko: 1, dp: C.DOM_PRIOR, ds: rnd()}])
    );
    const R = C.treeScore(P, T, K);
    assert.ok(R.S <= 0.5 + 1e-12 && R.raw <= 0.55 + 1e-12 && R.pct <= top, JSON.stringify({S: R.S, raw: R.raw, pct: R.pct}));
  }
});

test('treeScore: a species packed with others of its genus scores the same', () => {
  const U = {
      f: [['f:A', 2, 1]],
      s: [
        [1, 'g:X', '', [], 1],
        [1, 'g:X', '', [], 1],
        [0.5, '', '', [], 1]
      ]
    },
    Pk = {
      f: U.f,
      s: [
        [2, 'g:X', '', [], 1],
        [0.5, '', '', [], 1]
      ]
    },
    P = {'f:A': {mx: 1}, 'g:X': {ok: 9, ko: 1, ds: 0.6, dp: C.DOM_PRIOR}};
  assert.deepStrictEqual(C.treeScore(P, U, K), C.treeScore(P, Pk, K));
});

test('treeScoreTree on fish.json: every family of the slate, every game species once, weights by commonness', () => {
  const gen = {},
    c = {1: [], 2: [], 3: []};
  // the slate as core.js treeGen makes it: every family but the surprise cards' (winks, never asked)
  F.families.forEach(f => ((gen[f.id] = {circle: f.circle}), f.wink || c[f.circle].push(f.id)));
  // the scientific genera of every circle (core.js treeGenSets), never a surprise card's
  F.genera.forEach(g => {
    const f = F.families.find(x => x.id === g.family);
    if (f && !f.wink) gen[g.id] = {rank: 'genus'};
  });
  const X = {c1: c[1], c2: c[2], c3: c[3], gen},
    Tr = C.treeScoreTree(X, F),
    sp = new Map(F.species.map(s => [s.id, s])),
    game = F.families.filter(f => !f.wink).flatMap(f => f.species.filter(id => sp.has(id))),
    w = C.rankWeights(game.map(id => (sp.get(id).present || {}).dauinU || 0)),
    sum = a => a.reduce((t, x) => t + x, 0);
  assert.strictEqual(Tr.f.length, F.families.filter(f => !f.wink).length);
  near(sum(Tr.s.map(e => e[0])), sum(w), 0.01);
  near(sum(Tr.f.map(e => e[1])), sum(w), 0.01);
  // A family weighs the sum of its species' weights.
  const dam = F.families.find(f => f.id === 'f:Damselfishes');
  near(Tr.f.find(e => e[0] === dam.id)[1], sum(dam.species.map(id => w[game.indexOf(id)])), 1e-3);
  // Observers, not observations: a species photographed again and again by a few divers (Canthigaster
  // valentini: about 240 observations from about 40 observers) weighs by its observers.
  const wObs = C.rankWeights(game.map(id => (sp.get(id).present || {}).dauin || 0)),
    cv = F.species.find(x => x.name === 'Canthigaster valentini'),
    i = game.indexOf(cv.id),
    fcv = F.families.find(f => f.species.includes(cv.id));
  assert.ok(wObs[i] - w[i] > 0.2, `observations would weigh it ${wObs[i]}, observers ${w[i]}`);
  near(Tr.f.find(e => e[0] === fcv.id)[1], sum(fcv.species.map(id => w[game.indexOf(id)])), 1e-3);
  // Packed: a genus unit of the game once per circle, the species without one under ''.
  assert.ok(Tr.s.every(e => e[1] === '' || gen[e[1]]));
  // A species with no common name in fish.json gets null, never packed with named ones.
  const none = game.filter(id => !sp.get(id).common);
  assert.ok(Tr.s.filter(e => e[3] === null).length >= Math.min(1, none.length));
  // small enough for the sheet's chunked tree (Code.gs BOARD_TREE_MAX_, from sync.js TREE_SHEET)
  assert.ok(Tr.s.length < 300 && JSON.stringify(Tr).length < 50000, String(JSON.stringify(Tr).length));
  // Without the species units: families only 50%; families and every genus unit of the game: half the scientific credit
  // of the species those genera hold, every species since the genera exist in every circle: the "families and every
  // genus" anchor, 74% (a species with no common name at all is credited its scientific value alone, so the raw score is
  // a hair over 0.55).
  const all = Object.fromEntries([...Tr.f.map(e => e[0]), ...Tr.s.map(e => e[1]).filter(Boolean)].map(k => [k, {mx: 1}])),
    gw = sum(Tr.s.filter(e => e[1]).map(e => e[0])) / sum(Tr.s.map(e => e[0]));
  assert.strictEqual(C.treeScore(Object.fromEntries(Tr.f.map(e => [e[0], {mx: 1}])), Tr, K).pct, 50);
  assert.strictEqual(C.treeScore(all, Tr, K).pct, Math.round(100 * Math.sqrt(0.25 + 0.75 * 0.8 * 0.5 * gw)));
  assert.strictEqual(gw, 1, 'every species under a genus unit');
  assert.strictEqual(C.treeScore(all, Tr, K).pct, 74);
});

// ---- The trunk at the unit rank (docs/decisions/2026-12-04-seaslug-score-tree-core.md) ----

// The units the trees are made over as the sheet makes them (core.js treeBoardTree): treeGen's at the unit rank, with the
// replay's genera and species units. The app's own tree is this one (tests/structure.test.js, with app.js treeGenera).
const boardUnits = (F, unit) => {
  const X = C.treeGen(F, {}, undefined, unit);
  return {...X, gen: {...C.treeReplayGen(F, unit), ...X.gen}};
};

// The function as it was when the trunk was the families of the slate and the weights near Dauin, kept word for word as
// the fish's reference: the generalisation must leave the fish's trees as they were, entry by entry, weight by weight.
function fishTreeBefore(X, F, on, sci) {
  const own = sci ? new Set(C.treeSpUnits(F, X, 'sci').map(u => u.s.id)) : null,
    sp = new Map((F.species || []).map(s => [s.id, s])),
    fam = new Map((F.families || []).map(f => [f.id, f])),
    fams = [...X.c1, ...X.c2, ...X.c3].filter(id => fam.has(id)),
    L = fams.flatMap(id => (fam.get(id).species || []).filter(x => sp.has(x)).map(x => [sp.get(x), id])),
    w = C.rankWeights(L.map(([s]) => (s.present || {}).dauinU || 0)),
    fw = {},
    pack = new Map(),
    r4 = x => Math.round(x * 1e4) / 1e4,
    circ = id => X.gen[id].circle || 1,
    sub = C.idSubjectOf(F);
  L.forEach(([s, id], i) => {
    fw[id] = (fw[id] || 0) + w[i];
    const g = s.genus && X.gen[s.genus] ? s.genus : '',
      cn = on && (s.cn || []).length ? C.spUnitId('cn', s.id, sub) : '';
    if (own && own.has(s.id)) {
      const u = C.spUnitId('sci', s.id, sub);
      return pack.set(u, [w[i], g, u, cn ? [cn] : on || !s.common ? null : [], circ(id)]);
    }
    if (cn) return pack.set(cn, [w[i], g, '', [cn], circ(id)]);
    const named = on ? false : !!s.common,
      key = g + '|' + circ(id) + '|' + named,
      e = pack.get(key) || [0, g, '', named ? [] : null, circ(id)];
    e[0] += w[i];
    pack.set(key, e);
  });
  return {f: fams.map(id => [id, r4(fw[id] || 0), circ(id)]), s: [...pack.values()].map(e => [r4(e[0]), ...e.slice(1)])};
}

test('the fish: every tree is the one it was before the trunk read the unit rank, entry by entry and weight by weight', () => {
  // fish.json as the app reads it and as the sheet reads it (core.js idsOfFile: the scheme's ids)
  [F, C.idsOfFile(F, 'fish.json')].forEach(Fx => {
    const X = boardUnits(Fx);
    // the three trees (app.js treeGenera: tree, treeSp, treeSci; UNITS fish tree and the board's are treeSci)
    [
      [false, false],
      [true, false],
      [true, true]
    ].forEach(([on, sci]) => {
      const now = C.treeScoreTree(X, Fx, on, sci),
        was = fishTreeBefore(X, Fx, on, sci);
      assert.strictEqual(now.f.length, 66, 'the 66 families in play on the trunk');
      assert.deepStrictEqual(now, was, `on ${on}, sci ${sci}`);
    });
    // the board's tree as the sheet makes it (SUBJECTS fish replayed tree)
    assert.deepStrictEqual(C.treeBoardTree(Fx), fishTreeBefore(X, Fx, true, true));
    assert.deepStrictEqual(C.subjectOf('fish').replayed.tree(Fx), C.treeBoardTree(Fx));
    assert.strictEqual(C.treeBoardTree(Fx).s.length, 664);
  });
  // the fish's constants, which the sea slugs share (core.js TREE_SCORE)
  assert.deepStrictEqual(K, {entries: 0.25, a: 11 / 15, b: 0.8, half: 0.5, pow: 0.5});
});

// The sea slugs (seaslug.json, as the sheet reads it): their genera, the units they play from the start, on the trunk.
const SS = C.idsOfFile(require('../seaslug.json'), 'seaslug.json'),
  SK = C.subjectOf('seaslug').score;

test('the sea slugs: 78 genera on the trunk, 206 species credited S, weights over their area', () => {
  assert.strictEqual(SK, K, "the fish's constants, one set");
  const T = C.treeBoardTree(SS, 'genus'),
    sum = a => a.reduce((t, x) => t + x, 0),
    gid = new Set(SS.genera.map(g => g.id));
  // The trunk: every genus of the game once, at its circle (its best species').
  assert.strictEqual(T.f.length, 78);
  assert.ok(T.f.every(([u]) => gid.has(u)));
  assert.deepStrictEqual(
    [1, 2, 3].map(c => T.f.filter(e => e[2] === c).length),
    [24, 22, 32]
  );
  // The branches: each species once, by its scientific-name unit under its genus, no common name at all (null): its
  // credit is S, the larger of its own bar and half its genus's.
  const sp = new Map(SS.species.map(s => [s.id, s]));
  assert.strictEqual(T.s.length, 206);
  assert.strictEqual(new Set(T.s.map(e => e[2])).size, 206);
  T.s.forEach(([, g, u, names]) => {
    const s = SS.species.find(x => C.spUnitId('sci', x.id, C.idSubjectOf(SS)) === u);
    assert.ok(s && names === null && g === s.genus, u);
  });
  // The weights: each species by its distinct observers over the Philippines (present.area), never near Dauin (none has
  // dauinU: all would weigh the same); a genus weighs the sum of its species'.
  assert.ok(SS.area && SS.species.every(s => !(s.present || {}).dauinU));
  const ids = SS.species.map(s => s.id),
    w = C.rankWeights(ids.map(id => sp.get(id).present.area)),
    wOf = new Map(ids.map((id, i) => [id, w[i]]));
  assert.ok(new Set(w).size > 20, 'weights by commonness, not equal');
  near(sum(T.f.map(e => e[1])), sum(w), 0.01);
  near(sum(T.s.map(e => e[0])), sum(w), 0.01);
  SS.genera.forEach(g => near(T.f.find(e => e[0] === g.id)[1], sum(g.species.map(id => wOf.get(id))), 1e-3));
  // The ceiling: every genus and every species learned gives 100 before the cap (99 shown until the ultimate exam).
  const units = [...T.f.map(e => e[0]), ...T.s.map(e => e[2])],
    all = C.treeScore(Object.fromEntries(units.map(u => [u, {mx: 1}])), T, SK);
  assert.deepStrictEqual([all.pre, all.pct], [100, 99]);
  // Q257: the genera alone stay under the level: every genus learned and no species gives √0.625, 79%.
  const gen = C.treeScore(Object.fromEntries(T.f.map(e => [e[0], {mx: 1}])), T, SK);
  assert.deepStrictEqual([gen.pct, gen.S, gen.scientific, gen.entries], [79, 0.5, 0, 1]);
  // One rank does both jobs: the Genera component is the Entries one, for any bars (up to the weights' rounding to 1e-4).
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 20; i++) {
    const P = Object.fromEntries(T.f.map(e => [e[0], {ok: 5, ko: 1, dp: C.DOM_PRIOR, ds: rnd()}])),
      R = C.treeScore(P, T, SK);
    near(R.genera, R.entries, 1e-4);
    Object.values(R.by).forEach(o => near(o.genera, o.entries, 1e-4));
  }
});

test('the sea slugs: their declaration is the tree at their unit rank; the trees without species units pack them by genus', () => {
  assert.deepStrictEqual(C.subjectOf('seaslug').replayed.tree(SS), C.treeBoardTree(SS, 'genus'));
  // without the scientific species: the species packed by genus and circle, the trunk the same
  const X = boardUnits(SS, 'genus');
  [false, true].forEach(on => {
    const T = C.treeScoreTree(X, SS, on);
    assert.deepStrictEqual(T.f, C.treeBoardTree(SS, 'genus').f);
    assert.ok(T.s.length && T.s.every(e => e[2] === '' && e[1]));
  });
});

// Synthetic players with every genus at one bar and no species (the study's crossover, docs/reviews/2026-12-04-seaslug-
// score-tree-study.md §2.2): the tree raises the genera's mean below 62.5%, lowers it above (√0.625 b = b at b = 0.625),
// by 21 points at 100%.
test('the sea slugs: every genus at one bar, no species: the tree against the genera mean, crossover at 62.5%', () => {
  const T = C.treeBoardTree(SS, 'genus'),
    slate = T.f.map(e => e[0]),
    at = b => Object.fromEntries(slate.map(u => [u, b === 1 ? {ok: 9, ko: 0, mx: 1} : {ok: 5, ko: 1, dp: C.DOM_PRIOR, ds: b}])),
    grid = [0.1, 0.3, 0.5, 0.6, 0.625, 0.7, 0.8, 0.9, 0.95, 1],
    today = grid.map(b => C.pctOf(at(b), slate)),
    tree = grid.map(b => C.treeScore(at(b), T, SK).pct);
  assert.deepStrictEqual(today, [10, 30, 50, 60, 63, 70, 80, 90, 95, 100]);
  assert.deepStrictEqual(tree, [25, 43, 56, 61, 63, 66, 71, 75, 77, 79]);
  grid.forEach((b, i) => {
    near(C.treeScore(at(b), T, SK).raw, 0.625 * b, 1e-9);
    assert.ok(b < 0.625 ? tree[i] >= today[i] : b > 0.625 ? tree[i] < today[i] : tree[i] === today[i], String(b));
  });
});

// An answer recomputes the score (model.js headScore, a view of the state version), so its work is counted (tools/
// answercost.js): a unit with no record is 0 with no call, and the bars come from the caller's own reader when it gives
// one (the app's genScore view, which the draw and the levels share), with the same score as scoreOf's.
test('treeScore: a unit with no record costs no call; bar, when given, reads the met units, the same score', () => {
  const P = {'f:A': {mx: 1}, 'g:X': {ok: 3, ko: 1, h: '1101'}, 's:2': {ok: 1, ko: 0, h: '1'}, 'n:3': {mx: 1}},
    asked = [],
    bar = k => (asked.push(k), C.scoreOf(P[k], P, k)),
    a = C.treeScore(P, T, K),
    b = C.treeScore(P, T, K, bar);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(b)), JSON.parse(JSON.stringify(a)));
  assert.deepStrictEqual(asked.sort(), Object.keys(P).sort(), 'each met unit once, no other');
  assert.strictEqual(a.units['s:1'], 0, 'a unit not met is still listed, at 0');
  // The fish's and the sea slugs' real trees: the same score, the units met alone read.
  for (const [id, tree] of [
    ['fish', C.treeBoardTree(F)],
    ['seaslug', C.treeBoardTree(C.idsOfFile(require('../seaslug.json'), 'seaslug.json'), 'genus')]
  ]) {
    const S = C.SUBJECTS.find(s => s.id === id),
      met = tree.f.slice(0, 5).map(e => e[0]),
      Q = Object.fromEntries(met.map((u, i) => [u, i % 2 ? {mx: 1} : {ok: 2, ko: 1, h: '101'}])),
      seen = [];
    const x = C.treeScore(Q, tree, S.score),
      y = C.treeScore(Q, tree, S.score, k => (seen.push(k), C.scoreOf(Q[k], Q, k)));
    assert.strictEqual(y.raw, x.raw, id);
    assert.deepStrictEqual(seen.sort(), met.sort(), id);
  }
});
