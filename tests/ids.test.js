require('./slot.js').testGuard();
// core/ids.js: a unit id built from its three parts (idOf, the inverse of idParts) and its path form (idPath, idOfPath),
// over every id the registry holds (data/units.json) and each part that breaks the grammar (REE-256). core.js does not
// export them yet, so the part runs through the shared loader, on the core's exports.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const {SUBJECTS, ID_RANKS, idParts} = require('../core.js'),
  {app} = require('./load.js').load(['core/ids.js']),
  {idOf, idPath, idOfPath} = app;

const UNITS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'units.json'), 'utf8')).units.map(u => u.id);

test('idOf builds back every id of the registry from its parts, and the path form reads back to it', () => {
  assert.ok(UNITS.length > 2000, 'the registry is read: ' + UNITS.length);
  for (const id of UNITS) {
    const p = idParts(id);
    assert.ok(p, id);
    assert.strictEqual(idOf(p.subject, p.rank, p.key), id);
    assert.strictEqual(idPath(id), `${p.subject}/${p.rank}/${p.key}`);
    assert.strictEqual(idOfPath(idPath(id)), id);
  }
  // every subject and every rank word can be minted
  for (const S of SUBJECTS) for (const r of Object.values(ID_RANKS)) assert.strictEqual(idOf(S.id, r, 'Ab1'), `${S.id}:${r}:Ab1`);
});

test('idOf refuses each part that breaks the grammar, and names it', () => {
  const bad = [
    [['reef', 'genus', 'Acropora'], /the subject/],
    [['Coral', 'genus', 'Acropora'], /the subject/],
    [[undefined, 'genus', 'Acropora'], /the subject/],
    [['coral', 'sci', 'Acropora'], /the rank/],
    [['coral', 'Genus', 'Acropora'], /the rank/],
    [['coral', null, 'Acropora'], /the rank/],
    [['coral', 'genus', ''], /the Key/],
    [['coral', 'genus', '1abc'], /the Key/],
    [['coral', 'genus', 'Acro pora'], /the Key/],
    [['coral', 'genus', 'Acro:pora'], /the Key/],
    [['fish', 'species', 's:s091'], /the Key/],
    [['fish', 'species', 'x'.repeat(41)], /the Key/],
    [['seaslug', 'sciname', 119434], /the Key/],
    [['seaslug', 'sciname', undefined], /the Key/]
  ];
  for (const [args, why] of bad) assert.throws(() => idOf(...args), why, JSON.stringify(args));
  assert.strictEqual(idOf('fish', 'species', 'x'.repeat(40)), 'fish:species:' + 'x'.repeat(40));
});

test('the path form gives null for anything that is not one id', () => {
  for (const x of ['Acropora', 'f:Damselfishes', 'coral:genus:', 'reef:genus:Acropora', '', null, 3])
    assert.strictEqual(idPath(x), null, x);
  for (const x of [
    'coral:genus:Acropora',
    'coral/genus',
    'coral/genus/Acropora/x',
    'judging/coral/genus/Acropora',
    'coral/genus/Acropora.json',
    'coral/genus/Acro:pora',
    '/coral/genus/Acropora',
    'reef/genus/Acropora',
    '',
    null
  ])
    assert.strictEqual(idOfPath(x), null, x);
});
