require('./slot.js').testGuard();
// Confirmed answers kept (sync.js ACKED, ackedBatch, ackedAdd, anonMoved; docs/spec/sync.md "Confirmed answers kept";
// REE-335, Pierre 2026-11-27): a device keeps the answers the sheet confirmed for about 14 days and sends them again,
// once, to a sheet restored from its backup, which answers at another address; its progress then catches up with the
// replay of the restored log right after that resend (ACKED p, ackedSignal, ackedClear, lgFor; REE-364). The app's own sync code on stubs
// (tests/syncpage.js), against the sync script on an in-memory sheet (tests/gas.js); the restore is a copy of the
// sheet's tabs and Script Properties at the snapshot, as tests/restore.test.js checks a backup brings back. Synthetic
// players only; nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const {page, qa, T, withData, loadCodeGs, URL0} = require('./syncpage.js');
const C = require('../core.js');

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
const restoreOf = (snap, files = withData) => {
  const s = loadCodeGs(files()),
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
  A.play('k2', 'coral:genus:Porites', 0);
  await A.syncPush();
  eq(idsOf(s), ['k1', 'k2']);
  eq(A.ctx.SYNC.log.length, 0, 'the queue drops them once confirmed');
  const R = rec(A);
  eq([R.n, R.u, keptIds(A), R.r], ['Ana', URL0, ['k1', 'k2'], []], 'kept, by the address that confirmed them');
  assert.ok(
    R.L.every(x => Math.abs(x[0] - Date.now()) < 60e3),
    'with the time they were confirmed'
  );
  assert.strictEqual(
    R.L[0][1].ch,
    ['Acropora', 'Montipora', 'Porites', 'Pocillopora'].map(n => 'coral:genus:' + n).join(' '),
    'the answer whole, as it was queued'
  );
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
  A.play('r2', 'coral:genus:Porites');
  await A.syncPush();
  A.play('r3', 'coral:genus:Montipora', 0);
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
  await B.syncPull(); // the start-up sync: answers to send again make it a save
  eq(idsOf(s2), ['r1', 'r2', 'r3'], 'r2 and r3 back; r1, which the backup held, not twice');
  eq(B.reqs.map(sentIds).flat().sort(), ['r1', 'r2', 'r3'], 'each sent again once');
  assert.ok(
    evs(B).some(m => m === 'sheet address changed: 3 confirmed answers to send again'),
    evs(B).join(' | ')
  );
  const R = rec(B);
  eq([R.u, R.r, keptIds(B).sort()], [URL2, [], ['r1', 'r2', 'r3']], 'kept again, by the new address');
  // (The progress catches up at once: the recovery replay, tested below, REE-364.)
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
  A.play('s1', 'coral:genus:Porites');
  lose = A.reqs.length; // the save: logged on the sheet, its reply never comes
  await A.syncPush();
  eq([idsOf(s), A.ctx.SYNC.log.map(a => a.id), keptIds(A)], [['s0', 's1'], ['s1'], ['s0']], 'still queued here');
  // Another answer queued, then the app closed before any send (the account record as syncSoon stores it).
  A.play('s2', 'coral:genus:Montipora', 0);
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
  const many = Array.from({length: 1200}, (_, i) => [Date.now() - DAY, qa('m' + i, 'coral:genus:Acropora', 1, T(1000 + i))]);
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
  D.ctx.SYNC.log = Array.from({length: 1800}, (_, i) => qa('w' + i, 'coral:genus:Acropora', 1, T(5000 + i)));
  await D.syncPush();
  const first = sentIds(D.reqs.find(r => r.kind === 'post'));
  assert.strictEqual(first.length, D.ACKED.SEND, 'the queue and 200 of the kept: 2,000 in all');
});

