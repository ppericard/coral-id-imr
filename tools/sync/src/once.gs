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
    if (b) { repImgSweep_(); repAsideSweep_(); }  // what those reports left in the image and Events tabs (rule D7)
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
  // roles-migration: begin
  // The groups' rights made roles and assignments (rolesMigrate_), unless a rights change made them first.
  roles: () => rolesMigrate_(),
  // roles-migration: end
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
// unitids-rewrite: begin
// The stored records rewritten once into the one id scheme, subject:rank:Key (the decision:
// docs/decisions/2026-11-26-stored-ids-rewritten-once.md; what it does, tab by tab: docs/spec/sync.md "The stored ids
// rewritten once"; the steps of a run: docs/BACKUP.md "The id rewrite").
//
// Held. Nothing in the script calls it: it is not in ONCE_, and the 15-minute trigger never reaches it. It runs only
// when the sheet's owner runs unitIdsRewrite by hand in the Apps Script editor, and then only while
// - the script writes every new row in the scheme (unitIdsGate_), and
// - the script property UNITIDS_GO reads "<this VERSION> <a backup file>", and the Deploy log says that file was saved
//   in the last UNITIDS.BACKUP_MS (unitIdsArmed_): the key names the backup the owner checked.
// unitIdsCheck is the dry run: the same pass, counting per tab what a run would change, writing nothing but its Deploy
// log lines; it needs no property.
//
// What a run stores is what the script's readers compute at every read today: an Answers row as core.js idRowKept reads
// it, a saved copy as a save stores it (core.js idCopy). So no replay, statistic or board moves; only the spelling of the
// units does. A second run changes nothing: every map leaves an id of the scheme as it is. A run stopped anywhere (out of
// time, the script lock busy, an error) is finished by the next: nothing is kept between runs but the sheet itself.
// Each slice of rows is read, journaled and written under the script lock, which is let go between two slices so a
// player's save never waits for the whole run.
//
// Only cells that change are written, each column apart, so no other cell is touched and none turns into a formula.
// Before a slice is written, the "Ids rewritten" tab gets its rows (UNITIDS.HEAD): which cells of which column (Rows,
// as runs: "2-2001 2005"), and each pair of an old id and its id of the scheme. A cell of kind 'cells' reads back as it
// was by putting each id of the scheme in it back to its old id (unitIdsBack_; the script checks it cell by cell before
// writing); a 'fill' cell was blank; a 'prefix' cell had no subject prefix; a 'backup' cell is one the pairs do not
// give back (two spellings of one unit met in it): the backup made before the run holds it. The tab holds unit ids, tab
// and column names, row numbers and counts, never a player's name, device or answer: nothing to clean when an account
// goes. It is saved with every later backup.
const UNITIDS = {GO: 'UNITIDS_GO', TAB: 'Ids rewritten', HEAD: ['Time', 'Version', 'Kind', 'Tab', 'Column', 'Old', 'New', 'Cells', 'Rows'],
  MS: 240000, SLICE: 2000, DATA: 100, LOCK: 30000, BACKUP_MS: 216e5, LOG: 500, RUN: 4000, LINE: 480};
