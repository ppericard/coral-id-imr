require('./slot.js').testGuard();
// The ultimate exam in the app (REE-27 step 4; Q395; docs/reviews/2026-11-23-fish-species-exams-design.md section 4;
// docs/decisions/2026-12-03-ultimate-exam-app.md): announced (Pierre, (c), 2026-11-26), ULTX.n questions with at most
// ULTX.miss misses ((d), 2026-11-26), keyed on the subject's score tree (rule S1). model.js ultState, ultStart, ultAnswer,
// ultUnits, ultPics, ultUnit, ultQuestion, run whole in the rated world's vm on the fish world (quiz.js and the rated world
// call the same functions); quiz.js logs its answers |u.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js'),
  RW = require('../tools/ratedworld.js');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  L = C.LEVEL,
  J = JSON.stringify;
const run = (e, js) => {
  const r = vm.runInContext(js, e.ctx);
  return Array.isArray(r) ? [...r] : r && typeof r === 'object' ? JSON.parse(J(r)) : r;
};
// A function of the vm's (fn: a literal name, or a literal expression of one) on values passed as they are, never written
// into the code: call(e, 'ultPics', n).
const call = (e, fn, ...a) => {
  e.ctx.__args = a;
  return run(e, `(${fn})(...__args)`);
};
const unitPics = (e, n) => call(e, 'n => (({need, pics}) => need.flatMap(pics))(examPics(n))', n);
// The fish world, its score tree's units, and a progress where every one of them is learned (the % before the cap: 100).
const fish = () => {
  const U = RW.unitsOf('fish'),
    e = RW.engine(U, RW.world(U, 1), {seed: 1}),
    units = new Set();
  U.tree.f.forEach(([u]) => units.add(u));
  U.tree.s.forEach(([, g, sp, names]) => [g, sp, ...(names || [])].filter(Boolean).forEach(n => units.add(n)));
  e.ctx.unameT = x => x;
  e.ctx.Q[U.setK] = true; // the scientific names on (app.js UNITS fish sets)
  return {e, U, units: [...units]};
};
const learned = ({e, units}) => {
  units.forEach(n => (e.ctx.P[n] = {ok: 5, ko: 0, mx: 1}));
  e.ctx.P[L] = {ok: 5000, ko: 100, th: 2};
};
// One answer as quiz.js recordAnswer has it: the level's count moves (the answer clock, tally), then ultAnswer.
const answer = (e, good) => {
  e.ctx.P[L][good ? 'ok' : 'ko']++;
  return call(e, 'ultAnswer', good);
};

test('the states: closed below the cap, open from it, started, under way; off with no score tree (rule S1)', () => {
  const F = fish();
  assert.strictEqual(run(F.e, 'ultState()'), 'closed', 'nothing learned');
  assert.strictEqual(run(F.e, 'ultStart()'), false, 'not open: nothing starts');
  learned(F);
  assert.strictEqual(run(F.e, 'headScore().pre'), 100);
  assert.strictEqual(run(F.e, 'headScore().pct'), 99, 'shown at the cap (core.js ultPct)');
  assert.strictEqual(run(F.e, 'ultState()'), 'open');
  assert.strictEqual(run(F.e, 'ultStart()'), true);
  const x = F.e.ctx.P[L].ux;
  assert.deepStrictEqual(Object.keys(x).sort(), ['at', 'k', 'ok', 't0', 'ts']);
  assert.strictEqual(x.k, 0);
  assert.strictEqual(x.at, run(F.e, 'tally()'), 'its time on the answer clock');
  assert.strictEqual(run(F.e, 'ultState()'), 'run');
  assert.strictEqual(run(F.e, 'ultStart()'), false, 'one at a time');
  // An exam under way goes on whatever the % does meanwhile.
  F.units.slice(0, 400).forEach(n => delete F.e.ctx.P[n].mx);
  assert.ok(run(F.e, 'headScore().pre') < 99);
  assert.strictEqual(run(F.e, 'ultState()'), 'run');
  // No score tree, no ultimate exam: the corals, and a subject whose units give none (the rated world builds no sea slug
  // world: its 'seaslug' plays the corals' units, with no tree). The sea slugs' own tree opens it: tests/seaslug.smoke.js.
  for (const s of ['seaslug', 'coral']) {
    const U = RW.unitsOf(s),
      e = RW.engine(U, RW.world(U, 1), {seed: 1});
    assert.strictEqual(run(e, 'ultState()'), 'off', s);
    assert.strictEqual(run(e, 'ultStart()'), false, s);
    assert.strictEqual(run(e, 'ultQuestion()'), null, s);
  }
});

