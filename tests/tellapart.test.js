require('./slot.js').testGuard();
// The tell-apart lines of the coral slate pairs and the sea slugs' declared genus pairs
// (docs/decisions/2026-11-18-tellapart-lines.md): written in tools/coral_apart.json (laid on
// data.json ap, apsrc by tools/apply_coral_apart.py) and tools/seaslug_cues.json apart (laid on seaslug.json genera apart,
// apsrc by tools/seaslug_cues.py, read by app.js treeGenera), they reach the feedback sheet's one decisive line through
// quiz.js pairLine and pairText, read here from the real files.
// node --test tests/tellapart.test.js
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  {spawnSync} = require('child_process'),
  block = require('./block.js'),
  C = require('../core.js');
const ROOT = path.join(__dirname, '..'),
  TOOLS = path.join(ROOT, 'tools'),
  src = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  json = f => JSON.parse(src(f)),
  plain = x => JSON.parse(JSON.stringify(x));

// quiz.js pairLine, pairText and fbLine over a GX of the caller's (the markup helpers made plain)
function pairs(GX) {
  const ctx = {
    GX,
    uname: n => n,
    glossAll: L => L,
    tipsLabel: g => g.tl || 'ID tips (IMR)',
    ORG: C.ORG,
    esc: s => String(s)
  };
  vm.createContext(ctx);
  vm.runInContext(
    block(src('quiz.js'), 'function pairLine(', "// The feedback sheet's own tally", {file: 'quiz.js'}) +
      '\nthis.M = {pairLine, pairText, fbLine};',
    ctx
  );
  return ctx.M;
}

// The corals: data.json as the app reads it (app.js GX: gen, then x.gen, where Millepora sits).
const D = json('data.json'),
  A = json('tools/coral_apart.json'),
  coral = pairs(n => D.gen[n] || D.x.gen[n]);

