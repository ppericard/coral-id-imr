require('./slot.js').testGuard();
// The hunts (REE-56; Pierre, 2026-11-26 17:46 Manila, «ok» to (a) to (f) of the design note): a third kind of achievement
// (core.js huntDef, huntSnap, huntBuild, huntFor), one rule for every tree subject over what its data declares (rule S1).
// Each condition at its threshold on a small made-up world, then the real files' declarations (fish.json pairs and
// their words, seaslug.json look rows), the kind kept out of the badge's count, every hunt reachable and none on an empty
// snapshot. progress.js achSnap's hunt part is read in tests/seaslugach.test.js.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const ROOT = path.join(__dirname, '..'),
  json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

// A made-up world: species with a common-name unit (s:<id>) and a scientific one (sci:<id>), their photos in their
// family's unit. photos(id, n, ph) makes n photos of species id in phase ph.
function world(spec) {
  const species = [],
    gen = {'f:Fam': {views: {wide: []}}},
    spl = [],
    ssl = [];
  const photos = (id, n, ph = '') => Array.from({length: n}, (_, i) => ({f: `${id}-${ph || 'x'}-${i}.webp`, sp: id, ...(ph ? {ph} : {})}));
  Object.entries(spec.species).forEach(([id, o]) => {
    species.push({
      id,
      name: 'Genus ' + id,
      cn: [[o.cn || 'Fish ' + id]],
      family: 'f:Fam',
      circle: o.circle || 1,
      present: o.present || {},
      cmi: o.cmi || 0,
      ...(o.jd ? {jd: {d: true}} : {}),
      ...(o.look ? {look: o.look} : {})
    });
    (o.photos || []).forEach(([n, ph]) => gen['f:Fam'].views.wide.push(...photos(id, n, ph)));
    if (o.units !== 'none') {
      if (o.units !== 'sci') ((gen['s:' + id] = {sp: id, views: {wide: []}}), spl.push('s:' + id));
      if (o.units !== 'cn') ((gen['sci:' + id] = {sp: id, views: {wide: []}}), ssl.push('sci:' + id));
    }
  });
  const F = {species, lookalikes: spec.lookalikes || []};
  return {F, X: {gen, spl, ssl}, D: C.huntDef(F, {gen, spl, ssl})};
}
// The player's records: P[unit] = {ps: {file: [shown, right]}, off, conf}; lv: the unit levels.
const rec = (right, extra = {}) => ({ps: Object.fromEntries(right.map(f => [f, [1, 1]])), ...extra});
const files = (id, n, ph = 'x') => Array.from({length: n}, (_, i) => `${id}-${ph}-${i}.webp`);
const lvOf = adv => n => (adv.includes(n) ? 3 : 1);

test('a pair: the stage that resembles, the words from the data, a fallback, one hunt per unordered pair', () => {
  const w = world({
    species: {
      sa: {
        photos: [
          [4, 'juvenile'],
          [5, '']
        ],
        circle: 1
      },
      sb: {photos: [[4, 'juvenile']], circle: 3},
      sc: {photos: [[3, '']], look: ['sd']},
      sd: {photos: [[3, '']], look: ['sc']},
      se: {units: 'none'}
    },
    lookalikes: [
      {id: 'M1', a: 'sa', b: 'sb', kind: 'resembles', st: {a: 'juvenile', b: 'all'}, hunt: {name: 'Angel', desc: 'You tell a from b'}},
      {id: 'M2', a: 'sb', b: 'sa', kind: 'resembles', st: {a: 'all', b: 'all'}},
      {id: 'M3', a: 'sa', b: 'se', kind: 'resembles', st: {a: 'all', b: 'all'}}
    ]
  });
  assert.strictEqual(w.D.pairs.length, 2, 'a and b once (the reverse pair is the same hunt), c and d once, e has no unit');
  const [m1, cd] = w.D.pairs;
  assert.deepStrictEqual(
    [m1.key, m1.name, m1.desc, m1.circle],
    ['m1', 'Angel', 'You tell a from b', 3],
    'the pair file words, the higher circle'
  );
  assert.strictEqual(m1.a.files.length, 4, 'the juvenile side: its juvenile photos only');
  assert.strictEqual(m1.b.files.length, 4);
  assert.deepStrictEqual(Object.keys(m1.a.units).sort(), ['cn', 'sci']);
  assert.match(cd.name, /Fish sc or Fish sd/, 'no words in the data: the names of the species');
  assert.strictEqual(cd.a.files.length, 3, 'a side with no stage counts every photo');
  assert.ok(/^[a-z0-9]{1,12}$/.test(cd.key), 'a key the sheet counts: ' + cd.key);
});

