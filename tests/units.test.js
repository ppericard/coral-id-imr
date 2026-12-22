require('./slot.js').testGuard();
// The unit registry, data/units.json (docs/reviews/2026-11-23-one-id-scheme.md §2.1 and §4 A12, REE-256 step 2): an entry for
// every unit id ever minted, built by tools/units.js from the content files and the file before it. It only grows: an entry
// on main that the file lacks fails, a retired id is never given to a unit again, and every unit of the content has an entry.
// Dormant: nothing reads the file yet.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {execFileSync} = require('child_process');
const C = require('../core.js'),
  U = require('../tools/units.js');

const ROOT = path.join(__dirname, '..'),
  SHAPE = ['id', 'name', 'taxon', 'since', 'status', 'to', 'old'],
  TAXON = ['name', 'rank', 'authority', 'authorityId'];

// The registry as main holds it, or null when there is none to compare with (no ref, or main has no registry yet). On a PR
// the checked-out commit is GitHub's merge of the PR into main, so its first parent is main; elsewhere origin/main.
function base() {
  const git = (...a) => execFileSync('git', ['-C', ROOT, ...a], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}),
    merged = (() => {
      try {
        git('rev-parse', '--verify', '-q', 'HEAD^2');
        return true;
      } catch (e) {
        return false;
      }
    })();
  for (const ref of ['origin/main', ...(merged ? ['HEAD^1'] : [])])
    try {
      return JSON.parse(git('show', `${ref}:${U.FILE}`)).units;
    } catch (e) {
      /* no such ref, or no registry there */
    }
  return null;
}

test('every unit of the content has an entry in the registry, and the registry holds nothing against the contract', () => {
  assert.deepStrictEqual(U.check(), []);
});

test('the registry only grows: no entry of main is missing (A12)', t => {
  const before = base();
  if (!before) return t.skip('main has no registry to compare with');
  assert.deepStrictEqual(U.lost(before, U.load()), []);
  // the check bites
  assert.deepStrictEqual(U.lost([{id: 'a:b:C'}, {id: 'a:b:D'}], [{id: 'a:b:C'}, {id: 'a:b:E'}]), ['a:b:D']);
});

test('an entry has the shape of the plan, one per line, in id order, and one entry per unit of the content', () => {
  const file = fs.readFileSync(path.join(ROOT, U.FILE), 'utf8'),
    E = U.load();
  assert.ok(file.startsWith('{"v": 1, "units": [\n') && file.endsWith('\n]}\n'));
  assert.strictEqual(file.split('\n').length, E.length + 3, 'one entry per line');
  assert.strictEqual(file, U.text(E), 'the file is the text its entries write');
  assert.deepStrictEqual(
    E.map(e => e.id),
    E.map(e => e.id).sort(),
    'in id order'
  );
  for (const e of E) {
    assert.deepStrictEqual(Object.keys(e), SHAPE, e.id);
    assert.deepStrictEqual(Object.keys(e.taxon), TAXON, e.id);
    assert.ok(C.idParts(e.id), e.id);
    assert.ok(e.name && e.taxon.name, e.id + ' has a name and a taxon name');
    assert.match(e.since, /^\d{4}-\d{2}-\d{2}$/, e.id);
    assert.ok(Array.isArray(e.old), e.id + ' keeps its ids before the scheme as history (empty for a unit met since)');
    assert.ok((e.taxon.authority === null) === (e.taxon.authorityId === null), e.id + ': an authority comes with its id');
  }
  const units = U.unitsOf(),
    ids = new Set(E.map(e => e.id));
  assert.ok(units.length > 1900);
  for (const u of units) assert.ok(ids.has(u.id), u.id);
});

test('a species the subject asks by common name only has its common-name unit, and its scientific-name unit when asked so', () => {
  const by = Object.fromEntries(U.load().map(e => [e.id, e]));
  assert.strictEqual(by['fish:species:s091'].name, 'Ternate chromis');
  assert.strictEqual(by['fish:sciname:s091'].name, 'Chromis ternatensis');
  assert.strictEqual(by['fish:sciname:s091'].taxon.name, 'Chromis ternatensis');
  assert.deepStrictEqual(by['fish:sciname:s091'].taxon.authority, 'WoRMS');
  assert.ok(by['fish:sciname:s091'].taxon.authorityId > 0);
  assert.strictEqual(by['fish:sciname:s091'].old[0], 'sci:s091');
  // the sea slugs ask by scientific name only (SUBJECTS names): no common-name unit, the informal species included
  assert.ok(!Object.keys(by).some(id => id.startsWith('seaslug:species:')));
  assert.strictEqual(by['seaslug:sciname:xgoniobranchussp5'].taxon.authority, null);
  // the corals start with the genus name and no authority id
  assert.deepStrictEqual(by['coral:genus:Acropora'].taxon, {name: 'Acropora', rank: 'genus', authority: null, authorityId: null});
});

