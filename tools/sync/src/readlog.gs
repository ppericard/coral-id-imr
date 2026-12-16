// Anonymous id of an RA: the same for the same name, no name in it. Its salt is secret (Script Properties, made on first
// use), so nobody can rebuild ids from a list of names; the admin learns its own id with its name and code (answers_ me).
function anonSalt_(){
  const pr = PropertiesService.getScriptProperties(); let s = pr.getProperty('ANON_SALT');
  if (!s) { s = Utilities.getUuid(); pr.setProperty('ANON_SALT', s); }
  return s;
}
function aid_(name, salt){
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, (salt || anonSalt_()) + '|anon|' + String(name).trim().toLowerCase(), Utilities.Charset.UTF_8)).slice(0, 8);
}

// The anonymous column of readAnswers (index 11): 1 a device that never signed in ("~anon <id>"), 2 the answers an
// account deleted without its answers left behind ("~deleted <id>") or an archived record's (arch: archivedSet_): used
// only in the pooled photo statistics, never as a player; 0 a signed-in player. Readers that test it for truthy see
// both as no name.
const anonFlag_ = (w, arch) => (String(w).indexOf('~anon ') === 0 ? 1 : String(w).indexOf('~deleted ') === 0 || (arch && arch.has(lc_(w))) ? 2 : 0);
// {ok, rows: [[id, time ms, genus shown, answered, right 0|1, mode, photos, expected, ability, new photos, choices, anonymous 0|1|2,
//   seconds, enlarged 0|1, UTC offset, typed, retyped right, subject, rank, taxon shown, taxon answered, species shown, scoring, rejected tries]], players:
//   {id: [learned, seen, total, {genus: ability}]}}. The indexes match the tab's columns: the typed text (15, '' when
//   none) and the spelling step (16, null when none was asked); the subject (17, core.js LOG_SUBJ: coral in a row
//   without one), the rank asked (the subject's rank when the row has none), the names at that rank and the species
//   shown ('' when none); a reader of one subject keeps its rows (core.js subjRows), so a fish answer never counts in a
//   coral result; the scoring record (22, core.js LOG_SC: scoreRec, an object, null without); the texts a typed answer
//   refused before it (23, rejectedOut_: a list of strings, null when none, absent from a script before v228). In the oldest rows
//   expected, ability and new photos are null, choices (the genera offered, space-separated) '', seconds and enlarged
//   null; the UTC offset (minutes east of UTC on the player's device) is null only when an app sent none.
// q.devs (a reader of the cards-seen log, v250): each row ends with its Device at index 25, the anonymous id of
// the device that sent the answer, '' for none (rows logged before the column, a deleted account's answers: devBlank_);
// index 24 stays null: it is the replay rows' answer id (core.js LOG_RID), which a row read here never carries. The
// Cards tab's rows (readEvents cards: 1) carry the same id, so a reader joins what a device was shown to what it answered.
// A request without devs gets the rows as before.
// q.short (the admin from v307, REE-411 e, admin.js shortOn): the first, short answer of Players › Activity: the same rows
// at the same indexes, but with only the columns Activity draws from filled (id 0, time 1, right 4, mode 5, anonymous 11,
// subject 17), the rest null, each row ending at the subject (18 values); `players` empty (no progress cell is read); the
// reply carries `short: 1`, and from vNEXT `names`, the live accounts' names, ids and Board (shortNames_). Only the
// Answers tab's first 6 columns and its Subject are read. A request without short, and a script before v307, send the
// whole log: the admin reads `short` in the reply (rule D4), never assumes it; it reads `names` the same way. A request
// with devs gets the full form (the short one carries no Device).
// q.lean (the admin from v232, admin.js leanOn): the same rows as lean (core.js rowsPack: column by column, about half
// the bytes) in place of rows; a request without it (tools/analyses.js, an older admin) gets rows as before.
function answers_(q){
  // The roster read before the answers: a removal while they are read leaves the report stale.
  const ss = SpreadsheetApp.getActiveSpreadsheet(), out = {ok: true, rows: [], players: {}, roster: rosterAt_()}, sh = ss.getSheetByName('Answers'), ra = ss.getSheetByName('RAs');
  const salt = anonSalt_(), ids = Object.create(null), id = n => ids[n] = ids[n] || aid_(n, salt), arch = archivedSet_();  // by name, no prototype (a player named constructor)
  out.excluded = [...sxSet_()];  // the ids left out of the statistics (sxSet_), for the Analyses report and the admin
  // me: the caller's own id, only with its name and right code (the admin page marks "you").
  const {name, pin} = clean_(q || {});
  if (name && /^\d{4}$/.test(pin) && ra && !blocked_(name)) {
    const r = find_(ra, name), row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null, h = codeOf_(row, name, pin);  // the stored cell (codeOf_)
    if (h) {
      out.me = id(name);
      if (!archived_(row) && adminAcct_() !== h) try { adminClaim_(name, h); } catch (e) {}  // the admin's account (adminAcct_)
      // Pierre's grants, once, to the admin's account (rolesSeed_); a failure is a Deploy log line, never silent, never
      // the reader's error; the seed's next try finishes it.
      if (q.who && !archived_(row) && adminAcct_() === h) try { rolesSeed_(name, h, q.who); } catch (e) { roleLog_('seed failed, tried again at the next read: ' + errText_(e)); }
    } else if (r) failed_(name);
  }
  if (q && q.short && !q.devs) {  // the short form (above): the rows Activity draws from, no player summaries
    out.short = 1;
    if (sh && sh.getLastRow() > 1) out.rows = shortRows_(sh, id, arch);
    out.names = shortNames_(ra, id);
    const sl = q.lean ? CORE_.rowsPack(out.rows) : null;
    if (sl) { out.lean = sl; delete out.rows; }
    return out;
  }
  const big = Object.create(null); const dt = ss.getSheetByName(DATA_TAB);
  if (dt && dt.getLastRow() > 1) dt.getRange(2, 1, dt.getLastRow() - 1, dt.getLastColumn()).getValues().forEach(r => { big[String(r[0]).toLowerCase()] = r.slice(2).map(String).join(''); });
  // A surprise card's answer (core.js winkRow) is served to no reader: the admin's pages and analyses never count it.
  if (sh && sh.getLastRow() > 1) out.rows = logRows_(sh, READ_W).filter(r => r[0] && !CORE_.winkRow(r)).map(r => q && q.devs ? answerOut_(r, id, arch).concat([null, String(r[DEV_COL] || '')]) : answerOut_(r, id, arch));
  if (ra && ra.getLastRow() > 1) ra.getRange(2, 1, ra.getLastRow() - 1, 8).getValues().filter(r => r[0] && !arch.has(lc_(r[0])))  // no archive
    .forEach(r => out.players[id(r[0])] = [Number(r[2]) || 0, Number(r[3]) || 0, Number(r[4]) || 0, abilities_(big[String(r[0]).toLowerCase()] || r[7])]);
  const lean = q && q.lean ? CORE_.rowsPack(out.rows) : null;
  if (lean) { out.lean = lean; delete out.rows; }
  return out;
}
// The short form's rows (answers_ with short): one Answers row's id, time, right, mode, anonymous flag and subject, as
// answerOut_ serves them, at the same indexes, every other value null, the row ending at the subject. Reads the tab's first
// 6 columns and its Subject column, not its whole width (READ_W). A surprise card's answer is left out, as in the full read.
const SHORT_W = SUBJ_COL + 1;
function shortRows_(sh, id, arch){
  const n = sh.getLastRow() - 1, t0 = Date.now();
  if (n < 1) return [];
  const mc = sh.getMaxColumns ? sh.getMaxColumns() : SHORT_W, a = sh.getRange(2, 1, n, Math.min(6, mc)).getValues(),
    s = mc > SUBJ_COL ? sh.getRange(2, SUBJ_COL + 1, n, 1).getValues() : null;  // a tab older than its Subject column reads blank
  TIM_.n = n; tim_('read Answers short', t0, n, 7);  // the Timings tab, as logRows_ (its own name: 7 columns, not READ_W)
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = a[i];
    if (!r[0] || CORE_.winkRow(r)) continue;
    const row = new Array(SHORT_W).fill(null);
    row[0] = id(r[0]); row[1] = new Date(r[1]).getTime() || 0; row[4] = Number(r[4]) ? 1 : 0; row[5] = String(r[5] === undefined ? '' : r[5]);
    row[11] = anonFlag_(r[0], arch); row[SUBJ_COL] = CORE_.rowSubject({[SUBJ_COL]: s ? s[i][0] : ''});
    out.push(row);
  }
  return out;
}
// The short form's names (answers_ with short, from vNEXT, REE-411): each live account's name, admin id and Board as the
// player list serves them (users_: {name, id, board}, the board 1 when blank, -1 hidden from the leaderboard), archives left
// out, in the RAs tab's order. Players › Activity names its sessions from them at its first draw, without waiting for the
// player list (users_ reads the whole Answers tab and replays every player). Only the tab's Name and Board columns are read.
function shortNames_(ra, id){
  if (!ra || ra.getLastRow() < 2) return [];
  const n = ra.getLastRow() - 1, bc = HEAD.indexOf('Board'), mc = ra.getMaxColumns ? ra.getMaxColumns() : bc + 1,
    nm = ra.getRange(2, 1, n, 1).getValues(), bd = mc > bc ? ra.getRange(2, bc + 1, n, 1).getValues() : null, out = [];  // a tab without its Board column: all shown
  for (let i = 0; i < n; i++) {
    const b = bd ? bd[i][0] : '', row = []; row[bc] = b;
    if (!nm[i][0] || archived_(row)) continue;
    out.push({name: String(nm[i][0]), id: id(nm[i][0]), board: b === '' ? 1 : Number(b)});
  }
  return out;
}
// One Answers row as readAnswers serves it (above): id, the player's admin id (aid_, memoised by the caller); arch, the
// archived names (anonFlag_). Also the rows of the admin's light read (live_), so both read alike.
function answerOut_(r, id, arch){
  const sj = CORE_.rowSubject(r);
  return [id(r[0]), new Date(r[1]).getTime() || 0, String(r[2]), String(r[3]), Number(r[4]) ? 1 : 0, String(r[5]), String(r[6])]
    .concat([8, 9, 10].map(i => r[i] === '' ? null : Number(r[i])), [String(r[11] || ''), anonFlag_(r[0], arch)],
      [12, 13, 14].map(i => r[i] === '' || r[i] == null ? null : Number(r[i])), [String(r[15] || ''), r[16] === '' || r[16] == null ? null : Number(r[16])],
      [sj, String(r[18] || '') || (CORE_.SUBJECTS.find(S => S.id === sj) || {}).rank || '', String(r[19] || ''), String(r[20] || ''), String(r[21] || '')], [CORE_.scoreRec(r[SC_COL])], [rejectedOut_(r[RJ_COL])]);
}
// The Rejected tries cell (a JSON list written by rejected_) as the list of strings readAnswers serves, null when blank or
// unreadable (a cell edited by hand); read again with the same cuts as it was written, so no reader meets more.
function rejectedOut_(x){
  let L = null;
  try { L = JSON.parse(String(x || '')); } catch (e) {}
  L = Array.isArray(L) ? L.filter(t => typeof t === 'string' && t).map(t => t.slice(0, 40)).slice(0, 10) : [];
  return L.length ? L : null;
}
// The admin's light read (a live Players › Activity): POST {readLive: 1, token} →
// {ok, rows, last, n, k, roster}, re-read every minute while that page is open and in view (admin.js liveRead), where readAnswers
// sends the whole tab. rows: the Answers tab's last LIVE_N rows with a player, as readAnswers serves them (answerOut_),
// in the tab's order, a surprise card's left out (core.js winkRow). last: {admin id (aid_): time ms of the player's last
// answer}, every player and device not signed in with one, a deleted account's answers and an archive's left out
// (anonFlag_ 2, as no reader counts them as a player), read from the Activity tab (one row per player, its QUERY's max
// time) while it holds the script's formula, else from the Name, Time and Mode columns. n: the tab's answer rows (from
// row 2), k: how many of the last were read (the window). roster: when an account last left normal operation
// (rosterAt_, as readAnswers sends it), so the admin reads the whole log again after a delete, merge or archive. Admins only (isAdmin_, whose answer is kept 10 minutes, so a read every minute asks GitHub once in ten). A
// read only, as readAnswers: no script lock, nothing written, so it never makes a save or an anonymous send wait.
const LIVE_N = 50;
function live_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName('Answers'), out = {ok: true, rows: [], last: {}, n: 0, k: 0, roster: rosterAt_()};
  if (!sh || sh.getLastRow() < 2) return out;
  const salt = anonSalt_(), ids = Object.create(null), id = n => ids[n] = ids[n] || aid_(n, salt), arch = archivedSet_();  // by name, no prototype (a player named constructor)
  const n = out.n = sh.getLastRow() - 1, k = out.k = Math.min(n, LIVE_N), w = sh.getMaxColumns ? Math.min(READ_W, sh.getMaxColumns()) : READ_W;
  out.rows = sh.getRange(n - k + 2, 1, k, w).getValues().map(r => w < READ_W ? r.concat(new Array(READ_W - w).fill('')) : r)
    .filter(r => r[0] && !CORE_.winkRow(r)).map(r => answerOut_(r, id, arch));
  const act = ss.getSheetByName('Activity'), f = act ? act.getRange(1, 1).getFormula() : '';
  const L = act && act.getLastRow() > 1 && (f === ACTIVITY || f === ACTIVITY_V1)  // V1: from before the first surprise card, none to leave out
    ? act.getRange(2, 1, act.getLastRow() - 1, 4).getValues().map(r => [r[0], r[3]])
    : sh.getRange(2, 1, n, 6).getValues().filter(r => r[0] && !CORE_.winkRow(r)).map(r => [r[0], r[1]]);
  L.forEach(([nm, t]) => {
    if (!nm || anonFlag_(nm, arch) === 2) return;
    const i = id(nm), ms = new Date(t).getTime() || 0;
    if (ms > (out.last[i] || 0)) out.last[i] = ms;
  });
  return out;
}
// Per-genus ability (th) from an RA's saved progress, nothing else from it.
function abilities_(data){
  const out = {};
  try { const P = JSON.parse(dataKey_(JSON.parse(data || '{}'), 'progress') || '{}'); Object.keys(P).forEach(g => { if (typeof P[g].th === 'number') out[g] = P[g].th; }); } catch (e) {}
  return out;
}

