// What the opening hold's tests share (REE-376: tests/holdfull.test.js, tests/sync.test.js "REE-376 hold:"): the log they
// play and the full prediction written out once more, apart from core.js (g + (1 - g) R sig(logit((e - g) / ((1 - g) R)) +
// S o), R the comeback's recall), so a test of the code compares it with the quantity and not with itself.
const C = require('../core.js');

const sig = x => 1 / (1 + Math.exp(-x)),
  ref = (e, g, o, S = 1, R = 1) => {
    if (!o || !(e > 0) || !(R > 0)) return e;
    const q = Math.min(0.99, Math.max(0.01, (e - g) / ((1 - g) * R)));
    return Math.round((g + (1 - g) * R * sig(Math.log(q / (1 - q)) + S * o)) * 1e4) / 1e4;
  },
  // The hold's step, as model.js holdNext and Code.gs hold_ make it (allowance INTRO.SLACK = HOLD.SLACK = 0.1).
  next = (h, e, ok) => Math.max(0, Math.round((h + (Number(e) || 0) - (ok ? 1 : 0) - 0.1) * 1000) / 1000);

const C4 = 'Acropora Porites Galaxea Montipora',
  C2 = 'Acropora Porites';

// [e, mode, choices, scoring record, the expectation read]: values worked by hand (g, then logit(q) + o, then g + (1 - g) sig).
const CASES = [
  [0.8, 'quiz|k2', C4, {d: 0.1, o: 1.23}, 0.9185], // 2 plausible among 4 shown: g 1/2, q 0.6
  [0.8, 'quiz', C4, {d: 0.1, o: 0.22}, 0.8306], // 4 plausible: g 1/4
  [0.7, 'quiz|k3', C4, JSON.stringify({d: 0.1, o: 1.31}), 0.8794], // the record as its JSON (the sheet's column), g 1/3
  [0.7, 'quiz|k2', C2, {d: 0.1, o: 0.22}, 0.7269], // Again: 2 shown
  [0.7, 'quiz', C2, {d: 0.1, o: 0.22}, 0.7269], // an older row: plain quiz, 2 choices read g 1/2 (guessOf)
  [0.63, 'quiz|t', '', {d: 0.1, o: -0.43}, 0.5255], // typed: no guess rate, a negative offset lowers it
  [0.8, 'quiz|k2', C4, {d: 0.1}, 0.8], // no offset: e itself
  [0.8, 'quiz|k2', C4, null, 0.8], // no scoring record: e itself
  [0.8, 'quiz|k2', C4, {o: 1.23}, 0.8], // a record that fails its check (no d): e itself
  [0.8, 'quiz|k2', C4, {d: 0.1, o: 1.23, s: 2}, 0.9731], // the shared slope scales the offset as the scorer does
  [0.99, 'quiz|k2', C4, {d: 0.1, o: -3}, 0.8546],
  [1, 'quiz|k2', C4, {d: 0.1, o: -2}, 0.9653], // e at the top: the share clamped to 99%, never infinite
  [0.53, 'quiz|k2', C4, {d: 0.1, o: 1.23, r: 0.1}, 0.5418], // a comeback after a long break: R 0.1 stays outside the sigmoid,
  [0.52, 'quiz|k2', C4, {d: 0.1, o: 1.23, r: 0.1}, 0.5348], // so the offset never lifts e past g + (1 - g) R = 0.55
  [0.7, 'quiz|c|k2', C4, {d: 0.1, o: 1.23, r: 0.8}, 0.8095],
  [0.7, 'quiz|c|k2', C4, {d: 0.1, o: -0.43, r: 0.8, s: 2}, 0.6189], // recall, slope and a negative offset together
  [0.6, 'quiz|t', '', {d: 0.1, o: 1.2, r: 0.6}, 0.5982], // typed: no guess rate, recall 0.6
  [0.7, 'quiz|c|k2', C4, {d: 0.1, o: 1.23, r: 0}, 0.7], // no recall at all: e itself
  [0.7, 'quiz|c|k2', C4, {d: 0.1, o: 1.23, r: 1}, 0.8476], // r 1 is no recall term: as a record without r
  [0, 'quiz|k2', C4, {d: 0.1, o: 1.23}, 0], // no expectation (blank, 0): left as it is
  ['', 'quiz', C4, {d: 1, o: 1}, ''], // a blank or a missing cell comes back as given (the callers read it as 0, holdNext)
  [undefined, 'quiz', C4, {d: 1, o: 1}, undefined]
];

