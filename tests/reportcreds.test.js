require('./slot.js').testGuard();
// No reusable learner credential in a pending report or left after a sign-out (REE-336; docs/spec/player-reports.md
// "Who sent it"; docs/SECURITY.md). An account's name with its 4-digit code is the whole login: read from the device
// after an ordinary sign-out, it opens the progress, rewrites it and deletes the account (selfDelete). The report queue
// (localStorage 'reefid-reports') used to keep that code with each report sent signed in. The app's own sync code on stubs
// (tests/syncpage.js) against the sync script on an in-memory sheet (tests/gas.js): synthetic accounts and codes only,
// nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const {page, withData, loadCodeGs, storage, holdsCode} = require('./syncpage.js');

const ANA = {name: 'Ana', pin: '4821'},
  BEN = {name: 'Ben', pin: '7305'};
const ROOT = path.join(__dirname, '..');
const OLD = require('../core.js').keyBefore('reefid-reports'); // the queue's name before the app's rename (core/keys.js)
const copy = o => (o === undefined ? o : JSON.parse(JSON.stringify(o)));
const eq = (a, b, why) => assert.deepStrictEqual(copy(a), copy(b), why);
const rep = (id, extra = {}) => ({
  id,
  t: '2026-11-26T00:00:00Z',
  why: 'photo',
  g: 'coral:genus:Acropora', // (the scheme, as today's app sends it: REE-256 S2)
  a: '',
  ph: '',
  fix: '',
  note: 'blurry',
  m: 'quiz',
  w: '',
  ...extra
});
// A sheet holding both made-up accounts; each account's generation as the app holds it (SYNC.acct).
const sheet = () => {
  const s = loadCodeGs(withData());
  [ANA, BEN].forEach(a =>
    s.post({
      name: a.name,
      pin: a.pin,
      data: {'reefid-sync-coral-progress': JSON.stringify({'coral:genus:Acropora': {ok: 1, ko: 0}})},
      summary: {}
    })
  );
  return {s, acct: n => s.get({name: n, pin: [ANA, BEN].find(a => a.name === n).pin}).acct};
};
const signedIn = (a, acct) => ({...a, log: [], base: {}, ...(acct ? {acct} : {})});
// Every key and value the page's storages hold (local and session), as the next person on the device could read them.
const dump = A => {
  const out = [];
  [A.ctx.localStorage, A.ctx.sessionStorage].forEach(L => {
    for (let i = 0; i < L.length; i++) out.push(L.key(i) + '=' + L.getItem(L.key(i)));
  });
  return out.join('\n');
};
const queue = A => A.store.get('reefid-reports', []);
// What the sheet logged: [reporter, verified, id].
const logged = s => (s.sheets.Reports ? s.sheets.Reports.rows.slice(1).map(r => [r[1], r[2], r[11]]) : []);
const bodies = A => A.reqs.filter(r => r.body && r.body.reports);
const flush = () => new Promise(r => setImmediate(r));
// The app started again on this device's storage, signed in as `as` (or signed out).
const restart = (A, s, as) => {
  const ls = {};
  for (let i = 0; i < A.ctx.localStorage.length; i++) ls[A.ctx.localStorage.key(i)] = A.ctx.localStorage.getItem(A.ctx.localStorage.key(i));
  return page(s, {SYNC: as || null, ls});
};

test('an interrupted report queues the sender by name and generation, never the code', () => {
  const {s, acct} = sheet(),
    A = page(s, {SYNC: signedIn(ANA, acct('Ana'))});
  A.repQueue(rep('q1'), '');
  const q = queue(A)[0];
  eq([q.rn, q.rs, q.ra, q.id], ['Ana', 1, acct('Ana'), 'q1']);
  assert.ok(!('rp' in q), 'no code field');
  assert.ok(!holdsCode(dump(A), ANA.pin), 'the code is nowhere in the queue');
  // Signed out, a typed name is queued as before: no verification, no flag.
  const B = page(s);
  B.repQueue(rep('q2'), 'Zed');
  eq(queue(B), [{rn: 'Zed', ...rep('q2')}]);
});

