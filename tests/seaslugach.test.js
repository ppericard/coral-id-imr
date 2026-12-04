require('./slot.js').testGuard();
// The sea slug achievements (first version, then the % ladder to 100%; Pierre, 2026-11-17: "une première version des succès pour les limaces de
// mer"; core.js SEASLUG_ACH; rule L8: learning milestones only, never time): ids of their own in the shared record, each
// reachable on the sea slug snapshot as the app makes it (progress.js achSnap over seaslug.json's genera, families,
// taxonomic groups, species by their scientific names and stars), none on an empty one, and the snapshot's counts right.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  cut = require('./block.js');
const C = require('../core.js');
const ROOT = path.join(__dirname, '..'),
  SF = JSON.parse(fs.readFileSync(path.join(ROOT, 'seaslug.json'), 'utf8'));
const S = C.subjectOf('seaslug'),
  L = S.achs();

// progress.js achSnap over the sea slugs' units (core.js treeGen at the genus, as the app's), each genus at level lv(n);
// their species by their scientific names (core.js treeSpUnits 'sci', the app's set UNITS sets, its key ssp) at the
// level spLv(n) of their unit (the genus's level unless said), and their stars (seaslug.json star: UNITS top); A is the
// synced achievements record (the done feats).
function snapOf(lv, pct = 0, spLv = null, A = {}, {P = {}, hunt = null} = {}) {
  const X = C.treeGen(SF, {}, undefined, C.unitRankOf(S)),
    slate = [...X.c1, ...X.c2, ...X.c3],
    U = C.treeSpUnits(SF, X, 'sci'),
    sp = U.map(u => u.id),
    stars = U.filter(u => u.s.star).map(u => u.id),
    genusOf = new Map(U.map(u => [u.id, u.genus])),
    spAt = spLv || (n => lv(genusOf.get(n))),
    isSp = new Set(sp),
    ctx = {
      ...C,
      SUBJ: S,
      P,
      LEVEL: '~level',
      ELO_MIN: 200,
      GX: n => X.gen[n],
      slateGenera: () => slate,
      scaleUnits: () => slate, // app.js: the units of the global % (UNITS scale; the sea slugs have none: the slate)
      lvSteps: () => n => (isSp.has(n) ? spAt(n) : lv(n)),
      shownGroup: () => '',
      bonusList: () => [],
      introduced: () => false,
      eloScore: () => 0,
      headPct: () => pct,
      UNITS: {
        seaslug: {
          core: () => X.c1,
          circles: () => [X.c1, X.c2, X.c3],
          sets: [{k: 'ssp', all: () => sp}],
          top: () => stars,
          ...(hunt ? {hunt: () => hunt(X, U)} : {})
        }
      },
      store: {get: (k, d) => d, set: () => {}}
    };
  vm.createContext(ctx);
  vm.runInContext(
    cut(fs.readFileSync(path.join(ROOT, 'progress.js'), 'utf8'), 'const achList = ', '\n// Full recount') + '\nthis.achNow = achNow;',
    ctx
  );
  // out of the page's realm, so its arrays compare as plain ones
  return {snap: JSON.parse(JSON.stringify(ctx.achNow(A))), X, slate, sp, stars};
}

// Sea slug basics done (REE-228; Pierre, 2026-11-26 17:46 Manila, «ok»: the rule of Fish basics' "Fin to tail"): the done
// feat of the subject on screen (SUBJECTS basics.feat, _sbasics), read by the one achSnap every subject shares, earns one
// bronze 📖, first in the list; the fish's and the corals' feats never cross, and nothing but finishing the module earns it.
test('Sea slug basics done: one bronze, earned by its own feat alone (the fish basics rule)', () => {
  const a = L.find(x => x.id === 'ssbasics');
  assert.ok(a && L[0] === a, 'first in the list, as Fin to tail is the fish list’s');
  assert.deepStrictEqual([a.tier, a.icon, a.kind], [1, '📖', 'learn']);
  assert.ok(!C.ACH_LEARN.includes('ssbasics'), 'rests on no learned mark: nothing takes it back');
  assert.ok(!a.test({}) && !a.test({basics: false}) && a.test({basics: true}));
  // the real snapshot: the sea slugs' feat only; the fish's, the corals' and every other feat leave it locked
  const got = A => C.newAch(snapOf(() => 0, 0, null, A).snap, {}, L);
  assert.deepStrictEqual(got({}), [], 'nothing without the feat');
  assert.deepStrictEqual(got({_fbasics: 1, _basics: 1, fbasics: 1, basics: 1}), [], 'the fish’s and the corals’ do not cross');
  assert.deepStrictEqual(got({_sbasics: 1}), ['ssbasics'], 'the feat alone, no answer needed');
  // the same engine for the three subjects: each list's basics achievement reads the same snapshot field
  assert.deepStrictEqual(
    [C.ACH, C.FISH_ACH, L].map(list => list.filter(x => x.icon === '📖' && x.test.toString() === a.test.toString()).map(x => x.id)),
    [['basics'], ['fbasics'], ['ssbasics']]
  );
  // never time (rule L8)
  assert.ok(!/\b(day|days|week|hour|minute|time spent|streak)\b/i.test(a.desc), a.desc);
});

