require('./slot.js').testGuard();
// The hardened code (REE-31 step 2; Pierre, 2026-12-03 08:27 Manila, REE-284 point 1, «ok» to A): the name and code stay,
// stored as PBKDF2-HMAC-SHA256 with a salt per account (Code.gs KDF, pbkdf2_, codeWrap_, codeOk_); wrong codes counted per
// source, so wrong codes typed elsewhere never stop the devices signed in to the account (failKey_, srcOf_); the stored
// codes of the old form upgraded in place by the trigger, every copy with them, nobody locked out (codesRun_); no code
// and no stored cell in any reply or log. Against the in-memory sheet only (rule D1); made-up names.
const test = require('node:test'),
  assert = require('node:assert'),
  crypto = require('crypto'),
  vm = require('vm');
const {loadCodeGs, confirmed, holdsCode} = require('./gas.js');

const TOK = 'ghp_write000000000000000000',
  IMR = 'instance:imr',
  PIN = '8371';
const run = (s, js) => vm.runInContext(js, s.ctx);
const J = JSON.stringify;
const save = (s, name, extra = {}, pin = PIN) => s.post({name, pin, data: {}, summary: {}, answers: [], av: 't', ...extra});
const load = (s, name, extra = {}, pin = PIN) => s.get({name, pin, av: 't', ...extra});
const cell = (s, name) => run(s, `(ra => String(ra.getRange(find_(ra, ${J(name)}), 7).getValue()))(sheet_('RAs', HEAD))`);
const fast = (s, name, pin = PIN) => run(s, `hash_(${J(name)}, ${J(pin)})`);
// An account as the script before this change left it: its cell the fast hash itself (safe_ as the save wrote it).
const oldForm = (s, name, pin = PIN) =>
  run(s, `(ra => ra.getRange(find_(ra, ${J(name)}), 7).setValue(safe_(hash_(${J(name)}, ${J(pin)}))))(sheet_('RAs', HEAD))`);
const tab = (s, t) => (s.sheets[t] ? s.sheets[t].rows.slice(1).filter(r => r && r[0] !== undefined) : []);
const codesRun = s => JSON.parse(run(s, 'JSON.stringify((L => (codesRun_(m => L.push(String(m))), L))([]))'));
const can = (s, n, right, scope = IMR) => run(s, `can_({name: ${J(n)}, h: codeH_(${J(n)}, ${J(PIN)}), id: 'x'}, '${right}', '${scope}')`);
const K1 = /^k1\$(\d+)\$([0-9a-f]{32})\$([0-9a-f]{64})$/;

test('pbkdf2_ is PBKDF2-HMAC-SHA256: the same key as Node crypto, short and long passwords and salts', () => {
  const s = loadCodeGs();
  for (const [pw, salt, n] of [
    ['abc', 'salt', 1],
    ['p'.repeat(70), 's'.repeat(80), 3],
    ['Zm9vYmFy+/=', '0123456789abcdef0123456789abcdef', 1000],
    ['é ü', 'ß', 2]
  ])
    assert.strictEqual(run(s, `pbkdf2_(${J(pw)}, ${J(salt)}, ${n})`), crypto.pbkdf2Sync(pw, salt, n, 32, 'sha256').toString('hex'), pw);
});

test("a new account's cell: k1, the script's iterations, a salt of its own, the key of its code's fast hash; never the fast hash", () => {
  const s = loadCodeGs({kdf: true});
  assert.strictEqual(run(s, 'KDF.N'), 20000);
  assert.ok(save(s, 'Ana').ok);
  const m = K1.exec(cell(s, 'Ana'));
  assert.ok(m, cell(s, 'Ana'));
  assert.strictEqual(Number(m[1]), 20000);
  assert.strictEqual(m[3], crypto.pbkdf2Sync(fast(s, 'Ana'), m[2], 20000, 32, 'sha256').toString('hex'));
  assert.ok(!JSON.stringify(s.sheets).includes(fast(s, 'Ana')), 'the fast hash is stored nowhere');
  assert.strictEqual(load(s, 'Ana').found, true);
  assert.strictEqual(load(s, 'Ana', {}, '8372').error, 'pin');
  assert.strictEqual(load(s, 'ana').found, true, 'the name in any case, as before');
});

