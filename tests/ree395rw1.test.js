require('./slot.js').testGuard();
// REE-395 rewrite PR 1's readings (tools/studies/ree395/rewrite-pr1/readings.js): the computed guess, the wrong-name
// shares, the shrinkage and the per-player odds, on synthetic inputs. No sheet is read (rule D1).
const test = require('node:test');
const assert = require('node:assert');
const {keptDist, guessFrom, wrongShares, ebShrink, mhOdds} = require('../tools/studies/ree395/rewrite-pr1/readings.js');

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test('the computed guess is 1/k when no wrong name can be ruled out and 1 when all can', () => {
  near(guessFrom([1, 1, 1]), 0.25);
  near(guessFrom([0, 0, 0]), 1);
  near(guessFrom([1]), 0.5);
  // S5's illustration: one look-alike kept, two far names kept 5 times in 100
  near(guessFrom([1, 0.05, 0.05]), 0.95 * 0.95 * 0.5 + 2 * 0.05 * 0.95 * (1 / 3) + 0.05 * 0.05 * 0.25);
  const d = keptDist([0.5, 0.5]);
  near(d[0], 0.25);
  near(d[1], 0.5);
  near(d[2], 0.25);
});

test('the wrong-name shares follow the chance each name is kept, and are uniform when none is', () => {
  const s = wrongShares([1, 0.1, 0.1]);
  near(
    s.reduce((a, b) => a + b, 0),
    1
  );
  assert.ok(s[0] > 0.8);
  near(s[1], s[2]);
  assert.deepStrictEqual(wrongShares([0, 0, 0]), [1 / 3, 1 / 3, 1 / 3]);
  const e = wrongShares([1, 1, 1]);
  e.forEach(x => near(x, 1 / 3));
});

test('shrinkage pulls noisy estimates to the mean and finds no spread in pure noise', () => {
  const eb = ebShrink([1, -1, 0.5, -0.5], [4, 4, 4, 4]);
  near(eb.tau2, 0);
  eb.post.forEach(p => near(p.m, 0));
  const eb2 = ebShrink([2, -2, 2, -2], [0.1, 0.1, 0.1, 0.1]);
  assert.ok(eb2.tau2 > 3);
  assert.ok(eb2.post[0].m > 1.8 && eb2.post[0].m < 2);
});

test('the Mantel-Haenszel odds pool players without letting one player stand for all', () => {
  // two players, each missing the species twice as often in odds as the unit's others
  near(
    mhOdds([
      [2, 8, 1, 8],
      [4, 4, 2, 4]
    ]),
    ((2 * 8) / 19 + (4 * 4) / 14) / ((8 * 1) / 19 + (4 * 2) / 14)
  );
  assert.strictEqual(mhOdds([[0, 5, 0, 5]]), null);
});
