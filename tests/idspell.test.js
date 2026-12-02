require('./slot.js').testGuard();
// The throw-away spelling of tests/idspell.smoke.js (tests/idspell.js; REE-256 step 1): every unit of every subject moves,
// every reference moves with it, the names stay, and core.js's names in code follow, so a miss in the smoke is the app's.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const ROOT = path.join(__dirname, '..');
const S = require('./idspell.js')(ROOT);
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const got = f => JSON.parse(S.files['/' + f]);
// Every id-like string of x (keys and values, the parts of an "A|B" key), the name fields (a record's name, a photo's t, the
// corals' tree nodes' genus: a name there) left out.
const strings = (x, out = [], names = ['t', 'name']) => {
  if (Array.isArray(x)) x.forEach(v => strings(v, out, names));
  else if (x && typeof x === 'object')
    Object.entries(x).forEach(([k, v]) => {
      out.push(...k.split('|'));
      if (!names.includes(k)) strings(v, out, names);
    });
  else if (typeof x === 'string') out.push(...x.split('|'));
  return out;
};

test('every unit id of every subject moves, one to one, to an id no unit had', () => {
  const D = read('data.json');
  assert.strictEqual(S.subjectMaps.coral.size, Object.keys(D.gen).length + Object.keys(D.x.gen).length);
  for (const s of ['fish', 'seaslug']) {
    const T = read(s + '.json');
    assert.strictEqual(S.subjectMaps[s].size, T.families.length + T.genera.length + T.species.length, s);
  }
  assert.strictEqual(S.now.size, S.old.size, 'one to one');
  assert.ok(
    [...S.now].every(n => !S.old.has(n)),
    'no new id is an old one'
  );
  assert.strictEqual(S.up('Acropora'), S.MARK + 'Acropora');
  assert.strictEqual(S.up('f:Damselfishes'), 'f:' + S.MARK + 'Damselfishes');
  assert.strictEqual(S.up('g:Naso'), 'g:' + S.MARK + 'Naso');
  assert.strictEqual(S.up('s091'), S.MARK + 's091');
  assert.strictEqual(S.up('Acropora|Montipora'), `${S.MARK}Acropora|${S.MARK}Montipora`);
  assert.strictEqual(S.up('not a unit'), 'not a unit');
});

test('no old id is left in any file served, the names stay', () => {
  for (const f of Object.keys(S.files).filter(f => f.endsWith('.json'))) {
    const left = strings(JSON.parse(S.files[f]), [], f === '/data/coral-tree.json' ? ['t', 'name', 'genus'] : undefined).filter(x =>
      S.old.has(x)
    );
    assert.deepStrictEqual([...new Set(left)].slice(0, 5), [], f);
  }
  const D = got('data.json');
  assert.strictEqual(D.gen[S.MARK + 'Acropora'].name, 'Acropora', "a coral genus's record names it");
  assert.ok(
    D.gen[S.MARK + 'Acropora'].look.every(n => S.now.has(n)),
    'its look-alikes moved'
  );
  assert.ok(
    D.gen[S.MARK + 'Acropora'].views.wide.some(p => p.t === 'Acropora'),
    "a photo's taxon stays a name"
  );
  const F = got('fish.json'),
    f0 = F.families.find(f => f.id === 'f:' + S.MARK + 'Damselfishes');
  assert.strictEqual(f0.name, 'Damselfishes');
  assert.ok(F.species.every(s => s.id.startsWith(S.MARK) && [s.family, s.genus].every(x => !x || S.now.has(x))));
});

test("core.js as served: the slate's genera and the fish's old entries name the new ids", () => {
  const box = {module: {exports: {}}};
  vm.runInNewContext(S.files['/core.js'], box);
  const C = box.module.exports;
  assert.ok(C.BENTHIC.every(n => S.now.has(n)) && C.BONUS.every(n => S.now.has(n)), 'BENTHIC, BONUS');
  const R = C.SUBJECTS.find(x => x.renamed).renamed;
  assert.ok(
    Object.values(R.ids).every(n => S.now.has(n)),
    'FISH_RENAMED ids'
  );
  // the levels read the new ids as they read the old ones (core.js LEVELS: the prefixes stay)
  for (const id of ['f:Damselfishes', 'g:Naso', 'Acropora']) assert.strictEqual(C.levelOf(S.up(id)), C.levelOf(id), id);
});

test("the admin's files: the trees, candidates, duplicates and suggestions move with the units, the names stay", () => {
  // the corals' tree: a node's id is the genus (moved), its name and genus fields name it (kept)
  const node = got('data/coral-tree.json').views.key.nodes.find(n => n.id === S.MARK + 'Acropora');
  assert.ok(node, 'the node of the moved genus');
  assert.strictEqual(node.name, 'Acropora');
  assert.strictEqual(node.genus, 'Acropora');
  // a fish tree's ids and a candidate list's keys follow the species
  assert.ok(got('data/fish-tree.json').views.key.nodes.some(n => n.id === 'f:' + S.MARK + 'Damselfishes'));
  assert.ok(Object.keys(got('data/fish-cand.json').cand).every(k => k.startsWith(S.MARK)));
  assert.ok(Object.keys(got('data/cand.json').cand).includes(S.MARK + 'Acropora'));
  // the sea slugs' candidates are keyed by taxon number or genus name: no unit id, so none moved
  assert.deepStrictEqual(Object.keys(got('data/seaslug-cand.json').cand), Object.keys(read('data/seaslug-cand.json').cand));
  // the demo's made-up fish reports name the moved units
  const demo = S.files['/admin-demo.js'];
  assert.ok(demo.includes(`'f:${S.MARK}Damselfishes'`) && !demo.includes("'f:Damselfishes'"));
});

// The demo's made-up Alerts lines are shown on the admin at the gate floor (no gate hides them any more), where the smoke
// reads the throw-away mark in the page's text as an id shown as a name: no made-up id of theirs may hold it by chance.
test('the demo’s made-up alert lines hold no text that looks like the throw-away mark', () => {
  const src = fs.readFileSync(path.join(ROOT, 'admin-demo.js'), 'utf8'),
    from = src.indexOf('const alerts = ['),
    lines = src.slice(from, src.indexOf('];', from));
  assert.ok(from > 0 && /limit reached/.test(lines));
  assert.ok(!lines.includes(S.MARK), `an alert line holds "${S.MARK}"`);
});
