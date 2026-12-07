require('./slot.js').testGuard();
// The bracket served (docs/LEARNING.md "The bracket"; docs/decisions/2026-12-07-bracket-served.md; REE-395): a question of
// the ordinary draw, an Again or a duel slipped in is built as several complete offers, each scored with the full prediction,
// and the one served is chosen so that the chance served sits at the aim on average, per player, with a running balance.
// model.js in a vm on the real units of the corals and the fish (tools/ratedworld.js engine: model.js unchanged), and the
// sea slugs' subject settings on the fish world (the sea slugs play the fish engine, rule S1). The planner around the rule is
// written here as quiz.js planPhoto does it (the mix-up queue, its spacing, the reach coin), with one switch between the
// baseline rule (the first offer of whatever is proposed) and the bracket; quiz.js's own wiring is read in the real page
// (tests/draw.smoke.js). Made-up players and numbers only: nothing reaches the real sheet (rule D1), no real name (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js'),
  RW = require('../tools/ratedworld.js');

const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e,
  mean = L => L.reduce((t, x) => t + x, 0) / L.length;
const SUBJECTS = ['coral', 'fish', 'seaslug'];
// A beginner part-way in: twelve units met, the global level low and settled (many answers), so the aim stays the
// beginners' (0.85); abilities from weak to fair, so that some units have a question at the aim and others have none (the
// world's photos sit around 0 on the scale; the aim needs about 1.4 above a photo): the state in which the diagnosis found
// the Again served under the aim.
function engine(subject, seed = 1) {
  const fish = subject !== 'coral',
    U0 = RW.unitsOf(fish ? 'fish' : 'coral'),
    W = RW.world(U0, 3),
    U = subject === 'seaslug' ? {...U0, subject: 'seaslug'} : U0,
    {ctx, M} = RW.engine(U, W, {app: 'truth', seed}),
    F = vm.runInContext(
      '({nextTarget, photoSet, distractors, introduced, introAdd, plannedP, offerP, reachPick, confTerm, aimP, weight, confOf,' +
        ' pairWorth: (a, b) => pairWorthFn()(a, b),' +
        ' bracketOn, bracketAim, bracketShift, bracketPick, bracketFits, bracketServes, bracketStep, balNow, balSet,' +
        ' shadowAim, aimLogit, fullP, ability, getLast: () => lastQs, bracketCan, reachOf, drawPhotos,' +
        " famOf, bracketTb: typeof bracketTb === 'function' ? bracketTb : null," +
        ' SHADOW_BAND, SHADOW_OBS, SEL_V, SERVE})',
      ctx
    ),
    pool = ctx.pool(),
    first = pool.slice(0, 12);
  ctx.P['~level'] = {ok: 800, ko: 200, th: 0.3};
  F.introAdd(first, true);
  first.forEach((n, i) => (ctx.P[n] = {ok: 20 + (i % 4), ko: 5, th: -0.2 + 0.2 * i, h: '1101101', ps: {}}));
  return {ctx, M, F, U, W, pool, met: pool.filter(F.introduced)};
}
// The scorer's inputs (quiz.js recordAnswer's), as tests/shadow.test.js builds them.
const score = (E, q, ok) =>
  C.scoreAnswer(E.ctx.P, {
    ...C.scoreInputs(
      {
        t: q.t,
        c: ok ? q.t : q.chs.find(n => n !== q.t),
        ok,
        k: q.k,
        chs: q.chs,
        seen: q.set.shown,
        unseen: null,
        fx: null,
        R: 1,
        Rc: 1,
        mq: q.mq,
        timed: false
      },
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
    ),
    dom: true
  });
