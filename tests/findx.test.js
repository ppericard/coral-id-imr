require('./slot.js').testGuard();
// Find the X (ROADMAP "Game modes"): one name, four photos, fish only, slipped
// into the photo quiz like the duels (quiz.js FIND, planFind, planPhoto), logged with its own mode |f and scored as a
// 4-choice quiz answer. quiz.js planFind runs in a vm with model.js distractors (its own code) and the game around them
// stubbed; the scoring through quiz.js answer's own question (scoreIn) and core.js scoreAnswer, replayed from the log.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const cut = require('./block.js');
const C = require('../core.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const quiz = read('quiz.js'),
  model = read('model.js'),
  app = read('app.js');

// Ten families A..J of one subject, each with photos (the tile ones carry xc), a unit G of another rank (a genus), the
// declared look-alikes A <-> B, C (the confusion prior: model.js pooledConf's LOOK for them, BASE otherwise).
const UNITS = 'ABCDEFGHIJ'.split('');
const LOOK = {A: ['B', 'C'], B: ['A'], C: ['A'], Sa: ['Sb'], Sb: ['Sa'], Ta: ['Tb'], Tb: ['Ta']};
// (a unit's label is its letters only, model.js labelKey: two units named S1 and S2 would carry one label)
const photosOf = (n, tiles = 2) => [
  ...Array.from({length: tiles}, (_, i) => ({f: `${n}t${i}`, xc: [0, 0, 1, 1], e: 4})),
  {f: `${n}p0`, e: 4},
  {f: `${n}p1`, e: 3}
];
// planFind with its world: met (introReady), the units with tiles, the random stream (counted: rnd.n).
// rank and kind: the rank and the kind of name of units beyond A..J and G (the species: S1..S6 by common name, T1..T6 by
// scientific name); rankUnits: what app.js rankUnits would name for a rank (units outside the question's list).
function planner({met = UNITS, tiled = UNITS, seed = 7, P = 0.05, rank = {}, kind = {}, subj = 'fish', rankUnits = () => []} = {}) {
  let s = seed;
  const rnd = () => (rnd.n++, (s = (s * 16807) % 2147483647) / 2147483647);
  rnd.n = 0;
  const M = Object.create(Math);
  M.random = rnd;
  const GEN = Object.fromEntries(
    [...new Set([...UNITS, 'G', ...Object.keys(rank)])].map(n => [
      n,
      {name: n, look: LOOK[n] || [], fam: n, views: {wide: photosOf(n, tiled.includes(n) ? 2 : 0)}}
    ])
  );
  const conf = (t, n) => ((LOOK[t] || []).includes(n) || (LOOK[n] || []).includes(t) ? C.CONF.LOOK : C.CONF.BASE),
    shots = [];
  const ctx = {
    Math: M,
    SUBJ: {id: subj},
    CONF: C.CONF,
    FIND: {P},
    GX: n => GEN[n],
    UNITS: {[subj]: {tiles: n => GEN[n].views.wide.filter(p => p.xc)}},
    rankOf: n => rank[n] || '',
    // app.js kindRank: the rank and the kind of name (model.js rankKind reads it)
    kindRank: n => (rank[n] || '') + (kind[n] ? ':' + kind[n] : ''),
    rankUnits,
    introReady: n => met.includes(n),
    imrFormsOf: () => [],
    confOf: conf,
    pooledConf: conf,
    confusable: (t, n) => conf(t, n) >= C.CONF.TRAP,
    confTerm: () => 0,
    // the mimicry class's decoys (quiz.js mimDecoys, tests/findxmim.test.js): none in these units
    mimDecoys: () => [],
    uname: n => n,
    unameOne: n => n,
    unameMany: () => false,
    // app.js shuffle's contract: a new order of the same items, from the random stream
    shuffle: a => {
      const b = a.slice();
      for (let i = b.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [b[i], b[j]] = [b[j], b[i]];
      }
      return b;
    },
    // model.js photoSet's contract here: one photo of unit n that keep allows (its draw is tests/rareease's), recorded.
    photoSet: (n, skip, shift, k, f, keep) => {
      shots.push({n, k, f, keep: !!keep});
      const L = GEN[n].views.wide.filter(p => !keep || keep(p));
      return {shown: L.length ? [{...L[0], view: 'wide'}] : [], hint: null, reveal: []};
    }
  };
  vm.createContext(ctx);
  vm.runInContext(
    [
      // distractors and the labels it keeps apart (choiceKey, choiceApart, just above it).
      cut(model, "// A choice's label as its button shows it", '\n}\n', {through: 1, file: 'model.js'}),
      cut(quiz, 'const findAsk = ', '\n', {through: 1, file: 'quiz.js'}),
      // the prompts a kept question is built with (pendBuild)
      cut(quiz, 'const QPROMPT = {', '\n};\n', {through: 1, file: 'quiz.js'}),
      cut(quiz, "const findRank = n => !rankOf(n) || rankOf(n) === 'species';", '\n}\n', {through: 1, file: 'quiz.js'}),
      'this.planFind = planFind; this.QPROMPT = QPROMPT;'
    ].join('\n'),
    ctx
  );
  return {plan: (t, list = [...UNITS, 'G'], sel = null) => ctx.planFind('quiz', t, list, 0, sel), rnd, shots, GEN, ctx};
}

test('FIND: a small share, half the duels; the format logs its own mode', () => {
  const P = Number((/const FIND = \{P: ([\d.]+)\};/.exec(quiz) || [])[1]),
    D = Number((/const CONTRAST = \{P: ([\d.]+),/.exec(quiz) || [])[1]);
  assert.strictEqual(P, 0.05);
  assert.strictEqual(P, D / 2);
});

test('the draw share: about FIND.P of the questions that could be one', () => {
  const W = planner({seed: 99}),
    N = 20000;
  let n = 0;
  for (let i = 0; i < N; i++) if (W.plan('A')) n++;
  const p = n / N,
    se = Math.sqrt((0.05 * 0.95) / N);
  assert.ok(Math.abs(p - 0.05) < 4 * se, `share ${p}`);
});

test('never on a unit not met, never with a unit not met, never without 3 other met units with a tile', () => {
  // t not met: no question, and no random number drawn (the draw goes on unchanged).
  let W = planner({met: 'BCDEF'.split(''), P: 1});
  assert.strictEqual(W.plan('A'), null);
  assert.strictEqual(W.rnd.n, 0, 'nothing drawn for a unit not met');
  // Only 2 other met units with a tile: none.
  W = planner({met: ['A', 'B', 'C', 'D'], tiled: ['A', 'B', 'C', 'E'], P: 1});
  assert.strictEqual(W.plan('A'), null);
  assert.strictEqual(W.rnd.n, 0);
  // A unit with no tile: none.
  W = planner({tiled: 'BCDEF'.split(''), P: 1});
  assert.strictEqual(W.plan('A'), null);
  assert.strictEqual(W.rnd.n, 0);
  // Met: A, B, D, E, F; unmet C (a look-alike of A) never among the photos, whatever the draw.
  W = planner({met: ['A', 'B', 'D', 'E', 'F'], P: 1});
  for (let i = 0; i < 200; i++) {
    const q = W.plan('A');
    assert.ok(q, 'a Find the X');
    assert.ok(
      q[2].every(n => ['A', 'B', 'D', 'E', 'F'].includes(n)),
      `only met units: ${q[2]}`
    );
  }
  // Another rank (a genus) is never asked and never among the photos.
  W = planner({rank: {G: 'genus'}, met: [...UNITS, 'G'], tiled: [...UNITS, 'G'], P: 1});
  assert.strictEqual(W.plan('G'), null);
  for (let i = 0; i < 50; i++) assert.ok(!W.plan('D')[2].includes('G'));
});

test('the sea slugs (Q437): the same engine, never on a unit not met, and without tiles a draw exactly as without the format', () => {
  // Units with tiles, as the sea slugs get them once boxes are in: met ones only, the unit and three others.
  let W = planner({subj: 'seaslug', met: ['A', 'B', 'D', 'E', 'F'], P: 1});
  for (let i = 0; i < 100; i++) {
    const q = W.plan('A');
    assert.ok(q && q.findx, 'a Find the X');
    assert.ok(
      q[2].every(n => ['A', 'B', 'D', 'E', 'F'].includes(n)),
      `only met units: ${q[2]}`
    );
  }
  W = planner({subj: 'seaslug', met: 'BCDEF'.split(''), P: 1});
  assert.strictEqual(W.plan('A'), null, 'a unit not met');
  assert.strictEqual(W.rnd.n, 0);
  // No tile in the subject (today's sea slugs): no question and no random number drawn.
  W = planner({subj: 'seaslug', tiled: [], P: 1});
  for (const n of UNITS) assert.strictEqual(W.plan(n), null);
  assert.strictEqual(W.rnd.n, 0);
});

test('the species (REE-63): Find the X on a species, its three others of its own kind of name, met, tiled and in the list', () => {
  const SP = 'abcdef'.split('').map(i => 'S' + i), // species by their common names
    SC = 'abcdef'.split('').map(i => 'T' + i), // species by their scientific names
    rank = {...Object.fromEntries([...SP, ...SC].map(n => [n, 'species'])), G: 'genus'},
    kind = {...Object.fromEntries(SP.map(n => [n, 'cn'])), ...Object.fromEntries(SC.map(n => [n, 'sci']))},
    all = [...UNITS, 'G', ...SP, ...SC];
  // met: every species; the list holds them all (the pool at Advanced), the families too.
  const W = planner({P: 1, seed: 5, rank, kind, met: all, tiled: all});
  for (const t of [...SP, ...SC]) {
    for (let i = 0; i < 40; i++) {
      const q = W.plan(t, all);
      assert.ok(q && q.findx, `a Find the X on ${t}`);
      const [, , ch, prompt, set] = q;
      assert.strictEqual(prompt, `Find the ${t}`);
      assert.strictEqual(new Set(ch).size, 4);
      // all four of the target's own class: a common-name species never stands with a scientific-name one, nor a family
      assert.ok(
        ch.every(n => kind[n] === kind[t] && rank[n] === 'species'),
        `one class: ${t}: ${ch}`
      );
      assert.ok(
        set.find.every(x => x.p.xc && x.p.f.startsWith(x.n)),
        'each photo a tile of its unit'
      );
    }
  }
  // The declared look-alikes first (the traps), as for the families.
  for (let i = 0; i < 40; i++) assert.ok(W.plan('Sa', all)[2].includes('Sb'), 'the look-alike species among the four');
  // The scientific genus (rank genus) and the families keep their ordinary questions: no question for G, and G never a photo.
  assert.strictEqual(W.plan('G', all), null);
  for (let i = 0; i < 40; i++)
    assert.ok(!W.plan('Sa', all)[2].includes('G') && !W.plan('A', all)[2].some(n => rank[n]), 'a family stands with families');
  // Only met units: S5 and S6 not met, never among the four, whatever the draw.
  const M = planner({P: 1, seed: 8, rank, kind, met: all.filter(n => !['Se', 'Sf'].includes(n)), tiled: all});
  for (let i = 0; i < 100; i++) assert.ok(!M.plan('Sa', all)[2].some(n => ['Se', 'Sf'].includes(n)));
  // Fewer than three other met, tiled species of its kind (S4..S6 untiled): none, and no random number drawn.
  const T = planner({P: 1, rank, kind, met: all, tiled: all.filter(n => !['Sd', 'Se', 'Sf'].includes(n))});
  assert.strictEqual(T.plan('Sa', all), null);
  assert.strictEqual(T.rnd.n, 0, 'nothing drawn for a species with too few others');
  // The target itself with no tile, or not met: none, nothing drawn.
  for (const o of [{tiled: all.filter(n => n !== 'Sa')}, {met: all.filter(n => n !== 'Sa')}]) {
    const U = planner({P: 1, rank, kind, met: all, tiled: all, ...o});
    assert.strictEqual(U.plan('Sa', all), null);
    assert.strictEqual(U.rnd.n, 0);
  }
});

test('the species: the question takes its choices from the list only, never the rank wide (distractors wide false)', () => {
  const SP = 'abcdef'.split('').map(i => 'S' + i),
    rank = Object.fromEntries(SP.map(n => [n, 'species'])),
    kind = Object.fromEntries(SP.map(n => [n, 'cn'])),
    all = [...UNITS, ...SP];
  // The list (the custom quiz's selection, or the pool) holds S1..S4 only; S5 and S6 are species outside it, met, tiled and
  // named by app.js rankUnits: they would take a place under distractors' default (wide).
  const W = planner({P: 1, seed: 9, rank, kind, met: all, tiled: all, rankUnits: rk => (rk === 'species:cn' ? SP : [])});
  for (let i = 0; i < 200; i++) {
    const q = W.plan('Sa', ['Sa', 'Sb', 'Sc', 'Sd'], ['Sa', 'Sb', 'Sc', 'Sd']);
    assert.ok(q && q.custom === 1);
    assert.ok(
      q[2].every(n => ['Sa', 'Sb', 'Sc', 'Sd'].includes(n)),
      `only the list: ${q[2]}`
    );
  }
  // With only S1..S3 in the list: three others are missing, no question (the rank-wide species do not fill in).
  assert.strictEqual(W.plan('Sa', ['Sa', 'Sb', 'Sc']), null);
});

test('a subject with no tiles (the corals) draws exactly as before: no random number, no question', () => {
  const W = planner({tiled: [], P: 1});
  for (const n of UNITS) assert.strictEqual(W.plan(n), null);
  assert.strictEqual(W.rnd.n, 0);
  // app.js: the corals' UNITS give no tiles; the fish's and the sea slugs' are one declaration (S1), the game photos with a
  // tile (xc) only.
  const units = cut(app, 'const UNITS = {', '\n};\n', {file: 'app.js'});
  assert.strictEqual((units.match(/\n {4}tiles: \(\) => \[\],/g) || []).length, 1, 'the corals only');
  assert.strictEqual((units.match(/\n {4}tiles: unitTiles,/g) || []).length, 2, 'the fish and the sea slugs, one declaration');
  assert.match(app, /\nconst unitTiles = n => \(\(GX\(n\) \|\| \{views: \{\}\}\)\.views\.wide \|\| \[\]\)\.filter\(p => p && p\.xc\);/);
  // What it does, run on a unit's views: the photos with a tile, none for a unit with none or an unknown one.
  const ctx = {GX: n => ({a: {views: {wide: [{f: 'x', xc: [0, 0, 1, 1]}, {f: 'y'}, null]}}, b: {views: {}}})[n]};
  vm.createContext(ctx);
  vm.runInContext(cut(app, 'const unitTiles = n =>', ';\n', {through: 1, file: 'app.js'}) + 'this.unitTiles = unitTiles;', ctx);
  assert.deepStrictEqual(
    ctx.unitTiles('a').map(p => p.f),
    ['x']
  );
  assert.strictEqual(JSON.stringify([ctx.unitTiles('b'), ctx.unitTiles('zz')]), '[[],[]]');
});

test('a kept Find the X is built with the words the planner wrote: the singular, or worded around a label with none', () => {
  const W = planner({P: 1, seed: 5});
  // names as app.js says them: one family's label has a singular (B: "Find the b-one"), another has none (C)
  W.ctx.unameOne = n => `${n}-one`;
  W.ctx.unameMany = n => n === 'C';
  W.ctx.uname = n => `${n}-all`;
  for (const [t, words] of [
    ['A', 'Find the A-one'],
    ['C', 'Find one of the C-all']
  ]) {
    const q = W.plan(t);
    assert.ok(q && q.findx, `a Find the X on ${t}`);
    assert.strictEqual(q[3], words, `the planner's words for ${t}`);
    assert.strictEqual(W.ctx.QPROMPT.find(t), q[3], `${t}: the kept question's prompt is the planned one`);
  }
});

test('the question: one name, four photos of four units, the look-alikes first, every photo a tile', () => {
  const W = planner({P: 1, seed: 3});
  for (let i = 0; i < 100; i++) {
    W.shots.length = 0;
    const q = W.plan('A'),
      [cur, t, ch, prompt, set] = q;
    assert.deepStrictEqual([cur, t, prompt, q.findx], ['quiz', 'A', 'Find the A', 1]);
    assert.strictEqual(new Set(ch).size, 4);
    assert.ok(ch.includes('A'));
    // A's declared look-alikes, B and C, are always among the three others.
    assert.ok(ch.includes('B') && ch.includes('C'), `look-alikes first: ${ch}`);
    // The four photos in the order of the choices, each of its own unit, each a tile; the question's photo is A's.
    assert.deepStrictEqual(JSON.stringify(set.find.map(x => x.n)), JSON.stringify(ch));
    assert.ok(set.find.every(x => x.p.f.startsWith(x.n) && x.p.xc));
    assert.deepStrictEqual(JSON.stringify(set.shown.map(p => p.f)), JSON.stringify([set.find.find(x => x.n === 'A').p.f]));
    assert.strictEqual(set.reveal.length, 0);
    // Drawn as a 4-choice question in its own format, among the tiles only.
    assert.ok(W.shots.length === 4 && W.shots.every(s => s.k === 4 && s.f === 'find' && s.keep));
  }
  // A unit with no declared look-alike: the most confusable, then any met unit with a tile.
  const q = planner({P: 1}).plan('E');
  assert.strictEqual(new Set(q[2]).size, 4);
  // The custom quiz marks it (planPhoto's other questions there do too).
  assert.strictEqual(planner({P: 1}).plan('A', UNITS, UNITS).custom, 1);
});

test('planPhoto: like a duel (no card, no comeback, no mix-up queued, the contrast gap), it takes the contrast slot', () => {
  const pp = cut(quiz, "function planPhoto(cur = 'quiz', at = answersSoFar()) {", '\n}\n', {file: 'quiz.js'});
  // held: a mix-up queued, unless it waits out of reach (docs/LEARNING.md "Within reach"), as for the duel; vq: the value
  // draw served (model.js SERVE 2), whose offers hold the Find the X.
  assert.ok(
    pp.includes('const findQ = !vq && !cards.length && !warm && !held && gap && planFind(cur, t, list, ease, sel, !!brk);'),
    'planPhoto asks planFind under the duel conditions'
  );
  assert.ok(
    pp.includes('if (!vq && !cards.length && !warm && !held && gap && Math.random() < CONTRAST.P) {'),
    'the duel: the same conditions'
  );
  // (with its selection record, route findx: selTag, REE-377)
  assert.match(pp, /if \(findQ\) \{\s*twoAt = at;\s*return selOn\(findQ, 'findx',/);
  // After the duel (a duel drawn first keeps its share), before the exam.
  assert.ok(pp.indexOf('planFind(') > pp.indexOf('duelPick(list') && pp.indexOf('planFind(') < pp.lastIndexOf('examReady(t)'));
  // A Find the X stops the questions planned ahead, as a duel does.
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(cut(quiz, 'const plain = q => ', ';\n', {through: 1, file: 'quiz.js'}) + 'this.plain = plain;', ctx);
  const q = Object.assign(['quiz', 'A', ['A', 'B', 'C', 'D'], 'Find the A', {shown: [{f: 'a'}]}], {findx: 1});
  assert.strictEqual(ctx.plain(q), false);
  assert.strictEqual(ctx.plain(Object.assign(q.slice(), {})), true);
  // Its flag is no name an array already has (a question is an array: q.find would be Array.prototype.find, so every
  // question would have read as one).
  assert.ok(!('findx' in []));
  assert.match(quiz, /\n +FINDX = !!q\.findx;\n/);
});

test('logged with its own mode: quiz|f (custom quiz quiz|s|f), never |kN, |d or |t', () => {
  const mq = cut(quiz, '  const mq =\n', ';\n', {through: 1, file: 'quiz.js'}) + 'mq;';
  const mode = o =>
    vm.runInContext(
      mq,
      vm.createContext({
        modeBase: cur => (cur === 'quiz-custom|play' ? 'quiz|s' : cur),
        photoQuiz: cur => cur === 'quiz' || cur === 'quiz-custom|play',
        AUTOD: false,
        FINDX: false,
        warm: false,
        trial: false, // the typed trial's question (quiz.js answer; |e)
        k: 4,
        nc: 4,
        tq: null,
        sci: null, // no species by its scientific name (quiz.js answer SCIQ)
        exq: false,
        uq: false, // no ultimate exam question (quiz.js answer; |u)
        ph: [],
        ...o
      })
    );
  assert.strictEqual(mode({cur: 'quiz', FINDX: true}), 'quiz|f');
  assert.strictEqual(mode({cur: 'quiz-custom|play', FINDX: true}), 'quiz|s|f');
  assert.strictEqual(mode({cur: 'quiz'}), 'quiz', 'any other question as before');
  // The Duel tab never reads it.
  assert.strictEqual(mode({cur: 'quiz-duel', FINDX: true, k: 2, nc: 2}), 'quiz-duel');
  // The sheet stores the mode as it comes (Code.gs logAnswers_: letters, digits, : | -), so no column change.
  const gs = read('tools/sync/Code.gs');
  assert.ok(gs.includes('M = /^[A-Za-z0-9:|-]*$/'));
  // Its readers: 4 choices (guess 1 in 4), no typed, duel or exam flag.
  assert.strictEqual(C.kOf('quiz|f', 'A B C D'), 4);
  assert.strictEqual(C.guessOf('quiz|f', 'A B C D'), 0.25);
  assert.strictEqual(C.kOf('quiz|s|f', 'A B C D'), 4);
  assert.ok(!/\|[dtx](\||$)/.test('quiz|f') && !/\|k\d/.test('quiz|f'));
});

test('scored as a quiz answer with 4 choices; the replay of the log gives the state the game had', () => {
  const GEN = Object.fromEntries(UNITS.slice(0, 6).map(n => [n, {look: LOOK[n] || [], fam: n}]));
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    P = {},
    log = [],
    st = n => P[n] || (P[n] = {ok: 0, ko: 0, streak: 0});
  const G = Object.keys(GEN);
  for (let i = 0; i < 80; i++) {
    const target = G[Math.floor(r() * G.length)],
      find = i % 3 === 0,
      others = G.filter(x => x !== target),
      chs = [target, ...others.slice(0, 3)],
      good = r() < 0.7,
      c = good ? target : chs[1 + Math.floor(r() * 3)],
      ph = [{f: target.toLowerCase() + (i % 4), view: 'wide'}],
      mode = 'quiz' + (find ? '|f' : '');
    const model = {
      unit: x => GEN[x],
      single: 0.5,
      photoDiff: () => (i % 7) / 10 - 0.3,
      famOf: (t, L) =>
        C.memFam(
          L.map(p => (st(t).ps || {})[p.f]),
          [0, -0.4, -1, -1.6]
        ),
      confTerm: () => 0,
      pgLook: (t, L) => L.some(x => GEN[t].look.includes(x)),
      startP: () => 0,
      pfmt: () => ({}), // model.js pfmt: no offsets for the fish
      genusDiff: () => 0,
      photoTimeQ: () => undefined // quiz.js photoTimeQ: no photo time term (before RTNET_SHEET)
    };
    st(target);
    // The question as quiz.js recordAnswer has it (core.js scoreInputs): no photo of the mimicry class (like), no typed
    // question (z), no comeback (R, Rc 1), and quiz.js answer hands recordAnswer the tiles of a Find the X
    // (SHOWNQ[4].find), null otherwise (fx).
    const q = C.scoreInputs(
      {
        t: target,
        c,
        ok: good,
        k: 4,
        chs,
        seen: ph,
        unseen: null,
        fx: find ? chs.map(n => ({n, p: {f: n.toLowerCase() + 't0'}})) : null,
        R: 1,
        Rc: 1,
        like: null,
        z: null,
        mq: mode,
        sec: 3 + (i % 5)
      },
      model
    );
    assert.strictEqual(q.k, 4);
    assert.strictEqual(!!q.fx, find, 'a Find the X says so to the scorer');
    const res = C.scoreAnswer(P, q);
    log.push({
      id: 'a' + i,
      t: new Date(Date.UTC(2026, 10, 14) + i * 60e3).toISOString(),
      g: target,
      a: c,
      ok: good ? 1 : 0,
      m: mode,
      ph: ph.map(p => p.f).join(' '),
      ch: chs.join(' '),
      e: Math.round(100 * res.e) / 100,
      th: res.th0,
      nw: 0,
      rt: 3 + (i % 5),
      sc: C.scoreLog(q, res)
    });
  }
  const rows = log.map(a => C.logRow(a, 'me')),
    R = C.replayProgress(rows, {gen: GEN}).me.P;
  assert.deepStrictEqual(Object.keys(R).sort(), Object.keys(P).sort(), 'the units');
  for (const g of Object.keys(P)) for (const f of Object.keys(P[g])) assert.deepStrictEqual(R[g][f], P[g][f], `${g}.${f}`);
  assert.ok(
    log.some(a => a.m === 'quiz|f' && !a.ok && GEN[a.a]),
    'a wrong photo tapped'
  );
  // The same log with every |f taken out replays otherwise: there the tapped units are named (rule L2).
  const plain = C.replayProgress(
    log.map(a => C.logRow({...a, m: 'quiz'}, 'me')),
    {gen: GEN}
  ).me.P;
  assert.notDeepStrictEqual(plain, R);
});

// REE-26 point 11 a (Pierre, 2026-11-27 ~08:43 Manila, «ok»): a wrong tap on "Find the A" is a miss on A and a mix-up of
// the pair, never counted against the unit of the photo tapped. One question, scored as a Find the X and as the same
// question asked by name, from the same state.
test('a wrong Find the X tap: a miss on the unit asked and the pair kept; nothing against the unit of the photo tapped', () => {
  const base = () => ({
    // E has its false alarms from naming questions: E named for A's photo once, among 2 offers.
    A: {ok: 3, ko: 1, h: '1101', streak: 0, ps: {}, u: 4, off: {E: 2}, conf: {E: 1}},
    B: {ok: 5, ko: 0, h: '11111', streak: 5, ps: {}, u: 5},
    C: {ok: 1, ko: 0, h: '1', streak: 1, ps: {}, u: 1},
    D: {ok: 1, ko: 0, h: '1', streak: 1, ps: {}, u: 1},
    E: {ok: 2, ko: 0, h: '11', streak: 2, ps: {}, u: 2}
  });
  const q = fx => ({
    t: 'A',
    c: 'B',
    ok: false,
    k: 4,
    chs: ['A', 'B', 'C', 'D'],
    cv: true,
    ph: ['a1'],
    d0: 0.2,
    mu: 0,
    ...(fx ? {fx: true} : {})
  });
  const named = base(),
    found = base();
  // Every false-alarm rate read is checked against the scan (core.js FA_CHECK): the counters, made at a first read
  // before the answer (faTable), then kept by the scorer (faAdd), agree with it.
  const was = C.FA_CHECK.on;
  C.FA_CHECK.on = true;
  try {
    for (const P of [named, found]) for (const n of 'BCDE') C.faOf(P, n);
    C.scoreAnswer(named, q(false));
    C.scoreAnswer(found, q(true));
    for (const P of [named, found]) for (const n of 'BCDE') C.faOf(P, n);
    for (const P of [named, found]) (C.faDrop(P), [...'BCDE'].forEach(n => C.faOf(P, n)));
  } finally {
    C.FA_CHECK.on = was;
  }
  // The unit asked: the same miss either way (its counts, recent results, run, bar, ability), its offers and mix-up kept.
  for (const f of ['ok', 'ko', 'h', 'streak', 'ds', 'dp', 'th', 'off', 'conf']) assert.deepStrictEqual(found.A[f], named.A[f], `A.${f}`);
  assert.deepStrictEqual(found.A.conf, {E: 1, B: 1});
  assert.deepStrictEqual(found.A.off, {E: 2, B: 1, C: 1, D: 1});
  // ...and counted as a Find the X's (fo, fc), which no naming question writes.
  assert.deepStrictEqual([found.A.fo, found.A.fc], [{B: 1, C: 1, D: 1}, {B: 1}]);
  assert.ok(!('fo' in named.A) && !('fc' in named.A));
  // The pair: the player's own mix-ups the same (traps, duels, Again, the known mix-ups term).
  assert.deepStrictEqual(C.pairConf(found, 'A', 'B'), C.pairConf(named, 'A', 'B'));
  // By name, B takes rule L2's false alarm: a miss in its recent results, its run reset, its false-alarm rate.
  assert.strictEqual(named.B.h, '111110');
  assert.strictEqual(named.B.streak, 0);
  assert.strictEqual(C.faOf(named, 'B'), 1);
  // By a tap on its photo, B was not named: its record as it was, no false alarm.
  assert.deepStrictEqual(found.B, base().B);
  assert.strictEqual(C.faOf(found, 'B'), 0);
  assert.strictEqual(C.faOf(found, 'C'), 0);
  // A naming question's false alarms are unchanged: E's rate reads its naming offers only (1 of 2), not the tiles.
  assert.strictEqual(C.faOf(found, 'E'), 0.5);
  assert.strictEqual(C.faOf(named, 'E'), 0.5);
  // Two devices of one account: fo and fc add up with off and conf (core.js mergeProgress: R + P - B), so the false-alarm
  // rates read after the merge are the scan's.
  const m = C.mergeProgress({A: base().A}, {A: found.A}, {A: found.A});
  assert.deepStrictEqual([m.A.off, m.A.conf, m.A.fo, m.A.fc], [{E: 2, B: 2, C: 2, D: 2}, {E: 1, B: 2}, {B: 2, C: 2, D: 2}, {B: 2}]);
  for (const n of 'BCD') assert.strictEqual(C.faOf(m, n), 0);
  assert.strictEqual(C.faOf(m, 'E'), 0.5);
});

test('the replay: a wrong Find the X leaves the exam and the learned mark of the unit tapped; by name it ends them', () => {
  const GEN = Object.fromEntries('ABCD'.split('').map(n => [n, {look: [], fam: n}]));
  const t0 = Date.UTC(2026, 10, 20);
  const row = (i, m, g = 'A', a = 'B') =>
    C.logRow(
      {
        id: 'a' + i,
        t: new Date(t0 + i * 60e3).toISOString(),
        g,
        a,
        ok: g === a ? 1 : 0,
        m,
        ph: g.toLowerCase() + '1',
        ch: 'A B C D',
        e: 0.5,
        th: 0,
        nw: 0,
        sc: {d: 0.2, m: 0}
      },
      'me'
    );
  // B answered right once (the log has it), then a wrong answer on A that gives B: a Find the X tap, or B named.
  const log = m => [row(1, 'quiz', 'B', 'B'), row(2, m)];
  const found = C.replayProgress(log('quiz|f'), {gen: GEN}).me.P,
    named = C.replayProgress(log('quiz'), {gen: GEN}).me.P,
    alone = C.replayProgress([row(2, 'quiz|f')], {gen: GEN}).me.P;
  assert.ok(!alone.B, 'a Find the X makes no record for the unit tapped');
  assert.deepStrictEqual([found.B.h, found.B.streak, found.B.lx, found.B.lm], ['1', 1, undefined, undefined], 'B untouched');
  assert.ok(named.B.lx && named.B.lm && named.B.h === '10' && named.B.streak === 0, 'by name: rule L2 on B');
  assert.deepStrictEqual([found.A.ko, found.A.lx], [named.A.ko, named.A.lx], 'A: the same miss');
  assert.deepStrictEqual(found.A.fc, {B: 1});
  // The device's copy: B learned before, or in its exam. A replay keeps them after a wrong Find the X tap, not by name.
  const mark = {B: {ok: 1, ko: 0, h: '1', mx: t0 - 1, ds: 0.9, dp: [0]}},
    exam = {B: {ok: 1, ko: 0, h: '1', ex: {k: 2, v: [], ts: t0 - 5}, ds: 0.9, dp: [0]}};
  assert.strictEqual(C.replayedOf({P: found}, mark, 9).B.mx, mark.B.mx, 'the learned mark stays');
  assert.ok(!C.replayedOf({P: named}, mark, 9).B.mx, 'by name, a miss under the keep rule takes it');
  assert.deepStrictEqual(C.replayedOf({P: found}, exam, 9).B.ex, exam.B.ex, 'the exam goes on');
  assert.ok(!C.replayedOf({P: named}, exam, 9).B.ex, 'by name, the exam in course ends');
});

test('the tiles: the fish data holds families with tiles enough for the format to come up', () => {
  const gm = C.treeGameRead(JSON.parse(read('fish-game.json'))),
    byFam = {};
  const F = JSON.parse(read('fish.json')),
    famOf = new Map();
  (F.families || []).forEach(f => f.species.forEach(id => famOf.set(id, f.id)));
  Object.values(gm.photos).forEach(L =>
    L.forEach(p => {
      if (p.xc && famOf.get(p.sp)) byFam[famOf.get(p.sp)] = (byFam[famOf.get(p.sp)] || 0) + 1;
    })
  );
  assert.ok(Object.keys(byFam).length >= 4, `families with a tile: ${Object.keys(byFam).length}`);
  // Every tile's square: four numbers (fractions of the original; past its edge where the photo's blurred copy fills it).
  Object.values(gm.photos).forEach(L => L.filter(p => p.xc).forEach(p => assert.ok(p.xc.length === 4 && p.xc.every(Number.isFinite), p.f)));
});

test('the sea slug data (REE-66): the animal box and its tile on the photos, in genera enough for the format to come up', () => {
  const gm = C.treeGameRead(JSON.parse(read('seaslug-game.json'))),
    F = JSON.parse(read('seaslug.json')),
    genOf = new Map(F.species.map(s => [s.id, s.genus])),
    byGen = {};
  let boxed = 0,
    tiled = 0;
  Object.values(gm.photos).forEach(L =>
    L.forEach(p => {
      if (p.bb) boxed++;
      if (!p.xc) return;
      tiled++;
      // a tile is cut around a box (tools/seaslug_game.py): never one without
      assert.ok(p.bb, `a tile with no box: ${p.f}`);
      assert.ok(p.xc.length === 4 && p.xc.every(Number.isFinite), p.f);
      const g = genOf.get(p.sp);
      if (g) byGen[g] = (byGen[g] || 0) + 1;
    })
  );
  assert.ok(boxed >= 2000 && tiled >= 1900, `boxes ${boxed}, tiles ${tiled}`);
  // the game's units are the genera (core.js SUBJECTS seaslug unitRank): four with a tile at least, the question's four
  assert.ok(Object.keys(byGen).length >= 40, `genera with a tile: ${Object.keys(byGen).length}`);
});

test("the tile's address: its square and its rewrite count, so a corrected tile is a new file for the caches", () => {
  const ctx = {AWAY: false, photoUrl: u => 'R2/' + u, img: (p, s) => `img:${p.f}:${s}`};
  vm.createContext(ctx);
  vm.runInContext(cut(app, 'const tileSrc = p =>', ';\n', {through: 1, file: 'app.js'}) + 'this.tileSrc = tileSrc;', ctx);
  const p = {f: 'fa', xc: [0.1, 0.2, 0.9, 1.1]};
  assert.strictEqual(ctx.tileSrc(p), 'R2/img/fa-x.webp?x=0.1_0.2_0.9_1.1');
  assert.strictEqual(ctx.tileSrc({...p, iv: 2}), 'R2/img/fa-x.webp?x=0.1_0.2_0.9_1.1.2');
  assert.notStrictEqual(ctx.tileSrc({...p, iv: 3}), ctx.tileSrc({...p, iv: 2}), 'a rotation corrected (iv bumped, xc the same)');
  // No tile, a candidate not downloaded yet, or R2 failed: the 480 px photo.
  assert.strictEqual(ctx.tileSrc({f: 'fb'}), 'img:fb:s');
  assert.strictEqual(ctx.tileSrc({...p, r: 1}), 'img:fa:s');
  ctx.AWAY = true;
  assert.strictEqual(ctx.tileSrc(p), 'img:fa:s');
  // That photo shown whole in its square, never centre-cropped (app.css).
  assert.match(read('app.css'), /\.fxt img:not\(\[src\*='-x\.webp'\]\) \{\n {2}object-fit: contain;/);
});

test("the preload: a Find the X fetches its four tiles, never its question's photo at 480 px or full size", () => {
  const ctx = {
    AWAY: false,
    SUBJ: {remote: false},
    ownPhoto: () => true,
    cover: () => null,
    GX: () => ({}),
    img: (p, s) => `img:${p.f}:${s}`,
    qsrc: (p, n) => `full:${p.f}:${n}`,
    photoUrl: u => 'R2/' + u
  };
  vm.createContext(ctx);
  vm.runInContext(
    [
      cut(app, 'const tileSrc = p =>', ';\n', {through: 1, file: 'app.js'}),
      cut(quiz, 'const pfUrls = q => {', '\n};\n', {through: 1, file: 'quiz.js'}),
      'this.pfUrls = pfUrls;'
    ].join('\n'),
    ctx
  );
  const q = planner({P: 1, seed: 5}).plan('A'),
    set = q[4],
    urls = ctx.pfUrls(q),
    own = set.shown[0].f;
  // The four tiles, in the order of the choices, and nothing else.
  assert.strictEqual(JSON.stringify(urls), JSON.stringify(set.find.map(x => `R2/img/${x.p.f}-x.webp?x=${x.p.xc.join('_')}`)));
  assert.ok(!urls.some(u => u.startsWith(`img:${own}:`) || u.startsWith(`full:${own}:`)), `no 480 px or full-size photo: ${urls}`);
  // R2 failed (or a tile not made yet): still the four photos, their 480 px files (tileSrc's fallback).
  ctx.AWAY = true;
  assert.strictEqual(JSON.stringify(ctx.pfUrls(q)), JSON.stringify(set.find.map(x => `img:${x.p.f}:s`)));
  ctx.AWAY = false;
  // Any other question: its photos at 480 px then full size, then the views shown after the answer.
  const plainQ = ['quiz', 'B', ['B', 'C', 'D'], 'Which B?', {shown: [{f: 'b1'}], reveal: [{f: 'b2'}]}];
  assert.strictEqual(JSON.stringify(ctx.pfUrls(plainQ)), JSON.stringify(['img:b1:s', 'full:b1:1', 'img:b2:s', 'full:b2:2']));
});
