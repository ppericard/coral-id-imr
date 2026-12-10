require('./slot.js').testGuard();
// Fish candidate photos (tools/fetch_fish.py, data/fish-cand.json, tools/judging_fish.py, autosort.js treeSure): sources
// nearest first and abroad only when the Philippines are exhausted, free licences first, Pierre's own species-level
// observations confirmed (rule S2), the pre-sort's sure decisions, the stricter "confirmed near Dauin" rule
// (tools/build_fish.py near_dauin). Offline fixtures only: nothing here asks iNaturalist (the whole script runs on a
// fixture cache with --offline and --plan). Needs python3.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {execFileSync} = require('child_process');
const {treeSure, autoCheck, AUTO} = require('../autosort.js');
const ROOT = path.join(__dirname, '..');
const py = (code, ...args) =>
  execFileSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools')\nfrom fetch_fish import *\n${code}`, ...args], {
    cwd: ROOT,
    encoding: 'utf8'
  });
const J = (code, ...a) => JSON.parse(py(code, ...a));

// An observation as the cache keeps it (fetch_fish.trim): ll = [lat, lng], inph = in the Philippines.
const OBS = `
def ob(i, lic='cc-by', u=None, g='research', ll=(9.2, 123.3), inph=True, an=(), rk='species', n=1):
    return {'id': i, 'g': g, 'll': list(ll) if ll else None, 'inph': inph, 't': 'Fishus fishii', 'rk': rk, 'u': u or f'user{i}', 'an': [list(a) for a in an],
            'ph': [[i * 10 + k, f'https://inaturalist-open-data.s3.amazonaws.com/photos/{i * 10 + k}/square.jpg', lic, f'(c) u{i}'] for k in range(n)]}
`;

test('licences: Pierre own first whatever its licence, then CC0 / CC BY, then NC; never share-alike or ND', () => {
  const out = J(
    `print(json.dumps([[lic_class('cc0', False), lic_class('cc-by', False), lic_class('cc-by-nc', True), lic_class(None, True), lic_class('cc-by', True), lic_class('cc-by-nc', False)], [lic_ok(x, False) for x in ('cc0', 'cc-by', 'cc-by-nc', 'cc-by-sa', 'cc-by-nc-sa', 'cc-by-nd', 'cc-by-nc-nd', None)], [lic_ok(None, True), lic_ok('cc-by-sa', True)]]))`
  );
  assert.deepStrictEqual(out, [
    [1, 1, 0, 0, 0, 2],
    [true, true, true, false, false, false, false, false],
    [true, false]
  ]);
});

test('tiers: within 40 km of Dauin, within 250 km in the Philippines, the rest of the country, abroad', () => {
  const out = J(
    `print(json.dumps([tier_of({'ll': [9.25, 123.3], 'inph': True}), tier_of({'ll': [10.3, 123.9], 'inph': True}), tier_of({'ll': [14.6, 121.0], 'inph': True}), tier_of({'ll': [-8.5, 115.2], 'inph': False}), tier_of({'ll': None, 'inph': True})]))`
  );
  assert.deepStrictEqual(out, ['dauin', 'region', 'ph', 'world', 'ph']);
});

test('abroad = the Indo-West Pacific only (Pierre: regional colour forms): Red Sea, Hawaii, Maldives, Fiji dropped, Pierre own too', () => {
  const out = J(`${OBS}
pts = {'Red Sea': (27.9, 34.3), 'Hawaii': (20.8, -156.3), 'Maldives': (4.2, 73.5), 'Fiji': (-17.7, 178.1), 'Bali': (-8.5, 115.2),
       'Okinawa': (26.3, 127.8), 'Great Barrier Reef': (-16.9, 145.8), 'Raja Ampat': (-0.5, 130.5), 'Andaman Sea': (7.9, 98.3)}
u = lambda ll, **k: bool(usable_obs(ob(1, ll=ll, inph=False, **k), set(), set()))
print(json.dumps([{k: u(v) for k, v in pts.items()}, u(pts['Red Sea'], u='ppericard'), u(pts['Bali'], u='ppericard'), u(None),
                  'swlat=-30&swlng=90&nelat=30&nelng=170' in queries(1)['world'], 'swlat' in queries(1)['ph']]))`);
  assert.deepStrictEqual(out, [
    {
      'Red Sea': false,
      Hawaii: false,
      Maldives: false,
      Fiji: false,
      Bali: true,
      Okinawa: true,
      'Great Barrier Reef': true,
      'Raja Ampat': true,
      'Andaman Sea': true
    },
    false, // Pierre's own in the Red Sea: dropped too
    true,
    false, // abroad without coordinates: not known to be in the region
    true, // the search abroad asks for the box
    false // the Philippine ones do not need it
  ]);
});

test('usable observations: Research Grade, or Pierre own even Needs ID; no dead fish, no ND, no unlicensed photo of others', () => {
  const out = J(`${OBS}
u = lambda o, used=set(), ex=set(): (lambda x: x and [x['cls'], x['tier'], x['own'], len(x['P']), x['st']])(usable_obs(o, used, ex))
print(json.dumps([
  u(ob(1)),
  u(ob(2, g='needs_id')),                        # someone else's Needs ID: not confirmed
  u(ob(3, u='ppericard', g='needs_id', lic='cc-by-nc')),  # Pierre's species-level Needs ID: confirmed (rule S2)
  u(ob(4, u='ppericard', lic=None)),             # his own photo without licence: his
  u(ob(5, lic=None)),                            # another observer's photo without licence: never
  u(ob(6, lic='cc-by-nd')),                      # no derivatives: never
  u(ob(7, an=[(17, 19)])),                       # annotated Dead (fish market): never
  u(ob(8, an=[(1, 8), (9, 11)])),                # life stage and sex kept as a hint
  u(ob(9, n=7)),                                 # every photo of an observation (Pierre, 2026-11-08; 4 at most before)
  u(ob(10, n=2), used={'100'}),                  # a photo already a candidate
  u(ob(11, n=1), ex={'110'}),                    # an excluded photo
  u(ob(12, rk='genus')),
  u(ob(13, lic='cc-by-nc-nd')),                  # NC and no derivatives: never (8 such photos came in once)
  u(ob(14, lic='cc-by-sa')),                     # share-alike: never (Pierre: it would block a commercial reuse)
  u(ob(15, lic='cc-by-nc-sa')),
]))`);
  assert.deepStrictEqual(out, [
    [1, 'dauin', false, 1, ''],
    null,
    [0, 'dauin', true, 1, ''],
    [0, 'dauin', true, 1, ''],
    null,
    null,
    null,
    [1, 'dauin', false, 1, 'juvenile/male'],
    [1, 'dauin', false, 7, ''],
    [1, 'dauin', false, 1, ''],
    null,
    null,
    null,
    null,
    null
  ]);
});

test('select, a species not confirmed near Dauin: Pierre own first, then the Philippines nearest first, the licence only breaking ties, abroad last', () => {
  const out = J(`${OBS}
it = lambda *a, **k: usable_obs(ob(*a, **k), set(), set())
pools = {'dauin': [it(1, 'cc-by-nc'), it(2, 'cc-by'), it(3, 'cc-by-nc', u='ppericard')], 'region': [it(4, 'cc0', ll=(10.3, 123.9))], 'ph': [it(5, 'cc-by', ll=(14.6, 121.0)), it(6, 'cc-by-nc', ll=(14.6, 121.0))],
         'world': [it(8, 'cc-by-nc', u='ppericard', ll=(-8.5, 115.2), inph=False)]}
W = lambda: [{**it(7, 'cc0', ll=(-8.5, 115.2), inph=False), 'tier': 'world'}]
print(json.dumps([[o['id'] for o in select(pools, r, {}, None, W)] for r in (0, 1, 3, 5, 6)]))`);
  // The licence is the last key (variety before licences): distance first, so the NC photo
  // of Dauin comes before the CC0 one of the region; within a tier, an open photo before an NC one of equal variety.
  assert.deepStrictEqual(out, [
    [3, 8], // Pierre's own first, whatever its licence, and whatever the room: his abroad one too (docs/decisions/2026-11-24-own-observations-everywhere.md)
    [3, 8, 2], // his take none of the room (a bonus outside every cap, REE-412): the room goes to the others
    [3, 8, 2, 1, 4], // then Dauin (CC BY before CC BY-NC: a tie), the region
    [3, 8, 2, 1, 4, 5, 6], // then the rest of the Philippines, CC BY before CC BY-NC
    [3, 8, 2, 1, 4, 5, 6, 7] // the Philippines exhausted: abroad
  ]);
});

test('select, a species confirmed near Dauin: Pierre own first, then from anywhere, not by distance, the licence breaking ties', () => {
  const out = J(`${OBS}
it = lambda *a, **k: usable_obs(ob(*a, **k), set(), set())
pools = {'dauin': [it(1, 'cc-by-nc'), it(3, 'cc-by-nc', u='ppericard')], 'ph': [it(5, 'cc-by-nc', ll=(14.6, 121.0))]}
W = lambda: [{**it(7, 'cc0', ll=(-8.5, 115.2), inph=False), 'tier': 'world'}]
print(json.dumps([[o['id'] for o in select(pools, r, {'ph': True}, None, W, anywhere=True)] for r in (1, 3)]))`);
  // Equal variety: the CC0 photo from abroad comes before the NC ones from Dauin (a tie), even while the Philippines have more.
  assert.deepStrictEqual(out[0], [3, 7]);
  assert.deepStrictEqual(out[1].slice(0, 2), [3, 7]);
  assert.deepStrictEqual(out[1].slice(2).sort(), [1, 5]);
});

test('select: abroad never while a Philippine search has more than it read, and never fetched when not needed', () => {
  const out = J(`${OBS}
it = lambda *a, **k: usable_obs(ob(*a, **k), set(), set())
asked = []
def W():
    asked.append(1)
    return [{**it(7, ll=(-8.5, 115.2), inph=False), 'tier': 'world'}]
pools = {'dauin': [it(1)]}
a = [o['id'] for o in select(pools, 5, {'ph': True}, None, W)]
b = [o['id'] for o in select(pools, 1, {}, None, W)]
n1 = len(asked)
c = [o['id'] for o in select(pools, 5, {}, None, W)]
print(json.dumps([a, b, n1, c, len(asked)]))`);
  assert.deepStrictEqual(out, [[1], [1], 0, [1, 7], 1]);
});

test('select: variety, the least represented observer and life stage first', () => {
  const out = J(`${OBS}
it = lambda *a, **k: usable_obs(ob(*a, **k), set(), set())
pools = {'dauin': [it(1, u='a'), it(2, u='a'), it(3, u='a', an=[(1, 8)]), it(4, u='b'), it(5, u='c')]}
a = sorted(o['u'] for o in select(pools, 3, {}))
pools = {'dauin': [it(1, u='a'), it(2, u='b'), it(3, u='c', an=[(1, 8)])]}
from collections import Counter
n = Counter({('s', ''): 5})
print(json.dumps([a, [o['id'] for o in select(pools, 1, {}, n)]]))`);
  assert.deepStrictEqual(out[0], ['a', 'b', 'c']);
  assert.deepStrictEqual(out[1], [3]); // the juvenile, when adults are already plenty
});

test('select: the licence never costs variety (Pierre, 2026-11-08, Q284): a new observer or life stage before an open licence', () => {
  const out = J(`${OBS}
from collections import Counter
it = lambda *a, **k: usable_obs(ob(*a, **k), set(), set())
pools = lambda: {'dauin': [it(1, 'cc-by', u='a'), it(2, 'cc-by-nc', u='b')]}
seen_a = lambda: Counter({('u', 'a'): 1})
stage = lambda: {'dauin': [it(1, 'cc0'), it(2, 'cc-by-nc', an=[(1, 8)])]}
adults = lambda: Counter({('s', ''): 3})
print(json.dumps([
  [o['id'] for o in select(pools(), 1, {}, seen_a())],
  [o['id'] for o in select(pools(), 1, {'ph': True}, seen_a(), lambda: [], anywhere=True)],
  [o['id'] for o in select(stage(), 1, {}, adults())],
  [o['id'] for o in select(pools(), 1, {})],
]))`);
  assert.deepStrictEqual(out, [
    [2], // observer a is already in the list: b's NC photo first
    [2], // the same for a species confirmed near Dauin
    [2], // a juvenile when adults are plenty, NC or not
    [1] // equal variety: the open licence breaks the tie
  ]);
});

test('species of the game: circle 1 in teaching order, out species and other circles left out, --only by species or entry', () => {
  const fish = {
    species: [
      {id: 's1', name: 'A a', inat: 1, circle: 1},
      {id: 's2', name: 'A b', inat: 2, out: 'not confirmed in the Philippines on iNaturalist'},
      {id: 's3', name: 'B a', inat: 3, circle: 1},
      {id: 's4', name: 'C a', inat: 4, circle: 3}
    ],
    teach: [
      {id: 't1', circle: 1, species: ['s3', 's1', 's2']},
      {id: 't2', circle: 3, species: ['s4']}
    ]
  };
  const out = J(
    `f = json.loads(sys.argv[1]); L = lambda c, o=(): [s['id'] for s, t in species_list(f, c, set(o))]\nprint(json.dumps([L({1}), L({1, 3}), L({1}, ['t1']), L({1}, ['s1'])]))`,
    JSON.stringify(fish)
  );
  assert.deepStrictEqual(out, [['s3', 's1'], ['s3', 's1', 's4'], ['s3', 's1'], ['s1']]);
});

