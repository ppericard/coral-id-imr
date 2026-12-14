// The instance's players right (gate_), or its grant right for the rights of a group and the members of a group that
// carries rights (checked again under the script lock: usersDo_, groupDo_), and one Audit row per change, its target by
// anonymous id (never the name the request carries). The action is told as usersDo_ below picks its branch; the list,
// userData and mergePlan are reads, not audited.
function users_(p){
  const act = p.userBoard ? 'userBoard' : p.userGroup ? 'userGroup' : p.groupMake ? 'groupMake' : p.groupEdit ? 'groupEdit' : p.groupDrop ? 'groupDrop'
    : p.userStart ? 'userStart' : p.statsExclude ? 'statsExclude'
    : p.userData ? 'userData' : Array.isArray(p.anonDelete) ? 'anonDelete' : p.userArchive ? 'userArchive' : p.userDelete ? 'userDelete'
    : p.userMerge ? 'userMerge' : p.mergePlan ? 'mergePlan' : 'users';
  const rights = act === 'userGroup' || act === 'groupDrop' ? !!rightsIds_(groupState_())[String(act === 'userGroup' ? p.group || '' : p.groupDrop)]
    : act === 'groupMake' ? !!(p.groupMake && Array.isArray(p.groupMake.rights) && p.groupMake.rights.length) : act === 'groupEdit' && p.rights !== undefined;
  const who = gate_(p.token, rights ? 'grant' : 'players', act);
  if (!who) return {ok: false, error: 'token'};
  if (act === 'users') TIM_.op = 'admin users';  // the player list, timed as a whole (timEnd_)
  if (act === 'users' || act === 'userData' || act === 'mergePlan') return usersDo_(p, who);
  const id = x => auid_(String(x || '')), m = p.userMerge || {};  // an account by its audit id, read before the change
  const target = act === 'userBoard' ? id(p.userBoard) : act === 'userStart' ? id(p.userStart) : act === 'userDelete' ? id(p.userDelete)
    : act === 'userGroup' ? (Array.isArray(p.userGroup) ? '' : id(p.userGroup)) : act === 'groupEdit' || act === 'groupDrop' ? String(p[act]).slice(0, 60) : act === 'statsExclude' ? (SX_ID.test(String(p.statsExclude)) ? String(p.statsExclude) : '')
    : act === 'userArchive' ? id((p.userArchive || {}).from) : act === 'userMerge' ? id(m.from) + ' > ' + id(m.into) : '';
  const out = usersDo_(p, who);
  audit_(who.id, act, INST_SCOPE_, auditOf_(out), target);
  return out;
}
function usersDo_(p, who){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), ra = sheet_('RAs', HEAD);
  const row_ = name => { const r = find_(ra, name); return r ? {r: r, v: ra.getRange(r, 1, 1, HEAD.length).getValues()[0]} : null; };
  const removed_ = (name, h, into) => sheet_('Removed', REMOVED).appendRow([safe_(name), h, safe_(into || ''), new Date()]);
  // {userBoard: name, hide: true|false, token} hides the player from the public leaderboard (Board -1, which their own
  // syncs keep; a test account, say) or shows them again (1). Under the script lock, as progress saves: a sync between
  // the read and the write could otherwise
  // put back the Board value it read.
  if (p.userBoard) {
    const lock = lock_();
    try {
      const u = row_(String(p.userBoard)); if (!u) return {ok: false, error: 'user'};
      if (archived_(u.v)) return {ok: false, error: 'archived'};  // an archive stays off the leaderboard
      const b = p.hide ? -1 : 1;
      ra.getRange(u.r, 10).setValue(b);
      CORE_.SUBJECTS.filter(S => S.board).forEach(S => CacheService.getScriptCache().remove(boardCache_(S)));  // every subject's board
      return {ok: true, board: b};
    } finally { lock.releaseLock(); }
  }
  // {userGroup: name | [names], group, on: true|false, token} adds players to a group, or removes them (groupSet_);
  // answers how many changed and the group's members. group is any group's id (groupState_). A group that carries
  // rights takes one name a call (a list: 'input'), the grant right (else 'token'), and a live account (else 'user' or
  // 'archived'): its membership is bound to the account's code hash and audited (rightsWrite_). Under the script
  // lock, as a rename or a merge could otherwise move a name between the read and the write; every board's cache is
  // dropped (the groups' boards follow).
  if (p.userGroup) {
    const g = String(p.group || ''), list = Array.isArray(p.userGroup), names = (list ? p.userGroup : [p.userGroup]).map(String).slice(0, 2000);
    const lock = lock_();
    try {
      groupsNow_();  // groups-migration
      rightsNow_();  // rights-migration
      rolesNow_();  // roles-migration
      const gs = groupState_(), d = gs.defs.find(x => x.id === g);
      if (!d) return {ok: false, error: 'group'};
      if (!can_(who, d.rights.length ? 'grant' : 'players', INST_SCOPE_)) return {ok: false, error: 'token'};
      if (d.rights.length) {
        if (list) return {ok: false, error: 'input'};
        const u = row_(names[0]); if (!u) return {ok: false, error: 'user'};
        if (archived_(u.v)) return {ok: false, error: 'archived'};
        const name = String(u.v[0]), self = selfOf_(who, u.v);
        if (!grantAt_(who, d.rights)) return {ok: false, error: 'token'};
        // A leave that would empty a seat hands it over to heir (heirOf_), or stops (rightsWrite_: 'last').
        const heir = p.on ? null : heirOf_(p, who, 'leave ' + g + ' ' + lc_(name));
        if (heir && heir.error) return heir;
        const n = (p.on ? rightsWrite_(who.id, {join: g, name: name, h: u.v[6], self: self}) : rightsWrite_(who.id, {leave: g, name: name, self: self, heir: heir})) === 'ok' ? 1 : 0;
        boardsDrop_();
        return {ok: true, group: g, n: n, members: groupState_().rows.filter(r => r[0] === g).length};
      }
      if (!list && !row_(names[0])) return {ok: false, error: 'user'};
      const n = groupSet_(ra, names, g, !!p.on);
      boardsDrop_();
      return {ok: true, group: g, n: n, members: groupState_().rows.filter(r => r[0] === g).length};
    } finally { lock.releaseLock(); }
  }
  // The groups themselves (groupDo_): make, rename or set, give or take rights, delete an empty one.
  if (p.groupMake || p.groupEdit || p.groupDrop) {
    const lock = lock_();
    try {
      groupsNow_();  // groups-migration
      rightsNow_();  // rights-migration
      rolesNow_();  // roles-migration
      return groupDo_(p, who);
    } finally { lock.releaseLock(); }
  }
  // {mergePlan: {from, into}, token} → {ok, join, drop, admin} (mergePlan_): what a merge of from into into would change
  // to the groups and the rights, for the warning before it. A read: nothing written. Errors: user, archived.
  if (p.mergePlan) {
    const m = p.mergePlan || {}, a = row_(String(m.from || '')), b = row_(String(m.into || ''));
    if (!a || !b || a.r === b.r) return {ok: false, error: 'user'};
    if (archived_(a.v) || archived_(b.v)) return {ok: false, error: 'archived'};
    return Object.assign({ok: true}, mergePlan_(String(a.v[0]), String(b.v[0])));
  }
  // {userStart: name,
  // s: subject id, c: answer, token} changes the player's answer to the subject's first-launch question (core.js
  // startAdminSet: a choice event appended, via 'admin', every earlier one kept), under the script lock as a progress save,
  // and writes the copy with the revision bumped: a device that read the copy before is answered 'stale' at its next save,
  // reads this one again and merges it (core.js startUnion: the latest answer wins), so no device's copy brings the former
  // answer back. Answers {ok, rev, start: the new record}; error 'input' (an unknown subject or answer), 'user',
  // 'archived', 'none' (no answer saved for that subject: the player is asked on their device).
  if (p.userStart) {
    const sid = String(p.s || ''), c = String(p.c || '');
    if (!CORE_.SUBJECTS.some(S => S.id === sid && S.start) || !CORE_.CHOICE.opts.some(o => o[0] === c)) return {ok: false, error: 'input'};
    const lock = lock_();
    try {
      const u = row_(String(p.userStart)); if (!u) return {ok: false, error: 'user'};
      if (archived_(u.v)) return {ok: false, error: 'archived'};  // an archive is read-only
      const name = String(u.v[0]), cur = readData_(name, String(u.v[7] || ''));
      let data = {}; try { data = JSON.parse(cur.json || '{}') || {}; } catch (e) {}
      const out = CORE_.startAdminSet(data, sid, c, Date.now());
      if (!out) return {ok: false, error: 'none'};
      const json = JSON.stringify(out.data);
      writeData_(name, json, cur.rev + 1);
      ra.getRange(u.r, 8).setValue(json.length < CHUNK ? json : '@' + DATA_TAB);
      return {ok: true, rev: cur.rev + 1, start: out.start};
    } finally { lock.releaseLock(); }
  }
  // {statsExclude: admin id, on: true|false, token} leaves a player or a device not signed in out of the
  // statistics, or counts them again (sxPut_); the photo stats are recomputed and the Analyses report refitted
  // (rosterChanged_). Answers {ok, excluded: every id left out}.
  if (p.statsExclude) {
    const id = String(p.statsExclude);
    if (!SX_ID.test(id)) return {ok: false, error: 'input'};
    const lock = lock_();
    try {
      if (sxPut_(id, !!p.on)) rosterChanged_();
      return {ok: true, excluded: [...sxSet_()]};
    } finally { lock.releaseLock(); }
  }
  if (p.userData) {
    const u = row_(String(p.userData)); if (!u) return {ok: false, error: 'user'};
    const d = readData_(String(u.v[0]), String(u.v[7] || '')), data = JSON.parse(d.json);
    if (data && typeof data === 'object') delete data._acct;  // the generation stays the sheet's (userMerge keeps into's)
    return {ok: true, rev: d.rev, data: data};
  }
  // {anonDelete: [anonymous ids], token} deletes every answer of those ids among the rows without a name (devices that
  // never signed in, accounts deleted with their answers kept): test runs and junk. Never a named player's answers.
  if (Array.isArray(p.anonDelete)) {
    const ids = new Set(p.anonDelete.map(String).slice(0, 500)), salt = anonSalt_();
    const lock = lock_();
    try {
      const sh = ss.getSheetByName('Answers'); if (!sh || sh.getLastRow() < 2) return {ok: true, answers: 0};
      const v = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(), hit = {}, nd = nameDevs_(), devs = new Set();
      let n = 0;
      for (let i = v.length - 1; i >= 0; i--) {
        const w = String(v[i][0]);
        if (!/^~(anon|deleted) /.test(w)) continue;
        if (!(w in hit)) hit[w] = ids.has(aid_(w, salt));
        if (hit[w]) { if (nd[i] && nd[i][1]) devs.add(nd[i][1]); sh.deleteRow(i + 2); n++; }
      }
      cardsDrop_(devs);  // their devices' cards seen and comparisons opened too, unless a player's answers come from the device
      Object.keys(hit).forEach(w => hit[w] && rplDrop_(w));  // their full replay records too (every subject's)
      // Their page summaries too (ids are the admin's, as the Pages tab keeps them); never a named player's.
      const named = new Set(ss.getSheetByName('RAs') && ra.getLastRow() > 1 ? ra.getRange(2, 1, ra.getLastRow() - 1, 1).getValues().map(r => aid_(String(r[0]), salt)) : []);
      pagesDrop_(new Set([...ids].filter(x => !named.has(x))));
      [...ids].filter(x => SX_ID.test(x) && !named.has(x)).forEach(x => sxPut_(x, false));  // no row left for ids with no answer
      statsSubjects_().forEach(sid => { try { CacheService.getScriptCache().remove(statsKey17_(sid)); } catch (e) {} });  // every subject's
      if (n) statsDirty_(true);  // the pooled stats' snapshot without them, rebuilt
      return {ok: true, answers: n};
    } finally { lock.releaseLock(); }
  }
  if (p.userDelete || p.userMerge || p.userArchive) {
    const lock = lock_();
    try {
      groupsNow_();  // groups-migration
      rightsNow_();  // rights-migration: the account's roles are its groups' before it changes
      rolesNow_();  // roles-migration: its groups' rights are their roles' before it changes
      // {userArchive: {from, into}, token} → the player's record moves to an archive name (to keep an account played
      // under old rules apart and start over under the name): RAs row, saved progress, By genus, answers and reports,
      // marked Board -2 (ARCHIVED). An archive is kept, never used in normal operation (liveRows_). The code hash is tied
      // to the name (hash_), so the app no longer opens it. The old name is not marked removed: a new sign-in may start a
      // new account there; a device still signed in with it is told the record was archived (sync.js).
      if (p.userArchive) {
        // The archive name is a new name (REE-35): NFC and cut whole (core.js nameClean), never with an invisible
        // character (reserved, why invisible) nor looking like a taken name (exists, why lookalike: nameIssue_).
        const m = p.userArchive || {}, a = row_(String(m.from || '')), into = CORE_.nameClean(m.into || '');
        if (!a || !into) return {ok: false, error: 'user'};
        if (CORE_.reservedName(into)) return {ok: false, error: 'reserved'};  // no archive under a reserved name either
        if (CORE_.nameHidden(into)) return {ok: false, error: 'reserved', why: 'invisible'};
        if (archived_(a.v)) return {ok: false, error: 'archived'};
        if (row_(into)) return {ok: false, error: 'exists'};
        if (nameIssue_(ra, into)) return {ok: false, error: 'exists', why: 'lookalike'};
        // A handover's confirmation names all the archive does: the account and its archive name.
        const from = String(a.v[0]), heir = heirOf_(p, who, 'archive ' + acctKey_(a.v) + ' into ' + lc_(into));
        if (heir && heir.error) return heir;
        rightsGone_(from, who.id, {heir: heir});  // an archive holds no right and is in no group (rule D7): the name is free again at once, so a right kept by name would pass to whoever takes it
        adminDrop_(a.v[6]);  // an archive is no longer the admin's account
        ra.getRange(a.r, 1).setValue(safe_(into));
        ra.getRange(a.r, 10).setValue(ARCHIVED);
        relabel_(DATA_TAB, 1, from, into);
        relabel_('By genus', 1, from, into);
        const answers = relabel_('Answers', 1, from, into), reports = relabel_('Reports', 2, from, into);
        pagesMove_(from, into);
        // Names merged into it before point to the archive too (Removed's Into): a device still signed in with one of
        // them must not log into the new account under the old name.
        relabel_('Removed', 3, from, into);
        redact_(from, into);  // its name in the log tabs follows it, so deleting the archive leaves none
        sxMove_(from, into);  // its answers stay out of the statistics if they were
        rplDrop_(from);  // the replays (every subject's) are made again under the new name when asked
        levelDrop_(from);  // the name is free again: it leaves the Level board's list of who is listed
        rosterChanged_();  // the caches and the Analyses report
        return {ok: true, answers: answers, reports: reports};
      }
      if (p.userDelete) {
        const u = row_(String(p.userDelete)); if (!u) return {ok: false, error: 'user'};
        // A handover's confirmation names all the delete does: the account and whether its answers go too.
        const name = String(u.v[0]), heir = heirOf_(p, who, 'delete ' + acctKey_(u.v) + (p.answers ? ' answers' : ''));
        if (heir && heir.error) return heir;
        const out = deleteAccount_(name, !!p.answers, who.id, {heir: heir});
        removed_(name, u.v[6], '');
        return out;
      }
      const m = p.userMerge || {}, a = row_(String(m.from || '')), b = row_(String(m.into || ''));
      if (!a || !b || a.r === b.r || !m.data || typeof m.data !== 'object') return {ok: false, error: 'user'};
      m.data = CORE_.idCopy(m.data, CORE_.idKept);  // the copy's units in the form the sheet keeps
      if (archived_(a.v) || archived_(b.v)) return {ok: false, error: 'archived'};  // an archive is never merged
      const from = String(a.v[0]), into = String(b.v[0]), cur = readData_(into, String(b.v[7] || ''));
      if (typeof m.at === 'number' && m.at !== cur.rev) return {ok: false, error: 'stale', rev: cur.rev};
      // Its rights go first, never to into (rule D7; a right is given, not merged): its groups with rights, and the
      // admin list; a row that cannot be written stops the merge before anything else changes. The merged name's groups
      // without rights join the kept name's (each once); the kept name keeps its own too.
      // A handover's confirmation names all the merge does: both accounts (Codex on #1662: another kept account previewed).
      const plan = mergePlan_(from, into), heir = heirOf_(p, who, 'merge ' + acctKey_(a.v) + ' into ' + acctKey_(b.v));
      if (heir && heir.error) return heir;
      rightsWrite_(who.id, {removed: from, heir: heir});
      plan.join.forEach(g => groupSet_(ra, [into], g, true));
      groupsLeave_(from);  // only once the kept name joined them, so a retry after a failure finds them
      adminDrop_(a.v[6]);  // the merged-away account is no longer the admin's (the kept one becomes it at the admin's next read)
      // The merged progress is no replay of both logs (core.js mergeUsers drops it too): no rules version, so the
      // account's devices ask for the replay of the whole merged history (replay_).
      delete m.data['reefid-sync-coral-rv'];
      delete m.data['imr-coral-rv'];  // rename-app: keep (its name before the rename to IMR Reef ID, v33)
      CORE_.SUBJECTS.forEach(S => delete m.data[CORE_.subjKey(S.id, 'rv')]);  // every subject's (fish's too: its own rules versions)
      let curData = {}; try { curData = JSON.parse(cur.json || '{}') || {}; } catch (e) {}
      if (curData._acct) m.data._acct = curData._acct; else delete m.data._acct;  // the kept account's generation
      const json = JSON.stringify(m.data);
      writeData_(into, json, cur.rev + 1);
      ra.getRange(b.r, 2).setValue(new Date()); ra.getRange(b.r, 8).setValue(json.length < CHUNK ? json : '@' + DATA_TAB);
      const answers = relabel_('Answers', 1, from, into), reports = relabel_('Reports', 2, from, into);
      pagesMove_(from, into);
      sxMove_(from, '');  // the kept name's choice holds for the answers it takes
      ['RAs', DATA_TAB, 'By genus'].concat(rplTabs_()).forEach(t => dropRows_(t, from));  // every subject's replay
      redact_(from, into);  // its name in the log tabs becomes the name it joined
      relabel_('Removed', 3, from, into);  // names merged into from earlier now point to into
      removed_(from, a.v[6], into);
      levelDrop_(from, into);  // neither name keeps its place on the Level board: the merged account is judged again by D alone
      rosterChanged_();
      return {ok: true, rev: cur.rev + 1, answers: answers, reports: reports, join: plan.join, drop: plan.drop, admin: plan.admin};
    } finally { lock.releaseLock(); }
  }
  // The list, with each player's numbers from the Answers and Reports tabs.
  // id: the player's anonymous id, the one ?answers=1 and ?stats=1 use, so the admin's player list can join the two.
  // Archives apart, archived: [{name, id, time (the record's last save), answers, reports}], read-only in the admin.
  // Every map by player has no prototype (a player named constructor or __proto__ is a player like any other).
  const out = {ok: true, users: [], removed: [], archived: []}, by = Object.create(null), dcol = Object.create(null), salt = anonSalt_(), arch = Object.create(null), hh = Object.create(null);
  liveRows_(false).forEach(r => { const a = {name: String(r[0]), id: aid_(String(r[0]), salt), time: new Date(r[1]).getTime() || 0, answers: 0, reports: 0}; out.archived.push(a); arch[lc_(a.name)] = a; });
  liveRows_().forEach(r => {
    const u = {name: String(r[0]), id: aid_(String(r[0]), salt), updated: new Date(r[1]).getTime() || 0, learned: Number(r[2]) || 0, seen: Number(r[3]) || 0, total: Number(r[4]) || 0,
      review: String(r[5] || ''), board: r[9] === '' ? 1 : Number(r[9]), answers: 0, right: 0, first: 0, last: 0, days: 0, modes: {}, recent: [0, 0], mix: [], reports: 0, size: String(r[7] || '').length};
    out.users.push(u); by[lc_(u.name)] = u; dcol[lc_(u.name)] = String(r[7] || ''); hh[lc_(u.name)] = String(r[6]);
  });
  // The replayed subject's answers (the corals'): its mix-ups name its genera. The tab is read once a request
  // (answerLog_), the read the players' replays below take too (replayedAll_: answerRows_).
  const days = Object.create(null), mixes = Object.create(null), last50 = Object.create(null), all = answerLog_();
  all.filter(replayed_).forEach(r => {
    const u = by[lc_(r[0])]; if (!u) { const a = arch[lc_(r[0])]; if (a) a.answers++; return; }
    const t = new Date(r[1]).getTime() || 0, ok = Number(r[4]) ? 1 : 0, mode = CORE_.modeFlags(r[5]).game || '?', k = lc_(u.name);
    u.answers++; u.right += ok; if (t && (!u.first || t < u.first)) u.first = t; if (t > u.last) u.last = t;
    (days[k] = days[k] || {})[Utilities.formatDate ? Utilities.formatDate(new Date(t), 'GMT+8', 'yyyy-MM-dd') : new Date(t + 8 * 36e5).toISOString().slice(0, 10)] = 1;
    const md = u.modes[mode] = u.modes[mode] || [0, 0]; md[0]++; md[1] += ok;
    (last50[k] = last50[k] || []).push([t, ok]);
    if (!ok && r[3] && r[3] !== r[2]) { const x = (mixes[k] = mixes[k] || {}), key = r[2] + '|' + r[3]; x[key] = (x[key] || 0) + 1; }
  });
  Object.keys(by).forEach(k => { const u = by[k];
    u.days = Object.keys(days[k] || {}).length;
    const L = (last50[k] || []).sort((a, b) => a[0] - b[0]).slice(-50); u.recent = [L.length, L.reduce((t, x) => t + x[1], 0)];
    u.mix = Object.keys(mixes[k] || {}).map(x => x.split('|').concat([mixes[k][x]])).sort((a, b) => b[2] - a[2]).slice(0, 5); });
  // Each player's photo exposure in every subject with game photos (exposure_): ex {subject id: [seen, of, hit, asked, units]}.
  exposure_(all, by);
  const rp = ss.getSheetByName('Reports');
  if (rp && rp.getLastRow() > 1) rp.getRange(2, 2, rp.getLastRow() - 1, 1).getValues().forEach(r => { const u = by[lc_(r[0])] || arch[lc_(r[0])]; if (u) u.reports++; });
  const rm = ss.getSheetByName('Removed');
  if (rm && rm.getLastRow() > 1) out.removed = rm.getRange(2, 1, rm.getLastRow() - 1, 4).getValues().filter(r => r[0]).map(r => ({name: String(r[0]), into: String(r[2] || ''), time: new Date(r[3]).getTime() || 0})).reverse();
  // The subjects in beta each player's groups open; gids, the ids of their groups, and every group's settings
  // (groupDefs: [{id, n, board, beta, at, rights}], in the order they were made); roff, the ids of their groups with
  // rights whose membership's code hash is not the account's (rights off until they are added again; never the hash).
  const gs = groupState_(), gm = groupMap_(gs), R = rightsIds_(gs), off = Object.create(null);
  gs.rows.forEach(r => { const k = lc_(r[1]); if (R[r[0]] && r[2] !== hh[k]) (off[k] = off[k] || []).push(r[0]); });
  out.users.forEach(u => { const k = lc_(u.name), g = gm[k]; u.groups = g ? g.groups : []; u.gids = g ? g.gids : []; u.roff = off[k] || []; });
  out.groupDefs = gs.defs;
  replayedAll_(out.users, dcol);
  out.excluded = [...sxSet_()];  // the ids left out of the statistics
  return out;
}
