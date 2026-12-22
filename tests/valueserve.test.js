require('./slot.js').testGuard();
// The value draw served (docs/LEARNING.md "The value draw served"; REE-492, the engine rewrite's PR 10; model.js SERVE 2,
// quiz.js planValue), built switched off. The question (rule L11): regression and mechanics, what follows from the rules
// alone. With the switch off (SERVE 1, the default) the questions planned and their selection records are byte for byte
// main's on a seeded run; with it on, every question of the photo quiz's draw is the offer the value draw picks among the
// offers over the whole tree, a pair the player mixed up is a duel offer like any other (no Again: Pierre, 2026-12-11 14:51
// Manila, «Le Again disparaît et le seul format qui reste c'est le duel»), served with no miss to trigger it, and the queue
// of mix-ups is never read. quiz.js's own planPhoto and planValue and model.js's own offers, value draw and photo draw run
// here in Node (tests/load.js), the game around them stubbed. Made-up units, photos, players and a made-up state model:
// nothing reaches the real sheet (rule D1), no real name (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  crypto = require('crypto');
const C = require('../core.js');
const {load, modelAlone, fakeDocument, element} = require('./load.js');

// A made-up state model (core/ability.js stateParts' M), as tests/offers.test.js's: the root, the unit, the photo memory,
// a pooled level per format.
const MODEL = {
  v: 'valueserve',
  c: 1.6,
  p: {root: [1, 0.001], unit: [0.8, 0.002], photo: [1.2, 0.05]},
  b: [
    {
      id: 'fmt',
      sign: 1,
      sd: 0.3,
      nodes: {k4: [0.2, 0.01], k3: [0.3, 0.01], k2: [0.5, 0.02], again: [0.4, 0.02], qduel: [0.3, 0.02], typed: [-1, 0.05]}
    }
  ]
};
// The game: six units met of 8 observations each (one photo each, the Colony view), photos from easy to hard; A and B a
// declared look-alike pair; C mixed up with D before this session (C's record: conf), and E with F. serve: model.js
// SERVE; stm: the state model served (none: today's full prediction, the value draw's fallback nv); custom: the units the
// player chose for the custom quiz (none: no custom quiz); tiles: every photo is a tile and quiz.js's own planFind runs
// (none: no Find the X); over: stubs of a case's own, in place of these.
const UNITS6 = ['A', 'B', 'C', 'D', 'E', 'F'];
function game({serve = 1, seed = 1, stm = MODEL, custom = null, tiles = false, over = {}} = {}) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647,
    M = Object.create(Math);
  M.random = rnd;
  const L = {},
    PSTAT = {};
  UNITS6.forEach((n, j) => {
    L[n] = Array.from({length: 8}, (_, i) => ({f: `${n}${i}`, o: `obs-${n}-${i}`}));
    L[n].forEach((p, i) => (PSTAT[p.f] = [-1.5 + 0.4 * i + 0.1 * j, 400]));
  });
  let app = null;
  const stubs = {
    Math: M,
    SERVE: serve,
    stateM: () => stm,
    LEVEL: '~level',
    last: null,
    GX: n => ({levels: 3, views: {wide: L[n]}, dl: [], look: n === 'A' ? ['B'] : n === 'B' ? ['A'] : []}),
    imrFormsOf: () => ['a'],
    gamePics: (n, v) => (v === 'wide' ? L[n] || [] : []),
    VIEWS: [['wide']],
    gamePhotoOk: () => true,
    isCore: () => false,
    level: () => ['new'],
    rankOf: () => '',
    shaky: () => true,
    recent: () => [],
    ability: () => 1,
    genScore: () => 0.3,
    LV_AT: [0.5, 0.8, 0.95],
    pick: a => a[Math.floor(rnd() * a.length)],
    mimTrap: (t, ch) => ch,
    mimUnit: () => null,
    mimDrills: () => null,
    // The planner's world: the photo quiz with every unit met, no card, no comeback, no exam, no typed question by the
    // schedule (the value draw offers typed whatever the schedule says).
    answersSoFar: () => app.n,
    photoQuiz: cur => cur === 'quiz',
    document: {...fakeDocument(), querySelector: () => null},
    $v: {...element(), querySelector: () => ({})},
    CUSTOM_H: 'practice/custom/play',
    customSel: () => custom,
    pool: () => UNITS6,
    unlocked: () => UNITS6,
    holdEase: () => 0,
    rustNow: () => {},
    introStart: () => [],
    noOpen: () => true,
    introReady: () => true,
    introReadyFn: () => () => true,
    introduced: () => true,
    introducedFn: () => () => true,
    introMap: () => ({}),
    closed: () => false,
    cbIn: () => false,
    openRecent: () => [],
    openDue: () => [],
    asked: () => true,
    planFind: () => null,
    examReady: () => false,
    recallAt: () => 1,
    trapsFor: () => 0,
    distractors: (t, play) => play.filter(n => n !== t).slice(0, 3),
    typedP: () => 0,
    confusable: () => false,
    plausibleK: () => 4,
    confTerm: () => 0,
    cover: () => null,
    uname: n => n,
    shuffle: a => a,
    choiceNames: () => false,
    dataLooks: () => [],
    mimPairs: () => [],
    reachPick: pair => pair[0],
    UNITS: {coral: {pairs: () => [['A', 'B']], slate: () => UNITS6}},
    img: () => '',
    qsrc: () => '',
    tileSrc: () => '',
    ownPhoto: () => false,
    AWAY: false,
    Image: function () {}
  };
  if (tiles) {
    UNITS6.forEach(n => L[n].forEach(p => (p.xc = [0, 0, 1, 1])));
    stubs.UNITS.coral.tiles = n => L[n];
    delete stubs.planFind;
    Object.assign(stubs, {unameMany: () => false, unameOne: n => n});
  }
  const pg = load(['model.js', 'quiz.js'], {stubs: {...modelAlone(C.subjectOf('coral')), ...stubs, ...over}});
  app = pg.app;
  Object.assign(app, {
    n: 0,
    P: {
      '~level': {ok: 60, ko: 15, th: 0.6},
      ...Object.fromEntries(UNITS6.map((n, i) => [n, {ok: 6 + i, ko: 3, th: 0.2 * i, h: '1101101', ps: {}}]))
    },
    PSTAT,
    PTM: {},
    PGD: {},
    PCONF: {},
    PMEM: [0, -0.45, -1.1, -1.7],
    PFMT: {}
  });
  app.P.C.conf = {D: 2};
  app.P.E.conf = {F: 1};
  return {app, ctx: pg.page.ctx};
}
// n questions planned one after the other, each shown (its photos join the session's window); due: a pair queued as a
// miss would queue it (quiz.js rematchAdd), due from the first question; cur: the quiz played (the photo quiz; the
// custom quiz, CUSTOM_H). Each: the question as shown and its record.
function play(G, n = 40, due = null, cur = 'quiz') {
  const out = [];
  if (due) G.app.rematch = [{pair: due, at: -5}];
  for (let at = 0; at < n; at++) {
    G.app.n = at;
    const q = G.app.planPhoto(cur, at);
    G.app.seenAdd(q);
    out.push({
      q: JSON.stringify([q[0], q[1], q[2], q[3], (q[4].shown || []).map(p => p.f), q[5] || 0]),
      f: ['again', 'auto', 'findx', 'typed', 'warm'].filter(k => q[k]).join(','),
      sl: q.sl ? JSON.parse(JSON.stringify(q.sl)) : null,
      raw: q
    });
  }
  return out;
}
const digest = L =>
  crypto
    .createHash('sha256')
    .update(L.map(x => x.q + '|' + x.f + '|' + JSON.stringify(x.sl)).join('\n'))
    .digest('hex');

