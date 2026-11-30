require('./slot.js').testGuard();
// Confirmed answers kept (sync.js ACKED, ackedBatch, ackedAdd, anonMoved; docs/spec/sync.md "Confirmed answers kept";
// REE-335, Pierre 2026-11-27): a device keeps the answers the sheet confirmed for about 14 days and sends them again,
// once, to a sheet restored from its backup, which answers at another address. The app's own sync code on stubs
// (tests/syncpage.js), against the sync script on an in-memory sheet (tests/gas.js); the restore is a copy of the
// sheet's tabs and Script Properties at the snapshot, as tests/restore.test.js checks a backup brings back. Synthetic
// players only; nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const {page, qa, T, withData, loadCodeGs, URL0} = require('./syncpage.js');

const URL2 = 'https://script.google.com/macros/s/restored/exec', // the restored sheet's new address
  KEY = 'reefid-acked',
  DAY = 864e5;
const acct = () => ({name: 'Ana', pin: '1234', log: [], base: {}});
// deepStrictEqual on plain copies: the page's records are made in another context (vm), with other prototypes.
const copy = o => (o === undefined ? o : JSON.parse(JSON.stringify(o))),
  eq = (a, b, why) => assert.deepStrictEqual(copy(a), copy(b), why);
const idsOf = (s, name = 'Ana') =>
  (s.sheets.Answers ? s.sheets.Answers.rows : [[]])
    .slice(1)
    .filter(r => r[0] === name)
    .map(r => r[7]);
const rec = A => A.store.get(KEY, null);
// The answers a progress counts (every unit's ok + ko), on the device or in the sheet's saved copy.
const total = P => Object.keys(P || {}).reduce((t, g) => (g === C.LEVEL ? t : t + (P[g].ok || 0) + (P[g].ko || 0)), 0);
const savedTotal = s => total(JSON.parse(C.keysIn(s.get({name: 'Ana', pin: '1234'}).data)['reefid-sync-coral-progress'] || '{}'));
const keptIds = A => (rec(A) ? rec(A).L.map(x => x[1].id) : []);
// The answers a request sent (a save's or an anonymous send's), [] for a load.
const sentIds = r => ((r && r.body && (r.body.answers || r.body.anonAnswers)) || []).map(a => a.id);
const evs = A => (A.store.get('reefid-evq', []) || []).map(e => e.msg || '');
// Every key this page's storage holds, as a reload of the app finds them.
const lsOf = A => {
  const L = A.ctx.localStorage,
    o = {};
  for (let i = 0; i < L.length; i++) o[L.key(i)] = L.getItem(L.key(i));
  return o;
};
// The app started again on this device's storage (the same account, its queue and progress as stored), on sheet s at url.
const restart = (A, s, opts = {}) => {
  const ls = lsOf(A);
  return page(s, {
    SYNC: JSON.parse(ls['reefid-account']),
    P: JSON.parse(ls['reefid-sync-coral-progress'] || '{}'),
    ls,
    ...opts
  });
};
// The sheet as a backup holds it: every tab's rows and the Script Properties carried (docs/BACKUP.md "Restore").
const snapshot = s => ({
  tabs: Object.fromEntries(Object.entries(s.sheets).map(([n, sh]) => [n, sh.rows.map(r => (Array.isArray(r) ? r.slice() : r))])),
  props: {...s.props}
});
const restoreOf = snap => {
  const s = loadCodeGs(withData()),
    ss = s.ctx.SpreadsheetApp.getActiveSpreadsheet();
  Object.assign(s.props, snap.props);
  Object.entries(snap.tabs).forEach(([n, rows]) => {
    const sh = ss.insertSheet(n);
    rows.forEach((r, i) => (sh.rows[i] = Array.isArray(r) ? r.slice() : r));
  });
  return s;
};
// The record written as an older device left it: its answers confirmed at the times given (ms ago).
const aged = (A, ages) => {
  const R = rec(A);
  R.L = R.L.map((x, i) => [Date.now() - ages[i], x[1]]);
  A.store.set(KEY, R);
};

