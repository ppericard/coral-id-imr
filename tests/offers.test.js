require('./slot.js').testGuard();
// Complete offers over the whole tree, in shadow (docs/LEARNING.md "Offers over the whole tree"; the decision:
// docs/decisions/2026-12-09-whole-tree-offers-shadow.md; REE-395, the engine rewrite's PR 8): on every photo-quiz question
// the device samples complete questions over every unit met and in play and every format (four names with 0 to 3 traps,
// an Again, a duel, a Find the X, typed), with no unit drawn first, each with the chance it was sampled with and its
// predicted chance, and logs them in the question's selection record (o). Nothing is served from it. The question (rule
// L11): regression and mechanics, what follows from the rules alone: the universe covers every reachable unit and format,
// each cell has the chance its stratum gives it, nothing served or drawn moves it, and the served sequence is the same
// with it or without it. model.js in a vm on the real units of the corals and the fish (tools/ratedworld.js engine), and
// the sea slugs' subject settings on the fish world (rule S1); where quiz.js planPhoto calls it is read in the real page
// (tests/draw.smoke.js). Made-up players, models and numbers only: nothing reaches the real sheet (rule D1), no real name
// (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js'),
  RW = require('../tools/ratedworld.js');

const SUBJECTS = ['coral', 'fish', 'seaslug'];
// The engine of a subject, a player part-way in: twelve units met, each with answers and an ability; three mix-ups (two
// between units met, one with a unit in play never met, one with a unit out of play); the subject's look-alike pairs, tiles
// for six units met and the Find the X's rank (quiz.js findRank), which the vm world has not: F, model.js's own names.
function engine(subject, seed = 1) {
  const fish = subject !== 'coral',
    U0 = RW.unitsOf(fish ? 'fish' : 'coral'),
    W = RW.world(U0, 3),
    U = subject === 'seaslug' ? {...U0, subject: 'seaslug'} : U0,
    {ctx, M} = RW.engine(U, W, {app: 'truth', seed}),
    F = vm.runInContext(
      '({wholeOffers, offerTag, offerCells, offerBuild, offerChance, offerAlloc, nextTarget, photoSet, distractors, introduced,' +
        ' introReady, introAdd, plannedP, selRec, seededRng, dataLooks, OFFERS, OFFER_V, OFFER_M, OFFER_S, obsTag,' +
        ' getLast: () => lastQs, setLast: x => (lastQs = x)})',
      ctx
    ),
    pool = ctx.pool(),
    first = pool.slice(0, 12),
    out = pool.find(n => !first.includes(n));
  ctx.P['~level'] = {ok: 60, ko: 15, th: 0.6};
  F.introAdd(first, true);
  first.forEach((n, i) => (ctx.P[n] = {ok: 4 + i, ko: 2, th: -0.8 + 0.25 * i, h: '1101101', ps: {}}));
  ctx.P[first[0]].conf = {[first[1]]: 2, 'not-in-play': 1};
  ctx.P[first[2]].conf = {[out]: 1};
  ctx.P[first[3]].conf = {[first[0]]: 1};
  const kind = ctx.kindRank(first[0]),
    tiled = first.filter(n => ctx.kindRank(n) === kind).slice(0, 6);
  Object.assign(ctx.UNITS[ctx.SUBJ.id], {
    pairs: () => [
      [first[4], first[5]],
      [first[6], out],
      [first[7], first[7]],
      [first[5], first[4]]
    ],
    tiles: n => (tiled.includes(n) ? (ctx.GX(n).views.wide || []).slice(0, 3) : [])
  });
  ctx.findRank = () => true;
  return {ctx, M, F, U, W, pool, first, out, tiled, met: pool.filter(F.introduced)};
}
// A made-up state model (core/ability.js stateParts' M): the root, the unit, the photo memory, a pooled level per format.
const MODEL = {
  v: 'test',
  c: 0.4,
  p: {root: [1, 0.001], unit: [0.8, 0.002], photo: [1.2, 0.05]},
  b: [
    {
      id: 'fmt',
      sign: 1,
      sd: 0.3,
      nodes: {
        k4: [0.2, 0.01],
        k3: [0.3, 0.01],
        k2: [0.5, 0.02],
        again: [0.4, 0.02],
        qduel: [0.3, 0.02],
        find: [0.1, 0.03],
        typed: [-1, 0.05]
      }
    }
  ]
};
const keyOf = (a, b) => a + '|' + b;
// Values made in the vm are of its realm: compared through JSON.
const J = x => JSON.parse(JSON.stringify(x)),
  same = (a, b, m) => assert.deepStrictEqual(J(a), J(b), m);

