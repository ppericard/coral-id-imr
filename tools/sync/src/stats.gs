// The pooled photo statistics over the Answers tab, oldest first. The photo Elo is core.js photoEloStep, the one step
// of this sheet and of the admin's and the tools' replay (core.js eloReplay; REE-427): each answer's P(right) = g + (1 -
// g) * sigmoid(ability - difficulty - memory), the difficulty a photo's unit offset plus its residual (docs/LEARNING.md
// "Hierarchical photo Elo"), the memory the player's own history with the photos ("Photo memory"); every player starts
// as a beginner (core.js PLAYER0). Its constants are core.js's (PHOTO_W, MEM, GENUS_K, PLAYER0).
// Returns {ok, photos: {file: [difficulty, answers, right]}, ras: {anonymous id: [ability, answers]}, conf: {"A|B":
// [offered, mixed up]}, mem: [offsets by memory bucket], memn: [trusted answers in each], gd: {genus: [offset, weighed
// answers]}}. Difficulty 0 = average photo, met for the first time; +1 = clearly harder. photos serves the total (unit
// offset + residual); gd the offsets, the prior of a photo nobody has answered yet (model.js photoDiff).
// conf: per pair of genera (A before B alphabetically), how often one was shown with the other among the choices, and
// how often the other was answered, among the answers that logged their choices; a typed miss (|t, no choices: another
// unit's name written from memory) counts as offered once and mixed up (core.js confAdd, the one rule of both). The app
// turns it into confusion scores (core.js confScore); core.js confusionOf counts the same (tests/core.test.js compares
// them).
// Who rates the photos and the confusions: players, devices that never signed in included, whose answers show they
// really play: TRUST.N answers or more (per player, not per photo), right clearly above chance (one-sided z of at least
// TRUST.Z against each question's guess rate). Bots and random clicking stay out; nobody's own progress, level or
// leaderboard place changes. core.js trustOf is the same rule.
const TRUST = {N: 10, Z: 1.645};
// A player's trust counters [answers, right, sum of guess rates, sum of their variances], one answer added (kept per
// player in the pooled stats' snapshot, statsFold_), and whether they make the player trusted (TRUST).
const trustAdd_ = (t, ok, g) => { t[0]++; t[1] += ok; t[2] += g; t[3] += g * (1 - g); return t; };
const trustOk_ = t => !!t && t[0] >= TRUST.N && (t[1] - t[2]) / Math.sqrt(t[3]) >= TRUST.Z;
function trusted_(rows){  // rows: [who, right 0|1, mode, anonymous, choices]
  const T = Object.create(null), out = Object.create(null);  // keyed by names, no inherited entry
  rows.forEach(([w, ok, m, an, ch]) => trustAdd_(T[w] = T[w] || [0, 0, 0, 0, an], ok, CORE_.guessOf(m, ch)));
  Object.keys(T).forEach(w => { out[w] = trustOk_(T[w]); });
  return out;
}
// The pooled stats as a fold, one answer at a time, so the whole log (stats_) and a few new rows at a time
// (statsFold_) run the very same steps. An answer as the fold reads it (a "mini row"): [tab row, time ms, player key,
// unit shown, answered, right 0|1, mode, photos, logged expectation (null when none), choices, seconds (null when none),
// enlarged (0, 1, null when not logged), rank asked (the subject's when the row has none, as readAnswers serves it)].
// The player key is the lower-case name in stats_, the admin's anonymous id (aid_)
// in the snapshot, which never holds a name (rule D2).
const tOf_ = r => new Date(r[1]).getTime() || 0;  // an unreadable time sorts first
const zm_ = x => x === '' || x == null ? null : Number(x) === 1 ? 1 : Number(x) === 0 ? 0 : null;
const statsMini_ = (r, row, w) => [row, tOf_(r), w, String(r[2] || ''), String(r[3]), Number(r[4]) ? 1 : 0, String(r[5]), String(r[6]), numOrNull_(r[8]), String(r[11] || ''), numOrNull_(r[12]), zm_(r[13]), rankOf_(r)];
const rankOf_ = r => String(r[18] || '') || (CORE_.SUBJECTS.find(S => S.id === CORE_.rowSubject(r)) || {}).rank || '';
// Oldest first, the tab's order between equal times.
const statsOrder_ = (a, b) => a[1] - b[1] || a[0] - b[0];
const nul_ = () => Object.create(null);
// An empty fold. at: when its last run started; dirty: the mark of the last rewrite of the log it saw (statsDirty_);
// roster, sx: the roster time (rosterAt_) and the ids left out of the
// statistics (sxSet_) it is built with; cause: why it was (re)built, built: when; why: the same until it is caught up,
// then ''; runs: the runs since. sid: the subject whose answers it folds (statsSid_). D: the admin ids of
// the answers a deleted account left ("~deleted <id>"), which rate the photos but get no ability in the admin's reply
// (stats_ ras, statsAdmin_). P, PG, G, R, H, mem, I, N, tm: the photo Elo's state (core.js photoEloNew; tm the photos'
// time terms: per player their timed answers and enlarging habit, by admin id; per photo its sums), blanked with the
// rest of the fold (statsDirty_, rule D7).
function statsNew_(roster, sx, at, why, sid){
  const E = CORE_.photoEloNew();
  return {f: STATS.FMT, v: VERSION, sid: statsSid_(sid), at: at, dirty: '', built: at, cause: why, why: why, runs: 0, roster: roster, sx: sx, c: 0, id: '', h: null, pf: '',
    T: nul_(), U: nul_(), P: E.P, PG: E.PG, G: E.G, R: E.R, H: E.H, conf: nul_(), mem: E.mem, I: E.I, N: E.N,
    skip: {excluded: 0, photos: 0}, L: nul_(), D: nul_(), tm: E.tm, pend: []};
}
// One answer folded into S (m: a mini row, in time order). tr: its player rates the photos (trusted, not left out);
// ex: its player is left out of the statistics; idx: the game photos (photoIdx_). The rules are stats_'s (above):
// confusions and format points from trusted players, then the photo Elo (core.js photoEloStep, the admin's replay the
// same), with the photo check (photoCheck_: an answer whose photos are of another unit rates no photo and no memory).
function statsStep_(S, m, tr, ex, idx){
  const sg = m[3], sa = m[4], ok = m[5], mode = m[6], fs = m[7].split(/\s+/).filter(Boolean), ch = m[9];
  // The pairs by core.js confAdd, the one rule of the admin's confusionOf too: a typed miss counts as offered once and mixed up.
  if (tr) CORE_.confAdd(S.conf, sg, sa, ok, mode, ch);
  // Each question format's offset is fitted on the trusted answers' points (core.js fmtPoint, fmtFit).
  if (tr && sg) { const p = CORE_.fmtPoint(mode, m[8], ch, ok); if (p) (S.L[p[0]] = S.L[p[0]] || []).push(p.slice(1)); }
  if (ex) S.skip.excluded++;
  if (!fs.length) return;
  // A snapshot's pending rows from before the time terms lack seconds, enlarged and rank: none.
  const a = {w: m[2], g: sg, ok: ok, m: mode, fs: fs, ch: ch, rk: m[12] === undefined ? '' : m[12], sec: m[10] === undefined ? null : m[10], zm: m[11] === undefined ? null : m[11]};
  if (CORE_.photoEloStep(S, a, tr, (u, f) => photoCheck_(idx, S.sid, u, f))) S.skip.photos++;
}
// What a fold serves: {ok, photos: {file: [difficulty, weighed answers, weighed right, answers, unit]}, conf, mem, memn, gd,
// fmt}, the public ?stats=1 reply (stats_ adds ras and skip for the admin). A photo with a time term carries three more
// numbers (core.js ptimeInto: the time term, the enlargement term, the information), which the app adds to the photo's
// difficulty (model.js photoDiff).
// [difficulty, weighed answers, weighed right, answers, unit]: the 4th is the plain count of the answers that rated the
// photo, for the admin's filters (a photo answered once weighs under 1). The difficulty served is the photo's total, its
// genus's offset + its residual; gd the offsets. The 5th, the unit whose offset is in that total (PG): a photo shared by
// units of different ranks (a fish family and its scientific genus) is rated under the last unit that
// rated it, so the app swaps that unit's offset for the one of the unit it asks (model.js photoDiff). A coral photo has
// one genus: no change, unless it was rated last under a genus it has since left (moved or renamed).
function statsOut_(S){
  const out = {ok: true, photos: nul_(), conf: S.conf, mem: S.mem.map(x => Math.round(x * 100) / 100), memn: S.N.map(x => Math.round(x * 10) / 10), gd: nul_(), fmt: CORE_.fmtFit(S.L)};
  Object.keys(S.P).forEach(f => { const p = S.P[f]; out.photos[f] = [Math.round(((S.G[S.PG[f]] || [0])[0] + p[0]) * 100) / 100, Math.round(p[2] * 10) / 10, Math.round(p[1] * 10) / 10, p[3], S.PG[f]]; });
  CORE_.ptimeInto(out.photos, S.tm);
  Object.keys(S.G).forEach(n => out.gd[n] = [Math.round(S.G[n][0] * 100) / 100, Math.round(S.G[n][1] * 10) / 10]);
  return out;
}
// read: true where no script lock is held (the public stats, readStats): the game pools are read from GitHub
// when not cached (pools_); otherwise (a replay under the lock) only the cached pools are used, so nothing is fetched
// under the lock (the pools are warmed by the public stats every app asks for, and by the admin's player list).
// The stats are cached with chk: 1 once their photos were checked against every subject's pool (a read, or every pool
// cached); stats made under the lock with a pool not cached yet are cached with chk: 0, which a read never takes: it
// reads the pools and makes them again, and a replay under the lock takes them as they are.
// The whole log folded in one go (statsStep_, statsOut_); the public ?stats=1 is served from the snapshot the trigger
// folds a few rows at a time (statsServed_, statsFold_) and comes here only while there is none.
// sid: the subject whose answers are rated (statsSid_: the corals by default), each with the same rules over its own
// rows (subjRows_) and its own cache (statsKey17_).
// Cached 10 minutes (statsKey17_), in parts (cacheBigPut_: the corals' result is over the cache's 100 KB a value), under
// the stamp of the log it was made from (statsStamp_): a hit is taken only while the Answers tab has the same last row
// and the same mark of its last rewrite (STATS.DIRTY), so an answer saved, a row moved or deleted, or a one-shot rewrite
// is never served stale; a delete, merge, archive or a change of who is left out drops it too (rosterChanged_, anonDelete).
function stats_(read, sid){
  sid = statsSid_(sid);
  // Every map keyed by a photo, unit or name has no prototype (Object.create(null)), so an id
  // such as constructor or __proto__ logged before word_ refused them is an entry like any other, never an inherited one.
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Answers'), out = {ok: true, photos: nul_(), ras: {}, conf: nul_(), mem: CORE_.MEM.PRIOR.slice(), memn: [0, 0, 0, 0], gd: nul_(), fmt: {}};
  const cache = CacheService.getScriptCache(), mark = statsMark_(), hit = statsHit_(cache, sid, statsStamp_(sh ? sh.getLastRow() : 0, mark));
  if (hit) { let v = null; try { v = JSON.parse(hit); } catch (e) {} if (v && (!read || v.chk)) return v; }  // unreadable: made again
  const t0 = Date.now();  // a build is timed (the Timings tab), its read of the Answers tab apart
  if (!sh || sh.getLastRow() < 2) return out;
  // One player whatever the capitalisation of the name (find_ and hash_ match names case-blind; aid_ lowercases too).
  const rows = subjRows_(sid).filter(r => r[0]), M = rows.map((r, i) => statsMini_(r, i, lc_(r[0]))).sort(statsOrder_);
  const trust = trusted_(M.map(m => [m[2], m[5], m[6], m[2].indexOf('~anon ') === 0, m[9]]));
  // The players and devices the admin left out of the statistics (sxSet_) count as untrusted: they rate nothing.
  const salt = anonSalt_(), sx = sxSet_(), EX = nul_(), isEx = w => sx.size > 0 && (w in EX ? EX[w] : (EX[w] = sx.has(aid_(w, salt))));
  Object.keys(trust).forEach(w => { if (trust[w] && isEx(w)) trust[w] = false; });
  // An answer whose photos are of another unit (photoCheck_ 'other') rates no photo and no photo memory.
  const idx = (() => { try { return photoIdx_(read ? undefined : true); } catch (e) { return null; } })();  // every subject's; fetched only when read
  out.chk = read || (idx && idx.n >= CORE_.SUBJECTS.filter(S => S.pool).length) ? 1 : 0;  // a pool missing under the lock: 0
  const S = statsNew_(0, [], t0, '', sid);
  M.forEach(m => statsStep_(S, m, !!trust[m[2]], isEx(m[2]), idx));
  const o = statsOut_(S);
  ['photos', 'conf', 'mem', 'memn', 'gd', 'fmt'].forEach(k => { out[k] = o[k]; });
  out.skip = S.skip;
  // The answers a deleted account left ("~deleted <id>") rate the photos, never a player: no ability for them.
  const arch = archivedSet_();  // an archive's answers rate the photos, never a player either
  Object.keys(S.R).forEach(n => { if (n.indexOf('~deleted ') !== 0 && !arch.has(n)) out.ras[aid_(n, salt)] = [Math.round(S.R[n][0] * 100) / 100, S.R[n][1]]; });
  // Stamped with the rows it read (ROWS_LAST_: answerRows_) and the mark read before them: a rewrite meanwhile misses.
  try { cacheBigPut_(cache, statsKey17_(sid), statsStamp_(ROWS_LAST_, mark) + JSON.stringify(out), STATS.OWN_TTL); } catch (err) {}
  tim_('stats build', t0, rows.length, LOG.length);
  return out;
}
// stats_'s cache: its value is the stamp (the Answers tab's last row and the rewrite mark, then a newline) and the
// JSON; the JSON only when the stamp is the log's now, else null (a value from before the stamp has none: missed too).
const statsMark_ = () => { try { return String(PropertiesService.getScriptProperties().getProperty(STATS.DIRTY) || ''); } catch (e) { return '?' + Math.random(); } };
const statsStamp_ = (last, mark) => last + ':' + mark + '\n';
function statsHit_(c, sid, stamp){
  try { const v = cacheBigGet_(c, statsKey17_(sid)); return v && v.indexOf(stamp) === 0 ? v.slice(stamp.length) : null; } catch (e) { return null; }
}

