require('./slot.js').testGuard();
// Roles and assignments in the sheet script (docs/decisions/2026-11-26-roles-groups-assignments.md, step 3, and its
// amendment of 2026-12-04, Q460; Code.gs roles.gs: rolesRead_, rolesPlan_, rolesMigrate_, roleDo_, and rightsWrite_'s
// role, asg and group changes): a role holds rights, an assignment gives it to a group or to one account at the instance
// or a list of subjects; the migration turns each group's Rights cell into roles and assignments, no right lost or
// gained, with its Audit rows (role, assign, snapshot); every change goes through the one audited write. Against the
// in-memory sheet only (rule D1); made-up names.
const test = require('node:test'),
  assert = require('node:assert'),
  vm = require('vm');
const {loadCodeGs, confirmed, failAudit} = require('./gas.js');

const TOK = 'ghp_write000000000000000000',
  IMR = 'instance:imr',
  AT_FISH = 'subject:fish',
  AT_CORAL = 'subject:coral',
  AT_SLUG = 'subject:seaslug',
  R = (r, at = IMR) => r + '@' + at;
const RIGHTS = ['grant', 'players', 'settings', 'content', 'live', 'cohorts'],
  SCOPES = [IMR, AT_CORAL, AT_FISH, AT_SLUG];
const save = (s, name, pin = '1234') => assert.ok(s.post({name, pin, data: {}, summary: {}, answers: []}).ok);
const run = (s, js) => vm.runInContext(js, s.ctx);
const copy = o => JSON.parse(JSON.stringify(o));
const rows = (s, tab) =>
  copy(s.sheets[tab] ? s.sheets[tab].rows.slice(1).filter(r => r && r[0]) : []).map(r =>
    r.map(c => (typeof c === 'string' && c[0] === "'" ? c.slice(1) : c))
  );
const full = s => rows(s, 'Audit').map(r => r.slice(1, 8)); // id, action, scope, result, target, before, after
const auid = (s, n) => run(s, `auid_(${JSON.stringify(n)})`);
const can = (s, n, right, scope = IMR, pin = '1234') =>
  run(s, `can_({name: ${JSON.stringify(n)}, h: codeH_(${JSON.stringify(n)}, '${pin}'), id: 'x'}, '${right}', '${scope}')`);
// Everything each account may do, as can_ answers.
const held = (s, names) =>
  Object.fromEntries(names.map(n => [n, RIGHTS.flatMap(r => SCOPES.filter(sc => can(s, n, r, sc)).map(sc => R(r, sc)))]));
const make = (s, n, o = {}) => confirmed(s, {groupMake: {n, ...o}, token: TOK});
const join = (s, who, g, on = true, token = TOK) => s.post({userGroup: who, group: g, on, token});
const post = (s, b, token = TOK) => s.post({...b, token});
const asAccounts = s =>
  run(
    s,
    `caller_ = (c => t => { const m = /^acct:(.+)$/.exec(String(t || '')); return m ? {name: m[1], h: codeH_(m[1], '1234'), id: auid_(m[1])} : c(t); })(caller_)`
  );
