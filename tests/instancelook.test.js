'use strict';
require('./slot.js').testGuard();
// A look-alike pair the instance's layer declares (tools/instances/imr/fish.json look, built into fish.json families
// look and lsrc by tools/build_fish.py) reaches the app's look-alike code (model.js isLook over app.js treeGenera's
// units) and the sheet's replay units (core.js treeReplayGen), and its rules version replays every player
// (docs/rules/sheet.md D5, the look-alike pairs line). The Flounders and the Soles: REE-514.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  {load} = require('./load.js');
const C = require('../core.js');
const ROOT = path.join(__dirname, '..'),
  json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const F = json('fish.json'),
  PH = json('fish-photos.json'),
  GM = C.treeGameRead(json('fish-game.json')),
  FISH = C.subjectOf('fish');

test("the Flounders and the Soles: a look-alike pair in the app's look-alike code, both ways, with both sources", () => {
  let X = null;
  const {app} = load(['app.js', 'model.js'], {stubs: {SUBJ: FISH, GX: n => X.gen[n]}});
  X = app.treeGenera(C.treeGen(F, C.treePhotos(PH.photos, GM.photos, null), PH.sheet), F);
  assert.ok(app.isLook('f:Flounders', 'f:Soles') && app.isLook('f:Soles', 'f:Flounders'), 'declared both ways');
  assert.ok(!app.isLook('f:Flounders', 'f:Lizardfishes'), 'another family of the same circle is not declared');
  const by = Object.fromEntries(F.families.map(f => [f.id, f]));
  for (const [a, b] of [
    ['f:Flounders', 'f:Soles'],
    ['f:Soles', 'f:Flounders']
  ]) {
    assert.match(by[a].lsrc[b], /Pierre, 2026-12-11 and 2026-12-12/, `${a} → ${b}: the content editor's words`);
    assert.match(by[a].lsrc[b], /FAO species identification guide.*Soleidae/, `${a} → ${b}: the public source`);
  }
});

test("the pair reaches the sheet's replay units, and a rules version replays every player for it", () => {
  const G = C.treeReplayGen(F);
  assert.ok(G['f:Flounders'].look.includes('f:Soles') && G['f:Soles'].look.includes('f:Flounders'));
  // the same file without the pair: the replay's units differ, so the replay must be asked again (a rules version)
  const bare = JSON.parse(JSON.stringify(F));
  bare.families.forEach(f => {
    if (f.id === 'f:Flounders' || f.id === 'f:Soles') {
      f.look = (f.look || []).filter(([o]) => o !== 'f:Flounders' && o !== 'f:Soles');
      delete f.lsrc;
    }
  });
  assert.ok(!C.treeReplayGen(bare)['f:Flounders'].look.includes('f:Soles'));
  const L = C.rvsOf('fish'),
    e = L.find(x => /REE-514/.test(x.why)),
    prev = L[L.indexOf(e) - 1];
  assert.ok(e && prev && e.v === prev.v + 1, 'the next fish rules version');
  assert.strictEqual(e.msg, null, 'no card (rule D6)');
  assert.ok(!('state' in e) && C.rvState('fish', e.v) === C.rvState('fish', prev.v), 'the state as before');
  assert.strictEqual(C.stateSv('fish', e.v), C.stateSv('fish', prev.v), 'the same served model');
});
