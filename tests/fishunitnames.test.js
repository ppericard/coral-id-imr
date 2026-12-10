'use strict';
require('./slot.js').testGuard();
// The fish species units (s:s091, core.js treeSpUnits) named on the admin's pages (fish admin at parity, F15): admin.js
// repUnit (between `// repunit: begin` / `end`) gives a species unit its scientific name in italics, linked to its family's
// page, never its id; and the Heatmap's Species rank puts each unit in its genus's block (admin-heatmap.js heatUp,
// heatLab), on the registry the admin reads (reports.js repReg) over the real fish.json.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  block = require('./block.js');
const ROOT = path.join(__dirname, '..'),
  src = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  json = f => JSON.parse(src(f)),
  C = require('../core.js'),
  {repReg, flatReg, unitRecOf, unitNameOf} = require('../reports.js'),
  {heatMatrix, heatRank, heatLab, heatUp} = require('../admin-heatmap.js');
const F = json('fish.json'),
  SUBJ = C.SUBJECTS.find(S => S.id === 'fish'),
  FA = repReg(F, json('fish-photos.json'), json('fish-game.json'), C.unitRankOf(SUBJ)),
  esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);

// admin.js repUnit with its page's helpers stubbed: the registry read (FA), every page present, the tree page's address.
const repUnit = new Function(
  'esc',
  'unitSubj',
  'unitRegOf',
  'hasPage',
  'TREE',
  'famHref',
  'unitRankOf',
  'genusHref',
  'GX',
  'ASUBJ',
  'UNITA',
  'unitRecOf',
  'unitLabel',
  'unitLabelIn',
  // the admin's own label (ulabel, unameT, uname: core.js unitLabel, REE-430), not a stub of it
  block(src('admin.js'), 'const ulabel = ', '// The tree subjects (core.js SUBJECTS with their own part', {file: 'admin.js'}) +
    block(src('admin.js'), '// repunit: begin', '// repunit: end', {file: 'admin.js'}) +
    '\nreturn repUnit;'
)(
  esc,
  () => SUBJ,
  () => FA,
  () => true,
  'photos/tree/key',
  (id, S) => '#' + S.hash + 'photos/tree/key/' + encodeURIComponent(id),
  C.unitRankOf,
  x => '#' + x,
  () => undefined,
  SUBJ,
  {fish: FA},
  unitRecOf,
  C.unitLabel,
  C.unitLabelIn
);

const SPU = C.treeSpUnits(F);

test('repUnit names a fish species unit by its scientific name in italics, linked to its family, never its id', () => {
  assert.ok(SPU.length > 100, 'the species units');
  const u = SPU[0],
    h = repUnit(u.id, true, SUBJ);
  assert.ok(/^s:s\d+$/.test(u.id));
  assert.match(h, new RegExp(`<i>${u.s.name}</i></a>$`));
  assert.ok(h.includes(`photos/tree/key/${encodeURIComponent(u.family)}"`), h);
  assert.ok(!h.includes(u.id) && !h.includes(u.s.id), 'no raw id');
  // the subject's name after it unless the page is that subject's already
  assert.match(repUnit(u.id, false, SUBJ), /<small>\(fish\)<\/small>$/);
  // every species unit is named, none by its id
  SPU.forEach(x => assert.ok(repUnit(x.id, true, SUBJ).includes(`<i>${esc(x.s.name)}</i>`), x.id));
  // the others as before: a family by its name, a genus in italics
  assert.ok(repUnit('f:Damselfishes', true, SUBJ).includes('Damselfishes'));
  assert.match(repUnit('g:Chromis', true, SUBJ), /<i>Chromis<\/i>/);
});

