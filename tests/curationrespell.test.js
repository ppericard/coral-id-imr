require('./slot.js').testGuard();
// curation.json respelt into the scheme, all three subjects (REE-256 lane F4; tools/curation_respell.js; docs/reviews/2026-12-11-id-scheme-plan.md §4.2).
// Pierre, 2026-12-11 21:55 Manila: «il faut que ça soit les nouveaux identifiants partout pareil. … On modifie tout ce qui touche».
//
// What is proved, with an oracle that shares no code with the script (the registry data/units.json, which keeps each unit's
// former ids):
//   1. On a fixture that holds every kind of slot in the old spelling, every key and value moves one to one to its registry id,
//      the places that move are exactly the listed ones, and nothing else in the file differs (shape, key order, every other
//      value). Reading the new file back to the old spelling through the registry gives the fixture again, and a second run
//      moves nothing (idempotent).
//   2. A value that is no unit of its subject is reported, never guessed.
//   3. The file in the repository holds every unit in the scheme, each one a registry id, and the script finds nothing to move.
//   4. The photo lists of every unit, all three subjects, are the same read from the new file and from its old-spelling twin.
// Made-up data in the fixture only; nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const R = require('../tools/curation_respell.js');

const ROOT = path.join(__dirname, '..'),
  read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')),
  clone = v => structuredClone(v);
const OLD = read('tests/fixtures/curation-respell-old.json'),
  REGISTRY = read('data/units.json').units,
  IDS = new Set(REGISTRY.map(u => u.id)),
  BACK = R.backTable();
// the ids a string of the old spelling may become: a unit's old id, or a species' Key (s: for the common name, sci: for the
// scientific one)
const FORWARD = new Map();
REGISTRY.forEach(u => (u.old || []).forEach(o => FORWARD.set(o, [...(FORWARD.get(o) || []), u.id])));
const candidates = o => [o, 's:' + o, 'sci:' + o].flatMap(k => FORWARD.get(k) || []);

// Old and new in step: the same shape and key order everywhere; a string differs only where the new one is a registry id of the
// old (each half of a pair apart). Returns where the two differ: "key <path>" and "value <path>".
function compare(a, b, where, out) {
  const str = (x, y, tag) => {
    if (x === y) return;
    // (a content slot is named by its kind and its unit: lsrc/Montipora)
    const slot = /^[A-Za-z.]+\//.exec(x),
      cut = slot ? slot[0].length : 0;
    if (cut) assert.strictEqual(y.slice(0, cut), x.slice(0, cut), `${tag} ${where}: slot kind`);
    const xs = x.slice(cut).split('|'),
      ys = y.slice(cut).split('|');
    assert.strictEqual(xs.length, ys.length, `${tag} ${where}: pair halves`);
    xs.forEach((h, i) => {
      if (h !== ys[i]) assert.ok(candidates(h).includes(ys[i]), `${tag} ${where}: ${h} is not ${ys[i]} in the registry`);
    });
    out.push(`${tag} ${where}`);
  };
  if (typeof a === 'string' && typeof b === 'string') return str(a, b, 'value');
  if (Array.isArray(a)) {
    assert.ok(Array.isArray(b) && a.length === b.length, 'array ' + where);
    return a.forEach((x, i) => compare(x, b[i], where + '[' + i + ']', out));
  }
  if (a && typeof a === 'object') {
    assert.ok(b && typeof b === 'object' && !Array.isArray(b), 'object ' + where);
    const ka = Object.keys(a),
      kb = Object.keys(b);
    assert.strictEqual(ka.length, kb.length, 'keys of ' + where);
    ka.forEach((k, i) => {
      str(k, kb[i], 'key');
      compare(a[k], b[kb[i]], where + '/' + k, out);
    });
    return;
  }
  assert.deepStrictEqual(a, b, where);
}
// "key genera/Acropora" is "key" + the path of the object holding it: rewrite to the path of the key itself
const diff = (a, b) => {
  const out = [];
  (function w(x, y, where) {
    if (typeof x === 'string' || typeof y === 'string') {
      if (x !== y) out.push('value ' + where);
      return;
    }
    if (Array.isArray(x)) return x.forEach((v, i) => w(v, y[i], where + '[' + i + ']'));
    if (x && typeof x === 'object') {
      const ky = Object.keys(y);
      Object.keys(x).forEach((k, i) => {
        if (k !== ky[i]) out.push('key ' + where + '/' + k);
        w(x[k], y[ky[i]], where + '/' + k);
      });
    }
  })(a, b, '');
  return out;
};

