// A player's journey, the pure part (tests/journeyexpected.test.js, tests/journeylevel.test.js): the "expected" line of the
// Progress chart and the level curve (the player state after each answer, with its band), with no page and no global of
// the admin, so Node runs it as the browser does. admin-journey.js draws it (journeyOf,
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
  // The level the app shows a player's Elo from under the player state (rule S1; the journey's Elo, and each point of its
  // level curve): the global level of their replay under the rules in force (pg: {G}, the log's replay with the served
  // model, admin.js progOf), its th on the readers' scale, with its own 95% margin: 1.96 times the root's standard
  // deviation (st[1], the state's variance), over the scale's k (core.js stateLv). null without such a record (the Elo's
  // rules, the model not in, nothing replayed yet).
  const jStateLv = pg => {
    const G = pg && pg.G && pg.G[K.LEVEL];
    return G && typeof G.th === 'number' && Array.isArray(G.st) && Array.isArray(G.sc) && G.sc[2] > 0
      ? {lv: G.th, m: (1.96 * Math.sqrt(Math.max(0, G.st[1]))) / G.sc[2]}
      : null;
  };
  // The player's level after each answer, from the engine's own replay (core.js replayProgress), one answer at a time: the
  // state after answer i is the replay of that answer on the state after answer i - 1 (the replay's `start`), so the
  // curve is the state as the replay holds it, never a second implementation of it. R: the player's rows in time order;
  // o: the replay's options as the player's full replay took them (admin.js progOf); read: the reader of a replayed record
  // {G} (jStateLv: {lv, m}, the level and its 95% margin on the readers' scale, or null without a state). Yields,
  // per row, read's answer after that row (the last one again for a row the replay skips: before the reset, the same
  // answer id twice, no unit); null before the state exists. A generator, so a long log is replayed in slices
  // (admin-journey.js jLevelSlot). The variant table only marks learned units (vl): left out, it is not the level's.
  function* jLevelGen(R, o, read) {
    const {vars, ...opt} = o || {},
      has = (m, k) => !!m && Object.prototype.hasOwnProperty.call(m, k),
      met = new Set();
    let prev = null,
      now = null;
    for (const r of R) {
      const id = r && r[0],
        aid = r && typeof r[K.LOG_RID] === 'string' ? r[K.LOG_RID] : '';
      // The replay's own filters, since each call sees one row: an answer at or before the player's reset is skipped, and an
      // answer id met before counts once (the replay's `aids`, which a call forgets).
      if (id && r[2] && !(has(opt.since, id) && !(r[1] > opt.since[id])) && !(aid && met.has(aid))) {
        if (aid) met.add(aid);
        prev = K.replayProgress([r], prev ? {...opt, start: prev} : opt);
        now = prev[id] ? read({G: prev[id].P}) : null;
      }
      yield now;
    }
  }
  // Takes the generator g's answers into the curve C ({lv, m}, one entry per row, null before the state exists) for ms
  // milliseconds at most; true once g is done.
  function jLevelFill(g, C, ms = Infinity) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const x = g.next();
      if (x.done) return true;
      C.lv.push(x.value ? x.value.lv : null);
      C.m.push(x.value ? x.value.m : null);
    }
    return false;
  }
  // The whole curve at once.
  function jLevelCurve(R, o, read) {
    const C = {lv: [], m: []};
    jLevelFill(jLevelGen(R, o, read), C);
    return C;
  }
  // The curve as the chart draws it, through elo (the level as the Elo the admin shows it, admin.js eloNum; the margin the
  // way eloText reads it, the level plus and minus m): {y, lo, hi}, the level and the two edges of its 95% band.
  function jLevelBand(C, elo) {
    const at = (i, d) => (C.lv[i] == null ? null : elo(C.lv[i] + d * (C.m[i] > 0 && isFinite(C.m[i]) ? C.m[i] : 0)));
    return {y: C.lv.map((_, i) => at(i, 0)), lo: C.lv.map((_, i) => at(i, -1)), hi: C.lv.map((_, i) => at(i, 1))};
  }
  // The chart's scale for a band B (jLevelBand), {min, top, ticks}: the level's own range and the band's edges from the
  // middle of the log on (the first answers' band is as wide as the prior and would flatten the level), rounded out to 50
  // Elo points, ticks every 50, 100, 200 or 500 so that 6 show at most. A band wider than the scale is cut at its edge
  // (jLevelClip).
  function jLevelAxis(B) {
    const from = Math.floor(B.y.length / 2),
      V = [...B.y, ...B.lo.slice(from), ...B.hi.slice(from)].filter(v => typeof v === 'number' && isFinite(v));
    if (!V.length) return null;
    const min = Math.floor(Math.min(...V) / 50) * 50 - 50,
      top = Math.ceil(Math.max(...V) / 50) * 50 + 50,
      step = [50, 100, 200, 500, 1000].find(s => (top - min) / s <= 6),
      ticks = [];
    for (let v = Math.ceil(min / step) * step; v <= top; v += step) ticks.push([v, String(v)]);
    return {min, top, ticks};
  }
  // "Finding the level" (REE-477): every curve starts at the subject's typical level with the prior's wide band, so a
  // beginner first falls, then climbs back; that fall is the engine finding the level. The zone ends at the first answer
  // where the band's width is within this share of its lowest width over the curve (the integrator's call, REE-477;
  // easy to change, it lives here only).
  const JLEVEL_FOUND = 0.1;
  // The zone for a band B (jLevelBand): the index of the first answer whose width (hi - lo) is within JLEVEL_FOUND of the
  // narrowest width of the whole curve, the zone covering answers 0 to that index; -1 for no zone (no band, or the first
  // answer already within it).
  function jLevelFound(B, frac = JLEVEL_FOUND) {
    const num = w => typeof w === 'number' && isFinite(w),
      W = B.lo.map((l, i) => (l == null || B.hi[i] == null ? null : B.hi[i] - l)),
      ok = W.filter(num);
    if (!ok.length) return -1;
    const lim = Math.min(...ok) * (1 + frac),
      i = W.findIndex(w => num(w) && w <= lim);
    return i > 0 ? i : -1;
  }
  const jLevelClip = (v, A) => (v == null ? null : Math.min(A.top, Math.max(A.min, v)));
  const API = {
    jPred,
    jExpCurve,
    jExpMean,
    jExpLines,
    jPagesOf,
    jStateLv,
    jLevelGen,
    jLevelFill,
    jLevelCurve,
    jLevelBand,
    jLevelAxis,
    jLevelFound,
    JLEVEL_FOUND,
    jLevelClip
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else Object.assign(root, API);
})(this);
