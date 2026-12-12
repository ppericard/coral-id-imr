require('./slot.js').testGuard();
// The tools that read several subjects' files hold the scheme (REE-256, plan docs/reviews/2026-12-11-id-scheme-plan.md §4 F5;
// Pierre, 2026-12-11 21:55: «il faut que ça soit les nouveaux identifiants partout pareil ... y compris du coup les outils qui
// lisent les anciens identifiants»). Each tool of the lane gives the same result from the content files in the spelling of
// before the scheme and in the scheme's, key for key: the files are respelt here, in a folder of their own, the way the builders
// of the other lanes will write them (every species Key and every `sp` a full id, the corals' genera by their ids), and read
// by the tool from there. The tools that touch no unit id (licences.py: tests/licences.test.js; curplay, photos, photo_measure,
// brief) are shown to pass every key through. Needs python3 and node.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {execFileSync} = require('child_process');
const C = require('../core.js');
const ROOT = path.join(__dirname, '..');
const py = code =>
  JSON.parse(
    execFileSync('python3', ['-B', '-c', `import sys, json\nsys.path.insert(0, 'tools')\n${code}`], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 1 << 28
    })
  );
const read = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

// One unit key in the scheme: the fish species by their Key, the fish's old IMR entries (t01...) by the family they name here,
// the corals' genera by their names. Keys already of the scheme pass (idempotent, as the readers are).
// (the fixtures write the ids by hand, as the builders' files will hold them; each is checked against the grammar)
const mint = (subject, rank, k) => {
  const id = `${subject}:${rank}:${k}`;
  assert.ok(C.idParts(id), id);
  return id;
};
const key = k =>
  /^s\d+$/.test(k)
    ? mint('fish', 'species', k)
    : /^t\d+$/.test(k)
      ? mint('fish', 'family', 'Entry' + k)
      : /^[A-Z][a-z]+$/.test(k)
        ? mint('coral', 'genus', k)
        : k;
// A content file with every unit it holds in the scheme: the maps keyed by unit (cand, photos, sheet, curation's), every `sp`
// and every list of species ids.
const UNIT_MAPS = ['cand', 'photos', 'sheet', 'genera', 'add'];
function respell(v, f) {
  const deep = x =>
    Array.isArray(x)
      ? x.map(deep)
      : x && typeof x === 'object'
        ? Object.fromEntries(
            Object.entries(x).map(([k, y]) => {
              if (k === 'sp' && typeof y === 'string') return [k, key(y)];
              if (UNIT_MAPS.includes(k) && y && typeof y === 'object' && !Array.isArray(y) && !['add'].includes(k))
                return [k, Object.fromEntries(Object.entries(y).map(([u, L]) => [key(u), deep(L)]))];
              return [k, deep(y)];
            })
          )
        : x;
  // the app's own reading first (the corals' keys, the fish's and sea slugs' families and genera), then the species Keys
  const w = C.idsOfFile(v, f, true);
  const out = deep(w);
  if (f === 'fish.json') out.species = out.species.map(s => ({...s, id: key(s.id)}));
  return out;
}
// The files in a folder of their own: respelt in the scheme, or (scheme false) as the repository holds them.
function folder(files, scheme = true) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'idtools-'));
  for (const f of files) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), {recursive: true});
    const v = JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
    fs.writeFileSync(path.join(dir, f), JSON.stringify(scheme ? respell(v, f) : v));
  }
  return dir;
}
const cleanup = dir => fs.rmSync(dir, {recursive: true, force: true});

test('tools/taxonomy.py: the inputs of the coral and fish sections are the same from files in either spelling', () => {
  const dir = folder(['data.json', 'data/cand.json', 'fish.json', 'data/fish-cand.json', 'fish-game.json']);
  try {
    // the files really are in the scheme here
    assert.ok(Object.keys(read(dir, 'data.json').gen).every(k => C.idParts(k)));
    assert.ok(read(dir, 'fish.json').species.every(s => C.idParts(s.id)));
    const R = py(`import taxonomy as X, unitids
from pathlib import Path
from idkey import key_of
def keys(v):
    return sorted(key_of(u) for u in v)
def run(root):
    X.ROOT = Path(root)
    c, f = X.coral_inputs(), X.fish_inputs()
    f['species'] = {n: {**s, 'app': {**s['app'], 'id': key_of(s['app']['id'])}} for n, s in f['species'].items()}
    f['photos'] = {n: keys(u) for n, u in f['photos'].items()}
    return {'coral': c, 'fish': f}
here = run(${JSON.stringify(ROOT)})
there = run(${JSON.stringify(dir)})
print(json.dumps({'same': here == there, 'coral': len(here['coral']['genera']), 'species': len(here['fish']['species']),
                  'names': len(here['fish']['photos']),
                  'ids': [s['app']['id'] for s in list(there['fish']['species'].values())[:2]]}))`);
    assert.strictEqual(R.same, true, 'the coral genera, their roles and the photo names; the fish genera, species and photo names');
    assert.ok(R.coral > 60 && R.species > 600 && R.names > 600);
    // the species Key a photo's unit and a species record meet at is read the same from a full id and from the Key alone
    const K = py(`from idkey import key_of
print(json.dumps([key_of('fish:species:s091'), key_of('s091'), key_of('Acropora'), key_of('coral:genus:Acropora'), key_of(None)]))`);
    assert.deepStrictEqual(K, ['s091', 's091', 'Acropora', 'Acropora', null]);
  } finally {
    cleanup(dir);
  }
});