test('room: what Pierre rejected, excluded or sent elsewhere and what the pre-sort set aside for sure frees it', () => {
  const out = J(`
cur = {'exclude': {'acropora-cand-55': 'x'}, 'fish': {'add': {'a': 1, 'e': 1}, 'seen': {'b': 1}, 'exclude': {'fish-s1-cand-77': 'excluded'}, 'out': {'c': 'x'}}}
sug = {'fish': {'d': {'jt': 'p1g0sm1a', 'e': 3, 'k': 'best'}, 'e': {'k': 'dup'}, 'f': {'k': 'dup', 'u': ['keep'], 'n': '?'}, 'g': {'jt': 'p1g0smx', 'e': 1, 'k': 'best'}, 'h': {'jt': 'p1g0sm1', 'e': 5, 'k': 'best'}}}
gone, excl = state(cur, sug)
print(json.dumps([[x for x in 'abcdefgh' if gone(x)], sorted(excl)]))`);
  assert.deepStrictEqual(out, [
    ['b', 'c', 'd', 'g'],
    ['55', '77']
  ]);
});

test('autosort.js treeSure: one visual vocabulary, sure decisions only; hard photos go in; python sure_out is its rejects', () => {
  // data/suggest.json "fish": jt the rubric's tags after the caps (judging/FISH.md), e the ease, k best / alt / dup.
  const J0 = [
    null,
    {jt: 'p1g0sm1', e: 5, k: 'best'},
    {jt: 'o1d3bs1', e: 1, k: 'alt', ph: 'terminal'}, // monochrome, blurred, small: hard, still in (SVS video frames)
    {jt: 'p1g0sl1j', e: 2, k: 'best', c: [0.1, 0, 0.9, 1]},
    {jt: 'p1g0sm1', e: 4, k: 'dup'},
    {jt: 'p1g0smx', e: 1, k: 'best'}, // which fish is asked about?
    {jt: 'p1g0sm1a', e: 3, k: 'best'}, // out of the water
    {jt: 'p1g0sm1', e: 4, k: 'best', u: ['code'], n: '?'},
    {jt: 'p1g0sm1', k: 'best'}, // no ease
    {jt: 'bad', e: 3, k: 'best'},
    {g: 's123', k: 'best'}, // the old "not this species" field: never read (the species is the experts' identification)
    // Q430 (Pierre, 2026-11-19): a crop that takes out the fish one could confuse is coded as cropped (one fish) and goes
    // in with it; a code still k (the crop does not take it out) stays out, crop or not.
    {jt: 'p1g0sm1', e: 4, k: 'best', c: [0, 0, 0.6, 1]},
    {jt: 'p1g0smk', e: 4, k: 'best', c: [0, 0, 0.6, 1]}
  ];
  const S = J0.map(treeSure);
  assert.deepStrictEqual(S, [
    null,
    {keep: 'add', tags: 'p1g0sm1', ease: 5, phase: null, crop: null},
    {keep: 'add', tags: 'o1d3bs1', ease: 1, phase: 'terminal', crop: null},
    {keep: 'add', tags: 'p1g0sl1j', ease: 2, phase: null, crop: [0.1, 0, 0.9, 1]},
    {keep: 'reject', why: 'dup'},
    {keep: 'reject', why: 'unclear'},
    {keep: 'reject', why: 'out of water'},
    null,
    null,
    null,
    null,
    {keep: 'add', tags: 'p1g0sm1', ease: 4, phase: null, crop: [0, 0, 0.6, 1]},
    {keep: 'reject', why: 'other species'}
  ]);
  // fetch_fish.py frees the room of what the pass sets aside for sure: exactly treeSure's rejects.
  const pyv = J(`print(json.dumps([sure_out(j) for j in json.loads(sys.argv[1])]))`, JSON.stringify(J0));
  assert.deepStrictEqual(
    pyv,
    S.map(x => !!x && x.keep === 'reject')
  );
  // The Checks: the coral sampler, 1 candidate in AUTO.every, the same for fish ids.
  const fs0 = Array.from({length: 2000}, (_, i) => `fish-s1-cand-${1000 + i}`),
    n = fs0.filter(autoCheck).length;
  assert.ok(Math.abs(n / fs0.length - 1 / AUTO.every) < 0.015, `check share ${n / fs0.length}`);
});

test('judging_fish.py: the rubric code of judging/FISH.md, its caps, keep, phase and crop; never a species judgement', () => {
  const out = J(
    `import judging_fish as JF
JF.SP = {'s1': {'id': 's1', 'name': 'Fishus fishii'}}
JF.ENTRY = {'s1': {'id': 't1', 'dimorph': True, 'juv': {'cls': 'C'}}}
JF.CUR = {'seen': {'fish-s1-cand-30': 1}}
JF.CAND = {'s1': [{'f': f'fish-s1-cand-{i}', 'o': f'obs{i // 20}'} for i in (10, 11, 20, 30)]}
files = {
  'good': {'photos': {'fish-s1-cand-10': {'code': 'p1g0sm1j5', 'keep': 'best', 'phase': 'female'},
                      'fish-s1-cand-11': {'code': 'o1g2sm14', 'keep': 'alt', 'crop': [0.2, 0.1, 0.8, 0.9], 'bb': [0.3, 0.2, 0.7, 0.8]},
                      'fish-s1-cand-20': {'code': 'p1g0sl15', 'keep': 'best', 'unsure': ['crop'], 'note': 'tail cut?'}}},
  'bad': {'species': 's1', 'photos': {'fish-s1-cand-10': {'code': 'p1g0sm19', 'keep': 'best', 'phase': 'adult', 'crop': [0.5, 0, 0.4, 1]},
                                       'fish-s1-cand-11': {'code': 'p1g0sm14', 'keep': 'best', 'species': 'not', 'quality': 2,
                                                           'crop': [0, 0, 0.5, 1], 'bb': [0.4, 0.2, 0.7, 0.6]},
                                       'fish-s1-cand-99': {'code': 'p1g0sm14', 'keep': 'best'}}},
  # Pierre decided on cand-30 (seen) after its judgement: it stays as judged, its best counts for its observation.
  'kept': {'photos': {'fish-s1-cand-10': {'code': 'p1g0sm14', 'keep': 'best'}, 'fish-s1-cand-11': {'code': 'p1g0sm14', 'keep': 'dup'},
                      'fish-s1-cand-20': {'code': 'p1g0sm14', 'keep': 'alt'}, 'fish-s1-cand-30': {'code': 'p1g0sm14', 'keep': 'best'}}},
  'twice': {'photos': {'fish-s1-cand-10': {'code': 'p1g0sm14', 'keep': 'best'}, 'fish-s1-cand-11': {'code': 'p1g0sm14', 'keep': 'dup'},
                       'fish-s1-cand-20': {'code': 'p1g0sm14', 'keep': 'best'}, 'fish-s1-cand-30': {'code': 'p1g0sm14', 'keep': 'best'}}},
}
JF.load = lambda p, d=None: files[mode] if p.startswith('judging/fish/') else d
mode = 'good'; E1, j = JF.check('s1')
mode = 'bad'; E2, _ = JF.check('s1')
mode = 'kept'; E3, _ = JF.check('s1')
mode = 'twice'; E4, _ = JF.check('s1')
print(json.dumps([E1, [JF.entry('s1', x) for x in j['photos'].values()], E2, E3, E4]))`
  );
  const [E1, entries, E2, E3, E4] = out;
  assert.deepStrictEqual(E1, []);
  // The caps of tools/fish_judge.py: a juvenile capped nothing (Q435, even in a class-C entry), strong colour loss at
  // most 3; the phase flag p of a dimorph entry added, capping nothing.
  assert.deepStrictEqual(entries, [
    {jt: 'p1g0sm1jp', e: 5, k: 'best', ph: 'female'},
    {jt: 'o1g2sm1p', e: 3, k: 'alt', c: [0.2, 0.1, 0.8, 0.9], bb: [0.3, 0.2, 0.7, 0.8]}, // the crop as proposed, as the game photos'
    {jt: 'p1g0sl1p', e: 5, k: 'best', u: ['crop'], n: 'tail cut?'}
  ]);
  const bad = E2.join('\n');
  assert.match(bad, /unknown top-level keys \['species'\]/);
  assert.match(bad, /code must follow judging\/FISH.md/);
  assert.match(bad, /phase is one of/);
  assert.match(bad, /crop must be \[left, top, right, bottom\]/);
  // The code is read on the photo as cropped: a crop keeps the whole fish, its box inside (Q430).
  assert.match(bad, /fish-s1-cand-11: the crop cuts the animal's box bb/);
  assert.match(bad, /unknown fields \['quality', 'species'\]/); // no species judgement, no old fields (rule W3)
  // cand-99 left the candidate list (a refill dropped it, REE-382): stale, dropped by the import, no error.
  assert.doesNotMatch(bad, /fish-s1-cand-99/);
  assert.match(bad, /1 candidate\(s\) not judged yet/);
  assert.match(bad, /2 photos marked best/);
  // A candidate Pierre decided on after its judgement (cand-30, seen) stays in the file as judged, never an error; its
  // best still counts for its observation, so a new candidate there is an alt or a dup, not a second best.
  assert.deepStrictEqual(E3, []);
  assert.deepStrictEqual(E4, ['s1: observation obs1: 2 photos marked best; exactly one']);
});

test('confirmed near Dauin (build_fish near_dauin): 2+ Research Grade observers or the IMR list; one observer is not enough, Pierre included', () => {
  const out = J(
    `from build_fish import near_dauin\nprint(json.dumps([near_dauin(1), near_dauin(0), near_dauin(2), near_dauin(2, True), near_dauin(1, True)]))`
  );
  // A single Research Grade observation (one observer) does not open the whole region; Pierre is one observer like
  // anyone (rule C8): his own observation there is no reason by itself.
  // The reasons are recorded (present.nearBy).
  assert.deepStrictEqual(out, [[], [], ['observers'], ['observers', 'imr'], ['imr']]);
  // fish.json: every species has near, nearBy and dauinU (their agreement with the rule: tests/fish.test.js).
  const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'fish.json'), 'utf8'));
  F.species.forEach(s => {
    const p = s.present || {};
    if (!s.inat) return;
    assert.ok(typeof p.near === 'boolean' && Array.isArray(p.nearBy) && Number.isInteger(p.dauinU), `${s.id} has near, nearBy, dauinU`);
  });
});

test('select: a photo shared by several observations is taken once; an observation left without a photo takes no room', () => {
  const out = J(`${OBS}
it = lambda *a, **k: usable_obs(ob(*a, **k), set(), set())
a, b, c = it(1, u='a', n=2), it(2, u='b'), it(3, u='c')
b['P'] = [a['P'][0]]                 # 2 holds only a photo of 1
c['P'] = [a['P'][1], c['P'][0]]      # 3 shares one photo of 1 and has one of its own
claimed = {'999'}
from collections import Counter
T = select({'dauin': [a, b, c]}, 2, {}, Counter({('u', 'b'): 1, ('u', 'c'): 1}), claimed=claimed)
print(json.dumps([[o['id'] for o in T], [[p[0] for p in o['P']] for o in T], sorted(claimed)]))`);
  // 1 first (its observer has none yet) with both its photos; 2, left with none, is skipped without taking the second
  // slot; 3 keeps only its own photo.
  assert.deepStrictEqual(out[0].sort(), [1, 3]);
  assert.deepStrictEqual(out[1].flat().sort(), [10, 11, 30]);
  assert.deepStrictEqual(out[2], ['10', '11', '30', '999']);
});

// Every photo of an observation is a candidate (no limit per observation; the choice is weighted so as not to bring too
// many photos of one observation, never blocked): its first photo counts 1 against the cap, each further photo half
// (obs_cost, EXTRA_W).
test('every photo of an observation (Pierre, 2026-11-08): the first counts 1, each further one half (Q226); cut only to the room left', () => {
  const out = J(`${OBS}
from collections import Counter
it = lambda *a, used=set(), **k: usable_obs(ob(*a, **k), used, set())
u = lambda i: f'https://www.inaturalist.org/observations/{i}'
row = lambda T: [[o['id'], len(o['P']), o['cost']] for o in T]
costs = [obs_cost(0, 1), obs_cost(0, 4), obs_cost(0, 10), obs_cost(2, 10), obs_cost(4, 6), obs_cost(1, 1)]
# Room 8: the observation of 10 photos comes whole and takes 5.5, the room left goes to other observations (2 needs 1).
a = row(sorted(select({'dauin': [it(1, n=10, u='a'), it(2, u='b'), it(3, u='c'), it(4, u='d')]}, 8, {}, photos=True), key=lambda o: o['id']))
# A short room: the observation cut to what fits (1 + 0.5 + 0.5).
b = row(select({'dauin': [it(1, n=10)]}, 2, {}, photos=True))
# 1 already holds 4 photos (the old limit): its 6 others take half each and its observer is not counted again.
n, held = Counter({('u', 'b'): 1}), {u(1): 4}
T = select({'dauin': [it(1, n=10, u='a', used={'10', '11', '12', '13'}), it(2, u='b')]}, 3, {}, n, held=held, photos=True)
c = [row(T), held, n[('u', 'a')], n[('u', 'b')]]
# species_room: 1 keeps 9 of its 10 (a near-duplicate set aside), 2 one, 3 rejected: 1 + 8 x 0.5 + 1 held of a cap of 10.
L = [{'f': f'fish-s1-cand-{i}', 'o': u(1)} for i in range(10, 20)] + [{'f': 'fish-s1-cand-20', 'o': u(2)}, {'f': 'fish-s1-cand-30', 'o': u(3)}]
R = species_room({'id': 's1'}, {'id': 't1'}, L, lambda f: f in ('fish-s1-cand-10', 'fish-s1-cand-30'), cap=10)
# The exhaustion memory reads the room taken, not the photos: 7 photos of one observation took 4 (1 + 6 x 0.5) of 6.
e = exhausted({'free': 6, 'rooms': {}, 'add': {'ph': 7}, 'phase_add': {}, 'spent': {'free': 4}, 'end': {'free': True}})
print(json.dumps([costs, a, b, c, [R['have'], R['room'], R['obs']], e]))`);
  assert.deepStrictEqual(out[0], [1, 2.5, 5.5, 5, 3, 0.5]);
  // In the fixed hash order (4, 1, 3, 2): 4, then 1 whole (10 photos, 5.5 of room), then 3; 0.5 left, short for 2.
  assert.deepStrictEqual(out[1], [
    [1, 10, 5.5],
    [3, 1, 1],
    [4, 1, 1]
  ]);
  assert.deepStrictEqual(out[2], [[1, 3, 2]]);
  assert.deepStrictEqual(out[3], [[[1, 6, 3]], {'https://www.inaturalist.org/observations/1': 10}, 0, 1]);
  assert.deepStrictEqual(out[5], {free: 2}, 'searched to the end with room left: remembered, with the room left');
  assert.deepStrictEqual(out[4], [
    6,
    4,
    {'https://www.inaturalist.org/observations/1': 9, 'https://www.inaturalist.org/observations/2': 1}
  ]);
});