test('the record never holds more than ACKED.MAX, a full backlog still held after a busy included', async () => {
  const s = loadCodeGs(withData()),
    full = Array.from({length: 2000}, (_, i) => [Date.now() - DAY, qa('h' + i, 'coral:genus:Acropora', 1, T(100 + i))]),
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
      ls: {[KEY]: JSON.stringify({n: 'Ben', u: URL0, L: [[Date.now(), qa('x1', 'coral:genus:Acropora', 1, T(1))]], r: []})}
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
    a = (id, ago) => qa(id, 'coral:genus:Acropora', 1, new Date(now - ago).toISOString()),
    log0 = [a('o1', 20 * DAY), a('o2', 3 * DAY), a('o3', DAY), a('o4', 0)];
  // (o4 queued under the queue's old key, a second copy: moved in at start-up as its id, sync.js anonQIn)
  const ls = {'reefid-log0': JSON.stringify(log0), 'reefid-anonq': JSON.stringify([log0[3]]), 'reefid-anon-resent': '"2026-11-03"'},
    Q = 'reefid-anon-queue';
  // No address known yet (the first start with this code): it takes this one, nothing queued.
  const A = page(s, {ls});
  A.anonResend();
  eq([A.store.get('reefid-anon-url', ''), A.store.get(Q, [])], [URL0, ['o4']]);
  // The sheet restored at a new address: o2 and o3 again, o1 too old, o4 still queued; each by its id (LOG0 holds it).
  const B = page(s, {ls: {...ls, 'reefid-anon-url': JSON.stringify(URL0)}, url: URL2});
  B.anonResend();
  eq(B.store.get(Q, []), ['o2', 'o3', 'o4']);
  assert.strictEqual(B.store.get('reefid-anon-url', ''), URL2);
  assert.ok(evs(B).includes('sheet address changed: 2 answers played signed out to send again'));
  B.store.set(Q, []);
  B.anonResend();
  eq(B.store.get(Q, []), [], 'once');
});

// ---- The progress after the resend: the recovery replay (REE-364) ----

// Each unit's answers counted, [ok, ko], for the units answered; the level's left out (the game's answers counted here
// never move it, A.play), and a unit only met as a wrong answer's choice (its false alarms, no answer of its own).
const counts = X =>
  Object.fromEntries(
    Object.entries(X || {})
      .filter(([k, x]) => !k.startsWith('~') && x && typeof x === 'object' && (x.ok || x.ko))
      .map(([k, x]) => [k, [x.ok || 0, x.ko || 0]])
      .sort()
  );
// The units in the scheme's spelling, as the app asks them (core.js idformParam).
const IDF = C.idSwitchedList().length ? {idform: C.idSwitchedList().join(',')} : {};
// The replay of Ana's whole log on sheet s, as a load asks it (rules version 0): the corals', or another subject's.
const replayOf = (s, sid = 'coral') => {
  const j = s.get({name: 'Ana', pin: '1234', rv: sid === 'coral' ? 0 : C.RV, ...(sid === 'coral' ? {} : {['rv_' + sid]: 0}), ...IDF});
  return sid === 'coral' ? j.replay : (j.replays || {})[sid];
};
// A subject's progress as Ana's saved copy on sheet s holds it.
const savedOf = (s, sid = 'coral') =>
  JSON.parse(C.keysIn(s.get({name: 'Ana', pin: '1234', ...IDF}).data)[C.subjKey(sid, 'progress')] || '{}');
// The marks of the recovery replay still due (ACKED p).
const marks = A => Object.keys((rec(A) && rec(A).p) || {}).sort();
// The rules versions asked by every request from n on: the corals' rv and the others' rvs (a load's rv_<subject>).
const asked = (A, n = 0) =>
  A.reqs.slice(n).flatMap(r => {
    const b = r.body || {},
      o = Object.entries(b.rvs || {}).map(([k, v]) => [k, Number(v)]);
    Object.keys(b)
      .filter(k => k.startsWith('rv_'))
      .forEach(k => o.push([k.slice(3), Number(b[k])]));
    return b.rv === undefined ? o : [['coral', Number(b.rv)], ...o];
  });