test('the fixture: every unit key and value moves to its registry id, and nothing else changes', () => {
  const {out, problems} = R.respell(clone(OLD));
  assert.deepStrictEqual(problems, []);
  compare(OLD, out, '', []);
  assert.deepStrictEqual(
    diff(OLD, out).sort(),
    [
      'key /fish/genera/f:Angelfishes',
      'key /fish/genera/f:Damselfishes',
      'key /fish/genera/g:Chromis',
      'key /fish/mont/f:Damselfishes|f:Wrasses',
      'key /fish/names/Blue/f:Damselfishes',
      'key /fish/names/Blue/f:Wrasses',
      'key /fish/cn/s001',
      'key /fish/content/nodes/f:Damselfishes',
      'key /fish/genera/f:Damselfishes/feat/s070',
      'key /genera/Acropora',
      'key /genera/Montipora',
      'key /genera/Porites',
      'key /mont/Acropora|Cyphastrea',
      'key /mont/Montipora|Porites',
      'key /content/nodes/Acropora',
      'key /content/nodes/Acropora/lsrc/Montipora',
      'key /content/pairs/Acropora|Porites',
      'value /genera/Acropora/out/acropora-cand-2',
      'value /fish/add/fish-s001-cand-1',
      'value /fish/add/fish-s070-cand-2',
      'value /fish/flag/i453501896/sp',
      'value /fish/flag/i453501896/unit',
      'value /fish/out/fish-s070-cand-5',
      'value /fish/content/nodes/f:Damselfishes/look[0]',
      'value /fish/content/nodes/f:Damselfishes/look[1]',
      'value /seaslug/flag/i360176587/sp',
      'value /seaslug/flag/i360176587/unit'
    ].sort()
  );
  // the same facts in words: the shapes the plan names
  assert.deepStrictEqual(Object.keys(out.genera), ['coral:genus:Acropora', 'coral:genus:Porites', 'coral:genus:Montipora']);
  assert.strictEqual(out.genera['coral:genus:Acropora'].out['acropora-cand-2'], 'coral:genus:Porites');
  assert.strictEqual(out.genera['coral:genus:Acropora'].out['acropora-cand-3'], 'cmp', "'cmp' is no unit");
  assert.strictEqual(out.flag['astrea-medium-550371649'].genus, 'Astrea', "a flag's genus is a name to show, never a unit");
  assert.deepStrictEqual(Object.keys(out.mont), [
    'coral:genus:Acropora|coral:genus:Cyphastrea',
    'coral:genus:Montipora|coral:genus:Porites'
  ]);
  assert.deepStrictEqual(Object.keys(out.fish.add).length, 2);
  assert.strictEqual(out.fish.add['fish-s001-cand-1'], 'fish:species:s001');
  assert.strictEqual(out.fish.flag.i453501896.unit, 'fish:family:Damselfishes');
  assert.strictEqual(out.fish.flag.i453501896.sp, 'fish:species:s070');
  assert.strictEqual(out.fish.flag.i453501896.file, 'fish-s070-cand-453501896', 'a photo id is kept');
  assert.strictEqual(out.seaslug.flag.i360176587.unit, 'seaslug:family:Pleurobranchidae');
  assert.strictEqual(out.seaslug.flag.i360176587.sp, 'seaslug:sciname:s49904', 'the sea slugs name a species by its scientific name');
  assert.deepStrictEqual(out.fish.content.nodes['fish:family:Damselfishes'].look, ['fish:family:Wrasses', 'fish:family:Angelfishes']);
  assert.strictEqual(out.fish.content.nodes['fish:family:Damselfishes'].note, 'Note: a b', 'a text with a colon is no id');
  // what the script does not touch, byte for byte
  ['v', 'quality', 'exclude', 'seen', 'auto', 'review', 'reps'].forEach(k => assert.deepStrictEqual(out[k], OLD[k], k));
  ['auto', 'crop', 'ease', 'exclude', 'phase', 'rot', 'seen', 'tags'].forEach(k =>
    assert.deepStrictEqual(out.fish[k], OLD.fish[k], 'fish ' + k)
  );
});

test('the fixture: read back to the old spelling through the registry it is the fixture, and a second run moves nothing', () => {
  const {out} = R.respell(clone(OLD)),
    noContent = c => {
      const w = clone(c);
      delete w.content;
      delete w.fish.content;
      return w;
    };
  assert.deepStrictEqual(R.respellBack(noContent(out), BACK), noContent(OLD));
  assert.throws(() => R.respellBack(out, BACK), /content is not read back/, 'a half read-back would pass silently');
  const again = R.respell(clone(out));
  assert.deepStrictEqual(again.tally, {}, 'nothing left to move');
  assert.deepStrictEqual(again.problems, []);
  assert.strictEqual(R.dump(again.out), R.dump(out), 'byte for byte');
  assert.ok(Object.keys(R.respell(clone(OLD)).tally).length > 5, 'the first run did move units');
});

test('a value that is no unit of its subject is reported, never guessed', () => {
  const bad = clone(OLD);
  bad.fish.genera['f:No-where'] = {cover: 'x'};
  bad.fish.add['fish-s001-cand-9'] = 'seaslug:species:s001';
  bad.genera.lowercase = {};
  bad.seaslug.flag.i360176587.unit = 'fish:family:Damselfishes';
  const {problems} = R.respell(bad);
  assert.strictEqual(problems.length, 4, problems.join('\n'));
  assert.ok(problems.some(p => p.includes('"f:No-where"')));
  assert.ok(problems.some(p => p.includes('"seaslug:species:s001"')));
  assert.ok(problems.some(p => p.includes('"lowercase"')));
  assert.ok(problems.some(p => p.includes('seaslug flag unit')));
});