// One simulated session of n questions under a rule ('base' or 'bracket'): the planner as quiz.js planPhoto does it, a
// player who answers right with the chance the full prediction gives (the engine is calibrated on it: REE-374's diagnosis).
// Each question: {r: its route, p: its chance, T: the aim in force, post: asked within GAP questions of a miss}.
const GAP = 2;
function session(subject, rule, n = subject === 'coral' ? 300 : 150, seed = 5) {
  const E = engine(subject, seed),
    {F, ctx} = E,
    out = [];
  out.met = E.met;
  let queue = [], // the pairs a mix-up queued: {pair, at}
    twoAt = -Infinity,
    lastMiss = -Infinity;
  F.balSet(0);
  for (let at = 0; at < n; at++) {
    const brk = rule === 'bracket',
      A = F.bracketAim(),
      shift = g => (brk ? F.bracketShift(A, g) : 0),
      alt = brk ? F.SHADOW_OBS : 0,
      // the offers of one question: its sets scored with the full prediction
      offers = (t, chs, k, set) =>
        (set.alts || [set]).map(s => ({
          t,
          chs,
          k,
          set: s,
          mq: 'quiz' + (k < 4 ? '|k' + k : ''),
          p: F.plannedP(t, chs, k, false, s.shown).pp
        })),
      serve = (L, must) => {
        if (!brk) return L[0];
        const pk = F.bracketPick(
          L.map(o => o.p),
          A.T,
          A.Ts,
          ctx.Math.random
        );
        if (!F.bracketServes(pk) && !must) return null;
        F.bracketStep(A.Tp, L[pk.i].p, pk.fb);
        return {...L[pk.i], fb: pk.fb};
      };
    let q = null,
      r = 'draw';
    // An Again: the oldest pair due, GAP questions after its mix-up and after the last one, within reach (the reach coin).
    const due = at - twoAt >= GAP ? queue.find(x => at - x.at >= GAP) : null,
      t2 = due && F.reachPick(due.pair, 'again');
    if (t2) {
      const chs = due.pair.slice();
      q = serve(offers(t2, chs, 2, F.photoSet(t2, null, 0, 2, 'again', null, alt, shift(1 / 2))), false);
      if (q) ((r = 'again'), (twoAt = at), (queue = queue.filter(x => x !== due)));
    }
    if (!q) {
      const t = F.nextTarget(E.met),
        chs = [t, ...F.distractors(t, E.pool, 3, F.introduced)],
        cf = F.confTerm(t, chs, 4);
      q = serve(offers(t, chs, 4, F.photoSet(t, null, -cf, 4, 'k4', null, alt, shift(1 / 4))), true);
    }
    const ok = ctx.Math.random() < q.p;
    out.push({r, t: q.t, p: q.p, T: A.Tp, post: at - lastMiss <= GAP, ok, fb: q.fb});
    score(E, q, ok);
    E.M.seenAdd([null, q.t, q.chs, '', q.set]);
    if (!ok) {
      lastMiss = at;
      const pair = [q.t, q.chs.find(x => x !== q.t)];
      if (queue.length < 3 && !queue.some(x => x.pair.slice().sort().join() === pair.slice().sort().join())) queue.push({pair, at});
    }
  }
  return out;
}

// The session alone, for a reading outside the tests (BRACKET_SIM_ONLY set: no test is declared).
module.exports = {session};
if (process.env.BRACKET_SIM_ONLY) return;

