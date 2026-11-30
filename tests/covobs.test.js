require('./slot.js').testGuard();
// Coverage's shared columns, Obs. Dauin, Own and Gap (REE-361; rule S1: every subject, one engine). The usable observations
// the app holds (autosort.js covObs), the gap once the sure adds are in, computed with the auto-sort's own filters and caps
// (autosort.js autoTake and cellRoom for the corals, through admin.js autoPlan and viewRoom, which autoRun uses too;
// treeRun for the tree subjects, through treeAfter), and the parity: every subject's Coverage page draws the three columns
// from the one renderer (admin.js `// cov extra` block) and its help says what they count. Fixtures only, no network.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block.js');
const AS = require('../autosort.js'),
  {SUBJECTS} = require('../core.js');

const ROOT = path.join(__dirname, '..'),
  ADMIN = fs.readFileSync(path.join(ROOT, 'admin.js'), 'utf8'),
  fn = name => block(ADMIN, `\nfunction ${name}(`, '\n}\n', {through: true, file: 'admin.js'}),
  plain = x => JSON.parse(JSON.stringify(x));

// ---- the usable observations: covObs ----

test('covObs: one observation once, near Dauin by loc, his by own, his photos in play apart', () => {
  const held = [
      {f: 'a1', o: 'A', loc: 'dauin', own: true},
      {f: 'a2', o: 'A', loc: 'dauin', own: true}, // a second photo of observation A
      {f: 'b', o: 'B', loc: 'ph'},
      {f: 'imr-1'} // a lecture photo: no observation, no place
    ],
    wait = [
      {f: 'c', o: 'C', loc: 'dauin'},
      {f: 'a3', o: 'A', loc: 'dauin', own: true} // a candidate of an observation already held
    ];
  assert.deepStrictEqual(AS.covObs(held, wait), {dauin: 2, own: 1, ownIn: 2});
  // a coral genus: every photo of its page held, its game pool apart for his photos in play
  assert.deepStrictEqual(AS.covObs(held, wait, [held[0]]), {dauin: 2, own: 1, ownIn: 1});
  assert.deepStrictEqual(AS.covObs(null, null), {dauin: 0, own: 0, ownIn: 0});
});

// ---- the corals' after-gap: autoTake, cellRoom ----

const best = (v = 'wide', more = {}) => ({k: 'best', v, q: 2, fm: 'B', ...more});
const take = (p, x = null, done = false, views = ['wide', 'medium', 'macro'], checks = false) =>
  AS.autoTake(p, x, done, views, v => v, checks);

test('autoTake: the auto-sort filters, a waiting Check taken only with checks', () => {
  assert.deepStrictEqual(take({f: 'p', j: best()}), {keep: 'add', view: 'wide', quality: 2, form: 'B', crop: null});
  assert.strictEqual(take({f: 'p', j: best(), from: 'Other'}), null, 'sent here from another genus');
  assert.strictEqual(take({f: 'p'}), null, 'not judged');
  assert.strictEqual(take({f: 'p', j: best(), mf: 'soft'}), null, 'stopped by the metrics');
  assert.strictEqual(take({f: 'p', j: best()}, null, true), null, 'decided by the admin');
  assert.strictEqual(take({f: 'p', j: best('macro')}, null, false, ['wide', 'medium']), null, 'a view its genus does not take');
  const check = {d: {check: true}},
    undone = {d: {check: true, undone: true}},
    applied = {d: {kind: 'a'}};
  assert.strictEqual(take({f: 'p', j: best()}, check), null, 'autoRun: a logged photo is not planned again');
  assert.strictEqual(take({f: 'p', j: best()}, check, false, undefined, true).keep, 'add', 'the Gap column: a waiting Check counts');
  assert.strictEqual(take({f: 'p', j: best()}, undone, false, undefined, true), null, 'an undone decision never comes back');
  assert.strictEqual(take({f: 'p', j: best()}, applied, false, undefined, true), null, 'an applied decision is already in');
  // the cell it goes to is the genus's (cellView: a 2-level genus's Close-up is its Colony)
  assert.strictEqual(AS.autoTake({f: 'p', j: best('medium')}, null, false, ['wide', 'macro'], () => 'wide').view, 'wide');
});