test('salts: two accounts with the same code, and a name taken again with the same code, never share a cell', () => {
  const s = loadCodeGs();
  ['Ana', 'Ben', 'Cy'].forEach(n => assert.ok(save(s, n).ok));
  const cells = ['Ana', 'Ben', 'Cy'].map(n => cell(s, n)),
    salts = cells.map(c => K1.exec(c)[2]);
  assert.strictEqual(new Set(salts).size, 3);
  // Cy deletes the account and makes it again with the same code: another salt, another cell; the old one stays its
  // Removed row's, which still answers its devices (gone_).
  const before = cell(s, 'Cy');
  assert.ok(s.post({selfDelete: 1, dname: 'Cy', dpin: PIN, av: 't'}).deleted);
  assert.strictEqual(tab(s, 'Removed')[0][1], before);
  assert.strictEqual(load(s, 'Cy').error, 'gone');
  assert.strictEqual(load(s, 'Cy', {}, '1111').found, false, 'another code is no removed account');
  assert.ok(save(s, 'Cy', {}, '1111').ok);
  assert.notStrictEqual(cell(s, 'Cy'), before);
  assert.notStrictEqual(K1.exec(cell(s, 'Cy'))[2], salts[2]);
});

test('a right code is checked once, then remembered for its cell: a save after a load pays no slow hash again', () => {
  const s = loadCodeGs();
  assert.ok(save(s, 'Ana').ok);
  run(s, 'var PBN_ = 0; pbkdf2_ = (f => (...a) => (PBN_++, f(...a)))(pbkdf2_)');
  assert.strictEqual(load(s, 'Ana').found, true);
  assert.strictEqual(run(s, 'PBN_'), 1);
  assert.ok(save(s, 'Ana').ok);
  assert.strictEqual(load(s, 'Ana').found, true);
  assert.strictEqual(run(s, 'PBN_'), 1, 'remembered');
  assert.strictEqual(load(s, 'Ana', {}, '0000').error, 'pin');
  assert.strictEqual(run(s, 'PBN_'), 2, 'a wrong code is never remembered');
  // The cache key names neither the code nor the name.
  const ck = Object.keys(s.cache).filter(k => k.startsWith('codeok:'));
  assert.strictEqual(ck.length, 1);
  assert.ok(!holdsCode(ck[0], PIN) && !/ana/i.test(ck[0].slice(7)) && !ck[0].includes(fast(s, 'Ana')), ck[0]);
});

test('wrong codes typed elsewhere never stop the devices signed in to the account; each source waits on its own', () => {
  const s = loadCodeGs();
  assert.ok(save(s, 'Ana').ok);
  const acct = load(s, 'Ana').acct;
  assert.match(acct, /^[0-9a-f]{12}$/);
  // Someone without the account's generation tries 5 codes: that source waits.
  for (let i = 0; i < 5; i++) assert.strictEqual(load(s, 'Ana', {}, '000' + i).error, 'pin');
  assert.strictEqual(load(s, 'Ana').error, 'wait', 'a load without the generation waits');
  assert.strictEqual(save(s, 'Ana').error, 'wait');
  // Ana's own devices carry the generation: they load, save and delete as before.
  assert.strictEqual(load(s, 'Ana', {acct}).found, true);
  assert.strictEqual(s.post({ld: 1, gname: 'Ana', gpin: PIN, acct, av: 't'}).found, true, 'the POST load too');
  assert.ok(save(s, 'Ana', {acct}).ok);
  // A wrong generation is no generation.
  assert.strictEqual(load(s, 'Ana', {acct: 'ffffffffffff'}).error, 'wait');
  // Wrong codes with the generation (a device that holds it: a shared phone's queue) count apart, and stop only that source.
  for (let i = 0; i < 5; i++) assert.strictEqual(save(s, 'Ana', {acct}, '000' + i).error, 'pin');
  assert.strictEqual(save(s, 'Ana', {acct}).error, 'wait');
  assert.strictEqual(s.post({selfDelete: 1, dname: 'Ana', dpin: PIN, dacct: acct, av: 't'}).error, 'wait');
  // Another account is never touched.
  assert.ok(save(s, 'Ben').ok);
  assert.strictEqual(load(s, 'Ben').found, true);
  // Both waits end after 10 minutes (the cache entry's time); each key names its source.
  const keys = Object.keys(s.cache).filter(k => k.startsWith('pinfail:'));
  assert.deepStrictEqual(keys.sort(), ['pinfail:g:ana', 'pinfail:x:ana']);
});

