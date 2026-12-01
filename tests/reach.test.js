require('./slot.js').testGuard();
// Within reach (model.js reachOf, weight; docs/LEARNING.md "Within reach"; REE-373): among the genera met, one whose
// easiest photo sits above the target a question on it aims at weighs less in the draw, softly, and comes back as its
// ability rises. model.js's own code run in Node on stubs (the player's abilities, the genus's easiest photo, the format
// offsets); drawPhotosCalc's easiest photo (lo) on a stub unit.
const test = require('node:test');
const assert = require('node:assert');
const cut = require('./block.js');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'model.js'), 'utf8');
const block = (a, b, o) => cut(SRC, a, b, {file: 'model.js', ...o});
// FORMAT, formatAt and aimOff as model.js has them, and the draw weight's block (drawW, REACH, reachOf, weight).
const FORMAT_SRC = block('const FORMAT = [', 'const singleP = '),
  AIM_SRC = block('const aimP = () => ', '// The schedule of the format (step 1)'),
  DRAW_SRC = block('let lastQs = [];', '// Progressive path (Pierre'),
  WEIGHTED_SRC = block('function weighted(list) {', '\n}\n', {through: 1}),
  WPICK_SRC = block('function wpick(L, f) {', '\n}\n', {through: 1}),
  CALC_SRC = block('const drawPhotosCalc = n => {', '\n};\n', {through: 1});

// th: each genus's ability; lo: each genus's easiest photo {d, sd} (null: none); level: the global level (the aim);
// fmt: the per-format offsets served; exam: genera whose exam is on, ready true or false; P: the records.
function model({
  th = {},
  lo = {},
  level = 0,
  fmt = {k2: [1.19, 1000], k4: [0.24, 2000], again: [0.16, 700]},
  exam = {},
  P = {},
  reach = null
} = {}) {
  const ctx = {
    P: {'~level': {th: level}, ...P},
    LEVEL: '~level',
    PICKD: {P: C.TARGET_P, AIM: C.AIM},
    aimOf: C.aimOf,
    fmtOff: C.fmtOff,
    pfmt: () => fmt,
    sig: x => 1 / (1 + Math.exp(-x)),
    ELO: C.ELO,
    ability: n => th[n] ?? 0,
    genusDiff: () => 0,
    // The draw's data per unit, and its lookup for a loop (app.js keyView fn), counted.
    drawPhotos: Object.assign(n => (ctx.reads.one++, {lo: n in lo ? lo[n] : {d: -3, sd: 0.7}}), {
      fn: () => (ctx.reads.fn++, n => ({lo: n in lo ? lo[n] : {d: -3, sd: 0.7}}))
    }),
    reads: {one: 0, fn: 0},
    shareW: (list, ws) => ws,
    examOn: n => n in exam,
    examReady: n => !!exam[n]
  };
  vm.createContext(ctx);
  const src =
    FORMAT_SRC +
    AIM_SRC +
    (reach === null ? DRAW_SRC : DRAW_SRC.replace(/const REACH = \d+(\.\d+)?;/, `const REACH = ${reach};`)) +
    WEIGHTED_SRC +
    WPICK_SRC;
  ctx.pick = L => L[Math.floor(Math.random() * L.length)];
  vm.runInContext(src + '\nthis.M = {reachOf, reachPick, weight, weighted, drawW, aimOff, REACH, setLast: L => (lastQs = L)};', ctx);
  ctx.M.reads = ctx.reads;
  return ctx.M;
}
// The target a 2-choice question aims its photo at (photoSet: ability - aimOff(k, the format's offset)).
const tgt2 = (M, th) => th - M.aimOff(2, 1.19);

test('within reach: an easiest photo at the target or below it leaves the weight as it was', () => {
  const M = model({th: {A: -1}, lo: {A: {d: -3, sd: 0.7}}});
  assert.strictEqual(M.reachOf('A'), 1);
  const at = model({th: {A: -1}});
  const d = tgt2(at, -1);
  assert.strictEqual(model({th: {A: -1}, lo: {A: {d, sd: 0.7}}}).reachOf('A'), 1);
  // No photo at all: no factor.
  assert.strictEqual(model({th: {A: -1}, lo: {A: null}}).reachOf('A'), 1);
});

