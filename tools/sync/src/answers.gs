// The data of a light save p (sync.js syncOnce), against the saved copy old at revision rev. A
// delta (dz, core.js dataDelta) against the copy the app holds at its revision at: that copy is the saved one under the
// new key names (core.js keysIn, the generation _acct left out, as a load serves it), the delta applied (dataPatch), and
// the result taken only when its checksum is the app's (sum: the whole data the app holds, dataSum); null otherwise.
// Without a delta, the app's data as it is. Either way under the new names only: the old names are added here
// (core.js withLegacy, for a device still on an app from before the rename).
// form: the subjects whose ids the app holds in the new form: the copy it holds, and so the one its delta and its checksum
// are of, is the saved copy in that form (core.js idCopy), and the result goes back to the form the sheet keeps at the caller.
function lightData_(p, old, rev, form){
  if (p.dz === undefined) return CORE_.withLegacy(p.data && typeof p.data === 'object' ? p.data : {});
  if (typeof p.at !== 'number' || p.at !== rev) return null;  // (a delta against another revision is answered 'stale' first)
  const base = CORE_.keysIn(old); delete base._acct;
  const d = CORE_.dataPatch(CORE_.idCopy(base, CORE_.idAsk(form), form.concat(CORE_.idSwitchedList())), p.dz);
  return d && CORE_.dataSum(d) === p.sum ? CORE_.withLegacy(d) : null;
}
// A light save's gzip, in base64 (sync.js gzip64), read back as text.
function unzip_(z){ return Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(z), 'application/x-gzip')).getDataAsString('UTF-8'); }