test('the record of the offers: packed, read back, checked by the sheet, within its caps', () => {
  const o = {
      v: 1,
      src: 's',
      N: {n: 48, a: 3, d: 2, f: 6, t: 12},
      of: [
        {f: '2', u: 'k3f9a', ob: 'x1b2c'},
        {f: 'a', u: 'k3f9a', ob: 'qz0p1', b: 'lm8n9'},
        {f: 't', u: 'zz001', ob: '00000'}
      ],
      p: [0.8234, 0.6, 0.05],
      sd: [0.714, 1.2, 0.33],
      c: [14, 9, 1],
      mb: '013'
    },
    s = C.offPack(o);
  assert.strictEqual(s, '1s 48,3,2,6,12 2k3f9ax1b2c,ak3f9aqz0p1lm8n9,tzz00100000 .82,.6,.05 .71,1.2,.33 14,9,1 013');
  assert.deepStrictEqual(C.offRead(s), {
    v: 1,
    src: 's',
    N: o.N,
    of: [
      {f: '2', s: 'n', u: 'k3f9a', ob: 'x1b2c'},
      {f: 'a', s: 'a', u: 'k3f9a', ob: 'qz0p1', b: 'lm8n9'},
      {f: 't', s: 't', u: 'zz001', ob: '00000'}
    ],
    p: [0.82, 0.6, 0.05],
    sd: [0.71, 1.2, 0.33],
    c: [14, 9, 1],
    mb: '013'
  });
  // today's scorer: no spread
  const e = C.offPack({...o, src: 'e', sd: null});
  assert.strictEqual(e.split(' ')[4], '-');
  assert.strictEqual(C.offRead(e).sd, null);
  // what does not read
  [
    '',
    s.replace('1s', '1x'),
    s.replace('48,3,2,6,12', '48,3,2,6'),
    s.replace('48,3,2,6,12', '48,0,2,6,12'), // an Again offered from a stratum of no cell
    s.replace('2k3f9a', '4k3f9a'),
    s.replace('ak3f9aqz0p1lm8n9', 'ak3f9aqz0p1'), // an Again without its other unit
    s.replace('tzz00100000', 'tzz00100000lm8n9'), // typed with one
    s.replace('.82,.6,.05', '.82,1.6,.05'),
    s.replace(' 013', ' 01'),
    s.replace('14,9,1', '14,0,1'),
    e.replace(' - ', ' .7,.6,.5 '),
    s.replace(' .71,1.2,.33 ', ' - '),
    s + ' x',
    '1s 1,0,0,0,0 ' +
      Array(13).fill('0aaaaabbbbb').join(',') +
      ' ' +
      Array(13).fill('.5').join(',') +
      ' ' +
      Array(13).fill('1').join(',') +
      ' ' +
      Array(13).fill('1').join(',') +
      ' ' +
      '0'.repeat(13)
  ].forEach(bad => assert.strictEqual(C.offRead(bad), null, bad));
  // the sheet keeps it last in the record, and drops a record whose o does not read
  const rec = {v: 4, t: 0.85, r: 'draw', pp: 0.84, pd: 0.84, pl: 'abcd1234', o: s};
  assert.deepStrictEqual(C.selCheck(rec), rec);
  assert.deepStrictEqual(Object.keys(C.selCheck({o: s, ...rec})), Object.keys(rec));
  assert.strictEqual(C.selCheck({...rec, o: s.slice(0, -1)}), null);
  // the longest record the bracket sends (tests/selrecord.test.js) with an o of OFF_MAX characters stays under SEL_MAX
  const X = 0.1234567,
    id = 'coral:species:' + 'x'.repeat(19),
    longest = {
      v: 4,
      t: 0.85,
      ta: 0.88,
      r: 'draw',
      pp: 0.84,
      pd: 0.84,
      of: [0.71, 0.84, 0.93],
      g: C.genPack({gv: 1, ob: ['a1b2c', '00z9x', 'qqqqq'], si: [X / 1000, X / 1000, X / 1000], mb: '013', cq: 1}, [X, X, X]),
      bf: 'hard',
      s0: [id, 0.71],
      r0: 'again',
      sa: [id, 0.8],
      sb: [id, 0.81],
      fb: 'near',
      pl: 'abcd1234',
      // the marks of the offers' inputs at their longest (below, "the marks in the record")
      ps: 'a1b2c3',
      mt: 'a1b2c3',
      md: 'a1b2c3',
      fl: 'know',
      im: 1
    },
    big = {v: 1, src: 's', N: {n: 99999, a: 99999, d: 99999, f: 99999, t: 99999}, of: [], p: [], sd: [], c: [], mb: ''};
  for (let i = 0; i < C.OFF_N; i++) {
    const nx = {
      ...big,
      of: [...big.of, {f: 'a', u: 'aaaaa', ob: 'bbbbb', b: 'ccccc'}],
      p: [...big.p, 0.12],
      sd: [...big.sd, 12.34],
      c: [...big.c, 99999],
      mb: big.mb + '3'
    };
    if (!C.offPack(nx)) break;
    Object.assign(big, nx);
  }
  const ob = C.offPack(big);
  assert.ok(ob && ob.length <= C.OFF_MAX && big.of.length >= 6, `${big.of.length} offers at their longest: ${ob.length}`);
  // with o at OFF_MAX characters
  const at = JSON.stringify({...longest, o: ob}).length + C.OFF_MAX - ob.length;
  assert.ok(at <= C.SEL_MAX, `${at} characters`);
  assert.deepStrictEqual(C.selCheck({...longest, o: ob}), {...longest, o: ob});
  // and the value draw's vd at its longest (VD_MAX: OFF_N chances of 5 characters, two-digit version and index): the cap
  // is that sum, to the character
  const n = big.of.length,
    vd = C.vdPack({v: 99, i: n - 1, pr: [...Array(n - 1).fill(0.0001), 1 - 0.0001 * (n - 1)], fb: 'one'}),
    full = at + JSON.stringify({vd: 'x'.repeat(C.VD_MAX)}).length - 1;
  assert.ok(vd, 'a vd for the longest o');
  assert.strictEqual(full, C.SEL_MAX, `the longest record with o and vd: ${full} characters`);
  assert.deepStrictEqual(C.selCheck({...longest, o: ob, vd}), {...longest, o: ob, vd});
});

test("the value draw's text vd: packed, read back, checked by the sheet only beside its o", () => {
  const s = C.vdPack({v: 1, i: 3, pr: [0.12041, 0.00031, 0, 0.61126, 0.26802, 0], fb: ''});
  assert.strictEqual(s, '1 3 .1204,.0003,0,.6113,.268,0 -');
  same(C.vdRead(s), {v: 1, i: 3, pr: [0.1204, 0.0003, 0, 0.6113, 0.268, 0], fb: ''});
  assert.strictEqual(C.vdRead('1 0 1 one').fb, 'one');
  assert.strictEqual(C.vdRead('1 1 .25,.75 nv').fb, 'nv');
  [
    '',
    '1 3 .1204,.0003,0,.6113,.268,0',
    '0 0 1 -',
    '1 2 .5,.5 -', // the index past the offers
    '1 0 .5,.4 -', // the chances do not sum to 1
    '1 0 .12345,.87655 -',
    '1 0 1 gap',
    '1 0 ' +
      Array(C.OFF_N + 1)
        .fill('0')
        .join(',') +
      ' -'
  ].forEach(bad => assert.strictEqual(C.vdRead(bad), null, bad));
  // the sheet keeps it after o when it has one chance for each of o's offers; else the record is left out
  const o = C.offPack({
      v: 2,
      src: 'e',
      N: {n: 8, a: 0, d: 0, f: 0, t: 2},
      of: [
        {f: '0', u: 'aaaaa', ob: 'bbbbb'},
        {f: 't', u: 'aaaaa', ob: 'ccccc'}
      ],
      p: [0.8, 0.4],
      sd: null,
      c: [3, 3],
      mb: '00'
    }),
    rec = {v: 5, t: 0.85, r: 'draw', pp: 0.84, pl: 'abcd1234', o, vd: '1 0 .25,.75 -'};
  assert.deepStrictEqual(C.selCheck(rec), rec);
  assert.strictEqual(C.selCheck({...rec, vd: '1 0 1 -'}), null, 'one chance for two offers');
  assert.strictEqual(C.selCheck({...rec, o: undefined}), null, 'no o');
});

