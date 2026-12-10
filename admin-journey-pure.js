// A player's journey, the pure part (tests/journeyexpected.test.js): the "expected" line of the Progress chart, with no
// page and no global of the admin, so Node runs it as the browser does. admin-journey.js draws it (journeyOf,
// renderJourney) and is loaded after this file. The names stay bare globals in the browser (Object.assign on the window)
// and are the module's exports in Node.
(function (root) {
  const K = typeof module !== 'undefined' && module.exports ? require('./core.js') : root;
  // An answer's expectation as the game served it, [value, full]: the logged e with its format's offset, as core.js holdE
  // reads it from the scoring record (the formula behind the logged pd, which the answer log read here does not carry). A
  // row with no scoring record keeps the raw e, which leaves the offset out ([e, false]); null for a row with no e.
  function jPred(r) {
    const e = r[7];
    if (typeof e !== 'number') return null;
    return K.scoreRec(r[K.LOG_SC]) ? [K.holdE(e, r[5], r[10], r[K.LOG_SC]), true] : [e, false];
  }
  // The expected curve over the answers R (one player's rows, in time order): per answer, the mean expectation (jPred)
  // over the last win answers, from the 5th (before, one answer moves the curve by 25 points or more), and raw: whether
  // that window holds an answer with no scoring record, so the mean leaves the format's offset out.
  function jExpCurve(R, win) {
    const P = R.map(jPred),
      exp = [],
      raw = [];
    R.forEach((_, i) => {
      const E = P.slice(Math.max(0, i - win + 1), i + 1).filter(Boolean);
      exp.push(i < 4 || !E.length ? null : E.reduce((n, x) => n + x[0], 0) / E.length);
      raw.push(E.some(x => !x[1]));
    });
    return {exp, raw};
  }
  // The mean expectation over the answers L (a session's), {exp, raw}: null when none has an e; raw as jExpCurve's.
  function jExpMean(L) {
    const E = L.map(jPred).filter(Boolean);
    return {exp: E.length ? E.reduce((n, x) => n + x[0], 0) / E.length : null, raw: E.some(x => !x[1])};
  }
  // The curve as two lines in percent: the full prediction, and the stretch that averages a raw e, which reaches one point
  // into each neighbour so the two lines join.
  const jExpLines = J => [
    J.exp.map((v, i) => (v == null || J.raw[i] ? null : v * 100)),
    J.exp.map((v, i) => (v == null || !(J.raw[i] || J.raw[i - 1] || J.raw[i + 1]) ? null : v * 100))
  ];
  // The pages of subject S among the page keys of a player's visits, [[key, value]] (core.js pageSubj: a page of a subject
  // with a prefix, SUBJECTS pv, carries it, a page of the one without carries none). Every subject is told by its record.
  const jPagesOf = (RT, S) => Object.entries(RT).filter(([k]) => K.pageSubj(k)[0] === S.id);
  const API = {jPred, jExpCurve, jExpMean, jExpLines, jPagesOf};
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else Object.assign(root, API);
})(this);
