// Player groups (docs/ARCHITECTURE.md "Player groups"; docs/decisions/2026-11-18-no-apart-groups.md): a player is in any
// number of groups; the staff are a group, not a role. A group has an id, a name, two settings and its rights: board (it
// has its own leaderboard), beta ('' or the subject it opens: core.js SUBJECTS open: 'group', subjGroup) and rights (the
// instance's rights its members hold: those of the roles assigned to it, roles.gs; RIGHTS, can_). Every setting and
// right only adds: a player in several groups has each of their boards, betas and rights. The general board shows
// everyone, a group's board its members. Two tabs: Group settings, one row a group (Group: its id, Name, Board, Apart:
// unused, written 0, Beta, Added, Rights: "right@scope" entries, comma separated, read by nothing once the roles
// migration ran), and Groups, one row a membership (Group: the group's id, Name: the player's, Added, Code
// hash: the account's when it joined a group that carries rights, blank for the others). Ids: 'g:' and 8 random
// characters; a group the migrations made keeps the Group cell its rows had (a subject's id, 'cohort:<name>', 'staff')
// or 'r:' and its role, so the migrations only add rows (groups-migration, rights-migration below). The app learns its
// player's groups from the load and save replies (groups: the subjects in beta they open; gids: their groups' ids); the
// admin's player list carries each player's and every group (groupDefs).
// A group's rights and the members of a group that carries rights change only with the grant right (users_, usersDo_,
// groupDo_), one player a call, each change audited; a group's first right only while it has no member (their
// memberships hold no code hash); a player's own act never joins one.
const GROUPS = {TAB: 'Groups', HEAD: ['Group', 'Name', 'Added', 'Code hash']};
const GDEF = {TAB: 'Group settings', HEAD: ['Group', 'Name', 'Board', 'Apart', 'Beta', 'Added', 'Rights']}, GNAME_MAX = 40;
const groupIds_ = () => CORE_.SUBJECTS.filter(CORE_.subjGroup).map(S => S.id);  // the subjects that open to a group
// A tab whose header has columns added since it was made: sheet_ writes the header of an empty tab only, so the cells
// that are missing are written here, the grid widened first when it is narrower.
function headUp_(sh, head){
  if (sh.getMaxColumns && sh.getMaxColumns() < head.length) sh.insertColumnsAfter(sh.getMaxColumns(), head.length - sh.getMaxColumns());
  if (String(sh.getRange(1, head.length).getValue()) !== head[head.length - 1]) sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  return sh;
}
const groupsTab_ = () => headUp_(sheet_(GROUPS.TAB, GROUPS.HEAD), GROUPS.HEAD);
const gdefTab_ = () => headUp_(sheet_(GDEF.TAB, GDEF.HEAD), GDEF.HEAD);
function groupRows_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GROUPS.TAB);
  return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, GROUPS.HEAD.length).getValues() : [];
}
function gdefRows_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GDEF.TAB);
  return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, GDEF.HEAD.length).getValues() : [];
}
// A group as its row holds it. Its rights, until the roles migration ran, are the entries of its Rights cell that
// rightsOf_ takes, each at its own scope only; a cell with any other entry, or mixing scopes (written by hand), is a
// line in the Deploy log, and those entries give nothing. quiet: the migration ran, the cell is read by nothing.
function gdefOf_(r, quiet){
  const rights = rightsOf_(r[6]), bad = rightsBad_(r[6]);
  if (!quiet && (bad.length || groupScope_(rights) === null)) roleLog_('group ' + String(r[0]).slice(0, 40) + ': its Rights cell holds ' + (bad.length ? 'entries that give nothing (' + bad.join(', ').slice(0, 200) + ')' : 'more than one scope'));
  return {id: String(r[0]), n: String(r[1]), board: Number(r[2]) ? 1 : 0, beta: String(r[4] || ''), at: new Date(r[5]).getTime() || 0, rights: rights};  // r[3]: Apart, unused
}
// Writes a group's settings at row r of the Group settings tab, its Name cell plain text first, so a name such as
// "November 2026" or "TRUE" stays the text typed, never a date or a boolean. Never its Rights cell: rightsWrite_ alone
// writes it.
function gdefPut_(sh, r, d){
  sh.getRange(r, 2).setNumberFormat('@');
  sh.getRange(r, 1, 1, GDEF.HEAD.length - 1).setValues([[safe_(d.id), safe_(d.n), d.board, 0, d.beta, new Date(d.at || Date.now())]]);  // Apart: unused, 0
}
// A group's name as typed, its spaces folded ('' for one that cannot be: empty, too long, a control character).
const gname_ = n => { const s = String(n == null ? '' : n).replace(/\s+/g, ' ').trim(); return s && s.length <= GNAME_MAX && !/[\u0000-\u001f\u007f]/.test(s) ? s : ''; };
// Every group and membership, read once: {defs: [{id, n, board, beta, at, rights}] in the tab's order, rows: [[group id,
// player name, code hash]] of the groups that exist}. Until a one-shot migration ran, the groups as it will make them
// from the data before (groupsBefore_, rightsBefore_), so a reader gives the same answer in the minutes between the
// install and the migration. Never writes: can_ reads it outside the script lock.
// Each group's rights are those its roles give it (rolesOn_), and rs holds the roles and assignments (roles.gs).
function groupState_(){
  const g0 = groupsMigrated_() ? groupsRead_() : groupsBefore_();  // groups-migration: groupsRead_() alone once it goes
  const gs = rightsMigrated_() ? g0 : rightsBefore_(g0);  // rights-migration: g0 alone once it goes
  return rolesOn_(gs, roleState_(gs));
}
// The groups and memberships as their tabs hold them, each group's rights its Rights cell (the roles migration's input;
// once it ran, rolesOn_ replaces them and the cell is read by nothing).
function groupsRead_(){
  const quiet = rolesMigrated_(), defs = gdefRows_().filter(r => r[0] !== '').map(r => gdefOf_(r, quiet)), ids = Object.create(null);  // roles-migration: no Rights cell once it goes
  defs.forEach(d => (ids[d.id] = 1));
  return {defs: defs, rows: groupRows_().filter(r => ids[String(r[0])] && lc_(r[1])).map(r => [String(r[0]), String(r[1]), hcell_(r[3])])};
}
// The ids of the groups that carry rights: those that hold a role (no prototype; an assignment read always gives a
// right: rolesRead_).
const rightsIds_ = gs => { const R = Object.create(null); gs.defs.forEach(d => { if (d.rights.length) R[d.id] = 1; }); return R; };
// id -> the lower-case names of its members (no prototype: a player named constructor is a member like any other).
function groupMembers_(gs){
  const m = Object.create(null);
  gs.rows.forEach(r => { (m[r[0]] = m[r[0]] || Object.create(null))[lc_(r[1])] = 1; });
  return m;
}
// name (lower case) -> {gids: the ids of its groups, groups: the subjects in beta its groups open}, each once. No
// prototype (reserved names).
function groupMap_(gs){
  gs = gs || groupState_();
  const ok = groupIds_(), beta = Object.create(null), m = Object.create(null);
  gs.defs.forEach(d => (beta[d.id] = d.beta));
  gs.rows.forEach(r => {
    const k = lc_(r[1]), e = m[k] = m[k] || {gids: [], groups: []}, b = beta[r[0]];
    if (e.gids.indexOf(r[0]) < 0) e.gids.push(r[0]);
    if (b && ok.indexOf(b) >= 0 && e.groups.indexOf(b) < 0) e.groups.push(b);
  });
  return m;
}
const groupsOf_ = name => groupMap_()[lc_(name)] || {gids: [], groups: []};
// The leaderboards (board_) of one ranking: rows, the general board, everyone; groups,
// [{id, n, rows}] for every group with a board, the newest first, its members. Each keeps the ranking's order.
function groupBoards_(all, top){
  const gs = groupState_(), mem = groupMembers_(gs);
  const defs = gs.defs.map((d, i) => [d, i]).filter(x => x[0].board).sort((a, b) => b[0].at - a[0].at || b[1] - a[1]).map(x => x[0]);
  return {rows: top(all),
    groups: defs.map(d => ({id: d.id, n: d.n, rows: top(all.filter(x => !!(mem[d.id] && mem[d.id][lc_(x[0])])))}))};
}
// Every subject's board cache dropped (a membership or a group's setting changed who is on which board).
const boardsDrop_ = () => CORE_.SUBJECTS.filter(S => S.board).forEach(S => { try { CacheService.getScriptCache().remove(boardCache_(S)); } catch (e) {} });
// Adds (on) or removes players of a group that holds no role: existing players only (RAs tab), each once. Returns how
// many changed. A group that holds a role changes through rightsWrite_ only (this throws). Under the script lock (the
// caller holds it).
function groupSet_(ra, names, g, on){
  if (rightsIds_(groupState_())[g]) throw new Error('groupSet_ ' + g + ': a group that holds a role');
  const sh = groupsTab_(), rows = groupRows_(), has = k => rows.some(r => String(r[0]) === g && lc_(r[1]) === k);
  let n = 0;
  if (on) {
    const add = [], seen = Object.create(null);  // live players only, never an archive
    names.forEach(x => { const r = find_(ra, x), k = lc_(x); if (!r || seen[k] || has(k) || archived_(ra.getRange(r, 1, 1, HEAD.length).getValues()[0])) return;  seen[k] = 1; add.push([g, safe_(String(ra.getRange(r, 1).getValue())), new Date(), '']); });
    if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, GROUPS.HEAD.length).setValues(add);
    return add.length;
  }
  const out = Object.create(null); names.forEach(x => (out[lc_(x)] = 1));
  for (let i = rows.length - 1; i >= 0; i--) if (String(rows[i][0]) === g && out[lc_(rows[i][1])]) { sh.deleteRow(i + 2); n++; }
  return n;
}
// The admin's changes to the groups themselves, under the script lock (users_, audited): {groupMake: {n, board, beta,
// rights}} makes a group (its name unique, case aside); {groupEdit: id, n, board, beta, rights} renames it or changes a
// setting or its rights (a field left out stays; apart is ignored); {groupDrop: id} deletes it, only when nobody is in
// it. beta: '' or a subject that opens to a group (or the value it holds); rights: the whole list, ["right@scope"]
// (rightParse_: RIGHTS at the instance, RIGHTS_SUBJ at one of its subjects), all at one scope: the instance, or a list
// of subjects, each right at each of them (groupScope_). A group's rights are its roles' (roles.gs): until the Roles
// page (decision 8's step 4), the rights sent make, edit or take the group's own role, the one only it holds, and its
// assignment (Q4 of the REE-31 comment of 2026-12-04; rightsWrite_ group); any other change of them answers 'moved' (a
// group holding the fixed Manager, a role it shares, several roles: the roles' requests change them). A name or a
// setting asks the players right; the rights, and the delete of a group that holds a role, the grant right at each scope
// they change (who: the caller, checked here under the lock). The rights are written by rightsWrite_ with their Audit
// rows in one write: rows that cannot be written answer an error, nothing saved. Giving the grant right is an edit of
// its own, confirmed (confirm). Answers {ok, group: its settings} ({ok, group: id} for a delete); errors 'token' (a
// right the caller lacks), 'input' (an entry rightParse_ refuses), 'scope' (rights at more than one scope), 'separate'
// (the grant right given with anything else, or to a group being made), 'confirm' (its confirmation, and members: how
// many would hold it), 'last' and 'heir' (rightsWrite_'s guard), 'moved', 'name' (empty, over 40 characters, a control
// character), 'exists' (another group's name), 'beta', 'group' (no such group), 'members' (a delete while it has
// members, or a first right given to a group that has members: make a new group, then add them one by one; Q6).
function groupDo_(p, who){
  const gs = groupState_(), sh = gdefTab_(), id = String(p.groupMake ? '' : p.groupEdit || p.groupDrop || '');
  const at = id ? gs.defs.map(d => d.id).indexOf(id) : -1, cur = at >= 0 ? gs.defs[at] : null, o = p.groupMake && typeof p.groupMake === 'object' ? p.groupMake : p;
  if (!p.groupMake && !cur) return {ok: false, error: 'group'};
  const row = () => gdefRows_().map(r => String(r[0])).indexOf(id) + 2;  // its row in the tab (the defs are its rows in order)
  const members = cur ? gs.rows.filter(r => r[0] === id) : [];
  // The grant right at the scope of each entry of L (the instance's grant reaches its subjects).
  const grantOk = L => L.every(e => can_(who, 'grant', e.split('@')[1]));
  // Its rights through rightsWrite_ (its own role: Q4); 'moved' answered as any refusal (users_ audits it).
  const write = op => { try { rightsWrite_(who.id, op); return null; } catch (e) { if (e.answer && e.answer.error === 'moved') return e.answer; throw e; } };
  if (p.groupDrop) {
    // A group that holds a role loses its roles first, audited, then goes.
    const held = cur.rights;
    if (!can_(who, held.length ? 'grant' : 'players', INST_SCOPE_) || !grantOk(held)) return {ok: false, error: 'token'};
    if (members.length) return {ok: false, error: 'members'};
    if (held.length) rightsWrite_(who.id, {group: id, to: []});
    sh.deleteRow(row());
    boardsDrop_();
    return {ok: true, group: id};
  }
  const rights = o.rights === undefined ? (cur ? cur.rights : []) : rightsIn_(o.rights);
  if (!rights) return {ok: false, error: 'input'};
  if (o.rights !== undefined && groupScope_(rights) === null) return {ok: false, error: 'scope'};
  const was = cur ? cur.rights : [];
  const plus = rights.filter(e => was.indexOf(e) < 0), minus = was.filter(e => rights.indexOf(e) < 0);
  const set = !cur || ['n', 'board', 'beta'].some(k => o[k] !== undefined);
  if (set && !can_(who, 'players', INST_SCOPE_) || (plus.length || minus.length) && !(can_(who, 'grant', INST_SCOPE_) && grantOk(plus.concat(minus)))) return {ok: false, error: 'token'};
  if (!was.length && rights.length && members.length) return {ok: false, error: 'members'};
  // The grant right is given to a group only through a confirmed request of its own (decision 3 of
  // docs/decisions/2026-11-26-roles-groups-assignments.md): to an existing group by an edit that changes nothing else
  // (its members hold it at once); to a new group, which has no member yet, with its making. The confirmation is bound
  // to this change and the state previewed (confirmOk_: answered 'confirm' with it and the number of members who would
  // hold it, to be sent again with it).
  if (plus.some(e => e.split('@')[0] === 'grant')) {
    if (cur && (plus.length !== 1 || minus.length || ['n', 'board', 'beta'].some(k => o[k] !== undefined))) return {ok: false, error: 'separate'};
    const tok = confirmOk_(p.confirm, who, 'grant ' + (cur ? cur.id : 'new ' + lc_(o.n)) + ' ' + rights.join(','));
    if (tok) return {ok: false, error: 'confirm', confirm: tok, members: members.length};
  }
  // A change of rights that would empty a seat hands it over to heir (heirOf_), or stops (rightsWrite_: 'last').
  const heir = cur && o.rights !== undefined ? heirOf_(p, who, 'rights ' + cur.id + ' ' + rights.join(',')) : null;
  if (heir && heir.error) return heir;
  const n = o.n === undefined && cur ? cur.n : gname_(o.n);
  if (!n) return {ok: false, error: 'name'};
  if (o.n !== undefined && gs.defs.some(d => d !== cur && lc_(d.n) === lc_(n))) return {ok: false, error: 'exists'};  // a setting changed alone never asks
  const beta = o.beta === undefined ? (cur ? cur.beta : '') : String(o.beta || '');
  if (beta && groupIds_().indexOf(beta) < 0 && !(cur && cur.beta === beta)) return {ok: false, error: 'beta'};
  const flag = (k, d) => (o[k] === undefined ? d : o[k] ? 1 : 0);
  const d = {id: cur ? cur.id : 'g:' + Utilities.getUuid().replace(/-/g, '').slice(0, 8), n: n, board: flag('board', cur ? cur.board : 0), beta: beta, at: cur ? cur.at : Date.now(), rights: rights};
  // The rights, written and audited by rightsWrite_ in one write: an existing group's first, so a change the guard
  // stops (or moved) changes no setting either; a new group's once its row exists.
  if (cur && o.rights !== undefined) { const m = write({group: d.id, to: rights, heir: heir}); if (m) return m; }
  gdefPut_(sh, cur ? row() : sh.getLastRow() + 1, d);
  boardsDrop_();
  if (!cur && o.rights !== undefined && rights.length) {
    try { rightsWrite_(who.id, {group: d.id, to: rights}); }
    catch (e) {
      // Its rights not written (rightsWrite_ took them back): the new group goes too, so nothing changed and the same
      // request makes it (its name is free again).
      try {
        const v = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues() : [];
        for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === d.id) { sh.deleteRow(i + 2); break; }
        boardsDrop_();
      } catch (x) { roleLog_('group ' + d.id + ' not taken back after its rights failed: ' + errText_(x)); }
      throw e;
    }
  }
  return {ok: true, group: d};
}
// groups-migration: begin
// The groups the data held before the group model, made groups once (ONCE_ groups; rule W3), nothing lost. Each
// distinct Group cell of the Groups tab is a group whose id is that cell
// (its rows stay as they are, the date of its first row its Added): a subject's id is that subject's beta group ("<subject
// name> beta", beta: that subject, as it opened it), 'cohort:<name>' a cohort (named <name>, with a board), any other cell
// a group named by it. The staff (the accounts holding the trainer role in the instance under the code hash the
// grant was given to) are the group 'staff', "Staff", with a board, as their board was (none when nobody holds the
// role); their role stays theirs.
// groupsBefore_ reads them without writing (groupState_ until the migration ran), groupsMigrate_ writes them, under the
// script lock, from ONCE_ or from the first change to a group or a membership before it (groupsNow_), and only once.
// Remove this block, and the lines marked groups-migration, once the Deploy log shows "one-shot groups" (v179 live).
const GSTAFF_ = 'staff';
const groupsMigrated_ = () => !!PropertiesService.getScriptProperties().getProperty('ONCE_groups');
function groupsBefore_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GROUPS.TAB), defs = [], seen = Object.create(null);
  const rows = (sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues() : []).filter(r => String(r[0]) !== '' && lc_(r[1]));
  rows.forEach(r => {
    const g = String(r[0]); if (g === GSTAFF_ || seen[g]) return;
    seen[g] = 1;
    const S = CORE_.SUBJECTS.find(x => x.id === g), coh = g.indexOf('cohort:') === 0 && g.length > 7;
    defs.push({id: g, n: S ? S.name + ' beta' : coh ? g.slice(7) : g, board: coh ? 1 : 0, beta: S ? g : '', at: new Date(r[2]).getTime() || 0, rights: []});
  });
  // The staff: today's trainers whose account still has the code hash of their grant (archives and removed names left out).
  const rt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ROLES.TAB), live = Object.create(null), staff = [];
  liveRows_().forEach(r => (live[lc_(r[0])] = r));
  const since = [];
  if (rt && rt.getLastRow() > 1) rt.getRange(2, 1, rt.getLastRow() - 1, ROLES.HEAD.length).getValues().forEach(r => {
    const k = lc_(r[0]), a = live[k];
    if (String(r[1]) !== 'trainer' || String(r[2]) !== INST_SCOPE_ || !a || String(a[6]) !== String(r[4]) || staff.some(x => lc_(x) === k)) return;
    staff.push(String(a[0])); since.push(new Date(r[3]).getTime() || 0);
  });
  rows.forEach(r => { if (String(r[0]) === GSTAFF_ && !staff.some(x => lc_(x) === lc_(r[1]))) staff.push(String(r[1])); });  // a try that failed part way
  if (staff.length) defs.unshift({id: GSTAFF_, n: 'Staff', board: 1, beta: '', at: since.length ? Math.min.apply(null, since) : 0, rights: []});
  const out = rows.filter(r => String(r[0]) !== GSTAFF_).map(r => [String(r[0]), String(r[1])]);
  return {defs: defs, rows: out.concat(staff.map(x => [GSTAFF_, x]))};
}
function groupsMigrate_(){
  const props = PropertiesService.getScriptProperties();
  if (groupsMigrated_()) return 'already made by a change to the groups';
  const st = groupsBefore_(), sh = gdefTab_(), have = Object.create(null);
  gdefRows_().forEach(r => (have[String(r[0])] = 1));
  const add = st.defs.filter(d => !have[d.id]);
  add.forEach(d => gdefPut_(sh, sh.getLastRow() + 1, d));
  const ra = sheet_('RAs', HEAD), staff = st.rows.filter(r => r[0] === GSTAFF_).map(r => r[1]), n = groupSet_(ra, staff, GSTAFF_, true);
  props.setProperty('ONCE_groups', String(Date.now()));
  boardsDrop_();
  return add.length + ' group' + (add.length === 1 ? '' : 's') + ' set from the Groups tab and the trainers (' + st.defs.filter(d => d.beta).length + ' beta, ' + st.defs.filter(d => d.id.indexOf('cohort:') === 0).length + ' cohort' + (staff.length ? ', the staff' : '') + '), ' + n + ' staff member' + (n === 1 ? '' : 's') + ' added';
}
// The first change to the groups before the migration ran makes it first (the caller holds the script lock).
const groupsNow_ = () => { if (!groupsMigrated_()) groupsMigrate_(); };
// groups-migration: end
// rights-migration: begin
// The instance's roles of the Roles tab made groups once (ONCE_ rights; rule W3), nothing lost: each role held at the
// instance by a live account becomes the group of its role (rightsDef_: owner "Managers", editor "Curators", trainer
// "Trainers"; its id 'r:' and the role, so a second try finds it; " (rights)" after a name a group already has), and
// each of those grants a membership of it, under the grant's code hash and with its Since as Added (a grant whose hash is
// no longer its account's gives nothing, as before, and keeps that hash), one Audit row each ('join <group id>
// (migration)', by "script"). The admin's grants stay where they are: the admin list. The Roles tab keeps every row, the
// record of the roles before, and grants of accounts no longer live (a delete, a merge or an archive dropped theirs)
// stay there only, counted in the Deploy log line.
// rightsBefore_ adds them to a group state without writing (groupState_ until the migration ran), rightsMigrate_ writes
// them, under the script lock, from ONCE_ or from the first change to a group, a membership or an account before it
// (rightsNow_, after the groups migration), and only once. Remove this block, and the lines marked rights-migration, once
// the Deploy log shows "one-shot rights".
const RMIG_ = ['owner', 'editor', 'trainer'];
const rightsMigrated_ = () => !!PropertiesService.getScriptProperties().getProperty('ONCE_rights');
function rightsBefore_(gs){
  const out = {defs: gs.defs.slice(), rows: gs.rows.slice(), skip: 0}, live = Object.create(null), G = grants_();
  liveRows_().forEach(r => (live[lc_(r[0])] = r));
  RMIG_.forEach(role => {
    const id = 'r:' + role, all = G.filter(g => g.role === role && g.scope === INST_SCOPE_);
    // One grant an account, the one under its code hash first.
    const mine = all.filter(g => live[g.name]).sort((a, b) => (b.h === String(live[b.name][6])) - (a.h === String(live[a.name][6])));
    out.skip += all.length - mine.length;
    if (!mine.length) return;
    if (!out.defs.some(d => d.id === id)) out.defs.push(rightsDef_(out.defs, role, Math.min.apply(null, mine.map(g => g.at || Date.now()))));
    mine.forEach(g => { if (!out.rows.some(r => r[0] === id && lc_(r[1]) === g.name)) out.rows.push([id, String(live[g.name][0]), g.h, g.at]); });
  });
  return out;
}
function rightsMigrate_(){
  if (rightsMigrated_()) return 'already made by a change to the groups';
  groupsNow_();  // groups-migration
  const gs = groupsRead_(), st = rightsBefore_(gs), sh = gdefTab_(), have = Object.create(null), had = Object.create(null);
  gs.defs.forEach(d => (have[d.id] = 1));
  gs.rows.forEach(r => (had[r[0] + '|' + lc_(r[1])] = 1));
  // Each group with its Rights cell (the roles migration's input, which it reads next: rolesMigrate_; no row, as a role
  // group's rights from it were never audited) and each membership, through rightsWrite_ (by "script"): each membership
  // of these groups the migration made (now or in a try that failed part way) has its Audit row.
  const made = st.defs.filter(d => !have[d.id]), R = RMIG_.map(x => 'r:' + x);
  st.defs.filter(d => R.indexOf(d.id) >= 0).forEach(d => {
    if (!have[d.id]) gdefPut_(sh, sh.getLastRow() + 1, d);
    // A try that failed before its Rights cell too; never one whose rights were changed since (its rows say so).
    if (!have[d.id] || !d.rights.length && !auditLast_(auditRows_(), /^(rights|right[+-]|assign|unassign) /, [d.id])) rightsWrite_('script', {cell: d.id, to: rightsDef_([], d.id.slice(2), 0).rights});
  });
  const add = st.rows.filter(r => !had[r[0] + '|' + lc_(r[1])]);
  const live = Object.create(null); liveRows_().forEach(r => (live[lc_(r[0])] = String(r[6])));
  const mem = st.rows.filter(r => R.indexOf(r[0]) >= 0);
  mem.forEach(r => rightsWrite_('script', {join: r[0], name: r[1], h: r[2], at: r[3], why: 'migration'}));
  PropertiesService.getScriptProperties().setProperty('ONCE_rights', String(Date.now()));
  const off = mem.filter(r => live[lc_(r[1])] !== r[2]).length;
  return made.length + ' group' + (made.length === 1 ? '' : 's') + ' made from the roles (' + made.map(d => d.n).join(', ') + '), ' + add.length + ' membership' + (add.length === 1 ? '' : 's') + ' added' +
    (off ? ', ' + off + ' with an old code hash (no right)' : '') + (st.skip ? ', ' + st.skip + ' grant' + (st.skip === 1 ? '' : 's') + ' of accounts no longer live left in the Roles tab' : '');
}
// The first change before the migration ran makes it first (the caller holds the script lock), its Deploy log line
// written as once_ writes it (once_ then finds it done).
function rightsNow_(){
  if (rightsMigrated_()) return;
  const m = rightsMigrate_();
  try { sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), safe_(('one-shot rights (v' + VERSION + '): ' + m).slice(0, 500))]); } catch (e) {}
}
// rights-migration: end
// The rights and groups of a removed account (deleteAccount_, a merge's from, an archive; rule D7): its rights first
// (rightsWrite_ removed: each audited, dropped, never moved; rows that cannot be written, or a seat it would empty,
// stop the removal before anything of the account goes), then its other memberships (a group without rights holds no
// player data). o: {own: the player's own delete (never stopped: a seat it empties is said, Q-b), heir: the successor of a
// seat it would empty (heirOf_)}. Under the script lock, after rightsNow_ (the caller holds and runs them).
function rightsGone_(name, by, o){
  rightsWrite_(by, Object.assign({removed: name}, o || {}));
  groupsLeave_(name);
}
// Out of every group without rights (the caller ran rightsWrite_ removed first).
const groupsLeave_ = name => dropRows_(GROUPS.TAB, name, 2);
// What a merge of from into into changes to the groups and the rights (the admin's warning before it, and its reply):
// join, the groups without rights of from that into joins (their boards and betas); drop, the groups with rights of from,
// whose rights go with it, never to into; roles, the ids of the roles given to from itself, which go with it; admin, 1
// when from is on the admin list, which it leaves.
function mergePlan_(from, into){
  const gs = groupState_(), R = rightsIds_(gs), f = lc_(from), t = lc_(into), inTo = Object.create(null), join = [], drop = [];
  gs.rows.forEach(r => { if (lc_(r[1]) === t) inTo[r[0]] = 1; });
  gs.rows.forEach(r => { if (lc_(r[1]) !== f) return; const L = R[r[0]] ? drop : inTo[r[0]] ? null : join; if (L && L.indexOf(r[0]) < 0) L.push(r[0]); });
  const roles = gs.rs.asg.filter(a => !a.g && a.k === f).map(a => a.role).filter((x, i, a) => a.indexOf(x) === i);
  return {join: join, drop: drop, roles: roles, admin: admins_().some(a => a.name === f) ? 1 : 0};
}
