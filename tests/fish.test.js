require('./slot.js').testGuard();
// Structure of fish.json, the fish mode's content (built by tools/build_fish.py from tools/fish_source.json with the
// instance's layer laid on, tools/instance.py; see its header). Two trees: `ref` (WoRMS reference tree) and `teach`
// (what the game asks: the 27 IMR entries first).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
// SRC: the source as the build reads it (the base, tools/fish_source.json, with the instance's layer: Python composes
// it, the one place that does); BASE and LAYER: the two files, for the tests that change one of them.
const F = read('fish.json'),
  SRC = JSON.parse(
    require('child_process').execFileSync('python3', [path.join(__dirname, '..', 'tools', 'instance.py'), '--fish-source'], {
      encoding: 'utf8',
      maxBuffer: 1 << 26
    })
  ),
  BASE = read('tools/fish_source.json'),
  LAYER = read(read('tools/instance.json').layer.fish);
const REF = F.ref,
  SP = new Map(F.species.map(s => [s.id, s])),
  GAME = F.species.filter(s => !s.out);
const nodes = () => F.teach.flatMap(t => [t, ...(t.sub || [])]);
const IMR27 = [
  'Damselfish',
  'Butterflyfish',
  'Angelfish',
  'Spadefish',
  'Moorish Idol',
  'Surgeonfish & Unicornfish',
  'Rabbitfish',
  'Parrotfish',
  'Wrasse',
  'Snapper',
  'Emperor',
  'Bream',
  'Groupers',
  'Sweetlips',
  'Anthias',
  'Fusilier',
  'Boxfish',
  'Goatfish',
  'Triggerfish',
  'Pufferfish',
  'Filefish',
  'Lionfish',
  'Soldierfish',
  'Cardinalfish',
  'Squirrelfish',
  'Lizardfish',
  'Sandperch'
];
const under = (a, set) => {
  for (; a != null; a = REF[a].parent) if (set.includes(a)) return true;
  return false;
};
// The genus of the species' PDF name (the teaching tree files a species by it), when the reference tree has it.
const genusNode = s => {
  const g = s.name.split(' ')[0];
  const hit = Object.entries(REF).find(([, n]) => n.rank === 'Genus' && n.name === g);
  return hit ? +hit[0] : null;
};
const placedUnder = (s, set) => under(s.ref, set) || (genusNode(s) != null && under(genusNode(s), set));

test('ids: stable, unique, never a name, never a retired one', () => {
  const ids = [...nodes().map(t => t.id), ...F.species.map(s => s.id)];
  assert.strictEqual(new Set(ids).size, ids.length, 'duplicate id');
  nodes().forEach(t => assert.match(t.id, /^t\d{2}[a-z]?$/, t.id));
  F.species.forEach(s => assert.match(s.id, /^s\d{3}$/, s.id));
  // The ids come from the source file: the build never invents or renumbers one.
  const srcIds = new Set([...SRC.teach.flatMap(t => [t, ...(t.sub || [])]).map(t => t.id), ...SRC.species.map(s => s.id)]);
  ids.forEach(id => assert.ok(srcIds.has(id), `${id} not in tools/fish_source.json`));
  const retired = [...SRC.retired.teach, ...SRC.retired.species];
  retired.forEach(id => assert.ok(!srcIds.has(id), `retired id ${id} reused`));
});

test('the 27 IMR entries are level 1, circle 1, in the order of the IMR presentation, first in the tree', () => {
  const c1 = F.teach.filter(t => t.circle === 1);
  assert.deepStrictEqual(
    c1.map(t => t.name),
    IMR27
  );
  assert.deepStrictEqual(
    F.teach.slice(0, 27).map(t => t.name),
    IMR27
  );
  c1.forEach(t => assert.strictEqual(t.level, 1, t.name));
});

// Identification groups (rule S3): the key in force for this deployment's region
// (tools/instance.json key, one of tools/fish_source.json keys; for the Indo-Pacific, the index of a reef fish ID book) is the reference for fish
// groups. Every teaching node in the game (any circle, winks aside) carries one of its groups, unless the source marks it
// as waiting (keyGroup null with keyWhy); fish.json is as `build_fish.py --regroup` gives it.
const INST = read('tools/instance.json'),
  KEY = SRC.keys.find(k => k.id === INST.key);
const BUILD = path.join(__dirname, '..', 'tools', 'build_fish.py');
// src: another base (tools/fish_source.json); layer: another layer file of the instance; inst: another tools/instance.json.
const regroupCheck = (src, layer, inst) => {
  const args = [BUILD, '--regroup', '--check'],
    tmps = [];
  for (const [flag, o] of [
    ['--src', src],
    ['--layer', layer],
    ['--instance', inst]
  ]) {
    if (!o) continue;
    const tmp = path.join(require('os').tmpdir(), `fish${flag.slice(1)}.${process.pid}.${Math.random().toString(36).slice(2)}.json`);
    fs.writeFileSync(tmp, JSON.stringify(o));
    tmps.push(tmp);
    args.push(flag, tmp);
  }
  const r = require('child_process').spawnSync('python3', args, {encoding: 'utf8'});
  tmps.forEach(t => fs.unlinkSync(t));
  return {status: r.status, out: (r.stdout || '') + (r.stderr || '')};
};
const clone = o => JSON.parse(JSON.stringify(o));

test('identification groups: the key in force, credited, its 20 groups; every node in the game in one of them', () => {
  assert.ok(KEY, 'the instance’s key names a key');
  assert.deepStrictEqual(SRC.deploy, {key: INST.key}, 'the source carries the instance’s key as deploy.key, and no region');
  assert.ok(!('deploy' in BASE), 'the base holds no deploy');
  assert.deepStrictEqual({id: F.key.id, cite: F.key.cite, short: F.key.short}, {id: KEY.id, cite: KEY.cite, short: KEY.short});
  assert.match(F.key.cite, /Reef Fish Identification – Tropical Pacific, 2nd ed\./);
  assert.deepStrictEqual(
    F.key.groups.map(g => g.n),
    Array.from({length: 20}, (_, i) => i + 1)
  );
  F.key.groups.forEach((g, i) => {
    assert.strictEqual(g.title, KEY.groups[i].title);
    assert.ok(g.pages[0] <= g.pages[1] && (i === 0 || g.pages[0] === F.key.groups[i - 1].pages[1] + 1), `pages of group ${g.n}`);
  });
  assert.strictEqual(F.groups, undefined, 'the IMR shape groups are gone');
  const nums = new Set(F.key.groups.map(g => g.n)),
    waiting = new Set(SRC.teach.filter(t => (t.keyGroup || {})[KEY.id] === null).map(t => t.id));
  F.teach
    .filter(t => !t.wink)
    .forEach(t => assert.ok(nums.has(t.group) || (waiting.has(t.id) && t.group === undefined), `${t.id} ${t.name}: group ${t.group}`));
  // The IMR look-alike pairs the book splits keep their own groups: the book's order, not the slides'.
  const g = id => F.teach.find(t => t.id === id).group;
  assert.deepStrictEqual(
    [g('t02'), g('t06'), g('t01'), g('t10'), g('t16'), g('t13'), g('t08'), g('t09'), g('t23'), g('t24'), g('t26'), g('t22'), g('t19')],
    [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 13, 16, 17]
  );
  const r = regroupCheck();
  assert.strictEqual(r.status, 0, r.out);
});

test('the clingfishes are out of circle 3 (Pierre, 2026-11-04: not in the key); no node waits for a group', () => {
  assert.ok(!F.teach.some(t => t.fam === 'Gobiesocidae' || t.id === 't62'), 'no clingfish entry');
  assert.ok(SRC.retired.teach.includes('t62') && ['s460', 's461'].every(id => SRC.retired.species.includes(id)), 'ids retired');
  assert.ok(SRC.leftOut.Gobiesocidae, 'the decision and its reason kept in leftOut');
  assert.ok(!Object.values(REF).some(n => n.name === 'Gobiesocidae'), 'no reference node left for them');
  assert.ok(!SRC.teach.some(t => Object.values(t.keyGroup || {}).includes(null)), 'no node waits for a group');
});