// A copy of the registry's inputs in a folder of its own: the content files linked, the registry written as asked.
function folder(units) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'units-'));
  for (const f of ['data.json', 'fish.json', 'seaslug.json']) fs.symlinkSync(path.join(ROOT, f), path.join(d, f));
  fs.mkdirSync(path.join(d, 'data'));
  if (units) fs.writeFileSync(path.join(d, U.FILE), U.text(units));
  return d;
}

test('the check names what is wrong: a unit with no entry, a duplicate, a retired id in use, a bad status', () => {
  const all = U.merge([], U.rowsOf(U.unitsOf()).rows, '2026-11-30'),
    run = units => {
      const d = folder(units);
      try {
        return U.check(d);
      } finally {
        fs.rmSync(d, {recursive: true, force: true});
      }
    },
    keep = id => all.filter(e => e.id !== id),
    set = (id, f) => all.map(e => (e.id === id ? {...e, ...f} : e));
  assert.deepStrictEqual(run(all), []);
  assert.match(run(keep('coral:genus:Acropora')).join('\n'), /no entry for coral:genus:Acropora:/);
  assert.match(run([...all, all[0]]).join('\n'), /an id is there twice/);
  assert.match(
    run(set('coral:genus:Acropora', {status: 'retired', to: 'coral:genus:Isopora'})).join('\n'),
    /Acropora is retired and is in use again/
  );
  assert.match(run(set('coral:genus:Acropora', {status: 'retired', to: null})).join('\n'), /retired with no `to`/);
  assert.match(run(set('coral:genus:Acropora', {to: 'coral:genus:Isopora'})).join('\n'), /active and has a `to`/);
  assert.match(run(set('coral:genus:Acropora', {status: 'gone'})).join('\n'), /the status "gone"/);
  assert.match(run([...all, {...all[0], id: 'coral:genus:ACROPORA'}]).join('\n'), /equal but for case/);
  assert.match(run([...all, {...all[0], id: 'coral:nosuch:X'}]).join('\n'), /coral:nosuch:X is not an id of the scheme/);
  // an entry whose unit left the content is no failure: it stays, retired by hand when its unit went elsewhere
  assert.deepStrictEqual(run([...all, {...all[0], id: 'coral:genus:Gone', old: ['Gone']}]), []);
});

test('the builder never drops an entry, keeps what is hand set, refreshes a name and a taxon, and never reuses a retired id', () => {
  const rows = U.rowsOf(U.unitsOf()).rows,
    first = U.merge([], rows, '2026-11-30'),
    gone = {
      id: 'coral:genus:Gone',
      name: 'Gone',
      taxon: {name: 'Gone', rank: 'genus', authority: null, authorityId: null},
      since: '2026-01-01',
      status: 'retired',
      to: 'coral:genus:Acropora',
      old: ['Gone']
    },
    stale = first.map(e =>
      e.id === 'coral:genus:Acropora'
        ? {...e, name: 'Old name', taxon: {...e.taxon, name: 'Old name'}, since: '2026-01-02', old: ['Acropora', 'Acropora2']}
        : e
    ),
    again = U.merge([...stale, gone], rows, '2026-12-31');
  assert.deepStrictEqual(U.lost([...stale, gone], again), [], 'nothing dropped');
  assert.strictEqual(again.length, first.length + 1);
  const a = again.find(e => e.id === 'coral:genus:Acropora');
  assert.strictEqual(a.name, 'Acropora', "the name is the content's");
  assert.strictEqual(a.taxon.name, 'Acropora');
  assert.strictEqual(a.since, '2026-01-02', 'since is kept');
  assert.deepStrictEqual(a.old, ['Acropora', 'Acropora2'], 'old is kept and the id before the scheme is in it once');
  assert.deepStrictEqual(
    again.find(e => e.id === gone.id),
    gone,
    'an entry whose unit left is kept as it was'
  );
  // a new unit gets the day it was added; nothing else of an old entry moves
  const fewer = U.merge(
    first.filter(e => e.id !== 'fish:genus:Naso'),
    rows,
    '2026-12-31'
  );
  assert.strictEqual(fewer.find(e => e.id === 'fish:genus:Naso').since, '2026-12-31');
  assert.strictEqual(fewer.find(e => e.id === 'fish:genus:Chromis').since, '2026-11-30');
  assert.deepStrictEqual(U.merge(first, rows, '2027-01-01'), first, 'run again, nothing changes');
  // a retired id is not given to a unit again
  assert.throws(
    () =>
      U.merge(
        first.map(e => (e.id === 'coral:genus:Acropora' ? {...e, status: 'retired', to: 'coral:genus:Isopora'} : e)),
        rows,
        'x'
      ),
    /retired/
  );
  // ids come out in order, one per line
  assert.deepStrictEqual(
    again.map(e => e.id),
    again.map(e => e.id).sort()
  );
});

