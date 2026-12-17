'use strict';
require('./slot.js').testGuard();
// The warning on a miss and the card of a unit's species side by side (docs/decisions/2026-12-14-species-warning-and-card.md):
// quiz.js fbLine (the warning replaces the decisive line on a miss on a photo of a species marked w in the unit's
// tax.spp), sppCardFor and sppSeen (when the card is due), run from the real files on made-up units.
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
// The files as the page serves them, over these units; a photo's taxon is app.js coralTaxon's own (its two-word name, within
// the unit asked).
const {app} = load(['app.js', 'idtips.js', 'sync.js', 'model.js', 'quiz.js'], {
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
    pairText: () => null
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
  assert.deepStrictEqual(due('Alpha'), {n: 'Alpha'});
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