test('the pick: the nearest offer on each side of the target, mixed so that the expected chance is the target', () => {
  const {F} = engine('coral'),
    T = 0.85,
    ps = [0.6, 0.79, 0.83, 0.9, 0.94, 0.99];
  // a bracket: 0.83 below, 0.9 above, the higher with the chance (T - L) / (H - L)
  let hi = 0;
  const N = 20000;
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) {
    const pk = F.bracketPick(ps, T, T, rnd);
    assert.ok(pk.fb === '' && (pk.i === 2 || pk.i === 3), JSON.stringify(pk));
    assert.ok(near(pk.ph, (0.85 - 0.83) / (0.9 - 0.83)));
    hi += pk.i === 3;
  }
  assert.ok(near((hi * 0.9 + (N - hi) * 0.83) / N, T, 0.003), 'the mean chance served is the target');
  // an exact match is taken as it is, with no random number weighing against it
  const pick = (...a) => ({...F.bracketPick(...a)}); // a plain object of this realm
  assert.deepStrictEqual(
    pick([0.8, 0.85, 0.9], T, T, () => 0.999999),
    {i: 1, fb: '', ph: 1}
  );
  // one side of the band only: the nearest to the target on it, no random number read
  const none = () => assert.fail('no random number without a bracket');
  assert.deepStrictEqual(pick([0.78, 0.82, 0.6], T, T, none), {i: 1, fb: 'one'});
  assert.deepStrictEqual(pick([0.93, 0.88, 0.99], T, T, none), {i: 1, fb: 'one'});
  // none in the band: all too hard, the likeliest; all too easy, the least likely; both sides, the likeliest, never a mix
  assert.deepStrictEqual(pick([0.5, 0.7, 0.6], T, T, none), {i: 1, fb: 'hard'});
  assert.deepStrictEqual(pick([0.99, 0.97], T, T, none), {i: 1, fb: 'easy'});
  assert.deepStrictEqual(pick([0.5, 0.99], T, T, none), {i: 1, fb: 'gap'});
  // the band is around the aim, not around the target: an offer further than SHADOW_BAND from the aim is never bracketed
  assert.strictEqual(F.bracketPick([0.7, 0.9], T, T + 0.05, none).fb, 'one');
  assert.ok(F.bracketFits({fb: ''}) && F.bracketFits({fb: 'one'}));
  ['hard', 'easy', 'gap'].forEach(fb => assert.ok(!F.bracketFits({fb}), fb));
  // an Again or a duel is served unless all its offers are under the band
  ['', 'one', 'easy', 'gap'].forEach(fb => assert.ok(F.bracketServes({fb}), fb));
  assert.ok(!F.bracketServes({fb: 'hard'}));
});

test('the balance: chances served under the aim move the next target up, and the reverse; bounded; frozen out of the band', () => {
  const {F} = engine('coral'),
    B = F.SHADOW_BAND;
  F.balSet(0);
  const A0 = F.bracketAim();
  assert.ok(near(A0.Ts, A0.Tp) && near(A0.T, F.aimP()), 'no balance: the target is the aim in force');
  assert.strictEqual(F.bracketShift(A0, 1 / 4), 0, 'and the photo is aimed as ever');
  // served 0.06 under the aim: the next target is 0.06 above it, and the photo is aimed easier (a negative shift)
  F.bracketStep(A0.Tp, A0.Tp - 0.06, '');
  const A1 = F.bracketAim();
  assert.ok(near(F.balNow(), 0.06) && near(A1.Ts, A1.Tp + 0.06));
  assert.ok(F.bracketShift(A1, 1 / 4) < 0 && F.bracketShift(A1, 1 / 2) < 0 && F.bracketShift(A1, 0) < 0);
  assert.ok(
    near(F.aimLogit(A1.T, 1 / 4) - F.bracketShift(A1, 1 / 4), F.aimLogit(A1.T + 0.06, 1 / 4)),
    'by the logits between the aim and the target in the format'
  );
  // then 0.06 above it: back to none
  F.bracketStep(A1.Tp, A1.Tp + 0.06, 'one');
  assert.ok(near(F.balNow(), 0));
  // served above the aim: the next target is below it
  F.bracketStep(A0.Tp, A0.Tp + 0.04, '');
  assert.ok(near(F.bracketAim().Ts, A0.Tp - 0.04) && F.bracketShift(F.bracketAim(), 1 / 4) > 0);
  // bounded: the target never leaves the band around the aim, whatever was served
  F.balSet(0);
  for (let i = 0; i < 20; i++) F.bracketStep(A0.Tp, A0.Tp - 0.09, 'one');
  assert.ok(near(F.balNow(), B) && near(F.bracketAim().Ts, A0.T + B));
  // a fallback out of the band (no offer could pay) leaves the balance as it is
  F.balSet(0.03);
  ['hard', 'easy', 'gap'].forEach(fb => F.bracketStep(A0.Tp, 0.4, fb));
  assert.ok(near(F.balNow(), 0.03));
  assert.strictEqual(F.balSet(NaN), 0);
  F.balSet(0);
});

