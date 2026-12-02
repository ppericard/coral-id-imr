require('./slot.js').testGuard();
// The mimicry class's contrasts and their reach (model.js mimDrill, easiestOf, reachPick; docs/LEARNING.md "Within reach",
// "The mimicry class"): one object gives the photos a mimicry Again or duel may show (photoSet's keep) and its easiest
// question (the reach's view), so the reach reads what the question shows.
//
// 1. A brute force against photoSet itself: on random units (fish with one view, corals with three, two-level genera), under
//    a drill's keep, the easiest question the drill reports equals the easiest question photoSet is seen to serve, over
//    thousands of draws, both the questions showing views together (lo) and a single view alone (one).
// 2. reachPick reads a mimicry pair's units on their drills, not on the unit's whole draw.
// 3. Mutants: each break of the function or of reachPick's drill fails these tests. (The planner's own call, quiz.js
//    planPhoto, and a mimicry Again out of reach waiting without blocking: tests/drawview.test.js.)
// 4. The open point of the design note: the ordinary lo counts a photo the draw holds back; the same function closes it.
// model.js is loaded whole in a vm on made-up units, the game around it stubbed as tools/ratedworld.js does (the store, the
// units' records, the photo statistics): the player's state is the progress P as the app keeps it.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const MODEL = fs.readFileSync(path.join(__dirname, '..', 'model.js'), 'utf8');

let seed = 20261202;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)),
  one = L => L[Math.floor(rnd() * L.length)];
// src with `from` replaced by `to`, which must occur once: a mutant that did not apply would pass for nothing.
function mutate(src, from, to) {
  const i = src.indexOf(from);
  assert.ok(i >= 0 && src.indexOf(from, i + 1) < 0, `mutant: ${JSON.stringify(from)} occurs once`);
  return src.slice(0, i) + to + src.slice(i + from.length);
}

// The engine: model.js whole, on the units of the mutable state `st` (U: {levels, views, mim}) and the progress P: a
// unit's ability is its record's th, its bar its record's ds, and a unit is met once it has an answer (ok). The photo
// statistics (pstat) rate each photo: a difficulty with a million answers behind it, which the draw reads as it is.
function engine(src = MODEL) {
  const st = {U: {}, pstat: {}},
    M = Object.create(Math);
  M.random = rnd;
  const store = {get: (k, d) => (k === 'reefid-photo-stats' ? {photos: st.pstat} : d), set: () => {}},
    ctx = {
      ...C,
      console,
      Math: M,
      store,
      SUBJ: C.subjectOf('coral'),
      DATA: {},
      P: {},
      Q: {},
      PMEM: [0, -0.45, -1.1, -1.7],
      last: null,
      GX: n => st.U[n],
      onList: () => false,
      VIEWS: [['wide'], ['medium'], ['macro']],
      gamePics: (n, v) => st.U[n].views[v] || [],
      gamePhotoOk: () => true,
      imrFormsOf: () => ['f0'],
      rankOf: () => '',
      pick: a => a[Math.floor(rnd() * a.length)],
      sDev: name => `reefid-coral-${name}`,
      sKey: name => C.subjKey('coral', name),
      syncSoon: () => {}
    };
  vm.createContext(ctx);
  vm.runInContext(src, ctx, {filename: 'model.js'});
  const names = [
    'photoSet',
    'mimDrill',
    'mimDrills',
    'mimKeep',
    'drawHas',
    'drawPhotos',
    'easiestOf',
    'weighedOf',
    'reachOf',
    'reachPick',
    'REACH',
    'ability',
    'formatAt',
    'level',
    'shaky'
  ];
  const E = Object.assign({st, P: ctx.P}, vm.runInContext('({' + names.join(', ') + '})', ctx));
  // The photo statistics as they stand (model.js statsJoin copies them: call it after the photos were rated).
  E.rate = () => ctx.statsJoin({photos: st.pstat});
  // The player's state: rec = {unit: {th, bar}}, a unit with an entry in `met` has an answer (it is met, asked); the photos
  // are rated as they stand.
  E.set = (rec, met = []) => {
    E.rate();
    Object.keys(ctx.P).forEach(k => delete ctx.P[k]);
    for (const [n, {th, bar}] of Object.entries(rec)) ctx.P[n] = {th, ds: bar, dp: [0], ...(met.includes(n) ? {ok: 3, ko: 1} : {})};
  };
  return E;
}