// The off path's pin: this test's seeded run (play below, SERVE 1, the state model served, a pair queued as a miss would
// queue it), computed with this same file (VALUESERVE_PIN=1 prints it) on origin/main at 11cc3741, again at a3aa22ac
// and at acc288d3 (with #1913 on it), then at ac024aa8 (with #1981's learning rate): the same digest. A change that means
// to move the photo quiz's questions or their records with the switch off pins it again and says why.
const MAIN_PIN = 'b2fc55a1932b8d16c3cfa3702c41080fffbe4321dbc17f950b780c728f15aa62';
// The custom quiz's off path, pinned the same way on origin/main: the units A, B and C chosen, the same pair queued.
const CHOSEN = ['A', 'B', 'C'],
  MAIN_PIN_CUSTOM = '4f0e9698da80ed6e9b45418927dfade1a56f608c804b82cd1d3b4ccb5d3d18d8';
const customRun = (serve, n = 40, due = ['C', 'D']) => {
  const G = game({serve, custom: CHOSEN});
  return {G, run: play(G, n, due, G.app.CUSTOM_H)};
};
module.exports = {game, play, digest};
if (process.env.VALUESERVE_PIN) {
  console.log(digest(play(game({serve: 1}), 40, ['C', 'D'])));
  console.log(digest(customRun(1).run));
  return;
}
if (process.env.VALUESERVE_SIM_ONLY) return;

