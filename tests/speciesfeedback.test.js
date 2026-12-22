'use strict';
require('./slot.js').testGuard();
// The warning on a miss and the card of a unit's species side by side (docs/decisions/2026-12-14-species-warning-and-card.md):
// quiz.js fbLine (the warning replaces the decisive line on a miss on a photo of a species marked w in the unit's
// tax.spp), sppCardFor and sppSeen (when the card is due), sppShow (its photos) and the sheet's species box (learn.js
// viewGenus), run from the real files on made-up units.
// node --test tests/speciesfeedback.test.js
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const {load} = require('./load.js');

// Two units: Alpha (two species, the tips describe Alpha one; Alpha two is marked w) and Beta (two species, none marked).
const photo = (f, t) => ({f, t});
const GEN = {
  Alpha: {
    qt: ['Long tentacles'],
    tl: 'ID tips (IMR)',
    views: {wide: [photo('a-1', 'Alpha one'), photo('a-2', 'Alpha two')], medium: [], macro: []},
    tax: {
      spp: {
        h: 'Two species',
        l: [
          {n: 'Alpha one', t: 'Very long tentacles.', s: [['A made-up paper', 'fig. 1']], p: 'a-1'},
          {n: 'Alpha two', t: 'Shorter tentacles.', s: [['A made-up paper', 'fig. 2']], p: 'a-2', w: 1}
        ]
      }
    }
  },
  Beta: {
    qt: ['Round'],
    tl: 'ID tips (IMR)',
    views: {wide: [photo('b-1', 'Beta one'), photo('b-2', 'Beta two')], medium: [], macro: []},
    tax: {
      spp: {
        h: 'Two species',
        l: [
          {n: 'Beta one', t: 'One.', s: [['A made-up paper', 'p. 1']], p: 'b-1'},
          {n: 'Beta two', t: 'Two.', s: [['A made-up paper', 'p. 2']], p: 'b-2'}
        ]
      }
    }
  },
  Gamma: {qt: ['Flat'], tl: 'ID tips (IMR)', views: {wide: [], medium: [], macro: []}}
};
const told = new Set();
// shown: the last card; ready: sync.js noticesReady, the visit's first sync over; sheet: the parts of the last sheet.
let shown = null,
  ready = true,
  sheet = null;
// The files as the page serves them, over these units; a photo's taxon is app.js coralTaxon's own (its two-word name, within
// the unit asked).
const {app} = load(['app.js', 'idtips.js', 'sync.js', 'model.js', 'quiz.js', 'learn.js'], {
  stubs: {
    GX: n => GEN[n],
    uname: n => `<u>${n}</u>`,
    unameT: n => n,
    hr: x => '#' + x,
    sheetTab: () => ' target="_blank"',
    toldHas: t => told.has(t),
    gloss: s => s,
    glossAll: L => L,
    tipsLabel: g => g.tl,
    pairText: () => null,
    route: () => {},
    noticesReady: () => ready,
    cardShow: o => ((shown = o), {querySelectorAll: () => []}),
    img: p => `img/${p.f}.webp`,
    srcset: p => `img/${p.f}.webp 480w`,
    credit: p => p.f,
    ZOOMI: '',
    sizesFor: () => '100px',
    // the corals' sheet (learn.js viewGenus): what it hands the frame, its hero holding the species box
    DATA: {key: [], gen: {}, x: {}, spell: {}},
    cover: () => null,
    sheetPage: () => {},
    sheetBody: (kind, parts) => ((sheet = parts), ''),
    plainLine: () => '',
    rootLine: () => ''
  }
});
const tx = sci => ({id: sci, sci, common: '', now: '', rank: 'species'});
const fbLine = (...a) => app.fbLine(...a);

test('a miss on a photo of the species the tips do not describe: the warning replaces the decisive line, with the link and the sources', () => {
  const h = fbLine('Alpha', 'Beta', false, [], null, tx('Alpha two'));
  assert.match(
    h,
    /^<p class="vs fbline fbwarn"><b>Careful: <u>Alpha<\/u> has two species that look different\.<\/b> This is <i>A\. two<\/i>\. Shorter tentacles\. /
  );
  assert.match(h, /<a class="linkish" href="#sheet-Alpha" target="_blank">See both on its sheet ›<\/a>/);
  assert.match(h, /<small class="esrc">\(A made-up paper, fig\. 2\)<\/small><\/p>$/);
  assert.ok(!h.includes('Long tentacles'), 'the first tip it replaces is not said');
  // "I don't know" is a miss too
  assert.match(fbLine('Alpha', '', false, [], null, tx('Alpha two')), /fbwarn/);
});