test('fetch_fish.py offline: every photo of an observation, also of one already a candidate; none more of one Pierre sent elsewhere', () => {
  const dir = mkTmp('fishobs-');
  const fish = {
    species: [
      {id: 's1', name: 'Fishus fishii', inat: 501, circle: 1, present: {ph: true}},
      {id: 's2', name: 'Fishus rarus', inat: 502, circle: 1, present: {ph: true}},
      {id: 's3', name: 'Fishus dubius', inat: 503, circle: 1, present: {ph: true}}
    ],
    teach: [{id: 't1', name: 'Fishes', circle: 1, species: ['s1', 's2', 's3']}]
  };
  const o = i => `https://www.inaturalist.org/observations/${i}`,
    rec = (sid, i, k) => ({
      f: `fish-${sid}-cand-${i * 10 + k}`,
      a: '(c) u',
      lic: 'cc-by',
      o: o(i),
      t: 'Fishus fishii',
      own: false,
      loc: 'dauin',
      src: 'x',
      r: 1
    });
  // s2 keeps the 4 first photos of observation 5 (the old limit); s3 one photo of 7, which Pierre sent out of the fish.
  const cand = {v: 1, cand: {s2: [0, 1, 2, 3].map(k => rec('s2', 5, k)), s3: [rec('s3', 7, 0)]}};
  fs.writeFileSync(path.join(dir, 'fish.json'), JSON.stringify(fish));
  fs.writeFileSync(path.join(dir, 'data/fish-cand.json'), JSON.stringify(cand));
  fs.writeFileSync(path.join(dir, 'cur.json'), JSON.stringify({fish: {out: {'fish-s3-cand-70': 'x'}}}));
  py(
    `${OBS}
d = sys.argv[1]
c = {}
def put(q, obs): c[API + q + '&fields=' + FIELDS] = {'total': len(obs), 'results': obs}
for tid, obs in ((501, [ob(1, n=7), ob(2), ob(3), ob(4)]), (502, [ob(5, n=7), ob(6)]), (503, [ob(7, n=3), ob(8)])):
    Q = queries(tid)
    for k in ('own', 'region', 'ph', 'world'):
        put(Q[k], [])
    put(Q['dauin'], obs)
json.dump(c, open(d + '/cache.json', 'w'))`,
    dir
  );
  const at = x => path.join(dir, x),
    args = ['--fish', at('fish.json'), '--cand', at('data/fish-cand.json'), '--cur', at('cur.json'), '--suggest', at('none.json')];
  args.push('--cache', at('cache.json'), '--cap', '6');
  const run = (...a) => execFileSync('python3', ['tools/fetch_fish.py', ...args, ...a], {cwd: ROOT, encoding: 'utf8'});
  run('--offline');
  const C = JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8')).cand,
    obs = L => L.reduce((m, p) => ((m[p.o.split('/').pop()] = (m[p.o.split('/').pop()] || 0) + 1), m), {});
  // s1, room 6, in the fixed hash order (4, 1, 3, 2): 4, the 7 photos of 1 (4 of room), then 3.
  assert.deepStrictEqual(obs(C.s1), {1: 7, 3: 1, 4: 1});
  // s2 holds 4 (5's first four): its 3 other photos come without taking room, then 6.
  assert.deepStrictEqual(obs(C.s2), {5: 7, 6: 1});
  // s3: nothing more of 7 (Pierre sent its photo elsewhere), 8 comes.
  assert.deepStrictEqual(obs(C.s3), {7: 1, 8: 1});
  // A rerun adds nothing: every photo the search sees is taken or left out on purpose.
  run('--offline');
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8')).cand, C);
  fs.rmSync(dir, {recursive: true, force: true});
});

test('phase searches abroad (Codex review #715): the Philippines fill a phase as obs_cost counts, so one observation of 10 juvenile photos leaves the search abroad open', () => {
  const dir = mkTmp('fishobsph-');
  const fish = {
    species: [{id: 's1', name: 'Fishus fishii', inat: 501, circle: 1, present: {ph: true}}],
    teach: [{id: 't1', name: 'Juvenile fishes', circle: 1, phase: ['Juveniles look very different from adults'], species: ['s1']}]
  };
  fs.writeFileSync(path.join(dir, 'fish.json'), JSON.stringify(fish));
  py(
    `${OBS}
d = sys.argv[1]
c = {}
def put(q, obs, fields=FIELDS): c[API + q + '&fields=' + fields] = {'total': len(obs), 'results': obs}
Q = queries(501)
for k in ('own', 'dauin', 'region', 'ph', 'world'):
    put(Q[k], [])
J = (1, 8)
put(phase_query('juvenile', [501], 'ph'), [{**ob(21, an=[J], ll=(14.6, 121.0), n=10), 'tx': [501]}], fields=FIELDS + ',taxon.ancestor_ids')
put(phase_query('juvenile', [501], 'world'), [{**ob(i, an=[J], ll=(-8.5, 115.2), inph=False), 'tx': [501]} for i in (31, 32)], fields=FIELDS + ',taxon.ancestor_ids')
json.dump(c, open(d + '/cache.json', 'w'))`,
    dir
  );
  const argv = [
    ['--fish', 'fish.json'],
    ['--cand', 'data/fish-cand.json'],
    ['--cur', 'none.json'],
    ['--suggest', 'none.json'],
    ['--cache', 'cache.json']
  ].flatMap(([f, x]) => [f, path.join(dir, x)]);
  const plan = JSON.parse(execFileSync('python3', ['tools/fetch_fish.py', ...argv, '--plan'], {cwd: ROOT, encoding: 'utf8'}));
  // The juvenile room is 10: the 10 photos of 21 take 5.5 of it, so the two juveniles from abroad come too.
  assert.deepStrictEqual(plan.species.s1.rooms, {juvenile: 10});
  assert.deepStrictEqual(plan.species.s1.add, {ph: 10, world: 2});
  assert.deepStrictEqual(plan.species.s1.spent, {free: 0, juvenile: 7.5});
  fs.rmSync(dir, {recursive: true, force: true});
});

test("phase searches abroad: Pierre's own juveniles in the Philippines never stand in for the phase's room (REE-412, Codex review #1852)", () => {
  const dir = mkTmp('fishownph-');
  const fish = {
    species: [{id: 's1', name: 'Fishus fishii', inat: 501, circle: 1, present: {ph: true}}],
    teach: [{id: 't1', name: 'Juvenile fishes', circle: 1, phase: ['Juveniles look very different from adults'], species: ['s1']}]
  };
  fs.writeFileSync(path.join(dir, 'fish.json'), JSON.stringify(fish));
  py(
    `${OBS}
d = sys.argv[1]
c = {}
def put(q, obs, fields=FIELDS): c[API + q + '&fields=' + fields] = {'total': len(obs), 'results': obs}
Q = queries(501)
J = (1, 8)
# His: two juvenile observations in the Philippines, 10 photos each (5.5 of room each: 11, more than the juvenile room of 10).
put(Q['own'], [ob(i, u='ppericard', an=[J], ll=(14.6, 121.0), n=10) for i in (41, 42)])
for k in ('dauin', 'region', 'ph', 'world'):
    put(Q[k], [])
put(phase_query('juvenile', [501], 'ph'), [], fields=FIELDS + ',taxon.ancestor_ids')
put(phase_query('juvenile', [501], 'world'), [{**ob(i, an=[J], ll=(-8.5, 115.2), inph=False), 'tx': [501]} for i in (31, 32)], fields=FIELDS + ',taxon.ancestor_ids')
json.dump(c, open(d + '/cache.json', 'w'))`,
    dir
  );
  const argv = [
    ['--fish', 'fish.json'],
    ['--cand', 'data/fish-cand.json'],
    ['--cur', 'none.json'],
    ['--suggest', 'none.json'],
    ['--cache', 'cache.json']
  ].flatMap(([f, x]) => [f, path.join(dir, x)]);
  const plan = JSON.parse(execFileSync('python3', ['tools/fetch_fish.py', ...argv, '--plan'], {cwd: ROOT, encoding: 'utf8'}));
  // His 20 photos take none of the juvenile room: the Philippines bring nothing else, so the search abroad is asked and
  // its two juveniles come, as if his were not there.
  assert.deepStrictEqual(plan.species.s1.rooms, {juvenile: 10});
  assert.deepStrictEqual(plan.species.s1.add, {ph: 20, world: 2});
  assert.strictEqual(plan.species.s1.phase_add.juvenile, 2, 'the two from abroad fill the juvenile room');
  fs.rmSync(dir, {recursive: true, force: true});
});

test('judging_fish.py: an observation whose best Pierre already added gets its other photos judged against it (Codex review #715)', () => {
  const out = J(`import judging_fish as JF
JF.SP = {'s1': {'id': 's1', 'name': 'Fishus fishii'}}
JF.ENTRY = {}
JF.CUR = {'add': {'fish-s1-cand-10': 's1'}}
JF.CAND = {'s1': [{'f': f'fish-s1-cand-{i}', 'o': f'obs{i // 10}'} for i in (10, 11, 12, 20)]}
J = lambda k: {'code': 'p1g0sm14', 'keep': k}
files = {
  'dup': {'photos': {'fish-s1-cand-11': J('dup'), 'fish-s1-cand-12': J('alt'), 'fish-s1-cand-20': J('best')}},
  'better': {'photos': {'fish-s1-cand-11': J('best'), 'fish-s1-cand-12': J('dup'), 'fish-s1-cand-20': J('best')}},
  'two': {'photos': {'fish-s1-cand-11': J('best'), 'fish-s1-cand-12': J('best'), 'fish-s1-cand-20': J('dup')}},
  # His add still in the file as judged best (#717 keeps decided candidates): a new photo may still beat it.
  'kept': {'photos': {'fish-s1-cand-10': J('best'), 'fish-s1-cand-11': J('best'), 'fish-s1-cand-12': J('dup'), 'fish-s1-cand-20': J('best')}},
}
JF.load = lambda p, d=None: files[mode] if p.startswith('judging/fish/') else d
R = []
for mode in files:
    R.append(JF.check('s1')[0])
G = [[[p['f'] for p in c], [p['f'] for p in w]] for c, w in JF.groups('s1')]
print(json.dumps([R, G]))`);
  const [[dup, better, two, kept], G] = out;
  assert.deepStrictEqual(kept, []);
  assert.deepStrictEqual(dup, [], 'its new photos may all be dup or alt of the photo Pierre added');
  assert.deepStrictEqual(better, [], 'or one of them better (best)');
  assert.strictEqual(two.length, 2);
  assert.match(two[0], /obs1: 2 photos marked best; at most one/);
  assert.match(two[1], /obs2: 0 photos marked best; exactly one/);
  // The sheet shows the photo Pierre added first, as context.
  assert.deepStrictEqual(G, [
    [['fish-s1-cand-10'], ['fish-s1-cand-11', 'fish-s1-cand-12']],
    [[], ['fish-s1-cand-20']]
  ]);
});

test('judging_fish.py: a judged candidate that has left data/fish-cand.json is stale, not an error (REE-382)', () => {
  const out = J(`import judging_fish as JF
JF.SP = {'s1': {'id': 's1', 'name': 'Fishus fishii'}}
JF.ENTRY = {}
JF.CUR = {}
JF.CAND = {'s1': [{'f': 'fish-s1-cand-1', 'o': 'obs1'}, {'f': 'fish-s1-cand-2', 'o': 'obs1'}]}
J = lambda k: {'code': 'p1g0sm14', 'keep': k}
# fish-s1-cand-9 was judged, then a refill left it out of the candidate list (its observation is gone at the source).
JF.load = lambda p, d=None: {'photos': {'fish-s1-cand-1': J('best'), 'fish-s1-cand-2': J('dup'), 'fish-s1-cand-9': J('best')}} if p.startswith('judging/fish/') else d
E, j = JF.check('s1')
print(json.dumps([E, sorted(j['photos']), JF.stale('s1', JF.load('judging/fish/s1.json'))]))`);
  const [E, kept, stale] = out;
  assert.deepStrictEqual(E, [], 'a stale photo is no "not a candidate" error and its best counts for no observation');
  assert.deepStrictEqual(kept, ['fish-s1-cand-1', 'fish-s1-cand-2'], 'the checked judgement no longer holds it');
  assert.deepStrictEqual(stale, ['fish-s1-cand-9']);
});