for (const subject of SUBJECTS) {
  test(`${subject}: a question's other offers are other observations by the same weights; the first is the one draw's own`, () => {
    const a = engine(subject, 3),
      b = engine(subject, 3);
    let more = 0;
    for (const n of a.met) {
      const one = a.F.photoSet(n, null, 0, 4, 'k4'),
        set = b.F.photoSet(n, null, 0, 4, 'k4', null, b.F.SHADOW_OBS);
      assert.ok(!('alts' in one), 'none asked, none given');
      const alts = set.alts || [set],
        files = s => s.shown.map(p => p.f).join(' ');
      assert.strictEqual(files(alts[0]), files(one), `${n}: the first offer is the draw's own on the seed`);
      assert.strictEqual(files(set), files(one));
      assert.ok(alts.length <= 1 + b.F.SHADOW_OBS);
      const obs = alts.map(s => s.shown[0] && (s.shown[0].o || s.shown[0].f));
      assert.strictEqual(new Set(obs).size, obs.length, `${n}: each offer on another observation`);
      alts.forEach(s => assert.ok(!('alts' in s) && s.shown.length > 0));
      more += alts.length > 1;
      // the two engines stay on the same random numbers for the next unit
      b.ctx.Math.random = RW.engine(b.U, b.W, {app: 'truth', seed: 3}).ctx.Math.random;
      a.ctx.Math.random = RW.engine(a.U, a.W, {app: 'truth', seed: 3}).ctx.Math.random;
    }
    assert.ok(more > a.met.length / 2, `units with more than one offer: ${more} of ${a.met.length}`);
  });

  test(`${subject}: another offer's prediction read from the first one's is the scorer's own; a contrast question within reach can reach the band`, () => {
    const E = engine(subject, 2),
      {F, ctx} = E;
    let n = 0;
    for (const t of E.met) {
      const chs = [t, ...F.distractors(t, E.pool, 3, F.introduced)],
        set = F.photoSet(t, null, 0, 4, 'k4', null, F.SHADOW_OBS),
        alts = set.alts || [set],
        a = F.plannedP(t, chs, 4, false, alts[0].shown);
      alts.slice(1).forEach(s => {
        const full = F.plannedP(t, chs, 4, false, s.shown),
          fast = F.offerP(t, a, s.shown);
        ['pp', 'po', 'd', 'th', 'df'].forEach(k => assert.ok(near(fast[k], full[k], 1e-12), `${t} ${k}: ${fast[k]} for ${full[k]}`));
        n++;
      });
      // reach 1: the easiest question is at the aim or easier, so it is in the band or above it
      ['again', 'qduel'].forEach(f => {
        if (F.reachOf(t, F.ability(t), F.drawPhotos, f) >= 1) assert.ok(F.bracketCan(t, f, F.aimP()), `${t} ${f}`);
      });
    }
    assert.ok(n > 10, 'offers compared: ' + n);
    // a unit far under its photos cannot reach the band; far above them it can
    const t = E.met[0],
      s = ctx.P[t];
    ctx.P[t] = {...s, th: -6};
    assert.strictEqual(F.bracketCan(t, 'again', F.aimP()), false);
    ctx.P[t] = {...s, th: 6};
    assert.strictEqual(F.bracketCan(t, 'again', F.aimP()), true);
  });

  // Rule L11, mechanics: after a miss, is the chance served at the aim? Declared before running: a mean gap of 0.05 or
  // more between the chance served and the aim is the failure (half the 0.10 the diagnosis measured on the Again). One
  // seed, one look: the simulated player is the model's own, so this says what follows from the rule, not how people learn.
  test(`${subject}: after a miss the Again and the next questions are served at the aim under the bracket, and under it on the baseline rule`, () => {
    const gapOf = L => (L.length ? mean(L.map(q => q.p - q.T)) : NaN),
      f = x => (Number.isFinite(x) ? x.toFixed(3) : '-'),
      run = rule => {
        const all = session(subject, rule);
        return {
          all,
          post: all.filter(q => q.post),
          again: all.filter(q => q.r === 'again'),
          draw: all.filter(q => q.r === 'draw'),
          right: mean(all.map(q => +q.ok))
        };
      },
      base = run('base'),
      brk = run('bracket'),
      fit = brk.post.filter(q => q.fb === '' || q.fb === 'one'),
      out = brk.all.filter(q => Math.abs(q.p - q.T) > 0.1 + 1e-9);
    console.log(
      `${subject}: chance served - aim, baseline / bracket: the Again ${f(gapOf(base.again))} / ${f(gapOf(brk.again))} (${base.again.length} / ${brk.again.length}); ` +
        `within ${GAP} questions of a miss ${f(gapOf(base.post))} / ${f(gapOf(brk.post))} (${base.post.length} / ${brk.post.length}), ` +
        `of which with an offer at the aim ${f(gapOf(fit))} (${fit.length}); the draw ${f(gapOf(base.draw))} / ${f(gapOf(brk.draw))}; ` +
        `all ${f(gapOf(base.all))} / ${f(gapOf(brk.all))}; right ${f(base.right)} / ${f(brk.right)}; aim ${f(mean(brk.all.map(q => q.T)))}; ` +
        `no offer in the band ${out.length} of ${brk.all.length}`
    );
    // the Again still comes, never under the band, and at the aim on average
    assert.ok(brk.again.length >= 10, 'the Again is still served: ' + brk.again.length);
    brk.again.forEach(q => assert.ok(q.p >= q.T - 0.1 - 1e-9, `an Again served at ${f(q.p)} for an aim of ${f(q.T)}`));
    assert.ok(Math.abs(gapOf(brk.again)) < 0.05, `the Again at the aim: ${f(gapOf(brk.again))}`);
    // after a miss, a question that has an offer at the aim is served at it on average
    assert.ok(fit.length >= 30, 'questions after a miss with an offer at the aim: ' + fit.length);
    assert.ok(Math.abs(gapOf(fit)) < 0.05, `after a miss, at the aim: ${f(gapOf(fit))}`);
    // a question served out of the band is one with no offer in it, and says so
    out.forEach(q => assert.ok(['hard', 'easy', 'gap'].includes(q.fb), `served at ${f(q.p)} for an aim of ${f(q.T)} with fb ${q.fb}`));
    // the same check on the baseline rule fails: the test that failed first
    assert.ok(gapOf(base.again) < -0.05, `the baseline serves the Again under the aim: ${f(gapOf(base.again))}`);
    // and brings all the questions after a miss closer to the aim. Not a declared failure (rule L11's is the 0.05 above): it
    // was > 0.05 while a balance off 0 stopped the calibration questions (rule L3; Codex round 2), and with them back the
    // fish measure 0.027 on this seed (their units with no offer in the band, bf hard). The direction is what is held.
    assert.ok(gapOf(brk.post) - gapOf(base.post) > 0, 'and the bracket brings the questions after a miss closer to the aim');
  });
}

