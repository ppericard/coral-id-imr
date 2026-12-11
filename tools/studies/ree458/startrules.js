'use strict';
// The first-launch level question's checking rules, as the app served them when REE-458 was run: the study's own
// historical record. REE-475 removed the question and these rules from core/start.js (docs/decisions/2026-12-11-level-question-removed.md);
// the study replays what was served at the time, so read.js reads them here and not from core. Copied unchanged from
// core/start.js at origin/main fa9d3a62 (CHOICE, startBand, startCheck, levelFit and their helpers); only the START
// constants it did not use are left out. Do not restore them in core, and do not edit them: the study's figures depend on them.
const CHOICE = {
  ASK: 50,
  AT: [40, 60], // the checkpoints of the fallback window (answers after the choice); the window ends at the last
  Z: 1.96,
  ZL: 0.84, // "lower": one-sided 80%
  MET: 10, // the slate genera met before a 'hi' verdict
  // [id, variables], in order from the lowest level to the highest (startBand)
  opts: [
    ['new', {p: 0, basics: 1}],
    ['imr', {p: 0.5, basics: 0}],
    ['know', {p: 1.25, basics: 0}]
  ]
};
const startOpt = c => CHOICE.opts.find(o => o[0] === c) || null;
// The band of levels an answer predicts: [floor, ceiling], the edges midway between its prior and its neighbours'.
function startBand(c) {
  const i = CHOICE.opts.findIndex(o => o[0] === c),
    p = j => CHOICE.opts[j][1].p;
  return [i > 0 ? (p(i - 1) + p(i)) / 2 : -Infinity, i >= 0 && i < CHOICE.opts.length - 1 ? (p(i) + p(i + 1)) / 2 : Infinity];
}
// The level that best explains answers A ([difficulty, guess rate, right]) on the ability scale (the app's
// g + (1 - g) sigmoid(level - difficulty)), searched over -1.5..3, and its standard error 1 / sqrt(information).
const stSig = x => 1 / (1 + Math.exp(-x));
const stP = (th, d, g) => g + (1 - g) * stSig(th - d);
const stInfo = (th, d, g) => {
  const q = stSig(th - d),
    pr = stP(th, d, g);
  return ((1 - g) * q * (1 - q)) ** 2 / Math.max(1e-9, pr * (1 - pr));
};
const stSe = (th, A) =>
  1 /
  Math.sqrt(
    Math.max(
      1e-9,
      A.reduce((t, a) => t + stInfo(th, a[0], a[1]), 0)
    )
  );
function levelFit(A) {
  let best = -Infinity,
    bt = 0;
  for (let i = 0, lo = -1.5, hi = 3; lo + i * 0.02 <= hi + 1e-9; i++) {
    const th = lo + i * 0.02,
      ll = A.reduce((t, a) => t + Math.log(a[2] ? stP(th, a[0], a[1]) : 1 - stP(th, a[0], a[1])), 0);
    if (ll > best) ((best = ll), (bt = th));
  }
  return [Math.round(bt * 100) / 100, stSe(bt, A)];
}
// The verdict at a checkpoint (AT: 40 or 60 answers after the choice), null between them and when consistent: 'lo'
// or 'hi' (above: the opening hold alone is enough for 'lo'). w: the window's answers [d, g, right, first]; lv: the
// global level now; met: the slate genera met; held: the opening hold fired in the window.
function startCheck(w, c, lv, met, held) {
  const n = (w || []).length;
  if (!CHOICE.AT.includes(n) || !startOpt(c) || typeof lv !== 'number') return null;
  const [floor, ceil] = startBand(c),
    se = stSe(lv, w),
    z = CHOICE.Z;
  if (isFinite(floor) && (held || lv + CHOICE.ZL * se < floor)) return 'lo';
  if (met < CHOICE.MET || lv - z * se <= ceil) return null;
  // The guard: the first answers on each genus above the ceiling too (never a trigger on their own).
  const F = w.filter(a => a[3]);
  return F.length && levelFit(F)[0] > ceil ? 'hi' : null;
}

module.exports = {CHOICE, startBand, startCheck, levelFit};