test('judging_fish.py import: the stale photo leaves the judging file and data/suggest.json, the rest is kept (REE-382)', () => {
  const out = J(`import judging_fish as JF, tempfile, os, io, contextlib
d = tempfile.mkdtemp()
os.makedirs(os.path.join(d, 'judging', 'fish')); os.makedirs(os.path.join(d, 'data'))
J = lambda k: {'code': 'p1g0sm14', 'keep': k}
json.dump({'photos': {'fish-s1-cand-1': J('best'), 'fish-s1-cand-9': J('best')}}, open(os.path.join(d, 'judging', 'fish', 's1.json'), 'w'), indent=1)
json.dump({'fish': {'fish-s1-cand-1': {'old': 1}, 'fish-s1-cand-9': {'old': 1}, 'fish-s2-cand-5': {'keep': 1}}, 'by': {}}, open(os.path.join(d, 'data', 'suggest.json'), 'w'))
JF.P = lambda *a: os.path.join(d, *a)
JF.SP = {'s1': {'id': 's1', 'name': 'Fishus fishii'}}
JF.ENTRY = {}
JF.CUR = {}
JF.CAND = {'s1': [{'f': 'fish-s1-cand-1', 'o': 'obs1'}]}
try:
    with contextlib.redirect_stdout(io.StringIO()):
        JF.cmd_import(['s1'], False, 'test')
except SystemExit:
    pass
S = json.load(open(os.path.join(d, 'data', 'suggest.json')))
jf = json.load(open(os.path.join(d, 'judging', 'fish', 's1.json')))
print(json.dumps([sorted(S['fish']), sorted(jf['photos']), S['by']['s1']['fish']['n']]))`);
  assert.deepStrictEqual(out, [['fish-s1-cand-1', 'fish-s2-cand-5'], ['fish-s1-cand-1'], 1]);
});

test('judging_fish.py: a structurally broken judging file is reported, never a crash of --check or the import (REE-382, Codex review)', () => {
  const out = J(`import judging_fish as JF, tempfile, os, io, contextlib
d = tempfile.mkdtemp()
os.makedirs(os.path.join(d, 'judging', 'fish')); os.makedirs(os.path.join(d, 'data'))
J = lambda k: {'code': 'p1g0sm14', 'keep': k}
for sid, body in (('s1', {'photos': None}), ('s2', [1]), ('s3', {'photos': {'fish-s3-cand-1': J('best')}})):
    json.dump(body, open(os.path.join(d, 'judging', 'fish', sid + '.json'), 'w'))
JF.P = lambda *a: os.path.join(d, *a)
JF.SP = {s: {'id': s, 'name': 'Fishus fishii'} for s in ('s1', 's2', 's3')}
JF.ENTRY = {}
JF.CUR = {}
JF.CAND = {s: [{'f': f'fish-{s}-cand-1', 'o': 'obs1'}] for s in ('s1', 's2', 's3')}
buf = io.StringIO()
code = None
try:
    with contextlib.redirect_stdout(buf):
        JF.cmd_import(['s1', 's2', 's3'], True, 'test')
except SystemExit as e:
    code = e.code
print(json.dumps([code, buf.getvalue()]))`);
  const [code, text] = out;
  assert.strictEqual(code, 1);
  assert.match(text, /s1: must be/);
  assert.match(text, /s2: must be/);
  assert.match(text, /2 fail: s1, s2|1 species file\(s\) pass, 2 fail/);
});

test('judging_fish.py prune: a teaching entry id or a scientific name resolves to its species, as for sheets and the import (REE-382, Codex review)', () => {
  const out = J(`import judging_fish as JF, tempfile, os, io, contextlib
d = tempfile.mkdtemp()
os.makedirs(os.path.join(d, 'judging', 'fish')); os.makedirs(os.path.join(d, 'data'))
J = lambda k: {'code': 'p1g0sm14', 'keep': k}
for s in ('s1', 's2'):
    json.dump({'photos': {f'fish-{s}-cand-1': J('best'), f'fish-{s}-cand-9': J('best')}}, open(os.path.join(d, 'judging', 'fish', s + '.json'), 'w'))
json.dump({'fish': {}, 'by': {}}, open(os.path.join(d, 'data', 'suggest.json'), 'w'))
JF.P = lambda *a: os.path.join(d, *a)
JF.SP = {'s1': {'id': 's1', 'name': 'Fishus fishii'}, 's2': {'id': 's2', 'name': 'Fishus other'}}
JF.TEACH = {'t1': {'id': 't1', 'species': ['s1']}}
JF.CAND = {s: [{'f': f'fish-{s}-cand-1', 'o': 'obs1'}] for s in ('s1', 's2')}
with contextlib.redirect_stdout(io.StringIO()):
    JF.cmd_prune(['t1'])
    JF.cmd_prune(['Fishus other'])
print(json.dumps([sorted(json.load(open(os.path.join(d, 'judging', 'fish', s + '.json')))['photos']) for s in ('s1', 's2')]))`);
  assert.deepStrictEqual(out, [['fish-s1-cand-1'], ['fish-s2-cand-1']]);
});

test('judging_fish.py prune: drops only the stale photos, even from a species with photos still to judge (REE-382)', () => {
  const out = J(`import judging_fish as JF, tempfile, os, io, contextlib
d = tempfile.mkdtemp()
os.makedirs(os.path.join(d, 'judging', 'fish')); os.makedirs(os.path.join(d, 'data'))
J = lambda k: {'code': 'p1g0sm14', 'keep': k}
json.dump({'photos': {'fish-s1-cand-1': J('best'), 'fish-s1-cand-9': J('best')}}, open(os.path.join(d, 'judging', 'fish', 's1.json'), 'w'), indent=1)
json.dump({'fish': {'fish-s1-cand-1': {'old': 1}, 'fish-s1-cand-9': {'old': 1}}, 'by': {'s1': {'fish': {'n': 2}}}}, open(os.path.join(d, 'data', 'suggest.json'), 'w'))
JF.P = lambda *a: os.path.join(d, *a)
JF.CAND = {'s1': [{'f': 'fish-s1-cand-1', 'o': 'obs1'}, {'f': 'fish-s1-cand-2', 'o': 'obs2'}]}  # cand-2 is not judged yet
with contextlib.redirect_stdout(io.StringIO()):
    JF.cmd_prune(['s1'])
S = json.load(open(os.path.join(d, 'data', 'suggest.json')))
jf = json.load(open(os.path.join(d, 'judging', 'fish', 's1.json')))
print(json.dumps([S['fish'], sorted(jf['photos']), S['by']]))`);
  assert.deepStrictEqual(out, [{'fish-s1-cand-1': {old: 1}}, ['fish-s1-cand-1'], {s1: {fish: {n: 2}}}]);
});

test('the other photos of an observation already held take half a photo each (Q226); --topup brings those of the old limit to a full species, asking by id (Codex review #715)', () => {
  const out = J(`${OBS}
from collections import Counter
it = lambda *a, used=set(), **k: usable_obs(ob(*a, **k), used, set())
u = lambda i: f'https://www.inaturalist.org/observations/{i}'
# Room 2: 2 (an observer not represented yet) takes 1; 1, holding 4, gets 2 of its 3 others in the 1 left.
T = select({'dauin': [it(1, n=7, u='a', used={'10', '11', '12', '13'}), it(2, u='b')]}, 2, {}, Counter({('u', 'a'): 1}), held={u(1): 4}, photos=True)
print(json.dumps([[o['id'], len(o['P']), o['cost']] for o in T]))`);
  assert.deepStrictEqual(out, [
    [2, 1, 1],
    [1, 2, 1]
  ]);
  const dir = mkTmp('fishtopup-');
  const fish = {
    species: [{id: 's1', name: 'Fishus fishii', inat: 501, circle: 1, present: {ph: true}}],
    teach: [{id: 't1', name: 'Fishes', circle: 1, species: ['s1']}]
  };
  const o = i => `https://www.inaturalist.org/observations/${i}`,
    rec = (i, k) => ({
      f: `fish-s1-cand-${i * 10 + k}`,
      a: '(c) u',
      lic: 'cc-by',
      o: o(i),
      t: 'Fishus fishii',
      own: false,
      loc: 'dauin',
      src: 'x',
      r: 1
    });
  // s1 is full (cap 4): 5 holds the 4 photos of the old limit; 6 too, one of them rejected (it still gets its others);
  // 7 five (fetched whole already); 8 four, one of which Pierre sent out of the fish (nothing more of it); 9 four,
  // re-identified on iNaturalist as another species after the fetch (nothing more of it).
  const L0 = [0, 1, 2, 3]
    .map(k => rec(5, k))
    .concat(
      [0, 1, 2, 3].map(k => rec(6, k)),
      [0, 1, 2, 3, 4].map(k => rec(7, k)),
      [0, 1, 2, 3].map(k => rec(8, k)),
      [0, 1, 2, 3].map(k => rec(9, k))
    );
  fs.writeFileSync(path.join(dir, 'fish.json'), JSON.stringify(fish));
  fs.writeFileSync(path.join(dir, 'data/fish-cand.json'), JSON.stringify({v: 1, cand: {s1: L0}}));
  fs.writeFileSync(path.join(dir, 'cur.json'), JSON.stringify({fish: {seen: {'fish-s1-cand-60': 1}, out: {'fish-s1-cand-80': 'x'}}}));
  // Only 5, 6 and 9, in one request, are in the cache: asking for 7 or 8 would stop the --offline run.
  py(
    `${OBS}
tx = lambda o, *t: {**o, 'tx': list(t)}
c = {API + 'id=5,6,9&captive=false&per_page=200&fields=' + FIELDS + ',taxon.ancestor_ids': {'total': 3, 'results': [tx(ob(5, n=7), 501, 50), tx(ob(6, n=5), 501, 50), tx(ob(9, n=6), 777, 50)]}}
json.dump(c, open(sys.argv[1] + '/cache.json', 'w'))`,
    dir
  );
  const argv = [
    ['--fish', 'fish.json'],
    ['--cand', 'data/fish-cand.json'],
    ['--cur', 'cur.json'],
    ['--suggest', 'none.json'],
    ['--cache', 'cache.json']
  ].flatMap(([f, x]) => [f, path.join(dir, x)]);
  const run = (...a) => execFileSync('python3', ['tools/fetch_fish.py', ...argv, '--cap', '4', ...a], {cwd: ROOT, encoding: 'utf8'});
  run('--topup', '--offline');
  const L = JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8')).cand.s1;
  assert.deepStrictEqual(
    L.slice(L0.length).map(p => p.f),
    ['fish-s1-cand-54', 'fish-s1-cand-55', 'fish-s1-cand-56', 'fish-s1-cand-64']
  );
  assert.deepStrictEqual(L.slice(0, L0.length), L0);
  // Once whole, 5 and 6 are not asked again; 9 still is (one request).
  fs.writeFileSync(
    path.join(dir, 'cache.json'),
    py(`${OBS}
print(json.dumps({API + 'id=9&captive=false&per_page=200&fields=' + FIELDS + ',taxon.ancestor_ids': {'total': 1, 'results': [{**ob(9, n=6), 'tx': [777]}]}}))`)
  );
  run('--topup', '--offline');
  assert.strictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8')).cand.s1.length, L0.length + 4);
  fs.rmSync(dir, {recursive: true, force: true});
});

test('judging_fish.py sheets: an observation never split over two sheets, so its near-duplicates are side by side', () => {
  const out = J(`import judging_fish as JF
g = lambda o, k: [f'{o}.{i}' for i in range(k)]
P = JF.pack([g('a', 3), g('b', 4), g('c', 6), g('d', 14), g('e', 2), g('f', 12)])
print(json.dumps([[sorted({x.split('.')[0] for x in S}) for S in P], [len(S) for S in P]]))`);
  assert.deepStrictEqual(out, [
    [['a', 'b'], ['c'], ['d'], ['d', 'e'], ['f']],
    [7, 6, 12, 4, 12]
  ]);
});

test('data/fish-cand.json: every candidate photo once (one photo can belong to several iNaturalist observations)', () => {
  const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/fish-cand.json'), 'utf8')).cand,
    ids = Object.values(C).flatMap(L => L.map(p => p.f.split('-').pop())),
    seen = new Set(),
    dup = ids.filter(x => seen.has(x) || !seen.add(x)); // one pass (indexOf at each id was quadratic: 3 s)
  assert.deepStrictEqual(dup, []);
});

