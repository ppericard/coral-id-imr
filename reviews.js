// Review sets, answered in the admin's Inbox › To do › Reviews (admin-reviews.js; docs/spec/reviews.md): pure functions,
// no DOM, for the admin and the tests (tests/reviews.test.js). Loaded by admin.html only.
// A set is a file agents write (data/reviews/<id>.json, listed in data/reviews/index.json, never rewritten once committed);
// each item checks one decision an AI or a rule took (its kind: the judged ease, may the photo play), shows its lines (the
// criteria or values behind it) and records why it was picked (its lane: hunt for a chosen hard case, measure for a draw
// with a known weight), its weight and the judge configuration that took the decision. The admin's answers are his
// curation, curation.json "review" {set id: {item id: {l, g, w}}} (draft, Undo, Publish; never written by a script):
// l {line: [1 agree | 0 disagree, when (Unix seconds, base 36), 'all' when "Agree with all" filled it]}, the decision's
// line under DECISION; g his value of the decision when he disagreed with it; w his words per line ('' for the item);
// x, while a correction stands, the values it displaced in his curation (revSnap), given back when it is taken off.
(function (root) {
  const LANES = ['hunt', 'measure'];
  // The kinds of check: the decision an item checks, the values it takes, and what a disagree gives (other: the value
  // the decision turns to; none: his value is asked, among vals). Rule R5 (REE-252): a disagree corrects the decision.
  const KINDS = {
    ease: {name: 'Ease', vals: [1, 2, 3, 4, 5]},
    play: {name: 'In play', vals: ['in', 'out'], other: v => (v === 'in' ? 'out' : 'in')}
  };
  const DECISION = 'decision';
  const str = x => typeof x === 'string' && x.trim() !== '',
    https = x => str(x) && /^https:\/\//.test(x),
    ID = /^[a-z0-9]+(-[a-z0-9]+)*$/,
    DAY = /^\d{4}-\d{2}-\d{2}$/;
  // What is wrong with data/reviews/index.json (messages; empty when its shape is right).
  const reviewIndexProblems = J => {
    if (!J || typeof J !== 'object' || !Array.isArray(J.sets)) return ['sets must be a list'];
    const bad = [];
    J.sets.forEach(s => !(str(s) && ID.test(s)) && bad.push(`set id ${s}: lower-case words joined by -`));
    if (new Set(J.sets).size !== J.sets.length) bad.push('a set id is listed twice');
    return bad;
  };
  // What is wrong with one set file (messages; empty when its shape is right): the admin leaves out a set with a problem,
  // the unit test fails on any. subjects: the subject ids an item may name (core.js SUBJECTS).
  const reviewSetProblems = (J, subjects) => {
    if (!J || typeof J !== 'object') return ['not an object'];
    const bad = [];
    if (J.v !== 1) bad.push('v must be 1');
    if (!(str(J.id) && ID.test(J.id))) bad.push('id must be lower-case words joined by -');
    if (!str(J.name)) bad.push('no name');
    if (!DAY.test(J.at || '')) bad.push('at must be YYYY-MM-DD');
    if (J.issue !== undefined && !/^REE-\d+$/.test(J.issue)) bad.push('issue must be REE-<n>');
    const crit = Array.isArray(J.criteria) ? J.criteria : [];
    if (!crit.length) bad.push('criteria must be a non-empty list');
    crit.forEach((c, i) => !(c && str(c.k) && str(c.name) && str(c.help)) && bad.push(`criterion ${i}: needs k, name, help`));
    const keys = new Set(crit.map(c => c && c.k));
    if (keys.size !== crit.length || keys.has(DECISION)) bad.push(`criteria keys must be unique, never "${DECISION}"`);
    const judges = J.judges && typeof J.judges === 'object' ? J.judges : {};
    if (!Object.keys(judges).length) bad.push('judges must name at least one judge configuration');
    Object.entries(judges).forEach(([k, j]) => {
      if (!j || !str(j.by)) bad.push(`judge ${k}: no by`);
      ['at', 'model', 'effort', 'rubric'].forEach(
        x => j && j[x] !== null && !str(j[x]) && bad.push(`judge ${k}: ${x} must be text or null`)
      );
    });
    if (!Array.isArray(J.items) || !J.items.length) return [...bad, 'items must be a non-empty list'];
    const ids = new Set();
    J.items.forEach((it, i) => {
      itemProblems(it, keys, judges, subjects).forEach(x => bad.push(`item ${i} (${(it && it.id) || '?'}): ${x}`));
      if (it && ids.has(it.id)) bad.push(`item id ${it.id} used twice`);
      if (it) ids.add(it.id);
    });
    return bad;
  };
  const itemProblems = (it, keys, judges, subjects) => {
    if (!it || typeof it !== 'object') return ['not an object'];
    const bad = [],
      K = KINDS[it.kind];
    if (!(str(it.id) && ID.test(it.id))) bad.push('id must be lower-case words or numbers joined by -');
    if (!str(it.f)) bad.push('no f (the photo)');
    if (!str(it.subject) || (subjects && !subjects.includes(it.subject))) bad.push(`subject must be one of ${(subjects || []).join(', ')}`);
    if (!https(it.img)) bad.push('img must be an https address');
    ['big', 'o'].forEach(k => it[k] !== undefined && !https(it[k]) && bad.push(`${k} must be an https address`));
    if (!LANES.includes(it.lane)) bad.push(`lane must be one of ${LANES.join(', ')}`);
    // A hunted item counts in no rate (weight 0); a measured one carries its weight, 1 / its chance of being drawn.
    if (typeof it.w !== 'number' || !isFinite(it.w) || (it.lane === 'hunt' ? it.w !== 0 : !(it.w > 0)))
      bad.push('w must be 0 in the hunt lane, above 0 in the measure lane');
    if (!K) bad.push(`kind must be one of ${Object.keys(KINDS).join(', ')}`);
    else if (!K.vals.includes(it.shown)) bad.push(`shown must be one of ${K.vals.join(', ')}`);
    if (it.decision !== `${it.kind}:${it.f}`) bad.push('decision must be <kind>:<f>');
    if (!Object.prototype.hasOwnProperty.call(judges, it.judge)) bad.push(`judge ${it.judge} not in judges`);
    if (it.kind === 'play' && !str(it.sid)) bad.push('a play item needs sid (the unit it plays for)');
    if (it.doubt !== undefined && it.doubt !== true) bad.push('doubt must be true or left out');
    if (it.marks !== undefined && !KINDS.ease.vals.includes(it.marks)) bad.push('marks must be 1-5');
    const L = Array.isArray(it.lines) ? it.lines : null;
    if (!L || !L.length) bad.push('lines must be a non-empty list');
    else {
      L.forEach((l, i) => {
        if (!l || !keys.has(l.k)) bad.push(`line ${i}: k must be a criterion`);
        else if (!str(l.m)) bad.push(`line ${i}: no mark or value (m)`);
      });
      if (new Set(L.map(l => l && l.k)).size !== L.length) bad.push('a line is given twice');
    }
    return bad;
  };
  // The keys of an item's lines, its decision first.
  const revKeys = it => [DECISION, ...(it.lines || []).map(l => l.k)];
  // A Unix time in seconds, base 36 (as the auto-sort's @t).
  const revStamp = (now = Date.now()) => Math.floor(now / 1000).toString(36);
  const revOf = (R, set, id) => ((R || {})[set] || {})[id] || {};
  // R with one item's answer replaced (an empty answer leaves it, an empty set leaves R).
  const revPut = (R, set, id, a) => {
    const S = {...((R || {})[set] || {})},
      out = {...(R || {})};
    const A = {...a};
    ['l', 'w'].forEach(k => A[k] && !Object.keys(A[k]).length && delete A[k]);
    if (A.g === undefined || A.g === null) delete A.g;
    if (Object.keys(A).length) S[id] = A;
    else delete S[id];
    if (Object.keys(S).length) out[set] = S;
    else delete out[set];
    return out;
  };
  // One line answered (ok true: agree). An agree on the decision takes his value off; a disagree on a play decision
  // gives it at once (its other value), an ease waits for his grade (revGrade).
  const revLine = (a, it, k, ok, t, all) => {
    const A = {...a, l: {...(a.l || {}), [k]: [ok ? 1 : 0, t, ...(all ? ['all'] : [])]}};
    if (k === DECISION) {
      const K = KINDS[it.kind];
      if (ok) delete A.g;
      else if (K && K.other) A.g = K.other(it.shown);
    }
    return A;
  };
  // His grade for the decision: a disagree with that value (a value equal to the shown one is an agree).
  const revGrade = (a, it, v, t) => (v === it.shown ? revLine(a, it, DECISION, true, t) : {...revLine(a, it, DECISION, false, t), g: v});
  // "Agree with all": every line he left blank agrees, marked as filled by the one press; answered lines stay.
  const revAll = (a, it, t) =>
    revKeys(it).reduce((A, k) => ((A.l || {})[k] ? A : revLine(A, it, k, true, t, true)), {...a, l: {...(a.l || {})}});
  // His words on a line ('' the item's); empty words leave.
  const revWord = (a, k, s) => {
    const w = {...(a.w || {})};
    if (str(s)) w[k] = s.trim();
    else delete w[k];
    return {...a, w};
  };
  // An item is answered once its decision line is (Skip leaves it open).
  const revDone = a => !!(a && a.l && a.l[DECISION]);
  // The correction an answer makes (R5): {kind, f, v} when he disagreed with the decision and his value is known.
  const revFixOf = (it, a) => {
    const d = ((a || {}).l || {})[DECISION],
      K = KINDS[it.kind];
    return d && d[0] === 0 && K && K.vals.includes(a.g) && a.g !== it.shown ? {kind: it.kind, f: it.f, v: a.g} : null;
  };
  // A set's counts: items, answered, open; per line, how many he agreed and disagreed with (a ceiling of the blind
  // agreement: he sees the pre-judgement), the presses of "Agree with all" apart.
  const revCounts = (J, R) => {
    const items = (J && J.items) || [],
      lines = {};
    let done = 0;
    items.forEach(it => {
      const a = revOf(R, J.id, it.id);
      if (revDone(a)) done++;
      Object.entries(a.l || {}).forEach(([k, v]) => {
        const c = (lines[k] = lines[k] || {agree: 0, disagree: 0, all: 0});
        if (v[0]) c.agree++;
        else c.disagree++;
        if (v[2] === 'all') c.all++;
      });
    });
    return {n: items.length, done, open: items.length - done, lines};
  };
  // The item to open: the first after `from` (in the set's order, wrapping) not answered yet, else `from`, else the first.
  const revNext = (J, R, from) => {
    const L = (J && J.items) || [],
      i0 = Math.max(
        -1,
        L.findIndex(it => it.id === from)
      );
    for (let s = 1; s <= L.length; s++) {
      const it = L[(i0 + s) % L.length];
      if (!revDone(revOf(R, J.id, it.id))) return it.id;
    }
    return from || (L[0] && L[0].id) || null;
  };
  // What a correction displaces, so that taking it off gives it back. revSnap: photo f's values in the maps a correction
  // writes (fields), null where it has none; the answer keeps them (x) while its correction stands. revRestore: each map
  // that still holds what the correction wrote (wrote {map: value, null for "none"}) gets its earlier value back; a map he
  // changed since keeps his change. P is a subject's part of the curation; both return copies.
  const revSnap = (P, f, fields) => Object.fromEntries(fields.map(k => [k, ((P || {})[k] || {})[f] ?? null]));
  const revRestore = (P, f, prev, wrote) => {
    const N = {...(P || {})};
    Object.entries(wrote).forEach(([k, v]) => {
      const now = (N[k] || {})[f] ?? null;
      if (JSON.stringify(now) !== JSON.stringify(v)) return;
      const M = {...(N[k] || {})},
        was = (prev || {})[k] ?? null;
      if (was === null) delete M[f];
      else M[f] = was;
      N[k] = M;
    });
    return N;
  };
  // The auto-sort's log line of photo f in a part (auto {day: {f: code}}, the latest day that names it wins): what a
  // correction may change (a value the admin sets is his: its letter leaves the code). revLogSnap: [day, code] or null;
  // the answer keeps [day, code before, code after] (x.log). revLogRestore: the code before comes back while the log
  // still holds the code after; a log changed since (a newer run, his Undo) stays.
  const revLogSnap = (P, f) => {
    const A = (P || {}).auto || {},
      day = Object.keys(A)
        .sort()
        .filter(d => A[d] && f in A[d])
        .pop();
    return day ? [day, A[day][f]] : null;
  };
  const revLogRestore = (P, f, log) => {
    const A = (P || {}).auto || {};
    if (!log || !A[log[0]] || A[log[0]][f] !== log[2] || log[1] === log[2]) return P;
    return {...P, auto: {...A, [log[0]]: {...A[log[0]], [f]: log[1]}}};
  };
  const API = {
    REV_LANES: LANES,
    REV_KINDS: KINDS,
    REV_DECISION: DECISION,
    reviewIndexProblems,
    reviewSetProblems,
    revKeys,
    revStamp,
    revOf,
    revPut,
    revLine,
    revGrade,
    revAll,
    revWord,
    revDone,
    revFixOf,
    revCounts,
    revNext,
    revSnap,
    revRestore,
    revLogSnap,
    revLogRestore
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else Object.assign(root, API);
})(this);