test('a pair is hunted: both named at Advanced by either name, 3 photos right on each side, no mix-up standing', () => {
  const w = world({
    species: {sa: {photos: [[4, '']]}, sb: {photos: [[4, '']], units: 'sci'}},
    lookalikes: [{id: 'M1', a: 'sa', b: 'sb', kind: 'resembles', st: {a: 'all', b: 'all'}}]
  });
  const key = 'm1',
    off = (n, mix = 0) => ({
      's:sa': {off: {'s:sb': n}, conf: mix ? {'s:sb': mix} : {}},
      'sci:sa': {off: {'sci:sb': n}, conf: mix ? {'sci:sb': mix} : {}}
    });
  const snap = (right, adv, P = {}) => C.huntSnap(w.D, {'f:Fam': rec(right), ...P}, lvOf(adv)).pairs[key];
  const R = [...files('sa', 3), ...files('sb', 3)],
    CLEAN = off(5);
  assert.ok(snap(R, ['s:sa', 'sci:sb'], CLEAN), 'a by its common name, b by its scientific name');
  assert.ok(snap(R, ['sci:sa', 'sci:sb'], CLEAN), 'both by their scientific names');
  assert.ok(!snap(R, ['s:sa'], CLEAN), 'b not named');
  assert.ok(!snap(R, [], CLEAN), 'neither');
  assert.ok(!snap([...files('sa', 3), ...files('sb', 2)], ['s:sa', 'sci:sb'], CLEAN), '2 photos on a side: not enough');
  assert.ok(!snap([...files('sa', 2), ...files('sb', 3)], ['s:sa', 'sci:sb'], CLEAN), '2 photos on the other side');
  assert.ok(snap([...files('sa', 4), ...files('sb', 3)], ['s:sa', 'sci:sb'], CLEAN), 'more is fine');
  // the player's own record on the pair: never offered together is not a pass, 5 offers together are
  assert.ok(!snap(R, ['s:sa', 'sci:sb'], {}), 'never offered together');
  assert.ok(!snap(R, ['s:sa', 'sci:sb'], off(4)), '4 offers: the prior still holds it');
  assert.ok(snap(R, ['s:sa', 'sci:sb'], off(5)), '5 offers together, no mix-up');
  assert.ok(!snap(R, ['s:sa', 'sci:sb'], off(5, 1)), 'a mix-up with 5 offers still stands');
  assert.ok(!snap(R, ['s:sa', 'sci:sb'], off(8, 2)), 'two mix-ups in 8');
  assert.ok(snap(R, ['s:sa', 'sci:sb'], off(60, 1)), 'a mix-up long past: hunted');
  // a photo right in any unit's record counts once, whatever the unit (a family, a genus, a species question)
  const P = {'f:Fam': rec(files('sa', 3)), 'sci:sb': rec(files('sb', 3)), ...CLEAN};
  assert.ok(C.huntSnap(w.D, P, lvOf(['s:sa', 'sci:sb'])).pairs[key]);
  const wrong = {'f:Fam': {ps: Object.fromEntries([...files('sa', 3), ...files('sb', 3)].map(f => [f, [2, 0]]))}, ...CLEAN};
  assert.ok(!C.huntSnap(w.D, wrong, lvOf(['s:sa', 'sci:sb'])).pairs[key], 'shown, never right');
});