test('within reach: the further the easiest photo sits above the target, the less the genus weighs, never 0', () => {
  const base = model({th: {A: -1}}),
    t = tgt2(base, -1),
    r = g => model({th: {A: -1}, lo: {A: {d: t + g, sd: 0.7}}}).reachOf('A');
  // The photo draw's own targeting weight, exp(-z^2 / 2), z the distance over the photo's width.
  assert.ok(Math.abs(r(0.7) - Math.exp(-0.5)) < 1e-9, r(0.7));
  assert.ok(r(0.3) > r(0.8) && r(0.8) > r(1.4) && r(1.4) > r(2));
  assert.ok(r(0.82) > 0.45 && r(0.82) < 0.55, 'about half at 0.8 logits: ' + r(0.82));
  assert.ok(r(2) > 0 && r(2) < 0.03, r(2));
  // A wider targeting (a photo few players have answered) sets the genus aside less.
  assert.ok(model({th: {A: -1}, lo: {A: {d: t + 1.4, sd: 1.2}}}).reachOf('A') > r(1.4));
});

test('within reach: the format is the most generous a question could have at the ability (2 choices under 2 traps)', () => {
  // At ability -1 a question has no trap, so it counts as 2 plausible choices with the k2 offset: the photo is aimed
  // harder than the ability and a photo 0.3 above the ability is within reach.
  const M = model({th: {A: -1}, lo: {A: {d: -0.7, sd: 0.7}}});
  assert.strictEqual(M.reachOf('A'), 1);
  // Aimed as a 4-choice question it would not be: the format matters.
  assert.ok(-0.7 > -1 - M.aimOff(4, 0.24));
  // At ability 1 (3 traps) the 4-choice aim is read: the same gap above its target sets the genus aside as much.
  const hi = model({th: {B: 1}}),
    t4 = 1 - hi.aimOff(4, 0.24);
  const r4 = model({th: {B: 1}, lo: {B: {d: t4 + 0.7, sd: 0.7}}}).reachOf('B');
  assert.ok(Math.abs(r4 - Math.exp(-0.5)) < 1e-9, r4);
  // Without the sheet's offsets (a subject it does not rate), the 2-choice aim alone.
  const no = model({th: {A: -1}, lo: {A: {d: -0.7, sd: 0.7}}, fmt: {}});
  assert.ok(no.reachOf('A') < 1);
});

test('within reach: a genus set aside comes back as its ability rises (the level lifting it), whatever the photo', () => {
  const lo = {A: {d: 0.4, sd: 0.7}},
    r = th => model({th: {A: th}, lo}).reachOf('A');
  assert.ok(r(-1.5) < 0.1, r(-1.5));
  assert.ok(r(-1) > r(-1.5) && r(-0.5) > r(-1) && r(0) > r(-0.5));
  assert.strictEqual(r(0.3), 1);
});

test('the draw weight: a genus out of reach weighs less than one within reach; the exam and the recent hold-back as before', () => {
  const P = {A: {ok: 2, ko: 6}, B: {ok: 2, ko: 6}};
  const M = model({P, th: {A: -1.2, B: -1.2}, lo: {A: {d: 0.6, sd: 0.7}, B: {d: -2, sd: 0.7}}});
  // Same record, same ability: only the easiest photo differs.
  assert.strictEqual(M.drawW('A'), M.drawW('B'));
  assert.strictEqual(M.weight('B'), M.drawW('B'));
  assert.ok(M.weight('A') < 0.2 * M.weight('B'), `${M.weight('A')} vs ${M.weight('B')}`);
  assert.ok(M.weight('A') > 0);
  M.setLast(['A']);
  assert.ok(Math.abs(M.weight('A') - 0.1 * M.drawW('A') * M.reachOf('A')) < 1e-12);
  // A genus ready for its exam question weighs 1 whatever its photos (the exam's hard photos are its own choice).
  const E = model({P, th: {A: -1.2}, lo: {A: {d: 0.6, sd: 0.7}}, exam: {A: true}});
  assert.strictEqual(E.weight('A'), 1);
  const W = model({P, th: {A: -1.2}, lo: {A: {d: 0.6, sd: 0.7}}, exam: {A: false}});
  assert.ok(Math.abs(W.weight('A') - 0.05 * W.drawW('A')) < 1e-12);
});

