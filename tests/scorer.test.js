require('./slot.js').testGuard();
// One scorer (docs/LEARNING.md "One scorer"): quiz.js answer and the full replay of the answer log (core.js replayProgress: the sheet's, the admin's, this
// device's own) score an answer through core.js scoreAnswer, and every answer logs what the game scored it with (its
// scoring record sc: photo difficulty, memory, mix-ups, look-alike test, recalls, the hint revealed after it). So the
// replay of a recorded session gives exactly the state the game had, field by field, whatever pooled stats the replay
// holds (the device's stats moved during the session; the sheet's are others again).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const block = require('./block.js');
const C = require('../core.js');

const GEN = {
  A: {look: ['B'], fam: 'F1'},
  B: {look: ['A'], fam: 'F1'},
  C: {look: [], fam: 'F2'},
  D: {look: [], fam: 'F3'},
  E: {look: [], fam: 'F4'}
};
const G = Object.keys(GEN);
const quiz = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8');

// A recorded session: the game's side is quiz.js's question (core.js scoreInputs) with the device's model.js inputs stubbed (photo
// ratings and memory offsets that change during the session, as the device's ?stats=1 cache does), scored by
// core.js scoreAnswer, logged as quiz.js answer logs it (e, th, sc).
function session(seed, n) {
  const r = (a => () => ((a = (a * 16807) % 2147483647), a / 2147483647))(seed),
    pick = L => L[Math.floor(r() * L.length)],
    // A shuffle that draws the same numbers on every engine (a random comparator does not: its calls depend on the sort).
    shuffle = L => {
      const a = L.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    P = {},
    log = [];
  let pdiff = {}, // the device's photo ratings, refreshed now and then
    pmem = [0, -0.4, -1, -1.6],
    pconf = {},
    pfmt = {}, // the device's per-format offsets (?stats=1 fmt), refreshed with the rest
    pgd = {};
  const st = n => P[n] || (P[n] = {ok: 0, ko: 0, streak: 0});
  for (let i = 0; i < n; i++) {
    if (i % 25 === 0) {
      // A new ?stats=1 reply on the device: other photo ratings, memory offsets and pooled mix-ups.
      pdiff = Object.fromEntries(G.flatMap(g => [0, 1, 2, 3, 4].map(j => [g.toLowerCase() + j, Math.round((r() * 3 - 1.2) * 1e4) / 1e4])));
      pmem = [0, -0.2 - r() * 0.5, -0.8 - r() * 0.5, -1.3 - r() * 0.6];
      pconf = {'A|B': [20 + i, 3 + Math.floor(r() * 8)], 'C|D': [10, Math.floor(r() * 5)]};
      pfmt = {k4: [0, 500], again: [Math.round(r() * 1500) / 1000, 200], typed: [-0.4, 60]};
      pgd = Object.fromEntries(G.map(g => [g, Math.round((r() * 2 - 1) * 1e3) / 1e3]));
    }
    const target = pick(G),
      typed = r() < 0.15,
      k4 = r() < 0.3 ? 2 : 4,
      others = shuffle(G.filter(x => x !== target)),
      choices = typed ? [] : [target, ...others.slice(0, k4 - 1)].sort(),
      th = C.abilityOf(P, target),
      good = r() < 0.6 + 0.1 * Math.tanh(th),
      c = good ? target : typed ? (r() < 0.4 ? '' : pick(others)) : pick(choices.filter(x => x !== target)),
      files = [0, 1, 2, 3, 4].map(j => target.toLowerCase() + j),
      ph = (r() < 0.3 ? [pick(files)] : [files[0], pick(files.slice(1))]).map(f => ({f, view: 'wide'})),
      // A corallites hint, opened or not: left closed, it is revealed after the answer (shown, never recognised).
      hint = r() < 0.5 ? {f: target.toLowerCase() + '-hint' + (i % 3), view: 'macro'} : null,
      opened = hint && r() < 0.5,
      phAll = hint ? [...ph, hint] : ph,
      unseen = hint && !opened ? hint : null,
      warm = r() < 0.3,
      SHOWNQ = warm ? {warm: true, cb: Math.round(r() * 1000) / 1000} : null,
      tm = {rt: r() < 0.9 ? Math.round((2 + r() * 12) * 10) / 10 : undefined},
      k = typed ? Infinity : k4,
      mode = 'quiz' + (warm ? '|c' : '') + (!typed && k4 < 4 ? '|k' + k4 : '') + (typed ? '|t' : '');
    // model.js's inputs on the device now (stubbed): photo ratings, memory, mix-ups (pooled and the player's own),
    // look-alike test, recall.
    const pooled = (t, x) => C.confScore(pconf[t < x ? t + '|' + x : x + '|' + t], GEN[t].look.includes(x) ? C.CONF.LOOK : C.CONF.BASE);
    const seenPh = phAll.filter(p => p !== unseen);
    const model = {
      unit: x => GEN[x],
      single: 0.5, // quiz.js recordAnswer: one view alone among the photos seen (REE-343: a hint left closed is none of them)
      photoDiff: (t, p) => pdiff[p.f] || 0,
      famOf: (t, L) =>
        C.memFam(
          L.map(p => (st(t).ps || {})[p.f]),
          pmem
        ),
      confTerm: (t, L, kk) => (kk >= 3 ? Math.max(0, ...L.filter(x => x !== t).map(x => C.confGap(C.pairConf(P, t, x), pooled(t, x)))) : 0),
      pgLook: (t, L) =>
        L.some(x => x !== t && (pooled(t, x) >= C.CONF.TRAP || C.confScore(C.pairConf(P, t, x), pooled(t, x)) >= C.CONF.TRAP)),
      startP: () => 0,
      pfmt: () => pfmt, // model.js pfmt: the device's offsets (this session plays a subject the sheet rates)
      // The domain-score bar's genus offsets (model.js genusDiff), which the device's ?stats=1 replies move too.
      genusDiff: t => pgd[t] || 0,
      photoTimeQ: () => undefined // quiz.js photoTimeQ: no photo time term (before RTNET_SHEET)
    };
    const recallAt = () => Math.round((0.5 + r() * 0.5) * 1000) / 1000;
    st(target);
    // The question as quiz.js recordAnswer has it (core.js scoreInputs), with the device's model.js inputs stubbed above: no
    // photo of the mimicry class (like), no Find the X (fx; tests/findx.test.js), no typed question's smaller fault (z).
    // The recalls recordAnswer is handed: a comeback question's, else 1.
    const q = C.scoreInputs(
        {
          t: target,
          c,
          ok: good,
          k,
          chs: choices,
          seen: seenPh,
          unseen,
          fx: null,
          R: warm && typeof SHOWNQ.cb === 'number' ? SHOWNQ.cb : 1,
          Rc: warm && !good && GEN[c] ? recallAt(c) : 1,
          like: null,
          z: null,
          mq: mode,
          sec: tm.rt
        },
        model
      ),
      res = C.scoreAnswer(P, q);
    log.push({
      id: 'a' + i,
      t: new Date(Date.UTC(2026, 10, 7) + i * 60e3).toISOString(),
      g: target,
      a: c,
      ok: good ? 1 : 0,
      m: mode,
      ph: seenPh.map(p => p.f).join(' '),
      ch: choices.join(' '),
      e: Math.round(100 * res.e) / 100,
      th: res.th0,
      nw: 0,
      ...(typeof tm.rt === 'number' ? {rt: tm.rt} : {}),
      sc: C.scoreLog(q, res)
    });
  }
  return {P, log};
}

// Every field the game keeps, the same in the replay; no genus more or less.
function same(R, P, why) {
  assert.deepStrictEqual(Object.keys(R).sort(), Object.keys(P).sort(), `${why}: the genera`);
  for (const g of Object.keys(P))
    for (const f of Object.keys(P[g]))
      assert.deepStrictEqual(R[g][f], P[g][f], `${why}: ${g}.${f} replayed ${JSON.stringify(R[g][f])}, game ${JSON.stringify(P[g][f])}`);
}

test('quiz.js answer scores through core.js scoreAnswer and logs its scoring record', () => {
  // The one recorder (quiz.js recordAnswer), which quiz.js answer and live.js liveLog both call.
  const game = block(quiz, 'function answer(cur, c, target, ph, cor, unseen, tm = {}, tap = null, lost = []) {', '\n}\n', {
      file: 'quiz.js'
    }),
    live = block(fs.readFileSync(path.join(__dirname, '..', 'live.js'), 'utf8'), 'function liveLog(S, o) {', '\n}\n', {file: 'live.js'});
  assert.ok(game.includes('recordAnswer({') && live.includes('recordAnswer({'));
  for (const x of ['scoreAnswer(', 'logAnswer(', 'holdStep('])
    assert.ok(!game.includes(x) && !live.includes(x), `quiz.js answer or live.js liveLog calls ${x} itself`);
  const ans = block(quiz, 'function recordAnswer({', '\n}\n', {file: 'quiz.js'});
  assert.ok(ans.includes('const res = scoreAnswer(P, q)'));
  assert.ok(ans.includes('sc: scoreLog(q, res)'));
  assert.ok(ans.includes('e: Math.round(100 * res.e) / 100'));
  // No second scorer: the steps are scoreAnswer's only.
  for (const x of ['eloStep(', 'abilityStep(', 'pgStep(', 'pgMissW(', 'pgMemW(', 'rtAdd(', 'levelSeed('])
    assert.ok(!ans.includes(x), `quiz.js answer calls ${x}`);
  const core = fs.readFileSync(path.join(__dirname, '..', 'core.js'), 'utf8'),
    rp = block(core, '  function replayProgress(rows, o = {}) {', '\n  }\n', {file: 'core.js'});
  assert.ok(rp.includes('scoreAnswer(pl.P, q)'));
  for (const x of ['eloStep(', 'pgStep(', 'pgMissW(', 'pgMemW(', 'rtAdd(', 'levelSeed('])
    assert.ok(!rp.includes(x), `replayProgress calls ${x}`);
});

test('a recorded session replays to the state the game had, field by field, whatever stats the replay holds', () => {
  for (const seed of [3, 11, 29]) {
    const {P, log} = session(seed, 200),
      rows = log.map(a => C.logRow(a, 'me'));
    // The session covers what the scorer takes: comebacks, hints left closed, typed answers, misses on a game genus and
    // "I don't know", 2-choice questions, photos seen again, the mix-ups term and the look-alike test both ways.
    const sc = log.map(a => a.sc);
    assert.ok(sc.some(x => x.r !== undefined) && sc.some(x => x.g !== undefined), 'recalls logged');
    assert.ok(sc.some(x => x.h) && sc.some(x => x.f) && sc.some(x => x.c) && sc.some(x => x.l) && sc.some(x => !x.l));
    assert.ok(log.some(a => /\|t/.test(a.m) && !a.a) && log.some(a => !a.ok && GEN[a.a]));
    assert.ok(sc.some(x => x.o) && sc.some(x => !x.o), 'format offsets logged (o), and answers without one');
    // Other pooled stats than any the device held: the replay does not read them for a row with its scoring record.
    for (const o of [{}, {mem: [0, -1, -2, -3], conf: {'A|B': [500, 400]}, fmt: {again: [2, 900], k4: [-1, 900]}}]) {
      same(C.replayProgress(rows, {gen: GEN, ...o}).me.P, P, `seed ${seed}, the whole log`);
      // The sheet's replay of the first answers, then this device's on top (sync.js replayAdopt).
      const head = C.replayProgress(rows.slice(0, 70), {gen: GEN, ...o});
      same(C.replayProgress(rows.slice(70), {gen: GEN, ...o, start: head}).me.P, P, `seed ${seed}, going on from a replay`);
    }
    // The sheet's rows carry the record as the cell's JSON (Code.gs rowOf_): the same.
    const cells = rows.map(x => x.map((v, i) => (i === C.LOG_SC && v ? JSON.stringify(v) : v)));
    same(C.replayProgress(cells, {gen: GEN}).me.P, P, `seed ${seed}, the sheet's cells`);
  }
});

test('scoreRec: the logged record, its defaults left out, broken values dropped', () => {
  assert.deepStrictEqual(C.scoreRec({d: 0.12345, f: 0, c: 0, l: 0, r: 1, g: 1}), {d: 0.123});
  assert.deepStrictEqual(C.scoreRec('{"d":-1,"f":-0.4,"c":0.2,"l":1,"r":0.75,"g":0.5,"h":"acropora-macro-1"}'), {
    d: -1,
    f: -0.4,
    c: 0.2,
    l: 1,
    r: 0.75,
    g: 0.5,
    h: 'acropora-macro-1'
  });
  for (const x of [null, '', 'x', '{bad', {}, {d: 'a'}, {d: Infinity}, {d: 99}, [1]])
    assert.strictEqual(C.scoreRec(x), null, JSON.stringify(x));
  assert.deepStrictEqual(C.scoreRec({d: 1, r: 3, g: -1, h: 'a b', f: NaN}), {d: 1});
  // The game scores with the values as they are logged (scoreIn rounds them first).
  const q = C.scoreIn({d0: 0.12345, fam: -0.33333, cf: 0.0004, R: 0.81234});
  assert.deepStrictEqual([q.d0, q.fam, q.cf, q.R, q.Rc], [0.123, -0.333, 0, 0.812, 1]);
});

test('a row logged before the scorer still replays by its logged e (the inversion), as before', () => {
  // The same answer, without its record: the difficulty recovered from e, the weights on the logged th.
  const {log} = session(5, 40),
    plain = log.map(a => {
      const x = {...a};
      delete x.sc;
      return x;
    }),
    R = C.replayProgress(
      plain.map(a => C.logRow(a, 'me')),
      {gen: GEN}
    ).me;
  assert.strictEqual(R.used, plain.filter(a => a.ph).length);
  assert.ok(Object.keys(R.P).every(g => R.P[g].ok + R.P[g].ko >= 0));
});

// Typed mix-ups in the pooled pairs (core.js confAdd; docs/decisions/2026-11-18-typed-answers-rest.md): the pooled
// pairs the sheet serves change, and a row logged before its scoring record rebuilds its mix-ups term and look-alike
// test from them, so the change appends a coral rules version (rule D5) and the sheet replays every coral player once;
// a row with its record replays as the game scored it.
test('typed mix-ups in the pooled pairs: a rules version, the rows before the scorer replayed with them, the rows with it unchanged', () => {
  // The coral rules versions run with no gap, version 11 for this change, with no card (rule D6).
  C.RVS.forEach((x, i) => assert.strictEqual(x.v, i + 1, 'rules versions run with no gap'));
  assert.strictEqual(C.RVS.at(-1).v, C.RV);
  assert.strictEqual(C.rvOf('coral'), C.RV);
  const last = C.RVS.find(x => x.v === 11);
  assert.ok(/Typed mix-ups in the pooled pairs/.test(last.why) && /confAdd/.test(last.why), last.why);
  assert.strictEqual(last.msg, null);
  // The pooled pairs before (the choices only) and after: trusted players typed B for A twelve times (confAdd). Every
  // other pair is pooled as often mixed up, so the player's own excess (the mix-ups term, confGap) is on A / B alone.
  const before = Object.fromEntries(G.flatMap((x, i) => G.slice(i + 1).map(y => [x + '|' + y, [100, 60]])));
  before['A|B'] = [60, 6];
  const after = JSON.parse(JSON.stringify(before));
  for (let i = 0; i < 12; i++) C.confAdd(after, 'A', 'B', 0, 'quiz|t', '');
  assert.deepStrictEqual(after['A|B'], [72, 18]);
  assert.ok(C.confScore(before['A|B'], C.CONF.LOOK) < C.CONF.TRAP && C.confScore(after['A|B'], C.CONF.LOOK) >= C.CONF.TRAP);
  for (const seed of [3, 11, 29]) {
    const {P, log} = session(seed, 160),
      rows = log.map(a => C.logRow(a, 'me')),
      // The same answers logged before the scorer (no sc) and before the app logged its mix-ups term in e (CF_LOGGED):
      // replayed from their logged e, with the replay's own mix-ups term and look-alike test from the pooled pairs.
      old = log
        .map((a, i) => {
          const x = {...a, t: new Date(C.CF_LOGGED - 1e3 - (log.length - i) * 60e3).toISOString()};
          delete x.sc;
          return x;
        })
        .map(a => C.logRow(a, 'me')),
      L0 = [],
      L1 = [],
      R0 = C.replayProgress(old, {gen: GEN, conf: before, onAnswer: (r, x) => L0.push([r[2], r[10], x.cf])}).me.P,
      R1 = C.replayProgress(old, {gen: GEN, conf: after, onAnswer: (r, x) => L1.push([r[2], r[10], x.cf])}).me.P;
    assert.ok(
      L0.some((x, i) => x[2] !== L1[i][2]),
      `seed ${seed}: the mix-ups term of a question with the pair among its choices moves`
    );
    assert.notDeepStrictEqual(R1, R0, `seed ${seed}: the rows before the scorer replay differently under the new pairs`);
    assert.ok(
      ['A', 'B'].some(g => JSON.stringify(R1[g]) !== JSON.stringify(R0[g])),
      `seed ${seed}: a genus of the pair moves`
    );
    // Only the pair's questions move: the rows that never meet A or B replay the same.
    const noAB = old.filter(r => !/^[AB]$/.test(r[2]) && !/\b[AB]\b/.test(r[10]) && !/^[AB]$/.test(r[3]));
    assert.deepStrictEqual(
      C.replayProgress(noAB, {gen: GEN, conf: after}).me.P,
      C.replayProgress(noAB, {gen: GEN, conf: before}).me.P,
      `seed ${seed}: rows that never meet the pair replay the same`
    );
    // With their scoring record: the state the game had, under either pairs.
    same(C.replayProgress(rows, {gen: GEN, conf: before}).me.P, P, `seed ${seed}, pairs before`);
    same(C.replayProgress(rows, {gen: GEN, conf: after}).me.P, P, `seed ${seed}, pairs after`);
  }
});

// REE-343, REE-338 (with REE-26 point 11 a, Pierre, 2026-11-27 ~08:43 Manila, «ok»): what the scorer reads of the photos
// is what was seen when answering. quiz.js recordAnswer's own source, up to its question to the scorer (q), run with the
// model's inputs stubbed: the same displayed photo, choices, state, answer and time; only what is not seen changes.
test('recordAnswer: a corallites hint left closed, or a photo not in, enters neither the difficulty nor the one-view or time terms', () => {
  const SRC =
    block(quiz, 'function recordAnswer({', '\n  const res = scoreAnswer(P, q),', {file: 'quiz.js'}) + '\n  return q;\n}\nrecordAnswer;';
  const run = ({ph, unseen = null, lost = []}) => {
    const P = {},
      diff = {a1: 0, h0: 0, h2: 2, a2: 1.5};
    const env = {
      P,
      st: n => P[n] || (P[n] = {ok: 0, ko: 0, streak: 0}),
      dropPlans: () => {},
      mxRecalc: () => {},
      memRecalc: () => {},
      pmem: () => [],
      GX: () => ({}),
      PICKD: {SINGLE: 0.5},
      scoreInputs: C.scoreInputs,
      photoDiff: (t, p) => diff[p.f],
      famOf: () => 0,
      confTerm: () => 0,
      pgLook: () => false,
      startP: () => 0,
      // quiz.js photoTimeQ: the photos' time terms, here each photo's difficulty again
      photoTimeQ: L => L.reduce((t, p) => t + diff[p.f], 0) / Math.max(1, L.length),
      fmtOff: () => 0,
      pfmt: () => ({}),
      fmtOf: C.fmtOf,
      genusDiff: () => 0,
      boxQual: () => false, // model.js: a species' box (a coral genus has none)
      // app.js rankOf, core.js unitRankOf, the subject on screen: the rank asked, a time block's input of the state
      rankOf: () => '',
      unitRankOf: C.unitRankOf,
      SUBJ: C.SUBJECTS[0]
    };
    vm.createContext(env);
    return vm.runInContext(
      SRC,
      env
    )({cur: 'quiz', mq: 'quiz', target: 'A', c: 'A', k: 4, chs: ['A', 'B', 'C', 'D'], ph, unseen, lost, tm: {rt: 4}});
  };
  const a1 = {f: 'a1', view: 'wide'},
    a2 = {f: 'a2', view: 'medium'},
    h0 = {f: 'h0', view: 'macro'},
    h2 = {f: 'h2', view: 'macro'};
  // The issue's check: one photo shown, the hint left closed at difficulty 0, then 2: the same question for the scorer.
  const q0 = run({ph: [a1, h0], unseen: h0}),
    q2 = run({ph: [a1, h2], unseen: h2});
  assert.deepStrictEqual([q2.d0, q2.ti, q2.ph], [q0.d0, q0.ti, q0.ph]);
  assert.deepStrictEqual([q0.d0, q0.ti, q0.ph], [0.5, 0, ['a1']], 'one view alone: its difficulty and the one-view term');
  assert.strictEqual(q2.hint, 'h2', 'the hint left closed is still named: shown after the answer, never recognised');
  // The control: the hint opened is seen, and counts.
  const o2 = run({ph: [a1, h2]});
  assert.deepStrictEqual([o2.d0, o2.ti, o2.ph], [1, 1, ['a1', 'h2']]);
  // A photo that failed for good (its "photo missing" tile, question go's lost) was not seen either.
  const l2 = run({ph: [a1, a2], lost: [a2]});
  assert.deepStrictEqual([l2.d0, l2.ti, l2.ph], [0.5, 0, ['a1']]);
  assert.deepStrictEqual(run({ph: [a1, a2]}).ph, ['a1', 'a2']);
});

// One surprise, counted once: the genus shown moves by its own Elo step only; the level's step on the same answer reaches
// the other genera (their levelMove), never the genus that was answered.
test("scoreAnswer: an answer moves its genus once; the level's step on it reaches only the other genera", () => {
  const P = {B: {ok: 5, ko: 0, th: 0.5, h: '', lt: 0}, [C.LEVEL]: {ok: 5, ko: 0, th: 0}},
    q = {t: 'A', c: 'A', ok: true, k: 4, chs: [], ph: ['a1'], d0: 0, timed: false},
    a0 = C.abilityOf(P, 'A'),
    b0 = C.abilityOf(P, 'B');
  C.scoreAnswer(P, q);
  const own = P.A.th - a0;
  assert.ok(own > 0.25 && P[C.LEVEL].th > 0.15, `a first right answer: its own step ${own}, the level's ${P[C.LEVEL].th}`);
  assert.strictEqual(P.A.lt, P[C.LEVEL].th, 'the genus took the level after its step');
  assert.strictEqual(C.abilityOf(P, 'A'), P.A.th, 'at its next question: its own step, nothing more through the level');
  assert.ok(C.abilityOf(P, 'B') > b0, "another genus moves with the level's step");
  // A later answer on another genus moves the level again: that move reaches A (the level's moves from other answers).
  C.scoreAnswer(P, {...q, t: 'B', c: 'B', ph: ['b1']});
  assert.ok(C.abilityOf(P, 'A') > P.A.th);
  // The replay scores it the same (scoreAnswer): its record carries the level after the step.
  const log = [
      {
        id: 'x',
        t: new Date(Date.UTC(2026, 10, 7)).toISOString(),
        g: 'A',
        a: 'A',
        ok: 1,
        m: 'quiz',
        ph: 'a1',
        ch: '',
        e: 0.63,
        th: 0,
        nw: 1,
        sc: {d: 0}
      }
    ],
    R = C.replayProgress(
      log.map(a => C.logRow(a, 'me')),
      {gen: GEN}
    ).me.P;
  assert.strictEqual(R.A.lt, R[C.LEVEL].th);
});