const hash = (s, n) => rows(s, 'RAs').find(r => r[0] === n)[6];
// The groups as the rights migration left them (their Rights cells, their members under their code), the roles
// migration not run yet: Managers (the full bundle), Helpers (grant and players: not exactly the Manager's), Curators
// fish and corals, Trainers (live at the instance, cohorts at fish: two scopes), Staff (no right).
function before() {
  const s = loadCodeGs();
  ['Pat', 'Hal', 'Cid', 'Tom', 'Sam', 'Old'].forEach(n => save(s, n));
  s.props.ONCE_groups = s.props.ONCE_rights = '1';
  run(s, 'gdefTab_(); groupsTab_()');
  const at = new Date('2026-11-20T00:00:00Z');
  s.sheets['Group settings'].rows.push(
    ['r:owner', 'Managers', 0, 0, '', at, 'players@instance:imr, settings@instance:imr, grant@instance:imr'],
    ['g:help0001', 'Helpers', 0, 0, '', at, 'players@instance:imr, grant@instance:imr'],
    ['r:editor', 'Curators', 0, 0, '', at, 'content@subject:coral, content@subject:fish'],
    ['g:trai0001', 'Trainers', 1, 0, '', at, 'live@instance:imr, cohorts@subject:fish'],
    ['staff', 'Staff', 1, 0, '', at, '']
  );
  s.sheets.Groups.rows.push(
    ['r:owner', 'Pat', at, hash(s, 'Pat')],
    ['g:help0001', 'Hal', at, hash(s, 'Hal')],
    ['r:editor', 'Cid', at, hash(s, 'Cid')],
    ['g:trai0001', 'Tom', at, hash(s, 'Tom')],
    ['g:trai0001', 'Old', at, 'an-old-hash'],
    ['staff', 'Sam', at, '']
  );
  run(
    s,
    "sheet_(ROLES.TAB, ROLES.HEAD).appendRow(['Pat', 'admin', 'platform', new Date(), String(sheet_('RAs', HEAD).getRange(find_(sheet_('RAs', HEAD), 'Pat'), 7).getValue())])"
  );
  return s;
}
const NAMES = ['Pat', 'Hal', 'Cid', 'Tom', 'Sam', 'Old'];

test('the roles migration: each group its roles and assignments, every account the same rights, its rows (Q460 Q3, Q7)', () => {
  const s = before();
  const h0 = held(s, NAMES),
    defs0 = copy(post(s, {users: 1}).groupDefs.map(d => [d.id, d.rights]));
  assert.ok(can(s, 'Hal', 'grant') && can(s, 'Hal', 'players') && !can(s, 'Hal', 'settings'));
  assert.ok(h0.Pat.length && !h0.Old.length && !h0.Sam.length);
  assert.ok(
    can(s, 'Tom', 'live', AT_SLUG) && can(s, 'Tom', 'cohorts', AT_FISH) && !can(s, 'Tom', 'cohorts', IMR),
    'read from the cells before it'
  );
  assert.ok(!s.sheets['Role defs'] && !s.sheets.Assignments, 'a read writes nothing');
  const m = run(s, 'ONCE_.roles()');
  assert.strictEqual(
    m,
    "5 roles made from the groups' rights (Manager, Helpers rights, Curator, Trainers rights, Trainers rights 2), 5 assignments, 4 accounts holding a right, each the same rights as before"
  );
  assert.deepStrictEqual(held(s, NAMES), h0, 'nobody gains or loses a right');
  assert.deepStrictEqual(copy(post(s, {users: 1}).groupDefs.map(d => [d.id, d.rights])), defs0, "each group's rights the same");
  const T = id =>
    rows(s, 'Role defs')
      .find(r => r[0] === id)
      .slice(1, 3);
  const asg = rows(s, 'Assignments').map(r => [r[0], r[1], r[2], r[4]]);
  // The full bundle is the fixed Manager; grant without exactly its rights a role of its own with grant (Q460 Q3).
  assert.deepStrictEqual(T('ro:manager'), ['Manager', 'players, settings, grant']);
  const role = g => asg.filter(a => a[0] === g).map(a => a[1]);
  assert.deepStrictEqual(role('r:owner'), ['ro:manager']);
  assert.deepStrictEqual(T(role('g:help0001')[0]), ['Helpers rights', 'players, grant']);
  assert.deepStrictEqual(T('ro:curator'), ['Curator', 'content']);
  assert.deepStrictEqual(
    asg.map(a => [a[0], a[2], a[3]]),
    [
      ['r:owner', IMR, ''],
      ['g:help0001', IMR, ''],
      ['r:editor', `${AT_CORAL},${AT_FISH}`, ''],
      ['g:trai0001', IMR, ''],
      ['g:trai0001', AT_FISH, '']
    ],
    'the subjects holding the same rights share one assignment; another scope another role'
  );
  // Its Audit rows, by the script: a role each, an assignment each, a snapshot of each account holding a right.
  const A = full(s);
  assert.ok(A.every(x => x[0] === 'script' && x[3] === 'ok' && / \(migration\)$/.test(x[1])));
  assert.deepStrictEqual(
    A.filter(x => /^role /.test(x[1])).map(x => [x[1], x[4], x[5], x[6]]),
    rows(s, 'Role defs').map(r => [`role ${r[0]} (migration)`, r[0], '-', `${r[1]}: ${r[2].replace(/ /g, '')}`])
  );
  assert.deepStrictEqual(
    A.filter(x => /^assign /.test(x[1])).map(x => [x[1], x[2], x[4]]),
    rows(s, 'Assignments').map(r => [`assign ${r[1]} ${r[0]} (migration)`, r[2], r[0]])
  );
  const snaps = A.filter(x => /^snapshot /.test(x[1]));
  assert.deepStrictEqual(
    snaps.map(x => x[4]).sort(),
    ['Pat', 'Hal', 'Cid', 'Tom'].map(n => auid(s, n)).sort(),
    'one per account holding a right (Old: rights off; Sam: none)'
  );
  assert.ok(
    snaps.every(x => x[5] === x[6] && x[5] !== '-'),
    'Before (the cells) and After (the roles) the same'
  );
  assert.strictEqual(
    snaps.find(x => x[4] === auid(s, 'Pat'))[6],
    [...['players', 'settings', 'grant'].map(r => R(r)), 'admin@platform'].join(',')
  );
  // A name as a word of a cell, never as letters inside a random code hash (base64 can spell "Tom").
  assert.ok(!s.sheets.Audit.rows.flat().some(c => /(^|[\s,:;()])(Pat|Hal|Cid|Tom)($|[\s,:;()])/.test(String(c))), 'ids only');
  // Once; the cells stay, read by nothing.
  assert.strictEqual(run(s, 'ONCE_.roles()'), 'already made by a change to the rights');
  s.sheets['Group settings'].rows[2][6] = R('settings');
  assert.ok(!can(s, 'Hal', 'settings'));
});

