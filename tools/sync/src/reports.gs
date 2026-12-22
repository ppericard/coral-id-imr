// Players' reports: from a game, after the answer, a player says the expected genus is probably wrong (and may say
// which genus it is), the photo shows several corals, the photo is bad, or something else, with an optional note; also
// from an enlarged photo, a genus sheet or any page (Mode = game, photo, sheet or page; Where = the page).
// One row per report in the "Reports" tab. The reporter is the sync name when its code matches ("Verified" 1),
// else the name typed or nothing ("Verified" 0). Nothing here changes the photos: Pierre decides in the admin Triage.
// The last column, Image (from v212), holds the report's image key (its id) when a screenshot or photo is attached
// in the "Report images" tab (repImgPut_), else nothing; a Reports tab made before it gets the header at the first image.
const REP = ['Time', 'Reporter', 'Verified', 'Reason', 'Expected', 'Answered', 'Suggested genus', 'Note', 'Mode', 'Photos', 'Where', 'Id', 'Image'];
const REP_ID = REP.indexOf('Id'), REP_IMG = REP.indexOf('Image');
const WHY = {wrong: 'Wrong answer', multi: 'Several {things}',photo: 'Bad photo', info: 'Wrong information', bug: 'Bug', idea: 'Suggestion', other: 'Other'};
// A reason's words for a report: {things} takes its subject's plural (core.js SUBJECTS several: "corals", "fish species",
// "sea slug species"), as the app's dialog and the admin put it (sync.js REP_WHY, reports.js repWhyText). The subject is the
// unit's when the unit is an id of the scheme (idParts), else the one the page address names (routeIn; an address with no
// subject's prefix is the corals', so a coral report, an old one too, reads as before). reports_ reads the text back to its key.
const repSubj_ = r => { const P = CORE_.idParts(String(r.g == null ? '' : r.g)); return (P && CORE_.SUBJECTS.find(S => S.id === P.subject)) || CORE_.routeIn(String(r.w == null ? '' : r.w)).S; };
const whyText_ = (k, S) => WHY[k].replace('{things}', S.several);
const text_ =(x, n) => safe_(String(x == null ? '' : x).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n));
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
// Every aside row of a report that is gone is deleted from Events (rule D7): the gate sets a report's old-spelling cell aside
// there (kind 'aside', Detail {rep: the report's id, cell}), with the cell's text, time and page; like its image, it never
// outlives its report (a deleted account's reports, the removed-accounts cleanup). The aside rows of the cards (Detail
// {k, s}) are not a report's and stay. Returns how many rows went.
function repAsideSweep_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), ev = ss.getSheetByName('Events'); if (!ev || ev.getLastRow() < 2) return 0;
  const re = ss.getSheetByName('Reports'), ids = new Set(re && re.getLastRow() > 1 ? re.getRange(2, REP_ID + 1, re.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : []);
  const v = ev.getRange(2, 3, ev.getLastRow() - 1, 5).getValues(); let n = 0;  // Kind … Detail
  for (let i = v.length - 1; i >= 0; i--) {
    if (v[i][0] !== 'aside') continue;
    let d = null; try { d = JSON.parse(String(v[i][4])); } catch (e) {}
    if (d && d.rep != null && !ids.has(String(d.rep))) { ev.deleteRow(i + 2); n++; }
  }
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
  // The units a report names (the expected, the answered, a duel's mode) are written as the app sends them, never respelt
  // (REE-256 S2): see rows below. The suggested genus (fix) is a name the player typed or picked, never a unit: text.
  const L = p.reports.filter(r => r && /^[a-z0-9]{1,20}$/.test(String(r.id)) && WHY[r.why]).slice(0, 50);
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
    // A unit cell (Expected, Answered) holds a unit of the scheme (fish:family:Damselfishes), or what today's app sends from
    // a species' sheet, the species' Key alone (s091), until its sheets spell their unit (REE-256 A2): letters first, then
    // letters, digits, colons or dashes, kept whole (whole_). The Mode is a word, or a duel's words and units joined by |,
    // kept whole up to the Answers tab's cap for a mode (CAP_.mode: a duel's two units in the scheme pass 40 characters).
    // A cell spelt as before the scheme (idOld_: an app shell from before the switches, or a queue its move could not
    // respell) is not placed: the report is written with that cell blank, and the cell as sent is set aside in the Events
    // tab (kind 'aside': the cell's name and the text, Id the report's), counted in the reply (aside). The report is never
    // held back for it, nor its batch refused: sync.js sendReports sends the same first batch until it is answered rep.
    const G = /^[A-Za-z][A-Za-z0-9:-]*$/, M = /^[A-Za-z0-9:|-]*$/, PH = /^[A-Za-z0-9_. -]*$/, off = [];
    const cell = (r, k, f) => { const v = r[k], t = v == null ? '' : String(v), w = idOld_(t) || (k === 'm' && t.split('|').some(x => idOld_(x))) ? '' : f(t);
      if (t && !w) off.push([r, k, t]);
      return w; };
    const rows = L.filter(r => !seen.has(String(r.id))).map(r => [new Date(r.t || Date.now()), safe_(who), ok, whyText_(r.why, repSubj_(r)), cell(r, 'g', t => whole_(t, G, CAP_.unit)), cell(r, 'a', t => whole_(t, G, CAP_.unit)),
      text_(r.fix, CAP_.unit), text_(r.note, 1000), cell(r, 'm', t => whole_(t, M, CAP_.mode)), word_(r.ph, PH, 400), text_(r.w, 120), String(r.id), keep[r.id] ? String(r.id) : '']);
    if (off.length) { const ev = sheet_('Events', EVH), NAME = {g: 'Expected', a: 'Answered', m: 'Mode'}, at = ev.getLastRow() + 1, extra = at + off.length - 1 - ev.getMaxRows();
      if (extra > 0) ev.insertRowsAfter(ev.getMaxRows(), extra);
      ev.getRange(at, 1, off.length, EVH.length).setValues(off.map(([r, k, t]) => [new Date(r.t || Date.now()), '', 'aside', text_('report ' + NAME[k] + ': ' + t, 300), '', text_(r.w, 80), JSON.stringify({rep: String(r.id), cell: NAME[k]}), '', '', String(r.id)])); }
    if (rows.length) { const at = sh.getLastRow() + 1, extra = at + rows.length - 1 - sh.getMaxRows();
      if (extra > 0) sh.insertRowsAfter(sh.getMaxRows(), extra);  // getRange can't reach past the grid
      if (Object.keys(keep).length && sh.getLastColumn() < REP.length) sh.getRange(1, REP.length).setValue(REP[REP_IMG]).setFontWeight('bold');  // a tab from before the Image column
      sh.getRange(at, 1, rows.length, REP.length).setValues(rows); }
    return Object.assign({ok: true, rep: true}, Object.keys(imgs).length ? {img: imgs} : {}, off.length ? {aside: off.length} : {});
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
