// IMR Reef ID: progress sync for the RAs, stored in this Google Sheet. VERSION 268 (2026-12-04). History: tools/sync/HISTORY.md in the repository.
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
//   answer it logs, an old app's included (context_). Rows logged before the column existed stay blank. From v267, the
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
// The code's fast hash, the form every account had before v263: SHA-256 of SALT|name|code, the salt the same for all.
// Never stored any more (codeMake_): it is only the input of the slow hash, and what a stored cell of the old form is
// compared with until the migration upgraded it (codeOk_, codesRun_).
function hash_(name, pin){
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, SALT + '|' + name.toLowerCase() + '|' + pin));
}
// The stored code (REE-31 step 2; Pierre, 2026-12-03 08:27 Manila, REE-284 point 1, «ok» to A: the name and code stay,
// hardened by a salt per account, a slow hash, and no wrong code locking a name for everyone). The RAs tab's Code hash
// cell holds 'k1$<N>$<salt>$<key>': the key is PBKDF2-HMAC-SHA256 (RFC 8018) of the code's fast hash (hash_), with
// the account's own random salt (32 hex digits, Utilities.getUuid) and N iterations, 32 bytes in hex. The cell stays
// the account's code-bound identity, as before: the Groups and Roles tabs' Code hash, the Removed tab and ADMIN_ACCT
// hold a copy of it, compared as it is (a code change or a new account under the name is another cell). N is in the
// cell, so a later version can raise KDF.N without touching a stored code. Computed in plain JavaScript (pbkdf2_), two
// SHA-256 blocks an iteration, never through a Utilities call per iteration; the 15-minute trigger logs what one costs
// on Apps Script (codesRun_). A wrong guess costs N iterations in the script, and the same against a copy of the sheet.
const KDF = {TAG: 'k1', N: 20000, RE: /^k1\$(\d{1,7})\$([0-9a-f]{32})\$([0-9a-f]{64})$/, CACHE: 21600};
const SHA_K_ = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98,
  0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6,
  0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3,
  0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e,
  0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116,
  0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814,
  0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
const SHA_IV_ = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
// One SHA-256 block: W's first 16 words (big-endian) into the state H (8 words, changed in place).
function shaBlock_(H, W){
  for (let t = 16; t < 64; t++) {
    const a = W[t - 15], b = W[t - 2];
    W[t] = (((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3)) + (((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10)) + W[t - 7] + W[t - 16] | 0;
  }
  let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
  for (let t = 0; t < 64; t++) {
    const t1 = h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + SHA_K_[t] + W[t] | 0,
      t2 = (((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c)) | 0;
    h = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
  }
  H[0] = H[0] + a | 0; H[1] = H[1] + b | 0; H[2] = H[2] + c | 0; H[3] = H[3] + d | 0;
  H[4] = H[4] + e | 0; H[5] = H[5] + f | 0; H[6] = H[6] + g | 0; H[7] = H[7] + h | 0;
}
// A string's UTF-8 bytes.
const utf8_ = s => Array.from(unescape(encodeURIComponent(String(s))), c => c.charCodeAt(0));
// SHA-256 of bytes after pre bytes already in the state H0 (a whole number of blocks): the 8 words of the digest.
function shaFrom_(H0, bytes, pre){
  const H = Int32Array.from(H0), L = bytes.concat([0x80]), W = new Int32Array(64);
  while (L.length % 64 !== 56) L.push(0);
  const bits = (pre + bytes.length) * 8;
  L.push(0, 0, 0, Math.floor(bits / 0x100000000) & 255, (bits >>> 24) & 255, (bits >>> 16) & 255, (bits >>> 8) & 255, bits & 255);
  for (let i = 0; i < L.length; i += 64) {
    for (let j = 0; j < 16; j++) W[j] = (L[i + 4 * j] << 24) | (L[i + 4 * j + 1] << 16) | (L[i + 4 * j + 2] << 8) | L[i + 4 * j + 3];
    shaBlock_(H, W);
  }
  return H;
}
// PBKDF2-HMAC-SHA256 (RFC 8018 §5.2) of the strings pw and salt, n iterations, one 32-byte block: 64 hex digits. HMAC's
// inner and outer keyed states are made once, so each iteration is two SHA-256 blocks.
function pbkdf2_(pw, salt, n){
  let K = utf8_(pw);
  if (K.length > 64) K = [].concat.apply([], Array.from(shaFrom_(SHA_IV_, K, 0), w => [(w >>> 24) & 255, (w >>> 16) & 255, (w >>> 8) & 255, w & 255]));
  while (K.length < 64) K.push(0);
  const W = new Int32Array(64), I = Int32Array.from(SHA_IV_), O = Int32Array.from(SHA_IV_);
  for (let j = 0; j < 16; j++) W[j] = (((K[4 * j] << 24) | (K[4 * j + 1] << 16) | (K[4 * j + 2] << 8) | K[4 * j + 3]) ^ 0x36363636);
  shaBlock_(I, W);
  for (let j = 0; j < 16; j++) W[j] = (((K[4 * j] << 24) | (K[4 * j + 1] << 16) | (K[4 * j + 2] << 8) | K[4 * j + 3]) ^ 0x5c5c5c5c);
  shaBlock_(O, W);
  // A 32-byte message after a keyed block: its 8 words, the padding word, zeros, and the length in bits (64 + 32) * 8.
  const pad = u => { for (let j = 0; j < 8; j++) W[j] = u[j]; W[8] = 0x80000000 | 0; for (let j = 9; j < 15; j++) W[j] = 0; W[15] = 768; };
  const outer = u => { const H = O.slice(); pad(u); shaBlock_(H, W); return H; };
  let u = outer(shaFrom_(I, utf8_(salt).concat([0, 0, 0, 1]), 64));
  const T = u.slice();
  for (let i = 1; i < n; i++) {
    const H = I.slice(); pad(u); shaBlock_(H, W);
    u = outer(H);
    for (let j = 0; j < 8; j++) T[j] ^= u[j];
  }
  return Array.from(T, w => ('0000000' + (w >>> 0).toString(16)).slice(-8)).join('');
}
// The stored form of a code's fast hash old (hash_): a new random salt each time, so no two accounts share a cell. n:
// the iterations (KDF.N); salt: a given one (32 hex digits: the migration's, codeSaltOf_).
function codeWrap_(old, n, salt){
  const N = n || KDF.N, s = salt || Utilities.getUuid().replace(/-/g, '').toLowerCase();
  return [KDF.TAG, N, s, pbkdf2_(old, s, N)].join('$');
}
// A new account's cell, from its name and code.
const codeMake_ = (name, pin) => codeWrap_(hash_(name, pin));
// Is pin the code of the account whose stored cell is cell (the RAs tab's Code hash, a Removed row's)? name: the name
// typed (the fast hash is of its lower case). A cell of the old form (no 'k1$') is the fast hash itself, until codesRun_
// upgraded it. A right code is remembered in the script cache for KDF.CACHE seconds, under a digest of the cell and
// the fast hash (never the code, never the name), so a device's saves after its load do not pay the slow hash again;
// another cell (a code changed, an account taken again) is another key.
function codeOk_(cell, name, pin){
  const c = String(cell == null ? '' : cell).replace(/^'/, '');
  if (!c || !name || !/^\d{4}$/.test(String(pin))) return false;
  const old = hash_(name, pin);
  if (c.indexOf(KDF.TAG + '$') !== 0) return c === old;  // codes-migration (codesRun_)
  const m = KDF.RE.exec(c);
  if (!m) return false;
  const ck = 'codeok:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'codeok|' + c + '|' + old));
  try { if (CacheService.getScriptCache().get(ck) === '1') return true; } catch (e) {}
  const k = pbkdf2_(old, m[2], Number(m[1]));
  let d = 0;
  for (let i = 0; i < 64; i++) d |= k.charCodeAt(i) ^ m[3].charCodeAt(i);
  if (d) return false;
  try { CacheService.getScriptCache().put(ck, '1', KDF.CACHE); } catch (e) {}
  return true;
}
// The account's code-bound identity when pin is its code: its stored cell as the row holds it, else ''. Every check of
// a typed code against an account goes through codeOk_; what is bound to the account (a membership, a grant, the
// admin's mark, a Removed row) takes this cell, never a hash of the code typed.
const codeOf_ = (row, name, pin) => (row && codeOk_(row[6], name, pin) ? row[6] : '');
// codes-migration: begin
// Every stored code of the old form (the fast hash itself) upgraded in place to the slow form of that hash (codeWrap_),
// which codeOk_ checks against the same code: no account is locked out and nobody signs in again. Run by the 15-minute
// trigger (autoUpdate_), not as a ONCE_ one-shot: once_ holds the script lock for the whole of a one-shot, and hundreds of
// slow hashes would hold every save that long. Each run, the stored codes are read (the RAs tab's Code hash and each
// copy of one: the Groups and Roles tabs' Code hash, the Removed tab's, ADMIN_ACCT), the slow forms made outside the
// lock for at most CODES.MS, then written under a short lock, each value to its one new cell wherever it is (what is
// bound to an account stays bound to it); a cell that no longer holds the value read (a save, a removal in between) is
// left as it now is. The new cell of an old value is the same at every run (codeSaltOf_: its salt a keyed digest of
// that value, the key the script's own secret ANON_SALT), so a run stopped between two writes (the RAs tab written, the
// Groups tab not) is finished by the next one with the same cell, never another: no copy is ever split from its
// account, and nothing needs keeping between runs. A copy whose account is gone gets a cell of its own, which no code
// matches, as before. The Deploy
// log says how many were upgraded and what one hash cost here; once none is left, it says so once (CODES.DONE). It never
// holds a code, a hash or a name. A sheet restored from an older backup brings old cells back: the next run upgrades
// them. Remove this block, its line in autoUpdate_ and codeOk_'s old-form line once the Deploy log has said "codes:
// every stored code is in the slow form" and no restore can bring an older one back.
const CODES = {MS: 30000, LOCK: 10000, DONE: 'CODES_DONE'};
const codesTabs_ = () => [['RAs', 7], ['Removed', 2], [GROUPS.TAB, 4], [ROLES.TAB, 5]];
// A cell of the old form, as its value (the text mark safe_ may add left out); '' for a slow one or a blank.
const codeOld_ = c => { const x = String(c == null ? '' : c).replace(/^'/, ''); return x && x.indexOf(KDF.TAG + '$') !== 0 ? x : ''; };
// The migration's salt for an old value: 32 hex digits of SHA-256 of ANON_SALT (anonSalt_, secret, the deployment's own)
// and that value. One per account (the value holds its name), the same at every run; unknown to anyone without the
// script's properties, so no table made in advance serves it.
const codeSaltOf_ = old => Array.from(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, anonSalt_() + '|codes|' + old)).slice(0, 16).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
function codesRead_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return codesTabs_().map(([t, col]) => { const sh = ss.getSheetByName(t); return sh && sh.getLastRow() > 1 && sh.getLastColumn() >= col ? {sh: sh, col: col, v: sh.getRange(2, col, sh.getLastRow() - 1, 1).getValues()} : null; }).filter(Boolean);
}
function codesRun_(log){
  try {
    const pr = PropertiesService.getScriptProperties(), todo = [], seen = new Set();
    const add = c => { const o = codeOld_(c); if (o && !seen.has(o)) { seen.add(o); todo.push(o); } };
    codesRead_().forEach(x => x.v.forEach(r => add(r[0])));
    add(adminAcct_());
    if (!todo.length) {
      if (!pr.getProperty(CODES.DONE)) { pr.setProperty(CODES.DONE, String(Date.now())); log('codes: every stored code is in the slow form (PBKDF2-HMAC-SHA256, ' + KDF.N + ' iterations, a salt per account; v' + VERSION + ')'); }
      return 0;
    }
    pr.deleteProperty(CODES.DONE);
    const map = Object.create(null), t0 = Date.now();
    let n = 0;
    for (let i = 0; i < todo.length && (!n || Date.now() - t0 < CODES.MS); i++, n++) map[todo[i]] = codeWrap_(todo[i], KDF.N, codeSaltOf_(todo[i]));
    const ms = Math.round((Date.now() - t0) / n), lock = LockService.getScriptLock();
    if (!lock.tryLock(CODES.LOCK)) { log('codes: the script lock was busy, nothing written; tried again at the next run'); return 0; }
    let w = 0;
    try {
      codesRead_().forEach(x => {
        let ch = false;
        const nv = x.v.map(r => { const o = codeOld_(r[0]); if (o && map[o]) { ch = true; w++; return [map[o]]; } return [typeof r[0] === 'string' ? safe_(r[0]) : r[0]]; });
        if (ch) x.sh.getRange(2, x.col, nv.length, 1).setValues(nv);
      });
      const a = codeOld_(adminAcct_());
      if (a && map[a]) { pr.setProperty(ADMIN_ACCT_, map[a]); w++; }
    } finally { lock.releaseLock(); }
    log('codes: ' + n + ' of ' + todo.length + ' stored codes of the old form upgraded (' + w + ' cell' + (w === 1 ? '' : 's') + '; PBKDF2-HMAC-SHA256, ' + KDF.N + ' iterations: ' + ms + ' ms a hash here)' + (n < todo.length ? ', the rest at the next run' : ''));
    return n;
  } catch (e) { log('codes: failed, tried again at the next run: ' + errText_(e)); return 0; }
}
// codes-migration: end
const VERSION = 268;  // assigned at merge with the header line (tools/sheet_version.py --assign; a PR never edits either: rule D3); every reply carries it as v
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
// Wrong codes (REE-31 step 2; Pierre, 2026-12-03 08:27 Manila: a wrong code never locks the name for everyone): counted
// per name and per source, each apart. Source 'g': a request that carries the account's generation (_acct: acct, dacct,
// eacct, racct, a load's acct; srcOf_), which only a device that signed in with the right code was given; source 'x':
// any other request. After 5 wrong codes from one source within 10 minutes, that source waits 10 minutes for that name
// (10,000 codes can't be tried); the other source goes on, so wrong codes typed anywhere else never stop the devices
// already signed in to the account. Apps Script gives a web app no caller address, and a device id is the sender's
// own word, so the source is what the request proves, not where it comes from. src omitted: 'x'. The key always names
// its source before the name (a name may hold ':', so 'g:ana' must never be another name's key).
const failKey_ = (name, src) => 'pinfail:' + (src === 'g' ? 'g' : 'x') + ':' + name.toLowerCase();
const blocked_ = (name, src) => Number(CacheService.getScriptCache().get(failKey_(name, src)) || 0) >= 5;
function failed_(name, src){ const c = CacheService.getScriptCache(), k = failKey_(name, src); c.put(k, String(Number(c.get(k) || 0) + 1), 600); }
// The account's generation (_acct) as its saved data holds it (row: its RAs row), '' when it has none.
function genOf_(row){
  try { const d = JSON.parse(readData_(String(row[0]), String(row[7] || '')).json || '{}') || {}; return typeof d._acct === 'string' ? d._acct : ''; }
  catch (e) { return ''; }
}
// The source a request's wrong codes count for (failKey_): 'g' when it carries the generation of the account in row.
const srcOf_ = (row, acct) => (row && typeof acct === 'string' && acct && genOf_(row) === acct ? 'g' : 'x');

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

// GET ?stats=1 → photo difficulty learned from every answer (Elo, see stats_), cached 10 minutes: photos, conf, the
// photo memory offsets (mem, memn), the genus offsets (gd) and the format offsets (fmt) only.
// Per-player numbers are admin-only (the public leaderboard names players: a public per-id ability or answer log could
// be matched to a name): POST {readStats: 1, token} → stats_ with ras; POST {readAnswers: 1, token, aname, apin} →
// answers_ (aname/apin, never name/pin: an older script must not take it for a progress write). GET ?answers=1 → 'token'.
// GET ?name=…&pin=… → the saved progress for that RA, if the code matches, and their opening hold (hold_). Since v249
// also POST {ld: 1, gname, gpin, …} (loadPost_): the same reply with the code in the body, not in a URL (REE-371).
// Every reply is the script's own JSON. An exception thrown out of doGet / doPost (the script lock not had in time, a
// Sheets timeout or quota, a script error) would make Apps Script answer with its HTML error page, which carries no
// CORS header: the browser hides it and the app sees a network failure. It is caught and answered as {ok: false,
// error: 'lock'} (lock_: the script lock not had within LOCK_MS) or {ok: false, error: 'server', msg} (a short message,
// long ids cut). The app keeps what it sent and tries again (sync.js).
function doGet(e){ timStart_(TIM.EVERY); try { return doGet_(e); } catch (err) { return fail_(err); } finally { timEnd_(); } }
function doPost(e){ timStart_(TIM.EVERY); try { return doPost_(e); } catch (err) { return fail_(err); } finally { timEnd_(); } }
const fail_ = err => json_(err && err.answer ? err.answer : err && err.lockBusy ? {ok: false, error: 'lock'} : {ok: false, error: 'server', msg: errText_(err)});
const errText_ = err => String((err && err.message) || err || '').replace(/[A-Za-z0-9_-]{25,}/g, '…').replace(/[\u0000-\u001f]+/g, ' ').slice(0, 100);
// The script lock, waited for at most ms (LOCK_MS by default); thrown as {lockBusy} when another request holds it
// longer, which doGet / doPost answer as error 'lock'.
const LOCK_MS = 20000;
function lock_(ms){ const l = LockService.getScriptLock(); if (!l.tryLock(ms || LOCK_MS)) throw {lockBusy: true}; return l; }

// The Timings tab (docs/ARCHITECTURE.md "Progress sync (Google Sheet)": the answer log moves to another store only once
// a measured threshold is crossed). One row per measured operation: Time, Op (a fixed name, never built from a request),
// Ms (elapsed), Rows and Cols (what a whole-tab read read; for a request, the Answers tab's rows it saw), Version (the
// script's), Weight (how many calls the row stands for). Never a name, code, device, answer id or answer content (rules
// D2, D7: nothing to clean when an account goes). Measured: the whole-tab reads of Answers (logRows_: answerRows_, the
// admin's readAnswers) and of its Id column (freshAnswers_, logAnswers_), the photo stats' build (stats_, a cache miss),
// every player's saved data (datas_), the leaderboard's replays (boardWarm_), and as a whole a completed save, an
// anonymous send that logged, a load, a public stats request, the admin's readAnswers and each run of the 15-minute
// trigger (autoUpdate). Sampled per request (timStart_): 1 request in TIM.EVERY (1 trigger run in TIM.EVERY_TRIGGER)
// keeps every row it measures, at that weight; any other keeps only an operation slower than TIM.SLOW (a trigger run
// TIM.SLOW_TRIGGER), at weight 1. The rows wait in memory (TIM_) and are written at the very end of the request (timEnd_,
// from doGet / doPost's finally and autoUpdate's), after every script lock is released, one appendRow each (atomic: two
// requests ending together never write over each other), inside try/catch: a failure loses the rows, never the reply.
// Bounded by the trigger (timTrim_): past TIM.MAX rows the oldest rows are deleted, back to TIM.KEEP of TIM.MAX (the
// recent months kept, every kept row as it was logged, so the weighted figures stay unbiased); past twice TIM.MAX (a
// trigger that stopped), nothing more is written. Read by tools/timings.js (per operation: count, median, p90, max ms;
// rows over time; the quota limits).
const TIM = {TAB: 'Timings', HEAD: ['Time', 'Op', 'Ms', 'Rows', 'Cols', 'Version', 'Weight'], EVERY: 50, EVERY_TRIGGER: 16, SLOW: 5000, SLOW_TRIGGER: 60000, MAX: 4000, KEEP: 0.75, ROWS: 8, ON: true};
let TIM_ = {on: false, every: 1, t0: 0, op: '', n: '', rows: []};
// A request (or trigger run) starts: sampled or not, at 1 in every.
function timStart_(every){
  TIM_ = {on: false, every: 1, t0: Date.now(), op: '', n: '', rows: []};
  try { TIM_.every = every; TIM_.on = TIM.ON && every > 0 && Math.random() * every < 1; } catch (e) {}
}
// One operation that started at t0 (Date.now()) ends: kept when the request is sampled or the operation slow. top: the
// request's own row, which the per-request cap (TIM.ROWS) never drops. Never throws.
function tim_(op, t0, rows, cols, top){
  try {
    if (!TIM.ON) return;
    const ms = Date.now() - t0, slow = ms >= (op === 'trigger' ? TIM.SLOW_TRIGGER : TIM.SLOW);
    if (!slow && !TIM_.on) return;
    if (!top && TIM_.rows.length >= TIM.ROWS - 1) return;
    const n = x => (typeof x === 'number' && isFinite(x) ? x : '');
    TIM_.rows.push([new Date(), String(op), ms, n(rows), n(cols), VERSION, slow ? 1 : TIM_.every]);
  } catch (e) {}
}
// The request ends: its own row (TIM_.op, set where the request is known to be one of those measured), then the rows
// written. Never throws.
function timEnd_(){
  try {
    if (TIM_.op) tim_(TIM_.op, TIM_.t0, TIM_.n, '', true);
    const L = TIM_.rows;
    TIM_.rows = [];
    if (!L.length) return;
    const sh = sheet_(TIM.TAB, TIM.HEAD);
    if (sh.getLastRow() > 2 * TIM.MAX) return;
    L.forEach(r => sh.appendRow(r));
  } catch (e) {}
}
// From the 15-minute trigger only (one writer): past TIM.MAX rows, the oldest rows deleted in one deleteRows, back to
// TIM.KEEP of TIM.MAX; rows appended meanwhile land below and are not touched. Returns the rows removed. Never throws.
function timTrim_(){
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TIM.TAB);
    if (!sh) return 0;
    const n = sh.getLastRow() - 1;
    if (n <= TIM.MAX) return 0;
    const k = n - Math.floor(TIM.MAX * TIM.KEEP);
    sh.deleteRows(2, k);
    return k;
  } catch (e) { return 0; }
}
function doGet_(e){
  ROWS_ = null;
  if (e.parameter.stats && !e.parameter.av) oldApp_('photo stats');
  if (e.parameter.stats) behind_(e.parameter);  // a device on a replaced app version
  // The snapshot (statsFold_), else the whole log; &s=<subject> asks another subject's (statsSid_: the corals without
  // it). The reply names the subject it rates (s), so an app reads another subject's only when it is that one's (sync.js
  // loadOwnStats). vers: the Apps Script versions the project keeps, only while near Google's limit (selfVersionsSave_),
  // for the hourly Health check; the app ignores it.
  // &idform=<subjects>: the subjects whose unit ids the app holds in the new form (core.js idForm), told its photos' units,
  // pairs and offsets in that form (see formOut_); without it, the form the sheet keeps.
  const form = CORE_.idForm(e.parameter.idform);
  if (e.parameter.stats) { TIM_.op = 'stats'; const sid = statsSid_(e.parameter.s), st = statsServed_(sid) || stats_(true, sid), vs = selfVersionsGet_();
    const out = {ok: st.ok, s: sid, photos: st.photos, conf: st.conf, mem: st.mem, memn: st.memn, gd: st.gd, fmt: st.fmt};
    if (vs && typeof vs.n === 'number' && vs.n >= SELF_VERSIONS.WARN) out.vers = vs.n;
    return json_(CORE_.idStats(out, id => CORE_.idAsk(form)(id, sid))); }
  if (e.parameter.answers) return json_({ok: false, error: 'token'});
  if (e.parameter.board) return json_(board_(e.parameter.s));
  if (e.parameter.achs) return json_(achs_());
  return loadReq_(e.parameter, form);
}
// The load of a player's saved copy, from its request's parameters par: a GET's query (GET ?name=&pin=…, which puts the
// code in a URL, where a history, a proxy or the execution log can keep it) or a POST's body (loadPost_), as the same
// strings: one reading, so the two forms answer alike. The GET form stays only for the apps from before v249, as long as
// the app's gate LOADPOST_SHEET (sync.js) exists (rules D4, W3); once SHEET_FLOOR passes v249 the gate goes with that
// branch, and doGet_ stops loading by name (REE-371). form: the subjects whose ids the app holds in the new form (idform).
function loadReq_(par, form){
  const {name, pin} = clean_(par);
  if (!name || !/^\d{4}$/.test(pin)) return json_({ok: false, error: 'input'});
  const sh = sheet_('RAs', HEAD), r = find_(sh, name);
  // No account: taken says why a new account under this name would be refused (nameIssue_), so the app's form says it
  // before signing in. An app from before it signs in, and its first save is refused (doPost_).
  if (!r) { const g = gone_(name, pin, true), t = g ? '' : nameIssue_(sh, CORE_.nameClean(name));  // throttled (gone_)
    if (g && g.wait) return json_({ok: false, error: 'wait'});
    return json_(g ? {ok: false, error: 'gone', into: g.into} : t ? {ok: true, found: false, taken: t} : {ok: true, found: false}); }
  // acct: the generation this device holds (in a POST's body, as a GET's query); an app that sends it keeps loading while
  // wrong codes typed elsewhere hold the name's other source (failKey_).
  const row = sh.getRange(r, 1, 1, HEAD.length).getValues()[0], src = srcOf_(row, par.acct);
  if (blocked_(name, src)) return json_({ok: false, error: 'wait'});
  if (!codeOk_(row[6], name, pin)) { failed_(name, src); return json_({ok: false, error: 'pin'}); }
  if (!par.av) oldApp_('load', name);  // only for a real account with its code
  // The other subjects' replays (replays_), each asked by its own rules version (rv_fish) and structure stamps (st_fish,
  // the one applied; sn_fish, the units' when another: replays_ sx). The subject replayed here says its stamps the same
  // way (st_coral, sn_coral: stMain_), its rules version as rv.
  const rvs = {}, sts = {}, stn = {};
  [CORE_.replaySubject()].concat(CORE_.replayedSubjects()).forEach(id => {
    if (id !== CORE_.replaySubject() && par['rv_' + id] !== undefined) rvs[id] = Number(par['rv_' + id]);
    if (par['st_' + id] !== undefined) sts[id] = String(par['st_' + id]);
    if (par['sn_' + id] !== undefined) stn[id] = String(par['sn_' + id]);
  });
  const have = par.have !== undefined && par.have !== '' ? Number(par.have) : NaN;
  TIM_.op = 'load';  // timed (timEnd_)
  return json_(load_(name, row, {pt: Number(par.pt), rv: par.rv !== undefined ? Number(par.rv) : undefined, rvs: rvs, sts: sts, stn: stn, have: have, light: !!par.light, form: form}));
}
// POST {ld: 1, gname, gpin, av, rv, rv_<subject>, st_<subject>, sn_<subject>, pt, light, have, idform} → the load of the
// account (loadReq_), as GET ?name=&pin=… answers it, the code in the body and never in a URL (REE-371). gname and gpin
// are named so (never name/pin) that an older script, which reads a body's name and pin as a progress save, finds none
// and answers 'input': the app sends this form only once a reply says a script that reads it (LOADPOST_SHEET). The other
// fields are the GET's parameters, read as the strings a query gives (a number or a flag in the body is its string).
function loadPost_(p){
  const par = {};
  Object.keys(p).forEach(k => { if (k !== 'ld' && k !== 'gname' && k !== 'gpin' && /^(string|number|boolean)$/.test(typeof p[k])) par[k] = String(p[k]); });
  par.name = typeof p.gname === 'string' ? p.gname : '';
  par.pin = typeof p.gpin === 'string' || typeof p.gpin === 'number' ? String(p.gpin) : '';
  return loadReq_(par, CORE_.idForm(p.idform));  // a list or a comma string, as a save's body (doPost_)
}
// The load of a player's saved copy (row: their RAs row, the code checked), as GET ?name=&pin= answers it, and as a
// light save answers 'stale' (doPost_). q: pt, rv (undefined: no replay asked), rvs, have (the revision of the copy the
// device holds: the same revision answers same: 1 and leaves the copy out; sync.js syncGet) and light (the hold's ids
// from pt only: hold_; the copy under the new key names only: core.js keysIn) and form (the subjects whose ids the app holds
// in the new form: the reply is given in it, formOut_).
function load_(name, row, q){
  const d = readData_(name, String(row[7] || '')), data = JSON.parse(d.json), out = {ok: true, found: true, updated: row[1], rev: d.rev, data: data};
  // The account's generation, apart from the progress (sync.js acctChanged); the app never stores it as a key.
  if (data && typeof data._acct === 'string') { out.acct = data._acct; delete data._acct; }
  // The subjects the player's groups open (groupsOf_), [] for none; gids, the ids of their groups (the Leaderboard shows
  // their boards first). A failure leaves both out (the app keeps what it had).
  try { const g = groupsOf_(name); out.groups = g.groups; out.gids = g.gids; } catch (err) {}
  try { out.notes = notes_(); } catch (err) {}  // the Notes tab's card lines (notes_)
  if (row[6] && row[6] === adminAcct_()) out.admin = 1;  // this is the admin's account (the app shows its 🌱)
  // The ids of the player's own verified reports (repsOf_), for "Your feedback helped". A failure leaves it out.
  try { const reps = repsOf_(name); if (reps.length) out.reps = reps; } catch (err) {}
  // The player's opening hold of each subject from their answers (holdsInto_). A failure leaves it out (the app keeps its own).
  try { holdsInto_(out, name, data, q.pt, q.light); } catch (err) {}
  // The full replay of the player's log, when their app applied an older rules version (replay_). A failure leaves
  // it out (the app keeps its own progress and asks again next time).
  if (q.rv !== undefined) {
    const lock = LockService.getScriptLock();
    const R = CORE_.replaySubject();  // the subject of the unprefixed rv and replay (an older app's, rule D4)
    if (lock.tryLock(10000)) try { const rp = replay_(name, resetOf_(data, R), q.rv, q.pt, startOf_(data, R), R, stMain_(q)); if (rp) out.replay = rp; } catch (err) {} finally { lock.releaseLock(); }
  }
  const rps = replays_(name, data, q.rvs || {}, q.pt, undefined, undefined, {sts: q.sts, stn: q.stn}); if (rps) out.replays = rps;
  if (q.have === d.rev) { delete out.data; out.same = 1; }  // the device holds this very copy (sync.js sdOf)
  else if (q.light) out.data = CORE_.keysIn(data);  // under the new key names only, as the app reads it (sync.js syncGet)
  return formOut_(out, q.form);
}
// The reply in the form its asker holds (docs/spec/sync.md "Unit ids in both forms"): the sheet keeps and computes in one
// form of the unit ids and brings every payload it receives to it (core.js idIn); an app that names a subject in its
// request's idform (core.js idForm) is answered in the new form for that subject: its saved copy, its replay (the first
// subject's replay and the others'), and the checksum of the leaderboard tree it sent (bt). An app that names none gets the
// reply as it is. The units of a hold are none (its ids are the answers').
function formOut_(out, form){
  if (!out) return out;
  form = form || [];
  // A switched subject (core.js idSwitched) is kept and computed in the scheme's spelling: an app that does not name it in
  // its idform is answered in the ids of before the scheme (core.js idAsk). With none switched and none named, as it is.
  const sw = CORE_.idSwitchedList();
  if (!form.length && !sw.length) return out;
  const R = CORE_.replaySubject(), ask = CORE_.idAsk(form), as = sid => id => ask(id, sid), on = sid => form.indexOf(sid) >= 0 || sw.indexOf(sid) >= 0;
  if (out.data && typeof out.data === 'object') out.data = CORE_.idCopy(out.data, ask, form.concat(sw));
  if (out.replay && on(R)) out.replay = CORE_.idReplay(out.replay, as(R));
  if (out.replays && typeof out.replays === 'object') Object.keys(out.replays).forEach(sid => { if (on(sid)) out.replays[sid] = CORE_.idReplay(out.replays[sid], as(sid)); });
  if (out.bt && typeof out.bt === 'object') out.bt = btAs_(out.bt, form);
  return out;
}
// bt (the checksum of the tree each subject's board holds) for the subjects named in form: the checksum of the tree as the
// app holds it, which is the app's own when it sent that tree (sync.js treesSeen), so it sends it again only when it changed.
// The text hashed is the converted tree's, whole: the stored form's size limit (boardTreeOk_) does not apply to it, a tree
// that fits there being longer in the new form.
function btAs_(bt, form){
  const out = Object.assign({}, bt), ask = CORE_.idAsk(form);
  CORE_.SUBJECTS.forEach(S => {
    // (a subject kept in the scheme's spelling too, whatever the asker names: its tree is given in the asker's form)
    if ((form.indexOf(S.id) < 0 && !CORE_.idSwitched(S.id)) || !out[S.id]) return;
    try { const T = boardTreeGet_(S), A = T ? CORE_.idBoard(T, id => ask(id, S.id)) : null; if (A) out[S.id] = boardSum_(JSON.stringify({f: A.f, s: A.s})); } catch (e) {}
  });
  return out;
}

// POST {name, pin, data, summary: {learned, seen, total, review: [], genera: {Genus: 'ok'|'mid'|'weak'|'new'}},
//   answers: [{id, t, g, a, ok, m, ph, e, th, nw, ch, rt, zm, tz}], at: revision merged against (optional)} → {ok, log: true, rev}.
// log tells the app its answers are saved; they are logged first, so they are kept even if the progress write fails.
// at ≠ the saved revision → {ok: false, error: 'stale', log: true}: another device wrote meanwhile; the app pulls, merges, resends.
// No account yet and a reserved name (core.js reservedName) → {ok: false, error: 'reserved'}, nothing logged or written.
// POST {reports: [...], rname, rpin} → {ok, rep: true}: players' reports (logReports_). The reporter goes in rname/rpin,
// never name/pin, so an older script answers 'input' and never mistakes a report for an empty progress write.
function doPost_(e){
  ROWS_ = null;
  let p = JSON.parse(e.postData.contents);
  // A light save (sync.js syncOnce) comes wrapped, its gzip in base64 (z) or as it is (lt), so an older script, which
  // finds no name in it, answers 'input' and never takes a delta for an empty progress write.
  // A z this script cannot read answers 'zip': the app sends it again unpacked.
  if (p && typeof p.z === 'string') { try { p = JSON.parse(unzip_(p.z)); } catch (err) { return json_({ok: false, error: 'zip'}); } }
  else if (p && p.lt && typeof p.lt === 'object') p = p.lt;
  if (!p || typeof p !== 'object' || Array.isArray(p)) return json_({ok: false, error: 'input'});
  if (typeof p.lv === 'string') return json_(lv_(p));  // the live mode (lv_), never a progress save
  if (p.ld) return loadPost_(p);  // the load of an account, its code in the body (loadPost_, REE-371): its reply is made (json_) already
  if (Array.isArray(p.anonAnswers) && !p.av) oldApp_('anonymous answers', '~anon ' + String(p.anon || '').slice(0, 16));
  if (Array.isArray(p.anonAnswers)) return json_(anon_(p));  // players not signed in (see anon_)
  if (Array.isArray(p.reports)) return json_(logReports_(p));
  if (p.selfDelete) return json_(selfDelete_(p));  // a player deletes their own account (see selfDelete_)
  if (p.readReports) return json_(reports_(p.token));  // admin: POST {readReports: 1, token} (see reports_)
  if (Array.isArray(p.events)) return json_(events_(p));  // error reports and one-tap answers (see events_)
  if (p.analysesPut || p.analysesGet) return json_(analyses_(p));  // admin: the Analyses report, see analyses_
  if (p.readEvents) return json_(readEvents_(p.token, p.pages, p.cards));  // admin: POST {readEvents: 1, token}; pages: 1 for the Pages tab, cards: 1 for the Cards tab
  if (p.readAlerts) return json_(readAlerts_(p.token));  // admin: POST {readAlerts: 1, token}, the Alerts tab (see readAlerts_)
  if (p.readInfra) return json_(readInfra_(p.token));  // admin: POST {readInfra: 1, token}, cells, timings, backup (see readInfra_)
  if (p.readStats || p.readAnswers || p.readLive) {  // admin: per-player numbers, see doGet; readLive (live_)
    const who = gate_(p.token, 'players', p.readLive ? 'readLive' : p.readStats ? 'readStats' : 'readAnswers');  // roles (gate_)
    if (!who) return json_({ok: false, error: 'token'});
    if (p.readAnswers && !p.readLive && !p.readStats) TIM_.op = 'admin answers';  // timed (timEnd_)
    // readStats from the snapshot (statsAdmin_), else the whole log; s: the subject (statsSid_: the corals without it)
    return json_(p.readLive ? live_() : p.readStats ? statsAdmin_(p.s) || stats_(true, p.s) : answers_({name: p.aname, pin: p.apin, who: who, lean: p.lean, devs: p.devs}));
  }
  if (p.roles || p.roleGrant || p.roleRevoke) return json_(roles_(p));  // roles (roles_)
  if (p.users || p.userData || p.userDelete || p.userMerge || p.anonDelete || p.userBoard || p.userArchive || p.userGroup || p.userStart || p.statsExclude || p.groupMake || p.groupEdit || p.groupDrop || p.mergePlan) return json_(users_(p));  // admin user management (see users_)
  let {name, pin} = clean_(p);
  if (!name || !/^\d{4}$/.test(pin)) return json_({ok: false, error: 'input'});
  // idform: the subjects whose unit ids the app holds in the new form (core.js idForm), told in the request's body as in
  // a GET's query. Every unit id the request carries is brought to the form the sheet keeps, whoever sent it; the reply is
  // given in the asker's form (formOut_).
  const form = CORE_.idForm(p.idform);
  const lock = lock_();
  let out, held = true;
  try {
    // A new name is kept as the request spells it (REE-35): the app's form sends it NFC (core.js nameClean), and an app
    // from before keeps the spelling it typed as its account's name, so its later requests (self-delete, reports: find_)
    // and the Removed tombstones (gone_) name the account exactly. The look-alike check below compares names by their
    // skeletons, so another Unicode form of a taken name is never a new account. An existing account keeps the spelling
    // it was made with (its RAs name; the same account in any case, find_): a save in another case never changes how
    // it shows, so a name that passed the look-alike check as made cannot later show as a look-alike in a mix of cases.
    // (the summary's own units, its genera and its review list, are the summary subject's: sumSubj_, the corals', whose old
    // ids are bare names no prefix tells; a leaderboard's units are the subject it names)
    const sh = sheet_('RAs', HEAD), s = CORE_.idSummary(p.summary || {}, (id, sid) => CORE_.idKept(id, sid || sumSubj_()));
    let r = find_(sh, name);
    if (r) name = String(sh.getRange(r, 1).getValue()) || name;
    // The account's row as it is under the lock, the source of its wrong codes (srcOf_: the generation sent as acct).
    const row0 = r ? sh.getRange(r, 1, 1, HEAD.length).getValues()[0] : null, src = srcOf_(row0, p.acct);
    if (r && blocked_(name, src)) return json_({ok: false, error: 'wait'});
    // The code is checked before anything is written (a wrong code must not move anonymous answers). h: the account's
    // stored cell, written back as it is; a new account's is made from its code (codeMake_), never the fast hash.
    if (r && !codeOk_(row0[6], name, pin)) { failed_(name, src); return json_({ok: false, error: 'pin'}); }
    // A name the admin removed or merged, with its old code: no new account. Answers of a merged name go to the name it
    // joined; the app then asks the player to sign out (and to sign in under the other name).
    const g = r ? null : gone_(name, pin, true);  // no account: throttled as source 'x' (gone_)
    if (g && g.wait) return json_({ok: false, error: 'wait'});
    if (g) { if (g.into) logAnswers_(g.into, p.answers, null, p.dev); return json_({ok: false, error: 'gone', into: g.into, log: !!g.into}); }
    // The generation the device saved under (acct, sync.js), checked under the lock before
    // anything is logged or written: no account of the name any more, or another generation of it (archived, the name
    // taken again since), and the save is refused as archived (the app stops and says so).
    if (typeof p.acct === 'string' && p.acct) {
      if (!r) return json_({ok: false, error: 'archived'});
      let d = {}; try { d = JSON.parse(readData_(String(sh.getRange(r, 1).getValue()), String(sh.getRange(r, 8).getValue() || '')).json || '{}') || {}; } catch (e) {}
      if (d._acct && d._acct !== p.acct) return json_({ok: false, error: 'archived'});
    }
    // No new account under a reserved name (core.js reservedName: a word such as constructor, __proto__ or toString),
    // refused before anything is logged or written; an account that has one already saves as any other.
    if (!r && CORE_.reservedName(name)) return json_({ok: false, error: 'reserved'});
    // Nor under a name with an invisible character or one that looks like a taken name (nameIssue_, REE-35): refused as
    // reserved, which every app stops on and says ("please choose another"); why says which.
    const why = r ? '' : nameIssue_(sh, name);
    if (why) return json_({ok: false, error: 'reserved', why: why});
    const saved = r ? readData_(name, String(sh.getRange(r, 8).getValue() || '')) : {json: '{}', rev: 0}, rev = saved.rev;
    // A light save against another revision than the saved one (another device wrote since) is answered 'stale' before
    // anything is counted or logged, with the load of the copy there (load_), read once the lock is released: the app
    // merges it and saves again at once, its answers still queued with it. A name not found answers found: false, which
    // the app reads as archived. The row is read before the lock goes: an admin's delete, merge or archive in between
    // moves the rows up, and the row at r would then be another player's.
    if (p.light && typeof p.at === 'number' && p.at !== rev) {
      if (!r) return json_({ok: false, error: 'stale', rev: rev, found: false});
      const row = sh.getRange(r, 1, 1, HEAD.length).getValues()[0];
      lock.releaseLock(); held = false;
      const ld = load_(name, row, {pt: p.pt, rv: typeof p.rv === 'number' ? p.rv : undefined, rvs: p.rvs && typeof p.rvs === 'object' ? p.rvs : {}, sts: p.sts, stn: p.stn, light: true, form: form});
      return json_(Object.assign(ld, {ok: false, error: 'stale', rev: ld.rev}));
    }
    let old = {}; try { old = JSON.parse(saved.json || '{}') || {}; } catch (e) {}
    // A light save's data (lightData_): the copy rebuilt from a delta, or the whole data under the new key names, the
    // old ones added here. A delta that does not rebuild the copy the app holds is refused before anything is counted or
    // logged ('delta': the app sends the whole data again, its answers with it, which the caps below then count once).
    if (p.light) {
      const ld = lightData_(p, old, rev, form);
      if (!ld) return json_({ok: false, error: 'delta', rev: rev});
      p.data = ld;
    }
    // The saved copy's units in the form the sheet keeps (core.js idCopy: each subject's progress, cards and custom list).
    p.data = CORE_.idCopy(p.data, CORE_.idKept);
    // Caps: at most 40 new accounts and 3000 answers per name every 6 hours; over that, nothing is written and the
    // app keeps its answers to send later. A real class of RAs stays far below both.
    if (!r && over_('newacct', 40)) return json_({ok: false, error: 'busy'});
    // Only the answers the sheet does not have yet count: a resend after a lost reply uses up nothing.
    const f = freshAnswers_(p.answers);
    if (f.fresh.length && over_('n:' + name.toLowerCase(), 3000, f.fresh.length)) return json_({ok: false, error: 'busy'});
    logAnswers_(name, f.fresh, f.seen, p.dev);
    if (!p.av) oldApp_('save', name);  // after the code check
    if (typeof p.at === 'number' && p.at !== rev) return json_({ok: false, error: 'stale', log: true, rev: rev});
    // The keys of a subject the saving app does not know (an old app) are kept from the saved copy (core.js
    // keepSubjectKeys): replacing the record would erase that progress.
    // The account's generation (_acct), made with the account and kept by every save (sent apart as acct): a device that
    // knew another generation of this name (a record archived, then the name taken again) learns it was replaced (sync.js
    // acctChanged). An account without one gets one at its next save.
    const kept = CORE_.keepSubjectKeys(old, p.data || {});
    kept._acct = typeof old._acct === 'string' && old._acct ? old._acct : Utilities.getUuid().replace(/-/g, '').slice(0, 12);
    const json = JSON.stringify(kept), h = row0 ? row0[6] : codeMake_(name, pin);
    try {
      writeData_(name, json, rev + 1);
      if (!r) { r = sh.getLastRow() + 1; }
      if (sh.getRange(1, 9).getValue() !== HEAD[8]) sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');  // an old tab without the last columns
      const pct = typeof s.pct === 'number' && isFinite(s.pct) ? Math.max(0, Math.min(100, Math.round(s.pct))) : '';
      // Board: the player's choice when the app sends it, else the one saved (an older app must not undo an opt-out).
      // An admin's hide (-1) and an archive (-2) stay: the player's app never sends them back to 1.
      const saved = r ? sh.getRange(r, 10).getValue() : '',
        board = Number(saved) < 0 && saved !== '' ? Number(saved) : typeof s.board === 'number' ? (s.board ? 1 : 0) : saved === 0 ? 0 : 1;
      sh.getRange(r, 1, 1, HEAD.length).setValues([[safe_(name), new Date(), s.learned || 0, s.seen || 0, s.total || 0, (s.review || []).map(safe_).join(', '), safe_(h), json.length < CHUNK ? json : '@' + DATA_TAB, pct, board]]);
    } catch (err) { return json_({ok: false, error: 'save', log: true}); }
    // The first send after signing in carries the device's anonymous id: its anonymous answers become this name's, for an
    // existing account (code checked above) as for a new one, once the account is written, so a send refused as stale or
    // failing to save moves nothing (the app keeps the id and sends it again with its retry).
    if (/^[a-z0-9]{8,16}$/.test(String(p.anon || ''))) {
      relabel_('Answers', 1, '~anon ' + p.anon, name);
      pagesMove_('~anon ' + p.anon, name);  // the pages opened on the device go with its answers
      rplDrop_('~anon ' + p.anon);  // the device's full replay records go too (its answers are the name's now; every subject's)
      // A device left out of the statistics stays out once signed in:
      // its row follows its answers to the name's admin id (the whole account then, which the admin can count again in
      // Players), with an Alerts line under both admin ids, never a name.
      if (sxMove_('~anon ' + p.anon, name)) {
        rosterChanged_();
        try { sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), safe_('left out of the statistics: device ' + aid_('~anon ' + p.anon) + ' signed in as ' + aid_(name) + ', left out too')]); } catch (e) {}
      }
    }
    // One row per RA, one column per genus, coloured by status: the class at a glance. The columns are the script's own,
    // never the client's: the corals' one scale (scale_: core.js gameOf over data.json, the slate then the bonus genera,
    // rule L6), each filled from the summary's status for it, any other key ignored; none written while data.json cannot
    // be read. The grid widened first when it is narrower than that scale (writing past it fails), so never beyond it.
    const sent = s.genera && typeof s.genera === 'object' ? s.genera : {}, genera = Object.keys(sent).length ? scale_() || [] : [];
    if (genera.length) {
      // (the tab's columns keep the genus names the admin reads them by until the one replay path, REE-256 step 11: idIn)
      const g = sheet_('By genus'), head = ['Name', 'Learned'].concat(genera.map(n => safe_(CORE_.idIn(n))));
      const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);  // a status the script knows, else none
      s.genera = Object.fromEntries(genera.map(n => [n, own(sent, n) && own(LABELS, String(sent[n])) ? String(sent[n]) : 'new']));
      if (g.getMaxColumns && g.getMaxColumns() < head.length) g.insertColumnsAfter(g.getMaxColumns(), head.length - g.getMaxColumns());
      g.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); g.setFrozenRows(1); g.setFrozenColumns(2);
      const gr = find_(g, name) || g.getLastRow() + 1;
      g.getRange(gr, 1, 1, head.length).setValues([[safe_(name), (s.learned || 0) + '/' + (s.total || 0)].concat(genera.map(n => LABELS[s.genera[n]] || ''))])
        .setBackgrounds([['#ffffff', '#ffffff'].concat(genera.map(n => COLORS[s.genera[n]] || '#ffffff'))]);
    }
    // The units of each other subject's leaderboard; bt, the trees the sheet holds, only once that step ran to the end (a
    // failure is logged, and its reply without bt makes the app send its tree again).
    let bt = null;
    try { bt = boardUnitsSave_(s.boards); } catch (err) { boardLog_('save', 'the leaderboard step failed: ' + String(err && err.message || err).slice(0, 200), ''); }
    TIM_.op = 'save';  // a completed save is timed as a whole, to its reply (timEnd_)
    out = {ok: true, log: true, rev: rev + 1, acct: kept._acct, ...(bt ? {bt} : {})};  // the generation, known to the creating device at once
    // The checksum of the copy now saved, under the new key names (core.js dataSum), so a light app knows it holds
    // that very copy (sync.js sdSaved) and sends only what changes next time.
    // (the checksum of the copy as the app holds it: in the new form for the subjects its request names)
    if (p.light) { const k2 = CORE_.keysIn(kept); delete k2._acct; out.sum = CORE_.dataSum(CORE_.idCopy(k2, CORE_.idAsk(form), form.concat(CORE_.idSwitchedList()))); }
  } finally { if (held) lock.releaseLock(); }
  // What the reply adds is read once the progress is written and the script lock released, so no other save, anonymous
  // send or event batch waits for this player's replay. The answers this save logged are in the tab by now.
  // The hold over every answer now logged, in time order (a device that sent answers older than another device's must
  // not keep the order it replayed them in): the app takes it after a send.
  try { const g = groupsOf_(name); out.groups = g.groups; out.gids = g.gids; } catch (err) {}  // as the load reply
  try { out.notes = notes_(); } catch (err) {}  // as the load reply
  try { holdsInto_(out, name, p.data, p.pt, !!p.light); } catch (err) {}
  // The full replay, over every answer now logged (replay_), under the script lock of its own as a load's (doGet_):
  // not had in time, the reply goes without it and the app asks again at its next sync.
  const lock2 = LockService.getScriptLock();
  const R = CORE_.replaySubject();  // the subject of the unprefixed rv and replay (an older app's, rule D4)
  if (lock2.tryLock(10000)) try { const rp = replay_(name, resetOf_(p.data, R), typeof p.rv === 'number' ? p.rv : NaN, p.pt, startOf_(p.data, R), R, stMain_(p)); if (rp) out.replay = rp; } catch (err) {} finally { lock2.releaseLock(); }
  const rps = replays_(name, p.data, p.rvs, p.pt, undefined, undefined, {sts: p.sts, stn: p.stn}); if (rps) out.replays = rps;  // the other subjects' (replays_)
  return json_(formOut_(out, form));
}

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
  ROWS_ALL_ = sh ? logRows_(sh, READ_W).filter(r => !protoRow_(r)).map(CORE_.idRowKept) : [];
  return ROWS_ = ROWS_ALL_.filter(replayed_);
}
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

// Full replay of a player's progress (docs/LEARNING.md "Full replay": progress is recalculated from the whole answer
// log, automatically, whenever the progress engine changes). The engine is core.js, embedded
// at the end of this file (CORE_, kept identical by tools/sync_core.py): replayProgress over the player's rows of the
// Answers tab since their last progress reset, with the photo memory offsets and the pooled confusions of stats_ (cached)
// and the genera's look-alikes and families from data.json (gen_). RV (core.js RVS) is the rules version: every change to
// a progress rule appends one. Done in the reply to a sign-in, a load or a save whose app says it applied an older
// version (rv below CORE_.RV; an app that sends no rv cannot adopt a replay and gets none), and for a device that never
// signed in in the reply to its anonymous answers. The result is kept in the "Replayed" tab, one row per player (name,
// or "~anon <id>"): Name, Rules (rv), Rows (n, the player's rows replayed), Since (the reset time, ms), Updated, then
// the record JSON in 45,000-character chunks; it is reused while the rules, the row count and the reset are the same,
// computed again otherwise. The player's own saved copy (Progress data, RAs Data) is never rewritten here (no race
// with a device's save): the app adopts the replay and saves it itself (sync.js replayAdopt). The reply carries
// replay: {rv, n, rec, ids}: rec the replayed record per genus and '~level' (core.js replayProgress's P), ids the ids of
// the rows replayed that the app may still hold in its queue, so it does not replay again an answer the sheet already
// counted: every row from pt on (the time of the oldest answer queued on the device, sent with the request; a second of
// margin for the sheet's dates; a lost reply can leave up to 2,000 answers already logged in the device's queue), at
// least the last HOLD.IDS rows (an app that sends no pt).
// Cost per player: the Answers tab is read once per request anyway (hold_), the replay of a few hundred rows takes
// milliseconds, data.json is fetched once every 6 hours (cached), the pooled stats are the ?stats=1 snapshot
// (statsServed_; stats_, cached, while there is none).
const RPL = {TAB: 'Replayed', HEAD: ['Name', 'Rules', 'Rows', 'Since', 'Updated', 'Record']};
// The genera's look-alikes and families (data.json gen and x.gen, as the app's GX), what the replay's look-alike test
// needs: from GitHub main, cached 6 hours. null when it cannot be read (no replay then; the app keeps its own).
// Under the content editor's look-alike pairs (core.js SUBJECTS coral structure): the
// subject replayed here has a structure, so its units are made as another subject's are, from data.json with
// curation.json's pairs laid over it (subjRpl_, the same cache and the same 15-minute refresh), and null when the
// curation cannot be read (never the base's pairs in place of the editor's).
function gen_(){
  const S = CORE_.subjectOf(CORE_.replaySubject());
  if (S.structure) return (x => (x ? x.gen : null))(subjRpl_(S.id));
  const hit = CacheService.getScriptCache().get(dkey_('gen1'));
  return hit ? JSON.parse(hit) : dataJson_().gen;
}
// The cache key of what is made from the replay subject's data.json (gen1, slate1, scale1): with the mark of the form the sheet
// keeps that subject's units in (ckey_: coral~s once it is switched to the scheme), so what an earlier script cached in the
// bare names is never read after the switch, nor the other way round.
const dkey_ = k => k + ':' + ckey_(CORE_.subjectOf(CORE_.replaySubject()));
// The slate (core.js slateOf over data.json: what the app's Learned and IMR slate score count), cached with gen_.
function slate_(){
  const hit = CacheService.getScriptCache().get(dkey_('slate1'));
  return hit ? JSON.parse(hit) : dataJson_().slate;
}
// The one 45-genus scale of the corals' global progress % (core.js gameOf over data.json: the slate and the bonus
// genera, as the app's UNITS scale; rule L6), cached with gen_; the slate while it cannot be read.
function scale_(){
  const hit = CacheService.getScriptCache().get(dkey_('scale1'));
  return (hit ? JSON.parse(hit) : dataJson_().scale) || slate_();
}
// Lines for the app's cards, which may name a player, a name never written in the repo (rule D2): the Notes tab (Key,
// Text), rows whose key starts with card., served as notes: {key: text} with every load and save reply (sync.js
// NOTES_KEY; core.js RV_SORRY ps). The tab is Pierre's: made by hand, read only here; none, an empty object.
function notes_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Notes'), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(r => {
    const k = String(r[0] || '').trim();
    if (/^card\.[\w.-]{1,60}$/.test(k)) out[k] = String(r[1] || '').slice(0, 300);
  });
  return out;
}
function dataJson_(){
  const c = CacheService.getScriptCache(), none = {gen: null, slate: null, scale: null};
  const d = mainJson_('data.json');  // in either form of the unit ids (mainJson_)
  if (!d) return none;
  const out = CORE_.genLooks(d), slate = CORE_.slateOf(d), scale = CORE_.gameOf(d);
  if (!Object.keys(out).length) return none;
  try { c.put(dkey_('gen1'), JSON.stringify(out), 21600); c.put(dkey_('slate1'), JSON.stringify(slate), 21600); c.put(dkey_('scale1'), JSON.stringify(scale), 21600); } catch (e) {}
  return {gen: out, slate: slate.length ? slate : null, scale: scale.length ? scale : null};
}
// An Answers row as a replay row (core.js replayProgress): [player, time ms, shown, answered, right, mode, photos, e, th,
// new photos, choices, null, seconds, null ... null, scoring at 22, null, Id at 24]; blank numbers are null. The seconds
// (at 12, as in readAnswers rows) weigh a right answer's ability steps (core.js rtWeight); the scoring record (at core.js
// LOG_SC, null without) has the replay score the answer with what the app scored it with (core.js scoreAnswer); the
// answer's id (at core.js LOG_RID) has it count once (core.js replayProgress, REE-351).
const numOrNull_ = x => x === '' || x == null || !isFinite(Number(x)) ? null : Number(x);
const rowOf_ = (who, r) => [who, new Date(r[1]).getTime() || 0, String(r[2]), String(r[3]), Number(r[4]) ? 1 : 0, String(r[5]), String(r[6]), numOrNull_(r[8]), numOrNull_(r[9]), numOrNull_(r[10]), String(r[11] || ''), null, numOrNull_(r[12]), ...new Array(CORE_.LOG_SC - 13).fill(null), CORE_.scoreRec(r[SC_COL]), ...new Array(CORE_.LOG_RID - CORE_.LOG_SC - 1).fill(null), String(r[7] || '')];
// A player's Answers rows with each id once (REE-351): the first row of an id in the tab's order is kept, a later one
// left out (a tab that holds an id twice: a hand edit, a restore; the intake never writes one, newIds_); a row with no id
// is kept. Every replay reads a player's rows through it (rplMine_, boardRpl_, boardWarm_), so its answers, its ids and
// its row count n (the Replayed tab's identity, rplFresh_) count an answer once; a cache made over a repeated id is made
// again. A tab with each id once reads the same.
const onceById_ = rs => { const got = new Set(); return rs.filter(r => { const k = String(r[7] || ''); if (!k) return true; if (got.has(k)) return false; got.add(k); return true; }); };
// start: the player's first-launch answer in that subject (core.js startKey, reefid-sync-<subject>-start): the replay
// steps the ability with the prior it says, as the app does (core.js startPriorAt).
// sid: the subject replayed. One path for every subject (rule S1): its own rows (subjRows_), units (subjGen_), variant
// table (subjVar_), rules versions (rplTop_) and tab (rplTab_). Only its pooled statistics differ, a declared parameter:
// a subject with offsets (core.js SUBJECTS offsets: the corals) replays with the photo memory, format and genus offsets
// and pooled confusions of its own stats_; another replays with none, an answer logged with its scoring record (as every
// fish answer is) replaying as the game scored it (rplMake_). The subject replayed for the request's unprefixed rv
// (an older app's, rule D4) is core.js replaySubject: the callers pass it (load_, doPost_, anon_), replays_ the others.
// No floor: the log is the only reference, a bar may go down (rule D9).
// appSt: the structure stamp the app applied (undefined: an app that says none; for the unprefixed rv: stMain_). A
// subject with a structure (core.js SUBJECTS structure) is replayed under the one in force (subjRpl_: its units and
// stamp st), also when the rules version is applied but the stamp is another; the stamp joins the cache's identity
// (rplSince_) and the reply (st, when not ''). Its units cannot be made (the curation or its file unreadable): no replay.
function replay_(key, since, appRv, pt, start, sid, appSt){
  const top = rplTop_(sid);  // its own rules versions (core.js rvOf)
  if (typeof appRv !== 'number' || !isFinite(appRv)) return null;
  const S = CORE_.subjectOf(sid), SX = S.structure ? subjRpl_(S.id) : null;
  if (S.structure && !SX) return null;
  const stNow = SX ? SX.st : '';
  if (appRv >= top && (appSt === undefined || appSt === stNow)) return null;
  const who = lc_(key), mine = rplMine_(key, since, sid);
  const n = mine.length;
  const byTime = mine.map(r => [new Date(r[1]).getTime() || 0, String(r[7])]).sort((a, b) => a[0] - b[0]);
  const from = typeof pt === 'number' && isFinite(pt) ? pt - 1000 : Infinity;
  const ids = byTime.filter((r, i) => i >= byTime.length - HOLD.IDS || r[0] >= from).map(r => r[1]);
  // The cache's identity: the reset time, and the fingerprint of the first-launch history the replay applies (a replay
  // made with another history is not reused). Without a history: the reset time alone.
  const fp = CORE_.startFp(start), sinceKey = rplSince_(since, start, stNow), st = stNow ? {st: stNow} : {};
  const sh = sheet_(rplTab_(sid), RPL.HEAD), at = find_(sh, key);
  if (at) {
    const row = sh.getRange(at, 1, 1, sh.getLastColumn()).getValues()[0], prev = rplRead_(row);
    // Never reused for a player whose key is a member every plain object inherits ("constructor", "__proto__"): an old
    // replay read that member as their record, so a record kept for them may be wrong; made again instead.
    if (prev && !(who in Object.prototype) && rplFresh_(row, top, n, sinceKey)) return Object.assign({rv: top, n: n, rec: rplRec_(prev.o), ids: ids, fp: fp}, st);
  }
  const made = rplMake_(who, mine, since, start, sid, SX ? SX.gen : null);
  if (!made) return null;
  rplPut_(sh, at, key, top, n, fp || stNow ? sinceKey : since, made.rec);
  return Object.assign({rv: top, n: n, rec: made.rec, ids: ids, fp: fp}, st);  // fp: the first-launch history it applied (the app checks it)
}
// The pieces of replay_, shared with the leaderboard (board_, boardWarm_). A subject's last rules version (core.js
// rvOf: the corals' RVS, another subject's SUBJECTS replayed rvs).
const rplTop_ = sid => CORE_.rvOf(sid);
// The structure stamp an app says for the subject of the unprefixed rv (core.js replaySubject; q: a load's or a save's
// fields, sts {subject: stamp}, sync.js stsAsk), undefined when it says none (an older app: replayed by its rules version
// alone); with the stamp of the units it holds when another (stn), the curation is read again at once (subjStSeen_), as
// replays_ does for the others.
function stMain_(q){
  const id = CORE_.replaySubject(), sts = q && q.sts && typeof q.sts === 'object' ? q.sts : {}, stn = q && q.stn && typeof q.stn === 'object' ? q.stn : {};
  if (typeof sts[id] !== 'string') return undefined;
  try { subjStSeen_(id, stn[id]); } catch (e) {}
  return sts[id];
}
// The cache's identity of a replay: the reset time, with the first-launch history's fingerprint when there is one, and
// the structure stamp it was made under after a ~ when it is not '' (so a row without one reads the same).
const rplSince_ = (since, start, st) => (fp => (fp ? since + '#' + fp : String(since)) + (st ? '~' + st : ''))(CORE_.startFp(start));
// The player's rows of the subject replayed since their reset (the Answers tab as read once per request), each id once
// (onceById_).
function rplMine_(key, since, sid){
  const who = lc_(key);
  return onceById_(subjRows_(sid).filter(r => lc_(r[0]) === who && (new Date(r[1]).getTime() || 0) > since));
}
// A row of a Replayed tab read: its rules version, reset time, record kept ({P, F} for an old floored one); null when broken.
function rplRead_(row){
  try { return {rv: Number(row[1]), since: String(row[3]).split(/[#~]/)[0], o: JSON.parse(row.slice(5).map(String).join('') || '{}')}; } catch (e) { return null; }
}
// Reused while the rules, the row count and the reset are the same.
const rplFresh_ = (row, top, n, sinceKey) => Number(row[1]) === top && Number(row[2]) === n && String(row[3]) === sinceKey;
// The replayed record of a record kept (an old floored one kept {P: record, F: reference}).
const rplRec_ = o => (o && o.P && o.F ? o.P : o);
// The replay itself (core.js replayProgress) over the player's rows (mine) of subject sid. {rec}, null without the units
// (subjGen_: fetched when not cached, so never under the script lock for the leaderboard).
// g: the units when the caller has them already (replay_, under the stamp it keys the replay by).
function rplMake_(who, mine, since, start, sid, g){
  const S = CORE_.subjectOf(sid), rows = mine.map(r => rowOf_(who, r));
  const gen = g || subjGen_(sid);
  if (!gen) return null;
  // A subject with a variant table (core.js SUBJECTS replayed vars, subjVar_): the replay marks each unit's variant
  // groups with no right answer in the log (core.js replayProgress vars, vl), which take a learned mark away (replayedOf;
  // rules D8, D9); none made without the table (the app keeps its own and asks again). {} for a subject with none.
  const vars = subjVar_(sid);
  if (!vars) return null;
  // A subject with offsets (core.js SUBJECTS offsets): its pooled stats from the snapshot (statsServed_), else stats_;
  // another replays without. photos: the photos' time terms for an answer logged without its own (core.js replayProgress
  // photos, rtWeight ti; rules version 13).
  const st = S.offsets ? statsServed_(sid) || stats_(undefined, sid) : {}, rep =CORE_.replayProgress(rows, Object.assign({gen: gen, mem: st.mem, conf: st.conf, fmt: st.fmt || {}, gd: st.gd, photos: st.photos, starts: start ? {[who]: start} : {}}, vars && Object.keys(vars).length ? {vars: vars} : {}))[who];
  return {rec: rep ? rep.P : {}};
}
// Writes the record at row at (0: a new row) of tab sh, in CHUNK-character parts.
function rplPut_(sh, at, key, top, n, sinceCell, rec){
  const json = JSON.stringify(rec), parts = [];
  for (let i = 0; i < json.length; i += CHUNK) parts.push(safe_(json.slice(i, i + CHUNK)));
  const r = at || sh.getLastRow() + 1, old = at ? sh.getLastColumn() : 0, out = [safe_(key), top, n, sinceCell, new Date()].concat(parts);
  while (out.length < old) out.push('');  // chunks left over from a longer record
  sh.getRange(r, 1, 1, out.length).setValues([out]);
}

// The replays of the other subjects the sheet replays (core.js replayedSubjects), each asked by the app with the rules
// version it applied to that subject (rvs: {subject: rv}; an app that sends none gets none), each since that subject's
// own progress reset with its own first-launch answer: from the player's
// data (signed in), or the device's (alt: {reset: {subject: ISO time}, start: {subject: record}}, an anonymous send).
// Under a script lock of its own (held: the caller holds it already, anon_). Returns {subject: {rv, n, rec, ids, fp}}
// or null when none was replayed; a subject that fails is left out (the app keeps its own and asks again).
// sx {sts, stn}: the structure stamps the app says for a subject with a structure (sync.js stsAsk): the one its progress was replayed with (sts), the one of the units it holds when another (stn: the
// curation read again at once, subjStSeen_). A subject whose stamp here is not the one applied there is replayed too, at
// its rules version, and its replay says the stamp (st, when not ''). An app that sends no sts: by rules version alone.
function replays_(key, data, rvs, pt, alt, held, sx){
  const sts = sx && sx.sts && typeof sx.sts === 'object' ? sx.sts : {}, stn = sx && sx.stn && typeof sx.stn === 'object' ? sx.stn : {},
    stOf = id => (typeof sts[id] === 'string' ? sts[id] : undefined);
  const ask = CORE_.replayedSubjects().filter(id => {
    if (!(rvs && typeof rvs === 'object' && typeof rvs[id] === 'number' && isFinite(rvs[id]))) return false;
    if (rvs[id] < CORE_.rvOf(id)) return true;
    if (stOf(id) === undefined || !CORE_.subjectOf(id).structure) return false;
    try { subjStSeen_(id, stn[id]); } catch (err) {}
    const st = subjSt_(id);
    return st !== null && st !== stOf(id);
  });
  if (!ask.length) return null;
  const lock = held ? null : LockService.getScriptLock(), out = {};
  if (lock && !lock.tryLock(10000)) return null;
  try {
    ask.forEach(id => {
      try {
        const o = alt ? (x => (x && typeof x === 'object' ? x[id] : undefined)) : null,
          since = alt ? resetAt_(o(alt.reset)) : resetOf_(data, id),
          st = alt ? o(alt.start) : startOf_(data, id),
          rp = replay_(key, since, rvs[id], typeof pt === 'number' ? pt : NaN, st && typeof st === 'object' ? st : null, id, stOf(id));
        if (rp) out[id] = rp;
      } catch (err) {}
    });
  } finally { if (lock) lock.releaseLock(); }
  return Object.keys(out).length ? out : null;
}
// The tab keeping a subject's replay records: the one its SUBJECTS replayed tab names (the corals' "Replayed", from
// before there was another), else "Replayed <its name>" ("Replayed Fish").
const rplTab_ = sid => (S => (S.replayed && S.replayed.tab) || RPL.TAB + ' ' + S.name)(CORE_.subjectOf(sid));
// Every tab of replay records (holdSubjects_: every subject the sheet replays): an account deleted, merged, archived or a
// device claimed drops its rows in each (rplDrop_).
const rplTabs_ = () => holdSubjects_().map(rplTab_);
function rplDrop_(name){ return rplTabs_().reduce((n, t) => n + dropRows_(t, name), 0); }
// The units another subject's replay reads (core.js replayProgress gen: look-alikes and family lines): for fish, core.js
// treeReplayGen over fish.json from GitHub main (the pool's first file, SUBJECTS pool), cached 6 hours as data.json is.
// null when it cannot be read (no replay then; the app keeps its own).
// The file is the subject's replayed file when it names one (subjFile_: the sea slugs' seaslug.json), else its pool's
// first; each subject's units under a key of its own (sgen1:<subject>).
const subjFile_ = S => (S.replayed && S.replayed.file) || ((S.pool || {}).files || [])[0];
function subjGen_(sid){
  const S = CORE_.subjectOf(sid);
  if (S.structure) return (x => (x ? x.gen : null))(subjRpl_(sid));
  const c = CacheService.getScriptCache(), k = 'sgen1:' + ckey_(S), hit = c.get(k);
  if (hit) return JSON.parse(hit);
  if (!(S.replayed && typeof S.replayed.gen === 'function')) return null;
  const d = mainJson_(subjFile_(S));
  if (!d) return null;
  const gen = S.replayed.gen(d);
  if (!gen || !Object.keys(gen).length) return null;
  try { c.put(k, JSON.stringify(gen), 21600); } catch (e) {}
  return gen;
}
// A JSON file of GitHub main, null when it cannot be read. Every content file the sheet reads comes through here, in either
// form of the unit ids (core.js idsRead): a file written in the new form reads as the same file in the form the sheet keeps.
function mainJson_(file){
  try {
    const r = UrlFetchApp.fetch('https://raw.githubusercontent.com/' + REPO + '/main/' + file, {muteHttpExceptions: true});
    if (!r || r.getResponseCode() !== 200) return null;
    return CORE_.idsOfFile(JSON.parse(r.getContentText()), file);
  } catch (e) { return null; }
}
// The structure in force of a subject whose content editor may change its circles and look-alike pairs (core.js
// SUBJECTS structure; docs/ARCHITECTURE.md "The content editor's edits"): its replay's units are made from its first
// pool file (fish.json) with curation.json's circles and pairs laid over
// it (core.js contentApply, the app's own function), and {gen, st} carries its structure stamp (core.js structStamp: ''
// while nothing changes the base). curation.json is read from main, the full file (the players' copy is written only at
// deploy); its structure entries alone are kept (scur1: {fp, c}, fp their fingerprint, core.js structFp), and the units
// under that fingerprint (sgen5:<subject>:<fp>), so fish.json is read again only when they change, or after 6 hours.
// The cache keys carry a number (SGEN_, STREE_, SVAR_), raised whenever what is cached changes shape, so a value an
// older script cached is never read by this one (sgen5 and stree4: the units and the tree with the species by their
// scientific names, core.js treeSpUnits 'sci'; the variant table is unchanged, a species unit has no exam yet).
// The curation is read again by the 15-minute trigger (subjStRefresh_) and at once when a device says a stamp the sheet
// does not hold (replays_ stn, at most once a minute), so a Publish reaches the replays within 15 minutes. null when the
// curation or the file cannot be read: no replay then (never the base's structure in place of the editor's), the app
// keeps its own progress and asks again.
const SCUR_ = {TTL: 21600, AGAIN: 60};
function subjCur_(sid, force){
  const S = CORE_.subjectOf(sid), c = CacheService.getScriptCache(), k = 'scur1:' + ckey_(S), hit = force ? null : c.get(k);
  if (hit) return JSON.parse(hit);
  const cur = mainJson_('curation.json');
  if (!cur || typeof cur !== 'object') return null;
  const Cm = CORE_.contentOf(cur, S), own = {}, nodes = {};
  Object.keys(Cm.nodes && typeof Cm.nodes === 'object' ? Cm.nodes : {}).forEach(id => {
    const m = Cm.nodes[id];
    if (m && typeof m === 'object' && CORE_.CIRCLE_SLOT in m) nodes[id] = {[CORE_.CIRCLE_SLOT]: m[CORE_.CIRCLE_SLOT]};
  });
  if (Object.keys(nodes).length) own.nodes = nodes;
  if (Cm.pairs && typeof Cm.pairs === 'object' && Object.keys(Cm.pairs).length) own.pairs = Cm.pairs;
  const x = {fp: CORE_.structFp(S, cur), c: own};
  try { c.put(k, JSON.stringify(x), SCUR_.TTL); } catch (e) {}
  CURF_ = {id: S.id, fp: x.fp, cur: cur};  // the whole file, for the variant table made in this run (subjRpl_)
  return x;
}
// The curation.json read last in this run (subjCur_), {id, fp, cur}, so the variant table made with the units
// (subjRpl_) does not read it again; null before any.
let CURF_ = null;
// {gen, st}: the replay's units under the structure in force and its stamp (subjCur_), null when they cannot be made.
// A subject whose leaderboard ranks by a global score and whose sheet makes its tree (core.js SUBJECTS replayed tree:
// treeBoardTree, the app's own UNITS tree) gets that tree made from the same file and structure, kept beside the units
// under the same fingerprint (STREE_), so the board's weights per family and circle follow a circle Publish with the
// replays, whether a device saves or not (subjTreeKept_, board_).
// The replay's units are about 560 KB for the fish and 100 KB for the sea slugs (with their species by scientific name;
// 285 KB and 9 KB before), over the script cache's 100 KB a value, so both are put and read in parts
// (cacheBigPut_, cacheBigGet_), the stamp's reader too (subjStKept_).
// And its variant table (core.js SUBJECTS replayed vars, treeVarTable: each unit's variant photos, their kinds and
// observations, from the pool files with the structure laid over), kept under the same fingerprint (SVAR_, about 330 KB
// in parts), so the replay takes a learned mark away from the log (subjVar_, rplMake_; rules D8, D9); not made (a file
// unreadable): the units made again at the next call.
const SGEN_ = 'sgen5:', STREE_ = 'stree4:', SVAR_ = 'svar2:';
// The cache key's subject: its id, with a mark when the sheet keeps it in the scheme's spelling (core.js idSwitched), so what
// a script cached for it in the ids of before the switch is never read after it (and the mark of a later switch moves its keys).
const ckey_ = S => S.id + (CORE_.idSwitched(S.id) ? '~s' : '');
const subjTreeOn_ = S => !!(S.score && S.replayed && typeof S.replayed.tree === 'function');
const subjVarOn_ = S => !!(S.replayed && typeof S.replayed.vars === 'function');
function subjRpl_(sid, force){
  const S = CORE_.subjectOf(sid), X = subjCur_(sid, force);
  if (!X || !(S.replayed && typeof S.replayed.gen === 'function')) return null;
  const c = CacheService.getScriptCache(), k = SGEN_ + ckey_(S) + ':' + X.fp, tk = STREE_ + ckey_(S) + ':' + X.fp, vk = SVAR_ + ckey_(S) + ':' + X.fp, hit = cacheBigGet_(c, k);
  if (hit && (!subjTreeOn_(S) || cacheBigGet_(c, tk)) && (!subjVarOn_(S) || subjVarGet_(c, vk))) return JSON.parse(hit);
  const files = (S.pool || {}).files || [], d = mainJson_(subjFile_(S));
  if (!d) return null;
  const cur = S.admin && S.admin.cur ? {[S.admin.cur]: {content: X.c}} : {content: X.c},
    A = CORE_.contentApply(S, d, cur),
    gen = S.replayed.gen(A);
  if (!gen || !Object.keys(gen).length) return null;
  const out = {gen: gen, st: CORE_.structStamp(S, d, cur)};
  try { cacheBigPut_(c, k, JSON.stringify(out), 21600); } catch (e) {}
  // A tree that cannot be made or is refused is kept as 0 (subjTreeKept_ reads no tree: the apps' then), so fish.json is not
  // fetched again at every call for it.
  if (subjTreeOn_(S)) {
    let json = null;
    try { const T = S.replayed.tree(A); json = T ? boardTreeOk_(T) : null; } catch (e) {}
    try { cacheBigPut_(c, tk, json || '0', 21600); } catch (e) {}
  }
  if (subjVarOn_(S)) {
    try {
      const Fs = files.map((f, i) => (i === 0 ? d : f === 'curation.json' && CURF_ && CURF_.id === S.id && CURF_.fp === X.fp ? CURF_.cur : mainJson_(f)));
      const T = Fs.every(Boolean) ? S.replayed.vars(A, Fs, S) : null;
      if (T && typeof T === 'object') { SVARM_[vk] = T; cacheBigPut_(c, vk, JSON.stringify(T), 21600); }
    } catch (e) {}
  }
  return out;
}
// A variant table kept (subjRpl_), read once per run (SVARM_), null when it is not there.
const SVARM_ = {};
function subjVarGet_(c, k){
  if (SVARM_[k]) return SVARM_[k];
  try { const v = cacheBigGet_(c, k); return v ? (SVARM_[k] = JSON.parse(v)) : null; } catch (e) { return null; }
}
// The variant table a subject's replay reads (rplMake_; core.js replayProgress vars): {} for a subject with none
// (nothing to apply), the one kept with its units under the structure in force (subjRpl_, made then when it is not
// there), null when it cannot be made (no replay then; a subject with variants and no structure has none yet).
function subjVar_(sid){
  const S = CORE_.subjectOf(sid);
  if (!subjVarOn_(S)) return {};
  if (!S.structure || !subjRpl_(sid)) return null;
  const X = subjCur_(sid);
  return X ? subjVarGet_(CacheService.getScriptCache(), SVAR_ + ckey_(S) + ':' + X.fp) : null;
}
// The tree a subject's leaderboard ranks by when the sheet makes it (subjTreeOn_): the one made with its replay's units
// under the structure in force (subjRpl_), from the cache only (board_ never fetches; the 15-minute trigger keeps it
// there, subjStRefresh_), checked as a tree an app sends (boardTreeOk_); null when it is not there: the tree the apps sent
// then (boardUnits_).
function subjTreeKept_(S){
  if (!S.structure || !subjTreeOn_(S)) return null;
  const c = CacheService.getScriptCache();
  try {
    const X = JSON.parse(c.get('scur1:' + ckey_(S)) || 'null'), T = X ? JSON.parse(cacheBigGet_(c, STREE_ + ckey_(S) + ':' + X.fp) || 'null') : null;
    return T && boardTreeOk_(T) ? {f: T.f, s: T.s} : null;
  } catch (e) { return null; }
}
// A subject's structure stamp now ('' for a subject with none), null when it cannot be read.
const subjSt_ = sid => (CORE_.subjectOf(sid).structure ? (x => (x ? x.st : null))(subjRpl_(sid)) : '');
// The same from the cache alone (the public leaderboard, board_: never a fetch), null when it is not there.
function subjStKept_(sid){
  const S = CORE_.subjectOf(sid), c = CacheService.getScriptCache();
  if (!S.structure) return '';
  try {
    const X = JSON.parse(c.get('scur1:' + ckey_(S)) || 'null'), Y = X ? JSON.parse(cacheBigGet_(c, SGEN_ + ckey_(S) + ':' + X.fp) || 'null') : null;
    return Y && typeof Y.st === 'string' ? Y.st : null;
  } catch (e) { return null; }
}
// The 15-minute trigger: every subject's curation read again (subjCur_), before the leaderboard's replays (boardWarm_);
// its units, tree and variant table made again when they are not cached (subjRpl_). The subject replayed here too, when
// it has a structure (the corals' pairs).
function subjStRefresh_(){
  [CORE_.replaySubject()].concat(CORE_.replayedSubjects()).filter(id => CORE_.subjectOf(id).structure).forEach(id => { try { subjRpl_(id, true); } catch (e) {} });
}
// A device's units under a stamp the sheet does not hold (stn): the curation read again at once, at most once a minute.
function subjStSeen_(sid, stn){
  if (typeof stn !== 'string' || !CORE_.subjectOf(sid).structure || stn === subjSt_(sid)) return;
  const c = CacheService.getScriptCache(), k = 'sre1:' + CORE_.subjectOf(sid).id;
  if (c.get(k)) return;
  try { c.put(k, '1', SCUR_.AGAIN); } catch (e) {}
  subjRpl_(sid, true);
}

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

// Elo over the Answers tab, oldest first. Each answer: P(right) = g + (1 - g) * sigmoid(ability - difficulty), with
// g = 1/choices (4 in the quiz, 2 in a duel), ability = the RA's, difficulty = mean of the photos shown, +0.5 when a
// single view was shown alone (harder than the same photo with the other views), plus the genus offset, minus the
// player's photo memory (MEM). Ratings move by K * (result - P(right)), K shrinking as a photo or an RA gathers answers.
// Returns {ok, photos: {file: [difficulty, answers, right]}, ras: {anonymous id: [ability, answers]}, conf: {"A|B":
// [offered, mixed up]}, mem: [offsets by memory bucket], memn: [trusted answers in each], gd: {genus: [offset, weighed
// answers]}}. Difficulty 0 = average photo, met for the first time; +1 = clearly harder.
// Hierarchical photo Elo (docs/LEARNING.md "Hierarchical photo Elo"): a photo's difficulty = its genus's offset (G,
// every photo of the genus shown shares it: one colony per question) + its own residual (P), both moved by each trusted
// answer's surprise, G by GENUS_K / (1 + its weighed answers / 10). photos serves the total (G + P); gd the offsets, the
// prior of a photo nobody has answered yet (model.js photoDiff).
// conf: per pair of genera (A before B alphabetically), how often one was shown with the other among the choices, and
// how often the other was answered, among the answers that logged their choices; a typed miss (|t, no choices: another
// unit's name written from memory) counts as offered once and mixed up (core.js confAdd, the one rule of both). The app
// turns it into confusion scores (core.js confScore); core.js confusionOf counts the same. core.js eloReplay replays the
// same rules for the admin: keep them in step (tests/core.test.js compares them).
// Who rates the photos and the confusions: players, devices that never signed in included, whose answers show they
// really play: TRUST.N answers or more (per player, not per photo), right clearly above chance (one-sided z of at least
// TRUST.Z against each question's guess rate). Bots and random clicking stay out; nobody's own progress, level or
// leaderboard place changes. core.js trustOf is the same rule.
const TRUST = {N: 10, Z: 1.645};
// How much one answer moves the photos: a player's answers weigh n / (n + PHOTO_W.N) after n answers (Glicko's idea: a
// player whose level is still uncertain moves the items little), so the 10th weighs 0.5, the 30th 0.75. Every answer
// counts, repeats too, against what the player is expected to remember of that photo (MEM; NEW and KNOWN make its prior).
const PHOTO_W = {N: 10, NEW: 0.5, KNOWN: -1};
// Photo memory (docs/LEARNING.md "Photo memory"; core.js MEM, memBucket, memFam, the same: keep them in step): an answer
// on a photo is expected easier by an offset from the player's own history with that photo: bucket 0 new (the
// reference, 0), 1 shown never right, 2 right once, 3 right twice or more; a question with several photos takes the mean
// of its photos' offsets. Buckets 1-3 are rated in the replay itself, on the trusted answers, each moving by the surprise
// over the information gathered so far plus the prior's (a Newton step). Prior: 0, -0.5, -0.5, -1.5, weighing MEM.N
// answers at the game's usual chance (80%, 4 choices). Served by ?stats=1 (mem; memn the answers behind each bucket).
const MEM = {N: 10, PRIOR: [0, -PHOTO_W.NEW, -PHOTO_W.NEW, PHOTO_W.KNOWN - PHOTO_W.NEW]};
const memBucket_ = h => (!h || !h[0] ? 0 : !h[1] ? 1 : h[1] === 1 ? 2 : 3);
const memFam_ = (hs, mem) => (hs.length ? hs.reduce((t, h) => t + mem[memBucket_(h)], 0) / hs.length : 0);
// Fisher information of one answer at ability - difficulty x with k choices (the prior's weight: MEM.N at x 1, k 4).
function infoAt_(x, k){ const s = 1 / (1 + Math.exp(-x)), p = 1 / k + (1 - 1 / k) * s; return ((1 - 1 / k) * s * (1 - s)) ** 2 / (p * (1 - p)); }
// Every player starts as a beginner, not an average player (the RAs play from the first day of their course): level
// PLAYER0 = -1, about 45% right on a photo of average difficulty with 4 choices. Starting at 0, a beginner's misses
// would make the photos look harder than they are.
const PLAYER0 = -1;
// How fast a genus's offset moves (core.js GENUS_K, in step): 0.2-0.4 beat the photo-only Elo on the real answer log,
// 0.8 is too fast (docs/LEARNING.md "Hierarchical photo Elo").
const GENUS_K = 0.4;
// A photo-quiz question logged without its number of choices but with fewer than 4 in the Choices column (the old
// "Again: A or B?" rows) is rated with its real guess rate, 1 / choices; a typed answer (|t) has none, 0. core.js
// guessOf in step.
const guess_ = (mode, choices) => {
  if (/\|t(\||$)/.test(mode)) return 0;
  const kq = /\|k(\d)$/.exec(mode); if (kq) return 1 / Number(kq[1]);
  if (mode.indexOf('quiz-duel') === 0) return 0.5;
  const n = String(choices || '').split(/\s+/).filter(Boolean).length;
  return n >= 2 && n < 4 ? 1 / n : 0.25;
};
// A player's trust counters [answers, right, sum of guess rates, sum of their variances], one answer added (kept per
// player in the pooled stats' snapshot, statsFold_), and whether they make the player trusted (TRUST).
const trustAdd_ = (t, ok, g) => { t[0]++; t[1] += ok; t[2] += g; t[3] += g * (1 - g); return t; };
const trustOk_ = t => !!t && t[0] >= TRUST.N && (t[1] - t[2]) / Math.sqrt(t[3]) >= TRUST.Z;
function trusted_(rows){  // rows: [who, right 0|1, mode, anonymous, choices]
  const T = Object.create(null), out = Object.create(null);  // keyed by names, no inherited entry
  rows.forEach(([w, ok, m, an, ch]) => trustAdd_(T[w] = T[w] || [0, 0, 0, 0, an], ok, guess_(m, ch)));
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
// (stats_ ras, statsAdmin_). tm: the photos' time terms (core.js ptimeNew: per player their timed answers and
// enlarging habit, by admin id; per photo its sums), blanked with the rest of the fold (statsDirty_, rule D7).
function statsNew_(roster, sx, at, why, sid){
  return {f: STATS.FMT, v: VERSION, sid: statsSid_(sid), at: at, dirty: '', built: at, cause: why, why: why, runs: 0, roster: roster, sx: sx, c: 0, id: '', h: null, pf: '',
    T: nul_(), U: nul_(), P: nul_(), PG: nul_(), G: nul_(), R: nul_(), H: nul_(), conf: nul_(), mem: MEM.PRIOR.slice(), I: [0, 0, 0, 0], N: [0, 0, 0, 0],
    skip: {excluded: 0, photos: 0}, L: nul_(), D: nul_(), tm: CORE_.ptimeNew(), pend: []};
}
// One answer folded into S (m: a mini row, in time order). tr: its player rates the photos (trusted, not left out);
// ex: its player is left out of the statistics; idx: the game photos (photoIdx_). The rules are stats_'s (above):
// confusions and format points from trusted players, the hierarchical photo Elo with the photo memory, the player's
// ability. The photo memory is kept per player and photo as its bucket (memBucket_), all the rule reads of [shown, right].
function statsStep_(S, m, tr, ex, idx){
  const w = m[2], sg = m[3], sa = m[4], ok = m[5], mode = m[6], fs = m[7].split(/\s+/).filter(Boolean), ch = m[9];
  // The pairs by core.js confAdd, the one rule of the admin's confusionOf too: a typed miss counts as offered once and mixed up.
  if (tr) CORE_.confAdd(S.conf, sg, sa, ok, mode, ch);
  // Each question format's offset is fitted on the trusted answers' points (core.js fmtPoint, fmtFit).
  if (tr && sg) { const p = CORE_.fmtPoint(mode, m[8], ch, ok); if (p) (S.L[p[0]] = S.L[p[0]] || []).push(p.slice(1)); }
  if (ex) S.skip.excluded++;
  if (!fs.length) return;
  let pk = true;
  try { pk = !tr || photoCheck_(idx, S.sid, sg, fs) !== 'other'; } catch (e) {}  // a check that fails flags nothing
  if (!pk) S.skip.photos++;
  const P = S.P, PG = S.PG, sig = x => 1 / (1 + Math.exp(-x)), g = guess_(mode, ch), ra = S.R[w] = S.R[w] || [PLAYER0, 0];
  // Only an answer that rates (rt) makes a genus offset and gives its photos their genus (PG,
  // the served difficulty's offset); any other names a photo's genus only while no rating answer has (a photo nobody
  // rated, served at weight 0), so a left-out or flagged answer moves no photo difficulty and adds no offset.
  const rt = tr && pk, go = rt ? (S.G[sg] = S.G[sg] || [0, 0]) : S.G[sg] || [0, 0];  // the genus offset, shared by the photos of the genus
  const ph = fs.map(f => ((rt || !(f in PG)) && (PG[f] = sg), P[f] = P[f] || [0, 0, 0, 0])), b = go[0] + ph.reduce((t, p) => t + p[0], 0) / ph.length + (ph.length === 1 ? 0.5 : 0);  // one view alone is harder (app.js PICKD.SINGLE)
  // One expectation for the photos and the player, with the player's memory of these photos.
  const Hw = S.H[w] = S.H[w] || nul_(), hb = fs.map(f => Hw[f] || 0), mem = S.mem;
  const s = sig(ra[0] - b - hb.reduce((t, k) => t + mem[k], 0) / hb.length), e = g + (1 - g) * s, d = ok - e, n = ra[1];
  // The photos' time terms (core.js ptimeStep, the admin's eloReplay the same), before the player's rating moves.
  CORE_.ptimeStep(S.tm, {w: w, fs: fs, m: mode, nch: String(ch || '').split(/\s+/).filter(Boolean).length, rk: m[12] === undefined ? '' : m[12], ok: ok, sec: m[10] === undefined ? null : m[10], zm: m[11] === undefined ? null : m[11],
    L: ra[0], rt: rt, wt: n / (n + PHOTO_W.N), inf: ((1 - g) * s * (1 - s)) ** 2 / Math.max(1e-6, e * (1 - e))});
  // The photos and the memory offsets move on trusted players' answers, weighed by their experience.
  if (rt) {
    const wt = n / (n + PHOTO_W.N), D = (1 - g) * s * (1 - s), v = Math.max(1e-6, e * (1 - e)), A = [0, 0, 0, 0], tau = MEM.N * infoAt_(1, 4);
    // Counts are weighed too: they damp later steps and tell the app how sure the rating is (photoDiff).
    ph.forEach(p => { p[0] -= 0.8 / (1 + p[2] / 10) / ph.length * d * wt; p[2] += wt; p[1] += ok * wt; p[3]++; });
    go[0] -= GENUS_K / (1 + go[1] / 10) * d * wt; go[1] += wt;
    hb.forEach(k => A[k] += 1 / hb.length);
    for (let j = 1; j < 4; j++) if (A[j]) { S.I[j] += wt * (D * A[j]) ** 2 / v; mem[j] -= wt * d * D * A[j] / v / (tau + S.I[j]); S.N[j] += A[j]; }
    S.N[0] += A[0];
  }
  ra[0] += 0.6 / (1 + n / 40) * d; ra[1]++;
  // [shown, right] as its bucket: new 0, shown never right 1, right once 2, right twice or more 3 (each photo shown, in turn).
  fs.forEach(f => { const k = Hw[f] || 0; Hw[f] = ok ? (k >= 2 ? 3 : 2) : k || 1; });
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
function stats_(read, sid){
  sid = statsSid_(sid);
  const cache = CacheService.getScriptCache(), hit = cache.get(statsKey17_(sid));
  if (hit) { const v = JSON.parse(hit); if (!read || v.chk) return v; }
  const t0 = Date.now();  // a build is timed (the Timings tab), its read of the Answers tab apart
  // Every map keyed by a photo, unit or name has no prototype (Object.create(null)), so an id
  // such as constructor or __proto__ logged before word_ refused them is an entry like any other, never an inherited one.
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Answers'), out = {ok: true, photos: nul_(), ras: {}, conf: nul_(), mem: MEM.PRIOR.slice(), memn: [0, 0, 0, 0], gd: nul_(), fmt: {}};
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
  try { cache.put(statsKey17_(sid), JSON.stringify(out), 600); } catch (err) {}  // too big for the cache: computed each time
  tim_('stats build', t0, rows.length, LOG.length);
  return out;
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
const STATS = {TAB: 'Stats', HEAD: ['Part', 'Version', 'Updated', 'Rows', 'Roster', 'Note', 'Data'], FMT: 4, LAG: 864e5, ROWS: 2000, RUN_ROWS: 30000, BUDGET: 60000, UNTIL: 240000, AGE: 36e5, TTL: 1200, LOCK_MS: 10000, PROP: 'STATS_FOLD', DIRTY: 'STATS_DIRTY', ON: true};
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
    L.forEach(m => trustAdd_(T2[m[2]] = T2[m[2]] || (S.T[m[2]] || [0, 0, 0, 0]).slice(), m[5], guess_(m[6], m[9])));
    tr = x => trustOk_(T2[x]) && !sx.has(x);
    if (Object.keys(T2).some(x => x in S.U && !!S.U[x] !== tr(x))) { S = reset('trust changed'); if (more()) continue; break; }
    const H = Math.max(S.h === null ? -Infinity : S.h, now - STATS.LAG);
    while (settled < L.length && L[settled][1] < H) {
      const m = L[settled++], x = m[2];
      trustAdd_(S.T[x] = S.T[x] || [0, 0, 0, 0], m[5], guess_(m[6], m[9]));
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

// Players' reports: from a game, after the answer, a player says the expected genus is probably wrong (and may say
// which genus it is), the photo shows several corals, the photo is bad, or something else, with an optional note; also
// from an enlarged photo, a genus sheet or any page (Mode = game, photo, sheet or page; Where = the page).
// One row per report in the "Reports" tab. The reporter is the sync name when its code matches ("Verified" 1),
// else the name typed or nothing ("Verified" 0). Nothing here changes the photos: Pierre decides in the admin Triage.
// The last column, Image (from v212), holds the report's image key (its id) when a screenshot or photo is attached
// in the "Report images" tab (repImgPut_), else nothing; a Reports tab made before it gets the header at the first image.
const REP = ['Time', 'Reporter', 'Verified', 'Reason', 'Expected', 'Answered', 'Suggested genus', 'Note', 'Mode', 'Photos', 'Where', 'Id', 'Image'];
const REP_ID = REP.indexOf('Id'), REP_IMG = REP.indexOf('Image');
const WHY = {wrong: 'Wrong answer', multi: 'Several corals', photo: 'Bad photo', info: 'Wrong information', bug: 'Bug', idea: 'Suggestion', other: 'Other'};
const text_ = (x, n) => safe_(String(x == null ? '' : x).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n));
// An image sent with a report (docs/spec/sync.md "Report images"; Pierre, 2026-11-21, Q446): a screenshot or photo the app
// reduced on the device (about 800 px, JPEG, no EXIF), at most one a report, in `img` {t: 'image/jpeg', d: base64}.
// Kept in the "Report images" tab, one row a report: Id (the report's), Time, Player (the reporter's anonymous id, aid_;
// empty when the report has no name), Type, Bytes (decoded), then the base64 text in chunks of CHUNK characters (a cell
// holds at most 50,000). MAX decoded bytes (a larger one is refused, the report is still logged), PER images a player
// can send in 6 hours (over_) and ALL in all. The tab only keeps an image while its report exists (repImgSweep_, rule D7);
// the integrator reads it through the Sheets connector (tools/report_image.py) and clears it when the report is handled.
const REPIMG = {TAB: 'Report images', HEAD: ['Id', 'Time', 'Player', 'Type', 'Bytes'], MAX: 200000, PER: 6, ALL: 120};
const repImgBytes_ = d => {
  if (typeof d !== 'string' || d.length < 8 || d.length > Math.ceil(REPIMG.MAX / 3) * 4 + 4 || !/^[A-Za-z0-9+\/]+={0,2}$/.test(d)) return null;
  let b; try { b = Utilities.base64Decode(d); } catch (e) { return null; }
  return b.length >= 4 && b.length <= REPIMG.MAX && (b[0] & 255) === 0xFF && (b[1] & 255) === 0xD8 && (b[2] & 255) === 0xFF ? b.length : 0;  // 0: not a JPEG, null: unreadable or too large
};
// The one row of an image (the report's id, who, the base64 text), written under the script lock.
function repImgPut_(id, who, d, bytes){
  const sh = sheet_(REPIMG.TAB, REPIMG.HEAD), parts = [];
  for (let i = 0; i < d.length; i += CHUNK) parts.push(safe_(d.slice(i, i + CHUNK)));  // a chunk starting with + must not become a formula
  const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : [], k = ids.indexOf(String(id));
  const row = [id, new Date(), who ? safe_(aid_(who)) : '', 'image/jpeg', bytes].concat(parts), at = k >= 0 ? k + 2 : sh.getLastRow() + 1;
  if (k >= 0) while (row.length < sh.getLastColumn()) row.push('');  // the chunks of the row replaced
  const extra = at - sh.getMaxRows();
  if (extra > 0) sh.insertRowsAfter(sh.getMaxRows(), extra);  // getRange can't reach past the grid
  sh.getRange(at, 1, 1, row.length).setValues([row]);
}
// Every image whose report is gone is deleted (a deleted account's reports, the sweep of reports of removed accounts):
// an image never outlives its report (rule D7). Returns how many rows went.
function repImgSweep_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), im = ss.getSheetByName(REPIMG.TAB); if (!im || im.getLastRow() < 2) return 0;
  const re = ss.getSheetByName('Reports'), ids = new Set(re && re.getLastRow() > 1 ? re.getRange(2, REP_ID + 1, re.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : []);
  const v = im.getRange(2, 1, im.getLastRow() - 1, 1).getValues(); let n = 0;
  for (let i = v.length - 1; i >= 0; i--) if (!ids.has(String(v[i][0]))) { im.deleteRow(i + 2); n++; }
  return n;
}
// The image of each report in `ids` goes (its row, and the mark in the Reports row): the reports of an account deleted
// "keeping its answers" stay without the image, which could show its owner.
function repImgDrop_(ids){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), im = ss.getSheetByName(REPIMG.TAB); if (!im || im.getLastRow() < 2 || !ids.size) return 0;
  const v = im.getRange(2, 1, im.getLastRow() - 1, 1).getValues(); let n = 0;
  for (let i = v.length - 1; i >= 0; i--) if (ids.has(String(v[i][0]))) { im.deleteRow(i + 2); n++; }
  return n;
}
// A merge or archive renames the reporter: the images' Player column follows (the old anonymous id leaves no trace).
function repImgRelabel_(from, into){
  const im = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(REPIMG.TAB); if (!im || im.getLastRow() < 2) return 0;
  const rg = im.getRange(2, 3, im.getLastRow() - 1, 1), v = rg.getValues(), a = aid_(from), b = aid_(into); let n = 0;
  // getValues returns an escaped id without its apostrophe: every cell written back goes through safe_ again, so an
  // unrelated id that starts with + stays text, not only the renamed ones
  v.forEach(r => { if (String(r[0]) === a) { r[0] = b; n++; } r[0] = safe_(r[0]); });
  if (n) rg.setValues(v);
  return n;
}
function logReports_(p){
  // The units a report names (the expected, the answered, the suggested, a duel's mode) in the form the sheet keeps (core.js idReport).
  const L = p.reports.filter(r => r && /^[a-z0-9]{1,20}$/.test(String(r.id)) && WHY[r.why]).slice(0, 50).map(r => CORE_.idReport(r, CORE_.idIn));
  if (!L.length) return {ok: true, rep: true};
  const lock = lock_();
  try {
    if (over_('reports', 300)) return {ok: false, error: 'busy'};  // flood cap, checked under the lock
    const name = String(p.rname || '').trim().slice(0, 40), pin = String(p.rpin || '').trim();
    let ok = 0, who = name;
    // A device still signed in with a removed account (Removed: its name and code): its reports go under the name it
    // joined (a merge, Verified 1), or under no name at all (deleted, Verified 0), never under the removed name.
    // The removal is checked whatever the code throttle says: a throttled name verifies nothing, but
    // a removed account's name and code still never put the removed name on a report.
    // The source of its wrong codes: the generation it was queued under (racct; srcOf_). A name with no account is
    // checked against its Removed rows as source 'x' (gone_ throttled): while that source waits, nothing is verified and
    // the report has no reporter, never the removed name. (A name with an account: the reports' own cap bounds these.)
    if (name && /^\d{4}$/.test(pin)) { const ra = sheet_('RAs', HEAD), r = find_(ra, name), g = gone_(name, pin, !r),
        row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null, src = srcOf_(row, p.racct);
      if (g && g.wait) { who = ''; ok = 0; }
      else if (blocked_(name, src)) { if (g) { who = g.into; ok = 0; } }
      else {
        if (row && codeOk_(row[6], name, pin)) ok = 1;
        else if (g) { who = g.into; ok = g.into ? 1 : 0; } else if (r) failed_(name, src); } }
    // The generation the report was queued under (racct, sync.js acct), whatever the code or its
    // throttle: no account of the name any more, or another generation of it (the record archived, the name taken again
    // since, with any code), and the report has no reporter, never the new account's.
    if (who && who === name && typeof p.racct === 'string' && p.racct) { const ra = sheet_('RAs', HEAD), r = find_(ra, name);
      let d = {}; if (r) try { d = JSON.parse(readData_(String(ra.getRange(r, 1).getValue()), String(ra.getRange(r, 8).getValue() || '')).json || '{}') || {}; } catch (e) {}
      if (!r || (d._acct && d._acct !== p.racct)) { who = ''; ok = 0; } }
    const sh = sheet_('Reports', REP), n = sh.getLastRow() - 1;
    const seen = new Set(n > 0 ? sh.getRange(2, REP_ID + 1, n, 1).getValues().map(r => String(r[0])) : []);
    // An image rides with its report (img): kept only for a report logged now, one at a time (the flood cap, per player
    // and in all); refused with its reason in the reply's img (id → 1 kept, 0 refused), the report itself logged anyway.
    const imgs = {}, keep = {};
    L.forEach(r => { if (!r.img || typeof r.img !== 'object' || seen.has(String(r.id))) return;
      const d = r.img.d, size = r.img.t === 'image/jpeg' ? repImgBytes_(d) : null;
      imgs[r.id] = 0;
      if (!size || over_('repimg', REPIMG.ALL) || over_('ri:' + (who ? aid_(who) : '~'), REPIMG.PER)) return;
      // Written before the report's row, and refused (not thrown) when the tab cannot take it: a report is never lost nor
      // its retry made to skip the image (an image row left by a failed report is replaced by the retry, same id).
      try { repImgPut_(r.id, who, d, size); keep[r.id] = 1; imgs[r.id] = 1; } catch (e) {} });
    // A unit is a genus name, a scientific genus (g:Platax) or a family (f:Damselfishes; an old entry id renamed to
    // it): letters first, then letters, digits, spaces or dashes.
    const G = /^([fg]:)?[A-Za-z][A-Za-z0-9 -]*$/, M = /^[A-Za-z0-9:|-]*$/, PH = /^[A-Za-z0-9_. -]*$/;
    const un = x => CORE_.SUBJECTS.reduce((y, S) => CORE_.renamedId(S, y), x);
    const rows = L.filter(r => !seen.has(String(r.id))).map(r => [new Date(r.t || Date.now()), safe_(who), ok, WHY[r.why], whole_(un(r.g), G, CAP_.unit), whole_(un(r.a), G, CAP_.unit),
      text_(r.fix, CAP_.unit), text_(r.note, 1000), word_(r.m, M, 40), word_(r.ph, PH, 400), text_(r.w, 120), String(r.id), keep[r.id] ? String(r.id) : '']);
    if (rows.length) { const at = sh.getLastRow() + 1, extra = at + rows.length - 1 - sh.getMaxRows();
      if (extra > 0) sh.insertRowsAfter(sh.getMaxRows(), extra);  // getRange can't reach past the grid
      if (Object.keys(keep).length && sh.getLastColumn() < REP.length) sh.getRange(1, REP.length).setValue(REP[REP_IMG]).setFontWeight('bold');  // a tab from before the Image column
      sh.getRange(at, 1, rows.length, REP.length).setValues(rows); }
    return Object.keys(imgs).length ? {ok: true, rep: true, img: imgs} : {ok: true, rep: true};
  } finally { lock.releaseLock(); }
}
// For "Your feedback helped" (core.js helpedDue: the player who sent a report the admin marks done is told once):
// the ids of one player's reports, those sent signed in under their name with their code (Verified 1), oldest first, the
// last REPS_MAX. The admin's Done is not here (curation.json seen 'rep:<id>', public): the app checks these ids against
// it, with the ids it kept itself (an anonymous device's reports, matched on the device that sent them). Ids only: no
// reason, note or anything the admin wrote. A name whose account was deleted and taken again by someone else (Removed
// tab: another code may pick it) gets only the reports sent after its last removal.
const REPS_MAX = 50;
function repsOf_(name){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName('Reports'), n = sh ? sh.getLastRow() - 1 : 0, me = lc_(name);
  if (n < 1) return [];
  const rm = ss.getSheetByName('Removed');
  let cut = 0;
  if (rm && rm.getLastRow() > 1) rm.getRange(2, 1, rm.getLastRow() - 1, REMOVED.length).getValues()
    .forEach(r => { if (lc_(r[0]) === me) cut = Math.max(cut, new Date(r[3]).getTime() || 0); });
  return sh.getRange(2, 1, n, REP.length).getValues()
    .filter(r => lc_(r[1]) === me && Number(r[2]) === 1 && r[REP_ID] && (new Date(r[0]).getTime() || 0) > cut)
    .map(r => String(r[REP_ID])).slice(-REPS_MAX);
}
// POST {readReports: 1, token} → {ok, rows: [[id, time ms, reporter, verified 0|1, reason key, expected, answered,
// suggested genus, note, mode, photos, where]]}, newest first. Names are shown, so only the app's admins get them:
// anyone whose GitHub token can write to the repository (the admin page's token). The token is
// checked with GitHub once and remembered 10 minutes by its hash only; it is never stored. Sent by POST, so it stays
// out of URLs and logs. Needs the script's "connect to an external service" permission (asked once on redeploy).
const REPO = 'ppericard/coral-id-imr';
function isAdmin_(token){
  if (!/^[A-Za-z0-9_]{20,255}$/.test(token)) return false;
  const cache = CacheService.getScriptCache(), key = 'gh:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  if (cache.get(key) === '1') return true;
  const r = UrlFetchApp.fetch('https://api.github.com/repos/' + REPO, {headers: {Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10'}, muteHttpExceptions: true});
  let ok = false; try { const p = r.getResponseCode() === 200 && JSON.parse(r.getContentText()).permissions; ok = !!(p && (p.push || p.maintain || p.admin)); } catch (e) {}
  if (ok) cache.put(key, '1', 600);
  return ok;
}

// Rights (docs/SECURITY.md "Rights and the Audit tab"; docs/decisions/2026-11-19-groups-carry-rights.md): enforced here
// by one can_() check and an audit log, never by the page. Two sources, and an account's rights are their union:
// - the groups (Player groups below): a group carries an instance's rights (RIGHTS, each at the instance's scope), and a
//   member has them while the membership's code hash is the account's. Only the grant right changes a group's rights or
//   the members of a group that carries rights;
// - the admin list: the platform admin's accounts, kept apart from the groups (Admin is the one role across instances),
//   as the admin rows of the Roles tab (Account, Role 'admin', Scope 'platform', Since, Code hash), changed only by
//   roleGrant / roleRevoke, each audited. An admin holds the platform and grant at every scope (he may give himself an
//   instance's rights), never an instance's players or content without a group that carries them.
// The Roles tab's other rows are the record of the roles before the groups (the rights migration below), read by nothing.
// Every rights change goes through one write, rightsWrite_, with its Audit rows, and never leaves an instance without an
// admin or a manager (its guard). A delete, a merge (its from) or an archive drops an account's rights (rightsWrite_
// removed; rule D7), never moves them. The player's rights are every account's and are not stored. Scopes: 'platform',
// 'instance:<id>' (this sheet serves one instance, INSTANCE_), and 'subject:<id>', one subject of the instance
// (scopeOf_).
// The admin token (isAdmin_: a GitHub token that can push to the repository) is the platform admin and passes every
// right: whoever can push to main can change this script. Every privileged endpoint is reached with the token only for
// now (caller_), a live game's start with the trainer's account (lvTrainer_).
const INSTANCE_ = 'imr', INST_SCOPE_ = 'instance:' + INSTANCE_;
const ROLES = {TAB: 'Roles', HEAD: ['Account', 'Role', 'Scope', 'Since', 'Code hash'], SEED: 'ROLES_SEED',
  // Each role of the Roles tab, the scope kind it was granted at and the rights it gave there. Only admin is still
  // granted; the others are what the rights migration turns into groups.
  DEF: {
    admin: {at: 'platform', rights: ['platform', 'grant']},  // the code, the base database, creating instances
    owner: {at: 'instance', rights: ['players', 'settings', 'grant']},  // the instance's players, settings and rights
    editor: {at: 'instance', rights: ['content']},  // every right on the instance's content, no code, no players' data
    trainer: {at: 'instance', rights: ['cohorts', 'live']}  // hosts a live game (lvStart_); cohorts: roles step 2's
  },
  // The group each instance role became (the rights migration; its id is 'r:' and the role).
  GROUP: {owner: 'Managers', editor: 'Curators', trainer: 'Trainers'},
  // Pierre's: the admin list, and the Managers and Curators groups of the IMR instance. Given once to the admin's account
  // (ADMIN_ACCT, the account the admin page is signed in to with the token: rolesSeed_).
  SEEDS: ['owner', 'editor']};
// The rights a group may carry, and their scopes (docs/decisions/2026-11-21-groups-by-scope.md, revised by
// docs/decisions/2026-11-26-roles-groups-assignments.md): every right at the instance (INST_SCOPE_), and the rights of
// RIGHTS_SUBJ (the Curators' and the Trainers') also at subjects of it ('subject:<id>', a CORE_.SUBJECTS id). A group's
// rights share one scope: the whole instance, or a list of subjects (groupScope_).
const RIGHTS = ['players', 'settings', 'grant', 'content', 'live', 'cohorts'], RIGHTS_SUBJ = ['content', 'live', 'cohorts'];
// A role's definition, own entries only: a role named like Object.prototype's members (constructor, __proto__) is none.
const roleDef_ = role => (Object.prototype.hasOwnProperty.call(ROLES.DEF, String(role)) ? ROLES.DEF[String(role)] : null);
// The one role still granted in the Roles tab: the platform admin, at the platform.
const scopeOk_ = (role, scope) => role === 'admin' && scope === 'platform';
// A code hash as a cell holds it (a leading apostrophe, the text mark safe_ adds to a hash that starts with + or -, is
// no part of it).
const hcell_ = x => String(x == null ? '' : x).replace(/^'/, '');
// The rows the Roles tab holds, as {name (lower case), role, scope, h, at (Since, ms)}.
function grants_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ROLES.TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, ROLES.HEAD.length).getValues().filter(r => r[0])
    .map(r => ({name: lc_(r[0]), role: String(r[1]), scope: String(r[2]), h: hcell_(r[4]), at: new Date(r[3]).getTime() || 0}));
}
// The admin list.
const admins_ = () => grants_().filter(g => g.role === 'admin' && g.scope === 'platform');
// A scope a right may be asked or held at: the instance's, or 'subject:' and the exact id of one of its subjects; ''
// for anything else (nothing is defaulted or guessed).
const scopeOf_ = x => { const s = String(x == null ? '' : x); return s === INST_SCOPE_ || /^subject:[a-z0-9]+$/.test(s) && CORE_.SUBJECTS.some(S => 'subject:' + S.id === s) ? s : ''; };
// One "right@scope" entry: [right, scope] when it is one of RIGHTS at a scope it may take, else null (an unknown right,
// a scope missing, unknown or malformed, a second '@', a subject's scope for a right of the instance only).
function rightParse_(e){
  const p = String(e == null ? '' : e).split('@');
  if (p.length !== 2 || RIGHTS.indexOf(p[0]) < 0 || !scopeOf_(p[1])) return null;
  return p[1] === INST_SCOPE_ || RIGHTS_SUBJ.indexOf(p[0]) >= 0 ? p : null;
}
const rightsSplit_ = x => String(x == null ? '' : x).split(/[\s,]+/).filter(Boolean);
// A group's rights as its Rights cell holds them ("right@scope" entries, comma separated): the entries rightParse_
// takes, each once, in RIGHTS order, the instance's scope first. Any other entry gives nothing (rightsBad_ names them).
function rightsOf_(x){
  const seen = Object.create(null), out = [];
  rightsSplit_(x).forEach(e => { const r = rightParse_(e); if (r && !seen[e]) { seen[e] = 1; out.push(r); } });
  const at = s => (s === INST_SCOPE_ ? '' : s);
  return out.sort((a, b) => RIGHTS.indexOf(a[0]) - RIGHTS.indexOf(b[0]) || (at(a[1]) < at(b[1]) ? -1 : at(a[1]) > at(b[1]) ? 1 : 0)).map(r => r.join('@'));
}
const rightsBad_ = x => rightsSplit_(x).filter(e => !rightParse_(e));
// The one scope of a group's rights (decision 2 of docs/decisions/2026-11-26-roles-groups-assignments.md: the whole
// instance, its future subjects included, or a list of subjects): '' for none, INST_SCOPE_, or its subjects' scopes in
// SUBJECTS order, comma separated, when each of its rights is held at each of them; null for any other list (the
// instance and a subject mixed, or rights at different subjects).
function groupScope_(L){
  const R = [], S = [];
  L.forEach(e => { const p = String(e).split('@'); if (R.indexOf(p[0]) < 0) R.push(p[0]); if (S.indexOf(p[1]) < 0) S.push(p[1]); });
  if (!S.length) return '';
  if (S.indexOf(INST_SCOPE_) >= 0) return S.length === 1 ? INST_SCOPE_ : null;
  if (!R.every(r => S.every(s => L.indexOf(r + '@' + s) >= 0))) return null;
  return CORE_.SUBJECTS.map(x => 'subject:' + x.id).filter(s => S.indexOf(s) >= 0).join(',');
}
// May who use the grant right at every scope of these rights (the instance's when there are none)? The instance's grant
// reaches its subjects.
const grantAt_ = (who, L) => (L.length ? L.map(e => e.split('@')[1]) : [INST_SCOPE_]).every(sc => can_(who, 'grant', sc));
// The rights a request sends (an array of "right@scope" strings): the same list, or null when any entry is not one.
const rightsIn_ = a => (Array.isArray(a) && a.length <= 20 && a.every(e => typeof e === 'string' && rightParse_(e) !== null) ? rightsOf_(a.join(',')) : null);
// can_(who, right, scope): may this caller use this right in this scope? who: {token: true, id} (the admin token), or
// {name, h, id} (an account whose code was checked by the caller), or null (nobody: refused). An account: a live one
// whose code hash is h, then the admin list's rights and the union of the rights of the groups it is in under that hash.
// A right held at the instance holds at each of its subjects; one held at a subject holds there only, never at the
// instance nor at another subject. A scope scopeOf_ does not know gives nothing.
function can_(who, right, scope){
  if (!who) return false;
  if (who.token) return true;
  const k = lc_(who.name), h = String(who.h || '');
  if (!k || !h) return false;
  const ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), r = ra ? find_(ra, who.name) : 0, row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null;
  if (!row || archived_(row) || String(row[6]) !== h) return false;
  if ((right === 'grant' || right === 'platform' && scope === 'platform') && admins_().some(a => a.name === k && a.h === h)) return true;
  if (RIGHTS.indexOf(right) < 0 || !scopeOf_(scope)) return false;
  const gs = groupState_(), want = [right + '@' + scope, right + '@' + INST_SCOPE_], mine = Object.create(null);
  gs.rows.forEach(r => { if (lc_(r[1]) === k && r[2] === h) mine[r[0]] = 1; });
  return gs.defs.some(d => mine[d.id] && d.rights.some(e => want.indexOf(e) >= 0));
}
// The caller of a privileged endpoint: today the admin token only (its id in the Audit tab: tokId_, never the token).
const tokId_ = t => 'gh:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, anonSalt_() + '|tok|' + t)).slice(0, 8);
function caller_(token){
  const t = String(token || '');
  return isAdmin_(t) ? {token: true, id: tokId_(t)} : null;
}
// The Audit tab: one row per privileged action: Time, Admin id (the caller's: an account's audit id auid_, or the
// token's tokId_; never a name), Action (a fixed word of the code, with a role and "(self)" for a grant), Scope, Result
// ('ok' or the error answered), Target id (the audit id of the account it is about, or a group's id; never a name; blank
// when none), Before and After (v240, Pierre 2026-11-26: «ok» to Before/After as columns): a rights change's value
// before and after it (rightsWrite_: an account's rights, a group's rights; a guard's stop its seat counts), blank on
// any other row and on every row written before. Every change is written; a read is not (the admin page reads every
// minute: Players › Activity's readLive writes nothing); a refusal is written at most AUDIT.DENY times every 6 hours
// (over_; anyone can send one). Nothing reads it in normal operation: it outlives the accounts it names by id only (rule
// D7). Its columns are positional: the readers below read Action to Target id (3 to 6) by position.
const AUDIT = {TAB: 'Audit', HEAD: ['Time', 'Admin id', 'Action', 'Scope', 'Result', 'Target id', 'Before', 'After'], DENY: 20, CELL: 1000, WAIT: 5000};
// The Audit tab, its header widened to Before and After once (a tab made before them keeps every row as it is).
const auditTab_ = () => headUp_(sheet_(AUDIT.TAB, AUDIT.HEAD), AUDIT.HEAD);
// One Audit row as the tab holds it (before and after: '' when none), each cell plain text, Before and After cut to
// AUDIT.CELL characters.
const auditRow_ = (id, action, scope, result, target, before, after) => [new Date(), safe_(id || ''), safe_(action), safe_(scope), safe_(result), safe_(target || ''),
  safe_(String(before == null ? '' : before).slice(0, AUDIT.CELL)), safe_(String(after == null ? '' : after).slice(0, AUDIT.CELL))];
// One Audit row: true once written. A row that could not be written is a line in the Deploy log (roleLog_), never
// silent and never thrown to the request. Every Audit write is under the script lock: rightsWrite_ places its rows
// after the tab's last one and writes them in one setValues (its caller holds the lock), and an append by another
// request in between would be overwritten. audit_ is for a caller that does not hold the lock (a refusal, gate_; a
// live game; users_ and analyses_ after their change): it takes it for that one append, at most AUDIT.WAIT ms (a
// refusal's row is capped at AUDIT.DENY every 6 hours, so refusals never hold up the players' saves). auditHeld_ is
// for a caller that holds it (rightsWrite_'s stops, roles_).
function audit_(id, action, scope, result, target, before, after){
  let l = null;
  try { l = lock_(AUDIT.WAIT); }
  catch (e) { roleLog_('Audit row not written (' + action + ', ' + scope + ', ' + result + '): the script lock is busy'); return false; }
  try { return auditHeld_(id, action, scope, result, target, before, after); } finally { l.releaseLock(); }
}
function auditHeld_(id, action, scope, result, target, before, after){
  try { auditTab_().appendRow(auditRow_(id, action, scope, result, target, before, after)); return true; }
  catch (e) { roleLog_('Audit row not written (' + action + ', ' + scope + ', ' + result + '): ' + errText_(e)); return false; }
}
// The audit id of an account (decision 7 of docs/decisions/2026-11-26-roles-groups-assignments.md, Astra's first risk):
// opaque, one per account lifetime, never derived from its name. It is a keyed hash of the account's generation
// (_acct, made with the account, kept by every save and a merge's kept name; a name taken again after a delete or an
// archive is another generation), so two people who held the same name in turn never share one. An account saved
// before generations existed has none yet: its code hash stands in until its next save (a code change then gives
// it another id). '' for a name with no account. aid_ (the name's anonymous id) stays the id of a player's answers and
// of the Audit rows written before.
function auid_(name){
  const ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), r = ra && name ? find_(ra, String(name)) : 0;
  if (!r) return '';
  const row = ra.getRange(r, 1, 1, HEAD.length).getValues()[0];
  let g = '';
  try { const d = JSON.parse(readData_(String(row[0]), String(row[7] || '')).json || '{}'); g = d && typeof d._acct === 'string' ? d._acct : ''; } catch (e) {}
  return 'u:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, anonSalt_() + '|audit|' + (g || '~' + hcell_(row[6])))).replace(/[+/=]/g, '').slice(0, 10);
}
// A roles or Audit failure in the Deploy log, the same line at most once an hour; it never fails the request.
function roleLog_(what){
  try {
    const c = CacheService.getScriptCache(), ck = 'rolelog:' + CORE_.dataSum({w: what});
    if (c.get(ck)) return;
    c.put(ck, '1', 3600);
    sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), safe_(('Roles: ' + what).slice(0, 500))]);
  } catch (e) {}
}
// The Audit tab's Action, Scope, Result and Target id (columns 3 to 6, by position), [] when it has no row.
function auditCols_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(AUDIT.TAB);
  return sh && sh.getLastRow() >= 2 ? sh.getRange(2, 3, sh.getLastRow() - 1, 4).getValues() : [];
}
// Is a Target id cell one of these ids (an account's audit id auid_, and its anonymous id aid_: the rows written before
// audit ids)?
const idIn_ = (cell, ids) => ids.indexOf(String(cell).replace(/^'/, '')) >= 0;
// Does the grant (role, scope) of the account with these ids have its Audit row? The last 'ok' grant or revoke of that
// role and scope for those ids is a grant. A grant held without one was written by a try stopped before its row, which
// could not take the grant back (rightsWrite_ writes the row then).
function grantAudited_(role, scope, ids){
  const v = auditCols_();
  for (let i = v.length - 1; i >= 0; i--) {
    const m = /^(grant|revoke) (\S+)/.exec(String(v[i][0]));
    if (m && m[2] === role && String(v[i][1]) === scope && String(v[i][2]) === 'ok' && idIn_(v[i][3], ids)) return m[1] === 'grant';
  }
  return false;
}
// The same for the memberships of groups that carry rights: group id -> 1 for each group whose last 'ok' join or leave
// for those ids is a join (no prototype).
function joinsAudited_(ids){
  const out = Object.create(null);
  auditCols_().forEach(v => {  // Action, Scope, Result, Target id
    const m = /^(join|leave) (\S+)/.exec(String(v[0]));
    if (m && String(v[2]) === 'ok' && idIn_(v[3], ids)) { if (m[1] === 'join') out[m[2]] = 1; else delete out[m[2]]; }
  });
  return out;
}
const joinAudited_ = (gid, ids) => !!joinsAudited_(ids)[gid];
// The same for a group's rights: the rights of this group id as its Audit rows give them, in the fixed order. Its last
// 'ok' 'rights <group id>' row gives them all (its After; '-' for none); a 'right+' or 'right-' row after it (the rows
// written before Before and After, one per right) adds or takes one. A right with no row is the group's when it is a
// role group's (r:<role>, made with its role's rights without rows: the rights migration, rightsGroup_) and in that
// role's rights. A right the group holds without its row was saved by a try stopped before its row (rightsWrite_ writes
// the row then).
function rightsAudited_(gid){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(AUDIT.TAB), last = Object.create(null);
  const r = /^r:(.+)$/.exec(gid), role = r && Object.prototype.hasOwnProperty.call(ROLES.GROUP, r[1]) && roleDef_(r[1]) ? r[1] : '';
  let base = role ? rightsDef_([], role, 0).rights : [];
  // Action, Scope, Result, Target id, and Before and After once the tab has them (a tab of six columns has no such row)
  if (sh && sh.getLastRow() >= 2) sh.getRange(2, 3, sh.getLastRow() - 1, Math.max(4, Math.min(6, sh.getLastColumn() - 2))).getValues().forEach(v => {
    if (String(v[2]) !== 'ok' || String(v[3]).replace(/^'/, '') !== gid) return;
    const m = /^right([+-]) (\S+)$/.exec(String(v[0]));
    if (m) last[m[2]] = m[1];
    else if (String(v[0]) === 'rights ' + gid) { base = rightsOf_(String(v[5]) === '-' ? '' : v[5]); Object.keys(last).forEach(k => delete last[k]); }
  });
  return rightsOf_(base.filter(e => last[e] !== '-').concat(Object.keys(last).filter(e => last[e] === '+')).join(','));
}
const auditOf_ = out => (out && out.ok ? 'ok' : String(out && out.error || 'error'));
// The one gate of every privileged endpoint: the caller if can_ lets them use this right in this scope, else null, the
// refusal audited (capped). Not under the script lock: a flood of refusals never holds up the players' saves.
function gate_(token, right, action, scope){
  const who = caller_(token), sc = scope || INST_SCOPE_;
  if (can_(who, right, sc)) return who;
  if (!over_('auditdeny', AUDIT.DENY)) audit_(who ? who.id : '', action, sc, 'denied', '');
  return null;
}
// The two seats every instance keeps (decision 4 of docs/decisions/2026-11-26-roles-groups-assignments.md, Pierre
// 2026-11-26: the hard minimum is 1 + 1): an admin (the admin list, at the platform) and a manager (at the instance).
// The full bundle a manager holds at the instance (decision 3: a manager counts only with players, settings and grant;
// the admin list's grant counts).
const MGR_ = ['players', 'settings', 'grant'].map(r => r + '@' + INST_SCOPE_);
// The rights state the guard and the Audit's Before and After read (rightsWrite_), under the script lock: the live
// accounts (lower-case name -> {name, h}), the admin list ({k, h}), every group ({id, rights}) and every membership
// ({g, k, h}).
function rightsState_(){
  const live = Object.create(null), gs = groupState_(), G = grants_();
  liveRows_().forEach(r => { live[lc_(r[0])] = {name: String(r[0]), h: String(r[6])}; });
  return {live: live,
    admins: G.filter(g => scopeOk_(g.role, g.scope)).map(g => ({k: g.name, h: g.h})),
    defs: gs.defs.map(d => ({id: d.id, rights: d.rights.slice()})),
    mem: gs.rows.map(r => ({g: r[0], k: lc_(r[1]), h: r[2]}))};
}
// An account's rights in a state: its memberships under its code hash give their groups' rights, its place on the admin
// list 'admin@platform'. rightsOf_'s order; none for an account that is not live.
function effOf_(st, k){
  const L = st.live[k];
  if (!L) return [];
  const mine = Object.create(null);
  st.mem.forEach(m => { if (m.k === k && m.h === L.h) mine[m.g] = 1; });
  const out = rightsOf_(st.defs.filter(d => mine[d.id]).map(d => d.rights.join(',')).join(','));
  return st.admins.some(a => a.k === k && a.h === L.h) ? out.concat(['admin@platform']) : out;
}
const effText_ = L => L.join(',') || '-';
// The seats' holders in a state, counted by effect (the 2026-11-26 studies, §3 and §5): admins, live accounts on the
// admin list under their code; managers, live accounts holding MGR_. Never the token: it is the way back, not a holder.
function seatsOf_(st){
  const n = {admin: 0, manager: 0};
  Object.keys(st.live).forEach(k => {
    const e = effOf_(st, k), a = e.indexOf('admin@platform') >= 0;
    if (a) n.admin++;
    if (MGR_.every(x => e.indexOf(x) >= 0 || a && x === MGR_[2])) n.manager++;
  });
  return n;
}
// One step of a rights change applied to a state (a copy: rightsWrite_ simulates the whole change before it writes).
function stepApply_(st, x){
  const k = lc_(x.name);
  if (x.t === 'admin') { st.admins = st.admins.filter(a => a.k !== k); if (x.on) st.admins.push({k: k, h: String(x.h)}); }
  else if (x.t === 'mem') { st.mem = st.mem.filter(m => !(m.g === x.g && m.k === k)); if (x.on) st.mem.push({g: x.g, k: k, h: String(x.h)}); }
  else if (x.t === 'grp') { const d = st.defs.find(d => d.id === x.g); if (d) d.rights = x.to.slice(); else st.defs.push({id: x.g, rights: x.to.slice()}); }
  return st;
}
const stateCopy_ = st => ({live: st.live, admins: st.admins.slice(), defs: st.defs.map(d => ({id: d.id, rights: d.rights.slice()})), mem: st.mem.slice()});
// What a confirmation is bound to: the rights state, its accounts' code hashes included (any change to a right, a
// membership or a holder's code gives another key).
function stateKey_(st){
  const ks = Object.create(null);
  st.admins.concat(st.mem).forEach(x => (ks[x.k] = 1));
  return JSON.stringify([st.admins, st.defs, st.mem, Object.keys(ks).sort().map(k => [k, st.live[k] ? st.live[k].h : ''])]);
}
// A confirmation bound to the exact state previewed (decision 7, Astra's third risk): a keyed hash of the caller, the
// request (what), the script's version, the rights state (stateKey_) and its expiry, CONFIRM_MS after the preview.
// confirmOk_ answers '' for a confirmation that still matches, else a new one for the request to be sent again with:
// anything changed since (a right, a member, a code, the version), or expired, asks for a new preview. Under the script
// lock (the caller holds it).
const CONFIRM_MS = 5 * 60e3;
const confirmSig_ = (who, what, exp) => exp + '.' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
  anonSalt_() + '|confirm|' + who.id + '|' + what + '|' + VERSION + '|' + exp + '|' + stateKey_(rightsState_()))).replace(/[+/=]/g, '').slice(0, 24);
function confirmOk_(tok, who, what){
  const m = /^(\d{13})\.[A-Za-z0-9]{24}$/.exec(String(tok || '')), now = Date.now();
  if (m && Number(m[1]) >= now && Number(m[1]) <= now + CONFIRM_MS && confirmSig_(who, what, m[1]) === String(tok)) return '';
  return confirmSig_(who, what, String(now + CONFIRM_MS));
}
// The successor a removal names (p.heir: an account's name) to take, in the same write, the seat it would empty
// (decision 4: a handover, never an empty seat), once p.confirm is the confirmation of this request (what) and of the
// state previewed (confirmOk_). Returns null (none named), {name, h}, or the answer: {ok: false, error: 'user' |
// 'archived'} or {ok: false, error: 'confirm', confirm, heir: its audit id} (send it again with that confirm). Under the
// script lock (the caller holds it).
function heirOf_(p, who, what){
  if (p.heir === undefined) return null;
  const ra = sheet_('RAs', HEAD), n = String(p.heir || '').trim().slice(0, 40), r = n ? find_(ra, n) : 0, row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null;
  if (!row) return {ok: false, error: 'user'};
  if (archived_(row)) return {ok: false, error: 'archived'};
  // Bound to the successor's account, not its name only (acctKey_), so a name archived or deleted and taken again since
  // the preview, or a code changed, asks for a new confirmation.
  const tok = confirmOk_(p.confirm, who, what + ' heir ' + acctKey_(row));
  return tok ? {ok: false, error: 'confirm', confirm: tok, heir: auid_(String(row[0]))} : {name: String(row[0]), h: String(row[6])};
}
// An account as a confirmation names it (heirOf_'s what): its name, its audit id (one per account lifetime) and its
// code hash, from its RAs row.
const acctKey_ = row => lc_(row[0]) + ' ' + auid_(String(row[0])) + ' ' + hcell_(row[6]);
// An answer thrown out of the script lock (rightsWrite_'s stops): doPost answers it as it is (fail_).
const answerErr_ = (o, what) => { const e = new Error(what); e.answer = o; return e; };
// The one write of every rights change (docs/decisions/2026-11-21-groups-by-scope.md, revised by
// docs/decisions/2026-11-26-roles-groups-assignments.md): the only code that writes the admin list (the Roles tab), a
// group's Rights cell (the Group settings tab) and the memberships of the groups that carry rights (the
// Groups tab) (tests/rightswrite.test.js checks every write). Under the script lock (the caller holds it).
// - One write (decision 2): the change is simulated first (stepApply_), then written, then its Audit rows in one write
//   of the tab; when those rows cannot be written, the change is taken back and the request answers an error: no change
//   stays without its rows. A try stopped between the two (the script killed) leaves a change without its row: the
//   retry finds it (grantAudited_, joinsAudited_, rightsAudited_) and writes that row 'ok'. The rows go after the
//   tab's last row in one setValues; every other Audit write takes the same script lock (audit_), so none comes in
//   between to be overwritten.
// - Its rows say who (by: the caller's id, 'script' for the migration), what (Action), when (Time), at which scope
//   (Scope: the right's, a group's for a membership), about whom (Target id: an account's audit id auid_, or a group's
//   id) and, in Before and After, the account's rights (effOf_: every right it holds, '-' for none) or the group's.
//   An account's last such row tells what it could do from then ('grant', 'revoke', 'join', 'leave' and 'rights (via
//   <group id>)' rows, Result 'ok'; never a stop row).
// - The guard (decision 4): a change that would take a seat (seatsOf_: admins, managers) from one holder or more to
//   none stops, nothing written but its row (Result 'last', Before and After the counts), and answers {ok: false,
//   error: 'last', seat: 'admin' | 'manager' | 'admin,manager'}. op.heir {name, h} (heirOf_) hands the seat over in the
//   same write: the heir is put on the admin list (the admin's seat), or in one group holding all of MGR_ (the
//   manager's; the instance's Managers r:owner first), first ('(handover)'), then the change is made; error 'heir' when
//   that would still leave the seat empty (no such group, or the heir is the account removed). A player's own delete
//   (op.own) is never stopped (Pierre, 2026-11-30, Q-b): the seat stays empty, a row 'seat <seat> empty (self)'
//   (Result 'vacant'), a Deploy log line and an Alerts line say so, and the token fills it. (Standbys were cut under
//   rule W27, 2026-11-30; a later PR may bring them with the Roles page.)
// op, one of:
// - {admin: true | false, name, h, self, why}: the account on (bound to the code hash h) or off the admin list
//   ('grant admin', 'revoke admin', at the platform);
// - {join: group id, name, h, self, why, at}: a member of a group that carries rights, bound to the code hash h
//   ('join <group id>'; at: its Added, now by default). A member whose code changed since is bound to h;
// - {leave: group id, name, self, why}: out of that group ('leave <group id>');
// - {rights: group id, to: ["right@scope"]}: the group's rights (rightsIn_'s list, one scope: groupScope_): the row
//   'rights <group id>' (Before and After its rights: the mark rightsAudited_ reads; a role group's rights from the
//   migration count without one), then 'rights (via <group id>)' for each member whose rights change;
// - {removed: name, own}: an account removed from normal operation (deleteAccount_, a merge's from, an archive; rule
//   D7): its memberships of the groups that carry rights ('leave … (account removed)'), its place on the admin list
//   ('revoke admin (account removed)') and its rows of the Roles tab's record (none: they give nothing)
//   go, never to another account. own: the player's own delete (selfDelete_).
// heir: {name, h} (heirOf_), on any change that can empty a seat.
// why: '(self)' for the caller's own account (self), '(migration)', '(account removed)'. Returns the Result ('ok',
// 'held' or 'none': nothing to change), or for removed the ids of the groups it left.
function rightsWrite_(by, op){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), st0 = rightsState_(), idm = Object.create(null);
  // An account's ids: its audit id (Target id), and its anonymous id too for the rows written before audit ids.
  const ids = name => { const k = lc_(name); if (!idm[k]) idm[k] = [auid_(name), aid_(name)].filter(Boolean); return idm[k]; };
  const why = o => (o.self ? ' (self)' : '') + (o.why ? ' (' + o.why + ')' : '');
  // A group's scope as its rows say it: its rights' scope, each of them for a cell that mixes them, the instance's for
  // a group that carries none.
  const scopeIn = L => L.map(e => e.split('@')[1]).filter((s, i, a) => a.indexOf(s) === i).join(',') || INST_SCOPE_;
  const rightsOfG = (st, g) => { const d = st.defs.find(d => d.id === g); return d ? d.rights : []; };
  const steps = [];
  let removedFrom = null;
  if (op.admin !== undefined) steps.push({t: 'admin', on: !!op.admin, name: String(op.name), h: op.h, act: (op.admin ? 'grant' : 'revoke') + ' admin' + why(op)});
  else if (op.join !== undefined) {
    const gid = String(op.join);
    if (!rightsOfG(st0, gid).length) throw new Error('join ' + gid + ': not a group that carries rights');
    steps.push({t: 'mem', on: true, g: gid, name: String(op.name), h: op.h, at: op.at, mig: op.why === 'migration', act: 'join ' + gid + why(op)});
  } else if (op.leave !== undefined) steps.push({t: 'mem', on: false, g: String(op.leave), name: String(op.name), act: 'leave ' + String(op.leave) + why(op)});
  else if (op.rights !== undefined) {
    const gid = String(op.rights);
    if (!gdefRows_().some(x => String(x[0]) === gid)) throw new Error('rights ' + gid + ': no such group');
    if (!Array.isArray(op.to) || op.to.some(e => !rightParse_(e)) || groupScope_(rightsOf_(op.to.join(','))) === null) throw new Error('rights ' + gid + ': not one scope of known rights');
    steps.push({t: 'grp', g: gid, to: rightsOf_(op.to.join(',')), act: 'rights ' + gid});
  } else if (op.removed !== undefined) {
    const name = String(op.removed), k = lc_(name), I = ids(name), o = {name: name, why: 'account removed'}, R = Object.create(null);
    st0.defs.forEach(d => { if (d.rights.length) R[d.id] = 1; });
    // Its memberships, and those a try stopped before their row already took away.
    removedFrom = [];
    st0.mem.forEach(m => { if (R[m.g] && m.k === k && removedFrom.indexOf(m.g) < 0) removedFrom.push(m.g); });
    Object.keys(joinsAudited_(I)).forEach(g => { if (removedFrom.indexOf(g) < 0) removedFrom.push(g); });
    removedFrom.forEach(g => steps.push({t: 'mem', on: false, g: g, name: name, act: 'leave ' + g + why(o)}));
    if (st0.admins.some(a => a.k === k) || grantAudited_('admin', 'platform', I)) steps.push({t: 'admin', on: false, name: name, act: 'revoke admin' + why(o)});
    steps.push({t: 'record', name: name, act: 'remove' + why(o)});  // the record of its roles before the groups
  } else throw new Error('rightsWrite_: no such change');
  const main = steps.slice();

  // The guard: the whole change simulated; a seat it would empty is handed over, or the change stops.
  const sim = () => steps.reduce(stepApply_, stateCopy_(st0)), s0 = seatsOf_(st0);
  const lost = s1 => Object.keys(s0).filter(x => s0[x] > 0 && s1[x] === 0);
  let L = lost(seatsOf_(sim()));
  const gone = op.removed !== undefined ? lc_(op.removed) : '';
  // The heir (an admin's handover; never the account removed, whose cleanup would take the seat away again): the admin
  // list for the admin's seat, one group holding all of MGR_ for the manager's (r:owner first); otherwise 'heir'.
  const to = op.heir && !op.own && lc_(op.heir.name) !== gone ? op.heir : null;
  if (L.length && to) {
    const pre = [], after = sim();
    L.forEach(seat => {
      if (seat === 'admin') return pre.push({t: 'admin', on: true, name: to.name, h: to.h, act: 'grant admin (handover)'});
      const d = after.defs.filter(d => MGR_.every(x => d.rights.indexOf(x) >= 0)).sort((a, b) => (b.id === 'r:owner') - (a.id === 'r:owner'))[0];
      if (d) pre.push({t: 'mem', on: true, g: d.id, name: to.name, h: to.h, act: 'join ' + d.id + ' (handover)'});
    });
    steps.unshift.apply(steps, pre);  // the successor first: the seat is never empty
    L = lost(seatsOf_(sim()));
  }
  const first = main[0], tgt = first.g && first.t === 'grp' ? first.g : first.name ? ids(first.name)[0] || '' : '';
  const counts = (n, xs) => xs.map(x => x + 's ' + (n ? s0[x] : 0)).join(', ');
  if (L.length && !op.own) {
    const act = op.removed !== undefined ? 'remove' + why({why: 'account removed'}) : first.act;
    auditHeld_(by, act, L.indexOf('manager') >= 0 ? INST_SCOPE_ : 'platform', op.heir ? 'heir' : 'last', tgt, counts(1, L), counts(0, L));
    throw answerErr_({ok: false, error: op.heir ? 'heir' : 'last', seat: L.join(',')}, (op.heir ? 'heir' : 'last') + ' ' + L.join(','));
  }

  // The writes, each with what takes it back; then the rows, in one write of the Audit tab.
  const undo = [], rows = [];
  const tab = n => (n === ROLES.TAB ? sheet_(ROLES.TAB, ROLES.HEAD) : n === GROUPS.TAB ? groupsTab_() : gdefTab_());
  const W = {[ROLES.TAB]: ROLES.HEAD.length, [GROUPS.TAB]: GROUPS.HEAD.length, [GDEF.TAB]: GDEF.HEAD.length};
  const plain = v => (typeof v === 'string' ? safe_(v) : v);
  // The row of tab n that key(row) names, from the bottom (0: none): rows move as others go, so a row is found by its key.
  const rowOf = (n, key, want) => { const sh = tab(n), v = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, W[n]).getValues() : [];
    for (let i = v.length - 1; i >= 0; i--) if (key(v[i]) === want) return i + 2; return 0; };
  // A row added or put back is appended (appendRow grows a full tab's grid; deleteRow shrinks it, so a range past the
  // last row could fall outside it).
  const add = (n, vals, key) => { tab(n).appendRow(vals);
    undo.push(() => { const r = rowOf(n, key, key(vals.map(x => (typeof x === 'string' ? x.replace(/^'/, '') : x)))); if (r) tab(n).deleteRow(r); }); };
  const drop = (n, r) => { const sh = tab(n), v = sh.getRange(r, 1, 1, W[n]).getValues()[0]; sh.deleteRow(r);
    undo.push(() => tab(n).appendRow(v.map(plain))); };
  const set = (n, key, want, c, val) => { const r = rowOf(n, key, want), sh = tab(n), old = sh.getRange(r, c).getValue(); sh.getRange(r, c).setValue(val);
    undo.push(() => { const r2 = rowOf(n, key, want); if (r2) tab(n).getRange(r2, c).setValue(plain(old)); }); };
  const rkey = v => lc_(v[0]) + '|' + String(v[1]) + '|' + String(v[2]) + '|' + hcell_(v[4]), gkey = v => String(v[0]) + '|' + lc_(v[1]);
  const row = (act, scope, out, target, b, a) => rows.push(auditRow_(by, act, scope, out, target, b, a));
  let cur = stateCopy_(st0), result = '';
  const exec = x => {
    const k = lc_(x.name), I = x.name ? ids(x.name) : [], b = effOf_(cur, k);
    let out = 'ok';
    if (x.t === 'record') {
      const sh = ss.getSheetByName(ROLES.TAB), v = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, ROLES.HEAD.length).getValues() : [];
      for (let i = v.length - 1; i >= 0; i--) if (lc_(v[i][0]) === k) drop(ROLES.TAB, i + 2);
      return '';
    }
    if (x.t === 'admin') {
      const role = 'admin', scope = 'platform';
      const sh = ss.getSheetByName(ROLES.TAB), v = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, ROLES.HEAD.length).getValues() : [];
      const mine = v.map((r, i) => [r, i + 2]).filter(([r]) => lc_(r[0]) === k && String(r[1]) === role && String(r[2]) === scope);
      if (x.on) {
        const held = mine.some(([r]) => hcell_(r[4]) === String(x.h));
        out = held && grantAudited_('admin', 'platform', I) ? 'held' : 'ok';
        if (!held) add(ROLES.TAB, [safe_(x.name), role, scope, new Date(), safe_(x.h)], rkey);
      } else {
        mine.reverse().forEach(([, r]) => drop(ROLES.TAB, r));
        out = mine.length || grantAudited_('admin', 'platform', I) ? 'ok' : 'none';
      }
      stepApply_(cur, x);
      row(x.act, scope, out, I[0] || '', effText_(b), effText_(effOf_(cur, k)));
      return out;
    }
    if (x.t === 'mem') {
      const scope = scopeIn(rightsOfG(cur, x.g)), G = groupRows_(), at = G.findIndex(r => String(r[0]) === x.g && lc_(r[1]) === k);
      if (x.on) {
        const held = at >= 0 && hcell_(G[at][3]) === String(x.h);
        out = held && joinAudited_(x.g, I) ? 'held' : 'ok';
        if (out === 'held' && x.mig) return out;  // a second try of the migration writes nothing more
        if (at >= 0 && !held) set(GROUPS.TAB, gkey, x.g + '|' + k, 4, safe_(x.h));
        else if (at < 0) add(GROUPS.TAB, [x.g, safe_(x.name), new Date(x.at || Date.now()), safe_(x.h)], gkey);
      } else {
        let n = 0;
        for (let i = G.length - 1; i >= 0; i--) if (String(G[i][0]) === x.g && lc_(G[i][1]) === k) { drop(GROUPS.TAB, i + 2); n++; }
        out = n || joinAudited_(x.g, I) ? 'ok' : 'none';
      }
      stepApply_(cur, x);
      row(x.act, scope, out, I[0] || '', effText_(b), effText_(effOf_(cur, k)));
      return out;
    }
    // A group's rights: its cell, then its row and its members' (a member's rights that do not change: no row).
    const G = gdefRows_(), gi = G.findIndex(r => String(r[0]) === x.g), cell = String(G[gi][6] == null ? '' : G[gi][6]), bad = rightsBad_(cell);
    if (cell !== x.to.join(', ')) set(GDEF.TAB, v => String(v[0]), x.g, 7, x.to.join(', '));
    if (bad.length) roleLog_('rights ' + x.g + ': entries that gave nothing dropped from its Rights cell: ' + bad.join(', ').slice(0, 200));
    // Before: the group's rights as its rows give them (a change saved without its rows by a try stopped half way is
    // written now, its members' rows with it).
    const base = rightsAudited_(x.g), was = stepApply_(stateCopy_(cur), {t: 'grp', g: x.g, to: base});
    cur = stepApply_(stateCopy_(cur), x);
    if (base.join(',') === x.to.join(',')) return 'held';
    row(x.act, scopeIn(x.to.length ? x.to : base), 'ok', x.g, effText_(base), effText_(x.to));
    const members = Object.keys(was.mem.filter(m => m.g === x.g).reduce((o, m) => ((o[m.k] = 1), o), Object.create(null)));
    members.forEach(m => {
      const b2 = effOf_(was, m), a2 = effOf_(cur, m);
      if (b2.join(',') !== a2.join(',')) row('rights (via ' + x.g + ')', scopeIn(x.to.length ? x.to : base), 'ok', ids(was.live[m] ? was.live[m].name : m)[0] || '', effText_(b2), effText_(a2));
    });
    return 'ok';
  };
  let stage = 'change';
  try {
    steps.forEach(x => { const out = exec(x); if (x === main[0]) result = out; });
    // A player's own delete that empties a seat: the seat stays empty, said by its rows.
    L.forEach(x => row('seat ' + x + ' empty (self)', x === 'admin' ? 'platform' : INST_SCOPE_, 'vacant', tgt, counts(1, [x]), counts(0, [x])));
    stage = 'rows';
    // Under the script lock (the caller holds it), as every other Audit write is (audit_): no other request appends
    // between the rows' place and their write.
    if (rows.length) {
      const sh = auditTab_(), at = sh.getLastRow() + 1, extra = at + rows.length - 1 - sh.getMaxRows();
      if (extra > 0) sh.insertRowsAfter(sh.getMaxRows(), extra);  // getRange can't reach past the grid
      sh.getRange(at, 1, rows.length, AUDIT.HEAD.length).setValues(rows);
    }
  } catch (e) {
    const what = stage === 'rows' ? 'its Audit rows were not written' : 'it could not be written';
    roleLog_('rights change taken back, ' + (stage === 'rows' ? 'its Audit rows not written' : 'not written') + ' (' + main[0].act + '): ' + errText_(e));
    undo.reverse().forEach(f => { try { f(); } catch (x) { roleLog_('rights change not taken back (' + main[0].act + '): ' + errText_(x)); } });
    throw new Error(main[0].act + ': ' + what + '; nothing changed');
  }
  // Once the change and its rows are written: a seat left empty is also a Deploy log line and a line of the Alerts tab
  // (Pierre, 2026-11-30 11:28: «on peut laisser passer en mettant plein d'alertes»), one per delete, naming nobody
  // (readAlerts_ serves it as it is; the Audit rows name the account by its audit id). Neither fails the request.
  if (L.length) {
    const line = 'the ' + L.join(' and ') + ' seat left empty by a player\'s own delete';
    roleLog_(line + ': only the admin token can fill it');
    try { sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), 'rights: ' + line + '; only the admin token can fill it']); } catch (e) {}
  }
  return removedFrom || result;
}
// Is this account row the caller's own? An account caller's own account, or, with the token, the admin's (ADMIN_ACCT).
const selfOf_ = (who, row) => !!row && (who.token ? row[6] === adminAcct_() : lc_(who.name) === lc_(row[0]) && who.h === row[6]);
// The group of an instance role (ROLES.GROUP), found or made with the role's rights (rightsWrite_, by: the caller's id).
// Under the script lock.
function rightsGroup_(role, by){
  const gs = groupState_(), id = 'r:' + role, cur = gs.defs.find(d => d.id === id);
  if (!cur) { const sh = gdefTab_(); gdefPut_(sh, sh.getLastRow() + 1, rightsDef_(gs.defs, role, Date.now())); }
  if (!cur || !cur.rights.length) rightsFill_(id, by);
  return id;
}
// A role group's rights count as audited without a row (rightsAudited_): one just made, or made by a try that failed
// before its Rights cell was written, is given them now; one whose rights were taken away (its right- rows) stays so.
const rightsFill_ = (id, by) => rightsWrite_(by, {rights: id, to: rightsAudited_(id)});
// The group an instance role becomes: its id 'r:' and the role, its name ROLES.GROUP's (followed by " (rights)" when a
// group of that name exists), no board, no beta, the role's rights at the instance.
function rightsDef_(defs, role, at){
  const n = ROLES.GROUP[role], taken = defs.some(d => lc_(d.n) === lc_(n));
  return {id: 'r:' + role, n: taken ? n + ' (rights)' : n, board: 0, beta: '', at: at, rights: rightsOf_(ROLES.DEF[role].rights.map(r => r + '@' + INST_SCOPE_).join(','))};
}
// Pierre's rights, given once to the admin's account the first time the admin page reads the answer log with the token,
// signed in to it (answers_, its code checked): his place on the admin list and in the instance's Managers and Curators
// groups (ROLES.SEEDS), each through rightsWrite_. A property marks it done, so a revoke, a leave or a delete is never
// silently undone, and no other account ever gets it this way. Audited as self-grants by the token.
// The property is set only once every grant and membership has its Audit row; a try that failed is finished by the next
// one, which writes 'ok' for what the failed try wrote without its row.
function rolesSeed_(name, h, who){
  const pr = PropertiesService.getScriptProperties();
  if (pr.getProperty(ROLES.SEED)) return false;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return false;  // busy: the admin page's next read tries again
  try {
    if (pr.getProperty(ROLES.SEED) || adminAcct_() !== String(h)) return false;
    const ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), r = ra ? find_(ra, name) : 0,
      row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null;
    if (!row || row[6] !== h || archived_(row)) return false;
    groupsNow_();  // groups-migration
    rightsNow_();  // rights-migration
    rightsWrite_(who.id, {admin: true, name: String(row[0]), h: h, self: true});
    ROLES.SEEDS.forEach(role => rightsWrite_(who.id, {join: rightsGroup_(role, who.id), name: String(row[0]), h: h, self: true}));
    pr.setProperty(ROLES.SEED, String(Date.now()));
    return true;
  } finally { lock.releaseLock(); }
}
// The admin list. POST {roles: 1, token} → {ok, grants: [{name, id, au, role, scope, since}]}: every admin account
// (the token sees names already; au: its audit id, the id the Audit tab names it by).
// POST {roleGrant: {account, role, scope}, token} → {ok, result: 'ok' | 'held'}; {roleRevoke: {…}, token} → {ok,
// result: 'ok' | 'none'}. role 'admin' at 'platform': the admin list. A revoke that would empty a seat answers 'last'
// (rightsWrite_); sent again with heir
// (the successor's name) it answers 'confirm' and its confirmation, then, with it, hands the seat over in the same write
// (heirOf_). Errors: token (the grant right at that scope), input (any other role or scope: an instance's rights are its
// groups'), user (no such account), archived, last, heir, confirm. Each goes through rightsWrite_, a self-grant marked
// "(self)": the account's own, or, with the token, the admin's account's (ADMIN_ACCT). No page sends them yet (the
// Roles page will).
const roleOk_ = (role, scope) => scopeOk_(role, scope);
function roles_(p){
  const g = p.roleGrant || p.roleRevoke, act = p.roleGrant ? 'grant' : 'revoke';
  if (!g) {
    if (!gate_(p.token, 'grant', 'roles')) return {ok: false, error: 'token'};
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ROLES.TAB), salt = anonSalt_();
    const rows = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().filter(r => r[0] && roleOk_(String(r[1]), String(r[2]))) : [];
    return {ok: true, grants: rows.map(r => ({name: String(r[0]), id: aid_(String(r[0]), salt), au: auid_(String(r[0])), role: String(r[1]), scope: String(r[2]), since: new Date(r[3]).getTime() || 0}))};
  }
  if (typeof g !== 'object') return {ok: false, error: 'input'};
  const role = String(g.role || ''), scope = String(g.scope || ''), name = String(g.account || '').trim().slice(0, 40);
  if (!roleOk_(role, scope) || !name) return {ok: false, error: 'input'};
  const who = gate_(p.token, 'grant', act + ' ' + role, scope);
  if (!who) return {ok: false, error: 'token'};
  const lock = lock_();
  try {
    const ra = sheet_('RAs', HEAD), r = find_(ra, name), row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null,
      self = selfOf_(who, row);
    const fail = e => (auditHeld_(who.id, act + ' ' + role + (self ? ' (self)' : ''), scope, e, auid_(name)), {ok: false, error: e});
    if (!row) return fail('user');
    if (archived_(row)) return fail('archived');
    const o = {name: String(row[0]), h: row[6], self: self};
    const heir = p.roleRevoke ? heirOf_(p, who, 'revoke admin ' + lc_(row[0])) : null;
    if (heir && heir.error) return heir;
    return {ok: true, result: rightsWrite_(who.id, Object.assign(o, {admin: !!p.roleGrant, heir: heir}))};
  } finally { lock.releaseLock(); }
}

// The live mode (docs/reviews/2026-11-18-live-mode-design.md): a trainer and a group of students answer the same photo
// questions at the same time, through this script, polled. Everything lives in
// the script cache, never in a sheet tab: the session (LV key lv:<code>, written by the trainer's calls only), the roster
// (lv:<code>:r, written by joins only, under the script lock) and one value per student (lv:<code>:p:<pid>, written by
// that student's calls only, which the app sends one at a time), so two writers never race on one value. A reveal and an
// answer also take the script lock, for a moment each (LV.LOCK at most): the reveal freezes every answer accepted before
// it, and an answer re-checks the phase under the lock, so none lands after a reveal that missed it.
// Each value is kept LV.TTL seconds from its last write (the cache's most: 6 hours); a session older than LV.MAX counts as
// ended.
// POST {lv: 'start', lname, lpin, s, t, n, lim} (the trainer's account in lname / lpin, never name / pin: an older
// script answers 'input' and never takes it for a progress save) → {ok, code, tk}; {lv: 'host', code, tk, act?, q?} →
// the trainer's view (lvHostView_); {lv: 'join', code, nick} → {ok, pid, pk, name}; {lv: 'poll', code, pid, pk, hx} →
// the student's view (lvView_; hx: how many revealed questions the page went through); {lv: 'answer', code, pid, pk, qi,
// c} → {ok}. Errors: input, role, pin, wait, archived, user, gone (no such session, or ended), phase, full, busy, lock.
const LV = {TTL: 21600, MAX: 6 * 3600e3, PLAYERS: 40, JOINS: 400, GRACE: 3000, QMAX: 30, LIM: [5, 120], BASE: 100, BONUS: 100, TOP: 5, LOCK: 5000};
const lvKey_ = (code, k) => 'lv:' + code + (k ? ':' + k : '');
const lvCode_ = x => (/^\d{6}$/.test(String(x || '')) ? String(x) : '');
const lvId_ = x => (/^[a-z0-9]{8,24}$/.test(String(x || '')) ? String(x) : '');
const lvRand_ = n => Utilities.getUuid().replace(/-/g, '').slice(0, n);
function lvGet_(k){ try { const v = CacheService.getScriptCache().get(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function lvPut_(k, o){ CacheService.getScriptCache().put(k, JSON.stringify(o), LV.TTL); }
// The session of a code, null when there is none or it is older than LV.MAX.
function lvSession_(code){ const S = code && lvGet_(lvKey_(code)); return S && Date.now() - S.at < LV.MAX ? S : null; }
// Plain text as shown: no control character or angle bracket, spaces folded, at most n characters (never written to a
// sheet). A nickname: 1 to 20 of them.
const lvText_ = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const lvNick_ = x => lvText_(x, 20);
// The points of an answer: a right one LV.BASE plus up to LV.BONUS for the time left (ms used of limMs), else 0.
function lvPoints_(ok, ms, limMs){
  if (!ok) return 0;
  const f = Math.max(0, Math.min(1, 1 - ms / limMs));
  return LV.BASE + Math.round(LV.BONUS * f);
}
// A question as the trainer's page sends it, filtered: {ph: [{f, u, v}] (1-3 photos: the file stem, the address to show,
// the view), ch: [[id, label]] (exactly 4, ids distinct), k: the right choice's index}; null when anything does not fit.
// An address is the site's img/, or https on a host name, with no quote, space, bracket or backslash.
const LV_U = /^(img\/|https:\/\/[A-Za-z0-9.-]+\/)[A-Za-z0-9_.\/%~+=&?:-]{1,400}$/, LV_F = /^[A-Za-z0-9_. -]{1,120}$/, LV_ID = /^[A-Za-z][A-Za-z0-9: -]{0,63}$/;
function lvQ_(q){
  if (!q || typeof q !== 'object' || !Array.isArray(q.ph) || !Array.isArray(q.ch)) return null;
  const ph = q.ph.slice(0, 3).map(p => (p && LV_F.test(String(p.f)) && LV_U.test(String(p.u)) ? {f: String(p.f), u: String(p.u), v: word_(p.v, /^[a-z]{1,12}$/, 12)} : null));
  // The choices' ids in the form the sheet keeps (core.js idIn), checked in it; lv_ gives them back in the asker's.
  const ch = q.ch.map(c => (Array.isArray(c) && LV_ID.test(String(CORE_.idIn(c[0]))) && !protoWord_(String(CORE_.idIn(c[0]))) ? [String(CORE_.idIn(c[0])), lvText_(c[1], 60)] : null));
  if (!ph.length || ph.some(p => !p) || ch.length !== 4 || ch.some(c => !c || !c[1]) || new Set(ch.map(c => c[0])).size !== 4) return null;
  if (!Number.isInteger(q.k) || q.k < 0 || q.k > 3) return null;
  return {ph: ph, ch: ch, k: q.k};
}
// The students' values of a session, {pid: record}, in roster order: [[pid, name, record or null]].
function lvPlayers_(code){
  const R = lvGet_(lvKey_(code, 'r')) || [];
  if (!R.length) return [];
  const got = CacheService.getScriptCache().getAll(R.map(r => lvKey_(code, 'p:' + r[0])));
  return R.map(r => { let o = null; try { o = JSON.parse(got[lvKey_(code, 'p:' + r[0])] || 'null'); } catch (e) {} return [r[0], r[1], o]; });
}
// Standings: [[name, points, right]] by points, then right answers, then the order of joining.
const lvStand_ = L => L.map((x, i) => [x[1], (x[2] && x[2].s) || 0, (x[2] && x[2].r) || 0, i]).sort((a, b) => b[1] - a[1] || b[2] - a[2] || a[3] - b[3]).map(x => x.slice(0, 3));
// The trainer's account checked (its code, not locked, not archived) and its right to host the game's subject (live at
// 'subject:<s>': a group's live at the instance or at that subject): {name, h, id} or {error}.
function lvTrainer_(p){
  const name = String(p.lname || '').trim().slice(0, 40), pin = String(p.lpin || '').trim();
  if (!name || !/^\d{4}$/.test(pin)) return {error: 'input'};
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), r = sh ? find_(sh, name) : 0;
  if (!r) return {error: 'user'};
  if (blocked_(name)) return {error: 'wait'};
  const row = sh.getRange(r, 1, 1, HEAD.length).getValues()[0], h = codeOf_(row, name, pin);  // the stored cell (codeOf_)
  if (!h) { failed_(name); return {error: 'pin'}; }
  if (archived_(row)) return {error: 'archived'};
  const who = {name: String(row[0]), h: h, id: auid_(String(row[0]))}, sc = scopeOf_('subject:' + String(p.s || '')) || INST_SCOPE_;
  if (!can_(who, 'live', sc)) {
    if (!over_('auditdeny', AUDIT.DENY)) audit_(who.id, 'live start', sc, 'denied', '');
    return {error: 'role'};
  }
  return who;
}
function lvStart_(p){
  const who = lvTrainer_(p);
  if (who.error) return {ok: false, error: who.error};
  const n = Math.round(Number(p.n)), lim = Math.round(Number(p.lim)), sid = String(p.s || '');
  // A subject open to every player only: one in beta for a group (open: 'group') is never hosted.
  if (!(n >= 1 && n <= LV.QMAX) || !(lim >= LV.LIM[0] && lim <= LV.LIM[1]) || !CORE_.SUBJECTS.some(S => S.id === sid && S.open !== 'group')) return {ok: false, error: 'input'};
  let code = '';
  for (let i = 0; i < 20 && !code; i++) { const c = String(100000 + Math.floor(Math.random() * 900000)); if (!lvGet_(lvKey_(c))) code = c; }
  if (!code) return {ok: false, error: 'busy'};
  // host: the trainer's account and code hash, so each later host action checks the right again (lvHost_); the cache
  // is the script's own, never sent.
  const S = {code: code, tk: lvRand_(18), at: Date.now(), s: sid, t: lvText_(p.t, 80),
    n: n, lim: lim, ph: 'lobby', qi: -1, q: null, op: 0, ends: 0, rev: null, hist: [], host: {name: who.name, h: who.h, id: who.id}};
  lvPut_(lvKey_(code), S);
  lvPut_(lvKey_(code, 'r'), []);
  audit_(who.id, 'live start', 'subject:' + sid, 'ok', '');
  return {ok: true, code: code, tk: S.tk};
}
// The trainer's action on session S (players L): 'q' opens the next question (q, lvQ_), 'rev' reveals it, 'end' ends.
// Returns an error word, or '' once S is changed.
function lvAct_(S, act, q, L, now){
  if (act === 'q') {
    if (S.ph !== 'lobby' && S.ph !== 'rev' || S.qi + 1 >= S.n) return 'phase';
    const Q = lvQ_(q);
    if (!Q) return 'input';
    Object.assign(S, {ph: 'q', qi: S.qi + 1, q: Q, op: now, ends: now + S.lim * 1000, rev: null});
    return '';
  }
  if (act === 'rev') {
    if (S.ph !== 'q') return 'phase';
    const d = [0, 0, 0, 0];
    L.forEach(x => { const a = x[2] && x[2].a && x[2].a[S.qi]; if (a) d[a[0]]++; });
    const tot = d.reduce((t, x) => t + x, 0);
    S.ph = 'rev';
    S.rev = {k: S.q.k, d: d, tot: tot, top: lvStand_(L).slice(0, LV.TOP)};
    // ids and fs (the choices' ids, the photos' stems): what a student's page logs an answer with (lvView_ past).
    S.hist = S.hist.concat([{qi: S.qi, t: S.q.ch[S.q.k][1], k: S.q.k, d: d, n: L.length, ch: S.q.ch.map(c => c[1]), f: S.q.ph[0].u,
      ids: S.q.ch.map(c => c[0]), fs: S.q.ph.map(p => p.f)}]).slice(-LV.QMAX);
    return '';
  }
  if (act === 'end') {
    if (S.ph === 'end') return 'phase';
    S.ph = 'end';
    return '';
  }
  return 'input';
}
function lvHost_(p){
  const code = lvCode_(p.code), S = lvSession_(code);
  if (!S) return {ok: false, error: 'gone'};
  if (String(p.tk || '') !== S.tk) return {ok: false, error: 'input'};
  const now = Date.now(), act = String(p.act || '');
  // Each host action that moves the game (a question, a reveal) checks the trainer's right again (decision 7 of
  // docs/decisions/2026-11-26-roles-groups-assignments.md, Astra's second risk): live at the game's subject, the account
  // live under the code it started with. A right taken since ends the game for everyone (its students see it ended) and
  // answers 'role'. Ending it and reading the view stay open. A game started before host was kept goes on until it ends.
  if ((act === 'q' || act === 'rev') && S.host && !can_({name: S.host.name, h: S.host.h, id: S.host.id}, 'live', 'subject:' + S.s)) {
    if (!over_('auditdeny', AUDIT.DENY)) audit_(S.host.id || '', 'live ' + act, 'subject:' + S.s, 'denied', '');
    if (S.ph !== 'end') { S.ph = 'end'; lvPut_(lvKey_(code), S); }
    return {ok: false, error: 'role'};
  }
  if (act === 'rev') {
    // The reveal freezes the answers (lvAct_): the students' records read and the session written under the script lock,
    // as an answer is (lvAnswer_), so every answer accepted is in it and none comes after it.
    const lock = lock_(LV.LOCK);
    try {
      const L = lvPlayers_(code), e = lvAct_(S, 'rev', null, L, now);
      if (e) return {ok: false, error: e};
      lvPut_(lvKey_(code), S);
      return lvHostView_(S, L, now);
    } finally { lock.releaseLock(); }
  }
  const L = lvPlayers_(code);
  if (p.act) {
    const e = lvAct_(S, String(p.act), p.q, L, now);
    if (e) return {ok: false, error: e};
    lvPut_(lvKey_(code), S);
  }
  return lvHostView_(S, L, now);
}
// What the trainer's page shows: the phase, the roster's names, how many answered the question open, its right answer
// (the trainer's own), the reveal, the standings (every student: the podium and the list at the end) and the summary.
function lvHostView_(S, L, now){
  const cnt = S.ph === 'q' || S.ph === 'rev' ? L.filter(x => x[2] && x[2].a && x[2].a[S.qi]).length : 0;
  return {ok: true, ph: S.ph, qi: S.qi, n: S.n, lim: S.lim, s: S.s, t: S.t, names: L.map(x => x[1]), cnt: cnt,
    left: S.ph === 'q' ? Math.max(0, S.ends - now) : 0, q: S.ph === 'q' || S.ph === 'rev' ? S.q : null, rev: S.rev,
    stand: lvStand_(L), hist: S.ph === 'end' ? S.hist : undefined};
}
function lvJoin_(p){
  const code = lvCode_(p.code), nick = lvNick_(p.nick);
  if (!code || !nick) return {ok: false, error: 'input'};
  if (!lvSession_(code)) return {ok: false, error: 'gone'};
  const lock = lock_(5000);
  try {
    const S = lvSession_(code);
    if (!S || S.ph === 'end') return {ok: false, error: 'gone'};
    const R = lvGet_(lvKey_(code, 'r')) || [];
    if (R.length >= LV.PLAYERS) return {ok: false, error: 'full'};
    if (over_('lvjoin', LV.JOINS)) return {ok: false, error: 'busy'};
    const taken = new Set(R.map(r => r[1].toLowerCase()));
    let name = nick;
    for (let i = 2; taken.has(name.toLowerCase()); i++) name = nick.slice(0, 17) + ' ' + i;
    const pid = lvRand_(10), pk = lvRand_(16);
    lvPut_(lvKey_(code, 'p:' + pid), {k: pk, n: name, s: 0, r: 0, a: {}, sq: -1, st: 0});
    lvPut_(lvKey_(code, 'r'), R.concat([[pid, name]]));
    return {ok: true, pid: pid, pk: pk, name: name};
  } finally { lock.releaseLock(); }
}
// A student's record, checked with their key: [S, record] or {error}.
function lvMe_(p){
  const code = lvCode_(p.code), pid = lvId_(p.pid), S = lvSession_(code);
  if (!S) return {error: 'gone'};
  const me = pid && lvGet_(lvKey_(code, 'p:' + pid));
  if (!me || String(p.pk || '') !== me.k) return {error: 'input'};
  return {S: S, me: me, code: code, pid: pid};
}
function lvPoll_(p){
  const x = lvMe_(p);
  if (x.error) return {ok: false, error: x.error};
  const {S, me, code, pid} = x, now = Date.now();
  // The question first served to this student now: its clock starts here (lvAnswer_), whatever the poll's lag.
  if (S.ph === 'q' && me.sq !== S.qi) { me.sq = S.qi; me.st = now; lvPut_(lvKey_(code, 'p:' + pid), me); }
  const hx = Math.max(0, Math.floor(Number(p.hx) || 0));
  return lvView_(S, me, now, S.ph === 'rev' || S.ph === 'end' ? lvPlayers_(code) : null, hx);
}
// What a student's page shows: never the right answer before the reveal, never another student's key or answers.
// past: the student's own accepted answers to the questions revealed since the page's hx-th (hn: how many are revealed),
// each {qi, t: the right choice's id, c: the one accepted, ch: the choices' ids, f: the photos' stems}, so the page logs
// every accepted answer, and only those, even one whose reveal it never saw.
function lvView_(S, me, now, L, hx){
  const a = me.a[S.qi], out = {ok: true, ph: S.ph, qi: S.qi, n: S.n, lim: S.lim, s: S.s, me: {n: me.n, s: me.s, r: me.r}};
  if (S.ph === 'q' || S.ph === 'rev') out.q = {ph: S.q.ph, ch: S.q.ch};
  if (S.ph === 'q') { out.left = Math.max(0, S.ends - now); out.mine = a ? a[0] : -1; }
  if (L) {
    const st = lvStand_(L), i = st.findIndex(r => r[0] === me.n);
    out.rank = i + 1;
    out.of = st.length;
    out.top = st.slice(0, LV.TOP);
  }
  if (S.ph === 'rev') out.rev = {k: S.rev.k, d: S.rev.d, tot: S.rev.tot, mine: a ? a[0] : -1, pts: a ? a[1] : 0};
  out.hn = S.hist.length;
  const past = S.hist.slice(hx || 0).filter(h => h.ids && me.a[h.qi]).map(h => ({qi: h.qi, t: h.ids[h.k], c: h.ids[me.a[h.qi][0]], ch: h.ids, f: h.fs}));
  if (past.length) out.past = past;
  return out;
}
// The answer's time is when it came (now), before any wait for the lock. Checked once without the lock (a late or wrong
// call never waits for it), then again under it with the session and the record read afresh: a reveal (lvHost_) either
// came first, and the answer is too late, or comes after, and holds it.
function lvAnswer_(p){
  const now = Date.now(), c = Number(p.c), late = S => S.ph !== 'q' || Number(p.qi) !== S.qi || now > S.ends + LV.GRACE;
  let x = lvMe_(p);
  if (x.error) return {ok: false, error: x.error};
  if (late(x.S)) return {ok: false, error: 'phase'};
  if (!Number.isInteger(c) || c < 0 || c > 3) return {ok: false, error: 'input'};
  const lock = lock_(LV.LOCK);
  try {
    x = lvMe_(p);
    if (x.error) return {ok: false, error: x.error};
    const {S, me, code, pid} = x;
    if (late(S)) return {ok: false, error: 'phase'};
    if (me.a[S.qi]) return {ok: true, mine: me.a[S.qi][0]};
    const limMs = S.lim * 1000, ms = Math.max(0, Math.min(limMs, now - (me.sq === S.qi ? me.st : S.op))), ok = c === S.q.k, pts = lvPoints_(ok, ms, limMs);
    me.a[S.qi] = [c, pts, ms];
    me.s += pts;
    me.r += ok ? 1 : 0;
    lvPut_(lvKey_(code, 'p:' + pid), me);
    return {ok: true, mine: c};
  } finally { lock.releaseLock(); }
}
function lv_(p){
  const k = p.lv;
  return liveAs_(k === 'start' ? lvStart_(p) : k === 'host' ? lvHost_(p) : k === 'join' ? lvJoin_(p) : k === 'poll' ? lvPoll_(p) : k === 'answer' ? lvAnswer_(p) : {ok: false, error: 'input'}, CORE_.idForm(p.idform));
}
// A live reply's units in the form its asker holds (core.js idForm), when it names the game's subject: the question's
// choices (q.ch), the history's choice ids (hist) and the student's past answers (past), which the page logs as answers.
function liveAs_(r, form){
  if (!r || !form.length || form.indexOf(r.s) < 0) return r;
  const as = id => CORE_.idAs(id, r.s), L = x => (Array.isArray(x) ? x.map(as) : x), out = Object.assign({}, r);
  if (r.q && Array.isArray(r.q.ch)) out.q = Object.assign({}, r.q, {ch: r.q.ch.map(c => (Array.isArray(c) ? [as(c[0])].concat(c.slice(1)) : c))});
  if (Array.isArray(r.hist)) out.hist = r.hist.map(h => Object.assign({}, h, h && h.ids ? {ids: L(h.ids)} : {}));
  if (Array.isArray(r.past)) out.past = r.past.map(x => Object.assign({}, x, {t: as(x.t), c: as(x.c), ch: L(x.ch)}));
  return out;
}

function reports_(token){
  if (!gate_(token, 'players', 'readReports')) return {ok: false, error: 'token'};
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Reports'), key = {}; Object.keys(WHY).forEach(k => key[WHY[k]] = k);
  if (!sh || sh.getLastRow() < 2) return {ok: true, rows: []};
  // verified 2 = the reporter is an archived record (Players › Archived), so the Inbox says so without the player list.
  const arch = archivedSet_();
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, REP.length).getValues().filter(x => x[11])
    .map(x => [String(x[11]), new Date(x[0]).getTime() || 0, String(x[1]), arch.has(lc_(x[1])) ? 2 : Number(x[2]) ? 1 : 0, key[x[3]] || 'other', String(x[4]), String(x[5]), String(x[6]), String(x[7]), String(x[8]), String(x[9]), String(x[10])]);
  return {ok: true, rows: rows.reverse()};
}

// Analyses report (docs/ARCHITECTURE.md "Analyses"): multifactor analyses of the answer log, refitted every 1000 new
// answers of a subject, read in the admin's Analyses group. Computed by a GitHub Action (tools/analyses.js) from
// readAnswers, never on a phone; kept here because it holds per-player results (anonymous ids) and must stay private.
// POST {analysesGet: 1, token, head: 1, subject?} -> {ok, subject, answers, counts, stored: {answers, made, av, size, at,
// roster, subject} | null}; without head, also report: the stored JSON text. counts: each subject's answers (core.js
// subjCounts, the count the Action and the admin use too); answers: those of the subject asked (default the stored
// report's, else the replayed one: the corals). POST {analysesPut: 1, token, report: JSON text} -> {ok, stored}:
// replaces the whole report (row 2 its meta, then 45,000-character parts; 2.5 MB at most); its meta keeps the
// report's subject. One report per subject, each in its own tab: the corals' in Analyses, another subject's in
// "Analyses Fish" (anTab_); a subject the script does not know is refused (input). Admin token only.
const AN_TAB = 'Analyses', AN_MAX = 2500000;
const anTab_ = sid => (CORE_.subjectOf(sid).id === CORE_.replaySubject() ? AN_TAB : AN_TAB + ' ' + CORE_.subjectOf(sid).name);
const anKnown_ = sid => CORE_.SUBJECTS.some(S => S.id === sid);
// When an account last left normal operation (deleted, merged or archived): the Script Property ROSTER_AT set by
// rosterChanged_, or the newest row of the Removed tab, whichever is later.
function rosterAt_(){
  let t = Number(PropertiesService.getScriptProperties().getProperty('ROSTER_AT') || 0) || 0;
  const rm = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Removed');
  if (rm && rm.getLastRow() > 1) rm.getRange(2, 4, rm.getLastRow() - 1, 1).getValues().forEach(r => { t = Math.max(t, new Date(r[0]).getTime() || 0); });
  return t;
}
// After a delete, merge or archive: the caches that still hold the account (every subject's public leaderboard, the
// achievement shares, the photo stats and abilities) are dropped, and the Analyses report marked stale.
function rosterChanged_(){
  ['achs15'].concat(statsSubjects_().map(statsKey17_), CORE_.SUBJECTS.filter(S => S.board).map(boardCache_)).forEach(k => { try { CacheService.getScriptCache().remove(k); } catch (e) {} });
  try { PropertiesService.getScriptProperties().setProperty('ROSTER_AT', String(Date.now())); } catch (e) {}
  statsDirty_(true);  // the pooled stats' snapshot, its player data blanked now and rebuilt without the account (rule D7)
}
// The Analyses report holds per-player results: the instance's players right (gate_). A put is audited.
function analyses_(p){
  const act = p.analysesGet ? 'analysesGet' : 'analysesPut', who = gate_(p.token, 'players', act);
  if (!who) return {ok: false, error: 'token'};
  const out = analysesDo_(p);
  if (act === 'analysesPut') audit_(who.id, act, INST_SCOPE_, auditOf_(out), '');
  return out;
}
function analysesDo_(p){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), a = ss.getSheetByName('Answers');
  if (p.analysesGet) {
    // The subject asked, else the replayed one (the corals); one it does not know is refused, never read as the corals'
    const subject = String(p.subject || CORE_.replaySubject());
    if (!anKnown_(subject)) return {ok: false, error: 'input'};
    const sh = ss.getSheetByName(anTab_(subject)), n = sh ? sh.getLastRow() : 0;
    let st = null;
    try { st = n >= 2 ? JSON.parse(String(sh.getRange(2, 2).getValue() || 'null')) : null; } catch (e) { st = null; }
    // Up to the Subject column (Mode included), all that subjRows reads
    const counts = CORE_.subjCounts(a ? logRows_(a, CORE_.LOG_SUBJ + 1) : []);
    const out = {ok: true, subject: subject, answers: counts[subject] || 0, counts: counts, stored: st};
    // A report made before the last delete, merge or archive of an account is stale: the Action refits it at once
    // instead of 1000 answers later (tools/analyses.js), so no per-player result of a removed account stays in it.
    // The roster as the report's answers were read (readAnswers roster, sent back with analysesPut: a removal while the
    // job computed still makes it stale), else the time it was stored. A roster of 0 is a snapshot, not a missing one.
    if (out.stored) out.stale = rosterAt_() > (typeof out.stored.roster === 'number' ? out.stored.roster : Number(out.stored.at) || 0);
    if (!p.head && out.stored && n >= 3) out.report = sh.getRange(3, 2, n - 2, 1).getValues().map(r => String(r[0])).join('');
    return out;
  }
  const text = typeof p.report === 'string' ? p.report : '';
  if (!text || text.length > AN_MAX) return {ok: false, error: 'size'};
  let rep; try { rep = JSON.parse(text); } catch (e) { return {ok: false, error: 'input'}; }
  if (!rep || typeof rep !== 'object' || !rep.R) return {ok: false, error: 'input'};
  // The report's subject picks its tab (a report without one is the replayed subject's)
  const subject = String(rep.subject || CORE_.replaySubject());
  if (!anKnown_(subject)) return {ok: false, error: 'input'};
  const meta = {answers: Number(rep.answers) || 0, made: Number(rep.made) || 0, av: Number(rep.AV) || 0, size: text.length, at: Date.now(), roster: typeof p.roster === 'number' && isFinite(p.roster) ? p.roster : null,
    subject: subject};
  const rows = [['meta', JSON.stringify(meta)]];
  for (let i = 0; i < text.length; i += CHUNK) rows.push(['part ' + (rows.length), safe_(text.slice(i, i + CHUNK))]);
  const lock = lock_();
  try {
    const t = sheet_(anTab_(subject), ['Part', 'Data']), old = t.getLastRow();
    t.getRange(2, 1, rows.length, 2).setValues(rows);
    // a shorter report than the last one: blank the parts left over
    if (old > rows.length + 1) t.getRange(rows.length + 2, 1, old - rows.length - 1, 2).setValues(Array.from({length: old - rows.length - 1}, () => ['', '']));
  } finally { lock.releaseLock(); }
  return {ok: true, stored: meta};
}

// Events (most players never report problems, so the app reports what it can by itself). POST
// {dev: random device id (never a name), events: [{id, t, k, ...}]} → {ok, ev: true}. Kinds: 'err' (an app error: msg,
// src = file:line, pg = page), 'photo' (a photo that did not load after its retries: f, pg), 'sync' (a save that failed
// while online: msg = the error code), 'pulse' (the occasional one-tap question: r = easy | ok | hard, m = game mode,
// n = answers this visit, rr = right % of the last 10, lv = overall level, met = genera met), 'load' (once a visit:
// pop = the CDN server that sent data.json; p0 / t0 = first page and seconds to draw it, qo / q1 = seconds to the quiz
// and to its first photo, nx = next page, bps = line in kbit/s, kb = KB downloaded, sw = served by the offline copy,
// sv = Saver, th = theme, w = window width, st = installed as an app rather than in a browser tab), 'pages' (see
// evWho_ and pagesClean: in the Pages tab, Message = the admin's id of the player, Detail = the cleaned summary), and the
// cards-seen log (v250): 'card' (a first-meeting card shown: msg = the unit, s = the subject, st = 1 for the first cards
// of the path) and 'cmp' (a comparison opened: msg = the two units, smaller first, joined by |, s = the subject), in the
// Cards tab with the same columns, Message and Detail as cardClean_ keeps them (docs/spec/sync.md "Cards seen").
// Every event also carries
// the app version (av) and a short browser name (ua). One row each in the "Events" tab, text cut short and never run as
// a formula. Caps: 50 events per request, 200 per device and 3000 in all every 6 hours; an id already logged is skipped.
// The cards-seen events count apart (300 per device and 6000 in all every 6 hours, over the cap they are dropped and the
// request's other events are kept), so they never use up the errors' share.
const EVH = ['Time', 'Device', 'Kind', 'Message', 'Where', 'Page', 'Detail', 'App', 'Browser', 'Id'];
// The devices still running one of the first versions of the app: the app sends its version (av) with every request;
// one without it comes from one of those first versions. Logged in Events as kind
// 'old' with what it asked and, when the request carries one, the player's name or anonymous id; at most once an hour
// per sender and request. The new service worker reloads such pages onto the current version (sw.js activate).
function oldApp_(what, who){
  try {
    const c = CacheService.getScriptCache(), k = 'old:' + what + ':' + lc_(who || '');
    if (c.get(k)) return;
    c.put(k, '1', 3600);
    // A global cap too (names or ids made up by the thousand must not fill the tab): 300 per 6 hours.
    if (over_('old', 300, 1)) return;
    sheet_('Events', EVH).appendRow([new Date(), '', 'old', safe_('app before 2026-11-03: ' + what + (who ? ' (' + who + ')' : '')), '', '', '', '', '', 'old' + Date.now().toString(36)]);
  } catch (e) {}
}
// The app's photo stats request (at launch, every 10 minutes while in view) carries its version (av:
// "<build>-<hash>", the deploy's build number first), its anonymous device id (dev, the Device of its events, which the
// Pages tab ties to the player's answers) and the minutes its page has been open (up). The newest build reported is kept
// (Script Property BUILD_TOP: the build and when it was first reported; a build far ahead of it, BUILD_JUMP, is not
// taken: no request can make every device look behind). A device on an older build is logged in Events as kind 'old',
// Device its id, App its version, when its page has stayed open OLD_OPEN minutes on a version replaced OLD_H hours ago
// (it did not pick up the new version), or when it starts a version replaced OLD_STUCK hours ago (whatever keeps it
// there); at most once per device every 6 hours, under the old-app cap.
const OLD_OPEN = 30, OLD_H = 1, OLD_STUCK = 24, BUILD_JUMP = 500;
function behind_(p){
  try {
    const b = parseInt(String(p.av || ''), 10), dev = String(p.dev || '');
    if (!(b > 0) || !/^[a-z0-9]{8,16}$/.test(dev)) return;
    const props = PropertiesService.getScriptProperties(), now = Date.now();
    let top = null;
    try { top = JSON.parse(props.getProperty('BUILD_TOP') || 'null'); } catch (e) {}
    if (!top || !(top.b > 0)) top = {b: 0, t: now};
    if (b > top.b) { if (!top.b || b <= top.b + BUILD_JUMP) props.setProperty('BUILD_TOP', JSON.stringify({b: b, t: now})); return; }
    const h = (now - top.t) / 36e5, up = Number(p.up) || 0;
    if (b === top.b || !(h >= OLD_STUCK || (h >= OLD_H && up >= OLD_OPEN))) return;
    const c = CacheService.getScriptCache(), k = 'behind:' + dev;
    if (c.get(k)) return;
    c.put(k, '1', 21600);
    if (over_('old', 300, 1)) return;
    sheet_('Events', EVH).appendRow([new Date(), dev, 'old', safe_('app behind: build ' + b + ', newest ' + top.b + ' for ' + Math.floor(h) + ' h, page open ' + Math.round(up) + ' min'), '', '', '', text_(p.av, 20), '', 'old' + now.toString(36)]);
  } catch (e) {}
}
// 'fromhome': the first page a visit opens from Home (app.js fromHome; docs/ROADMAP.md "Load order, further steps"):
// its page name in the message column, {s: seconds on Home, w: its tier not in yet, tr: the welcome tour ran} in the detail.
// 'card' and 'cmp' (CARD_K) are the cards-seen log, kept in their own tab so that errors and load times never leave the Events
// tab's read window.
const CARD_K = {card: 1, cmp: 1}, CARDS_TAB = 'Cards', CARDS_READ = 10000;
const EVK = {err: 1, photo: 1, sync: 1, pulse: 1, load: 1, pages: 1, fromhome: 1, card: 1, cmp: 1};
// What the sheet keeps of a card or cmp event: [Message, Detail]. A unit id as the sheet keeps it (core.js idIn, 64
// characters at most, only the characters an id has), a pair's two sorted; the subject's id and the start flag, nothing
// else. A message that reads as no unit leaves the event out ('').
function cardClean_(x){
  const u = v => { const t = String(v == null ? '' : v); return t.length > CAP_.unit ? '' : word_(CORE_.idIn(t), /^[a-zA-Z0-9_.:~ -]+$/, CAP_.unit); };
  const s = word_(x.s, /^[a-z0-9-]*$/, 20);
  if (x.k === 'cmp') {
    const L = String(x.msg == null ? '' : x.msg).split('|');
    if (L.length !== 2) return ['', ''];
    const P = L.map(u);
    return P[0] && P[1] && P[0] !== P[1] ? [P.sort().join('|'), JSON.stringify({s})] : ['', ''];
  }
  const n = u(x.msg);
  return n ? [n, JSON.stringify({s, st: x.st ? 1 : 0})] : ['', ''];
}
// The player behind a request's 'pages' events, as the admin knows them (aid_: the id readAnswers and the player
// list use), never the name. A signed-in player's request carries the name and code (ename, epin), checked like a load:
// a right code gives aid_(name); a wrong one, an unknown or a throttled name give '' and count no failure (the reply is
// the same either way, so it tells nothing about the code). A device not signed in sends its anonymous answer id
// (eanon), whose answers are logged as "~anon <id>": aid_('~anon ' + id). Only when the request holds a 'pages' event.
function evWho_(p){
  try {
    const salt = anonSalt_();
    if (p.ename !== undefined) {
      const {name, pin} = clean_({name: p.ename, pin: p.epin});
      if (!name || !/^\d{4}$/.test(pin)) return '';
      const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), r = sh && sh.getLastRow() > 1 ? find_(sh, name) : 0;
      if (!r) return '';
      const row = sh.getRange(r, 1, 1, HEAD.length).getValues()[0];
      if (blocked_(name, srcOf_(row, p.eacct)) || !codeOk_(row[6], name, pin)) return '';
      // Summaries queued under another generation of the name (archived, taken again since): no player.
      if (typeof p.eacct === 'string' && p.eacct) { let d = {}; try { d = JSON.parse(readData_(String(sh.getRange(r, 1).getValue()), String(sh.getRange(r, 8).getValue() || '')).json || '{}') || {}; } catch (e) {}
        if (d._acct && d._acct !== p.eacct) return ''; }
      return aid_(name, salt);
    }
    const a = String(p.eanon || '');
    return /^[a-z0-9]{8,16}$/.test(a) ? aid_('~anon ' + a, salt) : '';
  } catch (e) { return ''; }
}
const PAGES_TAB = 'Pages', PAGES_READ = 10000;
// The Pages tab follows the answers: its rows carry the admin's id of the answers' Name column
// (aid_), so whenever answers change name (a device's answers claimed at sign-in, an admin rename, merge or delete) the
// summaries move with them, and they are deleted with them (anonDelete, a delete with the answers). Ids are compared
// exactly (base64: case matters), and every value goes back through safe_ (an id can start with + or =).
function pagesMove_(from, into){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PAGES_TAB); if (!sh || sh.getLastRow() < 2) return 0;
  const salt = anonSalt_(), a = aid_(from, salt), b = aid_(into, salt);
  const rg = sh.getRange(2, 4, sh.getLastRow() - 1, 1), v = rg.getValues().map(r => String(r[0])); let n = 0;
  v.forEach((x, i) => { if (x === a) { v[i] = b; n++; } });
  if (n) rg.setValues(v.map(x => [safe_(x)]));
  return n;
}
// Deletes the summaries of these admin ids (a Set).
function pagesDrop_(ids){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PAGES_TAB); if (!sh || sh.getLastRow() < 2 || !ids.size) return 0;
  const v = sh.getRange(2, 4, sh.getLastRow() - 1, 1).getValues(); let n = 0;
  for (let i = v.length - 1; i >= 0; i--) if (ids.has(String(v[i][0]))) { sh.deleteRow(i + 2); n++; }
  return n;
}
// The Cards tab follows the answers by device (rule D7): a card row names a device, and the Device of an answer is the
// only thing that ties it to a player. The Answers tab's rows as [name, device], a device '' when the tab has no such column.
function nameDevs_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Answers');
  if (!sh || sh.getLastRow() < 2) return [];
  const n = sh.getLastRow() - 1, names = sh.getRange(2, 1, n, 1).getValues(), hasDev = !(sh.getMaxColumns && sh.getMaxColumns() <= DEV_COL),
    devs = hasDev ? sh.getRange(2, DEV_COL + 1, n, 1).getValues() : null;
  return names.map((r, i) => [String(r[0]), devs ? String(devs[i][0]) : '']);
}
// The devices that sent this name's answers, read before they are deleted or relabelled (a Set).
function devsOf_(name){
  const k = lc_(name);
  return new Set(nameDevs_().filter(r => r[1] && lc_(r[0]) === k).map(r => r[1]));
}
// The devices whose answers are all an archived record's (archivedSet_): their Cards rows stay in the tab but out of every
// normal read, as an archive's page summaries do (rule D7). A device that also sent a live player's answers is not hidden.
function cardsHidden_(){
  const arch = archivedSet_(), live = new Set(), off = new Set();
  nameDevs_().forEach(([w, d]) => { if (d) (arch.has(lc_(w)) ? off : live).add(d); });
  return new Set([...off].filter(d => !live.has(d)));
}
// Deletes the Cards rows of these devices (a Set) that no answer still left in the Answers tab was sent from: a device
// shared with another player or an anonymous device keeps its rows, which follow the answers still there. Call it after
// the answers are deleted or their Device blanked. Returns the number of rows deleted.
function cardsDrop_(devs){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CARDS_TAB); if (!sh || sh.getLastRow() < 2 || !devs.size) return 0;
  const left = new Set(nameDevs_().map(r => r[1])), gone = new Set([...devs].filter(d => !left.has(d)));
  if (!gone.size) return 0;
  const v = sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues(); let n = 0;
  for (let i = v.length - 1; i >= 0; i--) if (gone.has(String(v[i][0]))) { sh.deleteRow(i + 2); n++; }
  return n;
}
const EV_WINDOW = 2000, EV_SKEW = 3600000;
// When an event was made, in ms: the first 8 base36 characters of its id are Date.now() (sync.js ev). NaN for an id
// without them, or one that reads as a time to come (the script's own 'old…' ids).
function evIdTime_(id){ const s = String(id), t = s.length >= 8 ? parseInt(s.slice(0, 8), 36) : NaN; return t <= Date.now() + EV_SKEW ? t : NaN; }
// The made-time before which an id may sit in a row outside the window. Rows are appended as they arrive and an old
// event can arrive late, so the window's first row is no bound: it is the median made-time of the window's first 200
// ids (the tab's pace when the window began) plus an hour for sending delays. Infinity when none reads: read it all.
function evWindowTime_(ids){
  const t = ids.slice(0, 200).map(evIdTime_).filter(x => x === x).sort((a, b) => a - b);
  return t.length ? t[t.length >> 1] + EV_SKEW : Infinity;
}
function events_(p){
  const dev = String(p.dev || '');
  if (!/^[a-z0-9]{8,16}$/.test(dev)) return {ok: false, error: 'input'};
  let L = p.events.filter(x => x && EVK[x.k] && /^[a-z0-9]{1,20}$/.test(String(x.id))).slice(0, 50);
  // A cards-seen event that names no unit is dropped before it counts.
  L = L.filter(x => !CARD_K[x.k] || cardClean_(x)[0]);
  if (!L.length) return {ok: true, ev: true};
  const lock = lock_();
  try {
    // The cards-seen events have caps of their own, and the others are counted first: over its cap the log is dropped, the
    // errors and the rest of the request are kept.
    const rest = L.filter(x => !CARD_K[x.k]), log = L.length - rest.length;
    if (rest.length && (over_('ev:' + dev, 200, rest.length) || over_('events', 3000, rest.length))) return {ok: false, error: 'busy'};
    if (log && (over_('evc:' + dev, 300, log) || over_('evcards', 6000, log))) L = rest;
    if (!L.length) return {ok: true, ev: true};
    const who = L.some(x => x.k === 'pages') ? evWho_(p) : '';
    const num = (x, lo, hi) => { const v = Number(x); return isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v * 100) / 100)) : ''; };
    const row = x => {
      const pg = v => word_(v, /^[a-zA-Z0-9~|_.-]*$/, 40);
      const det = x.k === 'pulse'
        ? JSON.stringify({r: ['easy', 'ok', 'hard'].indexOf(x.r) >= 0 ? x.r : '', m: word_(x.m, /^[a-z-]*$/, 20), n: num(x.n, 0, 10000), rr: num(x.rr, 0, 100), lv: num(x.lv, -5, 5), met: num(x.met, 0, 100)})
        : x.k === 'load'
          ? JSON.stringify({p0: pg(x.p0), t0: num(x.t0, 0, 3600), qo: num(x.qo, 0, 86400), q1: num(x.q1, 0, 86400), nx: pg(x.nx), bps: num(x.bps, 0, 1e7), kb: num(x.kb, 0, 1e7), sw: x.sw ? 1 : 0, sv: x.sv ? 1 : 0, th: word_(x.th, /^(dark|light)$/, 5), w: num(x.w, 0, 10000), st: x.st ? 1 : 0})
          : x.k === 'pages' ? JSON.stringify(CORE_.pagesClean(x))
            : x.k === 'fromhome' ? JSON.stringify({s: num(x.s, 0, 86400), w: x.w ? 1 : 0, tr: x.tr ? 1 : 0}) : CARD_K[x.k] ? cardClean_(x)[1] : '';
      return [new Date(x.t || Date.now()), dev, x.k, text_(x.k === 'pulse' ? x.r : x.k === 'photo' ? x.f : x.k === 'load' ? word_(x.pop, /^[a-zA-Z0-9, -]*$/, 60) : x.k === 'pages' ? who : x.k === 'fromhome' ? pg(x.to) : CARD_K[x.k] ? cardClean_(x)[0] : x.msg, 300), text_(x.src, 160), text_(x.pg, 80), det, text_(x.av, 20), text_(x.ua, 40), String(x.id)];
    };
    // The pages summaries in their own tab, the other events in Events; an id already in its tab is skipped. The ids are
    // read from the last EV_WINDOW rows; a request with an id made before the window began (a retry from a device that
    // stayed offline after a lost reply) reads the rows before it too, so the tab's whole id column.
    [['Events', L.filter(x => x.k !== 'pages' && !CARD_K[x.k])], [PAGES_TAB, L.filter(x => x.k === 'pages')], [CARDS_TAB, L.filter(x => CARD_K[x.k])]].forEach(([tab, M]) => {
      if (!M.length) return;
      const sh = sheet_(tab, EVH), n = sh.getLastRow() - 1, from = Math.max(2, n - EV_WINDOW + 2);
      const ids = n > 0 ? sh.getRange(from, EVH.length, Math.min(n, EV_WINDOW), 1).getValues().map(r => String(r[0])) : [], seen = new Set(ids);
      const began = from > 2 ? evWindowTime_(ids) : 0;
      if (from > 2 && M.some(x => !(evIdTime_(x.id) >= began))) sh.getRange(2, EVH.length, from - 2, 1).getValues().forEach(r => seen.add(String(r[0])));
      const rows = M.filter(x => !seen.has(String(x.id))).map(row);
      if (rows.length) { const at = sh.getLastRow() + 1, extra = at + rows.length - 1 - sh.getMaxRows();
        if (extra > 0) sh.insertRowsAfter(sh.getMaxRows(), extra);
        sh.getRange(at, 1, rows.length, EVH.length).setValues(rows); }
    });
    return {ok: true, ev: true};
  } finally { lock.releaseLock(); }
}
// POST {readEvents: 1, token} → {ok, rows: [[id, time ms, device, kind, message, where, page, detail, app, browser]]},
// newest first, the last 3000. Admins only (gate_), like the reports. With pages: 1, the Pages tab instead, the
// last PAGES_READ rows: one a visit, kept apart so that errors and load times never push them out of the window. With
// cards: 1, the Cards tab, the last CARDS_READ rows (v250): the cards seen and comparisons opened, Message the unit
// or the pair, Device the key that joins them to the answers (readAnswers with devs).
function readEvents_(token, pages, cards){
  if (!gate_(token, 'players', cards ? 'readCards' : pages ? 'readPages' : 'readEvents')) return {ok: false, error: 'token'};
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(cards ? CARDS_TAB : pages ? PAGES_TAB : 'Events');
  if (!sh || sh.getLastRow() < 2) return {ok: true, rows: []};
  const n = sh.getLastRow() - 1, from = Math.max(2, n + 2 - (cards ? CARDS_READ : pages ? PAGES_READ : 3000));
  // An archive's page summaries stay in the tab, out of every normal view...
  const salt = pages ? anonSalt_() : '', arch = pages ? new Set(liveRows_(false).map(r => aid_(String(r[0]), salt))) : new Set();
  // ...apart in arch, for the archived record's own Journey only.
  const all = sh.getRange(from, 1, n - from + 2, EVH.length).getValues().filter(x => x[9])
    .map(x => [String(x[9]), new Date(x[0]).getTime() || 0, String(x[1]), String(x[2]), String(x[3]), String(x[4]), String(x[5]), String(x[6]), String(x[7]), String(x[8])]);
  const hid = cards ? cardsHidden_() : new Set();
  const out = {ok: true, rows: all.filter(x => !(pages && arch.has(x[4])) && !hid.has(x[2])).reverse()};
  if (pages) out.arch = all.filter(x => arch.has(x[4])).reverse();
  return out;
}
// POST {readAlerts: 1, token} (the Alerts tab in the admin; docs/SECURITY.md) → {ok, rows: [[time
// ms, event]]}, newest first, the last 3000, as readEvents. The instance's players right, as readEvents (gate_: the
// admin token passes, a refusal audited). The tab's writers:
// over_ ("limit reached: <key> (<limit> per 6 h)"), photoCheck_'s line and the left-out device's line (both by admin id),
// selfVersionsSave_'s ("sheet script versions: …", naming nobody) and rightsWrite_'s ("rights: the … seat left empty by
// a player's own delete, …", naming nobody).
// One over_ key names a player, the per-name answer cap ("n:<name>"): served as the name's admin id (aid_, the id admin
// Players shows beside the name), so the page shows no name.
// Rule D7: a line that names an account or a device (alertId_) is
// served only while that id is a current writer's (alertIds_): a live account, or a device not signed in that still has
// its answers. So a deleted ("~deleted <id>", redact_) or archived account's line is left out, as
// readEvents_ leaves out an archive's page summaries, and so is a device's once it signed in (its answers are the
// account's then) or was deleted (anonDelete). The lines that name nobody (a: and ev: device keys, the global caps) stay.
// redact_ rewrites a removed account's id lines (an id is its name's) to the id of what it became, so a merged-away
// account's lines read as the account it joined, and a name taken again shows none of the old account's lines.
// The tab itself is never changed here.
function readAlerts_(token){
  if (!gate_(token, 'players', 'readAlerts')) return {ok: false, error: 'token'};
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Alerts');
  if (!sh || sh.getLastRow() < 2) return {ok: true, rows: []};
  const n = sh.getLastRow() - 1, from = Math.max(2, n + 2 - 3000), salt = anonSalt_();
  let cur = null;  // the current ids, read once, only when a line names someone
  const rows = sh.getRange(from, 1, n - from + 2, 2).getValues().filter(x => String(x[1])).map(x => [new Date(x[0]).getTime() || 0, String(x[1])])
    .map(x => { const a = alertId_(x[1], salt); return !a ? x : (cur = cur || alertIds_(salt)).has(a.id) ? [x[0], a.line] : null; })
    .filter(Boolean);
  return {ok: true, rows: rows.reverse()};
}
// The account or device an Alerts line names, as {id: its admin id (aid_), line: the line as served}, or null when it
// names nobody. The per-name answer cap's "n:<name>" is served with the name's id in place of the name; the other three
// formats are written by admin id (photoAlert_, the left-out device that signed in, the self-delete cap): a left-out line
// follows the account the device signed in as (the device's own id has no answers of its own after that sign-in).
function alertId_(s, salt){
  const id = '([A-Za-z0-9+/]{8})', named = /^(limit reached: n:)(.*) (\(\d+ per 6 h\))$/.exec(s);
  if (named) { const a = aid_(named[2], salt); return {id: a, line: named[1] + a + ' ' + named[3]}; }
  const m = new RegExp('^photos not of the unit shown: ' + id + ' \\(').exec(s) || new RegExp('^left out of the statistics: device \\S+ signed in as ' + id + ',').exec(s) ||
    new RegExp('^limit reached: sd:' + id + ' \\(').exec(s);
  return m ? {id: m[1], line: s} : null;
}
// The admin ids of the current writers: every live account (liveRows_: an archive, a deleted or merged-away account has
// no live row) and every device not signed in with answers in the Answers tab ("~anon <id>").
function alertIds_(salt){
  const ids = new Set(liveRows_(true).map(r => aid_(r[0], salt))), sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Answers');
  if (sh && sh.getLastRow() > 1) new Set(sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0])).filter(w => w.indexOf('~anon ') === 0)).forEach(w => ids.add(aid_(w, salt)));
  return ids;
}
// POST {readInfra: 1, token} (the infrastructure dashboard, the numbers to watch before the platform outgrows its free
// tiers; docs/PAGES.md "Infrastructure health"; docs/decisions/2026-11-18-infrastructure-health.md) → {ok, cells, answers, tim,
// backup}. The instance's players right (gate_), never public. Read-only, no script lock, nothing written (not even an
// Audit row: reads are not audited), no player, name, id or answer in the reply: counts, tab names (fixed words) and times.
// - cells: Google's limit counts every cell of every tab's grid (rows x columns as allocated, what getMaxRows and
//   getMaxColumns say, not only the filled ones), INFRA.CELLS (10 million) for the spreadsheet; the five tabs holding the
//   most. answers: the Answers tab's filled rows and columns, and its grid.
// - tim: the Timings tab (TIM) of the last INFRA.DAYS days per operation: calls (the rows' weights summed), the weighted
//   median, 90th percentile and maximum of Ms (timSum_), slowest p90 first. A row stands for Weight calls (TIM.EVERY).
// - backup: the Deploy log's last "pCloud backup:" line (backupLog_): when, whether it saved, and its text (a file name
//   or why not; the log never holds the token or the code: backup_ scrubs them), and the last one that saved.
const INFRA = {CELLS: 10000000, TOP: 5, DAYS: 7, OPS: 8, LOG: 500};
function readInfra_(token){
  if (!gate_(token, 'players', 'readInfra')) return {ok: false, error: 'token'};
  const ss = SpreadsheetApp.getActiveSpreadsheet(), now = Date.now(), tabs = [];
  let total = 0, answers = {rows: 0, cols: 0, cells: 0};
  ss.getSheets().forEach(sh => {
    let r = sh.getMaxRows(), c = sh.getMaxColumns();
    if (!isFinite(r) || !isFinite(c)) { r = sh.getLastRow(); c = sh.getLastColumn(); }  // a stand-in without a grid
    total += r * c;
    tabs.push([String(sh.getName()).slice(0, 40), r, c]);
    if (sh.getName() === 'Answers') answers = {rows: Math.max(0, sh.getLastRow() - 1), cols: sh.getLastColumn(), cells: r * c};
  });
  tabs.sort((a, b) => b[1] * b[2] - a[1] * a[2]);
  const out = {ok: true, cells: {total: total, limit: INFRA.CELLS, tabs: tabs.length, top: tabs.slice(0, INFRA.TOP)}, answers: answers,
    tim: {days: INFRA.DAYS, ops: []}, backup: {saved: null, last: null}};
  try {
    const t = ss.getSheetByName(TIM.TAB), n = t ? t.getLastRow() - 1 : 0;
    if (n > 0) out.tim.ops = timSum_(t.getRange(2, 1, n, 7).getValues(), now - INFRA.DAYS * 864e5).slice(0, INFRA.OPS);
  } catch (e) {}
  try {
    const d = ss.getSheetByName('Deploy log'), n = d ? d.getLastRow() - 1 : 0;
    if (n > 0) {
      const from = Math.max(2, n + 2 - INFRA.LOG), rows = d.getRange(from, 1, n + 2 - from, 2).getValues();
      for (let i = rows.length - 1; i >= 0; i--) {
        const s = String(rows[i][1]);
        if (s.indexOf('pCloud backup: ') !== 0 || /weekly trigger|backup triggers/.test(s)) continue;
        const e = {at: new Date(rows[i][0]).getTime() || 0, ok: /^pCloud backup: saved /.test(s), text: s.slice(15, 135)};
        if (!out.backup.last) out.backup.last = e;
        if (e.ok) { out.backup.saved = e.at; break; }
      }
    }
  } catch (e) {}
  return out;
}
// The Timings tab's rows [Time, Op, Ms, Rows, Cols, Version, Weight] since a time, per operation: {op, n: calls (weights
// summed), p50, p90, max: ms, weighted by the rows' weights}, the slowest 90th percentile first.
function timSum_(rows, since){
  const by = {};
  rows.forEach(r => {
    const t = new Date(r[0]).getTime(), ms = Number(r[2]), w = Number(r[6]) || 1, op = String(r[1]);
    if (!(t >= since) || !(ms >= 0) || !op) return;
    (by[op] = by[op] || []).push([ms, w]);
  });
  return Object.keys(by).map(op => {
    const v = by[op].sort((a, b) => a[0] - b[0]), n = v.reduce((s, x) => s + x[1], 0);
    const q = f => { let c = 0; for (let i = 0; i < v.length; i++) { c += v[i][1]; if (c >= f * n) return v[i][0]; } return v[v.length - 1][0]; };
    return {op: op, n: Math.round(n), p50: q(0.5), p90: q(0.9), max: v[v.length - 1][0]};
  }).sort((a, b) => b.p90 - a.p90);
}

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
    const all = listed
      // A blank Progress cell: learned / total until the player's next sync writes it.
      // Level only from ELO_MIN answers (fewer do not settle the score): null before.
      .map(r => { const P = nowOf(r), lv = levelOf(P), own = !P ? null : !Array.isArray(list) ? (S.score ? CORE_.treeScore(P, list, S.score).pct : null) : list.length ? pctOf_(P, list) : null,
          pct = own != null || !sum ? own : r[8] === '' ? (Number(r[4]) ? Math.round(100 * Number(r[2]) / Number(r[4])) : null) : Number(r[8]);
        return lv != null || pct || answered(P) ? [String(r[0]), pct, lv].concat(adm && r[6] === adm ? [1] : []) : null; })
      .filter(Boolean)
      .sort((a, b) => (b[1] || 0) - (a[1] || 0) || (b[2] == null ? -99 : b[2]) - (a[2] == null ? -99 : a[2]));
    // The groups' boards (docs/ARCHITECTURE.md "Player groups"): the one ranking above, split by who is where
    // (groupBoards_), each scope keeping its order and its first 200: rows, the general board, everyone; groups, [{id, n,
    // rows}] every group with a board. The groups unreadable: rows only.
    const top = L => L.slice(0, 200);
    out.rows = top(all);
    try { const g = groupBoards_(all, top); out.rows = g.rows; out.groups = g.groups; } catch (e) { delete out.groups; }
  }
  try { cache.put(key, JSON.stringify(out), 300); } catch (e) {}  // a reply over the cache's 100 KB is served uncached
  return out;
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

// Admin user management. Every call needs the admin token (gate_), like reading reports. POST bodies:
//   {users: 1, token} → {ok, users: [{name, updated, learned, seen, total, review, answers, right, first, last, days,
//     modes: {mode: [answers, right]}, recent: [answers, right] (last 50), mix: [[shown, answered, times]] (top 5),
//     reports, size}], removed: [{name, into, time}]}
//   {userArchive: {from, into}, token} → {ok, answers, reports}: the record moves to an archive name, Board -2, out of
//     normal operation; 'exists' when the new name is taken, 'archived' for an archive, 'reserved' for a reserved
//     archive name (core.js reservedName).
//   {userBoard: name, hide, token} → {ok, board}: hidden from the leaderboard by an admin (-1) or shown again (1).
//   {userData: name, token} → {ok, rev, data}: that player's saved progress (the admin merges two players in the browser,
//     with core.js mergeUsers, then sends the result back with userMerge).
//   {userDelete: name, answers: true|false, token} → {ok, answers, reports}: deletes everything of the player but the
//     Removed tombstone (deleteAccount_). answers true ("delete everything"): their answers and reports go too;
//     false ("delete, keep answers"): both stay without the name, "~deleted <id>" (pooled photo statistics only; the
//     reports never verified).
//   {userMerge: {from, into, data, at}, token} → into gets data (the merged progress; at = into's revision when the admin
//     read it, else 'stale'), every answer and report of from is relabelled into, and from's rows are deleted. Its groups
//     without rights join into's, its rights go (the reply's join, drop and admin: mergePlan_, which {mergePlan} gives
//     before, for the warning).
// Both leave a line in the "Removed" tab (name, code hash, into, time): a device still signed in with that name and code
// gets error 'gone' (with into) instead of silently re-creating the account. Someone new may still pick the name with
// another code. A delete keeps nothing else in normal operation (deleteAccount_).
const REMOVED = ['Name', 'Code hash', 'Into', 'Time'];
// An archived record is Board -2 in the RAs tab (no new column). Archived means kept, never
// used in normal operation (rule D7): every reader of the RAs rows for a normal feature reads liveRows_.
const ARCHIVED = -2;
const archived_ = row => row[9] !== '' && Number(row[9]) === ARCHIVED;
// The RAs rows (HEAD columns) with a name, archives left out (live) or only the archives (live false).
function liveRows_(live){
  const ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs');
  if (!ra || ra.getLastRow() < 2) return [];
  return ra.getRange(2, 1, ra.getLastRow() - 1, HEAD.length).getValues().filter(r => r[0] && archived_(r) !== (live !== false));
}
// The archived names, lower case: their answers are flagged 2 (readAnswers) and rate the photos only (stats_).
const archivedSet_ = () => new Set(liveRows_(false).map(r => lc_(r[0])));
// A removed account's name and code: {into} (the name it joined, '' after a delete), or null. throttle: the name has no
// account, so its codes are checked against the Removed rows only, as source 'x' of the wrong-code throttle (failKey_):
// {wait: true} while that source waits, before any row is read or hashed, and a code that matches none of the name's
// rows counts as a wrong one (a name with no Removed row counts nothing). Each row checked costs a slow hash (codeOk_),
// so these tries are limited as every other.
function gone_(name, pin, throttle){
  if (throttle && blocked_(name, 'x')) return {wait: true};
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Removed');
  if (!sh || sh.getLastRow() < 2) return null;
  const k = name.toLowerCase(), rows = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues();
  let seen = 0;
  // The code checked against each row of the name (its stored cell: codeOk_), the newest first.
  for (let i = rows.length - 1; i >= 0; i--) if (String(rows[i][0]).toLowerCase() === k) {
    seen++;
    if (codeOk_(rows[i][1], name, pin)) return {into: String(rows[i][2] || '')};
  }
  if (throttle && seen) failed_(name, 'x');
  return null;
}
const lc_ = x => String(x == null ? '' : x).trim().toLowerCase();
// Deletes every row of tab `tab` whose column `col` (1-based) is the name (bottom up, so row numbers stay valid).
function dropRows_(tab, name, col){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tab); if (!sh || sh.getLastRow() < 2) return 0;
  const v = sh.getRange(2, col || 1, sh.getLastRow() - 1, 1).getValues(), k = lc_(name); let n = 0;
  for (let i = v.length - 1; i >= 0; i--) if (lc_(v[i][0]) === k) { sh.deleteRow(i + 2); n++; }
  if (tab === 'Answers') dropHold_(name);
  if (tab === 'Answers' && n) statsDirty_();  // the pooled stats' fold starts again
  if (tab === 'Reports' && n) repImgSweep_();  // the images of the reports that went (rule D7)
  return n;
}
// Renames the name in column `col` of tab `tab` (answers, reports): one write of the whole column.
function relabel_(tab, col, from, into){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tab); if (!sh || sh.getLastRow() < 2) return 0;
  const rg = sh.getRange(2, col, sh.getLastRow() - 1, 1), v = rg.getValues(), k = lc_(from); let n = 0;
  v.forEach(r => { if (lc_(r[0]) === k) { r[0] = safe_(into); n++; } });
  if (n) rg.setValues(v);
  if (n && tab === 'Reports') repImgRelabel_(from, into);  // the images' Player column follows the reporter
  if (n && tab === 'Answers') { dropHold_(from); dropHold_(into); statsDirty_(); }  // their opening hold (hold_) is computed again, the pooled stats' fold starts again
  return n;
}
// Blanks the Device column (DEV_COL) of every Answers row of this name: one write of that column, only when a cell
// changes.
function devBlank_(name){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Answers');
  if (!sh || sh.getLastRow() < 2 || (sh.getMaxColumns && sh.getMaxColumns() <= DEV_COL)) return 0;
  const n = sh.getLastRow() - 1, names = sh.getRange(2, 1, n, 1).getValues(), rg = sh.getRange(2, DEV_COL + 1, n, 1), v = rg.getValues(), k = lc_(name);
  let c = 0;
  v.forEach((r, i) => { if (lc_(names[i][0]) === k && r[0] !== '') { r[0] = ''; c++; } });
  if (c) rg.setValues(v);
  return c;
}
// Player groups (docs/ARCHITECTURE.md "Player groups"; docs/decisions/2026-11-18-no-apart-groups.md): a player is in any
// number of groups; the staff are a group, not a role. A group has an id, a name, two settings and its rights: board (it
// has its own leaderboard), beta ('' or the subject it opens: core.js SUBJECTS open: 'group', subjGroup) and rights (the
// instance's rights its members hold: RIGHTS, can_). Every setting and right only adds: a player in several groups has
// each of their boards, betas and rights. The general board shows everyone, a group's board its members. Two tabs: Group
// settings, one row a group (Group: its id, Name, Board, Apart: unused, written 0, Beta, Added, Rights: "right@scope"
// entries, comma separated), and Groups, one row a membership (Group: the group's id, Name: the player's, Added, Code
// hash: the account's when it joined a group that carries rights, blank for the others). Ids: 'g:' and 8 random
// characters; a group the migrations made keeps the Group cell its rows had (a subject's id, 'cohort:<name>', 'staff')
// or 'r:' and its role, so the migrations only add rows (groups-migration, rights-migration below). The app learns its
// player's groups from the load and save replies (groups: the subjects in beta they open; gids: their groups' ids); the
// admin's player list carries each player's and every group (groupDefs).
// A group's rights and the members of a group that carries rights change only with the grant right (users_, usersDo_,
// groupDo_), one player a call, each change audited; a group's first right only while it has no member (their
// memberships hold no code hash); a player's own act never joins one.
const GROUPS = {TAB: 'Groups', HEAD: ['Group', 'Name', 'Added', 'Code hash']};
const GDEF = {TAB: 'Group settings', HEAD: ['Group', 'Name', 'Board', 'Apart', 'Beta', 'Added', 'Rights']}, GNAME_MAX = 40;
const groupIds_ = () => CORE_.SUBJECTS.filter(CORE_.subjGroup).map(S => S.id);  // the subjects that open to a group
// A tab whose header has columns added since it was made: sheet_ writes the header of an empty tab only, so the cells
// that are missing are written here, the grid widened first when it is narrower.
function headUp_(sh, head){
  if (sh.getMaxColumns && sh.getMaxColumns() < head.length) sh.insertColumnsAfter(sh.getMaxColumns(), head.length - sh.getMaxColumns());
  if (String(sh.getRange(1, head.length).getValue()) !== head[head.length - 1]) sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  return sh;
}
const groupsTab_ = () => headUp_(sheet_(GROUPS.TAB, GROUPS.HEAD), GROUPS.HEAD);
const gdefTab_ = () => headUp_(sheet_(GDEF.TAB, GDEF.HEAD), GDEF.HEAD);
function groupRows_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GROUPS.TAB);
  return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, GROUPS.HEAD.length).getValues() : [];
}
function gdefRows_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GDEF.TAB);
  return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, GDEF.HEAD.length).getValues() : [];
}
// A group as its row holds it. Its rights are the entries of its Rights cell that rightsOf_ takes, each at its own scope
// only; a cell with any other entry, or mixing scopes (written by hand), is a line in the Deploy log, and those entries
// give nothing.
function gdefOf_(r){
  const rights = rightsOf_(r[6]), bad = rightsBad_(r[6]);
  if (bad.length || groupScope_(rights) === null) roleLog_('group ' + String(r[0]).slice(0, 40) + ': its Rights cell holds ' + (bad.length ? 'entries that give nothing (' + bad.join(', ').slice(0, 200) + ')' : 'more than one scope'));
  return {id: String(r[0]), n: String(r[1]), board: Number(r[2]) ? 1 : 0, beta: String(r[4] || ''), at: new Date(r[5]).getTime() || 0, rights: rights};  // r[3]: Apart, unused
}
// Writes a group's settings at row r of the Group settings tab, its Name cell plain text first, so a name such as
// "November 2026" or "TRUE" stays the text typed, never a date or a boolean. Never its Rights cell: rightsWrite_ alone
// writes it.
function gdefPut_(sh, r, d){
  sh.getRange(r, 2).setNumberFormat('@');
  sh.getRange(r, 1, 1, GDEF.HEAD.length - 1).setValues([[safe_(d.id), safe_(d.n), d.board, 0, d.beta, new Date(d.at || Date.now())]]);  // Apart: unused, 0
}
// A group's name as typed, its spaces folded ('' for one that cannot be: empty, too long, a control character).
const gname_ = n => { const s = String(n == null ? '' : n).replace(/\s+/g, ' ').trim(); return s && s.length <= GNAME_MAX && !/[\u0000-\u001f\u007f]/.test(s) ? s : ''; };
// Every group and membership, read once: {defs: [{id, n, board, beta, at, rights}] in the tab's order, rows: [[group id,
// player name, code hash]] of the groups that exist}. Until a one-shot migration ran, the groups as it will make them
// from the data before (groupsBefore_, rightsBefore_), so a reader gives the same answer in the minutes between the
// install and the migration. Never writes: can_ reads it outside the script lock.
function groupState_(){
  const gs = groupsMigrated_() ? groupsRead_() : groupsBefore_();  // groups-migration: groupsRead_() alone once it goes
  return rightsMigrated_() ? gs : rightsBefore_(gs);  // rights-migration: gs alone once it goes
}
function groupsRead_(){
  const defs = gdefRows_().filter(r => r[0] !== '').map(gdefOf_), ids = Object.create(null);
  defs.forEach(d => (ids[d.id] = 1));
  return {defs: defs, rows: groupRows_().filter(r => ids[String(r[0])] && lc_(r[1])).map(r => [String(r[0]), String(r[1]), hcell_(r[3])])};
}
// The ids of the groups that carry rights (no prototype).
const rightsIds_ = gs => { const R = Object.create(null); gs.defs.forEach(d => { if (d.rights.length) R[d.id] = 1; }); return R; };
// id -> the lower-case names of its members (no prototype: a player named constructor is a member like any other).
function groupMembers_(gs){
  const m = Object.create(null);
  gs.rows.forEach(r => { (m[r[0]] = m[r[0]] || Object.create(null))[lc_(r[1])] = 1; });
  return m;
}
// name (lower case) -> {gids: the ids of its groups, groups: the subjects in beta its groups open}, each once. No
// prototype (reserved names).
function groupMap_(gs){
  gs = gs || groupState_();
  const ok = groupIds_(), beta = Object.create(null), m = Object.create(null);
  gs.defs.forEach(d => (beta[d.id] = d.beta));
  gs.rows.forEach(r => {
    const k = lc_(r[1]), e = m[k] = m[k] || {gids: [], groups: []}, b = beta[r[0]];
    if (e.gids.indexOf(r[0]) < 0) e.gids.push(r[0]);
    if (b && ok.indexOf(b) >= 0 && e.groups.indexOf(b) < 0) e.groups.push(b);
  });
  return m;
}
const groupsOf_ = name => groupMap_()[lc_(name)] || {gids: [], groups: []};
// The leaderboards (board_) of one ranking: rows, the general board, everyone; groups,
// [{id, n, rows}] for every group with a board, the newest first, its members. Each keeps the ranking's order.
function groupBoards_(all, top){
  const gs = groupState_(), mem = groupMembers_(gs);
  const defs = gs.defs.map((d, i) => [d, i]).filter(x => x[0].board).sort((a, b) => b[0].at - a[0].at || b[1] - a[1]).map(x => x[0]);
  return {rows: top(all),
    groups: defs.map(d => ({id: d.id, n: d.n, rows: top(all.filter(x => !!(mem[d.id] && mem[d.id][lc_(x[0])])))}))};
}
// Every subject's board cache dropped (a membership or a group's setting changed who is on which board).
const boardsDrop_ = () => CORE_.SUBJECTS.filter(S => S.board).forEach(S => { try { CacheService.getScriptCache().remove(boardCache_(S)); } catch (e) {} });
// Adds (on) or removes players of a group that carries no right: existing players only (RAs tab), each once. Returns
// how many changed. A group that carries rights changes through rightsWrite_ only (this throws). Under the script lock
// (the caller holds it).
function groupSet_(ra, names, g, on){
  if (gdefRows_().some(r => String(r[0]) === g && rightsOf_(r[6]).length)) throw new Error('groupSet_ ' + g + ': a group that carries rights');
  const sh = groupsTab_(), rows = groupRows_(), has = k => rows.some(r => String(r[0]) === g && lc_(r[1]) === k);
  let n = 0;
  if (on) {
    const add = [], seen = Object.create(null);  // live players only, never an archive
    names.forEach(x => { const r = find_(ra, x), k = lc_(x); if (!r || seen[k] || has(k) || archived_(ra.getRange(r, 1, 1, HEAD.length).getValues()[0])) return;  seen[k] = 1; add.push([g, safe_(String(ra.getRange(r, 1).getValue())), new Date(), '']); });
    if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, GROUPS.HEAD.length).setValues(add);
    return add.length;
  }
  const out = Object.create(null); names.forEach(x => (out[lc_(x)] = 1));
  for (let i = rows.length - 1; i >= 0; i--) if (String(rows[i][0]) === g && out[lc_(rows[i][1])]) { sh.deleteRow(i + 2); n++; }
  return n;
}
// The admin's changes to the groups themselves, under the script lock (users_, audited): {groupMake: {n, board, beta,
// rights}} makes a group (its name unique, case aside); {groupEdit: id, n, board, beta, rights} renames it or changes a
// setting or its rights (a field left out stays; apart is ignored); {groupDrop: id} deletes it, only when nobody is in
// it. beta: '' or a subject that opens to a group (or the value it holds); rights: the whole list, ["right@scope"]
// (rightParse_: RIGHTS at the instance, RIGHTS_SUBJ at one of its subjects), all at one scope: the instance, or a list
// of subjects, each right at each of them (groupScope_). A name or a setting asks the players right; the rights, and the
// delete of a group that carries rights, the grant right at each scope they change (who: the caller, checked here under
// the lock). The rights are written by rightsWrite_ with their Audit rows in one write: rows that cannot be written
// answer an error, nothing saved. Giving the grant right is an edit of its own, confirmed (confirm). Answers {ok, group:
// its settings} ({ok, group: id} for a delete); errors 'token' (a right the caller lacks), 'input' (an entry
// rightParse_ refuses), 'scope' (rights at more than one scope), 'separate' (the grant right given with anything else,
// or to a group being made), 'confirm' (its confirmation, and members: how many would hold it), 'last' and 'heir'
// (rightsWrite_'s guard), 'name' (empty, over 40 characters, a control character), 'exists' (another group's name),
// 'beta', 'group' (no such group), 'members' (a delete while it has members, or a first right given to a group that has
// members: make a new group, then add them one by one).
function groupDo_(p, who){
  const gs = groupState_(), sh = gdefTab_(), id = String(p.groupMake ? '' : p.groupEdit || p.groupDrop || '');
  const at = id ? gs.defs.map(d => d.id).indexOf(id) : -1, cur = at >= 0 ? gs.defs[at] : null, o = p.groupMake && typeof p.groupMake === 'object' ? p.groupMake : p;
  if (!p.groupMake && !cur) return {ok: false, error: 'group'};
  const row = () => gdefRows_().map(r => String(r[0])).indexOf(id) + 2;  // its row in the tab (the defs are its rows in order)
  const members = cur ? gs.rows.filter(r => r[0] === id) : [];
  // The grant right at the scope of each entry of L (the instance's grant reaches its subjects).
  const grantOk = L => L.every(e => can_(who, 'grant', e.split('@')[1]));
  if (p.groupDrop) {
    // A group that carries rights (or whose rights a failed try took away without their rows) loses them first,
    // audited, then goes.
    const held = cur.rights.concat(rightsAudited_(id));
    if (!can_(who, held.length ? 'grant' : 'players', INST_SCOPE_) || !grantOk(held)) return {ok: false, error: 'token'};
    if (members.length) return {ok: false, error: 'members'};
    if (held.length) rightsWrite_(who.id, {rights: id, to: []});
    sh.deleteRow(row());
    boardsDrop_();
    return {ok: true, group: id};
  }
  const rights = o.rights === undefined ? (cur ? cur.rights : []) : rightsIn_(o.rights);
  if (!rights) return {ok: false, error: 'input'};
  if (o.rights !== undefined && groupScope_(rights) === null) return {ok: false, error: 'scope'};
  // A call that carries rights audits them against the group's audited rights (rightsAudited_), so its retry after a
  // failed Audit row writes the rows that try saved without; a setting changed alone audits none.
  const was = cur ? cur.rights : [], base = o.rights === undefined || !cur ? was : rightsAudited_(cur.id);
  const plus = rights.filter(e => base.indexOf(e) < 0), minus = base.filter(e => rights.indexOf(e) < 0);
  const set = !cur || ['n', 'board', 'beta'].some(k => o[k] !== undefined);
  if (set && !can_(who, 'players', INST_SCOPE_) || (plus.length || minus.length) && !(can_(who, 'grant', INST_SCOPE_) && grantOk(plus.concat(minus)))) return {ok: false, error: 'token'};
  if (!was.length && rights.length && members.length) return {ok: false, error: 'members'};
  // The grant right is given to a group only through a confirmed request of its own (decision 3 of
  // docs/decisions/2026-11-26-roles-groups-assignments.md): to an existing group by an edit that changes nothing else
  // (its members hold it at once); to a new group, which has no member yet, with its making. The confirmation is bound
  // to this change and the state previewed (confirmOk_: answered 'confirm' with it and the number of members who would
  // hold it, to be sent again with it).
  if (plus.some(e => e.split('@')[0] === 'grant')) {
    if (cur && (plus.length !== 1 || minus.length || ['n', 'board', 'beta'].some(k => o[k] !== undefined))) return {ok: false, error: 'separate'};
    const tok = confirmOk_(p.confirm, who, 'grant ' + (cur ? cur.id : 'new ' + lc_(o.n)) + ' ' + rights.join(','));
    if (tok) return {ok: false, error: 'confirm', confirm: tok, members: members.length};
  }
  // A change of rights that would empty a seat hands it over to heir (heirOf_), or stops (rightsWrite_: 'last').
  const heir = cur && o.rights !== undefined ? heirOf_(p, who, 'rights ' + cur.id + ' ' + rights.join(',')) : null;
  if (heir && heir.error) return heir;
  const n = o.n === undefined && cur ? cur.n : gname_(o.n);
  if (!n) return {ok: false, error: 'name'};
  if (o.n !== undefined && gs.defs.some(d => d !== cur && lc_(d.n) === lc_(n))) return {ok: false, error: 'exists'};  // a setting changed alone never asks
  const beta = o.beta === undefined ? (cur ? cur.beta : '') : String(o.beta || '');
  if (beta && groupIds_().indexOf(beta) < 0 && !(cur && cur.beta === beta)) return {ok: false, error: 'beta'};
  const flag = (k, d) => (o[k] === undefined ? d : o[k] ? 1 : 0);
  const d = {id: cur ? cur.id : 'g:' + Utilities.getUuid().replace(/-/g, '').slice(0, 8), n: n, board: flag('board', cur ? cur.board : 0), beta: beta, at: cur ? cur.at : Date.now(), rights: rights};
  // The rights, written and audited by rightsWrite_ in one write: an existing group's first, so a change the guard
  // stops changes no setting either; a new group's once its row exists.
  if (cur && o.rights !== undefined) rightsWrite_(who.id, {rights: d.id, to: rights, heir: heir});
  gdefPut_(sh, cur ? row() : sh.getLastRow() + 1, d);
  boardsDrop_();
  if (!cur && o.rights !== undefined) {
    try { rightsWrite_(who.id, {rights: d.id, to: rights}); }
    catch (e) {
      // Its rights not written (rightsWrite_ took them back): the new group goes too, so nothing changed and the same
      // request makes it (its name is free again).
      try {
        const v = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues() : [];
        for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === d.id) { sh.deleteRow(i + 2); break; }
        boardsDrop_();
      } catch (x) { roleLog_('group ' + d.id + ' not taken back after its rights failed: ' + errText_(x)); }
      throw e;
    }
  }
  return {ok: true, group: d};
}
// groups-migration: begin
// The groups the data held before the group model, made groups once (ONCE_ groups; rule W3), nothing lost. Each
// distinct Group cell of the Groups tab is a group whose id is that cell
// (its rows stay as they are, the date of its first row its Added): a subject's id is that subject's beta group ("<subject
// name> beta", beta: that subject, as it opened it), 'cohort:<name>' a cohort (named <name>, with a board), any other cell
// a group named by it. The staff (the accounts holding the trainer role in the instance under the code hash the
// grant was given to) are the group 'staff', "Staff", with a board, as their board was (none when nobody holds the
// role); their role stays theirs.
// groupsBefore_ reads them without writing (groupState_ until the migration ran), groupsMigrate_ writes them, under the
// script lock, from ONCE_ or from the first change to a group or a membership before it (groupsNow_), and only once.
// Remove this block, and the lines marked groups-migration, once the Deploy log shows "one-shot groups" (v179 live).
const GSTAFF_ = 'staff';
const groupsMigrated_ = () => !!PropertiesService.getScriptProperties().getProperty('ONCE_groups');
function groupsBefore_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GROUPS.TAB), defs = [], seen = Object.create(null);
  const rows = (sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues() : []).filter(r => String(r[0]) !== '' && lc_(r[1]));
  rows.forEach(r => {
    const g = String(r[0]); if (g === GSTAFF_ || seen[g]) return;
    seen[g] = 1;
    const S = CORE_.SUBJECTS.find(x => x.id === g), coh = g.indexOf('cohort:') === 0 && g.length > 7;
    defs.push({id: g, n: S ? S.name + ' beta' : coh ? g.slice(7) : g, board: coh ? 1 : 0, beta: S ? g : '', at: new Date(r[2]).getTime() || 0, rights: []});
  });
  // The staff: today's trainers whose account still has the code hash of their grant (archives and removed names left out).
  const rt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ROLES.TAB), live = Object.create(null), staff = [];
  liveRows_().forEach(r => (live[lc_(r[0])] = r));
  const since = [];
  if (rt && rt.getLastRow() > 1) rt.getRange(2, 1, rt.getLastRow() - 1, ROLES.HEAD.length).getValues().forEach(r => {
    const k = lc_(r[0]), a = live[k];
    if (String(r[1]) !== 'trainer' || String(r[2]) !== INST_SCOPE_ || !a || String(a[6]) !== String(r[4]) || staff.some(x => lc_(x) === k)) return;
    staff.push(String(a[0])); since.push(new Date(r[3]).getTime() || 0);
  });
  rows.forEach(r => { if (String(r[0]) === GSTAFF_ && !staff.some(x => lc_(x) === lc_(r[1]))) staff.push(String(r[1])); });  // a try that failed part way
  if (staff.length) defs.unshift({id: GSTAFF_, n: 'Staff', board: 1, beta: '', at: since.length ? Math.min.apply(null, since) : 0, rights: []});
  const out = rows.filter(r => String(r[0]) !== GSTAFF_).map(r => [String(r[0]), String(r[1])]);
  return {defs: defs, rows: out.concat(staff.map(x => [GSTAFF_, x]))};
}
function groupsMigrate_(){
  const props = PropertiesService.getScriptProperties();
  if (groupsMigrated_()) return 'already made by a change to the groups';
  const st = groupsBefore_(), sh = gdefTab_(), have = Object.create(null);
  gdefRows_().forEach(r => (have[String(r[0])] = 1));
  const add = st.defs.filter(d => !have[d.id]);
  add.forEach(d => gdefPut_(sh, sh.getLastRow() + 1, d));
  const ra = sheet_('RAs', HEAD), staff = st.rows.filter(r => r[0] === GSTAFF_).map(r => r[1]), n = groupSet_(ra, staff, GSTAFF_, true);
  props.setProperty('ONCE_groups', String(Date.now()));
  boardsDrop_();
  return add.length + ' group' + (add.length === 1 ? '' : 's') + ' set from the Groups tab and the trainers (' + st.defs.filter(d => d.beta).length + ' beta, ' + st.defs.filter(d => d.id.indexOf('cohort:') === 0).length + ' cohort' + (staff.length ? ', the staff' : '') + '), ' + n + ' staff member' + (n === 1 ? '' : 's') + ' added';
}
// The first change to the groups before the migration ran makes it first (the caller holds the script lock).
const groupsNow_ = () => { if (!groupsMigrated_()) groupsMigrate_(); };
// groups-migration: end
// rights-migration: begin
// The instance's roles of the Roles tab made groups once (ONCE_ rights; rule W3), nothing lost: each role held at the
// instance by a live account becomes the group of its role (rightsDef_: owner "Managers", editor "Curators", trainer
// "Trainers"; its id 'r:' and the role, so a second try finds it; " (rights)" after a name a group already has), and
// each of those grants a membership of it, under the grant's code hash and with its Since as Added (a grant whose hash is
// no longer its account's gives nothing, as before, and keeps that hash), one Audit row each ('join <group id>
// (migration)', by "script"). The admin's grants stay where they are: the admin list. The Roles tab keeps every row, the
// record of the roles before, and grants of accounts no longer live (a delete, a merge or an archive dropped theirs)
// stay there only, counted in the Deploy log line.
// rightsBefore_ adds them to a group state without writing (groupState_ until the migration ran), rightsMigrate_ writes
// them, under the script lock, from ONCE_ or from the first change to a group, a membership or an account before it
// (rightsNow_, after the groups migration), and only once. Remove this block, and the lines marked rights-migration, once
// the Deploy log shows "one-shot rights".
const RMIG_ = ['owner', 'editor', 'trainer'];
const rightsMigrated_ = () => !!PropertiesService.getScriptProperties().getProperty('ONCE_rights');
function rightsBefore_(gs){
  const out = {defs: gs.defs.slice(), rows: gs.rows.slice(), skip: 0}, live = Object.create(null), G = grants_();
  liveRows_().forEach(r => (live[lc_(r[0])] = r));
  RMIG_.forEach(role => {
    const id = 'r:' + role, all = G.filter(g => g.role === role && g.scope === INST_SCOPE_);
    // One grant an account, the one under its code hash first.
    const mine = all.filter(g => live[g.name]).sort((a, b) => (b.h === String(live[b.name][6])) - (a.h === String(live[a.name][6])));
    out.skip += all.length - mine.length;
    if (!mine.length) return;
    if (!out.defs.some(d => d.id === id)) out.defs.push(rightsDef_(out.defs, role, Math.min.apply(null, mine.map(g => g.at || Date.now()))));
    mine.forEach(g => { if (!out.rows.some(r => r[0] === id && lc_(r[1]) === g.name)) out.rows.push([id, String(live[g.name][0]), g.h, g.at]); });
  });
  return out;
}
function rightsMigrate_(){
  if (rightsMigrated_()) return 'already made by a change to the groups';
  groupsNow_();  // groups-migration
  const gs = groupsRead_(), st = rightsBefore_(gs), sh = gdefTab_(), have = Object.create(null), had = Object.create(null);
  gs.defs.forEach(d => (have[d.id] = 1));
  gs.rows.forEach(r => (had[r[0] + '|' + lc_(r[1])] = 1));
  // Each group and membership through rightsWrite_ (by "script"): a role group's rights count as audited without a row
  // (rightsAudited_); each membership of these groups the migration made (now or in a try that failed part way) has its
  // Audit row.
  const made = st.defs.filter(d => !have[d.id]), R = RMIG_.map(x => 'r:' + x);
  st.defs.filter(d => R.indexOf(d.id) >= 0).forEach(d => {
    if (!have[d.id]) gdefPut_(sh, sh.getLastRow() + 1, d);
    if (!have[d.id] || !d.rights.length) rightsFill_(d.id, 'script');  // a try that failed before its Rights cell too
  });
  const add = st.rows.filter(r => !had[r[0] + '|' + lc_(r[1])]);
  const live = Object.create(null); liveRows_().forEach(r => (live[lc_(r[0])] = String(r[6])));
  const mem = st.rows.filter(r => R.indexOf(r[0]) >= 0);
  mem.forEach(r => rightsWrite_('script', {join: r[0], name: r[1], h: r[2], at: r[3], why: 'migration'}));
  PropertiesService.getScriptProperties().setProperty('ONCE_rights', String(Date.now()));
  const off = mem.filter(r => live[lc_(r[1])] !== r[2]).length;
  return made.length + ' group' + (made.length === 1 ? '' : 's') + ' made from the roles (' + made.map(d => d.n).join(', ') + '), ' + add.length + ' membership' + (add.length === 1 ? '' : 's') + ' added' +
    (off ? ', ' + off + ' with an old code hash (no right)' : '') + (st.skip ? ', ' + st.skip + ' grant' + (st.skip === 1 ? '' : 's') + ' of accounts no longer live left in the Roles tab' : '');
}
// The first change before the migration ran makes it first (the caller holds the script lock), its Deploy log line
// written as once_ writes it (once_ then finds it done).
function rightsNow_(){
  if (rightsMigrated_()) return;
  const m = rightsMigrate_();
  try { sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), safe_(('one-shot rights (v' + VERSION + '): ' + m).slice(0, 500))]); } catch (e) {}
}
// rights-migration: end
// The rights and groups of a removed account (deleteAccount_, a merge's from, an archive; rule D7): its rights first
// (rightsWrite_ removed: each audited, dropped, never moved; rows that cannot be written, or a seat it would empty,
// stop the removal before anything of the account goes), then its other memberships (a group without rights holds no
// player data). o: {own: the player's own delete (never stopped: a seat it empties is said, Q-b), heir: the successor of a
// seat it would empty (heirOf_)}. Under the script lock, after rightsNow_ (the caller holds and runs them).
function rightsGone_(name, by, o){
  rightsWrite_(by, Object.assign({removed: name}, o || {}));
  groupsLeave_(name);
}
// Out of every group without rights (the caller ran rightsWrite_ removed first).
const groupsLeave_ = name => dropRows_(GROUPS.TAB, name, 2);
// What a merge of from into into changes to the groups and the rights (the admin's warning before it, and its reply):
// join, the groups without rights of from that into joins (their boards and betas); drop, the groups with rights of from,
// whose rights go with it, never to into; admin, 1 when from is on the admin list, which it leaves.
function mergePlan_(from, into){
  const gs = groupState_(), R = rightsIds_(gs), f = lc_(from), t = lc_(into), inTo = Object.create(null), join = [], drop = [];
  gs.rows.forEach(r => { if (lc_(r[1]) === t) inTo[r[0]] = 1; });
  gs.rows.forEach(r => { if (lc_(r[1]) !== f) return; const L = R[r[0]] ? drop : inTo[r[0]] ? null : join; if (L && L.indexOf(r[0]) < 0) L.push(r[0]); });
  return {join: join, drop: drop, admin: admins_().some(a => a.name === f) ? 1 : 0};
}
// The players and devices the admin leaves out of the statistics (docs/SECURITY.md), by the
// admin's anonymous id (aid_: a signed-in player's or a device
// not signed in, "~anon <id>"), one row each in the tab "Stats excluded" (Id, Added). Their answers rate no photo, no
// confusion, no photo memory and no format offset (stats_), and the Analyses report leaves them out (readAnswers serves
// the list as excluded, tools/analyses.js drops their rows); their own progress, level, leaderboard place and answers
// stay as they are, and Players still shows them. Reversible: POST {statsExclude: id, on: true|false, token} (users_).
const SX = {TAB: 'Stats excluded', HEAD: ['Id', 'Added']}, SX_ID = /^[A-Za-z0-9+/]{8}$/;
function sxSet_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SX.TAB);
  return new Set(sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0])).filter(x => SX_ID.test(x)) : []);
}
// Puts one id in (on) or out of the list, each once; under the script lock (the caller holds it). Returns whether it changed.
function sxPut_(id, on){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SX.TAB), v = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues() : [];
  const at = v.map(r => String(r[0])).indexOf(id);
  if (on) { if (at >= 0) return false; const t = sheet_(SX.TAB, SX.HEAD); t.getRange(t.getLastRow() + 1, 1, 1, 2).setValues([[safe_(id), new Date()]]); return true; }  // an id may start with +
  if (at < 0) return false;
  for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === id) sh.deleteRow(i + 2);
  return true;
}
// An account removed (rule D7): its row goes, or follows its answers to the id they keep (into: a delete that keeps the
// answers as "~deleted <id>", an archive's new name), so what was left out stays out and nothing points to the name.
// Returns whether from had a row.
function sxMove_(from, into){ const had = sxPut_(aid_(from), false); if (had && into) sxPut_(aid_(into), true); return had; }
// Rule D7 (docs/SECURITY.md): when an account is deleted, the information tied to it is cleaned up; archived means not
// used in normal operation. Deletes everything of an account but its Removed tombstone (the caller writes it): RAs,
// Progress data, By genus, Replayed, Groups, its page summaries (Pages: per-player behaviour, no photo use), the cards
// seen and comparisons opened on its devices (Cards, by device: cardsDrop_) and its name
// in the log tabs (redact_). With answers ("delete everything": a test account, or the player asked) its answers and
// reports are deleted; without ("delete, keep answers") the answers become "~deleted <id>" (pooled photo statistics
// only) and the reports too, with Verified 0: their content stays (a bad photo stays a bad photo),
// open ones stay in the admin's Inbox as from a removed account, and nobody is ever thanked for them. Under the script
// lock (the caller holds it). Returns {ok, answers, reports}: how many rows were deleted or relabelled.
// by: the id of who deletes (the admin's caller id, or the player's own audit id for a self-delete), written in the
// Audit tab beside each right the account loses (rightsGone_, with o: {own, heir}).
function deleteAccount_(name, all, by, o){
  groupsNow_();  // groups-migration
  rightsNow_();  // rights-migration: the account's roles are its groups' before anything of it goes
  rightsGone_(name, by || '', o);  // its rights first (rule D7), each audited, and every group; the Audit tab keeps its rows, by id only
  const del = '~deleted ' + aid_(name);
  { const ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), r = ra ? find_(ra, name) : 0; if (r) adminDrop_(ra.getRange(r, 7).getValue()); }  // the admin's mark goes with it
  const devs = devsOf_(name);  // read before the answers go: their Cards rows follow them
  const answers = all ? dropRows_('Answers', name) : relabel_('Answers', 1, name, del);
  if (!all && answers) devBlank_(del);  // the answers kept lead back to no device (rule D7)
  cardsDrop_(devs);  // the cards seen and comparisons opened on the devices no answer leads to any more
  const reports = all ? dropRows_('Reports', name, 2) : anonReports_(name, del);
  pagesDrop_(new Set([aid_(name)]));
  ['RAs', DATA_TAB, 'By genus'].concat(rplTabs_()).forEach(t => dropRows_(t, name));  // every subject's replay
  sxMove_(name, all ? '' : del);  // out of the statistics stays out, under the id the answers keep
  // Names merged into it before point nowhere now: their devices are told the account was removed,
  // and their answers and reports never go under the deleted name (nor to someone who takes it later).
  relabel_('Removed', 3, name, '');
  redact_(name, del);
  rosterChanged_();
  return {ok: true, answers: answers, reports: reports};
}
// A player deletes their own account and all their data themselves (decision in
// docs/decisions/2026-11-18-decisions-from-code-comments.md): POST {selfDelete: 1,
// dname, dpin, av} → {ok, deleted: true, answers, reports}. The player's name and code in dname / dpin, never name / pin,
// so an older script answers 'input' and never takes it for a progress write. The code is checked as a load's (a wrong
// one counts towards the 10-minute wait, blocked_), then everything of the account is deleted as the admin's "Delete
// everything" does (deleteAccount_ with its answers and reports) and its Removed tombstone written, so its other devices
// get 'gone'. A name already removed with this code answers deleted (a retry after a lost reply); an archive is the
// trainer's, never deleted here. Caps (over_, under the script lock as every write): 3 tries per name and 30 in all
// every 6 hours; the per-name key is the name's anonymous id, so an Alerts line never names the player. Errors: input,
// wait, pin, user (no such account), busy.
function selfDelete_(p){
  const {name, pin} = clean_({name: p.dname, pin: p.dpin});
  if (!name || !/^\d{4}$/.test(pin)) return {ok: false, error: 'input'};
  const lock = lock_();
  try {
    // The source of its wrong codes: the generation it sends (dacct; srcOf_).
    const ra = sheet_('RAs', HEAD), r = find_(ra, name), row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null, src = srcOf_(row, p.dacct);
    if (blocked_(name, src)) return {ok: false, error: 'wait'};
    if (over_('selfdel', 30) || over_('sd:' + aid_(name), 3)) return {ok: false, error: 'busy'};
    // Already deleted (a retry after a lost reply): done. Merged meanwhile: nothing was deleted, the
    // data is the joined name's now; the app says so and the player deletes that account.
    if (!r) { const g = gone_(name, pin, true); return !g ? {ok: false, error: 'user'} : g.wait ? {ok: false, error: 'wait'} : g.into ? {ok: false, error: 'gone', into: g.into} : {ok: true, deleted: true, answers: 0, reports: 0}; }
    if (!codeOk_(row[6], name, pin)) { failed_(name, src); return {ok: false, error: 'pin'}; }
    const h = row[6];  // the account's stored cell, kept in its Removed row (gone_ checks a code against it)
    if (archived_(row)) return {ok: false, error: 'user'};
    // The generation the device saved under (dacct, sync.js acct): another one means the name was taken again after an
    // archive; this device's account is not this one, so nothing is deleted.
    if (typeof p.dacct === 'string' && p.dacct) { let d = {}; try { d = JSON.parse(readData_(String(row[0]), String(row[7] || '')).json || '{}') || {}; } catch (e) {}
      if (d._acct && d._acct !== p.dacct) return {ok: false, error: 'archived'}; }
    // Never stopped by the seats (decision 4: never trapped; Q-b, 2026-11-30: a seat left empty is said, with an alert).
    const n = String(row[0]), out = deleteAccount_(n, true, auid_(n), {own: true});
    sheet_('Removed', REMOVED).appendRow([safe_(n), h, '', new Date()]);
    return {ok: true, deleted: true, answers: out.answers, reports: out.reports};
  } finally { lock.releaseLock(); }
}
// The reports of a name become another reporter's (a deleted account's "~deleted <id>"), never verified.
function anonReports_(name, into){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Reports'); if (!sh || sh.getLastRow() < 2) return 0;
  const rg = sh.getRange(2, 2, sh.getLastRow() - 1, 2), v = rg.getValues(), k = lc_(name), hit = []; let n = 0;
  v.forEach((r, i) => { if (lc_(r[0]) === k) { r[0] = safe_(into); r[1] = 0; hit.push(i); n++; } });
  if (n) rg.setValues(v);
  if (n) {  // their report images go (rule D7): a screenshot could show its owner, and no one reads it any more
    const ig = sh.getRange(2, REP_IMG + 1, v.length, 1), w = ig.getValues(), ids = new Set();
    hit.forEach(i => { if (w[i][0]) { ids.add(String(w[i][0])); w[i][0] = ''; } });  // the Image cell is the report's id
    if (ids.size) { ig.setValues(w); repImgDrop_(ids); }
  }
  return n;
}
// A removed name in the log tabs: Events' Message names a player in brackets ("app before 2026-11-03: load
// (<name>)", oldApp_), Alerts names a capped name as "n:<name> (" (over_). Each mention becomes `into` (a deleted
// account's "~deleted <id>", or the name a merged one joined). Case-blind, as names are.
// Alerts also names an account by its admin id (aid_: the id is the name's, so a new account under the same name has the
// same id): the photos line, the left-out line by the account the device signed in as, the self-delete cap's "sd:" line.
// Those ids become the admin id of `into` (aid_(into): never a name in an id slot). A deleted account's lines then carry
// the id of its "~deleted <id>", no current writer's (rule D7, readAlerts_), so a player who takes the name again does not
// get the old account's lines; a merge or an archive carries them to the account it joined, as the "n:" lines go. The ids
// are base64, case-sensitive: matched as written.
function redact_(name, into){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), esc = String(name).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!esc) return 0;
  const a0 = aid_(name).replace(/[+/]/g, '\\$&'), a1 = aid_(into),
    id = pre => [new RegExp('^(' + pre + ')' + a0 + '(?=[ ,])'), (m, p) => p + a1];
  let n = 0;
  [['Events', 4, [[new RegExp('\\(' + esc + '\\)', 'gi'), () => '(' + into + ')']]],
    ['Alerts', 2, [[new RegExp('n:' + esc + ' \\(', 'gi'), () => 'n:' + into + ' ('], id('photos not of the unit shown: '),
      id('left out of the statistics: device \\S+ signed in as '), id('limit reached: sd:')]]].forEach(([tab, col, rules]) => {
    const sh = ss.getSheetByName(tab); if (!sh || sh.getLastRow() < 2) return;
    const rg = sh.getRange(2, col, sh.getLastRow() - 1, 1), v = rg.getValues(); let k = 0;
    const nv = v.map(r => { const x = String(r[0]), y = rules.reduce((t, [re, f]) => t.replace(re, f), x); if (y !== x) { k++; return [safe_(y)]; } return [r[0]]; });
    if (k) rg.setValues(nv);
    n += k;
  });
  return n;
}
// The instance's players right (gate_), or its grant right for the rights of a group and the members of a group that
// carries rights (checked again under the script lock: usersDo_, groupDo_), and one Audit row per change, its target by
// anonymous id (never the name the request carries). The action is told as usersDo_ below picks its branch; the list,
// userData and mergePlan are reads, not audited.
function users_(p){
  const act = p.userBoard ? 'userBoard' : p.userGroup ? 'userGroup' : p.groupMake ? 'groupMake' : p.groupEdit ? 'groupEdit' : p.groupDrop ? 'groupDrop'
    : p.userStart ? 'userStart' : p.statsExclude ? 'statsExclude'
    : p.userData ? 'userData' : Array.isArray(p.anonDelete) ? 'anonDelete' : p.userArchive ? 'userArchive' : p.userDelete ? 'userDelete'
    : p.userMerge ? 'userMerge' : p.mergePlan ? 'mergePlan' : 'users';
  const rights = act === 'userGroup' || act === 'groupDrop' ? !!rightsIds_(groupState_())[String(act === 'userGroup' ? p.group || '' : p.groupDrop)]
    : act === 'groupMake' ? !!(p.groupMake && Array.isArray(p.groupMake.rights) && p.groupMake.rights.length) : act === 'groupEdit' && p.rights !== undefined;
  const who = gate_(p.token, rights ? 'grant' : 'players', act);
  if (!who) return {ok: false, error: 'token'};
  if (act === 'users' || act === 'userData' || act === 'mergePlan') return usersDo_(p, who);
  const id = x => auid_(String(x || '')), m = p.userMerge || {};  // an account by its audit id, read before the change
  const target = act === 'userBoard' ? id(p.userBoard) : act === 'userStart' ? id(p.userStart) : act === 'userDelete' ? id(p.userDelete)
    : act === 'userGroup' ? (Array.isArray(p.userGroup) ? '' : id(p.userGroup)) : act === 'groupEdit' || act === 'groupDrop' ? String(p[act]).slice(0, 60) : act === 'statsExclude' ? (SX_ID.test(String(p.statsExclude)) ? String(p.statsExclude) : '')
    : act === 'userArchive' ? id((p.userArchive || {}).from) : act === 'userMerge' ? id(m.from) + ' > ' + id(m.into) : '';
  const out = usersDo_(p, who);
  audit_(who.id, act, INST_SCOPE_, auditOf_(out), target);
  return out;
}
function usersDo_(p, who){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), ra = sheet_('RAs', HEAD);
  const row_ = name => { const r = find_(ra, name); return r ? {r: r, v: ra.getRange(r, 1, 1, HEAD.length).getValues()[0]} : null; };
  const removed_ = (name, h, into) => sheet_('Removed', REMOVED).appendRow([safe_(name), h, safe_(into || ''), new Date()]);
  // {userBoard: name, hide: true|false, token} hides the player from the public leaderboard (Board -1, which their own
  // syncs keep; a test account, say) or shows them again (1). Under the script lock, as progress saves: a sync between
  // the read and the write could otherwise
  // put back the Board value it read.
  if (p.userBoard) {
    const lock = lock_();
    try {
      const u = row_(String(p.userBoard)); if (!u) return {ok: false, error: 'user'};
      if (archived_(u.v)) return {ok: false, error: 'archived'};  // an archive stays off the leaderboard
      const b = p.hide ? -1 : 1;
      ra.getRange(u.r, 10).setValue(b);
      CORE_.SUBJECTS.filter(S => S.board).forEach(S => CacheService.getScriptCache().remove(boardCache_(S)));  // every subject's board
      return {ok: true, board: b};
    } finally { lock.releaseLock(); }
  }
  // {userGroup: name | [names], group, on: true|false, token} adds players to a group, or removes them (groupSet_);
  // answers how many changed and the group's members. group is any group's id (groupState_). A group that carries
  // rights takes one name a call (a list: 'input'), the grant right (else 'token'), and a live account (else 'user' or
  // 'archived'): its membership is bound to the account's code hash and audited (rightsWrite_). Under the script
  // lock, as a rename or a merge could otherwise move a name between the read and the write; every board's cache is
  // dropped (the groups' boards follow).
  if (p.userGroup) {
    const g = String(p.group || ''), list = Array.isArray(p.userGroup), names = (list ? p.userGroup : [p.userGroup]).map(String).slice(0, 2000);
    const lock = lock_();
    try {
      groupsNow_();  // groups-migration
      rightsNow_();  // rights-migration
      const gs = groupState_(), d = gs.defs.find(x => x.id === g);
      if (!d) return {ok: false, error: 'group'};
      if (!can_(who, d.rights.length ? 'grant' : 'players', INST_SCOPE_)) return {ok: false, error: 'token'};
      if (d.rights.length) {
        if (list) return {ok: false, error: 'input'};
        const u = row_(names[0]); if (!u) return {ok: false, error: 'user'};
        if (archived_(u.v)) return {ok: false, error: 'archived'};
        const name = String(u.v[0]), self = selfOf_(who, u.v);
        if (!grantAt_(who, d.rights)) return {ok: false, error: 'token'};
        // A leave that would empty a seat hands it over to heir (heirOf_), or stops (rightsWrite_: 'last').
        const heir = p.on ? null : heirOf_(p, who, 'leave ' + g + ' ' + lc_(name));
        if (heir && heir.error) return heir;
        const n = (p.on ? rightsWrite_(who.id, {join: g, name: name, h: u.v[6], self: self}) : rightsWrite_(who.id, {leave: g, name: name, self: self, heir: heir})) === 'ok' ? 1 : 0;
        boardsDrop_();
        return {ok: true, group: g, n: n, members: groupState_().rows.filter(r => r[0] === g).length};
      }
      if (!list && !row_(names[0])) return {ok: false, error: 'user'};
      const n = groupSet_(ra, names, g, !!p.on);
      boardsDrop_();
      return {ok: true, group: g, n: n, members: groupState_().rows.filter(r => r[0] === g).length};
    } finally { lock.releaseLock(); }
  }
  // The groups themselves (groupDo_): make, rename or set, give or take rights, delete an empty one.
  if (p.groupMake || p.groupEdit || p.groupDrop) {
    const lock = lock_();
    try {
      groupsNow_();  // groups-migration
      rightsNow_();  // rights-migration
      return groupDo_(p, who);
    } finally { lock.releaseLock(); }
  }
  // {mergePlan: {from, into}, token} → {ok, join, drop, admin} (mergePlan_): what a merge of from into into would change
  // to the groups and the rights, for the warning before it. A read: nothing written. Errors: user, archived.
  if (p.mergePlan) {
    const m = p.mergePlan || {}, a = row_(String(m.from || '')), b = row_(String(m.into || ''));
    if (!a || !b || a.r === b.r) return {ok: false, error: 'user'};
    if (archived_(a.v) || archived_(b.v)) return {ok: false, error: 'archived'};
    return Object.assign({ok: true}, mergePlan_(String(a.v[0]), String(b.v[0])));
  }
  // {userStart: name,
  // s: subject id, c: answer, token} changes the player's answer to the subject's first-launch question (core.js
  // startAdminSet: a choice event appended, via 'admin', every earlier one kept), under the script lock as a progress save,
  // and writes the copy with the revision bumped: a device that read the copy before is answered 'stale' at its next save,
  // reads this one again and merges it (core.js startUnion: the latest answer wins), so no device's copy brings the former
  // answer back. Answers {ok, rev, start: the new record}; error 'input' (an unknown subject or answer), 'user',
  // 'archived', 'none' (no answer saved for that subject: the player is asked on their device).
  if (p.userStart) {
    const sid = String(p.s || ''), c = String(p.c || '');
    if (!CORE_.SUBJECTS.some(S => S.id === sid && S.start) || !CORE_.CHOICE.opts.some(o => o[0] === c)) return {ok: false, error: 'input'};
    const lock = lock_();
    try {
      const u = row_(String(p.userStart)); if (!u) return {ok: false, error: 'user'};
      if (archived_(u.v)) return {ok: false, error: 'archived'};  // an archive is read-only
      const name = String(u.v[0]), cur = readData_(name, String(u.v[7] || ''));
      let data = {}; try { data = JSON.parse(cur.json || '{}') || {}; } catch (e) {}
      const out = CORE_.startAdminSet(data, sid, c, Date.now());
      if (!out) return {ok: false, error: 'none'};
      const json = JSON.stringify(out.data);
      writeData_(name, json, cur.rev + 1);
      ra.getRange(u.r, 8).setValue(json.length < CHUNK ? json : '@' + DATA_TAB);
      return {ok: true, rev: cur.rev + 1, start: out.start};
    } finally { lock.releaseLock(); }
  }
  // {statsExclude: admin id, on: true|false, token} leaves a player or a device not signed in out of the
  // statistics, or counts them again (sxPut_); the photo stats are recomputed and the Analyses report refitted
  // (rosterChanged_). Answers {ok, excluded: every id left out}.
  if (p.statsExclude) {
    const id = String(p.statsExclude);
    if (!SX_ID.test(id)) return {ok: false, error: 'input'};
    const lock = lock_();
    try {
      if (sxPut_(id, !!p.on)) rosterChanged_();
      return {ok: true, excluded: [...sxSet_()]};
    } finally { lock.releaseLock(); }
  }
  if (p.userData) {
    const u = row_(String(p.userData)); if (!u) return {ok: false, error: 'user'};
    const d = readData_(String(u.v[0]), String(u.v[7] || '')), data = JSON.parse(d.json);
    if (data && typeof data === 'object') delete data._acct;  // the generation stays the sheet's (userMerge keeps into's)
    return {ok: true, rev: d.rev, data: data};
  }
  // {anonDelete: [anonymous ids], token} deletes every answer of those ids among the rows without a name (devices that
  // never signed in, accounts deleted with their answers kept): test runs and junk. Never a named player's answers.
  if (Array.isArray(p.anonDelete)) {
    const ids = new Set(p.anonDelete.map(String).slice(0, 500)), salt = anonSalt_();
    const lock = lock_();
    try {
      const sh = ss.getSheetByName('Answers'); if (!sh || sh.getLastRow() < 2) return {ok: true, answers: 0};
      const v = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(), hit = {}, nd = nameDevs_(), devs = new Set();
      let n = 0;
      for (let i = v.length - 1; i >= 0; i--) {
        const w = String(v[i][0]);
        if (!/^~(anon|deleted) /.test(w)) continue;
        if (!(w in hit)) hit[w] = ids.has(aid_(w, salt));
        if (hit[w]) { if (nd[i] && nd[i][1]) devs.add(nd[i][1]); sh.deleteRow(i + 2); n++; }
      }
      cardsDrop_(devs);  // their devices' cards seen and comparisons opened too, unless a player's answers come from the device
      Object.keys(hit).forEach(w => hit[w] && rplDrop_(w));  // their full replay records too (every subject's)
      // Their page summaries too (ids are the admin's, as the Pages tab keeps them); never a named player's.
      const named = new Set(ss.getSheetByName('RAs') && ra.getLastRow() > 1 ? ra.getRange(2, 1, ra.getLastRow() - 1, 1).getValues().map(r => aid_(String(r[0]), salt)) : []);
      pagesDrop_(new Set([...ids].filter(x => !named.has(x))));
      [...ids].filter(x => SX_ID.test(x) && !named.has(x)).forEach(x => sxPut_(x, false));  // no row left for ids with no answer
      statsSubjects_().forEach(sid => { try { CacheService.getScriptCache().remove(statsKey17_(sid)); } catch (e) {} });  // every subject's
      if (n) statsDirty_(true);  // the pooled stats' snapshot without them, rebuilt
      return {ok: true, answers: n};
    } finally { lock.releaseLock(); }
  }
  if (p.userDelete || p.userMerge || p.userArchive) {
    const lock = lock_();
    try {
      groupsNow_();  // groups-migration
      rightsNow_();  // rights-migration: the account's roles are its groups' before it changes
      // {userArchive: {from, into}, token} → the player's record moves to an archive name (to keep an account played
      // under old rules apart and start over under the name): RAs row, saved progress, By genus, answers and reports,
      // marked Board -2 (ARCHIVED). An archive is kept, never used in normal operation (liveRows_). The code hash is tied
      // to the name (hash_), so the app no longer opens it. The old name is not marked removed: a new sign-in may start a
      // new account there; a device still signed in with it is told the record was archived (sync.js).
      if (p.userArchive) {
        // The archive name is a new name (REE-35): NFC and cut whole (core.js nameClean), never with an invisible
        // character (reserved, why invisible) nor looking like a taken name (exists, why lookalike: nameIssue_).
        const m = p.userArchive || {}, a = row_(String(m.from || '')), into = CORE_.nameClean(m.into || '');
        if (!a || !into) return {ok: false, error: 'user'};
        if (CORE_.reservedName(into)) return {ok: false, error: 'reserved'};  // no archive under a reserved name either
        if (CORE_.nameHidden(into)) return {ok: false, error: 'reserved', why: 'invisible'};
        if (archived_(a.v)) return {ok: false, error: 'archived'};
        if (row_(into)) return {ok: false, error: 'exists'};
        if (nameIssue_(ra, into)) return {ok: false, error: 'exists', why: 'lookalike'};
        // A handover's confirmation names all the archive does: the account and its archive name.
        const from = String(a.v[0]), heir = heirOf_(p, who, 'archive ' + acctKey_(a.v) + ' into ' + lc_(into));
        if (heir && heir.error) return heir;
        rightsGone_(from, who.id, {heir: heir});  // an archive holds no right and is in no group (rule D7): the name is free again at once, so a right kept by name would pass to whoever takes it
        adminDrop_(a.v[6]);  // an archive is no longer the admin's account
        ra.getRange(a.r, 1).setValue(safe_(into));
        ra.getRange(a.r, 10).setValue(ARCHIVED);
        relabel_(DATA_TAB, 1, from, into);
        relabel_('By genus', 1, from, into);
        const answers = relabel_('Answers', 1, from, into), reports = relabel_('Reports', 2, from, into);
        pagesMove_(from, into);
        // Names merged into it before point to the archive too (Removed's Into): a device still signed in with one of
        // them must not log into the new account under the old name.
        relabel_('Removed', 3, from, into);
        redact_(from, into);  // its name in the log tabs follows it, so deleting the archive leaves none
        sxMove_(from, into);  // its answers stay out of the statistics if they were
        rplDrop_(from);  // the replays (every subject's) are made again under the new name when asked
        rosterChanged_();  // the caches and the Analyses report
        return {ok: true, answers: answers, reports: reports};
      }
      if (p.userDelete) {
        const u = row_(String(p.userDelete)); if (!u) return {ok: false, error: 'user'};
        // A handover's confirmation names all the delete does: the account and whether its answers go too.
        const name = String(u.v[0]), heir = heirOf_(p, who, 'delete ' + acctKey_(u.v) + (p.answers ? ' answers' : ''));
        if (heir && heir.error) return heir;
        const out = deleteAccount_(name, !!p.answers, who.id, {heir: heir});
        removed_(name, u.v[6], '');
        return out;
      }
      const m = p.userMerge || {}, a = row_(String(m.from || '')), b = row_(String(m.into || ''));
      if (!a || !b || a.r === b.r || !m.data || typeof m.data !== 'object') return {ok: false, error: 'user'};
      m.data = CORE_.idCopy(m.data, CORE_.idKept);  // the copy's units in the form the sheet keeps
      if (archived_(a.v) || archived_(b.v)) return {ok: false, error: 'archived'};  // an archive is never merged
      const from = String(a.v[0]), into = String(b.v[0]), cur = readData_(into, String(b.v[7] || ''));
      if (typeof m.at === 'number' && m.at !== cur.rev) return {ok: false, error: 'stale', rev: cur.rev};
      // Its rights go first, never to into (rule D7; a right is given, not merged): its groups with rights, and the
      // admin list; a row that cannot be written stops the merge before anything else changes. The merged name's groups
      // without rights join the kept name's (each once); the kept name keeps its own too.
      // A handover's confirmation names all the merge does: both accounts (Codex on #1662: another kept account previewed).
      const plan = mergePlan_(from, into), heir = heirOf_(p, who, 'merge ' + acctKey_(a.v) + ' into ' + acctKey_(b.v));
      if (heir && heir.error) return heir;
      rightsWrite_(who.id, {removed: from, heir: heir});
      plan.join.forEach(g => groupSet_(ra, [into], g, true));
      groupsLeave_(from);  // only once the kept name joined them, so a retry after a failure finds them
      adminDrop_(a.v[6]);  // the merged-away account is no longer the admin's (the kept one becomes it at the admin's next read)
      // The merged progress is no replay of both logs (core.js mergeUsers drops it too): no rules version, so the
      // account's devices ask for the replay of the whole merged history (replay_).
      delete m.data['reefid-sync-coral-rv'];
      delete m.data['imr-coral-rv'];  // rename-app: keep (its name before the rename to IMR Reef ID, v33)
      CORE_.SUBJECTS.forEach(S => delete m.data[CORE_.subjKey(S.id, 'rv')]);  // every subject's (fish's too: its own rules versions)
      let curData = {}; try { curData = JSON.parse(cur.json || '{}') || {}; } catch (e) {}
      if (curData._acct) m.data._acct = curData._acct; else delete m.data._acct;  // the kept account's generation
      const json = JSON.stringify(m.data);
      writeData_(into, json, cur.rev + 1);
      ra.getRange(b.r, 2).setValue(new Date()); ra.getRange(b.r, 8).setValue(json.length < CHUNK ? json : '@' + DATA_TAB);
      const answers = relabel_('Answers', 1, from, into), reports = relabel_('Reports', 2, from, into);
      pagesMove_(from, into);
      sxMove_(from, '');  // the kept name's choice holds for the answers it takes
      ['RAs', DATA_TAB, 'By genus'].concat(rplTabs_()).forEach(t => dropRows_(t, from));  // every subject's replay
      redact_(from, into);  // its name in the log tabs becomes the name it joined
      relabel_('Removed', 3, from, into);  // names merged into from earlier now point to into
      removed_(from, a.v[6], into);
      rosterChanged_();
      return {ok: true, rev: cur.rev + 1, answers: answers, reports: reports, join: plan.join, drop: plan.drop, admin: plan.admin};
    } finally { lock.releaseLock(); }
  }
  // The list, with each player's numbers from the Answers and Reports tabs.
  // id: the player's anonymous id, the one ?answers=1 and ?stats=1 use, so the admin's player list can join the two.
  // Archives apart, archived: [{name, id, time (the record's last save), answers, reports}], read-only in the admin.
  // Every map by player has no prototype (a player named constructor or __proto__ is a player like any other).
  const out = {ok: true, users: [], removed: [], archived: []}, by = Object.create(null), dcol = Object.create(null), salt = anonSalt_(), arch = Object.create(null), hh = Object.create(null);
  liveRows_(false).forEach(r => { const a = {name: String(r[0]), id: aid_(String(r[0]), salt), time: new Date(r[1]).getTime() || 0, answers: 0, reports: 0}; out.archived.push(a); arch[lc_(a.name)] = a; });
  liveRows_().forEach(r => {
    const u = {name: String(r[0]), id: aid_(String(r[0]), salt), updated: new Date(r[1]).getTime() || 0, learned: Number(r[2]) || 0, seen: Number(r[3]) || 0, total: Number(r[4]) || 0,
      review: String(r[5] || ''), board: r[9] === '' ? 1 : Number(r[9]), answers: 0, right: 0, first: 0, last: 0, days: 0, modes: {}, recent: [0, 0], mix: [], reports: 0, size: String(r[7] || '').length};
    out.users.push(u); by[lc_(u.name)] = u; dcol[lc_(u.name)] = String(r[7] || ''); hh[lc_(u.name)] = String(r[6]);
  });
  // The replayed subject's answers (the corals'): its mix-ups name its genera.
  const an = ss.getSheetByName('Answers'), days = Object.create(null), mixes = Object.create(null), last50 = Object.create(null), all = an && an.getLastRow() > 1 ? logRows_(an, SUBJ_COL + 1) : [];
  all.filter(replayed_).forEach(r => {
    const u = by[lc_(r[0])]; if (!u) { const a = arch[lc_(r[0])]; if (a) a.answers++; return; }
    const t = new Date(r[1]).getTime() || 0, ok = Number(r[4]) ? 1 : 0, mode = String(r[5]).split('|')[0] || '?', k = lc_(u.name);
    u.answers++; u.right += ok; if (t && (!u.first || t < u.first)) u.first = t; if (t > u.last) u.last = t;
    (days[k] = days[k] || {})[Utilities.formatDate ? Utilities.formatDate(new Date(t), 'GMT+8', 'yyyy-MM-dd') : new Date(t + 8 * 36e5).toISOString().slice(0, 10)] = 1;
    const md = u.modes[mode] = u.modes[mode] || [0, 0]; md[0]++; md[1] += ok;
    (last50[k] = last50[k] || []).push([t, ok]);
    if (!ok && r[3] && r[3] !== r[2]) { const x = (mixes[k] = mixes[k] || {}), key = r[2] + '|' + r[3]; x[key] = (x[key] || 0) + 1; }
  });
  Object.keys(by).forEach(k => { const u = by[k];
    u.days = Object.keys(days[k] || {}).length;
    const L = (last50[k] || []).sort((a, b) => a[0] - b[0]).slice(-50); u.recent = [L.length, L.reduce((t, x) => t + x[1], 0)];
    u.mix = Object.keys(mixes[k] || {}).map(x => x.split('|').concat([mixes[k][x]])).sort((a, b) => b[2] - a[2]).slice(0, 5); });
  // Each player's photo exposure in every subject with game photos (exposure_): ex {subject id: [seen, of, hit, asked, units]}.
  exposure_(all, by);
  const rp = ss.getSheetByName('Reports');
  if (rp && rp.getLastRow() > 1) rp.getRange(2, 2, rp.getLastRow() - 1, 1).getValues().forEach(r => { const u = by[lc_(r[0])] || arch[lc_(r[0])]; if (u) u.reports++; });
  const rm = ss.getSheetByName('Removed');
  if (rm && rm.getLastRow() > 1) out.removed = rm.getRange(2, 1, rm.getLastRow() - 1, 4).getValues().filter(r => r[0]).map(r => ({name: String(r[0]), into: String(r[2] || ''), time: new Date(r[3]).getTime() || 0})).reverse();
  // The subjects in beta each player's groups open; gids, the ids of their groups, and every group's settings
  // (groupDefs: [{id, n, board, beta, at, rights}], in the order they were made); roff, the ids of their groups with
  // rights whose membership's code hash is not the account's (rights off until they are added again; never the hash).
  const gs = groupState_(), gm = groupMap_(gs), R = rightsIds_(gs), off = Object.create(null);
  gs.rows.forEach(r => { const k = lc_(r[1]); if (R[r[0]] && r[2] !== hh[k]) (off[k] = off[k] || []).push(r[0]); });
  out.users.forEach(u => { const k = lc_(u.name), g = gm[k]; u.groups = g ? g.groups : []; u.gids = g ? g.gids : []; u.roff = off[k] || []; });
  out.groupDefs = gs.defs;
  replayedAll_(out.users, dcol);
  out.excluded = [...sxSet_()];  // the ids left out of the statistics
  return out;
}
// Photo exposure (docs/LEARNING.md "Photo exposure"; docs/reviews/2026-11-06-photo-exposure-study.md): the
// admin's player list gives each player's photo exposure per subject, ex: {subject id: [seen, of, hit, asked, units]}
// (core.js exposureOf over that subject's rows, core.js subjRows): Seen % = seen / of, the distinct game photos they have
// been shown out of the game photos of the units they have met; Spread % = hit / asked, in time order, of the questions
// on a unit asked while it still had game colonies they had never been shown, the share that showed one. The game photos
// are each subject's units' as its games draw them (pools_). A subject whose files cannot be read gets no ex; a player
// with no answer in a subject has none for it. Computed at each list from the Answers tab: nothing is stored.
function exposure_(rows, by){
  const pools = pools_();
  CORE_.SUBJECTS.forEach(S => {
    if (!pools[S.id]) return;
    // A row logged before word_ refused ids named like Object.prototype's members (a unit
    // constructor) is left out, and a subject whose exposure fails anyway gets none: the list is served all the same.
    let E = {};
    try { E = CORE_.exposureOf(CORE_.subjRows(rows, S.id).filter(r => !protoRow_(r)).map(CORE_.idRowKept).map(r => [lc_(r[0]), new Date(r[1]).getTime() || 0, String(r[2]), String(r[3]), Number(r[4]) ? 1 : 0, String(r[5]), String(r[6])]), pools[S.id]); } catch (e) { return; }
    Object.keys(E).forEach(k => { if (by[k]) (by[k].ex = by[k].ex || {})[S.id] = E[k]; });
  });
}
// Each subject's game photos per unit, grouped by colony (core.js unitPool over the site's files its SUBJECTS pool names,
// read from GitHub main, each file once per request): {subject id: pool}, cached 6 hours per subject (pool4<id>, cut in
// parts by cacheBigPut_: the corals' about 43 KB, the fish's about 670 KB, the sea slugs' about 110 KB, over the script
// cache's 100 KB a value). A subject whose files cannot be read is left out, and not asked again for 10 minutes.
// only: true, the cached pools alone, nothing fetched (an answer's write: photoAlert_); a subject id, that subject's
// pool fetched when not cached, the others from the cache only. ups: an object given gets each
// subject's parent units, cached with its pool (unitUp_: a fish genus or species to its family; photoCheck_).
function pools_(only, ups){
  const c = CacheService.getScriptCache(), out = {}, files = {};
  const site_ = name => (name in files ? files[name] : (files[name] = mainJson_(name)));  // in either form of the unit ids (mainJson_)
  CORE_.SUBJECTS.filter(S => S.pool).forEach(S => {
    const k = 'pool4' + ckey_(S), hit = cacheBigGet_(c, k);  // pool4: with the scientific species units' parents too (unitUp_)
    if (hit) { try { const v = JSON.parse(hit); if (v && v.p) { out[S.id] = v.p; if (ups) ups[S.id] = v.u || {}; } return; } catch (e) {} }
    if (only === true || (only && only !== S.id)) return;
    let P = null, U = {};
    try { const F = S.pool.files.map(site_); P = CORE_.unitPool(S, F); if (P) U = unitUp_(F[0]); } catch (e) { P = null; }
    if (!P || !Object.keys(P).length) { try { c.put(k, 'null', 600); } catch (e) {} return; }
    out[S.id] = P;
    if (ups) ups[S.id] = U;
    try { cacheBigPut_(c, k, JSON.stringify({p: P, u: U}), 21600); } catch (e) {}
  });
  return out;
}
// A value over the script cache's 100 KB a value (Apps Script CacheService) is put in parts of CACHE_PART
// characters (at most 3 bytes each in UTF-8: under 100 KB), k + '#' + i, then k as '#<parts>'; one part gone and it is
// read as missing (null), so the caller builds it again. A short value is put as it is (a value never starts with '#').
const CACHE_PART = 32000;
function cacheBigPut_(c, k, v, ttl){
  if (v.length <= CACHE_PART) { c.put(k, v, ttl); return; }
  const parts = {};
  let n = 0;
  for (let i = 0, j = 0; i < v.length; i = j) {
    j = Math.min(v.length, i + CACHE_PART);
    if (j < v.length && /[\ud800-\udbff]/.test(v.charAt(j - 1))) j--;  // never a character cut in two
    parts[k + '#' + n++] = v.slice(i, j);
  }
  c.putAll(parts, ttl);
  c.put(k, '#' + n, ttl);  // last: a reader never takes the parts before they are all in
}
function cacheBigGet_(c, k){
  const v = c.get(k);
  if (!v || v.charAt(0) !== '#') return v;
  const keys = Array.from({length: Number(v.slice(1)) || 0}, (_, i) => k + '#' + i), got = keys.length ? c.getAll(keys) : {};
  return keys.length && keys.every(x => typeof got[x] === 'string') ? keys.map(x => got[x]).join('') : null;
}
// A subject's units above the ones its pool holds, from its first pool file: fish.json's genera (g:Chromis) and
// species (by sheet id, s:Chromis ternatensis, by id, and by unit id, s:s084: core.js treeSpUnits) to their family
// (f:Damselfishes), the unit the fish pool groups its photos under (core.js unitPool); a species by its scientific
// name (core.js spUnitId sci: sci:s084, sci:xgoniobranchussp5) to its genus, the level it hangs from (core.js LEVELS),
// which is the pool's unit for the sea slugs and the family's genus for the fish (photoCheck_ walks up); {} for a file
// without them (the corals' data.json).
function unitUp_(F){
  const up = Object.create(null);
  if (!F || !Array.isArray(F.genera)) return up;
  F.genera.forEach(g => { if (g && g.id && g.family) up[g.id] = g.family; });
  const sub = CORE_.idSubjectOf(F);  // the species units are spelt as the file's own ids are (core.js spUnitId)
  (F.species || []).forEach(x => {
    const fam = x && (x.family || up['g:' + String(x.name || '').split(' ')[0]]);
    if (!fam) return;
    if (x.id) up[x.id] = up[CORE_.spUnitId('cn', x.id, sub)] = fam;
    if (x.name) up['s:' + x.name] = fam;
    if (x.id && x.genus && up[x.genus]) up[CORE_.spUnitId('sci', x.id, sub)] = x.genus;
  });
  return up;
}
// The server-side check that an answer's photos belong to the unit shown (docs/SECURITY.md): every
// subject's game photos (pools_, the compact list the games draw from) as {at: {photo: ['subject|unit', …]},
// up: {subject id: its parent units, unitUp_}, n: how many subjects' pools it holds}; null when no pool could be read
// (then no answer is checked).
function photoIdx_(only){
  const up = Object.create(null), pools = pools_(only, up), at = Object.create(null);
  Object.keys(pools).forEach(sid => Object.keys(pools[sid]).forEach(u => pools[sid][u].forEach(c => c.forEach(f => (at[f] = at[f] || []).push(sid + '|' + u)))));
  return Object.keys(at).length ? {at, up, n: Object.keys(pools).length} : null;
}
// An answer's photos against the unit it shows: 'ok' when one of them is a game photo of that unit in that subject, or is
// named after it (a coral photo's file starts with its genus: an older app, a photo given to another genus since), or the
// answer has no photo; 'other' when none is and one at least is a game photo of another unit or subject (a fish photo
// under a coral genus); 'unknown' when no photo is in any pool (out of play now, renamed, made up). Only 'other' is
// flagged: such an answer is logged and counts for the player as any other, and only rates no photo (stats_).
// The unit is also taken as the subject renamed it (core.js renamedId: an old fish entry t01 is f:Damselfishes) and as
// the units above it (unitUp_, up to three levels: a fish genus g:Chromis or species s:Chromis ternatensis is its
// family's, whose photos the fish pool groups; a species by its scientific name, sci:s084, its genus's, and so its
// family's for the fish).
function photoCheck_(idx, sid, unit, fs){
  if (!idx || !fs.length) return 'ok';
  unit = CORE_.idKept(unit, sid);  // in the form the pools are kept in (a switched subject's: the scheme's)
  // (own: the name a photo's file starts with, the unit's as it was before the scheme: a coral photo is named after its genus)
  const S = CORE_.SUBJECTS.find(x => x.id === sid), up = own_(idx.up, sid) || {}, own = lc_(CORE_.idDown(unit)), keys = [];
  const add = x => { if (typeof x === 'string' && x && keys.indexOf(sid + '|' + x) < 0) keys.push(sid + '|' + x); };
  [unit, CORE_.renamedId(S, unit)].forEach(u => { for (let x = u, i = 0; i < 4 && typeof x === 'string' && x; i++, x = own_(up, x)) add(x); });
  let other = 0;
  for (let i = 0; i < fs.length; i++) {
    const at = own_(idx.at, fs[i]);
    if ((Array.isArray(at) && at.some(x => keys.indexOf(x) >= 0)) || lc_(fs[i].split('-')[0]) === own) return 'ok';
    if (Array.isArray(at)) other++;
  }
  return other ? 'other' : 'unknown';
}
// o's own entry k (never an inherited member: a parsed cache value has Object's prototype), else undefined.
const own_ = (o, k) => (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
// On write: a send whose answers show photos of another unit (photoCheck_ 'other', against the pools already cached:
// nothing is fetched under the script lock) is logged as it is, never refused (an old app or a photo moved since must
// lose nothing), and the first such send of each 6-hour window per sender is written to the Alerts tab under the
// sender's admin id (aid_), never a name.
function photoAlert_(name, rows){
  const idx = photoIdx_(true);
  if (!idx) return;
  const n = rows.filter(r => photoCheck_(idx, String(r[17] || CORE_.SUBJECTS[0].id), String(r[2]), String(r[6]).split(/\s+/).filter(Boolean)) === 'other').length;
  if (!n) return;
  const id = aid_(name), c = CacheService.getScriptCache(), k = 'photochk:' + id + ':' + Math.floor(Date.now() / 216e5);
  if (c.get(k)) return;
  c.put(k, '1', 21600);
  sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), safe_('photos not of the unit shown: ' + id + ' (' + n + ' of ' + rows.length + ' answers)')]);
}
// So the admin's Players page need not read every player's saved copy, one call each, on a phone: each player of the
// list gets rp: [progress %, learned, the saved copy's progress %],
// the full replay of their log as the admin showed it (core.js replayProgress over their rows since their last reset,
// with their first-launch answer, the photo memory and pooled confusions of stats_; then replayedOf with their saved
// copy, pctOf over the one 45-genus scale (scale_: the app's global %, rule L6) and learnedOf over the slate). Computed here once (rule L12): the replay record is the one the
// Replayed tab keeps (replay_), reused while the rules, the player's row count and reset are the same, made and stored
// otherwise. No rp without data.json (gen_) or for a broken saved copy: the admin then reads that player's copy itself.
function replayedAll_(users, dcol){
  const gen = gen_(), list = slate_(), stM = subjSt_(CORE_.replaySubject());  // its structure stamp ('' none)
  if (!gen || !list || !users.length || stM === null) return;
  const scale = scale_() || list;
  // The pooled stats from the snapshot (statsServed_), else stats_.
  const ss = SpreadsheetApp.getActiveSpreadsheet(), st = statsServed_() || stats_(), big = Object.create(null), mine = Object.create(null), cached = Object.create(null);  // by player, no prototype
  const dt = ss.getSheetByName(DATA_TAB);
  if (dt && dt.getLastRow() > 1) dt.getRange(2, 1, dt.getLastRow() - 1, dt.getLastColumn()).getValues().forEach(r => { big[lc_(r[0])] = r.slice(2).map(String).join(''); });
  answerRows_().forEach(r => { const k = lc_(r[0]); if (k) (mine[k] = mine[k] || []).push(r); });
  const sh = sheet_(rplTab_(CORE_.replaySubject()), RPL.HEAD);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues().forEach((r, i) => { cached[lc_(r[0])] = {at: i + 2, r: r}; });
  users.forEach(u => {
    const k = lc_(u.name);
    let data, P;
    try {
      const h = dcol[k] || '', json = big[k] !== undefined ? big[k] : h && h !== '@' + DATA_TAB ? h : '{}';
      data = JSON.parse(json || '{}');
      P = JSON.parse(dataKey_(data, 'progress') || '{}');
    } catch (e) { return; }
    if (!P || typeof P !== 'object') return;
    // (a copy saved before the subject was switched is read as the scheme's, as the replay is: core.js renameUnits)
    if (CORE_.idSwitched(CORE_.replaySubject())) P = CORE_.renameUnits(CORE_.subjectOf(CORE_.replaySubject()), P);
    // Under the structure stamp in force (the Replayed tab's cache identity, rplSince_, as replay_ keys it)
    const since = resetOf_(data), start = startOf_(data), fp = CORE_.startFp(start), sinceKey = rplSince_(since, start, stM),
      rows = onceById_((mine[k] || []).filter(r => (new Date(r[1]).getTime() || 0) > since)).map(r => rowOf_(k, r)), n = rows.length, c = cached[k];
    let rec = null;
    if (c && Number(c.r[1]) === CORE_.RV && Number(c.r[2]) === n && String(c.r[3]) === sinceKey) {
      try { rec = JSON.parse(c.r.slice(5).map(String).join('') || '{}'); } catch (e) { rec = null; }
    }
    if (!rec) {
      // The player's own entry only (a player named constructor never takes the map's inherited member).
      const R = CORE_.replayProgress(rows, {gen: gen, mem: st.mem, conf: st.conf, fmt: st.fmt || {}, gd: st.gd, photos: st.photos, starts: start ? {[k]: start} : {}}),
        rep = Object.prototype.hasOwnProperty.call(R, k) ? R[k] : null;
      rec = rep ? rep.P : {};
      const json = JSON.stringify(rec), parts = [];
      for (let i = 0; i < json.length; i += CHUNK) parts.push(safe_(json.slice(i, i + CHUNK)));
      const at = c ? c.at : sh.getLastRow() + 1, old = c ? c.r.length : 0, row = [safe_(u.name), CORE_.RV, n, fp || stM ? sinceKey : since, new Date()].concat(parts);
      while (row.length < old) row.push('');
      sh.getRange(at, 1, 1, row.length).setValues([row]);
      if (!c) cached[k] = {at: at, r: row};
    }
    const G = CORE_.replayedOf({P: rec}, P);
    u.rp = [CORE_.pctOf(G, scale), CORE_.learnedOf(G, list), CORE_.pctOf(P, scale)];
  });
}
// Self-update from GitHub, so the script redeploys without anyone (docs/ARCHITECTURE.md "Progress sync (Google
// Sheet)"; docs/decisions/2026-11-18-release-branch.md). A time trigger
// (installAutoUpdate, run once by hand in the editor) calls autoUpdate every 15 minutes: when tools/sync/Code.gs on the
// release branch carries a higher VERSION, the script replaces its own code with it (and its manifest with tools/sync/appsscript.json),
// saves a new version and points the existing web app deployment(s) at it, through the Apps Script API with the
// script's own OAuth token. The /exec URL never changes. Needs, once: the Apps Script API switched on in
// https://script.google.com/home/usersettings, the manifest's scopes accepted (running installAutoUpdate asks), and a
// first manual deploy of this version. A newer file without autoUpdate is never installed (it would end the updates);
// every attempt that does something is written to the "Deploy log" tab. Anyone who can push to the release branch can
// change this script, and only the merge train (tools/train.py, rule W26) pushes it: the script installs the code a
// green train tested, never a commit that reached main without the train
// (the admin's Publish, the Candidate photos workflow). While the branch does not exist (GitHub answers 404 for it, and
// only for that) the script reads main, so the first update that reads release cannot lose its way; any other answer
// (a 5xx, a rate limit, no network) is a failed read, never a reason to take main's code. One branch per run, and the
// manifest must be the one this code was released with (REE-349): Code.gs names the SHA-256 of its commit's
// tools/sync/appsscript.json (MANIFEST_SHA256, below; tools/check_versions.py fails a commit where they differ), and a
// run that installs reads both files from the branch and installs only when the manifest it read has that digest. A train
// that moves the branch between the two reads makes them differ: nothing is installed, one Deploy log line says so, and
// the next run reads both again. No API is asked, and the up-to-date runs read Code.gs alone. The data files the script
// reads (data.json, curation.json, the fish files) stay on main: they are data, and the admin's Publish and the photo
// workflow are how they change.
// An install saves at most one Apps Script version (REE-349, REE-234): the number is kept in AUTO_SAVED once saved, and
// the runs that finish an interrupted deployment reuse it instead of saving another, so a deployment call that keeps
// failing cannot use up the 200 versions Google keeps (about 96 runs a day).
const SELF_BRANCH = 'release', SELF_FALLBACK = 'main';
const MANIFEST_SHA256 = 'c64a6ab200671b2e20e8da042237b373b288a5fd7e09b08420db591f32f7cd9d';  // tools/sync/appsscript.json: python3 tools/sheet_version.py --digest
const selfRaw_ = branch => 'https://raw.githubusercontent.com/' + REPO + '/' + branch + '/tools/sync/';
// The SHA-256 of a text, as 64 lower-case hex digits (of its UTF-8 bytes).
const selfDigest_ = text => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
// The version saved for the update in progress, from AUTO_SAVED {v, ver}: the version deployed and the Apps Script version
// number saved for it; null when none.
function selfSavedGet_(){
  try { const s = JSON.parse(PropertiesService.getScriptProperties().getProperty('AUTO_SAVED') || 'null'); return s && typeof s.v === 'number' && typeof s.ver === 'number' ? s : null; } catch (e) { return null; }
}
// Run once by hand: makes the trigger, then checks right away that the Apps Script API answers this script (a project
// whose hidden Cloud project can't use the API fails here, with what to do, instead of at the first real update).
function installAutoUpdate(){
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'autoUpdate').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('autoUpdate').timeBased().everyMinutes(15).create();
  const r = UrlFetchApp.fetch('https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId() + '/content', {headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}, muteHttpExceptions: true});
  const msg = r.getResponseCode() === 200 ? 'Self-update ready: the Apps Script API answers. ' + autoUpdate()
    : 'Self-update NOT ready: the Apps Script API answered ' + r.getResponseCode() + ' (' + r.getContentText().slice(0, 200) + '). Check that the API is on in script.google.com/home/usersettings, else link a Google Cloud project with the Apps Script API enabled (see HANDOVER).';
  sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), msg.slice(0, 500)]);
  Logger.log(msg);
  return msg;
}
// Each run is timed (the Timings tab: timStart_, timEnd_), and trims that tab (timTrim_) whatever it did.
function autoUpdate(){
  timStart_(TIM.EVERY_TRIGGER);
  TIM_.op = 'trigger';
  try { return autoUpdate_(); } finally { timTrim_(); timEnd_(); }
}
function autoUpdate_(){
  const log = m => sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), String(m).slice(0, 500)]);
  try {
    let branch = SELF_BRANCH;  // the release branch, main only while that branch does not exist
    const get = f => UrlFetchApp.fetch(selfRaw_(branch) + f + '?t=' + Date.now(), {muteHttpExceptions: true});
    let src = get('Code.gs');
    if (src.getResponseCode() === 404) { branch = SELF_FALLBACK; src = get('Code.gs'); }
    if (src.getResponseCode() !== 200) return 'github ' + src.getResponseCode();
    const code = src.getContentText(), m = /const VERSION = (\d+);/.exec(code), v = m ? Number(m[1]) : 0;
    let man = null;
    // AUTO_PENDING: a version whose code is already in place but whose deployment did not finish (a failed /versions or
    // /deployments call). The code running now is then that version, so it must finish the deployment, not skip it.
    const props = PropertiesService.getScriptProperties(), pending = Number(props.getProperty('AUTO_PENDING') || 0);
    if (v <= VERSION && !pending) { try { once_(log); } finally { codesRun_(log); boardWarmRun_(log); statsFoldRun_(log); selfVersionsRun_(log); selfServeRun_(log); } return 'up to date (v' + VERSION + ')'; }
    if (v > VERSION && code.indexOf('function autoUpdate(') < 0) { log('v' + v + ' not installed: it has no autoUpdate'); return 'skipped'; }
    if (v > VERSION) {
      // The manifest this code was released with (REE-349): install only when the manifest read has the digest the code
      // names; a branch that moved between the two reads fails that, and the next run reads both again.
      const want = /^const MANIFEST_SHA256 = '([0-9a-f]{64})';/m.exec(code);
      if (!want) { log('v' + v + ' not installed: it names no manifest digest (MANIFEST_SHA256)'); return 'skipped'; }
      man = get('appsscript.json');
      const mc = man.getResponseCode();
      if (mc !== 200) { log('v' + v + ' not installed: GitHub answered ' + mc + ' for appsscript.json; the next run asks again'); return 'github ' + mc; }
      const got = selfDigest_(man.getContentText());
      if (got !== want[1]) {
        log('v' + v + ' not installed: the manifest read (' + got.slice(0, 7) + ') is not the one this code names (' + want[1].slice(0, 7) + '), the branch moved between the two reads; the next run reads both again');
        return 'not installed (manifest does not match)';
      }
    }
    const api = selfApi_;
    let saved = selfSavedGet_(), ver = null, reused = false;
    if (v > VERSION) {
      const files = api('get', '/content').files || [], js = files.filter(f => f.type === 'SERVER_JS');
      if (js.length !== 1) { log('v' + v + ' not installed: expected one script file, found ' + js.length); return 'skipped'; }
      props.setProperty('AUTO_PENDING', String(v));
      props.deleteProperty('AUTO_SAVED');  // a version saved for earlier code is not this code's
      saved = null;
      api('put', '/content', {files: files.map(f => ({name: f.name, type: f.type,
        source: f.type === 'SERVER_JS' ? code : f.name === 'appsscript' ? man.getContentText() : f.source}))});
    }
    const dv = Math.max(v, pending);
    // An update already saved as an Apps Script version (the deployment failed after it) is deployed again from that
    // version, never saved again: a failing deployment would otherwise save one version every run. A version a person
    // deleted since (404) is saved again.
    if (saved && saved.v === dv && VERSION === dv) {
      try { api('get', '/versions/' + saved.ver); ver = {versionNumber: saved.ver}; reused = true; }
      catch (e) { if (e.status !== 404) throw e; props.deleteProperty('AUTO_SAVED'); }
    }
    if (!ver) {
      ver = api('post', '/versions', {description: 'v' + dv + ' from GitHub ' + branch});
      props.setProperty('AUTO_SAVED', JSON.stringify({v: dv, ver: ver.versionNumber}));
    }
    const deps = (api('get', '/deployments').deployments || []).filter(d => d.deploymentConfig && d.deploymentConfig.versionNumber && (d.entryPoints || []).some(e => e.entryPointType === 'WEB_APP'));
    const before = deps.map(d => d.deploymentConfig.versionNumber);  // what they served until now (selfServeStart_)
    deps.forEach(d => api('put', '/deployments/' + d.deploymentId, {deploymentConfig: {versionNumber: ver.versionNumber, manifestFileName: 'appsscript', description: 'v' + dv + ' (auto)'}}));
    props.deleteProperty('AUTO_PENDING'); props.deleteProperty('AUTO_SAVED');
    log('deployed v' + dv + ' as version ' + ver.versionNumber + ' (' + deps.length + ' web app deployment' + (deps.length === 1 ? '' : 's') + ')' + (v > VERSION ? '' : ', finishing an interrupted update' + (reused ? ' (version already saved)' : '')) + ', from ' + branch);
    try { selfVersionsSave_(selfVersionsCount_(), log); } catch (e) { log('version count: ' + e.message); selfVersionsFailed_(); }  // the deploy itself is done; the up-to-date runs try again
    let served = false;
    try { served = selfServeStart_(dv, ver.versionNumber, deps, before, log); } catch (e) { log('serving check: ' + e.message); }
    return 'deployed v' + dv + (served ? '' : ' (not verified serving)');
  } catch (e) {
    // Google's 429 at POST /versions is the version limit (RESOURCE_EXHAUSTED, "Cannot create more versions"): said plainly,
    // every run until it is fixed (AUTO_PENDING then finishes the update), and in the Alerts tab once a day.
    if (e.status === 429 && e.call === 'post /versions') {
      log('error: version limit reached: delete old versions in the Apps Script editor (Project history), ' + SELF_VERSIONS.MAX + ' of ' + SELF_VERSIONS.MAX + ' are kept; the next run then finishes the update');
      try { selfVersionsSave_(SELF_VERSIONS.MAX, () => {}); } catch (x) {}
      return 'error';
    }
    log('error: ' + e.message); return 'error';
  }
}
// The Apps Script API on this script, with its own OAuth token: the reply's JSON, or an Error carrying the HTTP status
// (status) and the call ('post /versions'), so a caller can tell the version limit from any other failure.
function selfApi_(method, path, body){
  const o = {method: method, headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}, muteHttpExceptions: true};
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  const r = UrlFetchApp.fetch('https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId() + path, o), s = r.getResponseCode();
  if (s >= 300) { const e = new Error(method.toUpperCase() + ' ' + path + ' ' + s + ': ' + r.getContentText().slice(0, 300)); e.status = s; e.call = method + ' ' + path.split('?')[0]; throw e; }
  return JSON.parse(r.getContentText() || '{}');
}
// The Apps Script version limit. Google keeps at most 200 versions a project, and every self-update saves one (about 10
// a day); at 200, POST /versions answers 429 and the script can no longer update itself (2026-11-22: 36 hours stuck at
// v218 until old versions were deleted by hand). The API can list versions but not delete one (projects.versions:
// create, get, list), so only a person can free them: the Apps Script editor, Project history. The script counts them
// after each deploy, and from the up-to-date runs at most every RECOUNT while no count is kept, the last one failed, or
// it is at WARN or over (so a clean-up is seen without waiting for the next deploy). At WARN or over it writes one line to the Alerts tab (the admin's To do > Alerts) and the
// Deploy log, at most once every ALERT, with the count and what to do; a 429 at POST /versions is counted as MAX. The
// last count is the Script Property AUTO_VERSIONS ({n, at, alerted, failed}: times in ms, n null before a good count), and while it is at WARN or over the
// public stats reply carries it as `vers` (doGet_), so the hourly Health check names the limit (tools/health.py): a
// number of versions, nothing about anyone.
const SELF_VERSIONS = {MAX: 200, WARN: 170, RECOUNT: 3600000, ALERT: 86400000, PAGE: 50, PAGES: 10};
function selfVersionsGet_(){
  try { const s = JSON.parse(PropertiesService.getScriptProperties().getProperty('AUTO_VERSIONS') || 'null'); return s && typeof s.at === 'number' ? s : null; } catch (e) { return null; }
}
// The number of versions the project keeps (GET /versions, page by page; PAGES pages at most, far past MAX).
function selfVersionsCount_(){
  let n = 0, tok = '';
  for (let i = 0; i < SELF_VERSIONS.PAGES; i++) {
    const r = selfApi_('get', '/versions?pageSize=' + SELF_VERSIONS.PAGE + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''));
    n += (r.versions || []).length;
    tok = r.nextPageToken || '';
    if (!tok) break;
  }
  return n;
}
// Keeps the count n; at WARN or over, the Alerts and Deploy log line (log) unless one was written less than ALERT ago.
function selfVersionsSave_(n, log){
  const now = Date.now(), was = selfVersionsGet_(), s = {n: n, at: now};
  if (n >= SELF_VERSIONS.WARN) {
    s.alerted = was && was.alerted || 0;
    if (now - s.alerted >= SELF_VERSIONS.ALERT) {
      s.alerted = now;
      const line = 'sheet script versions: ' + (n >= SELF_VERSIONS.MAX ? 'limit reached, ' + SELF_VERSIONS.MAX + ' of ' + SELF_VERSIONS.MAX + ': the self-update is stopped'
        : n + ' of ' + SELF_VERSIONS.MAX + ' kept, the self-update stops at ' + SELF_VERSIONS.MAX + ' (about 10 are used a day)')
        + '; delete old versions in the Apps Script editor (Project history)';
      try { sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), line]); } catch (e) {}
      log(line);
    }
  }
  PropertiesService.getScriptProperties().setProperty('AUTO_VERSIONS', JSON.stringify(s));
}
// A count that failed: the last good count kept (n, null when none), the try's time, `failed`, so the next try waits
// RECOUNT. Never throws.
function selfVersionsFailed_(){
  try { const was = selfVersionsGet_() || {}, s = {n: typeof was.n === 'number' ? was.n : null, at: Date.now(), failed: true};
    if (was.alerted) s.alerted = was.alerted;
    PropertiesService.getScriptProperties().setProperty('AUTO_VERSIONS', JSON.stringify(s)); } catch (e) {}
}
// From a run that finds the script up to date: counts when no count is kept yet (the install of the version that brought
// the count was finished by the updater before it, which counts nothing), when the last count failed, or while it was at
// WARN or over; never more than once every RECOUNT once a count or a try is kept (a failing API is not asked every run).
// A good count under WARN is only renewed by the next deploy. Never throws.
function selfVersionsRun_(log){
  const s = selfVersionsGet_();
  if (s && !s.failed && typeof s.n === 'number' && s.n < SELF_VERSIONS.WARN) return;
  if (s && Date.now() - s.at < SELF_VERSIONS.RECOUNT) return;
  try { selfVersionsSave_(selfVersionsCount_(), log); } catch (e) { selfVersionsFailed_(); }
}
// The version that answers (REE-342). A deployment the API repointed is no proof that the new build serves: the API can
// accept the change while the /exec URL still answers an older version, and a build that fails to load answers no JSON.
// After each deploy the updater asks every web app deployment it repointed (a GET with no parameter, which reads nothing
// and answers {ok: false, error: 'input', v}: doGet_) and compares the reply's v with the version deployed. The result
// is the Script Property AUTO_SERVE {v, ver, deps: [{id, url}], before, at, checked, seen, ok, alerted, good}: v the
// version deployed, ver its Apps Script version, before the version numbers the deployments served until then, seen
// what each one answered, good {v, ver} the last version seen serving, carried from deploy to deploy. It stays after a
// success, as the last good version. Fail-closed: until v answers at every deployment the deploy is "not verified",
// every up-to-date run asks again (one GET a deployment; never a new version, never a deployment change) and the Deploy
// log says when it answers. An older version still answering GRACE after the deploy, or a reply that is not the
// script's JSON (a build that fails to load, whose own trigger runs may never come), writes one line to the Alerts tab
// and the Deploy log, at most once every ALERT, with what answers and the last good version. It never repoints or rolls
// back: that stays a person's decision (Apps Script editor, Deploy > Manage deployments).
const SELF_SERVE = {GRACE: 1800000, ALERT: 86400000};
function selfServeGet_(){
  try { const s = JSON.parse(PropertiesService.getScriptProperties().getProperty('AUTO_SERVE') || 'null'); return s && typeof s.v === 'number' && Array.isArray(s.deps) ? s : null; } catch (e) { return null; }
}
// A web app deployment's /exec URL: the one the API gives (a Workspace account's has its domain in it), else its usual form.
function selfServeUrl_(d){
  const e = (d.entryPoints || []).filter(x => x.entryPointType === 'WEB_APP' && x.webApp && typeof x.webApp.url === 'string' && x.webApp.url.indexOf('https://script.google.com/') === 0)[0];
  return e ? e.webApp.url : 'https://script.google.com/macros/s/' + encodeURIComponent(d.deploymentId) + '/exec';
}
// What one web app answers: {v: its VERSION or null, what: 'v236', 'HTTP 500', 'no JSON' or 'no answer: …'}. Never throws.
function selfServeAsk_(url){
  try {
    const r = UrlFetchApp.fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), {muteHttpExceptions: true}), c = r.getResponseCode();
    if (c !== 200) return {v: null, what: 'HTTP ' + c};
    let j = null;
    try { j = JSON.parse(r.getContentText()); } catch (e) {}
    return j && typeof j.v === 'number' ? {v: j.v, what: 'v' + j.v} : {v: null, what: 'no JSON'};
  } catch (e) { return {v: null, what: 'no answer: ' + String(e && e.message).slice(0, 100)}; }
}
// The deploy just made (dv as Apps Script version ver, to deps, which served the version numbers before): a new
// AUTO_SERVE, checked at once. True when dv answers at every deployment.
function selfServeStart_(dv, ver, deps, before, log){
  const was = selfServeGet_(), good = was ? (was.ok ? {v: was.v, ver: was.ver} : was.good || null) : null;
  return selfServeCheck_({v: dv, ver: ver, at: Date.now(), before: before, good: good, ok: false,
    deps: deps.map(d => ({id: String(d.deploymentId), url: selfServeUrl_(d)}))}, log, true);
}
// Asks every deployment of s, keeps the result (AUTO_SERVE), logs and alerts as above. first: the run that deployed.
function selfServeCheck_(s, log, first){
  const now = Date.now(), seen = s.deps.map(d => ({id: d.id, a: selfServeAsk_(d.url)})), mins = Math.round((now - s.at) / 60000);
  s.ok = seen.length > 0 && seen.every(x => x.a.v === s.v);
  s.checked = now;
  s.seen = seen.length ? seen.map(x => (seen.length > 1 ? '…' + x.id.slice(-6) + ' ' : '') + x.a.what).join(', ') : 'nothing (no web app deployment found)';
  if (s.ok) { delete s.alerted; log('serving check: v' + s.v + (first ? ' answers' : ' now answers, ' + mins + ' min after the deploy') + ' (' + s.seen + ')'); }
  else {
    if (first) log('serving check: v' + s.v + ' NOT verified, the web app answers ' + s.seen + '; asked again at each run');
    const broken = !seen.length || seen.some(x => x.a.v === null);
    if ((broken || now - s.at >= SELF_SERVE.GRACE) && now - (s.alerted || 0) >= SELF_SERVE.ALERT) {
      s.alerted = now;
      const last = s.good ? 'version ' + s.good.ver + ' (v' + s.good.v + ') was the last seen serving'
        : s.before && s.before.length ? 'it served version ' + s.before.join(', ') + ' before' : '';
      const line = 'sheet script: v' + s.v + ' was deployed as version ' + s.ver + ' ' + mins + ' min ago but the web app answers ' + s.seen
        + (last ? '; ' + last : '') + '; Deploy > Manage deployments in the Apps Script editor shows what each deployment serves';
      try { sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), line.slice(0, 500)]); } catch (e) {}
      log(line);
    }
  }
  PropertiesService.getScriptProperties().setProperty('AUTO_SERVE', JSON.stringify(s));
  return s.ok;
}
// From a run that finds the script up to date: asks again while the last deploy is not verified, for the version now
// running only (a script replaced by hand since is not this check's). Never throws.
function selfServeRun_(log){
  try { const s = selfServeGet_(); if (s && !s.ok && s.v === VERSION) selfServeCheck_(s, log, false); } catch (e) { log('serving check: ' + e.message); }
}

// One-shot data migrations (rule W3: no backward compatibility): the code that
// brings one moves the stored data once, then only the new names exist. Run by autoUpdate when it finds itself up to
// date, so by the new code itself, within 15 minutes of its install; a Script Property (ONCE_<name>) marks each one done,
// the Deploy log says what it changed. A failed one is tried again at the next run.
const ONCE_ = {
  // tz-migration: begin
  // Every answer logged before the UTC offset column came from players on Philippine time: the empty UTC offset cells
  // of the rows there get +480; a cell that holds a value is never touched.
  tz: () => {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Answers'), col = LOG.indexOf('UTC offset') + 1;
    if (!sh || sh.getLastRow() < 2) return 'UTC offset: no answers';
    if (sh.getMaxColumns && sh.getMaxColumns() < LOG.length) sh.insertColumnsAfter(sh.getMaxColumns(), LOG.length - sh.getMaxColumns());
    if (sh.getRange(1, col).getValue() !== LOG[col - 1]) sh.getRange(1, 1, 1, LOG.length).setValues([LOG]).setFontWeight('bold');
    const n = sh.getLastRow() - 1, names = sh.getRange(2, 1, n, 1).getValues(), rg = sh.getRange(2, col, n, 1), v = rg.getValues();
    let k = 0;
    const nv = v.map((r, i) => names[i][0] && (r[0] === '' || r[0] == null) ? (k++, [480]) : [r[0]]);
    if (k) rg.setValues(nv);
    return 'UTC offset +480 in ' + k + ' empty cells of ' + n + ' rows';
  },
  // tz-migration: end
  // removedcleanup-migration: begin
  // What older removals left in normal operation: the Replayed rows of devices that never signed in whose answers are
  // no longer in Answers (claimed at sign-in or deleted by anonDelete), and the reports of accounts deleted outright (a
  // Removed row with no Into) sent under that name before its removal (a delete now deletes or anonymises them). Counts
  // only.
  removedcleanup: () => {
    const ss = SpreadsheetApp.getActiveSpreadsheet(), an = ss.getSheetByName('Answers'), names = new Set();
    if (an && an.getLastRow() > 1) an.getRange(2, 1, an.getLastRow() - 1, 1).getValues().forEach(r => names.add(lc_(r[0])));
    let a = 0, b = 0;
    const rp = ss.getSheetByName(RPL.TAB);
    if (rp && rp.getLastRow() > 1) {
      const v = rp.getRange(2, 1, rp.getLastRow() - 1, 1).getValues();
      for (let i = v.length - 1; i >= 0; i--) { const w = lc_(v[i][0]); if (w.indexOf('~anon ') === 0 && !names.has(w)) { rp.deleteRow(i + 2); a++; } }
    }
    const rm = ss.getSheetByName('Removed'), gone = Object.create(null);
    if (rm && rm.getLastRow() > 1) rm.getRange(2, 1, rm.getLastRow() - 1, REMOVED.length).getValues()
      .forEach(r => { const k = lc_(r[0]); if (k && !String(r[2] || '')) gone[k] = Math.max(gone[k] || 0, new Date(r[3]).getTime() || 0); });
    const re = ss.getSheetByName('Reports');
    if (re && re.getLastRow() > 1) {
      const v = re.getRange(2, 1, re.getLastRow() - 1, 2).getValues();
      for (let i = v.length - 1; i >= 0; i--) { const k = lc_(v[i][1]); if (k && gone[k] && (new Date(v[i][0]).getTime() || 0) <= gone[k]) { re.deleteRow(i + 2); b++; } }
    }
    return 'Replayed ' + a + ' orphan row' + (a === 1 ? '' : 's') + ' of devices with no answer left, Reports ' + b + ' row' + (b === 1 ? '' : 's') + ' of accounts deleted outright';
  },
  // removedcleanup-migration: end
  // fishunits-migration: begin
  // The fish units are the book's families (f:Damselfishes), not the IMR entries (t01). The older fish rows: Genus
  // shown, Answered, Mode, Choices, Taxon shown and Taxon answered renamed with
  // one map per row (core.js renameLogEntry: the species shown decides a split entry, so a right answer stays right);
  // the Reports tab's Expected and Answered by the entry's family. Answers logged after it come renamed (logAnswers_).
  fishunits: () => {
    const ss = SpreadsheetApp.getActiveSpreadsheet(), an = ss.getSheetByName('Answers'), out = [];
    const RS = CORE_.SUBJECTS.filter(S => S.renamed && Object.keys(S.renamed.ids || {}).length), C = n => LOG.indexOf(n);  // (the entries renamed to families: not a subject's scheme, which moves nothing in the log)
    // Only the six renamed columns are written back, each a whole column, and only when one of its cells changed: every
    // value in them passed a letters-first check when logged, so none can read as a formula (writing whole rows back
    // would drop the apostrophe safe_() put before a name or a typed answer).
    // The tab's columns by name (Species shown), and its rows through logRows_ (a column added since reads blank).
    if (an && an.getLastRow() > 1 && an.getLastColumn() >= C('Species shown') + 1) {
      const n = an.getLastRow() - 1, v = logRows_(an, READ_W), cols = ['Genus shown', 'Answered', 'Mode', 'Choices', 'Taxon shown', 'Taxon answered'];
      const nv = cols.map(c => v.map(r => [r[C(c)]])), key = ['g', 'a', 'm', 'ch', 'tn', 'ta']; let k = 0;
      v.forEach((r, i) => {
        const FS = RS.find(S => S.id === String(r[C('Subject')]));
        if (!FS) return;
        const a = {g: String(r[C('Genus shown')]), a: String(r[C('Answered')]), m: String(r[C('Mode')]), ch: String(r[C('Choices')]),
          tn: String(r[C('Taxon shown')]), ta: String(r[C('Taxon answered')]), sp: String(r[C('Species shown')])};
        const b = CORE_.renameLogEntry(FS, a);
        if (b === a) return;
        k++;
        key.forEach((x, j) => (nv[j][i] = [b[x]]));
      });
      if (k) cols.forEach((c, j) => an.getRange(2, C(c) + 1, n, 1).setValues(nv[j]));
      out.push('Answers ' + k + ' fish row' + (k === 1 ? '' : 's'));
    }
    const re = ss.getSheetByName('Reports');
    if (re && re.getLastRow() > 1) {
      const c = REP.indexOf('Expected') + 1, rg = re.getRange(2, c, re.getLastRow() - 1, 2), v = rg.getValues(); let k = 0;
      const nv = v.map(r => r.map(x => { const y = RS.reduce((z, S) => CORE_.renamedId(S, z), String(x)); if (y !== String(x)) { k++; return y; } return x; }));
      if (k) rg.setValues(nv);
      out.push('Reports ' + k + ' cell' + (k === 1 ? '' : 's'));
    }
    return 'units renamed (fish entries → families): ' + (out.join(', ') || 'nothing logged');
  },
  // fishunits-migration: end
  // groups-migration: begin
  // The beta groups, the cohorts and the staff made groups (groupsMigrate_), unless a change to the groups made them first.
  groups: () => groupsMigrate_(),
  // groups-migration: end
  // rights-migration: begin
  // The instance's roles made groups that carry their rights (rightsMigrate_), unless a change made them first.
  rights: () => rightsMigrate_(),
  // rights-migration: end
  // backuptwice-migration: begin
  // The backup's single weekly trigger replaced by its two (installBackup); an Alerts line says what to delete by hand if
  // one cannot be removed.
  backuptwice: () => installBackup(),
  // backuptwice-migration: end
  // pagenames-migration: begin
  // The pages every subject has are named for the concept (REE-256; core.js pageName): the Pages tab's rows logged
  // learn.genera and learn.genus (the corals' rank) read learn.units and learn.sheet, the subject's prefix kept
  // (fish.learn.genus becomes fish.learn.sheet, seaslug.learn.genera seaslug.learn.units), so the admin's Stops and
  // Journey count the earlier openings. Only the keys of r in a row's Detail change (two keys that become one add their
  // counts); the genus sheets' g, the other pages, the other columns and a row with no old name are not touched, so a
  // second run changes nothing.
  pagenames: () => {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PAGES_TAB), col = EVH.indexOf('Detail') + 1;
    if (!sh || sh.getLastRow() < 2) return 'page names: no Pages rows';
    const NEW = {'learn.genera': 'learn.units', 'learn.genus': 'learn.sheet'}, pvs = CORE_.SUBJECTS.map(S => S.pv);
    const rename = k => { const pv = pvs.find(p => k.startsWith(p) && Object.prototype.hasOwnProperty.call(NEW, k.slice(p.length))); return pv === undefined ? k : pv + NEW[k.slice(pv.length)]; };
    const n = sh.getLastRow() - 1, rg = sh.getRange(2, col, n, 1), v = rg.getValues(); let rows = 0, keys = 0;
    const nv = v.map(c => {
      const s = String(c[0]);
      if (s.indexOf('learn.gen') < 0) return [c[0]];
      let d = null; try { d = JSON.parse(s); } catch (e) {}
      if (!d || typeof d !== 'object' || !d.r || typeof d.r !== 'object' || Array.isArray(d.r)) return [c[0]];
      const r = {}; let k = 0;
      Object.keys(d.r).forEach(key => {
        const m = rename(key), a = r[m], b = d.r[key];
        if (m !== key) k++;
        r[m] = Array.isArray(a) && Array.isArray(b) ? [a[0] + b[0], a[1] + b[1]] : b;
      });
      if (!k) return [c[0]];
      rows++; keys += k;
      return [JSON.stringify({...d, r})];
    });
    if (rows) rg.setValues(nv);
    return 'page names: ' + keys + ' key' + (keys === 1 ? '' : 's') + ' renamed in ' + rows + ' of ' + n + ' Pages row' + (n === 1 ? '' : 's');
  }
  // pagenames-migration: end
};
// The leaderboard's replays (boardWarm_, rule D8) at each run of the trigger that finds the script up to date (so by the
// code installed), after the one-shot migrations, even when one fails (it is tried again at the next run); the Deploy log says how many were made, only when some were, and a failure.
function boardWarmRun_(log){
  const t0 = Date.now();
  // The curation read again first (subjStRefresh_), so a structure Publish reaches every player within 15 minutes.
  try { subjStRefresh_(); } catch (e) { log('structure read failed: ' + e.message); }
  try { const n = boardWarm_(); tim_('board warm', t0, '', ''); if (n) log('leaderboard: ' + n + ' replay' + (n === 1 ? '' : 's') + ' made for players behind the rules (v' + VERSION + ')'); }
  catch (e) { log('leaderboard replays failed: ' + e.message); }
}
function once_(log){
  const props = PropertiesService.getScriptProperties();
  Object.keys(ONCE_).forEach(k => {
    if (props.getProperty('ONCE_' + k)) return;
    const lock = LockService.getScriptLock(); lock.waitLock(30000);
    try { const m = ONCE_[k](); props.setProperty('ONCE_' + k, String(Date.now())); statsDirty_(); log('one-shot ' + k + ' (v' + VERSION + '): ' + m); }  // statsDirty_: it may rewrite Answers
    catch (e) { log('one-shot ' + k + ' failed: ' + e.message); }
    finally { lock.releaseLock(); }
  });
}

// Players who never sign in: their answers still improve the photo ratings and the confusions. POST {anon: random
// device id, anonAnswers: [...]}: logged like a signed-in player's, under the name
// "~anon <id>" (no name, no code). Signing in later moves them to the name (doPost, p.anon). Caps: 100 answers per
// request, 600 per id and 6000 for all anonymous players every 6 hours; over that: {ok: false, error: 'busy'}.
function anon_(p){  // also p.pt (replay_) and p.reset: the device's progress reset, the replay's cutoff
  const id = String(p.anon || '');
  if (!/^[a-z0-9]{8,16}$/.test(id)) return {ok: false, error: 'input'};
  const L = p.anonAnswers.slice(0, 100);
  // Counters are read and written under the script lock, so concurrent requests cannot both pass a cap.
  const lock = lock_();
  try {
    const f = freshAnswers_(L);
    if (f.fresh.length && (over_('a:' + id, 600, f.fresh.length) || over_('anon', 6000, f.fresh.length))) return {ok: false, error: 'busy'};
    logAnswers_('~anon ' + id, f.fresh, f.seen, p.dev);
    // A device that never signed in gets its full replay too, under its anonymous id (replay_), when its app applied an
    // older rules version.
    const out = {ok: true, log: true};
    TIM_.op = 'anon save';  // timed as a whole, to its reply (timEnd_)
    // Only the answers after the device's progress reset (p.reset, as resetOf_ reads a signed-in player's).
    try { const rp = replay_('~anon ' + id, resetAt_(p.reset), typeof p.rv === 'number' ? p.rv : NaN, p.pt, p.start && typeof p.start === 'object' ? p.start : null, CORE_.replaySubject(), stMain_(p)); if (rp) out.replay = rp; } catch (err) {}
    // the other subjects' (replays_), each since its own reset with its own first-launch answer (sreset, sstart:
    // {subject: the device's reefid-sync-<subject>-reset and -start}), already under this lock.
    const rps = replays_('~anon ' + id, null, p.rvs, p.pt, {reset: p.sreset, start: p.sstart}, true, {sts: p.sts, stn: p.stn}); if (rps) out.replays = rps;
    return formOut_(out, CORE_.idForm(p.idform));  // in the form the device holds (its idform), as a save's reply
  } finally { lock.releaseLock(); }
}
// Flood guard: a counter per key in the script cache for a 6-hour window. Call it under the script lock (doPost, anon_,
// logReports_ hold it), so a read and the write that follows are not interleaved with another request. Returns true (and counts nothing) when adding
// n would pass the limit; the first refusal of a window is written to the "Alerts" tab, so Pierre and agents see it.
function over_(key, limit, n){
  n = n || 1;
  const c = CacheService.getScriptCache(), w = Math.floor(Date.now() / 216e5), k = 'cap:' + key + ':' + w, v = Number(c.get(k) || 0);
  if (v + n > limit) {
    if (!c.get(k + ':alert')) { c.put(k + ':alert', '1', 21600); try { sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), safe_('limit reached: ' + key + ' (' + limit + ' per 6 h)')]); } catch (e) {} }
    return true;
  }
  c.put(k, String(v + n), 21600);
  return false;
}

// Backup of the whole spreadsheet to Pierre's pCloud (docs/BACKUP.md). Twice a week (Sundays and Wednesdays, trigger backupWeekly) and from the
// sheet's menu (Reef ID > Back up to pCloud now): every
// tab is read here (SpreadsheetApp, the scope the script already has), written as one .xlsx built in the script (no
// Drive export: that needs a Drive scope the manifest does not hold, and autoUpdate installs the manifest as it is: a
// scope added there is expected to stop the web app and the 15-minute trigger until Pierre authorises it; not tried, so
// avoided), and uploaded server to server to pCloud's HTTP API
// (UrlFetchApp, script.external_request, already granted) as reef-id-sheet-YYYY-MM-DD.xlsx in the folder
// reef-id-sheet-backups of /IMR (or of the folder whose id is the Script Property PCLOUD_FOLDER_ID). The 24 newest
// backups of that folder are kept, older ones deleted (only files named as above, only in that folder, only after the
// new upload succeeded). The pCloud token is the Script Property PCLOUD_TOKEN (a pCloud OAuth access token, which pCloud
// says does not expire): sent only to the two pCloud API hosts, as an Authorization header (never in a URL), never
// logged, stored or returned. PCLOUD_HOST (api.pcloud.com, US accounts, or eapi.pcloud.com, EU accounts) is optional:
// without it the first call tries both. No token, a refused token or a missing authorisation only writes one line to the
// Deploy log and returns: nothing here runs in a request, under the script lock or in autoUpdate's path.
// Without PCLOUD_TOKEN, the Script Property PCLOUD_UPLOAD_CODE (the code of a pCloud upload link) sends the file
// through that link instead (backupLink_: no folder made, no retention); with both set, the token path runs and says so.
const BACKUP = {HOSTS: ['api.pcloud.com', 'eapi.pcloud.com'], PARENT: 'IMR', FOLDER: 'reef-id-sheet-backups', KEEP: 24,
  NAME: /^reef-id-sheet-\d{4}-\d{2}-\d{2}\.xlsx$/, HANDLER: 'backupWeekly', DAYS: ['SUNDAY', 'WEDNESDAY'], HOUR: 2, LINK_HOST: 'eapi.pcloud.com', UPLOADER: 'Reef ID backup'};
// The sheet's menu (a simple trigger: no authorisation needed to show it; addMenu needs only this spreadsheet's scope).
function onOpen(){
  try { SpreadsheetApp.getActiveSpreadsheet().addMenu('Reef ID', [{name: 'Back up to pCloud now', functionName: 'backupNow'}]); } catch (e) {}
}
// The two backup triggers (BACKUP.DAYS at BACKUP.HOUR, script time), made once (by ONCE_ backuptwice, by the menu's first
// run, or run by hand in the editor); a call that finds the two makes none. Apps Script does not tell when a trigger
// fires, so any other number of BACKUP.HANDLER triggers (the single one of before, or extra ones) is removed and the two
// made. If one cannot be removed, nothing is made (the triggers left keep the backup running) and an Alerts line tells
// Pierre what to delete by hand.
function installBackup(){
  const days = BACKUP.DAYS, old = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === BACKUP.HANDLER);
  if (old.length === days.length) return 'the two backup triggers are already there';
  let stuck = 0;
  old.forEach(t => { try { ScriptApp.deleteTrigger(t); } catch (e) { stuck++; } });
  if (stuck) {
    const m = 'backup triggers: ' + stuck + ' ' + BACKUP.HANDLER + ' trigger' + (stuck === 1 ? '' : 's') + ' could not be removed by the script; in Apps Script, Triggers (clock icon), delete every '
      + BACKUP.HANDLER + ' trigger, then click Reef ID > Back up to pCloud now in the sheet: it makes the two (Sundays and Wednesdays, about 02:00)';
    try { sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), m]); } catch (e) {}
    backupLog_('backup triggers not changed: ' + stuck + ' could not be removed');
    return m;
  }
  days.forEach(d => ScriptApp.newTrigger(BACKUP.HANDLER).timeBased().onWeekDay(ScriptApp.WeekDay[d]).atHour(BACKUP.HOUR).create());
  backupLog_('backup triggers made (Sundays and Wednesdays, about 02:00 script time)' + (old.length ? '; ' + old.length + ' earlier removed' : ''));
  return 'backup triggers made';
}
// The name stays: the triggers made before the second day call it.
function backupWeekly(){ return backup_(); }
function backupNow(){
  try { installBackup(); } catch (e) { backupLog_('backup triggers not made: ' + String(e && e.message || e).slice(0, 200)); }
  const m = backup_();
  try { SpreadsheetApp.getActiveSpreadsheet().toast(m, 'pCloud backup', 15); } catch (e) {}
  return m;
}
function backupLog_(m){
  const t = 'pCloud backup: ' + m;
  try { sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), t.slice(0, 500)]); } catch (e) {}
  return t;
}
// The file's name: the day in the script's time zone (the manifest's, Asia/Manila).
function backupName_(d){
  const tz = typeof Session !== 'undefined' && Session.getScriptTimeZone ? Session.getScriptTimeZone() : 'Asia/Manila';
  return 'reef-id-sheet-' + Utilities.formatDate(d, tz, 'yyyy-MM-dd') + '.xlsx';
}
function backup_(){
  let token = '', raw = '', code = '';
  // Every secret out of a text that could be logged, as typed and URL-encoded (a fetch error can echo the request's URL).
  const scrub = s => {
    s = String(s);
    [[token, '[token]'], [raw, '[code]'], [code, '[code]']].forEach(([x, r]) => {
      if (x) [x, encodeURIComponent(x)].forEach(v => { s = s.split(v).join(r); });
    });
    return s;
  };
  let log = backupLog_;
  try {
    const pr = PropertiesService.getScriptProperties();
    token = String(pr.getProperty('PCLOUD_TOKEN') || '').trim();
    raw = String(pr.getProperty('PCLOUD_UPLOAD_CODE') || '').trim();
    code = backupCode_(raw);
    if (!token && !raw) return log('not configured (no PCLOUD_TOKEN nor PCLOUD_UPLOAD_CODE in the Script Properties)');
    const host = String(pr.getProperty('PCLOUD_HOST') || '').trim().toLowerCase();
    if (host && BACKUP.HOSTS.indexOf(host) < 0) return log('not configured (PCLOUD_HOST must be api.pcloud.com or eapi.pcloud.com)');
    if (!token) {
      if (!code) return log('not configured (PCLOUD_UPLOAD_CODE must be the code= value of the pCloud upload link: letters, digits, - or _)');
      return backupLink_(code, host || BACKUP.LINK_HOST, scrub);
    }
    // Both set: the token path runs (it keeps the retention) and every line says so; the code is sent nowhere.
    if (raw) log = m => backupLog_(m + ' [token path; PCLOUD_UPLOAD_CODE not used]');
    const parent = String(pr.getProperty('PCLOUD_FOLDER_ID') || '').trim();
    if (parent && !/^\d{1,20}$/.test(parent)) return log('not configured (PCLOUD_FOLDER_ID must be a pCloud folder id, digits only)');
    const name = backupName_(new Date()), file = xlsx_(name);
    // One pCloud call: parameters in the URL (never the token), the token in the header; the reply's numeric result
    // (0 = done), or the HTTP status as a negative number when the reply is not pCloud's JSON.
    const call = (h, method, q, payload) => {
      const o = {method: payload ? 'post' : 'get', headers: {Authorization: 'Bearer ' + token}, muteHttpExceptions: true};
      if (payload) o.payload = payload;
      const r = UrlFetchApp.fetch('https://' + h + '/' + method + '?' + Object.keys(q).map(k => k + '=' + encodeURIComponent(q[k])).join('&'), o);
      let j = null; try { j = JSON.parse(r.getContentText()); } catch (e) {}
      return j && typeof j.result === 'number' ? j : {result: -r.getResponseCode()};
    };
    const folder = (h, id, nm) => { const j = call(h, 'createfolderifnotexists', {folderid: id, name: nm}); return j.result === 0 && j.metadata ? String(j.metadata.folderid) : ''; };
    // The first call finds the account's region when PCLOUD_HOST is not set: the token is tried on the US host, then the EU one.
    let h = '', top = '', res = 0;
    for (const x of host ? [host] : BACKUP.HOSTS) {
      const j = call(x, 'createfolderifnotexists', parent ? {folderid: parent, name: BACKUP.FOLDER} : {folderid: 0, name: BACKUP.PARENT});
      if (j.result === 0 && j.metadata) { h = x; top = String(j.metadata.folderid); break; }
      res = j.result;
    }
    if (!h) return log('pCloud refused the token or the folder (result ' + res + '); check PCLOUD_TOKEN' + (parent ? ' and PCLOUD_FOLDER_ID' : '') + ' (docs/BACKUP.md)');
    const dir = parent ? top : folder(h, top, BACKUP.FOLDER);
    if (!/^\d+$/.test(dir)) return log('the folder ' + BACKUP.FOLDER + ' could not be made in pCloud');
    const up = call(h, 'uploadfile', {folderid: dir, filename: name, nopartial: 1}, {file: file});
    const meta = up.result === 0 && up.metadata && up.metadata[0];
    if (!meta || !(Number(meta.size) > 0)) return log('upload of ' + name + ' failed (result ' + up.result + ')');
    const mb = (Number(meta.size) / 1048576).toFixed(1) + ' MB';
    // Retention: only after the upload succeeded, only this folder, only files named as backups, newest names kept.
    const ls = call(h, 'listfolder', {folderid: dir});
    if (ls.result !== 0 || !ls.metadata || !Array.isArray(ls.metadata.contents))
      return log('saved ' + name + ' (' + mb + '); old backups not checked (result ' + ls.result + ')');
    const old = ls.metadata.contents.filter(f => f && !f.isfolder && f.fileid && BACKUP.NAME.test(String(f.name)) && String(f.fileid) !== String(meta.fileid))
      .sort((a, b) => (a.name < b.name ? 1 : a.name > b.name ? -1 : 0)).slice(BACKUP.KEEP - 1);
    const gone = old.filter(f => call(h, 'deletefile', {fileid: f.fileid}).result === 0).length;
    return log('saved ' + name + ' (' + mb + ')' + (gone ? ', ' + gone + ' older backup' + (gone === 1 ? '' : 's') + ' deleted' : '') +
      (gone < old.length ? ', ' + (old.length - gone) + ' could not be deleted' : ''));
  } catch (e) {
    const m = scrub(e && e.message || e);
    if (/authori[sz]|permission|scope/i.test(m)) return log('needs authorisation (docs/BACKUP.md): ' + m.slice(0, 200));
    return log('failed: ' + m.slice(0, 300));
  }
}
// The code of a pCloud upload link (the Script Property PCLOUD_UPLOAD_CODE): the part after code= of the link; a whole
// link pasted by mistake gives its code= value. '' when it is not a plausible code (pCloud's docs do not give the code's
// characters: letters, digits, - and _ are accepted).
function backupCode_(v){
  v = String(v || '').trim();
  const m = /(?:^|[?&#])code=([^&#\s]+)/.exec(v);
  if (m) v = m[1];
  return /^[A-Za-z0-9_-]{4,200}$/.test(v) ? v : '';
}
// The upload-link path (no pCloud OAuth app, an upload link instead: docs/BACKUP.md): one
// uploadtolink call (pCloud: "Auth no", required code; nopartial optional) with the .xlsx as multipart/form-data, as
// uploadfile takes it, to the host PCLOUD_HOST or eapi.pcloud.com (Pierre's account is on pCloud's EU servers). The
// code is a write-only credential: an upload link can neither list nor delete, so this path keeps every backup (Pierre
// prunes old ones by hand). The code goes in the URL, the only form pCloud documents for it, so every error text is
// scrubbed (backup_'s scrub, raw and URL-encoded) and only pCloud's numeric result is logged, never its error text; no
// Authorization header. names (a neutral uploader name) is not in pCloud's API docs, which list code, nopartial and
// progresshash only; it is sent in case the link asks for an uploader's name (not checked against pCloud: the first
// run's Deploy log line says). pCloud renames a file whose name is already in the link's folder (its docs), so a second
// run on one day adds a copy.
function backupLink_(code, host, scrub){
  if (BACKUP.HOSTS.indexOf(host) < 0) return backupLog_('not configured (PCLOUD_HOST must be api.pcloud.com or eapi.pcloud.com)');
  const name = backupName_(new Date()), file = xlsx_(name);
  const q = {code: code, names: BACKUP.UPLOADER, nopartial: 1};
  const r = UrlFetchApp.fetch('https://' + host + '/uploadtolink?' + Object.keys(q).map(k => k + '=' + encodeURIComponent(q[k])).join('&'),
    {method: 'post', payload: {file: file}, muteHttpExceptions: true});
  let j = null; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  const res = j && typeof j.result === 'number' ? j.result : -r.getResponseCode();
  if (res !== 0) {
    const why = {7002: ': the link was deleted', 7004: ': the link has expired', 7007: ': the link is full (its space limit)',
      7008: ': the link has reached its file limit'}[res] || '';
    return backupLog_(scrub('upload of ' + name + ' to the upload link failed (result ' + res + why + '); check PCLOUD_UPLOAD_CODE (docs/BACKUP.md)'));
  }
  const meta = Array.isArray(j.metadata) && j.metadata[0], size = meta && Number(meta.size) > 0 ? ' (' + (Number(meta.size) / 1048576).toFixed(1) + ' MB)' : '';
  return backupLog_('saved ' + name + size + ' (upload link; old backups are not pruned)');
}
// The whole spreadsheet as one .xlsx (Office Open XML): one worksheet per tab, every value as the sheet holds it
// (numbers, true/false, dates as dates, text as text: a text cell is never read as a formula on import). Formulas,
// formats, frozen rows and hidden columns are not kept; the sheet holds data the script writes. Text goes once into a
// shared-strings table (the answer log repeats the same names, units and modes on every row), as Google's export does.
function xlsx_(name){
  const tabs = SpreadsheetApp.getActiveSpreadsheet().getSheets(), seen = {};
  const tz = typeof Session !== 'undefined' && Session.getScriptTimeZone ? Session.getScriptTimeZone() : 'Asia/Manila';
  // XML 1.0 refuses the control characters (but tab and newlines) and U+FFFE, U+FFFF: they are dropped.
  const BAD = new RegExp('[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\uFFFE\\uFFFF]', 'g');
  const esc = s => String(s).replace(BAD, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = c => { let s = ''; for (c++; c; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + (c - 1) % 26) + s; return s; };
  // A date: its day and time in the script's time zone, as Excel's serial day number (days since 1899-12-30). The zone's
  // offset is asked once per hour of the log (one Utilities call per hour, not per answer row).
  const offs = {};
  const serial = d => {
    const t = d.getTime(), h = Math.floor(t / 36e5) * 36e5;
    if (offs[h] === undefined) {
      const m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+):(\d+)$/.exec(Utilities.formatDate(new Date(h), tz, "yyyy-MM-dd'T'HH:mm:ss"));
      offs[h] = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) - h;
    }
    return (t + offs[h]) / 864e5 + 25569;
  };
  const sst = [], sid = new Map();
  const str = s => { let k = sid.get(s); if (k === undefined) { k = sst.length; sst.push(s); sid.set(s, k); } return k; };
  const cell = (v, ref) => {
    if (v === '' || v === null || v === undefined) return '';
    if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"><v>' + v + '</v></c>';
    if (typeof v === 'boolean') return '<c r="' + ref + '" t="b"><v>' + (v ? 1 : 0) + '</v></c>';
    if (v instanceof Date || Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? '' : '<c r="' + ref + '" s="1"><v>' + serial(v) + '</v></c>';
    return '<c r="' + ref + '" t="s"><v>' + str(String(v)) + '</v></c>';
  };
  const NS = 'http://schemas.openxmlformats.org/', XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const sheets = tabs.map((sh, i) => {
    let t = String(sh.getName()).replace(/[\[\]:*?\/\\]/g, '_').replace(/^'|'$/g, '_').slice(0, 31) || 'Sheet' + (i + 1);
    while (seen[t.toLowerCase()]) t = t.slice(0, 27) + '_' + (i + 1);
    seen[t.toLowerCase()] = 1;
    const nr = sh.getLastRow(), nc = sh.getLastColumn(), rows = nr && nc ? sh.getRange(1, 1, nr, nc).getValues() : [], out = [];
    rows.forEach((row, r) => { const cs = row.map((v, c) => cell(v, col(c) + (r + 1))).join(''); if (cs) out.push('<row r="' + (r + 1) + '">' + cs + '</row>'); });
    return {name: t, xml: XML + '<worksheet xmlns="' + NS + 'spreadsheetml/2006/main"><sheetData>' + out.join('') + '</sheetData></worksheet>'};
  });
  const ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const files = [
    ['[Content_Types].xml', XML + '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="' + ct + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + ct + 'styles+xml"/>' +
      '<Override PartName="/xl/sharedStrings.xml" ContentType="' + ct + 'sharedStrings+xml"/>' +
      sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + ct + 'worksheet+xml"/>').join('') + '</Types>'],
    ['_rels/.rels', XML + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + NS + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', XML + '<workbook xmlns="' + NS + 'spreadsheetml/2006/main" xmlns:r="' + NS + 'officeDocument/2006/relationships"><sheets>' +
      sheets.map((s, i) => '<sheet name="' + esc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', XML + '<Relationships xmlns="' + NS + 'package/2006/relationships">' +
      sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '<Relationship Id="rId' + (sheets.length + 2) + '" Type="' + NS + 'officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>'],
    ['xl/sharedStrings.xml', XML + '<sst xmlns="' + NS + 'spreadsheetml/2006/main" uniqueCount="' + sst.length + '">' +
      sst.map(s => '<si><t xml:space="preserve">' + esc(s) + '</t></si>').join('') + '</sst>'],
    ['xl/styles.xml', XML + '<styleSheet xmlns="' + NS + 'spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm:ss"/></numFmts>' +
      '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']
  ].concat(sheets.map((s, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', s.xml]));
  return Utilities.zip(files.map(f => Utilities.newBlob(f[1], 'application/xml', f[0])), name).setContentType(ct + 'sheet');
}

// The app's core.js (progress engine, replayProgress), embedded by tools/sync_core.py: Code.gs reaches it as CORE_.
// Its own module object keeps its names out of this script's globals (TRUST, MEM... are Code.gs's own).
const CORE_ = (function () { const module = {exports: {}};
// BEGIN core.js (generated by tools/sync_core.py, do not edit)
// Pure functions shared by the app (app.js), the admin (admin.js) and the tests (node --test tests/*.test.js).
// No DOM, no globals of the app: in the browser they become globals (classic script), in Node module.exports.
(function (root) {
  // The organisation and the app's name, in one place, so a fork can rename the app. Pages built by JS read ORG; the
  // static files (index.html, admin.html, privacy.html, manifest.webmanifest, tools/og/og.html, README.md, the docs) are
  // rewritten from it by tools/rename_app.py. The storage keys never depend on it (KEYS), so a fork renames the app
  // without moving any player's data.
  // The words of the organisation's course, as the players and the admin meet them, each a whole name without its
  // article (code writes "the " + ORG.course): course, the course; lecture, the coral lecture as a source (its notes,
  // groups, photos); lectureRef, the lecture as a reference names it (the data's lsrc lines start with it); fishPres,
  // the fish presentation (the fish families' look-alike lines start with it); list, slate and benthic, the survey's
  // coral list, its slate and its benthic slate; trainer, who teaches the course. A phrase not listed builds on ORG.short
  // ("At " + ORG.short + " or elsewhere"). The data's own values and the identifiers keep their words
  // (docs/decisions/2026-11-25-org-course-words.md). Flat, quoted values only: tools/rename_app.py reads this literal.
  const ORG = {
    short: 'IMR',
    name: 'Institute for Marine Research',
    app: 'IMR Reef ID',
    appShort: 'Reef ID',
    course: 'IMR course',
    lecture: 'IMR lecture',
    lectureRef: 'IMR Lecture 6',
    fishPres: 'IMR fish presentation',
    list: 'IMR list',
    slate: 'IMR slate',
    benthic: 'IMR benthic slate',
    trainer: 'IMR trainer'
  };
  // Storage keys (localStorage, sessionStorage): one app-wide prefix that names the app without the organisation, and is
  // distinct from other apps on the shared origin ppericard.github.io.
  //   reefid-<name>        stays on this device (sign-in record, caches, queues, the admin, the Lab);
  //   reefid-sync-<name>   travels with the player: progress files, the sheet's Data column (progress.js progData) and so
  //                        every device signed in to the account. What belongs to one group of organisms carries it:
  //                        reefid-sync-coral-progress now, reefid-sync-fish-progress beside it later.
  // A new key that should travel takes KEYS.SYNC; anything else stays on the device by default (nothing sent by mistake).
  const KEYS = {APP: 'reefid-', SYNC: 'reefid-sync-'};
  // rename-app: keep-begin
  // The key names before the app's rename (imr-coral-* travelled, the other imr-* stayed) and their new ones: exact names
  // first, then prefixes (ending in -). Read by tools/rename_app.py and, on the players' devices, by migrateKeys.
  const LEGACY_KEYS = [
    ['imr-coral-sync', 'reefid-account'],
    ['imr-coral-loaded', 'reefid-loaded'],
    ['imr-coral-progress', 'reefid-sync-coral-progress'],
    ['imr-coral-quiz', 'reefid-sync-coral-quiz'],
    ['imr-coral-intro', 'reefid-sync-coral-intro'],
    ['imr-coral-intro-offer', 'reefid-sync-coral-intro-offer'],
    ['imr-coral-reset', 'reefid-sync-coral-reset'],
    ['imr-coral-custom', 'reefid-sync-coral-custom'],
    ['imr-coral-rv', 'reefid-sync-coral-rv'],
    ['imr-coral-', 'reefid-sync-'],
    ['imr-', 'reefid-']
  ];
  // rename-app: keep-end
  // The new name of a key from before the rename, or null (a key that never had another name).
  const keyRename = k => {
    for (const [o, n] of LEGACY_KEYS) if (o.endsWith('-') ? k.startsWith(o) : k === o) return o.endsWith('-') ? n + k.slice(o.length) : n;
    return null;
  };
  // Its name before the rename (a travelling key only), for the sheet copies of withLegacy.
  const keyLegacy = k => {
    if (!k.startsWith(KEYS.SYNC)) return null;
    for (const [o, n] of LEGACY_KEYS) if (o.endsWith('-') ? k.startsWith(n) : k === n) return o.endsWith('-') ? o + k.slice(n.length) : o;
    return null;
  };
  // On a device, at start-up, before anything reads them (app.js and admin.js call it first): each old key moves to its
  // new name, unless the new one is already there (the new one is kept), then the old one goes. A key that cannot be
  // written (storage full) stays under its old name and is tried again at the next start. Returns the keys moved.
  function migrateKeys(s) {
    const old = [];
    try {
      for (let i = 0; i < s.length; i++) if (keyRename(s.key(i))) old.push(s.key(i));
    } catch (e) {}
    return old.filter(k => {
      try {
        const n = keyRename(k);
        if (s.getItem(n) === null) s.setItem(n, s.getItem(k));
        s.removeItem(k);
        return true;
      } catch (e) {
        return false;
      }
    });
  }
  // The name a key had before the rename, or null (any key: the reverse of keyRename; a name that never existed, e.g. a
  // key added since, gives a name nothing holds).
  const keyBefore = k => {
    for (const [o, n] of LEGACY_KEYS) if (n.endsWith('-') ? k.startsWith(n) : k === n) return n.endsWith('-') ? o + k.slice(n.length) : o;
    return null;
  };
  // A key's value read from a Storage, under its old name when the new one is absent: a key the migration could not
  // write (storage full) stays under its old name until a later start moves it, and the player's progress must not look
  // empty meanwhile. The app's and the admin's store.get read through it.
  function keyGet(s, k) {
    const v = s.getItem(k);
    if (v !== null) return v;
    const o = keyBefore(k);
    return o ? s.getItem(o) : null;
  }
  // Every key that travels with the player (KEYS.SYNC), from a Storage, as {name: value}: progress files, the sheet's
  // Data (progress.js progData). A travelling key still under its old name (a migration that could not write it yet)
  // counts under its new name, the new one winning: a save or a backup never leaves out a record whose move is pending.
  function travelData(s) {
    const raw = {};
    try {
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i);
        if (k.startsWith(KEYS.SYNC) || (keyRename(k) || '').startsWith(KEYS.SYNC)) raw[k] = s.getItem(k);
      }
    } catch (e) {}
    return keysIn(raw);
  }
  // Keys to remove, with their old names (sign-out): a key left under its old name by a migration that could not write
  // it would otherwise sign the player back in at the next start, or hand their progress to the next player of the
  // device.
  const withOldNames = L => [...new Set(L.flatMap(k => [k, keyBefore(k)].filter(Boolean)))];
  // Both storages of this page (a page with storage blocked moves nothing).
  function migrateStorage() {
    try {
      return [...migrateKeys(localStorage), ...migrateKeys(sessionStorage)];
    } catch (e) {
      return [];
    }
  }
  // A player's data from the sheet or a progress file, which may hold the old names (an app from before the rename
  // saved it), the new ones, or both (withLegacy): with the new names only, the new one winning.
  function keysIn(d) {
    const out = {};
    if (!isObj(d)) return out;
    Object.keys(d).forEach(k => keyRename(k) || (out[k] = d[k]));
    Object.keys(d).forEach(k => {
      const n = keyRename(k);
      if (n && !(n in out)) out[n] = d[k];
    });
    return out;
  }
  // What the app sends to the sheet: the new names plus a copy under the old ones, while a device of the same player may
  // still run an app from before the rename (it reads only the old names: without them it would merge its progress with
  // an empty record and lose the saved one). LEGACY_SEND goes to false once every device has the renamed app (with the
  // domain move, docs/ROADMAP.md); the sheet script reads either name (tools/sync/Code.gs dataKey_).
  const LEGACY_SEND = true;
  function withLegacy(d) {
    const out = {...(d || {})};
    if (LEGACY_SEND)
      Object.keys(d || {}).forEach(k => {
        const o = keyLegacy(k);
        if (o) out[o] = d[k];
      });
    return out;
  }
  // Lighter saves (docs/ARCHITECTURE.md "Lighter saves on slow lines"; sync.js syncOnce, Code.gs doPost_): a
  // device that knows the saved copy at the revision it saves against sends only what changed since (dataDelta), and the
  // sheet rebuilds the whole copy from its own (dataPatch), keeping it only if it is exactly the copy the device holds
  // (dataSum, checked by both sides on the same spelling). A player's data is {key: the JSON text of its value}.
  const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const jsonOf = s => {
    if (typeof s !== 'string') return undefined;
    try {
      return JSON.parse(s);
    } catch (e) {
      return undefined;
    }
  };
  // A key's value in one spelling whatever the order of its keys: its JSON read and spelled with every object's keys sorted
  // (canon, below), a text that is not JSON as it is.
  const valCanon = s => {
    const v = jsonOf(s);
    return v === undefined ? 's' + String(s) : 'j' + canon(v);
  };
  // Two texts of one key that say the same (a copy the sheet rebuilt from a delta spells its keys in its own order).
  const sameText = (a, b) => a === b || (typeof a === 'string' && typeof b === 'string' && valCanon(a) === valCanon(b));
  // The checksum of a player's data: a 53-bit hash of every key and its value's canon (cyrb53), with its length.
  function dataSum(d) {
    const t = Object.keys(d || {})
      .sort()
      .map(k => JSON.stringify(k) + '=' + valCanon(d[k]))
      .join('\u0000');
    return hash53(t) + '.' + t.length.toString(36);
  }
  // A 53-bit hash of text t (cyrb53), in base 36.
  function hash53(t) {
    let h1 = 0xdeadbeef,
      h2 = 0x41c6ce57;
    for (let i = 0; i < t.length; i++) {
      const c = t.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  // What changed from base to now, key by key: null for a key gone, the new text for a key replaced, and for a key whose
  // value is an object on both sides (a subject's progress: one record per unit), {p: the entries changed, d: the ones
  // gone} when that is shorter than the text itself.
  function dataDelta(base, now) {
    const out = {};
    base = base || {};
    now = now || {};
    Object.keys(base).forEach(k => !(k in now) && (out[k] = null));
    Object.keys(now).forEach(k => {
      if (base[k] === now[k]) return;
      const a = jsonOf(base[k]),
        b = jsonOf(now[k]);
      if (plain(a) && plain(b)) {
        const p = {},
          d = Object.keys(a).filter(u => !(u in b));
        Object.keys(b).forEach(u => JSON.stringify(a[u]) !== JSON.stringify(b[u]) && (p[u] = b[u]));
        const o = d.length ? {p, d} : {p};
        if (JSON.stringify(o).length < String(now[k]).length) return void (out[k] = o);
      }
      out[k] = now[k];
    });
    return out;
  }
  // base with delta applied (dataDelta); null when the delta does not fit it (a patch on a key that is not an object).
  function dataPatch(base, delta) {
    const out = {...(base || {})};
    if (!plain(delta)) return null;
    for (const k of Object.keys(delta)) {
      const x = delta[k];
      if (x === null) delete out[k];
      else if (typeof x === 'string') out[k] = x;
      else if (plain(x) && plain(x.p) && (x.d === undefined || Array.isArray(x.d))) {
        const v = jsonOf(out[k]);
        if (!plain(v) || Object.keys(x.p).includes('__proto__')) return null;
        (x.d || []).forEach(u => delete v[String(u)]);
        Object.keys(x.p).forEach(u => (v[u] = x.p[u]));
        out[k] = JSON.stringify(v);
      } else return null;
    }
    return out;
  }

  // The answer log's lean reply (docs/spec/sync.md "The lean answer log"; Code.gs answers_ with lean, admin.js leanOn):
  // the rows of the admin's readAnswers, column by column, each column in the shortest of a few spellings, so the reply
  // is about half the bytes and the admin gets back exactly the rows JSON would have given it (rowsUnpack). Generic: no
  // column is named, so a column added to the rows needs nothing here. A column is one of
  //   {p: gaps, v: column}    mostly null: the gaps between the values that are not null, then those values;
  //   {d: deltas}             whole numbers, none null, as the difference from the one before (the times);
  //   {s: 10|100|1000, r}     numbers (or null) that are whole once times s (seconds, expectations, abilities);
  //   {k: values, i: indexes} few distinct values (names, ids, units, modes), the most frequent first;
  //   {t: words, l: column, i: indexes}   texts of space-separated words (photos, choices): l each text's word count;
  //   {o: keys, c: [column]}  objects of plain values (the scoring record): one column per key, null where absent;
  //   {r: values}             anything else, as it is.
  // rowsPack(rows) → {f: 1, n, w, c: [column], l?: column of the row lengths when they differ}, null when the rows are
  // not arrays (the reply then keeps its rows).
  const LEAN_F = 1;
  const leanCell = x =>
    x === undefined || typeof x === 'function' || typeof x === 'symbol' || (typeof x === 'number' && !isFinite(x)) ? null : x === 0 ? 0 : x;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // The kept keys of an object as JSON writes it: its own keys whose value is written; null when the object cannot go in
  // an object column (no key left, a null value that would read as absent, a __proto__ key).
  const leanKeys = o => {
    const K = Object.keys(o).filter(k => {
      const v = o[k];
      return v !== undefined && typeof v !== 'function' && typeof v !== 'symbol';
    });
    return K.length && !K.includes('__proto__') && K.every(k => leanCell(o[k]) !== null) ? K : null;
  };
  // Values by how often they come, the most frequent first, and each one's index: {k, i}.
  function leanDict(V) {
    const C = new Map();
    for (const x of V) C.set(x, (C.get(x) || 0) + 1);
    const k = [...C.keys()].sort((a, b) => C.get(b) - C.get(a)),
      ix = new Map(k.map((x, j) => [x, j])),
      i = new Array(V.length);
    for (let j = 0; j < V.length; j++) i[j] = ix.get(V[j]);
    return {k, i};
  }
  function leanCol(V0) {
    const n = V0.length,
      V = new Array(n);
    let nul = 0,
      num = true,
      int = true,
      prim = true,
      str = true,
      space = false;
    for (let j = 0; j < n; j++) {
      const x = (V[j] = leanCell(V0[j]));
      if (x === null) {
        nul++;
        str = false;
        continue;
      }
      const t = typeof x;
      if (t !== 'number') num = int = false;
      else if (int && !Number.isSafeInteger(x)) int = false;
      if (t !== 'string') str = false;
      else if (!space && x.indexOf(' ') >= 0) space = true;
      if (t === 'object') prim = false;
    }
    if (nul * 2 > n) {
      const p = [],
        P = [];
      let last = -1;
      for (let j = 0; j < n; j++) if (V[j] !== null) (p.push(j - last - 1), P.push(V[j]), (last = j));
      return {p, v: leanCol(P)};
    }
    if (num && int) {
      if (!nul && n > 1) {
        const D = new Array(n);
        D[0] = V[0];
        for (let j = 1; j < n; j++) D[j] = V[j] - V[j - 1];
        if (D.every(Number.isSafeInteger) && JSON.stringify(D).length < 0.8 * JSON.stringify(V).length) return {d: D};
      }
      return {r: V};
    }
    if (num) {
      for (const s of [10, 100, 1000]) {
        const R = new Array(n);
        let j = 0;
        for (; j < n; j++) {
          const x = V[j];
          if (x === null) R[j] = null;
          else if (!Number.isSafeInteger((R[j] = Math.round(x * s))) || R[j] / s !== x) break;
        }
        if (j === n) return {s, r: R};
      }
      return {r: V};
    }
    if (prim) {
      const D = leanDict(V);
      // Texts too many to list whole (photos, choices) go word by word when that lists fewer.
      if (str && space && D.k.length >= 256) {
        const l = new Array(n),
          F = [];
        for (let j = 0; j < n; j++) {
          const W = V[j].split(' ');
          l[j] = W.length;
          for (const w of W) F.push(w);
        }
        const T = leanDict(F);
        if (T.k.length < D.k.length) return {t: T.k, l: leanCol(l), i: T.i};
      }
      return D.k.length * 2 <= n || D.k.length < 64 ? D : {r: V};
    }
    const KS = V.map(x => (x === null ? [] : plain(x) ? leanKeys(x) : null)),
      o = KS.every(Boolean) ? leanOrder(KS) : null;
    return o ? {o, c: o.map(k => leanCol(V.map(x => (x !== null && own(x, k) ? x[k] : null))))} : {r: V};
  }
  // One order of the keys that keeps each object's own (so every object comes back with its keys in its order), the
  // first seen first where nothing decides; null when the objects disagree (an object column is then not used).
  function leanOrder(KS) {
    const seen = [],
      after = new Map(),
      before = new Map();
    KS.forEach(K =>
      K.forEach((k, i) => {
        if (!after.has(k)) (seen.push(k), after.set(k, new Set()), before.set(k, 0));
        const p = K[i - 1];
        if (i && !after.get(p).has(k)) (after.get(p).add(k), before.set(k, before.get(k) + 1));
      })
    );
    const o = [];
    for (let left = seen.slice(); left.length;) {
      const k = left.find(x => !before.get(x));
      if (k === undefined) return null;
      o.push(k);
      left.splice(left.indexOf(k), 1);
      after.get(k).forEach(x => before.set(x, before.get(x) - 1));
    }
    return o;
  }
  function rowsPack(rows) {
    if (!Array.isArray(rows) || !rows.every(Array.isArray)) return null;
    const n = rows.length,
      w = rows.reduce((m, r) => Math.max(m, r.length), 0),
      out = {f: LEAN_F, n, w, c: []};
    for (let j = 0; j < w; j++) out.c.push(leanCol(rows.map(r => (j < r.length ? r[j] : null))));
    if (rows.some(r => r.length !== w)) out.l = leanCol(rows.map(r => r.length));
    return out;
  }
  // One column back (rowsPack), n values; throws on a spelling it does not know.
  function leanOut(c, n) {
    if (!plain(c)) throw new Error('lean column');
    if (c.p) {
      const out = new Array(n).fill(null),
        P = leanOut(c.v, c.p.length);
      let i = -1;
      for (let j = 0; j < c.p.length; j++) out[(i += c.p[j] + 1)] = P[j];
      return out;
    }
    if (c.d) {
      let a = 0;
      return c.d.map(x => (a += x));
    }
    if (c.s) return c.r.map(x => (x === null ? null : x / c.s));
    if (c.r) return c.r;
    if (c.t) {
      const L = leanOut(c.l, n),
        out = new Array(n);
      let k = 0;
      for (let i = 0; i < n; i++) {
        let s = c.t[c.i[k++]];
        for (let j = 1; j < L[i]; j++) s += ' ' + c.t[c.i[k++]];
        out[i] = s;
      }
      return out;
    }
    if (c.k) return c.i.map(x => c.k[x]);
    if (c.o) {
      const S = c.c.map(x => leanOut(x, n)),
        out = new Array(n);
      for (let i = 0; i < n; i++) {
        let o = null;
        for (let j = 0; j < c.o.length; j++) if (S[j][i] !== null) (o = o || {})[c.o[j]] = S[j][i];
        out[i] = o;
      }
      return out;
    }
    throw new Error('lean column');
  }
  // The rows of a lean reply (rowsPack), exactly as JSON would have given them; throws on a reply it cannot read (another
  // spelling version f, a column of another length).
  function rowsUnpack(L) {
    if (!plain(L) || L.f !== LEAN_F || !Array.isArray(L.c) || L.c.length !== L.w) throw new Error('lean reply');
    const n = L.n,
      C = L.c.map(c => leanOut(c, n)),
      ln = L.l ? leanOut(L.l, n) : null,
      rows = new Array(n);
    if (C.some(c => c.length !== n)) throw new Error('lean reply');
    for (let i = 0; i < n; i++) {
      const w = ln ? ln[i] : L.w,
        r = new Array(w);
      for (let j = 0; j < w; j++) r[j] = C[j][i];
      rows[i] = r;
    }
    return rows;
  }

  // Subjects (docs/spec/subjects.md "The registry", which describes every field; docs/ARCHITECTURE.md "Subjects"): what
  // the game teaches, one record each. The engine (model.js, quiz.js, progress.js) works on the current subject (app.js
  // SUBJ: its units, their records app.js GX, its progress P and quiz settings Q under its own keys) and never names
  // one: everything a subject differs in is a field here or a function of app.js UNITS, and a field one subject alone
  // holds is a declared feature (rule S1, tests/subject-neutral.test.js). FISH_RENAMED: the fish's old IMR entry ids
  // (t01) to the book's families, read through SUBJECTS renamed (docs/spec/fish.md "The game's units: families, genera,
  // species"; tests/fishrename.test.js).
  const FISH_RENAMED = {
    ids: {
      't01': 'f:Damselfishes',
      't02': 'f:Butterflyfishes',
      't03': 'f:Angelfishes',
      't04': 'f:Spadefishes',
      't05': 'f:MoorishIdol',
      't06': 'f:Surgeonfishes',
      't07': 'f:Rabbitfishes',
      't08': 'f:Parrotfishes',
      't09': 'f:Wrasses',
      't10': 'f:Snappers',
      't11': 'f:Emperors',
      't12': 'f:CoralBreams',
      't13': 'f:Groupers',
      't14': 'f:Sweetlips',
      't15': 'f:Anthias',
      't16': 'f:Fusiliers',
      't17': 'f:Boxfishes',
      't18': 'f:Goatfishes',
      't19': 'f:Triggerfishes',
      't20': 'f:Puffers',
      't21': 'f:Filefishes',
      't22': 'f:Lionfishes',
      't23': 'f:Soldierfishes',
      't24': 'f:Cardinalfishes',
      't25': 'f:Squirrelfishes',
      't26': 'f:Lizardfishes',
      't27': 'f:Sandperches',
      't28': 'f:Barracudas',
      't29': 'f:Jacks',
      't42': 'f:Morays',
      't43': 'f:GardenEels',
      't44': 'f:Stingrays',
      't45': 'f:Scorpionfishes',
      't46': 'f:Pipefishes',
      't47': 'f:Frogfishes',
      't48': 'f:GhostPipefishes',
      't49': 'f:SnakeEels',
      't50': 'f:Porcupinefishes',
      't51': 'f:WhaleSharks',
      't52': 'f:Stonefishes',
      't54': 'f:Dragonets',
      't57': 'f:SeaMoths',
      't58': 'f:Jawfishes',
      't59': 'f:FlyingGurnards',
      't60': 'f:Threshersharks',
      't61': 'f:Stargazers',
      't63': 'f:RequiemSharks'
    },
    split: {
      't13': {'Diploprion': 'f:Soapfishes'},
      't46': {'Hippocampus': 'f:Seahorses'},
      't52': {'Ablabys': 'f:Waspfishes', 'Paracentropogon': 'f:Waspfishes'}
    },
    names: {
      'f:Damselfishes': 'Damselfishes',
      'f:Butterflyfishes': 'Butterflyfishes',
      'f:Angelfishes': 'Angelfishes',
      'f:Spadefishes': 'Spadefishes',
      'f:MoorishIdol': 'Moorish Idol',
      'f:Surgeonfishes': 'Surgeonfishes',
      'f:Rabbitfishes': 'Rabbitfishes',
      'f:Parrotfishes': 'Parrotfishes',
      'f:Wrasses': 'Wrasses',
      'f:Snappers': 'Snappers',
      'f:Emperors': 'Emperors',
      'f:CoralBreams': 'Coral Breams',
      'f:Groupers': 'Groupers',
      'f:Soapfishes': 'Soapfishes',
      'f:Sweetlips': 'Sweetlips',
      'f:Anthias': 'Anthias',
      'f:Fusiliers': 'Fusiliers',
      'f:Boxfishes': 'Boxfishes',
      'f:Goatfishes': 'Goatfishes',
      'f:Triggerfishes': 'Triggerfishes',
      'f:Puffers': 'Puffers',
      'f:Filefishes': 'Filefishes',
      'f:Lionfishes': 'Lionfishes',
      'f:Soldierfishes': 'Soldierfishes',
      'f:Cardinalfishes': 'Cardinalfishes',
      'f:Squirrelfishes': 'Squirrelfishes',
      'f:Lizardfishes': 'Lizardfishes',
      'f:Sandperches': 'Sandperches',
      'f:Barracudas': 'Barracudas',
      'f:Jacks': 'Jacks',
      'f:Morays': 'Morays',
      'f:GardenEels': 'Garden Eels',
      'f:Stingrays': 'Stingrays',
      'f:Scorpionfishes': 'Scorpionfishes',
      'f:Pipefishes': 'Pipefishes',
      'f:Seahorses': 'Seahorses',
      'f:Frogfishes': 'Frogfishes',
      'f:GhostPipefishes': 'Ghost Pipefishes',
      'f:SnakeEels': 'Snake Eels',
      'f:Porcupinefishes': 'Porcupinefishes',
      'f:WhaleSharks': 'Whale Sharks',
      'f:Stonefishes': 'Stonefishes',
      'f:Waspfishes': 'Waspfishes',
      'f:Dragonets': 'Dragonets',
      'f:SeaMoths': 'Sea Moths',
      'f:Jawfishes': 'Jawfishes',
      'f:FlyingGurnards': 'Flying Gurnards',
      'f:Threshersharks': 'Thresher sharks',
      'f:Stargazers': 'Stargazers',
      'f:RequiemSharks': 'Requiem Sharks'
    }
  };
  // The circle thresholds of the tree subjects (SUBJECTS gate; app.js treeGate): circle 3 at circle 1's Entries component
  // 55%, which simulated players reach at a 50% plain mean (docs/LEARNING.md "Fish: the global score, built"); without
  // that score, the plain mean.
  const TREE_GATE = {c3: {entries: 0.55, mean: 0.5}};
  // The constants of the tree subjects' global score (SUBJECTS score; core.js treeScore; docs/LEARNING.md "Fish: the
  // global score, built"): the trunk's share (entries), the common and scientific names' blend (a, b), the genus credit
  // (half) and the display's power (pow). One set for every subject with a score tree (rule S1): the fish's, which the
  // sea slugs take with their genera on the trunk (docs/decisions/2026-12-04-seaslug-score-tree-core.md).
  const TREE_SCORE = {entries: 0.25, a: 11 / 15, b: 0.8, half: 0.5, pow: 0.5};
  // The Learn and Practice pages the tree subjects do not have yet, each with its reason (SUBJECTS closed): the plan that
  // opens them is docs/reviews/2026-11-19-modes-every-subject.md.
  const CLOSED_TREE = {};
  // The rubric a tree subject's photos are judged on (judging/*.md "Tags"), declared by each subject in its admin part
  // (SUBJECTS admin.tags) and read by the admin in one place (admin.js tagWords, tagRows, tagFlags). A photo's code is its
  // seven tags by position, 0-6, then its flags' letters; each position and the flags is a list of
  // [value, label, words, more]: the label on the Tags row's button, words how a photo's tags say it ('' for a value that
  // makes no photo harder: its good views), more {tip: the button's tooltip, full: the words the Candidates' judged line
  // says where the short line says none, said: a value the tools write that no button offers}. phase is the phase row. What
  // every subject shares is written once here (the count and its words take the subject's noun: one, many); the subject
  // declares what differs: own[0] (the views), own[2] (the light) and own.flags (the ones Pierre may set). names, each
  // position's name on its Tags row.
  const treeRubric = (one, many, own) => ({
    names: ['View', 'Whole', 'Light', 'Colour loss', 'Clarity', 'Size', 'Count'],
    0: own[0],
    1: [
      ['1', 'Whole'],
      ['0', 'Partial', 'partial']
    ],
    2: own[2],
    3: [
      ['0', 'No loss'],
      ['1', 'Slight', 'slight colour loss'],
      ['2', 'Strong', 'strong colour loss'],
      ['3', 'Mono', 'monochrome']
    ],
    4: [
      ['s', 'Sharp'],
      ['m', 'Soft', 'soft'],
      ['b', 'Blurred', 'blurred']
    ],
    5: [
      ['l', 'Large', '', {full: 'large'}],
      ['m', 'Medium', '', {full: 'medium'}],
      ['s', 'Small', 'small']
    ],
    // The labels say the problem is several species on one photo; the codes are judging/FISH.md's. Other species in two: o in
    // play, k out of play (rule P3); the legacy m (not sorted yet: as k) is read, never offered.
    6: [
      ['1', `One ${one}`, '', {tip: `One ${one} (others, if any, tiny and far)`}],
      ['s', 'Same species', 'several of its kind', {tip: `Several ${many} of the same species, the subject obvious (a pair, a school)`}],
      [
        'o',
        'Other species, no risk',
        'other species in view, no confusion',
        {tip: "Other species in view, none could be taken for the subject at the game's level (stays in play)"}
      ],
      [
        'k',
        'Other species, confusable',
        'other species in view, confusable',
        {tip: 'Other species in view, one could be taken for the subject (on a photo in play: out of play, rule P3)'}
      ],
      [
        'x',
        'Unclear',
        'subject not obvious',
        {tip: `Unclear: which ${one} is asked about is not obvious (on a photo in play: out of play)`}
      ],
      ['m', '', 'other species in view, not sorted', {said: true}]
    ],
    // Watermark (w: a visible watermark or text on the photo): Home skips the photo, the games keep it; his tap sets it or
    // takes it off like any tag. a, p and r are the tools' (the tool adds p and r itself).
    flags: [
      ...own.flags,
      ['a', '', 'out of water or a screen', {said: true}],
      ['p', '', '', {full: 'phase entry', said: true}],
      ['r', '', '', {full: 'reference photo', said: true}]
    ],
    // The IMR phase words (judging/FISH.md "phase"), '' = none (an adult, or a juvenile, which is the j flag).
    phase: [
      ['', 'No phase'],
      ['subadult', 'Subadult'],
      ['intermediate', 'Intermediate'],
      ['terminal', 'Terminal'],
      ['female', 'Female'],
      ['male', 'Male']
    ]
  });
  // The instance's course file (REE-294 (b); tools/instance.json layer.course): the references of the lecture's photos,
  // {course, cmp}, served beside data.json. Its readers lay it on data.json when data.json lacks them (core.js withCourse).
  const COURSE_FILE = 'instances/imr/course.json';
  const SUBJECTS = [
    {
      id: 'coral',
      dev: '',
      base: ['base', 'pending'],
      name: 'Corals',
      icon: '<path d="M12 21v-7M12 14c-3 0-5-2-5-5V6M12 14c3 0 5-2 5-5V4M7 9 4.5 7M17 8l2.5-2M12 14V9M12 9l-2-2.5M12 9l2-3"/>',
      one: 'genus',
      many: 'genera',
      what: 'Coral',
      // several: the report dialog's reason for a photo with more than one of them in frame (sync.js REP_WHY, "Several corals").
      several: 'corals',
      card: 'genus',
      lecture: `the ${ORG.short} coral lecture`,
      pv: '',
      hash: 'coral/',
      zoom: 'the corallites, the detail that often tells look-alikes apart',
      views: [
        ['wide', 'Colony'],
        ['medium', 'Close-up'],
        ['macro', 'Corallites']
      ],
      optin: ['bon'],
      rank: 'genus',
      flat: true,
      // Switched to the id scheme (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6c, as the sea slugs' 6a and the fish's 6b):
      // its units are spelt coral:genus:Acropora in the app, its stores and the sheet's computing; its alias table is ID_ALIASES
      // (core.js idUp: a flat subject's old ids are its bare names, the key a capitalised word), which every old id goes through
      // (unitIn: renameUnits, renameLogEntry; the sheet's idKept). No old entry to rename: ids stays {}. Its content files keep
      // the bare names until the builders move (idsOfFile reads them as the scheme's: core.js idsFlat), its addresses keep their
      // prefix and the bare name (coral/learn/genus/Acropora: routeOut, routeIn translate).
      renamed: {ids: {}, scheme: true},
      replay: true,
      offsets: true,
      anonBase: true,
      // (the course file: the lecture's photos are game photos too, laid on data.json when it lacks them: POOLS slots)
      pool: {files: ['data.json', 'curation.json', COURSE_FILE], of: 'slots'},
      ach: true,
      // Its achievements (core.js ACH; a function: the list is defined below) and whether its answers keep the feats of the
      // shared record (runs, corallites, hard photos: progress.js achAfter).
      achs: () => ACH,
      achFeats: true,
      board: true,
      // Its Analyses report (admin Analyses, tools/analyses.js; one per subject, refitted every 1000 of its answers).
      // photos: its photos' features, read by What makes a photo hard (analysis.js photoMeta).
      analyses: {photos: true},
      // basics: Coral basics (proto/basics.js), step 0 of the Learn path. Its record stays on the device (subjDev 'basics':
      // reefid-basics, cleared with the progress at sign-out) and its done feat is in the synced achievements record
      // (basics.feat), read by app.js basicsDone; a subject whose pages hold no 'basics' has none.
      // Every game mode opens to every subject (Pierre, 2026-11-19, Q437): a Learn or Practice page a subject lacks is
      // named in its `closed` with the reason, the one place that says why (tests/subjects.test.js).
      pages: ['basics', 'units', 'sheet', 'cmp', 'quiz', 'quiz-custom', 'quiz-duel', 'pairs'],
      closed: {},
      basics: {feat: '_basics'},
      // The text slots its content editor may edit on a genus sheet (docs/ARCHITECTURE.md "The content editor's edits"),
      // laid over data.json by contentApply: one rank, the genus, its records in data.json gen and x.gen, by name.
      // lsrc/<other genus> is one look-alike line, at the pairs the base holds only (a new pair is structure). ap/<other
      // genus> is one tell-apart line, the fish's "Tell apart" (fish.json apart): the words that describe the other genus,
      // as tools/apply_coral_apart.py writes them, at the pairs that have one only (a pair without a line gets one in
      // tools/coral_apart.json, with its sources: rule C2); cite: the edit's source joins the line's own (apsrc), which
      // the quiz feedback and the Compare page show with it (quiz.js pairLine; REE-61). keep: hidden, the field stays
      // empty ([] or ''), as every genus record holds it (contentPut).
      content: {
        genus: {
          at: ['gen', 'x.gen'],
          slots: [
            {k: 'plain', n: 'Plain words', t: 'text'},
            {k: 'qt', n: 'ID tips', t: 'list'},
            {k: 'mn', n: 'Mnemonic', t: 'text', imr: 1},
            {k: 'imr', n: `${ORG.lecture} notes`, t: 'list', imr: 1, keep: 1},
            {k: 'sum', n: 'Summary', t: 'text', keep: 1},
            {k: 'crit', n: 'Coral ID Key criteria', t: 'list', keep: 1},
            {k: 'lsrc', n: 'Look-alike', t: 'text', map: 1},
            {k: 'ap', n: 'Tell apart', t: 'text', map: 1, cite: 'apsrc'},
            {k: 'check', n: `To check with an ${ORG.trainer}`, t: 'text'},
            {k: 'info', n: 'Other sources', t: 'list'}
          ]
        }
      },
      // The structure its content editor may change: its look-alike pairs between genera (look: a list of genus names;
      // the pair key a|b, v 1 or null), laid over data.json by structApply (genStructure); no circles. hold: the
      // withdrawals the ★ rule refuses (starHold, rule L5), never applied, shown as held on the admin's pages. A change
      // replays every player's progress (structStamp).
      structure: {
        pairs: {rank: 'genus', slot: 'look', hold: (R, P) => starHold(R, P), held: '★ rule'},
        apply: (R, X) => genStructure(R, X)
      },
      // The units its replay reads (core.js replayProgress gen: each genus's look-alikes and family), from data.json (gen
      // and x.gen): what the sheet builds its coral replay from under the structure in force (Code.gs subjRpl_, gen_).
      // It stays the subject of the sheet's unprefixed rv and replay (replay), never one of replayedSubjects. tab: the
      // sheet's tab of its replay records (Code.gs rplTab_), named before there was another subject; the others' take
      // "Replayed <name>".
      replayed: {gen: d => genLooks(d), tab: 'Replayed'},
      progress: ['slate', 'photos', 'groups'],
      // The first-launch question (CHOICE below): its words for this subject, one [answer, line] per CHOICE.opts id.
      start: {
        q: 'How well do you know corals?',
        opts: {
          new: ['I’m new to corals', 'Start from scratch: the app shows you the basics first.'],
          imr: [`I had the ${ORG.short} coral course`, `You have met the genera in the ${ORG.lecture}.`],
          know: ['I know corals well', `At ${ORG.short} or elsewhere: you can already name many genera.`]
        }
      },
      // The admin's part (one subject switch for the whole admin, its address prefix the subject's hash): cur, its part
      // of curation.json ('' = the top level); pages, the admin pages it has (null = every page; a page covers the
      // addresses under it); origins, where its photos come from, [key, name, short name] in the order of the photo
      // pages' filter chips (admin.js fbar, origin); csrc, the sources of its Candidates swiper; todo, the sections of its
      // To do (admin.js renderTriage) besides those every subject has: rule (out of the presence rule), sa (share-alike),
      // poor (Featured but rated Poor), sug (the judging agent's suggestions), and photos (a subject with its own part of
      // curation.json: its photo work as counts that open its pages, in All only).
      admin: {
        cur: '',
        pages: null,
        todo: ['rule', 'sa', 'poor', 'sug'],
        origins: [
          ['imr', ORG.lecture, ORG.short],
          ['own', 'Pierre', 'Pierre'],
          ['dauin', 'iNat Dauin', 'Dauin'],
          ['ph', 'iNat Philippines', 'PH'],
          ['world', 'iNat elsewhere', 'World']
        ],
        csrc: ['own', 'dauin', 'ph']
      }
    },
    {
      id: 'fish',
      dev: 'fish-',
      base: ['fbase', 'fpending'],
      name: 'Fish',
      icon: '<path d="M3 12c3-5 9-6.5 13-3.5L21 5v14l-5-3.5C12 18.5 6 17 3 12z"/><circle cx="8" cy="11" r=".9" fill="currentColor"/>',
      one: 'family',
      many: 'families',
      what: 'Fish',
      several: 'fish species',
      card: 'fish',
      lecture: `the ${ORG.fishPres}`,
      pv: 'fish.',
      hash: 'fish/',
      zoom: 'the markings and the fins',
      // A word a typed name may leave out (core.js treeTypeNames): "trigger" for Triggerfish.
      typeDrop: 'fish',
      // Out of beta (no beta label) and open to every player, signed out included (docs/ARCHITECTURE.md "Subjects").
      // 'group' would close it to its group again (the sheet keeps the Groups tab's rows).
      open: 'all',
      views: [['wide', 'Photo']],
      // sci: the scientific genera (app.js treeGenera, docs/FISH_PATH.md "Levels"). beyond: circle 3, the families beyond
      // the IMR course, on the path and in the % but opened by the player's choice (app.js UNITS fish opens). A stored
      // c2 / c3 choice (the old opt-in sets) is never read: a "no" to that old offer is not taken for this one. sp: the
      // species by their common names, on unless turned off on the What I learn card (app.js UNITS fish learn).
      optin: ['sci', 'beyond', 'sp'],
      // family: a family of the book (f:Damselfishes); the IMR course is a tag.
      rank: 'family',
      // Its species by their common names (step 1) and by their scientific names (step 2; docs/reviews/2026-11-18-species-
      // step2-plan.md §2.2): two independent trees, each its own units (LEVELS cn, sci).
      names: ['cn', 'sci'],
      // Switched to the id scheme (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6b, as the sea slugs' step 6a): its units are
      // spelt subject:rank:Key (fish:family:Damselfishes, fish:genus:Naso, fish:species:s091, fish:sciname:s091) in the app, its
      // stores and the sheet's computing. The old IMR entries' table stays in front of it (core.js unitIn: renamedId, then the
      // alias table idUp: t01 → f:Damselfishes → fish:family:Damselfishes), so an entry of the first course still reaches its
      // family. FISH_RENAMED itself stays as it was (treeGen reads the entries' families from it).
      renamed: {...FISH_RENAMED, scheme: true},
      replay: false,
      // Its progress replayed by the sheet from its own answers (docs/LEARNING.md "Fish: the progress replayed from the
      // answer log"; Code.gs replay_ per subject), served beside the corals' replay (replays: {fish: ...}) to an app that
      // asks for it. replay stays the corals': the subject the sheet rates photos and counts confusions from (each
      // subject's opening hold is its own: sync.js holdAdopt). gen: the replay's units, from fish.json. rvs: its own rules versions (FISH_RVS, rvsOf), so a change to its
      // replay never replays the corals. No floor: the log is the only reference, a fish bar may go down.
      // tree: its leaderboard's tree as the sheet makes it (treeBoardTree; Code.gs subjRpl_, board_). vars: the variant
      // table its replay reads (treeVarTable; Code.gs subjVar_), so the sheet takes a learned mark away when a variant
      // group has no right answer (rule D8).
      replayed: {
        gen: F => treeReplayGen(F),
        rvs: () => FISH_RVS,
        tree: F => treeBoardTree(F),
        vars: (F, Fs, S) => treeVarTable(F, Fs, S)
      },
      pool: {files: ['fish.json', 'fish-photos.json', 'fish-game.json', 'curation.json'], of: 'entries', as: ['f', 'ph', 'gm', 'cur']},
      // The app reads its pooled statistics (rule D4): photo ratings, unit offsets and pair counts at the rank asked, so its
      // draw, traps and look-alikes follow its players' answers. Its photo memory and format offsets stay the prior and
      // none (model.js pmem, pfmt), and its replay reads no pooled number: a row carries the scoring record it was scored
      // with.
      stats: true,
      // Its own achievements (FISH_ACH), in the shared record under ids of their own, never counted in the corals'.
      ach: true,
      achs: () => FISH_ACH,
      // Its own leaderboard (one per subject, no merged ranking): by its %, then its Elo (Code.gs board_ &s=fish;
      // progress.js loadBoard).
      board: true,
      // Its Analyses report: its units are what the questions ask, families and scientific genera (one, many: the
      // admin's words for them). photos 'judged': What makes a photo hard reads its photos' judged ease, phase and framing
      // (analysis.js photoMetaFish, from fish-game.json).
      analyses: {photos: 'judged', one: 'family or genus', many: 'families and genera'},
      // Its global score (docs/FISH_PATH.md "My progress (fish)"): treeScore over its tree (app.js UNITS fish tree), shown
      // as its headline % (model.js headPct) with its components (My progress's bars). The one switch: without it the
      // headline is the families' mean (progPct), and the rules that read it follow (app.js treeGate).
      score: TREE_SCORE,
      // Reference-level photos first in the draw, never only them; the judged ease's prior at the shared weight
      // (CALIB.ease). u 0.25: an unanswered photo's prior trusted to 0.5 logit, the photos' own spread around their unit
      // (0.5 squared); pool 30, a species' candidate cap, so a pool of 1,000 photos favours its easy ones as a pool of 30
      // does (docs/LEARNING.md "The fish draw in big pools", tools/fish_draw_sim.js).
      calib: {ref: 3, early: 1.5, u: 0.25, pool: 30},
      gate: TREE_GATE,
      // basics: Fish basics (proto/fishbasics.js), step 0 of the Learn path, with its own record (reefid-fish-basics)
      // and done feat. quiz-duel: the Duel tab on its look-alike pairs (app.js UNITS pairs).
      pages: ['basics', 'units', 'sheet', 'cmp', 'quiz', 'quiz-custom', 'quiz-duel', 'pairs'],
      closed: CLOSED_TREE,
      basics: {feat: '_fbasics'},
      // Its sheets (learn.js viewTreeSheet; docs/reviews/2026-11-05-fish-sheets-study.md, option B): one per family of the
      // identification key, genus and species, each in its address's word with the prefix of its id (fish.json ids
      // f:Damselfishes, g:Chromis; a species by its name, s:Chromis ternatensis): #fish/learn/genus/Chromis.
      sheets: {family: 'f:', genus: 'g:', species: 's:'},
      // The text slots its content editor may edit on each rank's sheets (docs/ARCHITECTURE.md "The content editor's
      // edits"), laid over fish.json by contentApply: at, where the rank's records sit in the built file (a list of records
      // with an id, or a map by id); each slot k, its name in curation.json (a field of the record; a.b, a field inside
      // one; with rows or map, k/<other id> is one line of a keyed field, [[id, text]] or {id: text}, at the ids the base
      // holds only: a new id would be a new pair, which is structure); t, its type (text, one string; list, a list of
      // strings replaced whole); n, its name on the admin's pages; imr, the IMR's own words (their label stays); f, the
      // record's field when it is not k (a wink family's note is its surprise card's line).
      content: {
        family: {
          at: 'families',
          slots: [
            {k: 'cues', n: 'ID tips', t: 'list', imr: 1},
            {k: 'phase', n: 'Phases', t: 'list', imr: 1},
            {k: 'look', n: 'Look-alike', t: 'text', rows: 1},
            {k: 'marks', n: 'ID marks', t: 'list'},
            {k: 'life', n: 'Behaviour, habitat, size', t: 'list'},
            {k: 'apart', n: 'Tell apart', t: 'text', map: 1},
            {k: 'juv.note', n: 'Juveniles', t: 'text'},
            {k: 'note', n: 'Note', t: 'text', f: 'enote'}
          ]
        },
        genus: {
          at: 'genera',
          slots: [
            {k: 'cues', n: 'ID tips', t: 'list', imr: 1},
            {k: 'note', n: 'Note', t: 'text', f: 'enote'}
          ]
        },
        species: {at: 'species', slots: [{k: 'note', n: 'Note', t: 'text', f: 'enote'}]}
      },
      // The structure its content editor may change, laid over fish.json by structApply before the text slots: circle,
      // the rank whose records carry a circle (of: the circles; null in curation.json: in no circle, off the game) and
      // pairs, the rank whose look-alikes are declared (the pair key a|b, v 1 or null) in its rows slot (look: [[other id,
      // words]]). apply: the records written from the circles and pairs in force (treeStructure: a family's circle onto
      // its teaching nodes, genera and species, start kept to circle 1). A change replays every player's progress
      // (structStamp).
      structure: {
        circle: {rank: 'family', of: [1, 2, 3]},
        pairs: {rank: 'family', slot: 'look'},
        apply: (F, X) => treeStructure(F, X)
      },
      progress: ['photos'],
      // The fish welcome question (docs/FISH_PATH.md "The fish welcome question and the IMR answer"): the coral
      // question's twin, the same three answers' variables (CHOICE.opts). "new" offers Fish basics first.
      start: {
        q: 'How well do you know reef fish?',
        opts: {
          new: ['I’m new to reef fish', 'Start from scratch: the basics first, then a few easy families.'],
          imr: [`I’m at ${ORG.short} (Research Assistant programme)`, `You are learning the ${ORG.short} survey families.`],
          know: ['I know reef fish well', 'A diver or a guide: you can already name many families.']
        }
      },
      // The pages not about one subject (reports, errors, players) and its own (docs/ROADMAP.md "Admin for every
      // subject"). origins: no IMR photos for fish, iNaturalist only: Pierre's own, then by place.
      admin: {
        cur: 'fish',
        // files: the public files the admin reads its units and photos from (admin.js unitReg; the app's UNITS get): f,
        // its tree; ph, its first photos (none for a subject without); gm, its game photos; cand, its candidate photos
        // (admin.js fishLoad: Photos › Tree's tools, Candidates).
        files: {f: 'fish.json', ph: 'fish-photos.json', gm: 'fish-game.json', cand: 'data/fish-cand.json'},
        // autosort: the fish auto-sort writes its part at each admin load (admin.js fishAutoRun, autosort.js fishRun),
        // the candidates judged sure that the game does not take in by itself.
        autosort: true,
        // circles: the words the admin's Tree names each circle in, beside its number (admin-content.js circleLab): the
        // players' own, "the IMR course's families", "the family that opens right after the IMR course's" and "the
        // families beyond the IMR course" (docs/spec/fish.md "Circles"). A circle with no words is its number alone.
        circles: {1: ORG.course, 2: 'After the course', 3: 'Beyond the course'},
        // tags: its rubric (judging/FISH.md "Tags"), as treeRubric lays it out: its views (the profile is the good one: said
        // by the judged line only), its light, and the flags Pierre may set (the tool adds p and r itself).
        tags: treeRubric('fish', 'fish', {
          0: [
            ['p', 'Profile', '', {full: 'profile'}],
            ['o', 'Oblique', 'oblique'],
            ['h', 'Head-on', 'head-on'],
            ['t', 'Tail', 'tail view'],
            ['d', 'Above', 'from above']
          ],
          2: [
            ['g', 'Good light'],
            ['d', 'Dim', 'dim light'],
            ['n', 'Night', 'night livery']
          ],
          flags: [
            ['j', 'Juvenile', '', {full: 'juvenile'}],
            ['c', 'Camouflage', 'camouflage'],
            ['w', 'Watermark', 'watermark']
          ]
        }),
        // To do › All lists the reports, flags and errors with its photo work (todo), never the corals' photo sections;
        // Points, the fish points of data/points.json.
        todo: ['photos'],
        pages: [
          'inbox/todo/all',
          'inbox/todo/reports',
          'inbox/todo/errors',
          // Health: the fish photos everyone misses, with their family page's tools, and the units players are stuck on
          // (admin.js statsHealth, healthBad, healthGenera)
          'inbox/todo/health',
          'inbox/todo/points',
          'inbox/coverage/games',
          'players/list',
          'photos/tree',
          'photos/candidates',
          'photos/review/ease',
          'photos/review/phase-framing',
          // By difficulty: its photos ranked by their answers alone (admin.js renderFishDiff; the sheet rates the corals'
          // photos only)
          'photos/review/by-difficulty',
          'photos/look-alikes',
          // Photo stats › Overview: its photos in play, the answers per photo from the answers alone (admin.js pstatsFish).
          // No Difficulty: its numbers are the sheet's photo ratings, the corals' only.
          'photos/stats/overview',
          // Its Analyses report's views (admin-analyses.js), and the views drawn live from its answers (admin.js
          // LIVE_STATS): Stops (statsHealth, healthSheets), Pairs (statsConf) and Answer log (statsPlayers).
          'analyses/overview',
          'analyses/speed',
          // What makes a photo hard on its judged features (analyses photos 'judged')
          'analyses/difficulty/photos',
          'analyses/difficulty/formats',
          'analyses/difficulty/mix-ups',
          'analyses/difficulty/time',
          'analyses/difficulty/pairs',
          // Heatmap (admin-heatmap.js): every unit against every unit at each rank asked, live from its answers, families
          // in their identification key group, genera in their family
          'analyses/difficulty/heatmap',
          'analyses/learning/practice',
          'analyses/learning/after-a-break',
          'analyses/learning/sessions',
          'analyses/learning/profiles',
          'analyses/learning/answer-log',
          'analyses/learning/stops'
        ],
        // obs: its word for the observations a question's photos come from (Analyses › Difficulty › Pairs: the corals'
        // Colonies, a question showing one colony's views).
        obs: 'Observations',
        origins: [
          ['own', 'Pierre', 'Pierre'],
          ['dauin', 'iNat Dauin', 'Dauin'],
          ['ph', 'iNat Philippines', 'PH'],
          ['world', 'iNat elsewhere', 'World']
        ]
      }
    },
    {
      // The sea slugs (docs/ARCHITECTURE.md "Subjects"; docs/reviews/2026-11-15-nudibranch-mode-study.md): circles by
      // popularity, the Philippines as its area, scientific names only. Read through the fish engine (app.js UNITS seaslug:
      // seaslug.json and seaslug-game.json, built by tools/seaslug_game.py): its genera the units from the start
      // (unitRank), its families structure only; the species have their sheets.
      id: 'seaslug',
      dev: 'seaslug-',
      base: ['sbase', 'spending'],
      name: 'Sea slugs',
      icon: '<path d="M3 16.5c2.2-3 5.4-4.3 9.3-4.3 3.6 0 6.5 1.3 8.7 3.9-2.8 1.3-5.8 1.9-9 1.9-3.3 0-6.3-.5-9-1.5z"/><path d="M6.5 13.4 5.2 9.6M9 12.6l.2-3.8M17.6 13.4c0-1.6.8-2.8 2.2-3.5M17.6 13.4c.9-1.2 2-1.7 3.4-1.6"/>',
      one: 'genus',
      many: 'genera',
      what: 'Sea slug',
      several: 'sea slug species',
      card: 'sea slug',
      lecture: 'a sea slug ID course',
      pv: 'seaslug.',
      hash: 'seaslug/',
      zoom: 'the rhinophores, the gills and the pattern of the mantle',
      beta: {
        kick: 'Sea slugs…',
        line: '<b>Sea slugs are in beta</b>: nudibranchs and other sea slugs of the Philippines, by their scientific names, iNaturalist photos for now. Feedback welcome.'
      },
      // Open to every player, signed out included, the beta label kept (docs/ARCHITECTURE.md "Subjects"). 'group' would
      // close it to its group again.
      open: 'all',
      views: [['wide', 'Photo']],
      // Its genera are its units from the start. ssp: its species by their scientific names, on unless turned off on the
      // What I learn card (app.js UNITS seaslug learn).
      optin: ['ssp'],
      rank: 'family',
      unitRank: 'genus',
      // Its species by their scientific names only (Q369, 2026-11-15: the English names are information, never a choice).
      names: ['sci'],
      // The unit ids whose key is more than letters and digits, each with the Key it takes in the id scheme (core.js
      // ID_ALIASES): its one informal species, as its scientific-name unit's id already spells it (spUnitId).
      idKeys: {'s:x:goniobranchus-sp5': 'xgoniobranchussp5'},
      // Switched to the scheme (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6a): its units are spelt subject:rank:Key
      // in the app, its stores and the sheet's computing; its alias table is ID_ALIASES (core.js idUp, the same rule and the
      // names above), which every old id goes through (unitIn: renameUnits, renameLogEntry; the sheet's idKept). No old entry
      // to rename: ids stays {}. Its content files keep the old ids until the builders move (idsOfFile reads them as the
      // scheme's), its addresses keep their prefixes (sheets: routeOut, routeIn translate).
      renamed: {ids: {}, scheme: true},
      // Its progress replayed by the sheet from its own answers, as the fish's (Code.gs replays_; rules D5, D8, D9): its
      // units from seaslug.json, the genera played from the start (treeReplayGen at its unitRank), its own rules versions
      // (SEASLUG_RVS), its records in the "Replayed Sea slugs" tab. tree: its leaderboard's tree as the sheet makes it,
      // its genera on the trunk (treeBoardTree at its unitRank; Code.gs subjRpl_, board_), as the fish's.
      replay: false,
      replayed: {
        file: 'seaslug.json',
        gen: F => treeReplayGen(F, 'genus'),
        rvs: () => SEASLUG_RVS,
        tree: F => treeBoardTree(F, 'genus')
      },
      // Its own leaderboard, shown to those who see the subject (progress.js boardLive): by its % then its Elo, its players
      // behind its rules ranked by their replay (Code.gs board_; rule D8).
      board: true,
      // Its global score, the fish's (TREE_SCORE): treeScore over its tree, its 78 genera on the trunk and its species by
      // their scientific names on the branches, each credited its scientific value alone (treeScoreTree; docs/decisions/
      // 2026-12-04-seaslug-score-tree-core.md). Its headline and its board stay the genera's mean while its apps have no
      // tree for it (app.js UNITS seaslug tree) and send the board its genera (Code.gs board_ ranks by a list it keeps);
      // once they send a tree, the board ranks by the one the sheet makes (replayed tree), as the fish's.
      score: TREE_SCORE,
      // Its game photos: its tree, its game file and its part of curation.json (treeCur), its genera the units, as the
      // app builds them, so the sheet pools its own answer statistics (Code.gs statsSubjects_: "Stats Sea slugs",
      // ?stats=1&s=seaslug). stats: the app reads them (sync.js loadOwnStats), so a data look-alike seeded from
      // iNaturalist (model.js dataSeed) is dropped once the players tell the pair apart.
      pool: {files: ['seaslug.json', 'seaslug-game.json', 'curation.json'], of: 'entries', as: ['f', 'gm', 'cur']},
      stats: true,
      // Its Analyses report, by genus: photos 'judged', its photos' judged ease, phase and framing from its game file
      // (analysis.js photoMetaFish), as the fish's.
      analyses: {photos: 'judged'},
      // Its own achievements (SEASLUG_ACH), in the shared record under ids of their own (ss...), never counted in the
      // corals' or the fish's.
      ach: true,
      achs: () => SEASLUG_ACH,
      // The fish's draw calibration (every photo carries a judged ease, judging/SEASLUG.md), the floor shared over 20
      // observations, the sea slugs' candidate count.
      calib: {ref: 3, early: 1.5, u: 0.25, pool: 20},
      gate: TREE_GATE,
      // basics: Sea slug basics (proto/seaslugbasics.js), step 0 of the Learn path, with its own record
      // (reefid-seaslug-basics) and done feat.
      pages: ['basics', 'units', 'sheet', 'cmp', 'quiz', 'quiz-custom', 'quiz-duel', 'pairs'],
      closed: CLOSED_TREE,
      basics: {feat: '_sbasics'},
      sheets: {family: 'f:', genus: 'g:', species: 's:'},
      // The text slots its content editor may edit on each rank's sheets (as the fish's), laid over seaslug.json by
      // contentApply (app.js treeBuild and the sheet's replay alike): a family's and a genus's ID marks
      // (tools/seaslug_cues.json; contentPut keeps a line's source numbers when the line is kept word for word) and the
      // free note on every rank. No IMR slot. lsrc/<other genus>: a genus's look-alike line, the sources that name the
      // pair (srcs: [{t, u}], tools/seaslug_game.py genus_looks), shown on the sheet's Don't confuse with (learn.js
      // treeGenusLooks), at the pairs the base holds only (a new pair is structure).
      content: {
        family: {
          at: 'families',
          slots: [
            {k: 'marks', n: 'ID marks', t: 'list'},
            {k: 'note', n: 'Note', t: 'text', f: 'enote'}
          ]
        },
        genus: {
          at: 'genera',
          slots: [
            {k: 'marks', n: 'ID marks', t: 'list'},
            {k: 'lsrc', n: 'Look-alike', t: 'srcs', map: 1},
            {k: 'note', n: 'Note', t: 'text', f: 'enote'}
          ]
        },
        species: {at: 'species', slots: [{k: 'note', n: 'Note', t: 'text', f: 'enote'}]}
      },
      // The structure its content editor may change (docs/ARCHITECTURE.md "The content editor's edits"): its declared
      // look-alike pairs between genera (look: the genera a specialist source names; the pair key a|b, v 1 or null), laid
      // over seaslug.json by structApply (srcsStructure: both genera's look and lsrc lines, an added pair out of dlook).
      // The genera of a family stay each other's look-alikes whatever is withdrawn (treeGenUnits); the data look-alikes
      // (dlook) are the players' answers' to drop (model.js dataSeed); no circles (a genus's circle is its best species',
      // from the build). A change replays every player's progress (structStamp).
      structure: {
        pairs: {rank: 'genus', slot: 'look'},
        apply: (F, X) => srcsStructure(F, X)
      },
      progress: ['photos'],
      // No IMR content: no "I'm at IMR" answer.
      start: {
        q: 'How well do you know sea slugs?',
        opts: {
          new: ['I’m new to sea slugs', 'Start from scratch: a few easy genera first.'],
          know: ['I know sea slugs well', 'A diver or a photographer: you can already name many genera.']
        }
      },
      // Its admin part: its own key in curation.json (Pierre's choices on its photos, applied by the app through treeCur
      // and by tools/seaslug_game.py), the pages not about one subject's photos, its Players page holding its beta
      // group, and its Photos › Tree with the fish's photo tools.
      admin: {
        cur: 'seaslug',
        // Its files, read by the admin for a reported photo's tile, credits and identification (To do › Reports), and
        // for Photos › Tree (its candidates: Not this, the candidates waiting).
        files: {f: 'seaslug.json', gm: 'seaslug-game.json', cand: 'data/seaslug-cand.json'},
        // target: a species' photos in play its Candidates fill up to (autosort.js fishTarget; the fish's FISHT by
        // default): the game's cap, tools/seaslugs.json photoTarget gameCap (tools/seaslug_game.py puts the sure ones in
        // play up to it; tests/seaslugadmin.test.js keeps the two equal).
        target: 12,
        // circles: the admin's words for its circles, beside their numbers (the fish's field), as Pierre decided them
        // (2026-11-15, Q377): circle 1 the stars and the most common species, circles 2 and 3 the next ones by commonness
        // (docs/reviews/2026-11-15-seaslug-list.md §1.6 and §4).
        circles: {1: 'Stars and most common', 2: 'Next most common', 3: 'Less common'},
        // tags: its rubric (judging/SEASLUG.md "Tags"), as treeRubric lays it out: its six views (the dorsal, lateral and
        // oblique are the good ones: said by the judged line only), its light without night livery, and the flags Pierre
        // may set (the fish's j c w, and f, features hidden).
        tags: treeRubric('sea slug', 'sea slugs', {
          0: [
            ['d', 'Dorsal', '', {full: 'dorsal'}],
            ['p', 'Lateral', '', {full: 'lateral'}],
            ['o', 'Oblique', '', {full: 'oblique'}],
            ['h', 'Head-on', 'head-on'],
            ['t', 'Rear', 'from behind'],
            ['v', 'Ventral', 'ventral']
          ],
          2: [
            ['g', 'Good light'],
            ['d', 'Dim', 'dim light']
          ],
          flags: [
            ['j', 'Juvenile', '', {full: 'juvenile'}],
            ['c', 'Camouflage', 'camouflage'],
            ['w', 'Watermark', 'watermark'],
            ['f', 'Features hidden', 'features hidden']
          ]
        }),
        todo: [],
        // Points: its own (data/points.json subj seaslug: the taxonomic groups' WoRMS / iNaturalist difference, rule C5).
        // Heatmap (admin-heatmap.js): every genus against every genus, live from its answers, the genera in their family's
        // block, the families in their taxonomic group (seaslug.json taxa).
        pages: [
          'inbox/todo/all',
          'inbox/todo/reports',
          'inbox/todo/errors',
          'inbox/todo/points',
          // Health: the photos everyone misses with their tools, the genera players are stuck on, from its answers
          // (admin.js statsHealth, healthBad, healthGenera)
          'inbox/todo/health',
          'players/list',
          // Photos › Tree › Key: the fish's node pages and photo tools on
          // its tree (admin.js renderFishUnits and its tiles), its genus-level photos (gl) a leaf of their genus, its sheets'
          // text slots (content above). WoRMS: the reference taxonomy's tree (seaslug.json ref, tools/seaslug_worms.py;
          // admin.js fuWormsOf), as the fish's.
          'photos/tree/key',
          'photos/tree/worms',
          // Candidates: data/seaslug-cand.json one at a time, as the fish's (admin-fish.js
          // renderFishCand), a photo moved with Not this waiting as its new species' candidate; no auto-sort (autosort)
          'photos/candidates',
          // Photo stats › Overview: its photos in play in its words (admin.js pstatsFish), its genus-level photos counted
          // at their genus, never as a species (autosort.js fishCov)
          'photos/stats/overview',
          'analyses/difficulty/heatmap',
          // Its Analyses report's views (analyses above; admin-analyses.js), and the views drawn live from its answers
          // (admin.js LIVE_STATS), as the fish's
          'analyses/overview',
          'analyses/speed',
          'analyses/difficulty/photos',
          'analyses/difficulty/formats',
          'analyses/difficulty/mix-ups',
          'analyses/difficulty/time',
          'analyses/difficulty/pairs',
          'analyses/learning/practice',
          'analyses/learning/after-a-break',
          'analyses/learning/sessions',
          'analyses/learning/profiles',
          'analyses/learning/answer-log',
          'analyses/learning/stops'
        ],
        obs: 'Observations',
        origins: [
          ['own', 'Pierre', 'Pierre'],
          ['dauin', 'iNat Dauin', 'Dauin'],
          ['ph', 'iNat Philippines', 'PH'],
          ['world', 'iNat elsewhere', 'World']
        ]
      }
    }
  ];
  // The subject chosen on this device (Home or the header), synced with the player's settings.
  const SUBJECT_KEY = 'reefid-sync-subject';
  const subjectOf = id => SUBJECTS.find(s => s.id === id) || SUBJECTS[0];
  // The difficulty engine's calibration, shared by every subject (SUBJECTS calib may set a field for a subject, with its
  // reason, rule S1): ease 0.3, the logits a point of judged ease weighs in a photo's prior, for every subject whose
  // photos carry a judged ease (docs/decisions/2026-11-23-judged-ease-weight.md); ref 1, no draw bonus;
  // early 0, no lean at the start; u unset, a photo nobody answered as unsure as model.js CAL.U says; pool unbounded,
  // every observation keeps the whole floor (model.js PICKD.FLOOR).
  const CALIB = {ease: 0.3, ref: 1, early: 0, pool: Infinity};
  const calibOf = s => ({...CALIB, ...((s && s.calib) || {})});
  // The rank subject s's game units are at (SUBJECTS unitRank, else its rank): what an answer on one of them logs, and the
  // rank app.js rankOf reads as the subject's own.
  const unitRankOf = s => (s && (s.unitRank || s.rank)) || '';
  const subjKey = (s, name) => KEYS.SYNC + subjectOf(s).id + '-' + name;
  const subjDev = (s, name) => KEYS.APP + subjectOf(s).dev + name;
  // A subject that opens to a group of players (SUBJECTS open: 'group'), not to everyone: the app, the admin and the sheet
  // keep a group for it (app.js subjOpen, admin.js groupOn, Code.gs groupIds_). Any other value opens it to all.
  const subjGroup = S => !!S && S.open === 'group';
  // Whether a card or note x concerns subject id (rule S1: the data says which subject a card is about, never the
  // engine): one with no subj is the engine's and shows in every subject; subj, a subject id or a list of them, only there.
  const subjIn = (x, id) => !x || x.subj == null || [].concat(x.subj).includes(id);
  // The notes one card shows (progress.js recalcNotice): from due, the notes not seen yet (oldest first), the longest run
  // one subject can show, and that subject: the one on screen (sid) when the first note may show there, else the first
  // note's first subject. The notes after the run wait for the next card, so marking the run's last one seen (the notes
  // are seen in order) never passes over another subject's note. {sid, L}, L empty when nothing is due.
  const noteRun = (due, sid) => {
    const L = Array.isArray(due) ? due : [],
      s = !L.length || subjIn(L[0], sid) ? sid : [].concat(L[0].subj)[0],
      n = L.findIndex(x => !subjIn(x, s));
    return {sid: s, L: n < 0 ? L : L.slice(0, n)};
  };
  // The subject of the sheet's first replay path (SUBJECTS replay: the corals): its replay, and the subject of an
  // unlabelled row. The sheet's photo memory follows it too (SUBJECTS offsets).
  const replaySubject = () => (SUBJECTS.find(S => S.replay) || SUBJECTS[0]).id;
  // The other subjects whose progress the sheet replays from their own answers (SUBJECTS replayed: fish), by id.
  const replayedSubjects = () => SUBJECTS.filter(S => !S.replay && S.replayed).map(S => S.id);
  // The subject of an answer: the app's log entry's s, and an answer-log row's index LOG_SUBJ in both the sheet's
  // readAnswers rows and its Answers tab rows (column Subject). An entry or row without one is the corals'.
  const LOG_SUBJ = 17;
  // The scoring record (scoreRec; column Scoring, W) at index LOG_SC in the sheet's readAnswers rows,
  // its Answers tab rows and the replay rows (Code.gs rowOf_, logRow) alike.
  const LOG_SC = 22;
  // An answer's id (its attempt id, answerId; column Id) at index LOG_RID of a replay row (logRow, Code.gs rowOf_), past
  // the readAnswers rows' last column, so a row read for the admin or a study carries none: the replay counts an id
  // once (replayProgress, REE-351).
  const LOG_RID = 24;
  const ansSubject = a => String((a && a.s) || '') || SUBJECTS[0].id;
  const rowSubject = r => String((r && r[LOG_SUBJ]) || '') || SUBJECTS[0].id;
  // A surprise card's answer (quiz.js winkShow), logged like every other answer and never counted: mode WINK_MODE in the
  // app's log entry (m) and at index LOG_MODE of an answer-log row. No progress, ability, hold, replay, photo rating,
  // confusion, exposure, count or analysis reads one: subjRows and subjEntries leave them out, and so do the sheet's
  // readers (Code.gs replayed_, answers_, the Activity tab).
  const WINK_MODE = 'wink',
    LOG_MODE = 5;
  const winkEntry = a => !!a && String(a.m || '') === WINK_MODE;
  const winkRow = r => !!r && String(r[LOG_MODE] || '') === WINK_MODE;
  // The rows (or log entries, entries) of one subject, the replayed one by default: every reader of the answer log that
  // computes a subject's statistics (the analyses, the evaluation tools, the admin) keeps only that subject's rows, so a
  // fish answer never counts in a coral result; a surprise card's answer counts in none (winkRow, winkEntry).
  const subjRows = (rows, id = replaySubject()) => (Array.isArray(rows) ? rows : []).filter(r => r && rowSubject(r) === id && !winkRow(r));
  const subjEntries = (log, id = replaySubject()) =>
    (Array.isArray(log) ? log : []).filter(a => a && ansSubject(a) === id && !winkEntry(a));
  // How many answers each subject has in the answer log, {subject id: count}: its rows with a player (index 0, the name in
  // the Answers tab, the anonymous id in readAnswers) that subjRows keeps for it. The one count behind a subject's
  // Analyses refit, every 1000 of its own answers: the sheet's head (Code.gs analyses_), the Action (tools/analyses.js)
  // and the admin's status line.
  const subjCounts = rows => {
    const R = (Array.isArray(rows) ? rows : []).filter(r => r && r[0]);
    return Object.fromEntries(SUBJECTS.map(S => [S.id, subjRows(R, S.id).length]));
  };
  // A subject's first-launch answer (CHOICE): reefid-sync-<subject>-start, synced with the player's progress.
  const startKey = s => subjKey(s, 'start');
  // An answer's words for a subject (SUBJECTS start): [answer, line], null for an unknown answer.
  const startText = (s, c) => ((subjectOf(s).start || {}).opts || {})[c] || null;

  // Fish (fish.json, built by tools/build_fish.py; docs/spec/fish.md "The game's units: families, genera, species"):
  // treeGen(F, photos, sheet) makes each of the book's families a record the engine reads like a coral genus's (app.js
  // GX): {id (f:Damselfishes), name (the book's English name), fam (the line under it), imr, look (family ids), lk (how
  // to tell each apart, IMR's words), qt (the IMR cues), group and forms (its group in the identification key in force,
  // rule S3: the wrong choices start in other groups, as coral growth forms), ig, cm, views {wide} (easyRank order;
  // cover its first), levels 1, circle, wink, names (accepted when typed), first (the starter core)}. Returns {gen, c1
  // / c2 / c3 (each circle's families, all on the path and in the progress), winks (surprise cards, never questions),
  // key ({id, region, cite, short}, null for none), groups, sheet ({species id: [photo]}: a use: 'ref' photo never
  // joins a game, docs/spec/fish-photos.md "Sheet-only photos")}.
  const sheetOnly = p => !!p && p.use === 'ref';
  // The rights a photo comes with (docs/ARCHITECTURE.md "Photo rights tie-break"): 'imr' an IMR lecture photo, 'book' a
  // Coral Finder book photo, 'own' Pierre's own (whatever its licence), 'open' CC0 or CC BY, 'nc' the rest (CC BY-NC, or
  // no licence read). licOf: the photo's licence code, its lic, else read from its credit a ("(CC BY-NC-SA)" ->
  // cc-by-nc-sa, "no rights reserved" -> cc0), null when neither says; the admin's presence.js licence.
  // tools/rights.py is the Python copy of all three (tests/rights.test.js). rightsRank is the tie-break key, last of an
  // order between otherwise-equal photos and never above quality, ease or variety (rule P1): 0 own or open, 1 the rest.
  function licOf(p) {
    if (!p) return null;
    if (p.lic) return String(p.lic).toLowerCase();
    const m = /\((CC0|CC[ -][A-Z -]+?)\)/.exec(p.a || '');
    if (!m) return /no rights reserved/i.test(p.a || '') ? 'cc0' : null; // iNaturalist's CC0 credit
    return m[1] === 'CC0' ? 'cc0' : 'cc-' + m[1].slice(3).toLowerCase().trim().split(/\s+/).join('-');
  }
  // An IMR lecture photo traced to its original source (data.json course pg, the page that credits it) is 'nc', its
  // site's terms (Corals of the World: non-commercial or academic use with citation); one not traced stays 'imr'.
  function rightsClass(p) {
    if (!p) return 'nc';
    if (p.imr) return p.pg ? 'nc' : 'imr';
    if (p.cf) return 'book';
    if (p.own) return 'own';
    return /^(cc0|cc-by)$/.test(licOf(p) || '') ? 'open' : 'nc';
  }
  const rightsRank = p => (/^(own|open)$/.test(rightsClass(p)) ? 0 : 1);
  // How much a judged photo looks like a reference photo (judging/FISH.md, its tags jt): a point for each field-guide
  // trait (profile, whole fish, good light, no colour loss, sharp, large, one fish), a point off for a juvenile,
  // camouflage or out of the water. Read from what the photo shows, never from its route in: the flag r (a reference
  // source shows it for the species) weighs nothing (docs/decisions/2026-11-19-fish-reference-from-photo.md). 0 for a
  // photo with no tags. Ties only: the ease ranks first (easyRank).
  const REF = {good: ['p', '1', 'g', '0', 's', 'l', '1'], bad: 'jca'};
  function refScore(jt) {
    const c = String(jt || '');
    if (c.length < 7) return 0;
    const fl = c.slice(7).replace(/\d+$/, '');
    return REF.good.reduce((t, v, i) => t + (c[i] === v ? 1 : 0), 0) - [...REF.bad].filter(x => fl.includes(x)).length;
  }
  // The order a unit's photos are met in when the order matters (the card's photo, the list's first photos, the sheets):
  // the first photos a player sees are easy, near-reference ones, and the source never ranks (docs/LEARNING.md "Fish:
  // easy, reference-like photos first, whoever took them"). A reference-level photo (refLevel) comes first; then, within
  // each of the two groups, d(p), the photo's difficulty, lower = easier (by default its judged ease, a photo with none
  // as a middle one, 3; app.js passes model.js photoDiff, which blends in the players' answers); then the most
  // reference-like (refScore); then the rights (rightsRank); then a fixed hash of the file name, never the list's order,
  // which says who took a photo. fHash loops over the name's characters as [...f] reads them without building the array
  // (some 15,000 fish photos at each build).
  const fHash = f => {
    let h = 2166136261;
    for (const c of String(f)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    return h;
  };
  // Reference level: every photo of reference quality, whoever took it, read from the photo alone (rule P1;
  // docs/decisions/2026-11-19-fish-reference-from-photo.md): a photo judged very easy (ease 4 or 5) whose tags read the
  // reference look (profile, whole, good light, true colours, sharp, large or medium, one fish or a school of it; no
  // juvenile, camouflage or out of water). The route it came in by (rep, the flag r) only lets it into the base first
  // (tools/fish_game.py tier), never places it.
  const REF_LOOK = /^p1g0s[lm][1s]$/;
  // The look's last letter is the count: one kind of fish (1 or s), never a photo with other species in view (o, k, the
  // legacy m) or an unclear subject (x), rule P3 (o is in play, never a reference).
  const refLevel = p => !!p && (p.e || 0) >= 4 && REF_LOOK.test(String(p.jt || '').slice(0, 7)) && !/[jca]/.test(String(p.jt).slice(7));
  const refFirst = p => (refLevel(p) ? 0 : 1);
  // A photo's judged phase (docs/LEARNING.md "Juveniles and colour phases on their unit's mastery"): its record's phase
  // word ph (juvenile, male, female, intermediate: tools/fish_game.py, as autosort.js fishPhase reads it), else 'juvenile' when its
  // tags carry the juvenile flag (judging/FISH.md "Tags": a flag after the code's 7 letters); '' for none, every coral
  // photo among them. The tags' phase flag p marks every photo of an entry whose sexes differ, not the photo's own phase.
  const PHASE_JUV = 'juvenile';
  const phaseOf = p => (!p ? '' : p.ph ? String(p.ph) : /j/.test(String(p.jt || '').slice(7)) ? PHASE_JUV : '');
  // The photo variants on their unit's mastery, one rule for every level (docs/LEARNING.md "Juveniles and colour phases
  // on their unit's mastery"). A variant is a slice of a unit's photos asking the same name (its juveniles, its sexes and
  // colour phases), with no progress of its own: it comes as the unit asked is mastered. Its kind (VAR_KINDS; '' none):
  // jE an early-class juvenile (its family's juvenile class A, or a genus or species in its early list: they help learn
  // the family early), jL a late-class one (class B, or in late), j any other juvenile, ph a sex or colour phase. juv:
  // the family's juvenile classes (fish.json juv: cls, early, late; without them every juvenile is j). A name in early or
  // late is a genus or a species: the photo's taxon t is that name or starts with it and a space.
  const VAR_KINDS = ['', 'jE', 'j', 'jL', 'ph'];
  const varKindOf = (p, juv) => {
    const w = phaseOf(p);
    if (!w) return '';
    if (w !== PHASE_JUV) return 'ph';
    const J = juv || {},
      t = String(p.t || ''),
      hit = L => (L || []).some(x => t === x || t.startsWith(x + ' '));
    return J.cls === 'A' || hit(J.early) ? 'jE' : J.cls === 'B' || hit(J.late) ? 'jL' : 'j';
  };
  // Each kind's thresholds [from, full] on the bar of the unit asked (model.js genScore): a variant photo weighs 0 below
  // from, then rises in a straight line to its full weight at full (a step when they are equal). The defaults, one table
  // for every subject: an early-class juvenile from the unit's first question; another juvenile and a sex or colour
  // phase from Open Water (0.5) to Advanced (0.8); a late-class juvenile at Advanced (0.8), so every variant group is in
  // before the mastery exam opens at 0.85. A family overrides any kind on its record (fish.json varAt, beside juv:
  // tools/fish_source.json), read for its own units and those hanging from it (model.js varAtOf).
  const VAR_AT = {jE: [0, 0], j: [0.5, 0.8], jL: [0.8, 0.8], ph: [0.5, 0.8]};
  const varRamp = (x, at) => {
    const [a, b] = at || [0, 0];
    return x + 1e-9 < a ? 0 : b > a ? Math.min(1, (x - a) / (b - a)) : 1;
  };
  // The variant group a kind belongs to ("Learned" asks a right answer on each group a unit has): its juveniles ('juv',
  // every class), its sexes and colour phases ('ph'); '' none.
  const VAR_GROUPS = ['juv', 'ph'];
  const varGroup = v => (!v ? '' : v === 'ph' ? 'ph' : 'juv');
  // The groups left, in one place for the app and the sync sheet (rules D8, D9: the sheet's replay takes a learned
  // mark away from the answer log for every player at once, the app's exam asks the same groups: model.js varLeft).
  // VAR_FULL: the observations at full weight under which nothing is held back (model.js PICKD.VARIETY; tests check they
  // agree). varUnit(L, juv, at): what the rule reads of a unit's exam photos L (model.js examPics), null when none is a
  // variant: n, the distinct observations of its photos with no variant; v, one [photo file, kind, observation] per
  // variant photo, its observation a small index, -1 when a photo with no variant shares it (counted in n already); at,
  // each kind's thresholds (at(kind): model.js varAtOf). The sheet keeps one per unit (treeVarTable), so its size stays
  // small: no address, no record.
  const VAR_FULL = 3;
  function varUnit(L, juv, at) {
    const plain = new Set(),
      vs = [];
    (L || []).forEach(p => {
      const k = varKindOf(p, juv),
        o = String(p.o || p.f);
      if (k) vs.push([p.f, k, o]);
      else plain.add(o);
    });
    if (!vs.length) return null;
    const ids = [...new Set(vs.filter(x => !plain.has(x[2])).map(x => x[2]))],
      A = {};
    vs.forEach(([, k]) => (A[k] = A[k] || (typeof at === 'function' ? at(k) : (at || {})[k]) || VAR_AT[k] || [0, 0]));
    return {n: plain.size, v: vs.map(([f, k, o]) => [f, k, plain.has(o) ? -1 : ids.indexOf(o)]), at: A};
  }
  // The variant groups of unit U (varUnit) released at bar x (each kind's ramp above 0; every one under the fallback:
  // fewer than VAR_FULL observations at full weight, as model.js varOf) with no photo answered right in ps (the unit's
  // photos {file: [shown, right]}); [] for none. A learned unit's bar is full (scoreOf: s.mx), so every group it has.
  function varLeftOf(U, x, ps) {
    if (!U || !Array.isArray(U.v) || !U.v.length) return [];
    const R = {},
      ramp = k => (k in R ? R[k] : (R[k] = varRamp(x, (U.at || {})[k] || VAR_AT[k]))),
      full = new Set(),
      rel = {},
      ok = {};
    let some = false;
    U.v.forEach(([, k, i]) => (ramp(k) < 1 ? (some = true) : i >= 0 && full.add(i)));
    const on = some && (Number(U.n) || 0) + full.size >= VAR_FULL;
    U.v.forEach(([f, k]) => {
      const g = varGroup(k),
        h = (ps || {})[f];
      if (!on || ramp(k) > 0) rel[g] = 1;
      if (Array.isArray(h) && Number(h[1]) > 0) ok[g] = 1;
    });
    return VAR_GROUPS.filter(g => rel[g] && !ok[g]);
  }
  // The mastery exam passed (model.js EXAM.n right answers, TYPED.exam of them typed; tests check they agree): what the
  // replay keeps of a learned mark it takes away for a variant group (replayedOf), as the app's exam leaves it.
  const MX_EXAM = {n: 5, typed: 2};
  // The variant table the sync sheet's replay reads (SUBJECTS replayed vars; Code.gs subjVar_): {unit id: varUnit} for
  // every unit that can be learned and has a variant photo, made from the subject's pool files as the app makes its units:
  // F, its first file with the structure in force laid over it (contentApply, as Code.gs subjRpl_); Fs, the pool
  // files [fish.json, fish-photos.json, fish-game.json, curation.json]; S, the subject. The families (treeGen over
  // treePhotos, as app.js treeBuild) and the genus units, each with its family's photos of its species (treeGenSets, as
  // app.js treeGenera: the scientific genera of every circle; played at the genus, the species of its unit); a species unit
  // has no exam (app.js noex). Each unit's juvenile classes and thresholds are its family's (model.js varHome, varAtOf).
  // tests/phasepath.test.js checks it is the app's (model.js varLeft over app.js units).
  function treeVarTable(F, Fs, S) {
    const [, ph, gm, cur] = Fs || [],
      X = treeGen(
        F || {},
        treePhotos((ph || {}).photos, (treeGameRead(gm) || {}).photos, treeCur(S, cur)),
        (ph || {}).sheet,
        unitRankOf(S)
      ),
      out = {},
      ok = p => p && p.f && !p.multi,
      put = (id, L, home, own) => {
        const U = varUnit(L.filter(ok), home.juv, k => ((own || {}).varAt || {})[k] || (home.varAt || {})[k] || VAR_AT[k]);
        if (U) out[id] = U;
      };
    Object.values(X.gen).forEach(g => {
      // the unit's photos whole (a player's reserve is split from the units only after this table's build: app.js
      // treeBuild, core.js reserveSplit), so the app's table is the sheet's (model.js examPics, varUnitOf)
      if (!g.wink && !g.rank && !g.parent) put(g.id, (g.views || {}).wide || [], g, g);
    });
    treeGenSets(F, X).forEach(({E, by}) =>
      by.forEach((L, id) => {
        if (!L.length) return;
        const set = new Set(L.map(s => s.id));
        put(
          id,
          ((E.views || {}).wide || []).filter(p => set.has(p.sp) || (!!p.gl && p.sp === id)),
          E
        );
      })
    );
    return out;
  }
  // The explanation card a phase photo brings (quiz.js phaseArm): 'juvenile', 'phase' for a sex or colour phase, '' none.
  // A sex or colour phase only on a photo whose tags carry the phase flag p: its entry is marked dimorph, the IMR
  // presentation saying its sexes or colour phases look different (judging/FISH.md "Tags"; the Parrotfishes, the Anthias),
  // so the card's "males and females can look very different" is sourced (rule C2); a male or a female judged elsewhere
  // (a stingray, a wrasse) brings none.
  const phaseKind = p => {
    const w = phaseOf(p);
    return !w ? '' : w === PHASE_JUV ? 'juvenile' : /p/.test(String(p.jt || '').slice(7)) ? 'phase' : '';
  };
  // The first photo of a question's photos L whose card has not been shown yet (seen(kind)), with its kind; null if none.
  const phaseCardOf = (L, seen) => {
    for (const p of L || []) {
      const k = phaseKind(p);
      if (k && !seen(k)) return {p, k};
    }
    return null;
  };
  // The photo shown beside phase photo p on its card (adult and juvenile, male and female, or the phases): among L, its
  // unit's photos in easyRank order, one of the same species (sp, else the taxon t) in the first phase of PHASE_PAIR that
  // has one ('' an adult with no phase judged); null when there is none.
  const PHASE_PAIR = {juvenile: ['', 'male', 'female'], male: ['female', ''], female: ['male', ''], intermediate: ['male', 'female', '']};
  function phasePair(p, L) {
    const w = phaseOf(p),
      S = (L || []).filter(q => q && q.f !== p.f && (p.sp ? q.sp === p.sp : !!p.t && q.t === p.t));
    for (const want of PHASE_PAIR[w] || ['']) {
      const q = S.find(x => phaseOf(x) === want);
      if (q) return q;
    }
    return null;
  }
  // lic false leaves the rights out: the order the game's draw reads (views.wide), whose ties decide model.js photoSet's
  // variety cut, so the draw never reads a licence; the card photo is the first of the order with them (easyCover).
  function easyRank(L, d = p => -(p.e || 3), lic = true) {
    return (L || [])
      .map(p => ({p, t: refFirst(p), d: d(p), r: refScore(p.jt), l: lic ? rightsRank(p) : 0, h: fHash(p.f)}))
      .sort((a, b) => a.t - b.t || a.d - b.d || b.r - a.r || a.l - b.l || a.h - b.h)
      .map(x => x.p);
  }
  // A unit's card photo: the first of its photos in easyRank order, the rights breaking ties; null with none.
  const easyCover = (L, d) => easyRank(L, d)[0] || null;
  // A family's look-alike lines' sources (treeGen lsrc), by the other family's id.
  const treeLookSrc = t => {
    const L = t.lsrc || Object.fromEntries((t.look || []).map(([id]) => [id, ORG.fishPres + (t.sl ? ', slide ' + t.sl.join(', ') : '')])),
      E = t.esrc || {};
    return Object.keys(E).some(k => k.startsWith('look/'))
      ? Object.fromEntries(Object.entries(L).map(([id, s]) => [id, E['look/' + id] ? `${s}; ${E['look/' + id].t}` : s]))
      : L;
  };
  // The genus a genus-level photo belongs to (gl: its observation agreed at the genus only, sp its genus id; the sea
  // slugs), '' for any other photo: a photo of the genus, never counted for a species.
  const treeGlOf = p => (p && p.gl && p.sp) || '';
  // The genera of a subject played at the genus from the start (treeGen unit 'genus'): [record] in F.genera's order, each
  // {id, name, rank 'genus', one, parent (its family), fam (its family's line), circle (its best species' in a circle),
  // species (those in a circle), look (its sibling genera of the list), views {wide: its family's photos of its species
  // and its own genus-level photos (gl, sp its id: treeGlOf)}, cover}. gen: treeGen's families by id; sp: F's species by
  // id. A genus whose family is not in gen, or a surprise card's, or with no species in a circle, is none.
  function treeGenUnits(F, gen, sp) {
    const inC = id => [1, 2, 3].includes((sp.get(id) || {}).circle),
      L = (F.genera || [])
        .map(G => [G, G && gen[G.family], ((G && G.species) || []).filter(inC)])
        .filter(([G, E, S]) => G && G.id && E && !E.wink && S.length);
    return L.map(([G, E, S]) => {
      const set = new Set(S),
        wide = E.views.wide.filter(p => set.has(p.sp) || treeGlOf(p) === G.id),
        g = {
          id: G.id,
          name: G.name,
          rank: 'genus',
          one: 'genus',
          parent: E.id,
          fam: E.name + (E.fam ? ' · ' + E.fam : ''),
          circle: Math.min(...S.map(id => sp.get(id).circle)),
          species: S,
          look: L.filter(([o, X]) => X === E && o !== G).map(([o]) => o.id),
          views: {wide}
        };
      if (wide.length) g.cover = easyCover(wide).f;
      return g;
    });
  }
  // The genera a subject's game has as genus units, family by family, as the app completes them (app.js treeGenera), the
  // sheet's replay reads them (treeReplayGen) and the variant table holds them (treeVarTable): [{f: the family's record,
  // E: its unit, by: Map(genus id → its species records)}], in F's families' order, each family's genera in its order. X:
  // treeGen's units. Played at the family (the fish): the scientific genera (docs/FISH_PATH.md "Levels"), every genus
  // holding species of the circles of a family in play (a unit of X, never a surprise card's), whatever its circle.
  // Played at the genus from the start (X.unit 'genus': the sea slugs): the genus units treeGen made (treeGenUnits),
  // each with the species of its unit.
  function treeGenSets(F, X) {
    const sp = new Map(((F && F.species) || []).map(s => [s.id, s])),
      gens = new Map(((F && F.genera) || []).map(g => [g.id, g])),
      atGenus = X.unit === 'genus',
      inC = s => !!s && [1, 2, 3].includes(s.circle);
    return ((F && F.families) || [])
      .filter(f => X.gen[f.id] && !X.gen[f.id].wink)
      .map(f => {
        const own = (f.genera || []).map(id => gens.get(id)).filter(Boolean),
          by = atGenus
            ? own
                .filter(G => X.gen[G.id] && X.gen[G.id].parent === f.id)
                .map(G => [G.id, (X.gen[G.id].species || []).map(id => sp.get(id)).filter(Boolean)])
            : own.map(G => [G.id, (G.species || []).map(id => sp.get(id)).filter(inC)]).filter(([, L]) => L.length);
        return {f, E: X.gen[f.id], by: new Map(by)};
      });
  }
  // unit: the rank of the game's units (SUBJECTS unitRank, unitRankOf): 'genus' plays the genera from the start
  // (treeGenUnits); anything else, the families (the fish).
  function treeGen(F, photos, sheet, unit) {
    const gen = {},
      sp = new Map((F.species || []).map(s => [s.id, s])),
      // the IMR entries' families (FISH_RENAMED), spelt as the file's own ids are (a file in the scheme: idUp)
      fam0 = (sub => id => (sub && FISH_RENAMED.ids[id] ? idUp(FISH_RENAMED.ids[id], sub) : FISH_RENAMED.ids[id]))(idSubjectOf(F)),
      start = new Set((F.start || []).map(id => fam0(id) || id)),
      gens = new Map((F.genera || []).map(g => [g.id, g]));
    // The game photos by family: a photo goes to its species' family (fish-photos.json lists them by old entry id).
    const famOf = new Map();
    (F.families || []).forEach(f => f.species.forEach(id => famOf.set(id, f.id)));
    // The IMR entries teaching each family's species: their other common names (aka) and names in common use (often,
    // corrected gently: Clownfish for Anemonefish) stay accepted when typed.
    const teachOf = new Map();
    (F.teach || [])
      .filter(x => x.level === 1)
      .forEach(x =>
        (x.species || []).forEach(id => {
          const fid = famOf.get(id);
          if (fid) teachOf.set(fid, new Set([...(teachOf.get(fid) || []), x]));
        })
      );
    const byFam = {};
    Object.entries(photos || {}).forEach(([tid, L]) =>
      (L || []).forEach(p => {
        // its entry's family only for a species fish.json does not know: a species out of the game (its family in no
        // circle by the content editor: treeStructure) never lends its photos to the other family of its entry.
        // A genus-level photo (gl, sp its genus id) goes to its genus's family, and plays for its genus unit only
        // (treeGenUnits), never for a species.
        const gl = p && p.gl && gens.get(p.sp),
          fid = gl ? gl.family : famOf.get(p && p.sp) || (sp.has(p && p.sp) ? null : fam0(tid));
        if (fid) (byFam[fid] = byFam[fid] || []).push(p);
      })
    );
    (F.families || []).forEach(t => {
      // how common its species are: near Dauin for the fish, over the subject's own area where its tree gives one
      // (present.area: the sea slugs' distinct observers in the Philippines)
      const dauin = (t.species || []).reduce((a, id) => {
          const p = (sp.get(id) || {}).present || {};
          return a + ((F.area ? p.area : p.dauin) || 0);
        }, 0),
        imrGen = (t.genera || []).map(id => gens.get(id)).filter(g => g && g.imr);
      gen[t.id] = {
        id: t.id,
        name: t.name,
        // The line under its name: the scientific name or names (the book's family is not always one taxonomic family),
        // then IMR's name when it differs (the IMR tag), or the IMR entry that teaches its species.
        fam: [
          (t.sci || []).join(', '),
          t.imr && t.imr !== t.name ? ORG.short + ': ' + t.imr : '',
          t.imrWith ? ORG.course + ': with the ' + t.imrWith : ''
        ]
          .filter(Boolean)
          .join(' · '),
        wfam: [],
        imrName: t.imr || '', // the IMR tag (IMR's name), read by the opening for "I'm at IMR" (model.js openPick)
        fish: 1,
        circle: t.circle,
        group: t.group || 0,
        ig: t.group || 0,
        forms: t.group ? ['g' + t.group] : [],
        look: [...new Set((t.look || []).map(([id]) => id).filter(id => id !== t.id))],
        lk: (t.look || []).map(([id, txt]) => [id, txt]),
        // Each look-alike line's source: the family's own (fish.json lsrc), else the slides; then the source the content
        // editor gave with a rewording (contentApply esrc).
        lsrc: treeLookSrc(t),
        qt: t.cues && t.cues.length ? t.cues : null,
        // The source given with an edit of its tips (contentApply esrc; rule C2), shown with them (idtips.js tipsList).
        ...(t.cues && t.cues.length && t.esrc && t.esrc.cues ? {qsrc: t.esrc.cues} : {}),
        sum: t.why || t.note || '',
        phase: t.phase || [],
        // The names IMR uses inside it (its sub-entries: Chromis, Anemonefish, Bannerfish...), each once.
        sub: [...new Set(imrGen.map(g => g.imr))],
        cm: Math.round(Math.sqrt(dauin)),
        levels: 1,
        // nd: one of Pierre's own photos taken outside Dauin (the credit's "Dauin" tag is for his Dauin photos).
        views: {
          wide: easyRank(
            (byFam[t.id] || [])
              .filter(p => p && p.f && p.src && !sheetOnly(p))
              .map(p => (p.own && p.loc && p.loc !== 'dauin' ? {...p, nd: 1} : p)),
            undefined,
            false
          )
        },
        ...(start.has(t.id) ? {first: 1} : {}),
        // its taxonomic group's number in the tree's taxa (the sea slugs': tools/seaslug_groups.json), the Learn page's
        // heading above its block (learn.js viewList); display only
        ...(t.tgroup ? {tg: t.tgroup} : {}),
        ...(t.wink ? {wink: t.wink, note: t.note || ''} : {}),
        // Its juvenile classes and its variant thresholds, when it has them (fish.json juv, varAt): the kind of each
        // variant photo of its units and when it comes in (varKindOf, VAR_AT; model.js varKind, varAtOf).
        ...(t.juv ? {juv: t.juv} : {}),
        ...(t.varAt ? {varAt: t.varAt} : {}),
        names: treeNames(t, imrGen, [...(teachOf.get(t.id) || [])]),
        // Its scientific names among them (its own, its IMR genera's, its IMR entries' families): never read in an English
        // plural or singular (treeTypeNames: never "Amphiprions").
        // scopes: the names among them that designate part of it only, an IMR genus or sub-entry (Chromis, Anemonefish,
        // Clownfish, Unicornfish), each with the species it designates (treeTypeNames sc).
        scopes: fishScopes(imrGen, [...(teachOf.get(t.id) || [])]),
        sciNames: [...new Set([...(t.sci || []), ...imrGen.map(g => g.name), ...[...(teachOf.get(t.id) || [])].map(x => x.fam)])].filter(
          Boolean
        ),
        ...([...(teachOf.get(t.id) || [])].flatMap(fishOften).length ? {oft: [...(teachOf.get(t.id) || [])].flatMap(fishOften)} : {})
      };
    });
    Object.values(gen).forEach(g => {
      if (g.views.wide.length) g.cover = easyCover(g.views.wide).f;
    });
    // A subject whose game units are its genera from the start (unit 'genus', SUBJECTS unitRank: the sea slugs): its
    // families stay in gen as structure (the sheets, the blocks, a genus's parent) and its genera are the units of its
    // circles (treeGenUnits); app.js treeGenera completes their records. Otherwise (the fish) the families are the units.
    const byGen = unit === 'genus' ? treeGenUnits(F, gen, sp) : null;
    if (byGen) byGen.forEach(g => (gen[g.id] = g));
    const ids = byGen ? byGen.map(g => g.id) : Object.keys(gen),
      play = n => !gen[n].wink,
      sh = {},
      shAdd = (id, p) => p && p.f && p.src && id && !(sh[id] = sh[id] || []).some(x => x.f === p.f) && sh[id].push({...p, use: 'ref'});
    Object.entries(sheet || {}).forEach(([id, L]) => (L || []).forEach(p => shAdd(id, p)));
    Object.values(photos || {}).forEach(L => (L || []).filter(sheetOnly).forEach(p => shAdd(p.sp, p)));
    return {
      gen,
      sheet: sh,
      c1: ids.filter(n => play(n) && gen[n].circle === 1),
      c2: ids.filter(n => play(n) && gen[n].circle === 2),
      c3: ids.filter(n => play(n) && gen[n].circle === 3),
      winks: Object.keys(gen).filter(n => !play(n)),
      key: F.key ? {id: F.key.id, region: F.key.region, cite: F.key.cite, short: F.key.short} : null,
      groups: (F.key && F.key.groups) || [],
      // the taxonomic groups its families sit in (the tree's taxa: {cite, short, groups [{n, title}]}), when it has them
      ...(F.taxa ? {taxa: F.taxa} : {}),
      ...(byGen ? {unit: 'genus'} : {})
    };
  }
  // The fish units as the full replay reads them (replayProgress gen: each unit's look-alikes and family line, for the
  // look-alike prior of a mix-up and the unit wrongly given): the families of treeGen, the scientific genera of app.js
  // treeGenera (treeGenSets: each with its sibling genera as look-alikes and its family's line) and the species units,
  // from fish.json alone (no photo changes them). The sync sheet builds it from fish.json (Code.gs subjGen_);
  // tests/fishreplay.test.js checks it against the app's units. unit 'genus' (the sea slugs): the genus units treeGen
  // plays from the start (treeGenUnits), and no scientific genera or common-name species units.
  // Both: the species by their scientific names (treeSpUnits 'sci', under their genus units), so the sheet replays an
  // answer on one as the game scores it (docs/reviews/2026-11-18-species-step2-plan.md §2.6).
  function treeReplayGen(F, unit) {
    const X = treeGen(F || {}, {}, undefined, unit),
      out = {},
      gens = new Map(((F && F.genera) || []).map(g => [g.id, g])),
      sci = () => treeSpUnits(F || {}, X, 'sci').forEach(u => (out[u.id] = {look: u.look.slice(), fam: u.fam, from: u.from}));
    Object.values(X.gen).forEach(g => (out[g.id] = {look: g.look.slice(), fam: g.fam}));
    if (X.unit === 'genus') {
      // and the genera a specialist source names as its look-alikes (the tree's genus look, across families), as
      // app.js treeGenera adds them, so the sheet's replay reads the app's units
      Object.keys(out).forEach(id => {
        const G = gens.get(id);
        if (G && Array.isArray(G.look)) out[id].look = [...new Set([...out[id].look, ...G.look.filter(o => X.gen[o])])];
      });
      sci();
      return out;
    }
    treeGenSets(F, X).forEach(({E, by}) => {
      const ids = [...by.keys()];
      ids.forEach(id => (out[id] = {look: ids.filter(o => o !== id), fam: E.name + (E.fam ? ' · ' + E.fam : '')}));
    });
    // The species units (treeSpUnits, below), each with its look-alikes, its family line and the unit it starts from
    // (from: abilityOf), so the replay counts a species picked wrongly as the game does (rule L2) and starts a species
    // from its family's ability as the game does.
    treeSpUnits(F || {}, X).forEach(u => (out[u.id] = {look: u.look.slice(), fam: u.fam, from: u.from}));
    sci();
    return out;
  }
  // The levels of a tree subject's units (Q398, the integrator's call: docs/reviews/2026-11-18-species-step2-plan.md
  // §2.1), one table that every part building or reading a species unit reads (treeSpUnits, treeReplayGen,
  // treeScoreTree; Code.gs unitUp_), never a prefix of its own: pre, the prefix of its ids; rank, the rank it is logged
  // at; kind, the name a species level is asked by (cn its common names, sci its scientific name); parent, the level it
  // hangs from (the unit it starts from, abilityOf from, and opens after); plain, its ids keep letters and digits only
  // after the prefix (a key the log's and the board's patterns always pass: sci:xgoniobranchussp5).
  const LEVELS = {
    family: {pre: 'f:', rank: 'family', parent: null},
    genus: {pre: 'g:', rank: 'genus', parent: 'family'},
    cn: {pre: 's:', rank: 'species', kind: 'cn', parent: 'family'},
    sci: {pre: 'sci:', rank: 'species', kind: 'sci', parent: 'genus', plain: true}
  };
  // A species' unit id at a species level (LEVELS cn or sci): s:s091, sci:s091, sci:xgoniobranchussp5.
  // sub: the subject whose ids the caller holds in the scheme's spelling (core.js idSwitched): then seaslug:sciname:s119434,
  // by the subject's alias table (idUp); else the id in use before it. A caller that reads a content file passes
  // idSubjectOf(F): a file's units are spelt as its own ids are.
  const spUnitId = (lv, id, sub) => {
    const o = LEVELS[lv].pre + (LEVELS[lv].plain ? String(id).replace(/[^A-Za-z0-9]/g, '') : String(id));
    return sub && idSwitched(sub) ? idUp(o, sub) : o;
  };
  // The subject whose scheme spells the ids of a built file F (its first family's or genus's id says it), '' for a file
  // whose ids are the old ones (and for any other).
  const idSubjectOf = F => {
    const x = ((F && F.families) || [])[0] || ((F && F.genera) || [])[0],
      p = x && idParts(x.id);
    return p ? p.subject : '';
  };
  // A unit's level (its LEVELS key), '' for a unit with no prefix (a coral genus). An id of the scheme names its rank
  // (ID_RANKS), a flat subject's genus having no level.
  const levelOf = id => {
    const p = idParts(id);
    if (p)
      return (SUBJECTS.find(S => S.id === p.subject) || {}).flat
        ? ''
        : Object.keys(ID_RANKS).find(k => ID_RANKS[k] === p.rank && LEVELS[k]) || '';
    return Object.keys(LEVELS).find(k => String(id || '').startsWith(LEVELS[k].pre)) || '';
  };
  // The species units of a tree subject at species level lv (docs/spec/fish-game.md "Fish species, step 1: by common
  // name" and "Species by scientific name (step 2)"): 'cn' (the default), s:<species id>, by common name; 'sci',
  // sci:<the id in letters and digits> (spUnitId), by scientific name. Each with s (its fish.json record), family, fam,
  // look (the other species units of its family, rule L7), from (the unit a species never answered starts from,
  // abilityOf: its family at 'cn'; at 'sci' its genus unit, also its genus) and decl (its declared look-alikes,
  // spDecl). X: treeGen's units when built already (at 'sci', at the subject's unit rank). The app's units (app.js
  // treeGenera) and the sheet's replay (treeReplayGen) read this one list.
  function treeSpUnits(F, X, lv = 'cn') {
    const X0 = X || treeGen(F || {}, {}),
      G = X0.gen,
      sp = new Map(((F && F.species) || []).map(s => [s.id, s])),
      sub = idSubjectOf(F), // the units are spelt as the file's own ids are
      out = [];
    if (lv === 'sci') {
      treeGenSets(F || {}, X0).forEach(({f, E, by}) => {
        const gOf = new Map([...by].flatMap(([g, L]) => L.map(s => [s.id, g]))),
          L = [...new Set([...(f.species || []).filter(id => gOf.has(id)), ...gOf.keys()])].map(id => sp.get(id)).filter(Boolean),
          ids = L.map(s => spUnitId('sci', s.id, sub)),
          fam = E.name + (E.fam ? ' · ' + E.fam : '');
        L.forEach((s, i) =>
          out.push({id: ids[i], s, family: f.id, genus: gOf.get(s.id), look: ids.filter(o => o !== ids[i]), fam, from: gOf.get(s.id)})
        );
      });
      return spDecl(out, lv, sub);
    }
    ((F && F.families) || []).forEach(f => {
      const E = G[f.id];
      if (!E || E.wink) return;
      const L = (f.species || []).map(id => sp.get(id)).filter(s => s && (s.cn || []).length),
        ids = L.map(s => spUnitId('cn', s.id, sub)),
        fam = E.name + (E.fam ? ' · ' + E.fam : '');
      L.forEach((s, i) => out.push({id: ids[i], s, family: f.id, look: ids.filter(o => o !== ids[i]), fam, from: f.id}));
    });
    return spDecl(out, lv, sub);
  }
  // A species unit's declared look-alikes (decl; model.js declaredOf), as a genus unit's are (app.js treeGenera decl): the
  // species its record's look names (the decided species pairs a specialist source names, tools/seaslug_source.json
  // lookalikes: Q377, Q390 D; a row [id, words] or the id), at the same level, those with a unit of their own only. Its
  // look holds them too, after the other species of its family: the same set when the pair is inside one family, as every
  // decided pair is, so the sheet's replay (treeReplayGen, which reads look, never decl) is unchanged. No look: decl empty.
  function spDecl(out, lv, sub) {
    const has = new Set(out.map(u => u.id));
    out.forEach(u => {
      u.decl = [...new Set(((u.s && u.s.look) || []).map(y => spUnitId(lv, pairIdOf(y), sub)))].filter(o => o !== u.id && has.has(o));
      u.look = [...new Set([...u.look, ...u.decl])];
    });
    return out;
  }
  // The tree of a subject's global score as the app makes it (app.js UNITS tree: treeScoreTree over treeGen's units and
  // its genera), from its tree file alone. unit: the rank of the game's units (SUBJECTS unitRank, as treeGen and
  // treeReplayGen take it): the fish's families, the sea slugs' genera, on the trunk. The sync sheet ranks the subject's
  // leaderboard by it, made with its replay's units under the structure in force (SUBJECTS replayed tree; Code.gs
  // subjRpl_, board_), so a Publish of its structure moves the board's weights with the replays, whether a device saves
  // or not. tests/structure.test.js checks it is the app's tree, with and without a structure edit. With the species
  // units (app.js treeSp), a player with no species unit gets the same % on either tree (the few species whose common
  // and cn fields disagree move the raw score by about 1e-6).
  // With the scientific species (treeScoreTree sci): every species with a scientific unit has its own entry,
  // that unit in its scientific place; a player with no such unit answered gets the same % as on the tree without them.
  function treeBoardTree(F, unit) {
    const X = treeGen(F || {}, {}, undefined, unit);
    return treeScoreTree({...X, gen: {...treeReplayGen(F, unit), ...X.gen}}, F || {}, true, true);
  }
  // The fish structure in force (SUBJECTS fish structure apply; docs/spec/content.md "Structure: circles and look-alike
  // pairs", The fish): fish.json F with the content editor's circles and pairs X ({circle: Map family id -> 1, 2, 3 or
  // null, pairs: [{a, b, v: 1 or null, src}]}, each a change from F: structApply) written as the build writes them. An
  // added pair's line has no words and its source is the editor's, else EDITOR_PAIR. A new object sharing every record
  // it does not change; F itself when X changes nothing.
  const EDITOR_PAIR = 'Added by the content editor';
  function treeStructure(F, X) {
    const C = (X && X.circle) || new Map(),
      P = (X && X.pairs) || [],
      fams = F.families || [],
      base = new Map(fams.map(f => [f.id, f.circle])),
      now = id => (C.has(id) ? C.get(id) : base.get(id)),
      moved = new Set([...C.keys()].filter(id => base.has(id) && C.get(id) !== base.get(id))),
      gone = new Set([...base.keys()].filter(id => now(id) == null));
    if (!moved.size && !P.length) return F;
    const out = {...F},
      rows = f => (Array.isArray(f.look) ? f.look : []),
      has = (f, o) => rows(f).some(y => Array.isArray(y) && y[0] === o),
      add = new Map(),
      drop = new Map(),
      put = (m, k, v) => m.set(k, [...(m.get(k) || []), v]);
    P.forEach(x => {
      if (gone.has(x.a) || gone.has(x.b)) return;
      if (x.v === 1) (put(add, x.a, [x.b, x.src]), put(add, x.b, [x.a, x.src]));
      else (put(drop, x.a, x.b), put(drop, x.b, x.a));
    });
    out.families = fams
      .filter(f => !gone.has(f.id))
      .map(f => {
        const A = (add.get(f.id) || []).filter(([o]) => !has(f, o)),
          D = new Set([...(drop.get(f.id) || []), ...gone]),
          cut = rows(f).some(y => Array.isArray(y) && D.has(y[0]));
        if (!moved.has(f.id) && !A.length && !cut) return f;
        const r = {...f};
        if (moved.has(f.id)) r.circle = now(f.id);
        if (cut || A.length) r.look = [...rows(f).filter(y => !(Array.isArray(y) && D.has(y[0]))), ...A.map(([o]) => [o, ''])];
        if (A.length) r.lsrc = {...treeLookSrc({...f, esrc: null}), ...Object.fromEntries(A.map(([o, s]) => [o, s ? s.t : EDITOR_PAIR]))};
        return r;
      });
    if (!moved.size) return out;
    out.genera = (F.genera || []).filter(g => !gone.has(g.family)).map(g => (moved.has(g.family) ? {...g, circle: now(g.family)} : g));
    out.species = (F.species || []).map(s => {
      if (!moved.has(s.family)) return s;
      if (!gone.has(s.family)) return {...s, circle: now(s.family)};
      const r = {...s};
      ['circle', 'family', 'genus', 'cmi'].forEach(k => delete r[k]);
      return {...r, out: 'family in no circle'};
    });
    const famOf = new Map((F.species || []).filter(s => s.family).map(s => [s.id, s.family]));
    out.teach = (F.teach || []).map(t => {
      const fs = [...new Set((t.species || []).map(id => famOf.get(id)).filter(Boolean))];
      if (!fs.some(id => moved.has(id))) return t;
      const cs = fs.map(now).filter(c => c != null),
        r = {...t};
      if (cs.length) r.circle = Math.min(...cs);
      else delete r.circle;
      return r;
    });
    if (Array.isArray(F.start)) {
      const tc = new Map(out.teach.map(t => [t.id, t.circle]));
      out.start = F.start.filter(id => tc.get(id) === 1);
    }
    return out;
  }
  // ---- Genera by name: the structure of a subject whose units are data.json's genus records ----
  // Where its genus records sit: gen (the slate) and x.gen (Millepora, the bonus and Coral ID Key genera), by name.
  const GEN_AT = ['gen', 'x.gen'];
  // The units its replay reads (Code.gs dataJson_ and subjRpl_, replayProgress gen): each genus of d's gen and
  // x.gen (gen's first) with its look-alikes (look, names only) and its family (fam).
  function genLooks(d) {
    const out = {};
    GEN_AT.forEach(at => {
      const G = atPath(d || {}, at);
      Object.keys(isObj(G) ? G : {}).forEach(n => {
        if (!out[n] && isObj(G[n]))
          out[n] = {look: (Array.isArray(G[n].look) ? G[n].look : []).filter(x => typeof x === 'string'), fam: String(G[n].fam || '')};
      });
    });
    return out;
  }
  // The pairs in force written into data.json R (SUBJECTS structure apply), by lookStructure on the genus records: an
  // added pair's lsrc line is the source the editor gave, else EDITOR_PAIR (never IMR's or the Coral Finder's words).
  function genStructure(R, X) {
    return lookStructure(R, X, GEN_AT, (old, s) => old || (s ? s.t : EDITOR_PAIR));
  }
  // The look-alike pairs in force written into built file R (SUBJECTS structure apply; docs/spec/content.md "The
  // corals' structure" and "The sea slugs' structure"), for a subject whose pairs are node ids in each record's look
  // with their lines in its lsrc by the other id: the editor's pairs X ({pairs: [{a, b, v: 1 or null, src}]}, each a
  // change from R: structApply) on both records of each pair. at: where the records sit (paths of lists by id or of
  // maps by name, as contentRecs reads them); line(old, src): an added pair's lsrc line, from the record's line for
  // that other node (undefined: none) and the editor's source (null: none). A new object sharing every record it does
  // not change; R itself when X changes nothing.
  function lookStructure(R, X, at, line) {
    const P = (X && X.pairs) || [];
    if (!P.length) return R;
    const add = new Map(),
      drop = new Map(),
      put = (m, k, v) => m.set(k, [...(m.get(k) || []), v]);
    P.forEach(x => (x.v === 1 ? (put(add, x.a, [x.b, x.src]), put(add, x.b, [x.a, x.src])) : (put(drop, x.a, x.b), put(drop, x.b, x.a))));
    const made = new Map(),
      one = (id, g) => {
        if (made.has(g)) return made.get(g);
        const look = Array.isArray(g.look) ? g.look : [],
          ls = isObj(g.lsrc) ? g.lsrc : {},
          D = new Set(drop.get(id) || []),
          A = (add.get(id) || []).filter(([o], i, L) => !look.includes(o) && L.findIndex(y => y[0] === o) === i),
          now = new Set(A.map(([o]) => o));
        let r = g;
        if (A.length || look.some(o => D.has(o)) || Object.keys(ls).some(o => D.has(o))) {
          const l2 = Object.fromEntries(Object.entries(ls).filter(([o]) => !D.has(o)));
          A.forEach(([o, s]) => (l2[o] = line(l2[o], s || null)));
          r = {...g, look: [...look.filter(o => !D.has(o)), ...A.map(([o]) => o)], lsrc: l2};
          if (Array.isArray(g.dlook) && g.dlook.some(o => now.has(o))) {
            const dl = g.dlook.filter(o => !now.has(o));
            if (dl.length) r.dlook = dl;
            else delete r.dlook;
          }
        }
        made.set(g, r);
        return r;
      },
      out = {...R},
      done = new Set();
    (Array.isArray(at) ? at : [at]).forEach(a => {
      const G = atPath(R, a),
        L = Array.isArray(G)
          ? G.map((g, i) => [isObj(g) && g.id != null ? String(g.id) : null, i])
          : Object.keys(isObj(G) ? G : {}).map(n => [n, n]);
      L.forEach(([n, i]) => {
        if (n == null || !isObj(G[i]) || (!add.has(n) && !drop.has(n))) return;
        const r = one(n, G[i]);
        if (r !== G[i]) contentBox(out, R, a, done)[i] = r;
      });
    });
    return done.size ? out : R;
  }
  // The pairs of a subject whose lsrc lines are lists of sources [{t, u}] (the sea slugs' genera, seaslug.json genera,
  // tools/seaslug_game.py genus_looks; SUBJECTS structure apply): an added pair's line is the sources its record holds
  // already for it (a data look-alike's iNaturalist counts) with the editor's after them, else the editor's alone, else
  // EDITOR_PAIR's words as its one source.
  function srcsStructure(F, X) {
    return lookStructure(F, X, 'genera', (old, s) => {
      const L = Array.isArray(old) ? old : [];
      return s ? [...L, s] : L.length ? L : [{t: EDITOR_PAIR}];
    });
  }
  // The ★ rule under the content editor's pairs (rule L5): a starred genus is on the slate because
  // it looks like surveyed genera, and opens only after the ones its card names (starRefs: its own look-alikes that are
  // surveyed genera of the lecture group it is shown in). Every starred genus of the base has some; a withdrawn pair could
  // leave one with none (Alveopora and Halomitra have one look-alike each), and it would then open at any time and be
  // shown in no group. Of the pair changes P that apply ([{key, a, b, v}]: structEntries), the withdrawals refused: every
  // addition first (they only add references), then the withdrawals in key order, each refused when it leaves a starred
  // genus of either side with no reference, so two devices' withdrawals merged keep the first and hold the other,
  // whatever order they were made in. A Set of their keys (structEntries: orphaned, why hold; never applied).
  function starHold(R, P) {
    const held = new Set(),
      W = (P || []).filter(x => x.v !== 1).sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
    if (!W.length) return held;
    const G = (R && R.gen) || {},
      X = xGen(R),
      d = {gen: {}, x: {gen: {}}},
      copy = g => ({...g, look: Array.isArray(g.look) ? g.look.slice() : []});
    Object.keys(X).forEach(n => isObj(X[n]) && (d.x.gen[n] = copy(X[n])));
    Object.keys(G).forEach(n => isObj(G[n]) && (d.gen[n] = G[n] === X[n] ? d.x.gen[n] : copy(G[n])));
    const rec = n => d.gen[n] || d.x.gen[n],
      star = n => !!d.gen[n] && !d.gen[n].n && !d.x.gen[n] && starRefs(R, n).length > 0;
    (P || [])
      .filter(x => x.v === 1)
      .forEach(x => {
        const a = rec(x.a),
          b = rec(x.b);
        if (!a || !b) return;
        if (!a.look.includes(x.b)) a.look.push(x.b);
        if (!b.look.includes(x.a)) b.look.push(x.a);
      });
    W.forEach(x => {
      const a = rec(x.a),
        b = rec(x.b);
      if (!a || !b) return;
      const la = a.look,
        lb = b.look;
      a.look = la.filter(o => o !== x.b);
      b.look = lb.filter(o => o !== x.a);
      if ([x.a, x.b].some(n => star(n) && !starRefs(d, n).length)) {
        a.look = la;
        b.look = lb;
        held.add(x.key);
      }
    });
    return held;
  }
  // The fish game photos: the photos in play (Pierre's adds, the candidates and reference photos judged sure), downloaded
  // to R2 (fish-game.json, tools/fish_game.py, run by the Candidate photos workflow after each Publish). No fish photo is
  // shown straight from iNaturalist or FishBase.
  // treePhotoOn(F, f, sid): photo f is in play for species sid, F being curation.json fish: add names sid, the photo is neither
  // rejected (seen) nor excluded, and its Not this (out), if set, names that same species (tools/fish_game.py fish_on is
  // its copy).
  const treePhotoOn = (F, f, sid) => {
    const o = ((F && F.out) || {})[f];
    return ((F && F.add) || {})[f] === sid && !(F.seen || {})[f] && !(F.exclude || {})[f] && (!o || o === sid);
  };
  // The count tag (judging/FISH.md "Tags", the code's 7th letter) and play: 1 one fish, s several of its kind, o other
  // species in view with no risk of taking one for the subject at the game's rank (in play), k other species one could
  // take for the subject at that rank (never in play: rule P3), x the subject not obvious; m, the legacy code for other
  // species before o and k, reads as not sorted yet, so as k until it is sorted.
  // TREE_COUNT.play: the counts an automatic route may put in play (autosort.js fishSure, tools/fish_game.py
  // judged_sure); TREE_COUNT.other: the counts never in play, whatever the route, Pierre's adds included.
  const TREE_COUNT = {play: '1so', other: 'km'};
  // treeCount(mine, pass): the count in force on a photo, from Pierre's tags (mine, curation.json fish tags) first, else
  // the pass's or the game record's (pass, a jt); his legacy m is refined by the pass's o or k (the re-judge, which
  // tools/fish_game.py writes into the game record's jt). '' with no tag. tools/fish_game.py count_of is its copy.
  const treeCount = (mine, pass) => {
    const c = String(mine || '').charAt(6),
      q = String(pass || '').charAt(6);
    return c === 'm' && /^[ok]$/.test(q) ? q : c || q;
  };
  // A photo with other species one could take for its subject, or not sorted yet (k, m): never in play (rule P3).
  const treeOther = (mine, pass) => {
    const c = treeCount(mine, pass);
    return !!c && TREE_COUNT.other.includes(c);
  };
  // treePhotoIn(F, p, gone): game record p (fish-game.json) is in play, the one notion of "in play": Pierre's own add (treePhotoOn
  // on its species), or a photo that entered by itself (p.auto: a candidate judged sure, a reference photo judged at the
  // reference level; tools/fish_game.py in_play) whose photo id (treePid) he did not reject, exclude or move with Not
  // this (gone: treeGone; tools/fish_game.py fish_in is its copy). An auto-sort add he undid (log code '-a...',
  // autosort.js fishUndo) counts as decided against too. Never a photo whose count in force (treeCount) is other species
  // one could take for its subject (treeOther): the admin passes his tag (mine), so it applies at once there; the
  // players' curation leaves the tags out (tools/curplay.py), so the app reads the record's jt.
  const treeGone = (cur, F = (cur && cur.fish) || {}) =>
    new Set(
      [
        ...['seen', 'exclude', 'out'].flatMap(k => Object.keys(F[k] || {})),
        ...Object.values(F.auto || {}).flatMap(d => Object.keys(d || {}).filter(f => /^-a/.test(String(d[f])))),
        ...Object.keys((cur && cur.exclude) || {})
      ].map(f => treePid(f))
    );
  // mine: Pierre's tag on the photo (curation.json fish tags), passed by the admin only (autosort.js fishGameIn).
  const treePhotoIn = (F, p, gone, mine) =>
    !!p && (treePhotoOn(F, p.f, p.sp) || (!!p.auto && !gone.has(treePid(p.f)))) && !treeOther(mine, p.jt);
  // A photo's identity across the lists (tools/fish_game.py pid): i + its iNaturalist photo id (sheet photo fi<id>, candidate
  // fish-<species>-cand-<id>), b + its FishBase file stem (candidate fish-<species>-cand-fb-<stem>, reference or sheet
  // photo fb<stem>, so Pierre's curation of a FishBase candidate applies to its reference copy too),
  // else its name.
  function treePid(f) {
    const s = String(f),
      m = /^fi(\d+)$/.exec(s) || /-cand-(\d+)[cd]?$/.exec(s),
      b = /-cand-fb-(.+)$/.exec(s) || /^fb(.+)$/.exec(s);
    return m ? 'i' + m[1] : b ? 'b' + b[1] : s;
  }
  // fish-game.json's short form (docs/ARCHITECTURE.md "Fish content"; tools/fish_short.py writes it, this is its copy):
  // a record's o, an iNaturalist observation, as its id alone, and its src, the original on iNaturalist's open-data
  // bucket, as its extension alone when the photo is the record's own (the id in its name, treePid). treeGameRow gives a
  // record its addresses back, keys in their order; a record already whole is the same object. treeGameRead: the file,
  // every record whole. Every reader of fish-game.json reads it through treeGameRead: the app (fishLoad), the admin, the
  // sheet's photo pools (POOLS entries), the tools and the tests.
  const TREE_OBS = 'https://www.inaturalist.org/observations/',
    TREE_ORIG = 'https://inaturalist-open-data.s3.amazonaws.com/photos/';
  const treeGameRow = p => {
    if (!p || typeof p !== 'object') return p;
    const id = (/^i(\d+)$/.exec(treePid(p.f)) || [])[1],
      o = typeof p.o === 'string' && /^\d+$/.test(p.o),
      s = typeof p.src === 'string' && /^[a-z0-9]{2,5}$/.test(p.src) && !!id;
    if (!o && !s) return p;
    return {...p, ...(o ? {o: TREE_OBS + p.o} : {}), ...(s ? {src: TREE_ORIG + id + '/original.' + p.src} : {})};
  };
  const treeGameRead = G =>
    G && G.photos && typeof G.photos === 'object'
      ? {...G, photos: Object.fromEntries(Object.entries(G.photos).map(([t, L]) => [t, Array.isArray(L) ? L.map(treeGameRow) : L]))}
      : G;
  // treePhotos(first, game, cur): {teaching id: [photo]}, what treeGen takes (docs/spec/fish-photos.md "In the game"
  // and "First photos"). game: fish-game.json photos (each with sp, the species it is in play for); first:
  // fish-photos.json's first photos, read only while game is empty; cur: curation.json (or a draft), null when not
  // loaded (the lists as they are). A photo shows only while in play (treePhotoIn) and not excluded for good (curation
  // exclude, by name or photo id). treeCur(S, cur): the curation as the tree engine reads it for subject S: S's own
  // part (SUBJECTS admin.cur) under the fish's key, the rest as it is; a subject with no part gets none; null stays
  // null.
  const treeCur = (S, cur) => {
    const k = S && S.admin && S.admin.cur;
    return cur && k ? {...cur, fish: cur[k]} : cur;
  };
  function treePhotos(first, game, cur) {
    const F = cur && cur.fish,
      X = (cur && cur.exclude) || {},
      xid = new Set(Object.keys(X).map(treePid)),
      gone = F ? treeGone(cur) : xid,
      G = game && Object.keys(game).length ? game : first || {},
      out = {};
    Object.entries(G).forEach(([t, L]) => {
      out[t] = (L || []).filter(p => p && p.f && p.sp && (!F || treePhotoIn(F, p, gone)) && !X[p.f] && !xid.has(treePid(p.f)));
    });
    return out;
  }
  // treeObs(p): a photo's observation (a fish, a colony: rule P4, one question, one observation), an iNaturalist
  // observation by its id alone (fish-game.json's short o or a whole address), else its o as it is (a FishBase page),
  // else the photo's own name.
  const treeObs = p => {
    const o = p && p.o;
    if (!o) return String((p && p.f) || '');
    const s = String(o);
    return s.startsWith(TREE_OBS) ? s.slice(TREE_OBS.length) : s;
  };
  // The per-player reserve (docs/spec/reserve.md; docs/LEARNING.md "The reserve in the game"): per player and unit with
  // a mastery exam, a few observations that player never sees in practice and their exam asks first (model.js examSet),
  // logged |h. One rule for every subject (rule S1), stateless, on the units as built (reserveOf, reserveSplit): which
  // (resHash order), eligible (resOut, resCards: never Pierre's own, rule P1) and how many (RESERVE: target, keep,
  // floor) as the spec says. No replay reads it (rules D8, D9).
  const RESERVE = {target: 15, keep: 8, floor: 30};
  // A player's stable id for the reserve: an account's name (the sheet's Answers player, any case), else "~anon <id>",
  // the device's anonymous id as the sheet logs its answers (sync.js anonId).
  const reserveId = w =>
    String(w || '')
      .trim()
      .toLowerCase();
  // A 32-bit hash of a string (FNV-1a, then murmur3's finaliser so ids that share a prefix or a suffix spread), as a
  // fixed-width hex string: the same on every device and in the sheet.
  const resHash = s => {
    let h = 2166136261;
    for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0).toString(16).padStart(8, '0');
  };
  // The game photos of unit g in view v, as the games read them (app.js gamePics): its game list (applySlots sl: the
  // corals' IMR lecture photos in, a photo Pierre keeps on the sheet only out), else its view.
  const resGame = (g, v) => {
    const s = ((g && g.sl) || {})[v];
    return (s ? s.game : ((g && g.views) || {})[v]) || [];
  };
  // Every game photo of unit g, every view.
  const unitPics = g => [...new Set(Object.keys({...((g && g.views) || {}), ...((g && g.sl) || {})}).flatMap(v => resGame(g, v)))];
  // A photo that a card shows, or one the reserve never takes on its own: Pierre's own, or one of reference level (its
  // judged qualities, whatever its route or source).
  const resOut = (p, cards) => !!(p.own || refLevel(p) || (cards && (cards.has(p.f) || cards.has(treePid(p.f)))));
  // The files shown on the cards of the units X ({gen, covers}): each unit's cover and ★ pick (coverP), its featured photos
  // (featP, sl feat), and the covers of a species or genus with no unit (X.covers); by name and by treePid.
  const resCards = X => {
    const out = new Set(),
      add = f => f && (out.add(f), out.add(treePid(f)));
    Object.values((X && X.gen) || {}).forEach(g => {
      if (!g) return;
      add(g.cover);
      add(g.coverP && g.coverP.f);
      Object.values(g.featP || {}).forEach(L => (L || []).forEach(p => add(p && p.f)));
      Object.values(g.sl || {}).forEach(s => ((s && s.feat) || []).forEach(p => add(p && p.f)));
    });
    Object.values((X && X.covers) || {}).forEach(p => add(p && p.f));
    return out;
  };
  // reserveOf(X, id): the reserve of player id (reserveId) over the units X ({gen, covers}, as built: app.js build,
  // treeBuild), a Set of species + ' ' + observation. Empty without an id.
  function reserveOf(X, id) {
    const out = new Set(),
      who = reserveId(id);
    if (!who || !X || !X.gen) return out;
    const cards = resCards(X),
      P = new Map(), // species: Map(observation: eligible)
      U = []; // the units with an exam: [id, Set of species, observations in play]
    // a unit by its key in X.gen (a coral genus has no id field), a photo's species (none: the unit's)
    Object.entries(X.gen).forEach(([id, g]) => {
      if (!g || g.wink) return;
      const keys = new Set(),
        S = new Set();
      unitPics(g).forEach(p => {
        if (!p || !p.f) return;
        const s = String(p.sp || id),
          o = treeObs(p),
          M = P.get(s) || P.set(s, new Map()).get(s);
        M.set(o, (M.has(o) ? M.get(o) : true) && !resOut(p, cards));
        keys.add(s + ' ' + o);
        S.add(s);
      });
      if (!g.noex && keys.size) U.push([id, S, keys.size]);
    });
    // An observation any of whose photos, game photo or not, is a card's or one the reserve never takes stays practice:
    // a cover Pierre keeps on the sheet only still shows its colony. The counts above read the game photos alone.
    Object.entries(X.gen).forEach(([id, g]) => {
      if (!g || g.wink) return;
      [
        ...Object.values(g.views || {}).flat(),
        ...Object.values(g.sl || {}).flatMap(s => Object.values(s || {}).flatMap(L => (Array.isArray(L) ? L : []))),
        g.coverP
      ].forEach(p => {
        if (!p || !p.f || !resOut(p, cards)) return;
        const M = P.get(String(p.sp || id));
        if (M && M.has(treeObs(p))) M.set(treeObs(p), false);
      });
    });
    const E = new Map(), // species: its eligible observations in the player's order
      cap = new Map(), // species: the most it may reserve (RESERVE.keep left in practice)
      held = new Map(); // species: its reserved observations
    P.forEach((M, s) => {
      const L = [...M].filter(([, ok]) => ok).map(([o]) => [resHash(who + ' ' + s + ' ' + o), o]);
      L.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1));
      E.set(
        s,
        L.map(x => x[1])
      );
      cap.set(s, Math.max(0, Math.min(L.length, M.size - RESERVE.keep)));
      held.set(s, []);
    });
    // The most observations first (a family before its genera), then by id: one order everywhere.
    U.sort((a, b) => b[2] - a[2] || (a[0] < b[0] ? -1 : 1));
    const room = U.map(([, , n]) => Math.max(0, n - RESERVE.floor)),
      has = U.map(() => 0), // each unit's reserved observations
      of = new Map(); // species: the indexes of its units
    U.forEach(([, S], i) => S.forEach(s => (of.get(s) || of.set(s, []).get(s)).push(i)));
    // Every unit holding species s stays under its floor (room) after one more.
    const fits = s => (of.get(s) || []).every(i => has[i] < room[i]);
    U.forEach(([, S], i) => {
      // its species, the most observations first, then by id
      const L = [...S].sort((a, b) => P.get(b).size - P.get(a).size || (a < b ? -1 : 1));
      let need = Math.min(RESERVE.target, room[i]) - has[i];
      while (need > 0) {
        let took = false;
        for (const s of L) {
          const H = held.get(s);
          if (need <= 0 || H.length >= cap.get(s) || !fits(s)) continue;
          H.push(E.get(s)[H.length]);
          (of.get(s) || []).forEach(j => has[j]++);
          need--;
          took = true;
        }
        if (!took) break;
      }
    });
    held.forEach((L, s) => L.forEach(o => out.add(s + ' ' + o)));
    return out;
  }
  // reserveSplit(X, R): the reserve R (reserveOf) out of every unit's views and game lists, into its held lists by view
  // (g.held {view: [photo]}, each a copy marked ho, one copy per photo across the units): no game, card, sheet or list
  // shows them (they read the views), the mastery exam asks them (model.js examPics). Each unit's views and game lists
  // that change are new objects (never a list another copy of the units shares: the rated world's); returns X.
  function reserveSplit(X, R) {
    if (!X || !X.gen) return X;
    const copy = new Map(),
      ho = p => copy.get(p) || copy.set(p, {...p, ho: 1}).get(p);
    Object.entries(X.gen).forEach(([id, g]) => {
      if (!g) return;
      delete g.held;
      if (!R || !R.size || !g.views) return;
      const out = p => !!p && !!p.f && R.has(String(p.sp || id) + ' ' + treeObs(p)),
        keep = L => L.filter(p => !out(p)),
        held = {},
        put = (v, L) => (held[v] = [...new Set([...(held[v] || []), ...L.filter(out).map(ho)])]);
      // held from the game photos only (resGame: with a game list, never a photo Pierre keeps on the sheet only); a
      // reserved colony's other photos leave the views all the same
      if (Object.values(g.views).some(L => Array.isArray(L) && L.some(out)))
        g.views = Object.fromEntries(
          Object.entries(g.views).map(([v, L]) => [v, Array.isArray(L) && L.some(out) ? (!(g.sl || {})[v] && put(v, L), keep(L)) : L])
        );
      if (Object.values(g.sl || {}).some(s => Object.values(s || {}).some(L => Array.isArray(L) && L.some(out))))
        g.sl = Object.fromEntries(
          Object.entries(g.sl).map(([v, s]) => [
            v,
            Object.fromEntries(
              Object.entries(s || {}).map(([k, L]) => [k, Array.isArray(L) && L.some(out) ? (k === 'game' && put(v, L), keep(L)) : L])
            )
          ])
        );
      if (Object.keys(held).length) g.held = held;
    });
    return X;
  }
  // A unit's reserved photos (reserveSplit): view v's, or every view's.
  const heldOf = (g, v) => (v ? ((g && g.held) || {})[v] || [] : Object.values((g && g.held) || {}).flat());
  // The names a family is known by, accepted when typed (rule S2): the book's name, IMR's (the IMR tag) and the parts of a
  // double one ("Surgeonfish & Unicornfish"), its scientific names, the names IMR uses inside it with their genera
  // (Chromis, Anemonefish, Amphiprion: a finer name, still right), and the other common names curated for the IMR entries
  // teaching its species or their sub-entries (T: aka, tools/fish_source.json, Tang; often: a name in common use that the
  // answer's feedback corrects gently, Clownfish for Anemonefish, fishOften), and the scientific families of those IMR
  // entries (fam: Holocentridae, Syngnathidae): one the book splits names each of its families, so typed it reads as all
  // of them (typeMatchIn shared), never as a slip of one of them (Holocentrinae). The first is the name shown.
  function treeNames(t, imrGen, T) {
    const parts = String(t.imr || '')
      .split(/\s*&\s*|\s+and\s+/)
      .filter(Boolean);
    return [
      ...new Set([
        t.name,
        t.imr,
        ...(parts.length > 1 ? parts : []),
        ...(t.sci || []),
        ...(imrGen || []).flatMap(g => [g.imr, g.name]),
        ...(T || []).flatMap(x => [
          x.fam,
          ...(x.aka || []),
          ...(x.often || []),
          ...(x.sub || []).flatMap(u => [...(u.aka || []), ...(u.often || [])])
        ])
      ])
    ].filter(Boolean);
  }
  // The names of part of a family (treeGen scopes): {name: [species ids]}, its IMR genera (their tag and scientific name:
  // the genus's species) and its IMR entries' sub-entries (their name and other names: the sub-entry's species).
  function fishScopes(imrGen, T) {
    const S = {},
      put = (x, L) => x && (L || []).length && (S[x] = [...new Set([...(S[x] || []), ...L])]);
    (imrGen || []).forEach(g => [g.imr, g.name].forEach(x => put(x, g.species)));
    (T || []).forEach(e => (e.sub || []).forEach(u => [u.name, ...(u.aka || []), ...(u.often || [])].forEach(x => put(x, u.species))));
    return S;
  }
  // The names in common use that a typed answer may give, accepted as right but corrected gently ("✓ Yes, Anemonefish
  // (often called clownfish)", docs/FISH_PATH.md): [[the usual name, the name often used]], from the node's and its
  // sub-entries' often (tools/fish_source.json).
  const fishOften = t => [t, ...(t.sub || [])].flatMap(u => (u.often || []).map(x => [u.name, x]));
  // A whole name, normalised for typing (fish names have several words: "Moorish Idol"): letters only, lower case.
  const typeNormAll = s =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[^a-z]/g, '');
  // Every name a player may type for the fish entries gen (treeGen; docs/FISH_PATH.md "Typed family names",
  // docs/spec/fish.md "The name index"): [{k, g, old, alt}], old = the name typed when it is not the entry's own (read
  // as the entry), alt marks those as other names, not old ones; a name two entries share names both (typeMatchIn
  // shared); a name in common use carries oft: [usual name, the name often used] (fishOften). drop (SUBJECTS typeDrop):
  // a word a name may be typed without, its short form left out when within the spelling tolerance of another entry's
  // name or short form. Every name is also read in the other number (typeForms), exactly. known (treeNameIndex): the
  // names below the entries, read as the entry they lift to, and the words owned by none, read as such ({known}).
  function treeTypeNames(gen, drop = '', known = []) {
    const out = [],
      // each key of a unit once: key → unit → its entry in out
      at = new Map(),
      // sc: the species a name designates when it names part of the unit only; one key of a unit read by two
      // names takes the wider (no sc: the whole unit; "Surgeonfish", the label's singular, over the sub-entry)
      add = (k, g, x, i, oft, sc) => {
        if (!k) return;
        let G = at.get(k);
        if (!G) at.set(k, (G = new Map()));
        const o = G.get(g);
        if (o) return typeWiden(o, sc);
        const e = {k, g, old: i ? x : '', alt: i ? 1 : 0, nm: x, ...(oft ? {oft} : {}), ...(sc ? {sc} : {})};
        out.push(e);
        G.set(g, e);
      },
      scOf = (g, x) => (g.scopes || {})[x],
      oftOf = (g, k) => (g.oft || []).find(([, o]) => typeNormAll(o) === k);
    Object.values(gen || {}).forEach(g =>
      (g.names || [g.name]).forEach((x, i) => {
        const k = typeNormAll(x);
        add(k, g.id, x, i, oftOf(g, k), scOf(g, x));
      })
    );
    const d = typeNormAll(drop);
    if (!d) return out;
    const cut = new RegExp("^([A-Za-z][A-Za-z '-]*?)[ -]*" + d + '(?:es)?$', 'i'),
      short = out
        .map(o => {
          // a unit's own name (old '') is never read from old: an empty name is no key
          const x = o.old && typeNormAll(o.old) === o.k ? o.old : (gen[o.g].names || [gen[o.g].name])[0],
            m = String(x || '').match(cut),
            k = m ? typeNormAll(m[1]) : '';
          // the short form and its plural, and the name's own plural or singular ("Triggers", "Triggerfishes",
          // "Frogfish": plain right answers, not spellings to fix)
          const one = o.k.endsWith(d + 'es') ? [o.k.slice(0, -2), x.replace(/es$/i, '')] : o.k.endsWith(d) ? [o.k + 'es', x + 'es'] : null;
          return m && k.length >= 3 && k !== o.k
            ? [
                {k, g: o.g, x: m[1].trim(), oft: o.oft, sc: o.sc},
                {k: k + 's', g: o.g, x: m[1].trim() + 's', oft: o.oft, sc: o.sc},
                ...(one ? [{k: one[0], g: o.g, x: one[1].trim(), own: !o.old, oft: o.oft, sc: o.sc}] : [])
              ]
            : [];
        })
        .flat(),
      near = (a, b) => typeDist(a, b) <= TYPE.tol(Math.min(a.length, b.length));
    // A short form is kept unless it is within the tolerance of another unit's name or short form. The names are read by
    // length, each key once with the units it names (byLen: length → key → units) and its letters (bits: key → a bit per
    // letter it holds). A distance is never less than the two lengths' difference, so only the lengths within the
    // tolerance of the short form's are read (lensNear: [length, tolerance]); nor less than the number of letters one
    // key holds and the other lacks (each needs an edit of its own; a swap brings no new letter), so only the keys within
    // the tolerance by their letters are measured (tests/typefast.test.js).
    const byLen = new Map(),
      bits = new Map(),
      reach = new Map(),
      lensNear = n => {
        if (reach.has(n)) return reach.get(n);
        const ms = [...byLen.keys()].map(m => [m, TYPE.tol(Math.min(m, n))]).filter(([m, t]) => Math.abs(m - n) <= t);
        reach.set(n, ms);
        return ms;
      },
      clash = s => {
        const a = bits.get(s.k);
        for (const [m, t] of lensNear(s.k.length))
          for (const [k, gs] of byLen.get(m)) {
            if (!(gs.size > 1 || !gs.has(s.g))) continue;
            // the letters of each that the other lacks, t of them cleared (x & (x - 1) clears one): any left, too far
            let x = a & ~bits.get(k),
              y = bits.get(k) & ~a;
            for (let i = 0; i < t; i++) ((x &= x - 1), (y &= y - 1));
            if (!x && !y && near(s.k, k)) return true;
          }
        return false;
      };
    [...out, ...short].forEach(o => {
      if (!byLen.has(o.k.length)) byLen.set(o.k.length, new Map());
      const L = byLen.get(o.k.length);
      if (!L.has(o.k)) {
        L.set(o.k, new Set());
        let b = 0;
        for (let i = 0; i < o.k.length; i++) b |= 1 << (o.k.charCodeAt(i) % 32);
        bits.set(o.k, b);
      }
      L.get(o.k).add(o.g);
    });
    short.filter(s => !clash(s)).forEach(s => add(s.k, s.g, s.x, s.own ? 0 : 1, s.oft, s.sc));
    // The other number of every common name, as the name it comes from (its own name's: the unit's own, alt 0); never a
    // scientific name's (a unit of a scientific rank, a family's sciNames: "Zebrasomas" is no plural), which keeps its
    // spelling step.
    Object.values(gen || {})
      .filter(g => !g.rank)
      .forEach(g =>
        (g.names || [g.name]).forEach(
          (x, i) =>
            !(g.sciNames || []).includes(x) &&
            typeForms(x).forEach(y => add(typeNormAll(y), g.id, y, i, oftOf(g, typeNormAll(x)), scOf(g, x)))
        )
      );
    typeKnown(out, known);
    typeOff(out, known);
    return out;
  }
  // One key of a unit read by two names: the wider of the two (no sc: the whole unit; else the species of both).
  function typeWiden(o, sc) {
    if (!o.sc) return;
    if (!sc) delete o.sc;
    else o.sc = [...new Set([...o.sc, ...sc])];
  }
  // Pierre's 'off' (curation.json fish.names, treeNameIndex: {x, off: family id}), applied once every name is in: no name
  // of that family, in either number, reads x any more, whatever brought it (a genus's common name, the family's own,
  // Chromis); the name is known (another unit's names, at any rank, still read before it: typeMatchIn).
  function typeOff(out, known) {
    (known || [])
      .filter(e => e.off)
      .forEach(e => {
        const ks = new Set([e.x, ...typeForms(e.x)].map(typeNormAll));
        for (let i = out.length - 1; i >= 0; i--) if (out[i].g === e.off && ks.has(out[i].k)) out.splice(i, 1);
        ks.forEach(k => !out.some(o => o.k === k && o.known) && out.push({k, g: '', old: e.x, alt: 1, known: 1, w: 1}));
      });
  }
  // The name index (treeNameIndex) into the typed names: a name with an owner, read as that family ({k, g, old, alt: 1,
  // vr: its role, n, of: how many of the family's species carry it; oft for a name Pierre marks "often"), in both numbers
  // for a word; a name with none, known ({k, g: '', known: 1, w: 1 for a word}), only where it is no unit's name.
  function typeKnown(out, known) {
    const have = new Set(out.filter(o => !o.known).map(o => o.k)),
      seen = new Set(out.map(o => o.k + '|' + o.g)),
      // the first entry of a key and unit that is no known word (key → unit → entry), kept as out grows
      own = new Map(),
      keep = o => {
        if (o.known) return;
        let G = own.get(o.k);
        if (!G) own.set(o.k, (G = new Map()));
        if (!G.has(o.g)) G.set(o.g, o);
      };
    out.forEach(keep);
    (known || [])
      .filter(e => e.g)
      .forEach(e =>
        [e.x, ...(['ss', 'gs'].includes(e.vr) ? [] : typeForms(e.x))].forEach(y => {
          const k = typeNormAll(y);
          if (k.length < 3) return;
          if (seen.has(k + '|' + e.g)) {
            // already a name of that unit (Tang, Chromis): Pierre's "often" still applies to it, and
            // the wider reading holds
            const G = own.get(k),
              o = G && G.get(e.g);
            if (o && e.oft && !o.oft) o.oft = e.oft;
            if (o) typeWiden(o, e.sc);
            return;
          }
          seen.add(k + '|' + e.g);
          have.add(k);
          const n = {
            k,
            g: e.g,
            old: y,
            alt: 1,
            vr: e.vr,
            ...(e.n ? {n: e.n, of: e.of} : {}),
            ...(e.oft ? {oft: e.oft} : {}),
            ...(e.sc ? {sc: e.sc} : {})
          };
          out.push(n);
          keep(n);
        })
      );
    (known || [])
      .filter(e => !e.g)
      .forEach(({x, w}) =>
        [x, ...typeForms(x)].forEach(y => {
          const k = typeNormAll(y);
          if (k.length >= 3 && !have.has(k)) (have.add(k), out.push({k, g: '', old: y, alt: 1, known: 1, ...(w ? {w: 1} : {})}));
        })
      );
  }
  // A name's last word in the other number, for typing (English: Groupers / Grouper, Gobies / Goby, Pipefishes /
  // Pipefish, Sweetlips / Sweetlip): [] for a scientific name (-idae, -inae) or a last word whose number is not plain
  // (Anthias, Chromis, Dascyllus: -as, -is, -us).
  function typeForms(x) {
    const m = String(x || '').match(/^(.*?)([A-Za-z]+)$/);
    if (!m || /i[dn]ae$/i.test(m[2])) return [];
    const [, a, w] = m,
      f = w.match(/fishes$/i)
        ? w.slice(0, -2)
        : w.match(/fish$/i)
          ? w + 'es'
          : w.match(/ies$/i)
            ? w.slice(0, -3) + 'y'
            : w.match(/(ch|sh|x|ss)es$/i)
              ? w.slice(0, -2)
              : w.match(/[^aeiou]y$/i)
                ? w.slice(0, -1) + 'ies'
                : w.match(/(ss|us|is|as)$/i)
                  ? ''
                  : w.match(/s$/i)
                    ? w.slice(0, -1)
                    : w.match(/(ch|sh|x)$/i)
                      ? w + 'es'
                      : w + 's';
    return f && f.length >= 3 ? [a + f] : [];
  }
  // The fish name index (docs/reviews/2026-11-09-shared-common-names.md), for typed answers (treeTypeNames known): each
  // name below the family with the family it lifts to and its role (vr): 'sp' a listed common name of a game species
  // (fish.json cn, every spelling) or a regional one (cnr, accepted when typed), 'ss' a species' scientific name (its PDF
  // name and WoRMS's), 'gs' a genus's scientific name, 'gc' a genus's common name, 'k' a kind word carried by at least 2 of
  // the family's species or all of them (fish.json vn, tools/fish_names.py: razorfish, toby), with n and of; a kind word
  // a family's species carry less than that ('w') is known, owned by none: never read as a slip of another family's
  // name. cur (curation.json fish.names, Pierre's exceptions, written only by the admin): {name: {family id: 'off' (not
  // that family's), 'on' (that family's, the name added or a known word given to it), 'often' (that family's, the
  // feedback naming the family gently)}}. [{x, g: family id or '', vr, n, of, oft, w}].
  function treeNameIndex(F, cur) {
    const out = [],
      fam = new Map(((F && F.families) || []).map(f => [f.id, f])),
      C = Object.fromEntries(Object.entries(cur || {}).map(([x, v]) => [typeNormAll(x), v || {}])),
      // Pierre's word on name x for family g, the name read once
      put = (x, g, vr, n, of, sc) => {
        if (!x || !fam.has(g)) return;
        const c = (C[typeNormAll(x)] || {})[g];
        if (c === 'off') return out.push({x, g: '', vr: 'w', w: 1, off: g});
        const o = c === 'often' && fam.get(g) ? [fam.get(g).name, x] : null,
          // Pierre's on or often gives the name to the whole family, whatever part it named
          whole = ['on', 'often'].includes(c);
        out.push({x, g, vr, ...(n ? {n, of} : {}), ...(o ? {oft: o} : {}), ...(sc && sc.length && !whole ? {sc} : {})});
      };
    const game = ((F && F.species) || []).filter(s => s.circle && !s.out && s.family);
    game.forEach(s => {
      [...(s.cn || []), ...(s.cnr || [])].forEach(L => L.forEach(x => put(x, s.family, 'sp', 0, 0, [s.id])));
      [s.name, s.now].forEach(x => put(x, s.family, 'ss', 0, 0, [s.id]));
    });
    const inGame = new Set(game.map(s => s.genus));
    ((F && F.genera) || [])
      .filter(g => inGame.has(g.id))
      .forEach(g => (put(g.name, g.family, 'gs', 0, 0, g.species), put(g.common, g.family, 'gc', 0, 0, g.species)));
    // A kind word designates the species that carry it ("razorfish" on a cleaner wrasse is a mistake); Pierre's
    // on or often gives it to the whole family.
    ((F && F.vn) || []).forEach(([x, owners]) => {
      const P = C[typeNormAll(x)] || {};
      (owners || []).forEach(([g, r, n, of, sp]) => {
        const c = P[g];
        put(x, g, 'k', n, of, c === 'on' || c === 'often' ? null : sp);
      });
    });
    // Pierre's own names (on), the index's or not.
    Object.entries(cur || {}).forEach(([x, v]) =>
      Object.entries(v || {}).forEach(([g, c]) => {
        if ((c === 'on' || c === 'often') && !out.some(e => e.g === g && typeNormAll(e.x) === typeNormAll(x))) put(x, g, 'cur');
      })
    );
    return out;
  }
  // A species' own list of common names, as the admin curates it (curation.json <subject's part> cn {species id: [1 to
  // CN_MAX names, the main name first]}, written only by the admin's draft and Publish): the same list for every tree
  // subject whose species carry a list of names (cn). treeCnClean: the list as a clean list of names (trimmed, each
  // with letters, none twice in the reading of typeNormAll), or null when it is not one (not 1 to CN_MAX names).
  const CN_MAX = 3;
  function treeCnClean(v) {
    if (!Array.isArray(v) || v.length < 1 || v.length > CN_MAX) return null;
    const L = v.map(x => (typeof x === 'string' ? x.trim().replace(/\s+/g, ' ') : '')),
      k = L.map(x => typeNormAll(x));
    return k.every(Boolean) && new Set(k).size === k.length ? L : null;
  }
  // Species record s (fish.json shape) with its list of names laid over its own: each name of list L (treeCnClean) that
  // the base lists in some spelling keeps its other spellings (the base's entry [name shown, other spellings]), a new name
  // has none; cni, the place of the IMR name, follows the IMR name's entry to its place in the list (whichever of its
  // spellings the list names) and goes when the list drops it; cnr, the regional names typed only, stay.
  function treeCnLay(s, L) {
    const was = Array.isArray(s.cn) ? s.cn : [],
      forms = n => (Array.isArray(n) ? n : [n]).filter(x => typeof x === 'string' && x),
      taken = new Set(),
      out = {...s};
    let at = -1;
    out.cn = L.map((x, i) => {
      const k = typeNormAll(x),
        j = was.findIndex((n, h) => !taken.has(h) && forms(n).some(y => typeNormAll(y) === k));
      if (j >= 0 && j === s.cni) at = i;
      if (j < 0) return [x];
      taken.add(j);
      return [x, ...forms(was[j]).filter(y => typeNormAll(y) !== k)];
    });
    if (at >= 0) out.cni = at;
    else delete out.cni;
    return out;
  }
  // The names of subject S's species in built file R (fish.json, seaslug.json) with the lists of curation cur laid over
  // them: a new file sharing every record it does not change, R itself when nothing applies. The base stands for a
  // species with no entry, an entry that is not a clean list (treeCnClean) and a species the file does not know. A
  // species with no list in the base is left alone, whatever the entry says: its list would give it a progress unit (the
  // species level, treeSpUnits, treeScore), a change of structure the admin does not make. Called by contentApply, so the
  // app, the admin and the sheet's replay read the same names.
  function treeCnApply(S, R, cur) {
    const k = S && S.admin && S.admin.cur,
      P = k && isObj(cur) ? cur[k] : null;
    return treeCnLists(R, isObj(P) ? P.cn : null);
  }
  // The same over the lists themselves, a subject's part's cn map M ({species id: [names]}), for a reader that holds the part.
  function treeCnLists(R, M) {
    if (!isObj(M) || !isObj(R) || !Array.isArray(R.species)) return R;
    let out = null;
    R.species.forEach((s, i) => {
      if (!isObj(s) || !Array.isArray(s.cn) || !s.cn.length || !Object.prototype.hasOwnProperty.call(M, s.id)) return;
      const L = treeCnClean(M[s.id]);
      if (!L) return;
      const r = treeCnLay(s, L);
      if (!eq(r, s)) (out = out || R.species.slice())[i] = r;
    });
    return out ? {...R, species: out} : R;
  }

  // A unit id the subject renamed (SUBJECTS renamed: a fish entry t01 → its family f:Damselfishes), else the id as it is.
  // sp: the species shown (a name, or names joined by ', '): the genus of the first one picks the family of an entry
  // that went to two (t13 with a Diploprion photo: the Soapfishes; any other: the Groupers).
  function renamedId(S, id, sp) {
    const R = S && S.renamed;
    if (!R || typeof id !== 'string' || !R.ids[id]) return id;
    const g = String(sp || '').split(/[\s,]+/)[0];
    return ((R.split || {})[id] || {})[g] || R.ids[id];
  }
  // The id of a sheet of subject S in its one spelling, or null when S has no such sheet. A subject without sheet ranks
  // (SUBJECTS sheets: the corals) takes any id as its unit's; one with them takes an id with one of their prefixes, an
  // old unit id renamed since first (renamedId: t01 → f:Damselfishes), so a link from a record written before the rename
  // still opens its sheet.
  function sheetIdOf(S, id) {
    const s = String(id == null ? '' : id);
    if (!S || !S.sheets) return s;
    // a species by its scientific name (sci:s091, LEVELS sci) is its species sheet's: s:sci:s091 (treeSheets spOf)
    const r0 = unitIn(S, s),
      r = levelOf(r0) === 'sci' && S.sheets.species && r0.length > LEVELS.sci.pre.length ? S.sheets.species + r0 : r0,
      o = routeDown(S, r); // the prefixes are the address's: tested on the id as it was spelt before a subject's scheme
    return Object.values(S.sheets).some(p => o.startsWith(p) && o.length > p.length) ? r : null;
  }

  // Unit ids, one spelling for every subject: <subject>:<rank>:<Key> (docs/reviews/2026-11-23-one-id-scheme.md §2.1;
  // docs/spec/data.md "Unit ids and the registry"). The subject is a SUBJECTS id, the rank one of ID_RANKS' words, the Key
  // the unit's own key as it was minted, frozen: two colons, at most 64 characters (12 + 10 + 40 + 2), and no two ids equal
  // but for case (tests/idcontract.test.js). Code reads an id's subject and rank through idParts, never its Key: names and
  // taxa come from the content and the registry (data/units.json, tools/units.js). Nothing calls these yet: the ids in use
  // are still the old ones, and each subject switches in its own step of the plan.
  const ID_RE = /^([a-z][a-z0-9]{0,11}):([a-z][a-z0-9]{0,9}):([A-Za-z][A-Za-z0-9]{0,39})$/;
  // The rank word an id carries for each LEVELS key: a species named by its common name is `species`, by its scientific
  // name `sciname`, so the two units of one species stay apart in one word.
  const ID_RANKS = {family: 'family', genus: 'genus', cn: 'species', sci: 'sciname'};
  // The longest of a table's prefixes that starts an old id, null when none does.
  const idPrefix = (rules, old) =>
    Object.keys(rules).reduce((a, p) => (old.startsWith(p) && (a === null || p.length > a.length) ? p : a), null);
  // The alias table of each subject (its id to {rules, names}), append-only, over the ids in use before the scheme: rules
  // maps an old id's prefix to its rank word (a flat subject's keys are bare names: the prefix ''; a tree subject's are
  // LEVELS' prefixes), names the old ids whose key is not letters and digits, each to the id it takes (SUBJECTS idKeys:
  // the old id to its Key). Over today's ids the map is one to one, so idDown is its inverse.
  const ID_ALIASES = Object.fromEntries(
    SUBJECTS.map(S => {
      const rules = Object.fromEntries(S.flat ? [['', S.rank]] : Object.entries(LEVELS).map(([k, L]) => [L.pre, ID_RANKS[k]])),
        names = Object.fromEntries(
          Object.entries(S.idKeys || {}).map(([old, key]) => [old, `${S.id}:${rules[idPrefix(rules, old)]}:${key}`])
        );
      // flat: the subject's old ids are bare names, so the rule '' would spell any word; only a capitalised one is a unit's
      // (a genus name: Acropora), so a word of a mode (quiz, c, d), a role or a feat (_basics) is never taken for one.
      return [S.id, {rules, names, flat: !!S.flat}];
    })
  );
  const idAliasesOf = subject => (Object.prototype.hasOwnProperty.call(ID_ALIASES, subject) ? ID_ALIASES[subject] : null);
  // An id of the scheme as {subject, rank, key}: its shape, a subject of SUBJECTS and a rank word of ID_RANKS; else null.
  function idParts(id) {
    const m = typeof id === 'string' ? ID_RE.exec(id) : null;
    return m && idAliasesOf(m[1]) && Object.values(ID_RANKS).includes(m[2]) ? {subject: m[1], rank: m[2], key: m[3]} : null;
  }
  // The id of the scheme for an id in use before it, read with its subject (blank: the subject of an unlabelled row, as the
  // sheet reads a row); an id already of the scheme passes unchanged, so it is idempotent. What no rule or name makes an id
  // of (a key that is not letters and digits, an old id that names no level of the subject, `~level`, a feat, '') passes
  // unchanged too: apply it to a unit's slot, never to a key that may name no unit. An old id the rule would spell as a
  // named one's id stays itself, so no two old ids share a new one.
  function idUp(id, subject) {
    const s = String(id == null ? '' : id),
      sub = subject || replaySubject(),
      A = idAliasesOf(sub);
    if (idParts(s) || !A) return s;
    if (Object.prototype.hasOwnProperty.call(A.names, s)) return A.names[s];
    const pre = A.flat && !/^[A-Z]/.test(s) ? null : idPrefix(A.rules, s),
      out = pre === null ? '' : `${sub}:${A.rules[pre]}:${s.slice(pre.length)}`;
    return ID_RE.test(out) && !Object.values(A.names).includes(out) ? out : s;
  }
  // The inverse of idUp over the ids in use before the scheme, for the window while both spellings are read: an id of the
  // scheme to the old id it came from; anything else, and an id with no old form (a rank its subject had no level for),
  // unchanged.
  function idDown(id) {
    const p = idParts(id),
      A = p && idAliasesOf(p.subject);
    if (!A) return id;
    const named = Object.keys(A.names).find(old => A.names[old] === id);
    if (named !== undefined) return named;
    const pre = Object.keys(A.rules).find(q => A.rules[q] === p.rank);
    return pre === undefined ? id : pre + p.key;
  }

  // The sheet reads both forms of a unit id (docs/reviews/2026-11-23-one-id-scheme.md §2.2; docs/spec/sync.md "Unit ids in
  // both forms"). What it receives is brought to the form it keeps and computes in (idIn: the ids in use before the scheme,
  // until the switches move it, so this is the one place that says which), and what it answers is given in the form its
  // asker holds (idAs, for the subjects the request's idform names; any other asker gets the form kept, byte for byte).
  // Each function below returns what it was given when no id moves, and a copy when one does, never a changed original.
  const idIn = id => (typeof id === 'string' ? idDown(id) : id);
  const idAs = (id, subject) => (typeof id === 'string' ? idUp(id, subject) : id);
  // The subjects a request says its app holds in the new form (idform: a list of subject ids, or a text of them joined by
  // commas): those SUBJECTS knows, once each, in SUBJECTS' order; none for anything else.
  function idForm(x) {
    const L = Array.isArray(x) ? x : typeof x === 'string' ? x.split(',') : [];
    return SUBJECTS.map(S => S.id).filter(id => L.includes(id));
  }
  // The subjects switched to the scheme (SUBJECTS renamed scheme): their units are spelt subject:rank:Key in the app, in the
  // sheet's stores and in its computing; the others still in the ids in use before it. The one field a switch sets.
  const idSwitched = subject => {
    const S = SUBJECTS.find(x => x.id === subject);
    return !!(S && S.renamed && S.renamed.scheme);
  };
  // An id in the form the sheet keeps and computes in: the scheme's for a switched subject, the old one for any other (the
  // form of idIn, which the admin and the tools stay in, and of the content files, until the later steps). An id of the
  // scheme says its subject; an old one is read with the subject it comes from (blank: the corals', as an unlabelled row).
  function idKept(id, subject) {
    if (typeof id !== 'string') return id;
    const p = idParts(id);
    if (p) return idSwitched(p.subject) ? id : idDown(id);
    return subject && idSwitched(subject) ? idUp(id, subject) : id;
  }
  // The form of the asker named by form (idForm): a function (id, subject) giving the scheme's spelling for a subject the
  // request names, the old one for a switched subject it does not name (an app that does not know the switch), and any
  // other id as it is.
  const idAsk = form => (id, subject) =>
    typeof id !== 'string' ? id : form.includes(subject) ? idUp(id, subject) : idSwitched(subject) ? idDown(id) : id;
  // The subjects switched, in SUBJECTS' order: the ones an app that knows the switch names in its idform.
  const idSwitchedList = () => SUBJECTS.map(S => S.id).filter(idSwitched);
  // The request field idform (Code.gs doGet_, doPost_; docs/spec/sync.md "Unit ids in both forms"): the subjects whose units the
  // app holds in the scheme, as a GET parameter and as a POST field; none for an app that holds none.
  const idformParam = () => (idSwitchedList().length ? '&idform=' + idSwitchedList().join(',') : '');
  const idformField = () => (idSwitchedList().length ? {idform: idSwitchedList()} : {});
  // A property set as an own one, whatever its name (a key `__proto__` of a parsed copy is data, never a prototype).
  const idPut = (o, k, v) => Object.defineProperty(o, k, {value: v, enumerable: true, writable: true, configurable: true});
  const idMergeRec = (a, b) =>
    (Number(b && b.ok) || 0) + (Number(b && b.ko) || 0) > (Number(a && a.ok) || 0) + (Number(a && a.ko) || 0) ? b : a;
  const idMergeNum = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a + b : a);
  const idMergeMin = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.min(a, b) : a);
  // An object keyed by units with its keys mapped by f(key), in order. Two keys that reach one unit (a copy that holds both
  // forms of it) meet in merge(first, second).
  function idKeys(o, f, merge = a => a) {
    if (!isObj(o)) return o;
    const ks = Object.keys(o),
      js = ks.map(k => f(k));
    if (ks.every((k, i) => k === js[i])) return o;
    const out = {};
    ks.forEach((k, i) => idPut(out, js[i], Object.prototype.hasOwnProperty.call(out, js[i]) ? merge(out[js[i]], o[k]) : o[k]));
    return out;
  }
  // A list with f applied to each element.
  function idList(L, f) {
    if (!Array.isArray(L)) return L;
    const M = L.map(x => f(x));
    return M.every((x, i) => x === L[i]) ? L : M;
  }
  // A progress record with the units of its mix-up and offer maps (COUNTS) mapped.
  function idRecord(v, f) {
    if (!isObj(v)) return v;
    let w = null;
    COUNTS.forEach(k => {
      const m = idKeys(v[k], f, idMergeNum);
      if (m !== v[k]) (w = w || {...v})[k] = m;
    });
    return w || v;
  }
  // An object keyed by units whose values are records (a progress record, a replay's, the first-meeting cards), its keys
  // and its records' maps mapped; two records of one unit leave the one with more answers.
  function idUnits(o, f) {
    if (!isObj(o)) return o;
    let inner = null;
    Object.keys(o).forEach(k => {
      const r = idRecord(o[k], f);
      if (r !== o[k]) idPut((inner = inner || {...o}), k, r);
    });
    return idKeys(inner || o, f, idMergeRec);
  }
  // A player's saved copy ({key: the JSON text of its value}) with the units of each subject's progress, first-meeting cards
  // and custom quiz mapped by f(id, subject), under the key's name and the one from before the app's rename; only for the
  // subjects `only` lists when it is given. A value that is no JSON is left as it is.
  function idCopy(d, f, only) {
    if (!isObj(d)) return d;
    let out = null;
    SUBJECTS.forEach(S => {
      if (only && !only.includes(S.id)) return;
      const g = id => f(id, S.id);
      ['progress', 'intro', 'custom', 'wink'].forEach(k => {
        const key = subjKey(S.id, k);
        [key, keyLegacy(key)].forEach(name => {
          if (!name || typeof d[name] !== 'string') return;
          let v;
          try {
            v = JSON.parse(d[name]);
          } catch (e) {
            return;
          }
          const w =
            k === 'custom'
              ? isObj(v) && Array.isArray(v.g) && idList(v.g, g) !== v.g
                ? {...v, g: idList(v.g, g)}
                : v
              : k === 'wink'
                ? idKeys(v, g, idMergeMin) // the surprise cards met: {unit: answer count when shown}, the earlier count kept
                : idUnits(v, g);
          if (w !== v) (out = out || {...d})[name] = JSON.stringify(w);
        });
      });
    });
    return out || d;
  }
  // A leaderboard's units as an app sends them: a list of units, or its tree ({f: [[unit, weight, count]], s: [[weight, unit,
  // unit or '', [units] or null, count]]}), the units mapped by f.
  function idBoard(b, f) {
    if (Array.isArray(b)) return idList(b, f);
    if (!isObj(b) || !Array.isArray(b.f) || !Array.isArray(b.s)) return b;
    const fe = idList(b.f, e => {
        const j = Array.isArray(e) ? f(e[0]) : null;
        return j === null || j === e[0] ? e : [j, ...e.slice(1)];
      }),
      se = idList(b.s, e => {
        if (!Array.isArray(e)) return e;
        const x = f(e[1]),
          y = f(e[2]),
          z = idList(e[3], f);
        return x === e[1] && y === e[2] && z === e[3] ? e : [e[0], x, y, z, ...e.slice(4)];
      });
    return fe === b.f && se === b.s ? b : {...b, f: fe, s: se};
  }
  // A save's summary (genera {unit: status}, review [units], boards {subject: a leaderboard's units}) with its units mapped.
  function idSummary(s, f) {
    if (!isObj(s)) return s;
    let out = null;
    const set = (k, v) => {
      if (v !== s[k]) (out = out || {...s})[k] = v;
    };
    set('genera', idKeys(s.genera, f));
    set('review', idList(s.review, f));
    if (isObj(s.boards)) {
      let b = null;
      SUBJECTS.forEach(S => {
        if (!Object.prototype.hasOwnProperty.call(s.boards, S.id)) return;
        const v = idBoard(s.boards[S.id], id => f(id, S.id));
        if (v !== s.boards[S.id]) (b = b || {...s.boards})[S.id] = v;
      });
      set('boards', b || s.boards);
    }
    return out || s;
  }
  // One answer of the log (an app's queue entry, as the sheet receives it) with its units mapped by f: the unit shown and
  // the one answered (g, a), the choices (ch, joined by spaces), a duel's mode (m, joined by |), and what was offered (of:
  // the unit of each item but the class of a typed answer's option set).
  function idEntry(a, f) {
    if (!a || typeof a !== 'object') return a;
    let out = null;
    const set = (k, v) => {
      if (v !== a[k]) (out = out || {...a})[k] = v;
    };
    set('g', f(a.g));
    set('a', f(a.a));
    if (typeof a.ch === 'string')
      set(
        'ch',
        a.ch
          .split(' ')
          .map(x => f(x))
          .join(' ')
      );
    if (typeof a.m === 'string')
      set(
        'm',
        a.m
          .split('|')
          .map(x => f(x))
          .join('|')
      );
    set(
      'of',
      idList(a.of, it =>
        Array.isArray(it) && it[0] !== 'r' && typeof it[1] === 'string' && f(it[1]) !== it[1] ? [it[0], f(it[1]), ...it.slice(2)] : it
      )
    );
    return out || a;
  }
  // A player's report with the units it names mapped by f: the one expected and the one answered (g, a), the one suggested
  // (fix, free text: only a whole id moves) and the game's mode (m).
  function idReport(r, f) {
    if (!r || typeof r !== 'object') return r;
    let out = null;
    const set = (k, v) => {
      if (v !== r[k]) (out = out || {...r})[k] = v;
    };
    ['g', 'a', 'fix'].forEach(k => set(k, f(r[k])));
    if (typeof r.m === 'string')
      set(
        'm',
        r.m
          .split('|')
          .map(x => f(x))
          .join('|')
      );
    return out || r;
  }
  // A replay the sheet answers ({rv, n, rec, ids, fp, st}) with the units of its record mapped by f.
  function idReplay(rp, f) {
    if (!isObj(rp) || !isObj(rp.rec)) return rp;
    const rec = idUnits(rp.rec, f);
    return rec === rp.rec ? rp : {...rp, rec};
  }
  // The pooled statistics a subject serves (photos {file: [difficulty, weighed answers, weighed right, answers, the unit
  // whose offset it holds]}, conf {"A|B": [offered, mixed up]}, gd {unit: offset}) with the units mapped by f. A pair's key
  // is spelt with its smaller unit first, as the replay looks it up (confAdd), so it is sorted again after the map.
  function idStats(st, f) {
    if (!isObj(st)) return st;
    let out = null;
    const set = (k, v) => {
      if (v !== st[k]) (out = out || {...st})[k] = v;
    };
    if (isObj(st.photos)) {
      let ph = null;
      Object.keys(st.photos).forEach(k => {
        const e = st.photos[k];
        if (Array.isArray(e) && typeof e[4] === 'string' && f(e[4]) !== e[4])
          idPut((ph = ph || {...st.photos}), k, [...e.slice(0, 4), f(e[4]), ...e.slice(5)]);
      });
      set('photos', ph || st.photos);
    }
    set('gd', idKeys(st.gd, f));
    set(
      'conf',
      idKeys(st.conf, k => {
        const u = k.split('|');
        if (u.length !== 2) return k;
        const [x, y] = [f(u[0]), f(u[1])];
        return x < y ? x + '|' + y : y + '|' + x;
      })
    );
    return out || st;
  }
  // A content file read from the site (data.json, fish.json, a game file, curation.json) with every unit id it holds mapped
  // by f, in keys and in values and in the halves of a pair ("A|B"). A string is an id only when it is one whole, so nothing
  // else moves: the file itself comes back when it holds no id of the other form.
  function idsRead(v, f = idIn) {
    if (typeof v === 'string')
      return v.includes(':')
        ? v
            .split('|')
            .map(x => f(x))
            .join('|')
        : v;
    if (Array.isArray(v)) return idList(v, x => idsRead(x, f));
    if (!isObj(v)) return v;
    let w = null;
    Object.keys(v).forEach(k => {
      const x = idsRead(v[k], f);
      if (x !== v[k]) idPut((w = w || {...v}), k, x);
    });
    return idKeys(w || v, k => idsKey(k, f));
  }
  // A key of a content file: an id, a pair, or the stored name of a keyed slot (SUBJECTS content: lsrc/g:Nembrotha, a
  // look-alike line by the other genus's id), whose unit id after the slash moves with the rest, so the admin's published
  // edit still finds its line (rule A1: the curation is never changed automatically).
  const idsKey = (k, f) => {
    const j = typeof k === 'string' ? k.indexOf('/') : -1;
    return j > 0 && /^[A-Za-z.]+$/.test(k.slice(0, j)) ? k.slice(0, j + 1) + idsRead(k.slice(j + 1), f) : idsRead(k, f);
  };
  // A content file the sheet or the app reads (data.json, fish.json, seaslug.json, a game file, curation.json) in the form
  // each subject is kept in: a switched subject's own files, and its part of curation.json (SUBJECTS admin cur), in the
  // scheme's spelling; everything else in the old one (idIn), as idsRead gives it. The file itself comes back when no id
  // moves. file: its name in the repository. own: only the switched subjects' ids move (the app: its other files are in
  // the old form it holds); else the others are read through idIn too (the sheet).
  function idsOfFile(v, file, own) {
    const S = SUBJECTS.find(
      x => idSwitched(x.id) && file !== 'curation.json' && [...((x.pool || {}).files || []), (x.replayed || {}).file].includes(file)
    );
    // (a flat subject's file holds bare names, which no colon tells from the text around them: idsFlat)
    if (S) return S.flat ? idsFlatData(v, id => idKept(id, S.id)) : idsRead(v, id => idKept(id, S.id));
    let out = own ? v : idsRead(v);
    if (file === 'curation.json' && isObj(v)) {
      SUBJECTS.filter(x => idSwitched(x.id) && x.admin && x.admin.cur && isObj(v[x.admin.cur])).forEach(x => {
        const part = idsRead(v[x.admin.cur], id => idKept(id, x.id));
        if (part !== out[x.admin.cur]) idPut((out = out === v ? {...v} : out), x.admin.cur, part);
      });
      // the flat subject's part is the top level (SUBJECTS admin cur '')
      SUBJECTS.filter(x => idSwitched(x.id) && x.flat && x.admin && x.admin.cur === '').forEach(x => {
        out = idsFlatCur(out, id => idKept(id, x.id));
      });
    }
    return out;
  }
  // A flat subject's content file (the corals' data.json): its units' ids are bare names (SUBJECTS flat), so a unit is told
  // from the words around it by its being exactly one of the file's own names (names, a Set: the keys of gen and x.gen), never
  // by a colon. Every such string is mapped by f, in keys, in lists, in the halves of a pair "A|B": a genus's record key, the
  // keys of its ap, apsrc and lsrc maps, its look list, the course and cand maps, the compare lists, the key's leaves, the
  // extra groups. Not mapped: a name that is only a name, a photo's taxon (t), and the spelling and the glossary tables
  // (spell, terms). The file itself comes back when no name moves. tests/idswitchcoral.test.js lists every path a unit is met at.
  const FLAT_SKIP = ['t', 'spell', 'terms'];
  function idsFlat(v, names, f) {
    const one = s => (names.has(s) ? f(s) : s),
      str = s => (s.includes('|') && s.split('|').every(x => names.has(x)) ? s.split('|').map(f).join('|') : one(s));
    if (typeof v === 'string') return str(v);
    if (Array.isArray(v)) return idList(v, x => idsFlat(x, names, f));
    if (!isObj(v)) return v;
    let w = null;
    Object.keys(v).forEach(k => {
      if (FLAT_SKIP.includes(k)) return;
      const x = idsFlat(v[k], names, f);
      if (x !== v[k]) idPut((w = w || {...v}), k, x);
    });
    return idKeys(w || v, str);
  }
  // The unit names of a flat subject's data.json: its genera, the slate's (gen) and the extra ones (x.gen).
  const flatNames = d => new Set([...Object.keys((d && d.gen) || {}), ...Object.keys(((d && d.x) || {}).gen || {})]);
  // A flat subject's data.json with its units mapped by f (idsFlat) and each genus record carrying its name: the record's key
  // was its name, and the id's Key only spells it (code reads names from the content, never from an id), so a record with no
  // name of its own gets the key it had. The file itself comes back when nothing moves.
  function idsFlatData(v, f) {
    const out = idsFlat(v, flatNames(v), f);
    if (!isObj(v) || !isObj(out)) return out;
    // (a map's keys come back in the order they went in, so the nth record is the nth key's; a key already of the scheme names
    // nothing: a file read twice, or written in the scheme)
    const named = (G0, G1) => {
      if (!isObj(G0) || !isObj(G1)) return G1;
      const k0 = Object.keys(G0),
        k1 = Object.keys(G1);
      if (k0.length !== k1.length) return G1;
      let w = null;
      k1.forEach((k, i) => {
        if (isObj(G1[k]) && G1[k].name === undefined && !idParts(k0[i])) idPut((w = w || {...G1}), k, {...G1[k], name: k0[i]});
      });
      return w || G1;
    };
    const gen = named(v.gen, out.gen),
      xg = named((v.x || {}).gen, (out.x || {}).gen);
    if (gen === out.gen && xg === (out.x || {}).gen) return out;
    const res = {...out};
    if (gen !== out.gen) res.gen = gen;
    if (xg !== (out.x || {}).gen) res.x = {...out.x, gen: xg};
    return res;
  }
  // The units a flat subject's part of curation.json keys (at the top level, SUBJECTS admin cur ''), mapped by f: genera
  // {genus: record}, mont {"A|B": the look-alike pick}, and the content editor's edits, content {nodes: {genus: {slot: entry}},
  // pairs: {"A|B": entry}}, a keyed slot's name holding its unit after the slash (lsrc/Montipora). The one member that holds a
  // unit as a value is a genus's "Not this" transfers (genera[g].out {photo: 'cmp' | genus}, outOf); every other member is
  // keyed by a photo or a report (flag.genus is a name to show, never a unit). The very object when no key or value moves.
  function idsFlatCur(v, f) {
    if (!isObj(v)) return v;
    const pair = k => String(k).split('|').map(f).join('|'),
      slot = k => {
        const j = String(k).indexOf('/');
        return j > 0 && /^[A-Za-z.]+$/.test(k.slice(0, j)) ? k.slice(0, j + 1) + f(k.slice(j + 1)) : k;
      };
    let out = null;
    const set = (k, x) => {
      if (x !== v[k]) (out = out || {...v})[k] = x;
    };
    // A genus's "Not this" transfers (genera[g].out {photo: 'cmp' | the genus it goes to}) name their destination as a VALUE,
    // so they move with the keys, 'cmp' (the look-alike comparison images) staying: applyCuration finds the destination by
    // the app's unit (REE-256 step 6c, Codex review). Every other member of a genus record holds photos and views.
    const outOf = r => {
      if (!isObj(r) || !isObj(r.out)) return r;
      let o = null;
      Object.keys(r.out).forEach(p => {
        const t = r.out[p],
          x = typeof t === 'string' && t !== 'cmp' ? f(t) : t;
        if (x !== t) idPut((o = o || {...r.out}), p, x);
      });
      return o ? {...r, out: o} : r;
    };
    let genera = v.genera;
    if (isObj(genera)) {
      let ch = false;
      const inner = {};
      Object.keys(genera).forEach(g => {
        const r = outOf(genera[g]);
        if (r !== genera[g]) ch = true;
        idPut(inner, g, r);
      });
      genera = idKeys(ch ? inner : genera, f);
    }
    set('genera', genera);
    set('mont', idKeys(v.mont, pair));
    const c = v.content;
    if (isObj(c)) {
      let w = null;
      if (isObj(c.nodes)) {
        let ch = false;
        const inner = {};
        Object.keys(c.nodes).forEach(id => {
          const m = idKeys(c.nodes[id], slot);
          if (m !== c.nodes[id]) ch = true;
          idPut(inner, id, m);
        });
        const n = idKeys(ch ? inner : c.nodes, f);
        if (n !== c.nodes) (w = w || {...c}).nodes = n;
      }
      if (isObj(c.pairs)) {
        const p = idKeys(c.pairs, pair);
        if (p !== c.pairs) (w = w || {...c}).pairs = p;
      }
      if (w) set('content', w);
    }
    return out || v;
  }
  // An Answers tab row (the tab's columns; its Subject at LOG_SUBJ) of a switched subject with its units in the scheme's
  // spelling: the unit shown (2), the one answered (3), a duel's mode (5), the choices (11) and the units of Offered (28, its
  // JSON text), as idEntry reads an app's queue entry. Any other row, and a row with no old id, as it is.
  function idRowKept(r) {
    if (!Array.isArray(r)) return r;
    const sj = String(r[LOG_SUBJ] || '') || replaySubject();
    if (!idSwitched(sj)) return r;
    const f = id => idKept(id, sj);
    let of = null;
    try {
      of = typeof r[28] === 'string' && r[28] ? JSON.parse(r[28]) : null;
    } catch (e) {}
    const e = {g: String(r[2]), a: String(r[3]), m: String(r[5]), ch: String(r[11]), ...(Array.isArray(of) ? {of} : {})},
      o = idEntry(e, f);
    if (o === e) return r;
    const out = r.slice();
    out[2] = o.g;
    out[3] = o.a;
    out[5] = o.m;
    out[11] = o.ch;
    if (o.of !== e.of) out[28] = JSON.stringify(o.of);
    return out;
  }
  // ---- The device's ids moved once (rule W3; docs/reviews/2026-11-23-one-id-scheme.md §2.9; Pierre, 2026-12-01 13:48) ----
  // A subject switched to the id scheme (SUBJECTS renamed scheme) has its units spelt subject:rank:Key, so the ids a device
  // stores for it move ONCE, at the first start of the app that knows the switch (app.js unitsRenamed, sync.js storesIn),
  // as migrateRoutes moves the addresses: each store is moved through the subject's alias table (unitIn) and read back
  // moved, then the subject is marked in IDS_MOVED (a list of subject ids, on the device only) and the old form is never
  // read from the device again. A store is anything with get(k, d) and set(k, v), the app's store. The marker, and what
  // moves, never touch another subject's store.
  const IDS_MOVED = 'reefid-ids-moved';
  const idsMoved = (store, S) => {
    const L = store.get(IDS_MOVED, []);
    return Array.isArray(L) && L.includes(S.id);
  };
  // The stores of subject S's units the app reads, each [key, f]: f gives the store's value with its units moved to the
  // scheme, the very same object when none moves: the progress and the first-meeting cards (renameUnits), the custom
  // quiz's list, the surprise cards met (quiz.js WINKK: {unit: answer count when shown}, the earlier count kept when two
  // keys reach one unit), and the pending question's unit asked and choices (quiz.js PEND).
  const unitJobs = S => [
    ...['progress', 'intro'].map(k => [subjKey(S.id, k), o => renameUnits(S, o)]),
    [
      subjKey(S.id, 'custom'),
      c => (c && Array.isArray(c.g) && c.g.some(x => unitIn(S, x) !== x) ? {...c, g: c.g.map(x => unitIn(S, x))} : c)
    ],
    [subjKey(S.id, 'wink'), w => idKeys(w, x => unitIn(S, x), idMergeMin)],
    [
      subjDev(S.id, 'pending'),
      pq => {
        if (!pq || typeof pq !== 'object' || Array.isArray(pq)) return pq;
        // a record: the unit asked (t), the choices (c), the pair an Again or a Look-alike names (pr) and each Find the X
        // tile's unit (fd: [unit, photo]); its key is the game's page, a pair's duel holding the pair (quiz-duel|a|b)
        const one = x => (typeof x === 'string' ? unitIn(S, x) : x),
          key = k => k.split('|').map(one).join('|'),
          rec = v => ({
            ...v,
            ...(typeof v.t === 'string' ? {t: one(v.t)} : {}),
            ...(Array.isArray(v.c) ? {c: v.c.map(one)} : {}),
            ...(Array.isArray(v.pr) ? {pr: v.pr.map(one)} : {}),
            ...(Array.isArray(v.fd) ? {fd: v.fd.map(x => (Array.isArray(x) ? [one(x[0]), ...x.slice(1)] : x))} : {})
          }),
          moved = Object.fromEntries(
            Object.entries(pq).map(([k, v]) => [key(k), v && typeof v === 'object' && !Array.isArray(v) ? rec(v) : v])
          );
        return JSON.stringify(moved) === JSON.stringify(pq) ? pq : moved;
      }
    ]
  ];
  // Each job run on its store (a key the device lacks is skipped), written when write is set. Whether any store still holds,
  // or held, a unit to move (a failed write leaves it there, so the subject is not marked).
  function moveJobs(store, jobs, write) {
    let left = false;
    jobs.forEach(([k, f]) => {
      try {
        const o = store.get(k, null);
        if (o === null) return;
        const n = f(o);
        if (n === o) return;
        left = true;
        if (write) store.set(k, n);
      } catch (e) {
        left = true;
      }
    });
    return left;
  }
  // The whole move for every subject switched and not marked yet. K names the stores the sync keeps: log0 and anonq (the
  // answers queued signed out, and sent anonymously), acked (the answers kept for a restore), anonBase (the progress before
  // the first anonymous answer), account (the sign-in record: its queue, its merge baselines, the text of a send on its way
  // and the copy a light save's delta is against); the sheet's pooled statistics kept per subject are 'reefid-photo-stats-'
  // and its id. Done when every store is read back moved: then marked. Returns the subjects it marked.
  function idsMove(store, K) {
    const R = SUBJECTS.filter(S => S.renamed && S.renamed.scheme && !idsMoved(store, S));
    if (!R.length) return [];
    const ids = R.map(S => S.id),
      entry = a => {
        if (!a || typeof a !== 'object' || Array.isArray(a)) return a;
        const sj = ansSubject(a);
        return ids.includes(sj) ? renameLogEntry(subjectOf(sj), a) : a;
      },
      list = L => {
        if (!Array.isArray(L)) return L;
        const M = L.map(entry);
        return M.every((x, i) => x === L[i]) ? L : M;
      },
      // [time confirmed, answer as queued], in L (kept) and r (to send again)
      acked = o => {
        if (!o || typeof o !== 'object') return o;
        const rows = L => {
            if (!Array.isArray(L)) return L;
            const M = L.map(x => (Array.isArray(x) && x.length > 1 ? (a => (a === x[1] ? x : [x[0], a, ...x.slice(2)]))(entry(x[1])) : x));
            return M.every((x, i) => x === L[i]) ? L : M;
          },
          L = rows(o.L),
          r = rows(o.r);
        return L === o.L && r === o.r ? o : {...o, L, r};
      },
      account = me => {
        if (!me || typeof me !== 'object') return me;
        let out = null;
        const put = (k, v) => {
          if (v !== me[k]) (out = out || {...me})[k] = v;
        };
        put('log', list(me.log));
        R.forEach(S => {
          const [BK, PK] = S.base;
          if (me[BK] && typeof me[BK] === 'object') put(BK, renameUnits(S, me[BK]));
          if (typeof me[PK] === 'string') {
            try {
              const o = JSON.parse(me[PK]),
                n = renameUnits(S, o);
              if (n !== o) put(PK, JSON.stringify(n));
            } catch (e) {}
          }
        });
        if (me.sd && me.sd.d && typeof me.sd.d === 'object') {
          const d = idCopy(me.sd.d, (id, sid) => unitIn(subjectOf(sid), id), ids);
          if (d !== me.sd.d) put('sd', {...me.sd, d});
        }
        return out || me;
      },
      jobs = [
        [K.log0, list],
        [K.anonq, list],
        [K.acked, acked],
        [K.account, account],
        ...R.flatMap(S => [
          // (the subject's pooled statistics: under its own key, the corals' under the plain one, model.js PBASE and OWN_STATS)
          [S.stats ? 'reefid-photo-stats-' + S.id : 'reefid-photo-stats', st => idStats(st, id => unitIn(S, id))],
          ...(S.anonBase ? [[K.anonBase, o => renameUnits(S, o)]] : []),
          ...unitJobs(S)
        ])
      ];
    moveJobs(store, jobs, true);
    if (moveJobs(store, jobs, false)) return [];
    const done = store.get(IDS_MOVED, []);
    store.set(IDS_MOVED, [...new Set([...(Array.isArray(done) ? done : []), ...ids])]);
    return ids;
  }

  // ---- The content editor's edits (docs/ARCHITECTURE.md "The content editor's edits") ----
  // The built file (fish.json: the sources and the instance's layer, resolved at build) is the base; the edits sit in the
  // instance's curation, in the subject's part (SUBJECTS admin.cur: curation.json fish.content, the corals' content at the
  // top), as content {nodes: {node id: {slot: entry}}, pairs: {"a|b": entry}} (pairs: structure), each entry {v, was,
  // src, t, by}: v the value in force (null hides the slot), was the base when it was edited (null: the slot was empty),
  // src an optional source {t, u}, t when (ms), by who. Only the admin's draft and Publish write it (rule A1). A slot is
  // declared by the subject (SUBJECTS content); anything else is never applied and is listed by contentEntries as
  // orphaned, never dropped.
  const contentOf = (cur, S) => {
    const P = S && S.admin && S.admin.cur ? (cur || {})[S.admin.cur] : cur,
      c = P && P.content;
    return isObj(c) ? c : {};
  };
  // The admin's look-alike picks of subject S ({"a|b": {v, a, b, hide}}, curation.json mont: at the top for the corals,
  // under the subject's own key for the others: SUBJECTS admin.cur), {} with none: the Look-alikes deck reads them.
  const montOf = (cur, S) => {
    const P = S && S.admin && S.admin.cur ? (cur || {})[S.admin.cur] : cur;
    return (isObj(P) && isObj(P.mont) && P.mont) || {};
  };
  // A rank's records by id ({id: {rec, i, at}}: i its place in the list, or its key in a map; at the path of the list or
  // map), from its declaration D. D.at is a path (a.b: a field inside one) or a list of them, read in order: an id met
  // again in a later one is the first one's (the admin's coral data holds the x genera in gen too, the same records).
  const atPath = (R, at) =>
    String(at)
      .split('.')
      .reduce((o, k) => (isObj(o) ? o[k] : undefined), R);
  const contentRecs = (R, D) => {
    const out = new Map();
    (Array.isArray(D.at) ? D.at : [D.at]).forEach(at => {
      const L = atPath(R || {}, at);
      if (Array.isArray(L))
        L.forEach((r, i) => isObj(r) && r.id != null && !out.has(String(r.id)) && out.set(String(r.id), {rec: r, i, at}));
      else if (isObj(L)) Object.entries(L).forEach(([id, r]) => isObj(r) && !out.has(id) && out.set(id, {rec: r, i: id, at}));
    });
    return out;
  };
  // The list or map at path at of out (a copy of built file R, sharing what is not copied yet), copied from R's the first
  // time (each level of the path once: done, the paths copied), so a record can be put in it without touching R.
  function contentBox(out, R, at, done) {
    const P = String(at).split('.');
    let o = out,
      r = R;
    P.forEach((k, j) => {
      r = isObj(r) ? r[k] : undefined;
      const p = P.slice(0, j + 1).join('.');
      if (!done.has(p)) {
        o[k] = Array.isArray(r) ? r.slice() : {...(isObj(r) ? r : {})};
        done.add(p);
      }
      o = o[k];
    });
    return o;
  }
  // Every node a subject's slots reach in built file R: {id: {rank, rec, i, at}}.
  function contentNodes(S, R) {
    const out = new Map();
    Object.entries((S && S.content) || {}).forEach(([rank, D]) =>
      contentRecs(R, D).forEach((x, id) => !out.has(id) && out.set(id, {rank, ...x}))
    );
    return out;
  }
  // A slot's declaration at a rank by its stored name (cues, juv.note, look/f:Angelfishes), with the key of a keyed slot,
  // or null when the rank declares no such slot.
  function contentSlot(S, rank, name) {
    const L = ((((S && S.content) || {})[rank] || {}).slots || []).filter(Boolean),
      n = String(name),
      j = n.indexOf('/'),
      own = L.find(x => !x.rows && !x.map && x.k === n);
    if (own) return {sp: own, key: null};
    if (j < 1 || j === n.length - 1) return null;
    const sp = L.find(x => (x.rows || x.map) && x.k === n.slice(0, j));
    return sp ? {sp, key: n.slice(j + 1)} : null;
  }
  // A slot's types (SUBJECTS content slots t): text, one string; list, a list of strings replaced whole; srcs, a list of
  // sources [{t, u}] replaced whole, t its words and u its web address when it has one (the sea slugs' look-alike lines,
  // seaslug.json genera lsrc: the sources that name the pair, tools/seaslug_game.py genus_looks).
  const srcOk = x => isObj(x) && typeof x.t === 'string' && !!x.t.trim() && (x.u === undefined || typeof x.u === 'string');
  // A value of a slot's type, empty as null (an empty list or text is no value: the slot shows nothing).
  const contentVal = (sp, v) =>
    sp.t === 'list'
      ? Array.isArray(v) && v.length && v.every(x => typeof x === 'string')
        ? v
        : null
      : sp.t === 'srcs'
        ? Array.isArray(v) && v.length && v.every(srcOk)
          ? v
          : null
        : typeof v === 'string' && v.trim()
          ? v
          : null;
  // Whether v may stand in a slot: null (hidden), or a value of its type, every line with words in it.
  const contentOk = (sp, v) =>
    v === null ||
    (sp.t === 'list'
      ? Array.isArray(v) && !!v.length && v.every(x => typeof x === 'string' && !!x.trim())
      : sp.t === 'srcs'
        ? Array.isArray(v) && !!v.length && v.every(srcOk)
        : typeof v === 'string' && !!v.trim());
  // A slot's base value in record r (null: empty), or undefined when a keyed slot's key is not in the base (no such line).
  function contentBase(sp, r, key) {
    const f = sp.f || sp.k;
    if (sp.rows) {
      const x = (Array.isArray(r[f]) ? r[f] : []).find(y => Array.isArray(y) && y[0] === key);
      return x ? contentVal(sp, x[1]) : undefined;
    }
    if (sp.map) return isObj(r[f]) && Object.prototype.hasOwnProperty.call(r[f], key) ? contentVal(sp, r[f][key]) : undefined;
    return contentVal(
      sp,
      f.split('.').reduce((o, x) => (isObj(o) ? o[x] : undefined), r)
    );
  }
  // Writes v (null: hidden) into record r, a copy the caller owns. A keyed slot keeps its line and only changes its words
  // (blank when hidden): the line is the pair, and pairs are structure (treeGen look, treeReplayGen).
  function contentPut(sp, r, key, v) {
    const f = sp.f || sp.k,
      val = Array.isArray(v) ? v.slice() : v;
    // A list whose lines carry their sources' numbers (mby[f][i], the record's msrc indexes of line i: the fish's and the
    // sea slugs' ID marks): a line kept word for word keeps its numbers, a new or reworded one gets none (its source is the
    // edit's own, esrc), so no line shows a source it was not read from (rule C2).
    if (sp.t === 'list' && !sp.rows && !sp.map && isObj(r.mby) && Array.isArray(r.mby[f])) {
      const was = Array.isArray(r[f]) ? r[f] : [],
        by = r.mby[f];
      r.mby = {...r.mby, [f]: (Array.isArray(val) ? val : []).map(x => (was.indexOf(x) >= 0 ? by[was.indexOf(x)] || [] : []))};
    }
    if (sp.rows) r[f] = r[f].map(y => (Array.isArray(y) && y[0] === key ? [y[0], val == null ? '' : val, ...y.slice(2)] : y));
    // hidden, a line keeps its pair with no words: an empty text, or an empty list of sources (its readers map the list)
    else if (sp.map) r[f] = {...r[f], [key]: val == null ? (sp.t === 'srcs' ? [] : '') : val};
    else {
      const P = f.split('.'),
        last = P.pop();
      let o = r;
      P.forEach(x => (o = o[x] = isObj(o[x]) ? {...o[x]} : {}));
      // keep: a field every record holds and its readers read as such (a coral genus's crit, imr, sum): hidden, it stays,
      // empty ([] or ''), which reads as no value (contentVal) and shows nothing
      if (val == null && sp.keep) o[last] = sp.t === 'list' ? [] : '';
      else if (val == null) delete o[last];
      else o[last] = val;
    }
  }
  // An entry's state against the base value now: absorbed (the base now says what the editor wrote), fresh (the
  // base is the one he edited), else stale (the base changed since: the admin shows the three texts; players keep his).
  const contentState = (e, base) => (eq(base, e && e.v) ? 'absorbed' : eq(base, e && e.was) ? 'fresh' : 'stale');
  const contentSrc = s =>
    isObj(s) && typeof s.t === 'string' && s.t.trim() ? {t: s.t, ...(typeof s.u === 'string' && s.u ? {u: s.u} : {})} : null;
  // Every node entry of the subject's content C (contentOf) against built file R: {id (as stored), node (the id in force:
  // renamedId), slot, e, rank, sp, key, base, state}, state fresh, stale or absorbed when it applies, else orphan with why:
  // node (no node of that id), slot (not declared at its rank, or a line the base does not hold), value (not of its type),
  // shadow (an old id's entry for a slot its new id's own entry sets). Sorted by node id, then slot.
  function contentEntries(S, R, C) {
    const N = contentNodes(S, R),
      out = [],
      taken = new Set();
    const L = Object.entries(isObj(C && C.nodes) ? C.nodes : {})
      .flatMap(([id, m]) => Object.entries(isObj(m) ? m : {}).map(([slot, e]) => ({id, node: renamedId(S, id), slot, e})))
      // the circle slot is structure (structEntries), never a text slot
      .filter(x => !(x.slot === CIRCLE_SLOT && S && S.structure && S.structure.circle))
      // the new id's own entries first, so an old id's entry is the one shadowed
      .sort(
        (a, b) =>
          (a.id !== a.node) - (b.id !== b.node) ||
          (a.node < b.node ? -1 : a.node > b.node ? 1 : a.slot < b.slot ? -1 : a.slot > b.slot ? 1 : 0)
      );
    L.forEach(x => {
      const n = N.get(x.node),
        d = n && contentSlot(S, n.rank, x.slot),
        base = d ? contentBase(d.sp, n.rec, d.key) : undefined,
        why = !n
          ? 'node'
          : !d || base === undefined
            ? 'slot'
            : !isObj(x.e) || !contentOk(d.sp, x.e.v)
              ? 'value'
              : taken.has(x.node + '\n' + x.slot)
                ? 'shadow'
                : '';
      if (!why) taken.add(x.node + '\n' + x.slot);
      out.push({
        ...x,
        rank: n ? n.rank : '',
        sp: d ? d.sp : null,
        key: d ? d.key : null,
        base: base === undefined ? null : base,
        state: why ? 'orphan' : contentState(x.e, base),
        ...(why ? {why} : {})
      });
    });
    return out.sort((a, b) => (a.node < b.node ? -1 : a.node > b.node ? 1 : a.slot < b.slot ? -1 : a.slot > b.slot ? 1 : 0));
  }
  // Built file R with the edits of subject S in curation cur laid over it (the editor's text in force, a stale one
  // included, until he answers it): a new object sharing every record it does not change, R itself when nothing applies.
  // It reads v and src only (players get the curation without was, t and by: tools/curplay.py). An edited record carries
  // esrc {slot: {t, u}}, the sources given, shown with the slot. Called by the app before the units are made (app.js
  // treeBuild) and by the admin, to show what is in force.
  // The structure first (structApply: the circles and pairs, so the words of a pair added land on its line); the text slots
  // are then read against it (a pair withdrawn: its words' slot is orphaned, kept and not applied).
  // The species' own lists of common names (treeCnApply) go over the rest, on every path this function takes.
  function contentApply(S, R, cur) {
    R = structApply(S, R, cur);
    return treeCnApply(S, contentText(S, R, cur), cur);
  }
  // The text slots' edits over built file R (contentApply, the structure already in R).
  function contentText(S, R, cur) {
    const Cm = contentOf(cur, S);
    if (!isObj(Cm.nodes) || !Object.keys(Cm.nodes).length) return R; // nothing edited: no node index to build
    const L = contentEntries(S, R, Cm).filter(x => x.state !== 'orphan');
    if (!L.length) return R;
    const N = contentNodes(S, R),
      out = {...R},
      done = new Set(),
      recs = new Map();
    L.forEach(x => {
      const n = N.get(x.node),
        at = S.content[n.rank].at;
      let r = recs.get(x.node);
      if (!r) {
        r = JSON.parse(JSON.stringify(n.rec));
        recs.set(x.node, r);
        // in its list or map, and in any other of its rank's that holds the same record (the admin's merged coral gen)
        (Array.isArray(at) ? at : [at]).forEach(a => {
          if (a === n.at || (atPath(R, a) || {})[n.i] === n.rec) contentBox(out, R, a, done)[n.i] = r;
        });
      }
      contentPut(x.sp, r, x.key, x.e.v);
      const s = contentSrc(x.e.src);
      if (s) r.esrc = {...(r.esrc || {}), [x.slot]: s};
      // A keyed slot whose lines carry their sources in a map of texts beside them (SUBJECTS content slots cite: the
      // corals' tell-apart lines, data.json apsrc): the edit's source joins the line's own, so whatever reads the line
      // with its sources shows it (rule C2), as the fish's apart lines carry it (app.js treeBuild apsrc).
      if (s && x.sp.cite && x.key != null && x.e.v != null) {
        const was = isObj(r[x.sp.cite]) ? r[x.sp.cite] : {},
          own = typeof was[x.key] === 'string' ? was[x.key] : '';
        r[x.sp.cite] = {...was, [x.key]: [own, s.t].filter(Boolean).join('; ')};
      }
    });
    return out;
  }

  // ---- The structure: circles and look-alike pairs ----
  // Stored in the same content map (contentOf): a node's circle slot {v: a circle of SUBJECTS structure circle of, or null
  // for in no circle, was, src, t, by} and pairs {"a|b": {v: 1 or null, was, src, t, by}}, a and b two node ids in
  // code-point order. Read under the ids as stored (an old id is not read through SUBJECTS renamed: the editor writes the
  // ids in force), so tools/fish_inforce.py reads them as this does.
  const CIRCLE_SLOT = 'circle';
  // Every structure entry of content map C against built file R: {circles: [{id, e, base, state}], pairs: [{key, a, b,
  // e, base, state}]}, state fresh, stale or absorbed (contentState) when it applies, else orphan with why: node (no node
  // of that id at the rank: an editor moves or removes a node of the base, never brings one in), value (not a declared
  // circle or null; a pair's not 1 or null), key (a pair key not two ids in code-point order). base: the record's circle
  // (null: none), a pair's 1 when either side's rows hold the other, else null. In id or key order.
  function structEntries(S, R, C) {
    const D = (S && S.structure) || {},
      at = rank => (S.content && S.content[rank] ? contentRecs(R, S.content[rank]) : new Map()),
      st = (e, base, why) => (why ? {state: 'orphan', why} : {state: contentState(e, base)}),
      out = {circles: [], pairs: []};
    if (D.circle) {
      const N = at(D.circle.rank);
      Object.keys(isObj(C && C.nodes) ? C.nodes : {})
        .sort()
        .forEach(id => {
          const m = C.nodes[id];
          if (!isObj(m) || !(CIRCLE_SLOT in m)) return;
          const e = m[CIRCLE_SLOT],
            n = N.get(id),
            base = n && n.rec.circle != null ? n.rec.circle : null,
            why = !n ? 'node' : !isObj(e) || !(e.v === null || D.circle.of.includes(e.v)) ? 'value' : '';
          out.circles.push({id, e, base, ...st(e, base, why)});
        });
    }
    if (D.pairs) {
      const N = at(D.pairs.rank),
        f = D.pairs.slot,
        has = (r, o) => (Array.isArray(r[f]) ? r[f] : []).some(y => pairIdOf(y) === o);
      Object.keys(isObj(C && C.pairs) ? C.pairs : {})
        .sort()
        .forEach(key => {
          const e = C.pairs[key],
            p = key.split('|'),
            [a, b] = p,
            x = N.get(a),
            y = N.get(b),
            base = x && y && (has(x.rec, b) || has(y.rec, a)) ? 1 : null,
            why =
              p.length !== 2 || !a || !b || !(a < b) ? 'key' : !x || !y ? 'node' : !isObj(e) || !(e.v === 1 || e.v === null) ? 'value' : '';
          out.pairs.push({key, a, b, e, base, ...st(e, base, why)});
        });
      // The subject's own guard (SUBJECTS structure pairs hold: the corals' ★ rule, starHold): the changes it refuses among
      // those that apply are never applied, orphaned with why hold, so the apply, the stamp, the admin and the sheet agree.
      if (typeof D.pairs.hold === 'function') {
        const H = D.pairs.hold(
          R,
          out.pairs.filter(x => x.state !== 'orphan' && x.e.v !== x.base).map(x => ({key: x.key, a: x.a, b: x.b, v: x.e.v}))
        );
        if (H && H.size)
          out.pairs = out.pairs.map(x =>
            H.has(x.key) ? {key: x.key, a: x.a, b: x.b, e: x.e, base: x.base, state: 'orphan', why: 'hold'} : x
          );
      }
    }
    return out;
  }
  // A look-alike row's other node id: a row [id, words] (fish.json look) or the id itself (data.json look: genus names).
  const pairIdOf = y => (Array.isArray(y) ? (y[0] == null ? '' : String(y[0])) : typeof y === 'string' ? y : '');
  // Whether content map Cm holds any structure entry (a circle slot, a pair).
  const structHas = Cm =>
    Object.values(isObj(Cm && Cm.nodes) ? Cm.nodes : {}).some(m => isObj(m) && CIRCLE_SLOT in m) ||
    (isObj(Cm && Cm.pairs) && Object.keys(Cm.pairs).length > 0);
  // Built file R with the structure in force (the editor's value, a stale one included, until he answers it): the
  // entries that apply and change the base, handed to the subject's own SUBJECTS structure apply ({circle: Map id → v,
  // pairs: [{a, b, v, src}]}); R itself when none does or the subject declares no structure.
  function structApply(S, R, cur) {
    const D = S && S.structure;
    if (!D || typeof D.apply !== 'function') return R;
    const Cm = contentOf(cur, S);
    if (!structHas(Cm)) return R;
    const E = structEntries(S, R, Cm),
      live = x => x.state !== 'orphan' && x.e.v !== x.base,
      circle = new Map(E.circles.filter(live).map(x => [x.id, x.e.v])),
      pairs = E.pairs.filter(live).map(x => {
        const s = contentSrc(x.e.src);
        return {a: x.a, b: x.b, v: x.e.v, ...(s ? {src: s} : {})};
      });
    return circle.size || pairs.length ? D.apply(R, {circle, pairs}) : R;
  }
  // The structure of built file R in a canonical text: every node of the circle rank with its circle (null: none), every
  // pair of the pair rank (either side's rows; a|b in code-point order), sorted.
  function structCanon(S, R) {
    const D = (S && S.structure) || {},
      c = [],
      p = new Set();
    if (D.circle) contentRecs(R, S.content[D.circle.rank]).forEach((x, id) => c.push([id, x.rec.circle != null ? x.rec.circle : null]));
    if (D.pairs)
      contentRecs(R, S.content[D.pairs.rank]).forEach((x, id) =>
        (Array.isArray(x.rec[D.pairs.slot]) ? x.rec[D.pairs.slot] : []).forEach(y => {
          const o = pairIdOf(y);
          if (o && o !== id) p.add(id < o ? id + '|' + o : o + '|' + id);
        })
      );
    c.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    return JSON.stringify({c, p: [...p].sort()});
  }
  // The structure stamp: '' while the structure in force is the base's (no
  // structure edit, or none that changes anything: nothing to replay, so a device or a saved copy that never held one
  // agrees), else a short hash of the canonical structure in force (structCanon). Computed the same way by the app (its
  // players' copy of the curation), the admin and the sheet (curation.json on main); never stored in curation.json. When
  // the stamp a player's progress was replayed with differs from the sheet's, the sheet replays their log.
  function structStamp(S, R, cur) {
    const A = structApply(S, R, cur);
    if (A === R) return '';
    const a = structCanon(S, A);
    return a === structCanon(S, R) ? '' : hash53(a);
  }
  // The structure entries as stored, hashed ('' for none): the sheet's cache key for its replay units (Code.gs subjSt_),
  // so it reads fish.json again only when they change; never the stamp itself (a base rebuilt can change the stamp).
  function structFp(S, cur) {
    if (!(S && S.structure)) return '';
    const Cm = contentOf(cur, S),
      v = e => (isObj(e) ? (e.v === undefined ? '~' : e.v) : '~'),
      c = Object.keys(isObj(Cm.nodes) ? Cm.nodes : {})
        .sort()
        .filter(id => isObj(Cm.nodes[id]) && CIRCLE_SLOT in Cm.nodes[id])
        .map(id => [id, v(Cm.nodes[id][CIRCLE_SLOT])]),
      p = Object.keys(isObj(Cm.pairs) ? Cm.pairs : {})
        .sort()
        .map(k => [k, v(Cm.pairs[k])]);
    return c.length || p.length ? hash53(JSON.stringify({c, p})) : '';
  }
  // The content map as published (admin.js output, fishOut): node ids, slots and pair keys sorted, each entry's keys in the
  // format's order (v, was, src, t, by, then any other), empty maps left out; {} when nothing is left. The draft keeps its
  // empty maps (a restored slot leaves {}), so a merge never drops what another device published meanwhile (merge3).
  function contentOut(C) {
    const K = ['v', 'was', 'src', 't', 'by'],
      ent = e =>
        isObj(e)
          ? Object.fromEntries(
              [
                ...K.filter(k => k in e),
                ...Object.keys(e)
                  .filter(k => !K.includes(k))
                  .sort()
              ].map(k => [k, e[k]])
            )
          : e,
      sortMap = (m, f) => {
        const o = {};
        Object.keys(isObj(m) ? m : {})
          .sort()
          .forEach(k => {
            const v = f(m[k]);
            if (v != null && !(isObj(v) && !Object.keys(v).length)) o[k] = v;
          });
        return o;
      },
      out = {};
    Object.keys(isObj(C) ? C : {})
      .sort()
      .forEach(k => {
        const v = k === 'nodes' ? sortMap(C.nodes, m => sortMap(m, ent)) : k === 'pairs' ? sortMap(C.pairs, ent) : C[k];
        if (v != null && !(isObj(v) && !Object.keys(v).length)) out[k] = v;
      });
    return out;
  }
  // One edit, as the admin's draft writes it (one Save, one Undo step): content map C with node id's slot set to v (null:
  // hidden) over the base value now (was), with its source src when given and the time t; a value equal to the base
  // removes the entry (contentDrop: nothing of his to keep). A new map: the draft's maps are never changed in place.
  function contentSet(C, id, slot, v, base, src, t) {
    if (eq(v, base)) return contentDrop(C, id, slot);
    const s = contentSrc(src),
      c = isObj(C) ? C : {},
      nodes = isObj(c.nodes) ? c.nodes : {};
    return {
      ...c,
      nodes: {
        ...nodes,
        [id]: {...(isObj(nodes[id]) ? nodes[id] : {}), [slot]: {v, was: base == null ? null : base, ...(s ? {src: s} : {}), t}}
      }
    };
  }
  // The slot's entry removed (↺ Restore, Take the new): the base shows again. Its node's map stays, {} when emptied, and so
  // does nodes: a key gone would make the next merge drop what another device published in it meanwhile (merge3).
  function contentDrop(C, id, slot) {
    const c = isObj(C) ? C : {},
      nodes = isObj(c.nodes) ? c.nodes : {},
      m = {...(isObj(nodes[id]) ? nodes[id] : {})};
    delete m[slot];
    return {...c, nodes: {...nodes, [id]: m}};
  }
  // A pair's key: the two node ids in code-point order joined by |, as structEntries reads it.
  const contentPairKey = (a, b) => {
    const x = String(a),
      y = String(b);
    return x < y ? x + '|' + y : y + '|' + x;
  };
  // One pair edit, as the admin's draft writes it (one click, one Undo step): content map C with pair key k declared (v
  // 1) or withdrawn (v null) over the base now (1 when the base declares it, else null), with its source src when given
  // (asked when a pair is added, never required) and the time t; a value equal to the base removes the entry
  // (contentPairDrop). A new map.
  function contentPairSet(C, k, v, base, src, t) {
    if (eq(v, base)) return contentPairDrop(C, k);
    const s = contentSrc(src),
      c = isObj(C) ? C : {},
      pairs = isObj(c.pairs) ? c.pairs : {};
    return {...c, pairs: {...pairs, [k]: {v, was: base == null ? null : base, ...(s ? {src: s} : {}), t}}};
  }
  // The pair's entry removed (↺ Restore): the base's pair again. The pairs map stays, {} when emptied, for the merge, as a
  // node's map does (contentDrop).
  function contentPairDrop(C, k) {
    const c = isObj(C) ? C : {},
      pairs = {...(isObj(c.pairs) ? c.pairs : {})};
    delete pairs[k];
    return {...c, pairs};
  }
  // The fish sheets (docs/reviews/2026-11-05-fish-sheets-study.md, option B) read from fish.json alone: fam, gen and sp
  // by id (the species of the families only, none left out of the game), spOf (a species by its id or its sheet id
  // s:<name>) and order, the families in the key's order (its group numbers, then the file's order; no group last).
  // go(id): the sheet a family, genus or species id opens: a genus with one species opens that species' sheet; the only
  // genus of its family has no page of its own (the family sheet lists its species); any other genus opens its short
  // page. null for an id it does not know.
  function treeSheets(F) {
    const fam = {},
      gen = {},
      sp = {},
      byName = {},
      bySci = {},
      sub = idSubjectOf(F);
    ((F && F.families) || []).forEach(f => (fam[f.id] = f));
    ((F && F.genera) || []).forEach(g => (gen[g.id] = g));
    ((F && F.species) || []).forEach(s => {
      if (!s.family || !fam[s.family]) return;
      sp[s.id] = s;
      byName[s.name] = s;
      // a species by its scientific name's unit, in the spelling of the file's ids and in the one before the scheme (a link
      // or an address written before a subject switched)
      bySci[spUnitId('sci', s.id, sub)] = s;
      bySci[spUnitId('sci', s.id)] = s;
      // and by its common name's unit (fish:species:s091, in the spelling of the file's ids; s:s091 is read by its sheet id below)
      bySci[spUnitId('cn', s.id, sub)] = s;
    });
    const order = Object.values(fam)
      .map((f, i) => [f, i])
      .sort((a, b) => (a[0].group || 99) - (b[0].group || 99) || a[1] - b[1])
      .map(x => x[0].id);
    // a species by its id (s091), its sheet id (s:<name>) or its unit (s:s091, sci:s091: treeSpUnits)
    const spOf = id => {
      const x = String(id).startsWith('s:') ? String(id).slice(2) : null;
      return sp[id] || bySci[id] || (x !== null ? sp[x] || byName[x] || bySci[x] || null : null);
    };
    const go = id => {
      if (fam[id]) return id;
      const s = spOf(id);
      if (s) return 's:' + s.name;
      const g = gen[id];
      if (!g || !fam[g.family]) return null;
      const L = (g.species || []).filter(x => sp[x]);
      if (L.length === 1) return 's:' + sp[L[0]].name;
      return fam[g.family].genera.length === 1 ? g.family : id;
    };
    return {fam, gen, sp, order, spOf, go};
  }
  // An object keyed by units (a progress record, the first-meeting cards) with its old ids under the new ones, the
  // mix-up and offer maps inside each record too (conf, off, and a Find the X's share of them, fc, fo). Both present (an
  // old app saved again after the rename): the record with more answers stays (a count map adds up). The object itself
  // when nothing is renamed.
  const COUNTS = ['conf', 'off', 'fc', 'fo'];
  // A unit id of subject S in the id its stores and its log hold now: an old entry renamed to its unit (renamedId), then the
  // scheme's spelling when S is switched to it (SUBJECTS renamed scheme: idUp, the subject's alias table). Anything else,
  // and every id of a subject that renames nothing, as it is.
  // scheme: false is the device's stores once its ids are moved: for a subject switched to the scheme nothing is read in an
  // old form again, the entry table's (t01 → f:Damselfishes: the fish's) included, whose answer is an old id too (rule W3,
  // SUBJECTS renamed scheme); what the sheet sends is read in the scheme whatever the device did. A subject not switched
  // reads its entry table, as it did.
  function unitIn(S, id, sp, scheme = true) {
    const sw = !!(S && S.renamed && S.renamed.scheme);
    if (sw && !scheme) return id;
    const j = renamedId(S, id, sp);
    return sw ? idUp(j, S.id) : j;
  }
  function renameUnits(S, o, scheme = true) {
    const R = S && S.renamed;
    const moved = k => unitIn(S, k, undefined, scheme) !== k,
      old = m => isObj(m) && Object.keys(m).some(moved);
    if (!R || !isObj(o) || !Object.keys(o).some(k => moved(k) || (isObj(o[k]) && COUNTS.some(f => old(o[k][f]))))) return o;
    const n = x => (isObj(x) ? (Number(x.ok) || 0) + (Number(x.ko) || 0) : -1),
      counts = m => {
        if (!isObj(m) || !Object.keys(m).some(moved)) return m;
        const c = {};
        Object.entries(m).forEach(([k, v]) => {
          const j = unitIn(S, k, undefined, scheme);
          c[j] = typeof v === 'number' && typeof c[j] === 'number' ? c[j] + v : c[j] === undefined ? v : c[j];
        });
        return c;
      },
      inner = v => {
        if (!isObj(v)) return v;
        const w = {...v};
        COUNTS.forEach(k => w[k] !== undefined && (w[k] = counts(w[k])));
        return w;
      },
      out = {};
    Object.keys(o).forEach(k => {
      if (moved(k)) return;
      out[k] = inner(o[k]);
    });
    Object.keys(o).forEach(k => {
      if (!moved(k)) return;
      const j = unitIn(S, k, undefined, scheme),
        v = inner(o[k]);
      if (!(j in out) || n(v) > n(out[j])) out[j] = v;
    });
    return out;
  }
  // One answer-log entry (the app's queue, a sheet row read back) with the subject's old unit ids renamed, the same map for
  // the whole row so it keeps what happened: an old id is the family of the photo shown when it was the unit shown (a
  // right answer stays right, the unit shown stays among the choices), else the family that took the entry over. g, a,
  // ch (ids joined by spaces), m (a duel's mode: quiz-duel|A|B), tn and ta (the names at that rank). The entry itself
  // when nothing is renamed.
  function renameLogEntry(S, a) {
    const R = S && S.renamed;
    if (!R || !a) return a;
    const one = x => (x === a.g ? unitIn(S, x, a.sp) : unitIn(S, x));
    // what the question offered (of: [role, unit, what] items, a typed answer's class 'r' apart), a subject in the scheme's
    // units only: an old entry is renamed in no Offered
    const ofIn =
      R.scheme && Array.isArray(a.of)
        ? a.of.map(it =>
            Array.isArray(it) && it[0] !== 'r' && typeof it[1] === 'string' && unitIn(S, it[1]) !== it[1]
              ? [it[0], unitIn(S, it[1]), ...it.slice(2)]
              : it
          )
        : null;
    const touched =
      [a.g, a.a, ...String(a.ch || '').split(' '), ...String(a.m || '').split('|')].some(
        x => typeof x === 'string' && unitIn(S, x) !== x
      ) ||
      (ofIn && ofIn.some((it, i) => it !== a.of[i]));
    if (!touched) return a;
    const out = {...a};
    if (ofIn) out.of = ofIn;
    if (a.g) out.g = one(a.g);
    if (a.a) out.a = one(a.a);
    if (a.ch) out.ch = String(a.ch).split(' ').map(one).join(' ');
    if (a.m) out.m = String(a.m).split('|').map(one).join('|');
    // (the names at that rank: only an old entry's, a renamed one's, by the family it went to in the entry table's own spelling
    // (renamedId: f:Damselfishes), which the scheme's spelling follows; the scheme's spelling changes no name)
    if (R.ids && R.ids[a.g]) out.tn = (R.names || {})[renamedId(S, a.g, a.sp)] || a.tn;
    if (R.ids && R.ids[a.a]) out.ta = (R.names || {})[renamedId(S, a.a, a.a === a.g ? a.sp : undefined)] || a.ta;
    return out;
  }

  // A player's saved data (the sheet's Data, Code.gs save), with the keys of the subjects after the first (fish:
  // reefid-sync-fish-*) that the saved copy holds and the incoming one lacks kept from the saved copy: an app from before
  // that subject saves its whole record without them, and replacing the record would erase that progress, which no
  // answer log can rebuild. saved, data: {key: value}; returns the data to save.
  function keepSubjectKeys(saved, data) {
    const out = {...(data || {})},
      pre = SUBJECTS.slice(1).map(S => KEYS.SYNC + S.id + '-');
    Object.keys(saved || {}).forEach(k => {
      if (!(k in out) && pre.some(x => k.startsWith(x))) out[k] = saved[k];
    });
    return out;
  }

  // The draft is never published as a whole copy: it is merged, key by key, onto the latest published curation.
  // merge3(base, mine, theirs): base = the published curation this draft started from; a key I changed since base
  // keeps my value, every other key takes the published one (so choices published from another browser or device
  // are never lost). Objects merge key by key; lists and plain values are single choices. Same choice on both sides = conflict, mine wins.
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o),
    eq = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
  // conf (optional): collects the paths where both sides changed the same choice differently, so Publish can say which
  // published choices this draft replaced (the rule stays the same: mine wins).
  // The maps whose values are single choices though objects: the content editor's entries ({v, was, src, t, by}, written
  // whole at each Save: contentSet), a node's under content nodes <id> and the pairs under content pairs. Merged key by
  // key, a hide on one device (v null, read as no change from a slot never edited) and a rewording on another would mix
  // into one entry; whole, they conflict and mine wins.
  const wholeAt = p =>
    (p.length >= 3 && p[p.length - 3] === 'content' && p[p.length - 2] === 'nodes') ||
    (p.length >= 2 && p[p.length - 2] === 'content' && p[p.length - 1] === 'pairs');
  function merge3(base, mine, theirs, conf, path = []) {
    const b = isObj(base) ? base : {},
      m = isObj(mine) ? mine : {},
      t = isObj(theirs) ? theirs : {},
      whole = wholeAt(path),
      out = {};
    new Set([...Object.keys(b), ...Object.keys(m), ...Object.keys(t)]).forEach(k => {
      const both = isObj(m[k]) && isObj(t[k]) && !whole;
      if (conf && !both && !eq(m[k], b[k]) && !eq(t[k], b[k]) && !eq(m[k], t[k])) conf.push([...path, k]);
      const v = eq(m[k], b[k]) ? t[k] : eq(t[k], b[k]) ? m[k] : both ? merge3(b[k], m[k], t[k], conf, [...path, k]) : m[k];
      // A copy, never a shared object: setQ & co. edit DRAFT's maps in place, and a map shared with SAVED would change
      // both, hiding the edit from Publish.
      if (v !== undefined && !(isObj(v) && !Object.keys(v).length && k !== 'genera'))
        out[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
    });
    return out;
  }
  // An old draft saved before drafts kept their base: add what it has on top of the published curation, never remove.
  function mergeOld(mine, theirs) {
    const m = isObj(mine) ? mine : {},
      t = isObj(theirs) ? theirs : {},
      out = {...t};
    Object.keys(m).forEach(k => {
      out[k] = isObj(m[k]) && isObj(t[k]) ? mergeOld(m[k], t[k]) : m[k] === undefined ? t[k] : m[k];
    });
    return out;
  }

  // Two admin tabs in one browser: each keeps its draft in memory and writes all of it to localStorage on every click, so
  // without a merge the last tab clicked would erase the other tab's clicks. When another tab writes its draft, this tab
  // merges it onto its own: shared = the draft both tabs last agreed on (what this tab last wrote or took),
  // mine = this tab's draft, other = the one just written. Returns the merged draft and whether this tab must write it back
  // (it holds clicks the other tab lacks). Compared without key order, so two tabs never bounce the same draft back and forth.
  const canon = o =>
    JSON.stringify(o, (k, v) =>
      isObj(v)
        ? Object.keys(v)
            .sort()
            .reduce((a, x) => ((a[x] = v[x]), a), {})
        : v
    );
  function mergeTabs(shared, mine, other) {
    const draft = merge3(shared, mine, other);
    draft.genera = draft.genera || {};
    return {draft, share: canon(draft) !== canon(other), changed: canon(draft) !== canon(mine)};
  }

  // The ultimate exam on the level record (score.js ultPct; docs/decisions/2026-12-03-ultimate-exam-core.md), in a merge of
  // two devices or two accounts: o, the merged record; x and y, the two sides. um, the time it was passed: the larger, so
  // a pass is never lost; ux, the exam under way: the one with the later time (ts), whichever side answered more.
  function ultKeep(o, x, y) {
    const um = Math.max(Number(x.um) || 0, Number(y.um) || 0),
      ux = [x.ux, y.ux].filter(isObj).sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0))[0];
    if (um) o.um = um;
    else delete o.um;
    if (ux) o.ux = JSON.parse(JSON.stringify(ux));
    else delete o.ux;
  }
  // Two devices on one account (app.js mergeSaved): three-way merge of the per-genus progress. B = the record as last
  // sent or received, P = this device, R = the record just pulled. Counts add up (R + P - B), so neither side's answers
  // are lost or counted twice; the latest local state wins for the per-genus model when this device answered since B.
  function mergeProgress(B, P, R) {
    const Z = {ok: 0, ko: 0, streak: 0},
      out0 = {};
    B = B || {};
    P = P || {};
    R = R || {};
    new Set([...Object.keys(R), ...Object.keys(P)]).forEach(g => {
      const b = B[g] || Z,
        l = P[g] || Z,
        r = R[g] || Z,
        out = {...r};
      out.ok = Math.max(0, (r.ok || 0) + (l.ok || 0) - (b.ok || 0));
      out.ko = Math.max(0, (r.ko || 0) + (l.ko || 0) - (b.ko || 0));
      // Typed questions (ty, faOf): added up like the counts.
      const ty = Math.max(0, (r.ty || 0) + (l.ty || 0) - (b.ty || 0));
      if (ty) out.ty = ty;
      else delete out.ty;
      // A record recalculated here for the photo memory (pm, memRecalc) with no answer of its own counts as this device's
      // model only while the other side has not moved since B: answers saved from another device win over a mere
      // recalculation (an old copy reopened must not undo a passed exam), and the recalculation is applied to them after
      // the merge (model.js memRecalcAll).
      // The same for a record this device adopted from the sheet's full replay (rv, the rules version: sync.js
      // replayAdopt): it replaces the copy of the same answers, unless the other side has answered since.
      const moved = x => (x.ok || 0) + (x.ko || 0) !== (b.ok || 0) + (b.ko || 0) || (x.h || '') !== (b.h || ''),
        mine = moved(l) || (((l.pm || 0) !== (b.pm || 0) || (l.rv || 0) !== (b.rv || 0)) && !moved(r));
      out.streak = mine ? l.streak || 0 : r.streak || 0;
      if (mine && l.h) out.h = l.h;
      if (mine)
        // vr: the Elo step's volatility (app.js abilityStep), part of the model the device that played updated; lt: the
        // global level at the genus's last own step (levelMove), which goes with its th.
        // dp, ds: the domain-score bar's posterior and bar (domStep), the model of that device's answers like pg.
        // vl: the variant groups the log left (replayedOf), cleared by that device's right answers (model.js varRight).
        // bx: a species' box (replayProgress bxStep), the log's, with that device's answers on top.
        ['lv', 'run', 'L', 'pg', 'dp', 'ds', 'pm', 'rv', 'th', 'lt', 'vr', 'ro', 'ex', 'mx', 'vl', 'bx'].forEach(k => {
          if (l[k] !== undefined) out[k] = l[k];
          else delete out[k];
        });
      // The variant groups left (vl), less every group either device has cleared since B: one B has,
      // missing from a side that holds the same replay (its rv, B's), which only a right answer there takes away (model.js
      // varRight). A group stays left only while neither device has answered it right, as the log will say.
      const cleared = x =>
          Array.isArray(b.vl) && (x.rv || 0) === (b.rv || 0) ? b.vl.filter(g => !(Array.isArray(x.vl) ? x.vl : []).includes(g)) : [],
        cut = [...cleared(l), ...cleared(r)];
      if (Array.isArray(out.vl) && cut.length) {
        out.vl = out.vl.filter(g => !cut.includes(g));
        if (!out.vl.length) delete out.vl;
      }
      // Times for the comeback after a break (model.js): the latest answer (at) and the latest day answered right (dl) of
      // either device; days answered right (dd) the larger count (two devices on different days count one less: safe side).
      ['at', 'dl', 'dd'].forEach(k => {
        const v = Math.max(Number(l[k]) || 0, Number(r[k]) || 0);
        if (v) out[k] = v;
        else delete out[k];
      });
      if (l.cor || r.cor) out.cor = 1;
      if (l.du || r.du) out.du = 1;
      ultKeep(out, l, r);
      // Mix-ups (conf: genus answered instead) and offers (off: genus offered as a wrong choice) add up across devices, and
      // so do the global level's answer times (rt, rtWeight: how many timed answers took each tenth of a second) and a
      // Find the X's share of the mix-ups and offers (fc, fo: core.js faOf takes them out of the false-alarm rate).
      ['conf', 'off', 'fc', 'fo', 'rt', 'tyk'].forEach(f => {
        const c = {...(r[f] || {})};
        Object.keys(l[f] || {}).forEach(k => {
          const v = (c[k] || 0) + l[f][k] - ((b[f] || {})[k] || 0);
          if (v > 0) c[k] = v;
          else delete c[k];
        });
        if (Object.keys(c).length) out[f] = c;
        else delete out[f];
      });
      // Photos seen [shown, right]: added up like the mix-ups, so two devices never lose or double-count a photo.
      const ps = {...(r.ps || {})};
      Object.keys(l.ps || {}).forEach(f => {
        const x = ps[f] || [0, 0],
          y = l.ps[f],
          z = (b.ps || {})[f] || [0, 0];
        ps[f] = [0, 1].map(i => Math.max(0, x[i] + y[i] - z[i]));
      });
      if (Object.keys(ps).length) out.ps = ps;
      else delete out.ps;
      if (out.ok + out.ko || out.h) out0[g] = out;
    });
    return out0;
  }

  // Two accounts of one person merged in the admin (user management): A = the name that goes away, B = the
  // name kept, both as saved by the app (progData: localStorage key -> string). Their answers are different answers, so
  // counts add up (ok, ko, mix-ups, offers, photos seen), milestones are kept if either has them, and the per-genus model
  // (ability th, knowledge L, recent results h...) comes from whichever account answered that genus more. Settings are
  // B's; bonus genera unlocked or on (bon) on either stay so. Returns B's data with the merged progress.
  // Each subject's progress and quiz settings are merged on their own (SUBJECTS: reefid-sync-<id>-progress, -quiz): a
  // subject neither account played stays out of the result; its opt-in sets (optin) on either stay on.
  function mergeUsers(A, B) {
    A = A || {};
    B = B || {};
    const J = (d, k) => {
      try {
        return JSON.parse(d[k] || 'null');
      } catch (e) {
        return null;
      }
    };
    const out = {...A, ...B};
    SUBJECTS.forEach((S, i) => {
      // The subject's first-launch record: the union of both accounts' histories (startUnion), so the
      // replay after the merge applies each account's answers' priors at their times.
      const sk = startKey(S.id),
        sa = J(A, sk),
        sb = J(B, sk);
      if (sa || sb) out[sk] = JSON.stringify(startUnion(sa, sb));
      const pk = subjKey(S.id, 'progress'),
        qk = subjKey(S.id, 'quiz');
      if (!i || pk in A || pk in B) out[pk] = JSON.stringify(mergeUserP(J(A, pk) || {}, J(B, pk) || {}));
      // The surprise cards met on either account: met once, never shown again.
      const wk = subjKey(S.id, 'wink'),
        wa = J(A, wk),
        wb = J(B, wk);
      if (wa || wb) out[wk] = JSON.stringify(winkUnion(wa, wb));
      const qa = J(A, qk),
        qb = J(B, qk);
      if (qa || qb) {
        const q = {...(qa || {}), ...(qb || {}), bu: Math.max((qa || {}).bu || 0, (qb || {}).bu || 0)};
        S.optin.forEach(k => {
          if ((qa || {})[k] || (qb || {})[k]) q[k] = true;
          // A What I learn row turned off (k + 'O') stays off only where both accounts have it off (or only one played the
          // subject): on either stays on, a row on by default included.
          if (q[k] || (qa && qb && !(qa[k + 'O'] && qb[k + 'O']))) delete q[k + 'O'];
          // An offer declined on either account is not made more often for the merge: the larger "Not now" count.
          const n = Math.max((qa || {})[k + 'N'] || 0, (qb || {})[k + 'N'] || 0);
          if (n) q[k + 'N'] = n;
        });
        out[qk] = JSON.stringify(q);
      }
      // The rules version the progress was replayed with (sync.js RVK): the merged record is no replay of the two logs
      // together, so it has none, and every device of the account asks for the replay of both histories in time order
      // (the sheet relabels the answers; a merged model of 20 older right answers and 10 newer misses would keep pg 0.96
      // for good). Nor the structure stamp it was replayed with (sync.js stKey), for the same reason.
      delete out[subjKey(S.id, 'rv')];
      delete out[subjKey(S.id, 'st')];
    });
    // The one-time notices told on either account (TOLD): told once, never shown again for the merge.
    const ta = J(A, TOLD.KEY),
      tb = J(B, TOLD.KEY);
    if (ta || tb) out[TOLD.KEY] = JSON.stringify(toldUnion(ta, tb));
    return out;
  }
  // The one-time notices a player has seen, on any device of the account (so a device holding an old copy of the account
  // never shows again what another device showed): a list of tokens, one per
  // notice seen (progress.js: 'recalc:<note id>' an update note, 'rv:<version>' a rules version's card, 'mx:<unit>@<time>'
  // a learned mark taken away, 'sorry' the apology, 'hello:<subject>-<mode>' a subject's card, 'board' the leaderboard
  // note). It travels with the progress (KEYS.SYNC) and merges as the union (sync.js mergeSaved, signIn; mergeUsers), so
  // a notice told on one device is never told again on another. Anything but a short string is dropped; sorted.
  const TOLD = {KEY: KEYS.SYNC + 'told', MAX: 120};
  function toldUnion(a, b) {
    const out = new Set();
    [a, b].forEach(L => Array.isArray(L) && L.forEach(t => typeof t === 'string' && t && t.length <= TOLD.MAX && out.add(t)));
    return [...out].sort();
  }
  // The surprise cards (winks) two records have met (quiz.js winkMerge at a sync, mergeUsers for two accounts): {wink id:
  // answer count when shown}, the union, the earlier count kept; anything else in either is ignored (each surprise once
  // per player).
  function winkUnion(a, b) {
    const out = {};
    [a, b].forEach(r => {
      if (!r || typeof r !== 'object' || Array.isArray(r)) return;
      Object.keys(r).forEach(n => {
        const v = Math.max(0, Number(r[n]) || 0);
        if (!(n in out) || v < out[n]) out[n] = v;
      });
    });
    return out;
  }
  // A part of the slate opened by choice (app.js UNITS opens: fish circle 3; docs/FISH_PATH.md): a "no" keeps its units
  // closed, and the player can still open them later. From the subject's quiz settings q and the part's key k. o: met
  // (one of its units already opened on a card), due (its
  // threshold reached), left (a unit of it not open yet), at (the answer clock, model.js tally). on: the player said yes, or was
  // never asked and has one of its units open (it opened by itself before the choice existed: kept on). row: My progress
  // offers to open it. ask: its card is due: never answered, or once more OPEN_AGAIN answers after a first "Not now"
  // (a "no" seen without its count counts as one), then never.
  const OPEN_AGAIN = 200;
  function openState(q, k, o = {}) {
    q = q || {};
    const v = q[k],
      on = v === true || (v === undefined && !!o.met),
      row = !on && !!o.due && !!o.left,
      ask = row && (v === undefined || (v === false && (q[k + 'N'] || 1) < 2 && (o.at || 0) >= (q[k + 'A'] || 0) + OPEN_AGAIN));
    return {on, row, ask};
  }
  // One subject's progress of two accounts (mergeUsers).
  function mergeUserP(a, b) {
    const P = {};
    const n = s => (s.ok || 0) + (s.ko || 0),
      add = (x, y) => {
        const o = {...(x || {})};
        Object.keys(y || {}).forEach(k => {
          o[k] = (o[k] || 0) + y[k];
        });
        return o;
      };
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(g => {
      const x = a[g] || {},
        y = b[g] || {},
        main = n(x) > n(y) ? x : y,
        o = {...(main === x ? y : x), ...main};
      // The progress comes from the same account as the rest of the model (a record with no pg gets it recomputed, never
      // the other account's): its domain-score bar (dp, ds) when it has one, the other account's never mixed in; else its
      // moving average.
      if (domOn(main)) {
        [o.dp, o.ds] = [main.dp.slice(), main.ds];
        delete o.pg;
      } else {
        delete o.dp;
        delete o.ds;
        if (typeof main.pg === 'number' || main.h || typeof main.L === 'number') o.pg = pgOf(main);
      }
      // The photo memory mark goes with that progress (memRecalc): the other account's would leave it uncorrected.
      if (main.pm) o.pm = main.pm;
      else delete o.pm;
      // The level a genus's ability was last stepped against (lt, model.js levelRise) is the old account's: the merged
      // account's level is another, so the level's rise counts again from the genus's next own answer.
      delete o.lt;
      o.ok = (x.ok || 0) + (y.ok || 0);
      o.ko = (x.ko || 0) + (y.ko || 0);
      if ((x.ty || 0) + (y.ty || 0))
        o.ty = (x.ty || 0) + (y.ty || 0); // typed questions on the unit (faOf), the same person's
      else delete o.ty;
      o.streak = main.streak || 0;
      // Answer times (rt, the global level's) add up like the mix-ups, a Find the X's share of them too (fc, fo): the
      // same person's.
      ['conf', 'off', 'fc', 'fo', 'rt', 'tyk'].forEach(f => {
        const c = add(x[f], y[f]);
        if (Object.keys(c).length) o[f] = c;
        else delete o[f];
      });
      const ps = {...(x.ps || {})};
      Object.keys(y.ps || {}).forEach(f => {
        const p = ps[f] || [0, 0];
        ps[f] = [p[0] + y.ps[f][0], p[1] + y.ps[f][1]];
      });
      if (Object.keys(ps).length) o.ps = ps;
      else delete o.ps;
      if (x.cor || y.cor) o.cor = 1;
      if (x.du || y.du) o.du = 1;
      ultKeep(o, x, y);
      if (o.ok + o.ko || o.h) P[g] = o;
    });
    return P;
  }

  // Who rates the photos and the confusions, as tools/sync/Code.gs trusted_: players, devices that never signed in
  // included, with TRUST.N answers or more and a right rate clearly above chance (one-sided z of at least TRUST.Z
  // against each question's guess rate).
  const TRUST = {N: 10, Z: 1.645}; // answers per player, not per photo
  // As Code.gs guess_: without |kN, a photo-quiz question with 2 or 3 genera in its choices (readAnswers row index 10) is
  // rated with 1 / choices ("Again: A or B?", logged as plain "quiz" in the oldest rows).
  // A typed answer (|t: the player types the name instead of picking a choice) has no guess rate: nothing to pick from,
  // so the expected success has no 1/k floor (model.js TYPED.k).
  const TYPED_RE = /\|t(\||$)/;
  const guessOf = (mode, choices) => {
    if (TYPED_RE.test(mode)) return 0;
    const kq = /\|k(\d)$/.exec(mode);
    if (kq) return 1 / Number(kq[1]);
    if (mode.indexOf('quiz-duel') === 0) return 0.5;
    const n = String(choices || '')
      .split(/\s+/)
      .filter(Boolean).length;
    return n >= 2 && n < 4 ? 1 / n : 0.25;
  };
  // Question formats (analysis.js FORMATS, whose fmtOf this is: tests/analysis.test.js checks both agree), from the mode
  // quiz.js logs and the number of choices shown: typed (|t), the Duel tab (quiz-duel…), a look-alike duel in the quiz
  // (|d), a Find the X (|f: one name, four photos; its own offset, the one its photo is aimed with, quiz.js planFind),
  // an ultimate exam question (|u: its photos in a band of their own, so its own offset;
  // docs/decisions/2026-12-03-ultimate-exam-core.md), a mastery exam question (|x), "Again: A or B?" (2 choices), 4 shown
  // of which 3 or 2 plausible (|k3, |k2), 4 plausible.
  function fmtOf(m, nch) {
    m = String(m || '');
    if (TYPED_RE.test(m)) return 'typed';
    if (m.indexOf('quiz-duel') === 0) return 'duel';
    if (/\|d(\||$)/.test(m)) return 'qduel';
    if (/\|f(\||$)/.test(m)) return 'find';
    if (/\|u(\||$)/.test(m)) return 'ultimate';
    if (/\|x(\||$)/.test(m)) return 'exam';
    if (nch === 2) return 'again';
    const k = /\|k(\d)/.exec(m);
    return k && Number(k[1]) < 4 ? (Number(k[1]) >= 3 ? 'k3' : 'k2') : 'k4';
  }
  // A 2-choice contrast of a look-alike pair (docs/LEARNING.md "One contrast queue": the Again after a mix-up and the
  // duels slipped into the quiz are one kind of question, the Duel tab's too), from its mode and its number of choices:
  // the formats duel, qduel and again of a quiz answer (fmtOf; a live answer is none). A right one counts for the duel
  // achievement (s.du), in the game (quiz.js recordAnswer) and in the replay (replayProgress).
  const contrastQ = (m, nch) => /^quiz/.test(String(m || '')) && ['duel', 'qduel', 'again'].includes(fmtOf(m, nch));
  // A Find the X (one name, four photos: the mode's |f, whatever else it carries): its photo tapped is not a name given
  // (scoreAnswer q.fx; REE-26 point 11 a), in the game (quiz.js recordAnswer) and in the replay (replayProgress).
  const findMode = m => /\|f(\||$)/.test(String(m || ''));
  // Per-format offsets (docs/LEARNING.md "Per-format offsets"): each format f gets an offset d_f in logits on the app's
  // log-odds, P(right) = 1/k + (1 - 1/k) sig(ability - difficulty + d_f), the guess rate staying 1/k. Fitted by the
  // sheet (Code.gs stats_, ?stats=1 fmt, served {format: [offset, answers]}) on the trusted answers and their logged e,
  // by Newton's method under a prior N(0, FMT.SD^2), for a format with FMT.N answers or more; a format absent counts 0
  // (fmtOff). The logged e stays the app's expectation before the offset.
  const FMT = {N: 20, SD: 1};
  function fmtOffsetsOf(rows) {
    const trust = trustOf(rows),
      by = {};
    rows.forEach(r => {
      const p = trust[r[0]] && r[2] ? fmtPoint(r[5], r[7], r[10], r[4]) : null;
      if (p) (by[p[0]] = by[p[0]] || []).push(p.slice(1));
    });
    return fmtFit(by);
  }
  // One answer's point for the fit (fmtOffsetsOf), its player trusted and its unit shown: [format, e, g, right 0|1], null
  // when it is no quiz question or has no logged expectation e. m: its mode, ch: its choices (space-separated). Code.gs
  // collects the same points as it folds the answer log a few rows at a time (statsStep_) and fits them with fmtFit.
  function fmtPoint(m, e, ch, ok) {
    m = String(m || '');
    if (m.indexOf('quiz') !== 0 || typeof e !== 'number' || !isFinite(e)) return null;
    const n = String(ch || '')
      .split(/\s+/)
      .filter(Boolean).length;
    return [fmtOf(m, n), e, guessOf(m, ch), ok ? 1 : 0];
  }
  // The fit itself over {format: [[e, g, right], ...]}, the points in log order: {format: [offset, answers]} for each
  // format with FMT.N points or more.
  function fmtFit(by) {
    const out = {},
      sg = x => 1 / (1 + Math.exp(-x));
    Object.keys(by).forEach(f => {
      const L = by[f].map(([e, g, y]) => {
        const q = Math.min(0.99, Math.max(0.01, g < 1 ? (e - g) / (1 - g) : 0.5));
        return [Math.log(q / (1 - q)), g, y];
      });
      if (L.length < FMT.N) return;
      let d = 0;
      for (let it = 0; it < 50; it++) {
        let gr = -d / FMT.SD ** 2,
          h = 1 / FMT.SD ** 2;
        L.forEach(([x, g, y]) => {
          const s = sg(x + d),
            p = Math.min(1 - 1e-9, Math.max(1e-9, g + (1 - g) * s)),
            j = (1 - g) * s * (1 - s);
          gr += ((y - p) / (p * (1 - p))) * j;
          h += (j * j) / (p * (1 - p));
        });
        const st = Math.min(1, Math.max(-1, gr / h));
        d += st;
        if (Math.abs(st) < 1e-6) break;
      }
      out[f] = [Math.round(d * 100) / 100, L.length];
    });
    return out;
  }
  // The offset of a question's format, from the sheet's fmt ({} or null with an older sheet: 0); f a format key (fmtOf).
  const fmtOff = (F, f) => {
    const o = F && F[f];
    return Array.isArray(o) && typeof o[0] === 'number' && isFinite(o[0]) ? o[0] : 0;
  };
  // The per-format offsets of a ?stats=1 reply (fmt; the sheet replays with them too), {} when it has none.
  const fmtsOf = j => (j && j.fmt && typeof j.fmt === 'object' ? j.fmt : {});
  // The opening hold's expectation of one answer (REE-376; Pierre, 2026-12-02 07:28, «2 oui», the decision of REE-374): the
  // logged e with the answer's own format offset o, the scoring record's (the row's Scoring column; scoreRec), read as
  // the fit reads it (fmtFit): g + (1 - g) sig(logit((e - g) / (1 - g)) + S o), g the guess rate (guessOf: the mode and
  // the choices shown), the share clamped to 1-99%, S the record's shared slope (1 unless it says another). The recall R of
  // a comeback question (the record's r, 1 unless it says another) stays outside the sigmoid, as scoreAnswer logs e = g +
  // (1 - g) R sig(z): g + (1 - g) R sig(logit((e - g) / ((1 - g) R)) + S o), so the offset never lifts e past g + (1 - g) R.
  // The logged e leaves the offset out (docs/LEARNING.md "Per-format offsets"), so for a player a format makes easier than
  // the app thought, the hold summed misses against too small an expectation. An answer with no offset (a row logged
  // before the scoring record, a format fitted at 0, a record that fails its check) or no expectation (blank, 0) or no
  // recall (R 0) is e itself, untouched. One function for the app (model.js holdRead) and the sheet (Code.gs hold_), so
  // both sum the same. sc: the record as an object or its JSON. Rounded to 4 decimals.
  function holdE(e, m, ch, sc) {
    const rec = sc ? scoreRec(sc) : null,
      d = rec && rec.o ? rec.o * (rec.s || 1) : 0,
      R = rec && typeof rec.r === 'number' ? rec.r : 1;
    if (!d || typeof e !== 'number' || !(e > 0) || !(R > 0)) return e;
    const g = guessOf(String(m || ''), ch),
      q = Math.min(0.99, Math.max(0.01, g < 1 ? (e - g) / ((1 - g) * R) : 0.5)),
      x = g + ((1 - g) * R) / (1 + Math.exp(-(Math.log(q / (1 - q)) + d)));
    return Math.round(x * 1e4) / 1e4;
  }
  // How sure a player's level is (a level from 35 answers at 97% right must not read above one from 245): {player id:
  // 95% margin, in level units}, 1.96 / sqrt(Fisher information) gathered on the same replay as the level itself
  // (eloReplay, Code.gs stats_ ras): a near-sure success tells little, so a run of easy right answers keeps it wide.
  // A player's right rate in the photo quiz apart from the Duel tab (31 duels on one chosen pair, 2 choices each, can
  // make 89% in the quiz read as 95%): per anonymous id, [answers, right] in the quiz (mode
  // quiz or quiz|…, duels slipped into the quiz included), in its last 50, and in the Duel tab (quiz-duel…). Other
  // games are in neither. rows: readAnswers rows [id, t, shown, answered, ok, mode, …].
  function playSplit(rows) {
    const out = Object.create(null); // by player, no prototype (trustOf)
    (rows || [])
      .slice()
      .sort((a, b) => a[1] - b[1])
      .forEach(r => {
        const m = String(r[5] || ''),
          o = (out[r[0]] = out[r[0]] || {q: [0, 0], d: [0, 0], L: []});
        if (m.startsWith('quiz-duel')) (o.d[0]++, (o.d[1] += r[4] ? 1 : 0));
        else if (m === 'quiz' || m.startsWith('quiz|')) (o.q[0]++, (o.q[1] += r[4] ? 1 : 0), o.L.push(r[4] ? 1 : 0));
      });
    Object.values(out).forEach(o => {
      const L = o.L.slice(-50);
      o.q50 = [L.length, L.reduce((t, x) => t + x, 0)];
      delete o.L;
    });
    return out;
  }
  function levelMargin(rows) {
    const {R} = eloReplay(rows || []);
    return Object.fromEntries(Object.entries(R).map(([k, r]) => [k, r[2] > 0 ? 1.96 / Math.sqrt(r[2]) : Infinity]));
  }
  // Keyed by player (names lower-cased in the sheet, anonymous ids in the admin), with no prototype: a player named
  // constructor or __proto__ is an entry like any other, never Object's member.
  function trustOf(rows) {
    const T = Object.create(null),
      out = Object.create(null);
    rows.forEach(r => {
      if (!r[0]) return;
      const t = (T[r[0]] = T[r[0]] || [0, 0, 0, 0, 0]),
        g = guessOf(r[5], r[10]);
      t[0]++;
      t[1] += r[4] ? 1 : 0;
      t[2] += g;
      t[3] += g * (1 - g);
      if (r[11]) t[4] = 1;
    });
    Object.keys(T).forEach(w => {
      const t = T[w];
      out[w] = t[0] >= TRUST.N && (t[1] - t[2]) / Math.sqrt(t[3]) >= TRUST.Z;
    });
    return out;
  }

  // How much one answer moves the photos, as Code.gs PHOTO_W: weight n / (n + N) after n answers of the player.
  // NEW and KNOWN: a fixed memory rule (a photo new to the player 0.5 harder, one right twice before 1 easier), the prior
  // of the estimated photo memory below (MEM).
  const PHOTO_W = {N: 10, NEW: 0.5, KNOWN: -1};
  // Every player starts as a beginner (Code.gs PLAYER0): about 45% right on an average photo with 4 choices.
  const PLAYER0 = -1;
  // Photo memory (docs/LEARNING.md "Photo memory"), one rule for the sheet, the admin and the app: an answer on a photo
  // is expected easier by an offset (logits subtracted from its difficulty) by the player's history with it, [times
  // shown, times right] (H in the replay, s.ps in the app): bucket 0 new (the reference, 0), 1 shown but never right, 2
  // right once, 3 right twice or more (memBucket); a question takes the mean offset of its photos (memFam). Estimated
  // in the replay with the photos (eloReplay, Code.gs stats_) under the prior MEM.PRIOR, weighing MEM.N answers; served
  // as mem (memn: the answers behind each bucket); the prior without it (memOf).
  const MEM = {N: 10, PRIOR: [0, -PHOTO_W.NEW, -PHOTO_W.NEW, PHOTO_W.KNOWN - PHOTO_W.NEW]};
  const memBucket = h => (!h || !h[0] ? 0 : !h[1] ? 1 : h[1] === 1 ? 2 : 3);
  const memFam = (hs, mem) => (hs.length ? hs.reduce((t, h) => t + mem[memBucket(h)], 0) / hs.length : 0);
  // The offsets of a ?stats=1 reply (mem), or the prior when it has none.
  const memOf = m =>
    Array.isArray(m) && m.length === 4 && m.every(x => typeof x === 'number' && isFinite(x)) ? m.slice() : MEM.PRIOR.slice();
  // Fisher information of one answer at ability - difficulty x with k choices; the prior's weight is MEM.N of them at
  // x = 1 with 4 choices (about 80% right), 0.135 each.
  const infoAt = (x, k) => {
    const s = 1 / (1 + Math.exp(-x)),
      p = 1 / k + (1 - 1 / k) * s;
    return ((1 - 1 / k) * s * (1 - s)) ** 2 / (p * (1 - p));
  };
  // Hierarchical photo Elo (docs/LEARNING.md "Hierarchical photo Elo"): a photo's difficulty is its
  // genus's offset plus its own residual, the player rule "global level + genus" (Pelánek et al. 2017) applied to the
  // photos. Both move on every trusted answer by the same surprise: the residual as the photo rating always did, the
  // genus offset by GENUS_K / (1 + its weighed answers / 10), the photos' damping form. A photo nobody has answered starts
  // at its genus's offset instead of 0. GENUS_K 0.4: on the real answer log, replayed with each answer scored before it
  // moves anything, 0.2 and 0.4 both beat a photo-only Elo and the Easy / Medium / Hard prior, 0.8 moves too fast.
  // Code.gs GENUS_K in step; ?stats=1 serves the offsets as gd, the photos' ratings as totals.
  const GENUS_K = 0.4;
  // The photo's time term (docs/LEARNING.md "The photo's time term", which gives each step and constant;
  // docs/decisions/2026-11-21-photo-time-term.md): how much longer than their own habit trusted players take to answer
  // a photo right (z: right, timed, not typed, not enlarged answers, each weighed by trust over V(L), the variance of z
  // at the player's level), and how much more often than their own habit they enlarge it, each a shrunk mean per photo,
  // served by the sheet with the photo ratings (ptimeInto) and added to the photo's difficulty in the app (model.js
  // photoDiff) as C x (the two terms) x I0 / (I + I0), fading as the photo's rating gathers information I. One code
  // path for every subject.
  const PTIME = {CLIP: 1, FN: 5, V0: 0.3, VN: 20, MIN_P: 5, MIN_N: 500, BMAX: Math.log(3), TAU2: 0.06, E0: 0.1, EM: 10, NE: 10, C: 0.5};
  // The format cell of an answer for its time: the game (the mode before its first |), fmtOf, the photos shown (1, 2, 3+)
  // and the rank asked (a fish genus question is slower than a family one).
  const fmtCell = (m, nch, nph, rk) =>
    String(m || '').split('|')[0] + ':' + fmtOf(m, nch) + ':' + Math.min(3, nph) + ':' + String(rk || '');
  // An empty state: Z per player {r: their timed right answers as rtAdd keeps times, e: [answers with Enlarged, enlarged]}, F per
  // format cell [sum z, answers], A the fit's sums [n, sum L, sum L^2, sum y, sum L y] (y = z^2) and Q the same per player,
  // P per photo [sum w z / V, sum w / V, sum w (enlarged - rate), sum w, information].
  const ptimeNew = () => ({
    Z: Object.create(null),
    F: Object.create(null),
    A: [0, 0, 0, 0, 0],
    Q: Object.create(null),
    P: Object.create(null)
  });
  // The slope of the variance on the level, relative to its mean, shrunk by its cluster-robust standard error.
  function ptimeBeta(T) {
    const [n, sl, sll, sy, sly] = T.A,
      ks = Object.keys(T.Q),
      det = n * sll - sl * sl;
    if (ks.length < PTIME.MIN_P || n < PTIME.MIN_N || !(det > 1e-9) || !(sy > 0)) return 0;
    const a = (sll * sy - sl * sly) / det,
      b = (n * sly - sl * sy) / det,
      i0 = -sl / det,
      i1 = n / det;
    let v = 0;
    ks.forEach(k => {
      const q = T.Q[k],
        g = i0 * (q[3] - a * q[0] - b * q[1]) + i1 * (q[4] - a * q[1] - b * q[2]);
      v += g * g;
    });
    v *= ks.length / (ks.length - 1);
    return b === 0 ? 0 : (b * Math.max(0, 1 - v / (b * b))) / (sy / n);
  }
  // V(L), the variance of z at level L by the fit so far.
  function ptimeVar(T, L) {
    const [n, sl, , sy] = T.A,
      vb = (sy + PTIME.V0 * PTIME.VN) / (n + PTIME.VN);
    if (!n) return vb;
    const x = ptimeBeta(T) * (L - sl / n);
    return vb * Math.exp(Math.max(-PTIME.BMAX, Math.min(PTIME.BMAX, x)));
  }
  // One answer: w the player's key, fs its photos, m its mode, nch its number of choices, rk the rank asked, ok, sec its
  // seconds (null when none), zm Enlarged (0, 1, null when not logged), L the player's rating before it, rt whether it
  // rates the photos, wt its trust weight, inf its Fisher information ((1 - g) s (1 - s))^2 / (e (1 - e)). Code.gs
  // statsStep_ and eloReplay.
  function ptimeStep(T, {w, fs, m, nch, rk, ok, sec, zm, L, rt, wt, inf}) {
    const Zp = (T.Z[w] = T.Z[w] || {r: {}, e: [0, 0]}),
      len = fs.length,
      ph = rt ? fs.map(f => (T.P[f] = T.P[f] || [0, 0, 0, 0, 0])) : [],
      x = rtTenths(sec, TYPED_RE.test(String(m || '')) ? Infinity : 1),
      md = x > 0 ? rtMedian(Zp.r) : null;
    ph.forEach(p => (p[4] += (wt * inf) / (len * len)));
    if (rt && ok && md !== null && zm !== 1) {
      const z = Math.log(x / 10) - md,
        c = fmtCell(m, nch, len, rk),
        F = (T.F[c] = T.F[c] || [0, 0]),
        zh = Math.max(-PTIME.CLIP, Math.min(PTIME.CLIP, z - F[0] / (F[1] + PTIME.FN))),
        u = wt / ptimeVar(T, L) / len;
      ph.forEach(p => ((p[0] += u * zh), (p[1] += u)));
      const q = (T.Q[w] = T.Q[w] || [0, 0, 0, 0, 0]),
        y = zh * zh;
      [T.A, q].forEach(s => ((s[0] += 1), (s[1] += L), (s[2] += L * L), (s[3] += y), (s[4] += L * y)));
      F[0] += z;
      F[1]++;
    }
    if (zm === 0 || zm === 1) {
      const r = (Zp.e[1] + PTIME.E0 * PTIME.EM) / (Zp.e[0] + PTIME.EM);
      ph.forEach(p => ((p[2] += (wt * (zm - r)) / len), (p[3] += wt / len)));
      Zp.e[0]++;
      Zp.e[1] += zm;
    }
    if (x > 0 && ok && zm !== 1) Zp.r[x] = (Zp.r[x] || 0) + 1;
  }
  // The terms per photo: {photo: [time term, enlargement term, information]}, for the photos with either term not 0 to two
  // decimals (a photo left out counts 0). ?stats=1 serves them as the 6th to 8th elements of the photo's entry in photos
  // (ptimeInto), so a photo with no term keeps its five and the reply grows by a few bytes a photo.
  const ptR2 = v => Math.round(v * 100) / 100 || 0;
  // A photo's time term in the state T, as served (0 for a photo without answers).
  const ptimeTerm = (T, f) => {
    const p = T.P[f];
    return p && p[1] > 0 ? ptR2(p[0] / (p[1] + 1 / PTIME.TAU2)) : 0;
  };
  function ptimeOut(T) {
    const out = {};
    Object.keys(T.P).forEach(f => {
      const p = T.P[f],
        a = ptimeTerm(T, f),
        b = ptR2(p[3] > 0 ? p[2] / (p[3] + PTIME.NE) : 0);
      if (a || b) out[f] = [a, b, ptR2(p[4])];
    });
    return out;
  }
  // The terms appended to the served photo entries (photos: {file: [difficulty, weighed answers, weighed right, answers,
  // unit]}, changed in place).
  function ptimeInto(photos, T) {
    const o = ptimeOut(T);
    Object.keys(o).forEach(f => {
      if (Array.isArray(photos[f]) && photos[f].length === 5) photos[f].push(...o[f]);
    });
    return photos;
  }
  // A photo's time term in logits, as the app adds it to its difficulty (model.js photoDiff): C (time + enlargement) x
  // I0 / (I + I0); o a tm entry (none: 0), W the photo prior's weight in answers (model.js PDIFF.W).
  const ptimeOff = (o, W) =>
    Array.isArray(o) && o.length >= 3 && o.slice(0, 3).every(v => typeof v === 'number' && isFinite(v)) && o[2] >= 0
      ? (PTIME.C * (o[0] + o[1]) * W * infoAt(1, 4)) / (o[2] + W * infoAt(1, 4))
      : 0;
  // A question's time term for the player's side (rtWeight ti; docs/LEARNING.md "The player's time net of the photo's"):
  // the mean over its photos fs of each one's time term at(f), the first of the three served numbers (a photo without
  // one: 0), in log seconds as z; neither C, the fade nor the enlargement term (they turn the terms into a difficulty).
  // Rounded to 3 decimals as the scoring record keeps it (scoreRec i).
  function ptimeQ(fs, at) {
    const v = (fs || []).map(f => {
      const x = at(f);
      return typeof x === 'number' && isFinite(x) ? x : 0;
    });
    return v.length ? Math.round((v.reduce((t, x) => t + x, 0) / v.length) * 1000) / 1000 || 0 : 0;
  }
  // The time term of photo f in ?stats=1 photos (the 6th number of its entry, ptimeInto; none: 0).
  const ptimeAt = photos => f => {
    const o = photos && Object.prototype.hasOwnProperty.call(photos, f) ? photos[f] : null;
    return Array.isArray(o) && o.length >= 6 ? o[5] : 0;
  };
  // Photo Elo replayed over the answer log (rows [id, time ms, genus shown, answered, right 0|1, mode, photos…]), as
  // tools/sync/Code.gs stats_ does in the sheet: keep the two in step (tests/core.test.js compares them;
  // docs/LEARNING.md "Photo memory"). Every answer moves the player's level; the photos and the memory offsets move on
  // trusted players' answers only (trustOf), all against the same expectation, photo memory included. Returns the photo
  // ratings P ([rating, weighed answers, weighed right, answers]), PG (each photo's genus: every photo of a question is
  // of the genus shown, rule P4), the genus offsets G ([offset, weighed answers]), the player levels R ([level,
  // answers, information]), mem (rounded as served) and memn (a question with several photos shares its answer between
  // their buckets). on (optional, tools/abilityeval.js +P): called with each row and the time terms' state TM before
  // the row moves them (ptimeTerm).
  function eloReplay(rows, on) {
    const P = {},
      PG = {},
      G = {},
      R = Object.create(null), // by player, no prototype (trustOf)
      H = {},
      trust = trustOf(rows),
      mem = MEM.PRIOR.slice(),
      I = [0, 0, 0, 0],
      N = [0, 0, 0, 0],
      tau = MEM.N * infoAt(1, 4),
      TM = ptimeNew(),
      sig = x => 1 / (1 + Math.exp(-x));
    rows
      .slice()
      .sort((a, b) => a[1] - b[1])
      .forEach(r => {
        const fs = r[6].split(/\s+/).filter(Boolean);
        if (!r[0] || !fs.length) return;
        const ok = r[4] ? 1 : 0,
          g = guessOf(r[5], r[10]),
          ra = (R[r[0]] = R[r[0]] || [PLAYER0, 0]);
        const gs = String(r[2] || ''),
          go = (G[gs] = G[gs] || [0, 0]),
          ph = fs.map(f => ((PG[f] = gs), (P[f] = P[f] || [0, 0, 0, 0]))),
          b = go[0] + ph.reduce((t, p) => t + p[0], 0) / ph.length + (ph.length === 1 ? 0.5 : 0);
        const hs = fs.map(f => (H[r[0] + '|' + f] = H[r[0] + '|' + f] || [0, 0])),
          s = sig(ra[0] - b - memFam(hs, mem)),
          e = g + (1 - g) * s,
          d = ok - e,
          n = ra[1];
        if (on) on(r, TM);
        ptimeStep(TM, {
          w: r[0],
          fs,
          m: r[5],
          nch: String(r[10] || '')
            .split(/\s+/)
            .filter(Boolean).length,
          rk: String(r[18] || ''),
          ok,
          sec: typeof r[12] === 'number' && isFinite(r[12]) ? r[12] : null,
          zm: r[13] === 0 || r[13] === 1 ? r[13] : null,
          L: ra[0],
          rt: !!trust[r[0]],
          wt: n / (n + PHOTO_W.N),
          inf: ((1 - g) * s * (1 - s)) ** 2 / Math.max(1e-6, e * (1 - e))
        });
        if (trust[r[0]]) {
          const w = n / (n + PHOTO_W.N),
            D = (1 - g) * s * (1 - s),
            v = Math.max(1e-6, e * (1 - e)),
            A = [0, 0, 0, 0];
          ph.forEach(p => {
            p[0] -= (0.8 / (1 + p[2] / 10) / ph.length) * d * w;
            p[2] += w;
            p[1] += ok * w;
            p[3]++;
          });
          go[0] -= (GENUS_K / (1 + go[1] / 10)) * d * w;
          go[1] += w;
          hs.forEach(h => (A[memBucket(h)] += 1 / hs.length));
          for (let j = 1; j < 4; j++)
            if (A[j]) {
              I[j] += (w * (D * A[j]) ** 2) / v;
              mem[j] -= (w * d * D * A[j]) / v / (tau + I[j]);
              N[j] += A[j];
            }
          N[0] += A[0];
        }
        // Fisher information about the level from this answer, on the same model as the level's step (levelMargin).
        ra[2] = (ra[2] || 0) + ((1 - g) * s * (1 - s)) ** 2 / Math.max(1e-6, e * (1 - e));
        ra[0] += (0.6 / (1 + n / 40)) * d;
        ra[1]++;
        hs.forEach(h => {
          h[0]++;
          h[1] += ok;
        });
      });
    return {P, PG, G, R, TM, mem: mem.map(x => Math.round(x * 100) / 100), memn: N.map(x => Math.round(x * 10) / 10)};
  }
  // The photos' time terms from the answer log (ptimeOut), as Code.gs ?stats=1 appends them to photos.
  const photoTimeOf = rows => ptimeOut(eloReplay(rows).TM);
  // The photo memory offsets estimated from the answer log, as Code.gs ?stats=1 mem and memn.
  function photoMemOf(rows) {
    const {mem, memn} = eloReplay(rows);
    return {mem, memn};
  }
  // Progress saved before the photo memory, recalculated once and silently (docs/LEARNING.md "Photo memory", Saved
  // progress recalculated once and Learned under the former model): the record's moving average s.pg corrected from its
  // photos [shown, right] (s.ps), never raised, a learned genus left alone; s.pm marks the record (it travels with
  // s.pg: mergeProgress, mergeUsers), so no device corrects it twice. A learned mark passed under the former model
  // (afterBkt) is dropped at every call; an exam passed since is kept. Returns true when it marked the record now or
  // dropped a former learned mark. Only the fallback for a device that never reaches the sheet's full replay
  // (replayProgress).
  function memRecalc(s, mem) {
    if (!s || typeof s !== 'object') return false;
    let old = false;
    if (s.mx && !afterBkt(s)) {
      delete s.mx;
      delete s.ex;
      old = true;
    }
    if (s.pm) return old;
    s.pm = 1;
    if (s.mx || typeof s.pg !== 'number' || !(s.pg > 0)) return true;
    const e = x => 0.25 + 0.75 / (1 + Math.exp(-x));
    let r = 0,
      w = 0;
    Object.values(s.ps || {}).forEach(h => {
      if (!Array.isArray(h) || !(h[0] > 0) || !(h[1] > 0)) return;
      const first = h[1] / h[0];
      r += h[1];
      w += first + (h[1] - first) * Math.min(1, e(1) / e(1 - mem[memBucket(h)]));
    });
    if (r && w < r) {
      const f = w / r;
      s.pg = Math.round(((f * s.pg) / (f * s.pg + 1 - s.pg)) * 1e4) / 1e4;
    }
    return true;
  }
  // The photo ratings as Code.gs ?stats=1 photos: [difficulty (genus offset + residual), weighed answers, weighed right,
  // answers, the unit whose offset is in the difficulty (model.js photoDiff swaps it for the unit asked)], and a photo with
  // a time term its three numbers after them (ptimeInto).
  function eloOf(rows) {
    const {P, PG, G, TM} = eloReplay(rows);
    const out = {};
    Object.keys(P).forEach(
      f =>
        (out[f] = [
          Math.round((G[PG[f]][0] + P[f][0]) * 100) / 100,
          Math.round(P[f][2] * 10) / 10,
          Math.round(P[f][1] * 10) / 10,
          P[f][3],
          PG[f]
        ])
    );
    return ptimeInto(out, TM);
  }
  // The genus offsets as Code.gs ?stats=1 gd: {genus: [offset, weighed answers]}.
  function genusOffsetsOf(rows) {
    const {G} = eloReplay(rows);
    return Object.fromEntries(Object.entries(G).map(([n, o]) => [n, [Math.round(o[0] * 100) / 100, Math.round(o[1] * 10) / 10]]));
  }

  // One trusted answer added to the pooled pairs (conf: {"A|B": [offered together, mixed up]}, A before B alphabetically):
  // the one rule of core.js confusionOf pair and Code.gs statsStep_ (?stats=1 conf). g the unit shown, a the unit
  // answered, ok right, mode as logged, ch the units offered (space-separated). Each other unit offered beside g: one
  // offer, and a mix-up when it was answered. A typed miss (TYPED_RE, no choices: the player wrote another unit's name
  // from memory) is an unprompted mix-up: the pair counts as offered once and mixed up, as a player's own record counts a
  // mix-up with no offer (pairConf); decision: docs/decisions/2026-11-18-typed-answers-rest.md. "I don't know" ('') and a
  // right typed answer add nothing: no pair was in play.
  function confAdd(conf, g, a, ok, mode, ch) {
    if (!g) return;
    const inc = (x, took) => {
      const k = g < x ? g + '|' + x : x + '|' + g,
        c = (conf[k] = conf[k] || [0, 0]);
      c[0]++;
      if (took) c[1]++;
    };
    const L = String(ch || '')
      .split(/\s+/)
      .filter(x => x && x !== g);
    if (L.length) L.forEach(x => inc(x, !ok && a === x));
    else if (!ok && a && a !== g && TYPED_RE.test(String(mode || ''))) inc(a, true);
  }
  // Confusions between genera: from the answer log rows (as eloOf; row[10] = the genera offered, space-separated).
  // pair["A|B"] (A before B alphabetically) = [offered together, mixed up], the pooled pairs the game plays with
  // (confAdd): one was shown with the other among the choices and the other was answered, or the other was typed for it.
  // Same counts as Code.gs stats_ conf (tests check it). dir["shown|other"] = [offered, answered] keeps the direction,
  // from the choices only. old["shown|answered"] = mix-ups logged without their choices: the oldest rows (they can't be
  // turned into a rate, only counted) and the typed ones (also in pair; admin.js noChoiceMixups tells the two apart).
  function confusionOf(rows) {
    const trust = trustOf(rows);
    rows = rows.filter(r => trust[r[0]]); // trusted players only, as Code.gs stats_
    const pair = {},
      dir = {},
      old = {};
    rows.forEach(r => {
      const g = r[2],
        a = r[3],
        ok = r[4],
        ch = String(r[10] || '')
          .split(/\s+/)
          .filter(x => x && x !== g);
      if (!g) return;
      confAdd(pair, g, a, ok, r[5], r[10]);
      if (!ch.length) {
        if (!ok && a && a !== g) old[g + '|' + a] = (old[g + '|' + a] || 0) + 1;
        return;
      }
      ch.forEach(x => {
        const k = g + '|' + x,
          c = (dir[k] = dir[k] || [0, 0]);
        c[0]++;
        if (!ok && a === x) c[1]++;
      });
    });
    return {pair, dir, old};
  }
  // Confusion score of a pair: its mix-up rate when offered together, starting from a prior rate worth CONF.W offers (the
  // declared look-alikes of the IMR lecture and the Coral Finder start high), then following the players' real answers.
  // N: the offers a pair needs before the data can make it a look-alike (dataLook, below).
  const CONF = {W: 8, LOOK: 0.3, FAM: 0.12, FORM: 0.08, BASE: 0.03, TRAP: 0.2, N: 20};
  const confScore = (c, prior) => ((c ? c[1] : 0) + CONF.W * prior) / ((c ? c[0] : 0) + CONF.W);
  // A look-alike from the data (docs/LEARNING.md "Confusion groups"): genera the players keep confusing become
  // look-alikes, which the courses may never have named. A pair offered together CONF.N times or more (c, the pooled
  // [offered, mixed up]) whose pooled score (confScore on the pair's own prior: same family, a shared growth form or
  // neither) reaches CONF.TRAP. The prior's weight (CONF.W offers at a low rate) keeps it clear: at 20 offers a pair of
  // unrelated genera needs 6 mix-ups (30%), where the declared look-alikes are mixed up about 13% of the time.
  const dataLook = (c, score) => !!c && c[0] >= CONF.N && score >= CONF.TRAP;
  // How much harder a question is for a player who mixes up its genus with one of its choices more than everyone does
  // (docs/LEARNING.md, Known mix-ups): the player's own score of the pair (own, pairConf, shrunk toward the
  // pooled score as confOf does) against the pooled score, in logits, when higher; 0 for a pair the player mixes up no
  // more than everyone. The pooled score already shows in the photos' difficulty (every player's answers); this is the
  // player's own excess, so it is never counted twice. No constant: confScore's own prior weight sets how fast it grows.
  const logitOf = p => Math.log(p / (1 - p));
  const confGap = (own, pooled) => {
    const q = Math.min(0.99, Math.max(0.01, pooled));
    return Math.max(0, logitOf(Math.min(0.99, confScore(own, q))) - logitOf(q));
  };
  // One player's own record on a pair (progress P): [times the two were offered together, times mixed up], both directions.
  // Offers (P[g].off) are missing from the oldest records: a mix-up counts as offered at least once.
  function pairConf(P, a, b) {
    const x = P[a] || {},
      y = P[b] || {},
      mix = ((x.conf || {})[b] || 0) + ((y.conf || {})[a] || 0);
    return [Math.max(mix, ((x.off || {})[b] || 0) + ((y.off || {})[a] || 0)), mix];
  }

  // An apology, once (docs/spec/cards.md "The apology card", which gives the selection and how it was checked; decision
  // in docs/decisions/2026-11-18-decisions-from-code-comments.md): between FROM and the fix, the app opened too many
  // genera at once to strong players and did not ease the questions after misses. Only to the players who really felt
  // it, read once from the device's own data (progress.js sorryNotice keeps it): n, their answers in the window (at
  // least N); h, the opening hold's sum then (at least H, or half of it with CARDS genera or more opened on cards
  // within WIN answers, c). Never after UNTIL.
  const SORRY = {FROM: Date.parse('2026-11-03T11:34:11Z'), UNTIL: Date.parse('2026-11-17T00:00:00Z'), N: 20, H: 3, CARDS: 4, WIN: 15};
  const sorryFelt = ({n, h, c}) =>
    (Number(n) || 0) >= SORRY.N && ((Number(h) || 0) >= SORRY.H || ((Number(c) || 0) >= SORRY.CARDS && h >= SORRY.H / 2));
  // The inputs from the device's data at its first run (first: that time): log, the answers it keeps ({t ISO, ok, e});
  // cards, the intro map ({genus: [answers, ready, time, kind]}); total, the player's answers count; h, the hold's sum.
  const sorryOf = ({log, cards, total, h, first}) => {
    const inW = t => typeof t === 'number' && t >= SORRY.FROM && t < first,
      nLog = (log || []).filter(a => a && inW(Date.parse(a.t))).length,
      E = Object.values(cards || {}).filter(e => Array.isArray(e)),
      before = E.filter(e => typeof e[2] === 'number' && e[2] < SORRY.FROM).map(e => Number(e[0]) || 0), // cards with no time (older) say nothing
      win = E.filter(e => inW(e[2]) && (e[3] || 'c') === 'c').map(e => Number(e[0]) || 0),
      // Answers since the last card shown before the window; with no card before it, every answer was in it only when
      // the cards in it show the player started there.
      est = before.length ? total - Math.max(...before) : win.length ? total : 0;
    return {
      n: Math.max(nLog, est),
      h: Number(h) || 0,
      c: Math.max(0, ...win.map(x => win.filter(y => y >= x && y < x + SORRY.WIN).length))
    };
  };
  const sorryDue = ({felt, now, shown}) => !shown && now < SORRY.UNTIL && !!felt && sorryFelt(felt);
  // The first name to greet a player with on a personalised card (rule U10), from their sign-in name: the first word
  // ("Ana Lopez" -> "Ana", "Ana B." -> "Ana"), its first letter capitalised;
  // only the letters it starts with (an apostrophe or a hyphen inside kept: "O'Neil", "Jean-Luc"), so a name with no
  // letter first ("~a12", "123") gives '' and the card says a plain "Hi!".
  const firstName = name => {
    const m = /^\p{L}[\p{L}\p{M}'’-]*/u.exec(String(name || '').trim()),
      w = m ? m[0].replace(/['’-]+$/, '') : '';
    return w ? w[0].toUpperCase() + w.slice(1) : '';
  };
  const sorryHi = name => (firstName(name) ? `Hi ${firstName(name)}!` : 'Hi!');
  // Account names refused for a new account or an archive name: a name holding, as one of its words, a member name of
  // Object.prototype or a word like it (prototype). As a key of a plain object such a name reads the inherited member;
  // the sheet's maps by player have no prototype, and the front door refuses them too. Words split as Code.gs PROTO_RE
  // splits a value (spaces, | : ,), any capitalisation (the sheet keys names in lower case). An account that already has
  // such a name keeps working: only a sign-up (the app's form, Code.gs doPost_ with no row yet) and an archive name
  // (users_ userArchive) are refused, with error 'reserved'. Whatever else this engine's Object.prototype has is refused
  // as well.
  const RESERVED_NAMES = [
    '__proto__',
    'constructor',
    'prototype',
    'toString',
    'toLocaleString',
    'valueOf',
    'hasOwnProperty',
    'isPrototypeOf',
    'propertyIsEnumerable',
    '__defineGetter__',
    '__defineSetter__',
    '__lookupGetter__',
    '__lookupSetter__'
  ];
  const RESERVED_LC = new Set(RESERVED_NAMES.concat(Object.getOwnPropertyNames(Object.prototype)).map(w => w.toLowerCase()));
  // The seedling 🌱 is the admin's own mark after his name, the name unchanged (docs/ARCHITECTURE.md "Pages and routing"): the
  // app shows it after the admin's account name (Code.gs adminAcct_; markHtml below), and no player may show it: a new
  // account or an archive name holding it, or one of its look-alikes, anywhere is refused as reserved. Seedling, herb,
  // potted plant, shamrock, four-leaf clover, leaf fluttering in wind (a variation selector after it changes nothing).
  const SEED_LOOKALIKES = ['\u{1F331}', '\u{1F33F}', '\u{1FAB4}', '\u2618', '\u{1F340}', '\u{1F343}'];
  const SEED_RE = new RegExp('[' + SEED_LOOKALIKES.join('') + ']', 'u');
  const reservedName = name =>
    SEED_RE.test(String(name == null ? '' : name)) ||
    String(name == null ? '' : name)
      .split(/[\s|:,]+/)
      .some(w => w !== '' && RESERVED_LC.has(w.toLowerCase()));
  // Look-alike account names (REE-35, the integrator's call): two names that look the same can no longer be two accounts.
  // A name is at most NAME_MAX UTF-16 code units (the form's maxlength, Code.gs clean_), cut back to its last whole
  // character (nameCut: a grapheme where the engine segments them, else a code point; never inside an emoji or a
  // surrogate pair; a name within the limit is never touched). A new name is NFC (nameClean: the app's sign-in form, the admin's
  // archive name; Code.gs doPost_ keeps the spelling a save sends, an older app's included), refused when it holds an
  // invisible character (nameHidden), and
  // refused as taken when it looks like an existing account's name in any case (nameSkeleton, nameKeys). An existing account is never renamed,
  // merged or changed: these apply to new names only.
  const NAME_MAX = 40;
  const nameCut = (s, n = NAME_MAX) => {
    s = String(s == null ? '' : s);
    if (s.length <= n) return s;
    const fit = parts => {
      let out = '';
      for (const x of parts) {
        if (out.length + x.length > n) break;
        out += x;
      }
      return out;
    };
    const Seg = typeof Intl === 'object' && Intl && typeof Intl.Segmenter === 'function' ? Intl.Segmenter : null;
    // One grapheme longer than the limit (a letter under dozens of marks) leaves nothing whole: then code points.
    return (Seg && fit(Array.from(new Seg(undefined, {granularity: 'grapheme'}).segment(s), x => x.segment))) || fit(Array.from(s));
  };
  const nameClean = s =>
    nameCut(
      String(s == null ? '' : s)
        .trim()
        .normalize('NFC')
    );
  // Invisible characters a new name may not hold: the format characters (Unicode category Cf: zero-width space, joiner and
  // non-joiner, the bidi controls LRM RLM LRE RLE PDF LRO RLO and the isolates, the word joiner, the BOM, the soft
  // hyphen, the tags), control characters (Cc), line and paragraph separators, and the letters and marks that draw
  // nothing (the combining grapheme joiner, the Hangul fillers, the Khmer inherent vowels, the Mongolian variation
  // selectors, the Braille blank). An emoji's own joiner stays: a zero-width joiner between two pictographs (woman
  // scientist: woman, joiner, microscope) and the tags of a flag (England, Scotland, Wales) draw one emoji, not an
  // invisible mark. A variation selector (and the reserved code points among the default-ignorable ones) is invisible
  // too, except right after a symbol, a punctuation mark or a digit (an emoji's presentation: a red heart, a double
  // exclamation mark, a keycap) or a letter of a script without case (an ideograph's variant). A name with nothing visible left (only marks, say) is refused too.
  // (Escapes only, here and below: an invisible character written as it is would be invisible in the code too.)
  const NAME_HIDDEN =
    /[\p{Cf}\p{Cc}\u{2028}\u{2029}\u{034F}\u{115F}\u{1160}\u{17B4}\u{17B5}\u{180B}-\u{180F}\u{2800}\u{3164}\u{FE00}-\u{FE0F}\u{FFA0}\u{FFF0}-\u{FFF8}\u{E0000}-\u{E0FFF}]/u;
  const NAME_EMOJI_ZWJ = /(\p{So}[\u{FE0F}\u{1F3FB}-\u{1F3FF}]?)\u{200D}(?=\p{So})/gu,
    NAME_FLAG_TAGS = /\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F}/gu,
    NAME_VS_OK = /([\p{S}\p{P}\p{N}\p{Lo}])[\u{FE00}-\u{FE0F}\u{E0100}-\u{E01EF}]/gu;
  const nameHidden = name => {
    const s = String(name == null ? '' : name)
      .replace(NAME_FLAG_TAGS, '\u{1F3F4}')
      .replace(NAME_EMOJI_ZWJ, '$1')
      .replace(NAME_VS_OK, '$1');
    return NAME_HIDDEN.test(s) || (s !== '' && !/[^\s\p{M}]/u.test(s.replace(NAME_IGNORED, '')));
  };
  // Greek and Cyrillic letters that look like a Latin letter, each with that letter: every entry of Unicode's
  // confusables data (UTS #39, https://www.unicode.org/Public/security/latest/confusables.txt, version 18.0.0) whose source
  // is a letter of U+0370-U+04FF and whose prototype is one ASCII letter. One change: the capital Greek iota Ι and the
  // capital Ukrainian І, which the data map to l as it maps the Latin I, map to I here, since names are compared case
  // aside (Ian and ian are one account, so the Latin I/l pair cannot be kept).
  const NAME_LATIN = (() => {
    const o = Object.create(null),
      s =
        'αaаaΑAАAЬbΒBВBϲcсcϹCСCеeҽeΕEЕEϜFһhҺhΗHНHιiіiϳjјjͿJЈJΚKКKΙIІIӏlӀlΜMϺMМMΝNοoσoϭoоoΟOОOρpϱpϸpрpΡPРPгrѕsЅSΤTТTυuνvѵvѴVѡwшwхxΧXХXγyуyүyΥYϒYУYҮYΖZ';
    for (let i = 0; i < s.length; i += 2) o[s[i]] = s[i + 1];
    return o;
  })();
  // Default-ignorable code points (Unicode's DerivedCoreProperties: they draw nothing) and the blanks above: left out of
  // the skeleton, so a name with one looks like the name without it.
  const NAME_IGNORED =
    /[\p{Cf}\u{00AD}\u{034F}\u{061C}\u{115F}\u{1160}\u{17B4}\u{17B5}\u{180B}-\u{180F}\u{200B}-\u{200F}\u{202A}-\u{202E}\u{2060}-\u{206F}\u{2800}\u{3164}\u{FE00}-\u{FE0F}\u{FEFF}\u{FFA0}\u{FFF0}-\u{FFF8}\u{1BCA0}-\u{1BCA3}\u{1D173}-\u{1D17A}\u{E0000}-\u{E0FFF}]/gu;
  // A name's skeleton, what it looks like (after UTS #39's skeleton: decomposed, mapped, composed): decomposed (NFD), the
  // invisible characters dropped, each Greek or Cyrillic look-alike as its Latin letter, compatibility forms folded
  // (NFKC: a full-width Ａ is A), case aside, every run of spaces one space. Two names with one skeleton look alike.
  const nameSkeleton = name =>
    Array.from(
      String(name == null ? '' : name)
        .normalize('NFD')
        .replace(NAME_IGNORED, '')
    )
      .map(c => NAME_LATIN[c] || c)
      .join('')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim()
      .normalize('NFC');
  // A name's keys: the skeletons of the name as it is, in lower case and in upper case. An account is its name in any
  // case (Code.gs find_), and a look-alike letter may be one in one case only (a Greek small beta is no b, its capital
  // is B; a Greek small nu is a v, its capital an N), so two names look alike when they share a key. A mix of cases no
  // whole-name case covers never shows: an account keeps the spelling it was made with (Code.gs doPost_).
  const nameKeys = name => {
    const t = String(name == null ? '' : name);
    return [...new Set([t, t.toLowerCase(), t.toUpperCase()].map(nameSkeleton))];
  };
  // The groups of names that look alike among the given ones (the admin's warning on Players): names joined by a shared
  // key (nameKeys), each group sorted, the groups by their first name; one name in two spellings of case (one account) is
  // one name.
  const nameAlikePairs = names => {
    const L = [],
      up = [],
      by = new Map(),
      top = i => (up[i] === i ? i : (up[i] = top(up[i])));
    (names || []).forEach(n => {
      const t = String(n == null ? '' : n);
      if (!t || L.some(x => x.toLowerCase() === t.toLowerCase())) return;
      const i = L.push(t) - 1;
      up[i] = i;
      nameKeys(t).forEach(k => (by.has(k) ? (up[top(i)] = top(by.get(k))) : by.set(k, i)));
    });
    const G = new Map();
    L.forEach((t, i) => G.set(top(i), (G.get(top(i)) || []).concat(t)));
    return [...G.values()]
      .filter(g => g.length > 1)
      .map(g => g.slice().sort())
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  };
  const SEED = '\u{1F331}';
  // The admin's mark: the script knows the admin's account (Code.gs adminAcct_: a 4th field 1 on its leaderboard
  // rows, admin: 1 in its load reply). markRow: whether a leaderboard row carries it. markHtml: the mark itself, plain
  // text after the name's element, outside its text (the name stays the account's name).
  const markRow = row => Array.isArray(row) && row[3] === 1;
  const markHtml = () => `<span class="amark" role="img" title="Admin" aria-label="Admin">${SEED}</span>`;
  // When it happened, as the player's clock says it (tz: minutes behind UTC, Date's getTimezoneOffset): this evening,
  // yesterday evening (afternoon, morning), else the date.
  const sorryWhen = (now, tz = 0) => {
    const loc = t => new Date(t - tz * 60000),
      f = loc(SORRY.FROM),
      day = t => Math.floor((t - tz * 60000) / 864e5),
      h = f.getUTCHours(),
      part = h >= 17 ? 'evening' : h >= 12 ? 'afternoon' : 'morning',
      d = day(now) - day(SORRY.FROM);
    if (d <= 0) return `This ${part}`;
    if (d === 1) return `Yesterday ${part}`;
    return `On ${f.getUTCDate()} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][f.getUTCMonth()]}`;
  };
  const sorryText = (name, now, tz) => ({
    t: `${sorryHi(name)} Sorry about your last run.`,
    p: `${sorryWhen(now, tz)} we adjusted how the app picks your questions, and some of it wasn't right yet: too many new genera came at once, and the questions didn't get easier after misses. It's fixed now. Sorry for the rough ride!`
  });

  // Two admin tabs in one browser share the stored draft. Each write carries _tab: {rev, seen}: its own revision and the
  // revision of the stored draft that tab had last seen. `revs` maps the revisions this tab wrote or took in to their drafts,
  // so the merge base is exactly the draft the other tab started from, even when both clicked before hearing of each other.
  // Returns null for a revision already taken in; an untagged draft (older admin page) merges against `saved`.
  function takeTab(revs, mine, saved, stored) {
    const t = stored._tab || {},
      other = Object.assign({}, stored);
    delete other._tab;
    if (t.rev && revs[t.rev]) return null;
    const m = mergeTabs(revs[t.seen] || saved, mine, other);
    if (t.rev) revs[t.rev] = other;
    return m;
  }

  // Pierre's curation and the photos per context (here, not in app.js, so the rules can be tested).
  const VIEWS = [
    ['wide', 'Colony'],
    ['medium', 'Close-up'],
    ['macro', 'Corallites']
  ];
  const allPhotos = g => VIEWS.flatMap(([v]) => (g.views[v] || []).map(p => ({...p, view: v})));
  // Editorial curation from curation.json (edited in admin.html): per genus, cover photo, featured photos
  // per view (in order), hidden photos and photos moved to another view. Hidden photos leave games too.
  // Candidates (data.json cand, not shown until approved) join a view when listed in add {photo: view}.
  function applyCuration(d, c) {
    // The Coral Finder book's crops are out of the app (copyrighted; docs/ARCHITECTURE.md "Photos"). curation.json still
    // names some (rule A1: never rewritten): those ids match no photo, so every step below drops them
    // (tests/nobook.test.js).
    // Excluded photos (exclude: {f: reason}) leave every list first: genera, lecture photos, candidates, comparisons.
    // So do the coral skeleton photos (data.json skel: 1, rule P6: the features cannot be seen properly;
    // tools/apply_skeletons.py; tests/skeletons.test.js).
    const X = (c && c.exclude) || {},
      keep = L => (L || []).filter(p => !X[p.f] && !p.skel);
    Object.values(d.gen).forEach(g =>
      ['views', 'more'].forEach(s =>
        Object.keys(g[s] || {}).forEach(v => {
          g[s][v] = keep(g[s][v]);
        })
      )
    );
    ['course', 'cand'].forEach(s =>
      Object.keys(d[s] || {}).forEach(n => {
        d[s][n] = keep(d[s][n]);
      })
    );
    if (d.cmp) d.cmp = keep(d.cmp);
    // "Several corals" photos Pierre marked as one coral (single: {f: 1}) are normal photos again (games and sheet).
    const ONE = (c && c.single) || {};
    if (Object.keys(ONE).length)
      Object.entries(d.gen).forEach(([n, g]) => {
        VIEWS.forEach(([v]) => {
          const L = (g.more || {})[v];
          if (!L) return;
          L.filter(p => ONE[p.f]).forEach(p => (g.views[v] = g.views[v] || []).push(p));
          g.more[v] = L.filter(p => !ONE[p.f]);
        });
        (d.course[n] || []).forEach(p => {
          if (ONE[p.f]) delete p.multi;
        });
      });
    // "Not this genus" (out: {f: 'cmp' | genus}) runs first for every genus, so a photo given to another genus
    // can be featured or picked as cover there; 'cmp' sends it to the look-alike comparison images (d.cmp).
    Object.entries((c && c.genera) || {}).forEach(([n, k]) => {
      const g = d.gen[n];
      if (!g) return;
      Object.entries(k.out || {}).forEach(([f, to]) => {
        let p = null,
          at = null;
        VIEWS.forEach(([v]) =>
          ['views', 'more'].forEach(s => {
            const L = (g[s] || {})[v] || [],
              i = L.findIndex(x => x.f === f);
            if (i >= 0) {
              p = L.splice(i, 1)[0];
              at = [s, v];
            }
          })
        );
        const ci = (d.course[n] || []).findIndex(x => x.f === f);
        if (ci >= 0) {
          p = d.course[n].splice(ci, 1)[0];
          at = ['course'];
        }
        // A candidate sent to another genus becomes a candidate there (shown once added in that genus).
        const ki = ((d.cand || {})[n] || []).findIndex(x => x.f === f);
        if (ki >= 0) {
          p = d.cand[n].splice(ki, 1)[0];
          at = ['cand'];
        }
        if (!p) return;
        if (to === 'cmp') (d.cmp = d.cmp || []).push({...p, g: [n]});
        else if (d.gen[to] && at[0] === 'course') (d.course[to] = d.course[to] || []).push(p);
        else if (d.gen[to] && at[0] === 'cand') ((d.cand = d.cand || {})[to] = d.cand[to] || []).push(p);
        else if (d.gen[to]) {
          const G = d.gen[to],
            S = (G[at[0]] = G[at[0]] || {});
          (S[at[1]] = S[at[1]] || []).push(p);
        }
      });
    });
    Object.entries((c && c.genera) || {}).forEach(([n, k]) => {
      const g = d.gen[n];
      if (!g) return;
      Object.entries(k.add || {}).forEach(([f, v]) => {
        const p = ((d.cand || {})[n] || []).find(x => x.f === f);
        if (p && VIEWS.some(([w]) => w === v)) (g.views[v] = g.views[v] || []).push(p);
      });
      const hide = new Set(k.hide || []),
        mv = k.move || {},
        feat = k.feat || {};
      const regroup = src => {
        const out = {};
        VIEWS.forEach(([v]) =>
          ((src || {})[v] || []).forEach(p => {
            if (hide.has(p.f)) return;
            const w = mv[p.f] || v;
            (out[w] = out[w] || []).push(p);
          })
        );
        return out;
      };
      const all = [...allPhotos(g), ...VIEWS.flatMap(([v]) => (g.more || {})[v] || []), ...(d.course[n] || [])];
      g.views = regroup(g.views);
      g.more = regroup(g.more);
      // Featured photos lead their view, so quick picks (comparisons, first photo of a view) use them too.
      Object.entries(g.views).forEach(([v, L]) => {
        const F = feat[v] || [];
        g.views[v] = [...F.map(f => L.find(p => p.f === f)).filter(Boolean), ...L.filter(p => !F.includes(p.f))];
      });
      if (d.course[n]) d.course[n] = d.course[n].filter(p => !hide.has(p.f)).map(p => (mv[p.f] ? {...p, v: mv[p.f]} : p));
      if (Object.keys(feat).length) g.feat = feat;
      const cv = k.cover && !hide.has(k.cover) && all.find(p => p.f === k.cover);
      if (cv) g.coverP = cv;
      // Zoom levels per genus (curation lv: 2 | 3, admin switch). 2 levels: the Closer photos join Colony, the Closer
      // view disappears; his Closer picks stay in curation.json, so switching back to 3 restores them.
      if (k.lv === 3) delete g.levels;
      if (k.lv === 2 && g.levels !== 2) {
        g.levels = 2;
        ['views', 'more'].forEach(s => {
          const S = g[s] || {};
          if ((S.medium || []).length) S.wide = [...(S.wide || []), ...S.medium];
          delete S.medium;
        });
        if (d.course[n]) d.course[n] = d.course[n].map(p => (p.v === 'medium' ? {...p, v: 'wide'} : p));
      }
    });
  }
  // Photos per context (applySlots; docs/ARCHITECTURE.md "Photos per context"). Every photo kept is used, field and IMR
  // lecture photos alike. Per genus and view, one order whoever took the photo (rule P1: no source priority): by quality,
  // Poor last, then easyRank's ties (the licence where an order allows it, then a fixed hash of the file name, so
  // data.json's order, his own photos first, never decides). Sheet = 3 featured + the next ones in that order (6 in all);
  // games = one list, every photo kept (the featured first, then that order without the licence: the players' answers
  // rate them); Coral ID Key (needs variety) = featured + 5 more photos in that order, a different observation each
  // first. Pierre's picks (feat, hide, quality, use) always win; Claude's suggestions (picks.json feat) come next, then
  // quality. curation.json "use" {f: 'ref'|'game'} keeps a photo on the sheet only or in games only. Nothing is written
  // back: photos left out simply stay unused.
  const CAP = {feat: 3, sheet: 6, inat: 5};
  // A Coral Finder book crop's id (<genus>-cf-<page>-<tag>). The crops are out of the app and the repository;
  // curation.json still names some (rule A1: never rewritten), ids that match no photo.
  const cfCrop = f => /^[a-z]+-cf-\d/.test(f || '');
  // The automatic rating never calls an IMR lecture photo Poor (it misjudges slide images; rule P1: an IMR photo is
  // always evaluated); only Pierre's rating can (autoQ).
  // o.picks = picks.json (Claude's suggested featured photos), o.autoq = quality.json q (automatic rating).
  function applySlots(d, c, o = {}) {
    const AUTOQ = o.autoq || {},
      autoQ = f => {
        const a = AUTOQ[f] || 2;
        return a === 1 && /^imrl?-/.test(f) ? 2 : a;
      };
    const qualOf = (c, f) => ((c && c.quality) || {})[f] || autoQ(f);
    const use = (c && c.use) || {},
      sug = (o.picks || {}).feat || {};
    // k photos from L in order, a different observation each time when possible.
    const take = (L, k) => {
      const out = [],
        seen = new Set();
      [true, false].forEach(fresh =>
        L.forEach(p => {
          if (out.length < k && !out.includes(p) && (!fresh || !seen.has(p.o || p.f))) {
            out.push(p);
            seen.add(p.o || p.f);
          }
        })
      );
      return out;
    };
    const fill = (L, extra, k) =>
      L.length >= k
        ? L
        : [
            ...L,
            ...take(
              extra.filter(p => !L.includes(p)),
              k - L.length
            )
          ];
    Object.entries(d.gen).forEach(([n, g]) => {
      const course = (d.course[n] || []).map(p => ({...p, view: p.v === 'medium' && g.levels === 2 ? 'macro' : p.v}));
      g.sl = {};
      VIEWS.forEach(([v]) => {
        const field = (g.views[v] || []).filter(p => !p.multi),
          q = p => qualOf(c, p.f),
          // By quality (the higher first, Poor last), whoever took the photo (rule P1), then easyRank's ties: an open
          // licence or his own first (rightsRank), then the file name's hash, for the sheet, the featured photos and
          // the Coral ID Key. The game list keeps the quality order alone (byQ0, no licence), its featured lead
          // included, so the draw's ties (model.js photoSet's variety cut, which follows the list) never read a licence.
          // A coral photo has no judged ease nor reference tags: easyRank's first keys are equal for all.
          byQ0 = L => easyRank(L, p => -q(p), false),
          byQr = L => easyRank(L, p => -q(p), true);
        const all = [...field, ...course.filter(p => p.view === v && !p.multi)].filter(p => use[p.f] !== 'game');
        // Sheet order: by quality, Poor photos last, never a Poor photo while better ones exist.
        // Featured = always the first 3: his pinned photos, then the best remaining ones.
        // A pin or a suggestion naming no photo (a removed one: a Coral Finder book crop) is dropped.
        const slot = byQ => {
          const ranked = byQ(all);
          const find = f => all.find(p => p.f === f);
          const pin = ((g.feat || {})[v] || []).map(find).filter(Boolean),
            hint = ((sug[n] || {})[v] || []).map(find).filter(Boolean);
          const pool = [...hint, ...ranked].filter(p => !pin.includes(p)),
            k = CAP.feat - Math.min(pin.length, CAP.feat);
          const feat = [
            ...pin.slice(0, CAP.feat),
            ...fill(
              take(
                pool.filter(p => q(p) !== 1),
                k
              ),
              pool,
              k
            )
          ];
          return {ranked, feat};
        };
        const {ranked, feat} = slot(byQr),
          feat0 = slot(byQ0).feat;
        // Sheet: strictly the first 6 per view in the admin order, the 3 featured then the next 3 (games use them all).
        const more = ranked.filter(p => !feat.includes(p)).slice(0, CAP.sheet - feat.length);
        // Games: field photos and IMR lecture photos, never multi-coral photos.
        const gm = byQ0([...field, ...course.filter(p => p.view === v && !p.multi)].filter(p => use[p.f] !== 'ref'));
        // One list per view (docs/LEARNING.md "Hierarchical photo Elo"): the featured game photos first, then the
        // others by quality, Poor last.
        const lead = feat0.filter(p => gm.includes(p));
        g.sl[v] = {
          feat,
          more,
          game: [...lead, ...gm.filter(p => !lead.includes(p))],
          idkey: [
            ...feat,
            ...take(
              ranked.filter(p => !feat.includes(p)),
              CAP.inat
            )
          ]
        };
        // Featured photos lead their view, so every "first photo of the view" (Look-alikes, Compare, Lab, home) uses them;
        // the rest follow in the same order (byQr), never data.json's, which lists his own photos first (rule P1).
        if (g.views[v]) g.views[v] = [...feat.filter(p => g.views[v].includes(p)), ...byQr(g.views[v].filter(p => !feat.includes(p)))];
      });
    });
  }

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

  // The first-launch question (docs/LEARNING.md "The first-launch question" and its fallback test; docs/spec/cards.md
  // "The record" and "The fallback card"): a forced choice among three that initialises a few variables of the model,
  // never a coded path (v.p, the level playerStart shrinks towards; v.basics, the basics module offered first). Each
  // subject asks its own (SUBJECTS start), stored in reefid-sync-<subject>-start (startKey) as {c, t, at, via, w, v,
  // hd, fb, h}. Inferred silently from ASK answers on (startInfer). The fallback (startCheck) reads the answers after
  // the choice (w) at AT answers only, against the band the answer predicts: 'lo' below its floor with one-sided
  // confidence ZL or the opening hold fired; 'hi' with MET units met, above its ceiling with confidence Z, the
  // first-answer level (levelFit) above it too.
  const CHOICE = {
    ASK: 50,
    AT: [40, 60], // the checkpoints of the fallback window (answers after the choice); the window ends at the last
    Z: 1.96,
    ZL: 0.84, // "lower": one-sided 80%
    MET: 10, // the slate genera met before a 'hi' verdict: the same as the open-all offer's (model.js INTRO.OFFER.MET)
    // [id, variables], in order from the lowest level to the highest (startBand); their words per subject: SUBJECTS start.
    opts: [
      ['new', {p: 0, basics: 1}],
      ['imr', {p: 0.5, basics: 0}],
      ['know', {p: 1.25, basics: 0}]
    ]
  };
  const startOpt = c => CHOICE.opts.find(o => o[0] === c) || null;
  // The variables of a choice (none yet, or an unknown one: the default player's).
  const startVars = c => (startOpt(c) || CHOICE.opts[0])[1];
  // The band of levels an answer predicts: [floor, ceiling], the edges midway between its prior and its neighbours'.
  function startBand(c) {
    const i = CHOICE.opts.findIndex(o => o[0] === c),
      p = j => CHOICE.opts[j][1].p;
    return [i > 0 ? (p(i - 1) + p(i)) / 2 : -Infinity, i >= 0 && i < CHOICE.opts.length - 1 ? (p(i) + p(i + 1)) / 2 : Infinity];
  }
  // The level that best explains answers A ([difficulty, guess rate, right]) on the ability scale (the app's
  // g + (1 - g) sigmoid(level - difficulty)), searched over ELO.lo..hi, and its standard error 1 / sqrt(information).
  const stSig = x => 1 / (1 + Math.exp(-x));
  const stP = (th, d, g) => g + (1 - g) * stSig(th - d);
  const stInfo = (th, d, g) => {
    const q = stSig(th - d),
      pr = stP(th, d, g);
    return ((1 - g) * q * (1 - q)) ** 2 / Math.max(1e-9, pr * (1 - pr));
  };
  const stSe = (th, A) =>
    1 /
    Math.sqrt(
      Math.max(
        1e-9,
        A.reduce((t, a) => t + stInfo(th, a[0], a[1]), 0)
      )
    );
  function levelFit(A) {
    let best = -Infinity,
      bt = 0;
    for (let i = 0, lo = -1.5, hi = 3; lo + i * 0.02 <= hi + 1e-9; i++) {
      const th = lo + i * 0.02,
        ll = A.reduce((t, a) => t + Math.log(a[2] ? stP(th, a[0], a[1]) : 1 - stP(th, a[0], a[1])), 0);
      if (ll > best) ((best = ll), (bt = th));
    }
    return [Math.round(bt * 100) / 100, stSe(bt, A)];
  }
  // The verdict at a checkpoint (AT: 40 or 60 answers after the choice), null between them and when consistent: 'lo'
  // or 'hi' (above: the opening hold alone is enough for 'lo'). w: the window's answers [d, g, right, first]; lv: the
  // global level now; met: the slate genera met; held: the opening hold fired in the window.
  function startCheck(w, c, lv, met, held) {
    const n = (w || []).length;
    if (!CHOICE.AT.includes(n) || !startOpt(c) || typeof lv !== 'number') return null;
    const [floor, ceil] = startBand(c),
      se = stSe(lv, w),
      z = CHOICE.Z;
    if (isFinite(floor) && (held || lv + CHOICE.ZL * se < floor)) return 'lo';
    if (met < CHOICE.MET || lv - z * se <= ceil) return null;
    // The guard: the first answers on each genus above the ceiling too (never a trigger on their own).
    const F = w.filter(a => a[3]);
    return F.length && levelFit(F)[0] > ceil ? 'hi' : null;
  }
  // The choices a fallback card offers: below the current one ('lo') or above it ('hi').
  const startNext = (c, dir) => {
    const i = CHOICE.opts.findIndex(o => o[0] === c);
    return (dir === 'lo' ? CHOICE.opts.slice(0, Math.max(0, i)).reverse() : CHOICE.opts.slice(i + 1)).map(o => o[0]);
  };
  // An existing player with ASK answers or more is not asked: the choice is inferred from their global level (the Elo
  // over all their answers, LEVEL), the choice whose starting level W x p is nearest (midpoints: under 0.2 new, under 0.7
  // imr, else know). Shown as "inferred" in the admin's player journey.
  function startInfer(P) {
    const G = (P || {})[LEVEL],
      t = G && typeof G.th === 'number' ? G.th : 0;
    return CHOICE.opts.reduce((b, o) => (Math.abs(START.W * o[1].p - t) < Math.abs(START.W * b[1].p - t) ? o : b))[0];
  }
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

  // Achievements (docs/spec/achievements.md "Achievements"): learning milestones only, never time or days played (rule
  // L8), plus the Contributions (kind 'contrib', at the end: reports sent). Each [id, title, description, tier (1
  // bronze, 2 silver, 3 gold), icon (its family), test] tests a snapshot the app builds (app.js achSnap): {total, met,
  // q: [genera at Open Water (>= 50%), Advanced (>= 80%), Divemaster (>= 85%, DOM.EX) or above; model.js MASTERY],
  // learned (Instructor), pct, streak (best run of right answers), duel, cor, hard, elo (0 until progress.js ELO_MIN),
  // group (an IMR lecture group fully learned), bonus (bonus genera met), basics (Coral basics done), fb (reports
  // counted, contribAdd), ult (whether the subject's ultimate exam is passed, null for a subject without one)}. An optional
  // eighth field, hint, hides an achievement until it is earned: its list shows "Hidden achievement" and the hint instead
  // of its title and description (progress.js viewAch).
  // achTop: one rule for every subject's 100% achievement (pct100, fpct100, sspct100; rule S1). A subject with an ultimate
  // exam (the snapshot's ult a boolean: its score tree in play, model.js ultTree) earns it exactly when the exam is passed
  // (the level record's um, model.js ultAnswer): that exam is the only way from 99% to 100% (Q395, Pierre, 2026-11-18:
  // «oui»; score.js ultPct). The pass itself is tested, not the %: an exam goes on whatever the % does meanwhile, so it can
  // pass with the % before the cap under 99, and the % shown is then under 100. A subject without one (ult null: the corals, a flat list of genera with no species; a tree subject whose tree is
  // not in play yet) earns it on its own terms, rest(s).
  const achTop = rest => s => (typeof s.ult === 'boolean' ? s.ult : !!rest(s));
  const achOf = ([id, title, desc, tier, icon, test, kind = 'learn', hint]) => ({
    id,
    title,
    desc,
    tier,
    icon,
    test,
    kind,
    ...(hint ? {hint} : {})
  });
  const ACH = [
    ['met10', 'Explorer', 'Met 10 genera', 1, '🧭', s => s.met >= 10],
    ['met20', 'Wide eyes', 'Met 20 genera', 1, '🧭', s => s.met >= 20],
    ['metall', 'Whole slate', 'Met every genus of the list', 2, '🧭', s => s.total && s.met >= s.total],
    ['q25a', 'Open Water: 5 genera', '5 genera at Open Water level or above (50%+)', 1, '🌱', s => s.q[0] >= 5],
    ['q25b', 'Open Water: 10 genera', '10 genera at Open Water level or above', 1, '🌱', s => s.q[0] >= 10],
    ['q25c', 'Open Water: 20 genera', '20 genera at Open Water level or above', 2, '🌱', s => s.q[0] >= 20],
    ['q50a', 'Advanced: 5 genera', '5 genera at Advanced level or above (80%+)', 1, '🌿', s => s.q[1] >= 5],
    ['q50b', 'Advanced: 10 genera', '10 genera at Advanced level or above', 2, '🌿', s => s.q[1] >= 10],
    ['q50c', 'Advanced: 20 genera', '20 genera at Advanced level or above', 2, '🌿', s => s.q[1] >= 20],
    ['q75a', 'Divemaster: 5 genera', '5 genera at Divemaster level or above (85%: their mastery exam is on)', 2, '🪸', s => s.q[2] >= 5],
    ['q75b', 'Divemaster: 10 genera', '10 genera at Divemaster level or above', 2, '🪸', s => s.q[2] >= 10],
    ['learn1', 'First Instructor', "You passed a genus's mastery exam: you could teach it", 2, '🎓', s => s.learned >= 1],
    ['learn5', 'Instructor: 5 genera', 'Mastery exam passed on 5 genera', 3, '🎓', s => s.learned >= 5],
    ['learn10', 'Instructor: 10 genera', 'Mastery exam passed on 10 genera', 3, '🎓', s => s.learned >= 10],
    ['learn20', 'Instructor: 20 genera', 'Mastery exam passed on 20 genera', 3, '🎓', s => s.learned >= 20],
    ['learnall', 'Coral master', 'You know every genus of the list for sure', 3, '👑', s => s.total && s.learned >= s.total],
    ['pct5', 'First steps', '5% progress', 1, '📈', s => s.pct >= 5],
    ['pct10', 'On the way', '10% progress', 1, '📈', s => s.pct >= 10],
    ['pct25', 'A quarter', '25% progress', 2, '📈', s => s.pct >= 25],
    ['pct50', 'Half the slate', '50% progress', 2, '📈', s => s.pct >= 50],
    ['pct75', 'Three quarters', '75% progress', 3, '📈', s => s.pct >= 75],
    ['pct100', 'Complete', '100% progress', 3, '📈', achTop(s => s.pct >= 100)],
    ['run10', 'On a roll', '10 right in a row in the Quiz: your eye is getting sharp', 1, '🔥', s => s.streak >= 10],
    ['run25', 'Unstoppable', '25 right in a row in the Quiz: a sharp eye', 2, '🔥', s => s.streak >= 25],
    ['duel', 'Look-alike slayer', 'You told two look-alikes apart', 1, '⚔️', s => s.duel],
    ['cor', 'Corallite reader', 'You named a genus from its corallites alone', 1, '🔬', s => s.cor],
    ['hard', 'Sharp eye', 'You named a photo most players miss, in the Quiz', 2, '🎯', s => s.hard],
    ['elo1100', 'Elo 1100', 'Reached an Elo of 1100', 1, '⭐', s => s.elo >= 1100],
    ['elo1200', 'Elo 1200', 'Reached an Elo of 1200', 2, '⭐', s => s.elo >= 1200],
    ['elo1300', 'Elo 1300', 'Reached an Elo of 1300', 3, '⭐', s => s.elo >= 1300],
    ['elo1400', 'Elo 1400', 'Reached an Elo of 1400', 3, '🌟', s => s.elo >= 1400],
    ['group', 'Group complete', `You know a whole ${ORG.lecture} group`, 3, '🧩', s => s.group],
    ['bonus', 'Off the list', `You met a bonus genus, off the ${ORG.list}`, 2, '🔓', s => s.bonus >= 1],
    // Coral basics done: every step of the module seen (proto/basics.js), a
    // learning milestone like the others (the words the ID tips use), reached in about 5 minutes by those who take it.
    ['basics', 'Coral basics', 'You know the words the ID tips use: polyp, corallite, septa, walls, growth forms', 1, '📖', s => s.basics],
    // Contributions: a family of its own, apart from the learning ones above, for the players who send reports and
    // feedback, to encourage it and show it is taken seriously. kind 'contrib': never in the learning
    // count (progress.js badge, viewAch), every tier pops up right after the report that earns it (progress.js achCheck).
    // s.fb = reports counted (contribAdd).
    ['fb1', 'First feedback', 'You sent your first report. Every report is read: thank you!', 1, '💬', s => s.fb >= 1, 'contrib'],
    ['fb5', 'Helping hand', '5 reports sent: you are making the app better', 2, '💬', s => s.fb >= 5, 'contrib'],
    ['fb10', 'Co-author', '10 reports sent: the app owes you a lot', 3, '💬', s => s.fb >= 10, 'contrib']
  ].map(achOf);
  // The fish achievements (docs/LEARNING.md "Fish achievements, around the global score"). Learning milestones only
  // (rule L8), tested on the fish snapshot (progress.js achSnap: the same fields over the fish slate; core = the IMR
  // course's families; circ = each circle's families, Advanced or above counted; sets.sci = scientific genera at Open
  // Water or above, setsAdv.sci at Advanced or above; pct = the global fish score, treeScore's %), in the shared record
  // under ids starting with f, so a fish achievement never counts in the corals' (SUBJECTS achs). Names short, fun and
  // diver-flavoured; descriptions plain and exact. fpct25 is retired: the recount (progress.js ACH_V, achMigrate)
  // removes it from every record. Timing simulated with the real fish game (tools/learnsim.js --subject fish --ach).
  const FISH_ACH = [
    // Fish basics done: every step of the module seen (proto/fishbasics.js; its feat SUBJECTS fish basics.feat, read by
    // progress.js achSnap), the twin of the corals' "Basics" (one 📖 bronze). A learning milestone like the others, earned
    // by finishing the module (a fixed number of screens), never after a number of answers or an amount of time; not in
    // ACH_LEARN (nothing takes it back).
    [
      'fbasics',
      'Fin to tail',
      'You know what to look at first on a reef fish: body shape, the groups, fins, tails and markings',
      1,
      '📖',
      s => s.basics
    ],
    ['fmet5', 'Meet the neighbours', 'Met 5 fish families', 1, '🧭', s => s.met >= 5],
    ['fmetcore', 'Roll call', `Met every family of the ${ORG.course}`, 2, '🧭', s => s.core.total && s.core.met >= s.core.total],
    ['fmetall', 'Full logbook', 'Met every fish family in the game', 2, '🧭', s => s.total && s.met >= s.total],
    ['fq50a', 'Certified', '5 families at Open Water level or above (50%+)', 1, '🌱', s => s.q[0] >= 5],
    ['fq50b', "School's in", '20 families at Open Water level or above', 2, '🌱', s => s.q[0] >= 20],
    ['fq80a', 'Night diver', '5 families at Advanced level or above (80%+)', 1, '🌿', s => s.q[1] >= 5],
    ['fq80b', 'Deep diver', '15 families at Advanced level or above', 2, '🌿', s => s.q[1] >= 15],
    ['fq95a', 'Dive guide', '5 families at Divemaster level or above (85%: their mastery exam is on)', 2, '🐠', s => s.q[2] >= 5],
    ['flearn1', 'First briefing', "You passed a family's mastery exam: you could teach it", 2, '🎓', s => s.learned >= 1],
    ['flearn10', 'Course director', 'Mastery exam passed on 10 families', 3, '🎓', s => s.learned >= 10],
    ['flearn30', 'Fish whisperer', 'Mastery exam passed on 30 families', 3, '🎓', s => s.learned >= 30],
    // The circles (the IMR course's families, those that open right after them, those beyond the course).
    [
      'fcoreadv',
      'House reef',
      `Every family of the ${ORG.course} at Advanced level or above (80%+)`,
      2,
      '🗺️',
      s => s.core.total && s.core.adv >= s.core.total
    ],
    [
      'fc2',
      'Supporting cast',
      `Every family that opens right after the ${ORG.course}’s at Advanced level or above`,
      2,
      '🗺️',
      s => !!(s.circ && s.circ[1] && s.circ[1].total && s.circ[1].adv >= s.circ[1].total)
    ],
    [
      'fc3adv',
      'Muck diver',
      `20 families beyond the ${ORG.course} at Advanced level or above`,
      3,
      '🗺️',
      s => !!(s.circ && s.circ[2] && s.circ[2].adv >= 20)
    ],
    [
      'flearncore',
      'Transect master',
      `You know every family of the ${ORG.course} for sure`,
      3,
      '👑',
      s => s.core.total && s.core.learned >= s.core.total
    ],
    // The global fish score (treeScore), every 10 points; 50% is the families' anchor.
    ['fpct10', 'Giant stride', '10% fish progress', 1, '📈', s => s.pct >= 10],
    ['fpct20', 'Bubble trail', '20% fish progress', 1, '📈', s => s.pct >= 20],
    ['fpct30', 'Reef crest', '30% fish progress', 2, '📈', s => s.pct >= 30],
    ['fpct40', 'Down the wall', '40% fish progress', 2, '📈', s => s.pct >= 40],
    ['fpct50', 'Family reunion', '50% fish progress: what knowing every family for sure is worth', 3, '📈', s => s.pct >= 50],
    ['fpct60', 'Blue water', '60% fish progress', 3, '📈', s => s.pct >= 60],
    // 70% needs the species by their scientific names (families, genera and common names top out lower; Q259-Q264, the
    // name Q299).
    ['fpct70', 'Twilight zone', '70% fish progress', 3, '📈', s => s.pct >= 70],
    // 100%, "Fish god" (Q395, «oui», REE-30; the name: docs/FISH_PATH.md, 2026-11-04, every name of every species): earned
    // exactly when the ultimate exam is passed (achTop), the only way from 99% to 100%. Hidden until then, with a
    // mysterious hint (Pierre, 2026-11-26 13:38 Manila, on the exam announced: «Il peut même être visualisé sous la forme
    // d'un succès caché mais avec un hover text un peu mystérieux ^^»). Not in ACH_LEARN: a pass is never taken back.
    [
      'fpct100',
      'Fish god',
      '100% fish progress: you passed the ultimate exam',
      3,
      '🔱',
      achTop(s => s.pct >= 100),
      'learn',
      'Past 99%, one last trial waits in the deep. Few divers have ever come back from it.'
    ],
    // The scientific genera (an opt-in set, SUBJECTS optin sci).
    [
      'fsci5',
      'Latin lessons',
      '5 scientific genera at Open Water level or above: you can name them as EventMeasure does',
      2,
      '🏷️',
      s => (s.sets.sci || 0) >= 5
    ],
    ['fgen20', 'Name dropper', '20 scientific genera at Advanced level or above (80%+)', 2, '🏷️', s => ((s.setsAdv || {}).sci || 0) >= 20],
    ['fgen60', 'Walking field guide', '60 scientific genera at Advanced level or above', 3, '🏷️', s => ((s.setsAdv || {}).sci || 0) >= 60],
    // The species named by a common name: a species named at Advanced, its common-name unit's bar at 80%.
    ['fsp1', 'First name terms', 'A species at Advanced level (80%+) by its common name', 1, '🐟', s => ((s.setsAdv || {}).sp || 0) >= 1],
    ['fsp10', 'Name tags', '10 species at Advanced level or above by their common names', 2, '🐟', s => ((s.setsAdv || {}).sp || 0) >= 10],
    [
      'fsp50',
      'Fish ID nerd',
      '50 species at Advanced level or above by their common names',
      3,
      '🐟',
      s => ((s.setsAdv || {}).sp || 0) >= 50
    ],
    // The species named by their scientific names (docs/reviews/2026-11-18-species-step2-plan.md §2.6): named once the
    // scientific name's bar reaches Advanced (Q262); the names Q299's.
    ['fspsci1', 'Binomial', 'A species at Advanced level (80%+) by its scientific name', 1, '🏷️', s => ((s.setsAdv || {}).ssp || 0) >= 1],
    [
      'fboth25',
      'Bilingual',
      '25 species at Advanced level or above by both their common and scientific names',
      2,
      '🐟',
      s => (s.both || 0) >= 25
    ],
    [
      'fdauin20',
      'Local legend',
      `Dauin's top 20 (the 20 species of the ${ORG.course}'s families most seen around Dauin) at Advanced level or above by their scientific names`,
      3,
      '🗺️',
      s => !!(s.top && s.top.total && s.top.adv >= s.top.total)
    ],
    // The twenty species most seen around Dauin across every circle (the species snapshot's usual, from huntDef), each at
    // Advanced level or above by its common name: the fish's other half of Dauin's top, beside the circle-1 one by
    // scientific names above (docs/decisions/2026-12-04-fish-hunts.md).
    [
      'fusual',
      'Usual suspects',
      "Dauin's 20 most seen species, whatever their circle, at Advanced level or above by their common names",
      3,
      '🗺️',
      s => !!(s.usual && s.usual.total && s.usual.adv >= s.usual.total)
    ]
  ].map(achOf);
  // The sea slug achievements, modelled on FISH_ACH over the sea slugs' own structure: genera met, genera at each level,
  // families with every genus at Advanced, the taxonomic groups (the nudibranchs first), the first circle, the sea slug %
  // every 10 points, the species by their scientific names.
  // Learning milestones only, never time (rule L8), tested on the sea slug snapshot (progress.js achSnap: met, q, learned
  // over its genera; circ, each circle's genera; fam, its families with every genus at Advanced or above; tax, each
  // taxonomic group of the tree's taxa, its genera met and at Advanced or above; pct, its headline %; setsAdv.ssp, its
  // species at Advanced or above by their scientific names; top, its stars; basics, Sea slug basics done), in the shared record
  // under ids starting with ss. SEA_NUDI: the nudibranchs' taxonomic groups (seaslug.json taxa groups 1 and 2,
  // Nudibranchia · Doridina and · Cladobranchia; tests/seaslugach.test.js checks it against the file).
  const SEA_NUDI = [1, 2],
    seaTax = (s, f) => ((s && s.tax) || []).filter(f),
    seaPct = (id, p, name, tier) => [id, name, p + '% sea slug progress', tier, '📈', s => s.pct >= p],
    seaSp = (id, k, name, desc, tier) => [id, name, desc, tier, '🏷️', s => ((s.setsAdv || {}).ssp || 0) >= k];
  const SEASLUG_ACH = [
    // Sea slug basics done: every step of the module seen (proto/seaslugbasics.js; its feat SUBJECTS seaslug basics.feat,
    // read by progress.js achSnap as the fish's and the corals' are), the twin of the fish's "Fin to tail" (fbasics) and the
    // corals' "Coral basics" (one 📖 bronze). Earned by finishing the module (four steps), never after a number of answers
    // or an amount of time (rule L8); not in ACH_LEARN (nothing takes it back).
    [
      'ssbasics',
      'Horns to gills',
      'You know what to look at first on a sea slug: rhinophores, gills and cerata, and the groups they tell apart',
      1,
      '📖',
      s => s.basics
    ],
    ['ssmet5', 'Slug spotter', 'Met 5 sea slug genera', 1, '🧭', s => s.met >= 5],
    ['ssmetall', 'Muck stick', 'Met every sea slug genus in the game', 2, '🧭', s => s.total && s.met >= s.total],
    ['ssq50', 'Rhinophore reader', '10 genera at Open Water level or above (50%+)', 1, '🌱', s => s.q[0] >= 10],
    ['ssq80', 'Macro lens', '10 genera at Advanced level or above (80%+)', 1, '🌿', s => s.q[1] >= 10],
    ['ssq95', 'Slug guide', '5 genera at Divemaster level or above (85%: their mastery exam is on)', 2, '🐌', s => s.q[2] >= 5],
    ['sslearn1', 'Slug whisperer', "You passed a genus's mastery exam: you could teach it", 2, '🎓', s => s.learned >= 1],
    ['ssfam5', 'Family portraits', '5 families with every genus at Advanced level or above (80%+)', 2, '🌳', s => (s.fam || 0) >= 5],
    [
      'ssc1adv',
      'Greatest hits',
      'Every genus the quiz opens first (the most seen in the Philippines) at Advanced level or above',
      2,
      '🗺️',
      s => !!(s.circ && s.circ[0] && s.circ[0].total && s.circ[0].adv >= s.circ[0].total)
    ],
    [
      'ssnudi',
      'Naked gills',
      'Every nudibranch genus (Doridina and Cladobranchia) at Advanced level or above',
      3,
      '🔬',
      s => {
        const L = seaTax(s, t => SEA_NUDI.includes(t.n));
        return L.length > 0 && L.every(t => t.total && t.adv >= t.total);
      }
    ],
    [
      'ssother',
      'Beyond nudibranchs',
      'A genus of each other group (Sacoglossa, Cephalaspidea, Aplysiida, Pleurobranchida) at Advanced level or above',
      2,
      '🔬',
      s => {
        const L = seaTax(s, t => !SEA_NUDI.includes(t.n) && t.total);
        return L.length > 0 && L.every(t => t.adv >= 1);
      }
    ],
    seaPct('sspct10', 10, 'Slow and steady', 1),
    seaPct('sspct20', 20, 'Slime trail', 1),
    seaPct('sspct30', 30, 'Colour chart', 2),
    seaPct('sspct40', 40, 'Torch light', 2),
    seaPct('sspct50', 50, 'Half the reef', 3),
    // Beyond 50%, every 10 points up to 100%, as the corals' (pct75, pct100) and the fish's (fpct60) climb: the sea slug
    // % is the mean of the genera's bars (their species are not in it), so 100% needs every genus learned (names and
    // tiers: docs/decisions/2026-11-18-seaslug-achievements-high.md).
    seaPct('sspct60', 60, 'Gill and frill', 3),
    seaPct('sspct70', 70, 'Muck magnet', 3),
    seaPct('sspct80', 80, 'Slug savant', 3),
    seaPct('sspct90', 90, 'Nudibranch nerd', 3),
    // 100%: every subject's 100% follows one rule (achTop). The sea slugs' app plays their score tree
    // (docs/decisions/2026-12-04-seaslug-score-switch.md), so their ultimate exam earns it, as the fish's earns fpct100,
    // hidden until then behind a hint, as fpct100 (the same words of Pierre's, for every subject that reaches species).
    // Without their tree in play (ult null), its own terms: 100% rounded with every genus learned (77 learned and one at
    // 95% make 100). In ACH_LEARN: one earned on those terms goes with a learned mark; a pass never goes (um stays).
    [
      'sspct100',
      'Every last slug',
      '100% sea slug progress: you passed the ultimate exam',
      3,
      '📈',
      achTop(s => s.pct >= 100 && s.total > 0 && s.learned >= s.total),
      'learn',
      'Past 99%, one last trial waits under the last ledge. Few slug hunters have ever come back from it.'
    ],
    // The species by their scientific names (a genus at Advanced brings its own), each named once its bar reaches
    // Advanced, as the fish's fspsci1 (decision: docs/decisions/2026-11-24-seaslug-species-achievements.md). Species bars
    // climb slowly, so the ladder has two more rungs, at 5 and 25 (decision: docs/decisions/2026-12-02-seaslug-species-ladder.md).
    seaSp('sssp1', 1, 'Down to species', 'A species at Advanced level (80%+) by its scientific name', 1),
    seaSp('sssp5', 5, 'Gill five', '5 species at Advanced level or above by their scientific names', 1),
    seaSp('sssp10', 10, 'Species sleuth', '10 species at Advanced level or above by their scientific names', 2),
    seaSp('sssp25', 25, 'Quarter slugger', '25 species at Advanced level or above by their scientific names', 2),
    seaSp('sssp50', 50, 'Fifty shades of slug', '50 species at Advanced level or above by their scientific names', 3),
    // The stars set (seaslug.json species star; UNITS top): every star at Advanced by its scientific name.
    [
      'ssstars',
      'Star struck',
      'Every star species (the sea slugs most read and written about online) at Advanced level or above by its scientific name',
      3,
      '✨',
      s => !!(s.top && s.top.total && s.top.adv >= s.top.total)
    ]
  ].map(achOf);
  // The hunts (kind 'hunt'; docs/spec/achievements.md "Hunts", docs/decisions/2026-12-04-fish-hunts.md): harder, specific
  // learning milestones kept apart from the subject's list and out of the badge's count. One rule for every tree subject,
  // reading what its data declares (rule S1): a hunt for each declared species look-alike pair, for the young that look
  // nothing like the adult, for the sexes and colour phases, and for the species least seen near Dauin. A subject that
  // declares none of a kind gets none of it, and no subject is named here.
  // huntDef(F, X) is the declared data as plain values, from a subject's file F (fish.json with the editor's edits) and its
  // units X (app.js treeGenera): pairs [{key, name, desc, circle, a, b}], with a and b {units: {cn, sci} (the species'
  // units by kind of name), files (the distinct photos of the stage that resembles)}; young [{units, files}] (a source says
  // the young look clearly different; their juvenile photos); phased [{units, ph: [files, files]}] (the two phases with the
  // most photos among the sexes and colour phases); rare [{units}] (the HUNT.RARE species seen by the fewest observers near
  // Dauin, of those seen there); usual [unit] (the HUNT.USUAL species by common name seen by the most). Null without data.
  const HUNT = {FILES: 3, YOUNG: 2, PHASE: 2, PAIRS: 5, BABY: [10, 30], PHASED: 10, USUAL: 20, RARE: 10};
  // The pairs a subject's file declares, each unordered pair once, from its file alone (ok(id) keeps the species that may
  // be hunted: the ones with a unit): the pairs of F.lookalikes, each with its words in hunt, then the species' own look
  // rows; [{key, name, desc, circle, a, b, st: {a, b}}], a side with no stage given counting every photo. The id of an
  // achievement is 20 lowercase letters and digits at most (the sheet counts only those, achs_): a pair's key is its own
  // id when it fits, else a hash of its two species. Without hunt words, a plain wording from the species' names.
  function huntPairs(F, ok = () => true) {
    const by = new Map(((F && F.species) || []).map(s => [s.id, s])),
      out = [],
      seen = new Set();
    const add = (a, b, key, st, hunt) => {
      const k = [a, b].sort().join('-');
      if (a === b || seen.has(k) || !by.has(a) || !by.has(b) || !ok(a) || !ok(b)) return;
      seen.add(k);
      const nm = id => {
        const s = by.get(id);
        return (((s.cn || [])[0] || [])[0] || s.common || s.name) + '';
      };
      out.push({
        key: /^[a-z0-9]{1,12}$/.test(key) ? key : hash53(k).slice(0, 10),
        name: (hunt && hunt.name) || `${nm(a)} or ${nm(b)}`,
        desc: (hunt && hunt.desc) || `You tell the ${nm(a)} from the ${nm(b)}`,
        circle: Math.max(by.get(a).circle || 1, by.get(b).circle || 1),
        a,
        b,
        st: {a: st.a, b: st.b}
      });
    };
    ((F && F.lookalikes) || []).forEach(r => add(r.a, r.b, String(r.id || '').toLowerCase(), r.st || {}, r.hunt));
    ((F && F.species) || []).forEach(s =>
      (s.look || []).forEach(row => {
        const o = Array.isArray(row) ? row[0] : row;
        if (typeof o === 'string') add(s.id, o, '', {}, null);
      })
    );
    return out;
  }
  // huntSteps is huntDef as a generator that yields every few species, so the app builds it in small idle slices (app.js
  // huntSoon) instead of one long task; huntDef runs it to its end.
  function huntDef(F, X) {
    const g = huntSteps(F, X);
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  }
  function* huntSteps(F, X) {
    if (!F || !X || !X.gen) return null;
    const by = new Map((F.species || []).map(s => [s.id, s])),
      units = {},
      fams = {};
    [
      ['cn', X.spl],
      ['sci', X.ssl]
    ].forEach(([k, L]) =>
      (L || []).forEach(u => {
        const g = X.gen[u];
        if (g && g.sp) (units[g.sp] = units[g.sp] || {})[k] = u;
      })
    );
    // The photos of a species by file, with their phase: its units' views and its family's (the family's others are the
    // species' own photos taken as the family's), and the player's reserve (heldOf), which the views leave out.
    const lists = g =>
      g
        ? [
            ...Object.values(g.views || {})
              .filter(Array.isArray)
              .flat(),
            ...heldOf(g)
          ]
        : [];
    const famPics = fid =>
      fams[fid] ||
      (fams[fid] = (() => {
        const out = {};
        lists(X.gen[fid]).forEach(p => p && p.f && p.sp && (out[p.sp] = out[p.sp] || new Map()).set(p.f, phaseOf(p)));
        return out;
      })());
    // A species' photos are its family's own (the fish); a species whose family unit holds none (the sea slugs' units start at
    // the genus) takes them from its units' views. Read once each.
    const kept = new Map();
    const photos = id => {
      if (kept.has(id)) return kept.get(id);
      const base = (by.get(id) || {}).family && famPics(by.get(id).family)[id],
        out = new Map(base || []);
      if (!out.size)
        Object.values(units[id] || {}).forEach(u => lists(X.gen[u]).forEach(p => p && p.f && p.sp === id && out.set(p.f, phaseOf(p))));
      kept.set(id, out);
      return out;
    };
    const files = (id, stage) => [...photos(id)].filter(([, ph]) => stage !== 'juvenile' || ph === 'juvenile').map(([f]) => f);
    const named = id => !!units[id] && by.has(id);
    // The pairs: a species' declared look-alikes (fish.json lookalikes, each with its words in hunt, and the species' own
    // look rows), each unordered pair once; a side with no stage given counts every photo.
    const pairs = huntPairs(F, named).map(p => ({
      key: p.key,
      name: p.name,
      desc: p.desc,
      circle: p.circle,
      a: {units: units[p.a], files: files(p.a, p.st.a)},
      b: {units: units[p.b], files: files(p.b, p.st.b)}
    }));
    const young = [],
      phased = [];
    let n = 0;
    for (const s of F.species || []) {
      if (!named(s.id)) continue;
      if (++n % 8 === 0) yield;
      if (s.jd && s.jd.d === true) {
        const f = files(s.id, 'juvenile');
        if (f.length >= HUNT.YOUNG) young.push({units: units[s.id], files: f});
      }
      const ph = {};
      [...photos(s.id)].forEach(([f, p]) => p && p !== 'juvenile' && (ph[p] = ph[p] || []).push(f));
      const top = Object.values(ph)
        .sort((x, y) => y.length - x.length)
        .slice(0, 2);
      if (top.length === 2 && top.every(L => L.length >= HUNT.PHASE)) phased.push({units: units[s.id], ph: top});
    }
    // the observers near Dauin and the commonness index of each species with a unit and the rank, read once each
    const ranked = (F.species || [])
      .filter(s => named(s.id) && typeof (s.present || {}).dauinU === 'number')
      .map(s => ({id: s.id, n: s.present.dauinU, c: s.cmi || 0}));
    const rare = ranked
      .filter(x => x.n >= 1)
      .sort((x, y) => x.n - y.n || x.c - y.c)
      .slice(0, HUNT.RARE)
      .map(x => ({units: units[x.id]}));
    const usual = ranked
      .filter(x => units[x.id].cn)
      .sort((x, y) => y.n - x.n || y.c - x.c)
      .slice(0, HUNT.USUAL)
      .map(x => units[x.id].cn);
    return {pairs, young, phased, rare, usual};
  }
  // The snapshot's hunt part, from the definition D, the player's progress P ({unit: record}) and the levels lv (unit ->
  // lvStep): which pairs are hunted, whether one was hunted after a mix-up, and the counts the other hunts read. A species is
  // named at Advanced (level 3) by either of its names. A photo counts as right once in any unit's record (a family, a genus
  // or a species question: the photo is the same). A pair is hunted when both species are named, HUNT.FILES photos of the
  // stage that resembles are right on each side, and the player's own record shows no mix-up still standing: on each kind of
  // name, the pair offered together and mixed up so that confScore reaches CONF.TRAP, on the prior of a declared look-alike
  // (CONF.LOOK, never the pooled score, which moves with other players' answers), and at least one kind clean, which takes
  // 5 offers together. Everything reads the player's record, so a recount gives what play gave.
  function huntSnap(D, P, lv) {
    if (!D) return null;
    const right = new Set();
    Object.values(P || {}).forEach(
      s => s && typeof s.ps === 'object' && s.ps && Object.keys(s.ps).forEach(f => Array.isArray(s.ps[f]) && s.ps[f][1] > 0 && right.add(f))
    );
    const adv = x => Object.values(x.units).some(u => lv(u) >= 3),
      got = L => L.filter(f => right.has(f)).length,
      confs = p => ['cn', 'sci'].filter(k => p.a.units[k] && p.b.units[k]).map(k => pairConf(P || {}, p.a.units[k], p.b.units[k]));
    const hunted = p => {
      if (!adv(p.a) || !adv(p.b) || got(p.a.files) < HUNT.FILES || got(p.b.files) < HUNT.FILES) return false;
      const C = confs(p),
        bad = c => confScore(c, CONF.LOOK) >= CONF.TRAP - 1e-9; // 4 offers give exactly CONF.TRAP: the pair is not yet cleared
      return C.some(c => !bad(c)) && !C.some(c => c[1] > 0 && bad(c));
    };
    const pairs = {};
    let n = 0,
      fool = false;
    D.pairs.forEach(p => {
      if (!(pairs[p.key] = hunted(p))) return;
      n++;
      if (confs(p).some(c => c[1] > 0)) fool = true;
    });
    return {
      pairs,
      n,
      fool,
      young: D.young.filter(x => adv(x) && got(x.files) >= HUNT.YOUNG).length,
      phased: D.phased.filter(x => adv(x) && x.ph.every(L => got(L) >= HUNT.PHASE)).length,
      rare: {total: D.rare.length, adv: D.rare.filter(adv).length}
    };
  }
  // The hunts of a subject as achievements, ids from its prefix pre (the ids of its other achievements start with it),
  // from its definition D: each pair's hunt, then the hunts that read a count (each only for a subject whose data gives
  // enough for it: HUNT.PAIRS pairs for the two over pairs, the species the young and phase hunts count, HUNT.RARE rare
  // species). Tier 2 where every species of the pair is in the first circle, else 3.
  function huntBuild(D, pre) {
    if (!D) return [];
    const out = [];
    const mk = (id, title, desc, tier, icon, test) => out.push({id: pre + id, title, desc, tier, icon, test, kind: 'hunt'});
    D.pairs.forEach(p => mk('h' + p.key, p.name, p.desc, p.circle > 1 ? 3 : 2, '🎯', s => !!(s.hunt && s.hunt.pairs[p.key])));
    if (D.pairs.length >= HUNT.PAIRS) {
      mk(
        'hunt' + HUNT.PAIRS,
        'Look-alike hunter',
        `${HUNT.PAIRS} look-alike pairs hunted: both species at Advanced level, ${HUNT.FILES} photos of each right, never mixed up`,
        3,
        '🎯',
        s => !!(s.hunt && s.hunt.n >= HUNT.PAIRS)
      );
      mk('hfool', 'Fool me once', 'You hunted a pair you had mixed up before', 2, '🎯', s => !!(s.hunt && s.hunt.fool));
    }
    [
      ['hjuv' + HUNT.BABY[0], 'Baby faces', HUNT.BABY[0], 2],
      ['hjuv' + HUNT.BABY[1], 'Growing pains', HUNT.BABY[1], 3]
    ].forEach(
      ([id, title, k, tier]) =>
        D.young.length >= k &&
        mk(
          id,
          title,
          `${k} species at Advanced level or above whose young look nothing like the adult, with ${HUNT.YOUNG} photos of their young right`,
          tier,
          '🐣',
          s => !!(s.hunt && s.hunt.young >= k)
        )
    );
    if (D.phased.length >= HUNT.PHASED)
      mk(
        'hph' + HUNT.PHASED,
        'Two-tone',
        `${HUNT.PHASED} species at Advanced level or above, with ${HUNT.PHASE} photos right of each of their two main colour phases (the sexes, for most)`,
        2,
        '🎭',
        s => !!(s.hunt && s.hunt.phased >= HUNT.PHASED)
      );
    if (D.rare.length >= HUNT.RARE)
      mk(
        'hrare',
        'Rare finds',
        `The ${HUNT.RARE} species seen by the fewest observers near Dauin, among those seen there, each at Advanced level or above by a common or a scientific name`,
        3,
        '🔭',
        s => !!(s.hunt && s.hunt.rare.total && s.hunt.rare.adv >= s.hunt.rare.total)
      );
    return out;
  }
  // A subject's hunts by its id, kept as built from D (huntFor) so the pop-ups and the admin find them by id (achFind).
  const HUNT_REG = {};
  function huntFor(id, D, pre) {
    const r = HUNT_REG[id];
    if (r && r.D === D && r.pre === pre) return r.list;
    const list = huntBuild(D, pre);
    if (D) HUNT_REG[id] = {D, pre, list};
    else delete HUNT_REG[id];
    return list;
  }
  // The start of a subject's achievement ids (the fish's f, the sea slugs' ss): what its list's ids share.
  const achPre = S => {
    const L = S.achs().map(a => a.id);
    return L.reduce((p, id) => {
      let i = 0;
      while (i < p.length && p[i] === id[i]) i++;
      return p.slice(0, i);
    }, L[0] || '');
  };
  // The names of a subject's hunts from its file alone, with no units or photos, for a place that only names an achievement
  // by its id (the admin's Journey): the pairs it declares and the hunts that read a count, as if the subject had enough
  // species for them (an id nobody holds is never asked for). Registered apart, so the app's own hunts (huntFor) win.
  const HUNT_NAMES = {};
  function huntNames(id, F, pre) {
    HUNT_NAMES[id] = huntBuild(
      {
        pairs: huntPairs(F),
        young: new Array(HUNT.BABY[1]),
        phased: new Array(HUNT.PHASED),
        rare: new Array(HUNT.RARE)
      },
      pre
    );
  }
  // The Contributions (kind 'contrib') are one family for every subject, listed with the corals' (ACH) and shown on every
  // subject's page; achFind: an achievement of any list by its id (the corals', then each subject's own: SUBJECTS achs, then
  // the hunts built so far, then those named from a file alone).
  const ACH_CONTRIB = ACH.filter(a => a.kind === 'contrib');
  const achFind = id =>
    [
      ACH,
      ...SUBJECTS.filter(S => S.ach && S.achs() !== ACH).map(S => S.achs()),
      ...Object.values(HUNT_REG).map(r => r.list),
      ...Object.values(HUNT_NAMES)
    ].reduce((x, L) => x || L.find(a => a.id === id) || null, null);
  // Reports that count for the Contributions: every report sent (game, enlarged photo, genus
  // sheet, Send feedback), signed in or not; one per photo: a report on photos already in a counted report does not count
  // again (several reports on one photo count once); an "Other" report counts only with a note. A counted report goes into
  // the achievements record's _fb (synced like the rest; mergeAch joins two devices' lists): its photos joined by a space,
  // or r:<id> for a report on no photo. CONTRIB_MAX entries are kept, more than the top tier needs.
  const CONTRIB_MAX = 50;
  const contribPhotos = r =>
    String((r && r.ph) || '')
      .split(/\s+/)
      .filter(Boolean);
  function contribKey(r, have) {
    if (!r || !r.id || (r.why === 'other' && !String(r.note || '').trim())) return '';
    const ph = contribPhotos(r);
    if (!ph.length) return 'r:' + r.id;
    const done = new Set((have || []).flatMap(k => (k.startsWith('r:') ? [] : k.split(' '))));
    return ph.some(f => done.has(f)) ? '' : ph.join(' ');
  }
  // Two devices' lists of counted reports (mergeAch): b's entries join a's by the same rule, so one photo reported on
  // each device before they synced counts once; the last CONTRIB_MAX.
  function contribJoin(a, b) {
    const out = Array.isArray(a) ? [...a] : [];
    (Array.isArray(b) ? b : []).forEach(k => {
      if (typeof k !== 'string' || !k || out.includes(k)) return;
      if (k.startsWith('r:') || contribKey({id: 'x', ph: k}, out)) out.push(k);
    });
    return out.slice(-CONTRIB_MAX);
  }
  // Counts report r into the record A (changes A._fb); true when it counted.
  function contribAdd(A, r) {
    const have = Array.isArray(A && A._fb) ? A._fb : [],
      k = contribKey(r, have);
    if (!A || !k || have.includes(k)) return false;
    A._fb = [...have, k].slice(-CONTRIB_MAX);
    return true;
  }
  // The achievements a snapshot meets that `have` ({id: time}) does not hold yet, in list order.
  const newAch = (snap, have, list = ACH) => list.filter(a => !(have || {})[a.id] && a.test(snap)).map(a => a.id);
  // The full recount from the current progress (progress.js achMigrate, achPending): into B, every achievement of list
  // that the snapshot meets, dated by the
  // earliest of B's own (a copy already recounted, merged in) and old's (the record before the recount), else t. What the
  // snapshot does not meet is left out (an achievement of an older record never comes back through a merge: mergeAch
  // takes no achievement from a record of another version). Changes B; returns the ids it holds from list.
  function achRecount(B, old, list, snap, t) {
    const ok = x => typeof x === 'number' && x > 0;
    return (list || [])
      .filter(a => a.test(snap))
      .map(a => {
        const d = [B[a.id], old && old[a.id]].filter(ok);
        B[a.id] = d.length ? Math.min(...d) : t;
        return a.id;
      });
  }
  // Achievements taken back: only those that rest on genera learned, and only when a recalculation
  // takes a learned mark away (model.js mxRecalc, progress.js achRecheck); anywhere else achievements are only added.
  // achRevoke removes from A ({id: time}) those of ACH_LEARN that the snapshot no longer meets, and dates in A._gone
  // {id: time} every one of them the snapshot does not meet, held here or not: the tombstone keeps a copy earned before
  // (the sheet's, another device's not merged yet) from coming back through a merge (mergeAch); earned again later, the
  // achievement carries a newer time and stays. Returns the ids removed.
  const ACH_LEARN = [
    'learn1',
    'learn5',
    'learn10',
    'learn20',
    'learnall',
    'group',
    'flearn1',
    'flearn10',
    'flearn30',
    'flearncore',
    'sslearn1',
    'sspct100'
  ];
  // list: the achievements the snapshot is about (a subject's own: SUBJECTS achs), the corals' by default.
  function achRevoke(A, snap, t, list = ACH) {
    if (!A || typeof A !== 'object') return [];
    const off = list.filter(a => ACH_LEARN.includes(a.id) && !a.test(snap)).map(a => a.id),
      out = off.filter(id => A[id]);
    if (off.length) A._gone = {...(A._gone || {})};
    off.forEach(id => {
      delete A[id];
      A._gone[id] = Math.max(t, A._gone[id] || 0);
    });
    return out;
  }
  // "Your feedback helped" (docs/spec/achievements.md "Your feedback helped"): the player who sent a report is thanked
  // once it is handled. The achievements record keeps the ids of the reports the player sent (_rep) and those already
  // thanked (_thx), the last LIST_MAX of each, synced and joined across devices (mergeAch); ids only: nothing the admin
  // wrote reaches the player. repsAdd adds ids (true when A changed); helpedDue returns the ids to thank now ([] within
  // HELPED_GAP of _thxAt, the last thanks); helpedMark marks them thanked at `now`.
  const REP_ID = /^[a-z0-9]{1,20}$/,
    LIST_MAX = {_fb: CONTRIB_MAX, _rep: 100, _thx: 200};
  function repsAdd(A, ids) {
    const have = Array.isArray(A && A._rep) ? A._rep : [],
      add = [...new Set((ids || []).map(String))].filter(x => REP_ID.test(x) && !have.includes(x));
    if (!A || !add.length) return false;
    A._rep = [...have, ...add].slice(-LIST_MAX._rep);
    return true;
  }
  // Reports handled in a PR: reports-handled.json {"<report id>": {pr, at}}, edited in PRs by the
  // integrator (agents never write curation.json), counts as Pierre's Done (curation.json seen 'rep:<id>'): handledSeen
  // returns the 'rep:<id>' keys of both, the one map helpedDue and the admin read.
  function handledSeen(seen, file) {
    const out = {};
    Object.keys(seen && typeof seen === 'object' ? seen : {}).forEach(k => k.startsWith('rep:') && seen[k] && (out[k] = 1));
    Object.keys(file && typeof file === 'object' && !Array.isArray(file) ? file : {}).forEach(
      id => REP_ID.test(id) && (out['rep:' + id] = 1)
    );
    return out;
  }
  const HELPED_GAP = 7 * 864e5;
  function helpedDue(A, seen, now) {
    if (!A || !seen || typeof seen !== 'object') return [];
    if (typeof A._thxAt === 'number' && now - A._thxAt < HELPED_GAP) return [];
    const thx = Array.isArray(A._thx) ? A._thx : [];
    return (Array.isArray(A._rep) ? A._rep : []).filter(id => seen['rep:' + id] && !thx.includes(id));
  }
  function helpedMark(A, ids, now) {
    if (!A || !(ids || []).length) return;
    const thx = Array.isArray(A._thx) ? A._thx : [];
    A._thx = [...thx, ...ids.filter(id => !thx.includes(id))].slice(-LIST_MAX._thx);
    A._thxAt = Math.max(now, typeof A._thxAt === 'number' ? A._thxAt : 0);
  }
  // Two achievement records of one player (progress.js achMerge: another device's, the sheet's, this device's before
  // signing in): every achievement with its earliest date, the best run kept; the current run (_run) stays A's. A record of
  // another version than v (progress.js ACH_V: counted on older rules) brings its feats (keys starting with _) but not its
  // achievements. Removals (_gone) join, the latest per id; an achievement dated at or before its removal, on either side,
  // is dropped (taken back, it must be earned again). Changes and returns A.
  function mergeAch(A, ra, v) {
    A = A && typeof A === 'object' ? A : {};
    if (!ra || typeof ra !== 'object') return A;
    const old = ra._v !== v,
      gone = {...(A._gone || {})};
    Object.entries(ra._gone || {}).forEach(([k, t]) => typeof t === 'number' && !(gone[k] >= t) && (gone[k] = t));
    const off = (k, t) => typeof gone[k] === 'number' && !(t > gone[k]);
    Object.keys(ra).forEach(k => {
      if (k === '_run' || k === '_v' || k === '_gone' || (old && k[0] !== '_') || off(k, ra[k])) return;
      // A list: the Contributions' _fb by their rule (contribJoin), any other (the reports sent _rep and thanked _thx)
      // both devices' entries, each once, the last LIST_MAX.
      if (k === '_fb') return (A[k] = contribJoin(A[k], ra[k]));
      if (Array.isArray(ra[k]))
        return (A[k] = [...new Set([...(Array.isArray(A[k]) ? A[k] : []), ...ra[k]])].slice(-(LIST_MAX[k] || CONTRIB_MAX)));
      A[k] = k === '_best' || k === '_thxAt' ? Math.max(A[k] || 0, ra[k] || 0) : A[k] && !off(k, A[k]) ? Math.min(A[k], ra[k]) : ra[k];
    });
    Object.keys(gone).forEach(k => off(k, A[k]) && delete A[k]);
    if (Object.keys(gone).length) A._gone = gone;
    return A;
  }

  // The former moving average (docs/LEARNING.md "Progress (moving average) and mastery", The former moving average):
  // s.pg, an exponential moving average of the answers on a unit, each weighed by what it proves (w, 0 to 1): a right
  // answer s.pg += PROG.A × w × (1 − s.pg), a miss s.pg −= PROG.A × w × s.pg. PROG.M is the mastery exam's entry, shown
  // as 95%. OLD: the weight of a right answer when a record without s.pg (BKT's) is recomputed from its last 10 results
  // (s.h); a unit learned on such a record loses its mark (memRecalc).
  const PROG = {A: 0.15, M: 0.8, LOOK: 0.5, OLD: 0.67};
  // A learned genus keeps its mark while its progress stays at PROG.M × (1 − PROG.A) or above after a miss (one miss from
  // PROG.M or above, not two): the game's rule (model.js mxKept, applied in quiz.js answer after each miss) and the
  // replay's (replayProgress lm, replayedOf).
  const mxKeeps = pg => pg >= PROG.M * (1 - PROG.A) - 1e-6;
  const pgStep = (g, good, w) => Math.round((g + PROG.A * w * ((good ? 1 : 0) - g)) * 1e4) / 1e4;
  // The fallback for a device that never reaches the sheet: once it does, the sheet's full replay of its log replaces
  // such a record (replayProgress, sync.js replayAdopt).
  function pgOf(s) {
    if (!s) return 0;
    if (typeof s.pg === 'number') return s.pg;
    const g = [...String(s.h || '')].reduce((x, c) => x + PROG.A * (c === '1' ? PROG.OLD : 1) * ((c === '1' ? 1 : 0) - x), 0);
    return s.mx ? Math.max(g, PROG.M) : g;
  }
  // The bar of a genus, 0 to 1: the dynamic bar (barOf: the domain score corrected by the genus's false alarms, at most
  // 95%; a record not rebuilt yet, its former moving average s.pg filling 95% on its way to PROG.M), then each
  // mastery-exam question passed fills a fifth of what is left to 100% (1% a question from 95%), the passed exam makes
  // it 100%. P, n: the player's progress and the genus's name, for the false-alarm correction (faOf); without them, none.
  function scoreOf(s, P, n) {
    if (!s) return 0;
    if (s.mx) return 1;
    const b = barOf(s, P, n);
    // At most 4 of the 5 exam steps before the exam is passed: an exam can have 5 right answers still waiting for its
    // typed ones, and only a passed exam (s.mx) makes 100%.
    return b + (examOpen(s, P, n) && s.ex ? ((1 - b) * Math.min(4, s.ex.k || 0)) / 5 : 0);
  }
  // Progress % of a saved progress P over a list of genera, as the app shows it (genScore / progPct). The sync sheet
  // computes the leaderboard % with a copy (Code.gs pctOf_): keep the two in step
  // (tests/sync.test.js compares them; tests/draw.smoke.js compares this with the app's progPct).
  function pctOf(P, list) {
    return list && list.length ? Math.round((100 * list.reduce((t, n) => t + scoreOf((P || {})[n], P, n), 0)) / list.length) : 0;
  }
  // Weights by commonness (the fish global score's): each item weighs 1/√ of its
  // rank by its count, the largest count first (rank 1 weighs 1, rank 4 weighs 0.5, rank 100 weighs 0.1). Tied counts
  // share the mean of the ranks they span (fractional ranking), so the order of the list never matters, and the items
  // nobody counted (0) share the last ranks' mean: they weigh the least, never nothing. counts: numbers (anything else
  // counts 0). Returns the weights in the list's order.
  function rankWeights(counts) {
    const c = (counts || []).map(x => (typeof x === 'number' && isFinite(x) && x > 0 ? x : 0)),
      ord = c.map((x, i) => i).sort((i, j) => c[j] - c[i]),
      w = new Array(c.length);
    for (let a = 0; a < ord.length;) {
      let b = a;
      while (b + 1 < ord.length && c[ord[b + 1]] === c[ord[a]]) b++;
      const r = (a + 1 + b + 1) / 2; // the mean of ranks a+1 .. b+1
      for (let k = a; k <= b; k++) w[ord[k]] = 1 / Math.sqrt(r);
      a = b + 1;
    }
    return w;
  }
  // The tree of a subject's global score (treeScore, SUBJECTS score; docs/LEARNING.md "Fish: the global score, built"):
  // on the trunk, the units the game plays from the start, at the subject's unit rank (treeGen X.unit: the families of
  // the fish, the genera of the sea slugs), each weighted by the sum of its species' weights (rankWeights over the
  // distinct observers of each species: present.area over the tree's own area when it names one, F.area, as the
  // commonness cm reads it; else present.dauinU, near Dauin); on the branches every species of those units with its
  // units, its genus when the game has it as a unit (treeGenSets), the species with no unit of their own packed by genus
  // and circle, the circle the trunk unit's. A trunk unit's species are those it plays when it lists them (a genus unit,
  // treeGenUnits: its species in a circle), else its record's in F. on: the species level on: each species with a
  // common-name unit (treeSpUnits) has an entry of its own, [weight, genus, '', [its unit], circle]; off, every species
  // is packed. sci: the scientific species level on: each species with a scientific unit has an entry of its own, that
  // unit in the scientific place, its common-name unit as above (none: null, its credit its scientific value alone), so
  // a player with none of them answered scores what the tree without them gives. The fish's tree is the one it was
  // before the trunk read the unit rank (tests/treescore.test.js).
  function treeScoreTree(X, F, on, sci) {
    const own = sci ? new Set(treeSpUnits(F, X, 'sci').map(u => u.s.id)) : null,
      sp = new Map((F.species || []).map(s => [s.id, s])),
      rec = new Map(((X.unit === 'genus' ? F.genera : F.families) || []).map(r => [r.id, r])),
      trunk = [...X.c1, ...X.c2, ...X.c3].filter(id => rec.has(id)),
      spOf = id => (X.gen[id] && Array.isArray(X.gen[id].species) ? X.gen[id].species : rec.get(id).species) || [],
      L = trunk.flatMap(id =>
        spOf(id)
          .filter(x => sp.has(x))
          .map(x => [sp.get(x), id])
      ),
      w = rankWeights(L.map(([s]) => (s.present || {})[F.area ? 'area' : 'dauinU'] || 0)),
      fw = {},
      pack = new Map(),
      r4 = x => Math.round(x * 1e4) / 1e4,
      circ = id => X.gen[id].circle || 1,
      sub = idSubjectOf(F); // the species units are spelt as the file's own ids are
    L.forEach(([s, id], i) => {
      fw[id] = (fw[id] || 0) + w[i];
      const g = s.genus && X.gen[s.genus] ? s.genus : '',
        cn = on && (s.cn || []).length ? spUnitId('cn', s.id, sub) : '';
      // The scientific level on: a species with its scientific unit has its own entry, keyed by it.
      if (own && own.has(s.id)) {
        const u = spUnitId('sci', s.id, sub);
        return pack.set(u, [w[i], g, u, cn ? [cn] : on || !s.common ? null : [], circ(id)]);
      }
      // The species level on: a species with a listed name has its own entry, its unit as its common names; one with none
      // has none, null, and is packed.
      if (cn) return pack.set(cn, [w[i], g, '', [cn], circ(id)]);
      const named = on ? false : !!s.common, // no common name at all: null (treeScore), never packed with the others
        key = g + '|' + circ(id) + '|' + named,
        e = pack.get(key) || [0, g, '', named ? [] : null, circ(id)];
      e[0] += w[i];
      pack.set(key, e);
    });
    return {f: trunk.map(id => [id, r4(fw[id] || 0), circ(id)]), s: [...pack.values()].map(e => [r4(e[0]), ...e.slice(1)])};
  }
  // A subject's global score and its components, from one computation (docs/LEARNING.md "Fish: the global score,
  // built"; docs/spec/fish-game.md "The fish global score"); every unit keeps its own bar (scoreOf), this only adds
  // them up. T, the subject's tree (app.js UNITS tree, treeScoreTree): f [[family unit, weight, circle]]; s [[weight,
  // genus unit, species unit, [common-name units], circle]] ('' and [] for units that do not exist yet; null common
  // names: a species with none, which counts its scientific value alone). K, the subject's constants (SUBJECTS score:
  // entries, a, b, half, pow). Returns {pct (the % shown, 0-100, rounded), raw, entries (the families), genera (each
  // weighted by its species), common (C over the species), scientific (the species' own, no genus credit), S (the genus
  // credit included), credit, each a weighted mean from 0 to 1; by: the same per circle; units: every unit of the tree
  // with its own bar; pre: the % before the ultimate exam's cap (ultPct), which pct is}. A rule that reads a score reads
  // one of these (app.js treeGate: by[1].entries). bar(k), optional: unit k's bar in P as scoreOf gives it, read from where
  // the caller keeps it (the app: model.js genScore, a view of the state version that its other readers share). A unit
  // with no record in P is 0 with no call: most of a tree's units are not met, and an answer recomputes the score.
  function treeScore(P, T, K, bar) {
    const F = (T && T.f) || [],
      S = (T && T.s) || [],
      k = K || {},
      a = k.a,
      b = k.b,
      half = k.half,
      we = k.entries,
      units = {},
      recOf = k => (P || {})[k],
      m = k => (k ? (k in units ? units[k] : (units[k] = !recOf(k) ? 0 : bar ? bar(k) : scoreOf(recOf(k), P, k))) : 0),
      acc = () => ({fw: 0, f: 0, sw: 0, cw: 0, c: 0, sc: 0, S: 0, cr: 0, gw: 0, g: 0}),
      all = acc(),
      by = {},
      at = c => (by[c] = by[c] || acc()),
      genW = {};
    F.forEach(([u, w, c]) => {
      const x = m(u) * w;
      [all, at(c || 1)].forEach(o => ((o.fw += w), (o.f += x)));
    });
    S.forEach(([w, g, sp, names, c]) => {
      // names null: a species with no common name at all: out of the Common names component, and its credit is its
      // scientific value alone (S), so it still reaches 1 once its scientific name is mastered (100% stays reachable).
      // []: its common names have no unit (0).
      const none = names === null,
        N = Array.isArray(names) ? names : [],
        C = N.length ? N.reduce((t, n) => t + m(n), 0) / N.length : 0,
        own = m(sp),
        G = m(g),
        Sv = Math.max(own, half * G),
        cr = none ? Sv : a * C + b * Sv + (1 - a - b) * C * Sv;
      [all, at(c || 1)].forEach(
        o => ((o.sw += w), none || ((o.cw += w), (o.c += w * C)), (o.sc += w * own), (o.S += w * Sv), (o.cr += w * cr))
      );
      if (g) (genW[g] = genW[g] || {w: 0, c: c || 1, m: G}).w += w;
    });
    Object.values(genW).forEach(o => [all, at(o.c)].forEach(x => ((x.gw += o.w), (x.g += o.w * o.m))));
    const out = o => {
      const d = (x, y) => (y > 0 ? x / y : 0),
        r = {
          entries: d(o.f, o.fw),
          genera: d(o.g, o.gw),
          common: d(o.c, o.cw),
          scientific: d(o.sc, o.sw),
          S: d(o.S, o.sw),
          credit: d(o.cr, o.sw)
        };
      r.raw = we * r.entries + (1 - we) * r.credit;
      r.pct = Math.round(100 * Math.pow(Math.max(0, Math.min(1, r.raw)), k.pow));
      return r;
    };
    const R = out(all);
    R.by = Object.fromEntries(Object.entries(by).map(([c, o]) => [c, out(o)]));
    R.units = units; // every unit of the tree with its own bar (scoreOf), the per-unit level of each part
    // The tree's credit is its species', so its subject reaches species: its % waits for the ultimate exam (ultPct).
    R.pre = R.pct;
    R.pct = ultPct(R.pre, P);
    return R;
  }
  // The ultimate exam's cap (docs/decisions/2026-12-03-ultimate-exam-core.md): a subject whose global score reaches species
  // shows at most ULT.cap until its ultimate exam is passed (the level record's um, the time it was passed); once passed,
  // 100 while the rounded score stays at ULT.cap or more, the score itself below that. pct: the % before the cap; P: the
  // player's progress in that subject. The app, the sheet's board and the achievements read it through treeScore.
  const ULT = {cap: 99};
  const ultPct = (pct, P) => (((P || {})[LEVEL] || {}).um ? (pct >= ULT.cap ? 100 : pct) : Math.min(pct, ULT.cap));

  // The domain-score bar (docs/LEARNING.md "The domain-score bar", which gives the model, its sources and each DOM
  // constant): a unit's bar is the share of all its possible photos the player would name right, one photo alone with
  // no choices, as far as their own answers on that unit have shown: the posterior expected IRT domain score on a grid
  // of abilities, from a population prior, each own answer's likelihood as the game scored it, and a drift DOM.Q before
  // each. Stored at each own answer: s.dp, the log posterior on the grid (relative to its top, 2 decimals, clipped at
  // -DOM.CLIP), and s.ds, the bar (domBar: a ramp from 0 below the KNEE); never moved by the photo statistics. A record
  // with no s.dp keeps its moving average s.pg (pgOf, PROG; rule D4).
  const DOM = {LO: -4, STEP: 0.5, N: 21, M0: -2, SD0: 1.5, TAU: 0.5, SINGLE: 0.5, Q: 0.1, EX: 0.85, KEEP: 0.8, CLIP: 30, KNEE: 2};
  const domTh = i => DOM.LO + i * DOM.STEP;
  const DOM_PRIOR = Array.from({length: DOM.N}, (_, i) => -0.5 * ((domTh(i) - DOM.M0) / DOM.SD0) ** 2);
  const domNorm = lp => {
    const m = Math.max(...lp);
    return lp.map(x => Math.max(-DOM.CLIP, Math.round((x - m) * 100) / 100));
  };
  // The record's log posterior on the grid: its own (s.dp), else the prior (a genus never answered under these rules).
  const domLp = s => (s && Array.isArray(s.dp) && s.dp.length === DOM.N ? s.dp : DOM_PRIOR);
  // The chance of a right answer at ability th: g + (1 - g) R sig(S (th - d)), g the guess rate 1/k (0 typed: k
  // infinite), R the recall after a break, S the shared slope (1, the Elo's, unless the sheet estimates it).
  const domP = (th, d, k, R = 1, S = 1) => {
    const g = isFinite(k) && k > 1 ? 1 / k : 0;
    return g + (1 - g) * R * sigm(S * (th - d));
  };
  // The posterior after one own answer: the drift first (a three-point kernel of variance DOM.Q², on the probabilities;
  // none before the first answer), then the answer's likelihood. lp: the log posterior before. Returns the new one.
  // z: the answer's weight in the likelihood (a tempered one: partOf, a smaller fault counts as part of a miss), 1 a whole
  // answer.
  function domUpdate(lp, ok, d, k, R = 1, S = 1, drift = true, z = 1) {
    let x = lp.slice();
    if (drift) {
      const a = Math.min(1 / 3, (DOM.Q * DOM.Q) / (2 * DOM.STEP * DOM.STEP)),
        p = x.map(v => Math.exp(v));
      x = p.map((v, i) => Math.log(Math.max(1e-300, (1 - 2 * a) * v + a * (i ? p[i - 1] : v) + a * (i < DOM.N - 1 ? p[i + 1] : v))));
    }
    x = x.map((v, i) => {
      const q = Math.min(1 - 1e-9, Math.max(1e-9, domP(domTh(i), d, k, R, S)));
      return v + z * Math.log(ok ? q : 1 - q);
    });
    return domNorm(x);
  }
  // The domain score of a log posterior: the expected share of the genus's photos named right alone and typed,
  // E over θ of E over d ~ N(mu', TAU²) of sig(S (θ - d)), the inner one in closed form (sig(x / sqrt(1 + pi v / 8)),
  // the probit approximation of the logistic-normal integral). mu' = mu (the genus offset gd) + SINGLE + ot (the typed
  // format's offset: 0 unless the sheet serves it).
  function domScore(lp, mu = 0, S = 1, ot = 0) {
    const c = Math.sqrt(1 + (Math.PI / 8) * S * S * DOM.TAU * DOM.TAU),
      m = (Number(mu) || 0) + DOM.SINGLE + (Number(ot) || 0);
    let w = 0,
      t = 0;
    lp.forEach((v, i) => {
      const p = Math.exp(v);
      w += p;
      t += p * sigm((S * (domTh(i) - m)) / c);
    });
    return w > 0 ? t / w : 0;
  }
  // The bar's value, 0 to 1: the domain score itself from the knee up; below, a straight ramp from 0 at the prior's own
  // (D0), so a genus never answered shows 0 and a miss from there leaves it at 0. The knee is twice D0, or halfway from
  // D0 to 1 for a very easy genus (D0 over 1/3, where 2 D0 would be above 1 and the exam out of reach), so the bar always
  // reaches every value up to 1. An increasing map: the bar moves the posterior's way.
  function domBar(lp, mu = 0, S = 1, ot = 0) {
    const d0 = domScore(DOM_PRIOR, mu, S, ot),
      x = domScore(lp, mu, S, ot),
      knee = Math.min(DOM.KNEE * d0, (1 + d0) / 2);
    return Math.max(0, Math.min(1, x >= knee ? x : (knee * (x - d0)) / (knee - d0)));
  }
  // One own answer on the genus record s (scoreAnswer: the genus shown; the genus wrongly given, rule L2, as a
  // miss on its photo). d: the question's difficulty for the player, k the plausible choices, R the recall, f {mu: the
  // genus offset, o: this format's offset, t: the typed format's, S: the slope, z: the answer's weight, partOf}. The
  // stored bar moves the answer's way only (a right answer never lowers it, a miss never raises it): the drift alone can
  // move the posterior's expectation a little either way, and the bar shows evidence, not the passing of answers.
  function domStep(s, ok, d, k, R = 1, f = {}) {
    const S = typeof f.S === 'number' && f.S > 0 ? f.S : 1,
      had = Array.isArray(s.dp) && s.dp.length === DOM.N;
    s.dp = domUpdate(domLp(s), ok, d + (Number(f.o) || 0), k, R, S, had, typeof f.z === 'number' && f.z > 0 ? f.z : 1);
    const b = Math.round(domBar(s.dp, f.mu, S, f.t) * 1e4) / 1e4,
      o = typeof s.ds === 'number' ? s.ds : 0;
    s.ds = ok ? Math.max(o, b) : Math.min(o, b);
    delete s.pg; // the former moving average: this record is under the domain-score rules now
  }
  // Whether a record is under the domain-score rules (s.dp), and the three readings every consumer goes through:
  // barOf (the dynamic bar, 0 to 0.95), examOpen (the mastery exam may start), keepsMark (a learned genus stays learned).
  const domOn = s => !!s && Array.isArray(s.dp) && typeof s.ds === 'number';
  // A record of a subject the sheet does not replay on the device, kept under the former moving average s.pg, rebuilt
  // under the domain-score rules (model.js domRecalcAll), silently, from what every copy of the record holds: ok, ko
  // and the order of its last 10 (h), each answer on a photo of the unit's average difficulty d among k choices
  // (docs/LEARNING.md "Progress (moving average) and mastery", The former moving average). Approximate, deterministic,
  // the same on every device; a false alarm's 0 in h is no miss (h keeps at most ko of its zeros, the latest). Returns
  // the record's new dp and ds (domStep from the prior), the record itself unchanged.
  function domFromCounts(s, d, k = 4, mu = 0) {
    const ok = Math.max(0, s.ok || 0),
      ko = Math.max(0, s.ko || 0),
      h0 = String(s.h || '').replace(/[^01]/g, ''),
      z0 = [...h0].filter(c => c === '0').length;
    let drop = Math.max(0, z0 - ko);
    const h = [...h0]
        .filter(c => c === '1' || (drop > 0 ? (drop--, false) : true))
        .join('')
        .slice(-(ok + ko)),
      hr = [...h].filter(c => c === '1').length,
      r0 = Math.max(0, ok - hr),
      m0 = Math.max(0, ko - (h.length - hr)),
      seq = [];
    for (let i = 0, r = 0; i < r0 + m0; i++) {
      // Bresenham: the i-th earlier answer is right when the rights so far fall behind their share.
      const right = r0 > 0 && (m0 === 0 || (r + 1) * (r0 + m0) <= (i + 1) * r0 + r0 / 2);
      seq.push(right);
      if (right) r++;
    }
    [...h].forEach(c => seq.push(c === '1'));
    const x = {};
    seq.forEach(ok1 => domStep(x, ok1, d, k, 1, {mu}));
    return {dp: x.dp, ds: x.ds};
  }
  // The false-alarm correction (docs/LEARNING.md "The domain-score bar", the unit given in a mix-up): naming n for
  // another unit's photo is a false alarm, a response bias, not a failure on n's own photos, so it never enters n's
  // posterior; faOf(P, n) gives n's false-alarm rate, the times n was given for another unit's photo over the questions
  // where n was a possible answer (offered among the choices, or any typed question on another unit of its rank), 0
  // without P or without such a question, and barOf takes Pr = H - FA. Rule L2's count of the unit given (recent
  // results, run) and the ability are untouched. A Find the X names no unit for another unit's photo (scoreAnswer fx):
  // its offers and mix-ups, counted in off and conf for the pair, are counted again in fo and fc and taken out here, so
  // its photo tapped never counts against its unit and its tiles are no chance to name them (REE-26 point 11 a).
  // rankKey: a unit's rank as its id says it (a fish family f:, a scientific genus g:; a coral genus, or an id without a
  // prefix: ''). The key is kept in the player's record (the level's tyk), so an id of the id scheme (seaslug:genus:Chromis)
  // says its rank's key as the id before the scheme did (g): the record and its replay are the same in either spelling.
  const rankKey = n => {
    if (idParts(n)) {
      const k = levelOf(n);
      return k ? LEVELS[k].pre.slice(0, -1) : '';
    }
    return (/^([a-z]+):/.exec(String(n || '')) || [])[1] || '';
  };
  // The typed questions on other units of n's rank, where the chances to give n start (above).
  const faTyped = (P, n) => Math.max(0, (((P[LEVEL] || {}).tyk || {})[rankKey(n)] || 0) - ((P[n] || {}).ty || 0));
  // Count map m's own count for n (fo, fc), 0 without.
  const faOwn = (m, n) => (m && typeof m === 'object' && Object.prototype.hasOwnProperty.call(m, n) ? m[n] : 0);
  // The scan: every other record of P read for n.
  function faScan(P, n) {
    let fa = 0,
      op = faTyped(P, n);
    for (const t in P) {
      if (t === n || t === LEVEL || !P[t]) continue;
      fa += (P[t].conf || {})[n] || 0;
      op += (P[t].off || {})[n] || 0;
      // a Find the X's share, its own keys only, taken off (none: the sums as they were, to the last bit)
      const fc = faOwn(P[t].fc, n),
        fo = faOwn(P[t].fo, n);
      if (fc) fa -= fc;
      if (fo) op -= fo;
    }
    return op > 0 ? Math.min(1, fa / op) : 0;
  }
  // The false-alarm counters (speed only, every value the scan's to the last bit; docs/LEARNING.md "Long runs: the
  // false-alarm counters"): for each P, every unit's false alarms (the other records' conf for it) and offers (their off), the
  // scan's two sums, kept beside P in memory, never on it (nothing more is saved, sent or merged). Made in one pass over
  // the records at P's first read (faTable), then kept by the scorer, which adds 1 to a count where it adds 1 to a
  // record's conf or off (faAdd): a read is O(1) whatever the history, an answer O(k). The typed chances are read at each
  // read, as faTyped counts them, with the unit's rank kept in its entry (no call a read). A Find the X's counts (fo,
  // fc) are none of them: the scorer adds them to off and conf and to fo and fc together, with no faAdd (scoreAnswer
  // fx), and the table takes fo and fc off. Counts add up exactly as
  // integers only: a P whose conf or off is not a
  // plain object of safe integers, a unit id that is not a string or that Object.prototype holds, or typed chances that
  // are not an integer, are scanned. Whoever writes the records' conf or off in place other than through scoreAnswer
  // (sync.js refilling P with a replay or a merge) drops them (faDrop): rebuilt at the next read. A P replaced by another
  // object has none until its first read. FA_CHECK.on (the tests, every smoke): every read is checked against the scan,
  // and a difference throws.
  const FA_CHECK = {on: false},
    FAK = new WeakMap(), // P -> Map(unit -> [false alarms, offers, its rankKey]), or false: scanned
    faDrop = P => void (P && typeof P === 'object' && FAK.delete(P)),
    // Unit k's entry in K, made empty with its rank.
    faEntry = (K, k) => K.get(k) || K.set(k, [0, 0, rankKey(k)]).get(k),
    faPlain = c => {
      if (typeof c !== 'object' || Array.isArray(c)) return false;
      const p = Object.getPrototypeOf(c);
      return p === null || Object.getPrototypeOf(p) === null; // a plain object, of this realm or of a vm's
    },
    // A count the counters add up exactly: none (the scan's || 0) or a safe integer.
    faInt = v => !v || Number.isSafeInteger(v);
  // The pass over the records, in the scan's own order: false when a count cannot be added up exactly.
  function faTable(P) {
    const u = new Map(),
      // Record t's conf or off (c) added to every other unit's false alarms (i 0) or offers (i 1); its Find the X counts
      // fc and fo (sg -1) taken off them, as the scan does.
      add = (c, t, i, sg = 1) => {
        if (!c) return true;
        if (!faPlain(c)) return false;
        for (const k of Object.keys(c)) {
          const v = c[k];
          if (!faInt(v)) return false;
          if (k === t || !v) continue;
          const x = faEntry(u, k);
          if (!Number.isSafeInteger((x[i] += sg * v))) return false;
        }
        return true;
      };
    for (const t in P)
      if (t !== LEVEL && P[t] && !(add(P[t].conf, t, 0) && add(P[t].off, t, 1) && add(P[t].fc, t, 0, -1) && add(P[t].fo, t, 1, -1)))
        return false;
    return u;
  }
  // The scorer about to add 1 to record t's conf (i 0) or off (i 1) for x, c that map as it is (or none yet): 1 more
  // to x's count, none for t's own key or the level's record, as the scan skips them. A write the counters cannot follow
  // exactly (an id Object.prototype holds, a map that is not plain, a count that is not a safe integer) drops them.
  function faAdd(P, t, c, x, i) {
    const K = FAK.get(P);
    if (!K) return; // none yet, or scanned
    const k = String(x),
      r = String(t);
    if (k === r || r === LEVEL) return;
    const v = c ? c[k] : undefined;
    if (k in Object.prototype || (c && !faPlain(c)) || !faInt(v) || !Number.isSafeInteger((v || 0) + 1)) return void FAK.delete(P);
    if (!Number.isSafeInteger(++faEntry(K, k)[i])) FAK.delete(P);
  }
  function faOf(P, n) {
    if (!P || !n) return 0;
    if (typeof P !== 'object' || typeof n !== 'string' || n in Object.prototype) return faScan(P, n);
    let K = FAK.get(P);
    if (K === undefined) FAK.set(P, (K = faTable(P)));
    if (!K) return faScan(P, n);
    // n's entry, made at its first read when no other record names nor offers it (its typed chances only, as the scan
    // counts them); its offers plus faTyped's expression on the rank kept in it, so a read makes no call.
    const x = K.get(n) || K.set(n, [0, 0, rankKey(n)]).get(n),
      op = Math.max(0, (((P[LEVEL] || {}).tyk || {})[x[2]] || 0) - ((P[n] || {}).ty || 0)) + x[1];
    if (!Number.isSafeInteger(op)) return faScan(P, n);
    const v = op > 0 ? Math.min(1, x[0] / op) : 0;
    if (FA_CHECK.on && !Object.is(v, faScan(P, n)))
      throw new Error(`faOf: the counters give ${v} for ${n}, the scan ${faScan(P, n)} (a record of P written in place with no faDrop?)`);
    return v;
  }
  // The domain score as the bar uses it: s.ds less the genus's false-alarm rate (faOf), at least 0.
  const domVal = (s, P, n) => Math.max(0, s.ds - faOf(P, n));
  const barOf = (s, P, n) => (!s ? 0 : domOn(s) ? Math.min(0.95, domVal(s, P, n)) : 0.95 * Math.min(1, pgOf(s) / PROG.M));
  const examOpen = (s, P, n) => !!s && (domOn(s) ? domVal(s, P, n) >= DOM.EX - 1e-9 : pgOf(s) >= PROG.M);
  const keepsMark = (s, P, n) => !!s && (domOn(s) ? domVal(s, P, n) >= DOM.KEEP - 1e-9 : mxKeeps(pgOf(s)));
  // Pair coverage, the mastery exam's other entry condition (docs/LEARNING.md "The domain-score bar"; the PALM /
  // Larkwire practice): a genus takes its exam only once it has been compared with each of its look-alikes, asked with
  // it among the choices (either way: s.off, as the game counts the offers) or mixed up with it (s.conf). looks: the
  // look-alikes in play (model.js examLooks: the declared ones the player can be asked). Returns the look-alikes not
  // compared yet ([] when the condition holds).
  const looksLeft = (P, n, looks) => {
    const s = (P || {})[n] || {},
      seen = (x, y) => ((P[x] || {}).off || {})[y] > 0 || ((P[x] || {}).conf || {})[y] > 0;
    return (looks || []).filter(x => x !== n && !((s.off || {})[x] > 0 || (s.conf || {})[x] > 0 || seen(x, n)));
  };
  // The learned-mark protection (docs/reviews/2026-11-06-engine-coherence-review.md F8, F9): a mark passed under the
  // former model, Bayesian Knowledge Tracing, is dropped (memRecalc, replayedOf); such a record has
  // neither the moving average s.pg nor the domain-score bar s.ds. Explicit, so a record of the domain-score rules,
  // which carries no s.pg, keeps its mark: "learned after BKT" is a record with either.
  const afterBkt = s => !!s && (typeof s.pg === 'number' || typeof s.ds === 'number');

  // The genera the games play, defined once for the app, the admin and tools/fetch_local.py (tools/genera.py reads the
  // two lists below from this file; docs/spec/quiz.md "Bonus genera", docs/LEARNING.md "Millepora and the bonus
  // genera"): BENTHIC, Millepora, a slate genus (app.js isBenthic); BONUS, the opt-in genera off the slate.
  // slateOf(d) = the slate as the games teach it and the IMR slate score counts it (app.js slateGenera);
  // gameOf(d) = every genus a game can ask (slate + BONUS), the admin's game genera and the one scale the global
  // progress counts for every coral player, opted in or not (app.js UNITS scale; rule L6); the rest of
  // data.json "x" are Key-only. d = data.json as served ({gen, x: {gen}}), or the admin's copy, whose DATA.gen also holds the "x" genera:
  // a genus of d.x.gen is never a slate genus by its key in d.gen.
  const BENTHIC = ['Millepora'],
    BONUS = ['Isopora', 'Leptoseris', 'Heliopora', 'Sandalolitha', 'Pleuractis'];
  const xGen = d => (d && d.x && d.x.gen) || {};
  // The two lists above name genera as the file's genus names are written (bare: the tools and the admin read data.json so).
  // A d in the scheme's spelling (the app's and the sheet's, REE-256 step 6c: coral:genus:Millepora) is asked by the same names
  // spelt as its own keys are (idUp), the first key telling which spelling d holds.
  const nameIn = d => {
    const k = Object.keys((d && d.gen) || {})[0],
      p = k ? idParts(k) : null;
    return p ? n => idUp(n, p.subject) : n => n;
  };
  // A list of those names as the flat subject's units are spelt now (unitIn: coral:genus:Millepora once the subject is switched):
  // what the app, which holds the units, tests a unit against.
  const flatUnits = L => (S => L.map(n => unitIn(S, n)))(SUBJECTS.find(x => x.flat));
  function slateOf(d) {
    const X = xGen(d),
      up = nameIn(d);
    return [...Object.keys((d && d.gen) || {}).filter(n => !X[n]), ...BENTHIC.map(up).filter(n => X[n])];
  }
  function gameOf(d) {
    const X = xGen(d),
      up = nameIn(d);
    return [...slateOf(d), ...BONUS.map(up).filter(n => X[n])];
  }
  // The course file laid on data.json (REE-294 (b), step S1): the lecture's photo records come from their own file
  // (COURSE_FILE: {course, cmp}) wherever data.json lacks them, so every reader reads the same data whether data.json still
  // carries its copy or not (step S2 stops writing it). One reader for all: the app, the admin, the sheet's photo pool
  // (POOLS slots) and the tools.
  // - courseLacks(d): data.json d has no course map, or none of its look-alike comparison records is the lecture's (imr: true).
  // - withCourse(d, lay): d itself when it lacks nothing or lay is no course file; else a new object with the part it lacks
  //   laid where data.json has always had it, as tools/instance.py course_compose lays it: course after traits, the
  //   lecture's cmp records before the sources' own (cmp after cand when d has none). The file's genus names are spelt as
  //   d's keys are (nameIn: the bare names of the files, or the scheme's in the sheet, which reads data.json through
  //   idsOfFile): the course map's keys and the cmp records' genera (g).
  // - courseLoad(d, get): a page's read, the course file fetched only when d lacks it: get(file), a promise of the file
  //   parsed; a promise of withCourse(d, file), or of d as it is when the file cannot be read (an edition without the layer
  //   has no lecture photo: docs/decisions/2026-11-25-course-layer.md).
  const isLectureRec = r => !!r && r.imr === true;
  const courseLacks = d =>
    !!d && typeof d === 'object' && (d.course === undefined || !(Array.isArray(d.cmp) ? d.cmp : []).some(isLectureRec));
  // (o's symbol keys kept, as a copy by spread keeps them: the app's file version, app.js FILEV)
  const putAfter = (o, k, v, after) => {
    if (k in o) return {...o, [k]: v};
    const out = {};
    Object.keys(o).forEach(x => {
      out[x] = o[x];
      if (x === after) out[k] = v;
    });
    if (!(k in out)) out[k] = v;
    Object.getOwnPropertySymbols(o).forEach(s => (out[s] = o[s]));
    return out;
  };
  function withCourse(d, lay) {
    if (!courseLacks(d) || !lay || typeof lay !== 'object') return d;
    const up = nameIn(d),
      L = JSON.parse(JSON.stringify(lay)),
      own = Array.isArray(d.cmp) ? d.cmp : [];
    let out = d;
    if (d.course === undefined && L.course && typeof L.course === 'object')
      out = putAfter(out, 'course', Object.fromEntries(Object.entries(L.course).map(([g, P]) => [up(g), P])), 'traits');
    const lec = (Array.isArray(L.cmp) ? L.cmp : []).filter(isLectureRec);
    if (!own.some(isLectureRec) && lec.length)
      out = putAfter(out, 'cmp', [...lec.map(r => (Array.isArray(r.g) ? {...r, g: r.g.map(up)} : r)), ...own], 'cand');
    return out;
  }
  const courseLoad = (d, get) =>
    courseLacks(d)
      ? Promise.resolve()
          .then(() => get(COURSE_FILE))
          .then(
            L => withCourse(d, L),
            () => d
          )
      : Promise.resolve(d);
  // The game photos of a subject's units, for the sheet's photo exposure per player (docs/LEARNING.md "Photo exposure";
  // docs/reviews/2026-11-06-photo-exposure-study.md), as its games can draw them: SUBJECTS pool names the site's files a
  // subject reads and its builder here, which gets them parsed, in that order. slots: data.json, with the course file laid
  // on where it lacks the lecture's records (withCourse), with Pierre's curation and the photos per context applied (as
  // app.js build), the game list of every game genus (gameOf) in each view;
  // entries: the photos of each entry played (treePhotos, treeGen views.wide). Only which photos are in play matters
  // here, not their order (no picks, no automatic quality). Not applied: the Colony slot's "form not visible" rule
  // (model.js photoSet: a handful of photos, most kept by the one-form exception, which needs app.js imrFormsOf).
  const POOLS = {
    slots: ([raw0, cur, lay]) => {
      const raw = withCourse(raw0, lay),
        d = JSON.parse(JSON.stringify(raw)),
        out = {};
      applyCuration(d, cur);
      applySlots(d, cur);
      if (d.x) {
        const x = {gen: d.x.gen, course: {}, cand: d.cand};
        applyCuration(x, cur);
        applySlots(x, cur);
      }
      gameOf(raw).forEach(n => {
        const g = d.gen[n] || xGen(d)[n];
        // The games' Research Grade rule for the genera off data.json gen (app.js gamePhotoOk: Millepora, the bonus
        // genera).
        if (g) out[n] = VIEWS.flatMap(([v]) => ((g.sl || {})[v] || {}).game || []).filter(p => !g.x || p.own || !p.gid);
      });
      return out;
    },
    // entries: a tree subject's files by what each is (SUBJECTS pool as: f, ph, gm, cur), its part of the curation
    // (treeCur), its units at its unit rank (unitRankOf: the sea slugs' genera, the fish's families); a subject whose
    // units are below its families (treeGen unit) keeps those units only, its families being structure.
    entries: (L, S) => {
      const as = (S && S.pool && S.pool.as) || [],
        x = k => (as.includes(k) ? L[as.indexOf(k)] : null),
        ph = x('ph') || {},
        F = treeGen(
          x('f') || {},
          treePhotos(ph.photos, (treeGameRead(x('gm')) || {}).photos, treeCur(S, x('cur'))),
          ph.sheet,
          unitRankOf(S)
        );
      return Object.fromEntries(
        Object.values(F.gen)
          .filter(g => !g.wink && (!F.unit || g.rank === F.unit))
          .map(g => [g.id, g.views.wide])
      );
    }
  };
  // unitPool(S, files): {unit: [[photo file, …] for each colony]}, subject S's game photos grouped by colony (one
  // observation, o; a photo without one stands alone), its units under the ids its answer log holds (renamedId, with the
  // photo's species: a fish entry logs as its family); null when S names no pool or one of its files is missing.
  function unitPool(S, files) {
    const P = S && S.pool,
      make = P && POOLS[P.of];
    if (!make || !Array.isArray(files) || files.length < P.files.length || files.some(x => !x)) return null;
    const by = {};
    Object.entries(make(files, S) || {}).forEach(([n, L]) =>
      (L || []).forEach(p => {
        if (!p || !p.f) return;
        const O = (by[renamedId(S, n, p.t)] = by[renamedId(S, n, p.t)] || {}),
          c = (O[String(p.o || p.f)] = O[String(p.o || p.f)] || []);
        if (!c.includes(p.f)) c.push(p.f);
      })
    );
    return Object.fromEntries(Object.entries(by).map(([u, O]) => [u, Object.values(O)]));
  }
  // exposureOf(rows, pool): each player's photo exposure in one subject, from that subject's answer-log rows ([player,
  // time ms, unit shown, answered, right, mode, photos], any order)
  // and its unitPool: {player: [seen, of, hit, asked, units]}.
  // - Seen % = seen / of: the distinct game photos the player has been shown, out of the game photos of the units they
  //   have met (a question on it; units: how many, those with no game photo left out).
  // - Spread % = hit / asked, in time order: of the questions on a unit asked while it still had game colonies the player
  //   had never been shown, the share that showed one (a colony is one observation; a photo out of play now counts as a
  //   colony of its own). A count of colonies seen against questions would hide repeats (A, A, B scores 100%).
  function exposureOf(rows, pool) {
    const P = pool || {},
      col = new Map(),
      by = Object.create(null); // by player, no prototype (trustOf)
    Object.entries(P).forEach(([u, L]) => L.forEach((c, i) => c.forEach(f => col.set(u + '|' + f, i))));
    (rows || [])
      .map((r, i) => [r, i])
      .filter(([r]) => r && r[0] && P[r[2]] && String(r[6] || '').trim())
      .sort((a, b) => (Number(a[0][1]) || 0) - (Number(b[0][1]) || 0) || a[1] - b[1])
      .forEach(([r]) => {
        const u = String(r[2]),
          b = (by[r[0]] = by[r[0]] || {hit: 0, asked: 0, U: {}}),
          s = (b.U[u] = b.U[u] || {ph: new Set(), co: new Set(), left: P[u].length}),
          fs = String(r[6]).split(/\s+/).filter(Boolean),
          cs = new Set(fs.map(f => (col.has(u + '|' + f) ? col.get(u + '|' + f) : 'out|' + f)));
        if (s.left > 0) {
          b.asked++;
          if ([...cs].some(c => !s.co.has(c))) b.hit++;
        }
        cs.forEach(c => {
          if (s.co.has(c)) return;
          s.co.add(c);
          if (typeof c === 'number') s.left--;
        });
        fs.forEach(f => col.has(u + '|' + f) && s.ph.add(f));
      });
    return Object.fromEntries(
      Object.entries(by).map(([w, b]) => {
        const U = Object.entries(b.U);
        return [
          w,
          [
            U.reduce((t, [, s]) => t + s.ph.size, 0),
            U.reduce((t, [u]) => t + P[u].reduce((k, c) => k + c.length, 0), 0),
            b.hit,
            b.asked,
            U.length
          ]
        ];
      })
    );
  }
  // The starred (★) genera: on the slate, not numbered (data.json gen[n].n 0, not surveyed by IMR), there because they
  // look like surveyed genera (rule L5). lectureGroup(d, n): the IMR lecture group a genus is shown in, its own
  // (ig), else, for a ★ genus the lecture doesn't group, the group most of its Coral Finder look-alikes belong to (ties:
  // the first listed); 0 for none (app learn.js shownGroup). starRefs(d, n): the surveyed look-alikes in that group, the
  // genera its card names ("★ look-alike of Turbinaria, Tubastraea", learn.js starNote); [] for any other genus.
  // A ★ genus opens only once the genus its card compares it to has been met (its card, "Like Turbinaria, but corallites
  // about 6 mm", means nothing before Turbinaria). One engine (rule S1; one-engine audit step 4): the flat subject's build
  // writes the references on the unit's record as data, starAfter(d): `after`, the units it opens after (app.js build,
  // tools/ratedworld.js coralUnits, last, once its look-alikes, groups and slate are final), and the opening reads that
  // field on any subject's unit, never the corals' file: afterWaits(u, list, met), true while one of the units u.after
  // names is in list (the units the draw can open) and not met. A tree unit writes none, so it never waits. A reference
  // is always a surveyed genus, which never waits itself, and one not in the list never holds n back: no unit can wait
  // for ever.
  function lectureGroup(d, n) {
    const G = (d && d.gen) || {},
      g = G[n];
    if (!g || xGen(d)[n]) return 0;
    if (g.ig) return g.ig;
    const L = (g.look || []).filter(b => G[b] && G[b].ig),
      c = {};
    L.forEach(b => (c[G[b].ig] = (c[G[b].ig] || 0) + 1));
    return L.reduce((best, b) => (c[G[b].ig] > c[best] ? G[b].ig : best), L.length ? G[L[0]].ig : 0) || 0;
  }
  function starRefs(d, n) {
    const G = (d && d.gen) || {},
      X = xGen(d),
      g = G[n];
    if (!g || g.n || X[n]) return [];
    const k = lectureGroup(d, n);
    return (g.look || []).filter(b => G[b] && G[b].n && !X[b] && G[b].ig === k);
  }
  function starAfter(d) {
    Object.keys((d && d.gen) || {}).forEach(n => {
      const g = d.gen[n],
        R = starRefs(d, n);
      if (!isObj(g)) return;
      if (R.length) g.after = R;
      else delete g.after;
    });
    return d;
  }
  const afterWaits = (u, list, met) => ((u && u.after) || []).some(r => list.includes(r) && !met(r));

  // Photos on R2 (docs/ARCHITECTURE.md "Photos"): the site's photos (img/<f>.webp and its -m, -s,
  // -t files) are read from the Cloudflare R2 bucket that tools/r2_sync.sh mirrors img/ to, same paths under this base;
  // the site's own img/ is the fallback (app.js / admin.js photoFail, sw.js photo). The one switch: '' here sends the
  // app, the admin and the Coral ID Key back to img/ (sw.js only caches what it is asked for).
  const PHOTO_BASE = 'https://pub-934250f83b884a4f890497f2027ce251.r2.dev/';
  // The same files on the site: every R2 address in s (a URL, a srcset, an inline style) made relative again.
  const photoLocal = s => (PHOTO_BASE && typeof s === 'string' ? s.split(PHOTO_BASE).join('') : s);

  // Photos out of the repo (docs/ROADMAP.md): git keeps only the photos with no other backup (IMR lecture photos, our own
  // drawings); the photos with an online original (data.json / data/cand.json / fish-photos.json src: iNaturalist, Pierre's
  // own iNaturalist photos, FishBase) are to leave img/. So once R2 fails, a photo with an online original is read from
  // that original, at a light size, and only the others from the site's img/ (app.js photoFail, quiz.js pump, admin.js).
  // Our files are 240 ('t'), 480 ('s'), 960 ('m') and 1600 px (''); iNaturalist serves small (240 px), medium (500 px),
  // large (1024 px) and the original (up to 2048 px, often several MB, never asked for here).
  const ONLINE_SIZE = {t: 'small', s: 'medium', m: 'large', '': 'large'};
  // An online original (src) at the size closest to one of our files. Other hosts (FishBase: one file per photo, about
  // 500 px wide) as they are.
  const photoOnline = (src, size) => String(src).replace('/original.', `/${ONLINE_SIZE[size || ''] || 'large'}.`);
  // The photo file a site address names, on R2 or on the site: {f, size}, or null for any other address.
  function photoFileOf(u) {
    const m = /(?:^|\/)img\/([^/?#\s]+?)(?:-([tsm]))?\.webp(?:[?#]|$)/.exec(photoLocal(String(u || '')));
    return m ? {f: m[1], size: m[2] || ''} : null;
  }
  // The address that replaces a site photo's address u once R2 has failed: its online original at the same size when it
  // has one (look(f): the photo's record, with src), else the same file on the site. Any other address as it is.
  function photoAway(u, look) {
    const x = photoFileOf(u),
      p = x && look ? look(x.f) : null;
    return !x ? u : p && p.src ? photoOnline(p.src, x.size) : photoLocal(u);
  }
  // Every R2 address in a string (an src, a srcset, an inline style) replaced so.
  const R2_ADDR = PHOTO_BASE ? new RegExp(PHOTO_BASE.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + 'img/[^\\s"\'(),]+', 'g') : null;
  const photoAwayAll = (s, look) => (R2_ADDR && typeof s === 'string' ? s.replace(R2_ADDR, u => photoAway(u, look)) : s);
  // Whether one address is on R2: parsed as a URL, its origin (scheme, host and port, compared whole) is PHOTO_BASE's and
  // its path is under PHOTO_BASE's. An address that only names R2 elsewhere (in its path or query, before an @, inside a
  // longer host) is not on R2, nor is a relative or unparsable one. The URLs are parsed here, never when the file loads:
  // the sheet script's copy of this file (Code.gs) runs where URL does not exist.
  function photoOnR2(u) {
    if (!PHOTO_BASE || typeof u !== 'string') return false;
    try {
      const a = new URL(u),
        b = new URL(PHOTO_BASE);
      return a.origin === b.origin && a.pathname.startsWith(b.pathname);
    } catch (e) {
      return false;
    }
  }
  // Whether a string (an src, a srcset, an inline style) holds an R2 address: each absolute address in it tested whole.
  const photoHasR2 = s => typeof s === 'string' && (s.match(/https?:\/\/[^\s"'(),]+/g) || []).some(photoOnR2);
  // An element whose R2 photo failed (an <img>, or the figure holding a game photo's backdrop): its src, srcset, data-lo
  // (the 480 px fallback) and inline style point at the photo's online original, or at the site's copies for a photo with
  // none (no look: the site for every photo). keepLo: data-lo stays on R2 (under the service worker, which keeps photos
  // offline under their R2 address: the 480 px step then tries the offline copy first). True when it had an R2 address.
  // srcset before src: each change starts a new load, and the browser picks from the srcset.
  function photoFallback(el, look, keepLo) {
    let hit = false;
    if (PHOTO_BASE && el && el.getAttribute)
      for (const a of ['data-lo', 'style', 'srcset', 'src']) {
        const v = a === 'data-lo' && keepLo ? null : el.getAttribute(a);
        if (photoHasR2(v)) {
          el.setAttribute(a, photoAwayAll(v, look));
          hit = true;
        }
      }
    return hit;
  }
  // Every photo record (an object with f and src) under the roots given (data.json as built, the fish data), by name and
  // by online original: the fallback's look and the crops' reverse lookup.
  function photoIndex(...roots) {
    const f = new Map(),
      src = new Map(),
      seen = new Set();
    const walk = o => {
      if (!o || typeof o !== 'object' || seen.has(o)) return;
      seen.add(o);
      if (Array.isArray(o)) return o.forEach(walk);
      if (typeof o.f === 'string' && typeof o.src === 'string') {
        if (!f.has(o.f)) f.set(o.f, o);
        if (!src.has(o.src)) src.set(o.src, o);
      }
      for (const k in o) if (o[k] && typeof o[k] === 'object') walk(o[k]);
    };
    roots.forEach(walk);
    return {f, src};
  }
  // The crop to draw on an online original shown at address u (photoAway's): the site's files have Pierre's crop baked in
  // (curation.json crop, data.json cr, tools/fetch_approved.py), the original has not. As object-view-box
  // inset(top right bottom left), as the admin's crop preview (admin.js crSrc); a browser without it shows the whole
  // photo. '' for an uncropped photo, a photo still remote (r: 1: shown whole from iNaturalist anyway) or any other address.
  function photoCropOf(u, idx) {
    if (!idx || typeof u !== 'string') return '';
    const p = idx.src.get(u.replace(/#.*$/, '').replace(/\/(?:small|medium|large)\.(\w+)$/, '/original.$1')),
      c = p && !p.r && p.cr,
      pc = v => +(v * 100).toFixed(1);
    return Array.isArray(c) && c.length === 4 ? `inset(${pc(c[1])}% ${pc(1 - c[2])}% ${pc(1 - c[3])}% ${pc(c[0])}%)` : '';
  }

  // A photo that fails on R2 is asked from R2 once more after PHOTO_RETRY ms before any other source (a load test saw
  // about 1 request in 1000 fail on passing network errors, which a second try gets). An
  // element whose R2 photo fails for the first time: true, and a probe asks R2 again; if it loads, the element's src
  // and srcset are set again (the file now comes from the browser's cache), else fallback(el) runs (photoFallback).
  // The element keeps its attributes meanwhile. False otherwise: the caller falls back at once.
  const PHOTO_RETRY = 800;
  function photoRetry(el, fallback) {
    if (!PHOTO_BASE || !el || !el.getAttribute || !el.dataset || el.dataset.r2try) return false;
    const src = el.getAttribute('src') || '',
      set = el.getAttribute('srcset') || '',
      u = el.currentSrc || src;
    if (!photoOnR2(u)) return false;
    el.dataset.r2try = '1';
    setTimeout(() => {
      const t = new Image();
      t.onload = () => {
        if (set) el.setAttribute('srcset', set);
        if (src) el.setAttribute('src', src);
      };
      t.onerror = () => fallback(el);
      t.src = u;
    }, PHOTO_RETRY);
    return true;
  }

  // Typed answers (docs/LEARNING.md "Typed questions"; quiz.js): the player types the genus instead of picking 1 of 4
  // (recall, not recognition). Light spelling tolerance (1 letter on a short name, 2 on a long one), old names accepted
  // ("formerly X" in the genus's own lines), no suggestions while
  // typing, the phone's autocorrect and capitals off, an "I don't know" button (a miss), the right spelling shown after
  // the answer. A word that is no game genus, even with the tolerance, is no answer: the player is asked to check it.
  const TYPE = {
    // Edits allowed: one for a name of up to 6 letters, two beyond (Porites, Pocillopora).
    tol: n => (n <= 6 ? 1 : 2)
  };
  // Optimal string alignment distance (Levenshtein + a swap of two neighbouring letters, the commonest typo).
  // Three rows of the matrix only (the row being filled, the one above and, for the swap, the one above that): the same
  // values as the whole matrix, without allocating it (tests/typefast.test.js).
  function typeDist(a, b) {
    const m = b.length;
    let p2 = new Array(m + 1).fill(0),
      p1 = Array.from({length: m + 1}, (_, j) => j),
      r = new Array(m + 1).fill(0);
    for (let i = 1; i <= a.length; i++) {
      r[0] = i;
      for (let j = 1; j <= m; j++) {
        const c = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(p1[j] + 1, r[j - 1] + 1, p1[j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        r[j] = v;
      }
      [p2, p1, r] = [p1, r, p2];
    }
    return p1[m];
  }
  const typeNorm = s =>
    String(s || '')
      .trim()
      .split(/\s+/)[0] // "Acropora sp." or a species: the genus is the first word
      .toLowerCase()
      .normalize('NFD')
      .replace(/[^a-z]/g, '');
  // Every name a player may type: the genera cur (every genus the app knows, the slate's and the extra ones) and the old
  // names of their own "formerly X" lines (gx(name): the genus's record, its crit and imr lines). An old name that is
  // itself a game genus is left out: Duncanopsammia peltata was "formerly Turbinaria peltata", Turbinaria is still valid.
  // Returns [{k: normalised name, g: genus, old: the old name or ''}].
  function typeNamesOf(cur, gx) {
    const out = cur.map(n => ({k: typeNorm(n), g: n, old: ''}));
    cur.forEach(n => {
      const g = gx(n) || {},
        txt = [...(g.crit || []), ...(g.imr || [])].join(' ');
      for (const m of txt.matchAll(/formerly ((?:[A-Z][a-z]+)(?:\s*\/\s*[A-Z][a-z]+)*)/g))
        m[1]
          .split('/')
          .map(x => x.trim())
          .forEach(o => {
            if (!gx(o) && !out.some(x => x.k === typeNorm(o))) out.push({k: typeNorm(o), g: n, old: o});
          });
    });
    return out;
  }
  // What the typed text names among names (typeNamesOf): {g, old, exact} for one genus within the tolerance, {near:
  // [genera]} when two are as close by spelling (the player is asked to check the spelling), {shared: [units], exact}
  // for a name several units share typed exactly, {known} for a name that is no unit's (treeTypeNames known), null when
  // nothing is close. The closest names decide: a name typed exactly is never read as a slip of another.
  // norm: how the text is read (typeNorm, the first word, for genera; typeNormAll, the whole text, for fish entries).
  function typeMatchIn(names, text, norm = typeNorm) {
    const t = norm(text);
    if (t.length < 3) return null;
    // A name whose length differs from the text's by more than its tolerance is skipped unread: the distance is at
    // least the difference in length (each edit changes it by one at most), so the filter below would drop it anyway.
    const all = names
      .filter(x => Math.abs(x.k.length - t.length) <= TYPE.tol(x.k.length))
      .map(x => ({...x, d: typeDist(t, x.k)}))
      .filter(x => x.d <= TYPE.tol(x.k.length))
      .sort((a, b) => a.d - b.d);
    if (!all.length) return null;
    // The closest names decide. A name the game knows that is no unit's (known: treeTypeNames) closest: {known}, no
    // unit; else the units' names among them. Typed exactly, a name several units share is all of them ({shared}: the
    // answer is right for each, quiz.js typeUnit); two units as close by spelling only is {near} ("which one?").
    const top = all.filter(x => x.d === all[0].d),
      best = top.filter(x => !x.known);
    if (!best.length) return {known: 1, old: top[0].old, ...(top[0].w ? {w: 1} : {})};
    const gs = [...new Set(best.map(x => x.g))];
    // One name several units share, typed exactly or with a slip (every closest name the same key): shared, the slip
    // taking the spelling step as any name's; two names as close: near.
    if (gs.length > 1)
      return best[0].d === 0 || best.every(x => x.k === best[0].k)
        ? {
            shared: gs,
            old: best[0].old,
            // the name as written that the text reads as (Gobies), for the spelling step's correction
            name: best[0].nm || best[0].old,
            exact: best[0].d === 0,
            // each unit's own reading of it: its role (vr), how many of its species carry it (n, of), its gentle name (oft)
            by: Object.fromEntries(
              gs.map(g => {
                const x = best.find(y => y.g === g);
                return [
                  g,
                  {
                    ...(x.vr ? {vr: x.vr} : {}),
                    ...(x.n ? {n: x.n, of: x.of} : {}),
                    ...(x.oft ? {oft: x.oft} : {}),
                    ...(x.sc ? {sc: x.sc} : {})
                  }
                ];
              })
            )
          }
        : {near: gs};
    return {
      g: best[0].g,
      old: best[0].old,
      exact: best[0].d === 0,
      ...(best[0].alt ? {alt: 1} : {}),
      ...(best[0].oft ? {oft: best[0].oft} : {}),
      ...(best[0].vr ? {vr: best[0].vr} : {}),
      ...(best[0].n ? {n: best[0].n, of: best[0].of} : {}),
      ...(best[0].sc ? {sc: best[0].sc} : {})
    };
  }
  // What a typed text that is no unit of the rank asked names instead, for a nudge that gives nothing away
  // (docs/spec/quiz.md "Another rank or a common name"; quiz.js typeBind). other: the names of the units of the other
  // ranks ([{k, g, old, alt}], typeMatchIn's); x.sci: the scientific names at the rank asked, in the game or not (one
  // of them, or another name of a unit that is one, is no common name: the spelling message); x.common: the common
  // names at the rank asked; x.rank(g): the rank word of unit g; x.own(g): IMR's name for it, each part too. Returns
  // x.rank(g) for a unit's own name or a scientific name of it (Damselfishes, Pomacentridae; Scarinae for the book's
  // Parrotfishes), 'common' for any other name it goes by or a common name at the rank asked, '' otherwise. The lists'
  // names are read once per norm and name (TYPE_NORMED).
  const TYPE_NORMED = new Map();
  const typeNormed = norm => {
    let c = TYPE_NORMED.get(norm);
    if (!c) TYPE_NORMED.set(norm, (c = new Map()));
    if (c.size > 50000) c.clear(); // a bound, far above the subjects' lists
    return s => {
      let k = c.get(s);
      if (k === undefined) c.set(s, (k = norm(s)));
      return k;
    };
  };
  function typeElse(text, other, x = {}, norm = typeNorm) {
    const nm = typeNormed(norm),
      sci = new Set((x.sci || []).map(nm)),
      t = norm(text);
    if (!t || sci.has(t)) return '';
    const m = typeMatchIn(
      (other || []).filter(o => !sci.has(nm(o.old))),
      text,
      norm
    );
    if (m && m.known) return 'common';
    // A name the index lifts from below (treeNameIndex): a scientific name (a species', a genus's) is no common name (the
    // spelling message); a shared one is a common name unless it is a family's own (Holocentridae, Goby).
    if (m && (m.vr === 'ss' || m.vr === 'gs')) return '';
    if (m && m.shared)
      return /i[dn]ae$/i.test(m.old || '') || Object.values(m.by || {}).some(r => !r.vr)
        ? (x.rank ? x.rank(m.shared[0]) : '') || ''
        : 'common';
    if (m && !m.near) {
      const imr = String((x.own && x.own(m.g)) || ''),
        own = !m.old || /i[dn]ae$/i.test(m.old) || [imr, ...imr.split(/\s*&\s*|\s+and\s+/)].some(n => n && norm(n) === norm(m.old));
      return own ? (x.rank ? x.rank(m.g) : '') || '' : 'common';
    }
    const c = typeMatchIn(
      (x.common || []).filter(n => !sci.has(nm(n))).map(n => ({k: nm(n), g: 'common', old: ''})),
      text,
      norm
    );
    return c && !c.near ? 'common' : '';
  }
  // The spelling step: how a typed answer reads against the unit asked t, m being typeMatchIn's reading of it. 'exact':
  // one of its names, spelled right (capitals, accents and spaces aside); 'close': one of its names within the spelling
  // tolerance: still a right answer (the genus was recognised), but the player retypes it once (quiz.js typeBind);
  // 'other': another unit's name, close or exact (a wrong answer); 'none': nothing close, or two names as close (no
  // answer: the player is asked to check the spelling).
  // A name several units share ({shared}): as one of t's names when t is one of them, else 'other'; a known name that is
  // no unit's ({known}): 'none'.
  // sp: the species of the photo (its own taxon, quiz.js): a name of part of t only reads as t when it designates them
  // (typeFits), else 'other'.
  function typeVerdict(m, t, sp) {
    if (!m || m.near || m.known) return 'none';
    if (!typeFits(m, t, sp)) return 'other';
    if (m.shared) return m.exact ? 'exact' : 'close';
    if (m.g !== t) return 'other';
    return m.exact ? 'exact' : 'close';
  }
  // Does the reading m name unit t as the photo shows it? A name of t as a whole, or of part of t (sc: its species) when
  // the photo's species sp are among them: "Razorfish" counts for the wrasses on a razorfish's photo, never on another
  // wrasse's (docs/FISH_PATH.md). sp unknown ([]): read as t, nothing proves a mistake.
  function typeFits(m, t, sp) {
    if (!m || m.near || m.known) return false;
    const r = m.shared ? (m.shared.includes(t) ? (m.by || {})[t] || {} : null) : m.g === t ? m : null;
    if (!r) return false;
    return !r.sc || !(sp || []).length || r.sc.some(x => sp.includes(x));
  }
  // The letters of name to show in bold once a retyped spelling is still wrong (quiz.js typeSpell): those the typed text
  // got wrong, left out or swapped, along typeDist's alignment; a letter typed in excess marks the letter of name where it
  // went in. Returns indexes into [...name] (spaces and other signs are never marked). norm: as typeMatchIn's.
  function typeDiff(text, name, norm = typeNorm) {
    const a = norm(text),
      pos = [],
      L = [];
    [...String(name || '')].forEach((c, i) => {
      const k = c
        .toLowerCase()
        .normalize('NFD')
        .replace(/[^a-z]/g, '');
      if (k) (L.push(k[0]), pos.push(i));
    });
    const b = L.join(''),
      n = a.length,
      m = b.length;
    if (!m) return [];
    const d = Array.from({length: n + 1}, (_, i) => [i, ...Array(m).fill(0)]);
    for (let j = 1; j <= m; j++) d[0][j] = j;
    for (let i = 1; i <= n; i++)
      for (let j = 1; j <= m; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    const mark = new Set();
    let i = n,
      j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && a[i - 1] === b[j - 1] && d[i][j] === d[i - 1][j - 1]) (i--, j--);
      else if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && d[i][j] === d[i - 2][j - 2] + 1)
        (mark.add(j - 1), mark.add(j - 2), (i -= 2), (j -= 2));
      else if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + 1) (mark.add(j - 1), i--, j--);
      else if (j > 0 && d[i][j] === d[i][j - 1] + 1) (mark.add(j - 1), j--);
      else (mark.add(Math.min(j, m - 1)), i--);
    }
    return [...mark].map(k => pos[k]).sort((x, y) => x - y);
  }
  // The share of a genus's questions asked as typed ones, from its progress x (0 to 1, the % shown): none below T.from,
  // then a straight line between the points T.at ([progress, share], in order), flat after the last (model.js TYPED).
  function typedShare(x, T) {
    const at = T.at || [];
    if (!(x >= T.from) || !at.length) return 0;
    if (x <= at[0][0]) return at[0][1];
    for (let i = 1; i < at.length; i++)
      if (x <= at[i][0]) {
        const [x0, y0] = at[i - 1],
          [x1, y1] = at[i];
        return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      }
    return at[at.length - 1][1];
  }

  // What one answer proves, the weights of pgStep (docs/LEARNING.md "Progress (moving average) and mastery"), shared by
  // the app (model.js pgWeight, quiz.js answer) and the full replay below, so both run the same rules.
  // TARGET_P: the chance every question aims for, whatever its format (model.js PICKD.P, the difficulty controller:
  // about 80% right).
  const TARGET_P = 0.8;
  // The success aimed for follows the player's global level (strong players find the app challenging quickly, beginners
  // are not overwhelmed): AIM, points [global level, success], 85% up to a level
  // of 0.5, 75% from 1.5, a straight line between, flat outside (no cliff); TARGET_P (0.8, the middle) stays the game's
  // reference. model.js aimP (the photos aimed at, the opening's shaky bar) and the miss weight (pgMissW, in the game
  // and in the full replay) take it from here. docs/LEARNING.md "Beginners and experts".
  const AIM = [
    [0.5, 0.85],
    [1.5, 0.75]
  ];
  function aimOf(L) {
    const [[l0, p0], [l1, p1]] = AIM;
    return p0 + (p1 - p0) * Math.min(1, Math.max(0, ((Number(L) || 0) - l0) / (l1 - l0)));
  }
  const sigm = x => 1 / (1 + Math.exp(-x));
  // A right answer, w from 0 to 1: the plausible choices k ((1 − 1/k) / (1 − 1/4): 4 weigh 1, 3 0.89, 2 0.67), in full
  // when a genus it gets confused with is among the choices (look), PROG.LOOK when none is. model.js pgWeight finds look.
  // A typed answer (k infinite, model.js TYPED.k) counts in full: every genus, its look-alikes included, was a possible
  // answer.
  const pgRightW = (k, look) => Math.min(1, Math.max(0, (1 - 1 / k) / (1 - 1 / 4))) * (look || !isFinite(k) ? 1 : PROG.LOOK);
  // What a miss proves (a miss on a very hard photo does not mean the genus is badly known, and a miss must not cost more
  // than it proves; decision in docs/decisions/2026-11-18-decisions-from-code-comments.md): the Elo chance the player had
  // to get it right (ability th against the photo's difficulty d, k choices, as abilityStep), over the chance the game
  // aims for (aim: aimOf the player's global level, 85% to 75%, whatever the format: model.js aimP; TARGET_P, 0.8, when
  // not given). A photo at the player's level or easier: the miss counts in full; a harder one: less (1 unit harder:
  // 0.78; 2 units: 0.56). No new constant: the Elo and the photo targeting set it. The right answers keep their weight
  // (pgRightW): simulated, a photo factor on them only slowed everyone.
  // R: the recall expected after a break, for a comeback question (model.js comebackOf; 1 otherwise): the chance the
  // player had is then the recall-adjusted one, so a miss the rust explains costs less progress.
  function pgMissW(th, d, k, R = 1, aim = TARGET_P) {
    const e = (x, r = 1) => 1 / k + (1 - 1 / k) * r * sigm(x);
    return Math.min(1, e(th - d, R) / aim);
  }
  // What a right answer on a photo the player knows proves: only what memory does not explain. The
  // mirror of pgMissW (a ratio of chances, like it): the chance the player had on the same photos new over the chance
  // they had with their memory of them (fam, model.js famOf), at most 1: the share of such right answers that would have
  // come without the memory. A new photo (fam 0) keeps its full weight: simulated, a photo-difficulty factor on every
  // right answer only slowed everyone, so only the part memory explains is taken off. 4 choices, a photo at the game's
  // target (ability 1 above it): about x 0.93 shown never right, x 0.87 right once, x 0.84 right twice or more. The
  // room for surprise left ((1 - chance with memory) / (1 - chance new)) was tried and rejected: it put the progress
  // further below the truth than memory had put it above (docs/LEARNING.md "Photo memory").
  function pgMemW(th, d, fam, k, R = 1) {
    const e = x => 1 / k + (1 - 1 / k) * R * sigm(x);
    return fam >= 0 ? 1 : Math.min(1, e(th - d) / e(th - d - fam));
  }
  // Number of choices as the app scored an answer, from its log row: a typed answer (|t, quiz.js answer) none to guess
  // from (Infinity, model.js TYPED.k: no 1/k floor, as guessOf), |kN in the mode (the plausible choices, logged when
  // fewer than the buttons), a duel 2, else the genera offered (2-3), else 4.
  const kOf = (mode, choices) => {
    if (TYPED_RE.test(String(mode || ''))) return Infinity;
    const kq = /\|k(\d)/.exec(String(mode || ''));
    if (kq) return Number(kq[1]);
    if (/duel|\|d(\||$)/.test(String(mode || ''))) return 2;
    const n = String(choices || '')
      .split(/\s+/)
      .filter(Boolean).length;
    return n >= 2 && n < 4 ? n : 4;
  };

  // Player ability per unit (s.th), on the photo-difficulty scale: an Elo step after each answer (docs/LEARNING.md
  // "Ability per genus (Elo) and the global level", which gives the answer model, the volatility s.vr and each ELO
  // constant). Here, not in model.js, so the full replay (replayProgress) rebuilds the ability with the app's own step;
  // model.js ability / abilityStep call these on the app's P. abilityOf(P, n): a record with the old Easy/Medium/Hard
  // steps (s.lv) starts from the matching ability; a unit never answered from playerStart; one already answered from
  // its own estimate (s.th) plus the global level's move since its last own step (levelMove).
  const ELO = {th0: 0, kmax: 0.8, kmin: 0.25, n: 15, lo: -1.5, hi: 3, vr: 0.1, vg: 2};
  // p: the level the player's first-launch answer says (CHOICE, startVars(c).p), which a genus never answered starts
  // from (playerStart); 0, the default player's, when they have not answered.
  // from: the unit a unit never answered starts from instead (a fish species: its family, docs/FISH_PATH.md "Unlock
  // rules"; treeSpUnits from), once that unit has an ability of its own; none, or one
  // never answered: the global level, as any unit.
  const abilityOf = (P, n, p = 0, from) => {
    const s = (P || {})[n] || {};
    if (typeof s.th !== 'number' && from && from !== n && typeof ((P || {})[from] || {}).th === 'number') return abilityOf(P, from, p);
    if (typeof s.th !== 'number') return s.lv ? ELO.th0 + Math.min(2, s.lv) : playerStart(P, n, p);
    return Math.min(ELO.hi, Math.max(ELO.lo, s.th + levelMove(P, n, s)));
  };
  // The global level's move since the genus's own last step (s.lt: the level then), weighed by the genus's own
  // uncertainty 1 / (1 + answers / ELO.n), the share its own Elo step gives a new answer: a genus with few answers leans
  // on the level, one with many on itself. Both ways (a one-way rise was tried: biased upward, it over-rated a simulated
  // beginner by 0.5-0.7). No new constant. Taken in at the genus's next own step (eloStep). A record with no s.lt:
  // nothing until that step.
  function levelMove(P, n, s) {
    const G = (P || {})[LEVEL];
    if (n === LEVEL || !s || typeof s.lt !== 'number' || !G || typeof G.th !== 'number') return 0;
    return Math.round(((G.th - s.lt) / (1 + ((s.ok || 0) + (s.ko || 0)) / ELO.n)) * 100) / 100;
  }
  // w (response time, rtWeight): the step's size times w; 1 by default. The volatility follows the plain surprise
  // either way.
  // p: the first-launch answer's prior (abilityOf, playerStart), for a genus never answered. S: the shared slope of the
  // answer model (scoreAnswer slopeOf: 1 unless the sheet estimates it).
  function eloStep(P, n, s, good, d, k, w = 1, p = 0, S = 1, from) {
    const th = abilityOf(P, n, p, from),
      g = 1 / k,
      e = g + (1 - g) * sigm(S * (th - d)),
      m = (s.ok || 0) + (s.ko || 0);
    s.vr = Math.round(((1 - ELO.vr) * (s.vr || 0) + ELO.vr * ((good ? 1 : 0) - e)) * 1000) / 1000;
    // The global level's step has no floor (ELO.kmin is for a genus, which must ease off quickly when it starts going
    // wrong): the level pools every answer and now moves every genus (levelMove), so it settles as answers build up
    // (Pelánek's uncertainty function), the volatility still letting it catch up with a lasting change. With the floor a
    // run of early misses sank it (one real player to -0.41 against a fit of 0.56) and dragged the genera with it.
    const K = Math.min(ELO.kmax, Math.max(n === LEVEL ? 0 : ELO.kmin, ELO.kmax / (1 + m / ELO.n)) * (1 + ELO.vg * Math.abs(s.vr)));
    // Kept to 4 decimals for the global level (2 for a genus): without the floor its steps fall under 0.005 after a few
    // hundred answers, and rounding them to 2 decimals would lose every one.
    const r = n === LEVEL ? 1e4 : 100;
    s.th = Math.round(Math.min(ELO.hi, Math.max(ELO.lo, th + w * K * ((good ? 1 : 0) - e))) * r) / r;
    // The level this step was taken against (the level before this answer's own step on it); scoreAnswer moves it on to
    // the level after that step, so the genus never takes its own answer twice.
    if (n !== LEVEL && P && P[LEVEL] && typeof P[LEVEL].th === 'number') s.lt = P[LEVEL].th;
    delete s.lv;
    delete s.run;
  }

  // Response time (rule L1: the seconds taken to answer are evidence about that answer, never a decay; docs/LEARNING.md
  // "Response time"): a right answer's two ability steps (the unit shown and the global level) are taken times w =
  // clamp(1 - K z, LO, HI), z = log(seconds) minus the median log(seconds) of the player's own earlier timed answers; w
  // 1 for a miss, an answer without seconds, a typed answer and the first MIN timed answers. The earlier times live in
  // the global level's record (P[LEVEL].rt: how many timed answers took each number of tenths of a second), so the
  // median is exact, two devices' records add up (mergeProgress) and the full replay rebuilds it (replayProgress).
  const RTIME = {K: 1.5, LO: 0.5, HI: 1.5, MIN: 10};
  // The tenths of a second of a timed answer, or 0 when it does not count (no seconds, 0, a typed answer: k infinite).
  const rtTenths = (sec, k) => (typeof sec === 'number' && isFinite(sec) && isFinite(k) ? Math.round(Math.min(600, sec) * 10) : 0);
  // The median log(seconds) of the times in rt, null with fewer than RTIME.MIN (the mean of the two middle ones when even).
  // The record's keys, sorted, are kept beside it (RT_KEYS) and kept in step by rtAdd, so a replay of a long log does not
  // sort them again at every right answer (the admin's replay of every player spent 0.2 s there on a phone).
  // Kept only for a record whose keys are still those it saw (another change to it: sorted again); same result.
  const RT_KEYS = new WeakMap();
  const rtKeys = rt => {
    const c = RT_KEYS.get(rt);
    if (c && c.n === Object.keys(rt).length) return c.ks;
    const ks = Object.keys(rt)
      .map(Number)
      .filter(x => x > 0)
      .sort((a, b) => a - b);
    RT_KEYS.set(rt, {ks, n: Object.keys(rt).length});
    return ks;
  };
  function rtMedian(rt) {
    const ks = rt && typeof rt === 'object' ? rtKeys(rt).filter(x => rt[x] > 0) : [],
      n = ks.reduce((t, x) => t + rt[x], 0);
    if (n < RTIME.MIN) return null;
    const at = i => {
      let c = 0;
      for (const x of ks) if ((c += rt[x]) > i) return Math.log(x / 10);
    };
    return n % 2 ? at((n - 1) / 2) : (at(n / 2 - 1) + at(n / 2)) / 2;
  }
  // The weight of a right answer's ability steps from its seconds, against the player's earlier times (G: P[LEVEL]).
  // ti (step 2 of the time in the photo rating, Q452; docs/LEARNING.md "The player's time net of the photo's"): the
  // question's photo time term (ptimeQ: how much longer than their habit everyone takes on its photos, in the same log
  // seconds), taken off z, so a slowness the photo explains no longer counts against the player (and a speed it explains
  // no longer counts for them); 0 by default, the rule before.
  function rtWeight(G, sec, k, good, ti = 0) {
    const x = rtTenths(sec, k),
      m = good && x > 0 ? rtMedian(G && G.rt) : null,
      t = typeof ti === 'number' && isFinite(ti) ? ti : 0;
    return m === null ? 1 : Math.min(RTIME.HI, Math.max(RTIME.LO, 1 - RTIME.K * (Math.log(x / 10) - m - t)));
  }
  // The answer's seconds added to the player's times (after its own steps: z is against the earlier answers only).
  function rtAdd(G, sec, k) {
    const x = rtTenths(sec, k);
    if (!G || x <= 0) return;
    G.rt = G.rt || {};
    G.rt[x] = (G.rt[x] || 0) + 1;
  }

  // One scorer for an answer (docs/LEARNING.md "One scorer"): the live game (quiz.js answer) and the full replay
  // (replayProgress) score an answer through scoreAnswer(P, q), so a rule is written once and both give the same state.
  // P: the player's progress, changed in place. q: t, c ('' for none or "I don't know"), ok, k (Infinity typed), chs,
  // cv (c is a unit of the game: it then takes a miss too, rule L2), fx (a Find the X: c is the unit of the photo
  // tapped, whose record nothing moves; core.js findMode); ph the photo files seen, hint (a corallites hint
  // revealed after the answer: shown, never recognised); d0 (null: an answer that moves only the counts), fam, cf, look
  // (a boolean, or a function called after the offers are counted), R, Rc, df (taken by the ability steps' expectation
  // only); p, sec, timed, rt (true unless false: rtAdd records the seconds); z (a smaller fault's kind, weighed by
  // partOf); th, only for a row logged before the scorer (its logged th). Returns {th0, dm, e, w, look, rw}: the
  // ability before the answer, the question's difficulty with memory and mix-ups, the expected success (logged e), the
  // progress weight, the look-alike test and the time weight. What only the game knows stays in quiz.js answer, what
  // only the log knows in replayProgress. domIn: q.dom false keeps the former moving average; a record with s.dp, or
  // without s.pg, takes the domain-score bar.
  const domIn = (q, s) => q.dom !== false && (domOn(s) || typeof s.pg !== 'number');
  // The shared slope of the answer model: one input, used in the expectation (the ability step, the logged e) and in
  // the bar's posterior; 1 (the Elo's own) unless the game passes q.S.
  const slopeOf = q => (q && typeof q.S === 'number' && q.S > 0 ? q.S : 1);
  // mu: the genus offset gd of the genus the bar is for; df: this question's format offset, dt the typed format's (in
  // logits, a format easier than the app thought has a positive offset, as fmtOff, so the question counts as that much
  // easier: a 2-choice right answer, more often right than a 1 in 2 guess explains, proves less, and a 2-choice miss
  // weighs less; 0 unless the game passes the sheet's offsets).
  const domF = (q, mu) => ({mu: Number(mu) || 0, o: -(Number(q.df) || 0), t: -(Number(q.dt) || 0), S: slopeOf(q), z: partOf(q)});
  // A smaller fault (Q394 A, Pierre, 2026-11-17: "A"; docs/reviews/2026-11-18-species-step2-plan.md §3): on a species asked
  // by its scientific name, a common name typed is half a miss (cn), its genus alone (or with a second word no species of
  // the game has) a quarter of a miss (g); never a gain. The app names the kind (the answer's q.z, logged in its scoring
  // record, scoreRec z), the size is here, so a later size is one rules version and the whole log replays with it.
  // The sizes are starting values, read on the real answers later. The weight scales the miss's steps on the unit and
  // the global level (the bar's likelihood, the moving average, the Elo); its counts and recent results take a miss.
  const PART = {cn: 0.5, g: 0.25};
  const partOf = q => (q && !q.ok && typeof q.z === 'string' && Object.prototype.hasOwnProperty.call(PART, q.z) ? PART[q.z] : 1);
  // An answer scored on P (scoreStep, below). It keeps P's false-alarm counters (faAdd) at each write of a record's conf
  // or off; a step that throws drops them, so the next read counts the records as the throw left them.
  function scoreAnswer(P, q) {
    try {
      return scoreStep(P, q);
    } catch (e) {
      faDrop(P);
      throw e;
    }
  }
  function scoreStep(P, q) {
    const t = q.t,
      ok = !!q.ok,
      k = q.k,
      chs = q.chs || [],
      rec = n => {
        const x = (P[n] = P[n] || {});
        x.ok = x.ok || 0;
        x.ko = x.ko || 0;
        x.h = x.h || '';
        return x;
      },
      s = rec(t);
    // The choices offered beside it and the genus given instead, before the weights (the player's own mix-up rate).
    // Each count also kept in P's false-alarm counters (faAdd: by the unit offered or given, as faOf reads them).
    // A Find the X (q.fx; REE-26 point 11 a, Pierre, 2026-11-27): its choices are photos, the name asked is t's, so a
    // photo of x tapped is no name given for another unit's photo: the offers and the mix-up count on the pair as any
    // other (off, conf: the pair's own score, its coverage, its traps), and again in fo and fc, which take them out of
    // x's false-alarm rate (faOf), so they never count against x; no faAdd for them.
    const fx = !!q.fx,
      inc = (f, x) => ((s[f] = s[f] || {})[x] = (s[f][x] || 0) + 1);
    chs.forEach(x => x !== t && (fx ? inc('fo', x) : faAdd(P, t, s.off, x, 1), inc('off', x)));
    s[ok ? 'ok' : 'ko']++;
    s.streak = ok ? (s.streak || 0) + 1 : 0;
    if (!ok && q.c) (fx ? inc('fc', q.c) : faAdd(P, t, s.conf, q.c, 0), inc('conf', q.c));
    const scored = typeof q.d0 === 'number' && isFinite(q.d0),
      d0 = scored ? q.d0 : 0,
      fam = Number(q.fam) || 0,
      cf = Number(q.cf) || 0,
      R = typeof q.R === 'number' ? q.R : 1,
      p = Number(q.p) || 0,
      df = Number(q.df) || 0,
      zw = partOf(q), // a smaller fault's weight (Q394), 1 for any other answer
      dm = d0 + fam + cf,
      out = {dm, rw: 1, look: false, th0: null, e: null, w: null};
    if (scored) {
      // q.from, q.cfrom: the units the unit shown and the unit given start from when never answered (abilityOf from)
      const th0 = typeof q.th === 'number' ? q.th : abilityOf(P, t, p, q.from),
        look = typeof q.look === 'function' ? !!q.look() : !!q.look;
      let w = null;
      // The bar: the domain score from the player's own answers on the genus, the question's difficulty as the game
      // scores it (photo, memory, mix-ups), its format and recall (domStep); a record not rebuilt under these rules yet,
      // or a replay with q.dom false (rule D4), the moving average.
      if (domIn(q, s)) domStep(s, ok, dm, k, R, domF(q, q.mu));
      else {
        // The miss weighs against the aim at the player's level before this answer's own step on it.
        w = ok ? pgRightW(k, look) * pgMemW(th0, d0, fam, k, R) : pgMissW(th0, dm, k, R, aimOf((P[LEVEL] || {}).th)) * zw;
        s.pg = pgStep(pgOf(s), ok, w);
      }
      delete s.L; // BKT's knowledge, before s.pg
      s.u = (s.u || 0) + 1;
      // The ability: the genus shown against the question's difficulty with the memory and the mix-ups, a right answer's
      // step weighed by its time against the player's earlier ones, net of its photos' time term (q.ti; 0 without).
      const rw = q.timed === false ? 1 : rtWeight(P[LEVEL], q.sec, k, ok, Number(q.ti) || 0);
      eloStep(P, t, s, ok, dm - df, k, rw * zw, p, slopeOf(q), q.from);
      Object.assign(out, {th0, look, w, rw, e: 1 / k + (1 - 1 / k) * R * sigm(slopeOf(q) * (th0 - dm))});
    }
    // The global level: made at the first answer from the player's history (its counts hold this answer), then one step
    // each, with the same weight; this answer's seconds recorded after its steps (rtWeight compares with earlier ones).
    if (P[LEVEL]) P[LEVEL][ok ? 'ok' : 'ko']++;
    else P[LEVEL] = levelSeed(P);
    // Typed questions, every one and those on this genus (ty): any genus could have been typed, so each is a question where
    // any other genus was a possible answer, the false-alarm rate's denominator (faOf).
    if (!isFinite(k)) {
      // Per rank (rankKey: a fish family's f:, a genus's g:; the corals none): a typed answer can only be a unit of the
      // rank asked (quiz.js typeMatch), so only those are possible answers.
      const tk = (P[LEVEL].tyk = P[LEVEL].tyk || {}),
        rk = rankKey(t);
      tk[rk] = (tk[rk] || 0) + 1;
      s.ty = (s.ty || 0) + 1;
    }
    if (scored) {
      eloStep(P, LEVEL, P[LEVEL], ok, dm - df, k, out.rw * zw, p, slopeOf(q));
      // One surprise counted once (docs/LEARNING.md "One surprise, counted once"): the genus shown takes the level as it
      // stands after this answer's step on it, so its levelMove carries only the level's moves from the other answers
      // (against the level before, the genus would also take, at its next question, the level's step on this answer).
      s.lt = P[LEVEL].th;
    }
    if (q.rt !== false) rtAdd(P[LEVEL], q.sec, k);
    // Recent results over every game, newest last (an opening only after a right answer: model.js openRight).
    P[LEVEL].h = ((P[LEVEL].h || '') + (ok ? 1 : 0)).slice(-10);
    // The photos: those seen, shown and (a right answer) recognised; a hint revealed after the answer, shown only.
    const ps = (s.ps = s.ps || {});
    (q.ph || []).forEach(f => {
      const x = (ps[f] = ps[f] || [0, 0]);
      x[0]++;
      if (ok) x[1]++;
    });
    if (q.hint) (ps[q.hint] = ps[q.hint] || [0, 0])[0]++;
    s.h = (s.h + (ok ? 1 : 0)).slice(-10);
    // Rule L2: a wrong answer counts against the genus given too: its progress by the chance the player had on it
    // (its own ability now, against the photo's difficulty without the memory, which is of the genus shown; its recall
    // Rc after a break), a miss in its recent results, its run reset. Not its ability (docs/LEARNING.md "The genus wrongly
    // given in the Elo"): the Elo moves on the questions about the genus itself. Not in a Find the X (fx, above): the
    // unit of the photo tapped was not named, so nothing of its record moves.
    if (!ok && q.cv && q.c && q.c !== t && !fx) {
      const x = rec(q.c);
      if (scored) {
        const Rc = typeof q.Rc === 'number' ? q.Rc : 1;
        // The bar: no miss in its posterior (a false alarm, counted by its record's offers and mix-ups and taken off its
        // bar by faOf); a record under the moving average (s.pg): a miss on the photo shown.
        if (!domIn(q, x)) x.pg = pgStep(pgOf(x), false, pgMissW(abilityOf(P, q.c, p, q.cfrom), d0, k, Rc, aimOf(P[LEVEL].th)));
        delete x.L;
        x.u = (x.u || 0) + 1;
      }
      x.h = (x.h + '0').slice(-10);
      x.streak = 0;
    }
    return out;
  }
  // The scoring record logged with each answer (docs/spec/sync.md "The Answers tab", Scoring; docs/LEARNING.md "One
  // scorer"): the inputs scoreAnswer had that the replay cannot rebuild from the log (quiz.js answer's sc; the replay
  // rows' index LOG_SC), so a replay scores what the game scored. d d0, f fam, c cf, l the look-alike test (1 or 0), r
  // R, g Rc, h the hint revealed after the answer, o df (the sheet's fmt as the game had it, so a replay never takes
  // today's offsets for an answer scored with others; f, c, r, g, h and o left out at their default: 0, 0, 1, 1, none,
  // 0); m, n, t, s the domain-score bar's; z the kind of a smaller fault (PART: 'cn' or 'g'); i the photos' time term
  // the answer's time was netted of (kept even at 0; absent: a row logged before it). Numbers to 3 decimals, as the
  // game rounds them before scoring (scoreIn). x: the record as an object or its JSON; null when it has no d.
  const SC_MAX = 50;
  const r3 = x => Math.round(x * 1000) / 1000;
  const scNum = x => (typeof x === 'number' && isFinite(x) && Math.abs(x) <= SC_MAX ? r3(x) : null);
  function scoreRec(x) {
    let o = x;
    if (typeof o === 'string') {
      if (!o || o[0] !== '{') return null;
      try {
        o = JSON.parse(o);
      } catch (e) {
        return null;
      }
    }
    if (!isObj(o) || scNum(o.d) === null) return null;
    const out = {d: scNum(o.d)};
    if (scNum(o.f)) out.f = scNum(o.f);
    if (scNum(o.c)) out.c = scNum(o.c);
    if (o.l === 1 || o.l === true) out.l = 1;
    if (scNum(o.r) !== null && scNum(o.r) !== 1 && o.r >= 0 && o.r <= 1) out.r = scNum(o.r);
    if (scNum(o.g) !== null && scNum(o.g) !== 1 && o.g >= 0 && o.g <= 1) out.g = scNum(o.g);
    if (typeof o.h === 'string' && /^[A-Za-z0-9_.-]{1,120}$/.test(o.h)) out.h = o.h;
    // The domain-score bar's inputs: m the genus offset of the genus shown and n that of the genus given (kept even at 0:
    // absent means an older row, whose replay takes the sheet's gd), o (above) the format's offset df, which the bar takes
    // too, and t the typed format's dt (left out at 0), s the shared slope (left out at 1).
    if (scNum(o.m) !== null) out.m = scNum(o.m);
    if (scNum(o.n) !== null) out.n = scNum(o.n);
    if (scNum(o.o)) out.o = scNum(o.o);
    if (scNum(o.t)) out.t = scNum(o.t);
    if (scNum(o.s) !== null && o.s > 0 && scNum(o.s) !== 1) out.s = scNum(o.s);
    // z: the kind of a smaller fault (PART: cn, g; Q394), left out for any other answer.
    if (typeof o.z === 'string' && Object.prototype.hasOwnProperty.call(PART, o.z)) out.z = o.z;
    if (scNum(o.i) !== null) out.i = scNum(o.i);
    return out;
  }
  // The game's inputs rounded as they are logged (scoreRec), before it scores with them.
  const scoreIn = q => ({
    ...q,
    d0: r3(q.d0),
    fam: r3(q.fam || 0),
    cf: r3(q.cf || 0),
    R: r3(q.R === undefined ? 1 : q.R),
    Rc: r3(q.Rc === undefined ? 1 : q.Rc),
    df: r3(q.df || 0),
    ...(typeof q.mu === 'number' ? {mu: r3(q.mu)} : {}),
    ...(typeof q.muc === 'number' ? {muc: r3(q.muc)} : {}),
    ...(typeof q.dt === 'number' ? {dt: r3(q.dt)} : {}),
    ...(typeof q.S === 'number' ? {S: r3(q.S)} : {}),
    ...(typeof q.ti === 'number' && isFinite(q.ti) ? {ti: r3(q.ti)} : {})
  });
  // The question as the game had it, for every game that scores (quiz.js recordAnswer; the rated world, tools/ratedworld.js),
  // rounded as logged (scoreIn): what scoreAnswer scores and scoreLog keeps, so the full replay meets this very state. No page
  // state: the question is x, the model's reads are `model`.
  // x: t, c the unit shown and the one given ('' none); ok; k the plausible choices; chs the choices offered ([] typed); seen
  // the photos seen (a corallites hint left closed is none of them: unseen, named in hint only); fx a Find the X (the photo
  // tapped is no unit given); R, Rc the recalls of a comeback; like the unit a photo of the mimicry class resembles; z a smaller
  // fault's kind (a miss only); mq the mode logged (the format, fmtOf); timed false: no sec, no ti.
  // model: unit (a unit's record), single (the one-view term), photoDiff, famOf, confTerm, pgLook, startP, genusDiff, photoTimeQ
  // (timed only), pfmt (the sheet's format offsets; none without it).
  // d0 is the seen photos' mean difficulty, plus single for one alone; df and dt the format's and the typed format's offsets;
  // mu and muc the genus offsets of the unit shown and given; from and cfrom the unit a record never answered starts from
  // (a fish species: its family; abilityOf), as the sheet's replay does (treeReplayGen).
  const scoreInputs = (x, model) => {
    const {t, c, ok, chs, seen} = x,
      timed = x.timed !== false,
      F = model.pfmt ? model.pfmt() : null,
      gt = model.unit(t),
      gc = model.unit(c);
    return scoreIn({
      t,
      c,
      ok,
      k: x.k,
      chs,
      cv: !!gc,
      ...(x.fx ? {fx: true} : {}),
      ph: seen.map(p => p.f),
      hint: x.unseen ? x.unseen.f : undefined,
      d0: (seen.length === 1 ? model.single : 0) + seen.reduce((s, p) => s + model.photoDiff(t, p), 0) / Math.max(1, seen.length),
      fam: model.famOf(t, seen),
      cf: model.confTerm(t, chs, x.k),
      look: () => model.pgLook(t, chs, x.like),
      R: x.R,
      Rc: x.Rc,
      p: model.startP(),
      timed,
      ...(timed ? {sec: x.sec, ti: model.photoTimeQ(seen)} : {}),
      df: fmtOff(F, fmtOf(x.mq, chs.length)),
      ...(!ok && x.z ? {z: x.z} : {}),
      dt: fmtOff(F, 'typed'),
      mu: model.genusDiff(t),
      ...(!ok && gc ? {muc: model.genusDiff(c)} : {}),
      ...(gt.from ? {from: gt.from} : {}),
      ...(!ok && gc && gc.from ? {cfrom: gc.from} : {})
    });
  };
  // The record of a question scored by scoreAnswer (q after scoreIn, res its result): what quiz.js answer logs as sc.
  const scoreLog = (q, res) =>
    scoreRec({
      d: q.d0,
      f: q.fam,
      c: q.cf,
      l: res.look ? 1 : 0,
      r: q.R,
      g: q.Rc,
      h: q.hint || undefined,
      m: q.mu,
      n: q.muc,
      o: q.df,
      t: q.dt,
      s: q.S,
      z: q.z,
      i: q.ti
    });

  // Rules versions (docs/LEARNING.md "Full replay", Rules versions; docs/spec/sync.md "Full replay"; rules D5, D6, D8,
  // D9): every change to a rule that moves the progress appends an entry here, v (the next number), at (the date), why
  // (one line for the docs), msg (null, or the card every device which skipped this version shows once:
  // docs/spec/cards.md "The rules version's card"). The sync script, which embeds this file, replays a player's log
  // again when their stored replay is older than RV, and the app adopts a replay newer than the one it applied (sync.js
  // replayAdopt); the leaderboards follow on their own (Code.gs boardWarm_). RV_CARD: the standard recalculation card.
  const RV_CARD = {
    kind: 'update', // the card's kind (app.js cardShow, CARD_KINDS)
    t: 'Your progress was recalculated with the improved model',
    p: 'Your progress is now computed again from all your answers, with the rules the app uses today. It went from {from}% to {to}%. Every answer you gave is kept.',
    only: 'changed',
    min: 5
  };
  // The apology card of the domain-score bar's rules version (Pierre's text; docs/LEARNING.md "The domain-score bar"):
  // shown to every player whose % the adoption took down by a point or more (down: a rise gets the standard card when it
  // is of 5 points or more). ps: the key of a line the sheet serves (Code.gs notes_, the Notes tab; sync.js NOTES_KEY),
  // shown small under the text when it is set: Pierre's PS, which may name a player. A name is never written in the repo
  // (rule D2).
  const RV_SORRY = {
    kind: 'apology',
    kick: 'Sorry',
    t: 'Sorry: we recalculated your progress',
    p: "You've been learning so fast that our old way of counting couldn't keep up. It wasn't you, it was us: your new progress is lower, but you haven't lost anything you know.",
    // The two %, on a line of their own that never wraps.
    pct: 'Your progress: {from}% → {to}%',
    ps: 'card.rv8.ps',
    only: 'changed',
    min: 1,
    // Only to the players whose % went down (the card says the new progress is lower); a rise of
    // RV_CARD.min points or more gets the standard card instead (rvMsgs with skip, progress.js rvNoticeAdd).
    down: true
  };
  const RVS = [
    {
      v: 1,
      at: '2026-11-03',
      why: 'Full replay of each player by the sheet: moving average weighed by what each answer proves, photo memory, former-model learned marks dropped, no Elo step on the genus wrongly given, a genus ability moving with the global level and the miss weighed against the aim at that level (#415), a learned mark kept unless a miss logged after its exam takes it away as the game does',
      msg: RV_CARD
    },
    {
      v: 2,
      at: '2026-11-04',
      why: 'The opening pace and known mix-ups (#425): a question whose choices hold a genus the player mixes up with the one shown more than everyone does (3 or more plausible choices) counts as that much harder, for the ability, the global level and the weight of a miss',
      msg: RV_CARD
    },
    {
      v: 3,
      at: '2026-11-04',
      why: 'Hierarchical photo Elo (sheet v31): the genus offset enters the expectation the photo memory offsets are fitted against, so the memory offsets the replay uses change',
      // mem (?stats=1, Code.gs stats_) feeds replayProgress, so this version's replay gives other bars.
      msg: RV_CARD
    },
    {
      v: 4,
      at: '2026-11-04',
      why: "Answer time weighs right answers (Pierre, 2026-11-04): a right answer's ability steps, on the genus and the global level, times clamp(1 - 1.5 z, 0.5, 1.5), z its log seconds against the player's own median over their earlier timed answers (RTIME, rtWeight)",
      msg: RV_CARD
    },
    {
      v: 5,
      at: '2026-11-04',
      why: 'The first-launch question (#428): a genus never answered starts from the global level shrunk towards the level the player said (new 0, IMR course 0.5, know well 1.25), the answer in force at each answer (reefid-sync-coral-start, its history h, or the band below taken with Coral basics on the fallback card, ease)',
      msg: RV_CARD
    },
    {
      v: 6,
      at: '2026-11-06',
      why: 'One scorer (Q132, sheet v61): the game and the replay score an answer through scoreAnswer; an answer logged with its scoring record (photo difficulty, memory, mix-ups, look-alike test, recalls, a corallites hint revealed after it, shown but not recognised) replays exactly as the game scored it, an older row by its logged e as before',
      msg: RV_CARD
    },
    {
      v: 7,
      at: '2026-11-06',
      why: "One surprise counted once (Q137 part 1): the genus shown takes the global level as it stands after this answer's step on it, so levelMove carries only the level's moves from the other answers (a first right answer moved a genus 0.30, then 0.22 more through the level)",
      msg: RV_CARD
    },
    {
      v: 8,
      at: '2026-11-06',
      why: "Per-format offsets (Pierre, 2026-11-06, Q138; sheet v77): the ability steps of the genus and the global level expect each question with its format's offset from the real answers (fmtOffsetsOf: 2 plausible choices among 4, Again, Duel tab, typed...), so a 2-choice question right more often than 1 in 2 explains no longer over-credits the ability; an answer's scoring record logs the offset it was scored with (o), a row logged before the scorer takes today's",
      msg: RV_CARD
    },
    {
      v: 9,
      at: '2026-11-06',
      why: "The domain-score bar (Q127-Q129, Q135, sheet v87): a genus's bar is the share of all its possible photos the player would name alone and typed, the posterior expectation on a grid of abilities from a fixed population prior and the player's own answers on that genus only (format-aware, the photo's difficulty, memory and mix-ups as scored, a drift per answer so old answers fade), at most 95% until the mastery exam, which opens at 85% once the genus has been asked beside each of its look-alikes; a genus named by mistake counts as a false alarm, its bar less its false-alarm rate (Pr = H - FA, Snodgrass & Corwin 1988), not as a miss on its photos; it replaces the moving average s.pg, and the learned marks passed since 2026-11-02 are kept unless a miss logged after the exam takes them away",
      // The apology card; its PS from the sheet's Notes tab under the key card.rv8.ps, kept as it is so the row Pierre
      // added there still matches (progress.js rvNotice).
      msg: RV_SORRY
    },
    {
      v: 10,
      at: '2026-11-09',
      why: "The log is the only reference (rule D9; Pierre, 2026-11-09, Q322, Q330): the replay's record of a genus and its answer count win over the saved copy, also when the copy holds more answers there (they were counted twice: a save whose reply was lost, then another device's save, PR #824), and a genus the log has no answer on loses the answers the copy counts on it.",
      // No card (rule D6): the progress is updated everywhere without telling the player.
      msg: null
    },
    {
      v: 11,
      at: '2026-11-19',
      why: "Typed mix-ups in the pooled pairs (PR #1116; docs/decisions/2026-11-18-typed-answers-rest.md): a trusted player's typed answer that names another genus counts in the sheet's pooled pairs (conf) as offered once and mixed up (confAdd), so a row logged before its scoring record, whose mix-ups term and look-alike test the replay rebuilds from the pooled pairs, can replay differently; a row with its scoring record replays as before",
      // No card (rule D6).
      msg: null
    },
    {
      v: 12,
      at: '2026-11-19',
      why: "Live answers on units not opened count (rule L4, Pierre, 2026-11-18: live answers \"count without unlocking\"; the modes audit, step 3): a signed-in student's live answer on a unit the path has not opened is scored and logged like any answer, the unit staying closed until its card (it was dropped, never logged); its answers before the card are evidence, never the card's question (model.js askedOpen: the opening's pace, the card's question, readiness, the circles' gate). A log replays as before; every device takes the replay once",
      // No card (rule D6).
      msg: null
    },
    {
      v: 13,
      at: '2026-11-21',
      why: "The player's time net of the photo's (Q452, Pierre, 2026-11-21: \"si la lenteur vient d'une photo dure pour tout le monde, c'est injuste pour lui [...] il faut recalculer la progression de tous. On peut le faire en silence\"): a right answer's time weight takes off z its photos' time term (rtWeight ti: the mean of the photos' served terms, ptimeQ), so a slowness the photo explains no longer counts against the player; the game logs the term in the scoring record (i), and the sheet's replay nets every answer logged without it by the photos' terms served now (replayProgress photos), so every player's progress is recalculated, silently",
      // No card (rule D6; Q452: "en silence").
      msg: null
    },
    {
      v: 14,
      at: '2026-11-23',
      why: 'One 45-genus coral scale (rule L6; Pierre, 2026-11-20: "Les genres bonus dans les coraux devraient définitivement compter dans le progres global"; Q445 A, 2026-11-21: "une seule échelle de 45 genres, oui, et du coup le pourcentage actuel gardé comme score ardoise IMR"): the global progress % (the header, My progress, the achievements, the leaderboard) is the mean of the bars of every game genus, the slate\'s and the bonus genera\'s (core.js gameOf), for every player, opted in or not; today\'s % over the slate stays as the IMR slate score. No genus\'s bar moves; every device takes the replay once',
      // No card (rule D5).
      msg: null
    },
    {
      v: 15,
      at: '2026-11-23',
      why: "The level's answer count follows the log (rule D9; Q322, Q330, Pierre, 2026-11-09; docs/reviews/2026-11-09-level-count-checkpoints.md): the replay's count of the player's answers wins over the device's also when the device counts more (answers counted twice before #824), as every unit's record already did, and a level with no answer in the log keeps none (replayedOf, replayBase); the app's checkpoints count on their own answer clock (model.js tally), which never goes down. A device whose count agrees with the log keeps it; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 16,
      at: '2026-11-27',
      why: 'The replay counts each answer id once (REE-351; rule D5): a log that holds an id twice (a hand edit, a restore) counts that answer once (replayProgress, LOG_RID; Code.gs onceById_). A log with each id once replays as before; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)',
      // No card (rule D5).
      msg: null
    },
    {
      v: 17,
      at: '2026-11-30',
      why: "What was seen when answering (REE-26 point 11 a with REE-338 and REE-343, Pierre, 2026-11-27 ~08:43 Manila: «ok»): an answer is scored only once its photos are in (each shown photo loaded or failed for good, at least one loaded; a Find the X's four tiles all loaded), its clock starting then, and a photo that failed or a corallites hint left closed no longer enters its photo difficulty, its one-view term or its photo time term (quiz.js recordAnswer). Corals play no Find the X: the replay scores every logged answer as it was logged, so a log replays as before; this version marks the answers scored under it (the Answers' Context). Every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 18,
      at: '2026-12-03',
      why: "Unit ids spelt subject:rank:Key (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6c; REE-256; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2»), as the sea slugs' rules version 7 and the fish's 11: the corals' units are coral:genus:Acropora in the replay, the saved copies and the log it reads (every row of either spelling, a bare genus name included, is read as the scheme's); no rule changes. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    }
  ];
  const RV = RVS[RVS.length - 1].v;
  // The rules versions of the fish progress replayed by the sheet (SUBJECTS fish replayed rvs; docs/LEARNING.md "Fish:
  // the progress replayed from the answer log"): its own list, numbered from 1 as RVS is, so a fish
  // replay never makes a coral device take its replay again, nor the other way round. Each entry as in RVS; its card is
  // told under the subject's id (progress.js rvNoticeAdd: 'fish:1').
  const FISH_RVS = [
    {
      v: 1,
      at: '2026-11-08',
      why: "The fish progress replayed from the answer log (Pierre, 2026-11-08: recalculate every player's progress from their answers; Q298, Q310): a fish player's progress is replayed by the sheet from their fish answers (logged since sheet v60) with the corals' engine, each unit's bar before its first replay kept as a floor (until fish rules version 2)",
      msg: RV_CARD
    },
    {
      v: 2,
      at: '2026-11-09',
      why: "The log is the only reference (rule D9; Pierre, 2026-11-09, Q322, Q330): the replay's record of a unit and its answer count win over the saved copy, also when the copy holds more answers there (counted twice, or played before the fish log began: in no log, so dropped), and no floor any more: a unit's bar may go down.",
      // No card (rule D6).
      msg: null
    },
    {
      v: 3,
      at: '2026-11-17',
      why: "Learned asks each variant group (Pierre, 2026-11-17 10:52 Manila, Q391 b): a unit's mastery exam is passed only once each variant group it has (its juveniles; its sexes and colour phases), released by its own mastery, has a right answer, its exam drawing that group's photo while one is left (model.js varLeft, examPassed); a learned mark whose unit has a variant group with no right answer in the answer log is taken away by the sheet's replay for every player at once, the leaderboards included (rules D8, D9: replayProgress vars, fishVarTable, replayedOf; Code.gs subjVar_), silently (rule D6), its exam kept as passed but for that group",
      // No card (rule D6). The replay reads the variant table from this version (vars: replayProgress vars; sync.js
      // replayAdoptS).
      vars: true,
      msg: null
    },
    {
      v: 4,
      at: '2026-11-18',
      why: "The scientific genera of every circle (Pierre, 2026-11-18 ~06:32 Manila, \"lance\"; docs/FISH_PATH.md \"Levels\"): the genera of the families of circles 2 and 3 are units as circle 1's are (fishGenSets: their sibling genera as look-alikes, their family's line), so the sheet's replay counts a wrong pick of one against it (rule L2), its variant table holds them and the score's tree credits their species' scientific names with them (fishScoreTree, fishBoardTree), every player replayed at once, the leaderboards included (rules D8, D9), silently (rule D6)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 5,
      at: '2026-11-19',
      why: "The species by their scientific names (docs/reviews/2026-11-18-species-step2-plan.md; Q397, Q398, Pierre, 2026-11-18) and the smaller faults (Q394 A, Pierre, 2026-11-17): the sheet's replay reads every species in play under its genus unit as a unit (treeSpUnits 'sci', sci:<species id>: the other scientific species of its family as its look-alikes, its genus the unit it starts from), so a wrong pick of one counts against it (rule L2); a common name typed for a species' scientific name counts as half a miss, its genus alone as a quarter, never a gain (core.js PART, the scoring record's z); the leaderboard's tree gives each of those species its own entry (treeBoardTree). A log with no such answer replays as before; every player replayed at once, the leaderboards included (rules D8, D9), silently (rule D6)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 6,
      at: '2026-11-21',
      why: "The player's time net of the photo's (Q452, Pierre, 2026-11-21), as the corals' rules version 13: a right answer's time weight takes off z its photos' time term as the game logged it (the scoring record's i, rtWeight ti). The sheet's replay of this subject reads no pooled photo numbers, so an answer logged before the term was logged keeps its weight: a log with no such answer replays as before; every player replayed at once, silently (rule D6)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 7,
      at: '2026-11-23',
      why: "The level's answer count follows the log (rule D9; Q322, Q330, Pierre, 2026-11-09), as the corals' rules version 15: the replay's count of the player's answers wins over the device's also when the device counts more, and a level with no answer in the log keeps none; the app's checkpoints count on their own answer clock (model.js tally). A device whose count agrees with the log keeps it; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D6).
      msg: null
    },
    {
      v: 8,
      at: '2026-11-27',
      why: "The replay counts each answer id once (REE-351; rule D5), as the corals' rules version 16: a log that holds an id twice counts that answer once. A log with each id once replays as before; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 9,
      at: '2026-11-30',
      why: 'A Find the X\'s photo tapped is no name given (REE-26 point 11 a with REE-338 and REE-343, Pierre, 2026-11-27 ~08:43 Manila: «ok»): a wrong tap on "Find the A" stays a miss on A and a mix-up of the pair (its offers and mix-ups counted for the pair, its traps and its coverage), and no longer counts against the unit of the photo tapped (its recent results, run, exam, learned mark and false-alarm rate: scoreAnswer fx, faOf, replayProgress); and, as the corals\' rules version 17, an answer is scored only once its photos are in, a photo that failed for good out of its difficulty. The replay reads |f from the log, so every Find the X answered wrong replays the new way; every player replayed at once, silently (rule D6), the leaderboard included (rule D8)',
      // No card (rule D5).
      msg: null
    },
    {
      v: 10,
      at: '2026-12-02',
      why: "The species' hidden checklist (REE-27, Q395; Pierre, 2026-11-26 13:38 Manila, (g): «ok. A ce stade c'est moins grave qu'on ralentisse un peu»): the sheet's replay keeps one box per species unit (bx), ticked by right answers on two different days, each on a photo never shown to the player at Advanced or above (or an exam question), unticked by a miss on the species, shown or given for another (replayProgress, bxStep). No bar moves and nothing reads the box yet; every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    },
    {
      v: 11,
      at: '2026-12-02',
      why: "Unit ids spelt subject:rank:Key (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6b; REE-256; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2»), as the sea slugs' rules version 7: the fish's units are fish:family:Damselfishes, fish:genus:Naso, fish:species:s091 and fish:sciname:s091 in the replay, the saved copies and the log it reads (every row of either spelling, and of the first course's entries t01 to t63, is read as the scheme's); no rule changes. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      // No card (rule D5).
      msg: null
    }
  ];
  // The rules versions of the sea slugs' progress replayed by the sheet (SUBJECTS seaslug replayed rvs), their own list
  // numbered from 1, as FISH_RVS is. No card (rules D5, D6).
  const SEASLUG_RVS = [
    {
      v: 1,
      at: '2026-11-17',
      why: "The sea slugs' progress replayed from the answer log, as the fish's (rules D8, D9; their leaderboard, Pierre, 2026-11-17): a player's sea slug progress is replayed by the sheet from their sea slug answers with the same engine; the log is the only reference, a bar may go down.",
      msg: null
    },
    {
      v: 2,
      at: '2026-11-19',
      why: "The species by their scientific names (docs/reviews/2026-11-18-species-step2-plan.md §2.6, §2.7; Q397, Q398, Pierre, 2026-11-18) and the smaller faults (Q394 A, Pierre, 2026-11-17): the sheet's replay reads every species under its genus unit as a unit (treeSpUnits 'sci', sci:<species id>, Goniobranchus sp. 5 as sci:xgoniobranchussp5; the other species of its family as its look-alikes, its genus the unit it starts from), so a wrong pick of one counts against it (rule L2); its genus alone typed counts as a quarter of a miss, never a gain (core.js PART). A log with no such answer replays as before; every player replayed at once, the leaderboard included (rules D8, D9), silently (rule D6)",
      msg: null
    },
    {
      v: 3,
      at: '2026-11-21',
      why: "The player's time net of the photo's (Q452, Pierre, 2026-11-21), as the corals' rules version 13 and the fish's 6: a right answer's time weight takes off z its photos' time term as the game logged it (the scoring record's i). The replay reads no pooled photo numbers, so an answer logged before keeps its weight: a log with no such answer replays as before; every player replayed at once, silently (rule D6)",
      msg: null
    },
    {
      v: 4,
      at: '2026-11-23',
      why: "The level's answer count follows the log (rule D9; Q322, Q330, Pierre, 2026-11-09), as the corals' rules version 15 and the fish's 7: the replay's count of the player's answers wins over the device's also when the device counts more, and a level with no answer in the log keeps none; the app's checkpoints count on their own answer clock (model.js tally). A device whose count agrees with the log keeps it; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 5,
      at: '2026-11-27',
      why: "The replay counts each answer id once (REE-351; rule D5), as the corals' rules version 16 and the fish's 8: a log that holds an id twice counts that answer once. A log with each id once replays as before; every device takes the replay once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 6,
      at: '2026-11-30',
      why: "A Find the X's photo tapped is no name given (REE-26 point 11 a with REE-338 and REE-343, Pierre, 2026-11-27 ~08:43 Manila: «ok»), as the fish's rules version 9: a wrong tap stays a miss on the unit asked and a mix-up of the pair, and no longer counts against the unit of the photo tapped; an answer is scored only once its photos are in. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 7,
      at: '2026-12-01',
      why: "Unit ids spelt subject:rank:Key (docs/reviews/2026-11-23-one-id-scheme.md §3 step 6a; REE-256; Pierre, 2026-11-26 17:18 Manila, «ok pour les 2»): the sea slugs' units are seaslug:genus:Goniobranchus, seaslug:family:Chromodorididae, seaslug:sciname:s119434 in the replay, the saved copies and the log it reads (every row of either spelling is read as the scheme's); no rule changes. Every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    },
    {
      v: 8,
      at: '2026-12-02',
      why: "The species' hidden checklist (REE-27, Q395), as the fish's rules version 10: the replay keeps one box per species unit (bx), ticked by right answers on two different days, each on a photo never shown to the player at Advanced or above (or an exam question), unticked by a miss on the species, shown or given for another. No bar moves and nothing reads the box yet; every player replayed at once, silently (rule D6), the leaderboard included (rule D8)",
      msg: null
    }
  ];
  // A subject's rules versions (the corals' RVS, another subject's SUBJECTS replayed rvs) and the last of them (0: none).
  const rvsOf = id => {
    const S = subjectOf(id);
    return S.replay ? RVS : S.replayed && typeof S.replayed.rvs === 'function' ? S.replayed.rvs() : [];
  };
  const rvOf = id => (L => (L.length ? L[L.length - 1].v : 0))(rvsOf(id));
  // Whether a replay under rules version rv of subject id reads the variant table (FISH_RVS vars): this device's answers
  // replayed on top of the sheet's then recompute a unit's variant groups left (vl) with them.
  const rvVars = (id, rv) => rvsOf(id).some(e => e && e.vars && e.v <= rv);
  // The gate floor (rule D4): a sheet script version confirmed live, never the version the app is built against (Pages
  // deploys on a push to main, the script only at its next self-update, so the build's VERSION can run ahead of the live
  // script). Confirmed live: the sheet's Deploy log shows that version deployed and a serving check OK (Pierre,
  // 2026-12-02). The app reads the script version as at least this (sync.js sheetV), also before any reply (a new device,
  // an offline first launch), and no gate is left at or below it (tests/gates.test.js lists those removed). Raised by
  // hand in a PR; never above main's VERSION (the ratchet in tests/gates.test.js). Not a gate: tools/sheet_version.py
  // leaves it alone.
  const SHEET_FLOOR = 245;
  // The opening hold reads each answer's full prediction, the logged e with its format offset (holdE; REE-376, Pierre,
  // 2026-12-02 07:28: «2 oui»), from the script whose hold_ sums it so (rule D4): the device's live steps (model.js
  // holdStep through holdRead) and its sum of the sheet's h with the queued answers (holdSync, which reads the reply's own
  // v) do so only from there; before, the logged e alone, as the script before it sums. Changes no progress: no rules
  // version (rule D5).
  const HOLD_SHEET = 251;
  // The record format of an answer: the keys of a logged entry and what each means (docs/spec/answer.md "The fields").
  // 1: the first format stamped, with the Context and Offered columns. Raised by one whenever a key is added
  // or removed or changes meaning, with its line in docs/spec/answer.md "Record formats", so a reader can tell a blank
  // that means "not recorded then" from one that means "none".
  const ANS_FMT = 1;
  // An answer's Context (the Answers' Context, docs/spec/answer.md; docs/decisions/2026-11-27-answers-context-offered-columns.md,
  // with the Offered, offerOf): what produced it on the device, b the app build
  // that recorded it (sync.js appVer: "<build>-<hash>"; left out on a copy that has none), r the rules version of its
  // subject the device scored it under (rvOf), f the record format (ANS_FMT). The script adds its own version (v) when
  // it logs it (Code.gs context_). ctxRec: the same, each field checked, as the sheet keeps it ({} when none holds).
  const CX_B = /^[A-Za-z0-9._-]{1,40}$/;
  function ctxRec(x) {
    const o = {},
      n = v => Number.isInteger(v) && v >= 0 && v <= 99999;
    if (!isObj(x)) return o;
    if (typeof x.b === 'string' && CX_B.test(x.b)) o.b = x.b;
    if (n(x.r)) o.r = x.r;
    if (n(x.f)) o.f = x.f;
    return o;
  }
  // The record format a subject's answers carry: SEL_FMT (3: format 2's ids, and the selection record, below, in the Context)
  // once its units are spelt subject:rank:Key (SUBJECTS renamed scheme), else ANS_FMT; docs/spec/answer.md "Record formats".
  const SEL_FMT = 3;
  const ansFmtOf = S => (S && S.renamed && S.renamed.scheme ? SEL_FMT : ANS_FMT);
  const ctxOf = (b, r, S) => ctxRec({b, r, f: ansFmtOf(S)});
  // What a question showed (the Answers' Offered, docs/spec/answer.md "Offered"; REE-26 point 11(b)): every stimulus on
  // screen with its role, in the order shown, one rule for every format, each item [role, unit, what]:
  //   t: a photo of the unit asked (a corallites hint seen included, one left closed not): [t, unit, file stem];
  //   d: a photo of another unit shown beside it as a choice (a Find the X's decoy tile): [d, unit, file stem];
  //   a: the name asked (a Find the X's prompt): [a, unit, form];
  //   c: a name offered as a choice (the right one included): [c, unit, form];
  //   r: a typed answer's option set, as a rule: [r, the class asked (its rank, and its kind of name when it has one),
  //      'names'] (every name the game knows for a unit of that class in the answer's content, cv: quiz.js typeMatch).
  // form: how a name showed (OF_FORMS): c a common name, s a scientific one, then the other kind when a line under it
  // showed one too (cs, sc). A photo without a file id (an iNaturalist candidate not downloaded yet) is there with an
  // empty stem. In: t the unit asked; ph the file stems of its photos shown; tiles [[unit, stem]] the
  // photos offered as the choices (a Find the X: t's photo is t, the others d), with the name asked; chs the names
  // offered; form(unit) their form; rule the class of a typed answer ('' none).
  const OF_FORMS = ['c', 's', 'cs', 'sc'];
  function offerOf({t, ph = [], tiles = null, chs = [], form = () => 's', rule = ''}) {
    const L = [];
    if (tiles) {
      L.push(['a', t, form(t)]);
      tiles.forEach(([n, f]) => L.push([n === t ? 't' : 'd', n, f]));
    } else ph.forEach(f => L.push(['t', t, f]));
    chs.forEach(n => L.push(['c', n, form(n)]));
    if (rule) L.push(['r', rule, 'names']);
    return L;
  }
  // Offered as the sheet keeps it (Code.gs offered_): a list of at most OF_MAX.n items, each checked; null when any
  // fails (the cell is then written blank, never a part of what was shown). Caps sized for the long readable ids to
  // come (REE-311 point 9: subject:rank:Key, at most 33 characters measured on 1,359 ids): a unit or a photo at most 80
  // characters, the cell at most 2,000.
  const OF_MAX = {n: 12, unit: 80, ph: 80, cell: 2000};
  const OF_UNIT = /^[A-Za-z][A-Za-z0-9 :_.-]*$/,
    OF_PH = /^[A-Za-z0-9_.-]*$/,
    OF_CLASS = /^[a-z]{1,20}(:[a-z]{1,10})?$/;
  function offerRec(x) {
    if (!Array.isArray(x) || !x.length || x.length > OF_MAX.n) return null;
    const ok = it => {
      if (!Array.isArray(it) || it.length !== 3 || !it.every(s => typeof s === 'string')) return false;
      const [r, u, w] = it;
      if (r === 'r') return OF_CLASS.test(u) && w === 'names';
      if (u.length > OF_MAX.unit || !OF_UNIT.test(u)) return false;
      if (r === 't' || r === 'd') return w.length <= OF_MAX.ph && OF_PH.test(w);
      return (r === 'a' || r === 'c') && OF_FORMS.includes(w);
    };
    if (!x.every(ok)) return null;
    const L = x.map(it => it.slice());
    return JSON.stringify(L).length <= OF_MAX.cell ? L : null;
  }
  // An answer's selection record (docs/LEARNING.md "Selection in shadow"; docs/reviews/2026-12-02-selection-record-design.md
  // section 2.1; REE-377): how its question was chosen, the entry's sl, which the sheet keeps in the Context as s (Code.gs
  // context_). Its keys in this order: v the selection policy version (model.js SEL_V), t the aim, ta the temporary aim,
  // r the route that chose the question (SEL_ROUTES), pp the planned prediction, pd the prediction as scored, wa an Again's
  // waiting age (answers since its mix-up), sa and sb the shadow selectors' choices [unit, chance], fb selector B's
  // fallback (SEL_FBS), pl the pool's stamp. selCheck: the record as the sheet keeps it, each key checked, an unknown one
  // left out; null when v or r is missing, any key fails or it passes SEL_MAX characters (the Context then keeps no s,
  // the answer is logged as ever). Logged only: no score, replay or rule reads it, so it needs no rules version (rule D5).
  const SEL_KEYS = ['v', 't', 'ta', 'r', 'pp', 'pd', 'wa', 'sa', 'sb', 'fb', 'pl'],
    SEL_ROUTES = ['draw', 'open', 'again', 'duel', 'findx', 'exam', 'comeback', 'custom'],
    SEL_FBS = ['one', 'near', 'hard', 'easy', 'gap'],
    SEL_MAX = 400;
  function selCheck(x) {
    if (!isObj(x)) return null;
    const chance = v => typeof v === 'number' && isFinite(v) && v >= 0 && v <= 1,
      count = v => Number.isInteger(v) && v >= 0 && v <= 99999,
      pick = v =>
        Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && v[0].length <= OF_MAX.unit && OF_UNIT.test(v[0]) && chance(v[1]),
      ok = {
        v: v => Number.isInteger(v) && v >= 1 && v <= 9999,
        t: chance,
        ta: chance,
        r: v => SEL_ROUTES.includes(v),
        pp: chance,
        pd: chance,
        wa: count,
        sa: pick,
        sb: pick,
        fb: v => SEL_FBS.includes(v),
        pl: v => typeof v === 'string' && /^[0-9a-z]{8}$/.test(v)
      };
    if (x.v === undefined || x.r === undefined) return null;
    const o = {};
    for (const k of SEL_KEYS) {
      if (x[k] === undefined) continue;
      if (!ok[k](x[k])) return null;
      o[k] = Array.isArray(x[k]) ? x[k].slice() : x[k];
    }
    return JSON.stringify(o).length <= SEL_MAX ? o : null;
  }
  // An answer's id, its attempt id: made on the device once per answer, kept with it in the queue and sent as it is at
  // every try, so the sheet logs it once whatever the retries (Code.gs logAnswers_ skips an id the Answers tab already
  // has, or one met earlier in the same send). The time in base 36 (8 characters, a letter first until 2059) and 8 random
  // characters from the device's crypto: 16 characters of a-z and 0-9, under the sheet's 20 (logIdOk).
  // Enough random characters that two answers of one millisecond never meet (the sheet would skip the second as a
  // resend). rnd: the random bytes (tests); else crypto.getRandomValues, else Math.random (a runtime without crypto,
  // never a browser the app runs in).
  const AID = 'abcdefghijklmnopqrstuvwxyz0123456789';
  function answerId(now = Date.now(), rnd) {
    const c = typeof crypto !== 'undefined' && crypto && crypto.getRandomValues ? crypto : null,
      b = rnd || (c ? c.getRandomValues(new Uint8Array(8)) : Array.from({length: 8}, () => Math.floor(Math.random() * 256)));
    return Number(now).toString(36) + Array.from(b, x => AID[x % 36]).join('');
  }
  // Whether the sheet logs an answer of this id (Code.gs logAnswers_, freshAnswers_): one with an id of a-z and 0-9 only,
  // as answerId makes it. A save's or an anonymous send's acknowledgement (log) covers only these: an entry with another
  // id, or none, is never logged, so it stays in the device's queue (sync.js logAcked, REE-351).
  function logIdOk(id) {
    return !!id && /^[a-z0-9]+$/.test(String(id));
  }
  // The content version of an answer (docs/spec/sync.md "The Answers tab", Content version): a short id of the content
  // its subject's units were built from on this device, so analyses and replays can tell which content an answer saw.
  // files: the version of each data file the units are built from, in a fixed order (app.js contentVer, fileVer); cur:
  // the curation they were built under, the subject's part only (curPart); st: the structure stamp in force
  // (structStamp). 'c' and a hash53 (12 characters at most): a letter first, so the sheet never reads it as a number.
  function contentVersion(S, cur, files, st) {
    const f = (files || []).map(x => (x == null || x === '' ? '-' : String(x)));
    return 'c' + hash53(JSON.stringify([f, hash53(JSON.stringify(curPart(S, cur))), String(st || '')]));
  }
  // The subject's part of the curation (curation.json, or its players' copy): a tree subject's own key (SUBJECTS admin
  // cur: fish, seaslug) and the root keys every subject reads (CUR_SHARED: the exclusions, read by treeGone and treePhotos
  // for the tree subjects); the first subject's (admin cur ''), the root without the other subjects' keys.
  const CUR_SHARED = ['exclude'];
  function curPart(S, cur) {
    if (!isObj(cur)) return null;
    const k = S && S.admin && S.admin.cur;
    if (k) return Object.fromEntries([k, ...CUR_SHARED].filter(x => x in cur).map(x => [x, cur[x]]));
    const own = new Set(SUBJECTS.map(X => X.admin && X.admin.cur).filter(Boolean));
    return Object.fromEntries(
      Object.keys(cur)
        .filter(x => !own.has(x))
        .map(x => [x, cur[x]])
    );
  }
  // The messages a device that last applied version `from` shows once it applied version `to`: one per version that
  // has one, oldest first; the same message (RV_CARD) once, at the last version that has it, so a device that skips
  // several versions sees one recalculation card with its progress before and after the whole jump. An apology (kind
  // 'apology', RV_SORRY) in the jump says what the standard card says, and more: the standard card is then left out.
  // skip: leave the apologies out (a player whose % did not go down: progress.js rvNoticeAdd), the standard card back.
  // sid: the subject whose rules versions they are (rvsOf: the corals' RVS by default, fish FISH_RVS).
  const rvMsgs = (from, to, skip = false, sid) => {
    // A jump to a version without a card (rule D6) shows none, not even the card of a version it skips.
    const V = (sid ? rvsOf(sid) : RVS).find(x => x.v === to);
    if (V && !V.msg) return [];
    const L = (sid ? rvsOf(sid) : RVS)
      .filter(x => x.v > (from || 0) && x.v <= to && x.msg && !(skip && x.msg.kind === 'apology'))
      .filter((x, i, A) => !A.slice(i + 1).some(y => y.msg === x.msg));
    return L.some(x => x.msg.kind === 'apology') ? L.filter(x => x.msg !== RV_CARD) : L;
  };

  // Full replay (docs/LEARNING.md "Full replay"; docs/spec/sync.md "Full replay"): every player's progress rebuilt from
  // the answer log, in time order, with today's rules, every answer through scoreAnswer. rows: the answer log (the
  // sheet's readAnswers rows, Code.gs rowOf_, or the app's own through logRow: [id, time ms, genus shown, answered,
  // right 0|1, mode, photos, expected e, ability th, new photos, choices, (11: unused here), seconds (null without),
  // (13 to 21: unused here), the scoring record (LOG_SC: scoreRec, null without)]). o: gen (the units: look-alikes
  // look, family fam), mem (?stats=1 mem; the prior without), conf (?stats=1 conf), since ({id: time ms}: only the
  // answers after a reset), memory false (no photo memory) and time false (no response time) for a what-if, fmt
  // (?stats=1 fmt, for a row without a scoring record; one with it replays its own o), start ({id: player}: a replay to
  // go on from, as returned here, the sheet's with this device's unconfirmed answers on top; copied, never changed),
  // onAnswer(row, {d, fam, cf, k, w, look}), dom false (the moving average instead of the bar), gd (the genus offsets
  // for rows logged without them), vars (the variant table), starts (the first-launch records by player). Returns {id:
  // {P: {unit: {dp, ds, ok, ko, h, ps, off, conf, u, th, lt, vr, streak, at, du, lx, lm, bx}, '~level': {ok, ko, th, vr,
  // at, rt}}, n, used, rep}}: pg in place of dp and ds with dom false or from a start record that holds one; u the
  // answers that moved the bar, du a look-alike duel won, lx the last miss on it shown or given, lm the last that took
  // it below the keep rule (keepsMark); bx a species' box (bxStep); n the rows read, used those replayed, rep those on a photo already shown.
  // MEM_LOGGED, CF_LOGGED: from then the logged e includes the photo memory, then the mix-ups term, taken out again for
  // an older row's difficulty. The mastery exam is not replayed (replayedOf).
  const MEM_LOGGED = Date.UTC(2026, 10, 3, 4, 46); // from then the app's logged e includes the photo memory
  // From then the app's logged e includes its mix-ups term (model.js confTerm; the instant tools/abilityeval.js CF_FROM
  // reads on the sheet's wall clock), taken out again here. An app not yet updated logs a few answers without it after.
  const CF_LOGGED = Date.UTC(2026, 10, 3, 15, 35);
  // The first-launch record's history (docs/spec/cards.md "The record", h): an append-only list of timestamped events,
  // merged between devices as a union (startUnion), from which the answer, the silent ease and the prior at any time
  // are derived (startNorm, startPriorAt): a choice event [c, answers then, time, via], an ease event [the band below,
  // answers then, time, 'ease', the answer it eased, the time of that answer's choice event]. Every event is kept and
  // the list never compacted (that would not commute with the union); START_CAP is only a safety bound.
  const START_CAP = 200;
  const stTime = x => (typeof x[2] === 'number' ? x[2] : -Infinity);
  const stEase = x => x[3] === 'ease';
  const stKey = x => (stEase(x) ? `e|${x[2]}|${x[0]}|${x[4]}|${x[5]}` : `c|${x[2]}|${x[0]}`);
  function startEvents(rec) {
    if (!isObj(rec)) return [];
    const h = Array.isArray(rec.h) && rec.h.length ? rec.h : startOpt(rec.c) ? [[rec.c, rec.at || 0, rec.t, rec.via || '']] : [],
      e = rec.ease,
      ev = (
        Array.isArray(e) && startOpt(e[0]) && !h.some(x => Array.isArray(x) && stEase(x))
          ? [...h, [e[0], e[1] || 0, e[2], 'ease', rec.c]]
          : h
      ).filter(x => Array.isArray(x) && startOpt(x[0]));
    // An ease without its choice's time: the latest choice of that answer at or before it, in this record.
    return ev.map(x => {
      if (!stEase(x) || typeof x[5] === 'number') return x;
      const ch = ev
        .filter(y => !stEase(y) && y[0] === x[4] && stTime(y) <= stTime(x))
        .sort((a, b) => stTime(a) - stTime(b))
        .pop();
      return [x[0], x[1], x[2], 'ease', x[4], ch && typeof ch[2] === 'number' ? ch[2] : null];
    });
  }
  // The events of several records, once each (by kind, time and value), oldest first (a choice before an ease at the
  // same time, then by value: the same order whichever record comes first), START_CAP at most (the latest).
  function startEventsOf(...recs) {
    // One per key; between two copies of an event that differ only in their details (answers then, via), the same one
    // whichever record comes first.
    const by = new Map();
    recs.flatMap(startEvents).forEach(x => {
      const k = stKey(x),
        y = by.get(k);
      if (!y || JSON.stringify(x) < JSON.stringify(y)) by.set(k, x);
    });
    return [...by.values()]
      .sort(
        (a, b) =>
          stTime(a) - stTime(b) || (stEase(a) ? 1 : 0) - (stEase(b) ? 1 : 0) || (stKey(a) < stKey(b) ? -1 : stKey(a) > stKey(b) ? 1 : 0)
      )
      .slice(-START_CAP);
  }
  // The choice event and the ease in force at time t (Infinity: now) over a sorted event list.
  function startStateAt(ev, t) {
    let ch = null,
      ez = null;
    ev.forEach(x => {
      if (stTime(x) > t) return;
      if (!stEase(x)) ((ch = x), (ez = null));
      else if (ch && x[4] === ch[0] && x[5] === ch[2]) ez = x; // the very choice event it eased
    });
    return {ch, ez};
  }
  // A short fingerprint of a record's history (the sheet's replay cache, Code.gs replay_: a replay made with another
  // history is not reused): '' with no record.
  function startFp(rec) {
    const ev = startEventsOf(rec);
    if (!ev.length) return '';
    let h = 5381;
    const s = JSON.stringify(ev.map(x => (stEase(x) ? [x[0], x[2], 'ease', x[4], x[5]] : [x[0], x[2]])));
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  // The first-launch answer's prior at time t (CHOICE): the eased band's while an ease is in force, else the
  // answer's, 0 before the first answer (the player then played as the default player). The replay steps the ability
  // with it (o.starts).
  function startPriorAt(rec, t) {
    const {ch, ez} = startStateAt(startEventsOf(rec), t);
    return ez ? startVars(ez[0]).p : ch ? startVars(ch[0]).p : 0;
  }
  // The epoch of a record's fallback window: its last reset (wt), else the answer's time.
  const startWt = x => (x && typeof x.wt === 'number' ? x.wt : (x && x.t) || 0);
  // A record with its fields derived from its history: c, at, t, via the last choice; ease the ease in force on it.
  function startNorm(rec) {
    if (!isObj(rec)) return null;
    const h = startEventsOf(rec),
      {ch, ez} = startStateAt(h, Infinity);
    if (!ch) return null;
    const out = {...rec, h, c: ch[0], at: ch[1], t: ch[2], via: ch[3]};
    if (ez) out.ease = [ez[0], ez[1], ez[2]];
    else delete out.ease;
    return out;
  }
  // Two devices' records merged (model.js startMerge, sync.js signIn): the union of their histories; the fallback window
  // (w, hd, v, wt) of the record that holds the current answer, on the same answer the later window epoch (a progress
  // reset) then the longer window; the fallback cards shown on either.
  function startUnion(a, b) {
    const A = startNorm(a),
      B = startNorm(b);
    if (!A || !B) return A || B;
    const h = startEventsOf(A, B),
      {ch} = startStateAt(h, Infinity),
      own = x => x.c === ch[0] && x.t === ch[2],
      n = x => (Array.isArray(x.w) ? x.w.length : 0),
      W =
        own(A) && own(B)
          ? startWt(A) !== startWt(B)
            ? startWt(A) > startWt(B)
              ? A
              : B
            : n(A) >= n(B)
              ? A
              : B
          : own(B) && !own(A)
            ? B
            : A;
    return startNorm({...W, h, fb: {...(B.fb || {}), ...(A.fb || {})}});
  }
  // Pierre's change of a player's first-launch answer for one subject (docs/spec/admin-players.md, The starting answer;
  // Code.gs users_ userStart): a choice event appended to the history, via 'admin', at now or just after the latest
  // event, never an event taken away; the fallback window starts again from it. data: the player's saved copy (keysIn
  // names, _acct and the rest kept); s: the subject id; c: the answer (CHOICE.opts); now: ms. Returns {data, start: the
  // new record}, or null when nothing is to change (an unknown subject or answer, a subject without the question, or no
  // answer saved for it).
  function startAdminSet(data, s, c, now) {
    if (!isObj(data) || !startOpt(c) || !SUBJECTS.some(S => S.id === s && S.start)) return null;
    const k = startKey(s),
      old = keyLegacy(k),
      parse = x => {
        try {
          return JSON.parse(x || 'null');
        } catch (e) {
          return null;
        }
      },
      rec = startNorm(parse(typeof data[k] === 'string' ? data[k] : old && data[old]));
    if (!rec) return null;
    const P = parse(data[subjKey(s, 'progress')]),
      L = isObj(P) && isObj(P[LEVEL]) ? P[LEVEL] : {},
      num = x => (typeof x === 'number' && isFinite(x) && x > 0 ? x : 0),
      a = num(L.ok) + num(L.ko),
      ev = startEvents(rec),
      t = Math.max(Math.round(Number(now) || 0), ...ev.map(x => stTime(x) + 1).filter(isFinite)),
      {w, hd, v, wt, ...rest} = rec,
      start = startNorm({...rest, w: [], h: startEventsOf({h: [...ev, [c, a, t, 'admin']]})}),
      json = JSON.stringify(start),
      out = {...data, [k]: json};
    if (old && old in data) out[old] = json;
    return {data: out, start};
  }
  // The species' hidden checklist (docs/reviews/2026-11-23-fish-species-exams-design.md §3, with docs/decisions/2026-12-02-species-box.md):
  // one box per species unit (a unit whose level's rank is the species: LEVELS cn and sci), kept on its record as bx and
  // derived from the answer log, so every device and the sheet agree. A box ticks on right answers on two different
  // days, each a qualifying answer: an ordinary question on a photo this player was never shown, on any unit, with the
  // unit's bar at Advanced (BOX.AT) or above before the answer; or an exam question (|x), whatever its photo. A miss on
  // the species, shown or given as the answer for another, unticks it and drops the first day. The day is the
  // calendar day at BOX.TZ (Dauin's, UTC+8), never the device's, so the sheet and every device read the same day.
  // bx: absent (no qualifying answer waiting), 1 (ticked), or -(day + 2) (one qualifying answer on that day).
  const BOX = {AT: 0.8, TZ: 8 * 36e5, DAY: 864e5};
  const bxDay = t => Math.floor((Number(t) + BOX.TZ) / BOX.DAY);
  const bxSpecies = id => {
    const k = levelOf(id);
    return !!k && LEVELS[k].rank === 'species';
  };
  // The box after one answer on the species: ok whether it was right, qual whether that right answer qualifies, t its
  // time (ms). undefined: no box state.
  function bxStep(bx, ok, qual, t) {
    if (!ok) return undefined;
    if (bx === 1) return 1;
    const wait = typeof bx === 'number' && bx < 0;
    if (!qual) return wait ? bx : undefined;
    const d = bxDay(t);
    if (wait) return d > -bx - 2 ? 1 : bx;
    return -(d + 2);
  }
  // Whether a right answer qualifies (above): exam, whether it was an exam question (|x); bar, the unit's bar before the
  // answer; ph, the photos of the question; seen, the photos this player was shown before it, on any unit.
  const bxQualifies = (exam, bar, ph, seen) => exam || (ph.length > 0 && bar + 1e-9 >= BOX.AT && ph.every(f => !seen.has(f)));
  const bxSet = (x, v) => (v === undefined ? delete x.bx : (x.bx = v));
  function replayProgress(rows, o = {}) {
    const gen = o.gen || {},
      starts = o.starts || {},
      mem = memOf(o.mem),
      conf = o.conf || {},
      since = o.since || {},
      fmt = o.fmt || {},
      // photos: the ?stats=1 photos with their time terms (ptimeInto), for a row logged without its term (scoring record
      // i): its time netted of the terms served now (rtWeight ti, ptimeQ); without them, 0 (the rule before).
      tAt = ptimeAt(o.photos),
      memory = o.memory !== false,
      time = o.time !== false,
      // dom: false, the moving average; gd: the genus offsets ({genus: [offset, weighed answers]}, ?stats=1 gd) for the
      // rows logged without them.
      dom = o.dom !== false,
      gdv = g => {
        const x = (o.gd || {})[g];
        return Math.round((Array.isArray(x) ? Number(x[0]) || 0 : Number(x) || 0) * 1000) / 1000;
      },
      // Keyed by player id: no prototype, so a player named "constructor" or "__proto__" is a player like any other
      // (a plain object read Object's own constructor for one, and replayed nothing). own: an id's entry of a map given.
      out = Object.assign(Object.create(null), o.start ? JSON.parse(JSON.stringify(o.start)) : {}),
      own = (m, k) => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : undefined);
    const prior = (t, n) => {
      const a = gen[t] || {},
        b = gen[n] || {};
      return (a.look || []).includes(n) || (b.look || []).includes(t) ? CONF.LOOK : a.fam && a.fam === b.fam ? CONF.FAM : CONF.BASE;
    };
    const pooledOf = (t, n) => confScore(conf[t < n ? t + '|' + n : n + '|' + t], prior(t, n));
    // Known mix-ups (model.js confTerm): the most, over the choices, of the player's own score of the pair above
    // the pooled one (confGap), on the record before this answer, on a question with 3 or more plausible choices; it adds
    // to the question's difficulty for the ability, the level and a miss's weight, as quiz.js answer adds it to dm.
    const confTermOf = (P, t, chs, k) =>
      k >= 3 ? Math.max(0, ...chs.filter(n => n !== t && gen[n]).map(n => confGap(pairConf(P, t, n), pooledOf(t, n)))) : 0;
    // model.js pgWeight: a genus among the choices that the player gets confused with (pooled, then their own record).
    const lookOf = (P, t, n) => {
      if (n === t || !gen[n]) return false;
      const pooled = pooledOf(t, n);
      return pooled >= CONF.TRAP || confScore(pairConf(P, t, n), pooled) >= CONF.TRAP;
    };
    const split = x =>
      String(x || '')
        .split(/\s+/)
        .filter(Boolean);
    // Each answer once (REE-351): a row that carries its answer id (LOG_RID: logRow, Code.gs rowOf_) counts only the
    // first time that player's rows meet the id, in time order; a log that holds an id twice (a hand edit, a restore)
    // counts it once. A row without one (the admin's readAnswers rows, a study's) counts as it comes.
    const aids = Object.create(null),
      aidOf = r => (typeof r[LOG_RID] === 'string' ? r[LOG_RID] : '');
    // The photos each player was shown so far, on any unit (a species' box reads them, bxQualifies): from the record the
    // replay goes on from, then each answer's photos.
    const shown = Object.create(null),
      shownOf = (id, P) => {
        if (shown[id]) return shown[id];
        const S = (shown[id] = new Set());
        Object.values(P).forEach(
          x => x && isObj(x.ps) && Object.keys(x.ps).forEach(f => Array.isArray(x.ps[f]) && x.ps[f][0] > 0 && S.add(f))
        );
        return S;
      };
    rows
      .filter(r => r && r[0] && r[2])
      .sort((a, b) => a[1] - b[1])
      .forEach(r => {
        const id = r[0];
        if (own(since, id) && !(r[1] > own(since, id))) return;
        const aid = aidOf(r);
        if (aid) {
          const met = (aids[id] = aids[id] || new Set());
          if (met.has(aid)) return;
          met.add(aid);
        }
        const pl = (out[id] = out[id] || {P: {}, n: 0, used: 0, rep: 0}),
          rec = g => {
            // No former moving average on a new record: the domain-score bar from its first answer (scoreAnswer domIn);
            // a record of the copy it goes on from (start) keeps what it has.
            const x = (pl.P[g] = pl.P[g] || {ok: 0, ko: 0, h: '', ps: {}, u: 0});
            if (!x.ps) x.ps = {};
            x.h = x.h || '';
            x.u = x.u || 0;
            return x;
          },
          t = String(r[2]),
          c = String(r[3] || ''),
          ok = !!r[4],
          mode = String(r[5] || ''),
          fs = split(r[6]),
          e = r[7],
          th = r[8],
          chs = split(r[10]),
          k = kOf(mode, r[10]),
          sec = typeof r[12] === 'number' ? r[12] : null,
          sc = scoreRec(r[LOG_SC]),
          s = rec(t),
          hs = fs.map(f => s.ps[f]),
          wrong = !ok && c && c !== t && gen[c],
          // A Find the X (|f): the unit of the photo tapped was not named, nothing of its record moves (scoreAnswer fx).
          fx = findMode(mode),
          given = wrong && !fx;
        if (given) rec(c);
        pl.n++;
        if (hs.some(h => h && h[0])) pl.rep++;
        const pr = startPriorAt(own(starts, id), r[1]), // the first-launch answer's prior at this answer (abilityOf)
          replayable = fs.length && k > 1 && (sc || (typeof e === 'number' && typeof th === 'number'));
        const q = {t, c, ok, k, chs, ph: fs, cv: !!wrong, fx, p: pr, sec, timed: time, rt: time && !!replayable, d0: null, dom};
        // The photos' time term the answer's time is netted of: as the game logged it (sc i), else the terms served now.
        q.ti = sc && typeof sc.i === 'number' ? sc.i : ptimeQ(fs, tAt);
        // the units a species shown or given starts from (treeReplayGen from: its family), as the game does (abilityOf)
        if ((gen[t] || {}).from) q.from = gen[t].from;
        if (wrong && gen[c].from) q.cfrom = gen[c].from;
        // The domain-score bar's genus offsets: as the game logged them (sc m, n), else the replay's gd (o.gd).
        q.mu = sc && typeof sc.m === 'number' ? sc.m : gdv(t);
        q.muc = sc && typeof sc.n === 'number' ? sc.n : gdv(c);
        if (sc) Object.assign(q, {df: sc.o || 0, dt: sc.t || 0, S: sc.s || 1});
        if (sc) {
          // Logged by the scorer: what the game scored with, as it was then; the memory as logged unless the replay
          // leaves it out (memory: false, a what-if).
          Object.assign(q, {d0: sc.d, fam: memory ? sc.f || 0 : 0, cf: sc.c || 0, look: !!sc.l, R: sc.r === undefined ? 1 : sc.r});
          // The format's offset as logged (o): 0 for an answer scored without the offsets.
          Object.assign(q, {Rc: sc.g === undefined ? 1 : sc.g, hint: sc.h, df: sc.o || 0});
          // A smaller fault's kind as logged (z, Q394): the miss weighed by today's size of it (partOf).
          if (sc.z) q.z = sc.z;
        } else if (replayable) {
          // A row logged before the scorer: its difficulty recovered from the logged e (rounded to 0.01), its memory and
          // mix-ups term rebuilt with today's pooled stats, its look-alike test after the offers, as the game ran it.
          const fam = memFam(hs, mem),
            cf = confTermOf(pl.P, t, chs, k), // on the record before this answer (before the offers)
            qq = Math.min(0.995, Math.max(0.005, (e - 1 / k) / (1 - 1 / k))),
            dl = th - Math.log(qq / (1 - qq)), // the difficulty in the logged expectation
            // d: the photo's difficulty alone (quiz.js d0), without the memory and the mix-ups term the app logged in e.
            d = dl - (r[1] >= MEM_LOGGED ? fam : 0) - (r[1] >= CF_LOGGED ? cf : 0);
          // The format's offset from today's pooled fit (fmt), as its memory and mix-ups.
          const df = fmtOff(fmt, fmtOf(mode, chs.length));
          Object.assign(q, {d0: d, fam: memory ? fam : 0, cf, th, df, look: () => chs.some(x => lookOf(pl.P, t, x))});
        }
        // The species' boxes: whether the answer qualifies is read before it is scored (the bar before it, the photos not
        // yet counted as shown).
        const seen = shownOf(id, pl.P),
          boxed = bxSpecies(t),
          qual = ok && boxed && bxQualifies(/\|x(\||$)/.test(mode), barOf(s, pl.P, t), fs, seen);
        const res = scoreAnswer(pl.P, q);
        if (boxed) bxSet(s, bxStep(s.bx, ok, qual, r[1]));
        if (given && bxSpecies(c)) bxSet(pl.P[c], bxStep(pl.P[c].bx, false, false, r[1]));
        fs.forEach(f => seen.add(f));
        if (replayable) {
          pl.used++;
          if (o.onAnswer) o.onAnswer(r, {d: q.d0, fam: q.fam, cf: q.cf, k, w: res.w, look: res.look});
        }
        pl.P[LEVEL].at = r[1];
        s.at = r[1];
        // The learned mark (not replayed: replayedOf takes it from the saved copy) is lost, in the game, at a miss that
        // leaves the progress below the keep rule (quiz.js answer, mxKept), on the genus shown as on the genus given: lm,
        // the time of the last such miss, takes away a mark passed before it; lx, the last miss, ends an exam in course.
        // A Find the X's photo tapped is no genus given (given, above): its unit's exam and mark stay.
        if (!ok) s.lx = r[1];
        if (!ok && !keepsMark(s, pl.P, t)) s.lm = r[1];
        if (ok && contrastQ(mode, chs.length)) s.du = 1;
        if (given) {
          const x = pl.P[c];
          x.lx = r[1];
          if (!keepsMark(x, pl.P, c)) x.lm = r[1];
        }
      });
    // vars (a subject's variant table, treeVarTable; Code.gs rplMake_): each unit's variant groups with no photo answered
    // right in the log (vl: varLeftOf at a full bar, a learned unit's), which take a learned mark away (replayedOf; rules
    // D8, D9). This device's answers replayed on top of the sheet's pass the same table (sync.js rpVars); without vars
    // (the corals; an app without its table yet), vl stays as it came.
    if (o.vars)
      Object.values(out).forEach(pl =>
        Object.keys(pl.P).forEach(g => {
          const x = pl.P[g];
          if (g === LEVEL || !isObj(x) || !own(o.vars, g)) return;
          const vl = varLeftOf(own(o.vars, g), 1, x.ps);
          if (vl.length) x.vl = vl;
          else delete x.vl;
        })
      );
    return out;
  }
  // An answer of the app's own log (quiz.js answer: {id, t, g, a, ok, m, ph, e, th, nw, ch, rt}) as a replay row for
  // player id: this device's answers the sheet has not confirmed yet, replayed on top of the sheet's replay (sync.js).
  // The seconds rt at index 12 and the scoring record sc at LOG_SC (22), as in the sheet's readAnswers rows (11, their
  // anonymous flag, and 13 to 21, enlarged to species shown, unused here: null), and the answer's id at LOG_RID (24), as
  // the tab keeps it (its first 20 characters), so the replay counts it once.
  const logRow = (a, id) => [
    id,
    Date.parse(a.t) || 0,
    String(a.g || ''),
    String(a.a || ''),
    a.ok ? 1 : 0,
    String(a.m || ''),
    String(a.ph || ''),
    typeof a.e === 'number' ? a.e : null,
    typeof a.th === 'number' ? a.th : null,
    typeof a.nw === 'number' ? a.nw : null,
    String(a.ch || ''),
    null,
    typeof a.rt === 'number' ? a.rt : null,
    ...new Array(LOG_SC - 13).fill(null),
    scoreRec(a.sc),
    ...new Array(LOG_RID - LOG_SC - 1).fill(null),
    a.id ? String(a.id).slice(0, 20) : ''
  ];
  // A player's progress as the app holds it after the replay (docs/LEARNING.md "Full replay", What the replay gives and
  // what the device keeps; rule D9). rep: replayProgress's player; saved: the player's reefid-sync-coral-progress (the
  // device's copy in the app, the sheet's in the admin). From the replay, every unit the log has replayable answers on
  // (pm 1, rv when given, vl its variant groups with no right answer in the log); from the saved copy, what the log
  // cannot give (the exam passed or in course, dropped as the game drops it: afterBkt, a later miss r.lm or r.lx; dd,
  // dl, ro, cor); a unit the log has no answer on keeps the saved record only if it counts no answer either; LEVEL, the
  // replayed ability and answer count, as a unit's (docs/reviews/2026-11-09-level-count-checkpoints.md). The replay
  // never decides the exam (mxKeeps, lm).
  const LEVEL_LOG = ['th', 'vr', 'lt', 'tyk', 'rt'];
  // vl (replayProgress vars): the unit's variant groups with no right answer in the log, kept on the record so the app's
  // exam asks them (model.js varLeft) even where the photos seen ps, merged with the saved copy below, hold a right answer
  // the log lacks (one played before the fish answers were logged): the log is the only reference (rule D9); quiz.js
  // answer clears a group at a right answer on it (model.js varRight).
  const REPLAYED = ['pg', 'dp', 'ds', 'ok', 'ko', 'ty', 'h', 'ps', 'off', 'conf', 'fo', 'fc', 'th', 'lt', 'vr', 'streak', 'vl', 'bx'];
  function replayedOf(rep, saved, rv) {
    const S = isObj(saved) ? saved : {},
      R = (rep && rep.P) || {},
      out = {},
      n = x => ((x && x.ok) || 0) + ((x && x.ko) || 0),
      dup = x => JSON.parse(JSON.stringify(x)),
      kept = s => {
        const o = dup(s);
        if (!afterBkt(o)) {
          delete o.mx;
          delete o.ex;
        }
        return o;
      };
    new Set([...Object.keys(S), ...Object.keys(R)]).forEach(g => {
      const s = isObj(S[g]) ? S[g] : null,
        r = isObj(R[g]) ? R[g] : null;
      if (g === LEVEL) {
        // One rule for the level (rule D9; Q322, Q330): every field that feeds progress (the ability th, vr, lt, the
        // typed opportunities tyk, the answer times rt) and the answer count (ok, ko) are the log's, the other fields
        // (recent results h) the saved copy's. No answer of the log on it: as a unit, the saved record only when it
        // counts no answer either, none of the log's fields. The app's checkpoints count on their own answer clock
        // (model.js tally), which never goes down with the count.
        if (!r && s && n(s)) return;
        const o = s ? dup(s) : {};
        LEVEL_LOG.forEach(f => (r && r[f] !== undefined ? (o[f] = dup(r[f])) : delete o[f]));
        if (r) {
          [o.ok, o.ko] = [r.ok || 0, r.ko || 0];
          if (r.at) o.at = Math.max(r.at, Number(o.at) || 0);
          if (rv) o.rv = rv;
        }
        out[g] = o;
        return;
      }
      if (!r || !r.u) {
        // No answer of the log on it: the saved record only when it counts no answer either (rule D9).
        if (!r) return void (s && !n(s) && (out[g] = kept(s)));
        // No answer that moved the bar: the counts and recent results only (a former moving average if it has one).
        out[g] = {ok: r.ok || 0, ko: r.ko || 0, h: r.h || '', ...(rv ? {rv} : {})};
        if (domOn(r)) [out[g].dp, out[g].ds] = [dup(r.dp), r.ds];
        else if (typeof r.pg === 'number') out[g].pg = r.pg;
        // Its offers and mix-ups stay, a Find the X's share of them too: the other genera's false-alarm rates read them
        // (faOf).
        ['conf', 'off', 'fc', 'fo'].forEach(f => isObj(r[f]) && Object.keys(r[f]).length && (out[g][f] = dup(r[f])));
        if (r.ty) out[g].ty = r.ty;
        return;
      }
      const o = {};
      REPLAYED.forEach(f => r[f] !== undefined && (o[f] = dup(r[f])));
      if (s && isObj(s.ps) && Object.keys(s.ps).length) {
        o.ps = o.ps || {};
        Object.keys(s.ps).forEach(f => {
          const x = o.ps[f] || [0, 0],
            y = Array.isArray(s.ps[f]) ? s.ps[f] : [];
          o.ps[f] = [0, 1].map(i => Math.max(Number(x[i]) || 0, Number(y[i]) || 0));
        });
      }
      const at = Math.max(Number(r.at) || 0, Number(s && s.at) || 0);
      if (at) o.at = at;
      if (r.du || (s && s.du)) o.du = 1;
      o.pm = 1;
      if (rv) o.rv = rv;
      if (s) {
        ['dd', 'dl', 'ro', 'cor'].forEach(f => s[f] !== undefined && (o[f] = dup(s[f])));
        if (afterBkt(s) && s.mx) {
          // A variant group with no right answer in the log (r.vl, replayProgress vars): the mark goes, silently
          // (rule D6), its exam kept as passed but for that group, started at the later of the mark and the last miss so
          // a miss after it ends it (lx), ready at once (at 0: the app's EXAM.gap long past); the next exam question asks
          // the group (model.js examSet), a right answer makes it learned again.
          if (!(r.lm > s.mx))
            if (Array.isArray(r.vl) && r.vl.length)
              o.ex = {k: MX_EXAM.n, t: MX_EXAM.typed, v: [], ts: Math.max(Number(s.mx) || 0, Number(r.lx) || 0), at: 0};
            else o.mx = s.mx;
        } else if (afterBkt(s) && s.ex && !(r.lx > (s.ex.ts || s.at || 0))) o.ex = dup(s.ex);
      }
      out[g] = o;
    });
    return out;
  }
  // The merge baseline once a replay is adopted (sync.js replayAdopt, mergeProgress's B; docs/spec/sync.md "Full
  // replay", Adopting): the history every device of the account shares, never this device's own answers not in the
  // sheet yet, which stay the difference P - B. rec: the sheet's replay (replay.rec), M: the record adopted
  // (replayedOf), rv: its rules version, B: the baseline before. Per unit: adopted (M[g].rv is rv), replayedOf of rec
  // alone with its photos shown per photo the larger of rec's and B's; kept from this device's copy, B's record. The
  // level: the replay's, its answer count too (rule D9); with no level in the log, B's when it counts no answer (the
  // record adopted keeps none otherwise, replayedOf), none of the log's fields.
  function replayBase(rec, M, rv, B) {
    const R = replayedOf({P: rec}, {}, rv),
      B0 = isObj(B) ? B : {},
      out = {},
      n = x => ((x && x.ok) || 0) + ((x && x.ko) || 0),
      dup = x => JSON.parse(JSON.stringify(x));
    Object.keys(M || {}).forEach(g => {
      const b = isObj(B0[g]) ? B0[g] : null,
        r = R[g];
      if (g === LEVEL) {
        if (!r) {
          if (!b || n(b)) return;
          const o = dup(b);
          LEVEL_LOG.forEach(f => delete o[f]);
          return void (out[g] = o);
        }
        out[g] = dup(r);
      } else if (r && M[g] && M[g].rv === rv) {
        const o = dup(r);
        Object.keys((b && b.ps) || {}).forEach(f => {
          const x = (o.ps = o.ps || {})[f] || [0, 0],
            y = b.ps[f];
          if (Array.isArray(y)) o.ps[f] = [Math.max(x[0], Number(y[0]) || 0), Math.max(x[1], Number(y[1]) || 0)];
        });
        out[g] = o;
      } else if (!r && b && n(b) > 0) {
        // A unit the log has no answer on whose shared copy counts answers: discarded by the adoption (rule D9), so no
        // baseline either; this device's unsent answers on it stay the difference and go on top.
      } else if (b) out[g] = dup(b);
    });
    return out;
  }
  const learnedOf = (P, list) => list.filter(n => (P || {})[n] && P[n].mx).length;
  // The progress a device holds once it adopts a replay (sync.js replayAdoptS), and so the one the leaderboard ranks a
  // player by once their saved copy is behind the rules (Code.gs board_; rule D8). R: the replay (with the device's own
  // answers on top, if any), P: the device's copy, rv: the replay's rules version: replayedOf of R over P. No floor: the
  // log is the only reference, a bar may go down (rule D9).
  function replayAdopted(R, P, rv) {
    return replayedOf({P: R}, isObj(P) ? P : {}, rv);
  }

  // Pages opened in a visit (the event 'pages'), to see whether the players who read the genus sheets progress faster.
  // First-party, one
  // summary a visit, no free text: which pages were open, how many times and for how long (seconds visible, the page in
  // view), and the genus sheets opened: how many times, for how long, how the first one was reached (from: the quiz
  // feedback, a Learn page, My progress, anything else) and whether the genus had already been asked to the player
  // then (asked). The app keeps the tally (sync.js pagesRoute) with these pure functions; the sheet cleans what arrives
  // with pagesClean (Code.gs events_, through its embedded copy of this file).
  const PAGES = {
    ROUTES: 30, // at most this many page names a summary, the most opened first
    GEN: 30, // at most this many genus sheets a summary
    MAXN: 1000, // openings of one page counted at most
    MAXS: 86400, // seconds of one page counted at most
    RE: /^[a-zA-Z0-9~][a-zA-Z0-9~|_.-]{0,39}$/, // a page name (a hash without its parameters)
    GENUS: /^[A-Z][a-z]{2,30}$/,
    FROM: ['quiz', 'learn', 'progress', 'other'],
    // The answer's feedback sheet (docs/decisions/2026-11-18-feedback-sheet.md): four numbers a visit, in this order: the
    // answers whose feedback was shown, those where More was
    // opened, the seconds the feedback stayed on screen (each answer's capped at FBSEC) and the taps on a link inside it.
    // Counts only, no answer, unit or time of day; the first number is the denominator.
    FB: ['shown', 'more', 'sec', 'link'],
    FBMAX: 10000, // answers (or taps) counted in one summary, at most
    FBSEC: 120 // seconds one answer's feedback counts at most
  };
  // The screen a summary was sent from (the screen sizes the players really use, for the multi-photo game formats): the
  // usable CSS viewport (innerWidth, innerHeight), each rounded to STEP px, the pixel
  // ratio to one decimal, the orientation (p: portrait, height >= width, as CSS's orientation; l: landscape), and the
  // width band of its short side (b: how many BANDS edges it is above: 0 ≤360, 1 361-390, 2 391-414, 3 415-600, 4 more),
  // taken on the device from the exact width, since a 10 px grid cannot keep the edges (a 393 px phone rounds to 390).
  // Coarse on purpose (no fingerprinting beyond what a summary already says): nothing exact leaves the device, and the
  // sheet rounds and clamps again (pagesClean).
  const VIEWPORT = {
    STEP: 10,
    MAX: 10000, // px, either side
    DPR: [0.5, 8], // the pixel ratio kept within these
    BANDS: [360, 390, 414, 600]
  };
  const vpBand = s => VIEWPORT.BANDS.filter(e => s > e).length;
  // {w, h, d, o, b} from the exact width, height and pixel ratio; null when one is not a positive number.
  function viewportOf(w, h, dpr) {
    const W = Number(w),
      H = Number(h),
      D = Number(dpr);
    if (!(W > 0 && H > 0 && D > 0 && isFinite(W) && isFinite(H) && isFinite(D))) return null;
    const px = v => Math.min(VIEWPORT.MAX, Math.round(v / VIEWPORT.STEP) * VIEWPORT.STEP);
    return {
      w: px(W),
      h: px(H),
      d: Math.round(Math.max(VIEWPORT.DPR[0], Math.min(VIEWPORT.DPR[1], D)) * 10) / 10,
      o: H >= W ? 'p' : 'l',
      b: vpBand(Math.min(W, H))
    };
  }
  // routes: begin
  // The app's addresses (docs/spec/front-end.md "Addresses and routing"; docs/ARCHITECTURE.md "Pages and routing"):
  // #<section>/<page>[/<thing>…][?filters], in the words on screen; every subject puts its prefix first (SUBJECTS hash:
  // coral/, fish/, seaslug/) on the pages of the sections that follow the subject (ROUTE_SUBJ). Inside, the app names a
  // page by its page key ('units', 'sheet-coral:genus:Acropora', 'cmp|A|B'…: a page every subject has is named for the
  // concept, never for one subject's rank; the address keeps the subject's own words); routeOut and routeIn translate one into the other, here
  // only. No old address is read (rule W3): routeIn gives an unknown one no key, the corals' former bare ones
  // (#practice/quiz, before #coral/practice/quiz; Pierre, 2026-12-01 13:45) included.
  const ROUTE_SUBJ = ['learn', 'practice', 'identify', 'progress'];
  // A section's own page, for its bare address (#learn) and an unknown address inside it (the header tabs' targets).
  const ROUTE_FIRST = {
    learn: 'units',
    practice: 'quiz',
    identify: 'idkey',
    progress: 'progress',
    leaderboard: 'board',
    tools: 'lab',
    about: 'about'
  };
  const ROUTE_FIXED = {
    quiz: 'practice/quiz',
    'quiz-custom': 'practice/custom',
    'quiz-duel': 'practice/duels',
    pairs: 'practice/memory',
    cmp: 'learn/look-alikes',
    basics: 'learn/basics',
    progress: 'progress',
    board: 'leaderboard',
    ach: 'leaderboard/achievements',
    about: 'about',
    // Delete my account (Code.gs selfDelete): a page reached from About, its |done state after the deletion.
    'delete-account': 'about/delete-account',
    lab: 'tools',
    idkey: 'identify/key',
    fishkey: 'identify/key',
    // The live mode (live.js): a student's join page, its session code as a filter
    // (#live?code=123456, the address the trainer's lobby shows), and the trainer's page.
    live: 'live',
    'live-host': 'live/host'
  };
  const routeEnc = x => encodeURIComponent(x).replace(/%2C/g, ',');
  // The subject an address that names none stands for: the corals, the registry's first.
  const routeSubj0 = () => SUBJECTS[0];
  // The units a page key holds against the ids an address spells. An address keeps the ids as they were before a subject was
  // switched to the scheme (SUBJECTS renamed scheme: #seaslug/learn/genus/Goniobranchus, #seaslug/learn/compare/g:A/g:B), so
  // a bookmark of today opens the same page: routeOut writes a unit id of S in the old spelling (a sheet id too: the species
  // prefix then the unit, s:seaslug:sciname:s1), routeIn takes an old id, or a bare name, for the unit it names (unitIn).
  const routeDown = (S, x) => {
    if (!(S && S.renamed && S.renamed.scheme)) return x;
    const q = Object.values(S.sheets || {}).find(p => x.startsWith(p) && idParts(x.slice(p.length)));
    return q ? q + idDown(x.slice(q.length)) : idDown(x);
  };
  const routeUp = (S, x) => (S && S.renamed && S.renamed.scheme ? unitIn(S, x) : x);
  // The address of page key k for subject S (default: the corals), without '#'. null for no known page.
  function routeOut(k, S) {
    S = S || routeSubj0();
    const s = String(k == null ? '' : k),
      [b, ...a] = s.split('|');
    let p, q;
    if (!s || s === 'home') return '';
    if (b === 'units' && !a.length) p = 'learn/' + S.many;
    else if (b.startsWith('sheet-') && b.length > 6 && !a.length) {
      // A subject with sheets at several ranks (SUBJECTS sheets: fish families, genera, species) names the rank of the
      // sheet from its id's prefix (sheet-f:Damselfishes: #fish/learn/family/Damselfishes); any other sheet is its unit's.
      // A species by its scientific name (sci:s091: LEVELS sci) opens its species' sheet, its unit id kept after the
      // prefix (#fish/learn/species/sci:s091; treeSheets spOf reads it back).
      const id = routeDown(S, b.slice(6)),
        w =
          Object.keys(S.sheets || {}).find(x => id.startsWith(S.sheets[x]) && id.length > S.sheets[x].length) ||
          (levelOf(id) === 'sci' && (S.sheets || {}).species ? 'species' : undefined);
      p = 'learn/' + (w || S.one) + '/' + routeEnc(w && id.startsWith(S.sheets[w]) ? id.slice(S.sheets[w].length) : id);
    } else if (b.startsWith('cmp-') && b.length > 4 && a.length === 1)
      p = 'learn/compare/' + routeEnc(routeDown(S, b.slice(4))) + '/' + routeEnc(routeDown(S, a[0]));
    else if (b.startsWith('lab-') && b.length > 4) p = 'tools/' + [b.slice(4), ...a].map(routeEnc).join('/');
    else if ((b === 'idkey' || b === 'fishkey') && a.length <= 1) {
      p = ROUTE_FIXED[b];
      // The Key's clues (form=B;box=B1;not=wall.plo) as filters, kept as they are (the Key encodes its free text).
      if (a[0]) q = a[0].split(';').filter(Boolean).join('&');
    } else if (b === 'live' && (!a.length || (a.length === 1 && /^\d{6}$/.test(a[0])))) {
      p = 'live';
      if (a[0]) q = 'code=' + a[0];
    } else if (b === 'basics') {
      // Coral basics: its step, glossary term or view as segments, its editing switch (|edit) as a filter.
      const e = a[a.length - 1] === 'edit';
      p = ['learn/basics', ...(e ? a.slice(0, -1) : a).map(routeEnc)].join('/');
      if (e) q = 'edit=1';
    } else if (
      ROUTE_FIXED[b] &&
      (!a.length ||
        (['cmp', 'quiz-duel'].includes(b) && a.length === 2) ||
        (b === 'quiz-custom' && a.length === 1 && a[0] === 'play') ||
        (b === 'delete-account' && a.length === 1 && a[0] === 'done'))
    )
      p = [ROUTE_FIXED[b], ...a.map(x => routeEnc(['cmp', 'quiz-duel'].includes(b) ? routeDown(S, x) : x))].join('/');
    else return null;
    const pre = ROUTE_SUBJ.includes(p.split('/')[0]) ? S.hash || '' : '';
    return pre + p + (q ? '?' + q : '');
  }
  // The page an address shows: {S: its subject, bare: no subject prefix, key: its page key (null: unknown), sec: its
  // section (for an unknown address inside a known section), fall: the page key to show instead of an unknown one}.
  // Split before decoding: the filters off the raw hash first, then each segment decoded alone.
  // tool(S): the subject's Identify tool (app.js UNITS identify), 'idkey' when not given.
  function routeIn(h, tool) {
    const raw = String(h == null ? '' : h).replace(/^#/, ''),
      qi = raw.indexOf('?'),
      dec = x => {
        try {
          return decodeURIComponent(x);
        } catch (e) {
          return x;
        }
      };
    let seg = (qi < 0 ? raw : raw.slice(0, qi)).split('/').map(dec);
    const query = qi < 0 ? '' : raw.slice(qi + 1),
      Sx = SUBJECTS.find(s => s.hash && seg[0] + '/' === s.hash),
      S = Sx || routeSubj0();
    if (Sx) seg = seg.slice(1);
    while (seg.length && seg[seg.length - 1] === '') seg.pop();
    const out = (key, sec) => ({S, bare: !Sx, key, sec: sec || seg[0] || 'home', fall: key != null ? key : ROUTE_FIRST[seg[0]] || ''});
    const [s0, s1, ...r] = seg,
      n = seg.length,
      kv = query.split('&').filter(Boolean);
    if (!n) return out(query ? null : '', 'home');
    if (seg.some(x => x === '' || x.includes('|'))) return out(null);
    const key = (() => {
      if (s0 === 'learn') {
        if (s1 === 'basics') {
          const e = kv.some(x => /^edit(=|$)/.test(x));
          return ['basics', ...r, ...(e ? ['edit'] : [])].join('|');
        }
        if (s1 === S.many && n === 2) return 'units';
        if (S.sheets && S.sheets[s1] && n === 3) return 'sheet-' + routeUp(S, S.sheets[s1] + r[0]);
        if (s1 === S.one && n === 3) return 'sheet-' + routeUp(S, r[0]);
        if (s1 === 'look-alikes' && (n === 2 || n === 4)) return ['cmp', ...r.map(x => routeUp(S, x))].join('|');
        if (s1 === 'compare' && n === 4) return 'cmp-' + routeUp(S, r[0]) + '|' + routeUp(S, r[1]);
      } else if (s0 === 'practice') {
        if (s1 === 'quiz' && n === 2) return 'quiz';
        if (s1 === 'custom' && (n === 2 || (n === 3 && r[0] === 'play'))) return ['quiz-custom', ...r].join('|');
        if (s1 === 'duels' && (n === 2 || n === 4)) return ['quiz-duel', ...r.map(x => routeUp(S, x))].join('|');
        if (s1 === 'memory' && n === 2) return 'pairs';
      } else if (s0 === 'identify') {
        if (s1 === 'key' && n === 2) return (tool ? tool(S) : 'idkey') + (kv.length ? '|' + kv.join(';') : '');
      } else if (s0 === 'progress' && n === 1) return 'progress';
      else if (s0 === 'leaderboard' && n === 1) return 'board';
      else if (s0 === 'leaderboard' && s1 === 'achievements' && n === 2) return 'ach';
      else if (s0 === 'about' && n === 1) return 'about';
      else if (s0 === 'about' && s1 === 'delete-account' && (n === 2 || (n === 3 && r[0] === 'done')))
        return ['delete-account', ...r].join('|');
      else if (s0 === 'tools') return n === 1 ? 'lab' : ['lab-' + s1, ...r].join('|');
      else if (s0 === 'live' && n === 1) {
        const c = /^code=(\d{6})$/.exec(kv.find(x => /^code=/.test(x)) || '');
        return c ? 'live|' + c[1] : 'live';
      } else if (s0 === 'live' && s1 === 'host' && n === 2) return 'live-host';
      return null;
    })();
    // A section that follows the subject is the only place a subject prefix means something, and the only place one is
    // needed: with none, its address is an old one (#practice/quiz), read as no page.
    if (key != null && !Sx === ROUTE_SUBJ.includes(s0)) return out(null);
    return out(key);
  }
  // The page name of a page key, logged in the visit summary ('pages') and used for the photo size per page:
  // its address's section and page, its things and filters dropped ('learn.units', 'learn.sheet', 'learn.look-alikes',
  // 'practice.duels', 'identify.key', 'tools.anatomy', 'leaderboard.achievements', 'progress', 'home'), whatever the
  // subject (a page's identity). A page every subject has is named for the concept, not for a subject's rank: the list of
  // units is 'learn.units' (its address says the subject's words, genera, families), a unit's sheet 'learn.sheet' (a
  // genus, a family or a species alike). pre: the prefix of the subject on screen (SUBJECTS pv): a page drawn
  // with Fish on screen is 'fish.<page>' ('fish.practice.quiz', 'fish.home'). '.' and '-' are in PAGES.RE: the sheet
  // (pagesClean) keeps these names as they come.
  function pageName(h, pre = '') {
    const s = String(h == null ? '' : h).replace(/^#/, ''),
      S0 = routeSubj0(),
      p = routeOut(s, Object.assign({}, S0, {hash: ''})),
      seg = p == null ? null : p.split('?')[0].split('/');
    // The corals' words in the address (S0 many, one) are the page's own: the concept's names stand for them.
    if (seg && seg[0] === 'learn') seg[1] = seg[1] === S0.many ? 'units' : seg[1] === S0.one ? 'sheet' : seg[1];
    let n = !s || s === 'home' ? 'home' : !seg ? 'other' : seg.slice(0, 2).join('.');
    if (!PAGES.RE.test(n)) n = 'other';
    if (!pre) return n;
    return PAGES.RE.test(pre + n) ? pre + n : pre + 'other';
  }
  // routes: end
  // routes-migration: begin
  // The data written under the old addresses and page names (before the current URL scheme), moved once
  // (rule W3: no old address is read anywhere else; the app moves its own stored data at start-up, migrateRoutes; the
  // sheet moves its rows once, Code.gs ONCE_ in its own PR). The old addresses were the page keys of their day, so routeOut
  // is their translation (through KEY_OLD for the keys named for the corals' rank, genera and g-<genus>). Delete this with
  // its callers once every device and the sheet have moved.
  // A page key from before the units' and sheets' own names ('genera', 'g-Acropora') to today's ('units', 'sheet-Acropora').
  const KEY_OLD = s => (s === 'genera' ? 'units' : s.startsWith('g-') && s.length > 2 ? 'sheet-' + s.slice(2) : s);
  // An old address (the raw hash, without '#') to its new one; a new or unknown one is left as it is.
  const routeRename = h => {
    const s = String(h == null ? '' : h).replace(/^#/, ''),
      n = s === 'home' ? 'home' : routeOut(KEY_OLD(s === 'quiz-board' ? 'progress' : s === 'credits' ? 'about' : s));
    return n == null ? s : n;
  };
  // An old page name (genus, compare, lookalikes, quiz, fish.quiz, lab-anatomy…) to its new one (learn.sheet,
  // learn.compare, learn.look-alikes, practice.quiz, fish.practice.quiz, tools.anatomy); a new one is left as it is. The
  // names of the scheme before the neutral ones, learn.genera and learn.genus (the corals' rank for the page of every
  // subject), go to learn.units and learn.sheet, with the prefix of their subject kept.
  const PAGE_OLD = {genera: 'units', genus: 'sheet-x', compare: 'cmp-x|y', lookalikes: 'cmp'};
  const PAGE_RANK = {'learn.genera': 'learn.units', 'learn.genus': 'learn.sheet'};
  function pageRename(n) {
    const s = String(n == null ? '' : n),
      S = SUBJECTS.find(x => x.pv && s.startsWith(x.pv)),
      pre = S ? S.pv : '',
      b = s.slice(pre.length);
    if (Object.prototype.hasOwnProperty.call(PAGE_RANK, b)) return pre + PAGE_RANK[b];
    if (
      /^(learn|practice|identify|leaderboard|tools)\./.test(b) ||
      ['home', 'progress', 'about', 'other', 'tools', 'leaderboard'].includes(b)
    )
      return s;
    const k = PAGE_OLD[b] || (b === 'lab' ? 'lab' : b),
      m = pageName(k, pre);
    return m === pre + 'other' ? s : m;
  }
  // This device's data under the old names (app.js and admin.js at start-up, after migrateStorage): the photo size per page
  // (reefid-sync-size, keyed by page name: learn.genera, learn.genus, genera, genus, pair, idkey, lab-gallery, lab-elim;
  // tips dropped), the events
  // still queued (reefid-evq: each one's address, a visit summary's page names), the photos flagged (reefid-photo-flags:
  // where they were seen). Idempotent (a value the sheet sends back from an older device is moved at the next start).
  // Returns the keys it wrote. The names of the latest scheme come first: their value wins over an older name's.
  const SIZE_OLD = {
    'learn.genera': 'learn.units',
    'learn.genus': 'learn.sheet',
    genera: 'learn.units',
    genus: 'learn.sheet',
    pair: 'learn.compare',
    idkey: 'identify.key',
    'lab-gallery': 'tools.gallery',
    'lab-elim': 'tools.elim',
    tips: null
  };
  function migrateRoutes(s) {
    try {
      s = s || localStorage;
    } catch (e) {
      return [];
    }
    const done = [],
      edit = (k, f) => {
        try {
          const v = s.getItem(k);
          if (v === null) return;
          const w = JSON.stringify(f(JSON.parse(v)));
          if (w !== v) (s.setItem(k, w), done.push(k));
        } catch (e) {}
      };
    edit('reefid-sync-size', o => {
      if (!isObj(o)) return o;
      Object.keys(SIZE_OLD).forEach(a => {
        if (!Object.prototype.hasOwnProperty.call(o, a)) return;
        if (SIZE_OLD[a] && !Object.prototype.hasOwnProperty.call(o, SIZE_OLD[a])) o[SIZE_OLD[a]] = o[a];
        delete o[a];
      });
      return o;
    });
    edit('reefid-evq', L =>
      !Array.isArray(L)
        ? L
        : L.map(x => {
            if (!isObj(x)) return x;
            const y = {...x};
            if (typeof y.pg === 'string') y.pg = routeRename(y.pg).slice(0, 60);
            if (isObj(y.r)) {
              const r = {};
              Object.keys(y.r).forEach(n => {
                const m = pageRename(n),
                  a = r[m],
                  b = y.r[n];
                r[m] = Array.isArray(a) && Array.isArray(b) ? [a[0] + b[0], a[1] + b[1]] : b;
              });
              y.r = r;
            }
            return y;
          })
    );
    edit('reefid-photo-flags', L =>
      !Array.isArray(L)
        ? L
        : L.map(x => {
            if (!isObj(x) || typeof x.where !== 'string') return x;
            const [h, ...rest] = x.where.split(' · ');
            return {...x, where: [h === 'home' ? h : routeRename(h) || 'home', ...rest].join(' · ')};
          })
    );
    return done;
  }
  // routes-migration: end
  // A page name read back (admin): its subject (by its SUBJECTS pv prefix) and its page ('fish.quiz' -> ['fish', 'quiz'],
  // 'quiz' -> ['coral', 'quiz']).
  function pageSubj(n) {
    const s = String(n == null ? '' : n),
      S = SUBJECTS.find(x => x.pv && s.startsWith(x.pv)) || SUBJECTS.find(x => !x.pv);
    return [S.id, S.pv ? s.slice(S.pv.length) : s];
  }
  // How a genus sheet was reached, from the page it was opened from.
  function pageFrom(h) {
    const n = pageName(h);
    if (/^practice\.(quiz|custom|duels)$/.test(n)) return 'quiz';
    if (/^learn\.(units|sheet|compare|look-alikes)$/.test(n) || n === 'practice.memory') return 'learn';
    if (/^(progress|leaderboard)/.test(n)) return 'progress';
    return 'other';
  }
  const pagesNew = () => ({r: Object.create(null), g: Object.create(null), cur: null, at: 0, fb: [0, 0, 0, 0]});
  // One count of the feedback sheet's tally (PAGES.FB): kind 'shown', 'more', 'sec' (n seconds, capped at FBSEC) or 'link'.
  function pagesFb(S, kind, n = 1) {
    const i = PAGES.FB.indexOf(kind),
      v = Math.round(Number(n));
    if (i < 0 || !S.fb || !isFinite(v) || v <= 0) return;
    S.fb[i] += kind === 'sec' ? Math.min(PAGES.FBSEC, v) : v;
  }
  // The page in view stops counting time (hidden, or another page opens).
  function pagesStop(S, now) {
    const c = S.cur;
    if (c && S.at) {
      const ms = Math.max(0, now - S.at);
      (S.r[c.n] = S.r[c.n] || [0, 0])[1] += ms;
      if (c.g) (S.g[c.g] = S.g[c.g] || [0, 0, c.from, c.asked])[1] += ms;
    }
    S.at = 0;
  }
  // A page opened: h its hash; o.genus the genus of a sheet (checked by the caller against the data), o.from how it
  // was reached (pageFrom), o.asked the genus already asked to the player, o.hidden the app not in view, o.pre the
  // page-name prefix of the subject on screen (SUBJECTS pv, pageName).
  function pagesOpen(S, h, now, o = {}) {
    pagesStop(S, now);
    const n = pageName(h, o.pre),
      g = n === 'learn.sheet' && PAGES.GENUS.test(String(o.genus || '')) ? o.genus : null;
    (S.r[n] = S.r[n] || [0, 0])[0]++;
    if (g) (S.g[g] = S.g[g] || [0, 0, PAGES.FROM.includes(o.from) ? o.from : 'other', o.asked ? 1 : 0])[0]++;
    S.cur = {n, g, from: g ? S.g[g][2] : '', asked: g ? S.g[g][3] : 0};
    S.at = o.hidden ? 0 : now;
  }
  const pagesResume = (S, now) => {
    if (S.cur && !S.at) S.at = now;
  };
  // The summary: {r: {page: [times, seconds]}, g: {genus: [times, seconds, from, asked]}}, seconds rounded, the most
  // opened first and capped (ROUTES, GEN); null when nothing was open. Times 0 = the page kept from the previous summary
  // of the same visit (pagesTake), still in view.
  function pagesSummary(S) {
    const sec = ms => Math.min(PAGES.MAXS, Math.round(ms / 1000)),
      keep = (O, cap) =>
        Object.keys(O)
          .filter(k => O[k][0] > 0 || sec(O[k][1]) > 0)
          .sort((a, b) => O[b][0] - O[a][0] || O[b][1] - O[a][1] || (a < b ? -1 : 1))
          .slice(0, cap),
      r = {},
      g = {};
    keep(S.r, PAGES.ROUTES).forEach(k => (r[k] = [Math.min(PAGES.MAXN, S.r[k][0]), sec(S.r[k][1])]));
    keep(S.g, PAGES.GEN).forEach(k => (g[k] = [Math.min(PAGES.MAXN, S.g[k][0]), sec(S.g[k][1]), S.g[k][2], S.g[k][3]]));
    return Object.keys(r).length ? {r, g} : null;
  }
  // The summary so far, and a fresh tally for the rest of the visit (the page in view goes on counting from 0 times).
  function pagesTake(S, now) {
    pagesStop(S, now);
    const out = pagesSummary(S);
    S.r = Object.create(null);
    S.g = Object.create(null);
    // The feedback sheet's four numbers ride the summary and start again; with no summary to carry them (no page was open)
    // they wait for the next one.
    if (out && S.fb && S.fb.some(Boolean)) {
      out.fb = S.fb;
      S.fb = [0, 0, 0, 0];
    }
    return out;
  }
  // Whose summary it is: set when it is queued, so a summary left in the queue (offline, a failed
  // send) is never sent under whoever is active later. 'n:<name, lower case>' signed in, 'a:<anonymous answer id>' else.
  // It stays on the device (pagesBatch strips it).
  const pagesOwner = (sync, anon) => (sync && sync.name && sync.pin ? 'n:' + String(sync.name).trim().toLowerCase() : 'a:' + anon);
  // The events a request sends for the player active now (owner): every other event, and the summaries queued for
  // this owner (without their owner field); the ids of the summaries queued for another owner (or none), to drop.
  function pagesBatch(q, owner) {
    const send = [],
      drop = [];
    (q || []).forEach(x => {
      if (!x || x.k !== 'pages') return send.push(x);
      if (x.o !== owner) return drop.push(x.id);
      const {o, ...y} = x;
      send.push(y);
    });
    return {send, drop};
  }
  // At sign-in the device's anonymous summaries become the account's, as its anonymous answers do (sync.js signIn).
  const pagesOwn = (q, from, into) => (q || []).map(x => (x && x.k === 'pages' && x.o === from ? {...x, o: into} : x));
  // What the sheet keeps of a 'pages' event (Code.gs events_): known shapes only, numbers clamped, no other field. The
  // output objects have no prototype (names come from the players' devices: "__proto__" must stay a plain key).
  function pagesClean(x) {
    const o = x && typeof x === 'object' ? x : {},
      n = (v, hi) => {
        const k = Math.round(Number(v));
        return isFinite(k) ? Math.max(0, Math.min(hi, k)) : 0;
      },
      obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}),
      R = obj(o.r),
      G = obj(o.g),
      r = Object.create(null),
      g = Object.create(null);
    Object.keys(R)
      .filter(k => PAGES.RE.test(k) && Array.isArray(R[k]))
      .slice(0, PAGES.ROUTES)
      .forEach(k => (r[k] = [n(R[k][0], PAGES.MAXN), n(R[k][1], PAGES.MAXS)]));
    Object.keys(G)
      .filter(k => PAGES.GENUS.test(k) && Array.isArray(G[k]))
      .slice(0, PAGES.GEN)
      .forEach(
        k => (g[k] = [n(G[k][0], PAGES.MAXN), n(G[k][1], PAGES.MAXS), PAGES.FROM.includes(G[k][2]) ? G[k][2] : 'other', G[k][3] ? 1 : 0])
      );
    const out = {r, g, vi: /^[a-z0-9]{1,12}$/.test(String(o.vi || '')) ? String(o.vi) : ''};
    // The feedback sheet's four numbers (PAGES.FB): four numbers or nothing, each clamped; nothing when all are zero.
    if (Array.isArray(o.fb) && o.fb.length === PAGES.FB.length) {
      const fb = o.fb.map((v, i) => n(v, PAGES.FB[i] === 'sec' ? PAGES.MAXS : PAGES.FBMAX));
      if (fb.some(Boolean)) out.fb = fb;
    }
    if (o.na !== undefined && o.na !== null && o.na !== '' && isFinite(Number(o.na))) out.na = n(o.na, 1e6);
    // The screen (VIEWPORT): rounded and clamped again, whatever the device sent; its band kept when it is
    // one (0 to 4) and agrees with the rounded short side within the grid, else taken from the rounded short side.
    const V = obj(o.vp),
      vp = V.w !== undefined ? viewportOf(V.w, V.h, V.d) : null;
    if (vp) {
      const b = Number(V.b),
        lo = vpBand(Math.min(vp.w, vp.h) - VIEWPORT.STEP / 2),
        hi = vpBand(Math.min(vp.w, vp.h) + VIEWPORT.STEP / 2);
      if (Number.isInteger(b) && b >= lo && b <= hi) vp.b = b;
      out.vp = {w: vp.w, h: vp.h, d: vp.d, o: V.o === 'p' || V.o === 'l' ? V.o : vp.o, b: vp.b};
    }
    return out;
  }

  // The one-tap question's bank (docs/spec/cards.md "One-tap questions", which gives the items, their scales and their
  // sources; quiz.js pulseAsk, admin Errors). Each item {id, q: its question, a: its answers}, each answer [code,
  // label, d, f]: d felt difficulty (-1 too easy, 0 right, +1 too hard), f how the play feels (-1 bad, 0 neutral, +1
  // good), null says nothing on that scale. Every prompt also logs its showing (PULSE_SHOWN) and, when it ends without
  // an answer, a "Not now" (PULSE_SKIP) or moving on without a tap (PULSE_NONE).
  const PULSE_SHOWN = 'shown',
    PULSE_SKIP = 'skip',
    PULSE_NONE = 'none';
  const PULSEQ = [
    {
      id: 'are',
      q: 'These questions are',
      a: [
        ['easy', 'Too easy', -1, null],
        ['ok', 'About right', 0, null],
        ['hard', 'Too hard', 1, null]
      ]
    },
    // The challenge-skill balance as the flow channels, said as states: "the challenge is too low / too high" leaves
    // non-native speakers unsure whether low means easy or hard.
    {
      id: 'zone',
      q: 'Right now I feel',
      a: [
        ['easy', 'Bored', -1, null],
        ['ok', 'In the zone', 0, null],
        ['hard', 'Struggling', 1, null]
      ]
    },
    {
      id: 'more',
      q: 'Want harder photos?',
      a: [
        ['easy', 'Yes', -1, null],
        ['ok', 'Keep it', 0, null],
        ['hard', 'Easier', 1, null]
      ]
    },
    {
      id: 'fun',
      q: 'Having fun?',
      a: [
        ['lo', 'Not really', null, -1],
        ['mid', "It's OK", null, 0],
        ['hi', 'Yes!', null, 1]
      ]
    },
    {
      id: 'frus',
      q: 'Frustrating?',
      a: [
        ['no', 'Not at all', 0, 0],
        ['bit', 'A bit', 0.5, -0.5],
        ['yes', 'Very', 1, -1]
      ]
    },
    {
      id: 'bored',
      q: 'Getting boring?',
      a: [
        ['no', 'Not at all', 0, 0],
        ['bit', 'A bit', -0.5, -0.5],
        ['yes', 'Yes', -1, -1]
      ]
    }
  ];
  // The first item ever asked, and the item of every answer logged without an item id (the oldest sheet rows).
  const PULSE0 = 'are';
  const pulseItem = id => PULSEQ.find(x => x.id === (id || PULSE0)) || null;
  // An answer on the common scales: {d, f}, null where it says nothing (an unknown item or code: both null).
  function pulseScore(id, code) {
    const it = pulseItem(id),
      a = it && it.a.find(x => x[0] === code);
    return a ? {d: a[2], f: a[3]} : {d: null, f: null};
  }
  // Which item to ask next. Rounds: every item once in a shuffled order, then a new round, never starting with the item
  // just asked, so a player never meets the same wording twice in a row and meets each one as often. st is what the
  // device stored at the last ask ({q: item asked, left: the round's items still to ask}; before the bank, {at} alone,
  // which means PULSE0 was asked); rnd a random number generator in [0, 1). Returns {q, left}, to store.
  function pulsePick(st, rnd = Math.random) {
    const ids = PULSEQ.map(x => x.id),
      last = (st && st.q) || (st && typeof st.at === 'number' ? PULSE0 : ''),
      shuffle = L => {
        const o = L.slice();
        for (let i = o.length - 1; i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1));
          [o[i], o[j]] = [o[j], o[i]];
        }
        return o;
      };
    let left = (st && Array.isArray(st.left) ? st.left : []).filter((x, i, L) => ids.includes(x) && x !== last && L.indexOf(x) === i);
    if (!left.length) {
      if (!last) return {q: PULSE0, left: shuffle(ids.filter(x => x !== PULSE0))};
      left = shuffle(ids);
      if (left[0] === last) left.push(left.shift());
    }
    return {q: left[0], left: left.slice(1)};
  }

  // Quantile q (0-1) of a list sorted in ascending order, linear between neighbours (the usual "type 7": the median of
  // 1, 2, 3, 4 is 2.5, its first quartile 1.75). null for an empty list. Admin Photo stats.
  function quantile(a, q) {
    if (!a.length) return null;
    const i = (a.length - 1) * Math.min(1, Math.max(0, q)),
      k = Math.floor(i);
    return a[k] + (a[Math.min(k + 1, a.length - 1)] - a[k]) * (i - k);
  }
  // How a list of numbers spreads (admin Photo stats › Overview: a median and a spread, not a box plot): count, sum,
  // mean, min, max, the median and the middle half (p25 to p75). The list is not changed.
  function distOf(L) {
    const a = L.filter(x => typeof x === 'number' && isFinite(x)).sort((x, y) => x - y),
      sum = a.reduce((t, x) => t + x, 0);
    return {
      n: a.length,
      sum,
      mean: a.length ? sum / a.length : null,
      min: a.length ? a[0] : null,
      p25: quantile(a, 0.25),
      med: quantile(a, 0.5),
      p75: quantile(a, 0.75),
      max: a.length ? a[a.length - 1] : null
    };
  }

  const CORE = {
    quantile,
    distOf,
    BENTHIC,
    BONUS,
    flatUnits,
    slateOf,
    gameOf,
    COURSE_FILE,
    courseLacks,
    withCourse,
    courseLoad,
    lectureGroup,
    starRefs,
    starAfter,
    afterWaits,
    PHOTO_BASE,
    photoLocal,
    photoOnR2,
    photoHasR2,
    photoFallback,
    photoOnline,
    photoFileOf,
    photoAway,
    photoIndex,
    photoCropOf,
    photoRetry,
    PHOTO_RETRY,
    TYPE,
    TYPED_RE,
    typeDist,
    typeNorm,
    typeNamesOf,
    typeMatchIn,
    typeElse,
    typeVerdict,
    typeDiff,
    typedShare,
    PROG,
    mxKeeps,
    pgStep,
    pgOf,
    scoreOf,
    pctOf,
    rankWeights,
    treeScoreTree,
    treeScore,
    ULT,
    ultPct,
    DOM,
    DOM_PRIOR,
    domP,
    domUpdate,
    domScore,
    domBar,
    domStep,
    domOn,
    barOf,
    examOpen,
    keepsMark,
    domFromCounts,
    faOf,
    FA_CHECK,
    faDrop,
    looksLeft,
    afterBkt,
    TARGET_P,
    AIM,
    aimOf,
    pgRightW,
    pgMissW,
    pgMemW,
    kOf,
    MEM_LOGGED,
    CF_LOGGED,
    replayProgress,
    BOX,
    bxDay,
    bxSpecies,
    bxStep,
    bxQualifies,
    scoreAnswer,
    scoreRec,
    scoreIn,
    scoreInputs,
    scoreLog,
    startPriorAt,
    startFp,
    startEvents,
    startEventsOf,
    startStateAt,
    startNorm,
    startUnion,
    startAdminSet,
    startWt,
    START_CAP,
    replayedOf,
    replayAdopted,
    replayBase,
    logRow,
    ELO,
    abilityOf,
    levelMove,
    eloStep,
    RV_CARD,
    RV_SORRY,
    RVS,
    RV,
    SHEET_FLOOR,
    HOLD_SHEET,
    ANS_FMT,
    SEL_FMT,
    SEL_KEYS,
    SEL_ROUTES,
    SEL_FBS,
    SEL_MAX,
    selCheck,
    ctxOf,
    ansFmtOf,
    ctxRec,
    offerOf,
    offerRec,
    OF_MAX,
    answerId,
    logIdOk,
    contentVersion,
    curPart,
    CUR_SHARED,
    RTIME,
    rtMedian,
    rtWeight,
    rtAdd,
    rvMsgs,
    learnedOf,
    PAGES,
    ROUTE_SUBJ,
    ROUTE_FIRST,
    routeOut,
    routeIn,
    routeRename,
    pageRename,
    migrateRoutes,
    pageName,
    pageSubj,
    pageFrom,
    pagesNew,
    pagesFb,
    pagesStop,
    pagesOpen,
    pagesResume,
    pagesSummary,
    pagesTake,
    pagesClean,
    VIEWPORT,
    viewportOf,
    pagesOwner,
    pagesBatch,
    pagesOwn,
    ACH,
    FISH_ACH,
    SEASLUG_ACH,
    SEA_NUDI,
    ACH_CONTRIB,
    HUNT,
    huntDef,
    huntSteps,
    huntSnap,
    huntBuild,
    huntFor,
    huntPairs,
    huntNames,
    achPre,
    achFind,
    newAch,
    achRecount,
    ACH_LEARN,
    achRevoke,
    mergeAch,
    CONTRIB_MAX,
    contribKey,
    contribAdd,
    LIST_MAX,
    repsAdd,
    HELPED_GAP,
    handledSeen,
    helpedDue,
    helpedMark,
    LEVEL,
    SORRY,
    firstName,
    RESERVED_NAMES,
    SEED_LOOKALIKES,
    reservedName,
    NAME_MAX,
    nameCut,
    nameClean,
    nameHidden,
    nameSkeleton,
    nameKeys,
    nameAlikePairs,
    SEED,
    markRow,
    markHtml,
    sorryFelt,
    sorryOf,
    sorryDue,
    sorryHi,
    sorryText,
    START,
    playerStart,
    CHOICE,
    startKey,
    startText,
    startOpt,
    startVars,
    startCheck,
    startBand,
    levelFit,
    startNext,
    startInfer,
    levelSeed,
    accountOf,
    commonFactor,
    applyCuration,
    applySlots,
    CAP,
    cfCrop,
    isObj,
    eq,
    canon,
    merge3,
    mergeTabs,
    takeTab,
    mergeOld,
    mergeProgress,
    eloOf,
    genusOffsetsOf,
    GENUS_K,
    levelMargin,
    playSplit,
    trustOf,
    guessOf,
    fmtOf,
    contrastQ,
    findMode,
    FMT,
    fmtOffsetsOf,
    fmtPoint,
    fmtFit,
    fmtOff,
    fmtsOf,
    holdE,
    TRUST,
    PHOTO_W,
    PLAYER0,
    MEM,
    memBucket,
    memFam,
    memOf,
    photoMemOf,
    PTIME,
    infoAt,
    fmtCell,
    ptimeNew,
    ptimeBeta,
    ptimeVar,
    ptimeStep,
    ptimeOut,
    ptimeInto,
    ptimeOff,
    ptimeQ,
    ptimeAt,
    ptimeTerm,
    eloReplay,
    photoTimeOf,
    memRecalc,
    confAdd,
    confusionOf,
    CONF,
    confScore,
    confGap,
    dataLook,
    pairConf,
    mergeUsers,
    winkUnion,
    TOLD,
    toldUnion,
    OPEN_AGAIN,
    openState,
    PULSEQ,
    PULSE0,
    PULSE_SHOWN,
    PULSE_SKIP,
    PULSE_NONE,
    pulseItem,
    pulseScore,
    pulsePick,
    ORG,
    KEYS,
    SUBJECTS,
    SUBJECT_KEY,
    subjectOf,
    CALIB,
    calibOf,
    unitRankOf,
    subjGroup,
    replaySubject,
    replayedSubjects,
    rvsOf,
    rvOf,
    rvVars,
    LOG_SUBJ,
    LOG_SC,
    LOG_RID,
    ansSubject,
    rowSubject,
    WINK_MODE,
    LOG_MODE,
    winkEntry,
    winkRow,
    subjRows,
    subjEntries,
    subjCounts,
    subjKey,
    subjDev,
    subjIn,
    noteRun,
    treeGen,
    treeGenSets,
    treeObs,
    RESERVE,
    reserveId,
    resHash,
    reserveOf,
    reserveSplit,
    heldOf,
    treeGlOf,
    treeReplayGen,
    SEASLUG_RVS,
    treeSpUnits,
    LEVELS,
    spUnitId,
    levelOf,
    ID_RE,
    ID_RANKS,
    ID_ALIASES,
    idParts,
    idUp,
    idDown,
    idIn,
    idAs,
    idForm,
    idCopy,
    idBoard,
    idSummary,
    idEntry,
    idReport,
    idReplay,
    idStats,
    idsRead,
    idsOfFile,
    idsFlat,
    idsFlatCur,
    flatNames,
    idSubjectOf,
    idRowKept,
    idSwitched,
    idSwitchedList,
    idKept,
    idAsk,
    unitIn,
    PART,
    partOf,
    treeBoardTree,
    easyRank,
    easyCover,
    refFirst,
    refLevel,
    refScore,
    PHASE_JUV,
    phaseOf,
    VAR_KINDS,
    varKindOf,
    VAR_AT,
    varRamp,
    VAR_GROUPS,
    varGroup,
    VAR_FULL,
    varUnit,
    varLeftOf,
    MX_EXAM,
    treeVarTable,
    phaseKind,
    phaseCardOf,
    phasePair,
    licOf,
    rightsClass,
    rightsRank,
    treePhotoOn,
    TREE_COUNT,
    treeCount,
    treeOther,
    treePhotoIn,
    treeGone,
    treePid,
    treePhotos,
    treeCur,
    unitPool,
    exposureOf,
    keepSubjectKeys,
    treeNames,
    treeTypeNames,
    treeNameIndex,
    CN_MAX,
    treeCnClean,
    treeCnLay,
    treeCnApply,
    treeCnLists,
    typeFits,
    typeForms,
    treeGameRow,
    treeGameRead,
    renamedId,
    sheetIdOf,
    contentOf,
    montOf,
    contentNodes,
    contentSlot,
    contentVal,
    contentOk,
    contentBase,
    contentState,
    contentSrc,
    contentEntries,
    contentApply,
    CIRCLE_SLOT,
    structEntries,
    structApply,
    structCanon,
    structStamp,
    structFp,
    treeStructure,
    genStructure,
    lookStructure,
    srcsStructure,
    genLooks,
    starHold,
    pairIdOf,
    EDITOR_PAIR,
    hash53,
    contentOut,
    contentSet,
    contentDrop,
    contentPairKey,
    contentPairSet,
    contentPairDrop,
    treeSheets,
    renameUnits,
    renameLogEntry,
    IDS_MOVED,
    idsMoved,
    unitJobs,
    moveJobs,
    idsMove,
    idformParam,
    idformField,
    typeNormAll,
    LEGACY_KEYS,
    keyRename,
    keyLegacy,
    keyBefore,
    keyGet,
    travelData,
    withOldNames,
    migrateKeys,
    migrateStorage,
    keysIn,
    LEGACY_SEND,
    withLegacy,
    dataSum,
    sameText,
    dataDelta,
    dataPatch,
    rowsPack,
    rowsUnpack
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = CORE;
  else Object.assign(root, CORE);
})(this);
// END core.js
return module.exports; })();
