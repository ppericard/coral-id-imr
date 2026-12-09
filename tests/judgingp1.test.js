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
  {f: 'imr-p1_i1', source: 'imr', status: 'live'},
  {f: 'imrl-p1_g1', source: 'imr', status: 'live'},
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
  bad(
    {duplicates: [{keep: 'inat1', drop: ['imr1']}], over: {inat1: {aside: 'exclude', note: 'a hand over the coral'}}},
    /no twin would stay/
  );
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

// Visual criteria only (Pierre, 2026-11-04 for the fish; 2026-12-09 for the corals; judging/BRIEF.md): the judge never says
// which genus a photo shows. A "genus" field or a doubt on the genus is refused; "aside" sets a photo aside on what is seen.
test('the genus pass refuses any identity judgement', () => {
  const bad = (out, re) => {
    const r = check(out);
    assert.strictEqual(r.status, 1, r.text);
    assert.match(r.text, re);
  };
  bad({over: {inat1: {genus: 'Porites', note: 'looks like Porites'}}}, /"genus" is refused: the judge never judges which genus/);
  bad({over: {inat1: {genus: 'exclude', note: 'a hand'}}}, /"genus" is refused/);
  bad({over: {inat1: {unsure: ['genus'], note: 'not sure'}}}, /unsure "genus" is refused/);
  bad({over: {inat1: {aside: 'Porites', note: 'looks like Porites'}}}, /aside is "exclude" or "cmp"/);
  bad({over: {imr1: {aside: 'cmp', note: 'a plate'}}}, /never set aside as a comparison/);
  assert.strictEqual(
    check({over: {inat1: {aside: 'exclude', unsure: ['aside'], note: 'a hand over a fifth'}, inat2: {aside: 'cmp', note: 'a plate'}}})
      .status,
    0
  );
});

test('the genus pass imports a photo set aside under data/suggest.json "genus", exclude or cmp only, its doubt as "aside"', () => {
  const dir = scratch({over: {inat1: {aside: 'exclude', unsure: ['aside'], note: 'a hand'}, inat2: {aside: 'cmp', note: 'a plate'}}});
  try {
    const r = run(dir, 'Acropora');
    assert.strictEqual(r.status, 0, r.stdout + r.stderr);
    const P = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'suggest.json'), 'utf8')).photo;
    assert.deepStrictEqual(P.inat1, {genus: 'exclude', from: 'Acropora', unsure: ['aside'], note: 'a hand'});
    assert.deepStrictEqual(P.inat2, {genus: 'cmp', from: 'Acropora', note: 'a plate'});
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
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

// P1: IMR photos are never auto-rated Poor. The app (core.js autoQ) and the admin (admin.js autoQ) already read an IMR
// photo's automatic 1 as 2; the two writers of quality.json now never write it (tools/autoq.py).
const poor = {imr: {'imr-p1_i1': {quality: 1}, 'imrl-p1_g1': {quality: 1}, inat1: {quality: 1}}};

test('autoq.cap: an automatic Poor is Fair for an IMR lecture photo, as the app and the admin read it, and only for it', () => {
  const ex = [
    ['imr-p12_i8', 1, 2],
    ['imrl-p10_g42', 1, 2],
    ['imr-p12_i8', 2, 2],
    ['imr-p12_i8', 3, 3],
    ['inat-123-1', 1, 1],
    ['acropora-cf-2-00', 1, 1]
  ];
  const out = py(`from autoq import cap\nprint(json.dumps([cap(f, q) for f, q, _ in json.load(sys.stdin)]))`, JSON.stringify(ex));
  assert.deepStrictEqual(
    out,
    ex.map(x => x[2])
  );
  // the same id test as the readers' (core.js, admin.js)
  const rule = /\/\^imrl\?-\/\.test\(f\)/;
  assert.match(fs.readFileSync(path.join(ROOT, 'core.js'), 'utf8'), rule);
  assert.match(fs.readFileSync(path.join(ROOT, 'admin.js'), 'utf8'), rule);
  assert.match(fs.readFileSync(path.join(ROOT, 'tools', 'autoq.py'), 'utf8'), /\^imrl\?-/);
});

test('the import warns of an IMR photo rated Poor and writes it as Fair; another photo keeps its Poor', () => {
  const r = check({over: poor.imr});
  assert.strictEqual(r.status, 0, r.text);
  assert.match(r.text, /warning: Acropora\/imr-p1_i1: an IMR lecture photo is never auto-rated Poor/);
  assert.match(r.text, /warning: Acropora\/imrl-p1_g1: /);
  assert.doesNotMatch(r.text, /Acropora\/inat1: an IMR/);
  const dir = scratch({over: poor.imr});
  try {
    const i = run(dir, 'Acropora');
    assert.strictEqual(i.status, 0, i.stdout + i.stderr);
    const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const q = read('quality.json').q;
    assert.deepStrictEqual([q['imr-p1_i1'], q['imrl-p1_g1'], q.inat1, q.imr1], [2, 2, 1, 3]);
    const sq = read('data/suggest.json').quality;
    assert.deepStrictEqual([sq['imr-p1_i1'], sq['imrl-p1_g1'], sq.inat1], [2, 2, 1]);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('photo_quality.py caps its ratings last, after every source of them, and the written quality.json holds no IMR Poor', () => {
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'photo_quality.py'), 'utf8');
  const cap = src.indexOf('Q = {f: autoq.cap(f, q) for f, q in Q.items()}');
  assert.ok(cap > 0, 'the cap is applied');
  assert.ok(cap > src.lastIndexOf('Q.update('), 'after the measured, the by-eye and the agent ratings');
  assert.ok(cap < src.indexOf("json.dump({'v': 1, 'q': Q}"), 'before quality.json is written');
  // the committed file is what that run writes: no automatic Poor for an IMR lecture photo
  const Q = JSON.parse(fs.readFileSync(path.join(ROOT, 'quality.json'), 'utf8')).q;
  assert.deepStrictEqual(
    Object.keys(Q).filter(f => /^imrl?-/.test(f) && Q[f] === 1),
    []
  );
});