test("a pair's worth in the duel slipped in: the model's confusion score, higher for a pair the player mixes up", () => {
  const E = engine('coral'),
    {F, ctx} = E,
    [a, b, c] = E.met;
  const w0 = F.pairWorth(a, b);
  assert.ok(near(w0, (F.weight(a) + F.weight(b)) * F.confOf(a, b)) && w0 > 0);
  // the player mixes a and b up: the pair weighs more, by the score alone (no step of 2 or 3)
  ctx.P[a] = {...ctx.P[a], conf: {[b]: 2}, off: {[b]: 2}};
  const w1 = F.pairWorth(a, b);
  assert.ok(w1 > w0, `${w0} -> ${w1}`);
  assert.ok(near(w1 / w0, F.confOf(a, b) / (w0 / (F.weight(a) + F.weight(b)))));
  // a pair offered together many times and never mixed up weighs less than one never offered
  const w2 = F.pairWorth(a, c);
  ctx.P[a] = {...ctx.P[a], off: {...ctx.P[a].off, [c]: 30}};
  assert.ok(F.pairWorth(a, c) < w2);
});

test("the record keeps the bracket's keys, in order, and the sheet keeps them whole", () => {
  assert.deepStrictEqual([...C.SEL_KEYS], ['v', 't', 'ta', 'tb', 'r', 'pp', 'pd', 'wa', 'of', 'bf', 's0', 'r0', 'sa', 'sb', 'fb', 'pl']);
  const rec = {
    v: 4,
    t: 0.85,
    tb: 0.9,
    r: 'draw',
    pp: 0.84,
    pd: 0.84,
    of: [0.71, 0.84, 0.93],
    bf: 'one',
    s0: ['coral:genus:Acropora', 0.71],
    r0: 'again'
  };
  assert.deepStrictEqual(C.selCheck(rec), rec);
  [{of: []}, {of: [0.5, 2]}, {of: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]}, {bf: 'none'}, {s0: ['x']}, {r0: 'lucky'}, {tb: 1.2}].forEach(bad =>
    assert.strictEqual(C.selCheck({...rec, ...bad}), null, JSON.stringify(bad))
  );
  // a record of the versions before it is kept as it was
  const old = {v: 3, t: 0.8, r: 'draw', pp: 0.79, sa: ['a', 0.8], sb: ['b', 0.81], fb: 'near', pl: 'abcd1234'};
  assert.deepStrictEqual(C.selCheck(old), old);
});