test('the roles migration stopped by its Audit rows changes nothing; its retry makes it once', () => {
  const s = before();
  const h0 = held(s, NAMES);
  failAudit(s);
  assert.throws(() => run(s, 'ONCE_.roles()'), /its Audit rows were not written; nothing changed/);
  assert.ok(!s.props.ONCE_roles);
  assert.deepStrictEqual(rows(s, 'Role defs'), []);
  assert.deepStrictEqual(rows(s, 'Assignments'), []);
  assert.deepStrictEqual(held(s, NAMES), h0, 'read from the cells meanwhile');
  assert.match(run(s, 'ONCE_.roles()'), /^5 roles made/);
  assert.strictEqual(rows(s, 'Assignments').length, 5);
  assert.strictEqual(full(s).filter(x => /\(migration\)$/.test(x[1])).length, 5 + 5 + 4);
  assert.deepStrictEqual(held(s, NAMES), h0);
});

test('the roles migration made by the first rights change before it; a migration that would change a right writes nothing', () => {
  const s = before();
  assert.strictEqual(join(s, 'Sam', 'g:help0001').n, 1, 'the change, made once the roles are written');
  assert.ok(s.props.ONCE_roles);
  assert.ok(rows(s, 'Deploy log').some(r => /^one-shot roles \(v\d+\): 5 roles made/.test(r[1])));
  assert.ok(can(s, 'Sam', 'grant'));
  // A plan that would not give an account its rights (a bug) stops before anything is written.
  const s2 = before();
  run(s2, 'rolesPlan_ = (p => gs => { const x = p(gs); x.asg = x.asg.filter(a => a.g !== "r:editor"); return x; })(rolesPlan_)');
  assert.throws(() => run(s2, 'ONCE_.roles()'), /the rights of 1 account\(s\) would change; nothing written/);
  assert.deepStrictEqual(rows(s2, 'Role defs'), []);
  assert.ok(!s2.props.ONCE_roles);
});

