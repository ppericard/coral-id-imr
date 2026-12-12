require('./slot.js').testGuard();
// The species' group exam (REE-27 step 2, Q395; docs/reviews/2026-11-23-fish-species-exams-design.md §3,
// docs/decisions/2026-12-02-species-group-exam.md): a species unit (exam: 'group') has no exam of its own; its group is the
// species under its parent (sibs). The set is the group's species at their entry; the exam asks those that still need it, one
// at a time, the least recently asked first, EXAM.gap answers apart for the whole group; it is passed when every box of the
// set is ticked (core.js bxStep) and no variant group is left, and the whole set is learned together. model.js grpOf, grpSet,
// grpNext, grpPassed, grpLearn, boxQual, boxAnswer, examOn, examReady, examTyped, missing, examsOn (rule D4), run whole in the
// rated world's vm (quiz.js recordAnswer and the rated world call the same functions); app.js treeGenera's sibs.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js'),
  RW = require('../tools/ratedworld.js');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  MODEL = read('model.js');
const DAY = 864e5,
  run = (e, js) => {
    const r = vm.runInContext(js, e.ctx);
    return Array.isArray(r) ? [...r] : r;
  },
  J = JSON.stringify;

// A fish world, its species units, and a family and a genus with at least 3 species units each.
const fish = () => {
  const U = RW.unitsOf('fish'),
    e = RW.engine(U, RW.world(U, 1), {seed: 1}),
    by = L => {
      const m = {};
      L.forEach(n => (m[e.G[n].parent] = [...(m[e.G[n].parent] || []), n]));
      return Object.values(m).find(g => g.length >= 3 && g.length <= 6); // a small group: each unit read costs the whole set
    };
  e.ctx.unameT = x => x; // app.js
  e.ctx.examOpen = () => true; // every unit at the exam's entry: only the group decides
  e.ctx.looksLeft = () => [];
  e.ctx.varLeft = () => []; // no variant group left (a species with juvenile photos has some until they are right)
  return {e, U, cn: by(U.sp), sci: by(U.ssp)};
};
const clockAt = (e, a) => (e.ctx.P['~level'] = {ok: a, ko: 0});
const today = e => vm.runInContext('bxDay(Date.now())', e.ctx);

test('app.js: every species unit, both kinds, says exam: group and lists its group (the species of its parent)', () => {
  const {e, U, cn, sci} = fish();
  assert.ok(cn && sci, 'a family and a genus with 3 species units');
  for (const [L, kind] of [
    [U.sp, 'cn'],
    [U.ssp, 'sci']
  ])
    L.forEach(n => {
      const g = e.G[n];
      assert.strictEqual(g.exam, 'group', n);
      assert.strictEqual(g.noex, 1, `${n}: noex stays, the reserve's unit list is unchanged`);
      assert.strictEqual(g.kind, kind);
      assert.ok(g.sibs.includes(n), `${n} is in its group`);
      assert.ok(
        g.sibs.every(m => e.G[m].parent === g.parent && e.G[m].kind === kind),
        `${n}: one parent, one kind`
      );
      assert.strictEqual(g.sibs, e.G[g.sibs[0]].sibs, 'one array a group');
    });
  assert.ok(cn.every(n => e.G[n].sibs.length >= cn.length));
});

test("the set: the group's species at their entry; a learned one leaves it; the gate turns the exam off", () => {
  const {e, cn} = fish(),
    [a, b, c] = cn;
  const set = n => run(e, `grpSet(${J(n)})`);
  assert.deepStrictEqual([...set(a)].sort(), [...e.G[a].sibs].sort(), 'every species of the family at its entry');
  assert.strictEqual(run(e, `examOn(${J(a)})`), true, 'a species at its entry has an exam on');
  e.ctx.P[b] = {mx: 5};
  assert.ok(!set(a).includes(b), 'a learned species leaves the set');
  e.ctx.examOpen = (s, P, n) => n !== c;
  assert.ok(!set(a).includes(c), 'a species not at its entry is not in it (it joins when it reaches it)');
  // The gate (model.js examsOn, sync.js sheetV: the script that replays the boxes): below v255 a species has no exam, as before.
  e.ctx.examOpen = () => true;
  delete e.ctx.P[b];
  e.ctx.sheetV = () => 254;
  assert.strictEqual(run(e, `examOn(${J(a)})`), false);
  assert.strictEqual(run(e, `examReady(${J(a)})`), false);
  assert.deepStrictEqual(set(a), []);
  assert.strictEqual(run(e, `grpOf(${J(a)})`), null);
  e.ctx.sheetV = () => 255;
  assert.strictEqual(run(e, `examOn(${J(a)})`), true);
  // A genus unit (a family's own exam) is unaffected: no group.
  const fam = e.G[a].parent;
  assert.strictEqual(run(e, `grpOf(${J(fam)})`), null);
});

