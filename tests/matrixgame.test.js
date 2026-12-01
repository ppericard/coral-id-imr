require('./slot.js').testGuard();
// Matrix (proto/matrixgame.js): the drawing, run in Node on stubs as tests/oddone.test.js runs Odd one out's. Rule L4: the four
// photographed units are unlocked ones, starting from a declared look-alike pair when one is unlocked; the fifth name is a
// look-alike of a shown unit first, a unit of the game never met only when no unlocked one is left; the five names carry five
// labels; the four photos are four observations in one view, framed alike (rule P4's multi-photo case). The page is untimed
// and changes no progress: its code, and the shared helpers it uses (proto/lab.js labShots, labSheet), never call the quiz's
// recorders.
const test = require('node:test');
const block = require('./block.js'); // the block of a browser file a test runs, its markers checked
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SRC = read('proto/matrixgame.js'),
  LAB = read('proto/lab.js'),
  SHARED = block(LAB, 'const labObs', 'function viewLab(', {file: 'proto/lab.js'});
function load(extra = {}) {
  const ctx = {...extra};
  vm.createContext(ctx);
  vm.runInContext(
    'const labObs = p => p.o || p.f;\n' +
      block(SRC, 'function mxPlan', 'LAB.add(', {file: 'proto/matrixgame.js'}) +
      '\nthis.plan = mxPlan; this.photos = mxPhotos; this.links = mxLinks;',
    ctx
  );
  return ctx;
}
const {plan, photos, links} = load();
const ok = () => true;
// A seeded random, so a run is the same every time.
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// Declared pairs of a made-up subject: A-B and B-C (a chain), D-E, F-G.
const PAIRS = [
  ['A', 'B'],
  ['B', 'C'],
  ['D', 'E'],
  ['F', 'G']
];
const declared = (a, b) => PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
const ALL = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

test('four distinct unlocked units start from a declared pair; five distinct names, the fifth never shown as a photo', () => {
  const met = ['A', 'B', 'D', 'F', 'X', 'Y']; // C, E, G locked; X, Y in no pair
  const rnd = seeded(7),
    starts = new Set();
  for (let k = 0; k < 800; k++) {
    const p = plan(met, PAIRS, ok, ALL, rnd);
    assert.strictEqual(new Set(p.units).size, 4, `four units: ${p.units}`);
    assert.ok(
      p.units.every(n => met.includes(n)),
      `a locked unit shown: ${p.units}`
    );
    assert.ok(!p.units.includes(p.extra), 'the fifth name is also a photo');
    assert.strictEqual(new Set(p.names).size, 5);
    assert.deepStrictEqual([...p.names].sort(), [...p.units, p.extra].sort());
    // a declared pair among the four whenever one has both units unlocked (A-B, D-E no: E locked; so A-B only)
    assert.ok(
      p.units.some(a => p.units.some(b => declared(a, b))),
      `no declared pair in ${p.units}`
    );
    starts.add([...p.units].sort().join(''));
  }
  assert.ok(starts.size > 3, 'the same four every time');
});

test('the fifth name is a look-alike of a shown unit when one is left, unlocked ones first, else any unit of the game', () => {
  const rnd = seeded(11);
  // A, B, D, E and F unlocked: whatever four are shown, the one left is the fifth.
  const met = ['A', 'B', 'D', 'E', 'F'];
  for (let k = 0; k < 400; k++) {
    const p = plan(met, PAIRS, ok, ALL, rnd);
    assert.ok(met.includes(p.extra), `an unlocked unit is left, yet the fifth is ${p.extra}`);
  }
  // exactly four unlocked: the fifth comes from the game's other units, a look-alike of a shown one first (C, of B)
  const four = ['A', 'B', 'D', 'E'],
    seen = new Set();
  for (let k = 0; k < 400; k++) {
    const p = plan(four, PAIRS, ok, ALL, rnd);
    assert.deepStrictEqual([...p.units].sort(), four);
    assert.ok(['C', 'F', 'G', 'H', 'I', 'J'].includes(p.extra));
    assert.strictEqual(
      p.units.some(t => declared(p.extra, t)),
      p.extra === 'C',
      `${p.extra} against ${p.units}`
    );
    seen.add(p.extra);
  }
  assert.deepStrictEqual([...seen], ['C'], 'a look-alike of a shown unit comes before any other');
});

