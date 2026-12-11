'use strict';
require('./slot.js').testGuard();
// Players › List › a journey (and a session's summary): the level after each answer with its 95% band, for every subject
// (admin-journey-pure.js jLevelGen: core.js replayProgress one answer at a time, going on from the state of the one before;
// REE-459). The curve is the state as the engine's replay holds it after each answer: its last point is the Elo the Journey's
// KPI reads (jStateLv), each point is the replay of the log up to that answer, and the band is the state's own
// variance. Made-up players on each subject's real content and served model (tests/stm.stub.js); nothing leaves this process
// (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  C = require('../core.js'),
  {
    jStateLv: read,
    jLevelGen,
    jLevelFill,
    jLevelCurve,
    jLevelBand,
    jLevelAxis,
    jLevelFound,
    JLEVEL_FOUND,
    jLevelClip
  } = require('../admin-journey-pure.js'),
  {STM, content, rowsOf, stOn} = require('./stm.stub.js');

const SUBJ = ['coral', 'fish', 'seaslug'];
// A player's rows and the replay's options for subject s, as the admin's full replay takes them (admin.js progOf).
const setup = (s, n, pr, seed) => {
  const {gen, pm} = content(s);
  return {rows: rowsOf(s, gen, pm, n, pr, seed), o: {gen, state: stOn(s, pm)}, sc: C.stateSc(STM[s])};
};
const same = (a, b, why) => {
  assert.strictEqual(a.lv, b.lv, why + ': level');
  assert.strictEqual(a.m, b.m, why + ': margin');
};

test('one point per answer, and the last is the Elo the KPI reads, on every subject', () => {
  SUBJ.forEach(s => {
    const {rows, o} = setup(s, 300, 0.75, 5),
      cur = jLevelCurve(rows, o, read),
      full = C.replayProgress(rows, o);
    assert.strictEqual(cur.lv.length, rows.length, s + ': one level per answer');
    assert.strictEqual(cur.m.length, rows.length, s + ': one margin per answer');
    assert.ok(
      cur.lv.every(v => typeof v === 'number' && isFinite(v)),
      s + ': a level at every scored answer'
    );
    const kpi = read({G: full.p.P});
    assert.ok(kpi && kpi.m > 0, s + ': the KPI has a level and a margin');
    same({lv: cur.lv[299], m: cur.m[299]}, kpi, s + ': the last point is the KPI');
  });
});

test('each point is the replay of the log up to that answer', () => {
  SUBJ.forEach(s => {
    const {rows, o} = setup(s, 120, 0.6, 9),
      cur = jLevelCurve(rows, o, read);
    [0, 1, 9, 40, 119].forEach(i => {
      const upTo = read({G: C.replayProgress(rows.slice(0, i + 1), o).p.P});
      same({lv: cur.lv[i], m: cur.m[i]}, upTo, `${s} after answer ${i + 1}`);
    });
  });
});

test('the band is the state variance: 1.96 times its root over the readers scale, and it narrows with the answers', () => {
  SUBJ.forEach(s => {
    const {rows, o, sc} = setup(s, 300, 0.7, 3),
      cur = jLevelCurve(rows, o, read),
      G = C.replayProgress(rows, o).p.P[C.LEVEL];
    assert.ok(Math.abs(cur.m[299] - (1.96 * Math.sqrt(G.st[1])) / sc[2]) < 1e-12, s + ': the margin from the variance');
    // how far it narrows in 300 answers follows the served process noise (its floor): by a third at least under the
    // refit of 2026-12-11, whose corals' noise is 0.004 (docs/reviews/2026-12-11-engine-refit.md section 3.3)
    assert.ok(cur.m[299] < (cur.m[0] * 2) / 3, `${s}: the band narrows (${cur.m[0]} then ${cur.m[299]})`);
    const B = jLevelBand(cur, lv => C.eloShow(lv, sc));
    B.y.forEach((y, i) => {
      assert.ok(B.lo[i] <= y && y <= B.hi[i], `${s} ${i}: the level is inside its band`);
      assert.strictEqual(B.y[i], C.eloShow(cur.lv[i], sc), s + ': the level as the Elo the page shows');
    });
    // the half width is the margin in Elo points, as the KPI's ± reads it (rounded)
    assert.ok(Math.abs((B.hi[299] - B.lo[299]) / 2 - C.ELO_SHOW.P * cur.m[299]) <= 1, s + ': the half width in points');
  });
});

test('learning shows as the level moving: a player who starts missing and ends right rises', () => {
  SUBJ.forEach(s => {
    const {gen, pm} = content(s),
      o = {gen, state: stOn(s, pm)},
      // 150 answers at 25% right, then 150 at 90%, on the same units, a day later (a player who learned)
      later = rowsOf(s, gen, pm, 150, 0.9, 5).map((r, i) => {
        const x = r.slice();
        x[1] += 864e5;
        x[C.LOG_RID] = 'b' + i;
        return x;
      }),
      rows = [...rowsOf(s, gen, pm, 150, 0.25, 4), ...later],
      cur = jLevelCurve(rows, o, read);
    assert.ok(cur.lv[299] > cur.lv[149] + 0.5, `${s}: the level rose from ${cur.lv[149]} to ${cur.lv[299]}`);
  });
});