test('switched off (SERVE 1, the default): the questions and their records are main’s on a seeded run', () => {
  const G = game({serve: 1});
  assert.strictEqual(G.app.SERVE, 1);
  assert.strictEqual(G.app.valueOn(), false);
  assert.strictEqual(G.app.SEL_V, 5);
  assert.strictEqual(G.app.OFFER_V, 2);
  const run = play(G, 40, ['C', 'D']);
  // the run is the bracket's: an Again served from the queue, no record with o (the offers are made at the answer)
  assert.ok(
    run.some(x => x.f === 'again'),
    'the Again queued is served'
  );
  assert.ok(run.every(x => x.sl && x.sl.v === 5 && !x.sl.o && !x.sl.vd));
  assert.strictEqual(digest(run), MAIN_PIN);
});

test('switched on (SERVE 2): every question is the offer the value draw picks, its record the offers it was drawn from', () => {
  const G = game({serve: 2});
  assert.strictEqual(G.app.SEL_V, 6);
  assert.strictEqual(G.app.OFFER_V, 3);
  const run = play(G, 40),
    formats = new Set();
  for (const [i, x] of run.entries()) {
    const sl = x.sl,
      o = sl && C.offRead(sl.o),
      vd = sl && C.vdRead(sl.vd);
    assert.ok(o && vd, `question ${i}: its record holds o and vd (${JSON.stringify(sl)})`);
    assert.strictEqual(sl.v, 6);
    assert.ok(JSON.stringify(C.selCheck(sl)) === JSON.stringify(sl), `question ${i}: the sheet keeps the record whole`);
    // the offer served is the one vd names: its unit, its format, its observation; the chance planned is the offer's
    const of = o.of[vd.i],
      q = x.raw;
    assert.strictEqual(of.u, G.app.obsTag(q[1]), `question ${i}: the unit drawn`);
    assert.strictEqual(of.ob, G.app.obsTag(q[4].shown[0].o), `question ${i}: the observation drawn`);
    assert.strictEqual(q.auto ? 'd' : q.typed ? 't' : 'n', of.s, `question ${i}: the format drawn (${of.f})`);
    if (q.auto) assert.strictEqual(of.b, G.app.obsTag(q.pr[1]), `question ${i}: the duel's other unit`);
    formats.add(of.s);
    assert.strictEqual(sl.pp, o.p[vd.i], `question ${i}: the chance planned is the offer's`);
    assert.ok(vd.pr[vd.i] > 0, `question ${i}: the offer served had a chance to be`);
    assert.ok(!q.again && !o.of.some(y => y.s === 'a'), `question ${i}: no Again, served or offered`);
    assert.strictEqual(sl.r, q.auto ? 'duel' : 'draw');
  }
  // names, duels and typed questions all served over the run: the draw's, not a route's
  assert.deepStrictEqual([...formats].sort(), ['d', 'n', 't'], `formats served: ${[...formats]}`);
});