test('a unit with no declared look-alike unlocked is still asked: the next ones are look-alikes of those shown, else any', () => {
  const rnd = seeded(3),
    shown = new Set();
  for (let k = 0; k < 500; k++) shown.add(plan(['X', 'Y', 'Z', 'W', 'V'], [], ok, [], rnd).units.sort().join(''));
  assert.ok(shown.size >= 4, 'with no pair at all, every four of five come');
  // Chains: with B-C declared and A-B, a start at A-B draws C before any unrelated unit
  const chain = new Set();
  for (let k = 0; k < 400; k++) {
    const p = plan(
      ['A', 'B', 'C', 'X', 'Y'],
      [
        ['A', 'B'],
        ['B', 'C']
      ],
      ok,
      [],
      rnd
    );
    if (p.units.includes('A') && p.units.includes('B')) chain.add(p.units.includes('C') ? 'C' : 'other');
  }
  assert.deepStrictEqual([...chain], ['C'], 'A-B was shown with an unrelated unit while C, a look-alike of B, was unlocked');
});

test('five labels: units one label names are never together; nothing to ask when four labels cannot be found', () => {
  // A and B carry one label, so do C and D
  const one = (a, b) =>
    ![
      ['A', 'B'],
      ['C', 'D']
    ].some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const rnd = seeded(5);
  for (let k = 0; k < 500; k++) {
    const p = plan(['A', 'B', 'C', 'D', 'E', 'F'], PAIRS, one, ALL, rnd);
    for (const a of p.names) for (const b of p.names) assert.ok(a === b || one(a, b), `${a} and ${b} carry one label`);
  }
  assert.strictEqual(plan(['A', 'B', 'C', 'D'], PAIRS, one, [], rnd), null, 'only three labels among four units');
});

test('fewer than four unlocked units, or no fifth name: nothing to ask (a new player)', () => {
  assert.strictEqual(plan([], PAIRS, ok, ALL), null);
  assert.strictEqual(plan(['A', 'B', 'C'], PAIRS, ok, ALL), null);
  assert.strictEqual(plan(['A', 'A', 'B', 'C'], PAIRS, ok, ALL), null, 'one unit twice is one unit');
  assert.strictEqual(plan(['A', 'B', 'C', 'D'], PAIRS, ok, []), null, 'four units and no fifth name');
  assert.strictEqual(plan(['A', 'B', 'C', 'D'], PAIRS, ok, ['A', 'B', 'C', 'D']), null, 'the fifth is never one of the four');
  assert.notStrictEqual(plan(['A', 'B', 'C', 'D'], PAIRS, ok, ['E']), null);
});

// A stub photo source: unit -> photos {f, o (observation), sdv (view), xc (the fish's square cut)}, drawn as lab.js labShots does.
const LIB = {
  A: [
    {f: 'a1', o: 'oa1', sdv: 'macro'},
    {f: 'a2', o: 'oa2', sdv: 'wide'}
  ],
  B: [
    {f: 'b1', o: 'ob1', sdv: 'macro'},
    {f: 'b2', o: 'ob2', sdv: 'macro', xc: [1, 2, 3, 4]}
  ],
  C: [{f: 'c1', o: 'oc1', sdv: 'wide'}],
  D: [{f: 'd1', o: 'od1', sdv: 'macro', xc: [1, 1, 1, 1]}],
  E: [{f: 'e1', o: 'oe1', sdv: 'macro', xc: [2, 2, 2, 2]}],
  F: [{f: 'f1', o: 'of1', sdv: 'macro'}]
};
const photo = (n, want) =>
  (LIB[n] || []).find(
    p =>
      !want ||
      ((!want.view || p.sdv === want.view) &&
        ![].concat(want.not || []).includes(p.o || p.f) &&
        (want.tile === undefined || !!p.xc === want.tile))
  ) || null;
const keys = L => Array.from(L, p => p.f);

test('one photo of each unit in the order of the tiles, four observations, one view, framed alike', () => {
  assert.strictEqual(photos({units: ['A', 'A']}, photo), null, "a unit twice: its other photo is not in the first one's view");
  const t = photos({units: ['A', 'B', 'F']}, photo);
  assert.deepStrictEqual(keys(t), ['a1', 'b1', 'f1']);
  assert.strictEqual(new Set(t.map(p => p.o)).size, 3, 'one observation twice (rule P4)');
  assert.strictEqual(new Set(t.map(p => p.sdv)).size, 1, 'two views');
  // the first photo decides the framing: D has the cut, so every unit shows its cut photo (B: b2), a unit with none gives none
  assert.deepStrictEqual(keys(photos({units: ['D', 'B', 'E']}, photo)), ['d1', 'b2', 'e1']);
  assert.strictEqual(photos({units: ['D', 'A']}, photo), null, 'A has no cut photo: no uncut tile among cut ones');
  // an uncut first photo: B's first photo is b1, so the cut b2 is never drawn beside it
  assert.strictEqual(photos({units: ['B', 'D']}, photo), null);
});