test('identification groups: the build fails, naming the node, on a node in the game with no group or two', () => {
  // No group: the jawfishes once their label is gone from the key.
  const a = clone(BASE);
  a.keys.find(k => k.id === KEY.id).groups.find(x => x.n === 13).labels = a.keys
    .find(k => k.id === KEY.id)
    .groups.find(x => x.n === 13)
    .labels.filter(l => l[0] !== 'Jawfishes');
  let r = regroupCheck(a);
  assert.notStrictEqual(r.status, 0);
  assert.match(r.out, /t58 Jawfishes: no group/);
  // A wait for a decision (keyGroup null) needs its keyWhy, and lets the build go on.
  a.teach.find(t => t.id === 't58').keyGroup = {[KEY.id]: null};
  r = regroupCheck(a);
  assert.match(r.out, /t58 Jawfishes: keyGroup null needs a keyWhy/);
  // Two groups: the soapfish genus of Groupers (Diploprion) moved to another group of the key.
  const b = clone(BASE),
    K = b.keys.find(k => k.id === KEY.id);
  K.groups.find(x => x.n === 7).labels.find(l => l[0] === 'Soapfishes')[1] = ['Grammistidae'];
  K.groups.find(x => x.n === 12).labels.push(['test', ['Diploprioninae']]);
  r = regroupCheck(b);
  assert.notStrictEqual(r.status, 0);
  assert.match(r.out, /t13 Groupers: two groups 7, 12/);
  // An explicit choice settles the group (the families follow that key's labels, so fish.json differs from it).
  b.teach.find(t => t.id === 't13').keyGroup = {[K.id]: 7};
  r = regroupCheck(b);
  assert.doesNotMatch(r.out, /identification groups \(rule S3/);
  assert.match(r.out, /is not as key .* gives it/);
  // A label in two groups of a key is refused.
  const c = clone(BASE);
  c.keys.find(k => k.id === KEY.id).groups[0].labels.push(['test', ['Labridae']]);
  r = regroupCheck(c);
  assert.notStrictEqual(r.status, 0);
  assert.match(r.out, /Labridae is under groups/);
  // A region with no key has no group rule.
  const d = clone(INST);
  delete d.key;
  r = regroupCheck(null, null, d);
  assert.doesNotMatch(r.out, /identification groups \(rule S3/);
  assert.match(r.out, /is not as key \(none\) gives it/);
  // A key the instance names that the source does not hold stops the build; the base never holds the deployment's key.
  const e = clone(INST);
  e.key = 'no-such-key';
  assert.match(regroupCheck(null, null, e).out, /key 'no-such-key' of tools\/instance\.json: no such key/);
  const f = clone(BASE);
  f.deploy = {region: 'Dauin', key: KEY.id};
  assert.match(regroupCheck(f).out, /tools\/fish_source\.json deploy: the deployment's \(tools\/instance\.json key\)/);
});

test('circles: 1, 2 or 3 in the game; barracudas, trumpetfishes, shrimpfishes and sweepers in circle 2; nothing silvery or pelagic in circle 1', () => {
  F.teach.forEach(t => assert.ok([1, 2, 3].includes(t.circle), t.name));
  GAME.forEach(s => assert.ok([1, 2, 3].includes(s.circle), s.name));
  F.species.filter(s => s.out).forEach(s => assert.strictEqual(s.circle, undefined, `${s.name} is out of the game`));
  const fam = s => {
    let a = s.ref;
    while (a != null && REF[a].rank !== 'Family') a = REF[a].parent;
    return a == null ? null : REF[a].name;
  };
  assert.deepStrictEqual(
    F.teach.filter(t => t.circle === 2).map(t => t.name),
    ['Barracuda', 'Trumpetfishes', 'Shrimpfishes', 'Sweepers'] // the last three: Pierre's choice
  );
  GAME.filter(s => ['Sphyraenidae', 'Carangidae', 'Mugilidae'].includes(fam(s))).forEach(s => assert.ok(s.circle > 1, s.name));
  // A species is in its family's circle, its teaching node's, whatever its source.
  F.teach.forEach(t => t.species.forEach(id => assert.strictEqual(SP.get(id).circle, t.circle, `${id} in ${t.name}`)));
});

test('circle 3: beyond IMR, each family with its reason; winks marked, with a note', () => {
  F.teach
    .filter(t => t.circle === 3)
    .forEach(t => {
      assert.ok(t.why || t.wink, `${t.name}: no reason`);
      assert.ok(['diver', 'wink'].includes(t.src), `${t.name}: src ${t.src}`);
    });
  const winks = F.teach.filter(t => t.wink);
  winks.forEach(t => assert.ok(t.circle === 3 && t.note && t.species.length, t.name));
  // The surprise card: 3 absurd distractors from our own teaching entries, a label each, two short feedback lines.
  const tids = new Set(F.teach.map(t => t.id));
  winks.forEach(t => {
    assert.strictEqual(t.wink.choices.length, 3, t.name);
    t.wink.choices.forEach(([id, label]) => assert.ok(tids.has(id) && id !== t.id && label, `${t.name}: choice ${id}`));
    ['right', 'wrong'].forEach(k => assert.ok(t.wink[k] && t.wink[k].length <= 80, `${t.name}: ${k}`));
  });
  const names = winks.flatMap(t => t.species.map(id => SP.get(id).name));
  ['Rhincodon typus', 'Alopias pelagicus'].forEach(n => assert.ok(names.includes(n), `${n} not a wink`));
  // Sources of circle 3 are listed in the source file.
  SRC.teach.filter(t => t.src === 'diver').forEach(t => t.srcs.forEach(k => assert.ok(SRC.sources[k], `${t.name}: source ${k}`)));
});

test('every teaching node maps to existing reference nodes, and holds species of its own references', () => {
  nodes().forEach(t => {
    assert.ok(t.ref.length, `${t.name}: no reference node`);
    [...t.ref, ...(t.not || [])].forEach(a => assert.ok(REF[a], `${t.name}: reference node ${a} missing`));
    t.species.forEach(id => {
      const s = SP.get(id);
      assert.ok(s && !s.out, `${t.name}: species ${id} missing or out of the game`);
      assert.ok(placedUnder(s, t.ref), `${s.name} is not under ${t.name}'s references`);
      assert.ok(!placedUnder(s, t.not || []), `${s.name} is under a reference ${t.name} leaves out`);
    });
  });
  F.teach.forEach(t =>
    (t.sub || []).forEach(u => u.species.forEach(id => assert.ok(t.species.includes(id), `${u.name}: ${id} not in ${t.name}`)))
  );
  // Each species of the game is in exactly one level-1 node; look-alikes point to teaching nodes.
  const n = new Map();
  F.teach.forEach(t => t.species.forEach(id => n.set(id, (n.get(id) || 0) + 1)));
  GAME.forEach(s => assert.strictEqual(n.get(s.id), 1, `${s.name} in ${n.get(s.id) || 0} level-1 nodes`));
  const ids = new Set(nodes().map(t => t.id));
  nodes().forEach(t => (t.look || []).forEach(([id, cue]) => assert.ok(ids.has(id) && cue, `${t.name}: look-alike ${id}`)));
  F.teach.filter(t => t.circle === 1).forEach(t => assert.ok(t.species.length, `${t.name}: no species`));
  // The teaching tree files a species by the genus of its PDF name (Chromis agilis under Chromis, not Pycnochromis).
  const chromis = F.teach[0].sub.find(u => u.name === 'Chromis');
  GAME.filter(s => s.name.startsWith('Chromis ') && F.teach[0].species.includes(s.id)).forEach(s =>
    assert.ok(chromis.species.includes(s.id), `${s.name} not under Chromis`)
  );
});

test('reference tree: accepted WoRMS names, parents exist, one root per class', () => {
  Object.entries(REF).forEach(([a, n]) => {
    assert.ok(n.name && n.rank, a);
    assert.ok(n.parent === null || REF[n.parent], `${n.name}: parent ${n.parent} missing`);
    assert.ok(!(n.syn || []).includes(n.name), `${n.name} listed as its own synonym`);
  });
  Object.values(REF)
    .filter(n => n.parent === null)
    .forEach(n => assert.strictEqual(n.rank, 'Class', n.name));
});

test('species: PDF name first, WoRMS accepted name beside it, presence, rank order', () => {
  const names = new Set();
  F.species.forEach((s, i) => {
    const n = REF[s.ref];
    assert.ok(n, `${s.name}: reference node missing`);
    assert.strictEqual(n.rank, 'Species', s.name);
    assert.strictEqual(s.now || s.name, n.name, `${s.id}: now/name is not the WoRMS accepted name`);
    assert.ok(s.now !== s.name, `${s.name}: now repeats the name`);
    assert.ok(!names.has(s.name), `${s.name} twice`);
    names.add(s.name);
    const p = s.present;
    assert.ok(Number.isInteger(p.dauin) && p.dauin >= 0 && Number.isInteger(p.dauinNI) && p.dauinNI >= 0, s.name);
    assert.strictEqual(typeof p.ph, 'boolean', s.name);
    if (!s.out) {
      assert.ok(Number.isInteger(s.inat), `${s.name}: iNaturalist id`);
      assert.strictEqual(p.ph, true, `${s.name} in the game but not confirmed in the Philippines`);
    } else assert.ok(p.ph === false || /no circle|^not confirmed near Dauin$/.test(s.out), `${s.name}: out (${s.out}) but confirmed`);
    // Confirmed near Dauin: his own there, 2+ Research Grade observers there, or the IMR reference list.
    if (s.inat) {
      assert.strictEqual(p.near, p.nearBy.length > 0, `${s.id}: near and nearBy disagree`);
      assert.strictEqual(p.nearBy.includes('imr'), !!s.pdf, `${s.id}: imr iff in the PDF list`);
      assert.strictEqual(p.nearBy.includes('observers'), p.dauinU >= 2, `${s.id}: observers iff 2+ observers near Dauin`);
    }
    // Circle 3, and every species off the IMR list (dauin, wink), only once confirmed near Dauin; such a species takes its
    // family's circle, its teaching node's.
    if (s.circle === 3 || ['dauin', 'wink'].includes(s.src))
      assert.ok(s.out || p.near, `${s.id} ${s.name}: in the game but not confirmed near Dauin`);
    if (s.out === 'not confirmed near Dauin') assert.ok(!p.near, `${s.id}: out as not confirmed near Dauin, but confirmed`);
    assert.strictEqual(s.r, i + 1, `${s.name}: species not in rank order`);
    if (!s.src || s.src === 'slides') assert.ok(s.common, `${s.name}: no common name`);
  });
  // Every species of the IMR reference PDF stays in fish.json, in the game or not (the future Fish ID Key needs them all).
  // Under its name as the PDF writes it, or as the source has it shown by Pierre's decision (`shown`).
  SRC.species
    .filter(s => !s.src)
    .forEach(s => assert.strictEqual((SP.get(s.id) || {}).name, s.shown || s.name, `PDF species ${s.id} ${s.name} missing`));
  // Cheatsheet species come first, in cheatsheet order.
  const cs = F.species.filter(s => s.cs);
  assert.deepStrictEqual(
    cs.map(s => s.cs),
    [...cs.map(s => s.cs)].sort((a, b) => a - b)
  );
  assert.ok(F.species.slice(0, cs.length).every(s => s.cs));
});

// A PDF spelling shown another way, only by Pierre's decision (tools/fish_source.json species `shown`, its reason and date
// in `shownWhy`; tools/build_fish.py shown_name): s278, printed "Neoniphon argentus" in the PDF, is shown as Neoniphon
// argenteus, the spelling of FishBase, WoRMS and iNaturalist, with no "now" note. The PDF spelling
// stays in the source's name; every lookup by id still finds the species' data (common names, facts, photos, presence),
// and the PDF spelling typed still reads as the species (a slip within the tolerance).
test('a name shown another way (s278 Neoniphon argenteus): no now, no spelling point, its data intact', () => {
  const shown = SRC.species.filter(s => s.shown);
  assert.deepStrictEqual(
    shown.map(s => s.id),
    ['s278'],
    'only the spellings Pierre decided'
  );
  shown.forEach(s => {
    const o = SP.get(s.id);
    assert.ok(s.shownWhy && /Pierre, \d{4}-\d{2}-\d{2}/.test(s.shownWhy), `${s.id}: shownWhy with Pierre's date`);
    assert.notStrictEqual(s.shown, s.name, `${s.id}: shown repeats the PDF name`);
    assert.strictEqual(o.name, s.shown, `${s.id}: fish.json name`);
    assert.ok(!o.now, `${s.id}: a now note beside a name shown as WoRMS accepts it`);
    assert.ok(!/spelling as in the PDF/.test(o.check || ''), `${s.id}: a PDF spelling point for a name no longer shown as the PDF's`);
  });
  const src = SRC.species.find(s => s.id === 's278'),
    s = SP.get('s278');
  assert.strictEqual(src.name, 'Neoniphon argentus', 'the transcription keeps the PDF spelling');
  assert.strictEqual(s.name, 'Neoniphon argenteus');
  assert.strictEqual(REF[s.ref].name, 'Neoniphon argenteus');
  assert.strictEqual(s.now, undefined);
  assert.strictEqual(s.check, undefined);
  // Its data, all found by id: common names, size and depth, presence, iNaturalist taxon, family and genus.
  // iNaturalist's default first, the PDF's (its IMR name) second and marked.
  assert.deepStrictEqual(s.cn, [['Silver squirrelfish'], ['Clearfin squirrelfish']]);
  assert.strictEqual(s.cni, 1);
  assert.strictEqual(s.common, 'Clearfin squirrelfish');
  assert.deepStrictEqual([s.size.len, s.depth.m], [24, [1, 20]]);
  assert.strictEqual(s.inat, 194741);
  assert.deepStrictEqual([s.family, s.genus, s.circle, s.out], ['f:Squirrelfishes', 'g:Neoniphon', 1, undefined]);
  assert.ok(s.present.ph && s.present.near, 'present near Dauin (the IMR list) and in the Philippines');
  const common = read('tools/fish_common.json').species.s278;
  assert.strictEqual(common.sp, 'Neoniphon argenteus');
  assert.strictEqual(common.check, undefined);
  // Its photos, by species id: the game's, the sheet's and the candidates'.
  // Not how many (curation moves that without a PR): at least one in play (fish-game.json), each under the teaching node
  // that holds s278 (fish-photos.json's first photos too, which need not hold one), and no photo of the species keyed to
  // another id or to none.
  const node = F.teach.find(t => t.species.includes('s278')).id;
  ['fish-game.json', 'fish-photos.json'].forEach(f => {
    const all = Object.entries(read(f).photos).flatMap(([k, L]) => L.map(p => [k, p])),
      mine = all.filter(([, p]) => p.sp === 's278');
    assert.ok(f !== 'fish-game.json' || mine.length >= 1, `${f}: no photo of s278`);
    mine.forEach(([k, p]) => assert.strictEqual(k, node, `${f} ${p.f}: s278 under ${k}, not ${node}`));
    all
      .filter(([, p]) => /^Neoniphon argent/.test(p.t || ''))
      .forEach(([, p]) => assert.strictEqual(p.sp, 's278', `${f} ${p.f}: a photo of ${p.t} keyed to ${p.sp}`));
  });
  // Typed: the name shown exactly, the PDF spelling as a slip of it; both read as the species.
  const C = require('../core.js'),
    X = C.treeGen(F, {}, {}),
    N = C.treeTypeNames(X.gen, C.subjectOf('fish').typeDrop, C.treeNameIndex(F)),
    m = t => C.typeMatchIn(N, t, C.typeNormAll);
  assert.deepStrictEqual([m('Neoniphon argenteus').exact, m('Neoniphon argenteus').sc], [true, ['s278']]);
  assert.deepStrictEqual([m('Neoniphon argentus').exact, m('Neoniphon argentus').sc], [false, ['s278']]);
});

test('build: shown_name and checks, a name shown another way looked up as shown, no spelling point', () => {
  const code = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(__dirname, '..', 'tools'))})
import build_fish as b
row = {'id': 's1', 'name': 'Aa bx', 'shown': 'Aa bb', 'shownWhy': 'Pierre, 2026-11-14'}
plain = {'id': 's2', 'name': 'Aa cc', 'check': 'common name as in the PDF'}
out = [b.shown_name(row), b.shown_name(plain), b.checks(row, 'exact', 'Aa bb'), b.checks(plain, 'fuzzy', 'Aa cd'),
       b.checks({'id': 's3', 'name': 'Aa d', 'as': 'Aa dd'}, 'exact', 'Aa dd')]
try:
    b.shown_name({'id': 's4', 'name': 'Aa e', 'shown': 'Aa ee'})
    out.append('no exit')
except SystemExit as e:
    out.append(str(e))
print(json.dumps(out))
`;
  const r = require('child_process').spawnSync('python3', ['-c', code], {encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(JSON.parse(r.stdout), [
    'Aa bb',
    'Aa cc',
    [],
    ['common name as in the PDF', 'spelling as in the PDF; WoRMS has Aa cd'],
    ['spelling as in the PDF; WoRMS has Aa dd'],
    'tools/fish_source.json s4: shown without shownWhy'
  ]);
});

// Species order inside an entry: the commonness index (docs/FISH_PATH.md "Species order: the commonness index",
// tools/fish_commonness.py): the most commonly met around Dauin first, each species of a teaching node with its
// index (cmi, 0-1), its sub-entries in the same order; fish.json is as `build_fish.py --commonness` gives it.
test('species order inside an entry follows the commonness index', () => {
  F.teach.forEach(t => {
    t.species.forEach(id => {
      const c = SP.get(id).cmi;
      assert.ok(typeof c === 'number' && c >= 0 && c <= 1, `${t.name}: ${id} has no commonness index`);
    });
    t.species
      .slice(1)
      .forEach((id, i) => assert.ok(SP.get(id).cmi <= SP.get(t.species[i]).cmi, `${t.name}: ${id} after a less common species`));
    (t.sub || []).forEach(u =>
      assert.deepStrictEqual(
        u.species,
        t.species.filter(id => u.species.includes(id)),
        `${t.name} / ${u.name}`
      )
    );
  });
  // The IMR 24 most sighted lead their entries unless the field counts say otherwise (weights 3 / 2 / 1): Pierre's
  // examples, the threespot dascyllus and the lemon damsel first among damselfish, the threadfin anthias
  // before the purple one.
  const name = id => SP.get(id).name;
  const dams = F.teach.find(t => t.id === 't01').species.map(name);
  assert.deepStrictEqual(dams.slice(0, 2), ['Dascyllus trimaculatus', 'Pomacentrus moluccensis']);
  assert.deepStrictEqual(
    F.teach
      .find(t => t.id === 't15')
      .species.map(name)
      .slice(0, 2),
    ['Pseudanthias huchtii', 'Pseudanthias tuka']
  );
  const r = require('child_process').spawnSync('python3', [BUILD, '--commonness', '--check'], {encoding: 'utf8'});
  assert.strictEqual(r.status, 0, (r.stdout || '') + (r.stderr || ''));
});

// The commonness index's rules on a small made-up entry (tools/fish_commonness.py, offline): an IMR 24 species first, a
// field census that records every species scores an absent one 0, a partial list scores only what it lists, observers
// are shrunk toward the entry's mean (M), and a rerun gives the same numbers.
test('commonness index: the rules on a made-up entry', () => {
  const code = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(__dirname, '..', 'tools'))})
import fish_commonness as fc
sp = lambda i, n, r, cs=None: dict(id=i, name=n, r=r, ref=0, **({'cs': cs} if cs else {}))
fish = {'species': [sp('s1', 'Aa one', 1, 24), sp('s2', 'Aa two', 2), sp('s3', 'Aa three', 3), sp('s4', 'Aa four', 4)],
        'teach': [{'id': 't1', 'name': 'T', 'species': ['s4', 's3', 's2', 's1']}], 'ref': {}}
inputs = {'params': {'weights': {'field': 3, 'imr': 2, 'inat': 1}, 'M': 5, 'decades': 2},
          'field': {'census': {'kind': 'presence', 'absent': 0, 'values': {'Aa one': 2, 'Aa two': 4}},
                    'partial': {'kind': 'count', 'absent': None, 'values': {'Aa three': 10}},
                    'off': {'kind': 'count', 'absent': 0, 'use': False, 'values': {'Aa four': 99}}}}
inat = {'species': {'s1': [1, 1, 2, 3], 's2': [2, 9, 20, 40], 's3': [3, 9, 20, 40], 's4': [4, 0, 0, 0]}}
a = fc.compute(fish, inputs, inat)['t1']
b = fc.compute(fish, inputs, inat)['t1']
print(json.dumps({'order': [i for i, _, _ in a], 'idx': {i: round(x, 4) for i, x, _ in a},
                  'sig': {i: r['signals'] for i, _, r in a}, 'same': a == b}))
`;
  const r = require('child_process').spawnSync('python3', ['-c', code], {encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout);
  assert.ok(o.same, 'a rerun gives the same numbers');
  // s1: IMR 24, half the census's best, few observers; s2: the census's best, many observers.
  assert.deepStrictEqual(o.order, ['s2', 's1', 's3', 's4']);
  assert.strictEqual(o.sig.s2.field, 1);
  assert.strictEqual(o.sig.s1.field, 0.5);
  assert.strictEqual(o.sig.s3.field, 0, 'absent from the full census: 0; the partial list alone (one species) does not count');
  assert.strictEqual(o.sig.s4.field, 0, 'a source with use false is ignored');
  assert.strictEqual(o.sig.s1.imr, 0.904);
  assert.strictEqual(o.sig.s2.inat, 1);
  assert.ok(o.sig.s3.inat === 1 && o.idx.s3 < o.idx.s1, 'same observers as s2, but no field record and no IMR 24');
  assert.ok(o.sig.s4.inat === 0, 'no observer anywhere: 100x below the top or more');
});

// A field source naming a species by a WoRMS synonym finds it whether the reference tree's keys are str (fish.json read
// back) or int (the full build's fresh tree): Flavocaranx bajad, "Carangoides bajad" in the field counts, gets the same
// index from both builds.
// iNaturalist's taxon search misses some short names (Foa fo: 30 "foam" taxa); the build then asks the autocomplete, and
// only then (a name the search finds is asked once).
test('build: a species the iNaturalist search misses is found by the autocomplete', () => {
  const code = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(__dirname, '..', 'tools'))})
