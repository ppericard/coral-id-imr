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
const zlib = require('zlib'),
  crypto = require('crypto'),
  url = require('url');
const C = require('../core.js'),
  RW = require('../tools/ratedworld.js');

const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e,
  mean = L => L.reduce((t, x) => t + x, 0) / L.length;
const SUBJECTS = ['coral', 'fish', 'seaslug'];
// Frozen inputs only (tests/fixtures/bracket/, written by tools/bracket_fixture.js): the runs below read one seed each
// (rule L11: one look), and any input of the draw moves them, so every data file the units are built from (the photos,
// the curation, data.json and the course, forms.json, quality.json, picks.json, fish.json, fish-photos.json,
// fish-game.json) is read from the fixture, each checked against its SHA-256 in the manifest, and the units met are the
// manifest's. A refill of the candidate photos (main red at 328ca221) or a Publish of the curation (main red at
// 73badabb) changes nothing here. While this file runs, a read of any other file of the repository that is not code
// fails: a new data file the world reads is added to the fixture on purpose (tools/bracket_fixture.js), never read live.
const ROOT = path.join(__dirname, '..'),
  FIX = path.join(__dirname, 'fixtures', 'bracket'),
  MAN = JSON.parse(fs.readFileSync(path.join(FIX, 'manifest.json'), 'utf8'));
const frozen = f => {
  if (!(f in MAN.files)) throw new Error(`the bracket test reads ${f}, which its fixture does not hold (tools/bracket_fixture.js)`);
  const text = zlib.gunzipSync(fs.readFileSync(path.join(FIX, f + '.gz'))).toString('utf8');
  assert.strictEqual(crypto.createHash('sha256').update(text).digest('hex'), MAN.files[f], `the fixture's ${f} is the one frozen`);
  return JSON.parse(text);
};
RW.dataFrom(frozen);
for (const k of ['readFileSync', 'readFile', 'openSync', 'open', 'createReadStream']) {
  const f0 = fs[k];
  fs[k] = function (p, ...a) {
    const f = typeof p === 'string' ? path.resolve(p) : p instanceof URL ? url.fileURLToPath(p) : '';
    if (f.startsWith(ROOT + path.sep) && !f.startsWith(FIX + path.sep) && !/\.js$/.test(f))
      throw new Error(
        `the bracket test read ${path.relative(ROOT, f)}, a live file: freeze it in tests/fixtures/bracket/ (tools/bracket_fixture.js)`
      );
    return f0.call(this, p, ...a);
  };
}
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
      '({nextTarget, photoSet, distractors, introduced, introAdd, plannedP, planP, offerP, reachPick, confTerm, aimP, weight, confOf,' +
        ' pairWorth: (a, b) => pairWorthFn()(a, b),' +
        ' bracketOn, bracketAim, bracketPick, bracketServes, shadowAim, ability, getLast: () => lastQs, drawPhotos,' +
        " bracketCan: typeof bracketCan === 'function' ? bracketCan : null," +
        ' SHADOW_BAND, SHADOW_OBS, SEL_V, SERVE})',
      ctx
    ),
    pool = ctx.pool(),
    first = pool.slice(0, 12);
  // the units met are the frozen ones: a change of the units' order calls for a new freeze (tools/bracket_fixture.js)
  assert.deepStrictEqual(first, MAN.met[fish ? 'fish' : 'coral'], 'the units met are those frozen');
  ctx.P['~level'] = {ok: 800, ko: 200, th: 0.3};
  F.introAdd(first, true);
  first.forEach((n, i) => (ctx.P[n] = {ok: 20 + (i % 4), ko: 5, th: -0.2 + 0.2 * i, h: '1101101', ps: {}}));
  return {ctx, M, F, U, W, pool, met: pool.filter(F.introduced)};
}
// The scorer's inputs (quiz.js recordAnswer's), as tests/shadow.test.js builds them; M: the player state's served model
// (model.js stateQ: the answer scored by the state), none for the Elo.
const score = (E, q, ok, M = null) =>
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
        genusDiff: E.M.genusDiff,
        ...(M ? {state: y => C.stateQuestion(M, y.t, C.fmtOf(y.mq, y.chs.length), y.seen, '')} : {})
      }
    ),
    dom: true
  });