test('Fool me once: a pair hunted that was mixed up before; and the count of pairs hunted', () => {
  const w = world({
    species: Object.fromEntries(Array.from({length: 12}, (_, i) => ['s' + i, {photos: [[3, '']]}])),
    lookalikes: Array.from({length: 6}, (_, i) => ({
      id: 'P' + i,
      a: 's' + 2 * i,
      b: 's' + (2 * i + 1),
      kind: 'confused',
      st: {a: 'all', b: 'all'}
    }))
  });
  const all = Array.from({length: 12}, (_, i) => 's' + i),
    R = all.flatMap(id => files(id, 3)),
    units = all.flatMap(id => ['s:' + id, 'sci:' + id]),
    P = (mixAt = -1) => {
      const out = {'f:Fam': rec(R)};
      for (let i = 0; i < 6; i++) {
        const a = 's:s' + 2 * i,
          b = 's:s' + (2 * i + 1);
        out[a] = {off: {[b]: 60}, conf: i === mixAt ? {[b]: 1} : {}};
      }
      return out;
    };
  const S = (p, n) => C.huntSnap(w.D, p, lvOf(units.slice(0, n)));
  const s0 = S(P(), 24);
  assert.deepStrictEqual([s0.n, s0.fool], [6, false]);
  const s1 = S(P(2), 24);
  assert.deepStrictEqual([s1.n, s1.fool], [6, true], 'one pair mixed up long ago and hunted now');
  assert.strictEqual(S(P(), 8).n, 2, 'the first four species named: two pairs');
  const L = C.huntBuild(w.D, 'x');
  const byId = Object.fromEntries(L.map(a => [a.id, a]));
  assert.ok(byId.xhunt5.test({hunt: {n: 5}}) && !byId.xhunt5.test({hunt: {n: 4}}), 'Look-alike hunter: 5 pairs');
  assert.ok(byId.xhfool.test({hunt: {fool: true}}) && !byId.xhfool.test({hunt: {fool: false}}));
});