test('the Heatmap puts a fish species unit in its genus block, named', () => {
  // two genera with two species units each
  const by = {};
  SPU.forEach(u => u.s.genus && (by[u.s.genus] = by[u.s.genus] || []).push(u.id));
  const G = Object.keys(by)
    .filter(g => by[g].length >= 2)
    .slice(0, 2);
  assert.strictEqual(G.length, 2);
  const row = (shown, answered, ok, choices) => ['a', 0, shown, answered, ok, 'quiz', 'p1', 0.7, 0, 0, choices];
  const R = [];
  for (let i = 0; i < 12; i++) R.push(row('f:Wrasses', 'f:Wrasses', 1, 'f:Wrasses f:Gobies f:Damselfishes f:Blennies'));
  G.forEach(g => R.push(row(by[g][0], by[g][1], 0, by[g][0] + ' ' + by[g][1]), row(by[g][1], by[g][1], 1, by[g][0] + ' ' + by[g][1])));
  const P = heatRank(C.confusionOf(R), {}, 's:'),
    rec = () => ({look: [], fam: ''}),
    M = heatMatrix(
      P.C,
      P.typed,
      rec,
      () => ['Other', 0.1],
      [],
      n => (heatUp(FA, n) ? heatLab(FA, heatUp(FA, n)) : '')
    );
  assert.deepStrictEqual(M.groups.map(g => g[0]).sort(), G.map(g => heatLab(FA, g)).sort());
  M.groups.forEach(([name, from, to]) => {
    const g = G.find(x => heatLab(FA, x) === name);
    assert.deepStrictEqual(M.units.slice(from, to + 1).sort(), by[g].slice(0, 2).sort());
  });
  // each unit by its scientific name; a unit of no record by its id's prefix off
  by[G[0]].forEach(id => assert.strictEqual(heatLab(FA, id), SPU.find(u => u.id === id).s.name));
  assert.strictEqual(heatLab(FA, 'g:Chromis'), 'Chromis');
  assert.strictEqual(heatUp(FA, 'g:Chromis'), 'f:Damselfishes');
  assert.strictEqual(heatUp(null, 's:s091'), null);
});

// A unit's label, one for the game and the admin (REE-430 F2, the REE-421 audit area 3): core.js unitLabel says its text (the
// record's name, else the id as it is) and whether it is a common name to set upright; italics go on scientific names only.
// The game's uname (app.js) and the admin's (admin.js ulabel, uname, repUnit; reports.js unitNameOf) only find the unit's
// record. Run from those files themselves, on the real registries of the three subjects (the corals, the fish, the sea slugs).
const vm = require('vm');
// The game's side: app.js unameT, uplain, unameIn and uname, on the units GEN names, the subject's units named or not.
const game = (GEN, named) => {
  const ctx = vm.createContext({GX: n => GEN[n], unitsNamed: () => named, esc, unitLabel: C.unitLabel, unitLabelIn: C.unitLabelIn}),
    app = src('app.js');
  vm.runInContext(
    ['const unameT = ', 'const uplain = ', 'const unameIn = ', 'const uname = ']
      .map(m => block(app, m, '\n', {file: 'app.js'}))
      .join('\n') + '\nthis.M = {unameT, uplain, unameIn, uname};',
    ctx
  );
  return ctx.M;
};
// The admin's side: admin.js ulabel, unameT and uname, with the coral genera DATA names and the registries REG holds by subject.
const admin = (DATA, REG, ASUBJ = null) => {
  const ctx = vm.createContext({
    ASUBJ,
    UNITA: REG,
    esc,
    GX: n => DATA.gen[n],
    unitRegOf: S => (S && REG[S.id]) || null,
    unitRecOf,
    unitLabel: C.unitLabel,
    unitLabelIn: C.unitLabelIn
  });
  vm.runInContext(
    block(src('admin.js'), 'const ulabel = ', '// The tree subjects (core.js SUBJECTS with their own part', {file: 'admin.js'}) +
      '\nthis.M = {ulabel, unameT, uname};',
    ctx
  );
  return ctx.M;
};
const subj = id => C.SUBJECTS.find(S => S.id === id),
  DATA = json('data.json'),
  REG = {};
Object.assign(DATA.gen, (DATA.x || {}).gen || {});
C.SUBJECTS.filter(S => S.admin && S.admin.files).forEach(S => {
  const W = S.admin.files;
  REG[S.id] = repReg(json(W.f), W.ph ? json(W.ph) : null, json(W.gm), C.unitRankOf(S));
});