// ---- the world: units of every shape with their photos, a mimicry entry, the player's state --------------------------

// A unit's photos from its observations: obs = [{sp, ph, views: {wide: [d, d], medium: [d]}}]. Each photo carries its
// species (sp), its stage (ph) and the observation (o), and its difficulty goes into the photo statistics.
function unitOf(E, name, levels, obs) {
  const views = {};
  obs.forEach((o, i) =>
    Object.entries(o.views).forEach(([v, ds]) =>
      ds.forEach((d, j) => {
        const p = {f: `${name}-${i}-${v}${j}`, o: `${name}-o${i}`, sp: o.sp, ...(o.ph ? {ph: o.ph} : {})};
        E.st.pstat[p.f] = [d, 1e6, 0.5, 1e6];
        (views[v] = views[v] || []).push(p);
      })
    )
  );
  return {levels, views, forms: 1, name};
}
// The class's entry (app.js mimLay): species s1's juveniles resemble species s2 (stage b of it: all or its juveniles); u:
// the units of the side that resembles, m: those of the side resembled.
const entry = (u, m, stb = 'all') => ({sp: 's1', st: 'juvenile', u, m, fb: m[0], pair: {id: 'X1', b: 's2', st: {a: 'juvenile', b: stb}}});
const empty = (name, mim) => ({levels: 3, views: {}, forms: 1, name, ...(mim ? {mim: [mim]} : {})});

const SHAPES = {
  fish: {levels: 3, sets: [['wide']]},
  coral: {
    levels: 3,
    // no observation with a corallites photo alone: photoSet shows it as a single view whatever the format, which the
    // easiest question (lo) leaves out, "none (corallites only), no such question" (docs/LEARNING.md "Within reach")
    sets: [
      ['wide', 'medium', 'macro'],
      ['wide', 'medium'],
      ['wide'],
      ['medium'],
      ['medium', 'macro'],
      ['wide', 'macro'],
      ['wide', 'medium']
    ]
  },
  slug: {levels: 2, sets: [['wide', 'macro'], ['wide'], ['macro'], ['wide', 'medium']]}
};
// A random state: unit A (asked) of a shape, with observations of species s0 (ordinary), s1 (the class: its juveniles
// resemble s2) and s2 (the species resembled), some of them juveniles or colour phases the unit holds back on its bar,
// and the pair's role for A: 'u' (A resembles: the class's photos) or 'm' (A is resembled: its s2 photos). `centre`: the
// difficulty the draw aims at, the photos spreading around it so that no photo is a rarity (the sample sees every one).
function state(E, centre, role, shape, th) {
  const S = SHAPES[shape];
  Object.keys(E.st.pstat).forEach(k => delete E.st.pstat[k]);
  const obs = Array.from({length: int(3, 8)}, () => {
    const sp = one(['s0', 's0', 's1', 's1', 's2']),
      ph = sp === 's1' ? (rnd() < 0.7 ? 'juvenile' : '') : one(['', '', '', 'juvenile', 'male']),
      vs = one(S.sets),
      d0 = centre + (rnd() - 0.5) * 2;
    return {sp, ph, views: Object.fromEntries(vs.map(v => [v, Array.from({length: int(1, 3)}, () => d0 + (rnd() - 0.5) * 0.8)]))};
  });
  const A = unitOf(E, 'A', S.levels, obs),
    stb = one(['all', 'juvenile']),
    e = role === 'u' ? entry(['A'], ['B'], stb) : entry(['B'], ['A'], stb);
  if (role === 'u') A.mim = [e];
  E.st.U = {A, B: role === 'u' ? empty('B') : empty('B', e)};
  // A has no answer; B is met or not (the class's ramp: from Open Water, or Advanced while none is met)
  E.set({A: {th, bar: one([0, 0.3, 0.55, 0.65, 0.7, 0.9])}, B: {th, bar: one([0, 0.6, 0.9])}}, rnd() < 0.5 ? ['B'] : []);
  return {pair: ['A', 'B'], obs};
}