test('the young that look different, the phases, the rare finds and the usual suspects', () => {
  const sp = {};
  for (let i = 0; i < 14; i++) sp['y' + i] = {jd: true, photos: [[3, 'juvenile']], present: {dauinU: 5 + i}, cmi: i / 100};
  sp.ynone = {jd: true, photos: [[1, 'juvenile']]}; // one juvenile photo: never reachable
  for (let i = 0; i < 12; i++)
    sp['p' + i] = {
      photos: [
        [3, 'male'],
        [4, 'female'],
        [1, 'intermediate'],
        [2, 'juvenile']
      ],
      present: {dauinU: 2}
    };
  sp.pone = {
    photos: [
      [5, 'male'],
      [1, 'female']
    ]
  }; // one side with 1 photo: never reachable
  for (let i = 0; i < 25; i++)
    sp['r' + i] = {photos: [[1, '']], present: {dauinU: i < 12 ? 1 : 30 + i}, cmi: 1 - i / 100, circle: i % 2 ? 3 : 1};
  sp.rseen0 = {present: {dauinU: 0}};
  const w = world({species: sp});
  assert.strictEqual(w.D.young.length, 14);
  assert.strictEqual(w.D.phased.length, 12, 'two phases of 2 photos or more (the juveniles are not a phase here)');
  assert.deepStrictEqual(
    w.D.phased[0].ph.map(L => L.length),
    [4, 3],
    'the two most photographed phases'
  );
  assert.strictEqual(w.D.rare.length, C.HUNT.RARE);
  assert.ok(
    w.D.rare.every(x => /^r\d+$/.test(x.units.cn.slice(2)) && Number(x.units.cn.slice(3)) < 12),
    'the least seen: observers 1, none of the species seen by 30 or more, none seen by 0'
  );
  assert.strictEqual(w.D.rare[0].units.cn, 's:r11', 'ties by the commonness index, the least common first');
  assert.strictEqual(w.D.usual.length, C.HUNT.USUAL);
  assert.ok(
    w.D.usual.every(u => u.startsWith('s:')),
    'by common names'
  );
  assert.strictEqual(w.D.usual[0], 's:r24', 'the most seen first');
  // counts
  const adv = ids => ids.flatMap(id => ['s:' + id, 'sci:' + id]);
  const youngIds = Array.from({length: 14}, (_, i) => 'y' + i),
    right = youngIds.flatMap(id => files(id, 2, 'juvenile')),
    P = {'f:Fam': rec(right)};
  assert.strictEqual(C.huntSnap(w.D, P, lvOf(adv(youngIds))).young, 14);
  assert.strictEqual(C.huntSnap(w.D, P, lvOf(adv(youngIds.slice(0, 9)))).young, 9, 'named at Advanced only');
  assert.strictEqual(
    C.huntSnap(w.D, {'f:Fam': rec(youngIds.flatMap(id => files(id, 1, 'juvenile')))}, lvOf(adv(youngIds))).young,
    0,
    '1 young photo right is not 2'
  );
  const phIds = Array.from({length: 12}, (_, i) => 'p' + i),
    phRight = phIds.flatMap(id => [...files(id, 2, 'male'), ...files(id, 2, 'female')]);
  assert.strictEqual(C.huntSnap(w.D, {'f:Fam': rec(phRight)}, lvOf(adv(phIds))).phased, 12);
  assert.strictEqual(
    C.huntSnap(w.D, {'f:Fam': rec(phIds.flatMap(id => [...files(id, 2, 'male'), ...files(id, 1, 'female')]))}, lvOf(adv(phIds))).phased,
    0,
    'each of the two phases needs 2 photos right'
  );
  const rareUnits = w.D.rare.map(x => x.units.cn);
  assert.deepStrictEqual(C.huntSnap(w.D, {}, lvOf(rareUnits.slice(0, 9))).rare, {total: 10, adv: 9});
  assert.deepStrictEqual(C.huntSnap(w.D, {}, lvOf(w.D.rare.map(x => x.units.sci))).rare, {total: 10, adv: 10}, 'either name');
  // the hunts that read them
  const L = Object.fromEntries(C.huntBuild(w.D, 'x').map(a => [a.id, a]));
  assert.deepStrictEqual(Object.keys(L).sort(), ['xhjuv10', 'xhph10', 'xhrare']);
  assert.ok(L.xhph10.test({hunt: {phased: 10}}) && !L.xhph10.test({hunt: {phased: 9}}));
  assert.ok(L.xhjuv10.test({hunt: {young: 10}}) && !L.xhjuv10.test({hunt: {young: 9}}));
  assert.ok(L.xhrare.test({hunt: {rare: {total: 10, adv: 10}}}) && !L.xhrare.test({hunt: {rare: {total: 10, adv: 9}}}));
  assert.ok(!L.xhrare.test({hunt: {rare: {total: 0, adv: 0}}}), 'no rare species: never earned');
  const young30 = world({
    species: Object.fromEntries(Array.from({length: 30}, (_, i) => ['y' + i, {jd: true, photos: [[3, 'juvenile']]}]))
  });
  const Y = Object.fromEntries(C.huntBuild(young30.D, 'x').map(a => [a.id, a]));
  assert.ok(Y.xhjuv30.test({hunt: {young: 30}}) && !Y.xhjuv30.test({hunt: {young: 29}}));
});

test('a subject that declares nothing gets no hunt, and hunts are their own kind', () => {
  const w = world({species: {a: {photos: [[3, '']]}, b: {photos: [[3, '']]}}});
  assert.deepStrictEqual(C.huntBuild(w.D, 'x'), []);
  assert.deepStrictEqual(C.huntBuild(null, 'x'), []);
  assert.strictEqual(
    C.huntSnap(null, {}, () => 0),
    null
  );
  assert.strictEqual(C.huntDef(null, null), null);
});

