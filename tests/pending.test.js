require('./slot.js').testGuard();
// The pending question (quiz.js PEND; docs/spec/quiz.md "The pending question"): a question shown and not answered is kept
// per subject and game, built again from the current data when the player comes back, and forgotten once answered or when
// its genus or photo left the draw. quiz.js's own code run in Node on stubs (the store, the data, the units in play);
// the page's behaviour (leave to Learn and back, a reload) is tests/pending.smoke.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const block = require('./block.js');
const core = require('../core.js');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'quiz.js'), 'utf8');
const SYNC = fs.readFileSync(path.join(__dirname, '..', 'sync.js'), 'utf8');

// Units A-E, each with photos in two views; hidden photos are taken out of the data by the test.
const unitPics = n => ({
  wide: [
    {f: n + '-w1', o: n + '-o1'},
    {f: n + '-w2', o: n + '-o2'}
  ],
  medium: [{f: n + '-m1', o: n + '-o1'}],
  macro: [{f: n + '-c1', o: n + '-o1'}]
});
function world({
  S = core.subjectOf('coral'),
  play = ['A', 'B', 'C', 'D', 'E'],
  met = play,
  open = play,
  sel = null,
  examOk = true,
  hidden = [],
  held = [] // photos the player's reserve holds back from the games (core.js heldOf), asked by the mastery exam only
} = {}) {
  const saved = {},
    ctx = {
      SUBJ: S,
      CUSTOM_H: 'quiz-custom|play',
      VIEWS: [
        ['wide', 'Colony'],
        ['medium', 'Close-up'],
        ['macro', 'Corallites']
      ],
      store: {get: (k, d) => (k in saved ? JSON.parse(saved[k]) : d), set: (k, v) => (saved[k] = JSON.stringify(v))},
      sDev: name => core.subjDev(S.id, name),
      GX: n => (['A', 'B', 'C', 'D', 'E'].includes(n) ? {n, one: 'genus', views: unitPics(n)} : undefined),
      gamePics: (n, v) => (unitPics(n)[v] || []).filter(p => !hidden.includes(p.f) && !held.includes(p.f)),
      heldOf: (g, v) => (unitPics(g.n)[v] || []).filter(p => held.includes(p.f)).map(p => ({...p, ho: 1})),
      gamePhotoOk: () => true,
      selCheck: core.selCheck, // a kept question's selection record, as the sheet would keep it (pendBuild)
      uname: n => n,
      unameOne: n => n,
      unameMany: () => false,
      pool: () => play,
      introduced: n => met.includes(n),
      unlocked: list => list.filter(n => open.includes(n)),
      customSel: () => sel,
      examReady: () => examOk,
      SEENQ: [],
      qPhotos: q => {
        const set = q[4];
        return set.find ? set.find.map(x => x.p) : [...set.shown, ...(set.hint ? [set.hint] : []), ...(set.reveal || [])];
      },
      QCLOCK: {zm: 0, pre: 0},
      qclockRead: at => ((ctx.AT = at), ctx.NOW),
      NOW: 4.2,
      $v: {
        querySelector: () => ({
          get isConnected() {
            return ctx.ON;
          }
        })
      },
      ON: true,
      saved
    };
  vm.createContext(ctx);
  vm.runInContext(
    block(SRC, "// Find the X's words:", "// The planned questions' photos,", {file: 'quiz.js'}) +
      'this.L = {QPROMPT, PEND, pendKey, pendAll, pendRec, pendBuild, pendOk, pendTake, pendDrop, pendShow, pendDone, pendClock, pendSeen, get PENDQ() {return PENDQ;}};',
    ctx
  );
  return ctx;
}
const ph = (n, k, view) => ({...unitPics(n)[k][0], view});
// A question as the draw makes it (planPhoto and its siblings), by kind.
function make(kind, cur = 'quiz') {
  const q = (t, c, prompt, set, k = 0) => [cur, t, c, prompt, set, k],
    one = (t, view = 'wide') => ({shown: [ph(t, 'wide', 'wide'), ph(t, 'medium', 'medium')], hint: ph(t, 'macro', 'macro')}),
    L = {
      which: () => q('A', ['B', 'A', 'C', 'D'], 'Which genus?', one('A'), 3),
      single: () =>
        q('A', ['B', 'A', 'C', 'D'], 'Which genus?', {shown: [ph('A', 'wide', 'wide')], hint: null, reveal: [ph('A', 'macro', 'macro')]}),
      two: () => q('B', ['B', 'A', 'C', 'D'], 'Which genus?', {shown: [ph('B', 'wide', 'wide'), ph('B', 'macro', 'close')], hint: null}),
      type: () => q('A', ['A', 'B', 'C', 'D'], 'Which genus? Type it', {...one('A'), typed: 1}),
      // the typed trial's questions (model.js TYPED_TRIAL; q.trial, logged |e), typed or not
      trial: () => Object.assign(q('A', ['A', 'B', 'C', 'D'], 'Which genus? Type it', {...one('A'), typed: 1}), {trial: 1}),
      trialc: () => Object.assign(q('A', ['B', 'A', 'C', 'D'], 'Which genus?', one('A'), 3), {trial: 1}),
      exam: () => q('C', ['A', 'B', 'C', 'D'], 'Which genus?', {shown: [ph('C', 'wide', 'wide')], hint: null, reveal: [], exam: true}),
      again: () => Object.assign(q('B', ['B', 'A'], 'Again: A or B?', one('B')), {again: 1, pr: ['A', 'B']}),
      look: () => Object.assign(q('B', ['B', 'A'], 'Look-alikes: A or B?', one('B')), {auto: 'A|B', pr: ['A', 'B']}),
      find: () =>
        Object.assign(
          q('C', ['D', 'C', 'A', 'B'], 'Find the C', {
            shown: [ph('C', 'wide', 'wide')],
            hint: null,
            reveal: [],
            find: ['D', 'C', 'A', 'B'].map(n => ({n, p: ph(n, 'wide', 'wide')}))
          }),
          {findx: 1}
        ),
      duel: () => q('B', ['A', 'B'], 'A or B?', one('B')),
      custom: () => Object.assign(q('A', ['B', 'A'], 'Which genus?', one('A'), 2), {custom: 1}),
      warm: () => Object.assign(q('A', ['B', 'A', 'C', 'D'], 'Which genus?', one('A'), 3), {warm: 1, cb: 0.62})
    };
  return L[kind]();
}
// Arrays with named properties: compared as the array and its flags.
const flat = q => JSON.stringify([...q]) + JSON.stringify(Object.fromEntries(Object.entries(q)));