test('after a restore, the progress is the replay of the restored log right after the resend, saved, then adopted no more', async () => {
  const s = loadCodeGs(withData()),
    A = page(s, {SYNC: acct()});
  A.play('p1');
  await A.syncPush();
  const snap = snapshot(s); // the backup: p1 in it
  A.play('p2', 'coral:genus:Porites');
  A.play('p3', 'coral:genus:Montipora', 0);
  await A.syncPush();
  A.play('p4');
  await A.syncPush();
  const before = counts(A.ctx.P);
  const s2 = restoreOf(snap);
  const B = restart(A, s2, {url: URL2});
  await B.syncPull(); // the start-up sync: the signal read before its load, the resend, the replay adopted
  eq(idsOf(s2), ['p1', 'p2', 'p3', 'p4'], 'the log back');
  const rp = replayOf(s2);
  assert.strictEqual(rp.n, 4);
  eq(counts(B.ctx.P), counts(rp.rec), "the device's progress: the replay of the restored log, every answer once");
  eq(counts(B.ctx.P), before, 'as the device held it before the restore');
  // (the plain merge with the backup's copy would have left p1 alone: the count low until a later replay)
  assert.notDeepStrictEqual(counts(rp.rec), counts(replayOf(restoreOf(snap)).rec));
  eq(counts(savedOf(s2)), counts(rp.rec), 'and saved on the restored sheet, for the other devices');
  assert.ok(!marks(B).includes('coral'), 'the mark gone once adopted with nothing left to send again');
  eq([rec(B).r, B.ctx.SYNC.dirty], [[], undefined], 'nothing left to send, nothing unsaved');
  // Idempotent: the next syncs ask the version applied, adopt nothing and count nothing twice.
  const n = B.reqs.length,
    P0 = copy(B.ctx.P);
  await B.syncPull();
  B.ctx.SYNC.dirty = true;
  await B.syncPush();
  assert.ok(
    asked(B, n).every(([k, v]) => k !== 'coral' || v === C.RV),
    JSON.stringify(asked(B, n))
  );
  eq(B.ctx.P, P0, 'nothing adopted again');
  B.play('p5', 'coral:genus:Porites');
  await B.syncPush();
  eq(counts(B.ctx.P), counts(replayOf(s2).rec), 'a new answer counted once');
  assert.strictEqual(replayOf(s2).n, 5);
  // A restart on the restored sheet's address: no signal, no mark, nothing asked again.
  const D = restart(B, s2, {url: URL2});
  await D.syncPull();
  assert.ok(asked(D).every(([k, v]) => k !== 'coral' || v === C.RV));
  eq(counts(D.ctx.P), counts(B.ctx.P));
});

test('a restore with no answer kept to send again: the start-up pull asks the replay, adopts it and saves it', async () => {
  const s = loadCodeGs(withData()),
    A = page(s, {SYNC: acct()});
  A.play('e1');
  await A.syncPush();
  const snap = snapshot(s);
  // Its kept answers gone (older than 14 days): the signal alone, from the address the record names.
  A.store.set(KEY, {...rec(A), L: []});
  const s2 = restoreOf(snap);
  const B = restart(A, s2, {url: URL2});
  await B.syncPull();
  eq(marks(B).includes('coral'), false, 'adopted from the load: nothing was left to send again');
  assert.ok(
    asked(B).some(([k, v]) => k === 'coral' && v === 0),
    'the load asked the replay'
  );
  eq(counts(B.ctx.P), counts(replayOf(s2).rec));
  assert.strictEqual(B.ctx.SYNC.dirty, true, 'its progress to save (syncSoon)');
});

// The resend ACKED.BATCH a save: n kept answers, none on the restored sheet.
async function backlog(n) {
  const s = loadCodeGs(withData()),
    A = page(s, {SYNC: acct()});
  A.play('b0');
  await A.syncPush();
  const many = Array.from({length: n}, (_, i) => [Date.now() - DAY, qa('m' + i, 'coral:genus:Acropora', i % 4 ? 1 : 0, T(1000 + i))]);
  A.store.set(KEY, {...rec(A), L: [...rec(A).L, ...many].slice(-A.ACKED.MAX)});
  const s2 = restoreOf(snapshot(s));
  const B = restart(A, s2, {url: URL2});
  await B.syncPull(); // one sync: each batch's reply adopted, the next batch with the save that follows
  const saves = B.reqs.filter(r => r.kind === 'post' && !r.body.ld),
    got = idsOf(s2),
    rp = replayOf(s2);
  assert.strictEqual(rec(B).r.length, 0, 'every kept answer sent again');
  assert.strictEqual(got.length, new Set(got).size, 'none twice');
  assert.ok(
    saves.every(r => sentIds(r).length <= B.ACKED.BATCH),
    'a batch at most a save'
  );
  eq(counts(B.ctx.P), counts(rp.rec), 'the progress: the replay of the whole restored log');
  eq(counts(savedOf(s2)), counts(rp.rec), 'saved: the last save carries it');
  assert.ok(!marks(B).includes('coral'));
  assert.ok(!B.ctx.SYNC.dirty, 'nothing left unsaved');
  return {B, s2, saves, rp};
}

