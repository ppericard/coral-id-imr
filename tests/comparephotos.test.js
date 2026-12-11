'use strict';
require('./slot.js').testGuard();
// The two photos a card shows side by side compare, so the difference seen is the phase or the species and not the photo
// (rule P8, REE-489): core.js comparePair, phaseExamples (the juveniles and phases card) and quiz.js mimPics (the
// look-alikes card), read from the photo records' judged ease and tags; the card's photos each enlarge in the one viewer
// (quiz.js cardFig, cardZoom).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const {load} = require('./load.js');

const calls = [];
let unit = {};
const {app} = load(['app.js', 'quiz.js'], {
  stubs: {
    GX: n => unit[n],
    zoom: (...a) => calls.push(['zoom', ...a]),
    tipZoomed: () => calls.push(['tip']),
    ZOOMI: '<span class="zic"></span>',
    img: (p, s) => `img/${p.f}-${s}.webp`,
    srcset: p => `img/${p.f}-s.webp 480w, img/${p.f}-m.webp 960w`
  }
});
const {comparePair, phaseExamples, phaseOf} = app;
const ph = (f, ph, jt, e, extra = {}) => ({f, sp: 's1', ph: ph || undefined, jt, e, ...extra});

test('the blue photo beside a normal one: the pair compares, whichever photo brought the card', () => {
  // The report: a male in monochrome blue (colour loss 3, ease 2) beside a female in true colours.
  const blue = ph('blue', 'male', 'p1g3sl1p', 2),
    male = ph('male', 'male', 'p1g0sl1p', 5),
    fem = ph('fem', 'female', 'p1g0sl1p', 5),
    L = [male, fem, blue];
  assert.deepStrictEqual(
    phaseExamples(blue, L).map(p => p.f),
    ['male', 'fem'],
    'the blue photo is not an example'
  );
  assert.deepStrictEqual(
    phaseExamples(fem, L).map(p => p.f),
    ['fem', 'male']
  );
});

test('among photos as easy, the two with the closest light, colour, view and size; ties keep the photo that brought the card', () => {
  const m0 = ph('m0', 'male', 'p1g0sl1p', 5),
    m2 = ph('m2', 'male', 'p1g2sl1p', 5),
    f2 = ph('f2', 'female', 'p1g2sl1p', 5);
  assert.deepStrictEqual(
    comparePair([m0, m2], [f2]).map(p => p.f),
    ['m2', 'f2'],
    'the male with the same colour loss as the female'
  );
  // a profile beside a head-on view, a large photo beside a small one: each step counts
  const prof = ph('prof', 'male', 'p1g0sl1p', 4),
    head = ph('head', 'male', 'h1g0sl1p', 4),
    small = ph('small', 'male', 'p1g0ss1p', 4),
    f = ph('f', 'female', 'p1g0sl1p', 4);
  assert.strictEqual(comparePair([head, small, prof], [f])[0].f, 'prof');
  assert.strictEqual(comparePair([head, small], [f])[0].f, 'head', 'a change of view (one step) is nearer than a small subject (two)');
  // equal gaps: the photo that brought the card, then the order given
  const a = ph('a', 'male', 'p1g0sl1p', 4),
    b = ph('b', 'male', 'p1g0sl1p', 4);
  assert.strictEqual(comparePair([a, b], [f])[0].f, 'a');
  assert.strictEqual(comparePair([a, b], [f], b)[0].f, 'b');
  // a watermark or camouflage on one photo only is a step apart
  const wm = ph('wm', 'male', 'p1g0sl1wp', 4);
  assert.strictEqual(comparePair([wm, a], [f])[0].f, 'a');
});

test('no hand-set threshold: both photos are at least as easy as the best of the phase with the harder best', () => {
  const fem = ph('fem', 'female', 'p1g0sl1p', 3),
    easy = ph('easy', 'male', 'p1g0sl1p', 5),
    far = ph('far', 'male', 'p1g1sm1p', 3),
    poor = ph('poor', 'male', 'p1g0sl1p', 2);
  // the female's best is 3: the male of ease 5 and the one of ease 3 may show, never the one of ease 2, even the closest
  assert.deepStrictEqual(
    comparePair([poor, far, easy], [fem]).map(p => p.f),
    ['easy', 'fem']
  );
  // a better female raises the floor for both
  const fem5 = ph('fem5', 'female', 'p1g0sl1p', 5);
  assert.deepStrictEqual(
    comparePair([far, easy], [fem, fem5]).map(p => p.f),
    ['easy', 'fem5']
  );
  // a photo with no ease is a middle one, and a photo with no tags is far from every other
  const untagged = {f: 'u', sp: 's1', ph: 'male'};
  assert.strictEqual(comparePair([untagged, far], [fem])[0].f, 'far');
});

