// POST {readReports: 1, token} → {ok, rows: [[id, time ms, reporter, verified 0|1, reason key, expected, answered,
// suggested genus, note, mode, photos, where]]}, newest first. Names are shown, so only the app's admins get them:
// anyone whose GitHub token can write to the repository (the admin page's token). The token is
// checked with GitHub once and remembered 10 minutes by its hash only; it is never stored. Sent by POST, so it stays
// out of URLs and logs. Needs the script's "connect to an external service" permission (asked once on redeploy).
const REPO = 'ppericard/coral-id-imr';
function isAdmin_(token){
  if (!/^[A-Za-z0-9_]{20,255}$/.test(token)) return false;
  const cache = CacheService.getScriptCache(), key = 'gh:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  if (cache.get(key) === '1') return true;
  const r = UrlFetchApp.fetch('https://api.github.com/repos/' + REPO, {headers: {Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10'}, muteHttpExceptions: true});
  let ok = false; try { const p = r.getResponseCode() === 200 && JSON.parse(r.getContentText()).permissions; ok = !!(p && (p.push || p.maintain || p.admin)); } catch (e) {}
  if (ok) cache.put(key, '1', 600);
  return ok;
}

// Rights (docs/SECURITY.md "Rights and the Audit tab"; docs/decisions/2026-11-19-groups-carry-rights.md): enforced here
// by one can_() check and an audit log, never by the page. Two sources, and an account's rights are their union:
// - the roles (roles.gs; docs/decisions/2026-11-26-roles-groups-assignments.md, step 3): a role holds an instance's
//   rights (RIGHTS), an assignment gives it to a group or to one account at the instance or at a list of its subjects;
//   an account holds its own assignments' rights under its code hash, and its groups' while the membership's code hash
//   is the account's. Only the grant right changes a role, an assignment or the members of a group that holds a role;
// - the admin list: the platform admin's accounts, kept apart from the roles (Admin is the one role across instances),
//   as the admin rows of the Roles tab (Account, Role 'admin', Scope 'platform', Since, Code hash), changed only by
//   roleGrant / roleRevoke, each audited. An admin holds the platform and grant at every scope (he may give himself an
//   instance's rights), never an instance's players or content without a role that gives them.
// The Roles tab's other rows are the record of the roles before the groups (the rights migration below), and the Group
// settings tab's Rights column the groups' rights before the roles (the roles migration), both read by nothing. Every
// rights change goes through one write, rightsWrite_, with its Audit rows, and never leaves an instance without an
// admin or a manager (its guard). A delete, a merge (its from) or an archive drops an account's rights (rightsWrite_
// removed; rule D7), never moves them. The player's rights are every account's and are not stored. Scopes: 'platform',
// 'instance:<id>' (this sheet serves one instance, INSTANCE_), and 'subject:<id>', one subject of the instance
// (scopeOf_).
// The admin token (isAdmin_: a GitHub token that can push to the repository) is the platform admin and passes every
// right: whoever can push to main can change this script. Every privileged endpoint is reached with the token only for
// now (caller_), a live game's start with the trainer's account (lvTrainer_).
const INSTANCE_ = 'imr', INST_SCOPE_ = 'instance:' + INSTANCE_;
const ROLES = {TAB: 'Roles', HEAD: ['Account', 'Role', 'Scope', 'Since', 'Code hash'], SEED: 'ROLES_SEED',
  // Each role of the Roles tab, the scope kind it was granted at and the rights it gave there. Only admin is still
  // granted; the others are what the rights migration turns into groups.
  DEF: {
    admin: {at: 'platform', rights: ['platform', 'grant']},  // the code, the base database, creating instances
    owner: {at: 'instance', rights: ['players', 'settings', 'grant']},  // the instance's players, settings and rights
    editor: {at: 'instance', rights: ['content']},  // every right on the instance's content, no code, no players' data
    trainer: {at: 'instance', rights: ['cohorts', 'live']}  // hosts a live game (lvStart_); cohorts: roles step 2's
  },
  // The group each instance role became (the rights migration; its id is 'r:' and the role).
  GROUP: {owner: 'Managers', editor: 'Curators', trainer: 'Trainers'},
  // Pierre's: the admin list, and the Managers and Curators groups of the IMR instance. Given once to the admin's account
  // (ADMIN_ACCT, the account the admin page is signed in to with the token: rolesSeed_).
  SEEDS: ['owner', 'editor']};
// The rights a role may hold, and their scopes (docs/decisions/2026-11-21-groups-by-scope.md, revised by
// docs/decisions/2026-11-26-roles-groups-assignments.md): every right at the instance (INST_SCOPE_), and the rights of
// RIGHTS_SUBJ (the Curators' and the Trainers') also at subjects of it ('subject:<id>', a CORE_.SUBJECTS id). The
// Groups page's rights share one scope: the whole instance, or a list of subjects (groupScope_; an assignment's scope).
const RIGHTS = ['players', 'settings', 'grant', 'content', 'live', 'cohorts'], RIGHTS_SUBJ = ['content', 'live', 'cohorts'];
// A role's definition, own entries only: a role named like Object.prototype's members (constructor, __proto__) is none.
const roleDef_ = role => (Object.prototype.hasOwnProperty.call(ROLES.DEF, String(role)) ? ROLES.DEF[String(role)] : null);
// The one role still granted in the Roles tab: the platform admin, at the platform.
const scopeOk_ = (role, scope) => role === 'admin' && scope === 'platform';
// A code hash as a cell holds it (a leading apostrophe, the text mark safe_ adds to a hash that starts with + or -, is
// no part of it).
const hcell_ = x => String(x == null ? '' : x).replace(/^'/, '');
// The rows the Roles tab holds, as {name (lower case), role, scope, h, at (Since, ms)}.
function grants_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ROLES.TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, ROLES.HEAD.length).getValues().filter(r => r[0])
    .map(r => ({name: lc_(r[0]), role: String(r[1]), scope: String(r[2]), h: hcell_(r[4]), at: new Date(r[3]).getTime() || 0}));
}
// The admin list.
const admins_ = () => grants_().filter(g => g.role === 'admin' && g.scope === 'platform');
// A scope a right may be asked or held at: the instance's, or 'subject:' and the exact id of one of its subjects; ''
// for anything else (nothing is defaulted or guessed).
const scopeOf_ = x => { const s = String(x == null ? '' : x); return s === INST_SCOPE_ || /^subject:[a-z0-9]+$/.test(s) && CORE_.SUBJECTS.some(S => 'subject:' + S.id === s) ? s : ''; };
// One "right@scope" entry: [right, scope] when it is one of RIGHTS at a scope it may take, else null (an unknown right,
// a scope missing, unknown or malformed, a second '@', a subject's scope for a right of the instance only).
function rightParse_(e){
  const p = String(e == null ? '' : e).split('@');
  if (p.length !== 2 || RIGHTS.indexOf(p[0]) < 0 || !scopeOf_(p[1])) return null;
  return p[1] === INST_SCOPE_ || RIGHTS_SUBJ.indexOf(p[0]) >= 0 ? p : null;
}
const rightsSplit_ = x => String(x == null ? '' : x).split(/[\s,]+/).filter(Boolean);
// A group's rights as its Rights cell holds them ("right@scope" entries, comma separated): the entries rightParse_
// takes, each once, in RIGHTS order, the instance's scope first. Any other entry gives nothing (rightsBad_ names them).
function rightsOf_(x){
  const seen = Object.create(null), out = [];
  rightsSplit_(x).forEach(e => { const r = rightParse_(e); if (r && !seen[e]) { seen[e] = 1; out.push(r); } });
  const at = s => (s === INST_SCOPE_ ? '' : s);
  return out.sort((a, b) => RIGHTS.indexOf(a[0]) - RIGHTS.indexOf(b[0]) || (at(a[1]) < at(b[1]) ? -1 : at(a[1]) > at(b[1]) ? 1 : 0)).map(r => r.join('@'));
}
const rightsBad_ = x => rightsSplit_(x).filter(e => !rightParse_(e));
// The one scope of a group's rights (decision 2 of docs/decisions/2026-11-26-roles-groups-assignments.md: the whole
// instance, its future subjects included, or a list of subjects): '' for none, INST_SCOPE_, or its subjects' scopes in
// SUBJECTS order, comma separated, when each of its rights is held at each of them; null for any other list (the
// instance and a subject mixed, or rights at different subjects).
function groupScope_(L){
  const R = [], S = [];
  L.forEach(e => { const p = String(e).split('@'); if (R.indexOf(p[0]) < 0) R.push(p[0]); if (S.indexOf(p[1]) < 0) S.push(p[1]); });
  if (!S.length) return '';
  if (S.indexOf(INST_SCOPE_) >= 0) return S.length === 1 ? INST_SCOPE_ : null;
  if (!R.every(r => S.every(s => L.indexOf(r + '@' + s) >= 0))) return null;
  return CORE_.SUBJECTS.map(x => 'subject:' + x.id).filter(s => S.indexOf(s) >= 0).join(',');
}
// May who use the grant right at every scope of these rights (the instance's when there are none)? The instance's grant
// reaches its subjects.
const grantAt_ = (who, L) => (L.length ? L.map(e => e.split('@')[1]) : [INST_SCOPE_]).every(sc => can_(who, 'grant', sc));
// The rights a request sends (an array of "right@scope" strings): the same list, or null when any entry is not one.
const rightsIn_ = a => (Array.isArray(a) && a.length <= 20 && a.every(e => typeof e === 'string' && rightParse_(e) !== null) ? rightsOf_(a.join(',')) : null);
// can_(who, right, scope): may this caller use this right in this scope? who: {token: true, id} (the admin token), or
// {name, h, id} (an account whose code was checked by the caller), or null (nobody: refused). An account: a live one
// whose code hash is h, then the admin list's rights, the rights of the roles given to it under that hash and those of
// the groups it is in under that hash (each group's: its roles', groupState_). A right held at the instance holds at
// each of its subjects; one held at a subject holds there only, never at the instance nor at another subject. A scope
// scopeOf_ does not know gives nothing.
function can_(who, right, scope){
  if (!who) return false;
  if (who.token) return true;
  const k = lc_(who.name), h = String(who.h || '');
  if (!k || !h) return false;
  const ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), r = ra ? find_(ra, who.name) : 0, row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null;
  if (!row || archived_(row) || String(row[6]) !== h) return false;
  if ((right === 'grant' || right === 'platform' && scope === 'platform') && admins_().some(a => a.name === k && a.h === h)) return true;
  if (RIGHTS.indexOf(right) < 0 || !scopeOf_(scope)) return false;
  const gs = groupState_(), want = [right + '@' + scope, right + '@' + INST_SCOPE_], mine = Object.create(null);
  gs.rows.forEach(r => { if (lc_(r[1]) === k && r[2] === h) mine[r[0]] = 1; });
  if (gs.defs.some(d => mine[d.id] && d.rights.some(e => want.indexOf(e) >= 0))) return true;
  const role = Object.create(null);
  gs.rs.roles.forEach(x => (role[x.id] = x));
  return gs.rs.asg.some(a => !a.g && a.k === k && a.h === h && role[a.role] && asgEntries_(role[a.role].rights, a.scope).some(e => want.indexOf(e) >= 0));
}
// The caller of a privileged endpoint: today the admin token only (its id in the Audit tab: tokId_, never the token).
const tokId_ = t => 'gh:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, anonSalt_() + '|tok|' + t)).slice(0, 8);
function caller_(token){
  const t = String(token || '');
  return isAdmin_(t) ? {token: true, id: tokId_(t)} : null;
}
// The Audit tab: one row per privileged action: Time, Admin id (the caller's: an account's audit id auid_, or the
// token's tokId_; never a name), Action (a fixed word of the code, with a role and "(self)" for a grant), Scope, Result
// ('ok' or the error answered), Target id (the audit id of the account it is about, or a group's id; never a name; blank
// when none), Before and After (v240, Pierre 2026-11-26: «ok» to Before/After as columns): a rights change's value
// before and after it (rightsWrite_: an account's rights, a group's rights, a role's; a guard's stop its seat counts), blank on
// any other row and on every row written before. Every change is written; a read is not (the admin page reads every
// minute: Players › Activity's readLive writes nothing); a refusal is written at most AUDIT.DENY times every 6 hours
// (over_; anyone can send one). Nothing reads it in normal operation: it outlives the accounts it names by id only (rule
// D7). Its columns are positional: the readers below read Action to Target id (3 to 6) by position.
const AUDIT = {TAB: 'Audit', HEAD: ['Time', 'Admin id', 'Action', 'Scope', 'Result', 'Target id', 'Before', 'After'], DENY: 20, CELL: 1000, WAIT: 5000};
// The Audit tab, its header widened to Before and After once (a tab made before them keeps every row as it is).
const auditTab_ = () => headUp_(sheet_(AUDIT.TAB, AUDIT.HEAD), AUDIT.HEAD);
// One Audit row as the tab holds it (before and after: '' when none), each cell plain text, Before and After cut to
// AUDIT.CELL characters.
const auditRow_ = (id, action, scope, result, target, before, after) => [new Date(), safe_(id || ''), safe_(action), safe_(scope), safe_(result), safe_(target || ''),
  safe_(String(before == null ? '' : before).slice(0, AUDIT.CELL)), safe_(String(after == null ? '' : after).slice(0, AUDIT.CELL))];
// One Audit row: true once written. A row that could not be written is a line in the Deploy log (roleLog_), never
// silent and never thrown to the request. Every Audit write is under the script lock: rightsWrite_ places its rows
// after the tab's last one and writes them in one setValues (its caller holds the lock), and an append by another
// request in between would be overwritten. audit_ is for a caller that does not hold the lock (a refusal, gate_; a
// live game; users_ and analyses_ after their change): it takes it for that one append, at most AUDIT.WAIT ms (a
// refusal's row is capped at AUDIT.DENY every 6 hours, so refusals never hold up the players' saves). auditHeld_ is
// for a caller that holds it (rightsWrite_'s stops, roles_).
function audit_(id, action, scope, result, target, before, after){
  let l = null;
  try { l = lock_(AUDIT.WAIT); }
  catch (e) { roleLog_('Audit row not written (' + action + ', ' + scope + ', ' + result + '): the script lock is busy'); return false; }
  try { return auditHeld_(id, action, scope, result, target, before, after); } finally { l.releaseLock(); }
}
function auditHeld_(id, action, scope, result, target, before, after){
  try { auditTab_().appendRow(auditRow_(id, action, scope, result, target, before, after)); return true; }
  catch (e) { roleLog_('Audit row not written (' + action + ', ' + scope + ', ' + result + '): ' + errText_(e)); return false; }
}
// The audit id of an account (decision 7 of docs/decisions/2026-11-26-roles-groups-assignments.md, Astra's first risk):
// opaque, one per account lifetime, never derived from its name. It is a keyed hash of the account's generation
// (_acct, made with the account, kept by every save and a merge's kept name; a name taken again after a delete or an
// archive is another generation), so two people who held the same name in turn never share one. An account saved
// before generations existed has none yet: its code hash stands in until its next save (a code change then gives
// it another id). '' for a name with no account. aid_ (the name's anonymous id) stays the id of a player's answers and
// of the Audit rows written before.
function auid_(name){
  const ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), r = ra && name ? find_(ra, String(name)) : 0;
  if (!r) return '';
  const row = ra.getRange(r, 1, 1, HEAD.length).getValues()[0];
  let g = '';
  try { const d = JSON.parse(readData_(String(row[0]), String(row[7] || '')).json || '{}'); g = d && typeof d._acct === 'string' ? d._acct : ''; } catch (e) {}
  return 'u:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, anonSalt_() + '|audit|' + (g || '~' + hcell_(row[6])))).replace(/[+/=]/g, '').slice(0, 10);
}
// A roles or Audit failure in the Deploy log, the same line at most once an hour; it never fails the request.
function roleLog_(what){
  try {
    const c = CacheService.getScriptCache(), ck = 'rolelog:' + CORE_.dataSum({w: what});
    if (c.get(ck)) return;
    c.put(ck, '1', 3600);
    sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), safe_(('Roles: ' + what).slice(0, 500))]);
  } catch (e) {}
}
// The Audit tab's Action, Scope, Result and Target id (columns 3 to 6, by position), [] when it has no row.
function auditCols_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(AUDIT.TAB);
  return sh && sh.getLastRow() >= 2 ? sh.getRange(2, 3, sh.getLastRow() - 1, 4).getValues() : [];
}
// Is a Target id cell one of these ids (an account's audit id auid_, and its anonymous id aid_: the rows written before
// audit ids)?
const idIn_ = (cell, ids) => ids.indexOf(String(cell).replace(/^'/, '')) >= 0;
// Does the grant (role, scope) of the account with these ids have its Audit row? The last 'ok' grant or revoke of that
// role and scope for those ids is a grant. A grant held without one was written by a try stopped before its row, which
// could not take the grant back (rightsWrite_ writes the row then).
function grantAudited_(role, scope, ids){
  const v = auditCols_();
  for (let i = v.length - 1; i >= 0; i--) {
    const m = /^(grant|revoke) (\S+)/.exec(String(v[i][0]));
    if (m && m[2] === role && String(v[i][1]) === scope && String(v[i][2]) === 'ok' && idIn_(v[i][3], ids)) return m[1] === 'grant';
  }
  return false;
}
// The same for the memberships of groups that carry rights: group id -> 1 for each group whose last 'ok' join or leave
// for those ids is a join (no prototype).
function joinsAudited_(ids){
  const out = Object.create(null);
  auditCols_().forEach(v => {  // Action, Scope, Result, Target id
    const m = /^(join|leave) (\S+)/.exec(String(v[0]));
    if (m && String(v[2]) === 'ok' && idIn_(v[3], ids)) { if (m[1] === 'join') out[m[2]] = 1; else delete out[m[2]]; }
  });
  return out;
}
const joinAudited_ = (gid, ids) => !!joinsAudited_(ids)[gid];
// The Audit tab's Action, Scope, Result, Target id, Before and After (columns 3 to 8, by position; a tab of six columns
// reads them blank), [] when it has no row.
function auditRows_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(AUDIT.TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  const w = Math.max(4, Math.min(6, sh.getLastColumn() - 2));
  return sh.getRange(2, 3, sh.getLastRow() - 1, w).getValues().map(v => v.concat(['', '']).slice(0, 6));
}
// The last 'ok' row of rows (auditRows_) whose Action matches re and whose Target id is one of ids, or null: a role's
// or an assignment's last row, so that a change written by a try stopped before its rows has them written by the next
// try (rightsWrite_), and a change already audited answers 'held' or 'none'.
function auditLast_(rows, re, ids){
  for (let i = rows.length - 1; i >= 0; i--) if (String(rows[i][2]) === 'ok' && idIn_(rows[i][3], ids) && re.test(String(rows[i][0]))) return rows[i];
  return null;
}
const auditOf_ = out => (out && out.ok ? 'ok' : String(out && out.error || 'error'));
// The one gate of every privileged endpoint: the caller if can_ lets them use this right in this scope, else null, the
// refusal audited (capped). Not under the script lock: a flood of refusals never holds up the players' saves.
function gate_(token, right, action, scope){
  const who = caller_(token), sc = scope || INST_SCOPE_;
  if (can_(who, right, sc)) return who;
  if (!over_('auditdeny', AUDIT.DENY)) audit_(who ? who.id : '', action, sc, 'denied', '');
  return null;
}
// The two seats every instance keeps (decision 4 of docs/decisions/2026-11-26-roles-groups-assignments.md, Pierre
// 2026-11-26: the hard minimum is 1 + 1): an admin (the admin list, at the platform) and a manager (at the instance).
// The full bundle a manager holds at the instance (decision 3: a manager counts only with players, settings and grant;
// the admin list's grant counts).
const MGR_ = ['players', 'settings', 'grant'].map(r => r + '@' + INST_SCOPE_);
// The rights state the guard and the Audit's Before and After read (rightsWrite_), under the script lock: the live
// accounts (lower-case name -> {name, h}), the admin list ({k, h}), the roles ({id, n, rights, fixed}), the assignments
// ({g, k, name, role, scope, h}: roles.gs) and every membership ({g, k, h}).
function rightsState_(){
  const live = Object.create(null), gs = groupState_(), G = grants_();
  liveRows_().forEach(r => { live[lc_(r[0])] = {name: String(r[0]), h: String(r[6])}; });
  return {live: live,
    admins: G.filter(g => scopeOk_(g.role, g.scope)).map(g => ({k: g.name, h: g.h})),
    roles: gs.rs.roles.map(r => ({id: r.id, n: r.n, rights: r.rights.slice(), fixed: r.fixed ? 1 : 0})),
    asg: gs.rs.asg.map(a => ({g: a.g, k: a.k, name: a.name, role: a.role, scope: a.scope, h: a.h})),
    mem: gs.rows.map(r => ({g: r[0], k: lc_(r[1]), h: r[2]}))};
}
// The "right@scope" entries an assignment gives in a state (none for a role it does not hold), and a group's: those of
// its assignments.
const asgGives_ = (st, a) => { const r = roleOf_(st, a.role); return r ? asgEntries_(r.rights, a.scope) : []; };
const groupGives_ = (st, g) => rightsOf_(st.asg.filter(a => a.g === g).map(a => asgGives_(st, a).join(',')).join(','));
// Does a group hold a role in a state?
const groupHolds_ = (st, g) => st.asg.some(a => a.g === g && !!roleOf_(st, a.role));
// An account's rights in a state: its own assignments under its code hash and those of the groups it is in under it,
// its place on the admin list 'admin@platform'. rightsOf_'s order; none for an account that is not live.
function effOf_(st, k){
  const L = st.live[k];
  if (!L) return [];
  const mine = Object.create(null);
  st.mem.forEach(m => { if (m.k === k && m.h === L.h) mine[m.g] = 1; });
  const out = rightsOf_(st.asg.filter(a => (a.g ? mine[a.g] : a.k === k && a.h === L.h)).map(a => asgGives_(st, a).join(',')).join(','));
  return st.admins.some(a => a.k === k && a.h === L.h) ? out.concat(['admin@platform']) : out;
}
const effText_ = L => L.join(',') || '-';
// The seats' holders in a state, counted by effect (the 2026-11-26 studies, §3 and §5): admins, live accounts on the
// admin list under their code; managers, live accounts holding MGR_. Never the token: it is the way back, not a holder.
function seatsOf_(st){
  const n = {admin: 0, manager: 0};
  Object.keys(st.live).forEach(k => {
    const e = effOf_(st, k), a = e.indexOf('admin@platform') >= 0;
    if (a) n.admin++;
    if (MGR_.every(x => e.indexOf(x) >= 0 || a && x === MGR_[2])) n.manager++;
  });
  return n;
}
// One step of a rights change applied to a state (a copy: rightsWrite_ simulates the whole change before it writes).
function stepApply_(st, x){
  const k = lc_(x.name);
  if (x.t === 'admin') { st.admins = st.admins.filter(a => a.k !== k); if (x.on) st.admins.push({k: k, h: String(x.h)}); }
  else if (x.t === 'mem') { st.mem = st.mem.filter(m => !(m.g === x.g && m.k === k)); if (x.on) st.mem.push({g: x.g, k: k, h: String(x.h)}); }
  else if (x.t === 'asg') {
    st.asg = st.asg.filter(a => !(a.role === x.role && (x.g ? a.g === x.g : !a.g && a.k === k)));
    if (x.on) st.asg.push({g: x.g || '', k: x.g ? '' : k, name: x.g ? '' : String(x.name), role: x.role, scope: x.scope, h: x.g ? '' : String(x.h)});
  } else if (x.t === 'role') {
    const i = st.roles.findIndex(r => r.id === x.id), r = x.to ? {id: x.id, n: x.to.n, rights: x.to.rights.slice(), fixed: x.fixed ? 1 : 0} : null;
    st.roles = st.roles.slice();
    if (i >= 0 && r) st.roles[i] = r; else if (i >= 0) st.roles.splice(i, 1); else if (r) st.roles.push(r);
  }
  return st;
}
const stateCopy_ = st => ({live: st.live, admins: st.admins.slice(), roles: st.roles.slice(), asg: st.asg.slice(), mem: st.mem.slice()});
// What a confirmation is bound to: the rights state, its accounts' code hashes included (any change to a right, a role,
// an assignment, a membership or a holder's code gives another key).
function stateKey_(st){
  const ks = Object.create(null);
  st.admins.concat(st.mem, st.asg.filter(a => a.k)).forEach(x => (ks[x.k] = 1));
  return JSON.stringify([st.admins, st.roles.map(r => [r.id, r.n, r.rights]), st.asg.map(a => [a.g, a.k, a.role, a.scope, a.h]), st.mem,
    Object.keys(ks).sort().map(k => [k, st.live[k] ? st.live[k].h : ''])]);
}
// A confirmation bound to the exact state previewed (decision 7, Astra's third risk): a keyed hash of the caller, the
// request (what), the script's version, the rights state (stateKey_) and its expiry, CONFIRM_MS after the preview.
// confirmOk_ answers '' for a confirmation that still matches, else a new one for the request to be sent again with:
// anything changed since (a right, a member, a code, the version), or expired, asks for a new preview. Under the script
// lock (the caller holds it).
const CONFIRM_MS = 5 * 60e3;
const confirmSig_ = (who, what, exp) => exp + '.' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
  anonSalt_() + '|confirm|' + who.id + '|' + what + '|' + VERSION + '|' + exp + '|' + stateKey_(rightsState_()))).replace(/[+/=]/g, '').slice(0, 24);