test('a role: made, renamed, its rights edited with one confirmation naming its holders and one row each (Q5a), dropped when unheld', () => {
  const s = loadCodeGs();
  ['Ana', 'Ben', 'Cy', 'Pat'].forEach(n => save(s, n));
  const g = make(s, 'Hosts', {rights: [R('live')]}).group.id;
  join(s, 'Ana', g);
  join(s, 'Ben', g);
  // Made: a name and at least one right.
  assert.strictEqual(post(s, {roleMake: {n: '', rights: ['live']}}).error, 'name');
  assert.strictEqual(post(s, {roleMake: {n: 'manager', rights: ['live']}}).error, 'exists', 'the fixed Manager, case aside');
  [[], ['live@instance:imr'], ['platform'], ['constructor'], 'live', [1]].forEach(x =>
    assert.strictEqual(post(s, {roleMake: {n: 'X', rights: x}}).error, 'input', JSON.stringify(x))
  );
  const r = post(s, {roleMake: {n: 'Trainer', rights: ['cohorts', 'live']}});
  assert.ok(r.ok, JSON.stringify(r));
  const id = r.role.id;
  assert.match(id, /^ro:[A-Za-z0-9]{8}$/);
  assert.deepStrictEqual(copy(r.role.rights), ['live', 'cohorts'], 'in the fixed order');
  // Given to the group (it holds a role already: its members' rows hold their code) and to Cy at fish.
  assert.strictEqual(post(s, {assign: {role: id, group: g, scope: IMR}}).result, 'ok');
  assert.strictEqual(post(s, {assign: {role: id, account: 'Cy', scope: [AT_FISH]}}).result, 'ok');
  assert.ok(can(s, 'Ana', 'cohorts') && can(s, 'Cy', 'cohorts', AT_FISH) && !can(s, 'Cy', 'cohorts', AT_CORAL));
  // A rename alone: no confirmation, no right moves.
  assert.strictEqual(post(s, {roleEdit: id, n: 'Trainers'}).role.n, 'Trainers');
  // Its rights: a confirmation naming how many accounts hold it and through how many groups.
  const c = post(s, {roleEdit: id, rights: ['live', 'cohorts', 'content']});
  assert.deepStrictEqual([c.error, c.holders, c.groups], ['confirm', 3, 1]);
  assert.strictEqual(post(s, {roleEdit: id, rights: ['live'], confirm: c.confirm}).error, 'confirm', 'bound to the change');
  assert.ok(post(s, {roleEdit: id, rights: ['live', 'cohorts', 'content'], confirm: c.confirm}).ok);
  assert.ok(can(s, 'Ben', 'content') && can(s, 'Cy', 'content', AT_FISH) && !can(s, 'Cy', 'content'));
  const by = full(s).find(x => /^gh:/.test(x[0]))[0];
  assert.deepStrictEqual(
    full(s)
      .slice(-4)
      .map(x => x.slice(1)),
    [
      [`role ${id}`, IMR, 'ok', id, 'Trainers: live,cohorts', 'Trainers: content,live,cohorts'],
      [
        `rights (via ${id})`,
        IMR,
        'ok',
        auid(s, 'Ana'),
        [R('live'), R('cohorts')].join(','),
        [R('content'), R('live'), R('cohorts')].join(',')
      ],
      [
        `rights (via ${id})`,
        IMR,
        'ok',
        auid(s, 'Ben'),
        [R('live'), R('cohorts')].join(','),
        [R('content'), R('live'), R('cohorts')].join(',')
      ],
      [
        `rights (via ${id})`,
        IMR,
        'ok',
        auid(s, 'Cy'),
        [R('live', AT_FISH), R('cohorts', AT_FISH)].join(','),
        [R('content', AT_FISH), R('live', AT_FISH), R('cohorts', AT_FISH)].join(',')
      ]
    ]
  );
  assert.ok(full(s).every(x => x[0] === 'script' || x[0] === by));
  // Grant added: an edit of its own (decision 3); a right of the instance only refused while a holder has it at subjects.
  assert.strictEqual(post(s, {roleEdit: id, rights: ['live', 'cohorts', 'content', 'grant']}).error, 'scope', "Cy's fish");
  // The fixed Manager: never edited nor dropped.
  assert.strictEqual(post(s, {roleEdit: 'ro:manager', n: 'Boss'}).error, 'fixed');
  assert.strictEqual(post(s, {roleEdit: 'ro:manager', rights: ['players']}).error, 'fixed');
  assert.strictEqual(post(s, {roleDrop: 'ro:manager'}).error, 'fixed');
  assert.strictEqual(post(s, {roleEdit: 'ro:nothere', n: 'X'}).error, 'role');
  // Dropped only once nobody holds it.
  assert.strictEqual(post(s, {roleDrop: id}).error, 'used');
  assert.strictEqual(post(s, {unassign: {role: id, group: g}}).result, 'ok');
  assert.strictEqual(post(s, {unassign: {role: id, account: 'Cy'}}).result, 'ok');
  assert.strictEqual(post(s, {unassign: {role: id, account: 'Cy'}}).result, 'none');
  assert.strictEqual(post(s, {roleEdit: id, rights: ['live', 'grant', 'players']}).error, 'separate');
  const gc = post(s, {roleEdit: id, rights: ['live', 'cohorts', 'content', 'grant']});
  assert.deepStrictEqual([gc.error, gc.holders], ['confirm', 0], 'grant alone: confirmed');
  assert.ok(post(s, {roleDrop: id}).ok);
  assert.ok(!rows(s, 'Role defs').some(r => r[0] === id));
  assert.ok(!can(s, 'Cy', 'live', AT_FISH) && can(s, 'Ana', 'live'), "the group's own role stays");
  // Refusals under the lock are audited as the request they were.
  assert.ok(full(s).some(x => x[1] === 'roleDrop' && x[3] === 'used'));
});