test('switched on: a pair mixed up before is served as a duel with no miss to trigger it, and a pair queued is never read', () => {
  // No answer given at all (so no miss): the pairs mixed up before the session (C-D, E-F) come as duels, from the offers
  // the value draw weighs, beside the look-alike pair A-B. The offers and the draw's number are seeded by the answers
  // count, not by the game's seed, so the questions are run through, not the seeds.
  const pairs = new Set();
  for (let seed = 1; seed <= 2; seed++) {
    const G = game({serve: 2, seed});
    for (const x of play(G, 90)) if (x.raw.auto) pairs.add(x.raw.auto);
    assert.strictEqual(G.app.rematch.length, 0, 'nothing queued');
  }
  assert.deepStrictEqual([...pairs].sort(), ['A|B', 'C|D', 'E|F'], 'the pairs mixed up served as duels, beside the look-alikes');
  // A pair queued as a miss would queue it, due at once: never an Again, the same questions as with nothing queued.
  const a = play(game({serve: 2}), 30, ['C', 'D']),
    b = play(game({serve: 2}), 30);
  assert.ok(a.every(x => !x.raw.again));
  assert.deepStrictEqual(
    a.map(x => x.q + x.f),
    b.map(x => x.q + x.f)
  );
});

// The custom quiz runs on the same engine as the photo quiz; the only difference is the units the player chose to play
// (Pierre, 2026-12-12 06:18 Manila: «le quiz personnalisé il doit aussi tourner sur le nouveau moteur avec les mêmes
// règles que le quiz normal. C'est juste qu'on réduit les genres, on réduit les unités avec lesquelles on travaille»).
// Switched off it is main's; switched on it draws by value among the offers on its units only, with no Again.
test('the custom quiz: switched off, main’s questions and records; switched on, the value draw on the chosen units alone', () => {
  const off = customRun(1);
  assert.ok(
    off.run.some(x => x.raw.again),
    'switch off: the Again queued is served, as today'
  );
  assert.ok(off.run.every(x => !x.sl || (!x.sl.o && !x.sl.vd)));
  assert.strictEqual(digest(off.run), MAIN_PIN_CUSTOM);
  // switched on: each question is the offer vd names, on a chosen unit; the choices and a duel's other side may be any
  // unit unlocked; no Again, served or offered, though a pair was queued
  const {G, run} = customRun(2, 90),
    formats = new Set(),
    asked = new Set(),
    others = new Set();
  for (const [i, x] of run.entries()) {
    const sl = x.sl,
      o = sl && C.offRead(sl.o),
      vd = sl && C.vdRead(sl.vd),
      q = x.raw;
    assert.ok(o && vd, `question ${i}: its record holds o and vd (${JSON.stringify(sl)})`);
    assert.strictEqual(sl.v, 6);
    assert.ok(JSON.stringify(C.selCheck(sl)) === JSON.stringify(sl), `question ${i}: the sheet keeps the record whole`);
    const of = o.of[vd.i];
    assert.ok(CHOSEN.includes(q[1]), `question ${i}: a chosen unit is asked (${q[1]})`);
    assert.strictEqual(of.u, G.app.obsTag(q[1]), `question ${i}: the unit drawn`);
    assert.strictEqual(sl.pp, o.p[vd.i], `question ${i}: the chance planned is the offer's`);
    assert.ok(!q.again && !o.of.some(y => y.s === 'a'), `question ${i}: no Again, served or offered`);
    assert.strictEqual(q.custom, 1, `question ${i}: marked as the custom quiz's`);
    // every offer of the set asks a chosen unit
    const tags = CHOSEN.map(n => G.app.obsTag(n));
    assert.ok(
      o.of.every(y => tags.includes(y.u)),
      `question ${i}: every offer asks a chosen unit`
    );
    formats.add(of.s);
    asked.add(q[1]);
    q[2].forEach(n => CHOSEN.includes(n) || others.add(n));
  }
  assert.deepStrictEqual([...asked].sort(), CHOSEN, 'each chosen unit is asked');
  assert.deepStrictEqual([...formats].sort(), ['d', 'n', 't'], `formats served: ${[...formats]}`);
  assert.ok(others.size > 0, 'wrong choices come from the other units unlocked too');
  assert.strictEqual(G.app.rematch.length, 1, 'the queue is never read');
  // the same questions with nothing queued: no Again's trigger
  assert.deepStrictEqual(
    customRun(2, 90, null).run.map(x => x.q + x.f),
    run.map(x => x.q + x.f)
  );
  // the photo quiz of the same player may ask any unit: the unit set is the only difference
  const all = new Set(play(game({serve: 2}), 90).map(x => x.raw[1]));
  assert.ok([...all].some(n => !CHOSEN.includes(n)));
});