test('the species achievements: species at Advanced by their scientific names (1, 5, 10, 25, 50) and every star', () => {
  const A2 = id => L.find(a => a.id === id),
    snap = o => ({total: 78, met: 0, q: [0, 0, 0], learned: 0, pct: 0, sets: {}, setsAdv: {}, top: null, ...o});
  assert.deepStrictEqual(
    L.filter(a => a.icon === '🏷️').map(a => [a.id, a.tier]),
    [
      ['sssp1', 1],
      ['sssp5', 1],
      ['sssp10', 2],
      ['sssp25', 2],
      ['sssp50', 3]
    ]
  );
  [
    ['sssp1', 1],
    ['sssp5', 5],
    ['sssp10', 10],
    ['sssp25', 25],
    ['sssp50', 50]
  ].forEach(([id, k]) => {
    const a = A2(id);
    assert.ok(!a.test(snap({})) && !a.test(snap({setsAdv: {ssp: k - 1}})), id + ' below ' + k);
    assert.ok(a.test(snap({setsAdv: {ssp: k}})), id + ' at ' + k);
    // at Advanced: Open Water alone (sets) never earns it
    assert.ok(!a.test(snap({sets: {ssp: 206}})), id + ' on Open Water');
    // the description names the count the test asks
    assert.ok(a.desc.startsWith(k === 1 ? 'A species' : k + ' species'), a.desc);
  });
  const st = A2('ssstars');
  assert.strictEqual(st.tier, 3);
  assert.ok(!st.test(snap({})) && !st.test(snap({top: {total: 0, adv: 0}})), 'none while the species level is off');
  assert.ok(!st.test(snap({top: {total: 21, adv: 20}})) && st.test(snap({top: {total: 21, adv: 21}})));
  // none rests on genera learned: nothing takes them back
  ['sssp1', 'sssp5', 'sssp10', 'sssp25', 'sssp50', 'ssstars'].forEach(id => assert.ok(!C.ACH_LEARN.includes(id), id));
  // the stars as the description names them: no count written in it (the set is Pierre's to edit, Q369 (c))
  assert.ok(!/\d/.test(st.desc), st.desc);
});

test('the sea slug snapshot: the species at Advanced and the stars, from seaslug.json', () => {
  const sf = new Set(SF.species.filter(s => s.star).map(s => s.id));
  // every genus at Advanced, no species met: none of the species ones
  const g = snapOf(
      () => 3,
      45,
      () => 0
    ),
    gotG = new Set(C.newAch(g.snap, {}, L));
  assert.strictEqual(g.sp.length, SF.species.length);
  assert.strictEqual(g.stars.length, sf.size);
  assert.ok(sf.size >= 20, String(sf.size));
  assert.deepStrictEqual(g.snap.top, {total: sf.size, adv: 0});
  ['sssp1', 'sssp5', 'sssp10', 'sssp25', 'sssp50', 'ssstars'].forEach(id => assert.ok(!gotG.has(id), id));
  // k species at Advanced, none of them a star (the others at Open Water): the rungs of the ladder 1, 5, 10, 25 and 50
  const nonStar = g.sp.filter(n => !g.stars.includes(n)),
    at = (L0, k) => n => (L0.slice(0, k).includes(n) ? 3 : 2),
    rungs = k => {
      const s = snapOf(() => 3, 45, at(nonStar, k));
      assert.strictEqual(s.snap.setsAdv.ssp, k);
      assert.strictEqual(s.snap.sets.ssp, g.sp.length, 'the others at Open Water');
      return C.newAch(s.snap, {}, L).filter(id => /^sssp/.test(id));
    };
  [
    [0, []],
    [1, ['sssp1']],
    [4, ['sssp1']],
    [5, ['sssp1', 'sssp5']],
    [9, ['sssp1', 'sssp5']],
    [10, ['sssp1', 'sssp5', 'sssp10']],
    [24, ['sssp1', 'sssp5', 'sssp10']],
    [25, ['sssp1', 'sssp5', 'sssp10', 'sssp25']],
    [49, ['sssp1', 'sssp5', 'sssp10', 'sssp25']],
    [50, ['sssp1', 'sssp5', 'sssp10', 'sssp25', 'sssp50']]
  ].forEach(([k, want]) => assert.deepStrictEqual(rungs(k), want, k + ' species at Advanced'));
  // every star at Advanced but one: not yet; every one: Star struck
  const allStars = snapOf(
      () => 3,
      45,
      n => (g.stars.includes(n) ? 3 : 0)
    ),
    oneShort = snapOf(
      () => 3,
      45,
      n => (g.stars.slice(1).includes(n) ? 3 : 0)
    );
  assert.deepStrictEqual(allStars.snap.top, {total: sf.size, adv: sf.size});
  assert.ok(new Set(C.newAch(allStars.snap, {}, L)).has('ssstars'));
  assert.ok(!new Set(C.newAch(oneShort.snap, {}, L)).has('ssstars'));
});

