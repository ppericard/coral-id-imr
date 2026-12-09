require('./slot.js').testGuard();
// Odd one out (proto/oddone.js): the drawing, run in Node on stubs as tests/samediff.test.js runs Same or different?'s. Rule L4:
// only units the player has unlocked; the shown unit and its intruder are the two units of a look-alike pair of the quiz's own
// duel draw (quiz.js duelPick, run for real below on a fixture player: it favours what players confuse), never an unrelated
// unit; the four photos are three observations of one unit and one of the intruder, in one view
// and framed alike (rule P4's multi-photo case). The page is untimed and changes no progress: its code, and the shared helpers
// it uses (proto/lab.js labShots, labSheet), never call the quiz's recorders.
const test = require('node:test');
const block = require('./block.js'); // the block of a browser file a test runs, its markers checked
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SRC = read('proto/oddone.js'),
  LAB = read('proto/lab.js'),
  SHARED = block(LAB, 'const labObs', 'function viewLab(', {file: 'proto/lab.js'});
function load(extra = {}) {
  const ctx = {...extra};
  vm.createContext(ctx);
  vm.runInContext(
    'const labObs = p => p.o || p.f;\n' +
      block(SRC, 'function ooPlan', 'LAB.add(', {file: 'proto/oddone.js'}) +
      '\nthis.plan = ooPlan; this.photos = ooPhotos;',
    ctx
  );
  return ctx;
}
const {plan, photos} = load();
const realDuel = require('./labduel.js'),
  {stub, key} = realDuel;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const group = u => ('AB'.includes(u) ? 'AB' : 'CD'.includes(u) ? 'CD' : 'EF');
// Declared pairs of a made-up subject: A-B and B-C (a chain), D-E, and F-G.
const PAIRS = [
  ['A', 'B'],
  ['B', 'C'],
  ['D', 'E'],
  ['F', 'G']
];
const declared = (a, b) => PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

test('only unlocked units; the shown unit and its intruder are the two units of a look-alike pair, in either order', () => {
  const met = ['A', 'B', 'D', 'F', 'X']; // C, E, G locked; X in no pair
  const seen = new Set(),
    at = new Set();
  for (let k = 0; k < 800; k++) {
    const p = plan(stub(met, PAIRS));
    assert.ok(met.includes(p.maj) && met.includes(p.odd), `a locked unit: ${p.maj} ${p.odd}`);
    assert.notStrictEqual(p.maj, p.odd);
    assert.ok(p.at >= 0 && p.at <= 3 && Number.isInteger(p.at), `the place ${p.at}`);
    assert.ok(declared(p.maj, p.odd), `${p.maj} and ${p.odd} are no look-alike pair`);
    seen.add(`${p.maj}>${p.odd}`);
    at.add(p.at);
  }
  // A-B either way round; D and F have no partner unlocked, X no look-alike at all: none of them is ever shown or an intruder.
  assert.deepStrictEqual([...seen].sort(), ['A>B', 'B>A']);
  assert.deepStrictEqual([...at].sort(), [0, 1, 2, 3], 'the intruder place is never fixed');
});

test('no unrelated unit as the intruder: a unit with no unlocked look-alike is never drawn, and nothing is asked when none has one', () => {
  assert.strictEqual(plan(stub(['A', 'X', 'Y'], PAIRS)), null); // A-B needs B: none of the three has a look-alike unlocked
  assert.strictEqual(plan(stub(['A', 'Z'], [])), null, 'no pair at all: no game, never two units at random');
  const odd = new Set();
  for (let k = 0; k < 400; k++) {
    const p = plan(stub(['A', 'B', 'C', 'X', 'Y'], PAIRS));
    odd.add(`${p.maj}>${p.odd}`);
  }
  assert.deepStrictEqual([...odd].sort(), ['A>B', 'B>A', 'B>C', 'C>B']);
});

test('two labels only: a unit one label names with the shown unit is never its intruder (the labels check is the draw, duelPick)', () => {
  const apart = (a, b) => !((a === 'A' && b === 'B') || (a === 'B' && b === 'A'));
  for (let k = 0; k < 300; k++) {
    const p = plan(stub(['A', 'B', 'C'], PAIRS, apart));
    assert.ok(apart(p.maj, p.odd), `${p.maj} and ${p.odd} carry one label`);
  }
  assert.strictEqual(plan(stub(['A', 'B'], PAIRS, apart)), null, 'the only two units carry one label');
});