test('the draw (weighted): a genus out of reach is drawn far less often, its data read once for the loop', () => {
  const P = {A: {ok: 2, ko: 6}, B: {ok: 2, ko: 6}, C: {ok: 2, ko: 6}};
  const M = model({P, th: {A: -1.2, B: -1.2, C: -1.2}, lo: {A: {d: 0.9, sd: 0.7}, B: {d: -2, sd: 0.7}, C: {d: -2, sd: 0.7}}});
  const n = {A: 0, B: 0, C: 0},
    N = 3000;
  for (let i = 0; i < N; i++) n[M.weighted(['A', 'B', 'C'])]++;
  assert.strictEqual(M.reads.fn, N);
  assert.strictEqual(M.reads.one, 0);
  // A weighs about 0.04 of B or C: about 2% of the draws (before the change: a third).
  assert.ok(n.A / N < 0.08 && n.A > 0, JSON.stringify(n));
  const off = model({P, th: {A: -1.2, B: -1.2, C: -1.2}, lo: {A: {d: 0.9, sd: 0.7}}, reach: 0}),
    m = {A: 0, B: 0, C: 0};
  for (let i = 0; i < N; i++) m[off.weighted(['A', 'B', 'C'])]++;
  assert.ok(m.A / N > 0.25, JSON.stringify(m));
});

test("the contrast questions (reachPick): asked with the chance of their best unit's reach, in their own format", () => {
  // An Again at ability -1: its own offset (again 0.16), not k2's (1.19), so its photo is aimed about a logit lower.
  const M = model({th: {A: -1, B: -1}}),
    tA = -1 - M.aimOff(2, 0.16);
  const at = (dA, dB) => model({th: {A: -1, B: -1}, lo: {A: {d: dA, sd: 0.7}, B: {d: dB, sd: 0.7}}});
  // Within reach as a plain 2-choice question, not as an Again.
  const q = at(tA + 1, tA + 1);
  assert.strictEqual(q.reachOf('A'), 1);
  assert.ok(q.reachOf('A', -1, undefined, 'again') < 0.4, q.reachOf('A', -1, undefined, 'again'));
  // Both units within reach: always asked, either unit.
  const both = at(tA - 1, tA - 1),
    seen = new Set();
  for (let i = 0; i < 400; i++) seen.add(both.reachPick(['A', 'B'], 'again'));
  assert.deepStrictEqual([...seen].sort(), ['A', 'B']);
  // One within reach: always asked, on it far more often than on the other.
  const one = at(tA - 1, tA + 1.4),
    n = {A: 0, B: 0, null: 0};
  for (let i = 0; i < 2000; i++) n[one.reachPick(['A', 'B'], 'again')]++;
  assert.strictEqual(n.null, 0);
  assert.ok(n.B < 0.2 * n.A, JSON.stringify(n));
  // Neither: asked rarely (the chance of the better reach, here about 0.13), else null (the pair waits, no duel).
  const none = at(tA + 1.4, tA + 2),
    r = none.reachOf('A', -1, undefined, 'again'),
    m = {A: 0, B: 0, null: 0};
  for (let i = 0; i < 4000; i++) m[none.reachPick(['A', 'B'], 'again')]++;
  assert.ok(Math.abs((m.A + m.B) / 4000 - r) < 0.04, `${JSON.stringify(m)} vs ${r}`);
  assert.strictEqual(none.reachPick([], 'again'), null);
  // Switched off: always asked.
  const off = model({th: {A: -1}, lo: {A: {d: tA + 2, sd: 0.7}}, reach: 0});
  for (let i = 0; i < 50; i++) assert.strictEqual(off.reachPick(['A'], 'again'), 'A');
});

test('within reach: REACH 0 turns it off, and is the one constant of the rule', () => {
  const lo = {A: {d: 0.6, sd: 0.7}};
  assert.strictEqual(model({th: {A: -1.2}, lo, reach: 0}).reachOf('A'), 1);
  assert.strictEqual(model().REACH, 1);
  // A stronger setting sets aside more.
  assert.ok(model({th: {A: -1.2}, lo, reach: 2}).reachOf('A') < model({th: {A: -1.2}, lo}).reachOf('A'));
});