test('a kept question comes back as it was: every format, its flags, photos and prompt', () => {
  const kinds = {
    which: 'quiz',
    single: 'quiz',
    two: 'quiz',
    type: 'quiz',
    trial: 'quiz',
    trialc: 'quiz',
    exam: 'quiz',
    again: 'quiz',
    look: 'quiz',
    find: 'quiz',
    custom: 'quiz-custom|play',
    warm: 'quiz',
    duel: 'quiz-duel'
  };
  for (const [kind, cur] of Object.entries(kinds)) {
    const w = world(),
      q = make(kind, cur),
      r = w.L.pendRec(cur, q);
    assert.ok(r, kind + ': kept');
    const back = w.L.pendBuild(cur, JSON.parse(JSON.stringify(r)));
    assert.ok(back, kind + ': built again');
    assert.strictEqual(flat(back), flat(q), kind);
  }
});

// The selection record (quiz.js selPlan, REE-377): a kept question keeps it, so its answer logs how it was chosen when it
// comes back; one that fails core.js selCheck is dropped, the question kept as it was without it.
test('a kept question keeps its selection record; one that fails its check is dropped, the question kept', () => {
  const sl = {v: 1, t: 0.85, r: 'again', pp: 0.62, wa: 4};
  for (const [kind, cur] of [
    ['again', 'quiz'],
    ['which', 'quiz'],
    ['duel', 'quiz-duel'],
    ['find', 'quiz'],
    ['exam', 'quiz']
  ]) {
    const w = world(),
      q = Object.assign(make(kind, cur), {sl}),
      r = JSON.parse(JSON.stringify(w.L.pendRec(cur, q)));
    assert.deepStrictEqual(r.sl, sl, kind);
    const back = w.L.pendBuild(cur, r);
    assert.strictEqual(flat(back), flat(q), kind + ': built again with its record');
    const bad = w.L.pendBuild(cur, {...r, sl: {...sl, r: 'lottery'}});
    assert.ok(bad && !('sl' in bad), kind + ': a record that fails is dropped');
    assert.strictEqual(flat(bad), flat(make(kind, cur)), kind + ': the question as without one');
  }
  assert.ok(!('sl' in world().L.pendRec('quiz', make('which'))), 'no record, no key');
});