test('fewer than two units, or none with another label: nothing to ask (a new player)', () => {
  assert.strictEqual(plan(stub([], PAIRS)), null);
  assert.strictEqual(plan(stub(['A'], PAIRS)), null);
  assert.strictEqual(plan(stub(['A', 'B'], PAIRS, () => false)), null);
});

test('a pair of one unit twice is never asked: the plan hands the draw a keep that refuses it', () => {
  let keep = null;
  assert.strictEqual(
    plan(k => ((keep = k), null)),
    null
  );
  assert.strictEqual(keep(['A', 'A']), false);
  assert.strictEqual(keep(['A', 'B']), true);
});

// The pair is the quiz's own duel draw (quiz.js duelPick), run for real on a fixture player: it mixes up A and B (5 times, and the
// pooled score says players do too), E and F are a classic look-alike pair, C and D are declared and nothing more. Odd one out sets
// A against B (either way round) far more often than C against D, and E against F in between: the duel's weights (own mix-ups x3,
// pairs players confuse or classic x2, the rest x1).
test('it favours what this player mixes up: the own mix-up pair comes up more than an unrelated one', () => {
  const quizSrc = read('quiz.js'),
    units = ['A', 'B', 'C', 'D', 'E', 'F'],
    duel = realDuel(
      block,
      quizSrc,
      {
        pairs: [
          ['A', 'B'],
          ['C', 'D'],
          ['E', 'F']
        ],
        mixed: {[key('A', 'B')]: 5},
        confusable: [key('A', 'B')],
        classic: [key('E', 'F')]
      },
      7
    ),
    rnd = seeded(11),
    n = {AB: 0, CD: 0, EF: 0},
    shown = new Set();
  for (let k = 0; k < 3000; k++) {
    const p = plan(keep => duel(units, keep), rnd);
    assert.strictEqual(group(p.maj), group(p.odd), `${p.maj} against ${p.odd}: two pairs mixed`);
    n[group(p.maj)]++;
    shown.add(p.maj);
  }
  assert.ok(n.AB > n.CD * 2, `own mix-up ${n.AB} against unrelated ${n.CD}`);
  assert.ok(n.AB > n.EF && n.EF > n.CD, `3 : 2 : 1 expected: ${JSON.stringify(n)}`);
  assert.deepStrictEqual([...shown].sort(), units, 'every unit of a pair is still shown, the unrelated pair included');
});

