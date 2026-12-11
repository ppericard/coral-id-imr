require('./slot.js').testGuard();
// Photo stats › Overview on the fish side (fish admin at parity): one page for every subject (admin.js renderPstats,
// pstatsHtml), each subject's numbers in one shape (pstatsCoral, pstatsFish); the fish answers per photo from the answer
// log alone, as By difficulty and Health count them, a photo under its candidate id and its game id counted once
// (answersBy over photoAnswers, by core.js treePid); the page among the fish admin's pages (its photo
// difficulty is Photo stats › Difficulty, tests/ownstats.test.js).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block');
const C = require('../core.js');
const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const run = code => {
  const src = read('admin.js'),
    ctx = {treePid: C.treePid};
  vm.runInNewContext(
    [
      block(src, 'function photoAnswers(R, known) {', '\n}\n', {file: 'admin.js', through: true}),
      block(src, 'function answersBy(PH, key) {', '\n}\n', {file: 'admin.js', through: true}),
      block(src, 'const PSTATS_BANDS = [', '.length]);\n', {file: 'admin.js', through: true}),
      code
    ].join('\n'),
    ctx
  );
  return JSON.parse(JSON.stringify(ctx.r));
};

test('answersBy: a fish photo answered under its candidate id and its game id is one photo, its players merged', () => {
  // rows [player, time, unit, answered, right, mode, photos]
  const R = [
    ['a', 1, 'f:Damselfishes', 'f:Damselfishes', 1, 'quiz', 'fi123'],
    ['b', 2, 'f:Damselfishes', 'f:Wrasses', 0, 'quiz', 'fish-s084-cand-123'],
    ['a', 3, 'g:Chromis', 'g:Chromis', 0, 'quiz', 'fish-s084-cand-123 fi9'],
    ['c', 4, 'f:Wrasses', 'f:Wrasses', 1, 'quiz', 'fbNevio_u0']
  ];
  const r = run(`this.r = answersBy(photoAnswers(${JSON.stringify(R)}), treePid);`);
  assert.deepStrictEqual(Object.keys(r).sort(), ['bNevio_u0', 'i123', 'i9']);
  assert.deepStrictEqual(r.i123, {n: 3, ok: 1, by: {a: [2, 1], b: [1, 0]}});
  assert.deepStrictEqual(r.i9, {n: 1, ok: 0, by: {a: [1, 0]}});
  assert.deepStrictEqual(r.bNevio_u0, {n: 1, ok: 1, by: {c: [1, 1]}});
  assert.deepStrictEqual(run('this.r = answersBy(null, treePid);'), {});
});

test('pstatsBands: every photo in one band of answers, none included', () => {
  const r = run('this.r = pstatsBands([0, 0, 1, 2, 3, 9, 10, 29, 30, 120]);');
  assert.deepStrictEqual(r, [
    ['None', 2],
    ['1–2', 2],
    ['3–9', 2],
    ['10–29', 2],
    ['30+', 2]
  ]);
});

