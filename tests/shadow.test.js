require('./slot.js').testGuard();
// Question selection in shadow (docs/LEARNING.md "Selection in shadow"; REE-377 step 1; the design note,
// docs/reviews/2026-12-02-selection-record-design.md): on each ordinary draw the device computes what two candidate
// selectors would have chosen among the same offers, and the chance of the question served, and keeps them in a record on
// the question; nothing is served from it and nothing is logged. model.js in a vm on the real units of the corals and the
// fish (tools/ratedworld.js engine: model.js unchanged, the app's globals written there), and the sea slugs' subject
// settings on the fish world (the sea slugs play the fish engine, rule S1); the selectors on made-up offers; quiz.js
// planPhoto on stubs. Made-up players and numbers only: nothing reaches the real sheet (rule D1), no real name (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js'),
  RW = require('../tools/ratedworld.js'),
  cut = require('./block.js');

const ROOT = path.join(__dirname, '..'),
  QSRC = fs.readFileSync(path.join(ROOT, 'quiz.js'), 'utf8');
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

// The engine of a subject on a seed's world, a player part-way in: twelve units met, each with answers and an ability, the
// global level up (so the aim is the one of a player at that level); F: model.js's own names read from its vm scope.
const SUBJECTS = ['coral', 'fish', 'seaslug'];
function engine(subject, seed = 1) {
  const fish = subject !== 'coral',
    U0 = RW.unitsOf(fish ? 'fish' : 'coral'),
    W = RW.world(U0, 3),
    // the sea slugs: the fish world's units under the sea slugs' subject settings (core.js SUBJECTS seaslug)
    U = subject === 'seaslug' ? {...U0, subject: 'seaslug'} : U0,
    {ctx, M} = RW.engine(U, W, {app: 'truth', seed}),
    F = vm.runInContext(
      '({weighted, nextTarget, shadowDraw, shadowQs, shadowOffers, shadowUnits, shadowUnitW, selectA, selectB, selectRec: selRec, seededRng,' +
        ' fullP, plannedP, poolStamp, aimLogit, shadowAim, drawPhotos, photoSet, distractors, introduced, introAdd, famOf, SEL_KEYS,' +
        ' SHADOW_K, SHADOW_OBS, SHADOW_BAND, SHADOW_WIDE, SEL_V, ability, aimP, pfmt, getLast: () => lastQs, setLast: x => (lastQs = x)})',
      ctx
    ),
    pool = ctx.pool(),
    first = pool.slice(0, 12);
  ctx.P['~level'] = {ok: 60, ko: 15, th: 0.6};
  F.introAdd(first, true);
  first.forEach((n, i) => (ctx.P[n] = {ok: 4 + i, ko: 2, th: -0.8 + 0.25 * i, h: '1101101', ps: {}}));
  return {ctx, M, F, U, W, pool, met: pool.filter(F.introduced)};
}
// The question the planner would serve on unit t: its photos, its four choices (3 wrong), no typing.
const served = (E, t) => {
  const set = E.F.photoSet(t),
    chs = [t, ...E.F.distractors(t, E.pool, 3, E.F.introduced)];
  return {set, chs, shown: set.shown};
};
const asked = (E, t, at = 10, last4 = []) => {
  const s = served(E, t);
  return E.F.shadowDraw({t, list: E.met, play: E.pool, at, last4, shown: s.shown, chs: s.chs, k: 4, typed: false});
};

