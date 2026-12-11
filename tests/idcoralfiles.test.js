require('./slot.js').testGuard();
// The corals' content files in the id scheme (REE-256 F2; tools/apply_coral_ids.py): data.json, the instance's coral and course
// layers, picks.json and tools/book_rewrite.json name every genus `coral:genus:<Key>`, and nothing else moved. The one-to-one
// proof against the old spelling is the script's `--against REF`, run on the PR; here the files are checked to be the scheme's
// and to be, key for key, the old spelling's file (old() is the inverse of new()), read by the app's own reader (core.js
// idsOfFile) as the same file. Made-up data only for the small cases. Needs python3, like tests/instance.test.js.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  {spawnSync} = require('child_process');
const C = require('../core.js');
const ROOT = path.join(__dirname, '..');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const py = (code, input) => {
  const r = spawnSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools')\n${code}`], {
    cwd: ROOT,
    encoding: 'utf8',
    input,
    maxBuffer: 1 << 28
  });
  assert.strictEqual(r.status, 0, r.stderr);
  return r.stdout;
};

const D = J('data.json'),
  LAY = J('tools/instances/imr/coral.json'),
  COURSE = J('instances/imr/course.json'),
  PICKS = J('picks.json'),
  REWRITE = J('tools/book_rewrite.json');
const ID = u => {
  const p = C.idParts(u);
  return !!p && p.subject === 'coral' && p.rank === 'genus';
};
const GEN = {...D.gen, ...D.x.gen};

test('every genus data.json names is its unit id, at every place a genus is met, and each record carries its name', () => {
  const bad = [];
  const unit = (u, where) => ID(u) || bad.push(`${where}: ${u}`);
  Object.entries(GEN).forEach(([k, r]) => {
    unit(k, 'gen key');
    assert.strictEqual(C.idParts(k).key, r.name, `${k}: its name`);
    (r.look || []).forEach(u => unit(u, `${k} look`));
    ['lsrc', 'ap', 'apsrc'].forEach(m => Object.keys(r[m] || {}).forEach(u => unit(u, `${k} ${m}`)));
    ((r.root || {}).warn || []).forEach(w => unit(w[0], `${k} root.warn`));
  });
  Object.keys(D.course).forEach(u => unit(u, 'course'));
  Object.keys(D.cand).forEach(u => unit(u, 'cand'));
  D.cmp.forEach(r => (r.g || []).forEach(u => unit(u, 'cmp')));
  [...D.key, ...D.x.groups].forEach(g => g.leaves.forEach(l => l.g.forEach(u => unit(u, `leaf ${l.id}`))));
  Object.entries(D.x.leaf).forEach(([k, L]) => L.forEach(u => unit(u, `x.leaf ${k}`)));
  assert.deepStrictEqual(bad, []);
  // every reference points at a record
  const known = new Set(Object.keys(GEN));
  [...Object.values(GEN).flatMap(r => r.look || []), ...Object.keys(D.course), ...Object.keys(D.cand)].forEach(u =>
    assert.ok(known.has(u), u)
  );
  // a taxon is a name, whatever it says: never turned into a unit
  const taxa = [];
  const walk = (v, p) => {
    if (typeof v === 'string') {
      if (/\.(t|ct)$/.test(p) && ID(v)) taxa.push(p);
    } else if (Array.isArray(v)) v.forEach(x => walk(x, p + '[]'));
    else if (v && typeof v === 'object') Object.keys(v).forEach(k => walk(v[k], p + '.' + k));
  };
  walk(D, '$');
  assert.deepStrictEqual(taxa, []);
});

test('the layers, picks and the rewrite list are the scheme’s, and agree with data.json', () => {
  assert.deepStrictEqual(
    Object.keys(LAY.gen).filter(u => !ID(u)),
    []
  );
  Object.keys(LAY.pairs).forEach(k => {
    const ab = k.split('|');
    assert.ok(ab.length === 2 && ab.every(ID) && ab[0] < ab[1], k);
    Object.keys(LAY.pairs[k].look || {}).forEach(u => assert.ok(ab.includes(u), `${k}: ${u}`));
  });
  [...LAY.slate.order, ...LAY.slate.benthic].forEach(u => assert.ok(ID(u), u));
  assert.deepStrictEqual(LAY.slate.order, Object.keys(D.gen), 'the slate order is data.json gen');
  assert.deepStrictEqual(
    Object.keys(COURSE.course).filter(u => !ID(u)),
    []
  );
  COURSE.cmp.forEach(r => (r.g || []).forEach(u => assert.ok(ID(u), u)));
  Object.keys(PICKS.feat).forEach(u => assert.ok(ID(u), u));
  REWRITE.rewrites.forEach(e => {
    let o = D;
    e.at.forEach(k => assert.ok(o !== undefined && k in o, `${e.at.join('/')}: ${k}`) || (o = o[k]));
  });
});

