// IMR Reef ID: progress sync for the RAs, stored in this Google Sheet. VERSION 295 (2026-12-11). History: tools/sync/HISTORY.md in the repository.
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
const codesTabs_ = () => [['RAs', 7], ['Removed', 2], [GROUPS.TAB, 4], [ROLES.TAB, 5], [ASG.TAB, 5]];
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
const VERSION = 295;  // assigned at merge with the header line (tools/sheet_version.py --assign; a PR never edits either: rule D3); every reply carries it as v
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