// The pooled stats built incrementally (docs/ARCHITECTURE.md "Progress sync (Google Sheet)"): the photo stats the app
// asks for (?stats=1) are not made from a read of the whole Answers tab at each request (the read grows with the log,
// and the cache holds 100 KB a value): the 15-minute trigger folds the new rows into a snapshot, a few thousand at a
// time, and the request reads the snapshot.
// Exactly what stats_ makes from the whole log, run for run (tests/statsfold.test.js), which takes care: stats_ reads the
// answers oldest first by their time, not in the tab's order, decides who is trusted on each player's whole log, leaves
// out the ids sxSet_ lists and checks the photos against today's game pools. So the fold keeps two parts:
// - settled: the answers older than STATS.LAG (a day) at the run that settled them, folded once, in time order;
// - pending: the newer ones, kept as mini rows and folded again on top of the settled part at each run, for what is
//   served (they may still be overtaken by a slower device's answers, or move a player's trust).
// The fold starts again from the first row (a rebuild, in the same bounded steps, over as many runs as it takes) when
// what it settled no longer holds: an answer logged older than what is settled (a device a day late), a player with
// settled answers whose trust flips, the ids left out of the statistics changed, a game pool changed for a photo already
// folded (statsPoolFp_), the Answers tab rewritten (a sign-in's anonymous answers moved to the name, a merge, a delete, a
// one-shot migration: statsDirty_), a new script version, the snapshot missing or unreadable, the cursor's row no longer
// the one it read. Meanwhile the last snapshot is served (same version, at most STATS.AGE old), and none at all after a
// delete, merge or archive (rosterChanged_: statsDirty_ drops it), when ?stats=1 makes stats_.
// The tab (STATS.TAB): row 2 the reply served (no player data: what ?stats=1 always sent), row 3 the fold (Note: when
// and why it was built), each JSON in CHUNK-character cells from column G. The fold holds, by admin id (aid_, never a
// name, rule D2), what the rules need per player: trust counters, ability, photo memory buckets, timed answers and
// enlarging habit (tm), and the pending answers (their unit, answer, mode, photos, choices, expectation, seconds,
// enlarged). It is internal and versioned (STATS.FMT): no other code
// reads it, and a new format rebuilds it. Rule D7: any delete, merge or archive (rosterChanged_) blanks it at once
// (statsDirty_), before the next run builds it again without the account. The cursor is mirrored in the Script Property
// STATS.PROP; the two disagreeing (a run cut between its writes) rebuild too.
// Every subject with game photos (core.js SUBJECTS pool) has its own fold, snapshot and reply, made by the same rules
// over its own answers (stats_(read, sid)): its tab (statsTab_: Stats for the corals, "Stats Fish"), its cursor
// (statsProp_), its cache (statsCacheKey_), served by ?stats=1&s=<subject> (the corals without s). One mark of a
// rewrite of the log (STATS.DIRTY) for all of them, and every subject's fold blanked by a delete, merge or archive.
// The other readers of stats_ read the snapshot too, and make stats_ only when it is not served (missing, stale,
// another version, older than the last delete, merge or archive): the admin's readStats (statsAdmin_: row 2 and row 4,
// the admin part, each player's ability by admin id and the answers left out, written by the same run), the replays
// (rplMake_, replayedAll_: statsServed_). Row 4 holds admin ids only, never a name (rule D2), and is blanked with rows 2
// and 3 (statsDirty_, rule D7).
const STATS = {TAB: 'Stats', HEAD: ['Part', 'Version', 'Updated', 'Rows', 'Roster', 'Note', 'Data'], FMT: 4, LAG: 864e5, ROWS: 2000, RUN_ROWS: 30000, BUDGET: 60000, UNTIL: 240000, AGE: 36e5, TTL: 1200, OWN_TTL: 600, LOCK_MS: 10000, PROP: 'STATS_FOLD', DIRTY: 'STATS_DIRTY', ON: true};
const STATS_DATA = STATS.HEAD.length - 1;  // the first chunk's index (column G)
// The subjects with pooled stats (those with game photos), and the one a request or a call names: the corals when it
// names none or one without photos.
const statsSubjects_ = () => CORE_.SUBJECTS.filter(S => S.pool).map(S => S.id);
const statsSid_ = sid => (statsSubjects_().indexOf(String(sid || '')) >= 0 ? String(sid) : CORE_.replaySubject());
const statsMain_ = sid => statsSid_(sid) === CORE_.replaySubject();
const statsTab_ = sid => (statsMain_(sid) ? STATS.TAB : STATS.TAB + ' ' + CORE_.subjectOf(statsSid_(sid)).name);
const statsProp_ = sid => (statsMain_(sid) ? STATS.PROP : STATS.PROP + '_' + statsSid_(sid));
const statsCacheKey_ = sid => 'statsS' + VERSION + (statsMain_(sid) ? '' : ':' + statsSid_(sid));
const statsKey17_ = sid => 'stats17:' + ckey_(CORE_.subjectOf(statsSid_(sid)));  // stats_'s own cache, a key per subject and per form of its units (the corals' was 'stats17' until their switch)
// Writes one part (row 2 served, row 3 the fold): its cells, then the JSON in CHUNK-character cells, each with a
// leading ' so Sheets keeps it as text (never a number, a date or a formula), cells left over from a longer one blanked.
function statsPut_(sh, row, meta, json){
  const out = meta.slice();
  for (let i = 0, j = 0; i < json.length; i = j) {
    j = Math.min(json.length, i + CHUNK);
    if (j < json.length && /[\ud800-\udbff]/.test(json.charAt(j - 1))) j--;  // never a character cut in two
    out.push("'" + json.slice(i, j));
  }
  const old = sh.getLastColumn();
  while (out.length < old) out.push('');
  // A new tab has 26 columns: the cells a longer JSON needs are added first (getRange can't reach past the grid).
  if (sh.getMaxColumns && sh.getMaxColumns() < out.length) sh.insertColumnsAfter(sh.getMaxColumns(), out.length - sh.getMaxColumns());
  sh.getRange(row, 1, 1, out.length).setValues([out]);
}
// The fold as JSON and back: a number JSON cannot hold (an infinite guess rate from a mode such as quiz|k0, which only a
// tampered app sends) is kept as '~Infinity', '~-Infinity' or '~NaN' (no unit, mode or photo holds a ~), so a run
// reads back exactly what the last one wrote.
const statsJson_ = S => JSON.stringify(S, (k, v) => (typeof v === 'number' && !isFinite(v) ? '~' + v : v));
const STATS_NUM = {'~Infinity': Infinity, '~-Infinity': -Infinity, '~NaN': NaN};
// One part read: {meta: its first cells, json}; null when the row is empty.
function statsGet_(sh, row){
  if (!sh || sh.getLastRow() < row) return null;
  const w = sh.getLastColumn();
  if (w <= STATS_DATA) return null;
  const v = sh.getRange(row, 1, 1, w).getValues()[0];
  return {meta: v.slice(0, STATS_DATA), json: v.slice(STATS_DATA).map(String).join('')};
}
// The fold as written (statsFold_), its maps without a prototype again; null when missing or unreadable.
function statsLoad_(sh){
  try {
    const g = statsGet_(sh, 3);
    if (!g || String(g.meta[0]) !== 'state') return null;
    const S = JSON.parse(g.json, (k, v) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(STATS_NUM, v) ? STATS_NUM[v] : v));
    if (!S || typeof S !== 'object' || !Array.isArray(S.pend) || typeof S.c !== 'number' || !S.tm || typeof S.tm !== 'object' || !Array.isArray(S.tm.A)) return null;
    const re = o => { const x = nul_(); Object.keys(o || {}).forEach(k => { x[k] = o[k]; }); return x; };
    ['T', 'U', 'P', 'PG', 'G', 'R', 'H', 'conf', 'L', 'D'].forEach(k => { S[k] = re(S[k]); });
    Object.keys(S.H).forEach(w => { S.H[w] = re(S.H[w]); });
    ['Z', 'F', 'Q', 'P'].forEach(k => { S.tm[k] = re(S.tm[k]); });
    return S;
  } catch (e) { return null; }
}
// What the photo check (photoCheck_) reads for the photos already folded: their entries in the game pools and the
// subject's parent units. A change there rebuilds (another answer may now rate a photo, or no longer).
function statsPoolFp_(S, idx){
  const sid = S.sid, v = idx ? [own_(idx.up, sid) || null, Object.keys(S.P).sort().map(f => own_(idx.at, f) || 0)] : null;
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(v), Utilities.Charset.UTF_8));
}
// The Answers tab was rewritten (relabel_, dropRows_, a one-shot migration): the fold starts again at the next run.
// all (rosterChanged_: an account left normal operation, or who is left out of the statistics changed; anonDelete):
// the fold's player data is blanked now (rule D7) and the snapshot served goes too, so ?stats=1 makes stats_ until the
// fold is rebuilt; every subject's, the admin part (row 4) too.
function statsDirty_(all){
  try { PropertiesService.getScriptProperties().setProperty(STATS.DIRTY, Date.now() + ':' + Math.random()); } catch (e) {}  // a new mark each time
  if (!all) return;
  statsSubjects_().forEach(sid => {
    try {
      const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(statsTab_(sid)), w = sh ? sh.getLastColumn() : 0;
      [2, 3, 4].forEach(r => { if (w && sh.getLastRow() >= r) sh.getRange(r, 1, 1, w).setValues([new Array(w).fill('')]); });
    } catch (e) {}
    try { CacheService.getScriptCache().remove(statsCacheKey_(sid)); } catch (e) {}
  });
}
// A part of the snapshot that may be served (g: statsGet_; part: its first cell): made by this version, at most
// STATS.AGE ago (the trigger runs every 15 minutes) and after the last delete, merge or archive (rosterAt_).
const statsOk_ = (g, part) => !!g && String(g.meta[0]) === part && Number(g.meta[1]) === VERSION &&
  Date.now() - (new Date(g.meta[2]).getTime() || 0) <= STATS.AGE && Number(g.meta[4]) >= rosterAt_();