// One simulated session of n questions under a rule ('base' or 'bracket'): the planner as quiz.js planPhoto does it, a
// player who answers right with the chance its answer is scored with (the engine is calibrated on it: REE-374's diagnosis).
// Each offer's chance is the planned one (model.js planP, quiz.js selPP). o.M: the player state's model, which scores the
// answers and which planP reads (none: the Elo, planP's plannedP); o.read 'plannedP': the bracket of SEL_V 4, which read
// plannedP's chance whatever scored the answer. Each question: {r: its route, p: its chance as the rule read it, e: its
// chance as scored, p0: its first offer's chance (what the baseline rule would have served of it), T: the aim in force,
// post: asked within GAP questions of a miss, k its choices}.
const GAP = 2;
function session(subject, rule, n = subject === 'coral' ? 300 : 150, seed = 5, o = {}) {
  const E = engine(subject, seed),
    {F, ctx} = E,
    M = o.M || null,
    out = [];
  out.met = E.met;
  let queue = [], // the pairs a mix-up queued: {pair, at}
    twoAt = -Infinity,
    lastMiss = -Infinity;
  for (let at = 0; at < n; at++) {
    const brk = rule === 'bracket',
      A = F.bracketAim(),
      alt = brk ? F.SHADOW_OBS : 0,
      // the offers of one question: its sets with their planned chances
      offers = (t, chs, k, set) =>
        (set.alts || [set]).map(s => {
          const mq = 'quiz' + (k < 4 ? '|k' + k : ''),
            e = F.planP(t, chs, k, false, s.shown, mq, 1, M).pp;
          return {t, chs, k, set: s, mq, e, p: o.read === 'plannedP' ? F.plannedP(t, chs, k, false, s.shown, mq).pp : e};
        }),
      serve = (L, must) => {
        if (!brk) return L[0];
        const pk = F.bracketPick(
          L.map(o => o.p),
          A.T,
          A.Ts,
          ctx.Math.random
        );
        if (!F.bracketServes(pk) && !must) return null;
        return {...L[pk.i], fb: pk.fb, p0: L[0].p};
      };
    let q = null,
      r = 'draw';
    // An Again: the oldest pair due, GAP questions after its mix-up and after the last one, within reach (the reach coin).
    const due = at - twoAt >= GAP ? queue.find(x => at - x.at >= GAP) : null,
      t2 = due && F.reachPick(due.pair, 'again');
    if (t2) {
      const chs = due.pair.slice();
      q = serve(offers(t2, chs, 2, F.photoSet(t2, null, 0, 2, 'again', null, alt)), false);
      if (q) ((r = 'again'), (twoAt = at), (queue = queue.filter(x => x !== due)));
    }
    if (!q) {
      const t = F.nextTarget(E.met),
        chs = [t, ...F.distractors(t, E.pool, 3, F.introduced)],
        cf = F.confTerm(t, chs, 4);
      q = serve(offers(t, chs, 4, F.photoSet(t, null, -cf, 4, 'k4', null, alt)), true);
    }
    const ok = ctx.Math.random() < q.e,
      // sc: the chance the scorer gave the answer (core.js scoreAnswer's e)
      sc = score(E, q, ok, M).e;
    out.push({r, t: q.t, p: q.p, e: q.e, sc, p0: brk ? q.p0 : q.p, T: A.Tp, Ts: A.Ts, post: at - lastMiss <= GAP, ok, fb: q.fb, k: q.k});
    E.M.seenAdd([null, q.t, q.chs, '', q.set]);
    if (!ok) {
      lastMiss = at;
      const pair = [q.t, q.chs.find(x => x !== q.t)];
      if (queue.length < 3 && !queue.some(x => x.pair.slice().sort().join() === pair.slice().sort().join())) queue.push({pair, at});
    }
  }
  return out;
}

