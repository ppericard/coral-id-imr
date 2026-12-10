  // An answer's mode (docs/spec/sync.md "Mode"): the game (quiz, quiz-duel, live, wink...), then its flags, each after
  // a | (quiz.js answer writes them). The one reader of the flags: the guess rate, the plausible choices, the format,
  // the hold, the exam and every other reader of a mode, in the app, the admin, the sheet (Code.gs through CORE_), the
  // Analyses Worker and the tools, ask modeFlags or a reader built on it, whatever order the flags come in.
  // tests/modeflags.test.js fails on a pattern on the flags written anywhere else. The flags: s the custom quiz, d a
  // duel slipped into the photo quiz, f a Find the X, c a comeback question, w the old gentle restart, h a photo of the
  // player's reserve, sc and so a species asked by its scientific name, e the typed trial, u an ultimate exam question,
  // kN the number of plausible choices (k: N as written, a k0 no app sends included; null without), t a typed question, x a mastery exam question. duel: the Duel
  // tab (the game quiz-duel). An unknown flag is ignored. The result is shared and frozen: read it, never change it.
  const MODE_FLAGS = ['s', 'd', 'f', 'c', 'w', 'h', 'sc', 'so', 'e', 'u', 't', 'x'];
  const MODE_SEEN = new Map(); // mode -> its flags: few distinct modes, read on every row of a log
  function modeFlags(mode) {
    const m = mode == null ? '' : String(mode),
      hit = MODE_SEEN.get(m);
    if (hit) return hit;
    const [game, ...fl] = m.split('|'),
      o = {game, k: null, duel: game.indexOf('quiz-duel') === 0};
    MODE_FLAGS.forEach(f => (o[f] = false));
    fl.forEach(x => {
      const kq = /^k(\d+)$/.exec(x);
      if (kq) o.k = Number(kq[1]);
      else if (MODE_FLAGS.includes(x)) o[x] = true;
    });
    if (MODE_SEEN.size > 1000) MODE_SEEN.clear();
    MODE_SEEN.set(m, Object.freeze(o));
    return MODE_SEEN.get(m);
  }
  // The readers below take a mode read before from MODE_SEEN without a call (a reader runs on every offer of a question:
  // tools/answercost.js counts the calls an answer makes), and call modeFlags on a mode new to it.
  // Whether an answer was typed (|t): the old name of modeFlags(m).t, a regex's test, kept for the frozen studies
  // (tools/studies) that call it; new code reads modeFlags.
  const TYPED_RE = Object.freeze({test: m => modeFlags(m).t});
  // Number of choices as the app scored an answer, from its log row: a typed answer (|t, quiz.js answer) none to guess
  // from (Infinity, model.js TYPED.k: no 1/k floor), |kN in the mode (the plausible choices, logged when fewer than the
  // buttons), a duel (the Duel tab, |d) 2, else the units offered (choices, space-separated: 2-3, "Again: A or B?" logged
  // as plain quiz in the oldest rows), else 4.
  const kOf = (mode, choices) => {
    const f = MODE_SEEN.get(mode == null ? '' : String(mode)) || modeFlags(mode);
    if (f.t) return Infinity;
    if (f.k !== null) return f.k;
    if (f.duel || f.d) return 2;
    const n = String(choices || '')
      .split(/\s+/)
      .filter(Boolean).length;
    return n >= 2 && n < 4 ? n : 4;
  };
  // The guess rate of an answer (the floor of its expected success, 1 / k): the photo Elo, the trust test, the format
  // fit and the hold (Code.gs statsStep_, trusted_, fmtPoint, holdE) and the scorer (kOf) read the same k. A typed
  // answer has none, 0: nothing to pick from.
  const guessOf = (mode, choices) => {
    const k = kOf(mode, choices);
    return isFinite(k) ? 1 / k : 0;
  };
  // Question formats (analysis.js FORMATS names them), from the mode quiz.js logs and the number of choices shown: typed
  // (|t), the Duel tab (quiz-duel…), a look-alike duel in the quiz (|d), a Find the X (|f: one name, four photos; its own
  // offset, the one its photo is aimed with, quiz.js planFind), an ultimate exam question (|u: its photos in a band of
  // their own, so its own offset; docs/decisions/2026-12-03-ultimate-exam-core.md), a mastery exam question (|x), "Again:
  // A or B?" (2 choices), 4 shown of which 3 or 2 plausible (|k3, |k2), 4 plausible.
  function fmtOf(m, nch) {
    const f = MODE_SEEN.get(m == null ? '' : String(m)) || modeFlags(m);
    if (f.t) return 'typed';
    if (f.duel) return 'duel';
    if (f.d) return 'qduel';
    if (f.f) return 'find';
    if (f.u) return 'ultimate';
    if (f.x) return 'exam';
    if (nch === 2) return 'again';
    return f.k !== null && f.k < 4 ? (f.k >= 3 ? 'k3' : 'k2') : 'k4';
  }
  // A Find the X (one name, four photos: the mode's |f, whatever else it carries): its photo tapped is not a name given
  // (scoreAnswer q.fx; REE-26 point 11 a), in the game (quiz.js recordAnswer) and in the replay (replayProgress).
  const findMode = m => (MODE_SEEN.get(m == null ? '' : String(m)) || modeFlags(m)).f;
  // A 2-choice contrast of a look-alike pair (docs/LEARNING.md "One contrast queue": the Again after a mix-up and the
  // duels slipped into the quiz are one kind of question, the Duel tab's too), from its mode and its number of choices:
  // the formats duel, qduel and again of a quiz answer (fmtOf; a live answer is none). A right one counts for the duel
  // achievement (s.du), in the game (quiz.js recordAnswer) and in the replay (replayProgress).
  const contrastQ = (m, nch) =>
    (MODE_SEEN.get(m == null ? '' : String(m)) || modeFlags(m)).game.indexOf('quiz') === 0 &&
    ['duel', 'qduel', 'again'].includes(fmtOf(m, nch));
  // The format cell of an answer for its time (core.js PTIME): the game, fmtOf, the photos shown (1, 2, 3+) and the rank
  // asked (a fish genus question is slower than a family one).
  const fmtCell = (m, nch, nph, rk) =>
    (MODE_SEEN.get(m == null ? '' : String(m)) || modeFlags(m)).game +
    ':' +
    fmtOf(m, nch) +
    ':' +
    Math.min(3, nph) +
    ':' +
    String(rk || '');
