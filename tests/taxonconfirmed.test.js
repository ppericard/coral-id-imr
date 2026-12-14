require('./slot.js').testGuard();
// A photo counts down to the deepest taxon confirmed on its observation, at every rank
// (docs/decisions/2026-12-09-taxon-counts-when-confirmed.md). The fetch tools set ct (tools/fetch_local.py ct_of, the
// one rule confirmed_line: Research Grade, two people, or the trusted expert with nobody disagreeing); the coral
// acceptance reads the same rule (ph_ok); the player state reads a photo down to ct (core.js stateTaxon), in the game's
// question, every replay's photo map and the fit's prep alike (rule S1). Offline: iNaturalist is stubbed. Needs python3.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  {execFileSync} = require('child_process');
const ROOT = path.join(__dirname, '..');
const C = require('../core.js'),
  {load} = require('./load.js');
const py = code =>
  JSON.parse(execFileSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools')\n${code}`], {cwd: ROOT, encoding: 'utf8'}));

// Made-up taxa: order 2, family 5, genus 10 (Acropora), its species 11 and 12, a subspecies 13 of 11; genus 20 (Porites).
const T = {
  ord: {id: 2, name: 'Scleractinia', ancestor_ids: [1, 2]},
  fam: {id: 5, name: 'Acroporidae', ancestor_ids: [1, 2, 5]},
  gen: {id: 10, name: 'Acropora', ancestor_ids: [1, 2, 5, 10]},
  flo: {id: 11, name: 'Acropora florida', ancestor_ids: [1, 2, 5, 10, 11]},
  oth: {id: 12, name: 'Acropora tenuis', ancestor_ids: [1, 2, 5, 10, 12]},
  sub: {id: 13, name: 'Acropora florida x', ancestor_ids: [1, 2, 5, 10, 11, 13]},
  por: {id: 20, name: 'Porites', ancestor_ids: [1, 2, 20]}
};
const id = (login, t, current = true) => ({current, user: {login}, taxon: T[t]});
// an identification chosen from iNaturalist's computer-vision suggestion
const vid = (login, t) => ({...id(login, t), vision: true});
const ob = (grade, taxon, ids) => ({quality_grade: grade, taxon: T[taxon], identifications: ids});

test('ct_of: the deepest taxon confirmed along the record’s line, at every rank; Pierre alone is one person', () => {
  const cases = {
    // Research Grade at the record's taxon: all of it
    rg: [ob('research', 'flo', []), 'Acropora florida', 'Acropora florida'],
    // two people at the species (Pierre one of them), Needs ID
    two: [ob('needs_id', 'flo', [id('ppericard', 'flo'), id('someone', 'sub'), id('x', 'por')]), 'Acropora florida', 'Acropora florida'],
    // two people at two species of one genus: the genus they agree at
    twoGenus: [ob('needs_id', 'flo', [id('a', 'flo'), id('b', 'oth')]), 'Acropora florida', 'Acropora'],
    // the same person twice is one person; a withdrawn identification does not count
    oneTwice: [ob('needs_id', 'flo', [id('a', 'flo'), id('A', 'flo')]), 'Acropora florida', ''],
    withdrawn: [ob('needs_id', 'flo', [id('a', 'flo'), id('b', 'flo', false)]), 'Acropora florida', ''],
    // observation 419197388's shape: Pierre's Acropora, the expert's A. florida
    expert: [ob('needs_id', 'flo', [id('ppericard', 'gen'), id('thamnasteroid', 'flo')]), 'Acropora florida', 'Acropora florida'],
    // the expert with another species of the genus against him: the genus nobody disputes (and the two people's)
    expertOff: [ob('needs_id', 'flo', [id('thamnasteroid', 'flo'), id('b', 'oth')]), 'Acropora florida', 'Acropora'],
    // the expert with another genus against him: the order they share
    expertFam: [ob('needs_id', 'flo', [id('thamnasteroid', 'flo'), id('b', 'por')]), 'Acropora florida', 'Scleractinia'],
    // Pierre, 2026-12-09 13:18: a disagreement chosen from iNaturalist's computer-vision suggestion (vision: true) does not
    // block the expert («ça oui»); one made without it does («ok»), and so does one that does not say (vision absent)
    expertVision: [
      ob('needs_id', 'flo', [id('thamnasteroid', 'flo'), {...id('b', 'por'), vision: true}]),
      'Acropora florida',
      'Acropora florida'
    ],
    expertHuman: [
      ob('needs_id', 'flo', [id('thamnasteroid', 'flo'), {...id('b', 'por'), vision: false}]),
      'Acropora florida',
      'Scleractinia'
    ],
    // a vision-based identification still counts as its person among two people («je clique souvent sur la proposition
    // de l'IA parce que je suis d'accord avec elle»)
    twoVision: [ob('needs_id', 'flo', [{...id('a', 'flo'), vision: true}, id('b', 'flo')]), 'Acropora florida', 'Acropora florida'],
    // the expert at the genus only: the genus
    expertGenus: [ob('needs_id', 'flo', [id('thamnasteroid', 'gen')]), 'Acropora florida', 'Acropora'],
    // Pierre's own identification alone: one person, nothing confirmed
    pierre: [ob('needs_id', 'flo', [id('ppericard', 'flo')]), 'Acropora florida', ''],
    // missing data confirms nothing: no identifications, no currency, an identification without its taxon
    none: [ob('needs_id', 'flo', []), 'Acropora florida', ''],
    noCurrent: [
      ob('needs_id', 'flo', [
        {user: {login: 'a'}, taxon: T.flo},
        {user: {login: 'b'}, taxon: T.flo}
      ]),
      'Acropora florida',
      ''
    ],
    noTaxon: [ob('needs_id', 'flo', [id('thamnasteroid', 'flo'), {current: true, user: {login: 'b'}}]), 'Acropora florida', ''],
    nothing: [null, 'Acropora florida', ''],
    // a record whose name the observation no longer gives: nothing confirmed on it
    stale: [ob('research', 'oth', []), 'Acropora florida', '']
  };
  const got = py(`import fetch_local as fl
C = json.loads(${JSON.stringify(JSON.stringify(cases))})
N = {10: 'Acropora', 5: 'Acroporidae', 2: 'Scleractinia'}
print(json.dumps({**{k: fl.ct_of(o, n, N) for k, (o, n, _) in C.items()}, 'unnamed': fl.ct_of(C['twoGenus'][0], 'Acropora florida')}))`);
  Object.entries(cases).forEach(([k, [, , want]]) => assert.strictEqual(got[k], want, k));
  assert.strictEqual(got.unnamed, '', 'an ancestor whose name is not known: nothing (confirm asks for it)');
});

test('the coral acceptance reads the same rule: the genus confirmed on the observation’s line (ph_ok, confirmed_in)', () => {
  const cases = [
    [ob('research', 'flo', []), true],
    [ob('needs_id', 'flo', [id('a', 'flo'), id('b', 'oth')]), true], // two people agree at the genus
    [ob('needs_id', 'flo', [id('thamnasteroid', 'flo')]), true], // the expert alone
    [ob('needs_id', 'flo', [id('thamnasteroid', 'flo'), id('b', 'por')]), false], // confirmed only at the order
    [ob('needs_id', 'flo', [id('someone', 'flo')]), false], // one person
    [ob('needs_id', 'gen', [id('a', 'gen'), id('b', 'gen')]), true], // at the genus itself
    // the expert against two people who chose another genus from the vision suggestion: his identification wins
    // (Pierre, 2026-12-09 13:18), whatever their number (Codex review of #1850)
    [ob('needs_id', 'flo', [id('thamnasteroid', 'flo'), vid('b', 'por'), vid('c', 'por')]), true],
    // ... against two people who chose it themselves: blocked
    [ob('needs_id', 'flo', [id('thamnasteroid', 'flo'), id('b', 'por'), id('c', 'por')]), false],
    // ... against one of each: a person disagrees, blocked
    [ob('needs_id', 'flo', [id('thamnasteroid', 'flo'), id('b', 'por'), vid('c', 'por')]), false]
  ];
  const got = py(`import fetch_local as fl
print(json.dumps([fl.ph_ok(o, 10) for o, _ in json.loads(${JSON.stringify(JSON.stringify(cases))})]))`);
  assert.deepStrictEqual(
    got,
    cases.map(c => c[1])
  );
  const ct = py(`import fetch_local as fl
print(json.dumps([fl.ct_of(o, 'Acropora florida', {2: 'Scleractinia'}) for o, _ in json.loads(${JSON.stringify(JSON.stringify(cases.slice(-3)))})]))`);
  assert.deepStrictEqual(ct, ['Acropora florida', 'Scleractinia', 'Scleractinia'], 'the photo read down to the same taxon');
});

test('confirm: ct set from the observation asked by id, right after t, the former cs dropped; an ancestor named by /v2/taxa', () => {
  const R = py(`import fetch_local as fl
urls = []
def get(u):
    urls.append(u)
    if '/taxa/' in u:
        return {'results': [{'id': 10, 'name': 'Acropora'}]}
    G = {'id': 10, 'ancestor_ids': [1, 10]}
    F = {'id': 11, 'name': 'Acropora florida', 'ancestor_ids': [1, 10, 11]}
    O = {'id': 12, 'name': 'Acropora tenuis', 'ancestor_ids': [1, 10, 12]}
    who = lambda w, t: {'current': True, 'user': {'login': w}, 'taxon': t}
    return {'results': [
        {'id': 1, 'quality_grade': 'research', 'taxon': F},
        {'id': 2, 'quality_grade': 'needs_id', 'taxon': F, 'identifications': [who('ppericard', {**G, 'name': 'Acropora'}), who('thamnasteroid', F)]},
        {'id': 3, 'quality_grade': 'needs_id', 'taxon': F, 'identifications': [who('a', F), who('b', O)]},
        {'id': 5, 'quality_grade': 'needs_id', 'taxon': F, 'identifications': [who('a', F)]}]}
R = [{'f': 'a', 'o': 'https://www.inaturalist.org/observations/1', 't': 'Acropora florida', 'own': False},
     {'f': 'b', 'o': 'https://www.inaturalist.org/observations/2', 't': 'Acropora florida', 'own': True, 'gid': 1},
     {'f': 'c', 'o': '3', 't': 'Acropora florida', 'cs': 1, 'own': False},
     {'f': 'd', 'o': 'https://www.inaturalist.org/observations/4', 't': 'Acropora florida', 'ct': 'Acropora florida'},
     {'f': 'e', 'o': 'https://www.inaturalist.org/observations/5', 't': 'Acropora florida', 'ct': 'Acropora'},
     {'f': 'g', 'o': 'https://www.fishbase.se/x', 't': 'Acropora florida', 'ct': 'Acropora florida'}]
n = fl.confirm(get, R, every=True)
print(json.dumps({'n': n, 'keys': [list(p) for p in R], 'ct': [p.get('ct') for p in R], 'urls': urls}))`);
  assert.deepStrictEqual(R.ct, ['Acropora florida', 'Acropora florida', 'Acropora', null, null, 'Acropora florida']);
  assert.deepStrictEqual(R.n, {asked: 5, whole: 2, part: 1, none: 2, gone: 1});
  assert.deepStrictEqual(R.keys[1], ['f', 'o', 't', 'ct', 'own', 'gid'], 'ct right after t');
  assert.deepStrictEqual(R.keys[2], ['f', 'o', 't', 'ct', 'own'], 'the former cs dropped');
  assert.strictEqual(R.urls.length, 2);
  assert.match(R.urls[0], /observations\?id=1,2,3,4,5&per_page=200&fields=id,quality_grade,taxon\.id,taxon\.name,taxon\.ancestor_ids,/);
  assert.match(R.urls[1], /\/v2\/taxa\/10\?per_page=30&fields=id,name$/);
});

test('the fetch tools record ct: corals from the search, fish and sea slugs Research Grade, FishBase by its route', () => {
  const R = py(`import fetch_local as fl, fetch_fish as ff, fetch_seaslugs as fs, fetch_fishbase as fb, fish_game as fg
fl.inat_taxon = lambda g, s='coral': {'Acropora': 10}.get(g)
fl.get = lambda u: (_ for _ in ()).throw(AssertionError(u))
ph = {'id': 9, 'attribution': '(c) x', 'license_code': 'cc-by', 'url': 'https://h/photos/9/square.jpg'}
F = {'id': 11, 'name': 'Acropora florida', 'ancestor_ids': [1, 10]}
own = {'id': 419197388, 'quality_grade': 'needs_id', 'taxon': F, 'user': {'login': 'ppericard'},
       'identifications': [{'current': True, 'user': {'login': 'ppericard'}, 'taxon': {'id': 10, 'name': 'Acropora', 'ancestor_ids': [1]}},
                           {'current': True, 'user': {'login': 'thamnasteroid'}, 'taxon': F}]}
alone = {**own, 'identifications': own['identifications'][:1]}
two = {**own, 'identifications': [own['identifications'][1], {'current': True, 'user': {'login': 'b'}, 'taxon': {'id': 12, 'name': 'Acropora tenuis', 'ancestor_ids': [1, 10]}}]}
coral = [fl.cand_record('Acropora', o, ph, 'dauin') for o in (own, alone, two)]
it = lambda g, t: {'id': 5, 'g': g, 't': t, 'u': 'ppericard', 'own': g != 'research', 'st': '', 'tier': 'dauin'}
p = [9, 'https://h/photos/9/square.jpg', 'cc-by', '(c) x']
fish = [ff.record({'id': 's1'}, it(g, 'Aaa bbb'), p) for g in ('research', 'needs_id')]
slug = [fs.record('7', it(g, t), p) for g, t in (('research', 'Sss ttt'), ('needs_id', 'Sss ttt'), ('research', 'Sss'))]
fbr = fb.record({'id': 's1', 'name': 'Aaa bbb'}, 'C1', {'n': 'Aabbb_u0.jpg', 'a': 'Y', 'loc': 'ph'})
game = fg.record('s1', {**fish[0], 'f': 'fish-s1-cand-9'}, {}, {})
moved = fg.record('s2', {**fish[0], 'f': 'fish-s1-cand-9'}, {}, {}, 's1', {'s2': {'name': 'Ccc ddd'}})
movedIn = fg.record('s2', {**fish[0], 'f': 'fish-s1-cand-9', 'ct': 'Aaa'}, {}, {}, 's1', {'s2': {'name': 'Aaa ccc'}})
print(json.dumps({'coral': [r.get('ct') for r in coral], 'ckeys': list(coral[0])[:6], 'fish': [r.get('ct') for r in fish],
                  'slug': [r.get('ct') for r in slug], 'fb': fbr.get('ct'), 'game': [game.get('ct'), game['t']],
                  'moved': [moved.get('ct'), moved['t']], 'movedIn': [movedIn.get('ct'), movedIn['t']]}))`);
  assert.deepStrictEqual(
    R.coral,
    ['Acropora florida', null, 'Acropora'],
    "the expert's species on Pierre's Needs ID observation; his alone, nothing; two species, the genus (its name from taxonomy.json)"
  );
  assert.deepStrictEqual(R.ckeys, ['f', 'a', 'lic', 'o', 't', 'ct']);
  assert.deepStrictEqual(R.fish, ['Aaa bbb', null], "Pierre's own Needs ID: asked apart (confirm_new), nothing from the search");
  assert.deepStrictEqual(R.slug, ['Sss ttt', null, 'Sss'], 'a Research Grade genus-level photo: its genus');
  assert.strictEqual(R.fb, 'Aaa bbb', 'FishBase keeps its own taxon');
  assert.deepStrictEqual(R.game, ['Aaa bbb', 'Aaa bbb'], 'fish_game copies ct with t');
  assert.deepStrictEqual(R.moved, [null, 'Ccc ddd'], 'a photo Pierre moved off its confirmed line: his name alone, nothing');
  assert.deepStrictEqual(R.movedIn, ['Aaa', 'Aaa ccc'], 'moved within its confirmed genus: the genus stays');
});

test('the core reads a photo down to its ct, in the question and in every replay alike', () => {
  const ph = [
    {f: 'p1', o: 'https://www.inaturalist.org/observations/1', t: 'Acropora florida'},
    {f: 'p2', o: 'https://www.inaturalist.org/observations/2', t: 'Acropora tenuis', ct: 'Acropora tenuis'},
    {f: 'p3', o: 'https://www.inaturalist.org/observations/3', t: 'Acropora millepora', ct: 'Acropora'},
    {f: 'p4', t: 'Acropora valida', ct: 'Porites'},
    {f: 'p5', t: 'Acropora valida', ct: 1}
  ];
  assert.deepStrictEqual(
    ph.map(C.stateTaxon),
    ['', 'Acropora tenuis', 'Acropora', '', ''],
    'ct on the line of t only; none, another line or an odd value: the unit alone'
  );
  const q = s => C.stateQuestion({}, 'coral:genus:Acropora', 'k4', s, '').keys;
  assert.deepStrictEqual(q([ph[0]]), {fmt: 'k4', unit: 'coral:genus:Acropora', photo: 'p1'}, 'no ct: the unit alone');
  assert.deepStrictEqual(q([ph[2]]), {fmt: 'k4', unit: 'coral:genus:Acropora', photo: 'p3'}, 'confirmed at the genus: no species');
  assert.strictEqual(q([ph[2], ph[1]]).species, 'Acropora tenuis', 'the first photo confirmed down to a species');
  const pm = C.statePhotoMap([{gen: {Acropora: {views: {wide: ph}}}}]);
  assert.deepStrictEqual(pm, {p1: ['', 'i1'], p2: ['Acropora tenuis', 'i2'], p3: ['Acropora', 'i3'], p4: ['', ''], p5: ['', '']});
  // a replay's row (core.js stateOpt keys) reads what the game's question reads
  const row = [];
  row[2] = 'coral:genus:Acropora';
  row[5] = 'quiz';
  row[10] = 'Acropora Porites Favites Pavona';
  [['p1'], ['p3', 'p2'], ['p3'], ['p4']].forEach(fs => {
    row[6] = fs.join(' ');
    assert.deepStrictEqual(C.stateOpt({}, pm).keys(row), q(fs.map(f => ph.find(p => p.f === f))), fs.join(' '));
  });
});

// REE-511: a coral photo's ct is a taxon name, never a unit, so the app's reading of data.json (app.js rawIn, core.js
// idsFlat, which spells each genus name as its unit id) leaves it as it is; a ct spelt coral:genus:Isopora never equals t.
test('the app reads a coral photo down to its ct: a ct that names its genus stays a name in data.json as the app reads it', () => {
  const {app} = load(['app.js', 'model.js']);
  const ph = [
    {f: 'g1', o: 'https://www.inaturalist.org/observations/1', t: 'Isopora', ct: 'Isopora'},
    {f: 'g2', o: 'https://www.inaturalist.org/observations/2', t: 'Isopora palifera', ct: 'Isopora'},
    {f: 'g3', o: 'https://www.inaturalist.org/observations/3', t: 'Isopora palifera', ct: 'Isopora palifera'}
  ];
  app.DATA = app.rawIn({gen: {Isopora: {views: {wide: ph}}, Acropora: {look: ['Isopora']}}, x: {gen: {}}});
  assert.strictEqual(app.DATA.gen['coral:genus:Acropora'].look[0], 'coral:genus:Isopora', 'a unit still moves');
  const read = app.DATA.gen['coral:genus:Isopora'].views.wide;
  assert.deepStrictEqual(
    read.map(p => [p.t, p.ct]),
    ph.map(p => [p.t, p.ct]),
    't and ct stay names'
  );
  assert.deepStrictEqual(read.map(C.stateTaxon), ['Isopora', 'Isopora', 'Isopora palifera'], 'each confirmed down to its ct');
  assert.deepStrictEqual(app.statePm(), {g1: ['Isopora', 'i1'], g2: ['Isopora', 'i2'], g3: ['Isopora palifera', 'i3']}, 'the replay map');
  // the real data.json: every photo record reads the same confirmed taxon through the app's reading as in the file
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8')),
    recs = x => {
      const out = [];
      const walk = y => {
        if (Array.isArray(y)) return y.forEach(walk);
        if (!y || typeof y !== 'object') return;
        if (typeof y.f === 'string' && typeof y.ct === 'string') out.push(y);
        Object.values(y).forEach(walk);
      };
      walk(x);
      return out;
    };
  const before = recs(raw),
    after = recs(app.rawIn(raw));
  assert.strictEqual(after.length, before.length);
  assert.ok(
    before.some(p => p.ct === p.t && raw.gen[p.ct]),
    'the file holds photos confirmed at their genus'
  );
  const off = after.filter((p, i) => C.stateTaxon(p) !== C.stateTaxon(before[i])).map(p => p.f);
  assert.deepStrictEqual(off, [], 'no photo loses its confirmed taxon in the app');
});

test('the content files: no record keeps cs; a record’s ct is its t or a taxon on its line', () => {
  const files = ['data.json', 'data/cand.json', 'fish-game.json', 'seaslug-game.json', 'data/fish-cand.json', 'data/seaslug-cand.json'];
  files.forEach(f => {
    const bad = [];
    const walk = x => {
      if (Array.isArray(x)) return x.forEach(walk);
      if (!x || typeof x !== 'object') return;
      if (typeof x.f === 'string' && 'cs' in x) bad.push(x.f + ' cs');
      if (typeof x.f === 'string' && 'ct' in x && (typeof x.ct !== 'string' || !x.ct || typeof x.t !== 'string')) bad.push(x.f + ' ct');
      Object.values(x).forEach(y => typeof y === 'object' && walk(y));
    };
    walk(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')));
    assert.deepStrictEqual(bad, [], f);
  });
});
