// Roles and assignments (docs/decisions/2026-11-26-roles-groups-assignments.md, step 3 of point 8; its amendment of
// 2026-12-04, Q460): a role is a named set of the instance's rights (RIGHTS, no scope); an assignment gives a role to a
// group or to one account, at the whole instance (its future subjects included) or at a list of its subjects. An
// account's rights are the admin list's (the Roles tab, apart from roles: Q460 Q2) and those of every assignment it
// holds: its own (under its code hash) and its groups' (a membership under its code hash, the Groups tab). Every right
// only adds. Two tabs (Q460 Q1):
// - Role defs: Role id ('ro:' and letters or digits), Name (1-40 characters, unique case aside), Rights (right ids,
//   comma separated, RIGHTS order), Added. The built-in Manager (ROLE_FIXED: players, settings, grant) is fixed: its
//   row is written for the reader, its rights are the code's whatever the row holds, and it is never edited nor dropped
//   (Q460 Q3). A role holds at least one right.
// - Assignments: Group or Account (a group's id, or an account's name as the RAs tab spells it), Role, Scope
//   (INST_SCOPE_, or 'subject:<id>' scopes of core.js SUBJECTS, comma separated, SUBJECTS order), Since, Code hash (the
//   account's when the role was given to it; blank for a group, whose members' rows hold theirs). A row with a code
//   hash is an account's, a row without one a group's. The rights players, settings and grant hold at the instance only
//   (rightParse_): a role holding one is given at the instance only ('scope').
// The Group settings tab's Rights column and the Roles tab's rows other than the admin list stay, read by nothing (Q460
// Q1). Every change of a role or an assignment goes through rightsWrite_ with its Audit rows.
const ROLE = {TAB: 'Role defs', HEAD: ['Role id', 'Name', 'Rights', 'Added']};
const ASG = {TAB: 'Assignments', HEAD: ['Group or Account', 'Role', 'Scope', 'Since', 'Code hash']};
const MANAGER_ = 'ro:manager', ROLE_FIXED = {[MANAGER_]: {n: 'Manager', rights: ['players', 'settings', 'grant']}};
// The fixed role of this id (own entries only), or null.
const fixedRole_ = id => (Object.prototype.hasOwnProperty.call(ROLE_FIXED, String(id)) ? ROLE_FIXED[String(id)] : null);
const roleTab_ = () => headUp_(sheet_(ROLE.TAB, ROLE.HEAD), ROLE.HEAD);
const asgTab_ = () => headUp_(sheet_(ASG.TAB, ASG.HEAD), ASG.HEAD);
const roleIdOk_ = id => /^ro:[A-Za-z0-9]{1,20}$/.test(String(id));
// A role's rights as its Rights cell holds them: the right ids of RIGHTS, each once, in RIGHTS order; any other entry
// gives nothing.
const roleRightsOf_ = x => { const L = rightsSplit_(x); return RIGHTS.filter(r => L.indexOf(r) >= 0); };
// The rights a request sends (an array of right ids, at least one): the same list in RIGHTS order, or null.
const roleRightsIn_ = a => (Array.isArray(a) && a.length && a.length <= 20 && a.every(e => typeof e === 'string' && RIGHTS.indexOf(e) >= 0) ? roleRightsOf_(a.join(',')) : null);
// An assignment's scope: the instance's, or a list of the instance's subjects ('subject:<id>', each once, put in
// SUBJECTS order); '' for anything else. A request may send the list as an array or comma separated.
function asgScope_(x){
  const s = Array.isArray(x) ? x.map(String).join(',') : String(x == null ? '' : x);
  if (s === INST_SCOPE_) return s;
  const L = s.split(',');
  if (!s || L.some(e => !/^subject:[a-z0-9]+$/.test(e) || scopeOf_(e) !== e) || L.some((e, i) => L.indexOf(e) !== i)) return '';
  return CORE_.SUBJECTS.map(S => 'subject:' + S.id).filter(e => L.indexOf(e) >= 0).join(',');
}
// A role of a rights state (rightsState_), or null.
const roleOf_ = (st, id) => st.roles.find(r => r.id === id) || null;
const asgScopes_ = sc => String(sc).split(',').filter(Boolean);
// The "right@scope" entries a role's rights give at an assignment's scope (each right at each of its scopes); an entry
// rightParse_ refuses (an instance-only right at a subject) gives nothing.
const asgEntries_ = (rights, sc) => [].concat.apply([], rights.map(r => asgScopes_(sc).map(s => r + '@' + s))).filter(e => rightParse_(e));
// Does a role with these rights take this scope? A role holding a right of the instance only takes the instance only.
const asgScopeFits_ = (rights, sc) => sc === INST_SCOPE_ || rights.every(r => RIGHTS_SUBJ.indexOf(r) >= 0);
// The roles and assignments as the tabs hold them: {roles: [{id, n, rights, at, fixed}], asg: [{g, k, name, role, scope,
// at, h}]} (g: a group's id, '' for an account's; k: the account's lower-case name, '' for a group's). An assignment of
// a role the tab does not hold or that holds no right, or at a scope asgScope_ does not take or its role does not
// (asgScopeFits_), all written by hand, gives nothing and is a line in the Deploy log: every assignment read gives a
// right.
function rolesRead_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), rt = ss.getSheetByName(ROLE.TAB), at = ss.getSheetByName(ASG.TAB);
  const R = rt && rt.getLastRow() > 1 ? rt.getRange(2, 1, rt.getLastRow() - 1, ROLE.HEAD.length).getValues() : [];
  const A = at && at.getLastRow() > 1 ? at.getRange(2, 1, at.getLastRow() - 1, ASG.HEAD.length).getValues() : [];
  const roles = [], seen = Object.create(null);
  R.forEach(r => {
    const id = String(r[0]), f = fixedRole_(id);
    if (!roleIdOk_(id) || seen[id]) return;
    seen[id] = 1;
    roles.push({id: id, n: f ? f.n : String(r[1]), rights: f ? f.rights.slice() : roleRightsOf_(r[2]), at: new Date(r[3]).getTime() || 0, fixed: f ? 1 : 0});
  });
  Object.keys(ROLE_FIXED).forEach(id => { if (!seen[id]) { seen[id] = 1; roles.unshift({id: id, n: ROLE_FIXED[id].n, rights: ROLE_FIXED[id].rights.slice(), at: 0, fixed: 1}); } });
  const asg = [], of = Object.create(null);
  roles.forEach(r => (of[r.id] = r));
  A.forEach(r => {
    if (String(r[0]) === '') return;
    const h = hcell_(r[4]), sc = asgScope_(r[2]), role = String(r[1]), x = seen[role] ? of[role] : null;
    if (!x || !x.rights.length || !sc || !asgScopeFits_(x.rights, sc)) return roleLog_('an assignment of ' + role.slice(0, 40) + ' gives nothing: ' + (!x ? 'no such role' : !x.rights.length ? 'its role holds no right' : 'its scope is not one its role takes'));
    asg.push({g: h ? '' : String(r[0]), k: h ? lc_(r[0]) : '', name: h ? String(r[0]) : '', role: role, scope: sc, at: new Date(r[3]).getTime() || 0, h: h});
  });
  return {roles: roles, asg: asg};
}
// The role of its own a group of the rights migration gets (its id 'r:' and the old role: the migration, and the
// Curators and Trainers the admin's seed makes, rightsGroup_), its id and name when free; any other group's is "<group
// name> rights".
const ROLE_OF_GROUP = {'r:editor': {id: 'ro:curator', n: 'Curator'}, 'r:trainer': {id: 'ro:trainer', n: 'Trainer'}, 'r:owner': {id: 'ro:owner', n: 'Owner'}};
// A name no role holds yet, case aside: n, else n and " (2)", " (3)"…; at most 40 characters.
function roleNameFree_(roles, n){
  const taken = x => roles.some(r => lc_(r.n) === lc_(x));
  const base = String(n).slice(0, 34);
  if (!taken(base)) return base;
  for (let i = 2; ; i++) if (!taken(base + ' (' + i + ')')) return base + ' (' + i + ')';
}
// roles-migration: begin
// The groups' rights made roles and assignments once (ONCE_ roles; rule W3; Q460 Q3 and Q7), nothing lost or gained:
// each group whose Rights cell gives rights gets, for each scope its cell holds them at, an assignment of a role with
// exactly those rights (the subjects that hold the same rights share one assignment). Exactly the players, settings and
// grant rights at the instance are the fixed Manager; any other set is a role of its own (the Curators' r:editor
// 'Curator', the Trainers' r:trainer 'Trainer', any other "<group name> rights"), grant included when the cell holds it
// (Q460 Q3: no locked legacy role). Memberships and their code hashes stay as they are. Its Audit rows (by "script",
// Q460 Q7): 'role <id> (migration)' for each role, 'assign <role> (migration)' for each assignment (its Target the
// group's id), then one 'snapshot (migration)' for each live account holding a right, Before its rights as the Rights
// cells gave them and After as the assignments give them, the same (it stops, writing nothing, if any account's would
// differ). rolesPlan_ makes the plan without writing (groupState_ reads it until the migration ran), rolesMigrate_
// writes it, under the script lock, from ONCE_ or from the first rights change before it (rolesNow_), and only once.
// Remove this block, and the lines marked roles-migration, once the Deploy log shows "one-shot roles".
const rolesMigrated_ = () => !!PropertiesService.getScriptProperties().getProperty('ONCE_roles');
// The plan from a group state whose rights are its Rights cells ({defs, rows}): {roles, asg} as rolesRead_ gives them,
// the Manager first. Deterministic (the same state gives the same ids and names), so a try that stopped part way is
// finished by the next one.
function rolesPlan_(gs){
  const roles = Object.keys(ROLE_FIXED).map(id => ({id: id, n: ROLE_FIXED[id].n, rights: ROLE_FIXED[id].rights.slice(), at: 0, fixed: 1})), asg = [];
  const mgr = ROLE_FIXED[MANAGER_].rights.map(r => r + '@' + INST_SCOPE_).join(',');
  gs.defs.forEach(d => {
    if (!d.rights.length) return;
    const by = Object.create(null), chunks = [];
    d.rights.forEach(e => { const p = e.split('@'); (by[p[1]] = by[p[1]] || []).push(p[0]); });
    if (by[INST_SCOPE_]) chunks.push({rights: roleRightsOf_(by[INST_SCOPE_].join(',')), scope: INST_SCOPE_});
    CORE_.SUBJECTS.map(S => 'subject:' + S.id).filter(s => by[s]).forEach(s => {
      const R = roleRightsOf_(by[s].join(',')), c = chunks.find(x => x.scope !== INST_SCOPE_ && x.rights.join(',') === R.join(','));
      if (c) c.scope += ',' + s; else chunks.push({rights: R, scope: s});
    });
    chunks.forEach((c, i) => {
      let role = MANAGER_;
      if (c.scope !== INST_SCOPE_ || c.rights.map(r => r + '@' + INST_SCOPE_).join(',') !== mgr) {
        const o = i === 0 && Object.prototype.hasOwnProperty.call(ROLE_OF_GROUP, d.id) ? ROLE_OF_GROUP[d.id] : null;
        role = o && !roles.some(r => r.id === o.id) ? o.id : 'ro:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'role|' + d.id + '|' + i)).replace(/[^A-Za-z0-9]/g, '').slice(0, 8);
        roles.push({id: role, n: roleNameFree_(roles, o ? o.n : d.n + ' rights' + (i ? ' ' + (i + 1) : '')), rights: c.rights, at: d.at || 0, fixed: 0});
      }
      asg.push({g: d.id, k: '', name: '', role: role, scope: c.scope, at: d.at || 0, h: ''});
    });
  });
  return {roles: roles, asg: asg};
}
function rolesMigrate_(){
  if (rolesMigrated_()) return 'already made by a change to the rights';
  rightsNow_();  // rights-migration (it runs the groups migration first)
  const gs = groupsRead_(), plan = rolesPlan_(gs);
  // Each live account's rights as the Rights cells give them (the model before), to check the plan against.
  const old = Object.create(null), live = Object.create(null), G = grants_();
  liveRows_().forEach(r => (live[lc_(r[0])] = String(r[6])));
  Object.keys(live).forEach(k => {
    const mine = Object.create(null);
    gs.rows.forEach(r => { if (lc_(r[1]) === k && r[2] === live[k]) mine[r[0]] = 1; });
    const out = rightsOf_(gs.defs.filter(d => mine[d.id]).map(d => d.rights.join(',')).join(','));
    old[k] = G.some(a => a.name === k && a.role === 'admin' && a.scope === 'platform' && a.h === live[k]) ? out.concat(['admin@platform']) : out;
  });
  const r = rightsWrite_('script', {migrate: plan, old: old});
  PropertiesService.getScriptProperties().setProperty('ONCE_roles', String(Date.now()));
  const made = plan.roles.filter(x => !x.fixed || plan.asg.some(a => a.role === x.id));
  return made.length + ' role' + (made.length === 1 ? '' : 's') + ' made from the groups\' rights (' + made.map(x => x.n).join(', ') + '), ' + plan.asg.length + ' assignment' + (plan.asg.length === 1 ? '' : 's') + ', ' + r + ' account' + (r === 1 ? '' : 's') + ' holding a right, each the same rights as before';
}
// The first rights change before the migration ran makes it first (the caller holds the script lock), its Deploy log
// line written as once_ writes it (once_ then finds it done).
function rolesNow_(){
  if (rolesMigrated_()) return;
  const m = rolesMigrate_();
  try { sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), safe_(('one-shot roles (v' + VERSION + '): ' + m).slice(0, 500))]); } catch (e) {}
}
// roles-migration: end
// The roles and assignments in force: the tabs once the migration ran, until then the plan it will write.
const roleState_ = gs => (rolesMigrated_() ? rolesRead_() : rolesPlan_(gs));  // roles-migration: rolesRead_() alone once it goes
// A group state with each group's rights those of its assignments (rolesOn_ ignores its Rights cell) and the roles and
// assignments themselves (rs).
function rolesOn_(gs, rs){
  const role = Object.create(null), by = Object.create(null);
  rs.roles.forEach(r => (role[r.id] = r));
  rs.asg.forEach(a => { if (a.g && role[a.role]) (by[a.g] = by[a.g] || []).push(a); });
  return {defs: gs.defs.map(d => Object.assign({}, d, {rights: rightsOf_((by[d.id] || []).map(a => asgEntries_(role[a.role].rights, a.scope).join(',')).join(','))})),
    rows: gs.rows, rs: rs};
}