test("drawPhotosCalc keeps the unit's easiest question (lo): a colony's shown views averaged, one view alone SINGLE harder", () => {
  // Colony A: wide and closer (shown together), the mean of each view's easiest. Colony B: a corallites photo only, shown
  // alone. A photo the draw may not show is no easiest photo.
  const ph = {
    wide: [
      {f: 'w1', o: 'A', d: 0.5},
      {f: 'w2', o: 'A', d: -0.2},
      {f: 'bad', o: 'C', d: -3}
    ],
    medium: [{f: 'm1', o: 'A', d: 0.1, sd: 0.9}],
    macro: [{f: 'c1', o: 'B', d: 0.2, sd: 1.1}]
  };
  const ctx = {
    PICKD: {SINGLE: 0.5},
    GX: () => ({levels: ctx.lv}),
    lv: 3,
    gamePics: (n, v) => ph[v] || [],
    gamePhotoOk: (n, p) => p.f !== 'bad', // a photo the draw may not show is no easiest photo
    calU: () => 1,
    photoDiffOf: () => ({}),
    setFiles: () => new Set(),
    varHome: n => n,
    nAnswers: () => 4,
    photoDiff: (n, p) => p.d,
    calSd: p => p.sd || 0.7,
    calBonus: () => 1,
    setBonus: () => 1,
    refLevel: () => false,
    varKindOf: () => '',
    mimIn: () => null
  };
  vm.createContext(ctx);
  vm.runInContext(CALC_SRC + '\nthis.calc = drawPhotosCalc;', ctx);
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  let out = ctx.calc('A');
  assert.ok(near(out.lo.d, (-0.2 + 0.1) / 2) && near(out.lo.sd, (0.7 + 0.9) / 2), JSON.stringify(out.lo));
  // B's corallites photo alone is easier than A's pair once it is easy enough: 0.2 + SINGLE = 0.7 > -0.05; at -0.8, -0.3.
  ph.macro[0].d = -0.8;
  out = ctx.calc('A');
  assert.ok(near(out.lo.d, -0.3) && near(out.lo.sd, 1.1), JSON.stringify(out.lo));
  // Colony A without its closer view: one view alone, SINGLE harder.
  ph.medium = [];
  ph.macro = [];
  assert.ok(near(ctx.calc('A').lo.d, -0.2 + 0.5));
  // A two-level unit shows wide and close-up (its macro, closer photos included), averaged.
  ctx.lv = 2;
  ph.medium = [{f: 'm1', o: 'A', d: 0.1, sd: 0.9}];
  assert.ok(near(ctx.calc('A').lo.d, (-0.2 + 0.1) / 2));
  ctx.lv = 3;
  ph.wide = [];
  ph.medium = [];
  ph.macro = [];
  assert.strictEqual(ctx.calc('A').lo, null);
});

test("an Again out of reach waits at the head of its queue (quiz.js planPhoto's own code, the game stubbed)", () => {
  const QSRC = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8');
  let reach = null,
    past = 0;
  const ctx = {
    GX: n => ({name: n}),
    pool: () => ['A', 'B', 'C'],
    CUSTOM_H: 'practice/custom/play',
    customSel: () => null,
    holdEase: () => 0,
    CONTRAST: {GAP: 2},
    introReady: () => true,
    closed: () => false,
    // model.js reachPick: the unit asked, or null (out of reach); counted.
    reachPick: (L, f) => (ctx.asks.push([L.slice(), f]), reach),
    asks: [],
    // Past the Again's branch (no unit given for it): the rest of the planner is not loaded.
    rustNow: () => {
      if (reach) return;
      past++;
      throw new Error('past the Again');
    },
    cbIn: () => false,
    recallAt: () => 1,
    uname: n => n,
    shuffle: L => L,
    photoSet: () => ({shown: []}),
    mimKeep: () => null
  };
  vm.createContext(ctx);
  vm.runInContext(
    block("// A choice's label as its button shows it", '// The units of L whose label') +
      'let rematch = [], twoAt = -Infinity, twoPair = "";\n' +
      cut(QSRC, "function planPhoto(cur = 'quiz', at = answersSoFar()) {", '\n}\n', {through: 1, file: 'quiz.js'}) +
      '\nthis.M = {planPhoto, queue: L => (rematch = L, twoAt = -Infinity), left: () => rematch.map(r => r.pair.join("|")), two: () => twoAt};',
    ctx
  );
  const plan = () => {
    try {
      return ctx.M.planPhoto('quiz', 10);
    } catch (e) {
      assert.strictEqual(e.message, 'past the Again');
      return null;
    }
  };
  ctx.M.queue([
    {pair: ['A', 'B'], at: 5},
    {pair: ['B', 'C'], at: 6}
  ]);
  // Out of reach: no Again now, the pair stays first in the queue, the spacing untouched; the question goes on to the draw.
  assert.strictEqual(plan(), null);
  assert.strictEqual(past, 1);
  assert.deepStrictEqual(ctx.M.left(), ['A|B', 'B|C']);
  assert.strictEqual(ctx.M.two(), -Infinity);
  assert.deepStrictEqual(ctx.asks[0], [['A', 'B'], 'again']);
  // Within reach at a later question: asked on the unit reachPick gave, and it leaves the queue.
  reach = 'B';
  const q = plan();
  assert.ok(q && q.again && q[1] === 'B', JSON.stringify(q));
  assert.deepStrictEqual(ctx.M.left(), ['B|C']);
  assert.strictEqual(ctx.M.two(), 10);
});