test("a name holding ':' never shares a source's counter with another name (g:Ana's wrong codes never hold Ana's devices)", () => {
  const s = loadCodeGs();
  ['Ana', 'g:Ana'].forEach(n => assert.ok(save(s, n).ok));
  const acct = load(s, 'Ana').acct;
  for (let i = 0; i < 5; i++) {
    load(s, 'g:Ana', {}, '000' + i);
    load(s, 'Ana', {}, '000' + i);
  }
  assert.strictEqual(load(s, 'g:Ana').error, 'wait');
  assert.strictEqual(load(s, 'Ana').error, 'wait');
  assert.strictEqual(load(s, 'Ana', {acct}).found, true, "Ana's devices go on");
  assert.ok(save(s, 'Ana', {acct}).ok);
});

test('a self-delete with the generation goes on while wrong codes hold the other source', () => {
  const s = loadCodeGs();
  assert.ok(save(s, 'Ana').ok);
  const acct = load(s, 'Ana').acct;
  for (let i = 0; i < 5; i++) load(s, 'Ana', {}, '000' + i);
  assert.strictEqual(s.post({selfDelete: 1, dname: 'Ana', dpin: PIN, av: 't'}).error, 'wait');
  assert.ok(s.post({selfDelete: 1, dname: 'Ana', dpin: PIN, dacct: acct, av: 't'}).deleted);
});

test('a removed name (Removed rows, no account): wrong codes count as source x and wait; no slow hash while it waits', () => {
  const s = loadCodeGs();
  ['Dee', 'Eve'].forEach(n => assert.ok(save(s, n).ok));
  assert.ok(s.post({selfDelete: 1, dname: 'Dee', dpin: PIN, av: 't'}).deleted);
  assert.ok(s.post({selfDelete: 1, dname: 'Eve', dpin: PIN, av: 't'}).deleted);
  assert.strictEqual(load(s, 'Dee').error, 'gone', 'its right code still says gone');
  run(s, 'var PBN_ = 0; pbkdf2_ = (f => (...a) => (PBN_++, f(...a)))(pbkdf2_)');
  for (let i = 0; i < 5; i++) assert.strictEqual(load(s, 'Dee', {}, '000' + i).found, false, 'a wrong code: no account');
  assert.strictEqual(run(s, 'PBN_'), 5, 'one slow hash a try (one Removed row)');
  // The source waits: every door of a name with no account, the right code included; nothing more is hashed.
  assert.strictEqual(load(s, 'Dee').error, 'wait');
  assert.strictEqual(s.post({ld: 1, gname: 'Dee', gpin: PIN, av: 't'}).error, 'wait');
  assert.strictEqual(save(s, 'Dee').error, 'wait');
  assert.strictEqual(s.post({selfDelete: 1, dname: 'Dee', dpin: PIN, av: 't'}).error, 'wait');
  assert.ok(s.post({rname: 'Dee', rpin: PIN, reports: [{id: 'r1', why: 'wrong', t: Date.now()}]}).ok);
  const rep = (s.sheets.Reports ? s.sheets.Reports.rows.slice(1) : []).filter(r => r && r[0]);
  assert.ok(rep.length && rep.every(r => r[1] !== 'Dee'), 'a report never goes under the removed name');
  assert.strictEqual(run(s, 'PBN_'), 5, 'no slow hash while it waits');
  assert.ok(Object.keys(s.cache).includes('pinfail:x:dee'));
  // Another removed name and a name never used are untouched; a name never used counts nothing.
  assert.strictEqual(load(s, 'Eve').error, 'gone');
  for (let i = 0; i < 6; i++) assert.strictEqual(load(s, 'Zed', {}, '000' + i).found, false);
  assert.strictEqual(load(s, 'Zed').found, false);
  assert.ok(!Object.keys(s.cache).includes('pinfail:x:zed'));
});

