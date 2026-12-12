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

