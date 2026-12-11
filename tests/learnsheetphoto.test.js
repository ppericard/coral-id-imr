require('./slot.js').testGuard();
// The photo a Learn list card shows is the first photo of the sheet it opens, enlargeable there (Pierre, 2026-11-20 06:02,
// «la photo doit être un lien. Vers la fiche»), for every subject: the family sheet's hero and the genus sheet's hero are
// listPhoto (learn.js), the card's own photo (app.js cover).
// node --test tests/learnsheetphoto.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const block = require('./block.js');

const learn = fs.readFileSync(path.join(__dirname, '..', 'learn.js'), 'utf8');

test('listPhoto is the photo the list card shows, null when the id is not a list unit', () => {
  const GEN = {fam1: {coverP: {f: 'list.jpg'}}, 'g:x': {}};
  const ctx = {GX: n => GEN[n], cover: g => g.coverP || {f: 'default.jpg'}};
  vm.createContext(ctx);
  vm.runInContext(
    block(learn, 'const listPhoto = id => {', '\n/* ---------- Fish sheets', {file: 'learn.js'}) + '\nthis.listPhoto = listPhoto;',
    ctx
  );
  assert.deepStrictEqual(ctx.listPhoto('fam1'), {f: 'list.jpg'});
  assert.deepStrictEqual(ctx.listPhoto('g:x'), {f: 'default.jpg'});
  assert.strictEqual(ctx.listPhoto('nobody'), null);
});
