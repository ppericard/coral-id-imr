require('./slot.js').testGuard();
// Photo stats › Difficulty for a subject with ratings of its own (fish admin at parity, rule S1): one page for every subject
// (statsPhotos, diffHtml), each subject's numbers in one shape (diffMain, diffOwn); the sheet's own ratings read as the app
// reads them (ownRead: the reply names the subject), the rated photos as the
// registry holds them (diffRows), the photos in play (treePlayOf); the page among every subject's pages.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block');
const {SUBJECTS} = require('../core.js');
const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  src = read('admin.js');

const run = code => {
  const ctx = {treePid: require('../core.js').treePid, ratingAt: require('../core.js').ratingAt};
  vm.runInNewContext(
    [
      block(src, 'const nAns = ', '\n', {file: 'admin.js', through: true}),
      block(src, 'const origin = ', '\n', {file: 'admin.js', through: true}),
      block(src, 'function ownRead(j, S) {', '\n}\n', {file: 'admin.js', through: true}),
      block(src, 'function ownMerge(ST, G, key, rowOf) {', '\n}\n', {file: 'admin.js', through: true}),
      block(src, 'function diffRows(ST, ph, min, lane) {', '\n}\n', {file: 'admin.js', through: true}),
      block(src, 'const treePlayOf = ', '\n  );\n', {file: 'admin.js', through: true}),
      code
    ].join('\n'),
    ctx
  );
  return JSON.parse(JSON.stringify(ctx.r));
};

test('ownRead: the reply names the subject; any other is "old"', () => {
  const S = {id: 'fish', stats: true},
    j = {ok: true, s: 'fish', v: 196, photos: {fa: [0.1, 1, 1, 2, 'f:A']}, gd: {'f:A': [0.2, 9]}};
  const r = o => run(`this.r = ownRead(${JSON.stringify(o)}, ${JSON.stringify(S)});`);
  assert.deepStrictEqual(r(j), {photos: j.photos, gd: j.gd, v: 196});
  assert.deepStrictEqual(
    r({ok: true, v: 196, photos: {}}),
    {old: true, v: 196, err: 'script'},
    'no subject named: the corals’ reply of an older script'
  );
  assert.deepStrictEqual(r({...j, s: 'seaslug'}), {old: true, v: 196, err: 'script'}, 'another subject’s');
  assert.deepStrictEqual(r({ok: false, v: 196}), {old: true, v: 196, err: 'script'});
  assert.deepStrictEqual(r(null), {old: true, err: 'offline'});
});

test('diffRows: the rated photos the registry holds with min answers or more, each in its unit’s row and the subject’s one view', () => {
  const ST = {
      a: [0.5, 2.1, 1, 3, 'f:A'],
      b: [-0.3, 0.4, 0.4, 1, 'g:X'],
      gone: [1, 5, 1, 6, 'f:A'], // not in the registry: left out
      c: [0.1, 5, 4, 6] // an older reply: no fifth element
    },
    ph = {a: {entry: 'f:A', loc: 'dauin'}, b: {entry: 'f:A', own: 1}, c: {entry: 'f:B'}};
  const L = (min, S = ST) =>
    run(`this.r = diffRows(${JSON.stringify(S)}, ${JSON.stringify(ph)}, ${min}, 'wide');`).map(p => [p.f, p.u, p.src, p.d, p.n, p.ok, p.a]);
  assert.deepStrictEqual(L(1), [
    ['a', 'f:A', 'dauin', 0.5, 2.1, 1, 3],
    ['b', 'f:A', 'own', -0.3, 0.4, 0.4, 1],
    ['c', 'f:B', 'world', 0.1, 5, 4, 6]
  ]);
  assert.deepStrictEqual(
    L(3).map(x => x[0]),
    ['a', 'c'],
    'the filter reads the answers (the 4th element), not the weighed count'
  );
  assert.strictEqual(run(`this.r = diffRows(null, {}, 1, 'wide');`).length, 0);
  assert.ok(run(`this.r = diffRows(${JSON.stringify(ST)}, ${JSON.stringify(ph)}, 1, 'wide');`).every(p => p.lane === 'wide'));
});