function unitIdsCheck(){ return unitIdsRun_(true); }
function unitIdsRewrite(){ return unitIdsRun_(false); }
function unitIdsRun_(dry){
  const head = 'ids rewrite (' + (dry ? 'dry run' : 'run') + ', v' + VERSION + '): ';
  const say = L => {
    const out = unitIdsLines_(head, L);
    out.forEach(m => { try { sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), m]); } catch (e) {} });
    if (typeof Logger !== 'undefined') out.forEach(m => Logger.log(m));
    return out.join('\n');
  };
  const off = CORE_.SUBJECTS.filter(S => !CORE_.idSwitched(S.id)).map(S => S.id);
  if (off.length) return say(['refused, nothing read or written: the script does not keep ' + off.join(', ') + ' in the scheme']);
  const no = unitIdsGate_() || unitIdsArmed_();
  if (!dry && no) return say(['refused, nothing written: ' + no]);
  const X = unitIdsPass_(dry), L = X.res.map(T => unitIdsLine_(T, dry));
  if (dry) return say(['nothing written'].concat(L, [no ? 'a run would be refused now: ' + no : 'a run would be accepted now']));
  // A run is complete when a second pass, read-only, finds nothing left to rewrite (a row moved while it ran is found there).
  const left = X.stop || X.res.some(T => T.error) ? -1 : unitIdsPass_(true).res.reduce((n, T) => n + T.cells + (T.error ? 1 : 0), 0);
  if (left === 0) {
    PropertiesService.getScriptProperties().deleteProperty(UNITIDS.GO);
    L.push('complete: a second pass finds nothing left to rewrite; ' + UNITIDS.GO + ' removed; back up to pCloud now, so the backup holds the "' + UNITIDS.TAB + '" tab');
  } else L.push('not finished (' + (X.stop || (left > 0 ? left + ' cells changed while it ran' : 'a tab failed')) + '): run unitIdsRewrite again');
  return say(L);
}
// One pass over every stored record (UNITIDS_STAGES_), each tab's result in res: {tab, rows, cells, left, backup, note,
// error}. A tab that fails leaves the others to run; a run out of time or met by a busy lock stops there (stop). n: the
// slices that wrote, w: the writes to the journal.
function unitIdsPass_(dry){
  const X = {dry: dry, t0: Date.now(), n: 0, w: 0, stop: '', back: Object.create(null), down: Object.create(null), ids: [], map: [], wrote: {}, res: []};
  try {
    UNITIDS_STAGES_().forEach(([name, f]) => {
      if (X.stop) return;
      const T = {tab: name, rows: 0, cells: 0, left: 0};
      try { f(X, T); } catch (e) { T.error = errText_(e) || 'error'; }
      X.res.push(T);
    });
  } finally { if (X.wrote.Answers) try { statsDirty_(); } catch (e) {} }  // the pooled statistics' fold starts again over the rewritten log
  return X;
}
const UNITIDS_STAGES_ = () => [['Answers', unitIdsAnswers_], ['Reports', unitIdsReports_], ['Events', unitIdsEvents_], [CARDS_TAB, unitIdsCards_],
  [PAGES_TAB, unitIdsPages_], ['RAs', unitIdsRas_], [DATA_TAB, unitIdsData_], ['By genus', unitIdsByGenus_], ['Board units', unitIdsBoard_],
  ['Replayed', unitIdsReplayed_]];
const unitIdsLine_ = (T, dry) => T.tab + ': ' + (T.error ? 'failed (' + T.error + ')'
  : T.cells + ' cell' + (T.cells === 1 ? '' : 's') + (dry ? ' to rewrite' : ' rewritten') + ' in ' + T.rows + ' row' + (T.rows === 1 ? '' : 's')
    + (T.backup ? ', ' + T.backup + ' of them given back by the backup only' : '') + (T.left ? ', ' + T.left + ' left as ' + (T.left === 1 ? 'it is' : 'they are') : '')
    + (T.note ? ' (' + T.note + ')' : ''));
