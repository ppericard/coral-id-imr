require('./slot.js').testGuard();
// Rule P1 in the judging tools (docs/rules/photos.md): no source priority anywhere, the IMR lecture photos and Pierre's own
// included. tools/judging_import.py no longer rejects a duplicate that keeps a non-IMR photo over an IMR one, nor warns when
// `featured` leaves out a Good IMR or Pierre photo, and tools/find_dups.py (tools/dup_keep.py) keeps the larger image, then the
// licence as the last tie-break, never the source. The checks that protect the data stay: a dropped photo keeps a twin that
// stays; a featured photo is live, not hidden and not dropped. Run on a scratch copy of tools/ with a small manifest:
// nothing real is read or written.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {execFileSync, spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..');

const PHOTOS = [
  {f: 'imr1', source: 'imr', status: 'live'},
  {f: 'imr2', source: 'imr', status: 'live'},
  {f: 'pierre1', source: 'pierre', status: 'live'},
  {f: 'inat1', source: 'inat-dauin', status: 'live'},
  {f: 'inat2', source: 'inat-philippines', status: 'live'},
  {f: 'cand1', source: 'inat-dauin', status: 'candidate'},
  {f: 'hid1', source: 'inat-dauin', status: 'hidden'}
].map(p => ({genus: 'Acropora', view: 'wide', ...p}));

