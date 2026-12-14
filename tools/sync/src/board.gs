// Progress % of a saved progress over a list of genera: core.js pctOf itself (never a copy: two formulas drift apart):
// the domain-score bar of a genus (core.js barOf), a record not rebuilt yet its moving average s.pg, the exam's steps
// and a passed exam (mx) 100%.
function pctOf_(P, list){ return CORE_.pctOf(P, list); }
const ELO_MIN = 200;
// Public leaderboard: GET ?board=1 → {ok, rows: [[name, progress %, level]]} (a 4th field 1 on the admin's account,
// adminAcct_), every signed-in player with answers who did not opt out (Board 0), ranked by progress then level, so
// players at 100% still rank by skill. Level = the one player level shown everywhere, the app's own global level, the
// th of the '~level' record in the player's saved progress (core.js LEVEL), from ELO_MIN answers of that record (ok +
// ko). Names are public here by design: the app says so and lets each player opt out in its settings (privacy.html).
// Nothing else of the player leaves the sheet. Cached 5 minutes.
// One leaderboard per subject, no merged ranking: &s=<id> asks for that subject's (core.js SUBJECTS board), the same
// rule on its own progress and level (core.js subjKey), over its units (board_); no s, or a subject without a
// leaderboard, the first one's (the corals). The opt-out, an admin's hide and an archive (the Board column) hold for
// every subject. Each board cached under its subject's id.
const boardSubj_ = id => CORE_.SUBJECTS.find(S => S.board && S.id === String(id || '')) || CORE_.SUBJECTS.find(S => S.board);
const boardCache_ = S => 'board15:' + S.id;
// The subject of a save's summary (sync.js syncSummary: learned, seen, total, review, genera and %), sent in unprefixed
// fields as an older app sends them (rule D4): the RAs row's Learned to Progress columns and the "By genus" tab hold
// it. It is the subject of the unprefixed rv (core.js replaySubject: the corals); every other subject's board units come
// in the summary's boards (boardUnitsSave_). tests/board.test.js checks it is the app's syncSummary subject.
const sumSubj_ = () => CORE_.replaySubject();
const BOARD_UNITS_ = 'BOARD_UNITS_';
// The admin's mark (core.js SEED, the seedling after his name, the name itself unchanged): the admin's account, one at
// most, is the player account the admin page is signed in to when it
// reads the answer log with a valid admin token (answers_: its name and code sent as aname / apin, the code checked), kept
// as that account's code hash in the script's properties (ADMIN_ACCT); another account signed in there replaces it. Its
// rows on every leaderboard carry a 4th field 1 (board_) and its load reply admin: 1 (load_), which the app shows as
// ' 🌱' after the name, outside the name's text. A delete, a merge (its from) and an archive of that account clear it
// (adminDrop_, rule D7), so a new account under the name never shows it; and no player can type the seedling or a
// look-alike in a new name (core.js reservedName).
const ADMIN_ACCT_ = 'ADMIN_ACCT';
const adminAcct_ = () => { try { return PropertiesService.getScriptProperties().getProperty(ADMIN_ACCT_) || ''; } catch (e) { return ''; } };
function adminSet_(h){
  if (!h || adminAcct_() === String(h)) return;
  PropertiesService.getScriptProperties().setProperty(ADMIN_ACCT_, String(h));
  CORE_.SUBJECTS.filter(S => S.board).forEach(S => CacheService.getScriptCache().remove(boardCache_(S)));  // every board shows it at once
}
// The account the admin page is signed in to becomes the admin's (answers_), under the script lock, as a delete, a merge
// or an archive clears it under that lock: its row is read again there and must still be live with that code hash, so a
// log read that began before one of them can never bring the mark back. Lock busy: nothing written
// (the admin page's next read tries again).
function adminClaim_(name, h){
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return false;
  try {
    const ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), r = ra ? find_(ra, name) : 0,
      row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null;
    if (!row || row[6] !== h || archived_(row)) return false;
    adminSet_(h);
    return true;
  } finally { lock.releaseLock(); }
}
// The admin's account deleted, merged away or archived (h: its code hash): no account is the admin's any more.
function adminDrop_(h){
  if (!h || adminAcct_() !== String(h)) return;
  PropertiesService.getScriptProperties().deleteProperty(ADMIN_ACCT_);
  CORE_.SUBJECTS.filter(S => S.board).forEach(S => CacheService.getScriptCache().remove(boardCache_(S)));
}
// The units a subject's leaderboard counts, for a subject other than the summary's (sumSubj_, whose units are the "By
// genus" tab's columns: sumUnits_): its list as an app last sent it with a save (summary.boards {id: [units]}, sync.js syncSummary), kept in the
// script's properties when it changed, so every player's % is computed over the same units, as the "By genus" columns
// do for the corals. A unit is a word of the answer log (the Answers tab's Genus shown), at most 400 of them.
// A subject with a global score (core.js SUBJECTS score) sends its tree instead, {f: [[family, weight, circle]], s:
// [[weight, genus, species, [common names] (null: none at all), circle]]} (app.js UNITS tree, core.js treeScore), kept
// the same way once it passes boardTreeOk_ (a list sent afterwards by an older app never replaces it): every unit a word
// as above, every weight a finite number from 0 to 1000, every circle 1 to 9, at most 400 families and 1500 species
// entries, its JSON at most BOARD_TREE_MAX_ characters. The tree is kept in chunks, so a tree with one entry per species
// fits (about 26,000 to 41,000 characters in the ids in use before the scheme, 1.6 times that in the scheme's: the fish's own
// tree, the sheet's, is 33,553 characters in the one and 53,368 in the other, REE-256 step 6b):
// - its entries are cut, in order, into chunks {f, s} of at most BOARD_CHUNK_ characters of JSON (a script property holds
//   9 kB; boardChunks_), each kept as BOARD_UNITS_<id>@<sum>#<i>, sum the tree's checksum (core.js dataSum); then the
//   subject's own key is set to '@<chunks> <sum>', last, and the chunks of any other sum are deleted (boardTreePut_). A
//   board read under way (board_ takes no lock) so reads one tree whole, never a mix, and one that finds a chunk gone
//   reads the key again (boardTreeGet_);
// - every chunk passes the entry checks on its own (boardChunkOk_) and the whole tree boardTreeOk_, when it comes in and
//   when it is read back, its checksum too when read back;
// - a tree refused, a kept tree that cannot be read back, or a save whose leaderboard step failed is never dropped
//   silently: a line goes to the Deploy log (boardLog_), once per tree and reason in 6 hours;
// - every save reply carries bt {id: the checksum of the tree the sheet holds, '' for none} for each subject with a
//   score, once this step ran to the end, so an app sends its tree only when it changed, or when the sheet holds another
//   one (sync.js boardUnits, treesSeen);
// - a value kept by an older script (a list, or the tree's JSON itself) is still read.
const BOARD_U_ = /^[A-Za-z][A-Za-z0-9: -]{0,63}$/;
const BOARD_TREE_MAX_ = 100000, BOARD_CHUNK_ = 8000;  // (50,000 until the fish were kept in the scheme's ids, which are longer)
const boardU_ = x => typeof x === 'string' && BOARD_U_.test(x),
  boardW_ = x => typeof x === 'number' && isFinite(x) && x >= 0 && x <= 1000,
  boardC_ = x => Number.isInteger(x) && x >= 1 && x <= 9,
  boardF_ = e => Array.isArray(e) && e.length === 3 && boardU_(e[0]) && boardW_(e[1]) && boardC_(e[2]),
  boardS_ = e => Array.isArray(e) && e.length === 5 && boardW_(e[0]) && (e[1] === '' || boardU_(e[1])) && (e[2] === '' || boardU_(e[2])) &&
    (e[3] === null || (Array.isArray(e[3]) && e[3].length <= 3 && e[3].every(boardU_))) && boardC_(e[4]),
  boardFS_ = T => !!T && typeof T === 'object' && !Array.isArray(T) && Array.isArray(T.f) && Array.isArray(T.s);