// The difficulty of the question photoSet showed, as the reach counts it: the mean of the views shown together, one photo
// alone PICKD.SINGLE harder.
const qDiff = (L, single) => (L.length > 1 ? L.reduce((t, x) => t + x, 0) / L.length : L[0] + single);
// The easiest question photoSet is seen to serve for unit n under keep in `draws` draws (Infinity: none shown).
function served(E, n, keep, draws) {
  const D = E.drawPhotos(n).d,
    d = new Map([...D].map(([p, e]) => [p.f, e.d]));
  let best = Infinity;
  for (let i = 0; i < draws; i++) {
    const s = E.photoSet(n, null, 0, 2, 'again', keep),
      L = s.shown.map(p => d.get(p.f));
    if (L.length && qDiff(L, C.DOM.SINGLE) < best) {
      best = qDiff(L, C.DOM.SINGLE);
      served.last = {shown: s.shown.map(p => `${p.f}:${p.sp}:${p.ph || ''}:${d.get(p.f).toFixed(2)}`), hint: s.hint && s.hint.f};
    }
  }
  return best;
}
const same = (a, b) => (a === Infinity || b === Infinity ? a === b : Math.abs(a - b) < 1e-9);

// The brute force. For `states` random states, both roles of the pair and two formats (th 0.3: views shown together only,
// FORMAT draws no single view; th 3: single views at 85%, both kinds drawn), the easiest question the drill reports
// (view: lo, and one as well in the second format) against the easiest photoSet serves under its keep. view(E, id, pair, n)
// is the function under test, {keep, view}. Returns what it checked and every disagreement.
function brute(E, view, states, draws, {firstOnly = false, recheck = true} = {}) {
  const seen = {applied: 0, none: 0, shapes: {}, roles: {}, bad: []};
  for (let s = 0; s < states && !(firstOnly && seen.bad.length); s++) {
    const shape = one(Object.keys(SHAPES)),
      role = one(['u', 'm']);
    for (const th of [0.3, 3]) {
      const centre = th - 0.85 - (th > 1 ? C.DOM.SINGLE : 0),
        {pair} = state(E, centre, role, shape, th),
        got = view(E, 'X1', pair, 'A');
      if (!got.keep) {
        seen.none++;
        continue;
      }
      seen.applied++;
      seen.shapes[shape] = (seen.shapes[shape] || 0) + 1;
      seen.roles[role] = (seen.roles[role] || 0) + 1;
      // A single view alone is drawn where FORMAT gives it at this ability, or as a calibration question on a unit held (met,
      // not shaky): the two cases reachOf counts `one` in.
      const v = got.view,
        single = E.formatAt(E.ability('A'))[1] > 0 || (E.level('A')[0] !== 'new' && !E.shaky('A')),
        want = single ? Math.min(v.lo ? v.lo.d : Infinity, v.one ? v.one.d : Infinity) : v.lo ? v.lo.d : Infinity,
        have = served(E, 'A', got.keep, draws);
      // A question of small chance (the easiest photo of a view among several, both views at once) may not come in
      // `draws`: a disagreement is looked at again over twenty times as many before it counts.
      if (!same(want, have) && !(recheck && same(want, served(E, 'A', got.keep, draws * 20))))
        seen.bad.push({shape, role, th, want, have, bar: E.P.A.ds, last: served.last});
    }
  }
  return seen;
}
const mimDrillOf = (E, id, pair, n) => E.mimDrill(id, pair, n);