test('sea slug achievements: their own ids, a modest list, plain and well-formed', () => {
  assert.ok(L.length >= 10 && L.length <= 27, String(L.length));
  const ids = [...C.ACH, ...C.FISH_ACH, ...L].map(a => a.id);
  assert.strictEqual(new Set(ids).size, ids.length, 'one id per achievement across subjects');
  L.forEach(a => {
    assert.match(a.id, /^ss[a-z0-9]{1,18}$/, a.id); // the sheet counts ids of [a-z0-9]{1,20} (Code.gs achs_)
    assert.ok(a.kind === 'learn' && [1, 2, 3].includes(a.tier) && a.icon && a.title && a.desc, a.id);
    assert.strictEqual(C.achFind(a.id), a, a.id);
    assert.ok(!/\b(day|days|week|hour|minute|time spent|streak)\b/i.test(a.desc), 'never time: ' + a.id);
  });
  // the learned-based one is taken back with a learned mark (core.js achRevoke)
  assert.ok(C.ACH_LEARN.includes('sslearn1'));
  // the % every 10 points
  assert.deepStrictEqual(
    L.filter(a => a.icon === '📈').map(a => a.id),
    ['sspct10', 'sspct20', 'sspct30', 'sspct40', 'sspct50', 'sspct60', 'sspct70', 'sspct80', 'sspct90', 'sspct100']
  );
  // the climb past 50% is the top tier, each point of its ladder on the headline % and nothing else
  [60, 70, 80, 90, 100].forEach(p => {
    const a = L.find(x => x.id === 'sspct' + p);
    assert.strictEqual(a.tier, 3, a.id);
    assert.ok(a.test({pct: p, total: 5, learned: 5}) && !a.test({pct: p - 1, total: 5, learned: 5}), a.id);
  });
  // Without their score tree in play (no ult: the ultimate exam earns it otherwise, core.js achTop), 100% is a rounded mean
  // (77 learned and one at 95% make 100): it also asks every genus learned, and goes with a learned mark
  const top = L.find(x => x.id === 'sspct100');
  assert.ok(!top.test({pct: 100, total: 78, learned: 77}) && !top.test({pct: 100, total: 0, learned: 0}));
  assert.ok(C.ACH_LEARN.includes('sspct100'));
});

test("the nudibranchs' taxonomic groups are seaslug.json's, and the other groups are named as it names them", () => {
  const G = SF.taxa.groups;
  assert.deepStrictEqual(
    G.filter(g => /^Nudibranchia\b/.test(g.title)).map(g => g.n),
    C.SEA_NUDI
  );
  const other = G.filter(g => !C.SEA_NUDI.includes(g.n)).map(g => g.title),
    desc = C.achFind('ssother').desc;
  other.forEach(t => assert.ok(desc.includes(t), t));
});

test('the sea slug snapshot: genera, families and taxonomic groups from seaslug.json', () => {
  // every genus of the Chromodorididae at Advanced, every other genus met only
  const X0 = C.treeGen(SF, {}, undefined, 'genus'),
    {snap, X, slate} = snapOf(n => (X0.gen[n].parent === 'f:Chromodorididae' ? 3 : 1));
  assert.strictEqual(snap.total, SF.genera.length);
  assert.strictEqual(snap.met, slate.length);
  assert.strictEqual(snap.fam, 1, 'one family with every genus at Advanced');
  const byTax = {};
  slate.forEach(n => {
    const t = X.gen[X.gen[n].parent].tg;
    byTax[t] = (byTax[t] || 0) + 1;
  });
  assert.deepStrictEqual(
    snap.tax.map(t => [t.n, t.total]),
    Object.entries(byTax).map(([n, k]) => [Number(n), k])
  );
  assert.deepStrictEqual(
    snap.tax.map(t => t.n),
    SF.taxa.groups.map(g => g.n),
    'every group, in order'
  );
  const dor = snap.tax.find(t => t.n === 1);
  assert.strictEqual(dor.adv, slate.filter(n => X.gen[n].parent === 'f:Chromodorididae').length);
  assert.strictEqual(dor.met, dor.total);
});