// Why a tree is refused, '' when it passes: counts and positions only, for the Deploy log.
function boardTreeWhy_(T){
  if (!boardFS_(T)) return 'not a tree {f, s}';
  if (!T.f.length || T.f.length > 400 || T.s.length > 1500) return T.f.length + ' families and ' + T.s.length + ' species entries (1 to 400, at most 1500)';
  const f = T.f.findIndex(e => !boardF_(e)), s = T.s.findIndex(e => !boardS_(e));
  if (f >= 0) return 'family entry ' + f + ' malformed';
  if (s >= 0) return 'species entry ' + s + ' malformed';
  const n = JSON.stringify({f: T.f, s: T.s}).length;
  return n > BOARD_TREE_MAX_ ? n + ' characters (at most ' + BOARD_TREE_MAX_ + ')' : '';
}
function boardTreeOk_(T){ return boardTreeWhy_(T) ? null : JSON.stringify({f: T.f, s: T.s}); }
// One kept chunk (text: its JSON as kept): a tree's entries, at most BOARD_CHUNK_ characters.
const boardChunkOk_ = (C, text) => boardFS_(C) && C.f.every(boardF_) && C.s.every(boardS_) && text.length <= BOARD_CHUNK_;
// A tree's entries, families then species in order, cut into chunks of at most BOARD_CHUNK_ characters: their JSON texts.
function boardChunks_(T){
  const out = [], EMPTY = 15;  // '{"f":[],"s":[]}'
  let C = {f: [], s: []}, n = EMPTY;
  const add = (k, e) => {
    const m = JSON.stringify(e).length + 1;  // the entry and its comma
    if (n + m > BOARD_CHUNK_ && (C.f.length || C.s.length)) { out.push(JSON.stringify(C)); C = {f: [], s: []}; n = EMPTY; }
    C[k].push(e);
    n += m;
  };
  T.f.forEach(e => add('f', e));
  T.s.forEach(e => add('s', e));
  out.push(JSON.stringify(C));
  return out;
}
const boardSum_ = json => CORE_.dataSum({t: json});
// The checksum of the tree a subject's board holds, '' for none (nothing kept, or a list): the save reply's bt.
function boardTreeSum_(S){
  const v = PropertiesService.getScriptProperties().getProperty(BOARD_UNITS_ + S.id) || '', m = /^@\d+ (\S+)$/.exec(v);
  if (m) return m[1];
  if (!/^\{/.test(v)) return '';
  try { const json = boardTreeOk_(JSON.parse(v)); return json ? boardSum_(json) : ''; } catch (e) { return ''; }  // an older script's
}
// Keeps a tree (json: boardTreeOk_'s) in chunks, the subject's key last, then drops every other tree's chunks. The same
// tree already kept is written again only when it cannot be read back (a chunk lost or altered: the resend repairs it).
// Under the script lock (doPost_'s save), so one writer at a time.
function boardTreePut_(S, json){
  const props = PropertiesService.getScriptProperties(), key = BOARD_UNITS_ + S.id, sum = boardSum_(json), own = key + '@' + sum + '#';
  if (boardTreeSum_(S) === sum && boardTreeGet_(S)) return;
  const texts = boardChunks_(JSON.parse(json));
  texts.forEach((t, i) => props.setProperty(own + i, t));
  props.setProperty(key, '@' + texts.length + ' ' + sum);
  props.getKeys().filter(k => k.indexOf(key + '@') === 0 && k.indexOf(own) !== 0).forEach(k => props.deleteProperty(k));
}
// The tree a subject's board holds, read back whole ({f, s}); null when it holds none or a list, and when it cannot be
// read (logged).
function boardTreeGet_(S){
  const props = PropertiesService.getScriptProperties(), key = BOARD_UNITS_ + S.id;
  let why = '', v = '';
  for (let k = 0; k < 2 && !why; k++) {
    v = props.getProperty(key) || '';
    const m = /^@(\d+) (\S+)$/.exec(v);
    if (!m) {
      // A tree an older script kept as one JSON text, or none.
      if (!/^\{/.test(v)) return null;
      try { const T = JSON.parse(v); if (boardTreeOk_(T)) return T; why = boardTreeWhy_(T); } catch (e) { why = 'not JSON'; }
      break;
    }
    const texts = [];
    for (let i = 0; i < Number(m[1]); i++) texts.push(props.getProperty(key + '@' + m[2] + '#' + i));
    if (texts.some(t => t == null)) { if (k) why = 'a chunk missing'; continue; }  // replaced while read: the key again
    const C = texts.map(t => { try { return JSON.parse(t); } catch (e) { return null; } }), bad = C.findIndex((c, i) => !boardChunkOk_(c, texts[i]));
    if (bad >= 0) { why = 'chunk ' + bad + ' malformed'; break; }
    const T = {f: [].concat(...C.map(c => c.f)), s: [].concat(...C.map(c => c.s))}, json = boardTreeOk_(T);
    if (!json) why = boardTreeWhy_(T);
    else if (boardSum_(json) !== m[2]) why = 'checksum differs';
    else return T;
  }
  boardLog_(S.id, 'the kept tree cannot be read (' + why + '): no %, until an app sends its tree again', v);
  return null;
}
// A leaderboard line in the Deploy log, once per subject, what and key in 6 hours; it never fails the request.
function boardLog_(id, what, key){
  try {
    const c = CacheService.getScriptCache(), ck = 'boardlog:' + CORE_.dataSum({w: id + '|' + what + '|' + key});
    if (c.get(ck)) return;
    c.put(ck, '1', 21600);
    sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), ('Leaderboard (' + id + '): ' + what).slice(0, 500)]);
  } catch (e) {}
}
// Keeps the units or tree each subject's apps sent (summary.boards), and returns bt {id: boardTreeSum_} for each subject
// with a score, whether it sent one or not.
function boardUnitsSave_(boards){
  const bt = {}, props = PropertiesService.getScriptProperties();
  CORE_.SUBJECTS.filter(S => S.board && S.id !== sumSubj_()).forEach(S => {
    const b = boards && typeof boards === 'object' ? boards[S.id] : null;
    if (Array.isArray(b)) {
      // An app from before the score sends a list: it never replaces a tree a current app sent, so the
      // board stays on the scale My progress shows.
      const list = b.map(String).filter(u => BOARD_U_.test(u)).slice(0, 400), json = JSON.stringify(list);
      if (list.length && !(S.score && /^[{@]/.test(props.getProperty(BOARD_UNITS_ + S.id) || '')) && props.getProperty(BOARD_UNITS_ + S.id) !== json)
        props.setProperty(BOARD_UNITS_ + S.id, json);
    } else if (b && typeof b === 'object' && S.score) {
      const json = boardTreeOk_(b);
      if (json) boardTreePut_(S, json);
      else boardLog_(S.id, 'a tree sent was refused (' + boardTreeWhy_(b) + '); the board keeps the one it holds', boardTreeWhy_(b) + ':' + String(JSON.stringify(b)).length);
    }
    if (S.score) bt[S.id] = boardTreeSum_(S);
  });
  return bt;
}
// What a subject's board counts: its units list, or its tree ({f, s}); [] when nothing was sent yet, or when the
// tree kept cannot be read back (boardTreeGet_, logged).
function boardUnits_(S){
  const v = PropertiesService.getScriptProperties().getProperty(BOARD_UNITS_ + S.id) || '';
  // (in the form the sheet keeps the subject in: a tree or list an app sent before the subject was switched is read as the scheme's)
  const kept = id => CORE_.idKept(id, S.id);
  if (/^[{@]/.test(v)) { const T = boardTreeGet_(S); return T ? CORE_.idBoard(T, kept) : []; }
  try { const L = JSON.parse(v || '[]'); return Array.isArray(L) ? L.map(String).map(kept) : []; } catch (e) { return []; }
}
// The units of the summary's subject (sumSubj_): the "By genus" tab's columns, written from each save's summary over the
// script's own scale (scale_); [] when the tab has none.
function sumUnits_(){
  const bg = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('By genus');
  // (the header holds the genus names; in the form the sheet keeps the summary subject's units in)
  return bg && bg.getLastColumn() > 2 ? bg.getRange(1, 3, 1, bg.getLastColumn() - 2).getValues()[0].map(String).filter(Boolean).map(id => CORE_.idKept(id, sumSubj_())) : [];
}
// One path for every subject (rule S1), but for the save summary's subject (sum: its "By genus" units and Progress
// column, a listed exception, tests/subject-neutral.test.js).
function board_(sid){
  const S = boardSubj_(sid), sum = S.id === sumSubj_(), key = boardCache_(S);
  const cache = CacheService.getScriptCache(), hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  const ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), out = {ok: true, rows: []};
  if (ra && ra.getLastRow() > 1) {
    // The % from the subject's saved progress, with the app's formula, over its units: those its apps last sent
    // (boardUnits_); else the tree the sheet makes with its replay's units under the structure in force when it holds
    // one (subjTreeKept_), so a circle Publish moves the board with no device's save (a list kept from an old app stays
    // the board's scale); else, for the summary's subject, the summary's units (sumUnits_). A subject ranked by a tree:
    // its score (core.js treeScore); by a list: pctOf_. The summary's subject only: the app-sent Progress column when that
    // % cannot be read (no saved progress, no units).
    const kept = boardUnits_(S),
      list = Array.isArray(kept) && kept.length ? kept : subjTreeKept_(S) || (sum ? sumUnits_() : kept),
      pk = CORE_.subjKey(S.id, 'progress');
    // Rule D8: a player whose saved copy applied an older rules version of the subject than
    // today's (core.js rvOf) is ranked by the progress their app will hold once it adopts the replay of their log
    // (core.js replayAdopted over the saved copy: the floor of a subject replayed with one included), from the replay
    // kept in the subject's Replayed tab for today's rules, row count and reset (boardRpl_; made by boardWarm_ in the
    // 15-minute trigger, or by the player's own sync); none kept yet, the saved copy's. A player up to date
    // keeps the saved copy's. Read only here: nothing is fetched or replayed, and no lock is taken.
    const X = boardRpl_(S), D = datas_(ra);
    const dataOf = r => { try { return JSON.parse(D[lc_(r[0])] || '{}'); } catch (e) { return null; } };
    // The subject's saved progress under its key's name, else the one from before the app's rename (subjData_).
    // (a switched subject's copy saved in the ids of before the scheme is read as the scheme's: core.js renameUnits)
    const progOf = d => { try { const P = JSON.parse(subjData_(d, pk) || '{}'); return P && typeof P === 'object' ? (CORE_.idSwitched(S.id) ? CORE_.renameUnits(S, P) : P) : null; } catch (e) { return null; } };
    // A player whose replay cannot be read or adopted keeps the saved copy's: one account never breaks the board.
    const nowOf = r => { const d = dataOf(r), P = d ? progOf(d) : null; try { return P ? X.adopted(String(r[0]), d, P) : P; } catch (e) { return P; } };
    // The level the app shows (progress.js eloLine): '~level'.th as saved (the app's eloScore rounds the Elo, so every
    // device reads the same number), once its record counts ELO_MIN answers, else null. The replayed level
    // for a player behind the rules (core.js replayedOf: the replay's ability, the larger answer count), as their app
    // will show it.
    const n_ = s => s && typeof s === 'object' ? (Number(s.ok) || 0) + (Number(s.ko) || 0) : 0;
    const levelOf = P => { const L = P && P['~level']; return L && typeof L.th === 'number' && isFinite(L.th) && n_(L) >= ELO_MIN ? L.th : null; };
    // A player with answers is listed before the level shows, at 0% too: any record of the saved
    // progress with answers.
    const answered = P => !!P && Object.keys(P).some(k => n_(P[k]) > 0), adm = adminAcct_(), listed = boardRows_(ra);
    // The Level board (levelGate_): who it lists, as the same rows ordered by level; the Progress rows above stay as they were.
    const gate = levelGate_(S, list), lvAll = [];
    const all = listed
      // A blank Progress cell: learned / total until the player's next sync writes it.
      // Level only from ELO_MIN answers (fewer do not settle the score): null before.
      .map(r => { const P = nowOf(r), lv = levelOf(P), own = !P ? null : !Array.isArray(list) ? (S.score ? CORE_.treeScore(P, list, S.score).pct : null) : list.length ? pctOf_(P, list) : null,
          pct = own != null || !sum ? own : r[8] === '' ? (Number(r[4]) ? Math.round(100 * Number(r[2]) / Number(r[4])) : null) : Number(r[8]);
        const row = lv != null || pct || answered(P) ? [String(r[0]), pct, lv].concat(adm && r[6] === adm ? [1] : []) : null;
        const th = row && gate ? gate.admit(String(r[0]), P) : null;
        if (th !== null) lvAll.push([row[0], row[1], th].concat(row.slice(3)));
        return row; })
      .filter(Boolean)
      .sort((a, b) => (b[1] || 0) - (a[1] || 0) || (b[2] == null ? -99 : b[2]) - (a[2] == null ? -99 : a[2]));
    // The groups' boards (docs/ARCHITECTURE.md "Player groups"): the one ranking above, split by who is where
    // (groupBoards_), each scope keeping its order and its first 200: rows, the general board, everyone; groups, [{id, n,
    // rows}] every group with a board. The groups unreadable: rows only.
    const top = L => L.slice(0, 200);
    out.rows = top(all);
    try { const g = groupBoards_(all, top); out.rows = g.rows; out.groups = g.groups; } catch (e) { delete out.groups; }
    // The Level board: the same scopes over the listed players, ordered by level (then progress, then name); lvl is
    // absent for a subject with no gate (an app reads the Progress board alone then, rule D4). Players already listed are
    // kept for the exit margin (levelGate_).
    if (gate) {
      gate.save();
      lvAll.sort((a, b) => b[2] - a[2] || (b[1] || 0) - (a[1] || 0) || (a[0].toLowerCase() < b[0].toLowerCase() ? -1 : 1));
      out.lvl = {rows: top(lvAll), gate: {d: CORE_.LEVEL_GATE.D, r: CORE_.LEVEL_GATE.R, floor: CORE_.LEVEL_GATE.FLOOR}};
      try { const g = groupBoards_(lvAll, top); out.lvl.rows = g.rows; out.lvl.groups = g.groups; } catch (e) {}
    }
  }
  try { cache.put(key, JSON.stringify(out), 300); } catch (e) {}  // a reply over the cache's 100 KB is served uncached
  return out;
}
// The Level board's gate for subject S over its board units list (REE-441; Pierre, 2026-12-10 07:59 and 09:54 Manila:
// core.js LEVEL_GATE, levelRef, levelAdmit): a player is listed when the 90% interval of their level, on the common scale
// (the expected success on the subject's reference draw, in points), is at most D = 20 wide, and has opened at least 25%
// of the units (provisional, until REE-443); a player already listed stays while the interval is at most 1.25 D (and the
// floor holds). {admit(name, P): the player's level th when listed, else null; save(): keeps who is listed}, or null when
// the subject has no gate: no served model, no units, or a model of another rules version than the player's state
// (the player's record names its model, G.sv: such a player is listed once their replay is made under today's).
// Who is listed is kept in the script's properties (LEVEL_IN_<subject>: the lower-case names), read here and written by
// save() only when it changed: the board takes no lock, so two reads at once may each write theirs, and a name lost that
// way is listed again at the next read while its interval is at most D (nothing but the margin is at stake).
// A tree's units are its families (T.f): the same units the studies counted (docs/reviews/2026-12-10-ree414-low-coverage.md).
const LEVEL_IN_ = 'LEVEL_IN_';
function levelGate_(S, list){
  const M = CORE_.stateModelsAsk({[S.id]: stmNow_()[S.id]}, CORE_.idKept)[S.id],
    units = Array.isArray(list) ? list : list && Array.isArray(list.f) ? list.f.map(x => x[0]) : [];
  if (!M || typeof M !== 'object' || !units.length) return null;
  const B = CORE_.levelRef(M, units), props = PropertiesService.getScriptProperties(), was = Object.create(null), now = Object.create(null);
  try { const v = JSON.parse(props.getProperty(LEVEL_IN_ + S.id) || '[]'); (Array.isArray(v) ? v : []).forEach(k => (was[String(k)] = 1)); } catch (e) {}
  return {
    admit: (name, P) => {
      const G = P && P['~level'], k = lc_(name);
      if (!G || typeof G.th !== 'number' || !isFinite(G.th) || G.sv !== M.v) return null;
      const w = CORE_.levelWidth(B, G.st);
      if (!CORE_.levelAdmit(w, CORE_.levelOpened(P, units), units.length, !!was[k])) return null;
      now[k] = 1;
      return G.th;
    },
    save: () => {
      const a = Object.keys(was).sort().join('\n'), b = Object.keys(now).sort().join('\n');
      if (a === b) return;
      // Under the script lock a delete, a merge or an archive holds (as adminClaim_): this read began before one of them
      // may have, so the names still live in RAs are read again here and only those are kept, and a removed account's
      // name never comes back (rule D7; a new account with it inherits no exit margin). Lock busy: nothing written, the
      // next read saves (the exit margin only waits).
      const lock = LockService.getScriptLock();
      if (!lock.tryLock(LOCK_MS)) return;
      try {
        const ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), live = Object.create(null);
        if (ra && ra.getLastRow() > 1) ra.getRange(2, 1, ra.getLastRow() - 1, HEAD.length).getValues().forEach(r => { if (r[0] && !archived_(r)) live[lc_(r[0])] = 1; });
        const json = JSON.stringify(Object.keys(now).filter(k => live[k]).sort());
        if (json.length > 8000) return boardLog_(S.id, 'the Level board keeps no list of who is listed (over 8000 characters): no exit margin', json.length);
        try { props.setProperty(LEVEL_IN_ + S.id, json); } catch (e) {}
      } finally { lock.releaseLock(); }
    }
  };
}
// An account that leaves normal operation (deleted, archived, merged: deleteAccount_, the archive and the merge in users_)
// leaves every subject's LEVEL_IN_ list at once (rule D7: no trace of the name, and a new account taking it starts
// outside the board, with no exit margin to inherit). A merge also drops the name kept: its answers changed, so it is
// judged again at the next read, by D alone. The board's own save only rewrites a changed list, so this is the one
// cleanup; the board lists names from RAs only, so a read in flight never puts a removed name back.
function levelDrop_(...names){
  const props = PropertiesService.getScriptProperties(), drop = new Set(names.map(lc_).filter(Boolean));
  if (!drop.size) return;
  CORE_.SUBJECTS.filter(S => S.board).forEach(S => {
    try {
      const v = JSON.parse(props.getProperty(LEVEL_IN_ + S.id) || '[]'), keep = (Array.isArray(v) ? v : []).filter(k => !drop.has(String(k)));
      if (Array.isArray(v) && keep.length !== v.length) props.setProperty(LEVEL_IN_ + S.id, JSON.stringify(keep));
    } catch (e) {}
  });
}
// The RAs rows a leaderboard lists: with a name, not opted out (Board 0), hidden by an admin (-1) or archived (-2).
const boardRows_ = ra => ra.getRange(2, 1, ra.getLastRow() - 1, HEAD.length).getValues().filter(r => r[0] && !(r[9] !== '' && Number(r[9]) <= 0));
// Every player's saved data as readData_ reads it (the Progress data tab, else the RAs Data column), by lower-case
// name, from one read of each tab: {name: JSON text}, with no prototype (a player named constructor or __proto__ is an
// entry like any other).
function datas_(ra){
  const t0 = Date.now(), out = Object.create(null), dt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(DATA_TAB);
  if (dt && dt.getLastRow() > 1) dt.getRange(2, 1, dt.getLastRow() - 1, dt.getLastColumn()).getValues().forEach(r => { const k = String(r[0]).toLowerCase(); if (r[0] !== '' && !(k in out)) out[k] = r.slice(2).map(String).join('') || '{}'; });
  if (ra && ra.getLastRow() > 1) ra.getRange(2, 1, ra.getLastRow() - 1, HEAD.length).getValues().forEach(r => { const k = String(r[0]).toLowerCase(), h = String(r[7] || ''); if (r[0] !== '' && !(k in out)) out[k] = h && h !== '@' + DATA_TAB ? h : '{}'; });
  if (dt && dt.getLastRow() > 1) tim_('read Progress data', t0, dt.getLastRow() - 1, dt.getLastColumn());  // the Timings tab
  return out;
}
// The leaderboard's replays (rule D8: the leaderboard follows every recalculation, even for players who do not come
// back). For any subject with rules versions (core.js rvsOf; none: nothing to do), from one read of its answers and of
// its Replayed tab, both only once a player behind is met, each by name in a map with no prototype:
// - need(name, data): null when the saved data applied the subject's last rules version (its rv key, core.js subjKey
//   'rv', as sync.js rvKey saves it), else the replay that player calls for: its reset and first-launch answer (as the
//   player's own sync asks for it: load_, replays_), rows since the reset, the record kept (rec: null unless it is today's
//   rules, row count and reset: rplFresh_) and the kept row (row, at);
// - adopted(name, data, P): the progress P (the saved copy's) as the player's app will hold it once it adopts that
//   replay (core.js replayAdopted), P itself when none is needed or kept.
// A subject with a structure (core.js SUBJECTS structure): a player whose saved data applied another structure stamp
// than the one in force (its st key, sync.js stKey; '' when none) is behind too (rule D8), and the stamp
// joins the cache's identity (rplSince_). warm (boardWarm_): the stamp read as replay_ reads it (subjSt_, fetched when not
// cached); else (the public board_) from the cache only (subjStKept_), never a fetch: not there, the rules version alone.
function boardRpl_(S, warm){
  const sid = S.id, top = CORE_.rvsOf(sid).length ? rplTop_(sid) : 0, tab = rplTab_(sid);
  let mine = null, kept = null, stIn;
  const rvOf = d => { try { const v = Number(JSON.parse(subjData_(d, CORE_.subjKey(sid, 'rv')) || '0')); return isFinite(v) ? v : 0; } catch (e) { return 0; } };
  const stOf = d => { try { return String(JSON.parse(subjData_(d, CORE_.subjKey(sid, 'st')) || '""') || ''); } catch (e) { return ''; } };
  // the stamp in force: '' with no structure, null when it cannot be read (then the rules version alone decides); the
  // subject replayed here too, when it has a structure (the corals' pairs)
  const stHere = () => (stIn !== undefined ? stIn : (stIn = !S.structure ? '' : warm ? subjSt_(sid) : subjStKept_(sid)));
  const need = (name, d) => {
    if (!top || !d) return null;
    const st = stHere();
    if (rvOf(d) >= top && (st === null || stOf(d) === st)) return null;
    if (!mine) { mine = Object.create(null); subjRows_(sid).forEach(r => { const k = lc_(r[0]); if (k) (mine[k] = mine[k] || []).push(r); }); }
    if (!kept) {
      kept = Object.create(null);
      const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tab);
      if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues().forEach((r, i) => { const k = String(r[0]).toLowerCase(); if (r[0] !== '' && !(k in kept)) kept[k] = {at: i + 2, r: r}; });
    }
    const since = resetOf_(d, sid), start = startOf_(d, sid), sinceKey = rplSince_(since, start, st || ''),
      rows = onceById_((mine[lc_(name)] || []).filter(r => (new Date(r[1]).getTime() || 0) > since)), c = kept[String(name).toLowerCase()] || null,
      prev = c ? rplRead_(c.r) : null;
    return {since: since, start: start, sinceKey: sinceKey, cell: CORE_.startFp(start) || st ? sinceKey : since, rows: rows, n: rows.length,
      row: c ? c.r : null, rec: prev && rplFresh_(c.r, top, rows.length, sinceKey) ? rplRec_(prev.o) : null};
  };
  const adopted = (name, d, P) => {
    const x = need(name, d);
    return x && x.rec && typeof x.rec === 'object' ? CORE_.replayAdopted(x.rec, CORE_.renameUnits(S, P), top) : P;
  };
  return {sid: sid, top: top, tab: tab, need: need, adopted: adopted};
}
// The leaderboard's replays made ahead (rule D8), by autoUpdate every 15 minutes (the existing trigger), so the
// public board_ only reads them: for every subject with a leaderboard and rules versions, each player it lists whose
// saved copy is behind today's rules and whose replay is not kept for today's rules, row count and reset gets it made
// (rplMake_, outside the script lock: data.json and fish.json are fetched here if not cached, and the photo stats read
// from their snapshot, or made from the whole log while there is none), the same
// record that player's next sync reuses (replay_). New replays start only within BOARD_WARM_MS of the run's start (Apps
// Script's 6-minute limit), the rest at the next run. Then every one is written to its subject's Replayed tab under one
// short lock, each only if, read again under the lock, nothing it was made from changed meanwhile (rule D7: a replay
// made while the account was deleted must not bring its row back): the account is still there under
// the same name and code, listed (not archived, hidden or opted out), with the same saved data (a delete, a merge, an
// archive, a save, a reset), the same answers of that subject since its reset (the Answers tab read again: a delete, a
// merge, a claim of a device's answers, answers logged), and its Replayed row as it was read (a player's own sync wrote
// it); else it is dropped, and the next run makes it again if it is still needed. Nothing is written when the lock is
// busy. A board that got one is dropped from the cache. Returns the number of replays written.
const BOARD_WARM_MS = 150000;
function boardWarm_(){
  const t0 = Date.now(), ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs');
  if (!ra || ra.getLastRow() < 2) return 0;
  const rows = boardRows_(ra), D = datas_(ra), pend = [];
  CORE_.SUBJECTS.filter(S => S.board).forEach(S => {
    const X = boardRpl_(S, true);  // the structure stamp in force, read as a player's sync reads it
    if (!X.top) return;
    rows.forEach(r => {
      if (Date.now() - t0 > BOARD_WARM_MS) return;
      const name = String(r[0]), json = D[lc_(name)];
      let d;
      try { d = JSON.parse(json || '{}'); } catch (e) { return; }
      // One player's replay that fails is left out (the next run tries again), never the others'.
      try {
        const x = X.need(name, d);
        if (!x || x.rec) return;
        const mk = rplMake_(lc_(name), x.rows, x.since, x.start, X.sid);
        if (mk) pend.push({S: S, X: X, name: name, hash: r[6], json: json, x: x, mk: mk});
      } catch (e) {}
    });
  });
  if (!pend.length) return 0;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_MS)) return 0;
  const done = new Set();
  let made = 0;
  try {
    ROWS_ = null;  // the Answers tab read again, under the lock
    const acct = Object.create(null), now = datas_(ra),
      ans = rs => rs.map(r => String(r[7]) + '@' + (new Date(r[1]).getTime() || 0)).join('|'),
      id = q => (q ? [q[0], q[1], q[2], q[3]].map(String).join('|') : '');
    if (ra.getLastRow() > 1) ra.getRange(2, 1, ra.getLastRow() - 1, HEAD.length).getValues().forEach(r => { const k = String(r[0]).toLowerCase(); if (r[0] !== '' && !(k in acct)) acct[k] = r; });
    pend.forEach(p => { try {
      const k = p.name.toLowerCase(), a = acct[k];
      if (!a || String(a[0]) !== p.name || a[6] !== p.hash || (a[9] !== '' && Number(a[9]) <= 0) || now[k] !== p.json) return;
      if (ans(rplMine_(p.name, p.x.since, p.X.sid)) !== ans(p.x.rows)) return;
      const sh = sheet_(p.X.tab, RPL.HEAD), at = find_(sh, p.name),
        row = at ? sh.getRange(at, 1, 1, sh.getLastColumn()).getValues()[0] : null;
      if (id(row) !== id(p.x.row)) return;
      rplPut_(sh, at, p.name, p.X.top, p.x.n, p.x.cell, p.mk.rec);
      done.add(p.S);
      made++;
    } catch (e) {} });
  } finally { lock.releaseLock(); }
  const cache = CacheService.getScriptCache();
  done.forEach(S => { try { cache.remove(boardCache_(S)); } catch (e) {} });
  return made;
}

// Achievements' shares, as on Steam: GET ?achs=1 → {ok, n: signed-in players with an achievement
// record, counts: {achievement id: players holding it}}, from each player's saved progress (its reefid-sync-ach key, app.js).
// Counts only, no name. Cached 10 minutes.
function achs_(){
  const cache = CacheService.getScriptCache(), hit = cache.get('achs15');
  if (hit) return JSON.parse(hit);
  const out = {ok: true, n: 0, counts: Object.create(null)};  // by achievement id as a device saved it, no prototype
  liveRows_().forEach(r => {  // an archive holds no share
    let A = null;
    try { A = JSON.parse(dataKey_(JSON.parse(readData_(String(r[0]), String(r[7] || '')).json || '{}'), 'ach') || 'null'); } catch (e) {}
    if (!A || typeof A !== 'object') return;
    out.n++;
    Object.keys(A).forEach(k => { if (k[0] !== '_' && /^[a-z0-9]{1,20}$/.test(k)) out.counts[k] = (out.counts[k] || 0) + 1; });
  });
  cache.put('achs15', JSON.stringify(out), 600);
  return out;
}

