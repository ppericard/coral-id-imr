require('./slot.js').testGuard();
// The fish sheets (docs/reviews/2026-11-05-fish-sheets-study.md, option B): their addresses in the
// words on screen (core.js SUBJECTS sheets, routeOut, routeIn), a sheet id in its one spelling (sheetIdOf: an old unit id
// renamed since), and the sheet each family, genus or species opens (treeSheets go) on the real fish.json.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const F = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fish.json'), 'utf8'));
const FISH = C.SUBJECTS.find(s => s.sheets),
  CORAL = C.SUBJECTS.find(s => s.id === 'coral');

test('a fish sheet address names its rank: family, genus or species, and back', () => {
  const P = [
    ['sheet-f:Damselfishes', 'fish/learn/family/Damselfishes'],
    ['sheet-f:CoralBreams', 'fish/learn/family/CoralBreams'],
    ['sheet-g:Chromis', 'fish/learn/genus/Chromis'],
    ['sheet-s:Chromis ternatensis', 'fish/learn/species/Chromis%20ternatensis']
  ];
  // (the address keeps the ids before the scheme; the page key it opens holds the unit in the scheme, REE-256 step 6b)
  for (const [k, h] of P) {
    assert.strictEqual(C.routeOut(k, FISH), h, k);
    const r = C.routeIn('#' + h),
      want = 'sheet-' + C.unitIn(FISH, k.slice(6));
    assert.deepStrictEqual([r.S, r.key], [FISH, want], h);
    assert.strictEqual(C.routeOut(want, FISH), h, 'a key in the scheme gives the same address');
  }
  // The corals' genus sheet is under the corals' prefix; a fish word means nothing without the fish prefix, nor a coral
  // word with it, and the corals' old address, with no prefix, names no sheet.
  // (the corals' page key holds the unit in the scheme since step 6c; the address keeps the name)
  assert.strictEqual(C.routeOut('sheet-coral:genus:Acropora', CORAL), 'coral/learn/genus/Acropora');
  assert.strictEqual(C.routeIn('#coral/learn/genus/Acropora').key, 'sheet-coral:genus:Acropora');
  assert.strictEqual(C.routeIn('#learn/genus/Acropora').key, null);
  assert.strictEqual(C.routeIn('#learn/family/Damselfishes').key, null);
  assert.strictEqual(C.routeIn('#coral/learn/family/Damselfishes').key, null);
  assert.strictEqual(C.routeIn('#fish/learn/genera').key, null);
  assert.ok(FISH.pages.includes('sheet'));
});

test('sheetIdOf: a sheet id in its one spelling; an id with no sheet prefix is no fish sheet', () => {
  // (in the id scheme since step 6b of REE-256: the unit's id, whichever form it is told in)
  assert.strictEqual(C.sheetIdOf(FISH, 'f:Damselfishes'), 'fish:family:Damselfishes');
  assert.strictEqual(C.sheetIdOf(FISH, 'fish:family:Damselfishes'), 'fish:family:Damselfishes');
  assert.strictEqual(C.sheetIdOf(FISH, 't01'), 'fish:family:Damselfishes', 'an IMR entry id renamed into its family');
  assert.strictEqual(C.sheetIdOf(FISH, 'g:Chromis'), 'fish:genus:Chromis');
  assert.strictEqual(C.sheetIdOf(FISH, 's:Chromis ternatensis'), 's:Chromis ternatensis');
  assert.strictEqual(C.sheetIdOf(FISH, 'Acropora'), null);
  assert.strictEqual(C.sheetIdOf(FISH, 'f:'), null);
  assert.strictEqual(C.sheetIdOf(CORAL, 'Acropora'), 'Acropora', 'the corals: any name is a genus sheet');
});