// The bracket's contrast slot (a duel slipped in, else a Find the X) and the value draw, by what planPhoto serves. The
// slot's two chances are set to 0 or 1 (duel, find), so a route that may be taken is taken.
const slot = ({duel = 0, find = 0, ...o}) => {
  const G = game({tiles: true, ...o});
  G.app.CONTRAST.P = duel;
  G.app.FIND.P = find;
  return G;
};
const kindOf = q => (q.findx ? 'findx' : q.auto ? 'duel' : q.again ? 'again' : 'plain');
const kinds = run => run.map(x => kindOf(x.raw));

test('no value draw (SERVE 1): the contrast slot takes a duel first, else a Find the X, spaced; never with a card, in a comeback or with a mix-up queued', () => {
  // a Find the X on the unit drawn, its route in its record, then the gap (CONTRAST.GAP) before the next
  const run = play(slot({find: 1}), 8);
  assert.deepStrictEqual(kinds(run), ['findx', 'plain', 'findx', 'plain', 'findx', 'plain', 'findx', 'plain']);
  run.forEach((x, i) => assert.strictEqual(x.sl.r, i % 2 ? 'draw' : 'findx', `question ${i}: its route`));
  // a duel drawn first keeps its share: the Find the X takes only what it leaves
  const both = kinds(play(slot({duel: 1, find: 1}), 8));
  assert.strictEqual(both[0], 'duel');
  // neither while a mix-up's pair waits for its turn (queued at the question before)
  for (const o of [{find: 1}, {duel: 1}]) {
    const G = slot(o);
    G.app.rematch = [{pair: ['C', 'D'], at: 0}];
    G.app.n = 1;
    assert.strictEqual(kindOf(G.app.planPhoto('quiz', 1)), 'plain', `a mix-up queued: ${JSON.stringify(o)}`);
    // nor in a comeback
    const [w] = play(slot({...o, over: {cbIn: () => true, comebackOf: met => met}}), 1);
    assert.strictEqual(w.raw.warm, 1);
    assert.strictEqual(kindOf(w.raw), 'plain', `a comeback: ${JSON.stringify(o)}`);
    // nor beside a card (the custom quiz asks a unit not met with its card); the same quiz without one takes the slot
    const custom = over => {
      const G = slot({...o, custom: UNITS6, over});
      return play(G, 1, null, G.app.CUSTOM_H)[0].raw;
    };
    const card = custom({introduced: () => false});
    assert.ok(card.intro && card.intro.length, 'the card');
    assert.strictEqual(kindOf(card), 'plain', `a card: ${JSON.stringify(o)}`);
    assert.strictEqual(kindOf(custom({})), o.find ? 'findx' : 'duel', `no card: ${JSON.stringify(o)}`);
  }
});

test('a question the value draw chose (SERVE 2) never takes the contrast slot, at its mastery exam too; with no offer the slot is back', () => {
  // the slot's chances change nothing: every question is the draw's offer
  const on = play(slot({serve: 2, duel: 1, find: 1}), 30);
  assert.ok(on.every(x => x.sl.o && x.sl.vd));
  assert.deepStrictEqual(
    on.map(x => x.q + x.f),
    play(slot({serve: 2}), 30).map(x => x.q + x.f)
  );
  // the unit drawn is at its mastery exam: the exam's question on that unit, not a duel nor a Find the X
  const exam = {examReady: () => true, examTyped: () => false, examSet: n => ({shown: [{f: n + '0', o: `obs-${n}-0`}], hint: null})};
  for (const o of [{find: 1}, {duel: 1}]) {
    const G = slot({serve: 2, ...o, over: exam});
    for (let at = 0; at < 10; at++) {
      G.app.n = at;
      const W = G.app.wholeOffers({at, play: UNITS6}),
        t = W.offers[G.app.valueDraw(W).i].t,
        q = G.app.planPhoto('quiz', at);
      assert.strictEqual(kindOf(q), 'plain', `question ${at}: ${JSON.stringify(o)}`);
      assert.strictEqual(q.sl.r, 'exam');
      assert.strictEqual(q[1], t, `question ${at}: on the unit the value draw chose`);
    }
    // no value-draw result (no offer): the bracket's rule plans the question, its slot included
    const [x] = play(slot({serve: 2, ...o, over: {wholeOffers: () => null}}), 1);
    assert.strictEqual(kindOf(x.raw), o.find ? 'findx' : 'duel', `no offer: ${JSON.stringify(o)}`);
  }
});

