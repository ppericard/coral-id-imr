  // Global player level (docs/LEARNING.md "Ability per genus (Elo) and the global level"; decision in
  // docs/decisions/2026-11-18-decisions-from-code-comments.md): playerStart gives the starting ability of a unit the
  // player has never answered: the global level (LEVEL, '~level', a pseudo-genus of the progress that syncs and merges
  // like one; without it, the mean ability of the units answered), shrunk towards p (the first-launch answer's level,
  // CHOICE below) with the weight START.N, times START.W, clamped to [START.LO, START.HI]. Taken once: the unit's first
  // answer saves its own ability (s.th).
  const LEVEL = '~level',
    START = {W: 0.8, N: 10, LO: -0.5, HI: 1.5};
  function playerStart(P, skip, p = 0) {
    P = P || {};
    const n = s => ((s && s.ok) || 0) + ((s && s.ko) || 0),
      G = P[LEVEL];
    let m = 0,
      t = 0;
    if (G && typeof G.th === 'number' && n(G)) {
      m = n(G);
      t = m * G.th;
    } else
      Object.keys(P).forEach(g => {
        const s = P[g] || {};
        if (g === skip || g === LEVEL || typeof s.th !== 'number' || !n(s)) return;
        m += n(s);
        t += n(s) * s.th;
      });
    p = typeof p === 'number' && isFinite(p) ? p : 0;
    if (!m && !p) return 0;
    const v = (START.W * (t + START.N * p)) / (m + START.N);
    return Math.round(Math.min(START.HI, Math.max(START.LO, v)) * 100) / 100;
  }

  // The first-launch question is the IMR membership question (docs/LEARNING.md "The first-launch question"): "Are you in
  // IMR's Research Assistant programme?", asked once per subject that has one (SUBJECTS start), stored in
  // reefid-sync-<subject>-start (startKey) as {c, t, at, via, h, ...}. Its two answers are kept as the record's existing
  // answers, so old records keep reading right: yes is 'imr' (model.js imrSaid reads it), no is 'new' (the default
  // player's start), both with the via MEMBER.via. A record made by the former level question (new, imr, know; the
  // fallback cards' fb, the silent ease, the inferred answer) keeps its fields: the variables of its answer (p, the level
  // playerStart shrinks towards, which the replay reads too: startPriorAt) and the history of its choices.
  const MEMBER = {via: 'member', yes: 'imr', no: 'new'};
  const CHOICE = {
    // [id, variables], in order from the lowest level to the highest; the words of a stored answer: SUBJECTS start.
    opts: [
      ['new', {p: 0}],
      ['imr', {p: 0.5}],
      ['know', {p: 1.25}]
    ]
  };
  const startOpt = c => CHOICE.opts.find(o => o[0] === c) || null;
  // The variables of a choice (none yet, or an unknown one: the default player's).
  const startVars = c => (startOpt(c) || CHOICE.opts[0])[1];

  // The global record made at the first answer of a record without one: it starts from the player's history (every
  // answer so far, the answer-weighted mean ability of the genera), so their earlier answers keep counting.
  function levelSeed(P) {
    let ok = 0,
      ko = 0,
      m = 0,
      t = 0;
    Object.keys(P || {}).forEach(g => {
      const s = P[g] || {},
        n = (s.ok || 0) + (s.ko || 0);
      if (g === LEVEL) return;
      ok += s.ok || 0;
      ko += s.ko || 0;
      if (typeof s.th === 'number' && n) {
        m += n;
        t += n * s.th;
      }
    });
    return {ok, ko, th: m ? Math.round((t / m) * 100) / 100 : 0};
  }

  // An existing account at sign-in (two players can pick the same first name and code, so sync.js bindSync asks "Is it
  // you?" before entering it): what its saved progress, as the sheet's sign-in reply carries it (data, updated), says
  // about it. n: answers (the LEVEL record's ok + ko; 0 for a record without LEVEL), genera: genera answered, at: the
  // last answer (LEVEL.at, else the latest genus s.at, else the sheet's last save, then saved is true). A missing or
  // broken field counts as nothing, never as an error.
  function accountOf(data, updated) {
    let R = {};
    try {
      R = JSON.parse((data && data['reefid-sync-coral-progress']) || '{}');
    } catch (e) {}
    if (!isObj(R)) R = {};
    const num = x => (typeof x === 'number' && isFinite(x) && x > 0 ? x : 0),
      L = isObj(R[LEVEL]) ? R[LEVEL] : {},
      gs = Object.keys(R).filter(g => g !== LEVEL && isObj(R[g]) && num(R[g].ok) + num(R[g].ko) > 0);
    let at = num(L.at) || Math.max(0, ...gs.map(g => num(R[g].at))),
      saved = false;
    if (!at) {
      at = num(typeof updated === 'number' ? updated : Date.parse(String(updated || '')));
      saved = !!at;
    }
    return {n: num(L.ok) + num(L.ko), genera: gs.length, at, saved};
  }

  // Common first (docs/LEARNING.md "Common first"): the opening weight of each genus not met yet (model.js weighted) is
  // multiplied by sqrt((1 + cm) / (1 + median cm of those genera)), cm = how common the genus is near Dauin on
  // iNaturalist (data.json, tools/commonness.py). No constant: the square root damps it, the median makes it relative to
  // the genera still to open. A genus without cm counts as the median (factor 1).
  function commonFactor(cms) {
    const v = (cms || []).filter(x => typeof x === 'number' && x >= 0).sort((a, b) => a - b),
      h = v.length >> 1,
      med = v.length ? (v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2) : 0;
    return (cms || []).map(x => (typeof x === 'number' && x >= 0 ? Math.sqrt((1 + x) / (1 + med)) : 1));
  }