// The pieces of a message as Deploy log lines of at most UNITIDS.LINE characters, each under the same head.
function unitIdsLines_(head, L){
  const out = [];
  L.forEach(p => { const k = out.length - 1; if (k >= 0 && out[k].length + 2 + p.length <= UNITIDS.LINE) out[k] += '; ' + p; else out.push((head + p).slice(0, 500)); });
  return out;
}
// Does the script write its new rows in the scheme? '' when the Cards writer keeps an id of the scheme as it is given
// (cardClean_: the version with the gate), else why not. A run before that version would be undone row by row.
const unitIdsProbe_ = () => { const p = CORE_.SUBJECTS[0].id + ':genus:Aa'; return CORE_.idParts(p) && CORE_.idDown(p) !== p ? p : ''; };
function unitIdsGate_(){
  const p = unitIdsProbe_();
  try { if (p && cardClean_({k: 'card', msg: p, s: CORE_.SUBJECTS[0].id})[0] === p) return ''; } catch (e) {}
  return 'the script still writes the Cards tab in the ids of before the scheme: the version that writes every new row in the scheme is not live';
}
// Is the run armed? '' when UNITIDS_GO reads "<VERSION> <backup file>" and the Deploy log's last UNITIDS.LOG lines say
// that file was saved within UNITIDS.BACKUP_MS; else why not.
function unitIdsArmed_(){
  const v = String(PropertiesService.getScriptProperties().getProperty(UNITIDS.GO) || '').trim(), m = /^(\d+) (\S+)$/.exec(v);
  if (!v) return 'the script property ' + UNITIDS.GO + ' is not set';
  if (!m || Number(m[1]) !== VERSION || !BACKUP.NAME.test(m[2])) return UNITIDS.GO + ' must read "' + VERSION + ' reef-id-sheet-YYYY-MM-DD.xlsx", the backup file checked';
  const d = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Deploy log'), n = d ? d.getLastRow() - 1 : 0, want = 'pCloud backup: saved ' + m[2] + ' ';
  let at = 0;
  if (n > 0) { const from = Math.max(2, n + 2 - UNITIDS.LOG); d.getRange(from, 1, n + 2 - from, 2).getValues().forEach(r => { if (String(r[1]).indexOf(want) === 0) at = Math.max(at, new Date(r[0]).getTime() || 0); }); }
  if (!at) return 'the Deploy log holds no "' + want.trim() + '" line';
  if (Date.now() - at > UNITIDS.BACKUP_MS) return 'the backup ' + m[2] + ' was saved more than ' + Math.round(UNITIDS.BACKUP_MS / 36e5) + ' h ago: back up again, check the file, set ' + UNITIDS.GO + ' again';
  return '';
}
// May the run go on? Not once it stopped, nor past UNITIDS.MS once a slice of it has written (Apps Script ends a run at 6
// minutes). A slice with nothing to write does not count: every run gets past the rows already done and writes at least
// one slice more, so a run always moves on.
const unitIdsMore_ = X => { if (!X.stop && !X.dry && X.n && Date.now() - X.t0 >= UNITIDS.MS) X.stop = 'out of time'; return !X.stop; };
// One slice of work f: as it is on a dry run; on a run, under the script lock (busy: the run stops there). False when it did not run.
function unitIdsSlice_(X, f){
  if (!unitIdsMore_(X)) return false;
  if (X.dry) { f(); return true; }
  const lock = LockService.getScriptLock(), w = X.w;
  if (!lock.tryLock(UNITIDS.LOCK)) { X.stop = 'the script lock was busy'; return false; }
  try { f(); } finally { lock.releaseLock(); if (X.w !== w) X.n++; }
  return true;
}
// Row numbers in order as runs: [2, 3, 4, 9] reads "2-4 9".
function unitIdsRuns_(L){
  const out = [];
  let a = null, b = null;
  const end = () => { if (a !== null) out.push(a === b ? String(a) : a + '-' + b); };
  L.forEach(r => { if (b !== null && r === b + 1) b = r; else { end(); a = b = r; } });
  end();
  return out.join(' ');
}
// A rewritten cell with each id of the scheme put back to the id it came from (back: {id of the scheme: old id}).
const unitIdsBack_ = (text, back) => String(text).replace(/[A-Za-z0-9:]+/g, t => (Object.prototype.hasOwnProperty.call(back, t) ? back[t] : t));
// How a cell rewritten from old to nw is journaled: 'cells' when putting each of its ids back to its old id (core.js
// idDown) gives old, its pairs then joining the run's (X.back, X.ids: the 'id' rows); else 'backup'.
function unitIdsKind_(X, old, nw){
  const pairs = {};
  String(nw).replace(/[A-Za-z0-9:]+/g, t => {
    if (!(t in X.down)) X.down[t] = CORE_.idParts(t) ? CORE_.idDown(t) : t;
    if (X.down[t] !== t) pairs[t] = X.down[t];
    return t;
  });
  if (unitIdsBack_(nw, pairs) !== String(old)) return 'backup';
  Object.keys(pairs).forEach(t => { if (!(t in X.back)) { X.back[t] = pairs[t]; X.ids.push([pairs[t], t]); } });
  return 'cells';
}
// A journal row for cells of one column (rows: their row numbers, at most UNITIDS.RUN a row of the tab).
function unitIdsNote_(X, kind, tab, column, nw, rows){
  for (let i = 0; i < rows.length; i += UNITIDS.RUN) {
    const part = rows.slice(i, i + UNITIDS.RUN);
    X.map.push([new Date(), VERSION, kind, tab, safe_(column), '', safe_(nw), part.length, "'" + unitIdsRuns_(part)]);  // the runs as text: "2-4" must not read as a date
  }
}
// The journal rows made so far, and the pairs first met since the last time, appended to the "Ids rewritten" tab.
function unitIdsFlush_(X){
  X.ids.splice(0).forEach(p => X.map.push([new Date(), VERSION, 'id', '', '', safe_(p[0]), safe_(p[1]), '', '']));
  if (!X.map.length) return;
  X.w++;  // this slice writes
  const sh = sheet_(UNITIDS.TAB, UNITIDS.HEAD), rows = X.map.splice(0), at = sh.getLastRow() + 1, extra = at + rows.length - 1 - sh.getMaxRows();
  if (extra > 0) sh.insertRowsAfter(sh.getMaxRows(), extra);  // getRange can't reach past the grid
  sh.getRange(at, 1, rows.length, UNITIDS.HEAD.length).setValues(rows);
}
// A cell that reads back as itself when written again: blank, or one word of letters with parts after ':', '|' or '-'
// that start with a letter (a mode, a name, an id), never a number, a date or true/false.
const unitIdsPlain_ = v => v === '' || (typeof v === 'string' && !/^(true|false)$/i.test(v) && /^[A-Za-z]+(?:[:|-][A-Za-z][A-Za-z0-9]*)*$/.test(v));
// The changed cells of one column written (ch: [[row, value]] in row order; col from 1). Cells that follow each other go
// in one write; a gap of unchanged cells is bridged only when each reads back as itself (read(row): the value read).
function unitIdsPut_(sh, col, ch, read){
  for (let i = 0; i < ch.length;) {
    const top = ch[i][0], vals = [[ch[i][1]]];
    let last = top, j = i + 1;
    for (; j < ch.length; j++) {
      const gap = [];
      for (let r = last + 1; r < ch[j][0]; r++) gap.push(read(r));
      if (!gap.every(unitIdsPlain_)) break;
      gap.forEach(x => vals.push([x]));
      vals.push([ch[j][1]]);
      last = ch[j][0];
    }
    sh.getRange(top, col, vals.length, 1).setValues(vals.map(x => [typeof x[0] === 'string' ? safe_(x[0]) : x[0]]));
    i = j;
  }
}
// What one slice changes in a tab whose rows were read as v from row top (heads: its column names, w: how many it
// has): id, fill and prefix take a column (from 0), a row of v and the cell's new value, and count it in T; write
// journals the lot, then writes it, the columns of `first` before the others (a fill is written before the ids it was
// made from, so a run stopped between the two is finished by the next).
function unitIdsSink_(X, T, tab, heads, top, v, w){
  const cols = {}, seen = {};
  const add = (c, i, nw, kind, note) => {
    if (c < 0 || c >= w) return;
    const o = (cols[c] = cols[c] || {put: [], by: {}}), k = kind + '|' + (note || '');
    o.put.push([top + i, nw]);
    (o.by[k] = o.by[k] || {kind: kind, note: note || '', rows: []}).rows.push(top + i);
    T.cells++;
    if (!seen[i]) { seen[i] = 1; T.rows++; }
    if (kind === 'backup') T.backup = (T.backup || 0) + 1;
  };
  return {
    id: (c, i, nw) => add(c, i, nw, unitIdsKind_(X, String(v[i][c]), nw)),
    fill: (c, i, nw, note) => add(c, i, nw, 'fill', note),
    prefix: (c, i, nw, note) => add(c, i, nw, 'prefix', note),
    write(sh, first){
      const cs = Object.keys(cols).map(Number).sort((a, b) => (first.indexOf(b) >= 0) - (first.indexOf(a) >= 0) || a - b);
      if (!cs.length) return;
      cs.forEach(c => Object.keys(cols[c].by).forEach(k => unitIdsNote_(X, cols[c].by[k].kind, tab, heads[c], cols[c].by[k].note, cols[c].by[k].rows)));
      unitIdsFlush_(X);
      cs.forEach(c => unitIdsPut_(sh, c + 1, cols[c].put, r => v[r - top][c]));
      X.wrote[tab] = 1;
    }
  };
}
// A tab's rows in slices of `size`, its columns `heads`: each slice read, given to f(rows, sink) and, on a run,
// journaled and written (unitIdsSink_). A tab narrower than heads reads blank there, and is not written there.
function unitIdsRows_(X, T, name, heads, size, first, f){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) return;
  for (let top = 2; top <= sh.getLastRow(); top += size) {
    const ran = unitIdsSlice_(X, () => {
      const n = Math.min(size, sh.getLastRow() - top + 1);
      if (n < 1) return;
      const w = sh.getMaxColumns ? Math.min(heads.length, sh.getMaxColumns()) : heads.length;
      const v = sh.getRange(top, 1, n, w).getValues().map(r => (r.length < heads.length ? r.concat(new Array(heads.length - r.length).fill('')) : r));
      const K = unitIdsSink_(X, T, name, heads, top, v, w);
      f(v, K);
      if (!X.dry) K.write(sh, first);
    });
    if (!ran) return;
  }
}
// The Answers tab. Each row as every reader takes it (core.js idRowKept: the unit shown, the one answered, a duel's
// Mode, the Choices, the units of Offered). The oldest coral rows besides: a blank Subject says its subject and a blank
// Rank its rank; a blank Taxon shown or Taxon answered gets the genus name its unit cell held, as a row logged today
// carries it. Left: a row of a subject the script does not know, and a unit cell that is no id of the scheme afterwards.
function unitIdsAnswers_(X, T){
  const C = n => LOG.indexOf(n), G = C('Genus shown'), A = C('Answered'), ID = [G, A, C('Mode'), C('Choices'), C('Offered')],
    SJ = C('Subject'), RK = C('Rank'), TN = C('Taxon shown'), TA = C('Taxon answered');
  unitIdsRows_(X, T, 'Answers', LOG, UNITIDS.SLICE, [SJ, RK, TN, TA], (v, K) => v.forEach((r, i) => {
    if (r[0] === '') return;  // not an answer's row
    const sj = String(r[SJ] || ''), S = CORE_.SUBJECTS.find(x => x.id === (sj || CORE_.SUBJECTS[0].id));
    if (!S) { T.left++; return; }
    const k = CORE_.idRowKept(r), moved = c => String(k[c]) !== String(r[c]);
    if (!sj) K.fill(SJ, i, S.id, S.id);
    if (S.flat && S.rank && r[RK] === '') K.fill(RK, i, S.rank, S.rank);
    if (S.flat) [[G, TN], [A, TA]].forEach(([c, t]) => { if (r[t] === '' && r[c] !== '' && moved(c)) K.fill(t, i, String(r[c]), ''); });
    ID.forEach(c => { if (moved(c)) K.id(c, i, String(k[c])); });
    [G, A].forEach(c => { if (k[c] !== '' && !CORE_.idParts(String(k[c]))) T.left++; });
  }));
}
// The registry (data/units.json on GitHub main): {ids: every unit's id, old: {old id: the subjects of the units that
// held it}}. Throws when it cannot be read: the Reports tab is then left whole for the next run.
function unitIdsReg_(){
  let R = null;
  try { const r = UrlFetchApp.fetch('https://raw.githubusercontent.com/' + REPO + '/main/data/units.json', {muteHttpExceptions: true}); if (r && r.getResponseCode() === 200) R = JSON.parse(r.getContentText()); } catch (e) {}
  const ids = Object.create(null), old = Object.create(null);
  ((R && R.units) || []).forEach(u => {
    const p = CORE_.idParts(u && u.id);
    if (!p) return;
    ids[u.id] = 1;
    (Array.isArray(u.old) ? u.old : []).forEach(o => { const L = (old[o] = old[o] || []); if (L.indexOf(p.subject) < 0) L.push(p.subject); });
  });
  if (!Object.keys(ids).length) throw new Error('the registry data/units.json could not be read');
  return {ids: ids, old: old};
}
// A logged page address with the first subject's prefix when it has none and its section follows the subject (core.js
// ROUTE_SUBJ: learn, practice, identify, progress): such a page was the first subject's before it took its prefix, and
// no address without one is read since. Any other text as it is, an address with a prefix too.
function unitIdsAddr_(a){
  const S0 = CORE_.SUBJECTS[0], t = String(a == null ? '' : a), seg = t.replace(/^#/, '').split(/[\/?]/)[0];
  return S0.hash && CORE_.ROUTE_SUBJ.indexOf(seg) >= 0 ? t.replace(/^#?/, h => h + S0.hash) : t;
}
// The Page of every row of the Events, Pages and Cards tabs (the address the event was sent from), by unitIdsAddr_.
function unitIdsPage_(K, r, i){
  const PG = EVH.indexOf('Page'), a = unitIdsAddr_(r[PG]);
  if (a !== String(r[PG])) K.prefix(PG, i, a, CORE_.SUBJECTS[0].hash);
}
// The Events tab holds no unit: only its rows' Page moves (unitIdsPage_).
function unitIdsEvents_(X, T){
  unitIdsRows_(X, T, 'Events', EVH, UNITIDS.SLICE, [], (v, K) => v.forEach((r, i) => unitIdsPage_(K, r, i)));
}
// The Reports tab, which has no Subject column. A row's subject is the first of these under which its Expected and
// Answered both name units of the registry: the subject an id of the scheme in them names; its page's (Where: the
// subject's prefix, or none on a page of a section that follows the subject, which was the first subject's before it
// took a prefix); its photos' (the game photos' index); the subject whose unit held one of its old ids (the registry).
// Then Expected, Answered, each id of Mode and a Suggested genus that is exactly a unit's old id take that unit's id; a
// text that names no unit of the registry is never made an id. Where gets the first subject's prefix when it had none
// (unitIdsAddr_). Left: a row whose units no subject explains, whole.
function unitIdsReports_(X, T){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Reports');
  if (!sh || sh.getLastRow() < 2) return;
  const reg = unitIdsReg_(), S0 = CORE_.SUBJECTS[0], isId = x => !!CORE_.idParts(x);
  let idx = null;
  try { idx = photoIdx_(); } catch (e) {}
  const col = n => REP.indexOf(n), G = col('Expected'), A = col('Answered'), F = col('Suggested genus'), M = col('Mode'), PH = col('Photos'), WH = col('Where');
  const up = (x, s) => { if (!x || isId(x)) return x; const y = CORE_.idUp(x, s); return y !== x && reg.ids[y] ? y : x; };
  unitIdsRows_(X, T, 'Reports', REP, UNITIDS.SLICE, [WH], (v, K) => v.forEach((r, i) => {
    const g = String(r[G]), a = String(r[A]), fix = String(r[F]), m = String(r[M]), where = String(r[WH]);
    const seg = where.replace(/^#/, '').split(/[\/?]/)[0], pre = CORE_.SUBJECTS.find(S => S.hash && seg + '/' === S.hash),
      bare = unitIdsAddr_(where) !== where;
    if (bare) K.prefix(WH, i, unitIdsAddr_(where), S0.hash);
    const parts = m.split('|'), olds = [g, a, fix].concat(parts).filter(x => x && !isId(x));
    if (!olds.length) return;
    const cand = [g, a].map(x => (CORE_.idParts(x) || {}).subject).filter(Boolean);
    if (pre || bare) cand.push((pre || S0).id);
    String(r[PH]).split(/\s+/).filter(Boolean).some(f => {
      const at = idx ? own_(idx.at, f) : null, ss = Array.isArray(at) ? at.map(k => String(k).split('|')[0]).filter((s, j, L) => L.indexOf(s) === j) : [];
      if (ss.length === 1) cand.push(ss[0]);
      return ss.length === 1;
    });
    olds.forEach(x => (own_(reg.old, x) || []).forEach(s => cand.push(s)));
    const units = [g, a].filter(Boolean), s = cand.find(c => units.every(x => isId(up(x, c))));
    if (s === undefined) { if (units.some(x => !isId(x))) T.left++; return; }
    [[G, g], [A, a], [F, fix]].forEach(([c, x]) => { const y = up(x, s); if (y !== x) K.id(c, i, y); });
    const m2 = parts.map(x => up(x, s)).join('|');
    if (m2 !== m) K.id(M, i, m2);
  }));
}
// The Cards tab: a card's unit, a comparison's two (sorted again in their new spelling), read with the subject its
// Detail names; and each row's Page (unitIdsPage_). Left: a row with no subject the script knows, or whose unit is no
// id of the scheme afterwards.
function unitIdsCards_(X, T){
  const MSG = EVH.indexOf('Message'), KD = EVH.indexOf('Kind'), DT = EVH.indexOf('Detail');
  unitIdsRows_(X, T, CARDS_TAB, EVH, UNITIDS.SLICE, [], (v, K) => v.forEach((r, i) => {
    unitIdsPage_(K, r, i);
    const kind = String(r[KD]), msg = String(r[MSG]);
    if (!CARD_K[kind] || !msg) return;
    let s = '';
    try { s = String((JSON.parse(String(r[DT]) || '{}') || {}).s || ''); } catch (e) {}
    const S = CORE_.SUBJECTS.find(x => x.id === s), Q = msg.split('|').map(x => (S ? CORE_.idUp(x, S.id) : x)), out = (kind === 'cmp' ? Q.slice().sort() : Q).join('|');
    if (Q.some(x => !CORE_.idParts(x))) T.left++;
    else if (out !== msg) K.id(MSG, i, out);
  }));
}
// The Pages tab: each row's Page (unitIdsPage_), and the genus sheets opened (g of a summary's Detail), keyed by the
// first subject's units; two keys that reach one unit add their openings and seconds. The genus sheets are left while
// the script itself keeps genus names there (core.js pagesClean drops a key that is an id of the scheme): old rows are
// only ever written the way new ones are.
function unitIdsPages_(X, T){
  const p = unitIdsProbe_(), DT = EVH.indexOf('Detail'), KD = EVH.indexOf('Kind'), S0 = CORE_.SUBJECTS[0];
  let keeps = false;
  try { keeps = !!p && Object.keys(CORE_.pagesClean({r: {}, g: {[p]: [1, 1, 'quiz', 0]}}).g).indexOf(p) >= 0; } catch (e) {}
  if (!keeps) T.note = 'the genus sheets left as they are: the script keeps genus names in a page summary';
  unitIdsRows_(X, T, PAGES_TAB, EVH, UNITIDS.SLICE, [], (v, K) => v.forEach((r, i) => {
    unitIdsPage_(K, r, i);
    if (!keeps || String(r[KD]) !== 'pages') return;
    let d = null;
    try { d = JSON.parse(String(r[DT])); } catch (e) {}
    if (!d || typeof d !== 'object' || !d.g || typeof d.g !== 'object' || Array.isArray(d.g)) return;
    const g = Object.create(null);
    let moved = 0;
    Object.keys(d.g).forEach(k => {
      const j = CORE_.idUp(k, S0.id), a = g[j], b = d.g[k];
      if (j !== k) moved++;
      g[j] = a === undefined ? b : Array.isArray(a) && Array.isArray(b) ? [a[0] + b[0], a[1] + b[1]].concat(a.slice(2)) : a;
    });
    if (moved) K.id(DT, i, JSON.stringify(Object.assign({}, d, {g: g})));
  }));
}
// A saved copy (its JSON text) with every subject's unit keys in the scheme, as a save stores it (core.js idCopy: the
// progress and the maps inside its records, the first-meeting cards, the custom quiz, the surprise cards met), an old
// entry a subject renamed taken to its unit first (core.js unitIn). The text itself when no key moves; null when it is
// not a JSON object.
function unitIdsCopy_(json){
  let d = null;
  try { d = JSON.parse(json); } catch (e) {}
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const out = CORE_.idCopy(d, (id, sid) => (typeof id === 'string' ? CORE_.unitIn(CORE_.subjectOf(sid), id) : id));
  return out === d ? json : JSON.stringify(out);
}
// The RAs tab: each account's saved copy when the Data cell holds it (unitIdsCopy_; archived accounts too), and its
// Review first list, the summary subject's units. Left: a copy that is no JSON object, or too long for a cell.
function unitIdsRas_(X, T){
  const RV = HEAD.indexOf('Review first'), DA = HEAD.indexOf('Data'), sum = sumSubj_();
  unitIdsRows_(X, T, 'RAs', HEAD, UNITIDS.DATA, [], (v, K) => v.forEach((r, i) => {
    if (r[0] === '') return;
    const rev = String(r[RV]), out = rev.split(', ').map(x => CORE_.idUp(x, sum)).join(', '), h = String(r[DA]);
    if (out !== rev) K.id(RV, i, out);
    if (h.charAt(0) !== '{') return;
    const j = unitIdsCopy_(h);
    if (j === null || j.length >= 50000) T.left++;
    else if (j !== h) K.id(DA, i, j);
  }));
}
// The Progress data tab: each account's saved copy, joined from its chunks, rewritten (unitIdsCopy_) and cut again as a
// save cuts it; the name and the revision are not touched, so no device sees a newer copy to merge.
function unitIdsData_(X, T){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(DATA_TAB);
  if (!sh) return;
  for (let top = 2; top <= sh.getLastRow(); top += UNITIDS.DATA) {
    const ran = unitIdsSlice_(X, () => {
      const n = Math.min(UNITIDS.DATA, sh.getLastRow() - top + 1), w = Math.max(3, sh.getLastColumn());
      if (n < 1) return;
      const by = {cells: [], backup: []}, put = [];
      sh.getRange(top, 1, n, w).getValues().forEach((r, i) => {
        const old = r.slice(2).map(String).join('');
        if (r[0] === '' || !old) return;
        const j = unitIdsCopy_(old);
        if (j === null) { T.left++; return; }
        if (j === old) return;
        const kind = unitIdsKind_(X, old, j);
        by[kind].push(top + i);
        put.push([top + i, j]);
        T.rows++; T.cells++;
        if (kind === 'backup') T.backup = (T.backup || 0) + 1;
      });
      if (X.dry || !put.length) return;
      Object.keys(by).forEach(k => unitIdsNote_(X, k, DATA_TAB, 'Data', '', by[k]));
      unitIdsFlush_(X);
      put.forEach(([row, j]) => {
        const parts = [];
        for (let k = 0; k < j.length; k += CHUNK) parts.push(safe_(j.slice(k, k + CHUNK)));
        while (parts.length < w - 2) parts.push('');  // the chunks left over from a longer copy
        if (sh.getMaxColumns && sh.getMaxColumns() < parts.length + 2) sh.insertColumnsAfter(sh.getMaxColumns(), parts.length + 2 - sh.getMaxColumns());
        sh.getRange(row, 3, 1, parts.length).setValues([parts]);
      });
      X.wrote[DATA_TAB] = 1;
    });
    if (!ran) return;
  }
}
// The By genus tab's header: the summary subject's units, one a column from the third. Its journal row lists column
// numbers of row 1, not rows.
function unitIdsByGenus_(X, T){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('By genus');
  if (!sh || sh.getLastRow() < 1 || sh.getLastColumn() < 3) return;
  unitIdsSlice_(X, () => {
    const rg = sh.getRange(1, 3, 1, sh.getLastColumn() - 2), v = rg.getValues()[0], sum = sumSubj_(), cols = [], by = {cells: [], backup: []};
    const nv = v.map((x, i) => {
      const s = typeof x === 'string' ? x : '', y = s ? CORE_.idUp(s, sum) : s;
      if (y === s) return typeof x === 'string' ? safe_(x) : x;
      cols.push(i + 3);
      by[unitIdsKind_(X, s, y)].push(i + 3);
      return y;
    });
    T.cells += cols.length;
    T.rows += cols.length ? 1 : 0;
    if (X.dry || !cols.length) return;
    Object.keys(by).forEach(k => unitIdsNote_(X, k, 'By genus', 'row 1, its columns', '', by[k]));
    unitIdsFlush_(X);
    rg.setValues([nv]);
    X.wrote['By genus'] = 1;
  });
}
// The units or the tree each other subject's leaderboard counts (the script properties BOARD_UNITS_<subject>), as the
// board reads them. Left: a tree that cannot be read back or kept. A property is not in a backup: the apps send it again.
function unitIdsBoard_(X, T){
  const props = PropertiesService.getScriptProperties();
  CORE_.SUBJECTS.filter(S => S.board && S.id !== sumSubj_()).forEach(S => unitIdsSlice_(X, () => {
    const key = BOARD_UNITS_ + S.id, v = props.getProperty(key) || '', f = id => (typeof id === 'string' ? CORE_.idUp(id, S.id) : id);
    if (!v) return;
    let put = null;
    if (/^[{@]/.test(v)) {
      const t = boardTreeGet_(S), t2 = t ? CORE_.idBoard(t, f) : null, json = t2 && t2 !== t ? boardTreeOk_(t2) : null;
      if (!t || (t2 !== t && !json)) { T.left++; return; }
      if (t2 === t) return;
      put = () => boardTreePut_(S, json);
    } else {
      let L = null;
      try { L = JSON.parse(v); } catch (e) {}
      if (!Array.isArray(L)) { T.left++; return; }
      const M = L.map(f);
      if (M.every((x, i) => x === L[i])) return;
      put = () => props.setProperty(key, JSON.stringify(M));
    }
    T.rows++; T.cells++;
    if (X.dry) return;
    unitIdsNote_(X, 'prop', 'Script properties', key, '', [1]);
    unitIdsFlush_(X);
    put();
  }));
}
// The Replayed tabs (a cache: the script makes a replay again when it finds none): a row whose record still holds a
// unit in an old spelling is dropped, the others stay. Left: a row whose record cannot be read.
function unitIdsReplayed_(X, T){
  holdSubjects_().forEach(sid => {
    const S = CORE_.subjectOf(sid), name = rplTab_(sid), sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return;
    unitIdsSlice_(X, () => {
      const gone = [];
      sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(RPL.HEAD.length, sh.getLastColumn())).getValues().forEach((r, i) => {
        if (r[0] === '') return;
        const p = rplRead_(r), rec = p ? rplRec_(p.o) : null;
        if (!rec || typeof rec !== 'object' || Array.isArray(rec)) { T.left++; return; }
        if (CORE_.renameUnits(S, rec) !== rec) gone.push(i + 2);
      });
      T.rows += gone.length; T.cells += gone.length;
      if (X.dry || !gone.length) return;
      unitIdsNote_(X, 'dropped', name, '', '', gone);
      unitIdsFlush_(X);
      for (let b = gone.length - 1; b >= 0;) { let a = b; while (a > 0 && gone[a - 1] === gone[a] - 1) a--; sh.deleteRows(gone[a], b - a + 1); b = a - 1; }  // from the bottom, each run of rows at once
      X.wrote[name] = 1;
    });
  });
}
// unitids-rewrite: end