// The typed trial (model.js TYPED_TRIAL): a trial question kept, built again after a reload or a return, and answered is
// logged |e as when it was first shown (quiz.js answer reads SHOWNQ.trial into its mode), typed (|e|t) or not.
test('a typed trial question kept and built again is answered with |e in its mode', () => {
  const trialAt = SRC.match(/\n\s+trial = (!!\(photoQuiz\(cur\) && SHOWNQ && SHOWNQ\.trial\)),\n/);
  assert.ok(trialAt, 'quiz.js answer: the trial read from the question on screen');
  const mq = block(SRC, '  const mq =\n', ';\n', {through: 1, file: 'quiz.js'}) + 'mq;';
  const mode = (back, typed) =>
    vm.runInContext(
      `const trial = ${trialAt[1]};\n` + mq,
      vm.createContext({
        cur: 'quiz',
        SHOWNQ: back,
        modeBase: cur => cur,
        photoQuiz: cur => cur === 'quiz',
        AUTOD: false,
        FINDX: false,
        warm: false,
        k: 4,
        nc: 4,
        tq: typed ? {} : null,
        sci: null,
        exq: false,
        uq: false, // no ultimate exam question (quiz.js answer; |u)
        ph: []
      })
    );
  for (const [kind, typed, want] of [
    ['trial', true, 'quiz|e|t'],
    ['trialc', false, 'quiz|e'],
    ['type', true, 'quiz|t'],
    ['which', false, 'quiz']
  ]) {
    const w = world(),
      q = make(kind),
      back = w.L.pendBuild('quiz', JSON.parse(JSON.stringify(w.L.pendRec('quiz', q))));
    assert.ok(back, kind);
    assert.strictEqual(!!back.trial, !!q.trial, `${kind}: the trial flag kept`);
    assert.strictEqual(mode(back, typed), want, kind);
  }
});

