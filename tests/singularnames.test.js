'use strict';
require('./slot.js').testGuard();
// A fish family's singular (REE-490; fish.json families sing, tools/build_fish.py family_singular): the key's labels are
// plurals (Puffers), so a sentence that puts one unit's name in it says the singular ("Find the Puffer", "Yes, it's a
// Puffer"), a label that names two groups (Tunas & Mackerels) has none and the sentence is worded around it, and a typed
// singular is an exact answer, never "not quite: it's spelled Barracudas". Run from the real files on the real fish.json:
// core.js unitSay and treeTypeNames, app.js unameOne / unameArt, quiz.js findAsk, typeStep and fbBody.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const {load} = require('./load.js');

const F = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fish.json'), 'utf8'));
const X = C.treeGen(F, {}, {});
const FISH = C.subjectOf('fish');
const NAMES = C.treeTypeNames(X.gen, FISH.typeDrop, C.treeNameIndex(F));
const FAM = F.families.map(f => f.id);

// The files as the page serves them, over the fish units; the families' records are treeGen's own.
const {app} = load(['app.js', 'idtips.js', 'sync.js', 'model.js', 'quiz.js'], {
  // fbLine, tipsList: the decisive line and the tips are another test's (tests/fbsheet.test.js); the verdict above them is this one's
  stubs: {GX: n => X.gen[n], unitsNamed: () => true, SUBJ: FISH, fbLine: () => '', tipsList: () => ''}
});

test('the build gives every family a singular, or none where its label names two groups', () => {
  assert.ok(FAM.length > 60);
  for (const f of F.families) {
    assert.ok('sing' in f, `${f.id}: sing`);
    if (f.sing === null) assert.ok(/ & /.test(f.name), `${f.name}: no singular only for a label naming two groups`);
    else assert.ok(f.sing && f.sing.length >= 3, `${f.name}: ${f.sing}`);
  }
  const by = Object.fromEntries(F.families.map(f => [f.name, f.sing]));
  assert.deepStrictEqual(
    [by.Puffers, by.Filefishes, by.Barracudas, by.Gobies, by.Wrasses, by['Garden Eels'], by.Anthias, by.Sweetlips, by['Moorish Idol']],
    ['Puffer', 'Filefish', 'Barracuda', 'Goby', 'Wrasse', 'Garden Eel', 'Anthias', 'Sweetlips', 'Moorish Idol']
  );
  assert.strictEqual(by['Tunas & Mackerels'], null);
});

test('Find the X says the singular: "Find the Puffer", never "Find the Puffers"', () => {
  assert.strictEqual(app.findAsk('f:Puffers'), 'Find the Puffer');
  assert.strictEqual(app.findAsk('f:Filefishes'), 'Find the Filefish');
  assert.strictEqual(app.findAsk('f:GardenEels'), 'Find the Garden Eel');
  assert.strictEqual(app.findAsk('f:Anthias'), 'Find the Anthias');
  for (const f of F.families.filter(f => f.sing)) assert.strictEqual(app.findAsk(f.id), `Find the ${f.sing}`, f.id);
  // the kept question is built from the same words
  assert.strictEqual(app.QPROMPT.find('f:Puffers'), 'Find the Puffer');
});

test('a label with no singular is worded around: one of the Tunas & Mackerels, no name invented', () => {
  // (the prompt is HTML, as the others are: the ampersand escaped)
  assert.strictEqual(app.findAsk('f:TunasMackerels'), 'Find one of the Tunas &amp; Mackerels');
  assert.strictEqual(app.unameArt('f:TunasMackerels'), 'one of the ');
  assert.strictEqual(app.unameOne('f:TunasMackerels'), 'Tunas &amp; Mackerels');
});

test('a unit whose name is no plural is said as it was (a genus, a species): one code path for every subject', () => {
  const say = (rec, id, named) => C.unitSay(rec, id, named);
  assert.deepStrictEqual(say({name: 'Acropora'}, 'Acropora', false), {text: 'Acropora', plain: false, how: 'name'});
  assert.strictEqual(say({name: 'Yellowtail barracuda', rank: 'species', sci: 'Sphyraena flavicauda'}, 's:s1', true).how, 'name');
  assert.strictEqual(say({name: 'Chromis', rank: 'genus'}, 'g:Chromis', true).text, 'Chromis');
  assert.strictEqual(C.unitSayArt(say({name: 'Chromis', rank: 'genus'}, 'g:Chromis', true)), '');
  assert.strictEqual(C.unitSayArt(C.unitSay({name: 'Puffers', sing: 'Puffer'}, 'f:Puffers', true)), 'a ');
  assert.strictEqual(C.unitSayArt(C.unitSay({name: 'Anthias', sing: 'Anthias'}, 'f:Anthias', true)), 'an ');
});

test('the feedback says "it\'s a Puffer", "it\'s an Anthias", "it\'s one of the Tunas & Mackerels"', () => {
  const verdict = id => {
    const h = app.fbBody(id, id, true, false, false, [], '', null, null, [], '', null);
    // the words of the verdict line, its inline tags left out
    return /<h3 class="ok cheer"><span class="v">✓ Yes,<\/span> (.*?)<\/h3>/
      .exec(h)[1]
      .split(/<[^>]*>/)
      .join('');
  };
  assert.match(verdict('f:Puffers'), /^it's a Puffer(?!s)/);
  assert.match(verdict('f:Anthias'), /^it's an Anthias/);
  assert.match(verdict('f:TunasMackerels'), /^it's one of the Tunas &amp; Mackerels/);
});

test('a typed singular is an exact answer: "Barracuda" is the Barracudas, with no "not quite"', () => {
  const read = text => C.typeMatchIn(NAMES, text, C.typeNormAll);
  for (const f of F.families.filter(f => f.sing)) {
    for (const text of [f.sing, f.sing.toLowerCase(), f.name]) {
      const m = read(text);
      assert.strictEqual(C.typeVerdict(m, f.id), 'exact', `${text} typed for ${f.id}: ${JSON.stringify(m)}`);
      assert.strictEqual(app.typeStep(m, text, {r: 0, text}, f.id), null, `${text}: no spelling step`);
    }
  }
  // Pierre's case: the singular typed on the barracudas' photo
  assert.strictEqual(C.typeVerdict(read('Barracuda'), 'f:Barracudas'), 'exact');
  // a slip of it is still the close reading it was (right unit, the spelling asked once)
  assert.strictEqual(C.typeVerdict(read('baracuda'), 'f:Barracudas'), 'close');
  // and it is no answer for another family
  assert.strictEqual(C.typeVerdict(read('Barracuda'), 'f:Puffers'), 'other');
});