test('pstatsOf: one builder, the same numbers for a flat subject and a tree subject, one row per other rank of the tree', () => {
  const code = block(read('admin.js'), 'function pstatsOf(S, here) {', '\n}\n', {file: 'admin.js', through: true}),
    ans = {ready: () => true, bad: () => '', of: () => ({n: x => x.p.n, miss: x => x.p.n > 4, answered: 'a', flag: {t: 'F'}})},
    build = (S, T) => {
      const ctx = {
        S,
        T,
        $v: {},
        render() {},
        PSTATS_ANS: {rated: ans, log: ans},
        PSTATS_DATA: {flat: {ready: () => true, read: () => T}, tree: {ready: () => true, read: () => T}},
        treeShape: s => (s.flat ? 'flat' : 'tree'),
        ranksOf: s => s.ranks,
        unitRankOf: s => s.unitRank,
        subjWords: s => ({one: s.one, many: s.many, obs: s.admin.obs}),
        origin: p => p.o,
        distOf: C.distOf,
        RATE: {MIN: 3}
      };
      vm.runInNewContext(`${code}\nthis.M = pstatsOf(S, () => true);`, ctx);
      return JSON.parse(JSON.stringify(ctx.M));
    },
    adm = {
      obs: 'Observations',
      origins: [
        ['own', 'Pierre'],
        ['imr', 'IMR']
      ]
    },
    unit = (id, k, o = {}) => ({id, name: id, k, obs: k, html: id, ...o}),
    ph = (o, n) => ({o, n});
  // a flat subject with one rank (the corals): no other rank, a card for its views, a unit without a view counted apart
  const flat = build(
    {
      flat: true,
      offsets: true,
      one: 'genus',
      many: 'genera',
      admin: adm,
      ranks: ['genus'],
      unitRank: 'genus',
      views: [
        ['wide', 'Colony'],
        ['medium', 'Close-up']
      ]
    },
    {
      play: [
        {p: ph('own', 3), u: 'A', v: 'wide'},
        {p: ph('own', 0), u: 'A', v: 'medium'},
        {p: ph('imr', 5), u: 'B', v: 'wide'}
      ],
      units: [unit('A', 2, {views: ['wide', 'medium']}), unit('B', 1, {views: ['wide', 'medium']})],
      ranks: {},
      wait: 4,
      pool: [['In play', 3]],
      offLine: ''
    }
  );
  assert.deepStrictEqual(flat.spread, []);
  assert.deepStrictEqual(
    flat.parts.map(P => [P.h, P.rows.map(r => [r.t, r.k, r.none, r.of])]),
    [
      [
        'Views',
        [
          ['Colony', 2, 0, 2],
          ['Close-up', 1, 1, 2]
        ]
      ]
    ]
  );
  assert.deepStrictEqual(
    flat.rated.map(r => [r.key, r.k, r.a, r.f]),
    [
      ['A', 2, 1, 0],
      ['B', 1, 1, 1]
    ]
  );
  assert.deepStrictEqual(flat.A, [3, 0, 5]);
  assert.deepStrictEqual(flat.kpis, [['Candidates', 4]]);
  assert.deepStrictEqual(
    flat.sources.map(s => [s.t, s.k, s.with]),
    [
      ['Pierre', 2, 1],
      ['IMR', 1, 1]
    ]
  );
  // a tree subject whose units are its families: a row for each other rank, a card for its circles, no card for one view
  const tree = {
    offsets: false,
    one: 'family',
    many: 'families',
    admin: adm,
    ranks: ['family', 'genus', 'species'],
    unitRank: 'family',
    views: [['wide', 'Photo']],
    structure: {circle: {of: [1, 2]}}
  };
  const T = {
    play: [
      {p: ph('own', 1), u: 'F1', v: ''},
      {p: ph('imr', 9), u: 'F1', v: ''}
    ],
    units: [unit('F1', 2, {circle: 1}), unit('F2', 0, {circle: 2})],
    ranks: {family: [2, 0], genus: [1, 1, 0], species: [1, 1, 0, 0]},
    wait: 0,
    pool: [['In play', 2]],
    offLine: ''
  };
  const fam = build(tree, T);
  assert.deepStrictEqual(
    fam.spread.map(r => r[0]),
    ['Photos per genus', 'Photos per species']
  );
  assert.deepStrictEqual(
    fam.parts.map(P => [P.h, P.rows.map(r => [r.t, r.k, r.none, r.of])]),
    [
      [
        'Circles',
        [
          ['Circle 1', 2, 0, 1],
          ['Circle 2', 0, 1, 1]
        ]
      ]
    ]
  );
  // units that are its genera: its families are the other rank
  const gen = build({...tree, unitRank: 'genus'}, T);
  assert.deepStrictEqual(
    gen.spread.map(r => r[0]),
    ['Photos per family', 'Photos per species']
  );
  assert.strictEqual(gen.answered, 'a');
  // a subject with both circles and several views has both cards
  const both = build(
    {
      ...tree,
      views: [
        ['wide', 'A'],
        ['macro', 'B']
      ]
    },
    {...T, units: T.units.map(u => ({...u, views: ['wide']}))}
  );
  assert.deepStrictEqual(
    both.parts.map(P => P.h),
    ['Circles', 'Views']
  );
});

test('the fish admin has Photo stats › Overview, drawn by the one page renderer in its own words; not Difficulty', () => {
  const fish = C.subjectOf('fish');
  assert.ok(fish.admin.pages.includes('photos/stats/overview'));
  assert.ok(!fish.admin.pages.some(p => p.startsWith('photos/stats/') && p !== 'photos/stats/overview'));
  // its words come from its data: unit names, observations, origins, circles
  assert.ok(fish.one && fish.many && fish.admin.obs && fish.admin.origins.length && fish.structure.circle.of.length);
  const src = read('admin.js');
  // one builder for every subject: no builder of the corals' or of the fish's own is left
  assert.match(src, /M = pstatsOf\(S, here\);\n {2}if \(M\) \$v\.innerHTML = pstatsHtml\(M\);/);
  assert.doesNotMatch(src, /pstatsCoral|pstatsFish/);
  assert.match(src, /'photos\/stats\/overview': ASUBJ\.sheets \? 'fishpstats' : 'pstats'/);
  // the builder names no subject, no shape and no coral word: what differs is declared in the two tables it reads (the data
  // shape's reader, PSTATS_DATA by treeShape; where the answers come from, PSTATS_ANS by the subject's offsets)
  const fn = block(src, 'function pstatsOf(S, here) {', '\n}\n', {file: 'admin.js', through: true});
  assert.doesNotMatch(fn, /genusHref|recBadge|\bSTATS\b|poolStats|FISHC|\bANS\b|\.sheets|\.flat|\bASUBJ\b|'genus'|'species'|'family'/);
  assert.match(fn, /PSTATS_ANS\[S\.offsets \? 'rated' : 'log'\]/);
  assert.match(fn, /PSTATS_DATA\[treeShape\(S\)\]/);
  // every rank of the subject's tree but its unit's has its row on Per <unit> (ranksOf), the cards of circles and views follow
  // what its units carry
  assert.match(fn, /ranksOf\(S\)\s*\.filter\(r => r !== unitRankOf\(S\)\)/);
  // the builder takes its words from the subject's record (SUBJECTS one, many, admin obs), none writes one itself, and the
  // corals declare theirs like the tree subjects (rule L3: a colony is an observation)
  assert.match(fn, /\.\.\.subjWords\(S\)/);
  assert.doesNotMatch(fn, /\b(?:one|many|obs): '/);
  assert.match(src, /const subjWords = S => \(\{one: S\.one, many: S\.many, obs: S\.admin\.obs\}\);/);
  for (const S of C.SUBJECTS) assert.ok(S.admin.obs && S.admin.cell && S.one && S.many, `${S.id} declares its words`);
  // one first paragraph of the help for every subject, in the subject's words
  assert.doesNotMatch(src, /^ {2}(?:fish)?pstats: `<p>General numbers/m);
  assert.match(src, /\(PSTATS_FROM\[m\] \? pstatsHeadOf\(ASUBJ, m\) : ''\)/);
});