test('the prompts a kept question is built with are the planners: planPhoto, planFind and planDuel write the same words', () => {
  const qp = block(SRC, 'const QPROMPT = {', '\n};\n', {file: 'quiz.js'}),
    rest = SRC.replace(qp, ''),
    lits = [...qp.matchAll(/=> (`[^`]*`)/g)].map(m =>
      m[1].replace(/uname\(a\)/g, 'uname(pair[0])').replace(/uname\(b\)/g, 'uname(pair[1])')
    );
  assert.strictEqual(
    lits.length,
    5,
    'the five prompts written in place: which, type, again, look, duel (find is findAsk, the planner calls it)'
  );
  for (const l of lits) assert.ok(rest.includes(l), `a planner no longer writes ${l}`);
  // one code path for the Find the X's words: the planner and the kept question both call findAsk
  assert.ok(/find: findAsk,/.test(qp) && /\bfindAsk\(t\)/.test(rest), 'planFind and QPROMPT.find say the same words');
});

test('how a species question showed its names (sciShow draws at random) is kept: a scientific-only question stays so', () => {
  const w = world(),
    q = make('which');
  w.SCIQ = {t: 'A', v: 'so'}; // set by question() just before pendShow
  const r = w.L.pendRec('quiz', q);
  assert.strictEqual(r.sv, 'so');
  assert.strictEqual(w.L.pendBuild('quiz', JSON.parse(JSON.stringify(r))).sv, 'so', 'the display comes back with the question');
  w.SCIQ = {t: 'A', v: 'sc'};
  assert.strictEqual(w.L.pendRec('quiz', q).sv, 'sc');
  w.SCIQ = {t: 'B', v: 'so'}; // another question's
  assert.strictEqual(w.L.pendRec('quiz', q).sv, null);
  w.SCIQ = null;
  assert.strictEqual(w.L.pendRec('quiz', q).sv, null, 'a question with no such display');
  assert.strictEqual('sv' in w.L.pendBuild('quiz', {...r, sv: null}), false);
  assert.strictEqual('sv' in w.L.pendBuild('quiz', {...r, sv: '<b>x</b>'}), false, 'only the two displays the game has');
  // question() shows the display it is given, not a new draw
  const src = SRC.slice(SRC.indexOf('  SCIQ = !set.typed'), SRC.indexOf('const sub = c =>'));
  assert.ok(/PENDSCI \|\| sciShow\(target\)/.test(src) && /PENDSCI = null/.test(src), 'question() uses the display it was given');
  // and both entry points give it before question() is called
  assert.strictEqual((SRC.match(/PENDSCI = q\.sv \|\| null;\n\s+question\(\.\.\.q\);/g) || []).length, 2);
});

test("a question about its own first-meeting card genus, or a photo with no file name, is not kept; another genus's card does not stop it", () => {
  const w = world(),
    q = Object.assign(make('which'), {intro: ['A'], start: false});
  assert.strictEqual(w.L.pendRec('quiz', q), null, "the question's own unit is on the card");
  assert.strictEqual(w.L.pendRec('quiz', Object.assign(make('which'), {intro: ['B', 'A'], start: true})), null, 'one of the first cards');
  // a question about a genus already met, shown over the card of the genus opening next: kept (REE-209)
  const other = Object.assign(make('which'), {intro: ['E'], start: false}),
    r = w.L.pendRec('quiz', other);
  assert.ok(r && r.t === 'A', "another unit's card: kept");
  w.L.pendShow('quiz', other, null);
  const k = w.L.pendTake('quiz');
  assert.ok(k, 'it comes back after a leave or a reload');
  assert.strictEqual(k.q.intro, undefined, 'without the card (introAdd marked its genus met when it showed)');
  const bad = make('which');
  delete bad[4].shown[0].f;
  assert.strictEqual(w.L.pendRec('quiz', bad), null);
});

test('a kept question is built from the current data: a photo or a genus gone ends it, nothing stored reaches the page unchecked', () => {
  const r = world().L.pendRec('quiz', make('which'));
  assert.ok(world().L.pendBuild('quiz', r));
  // its photo hidden (curation), its hint, a revealed view, a Find the X tile
  assert.strictEqual(world({hidden: ['A-w1']}).L.pendBuild('quiz', r), null);
  assert.strictEqual(world({hidden: ['A-c1']}).L.pendBuild('quiz', r), null);
  const f = world().L.pendRec('quiz', make('find'));
  assert.strictEqual(world({hidden: ['D-w1']}).L.pendBuild('quiz', f), null);
  // a stored unit that is no unit, a prompt or a choice with markup, a format the game does not have
  const bad = x => world().L.pendBuild('quiz', {...r, ...x});
  assert.strictEqual(bad({t: '<img src=x onerror=alert(1)>'}), null);
  assert.strictEqual(bad({c: ['A', '<b>x</b>']}), null);
  assert.strictEqual(bad({kind: 'duel'}), null, 'a duel format in the Quiz');
  assert.strictEqual(bad({kind: 'nothing'}), null);
  assert.strictEqual(bad({sh: []}), null);
  assert.strictEqual(bad({sh: [['A-w1']]})[4].shown[0].view, '', 'a stored photo with no view');
  assert.strictEqual(bad({c: ['A']}), null);
  // the prompt is the game's own words from the units, never stored text
  assert.strictEqual(bad({prompt: '<b>x</b>'})[3], 'Which genus?');
  assert.strictEqual(world().L.pendBuild('quiz-duel', r), null, 'a Quiz question in the Duel tab');
});

test('a question on a photo the player reserve holds back comes back: the exam’s marked ho, practice’s not', () => {
  const ex = make('exam'), // its photo: C-w1
    held = {held: ['C-w1']},
    r = world(held).L.pendRec('quiz', ex),
    back = world(held).L.pendBuild('quiz', r);
  assert.ok(back && back[4].shown.every(p => p.ho), 'an exam question on a held photo, logged |h');
  assert.strictEqual(world({hidden: ['C-w1']}).L.pendBuild('quiz', r), null, 'hidden, it is gone');
  // A practice question on a reserved photo the draw took back (model.js takeBack): a practice copy, never logged |h.
  const q = world(held).L.pendBuild('quiz', {...r, ex: 0});
  assert.ok(q && q[4].shown.length && q[4].shown.every(p => !p.ho), 'a practice question on a photo taken back');
});

test('still askable: the genus in play and met, the custom selection, the Duel tab unlocked, the exam due', () => {
  const q = make('which'),
    ok = (o, cur = 'quiz', x = q) => world(o).L.pendOk(cur, x);
  assert.strictEqual(ok({}), true);
  assert.strictEqual(ok({play: ['B', 'C', 'D', 'E']}), false, 'its genus left the genera in play (a setting, Open all off)');
  assert.strictEqual(
    ok({play: ['A', 'C', 'D', 'E']}),
    true,
    'a wrong choice outside the units in play (a rank fallback) is still a choice'
  );
  const pair = make('again');
  assert.strictEqual(ok({}, 'quiz', pair), true);
  assert.strictEqual(ok({play: ['A', 'C', 'D', 'E']}, 'quiz', pair), false, 'a pair (an Again) is drawn among the units in play');
  assert.strictEqual(ok({play: ['A', 'B', 'D', 'E']}, 'quiz', make('find')), false, 'the four of a Find the X too');
  assert.strictEqual(ok({}, 'quiz', Object.assign(make('which'), {1: 'E'})), false, 'the target is among the choices');
  assert.strictEqual(ok({met: ['B', 'C', 'D', 'E']}), false, 'its genus closed again (One at a time) or reset');
  const cu = make('custom', 'quiz-custom|play');
  assert.strictEqual(ok({sel: ['A', 'B']}, 'quiz-custom|play', cu), true);
  assert.strictEqual(ok({sel: ['B', 'C']}, 'quiz-custom|play', cu), false, 'its genus left the picked ones');
  assert.strictEqual(ok({sel: null}, 'quiz-custom|play', cu), false);
  const du = make('duel', 'quiz-duel');
  assert.strictEqual(ok({}, 'quiz-duel', du), true);
  assert.strictEqual(ok({open: ['A', 'C']}, 'quiz-duel', du), false, 'a genus of the pair not unlocked');
  const ex = make('exam');
  assert.strictEqual(ok({examOk: true}, 'quiz', ex), true);
  assert.strictEqual(ok({examOk: false}, 'quiz', ex), false, 'its exam is not due any more');
});

test('kept per subject and game, until answered: shown, taken, answered; a bad record is forgotten', () => {
  const w = world(),
    L = w.L,
    q = make('which');
  L.pendShow('quiz', q, null);
  assert.deepStrictEqual(Object.keys(w.saved), ['reefid-pending'], 'a device key, the corals');
  assert.strictEqual(L.PENDQ.cur, 'quiz');
  const k = L.pendTake('quiz');
  assert.strictEqual(flat(k.q), flat(q));
  assert.strictEqual(L.pendTake('quiz-duel'), null, 'one question per game');
  // the Duel tab and a pair's drill keep their own
  L.pendShow('quiz-duel', make('duel', 'quiz-duel'), null);
  L.pendShow('quiz-duel|A|B', make('duel', 'quiz-duel|A|B'), null);
  assert.ok(L.pendTake('quiz') && L.pendTake('quiz-duel') && L.pendTake('quiz-duel|A|B'));
  // answered (question's go): nothing kept for the game on screen, the others stay
  L.pendDone();
  assert.strictEqual(L.pendTake('quiz-duel|A|B'), null);
  assert.ok(L.pendTake('quiz'));
  assert.strictEqual(L.PENDQ, null);
  // a record that cannot be built is dropped from the store as it is read
  w.saved['reefid-pending'] = JSON.stringify({quiz: {t: 'Z', c: ['A', 'B'], sh: [['A-w1', 'wide']], kind: 'which'}});
  assert.strictEqual(L.pendTake('quiz'), null);
  assert.deepStrictEqual(JSON.parse(w.saved['reefid-pending']), {});
  // storage holding anything else: no record
  for (const bad of ['"x"', '[1]', 'null', '7']) {
    w.saved['reefid-pending'] = bad;
    assert.strictEqual(L.pendTake('quiz'), null, bad);
  }
  // the fish's own key
  const f = world({S: core.subjectOf('fish')});
  f.L.pendShow('quiz', make('which'), null);
  assert.deepStrictEqual(Object.keys(f.saved), ['reefid-fish-pending']);
});

test('a question that cannot be kept replaces the one kept before it; at most PEND.MAX games are kept', () => {
  const w = world(),
    L = w.L;
  L.pendShow('quiz', make('which'), null);
  L.pendShow('quiz', Object.assign(make('which'), {intro: ['A']}), null);
  assert.strictEqual(L.pendTake('quiz'), null);
  assert.strictEqual(L.PENDQ, null);
  for (let i = 0; i < L.PEND.MAX + 3; i++) L.pendShow(`quiz-duel|A|${i}`, make('duel', `quiz-duel|A|${i}`), null);
  assert.strictEqual(Object.keys(L.pendAll()).length, L.PEND.MAX);
  assert.ok(L.pendAll()[`quiz-duel|A|${L.PEND.MAX + 2}`], 'the newest stay');
});

test('response time: the seconds looked before leaving come back, the time away is not counted', () => {
  const w = world(),
    L = w.L;
  L.pendShow('quiz', make('which'), null);
  w.NOW = 7.3; // the clock's reading when the player leaves (qclockRead: only the time the question was on screen)
  L.pendClock();
  let k = L.pendTake('quiz');
  assert.strictEqual(k.rt, 7.3);
  // back: the clock carries them (QCLOCK.pre, read by qclockRead), the enlarged flag too
  w.QCLOCK.zm = 1;
  L.pendClock();
  k = L.pendTake('quiz');
  L.pendShow('quiz', k.q, k);
  assert.strictEqual(w.QCLOCK.pre, 7.3);
  assert.strictEqual(w.QCLOCK.zm, 1);
  // left again before its first photo is in (the clock has not started: qclockRead is null): the seconds carried stay
  w.NOW = null;
  L.pendClock();
  assert.strictEqual(L.pendTake('quiz').rt, 7.3, 'the seconds carried are not overwritten by a clock that has not started');
  w.NOW = 7.3;
  // closed while hidden: read at the moment it was hidden, never later (QCLOCK.hid; shown on screen, now)
  L.pendClock();
  assert.strictEqual(w.AT, undefined, 'on screen: read now');
  w.QCLOCK.hid = 5123;
  L.pendClock();
  assert.strictEqual(w.AT, 5123, 'hidden: read as it was when hidden, the time since is not looked time');
  w.QCLOCK.hid = null;
  // another page: no write (the question is not on screen, its clock would count the time away)
  w.ON = false;
  w.NOW = 99;
  L.pendClock();
  assert.strictEqual(L.pendTake('quiz').rt, 7.3);
  // answered: nothing is written
  w.ON = true;
  L.pendDone();
  L.pendClock();
  assert.strictEqual(L.pendTake('quiz'), null);
});

test('response time: the clock adds the seconds looked before to those since, starts over with a new question or a card', () => {
  const src = block(SRC, 'const QCLOCK = {', 'function question(', {file: 'quiz.js'}),
    t = {now: 1000};
  const ctx = {
    performance: {now: () => t.now},
    document: {hidden: false, addEventListener: () => {}},
    addEventListener: () => {},
    pendClock: () => {},
    $v: {querySelectorAll: () => []}
  };
  vm.createContext(ctx);
  vm.runInContext(src + 'this.L = {QCLOCK, qclockStart, qclockRead, qclockArm, qclockGo, qclockAgain};', ctx);
  const {QCLOCK, qclockStart, qclockRead, qclockArm, qclockGo, qclockAgain} = ctx.L;
  qclockStart();
  t.now += 4000;
  assert.strictEqual(qclockRead(), 4);
  QCLOCK.pre = 7.3;
  t.now += 2000;
  assert.strictEqual(qclockRead(), 13.3, 'the seconds before the player left, plus the seconds since');
  QCLOCK.pre = 700;
  assert.strictEqual(qclockRead(), 600, 'capped as it was');
  QCLOCK.pre = 7.3;
  qclockAgain();
  assert.strictEqual(QCLOCK.pre, 0, 'a card closing starts the reading over');
  QCLOCK.pre = 3;
  qclockArm();
  assert.strictEqual(QCLOCK.pre, 0, 'a new question starts at zero');
  assert.strictEqual(qclockRead(), null, 'not started before its first photo is in');
  // a kept question whose photos are not in yet: the seconds carried wait for the first of them (qclockGo)
  QCLOCK.pre = 7.3;
  t.now += 1000;
  qclockGo();
  assert.strictEqual(QCLOCK.pre, 7.3, 'the first photo starting the clock keeps the seconds carried');
  t.now += 2000;
  assert.strictEqual(qclockRead(), 9.3);
  assert.strictEqual(qclockRead(t.now - 1000), 8.3, 'read at an earlier moment (a page closed while hidden)');
});

test('the photos of a kept question replace the window entry of their first showing, never repeat it', () => {
  const w = world(),
    q = make('which'),
    e = qq => ({s: qq[4], L: w.qPhotos(qq)});
  w.SEENQ = [e(make('two')), e(q), e(make('exam'))];
  w.L.pendSeen(q);
  assert.strictEqual(w.SEENQ.length, 2, 'the question shown before is no more in it, question() adds it again');
});

test('sign-out and account deletion clear the kept questions, for every subject', () => {
  const {page, withData, loadCodeGs} = require('./syncpage.js'),
    keys = core.SUBJECTS.map(S => core.subjDev(S.id, 'pending'));
  assert.deepStrictEqual(keys.slice(0, 2), ['reefid-pending', 'reefid-fish-pending']);
  assert.ok(SRC.includes("const PEND = {KEY: 'pending'"), 'the key sync.js clears');
  assert.ok(SYNC.includes("'basics', 'pending']"));
  for (const all of [false, true]) {
    const A = page(loadCodeGs(withData()), {
      SYNC: {name: 'Ana B.', pin: '1230', log: [], base: {}},
      ls: Object.fromEntries(keys.map(k => [k, JSON.stringify({quiz: {t: 'A'}})]))
    });
    if (!('CUSTOM' in A.ctx)) A.ctx.CUSTOM = {KEY: 'reefid-sync-coral-custom'};
    vm.runInContext(`signOutClear(${all})`, A.ctx);
    keys.forEach(k => assert.strictEqual(A.store.get(k, null), null, `${k} left after signOutClear(${all})`));
  }
});

// REE-338 (with REE-26 point 11 a and REE-343, one rules version; Pierre, 2026-11-27 ~08:43 Manila, «ok»): a question on
// screen is answered only once what it shows is in. quiz.js qGate (with imIn and qReady), its own source run in a vm
// over a small fake of the page: the photos' load and error events, app.js's "photo missing" class (fail) and its
// closing of a question with no photo shown (qnone), the answers (app.js qAnswers) and the clock (qclockGo) stubbed.
// The cases the issue names: a slow photo, a photo that fails for good, and a late event from the previous question.
const GATE_SRC = [
  // QIN, imIn, imWatch, qReady, then the gate
  block(SRC, 'const QIN = new WeakSet();', '// The gate of question q', {file: 'quiz.js'}),
  block(SRC, 'function qGate(q, fx) {', '\n}\n', {through: 1, file: 'quiz.js'}),
  'this.qGate = qGate;'
].join('\n');
const gateCls = () => {
  const s = new Set();
  return {add: x => s.add(x), remove: x => s.delete(x), contains: x => s.has(x)};
};
// A photo: not in until loaded; load() and fail() as the browser and app.js's error listener leave it.
function gatePhoto() {
  const on = {load: [], error: []},
    im = {complete: false, naturalWidth: 0, classList: gateCls(), addEventListener: (e, f) => on[e].push(f)};
  im.load = () => (Object.assign(im, {complete: true, naturalWidth: 480}), im.classList.remove('fail'), on.load.forEach(f => f()));
  // A load event alone, nothing decoded (tests/answer.js smokeTiles' dispatched event).
  im.event = () => on.load.forEach(f => f());
  // A failed try: the browser's error event; the last one (good) leaves app.js's "photo missing" class first.
  im.fail = (good = true) => (
    Object.assign(im, {complete: true, naturalWidth: 0}),
    good && im.classList.add('fail'),
    on.error.forEach(f => f())
  );
  return im;
}
// A question on screen: its photos, its answers' state, its clock; typed: a typed question's field.
function gatePage({n = 2, fx = false, typed = false} = {}) {
  const ims = Array.from({length: n}, gatePhoto),
    st = {open: null, clock: 0, focus: 0, busy: null},
    inp = typed ? {focus: () => st.focus++} : null,
    q = {
      isConnected: true,
      classList: gateCls(),
      querySelectorAll: s => (s === (fx ? '.qstage .fxt img' : '.qstage .qph img') ? ims : []),
      querySelector: s => (s === '.tyform input' ? inp : null),
      setAttribute: (k, v) => k === 'aria-busy' && (st.busy = v)
    },
    ctx = {
      qAnswers: (x, on) => x === q && (st.open = on),
      qclockGo: () => st.clock++,
      document: {activeElement: 'body', body: 'body'},
      matchMedia: () => ({matches: false})
    };
  vm.createContext(ctx);
  vm.runInContext(GATE_SRC, ctx);
  return {ims, q, st, gate: () => ctx.qGate(q, fx)};
}

test('the gate: a photo-to-name question closed until each of its photos is in, its clock starting then', () => {
  const P = gatePage({n: 2});
  P.gate();
  assert.deepStrictEqual([P.st.open, P.st.clock, P.st.busy], [false, 0, 'true'], 'nothing in: closed, no clock');
  P.ims[0].load();
  assert.deepStrictEqual([P.st.open, P.st.clock], [false, 0], 'one of two in, the other slow: still closed');
  P.ims[1].fail(false); // a failed try, retried by app.js (not yet failed for good)
  assert.strictEqual(P.st.open, false);
  P.ims[1].load();
  assert.deepStrictEqual([P.st.open, P.st.clock, P.st.busy], [true, 1, 'false'], 'the slow photo in: open, the clock started');
  // quiz.js question arms it, with the clock left to it.
  assert.ok(SRC.includes('qclockArm(true);\n') && SRC.includes("qGate($v.querySelector('.q'), fx);"));
});

test('the gate: a photo that fails for good, answered with the others once they are in; none in, closed', () => {
  const P = gatePage({n: 2});
  P.gate();
  P.ims[1].fail();
  assert.strictEqual(P.st.open, false, 'the other still loading');
  P.ims[0].load();
  assert.strictEqual(P.st.open, true, 'one in, the other missing for good: open (question go leaves it out as lost)');
  const Q = gatePage({n: 1});
  Q.gate();
  Q.q.classList.add('qnone'); // app.js's error listener: no photo of the question is shown
  Q.ims[0].fail();
  assert.deepStrictEqual([Q.st.open, Q.st.clock], [false, 0], 'none shown: closed (app.js offers another question)');
});

test('the gate: a Find the X, its four tiles all in; one missing keeps it closed', () => {
  const P = gatePage({n: 4, fx: true});
  P.gate();
  P.ims.slice(0, 3).forEach(im => im.load());
  assert.strictEqual(P.st.open, false);
  P.ims[3].fail();
  assert.strictEqual(P.st.open, false, 'a tile missing for good: a choice the player cannot see');
  P.ims[3].load();
  assert.deepStrictEqual([P.st.open, P.st.clock], [true, 1]);
});

test('the gate: a photo counts in by its load event (the smokes, whose photos never decode: tests/answer.js smokeTiles)', () => {
  const Q = gatePage({n: 2});
  Q.gate();
  Q.ims.forEach(im => im.event());
  assert.deepStrictEqual([Q.ims.every(im => !im.naturalWidth), Q.st.open], [true, true], 'events only, nothing decoded: open');
  Q.ims[1].fail(); // a later error takes it out again: one in, one missing for good
  assert.strictEqual(Q.st.open, true);
});

test('the gate: photos already in (cached) open it at once', () => {
  const P = gatePage({n: 3});
  P.ims.forEach(im => Object.assign(im, {complete: true, naturalWidth: 480}));
  P.gate();
  assert.deepStrictEqual([P.st.open, P.st.clock], [true, 1]);
});

test('the gate: a late event of the previous question, or of one answered, changes nothing', () => {
  const P = gatePage({n: 1});
  P.gate();
  P.q.isConnected = false; // the next question replaced it
  P.ims[0].load();
  assert.deepStrictEqual([P.st.open, P.st.clock], [false, 0], 'gone: no answers opened, no clock started');
  const Q = gatePage({n: 2});
  Q.gate();
  Q.ims[0].load();
  Q.ims[1].load();
  Q.q.classList.add('done'); // answered (quiz.js answer)
  Q.st.open = false; // answer() closed its choices
  Q.ims[1].load(); // a late load (a retried size)
  assert.strictEqual(Q.st.open, false, 'its answers stay closed once answered');
});

test('the gate: a typed question, its field takes the focus its form gives once it opens, on a device with a keyboard', () => {
  const P = gatePage({n: 1, typed: true});
  P.gate();
  assert.strictEqual(P.st.focus, 0);
  P.ims[0].load();
  assert.deepStrictEqual([P.st.open, P.st.focus], [true, 1]);
});