test('ownMerge: a photo asked under its game id and its candidate id is one photo, each taken to the unit of its row', () => {
  // [difficulty, weighed answers, weighed right, answers, the unit whose offset the difficulty carries]
  const ST = {
      fi100: [1.0, 3, 2, 4, 'f:A'], // the game id
      'fish-s1-cand-100': [2.0, 1, 0, 2, 'f:A'], // the candidate id of the same photo
      fi200: [1.5, 2, 1, 3, 'g:X'], // rated at its genus (offset -0.5); its row is the family (offset 0.25): 1.5 + 0.5 + 0.25
      fi300: [0.7, 2, 1, 3, 'g:Q'], // rated at a genus the sheet gives no offset (0, as the game reads it): 0.7 - 0 + 0.25
      fi400: [0.2, 1, 1, 1, 'f:A'] // not in the registry: no row, stays as served
    },
    G = {'f:A': [0.25, 30], 'g:X': [-0.5, 8]};
  const row = {i100: 'f:A', i200: 'f:A', i300: 'f:A'},
    M = run(`this.r = ownMerge(${JSON.stringify(ST)}, ${JSON.stringify(G)}, treePid, k => (${JSON.stringify(row)})[k]);`);
  assert.deepStrictEqual(Object.keys(M).sort(), ['i100', 'i200', 'i300', 'i400'], 'one entry per photo, by treePid');
  // weighed by the weighed answers (3 and 1): (1.0 * 3 + 2.0 * 1) / 4, answers 4 + 2, weighed right 2 + 0
  assert.deepStrictEqual(M.i100, [1.25, 4, 2, 6, 'f:A']);
  assert.deepStrictEqual(M.i200, [2.25, 2, 1, 3, 'f:A'], 'a genus-rated photo read as a family question');
  assert.deepStrictEqual(M.i300, [0.95, 2, 1, 3, 'f:A'], 'a unit with no offset has 0, as in the game');
  assert.deepStrictEqual(M.i400, [0.2, 1, 1, 1, 'f:A']);
  assert.deepStrictEqual(run(`this.r = ownMerge(null, {}, treePid, () => '');`), {});
  // and the rows read the merged answers: i100 has 6, so it passes a 5-answer filter its two halves each miss
  const ph = {i100: {entry: 'f:A'}, i200: {entry: 'f:A'}};
  assert.deepStrictEqual(
    run(`this.r = diffRows(${JSON.stringify(M)}, ${JSON.stringify(ph)}, 5, 'wide');`).map(p => [p.f, p.a]),
    [['i100', 6]]
  );
});

// REE-430 F1 (REE-421 area 3): the admin carried a rating to another unit's offset only when both units had one; the game
// (model.js photoDiff) treats a missing offset as 0. One rule now, core.js ratingAt, read by both: with only the old unit's
// offset known, the same rating reads the same in the admin's page and in the game.
test('ownMerge and the game read one rating at a unit: only the old unit’s offset known', () => {
  const C = require('../core.js'),
    // rated under g:X (offset 0.5) at 1.2; the row's unit f:A has no offset in the reply (the admin showed 1.2, the game 0.7)
    o = [1.2, 3, 2, 4, 'g:X'],
    G = {'g:X': [0.5, 9]},
    ST = {fi1: o},
    A = run(`this.r = ownMerge(${JSON.stringify(ST)}, ${JSON.stringify(G)}, treePid, () => 'f:A');`).i1;
  assert.deepStrictEqual(A, [0.7, 3, 2, 4, 'f:A']);
  // the game's side: model.js photoDiff on the same reply; its difficulty before the blend with the unit's offset prior (the
  // photo's weighed answers 3, PDIFF.W 5; the prior is the unit's offset, 0 here)
  const c = vm.createContext({
    SUBJ: C.subjectOf('fish'),
    calibOf: C.calibOf,
    PGD: G,
    PSTAT: {fi1: o},
    PTM: {},
    ptimeOff: C.ptimeOff,
    offsetAt: C.offsetAt,
    ratingAt: C.ratingAt
  });
  vm.runInContext(block(read('model.js'), 'const PDIFF = {', '\n}\n', {through: 1, file: 'model.js'}) + '\nthis.photoDiff = photoDiff;', c);
  const game = (c.photoDiff('f:A', {f: 'fi1'}) * (o[1] + 5) - 5 * 0) / o[1];
  assert.ok(Math.abs(game - A[0]) < 0.005, `the game reads ${game}, the admin ${A[0]}`);
  // the other way: only the unit asked has an offset (the rating's own unit has none: 0)
  const B = run(`this.r = ownMerge(${JSON.stringify(ST)}, ${JSON.stringify({'f:A': [0.25, 9]})}, treePid, () => 'f:A');`).i1;
  assert.deepStrictEqual(B, [1.45, 3, 2, 4, 'f:A']);
  // the rule itself, one for every reader
  assert.strictEqual(C.ratingAt([1.2, 1, 1, 1, 'g:X'], 'g:X', G), 1.2, 'rated under the unit asked: as served');
  assert.strictEqual(C.ratingAt([1.2, 1, 1, 1], 'f:A', G), 1.2, 'rated under no unit (an older script): as served');
  assert.strictEqual(C.ratingAt([1.2, 1, 1, 1, 'g:X'], 'f:A', null), 1.2, 'no offsets at all');
  assert.strictEqual(C.offsetAt({u: [NaN, 3]}, 'u'), 0, 'an offset that is no number is 0, as the game reads it');
});