test('tools/taxonomy.py: taxonomy.json stays a reference of taxa, its genera keyed by name (a name is not an id)', () => {
  const T = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/taxonomy.json'), 'utf8'));
  for (const sec of [T.coral, T.fish])
    assert.ok(
      Object.keys(sec.gen).every(n => !C.idParts(n)),
      'no unit id as a key of gen'
    );
  const D = C.idsOfFile(JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8')), 'data.json', true);
  assert.deepStrictEqual(
    Object.keys(T.coral.gen).sort(),
    [...Object.values(D.gen), ...Object.values(D.x.gen)].map(g => g.name).sort(),
    "the corals' genera are the names the records carry"
  );
});

test('tools/photo_recheck.py and tools/r2_move.py read the files in the scheme: the corals by their ids', () => {
  const R = py(`import photo_recheck as P, unitids
from pathlib import Path
recs = P.inventory(Path(${JSON.stringify(ROOT)}))
coral = [r for r in recs if r['subj'] == 'coral']
print(json.dumps({'n': len(recs), 'units': sorted({r['node'] for r in coral})[:2], 'names': sorted({r['genus'] for r in coral})[:2],
                  'all_ids': all(unitids.parts(r['node']) for r in coral), 'none_without_name': all(r['genus'] for r in coral),
                  'sea': sorted({r['sp'][:14] for r in recs if r['subj'] == 'seaslug'})}))`);
  assert.ok(R.n > 1000);
  assert.ok(R.all_ids, 'every coral photo is filed under a unit id');
  assert.ok(R.none_without_name, 'and under its genus name, from the record');
  assert.ok(R.units[0].startsWith('coral:genus:'));
  const M = execFileSync('python3', ['-B', 'tools/r2_move.py'], {cwd: ROOT, encoding: 'utf8'});
  assert.match(M, /Leave img\/ \(online original, on R2\)/);
});

test('tools/curplay.py, photos.py, photo_measure.py and brief.py touch no unit id: the same result from files in either spelling', () => {
  const dir = folder([
    'curation.json',
    'data.json',
    'data/cand.json',
    'fish-photos.json',
    'fish-game.json',
    'seaslug-game.json',
    'data/fish-cand.json',
    'data/suggest.json'
  ]);
  try {
    const R = py(`import curplay, photos, photo_measure, brief, unitids
from pathlib import Path
def over(root):
    r = str(root)
    cur = json.load(open(r + '/curation.json'))
    recs = photos.records(r)
    brief.ROOT = r
    return {'slim': json.dumps(curplay.slim(cur), sort_keys=True),
            'records': sorted(recs), 'online': sorted(photos.online(recs)), 'tiles': sorted(photos.tiles(recs)),
            'gitonly': sorted(photos.gitonly(recs)),
            'game': sorted((f, v[0]) for f, v in photo_measure.game_photos(r).items()),
            'todo': brief.fish_todo()}
a = over(${JSON.stringify(ROOT)})
b = over(${JSON.stringify(dir)})
# curplay's result is the same document in either spelling: the keys of the one are the keys of the other, nothing dropped
# but what it drops
print(json.dumps({'photos': a['records'] == b['records'], 'online': a['online'] == b['online'], 'tiles': a['tiles'] == b['tiles'],
                  'gitonly': a['gitonly'] == b['gitonly'], 'game': a['game'] == b['game'], 'todo': [a['todo'], b['todo']],
                  'slim': [a['slim'], b['slim']], 'n': [len(a['records']), len(a['game'])]}))`);
    assert.ok(R.photos && R.online && R.tiles && R.gitonly && R.game, 'the same photos, in the same places');
    assert.deepStrictEqual(R.todo[1], R.todo[0], "brief.py's count of the fish candidates waiting");
    assert.ok(R.todo[0] && R.todo[0][0] >= 0 && R.n[0] > 1000 && R.n[1] > 1000);
    // curplay.slim: the same document, its keys respelt and nothing else
    const slimA = JSON.parse(R.slim[0]),
      slimB = JSON.parse(R.slim[1]);
    assert.deepStrictEqual(slimB, respell(slimA, 'curation.json'), "the players' copy is the same document, key for key");
  } finally {
    cleanup(dir);
  }
});

// The deploy writes the players' copy (tools/build_site.py runs tools/curplay.py) from curation.json, the candidates and the
// suggestions; F3 and F4 respell those files after this tool. So it reads them in the scheme (tools/unitids.py load) whatever
// spelling each holds, and curation-play.json comes out the same from the one as from the other.
test('tools/curplay.py writes the same curation-play.json from curation.json and the candidates in either spelling', () => {
  const files = ['curation.json', 'data/fish-cand.json', 'data/suggest.json'];
  const run = dir => {
    execFileSync('python3', ['-B', 'tools/curplay.py', dir], {cwd: ROOT, encoding: 'utf8'});
    return fs.readFileSync(path.join(dir, 'curation-play.json'), 'utf8');
  };
  const old = folder(files, false),
    scheme = folder(files, true);
  try {
    assert.ok(
      Object.keys(read(scheme, 'data/fish-cand.json').cand).every(k => C.idParts(k)),
      'the candidates are in the scheme there'
    );
    const a = run(old),
      b = run(scheme);
    assert.strictEqual(a, b, 'the same bytes');
    assert.ok(a.length > 1000);
    // and it holds the scheme: no key of the coral or fish parts in the spelling of before it
    const play = JSON.parse(a);
    assert.ok(
      Object.keys(play.genera || {}).every(k => C.idParts(k)),
      "the corals' genera by their ids"
    );
    assert.ok(
      Object.keys((play.fish || {}).genera || {}).every(k => C.idParts(k)),
      "the fish's families by their ids"
    );
  } finally {
    cleanup(old);
    cleanup(scheme);
  }
});