test('fetch_fish.py offline on a fixture cache: tiers, licences, presence, record shape; --plan writes nothing', () => {
  // The cap counts photos; --cap 3 here: one fixed cap for every species. Every photo of an observation, the first
  // counting 1, the others half.
  const dir = mkTmp('fishphotos-');
  const fish = {
    species: [
      {id: 's1', name: 'Fishus fishii', inat: 501, circle: 1, present: {dauin: 3, dauinNI: 0, ph: true, own: 1, dauinU: 2, near: true}},
      {id: 's2', name: 'Fishus rarus', inat: 502, circle: 1, present: {dauin: 0, dauinNI: 1, ph: true}},
      {id: 's3', name: 'Fishus nowhere', inat: 503, out: 'not confirmed in the Philippines on iNaturalist', present: {ph: false}},
      // Seen once near Dauin, by a single observer: not confirmed there (Pierre), so the Philippines come first.
      {id: 's4', name: 'Fishus solus', inat: 504, circle: 1, present: {dauin: 1, dauinNI: 0, ph: true, dauinU: 1, near: false}}
    ],
    teach: [{id: 't1', name: 'Fishes', circle: 1, species: ['s1', 's2', 's3', 's4']}]
  };
  fs.writeFileSync(path.join(dir, 'fish.json'), JSON.stringify(fish));
  fs.writeFileSync(path.join(dir, 'cur.json'), JSON.stringify({fish: {exclude: {'fish-s1-cand-9990': 'excluded'}}}));
  // The cache: s1 (confirmed near Dauin) has Dauin NC, a free one in Luzon, a CC0 one and a share-alike one abroad, and
  // Pierre's own Needs ID; s2 (not seen near Dauin) has one Philippine photo, so abroad fills.
  py(
    `${OBS}
d = sys.argv[1]
c = {}
def put(q, obs, total=None): c[API + q + '&fields=' + FIELDS] = {'total': len(obs) if total is None else total, 'results': obs}
Q = queries(501)
put(Q['own'], [ob(1, u='ppericard', g='needs_id', lic='cc-by-nc')])
put(Q['dauin'], [ob(2, lic='cc-by-nc'), ob(3, lic='cc-by-nc', n=2), ob(999, lic='cc-by')])
put(Q['region'], [ob(2, lic='cc-by-nc'), ob(3, lic='cc-by-nc', n=2), ob(999, lic='cc-by')])
put(Q['ph'], [ob(2, lic='cc-by-nc'), ob(3, lic='cc-by-nc', n=2), ob(999, lic='cc-by'), ob(4, lic='cc-by', ll=(14.6, 121.0)), ob(12, lic='cc-by-sa', ll=(14.6, 121.0))], total=50)
put(Q['world'], [ob(10, lic='cc0', ll=(-8.5, 115.2), inph=False), ob(11, lic='cc-by-sa', ll=(-8.5, 115.2), inph=False), ob(13, lic='cc0', ll=(27.9, 34.3), inph=False), ob(14, lic='cc0', ll=(20.8, -156.3), inph=False)])
Q = queries(502)
put(Q['own'], [])
put(Q['dauin'], [])
put(Q['region'], [])
put(Q['ph'], [ob(5, lic='cc0', ll=(14.6, 121.0))])
# 8 shares 7's photo (iNaturalist lets one photo belong to several observations): never taken twice, and 8, left with
# no photo of its own, takes no room (Codex review #463).
put(Q['world'], [ob(6, lic='cc-by-nc', ll=(-8.5, 115.2), inph=False), ob(7, lic='cc-by', ll=(-8.5, 115.2), inph=False),
                 {**ob(8, lic='cc-by', ll=(-8.5, 115.2), inph=False), 'ph': ob(7, lic='cc-by')['ph']}])
Q = queries(504)
# Pierre's own, though fish.json does not count any for s4 yet (present.own is from the last build): still asked and
# taken first (Codex review #463).
put(Q['own'], [ob(23, u='ppericard', lic='cc-by', ll=(14.6, 121.0))])
put(Q['dauin'], [ob(20, lic='cc-by-nc')])
put(Q['region'], [ob(20, lic='cc-by-nc')])
put(Q['ph'], [ob(20, lic='cc-by-nc'), ob(21, lic='cc-by', ll=(14.6, 121.0))])
put(Q['world'], [ob(22, lic='cc0', ll=(-8.5, 115.2), inph=False)])
json.dump(c, open(d + '/cache.json', 'w'))`,
    dir
  );
  const args = [
    '--fish',
    path.join(dir, 'fish.json'),
    '--cand',
    path.join(dir, 'data/fish-cand.json'),
    '--cur',
    path.join(dir, 'cur.json'),
    '--suggest',
    path.join(dir, 'none.json'),
    '--cache',
    path.join(dir, 'cache.json'),
    '--cap',
    '3'
  ];
  const run = (...a) => execFileSync('python3', ['tools/fetch_fish.py', ...args, ...a], {cwd: ROOT, encoding: 'utf8'});
  const plan = JSON.parse(run('--plan'));
  assert.strictEqual(plan.missing, 0);
  // Pierre's own (outside the room, REE-412), then the whole room (3) from anywhere: the free licences, then an NC one of Dauin.
  assert.deepStrictEqual(plan.species.s1.add, {dauin: 2, ph: 1, world: 1});
  assert.deepStrictEqual(plan.species.s2.add, {ph: 1, world: 2}); // the Philippines exhausted: abroad, CC BY first
  assert.ok(!plan.species.s3, 'a species out of the game gets nothing');
  assert.ok(!fs.existsSync(path.join(dir, 'data/fish-cand.json')), '--plan writes nothing');
  run('--offline');
  const C = JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8'));
  assert.strictEqual(C.v, 1);
  assert.deepStrictEqual(Object.keys(C.cand), ['s1', 's2', 's4']);
  // Not confirmed near Dauin: Pierre's own first (found though fish.json counted none), then the Philippines nearest
  // first (NC Dauin, then CC BY Luzon: the licence only breaks ties); the CC0 one abroad once they are exhausted with
  // room left (his took none of it).
  assert.deepStrictEqual(
    C.cand.s4.map(p => p.o.split('/').pop()),
    ['23', '20', '21', '22']
  );
  assert.strictEqual(C.cand.s4[0].own, true);
  const s1 = C.cand.s1,
    row = p => [p.o.split('/').pop(), p.lic, p.loc, p.own];
  // Pierre's own first (NC, Needs ID); then CC BY from Luzon and CC0 from abroad before the NC ones of Dauin, which the
  // Philippines still have more of (equal variety: the licence breaks the tie), then one NC photo of Dauin in the room
  // left; never the share-alike ones.
  assert.deepStrictEqual(row(s1[0]), ['1', 'cc-by-nc', 'dauin', true]);
  assert.deepStrictEqual(s1.slice(1, 3).map(row).sort(), [
    ['10', 'cc0', 'world', false],
    ['4', 'cc-by', 'ph', false]
  ]);
  assert.deepStrictEqual(
    s1.slice(3).map(p => [p.lic, p.loc, p.own]),
    [['cc-by-nc', 'dauin', false]]
  );
  assert.strictEqual(s1[0].ni, 1, "Pierre's Needs ID observation is marked, and kept (rule S2)");
  const p4 = s1.find(p => p.o.endsWith('/4'));
  // ct: its taxon confirmed, Research Grade (REE-395); Pierre's own Needs ID one has none (offline: not asked)
  assert.deepStrictEqual(Object.keys(p4), ['f', 'a', 'lic', 'o', 't', 'ct', 'own', 'loc', 'src', 'r']);
  assert.strictEqual(s1[0].ct, undefined);
  assert.match(p4.f, /^fish-s1-cand-40$/);
  assert.match(p4.src, /\/photos\/40\/original\.jpg$/);
  assert.ok(!/-sa"/.test(JSON.stringify(C)), 'no share-alike photo');
  assert.ok(!/cand-1[34]0"/.test(JSON.stringify(C)), 'no CC0 photo from the Red Sea or Hawaii (outside the Indo-West Pacific)');
  assert.ok(!JSON.stringify(C).includes('9990'), 'an excluded photo never comes back');
  const fsAll = Object.values(C.cand).flatMap(L => L.map(p => p.f));
  assert.strictEqual(new Set(fsAll).size, fsAll.length, 'a photo shared by two observations is a candidate once');
  assert.ok(!C.cand.s2.some(p => p.o.endsWith('/8')), 'an observation left with no photo of its own takes no room');
  assert.deepStrictEqual(
    C.cand.s2.map(p => [p.lic, p.loc]),
    [
      ['cc0', 'ph'],
      ['cc-by', 'world'],
      ['cc-by-nc', 'world']
    ]
  );
  // A rerun keeps what is there and adds nothing (the cap counts usable photos); one species per line.
  run('--offline');
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8')), C);
  assert.strictEqual(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8').split('\n').length, 9);
  fs.rmSync(dir, {recursive: true, force: true});
});

// A species whose photos come from another iNaturalist taxon (fish.json photoTaxon: the Pacific form iNaturalist splits
// off, the IMR name kept): every search, the covers (--rep) and the top-up ask that taxon, never
// the species' own; the candidates stay the species' (its id in f).
test('photo taxon (Q354 b): searches, covers and top-up use photoTaxon; the candidates stay the species', () => {
  assert.deepStrictEqual(
    J(
      `print(json.dumps([photo_taxon({'inat': 601, 'photoTaxon': {'inat': 701, 'name': 'Fishus pacificus'}}), photo_taxon({'inat': 602}), photo_taxon({'inat': 3, 'photoTaxon': {}}), photo_taxon(None)]))`
    ),
    [701, 602, 3, null]
  );
  const dir = mkTmp('fishptx-');
  const fish = {
    species: [
      {
        id: 's1',
        name: 'Fishus fishii',
        inat: 601,
        photoTaxon: {inat: 701, name: 'Fishus pacificus', note: 'Pacific form'},
        circle: 1,
        present: {ph: true, near: true}
      },
      {id: 's2', name: 'Fishus rarus', inat: 602, circle: 1, present: {ph: true, near: true}}
    ],
    teach: [{id: 't1', name: 'Fishes', circle: 1, species: ['s1', 's2']}]
  };
  fs.writeFileSync(path.join(dir, 'fish.json'), JSON.stringify(fish));
  // Only the photo taxon's searches are cached (701, never 601): asking for 601 would stop the --offline run.
  py(
    `${OBS}
d = sys.argv[1]
c = {}
def put(q, obs): c[API + q + '&fields=' + FIELDS] = {'total': len(obs), 'results': obs}
pac = lambda i, **k: {**ob(i, **k), 't': 'Fishus pacificus'}
for tid, obs in ((701, [pac(1), pac(2, ll=(-8.5, 115.2), inph=False)]), (602, [ob(3)])):
    Q = queries(tid)
    put(Q['own'], [])
    for k in ('dauin', 'region', 'ph'):
        put(Q[k], [o for o in obs if o['inph']])
    put(Q['world'], [o for o in obs if not o['inph']])
c[TAXA + '602,701?fields=id,default_photo.id&per_page=30'] = {'602': None, '701': 20}
c[API + 'id=1&captive=false&per_page=200&fields=' + FIELDS + ',taxon.ancestor_ids'] = {'total': 1, 'results': [{**pac(1, n=6), 'tx': [701, 70]}]}
json.dump(c, open(d + '/cache.json', 'w'))`,
    dir
  );
  const argv = [
    ['--fish', 'fish.json'],
    ['--cand', 'data/fish-cand.json'],
    ['--cur', 'cur.json'],
    ['--suggest', 'none.json'],
    ['--cache', 'cache.json']
  ].flatMap(([f, x]) => [f, path.join(dir, x)]);
  const run = (...a) => execFileSync('python3', ['tools/fetch_fish.py', ...argv, '--cap', '3', ...a], {cwd: ROOT, encoding: 'utf8'});
  run('--offline');
  const C = () => JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8')).cand;
  assert.deepStrictEqual(
    C().s1.map(p => [p.f, p.t, p.loc]),
    [
      ['fish-s1-cand-10', 'Fishus pacificus', 'dauin'],
      ['fish-s1-cand-20', 'Fishus pacificus', 'world']
    ]
  );
  assert.deepStrictEqual(
    C().s2.map(p => p.f),
    ['fish-s2-cand-30']
  );
  // The covers: the photo taxon's cover (photo 20) tags its candidate.
  run('--rep', '--offline');
  assert.deepStrictEqual(
    C().s1.map(p => p.rep || ''),
    ['', 'inaturalist']
  );
  // The top-up: an observation of the old limit of 4, still identified as the photo taxon (701), gets its other photos.
  const four = [0, 1, 2, 3].map(k => ({...C().s1[0], f: `fish-s1-cand-${10 + k}`}));
  fs.writeFileSync(path.join(dir, 'data/fish-cand.json'), JSON.stringify({v: 1, cand: {s1: four}}));
  run('--topup', '--offline');
  assert.deepStrictEqual(
    C()
      .s1.map(p => p.f)
      .slice(4),
    ['fish-s1-cand-14', 'fish-s1-cand-15']
  );
  fs.rmSync(dir, {recursive: true, force: true});
});

// The fish candidate cap: 30 photos for a stable species, +10 per extra phase (juvenile,
// intermediate phase, male or terminal phase, female) as the judging tags and the sources record them, at most 60; the
// search fills each phase. tools/fetch_fish.py cap_of, species_phases, phase_room, species_room, phase_obs, fill.
test('cap per species (Q36): stable 30, +10 per extra phase, at most 60', () => {
  const out = J(
    `print(json.dumps([BASE_CAP, PER_PHASE, MAX_CAP, EXTRA_W, OLD_LIMIT, list(PHASES), cap_of([]), cap_of(['juvenile']), cap_of({'juvenile': ['imr'], 'male': ['inat:2']}), cap_of(['juvenile', 'intermediate', 'male']), cap_of(PHASES), cap_of(['adult', 'juvenile', 'juvenile'])]))`
  );
  assert.deepStrictEqual(out, [
    30,
    10,
    60,
    0.5, // EXTRA_W: each photo of an observation past its first counts half
    4, // OLD_LIMIT: the former cap of photos per observation (--topup completes those)
    ['juvenile', 'intermediate', 'male', 'female'],
    30, // stable
    40, // one extra phase
    50,
    60,
    60, // four extra phases: 70, held at 60
    40 // "adult" is no extra phase; a phase counts once
  ]);
});

test('room per phase (Q36): each extra phase aims at 10 photos of its own, the rest free; a short room is shared out', () => {
  const out = J(`from collections import Counter
print(json.dumps([
  phase_room({}, 30, Counter({'': 20})),
  phase_room({'juvenile': 1}, 40, Counter({'': 20, 'juvenile': 3})),
  phase_room(PHASES, 60, Counter({'': 20})),
  phase_room({'juvenile': 1, 'male': 1}, 50, Counter({'': 45})),
  phase_room({'juvenile': 1}, 40, Counter({'': 50})),
  phase_room({'juvenile': 1}, 40, Counter({'': 10, 'juvenile': 14})),
  phase_room({'juvenile': 1}, 40, Counter({'': 32, 'juvenile': 7.5})),
]))`);
  assert.deepStrictEqual(out, [
    {room: 10, rooms: {}, free: 10}, // a stable species: all free
    {room: 17, rooms: {juvenile: 7}, free: 10}, // 3 juveniles held: 7 more of them first
    {room: 40, rooms: {juvenile: 10, intermediate: 10, male: 10, female: 10}, free: 0},
    {room: 5, rooms: {juvenile: 3, male: 2}, free: 0}, // shared out one photo at a time
    {room: 0, rooms: {juvenile: 0}, free: 0}, // over the cap (an older run): nothing removed, nothing added
    {room: 16, rooms: {juvenile: 0}, free: 16}, // the phase already has its 10
    {room: 0.5, rooms: {juvenile: 0}, free: 0.5} // half a photo of room: free, never a phase's whole photo
  ]);
});

test('phases (Q36): IMR phase lines, dimorph, juvenile classes, judging tags, 2+ iNaturalist annotations, FishBase labels', () => {
  const out = J(`
parrot = {'phase': ['Males colourful, females dark or dull', 'Intermediate and terminal phases look different'], 'dimorph': True, 'juv': {'cls': 'B'}}
sweet = {'phase': ['Juvenile, sub-adult and adult look different']}
mixed = {'juv': {'cls': 'mixed', 'early': ['Dascyllus'], 'late': ['Coris gaimard']}}
plain = {'juv': {'cls': 'C'}}
sp = lambda n, **k: {'id': 's1', 'name': n, **k}
c = lambda i, **k: {'f': f'fish-s1-cand-{i}', 'o': f'https://www.inaturalist.org/observations/{i}', **k}
cands = [c(1), c(2, st='male'), c(3, st='adult/female'), c(4, st='female'), c(5, st='juvenile'), c(6, st='juvenile'),
         c(7, st='female', via='fishbase')]
sug = {'fish-s1-cand-1': {'jt': 'p1g0sm1j3', 'e': 3, 'k': 'best'}}
fb = [{'n': 'a.jpg', 'st': 'terminal phase'}, {'n': 'b.jpg', 'st': 'egg'}, {'n': 'c.jpg'}]
print(json.dumps([
  species_phases(sp('Scarus a'), parrot),
  species_phases(sp('Plectorhinchus a'), sweet),
  [species_phases(sp(n), mixed) for n in ('Dascyllus aruanus', 'Chromis viridis', 'Coris gaimard', 'Coris aygula')],
  species_phases(sp('Fishus a'), plain),
  species_phases(sp('Fishus a'), plain, cands, sug, fb=fb),
  species_phases(sp('Fishus a'), plain, cands, sug, fb=fb, moved={'fish-s1-cand-5', 'fish-s1-cand-1'}),
  species_phases(sp('Fishus a'), plain, game=[{'jt': 'p1g0sm1j2'}, {'jt': 'p1g0sm14'}]),
  [photo_phase({'st': 'adult/male'}), photo_phase({'st': 'female/juvenile'}), photo_phase({'st': 'adult'}), photo_phase({}, {'jt': 'p1g0sm1j3'}),
   photo_phase({'st': 'male'}, {'ph': 'subadult'}), photo_phase({'jt': 'p1g0sm1j3'}), photo_phase({'st': 'terminal'}), photo_phase({'st': 'initial'})],
]))`);
  assert.deepStrictEqual(out[0], {juvenile: ['juv'], intermediate: ['imr'], male: ['imr'], female: ['imr']}); // Parrotfish: 60
  assert.deepStrictEqual(out[1], {juvenile: ['imr'], intermediate: ['imr']}); // Sweetlips: sub-adult = intermediate phase
  assert.deepStrictEqual(out[2], [{juvenile: ['juv']}, {}, {juvenile: ['juv']}, {}]); // only the genera or species named
  assert.deepStrictEqual(out[3], {}); // class C: no written phase
  // One judged juvenile, two iNaturalist "juvenile" and two "female" observations (one "male" is not enough), FishBase's
  // terminal phase; FishBase candidates are counted from its rows, never twice.
  assert.deepStrictEqual(out[4], {juvenile: ['judged', 'inat:2'], male: ['fishbase:1'], female: ['inat:2']});
  // Photos Pierre sent to another species record nothing here.
  assert.deepStrictEqual(out[5], {male: ['fishbase:1'], female: ['inat:2']});
  assert.deepStrictEqual(out[6], {juvenile: ['judged']}); // a game photo's juvenile flag
  assert.deepStrictEqual(out[7], ['male', 'juvenile', '', 'juvenile', 'intermediate', 'juvenile', 'male', 'intermediate']);
});

test('phase searches (Q36, rule C7): several species in one request, paged by id, an observation to its species', () => {
  const out = J(`${OBS}
calls = []
class N:
    def get(self, q, fields=FIELDS):
        calls.append([q, fields])
        if 'id_above' not in q:
            return {'total': 3, 'results': [{**ob(1), 'tx': [11, 501]}, {**ob(2), 'tx': [502]}]}
        return {'total': 1, 'results': [{**ob(3), 'tx': [999, 501]}, {**ob(4), 'tx': [777]}]}
got, more = phase_obs(N(), 'juvenile', [502, 501, 501], 'ph')
a = [{k: [o['id'] for o in v] for k, v in got.items()}, more, len(calls)]
q = calls[0][0]
b = ['taxon_id=501,502&term_id=1&term_value_id=8' in q, 'place_id=6873' in q, 'quality_grade=research' in q, 'id_above=2' in calls[1][0],
     calls[0][1].endswith(',taxon.ancestor_ids'), 'not_in_place=6873' in phase_query('male', [1], 'world'), 'swlat=-30' in phase_query('female', [1], 'world'),
     'term_id=9&term_value_id=11' in phase_query('male', [1], 'ph'), 'term_id=9&term_value_id=10' in phase_query('female', [1], 'ph')]
calls.clear()
class E:
    def get(self, q, fields=FIELDS):
        calls.append(q)
        return {'total': 0, 'results': []}
phase_obs(E(), 'juvenile', range(1, 26), 'ph')
class P:  # a --plan run, the reply not cached
    def get(self, q, fields=FIELDS):
        return None
print(json.dumps([a, b, len(calls), phase_obs(P(), 'male', [5], 'ph')]))`);
  assert.deepStrictEqual(out[0], [{501: [1, 3], 502: [2]}, {501: false, 502: false}, 2]); // a subspecies (11, 999) to its species
  assert.deepStrictEqual(out[1], [true, true, true, true, true, true, true, true, true]);
  assert.strictEqual(out[2], 2, '25 species: two requests of 20 and 5');
  assert.deepStrictEqual(out[3], [{5: []}, {5: true}], 'not cached: nothing found, and the Philippines not known to be exhausted');
});

test('fetch_fish.py with phases (Q36): the juvenile room filled with juveniles first, abroad when the Philippines run out, never adults in their place; --plan offline', () => {
  const dir = mkTmp('fishphase-');
  const fish = {
    species: [
      {id: 's1', name: 'Fishus fishii', inat: 501, circle: 1, present: {ph: true}},
      {id: 's2', name: 'Fishus stabilis', inat: 502, circle: 1, present: {ph: true}}
    ],
    // Each entry lists three species (two of them not in this fixture), so no family floor raises the caps of Q36
    // (fetch_fish.py family_cap: tests/familyfloor.test.js).
    teach: [
      {id: 't1', name: 'Juvenile fishes', circle: 1, phase: ['Juveniles look very different from adults'], species: ['s1', 'sx1', 'sx2']},
      {id: 't2', name: 'Stable fishes', circle: 1, species: ['s2', 'sx3', 'sx4']}
    ]
  };
  // s1 keeps 25 adult photos and 1 juvenile (iNaturalist annotation); s2 keeps 28.
  const cand = (sid, n, k = {}) =>
    Array.from({length: n}, (_, i) => ({
      f: `fish-${sid}-cand-${7000 + i}`,
      o: `https://www.inaturalist.org/observations/${sid}-${i}`,
      ...k
    }));
  const C0 = {
    v: 1,
    cand: {
      s1: [...cand('s1', 25), {f: 'fish-s1-cand-8000', o: 'https://www.inaturalist.org/observations/s1-j', st: 'juvenile'}],
      s2: cand('s2', 28)
    }
  };
  const w = (f, d) => fs.writeFileSync(path.join(dir, f), JSON.stringify(d));
  w('fish.json', fish);
  w('data/fish-cand.json', C0);
  py(
    `${OBS}
d = sys.argv[1]
c = {}
def put(q, obs, total=None, fields=FIELDS): c[API + q + '&fields=' + fields] = {'total': len(obs) if total is None else total, 'results': obs}
Q = queries(501)
put(Q['own'], [])
adults = [ob(i) for i in range(1, 13)]
put(Q['dauin'], adults)
put(Q['region'], adults)
put(Q['ph'], adults, total=500)  # more in the Philippines: no general search abroad
J = (1, 8)
put(phase_query('juvenile', [501], 'ph'), [{**ob(i, an=[J], ll=(14.6, 121.0)), 'tx': [501]} for i in (21, 22, 23)], fields=FIELDS + ',taxon.ancestor_ids')
put(phase_query('juvenile', [501], 'world'), [{**ob(i, an=[J], ll=(-8.5, 115.2), inph=False), 'tx': [501]} for i in (31, 32)] +
    [{**ob(33, an=[J], ll=(27.9, 34.3), inph=False), 'tx': [501]}], fields=FIELDS + ',taxon.ancestor_ids')  # the Red Sea: never
json.dump(c, open(d + '/cache.json', 'w'))`,
    dir
  );
  const args = ['fish.json', 'data/fish-cand.json', 'cur.json', 'none.json', 'cache.json', 'none.json', 'none.json'];
  const flags = ['--fish', '--cand', '--cur', '--suggest', '--cache', '--photos', '--fbsrc'];
  const argv = flags.flatMap((f, i) => [f, path.join(dir, args[i])]);
  const run = (...a) => execFileSync('python3', ['tools/fetch_fish.py', ...argv, ...a], {cwd: ROOT, encoding: 'utf8'});
  const plan = JSON.parse(run('--plan'));
  assert.deepStrictEqual(plan.caps, {30: 1, 40: 1});
  const pick = v => [v.cap, v.phases, v.have, v.held, v.room, v.rooms, v.free];
  assert.deepStrictEqual(pick(plan.species.s1), [40, {juvenile: ['imr']}, 26, {juvenile: 1}, 14, {juvenile: 9}, 5]);
  assert.deepStrictEqual(plan.species.s1.add, {dauin: 5, ph: 3, world: 2});
  assert.deepStrictEqual(plan.species.s1.phase_add, {juvenile: 5});
  // s2 is not in the cache: its cap and room are still planned, offline.
  assert.deepStrictEqual(pick(plan.species.s2), [30, {}, 28, {}, 2, {}, 2]);
  assert.strictEqual(plan.species.s2.cached, false);
  assert.ok(plan.missing > 0);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8')), C0, '--plan writes nothing');
  run('--offline', '--only', 's1');
  const L = JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8')).cand.s1.slice(26);
  // The 3 Philippine juveniles, then 2 from abroad (the Indo-West Pacific only), then 5 adults for the free room; the 4
  // juvenile places left stay open (a FishBase juvenile or a later run), never filled with adults.
  // (Within one source the order is the neutral hash order.)
  const rows = a => a.map(p => [p.o.split('/').pop(), p.st || '', p.loc]).sort();
  assert.strictEqual(L.length, 10);
  assert.deepStrictEqual(rows(L.slice(0, 3)), [
    ['21', 'juvenile', 'ph'],
    ['22', 'juvenile', 'ph'],
    ['23', 'juvenile', 'ph']
  ]);
  assert.deepStrictEqual(rows(L.slice(3, 5)), [
    ['31', 'juvenile', 'world'],
    ['32', 'juvenile', 'world']
  ]);
  assert.ok(rows(L.slice(5)).every(([id, st, loc]) => +id <= 12 && st === '' && loc === 'dauin'));
  const again = JSON.parse(run('--plan', '--only', 's1')).species.s1;
  // The juveniles brought in now record the phase too (6 annotated observations).
  assert.deepStrictEqual(pick(again), [40, {juvenile: ['imr', 'inat:6']}, 36, {juvenile: 6}, 4, {juvenile: 4}, 0]);
  fs.rmSync(dir, {recursive: true, force: true});
});

// The automatic refill (a species searched to the end has no more candidates): tools/fetch_fish.py
// --refill, shortness, easy_obs, pick_short, exhausted, pages; the exhaustion memory (tools/fish_refill.json).
test('refill (Q171): short = room under the cap or too few easy observations; only room is refilled; searched-to-the-end species skipped until the re-check', () => {
  const dir = mkTmp('fishrefill-');
  const sp = (id, i, k = {}) => ({id, name: `Fishus ${id}`, inat: 500 + i, circle: 1, present: {ph: true}, ...k});
  const fish = {
    species: [sp('s1', 1), sp('s2', 2), sp('s3', 3), sp('s4', 4), sp('s5', 5), sp('s6', 6), sp('s7', 7, {cs: 1})],
    teach: [{id: 't1', name: 'Fishes', circle: 1, species: ['s1', 's2', 's3', 's4', 's5', 's6', 's7']}]
  };
  const cand = (sid, n) =>
    Array.from({length: n}, (_, i) => ({f: `fish-${sid}-cand-${i + 1}`, o: `https://www.inaturalist.org/observations/${sid}${i + 1}`}));
  const C = {
    v: 1,
    cand: {s1: cand('s1', 4), s2: cand('s2', 4), s3: cand('s3', 4), s4: cand('s4', 4), s5: cand('s5', 2), s6: cand('s6', 2)}
  };
  const easy = e => ({jt: 'p1g0sm1', e, k: 'best'});
  // s1: full (cap 4), 3 easy observations sure to come (the pre-sort's sure adds, Pierre's add with his ease): not short.
  // s2: full, its sure adds are hard: short of easy photos, but at the cap (the cap holds: nothing to refill).
  // s3: full, 2 of its photos rejected / sent elsewhere by Pierre: room 2. s4: full, one set aside for sure by the pre-sort.
  // s5, s6: room 2, searched to the end 10 and 40 days ago. s7: nothing yet, a cheatsheet species.
  const sug = {
    fish: {
      'fish-s1-cand-1': easy(5),
      'fish-s1-cand-2': easy(4),
      'fish-s1-cand-3': easy(2),
      'fish-s2-cand-1': easy(2),
      'fish-s2-cand-2': easy(3),
      'fish-s4-cand-1': {jt: 'p1g0sm1', e: 4, k: 'dup'}
    }
  };
  const cur = {
    fish: {add: {'fish-s1-cand-3': 's1'}, ease: {'fish-s1-cand-3': 5}, seen: {'fish-s3-cand-1': 1}, out: {'fish-s3-cand-2': 'x'}}
  };
  const mem = {end: {s5: {at: '2026-11-01', room: {free: 2}}, s6: {at: '2026-10-01', room: {free: 2}}}};
  const w = (f, d) => fs.writeFileSync(path.join(dir, f), JSON.stringify(d));
  w('fish.json', fish);
  w('data/fish-cand.json', C);
  w('sug.json', sug);
  w('cur.json', cur);
  w('mem.json', mem);
  const args = ['fish.json', 'data/fish-cand.json', 'cur.json', 'sug.json', 'none.json', 'none.json', 'none.json', 'mem.json'];
  const flags = ['--fish', '--cand', '--cur', '--suggest', '--cache', '--photos', '--fbsrc', '--memory'];
  const argv = flags.flatMap((f, i) => [f, path.join(dir, args[i])]);
  const plan = (...a) =>
    JSON.parse(
      execFileSync('python3', ['tools/fetch_fish.py', ...argv, '--refill', '--plan', '--cap', '4', '--today', '2026-11-06', ...a], {
        cwd: ROOT,
        encoding: 'utf8'
      })
    );
  const P = plan();
  const pick = r => r && [r.room, r.parts, r.easy, r.unjudged];
  assert.ok(!P.short.s1, 'full, with 3 easy observations sure to come: not short');
  assert.deepStrictEqual(pick(P.short.s2), [0, {}, 0, 2]);
  assert.deepStrictEqual(P.at_cap, ['s2'], 'short of easy photos at the cap: the cap holds, nothing is fetched');
  assert.deepStrictEqual(pick(P.short.s3), [2, {free: 2}, 0, 2], 'what Pierre rejected or sent elsewhere frees room');
  assert.deepStrictEqual(pick(P.short.s4), [1, {free: 1}, 0, 3], 'what the pre-sort set aside for sure frees room');
  assert.deepStrictEqual(pick(P.short.s7), [4, {free: 4}, 0, 0]);
  // s5 was searched to the end 10 days ago: skipped; s6, 40 days ago: searched again (RECHECK_DAYS). The shortest first:
  // short of easy photos with nothing waiting for the judging pass (s7), then the largest share of the cap missing.
  assert.deepStrictEqual(P.skip, ['s5']);
  assert.deepStrictEqual(P.pick, ['s7', 's3', 's6', 's4']);
  assert.deepStrictEqual(plan('--max', '2').pick, ['s7', 's3'], 'at most --max species a run (rule C7)');
  assert.deepStrictEqual(plan('--today', '2026-12-01').skip, [], 'a month later every species is searched again');
  // A part of the room not searched to the end (a juvenile room opened since) is searched, whatever the memory says;
  // so is one whose room grew since its record, and a record without its room (tests/fishrefill.test.js).
  w('mem.json', {end: {s5: {at: '2026-11-01', room: {juvenile: 2}}}});
  assert.deepStrictEqual(plan().skip, []);
  w('mem.json', {end: {s5: {at: '2026-11-01', room: {free: 1}}}});
  assert.deepStrictEqual(plan().skip, []);
  w('mem.json', {end: {s5: {at: '2026-11-01', parts: ['free']}}});
  assert.deepStrictEqual(plan().skip, []);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8')), C, '--plan writes nothing');
  // python sure_add is exactly autosort.js treeSure's adds.
  const J0 = [
    null,
    easy(5),
    {jt: 'o1d3bs1', e: 1, k: 'alt'},
    {jt: 'p1g0sm1', e: 4, k: 'dup'},
    {jt: 'p1g0smx', e: 1, k: 'best'},
    {jt: 'p1g0sm1a', e: 3, k: 'best'},
    {jt: 'p1g0sm1', e: 4, k: 'best', u: ['code']},
    {jt: 'p1g0sm1', k: 'best'},
    {jt: 'bad', e: 3, k: 'best'}
  ];
  assert.deepStrictEqual(
    J(`print(json.dumps([sure_add(j) for j in json.loads(sys.argv[1])]))`, JSON.stringify(J0)),
    J0.map(j => !!treeSure(j) && treeSure(j).keep === 'add')
  );
  fs.rmSync(dir, {recursive: true, force: true});
});

test('refill (Q171) offline on a fixture cache: pages on while too few photos, never what Pierre rejected, excluded or sent elsewhere; the end remembered', () => {
  const dir = mkTmp('fishrefill2-');
  const fish = {
    species: [
      {id: 's1', name: 'Fishus fishii', inat: 501, circle: 1, present: {ph: true, near: true}},
      {id: 's2', name: 'Fishus vulgaris', inat: 502, circle: 1, present: {ph: true, near: true}}
    ],
    teach: [{id: 't1', name: 'Fishes', circle: 1, species: ['s1', 's2']}]
  };
  // s1 has 3 candidates: observation 10 rejected (seen), 20 excluded, 40 "Not this" (sent elsewhere); photo 300
  // (observation 30) excluded by its photo id though no longer a candidate. Cap 5: room 5.
  const rec = (sid, i) => ({f: `fish-${sid}-cand-${i * 10}`, o: `https://www.inaturalist.org/observations/${i}`});
  const C = {v: 1, cand: {s1: [rec('s1', 10), rec('s1', 20), rec('s1', 40)]}};
  const cur = {
    fish: {
      seen: {'fish-s1-cand-100': 1},
      exclude: {'fish-s1-cand-200': 'blurred', 'fish-s1-cand-300': 'excluded'},
      out: {'fish-s1-cand-400': 'x'}
    }
  };
  const w = (f, d) => fs.writeFileSync(path.join(dir, f), JSON.stringify(d));
  w('fish.json', fish);
  w('data/fish-cand.json', C);
  w('cur.json', cur);
  py(
    `${OBS}
d = sys.argv[1]
c = {}
def put(q, obs, total=None): c[API + q + '&fields=' + FIELDS] = {'total': len(obs) if total is None else total, 'results': obs}
Q = queries(501)
put(Q['own'], [])
# Newest first: the first page holds the rejected, excluded and "Not this" observations again, and 60 and 50; 8 in all
# in the search, so it reads on (id_below) while it has fewer usable photos than the room.
put(Q['dauin'], [ob(60), ob(50), ob(40), ob(30), ob(20), ob(10)], total=8)
put(Q['dauin'] + '&id_below=10', [ob(8), ob(7)])
for k in ('region', 'ph', 'world'):
    put(Q[k], [])
Q = queries(502)
put(Q['own'], [])
put(Q['dauin'], [ob(i) for i in range(100, 108)], total=300)  # enough on the first page
# Both species have no easy adult, so the refill takes the most-faved first and reads on (easy_need, select faves:
# tests/easyrefill.test.js, where a species not short of easy adults stops at the first page): the next page is empty.
put(Q['dauin'] + '&id_below=100', [])
for k in ('region', 'ph', 'world'):
    put(Q[k], [])
json.dump(c, open(d + '/cache.json', 'w'))`,
    dir
  );
  const args = ['fish.json', 'data/fish-cand.json', 'cur.json', 'none.json', 'cache.json', 'none.json', 'none.json', 'mem.json'];
  const flags = ['--fish', '--cand', '--cur', '--suggest', '--cache', '--photos', '--fbsrc', '--memory'];
  const argv = flags.flatMap((f, i) => [f, path.join(dir, args[i])]);
  const run = (...a) =>
    execFileSync('python3', ['tools/fetch_fish.py', ...argv, '--refill', '--cap', '5', '--today', '2026-11-06', ...a], {
      cwd: ROOT,
      encoding: 'utf8'
    });
  run('--offline');
  const got = JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8')).cand;
  const ids = L => L.map(p => p.o.split('/').pop());
  assert.deepStrictEqual(ids(got.s1).slice(0, 3), ['10', '20', '40'], 'the decided candidates stay, once each');
  assert.deepStrictEqual(ids(got.s1).slice(3).sort(), ['50', '60', '7', '8'], 'never what Pierre rejected, excluded or sent elsewhere');
  assert.strictEqual(got.s2.length, 5, 'filled to its cap from the first page');
  // s1 is still short (room 1) and its searches were read to the end: searched to the end today; s2 is full.
  const M = JSON.parse(fs.readFileSync(path.join(dir, 'mem.json'), 'utf8'));
  // The record keeps the cap it was made under: a cap raised later (family_cap) opens it again.
  assert.deepStrictEqual(M.end, {s1: {at: '2026-11-06', room: {free: 1}, cap: 5}});
  assert.ok(M._doc);
  const P = JSON.parse(run('--plan'));
  assert.deepStrictEqual([P.pick, P.skip], [[], ['s1']], 'no iNaturalist request for it until the re-check');
  assert.deepStrictEqual(JSON.parse(run('--plan', '--today', '2026-12-06')).pick, ['s1']);
  // A rerun asks nothing more: nothing short but s1, which is skipped.
  run('--offline');
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'data/fish-cand.json'), 'utf8')).cand, got);
  // Per part of the room: a phase still open whose searches were read to the end is searched to the end, with its room
  // left; one still filling (its searches had more) is not, even when it got nothing; a part filled is not either.
  const ex = (end, padd) =>
    `exhausted({'free': 0, 'rooms': {'juvenile': 4, 'intermediate': 2}, 'add': {'ph': 2 + ${padd}}, 'phase_add': {'juvenile': ${padd}}, 'end': ${end}})`;
  assert.deepStrictEqual(
    J(
      `print(json.dumps([${ex("{'free': False, 'juvenile': True}", 3)}, ${ex("{'free': False, 'juvenile': False}", 3)}, ${ex("{'free': False, 'juvenile': False}", 0)}, ${ex("{'free': True, 'juvenile': True}", 4)}]))`
    ),
    [{juvenile: 1}, {}, {}, {}]
  );
  fs.rmSync(dir, {recursive: true, force: true});
});