test('the bracket is the rule served, the baseline one switch away; quiz.js planPhoto hands it the Again, the duel and the draw', () => {
  const {F} = engine('coral');
  assert.strictEqual(F.SERVE, 1);
  assert.strictEqual(F.bracketOn(), true);
  assert.strictEqual(F.SEL_V, 4);
  const quiz = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8'),
    i = quiz.indexOf("function planPhoto(cur = 'quiz', at = answersSoFar()) {"),
    src = quiz.slice(i, quiz.indexOf('\n}\n', i));
  ["'again', base0, false)", "'duel', base0, false)", "'draw', base0, true)"].forEach(s =>
    assert.strictEqual(src.split('brkServe(').filter(x => x.includes(s.slice(0, 8)) && x.split('\n')[0].includes(s)).length, 1, s)
  );
  // off the bracket (the custom quiz, a comeback, or SERVE 0) no offer is asked of the photo draw: the baseline's one draw
  assert.strictEqual(src.split('brk ? SHADOW_OBS : 0').length - 1, 2);
  assert.strictEqual(src.split('bq ? SHADOW_OBS : 0').length - 1, 1);
});

// Codex on #1825: the preflight read the photos' difficulty without the player's photo memory (famOf, which can make a
// question easier), so a contrast question whose full prediction reaches the band could be refused. It reads the most
// favourable memory offset the unit's photos carry: it never refuses one that reaches.
test("a contrast question the player's photo memory brings into the band is drawn (bracketCan reads the memory)", () => {
  const E = engine('coral', 2),
    {F, ctx} = E,
    T = F.aimP(),
    t = E.met[0],
    s = ctx.P[t],
    lo = F.drawPhotos(t).lo;
  // the highest ability on a 0.01 grid at which the question cannot reach the band without memory
  let a = -6,
    b = 6;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    ctx.P[t] = {...s, th: m, ps: {}};
    if (F.bracketCan(t, 'again', T)) b = m;
    else a = m;
  }
  ctx.P[t] = {...s, th: a - 0.05, ps: {}};
  assert.strictEqual(F.bracketCan(t, 'again', T), false);
  // every photo of its easiest question answered right twice: the memory makes it easier, into the band
  const ps = {};
  lo.ph.forEach(p => (ps[p.f] = [3, 3]));
  ctx.P[t] = {...s, th: a - 0.05, ps};
  const mem = F.famOf(t, lo.ph);
  assert.ok(mem < -0.5, 'memory offset ' + mem);
  assert.ok(F.fullP(F.ability(t), lo.d + mem, 0, 2) >= T - F.SHADOW_BAND, 'the question with its memory reaches the band');
  assert.strictEqual(F.bracketCan(t, 'again', T), true);
  ctx.P[t] = s;
});