test('ordinary sign-out: no code is left in localStorage or sessionStorage, with a report still queued', async () => {
  const {s, acct} = sheet(),
    A = page(s, {SYNC: signedIn(ANA, acct('Ana'))});
  A.ctx.navigator.onLine = false; // the report is interrupted: it stays queued
  A.store.set('reefid-account', A.ctx.SYNC); // as the app keeps it while signed in
  A.repQueue(rep('q1'), '');
  A.sendReports();
  await flush();
  eq(bodies(A), [], 'offline: nothing sent');
  // The signed-in storage holds the code (reefid-account) and nothing else does but it: that is what sign-out removes.
  assert.ok(holdsCode(dump(A), ANA.pin));
  A.signOutClear();
  assert.ok(!holdsCode(dump(A), ANA.pin), 'after sign-out the code is nowhere on the device:\n' + dump(A));
  eq(
    queue(A).map(x => x.id),
    ['q1'],
    'the report is kept (an ordinary sign-out is not a deletion)'
  );
  // A restart finds the same (the next person reading the storage).
  const R = restart(A, s);
  assert.ok(!holdsCode(dump(R), ANA.pin));
});

test('restart: the report is delivered signed in, verified, when the same account is back', async () => {
  const {s, acct} = sheet(),
    A = page(s, {SYNC: signedIn(ANA, acct('Ana'))});
  A.ctx.navigator.onLine = false;
  A.repQueue(rep('q1'), '');
  const B = restart(A, s, signedIn(ANA, acct('Ana')));
  B.sendReports();
  await flush();
  eq(logged(s), [['Ana', 1, 'q1']], 'verified: the code is read from the signed-in account when it is sent');
  eq(queue(B), [], 'and the queue is empty');
  eq(
    bodies(B).map(r => r.body.rpin),
    [ANA.pin]
  );
});

test('account switching: the next learner sends nothing under the earlier name verified, and the earlier code is not sent', async () => {
  const {s, acct} = sheet(),
    A = page(s, {SYNC: signedIn(ANA, acct('Ana'))});
  A.ctx.navigator.onLine = false;
  A.repQueue(rep('a1'), '');
  A.signOutClear(); // Ana signs out with a report queued
  // Ben signs in on the same device and writes a report of his own; Ana's is first in the queue.
  const B = restart(A, s, signedIn(BEN, acct('Ben')));
  B.repQueue(rep('b1'), '');
  B.sendReports();
  await flush();
  await flush();
  const sent = bodies(B).map(r => [r.body.rname, r.body.rpin, r.body.reports.map(x => x.id)]);
  eq(
    sent,
    [
      ['Ana', '', ['a1']],
      ['Ben', BEN.pin, ['b1']]
    ],
    "Ana's report goes by her name without a code, Ben's with his own"
  );
  assert.ok(!B.reqs.some(r => holdsCode(r.raw, ANA.pin)), "Ana's code is in no request");
  eq(
    logged(s),
    [
      ['Ana', 0, 'a1'],
      ['Ben', 1, 'b1']
    ],
    "Ana's is unverified (as a typed name is), never Ben's; Ben's is verified"
  );
  eq(queue(B), []);
});

test('a name typed while signed out is never verified by the account that signs in later with that name', async () => {
  const {s, acct} = sheet(),
    A = page(s);
  A.ctx.navigator.onLine = false;
  A.repQueue(rep('t1'), 'Ana'); // someone types Ana's name on the shared device
  const B = restart(A, s, signedIn(ANA, acct('Ana')));
  B.sendReports();
  await flush();
  eq(logged(s), [['Ana', 0, 't1']], 'sent by name only: no flag, no code');
  eq(
    bodies(B).map(r => r.body.rpin),
    ['']
  );
});

test('another generation of the name (the account deleted, the name taken again): no code goes, no reporter is logged', async () => {
  const {s, acct} = sheet(),
    A = page(s, {SYNC: signedIn(ANA, 'old-generation')});
  A.ctx.navigator.onLine = false;
  A.repQueue(rep('g1'), '');
  const B = restart(A, s, signedIn(ANA, acct('Ana')));
  B.sendReports();
  await flush();
  eq(
    bodies(B).map(r => r.body.rpin),
    [''],
    'not sent with the new account'
  );
  eq(logged(s), [['', 0, 'g1']], "the script's own generation check leaves it without a reporter");
});