// The photos a unit holds back: unit A resembled by the pair (its s2 photos, every stage), 4 adults at +2 and 2 easy
// juveniles at -2 that A's bar (0.2, under Open Water) holds at weight 0, with enough adults (3) for the ramp to hold them
// back at all. photoSet never shows a juvenile, so the easiest question under the keep is an adult's.
function heldBack(E) {
  Object.keys(E.st.pstat).forEach(k => delete E.st.pstat[k]);
  const obs = [
    ...Array.from({length: 4}, (_, i) => ({sp: 's2', ph: '', views: {wide: [2 + 0.1 * i]}})),
    ...Array.from({length: 2}, (_, i) => ({sp: 's2', ph: 'juvenile', views: {wide: [-2 - 0.1 * i]}}))
  ];
  E.st.U = {A: unitOf(E, 'A', 3, obs), B: empty('B', entry(['B'], ['A'], 'all'))};
  E.set({A: {th: 0.3, bar: 0.2}, B: {th: 0.3, bar: 0.9}}, ['A', 'B']);
  const got = E.mimDrill('X1', ['A', 'B'], 'A');
  return {keep: !!got.keep, want: got.view.lo ? got.view.lo.d : Infinity, have: got.keep ? served(E, 'A', got.keep, 600) : null};
}

test('the easiest question a drill reports is the easiest question photoSet serves under its keep (brute force)', () => {
  const E = engine(),
    r = brute(E, mimDrillOf, 110, 1200);
  assert.deepStrictEqual(r.bad, [], `${r.bad.length} of ${r.applied} states disagree: ${JSON.stringify(r.bad.slice(0, 3))}`);
  // Not vacuous: the keep applied in many states, on every shape and on both sides of the pair
  assert.ok(r.applied >= 100, JSON.stringify(r));
  assert.ok(Object.keys(r.shapes).length === 3 && r.roles.u >= 20 && r.roles.m >= 20, JSON.stringify(r));
  assert.ok(r.none >= 10, 'states where the class is held back or absent: the keep does not apply: ' + JSON.stringify(r));
});

test('a drill reads no photo its unit holds back at weight 0: the easy juveniles of a unit under Open Water', () => {
  const r = heldBack(engine());
  assert.ok(r.keep && same(r.want, r.have) && r.want > 2, JSON.stringify(r));
});

test('the reach read as before (the unit’s whole draw, drawPhotos) disagrees with photoSet under the keep: the class of cases', () => {
  const E = engine(),
    // the unit's own view, whatever the keep: what reachPick read before (and the bypass avoided)
    before = (E2, id, pair, n) => ({keep: E2.mimDrill(id, pair, n).keep, view: E2.drawPhotos(n)}),
    r = brute(E, before, 110, 800, {recheck: false});
  assert.ok(r.bad.length >= 15, `the brute force sees the old reading go wrong: ${r.bad.length} of ${r.applied}`);
});

// Codex's case (#1701): easy ordinary photos, and only hard photos of the species that mimics. Unit A (the class's side:
// its juveniles of s1 resemble s2) and B (the species resembled), each with 6 easy ordinary observations and 3 observations
// of the class at classD (A: s1 juveniles, B: s2). The bars at `bar`, the abilities `th`.
function codex(E, {classD = 3, th = 0, bar = 0.9} = {}) {
  Object.keys(E.st.pstat).forEach(k => delete E.st.pstat[k]);
  const ord = (sp, d) => Array.from({length: 6}, (_, i) => ({sp, ph: '', views: {wide: [d - 0.05 * i]}})),
    cls = (sp, ph, d) => Array.from({length: 3}, (_, i) => ({sp, ph, views: {wide: [d + 0.05 * i]}}));
  E.st.U = {
    A: {...unitOf(E, 'A', 3, [...ord('s0', -2), ...cls('s1', 'juvenile', classD)]), mim: [entry(['A'], ['B'])]},
    B: unitOf(E, 'B', 3, [...ord('s3', -2), ...cls('s2', '', classD)])
  };
  E.set({A: {th, bar}, B: {th, bar}}, ['A', 'B']);
}