test('the length: passed at ULTX.n answers with at most ULTX.miss misses; um set, the % at 100, ux kept', () => {
  const F = fish();
  learned(F);
  run(F.e, 'ultStart()');
  assert.deepStrictEqual(run(F.e, '[ULTX.n, ULTX.miss]'), [150, 7], 'Pierre, (d), 2026-11-26 17:29');
  for (let i = 0; i < 149; i++) assert.strictEqual(answer(F.e, i >= 7), 'run', `answer ${i + 1}`);
  assert.strictEqual(F.e.ctx.P[L].ux.k, 149);
  assert.strictEqual(F.e.ctx.P[L].ux.ok, 142);
  assert.ok(!F.e.ctx.P[L].um);
  assert.strictEqual(answer(F.e, true), 'pass', '150 answered, 7 misses');
  assert.ok(F.e.ctx.P[L].um > 0, 'um: the time it was passed');
  assert.strictEqual(F.e.ctx.P[L].ux.e, 'p', 'ux is never deleted: the passed one stays');
  assert.strictEqual(run(F.e, 'ultState()'), 'passed');
  assert.strictEqual(run(F.e, 'headScore().pct'), 100);
  assert.strictEqual(answer(F.e, true), '', 'nothing counts once passed');
  assert.strictEqual(F.e.ctx.P[L].ux.k, 150);
});

test('a failure: the miss after ULTX.miss stops it (a newer ux, never deleted); it opens again ULTX.wait answers later', () => {
  const F = fish();
  learned(F);
  run(F.e, 'ultStart()');
  const t0 = F.e.ctx.P[L].ux.t0;
  for (let i = 0; i < 20; i++) answer(F.e, true);
  for (let i = 0; i < 7; i++) assert.strictEqual(answer(F.e, false), 'run', `miss ${i + 1}`);
  assert.strictEqual(answer(F.e, false), 'fail', 'the 8th miss: failing is certain');
  const x = F.e.ctx.P[L].ux;
  assert.deepStrictEqual([x.k, x.ok, x.e, x.t0], [28, 20, 'f', t0]);
  assert.ok(!F.e.ctx.P[L].um);
  assert.strictEqual(run(F.e, 'ultState()'), 'wait');
  assert.strictEqual(run(F.e, 'ultWait()'), 100);
  assert.strictEqual(run(F.e, 'ultStart()'), false);
  assert.strictEqual(run(F.e, 'headScore().pct'), 99, 'still at the cap');
  // The wait counts on the answer clock, which a mark synced from another device moves too (model.js clockMarks).
  F.e.ctx.P[L].ok += 99;
  assert.strictEqual(run(F.e, 'ultWait()'), 1);
  assert.ok(run(F.e, 'clockMarks()') >= x.at, 'ux.at is a mark of the clock');
  F.e.ctx.P[L].ok += 1;
  assert.strictEqual(run(F.e, 'ultState()'), 'open');
  F.e.ctx.CLOCK.t += 60000;
  assert.strictEqual(run(F.e, 'ultStart()'), true);
  const y = F.e.ctx.P[L].ux;
  assert.deepStrictEqual([y.k, y.ok, y.e], [0, 0, undefined], 'a new exam: a newer ux');
  assert.ok(y.ts > x.ts && y.t0 > x.t0, 'later: a merge keeps it (core.js merge.js ultKeep)');
  // Below the cap after a failure, it waits for the % too.
  for (let i = 0; i < 8; i++) answer(F.e, false);
  F.e.ctx.P[L].ok += 100;
  F.units.forEach(n => delete F.e.ctx.P[n].mx);
  assert.strictEqual(run(F.e, 'ultState()'), 'closed');
});