// Sheet-only photos (tools/fish_photos.py sheet_ok, sheet_pick, sheet_photo): a sheet photo passes every game photo
// rule (licence CC0 / CC BY / CC BY-NC or Pierre's own; Research Grade or Pierre's own identified to the species; the
// Indo-West Pacific box; never captive or Dead), checked on the observation that holds it; the cover first, then the
// taxon's photos, then the observations.
test('sheet-only photos: the game photo rules on the observation; the cover first, then the taxon photos, then observations', () => {
  const out = execFileSync(
    'python3',
    [
      '-c',
      `import sys, json; sys.path.insert(0, 'tools')
from fish_photos import sheet_ok, sheet_pick, sheet_photo
ph = lambda i, lic='cc-by-nc': {'id': i, 'license_code': lic, 'attribution': f'(c) u{i}', 'url': f'https://inaturalist-open-data.s3.amazonaws.com/photos/{i}/square.jpg', 'original_dimensions': {'width': 4, 'height': 3}}
def ob(i, *P, g='research', ll='4.6,118.86', u='x', tx=5, rk='species', cap=False, an=(), t='Fishus a'):
    return {'id': i, 'quality_grade': g, 'taxon': {'id': tx, 'name': t, 'rank': rk}, 'location': ll, 'place_ids': [], 'captive': cap,
            'annotations': [{'controlled_attribute_id': a, 'controlled_value_id': b, 'vote_score': 1} for a, b in an], 'user': {'login': u}, 'photos': list(P)}
ok = lambda p, o: sheet_ok(p, o, 5)
rules = [
  ok(ph(1), ob(10, ph(1))),                          # Research Grade, CC BY-NC, Sabah
  ok(ph(1), ob(10, ph(1), ll='3.98,72.78')),         # the Maldives: outside the Indo-West Pacific box
  ok(ph(1), ob(10, ph(1), ll='26.99,33.91')),        # the Red Sea
  ok(ph(1), ob(10, ph(1), ll=None)),                 # no coordinates
  ok(ph(1), ob(10, ph(1), g='needs_id')),            # Needs ID
  ok(ph(1, None), ob(10, ph(1, None), g='needs_id', u='ppericard')),  # Pierre's own: any licence, Needs ID at the species
  ok(ph(1), ob(10, ph(1), g='needs_id', u='ppericard', rk='genus', tx=4)),  # Pierre's own at the genus: no
  ok(ph(1, 'cc-by-nc-sa'), ob(10, ph(1, 'cc-by-nc-sa'))),  # share-alike
  ok(ph(1, 'cc-by-nd'), ob(10, ph(1, 'cc-by-nd'))),  # ND
  ok(ph(1), ob(10, ph(1), cap=True)),                # captive
  ok(ph(1), ob(10, ph(1), an=[(17, 19)])),           # annotated Dead
  ok(ph(1), ob(10, ph(1), tx=6)),                    # another species
  ok(ph(1), None),                                   # no observation found for the photo
]
pick = lambda t, O: (lambda r: r and [r[0]['id'], r[1]['id'], r[2]])(sheet_pick(t, O))
picks = [
  pick({'id': 5, 'default_photo': ph(1), 'taxon_photos': [{'photo': ph(2)}]}, [ob(10, ph(1)), ob(11, ph(2))]),
  pick({'id': 5, 'default_photo': ph(1), 'taxon_photos': [{'photo': ph(2)}]}, [ob(10, ph(1), ll='3.98,72.78'), ob(11, ph(2))]),
  pick({'id': 5, 'default_photo': ph(1)}, [ob(10, ph(1), g='needs_id'), ob(12, ph(3, 'cc-by-nd'), ph(4, 'cc0')), ob(13, ph(5), u='ppericard')]),
  pick({'id': 5, 'default_photo': ph(1, 'cc-by-sa')}, [ob(10, ph(1, 'cc-by-sa')), ob(11, ph(2), ll='26.99,33.91')]),
]
s = {'id': 's105', 'name': 'Fishus b', 'now': 'Fishus a'}
p = sheet_photo(s, {'id': 5, 'name': 'Fishus a', 'default_photo': ph(7)}, [ob(12, ph(7))], {'Fishus a', 'Fishus b'})
print(json.dumps([rules, picks, p]))`
    ],
    {cwd: ROOT, encoding: 'utf8'}
  );
  const [rules, picks, p] = JSON.parse(out);
  assert.deepStrictEqual(rules, [true, false, false, false, false, true, false, false, false, false, false, false, false]);
  assert.deepStrictEqual(picks[0], [1, 10, 'cover'], 'the cover when it passes the rules');
  assert.deepStrictEqual(picks[1], [2, 11, 'taxon'], 'a cover from outside the box: the next taxon photo that passes');
  assert.deepStrictEqual(
    picks[2],
    [4, 12, 'obs'],
    'then the observations in iNaturalist’s order, Pierre’s own with no priority (2026-11-06)'
  );
  assert.strictEqual(picks[3], null, 'nothing passes: no photo');
  assert.strictEqual(p.use, 'ref');
  assert.strictEqual(p.f, 'fi7');
  assert.strictEqual(p.o, 'https://www.inaturalist.org/observations/12');
  assert.match(p.src, /\/photos\/7\/original\.jpg$/);
  assert.strictEqual(p.note, 'Filed under Fishus a on iNaturalist, which lumps the two species (as WoRMS does).');
});

