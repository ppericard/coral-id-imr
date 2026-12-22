// REE-474, after margin.js failed: what would repair the margin, and what the missing covariance does to the next answer's
// prediction. EXPLORATORY: written after the failure was seen, no bar (docs/reviews/2026-12-22-learning-rate-test.md
// section 6). Made-up players only; no row of the log is read, nothing of the app is changed.
//
//   node tools/studies/ree474/repair.js [--players n]
//
// The updates, on the same made-up answers: `app` the app's (each part's variance alone), `one` with the covariance of the
// level and the rate, `arrow` with each unit's covariance with the level and with the rate too, `full` with every one.
'use strict';
const path = require('path');
const M = require('./margin.js');
const LN = Math.PI / 8,
  FULL = 40,
  GUESS = 0.25,
  Z = 1.96;
const sig = x => 1 / (1 + Math.exp(-x));

// Two units share only what both share with the level and the rate, so their own covariance is read from those and never
// kept: exact while the level does not drift, close to it under a small drift.
function arrowFilter(S, rate, [qa, qu]) {
  const N = S.units,
    m = new Float64Array(N),
    v = new Float64Array(N).fill(S.unit ** 2),
    ca = new Float64Array(N),
    cr = new Float64Array(N);
  let a = 0,
    r = rate[0],
    A = S.root ** 2,
    B = rate[1] ** 2,
    c = 0;
  return {
    step(u, L, b, ok) {
      A += qa;
      v[u] += qu;
      const det = A * B - c * c,
        x = B > 0 ? (B * ca[u] - c * cr[u]) / det : ca[u] / A,
        y = B > 0 ? (A * cr[u] - c * ca[u]) / det : 0,
        ha = A + L * c + ca[u],
        hr = c + L * B + cr[u],
        hu = ca[u] + L * cr[u] + v[u],
        V = ha + L * hr + hu,
        e = a + L * r + m[u] - b,
        s = sig(e),
        p = Math.min(1 - 1e-9, Math.max(1e-9, GUESS + (1 - GUESS) * s)),
        d1 = (1 - GUESS) * s * (1 - s),
        gr = ((ok - p) * d1) / (p * (1 - p)),
        h = (d1 * d1) / (p * (1 - p)),
        g = gr / (1 + V * h),
        f = h / (1 + V * h);
      for (let w = 0; w < N; w++) {
        const hw = w === u ? hu : ca[w] || cr[w] ? ca[w] + L * cr[w] + ca[w] * x + cr[w] * y : 0;
        if (!hw) continue;
        m[w] += hw * g;
        v[w] -= hw * hw * f;
        ca[w] -= hw * ha * f;
        cr[w] -= hw * hr * f;
      }
      a += ha * g;
      r += hr * g;
      A -= ha * ha * f;
      B -= hr * hr * f;
      c -= ha * hr * f;
      return GUESS + (1 - GUESS) * sig(e / Math.sqrt(1 + LN * V));
    },
    read: () => ({a, va: A, r, vr: B, c})
  };
}
const logloss = (p, y) => -Math.log(y ? p : 1 - p);
const mean = a => a.reduce((t, x) => t + x, 0) / a.length;
const ci = per => {
  const m = mean(per),
    se = Math.sqrt(per.reduce((t, x) => t + (x - m) ** 2, 0) / (per.length - 1) / per.length);
  return [m, m - Z * se, m + Z * se];
};

function explore(cell, players) {
  const S = M.SUBJECTS[cell.s],
    own = M.KINDS.own(S.rate),
    q = M.DRIFTS[cell.drift],
    R = M.rng(cell.seed + 5000),
    cover = {},
    loss = {},
    ms = {app: 0, arrow: 0};
  const makers = {
    app: rate => M.oneFilter(S, rate, q, false),
    one: rate => M.oneFilter(S, rate, q),
    arrow: rate => arrowFilter(S, rate, q),
    full: rate => M.fullFilter(S, rate, q)
  };
  for (let p = 0; p < players; p++) {
    const up = {app: M.engine(S, M.KINDS[cell.model](S.rate), q)},
      sum = {},
      inside = {};
    // each update under the model of a personal rate (the growth arms) and under the control's, on the same answers
    for (const [k, f] of Object.entries(makers))
      // `full` costs the square of the units: its first players only
      for (const [arm, rate] of k === 'full' && p >= FULL ? [] : [
        ['own', own],
        ['flat', [0, 0]]
      ]) {
        const x = f(rate),
          key = k + ' ' + arm;
        sum[key] = [0, 0];
        up[key] = {
          step(u, L, b, ok) {
            const t = process.hrtime.bigint(),
              e = x.step(u, L, b, ok);
            if (arm === 'own' && ms[k] !== undefined) ms[k] += Number(process.hrtime.bigint() - t) / 1e6;
            sum[key][0] += logloss(e, ok);
            sum[key][1]++;
          },
          read: x.read
        };
      }
    M.player(cell, R, up, (name, i, x) => {
      if (name === 'app') return;
      for (const b of M.JUDGED) if (i >= M.BANDS[b][0] && i <= M.BANDS[b][1]) ((inside[name] = inside[name] || {})[b] = inside[name][b] || []).push(x.in);
    });
    for (const [k, o] of Object.entries(inside)) for (const [b, xs] of Object.entries(o)) ((cover[k] = cover[k] || {})[b] = cover[k][b] || []).push(mean(xs));
    for (const [k, [t, n]] of Object.entries(sum)) (loss[k] = loss[k] || []).push(t / n);
  }
  return {cover, loss, ms, answers: players * M.RULE.answers};
}

if (require.main !== module) {
  module.exports = {arrowFilter, explore};
  return;
}
const argv = process.argv.slice(2),
  opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null),
  N = Number(opt('--players') || 300);
require(path.join(__dirname, '..', '..', '..', 'tests', 'slot.js')).guard('tools/studies/ree474/repair.js'); // rule W24
const pct = per => {
    const [m, lo, hi] = ci(per).map(x => (100 * x).toFixed(1));
    return `${m} [${lo}, ${hi}]`;
  },
  nats = per => {
    const [m, lo, hi] = ci(per).map(x => x.toFixed(5));
    return `${m} [${lo}, ${hi}]`;
  };
M.cellsOf()
  .filter(c => c.judged && c.kind !== 'common')
  .forEach(cell => {
    const {cover, loss, ms, answers} = explore(cell, N),
      arm = cell.kind;
    console.log(`\n${cell.s} ${cell.drift} ${cell.open}, players ${cell.kind}`);
    for (const k of ['app', 'one', 'arrow', 'full']) console.log(`  ${k.padEnd(5)} level inside: ` + M.JUDGED.map(b => `${b} ${pct(cover[k + ' ' + arm][b])}`).join(' | '));
    for (const k of ['app', 'one', 'arrow', 'full'])
      console.log(`  ${k.padEnd(5)} next answer: loss of the control ${mean(loss[k + ' flat']).toFixed(5)}; gain of a personal rate over it ${nats(loss[k + ' flat'].map((x, i) => x - loss[k + ' own'][i]))}`);
    console.log(`  the update's own time: app ${((1e3 * ms.app) / answers).toFixed(2)} µs an answer, arrow ${((1e3 * ms.arrow) / answers).toFixed(2)}`);
  });
