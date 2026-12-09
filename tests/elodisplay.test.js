require('./slot.js').testGuard();
// REE-414, study A's tool (tools/studies/ree414/display.js; docs/reviews/2026-12-09-elo-display-fair-leaderboards.md):
// its statistics on small cases taken by hand, and its reading of the state on made-up devices answering the fish's real
// units under the real served model (tests/stm.stub.js). Made-up players only; nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const {rowsOf} = require('./stm.stub.js');
const D = require('../tools/studies/ree414/display.js');

const ROOT = path.join(__dirname, '..');

test('display.js: ranks, the rank correlation and the comparison of two orders, by hand', () => {
  assert.deepStrictEqual(D.ranks([10, 30, 20]), [3, 1, 2]);
  assert.deepStrictEqual(D.ranks([5, 5, 1]), [1.5, 1.5, 3], 'ties share the mean rank');
  assert.strictEqual(D.spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1);
  assert.strictEqual(D.spearman([1, 2, 3, 4], [4, 3, 2, 1]), -1);
  assert.strictEqual(D.spearman([1, 2], [2, 1]), null, 'under three devices: nothing');
  const L = [
      {a: 4, b: 4},
      {a: 3, b: 1},
      {a: 2, b: 2},
      {a: 1, b: 3}
    ],
    by = k => (x, y) => y[k] - x[k];
  // by a: 0 1 2 3; by b: 0 3 2 1: the pairs (1,2), (1,3) and (2,3) are swapped, the first stays, 1 and 3 move two places
  assert.deepStrictEqual(D.compare(L, by('a'), by('b')), {devices: 4, pairs: 6, swapped: 3, tau: 0, move: 2, sameFirst: true, top3: 2});
  assert.deepStrictEqual(D.compare(L, by('a'), by('a')), {devices: 4, pairs: 6, swapped: 0, tau: 1, move: 0, sameFirst: true, top3: 3});
  assert.deepStrictEqual(D.dist([1, 2, 3, 4, 5]), {n: 5, min: 1, q1: 2, med: 3, q3: 4, max: 5});
  assert.deepStrictEqual(D.dist([]), {n: 0});
});

test('display.js: the state read on made-up devices, aggregates only', () => {
  const S = C.subjectOf('fish'),
    raw = JSON.parse(fs.readFileSync(path.join(ROOT, S.replayed.file || 'fish.json'), 'utf8')),
    gen = S.replayed.gen(raw),
    pm = C.statePhotoMap([raw]),
    xs = [];
  // three made-up devices in the export's form (tools/studies/ree395/rewrite-pr6/prep.js), with each row's earlier
  // answers of the device in the subject (np) and on the unit (nu)
  [
    ['D1', 260, 0.85],
    ['D2', 220, 0.6],
    ['D3', 40, 0.7]
  ].forEach(([p, n, pr], i) => {
    const seen = {};
    rowsOf('fish', gen, pm, n, pr, 41 + i, p).forEach((row, j) => {
      row[6] = 'made-up-photo-' + (j % 60); // a photo shown: the replay hands such a row to its onAnswer
      xs.push({p, s: 'fish', zm: row[13], rk: row[18], row, np: j, nu: seen[row[2]] || 0});
      seen[row[2]] = (seen[row[2]] || 0) + 1;
    });
  });
  const o = D.subject('fish', xs, 20),
    families = Object.keys(gen).filter(k => k.startsWith('f:')).length;
  assert.strictEqual(o.rv, C.rvOf('fish'));
  assert.strictEqual(o.units, families, "the units of the rank the rows ask: the fish's families");
  assert.deepStrictEqual([o.devices, o.some, o.shown], [3, 3, 2]);
  // the gates: 200 answers for two devices, a conservative value for every one
  assert.strictEqual(o.gates.n200.devicesNow, 2);
  assert.deepStrictEqual([o.gates.n200.firstAt.min, o.gates.n200.firstAt.max], [200, 200]);
  assert.ok(o.gates.rel80.ever >= o.gates.rel90.ever, 'a lower bar is passed by at least as many');
  // the uncertainty falls with the answers, from the model's spread
  const at = n => o.along.find(a => a.n === n);
  assert.strictEqual(at(200).devices, 2);
  assert.strictEqual(at(25).devices, 3);
  assert.ok(at(25).lvSd.med < o.model.root_sd_points, 'under the root spread after 25 answers');
  assert.ok(at(200).lvSd.med < at(50).lvSd.med && at(50).lvSd.med < at(25).lvSd.med);
  assert.ok(at(200).rel.med > at(25).rel.med);
  // a unit never met reads 0: the level over the tree stays near the root, and the orders are of the same devices
  assert.ok(Math.abs(o.end.lvMinusRoot.med) < 30);
  Object.values(o.orders).forEach(x => {
    assert.strictEqual(x.some.devices, 3);
    assert.strictEqual(x.shown.devices, 2);
    assert.ok(x.some.swapped <= 3);
  });
  assert.strictEqual(o.orders.level_score.some.pairs, 3);
  assert.strictEqual(o.apart.some.pairs, 3);
  assert.ok(o.apart.some.tiers >= 1 && o.apart.some.tiers <= 3);
  assert.strictEqual(o.newcomers.devices, 1, 'one device under 200 answers');
  assert.strictEqual(o.newcomers.byLevel.length, 1);
  // the first meetings: an answer falls in one cell at most (a device's cell counts from 10 answers), fewer past the 50th
  const cells = m => Object.values(m).reduce((t, c) => t + c.answers, 0);
  assert.ok(cells(o.meetings.from0) > 0 && cells(o.meetings.from0) <= xs.length);
  assert.ok(cells(o.meetings.from50) <= cells(o.meetings.from0));
  assert.ok(!/D[0-9]/.test(JSON.stringify(o)), 'no device id in the report');
});