for (const subject of SUBJECTS) {
  test(`${subject}: a unit's offered questions are its easiest, its hardest and one per observation, on lo's own rule`, () => {
    const E = engine(subject);
    let seen = 0;
    for (const n of E.pool) {
      const D = E.F.drawPhotos(n);
      assert.strictEqual(!!D.sq.hi, !!D.lo, `${n}: a question exists for lo and for the hardest alike`);
      assert.strictEqual(D.sq.oq.length > 0, !!D.lo);
      if (!D.lo) continue;
      seen++;
      assert.ok(D.sq.hi.d >= D.lo.d - 1e-12, `${n}: the hardest is no easier than the easiest`);
      D.sq.oq.forEach(q => {
        assert.ok(q.d >= D.lo.d - 1e-9 && q.d <= D.sq.hi.d + 1e-9, `${n}: an observation sits between the easiest and the hardest`);
        assert.ok(q.ph.length > 0 && q.sd > 0);
      });
      // lo names the photos it is made of: their mean difficulty is its own (the unit's own values of each photo)
      [D.lo, D.sq.hi].forEach(q => assert.ok(q.ph.length > 0 && q.ph.length <= 2 && q.ph.every(p => D.d.has(p))));
      const dOf = q => q.ph.reduce((t, p) => t + D.d.get(p).d, 0) / q.ph.length + (q.ph.length === 1 ? E.M.PICKD.SINGLE : 0);
      assert.ok(near(dOf(D.lo), D.lo.d), `${n}: lo's photos give lo's difficulty`);
      assert.ok(near(dOf(D.sq.hi), D.sq.hi.d), `${n}: the hardest's photos give its difficulty`);
    }
    assert.ok(seen > 10, 'units with a question: ' + seen);
  });

  test(`${subject}: the shadow writes nothing, reads no Math.random and leaves lastQs as the draw left it`, () => {
    const E = engine(subject),
      t = E.F.weighted(E.met);
    E.F.setLast(['x', 'y']);
    const s = served(E, t);
    // the question is planned (photoSet draws at random): from here on the shadow alone runs
    let draws = 0,
      writes = 0;
    const rnd = E.ctx.Math.random,
      get = E.ctx.store.get,
      set = E.ctx.store.set;
    E.ctx.Math.random = () => (draws++, rnd());
    E.ctx.store.set = (...a) => (writes++, set(...a));
    const before = JSON.stringify([E.ctx.P, E.ctx.Q, E.F.getLast(), vm.runInContext('[last, SEENQ.length]', E.ctx)]);
    const out = E.F.shadowDraw({t, list: E.met, play: E.pool, at: 12, last4: ['x', 'y'], shown: s.shown, chs: s.chs, k: 4, typed: false});
    E.ctx.Math.random = rnd;
    E.ctx.store.set = set;
    assert.ok(out && out.rec, 'a record');
    assert.strictEqual(draws, 0, 'Math.random never read');
    assert.strictEqual(writes, 0, 'no key written');
    assert.strictEqual(
      JSON.stringify([E.ctx.P, E.ctx.Q, E.F.getLast(), vm.runInContext('[last, SEENQ.length]', E.ctx)]),
      before,
      'the progress, the settings, lastQs, last and the seen window unchanged'
    );
    void get;
  });

  test(`${subject}: same state, same answers count and same unit give the same record (a generator of its own)`, () => {
    const E = engine(subject),
      t = E.F.weighted(E.met),
      s = served(E, t),
      run = at => E.F.shadowDraw({t, list: E.met, play: E.pool, at, last4: [], shown: s.shown, chs: s.chs, k: 4, typed: false}).rec;
    assert.deepStrictEqual(JSON.parse(JSON.stringify(run(10))), JSON.parse(JSON.stringify(run(10))));
    // a later count draws other offers
    const alike = [11, 12, 13, 14, 15, 16].filter(at => JSON.stringify(run(at)) === JSON.stringify(run(10)));
    assert.ok(alike.length < 6, 'the numbers move with the count');
  });

  test(`${subject}: the served sequence on a seed is the same with the shadow run after each draw and without it`, () => {
    // Two engines on one seed play 60 questions: the draw, its photos and its choices (which draw at random), the answer
    // (right or wrong in a fixed pattern, scored by the app's scorer). One arm also runs the shadow after each served choice.
    const play = shadow => {
      const E = engine(subject, 7),
        out = [];
      let calls = 0;
      const rnd = E.ctx.Math.random;
      E.ctx.Math.random = () => (calls++, rnd());
      for (let i = 0; i < 60; i++) {
        const last4 = E.F.getLast().slice(),
          t = E.F.nextTarget(E.met),
          s = served(E, t);
        if (shadow) E.F.shadowDraw({t, list: E.met, play: E.pool, at: i, last4, shown: s.shown, chs: s.chs, k: 4, typed: false});
        const ok = i % 3 !== 0,
          q = C.scoreInputs(
            {t, c: ok ? t : s.chs[1], ok, k: 4, chs: s.chs, seen: s.shown, unseen: null, fx: null, R: 1, Rc: 1, mq: 'quiz', timed: false},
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
        out.push([t, s.shown.map(p => p.f).join(' '), s.chs.join(' ')]);
      }
      return {out, calls, P: JSON.stringify(E.ctx.P)};
    };
    const a = play(false),
      b = play(true);
    assert.deepStrictEqual(b.out, a.out, 'the same units, photos and choices');
    assert.strictEqual(b.calls, a.calls, 'the same random numbers drawn');
    assert.strictEqual(b.P, a.P, 'the same progress');
  });

  test(`${subject}: the served unit is not held back by its own draw; a unit asked in the last four is`, () => {
    const E = engine(subject),
      last4 = E.F.getLast().slice(),
      t = E.F.nextTarget(E.met); // nextTarget has put t in lastQs
    assert.ok(E.F.getLast().includes(t) && !last4.includes(t));
    const s = served(E, t),
      go = l4 => E.F.shadowDraw({t, list: E.met, play: E.pool, at: 20, last4: l4, shown: s.shown, chs: s.chs, k: 4, typed: false}),
      before = go(last4), // the snapshot taken before the served choice
      after = go(E.F.getLast()); // what a shadow run after it would have read
    const w = o => o.A.uw[o.A.units.indexOf(t)];
    assert.ok(near(w(after) / w(before), 0.1, 1e-9), 'read after the draw, its own unit would weigh a tenth');
    assert.ok(near(w(before), Math.max(...before.A.ow.filter((x, i) => before.offers[i].n === t)) * E.F.shadowUnitW(t, [])));
  });

  test(`${subject}: the record's keys, their order and values; at most 29 offers; the offers' chances in (guess, 1)`, () => {
    const E = engine(subject),
      t = E.F.weighted(E.met),
      out = asked(E, t);
    const keys = Object.keys(out.rec);
    assert.deepStrictEqual(
      [...keys],
      [...E.F.SEL_KEYS].filter(k => keys.includes(k)),
      'in the design note order'
    );
    assert.deepStrictEqual([...E.F.SEL_KEYS], ['v', 't', 'ta', 'r', 'pp', 'pd', 'wa', 'sa', 'sb', 'fb', 'pl']);
    ['v', 't', 'r', 'pp', 'sa', 'sb', 'pl'].forEach(k => assert.ok(k in out.rec, k));
    assert.strictEqual(out.rec.v, E.F.SEL_V);
    assert.strictEqual(out.rec.r, 'draw');
    assert.ok(!('pd' in out.rec) && !('wa' in out.rec), 'pd comes at the answer, wa on an Again');
    assert.ok(!('ta' in out.rec), 'no temporary aim while the hold is off');
    assert.strictEqual(out.rec.t, Math.round(E.F.aimP() * 100) / 100);
    assert.ok(/^[0-9a-z]{8}$/.test(out.rec.pl));
    [out.rec.sa, out.rec.sb].forEach(c => {
      assert.ok(Array.isArray(c) && c.length === 2 && E.met.concat([t]).includes(c[0]) && c[1] > 0 && c[1] < 1, JSON.stringify(c));
    });
    assert.ok(['', 'one', 'near', 'hard', 'easy', 'gap'].includes(out.B.fb));
    assert.strictEqual(out.rec.fb, out.B.fb || undefined);
    assert.ok(out.offers.length <= (E.F.SHADOW_K + 1) * (2 + E.F.SHADOW_OBS) + 1 && out.offers.length > 1);
    const units = new Set(out.offers.map(o => o.n));
    assert.ok(units.size <= E.F.SHADOW_K + 1 && units.has(t), 'the shortlist and the served unit');
    out.offers.forEach(o => assert.ok(o.p > o.g - 1e-12 && o.p < 1, o.n + ' ' + o.p));
    assert.strictEqual(out.offers.filter(o => o.srv).length, 1);
    assert.ok(near(out.offers.find(o => o.srv).p, out.po), 'the served question is an offer, predicted as the others are');
  });

  test(`${subject}: the planned prediction equals the scored one; the offer predictor equals its rebuild from the logged row`, () => {
    const E = engine(subject),
      // a format offset only where the sheet rates one (the corals: core.js SUBJECTS offsets); the others score with none
      off = subject === 'coral' ? 0.3 : 0,
      model = {
        unit: n => E.ctx.GX(n),
        single: E.M.PICKD.SINGLE,
        photoDiff: E.ctx.photoDiff,
        famOf: E.M.famOf,
        confTerm: E.M.confTerm,
        pgLook: E.M.pgLook,
        startP: E.M.startP,
        genusDiff: E.M.genusDiff,
        pfmt: E.F.pfmt
      },
      input = (t, c, ok, s) => ({
        ...C.scoreInputs({t, c, ok, k: 4, chs: s.chs, seen: s.shown, unseen: null, fx: null, R: 1, Rc: 1, mq: 'quiz', timed: false}, model),
        dom: true
      });
    vm.runInContext(`PFMT = {k4: [${off}, 100]};`, E.ctx);
    // a question with every term live: a photo seen before, a format offset and this player's own mix-up between the unit and
    // a wrong choice (made by wrong answers scored as the game scores them)
    const t = E.F.weighted(E.met),
      s = served(E, t);
    for (let i = 0; i < 8; i++) C.scoreAnswer(E.ctx.P, input(t, s.chs[1], false, s));
    E.ctx.P[t].ps = Object.fromEntries(s.shown.map(p => [p.f, [3, 1]]));
    const sv = E.F.plannedP(t, s.chs, 4, false, s.shown);
    // the answer, scored as quiz.js recordAnswer scores it, on a copy of the progress
    const mq = 'quiz',
      q = input(t, t, true, s),
      P2 = JSON.parse(JSON.stringify(E.ctx.P)),
      res = C.scoreAnswer(P2, q),
      sc = C.scoreLog(q, res);
    assert.ok((sc.o || 0) === off && sc.f !== undefined, 'the offset and the memory are in the record: ' + JSON.stringify(sc));
    // pp (the planner's, every term) against pd (the scorer's e with the offset: core.js holdE, as quiz.js answer reads it)
    const pd = C.holdE(res.e, mq, s.chs.join(' '), sc);
    assert.ok(Math.abs(sv.pp - pd) < 1e-3, `pp ${sv.pp} pd ${pd}`);
    // the offer predictor from the logged row: Ability th, Mode and Choices (the guess rate), Scoring's d, f and o, no c
    const g = C.guessOf(mq, s.chs.join(' ')),
      rebuilt = g + (1 - g) / (1 + Math.exp(-(res.th0 - sc.d - (sc.f || 0) + (sc.o || 0))));
    assert.ok(near(rebuilt, sv.po, 1e-9), `po ${sv.po} rebuilt ${rebuilt}`);
    assert.ok(sc.c > 0 && sv.po > sv.pp, 'the mix-up cost is in pp and not in po');
  });

  test(`${subject}: pl is the pool's stamp: it moves when a setting changes the pool, not with the progress or the order`, () => {
    const E = engine(subject),
      stamp = E.F.poolStamp,
      a = stamp([...E.pool]);
    assert.strictEqual(a, stamp([...E.pool].reverse()), 'the order of the pool is not in it');
    assert.notStrictEqual(a, stamp(E.pool.slice(1)), 'a unit out of the pool');
    assert.notStrictEqual(a, stamp([...E.pool, 'zz-extra']), 'a unit added');
    // the progress moves, the pool does not: the stamp of the record stays
    const t = E.F.weighted(E.met),
      r0 = asked(E, t).rec.pl;
    E.ctx.P[E.met[0]].ok += 5;
    E.ctx.P['~level'].ok += 5;
    assert.strictEqual(asked(E, t, 30).rec.pl, r0);
    assert.strictEqual(r0, stamp(E.ctx.pool()));
    // the draw's own list (the units met) is not the pool: a unit newly met leaves the stamp alone
    const E2 = engine(subject);
    E2.F.introAdd(E2.pool.slice(12, 14), true);
    assert.strictEqual(
      E2.F.shadowDraw({
        t,
        list: E2.pool.filter(E2.F.introduced),
        play: E2.pool,
        at: 10,
        last4: [],
        ...(() => {
          const s = served(E2, t);
          return {shown: s.shown, chs: s.chs, k: 4, typed: false};
        })()
      }).rec.pl,
      r0
    );
  });
}

test('the opening hold moves the aim both selectors read, up on log-odds, to the aim + 0.1 at most, and the record keeps it (ta)', () => {
  const E = engine('coral'),
    t = E.F.weighted(E.met),
    T = E.F.aimP();
  let a = E.F.shadowAim();
  assert.ok(near(a.T, T) && near(a.Tp, T) && !a.eased);
  // HOLDS above INTRO.HOLD by 0.5 (holdEase -0.5): the aim moves up by half a logit
  vm.runInContext('HOLDS = INTRO.HOLD + 0.5;', E.ctx);
  a = E.F.shadowAim();
  assert.ok(a.eased && near(a.Tp, 1 / (1 + Math.exp(-(Math.log(T / (1 - T)) + 0.5)))), JSON.stringify(a));
  assert.strictEqual(asked(E, t).rec.ta, Math.round(a.Tp * 100) / 100);
  // a long hold: clamped to T + 0.1
  vm.runInContext('HOLDS = INTRO.HOLD + 50;', E.ctx);
  assert.ok(near(E.F.shadowAim().Tp, T + E.F.SHADOW_BAND));
});

// ---- the selectors on made-up offers
const offer = (n, p, g = 0.25, sd = 0.7) => {
  const y = (p - g) / (1 - g);
  return {n, p, g, sd, x: Math.log(y / (1 - y)), srv: false};
};
const lab = engine('coral');
const S = lab.F;
// The share of runs a selector's choice has a property, over `runs` seeds.
const freq = (runs, f) => {
  let k = 0;
  for (let i = 1; i <= runs; i++) k += f(S.seededRng(i)) ? 1 : 0;
  return k / runs;
};

test('selector B brackets: one offer below the aim, one at or above it, H with the chance (T - pL) / (pH - pL): the expected chance is T', () => {
  const T = 0.8,
    offers = [offer('A', 0.74), offer('B', 0.86), offer('C', 0.3), offer('D', 0.98)],
    r = S.selectB(offers, T, T, [], S.seededRng(1));
  assert.strictEqual(r.fb, '');
  assert.ok(near(r.mix.ph, 0.5) && near(r.mix.ph * r.mix.H.p + (1 - r.mix.ph) * r.mix.L.p, T), JSON.stringify(r.mix.ph));
  // over many runs: both chosen, the mean chance T, nothing outside the band
  let sum = 0,
    hi = 0;
  const N = 4000;
  for (let i = 1; i <= N; i++) {
    const o = S.selectB(offers, T, T, [], S.seededRng(i)).offer;
    assert.ok(Math.abs(o.p - T) <= S.SHADOW_BAND + 1e-9, 'inside T +- 0.1');
    sum += o.p;
    hi += o.p >= T ? 1 : 0;
  }
  assert.ok(Math.abs(sum / N - T) < 0.005, 'the mean chance ' + sum / N);
  assert.ok(hi > 0.45 * N && hi < 0.55 * N, 'half H: ' + hi / N);
  // an unequal pair: 0.72 and 0.9 around 0.8: H with 0.8 - 0.72 over 0.18
  const r2 = S.selectB([offer('A', 0.72), offer('B', 0.9)], T, T, [], S.seededRng(3));
  assert.ok(near(r2.mix.ph, 0.08 / 0.18), String(r2.mix.ph));
  // the temporary aim T' above T (the hold's ease): the pair is drawn around T', the mean is T', the band stays T's
  const Tp = 0.86,
    e = [offer('A', 0.74), offer('B', 0.88), offer('C', 0.8)];
  let s2 = 0;
  for (let i = 1; i <= N; i++) s2 += S.selectB(e, T, Tp, [], S.seededRng(i)).offer.p;
  assert.ok(s2 / N > T, 'the eased aim lifts the mean chance: ' + s2 / N);
  const rr = S.selectB(e, T, Tp, [], S.seededRng(2));
  assert.ok(near(rr.mix.ph * rr.mix.H.p + (1 - rr.mix.ph) * rr.mix.L.p, Tp));
});

test('selector B falls back, and says why: one, near, hard, easy, gap', () => {
  const pick = (ps, T = 0.8, Tp = T, seed = 1) =>
    S.selectB(
      ps.map((p, i) => offer('u' + i, p)),
      T,
      Tp,
      [],
      S.seededRng(seed)
    );
  // one side of the band only: the offer on it closest to T'
  let r = pick([0.72, 0.78, 0.3, 0.99]);
  assert.strictEqual(r.fb, 'one');
  assert.strictEqual(r.offer.p, 0.78);
  r = pick([0.82, 0.88, 0.3]);
  assert.deepStrictEqual([r.fb, r.offer.p], ['one', 0.82]);
  // none in the band, some within 0.2 of T: the closest to T'
  r = pick([0.62, 0.97]);
  assert.deepStrictEqual([r.fb, r.offer.p], ['near', 0.97]);
  // none within 0.2: all below the likeliest, all above the least likely, both sides the safer, never a pair
  r = pick([0.2, 0.4]);
  assert.deepStrictEqual([r.fb, r.offer.p], ['hard', 0.4]);
  r = pick([0.97, 0.99], 0.75);
  assert.deepStrictEqual([r.fb, r.offer.p], ['easy', 0.97]);
  r = pick([0.3, 0.99], 0.75);
  assert.deepStrictEqual([r.fb, r.offer.p], ['gap', 0.99]);
  for (let s = 1; s < 50; s++) assert.ok(pick([0.3, 0.99], 0.75, 1, s).offer.p === 0.99, 'extremes are never balanced against each other');
  // a tie for the closest is drawn at random
  const seen = new Set();
  for (let s = 1; s < 60; s++) seen.add(S.selectB([offer('a', 0.76), offer('c', 0.76)], 0.8, 0.8, [], S.seededRng(s)).offer.n);
  assert.deepStrictEqual([...seen].sort(), ['a', 'c']);
});

test('selector A weighs each offer exp(-z^2 / 2) in its distance from the aim, a unit by its best offer, the lift and the last four', () => {
  const Tp = 0.8,
    at = (n, dz, g = 0.25, sd = 0.7) => {
      const y = (Tp - g) / (1 - g),
        x = Math.log(y / (1 - y)) + dz * sd;
      return {n, g, sd, x, p: g + (1 - g) / (1 + Math.exp(-x)), srv: false};
    },
    offers = [at('A', 0), at('A', 2), at('B', 1), at('B', -1), at('C', 3)];
  lab.ctx.P.A = {ok: 3, ko: 0};
  lab.ctx.P.B = {};
  const r = S.selectA(offers, Tp, ['C'], S.seededRng(1));
  [1, Math.exp(-2), Math.exp(-0.5), Math.exp(-0.5), Math.exp(-4.5)].forEach((w, i) =>
    assert.ok(near(r.ow[i], w), `offer ${i}: ${r.ow[i]}`)
  );
  assert.deepStrictEqual([...r.units], ['A', 'B', 'C']);
  // a unit: its best offer x the lift 1 + 1 / sqrt(1 + m) (A: m 3, 1.5; B: m 0, 2; C: m 0, 2) x 0.1 when asked in the last four
  [1 * 1.5, Math.exp(-0.5) * 2, Math.exp(-4.5) * 2 * 0.1].forEach((w, i) => assert.ok(near(r.uw[i], w), `unit ${i}: ${r.uw[i]}`));
  // a unit is drawn by that weight, then its offer by its own: over many seeds the shares follow
  const N = 6000,
    c = {A: 0, B: 0, C: 0};
  for (let i = 1; i <= N; i++) c[S.selectA(offers, Tp, ['C'], S.seededRng(i)).offer.n]++;
  const tot = r.uw.reduce((a, b) => a + b, 0);
  ['A', 'B', 'C'].forEach((n, i) => assert.ok(Math.abs(c[n] / N - r.uw[i] / tot) < 0.03, `${n}: ${c[n] / N} against ${r.uw[i] / tot}`));
  // both sides count: an offer far above the aim weighs as one as far below
  const z = S.selectA([at('X', 2), at('Y', -2)], Tp, [], S.seededRng(1));
  assert.ok(near(z.ow[0], z.ow[1]));
  // a duplicated unit name is one unit; a one-unit shortlist chooses on its offers
  assert.strictEqual(S.selectA([at('A', 0)], Tp, [], S.seededRng(1)).offer.n, 'A');
  delete lab.ctx.P.A;
  delete lab.ctx.P.B;
});

test('the shortlist: up to SHADOW_K units drawn by their reach after the rank share, units at their exam left out, the served unit always added', () => {
  const list = Array.from({length: 20}, (_, i) => 'u' + i),
    // u0, u1, u2, u4, u5 within reach, the others far out of it; u3 at its exam, so no reach
    rc = new Map(list.filter(n => n !== 'u3').map(n => [n, ['u0', 'u1', 'u2', 'u4', 'u5'].includes(n) ? 1 : 1e-9]));
  // (the units are no sub-units of a rank: model.js shareW leaves the weights as they are)
  for (let s = 1; s < 40; s++) {
    const L = S.shadowUnits(list, 'u9', rc, S.seededRng(s));
    assert.ok(L.length >= S.SHADOW_K && L.length <= S.SHADOW_K + 1 && new Set(L).size === L.length, L.join());
    assert.ok(!L.includes('u3'), 'a unit at its exam is left out');
    assert.ok(L.includes('u9'), 'the served unit');
    ['u0', 'u1', 'u2', 'u4', 'u5'].forEach(n => assert.ok(L.includes(n), n + ' is within reach: ' + L.join()));
  }
  // served unit at its exam all the same: added
  assert.ok(S.shadowUnits(list, 'u3', rc, S.seededRng(1)).includes('u3'));
  // fewer units than SHADOW_K: all of them
  const few = S.shadowUnits(
    ['a', 'b'],
    'a',
    new Map([
      ['a', 1],
      ['b', 1]
    ]),
    S.seededRng(1)
  );
  assert.deepStrictEqual([...few].sort(), ['a', 'b']);
  assert.ok(freq(100, g => S.shadowUnits(list, 'u9', rc, g).includes('u15')) < 0.25, 'a unit out of reach is rarely drawn');
});

// ---- quiz.js planPhoto: where the shadow runs, and what it reads
function plan({warm = false, cards = [], due = [], ex = false, shadow = true}) {
  const calls = [],
    units = ['A', 'B', 'C', 'D', 'E'],
    ctx = {
      pool: () => units,
      customSel: () => null,
      CUSTOM_H: 'practice/custom/play',
      holdEase: () => 0,
      CONTRAST: {GAP: 2, P: 0},
      rustNow: () => {},
      introStart: () => [],
      noOpen: () => false,
      introReady: () => true,
      introduced: n => !cards.includes(n),
      cbIn: () => warm,
      comebackOf: l => (warm ? l.slice(0, 2) : null),
      introHold: () => false,
      openPace: () => true,
      openRight: () => true,
      mayOpen: () => true,
      openFresh: L => (cards.length ? L : []),
      openChance: () => 1,
      openPick: L => L[0],
      openGroup: () => cards,
      lvlNeed: () => 0,
      rankKind: () => '',
      openDue: () => due,
      duelPick: () => null,
      planFind: () => null,
      examReady: () => ex,
      examSet: () => ({shown: [{f: 'x'}], exam: true}),
      examTyped: () => false,
      recallAt: () => 1,
      trapsFor: () => 3,
      distractors: (t, list) => list.filter(n => n !== t).slice(0, 3),
      typedP: () => 0,
      TYPED: {k: Infinity},
      confusable: () => true,
      plausibleK: () => 4,
      confTerm: () => 0,
      photoSet: () => ({shown: [{f: 'p'}]}),
      cover: () => null,
      GX: () => ({}),
      mimUnit: () => null,
      mimTrap: (t, ch) => ch,
      choiceNames: () => false,
      SUBJ: {one: 'genus'},
      shuffle: L => L,
      shadowDraw: a => (calls.push(a), shadow ? {rec: {v: 1, r: 'draw'}, po: 0.5} : null),
      Math: Object.assign(Object.create(Math), {random: () => 0})
    };
  vm.createContext(ctx);
  vm.runInContext(
    'let rematch = [], twoAt = -Infinity, twoPair = "", last = "", lastQs = ["Z", "Y"], SHOWNQ = null, NEXTQ = null;\n' +
      // the model.js nextTarget: the unit drawn is put among the last four at once
      'function nextTarget(L) { const n = L[L.length - 1]; last = n; lastQs = [...lastQs, n].slice(-4); return n; }\n' +
      cut(QSRC, "function planPhoto(cur = 'quiz', at = answersSoFar()) {", '\n}\n', {through: 1, file: 'quiz.js'}) +
      '\nthis.planPhoto = planPhoto; this.getLast = () => lastQs;',
    ctx
  );
  return {q: ctx.planPhoto('quiz', 10), calls, ctx};
}

test('planPhoto: the shadow runs once on the ordinary draw, on the list the draw chose among and lastQs as the draw found it, and keeps its record on the question', () => {
  const {q, calls, ctx} = plan({});
  assert.strictEqual(calls.length, 1);
  const a = calls[0];
  assert.strictEqual(a.t, q[1]);
  assert.deepStrictEqual([...a.list], ['A', 'B', 'C', 'D', 'E']);
  assert.deepStrictEqual([...a.last4], ['Z', 'Y'], 'the snapshot before the served choice: not the served unit');
  assert.ok(!a.last4.includes(q[1]) && [...ctx.getLast()].includes(q[1]), 'while lastQs itself holds it now');
  assert.strictEqual(a.at, 10);
  assert.deepStrictEqual([...a.play], ['A', 'B', 'C', 'D', 'E']);
  assert.strictEqual(a.k, 4);
  assert.strictEqual(a.typed, false);
  assert.deepStrictEqual([...a.chs].sort(), [...q[2]].sort());
  assert.deepStrictEqual(q.sl, {v: 1, r: 'draw'});
  assert.strictEqual(q.po, 0.5);
  // the question is what it was without the shadow
  const off = plan({shadow: false});
  assert.strictEqual(off.q.sl, undefined);
  assert.deepStrictEqual([off.q[1], [...off.q[2]], off.q[3]], [q[1], [...q[2]], q[3]]);
});

test('planPhoto: no shadow on a unit’s first cards or its first question, a comeback or an exam question', () => {
  assert.strictEqual(plan({cards: ['A'], due: []}).calls.length, 0, 'a card of the path');
  assert.strictEqual(plan({due: ['B']}).calls.length, 0, 'the question a unit opened owes');
  assert.strictEqual(plan({warm: true}).calls.length, 0, 'a comeback question');
  assert.strictEqual(plan({ex: true}).calls.length, 0, 'an exam question');
});

test('model.js: the draw hands its units’ reach to the shadow (DRAWN), the shadow never calls the draw', () => {
  const E = engine('coral'),
    t = E.F.weighted(E.met),
    d = vm.runInContext('DRAWN', E.ctx);
  assert.strictEqual(d.list, E.met);
  assert.ok(E.met.every(n => d.rc.has(n) && d.rc.get(n) > 0 && d.rc.get(n) <= 1));
  // the shadow reads that list and its reach again, and leaves it as it was
  const rc = d.rc,
    snap = JSON.stringify([...rc]);
  asked(E, t);
  assert.strictEqual(vm.runInContext('DRAWN', E.ctx).rc, rc);
  assert.strictEqual(JSON.stringify([...rc]), snap);
  // a list the draw did not weigh (a stale DRAWN): the reach is computed again, the record is the same
  const other = [...E.met].reverse(),
    s = served(E, t),
    args = l => ({t, list: l, play: E.pool, at: 10, last4: [], shown: s.shown, chs: s.chs, k: 4, typed: false});
  assert.deepStrictEqual(
    JSON.parse(JSON.stringify(E.F.shadowDraw(args(other)).rec)).v,
    JSON.parse(JSON.stringify(E.F.shadowDraw(args(E.met)).rec)).v
  );
});