test('the gate in model.js: the script that replays the boxes, v255 (REE-27 step 1), no Code.gs change here', () => {
  const m = /const EXAMS_SHEET = (\d+);\nconst examsOn = \(\) => typeof sheetV !== 'function' \|\| sheetV\(\) >= EXAMS_SHEET;/.exec(MODEL);
  assert.ok(m, 'EXAMS_SHEET and examsOn in model.js');
  const v = Number(/const VERSION = (\d+);/.exec(read('tools/sync/Code.gs'))[1]);
  assert.ok(Number(m[1]) <= v, `the gate (${m[1]}) is a version already live (VERSION ${v}): no assignment at merge`);
  assert.ok(read('tools/sync/Code.gs').includes('bxStep'), 'the script of that version replays the boxes');
});

test('the order: the least recently asked first, one at a time, EXAM.gap answers apart for the whole group', () => {
  const {e, cn} = fish(),
    S = e.G[cn[0]].sibs,
    gap = run(e, 'EXAM.gap'),
    ready = () => S.map(n => run(e, `examReady(${J(n)})`)),
    only = i => S.map((n, j) => j === i);
  clockAt(e, 100);
  assert.deepStrictEqual(ready(), only(0), 'none asked yet: the first of the group, and only it (not all at a time)');
  // S[0] is asked at answer 100 (quiz.js answer keeps s.ex.at): S[1] is next, once the gap has passed (for the group).
  e.ctx.P[S[0]] = {ex: {k: 1, t: 0, v: [], at: 100}};
  clockAt(e, 100 + gap - 1);
  assert.deepStrictEqual(ready(), only(-1), 'the group waits EXAM.gap answers');
  S.forEach((n, i) => {
    clockAt(e, 100 + i * gap);
    if (i) {
      assert.deepStrictEqual(ready(), only(i), `then the one asked least recently: ${i}`);
      e.ctx.P[n] = {ex: {k: 1, t: 0, v: [], at: 100 + i * gap}};
    }
  });
  clockAt(e, 100 + S.length * gap);
  assert.deepStrictEqual(ready(), only(0), 'a round later: the first again');
  // a miss ended the second one's exam (s.ex dropped): it is asked next, before the others.
  delete e.ctx.P[S[1]].ex;
  assert.deepStrictEqual(ready(), only(1), 'a species whose exam a miss ended comes first again');
  // Two groups are two exams, each with its own gap.
  const T = e.G[cn[0]].sibs === S && fish().sci;
  assert.ok(T && T.length >= 3);
});

test('what a species still needs: a box not ticked and not waiting on today, or a variant group right', () => {
  const {e, cn} = fish(),
    [a, b, c] = cn,
    t = today(e),
    need = n => run(e, `grpNeeds(${J(n)})`),
    next = () => run(e, `grpNext(${J(a)})`);
  clockAt(e, 100);
  assert.strictEqual(need(a), true, 'no box yet');
  e.ctx.P[a] = {bx: -(t + 2)}; // one qualifying answer today, waiting for another day
  assert.strictEqual(run(e, `boxWait(${J(a)})`), true);
  assert.strictEqual(need(a), false, 'a second right answer today would not tick it: not asked today');
  e.ctx.P[a] = {bx: -(t + 1)}; // yesterday's
  assert.strictEqual(need(a), true, 'its first day was yesterday: one more right answer ticks it');
  e.ctx.P[a] = {bx: 1};
  assert.strictEqual(need(a), false, 'ticked');
  // a variant group not answered right (s.vl): asked even with its box ticked.
  e.ctx.varLeft = n => (n === a ? ['juv'] : []);
  assert.strictEqual(need(a), true, 'a variant group left: the exam asks it');
  e.ctx.varLeft = () => [];
  // grpNext skips what needs nothing: a ticked, b waiting today, c asked.
  e.ctx.P[a] = {bx: 1};
  e.ctx.P[b] = {bx: -(t + 2)};
  assert.strictEqual(next(), cn.filter(n => n !== a && n !== b && e.G[n].sibs === e.G[a].sibs)[0], 'the first species that needs it');
  // Nobody needs it: no question (the exam is dormant until tomorrow).
  e.G[a].sibs.forEach(n => (e.ctx.P[n] = {bx: n === c ? 1 : -(t + 2)}));
  assert.strictEqual(next(), '');
  assert.ok(e.G[a].sibs.every(n => !run(e, `examReady(${J(n)})`)));
});

