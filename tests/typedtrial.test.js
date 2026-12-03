require('./slot.js').testGuard();
// The typed trial (REE-381, docs/LEARNING.md "Typed questions"): model.js's own code run in Node on stubs (the player's
// record P, the unit's ability and bar). A unit the player has answered right twice and whose ability is 1.5 or more
// gets 30% typed questions where its bar gives less; every other unit, a beginner's above all, keeps the bar's share;
// switched off, the bar's share alone as before; the same rule for every unit, whatever its subject or rank (rule S1).
// An exam question is never |e, and a group exam's forced typed question stays forced. quiz.js's typed names' index,
// which the typed answers the trial adds would build, is built ahead in idle time (typeNamesSoon), never in an answer.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js'),
  {typedShare} = C;
// The spans of model.js and quiz.js the tests run, their markers checked (no block(): rule REE-352's ratchet): from the
// one `from` to the first `to` after it (through: to the end of `to`).
const span = (src, from, to, file, through = false) => {
  const i = src.indexOf(from),
    j = src.indexOf(to, i + from.length);
  assert.ok(i >= 0 && src.indexOf(from, i + 1) < 0 && j > i, `${file}: ${JSON.stringify(from)} moved`);
  return src.slice(i, through ? j + to.length : j);
};
const SRC = fs.readFileSync(path.join(__dirname, '..', 'model.js'), 'utf8');
const BLOCK = span(SRC, 'const TYPED = {', '// An exam question is typed while', 'model.js');
// bar: each unit's progress (genScore), th: its own ability estimate (s.th, put in its record P[n]). The read that leans on the
// global level (ability) is stubbed far above the threshold: the trial must not read it.
function model({P = {}, bar = {}, th = {}} = {}) {
  Object.keys(th).forEach(n => (P[n] = {...(P[n] || {}), th: th[n]}));
  const ctx = {
    P,
    typedShare,
    genScore: n => bar[n] ?? 0,
    ability: () => 9
  };
  vm.createContext(ctx);
  vm.runInContext(BLOCK + '\nthis.M = {TYPED, TYPED_TRIAL, typedBar, typedTrial, typedP};', ctx);
  return ctx.M;
}

test('the trial: a unit right twice with ability 1.5 gets 30% typed before its bar says so', () => {
  const M = model({P: {a: {ok: 2, ko: 0}}, bar: {a: 0.2}, th: {a: 1.5}});
  assert.strictEqual(M.typedBar('a'), 0);
  assert.strictEqual(M.typedTrial('a'), true);
  assert.strictEqual(M.typedP('a'), 0.3);
});

test('the trial changes nothing under its thresholds: one right answer, or an ability under 1.5', () => {
  const one = model({P: {a: {ok: 1, ko: 0}}, bar: {a: 0.2}, th: {a: 2.5}});
  assert.strictEqual(one.typedP('a'), 0);
  assert.strictEqual(one.typedTrial('a'), false);
  const weak = model({P: {a: {ok: 30, ko: 4}}, bar: {a: 0.3}, th: {a: 1.49}});
  assert.strictEqual(weak.typedP('a'), 0);
  const none = model({P: {}, bar: {a: 0.3}, th: {a: 3}});
  assert.strictEqual(none.typedP('a'), 0, 'a unit never answered has no right answer: no trial');
  const lean = model({P: {a: {ok: 3, ko: 1}}, bar: {a: 0.1}, th: {a: 0.6}});
  assert.strictEqual(lean.typedP('a'), 0, "the unit's own estimate counts, not the read that leans on the global level");
  const noth = model({P: {a: {ok: 5, ko: 0}}, bar: {a: 0.1}});
  assert.strictEqual(noth.typedP('a'), 0, 'a record with no estimate of its own (an old one): no trial');
});

test("a beginner's units stay on the bar: every unit of a record under the thresholds keeps typedShare(bar)", () => {
  const P = {},
    bar = {},
    th = {};
  for (let i = 0; i < 40; i++) {
    const n = 'u' + i;
    P[n] = {ok: i % 7, ko: i % 5};
    bar[n] = (i % 20) / 20;
    th[n] = -1 + (i % 10) * 0.14; // from -1 to 0.26: a beginner's abilities
  }
  const M = model({P, bar, th});
  for (const n of Object.keys(P)) {
    assert.strictEqual(M.typedP(n), typedShare(bar[n], M.TYPED), n);
    assert.strictEqual(M.typedTrial(n), false, n);
  }
});

