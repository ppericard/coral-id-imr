// quiz.js duelPick, the quiz's own look-alike draw, run for real on a made-up player: the Lab's pair draws (proto/samediff.js,
// proto/oddone.js, proto/lifestages.js) call it, so their tests run it too rather than a stub of it (rule S1: one function).
// Not a test file. The caller passes block (tests/block.js) since it cuts the function out of the browser script by its
// markers, and its own readFile of quiz.js; only what duelPick reads is stubbed, from the fixture player:
//   pairs     the subject's declared look-alike pairs [a, b] (app.js UNITS pairs)
//   mixed     {'a|b': n} how often this player gave one for the other (model.js mixedUp), keys in alphabetical order
//   confusable ['a|b', ...] the pairs whose confusion score reaches the trap level (model.js confusable)
//   classic   ['a|b', ...] the pairs a source compares in so many words (model.js isClassic)
//   same      [[x, y], ...] units one label names (model.js choiceNames), either way round
// and a seed, so a draw is the same on every run. Returns the function itself, as the quiz calls it.
const vm = require('vm');

const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

module.exports = function realDuel(block, quizSrc, fx = {}, seed = 1) {
  const conf = new Set(fx.confusable || []),
    cls = new Set(fx.classic || []),
    same = new Set((fx.same || []).map(([a, b]) => key(a, b))),
    ctx = {
      UNITS: {x: {pairs: () => fx.pairs || []}},
      SUBJ: {id: 'x'},
      dataLooks: () => [],
      mimPairs: () => [],
      mimSeen: () => false,
      choiceNames: (a, b) => same.has(key(a, b)),
      weight: () => 1,
      mixedUp: (a, b) => (fx.mixed || {})[key(a, b)] || 0,
      confusable: (a, b) => conf.has(key(a, b)),
      isClassic: (a, b) => cls.has(key(a, b))
    };
  vm.createContext(ctx);
  vm.runInContext(
    `(function () { let s = ${seed} % 2147483647 || 1; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; })();\n` +
      block(quizSrc, 'function duelPick(list', '\n}\n', {through: 1, file: 'quiz.js'}) +
      '\nthis.duelPick = duelPick;',
    ctx
  );
  return ctx.duelPick;
};
module.exports.key = key;

// A stand-in with duelPick's contract (the units, the pairs, a keep, null when nothing is left), uniform over the pairs: for the
// tests of the plans' own logic (a pair's order, the coin, the places), which do not depend on how the pair is weighed.
// apart(a, b): the two units carry two labels.
module.exports.stub =
  (units, pairs, apart = () => true, rnd = Math.random) =>
  (keep = () => true) => {
    const L = pairs.filter(([a, b]) => units.includes(a) && units.includes(b) && apart(a, b) && keep([a, b]));
    return L.length ? L[Math.floor(rnd() * L.length)] : null;
  };