test('passed when every box of the set is ticked, no variant group is left and 2 exam answers were typed and right', () => {
  const {e, cn} = fish(),
    S = e.G[cn[0]].sibs,
    typed = run(e, 'TYPED.exam'),
    pass = n => run(e, `grpPassed(${J(n)})`),
    // every species ticked, `t` typed right exam answers kept on the first (the group's count adds the species')
    set = t => S.forEach((n, i) => (e.ctx.P[n] = {bx: 1, ...(t && i === 0 ? {ex: {k: 1, t, v: [], at: 5}} : {})}));
  assert.strictEqual(typed, 2, 'rule L9: at least 2 typed');
  clockAt(e, 100);
  set(0);
  assert.deepStrictEqual(pass(cn[0]), [], 'every box ticked but no typed exam answer: not passed (rule L9)');
  set(1);
  assert.deepStrictEqual(pass(cn[0]), [], 'one typed: not passed');
  set(2);
  assert.deepStrictEqual([...pass(cn[0])].sort(), [...S].sort(), 'every box ticked and 2 typed right: the whole set');
  // the typed answers add up over the group's species
  set(0);
  e.ctx.P[S[0]].ex = {k: 1, t: 1, v: [], at: 5};
  e.ctx.P[S[1]].ex = {k: 1, t: 1, v: [], at: 5};
  assert.strictEqual(pass(cn[0]).length, S.length, '1 + 1 typed over two species of the group');
  set(2);
  e.ctx.P[S[1]] = {bx: -(today(e) + 1), ex: {k: 1, t: 2, v: [], at: 5}};
  assert.deepStrictEqual(pass(cn[0]), [], 'one box not ticked: not passed');
  e.ctx.P[S[1]] = {bx: 1};
  e.ctx.varLeft = n => (n === S[2] ? ['ph'] : []);
  assert.deepStrictEqual(pass(cn[0]), [], 'a variant group left on one species: not passed');
  e.ctx.varLeft = () => [];
  // A species not at its entry is not waited for: it joins the next exam; one learned already does not count.
  e.ctx.examOpen = (st, P, n) => n !== S[0];
  e.ctx.P[S[0]] = {};
  e.ctx.P[S[1]] = {bx: 1, ex: {k: 1, t: 2, v: [], at: 5}};
  assert.deepStrictEqual([...pass(cn[0])].sort(), [...S.filter(n => n !== S[0])].sort());
  e.ctx.examOpen = () => true;
  e.ctx.P[S[0]] = {mx: 3};
  assert.ok(!pass(cn[1]).includes(S[0]), 'learned: out of the set');
  // No species at its entry: nothing to pass.
  e.ctx.examOpen = () => false;
  assert.deepStrictEqual(pass(cn[1]), []);
});

