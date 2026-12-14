function reports_(token){
  if (!gate_(token, 'players', 'readReports')) return {ok: false, error: 'token'};
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Reports'), key = {}; Object.keys(WHY).forEach(k => CORE_.SUBJECTS.forEach(S => key[whyText_(k, S)] = k));  // every subject's words (REE-533)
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