function confirmOk_(tok, who, what){
  const m = /^(\d{13})\.[A-Za-z0-9]{24}$/.exec(String(tok || '')), now = Date.now();
  if (m && Number(m[1]) >= now && Number(m[1]) <= now + CONFIRM_MS && confirmSig_(who, what, m[1]) === String(tok)) return '';
  return confirmSig_(who, what, String(now + CONFIRM_MS));
}
// The successor a removal names (p.heir: an account's name) to take, in the same write, the seat it would empty
// (decision 4: a handover, never an empty seat), once p.confirm is the confirmation of this request (what) and of the
// state previewed (confirmOk_). Returns null (none named), {name, h}, or the answer: {ok: false, error: 'user' |
// 'archived'} or {ok: false, error: 'confirm', confirm, heir: its audit id} (send it again with that confirm). Under the
// script lock (the caller holds it).
function heirOf_(p, who, what){
  if (p.heir === undefined) return null;
  const ra = sheet_('RAs', HEAD), n = String(p.heir || '').trim().slice(0, 40), r = n ? find_(ra, n) : 0, row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null;
  if (!row) return {ok: false, error: 'user'};
  if (archived_(row)) return {ok: false, error: 'archived'};
  // Bound to the successor's account, not its name only (acctKey_), so a name archived or deleted and taken again since
  // the preview, or a code changed, asks for a new confirmation.
  const tok = confirmOk_(p.confirm, who, what + ' heir ' + acctKey_(row));
  return tok ? {ok: false, error: 'confirm', confirm: tok, heir: auid_(String(row[0]))} : {name: String(row[0]), h: String(row[6])};
}
// An account as a confirmation names it (heirOf_'s what): its name, its audit id (one per account lifetime) and its
// code hash, from its RAs row.
const acctKey_ = row => lc_(row[0]) + ' ' + auid_(String(row[0])) + ' ' + hcell_(row[6]);
// An answer thrown out of the script lock (rightsWrite_'s stops): doPost answers it as it is (fail_).
const answerErr_ = (o, what) => { const e = new Error(what); e.answer = o; return e; };
// The one write of every rights change (docs/decisions/2026-11-21-groups-by-scope.md, revised by
// docs/decisions/2026-11-26-roles-groups-assignments.md and its amendment of 2026-12-04): the only code that writes the
// admin list (the Roles tab), the roles (the Role defs tab), the assignments (the Assignments tab) and the memberships of
// the groups that hold a role (the Groups tab) (tests/rightswrite.test.js checks every write). Under the script lock
// (the caller holds it).
// - One write (decision 2): the change is simulated first (stepApply_), then written, then its Audit rows in one write
//   of the tab; when those rows cannot be written, the change is taken back and the request answers an error: no change
//   stays without its rows. A try stopped between the two (the script killed) leaves a change without its row: the
//   retry finds it (grantAudited_, joinsAudited_, auditLast_) and writes that row 'ok'. The rows go after the tab's last
//   row in one setValues; every other Audit write takes the same script lock (audit_), so none comes in between to be
//   overwritten.
// - Its rows say who (by: the caller's id, 'script' for the migrations), what (Action), when (Time), at which scope
//   (Scope: the right's, an assignment's, a group's for a membership, the instance's for a role), about whom (Target id:
//   an account's audit id auid_, a group's id, a role's id) and, in Before and After, the account's rights (effOf_:
//   every right it holds, '-' for none), the group's (the rights its roles give it) or the role's ('<name>: <rights>').
//   An account's last such row tells what it could do from then ('grant', 'revoke', 'join', 'leave', 'assign',
//   'unassign' and 'rights (via <group or role id>)' rows, Result 'ok', and the roles migration's 'snapshot'; never a
//   stop row, a role's or a group's).
// - The guard (decision 4): a change that would take a seat (seatsOf_: admins, managers) from one holder or more to
//   none stops, nothing written but its row (Result 'last', Before and After the counts), and answers {ok: false,
//   error: 'last', seat: 'admin' | 'manager' | 'admin,manager'}. op.heir {name, h} (heirOf_) hands the seat over in the
//   same write: the heir is put on the admin list (the admin's seat), or in one group whose roles give all of MGR_
//   (the manager's; the instance's Managers r:owner first), first ('(handover)'), then the change is made; error 'heir'
//   when that would still leave the seat empty (no such group, or the heir is the account removed). A player's own delete (op.own) is never stopped (Pierre, 2026-11-30, Q-b): the seat stays empty, a
//   row 'seat <seat> empty (self)' (Result 'vacant'), a Deploy log line and an Alerts line say so, and the token fills
//   it. (Standbys were cut under rule W27, 2026-11-30; a later PR may bring them with the Roles page.)
// op, one of:
// - {admin: true | false, name, h, self, why}: the account on (bound to the code hash h) or off the admin list
//   ('grant admin', 'revoke admin', at the platform);
// - {join: group id, name, h, self, why, at}: a member of a group that holds a role, bound to the code hash h ('join
//   <group id>'; at: its Added, now by default). A member whose code changed since is bound to h;
// - {leave: group id, name, self, why}: out of that group ('leave <group id>');
// - {asg: role id, g: group id | name and h, scope, off, self, why}: the role given to a group or to one account bound
//   to its code hash h, at scope (asgScope_; again: its scope changes), or taken (off) ('assign <role> <group id or
//   audit id>', 'unassign …'), then 'rights (via <group id>)' for each member whose rights change;
// - {role: role id, to: {n, rights: [right ids]} | null, at}: a role made, renamed or its rights changed, or dropped
//   (none holds it) ('role <id>', Before and After '<name>: <rights>'), then 'rights (via <role id>)' for each account
//   whose rights change (Q5a). Never the fixed Manager;
// - {group: group id, to: ["right@scope"]}: a group's rights as the Groups page sends them (rightsIn_'s list, one
//   scope: groupScope_; Q4, until the Roles page): its own role, the one only it holds, made, edited (its rights and its
//   assignment's scope) or, for none, its assignments taken; any other change answers {ok: false, error: 'moved'}
//   (a group holding the fixed Manager, a role it shares, several roles): the roles' requests make it;
// - {removed: name, own}: an account removed from normal operation (deleteAccount_, a merge's from, an archive; rule
//   D7): its memberships of the groups that hold a role ('leave … (account removed)'), its own roles ('unassign …
//   (account removed)'), its place on the admin list ('revoke admin (account removed)') and its rows of the Roles
//   tab's record go, never to another account. own: the player's own delete (selfDelete_);
// - {migrate: rolesPlan_'s plan, old: name -> rights}: the roles migration (roles.gs), its rows by 'script'.
// heir: {name, h} (heirOf_), on any change that can empty a seat.
// why: '(self)' for the caller's own account (self), '(migration)', '(account removed)'. Returns the Result ('ok',
// 'held' or 'none': nothing to change), for removed the ids of the groups it left, for migrate how many accounts hold
// a right.
function rightsWrite_(by, op){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), st0 = rightsState_(), idm = Object.create(null);
  // An account's ids: its audit id (Target id), and its anonymous id too for the rows written before audit ids.
  const ids = name => { const k = lc_(name); if (!idm[k]) idm[k] = [auid_(name), aid_(name)].filter(Boolean); return idm[k]; };
  const why = o => (o.self ? ' (self)' : '') + (o.why ? ' (' + o.why + ')' : '');
  // A group's scope as its rows say it: its rights' scope, each of them for rights at several, the instance's for none.
  const scopeIn = L => L.map(e => e.split('@')[1]).filter((s, i, a) => a.indexOf(s) === i).join(',') || INST_SCOPE_;
  const groupOk = g => { if (!gdefRows_().some(x => String(x[0]) === g)) throw new Error(g + ': no such group'); };
  // The migration starts from no role and no assignment (rightsState_ reads its plan until it ran), so its rows say
  // what each one gives.
  let base = op.migrate !== undefined ? Object.assign(stateCopy_(st0), {roles: [], asg: []}) : st0;
  const AU = auditRows_(), roleText = r => (r ? r.n + ': ' + (r.rights.join(',') || '-') : '-');
  // A group's assignments and their roles as their last Audit rows say them (one baseline, so a try stopped between its
  // writes and its rows, whatever it wrote, is finished from the state last audited): each role's last 'ok' assign or
  // unassign row about the group (its Scope), and each such role's last 'role' row (its After; a fixed role as it is).
  const audited = gid => {
    const L = Object.create(null);
    AU.forEach(v => { const m = /^(assign|unassign) (\S+)/.exec(String(v[0])); if (m && String(v[2]) === 'ok' && idIn_(v[3], [gid])) L[m[2]] = m[1] === 'assign' ? asgScope_(v[1]) : ''; });
    let w = stateCopy_(st0);
    w.asg = w.asg.filter(a => a.g !== gid).concat(Object.keys(L).filter(r => L[r]).map(r => ({g: gid, k: '', name: '', role: r, scope: L[r], h: ''})));
    Object.keys(L).forEach(r => {
      const x = roleOf_(w, r), l = x && !x.fixed ? auditLast_(AU, new RegExp('^role ' + r + '( |$)'), [r]) : null, m = l ? /^([^]*): ([^:]*)$/.exec(String(l[5])) : null;
      if (m) w = stepApply_(w, {t: 'role', id: r, to: m[2] === '-' ? null : {n: m[1], rights: roleRightsOf_(m[2])}});
    });
    return w;
  };
  // A group's assignments and their roles, to compare two states.
  const groupKey = (st, gid) => JSON.stringify(st.asg.filter(a => a.g === gid).map(a => { const r = roleOf_(st, a.role); return [a.role, a.scope, r ? r.n : '', r ? r.rights : []]; })
    .sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0)));
  const steps = [];
  let removedFrom = null, via = '';
  const asgStep = (r, g, name, h, sc, off, o) => ({t: 'asg', on: !off, g: g, name: g ? '' : String(name), h: h, role: r, scope: off ? '' : sc,
    act: (off ? 'unassign ' : 'assign ') + r + ' ' + (g || ids(name)[0] || '') + why(o || {})});
  if (op.admin !== undefined) steps.push({t: 'admin', on: !!op.admin, name: String(op.name), h: op.h, act: (op.admin ? 'grant' : 'revoke') + ' admin' + why(op)});
  else if (op.join !== undefined) {
    const gid = String(op.join);
    if (!groupHolds_(st0, gid)) throw new Error('join ' + gid + ': not a group that holds a role');
    steps.push({t: 'mem', on: true, g: gid, name: String(op.name), h: op.h, at: op.at, mig: op.why === 'migration', act: 'join ' + gid + why(op)});
  } else if (op.leave !== undefined) steps.push({t: 'mem', on: false, g: String(op.leave), name: String(op.name), act: 'leave ' + String(op.leave) + why(op)});
  else if (op.asg !== undefined) {
    const r = roleOf_(st0, String(op.asg)), g = op.g ? String(op.g) : '', sc = op.off ? '' : asgScope_(op.scope);
    if (!r) throw new Error('assign ' + op.asg + ': no such role');
    if (g) groupOk(g);
    if (!op.off && (!sc || !asgScopeFits_(r.rights, sc))) throw new Error('assign ' + r.id + ': not a scope it takes');
    steps.push(asgStep(r.id, g, op.name, op.h, sc, op.off, op));
    via = g;
  } else if (op.role !== undefined) {
    const id = String(op.role), cur = roleOf_(st0, id), to = op.to ? {n: gname_(op.to.n), rights: roleRightsOf_((op.to.rights || []).join(','))} : null;
    if (!roleIdOk_(id) || cur && cur.fixed || fixedRole_(id)) throw new Error('role ' + id + ': ' + (cur ? 'fixed' : 'not a role id'));
    if (op.to && (!to.n || !to.rights.length || to.rights.join(',') !== (op.to.rights || []).join(','))) throw new Error('role ' + id + ': not a name and rights');
    if (!to && st0.asg.some(a => a.role === id)) throw new Error('role ' + id + ': held');
    if (to && st0.asg.some(a => a.role === id && !asgScopeFits_(to.rights, a.scope))) throw new Error('role ' + id + ': not a scope it takes');
    steps.push({t: 'role', id: id, to: to, at: op.at, act: 'role ' + id + why(op)});
    via = id;
  } else if (op.group !== undefined) {
    // A group's rights as the Groups page sends them (Q4): its own role made, edited or taken.
    const gid = String(op.group), to = Array.isArray(op.to) && op.to.every(e => rightParse_(e)) ? rightsOf_(op.to.join(',')) : null;
    groupOk(gid);
    if (!to || groupScope_(to) === null) throw new Error('rights ' + gid + ': not one scope of known rights');
    const mine = st0.asg.filter(a => a.g === gid), now = groupGives_(st0, gid), R = roleRightsOf_(to.map(e => e.split('@')[0]).join(',')), sc = groupScope_(to);
    const own = a => { const r = roleOf_(st0, a.role); return r && !r.fixed && !st0.asg.some(b => b !== a && b.role === a.role); };
    via = gid;
    // Its rights as they are, and as its last rows say: nothing to change, no row. Otherwise the change starts from the
    // state last audited (a try stopped before its rows is finished as a change: its rows, its members' too).
    const aud = audited(gid);
    if (now.join(',') === to.join(',') && groupKey(aud, gid) === groupKey(st0, gid)) return 'held';
    base = aud;
    // An assignment its last rows give that the tab no longer holds: its unassign row first.
    if (to.length) aud.asg.filter(a => a.g === gid && !mine.some(m => m.role === a.role)).forEach(a => steps.push(asgStep(a.role, gid, '', '', '', true, op)));
    if (!to.length) aud.asg.filter(a => a.g === gid).concat(mine).map(a => a.role).filter((r, i, a) => a.indexOf(r) === i)
      .forEach(r => steps.push(asgStep(r, gid, '', '', '', true, op)));
    else if (!mine.length) {
      const o = Object.prototype.hasOwnProperty.call(ROLE_OF_GROUP, gid) ? ROLE_OF_GROUP[gid] : null;  // the seed's groups (rightsGroup_)
      const d = gdefRows_().find(x => String(x[0]) === gid), id = o && !roleOf_(st0, o.id) ? o.id : 'ro:' + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
      steps.push({t: 'role', id: id, to: {n: roleNameFree_(st0.roles, o ? o.n : String(d[1]) + ' rights'), rights: R}, act: 'role ' + id + why(op)});
      steps.push(asgStep(id, gid, '', '', sc, false, op));
    } else if (mine.length === 1 && own(mine[0])) {
      // Its role's rights, then its assignment's scope, each only when it changes (or was written without its row).
      const r = roleOf_(st0, mine[0].role), lr = auditLast_(AU, new RegExp('^role ' + r.id + '( |$)'), [r.id]), la = auditLast_(AU, new RegExp('^(assign|unassign) ' + r.id + '( |$)'), [gid]);
      if (r.rights.join(',') !== R.join(',') || !lr || String(lr[5]) !== roleText(r)) steps.push({t: 'role', id: r.id, to: {n: r.n, rights: R}, act: 'role ' + r.id + why(op)});
      if (mine[0].scope !== sc || !la || !/^assign /.test(String(la[0])) || asgScope_(la[1]) !== sc) steps.push(asgStep(r.id, gid, '', '', sc, false, op));
    } else if (mine.length === 1 && now.join(',') === to.join(',')) steps.push(asgStep(mine[0].role, gid, '', '', mine[0].scope, false, op));
    else if (now.join(',') !== to.join(',')) throw answerErr_({ok: false, error: 'moved'}, 'rights ' + gid + ': moved to its roles');
  } else if (op.removed !== undefined) {
    const name = String(op.removed), k = lc_(name), I = ids(name), o = {name: name, why: 'account removed'}, R = Object.create(null);
    st0.asg.forEach(a => { if (a.g) R[a.g] = 1; });
    // Its memberships, and those a try stopped before their row already took away.
    removedFrom = [];
    st0.mem.forEach(m => { if (R[m.g] && m.k === k && removedFrom.indexOf(m.g) < 0) removedFrom.push(m.g); });
    Object.keys(joinsAudited_(I)).forEach(g => { if (removedFrom.indexOf(g) < 0) removedFrom.push(g); });
    removedFrom.forEach(g => steps.push({t: 'mem', on: false, g: g, name: name, act: 'leave ' + g + why(o)}));
    // Its own roles, and those a try stopped before their row already took away.
    const mineR = [], last = Object.create(null);
    st0.asg.forEach(a => { if (!a.g && a.k === k && mineR.indexOf(a.role) < 0) mineR.push(a.role); });
    auditRows_().forEach(v => { const m = /^(assign|unassign) (\S+)/.exec(String(v[0])); if (m && String(v[2]) === 'ok' && idIn_(v[3], I)) last[m[2]] = m[1]; });
    Object.keys(last).forEach(r => { if (last[r] === 'assign' && mineR.indexOf(r) < 0 && roleOf_(st0, r)) mineR.push(r); });
    mineR.forEach(r => steps.push(asgStep(r, '', name, '', '', true, o)));
    if (st0.admins.some(a => a.k === k) || grantAudited_('admin', 'platform', I)) steps.push({t: 'admin', on: false, name: name, act: 'revoke admin' + why(o)});
    steps.push({t: 'record', name: name, act: 'remove' + why(o)});  // the record of its roles before the groups, its rows left
  } else if (op.cell !== undefined) {
    // rights-migration: the Rights cell of a group it made, written before the roles migration reads it (no row: a role
    // group's rights from it were never audited), never after (the cell is then read by nothing).
    if (rolesMigrated_()) throw new Error('rights ' + op.cell + ': the Rights cell is read by nothing since the roles migration');
    groupOk(String(op.cell));
    steps.push({t: 'cell', g: String(op.cell), to: rightsOf_(op.to.join(',')), act: 'rights ' + op.cell});
  } else if (op.migrate !== undefined) {
    // The fixed Manager's row only when a group holds it (rolesRead_ knows it without one).
    op.migrate.roles.filter(r => !r.fixed || op.migrate.asg.some(a => a.role === r.id)).forEach(r => steps.push({t: 'role', id: r.id, to: {n: r.n, rights: r.rights.slice()}, at: r.at, fixed: r.fixed, mig: true, act: 'role ' + r.id + ' (migration)'}));
    op.migrate.asg.forEach(a => steps.push(Object.assign(asgStep(a.role, a.g, '', '', a.scope, false, {why: 'migration'}), {at: a.at, mig: true})));
  } else throw new Error('rightsWrite_: no such change');
  if (!steps.length && op.migrate === undefined) return 'held';  // a group's rights as they are
  const main = steps.slice();

  // The guard: the whole change simulated; a seat it would empty is handed over, or the change stops.
  const sim = () => steps.reduce(stepApply_, stateCopy_(base)), s0 = seatsOf_(st0);
  const lost = s1 => Object.keys(s0).filter(x => s0[x] > 0 && s1[x] === 0);
  // The roles migration changes nobody's rights: checked on the whole of it before anything is written.
  if (op.migrate !== undefined) {
    const s1 = sim(), off = Object.keys(st0.live).filter(k => effText_(effOf_(s1, k)) !== effText_(op.old[k] || []));
    if (off.length) { roleLog_('the roles migration would change the rights of ' + off.length + ' account' + (off.length === 1 ? '' : 's') + ': nothing written'); throw new Error('roles migration: the rights of ' + off.length + ' account(s) would change; nothing written'); }
  }
  let L = lost(seatsOf_(sim()));
  const gone = op.removed !== undefined ? lc_(op.removed) : '';
  // The heir (an admin's handover; never the account removed, whose cleanup would take the seat away again): the admin
  // list for the admin's seat, one group whose roles give all of MGR_ for the manager's (r:owner first); otherwise 'heir'.
  const to = op.heir && !op.own && lc_(op.heir.name) !== gone ? op.heir : null;
  if (L.length && to) {
    const pre = [], after = sim();
    L.forEach(seat => {
      if (seat === 'admin') return pre.push({t: 'admin', on: true, name: to.name, h: to.h, act: 'grant admin (handover)'});
      const d = after.asg.filter(a => a.g).map(a => a.g).filter((g, i, a) => a.indexOf(g) === i && MGR_.every(x => groupGives_(after, g).indexOf(x) >= 0))
        .sort((a, b) => (b === 'r:owner') - (a === 'r:owner'))[0];
      if (d) pre.push({t: 'mem', on: true, g: d, name: to.name, h: to.h, act: 'join ' + d + ' (handover)'});
    });
    steps.unshift.apply(steps, pre);  // the successor first: the seat is never empty
    L = lost(seatsOf_(sim()));
  }
  const first = main[0] || {act: 'snapshot (migration)'}, tgt = first.t === 'role' ? first.id : first.t === 'asg' && first.g ? first.g : first.name ? ids(first.name)[0] || '' : '';
  const counts = (n, xs) => xs.map(x => x + 's ' + (n ? s0[x] : 0)).join(', ');
  if (L.length && !op.own) {
    const act = op.removed !== undefined ? 'remove' + why({why: 'account removed'}) : first.act;
    auditHeld_(by, act, L.indexOf('manager') >= 0 ? INST_SCOPE_ : 'platform', op.heir ? 'heir' : 'last', tgt, counts(1, L), counts(0, L));
    throw answerErr_({ok: false, error: op.heir ? 'heir' : 'last', seat: L.join(',')}, (op.heir ? 'heir' : 'last') + ' ' + L.join(','));
  }

  // The writes, each with what takes it back; then the rows, in one write of the Audit tab.
  const undo = [], rows = [];
  const TABS = {[ROLES.TAB]: () => sheet_(ROLES.TAB, ROLES.HEAD), [GROUPS.TAB]: groupsTab_, [GDEF.TAB]: gdefTab_, [ROLE.TAB]: roleTab_, [ASG.TAB]: asgTab_};
  const tab = n => TABS[n]();
  const W = {[ROLES.TAB]: ROLES.HEAD.length, [GROUPS.TAB]: GROUPS.HEAD.length, [GDEF.TAB]: GDEF.HEAD.length, [ROLE.TAB]: ROLE.HEAD.length, [ASG.TAB]: ASG.HEAD.length};
  const plain = v => (typeof v === 'string' ? safe_(v) : v);
  const rowsOf = n => { const sh = ss.getSheetByName(n); return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, W[n]).getValues() : []; };
  // The row of tab n that key(row) names, from the bottom (0: none): rows move as others go, so a row is found by its key.
  const rowOf = (n, key, want) => { const v = rowsOf(n);
    for (let i = v.length - 1; i >= 0; i--) if (key(v[i]) === want) return i + 2; return 0; };
  // A row added or put back is appended (appendRow grows a full tab's grid; deleteRow shrinks it, so a range past the
  // last row could fall outside it).
  const add = (n, vals, key) => { tab(n).appendRow(vals);
    undo.push(() => { const r = rowOf(n, key, key(vals.map(x => (typeof x === 'string' ? x.replace(/^'/, '') : x)))); if (r) tab(n).deleteRow(r); }); };
  const drop = (n, r) => { const sh = tab(n), v = sh.getRange(r, 1, 1, W[n]).getValues()[0]; sh.deleteRow(r);
    undo.push(() => tab(n).appendRow(v.map(plain))); };
  const set = (n, key, want, c, val) => { const r = rowOf(n, key, want), sh = tab(n), old = sh.getRange(r, c).getValue(); sh.getRange(r, c).setValue(val);
    undo.push(() => { const r2 = rowOf(n, key, want); if (r2) tab(n).getRange(r2, c).setValue(plain(old)); }); };
  const rkey = v => lc_(v[0]) + '|' + String(v[1]) + '|' + String(v[2]) + '|' + hcell_(v[4]), gkey = v => String(v[0]) + '|' + lc_(v[1]);
  const okey = v => String(v[0]), akey = v => (hcell_(v[4]) ? 'a ' + lc_(v[0]) : 'g ' + String(v[0])) + '|' + String(v[1]);
  const row = (act, scope, out, target, b, a) => rows.push(auditRow_(by, act, scope, out, target, b, a));
  // An account's rights after its last row of this change (an account row, or the handover's): the rows 'rights (via
  // …)' at the end say what changed for it since.
  const seen = Object.create(null);
  let cur = stateCopy_(base), result = '';
  const exec = x => {
    const k = lc_(x.name), I = x.name ? ids(x.name) : [], b = effOf_(cur, k);
    let out = 'ok';
    if (x.t === 'cell') {  // rights-migration
      const G = gdefRows_(), gi = G.findIndex(r => String(r[0]) === x.g);
      if (String(G[gi][6] == null ? '' : G[gi][6]) !== x.to.join(', ')) set(GDEF.TAB, v => String(v[0]), x.g, 7, x.to.join(', '));
      return out;
    }
    if (x.t === 'record') {
      // Its rows of the Roles tab's record, and any Assignments row of its name a hand wrote (rolesRead_ reads them).
      const v = rowsOf(ROLES.TAB);
      for (let i = v.length - 1; i >= 0; i--) if (lc_(v[i][0]) === k) drop(ROLES.TAB, i + 2);
      const A = rowsOf(ASG.TAB);
      for (let i = A.length - 1; i >= 0; i--) if (hcell_(A[i][4]) && lc_(A[i][0]) === k) drop(ASG.TAB, i + 2);
      return '';
    }
    if (x.t === 'admin') {
      const role = 'admin', scope = 'platform';
      const v = rowsOf(ROLES.TAB), mine = v.map((r, i) => [r, i + 2]).filter(([r]) => lc_(r[0]) === k && String(r[1]) === role && String(r[2]) === scope);
      if (x.on) {
        const held = mine.some(([r]) => hcell_(r[4]) === String(x.h));
        out = held && grantAudited_('admin', 'platform', I) ? 'held' : 'ok';
        if (!held) add(ROLES.TAB, [safe_(x.name), role, scope, new Date(), safe_(x.h)], rkey);
      } else {
        mine.reverse().forEach(([, r]) => drop(ROLES.TAB, r));
        out = mine.length || grantAudited_('admin', 'platform', I) ? 'ok' : 'none';
      }
      stepApply_(cur, x);
      row(x.act, scope, out, I[0] || '', effText_(b), effText_(seen[k] = effOf_(cur, k)));
      return out;
    }
    if (x.t === 'mem') {
      const scope = scopeIn(groupGives_(cur, x.g)), G = groupRows_(), at = G.findIndex(r => String(r[0]) === x.g && lc_(r[1]) === k);
      if (x.on) {
        const held = at >= 0 && hcell_(G[at][3]) === String(x.h);
        out = held && joinAudited_(x.g, I) ? 'held' : 'ok';
        if (out === 'held' && x.mig) return out;  // a second try of the migration writes nothing more
        if (at >= 0 && !held) set(GROUPS.TAB, gkey, x.g + '|' + k, 4, safe_(x.h));
        else if (at < 0) add(GROUPS.TAB, [x.g, safe_(x.name), new Date(x.at || Date.now()), safe_(x.h)], gkey);
      } else {
        let n = 0;
        for (let i = G.length - 1; i >= 0; i--) if (String(G[i][0]) === x.g && lc_(G[i][1]) === k) { drop(GROUPS.TAB, i + 2); n++; }
        out = n || joinAudited_(x.g, I) ? 'ok' : 'none';
      }
      stepApply_(cur, x);
      row(x.act, scope, out, I[0] || '', effText_(b), effText_(seen[k] = effOf_(cur, k)));
      return out;
    }
    if (x.t === 'asg') {
      // A group's assignment or an account's (its rows: a Code hash for an account, none for a group).
      const hid = x.g || I[0] || '', A = rowsOf(ASG.TAB).map((v, i) => [v, i + 2])
        .filter(([v]) => String(v[1]) === x.role && (x.g ? !hcell_(v[4]) && String(v[0]).replace(/^'/, '') === x.g : !!hcell_(v[4]) && lc_(v[0]) === k));
      const last = auditLast_(AU, new RegExp('^(assign|unassign) ' + x.role + '( |$)'), x.g ? [x.g] : I), was = !!last && /^assign /.test(String(last[0]));
      let before = x.g ? groupGives_(cur, x.g) : b;
      const sc0 = A.length ? asgScope_(A[0][0][2]) : '';
      if (x.on) {
        const same = A.length === 1 && sc0 === x.scope && (x.g ? true : hcell_(A[0][0][4]) === String(x.h));
        // Audited as it stands: its last row an assign at this scope.
        const wasAt = was && asgScope_(last[1]) === x.scope;
        out = same && wasAt ? 'held' : 'ok';
        if (out === 'held' && x.mig) return out;  // a second try of the migration writes nothing more
        if (same && !wasAt) {
          // Written by a try stopped before its rows: its rows now, from the state its last rows said (without it, or at
          // the scope its last row gave).
          let w = stepApply_(stateCopy_(cur), {t: 'asg', on: false, g: x.g, name: x.name, role: x.role});
          if (was && asgScope_(last[1])) w = stepApply_(w, {t: 'asg', on: true, g: x.g, name: x.name, h: x.h, role: x.role, scope: asgScope_(last[1])});
          before = x.g ? groupGives_(w, x.g) : effOf_(w, k);
          if (x.g) Object.keys(cur.live).forEach(k2 => { if (!seen[k2]) seen[k2] = effOf_(w, k2); });
        }
        if (!same) {
          A.slice().reverse().forEach(([, r]) => drop(ASG.TAB, r));
          add(ASG.TAB, [safe_(x.g || x.name), x.role, x.scope, new Date(x.at || Date.now()), x.g ? '' : safe_(x.h)], akey);
        }
      } else {
        A.slice().reverse().forEach(([, r]) => drop(ASG.TAB, r));
        out = A.length || was ? 'ok' : 'none';
      }
      stepApply_(cur, x);
      const after = x.g ? groupGives_(cur, x.g) : (seen[k] = effOf_(cur, k));
      row(x.act, x.scope || sc0 || INST_SCOPE_, out, hid, effText_(before), effText_(after));
      return out;
    }
    // A role: its row (the fixed Manager's written by the migration only), then the accounts whose rights change.
    const R = rowsOf(ROLE.TAB).map((v, i) => [v, i + 2]).filter(([v]) => String(v[0]) === x.id);
    const last = auditLast_(AU, new RegExp('^role ' + x.id + '( |$)'), [x.id]);
    let r0 = roleOf_(cur, x.id);
    if (x.to) {
      const same = R.length === 1 && String(R[0][0][1]) === x.to.n && roleRightsOf_(R[0][0][2]).join(',') === x.to.rights.join(',');
      out = same && last && String(last[5]) === roleText(x.to) ? 'held' : 'ok';
      if (out === 'held' && x.mig) return out;  // a second try of the migration writes nothing more
      if (same && out === 'ok' && !x.mig) {
        // Written by a try stopped before its rows: its rows now, from the role its last row said (none: made then), its
        // holders' too.
        const m = last ? /^([^]*): ([^:]*)$/.exec(String(last[5])) : null, was = m ? {n: m[1], rights: m[2] === '-' ? [] : roleRightsOf_(m[2])} : null;
        if (!last) r0 = null;
        if (was) {
          const w = stepApply_(stateCopy_(cur), {t: 'role', id: x.id, to: was.rights.length ? was : null});
          r0 = was.rights.length ? was : null;
          Object.keys(cur.live).forEach(k2 => { if (!seen[k2]) seen[k2] = effOf_(w, k2); });
        }
      }
      if (!same && R.length === 1) {
        if (String(R[0][0][1]) !== x.to.n) set(ROLE.TAB, okey, x.id, 2, safe_(x.to.n));
        if (roleRightsOf_(R[0][0][2]).join(',') !== x.to.rights.join(',') || String(R[0][0][2]) !== x.to.rights.join(', ')) set(ROLE.TAB, okey, x.id, 3, x.to.rights.join(', '));
      } else if (!same) {
        R.slice().reverse().forEach(([, r]) => drop(ROLE.TAB, r));
        add(ROLE.TAB, [x.id, safe_(x.to.n), x.to.rights.join(', '), new Date(x.at || Date.now())], okey);
      }
    } else {
      R.slice().reverse().forEach(([, r]) => drop(ROLE.TAB, r));
      out = R.length || last && String(last[5]) !== '-' ? 'ok' : 'none';
    }
    stepApply_(cur, x);
    row(x.act, INST_SCOPE_, out, x.id, roleText(r0), roleText(roleOf_(cur, x.id)));
    return out;
  };
  let stage = 'change', n = 0;
  try {
    steps.forEach(x => { const out = exec(x); if (x === main[0]) result = out; });
    // Every other account whose rights this change moved: a row each (a group's members, a role's holders).
    if (via) Object.keys(cur.live).forEach(k => {
      const b = seen[k] || effOf_(base, k), a = effOf_(cur, k);
      if (effText_(b) !== effText_(a)) row('rights (via ' + via + ')', /^ro:/.test(via) ? INST_SCOPE_ : scopeIn(groupGives_(cur, via).length ? groupGives_(cur, via) : groupGives_(base, via)), 'ok', ids(cur.live[k].name)[0] || '', effText_(b), effText_(a));
    });
    // The roles migration: one snapshot of each account holding a right (Q460 Q7), unless a try before wrote it.
    if (op.migrate !== undefined) Object.keys(cur.live).forEach(k => {
      const a = effOf_(cur, k), I = ids(cur.live[k].name);
      if (!a.length) return;
      n++;
      if (!auditLast_(AU, /^snapshot \(migration\)$/, I)) row('snapshot (migration)', INST_SCOPE_, 'ok', I[0] || '', effText_(op.old[k] || []), effText_(a));
    });
    // A player's own delete that empties a seat: the seat stays empty, said by its rows.
    L.forEach(x => row('seat ' + x + ' empty (self)', x === 'admin' ? 'platform' : INST_SCOPE_, 'vacant', tgt, counts(1, [x]), counts(0, [x])));
    stage = 'rows';
    // Under the script lock (the caller holds it), as every other Audit write is (audit_): no other request appends
    // between the rows' place and their write.
    if (rows.length) {
      const sh = auditTab_(), at = sh.getLastRow() + 1, extra = at + rows.length - 1 - sh.getMaxRows();
      if (extra > 0) sh.insertRowsAfter(sh.getMaxRows(), extra);  // getRange can't reach past the grid
      sh.getRange(at, 1, rows.length, AUDIT.HEAD.length).setValues(rows);
    }
  } catch (e) {
    const what = stage === 'rows' ? 'its Audit rows were not written' : 'it could not be written';
    roleLog_('rights change taken back, ' + (stage === 'rows' ? 'its Audit rows not written' : 'not written') + ' (' + first.act + '): ' + errText_(e));
    undo.reverse().forEach(f => { try { f(); } catch (x) { roleLog_('rights change not taken back (' + first.act + '): ' + errText_(x)); } });
    throw new Error(first.act + ': ' + what + '; nothing changed');
  }
  // Once the change and its rows are written: a seat left empty is also a Deploy log line and a line of the Alerts tab
  // (Pierre, 2026-11-30 11:28: «on peut laisser passer en mettant plein d'alertes»), one per delete, naming nobody
  // (readAlerts_ serves it as it is; the Audit rows name the account by its audit id). Neither fails the request.
  if (L.length) {
    const line = 'the ' + L.join(' and ') + ' seat left empty by a player\'s own delete';
    roleLog_(line + ': only the admin token can fill it');
    try { sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), 'rights: ' + line + '; only the admin token can fill it']); } catch (e) {}
  }
  return op.migrate !== undefined ? n : removedFrom || result;
}
// Is this account row the caller's own? An account caller's own account, or, with the token, the admin's (ADMIN_ACCT).
const selfOf_ = (who, row) => !!row && (who.token ? row[6] === adminAcct_() : lc_(who.name) === lc_(row[0]) && who.h === row[6]);
// The group of an instance role (ROLES.GROUP), found or made, holding its role (rightsWrite_, by: the caller's id): the
// Managers r:owner the fixed Manager, the Curators r:editor and the Trainers r:trainer their own (ROLE_OF_GROUP: Curator,
// Trainer), at the instance. One that exists without a role keeps none when its Audit rows say its rights were taken.
// Under the script lock.
function rightsGroup_(role, by){
  const gs = groupState_(), id = 'r:' + role, cur = gs.defs.find(d => d.id === id);
  if (!cur) { const sh = gdefTab_(); gdefPut_(sh, sh.getLastRow() + 1, rightsDef_(gs.defs, role, Date.now())); }
  if (!cur || !cur.rights.length && !auditLast_(auditRows_(), /^(unassign|rights|right[+-]) /, [id]))
    rightsWrite_(by, role === 'owner' ? {asg: MANAGER_, g: id, scope: INST_SCOPE_} : {group: id, to: rightsDef_([], role, 0).rights});
  return id;
}
// The group an instance role becomes: its id 'r:' and the role, its name ROLES.GROUP's (followed by " (rights)" when a
// group of that name exists), no board, no beta, the role's rights at the instance.
function rightsDef_(defs, role, at){
  const n = ROLES.GROUP[role], taken = defs.some(d => lc_(d.n) === lc_(n));
  return {id: 'r:' + role, n: taken ? n + ' (rights)' : n, board: 0, beta: '', at: at, rights: rightsOf_(ROLES.DEF[role].rights.map(r => r + '@' + INST_SCOPE_).join(','))};
}
// Pierre's rights, given once to the admin's account the first time the admin page reads the answer log with the token,
// signed in to it (answers_, its code checked): his place on the admin list and in the instance's Managers and Curators
// groups (ROLES.SEEDS), each through rightsWrite_. A property marks it done, so a revoke, a leave or a delete is never
// silently undone, and no other account ever gets it this way. Audited as self-grants by the token.
// The property is set only once every grant and membership has its Audit row; a try that failed is finished by the next
// one, which writes 'ok' for what the failed try wrote without its row.
function rolesSeed_(name, h, who){
  const pr = PropertiesService.getScriptProperties();
  if (pr.getProperty(ROLES.SEED)) return false;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return false;  // busy: the admin page's next read tries again
  try {
    if (pr.getProperty(ROLES.SEED) || adminAcct_() !== String(h)) return false;
    const ra = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), r = ra ? find_(ra, name) : 0,
      row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null;
    if (!row || row[6] !== h || archived_(row)) return false;
    groupsNow_();  // groups-migration
    rightsNow_();  // rights-migration
    rolesNow_();  // roles-migration
    rightsWrite_(who.id, {admin: true, name: String(row[0]), h: h, self: true});
    ROLES.SEEDS.forEach(role => rightsWrite_(who.id, {join: rightsGroup_(role, who.id), name: String(row[0]), h: h, self: true}));
    pr.setProperty(ROLES.SEED, String(Date.now()));
    return true;
  } finally { lock.releaseLock(); }
}
// The admin list, the roles and their assignments. POST {roles: 1, token} → {ok, grants: [{name, id, au, role, scope,
// since}], defs: [{id, n, rights, at, fixed}], asg: [{group | name and au, role, scope, since, off}]}: every admin
// account (the token sees names already; au: its audit id, the id the Audit tab names it by), every role (fixed: the
// Manager) and every assignment (off: an account's whose code changed since: no right until it is given again).
// POST {roleGrant: {account, role, scope}, token} → {ok, result: 'ok' | 'held'}; {roleRevoke: {…}, token} → {ok,
// result: 'ok' | 'none'}. role 'admin' at 'platform': the admin list. A revoke that would empty a seat answers 'last'
// (rightsWrite_); sent again with heir
// (the successor's name) it answers 'confirm' and its confirmation, then, with it, hands the seat over in the same write
// (heirOf_). Errors: token (the grant right at that scope), input (any other role or scope: an instance's rights are its
// roles'), user (no such account), archived, last, heir, confirm. Each goes through rightsWrite_, a self-grant marked
// "(self)": the account's own, or, with the token, the admin's account's (ADMIN_ACCT). The roles' own requests
// (roleMake, roleEdit, roleDrop, assign, unassign) are roleDo_'s (roles.gs). No page sends them yet (the Roles page
// will).
const roleOk_ = (role, scope) => scopeOk_(role, scope);
function roles_(p){
  if (p.roleMake || p.roleEdit || p.roleDrop || p.assign || p.unassign) return roleDo_(p);
  const g = p.roleGrant || p.roleRevoke, act = p.roleGrant ? 'grant' : 'revoke';
  if (!g) {
    if (!gate_(p.token, 'grant', 'roles')) return {ok: false, error: 'token'};
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ROLES.TAB), salt = anonSalt_();
    const rows = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().filter(r => r[0] && roleOk_(String(r[1]), String(r[2]))) : [];
    const rs = groupState_().rs, live = Object.create(null);
    liveRows_().forEach(r => (live[lc_(r[0])] = String(r[6])));
    return {ok: true, grants: rows.map(r => ({name: String(r[0]), id: aid_(String(r[0]), salt), au: auid_(String(r[0])), role: String(r[1]), scope: String(r[2]), since: new Date(r[3]).getTime() || 0})),
      defs: rs.roles.map(r => ({id: r.id, n: r.n, rights: r.rights, at: r.at, fixed: r.fixed ? 1 : 0})),
      asg: rs.asg.map(a => (a.g ? {group: a.g, role: a.role, scope: a.scope, since: a.at} : {name: a.name, au: auid_(a.name), role: a.role, scope: a.scope, since: a.at, off: live[a.k] === a.h ? 0 : 1}))};
  }
  if (typeof g !== 'object') return {ok: false, error: 'input'};
  const role = String(g.role || ''), scope = String(g.scope || ''), name = String(g.account || '').trim().slice(0, 40);
  if (!roleOk_(role, scope) || !name) return {ok: false, error: 'input'};
  const who = gate_(p.token, 'grant', act + ' ' + role, scope);
  if (!who) return {ok: false, error: 'token'};
  const lock = lock_();
  try {
    const ra = sheet_('RAs', HEAD), r = find_(ra, name), row = r ? ra.getRange(r, 1, 1, HEAD.length).getValues()[0] : null,
      self = selfOf_(who, row);
    const fail = e => (auditHeld_(who.id, act + ' ' + role + (self ? ' (self)' : ''), scope, e, auid_(name)), {ok: false, error: e});
    if (!row) return fail('user');
    if (archived_(row)) return fail('archived');
    const o = {name: String(row[0]), h: row[6], self: self};
    const heir = p.roleRevoke ? heirOf_(p, who, 'revoke admin ' + lc_(row[0])) : null;
    if (heir && heir.error) return heir;
    return {ok: true, result: rightsWrite_(who.id, Object.assign(o, {admin: !!p.roleGrant, heir: heir}))};
  } finally { lock.releaseLock(); }
}