// A made-up served model of the player state (core/ability.js stateParts' M), the parts a served model can carry that
// make one question's offers differ or agree: the root, the unit, the photo memory (an offer of a photo missed is
// harder), and a pooled level per format whose signs differ from today's format offsets (the D1 gap's cause).
const MODEL = {
  v: 'bracket-test',
  c: 1,
  p: {root: [1, 0.001], unit: [0.6, 0.002], photo: [1, 0.05]},
  b: [{id: 'fmt', sign: 1, sd: 0.4, nodes: {k4: [0.3, 0.01], k3: [0.2, 0.01], k2: [-0.2, 0.02], again: [-0.3, 0.02], qduel: [-0.2, 0.02]}}]
};
// The session alone, for a reading outside the tests (BRACKET_SIM_ONLY set: no test is declared).
module.exports = {session, MODEL};
if (process.env.BRACKET_SIM_ONLY) return;

test("frozen inputs only: every data file the worlds are built from is the fixture's, and a live one is refused", () => {
  RW.dataFrom(f => {
    throw new Error('read ' + f);
  });
  assert.throws(() => RW.unitsOf('coral'), /read data\.json/);
  assert.throws(() => RW.unitsOf('fish'), /read fish\.json/);
  // the fixture's reader again, which the runs below read
  RW.dataFrom(frozen);
  const slate = RW.unitsOf('coral').slate;
  assert.ok(
    MAN.met.coral.every(n => slate.includes(n)),
    'the corals met are among the frozen units'
  );
  ['curation.json', 'data.json', 'fish-game.json', path.join('data', 'cand.json')].forEach(f =>
    assert.throws(() => fs.readFileSync(path.join(ROOT, f), 'utf8'), /a live file/, f)
  );
  assert.ok(fs.readFileSync(path.join(ROOT, 'model.js'), 'utf8').length > 0, 'code is read live');
});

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
    {i: 1, fb: '', ph: 1, L: 0, H: 1}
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
  // offers of equal chance (a state model with no part for the photo or the specimen: REE-436) leave nothing to pick: the
  // first, the photo draw's own, whatever side of the band
  [0.8, 0.88, 0.6, 0.99].forEach(p => assert.strictEqual(F.bracketPick([p, p, p], T, T, none).i, 0, String(p)));
  // an Again or a duel is served unless all its offers are under the band
  ['', 'one', 'easy', 'gap'].forEach(fb => assert.ok(F.bracketServes({fb}), fb));
  assert.ok(!F.bracketServes({fb: 'hard'}));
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

  test(`${subject}: another offer's prediction read from the first one's is the scorer's own`, () => {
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
    }
    assert.ok(n > 10, 'offers compared: ' + n);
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
        `of which with an offer at the aim ${f(gapOf(fit))} (${fit.length}); ` +
        `the baseline's Again under the band ${base.again.filter(q => q.p < q.T - 0.1 - 1e-9).length}; ` +
        `after a miss under the bracket, off the aim served / first offer ${f(mean(brk.post.map(q => Math.abs(q.p - q.T))))} / ${f(mean(brk.post.map(q => Math.abs(q.p0 - q.T))))}; the draw ${f(gapOf(base.draw))} / ${f(gapOf(brk.draw))}; ` +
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
    // the same check on the baseline rule fails (the test that failed first): it serves an Again under the band or off the
    // aim on average, and under the aim. Its mean gap alone straddles the 0.05 (from -0.024 to -0.110 over seeds 1-8 of
    // the three subjects, 7 of 24 above -0.05), so a check of that mean against 0.05 passed or failed with any new photo;
    // an Again under the band is what the bracket never serves, and the baseline served 3 to 48 on each of those seeds.
    const under = base.again.filter(q => q.p < q.T - 0.1 - 1e-9);
    assert.ok(under.length > 0 || Math.abs(gapOf(base.again)) >= 0.05, `the baseline passes the Again's check: ${f(gapOf(base.again))}`);
    assert.ok(gapOf(base.again) < 0, `the baseline serves the Again under the aim: ${f(gapOf(base.again))}`);
    // and brings the questions after a miss closer to the aim. Not a declared failure (rule L11's is the 0.05 above): the
    // direction is what is held, question by question: the offer served sits nearer the aim on average than the first offer
    // of the same question, which the baseline rule would have served. The two rules' sessions part ways at their first
    // different question, so their own means differ by the run as much as by the rule.
    const off = k => mean(brk.post.map(q => Math.abs(q[k] - q.T)));
    assert.ok(off('p') < off('p0'), `the bracket brings the questions after a miss closer to the aim: ${f(off('p'))} for ${f(off('p0'))}`);
  });

  // REE-436 (the status review's drift D1; SEL_V 5): the bracket picked on plannedP while the player state scored the
  // answer, a gap of 0.059 on average on the real log whose sign followed the format. Rule L11, regression on one seed,
  // with the state scoring every answer (a made-up served model, MODEL): every question is still planned and served, the
  // chance the bracket picks on is the chance the scorer gives the answer (to 1e-9; the same session reading plannedP is
  // off it), an Again is never served under the band, and a question out of the band says why. The simulated player is
  // the model's own: this says what follows from the rule, not how players learn.
  test(`${subject}: with the state on, the bracket picks on the chance the answer is scored with`, () => {
    const n = subject === 'coral' ? 120 : 60,
      now = session(subject, 'bracket', n, 5, {M: MODEL}),
      before = session(subject, 'bracket', n, 5, {M: MODEL, read: 'plannedP'}),
      gap = L => mean(L.map(q => Math.abs(q.sc - q.p)));
    assert.strictEqual(now.length, n);
    now.forEach((q, i) => assert.ok(Math.abs(q.sc - q.p) < 1e-9, `question ${i} (${q.r}): picked on ${q.p}, scored ${q.sc}`));
    assert.ok(gap(before) > 0.02, `reading plannedP, the gap: ${gap(before).toFixed(3)}`);
    now
      .filter(q => q.r === 'again')
      .forEach(q => assert.ok(q.p >= q.T - 0.1 - 1e-9, `an Again served at ${q.p.toFixed(3)} for an aim of ${q.T.toFixed(3)}`));
    now
      .filter(q => Math.abs(q.p - q.T) > 0.1 + 1e-9)
      .forEach(q => assert.ok(['hard', 'easy', 'gap'].includes(q.fb), `served at ${q.p.toFixed(3)} for ${q.T.toFixed(3)}, fb ${q.fb}`));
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
  assert.deepStrictEqual(
    [...C.SEL_KEYS],
    [
      'v',
      't',
      'ta',
      'tb',
      'r',
      'pp',
      'pd',
      'wa',
      'of',
      'g',
      'bf',
      's0',
      'r0',
      'sa',
      'sb',
      'fb',
      'pl',
      'ps',
      'mt',
      'md',
      'fl',
      'im',
      'ck',
      'o',
      'vd'
    ]
  );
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
  assert.strictEqual(F.SEL_V, 5);
  const quiz = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8'),
    i = quiz.indexOf("function planPhoto(cur = 'quiz', at = answersSoFar()) {"),
    src = quiz.slice(i, quiz.indexOf('\n}\n', i));
  ["'again', base0, false, set.gen)", "'duel', base0, false, set.gen)", "'draw', base0, true, set.gen)"].forEach(s =>
    assert.strictEqual(src.split('brkServe(').filter(x => x.includes(s.slice(0, 8)) && x.split('\n')[0].includes(s)).length, 1, s)
  );
  // off the bracket (the custom quiz, a comeback, or SERVE 0) no offer is asked of the photo draw: the baseline's one draw
  assert.strictEqual(src.split('brk ? SHADOW_OBS : 0').length - 1, 2);
  assert.strictEqual(src.split('bq ? SHADOW_OBS : 0').length - 1, 1);
});