// The log the tests play: formats with the offsets the sheet fitted, typed, comeback, gentle restart (|w), a row with no
// scoring record, a plain 2-choice quiz, one with no e. Deterministic.
const FORMATS = [
  ['quiz', C4, 0.22],
  ['quiz|k2', C4, 1.23],
  ['quiz|k3', C4, 1.34],
  ['quiz|k2', C2, 0.24],
  ['quiz|d|k2', C2, 0.33],
  ['quiz|t', '', -0.43],
  ['quiz|c|k2', C4, 1.23],
  ['quiz', C2, 0.22]
];
function makeLog(n = 90) {
  let x = 7;
  const rnd = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
  return Array.from({length: n}, (_, i) => {
    const f = FORMATS[i % FORMATS.length],
      // A comeback question carries its recall r, and its e is g + (1 - g) r sig(z): never above g + (1 - g) r.
      r = f[0] === 'quiz|c|k2' ? [0.2, 0.5, 0.8][i % 3] : 1,
      e0 = 0.45 + 0.5 * rnd(),
      e = Math.round((r < 1 ? 0.5 + 0.5 * r * (0.3 + 0.6 * ((e0 - 0.45) / 0.5)) : e0) * 100) / 100,
      ok = rnd() < (i < 12 ? 0.9 : 0.55) ? 1 : 0;
    return {
      id: 'h' + String(i).padStart(3, '0'),
      t: new Date(Date.UTC(2026, 11, 1, 13, 0, 0) + i * 7000).toISOString(),
      g: 'Acropora',
      a: ok ? 'Acropora' : 'Porites',
      ok,
      m: i % 19 === 18 ? 'quiz|w' + (i % 2 ? '|k2' : '') : f[0],
      ph: 'acropora-1',
      ch: f[1],
      ...(i % 29 === 28 ? {} : {e}),
      ...(i % 23 === 22 ? {} : {sc: {d: 0.1, o: f[2], ...(r < 1 ? {r} : {})}})
    };
  });
}
const LOG = makeLog(),
  counted = a => !/\|w(\||$)/.test(a.m),
  // The expectation of an answer under the full reading, from the log entry alone (what the sheet's row holds as well).
  fullOf = a => (typeof a.e === 'number' ? ref(a.e, C.guessOf(a.m, a.ch), a.sc && a.sc.o, a.sc && a.sc.s, a.sc && a.sc.r) : 0),
  sumOf = (L, read) => L.filter(counted).reduce((h, a) => next(h, read(a), a.ok), 0),
  FULL = sumOf(LOG, fullOf),
  PLAIN = sumOf(LOG, a => a.e),
  // The number of answers after which the hold (INTRO.HOLD 1.5) is on.
  onCount = (L, read) => {
    let h = 0,
      k = 0;
    L.filter(counted).forEach(a => ((h = next(h, read(a), a.ok)), h >= 1.5 && k++));
    return k;
  },
  // A text with `from` replaced once: its mutant (the mutant tests assert it occurs once).
  once = (src, from, to, what) => {
    if (src.split(from).length !== 2) throw new Error(`${what}: ${JSON.stringify(from)} does not occur exactly once`);
    return src.replace(from, () => to);
  };

module.exports = {C2, C4, CASES, FORMATS, LOG, FULL, PLAIN, counted, fullOf, makeLog, next, onCount, once, ref, sumOf};