import build_fish as b
asked = []
class Net:
    def get(self, url):
        asked.append(url.split('/v2/')[1].split('?')[0])
        fo = {'id': 896389, 'name': 'Foa fo', 'rank': 'species', 'ancestor_ids': [1, 2]}
        foam = {'id': 1, 'name': 'Tiarella', 'rank': 'genus', 'ancestor_ids': [1, 47126]}
        cx = {'id': 7, 'name': 'Chromis x', 'rank': 'species', 'ancestor_ids': [1, 2]}
        return {'results': [cx] if 'Chromis' in url else [fo] if 'autocomplete' in url else [foam]}
b.NET = Net()
print(json.dumps([b.inat_taxon('Foa fo', 'Species'), asked[:], (asked.clear(), b.inat_taxon('Chromis x', 'Species'))[1], asked]))
`;
  const r = require('child_process').spawnSync('python3', ['-c', code], {encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stderr);
  const [fo, a1, , a2] = JSON.parse(r.stdout);
  assert.deepStrictEqual(fo, [896389, 'Foa fo']);
  assert.deepStrictEqual(a1, ['taxa', 'taxa/autocomplete']);
  assert.deepStrictEqual(a2, ['taxa'], 'found by the search: no autocomplete');
});

test('commonness names: a synonym is found with str or int reference keys', () => {
  const code = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(__dirname, '..', 'tools'))})
import fish_commonness as fc
s = dict(id='s1', name='Bb one', ref=7)
out = [fc.Names({'species': [s], 'ref': {k: {'syn': ['Aa one']}}}).find(s, {fc.key('Aa one'): 5}) for k in ('7', 7)]
print(json.dumps(out))
`;
  const r = require('child_process').spawnSync('python3', ['-c', code], {encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(JSON.parse(r.stdout), [5, 5]);
});