// Appends new answers to the Answers tab, skipping ids already anywhere in it (a resend after a lost reply).
// The answers of a send the Answers tab does not have yet (by id): what the flood caps count (a device sending again
// what it already sent must not use up its quota). The ids read once are handed to logAnswers_. An id met twice in the
// same send counts once (newIds_), and a send with no answer reads nothing. An entry whose id the tab never takes
// (core.js logIdOk, as logAnswers_ checks it) is not fresh: never logged, never counted.
function freshAnswers_(answers){
  const L = (Array.isArray(answers) ? answers : []).filter(a => a && CORE_.logIdOk(a.id));
  if (!L.length) return {seen: null, fresh: []};
  const t0 = Date.now(), sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Answers'), n = sh ? sh.getLastRow() - 1 : 0;
  const seen = new Set(n > 0 ? sh.getRange(2, 8, n, 1).getValues().map(r => String(r[0])) : []);
  if (n > 0) { TIM_.n = n; tim_('read Answer ids', t0, n, 1); }  // the Timings tab
  return {seen: seen, fresh: newIds_(L, seen)};
}
// The answers of L whose id is not in seen, each id once (the first): the same answer twice in one send (a queue that
// holds it twice) is logged once, as a resend is. An id is compared as the tab keeps it (its first 20 characters,
// logAnswers_), so a longer one sent again is never taken for a new answer. seen is left as it is.
const newIds_ = (L, seen) => { const got = new Set(); return L.filter(a => { const k = String(a.id).slice(0, 20); if (seen.has(k) || got.has(k)) return false; got.add(k); return true; }); };
// dev: the sending device's anonymous id (dev_), in every row of the send; blank when the app sent none.
function logAnswers_(name, answers, seen0, dev){
  if (!Array.isArray(answers) || !answers.length) return;
  const dv = dev_(dev);
  const sh = sheet_('Answers', LOG);
  // The new columns first: the header check below reads the last one, which an older tab has not.
  if (sh.getMaxColumns && sh.getMaxColumns() < LOG.length) sh.insertColumnsAfter(sh.getMaxColumns(), LOG.length - sh.getMaxColumns());
  if (sh.getRange(1, LOG.length).getValue() !== LOG[LOG.length - 1]) sh.getRange(1, 1, 1, LOG.length).setValues([LOG]).setFontWeight('bold');  // an older tab: the new columns get their header
  const act = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Activity');
  if (!act) sheet_('Activity').getRange(1, 1).setFormula(ACTIVITY);
  else if (answers.some(CORE_.winkEntry) && act.getRange(1, 1).getFormula() === ACTIVITY_V1) act.getRange(1, 1).setFormula(ACTIVITY);  // the formula that leaves the surprise cards out
  const n = sh.getLastRow() - 1, t0 = Date.now();
  const seen = seen0 || new Set(n > 0 ? sh.getRange(2, 8, n, 1).getValues().map(r => String(r[0])) : []);
  if (!seen0 && n > 0) { TIM_.n = n; tim_('read Answer ids', t0, n, 1); }  // the Timings tab
  // A unit may be a family (f:Damselfishes) or scientific genus (g:Chromis), in Genus shown, Answered, Choices and a
  // duel's mode; still a letter first, so nothing can start a formula. A unit, a Mode and the Choices are kept whole or
  // blank (whole_, CAP_), never cut.
  const G = /^[A-Za-z][A-Za-z0-9: -]*$/, M = /^[A-Za-z0-9:|-]*$/, PH = /^[A-Za-z0-9_. -]*$/, CH = /^[A-Za-z0-9: ]*$/;
  // Species shown also takes a species with no name yet by its label, a number after "sp. " (Goniobranchus sp. 5,
  // tools/seaslug_informal.json): a digit only in that number (1 to 3 digits, ending its name), nowhere else; still a
  // letter first, so nothing can start a formula.
  const W = /^[a-z]{1,20}$/, TX = /^[A-Za-z][A-Za-z0-9 .&'()-]*$/, SP = /^[A-Za-z](?:[A-Za-z .,()-]| sp\. [0-9]{1,3}(?=,|$))*$/;
  const subj = a => word_(a.s, W, 20) || CORE_.SUBJECTS[0].id;  // an old app sends none: its answers are coral
  const rank = (a, sj) => word_(a.rk, W, 20) || (CORE_.SUBJECTS.find(S => S.id === sj) || {}).rank || '';
  // An answer in the new form of a unit id (core.js idEntry, idIn: the unit shown and answered, the choices, a duel's mode,
  // what was offered) is brought to the form the sheet keeps, whoever sent it, so the log holds one form and every cap and
  // pattern below reads it as before.
  // A fish answer from an old app names an old entry (t01): renamed here to its family (core.js renameLogEntry, the
  // row's species shown deciding a split entry), so the log holds family ids only.
  // CV: a content version as core.js contentVersion makes it ('c' and a hash53, 16 characters at most), else
  // blank: a longer text or anything but a text is never cut or read into one.
  const CV = /^c[a-z0-9]{1,15}$/;
  // An id of a-z and 0-9 only (core.js logIdOk): the device keeps an entry with another one queued (sync.js logAcked).
  const rows = newIds_(answers.filter(a => a && CORE_.logIdOk(a.id)), seen).slice(0, 2000)
    .map(a00 => { const a0 = CORE_.idEntry(a00, id => CORE_.idKept(id, subj(a00))), a =CORE_.renameLogEntry(CORE_.subjectOf(subj(a0)), a0), sj = subj(a); return [safe_(name), new Date(a.t), whole_(a.g, G, CAP_.unit), whole_(a.a, G, CAP_.unit), a.ok ? 1 : 0, whole_(a.m, M, CAP_.mode), word_(a.ph, PH, 400), String(a.id).slice(0, 20), num_(a.e), num_(a.th), num_(a.nw), whole_(a.ch, CH, CAP_.choices), secs_(a.rt), flag_(a.zm), tz_(a.tz), typed_(a.ty), flag_(a.tr),
      sj, rank(a, sj), word_(a.tn, TX, 80), word_(a.ta, TX, 80), word_(a.sp, SP, 300), scoring_(a.sc), rejected_(a.rj), dv, word_(a.pa, PH, 400), typeof a.cv === 'string' ? word_(a.cv, CV, 40) : '', context_(a.cx, a.sl), offered_(a.of)]; });  // Photo answered checked as Photos
  if (!rows.length) return;
  const at = sh.getLastRow() + 1, extra = at + rows.length - 1 - sh.getMaxRows();
  if (extra > 0) sh.insertRowsAfter(sh.getMaxRows(), extra);  // getRange can't reach past the grid
  sh.getRange(at, 1, rows.length, LOG.length).setValues(rows);
  dropHold_(name);
  try { photoAlert_(name, rows); } catch (e) {}  // flagged, never refused
}
const num_ = x => typeof x === 'number' && isFinite(x) ? x : '';
// A device id as the app makes it (sync.js devId: a string of 10 lower-case letters and digits; 8 to 16 accepted,
// as the Events' Device, events_), else blank: never anything a cell could read as a formula.
const dev_ = x => typeof x === 'string' && /^[a-z0-9]{8,16}$/.test(x) ? x : '';
// Seconds to answer, 0-600 to the tenth (blank when the app sent none: photos never loaded); and a 0/1 flag (blank when
// not sent).
const secs_ = x => typeof x === 'number' && isFinite(x) ? Math.round(Math.max(0, Math.min(600, x)) * 10) / 10 : '';
const flag_ = x => x === 1 || x === true ? 1 : x === 0 || x === false ? 0 : '';
// The device's UTC offset when the answer was given, in whole minutes east of UTC (-720 to +840 exist; blank when the
// app sent none or something else), logged only: the time of day at home for the analyses.
const tz_ = x => Number.isInteger(x) && Math.abs(x) <= 840 ? x : '';
// A typed answer's raw text, control characters out, trimmed, at most 40 characters, never read as a formula (safe_).
const typed_ = x => typeof x === 'string' ? safe_(x.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 40)) : '';
// The texts a typed answer refused before it, each as typed_ (control characters out, trimmed, 40 characters at most),
// at most 10, in order, as a JSON list; blank when none (or the app sent none).
const rejected_ = x => { const L = Array.isArray(x) ? x.filter(t => typeof t === 'string').map(t => t.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 40)).filter(Boolean).slice(0, 10) : []; return L.length ? JSON.stringify(L) : ''; };
// The scoring record (core.js scoreRec: only its known fields, each checked), as JSON; blank when the app sent none.
const scoring_ = x => { const o = CORE_.scoreRec(x); return o ? JSON.stringify(o) : ''; };
// The answer's Context (core.js ctxRec: the app's build, rules version and record format, each kept when it checks),
// then this script's VERSION as v, never the app's: written for every answer logged, one that sent none included. Then
// the answer's selection record (sl, core.js selCheck: how its question was chosen) as s, left out when the app sent
// none or it fails its check; no reader takes it (the readers stop before the Context, READ_W).
const context_ = (x, sl) => { const s = CORE_.selCheck(sl); return JSON.stringify(Object.assign(CORE_.ctxRec(x), {v: VERSION}, s ? {s} : {})); };
// What the question showed (core.js offerRec), as JSON; blank when the app sent none or any item fails its check.
const offered_ = x => { const L = CORE_.offerRec(x); return L ? JSON.stringify(L) : ''; };

