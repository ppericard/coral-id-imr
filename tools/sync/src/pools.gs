// Photo exposure (docs/LEARNING.md "Photo exposure"; docs/reviews/2026-11-06-photo-exposure-study.md): the
// admin's player list gives each player's photo exposure per subject, ex: {subject id: [seen, of, hit, asked, units]}
// (core.js exposureOf over that subject's rows, core.js subjRows): Seen % = seen / of, the distinct game photos they have
// been shown out of the game photos of the units they have met; Spread % = hit / asked, in time order, of the questions
// on a unit asked while it still had game colonies they had never been shown, the share that showed one. The game photos
// are each subject's units' as its games draw them (pools_). A subject whose files cannot be read gets no ex; a player
// with no answer in a subject has none for it. Computed at each list from the Answers tab: nothing is stored.
function exposure_(rows, by){
  const pools = pools_();
  CORE_.SUBJECTS.forEach(S => {
    if (!pools[S.id]) return;
    // A row logged before word_ refused ids named like Object.prototype's members (a unit
    // constructor) is left out, and a subject whose exposure fails anyway gets none: the list is served all the same.
    let E = {};
    try { E = CORE_.exposureOf(CORE_.subjRows(rows, S.id).filter(r => !protoRow_(r)).map(CORE_.idRowKept).map(r => [lc_(r[0]), new Date(r[1]).getTime() || 0, String(r[2]), String(r[3]), Number(r[4]) ? 1 : 0, String(r[5]), String(r[6])]), pools[S.id]); } catch (e) { return; }
    Object.keys(E).forEach(k => { if (by[k]) (by[k].ex = by[k].ex || {})[S.id] = E[k]; });
  });
}
// Each subject's game photos per unit, grouped by colony (core.js unitPool over the site's files its SUBJECTS pool names,
// read from GitHub main, each file once per request): {subject id: pool}, cached 6 hours per subject (pool4<id>, cut in
// parts by cacheBigPut_: the corals' about 43 KB, the fish's about 670 KB, the sea slugs' about 110 KB, over the script
// cache's 100 KB a value). A subject whose files cannot be read is left out, and not asked again for 10 minutes.
// only: true, the cached pools alone, nothing fetched (an answer's write: photoAlert_); a subject id, that subject's
// pool fetched when not cached, the others from the cache only. ups: an object given gets each
// subject's parent units, cached with its pool (unitUp_: a fish genus or species to its family; photoCheck_).
function pools_(only, ups){
  const c = CacheService.getScriptCache(), out = {}, files = {};
  const site_ = name => (name in files ? files[name] : (files[name] = mainJson_(name)));  // in either form of the unit ids (mainJson_)
  CORE_.SUBJECTS.filter(S => S.pool).forEach(S => {
    const k = 'pool4' + ckey_(S), hit = cacheBigGet_(c, k);  // pool4: with the scientific species units' parents too (unitUp_)
    if (hit) { try { const v = JSON.parse(hit); if (v && v.p) { out[S.id] = v.p; if (ups) ups[S.id] = v.u || {}; } return; } catch (e) {} }
    if (only === true || (only && only !== S.id)) return;
    let P = null, U = {};
    try { const F = S.pool.files.map(site_); P = CORE_.unitPool(S, F); if (P) U = unitUp_(F[0]); } catch (e) { P = null; }
    if (!P || !Object.keys(P).length) { try { c.put(k, 'null', 600); } catch (e) {} return; }
    out[S.id] = P;
    if (ups) ups[S.id] = U;
    try { cacheBigPut_(c, k, JSON.stringify({p: P, u: U}), 21600); } catch (e) {}
  });
  return out;
}
// A value over the script cache's 100 KB a value (Apps Script CacheService) is put in parts of CACHE_PART
// characters (at most 3 bytes each in UTF-8: under 100 KB), k + '#' + i + '@' + g, then k as '#<parts>@<g>'. g, the
// write's own generation, is new at each put: two requests writing the same key at once, or a reader between a write's
// parts and its header, never make one value of two writes' parts (REE-411, Codex on #1847): a reader takes the header's
// generation's parts or nothing. One part gone and it is read as missing (null), so the caller builds it again; a header
// without a generation (a script before) is missing too. Once the new header is in, the parts the old one named are
// removed (a reader still on them then misses). A short value is put as it is (a value never starts with '#').
const CACHE_PART = 32000;
const cacheBigKeys_ = (k, h) => { const m = /^#(\d+)@([0-9a-z]+)$/.exec(String(h || '')); return m ? Array.from({length: Number(m[1])}, (_, i) => k + '#' + i + '@' + m[2]) : []; };
function cacheBigPut_(c, k, v, ttl){
  let old = [];
  try { old = cacheBigKeys_(k, c.get(k)); } catch (e) {}
  if (v.length <= CACHE_PART) c.put(k, v, ttl);
  else {
    const parts = {}, g = Date.now().toString(36) + Math.floor(Math.random() * 1e8).toString(36);
    let n = 0;
    for (let i = 0, j = 0; i < v.length; i = j) {
      j = Math.min(v.length, i + CACHE_PART);
      if (j < v.length && /[\ud800-\udbff]/.test(v.charAt(j - 1))) j--;  // never a character cut in two
      parts[k + '#' + n++ + '@' + g] = v.slice(i, j);
    }
    c.putAll(parts, ttl);
    c.put(k, '#' + n + '@' + g, ttl);  // last: a reader never takes the parts before they are all in
  }
  if (old.length) try { c.removeAll(old); } catch (e) {}
}
function cacheBigGet_(c, k){
  const v = c.get(k);
  if (!v || v.charAt(0) !== '#') return v;
  const keys = cacheBigKeys_(k, v), got = keys.length ? c.getAll(keys) : {};
  return keys.length && keys.every(x => typeof got[x] === 'string') ? keys.map(x => got[x]).join('') : null;
}
// A subject's units above the ones its pool holds, from its first pool file: fish.json's genera (g:Chromis) and
// species (by sheet id, s:Chromis ternatensis, by id, and by unit id, s:s084: core.js treeSpUnits) to their family
// (f:Damselfishes), the unit the fish pool groups its photos under (core.js unitPool); a species by its scientific
// name (core.js spUnitId sci: sci:s084, sci:xgoniobranchussp5) to its genus, the level it hangs from (core.js LEVELS),
// which is the pool's unit for the sea slugs and the family's genus for the fish (photoCheck_ walks up); {} for a file
// without them (the corals' data.json).
function unitUp_(F){
  const up = Object.create(null);
  if (!F || !Array.isArray(F.genera)) return up;
  F.genera.forEach(g => { if (g && g.id && g.family) up[g.id] = g.family; });
  const sub = CORE_.idSubjectOf(F);  // the species units are spelt as the file's own ids are (core.js spUnitId)
  (F.species || []).forEach(x => {
    const fam = x && (x.family || up['g:' + String(x.name || '').split(' ')[0]]);
    if (!fam) return;
    if (x.id) up[x.id] = up[CORE_.spUnitId('cn', x.id, sub)] = fam;
    if (x.name) up['s:' + x.name] = fam;
    if (x.id && x.genus && up[x.genus]) up[CORE_.spUnitId('sci', x.id, sub)] = x.genus;
  });
  return up;
}
// The server-side check that an answer's photos belong to the unit shown (docs/SECURITY.md): every
// subject's game photos (pools_, the compact list the games draw from) as {at: {photo: ['subject|unit', …]},
// up: {subject id: its parent units, unitUp_}, n: how many subjects' pools it holds}; null when no pool could be read
// (then no answer is checked).
function photoIdx_(only){
  const up = Object.create(null), pools = pools_(only, up), at = Object.create(null);
  Object.keys(pools).forEach(sid => Object.keys(pools[sid]).forEach(u => pools[sid][u].forEach(c => c.forEach(f => (at[f] = at[f] || []).push(sid + '|' + u)))));
  return Object.keys(at).length ? {at, up, n: Object.keys(pools).length} : null;
}
// An answer's photos against the unit it shows: 'ok' when one of them is a game photo of that unit in that subject, or is
// named after it (a coral photo's file starts with its genus: an older app, a photo given to another genus since), or the
// answer has no photo; 'other' when none is and one at least is a game photo of another unit or subject (a fish photo
// under a coral genus); 'unknown' when no photo is in any pool (out of play now, renamed, made up). Only 'other' is
// flagged: such an answer is logged and counts for the player as any other, and only rates no photo (stats_).
// The unit is also taken as the subject renamed it (core.js renamedId: an old fish entry t01 is f:Damselfishes) and as
// the units above it (unitUp_, up to three levels: a fish genus g:Chromis or species s:Chromis ternatensis is its
// family's, whose photos the fish pool groups; a species by its scientific name, sci:s084, its genus's, and so its
// family's for the fish).
function photoCheck_(idx, sid, unit, fs){
  if (!idx || !fs.length) return 'ok';
  unit = CORE_.idKept(unit, sid);  // in the form the pools are kept in (a switched subject's: the scheme's)
  // (own: the name a photo's file starts with, the unit's as it was before the scheme: a coral photo is named after its genus)
  const S = CORE_.SUBJECTS.find(x => x.id === sid), up = own_(idx.up, sid) || {}, own = lc_(CORE_.idDown(unit)), keys = [];
  const add = x => { if (typeof x === 'string' && x && keys.indexOf(sid + '|' + x) < 0) keys.push(sid + '|' + x); };
  [unit, CORE_.renamedId(S, unit)].forEach(u => { for (let x = u, i = 0; i < 4 && typeof x === 'string' && x; i++, x = own_(up, x)) add(x); });
  let other = 0;
  for (let i = 0; i < fs.length; i++) {
    const at = own_(idx.at, fs[i]);
    if ((Array.isArray(at) && at.some(x => keys.indexOf(x) >= 0)) || lc_(fs[i].split('-')[0]) === own) return 'ok';
    if (Array.isArray(at)) other++;
  }
  return other ? 'other' : 'unknown';
}
// o's own entry k (never an inherited member: a parsed cache value has Object's prototype), else undefined.
const own_ = (o, k) => (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
// On write: a send whose answers show photos of another unit (photoCheck_ 'other', against the pools already cached:
// nothing is fetched under the script lock) is logged as it is, never refused (an old app or a photo moved since must
// lose nothing), and the first such send of each 6-hour window per sender is written to the Alerts tab under the
// sender's admin id (aid_), never a name.
function photoAlert_(name, rows){
  const idx = photoIdx_(true);
  if (!idx) return;
  const n = rows.filter(r => photoCheck_(idx, String(r[17] || CORE_.SUBJECTS[0].id), String(r[2]), String(r[6]).split(/\s+/).filter(Boolean)) === 'other').length;
  if (!n) return;
  const id = aid_(name), c = CacheService.getScriptCache(), k = 'photochk:' + id + ':' + Math.floor(Date.now() / 216e5);
  if (c.get(k)) return;
  c.put(k, '1', 21600);
  sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), safe_('photos not of the unit shown: ' + id + ' (' + n + ' of ' + rows.length + ' answers)')]);
}
// So the admin's Players page need not read every player's saved copy, one call each, on a phone: each player of the
// list gets rp: [progress %, learned, the saved copy's progress %],
// the full replay of their log as the admin showed it (core.js replayProgress over their rows since their last reset,
// with their first-launch answer, the photo memory and pooled confusions of stats_; then replayedOf with their saved
// copy, pctOf over the one 45-genus scale (scale_: the app's global %, rule L6) and learnedOf over the slate). Computed here once (rule L12): the replay record is the one the
// Replayed tab keeps (replay_), reused while the rules, the player's row count and reset are the same, made and stored
// otherwise. No rp without data.json (gen_) or for a broken saved copy: the admin then reads that player's copy itself.
function replayedAll_(users, dcol){
  const gen = gen_(), list = slate_(), stM = subjSt_(CORE_.replaySubject());  // its structure stamp ('' none)
  if (!gen || !list || !users.length || stM === null) return;
  const scale = scale_() || list;
  // The pooled stats from the snapshot (statsServed_), else stats_.
  const ss = SpreadsheetApp.getActiveSpreadsheet(), st = statsServed_() || stats_(), big = Object.create(null), mine = Object.create(null), cached = Object.create(null);  // by player, no prototype
  const dt = ss.getSheetByName(DATA_TAB);
  if (dt && dt.getLastRow() > 1) dt.getRange(2, 1, dt.getLastRow() - 1, dt.getLastColumn()).getValues().forEach(r => { big[lc_(r[0])] = r.slice(2).map(String).join(''); });
  answerRows_().forEach(r => { const k = lc_(r[0]); if (k) (mine[k] = mine[k] || []).push(r); });
  const sh = sheet_(rplTab_(CORE_.replaySubject()), RPL.HEAD);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues().forEach((r, i) => { cached[lc_(r[0])] = {at: i + 2, r: r}; });
  // The player state under rules that switch it on (stateRpl_, as rplMake_): null while its photo records cannot be read,
  // and then no replay is made or kept (rule D5: a rules version's replay runs its rules), the player's left without one.
  const sv = stateRpl_(CORE_.replaySubject());
  users.forEach(u => {
    const k = lc_(u.name);
    let data, P;
    try {
      const h = dcol[k] || '', json = big[k] !== undefined ? big[k] : h && h !== '@' + DATA_TAB ? h : '{}';
      data = JSON.parse(json || '{}');
      P = JSON.parse(dataKey_(data, 'progress') || '{}');
    } catch (e) { return; }
    if (!P || typeof P !== 'object') return;
    // (a copy saved before the subject was switched is read as the scheme's, as the replay is: core.js renameUnits)
    if (CORE_.idSwitched(CORE_.replaySubject())) P = CORE_.renameUnits(CORE_.subjectOf(CORE_.replaySubject()), P);
    // Under the structure stamp in force (the Replayed tab's cache identity, rplSince_, as replay_ keys it)
    const since = resetOf_(data), start = startOf_(data), fp = CORE_.startFp(start), sinceKey = rplSince_(since, start, stM),
      rows = onceById_((mine[k] || []).filter(r => (new Date(r[1]).getTime() || 0) > since)).map(r => rowOf_(k, r)), n = rows.length, c = cached[k];
    let rec = null;
    if (c && Number(c.r[1]) === CORE_.RV && Number(c.r[2]) === n && String(c.r[3]) === sinceKey) {
      try { rec = JSON.parse(c.r.slice(5).map(String).join('') || '{}'); } catch (e) { rec = null; }
    }
    if (!rec) {
      if (sv === null) return;
      // The player's own entry only (a player named constructor never takes the map's inherited member).
      const R = CORE_.replayProgress(rows, {gen: gen, mem: st.mem, conf: st.conf, fmt: st.fmt || {}, gd: st.gd, photos: st.photos, starts: start ? {[k]: start} : {}, state: sv || undefined}),
        rep = Object.prototype.hasOwnProperty.call(R, k) ? R[k] : null;
      rec = rep ? rep.P : {};
      const json = JSON.stringify(rec), parts = [];
      for (let i = 0; i < json.length; i += CHUNK) parts.push(safe_(json.slice(i, i + CHUNK)));
      const at = c ? c.at : sh.getLastRow() + 1, old = c ? c.r.length : 0, row = [safe_(u.name), CORE_.RV, n, fp || stM ? sinceKey : since, new Date()].concat(parts);
      while (row.length < old) row.push('');
      sh.getRange(at, 1, 1, row.length).setValues([row]);
      if (!c) cached[k] = {at: at, r: row};
    }
    const G = CORE_.replayedOf({P: rec}, P);
    u.rp = [CORE_.pctOf(G, scale), CORE_.learnedOf(G, list), CORE_.pctOf(P, scale)];
  });
}