// Every unit the file names, by the slots the script knows (tools/curation_respell.js).
function unitsOf(cur) {
  const u = [];
  const pairs = k => k.split('|');
  Object.keys(cur.genera || {}).forEach(k => u.push(k));
  Object.keys(cur.mont || {}).forEach(k => u.push(...pairs(k)));
  Object.values(cur.genera || {}).forEach(r => Object.values((r && r.out) || {}).forEach(t => t !== 'cmp' && u.push(t)));
  ['fish', 'seaslug'].forEach(s => {
    const P = cur[s] || {};
    Object.keys(P.genera || {}).forEach(k => u.push(k));
    Object.values(P.genera || {}).forEach(r => Object.keys((r && r.feat) || {}).forEach(k => u.push(k)));
    Object.keys(P.mont || {}).forEach(k => u.push(...pairs(k)));
    Object.values(P.add || {}).forEach(v => u.push(v));
    Object.values(P.out || {}).forEach(v => u.push(v));
    Object.keys(P.cn || {}).forEach(k => u.push(k));
    Object.values(P.names || {}).forEach(o => Object.keys(o).forEach(k => u.push(k)));
    Object.values(P.flag || {}).forEach(r => u.push(r.unit, r.sp));
  });
  return u.filter(x => x !== undefined);
}

test('curation.json holds every unit in the scheme, each a unit of the registry, and the script has nothing to move', () => {
  const cur = read('curation.json'),
    units = unitsOf(cur);
  assert.ok(units.length > 6900, 'the units found: ' + units.length);
  const old = units.filter(x => !IDS.has(x));
  assert.deepStrictEqual(old.slice(0, 5), [], `${old.length} unit(s) not in the scheme or not in data/units.json`);
  const {tally, problems} = R.respell(clone(cur));
  assert.deepStrictEqual(problems, []);
  assert.deepStrictEqual(tally, {}, "a respelt file is left as it is (re-run tools/curation_respell.js on main's copy)");
  // the file is written as the admin writes it
  assert.strictEqual(R.dump(cur), fs.readFileSync(path.join(ROOT, 'curation.json'), 'utf8'));
  // every coral genus and every fish family Pierre chose a cover for is a unit the registry knows
  assert.ok(Object.keys(cur.genera).length >= 65 && Object.keys(cur.genera).every(k => /^coral:genus:/.test(k)));
  assert.ok(Object.keys(cur.fish.genera).every(k => /^fish:(family|genus):/.test(k)));
});

test('the real file read back through the registry is a file of the old spelling that respells to it again', () => {
  const cur = read('curation.json'),
    old = R.respellBack(clone(cur), BACK);
  assert.ok(
    unitsOf(old).every(x => !IDS.has(x)),
    'no id of the scheme is left in the old file'
  );
  const again = R.respell(clone(old));
  assert.deepStrictEqual(again.problems, []);
  assert.strictEqual(R.dump(again.out), R.dump(cur), 'old then respelt is the file, byte for byte');
});

// ---- the photo lists of every unit, all three subjects, read from the file and from its old-spelling twin ----
// The files are read as the app and the sheet read them (core.js idsOfFile), the pool by core.js unitPool (applyCuration,
// treePhotos), the call of tests/exposure.test.js. The fish's and the sea slugs' species values of the new file are read by the
// tree engine only once the shared core reads a species named in full (the plan's K2): until then the fish and sea slug pools
// are compared on a file whose species values are in the spelling the content files hold, and this says so.
const poolOf = (S, cur) =>
  C.unitPool(
    S,
    S.pool.files.map(f => C.idsOfFile(f === 'curation.json' ? clone(cur) : read(f), f))
  );
const readsSpeciesInFull = () => !!C.treePhotoOn({add: {x: 'fish:species:s1'}}, 'x', 's1');

['coral', 'fish', 'seaslug'].forEach(id => {
  test(`${id}: the photo lists of every unit are the same from the new file and from its old-spelling twin`, t => {
    const S = C.subjectOf(id),
      cur = read('curation.json'),
      twin = R.respellBack(clone(cur), BACK);
    const full = readsSpeciesInFull();
    // twin: the file as it was; mine: the new file, its species values brought to what the content files and the tree engine read
    const mine = full
      ? cur
      : (() => {
          const m = clone(cur);
          [m.fish, m.seaslug].forEach(
            P => P && P.add && Object.keys(P.add).forEach(k => (P.add[k] = P.add[k].replace(/^[a-z]+:[a-z]+:/, '')))
          );
          return m;
        })();
    if (!full && id !== 'coral') t.diagnostic('K2 is not on main: species values compared in the spelling the content files hold');
    const a = poolOf(S, twin),
      b = poolOf(S, mine);
    assert.ok(a && Object.keys(a).length > 0, 'a pool');
    assert.deepStrictEqual(b, a);
  });
});
