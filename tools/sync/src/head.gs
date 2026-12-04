// IMR Reef ID: progress sync for the RAs, stored in this Google Sheet. VERSION 262 (2026-12-04). History: tools/sync/HISTORY.md in the repository.
// Setup: Extensions > Apps Script, paste this file, Deploy > New deployment > Web app,
// Execute as: Me, Who has access: Anyone. Put the /exec URL in SYNC_URL in app.js.
// Each RA picks a name and a 4-digit code in the app; the code only stops accidental overwrites.

// The app's old id, kept as the salt of the code hashes (hash_) and of the public anonymous ids (admin.js): changing it
// would lock every player out.
const SALT = 'imr-coral-id';  // rename-app: keep
// The app's keys under their names before and after the app's rename (core.js LEGACY_KEYS). A player's saved data holds
// the new names, the old ones (an old app saved it last), or both (the app also sends the old names while old apps may
// read them): the new name first, else the old one.
const DATA_KEYS_ = {  // rename-app: keep-begin
  progress: ['reefid-sync-coral-progress', 'imr-coral-progress'],
  reset: ['reefid-sync-coral-reset', 'imr-coral-reset'],
  ach: ['reefid-sync-ach', 'imr-coral-ach']
};  // rename-app: keep-end
function dataKey_(data, k){ const d = data || {}, n = DATA_KEYS_[k]; return d[n[0]] !== undefined ? d[n[0]] : d[n[1]]; }
// Progress and Board: the player's progress % (as the app shows it) and 0 when they chose to stay off the public
// leaderboard (blank or 1 = shown); -1 = hidden by an admin (userBoard), kept whatever the player's app sends.
const HEAD = ['Name', 'Updated', 'Learned', 'Seen', 'Total', 'Review first', 'Code hash', 'Data', 'Progress', 'Board'];
const COLORS = {ok: '#dcefd9', mid: '#e3f1f3', weak: '#f7dcd6', new: '#f2f2f2'};
const LABELS = {ok: 'Learned', mid: 'Learning', weak: 'Review', new: ''};
// One row per quiz answer: the history behind each RA's progress. Activity sums it up per RA. Every reader takes the
// first columns by position (answers_, stats_, users_, the Activity QUERY), so new columns go at the end; the newer ones
// are read by name (LOG.indexOf). A column blank in a row means the app that logged it did not send it. The columns
// after the first twelve (docs/ARCHITECTURE.md "Progress sync (Google Sheet)"):
// - Seconds: from the question's photos in view to the answer (0-600, 0.1 s); Enlarged: 1 when a photo was enlarged.
// - Typed: a typed answer's raw text as first typed (up to 40 characters); Retyped right: its spelling step (quiz.js
//   typeBind), 1 when a close typo was retyped exactly, 0 when the retype was still wrong or skipped. Logged only.
// - Subject: the subject's id (core.js SUBJECTS), blank meaning coral. Rank: the rank asked. For every subject, Genus
//   shown, Answered and Choices hold the units' ids (a coral genus, f:Damselfishes, g:Chromis); Taxon shown and Taxon
//   answered their names when an id is not its name; Species shown the species of the photos shown (a species with no
//   name yet by its label, Goniobranchus sp. 5). Only the subject the sheet replays (core.js SUBJECTS replay: the
//   corals) feeds what the script computes (answerRows_); the others' rows are logged and served (readAnswers).
// - Scoring: what the app scored the answer with (core.js scoreRec as JSON), so the full replay scores it the same.
// - Rejected tries: the texts a typed answer refused before it was given (quiz.js typeBind), a JSON list (at most 10,
//   each cut to 40 characters). Served by readAnswers as a list of strings, null when none (answerOut_, index 23).
// - Device: the anonymous id of the device that sent the answer (sync.js devId), blanked when a deleted account's
//   answers are kept as "~deleted <id>" (deleteAccount_, rule D7). Logged; served only to a readAnswers asked with devs.
// - Photo answered: the photo tapped in a Find the X (mode |f), its file stem (pa), as Photos is capped (PH, 400);
//   Answered keeps that photo's unit. Logged only.
// - Content version: the content the answer's subject was built from (core.js contentVersion), 'c' and up to 15
//   lower-case letters and digits (docs/ROADMAP.md "Content versions and duplicate-safe answers"). Logged only.
// - Context (from v239): what produced the answer, as JSON: the app's part (cx: b its build, r its subject's rules
//   version, f the record format; core.js ctxRec keeps each that checks) and this script's VERSION (v), written for every
//   answer it logs, an old app's included (context_). Rows logged before the column existed stay blank. From vNEXT, the
//   answer's selection record (sl: how its question was chosen; core.js selCheck) as s, when the app sent one that
//   checks. Logged only.
// - Offered (from v239): every stimulus the question showed with its role (of: core.js offerOf), as JSON, blank when
//   any item fails its check (core.js offerRec: 12 items, a unit or a photo 80 characters, the cell 2,000). Logged only.
// The answer-level fields name no one, so they travel with their row (merge, delete, archive).
// Id, the answer's attempt id (core.js answerId): an id the tab already has, or one met earlier in the same send, is
// skipped (freshAnswers_, logAnswers_), so a retried send never logs an answer twice.
const LOG = ['Name', 'Time', 'Genus shown', 'Answered', 'Right', 'Mode', 'Photos', 'Id', 'Expected', 'Ability', 'New photos', 'Choices', 'Seconds', 'Enlarged', 'UTC offset', 'Typed', 'Retyped right', 'Subject', 'Rank', 'Taxon shown', 'Taxon answered', 'Species shown', 'Scoring', 'Rejected tries', 'Device', 'Photo answered', 'Content version', 'Context', 'Offered'];
// The columns the readers take (answerRows_, readAnswers, live_, the stats' fold, the one-shot renames): every one before
// Context, so the logged-only columns at the end, which no reader takes yet, never add to a request's read of the tab.
const READ_W = LOG.indexOf('Context');
const DEV_COL = LOG.indexOf('Device');
const SC_COL = LOG.indexOf('Scoring');
const RJ_COL = LOG.indexOf('Rejected tries');  // 23: the same index in readAnswers rows (answerOut_)
// The Activity tab (one formula over the Answers tab): answers, right and last answer per player. A surprise card's
// answer (Mode wink, core.js WINK_MODE) counts in none of them; the older formula (ACTIVITY_V1) is replaced when the
// first one is logged (logAnswers_), a formula edited by hand is left alone.
const ACTIVITY = '=QUERY(Answers!A:F, "select A, count(E), sum(E), max(B) where A is not null and (F is null or F <> \'wink\') group by A order by max(B) desc label count(E) \'Answers\', sum(E) \'Right\', max(B) \'Last answer\'", 1)';
const ACTIVITY_V1 = '=QUERY(Answers!A:E, "select A, count(E), sum(E), max(B) where A is not null group by A order by max(B) desc label count(E) \'Answers\', sum(E) \'Right\', max(B) \'Last answer\'", 1)';

