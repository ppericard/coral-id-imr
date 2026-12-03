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
// - the groups (Player groups below): a group carries an instance's rights (RIGHTS, each at the instance's scope), and a
//   member has them while the membership's code hash is the account's. Only the grant right changes a group's rights or
//   the members of a group that carries rights;
// - the admin list: the platform admin's accounts, kept apart from the groups (Admin is the one role across instances),
//   as the admin rows of the Roles tab (Account, Role 'admin', Scope 'platform', Since, Code hash), changed only by
//   roleGrant / roleRevoke, each audited. An admin holds the platform and grant at every scope (he may give himself an
//   instance's rights), never an instance's players or content without a group that carries them.
// The Roles tab's other rows are the record of the roles before the groups (the rights migration below), read by nothing.
// Every rights change goes through one write, rightsWrite_, with its Audit rows, and never leaves an instance without an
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
// The rights a group may carry, and their scopes (docs/decisions/2026-11-21-groups-by-scope.md, revised by
// docs/decisions/2026-11-26-roles-groups-assignments.md): every right at the instance (INST_SCOPE_), and the rights of
// RIGHTS_SUBJ (the Curators' and the Trainers') also at subjects of it ('subject:<id>', a CORE_.SUBJECTS id). A group's
// rights share one scope: the whole instance, or a list of subjects (groupScope_).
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
// whose code hash is h, then the admin list's rights and the union of the rights of the groups it is in under that hash.
// A right held at the instance holds at each of its subjects; one held at a subject holds there only, never at the
// instance nor at another subject. A scope scopeOf_ does not know gives nothing.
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
  return gs.defs.some(d => mine[d.id] && d.rights.some(e => want.indexOf(e) >= 0));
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
// before and after it (rightsWrite_: an account's rights, a group's rights; a guard's stop its seat counts), blank on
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
// The same for a group's rights: the rights of this group id as its Audit rows give them, in the fixed order. Its last
// 'ok' 'rights <group id>' row gives them all (its After; '-' for none); a 'right+' or 'right-' row after it (the rows
// written before Before and After, one per right) adds or takes one. A right with no row is the group's when it is a
// role group's (r:<role>, made with its role's rights without rows: the rights migration, rightsGroup_) and in that
// role's rights. A right the group holds without its row was saved by a try stopped before its row (rightsWrite_ writes
// the row then).
function rightsAudited_(gid){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(AUDIT.TAB), last = Object.create(null);
  const r = /^r:(.+)$/.exec(gid), role = r && Object.prototype.hasOwnProperty.call(ROLES.GROUP, r[1]) && roleDef_(r[1]) ? r[1] : '';
  let base = role ? rightsDef_([], role, 0).rights : [];
  // Action, Scope, Result, Target id, and Before and After once the tab has them (a tab of six columns has no such row)
  if (sh && sh.getLastRow() >= 2) sh.getRange(2, 3, sh.getLastRow() - 1, Math.max(4, Math.min(6, sh.getLastColumn() - 2))).getValues().forEach(v => {
    if (String(v[2]) !== 'ok' || String(v[3]).replace(/^'/, '') !== gid) return;
    const m = /^right([+-]) (\S+)$/.exec(String(v[0]));
    if (m) last[m[2]] = m[1];
    else if (String(v[0]) === 'rights ' + gid) { base = rightsOf_(String(v[5]) === '-' ? '' : v[5]); Object.keys(last).forEach(k => delete last[k]); }
  });
  return rightsOf_(base.filter(e => last[e] !== '-').concat(Object.keys(last).filter(e => last[e] === '+')).join(','));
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
// accounts (lower-case name -> {name, h}), the admin list ({k, h}), every group ({id, rights}) and every membership
// ({g, k, h}).
function rightsState_(){
  const live = Object.create(null), gs = groupState_(), G = grants_();
  liveRows_().forEach(r => { live[lc_(r[0])] = {name: String(r[0]), h: String(r[6])}; });
  return {live: live,
    admins: G.filter(g => scopeOk_(g.role, g.scope)).map(g => ({k: g.name, h: g.h})),
    defs: gs.defs.map(d => ({id: d.id, rights: d.rights.slice()})),
    mem: gs.rows.map(r => ({g: r[0], k: lc_(r[1]), h: r[2]}))};
}
// An account's rights in a state: its memberships under its code hash give their groups' rights, its place on the admin
// list 'admin@platform'. rightsOf_'s order; none for an account that is not live.
function effOf_(st, k){
  const L = st.live[k];
  if (!L) return [];
  const mine = Object.create(null);
  st.mem.forEach(m => { if (m.k === k && m.h === L.h) mine[m.g] = 1; });
  const out = rightsOf_(st.defs.filter(d => mine[d.id]).map(d => d.rights.join(',')).join(','));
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
  else if (x.t === 'grp') { const d = st.defs.find(d => d.id === x.g); if (d) d.rights = x.to.slice(); else st.defs.push({id: x.g, rights: x.to.slice()}); }
  return st;
}
const stateCopy_ = st => ({live: st.live, admins: st.admins.slice(), defs: st.defs.map(d => ({id: d.id, rights: d.rights.slice()})), mem: st.mem.slice()});
// What a confirmation is bound to: the rights state, its accounts' code hashes included (any change to a right, a
// membership or a holder's code gives another key).
function stateKey_(st){
  const ks = Object.create(null);
  st.admins.concat(st.mem).forEach(x => (ks[x.k] = 1));
  return JSON.stringify([st.admins, st.defs, st.mem, Object.keys(ks).sort().map(k => [k, st.live[k] ? st.live[k].h : ''])]);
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
// docs/decisions/2026-11-26-roles-groups-assignments.md): the only code that writes the admin list (the Roles tab), a
// group's Rights cell (the Group settings tab) and the memberships of the groups that carry rights (the
// Groups tab) (tests/rightswrite.test.js checks every write). Under the script lock (the caller holds it).
// - One write (decision 2): the change is simulated first (stepApply_), then written, then its Audit rows in one write
//   of the tab; when those rows cannot be written, the change is taken back and the request answers an error: no change
//   stays without its rows. A try stopped between the two (the script killed) leaves a change without its row: the
//   retry finds it (grantAudited_, joinsAudited_, rightsAudited_) and writes that row 'ok'. The rows go after the
//   tab's last row in one setValues; every other Audit write takes the same script lock (audit_), so none comes in
//   between to be overwritten.
// - Its rows say who (by: the caller's id, 'script' for the migration), what (Action), when (Time), at which scope
//   (Scope: the right's, a group's for a membership), about whom (Target id: an account's audit id auid_, or a group's
//   id) and, in Before and After, the account's rights (effOf_: every right it holds, '-' for none) or the group's.
//   An account's last such row tells what it could do from then ('grant', 'revoke', 'join', 'leave' and 'rights (via
//   <group id>)' rows, Result 'ok'; never a stop row).
// - The guard (decision 4): a change that would take a seat (seatsOf_: admins, managers) from one holder or more to
//   none stops, nothing written but its row (Result 'last', Before and After the counts), and answers {ok: false,
//   error: 'last', seat: 'admin' | 'manager' | 'admin,manager'}. op.heir {name, h} (heirOf_) hands the seat over in the
//   same write: the heir is put on the admin list (the admin's seat), or in one group holding all of MGR_ (the
//   manager's; the instance's Managers r:owner first), first ('(handover)'), then the change is made; error 'heir' when
//   that would still leave the seat empty (no such group, or the heir is the account removed). A player's own delete
//   (op.own) is never stopped (Pierre, 2026-11-30, Q-b): the seat stays empty, a row 'seat <seat> empty (self)'
//   (Result 'vacant'), a Deploy log line and an Alerts line say so, and the token fills it. (Standbys were cut under
//   rule W27, 2026-11-30; a later PR may bring them with the Roles page.)
// op, one of:
// - {admin: true | false, name, h, self, why}: the account on (bound to the code hash h) or off the admin list
//   ('grant admin', 'revoke admin', at the platform);
// - {join: group id, name, h, self, why, at}: a member of a group that carries rights, bound to the code hash h
//   ('join <group id>'; at: its Added, now by default). A member whose code changed since is bound to h;
// - {leave: group id, name, self, why}: out of that group ('leave <group id>');
// - {rights: group id, to: ["right@scope"]}: the group's rights (rightsIn_'s list, one scope: groupScope_): the row
//   'rights <group id>' (Before and After its rights: the mark rightsAudited_ reads; a role group's rights from the
//   migration count without one), then 'rights (via <group id>)' for each member whose rights change;
// - {removed: name, own}: an account removed from normal operation (deleteAccount_, a merge's from, an archive; rule
//   D7): its memberships of the groups that carry rights ('leave … (account removed)'), its place on the admin list
//   ('revoke admin (account removed)') and its rows of the Roles tab's record (none: they give nothing)
//   go, never to another account. own: the player's own delete (selfDelete_).
// heir: {name, h} (heirOf_), on any change that can empty a seat.
// why: '(self)' for the caller's own account (self), '(migration)', '(account removed)'. Returns the Result ('ok',
// 'held' or 'none': nothing to change), or for removed the ids of the groups it left.
function rightsWrite_(by, op){
  const ss = SpreadsheetApp.getActiveSpreadsheet(), st0 = rightsState_(), idm = Object.create(null);
  // An account's ids: its audit id (Target id), and its anonymous id too for the rows written before audit ids.
  const ids = name => { const k = lc_(name); if (!idm[k]) idm[k] = [auid_(name), aid_(name)].filter(Boolean); return idm[k]; };
  const why = o => (o.self ? ' (self)' : '') + (o.why ? ' (' + o.why + ')' : '');
  // A group's scope as its rows say it: its rights' scope, each of them for a cell that mixes them, the instance's for
  // a group that carries none.
  const scopeIn = L => L.map(e => e.split('@')[1]).filter((s, i, a) => a.indexOf(s) === i).join(',') || INST_SCOPE_;
  const rightsOfG = (st, g) => { const d = st.defs.find(d => d.id === g); return d ? d.rights : []; };
  const steps = [];
  let removedFrom = null;
  if (op.admin !== undefined) steps.push({t: 'admin', on: !!op.admin, name: String(op.name), h: op.h, act: (op.admin ? 'grant' : 'revoke') + ' admin' + why(op)});
  else if (op.join !== undefined) {
    const gid = String(op.join);
    if (!rightsOfG(st0, gid).length) throw new Error('join ' + gid + ': not a group that carries rights');
    steps.push({t: 'mem', on: true, g: gid, name: String(op.name), h: op.h, at: op.at, mig: op.why === 'migration', act: 'join ' + gid + why(op)});
  } else if (op.leave !== undefined) steps.push({t: 'mem', on: false, g: String(op.leave), name: String(op.name), act: 'leave ' + String(op.leave) + why(op)});
  else if (op.rights !== undefined) {
    const gid = String(op.rights);
    if (!gdefRows_().some(x => String(x[0]) === gid)) throw new Error('rights ' + gid + ': no such group');
    if (!Array.isArray(op.to) || op.to.some(e => !rightParse_(e)) || groupScope_(rightsOf_(op.to.join(','))) === null) throw new Error('rights ' + gid + ': not one scope of known rights');
    steps.push({t: 'grp', g: gid, to: rightsOf_(op.to.join(',')), act: 'rights ' + gid});
  } else if (op.removed !== undefined) {
    const name = String(op.removed), k = lc_(name), I = ids(name), o = {name: name, why: 'account removed'}, R = Object.create(null);
    st0.defs.forEach(d => { if (d.rights.length) R[d.id] = 1; });
    // Its memberships, and those a try stopped before their row already took away.
    removedFrom = [];
    st0.mem.forEach(m => { if (R[m.g] && m.k === k && removedFrom.indexOf(m.g) < 0) removedFrom.push(m.g); });
    Object.keys(joinsAudited_(I)).forEach(g => { if (removedFrom.indexOf(g) < 0) removedFrom.push(g); });
    removedFrom.forEach(g => steps.push({t: 'mem', on: false, g: g, name: name, act: 'leave ' + g + why(o)}));
    if (st0.admins.some(a => a.k === k) || grantAudited_('admin', 'platform', I)) steps.push({t: 'admin', on: false, name: name, act: 'revoke admin' + why(o)});
    steps.push({t: 'record', name: name, act: 'remove' + why(o)});  // the record of its roles before the groups
  } else throw new Error('rightsWrite_: no such change');
  const main = steps.slice();

  // The guard: the whole change simulated; a seat it would empty is handed over, or the change stops.
  const sim = () => steps.reduce(stepApply_, stateCopy_(st0)), s0 = seatsOf_(st0);
  const lost = s1 => Object.keys(s0).filter(x => s0[x] > 0 && s1[x] === 0);
  let L = lost(seatsOf_(sim()));
  const gone = op.removed !== undefined ? lc_(op.removed) : '';
  // The heir (an admin's handover; never the account removed, whose cleanup would take the seat away again): the admin
  // list for the admin's seat, one group holding all of MGR_ for the manager's (r:owner first); otherwise 'heir'.
  const to = op.heir && !op.own && lc_(op.heir.name) !== gone ? op.heir : null;
  if (L.length && to) {
    const pre = [], after = sim();
    L.forEach(seat => {
      if (seat === 'admin') return pre.push({t: 'admin', on: true, name: to.name, h: to.h, act: 'grant admin (handover)'});
      const d = after.defs.filter(d => MGR_.every(x => d.rights.indexOf(x) >= 0)).sort((a, b) => (b.id === 'r:owner') - (a.id === 'r:owner'))[0];
      if (d) pre.push({t: 'mem', on: true, g: d.id, name: to.name, h: to.h, act: 'join ' + d.id + ' (handover)'});
    });
    steps.unshift.apply(steps, pre);  // the successor first: the seat is never empty
    L = lost(seatsOf_(sim()));
  }
  const first = main[0], tgt = first.g && first.t === 'grp' ? first.g : first.name ? ids(first.name)[0] || '' : '';
  const counts = (n, xs) => xs.map(x => x + 's ' + (n ? s0[x] : 0)).join(', ');
  if (L.length && !op.own) {
    const act = op.removed !== undefined ? 'remove' + why({why: 'account removed'}) : first.act;
    auditHeld_(by, act, L.indexOf('manager') >= 0 ? INST_SCOPE_ : 'platform', op.heir ? 'heir' : 'last', tgt, counts(1, L), counts(0, L));
    throw answerErr_({ok: false, error: op.heir ? 'heir' : 'last', seat: L.join(',')}, (op.heir ? 'heir' : 'last') + ' ' + L.join(','));
  }

  // The writes, each with what takes it back; then the rows, in one write of the Audit tab.
  const undo = [], rows = [];
  const tab = n => (n === ROLES.TAB ? sheet_(ROLES.TAB, ROLES.HEAD) : n === GROUPS.TAB ? groupsTab_() : gdefTab_());
  const W = {[ROLES.TAB]: ROLES.HEAD.length, [GROUPS.TAB]: GROUPS.HEAD.length, [GDEF.TAB]: GDEF.HEAD.length};
  const plain = v => (typeof v === 'string' ? safe_(v) : v);
  // The row of tab n that key(row) names, from the bottom (0: none): rows move as others go, so a row is found by its key.
  const rowOf = (n, key, want) => { const sh = tab(n), v = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, W[n]).getValues() : [];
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
  const row = (act, scope, out, target, b, a) => rows.push(auditRow_(by, act, scope, out, target, b, a));
  let cur = stateCopy_(st0), result = '';
  const exec = x => {
    const k = lc_(x.name), I = x.name ? ids(x.name) : [], b = effOf_(cur, k);
    let out = 'ok';
    if (x.t === 'record') {
      const sh = ss.getSheetByName(ROLES.TAB), v = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, ROLES.HEAD.length).getValues() : [];
      for (let i = v.length - 1; i >= 0; i--) if (lc_(v[i][0]) === k) drop(ROLES.TAB, i + 2);
      return '';
    }
    if (x.t === 'admin') {
      const role = 'admin', scope = 'platform';
      const sh = ss.getSheetByName(ROLES.TAB), v = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, ROLES.HEAD.length).getValues() : [];
      const mine = v.map((r, i) => [r, i + 2]).filter(([r]) => lc_(r[0]) === k && String(r[1]) === role && String(r[2]) === scope);
      if (x.on) {
        const held = mine.some(([r]) => hcell_(r[4]) === String(x.h));
        out = held && grantAudited_('admin', 'platform', I) ? 'held' : 'ok';
        if (!held) add(ROLES.TAB, [safe_(x.name), role, scope, new Date(), safe_(x.h)], rkey);
      } else {
        mine.reverse().forEach(([, r]) => drop(ROLES.TAB, r));
        out = mine.length || grantAudited_('admin', 'platform', I) ? 'ok' : 'none';
      }
      stepApply_(cur, x);
      row(x.act, scope, out, I[0] || '', effText_(b), effText_(effOf_(cur, k)));
      return out;
    }
    if (x.t === 'mem') {
      const scope = scopeIn(rightsOfG(cur, x.g)), G = groupRows_(), at = G.findIndex(r => String(r[0]) === x.g && lc_(r[1]) === k);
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
      row(x.act, scope, out, I[0] || '', effText_(b), effText_(effOf_(cur, k)));
      return out;
    }
    // A group's rights: its cell, then its row and its members' (a member's rights that do not change: no row).
    const G = gdefRows_(), gi = G.findIndex(r => String(r[0]) === x.g), cell = String(G[gi][6] == null ? '' : G[gi][6]), bad = rightsBad_(cell);
    if (cell !== x.to.join(', ')) set(GDEF.TAB, v => String(v[0]), x.g, 7, x.to.join(', '));
    if (bad.length) roleLog_('rights ' + x.g + ': entries that gave nothing dropped from its Rights cell: ' + bad.join(', ').slice(0, 200));
    // Before: the group's rights as its rows give them (a change saved without its rows by a try stopped half way is
    // written now, its members' rows with it).
    const base = rightsAudited_(x.g), was = stepApply_(stateCopy_(cur), {t: 'grp', g: x.g, to: base});
    cur = stepApply_(stateCopy_(cur), x);
    if (base.join(',') === x.to.join(',')) return 'held';
    row(x.act, scopeIn(x.to.length ? x.to : base), 'ok', x.g, effText_(base), effText_(x.to));
    const members = Object.keys(was.mem.filter(m => m.g === x.g).reduce((o, m) => ((o[m.k] = 1), o), Object.create(null)));
    members.forEach(m => {
      const b2 = effOf_(was, m), a2 = effOf_(cur, m);
      if (b2.join(',') !== a2.join(',')) row('rights (via ' + x.g + ')', scopeIn(x.to.length ? x.to : base), 'ok', ids(was.live[m] ? was.live[m].name : m)[0] || '', effText_(b2), effText_(a2));
    });
    return 'ok';
  };
  let stage = 'change';
  try {
    steps.forEach(x => { const out = exec(x); if (x === main[0]) result = out; });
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
    roleLog_('rights change taken back, ' + (stage === 'rows' ? 'its Audit rows not written' : 'not written') + ' (' + main[0].act + '): ' + errText_(e));
    undo.reverse().forEach(f => { try { f(); } catch (x) { roleLog_('rights change not taken back (' + main[0].act + '): ' + errText_(x)); } });
    throw new Error(main[0].act + ': ' + what + '; nothing changed');
  }
  // Once the change and its rows are written: a seat left empty is also a Deploy log line and a line of the Alerts tab
  // (Pierre, 2026-11-30 11:28: «on peut laisser passer en mettant plein d'alertes»), one per delete, naming nobody
  // (readAlerts_ serves it as it is; the Audit rows name the account by its audit id). Neither fails the request.
  if (L.length) {
    const line = 'the ' + L.join(' and ') + ' seat left empty by a player\'s own delete';
    roleLog_(line + ': only the admin token can fill it');
    try { sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), 'rights: ' + line + '; only the admin token can fill it']); } catch (e) {}
  }
  return removedFrom || result;
}
// Is this account row the caller's own? An account caller's own account, or, with the token, the admin's (ADMIN_ACCT).
const selfOf_ = (who, row) => !!row && (who.token ? row[6] === adminAcct_() : lc_(who.name) === lc_(row[0]) && who.h === row[6]);
// The group of an instance role (ROLES.GROUP), found or made with the role's rights (rightsWrite_, by: the caller's id).
// Under the script lock.
function rightsGroup_(role, by){
  const gs = groupState_(), id = 'r:' + role, cur = gs.defs.find(d => d.id === id);
  if (!cur) { const sh = gdefTab_(); gdefPut_(sh, sh.getLastRow() + 1, rightsDef_(gs.defs, role, Date.now())); }
  if (!cur || !cur.rights.length) rightsFill_(id, by);
  return id;
}
// A role group's rights count as audited without a row (rightsAudited_): one just made, or made by a try that failed
// before its Rights cell was written, is given them now; one whose rights were taken away (its right- rows) stays so.
const rightsFill_ = (id, by) => rightsWrite_(by, {rights: id, to: rightsAudited_(id)});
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
    rightsWrite_(who.id, {admin: true, name: String(row[0]), h: h, self: true});
    ROLES.SEEDS.forEach(role => rightsWrite_(who.id, {join: rightsGroup_(role, who.id), name: String(row[0]), h: h, self: true}));
    pr.setProperty(ROLES.SEED, String(Date.now()));
    return true;
  } finally { lock.releaseLock(); }
}
// The admin list. POST {roles: 1, token} → {ok, grants: [{name, id, au, role, scope, since}]}: every admin account
// (the token sees names already; au: its audit id, the id the Audit tab names it by).
// POST {roleGrant: {account, role, scope}, token} → {ok, result: 'ok' | 'held'}; {roleRevoke: {…}, token} → {ok,
// result: 'ok' | 'none'}. role 'admin' at 'platform': the admin list. A revoke that would empty a seat answers 'last'
// (rightsWrite_); sent again with heir
// (the successor's name) it answers 'confirm' and its confirmation, then, with it, hands the seat over in the same write
// (heirOf_). Errors: token (the grant right at that scope), input (any other role or scope: an instance's rights are its
// groups'), user (no such account), archived, last, heir, confirm. Each goes through rightsWrite_, a self-grant marked
// "(self)": the account's own, or, with the token, the admin's account's (ADMIN_ACCT). No page sends them yet (the
// Roles page will).
const roleOk_ = (role, scope) => scopeOk_(role, scope);
function roles_(p){
  const g = p.roleGrant || p.roleRevoke, act = p.roleGrant ? 'grant' : 'revoke';
  if (!g) {
    if (!gate_(p.token, 'grant', 'roles')) return {ok: false, error: 'token'};
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ROLES.TAB), salt = anonSalt_();
    const rows = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().filter(r => r[0] && roleOk_(String(r[1]), String(r[2]))) : [];
    return {ok: true, grants: rows.map(r => ({name: String(r[0]), id: aid_(String(r[0]), salt), au: auid_(String(r[0])), role: String(r[1]), scope: String(r[2]), since: new Date(r[3]).getTime() || 0}))};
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