test('a drill with no keep gives the unit’s own draw data; a keep with no photo that weighs gives none', () => {
  const E = engine(),
    pair = ['A', 'B'];
  // The class's photos of weight 0 only (A under Open Water, with enough ordinary observations for its ramp to hold the class
  // back): no keep, the unit's own view
  codex(E, {bar: 0.3});
  const d = E.mimDrill('X1', pair, 'A');
  assert.strictEqual(d.keep, null);
  assert.deepStrictEqual(d.view.lo, E.drawPhotos('A').lo);
  // Past Open Water the class weighs: the keep applies, and the view reads the class's photos alone
  codex(E, {bar: 0.9});
  const k = E.mimDrill('X1', pair, 'A');
  assert.ok(k.keep);
  assert.ok(k.view.lo.d > 3 && E.drawPhotos('A').lo.d < -1, `the class at ${k.view.lo.d}, the whole draw at ${E.drawPhotos('A').lo.d}`);
  // No pair, another pair, a unit of neither side: no keep, the same
  E.st.U.C = empty('C');
  for (const [id, p, n] of [
    ['', pair, 'A'],
    ['X9', pair, 'A'],
    ['X1', ['C', 'B'], 'C']
  ])
    assert.strictEqual(E.mimDrill(id, p, n).keep, null, `${id} ${n}`);
  assert.strictEqual(E.mimKeep('', pair, 'A'), null);
  assert.ok(E.mimKeep('X1', pair, 'A'));
  assert.deepStrictEqual(Object.keys(E.mimDrills('X1', pair, pair)), ['A', 'B']);
});

// ---- reachPick reads the drills ----------------------------------------------------------------------------------------

test('reachPick: a mimicry pair’s units are read on their drills; no drill, the unit’s own draw; REACH 0, as before', () => {
  const E = engine(),
    pair = ['A', 'B'];
  codex(E);
  const dr = E.mimDrills('X1', pair, pair);
  // On the drills both units are out of reach: never asked. Without them (the unit's own draw), asked.
  const n = {drill: 0, own: 0};
  for (let i = 0; i < 400; i++) {
    if (E.reachPick(pair, 'qduel', dr)) n.drill++;
    if (E.reachPick(pair, 'qduel')) n.own++;
  }
  assert.deepStrictEqual(n, {drill: 0, own: 400});
  // The reach of A in an Again, on its drill and on its whole draw
  assert.ok(E.reachOf('A', 0, () => dr.A.view, 'again') < 1e-6);
  assert.strictEqual(E.reachOf('A', 0, E.drawPhotos, 'again'), 1);
  // One unit within reach on its drill (B's s2 photos easy): asked, on that unit only
  E.st.U.B = unitOf(E, 'B', 3, [
    {sp: 's2', ph: '', views: {wide: [-2, -2.1]}},
    ...Array.from({length: 3}, (_, i) => ({sp: 's3', ph: '', views: {wide: [-2 - i]}}))
  ]);
  E.rate();
  const d2 = E.mimDrills('X1', pair, pair),
    m = {A: 0, B: 0, null: 0};
  for (let i = 0; i < 400; i++) m[E.reachPick(pair, 'qduel', d2)]++;
  assert.deepStrictEqual(m, {A: 0, B: 400, null: 0});
  // The class's photos at 1.8 logits: out of reach at ability 0, within reach as the ability rises to 3 (the ceiling)
  const askedAt = th => {
    codex(E, {classD: 1.8, th});
    const d = E.mimDrills('X1', pair, pair);
    let n = 0;
    for (let i = 0; i < 100; i++) if (E.reachPick(['A'], 'again', d)) n++;
    return n;
  };
  assert.ok(askedAt(0) <= 2 && askedAt(3) >= 90, `${askedAt(0)} then ${askedAt(3)} of 100`);
  // REACH 0 turns the gate off: asked whatever the photos
  const off = engine(mutate(MODEL, 'const REACH = 1;', 'const REACH = 0;'));
  codex(off);
  assert.strictEqual(off.REACH, 0);
  const offDrills = off.mimDrills('X1', pair, pair);
  for (let i = 0; i < 50; i++) assert.ok(off.reachPick(pair, 'again', offDrills));
});

// ---- mutants: each break of the function is seen ------------------------------------------------------------------------