for (const subject of SUBJECTS) {
  test(`${subject}: the universe is every unit met and in play in every format, with no gate of today's schedule`, () => {
    const E = engine(subject),
      {F, ctx, first, out, tiled} = E,
      Cs = F.offerCells(E.pool),
      units = E.pool.filter(F.introReady);
    same(Cs.units, units);
    assert.ok(units.length >= 12, 'twelve units met at least: ' + units.length);
    assert.strictEqual(Cs.n, 4 * units.length, 'four name cells a unit: 0 to 3 traps');
    same(Cs.t, units, 'typed on every unit met, whatever its typed share');
    // the Again: each side met of a pair mixed up, the other in play and open; never a unit out of play
    const again = new Set(Cs.a.map(([a, b]) => keyOf(a, b)));
    const want = [
      keyOf(first[0], first[1]),
      keyOf(first[1], first[0]),
      keyOf(first[2], out),
      keyOf(first[3], first[0]),
      keyOf(first[0], first[3])
    ];
    assert.deepStrictEqual([...again].sort(), want.sort());
    assert.ok(!Cs.a.some(([a, b]) => a === 'not-in-play' || b === 'not-in-play'));
    // the duels: each side of a look-alike pair both met, each pair once; none with a unit not met, none of one unit (the
    // look-alikes from the data too: the sea slugs' seeded ones)
    const duels = new Set([keyOf(first[4], first[5]), keyOf(first[5], first[4])]);
    F.dataLooks(E.pool)
      .filter(([a, b]) => units.includes(a) && units.includes(b))
      .forEach(([a, b]) => (duels.add(keyOf(a, b)), duels.add(keyOf(b, a))));
    same(Cs.d.map(([a, b]) => keyOf(a, b)).sort(), [...duels].sort());
    // Find the X: the units met with tiles whose class has four
    same(Cs.f, tiled);
    // the record's counts are the universe's
    const W = F.wholeOffers({at: 3, play: E.pool, M: null, c: ''}),
      R = C.offRead(W.rec);
    assert.deepStrictEqual(R.N, {n: Cs.n, a: Cs.a.length, d: Cs.d.length, f: Cs.f.length, t: Cs.t.length});
    // the data's part is read once per subject and data version: the subject's pairs not again at the next question
    const p0 = ctx.UNITS[ctx.SUBJ.id].pairs;
    let reads = 0;
    ctx.UNITS[ctx.SUBJ.id].pairs = () => (reads++, p0());
    vm.runInContext('OFFER_DATA = null', ctx);
    F.wholeOffers({at: 4, play: E.pool, M: null, c: ''});
    F.wholeOffers({at: 5, play: E.pool, M: null, c: ''});
    assert.strictEqual(reads, 1);
    // fewer than four of a class with tiles: no Find the X
    const t3 = tiled.slice(0, 3);
    ctx.UNITS[ctx.SUBJ.id].tiles = n => (t3.includes(n) ? (ctx.GX(n).views.wide || []).slice(0, 2) : []);
    vm.runInContext('OFFER_DATA = null', ctx); // read per data version: a new one
    same(F.offerCells(E.pool).f, []);
  });

  test(`${subject}: each stratum gives its share and draws its cells uniformly; every cell is sampled; nothing is drawn first`, () => {
    const E = engine(subject),
      {F} = E,
      Cs = F.offerCells(E.pool),
      N = {n: Cs.n, a: Cs.a.length, d: Cs.d.length, f: Cs.f.length, t: Cs.t.length},
      m = F.offerAlloc(N),
      seen = {},
      byUnit = {},
      runs = 500;
    assert.strictEqual(
      Object.values(m).reduce((a, x) => a + x, 0),
      Math.min(
        F.OFFER_M,
        Object.values(N).reduce((a, x) => a + x, 0)
      )
    );
    F.OFFER_S.forEach(s => assert.ok(m[s] >= 1 && m[s] <= N[s], `${s}: ${m[s]} of ${N[s]}`));
    for (let at = 0; at < runs; at++) {
      const W = F.wholeOffers({at, play: E.pool, M: null, c: ''}),
        R = C.offRead(W.rec);
      F.OFFER_S.forEach(s => assert.strictEqual(R.of.filter(x => x.s === s).length, m[s], `${s} at ${at}`));
      W.offers.forEach(o => {
        const k = o.s + ':' + o.f + ':' + o.t + ':' + o.b;
        seen[k] = (seen[k] || 0) + 1;
        if (o.s === 'n') byUnit[o.t] = (byUnit[o.t] || 0) + 1;
      });
    }
    // every cell of the universe was sampled
    const cells = [
      ...Cs.units.flatMap(n => [0, 1, 2, 3].map(t => 'n:' + t + ':' + n + ':')),
      ...Cs.a.map(([a, b]) => 'a:a:' + a + ':' + b),
      ...Cs.d.map(([a, b]) => 'd:d:' + a + ':' + b),
      ...Cs.f.map(n => 'f:f:' + n + ':'),
      ...Cs.t.map(n => 't:t:' + n + ':')
    ];
    cells.forEach(k => assert.ok(seen[k] > 0, 'never sampled: ' + k));
    assert.deepStrictEqual(Object.keys(seen).sort(), cells.sort(), 'and nothing else');
    // within a stratum the cells come up alike (each m / N of the questions), not by the draw's weights
    const exp = (runs * m.n) / Cs.units.length,
      counts = Cs.units.map(n => byUnit[n] || 0);
    counts.forEach(x => assert.ok(Math.abs(x - exp) < 0.5 * exp, `names: ${counts} for ${exp.toFixed(0)} each`));
    // nothing is drawn first: the offers do not move with what was served, the last questions or the game's numbers
    const a = F.wholeOffers({at: 77, play: E.pool, M: null, c: ''}).rec;
    F.setLast(E.first.slice(0, 4));
    E.ctx.last = E.first[5];
    for (let i = 0; i < 20; i++) E.ctx.Math.random();
    F.nextTarget(E.met);
    assert.strictEqual(F.wholeOffers({at: 77, play: E.pool, M: null, c: ''}).rec, a);
    // and move with the answers count
    assert.notStrictEqual(F.wholeOffers({at: 78, play: E.pool, M: null, c: ''}).rec, a);
  });

  test(`${subject}: the generator writes nothing, reads no number of the game's and gives Math.random back`, () => {
    const E = engine(subject),
      {F, ctx} = E;
    let draws = 0,
      writes = 0;
    const rnd = ctx.Math.random,
      set = ctx.store.set,
      count = () => (draws++, rnd());
    ctx.Math.random = count;
    ctx.store.set = (...a) => (writes++, set(...a));
    const before = JSON.stringify([ctx.P, ctx.Q, F.getLast(), vm.runInContext('[last, SEENQ.length]', ctx)]);
    const W = F.wholeOffers({at: 12, play: E.pool, M: MODEL, c: ''});
    assert.ok(W && W.offers.length >= F.OFFER_M - 1, 'offers');
    assert.strictEqual(ctx.Math.random, count, 'Math.random given back');
    ctx.Math.random = rnd;
    ctx.store.set = set;
    assert.strictEqual(draws, 0, 'Math.random never read');
    assert.strictEqual(writes, 0, 'no key written');
    assert.strictEqual(JSON.stringify([ctx.P, ctx.Q, F.getLast(), vm.runInContext('[last, SEENQ.length]', ctx)]), before);
    // a builder that throws gives Math.random back too
    const d0 = vm.runInContext('distractors', ctx);
    vm.runInContext('distractors = () => { throw new Error("x"); }', ctx);
    assert.throws(() => F.wholeOffers({at: 13, play: E.pool, M: null, c: ''}));
    vm.runInContext('distractors = __d0', Object.assign(ctx, {__d0: d0}));
    assert.strictEqual(ctx.Math.random, rnd);
  });

  test(`${subject}: the served sequence on a seed is the same with the offers made after each question and without them`, () => {
    // Two engines on one seed play 60 questions: the draw, its photos and its choices (which draw at random), the answer
    // (right or wrong in a fixed pattern, scored by the app's scorer). One arm also makes the offers after each question.
    const play = offers => {
      const E = engine(subject, 7),
        out = [];
      let calls = 0;
      const rnd = E.ctx.Math.random;
      E.ctx.Math.random = () => (calls++, rnd());
      for (let i = 0; i < 60; i++) {
        const t = E.F.nextTarget(E.met),
          set = E.F.photoSet(t),
          chs = [t, ...E.F.distractors(t, E.pool, 3, E.F.introduced)];
        if (offers) E.F.wholeOffers({at: i, play: E.pool, M: i % 2 ? MODEL : null, c: ''});
        const ok = i % 3 !== 0,
          q = C.scoreInputs(
            {t, c: ok ? t : chs[1], ok, k: 4, chs, seen: set.shown, unseen: null, fx: null, R: 1, Rc: 1, mq: 'quiz', timed: false},
            {
              unit: n => E.ctx.GX(n),
              single: E.M.PICKD.SINGLE,
              photoDiff: E.ctx.photoDiff,
              famOf: E.M.famOf,
              confTerm: E.M.confTerm,
              pgLook: E.M.pgLook,
              startP: E.M.startP,
              genusDiff: E.M.genusDiff
            }
          );
        C.scoreAnswer(E.ctx.P, {...q, dom: true});
        out.push([t, set.shown.map(p => p.f).join(' '), chs.join(' ')]);
      }
      return {out, calls, P: JSON.stringify(E.ctx.P)};
    };
    const a = play(false),
      b = play(true);
    assert.deepStrictEqual(b.out, a.out, 'the same units, photos and choices');
    assert.strictEqual(b.calls, a.calls, 'the same random numbers drawn');
    assert.strictEqual(b.P, a.P, 'the same progress');
  });

  test(`${subject}: an offer's chance is the scorer's own on that question: today's full prediction, or the state's with its spread`, () => {
    const E = engine(subject),
      {F, ctx} = E;
    // today's scorer (no state model): plannedP's pp on the offer's photos, choices, format and mode
    const W = F.wholeOffers({at: 5, play: E.pool, M: null, c: ''});
    assert.strictEqual(C.offRead(W.rec).src, 'e');
    W.offers.forEach(o => {
      assert.strictEqual(o.p, F.plannedP(o.t, o.chs, o.k, !isFinite(o.k), o.shown, o.mq, 1).pp);
      assert.strictEqual(o.sd, null);
    });
    // the state: the chance scoreAnswer gives before the answer, on the same question, under the same model
    const S = F.wholeOffers({at: 5, play: E.pool, M: MODEL, c: ''}),
      R = C.offRead(S.rec);
    assert.strictEqual(R.src, 's');
    const fmts = new Set();
    S.offers.forEach((o, i) => {
      const P = JSON.parse(JSON.stringify(ctx.P)),
        x = C.scoreInputs(
          {t: o.t, c: o.t, ok: true, k: o.k, chs: o.chs, seen: o.shown, unseen: null, fx: null, R: 1, Rc: 1, mq: o.mq, timed: false},
          {
            unit: n => ctx.GX(n),
            single: E.M.PICKD.SINGLE,
            photoDiff: ctx.photoDiff,
            famOf: E.M.famOf,
            confTerm: E.M.confTerm,
            pgLook: E.M.pgLook,
            startP: E.M.startP,
            genusDiff: E.M.genusDiff,
            state: y => C.stateQuestion(MODEL, y.t, C.fmtOf(y.mq, y.chs.length), y.seen, '')
          }
        ),
        res = C.scoreAnswer(P, {...x, dom: true});
      assert.ok(Math.abs(res.e - o.p) < 1e-12, `${o.mq} on ${o.t}: scored ${res.e}, offered ${o.p}`);
      assert.ok(o.sd > 0 && Math.abs(R.sd[i] - Math.round(o.sd * 100) / 100) < 1e-9);
      assert.ok(Math.abs(R.p[i] - o.p) <= 0.005 + 1e-9);
      fmts.add(C.fmtOf(o.mq, o.chs.length));
    });
    // typed has no guess part: a typed offer's chance is under its 4-name one's on the same photos
    const t = S.offers.find(o => o.s === 't');
    assert.ok(t && t.p < F.offerChance({...t, chs: [t.t, ...E.first.filter(n => n !== t.t).slice(0, 3)], k: 4, mq: 'quiz'}, MODEL, '').p);
    assert.ok(fmts.size >= 3, [...fmts].join());
  });

  test(`${subject}: an Again is an offer like any other: there from the mix-up on, its chance moved by the photo memory`, () => {
    const E = engine(subject),
      {F, ctx} = E;
    // right after the mix-up (no queue, no spacing): the answers count does not hold it back
    for (const at of [0, 1, 2]) assert.ok(C.offRead(F.wholeOffers({at, play: E.pool, M: MODEL, c: ''}).rec).N.a > 0);
    const Cs = F.offerCells(E.pool),
      i = Cs.a.findIndex(([a, b]) => a === E.first[0] && b === E.first[1]),
      o = F.offerBuild('a', i, Cs, E.pool, F.introduced, F.seededRng(9)),
      key = C.stateQuestion(MODEL, o.t, 'again', o.shown, '').ph[0],
      G = ctx.P['~level'],
      chance = () => F.offerChance(o, MODEL, '').p,
      fresh = chance();
    same([o.chs, o.k, o.mq], [[E.first[0], E.first[1]], 2, 'quiz|k2']);
    // the photo missed just now: its memory part below 0 lowers the chance, and goes back as the answers pass (the answer
    // clock, the model's rate): when the same photo is worth asking again follows from the prediction, not from a rule
    G.sm = {[key]: [-1.5, 0.2, G.ok + G.ko]};
    const now = chance();
    G.ok += 40;
    const later = chance();
    assert.ok(now < fresh - 0.05, `missed ${now}, new ${fresh}`);
    assert.ok(later > now && later < fresh, `later ${later}`);
  });

  test(`${subject}: the record carries the offers last, left out when it would pass the sheet's cap; OFFERS turns it off`, () => {
    const E = engine(subject),
      {F, ctx} = E,
      sl = {v: 4, t: 0.85, r: 'draw', pp: 0.8, pl: 'abcd1234'},
      q = Object.assign(['quiz', E.first[0], [], '', {}], {sl: {...sl}});
    F.offerTag(q, 9, E.pool);
    // with the marks of its inputs (model.js offerMarks): pl then the offers' units in play; no model served, no
    // first-launch answer, no IMR answer here; then what the value draw would have served of them (vd: with no model, the
    // offer nearest the aim)
    assert.deepStrictEqual(Object.keys(q.sl), [...Object.keys(sl), 'ps', 'mt', 'o', 'vd']);
    assert.strictEqual(q.sl.pl, vm.runInContext('poolStamp', ctx)(E.pool));
    assert.deepStrictEqual(C.selCheck({...q.sl, pd: 0.8}), {...q.sl, pd: 0.8});
    const D = C.vdRead(q.sl.vd);
    assert.ok(D.fb === 'nv' && D.pr.length === C.offRead(q.sl.o).of.length && D.pr[D.i] > 0, q.sl.vd);
    // a cap with room for o and not for vd: o without vd
    const cap0 = ctx.SEL_MAX,
      qv = Object.assign(['quiz', E.first[0], [], '', {}], {sl: {...sl}});
    ctx.SEL_MAX = JSON.stringify({...q.sl, vd: undefined, pd: 0.55}).length;
    F.offerTag(qv, 9, E.pool);
    ctx.SEL_MAX = cap0;
    assert.deepStrictEqual(Object.keys(qv.sl), [...Object.keys(sl), 'ps', 'mt', 'o']);
    // a question with no record gets none
    const q0 = ['quiz', E.first[0], [], '', {}];
    F.offerTag(q0, 9, E.pool);
    assert.ok(!('sl' in q0));
    // past the cap (SEL_MAX), the record as it was: the sheet would drop it whole
    const cap = ctx.SEL_MAX;
    ctx.SEL_MAX = JSON.stringify({...sl, pd: 0.55}).length + 20; // under any o

    const q2 = Object.assign(['quiz', E.first[0], [], '', {}], {sl: {...sl}});
    F.offerTag(q2, 9, E.pool);
    ctx.SEL_MAX = cap;
    assert.deepStrictEqual(q2.sl, sl);
    assert.strictEqual(F.OFFERS, 1);
    assert.strictEqual(F.OFFER_V, 2);
  });
}