test('no warning on a right answer, on the species the tips describe, on a unit with none marked, or with no sure species', () => {
  const tipLine = fbLine('Alpha', 'Beta', false, [], null, null);
  assert.match(tipLine, /<u>Alpha<\/u>: Long tentacles/);
  assert.strictEqual(fbLine('Alpha', 'Alpha', true, [], null, tx('Alpha two')), fbLine('Alpha', 'Alpha', true, [], null, null), 'right');
  assert.strictEqual(fbLine('Alpha', 'Beta', false, [], null, tx('Alpha one')), tipLine, 'the species the tips describe');
  assert.match(fbLine('Beta', 'Alpha', false, [], null, tx('Beta two')), /<u>Beta<\/u>: Round/, 'no row marked w');
  assert.strictEqual(fbLine('Gamma', 'Alpha', false, [], null, tx('Gamma one')).includes('fbwarn'), false, 'no box');
});

test('the card is due on a miss’s photo of a marked species, once per account, and only with two photos to show', () => {
  const L = n => [{n, p: GEN.Alpha.views.wide[1]}],
    due = n => JSON.parse(JSON.stringify(app.sppCardFor(L(n), app.sppSeen)));
  assert.deepStrictEqual(due('Alpha'), {n: 'Alpha', p: GEN.Alpha.views.wide[1]});
  // the species the tips describe, another unit, a photo with no sure species, no photo: none
  assert.strictEqual(app.sppCardFor([{n: 'Alpha', p: GEN.Alpha.views.wide[0]}], app.sppSeen), null);
  assert.strictEqual(app.sppCardFor([{n: 'Beta', p: GEN.Beta.views.wide[1]}], app.sppSeen), null);
  assert.strictEqual(app.sppCardFor([{n: 'Alpha', p: photo('x', '')}], app.sppSeen), null);
  assert.strictEqual(app.sppCardFor([], app.sppSeen), null);
  // seen on this device, or told on another device of the account: not again, for any unit (once per account)
  const key = app.subjDev(app.SUBJ.id, 'spp');
  assert.ok(!app.sppSeen());
  app.store.set(key, 1234);
  assert.ok(app.sppSeen());
  assert.strictEqual(due('Alpha'), null);
  app.store.set(key, null);
  told.add(app.sppTok());
  assert.ok(app.sppSeen());
  assert.strictEqual(due('Alpha'), null);
  assert.strictEqual(app.sppTok(), `spp:${app.SUBJ.id}`);
  told.clear();
  // one of the two photos gone from the unit (curation): no card, the warning line alone
  const was = GEN.Alpha;
  GEN.Alpha = {...was, views: {wide: [was.views.wide[1]], medium: [], macro: []}};
  assert.strictEqual(due('Alpha'), null);
  assert.ok(fbLine('Alpha', 'Beta', false, [], null, tx('Alpha two')).includes('fbwarn'));
  GEN.Alpha = was;
});

test('no unit or subject is named by the warning or the card: they read the unit’s record (rule S1)', () => {
  const code = ['quiz.js', 'idtips.js']
    .map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'))
    .join('\n')
    .replace(/\/\/.*$/gm, '');
  assert.ok(!/Heliofungia|fralinae|actiniformis/.test(code), 'no genus named');
});

// The photos of the card sppShow draws for a miss on photo p of unit n, in its order; null with no card.
const cardPhotos = (n, p) => {
  shown = null;
  app.sppShow({n, p}, false);
  return shown && [...shown.body.matchAll(/data-f="([^"]+)"/g)].map(m => m[1]);
};
// The box of a unit's two species, the second marked w: name the unit's, one and two the rows' own photos.
const box = (name, one, two) => ({
  spp: {
    h: 'Two species',
    l: [
      {n: `${name} one`, t: 'One.', s: [['A made-up paper', 'p. 1']], p: one},
      {n: `${name} two`, t: 'Two.', s: [['A made-up paper', 'p. 2']], p: two, w: 1}
    ]
  }
});

test('the card’s photos compare (rule P8): not the row’s own photo when another of its species compares better', () => {
  const blue = {...photo('d-ref', 'Delta one'), e: 2, jt: 'p1g3sl1p'},
    clear = {...photo('d-clear', 'Delta one'), e: 5, jt: 'p1g0sl1p'},
    two = {...photo('d-two', 'Delta two'), e: 5, jt: 'p1g0sl1p'};
  GEN.Delta = {views: {wide: [blue, two], medium: [], macro: []}, more: {wide: [clear]}, tax: box('Delta', 'd-ref', 'd-two')};
  assert.deepStrictEqual(cardPhotos('Delta', two), ['d-clear', 'd-two']);
});

