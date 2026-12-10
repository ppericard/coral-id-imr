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
  const bridge = fs.readFileSync(path.join(ROOT, 'tools', 'toward.py'), 'utf8'),
    entry = fs.readFileSync(path.join(ROOT, 'tools', 'toward.js'), 'utf8');
  assert.doesNotMatch(bridge, /['"]own['"]/, 'the bridge never reads the own field');
  assert.match(entry, /require\('\.\.\/autosort\.js'\)/);
  assert.match(entry, /towardTarget\(r\)/);
  assert.match(entry, /towardObs\(L\)/);
});

// One count, two meanings, each named in the module (autosort.js): towardObs, the count toward a target, for every
// target-based check; rawObs, every observation, his included, for display only. Each reader is listed here with its
// meaning, so a reader that switches meaning, or a new count of observations outside the module, fails.
const ADMIN = fs.readFileSync(path.join(ROOT, 'admin.js'), 'utf8'),
  AUTOSORT = fs.readFileSync(path.join(ROOT, 'autosort.js'), 'utf8');
const READERS = {
  target: [
    ['autosort.js', 'cellRoom, the auto-sort room of a coral cell', /if \(!ok\(n, v, p\) \|\| !towardTarget\(p\)\) return true;/],
    ['autosort.js', 'treeRun, the auto-sort room of a species', /if \(!treeInPlay\(F, f, sid, sug\) \|\| !towardTarget\(p\)\) return;/],
    ['autosort.js', 'treeRun, his sure add fits', /counts = towardTarget\(p\),/],
    ['autosort.js', 'treeAfter, the projection (the Gap)', /\[sid, towardObs\(L\)\]/],
    ['autosort.js', "treeQueue, full and the others' order", /others = towardObs\(inPlay\[sid\]\),/],
    ['autosort.js', 'treeNeeds, so ✓ Validated', /under = sids\.filter\(s => towardObs\(play\[s\]\) < treeTarget\(species\[s\]\)\)/],
    ['autosort.js', 'treeCov obs (coverage, its sums and ok, treeLook, treeX, admin-taxa)', /obs = towardObs\(L\),/],
    ['autosort.js', 'treeCov waitObs (Where to look)', /waitObs: towardObs\(W\.filter/],
    ['admin.js', 'covCell cap (every coral cap, level, gap, thinness and Where to look)', /cap: towardObs\(counted\)/],
    ['admin.js', 'viewRoom, a coral cell room', /\.L\.filter\(towardTarget\)/],
    ['admin.js', "Where to look's Several zooms row (covCell cap)", /m = c\.cap;/],
    ['admin.js', 'Needs photos', /towardObs\(D\.play\[n\.sid\]\) < treeTarget\(sp\[n\.sid\]\)/],
    ['admin.js', 'a species heading (obs/target)', /obs = towardObs\(all\),/]
  ],
  display: [
    ['autosort.js', 'treeCov raw (Photo stats, fish and sea slugs)', /raw: rawObs\(L\),/],
    ['admin.js', 'covCell obs (a coverage cell title)', /obs: rawObs\(counted\)/],
    ['admin.js', 'Photo stats, PSTATS_DATA flat reader (corals)', /obs: rawObs\(per\[n\]\.L\),/],
    ['admin.js', 'Photo stats, PSTATS_DATA tree reader (fish and sea slugs)', /obs: r\.raw,/]
  ]
};
test('every reader of an observation count uses the module, with its meaning: toward a target, or display only', () => {
  const src = {'admin.js': ADMIN, 'autosort.js': AUTOSORT};
  for (const [kind, L] of Object.entries(READERS))
    for (const [file, what, re] of L)
      assert.strictEqual((src[file].match(new RegExp(re, 'g')) || []).length, 1, `${kind}: ${what} (${file})`);
  // The module's own counts are the only distinct-observation counts in admin.js and autosort.js.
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
