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
// every player's saved data (datas_), the leaderboard's replays (boardWarm_), each admin request's token check (gate_),
// and as a whole a completed save, an anonymous send that logged, a load, a public stats request, the admin's
// readAnswers, readStats (the photo ratings) and player list, and each run of the 15-minute trigger (autoUpdate).
// Sampled per request (timStart_): 1 request in TIM.EVERY (1 trigger run in TIM.EVERY_TRIGGER) keeps every row it measures, at that weight; any other keeps only an operation slower than TIM.SLOW (a trigger run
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
  // (counted as old or new, idformSeen_, when the request carries units: not the board, the achievements or the admin's answers)
  const form = e.parameter.stats || e.parameter.stm || e.parameter.name ? idformSeen_(e.parameter) : CORE_.idForm(e.parameter.idform);
  // The gate (events.gs UPDATE_): the statistics, the models and a load asked by an old shell are refused; it updates.
  if ((e.parameter.stats || e.parameter.stm || e.parameter.name) && idfOld_(e.parameter, form)) return json_(gateNo_(e.parameter, e.parameter.stats ? 'photo stats' : e.parameter.stm ? 'state models' : 'load', 'idform'));
  if (e.parameter.stats) { TIM_.op = 'stats'; const sid = statsSid_(e.parameter.s), st = statsServed_(sid) || stats_(true, sid), vs = selfVersionsGet_();
    const out = {ok: st.ok, s: sid, photos: st.photos, conf: st.conf, mem: st.mem, memn: st.memn, gd: st.gd, fmt: st.fmt};
    if (vs && typeof vs.n === 'number' && vs.n >= SELF_VERSIONS.WARN) out.vers = vs.n;
    return json_(CORE_.idStats(out, id => CORE_.idAsk(form)(id, sid))); }
  // ?stm=1: the player state's model of every subject (stmNow_: STATE_MODEL_, a refitted model once a subject's rules
  // name it; core.js STATE_SHEET), its unit ids in the form the
  // app holds (idform, as every reply). An app asks it only while a subject's rules switch the state on (sync.js loadStm),
  // and so does the admin; no other reply changes.
  if (e.parameter.stm) return json_({ok: true, stm: CORE_.stateModelsAsk(stmNow_(), CORE_.idAsk(form))});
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
  const form = idformSeen_(p);  // a list or a comma string, as a save's body (doPost_)
  if (idfOld_(p, form)) return json_(gateNo_(p, 'load', 'idform'));  // the gate (events.gs UPDATE_)
  return loadReq_(par, form);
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
    if (p.readAnswers && !p.readLive && !p.readStats) TIM_.op = p.short && !p.devs ? 'admin answers short' : 'admin answers';  // timed (timEnd_); the short form (answers_) apart, so its time reads on its own
    else if (p.readStats && !p.readLive) TIM_.op = 'admin stats';  // the photo ratings, timed (timEnd_)
    // readStats from the snapshot (statsAdmin_), else the whole log; s: the subject (statsSid_: the corals without it)
    return json_(p.readLive ? live_() : p.readStats ? statsAdmin_(p.s) || stats_(true, p.s) : answers_({name: p.aname, pin: p.apin, who: who, lean: p.lean, devs: p.devs, short: p.short}));
  }
  if (p.roles || p.roleGrant || p.roleRevoke || p.roleMake || p.roleEdit || p.roleDrop || p.assign || p.unassign) return json_(roles_(p));  // the admin list, roles and assignments (roles_, roleDo_)
  if (p.users || p.userData || p.userDelete || p.userMerge || p.anonDelete || p.userBoard || p.userArchive || p.userGroup || p.userStart || p.statsExclude || p.groupMake || p.groupEdit || p.groupDrop || p.mergePlan) return json_(users_(p));  // admin user management (see users_)
  let {name, pin} = clean_(p);
  if (!name || !/^\d{4}$/.test(pin)) return json_({ok: false, error: 'input'});
  // idform: the subjects whose unit ids the app holds in the new form (core.js idForm), told in the request's body as in
  // a GET's query. A request that passes the gate below carries every unit in the scheme, the form the sheet keeps; the
  // reply is given in the asker's form (formOut_).
  const form = idformSeen_(p);
  // The gate (events.gs UPDATE_), before the lock and before anything is counted, logged or written: an old shell; then an
  // answer or the summary spelt as before the scheme (the saved copy is checked once a light save's delta has rebuilt it,
  // below). The device keeps its answers queued.
  if (idfOld_(p, form)) return json_(gateNo_(p, 'save', 'idform'));
  const app = idfApp_(p), sum0 = p.summary && typeof p.summary === 'object' ? p.summary : {};
  if (app && Array.isArray(p.answers) && p.answers.some(idAnswerOld_)) return json_(gateNo_(p, 'save', 'answers'));
  if (app && CORE_.idSummary(sum0, (id, sid) => CORE_.idKept(id, sid || sumSubj_())) !== sum0) return json_(gateNo_(p, 'save', 'summary'));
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
    // The saved copy spelt as before the scheme anywhere (core.js idCopy: each subject's progress, cards, custom list and
    // surprise cards): the gate refuses the save whole, nothing written (events.gs UPDATE_).
    if (app && CORE_.idCopy(p.data, CORE_.idKept) !== p.data) return json_(gateNo_(p, 'save', 'saved copy'));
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