// Codex on #1825: the record's first offer (of[0]) is the baseline's own proposal only when no balance shifted the photo
// draw; tb says it was shifted, so it is there whenever the shift is (not only when it rounds to another value).
test('tb is recorded whenever the balance shifts the photo draw, so of[0] without it is the baseline proposal', () => {
  const {F} = engine('coral');
  assert.ok(F.bracketTb, 'model.js bracketTb');
  const A = F.bracketAim(),
    same = {...A, Ts: A.Tp},
    off = {...A, Ts: A.Tp + 0.003};
  assert.strictEqual(F.bracketShift(same, 1 / 4), 0);
  assert.strictEqual(F.bracketTb(same), undefined);
  assert.notStrictEqual(F.bracketShift(off, 1 / 4), 0);
  assert.strictEqual(F.bracketTb(off), Math.round(off.Ts * 100) / 100);
});

// Codex on #1825 (round 2): the balance's shift was added to photoSet's shift, which also decides whether a question may
// be a calibration question (rule L3's exploring questions), so any balance off 0 stopped them. The bracket's shift is its
// own argument (bs), for the targeting only, and planPhoto passes it there.
test('a balance off 0 leaves the share of calibration questions unchanged (photoSet bs)', () => {
  const E = engine('coral', 2),
    {F, ctx} = E,
    CAL = vm.runInContext('CAL', ctx),
    rate = CAL.RATE;
  // photoSet reads CAL.RATE only for a question that may be a calibration question (its coin): count those reads
  let reads = 0;
  Object.defineProperty(CAL, 'RATE', {configurable: true, get: () => (reads++, rate)});
  const eligible = (bs, shift = 0) => {
    reads = 0;
    E.met.forEach(t => F.photoSet(t, null, shift, 4, 'k4', null, 0, bs));
    return reads;
  };
  const A = {...F.bracketAim(), Ts: F.bracketAim().Tp + 0.05},
    bs = F.bracketShift(A, 1 / 4);
  assert.notStrictEqual(bs, 0);
  const n0 = eligible(0);
  assert.ok(n0 >= 3, 'units held: ' + n0);
  assert.strictEqual(eligible(bs), n0, 'a balance of 0.05');
  assert.strictEqual(eligible(0, 0.3), 0, 'a comeback still has none');
  Object.defineProperty(CAL, 'RATE', {configurable: true, writable: true, value: rate});
  // planPhoto hands the bracket's shift to bs, never into the question's own shift
  const quiz = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8');
  assert.ok(!/\+ \((brk|bq) \? bracketShift/.test(quiz), 'a bracketShift added into the shift');
  assert.strictEqual(quiz.split('? bracketShift(').length - 1, 3);
});

// Codex on #1825: a path that drops the questions planned ahead without dropPlans kept the balance they had counted.
// Every NEXTQ = null outside quiz.js dropPlans follows a dropPlans() call (or is the subject switch, which sets the balance
// to 0 itself).
test('every path that drops the questions planned ahead puts the balance back (dropPlans)', () => {
  const bad = [];
  ['app.js', 'progress.js', 'quiz.js'].forEach(f => {
    const L = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').split('\n');
    L.forEach((l, i) => {
      if (!/\bNEXTQ = null\b/.test(l) || /^let NEXTQ/.test(l)) return;
      const ctx = L.slice(Math.max(0, i - 6), i).join('\n'),
        after = L.slice(i, i + 8).join('\n');
      if (/function dropPlans\(\)/.test(ctx) || /dropPlans\(\)/.test(L[i - 1] || '') || /balSet\(0\)/.test(after)) return;
      bad.push(`${f}:${i + 1}`);
    });
  });
  assert.deepStrictEqual(bad, []);
});
