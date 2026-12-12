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
// The count of old app shells (the waiting window of the unit-id switches: docs/spec/sync.md "Unit ids in both forms").
// Every request that carries units names the subjects whose ids the app holds in the scheme's spelling (idform). One that
// lacks any subject switched today (core.js idSwitchedList) is an old shell: it builds those units from the ids of before
// the scheme, so it is counted "old"; one that names every switched subject is counted "new". A build from between two
// switches names only some of them and is old for the rest. idformSeen_ is the one place every reader of idform goes
// through (doGet_, loadPost_, doPost_, anon_, lv_): given the request's fields p, it returns core.js idForm of p.idform and
// counts once. Only the kinds that always carry idform reach it: a load, a save, an anonymous send, a subject's statistics,
// the player-state models and a live game's start, host and join (events and reports never carry it, and never call it).
// Only a request whose av is an app build is counted (IDF.APP: "<build>-<hash>", the form sync.js appVer sends, the
// deploy's run number and the stamp of app.js). Every other caller is left out, whatever it sends: the admin's reads
// (av=admin), the monitors and tools that read the public statistics (av=health, av=brief, av=learnsim…), a request with
// no av. None of them is an app shell, and a plain ?stats=1 from one would otherwise count as an old app for ever. An app
// shell old enough to send no build never reaches the count either way (oldApp_ logs those). The player-state models and a
// live game's requests carry no av today, so they add nothing; the same shell's statistics, load and save do.
// Never throws.
// The count is a gauge, not an audit: it is kept per 4-hour window (the Manila day is six windows) as two numbers in the
// script cache (a counter per window, read and written without the lock, so two requests landing together may count one),
// and the 15-minute trigger copies the last two windows into the Script Property IDFORM_COUNT ({window: [old, new]}, the
// newest IDF.KEEP windows, the copy never lowers a number). The admin reads the days from readInfra_ (idfDays_).
const IDF = {WIN: 144e5, KEEP: 180, DAYS: 30, PROP: 'IDFORM_COUNT', TTL: 21600, TZ: 288e5, APP: /^\d{1,9}-[0-9a-f]{6,64}$/};
const idfKey_ = (w, old) => 'idf:' + w + (old ? ':o' : ':n');
// The one rule of an old shell (S1: the count above and the gate below read it alike): a request from an app build (its av
// in IDF.APP's form) whose idform (core.js idForm) lacks any subject switched today.
const idfApp_ = p => IDF.APP.test(String(p.av === undefined || p.av === null ? '' : p.av));
const idfOld_ = (p, form) => idfApp_(p) && CORE_.idSwitchedList().some(id => form.indexOf(id) < 0);
function idformSeen_(p){
  const form = CORE_.idForm(p.idform);
  try {
    if (!idfApp_(p)) return form;
    const old = idfOld_(p, form), c = CacheService.getScriptCache(), k = idfKey_(Math.floor(Date.now() / IDF.WIN), old);
    c.put(k, String(Number(c.get(k) || 0) + 1), IDF.TTL);
  } catch (e) {}
  return form;
}
// The gate (REE-256 S2; docs/reviews/2026-12-11-id-scheme-plan.md §3): every row the sheet writes from now on spells its units
// subject:rank:Key, so a request from an app shell that still holds the ids of before the scheme is refused whole, before
// anything is counted, logged or written, with UPDATE_ only: never 'input' or 'busy', on which sync.js sendEvents drops a
// batch for good, and no log, rep or ev, so the app keeps every queue whole (sync.js drops an answer only on log, a report
// only on rep). Its worker reloads it onto the current shell within minutes, whose one-time moves (core.js idsMove,
// queuesMove) respell the device's stores and queues; that shell sends them once. Two checks:
// - idform, on the kinds that always carry it (a load, a save, an anonymous send, a subject's statistics, the player-state
//   models, a live game's start, host and join): refused when the request is old by the count's rule (idfOld_). Reports and
//   events never carry idform and never meet it; nor do the admin's requests (av=admin, or a token) until it holds the scheme
//   (REE-256 R4), nor the monitors and tools (any other av).
// - the grammar, on the units a request carries: refused when one is spelt as before the scheme (idOld_, idAnswerOld_ and the
//   save's own checks in doPost_). On a save and an anonymous send it reads the same requests as the idform check, an app
//   build's (idfApp_): any other caller (a tool, a test, a shell too old to send its build) is no app shell, and its units
//   are still brought to the scheme on receipt (core.js idKept) until the sheet reads one spelling (REE-256 S4, whose gate
//   is the grammar alone, for every caller), so the rows it writes are in the scheme either way. A live question is checked
//   whoever sends it (live requests carry no av; lvOld_). Reports and card events are taken item by item instead
//   (logReports_, events_), whoever sends them.
// Each refused request is logged once a device (or sender) in 6 hours in Events, kind 'gate', with what was refused and why.
const UPDATE_ = {ok: false, error: 'update'};
// Is x spelt as before the scheme? A text one of the subjects' own readings (core.js unitIn: the old entry table, then the
// alias table) would respell: the subject s's when known, else any subject's. A unit of the scheme, a word that names no
// unit ('', a mode, quiz) and a species' Key alone (s091) are not. This only tells: nothing is respelt here.
function idOld_(x, s){
  if (typeof x !== 'string' || !x) return false;
  const S = s ? CORE_.subjectOf(s) : null;
  return (S ? [S] : CORE_.SUBJECTS).some(T => CORE_.unitIn(T, x) !== x);
}
// Is an answer (a save's or an anonymous send's, as logAnswers_ reads it) spelt as before the scheme, anywhere its units
// sit (core.js idEntry: shown, answered, the choices, a duel's mode, what was offered; renameLogEntry: an old fish entry)?
// Read with its subject (s; none: the first subject's, as logAnswers_ reads an old app's).
function idAnswerOld_(a){
  if (!a || typeof a !== 'object') return false;
  const sj = word_(a.s, /^[a-z]{1,20}$/, 20) || CORE_.SUBJECTS[0].id, a0 = CORE_.idEntry(a, id => CORE_.idKept(id, sj));
  return a0 !== a || CORE_.renameLogEntry(CORE_.subjectOf(sj), a0) !== a0;
}
// The Events line of a refusal: once per sender (dev, else what) in 6 hours, under the old apps' cap. Never throws.
function gateLog_(p, what, why){
  try {
    const dev = typeof p.dev === 'string' && /^[a-z0-9]{8,16}$/.test(p.dev) ? p.dev : '', c = CacheService.getScriptCache(), k = 'gate:' + (dev || what) + ':' + why;
    if (c.get(k)) return;
    c.put(k, '1', 21600);
    if (over_('old', 300, 1)) return;
    sheet_('Events', EVH).appendRow([new Date(), dev, 'gate', safe_('refused, update: ' + what + ' (' + why + ')'), '', '', '', text_(p.av, 20), '', 'gate' + Date.now().toString(36)]);
  } catch (e) {}
}
// The refusal of a request p of kind what (its words in Events), for why: UPDATE_, logged (gateLog_).
const gateNo_ = (p, what, why) => { gateLog_(p, what, why); return Object.assign({}, UPDATE_); };
// The stored windows, {window: [old, new]}; {} when none or unreadable.
function idfStored_(){
  try { const s = JSON.parse(PropertiesService.getScriptProperties().getProperty(IDF.PROP) || '{}'); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; } catch (e) { return {}; }
}
// The counts of the windows w (numbers) in the cache: {window: [old, new]}, the windows with none left out.
function idfCached_(ws){
  const c = CacheService.getScriptCache(), keys = [];
  ws.forEach(w => keys.push(idfKey_(w, true), idfKey_(w, false)));
  const got = c.getAll(keys) || {}, out = {};
  ws.forEach(w => { const o = Number(got[idfKey_(w, true)] || 0), n = Number(got[idfKey_(w, false)] || 0); if (o || n) out[w] = [o, n]; });
  return out;
}
// The 15-minute trigger (autoUpdate): the cache's counts of this window and the one before it into the property, each
// number the larger of the two. Writes only when something rose. Never throws.
function idfFlush_(){
  try {
    const now = Math.floor(Date.now() / IDF.WIN), have = idfCached_([now - 1, now]), S = idfStored_();
    let up = false;
    Object.keys(have).forEach(w => {
      const s = S[w] || [0, 0], m = [Math.max(s[0] || 0, have[w][0]), Math.max(s[1] || 0, have[w][1])];
      if (!S[w] || m[0] !== s[0] || m[1] !== s[1]) { S[w] = m; up = true; }
    });
    if (!up) return;
    Object.keys(S).map(Number).sort((a, b) => b - a).slice(IDF.KEEP).forEach(w => { delete S[w]; });
    PropertiesService.getScriptProperties().setProperty(IDF.PROP, JSON.stringify(S));
  } catch (e) {}
}
// The days counted, newest first, as [{day: 'YYYY-MM-DD' (Manila), old, new}], at most IDF.DAYS, and since: the start (ms) of
// the first window counted (null when none). The property and the cache's current windows, each number the larger.
function idfDays_(){
  const now = Math.floor(Date.now() / IDF.WIN), S = idfStored_(), cur = idfCached_([now - 1, now]), by = {};
  Object.keys(cur).forEach(w => { const s = S[w] || [0, 0]; S[w] = [Math.max(s[0] || 0, cur[w][0]), Math.max(s[1] || 0, cur[w][1])]; });
  const ws = Object.keys(S).map(Number).filter(w => w >= 0 && isFinite(w)).sort((a, b) => a - b);
  ws.forEach(w => {
    const d = new Date(w * IDF.WIN + IDF.TZ).toISOString().slice(0, 10), x = by[d] = by[d] || {day: d, old: 0, new: 0};
    x.old += Number(S[w][0]) || 0; x.new += Number(S[w][1]) || 0;
  });
  return {days: Object.keys(by).sort().reverse().slice(0, IDF.DAYS).map(d => by[d]), since: ws.length ? ws[0] * IDF.WIN : null};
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
// What the sheet keeps of a card or cmp event: [Message, Detail]. A unit id of the scheme as it is sent (core.js idParts:
// subject:rank:Key, 64 characters at most; REE-256 S2), a pair's two sorted; the subject's id and the start flag, nothing
// else. A message that reads as no unit of the scheme gives '' (events_ sets the event aside). Nothing is respelt.
function cardClean_(x){
  const u = v => { const t = String(v == null ? '' : v); return t.length <= CAP_.unit && CORE_.idParts(t) ? t : ''; };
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
// The card and comparison events the gate set aside (Events, kind 'aside', Detail {k, s}: an old-spelling message, the
// device, the time) follow the Cards rows of their device: cardsDrop_ deletes them with those, and readEvents_ hides an
// archive's. A report's aside row (Detail {rep, cell}) follows its report instead (repAsideSweep_).
function cardAside_(kind, detail){
  if (kind !== 'aside') return false;
  let d = null; try { d = JSON.parse(String(detail)); } catch (e) {}
  return !!d && d.rep == null && !!CARD_K[d.k];
}
// Deletes the Cards rows, and the card events set aside in Events, of these devices (a Set) that no answer still left in the
// Answers tab was sent from: a device
// shared with another player or an anonymous device keeps its rows, which follow the answers still there. Call it after
// the answers are deleted or their Device blanked. Returns the number of rows deleted.
function cardsDrop_(devs){
  if (!devs.size) return 0;
  const left = new Set(nameDevs_().map(r => r[1])), gone = new Set([...devs].filter(d => !left.has(d)));
  if (!gone.size) return 0;
  const ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(CARDS_TAB), ev = ss.getSheetByName('Events'); let n = 0;
  if (sh && sh.getLastRow() > 1) {
    const v = sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues();
    for (let i = v.length - 1; i >= 0; i--) if (gone.has(String(v[i][0]))) { sh.deleteRow(i + 2); n++; }
  }
  if (ev && ev.getLastRow() > 1) {  // Device, Kind, Message, Where, Page, Detail
    const v = ev.getRange(2, 2, ev.getLastRow() - 1, 6).getValues();
    for (let i = v.length - 1; i >= 0; i--) if (gone.has(String(v[i][0])) && cardAside_(v[i][1], v[i][5])) { ev.deleteRow(i + 2); n++; }
  }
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
  // A cards-seen event with no message is dropped before it counts. One whose message is no unit of the scheme (cardClean_:
  // an app shell that still holds the ids of before it; REE-256 S2) is set aside, never refused with its batch: it goes to
  // the Events tab as kind 'aside', its message as sent and {k, s} in Detail, for the admin, and the reply says how many
  // (aside); the batch's other events are logged as ever.
  L = L.filter(x => !CARD_K[x.k] || (x.msg != null && String(x.msg) !== ''));
  const aside = x => !!CARD_K[x.k] && !cardClean_(x)[0];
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
      if (aside(x)) return [new Date(x.t || Date.now()), dev, 'aside', text_(x.msg, 300), '', text_(x.pg, 80), JSON.stringify({k: x.k, s: word_(x.s, /^[a-z0-9-]*$/, 20)}), text_(x.av, 20), text_(x.ua, 40), String(x.id)];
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
    const off = L.filter(aside).length;
    [['Events', L.filter(x => (x.k !== 'pages' && !CARD_K[x.k]) || aside(x))], [PAGES_TAB, L.filter(x => x.k === 'pages')], [CARDS_TAB, L.filter(x => CARD_K[x.k] && !aside(x))]].forEach(([tab, M]) => {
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
    return off ? {ok: true, ev: true, aside: off} : {ok: true, ev: true};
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
  const hid = cards || !pages ? cardsHidden_() : new Set();  // an archive's devices: their Cards rows, and the card events set aside in Events
  const out = {ok: true, rows: all.filter(x => !(pages && arch.has(x[4])) && !(hid.has(x[2]) && (cards || cardAside_(x[3], x[7])))).reverse()};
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
// - idform: the requests per Manila day that name every switched subject (new) and those that lack one (old), the newest
//   day first, and since (ms): the first window counted (idformSeen_, idfDays_).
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
    tim: {days: INFRA.DAYS, ops: []}, backup: {saved: null, last: null}, idform: {days: [], since: null}};
  try { out.idform = idfDays_(); } catch (e) {}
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