test('the migration: every old-form cell upgraded in place with its copies, the same code still signs in, rights and marks kept', () => {
  const s = loadCodeGs();
  ['Ana', 'Ben', 'Cy', 'Dee'].forEach(n => assert.ok(save(s, n).ok));
  ['Ana', 'Ben', 'Cy', 'Dee'].forEach(n => oldForm(s, n));
  // What is bound to an account takes its cell: a group that carries a right, the admin list, the admin's mark, a removal.
  const tr = confirmed(s, {groupMake: {n: 'Trainers', rights: ['live@' + IMR]}, token: TOK}).group.id;
  assert.strictEqual(s.post({userGroup: 'Ana', group: tr, on: true, token: TOK}).n, 1);
  assert.strictEqual(s.post({roleGrant: {account: 'Ben', role: 'admin', scope: 'platform'}, token: TOK}).result, 'ok');
  assert.ok(s.post({readAnswers: 1, token: TOK, aname: 'Ben', apin: PIN}).ok);
  assert.strictEqual(s.props.ADMIN_ACCT, fast(s, 'Ben'));
  assert.ok(s.post({selfDelete: 1, dname: 'Dee', dpin: PIN, av: 't'}).deleted);
  assert.ok(can(s, 'Ana', 'live') && can(s, 'Ben', 'grant', 'platform'));
  // Before the migration, the old form signs in as ever (codeOk_).
  assert.strictEqual(load(s, 'Cy').found, true);
  const olds = ['Ana', 'Ben', 'Cy', 'Dee'].map(n => fast(s, n));
  const log = codesRun(s);
  assert.strictEqual(log.length, 1);
  assert.match(
    log[0],
    /^codes: 4 of 4 stored codes of the old form upgraded \(\d+ cells; PBKDF2-HMAC-SHA256, 8 iterations: \d+ ms a hash here\)$/
  );
  const all = JSON.stringify([s.sheets, s.props]);
  olds.forEach(o => assert.ok(!all.includes(o), 'no fast hash left anywhere'));
  ['Ana', 'Ben', 'Cy'].forEach(n => {
    assert.match(cell(s, n), K1);
    assert.strictEqual(load(s, n).found, true, n + ' signs in with the same code');
    assert.strictEqual(load(s, n, {}, '0000').error, 'pin');
  });
  assert.strictEqual(load(s, 'Dee').error, 'gone', 'a removal still answers its devices');
  // Every copy holds the account's new cell: the membership, the grant, the mark.
  assert.ok(tab(s, 'Groups').some(r => r[1] === 'Ana' && String(r[3]) === cell(s, 'Ana')));
  assert.ok(tab(s, 'Roles').some(r => r[0] === 'Ben' && String(r[4]) === cell(s, 'Ben')));
  assert.strictEqual(s.props.ADMIN_ACCT, cell(s, 'Ben'));
  assert.ok(can(s, 'Ana', 'live'), "Ana's right kept");
  assert.ok(can(s, 'Ben', 'grant', 'platform'), "Ben's admin seat kept");
  assert.strictEqual(load(s, 'Ben').admin, 1, "the admin's mark kept");
  // Nothing left: said once, then nothing.
  assert.deepStrictEqual(codesRun(s), [
    'codes: every stored code is in the slow form (PBKDF2-HMAC-SHA256, 8 iterations, a salt per account; v' + run(s, 'VERSION') + ')'
  ]);
  assert.deepStrictEqual(codesRun(s), []);
  // A sheet restored from an older backup brings an old cell back: the next run upgrades it.
  oldForm(s, 'Cy');
  assert.match(codesRun(s)[0], /^codes: 1 of 1 /);
  assert.strictEqual(load(s, 'Cy').found, true);
});

test('a migration run stopped between two writes is finished by the next with the same cell: no copy split from its account', () => {
  const s = loadCodeGs();
  ['Ana', 'Ben'].forEach(n => (save(s, n), oldForm(s, n)));
  const tr = confirmed(s, {groupMake: {n: 'Trainers', rights: ['live@' + IMR]}, token: TOK}).group.id;
  assert.strictEqual(s.post({userGroup: 'Ana', group: tr, on: true, token: TOK}).n, 1);
  assert.strictEqual(s.post({roleGrant: {account: 'Ben', role: 'admin', scope: 'platform'}, token: TOK}).result, 'ok');
  assert.ok(can(s, 'Ana', 'live') && can(s, 'Ben', 'grant', 'platform'));
  // The Groups tab's write fails once, as a Sheets timeout: the RAs tab is written, its copies are not.
  const sh = s.sheets.Groups,
    range = sh.getRange;
  let fail = 1;
  sh.getRange = (r, ...a) => {
    const g = range(r, ...a),
      set = g.setValues;
    if (r > 1)
      g.setValues = v => {
        if (fail-- > 0) throw new Error('Service Spreadsheets timed out while accessing document');
        return set(v);
      };
    return g;
  };
  assert.match(codesRun(s)[0], /^codes: failed, tried again at the next run: Service Spreadsheets timed out/);
  assert.match(cell(s, 'Ana'), K1, 'the RAs tab was written');
  assert.ok(!can(s, 'Ana', 'live'), 'meanwhile the membership holds the old value');
  assert.match(codesRun(s)[0], /^codes: \d+ of \d+ stored codes of the old form upgraded/);
  assert.ok(
    tab(s, 'Groups').some(r => r[1] === 'Ana' && String(r[3]) === cell(s, 'Ana')),
    'the same cell as the account'
  );
  assert.ok(can(s, 'Ana', 'live'), "Ana's right back");
  assert.ok(can(s, 'Ben', 'grant', 'platform'));
  ['Ana', 'Ben'].forEach(n => assert.strictEqual(load(s, n).found, true));
});

