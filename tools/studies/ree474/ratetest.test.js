require('../../../tests/slot.js').testGuard();
// The real-log test's tool on made-up answers (ratetest.js; docs/reviews/2026-12-22-learning-rate-test.md sections 4.5 and
// 9): a prediction never reads an answer at or after it, a fit that saw the player is refused, the control is the same
// whatever a rate's covariance would be, and the declared rules give the declared words.
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path');
const T = require('./ratetest.js'),
  H = require('./rehearse.js'),
  SD = require('../../sheetdata/extract.js'),
  P6 = require('../ree395/rewrite-pr6/prep.js');
const REPO = path.join(__dirname, '..', '..', '..'),
  C = require(path.join(REPO, 'core.js'));
const wire = x => JSON.parse(JSON.stringify(x));

// Made-up answers through the real extract and prep, then fits written by hand (the real ones need numpy and scipy).
function made(scale = 0.12) {
  const B = {a: new Map(), bo: new Map(), rw: new Map(), y: new Map(), ab: new Map()};
  H.rowsOf({coral: [0.3, 0.1], fish: [0.1, 0.1]}, 9, scale).forEach((r, i) => {
    B.a.set(i + 2, [r.name]);
    B.bo.set(i + 2, [r.at, ...r.bo]);
    B.rw.set(i + 2, r.rw);
  });
  const rd = f => JSON.parse(require('fs').readFileSync(path.join(REPO, f), 'utf8')),
    S = {C, rd, idRowsIn: require(path.join(REPO, 'idin.js')).idRowsIn};
  return P6.rowsOf(SD.blocks(SD.extract(B).X), S).rows;
}
function fitsFor(rows, p) {
  const one = (s, rate) => ({
      c: 1,
      sd: {player: 0.8, pu: 0.4, fmt: 0.2, unit: 0.6, photo: 0.3},
      nodes: {fmt: {k4: [0.1, 0.01]}, unit: {}, photo: {}},
      players: [...new Set(rows.filter(x => x.s === s && x.p !== p).map(x => x.p))],
      rate
    }),
    arm = (a, b) => ({coral: one('coral', a), fish: one('fish', b)});
  return {
    test: {coral: [p], fish: [p]},
    answers: {},
    people: [p],
    kinds: {},
    fits: {[p]: {control: arm(null, null), shared: arm([0.2, 0.1], [0.2, 0.1]), subject: arm([0.3, 0.1], [0.1, 0.01])}}
  };
}

test('frozen predictions: an answer changed moves no prediction at or before it, in any arm, and the later ones follow', () => {
  const rows = made(),
    F = fitsFor(rows, 'P1'),
    mine = rows.filter(x => x.p === 'P1' && x.s === 'coral').sort((a, b) => a.row[1] - b.row[1]),
    cut = mine[Math.floor(mine.length / 2)],
    fold = R => T.foldOf(T.contexts(R, {}), F, 'P1').s.coral.rows,
    before = fold(rows),
    other = wire(rows).map(x => {
      if (x.r !== cut.r) return x;
      const ok = x.y ? 0 : 1;
      x.y = ok;
      x.row[4] = ok;
      x.row[3] = ok ? x.row[2] : x.row[10].split(' ')[1] || '';
      return x;
    }),
    after = fold(other);
  assert.strictEqual(before.length, after.length);
  let moved = 0;
  before.forEach((x, i) => {
    if (x[0] <= cut.r) assert.deepStrictEqual(after[i][5], x[5], 'row ' + x[0]);
    else T.ALL.forEach((_, a) => (moved += after[i][5][a] !== x[5][a]));
  });
  assert.ok(moved > mine.length, 'the answers after it are read');
  assert.ok(before.every(x => x[5].length === 4 && x[5].every(e => e > 0 && e < 1)));
});

test('a fit that read the player is refused', () => {
  const rows = made(0.03),
    F = fitsFor(rows, 'P1');
  F.fits.P1.shared.fish.players.push('P1');
  assert.throws(() => T.foldOf(T.contexts(rows, {}), F, 'P1'), /read the player/);
});

test('the arms: the control has a rate of 0 and the same update, a small spread is one pooled rate, live has neither', () => {
  const X = {p: {root: [1, 0], unit: [1, 0]}, sc: {k: 1.1}};
  assert.deepStrictEqual([T.withRate(null)(X).cov, T.withRate(null)(X).p.rate], [1, [0, 0]]);
  assert.deepStrictEqual(T.withRate([0.2, 0.1])(X).p.rate, [0.22, 0.11], "on the pooled side's scale");
  assert.deepStrictEqual(T.withRate([0.2, 0.02])(X).p.rate, [0.22, 0]);
});

// ---- The rules of sections 4.3 and 9.3 on made-up losses.
const losses = (n, f) => Array.from({length: n}, (_, i) => f(i));
const words = L => {
  const tests = T.holm(
      [
        ['shared', 'control'],
        ['subject', 'control'],
        ['subject', 'shared']
      ].map(c => T.contrast(L, c))
    ),
    beside = [
      ['shared', 'live'],
      ['subject', 'live'],
      ['control', 'live']
    ].map(c => T.contrast(L, c));
  return T.outcomeOf(tests, beside);
};
test('the outcomes: both conditions for "helps"; a better control under live is not enough, nor a gain over live alone', () => {
  const j = i => 0.0001 * (i % 3);
  assert.deepStrictEqual(words(losses(12, i => ({control: 0.5, shared: 0.49 + j(i), subject: 0.491 + j(i), live: 0.5}))), {outcome: 'helps', arms: ['shared', 'subject']});
  assert.strictEqual(words(losses(12, i => ({control: 0.5, shared: 0.49 + j(i), subject: 0.491 + j(i), live: 0.48}))).outcome, 'not shown', 'worse than the live control');
  assert.strictEqual(words(losses(12, i => ({control: 0.5, shared: 0.5 + (i % 2 ? 1 : -1) * 0.001, subject: 0.5, live: 0.52}))).outcome, 'not shown', 'a gain over live alone');
  assert.ok(T.lowPair([0.00006, 0.0002]) && T.lowPair([0.000125, 0.0001]) && !T.lowPair([0.000125, 0.000206]));
});

for (const [name, file] of [
  ['the record', T.RECORD],
  ["the first run's", T.FIRST]
])
  test(`${name} gives its figures and its words again`, {skip: !require('fs').existsSync(file)}, () => assert.deepStrictEqual(T.check(file), []));

test('the corals keep their growth forms in the computed guess, as the served model has them', () => {
  const rows = made(0.03),
    u = T.contexts(rows, {}).coral.u,
    served = new Function(require('fs').readFileSync(path.join(REPO, 'tools/sync/src/staterefit.gs'), 'utf8').replace('\nconst STATE_REFIT_ = ', '\nreturn '))().coral.gs.u;
  const known = Object.keys(u).filter(n => served['coral:genus:' + n]);
  assert.ok(known.length > 5);
  known.forEach(n => assert.deepStrictEqual([...u[n][1]].sort(), [...served['coral:genus:' + n][1]].sort(), n));
});