test('1,200 kept answers: three batches, the progress caught up and saved in the same sync', async () => {
  const {saves, rp} = await backlog(1200);
  assert.strictEqual(rp.n, 1201);
  assert.strictEqual(saves.filter(r => sentIds(r).length).length, 3);
});

test('2,000 kept answers: four batches of 500, then the save of the progress their last replay leaves', async () => {
  const {B, saves, rp, s2} = await backlog(2000);
  assert.strictEqual(rp.n, 2001, 'the 2,000 kept (ACKED.MAX) and b0, which the backup held');
  eq(
    saves.map(r => sentIds(r).length),
    [500, 500, 500, 500, 0],
    'its own allowance: the last save after the fourth adoption'
  );
  // Idempotent.
  const n = B.reqs.length;
  B.ctx.SYNC.dirty = true;
  await B.syncPush();
  assert.ok(asked(B, n).every(([k, v]) => k !== 'coral' || v === C.RV));
  eq(counts(B.ctx.P), counts(replayOf(s2).rec));
});

test('a resend held after busy: the replay is not adopted save after save, the mark waits', async () => {
  const s = loadCodeGs(withData()),
    A = page(s, {SYNC: acct()});
  A.play('h0');
  await A.syncPush();
  A.play('h1');
  await A.syncPush();
  const s2 = restoreOf(snapshot(s));
  const B = restart(A, s2, {url: URL2});
  B.store.set(KEY, {...rec(B), r: rec(B).L, L: [], u: URL2, p: {coral: Date.now()}, h: Date.now() + 36e5});
  const n = B.reqs.length;
  await B.syncPull();
  B.play('h2');
  await B.syncPush();
  const saves = B.reqs.slice(n).filter(r => r.kind === 'post' && !r.body.ld);
  assert.ok(saves.length <= 3, `${saves.length} saves`);
  eq(marks(B), ['coral'], 'still due: the answers wait');
  // The mark lapses ACKED.DAYS after it was set.
  B.store.set(KEY, {...rec(B), p: {coral: Date.now() - 14.1 * DAY}});
  eq(Object.keys(B.ackedOf(B.ctx.SYNC).p), []);
});

// ---- Fish and sea slugs: each subject its own mark; a subject whose units are not in keeps its mark until they are ----

const ROOT = path.join(__dirname, '..'),
  FJ = fs.readFileSync(path.join(ROOT, 'fish.json'), 'utf8'),
  SJ = fs.readFileSync(path.join(ROOT, 'seaslug.json'), 'utf8'),
  FGEN = C.treeReplayGen(C.idsOfFile(JSON.parse(FJ), 'fish.json')),
  SGEN = C.subjectOf('seaslug').replayed.gen(C.idsOfFile(JSON.parse(SJ), 'seaslug.json'));