test('the larger of the two shares counts: a unit whose bar already gives 30% or more keeps the bar share, no flag', () => {
  const M = model({P: {a: {ok: 9, ko: 1}, b: {ok: 9, ko: 1}}, bar: {a: 0.8, b: 0.95}, th: {a: 2, b: 2}});
  assert.strictEqual(M.typedP('a'), typedShare(0.8, M.TYPED));
  assert.strictEqual(M.typedTrial('a'), false);
  assert.strictEqual(M.typedP('b'), 0.5);
  assert.strictEqual(M.typedTrial('b'), false);
  // a bar between TYPED.from and 0.8 gives less than 30%: the trial raises it
  const mid = model({P: {a: {ok: 9, ko: 1}}, bar: {a: 0.6}, th: {a: 2}});
  assert.ok(mid.typedBar('a') > 0 && mid.typedBar('a') < 0.3);
  assert.strictEqual(mid.typedP('a'), 0.3);
  assert.strictEqual(mid.typedTrial('a'), true);
});

test('one switch: off gives the bar share alone, whatever the unit', () => {
  const M = model({P: {a: {ok: 9, ko: 0}}, bar: {a: 0.6}, th: {a: 2.5}});
  assert.strictEqual(M.typedP('a'), 0.3);
  M.TYPED_TRIAL.on = false;
  assert.strictEqual(M.typedTrial('a'), false);
  assert.strictEqual(M.typedP('a'), typedShare(0.6, M.TYPED));
});

test('one rule for every subject (rule S1): the trial reads the unit only, with no subject or rank named', () => {
  assert.ok(!/coral|fish|seaslug|species|genus|family/i.test(BLOCK.replace(/\/\/[^\n]*/g, '')), 'no subject named in the code');
});

test('the starting values are the decided ones: ability 1.5, right 2, share 30% (Pierre, 2026-12-01 19:58), switched on', () => {
  const {TYPED_TRIAL} = model();
  assert.deepStrictEqual({...TYPED_TRIAL}, {on: true, ability: 1.5, right: 2, share: 0.3});
});

test('the question carries the trial: quiz.js logs |e before |kN and answers read it from the question', () => {
  const QUIZ = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8');
  assert.ok(/trial = tp > 0 && typedTrial\(t\)/.test(QUIZ));
  assert.ok(/if \(trial\) q\.trial = 1;/.test(QUIZ));
  assert.ok(/trial = !!\(photoQuiz\(cur\) && SHOWNQ && SHOWNQ\.trial\)/.test(QUIZ));
  const i = QUIZ.indexOf("(trial ? '|e' : '')");
  assert.ok(i > 0 && i < QUIZ.indexOf("(k < (photoQuiz(cur) ? 4 : nc) ? '|k' + k : '')"), '|e comes before |kN');
  // An exam question is never |e: its typed chance is examTyped's (tp 0), whatever the trial gives its unit.
  assert.ok(
    /tp = warm \|\| ex \? 0 : typedP\(t\),\n\s*trial = tp > 0 && typedTrial\(t\)/.test(QUIZ),
    'an exam question never carries the trial'
  );
});

// model.js examTyped, run with typedP and the group exam's reads stubbed: a species' group exam (rule L9) that still lacks
// its typed answers once everything else is done is asked typed whatever the draw, the trial on or off; otherwise the
// draw against typedP, which the trial raises.
function exam({group, done = false, typed = 0, p = 0, draw = 0.99, ex} = {}) {
  const ctx = {
    P: ex ? {a: {ex}} : {},
    TYPED: {exam: 2},
    EXAM: {n: 5},
    typedP: () => p,
    grpOf: () => (group ? 'G' : null),
    grpSet: () => 'S',
    grpDone: () => done,
    grpTyped: () => typed,
    Math: {random: () => draw}
  };
  vm.createContext(ctx);
  vm.runInContext(span(SRC, 'const examTyped = n => {', '\n};\n', 'model.js', true) + '\nthis.examTyped = examTyped;', ctx);
  return ctx.examTyped('a');
}