// Two species of the index on one iNaturalist taxon (as s104 / s105 both on 559534) get the same counts, in
// whatever order they come; fetch() uses the client it is given.
test('commonness fetch: species sharing an iNaturalist taxon all get its counts', () => {
  const code = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(__dirname, '..', 'tools'))})
import fish_commonness as fc
class Fake:
    def get(self, url):
        if 'species_counts' in url:
            return {'total_results': 1, 'results': [{'count': 5, 'taxon': {'id': 7, 'ancestor_ids': [1, 7]}}]}
        return {'total_results': 3}
out = {}
for order in (['a', 'b'], ['b', 'a']):
    fish = {'species': [{'id': 'a', 'inat': 7}, {'id': 'b', 'inat': 7}], 'teach': [{'id': 't', 'name': 'T', 'species': order}]}
    out[''.join(order)] = fc.fetch(fish, Fake())
print(json.dumps(out))
`;
  const r = require('child_process').spawnSync('python3', ['-c', code], {encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout);
  for (const k of ['ab', 'ba']) assert.deepStrictEqual(o[k], {a: [7, 3, 3, 3], b: [7, 3, 3, 3]}, k);
});

// The starter core and the judged photos (judging/FISH.md, tools/fish_judge.py).
const PH = read('fish-photos.json').photos,
  GM = require('../core.js').treeGameRead(read('fish-game.json')).photos,
  JUDGE = read('tools/fish_judge.json');
test('start: the starter core, four easy circle-1 entries from Pierre’s fish-ID design, in fish.json and its source', () => {
  const byId = new Map(F.teach.map(t => [t.id, t]));
  assert.deepStrictEqual(F.start, SRC.start);
  assert.deepStrictEqual(F.start.map(id => byId.get(id).name).sort(), [
    'Angelfish',
    'Butterflyfish',
    'Damselfish',
    'Surgeonfish & Unicornfish'
  ]);
  F.start.forEach(id => assert.strictEqual(byId.get(id).circle, 1, id));
  // dimorph: only where the presentation's phase lines say the sexes or phases differ.
  F.teach
    .filter(t => t.dimorph)
    .forEach(t =>
      assert.ok(
        (t.phase || []).some(l => /males|phase/i.test(l)),
        t.name
      )
    );
  assert.deepStrictEqual(
    F.teach.filter(t => t.dimorph).map(t => t.name),
    ['Parrotfish', 'Anthias']
  );
});
// judging/FISH.md "Caps" and "Reference photos", the same rule as tools/fish_judge.py cap(): a reference photo (rep) gets
// the flag r and no ease point (one judgement per photo, whatever its route in).
// The typed flags j c a w (w, a visible watermark or text), as tools/fish_judge.py CODE; w caps nothing. Strong blur
// (clarity b) at most 2 (judging/FISH.md "Strong blur", 2026-11-19). A juvenile (j) caps nothing (Q435, 2026-11-19).
// A head-on, tail or top view and a partial fish at most 4 (Q458 step 1, 2026-11-23); in a typical-look family (typ:
// TYPICAL below) partial and camouflage cap nothing (Q456, 2026-11-23). In a family whose reference view is the top view
// (top: TOP below, judging/FISH.md "The reference view", 2026-12-11) the top view caps nothing and the side view is at most 4.
const CODE = /^([pohtd])([01])([gdn])([0-3])([smb])([lms])([1smxok])([jcaw]*)([1-5])$/;
const offView = (v, top) => (top ? /[htp]/ : /[htd]/).test(v);
const capOf = (code, phase, rep, typ, top) => {
  const [, v, w, l, k, cl, , n, fl0, e0] = code.match(CODE),
    fl = fl0 + (phase ? 'p' : '') + (rep ? 'r' : ''),
    part = w === '0' && !typ;
  let e = +e0;
  if (n === 'x' || k === '3' || cl === 'b') e = Math.min(e, 2);
  if (/a/.test(fl) || (/c/.test(fl) && !typ) || l === 'n' || k === '2') e = Math.min(e, 3);
  if (offView(v, top) || part) e = Math.min(e, 4);
  return {e, jt: code.slice(0, 7) + fl};
};
// The typical-look families and the families whose reference view is the top view, as the tool reads them on the
// repository (tools/fish_judge.py typical_now and top_now: the rules themselves are tested below on made-up pools).
const LOOKS = (() => {
  const r = require('child_process').spawnSync(
    'python3',
    [
      '-c',
      `import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(__dirname, '..', 'tools'))})
import fish_judge as J
print(json.dumps([sorted(J.typical_now()), sorted(J.top_now())]))`
    ],
    {encoding: 'utf8', maxBuffer: 1 << 24}
  );
  assert.strictEqual(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
})();
const TYPICAL = new Set(LOOKS[0]),
  TOP = new Set(LOOKS[1]);
const SPN = new Map(F.species.map(s => [s.id, [s.name, s.now].filter(Boolean)]));
// The test's copy of the caps (capOf) and tools/fish_judge.py cap() agree, strong blur included (2026-11-19), the
// softened partial and views and the typical look too (2026-11-23).
test('the caps: the test copy and tools/fish_judge.py cap() agree; strong blur (b) at most 2, soft (m) and juveniles uncapped', () => {
  // [code, typical-look family], then the ease after the caps.
  const cases = [
    ['p1g0sl15', false, 5],
    ['p1g0ml15', false, 5],
    ['p1g0bl15', false, 2],
    ['p1g0bl13', false, 2],
    ['p1g0bl11', false, 1],
    ['h1g0bl15', false, 2],
    ['p1g0bl1j5', false, 2],
    ['p1n0bl15', false, 2],
    ['p1g0sls5', false, 5],
    ['p1g0sl1j5', false, 5],
    ['p1g0sl1j4', false, 4],
    ['p1g0sl1jc5', false, 3],
    // Q458 step 1: partial and the head-on, tail and top views one step (at most 4); the other cap-3 tags unchanged.
    ['p0g0ml15', false, 4],
    ['h1g0sl15', false, 4],
    ['t1g0sl15', false, 4],
    ['d1g0sl15', false, 4],
    ['h0g0sl14', false, 4],
    ['p0g0sl13', false, 3],
    ['p1g0sl1c5', false, 3],
    ['p1g0sl1a5', false, 3],
    ['p1n0sl15', false, 3],
    ['p1g2sl15', false, 3],
    ['p0g3sl15', false, 2],
    // Q456: in a typical-look family, partial and camouflage cap nothing; the other caps hold.
    ['p0g0sl15', true, 5],
    ['p1g0sl1c5', true, 5],
    ['p0g0sl1c5', true, 5],
    ['h0g0sl1c5', true, 4],
    ['p0g0sl1ca5', true, 3],
    ['p0n0sl1c5', true, 3],
    ['p0g0bl1c5', true, 2],
    ['p0g0sl1c3', true, 3],
    // The reference view (2026-12-11): in a top-view family the top view caps nothing, the side view is at most 4, the
    // oblique (three-quarters from above) and the other caps as anywhere.
    ['d1g0sl15', false, 5, true],
    ['p1g0sl15', false, 4, true],
    ['o1g0sl15', false, 5, true],
    ['h1g0sl15', false, 4, true],
    ['d0g0sl1c5', true, 5, true],
    ['d1g0sl1c5', false, 3, true],
    ['d1g2sl15', false, 3, true]
  ];
  const r = require('child_process').spawnSync(
    'python3',
    [
      '-c',
      `import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(__dirname, '..', 'tools'))})