test('core.js unitLabel: the name or the id as it is; upright only for a common name of a subject with named units', () => {
  const L = C.unitLabel;
  assert.deepStrictEqual(L({name: 'Damselfishes'}, 'f:Damselfishes', true), {text: 'Damselfishes', plain: true}, 'a family');
  assert.deepStrictEqual(L({name: 'Chromis', rank: 'genus'}, 'g:Chromis', true), {text: 'Chromis', plain: false}, 'a genus');
  assert.deepStrictEqual(
    L({name: 'Ternate chromis', rank: 'species', sci: 'Chromis ternatensis'}, 's:s091', true),
    {text: 'Ternate chromis', plain: true},
    'a species asked by its common name'
  );
  assert.deepStrictEqual(L({name: 'Chromis ternatensis', rank: 'species'}, 'sci:s091', true), {text: 'Chromis ternatensis', plain: false});
  assert.deepStrictEqual(L({name: 'Acropora'}, 'Acropora', false), {text: 'Acropora', plain: false}, 'a coral genus: no named units');
  // one form for an id no record names: the id itself, in italics, whichever subject
  [true, false].forEach(named => {
    assert.deepStrictEqual(L(null, 'g:Gone', named), {text: 'g:Gone', plain: false});
    assert.deepStrictEqual(L({}, 'f:Gone', named), {text: 'f:Gone', plain: false});
  });
  assert.strictEqual(L(undefined, undefined, true).text, '');
  assert.strictEqual(C.unitLabelIn({text: 'x', plain: true}, 'x'), 'x');
  assert.strictEqual(C.unitLabelIn({text: 'x', plain: false}, 'x'), '<i>x</i>');
});

test('the corals: a genus in italics, in the game and in the admin, whichever subject the admin is on', () => {
  const g = game(DATA.gen, false),
    A = admin(DATA, REG),
    names = Object.keys(DATA.gen);
  assert.ok(names.length > 40);
  names.forEach(n => {
    assert.strictEqual(g.uname(n), `<i>${esc(n)}</i>`, n);
    [C.SUBJECTS.find(S => S.flat), subj('fish'), subj('seaslug')].forEach(S => {
      assert.strictEqual(A.uname(n, S), g.uname(n), `${n} in the admin on ${S.id}`);
      assert.strictEqual(A.unameT(n, S), g.unameT(n));
    });
  });
  // the corals' registry (reports.js flatReg) names its genera as it did
  const F = flatReg(DATA, null, []);
  assert.deepStrictEqual(unitRecOf(F, 'Acropora'), F.gen.Acropora);
});

test('the fish and the sea slugs: the admin labels every unit of its registry as the game does, upright for a common name only', () => {
  ['fish', 'seaslug'].forEach(id => {
    const S = subj(id),
      R = REG[id],
      A = admin(DATA, REG),
      // the game's records for the same units: a family has no rank, a genus has rank genus, a species unit asked by its
      // scientific name has rank species and no sci (core.js treeGen, app.js treeGenera)
      GEN = {};
    Object.entries(R.gen).forEach(([k, r]) => (GEN[k] = r));
    Object.entries(R.gu).forEach(([k, r]) => (GEN[k] = GEN[k] || {name: r.name, rank: 'genus'}));
    Object.entries(R.spu).forEach(([k, r]) => (GEN[k] = GEN[k] || {name: r.name, rank: 'species'}));
    const g = game(GEN, true),
      all = Object.keys(GEN);
    assert.ok(all.length > 5, `${id}: units`);
    all.forEach(k => {
      assert.strictEqual(A.uname(k, S), g.uname(k), `${id} ${k}`);
      assert.strictEqual(A.unameT(k, S), g.unameT(k), `${id} ${k}: text`);
      assert.strictEqual(unitNameOf(R, k), g.unameT(k), `${id} ${k}: the registry's name`);
    });
    // italics on scientific names only: a family (no rank) is upright, a genus and a species by its scientific name are not
    Object.keys(R.gen)
      .filter(k => !R.gen[k].rank)
      .forEach(k => assert.strictEqual(A.uname(k, S), esc(R.gen[k].name), `${id} ${k}: a family's name is upright`));
    Object.keys(R.gu).forEach(k => assert.ok(A.uname(k, S).startsWith('<i>'), `${id} ${k}: a genus in italics`));
    Object.keys(R.spu).forEach(k => assert.ok(A.uname(k, S).startsWith('<i>'), `${id} ${k}: a species' scientific name in italics`));
    // an id no record names: one form for the game, the admin's text and its registry's, the id as it is, in italics
    ['f:Gone', 'g:Gone', 's:s0', 'sci:gone'].forEach(k => {
      assert.strictEqual(g.unameT(k), k);
      assert.strictEqual(A.unameT(k, S), k);
      assert.strictEqual(unitNameOf(R, k), k);
      assert.strictEqual(A.uname(k, S), `<i>${k}</i>`);
      assert.strictEqual(g.uname(k), `<i>${k}</i>`);
    });
    assert.strictEqual(unitNameOf(null, 'f:Gone'), 'f:Gone', 'no registry read yet');
  });
  const fish = REG.fish;
  assert.ok(
    Object.keys(fish.gen).some(k => !fish.gen[k].rank),
    'the fish have families'
  );
  assert.ok(Object.keys(fish.spu).length > 100 && Object.keys(fish.gu).length > 20, 'and species units and genera');
  // F2: a fish family's common name (Damselfishes) is upright in Analyses, where the admin's uname set every unit in italics
  const fam = Object.keys(fish.gen).find(k => !fish.gen[k].rank);
  assert.strictEqual(admin(DATA, REG).uname(fam, subj('fish')).includes('<i>'), false);
});