// A rerun of tools/fish_photos.py keeps a sheet-only photo the Candidate photos workflow already put on R2 (no r, its
// shape measured) instead of making it remote again; a photo it finds anew comes remote (r: 1) until the next run.
test('fish_photos.py keep_done: a sheet photo already on R2 stays as it is, a new one comes remote', () => {
  const out = execFileSync(
    'python3',
    [
      '-c',
      `import sys, json; sys.path.insert(0, 'tools')
import fish_photos as fp
done = {'f': 'fi7', 'src': 'https://inaturalist-open-data.s3.amazonaws.com/photos/7/original.jpg', 'ar': 1.5, 'use': 'ref'}
new = {'s1': [{**done, 'r': 1, 'ar': 1.333}], 's2': [{'f': 'fi8', 'src': 'https://inaturalist-open-data.s3.amazonaws.com/photos/8/original.jpg', 'r': 1}]}
print(json.dumps(fp.keep_done(new, {'s1': [done]})))`
    ],
    {cwd: ROOT, encoding: 'utf8'}
  );
  const got = JSON.parse(out);
  assert.deepStrictEqual(got.s1, [
    {f: 'fi7', src: 'https://inaturalist-open-data.s3.amazonaws.com/photos/7/original.jpg', ar: 1.5, use: 'ref'}
  ]);
  assert.strictEqual(got.s2[0].r, 1);
});

