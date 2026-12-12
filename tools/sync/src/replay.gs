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
// new photos, choices, null, seconds, enlarged, null ... null, rank at 18, null ... null, scoring at 22, null, Id at 24];
// blank numbers are null. The seconds (at 12, as in readAnswers rows) weigh a right answer's ability steps (core.js
// rtWeight); the enlarging mark (at 13: the Enlarged cell, 1 or 0, null blank) and the rank asked (at 18: core.js
// logRank, the Rank cell, else its subject's rank as readAnswers serves it) are what the game gives the player state's
// time block (core.js scoreInputs zm, rk), so the replay reads its format cell and its mark as the game did (core.js
// logRow builds the device's own rows alike); the scoring record (at core.js LOG_SC, null without) has the replay score
// the answer with what the app scored it with (core.js scoreAnswer); the answer's id (at core.js LOG_RID) has it count
// once (core.js replayProgress, REE-351).
const numOrNull_ = x => x === '' || x == null || !isFinite(Number(x)) ? null : Number(x);
const markOrNull_ = x => (n => n === 0 || n === 1 ? n : null)(numOrNull_(x));
const rowOf_ = (who, r) => [who, new Date(r[1]).getTime() || 0, String(r[2]), String(r[3]), Number(r[4]) ? 1 : 0, String(r[5]), String(r[6]), numOrNull_(r[8]), numOrNull_(r[9]), numOrNull_(r[10]), String(r[11] || ''), null, numOrNull_(r[12]), markOrNull_(r[13]), ...new Array(18 - 14).fill(null), CORE_.logRank(r[18], CORE_.rowSubject(r)), ...new Array(CORE_.LOG_SC - 19).fill(null), CORE_.scoreRec(r[SC_COL]), ...new Array(CORE_.LOG_RID - CORE_.LOG_SC - 1).fill(null), String(r[7] || '')];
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
  // The player state (core.js stateFor): under a rules version that switches it on (core.js rvState), the served model
  // (stmNow_) with the subject's photo records (statePm_); none, and no replay, when they cannot be read then.
  const sv = stateRpl_(sid);
  if (sv === null) return null;
  const st = S.offsets ? statsServed_(sid) || stats_(undefined, sid) : {}, rep =CORE_.replayProgress(rows, Object.assign({gen: gen, mem: st.mem, conf: st.conf, fmt: st.fmt || {}, gd: st.gd, photos: st.photos, starts: start ? {[who]: start} : {}}, vars && Object.keys(vars).length ? {vars: vars} : {}, sv ? {state: sv} : {}))[who];
  return {rec: rep ? rep.P : {}};
}
// The replay's state option for subject sid under its rules in force (core.js stateFor): undefined while they do not
// switch it on (the Elo, as before), null when they do and the photo records cannot be read (no replay then; the app
// keeps its own and asks again). Every sheet replay under the state takes it (rplMake_: replay_ and the leaderboards'
// boardWarm_; the admin's list, replayedAll_). The model's units are read in the form of the rows it replays (core.js stateModelsAsk with
// idKept: the form answerRows_ brings every row to, idRowKept), the renaming an app's ?stm=1 gets in its own form, so a
// row finds its unit's node whatever form the model is generated in (today the scheme's, every subject switched: the
// same model).
function stateRpl_(sid){
  if (!CORE_.rvState(sid, rplTop_(sid))) return undefined;
  const pm = statePm_(sid);
  return pm ? CORE_.stateFor(sid, rplTop_(sid), CORE_.stateModelsAsk({[sid]: stmNow_()[sid]}, CORE_.idKept), pm) : null;
}
// The models the script serves and replays with now ({subject: model}): STATE_MODEL_, and for a subject whose rules in
// force name its refitted model, that model of STATE_REFIT_ (core.js stateServing, STATE_REFIT: the refit of REE-478,
// switched on by RVS 21, FISH_RVS 14 and SEASLUG_RVS 10). A subject whose rules name the model of STATE_MODEL_ gets that one.
function stmNow_(){ return CORE_.stateServing([STATE_MODEL_, STATE_REFIT_]); }
// A subject's photo records as the state reads them (core.js statePhotoMap: {file: [taxon, observation]}, the taxon
// down to its confirmed one, stateTaxon), from its content files on GitHub main (core.js statePmFiles: the corals'
// data.json, another subject's replayed file), cached 6 hours in parts (about 100 KB for the corals); null when one
// cannot be read. spm2: the map since only a confirmed taxon is read (REE-395, 2026-12-09), so a map cached before it is
// never read again. Under a model one of whose levels starts a photo from its descriptors (core.js statePriored), the
// subject's game file is read too, which holds a tree subject's photo records with their judged ease and tags: the
// replay then reads the descriptors the game's own question read (spm3, a key of its own: about 2.3 MB for the fish, in
// parts). No served model has such a level until a refit that carries one is switched on, so until then this reads and
// caches exactly what it did.
function statePm_(sid){
  const S = CORE_.subjectOf(sid), c = CacheService.getScriptCache(), files = CORE_.statePmFiles(S, stmNow_()[sid]), k = (files.length > 1 ? 'spm3:' : 'spm2:') + ckey_(S);
  try { const hit = cacheBigGet_(c, k); if (hit) return JSON.parse(hit); } catch (e) {}
  const pm = CORE_.statePhotoMapFor(S, stmNow_()[sid], mainJson_);
  if (!pm) return null;
  try { cacheBigPut_(c, k, JSON.stringify(pm), 21600); } catch (e) {}
  return pm;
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
// under that fingerprint (sgen6:<subject>:<fp>), so fish.json is read again only when they change, or after 6 hours.
// The cache keys carry a number (SGEN_, STREE_, SVAR_), raised whenever what is cached changes shape, so a value an
// older script cached is never read by this one (stree4: the tree with the species by their scientific names, core.js
// treeSpUnits 'sci'; the variant table is unchanged, a species unit has no exam yet). SGEN_ is raised too when a rules
// version replays every player for a change of the units' file itself (a look-alike pair the instance's layer adds to
// fish.json), so that replay reads the file it was made for, not units cached from the file before it.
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
const SGEN_ = 'sgen6:',STREE_ = 'stree4:', SVAR_ = 'svar2:';
// The cache key's subject: its id, with a mark when the sheet keeps it in the scheme's spelling (core.js idSwitched), so what
// a script cached for it in the ids of before the switch is never read after it (and the mark of a later switch moves its keys).
const ckey_ = S => S.id + (CORE_.idSwitched(S.id) ? '~s' : '');
const subjTreeOn_ = S => !!(S.score && S.replayed && typeof S.replayed.tree === 'function');
const subjVarOn_ = S => !!(S.replayed && typeof S.replayed.vars === 'function');
function subjRpl_(sid, force){
  const S = CORE_.subjectOf(sid), X = subjCur_(sid, force);
  if (!X || !(S.replayed && typeof S.replayed.gen === 'function')) return null;
  const c = CacheService.getScriptCache(), k = SGEN_ + ckey_(S) + ':' + X.fp, tk = STREE_ + ckey_(S) + ':' + X.fp, vk = SVAR_ + ckey_(S) + ':' + X.fp, hit = cacheBigGet_(c, k);
  if (hit && (!subjTreeOn_(S) || cacheBigGet_(c, tk)) && (!subjVarOn_(S) || subjVarGet_(c, vk))) { try { return JSON.parse(hit); } catch (e) {} }  // unreadable: made again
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