test('an old queued entry after the upgrade: its code goes at start-up, its signed-in mark stays, nobody inherits it', async () => {
  const {s, acct} = sheet(),
    old = [
      {rn: 'Ana', rp: ANA.pin, ra: acct('Ana'), ...rep('o1')}, // sent signed in, the code beside it
      {rn: 'Ana', ...rep('o2')}, // a name typed
      {rn: 'Ben', rp: BEN.pin, ...rep('o3')} // another account's, no generation
    ],
    ls = {'reefid-reports': JSON.stringify(old)};
  // The app starts signed out: the codes are gone from storage before anything is sent.
  const A = page(s, {ls});
  assert.ok(!holdsCode(dump(A), ANA.pin) && !holdsCode(dump(A), BEN.pin), 'no code survives the start:\n' + dump(A));
  eq(
    queue(A).map(x => [x.id, x.rs || 0, 'rp' in x]),
    [
      ['o1', 1, false],
      ['o2', 0, false],
      ['o3', 1, false]
    ]
  );
  // Signed in as Ana: o1 is verified with her current code; o2 (typed) and o3 (Ben's) are not.
  A.ctx.SYNC = signedIn(ANA, acct('Ana'));
  A.sendReports();
  for (let i = 0; i < 4; i++) await flush();
  eq(
    bodies(A).map(r => [r.body.rname, r.body.rpin, r.body.reports.map(x => x.id)]),
    [
      ['Ana', ANA.pin, ['o1']],
      ['Ana', '', ['o2']],
      ['Ben', '', ['o3']]
    ]
  );
  eq(logged(s), [
    ['Ana', 1, 'o1'],
    ['Ana', 0, 'o2'],
    ['Ben', 0, 'o3']
  ]);
  // The same queue, the upgraded app started while the account is signed in and then signed out at once.
  const C = page(s, {SYNC: signedIn(ANA, acct('Ana')), ls});
  C.signOutClear();
  assert.ok(!holdsCode(dump(C), ANA.pin) && !holdsCode(dump(C), BEN.pin));
});

test('a report whose generation is unknown is never verified by the code of the account that holds the name now', async () => {
  const {s, acct} = sheet(),
    // sent signed in as an Ana whose code was 4821; no generation kept; the name now belongs to this Ana (the sheet holds 4821 too:
    // the test is that the app does not send a code it cannot tie to the sender, whatever the sheet would answer)
    ls = {'reefid-reports': JSON.stringify([{rn: 'Ana', rp: '9999', ...rep('u1')}])};
  const A = page(s, {SYNC: signedIn(ANA, acct('Ana')), ls});
  A.sendReports();
  await flush();
  eq(
    bodies(A).map(r => r.body.rpin),
    [''],
    'no code'
  );
  eq(logged(s), [['Ana', 0, 'u1']]);
  // And an account that has no generation known (a session older than the script's generations) sends none either.
  const B = page(s, {SYNC: signedIn(ANA), ls: {'reefid-reports': JSON.stringify([{rn: 'Ana', rs: 1, ra: acct('Ana'), ...rep('u2')}])}});
  B.sendReports();
  await flush();
  eq(
    bodies(B).map(r => r.body.rpin),
    ['']
  );
});

test('a queue still under its name before the rename: the copy and its code go, with the new one or without it', () => {
  const {s} = sheet(),
    old = JSON.stringify([{rn: 'Ana', rp: ANA.pin, ...rep('m1')}]);
  // The scrubbed queue is written; the old name's copy goes with it.
  const A = page(s, {ls: {[OLD]: old}});
  eq(
    queue(A).map(x => [x.id, x.rs, 'rp' in x]),
    [['m1', 1, false]]
  );
  assert.ok(!holdsCode(dump(A), ANA.pin), dump(A));
  // The device refuses every write: the queue goes under both names.
  const B = page(s, {});
  B.ctx.localStorage.setItem(OLD, old);
  const set = B.ctx.localStorage.setItem.bind(B.ctx.localStorage);
  B.ctx.localStorage.setItem = (k, v) => (/reports$/.test(k) ? undefined : set(k, v));
  B.repScrub();
  assert.ok(!holdsCode(dump(B), ANA.pin), dump(B));
  // A sign-out takes the old name's copy too, a new queue beside it or not.
  const C = page(s, {SYNC: signedIn(ANA, 'g')});
  C.ctx.localStorage.setItem(OLD, old);
  C.repQueue(rep('m2'), '');
  C.signOutClear();
  assert.ok(!holdsCode(dump(C), ANA.pin), dump(C));
});

