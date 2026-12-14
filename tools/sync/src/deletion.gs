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
  rolesNow_();  // roles-migration: its groups' rights are their roles' before anything of it goes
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
  levelDrop_(name);  // off the Level board's list of who is listed (rule D7)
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