// Codex on #1857: a Find the X is offered only on a unit whose class leaves it three other labels (two units of one label
// make one choice, as distractors keeps them), so every one has its four tiles, as quiz.js planFind requires; and the
// labels the data's part keeps are read again when the player's IMR answer changes them.
test("fish: a Find the X only where its four tiles' labels differ; the labels kept per IMR answer", () => {
  const E = engine('fish'),
    {F, ctx, tiled} = E,
    D = vm.runInContext('offerData', ctx),
    label = (L, name) => L.forEach(n => (ctx.GX(n).name = name)),
    check = () => {
      vm.runInContext('OFFER_DATA = null', ctx);
      const Cs = F.offerCells(E.pool),
        ready = vm.runInContext('introReadyFn()', ctx);
      tiled.forEach(t => {
        const k = Cs.fx.find(x => x[0] === t)[1],
          alts = F.distractors(
            t,
            Cs.fx.filter(x => x[0] !== t && x[1] === k).map(x => x[0]),
            3,
            ready,
            false
          );
        assert.strictEqual(Cs.f.includes(t), alts.length === 3, `${t}: ${alts.length} alternatives`);
      });
      for (let at = 0; at < 30; at++)
        F.wholeOffers({at, play: E.pool, M: null, c: ''})
          .offers.filter(o => o.s === 'f')
          .forEach(o => assert.strictEqual(o.chs.length, 4));
      return Cs.f;
    };
  assert.strictEqual(check().length, tiled.length);
  label(tiled.slice(0, 2), 'Twospot wrasse'); // one label on two units: still three others for each
  assert.strictEqual(check().length, tiled.length);
  label(tiled.slice(0, 4), 'Twospot wrasse'); // four on one label, two others: no Find the X can show four
  assert.deepStrictEqual(check().length, 0);
  // the IMR answer is part of what the labels are kept under
  vm.runInContext('OFFER_DATA = null', ctx);
  ctx.imrNow = () => false;
  const d0 = D();
  assert.strictEqual(D(), d0);
  assert.ok((ctx.SUBJ.names || []).includes('cn'), 'the fish name species by their common names');
  ctx.imrNow = () => true;
  assert.notStrictEqual(D(), d0, 'read again under the other answer');
});