// GitHub main as the sheet reads it: the corals' files and the fish's and sea slugs' own.
const withSubjects = () => {
  const base = withData();
  return {
    fetch: url =>
      /\/main\/fish\.json$/.test(url)
        ? {getResponseCode: () => 200, getContentText: () => FJ}
        : /\/main\/seaslug\.json$/.test(url)
          ? {getResponseCode: () => 200, getContentText: () => SJ}
          : base.fetch(url)
  };
};
// An answer of subject sid as the app queues it, the subject's progress counted as the game does.
const playS = (A, sid, id, i, ok = 1) => {
  const [g, o, rk] =
      sid === 'fish'
        ? ['fish:family:Damselfishes', 'fish:family:Butterflyfishes', 'family']
        : ['seaslug:genus:Chromodoris', 'seaslug:genus:Nembrotha', 'genus'],
    t = T(3000 + i),
    k = C.subjKey(sid, 'progress'),
    P = A.store.get(k, {}) || {},
    x = (P[g] = P[g] || {ok: 0, ko: 0, h: ''});
  x[ok ? 'ok' : 'ko']++;
  x.at = Date.parse(t);
  A.store.set(k, P);
  A.ctx.SYNC.log = [
    ...(A.ctx.SYNC.log || []),
    {
      id,
      t,
      s: sid,
      rk,
      g,
      a: ok ? g : o,
      ok: ok ? 1 : 0,
      m: 'quiz',
      ph: sid + '-' + i,
      ch: [g, o].join(' '),
      e: 0.8,
      th: 1,
      sc: {d: 0, r: 1}
    }
  ];
  A.ctx.SYNC.dirty = true;
};
const fishP = A => A.store.get(C.subjKey('fish', 'progress'), {}),
  slugP = A => A.store.get(C.subjKey('seaslug', 'progress'), {});

test('fish and sea slugs: each subject caught up by its own replay, a subject whose units come in late once they are', async () => {
  const on = {fish: true, seaslug: true},
    units = {fish: () => (on.fish ? FGEN : null), seaslug: () => (on.seaslug ? SGEN : null)},
    s = loadCodeGs(withSubjects()),
    A = page(s, {SYNC: acct(), units});
  A.play('c1');
  playS(A, 'fish', 'f1', 1);
  playS(A, 'seaslug', 'n1', 1);
  await A.syncPush();
  const snap = snapshot(s);
  A.play('c2', 'coral:genus:Porites');
  playS(A, 'fish', 'f2', 2, 0);
  playS(A, 'fish', 'f3', 3);
  playS(A, 'seaslug', 'n2', 2);
  playS(A, 'seaslug', 'n3', 3, 0);
  await A.syncPush();
  const want = {fish: counts(fishP(A)), seaslug: counts(slugP(A))};
  eq(want, {fish: {'fish:family:Damselfishes': [2, 1]}, seaslug: {'seaslug:genus:Chromodoris': [2, 1]}});
  const s2 = restoreOf(snap, withSubjects);
  // The sea slugs' units not in yet on this device (a subject not opened since the start).
  on.seaslug = false;
  const B = restart(A, s2, {url: URL2, units});
  await B.syncPull();
  eq(idsOf(s2).sort(), ['c1', 'c2', 'f1', 'f2', 'f3', 'n1', 'n2', 'n3']);
  eq(counts(fishP(B)), counts(replayOf(s2, 'fish').rec), 'the fish: their replay of the restored log');
  eq(counts(fishP(B)), want.fish);
  eq(marks(B), ['seaslug'], 'the corals and the fish done; the sea slugs wait for their units');
  assert.ok(!asked(B).some(([k]) => k === 'seaslug'), 'their replay not asked while their units are out');
  // Their units in: the next pull asks their replay, adopts it (nothing left to send again) and the save follows.
  on.seaslug = true;
  await B.syncPull();
  assert.ok(asked(B).some(([k, v]) => k === 'seaslug' && v === 0));
  eq(marks(B), [], 'every mark gone');
  eq(counts(slugP(B)), counts(replayOf(s2, 'seaslug').rec), 'the sea slugs: their replay of the restored log');
  eq(counts(slugP(B)), want.seaslug);
  await B.syncPush(); // (syncSoon's timer, run here)
  eq(counts(savedOf(s2, 'seaslug')), want.seaslug, 'and saved');
  eq(counts(savedOf(s2, 'fish')), want.fish);
  // Idempotent: nothing asked from version 0 again.
  const n = B.reqs.length;
  B.ctx.SYNC.dirty = true;
  await B.syncPush();
  assert.ok(
    asked(B, n).every(([, v]) => v > 0),
    JSON.stringify(asked(B, n))
  );
  eq([counts(fishP(B)), counts(slugP(B))], [want.fish, want.seaslug]);
});