test('the hunts as achievements: ids the sheet counts, tiers, reachable, none on nothing, found by id, never in ACH_LEARN', () => {
  const sp = {};
  for (let i = 0; i < 6; i++)
    sp['s' + i] = {
      photos: [
        [3, 'juvenile'],
        [3, 'male'],
        [3, 'female']
      ],
      circle: i < 2 ? 1 : 3,
      jd: true,
      present: {dauinU: 1 + i}
    };
  for (let i = 0; i < 40; i++)
    sp['t' + i] = {
      photos: [
        [3, 'juvenile'],
        [3, 'male'],
        [3, 'female']
      ],
      jd: true,
      present: {dauinU: 1 + i}
    };
  const w = world({
    species: sp,
    lookalikes: [
      {id: 'M1', a: 's0', b: 's1', st: {a: 'all', b: 'all'}},
      {id: 'M2', a: 's0', b: 's2', st: {a: 'all', b: 'all'}},
      {id: 'M3', a: 's3', b: 's4', st: {a: 'all', b: 'all'}},
      {id: 'M4', a: 's4', b: 's5', st: {a: 'all', b: 'all'}},
      {id: 'M5', a: 's1', b: 's3', st: {a: 'all', b: 'all'}}
    ]
  });
  const L = C.huntFor('fishy', w.D, 'f');
  assert.strictEqual(C.huntFor('fishy', w.D, 'f'), L, 'kept for the same data');
  assert.ok(L.every(a => a.kind === 'hunt' && [1, 2, 3].includes(a.tier) && a.icon && a.title && a.desc && /^[a-z0-9]{1,20}$/.test(a.id)));
  assert.strictEqual(new Set(L.map(a => a.id)).size, L.length);
  const ids = L.map(a => a.id);
  ['fhm1', 'fhm5', 'fhunt5', 'fhfool', 'fhjuv10', 'fhjuv30', 'fhph10', 'fhrare'].forEach(id => assert.ok(ids.includes(id), id));
  assert.strictEqual(L.find(a => a.id === 'fhm1').tier, 2, 'both in the first circle');
  assert.strictEqual(L.find(a => a.id === 'fhm2').tier, 3, 'one in circle 3');
  assert.ok(L.every(a => !C.ACH_LEARN.includes(a.id)));
  assert.strictEqual(
    C.achFind('fhm1'),
    L.find(a => a.id === 'fhm1'),
    'found by id once built'
  );
  assert.strictEqual(C.achFind('fhm9'), null);
  const none = {hunt: {pairs: {}, n: 0, fool: false, young: 0, phased: 0, rare: {total: 10, adv: 0}}};
  assert.deepStrictEqual(C.newAch(none, {}, L), [], 'nothing on an empty snapshot');
  assert.deepStrictEqual(C.newAch({}, {}, L), [], 'nor with no hunt part');
  const all = {
    hunt: {
      pairs: Object.fromEntries(w.D.pairs.map(p => [p.key, true])),
      n: 5,
      fool: true,
      young: 40,
      phased: 40,
      rare: {total: 10, adv: 10}
    }
  };
  assert.strictEqual(C.newAch(all, {}, L).length, L.length, 'every hunt is reachable');
  // another subject's hunts are found too, and a rebuilt list replaces the old
  const L2 = C.huntFor('fishy', world({species: {a: {photos: [[3, '']]}}}).D, 'f');
  assert.deepStrictEqual(L2, []);
  assert.strictEqual(C.achFind('fhm1'), null, 'gone with the data');
});

test('the real files: fish.json pairs carry their words, seaslug.json look rows make pair hunts, ids fit the sheet', () => {
  const unitsOf = F => {
    const gen = {},
      spl = [],
      ssl = [];
    F.species.forEach(s => {
      gen['s:' + s.id] = {sp: s.id, views: {wide: []}};
      gen['sci:' + s.id] = {sp: s.id, views: {wide: []}};
      spl.push('s:' + s.id);
      ssl.push('sci:' + s.id);
    });
    return {gen, spl, ssl};
  };
  const FF = json('fish.json'),
    SRC = json('tools/fish_lookalikes.json'),
    DF = C.huntDef(FF, unitsOf(FF));
  assert.strictEqual(DF.pairs.length, SRC.pairs.length, 'a hunt for each declared pair');
  SRC.pairs.forEach(r => {
    const p = DF.pairs.find(x => x.key === r.id.toLowerCase());
    assert.ok(p && r.hunt && p.name === r.hunt.name && p.desc === r.hunt.desc, r.id + ' carries its own words');
  });
  const L = C.huntBuild(DF, 'f');
  // (no photos here, so no young or phase hunt: those are counted on the made-up world above)
  assert.deepStrictEqual(
    L.map(a => a.id),
    [...SRC.pairs.map(r => 'fh' + r.id.toLowerCase()), 'fhunt5', 'fhfool', 'fhrare'],
    'the seven pairs, Look-alike hunter, Fool me once, Rare finds'
  );
  assert.ok(
    L.every(a => /^[a-z0-9]{1,20}$/.test(a.id) && a.title.length <= 32),
    'ids the sheet counts, names that fit a card'
  );
  assert.strictEqual(DF.usual.length, 20);
  assert.strictEqual(DF.rare.length, 10);
  const FIDS = new Set(
    C.subjectOf('fish')
      .achs()
      .map(a => a.id)
  );
  assert.ok(!L.some(a => FIDS.has(a.id)), "no hunt shares an id with the subject's own list");
  assert.ok(FIDS.has('fusual'), 'Usual suspects is in the general list');
  const SS = json('seaslug.json'),
    DS = C.huntDef(SS, unitsOf(SS)),
    LS = C.huntBuild(DS, 'ss');
  assert.strictEqual(DS.pairs.length, 3, 'the three decided pairs, each once');
  assert.deepStrictEqual(
    LS.map(a => a.id).filter(x => !x.startsWith('ssh')),
    [],
    'ids of the sea slugs'
  );
  assert.strictEqual(LS.length, 3, 'a subject with 3 pairs, no young flags, no Dauin rank: the three pair hunts only');
  assert.deepStrictEqual(DS.usual, []);
  assert.deepStrictEqual(DS.rare, []);
  assert.ok(LS.every(a => /^[a-z0-9]{1,20}$/.test(a.id)));
  const dup = new Set([...L, ...LS, ...C.ACH, ...C.FISH_ACH, ...C.SEASLUG_ACH].map(a => a.id));
  assert.strictEqual(dup.size, L.length + LS.length + C.ACH.length + C.FISH_ACH.length + C.SEASLUG_ACH.length, 'every id once');
});