test('sheetAgain("stats"): a subject’s own ratings are the same statistics, read again with them (Codex review)', () => {
  const ctx = {};
  vm.runInNewContext(
    [
      'var STATS = {a: 1}, ANS = {}, USERS = {}, PGS, EVS, ALS, INF, REPS, dropped = [];',
      'const OWNST = {fish: {photos: {}}, seaslug: {photos: {}}}, OWNRAS = {coral: {ras: {}, photos: {}}}, DIFF_TRY = {fish: {stats: 1, reg: 1}};',
      'const sheetDrop = k => dropped.push(k);',
      block(src, 'function sheetAgain(...kinds) {', '\n}\n', {file: 'admin.js', through: true}),
      "sheetAgain('stats');",
      'this.r = {stats: STATS, own: Object.keys(OWNST), ras: Object.keys(OWNRAS), tried: Object.keys(DIFF_TRY), dropped, ans: ANS};'
    ].join('\n'),
    ctx
  );
  const r = JSON.parse(JSON.stringify(ctx.r));
  assert.deepStrictEqual([r.stats, r.own, r.ras, r.tried], [null, [], [], []]);
  assert.deepStrictEqual(
    r.dropped,
    ['stats', 'own:fish', 'own:seaslug', 'ownras:coral'],
    "a read of theirs on its way is dropped too, the players' calibration ratings with them (REE-414)"
  );
  assert.deepStrictEqual(r.ans, {}, 'the answer log is another read');
});

test('treePlayOf: the species of a family not out and its genera’s genus-level photos, each with its family', () => {
  const units = [
      {id: 'f:A', species: ['s1', 's2', 's3'], genera: [{id: 'g:X'}, {id: 'g:Y'}]},
      {id: 'f:B', species: ['s4'], genera: []}
    ],
    sp = {s1: {}, s2: {out: 1}, s3: {}, s4: {}},
    D = {play: {s1: [{f: 'a'}], s2: [{f: 'b'}], s3: [], s4: [{f: 'd'}], 'g:X': [{f: 'c'}], 's9': [{f: 'z'}]}};
  const r = run(`this.r = treePlayOf(${JSON.stringify(D)}, ${JSON.stringify(units)}, ${JSON.stringify(sp)}).map(x => [x.p.f, x.u.id]);`);
  assert.deepStrictEqual(r, [
    ['a', 'f:A'],
    ['c', 'f:A'],
    ['d', 'f:B']
  ]);
});

test('Photo stats › Difficulty is every subject’s page, read from its own ratings when the subject has them (rule S1, rule D4)', () => {
  const EVERY = /const EVERY = \[([^\]]*)\]/.exec(src)[1];
  assert.match(EVERY, /'photos\/stats\/difficulty'/);
  // a subject names the script version that serves its ratings; the corals' are the sheet's main ?stats=1
  assert.deepStrictEqual(
    SUBJECTS.filter(S => S.stats).map(S => S.id),
    ['fish', 'seaslug']
  );
  assert.ok(!SUBJECTS.find(S => S.id === 'coral').stats, 'the corals read the main ratings');
  assert.match(src, /M = S\.stats \? diffOwn\(S, here\) : diffMain\(S\);\n {2}if \(M\) diffHtml\(M\);/);
  // the page reads the ratings alone, not the answer log (the router comes before renderStats)
  const r = src.indexOf("cur === 'photos/stats/difficulty' && ASUBJ.stats"),
    st = src.indexOf("if (modeKey() === 'stats') return renderStats();");
  assert.ok(r > 0 && r < st, 'the own ratings page is routed before renderStats');
  // the shared page names no subject
  const page = block(src, 'function diffHtml(M) {', '\n}\n', {file: 'admin.js', through: true});
  assert.doesNotMatch(page, /VIEW_T|ORIGIN_T|genusHref|\bGD\b|STATS\b|\.sheets\b|DATA\./);
  // the fish page gets its own help; the corals' keep theirs
  assert.match(src, /'photos\/stats\/difficulty': ASUBJ\.stats \? 'ownstatsph' : 'statsph'/);
  // the demo answers &s= with ratings of its own for a subject that has them, else with the corals'
  const demo = read('admin-demo.js');
  assert.match(demo, /if \(!X \|\| !X\.stats \|\| !L\) return stats\(\);/);
});