test('treeSheets: option B, every family, genus and species reaches a sheet', () => {
  const T = C.treeSheets(F);
  assert.strictEqual(Object.keys(T.fam).length, F.families.length);
  assert.strictEqual(T.order.length, F.families.length);
  // The key's order: the group numbers rise, a family with no group last.
  const g = T.order.map(id => T.fam[id].group || 99);
  assert.deepStrictEqual(
    g,
    [...g].sort((a, b) => a - b)
  );
  // A family opens its own sheet.
  assert.strictEqual(T.go('f:Damselfishes'), 'f:Damselfishes');
  // A genus with several species in a family of several genera opens its page.
  assert.strictEqual(T.go('g:Chromis'), 'g:Chromis');
  // A genus with one species opens that species' sheet: Zanclus, Pygoplites.
  assert.strictEqual(T.go('g:Zanclus'), 's:Zanclus cornutus');
  assert.strictEqual(T.go('g:Pygoplites'), 's:Pygoplites diacanthus');
  // The only genus of a family with several species has no page: the family sheet (the study's recommendation).
  assert.strictEqual(T.go('g:Platax'), 'f:Spadefishes');
  // A species by its id or its sheet id; unknown ids reach nothing.
  assert.strictEqual(T.go('s091'), 's:Chromis ternatensis');
  assert.strictEqual(T.go('s:Chromis ternatensis'), 's:Chromis ternatensis');
  assert.strictEqual(T.spOf('s:Chromis ternatensis').id, 's091');
  for (const x of ['f:Nope', 'g:Nope', 's:Nope', 't01', '']) assert.strictEqual(T.go(x), null, x);
  // Every species of a family is a species of the tree, and every genus reaches a sheet.
  for (const f of F.families) {
    f.species.forEach(id => assert.ok(T.sp[id], `${f.id}: ${id}`));
    f.genera.forEach(id => assert.ok(T.go(id), id));
  }
  // Species left out of the game have no sheet.
  const out = F.species.find(s => s.out);
  if (out) assert.strictEqual(T.go(out.id), null, out.id);
});