from fish_judge import cap
print(json.dumps([list(cap(c, False, typical=t, top=d)) for c, t, d in json.loads(sys.argv[1])]))`,
      JSON.stringify(cases.map(([c, t, , d]) => [c, t, !!d]))
    ],
    {encoding: 'utf8'}
  );
  assert.strictEqual(r.status, 0, r.stderr);
  const py = JSON.parse(r.stdout);
  cases.forEach(([c, t, e, d], i) => {
    const js = capOf(c, false, null, t, d);
    assert.deepStrictEqual(py[i], [js.e, js.jt], `${c} typical ${t} top ${!!d}: python and the test copy`);
    assert.strictEqual(py[i][0], e, `${c} typical ${t} top ${!!d}`);
  });
});
// The typical-look rule (Q456): a declared rule on the photos in play, never a hand list. tools/fish_judge.py
// typical_look on a made-up pool (the line at half, a species counted for its first level-1 entry); pool: a family with
// fewer than POOL_MIN photos in play read on its judged photos instead (2026-12-11).
test('the typical-look families: at least half of the photos partial or camouflaged, on the photos in play or, for a family with few, its judged photos', () => {
  const fish = {
      teach: [
        {id: 'a', level: 1, species: ['s1', 's2']},
        {id: 'b', level: 1, species: ['s3', 's1']},
        {id: 'c', level: 1, species: ['s4']},
        {id: 'd', level: 2, species: ['s5']}
      ]
    },
    recs = [
      {sp: 's1', jt: 'p0g0sl1'},
      {sp: 's2', jt: 'p1g0sl1'},
      {sp: 's3', jt: 'p1g0sl1'},
      {sp: 's3', jt: 'p1g0sl1c'},
      {sp: 's3', jt: 'p1g0sl1'},
      {sp: 's4', jt: 'p1g0sl1jc'},
      {sp: 's5', jt: 'p0g0sl1'},
      {sp: 's9', jt: 'p0g0sl1'}
    ];
  // The pool, at a floor of 2: e has 2 photos in play (its candidates, all camouflaged, are not read); f has 1 in play
  // and 2 judged candidates, plus a reference photo filed under it (t), so its 4 judged photos are read.
  const fish2 = {
      teach: [
        {id: 'e', level: 1, species: ['s6']},
        {id: 'f', level: 1, species: ['s7']}
      ]
    },
    play = [
      {sp: 's6', jt: 'p1g0sl1'},
      {sp: 's6', jt: 'p1g0sl1'},
      {sp: 's7', jt: 'p1g0sl1'}
    ],
    judged = [
      ...play,
      {sp: 's6', jt: 'd1g0sl1c'},
      {sp: 's6', jt: 'd1g0sl1c'},
      {sp: 's6', jt: 'd1g0sl1c'},
      {sp: 's7', jt: 'd1g0sl1c'},
      {sp: 's7', jt: 'd0g0sl1'},
      {t: 'f', jt: 'd1g0sl1c'}
    ];
  const r = require('child_process').spawnSync(
    'python3',
    [
      '-c',
      `import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(__dirname, '..', 'tools'))})
import fish_judge as J
a = json.loads(sys.argv[1])
P = J.pool(a['fish2'], a['play'], a['judged'], floor=2)
print(json.dumps([sorted(J.typical_look(a['fish'], a['recs'])), sorted(J.typical_look(a['fish2'], P)), len(P)]))`,
      JSON.stringify({fish, recs, fish2, play, judged})
    ],
    {encoding: 'utf8', maxBuffer: 1 << 24}
  );
  assert.strictEqual(r.status, 0, r.stderr);
  const [made, pooled, n] = JSON.parse(r.stdout);
  // a: 1 of 2 (the line itself: in); b: 1 of 3 (out); c: 1 of 1; d is no level-1 entry, s9 in no entry.
  assert.deepStrictEqual(made, ['a', 'c']);
  // e: 0 of its 2 photos in play (out); f: 3 of its 4 judged photos (in).
  assert.deepStrictEqual(pooled, ['f']);
  assert.strictEqual(n, 6, "e's 2 photos in play and f's 4 judged photos");
});
// The first import of a new family (Codex on #1927): the judged photos come from the judging files themselves
// (judging/fish/<species>.json), so the judgements being imported decide the family's look before data/suggest.json
// holds them; a made-up repository with no photo in play, no reference photo and an empty data/suggest.json.
test('the typical look of a new family: read from its judging files before data/suggest.json holds them', () => {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'typical-')),
    put = (f, x) => (fs.mkdirSync(path.dirname(path.join(dir, f)), {recursive: true}), fs.writeFileSync(path.join(dir, f), x));
  put('fish.json', JSON.stringify({teach: [{id: 'f', level: 1, species: ['s7']}]}));
  put(
    'judging/fish/s7.json',
    JSON.stringify({
      photos: {
        'fish-s7-cand-1': {code: 'd1g0sl1c3', keep: 'best'},
        'fish-s7-cand-2': {code: 'd0g0sl12', keep: 'best'},
        'fish-s7-cand-3': {code: 'd1g0sl14', keep: 'best'}
      }
    })
  );
  put('data/suggest.json', JSON.stringify({fish: {}}));
  const r = require('child_process').spawnSync(
    'python3',
    [
      '-c',
      `import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(__dirname, '..', 'tools'))})
import fish_judge as J
L = J.looks_now(sys.argv[1])
print(json.dumps([sorted(L['typical']), len(L['pool'])]))`,
      dir
    ],
    {encoding: 'utf8'}
  );
  fs.rmSync(dir, {recursive: true, force: true});
  assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(JSON.parse(r.stdout), [['f'], 3], '2 of its 3 judged photos partial or camouflaged: typical');
});
// The reference view (judging/FISH.md "The reference view", 2026-12-11): declared by taxon from the external sources of
// the reference poses study (tools/fish_judge.py TOP_VIEW), never from our photos; an entry takes the top view when its
// family or one of its wfam is declared. Each declared family names a level-1 entry, so the list cannot go stale unseen.
test('the reference view: the families the sources show from above take the top view, by fam or wfam, level-1 entries only', () => {
  const fish = {
    teach: [
      {id: 'x', level: 1, fam: 'Soleidae'},
      {id: 'y', level: 1, fam: 'Bothidae', wfam: ['Bothidae', 'Paralichthyidae']},
      {id: 'w', level: 1, fam: 'Labridae', wfam: ['Pleuronectidae']},
      {id: 'z', level: 1, fam: 'Scorpaenidae'},
      {id: 'v', level: 2, fam: 'Dasyatidae'}
    ]
  };
  const r = require('child_process').spawnSync(
    'python3',
    [
      '-c',
      `import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(__dirname, '..', 'tools'))})
import fish_judge as J
print(json.dumps([sorted(J.top_view(json.loads(sys.argv[1]))), sorted(J.TOP_VIEW)]))`,
      JSON.stringify(fish)
    ],
    {encoding: 'utf8'}
  );
  assert.strictEqual(r.status, 0, r.stderr);
  const [made, taxa] = JSON.parse(r.stdout);
  assert.deepStrictEqual(made, ['w', 'x', 'y']);
  const fams = new Set(F.teach.filter(t => t.level === 1).flatMap(t => [t.fam, ...(t.wfam || [])]));
  taxa.forEach(f => assert.ok(fams.has(f), `${f}: a declared family no level-1 entry carries`));
  assert.ok(TOP.size > 0, 'top_now finds the declared families in fish.json');
});
// The top view given its step back, once (judging/FISH.md "The reference view"; Pierre, 2026-12-12 06:24: «le jugement,
// il a déjà établi la pose. Donc là, c'est quelque chose de programmatique»): tools/judging_fish.py refview_fix on a
// made-up repository. In a top-view family, a code from above typed under the one-step rule gets one point back, at
// most 5, in its single judgement (the candidate file; a reference code with no candidate copy); the other views, the
// families typed against the top view already (typed_against) and the other families keep their codes; it runs once.
test('the reference view, programmatic: a code from above typed under the step gets it back once, in its single judgement', () => {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'refview-')),
    put = (f, x) => (fs.mkdirSync(path.dirname(path.join(dir, f)), {recursive: true}), fs.writeFileSync(path.join(dir, f), x));
  put(
    'fish.json',
    JSON.stringify({
      teach: [
        {id: 'ts', level: 1, fam: 'Soleidae', species: ['s1']},
        {id: 'tf', level: 1, fam: 'Bothidae', species: ['s2']},
        {id: 'tw', level: 1, fam: 'Labridae', species: ['s3']}
      ]
    })
  );
  put(
    'judging/fish/s1.json',
    '{\n "photos": {\n  "fish-s1-cand-11": {"code": "d1g0sl14", "keep": "best"},\n  "fish-s1-cand-12": {"code": "d1g0sl1c5", "keep": "best"},\n  "fish-s1-cand-13": {"code": "p1g0sl15", "keep": "best"},\n  "fish-s1-cand-14": {"code": "d1g0bl11", "keep": "best"}\n }\n}\n'
  );
  put('judging/fish/s2.json', '{\n "photos": {\n  "fish-s2-cand-21": {"code": "d1g0sl14", "keep": "best"}\n }\n}\n');
  put('judging/fish/s3.json', '{\n "photos": {\n  "fish-s3-cand-31": {"code": "d1g0sl14", "keep": "best"}\n }\n}\n');
  // fi11: the reference copy of fish-s1-cand-11 (left to `one`); fi15: a reference photo with no candidate copy.
  put('tools/fish_judge.json', '{\n"photos": {\n"ts": {"fi11": "d1g0sl14", "fi15": "d1g1sl13"},\n"tw": {"fi35": "d1g0sl14"}\n}\n}\n');
  put('judging/fish-refview.json', JSON.stringify({typed_against: {tf: 'judged against the top view'}, photos: {}}));
  const r = require('child_process').spawnSync(
    'python3',
    [
      '-c',
      `import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(__dirname, '..', 'tools'))})
