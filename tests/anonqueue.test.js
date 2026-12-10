require('./slot.js').testGuard();
// The anonymous send queue stored once (sync.js ANONQ, anonLog, anonQueue, anonPut, anonQIn, anonJoin; REE-453, under
// REE-335). The answers played signed out are stored in LOG0 alone; the queue names each by its id, and holds whole only
// an answer LOG0 does not (its write failed). The old queue (reefid-anonq, a second copy of every answer) is moved in at
// start-up and whenever another tab's old app writes it again; nothing is lost: every answer still goes to the sheet and
// sign-in still adopts it. A write the storage refuses is said (an Events line), never silent, and the queue stays in
// the tab's memory. Made-up answers only; nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert');
const {page, qa, T, withData, loadCodeGs} = require('./syncpage.js');
const {keptPage, memStorage, read} = require('./kept.js');

const LOG = 'reefid-log0',
  Q = 'reefid-anon-queue',
  OLD = 'reefid-anonq';
const copy = o => (o === undefined ? o : JSON.parse(JSON.stringify(o))),
  eq = (a, b, why) => assert.deepStrictEqual(copy(a), copy(b), why);
const settle = () => new Promise(r => setImmediate(r)).then(() => new Promise(r => setImmediate(r)));
const ans = (id, i) => qa(id, 'coral:genus:Acropora', i % 2, T(i));

test('an old device holding the queue twice: moved into one at start-up, every answer still sent, sign-in still adopts them', async () => {
  const L = [ans('m1', 1), ans('m2', 2), ans('m3', 3)],
    lone = ans('m4', 4), // queued by an old app whose LOG0 write failed: in the old queue only
    old = {
      'reefid-anon-id': JSON.stringify('abcdefghij'),
      'reefid-anon-resent': JSON.stringify('2026-11-03'),
      [LOG]: JSON.stringify(L),
      [OLD]: JSON.stringify([L[1], L[2], lone])
    };
  const s = loadCodeGs(withData()),
    A = page(s, {ls: old});
  eq(A.store.get(OLD, null), null, 'the old key is gone');
  eq(A.store.get(Q, null), ['m2', 'm3', lone], 'one store: the answers LOG0 holds by id, the other whole');
  eq(A.store.get(LOG, []), L, 'LOG0 untouched');
  // A queue of every answer (offline) weighs one copy of them, not two: LOG0's answers are only named in it.
  const full = {...old, [OLD]: JSON.stringify([...L, lone])},
    C2 = page(loadCodeGs(withData()), {ls: full}),
    now = C2.ctx.localStorage.getItem(Q).length;
  eq(C2.store.get(Q, null), ['m1', 'm2', 'm3', lone]);
  assert.strictEqual(now, full[OLD].length - JSON.stringify(L).length + JSON.stringify(['m1', 'm2', 'm3']).length, 'stored once');
  // The next send carries every answer once, and they leave the queue once the sheet logs them.
  A.ctx.sendAnon();
  await settle();
  const sent = A.reqs.filter(r => r.body && r.body.anonAnswers);
  eq(
    sent.map(r => r.body.anonAnswers.map(a => a.id)),
    [['m2', 'm3', 'm4']],
    'sent once, whole'
  );
  eq(sent[0].body.anonAnswers, [L[1], L[2], lone], 'as played');
  eq(A.store.get(Q, null), [], 'confirmed: the queue empty');
  eq(A.store.get(LOG, []), L, 'LOG0 keeps them until sign-in');
  // Signing in on the old device: the account's log adopts LOG0's answers and the one the old queue held alone.
  const B = page(loadCodeGs(withData()), {ls: old});
  B.ctx.signIn('Ana', '1234', {found: false});
  eq(
    B.ctx.SYNC.log.map(a => a.id),
    ['m1', 'm2', 'm3', 'm4'],
    'every answer joins the account'
  );
  eq([B.store.get(Q, null), B.store.get(OLD, null), B.store.get(LOG, null)], [null, null, null], 'the device keys dropped');
});