test('each file is, key for key, the old spelling’s file in the scheme (old() and new() of tools/apply_coral_ids.py), and the app’s reader gives the same file', () => {
  const out = JSON.parse(
    py(
      `import apply_coral_ids as A
r = {}
for kind, p in A.files():
    x = A._read(p)
    o = A.old(x, kind)
    assert A.new(o, kind) == x, p + ': new(old(file)) is not the file'
    assert json.dumps(A.new(o, kind)) == json.dumps(x), p + ': key order'
    assert A.old(A.new(o, kind), kind) == o, p
    r[kind] = o if kind == 'data' else len(json.dumps(o))
print(json.dumps(r['data']))`
    )
  );
  // the old spelling has bare names only: none of the unit places holds an id, no record a name
  assert.ok(Object.keys(out.gen).every(k => !k.includes(':')) && Object.values(out.gen).every(r => r.name === undefined));
  assert.deepStrictEqual(
    Object.keys(out.gen).map(n => `coral:genus:${n}`),
    Object.keys(D.gen),
    'the same genera, in the same order'
  );
  assert.deepStrictEqual(
    Object.keys(out.x.gen).map(n => `coral:genus:${n}`),
    Object.keys(D.x.gen)
  );
  // the app’s reader (core.js idsOfFile) gives the same file from either spelling but for a photo's ct, which the reader of
  // the bare names turned into a unit id whenever it equalled a genus name (a taxon is a name)
  const noCt = v => JSON.parse(JSON.stringify(v, (k, x) => (k === 'ct' ? undefined : x)));
  assert.deepStrictEqual(noCt(C.idsOfFile(out, 'data.json', true)), noCt(C.idsOfFile(D, 'data.json', true)));
  assert.strictEqual(C.idsOfFile(D, 'data.json', true), D, 'a file in the scheme is read as it is');
});

test('a small old-spelling file is moved at every place a genus is met, a taxon and a sentence staying as they are', () => {
  const fix = JSON.parse(
    py(
      `import apply_coral_ids as A
d = {'gen': {'Acropora': {'fam': 'X', 'look': ['Montipora'], 'lsrc': {'Montipora': 'src'}, 'ap': {'Montipora': 'Montipora: a'}, 'apsrc': {'Montipora': 'b'},
  'views': {'wide': [{'f': 'p1', 't': 'Acropora', 'ct': 'Acropora'}]}, 'root': {'warn': [['Montipora', 'Montipora: tip']]}},
  'Montipora': {'fam': 'Y'}},
 'x': {'gen': {'Isopora': {'fam': 'Z'}}, 'leaf': {'B3': ['Isopora', 'Montipora']}, 'groups': [{'id': 'N', 'leaves': [{'id': 'N1', 'g': ['Isopora']}]}]},
 'course': {'Acropora': []}, 'cand': {'Montipora': []}, 'cmp': [{'f': 'c', 'g': ['Acropora', 'Montipora']}],
 'key': [{'id': 'B', 'leaves': [{'id': 'B1', 'g': ['Acropora']}]}], 'spell': {'Acropora': 'x'}}
print(json.dumps(A.new(d, 'data')))`
    )
  );
  const u = n => `coral:genus:${n}`;
  assert.deepStrictEqual(Object.keys(fix.gen), [u('Acropora'), u('Montipora')]);
  assert.strictEqual(Object.keys(fix.gen[u('Acropora')])[0], 'name');
  assert.strictEqual(fix.gen[u('Acropora')].name, 'Acropora');
  assert.deepStrictEqual(fix.gen[u('Acropora')].look, [u('Montipora')]);
  assert.deepStrictEqual(Object.keys(fix.gen[u('Acropora')].lsrc), [u('Montipora')]);
  assert.deepStrictEqual(Object.keys(fix.gen[u('Acropora')].ap), [u('Montipora')]);
  assert.strictEqual(fix.gen[u('Acropora')].ap[u('Montipora')], 'Montipora: a', 'the sentence is text');
  assert.deepStrictEqual(fix.gen[u('Acropora')].root.warn, [[u('Montipora'), 'Montipora: tip']]);
  assert.deepStrictEqual(fix.gen[u('Acropora')].views.wide[0], {f: 'p1', t: 'Acropora', ct: 'Acropora'}, 'a taxon is a name');
  assert.deepStrictEqual(Object.keys(fix.x.gen), [u('Isopora')]);
  assert.deepStrictEqual(fix.x.leaf.B3, [u('Isopora'), u('Montipora')]);
  assert.deepStrictEqual(fix.x.groups[0].leaves[0].g, [u('Isopora')]);
  assert.deepStrictEqual(Object.keys(fix.course), [u('Acropora')]);
  assert.deepStrictEqual(Object.keys(fix.cand), [u('Montipora')]);
  assert.deepStrictEqual(fix.cmp[0].g, [u('Acropora'), u('Montipora')]);
  assert.deepStrictEqual(fix.key[0].leaves[0].g, [u('Acropora')]);
  assert.deepStrictEqual(fix.spell, {Acropora: 'x'}, 'the spelling table is names');
});

test('data.json is written in the scheme only: the check and dump() name a genus left in its bare name', () => {
  const r = JSON.parse(
    py(
      `import datajson as D
good = {'gen': {'coral:genus:A': {'name': 'A', 'look': ['coral:genus:B']}, 'coral:genus:B': {'name': 'B'}}, 'x': {'gen': {}, 'leaf': {}, 'groups': []}, 'course': {}, 'cand': {'coral:genus:A': []}, 'cmp': [], 'key': []}
bad = {**good, 'cand': {'A': []}, 'gen': {**good['gen'], 'coral:genus:B': {'name': 'Q'}}}
print(json.dumps([D.unit_problems(good), D.unit_problems(bad)]))`
    )
  );
  assert.deepStrictEqual(r[0], []);
  assert.strictEqual(r[1].length, 2);
  assert.ok(/cand: 'A' is not a coral genus unit id/.test(r[1][0] + r[1][1]) && /its record's name is 'Q'/.test(r[1][0] + r[1][1]));
  const chk = spawnSync('python3', ['tools/datajson.py', '--check'], {cwd: ROOT, encoding: 'utf8'});
  assert.strictEqual(chk.status, 0, chk.stderr);
  const own = spawnSync('python3', ['tools/apply_coral_ids.py', '--check'], {cwd: ROOT, encoding: 'utf8'});
  assert.strictEqual(own.status, 0, own.stderr);
});
