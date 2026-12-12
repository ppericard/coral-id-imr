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
  if (tab === 'Reports' && n) { repImgSweep_(); repAsideSweep_(); }  // the images and the aside rows of the reports that went (rule D7)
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