test('what it asks: each family once in its slots, the rest by the score weights, units met in play, one photo in the band', () => {
  const F = fish();
  learned(F);
  run(F.e, 'ultStart()');
  const W = run(F.e, 'ultUnits()'),
    fams = W.filter(u => u.fam).map(u => u.n),
    tree = new Set(F.units),
    // A family is asked once it has a photo in play (app.js pool); one added before its first photos enter play (the
    // Flounders, REE-493, until the Candidate photos workflow puts them in) waits, and only such a family.
    inPlay = new Set(run(F.e, 'pool()')),
    treeFams = F.U.tree.f.map(([u]) => u);
  assert.deepStrictEqual([...fams].sort(), treeFams.filter(u => inPlay.has(u)).sort(), 'every family of the tree in play, met');
  assert.ok(treeFams.filter(u => !inPlay.has(u)).length <= 1, 'at most one family waits for its first photos');
  assert.ok(W.every(u => tree.has(u.n) && u.w > 0));
  const t0 = F.e.ctx.P[L].ux.t0,
    slot = k => call(F.e, 'ultUnit', k, t0),
    S = Array.from({length: 150}, (_, k) => slot(k)),
    asked = S.filter(n => fams.includes(n));
  assert.deepStrictEqual([...new Set(asked)].sort(), [...fams].sort(), 'each family at least once');
  // A family's slot gives the same family whenever the exam is resumed (its order hashed from t0); another exam another order.
  const fk = Array.from({length: 150}, (_, k) => k).filter(k => Math.floor((Math.ceil((k * fams.length) / 150) * 150) / fams.length) === k);
  assert.strictEqual(fk.length, fams.length);
  fk.forEach(k => assert.strictEqual(slot(k), S[k], `slot ${k}`));
  assert.notDeepStrictEqual(
    fk.map(k => call(F.e, 'ultUnit', k, t0 + 1)),
    fk.map(k => S[k]),
    'another exam, another order'
  );
  // A question: a unit of the tree, its choices of its class with every trap, one photo alone of the unit.
  for (let i = 0; i < 30; i++) {
    const q = run(F.e, 'ultQuestion()');
    assert.ok(tree.has(q.t), q.t);
    assert.strictEqual(q.set.shown.length, 1);
    assert.strictEqual(q.set.ult, 1);
    assert.ok(!q.set.exam, 'no mastery exam question');
    if (q.typed) assert.deepStrictEqual([q.ch, q.set.typed], [[], 1]);
    else assert.ok(q.ch.includes(q.t) && q.ch.length === 4, J(q.ch));
    // The band: between the unit's median and 90th percentile of rated difficulty (or the least seen of it, Q395's reuse).
    const all = unitPics(F.e, q.t).map(p => call(F.e, 'photoDiff', q.t, p));
    all.sort((a, b) => a - b);
    const qt = x => all[Math.min(all.length - 1, Math.floor(x * (all.length - 1) + 0.5))],
      d = call(F.e, 'photoDiff', q.t, q.set.shown[0]);
    assert.ok(d >= qt(0.5) - 1e-9 && d <= qt(0.9) + 1e-9, `${q.t}: ${d} in [${qt(0.5)}, ${qt(0.9)}]`);
    answer(F.e, true);
  }
});

