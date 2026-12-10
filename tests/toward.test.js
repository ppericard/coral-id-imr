require('./slot.js').testGuard();
// One module implements the count toward a target (Pierre, 2026-12-10 06:36: «un module de code qui implémente la règle et
// qui est appelé par tous ces outils»; REE-412): autosort.js towardTarget / towardObs, which the admin runs in the
// browser and the Python tools run under Node through tools/toward.js (tools/toward.py, one call per batch). On the shared
// case of tests/fixtures-own-target.json the admin's count and the Python tools' are the same, since they run the same
// code; and no tool in tools/*.py carries a second copy of the rule beyond the sites named below.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block.js'),
  {execFileSync} = require('child_process');
const A = require('../autosort.js');
const ROOT = path.join(__dirname, '..');
const X = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures-own-target.json'), 'utf8'));
const py = (code, ...args) =>
  JSON.parse(
    execFileSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools')\n${code}`, ...args], {cwd: ROOT, encoding: 'utf8'})
  );

test('the Python tools and the admin count the shared case alike: they run autosort.js', () => {
  const admin = {flags: X.photos.map(A.towardTarget), count: A.towardObs(X.photos)};
  assert.strictEqual(admin.count, X.expect.toward);
  const tools = py(
    `import toward, fetch_local as fl
P = json.loads(sys.argv[1])
a = toward.ask(P, {'all': P})
# fetch_local's colonies, the Key-only cap's count: the fixture as one genus's Colony view.
col = fl.colonies('A', {'A': {'views': {'wide': P}}}, {}, {}).get('wide', 0)
print(json.dumps({'flags': a['flags'], 'count': a['counts']['all'], 'colonies': col}))`,
    JSON.stringify(X.photos)
  );
  assert.deepStrictEqual(tools, {...admin, colonies: X.expect.toward});
});

