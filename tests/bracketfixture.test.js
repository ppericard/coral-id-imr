require('./slot.js').testGuard();
// The bracket test's frozen data holds the id scheme (REE-256; tools/bracket_fixture.js --respell): every file it respelt
// turns back, key for key, into the file that was frozen before (the manifest's `was`), nothing of it left in a spelling
// before the scheme, and the units its made-up player has met are ids of the scheme. Only the fixture and core.js are read.
// A fixture frozen again from a tree whose files hold the scheme has no `was`: only the second and third tests then apply.
const test = require('node:test'),
  assert = require('node:assert'),
  crypto = require('crypto'),
  fs = require('fs');
const C = require('../core.js'),
  BF = require('../tools/bracket_fixture.js');

const MAN = JSON.parse(fs.readFileSync(BF.MANIFEST, 'utf8')),
  sha = s => crypto.createHash('sha256').update(s).digest('hex'),
  value = f => JSON.parse(BF.frozenText(MAN, f));

test('each respelt file turns back, one to one, into the value it had before: no key lost, no value changed but its spelling', t => {
  if (!MAN.was) return t.skip('frozen again from files that hold the scheme');
  assert.deepStrictEqual(Object.keys(MAN.was).sort(), ['curation.json', 'data.json', 'fish.json'], 'the files with units idsOfFile moves');
  for (const f of Object.keys(MAN.was)) assert.strictEqual(sha(JSON.stringify(BF.back(f, value(f)))), MAN.was[f], `${f} as it was`);
});

test('the frozen files hold the scheme: reading them as the app does moves no unit, and every genus of data.json is a unit of it with its name', () => {
  for (const f of Object.keys(MAN.files)) assert.deepStrictEqual(C.idsOfFile(value(f), f, true), value(f), f);
  const d = value('data.json');
  for (const G of [d.gen, d.x.gen]) {
    const ks = Object.keys(G);
    assert.ok(ks.length > 5, 'genera');
    for (const k of ks) {
      const p = C.idParts(k);
      assert.ok(p && p.subject === 'coral' && p.rank === 'genus' && G[k].name === p.key, k);
    }
  }
  const fish = value('fish.json');
  for (const x of [...fish.families, ...fish.genera]) assert.strictEqual((C.idParts(x.id) || {}).subject, 'fish', x.id);
});

test('the units met are ids of the scheme, of the world they are met in', () => {
  for (const s of ['coral', 'fish']) {
    assert.strictEqual(MAN.met[s].length, BF.MET);
    for (const n of MAN.met[s]) assert.strictEqual((C.idParts(n) || {}).subject, s, n);
  }
});

test('--respell refuses a fixture that is respelt already', t => {
  if (!MAN.was) return t.skip('frozen again from files that hold the scheme');
  assert.throws(() => BF.respell(), /respelt already/);
});