// A tab that exists but is empty (made by hand) gets its header too, as a new one does: find_ on a tab without its
// header would throw, and every replay stored there would fail.
function sheet_(name, head){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (head && sh.getLastRow() < 1) { sh.appendRow(head); sh.setFrozenRows(1); sh.getRange(1, 1, 1, head.length).setFontWeight('bold'); if (head === HEAD) sh.hideColumns(7, 2); }
  return sh;
}
function hash_(name, pin){
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, SALT + '|' + name.toLowerCase() + '|' + pin));
}
const VERSION = 262;  // assigned at merge with the header line (tools/sheet_version.py --assign; a PR never edits either: rule D3); every reply carries it as v
function json_(o){ o.v = VERSION; return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function find_(sh, name){
  if (sh.getLastRow() < 1) return 0;  // an empty tab holds no name (a range of no row throws)
  const names = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => String(r[0]).toLowerCase());
  const i = names.indexOf(name.toLowerCase());
  return i > 0 ? i + 1 : 0;
}
// A name is cut at its last whole character within 40 UTF-16 code units (core.js nameCut: never inside an emoji; a name
// within the limit is kept as it is). The app's form makes a new name NFC (core.js nameClean), as an admin archive name
// is here (users_ userArchive); a save keeps the spelling it sent (doPost_), so an older app's account is its own.
function clean_(p){ return {name: CORE_.nameCut(String(p.name || '').trim()), pin: String(p.pin || '').trim()}; }
// Why a new account name is refused (REE-35), '' when it is not: 'invisible' when it holds an invisible character
// (core.js nameHidden: zero-width, bidi control, other format characters), 'lookalike' when it looks like the name of an
// account in the RAs tab (sh), archives included, in any case (core.js nameKeys: a Cyrillic a, U+0430, for a Latin a,
// a decomposed accent, a zero-width space; another Unicode form of a taken name too). The app's form says it before
// signing in (the load's taken); a save that would make the account is refused (doPost_).
function nameIssue_(sh, name){
  if (CORE_.nameHidden(name)) return 'invisible';
  if (sh.getLastRow() < 2) return '';
  const k = new Set(CORE_.nameKeys(name));
  return sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().some(r => r[0] !== '' && CORE_.nameKeys(String(r[0])).some(x => k.has(x))) ? 'lookalike' : '';
}
// A user string never becomes a formula: a leading = + - @ gets Sheets' quote prefix (hidden, not part of the value read back).
// Also used for the code hash, whose base64 can start with +.
const safe_ = x => { const t = String(x == null ? '' : x); return /^[=+\-@]/.test(t) ? "'" + t : t; };
// Answer fields keep only the characters they can have; anything else is dropped.
const word_ = (x, re, n) => { const t = String(x == null ? '' : x).slice(0, n); return re.test(t) && !protoWord_(t) ? t : ''; };
// The caps of the cells that hold unit ids (docs/reviews/2026-11-23-one-id-scheme.md §2.8, from v244): a unit (Genus
// shown, Answered; the Reports tab's Expected and Answered) at most 64 characters, one id at most (subject:rank:Key); the
// Choices cell 800 (12 ids of 64 and their spaces); a Mode 200 (a duel's game, its suffixes and two ids of 64).
const CAP_ = {unit: 64, choices: 800, mode: 200};
// A whole value or nothing: one over its cap is written blank, never cut (word_ cuts first, and a cut id that still looks
// like an id would be stored as a wrong one).
const whole_ = (x, re, n) => { const t = String(x == null ? '' : x); return t.length > n ? '' : word_(t, re, n); };
// A value holding a name Object.prototype has (__proto__, constructor, toString…) as one of its
// words is refused as any malformed value (word_): as a photo, unit or mode it would reach the script's lookup maps
// (stats_, photoCheck_) and take the inherited member for its entry.
const PROTO_RE = new RegExp('(^|[\\s|:,])(' + Object.getOwnPropertyNames(Object.prototype).concat('__proto__').join('|') + ')(?=$|[\\s|:,])');
const protoWord_ = t => PROTO_RE.test(t);
// A row of the Answers tab holding such a word in its unit, answer, mode, photos or choices (logged before word_ refused
// them): left out of what the script computes from the log (answerRows_: the photo stats, the replays, the hold).
const protoRow_ = r => [2, 3, 5, 6, 11].some(i => r[i] != null && r[i] !== '' && protoWord_(String(r[i])));
// Wrong codes: after 5 for one name within 10 minutes, every attempt for that name waits 10 minutes (10,000 codes can't be tried).
const failKey_ = name => 'pinfail:' + name.toLowerCase();
const blocked_ = name => Number(CacheService.getScriptCache().get(failKey_(name)) || 0) >= 5;
function failed_(name){ const c = CacheService.getScriptCache(), k = failKey_(name); c.put(k, String(Number(c.get(k) || 0) + 1), 600); }