test('phaseExamples: the same species only, the first phase that has a photo, [p, null] when none', () => {
  const j = ph('j', 'juvenile', 'p1g0sl1j', 4),
    ad = ph('ad', '', 'p1g0sl1', 4),
    m = ph('m', 'male', 'p1g0sl1', 4),
    other = {f: 'o', sp: 's2', jt: 'p1g0sl1', e: 5},
    L = [other, m, ad, j];
  assert.deepStrictEqual(
    phaseExamples(j, L).map(p => p.f),
    ['j', 'ad'],
    'an adult first, never another species'
  );
  assert.deepStrictEqual(
    phaseExamples(j, [other, m, j]).map(p => p.f),
    ['j', 'm']
  );
  assert.deepStrictEqual(phaseExamples(j, [other, j]), [j, null]);
  assert.strictEqual(phaseOf(phaseExamples(ph('i', 'intermediate', 'p1g0sl1', 4), L)[1]), 'male');
  // the photo shown is not in the pool (filtered since): it still takes part
  assert.strictEqual(phaseExamples(j, [ad])[0], j);
});

test('the real Parapercis clathrata: a male in blue beside the female brings two photos of true colours', () => {
  const G = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fish-game.json'), 'utf8')).photos,
    pool = Object.values(G)
      .flat()
      .filter(p => p.sp === 's307' && /^Parapercis clathrata/.test(p.t || '')),
    blue = pool.find(p => p.jt && p.jt[3] === '3' && phaseOf(p) === 'male');
  assert.ok(blue && pool.some(p => phaseOf(p) === 'female'), 'the species has a monochrome male and a female in play');
  const [a, b] = phaseExamples(blue, pool);
  assert.deepStrictEqual([phaseOf(a), phaseOf(b)], ['male', 'female']);
  assert.ok(a !== blue, 'the blue photo is not the example');
  assert.strictEqual(a.jt[3], b.jt[3], 'the same colour loss');
  assert.strictEqual(a.jt[3], '0', 'true colours');
});

test('every species of the fish game with both sexes: a male and a female, neither harder than the weaker best', () => {
  const G = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fish-game.json'), 'utf8')).photos,
    by = {};
  Object.values(G)
    .flat()
    .forEach(p => p.sp && (by[p.sp] = by[p.sp] || []).push(p));
  let n = 0;
  const ease = p => p.e || 3;
  for (const L of Object.values(by)) {
    const males = L.filter(p => phaseOf(p) === 'male'),
      fems = L.filter(p => phaseOf(p) === 'female');
    if (!males.length || !fems.length) continue;
    const floor = Math.min(Math.max(...males.map(ease)), Math.max(...fems.map(ease)));
    for (const p of males) {
      const [a, b] = phaseExamples(p, L);
      n++;
      assert.deepStrictEqual([phaseOf(a), phaseOf(b)], ['male', 'female'], p.f);
      assert.ok(ease(a) >= floor && ease(b) >= floor, `${p.f}: the pair is at ease ${ease(a)} and ${ease(b)}, the floor ${floor}`);
    }
  }
  assert.ok(n > 20, `males with a female of their species in play (${n})`);
});

test('the look-alikes card: the two species photos compare, the region first for a regional species', () => {
  const m = {sp: 's1', st: 'all', fb: 'f:B', ra: true, rb: false, pair: {id: 'M1', b: 's2', st: {a: 'all', b: 'all'}}},
    a1 = {f: 'a1', sp: 's1', loc: 'dauin', jt: 'p1g0sl1', e: 4},
    a2 = {f: 'a2', sp: 's1', loc: 'ph', jt: 'p1g2sl1', e: 4},
    aw = {f: 'aw', sp: 's1', loc: 'ph', jt: 'p1g0sl1', e: 5},
    b1 = {f: 'b1', sp: 's2', loc: 'world', jt: 'p1g2sl1', e: 4},
    b2 = {f: 'b2', sp: 's2', loc: 'world', jt: 'p1g0ss1', e: 4};
  unit = {u: {views: {wide: [aw, a1, a2]}}, 'f:B': {views: {wide: [b2, b1]}}};
  assert.deepStrictEqual(
    app.mimPics(m, aw, 'u').map(p => p.f),
    ['a1', 'b2'],
    'a regional species: its photo from near Dauin, the photo answered (Philippines) set aside'
  );
  assert.deepStrictEqual(
    app.mimPics({...m, ra: false}, aw, 'u').map(p => p.f),
    ['a2', 'b1'],
    'any region: the two with the same colour loss'
  );
});

test('each photo of a card enlarges in the one viewer, above the card', () => {
  const p = ph('p1', 'male', 'p1g0sl1p', 5, {a: '(c) A, some rights reserved (CC BY)'}),
    html = app.cardFig(p, 1, 'Male', 'Male');
  assert.match(html, /<button type="button" class="zoom" data-z="1" aria-label="Enlarge photo: Male">/);
  assert.match(html, /srcset="img\/p1-s\.webp 480w, img\/p1-m\.webp 960w"/);
  assert.match(html, /class="zic"/, 'the enlarge mark');
  // cardZoom binds every [data-z] button of the card to zoom(list, place, {above: true})
  const bs = [0, 1].map(i => ({dataset: {z: String(i)}})),
    d = {querySelectorAll: s => (s === '[data-z]' ? bs : [])},
    list = [p, ph('p2', 'female', 'p1g0sl1p', 5)];
  calls.length = 0;
  app.cardZoom(d, list);
  bs[1].onclick();
  assert.deepStrictEqual(calls.slice(-1)[0].slice(0, 3), ['zoom', list, 1]);
  assert.strictEqual(calls.slice(-1)[0][3].above, true);
  assert.ok(
    calls.some(c => c[0] === 'tip'),
    'counted as an enlarged photo for the tips'
  );
});