test('a role given to one account: bound to its code, at its scope, a role holding grant confirmed; a group with members takes no first role (Q6)', () => {
  const s = loadCodeGs();
  ['Ana', 'Ben', 'Max', 'Zoe'].forEach(n => save(s, n));
  const st = make(s, 'Staff', {board: 1}).group.id;
  join(s, 'Ben', st);
  const cur = post(s, {roleMake: {n: 'Curator', rights: ['content']}}).role.id;
  // Scopes: the instance, or a list of its subjects by their exact ids; a right of the instance only at the instance.
  ['', 'subject:whales', 'subject:Fish', [AT_FISH, AT_FISH], 'instance:other', 'platform'].forEach(sc =>
    assert.strictEqual(post(s, {assign: {role: cur, account: 'Ana', scope: sc}}).error, 'input', JSON.stringify(sc))
  );
  assert.strictEqual(post(s, {assign: {role: 'ro:manager', account: 'Ana', scope: AT_FISH}}).error, 'scope');
  assert.strictEqual(post(s, {assign: {role: cur, account: 'Nobody', scope: IMR}}).error, 'user');
  assert.strictEqual(post(s, {assign: {role: 'ro:nothere', account: 'Ana', scope: IMR}}).error, 'role');
  assert.strictEqual(post(s, {assign: {role: cur, group: 'g:nothere', scope: IMR}}).error, 'group');
  // Q6: a group that has members takes its first role only once empty.
  assert.strictEqual(post(s, {assign: {role: cur, group: st, scope: IMR}}).error, 'members');
  // An account: bound to its code hash.
  assert.strictEqual(post(s, {assign: {role: cur, account: 'ana', scope: [AT_SLUG, AT_CORAL]}}).result, 'ok');
  assert.deepStrictEqual(
    rows(s, 'Assignments').map(r => [r[0], r[1], r[2], r[4] === hash(s, 'Ana')]),
    [['Ana', cur, `${AT_CORAL},${AT_SLUG}`, true]],
    "its name as the RAs tab spells it, SUBJECTS' order"
  );
  assert.ok(
    can(s, 'Ana', 'content', AT_CORAL) &&
      can(s, 'Ana', 'content', AT_SLUG) &&
      !can(s, 'Ana', 'content', AT_FISH) &&
      !can(s, 'Ana', 'content')
  );
  assert.strictEqual(post(s, {assign: {role: cur, account: 'Ana', scope: [AT_CORAL, AT_SLUG]}}).result, 'held');
  assert.strictEqual(post(s, {assign: {role: cur, account: 'Ana', scope: IMR}}).result, 'ok', 'its scope changed');
  assert.ok(can(s, 'Ana', 'content'));
  assert.strictEqual(rows(s, 'Assignments').length, 1);
  // The roles read: every role and assignment, an account's off once its code changed.
  run(s, "sheet_('RAs', HEAD).getRange(find_(sheet_('RAs', HEAD), 'Ana'), 7).setValue(hash_('Ana', '9999'))");
  assert.ok(!can(s, 'Ana', 'content', IMR, '9999'), 'a code changed: no right until it is given again');
  const rd = post(s, {roles: 1});
  assert.deepStrictEqual(copy(rd.defs.map(d => [d.id, d.n, d.rights, d.fixed])), [
    ['ro:manager', 'Manager', ['players', 'settings', 'grant'], 1],
    [cur, 'Curator', ['content'], 0]
  ]);
  assert.deepStrictEqual(copy(rd.asg.map(a => [a.name, a.au, a.role, a.scope, a.off])), [['Ana', auid(s, 'Ana'), cur, IMR, 1]]);
  // The Manager given to one account: confirmed (it holds grant), then a manager.
  const c = post(s, {assign: {role: 'ro:manager', account: 'Max', scope: IMR}});
  assert.deepStrictEqual([c.error, c.members], ['confirm', 1]);
  assert.strictEqual(post(s, {assign: {role: 'ro:manager', account: 'Max', scope: IMR}, confirm: c.confirm}).result, 'ok');
  assert.deepStrictEqual(copy(run(s, 'seatsOf_(rightsState_())')), {admin: 0, manager: 1});
  // Max, a manager by his own role, gives roles; Zoe, without grant, none; his own change is marked (self).
  asAccounts(s);
  assert.strictEqual(post(s, {assign: {role: cur, account: 'Zoe', scope: IMR}}, 'acct:Zoe').error, 'token');
  assert.strictEqual(post(s, {assign: {role: cur, account: 'Zoe', scope: AT_FISH}}, 'acct:Max').result, 'ok');
  assert.strictEqual(post(s, {assign: {role: cur, account: 'Max', scope: AT_FISH}}, 'acct:Max').result, 'ok');
  assert.ok(full(s).some(x => x[1] === `assign ${cur} ${auid(s, 'Max')} (self)` && x[0] === auid(s, 'Max')));
  // His own Manager: the last one, so it stops (the guard), nothing written but its row.
  assert.strictEqual(post(s, {unassign: {role: 'ro:manager', account: 'Max'}}, 'acct:Max').error, 'last');
  assert.ok(can(s, 'Max', 'grant'));
  // Deleted: his roles go with him (rule D7), never to another account. No group holds the Manager's rights, so a
  // successor named is refused (heir, as before); the Manager given to Zoe first, the delete goes through.
  const del = o => post(s, {userDelete: 'Max', ...o});
  assert.strictEqual(del({heir: 'Zoe', confirm: del({heir: 'Zoe'}).confirm}).error, 'heir');
  assert.ok(confirmed(s, {assign: {role: 'ro:manager', account: 'Zoe', scope: IMR}, token: TOK}).ok);
  const M = auid(s, 'Max');
  assert.ok(del({}).ok);
  assert.ok(!rows(s, 'Assignments').some(r => r[0] === 'Max'));
  assert.ok(can(s, 'Zoe', 'grant'));
  assert.deepStrictEqual(
    full(s)
      .filter(x => x[4] === M && x[3] === 'ok' && /account removed/.test(x[1]))
      .map(x => x[1])
      .sort(),
    [`unassign ${cur} ${M} (account removed)`, `unassign ro:manager ${M} (account removed)`].sort()
  );
});