test('each unit is its id of the scheme as the content spells it, with no collision and no loss', () => {
  const {rows, bad} = U.rowsOf(U.unitsOf());
  assert.deepStrictEqual(bad, []);
  assert.strictEqual(new Set(rows.map(u => u.id)).size, rows.length);
  assert.strictEqual(new Set(rows.map(u => u.id.toLowerCase())).size, rows.length);
  // a planted collision and a planted wrong id are named
  const twice = U.rowsOf([
    {subject: 'coral', id: 'coral:genus:Acropora', name: 'a', taxon: {}},
    {subject: 'coral', id: 'coral:genus:Acropora', name: 'a', taxon: {}}
  ]);
  assert.match(twice.bad.join(), /coral:genus:Acropora: the id of two units/);
  const cased = U.rowsOf([
    {subject: 'coral', id: 'coral:genus:Acropora', name: 'a', taxon: {}},
    {subject: 'coral', id: 'coral:genus:ACROPORA', name: 'a', taxon: {}}
  ]);
  assert.match(cased.bad.join(), /equal but for case/);
  assert.match(U.rowsOf([{subject: 'coral', id: 'Acropora', name: 'a', taxon: {}}]).bad.join(), /not an id of the scheme/);
  assert.match(U.rowsOf([{subject: 'coral', id: 'fish:genus:Naso', name: 'a', taxon: {}}]).bad.join(), /not an id of the scheme/);
});

// The proof of the switch for this tool (REE-256, plan §4 F5): the content files in the spelling of before the scheme and in the
// scheme's give the same units, one to one, and a registry built from either is the one in the repository.
test('the units are the same from the content files in either spelling, and the registry comes out as it is', () => {
  const have = U.unitsOf();
  assert.ok(
    have.every(u => C.idParts(u.id)),
    'every unit is an id of the scheme'
  );
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'units-spell-'));
  try {
    // the scheme's spelling of each file, as the app and the sheet read it (idsOfFile), written out
    for (const S of C.SUBJECTS) {
      const f = (S.replayed && S.replayed.file) || S.pool.files[0];
      fs.writeFileSync(path.join(dir, f), JSON.stringify(C.idsOfFile(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), f, true)));
    }
    const was = U.unitsOf(ROOT),
      now = U.unitsOf(dir);
    assert.deepStrictEqual(now, was, 'the same units, in the same order, with the same names and taxa');
    // no unit lost and none renamed but in its spelling: each family, genus and coral genus the files hold as written is
    // listed, one to one, in the `old` of the entry of the unit it became (the registry keeps the history)
    const entries = new Map(U.load().map(e => [e.id, e]));
    for (const S of C.SUBJECTS) {
      const f = (S.replayed && S.replayed.file) || S.pool.files[0],
        raw = JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')),
        written = S.flat
          ? [...Object.keys(raw.gen), ...Object.keys((raw.x || {}).gen || {})]
          : [...raw.families.map(x => x.id), ...raw.genera.map(x => x.id)],
        units = was.filter(u => u.subject === S.id).slice(0, written.length);
      assert.strictEqual(units.length, written.length, S.id);
      // (a file already respelt holds the id itself: it is the entry's id)
      written.forEach((w, i) =>
        assert.ok(C.idParts(w) ? w === units[i].id : entries.get(units[i].id).old.includes(w), `${w} is listed under ${units[i].id}`)
      );
      assert.strictEqual(new Set(units.map(u => u.id)).size, written.length, S.id + ': one unit for each, none twice');
    }
    // a second reading of the scheme's own spelling moves nothing (idempotent)
    assert.deepStrictEqual(U.unitsOf(dir), now);
    assert.deepStrictEqual(U.merge(U.load(), U.rowsOf(now).rows, '2099-01-01'), U.load(), 'the registry is the one in the repository');
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