test('none on an empty snapshot, every one at full marks, the levels and groups each where they belong', () => {
  const none = snapOf(() => 0).snap,
    all = snapOf(() => 5, 100, null, {_sbasics: 1}).snap;
  assert.deepStrictEqual(C.newAch(none, {}, L), [], 'nothing for opening the app');
  assert.deepStrictEqual(
    C.newAch(all, {}, L),
    L.map(a => a.id),
    'every one reachable'
  );
  // Advanced on every genus, nothing learned, 45%: not the Divemaster, Instructor or 50% ones
  const adv = snapOf(() => 3, 45).snap,
    got = new Set(C.newAch(adv, {}, L));
  [
    'ssmetall',
    'ssq80',
    'ssfam5',
    'ssc1adv',
    'ssnudi',
    'ssother',
    'sspct40',
    'sssp1',
    'sssp5',
    'sssp10',
    'sssp25',
    'sssp50',
    'ssstars'
  ].forEach(id => assert.ok(got.has(id), id));
  ['ssq95', 'sslearn1', 'sspct50'].forEach(id => assert.ok(!got.has(id), id));
  // 65%: the 60% one, not the 70% one
  const hi = new Set(C.newAch(snapOf(() => 3, 65).snap, {}, L));
  assert.ok(hi.has('sspct60') && !hi.has('sspct70'));
  // Advanced on the nudibranchs only: Naked gills, not Beyond nudibranchs
  const X = C.treeGen(SF, {}, undefined, 'genus'),
    nudi = snapOf(n => (C.SEA_NUDI.includes(X.gen[X.gen[n].parent].tg) ? 3 : 1)).snap,
    g2 = new Set(C.newAch(nudi, {}, L));
  assert.ok(g2.has('ssnudi') && !g2.has('ssother'));
});

// The hunts (REE-56; core.js huntDef, progress.js achNow hunt): the sea slugs' three declared pairs are pair hunts by the
// one rule, tested on the player's own record; a subject with no Dauin rank has no usual suspects (snapshot usual null).
test('the sea slug snapshot: its declared pairs are hunted on the player record (achNow hunt)', () => {
  const photos = id => Array.from({length: 3}, (_, i) => ({f: `${id}-${i}.webp`, sp: id}));
  const def = (X, U) => {
    const gen = {...X.gen},
      ssl = U.map(u => u.id);
    U.forEach(u => (gen[u.id] = {sp: u.s.id, views: {wide: photos(u.s.id)}}));
    return C.huntDef(SF, {gen, spl: [], ssl});
  };
  const D = def(C.treeGen(SF, {}, undefined, C.unitRankOf(S)), C.treeSpUnits(SF, C.treeGen(SF, {}, undefined, C.unitRankOf(S)), 'sci'));
  assert.strictEqual(D.pairs.length, 3);
  const first = D.pairs[0],
    ua = first.a.units.sci,
    ub = first.b.units.sci,
    right = [...first.a.files, ...first.b.files],
    P = {[ua]: {ps: Object.fromEntries(right.map(f => [f, [1, 1]])), off: {[ub]: 6}}};
  const adv = new Set([ua, ub]),
    snap = (record, lv) =>
      snapOf(
        n => (lv.has(n) ? 3 : 1),
        0,
        n => (lv.has(n) ? 3 : 1),
        {},
        {P: record, hunt: def}
      ).snap;
  const s = snap(P, adv);
  assert.strictEqual(s.hunt.n, 1, 'the one pair named, with 3 photos right on each side and 6 offers together');
  assert.strictEqual(s.hunt.pairs[first.key], true);
  assert.strictEqual(s.usual, null, 'no Dauin rank: no usual suspects');
  assert.strictEqual(snap(P, new Set([ua])).hunt.n, 0, 'one side not named');
  assert.strictEqual(snap({}, adv).hunt.n, 0, 'nothing answered');
  assert.ok(!('hunt' in snapOf(() => 3).snap), 'a subject that gives no hunt data (or not yet): no hunt part, the counts as before');
  const L = C.huntBuild(D, 'ss');
  assert.deepStrictEqual(C.newAch(s, {}, L), ['ssh' + first.key], 'the pair hunt is earned, the other two not');
});