import judging_fish as JF
d = sys.argv[1]
out = JF.refview_fix(d, day='2026-12-12')
again = ''
try:
    JF.refview_fix(d)
except SystemExit as e:
    again = str(e)
rd = lambda f: json.load(open(d + '/' + f))
print(json.dumps({'out': [list(x) for x in out], 'again': again, 's1': rd('judging/fish/s1.json'), 's2': rd('judging/fish/s2.json'),
  's3': rd('judging/fish/s3.json'), 'ref': rd('tools/fish_judge.json'), 'rec': rd('judging/fish-refview.json')}))`,
      dir
    ],
    {encoding: 'utf8'}
  );
  fs.rmSync(dir, {recursive: true, force: true});
  assert.strictEqual(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout),
    code = (J, f) => J.photos[f].code;
  assert.deepStrictEqual(
    ['fish-s1-cand-11', 'fish-s1-cand-12', 'fish-s1-cand-13', 'fish-s1-cand-14'].map(f => code(o.s1, f)),
    ['d1g0sl15', 'd1g0sl1c5', 'p1g0sl15', 'd1g0bl12'],
    'from above one point back, at most 5; the side view as it is (the cap does its step); the codes are the judge’s tags'
  );
  assert.strictEqual(code(o.s2, 'fish-s2-cand-21'), 'd1g0sl14', 'a family typed against the top view: no double step');
  assert.strictEqual(code(o.s3, 'fish-s3-cand-31'), 'd1g0sl14', 'a family whose reference view is the side view');
  assert.deepStrictEqual(
    o.ref.photos,
    {ts: {fi11: 'd1g0sl14', fi15: 'd1g1sl14'}, tw: {fi35: 'd1g0sl14'}},
    'a reference copy is left to `one`'
  );
  assert.deepStrictEqual(o.rec.photos, {
    'fish-s1-cand-11': ['d1g0sl14', 'd1g0sl15'],
    'fish-s1-cand-14': ['d1g0bl11', 'd1g0bl12'],
    fi15: ['d1g1sl13', 'd1g1sl14']
  });
  assert.strictEqual(o.rec.done, '2026-12-12');
  assert.match(o.again, /runs once/);
  // On the repository: every recorded change is one point up from above, in a top-view family not typed against it.
  const R = read('judging/fish-refview.json');
  assert.ok(R.done && Object.keys(R.photos).length > 0, 'the step was given back on the repository');
  Object.entries(R.photos).forEach(([f, [a, b]]) => {
    assert.ok(a[0] === 'd' && b === a.slice(0, -1) + Math.min(5, +a.slice(-1) + 1), `${f}: ${a} -> ${b}`);
  });
});
test('judged photos: every code valid and once, crops inside the photo, 5 very easy photos in play per circle-1 entry', () => {
  const c1 = F.teach.filter(t => t.level === 1 && t.circle === 1 && !t.wink).map(t => t.id),
    codes = {};
  Object.entries(JUDGE.photos).forEach(([tid, m]) =>
    Object.entries(m).forEach(([f, c]) => {
      assert.match(c, CODE, `${f}: code ${c}`);
      assert.ok(!(f in codes), `${f} judged twice`);
      codes[f] = [tid, c];
    })
  );
  // Crops: proposals in curation.json's format, inside the photo, for judged photos only.
  Object.entries(JUDGE.crops).forEach(([f, c]) => {
    assert.ok(f in codes, `${f}: a crop without a judgement`);
    assert.ok(c.length === 4 && c[0] >= 0 && c[1] >= 0 && c[2] <= 1 && c[3] <= 1 && c[0] < c[2] && c[1] < c[3], `${f}: crop ${c}`);
  });
  // Every circle-1 entry has at least 5 very easy photos in play, so its first questions take turns among them (the draw
  // strongly favours them at the start); fish-game.json alone holds them (no remote photo joins an entry short of them).
  c1.forEach(id => assert.ok((GM[id] || []).filter(p => p.e >= 4).length >= 5, `${id}: fewer than 5 very easy photos in play`));
  // The rubric's caps on the judged codes (the night livery, camouflage outside a typical-look family, out of water, an
  // unclear subject: never among the very easy photos; partial and head / tail / top views: never at 5, partial
  // uncapped in a typical-look family; the views off the family's reference view).
  Object.values(codes).forEach(([tid, c]) => {
    const typ = TYPICAL.has(tid),
      top = TOP.has(tid),
      {e, jt} = capOf(c, false, null, typ, top);
    if ((/c/.test(jt.slice(7)) && !typ) || /a/.test(jt.slice(7)) || jt[2] === 'n' || jt[3] >= '2' || jt[6] === 'x')
      assert.ok(e <= 3, `${tid} ${c}: ease ${e}`);
    if (offView(jt[0], top) || (jt[1] === '0' && !typ)) assert.ok(e <= 4, `${tid} ${c}: ease ${e}`);
    if (jt[4] === 'b') assert.ok(e <= 2, `${tid} ${c}: strong blur at ease ${e}`);
  });
});

// The curated photos (tools/fish_game.py): every photo Pierre put in play carries the rubric's code and
// an ease; where that ease is the pass's (Pierre did not change it in the admin), the caps hold, so no night livery,
// partial fish or camouflage reaches the very easy photos of the first questions. Checked on the list a run would
// write (fish_game.py plan, nothing downloaded) and on the game as it plays (core.js treePhotos: fish-game.json alone):
// every circle-1 entry keeps at least 5 very easy photos.
test('curated photos: a valid code and ease for each, the caps where the ease is the pass’s; 5 very easy per circle-1 entry', () => {
  const {execFileSync} = require('child_process'),
    C = require('../core.js'),
    S = read('data/suggest.json').fish || {},
    // The curation as the build reads it (tools/fish_game.py read_cur: the auto-sort's proposals read the newer judgement).
    {plan, fish: FC} = JSON.parse(
      execFileSync(
        'python3',
        [
          '-c',
          `import sys, json; sys.path.insert(0, 'tools')
import fish_game as G
L = lambda f, d=None: G.load('.', f, d)
fish, cur, cand, sug, refs, codes, crops, rkeep = G.inputs('.')
todo, keep, _ = G.plan(fish, cur, cand, sug, L('fish-game.json', {'photos': {}}), refs, codes, crops, rkeep=rkeep)
print(json.dumps({'plan': [r for r, _, _ in todo] + list(keep.values()), 'fish': cur.get('fish') or {}}))`
        ],
        {cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 64 << 20}
      )
    ),
    entry = new Map(F.teach.flatMap(t => (t.species || []).map(s => [s, t.id]))),
    // A species' first level-1 entry, as tools/fish_judge.py typical_shares counts it.
    first = new Map();
  F.teach.filter(t => t.level === 1).forEach(t => (t.species || []).forEach(s => first.has(s) || first.set(s, t.id)));
  // Pierre's adds in play, then the photos that entered by themselves (candidates judged sure, reference-level photos;
  // tests/fishgame.test.js checks the routes on a fixture). A species met only on the surprise cards keeps its 5 best
  // (tools/fish_game.py wink_trim, tests/winkstock.test.js), the auto-sort's adds among the others.
  const wink = new Set(F.teach.filter(t => t.wink).flatMap(t => t.species || []));
  // An add is in play while data/fish-cand.json still holds its photo (tools/fish_game.py in_play). The weekly licence
  // refresh takes a photo whose new licence the rules refuse out of every fish list, an add of his with it
  // (tools/licences.py; docs/spec/data.md "The licence refresh"): such an add is out of play, and out of every list.
  const REC = new Map(Object.values(read('data/fish-cand.json').cand || {}).flatMap(L => L.map(p => [p.f, p]))),
    adds = Object.keys(FC.add || {}).filter(
      f => !wink.has(FC.add[f]) && C.treePhotoOn(FC, f, FC.add[f]) && !C.treeOther((FC.tags || {})[f], (S[f] || {}).jt)
    ),
    left = adds.filter(f => !(REC.get(f) || {}).src);
  assert.strictEqual(
    plan.filter(p => !p.auto && !wink.has(p.sp)).length,
    adds.length - left.length,
    'every photo Pierre has in play is listed, but other species one could take for the subject (Q323)'
  );
  // The adds that left: their photo is in no fish list at all, as the licence refresh leaves it (its photo id, under any
  // name: a candidate, a reference photo, a game record, a first or sheet-only photo).
  const ids = new Set(),
    walk = v =>
      Array.isArray(v)
        ? v.forEach(walk)
        : v && typeof v === 'object' && (typeof v.f === 'string' ? ids.add(C.treePid(v.f)) : Object.values(v).forEach(walk));
  ['data/fish-cand.json', 'tools/fish_refs.json', 'fish-game.json', 'fish-photos.json'].forEach(f => walk(read(f)));
  plan.forEach(walk);
  left.forEach(f => assert.ok(!ids.has(C.treePid(f)), `${f}: Pierre's add has no candidate record, yet its photo is still listed`));
  // Pierre's own photos sit outside the limit (REE-412: the one rule, autosort.js towardTarget).
  const {towardTarget} = require('../autosort.js');
  wink.forEach(s =>
    assert.ok(plan.filter(p => p.sp === s && towardTarget(p)).length <= 5, `${s}: a surprise-only species keeps 5 photos beside his`)
  );
  assert.ok(plan.some(p => p.auto === 'cand') && plan.some(p => p.auto === 'ref'), 'and the photos in play by themselves');
  plan.forEach(p => {
    // The judged tags with their flags (the phase p and reference r flags included), then the ease.
    assert.match(p.jt + String(p.e), /^[pohtd][01][gdn][0-3][smb][lms][1smxok][jcawpr]*[1-5]$/, `${p.f}: code ${p.jt} ease ${p.e}`);
    const pass = !(p.f in (FC.ease || {})) || (S[p.f] && S[p.f].e === FC.ease[p.f] && S[p.f].jt === FC.tags[p.f]);
    if (!pass) return; // Pierre's own values stand (an ease he set is his choice)
    const fl = p.jt.slice(7),
      typ = TYPICAL.has(first.get(p.sp)), // a typical-look family: partial and camouflage cap nothing (Q456)
      top = TOP.has(first.get(p.sp)); // a top-view family: the side view takes the top view's step
    if (p.jt[6] === 'x' || p.jt[3] === '3' || p.jt[4] === 'b') assert.ok(p.e <= 2, `${p.f}: ${p.jt} at ease ${p.e}`);
    if (/a/.test(fl) || (/c/.test(fl) && !typ) || p.jt[2] === 'n' || p.jt[3] === '2') assert.ok(p.e <= 3, `${p.f}: ${p.jt} at ease ${p.e}`);
    if (offView(p.jt[0], top) || (p.jt[1] === '0' && !typ)) assert.ok(p.e <= 4, `${p.f}: ${p.jt} at ease ${p.e}`);
  });
  // The game once the workflow has downloaded the plan (fish-game.json is filled after a Publish): by teaching entry, as
  // tools/fish_game.py lays it out; treeGen gives each photo to its species' family.
  const G = {};
  plan.forEach(p => (G[entry.get(p.sp)] = G[entry.get(p.sp)] || []).push(p));
  const X = C.treeGen(F, C.treePhotos(PH, G, {...read('curation.json'), fish: FC}));
  X.c1.forEach(id => assert.ok(X.gen[id].views.wide.filter(p => p.e >= 4).length >= 5, `${id}: fewer than 5 very easy photos in the game`));
});