test('a confirmed answer is kept about 14 days, then dropped; never the answers still queued', async () => {
  const s = loadCodeGs(withData()),
    A = page(s, {SYNC: acct()});
  A.play('k1');
  A.play('k2', 'Porites', 0);
  await A.syncPush();
  eq(idsOf(s), ['k1', 'k2']);
  eq(A.ctx.SYNC.log.length, 0, 'the queue drops them once confirmed');
  const R = rec(A);
  eq([R.n, R.u, keptIds(A), R.r], ['Ana', URL0, ['k1', 'k2'], []], 'kept, by the address that confirmed them');
  assert.ok(
    R.L.every(x => Math.abs(x[0] - Date.now()) < 60e3),
    'with the time they were confirmed'
  );
  assert.strictEqual(R.L[0][1].ch, 'Acropora Montipora Porites Pocillopora', 'the answer whole, as it was queued');
  // 13.9 and 14.1 days later: the older one goes at the next write, the other stays.
  aged(A, [14.1 * DAY, 13.9 * DAY]);
  eq(
    A.ackedOf(A.ctx.SYNC).L.map(x => x[1].id),
    ['k2'],
    'past 14 days it is no longer read'
  );
  A.play('k3');
  await A.syncPush();
  eq(keptIds(A), ['k2', 'k3'], 'nor written again');
  aged(A, [14.1 * DAY, 0]);
  A.play('k4');
  await A.syncPush();
  eq(keptIds(A), ['k3', 'k4']);
});

test('a restored sheet gets the answers confirmed since its backup again, once, each logged and counted once', async () => {
  const s = loadCodeGs(withData()),
    A = page(s, {SYNC: acct()});
  A.play('r1');
  await A.syncPush();
  const snap = snapshot(s); // the backup: r1 in it
  A.play('r2', 'Porites');
  await A.syncPush();
  A.play('r3', 'Montipora', 0);
  await A.syncPush();
  eq(idsOf(s), ['r1', 'r2', 'r3']);
  eq(keptIds(A), ['r1', 'r2', 'r3']);
  // The sheet is lost and restored from the backup, at a new address (docs/BACKUP.md "Restore", step 5).
  const s2 = restoreOf(snap);
  eq(idsOf(s2), ['r1'], 'the restore lost r2 and r3');
  // On the same address (no restore), a start-up sync sends nothing again.
  const same = restart(A, s);
  await same.syncPull();
  eq(same.reqs.flatMap(sentIds), [], 'no signal: nothing sent again');
  const B = restart(A, s2, {url: URL2});
  // The fish's units in (app.js UNITS), so its replay is asked with the corals' (sync.js rvsAsk), at its current version.
  B.ctx.UNITS = {fish: {gen: () => [], slate: () => []}};
  B.store.set(C.subjKey('fish', 'rv'), C.subjectOf('fish').replayed.rvs().at(-1).v);
  await B.syncPull(); // the start-up sync: answers to send again make it a save
  eq(idsOf(s2), ['r1', 'r2', 'r3'], 'r2 and r3 back; r1, which the backup held, not twice');
  eq(B.reqs.map(sentIds).flat().sort(), ['r1', 'r2', 'r3'], 'each sent again once');
  // The save that carries them asks every subject's replay (rule D9): the corals' rv and each other subject's in rvs.
  const carry = B.reqs.find(r => sentIds(r).includes('r2')).body;
  assert.ok(carry.rv === 0 && carry.rvs && Object.keys(carry.rvs).length, JSON.stringify({rv: carry.rv, rvs: carry.rvs}));
  eq(
    Object.values(carry.rvs).filter(v => v !== 0),
    [],
    JSON.stringify(carry.rvs)
  );
  assert.ok(
    evs(B).some(m => m === 'sheet address changed: 3 confirmed answers to send again'),
    evs(B).join(' | ')
  );
  const R = rec(B);
  eq([R.u, R.r, keptIds(B).sort()], [URL2, [], ['r1', 'r2', 'r3']], 'kept again, by the new address');
  // The progress follows the log the answers came back to (the replay asked for, rule D9), here and on the sheet:
  // the backup's older copy, merged at the first load, does not stay.
  eq([total(B.ctx.P), savedTotal(s2)], [3, 3], 'the three answers counted once, on the device and in the saved copy');
  assert.ok(!B.ctx.SYNC.lg, 'the replay asked for no longer once every answer is back');
  // Once: the next syncs and a restart send only what is new.
  const from = B.reqs.length;
  B.play('r4');
  await B.syncPush();
  await B.syncPull();
  const D = restart(B, s2, {url: URL2});
  await D.syncPull();
  eq([...B.reqs.slice(from), ...D.reqs].flatMap(sentIds), ['r4']);
  eq(idsOf(s2), ['r1', 'r2', 'r3', 'r4']);
  // The replay of the restored log counts each answer once (rule D9).
  const rp = s2.get({name: 'Ana', pin: '1234', rv: 0}).replay;
  assert.strictEqual(rp && rp.n, 4, JSON.stringify(rp && {n: rp.n}));
});