test('a unit with no photo in the first one’s view: no question (the caller draws another plan)', () => {
  assert.strictEqual(photos({units: ['A', 'C']}, photo), null, "C has no photo in A's macro view");
  assert.strictEqual(photos({units: ['Z', 'A']}, photo), null, 'no photo at all');
  assert.strictEqual(photos({units: ['A', 'Z']}, photo), null);
});

test('the page is untimed and changes no progress: it never calls the quiz recorders, nor reads the data look-alikes', () => {
  const strip = t =>
    t
      .split('\n')
      .map(l => l.replace(/(^|\s)\/\/.*$/, ''))
      .join('\n');
  // The game, and the shared helpers (lab.js) it uses: one list of what none may call.
  for (const [what, code] of [
    ['proto/matrixgame.js', strip(SRC)],
    ['proto/lab.js labShots and labSheet', strip(SHARED)]
  ])
    for (const f of [
      'question',
      'answer',
      'recordAnswer',
      'logAnswer',
      'seenAdd',
      'duelPick',
      'dataLooks',
      'mimPairs',
      'introAdd',
      'qclockArm',
      'qclockGo',
      'sendReports',
      'syncSoon',
      'store.set'
    ])
      assert.ok(!new RegExp(`\\b${f.replace('.', '\\.')}\\(`).test(code), `${what} calls ${f}`);
  const code = strip(SRC);
  assert.match(code, /UNITS\[SUBJ\.id\]\.pairs\(\)/, 'the declared pairs of the subject on screen');
  assert.match(code, /\bunlocked\(\)/, 'the units the player has unlocked (rule L4)');
  assert.match(code, /labShots\(/, "the draw's own photo choice, through the shared source");
  assert.match(code, /choiceNames\(/, 'one label for two units is no pair');
  // The subject on screen, never a subject's name (rule S1).
  assert.ok(
    !/['"](fish|coral|seaslug|corals)['"]|SUBJECTS\[|SUBJ\.id\s*[=!]==/.test(code),
    'proto/matrixgame.js tests which subject it runs'
  );
  // Nothing named before its pair is right: no unit in an alt or aria-label of a tile, and no figcaption in the tile's markup.
  const tileFn = code.slice(code.indexOf('const tile ='), code.indexOf('const name ='));
  assert.ok(!/uname|unameT|\bof\[|R\.units|R\.names/.test(tileFn), 'a tile names its unit before its pair is right');
  assert.ok(!/figcaption/.test(tileFn));
  // Nothing is judged while links are made: paint (what a link looks like) says no unit and no verdict, and the verdict is
  // read in judge() only, which only the fourth link reaches (take: mxLinks.take is true then).
  const paint = code.slice(code.indexOf('const paint ='), code.indexOf('const judge ='));
  assert.ok(
    !/\bof\[|\.verdict|uname\(|fok|fko|figcaption|\.ok\b|\.ko\b|photoSrc|labSheet|fbLine/.test(paint),
    'a link is judged before the fourth'
  );
  assert.ok(!/\bjudge\(/.test(code.slice(0, code.indexOf('const judge =')) + paint), 'judge is called outside take');
  // ...and the links are painted first, the fourth one too: each link's shape is set by paint() alone, so a judged round whose
  // fourth link was never painted would show three shapes of four.
  assert.match(
    code,
    /const full = L\.take\(k, n\);\s*paint\(\);\s*if \(full\) judge\(\);/,
    'only a take that makes the fourth link judges, after painting it'
  );
  assert.ok((code.match(/\bjudge\(\)/g) || []).length === 1, 'the round is judged from one place');
  // The pair's own buttons are not the quiz's answers (app.js qAnswers opens and closes every [data-c]): the names keep data-n.
  assert.match(code, /data-n=/);
  assert.ok(!/<button[^>]*data-c="\$\{esc\(c\)\}"/.test(code), 'a name button carries data-c');
});

// The units of a round for the links: tile k is the photo of OF[k].
const OF = ['a', 'b', 'c', 'd'],
  NAMES = ['a', 'b', 'c', 'd', 'e'];
// (the code runs in a vm context, whose objects are not this realm's: compared through JSON)
const plain = x => JSON.parse(JSON.stringify(x));
// A link made the quick way: the photo, then the name.
const make = (S, k, n) => (S.take(k), S.take(undefined, n));

test('links: the round is judged at the fourth link and never before, whatever the first three are', () => {
  for (const given of [OF, ['b', 'a', 'c', 'd'], ['b', 'c', 'd', 'e'], ['e', 'd', 'c', 'b']]) {
    const S = links();
    assert.strictEqual(S.verdict(OF), null, 'a verdict with no link');
    for (let k = 0; k < 3; k++) {
      assert.strictEqual(make(S, k, given[k]), false, `link ${k + 1} judged the round`);
      assert.strictEqual(S.verdict(OF), null, `a verdict after ${k + 1} links`);
    }
    assert.strictEqual(make(S, 3, given[3]), true, 'the fourth link does not judge');
    assert.deepStrictEqual(
      plain(S.verdict(OF)),
      given.map((name, k) => ({k, name, good: name === OF[k]}))
    );
  }
});

test('links: the order of the taps does not matter, a name first or a photo first', () => {
  const S = links();
  assert.strictEqual(S.take(undefined, 'c'), false);
  assert.strictEqual(S.take(2), false, 'photo 3 and name c: the link is made');
  assert.strictEqual(S.link.get(2), 'c');
  assert.deepStrictEqual(plain(S.want), {t: null, n: null}, 'nothing waits once the link is made');
  S.take(undefined, 'a');
  S.take(undefined, 'a');
  assert.deepStrictEqual(plain(S.want), {t: null, n: null}, 'a second tap on a name taken lets it go');
  S.take(0);
  S.take(0);
  assert.deepStrictEqual(plain(S.want), {t: null, n: null}, 'a second tap on a photo taken lets it go');
});

test('links: each link keeps the lowest place free, four places, so four colours and shapes that never repeat', () => {
  const S = links();
  OF.forEach((u, k) => make(S, k, u));
  assert.deepStrictEqual([...S.slot.values()].sort(), [0, 1, 2, 3]);
  // Undo takes the last link made back, whichever photo it is; its place is the next link's
  const T = links();
  [2, 0, 3].forEach(k => make(T, k, OF[k]));
  assert.deepStrictEqual([...T.made], [2, 0, 3]);
  assert.deepStrictEqual([T.slot.get(2), T.slot.get(0), T.slot.get(3)], [0, 1, 2]);
  T.take(2); // the first link is changed: freed and taken
  assert.strictEqual(T.link.has(2), false);
  assert.strictEqual(T.want.t, 2);
  make(T, 1, 'b');
  assert.strictEqual(T.slot.get(1), 0, 'the place freed is the lowest free');
  assert.deepStrictEqual([...T.slot.values()].sort(), [0, 1, 2], 'two links share a place');
  T.undo();
  assert.strictEqual(T.link.has(1), false, 'Undo took back a link that is not the last one made');
  assert.strictEqual(T.link.size, 2);
  T.undo();
  T.undo();
  T.undo();
  assert.strictEqual(T.link.size, 0, 'Undo with no link left fails');
  assert.deepStrictEqual(plain(T.want), {t: null, n: null});
});

test('links: a link is changed before the fourth: a tap on a linked photo or name frees it; a new name or photo replaces it', () => {
  const S = links();
  make(S, 0, 'b');
  make(S, 1, 'a');
  // photo 1 given another name: the first link goes, the name b is free
  S.take(0);
  assert.strictEqual(S.link.has(0), false, 'a tap on a linked photo keeps its link');
  assert.strictEqual(S.take(undefined, 'a'), false);
  assert.strictEqual(S.link.get(0), 'a');
  assert.strictEqual(S.link.has(1), false, 'a name is on one photo only: photo 2 loses a');
  assert.strictEqual(S.tileOf('b'), undefined);
  // a linked name tapped alone frees it and is taken; the photo that follows gets it
  S.take(undefined, 'a');
  assert.strictEqual(S.link.size, 0);
  assert.strictEqual(S.want.n, 'a');
  S.take(3);
  assert.strictEqual(S.link.get(3), 'a');
  // a photo linked and a name taken: the photo's link is replaced
  S.take(undefined, 'e');
  assert.strictEqual(S.take(3), false);
  assert.strictEqual(S.link.get(3), 'e');
  assert.strictEqual(S.link.size, 1, 'a photo carries two links');
  // a link changed at the fourth place judges the round as it stands: three links, then the fourth is made
  make(S, 0, 'a');
  make(S, 1, 'b');
  assert.strictEqual(make(S, 2, 'c'), true);
  assert.deepStrictEqual(
    S.verdict(OF).map(v => v.good),
    [true, true, true, false]
  );
});

test('registered: the Tools list, the service worker list and the hub icon, beside the Feature matrix, not instead of it', () => {
  const sw = read('sw.js');
  assert.match(block(LAB, 'files: [', '],', {file: 'proto/lab.js'}), /'matrixgame'/);
  assert.match(block(LAB, 'files: [', '],', {file: 'proto/lab.js'}), /'matrix'/);
  assert.match(block(sw, '...[', '].map(f =>', {file: 'sw.js'}), /'matrixgame'/);
  assert.match(block(LAB, 'const LAB_ICONS = {', '};', {file: 'proto/lab.js'}), /\bmatrixgame:/);
  assert.match(SRC, /id: 'matrixgame'/);
  assert.match(read('proto/matrix.js'), /id: 'matrix'/);
});