test('the family sheets lines (tools/fish_sheets.json): families of fish.json, each line sourced, built into fish.json', () => {
  const S = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools', 'fish_sheets.json'), 'utf8')).families,
    by = Object.fromEntries(F.families.map(f => [f.id, f]));
  assert.ok(Object.keys(S).length >= 28, 'every circle-1 family');
  for (const [id, x] of Object.entries(S)) {
    assert.ok(by[id], `${id}: not a family of fish.json`);
    assert.ok((x.marks || []).length + (x.life || []).length, `${id}: no line`);
    assert.ok((x.src || []).length && x.src.every(s => s.t && /^https:\/\//.test(s.u)), `${id}: every family lists its sources`);
    Object.keys(x.apart || {}).forEach(o => assert.ok(by[o] && o !== id, `${id}: apart ${o}`));
    [...(x.marks || []), ...(x.life || []), ...Object.values(x.apart || {})].forEach(t =>
      assert.ok(typeof t === 'string' && t.length && t.length <= 160 && !/\s$/.test(t), `${id}: ${t}`)
    );
    // built into fish.json as they are (python3 tools/build_fish.py --regroup)
    assert.deepStrictEqual(by[id].marks || [], x.marks || [], `${id} marks in fish.json`);
    assert.deepStrictEqual(by[id].life || [], x.life || [], `${id} life in fish.json`);
    assert.deepStrictEqual(by[id].msrc, x.src, `${id} sources in fish.json`);
  }
});

// The families IMR gives no cue for (circles 2-3, the Soapfishes): each
// has its own ID marks, checked against two sources at least, and the app shows them where it shows IMR's cues (app.js
// treeGenera: qt, under a label naming the sources; quiz.js fbBody and introCard, learn.js viewList read qt and tl).
test('every family of the game has ID cues to show: IMR’s, or its own ID marks with two sources at least', () => {
  const S = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools', 'fish_sheets.json'), 'utf8')).families;
  const bare = F.families.filter(f => !(f.cues || []).length);
  assert.ok(bare.length >= 40, `the families with no IMR cue: ${bare.length}`);
  for (const f of F.families) assert.ok((f.cues || []).length || (f.marks || []).length, `${f.id}: no cue and no mark`);
  for (const f of bare) {
    const x = S[f.id] || {};
    assert.ok((x.marks || []).length >= 1 && x.marks.length <= 3, `${f.id}: 1 to 3 ID marks`);
    assert.ok(new Set((x.src || []).map(s => new URL(s.u).host)).size >= 2, `${f.id}: two sources at least`);
  }
  const vm = require('vm'),
    block = require('./block.js'),
    APP = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'),
    PH = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fish-photos.json'), 'utf8')),
    ctx = {
      DOM: {EX: 0.9},
      easyCover: C.easyCover,
      treeScoreTree: C.treeScoreTree,
      treeSpUnits: C.treeSpUnits,
      treeGenSets: C.treeGenSets,
      rankWeights: C.rankWeights,
      ORG: C.ORG
    };
  vm.createContext(ctx);
  vm.runInContext(
    block(APP, 'function treeGenera(X, F) {', '\n}\n', {through: 1, file: 'app.js'}) + '\nthis.treeGenera = treeGenera;',
    ctx
  );
  const X = ctx.treeGenera(C.treeGen(F, PH.photos), F);
  for (const f of bare) {
    const g = X.gen[f.id];
    assert.deepStrictEqual([...g.qt], f.marks, `${f.id}: its marks are its tips`);
    assert.ok(/^ID marks \([^<>&"]+\)$/.test(g.tl) && !/IMR/.test(g.tl), `${f.id}: ${g.tl}`);
  }
  assert.strictEqual(X.gen['f:Barracudas'].tl, 'ID marks (FishBase, Fishes of Australia, Reef Life Survey)');
  // a family with IMR cues keeps them, under IMR's label
  assert.deepStrictEqual([...X.gen['f:Groupers'].qt], F.families.find(f => f.id === 'f:Groupers').cues);
  assert.ok(!X.gen['f:Groupers'].tl);
});

test('genus common names (tools/fish_genus_names.json): genera of fish.json, each with its source, built into fish.json', () => {
  const X = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools', 'fish_genus_names.json'), 'utf8')).genera,
    by = Object.fromEntries(F.genera.map(g => [g.id, g]));
  assert.ok(Object.keys(X).length >= 15, 'the genera named so far');
  for (const [id, x] of Object.entries(X)) {
    assert.ok(by[id], `${id}: not a genus of fish.json`);
    assert.ok(['imr', 'species', 'inat'].includes(x.from) && x.common && x.common !== by[id].name, `${id}: ${x.common}`);
    assert.ok(x.from !== 'imr' || (by[id].imr && x.common.toLowerCase().startsWith(by[id].imr.toLowerCase())), `${id}: IMR's name`);
    assert.strictEqual(by[id].common, x.common, `${id} common in fish.json`);
    const src = {
      imr: /^IMR fish presentation/,
      species: /^Inferred from its species/,
      inat: /^iNaturalist's English name of the genus \(“.+”, taxon \d+, read \d{4}-\d\d-\d\d\)$/
    };
    assert.ok(by[id].csrc && src[x.from].test(by[id].csrc), `${id} csrc`);
    // An inferred name is flagged (cinf: the genus sheet says so); a reference's is not.
    assert.strictEqual(by[id].cinf, x.from === 'species' ? 1 : undefined, `${id} cinf`);
  }
  // Cephalopholis inferred from its species' listed names (FishBase's "hind"), flagged; Centropyge, Dendrochirus
  // and Dascyllus take iNaturalist's names.
  assert.deepStrictEqual([by['g:Cephalopholis'].common, by['g:Cephalopholis'].cinf], ['Hinds', 1]);
  assert.match(by['g:Cephalopholis'].csrc, /listed common names .*all 10 here have one ending in “hind”/);
  assert.deepStrictEqual(
    ['g:Centropyge', 'g:Dendrochirus', 'g:Dascyllus'].map(g => [by[g].common, by[g].cinf]),
    [
      ['Dwarf angelfishes', undefined],
      ['Zebra lionfishes', undefined],
      ['Humbugs', undefined]
    ]
  );
  // A name IMR gives to several genera is no genus's own (Surgeonfish: Zebrasoma, Ctenochaetus, Acanthurus).
  assert.ok(!by['g:Acanthurus'].common && !by['g:Zebrasoma'].common, 'Surgeonfish names no genus');
  F.genera.filter(g => g.common).forEach(g => assert.ok(X[g.id], `${g.id}: a common name not from the table`));
});

test('size and depth facts (tools/fish_facts.json): Reef Life Survey, else FishBase, each with its source, built into fish.json', () => {
  const X = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools', 'fish_facts.json'), 'utf8')),
    sp = Object.fromEntries(F.species.map(s => [s.id, s]));
  for (const [id, x] of Object.entries(X)) {
    assert.ok(sp[id], id);
    if (x.len != null) {
      assert.ok(x.len > 0 && x.len < 2000 && ['rls', 'fishbase'].includes(x.lsrc), `${id} size`);
      assert.ok(x.lsrc !== 'rls' || x.rls, `${id}: its Reef Life Survey page`);
      assert.ok(x.lsrc !== 'fishbase' || x.fb, `${id}: its FishBase page`);
      assert.strictEqual(sp[id].size.len, x.len, `${id} size in fish.json`);
      assert.ok(/^https:\/\/(reeflifesurvey\.com|www\.fishbase\.se)\//.test(sp[id].size.src.u), id);
    }
    if (x.dep) {
      assert.ok(
        x.dep.length === 2 && x.dep[1] > 0 && (x.dep[0] === null || x.dep[0] <= x.dep[1]) && ['rls', 'fishbase'].includes(x.dsrc),
        `${id} depth`
      );
      assert.deepStrictEqual(sp[id].depth.m, x.dep, `${id} depth in fish.json`);
    }
  }
  // Reef Life Survey first: FishBase only where it gives nothing.
  assert.ok(Object.values(X).some(x => x.lsrc === 'rls'));
});

// The genus page's "Don't confuse with" lists sourced pairs only (Pierre, 2026-11-19 05:13 Manila, Q418 (b)): learn.js
// treeGenusSibs gives the sibling genera IMR gives cues for, never one that has only our own marks, on the real fish.json.
test('genus page "Don\'t confuse with": sibling genera with IMR cues only, never a marks-only one', () => {
  const vm = require('node:vm'),
    block = require('./block.js'),
    L = fs.readFileSync(path.join(__dirname, '..', 'learn.js'), 'utf8'),
    T = C.treeSheets(F),
    c = {genSpecies: g => (g.species || []).map(id => T.sp[id]).filter(Boolean)};
  vm.createContext(c);
  vm.runInContext(block(L, 'const treeGenusSibs = ', '\n// The short genus page', {file: 'learn.js'}) + '\nthis.sibs = treeGenusSibs;', c);
  const sibs = id => [...c.sibs(T.gen[id], T)];
  // Chromis (Damselfishes): the siblings IMR gives cues for, never itself
  const ch = sibs('g:Chromis');
  assert.ok(ch.length >= 2, 'Chromis has IMR-cue siblings');
  assert.ok(ch.every(x => x.id !== 'g:Chromis' && (x.cues || []).length && c.genSpecies(x).length));
  // a marks-only sibling is not listed, wherever the family has one
  let marksOnly = 0;
  for (const g of Object.values(T.gen)) {
    const fam = ((T.fam[g.family] || {}).genera || []).map(id => T.gen[id]).filter(x => x && x.id !== g.id && c.genSpecies(x).length),
      only = fam.filter(x => !(x.cues || []).length && (x.marks || []).length),
      got = sibs(g.id);
    marksOnly += only.length;
    only.forEach(x => assert.ok(!got.includes(x), `${g.id}: ${x.id} has only our marks`));
    assert.deepStrictEqual(
      got,
      fam.filter(x => (x.cues || []).length)
    );
  }
  assert.ok(marksOnly > 100, 'the real data has many marks-only siblings to leave out');
  // Heniochus: its siblings have marks and no IMR cues, so the page lists none of them
  assert.deepStrictEqual(sibs('g:Heniochus'), []);
});