test('a restart before the confirmation: the answer goes again, is logged once and kept once', async () => {
  const s = loadCodeGs(withData());
  let lose = -1;
  const A = page(s, {SYNC: acct(), lost: (k, b, n) => n === lose});
  A.play('s0');
  await A.syncPush();
  A.play('s1', 'Porites');
  lose = A.reqs.length; // the save: logged on the sheet, its reply never comes
  await A.syncPush();
  eq([idsOf(s), A.ctx.SYNC.log.map(a => a.id), keptIds(A)], [['s0', 's1'], ['s1'], ['s0']], 'still queued here');
  // Another answer queued, then the app closed before any send (the account record as syncSoon stores it).
  A.play('s2', 'Montipora', 0);
  A.store.set('reefid-account', A.ctx.SYNC);
  const B = restart(A, s);
  await B.syncPull();
  eq(idsOf(s), ['s0', 's1', 's2'], 'each logged once');
  eq([B.ctx.SYNC.log, keptIds(B)], [[], ['s0', 's1', 's2']], 'kept once each');
});

test('the resend goes a batch at a time beside the queue, never past what one send logs, and waits after a busy', async () => {
  const s = loadCodeGs(withData()),
    A = page(s, {SYNC: acct()});
  A.play('b0');
  await A.syncPush();
  // 1,200 answers confirmed by the old address, none of them on the restored sheet.
  const many = Array.from({length: 1200}, (_, i) => [Date.now() - DAY, qa('m' + i, 'Acropora', 1, T(1000 + i))]);
  A.store.set(KEY, {...rec(A), L: [...rec(A).L, ...many]});
  const s2 = restoreOf(snapshot(s));
  // The sheet over its cap on new answers: the save with a batch is refused, the next tries go without it.
  let busy = true;
  const B = restart(A, s2, {
    url: URL2,
    net: (k, b) => (busy && k === 'post' && (b.answers || []).some(a => /^m/.test(a.id)) ? {ok: false, error: 'busy'} : undefined)
  });
  B.play('q1');
  await B.syncPush();
  const saves = () => B.reqs.filter(r => r.kind === 'post');
  eq(sentIds(saves()[0]).slice(0, 1), ['q1'], 'the queue first');
  assert.strictEqual(sentIds(saves()[0]).length, 1 + B.ACKED.BATCH, 'then one batch');
  assert.ok(rec(B).h > Date.now() + 5 * 36e5, 'refused as busy: held about 6 hours');
  const n1 = saves().length;
  await B.syncPush();
  eq(saves().slice(n1).flatMap(sentIds), ['q1'], 'the queue alone while held');
  assert.ok(idsOf(s2).includes('q1') && !B.ctx.SYNC.log.length, 'and saved');
  assert.strictEqual(rec(B).r.length, 1200 + 1, 'every kept answer still to send (b0 too)');
  // Held no more: the rest goes a batch a save, and the restored log holds every answer once.
  busy = false;
  B.store.set(KEY, {...rec(B), h: Date.now() - 1});
  const n0 = saves().length;
  for (let i = 0; i < 4 && rec(B).r.length; i++) await B.syncPush();
  assert.ok(
    saves()
      .slice(n0)
      .every(r => sentIds(r).length <= B.ACKED.BATCH),
    'a batch at most a save'
  );
  const got = idsOf(s2);
  assert.strictEqual(rec(B).r.length, 0);
  assert.strictEqual(got.length, new Set(got).size, 'no answer twice');
  assert.strictEqual(got.filter(id => /^m/.test(id)).length, 1200);
  // A queue already near what one send logs: the batch only fills the room left.
  const D = restart(B, s2, {url: 'https://script.google.com/macros/s/again/exec'});
  D.ctx.SYNC.log = Array.from({length: 1800}, (_, i) => qa('w' + i, 'Acropora', 1, T(5000 + i)));
  await D.syncPush();
  const first = sentIds(D.reqs.find(r => r.kind === 'post'));
  assert.strictEqual(first.length, D.ACKED.SEND, 'the queue and 200 of the kept: 2,000 in all');
});