// The public stats from the snapshot: cached (statsCacheKey_, in parts: cacheBigPut_), else row 2 of the tab when it
// may be served (statsOk_). null otherwise: the caller makes stats_. sid: the subject (statsSid_). Also what the
// replays read (rplMake_, replayedAll_): it reads no pool and takes no lock.
function statsServed_(sid){
  if (!STATS.ON) return null;
  const c = CacheService.getScriptCache(), key = statsCacheKey_(sid);
  try { const hit = cacheBigGet_(c, key); if (hit) return JSON.parse(hit); } catch (e) {}
  try {
    const t0 = Date.now(), sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(statsTab_(sid)), g = statsGet_(sh, 2);
    if (!statsOk_(g, 'served')) return null;
    const o = JSON.parse(g.json);
    if (!o || typeof o !== 'object' || !o.photos) return null;
    tim_('read Stats', t0, Number(g.meta[3]) || '', '');
    try { cacheBigPut_(c, key, g.json, STATS.TTL); } catch (e) {}
    return o;
  } catch (e) { return null; }
}
// The admin's readStats from the snapshot, exactly what stats_(true, sid) sends (tests/statsfold.test.js): the
// reply served (row 2) with the admin part the same run wrote (row 4; both carry the run's start in Note): each player's
// ability by admin id less those of a deleted account's answers (the fold's D) and less the players archived now (stats_
// leaves both out by name: archivedSet_), and the answers left out (skip). Read from the tab, never cached (the admin
// asks rarely, and a delete has no cache to drop). null when either part may not be served (statsOk_), they are from two
// runs, or the log is empty (stats_ then sends no skip): the caller makes stats_(true, sid).
function statsAdmin_(sid){
  if (!STATS.ON) return null;
  try {
    const t0 = Date.now(), sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(statsTab_(sid)), g = statsGet_(sh, 2), a = statsGet_(sh, 4);
    if (!statsOk_(g, 'served') || !statsOk_(a, 'admin') || !String(g.meta[5]) || String(a.meta[5]) !== String(g.meta[5]) || !Number(g.meta[3])) return null;
    const o = JSON.parse(g.json), x = JSON.parse(a.json);
    if (!o || typeof o !== 'object' || !o.photos || !x || typeof x.ras !== 'object' || !x.ras || !x.skip) return null;
    const salt = anonSalt_(), arch = new Set([...archivedSet_()].map(n => aid_(n, salt))), ras = {};
    Object.keys(x.ras).forEach(k => { if (!arch.has(k)) ras[k] = x.ras[k]; });
    tim_('read Stats', t0, Number(g.meta[3]) || '', '');
    return Object.assign(o, {ras: ras, chk: 1, skip: x.skip});
  } catch (e) { return null; }
}
// One run of the fold (the 15-minute trigger: statsFoldRun_). Reads the rows after the cursor, STATS.ROWS at a time,
// at most STATS.RUN_ROWS and STATS.BUDGET ms a run (at least one step); once it has read the whole tab it settles what
// is older than STATS.LAG, folds the rest on top and writes what is served. A run that stops before the end writes its
// progress and the next one goes on. o: sid (the subject, statsSid_); for tests now (the clock the lag reads),
// rows, max, budget. Returns {why: why the fold was started again ('' when not), read, settled, pending, caught: it
// reached the last row, ms}.
function statsFold_(o){
  o = o || {};
  const t0 = Date.now(), now = typeof o.now === 'number' ? o.now : t0, B = o.rows || STATS.ROWS, cap = o.max || STATS.RUN_ROWS, budget = o.budget || STATS.BUDGET;
  const sid = statsSid_(o.sid), PROP = statsProp_(sid), KEY = statsCacheKey_(sid);
  // The rows stats_ reads for the subject (subjRows_: never a surprise card's; answerRows_: no reserved word).
  const mine = r => !!r[0] && !protoRow_(r) && CORE_.rowSubject(r) === sid && !CORE_.winkRow(r);
  const ss = SpreadsheetApp.getActiveSpreadsheet(), an = ss.getSheetByName('Answers'), last = an ? Math.max(0, an.getLastRow() - 1) : 0;
  const props = PropertiesService.getScriptProperties(), dirty = () => String(props.getProperty(STATS.DIRTY) || ''), mark = dirty();
  const roster = rosterAt_(), sxL = [...sxSet_()].sort(), sx = new Set(sxL);
  const idx = (() => { try { return photoIdx_(); } catch (e) { return null; } })();  // fetched when not cached: no lock held here
  const tab = sheet_(statsTab_(sid), STATS.HEAD);
  let S = statsLoad_(tab), why = '';
  if (!S) why = 'missing';
  else if (S.f !== STATS.FMT || S.v !== VERSION || S.sid !== sid) why = 'new version';
  else if (S.dirty !== mark) why = 'log rewritten';
  else if (S.roster < roster) why = 'account removed';
  else if (S.sx.join(' ') !== sxL.join(' ')) why = 'left out changed';
  else {
    let m = null;
    try { m = JSON.parse(props.getProperty(PROP) || 'null'); } catch (e) {}
    if (!m || m.c !== S.c || m.at !== S.at) why = 'cursor';
    else if (S.c > last || (S.c && String(an.getRange(S.c + 1, 8).getValue()) !== S.id)) why = 'rows moved';
    else if (statsPoolFp_(S, idx) !== S.pf) why = 'pools changed';
  }
  const reset = w => { why = w; return statsNew_(roster, sxL, t0, w, sid); };
  if (why) S = reset(why);
  const salt = anonSalt_(), K = nul_(), key = n => K[n] = K[n] || aid_(n, salt);
  const width = an && an.getMaxColumns ? Math.min(READ_W, an.getMaxColumns()) : READ_W;
  const more = () => S.c < last && read < cap && (!read || Date.now() - t0 < budget);
  let read = 0, settled = 0, caught = false, served = null, admin = null, tr = null;
  for (;;) {
    while (more()) {
      const k = Math.min(B, last - S.c);
      let v = an.getRange(S.c + 2, 1, k, width).getValues();
      if (width < READ_W) v = v.map(r => r.concat(new Array(READ_W - width).fill('')));
      read += k;
      const fresh = [];
      let late = false;
      // A deleted account's answers marked on this fold (D), not in K, which outlives a reset.
      v.forEach((r, i) => { if (!mine(r)) return; const w = lc_(r[0]), m = statsMini_(CORE_.idRowKept(r), S.c + 2 + i, key(w)); if (w.indexOf('~deleted ') === 0) S.D[m[2]] = 1; if (S.h !== null && m[1] < S.h) late = true; fresh.push(m); });
      if (late) { S = reset('late answer'); continue; }
      fresh.forEach(m => S.pend.push(m));
      S.c += k;
      S.id = String(v[k - 1][7]);
    }
    if (S.c < last) break;  // the next run goes on
    // Every row read: each pending player's trust on their whole log (settled counters, then their pending rows in order).
    const L = S.pend.sort(statsOrder_), T2 = nul_();
    L.forEach(m => trustAdd_(T2[m[2]] = T2[m[2]] || (S.T[m[2]] || [0, 0, 0, 0]).slice(), m[5], CORE_.guessOf(m[6], m[9])));
    tr = x => trustOk_(T2[x]) && !sx.has(x);
    if (Object.keys(T2).some(x => x in S.U && !!S.U[x] !== tr(x))) { S = reset('trust changed'); if (more()) continue; break; }
    const H = Math.max(S.h === null ? -Infinity : S.h, now - STATS.LAG);
    while (settled < L.length && L[settled][1] < H) {
      const m = L[settled++], x = m[2];
      trustAdd_(S.T[x] = S.T[x] || [0, 0, 0, 0], m[5], CORE_.guessOf(m[6], m[9]));
      S.U[x] = tr(x) ? 1 : 0;
      statsStep_(S, m, tr(x), sx.has(x), idx);
    }
    S.pend = L.slice(settled);
    S.h = H;
    caught = true;
    break;
  }
  S.at = t0;
  S.dirty = mark;
  S.runs++;
  S.pf = statsPoolFp_(S, idx);
  const built = S.why;
  if (caught) S.why = '';
  const json = statsJson_(S);
  if (caught) {
    S.pend.forEach(m => statsStep_(S, m, tr(m[2]), sx.has(m[2]), idx));
    served = JSON.stringify(statsOut_(S));
    // The admin part (statsAdmin_): the abilities as stats_ rounds them, and skip, with the pending answers too.
    const ras = {};
    Object.keys(S.R).forEach(x => { if (!(x in S.D)) ras[x] = [Math.round(S.R[x][0] * 100) / 100, S.R[x][1]]; });
    admin = JSON.stringify({ras: ras, skip: S.skip});
  }
  // The reply kept by its stamp (statsKeepPlan_), prepared before the lock: a delta on the last one kept, or whole.
  let keep = null;
  if (served !== null) { try { keep = statsKeepPlan_(tab, served); } catch (e) { keep = null; } }
  // Written under the script lock, which every rewrite of the log and every delete, merge or archive
  // holds: one of them while this run read the log, or now, and nothing is written (what this run folded is stale; the
  // next run rebuilds), so a fold never puts back what a delete just blanked (rule D7). The lock busy: the next run.
  const stale = {why: why, read: read, settled: settled, pending: S.pend.length, caught: false, ms: Date.now() - t0, stale: true};
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(STATS.LOCK_MS)) return stale;
  try {
    if (dirty() !== mark || rosterAt_() > S.roster) return stale;
    const note = 'built from ' + new Date(S.built).toISOString() + ' (' + S.cause + '), ' + S.runs + ' run' + (S.runs === 1 ? '' : 's') + (caught ? '' : ', going on');
    statsPut_(tab, 3, ['state', VERSION, new Date(), S.c, S.roster, note], json);
    props.setProperty(PROP, JSON.stringify({c: S.c, at: S.at, v: VERSION}));
    if (served !== null) {
      // Both parts stamped with the run (Note), so the admin's reader never mixes two runs.
      const at = new Date(), stamp = 'run ' + t0;
      statsPut_(tab, 4, ['admin', VERSION, at, S.c, S.roster, stamp], admin);
      statsPut_(tab, 2, ['served', VERSION, at, S.c, S.roster, stamp], served);
      try { cacheBigPut_(CacheService.getScriptCache(), KEY, served, STATS.TTL); } catch (e) {}
      if (keep) { try { statsKeepPut_(tab, keep, S.c, S.roster); } catch (e) {} }  // a failure costs the reply nothing
    }
  } finally { lock.releaseLock(); }
  tim_('stats fold', t0, read, LOG.length);
  return {sid: sid, why: why, built: built, read: read, settled: settled, pending: S.pend.length, caught: caught, rows: S.c, ms: Date.now() - t0, runs: S.runs};
}
// From the 15-minute trigger (autoUpdate, when up to date, after the leaderboard's replays): one run of the fold, unless
// the trigger run is already long (STATS.UNTIL from its start: the next run folds). The Deploy log says when a build
// for a new version (or the first) is complete, and a failure. Each subject's fold in turn (statsSubjects_), the next
// one only while the run is not long.
function statsFoldRun_(log){
  if (!STATS.ON) return;
  statsSubjects_().forEach(sid => {
    if (Date.now() - TIM_.t0 > STATS.UNTIL) return;
    const name = CORE_.subjectOf(sid).name.toLowerCase();
    try {
      const r = statsFold_({sid: sid});
      if (r.caught && (r.built === 'missing' || r.built === 'new version')) log('pooled stats (' + name + '): snapshot built for v' + VERSION + ' (' + r.rows + ' answer rows, ' + r.runs + ' run' + (r.runs === 1 ? '' : 's') + ', last one ' + r.ms + ' ms)');
    } catch (e) { log('pooled stats (' + name + ') fold failed: ' + e.message); }
  });
}
// The replies kept (REE-516; docs/decisions/2026-12-12-offer-replay-inputs-kept.md). Each reply the fold writes to be served (row 2) is
// kept once, by its stamp (keptStamp_), in the subject's own tab from row KEPT.FROM down, so an offline replay of the
// offers (REE-462) can give a device the pooled statistics it held: the selection record's ps (model.js statsStamp)
// names them. Read offline only (tools/sheetdata/statskept.js): nothing served, scored or replayed reads them.
// A kept row: Part "kept", Version, Updated (when kept, as ISO text to the millisecond, which a read of formatted
// values keeps), Rows and Roster (the fold's, as row 2), Note (the stamp, then
// " on <stamp>" for a delta, then the characters of its text), then from column G the text as gzip in base64 (zip64_),
// in cells as row 2's. The text is the reply whole, or a delta on the reply kept just before it (keptDelta_: the
// photos, pairs and unit offsets that changed or went, a photo moved only by its unit's offset as one character, the
// rest whole) when that is under half its length and gives back the reply to the character (keptApply_); whole again
// after KEPT.CHAIN deltas. Retention (statsKeepTrim_): KEPT.CHARS characters of text a subject, KEPT.DAYS days and
// KEPT.MAX rows at most, the oldest dropped first, the first row left written whole. The budget keeps the rows near 8%
// of the spreadsheet's text (docs/spec/sync.md "The replies kept"). The reply holds no
// player (rule D2): photo ratings, pairs, offsets, photo memory and format offsets pooled over every answer; a delete,
// merge or archive leaves the kept rows as they are (rule D7: the pooled photo statistics) and blanks rows 2 to 4.
// Measured on the sheet: the corals' reply about 200,000 characters, the fish's about 556,000; gzip in base64 takes
// about 23% of that (the fish's: about 127,000 characters, 3 cells; docs/spec/sync.md "The replies kept").
const KEPT = {FROM: 5, PART: 'kept', DAYS: 30, MAX: 3000, CHARS: 300000, CHAIN: 200, HALF: 0.5};
const keptStamp_ = json => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, json, Utilities.Charset.UTF_8)).replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
const zip64_ = t => Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(t, 'application/json')).getBytes());
// The maps a delta names by entry; every other part of the reply is in it whole.
const KEPT_MAPS = ['photos', 'conf', 'gd'];
const keptMap_ = (o, k) => KEPT_MAPS.indexOf(k) >= 0 && !!o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]);
// A photo entry whose only change is its served difficulty (its first number) moved by s hundredths: the move of its
// unit's offset, which moves every photo of the unit (statsOut_: the offset plus the photo's residual). keptShift_: s,
// or null when anything else changed; keptShifted_: the entry moved by s.
const keptShifted_ = (o, s) => [Math.round(o[0] * 100 + s) / 100].concat(o.slice(1));
function keptShift_(o, n){
  if (!Array.isArray(o) || !Array.isArray(n) || o.length !== n.length || typeof o[0] !== 'number' || typeof n[0] !== 'number') return null;
  const s = Math.round((n[0] - o[0]) * 100);
  return JSON.stringify(keptShifted_(o, s)) === JSON.stringify(n) ? s : null;
}
// b as a delta on a (both parsed replies): {k: b's keys in order, m: {map: [entries set, keys gone, moves]}, o: the rest
// whole}. moves, for photos only: {unit: [k, one character per photo of the unit in a's order: '-' none, '0' to '9' its
// difficulty moved by k plus that many hundredths]}, so a unit whose offset moved costs a character a photo, not its
// entries (the fish's reply holds about 7,000 photos; a window's answers move the offsets of the units they answer).
function keptDelta_(a, b){
  const d = {k: Object.keys(b), m: {}, o: {}}, has = (o, x) => Object.prototype.hasOwnProperty.call(o, x);
  d.k.forEach(k => {
    if (!(keptMap_(a, k) && keptMap_(b, k))) { d.o[k] = b[k]; return; }
    const A = a[k], B = b[k], set = nul_(), gone = [], mv = nul_(), S = nul_();
    Object.keys(B).forEach(x => {
      if (has(A, x) && JSON.stringify(A[x]) === JSON.stringify(B[x])) return;
      const s = k === 'photos' && has(A, x) ? keptShift_(A[x], B[x]) : null;
      if (s === null) set[x] = B[x]; else S[x] = s;
    });
    Object.keys(A).forEach(x => { if (!has(B, x)) gone.push(x); });
    if (k === 'photos') {
      const U = nul_();  // per unit, its photos in a's order
      Object.keys(A).forEach(x => { const u = Array.isArray(A[x]) ? String(A[x][4]) : ''; (U[u] = U[u] || []).push(x); });
      Object.keys(U).forEach(u => {
        const L = U[u].filter(x => x in S);
        if (!L.length) return;
        const k0 = Math.min.apply(null, L.map(x => S[x]));
        mv[u] = [k0, U[u].map(x => (x in S && S[x] - k0 <= 9 ? String(S[x] - k0) : '-')).join('')];
        L.forEach(x => { if (S[x] - k0 > 9) set[x] = B[x]; });
      });
    }
    d.m[k] = Object.keys(mv).length ? [set, gone, mv] : [set, gone];
  });
  return d;
}
// The reply a delta d gives on a: each map's entries in a's order, those moved (photos), those set changed in place,
// the new ones after them.
function keptApply_(a, d){
  const out = {};
  d.k.forEach(k => {
    if (!Object.prototype.hasOwnProperty.call(d.m, k)) { out[k] = d.o[k]; return; }
    const x = nul_(), A = a[k] || {}, set = d.m[k][0], mv = d.m[k][2] || {}, at = nul_();
    Object.keys(A).forEach(y => { x[y] = A[y]; });
    Object.keys(A).forEach(y => {
      const u = Array.isArray(A[y]) ? String(A[y][4]) : '';
      if (!Object.prototype.hasOwnProperty.call(mv, u)) return;
      const i = at[u] = (at[u] || 0) + 1, c = mv[u][1].charAt(i - 1);
      if (c && c !== '-') x[y] = keptShifted_(A[y], mv[u][0] + Number(c));
    });
    Object.keys(set).forEach(y => { x[y] = set[y]; });
    d.m[k][1].forEach(y => { delete x[y]; });
    out[k] = x;
  });
  return out;
}
// The kept rows of a tab, oldest first: {at: when kept (ms), stamp, on: the stamp a delta applies to ('' when whole)}.
function statsKeptMeta_(sh){
  const last = sh ? sh.getLastRow() : 0;
  if (last < KEPT.FROM) return [];
  return sh.getRange(KEPT.FROM, 1, last - KEPT.FROM + 1, STATS_DATA).getValues().filter(m => String(m[0]) === KEPT.PART).map(m => {
    const n = String(m[5]).split(' '), on = n[1] === 'on' ? n[2] || '' : '';
    return {at: new Date(m[2]).getTime() || 0, v: m[1], rows: m[3], roster: m[4], stamp: n[0], on: on, size: Number(n[on ? 3 : 1]) || 0};
  });
}
// What a run keeps of the reply json it is about to serve, made before the lock: null when a row has its stamp, else
// {stamp, on, z: the text zipped, json}. A delta only on the reply row 2 serves now, when it is the last one kept.
function statsKeepPlan_(sh, json){
  const stamp = keptStamp_(json), K = statsKeptMeta_(sh);
  if (K.some(m => m.stamp === stamp)) return null;
  const last = K.length ? K[K.length - 1] : null, prev = statsGet_(sh, 2);
  let chain = 0;
  for (let i = K.length - 1; i >= 0 && K[i].on; i--) chain++;
  if (last && chain < KEPT.CHAIN && prev && String(prev.meta[0]) === 'served' && keptStamp_(prev.json) === last.stamp) {
    try {
      const a = JSON.parse(prev.json), d = keptDelta_(a, JSON.parse(json)), t = JSON.stringify(d);
      if (t.length < json.length * KEPT.HALF && JSON.stringify(keptApply_(a, d)) === json) return {stamp: stamp, on: last.stamp, z: zip64_(t), json: json};
    } catch (e) {}
  }
  return {stamp: stamp, on: '', z: zip64_(json), json: json};
}
// Writes a plan below the last kept row (under the fold's lock), whole when the row its delta applies to is no longer
// the last one kept. Note: the stamp, " on <stamp>" for a delta, then the characters of its text. The retention runs
// first (statsKeepTrim_), so a failed write never stops it, and the grid gets the row it needs (a new tab has 1,000).
function statsKeepPut_(sh, p, rows, roster){
  if (statsKeptMeta_(sh).some(m => m.stamp === p.stamp)) return;
  try { statsKeepTrim_(sh, p.z.length); } catch (e) {}
  const K = statsKeptMeta_(sh), row = Math.max(KEPT.FROM, sh.getLastRow() + 1);
  const delta = !!p.on && K.length > 0 && K[K.length - 1].stamp === p.on, z = delta || !p.on ? p.z : zip64_(p.json);
  if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), row - sh.getMaxRows());  // getRange can't reach past the grid
  statsPut_(sh, row, [KEPT.PART, VERSION, "'" + new Date().toISOString(), rows, roster, p.stamp + (delta ? ' on ' + p.on : '') + ' ' + z.length], z);
}
// A kept row's text (i: its index among the kept rows), unzipped.
const keptText_ = (sh, i) => unzip_(statsGet_(sh, KEPT.FROM + i).json);
// Drops the oldest kept rows past the retention (before each new row, under the fold's lock): older than
// KEPT.DAYS, beyond KEPT.MAX rows, or while the rows' text passes KEPT.CHARS characters; never the newest. The first row
// left, when a delta, is first written whole: its reply rebuilt from the last whole row before it and the deltas
// between, checked against its stamp (else it goes too, with the deltas after it). Returns the rows dropped.
function statsKeepTrim_(sh, size){
  const K = statsKeptMeta_(sh), now = Date.now(), add = size ? 1 : 0;  // size: the characters of the row about to come
  const over = c => K.length - c + add > KEPT.MAX || now - K[c].at > KEPT.DAYS * 864e5 ||
    K.slice(c).reduce((t, m) => t + m.size, 0) + (size || 0) > KEPT.CHARS;
  let cut = 0;
  // A rewrite adds characters (a delta becomes whole): the budget is checked again after each, until it holds with the
  // first row left whole, or only the newest is left (Codex on #1943).
  for (;;) {
    while (cut < K.length - 1 && over(cut)) cut++;
    if (!cut || !K[cut].on) break;
    let ok = false;
    try {
      let i = cut;
      while (i > 0 && K[i].on) i--;
      if (!K[i].on) {
        let json = keptText_(sh, i);
        for (let j = i + 1; j <= cut; j++) json = JSON.stringify(keptApply_(JSON.parse(json), JSON.parse(keptText_(sh, j))));
        if (keptStamp_(json) === K[cut].stamp) {
          const z = zip64_(json), m = K[cut];
          statsPut_(sh, KEPT.FROM + cut, [KEPT.PART, m.v, "'" + new Date(m.at).toISOString(), m.rows, m.roster, m.stamp + ' ' + z.length], z);
          m.on = '';
          m.size = z.length;
          ok = true;
        }
      }
    } catch (e) { ok = false; }
    if (!ok) { while (cut < K.length - 1 && K[cut].on) cut++; break; }
  }
  if (cut) sh.deleteRows(KEPT.FROM, cut);
  return cut;
}