// sync.js's queue on app.js's own store (tests/kept.js), KEPT_CHECK on: the storage can refuse writes (full).
function anonPage(ls) {
  const evs = [],
    extra = {
      LOG0: LOG,
      ANONQ: Q,
      ANONQ_OLD: OLD,
      soon: 0,
      ev: (k, o) => evs.push(k + ': ' + o.msg),
      setTimeout: f => f(),
      console: {warn: () => {}}
    };
  extra.anonSoon = () => extra.soon++;
  const pg = keptPage({check: true, anon: true, extra, ...(ls ? {ls} : {})});
  return {
    pg,
    soon: () => extra.soon,
    evs,
    anonLog: pg.anonLog,
    anonQueue: pg.anonQueue,
    anonPut: pg.anonPut,
    anonJoin: pg.anonJoin,
    raw: k => pg.ls.raw.get(k)
  };
}

test('a write the storage refuses is said, never silent, and the queue is kept in memory until a write succeeds', () => {
  const P = anonPage(),
    [a1, a2, a3] = [ans('w1', 1), ans('w2', 2), ans('w3', 3)];
  P.anonLog(a1);
  eq([JSON.parse(P.raw(LOG)), JSON.parse(P.raw(Q))], [[a1], ['w1']], 'stored once: LOG0 the answer, the queue its id');
  eq(P.evs, []);
  // The storage full: neither write takes; both are said, and the answer is still queued, in memory.
  P.pg.ls.full = true;
  assert.strictEqual(P.pg.store.set('x', 1), false, 'app.js store.set says the write failed');
  assert.strictEqual(P.pg.keptPush(LOG, a2, 2000), false, 'and so does keptPush');
  P.anonLog(a2);
  eq(P.evs, [
    'sync: answer played signed out not stored on this device (storage full?)',
    'sync: anonymous queue not stored on this device (storage full?): kept in memory for this visit'
  ]);
  eq([JSON.parse(P.raw(LOG)), JSON.parse(P.raw(Q))], [[a1], ['w1']], 'the storage as before');
  eq(P.anonQueue(), [a1, a2], 'the queue in memory keeps it');
  assert.strictEqual(P.soon(), 2, 'its send planned');
  // Room again: the next answer stores the queue, the one LOG0 never took whole, and the memory is let go.
  P.pg.ls.full = false;
  P.anonLog(a3);
  eq(JSON.parse(P.raw(LOG)), [a1, a3]);
  eq(JSON.parse(P.raw(Q)), ['w1', a2, 'w3'], 'w2 whole: LOG0 does not hold it');
  eq(P.anonQueue(), [a1, a2, a3]);
  eq(P.anonJoin(JSON.parse(P.raw(LOG))), [a1, a3, a2], 'sign-in adopts it too');
  // A confirmation the storage refuses: said, and the queue left kept in memory, read with the stored copy (stale here:
  // w1 and w2 come back, to be sent again, and the sheet skips an id it holds).
  P.pg.ls.full = true;
  assert.strictEqual(P.anonPut([a3]), false);
  eq(P.anonQueue(), [a3, a1, a2]);
  P.pg.ls.full = false;
  assert.strictEqual(P.anonPut([a3]), true);
  eq([JSON.parse(P.raw(Q)), P.anonQueue()], [['w3'], [a3]]);
});

test('two tabs: one whose queue write was refused keeps the answers the other stored meanwhile (Codex review #1881)', () => {
  const ls = memStorage(),
    A = anonPage(ls),
    B = anonPage(ls),
    [a, b, c] = [ans('x1', 1), ans('x2', 2), ans('x3', 3)];
  A.anonLog(a);
  // A's next writes refused: b kept in A's memory
  ls.full = true;
  A.anonLog(b);
  eq(A.anonQueue(), [a, b]);
  // Room again: tab B plays c, stored beside a
  ls.full = false;
  B.anonLog(c);
  eq(
    [JSON.parse(A.raw(LOG)), JSON.parse(A.raw(Q))],
    [
      [a, c],
      ['x1', 'x3']
    ]
  );
  eq(A.anonQueue(), [a, b, c], "A reads B's answer with its own");
  // The sheet confirms A's batch [a, b] (sync.js sendAnon: logAcked over anonQueue, then anonPut): c stays queued.
  const sent = A.anonQueue().slice(0, 2);
  assert.strictEqual(A.anonPut(A.anonQueue().filter(x => !sent.some(y => y.id === x.id))), true);
  eq([JSON.parse(A.raw(Q)), A.anonQueue(), B.anonQueue()], [['x3'], [c], [c]], 'c still to send, in both tabs');
  assert.match(
    read('sync.js'),
    /const left = logAcked\(anonQueue\(\), batch, REFUSED\.ANON\);\n {6}anonPut\(left\);/,
    'sendAnon confirms over the queue as anonQueue reads it'
  );
});