// The offers read the data already loaded and never start or hold a subject's data load (app.js treeLoad, treeHome, a
// subject's UNITS load or get, setSubject): the read ahead runs in the draw's idle fill, at start-up too, while a subject's
// file may be failing (tests/fish.smoke.js "fish.json cannot come at start-up").
for (const subject of SUBJECTS)
  test(`${subject}: the offers, read ahead or made, never start a subject's data load`, () => {
    const E = engine(subject),
      {F, ctx} = E,
      asked = [],
      U = ctx.UNITS[ctx.SUBJ.id],
      spy = name => () => (asked.push(name), Promise.reject(new Error('no load here')));
    Object.assign(U, {load: spy('UNITS load'), home: spy('UNITS home'), get: {f: spy('get f'), ph: spy('get ph'), gm: spy('get gm')}});
    ['treeLoad', 'treeHome', 'setSubject', 'subjectLoad', 'treeAt'].forEach(n => (ctx[n] = spy(n)));
    vm.runInContext('OFFER_DATA = null; OFFER_U = null;', ctx);
    const warm = vm.runInContext('offerWarm', ctx);
    E.pool.forEach(n => warm(n));
    warm(null, E.pool);
    F.wholeOffers({at: 9, play: E.pool, M: MODEL, c: ''});
    F.offerTag(Object.assign(['quiz', E.first[0], [], '', {}], {sl: {v: 4, t: 0.85, r: 'draw', pp: 0.8}}), 9, E.pool);
    assert.deepStrictEqual(asked, []);
    // and in the source: no offer function names a load
    const src = fs.readFileSync(path.join(__dirname, '..', 'model.js'), 'utf8'),
      at = src.indexOf('// Complete offers over the whole tree, in shadow'),
      end = src.indexOf('\n// Player ability per genus', at),
      part = src.slice(at, end);
    assert.ok(at > 0 && end > at);
    assert.ok(!/\b(treeLoad|treeHome|setSubject|subjectLoad|treeAt)\(|\.load\(|\.home\(|\.get\.(f|ph|gm)\(/.test(part), 'a load named');
  });

// The data's part read ahead in idle time (model.js offerWarm, from app.js drawFillStep as it fills the draw's data): the
// question after it reads none of it again, and its offers are the same bytes as without it.
for (const subject of ['coral', 'fish']) {
  test(`${subject}: the offers' data part filled ahead gives the same offers and is not read again at the answer`, () => {
    const E = engine(subject),
      {F, ctx} = E,
      run = () => F.wholeOffers({at: 21, play: E.pool, M: MODEL, c: ''}).rec;
    vm.runInContext('OFFER_DATA = null; OFFER_U = null;', ctx);
    const cold = run(),
      warm = vm.runInContext('offerWarm', ctx);
    vm.runInContext('OFFER_DATA = null; OFFER_U = null;', ctx);
    E.pool.forEach(n => warm(n));
    warm(null, E.pool);
    let reads = 0;
    const fr = ctx.findRank,
      gx = ctx.GX;
    ctx.findRank = n => (reads++, fr(n));
    ctx.GX = n => (reads++, gx(n));
    // the universe alone (the offers' own builders read the records as ever)
    vm.runInContext('OFFER_U = null', ctx);
    F.offerCells(E.pool);
    ctx.GX = gx;
    assert.strictEqual(reads, 0, 'nothing of the data read again');
    ctx.findRank = fr;
    vm.runInContext('OFFER_U = null', ctx);
    assert.strictEqual(run(), cold);
  });
}

// Why the offers are made on the device and not regenerated offline from the answer log (Pierre, 2026-12-09 20:38 Manila:
// offline only if it is reproducible): the same player records, which a replay of the log rebuilds, give other offers
// when an input the log does not hold differs: the pooled pairs' reply the device had, a card shown with no answer yet,
// a setting that changes the units in play. Same records and same inputs: the same offers, byte for byte. Each such input
// moves its own mark in the record (model.js offerMarks; docs/decisions/2026-12-10-offer-inputs-logged.md): ps the pooled
// statistics, mt the units met and ready, pl the units in play, md the model served; the others stay.
for (const subject of ['coral', 'fish']) {
  test(`${subject}: the offers are not a function of the answer log alone: the device's other inputs move them and their marks`, () => {
    const W = (E, play = E.pool, M = MODEL) => {
        vm.runInContext('OFFER_DATA = null; OFFER_U = null;', E.ctx);
        return E.F.wholeOffers({at: 40, play, M, c: ''});
      },
      rec = (E, play) => W(E, play).rec,
      A = engine(subject),
      B = engine(subject);
    B.ctx.P = JSON.parse(JSON.stringify(A.ctx.P)); // the same records, as a replay of the same log gives
    const base = rec(A),
      m0 = J(W(A).marks),
      moved = (m, k) =>
        assert.deepStrictEqual(
          ['pl', 'ps', 'mt', 'md'].filter(x => m[x] !== m0[x]),
          [k],
          `only ${k} moves: ${JSON.stringify(m)} against ${JSON.stringify(m0)}`
        );
    assert.strictEqual(rec(B), base, 'same records, same inputs: the same offers');
    assert.deepStrictEqual(J(W(B).marks), m0, 'and the same marks');
    assert.ok(
      ['pl', 'ps', 'mt', 'md'].every(k => /^[0-9a-z]{6,8}$/.test(m0[k])),
      JSON.stringify(m0)
    );
    // the pooled pairs the device last had (?stats=1 conf): when it fetched them is not logged
    const [u, v] = A.first;
    vm.runInContext(`PCONF = ${JSON.stringify({[u < v ? u + '|' + v : v + '|' + u]: [400, 300]})}`, B.ctx);
    assert.notStrictEqual(rec(B), base, 'another pooled-pairs reply');
    moved(J(W(B).marks), 'ps');
    vm.runInContext('PCONF = {}', B.ctx);
    assert.strictEqual(rec(B), base);
    // a card shown (with the first cards: asked at once), its unit not asked yet: cards are not answers
    B.F.introAdd([B.out], true);
    assert.notStrictEqual(rec(B), base, 'a card shown');
    moved(J(W(B).marks), 'mt');
    // a setting that takes a unit out of play (the opt-in sets, the species level): not in the log
    const fewer = A.pool.filter(n => n !== A.first[11]);
    assert.notStrictEqual(rec(A, fewer), base, 'one unit fewer in play');
    // (the unit out of play was met: the units met and ready move with it)
    assert.notStrictEqual(J(W(A, fewer).marks).pl, m0.pl);
    // no model served: no md, and the chances today's
    const nm = J(W(A, A.pool, null).marks);
    assert.ok(nm.md === '' && nm.pl === m0.pl && nm.ps === m0.ps && nm.mt === m0.mt, JSON.stringify(nm));
  });
}

// The pool's order (Codex on #1875): app.js spPlay and sciPlay put the species met first, so a pool's members can come in
// another order with the same records. The offers read the units in play sorted (model.js offerPlay, OFFER_V 2), so two
// pools with the same members in different orders give the same offers and the same pl, which names the pool whatever
// its order; another member still moves both.
for (const subject of ['coral', 'fish']) {
  test(`${subject}: the offers and pl do not move with the pool's order`, () => {
    const E = engine(subject),
      W = play => {
        vm.runInContext('OFFER_DATA = null; OFFER_U = null;', E.ctx);
        return E.F.wholeOffers({at: 40, play, M: MODEL, c: ''});
      },
      a = W(E.pool),
      rev = W([...E.pool].reverse()),
      // the units met last first, then the rest (spPlay's order)
      met = E.pool.filter(n => E.met.includes(n)),
      moved = W([...met.slice().reverse(), ...E.pool.filter(n => !met.includes(n))]);
    for (const b of [rev, moved]) {
      assert.strictEqual(b.rec, a.rec, 'the same offers');
      assert.strictEqual(b.marks.pl, a.marks.pl, 'the same pl');
      assert.deepStrictEqual(J(b.marks), J(a.marks));
    }
    const fewer = W(E.pool.filter(n => n !== E.first[11]));
    assert.ok(fewer.rec !== a.rec && fewer.marks.pl !== a.marks.pl, 'another member: other offers, another pl');
  });
}

test('the marks in the record: checked by the sheet, a bad one refusing the record, an unknown key left out, within the cap', () => {
  const rec = {v: 4, r: 'draw', pl: 'abcd1234', ps: 'a1b2c3', mt: '00zz99', md: 'q1w2e3', fl: 'imr', im: 1};
  assert.deepStrictEqual(C.selCheck(rec), rec);
  assert.deepStrictEqual(Object.keys(C.selCheck({...rec, zz: 1})), Object.keys(rec));
  [
    ['ps', 'a1b2c'],
    ['ps', 'A1B2C3'],
    ['mt', 1],
    ['md', 'a1b2c3d'],
    ['fl', 'expert'],
    ['im', 0],
    ['im', true]
  ].forEach(([k, bad]) => assert.strictEqual(C.selCheck({...rec, [k]: bad}), null, k + ' ' + JSON.stringify(bad)));
  // the keys in their order, o then vd last
  assert.deepStrictEqual(C.SEL_KEYS.slice(-9), ['pl', 'ps', 'mt', 'md', 'fl', 'im', 'ck', 'o', 'vd']);
  assert.strictEqual(C.selStamp('x').length, 6);
  // what they add to an answer: 61 characters at most (pl already in a draw's record; 16 more on another route)
  const marks = {ps: 'a1b2c3', mt: '00zz99', md: 'q1w2e3', fl: 'know', im: 1};
  assert.strictEqual(JSON.stringify({v: 4, ...marks}).length - JSON.stringify({v: 4}).length, 61);
});

// distractors reads each pair's score once (and takes a question's scores from the offers, sc): the choices it gives the
// planner and the random numbers it draws are those of the frozen baseline's (tools/baseline/v1, #1848) on the same state.
test("distractors gives the baseline's choices and draws its numbers, the pair scores read once", () => {
  const BL = require('../tools/baseline/load.js'),
    V1 = BL.modelSource('v1'),
    at = V1.indexOf('function distractors('),
    src = V1.slice(at, V1.indexOf('\n}\n', at) + 2).replace('function distractors(', 'function distractors0(');
  let n = 0;
  for (const subject of ['coral', 'fish']) {
    const E = engine(subject, 3),
      {ctx, F, pool} = E;
    vm.runInContext(src, ctx);
    const old = vm.runInContext('distractors0', ctx),
      gen = s => () => ((s = (s * 16807) % 2147483647), s / 2147483647);
    pool.slice(0, 16).forEach((t, i) =>
      [0, 1, 2, 3].forEach(traps =>
        [true, false].forEach(wide => {
          const run = f => {
            let c = 0;
            const g = gen(1000 + i * 8 + traps * 2 + wide);
            ctx.Math.random = () => (c++, g());
            return [JSON.stringify(f(t, pool, traps, F.introduced, wide)), c];
          };
          same(run(F.distractors), run(old), `${t} ${traps} ${wide}`);
          n++;
        })
      )
    );
  }
  assert.strictEqual(n, 256);
});

// The page's scripts share one global scope: a name of the generator's that a core export also has would replace it there
// (a first build named its builder offerOf, the core's Offered column, and the page's answers failed).
test("the generator's names are its own: no core export, no other script's top-level name", () => {
  const names = [
    'wholeOffers',
    'offerTag',
    'offerCells',
    'offerBuild',
    'offerChance',
    'offerState',
    'offerAlloc',
    'offerObs',
    'offerData',
    'offerDuels',
    'valueDraw',
    'valueChances',
    'valueMean',
    'valueTag',
    'VALUE_V'
  ];
  names.forEach(n => assert.ok(!(n in C), n + ' is a core export'));
  const root = path.join(__dirname, '..');
  fs.readdirSync(root)
    .filter(f => f.endsWith('.js') && f !== 'model.js' && f !== 'core.js')
    .forEach(f => {
      const src = fs.readFileSync(path.join(root, f), 'utf8');
      names.forEach(n => assert.ok(!new RegExp(`^(function ${n}\\b|(const|let|var) ${n}\\b)`, 'm').test(src), `${f} declares ${n}`));
    });
});

// The value draw on these offers, in shadow (model.js valueDraw; docs/LEARNING.md "The value draw"; the decision:
// docs/decisions/2026-12-11-value-draw-shadow.md; REE-479, the engine rewrite's PR 9): each offer's chance to be served is
// its value times e^(y P) over its sampling chance, y solved so that the mean chance is the aim, with study B's fallback
// when no y exists. The value's state-side arithmetic is the state's (core.js stateValue, stateFall). Regression and
// mechanics only (rule L11): what follows from the formulas, no effect claimed.
const valueOf = E => vm.runInContext('({valueDraw, valueChances, offerReach, offerLogit, VALUE_V, bracketAim})', E.ctx);

test('the value: the same when a skill is written as two parts; the draw holds the aim, divides by the sampling chance, falls back', () => {
  const V = valueOf(engine('coral')),
    near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} against ${b}`);
  // the comparison's section 4.4, objection 1: a part X of variance 0.5, or two parts X1 + X2 of 0.25 each, read by the
  // same questions, predict the same; the value is the same (a sum of each part's own fall would halve it)
  const X = [0],
    X1 = [0],
    X2 = [0],
    other = [0];
  const one = C.stateFall([[X, 1, 0.5]], [[[X, 1, 0.5]], [[other, 1, 0.3]]], 0.2, 1.1),
    two = C.stateFall(
      [
        [X1, 1, 0.25],
        [X2, 1, 0.25]
      ],
      [
        [
          [X1, 1, 0.25],
          [X2, 1, 0.25]
        ],
        [[other, 1, 0.3]]
      ],
      0.2,
      1.1
    );
  near(one, two, 'one part or two');
  near(one, (0.2 / (1 + 0.2 * 1.1)) * 0.5 ** 2, 'h / (1 + h V) times the shared variance squared');
  assert.strictEqual(C.stateFall([[X, 1, 0.5]], [[[other, 1, 0.3]]], 0.2, 1.1), 0, 'a target sharing no part: nothing');
  // the tilted draw: the mean chance is the aim, whatever the values' scale
  const ps = [0.6, 0.9, 0.95],
    a = V.valueChances(ps, [1, 2, 1], [1, 1, 1], 0.85),
    b = V.valueChances(ps, [10, 20, 10], [1, 1, 1], 0.85);
  assert.strictEqual(a.fb, '');
  near(
    a.pr.reduce((s, x) => s + x, 0),
    1,
    'chances sum to 1'
  );
  near(
    a.pr.reduce((s, x, i) => s + x * ps[i], 0),
    0.85,
    'the mean chance'
  );
  a.pr.forEach((x, i) => near(x, b.pr[i], 'the scale of U'));
  // two offers of one chance: served in the ratio of their value over their sampling chance
  const c = V.valueChances([0.6, 0.9, 0.9], [1, 1, 3], [1, 0.5, 0.5], 0.85);
  near(c.pr[2] / c.pr[1], 3, 'U / prop');
  const d = V.valueChances([0.6, 0.9, 0.9], [1, 1, 1], [1, 1, 0.25], 0.85);
  near(d.pr[2] / d.pr[1], 4, 'sampled four times less often, served four times more');
  // an offer of no value is never served
  assert.strictEqual(V.valueChances([0.6, 0.9, 0.95], [1, 0, 1], [1, 1, 1], 0.85).pr[1], 0);
  // the fallbacks: values on one side only, each offer of value by U / prop times its reach of the aim; with no reach
  // given, or none left, the nearest of them by U / prop; no value at all, the nearest by 1 / prop
  const e = V.valueChances([0.5, 0.7, 0.7, 0.95], [1, 1, 3, 0], [1, 1, 1, 1], 0.85);
  assert.strictEqual(e.fb, 'one');
  same(e.pr, [0, 0.25, 0.75, 0]);
  const er = V.valueChances([0.5, 0.7, 0.7, 0.95], [1, 1, 3, 0], [1, 1, 1, 1], 0.85, i => [0.5, 1, 1, 1][i]);
  assert.strictEqual(er.fb, 'one');
  assert.strictEqual(er.y, null);
  [0.5 / 4.5, 1 / 4.5, 3 / 4.5, 0].forEach((x, i) => near(er.pr[i], x, 'U / prop times the reach, offer ' + i));
  // sampled four times less often, served four times more; an offer of no value is never served, whatever its reach
  const es = V.valueChances([0.7, 0.7, 0.95], [1, 1, 0], [1, 0.25, 1], 0.85, () => 1);
  near(es.pr[1] / es.pr[0], 4, 'the sampling chance in the fallback');
  assert.strictEqual(es.pr[2], 0);
  same(
    V.valueChances([0.5, 0.7, 0.7, 0.95], [1, 1, 3, 0], [1, 1, 1, 1], 0.85, () => 0).pr,
    [0, 0.25, 0.75, 0],
    'no reach left: the nearest'
  );
  // the reach is read only where no y exists
  let reads = 0;
  const tilted = V.valueChances(ps, [1, 2, 1], [1, 1, 1], 0.85, () => (reads++, 0.5));
  assert.strictEqual(reads, 0);
  same(tilted.pr, a.pr);
  const f = V.valueChances([0.125, 0.25, 0.75, 0.75], [0, 0, 0, 0], [1, 1, 0.5, 1], 0.5);
  assert.strictEqual(f.fb, 'nv');
  near(f.pr[0], 0, 'farther');
  near(f.pr[1], 1 / 4, 'tied at 0.25 from the aim: 1 / prop');
  near(f.pr[2], 2 / 4, 'tied');
  near(f.pr[3], 1 / 4, 'tied');
  // every offer at the aim: no tilt
  const g = V.valueChances([0.85, 0.85], [1, 3], [1, 1], 0.85);
  assert.ok(g.fb === '' && g.y === 0 && Math.abs(g.pr[1] - 0.75) < 1e-12);
});

for (const subject of SUBJECTS) {
  test(`${subject}: the value draw in shadow holds the aim on the offers, reads no number of the game's, writes nothing`, () => {
    const E = engine(subject),
      {F, ctx} = E,
      V = valueOf(E);
    // a state part-way in: the units met known, a few better than the aim, the root settled
    ctx.P['~level'].st = [0.8, 0.1];
    E.first.forEach((n, i) => (ctx.P[n].st = [0.2 * i, 0.2]));
    let draws = 0,
      tilted = 0;
    const rnd = ctx.Math.random;
    ctx.Math.random = () => (draws++, rnd());
    for (let at = 0; at < 30; at++) {
      const W = F.wholeOffers({at, play: E.pool, M: MODEL, c: ''}),
        before = JSON.stringify([ctx.P, ctx.Q, F.getLast()]),
        T = V.bracketAim().Ts,
        D = V.valueDraw(W, T),
        ps = W.offers.slice(0, W.kept).map(o => o.p);
      assert.strictEqual(JSON.stringify([ctx.P, ctx.Q, F.getLast()]), before, 'nothing written');
      assert.strictEqual(D.pr.length, W.kept);
      assert.ok(Math.abs(D.pr.reduce((s, x) => s + x, 0) - 1) < 1e-9 && D.pr[D.i] > 0, `the pick at ${at}`);
      // the sampling chance by the generator's design
      W.offers.slice(0, W.kept).forEach((o, i) => assert.ok(Math.abs(D.prop[i] - W.m[o.s] / W.N[o.s] / o.c) < 1e-15));
      assert.ok(
        D.U.every(u => u > 0),
        'every offer informs the root under a served model: ' + D.U
      );
      if (D.fb === '') {
        tilted++;
        assert.ok(Math.abs(D.pr.reduce((s, x, i) => s + x * ps[i], 0) - T) < 1e-9, `the mean chance at ${at}`);
      } else assert.strictEqual(D.fb, 'one');
      // seeded by the subject and the answers count: the same pick again
      same(V.valueDraw(W, T), D);
    }
    ctx.Math.random = rnd;
    assert.strictEqual(draws, 0, 'Math.random never read');
    assert.ok(tilted > 0, 'some tilted draws');
    // no model served: no variance, no value; the offer nearest the aim
    const W = F.wholeOffers({at: 3, play: E.pool, M: null, c: ''}),
      D = V.valueDraw(W, 0.85),
      d = W.offers.slice(0, W.kept).map(o => Math.abs(o.p - 0.85));
    assert.strictEqual(D.fb, 'nv');
    assert.ok(d[D.i] === Math.min(...d));
    assert.strictEqual(V.VALUE_V, 2);
  });

  test(`${subject}: with every offer under the aim the value still chooses: each offer of value may be served, nearer the aim more`, () => {
    const E = engine(subject),
      {F, ctx} = E,
      V = valueOf(E);
    // a player the state places low: the root well under the model's, the units at it
    ctx.P['~level'].st = [-1.5, 0.1];
    E.first.forEach(n => (ctx.P[n].st = [0, 0.2]));
    let ones = 0;
    const strata = new Set();
    for (let at = 0; at < 30; at++) {
      const W = F.wholeOffers({at, play: E.pool, M: MODEL, c: ''}),
        L = W.offers.slice(0, W.kept),
        T = 0.85,
        D = V.valueDraw(W, T);
      if (!L.every(o => o.p < T)) continue;
      ones++;
      assert.strictEqual(D.fb, 'one');
      assert.ok(Math.abs(D.pr.reduce((s, x) => s + x, 0) - 1) < 1e-9);
      // every offer of value keeps a chance: U / prop times its reach, the reach from its chance, its spread and its
      // guess part (the chance the state gives it with no recall)
      const g = L.map(o => F.offerChance(o, MODEL, '', 0).p),
        w = L.map((o, i) => (D.U[i] / D.prop[i]) * V.offerReach(o.p, o.sd, T, g[i])),
        t = w.reduce((s, x) => s + x, 0);
      L.forEach((o, i) => {
        assert.ok(D.pr[i] > 0, `offer ${i} at ${at}`);
        assert.ok(Math.abs(D.pr[i] - w[i] / t) < 1e-12, `offer ${i} at ${at}: U / prop times its reach`);
        strata.add(o.s);
      });
      // no format is served for its guess rate alone: the likeliest offer does not take the whole draw
      assert.ok(Math.max(...D.pr) < 1, `the draw at ${at}: ${D.pr}`);
    }
    assert.ok(ones >= 20, `draws with every offer under the aim: ${ones}`);
    assert.ok(strata.has('n') && strata.has('d') && strata.has('t'), 'names, duels and typed offers among them: ' + [...strata]);
  });
}

test('the reach of the aim: 1 at the aim, less with the distance in the spread, the guess part taken out of the chance', () => {
  const V = valueOf(engine('coral')),
    R = V.offerReach;
  assert.strictEqual(R(0.85, 0.5, 0.85, 0.25), 1);
  assert.strictEqual(R(0.85, 0, 0.85, 0.25), 1, 'at the aim, no spread');
  assert.strictEqual(R(0.8, 0, 0.85, 0.25), 0, 'off the aim with no spread: none, the draw then takes the nearest');
  // z = the distance of the two logits over the spread
  const z = (V.offerLogit(0.7, 0.25) - V.offerLogit(0.85, 0.25)) / 0.8;
  assert.ok(Math.abs(R(0.7, 0.8, 0.85, 0.25) - Math.exp((-z * z) / 2)) < 1e-12);
  assert.ok(Math.abs(V.offerLogit(0.625, 0.25) - 0) < 1e-12, 'the chance 0.625 with a guess part of 0.25: even odds of knowing');
  // farther, less; a wider spread, more; the same on either side of the aim in logits
  assert.ok(R(0.6, 0.8, 0.85, 0.25) < R(0.7, 0.8, 0.85, 0.25) && R(0.7, 0.8, 0.85, 0.25) < R(0.8, 0.8, 0.85, 0.25));
  assert.ok(R(0.7, 1.6, 0.85, 0.25) > R(0.7, 0.8, 0.85, 0.25));
  assert.ok(R(0.95, 0.8, 0.85, 0.25) < 1 && R(0.95, 0.8, 0.85, 0.25) > 0, 'over the aim: the same weight');
  // at one chance under the aim, two choices are farther from it than four: half of that chance is the guess
  assert.ok(R(0.8, 0.8, 0.85, 0.5) < R(0.8, 0.8, 0.85, 0.25));
  // a comeback's recall is taken out as the guess part is
  assert.ok(Math.abs(V.offerLogit(0.25 + 0.75 * 0.8 * 0.5, 0.25, 0.8)) < 1e-12);
});

// Codex on #1907: a target question made a parent's part that the player's records do not hold (a family never answered),
// and the species questions read after it took that part as their parent's, which their prediction does not read. Each
// question reads the parts its prediction reads on the records as they are; a part is shared by name.
test("fish: the value reads each question's parts as its prediction does: a parent never answered is no species' part", () => {
  const E = engine('fish'),
    {ctx} = E,
    tq = n => C.stateQuestion(MODEL, n, 'typed', [], ''),
    // the parts stateValue reads for a target on unit u, after the targets before it
    parts = (...L) =>
      C.stateValue(
        ctx.P,
        [],
        L.map(u => ({st: tq(u), t: u, from: ctx.GX(u).from}))
      ).targets,
    real = n =>
      C.stateParts(tq(n), ctx.P, n, ctx.GX(n).from, false)
        .filter(x => !x[3] && x[1])
        .map(x => x[0]),
    // a species of the fish world (the species level), its family never answered
    n = (E.U.sp || []).find(u => {
      const f = (ctx.GX(u) || {}).from;
      return f && f !== u && !Array.isArray((ctx.P[f] || {}).st);
    }),
    f = ctx.GX(n).from,
    before = JSON.stringify(ctx.P);
  assert.ok(n, 'a unit whose parent was never answered');
  const [pf, pn] = parts(f, n);
  assert.strictEqual(pn.length, real(n).length, 'the parts its prediction reads, after its parent was read as a target');
  assert.ok(
    pn.every(([k]) => !pf.slice(1).some(([j]) => j === k)),
    "no part of the parent's own"
  );
  assert.strictEqual(pn[0][0], pf[0][0], 'the root shared by name');
  assert.strictEqual(JSON.stringify(ctx.P), before, 'nothing written');
  // once the parent holds a part, the species reads it, under the parent target's name
  ctx.P[f] = {...(ctx.P[f] || {}), st: [0, 0.5]};
  const [pn2, pf2] = parts(n, f);
  assert.strictEqual(pn2.length, real(n).length);
  assert.strictEqual(pn2.length, pn.length + 1);
  assert.ok(
    pf2.every(([k]) => pn2.some(([j]) => j === k)),
    "the parent's parts are all the species'"
  );
});

test("the value reads the state's own step: its information is stateStep's, a remembered photo discounts it, a missed one does not", () => {
  const E = engine('coral'),
    {F, ctx} = E,
    V = valueOf(E),
    W = F.wholeOffers({at: 5, play: E.pool, M: MODEL, c: ''}),
    o = W.offers.find(x => x.s === 'n'),
    st = {...C.stateQuestion(MODEL, o.t, C.fmtOf(o.mq, o.chs.length), o.shown, ''), fs: o.shown.map(p => p.f)},
    from = (ctx.GX(o.t) || {}).from,
    parts = C.stateParts(st, ctx.P, o.t, from, false),
    {m, V: v} = C.stateEta(parts),
    g = C.statePredict(ctx.P, st, o.t, from, o.k, o.chs, 0).e,
    {h, V: vv} = C.stateValue(ctx.P, [{st, t: o.t, from, k: o.k, chs: o.chs, R: 1}], []).offers[0],
    copy = parts.map(x => [x[0].slice(), x[1], x[2], x[3]]);
  assert.ok(Math.abs(vv - v) < 1e-12 && Math.abs(vv - o.sd * o.sd) < 1e-12, "V: the prediction's own");
  // stateStep moves each part's variance by sg^2 v^2 h / (1 + h V), rounded to 4 places (core.js r4)
  C.stateStep(copy, true, g, 1);
  let moved = 0;
  copy.forEach((x, i) => {
    if (parts[i][3]) return;
    const w = parts[i][0][1] + parts[i][2];
    assert.ok(Math.abs(w - x[0][1] - (x[1] * x[1] * w * w * h) / (1 + h * v)) < 1e-4, `part ${i}`);
    moved++;
  });
  assert.ok(moved >= 2, 'the root and the unit');
  // the photo memory: remembered right, the repeat is discounted (lambda < 1); missed, it is not
  const key = st.ph[0],
    G = ctx.P['~level'],
    at = i => V.valueDraw(W, 0.85).lam[i],
    i = W.offers.indexOf(o);
  assert.strictEqual(at(i), 1, 'a new specimen');
  G.sm = {[key]: [1.5, 0.2, G.ok + G.ko]};
  const known = F.wholeOffers({at: 5, play: E.pool, M: MODEL, c: ''});
  assert.ok(V.valueDraw(known, 0.85).lam[i] < 0.95, 'remembered right');
  G.sm = {[key]: [-1.5, 0.2, G.ok + G.ko]};
  const missed = F.wholeOffers({at: 5, play: E.pool, M: MODEL, c: ''});
  assert.strictEqual(V.valueDraw(missed, 0.85).lam[i], 1, 'missed');
});