test('a repeat of an applied request is held with no new rows; a change written without its rows is not recovered: the tab is the truth (rule W27)', () => {
  const s = loadCodeGs();
  save(s, 'Ana');
  const g = make(s, 'Hosts', {rights: [R('live', AT_FISH)]}).group.id;
  assert.strictEqual(join(s, 'Ana', g).n, 1);
  const sh = s.sheets.Assignments,
    i = sh.rows.findIndex(r => r && r[0] === g),
    ro = sh.rows[i][1];
  const since = n =>
    full(s)
      .slice(n)
      .filter(x => x[1] !== 'groupEdit')
      .map(x => x.slice(1));
  // A repeat of what is applied writes no row.
  let n = full(s).length;
  assert.ok(confirmed(s, {groupEdit: g, rights: [R('live', AT_FISH)], token: TOK}).ok);
  assert.deepStrictEqual(since(n), []);
  // The scope widened to the instance in the tab, its Audit rows never written (the script killed between the two): a
  // request for the state the tab holds is a repeat, held, and writes nothing (Pierre accepted that window, 2026-11-30).
  sh.rows[i][2] = IMR;
  assert.ok(can(s, 'Ana', 'live', AT_CORAL));
  n = full(s).length;
  assert.ok(confirmed(s, {groupEdit: g, rights: [R('live')], token: TOK}).ok);
  assert.deepStrictEqual(since(n), []);
  // Any other request is a fresh one, from the tab.
  assert.ok(confirmed(s, {groupEdit: g, rights: [R('live', AT_FISH)], token: TOK}).ok);
  assert.deepStrictEqual(
    since(n).map(x => x.slice(0, 5)),
    [
      [`assign ${ro} ${g}`, AT_FISH, 'ok', g, R('live')],
      [`rights (via ${g})`, AT_FISH, 'ok', auid(s, 'Ana'), R('live')]
    ]
  );
  assert.ok(!can(s, 'Ana', 'live', AT_CORAL));
  // The last role taken, then taken again: the second finds nothing to change.
  n = full(s).length;
  assert.ok(confirmed(s, {groupEdit: g, rights: [], token: TOK}).ok);
  assert.strictEqual(since(n).filter(x => /^unassign /.test(x[0])).length, 1);
  n = full(s).length;
  assert.ok(confirmed(s, {groupEdit: g, rights: [], token: TOK}).ok);
  assert.deepStrictEqual(since(n), []);
});