test('tools/toward.py holds no rule: it sends the records to tools/toward.js, which reads autosort.js', () => {
  // The contract of one module per rule (Pierre, 2026-12-10 06:36): the bridge never reads the own field, and the Node entry
  // loads the module itself (what it answers is the first test's).
  const bridge = fs.readFileSync(path.join(ROOT, 'tools', 'toward.py'), 'utf8'),
    entry = fs.readFileSync(path.join(ROOT, 'tools', 'toward.js'), 'utf8');
  assert.doesNotMatch(bridge, /['"]own['"]/, 'the bridge never reads the own field');
  assert.match(entry, /require\('\.\.\/autosort\.js'\)/);
});

// One count, two meanings, each named in the module (autosort.js): towardObs, the count toward a target, for every
// target-based check; rawObs, every observation, his included, for display only. The readers run here on the shared case
// (5 of his, 5 of others'): the corals' room under a cap (cellRoom), the tree coverage (treeCov, its target count and its
// display count at every rank) and Photo stats' two data readers (admin.js PSTATS_DATA). The other readers have their case
// beside their code: the tree work lists (treeQueue, treeNeeds, treeAfter, treeLook, Needs photos, the Gap) in
// tests/fishunits.test.js "the class (REE-412)", treeRun and treeQueue in tests/fishcand.test.js, the coral cells, viewRoom
// and Where to look in tests/montcovtile.test.js, a species heading in tests/admin.smoke.js (Families).
const ADMIN = fs.readFileSync(path.join(ROOT, 'admin.js'), 'utf8'),
  AUTOSORT = fs.readFileSync(path.join(ROOT, 'autosort.js'), 'utf8');
const his = X.photos.filter(p => p.own),
  others = X.photos.filter(p => !p.own);

test("the corals' room under a cap (cellRoom): his colonies always come in and take no room; the others' fill the cap", () => {
  const R = A.cellRoom(
    () => [],
    () => X.limit
  );
  const fit = X.photos.map(p => R.fits('A', 'wide', p));
  assert.deepStrictEqual([fit.every(Boolean), R.after('A', 'wide')], [true, X.expect.toward], 'all 10 in, 5 toward the cap');
  assert.strictEqual(R.fits('A', 'wide', {f: 'x', o: 'obs-other-9'}), false, "full: another observer's colony waits");
  assert.strictEqual(R.fits('A', 'wide', {f: 'y', o: 'obs-his-9', own: true}), true, 'his still comes in');
});

test('the tree coverage (treeCov): toward the target 5, shown 10, at the species, its genus and its family', () => {
  const sp = {[X.species]: {id: X.species, wink: true}},
    U = [{id: 'f:F', name: 'F', species: [X.species], genera: [{id: 'g:G', name: 'G', species: [X.species]}], phase: []}],
    C = A.treeCov(U, {[X.species]: X.photos}, sp, {}, {add: {}});
  assert.deepStrictEqual(
    [C.sp[0], C.gen[0], C.fam[0]].map(r => [r.obs, r.raw]),
    [
      [X.expect.toward, X.photos.length],
      [X.expect.toward, X.photos.length],
      [X.expect.toward, X.photos.length]
    ]
  );
});

test("Photo stats' data readers (PSTATS_DATA, flat and tree): a unit's observations shown are every one, his included", () => {
  const CORE = require('../core.js'),
    U = [{id: 'f:F', name: 'F', species: [X.species], genera: [], phase: []}],
    ctx = vm.createContext({
      esc: s => String(s),
      uname: n => n,
      genusHref: n => '#' + n,
      fuHref: id => '#' + id,
      rawObs: A.rawObs,
      treeCov: A.treeCov,
      treePid: CORE.treePid,
      treeGlOf: CORE.treeGlOf,
      unitRankOf: CORE.unitRankOf,
      POOL_OFF: [],
      poolStats: () => ({G: ['A'], per: {A: {k: X.photos.length, L: X.photos, views: ['wide']}}, play: [], st: {}, off: {}}),
      fuDataM: () => ({D: {F: {}, play: {[X.species]: X.photos}, other: []}}),
      FISHC: {species: {[X.species]: {id: X.species}}, units: U, cand: {}, plays: [], byF: {}, genera: {}},
      readView: F => F,
      fuJ: () => null,
      fishState: () => ''
    });
  vm.runInContext(
    [
      block(ADMIN, 'const treePlayOf = (D, units, sp) =>', '\n  );\n', {through: true, file: 'admin.js'}),
      block(ADMIN, 'const PSTATS_DATA = {', '\n};\n', {through: true, file: 'admin.js'}),
      'this.PSTATS_DATA = PSTATS_DATA;'
    ].join('\n'),
    ctx
  );
  const shown = shape => ctx.PSTATS_DATA[shape].read({rank: 'species', unitRank: 'family'}).units.map(u => u.obs);
  assert.deepStrictEqual([shown('flat'), shown('tree')], [[X.photos.length], [X.photos.length]]);
});

test('one module per rule: admin.js and autosort.js count distinct observations only in the module (towardObs, rawObs, ownObs)', () => {
  // The contract itself (Pierre, 2026-12-10 06:36: one module that every tool calls): a new count of observations written
  // outside the module would be a second copy of the rule, so its absence is what is checked.
  const src = {'admin.js': ADMIN, 'autosort.js': AUTOSORT};
  for (const [file, s] of Object.entries(src)) {
    const own = (s.match(/new Set\([^;]*?\.map\((?:obsOf|p => p\.o \|\| p\.f|q => q\.o \|\| q\.f)\)\)\.size/g) || []).length;
    assert.strictEqual(
      own,
      file === 'autosort.js' ? 3 : 0,
      `${file}: a count of observations outside the module's towardObs / rawObs / ownObs`
    );
  }
  // On the shared case the two meanings differ by his photos alone.
  assert.deepStrictEqual([A.towardObs(X.photos), A.rawObs(X.photos), A.ownObs(X.photos)], [5, 10, 5]);
  assert.deepStrictEqual([A.towardObs(his), A.rawObs(others)], [0, 5]);
});

// The own-photo test as a counting rule: a record's own field read to leave it out of, or set it apart from, a count
// (`not p.get('own')`, `if p.get("own"):`, `if o["own"]]`...). Each file's number is pinned: a new one fails, a site that
// moves to the module lowers it (and its number here). Not the rule: the sites that copy or label the field (a record
// built, a licence, a judging sheet's tag, an origin). Still to move to the module, named: tools/fetch_fish.py (select's
// own-first take, species_room, the life-stage counter, the paging test, the phase search) and tools/fetch_seaslugs.py
// (held, stages), each called per species and list.
const RULE =
  /\b(?:not|or)\s+[\w.]+(?:\.get\(\s*['"]own['"]\s*\)|\[\s*['"]own['"]\s*\])|\bif\s+[\w.]+(?:\.get\(\s*['"]own['"]\s*\)|\[\s*['"]own['"]\s*\])\s*(?::|\]|\))/g;
const PINNED = {
  'fetch_fish.py': 5, // still to move: select's own-first take, species_room, the life-stage counter, the paging test, the phase search
  'fetch_seaslugs.py': 5, // still to move: held, stages, the own search's pick; and its report's two counts (display)
  'fish_common.py': 3, // the stopgap gallery's order and pick, no target
  'fish_game.py': 1, // copies the flag onto a game record
  'judging_manifest.py': 1, // a photo's source label
  'rights.py': 1, // the rights class
  'tag_origin.py': 2 // a photo's origin
};
test('no second copy of the rule in tools/*.py: only the pinned sites read the own field as a count', () => {
  const dir = path.join(ROOT, 'tools'),
    found = {};
  fs.readdirSync(dir)
    .filter(f => f.endsWith('.py'))
    .forEach(f => {
      const k = (fs.readFileSync(path.join(dir, f), 'utf8').match(RULE) || []).length;
      if (k) found[f] = k;
    });
  assert.deepStrictEqual(found, PINNED, 'a new own-photo count: call tools/toward.py (autosort.js) instead');
});