test('data.json ap and apsrc are as tools/coral_apart.json gives them (python3 tools/apply_coral_apart.py --check)', () => {
  const r = spawnSync('python3', [path.join(TOOLS, 'apply_coral_apart.py'), '--check'], {encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stderr || r.stdout);
});

test('a coral mix-up reads both halves, the unit shown first, with the IMR lecture and Coral Finder sources', () => {
  assert.deepStrictEqual(plain(coral.pairText('coral:genus:Ctenactis', 'coral:genus:Herpolitha')), {
    t:
      'Ctenactis: one long mouth furrow, no mouths outside it; big saw-like teeth · Herpolitha: a furrow the whole length ' +
      'plus extra mouths scattered around',
    s: 'IMR Lecture 6, slide 52; Coral Finder, p. 65; IMR Lecture 6, slide 54'
  });
  // the other way round: the shown unit first
  assert.ok(coral.pairText('coral:genus:Herpolitha', 'coral:genus:Ctenactis').t.startsWith('Herpolitha: '));
  // Millepora, the slate genus kept in x.gen, has its line too
  assert.ok(coral.pairText('coral:genus:Millepora', 'coral:genus:Porites').t.startsWith('Millepora: smooth, pores barely visible'));
  // a starred genus's side cites the Corals of the World page read for it
  assert.match(
    coral.pairLine('coral:genus:Herpolitha', 'coral:genus:Halomitra').s,
    /^Corals of the World \(Veron et al\.\), Halomitra pileus factsheet/
  );
});

test('a mix-up with a bonus genus in a game reads its line too, the bonus genus with its Coral Finder page', () => {
  assert.ok(C.gameOf(D).includes('coral:genus:Pleuractis'));
  assert.deepStrictEqual(plain(coral.pairText('coral:genus:Pleuractis', 'coral:genus:Lobactis')), {
    t: 'Pleuractis: wavy septa, small teeth; less prominent tentacular lobes · Lobactis: tall tentacular lobes, often green, blue or white',
    s: 'Coral Finder, p. 64; IMR Lecture 6, slide 53'
  });
});

test('every declared coral pair (slate, bonus and Key-only genera) has a line or a reason in none; the lines are ours, never labelled IMR alone', () => {
  const slate = C.slateOf(D),
    G = n => D.gen[n] || D.x.gen[n],
    all = [...new Set([...Object.keys(D.gen), ...Object.keys(D.x.gen)])],
    pairsOf = L => {
      const seen = new Set();
      L.forEach(a => (G(a).look || []).filter(b => L.includes(b) && b !== a).forEach(b => seen.add([a, b].sort().join('|'))));
      return [...seen].sort();
    },
    // tools/coral_apart.json names its genera; the data holds their unit ids
    up = k =>
      k
        .split('|')
        .map(n => `coral:genus:${n}`)
        .join('|'),
    keys = [...Object.keys(A.pairs), ...Object.keys(A.none)].map(up).sort();
  assert.deepStrictEqual(pairsOf(all), keys);
  // the slate's 59 pairs, all among them, and the 25 with a bonus or Key-only genus (docs/decisions/2026-11-20-tellapart-bonus-pairs.md)
  assert.strictEqual(pairsOf(slate).length, 59);
  assert.ok(pairsOf(slate).every(k => keys.includes(k)));
  assert.strictEqual(keys.length, 84);
  assert.ok(Object.keys(A.pairs).length >= 50, `${Object.keys(A.pairs).length} pairs with a line`);
  Object.keys(A.pairs).forEach(k => {
    const [a, b] = up(k).split('|'),
      P = coral.pairText(a, b);
    assert.ok(P, k);
    for (const x of Object.keys(A.pairs[k])) assert.ok(P.t.includes(`${x}: ${A.pairs[k][x][0]}`), k);
    // the record's own IMR lines (lk) are said "IMR"; ours name their source in full
    assert.ok(P.s && P.s !== 'IMR' && !/^IMR(;|$)/.test(P.s), `${k}: ${P.s}`);
    assert.strictEqual(G(a).lk, undefined, `${a}: no lk on a coral record (the IMR label would be wrong)`);
  });
  // a pair left without a line: no line, so the sheet falls back to the first ID tip (quiz.js fbLine)
  Object.keys(A.none).forEach(k => assert.strictEqual(coral.pairText(...up(k).split('|')), null, k));
});

// The sea slugs: app.js treeGenera on the real tree, as tests/seaslug-looks.test.js builds it.
const F = json('seaslug.json'),
  S = json('tools/seaslug_cues.json'),
  SEA = C.subjectOf('seaslug'),
  GM = C.treeGameRead(json('seaslug-game.json')),
  ctx = {
    easyCover: C.easyCover,
    treeScoreTree: C.treeScoreTree,
    treeSpUnits: C.treeSpUnits,
    treeGenSets: C.treeGenSets,
    rankWeights: C.rankWeights,
    ORG: C.ORG
  };
vm.createContext(ctx);
vm.runInContext(
  block(src('app.js'), 'function treeGenera(X, F) {', '\n}\n', {through: 1, file: 'app.js'}) + '\nthis.treeGenera = treeGenera;',
  ctx
);
const X = C.treeGen(F, C.treePhotos({}, GM.photos, C.treeCur(SEA, json('curation.json'))), undefined, C.unitRankOf(SEA));
ctx.treeGenera(X, F);
const slug = pairs(n => X.gen[n]);

test('a sea slug mix-up reads the declared pair line from the built genera, with its sources', () => {
  const P = slug.pairText('g:Hypselodoris', 'g:Goniobranchus');
  assert.strictEqual(
    P.t,
    'Hypselodoris: a tall body, the mantle barely overhanging it, as H. tryoni · Goniobranchus: a broad mantle that overhangs the body widely, as G. kuniei'
  );
  assert.match(P.s, /^Sea Slug Forum, Rudman 1999, Risbecia tryoni fact sheet/);
  // one side only: the Hexabranchus line, whichever genus was shown
  assert.strictEqual(
    slug.pairText('g:Hypselodoris', 'g:Hexabranchus').t,
    'Hexabranchus: gills set one by one into the back, with no pocket to pull them into'
  );
  assert.strictEqual(slug.pairText('g:Hexabranchus', 'g:Thorunna').t, slug.pairText('g:Thorunna', 'g:Hexabranchus').t);
  // a pair left without a line
  Object.keys(S.apartNone).forEach(k => assert.strictEqual(slug.pairText(...k.split('|').map(n => 'g:' + n)), null, k));
});

test('the sheet line (quiz.js fbLine): a miss says the pair; a right answer only a pair with a half on the unit shown', () => {
  // the text of the line without its tags (a split, not a regex: CodeQL flags tag-stripping regexes)
  const words = h =>
    h
      .split('<')
      .map((p, i) => (i ? p.slice(p.indexOf('>') + 1) : p))
      .join('');
  // a miss: the one-sided line, whichever genus was shown
  assert.match(words(slug.fbLine('g:Hypselodoris', 'g:Hexabranchus', false)), /^Hexabranchus: gills set one by one/);
  // right on Hexabranchus beside a Hypselodoris choice: its own half
  assert.match(
    words(slug.fbLine('g:Hexabranchus', 'g:Hexabranchus', true, ['g:Hypselodoris', 'g:Hexabranchus'])),
    /^Hexabranchus: gills set/
  );
  // right on Hypselodoris beside a Hexabranchus choice: no half on Hypselodoris, so its own first mark
  const own = words(slug.fbLine('g:Hypselodoris', 'g:Hypselodoris', true, ['g:Hexabranchus', 'g:Hypselodoris']));
  assert.ok(own.startsWith(`g:Hypselodoris: ${X.gen['g:Hypselodoris'].qt[0]}`), own);
  // a coral right answer beside its look-alike: both halves, the genus shown first
  assert.match(
    words(coral.fbLine('coral:genus:Leptoria', 'coral:genus:Leptoria', true, ['coral:genus:Platygyra', 'coral:genus:Leptoria'])),
    /^Leptoria: equal, zipper-like septa/
  );
});

test('every declared sea slug genus pair has a line or a reason; a record carries no line for a pair it does not declare', () => {
  const decl = new Set();
  F.genera.forEach(g =>
    (g.look || []).forEach(o =>
      decl.add(
        [g.id, o]
          .map(x => x.slice(2))
          .sort()
          .join('|')
      )
    )
  );
  assert.deepStrictEqual([...decl].sort(), [...Object.keys(S.apart), ...Object.keys(S.apartNone)].sort());
  F.genera.forEach(g => Object.keys(g.apart || {}).forEach(o => assert.ok((g.look || []).includes(o), `${g.id} has a line for ${o}`)));
});

test('tools/seaslug_cues.py apart_of refuses a pair not declared, a number, a species out of the game, a side not in the pair', () => {
  const run = apart => {
    const code = [
      'import json, sys',
      `sys.path.insert(0, ${JSON.stringify(TOOLS)})`,
      'import seaslug_cues as c',
      "gens = {'g:Aa': {'name': 'Aa', 'look': ['g:Bb']}, 'g:Bb': {'name': 'Bb', 'look': ['g:Aa']}, 'g:Cc': {'name': 'Cc'}}",
      "src = {'s': {'t': 'A made-up guide', 'u': 'https://example.org/g'}}",
      'try:',
      `    c.apart_of(json.loads(${JSON.stringify(JSON.stringify(apart))}), gens, src, set(), {'g:Aa': ['Aa one']})`,
      "    print(json.dumps({'ok': gens['g:Bb'].get('apart'), 'src': gens['g:Bb'].get('apsrc')}))",
      'except SystemExit as e:',
      "    print(json.dumps({'err': str(e)}))"
    ].join('\n');
    const r = spawnSync('python3', ['-c', code], {encoding: 'utf8'});
    assert.strictEqual(r.status, 0, r.stderr);
    return JSON.parse(r.stdout.trim().split('\n').pop());
  };
  assert.deepStrictEqual(run({'Aa|Bb': {Aa: ['Pale tips, as A. one', [['s', 'p. 1']]]}}), {
    ok: {'g:Aa': 'Aa: Pale tips, as A. one'},
    src: {'g:Aa': [{t: 'A made-up guide, p. 1', u: 'https://example.org/g'}]}
  });
  assert.match(run({'Aa|Cc': {Aa: ['Pale tips', [['s', 'p. 1']]]}}).err, /not a declared genus pair/);
  assert.match(run({'Aa|Bb': {Aa: ['Two pale tips, 3 rings', [['s', 'p. 1']]]}}).err, /number/);
  assert.match(run({'Aa|Bb': {Aa: ['Pale tips, as A. two', [['s', 'p. 1']]]}}).err, /rule C6/);
  assert.match(run({'Aa|Bb': {Cc: ['Pale tips', [['s', 'p. 1']]]}}).err, /one or both of its genera/);
  assert.match(run({'Aa|Bb': {Aa: ['Pale tips', []]}}).err, /no source/);
});