// Pierre, 2026-12-11 14:52 Manila: «le duel peut servir à cibler des faiblesses, mais sans trop appuyer dessus jusqu'à ce
// que ça fasse mal». The brake is the model's own, no cap: each miss lowers the chance the state gives the pair, and the
// draw serves a question under the aim less the further under it sits (the tilt toward the aim; the reach of the aim
// where every offer is on one side of it). A player who misses the pair C-D again and again, on both sides: the share of
// the draw its duels get over 200 sets of offers, miss after miss.
function pressed(root, unit, misses) {
  const G = game({serve: 2}),
    app = G.app,
    T = app.bracketAim().Ts,
    out = [];
  app.P['~level'].st = [root, 0.1];
  UNITS6.forEach(n => (app.P[n].st = [unit, 0.3]));
  for (let k = 0; k <= misses; k++) {
    let share = 0,
      p = 0,
      n = 0,
      tilted = 0;
    for (let at = 0; at < 200; at++) {
      const W = app.wholeOffers({at, play: UNITS6}),
        D = app.valueDraw(W, T);
      if (!D.fb) tilted++;
      W.offers.slice(0, W.kept).forEach((o, i) => {
        if (o.s !== 'd' || [o.t, o.b].sort().join('|') !== 'C|D') return;
        share += D.pr[i] / 200;
        p += o.p;
        n++;
      });
    }
    out.push({share, p: p / n, tilted, T});
    for (const t of ['C', 'D']) {
      app.P['~level'].ko++;
      app.P[t].ko++;
      C.stateStep(C.stateParts(C.stateQuestion(MODEL, t, 'qduel', [], ''), app.P, t, undefined, true, 1), false, 0.5, 1);
    }
  }
  return out;
}

test('switched on: a pair missed again and again is let go, by the model alone: its share peaks where its chance meets the aim', () => {
  // A strong player (every question over the aim): the pair's share grows while its chance is still over the aim, the
  // draw targeting the weakness, and falls with every miss once it is under.
  const strong = pressed(3.5, 0.5, 16),
    top = strong.reduce((b, x, i) => (x.share > strong[b].share ? i : b), 0),
    {T} = strong[0];
  assert.ok(strong[0].p > T && strong[16].p < T, 'the misses bring the pair from over the aim to under it');
  assert.ok(top > 0 && strong[top - 1].p >= T && strong[top + 1].p < T, `the peak, after ${top} misses, is where its chance meets the aim`);
  for (let k = top + 1; k <= 16; k++) assert.ok(strong[k].share < strong[k - 1].share, `strong player, miss ${k}: less than before`);
  assert.ok(strong[16].share < strong[top].share / 4, 'let go');
  // A player near the aim: the same shape while the draw is tilted, down to almost nothing.
  const mid = pressed(1.6, 0, 6),
    m = mid.findIndex(x => x.p < T);
  assert.ok(m > 0 && mid.every(x => x.tilted === 200));
  for (let k = m + 1; k <= 6; k++) assert.ok(mid[k].share < mid[k - 1].share, `player near the aim, miss ${k}: less than before`);
  assert.ok(mid[6].share < mid[0].share / 10);
  // A player the state places low (every offer under the aim, no tilt exists): from the second miss on its share falls
  // with every miss, and it never takes the draw: the value chooses among every offer.
  const low = pressed(0.3, 0, 8);
  assert.ok(low.every(x => x.tilted === 0 && x.p < T));
  for (let k = 2; k <= 8; k++) assert.ok(low[k].share < low[k - 1].share, `player under the aim, miss ${k}: less than before`);
  assert.ok(low[8].share < low[0].share && low[0].share < 0.1);
});