// The weights by the tree's shape, one rule (rule S1; docs/reviews/2026-12-04-seaslug-score-tree-study.md §3.4): a trunk
// unit by its own weight, a genus off the trunk by its species', a species's units by its own; a genus on the trunk (the
// sea slugs' tree: their genera are the trunk and each species' genus place) takes its species' weight once, never twice.
test("its weights: a trunk unit by its own, once, when it is also its species' genus (the sea slugs' tree's shape)", () => {
  const F = fish();
  learned(F);
  const weights = () => new Map(run(F.e, 'ultUnits()').map(u => [u.n, u])),
    near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} against ${b}`),
    T = F.U.tree,
    fams = new Set(T.f.map(([u]) => u));
  // The fish's tree: families on the trunk, genera only in their species' genus place, never one on the trunk.
  assert.ok(
    T.s.every(([, g]) => !fams.has(g)),
    "no fish genus on the trunk: the fish's weights are the same"
  );
  const W = weights(),
    off = new Map();
  T.s.forEach(([x, g]) => g && off.set(g, (off.get(g) || 0) + x));
  T.f.forEach(([u, x]) => W.has(u) && near(W.get(u).w, x, u));
  assert.ok(
    off.size > 10 && [...off].every(([g, x]) => !W.has(g) || Math.abs(W.get(g).w - x) < 1e-9),
    'a genus off the trunk: its species'
  );
  // A tree of the sea slugs' shape from the fish world's own units: its genera on the trunk, each weighing its species'.
  const G = new Map();
  T.s.forEach(([x, g, , , c]) => g && W.has(g) && G.set(g, [g, (G.has(g) ? G.get(g)[1] : 0) + x, c || 1]));
  const S = T.s.filter(([, g]) => G.has(g));
  assert.ok(G.size > 10 && S.length > G.size, 'genera with their species, in play and met');
  F.e.ctx.UNITS.fish.tree = () => ({f: [...G.values()], s: S});
  const V = weights();
  G.forEach(([g, x]) => {
    assert.ok(V.get(g) && V.get(g).fam, `${g}: a trunk unit, asked once in its slot`);
    near(V.get(g).w, x, `${g}: its species' weight once`);
  });
  // Their species keep their own; the genera's share of the weights is a half, not 2/3 (the study's 84% of questions).
  S.forEach(
    ([x, , sp]) =>
      sp &&
      V.has(sp) &&
      near(
        V.get(sp).w,
        S.filter(e => e[2] === sp).reduce((t, e) => t + e[0], 0),
        sp
      )
  );
  const sum = f => [...V.values()].filter(f).reduce((t, u) => t + u.w, 0),
    share = sum(u => u.fam) / sum(() => true);
  assert.ok(share < 0.55, `the genera's share of the weights: ${share}`);
});

test('no unit twice within 5 questions, a family whose slot comes soon included; no photo of the session window again', () => {
  const F = fish();
  learned(F);
  run(F.e, 'ultStart()');
  const asked = [];
  for (let i = 0; i < 150; i++) {
    const q = run(F.e, 'ultQuestion()');
    call(F.e, 'seenAdd', [null, q.t, q.ch, '', q.set]); // shown (quiz.js question)
    asked.push(q.t);
    answer(F.e, true);
  }
  asked.forEach((t, i) => assert.ok(!asked.slice(Math.max(0, i - 4), i).includes(t), `${t} at ${i + 1} and within the 4 before`));
  // A photo just shown is not drawn again while another is left (model.js leastRecent over SEENQ, as examSet).
  const n = F.units.find(m => call(F.e, 'ultPics', m).length >= 2),
    p = call(F.e, 'ultPics', n)[0];
  call(F.e, 'seenAdd', [null, n, [], '', {shown: [p]}]);
  assert.ok(!call(F.e, 'ultPics', n).some(x => x.f === p.f || (p.o && x.o === p.o)), `${n}: ${p.f} held back`);
});

