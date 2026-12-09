require('./slot.js').testGuard();
// A photo's species counts only when confirmed (REE-395; Pierre, 2026-12-09 08:27 Manila: «La règle devrait être la
// même. Soit c'est validé par au moins 2 personnes, soit si c'est l'expert alors on lui fait confiance», and «oui» to
// reading only the genus otherwise). The fetch tools set cs: 1 on a photo record whose species is confirmed
// (tools/fetch_local.py species_ok); the player state's species level reads a photo's species only then (core.js
// stateTaxon), in the game's question, every replay's photo map and the fit's prep alike (rule S1). Offline:
// iNaturalist is stubbed. Needs python3.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  {execFileSync} = require('child_process');
const ROOT = path.join(__dirname, '..');
const C = require('../core.js');
const py = code =>
  JSON.parse(execFileSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools')\n${code}`], {cwd: ROOT, encoding: 'utf8'}));

// Made-up identifications: genus 10, its species 11 and 12, a subspecies 13 of 11.
const T = {
  gen: {id: 10, name: 'Acropora', ancestor_ids: [1, 10]},
  flo: {id: 11, name: 'Acropora florida', ancestor_ids: [1, 10, 11]},
  oth: {id: 12, name: 'Acropora tenuis', ancestor_ids: [1, 10, 12]},
  sub: {id: 13, name: 'Acropora florida x', ancestor_ids: [1, 10, 11, 13]}
};
const id = (login, t, current = true) => ({current, user: {login}, taxon: T[t]});

test('species_ok: Research Grade, two people, or the trusted expert with no disagreement; Pierre alone is one person', () => {
  const cases = {
    // Research Grade at that species (or below)
    rg: [{quality_grade: 'research', taxon: T.flo}, 'Acropora florida', true],
    rgSub: [{quality_grade: 'research', taxon: T.sub}, 'Acropora florida', true],
    // Research Grade at another species than the photo's name: not this one
    rgOther: [{quality_grade: 'research', taxon: T.oth}, 'Acropora florida', false],
    // two people at that species (Pierre one of them), Needs ID (a disagreement or a "can be improved" vote)
    two: [
      {quality_grade: 'needs_id', taxon: T.gen, identifications: [id('ppericard', 'flo'), id('someone', 'sub'), id('x', 'oth')]},
      'Acropora florida',
      true
    ],
    // the same person twice is one person; a withdrawn identification does not count
    oneTwice: [{quality_grade: 'needs_id', identifications: [id('a', 'flo'), id('A', 'flo')]}, 'Acropora florida', false],
    withdrawn: [{quality_grade: 'needs_id', identifications: [id('a', 'flo'), id('b', 'flo', false)]}, 'Acropora florida', false],
    // observation 419197388's shape: Pierre's Acropora, the expert's A. florida, Needs ID
    expert: [
      {quality_grade: 'needs_id', taxon: T.flo, identifications: [id('ppericard', 'gen'), id('thamnasteroid', 'flo')]},
      'Acropora florida',
      true
    ],
    // the expert, with a current identification off its line: not confirmed
    expertOff: [{quality_grade: 'needs_id', identifications: [id('thamnasteroid', 'flo'), id('b', 'oth')]}, 'Acropora florida', false],
    // ... unless that identification is withdrawn
    expertOffGone: [
      {quality_grade: 'needs_id', identifications: [id('thamnasteroid', 'flo'), id('b', 'oth', false)]},
      'Acropora florida',
      true
    ],
    // the expert at the genus only: no species to trust
    expertGenus: [{quality_grade: 'needs_id', identifications: [id('thamnasteroid', 'gen')]}, 'Acropora florida', false],
    // Pierre's own species identification alone: one person
    pierre: [{quality_grade: 'needs_id', taxon: T.flo, identifications: [id('ppericard', 'flo')]}, 'Acropora florida', false],
    // missing data confirms nothing: no identifications, an identification without its currency, an other one without its taxon
    none: [{quality_grade: 'needs_id', taxon: T.flo}, 'Acropora florida', false],
    noCurrent: [
      {
        quality_grade: 'needs_id',
        identifications: [
          {user: {login: 'a'}, taxon: T.flo},
          {user: {login: 'b'}, taxon: T.flo}
        ]
      },
      'Acropora florida',
      false
    ],
    noTaxon: [
      {quality_grade: 'needs_id', identifications: [id('thamnasteroid', 'flo'), {current: true, user: {login: 'b'}}]},
      'Acropora florida',
      false
    ],
    nothing: [null, 'Acropora florida', false],
    // a genus names no species
    genusName: [{quality_grade: 'research', taxon: T.gen}, 'Acropora', false]
  };
  const got = py(`import fetch_local as fl
C = json.loads(${JSON.stringify(JSON.stringify(cases))})
print(json.dumps({k: fl.species_ok(o, n) for k, (o, n, _) in C.items()}))`);
  Object.entries(cases).forEach(([k, [, , want]]) => assert.strictEqual(got[k], want, k));
});

test('confirm: cs set or taken off from the observation asked by id, right after t; a gone observation confirms nothing', () => {
  const R = py(`import fetch_local as fl
urls = []
def get(u):
    urls.append(u)
    return {'results': [
        {'id': 1, 'quality_grade': 'research', 'taxon': {'id': 11, 'name': 'Acropora florida'}},
        {'id': 2, 'quality_grade': 'needs_id', 'taxon': {'id': 11, 'name': 'Acropora florida'},
         'identifications': [{'current': True, 'user': {'login': 'ppericard'}, 'taxon': {'id': 10, 'name': 'Acropora', 'ancestor_ids': [10]}},
                             {'current': True, 'user': {'login': 'thamnasteroid'}, 'taxon': {'id': 11, 'name': 'Acropora florida', 'ancestor_ids': [10, 11]}}]},
        {'id': 3, 'quality_grade': 'needs_id', 'taxon': {'id': 11, 'name': 'Acropora florida'}, 'identifications': []}]}
R = [{'f': 'a', 'o': 'https://www.inaturalist.org/observations/1', 't': 'Acropora florida', 'own': False},
     {'f': 'b', 'o': 'https://www.inaturalist.org/observations/2', 't': 'Acropora florida', 'own': True, 'gid': 1},
     {'f': 'c', 'o': '3', 't': 'Acropora florida', 'cs': 1, 'own': False},
     {'f': 'd', 'o': 'https://www.inaturalist.org/observations/4', 't': 'Acropora florida', 'cs': 1},
     {'f': 'e', 'o': 'https://www.inaturalist.org/observations/5', 't': 'Acropora'},
     {'f': 'g', 'o': 'https://www.fishbase.se/x', 't': 'Acropora florida', 'cs': 1}]
n = fl.confirm(get, R, every=True)
print(json.dumps({'n': n, 'keys': [list(p) for p in R], 'cs': [p.get('cs') for p in R], 'urls': urls}))`);
  assert.deepStrictEqual(R.cs, [1, 1, null, null, null, 1]);
  assert.deepStrictEqual(R.n, {asked: 4, on: 2, off: 2, gone: 1});
  assert.deepStrictEqual(R.keys[1], ['f', 'o', 't', 'cs', 'own', 'gid'], 'cs right after t');
  assert.strictEqual(R.urls.length, 1);
  assert.match(R.urls[0], /observations\?id=1,2,3,4&per_page=200&fields=id,quality_grade,taxon\.name,identifications\./);
});

test('the fetch tools record cs: corals from the search, fish and sea slugs Research Grade, FishBase by its route', () => {
  const R = py(`import fetch_local as fl, fetch_fish as ff, fetch_seaslugs as fs, fetch_fishbase as fb, fish_game as fg
ph = {'id': 9, 'attribution': '(c) x', 'license_code': 'cc-by', 'url': 'https://h/photos/9/square.jpg'}
own = {'id': 419197388, 'quality_grade': 'needs_id', 'taxon': {'id': 11, 'name': 'Acropora florida'}, 'user': {'login': 'ppericard'},
       'identifications': [{'current': True, 'user': {'login': 'ppericard'}, 'taxon': {'id': 10, 'name': 'Acropora', 'ancestor_ids': [10]}},
                           {'current': True, 'user': {'login': 'thamnasteroid'}, 'taxon': {'id': 11, 'name': 'Acropora florida', 'ancestor_ids': [10, 11]}}]}
alone = {**own, 'identifications': own['identifications'][:1]}
coral = [fl.cand_record('Acropora', o, ph, 'dauin') for o in (own, alone)]
it = lambda g, t: {'id': 5, 'g': g, 't': t, 'u': 'ppericard', 'own': g != 'research', 'st': '', 'tier': 'dauin'}
p = [9, 'https://h/photos/9/square.jpg', 'cc-by', '(c) x']
fish = [ff.record({'id': 's1'}, it(g, 'Aaa bbb'), p) for g in ('research', 'needs_id')]
slug = [fs.record('7', it(g, t), p) for g, t in (('research', 'Sss ttt'), ('needs_id', 'Sss ttt'), ('research', 'Sss'))]
fbr = fb.record({'id': 's1', 'name': 'Aaa bbb'}, 'C1', {'n': 'Aabbb_u0.jpg', 'a': 'Y', 'loc': 'ph'})
game = fg.record('s1', {**fish[0], 'f': 'fish-s1-cand-9'}, {}, {})
moved = fg.record('s2', {**fish[0], 'f': 'fish-s1-cand-9'}, {}, {}, 's1', {'s2': {'name': 'Aaa ccc'}})
print(json.dumps({'coral': [r.get('cs') for r in coral], 'ckeys': list(coral[0])[:6], 'fish': [r.get('cs') for r in fish],
                  'slug': [r.get('cs') for r in slug], 'fb': fbr.get('cs'), 'game': [game.get('cs'), game['t']],
                  'moved': [moved.get('cs'), moved['t']]}))`);
  assert.deepStrictEqual(R.coral, [1, null], "the expert's species on Pierre's Needs ID observation; his alone, none");
  assert.deepStrictEqual(R.ckeys, ['f', 'a', 'lic', 'o', 't', 'cs']);
  assert.deepStrictEqual(R.fish, [1, null], "Pierre's own Needs ID: asked apart (confirm_new), none from the search");
  assert.deepStrictEqual(R.slug, [1, null, null], 'a genus-level photo names no species');
  assert.strictEqual(R.fb, 1, 'FishBase keeps its species');
  assert.deepStrictEqual(R.game, [1, 'Aaa bbb'], 'fish_game copies cs with t');
  assert.deepStrictEqual(R.moved, [null, 'Aaa ccc'], 'a photo Pierre moved: its new name is his alone, not confirmed');
});

test('the core reads a photo’s species only with cs: 1, in the question and in every replay alike', () => {
  const ph = [
    {f: 'p1', o: 'https://www.inaturalist.org/observations/1', t: 'Acropora florida'},
    {f: 'p2', o: 'https://www.inaturalist.org/observations/2', t: 'Acropora tenuis', cs: 1},
    {f: 'p3', t: 'Acropora millepora', cs: true}
  ];
  assert.deepStrictEqual(ph.map(C.stateTaxon), ['', 'Acropora tenuis', ''], 'cs 1 only: a missing or odd value is not confirmed');
  const q = s => C.stateQuestion({}, 'coral:genus:Acropora', 'k4', s, '').keys;
  assert.deepStrictEqual(q([ph[0]]), {fmt: 'k4', unit: 'coral:genus:Acropora'}, 'not confirmed: the unit alone');
  assert.strictEqual(q([ph[0], ph[1]]).species, 'Acropora tenuis', 'the first confirmed photo');
  const pm = C.statePhotoMap([{gen: {Acropora: {views: {wide: ph}}}}]);
  assert.deepStrictEqual(pm, {p1: ['', 'i1'], p2: ['Acropora tenuis', 'i2'], p3: ['', '']});
  // a replay's row (core.js stateOpt keys) reads what the game's question reads
  const row = [];
  row[2] = 'coral:genus:Acropora';
  row[5] = 'quiz';
  row[10] = 'Acropora Porites Favites Pavona';
  [['p1'], ['p1', 'p2'], ['p3']].forEach(fs => {
    row[6] = fs.join(' ');
    assert.deepStrictEqual(C.stateOpt({}, pm).keys(row), q(fs.map(f => ph.find(p => p.f === f))), fs.join(' '));
  });
});

test('the content files: a photo record’s cs is 1 or absent, never another value', () => {
  const files = ['data.json', 'data/cand.json', 'fish-game.json', 'seaslug-game.json', 'data/fish-cand.json', 'data/seaslug-cand.json'];
  files.forEach(f => {
    const bad = [];
    const walk = x => {
      if (Array.isArray(x)) return x.forEach(walk);
      if (!x || typeof x !== 'object') return;
      if (typeof x.f === 'string' && 'cs' in x && x.cs !== 1) bad.push(x.f);
      Object.values(x).forEach(y => typeof y === 'object' && walk(y));
    };
    walk(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')));
    assert.deepStrictEqual(bad, [], f);
  });
});