test('sign-out scrubs a queue written by another tab after this one started', () => {
  const {s, acct} = sheet(),
    A = page(s, {SYNC: signedIn(ANA, acct('Ana'))});
  // A tab still running the old code queued a report with the code after this tab's start-up.
  A.ctx.localStorage.setItem('reefid-reports', JSON.stringify([{rn: 'Ana', rp: ANA.pin, ...rep('x1')}]));
  A.signOutClear();
  assert.ok(!holdsCode(dump(A), ANA.pin), dump(A));
  eq(
    queue(A).map(x => x.id),
    ['x1']
  );
});

test('a device that refuses the rewrite loses the queue rather than keep a code', () => {
  const {s} = sheet(),
    A = page(s);
  A.ctx.localStorage.setItem('reefid-reports', JSON.stringify([{rn: 'Ana', rp: ANA.pin, ...rep('x1')}]));
  const set = A.ctx.localStorage.setItem.bind(A.ctx.localStorage);
  // The app's store.set swallows a refused write: here the write is lost the same way.
  A.ctx.localStorage.setItem = (k, v) => (k === 'reefid-reports' ? undefined : set(k, v));
  A.repScrub();
  assert.ok(!holdsCode(dump(A), ANA.pin), dump(A));
});

test('deleting an account still takes its queued reports (the name filter is unchanged), the others stay', () => {
  const {s, acct} = sheet(),
    A = page(s, {SYNC: signedIn(ANA, acct('Ana'))});
  A.repQueue(rep('a1'), '');
  A.ctx.SYNC = signedIn(BEN, acct('Ben'));
  A.repQueue(rep('b1'), '');
  A.ctx.SYNC = signedIn(ANA, acct('Ana'));
  A.signOutClear(true);
  eq(
    queue(A).map(x => x.id),
    ['b1']
  );
  assert.ok(!holdsCode(dump(A), ANA.pin));
});

test('IndexedDB and the caches never hold a learner account: no learner file writes the one, the worker caches only its own origin', () => {
  // The app's own files, but the admin's (an admin is a GitHub token, not a learner's code) and the worker.
  const files = fs
    .readdirSync(ROOT)
    .filter(f => /\.js$/.test(f) && !/^(admin|sw)/.test(f))
    .concat(fs.readdirSync(path.join(ROOT, 'core')).map(f => 'core/' + f));
  const uses = files.filter(f => /indexedDB|caches\.(put|open|add)/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  // core.js: the update check opens no store; app.js: reads the admin's draft store to know whether to offer a link.
  uses.forEach(f => {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.ok(
      !/\b(pin|SYNC)\b[^\n]*(indexedDB|caches)|(indexedDB|caches)[^\n]*\b(pin|SYNC)\b/.test(src),
      f + ' keeps account data in IndexedDB or a cache'
    );
  });
  // The worker answers cross-origin requests (the sheet script, where the code travels) without caching them.
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'),
    handler = sw.slice(sw.indexOf("self.addEventListener('fetch'"));
  assert.ok(handler.indexOf("e.request.method !== 'GET') return;") >= 0);
  assert.ok(handler.indexOf('u.origin !== location.origin) return;') >= 0, 'another origin is left to the browser');
  assert.ok(handler.indexOf('u.origin !== location.origin) return;') < handler.indexOf('caches.open'), 'before any cache write');
  assert.ok(handler.indexOf("e.request.method !== 'GET') return;") < handler.indexOf('caches.open'));
});

test('the queue is built without the code in the source: nothing in sync.js writes SYNC.pin into the report queue', () => {
  const src = fs.readFileSync(path.join(ROOT, 'sync.js'), 'utf8'),
    q = src.slice(src.indexOf('function repQueue('), src.indexOf('// One batch per sender'));
  assert.ok(!/\.pin\b|\brp\b/.test(q), 'repQueue');
  assert.ok(/rpin: repPin\(first\[0\]\)/.test(src), 'the code is added when sending only');
  assert.ok(storage, 'harness');
});
