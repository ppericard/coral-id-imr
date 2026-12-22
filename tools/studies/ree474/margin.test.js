require('../../../tests/slot.js').testGuard();
// The mechanics check's tool (margin.js; docs/reviews/2026-12-22-learning-rate-test.md section 3): its other updates are
// the app's when their covariance is dropped, the control has none to keep, and the bar reads as declared.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs');
const M = require('./margin.js'),
  K = require('./cases.js');
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg} ${a} vs ${b}`);
const cell = kind => M.cellsOf().find(c => c.s === 'coral' && c.drift === 'today' && c.open === 'broad' && c.kind === kind && c.judged);
const updates = (kind, make) => {
  const S = M.SUBJECTS.coral,
    rate = M.KINDS[kind](S.rate),
    q = M.DRIFTS.today,
    up = {app: M.engine(S, rate, q)};
  Object.entries(make).forEach(([k, f]) => (up[k] = f(S, rate, q)));
  M.player(cell(kind), M.rng(3), up, () => {}, 400);
  return Object.fromEntries(Object.entries(up).map(([k, f]) => [k, f.read()]));
};

test("without its covariance the tool's update is the app's, for each kind of player", () => {
  for (const kind of Object.keys(M.KINDS)) {
    const {app, tool} = updates(kind, {tool: (S, r, q) => M.oneFilter(S, r, q, false)});
    ['a', 'va', 'r', 'vr'].forEach(k => close(tool[k], app[k], 1e-5, kind + ' ' + k));
  }
});

test('with no rate to correct, keeping the covariance of the level and the rate changes nothing', () => {
  for (const kind of ['flat', 'common']) {
    const {one, tool} = updates(kind, {one: M.oneFilter, tool: (S, r, q) => M.oneFilter(S, r, q, false)});
    assert.deepStrictEqual(one, tool, kind);
    assert.strictEqual(one.c, 0);
  }
  const {one, full, app} = updates('own', {one: M.oneFilter, full: M.fullFilter});
  assert.ok(one.c < 0 && full.c < 0, 'a personal rate and the level pull against each other');
  assert.ok(one.vr > app.vr, 'and the rate is less sure than the app says');
});

test("the units' covariances with the level and the rate alone give the full update, with no drift", () => {
  const S = M.SUBJECTS.coral,
    c = M.cellsOf().find(x => x.s === 'coral' && x.drift === 'none' && x.kind === 'own');
  for (const rate of [S.rate, [0, 0]]) {
    const up = {app: M.engine(S, rate, [0, 0]), arrow: require('./repair.js').arrowFilter(S, rate, [0, 0]), full: M.fullFilter(S, rate, [0, 0])};
    M.player(c, M.rng(8), up, () => {}, 400);
    const [x, y] = [up.arrow.read(), up.full.read()];
    ['a', 'va', 'r', 'vr', 'c'].forEach(k => close(x[k], y[k], 1e-9, k));
  }
});

test("one answer against numerical integration: the averaged step is nearer than the served one, both exact as V goes to 0", {skip: M.COV ? false : M.NO_COV}, () => {
  const E = require('./step.js').errors(),
    worst = (k, q) => Math.max(...E.map(e => e[k][q]));
  for (const q of ['right', 'wrong', 'var']) {
    assert.ok(worst('averaged', q) < worst('served', q) / 2, `${q}: ${worst('averaged', q)} against ${worst('served', q)}`);
    for (const k of ['averaged', 'served']) assert.ok(E[0][k][q] < 5e-4, `${k} ${q} at V ${E[0].V}: ${E[0][k][q]}`);
  }
});

// On main's engine, which holds no covariance: nothing runs another update under the study's name.
test('without the covariances in core.js, what needs them stops and names the engine it ran on', {skip: M.COV}, () => {
  const S = M.SUBJECTS.coral;
  for (const f of [
    () => M.engine(S, S.rate, [0, 0], true),
    () => M.fullFilter(S, S.rate, [0, 0], true),
    () => K.full(K.CASES.family, S.rate, [0, 0]),
    () => K.app(K.CASES.family, S.rate, [0, 0], true),
    () => require('./step.js').averaged(0, 1, 0.25, 1),
    () => require('./ratetest.js').foldOf({}, {}, 'P1')
  ])
    assert.throws(f, /7d0ef327/);
  for (const args of [['margin.js', 'run', '--arrow'], ['cases.js', 'run'], ['step.js'], ['ratetest.js', 'run', 'a', 'b', '--report', 'c']]) {
    const r = require('child_process').spawnSync(process.execPath, [require('path').join(__dirname, args[0]), ...args.slice(1)], {encoding: 'utf8'});
    assert.strictEqual(r.status, 1, args.join(' '));
    assert.match(r.stderr, /^[a-z]+\.js.*7d0ef327.*\n$/, 'the message alone, no stack');
  }
});

test('the bar: the whole interval on one side, one failing band fails the check', () => {
  assert.deepStrictEqual([[89, 88, 89.9], [91, 90, 92], [90, 89, 91]].map(M.sideOf), ['fails', 'passes', 'cannot tell']);
  const of = (level, judged = true) => ({s: 's', judged, got: {app: Object.fromEntries(M.JUDGED.map(b => [b, {level}]))}});
  assert.strictEqual(M.verdictOf([of([95, 94, 96]), of([80, 79, 81], false)]).verdict, 'passes', 'a reading beside is no verdict');
  assert.strictEqual(M.verdictOf([of([95, 94, 96]), of([90, 89, 91])]).verdict, 'cannot tell');
  assert.strictEqual(M.verdictOf([of([90, 89, 91]), of([80, 79, 81])]).verdict, 'fails');
});

for (const [name, file] of Object.entries(M.RECORDS))
  test(`the record gives its verdict again: ${name}`, {skip: !fs.existsSync(file)}, () => assert.deepStrictEqual(M.check(file), []));
for (const [round, {file}] of Object.entries(K.ROUNDS))
  test(`the record of the cases gives its verdict again: round ${round}`, {skip: !fs.existsSync(file)}, () => assert.deepStrictEqual(K.check(round), []));

for (const round of Object.keys(K.ROUNDS))
  test(`the family cells read again give their verdicts again: round ${round}`, {skip: !fs.existsSync(K.again(round))}, () => assert.deepStrictEqual(K.check(round, true), []));

test("a made-up species holds its family's part from the family's first question on, as the app reads a question", () => {
  const C = require('../../../core.js'),
    k = K.CASES.family,
    kid = k.units.findIndex(u => u.from >= 0),
    top = k.units[kid].from,
    d = k.units.map((_, i) => 1 + i),
    m = {c: 0, p: {root: [1, 0], unit: [1, 0]}, b: []};
  for (const asked of [0, 3]) {
    const n = k.units.map((_, i) => (i === top ? asked : 0)),
      P = {[C.LEVEL]: {st: [0, 1]}, ...(asked ? {top: {ok: asked, st: [0, 1]}} : {})},
      units = C.stateParts({M: m, keys: {}}, P, 'kid', 'top', false).length - 1; // the level apart
    assert.strictEqual(units, asked ? 2 : 1, 'the parts the app reads');
    assert.strictEqual(K.truthOf(k, d, n, kid), d[kid] + (units === 2 ? d[top] : 0), 'the family asked ' + asked + ' times');
    assert.strictEqual(K.truthOf(k, d, n, top), d[top], 'a family starts from nothing');
  }
});

test("the app's update with its covariances is the full one where the note says it is exact: no drift, units asked one at a time", {skip: M.COV ? false : M.NO_COV}, () => {
  const S = M.SUBJECTS.coral,
    c = M.cellsOf().find(x => x.s === 'coral' && x.drift === 'none' && x.kind === 'own');
  for (const rate of [S.rate, [S.rate[0], 0], [0, 0]]) {
    const up = {app: M.engine(S, rate, [0, 0], true), full: M.fullFilter(S, rate, [0, 0], true)};
    M.player(c, M.rng(8), up, () => {}, 400);
    const [x, y] = [up.app.read(), up.full.read()];
    ['a', 'va', 'r', 'vr', 'c'].forEach(k => close(x[k], y[k], 2e-6, k));
  }
});

test('the two filters that keep every covariance are one where the cases hold nothing new', {skip: M.COV ? false : M.NO_COV}, () => {
  const S = M.SUBJECTS.fish,
    q = M.DRIFTS.today,
    c = M.cellsOf().find(x => x.s === 'fish' && x.drift === 'today' && x.kind === 'own'),
    plain = {s: 'fish', units: Array.from({length: S.units}, () => ({from: -1})), obs: 0},
    two = K.full(plain, S.rate, q);
  const up = {app: M.engine(S, S.rate, q), one: M.fullFilter(S, S.rate, q, true), two: {read: two.read, step: (u, L, b, ok) => two.step(u, L, b, ok, null, 0)}};
  M.player(c, M.rng(4), up, () => {}, 300);
  const [x, y] = [up.one.read(), up.two.read()];
  ['a', 'va', 'r', 'vr', 'c'].forEach(k => close(x[k], y[k], 1e-9, k));
});