// The opening hold, kept here so it follows the player from one device to another (model.js holdStep, docs/LEARNING.md
// "Held while the player falls behind"): over the answers in time order, h = max(0, h + expected - right - SLACK),
// rounded to 1/1000 at each step as the app does; no new genus card while h is 1.5 or more (the app decides that).
// Answers of the gentle restart (mode with |w) do not count; only the answers since the player's last progress reset
// count (reefid-sync-coral-reset, as the app starts the hold over then).
// Expected is each answer's full prediction from v251 (core.js holdE; REE-376, Pierre, 2026-12-02 07:28): the logged e with
// the format offset o of its Scoring record, as the app reads it (model.js holdRead, gated on that version: HOLD_SHEET,
// rule D4); a row with no offset (logged before the scoring record, or a format fitted at 0) reads its e as before.
// One path for every subject the sheet replays (holdSubjects_): each subject's hold over its own answers (subjRows_)
// since its own reset (resetOf_ with its id), as the device keeps one hold per subject (model.js HOLDK).
// HOLD.SLACK is model.js INTRO.SLACK: keep both in step (tests/sync.test.js replays model.js on the same answers).
// The app takes it and adds its own answers the sheet has not confirmed yet (model.js holdSync). Cached per player and
// subject until their next answers are logged or moved (logAnswers_, relabel_, dropRows_).
// F: the way a cached hold was summed (1: the full prediction, v251): a hold cached by the script before it reads as
// missing, so the hold of a player with no new answer is not served in the old way for the hours it was kept.
const HOLD = {SLACK: 0.1, IDS: 500, F: 1};
const holdSubjects_ = () => [CORE_.replaySubject()].concat(CORE_.replayedSubjects());
// 'hold~<subject>:<name>': the subject first, so no name can read as another subject's key (the name follows the colon).
const holdKey_ = (name, sid) => 'hold~' + (sid || CORE_.replaySubject()) + ':' + lc_(name);
function dropHold_(name){ ROWS_ = null; holdSubjects_().forEach(id => { try { CacheService.getScriptCache().remove(holdKey_(name, id)); } catch (e) {} }); }
// The first-launch answer in a player's saved data (reefid-sync-coral-start), null when there is none or it is broken.
// sid: another subject's (core.js subjKey, startKey: reefid-sync-fish-start, -reset), under its new key name or
// the one from before the rename (core.js keyLegacy).
const subjData_ = (data, k) => { const d = data || {}, o = CORE_.keyLegacy(k); return d[k] !== undefined ? d[k] : o ? d[o] : undefined; };
function startOf_(data, sid){
  try { const o = JSON.parse((sid ? subjData_(data, CORE_.startKey(sid)) : (data || {})['reefid-sync-coral-start']) || 'null'); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
}
function resetOf_(data, sid){
  try { return resetAt_(JSON.parse((sid ? subjData_(data, CORE_.subjKey(sid, 'reset')) : dataKey_(data, 'reset')) || '""')); } catch (e) { return 0; }
}
// A progress reset time as the app keeps it (an ISO string) in ms, 0 when there is none.
const resetAt_ = t => typeof t === 'string' && t ? new Date(t).getTime() || 0 : 0;
// Returns {h, ids}: ids = the answer ids of the player's last HOLD.IDS rows counted, so the app does not add again the
// answers of a send whose reply was lost (they are already in h), and every row from pt on (the time of the oldest
// answer the device still queues, as replay_ reads it: a lost reply can leave up to 2,000 answers already logged in the
// queue). The cache keeps the last HOLD.IDS and the time of the first of them (t): a pt before it reads the rows again.
// light (a request of the lighter saves, sync.js): only the ids from pt on, the only ones such an app reads (every
// answer it still queues is at pt or later; holdSync adds the queued answers not among them), not the last HOLD.IDS:
// up to 500 ids, several KB, in every reply. The cache keeps their times (tt) for it; a cache without them is read again.
// sid: the subject whose answers count (holdSubjects_), the replay subject's by default.
function hold_(name, since, pt, light, sid){
  const c = CacheService.getScriptCache(), k = holdKey_(name, sid), hit = c.get(k),
    from = typeof pt === 'number' && isFinite(pt) ? pt - 1000 : Infinity,
    mine = (ids, tt) => (light ? ids.filter((x, i) => tt[i] >= from) : ids);
  // The cached hold is used only while the Answers tab has as many rows as when it was read
  // (n): a request that read the tab before another logged answers must not keep its older hold in the cache.
  const tab = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Answers'), nAll = tab ? tab.getLastRow() : 0;
  if (hit) { const o = JSON.parse(hit); if (o.f === HOLD.F && o.s === since && o.ids && typeof o.t === 'number' && from > o.t && o.n === nAll && (!light || Array.isArray(o.tt))) return {h: o.h, ids: mine(o.ids, o.tt || [])}; }
  const who = lc_(name), all = subjRows_(sid || CORE_.replaySubject()), nRead = ROWS_LAST_ || nAll;  // the tab's rows as read, every subject's
  let h = 0;
  const rows = all
    .filter(r => lc_(r[0]) === who && !/\|w(\||$)/.test(String(r[5])))
    .map(r => [new Date(r[1]).getTime() || 0, Number(r[4]) ? 1 : 0, CORE_.holdE(Number(r[8]) || 0, String(r[5]), r[11], r[SC_COL]), String(r[7])])  // Expected with its format offset (core.js holdE; the tab's Mode, Choices, Scoring)
    .filter(r => r[0] > since)
    .sort((a, b) => a[0] - b[0]);  // stable: answers logged with the same time keep the sheet's order
  rows.forEach(([, ok, e]) => { h = Math.max(0, Math.round((h + e - ok - HOLD.SLACK) * 1000) / 1000); });
  const last = rows.slice(-HOLD.IDS), ids = rows.filter((r, i) => (!light && i >= rows.length - HOLD.IDS) || r[0] >= from).map(r => r[3]);
  try { c.put(k, JSON.stringify({f: HOLD.F, s: since, h: h, ids: last.map(r => r[3]), tt: last.map(r => r[0]), t: last.length ? last[0][0] : 0, n: nRead}), 21600); } catch (e) {}
  return {h: h, ids: ids};
}
// The holds a load or save reply carries (load_, doPost_): holds, {subject: {h, ids}} for every subject the sheet
// replays, each since its own reset; a subject that fails is left out (the app keeps its own). The replay subject's is
// also hold and holdIds, which an app before the holds reads alone (sync.js holdOf, holdAdopt: each subject adopts
// its own from holds). holds only for a light request
// (every app since the lighter saves): an older app never reads it, and its non-light ids (the last HOLD.IDS of each
// subject) would add several KB to each of its replies.
function holdsInto_(out, name, data, pt, light){
  const R = CORE_.replaySubject(), H = {};
  (light ? holdSubjects_() : [R]).forEach(id => { try { H[id] = hold_(name, resetOf_(data, id), pt, light, id); } catch (err) {} });
  if (H[R]) { out.hold = H[R].h; out.holdIds = H[R].ids; }
  if (light) out.holds = H;
}

// The Answers tab read once per request (every LOG column): hold_, replay_, stats_ and the admin's replays go through
// it. Only the rows of the subject the sheet replays (core.js SUBJECTS replay: the corals; a row with no subject is
// one): another subject's answer rates no photo and counts in no confusion, hold or replay of this one (its own are read
// from subjRows_). Dropped whenever answers are logged or moved (dropHold_), and at the start of each request.
let ROWS_ = null, ROWS_LAST_ = 0;  // ROWS_LAST_: the tab's last row when ROWS_ was read (hold_ keys its cache by it)
const SUBJ_COL = LOG.indexOf('Subject');  // 17, core.js LOG_SUBJ: the same index in readAnswers rows
const replayed_ = r => CORE_.rowSubject(r) === CORE_.replaySubject() && !CORE_.winkRow(r);  // never a surprise card's
function answerRows_(){
  if (ROWS_) return ROWS_;
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Answers');
  ROWS_LAST_ = sh ? sh.getLastRow() : 0;
  // protoRow_: never a row with a reserved word; each row's units in the form the sheet keeps its subject in (core.js
  // idRowKept: a row logged before a subject was switched is read as the scheme's), so every reader sees one form
  ROWS_RAW_ = sh ? logRows_(sh, READ_W) : [];
  ROWS_ALL_ = ROWS_RAW_.filter(r => !protoRow_(r)).map(CORE_.idRowKept);
  return ROWS_ = ROWS_ALL_.filter(replayed_);
}
// The same read of the tab as it is (logRows_ READ_W: every row, no row left out, nothing respelled), for the admin's
// player list (usersDo_), which counts every row it holds as the tab has it: one read of Answers a request, not two (REE-411).
// Read with answerRows_ and dropped with it (ROWS_); idRowKept copies the rows it respells, so these stay as read.
let ROWS_RAW_ = [];
function answerLog_(){ answerRows_(); return ROWS_RAW_; }
// The rows of another subject the sheet replays (core.js replayedSubjects: fish), from the same read of the tab
// (answerRows_), dropped with it; never a surprise card's answer.
let ROWS_ALL_ = [], SROWS_ = {of: null};
function subjRows_(sid){
  if (sid === CORE_.replaySubject()) return answerRows_();
  const base = answerRows_();
  if (SROWS_.of !== base) SROWS_ = {of: base};
  return SROWS_[sid] = SROWS_[sid] || ROWS_ALL_.filter(r => CORE_.rowSubject(r) === sid && !CORE_.winkRow(r));
}
// The Answers tab's rows (from row 2), its first k columns. An older tab has fewer columns until the next
// answer is logged (logAnswers_ adds them): what it lacks reads blank, so a reader never asks past the sheet's grid.
function logRows_(sh, k){
  const n = sh.getLastRow() - 1, t0 = Date.now();
  if (n < 1) return [];
  const w = sh.getMaxColumns ? Math.min(k, sh.getMaxColumns()) : k, v = sh.getRange(2, 1, n, w).getValues();
  TIM_.n = n; tim_('read Answers', t0, n, w);  // the Timings tab
  return w < k ? v.map(r => r.concat(new Array(k - w).fill(''))) : v;
}