// A storage that refuses a write taking it past quota characters (keys and values), as the browser's cap does.
function quotaStorage() {
  const ls = memStorage(),
    set = ls.setItem,
    size = () => [...ls.raw].reduce((n, [k, v]) => n + k.length + v.length, 0);
  ls.quota = Infinity;
  ls.setItem = (k, v) => {
    k = String(k);
    const was = ls.raw.has(k) ? k.length + ls.raw.get(k).length : 0;
    if (size() - was + k.length + String(v).length > ls.quota) throw new Error('QuotaExceededError');
    set(k, v);
  };
  return ls;
}

test('a device too full to move the old queue in: each confirmation still leaves it, and the move ends once there is room (Codex review #1881)', () => {
  const L = Array.from({length: 200}, (_, i) => ans('o' + i, i)),
    ls = quotaStorage();
  // An old app's device: LOG0 and the old queue each hold the 200 answers; no room left for the new queue's 200 ids.
  ls.setItem(LOG, JSON.stringify(L));
  ls.setItem(OLD, JSON.stringify(L));
  ls.quota = [...ls.raw].reduce((n, [k, v]) => n + k.length + v.length, 0) + 100;
  const P = anonPage(ls);
  assert.ok(P.raw(OLD) && !P.raw(Q), 'the move refused at start-up: the old key kept');
  assert.ok(
    P.evs.some(e => /anonymous queue not stored/.test(e)),
    'and said'
  );
  // Three sends as sync.js sendAnon makes them: the queue's first 100, confirmed, the rest stored (anonPut).
  const sent = [];
  for (let i = 0; i < 3; i++) {
    const q = P.anonQueue(),
      batch = q.slice(0, 100),
      done = new Set(batch.map(a => a.id));
    sent.push(batch.map(a => a.id));
    if (batch.length) P.anonPut(P.anonQueue().filter(a => !done.has(a.id)));
  }
  eq(sent, [L.slice(0, 100).map(a => a.id), L.slice(100).map(a => a.id), []], 'each answer sent once, then the queue empty');
  eq([P.raw(OLD), JSON.parse(P.raw(Q))], [undefined, []], 'the old key moved in and removed once its confirmed half left it');
  eq(JSON.parse(P.raw(LOG)), L, 'LOG0 kept for sign-in');
});

test('another tab still on the old app writes the old queue: moved in at the next read, nothing twice', () => {
  const P = anonPage(),
    [a1, a2] = [ans('t1', 1), ans('t2', 2)];
  P.anonLog(a1);
  // the old app pushes its answer to LOG0 and to its own copy of the queue
  P.pg.ls.setItem(LOG, JSON.stringify([a1, a2]));
  P.pg.ls.setItem(OLD, JSON.stringify([a1, a2]));
  eq(P.anonQueue(), [a2, a1]);
  eq([JSON.parse(P.raw(Q)), P.raw(OLD)], [['t2', 't1'], undefined], 'by id, the old key removed');
  // An old queue that cannot be moved (the storage full) stays where it is, read from memory meanwhile.
  P.pg.ls.setItem(OLD, JSON.stringify([ans('t3', 3)]));
  P.pg.ls.full = true;
  eq(
    P.anonQueue().map(a => a.id),
    ['t3', 't2', 't1']
  );
  assert.ok(P.raw(OLD), 'kept: the only stored copy');
  P.pg.ls.full = false;
  eq(
    P.anonQueue().map(a => a.id),
    ['t3', 't2', 't1']
  );
  assert.strictEqual(P.raw(OLD), undefined);
});