// The admin's Journey names a hunt by its id from the subject's file alone (core.js huntNames, registered by admin.js
// fishLoad), with no units or photos: the pairs it declares, and the hunts that read a count.
test('a hunt is named from the file alone: huntNames, achPre, achFind', () => {
  assert.deepStrictEqual(
    ['coral', 'fish', 'seaslug'].map(id => C.achPre(C.subjectOf(id))),
    ['', 'f', 'ss'],
    'the start of each subject’s ids'
  );
  const FF = json('fish.json'),
    SRC = json('tools/fish_lookalikes.json');
  assert.strictEqual(C.achFind('fhm1'), null, 'nothing names it yet');
  C.huntNames('fish', FF, 'f');
  SRC.pairs.forEach(r => assert.strictEqual((C.achFind('fh' + r.id.toLowerCase()) || {}).title, r.hunt.name, r.id));
  ['fhunt5', 'fhfool', 'fhjuv10', 'fhjuv30', 'fhph10', 'fhrare'].forEach(id =>
    assert.ok(C.achFind(id) && C.achFind(id).kind === 'hunt', id)
  );
  const SS = json('seaslug.json');
  C.huntNames('seaslug', SS, 'ss');
  C.huntPairs(SS).forEach(p => assert.ok(C.achFind('ssh' + p.key), p.key));
  assert.strictEqual(C.huntPairs(SS).length, 3);
  // the app's own list, once built, wins over the names from the file
  const w = world({
    species: {a: {photos: [[3, '']]}, b: {photos: [[3, '']]}},
    lookalikes: [{id: 'M1', a: 'a', b: 'b', st: {a: 'all', b: 'all'}}]
  });
  assert.strictEqual(C.huntFor('fish', w.D, 'f').find(a => a.id === 'fhm1').title, 'Fish a or Fish b');
  assert.strictEqual(C.achFind('fhm1').title, 'Fish a or Fish b');
  C.huntFor('fish', null, 'f');
  assert.strictEqual(C.achFind('fhm1').title, SRC.pairs[0].hunt.name, 'back to the file’s names once the app’s list is dropped');
});

// Usual suspects (Q261): the 20 species most seen near Dauin across every circle, by common name, in the general list.
test('Usual suspects is in the fish list: every one named at Advanced, never on an empty or missing part', () => {
  const U = C.FISH_ACH.find(a => a.id === 'fusual');
  assert.strictEqual(U.kind, 'learn');
  assert.ok(U.test({usual: {total: 20, adv: 20}}) && !U.test({usual: {total: 20, adv: 19}}));
  assert.ok(!U.test({usual: null}) && !U.test({}) && !U.test({usual: {total: 0, adv: 0}}));
});