test('typed: the exam asks typed questions once everything else is done and 2 typed right answers are still missing', () => {
  const {e, cn} = fish(),
    S = e.G[cn[0]].sibs,
    gap = run(e, 'EXAM.gap'),
    typed = u => run(e, `examTyped(${J(u)})`),
    ready = () => [...S].filter(n => run(e, `examReady(${J(n)})`)),
    tick = t => S.forEach((n, i) => (e.ctx.P[n] = {bx: 1, ...(t && i === 0 ? {ex: {k: 1, t, v: [], at: 100}} : {})}));
  clockAt(e, 100 + gap);
  e.ctx.Math.random = () => 0.999999; // a draw that never types by the usual share
  // Not done (a box left): the usual share, never forced; the exam asks the species that needs it.
  tick(0);
  e.ctx.P[S[1]] = {};
  assert.strictEqual(typed(S[1]), false, 'a box left: the usual share only');
  // Done but for the typed answers: the next question is forced typed, on the species asked least recently.
  tick(0);
  assert.deepStrictEqual(ready(), [S[0]], 'every box ticked, no typed answer: the exam goes on (one species, the group apart)');
  assert.strictEqual(typed(S[0]), true, 'its question is typed, whatever the draw');
  tick(1);
  assert.strictEqual(typed(S[0]), true, 'one typed right answer: one more is asked typed');
  assert.ok(ready().length === 1);
  // 2 typed right: nothing more to ask (the group passes at that answer).
  tick(2);
  assert.deepStrictEqual(ready(), [], 'the typed answers are there: no question left');
  // a species of another rank is unaffected: a family's mastery exam forces the last question typed as before
  const fam = e.G[cn[0]].parent;
  e.ctx.P[fam] = {ex: {k: run(e, 'EXAM.n') - 1, t: 0}};
  assert.strictEqual(typed(fam), true, 'a family: forced');
  // a group's species with the usual share and a draw of 0 types it where its share is above 0
  tick(0);
  e.ctx.P[S[1]] = {};
  e.ctx.Math.random = () => 0;
  assert.strictEqual(typed(S[1]), run(e, `typedP(${J(S[1])})`) > 0);
});