test('photos with no tags: the one missed is on the card, beside the other species in its view; never a multi or watermarked one', () => {
  const wide = photo('e-wide', 'Echo one'),
    macro = photo('e-macro', 'Echo one'),
    missed = photo('e-missed', 'Echo two'),
    first = photo('e-first', 'Echo two');
  GEN.Echo = {
    views: {wide: [wide, first], medium: [], macro: [missed, macro]},
    more: {macro: [{...photo('e-multi', 'Echo one'), multi: 1}]},
    tax: box('Echo', 'e-wide', 'e-first')
  };
  assert.deepStrictEqual(cardPhotos('Echo', missed), ['e-macro', 'e-missed']);
  assert.deepStrictEqual(cardPhotos('Echo', first), ['e-wide', 'e-first']);
  // a photo of several corals or with a watermark is no example (rule P3): no card when a species has no other
  GEN.Echo = {...GEN.Echo, views: {wide: [{...wide, jt: 'p1g0sl1wp'}], medium: [], macro: [missed]}};
  assert.strictEqual(app.sppCardFor([{n: 'Echo', p: missed}], app.sppSeen), null);
});

test('the card waits for the visit’s first sync, and checks it again at Next', () => {
  const L = [{n: 'Alpha', p: GEN.Alpha.views.wide[1]}],
    nb = {onclick: app.route};
  ready = false;
  assert.strictEqual(app.sppCardFor(L, app.sppSeen), null, 'another device’s mark may not be here yet');
  assert.strictEqual(app.sppArm(nb, 'quiz', L, false, true), false);
  ready = true;
  assert.strictEqual(app.sppArm(nb, 'quiz', L, false, true), true);
  ready = false;
  shown = null;
  nb.onclick();
  assert.strictEqual(shown, null);
  ready = true;
});

test('the sheet’s species box and the card find a photo outside the views (g.more, keyed by view)', () => {
  const one = photo('f-one', 'Foxtrot one'),
    two = photo('f-two', 'Foxtrot two');
  GEN.Foxtrot = {
    name: 'Foxtrot',
    look: [],
    crit: [],
    pages: [1],
    views: {wide: [one], medium: [], macro: []},
    more: {macro: [two]},
    tax: box('Foxtrot', 'f-one', 'f-two')
  };
  app.viewGenus('Foxtrot');
  assert.match(sheet.hero(), /<button type="button" class="zoom" data-z="1" aria-label="Enlarge photo: Foxtrot, Foxtrot two">/);
  assert.deepStrictEqual(cardPhotos('Foxtrot', two), ['f-one', 'f-two']);
});

test('sppWarnRow: only the species marked w, found by the photo’s name or the name it has now', () => {
  const g = GEN.Alpha;
  assert.strictEqual(app.sppWarnRow(g, {sci: 'Alpha two', now: ''}).p, 'a-2');
  assert.strictEqual(app.sppWarnRow(g, {sci: 'Alpha old', now: 'Alpha two'}).p, 'a-2', 'by its name now');
  assert.strictEqual(app.sppWarnRow(g, {sci: 'Alpha one', now: ''}), null, 'the species the tips describe: no warning');
  assert.strictEqual(app.sppWarnRow(g, {sci: 'Beta one'}), null, 'a species of no row');
  assert.strictEqual(app.sppWarnRow(g, null), null, 'a photo with no sure species');
  assert.strictEqual(app.sppWarnRow(GEN.Gamma, {sci: 'Gamma one'}), null, 'a unit with no box');
  assert.strictEqual(app.sppRows(g).length, 2);
});

test('sppWarnLine: the species’ text escaped, its name short, its sources named and not linked', () => {
  const row = {n: 'Alpha two', t: 'Short <tentacles>.', s: [['A made-up paper', 'p. 1', 'https://papers.invalid/p']]},
    h = app.sppWarnLine('<i>Alpha</i>', GEN.Alpha, row, '#sheet-Alpha', ' target="_blank"');
  assert.match(h, /This is <i>A\. two<\/i>\. Short &lt;tentacles&gt;\. /);
  assert.match(h, /<small class="esrc">\(A made-up paper, p\. 1\)<\/small><\/p>$/);
  // the sheet's box has the sources' addresses: the line's one link is the sheet's
  assert.deepStrictEqual(
    [...h.matchAll(/href="([^"]*)"/g)].map(m => m[1]),
    ['#sheet-Alpha']
  );
});

test('the real data: Heliofungia warns on H. fralinae only', () => {
  const g = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data.json'), 'utf8')).gen.Heliofungia;
  assert.deepStrictEqual(
    app
      .sppRows(g)
      .map(x => `${x.n} ${x.w || 0}`)
      .join('; '),
    'Heliofungia actiniformis 0; Heliofungia fralinae 1'
  );
  assert.ok(app.sppWarnRow(g, {sci: 'Heliofungia fralinae'}) && !app.sppWarnRow(g, {sci: 'Heliofungia actiniformis'}));
});