// Progress of any size: a Sheets cell holds at most 50,000 characters, so the progress JSON lives in the "Progress data" tab,
// one row per RA: name, revision, then the JSON in chunks of 45,000 characters. RAs column H keeps the JSON when it fits
// (readable, and what older script versions read), else '@Progress data'. The revision counts writes (stale-write check).
const DATA_TAB = 'Progress data', CHUNK = 45000;
function dataRow_(name){ const sh = sheet_(DATA_TAB, ['Name', 'Revision', 'Data']), r = find_(sh, name); return {sh: sh, r: r}; }
function readData_(name, h){
  const d = dataRow_(name);
  if (!d.r) return {rev: 0, json: h && h !== '@' + DATA_TAB ? h : '{}'};
  const row = d.sh.getRange(d.r, 1, 1, d.sh.getLastColumn()).getValues()[0];
  return {rev: Number(row[1]) || 0, json: row.slice(2).map(String).join('') || '{}'};
}
function writeData_(name, json, rev){
  const d = dataRow_(name), r = d.r || d.sh.getLastRow() + 1, parts = [];
  for (let i = 0; i < json.length; i += CHUNK) parts.push(safe_(json.slice(i, i + CHUNK)));
  const old = d.r ? d.sh.getLastColumn() : 0, row = [safe_(name), rev].concat(parts);
  while (row.length < old) row.push('');  // clear chunks left over from a longer copy
  d.sh.getRange(r, 1, 1, row.length).setValues([row]);
}