test('missing(): a species says what its exam waits for', () => {
  const {e, cn} = fish(),
    [a, b] = cn,
    t = today(e);
  clockAt(e, 100);
  e.ctx.P[a] = {ok: 9, ko: 0};
  const m = () => run(e, `missing(${J(a)})`);
  assert.ok(
    m().some(x => /^the species exam: right answers on two different days/.test(x)),
    'its box'
  );
  e.ctx.P[a].bx = 1;
  assert.ok(!m().some(x => /^the species exam/.test(x)), 'its box ticked: nothing more for it');
  e.ctx.P[b] = {ok: 9, ko: 0};
  assert.ok(
    m().some(x => /^the others of its group at the exam/.test(x)),
    'the others still to tick'
  );
  e.ctx.P[b].bx = -(t + 2);
  assert.ok(m().some(x => /^the others/.test(x)));
  // Every box ticked: it waits for the typed answers (rule L9).
  e.G[a].sibs.forEach(n => (e.ctx.P[n] = {ok: 9, ko: 0, bx: 1}));
  e.ctx.P[a].ex = {k: 1, t: 1, v: [], at: 5};
  assert.ok(
    m().some(x => /^typed right answers in its group's exam/.test(x)),
    'the group needs 2 typed right exam answers'
  );
  assert.ok(!/mastery exam/.test(m().join(' ')), "never the genus exam's five questions");
});

// The box at each answer on the device (model.js boxQual, boxAnswer, which quiz.js recordAnswer and the rated world call), as
// the full replay keeps it (core.js bxStep, bxQualifies): the bar a variable, the photos shown from the records' s.ps.
const T0 = Date.UTC(2026, 10, 10, 0, 0), // 08:00 in Dauin (UTC+8), the first day
  day = ms => C.bxDay(T0 + ms),
  A = 'fish:species:a';
function deviceOf() {
  const {e} = fish(),
    bar = {v: 0.9};
  e.ctx.barOf = () => bar.v;
  e.ctx.P[A] = {ok: 9, ko: 0};
  // One answer on species n (good or not), on photo f at ms after T0, an exam question or not; c the species given instead.
  const ask = (o = {}) => {
    const n = o.n || A,
      good = o.ok !== 0,
      q = vm.runInContext(`boxQual(${J(n)}, ${good}, ${!!o.exq}, ${J([o.f])})`, e.ctx);
    vm.runInContext(`boxAnswer(${J(n)}, ${good}, ${q}, ${J(o.c || '')}, ${T0 + (o.ms || 0)})`, e.ctx);
    // the photo is shown now (the scorer's memory)
    const r = (e.ctx.P[n] = e.ctx.P[n] || {});
    r.ps = {...(r.ps || {}), [o.f]: [((r.ps || {})[o.f] || [0])[0] + 1, good ? 1 : 0]};
  };
  return {e, bar: v => (bar.v = v), ask, bx: n => (e.ctx.P[n || A] || {}).bx};
}

test('the box on the device, as the replay keeps it: two days, never-shown photos, Advanced, a miss unticks', () => {
  const D = deviceOf();
  D.ask({f: 'p1', ms: 1000});
  assert.strictEqual(D.bx(), -(day(1000) + 2), 'a right answer on a new photo at Advanced: one day waiting');
  D.ask({f: 'p2', ms: 2000});
  assert.strictEqual(D.bx(), -(day(1000) + 2), 'a second the same day ticks nothing');
  D.ask({f: 'p3', ms: DAY + 1000});
  assert.strictEqual(D.bx(), 1, 'the next day: ticked');
  D.ask({f: 'p4', ms: 2 * DAY});
  assert.strictEqual(D.bx(), 1, 'it stays');
  D.ask({ok: 0, f: 'p5', ms: 2 * DAY + 1000});
  assert.strictEqual(D.bx(), undefined, 'a miss unticks it');
  // Under Advanced: no box.
  const E = deviceOf();
  E.bar(0.5);
  E.ask({f: 'q1', ms: 1000});
  assert.strictEqual(E.bx(), undefined, 'under Advanced: no box');
  E.bar(0.9);
  E.ask({f: 'q2', ms: 2000});
  assert.strictEqual(E.bx(), -(day(2000) + 2));
  // A photo already shown, on any unit (its s.ps), does not qualify; an exam question does, whatever its photo.
  E.e.ctx.P['fish:species:other'] = {ps: {seen1: [2, 1]}};
  E.ask({f: 'seen1', ms: DAY + 1000});
  assert.strictEqual(E.bx(), -(day(2000) + 2), 'a seen photo: still waiting');
  E.ask({f: 'seen1', ms: DAY + 2000, exq: true});
  assert.strictEqual(E.bx(), 1, 'an exam question on a seen photo: ticked');
});

test('the box on the device: a species given as the answer for another is unticked, a family has no box', () => {
  const D = deviceOf();
  D.e.ctx.P['fish:species:b'] = {ok: 3, ko: 0, bx: 1};
  D.ask({ok: 0, f: 'p1', ms: 1000, c: 'fish:species:b'}); // A shown, s:b given
  assert.strictEqual(D.bx('fish:species:b'), undefined, 'the species given: its box goes (rule L9: given for another)');
  D.e.ctx.P['fish:family:Wrasses'] = {ok: 9, ko: 0};
  D.ask({n: 'fish:family:Wrasses', f: 'p2', ms: 2000});
  assert.strictEqual(D.bx('fish:family:Wrasses'), undefined, 'a family: no box');
});

test('grpLearn: a right answer that passes the group learns the whole set together, and nothing outside it', () => {
  const {e, cn} = fish(),
    S = e.G[cn[0]].sibs,
    learn = n => run(e, `grpLearn(${J(n)})`);
  clockAt(e, 100);
  S.forEach(n => (e.ctx.P[n] = {ok: 9, ko: 0, ex: {k: 2, t: 1, v: [], at: 5}, bx: n === S[0] ? -(today(e) + 1) : 1}));
  // one typed right answer on each of two species: 2 in the group
  assert.deepStrictEqual(learn(S[1]), [], 'one box not ticked: nothing learned');
  assert.ok(S.every(n => !e.ctx.P[n].mx));
  e.ctx.P[S[0]].bx = 1;
  e.ctx.P['fish:family:other'] = {ok: 9, ko: 0};
  assert.deepStrictEqual([...learn(S[1])].sort(), [...S].sort());
  S.forEach(n => {
    assert.ok(e.ctx.P[n].mx, `${n} learned`);
    assert.ok(!('ex' in e.ctx.P[n]), `${n}: its exam record gone`);
  });
  assert.ok(!e.ctx.P['fish:family:other'].mx);
  assert.deepStrictEqual(learn(S[1]), [], 'learned: out of the set, nothing more');
  // A family has no group exam.
  assert.deepStrictEqual(learn(e.G[cn[0]].parent), []);
});