// The roles and their assignments, changed by the grant right at the instance (gate_, checked again under the script
// lock), each through rightsWrite_ with its Audit rows; answered as roles_ reads them (the Roles page, step 4, will send
// them). Errors besides each one's: token, last and heir (rightsWrite_'s guard: heir, the successor, as roles_ takes it).
// - {roleMake: {n, rights: [right ids]}} → {ok, role: {id, n, rights, at}}: a role of its own ('ro:' and 8 random
//   characters). Errors name, exists, input. A role holding grant is made only once confirmed (decision 3; confirm).
// - {roleEdit: id, n, rights} → {ok, role}: its name, or its rights (the whole list, at least one). A change of its rights
//   reaches every holder: it is made only once confirmed, the answer 'confirm' naming how many accounts hold it
//   (holders) and through how many groups (groups), and writes one Audit row per account whose rights change (Q5a).
//   Adding grant is an edit of its own (separate). Errors role (no such role), fixed (the Manager), name, exists, input.
// - {roleDrop: id} → {ok, role: id}: only a role nobody holds (used). Errors role, fixed, used.
// - {assign: {role, group | account, scope}} → {ok, result: 'ok' | 'held'}: the role given to a group, or to one account
//   bound to its code hash (Q460 Q5b), at the instance or a list of subjects (asgScope_; again with another scope: its
//   scope changes). A group that has members takes its first role only once it is empty (members: Q6, its members'
//   rows hold no code hash). A role holding grant is given only once confirmed (confirm, members: how many would hold
//   it). Errors role, input (a scope asgScope_ refuses), scope (an instance-only right at subjects), group, user,
//   archived, members.
// - {unassign: {role, group | account}} → {ok, result: 'ok' | 'none'}. Errors role, group, user.
function roleDo_(p){
  const act = p.roleMake ? 'roleMake' : p.roleEdit ? 'roleEdit' : p.roleDrop ? 'roleDrop' : p.assign ? 'assign' : 'unassign';
  const who = gate_(p.token, 'grant', act);
  if (!who) return {ok: false, error: 'token'};
  const lock = lock_();
  try {
    groupsNow_();  // groups-migration
    rightsNow_();  // rights-migration
    rolesNow_();  // roles-migration
    const out = roleAct_(p, who, act);
    // A refusal under the lock has its row; a change has its rows from rightsWrite_, a confirmation none (nothing done).
    if (!out.ok && out.error !== 'confirm') auditHeld_(who.id, act, INST_SCOPE_, out.error, String(p.roleEdit || p.roleDrop || '').slice(0, 30));
    return out;
  } finally { lock.releaseLock(); }
}
function roleAct_(p, who, act){
  const st = rightsState_(), ra = sheet_('RAs', HEAD);
  const roleOk = id => roleOf_(st, String(id || ''));
  const nameOk = (n, id) => { const x = gname_(n); return !x ? {error: 'name'} : st.roles.some(r => r.id !== id && lc_(r.n) === lc_(x)) ? {error: 'exists'} : {n: x}; };
  // The accounts holding a role (by their code: a direct assignment, or a membership of a group holding it) and the
  // groups holding it.
  const holders = id => ({holders: Object.keys(st.live).filter(k => st.asg.some(a => a.role === id && (a.g ? st.mem.some(m => m.g === a.g && m.k === k && m.h === st.live[k].h) : a.k === k && a.h === st.live[k].h))).length,
    groups: st.asg.filter(a => a.role === id && a.g).length});
  if (act === 'roleMake') {
    const o = p.roleMake && typeof p.roleMake === 'object' ? p.roleMake : {}, n = nameOk(o.n, ''), rights = roleRightsIn_(o.rights);
    if (n.error) return {ok: false, error: n.error};
    if (!rights) return {ok: false, error: 'input'};
    if (rights.indexOf('grant') >= 0) {
      const tok = confirmOk_(p.confirm, who, 'role new ' + lc_(n.n) + ' ' + rights.join(','));
      if (tok) return {ok: false, error: 'confirm', confirm: tok, holders: 0, groups: 0};
    }
    const id = 'ro:' + Utilities.getUuid().replace(/-/g, '').slice(0, 8), at = Date.now();
    rightsWrite_(who.id, {role: id, to: {n: n.n, rights: rights}, at: at});
    return {ok: true, role: {id: id, n: n.n, rights: rights, at: at}};
  }
  if (act === 'roleEdit' || act === 'roleDrop') {
    const id = String(p.roleEdit || p.roleDrop), cur = roleOk(id);
    if (!cur) return {ok: false, error: 'role'};
    if (cur.fixed) return {ok: false, error: 'fixed'};
    if (act === 'roleDrop') {
      if (st.asg.some(a => a.role === id)) return {ok: false, error: 'used'};
      rightsWrite_(who.id, {role: id, to: null});
      return {ok: true, role: id};
    }
    const n = p.n === undefined ? {n: cur.n} : nameOk(p.n, id), rights = p.rights === undefined ? cur.rights : roleRightsIn_(p.rights);
    if (n.error) return {ok: false, error: n.error};
    if (!rights) return {ok: false, error: 'input'};
    if (st.asg.some(a => a.role === id && !asgScopeFits_(rights, a.scope))) return {ok: false, error: 'scope'};
    const plus = rights.filter(r => cur.rights.indexOf(r) < 0), minus = cur.rights.filter(r => rights.indexOf(r) < 0);
    if (plus.indexOf('grant') >= 0 && (plus.length !== 1 || minus.length || n.n !== cur.n)) return {ok: false, error: 'separate'};
    let heir = null;
    if (plus.length || minus.length) {
      const what = 'role ' + id + ' ' + rights.join(',') + ' ' + lc_(n.n);
      // A role edit reaches every holder: confirmed, the confirmation naming how many (Q5a); with a successor named
      // (a seat it would empty), the successor's confirmation stands for it.
      heir = heirOf_(p, who, what);
      if (heir && heir.error) return heir.error === 'confirm' ? Object.assign(heir, holders(id)) : heir;
      if (!heir) {
        const tok = confirmOk_(p.confirm, who, what);
        if (tok) return Object.assign({ok: false, error: 'confirm', confirm: tok}, holders(id));
      }
    }
    rightsWrite_(who.id, {role: id, to: {n: n.n, rights: rights}, heir: heir});
    return {ok: true, role: {id: id, n: n.n, rights: rights, at: cur.at}};
  }
  // assign, unassign
  const o = (act === 'assign' ? p.assign : p.unassign), off = act === 'unassign';
  if (!o || typeof o !== 'object') return {ok: false, error: 'input'};
  const role = roleOk(o.role);
  if (!role) return {ok: false, error: 'role'};
  const sc = off ? '' : asgScope_(o.scope);
  if (!off && !sc) return {ok: false, error: 'input'};
  if (!off && !asgScopeFits_(role.rights, sc)) return {ok: false, error: 'scope'};
  if (!off && !grantAt_(who, asgEntries_(role.rights, sc))) return {ok: false, error: 'token'};
  const g = o.group !== undefined ? String(o.group) : '', h = {asg: role.id, off: off, scope: sc};
  let key, members = 1;
  if (o.group !== undefined) {
    const gs = groupState_(), d = gs.defs.find(x => x.id === g);
    if (!d) return {ok: false, error: 'group'};
    members = gs.rows.filter(r => r[0] === g).length;
    if (!off && members && !st.asg.some(a => a.g === g)) return {ok: false, error: 'members'};
    h.g = g; key = 'group ' + g;
  } else {
    const r = find_(ra, String(o.account || '').trim().slice(0, 40)), row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null;
    if (!row) return {ok: false, error: 'user'};
    if (archived_(row)) return {ok: false, error: 'archived'};
    h.name = String(row[0]); h.h = String(row[6]); h.self = selfOf_(who, row); key = 'account ' + acctKey_(row);
  }
  const what = act + ' ' + role.id + ' ' + key + ' ' + sc;
  const heir = heirOf_(p, who, what);
  if (heir && heir.error) return heir;
  if (!off && !heir && role.rights.indexOf('grant') >= 0) {
    const tok = confirmOk_(p.confirm, who, what);
    if (tok) return {ok: false, error: 'confirm', confirm: tok, members: members};
  }
  return {ok: true, result: rightsWrite_(who.id, Object.assign(h, {heir: heir}))};
}