// tests/admin.smoke.js (REE-430 train): a report sent from a species' sheet names its unit by the sheet's id, s:<scientific
// name> (R.spid: each species sheet id to its species), which is no unit id; its label is the species' scientific name, in italics.
test('a species sheet id (s:<name>) is labelled by its species’ scientific name, in the admin’s registry and in its pages', () => {
  const ks = Object.keys(REG.fish.spid),
    A = admin(DATA, REG, subj('fish'));
  assert.ok(ks.length > 100 && ks.includes('s:Chromis ternatensis'));
  ks.forEach(k => {
    const sp = REG.fish.spu['s:' + REG.fish.spid[k]];
    if (!sp) return;
    assert.strictEqual(unitNameOf(REG.fish, k), sp.name, k);
    assert.strictEqual(A.unameT(k, subj('fish')), sp.name, k);
    assert.strictEqual(A.uname(k), `<i>${esc(sp.name)}</i>`, k);
  });
  assert.strictEqual(unitNameOf(REG.fish, 's:Chromis ternatensis'), 'Chromis ternatensis');
  assert.strictEqual(unitNameOf(REG.fish, 's:Not a species'), 's:Not a species', 'a sheet no registry holds: as it is');
});

// tests/idspell.smoke.js (REE-430 train): the fish and the sea slugs spell their unit ids alike (f:, g:, s:), so the admin's
// unitSubj takes a sea slug genus for the fish's when it can (the first subject whose prefix fits), and repUnit asks for its
// label in that subject's registry. A unit no record of that registry names is still a sea slug's: its name is in the
// registry of the subject on screen, or in any registry read; only an id no registry names is shown as it is.
test('a sea slug unit under a re-spelled id shows its name, whichever subject its id is taken for', () => {
  const sp = require('./idspell.js')(ROOT),
    fileOf = f => (sp.files['/' + f] !== undefined ? JSON.parse(sp.files['/' + f]) : json(f)),
    sea = subj('seaslug'),
    W = sea.admin.files,
    spelled = repReg(fileOf(W.f), W.ph ? fileOf(W.ph) : null, fileOf(W.gm), C.unitRankOf(sea)),
    both = {...REG, seaslug: spelled},
    ids = [...Object.keys(spelled.gen), ...Object.keys(spelled.gu)];
  assert.ok(ids.length > 50 && ids.every(k => k.includes(sp.MARK)), 'sea slug units under the throw-away spelling');
  // the admin is on the sea slugs; some of its code asks for a unit's label in the fish's registry (the id's first fit), some in none
  const A = admin(DATA, both, sea);
  [subj('fish'), sea, undefined, null].forEach(S =>
    ids.forEach(k => {
      const want = unitNameOf(spelled, k);
      assert.ok(!want.includes(sp.MARK) && want !== k, `${k}: the registry names it`);
      assert.strictEqual(A.unameT(k, S), want, `${k} asked in ${S && S.id}: its name, never its id`);
      assert.ok(!A.uname(k, S).includes(sp.MARK), `${k} asked in ${S && S.id}: no mark in ${A.uname(k, S)}`);
    })
  );
  // another subject's registry read, the sea slugs' on screen or not: a name found in any of them
  const off = admin(DATA, both, subj('fish'));
  assert.strictEqual(off.unameT(ids[0], subj('fish')), unitNameOf(spelled, ids[0]));
  // an id no registry names stays as it is
  assert.strictEqual(A.unameT('g:ZqGone', sea), 'g:ZqGone');
  assert.strictEqual(A.uname('g:ZqGone', subj('fish')), '<i>g:ZqGone</i>');
});