test('juvenile classes: every circle-1 entry classed, with sources, as in the source file (research note of 2026-11-04)', () => {
  const c1 = F.teach.filter(t => t.level === 1 && t.circle === 1 && !t.wink),
    SJ = Object.fromEntries(SRC.teach.map(t => [t.id, t.juv]));
  c1.forEach(t => {
    const j = t.juv;
    assert.ok(j && ['A', 'B', 'C', 'mixed', 'ns'].includes(j.cls), `${t.id}: juvenile class`);
    assert.deepStrictEqual(j, SJ[t.id], `${t.id}: fish.json juv differs from tools/fish_source.json`);
    if (j.cls !== 'ns') assert.ok((j.src || []).length && j.src.every(u => /^https:\/\//.test(u)), `${t.id}: sources`);
    if (j.cls === 'mixed') assert.ok((j.early || []).length + (j.late || []).length, `${t.id}: mixed without genera`);
    // Mimicry is a hypothesis (Pierre): never stated as a fact.
    assert.ok(!/\bmimic/i.test(JSON.stringify(j)), `${t.id}: mimicry stated as a fact`);
    // early / late name genera or species of the entry.
    const names = t.species.flatMap(id => SPN.get(id) || []);
    [...(j.early || []), ...(j.late || [])].forEach(x =>
      assert.ok(
        names.some(n => n === x || n.startsWith(x + ' ')),
        `${t.id}: ${x} is no species or genus of the entry`
      )
    );
  });
  assert.deepStrictEqual(
    c1.filter(t => t.juv.cls === 'A').map(t => t.name),
    ['Spadefish', 'Sweetlips', 'Boxfish']
  );
  assert.deepStrictEqual(
    c1.filter(t => t.juv.cls === 'B').map(t => t.name),
    ['Parrotfish', 'Emperor']
  );
  ['t04', 't14'].forEach(id => assert.match(c1.find(t => t.id === id).juv.by, /^Pierre, 2026-11-04/));
});

// Curated common names (1 to 3 per species, published as selected; docs/FISH_PATH.md "Common names";
// tools/fish_common.py): the count, the PDF's name first (rule C1), the sources, no name listed twice and
// the selection's --check are in tests/fishcommon.test.js with fish.json cn and the game's use of them; here, the
// selection's own rules.
test('common names: a PDF slip shows the FishBase spelling, the PDF form accepted; no third rule', () => {
  const P = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools', 'fish_common.json'), 'utf8')).species;
  // The IMR name (imr: its place; iNaturalist's default comes first).
  assert.strictEqual(P.s132.names[P.s132.imr].name, "Russell's snapper");
  assert.ok(P.s132.names[P.s132.imr].alt.includes('Russelss’s snapper'));
  assert.strictEqual(P.s008.names[P.s008.imr].name, 'Eastern triangular butterflyfish');
  assert.ok(P.s008.names[P.s008.imr].alt.includes('Eastern triangular'));
});

// FishBase's main name counts as FishBase evidence even with no comnames record (Chromis agilis); a
// name accepted as a spelling (alt) counts in the shared-name check (Dascyllus trimaculatus' "Three spot damsel" is
// Pomacentrus tripunctatus' PDF name); a spelling that links two groups merges them (Antennarius striatus).
test('common names: FishBase main name, shared spellings, linked spellings', () => {
  const P = read('tools/fish_common.json').species,
    SRC_NAMES = read('tools/fish_common_src.json').species;
  const norm = n => n.toLowerCase().replace(/[\s\-‐‑'’`]/g, '');
  const keys = p => p.names.flatMap(n => [n.name, ...(n.alt || [])]).map(norm);
  assert.ok(keys(P.s088).includes('agilechromis'), 'Chromis agilis: Agile chromis proposed');
  assert.ok(!keys(P.s084).includes('threespotdamsel'), 'Dascyllus trimaculatus: no spelling of another species’ name');
  const ant = P.s386.names.find(n => [n.name, ...(n.alt || [])].map(norm).includes('striateanglerfish'));
  assert.ok(
    ant && [ant.name, ...(ant.alt || [])].map(norm).includes('stripedangler'),
    'Antennarius striatus: one name, its spellings merged'
  );
});

// The game's units (docs/reviews/2026-11-06-fish-units-plan.md): the book's
// families, then genera and species; the IMR course a tag (imr: IMR's name) on the families and genera it teaches.
test('families: the book’s, every game species in exactly one, Amphiprion in the Damselfishes, Diploprion in the Soapfishes', () => {
  const FAM = new Map(F.families.map(f => [f.id, f])),
    GEN = new Map(F.genera.map(g => [g.id, g])),
    labels = new Set(SRC.keys.find(k => k.id === KEY.id).groups.flatMap(g => g.labels.map(l => l[0])));
  assert.strictEqual(FAM.size, F.families.length, 'family ids unique');
  F.families.forEach(f => {
    assert.match(f.id, /^f:[A-Za-z]+$/, f.id + ': letters only after f:');
    assert.ok(f.sci.length, f.id + ': its scientific names');
    assert.ok(labels.has(f.name) || f.wink, f.id + ': a label of the key in force (or a wink with none)');
    f.genera.forEach(g => assert.strictEqual(GEN.get(g).family, f.id, g + ' in ' + f.id));
  });
  const seen = new Map();
  F.families.forEach(f => f.species.forEach(s => (assert.ok(!seen.has(s), s + ' in two families'), seen.set(s, f.id))));
  GAME.forEach(s => {
    assert.strictEqual(seen.get(s.id), s.family, s.name + ': in its family');
    assert.strictEqual(s.genus, 'g:' + s.name.split(' ')[0], s.name + ': its genus, the PDF name’s first word');
    assert.ok(GEN.get(s.genus).species.includes(s.id), s.name + ' in its genus');
  });
  assert.strictEqual(seen.size, GAME.length, 'every game species placed');
  const fam = n => SP.get(F.species.find(s => s.name === n).id).family;
  assert.strictEqual(fam('Amphiprion ocellaris'), 'f:Damselfishes');
  assert.strictEqual(fam('Diploprion bifasciatum'), 'f:Soapfishes');
  assert.strictEqual(fam('Saurida gracilis'), 'f:Lizardfishes');
  assert.deepStrictEqual(FAM.get('f:Lizardfishes').sci, ['Synodontidae', 'Harpadontidae']);
  assert.strictEqual(F.families.filter(f => f.circle === 1).length, 28, '28 families in circle 1');
});

test('the IMR tag: IMR’s name on the 27 families and the genera IMR names; the Soapfishes taught with the Groupers', () => {
  const tagged = F.families.filter(f => f.imr);
  assert.deepStrictEqual(
    tagged.map(f => f.imr),
    IMR27,
    'one family per IMR entry, in IMR order'
  );
  tagged.forEach(f => assert.strictEqual(f.circle, 1, f.id));
  const by = Object.fromEntries(F.families.map(f => [f.id, f]));
  assert.strictEqual(by['f:Damselfishes'].imr, 'Damselfish');
  assert.deepStrictEqual(by['f:Damselfishes'].sl, [7, 8, 9]);
  assert.strictEqual(by['f:Soapfishes'].imr, undefined);
  assert.strictEqual(by['f:Soapfishes'].imrWith, 'Groupers');
  assert.deepStrictEqual(
    by['f:Butterflyfishes'].look.map(l => l[0]),
    ['f:Angelfishes'],
    'IMR look-alikes as family ids'
  );
  const g = Object.fromEntries(F.genera.filter(x => x.imr).map(x => [x.name, x.imr]));
  assert.deepStrictEqual(g, {
    Dascyllus: 'Dascyllus',
    Pomacentrus: 'Pomacentrus',
    Chromis: 'Chromis',
    Amphiprion: 'Anemonefish',
    Heniochus: 'Bannerfish',
    Zebrasoma: 'Surgeonfish',
    Ctenochaetus: 'Surgeonfish',
    Acanthurus: 'Surgeonfish',
    Naso: 'Unicornfish'
  });
});

// Pierre's declared look-alike groups of families (from experience: the instance's layer, look): every pair
// of a group a look-alike both ways, its source beside IMR's in lsrc; they seed the traps and the confusion groups until
// pooled fish answers exist (rule L7). An id that is not a family stops the build.
test('declared look-alikes: Pierre’s family groups both ways, sourced; an unknown family stops the build', () => {
  const by = Object.fromEntries(F.families.map(f => [f.id, f])),
    groups = SRC.look.find(d => d.src === 'Pierre, 2026-11-06').groups;
  assert.deepStrictEqual(groups, [
    ['f:Butterflyfishes', 'f:Angelfishes'],
    ['f:Snappers', 'f:CoralBreams', 'f:Emperors'],
    ['f:Parrotfishes', 'f:Wrasses'],
    ['f:Soldierfishes', 'f:Squirrelfishes', 'f:Cardinalfishes'],
    ['f:Triggerfishes', 'f:Filefishes']
  ]);
  groups.forEach(g =>
    g.forEach(a =>
      g
        .filter(b => b !== a)
        .forEach(b => {
          assert.ok(
            (by[a].look || []).some(l => l[0] === b),
            `${a} looks like ${b}`
          );
          assert.match(by[a].lsrc[b], /Pierre, 2026-11-06/, `${a} → ${b} sourced`);
        })
    )
  );
  assert.strictEqual(by['f:Butterflyfishes'].lsrc['f:Angelfishes'], 'IMR fish presentation, slide 10 and Pierre, 2026-11-06');
  assert.match(by['f:Wrasses'].lsrc['f:Parrotfishes'], /some wrasse species only/);
  assert.strictEqual(by['f:Lizardfishes'].lsrc['f:Sandperches'], 'IMR fish presentation, slide 48', 'an IMR-only pair keeps IMR alone');
  F.families.forEach(f => (f.look || []).forEach(([b]) => assert.ok(by[b] && f.lsrc && f.lsrc[b], `${f.id} → ${b} has a source`)));
  const bad = clone(LAYER);
  bad.look[0].groups.push(['f:Butterflyfishes', 'f:Nofishes']);
  const r = regroupCheck(null, bad);
  assert.notStrictEqual(r.status, 0);
  assert.match(r.out, /f:Nofishes is not a family/);
});

// The units' reference photos (tools/fish_refs.py, judging/FISH.md "Reference photos"; the covers and first photos are
// reference photos, whoever took them): what iNaturalist shows to represent a species, genus or
// family, taken only when it passes the game photo rules; once judged, in its entry's game photos with rep, and the
// card's photo (core.js treeGen cover) is a reference photo wherever one is among the entry's easiest.
test('reference photos: game photo rules, in play once judged, the cover where one is among the easiest', () => {
  const C = require('../core.js'),
    R = read('tools/fish_refs.json').photos,
    codes = Object.fromEntries(Object.values(JUDGE.photos).flatMap(m => Object.entries(m))),
    refs = new Map();
  // Kept by species; a photo plays in the level-1 entry that holds its species.
  const home = {};
  F.teach.filter(t => t.level === 1).forEach(t => t.species.forEach(id => (home[id] = home[id] || t.id)));
  Object.entries(R).forEach(([sid, L]) =>
    L.forEach(p => {
      const tid = home[sid];
      assert.ok(tid && p.sp === sid && !SP.get(sid).out, `${p.f}: a game species (${sid})`);
      assert.ok(['cc0', 'cc-by', 'cc-by-nc'].includes(p.lic), `${p.f}: licence ${p.lic}`);
      assert.ok(p.for.length, `${p.f}: the units it stands for`);
      if (p.via) {
        // FishBase (in automatically when its licence allows): its main picture carries rep.
        assert.ok(p.via === 'fishbase' && (!p.rep || p.rep === 'fishbase'), `${p.f}: FishBase's rep`);
        assert.match(p.src, /^https:\/\/www\.fishbase\.se\/images\/species\/[^/]+$/, p.f);
        assert.match(p.a, /^\(c\) .+, via FishBase, some rights reserved \(CC BY-NC 4\.0\)$/, p.f);
        refs.set(p.f, [tid, p]);
      } else {
        assert.ok(p.rep === 'inaturalist', `${p.f}: an iNaturalist cover or taxon-page photo`);
        assert.match(p.src, /^https:\/\/inaturalist-open-data\.s3\.amazonaws\.com\/photos\/\d+\/original\./, p.f);
        assert.match(p.o, /^https:\/\/www\.inaturalist\.org\/observations\/\d+$/, p.f);
        // The credit as the game photos have it, in English (a taxon photo's comes in iNaturalist's locale).
        assert.match(p.a, /^(\(c\) .+, some rights reserved \(CC [^)]+\)|.*no rights reserved.*)$/, `${p.f}: credit ${p.a}`);
        refs.set(p.f, [tid, p]);
      }
    })
  );
  // In play through fish-game.json (tools/fish_game.py ref_play, auto "ref"): each one is listed in tools/fish_refs.json
  // for a species of its entry, judged, and of one kind of fish (rule P3).
  const CUR = read('curation.json'),
    played = C.treePhotos(PH, GM, CUR);
  Object.entries(GM).forEach(([tid, L]) =>
    L.filter(p => p.auto === 'ref').forEach(p => {
      assert.ok(refs.has(p.f) && refs.get(p.f)[0] === tid, `${tid} ${p.f}: not in tools/fish_refs.json`);
      assert.ok(p.f in codes, `${p.f}: a reference photo in play without a judgement`);
      assert.ok(/^[1so]$/.test(p.jt[6]), `${tid} ${p.f}: other species one could take for the subject (rule P3)`);
    })
  );
  assert.ok(
    Object.values(played)
      .flat()
      .some(p => p.auto === 'ref'),
    'reference photos in play'
  );
  [C.treeGen(F, PH), C.treeGen(F, played)].forEach(X =>
    Object.values(X.gen).forEach(g => {
      const L = g.views.wide;
      if (!L.length) return; // a unit with no game photo yet (its candidates wait for judging): no cover to check
      const top = Math.max(...L.map(p => p.e || 3));
      // Reference level (core.js refLevel): judged very easy (4-5) with the reference look, whatever the photo's route in.
      // Below it, the easiest first: the flag r picks nothing (refScore reads the photo).
      if (L.some(p => C.refLevel(p))) assert.ok(C.refLevel(L.find(p => p.f === g.cover)), `${g.id}: its cover is not reference level`);
      else assert.strictEqual(L[0].e || 3, top, `${g.id}: the easiest first`);
    })
  );
});

// The name index's kind words (tools/fish_names.py, written into fish.json vn by build_fish.py): what the species'
// names give, each family with its role (k: 2 of its species or more, or all of them;
// w: known only), never a word of a "False ..." name, never a family's own name.
test('fish.json vn: the kind words of the species names, as tools/fish_names.py gives them', () => {
  require('child_process').execFileSync('python3', ['tools/fish_names.py', '--check'], {cwd: require('path').join(__dirname, '..')});
  const vn = new Map(F.vn.map(([x, o]) => [x, o]));
  const id = n => F.species.find(x => x.name === n).id;
  assert.deepStrictEqual(vn.get('razorfish'), [
    ['f:Shrimpfishes', 'k', 2, 2, [id('Aeoliscus strigatus'), id('Centriscus scutatus')].sort()],
    ['f:Wrasses', 'k', 4, 84, ['Iniistius pavo', 'Iniistius pentadactylus', 'Iniistius aneitensis', 'Iniistius dea'].map(id).sort()]
  ]);
  assert.deepStrictEqual(vn.get('tuskfish'), [['f:Wrasses', 'w', 1, 84, [id('Choerodon anchorago')]]]);
  assert.ok(!vn.has('wrasse') && !vn.has('moorish idol') && !vn.has('puffer'), "a family's own name, a False name's");
  F.vn.forEach(([x, o]) =>
    o.forEach(([f, r, n, of, sp]) =>
      assert.ok(
        F.families.some(y => y.id === f) &&
          (r === 'k') === (n >= 2 || n === of) &&
          n <= of &&
          sp.length === n &&
          sp.every(i => SP.get(i).family === f),
        x
      )
    )
  );
});

// Photos from another iNaturalist taxon (fish_source.json photoTaxon): the build copies the
// field as written and keeps the species' IMR name and its own taxon (inat: presence, commonness, links); the candidates
// come from the photo taxon (tools/fetch_fish.py photo_taxon, tests/fishphotos.test.js).
test('photoTaxon: copied from the source as written; the IMR name and its own inat kept', () => {
  const src = SRC.species.filter(s => s.photoTaxon),
    built = F.species.filter(s => s.photoTaxon);
  assert.deepStrictEqual(built.map(s => s.id).sort(), src.map(s => s.id).sort());
  for (const s of src) {
    const o = SP.get(s.id),
      x = s.photoTaxon;
    assert.deepStrictEqual(o.photoTaxon, x, s.id);
    assert.strictEqual(o.name, s.name, `${s.id}: the IMR name stays`);
    assert.ok(Number.isInteger(x.inat) && x.inat !== o.inat, `${s.id}: another taxon than its own`);
    assert.ok(
      x.name && x.note && x.why && x.src.length && x.src.every(r => r.t && /^https:\/\//.test(r.u)),
      `${s.id}: name, note, why, sources`
    );
    assert.ok(
      !F.species.some(y => y.id !== s.id && (y.inat === x.inat || (y.photoTaxon || {}).inat === x.inat)),
      `${s.id}: one species per taxon`
    );
  }
  // The two Pacific forms.
  assert.deepStrictEqual(built.map(s => [s.id, s.name, s.inat, s.photoTaxon.inat, s.photoTaxon.name]).sort(), [
    ['s088', 'Chromis agilis', 1316764, 1313512, 'Pycnochromis pacifica'],
    ['s244', 'Halichoeres marginatus', 102056, 1474879, 'Halichoeres annularis']
  ]);
  // The build writes it (tools/build_fish.py, the species record).
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'tools', 'build_fish.py'), 'utf8'), /o\["photoTaxon"\] = s\["photoTaxon"\]/);
});