test('an assign or a roleEdit already applied is held without touching the Audit tab: it answers as the tab says, whether Audit is writable or not (rule W27)', () => {
  const s = loadCodeGs();
  save(s, 'Ana');
  const id = post(s, {roleMake: {n: 'Hosts', rights: ['live', 'cohorts']}}).role.id,
    g = make(s, 'Crew').group.id;
  assert.strictEqual(post(s, {assign: {role: id, group: g, scope: IMR}}).result, 'ok');
  assert.strictEqual(post(s, {assign: {role: id, account: 'Ana', scope: [AT_FISH]}}).result, 'ok');
  const n = full(s).length;
  failAudit(s, 10);
  assert.strictEqual(post(s, {assign: {role: id, group: g, scope: IMR}}).result, 'held');
  assert.strictEqual(post(s, {assign: {role: id, account: 'Ana', scope: [AT_FISH]}}).result, 'held');
  assert.ok(post(s, {roleEdit: id, n: 'Hosts', rights: ['live', 'cohorts']}).ok);
  assert.ok(post(s, {roleEdit: id, n: 'Hosts'}).ok);
  assert.strictEqual(full(s).length, n, 'no row written');
});

test('the Assignments tab is one of the tabs whose stored codes the hardened code upgrades in place', () => {
  const s = loadCodeGs();
  assert.ok(copy(run(s, 'codesTabs_()')).some(([t, c]) => t === 'Assignments' && c === 5));
});