test('mutants: the brute force and reachPick’s drill each fail on a broken mimDrill, easiestOf or reachPick', () => {
  const brutal = [
    // the view reads every photo, not those the keep allows
    ['the view ignores the keep', 'p => ok.has(p))', 'p => true)'],
    // the view reads photos the draw holds back at weight 0
    [
      'the view ignores the weights',
      'weighedOf(n, Object.values(dp.pics).flat(), dp.d).filter(keep)',
      'Object.values(dp.pics).flat().filter(keep)'
    ],
    // a single view alone counts as easy as the views together
    ['a single view without PICKD.SINGLE (lo)', '{d: L[0].d + PICKD.SINGLE, sd: L[0].sd}', '{d: L[0].d, sd: L[0].sd}'],
    ['the single-view question without PICKD.SINGLE (one)', 's = {d: e.d + PICKD.SINGLE, sd: e.sd}', 's = {d: e.d, sd: e.sd}'],
    // the views together read as the easiest view, not their mean
    [
      'the views together at the easiest, not the mean',
      'd: L.reduce((t, x) => t + x.d, 0) / L.length,',
      'd: Math.min(...L.map(x => x.d)),'
    ],
    // the keep is reported though no photo it allows weighs anything
    ['a keep reported with no photo that weighs', 'return ok.size ? {keep, view:', 'return true ? {keep, view:'],
    // the views shown together are not those photoSet shows
    [
      'the corallites among the views shown together',
      "two ? ['wide', 'macro'] : ['wide', 'medium']",
      "two ? ['wide', 'macro'] : ['wide', 'medium', 'macro']"
    ]
  ];
  for (const [what, from, to] of brutal) {
    const E = engine(mutate(MODEL, from, to));
    seed = 99;
    const r = brute(E, mimDrillOf, 60, 800, {firstOnly: true}),
      h = heldBack(E);
    assert.ok(r.bad.length > 0 || !h.keep || !same(h.want, h.have), `mutant not seen by the brute force: ${what}`);
  }
  // reachPick must read the drills, and mimDrills must build one per unit: the Again out of reach would be asked
  for (const [what, from, to] of [
    ['reachPick ignores the drill', 'drill && drill[n] ? () => drill[n].view : drawPhotos', 'drawPhotos'],
    ['the drills are built for no unit', 'Object.fromEntries(L.map(n => [n, mimDrill(id, pair, n)]))', '({})']
  ]) {
    const E = engine(mutate(MODEL, from, to));
    codex(E);
    let asked = 0;
    for (let i = 0; i < 100; i++) if (E.reachPick(['A', 'B'], 'again', E.mimDrills('X1', ['A', 'B'], ['A', 'B']))) asked++;
    assert.ok(asked > 0, `mutant not seen by the reach test: ${what}`);
  }
});

// ---- the note's open point: the ordinary lo and the photos the draw holds back --------------------------------------------

test('the ordinary lo counts photos the draw holds back at weight 0; the same function over the photos that weigh closes it', () => {
  const E = engine();
  // A fish family below Open Water with 3 observations at full weight, and 3 easy juveniles its ramp holds back (kind j:
  // from 0.5): photoSet never shows them, the easiest question it serves is a full-weight adult's
  Object.keys(E.st.pstat).forEach(k => delete E.st.pstat[k]);
  const adults = Array.from({length: 3}, (_, i) => ({sp: 's0', ph: '', views: {wide: [2 + 0.1 * i]}})),
    juvs = Array.from({length: 3}, (_, i) => ({sp: 's0', ph: 'juvenile', views: {wide: [-2 - 0.1 * i]}}));
  E.st.U = {A: unitOf(E, 'A', 3, [...adults, ...juvs])};
  E.set({A: {th: 0.3, bar: 0.2}}, ['A']);
  const own = E.drawPhotos('A'),
    have = served(E, 'A', null, 600),
    weighed = new Set(E.weighedOf('A', Object.values(own.pics).flat(), own.d)),
    closed = E.easiestOf(own.pics, own.d, false, p => weighed.has(p));
  assert.ok(weighed.size === 3, 'the juveniles are held back: ' + weighed.size);
  // The gap (the open point, outside this change: the ordinary lo is the data view, not the player's): the ordinary
  // lo reads the held-back juveniles, 4 logits easier than anything photoSet shows. When the ordinary reach reads the
  // photos that weigh, this strict inequality becomes an equality.
  assert.ok(own.lo.d < have - 3, `ordinary lo ${own.lo.d} against served ${have}`);
  assert.ok(same(closed.lo.d, have), `over the photos that weigh: ${closed.lo.d} against served ${have}`);
});