// A stub photo source: unit -> photos {f, o (observation), sdv (view), xc (the fish's square cut)}, drawn as lab.js labShots does.
const LIB = {
  A: [
    {f: 'a1', o: 'oa1', sdv: 'macro'},
    {f: 'a2', o: 'oa2', sdv: 'macro'},
    {f: 'a3', o: 'oa3', sdv: 'macro'},
    {f: 'a4', o: 'oa4', sdv: 'wide'}
  ],
  B: [
    {f: 'b1', o: 'ob1', sdv: 'macro'},
    {f: 'b2', o: 'ob2', sdv: 'macro', xc: [1, 2, 3, 4]}
  ],
  C: [{f: 'c1', o: 'oc1', sdv: 'wide'}],
  D: [
    {f: 'd1', o: 'od1', sdv: 'macro', xc: [1, 1, 1, 1]},
    {f: 'd2', o: 'od2', sdv: 'macro', xc: [1, 1, 1, 1]},
    {f: 'd3', o: 'od3', sdv: 'macro', xc: [1, 1, 1, 1]}
  ],
  E: [{f: 'e1', o: 'oe1', sdv: 'macro', xc: [2, 2, 2, 2]}]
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

test('three observations of the shown unit and one of the intruder, in one view, the intruder at its place', () => {
  for (let at = 0; at < 4; at++) {
    const s = photos({maj: 'A', odd: 'B', at}, photo);
    assert.strictEqual(s.length, 4);
    assert.strictEqual(s[at].f, 'b1', `the intruder is at ${at}`);
    const three = s.filter((_, i) => i !== at);
    assert.deepStrictEqual(keys(three), ['a1', 'a2', 'a3']);
    assert.strictEqual(new Set(s.map(p => p.o)).size, 4, 'one observation twice (rule P4)');
    assert.strictEqual(new Set(s.map(p => p.sdv)).size, 1, 'two views');
  }
});

test('the four are framed alike: with the fish square cut on all four, or on none', () => {
  // D has the cut on every photo: the intruder must have it too (E), never B's uncut b1
  const s = photos({maj: 'D', odd: 'E', at: 2}, photo);
  assert.deepStrictEqual(keys(s), ['d1', 'd2', 'e1', 'd3']);
  assert.ok(Array.from(s).every(p => p.xc));
  // B has an uncut photo first (b1) and a cut one: against D it is the cut one (b2)
  assert.deepStrictEqual(keys(photos({maj: 'D', odd: 'B', at: 0}, photo)), ['b2', 'd1', 'd2', 'd3']);
  // A has no cut photo and E only a cut one: no set rather than a cut tile among uncut ones
  const u = photos({maj: 'A', odd: 'B', at: 3}, photo);
  assert.ok(
    Array.from(u).every(p => !p.xc),
    'a cut tile among uncut ones gives the intruder away'
  );
  assert.strictEqual(photos({maj: 'A', odd: 'E', at: 0}, photo), null);
});

test('a side with no photo to match: no question (the caller draws another plan)', () => {
  assert.strictEqual(photos({maj: 'C', odd: 'A', at: 0}, photo), null, 'one observation of C: no three');
  assert.strictEqual(photos({maj: 'B', odd: 'A', at: 0}, photo), null, 'two observations of B: no three');
  assert.strictEqual(photos({maj: 'A', odd: 'C', at: 0}, photo), null, "C has no photo in A's view");
  assert.strictEqual(photos({maj: 'A', odd: 'Z', at: 0}, photo), null, 'no photo at all');
  assert.strictEqual(photos({maj: 'Z', odd: 'A', at: 0}, photo), null);
});

// labShots (proto/lab.js) on stubs of the draw's own photoSet and the unit's photos.
// held: unit -> the player's reserved photos {f, sdv} (core.js heldOf), which the draw may take back (model.js takeBack).
function shots(units, max, held = {}) {
  const ctx = {
    gamePics: (n, v) => (units[n] || []).filter(p => p.sdv === v),
    GX: n => ({held: held[n] || []}),
    heldOf: (g, v) => g.held.filter(p => p.sdv === v).map(({sdv, ...p}) => p),
    photoSet: (n, skip, shift, k, f, keep) => {
      assert.strictEqual(f, 'compare', 'a duel-aimed draw');
      const L = [...(units[n] || []), ...(held[n] || []).map(({sdv, ...p}) => p)].filter(p => !keep || keep(p));
      return {shown: L.length ? [L[0]] : []};
    }
  };
  vm.createContext(ctx);
  vm.runInContext(
    block(SHARED, 'const labObs', 'const labTips', {file: 'proto/lab.js'}) + `\nthis.src = labShots(${max === undefined ? '' : max});`,
    ctx
  );
  return ctx.src;
}
test('labShots: `not` as a key or a list, the view, the cut; the last photos shown wait while others can be drawn', () => {
  const U = {
    A: [
      {f: 'a1', o: 'o1', sdv: 'wide'},
      {f: 'a2', o: 'o2', sdv: 'wide'},
      {f: 'a3', o: 'o3', sdv: 'wide', xc: [1, 1, 1, 1]},
      {f: 'a4', sdv: 'macro'}
    ]
  };
  U.A.forEach(p => (p.view = p.sdv));
  const s = shots(U);
  assert.strictEqual(s.photo('A', null).f, 'a1');
  assert.strictEqual(s.photo('A', {not: 'o1'}).f, 'a2');
  assert.strictEqual(s.photo('A', {not: ['o1', 'o2']}).f, 'a3');
  assert.strictEqual(s.photo('A', {view: 'macro'}).f, 'a4', 'the photo without an observation is keyed by its file');
  assert.strictEqual(s.photo('A', {tile: true}).f, 'a3');
  assert.strictEqual(s.photo('A', {tile: false}).f, 'a1');
  assert.strictEqual(s.photo('A', {not: ['o1', 'o2', 'o3', 'a4']}), null);
  assert.strictEqual(s.photo('A', null).sdv, 'wide', 'a photo carries its view');
  s.seen([U.A[0]]);
  assert.strictEqual(s.photo('A', null).f, 'a2', 'the one just shown waits');
  s.seen([U.A[1], U.A[2], U.A[3]]);
  assert.ok(s.photo('A', null), 'when all were shown, one is drawn anyway');
});

// A reserved photo the draw took back (model.js takeBack) is in no game list: its view is read from the held lists.
test('labShots: a photo taken back from the reserve keeps its view', () => {
  const s = shots({A: [{f: 'a1', o: 'o1', sdv: 'wide'}]}, undefined, {A: [{f: 'h1', o: 'oh', sdv: 'macro'}]});
  assert.strictEqual(s.photo('A', {not: 'o1'}).sdv, 'macro');
  assert.strictEqual(s.photo('A', {view: 'macro'}).f, 'h1');
  assert.strictEqual(s.photo('A', {view: 'wide', not: 'o1'}), null, 'never in another view than its own');
});

test('the page is untimed and changes no progress: it never calls the quiz recorders, nor reads the data look-alikes', () => {
  const strip = t =>
    t
      .split('\n')
      .map(l => l.replace(/(^|\s)\/\/.*$/, ''))
      .join('\n');
  // The game, its sibling's shared helpers (lab.js), and Same or different? beside it: one list of what none may call.
  for (const [what, code] of [
    ['proto/oddone.js', strip(SRC)],
    ['proto/lab.js labShots and labSheet', strip(SHARED)]
  ])
    for (const f of [
      'question',
      'answer',
      'recordAnswer',
      'logAnswer',
      'seenAdd',
      'dataLooks',
      'mimPairs',
      'mixedUp',
      'confusable',
      'isClassic',
      'confOf',
      'introAdd',
      'qclockArm',
      'qclockGo',
      'sendReports',
      'syncSoon',
      'store.set'
    ])
      assert.ok(!new RegExp(`\\b${f.replace('.', '\\.')}\\(`).test(code), `${what} calls ${f}`);
  const code = strip(SRC);
  // The pair is the quiz's own duel draw (rule S1), in the game alone: the shared helpers draw no pair.
  assert.ok(!/\bduelPick\(/.test(strip(SHARED)), 'proto/lab.js draws a pair');
  assert.ok(!/UNITS\[SUBJ\.id\]\.pairs\(\)/.test(code), 'the declared pairs alone');
  assert.match(code, /duelPick\(units, keep\)/, "the quiz's own duel draw over the unlocked units");
  assert.match(code, /\bunlocked\(\)/, 'the units the player has unlocked (rule L4)');
  assert.match(code, /labShots\(/, "the draw's own photo choice, through the shared source");
  assert.match(strip(SHARED), /photoSet\(/, "the draw's own photo choice");
  // The subject on screen, never a subject's name (rule S1).
  assert.ok(!/['"](fish|coral|seaslug|corals)['"]|SUBJECTS\[|SUBJ\.id\s*[=!]==/.test(code), 'proto/oddone.js tests which subject it runs');
  // Nothing named before the answer: no unit in an alt or aria-label of a tile, and no figcaption before go().
  const tileFn = code.slice(code.indexOf('const tile ='), code.indexOf('root.innerHTML = `<div class="q bleed qfind'));
  assert.ok(!/uname|unameT|\bof\[|R\.maj|R\.odd/.test(tileFn), 'a tile names its unit before the answer');
  assert.ok(!/figcaption/.test(tileFn));
});

test('registered: the Tools list, the service worker list and the hub icon', () => {
  const sw = read('sw.js');
  assert.match(block(LAB, 'files: [', '],', {file: 'proto/lab.js'}), /'oddone'/);
  assert.match(block(sw, '...[', '].map(f =>', {file: 'sw.js'}), /'oddone'/);
  assert.match(block(LAB, 'const LAB_ICONS = {', '};', {file: 'proto/lab.js'}), /\boddone:/);
});