test('a replay that skips an answer carries the last level: the same answer id twice, an answer before the reset', () => {
  SUBJ.forEach(s => {
    const {rows, o} = setup(s, 60, 0.7, 11),
      dup = [...rows.slice(0, 30), rows[10], ...rows.slice(30)],
      cur = jLevelCurve(dup, o, read);
    assert.strictEqual(cur.lv.length, 61, s);
    same({lv: cur.lv[30], m: cur.m[30]}, {lv: cur.lv[29], m: cur.m[29]}, s + ': the repeated answer moves nothing');
    same({lv: cur.lv[60], m: cur.m[60]}, read({G: C.replayProgress(dup, o).p.P}), s + ': and the whole is the full replay');
    // a reset at the 21st answer: the answers up to it are before the state
    const reset = {...o, since: {[rows[0][0]]: rows[20][1]}},
      after = jLevelCurve(rows, reset, read);
    assert.ok(
      after.lv.slice(0, 21).every(v => v === null),
      s + ': nothing before the reset'
    );
    assert.ok(
      after.lv.slice(21).every(v => typeof v === 'number'),
      s + ': a level after it'
    );
    same({lv: after.lv[59], m: after.m[59]}, read({G: C.replayProgress(rows, reset).p.P}), s + ': the reset replay');
  });
});

test("a session's curve goes on from the state before its first answer", () => {
  SUBJ.forEach(s => {
    const {rows, o} = setup(s, 100, 0.7, 6),
      A = C.replayProgress(rows.slice(0, 60), o),
      cur = jLevelCurve(rows.slice(60), {...o, start: A}, read),
      whole = jLevelCurve(rows, o, read);
    assert.strictEqual(cur.lv.length, 40);
    same({lv: cur.lv[0], m: cur.m[0]}, {lv: whole.lv[60], m: whole.m[60]}, s + ': the session starts where the log was');
    same({lv: cur.lv[39], m: cur.m[39]}, {lv: whole.lv[99], m: whole.m[99]}, s + ': and ends where it ends');
  });
});

test('the curve can be taken in slices: the same curve, the replay never held for long', () => {
  const {rows, o} = setup('coral', 80, 0.7, 2),
    g = jLevelGen(rows, o, read),
    got = {lv: [], m: []};
  let calls = 0;
  while (!jLevelFill(g, got, 0.001)) if (++calls > 1e6) assert.fail('never finishes');
  assert.deepStrictEqual(got, jLevelCurve(rows, o, read));
  assert.ok(calls >= 1, 'it took more than one slice');
});

test("the chart's scale holds the level and the band of the second half, and cuts the first answers' wide band", () => {
  const {rows, o, sc} = setup('fish', 200, 0.7, 8),
    cur = jLevelCurve(rows, o, read),
    B = jLevelBand(cur, lv => C.eloShow(lv, sc)),
    A = jLevelAxis(B);
  assert.ok(A.min % 50 === 0 && A.top % 50 === 0 && A.top > A.min);
  B.y.forEach(y => assert.ok(y >= A.min && y <= A.top, 'the level is on the scale'));
  B.lo.slice(100).forEach(v => assert.ok(v >= A.min, 'the second half of the band is on the scale'));
  B.hi.slice(100).forEach(v => assert.ok(v <= A.top));
  assert.ok(B.hi[0] > A.top || B.lo[0] < A.min, 'the first answers band is wider than the scale');
  assert.strictEqual(jLevelClip(B.hi[0], A), Math.min(A.top, B.hi[0]));
  assert.strictEqual(jLevelClip(null, A), null);
  assert.ok(A.ticks.length >= 2 && A.ticks.length <= 7);
  assert.strictEqual(jLevelAxis({y: [null], lo: [null], hi: [null]}), null, 'no level, no chart');
});

// "Finding the level" (REE-477): the grey zone ends at the first answer whose band is within 10% of the narrowest.
test('the finding-the-level zone ends at the first band within 10% of the lowest width', () => {
  const band = w => ({lo: w.map(() => 0), hi: w});
  assert.strictEqual(JLEVEL_FOUND, 0.1);
  // widths 100, 60, 30, 22, 20 (lowest 20, limit 22), then 20: the zone ends at index 3
  assert.strictEqual(jLevelFound(band([100, 60, 30, 22, 20, 20])), 3);
  // the lowest width is over the whole history, not up to that answer
  assert.strictEqual(jLevelFound(band([100, 40, 40, 20, 30])), 3);
  // nulls before the state exists are skipped; no zone when the first answer is already within the limit, or without a band
  assert.strictEqual(jLevelFound({lo: [null, 0, 0], hi: [null, 50, 20]}), 2);
  assert.strictEqual(jLevelFound(band([20, 20, 21])), -1);
  assert.strictEqual(jLevelFound({lo: [null], hi: [null]}), -1);
  // on a real replay the zone is inside the log and its end is within the limit of the lowest width
  const {rows, o, sc} = setup('fish', 200, 0.7, 8),
    B = jLevelBand(jLevelCurve(rows, o, read), lv => C.eloShow(lv, sc)),
    i = jLevelFound(B),
    W = B.hi.map((h, k) => h - B.lo[k]).filter(w => isFinite(w));
  assert.ok(i > 0 && i < rows.length);
  assert.ok(B.hi[i] - B.lo[i] <= Math.min(...W) * 1.1 + 1e-9);
});