// Codex on #1825, round 3: a question taken from the plans and redrawn after a session gap kept the balance it had
// counted. The running balance is cut (rule W27, its third finding): the target of every question is the aim in force, so
// nothing carried from one question to the next can go astray when a planned question is dropped or redrawn.
test('the target of every question is the aim in force, after any question served or redrawn (no running balance)', () => {
  const all = session('coral', 'bracket', 60);
  assert.ok(
    all.some(q => Math.abs(q.p - q.T) > 0.01),
    'chances served off the aim'
  );
  all.forEach((q, i) => assert.ok(near(q.Ts, q.T), `question ${i}: target ${q.Ts} for the aim ${q.T}`));
});

// Codex on #1825, round 3: the preflight read the unit's practice photos alone, so it refused an Again whose question
// photoSet would draw on a reserved photo taken back (takeBack). The preflight is cut (rule W27, its second finding): an
// Again or a duel is built through photoSet as any question and served on its built offers (bracketServes).
test('an Again whose only offer in the band is a reserved photo taken back is served on its built offers', () => {
  const E = engine('coral', 2),
    {F, ctx, M} = E,
    T = F.aimP(),
    t = E.met.find(n => ctx.GX(n).levels !== 2),
    g = ctx.GX(t),
    D0 = F.drawPhotos(t),
    obs = p => p.o || p.f,
    // the unit's observations by their easiest question: the easiest goes to the reserve, the hardest stays in practice
    byD = [...new Set(['wide', 'medium'].flatMap(v => D0.pics[v].map(obs)))].map(o => {
      const L = ['wide', 'medium'].flatMap(v => D0.pics[v].filter(p => obs(p) === o));
      return {o, d: Math.min(...L.map(p => D0.d.get(p).d))};
    }),
    whole = byD.sort((a, b) => a.d - b.d),
    easy = whole[0].o,
    hard = whole[whole.length - 1].o;
  assert.ok(whole.length >= 2 && whole[whole.length - 1].d - whole[0].d > 0.5, 'observations apart: ' + whole.map(x => x.d.toFixed(2)));
  // practice keeps the hard observation alone, already shown; the easy one is this player's reserve
  const views = g.views,
    held = g.held;
  g.held = {};
  g.views = {};
  for (const v of ['wide', 'medium', 'macro']) {
    g.views[v] = (views[v] || []).filter(p => obs(p) === hard);
    g.held[v] = (views[v] || []).filter(p => obs(p) === easy).map(p => ({...p, ho: 1}));
  }
  // the practice observation already shown to this player (s.ps: core.js shownAll), so its species takes its reserve back
  const s0 = ctx.P[t],
    s = {...s0, ps: {}};
  ['wide', 'medium', 'macro'].forEach(v => g.views[v].forEach(p => (s.ps[p.f] = [1, 0])));
  // the ability at which the reserved observation's Again sits at the aim
  let a = -6,
    b = 8,
    set = null;
  const easyP = th => {
    ctx.P[t] = {...s, th};
    set = F.photoSet(t, null, 0, 2, 'again', null, F.SHADOW_OBS);
    const L = (set.alts || [set]).map(x => ({x, p: F.plannedP(t, [t, E.met[1]], 2, false, x.shown).pp}));
    return L.find(o => o.x.shown.some(p => obs(p) === easy));
  };
  for (let i = 0; i < 30; i++) {
    const m = (a + b) / 2,
      e = easyP(m);
    if (e && e.p < T) a = m;
    else b = m;
  }
  const e = easyP(b),
    ps = (set.alts || [set]).map(x => F.plannedP(t, [t, E.met[1]], 2, false, x.shown).pp);
  assert.ok(e && Math.abs(e.p - T) <= F.SHADOW_BAND, 'the reserved observation is offered, in the band: ' + (e && e.p));
  assert.ok(
    ps.some(p => p < T - F.SHADOW_BAND),
    'the practice observation is under the band: ' + ps
  );
  assert.ok(F.bracketServes(F.bracketPick(ps, T, T)), 'served on its built offers');
  // no preflight left to refuse it before it is built
  assert.ok(!F.bracketCan || F.bracketCan(t, 'again', T), 'a preflight refuses it');
  const quiz = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8');
  assert.ok(!quiz.includes('bracketCan('), 'quiz.js planPhoto still reads a preflight');
  ((g.views = views), (g.held = held), (ctx.P[t] = s0));
});