test('its photos: an observation with a photo shown, in the band or not, is no fresh one', () => {
  const F = fish();
  learned(F);
  const pics = n => call(F.e, 'ultPics', n),
    all = n => unitPics(F.e, n);
  // A unit with an observation whose photos fall in and out of the band, and other fresh observations in the band.
  let hit = null;
  for (const n of F.units) {
    const A = all(n),
      B = new Set(pics(n).map(p => p.f)),
      by = {};
    A.forEach(p => (by[p.o || p.f] = [...(by[p.o || p.f] || []), p]));
    const o = Object.keys(by).find(k => by[k].some(p => B.has(p.f)) && by[k].some(p => !B.has(p.f)));
    if (o && B.size > by[o].filter(p => B.has(p.f)).length) {
      hit = {n, inB: by[o].filter(p => B.has(p.f)).map(p => p.f), out: by[o].find(p => !B.has(p.f)).f};
      break;
    }
  }
  assert.ok(hit, 'such a unit in the fish world');
  F.e.ctx.P[hit.n].ps = {[hit.out]: [1, 1]};
  const now = pics(hit.n).map(p => p.f);
  assert.ok(now.length && hit.inB.every(f => !now.includes(f)), `${hit.n}: ${hit.inB} held back as seen`);
});

test('the app: quiz.js logs |u before |kN, plays it on the Quiz page only, stops on any other page; My progress offers it', () => {
  const Q = read('quiz.js'),
    A = read('app.js'),
    G = read('progress.js');
  assert.ok(
    /\(uq \? '\|u' : ''\) \+\s*\(k < \(photoQuiz\(cur\) \? 4 : nc\) \? '\|k' \+ k : ''\)/.test(Q),
    'the mode: |u, then |kN at the end'
  );
  // The mode as answer builds it, run on the question's inputs: tests/reserve.test.js (its |h, |kN, |t order).
  assert.strictEqual(C.fmtOf('quiz|u'), 'ultimate');
  assert.strictEqual(C.fmtOf('quiz|h|u'), 'ultimate');
  assert.strictEqual(C.fmtOf('quiz|u|t'), 'typed', 'a typed one reads typed (step 3)');
  assert.ok(/const ur = uq \? ultAnswer\(good\) : '';\s*save\(\);/.test(Q), 'counted, then saved with the answer');
  assert.ok(/if \(cur === 'quiz' && ultRun\(\)\) return quizUltimate\(\);/.test(Q));
  assert.ok(/if \(typeof ultKeep === 'function'\) ultKeep\(h\);/.test(A), 'app.js route stops it on another page');
  // A question whose photo failed ("Another question": app.js calls pendDone) is drawn again, never shown again.
  // Only the exam's own question on screen (its bar): another game's answer leaves a paused exam question alone.
  assert.ok(
    /function pendDone\(\) \{[^}]*ULTRUN && \$v\.querySelector\('\.q \.ultbar'\)\) ULTRUN\.q = null;\s*\}/.test(Q),
    'pendDone drops the exam question on screen only'
  );
  assert.ok(/EXAMQ = set\.exam \? target : null;\s*ULTQ = null;/.test(Q), 'every question shown clears ULTQ');
  assert.ok(/lvSummary\(list\)\)\}\$\{ultCard\(\)\}/.test(G) && /\[data-ult\]/.test(G), "My progress's card, under the player's card");
});

test('rule S1: the ultimate exam names no subject; keyed on the score tree', () => {
  const M = read('model.js'),
    a = M.indexOf('// The ultimate exam (REE-27 step 4'),
    b = M.indexOf('// A learned genus stays learned through one miss');
  assert.ok(a > 0 && b > a);
  const src = M.slice(a, b);
  assert.ok(!/['"](fish|seaslug|coral)['"]/.test(src), 'no subject named');
  assert.ok(/SUBJ\.score && U && U\.tree/.test(src), 'the score tree');
});