test('the migration in batches: at most CODES.MS of hashing a run, the rest at the next; a busy lock writes nothing', () => {
  const s = loadCodeGs();
  ['Ana', 'Ben', 'Cy'].forEach(n => (save(s, n), oldForm(s, n)));
  run(s, 'CODES.MS = 0');
  assert.match(codesRun(s)[0], /^codes: 1 of 3 stored codes .*, the rest at the next run$/);
  assert.match(codesRun(s)[0], /^codes: 1 of 2 /);
  s.lock.busy = true;
  assert.deepStrictEqual(codesRun(s), ['codes: the script lock was busy, nothing written; tried again at the next run']);
  s.lock.busy = false;
  assert.strictEqual(cell(s, 'Cy'), fast(s, 'Cy'));
  ['Ana', 'Ben', 'Cy'].forEach(n => assert.strictEqual(load(s, n).found, true, n));
});

test('an old-form account saves before the migration: its cell kept as it is, never written again as a fast hash of a new one', () => {
  const s = loadCodeGs();
  assert.ok(save(s, 'Ana').ok);
  oldForm(s, 'Ana');
  assert.ok(save(s, 'Ana').ok);
  assert.strictEqual(cell(s, 'Ana'), fast(s, 'Ana'));
  codesRun(s);
  const c = cell(s, 'Ana');
  assert.ok(save(s, 'Ana').ok);
  assert.strictEqual(cell(s, 'Ana'), c, 'a save writes the cell back as it is');
});

test('no code, no fast hash and no stored cell in any reply, the Deploy log, the Alerts, the Audit or the Timings', () => {
  const s = loadCodeGs({timings: true});
  run(s, 'TIM.EVERY = 1');
  const got = [],
    k = j => (got.push(j), j);
  assert.ok(k(save(s, 'Ana')).ok);
  assert.ok(k(save(s, 'Ben')).ok);
  const benOld = fast(s, 'Ben');
  oldForm(s, 'Ben');
  const acct = k(load(s, 'Ana')).acct;
  for (let i = 0; i < 6; i++) k(load(s, 'Ana', {}, '000' + i));
  k(save(s, 'Ana', {acct}));
  k(s.post({selfDelete: 1, dname: 'Ana', dpin: '0000', av: 't'}));
  k(s.post({readAnswers: 1, token: TOK, aname: 'Ben', apin: PIN}));
  k(s.post({users: 1, token: TOK}));
  k(s.post({rname: 'Ben', rpin: PIN, reports: [{id: 'r1', why: 'wrong', t: Date.now()}]}));
  k(s.post({ename: 'Ben', epin: PIN, dev: 'abcdefghij', events: [{id: 'e1', t: Date.now(), k: 'err', msg: 'x'}]}));
  codesRun(s);
  k(load(s, 'Ben'));
  const secrets = [fast(s, 'Ana'), benOld, cell(s, 'Ana'), cell(s, 'Ben')],
    code = new RegExp('(^|\\D)' + PIN + '(\\D|$)');
  const out = JSON.stringify(got);
  secrets.forEach(x => assert.ok(!out.includes(x), 'no stored cell or fast hash in a reply'));
  assert.ok(!code.test(out), 'no code in a reply');
  ['Deploy log', 'Alerts', 'Audit', 'Timings'].forEach(t => {
    const v = JSON.stringify(tab(s, t));
    secrets.forEach(x => assert.ok(!v.includes(x), t));
    assert.ok(!code.test(v.replace(/"\d{4}-\d\d-\d\dT[^"]*"/g, '')), t + ': no code');
  });
});