// The refill counts the photos in play (fish-game.json): its very easy photos and the phases their judged tags record;
// fish-photos.json's first photos are the same records (counted once) and its sheet photos count too; a record's ph
// (maybe its source's label) is left to the source's own thresholds.
test('fetch_fish.py game_photos: the photos in play and the sheet photos, each once, without ph', () => {
  const g = {f: 'fish-s1-cand-1', sp: 's1', e: 5, jt: 'p1g0sl1j', ph: 'male', o: 'o1'},
    fp = {photos: {t1: [g]}, sheet: {s2: [{f: 'fi9', sp: 's2'}]}},
    gm = {photos: {t1: [g, {f: 'fi3', sp: 's1', e: 2}]}};
  const got = J(`print(json.dumps(game_photos(json.loads(sys.argv[1]), json.loads(sys.argv[2]))))`, JSON.stringify(fp), JSON.stringify(gm));
  assert.deepStrictEqual(Object.keys(got).sort(), ['s1', 's2']);
  assert.deepStrictEqual(
    got.s1.map(p => p.f),
    ['fish-s1-cand-1', 'fi3']
  );
  assert.ok(!('ph' in got.s1[0]) && got.s1[0].jt === g.jt);
});

test("fetch_fish.py --refill offline: a full species is not refilled but takes Pierre's own observations (REE-252); a rerun adds nothing", () => {
  const dir = mkTmp('fishrefillown-');
  const fish = {
    species: [
      {id: 's1', name: 'Fishus fishii', inat: 501, circle: 1, present: {ph: true, near: true}},
      {id: 's2', name: 'Fishus vulgaris', inat: 502, circle: 1, present: {ph: true, near: true}}
    ],
    teach: [{id: 't1', name: 'Fishes', circle: 1, species: ['s1', 's2']}]
  };
  const rec = (sid, i) => ({
    f: `fish-${sid}-cand-${i * 10}`,
    a: '(c) u',
    lic: 'cc-by',
    o: `https://www.inaturalist.org/observations/${i}`,
    t: 'Fishus fishii',
    own: false,
    loc: 'dauin',
    src: 'x',
    r: 1
  });
  // Both species hold 5 candidates, their cap (5): no room, so the refill picks neither.
  const w = (f, d) => fs.writeFileSync(path.join(dir, f), JSON.stringify(d));
  w('fish.json', fish);
  w('data/fish-cand.json', {v: 1, cand: {s1: [1, 2, 3, 4, 5].map(i => rec('s1', i)), s2: [6, 7, 8, 9, 10].map(i => rec('s2', i))}});
  py(
    `${OBS}
d = sys.argv[1]
c = {}
def put(q, obs): c[API + q + '&fields=' + FIELDS] = {'total': len(obs), 'results': obs}
# His: two photos on s1 and a Needs ID one (no licence) on s2; no general search is cached: a full species asks none.
put(queries(501)['own'], [ob(91, u='ppericard', n=2)])
put(queries(502)['own'], [ob(92, u='ppericard', g='needs_id', lic=None)])
json.dump(c, open(d + '/cache.json', 'w'))`,
    dir
  );
  const at = x => path.join(dir, x);
  const flags = ['--fish', '--cand', '--cur', '--suggest', '--cache', '--photos', '--fbsrc', '--memory'];
  const files = ['fish.json', 'data/fish-cand.json', 'cur.json', 'none.json', 'cache.json', 'none.json', 'none.json', 'mem.json'];
  const argv = flags.flatMap((f, i) => [f, at(files[i])]);
  const run = () =>
    execFileSync('python3', ['tools/fetch_fish.py', ...argv, '--refill', '--cap', '5', '--today', '2026-11-06', '--offline'], {
      cwd: ROOT,
      encoding: 'utf8'
    });
  const log = run();
  const got = JSON.parse(fs.readFileSync(at('data/fish-cand.json'), 'utf8')).cand;
  const ids = L => L.map(p => +p.o.split('/').pop());
  assert.deepStrictEqual(ids(got.s1).slice(5), [91, 91], 'his two photos, on a full species');
  assert.deepStrictEqual(ids(got.s2).slice(5), [92], 'his Needs ID one, with no licence');
  assert.strictEqual(got.s2[5].ni, 1);
  assert.match(log, /refill: 2 short species .* 0 refilled now/, 'no room, so neither is refilled (both are short of easy adults only)');
  const before = fs.readFileSync(at('data/fish-cand.json'), 'utf8');
  run();
  assert.strictEqual(fs.readFileSync(at('data/fish-cand.json'), 'utf8'), before, 'a rerun adds nothing');
  fs.rmSync(dir, {recursive: true, force: true});
});

test("select: Pierre's own observations come in whatever the room, every photo, at no cost to the room (REE-252, REE-412)", () => {
  const out = J(`${OBS}
it = lambda *a, **k: usable_obs(ob(*a, **k), set(), set())
mk = lambda: {'ph': [it(1, 'cc-by'), it(2, 'cc0'), it(3, 'cc-by', u='ppericard', n=4), it(4, 'cc-by-nc', u='ppericard', g='needs_id', n=2)]}
r = lambda room, **k: [[o['id'], len(o['P']), o['cost']] for o in select(mk(), room, {}, None, photos=True, **k)]
n = Counter()
select(mk(), 5, {}, n, photos=True)
print(json.dumps([r(0), r(1), r(5), r(0, own_only=True), r(5, own_only=True), r(0.5), n['u', 'ppericard']]))`);
  // His two observations (4 photos, 2 photos) are taken whole at any room, a bonus outside every cap (REE-412): they
  // cost nothing, so the others fill the room as if his were not there (room 1: one other; room 5: both others).
  const mine = L => L.filter(([id]) => id >= 3).sort((a, b) => a[0] - b[0]);
  const his = [
    [3, 4, 0],
    [4, 2, 0]
  ];
  assert.deepStrictEqual(mine(out[0]), his);
  assert.strictEqual(out[0].length, 2, 'room 0: his only');
  assert.deepStrictEqual(mine(out[1]), his);
  assert.strictEqual(out[1].length, 3, 'room 1: one other observation, as without his');
  assert.deepStrictEqual(mine(out[2]), his);
  assert.strictEqual(out[2].length, 4, 'room 5: both others');
  assert.strictEqual(out[6], 0, 'his observer counts in no variety');
  assert.deepStrictEqual(mine(out[3]), his, 'own_only: his, nothing else');
  assert.strictEqual(out[3].length, 2);
  assert.deepStrictEqual(mine(out[4]), his);
  assert.strictEqual(out[4].length, 2);
  assert.deepStrictEqual(mine(out[5]), his, 'a half photo of room: his are never cut to it');
  assert.strictEqual(out[5].length, 2);
});

test("fetch_fish.py offline, a full species: Pierre's own observations come in whole, no one else's; --own asks his search only; a rerun adds nothing (REE-252)", () => {
  const dir = mkTmp('fishown-');
  const fish = {
    species: [
      {id: 's1', name: 'Fishus fishii', inat: 501, circle: 1, present: {ph: true}},
      {id: 's2', name: 'Fishus rarus', inat: 502, circle: 1, present: {ph: true}}
    ],
    teach: [{id: 't1', name: 'Fishes', circle: 1, species: ['s1', 's2']}]
  };
  const rec = (sid, i) => ({
    f: `fish-${sid}-cand-${i * 10}`,
    a: '(c) u',
    lic: 'cc-by',
    o: `https://www.inaturalist.org/observations/${i}`,
    t: 'Fishus fishii',
    own: false,
    loc: 'dauin',
    src: 'x',
    r: 1
  });
  // s1 holds 3 candidates, its cap (3): no room. s2 is empty.
  fs.writeFileSync(path.join(dir, 'fish.json'), JSON.stringify(fish));
  fs.writeFileSync(path.join(dir, 'data/fish-cand.json'), JSON.stringify({v: 1, cand: {s1: [1, 2, 3].map(i => rec('s1', i))}}));
  py(
    `${OBS}
d = sys.argv[1]
c = {}
def put(q, obs): c[API + q + '&fields=' + FIELDS] = {'total': len(obs), 'results': obs}
P = 'ppericard'
Q = queries(501)
# His: an observation of 4 photos, a Needs ID one, one without a licence, one at the genus (not a species photo: left out).
put(Q['own'], [ob(91, u=P, n=4), ob(92, u=P, g='needs_id'), ob(93, u=P, lic=None), ob(94, u=P, g='needs_id', rk='genus')])
c2 = dict(c)
# The general searches, for the normal run only: a full species must not take from them.
for k in ('dauin', 'region', 'ph', 'world'):
    c2[API + Q[k] + '&fields=' + FIELDS] = {'total': 2, 'results': [ob(60), ob(61)]}
Q = queries(502)
put(Q['own'], [])
c2[API + Q['own'] + '&fields=' + FIELDS] = {'total': 1, 'results': [ob(95, u=P, n=2)]}
for k in ('dauin', 'region', 'ph', 'world'):
    c2[API + Q[k] + '&fields=' + FIELDS] = {'total': 4, 'results': [ob(70), ob(71), ob(72), ob(73)]}
json.dump(c, open(d + '/own.json', 'w'))
json.dump(c2, open(d + '/cache.json', 'w'))`,
    dir
  );
  const at = x => path.join(dir, x),
    base = [
      '--fish',
      at('fish.json'),
      '--cand',
      at('data/fish-cand.json'),
      '--cur',
      at('none.json'),
      '--suggest',
      at('none.json'),
      '--cap',
      '3'
    ];
  const run = (cache, ...a) =>
    execFileSync('python3', ['tools/fetch_fish.py', ...base, '--cache', at(cache), ...a], {cwd: ROOT, encoding: 'utf8'});
  const cands = () => JSON.parse(fs.readFileSync(at('data/fish-cand.json'), 'utf8')).cand,
    obsOf = L => L.map(p => +p.o.split('/').pop());
  // --own: the cache holds the own searches only (a general search of either species would stop --offline).
  run('own.json', '--offline', '--own');
  let C = cands();
  assert.deepStrictEqual(
    obsOf(C.s1).slice(3).sort(),
    [91, 91, 91, 91, 92, 93],
    'the full list takes his, every photo: 4 + 1 + 1, the genus-level one left out'
  );
  assert.ok(!C.s2, 'a species with nothing of his gets nothing from a run of his alone');
  const by = Object.fromEntries(C.s1.slice(3).map(p => [p.f, p]));
  assert.strictEqual(by['fish-s1-cand-920'].ni, 1, 'his Needs ID observation is marked');
  assert.strictEqual(by['fish-s1-cand-930'].lic, 'own', 'his photo without a licence is taken');
  // A normal run: the full species takes none of the others; the one with room takes his 2 photos, then its whole room
  // (3) from the others, as if his were not there (a bonus outside every cap, REE-412).
  run('cache.json', '--offline');
  C = cands();
  assert.strictEqual(C.s1.length, 3 + 6, 's1: nothing more than his');
  assert.deepStrictEqual(obsOf(C.s2).slice(0, 2), [95, 95], 'his first');
  assert.strictEqual(obsOf(C.s2).length, 2 + 3, 'then the whole room: his take none of it');
  // A rerun adds nothing.
  const before = JSON.stringify(C);
  run('cache.json', '--offline');
  run('cache.json', '--offline', '--own');
  assert.strictEqual(JSON.stringify(cands()), before);
  fs.rmSync(dir, {recursive: true, force: true});
});

// A temporary tree as the repository has it: the tools' and the admin's data live in data/.
function mkTmp(prefix) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(d, 'data'));
  return d;
}