test("a group exam's forced typed question stays forced, whatever the trial gives", () => {
  for (const p of [0, 0.3]) {
    assert.strictEqual(exam({group: true, done: true, typed: 1, p}), true, `forced, typedP ${p}`);
    assert.strictEqual(exam({group: true, done: true, typed: 2, p}), false, `its typed answers in: the draw, typedP ${p}`);
  }
  assert.strictEqual(exam({group: true, done: false, p: 0.3, draw: 0.2}), true, 'otherwise the draw against typedP (the trial raises it)');
  assert.strictEqual(exam({group: true, done: false, p: 0, draw: 0.2}), false);
  assert.strictEqual(exam({ex: {k: 3, t: 0}, p: 0}), true, "a genus's exam still forced when the typed answers fill the questions left");
});

// quiz.js typeNames: the index of every name a player may type, built once per key (the data, the subject, the
// curation, the subject's names key) and kept. Its build is the heaviest part of a fish page's first typed answer, so
// the photo quiz asks for it ahead, in idle time (quizPhoto, typeNamesSoon). Run here on stubs: the idle queue held by the test, the
// subject's names() counted.
const QUIZ_SRC = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8');
function names() {
  const idle = [],
    N = {builds: 0, key: 'k1'};
  const ctx = {
    N,
    idle,
    DATA: {},
    CUR: {},
    SUBJ: {id: 'fish'},
    UNITS: {
      fish: {
        names: () => (N.builds++, [{k: C.typeNorm('Chromis'), g: 'chromis', old: ''}]),
        namesKey: () => N.key,
        norm: C.typeNorm
      }
    },
    kindRank: () => '',
    typeMatchIn: C.typeMatchIn,
    typeDigits: () => true,
    idleSoon: f => idle.push(f)
  };
  vm.createContext(ctx);
  vm.runInContext(
    'let TYPEN = null;\n' +
      span(QUIZ_SRC, 'const typeNames = () => {', '// A name told apart by its number', 'quiz.js') +
      '\nthis.Q = {typeNamesSoon, typeMatch, idleRun: () => idle.splice(0).forEach(f => f({timeRemaining: () => 50}))};',
    ctx
  );
  return {...ctx.Q, N, idle, ctx};
}

test('the typed names are built in idle time: once that step has run, an answer builds nothing', () => {
  const Q = names();
  Q.typeNamesSoon(); // the photo quiz shows something (quizPhoto)
  assert.strictEqual(Q.idle.length, 1, 'one idle task asked');
  assert.strictEqual(Q.N.builds, 0, 'nothing built when it is asked');
  Q.idleRun();
  assert.strictEqual(Q.N.builds, 1, 'built in the idle step');
  const m = Q.typeMatch('Chromis'); // a typed answer
  assert.strictEqual(m && m.g, 'chromis');
  Q.typeMatch('Chromiss');
  assert.strictEqual(Q.N.builds, 1, 'the answers built nothing');
  // the next questions find it held: no idle work asked
  Q.typeNamesSoon();
  assert.strictEqual(Q.idle.length, 0);
});

test('without the idle step, the first typed answer pays the build (what the step moves out of the answer)', () => {
  const Q = names();
  Q.typeMatch('Chromis');
  assert.strictEqual(Q.N.builds, 1);
});

test('one idle task at a time, and a new one when the key moves (data, curation, names key)', () => {
  const Q = names();
  Q.typeNamesSoon();
  Q.typeNamesSoon();
  assert.strictEqual(Q.idle.length, 1, 'a second question before the idle step asks nothing more');
  Q.idleRun();
  for (const move of [() => (Q.N.key = 'k2'), () => (Q.ctx.DATA = {}), () => (Q.ctx.CUR = {})]) {
    const b = Q.N.builds;
    move();
    Q.typeNamesSoon();
    assert.strictEqual(Q.idle.length, 1, 'out of date: asked again');
    Q.idleRun();
    assert.strictEqual(Q.N.builds, b + 1);
    Q.typeMatch('Chromis');
    assert.strictEqual(Q.N.builds, b + 1, 'the answer after it builds nothing');
  }
});

test('the photo quiz asks for the typed names ahead first, whatever it then shows (a wink or a card returns early)', () => {
  const q = span(QUIZ_SRC, "function quizPhoto(cur = 'quiz') {", '\n}\n', 'quiz.js', true);
  assert.ok(/^function quizPhoto\(cur = 'quiz'\) \{\n  typeNamesSoon\(\);/.test(q), 'typeNamesSoon on the first line of quizPhoto');
});