// A scratch copy of tools/*.py with a minimal manifest, and one genus file.
function scratch(out) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'judgingp1-'));
  fs.mkdirSync(path.join(dir, 'tools'));
  for (const f of fs.readdirSync(path.join(ROOT, 'tools')))
    if (f.endsWith('.py')) fs.copyFileSync(path.join(ROOT, 'tools', f), path.join(dir, 'tools', f));
  fs.mkdirSync(path.join(dir, 'judging', 'out'), {recursive: true});
  fs.mkdirSync(path.join(dir, 'data'));
  fs.writeFileSync(
    path.join(dir, 'judging', 'manifest.json'),
    JSON.stringify({genera: {Acropora: {views: ['wide', 'medium', 'macro']}}, photos: PHOTOS, forms: [{id: 'a'}]})
  );
  // Every photo judged (the import wants them all): form a, Good, view wide; `over` changes single photos.
  const photos = {};
  PHOTOS.forEach(p => (photos[p.f] = {form: 'a', quality: 3, view: 'wide', ...((out.over || {})[p.f] || {})}));
  const {over, ...rest} = out;
  fs.writeFileSync(path.join(dir, 'judging', 'out', 'Acropora.json'), JSON.stringify({genus: 'Acropora', photos, ...rest}));
  return dir;
}
const run = (dir, ...args) => spawnSync('python3', [path.join(dir, 'tools', 'judging_import.py'), ...args], {cwd: dir, encoding: 'utf8'});
const check = out => {
  const dir = scratch(out);
  try {
    const r = run(dir, '--check', 'Acropora');
    return {status: r.status, text: r.stdout + r.stderr};
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
};

test('a duplicate may keep a non-IMR photo over an IMR one (no source priority)', () => {
  const r = check({duplicates: [{keep: 'inat1', drop: ['imr1']}]});
  assert.strictEqual(r.status, 0, r.text);
  assert.doesNotMatch(r.text, /IMR first|ERROR/);
  // and the other way round, and over Pierre's own: the source decides nothing
  assert.strictEqual(check({duplicates: [{keep: 'imr1', drop: ['inat1', 'pierre1']}]}).status, 0);
  assert.strictEqual(check({duplicates: [{keep: 'inat1', drop: ['pierre1', 'imr2']}]}).status, 0);
});

test('the import writes such a duplicate set as it is, whoever took the photos', () => {
  const dir = scratch({duplicates: [{keep: 'inat1', drop: ['imr1'], note: 'burst'}]});
  try {
    const r = run(dir, 'Acropora');
    assert.strictEqual(r.status, 0, r.stdout + r.stderr);
    const S = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'suggest.json'), 'utf8'));
    assert.deepStrictEqual(S.dup, [{genus: 'Acropora', keep: 'inat1', f: ['imr1'], note: 'burst'}]);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('featured leaves out a Good IMR or Pierre photo without a warning (rule P1)', () => {
  const r = check({featured: {wide: ['inat1', 'inat2']}});
  assert.strictEqual(r.status, 0, r.text);
  assert.doesNotMatch(r.text, /warning|IMR first|Pierre/i);
  assert.strictEqual(check({featured: {wide: ['pierre1']}}).text.includes('warning'), false);
});

test('the checks that protect the data stay: a dropped photo keeps a twin that stays', () => {
  const bad = (out, re) => {
    const r = check(out);
    assert.strictEqual(r.status, 1, r.text);
    assert.match(r.text, re);
  };
  bad({duplicates: [{drop: ['imr1']}]}, /needs "keep"/);
  bad({duplicates: [{keep: 'inat1', drop: []}]}, /non-empty list/);
  bad({duplicates: [{keep: 'inat1', drop: ['inat1']}]}, /repeats a photo/);
  bad({duplicates: [{keep: 'nope', drop: ['imr1']}]}, /lists photos not in Acropora/);
  bad({duplicates: [{keep: 'hid1', drop: ['imr1']}]}, /no twin would stay/);
  bad({duplicates: [{keep: 'inat1', drop: ['imr1']}], over: {inat1: {genus: 'exclude', note: 'not a coral'}}}, /no twin would stay/);
  // two sets that keep each other's photo would drop both twins
  bad(
    {
      duplicates: [
        {keep: 'inat1', drop: ['imr1']},
        {keep: 'imr1', drop: ['inat2']}
      ]
    },
    /another set drops/
  );
  bad({duplicates: [{keep: 'inat1', drop: ['imr1']}], featured: {wide: ['imr1']}}, /listed as a duplicate to drop/);
});

test('the checks that protect the data stay: a featured photo is live, not hidden, in its view', () => {
  const bad = (out, re) => {
    const r = check(out);
    assert.strictEqual(r.status, 1, r.text);
    assert.match(r.text, re);
  };
  bad({featured: {wide: ['hid1']}}, /hidden by Pierre/);
  bad({featured: {wide: ['cand1']}}, /candidate not listed in "add"/);
  bad({featured: {wide: ['inat1', 'inat2', 'imr1', 'imr2']}}, /at most 3/);
  bad({featured: {wide: ['inat1']}, over: {inat1: {view: 'macro'}}}, /judged as view macro/);
});

// tools/find_dups.py keeps what dup_keep.keep_order says (the Python run below), not a rank of the source.
const py = (code, input) =>
  JSON.parse(
    execFileSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools')\n${code}`], {cwd: ROOT, encoding: 'utf8', input})
  );

test('find_dups keeps the larger image, then the licence, then the file name: never the source', () => {
  const rec = {
    imr: {imr: true},
    own: {own: true, lic: 'cc-by-nc'},
    open: {lic: 'cc-by'},
    nc: {lic: 'cc-by-nc'}
  };
  const order = (group, sizes) =>
    py(
      `from dup_keep import keep_order\nD = json.load(sys.stdin)\nprint(json.dumps(keep_order(D['g'], D['r'], D['s'])))`,
      JSON.stringify({g: group, r: rec, s: sizes})
    );
  // the IMR photo is smaller: the larger iNaturalist photo is kept (it was the IMR one before)
  assert.deepStrictEqual(order(['imr', 'open'], {imr: 100, open: 200}), ['open', 'imr']);
  // the IMR photo is larger: it is kept, for its size
  assert.deepStrictEqual(order(['open', 'imr'], {imr: 300, open: 200}), ['imr', 'open']);
  // the admin's own, smaller, is no longer kept first
  assert.deepStrictEqual(order(['own', 'nc'], {own: 100, nc: 200}), ['nc', 'own']);
  // the same size: the licence, last (his own and open before the rest, IMR with the rest), then the file name
  assert.deepStrictEqual(order(['imr', 'nc', 'open'], {imr: 100, nc: 100, open: 100}), ['open', 'imr', 'nc']);
  assert.deepStrictEqual(order(['nc', 'own', 'open'], {nc: 100, own: 100, open: 100}), ['open', 'own', 'nc']);
});

test('find_dups.py uses it, and no longer ranks a photo by its source', () => {
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'find_dups.py'), 'utf8');
  assert.match(src, /from dup_keep import keep_order/);
  assert.match(src, /keep_order\(/);
  assert.doesNotMatch(src, /get\('imr'\)|get\('own'\)|IMR first/);
  const imp = fs.readFileSync(path.join(ROOT, 'tools', 'judging_import.py'), 'utf8');
  assert.doesNotMatch(imp, /IMR first/);
});