test('cellRoom: a colony once, several corals take no room, nothing past the cap', () => {
  const R = AS.cellRoom(
    (n, v) => (n === 'G' && v === 'wide' ? ['o1', 'o2'] : []),
    () => 3
  );
  assert.strictEqual(R.after('G', 'wide'), 2);
  assert.strictEqual(R.fits('G', 'wide', {f: 'x', o: 'o1'}), true, 'a photo of a colony already in');
  assert.strictEqual(R.after('G', 'wide'), 2, 'adds no colony');
  assert.strictEqual(R.fits('G', 'wide', {f: 'm', o: 'o9', multi: true}), true, 'several corals: never in the games');
  assert.strictEqual(R.after('G', 'wide'), 2, 'takes no room');
  assert.strictEqual(R.fits('G', 'wide', {f: 'y', o: 'o3'}), true);
  assert.strictEqual(R.fits('G', 'wide', {f: 'z', o: 'o4'}), false, 'the cell is full');
  assert.strictEqual(R.after('G', 'wide'), 3);
  assert.strictEqual(R.after('G', 'macro'), 0);
});

test('the Gap column and autoRun share one plan and one room (no second copy)', () => {
  const plan = fn('autoPlan'),
    run = fn('autoRun'),
    after = fn('covAfter');
  assert.match(plan, /autoTake\(p, idx\[p\.f\],[^\n]*checks\);/, 'autoPlan takes through autoTake');
  assert.match(run, /autoPlan\(\)/, 'autoRun plans with autoPlan, no Check counted');
  assert.match(run, /viewRoom\(\)/, 'autoRun fills the cells through viewRoom');
  assert.doesNotMatch(run, /autoSure\(|room\[k\]|capOf\(/, 'autoRun keeps no filter or room of its own');
  assert.match(after, /autoPlan\(true\)/, 'the Gap column: the same plan, a waiting Check counted');
  assert.match(after, /viewRoom\(\)/, 'the Gap column: the same room and cap');
  assert.match(ADMIN, /const viewRoom = \(\) => cellRoom\(\(n, v\) => covOf\(n, v\)\.L\.map\(q => q\.o \|\| q\.f\), capOf\);/);
});

test('the corals: the gap after the sure adds, run on autoPlan, viewRoom and covX', () => {
  // A game genus G (cap 3 in this fixture) with 1 colony in Colony and none in Corallites; a Key-only genus K.
  const have = {'G|wide': ['o1'], 'G|macro': [], 'K|wide': ['k1', 'k2', 'k3', 'k4', 'k5', 'k6'], 'K|medium': []},
    j = best,
    cand = {
      G: [
        {f: 'g1', o: 'n1', j: j('wide'), loc: 'dauin'},
        {f: 'g2', o: 'n2', j: j('wide'), loc: 'dauin'},
        {f: 'g3', o: 'n3', j: j('wide')}, // the cap stops it
        {f: 'g4', o: 'n4', j: j('macro')}, // a Check waiting
        {f: 'g5', o: 'n5', j: j('macro')}, // rejected by the admin
        {f: 'g6', o: 'n6', j: {k: 'alt', v: 'macro', q: 2, fm: 'B'}} // not sure: his
      ],
      K: [{f: 'k7', o: 'k7', j: j('wide')}] // a full Key-only cell
    },
    ctx = vm.createContext({
      DATA: {gen: {G: {}, K: {}}},
      DRAFT: {genera: {}},
      SUG: {cand: {}},
      MEMO: {},
      COV: [1, 3, 5, 8],
      CAP: {sheet: 6},
      isGame: n => n === 'G',
      capOf: n => (n === 'G' ? 3 : 6),
      capViews: n => (n === 'G' ? [['wide'], ['macro']] : [['wide'], ['medium']]),
      covViews: n => (n === 'G' ? [['wide'], ['macro']] : [['wide'], ['medium']]),
      covOf: (n, v) => ({obs: new Set(have[n + '|' + v]).size, L: have[n + '|' + v].map(o => ({f: o, o}))}),
      covLvl: c => [1, 3, 5, 8].filter(k => c.obs >= k).length,
      label: (n, v) => v,
      cands: n => cand[n],
      photos: () => [],
      hidden: () => false,
      pending: n => cand[n],
      gamePool: () => [],
      rejected: f => f === 'g5',
      entry: () => ({}),
      cellView: (n, p) => p.vg,
      aIdx: () => ({g4: {d: {check: true}}}),
      ...AS
    });
  vm.runInContext(
    [
      fn('autoPlan'),
      ADMIN.match(/\nconst viewRoom = [^\n]+\n/)[0],
      fn('covAfter'),
      fn('covX'),
      'this.covX = covX; this.covAfter = covAfter;'
    ].join('\n'),
    ctx
  );
  const A = ctx.covAfter();
  assert.strictEqual(A('G', 'wide'), 3, 'Colony: o1 and two sure adds, then the cap');
  assert.strictEqual(A('G', 'macro'), 1, 'Corallites: the waiting Check counts, the rejected and the unsure do not');
  const G = plain(ctx.covX('G'));
  // the target of a game genus is COV's top level (8): now 7 + 8, after 5 + 7
  assert.deepStrictEqual([G.now, G.gap], [15, 12]);
  assert.strictEqual(G.why, 'wide 5 · macro 7');
  assert.strictEqual(G.lvl, 1, 'coloured by its thinnest view after the adds, as a view cell');
  assert.strictEqual(G.dauin, 2, 'its candidates waiting near Dauin');
  const K = plain(ctx.covX('K'));
  assert.deepStrictEqual([K.now, K.gap], [6, 6], 'a Key-only genus: short of its cap (6) in each view it takes; a full cell takes no add');
});

// ---- the tree subjects' after-gap: treeAfter on treeRun ----

test('treeAfter: the observations in play plus treeRun adds, its target the cap, a waiting Check counted', () => {
  // s1: target 4, one observation in play (the admin's add z); the run fills it easiest first: d (a Check waiting, ease 5),
  // then a and b; c finds the species at its target.
  const sure = {k: 'best', e: 4, jt: 'p1g1sso'},
    cands = {
      s1: [
        {f: 'z', o: 'Z'},
        {f: 'a', o: 'A'},
        {f: 'b', o: 'B'},
        {f: 'c', o: 'C'},
        {f: 'd', o: 'D'}
      ],
      s2: [{f: 'e', o: 'E'}]
    },
    sug = {a: sure, b: sure, c: sure, d: {...sure, e: 5}, e: {k: 'best', e: 5, jt: 'p1g1ssx'}}, // e: not clear, set aside
    species = {s1: {tgt: 4}, s2: {tgt: 2}},
    F = {add: {z: 's1'}, auto: {'2026-11-29': {d: '?a'}}},
    play = {s1: [{f: 'z', o: 'Z'}], s2: []};
  assert.deepStrictEqual(AS.treeAfter(cands, sug, species, F, play, '2026-11-30'), {s1: 4, s2: 0});
  // the run's own adds without the Checks (autoRun's path): the Check is not one of them
  const run = AS.treeRun(cands, sug, species, F, '2026-11-30').F;
  assert.strictEqual((run.add || {}).d, undefined);
  // with checks, the run never draws a Check, and the draft it returns is never the admin's (treeAfter drops it)
  const all = AS.treeRun(cands, sug, species, F, '2026-11-30', true, null, true);
  assert.strictEqual(all.F.add.d, 's1');
  assert.strictEqual(all.F.add.c, undefined, 'past the target');
  assert.ok(!Object.values(all.F.auto['2026-11-30']).some(c => c[0] === '?'), 'no Check drawn');
  assert.deepStrictEqual(F, {add: {z: 's1'}, auto: {'2026-11-29': {d: '?a'}}}, 'the draft is left as it was');
});

test("treeCov: every row carries the usable observations, a genus or family adding up its species'", () => {
  const U = [{id: 'f:F', name: 'F', species: ['s1', 's2'], genera: [{id: 'g:G', name: 'G', species: ['s1', 's2']}], phase: []}],
    play = {s1: [{f: 'a', o: 'A', loc: 'dauin', own: true}], s2: [{f: 'b', o: 'B', loc: 'ph'}]},
    cand = {s1: [{f: 'c', o: 'C', loc: 'dauin'}], s2: [{f: 'd', o: 'D', loc: 'dauin', own: true}]},
    species = {s1: {name: 'S one'}, s2: {name: 'S two'}},
    C = AS.treeCov(U, play, species, cand, {seen: {d: 1}});
  const pick = r => ({dauin: r.dauin, own: r.own, ownIn: r.ownIn});
  assert.deepStrictEqual(C.sp.map(pick), [
    {dauin: 2, own: 1, ownIn: 1},
    {dauin: 0, own: 0, ownIn: 0} // its candidate is rejected: not usable
  ]);
  assert.deepStrictEqual(pick(C.gen[0]), {dauin: 2, own: 1, ownIn: 1});
  assert.deepStrictEqual(pick(C.fam[0]), {dauin: 2, own: 1, ownIn: 1});
});

// ---- the shared renderer and the parity ----

const xctx = () => {
  const c = vm.createContext({esc: s => String(s)});
  vm.runInContext(
    block(ADMIN, '// cov extra: begin', '// cov extra: end', {file: 'admin.js'}) + '\nthis.XCOV = XCOV; this.xTh = xTh; this.xTd = xTd;',
    c
  );
  return c;
};

test('the shared renderer: three sortable headers, three cells', () => {
  const c = xctx(),
    th = c.xTh({col: 'gap', dir: 'desc'}),
    td = c.xTd({dauin: 4, own: 2, ownIn: 3, gap: 5, now: 7, lvl: 2, why: 'wide 5'});
  assert.deepStrictEqual(
    [...th.matchAll(/data-cs="(\w+)"/g)].map(m => m[1]),
    ['dauin', 'own', 'gap']
  );
  assert.match(th, /data-cs="gap"[^>]*>Gap ▼/);
  assert.strictEqual((td.match(/<td/g) || []).length, 3);
  assert.match(td, />4<\/td>/);
  assert.match(td, />2<small>3<\/small><\/td>/);
  assert.match(td, /class="cov-c cov-2"[^>]*><b>5<\/b><small>7<\/small>/);
  assert.doesNotMatch(c.xTd({dauin: 0, own: 0, ownIn: 0, gap: 0, now: 0, lvl: 4, why: ''}), /<small>/);
});

test('the shared columns sort as a view column does, first click in their own direction', () => {
  const c = vm.createContext({esc: s => String(s), VIEWS: [['wide'], ['medium'], ['macro']], render: () => {}});
  const src =
    block(ADMIN, '// cov extra: begin', '// cov extra: end', {file: 'admin.js'}) +
    block(ADMIN, 'const colSort = ', '\nconst colTh', {file: 'admin.js'}) +
    block(ADMIN, 'const bindCol = ', '\nlet COVS', {file: 'admin.js'});
  const btn = {dataset: {cs: 'gap'}};
  c.$v = {querySelectorAll: () => [btn]};
  vm.runInContext(src + '\nthis.colSort = colSort; this.bindCol = bindCol;', c);
  const st = {col: '', dir: 'asc'};
  c.bindCol(st, () => {});
  btn.onclick();
  assert.deepStrictEqual(plain(st), {col: 'gap', dir: 'desc'}, 'the largest gap first');
  const R = [
    {i: 0, x: {gap: 1}},
    {i: 1, x: {gap: 9}},
    {i: 2, x: {gap: 4}}
  ];
  c.colSort(st, R);
  assert.deepStrictEqual(
    R.map(r => r.i),
    [1, 2, 0]
  );
  btn.onclick();
  assert.strictEqual(st.dir, 'asc', 'again: reversed');
});

test('parity (rule S1): every subject’s Coverage draws the shared columns, and its help says what they count', () => {
  // every subject's Coverage › Games builder (COV_BUILD, by data shape) and the corals' Sheets & ID Key view
  const shapes = new Set(SUBJECTS.map(S => (S.flat ? 'flat' : 'tree')));
  assert.deepStrictEqual([...shapes].sort(), ['flat', 'tree'], 'the subjects use both builders');
  const pages = {flat: ['covFlatPage', 'renderKcov'], tree: ['covTreePage']};
  [...shapes].forEach(k =>
    pages[k].forEach(name => {
      const src = fn(name);
      assert.match(src, /xTh\(/, `${name}: the shared headers`);
      assert.match(src, /xTd\(r\.x\)/, `${name}: the shared cells`);
      assert.match(src, /colSort\(/, `${name}: the shared sort`);
    })
  );
  assert.match(fn('covFlatPage'), /x: covX\(n\)/);
  assert.match(fn('renderKcov'), /x: covX\(n\)/);
  assert.match(fn('covTreePage'), /treeAfter\(/, 'the tree subjects: the gap through the auto-sort’s own run');
  // the help of each Coverage page ends with the same paragraph
  ['cov', 'kcov', 'fishcov'].forEach(k => assert.match(ADMIN, new RegExp(`\\n  ${k}: \`[^\\n]*\\$\\{XCOV_HELP\\}\`,\\n`), `${k} help`));
  assert.match(ADMIN, /const XCOV_HELP = `[^`]*usable observations the app holds/);
});