test('the record never holds more than ACKED.MAX, a full backlog still held after a busy included', async () => {
  const s = loadCodeGs(withData()),
    full = Array.from({length: 2000}, (_, i) => [Date.now() - DAY, qa('h' + i, 'Acropora', 1, T(100 + i))]),
    A = page(s, {SYNC: acct(), ls: {[KEY]: JSON.stringify({n: 'Ana', u: URL0, L: [], r: full, h: Date.now() + 36e5})}});
  A.play('n1');
  await A.syncPush();
  eq(A.reqs.flatMap(sentIds), ['n1'], 'held: the queue alone');
  const R = rec(A);
  eq([R.r.length, R.L.length], [2000, 0], 'no room left: the newly confirmed answer is not kept past the cap');
});

test('the record is the account’s: another account’s is never sent, sign-out drops it, a full storage keeps the newer half', async () => {
  const s = loadCodeGs(withData()),
    A = page(s, {
      SYNC: acct(),
      url: URL2,
      ls: {[KEY]: JSON.stringify({n: 'Ben', u: URL0, L: [[Date.now(), qa('x1', 'Acropora', 1, T(1))]], r: []})}
    });
  A.play('a1');
  await A.syncPush();
  eq(A.reqs.flatMap(sentIds), ['a1'], "Ben's answers never go under Ana's name");
  eq([rec(A).n, keptIds(A)], ['Ana', ['a1']]);
  const src = fs.readFileSync(path.join(__dirname, '..', 'sync.js'), 'utf8'),
    so = src.slice(src.indexOf('function signOutClear('), src.indexOf('function bindSync('));
  assert.ok(/ACKED\.KEY/.test(so) && /ACKED\.ANON/.test(so), 'signOutClear drops the record (rule D7)');
  // and the sign-out button asks a second click while answers are still to send again (bindSync).
  assert.ok(
    /off\.onclick = \(\) => \{\s*if \(\(SYNC\.dirty \|\| \(SYNC\.log \|\| \[\]\)\.length \|\| ackedOf\(SYNC\)\.r\.length\) && !off\.dataset\.armed\)/.test(
      src
    ),
    'the sign-out confirmation counts the answers still to send again'
  );
  // The storage refuses a record past 1,500 characters (about 7 answers): the newer ones are kept.
  const set = A.ctx.localStorage.setItem;
  A.ctx.localStorage.setItem = (k, v) => {
    if (k === KEY && String(v).length > 1500) throw new Error('QuotaExceededError');
    return set(k, v);
  };
  for (let i = 0; i < 12; i++) A.play('f' + i);
  await A.syncPush();
  const k = keptIds(A);
  assert.ok(k.length > 0 && k.length < 13 && k.at(-1) === 'f11', k.join());
});

test('signed out: on a new address, the answers played here in the last 14 days are queued again, once', () => {
  const s = loadCodeGs(withData()),
    now = Date.now(),
    a = (id, ago) => qa(id, 'Acropora', 1, new Date(now - ago).toISOString()),
    log0 = [a('o1', 20 * DAY), a('o2', 3 * DAY), a('o3', DAY), a('o4', 0)];
  const ls = {'reefid-log0': JSON.stringify(log0), 'reefid-anonq': JSON.stringify([log0[3]]), 'reefid-anon-resent': '"2026-11-03"'};
  // No address known yet (the first start with this code): it takes this one, nothing queued.
  const A = page(s, {ls});
  A.anonResend();
  eq([A.store.get('reefid-anon-url', ''), A.store.get('reefid-anonq', []).map(x => x.id)], [URL0, ['o4']]);
  // The sheet restored at a new address: o2 and o3 again, o1 too old, o4 still queued.
  const B = page(s, {ls: {...ls, 'reefid-anon-url': JSON.stringify(URL0)}, url: URL2});
  B.anonResend();
  eq(
    B.store.get('reefid-anonq', []).map(x => x.id),
    ['o2', 'o3', 'o4']
  );
  assert.strictEqual(B.store.get('reefid-anon-url', ''), URL2);
  assert.ok(evs(B).includes('sheet address changed: 2 answers played signed out to send again'));
  B.store.set('reefid-anonq', []);
  B.anonResend();
  eq(B.store.get('reefid-anonq', []), [], 'once');
});
