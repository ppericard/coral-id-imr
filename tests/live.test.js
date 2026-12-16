require('./slot.js').testGuard();
// A live Players › Activity, both parts: (1) the sheet's light read (Code.gs live_, POST readLive:
// the Answers tab's last rows and each player's last answer time), which the admin re-reads every minute while Activity
// is open and in view (admin.js liveArm, liveRead, liveMerge); (2) a device not signed in sends its answers about 3 s
// after each answer, as a signed-in player's (sync.js anonSoon), its queue and the sheet's caps unchanged. Nothing leaves
// this process (rule D1).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const block = require('./block.js');
const {load} = require('./load.js');
const C = require('../core.js');
const {loadCodeGs} = require('./gas.js');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  TOK = 'ghp_write000000000000000000';
const copy = o => JSON.parse(JSON.stringify(o));
const T = i => new Date(Date.UTC(2026, 10, 8, 6, 0, i)).toISOString();
const ans = (id, i, extra = {}) => ({
  id,
  t: T(i),
  g: 'Acropora',
  a: 'Acropora',
  ok: 1,
  m: 'quiz',
  ph: 'acropora-' + i,
  ch: '',
  e: 0.5,
  ...extra
});
const save = (s, name, L) => s.post({name, pin: '1234', data: {}, summary: {}, answers: L});

// ---- (1) the sheet's light read ----

test('Code.gs readLive: admins only; an empty log gives nothing', () => {
  const s = loadCodeGs();
  assert.strictEqual(s.post({readLive: 1}).error, 'token');
  assert.strictEqual(s.post({readLive: 1, token: 'nope'}).error, 'token');
  assert.deepStrictEqual(copy(s.post({readLive: 1, token: TOK})), {
    ok: true,
    rows: [],
    last: {},
    n: 0,
    k: 0,
    roster: 0,
    v: s.post({readLive: 1, token: TOK}).v
  });
});

test("Code.gs readLive: the tab's last 50 rows as readAnswers serves them, a surprise card's left out", () => {
  const s = loadCodeGs();
  save(
    s,
    'Ana',
    Array.from({length: 60}, (_, i) => ans('a' + i, i))
  );
  assert.ok(s.post({anon: 'abcdefghij', anonAnswers: [ans('b1', 70), ans('b2', 71, {m: 'wink', s: 'fish', rk: 'family'})], av: '1-x'}).log);
  const j = s.post({readLive: 1, token: TOK}),
    full = s.post({readAnswers: 1, token: TOK}).rows;
  assert.deepStrictEqual([j.n, j.k], [62, 50]);
  // The last 50 rows of the tab, the wink among them left out: 49 rows, readAnswers's own last 49.
  assert.strictEqual(j.rows.length, 49);
  assert.deepStrictEqual(copy(j.rows), copy(full.slice(-49)));
  assert.ok(!j.rows.some(r => r[5] === 'wink'));
  // Each player's last answer time, by admin id (no name).
  const ana = full.find(r => r[11] === 0)[0],
    dev = full.find(r => r[11] === 1)[0];
  assert.deepStrictEqual(copy(j.last), {[ana]: Date.parse(T(59)), [dev]: Date.parse(T(70))});
  assert.ok(!JSON.stringify(j).includes('Ana'), 'no name');
});

test("Code.gs readLive: last from the Activity tab's QUERY while it holds the script's formula, else from the columns", () => {
  const s = loadCodeGs();
  save(s, 'Ana', [ans('a1', 1), ans('a2', 2)]);
  save(s, 'Ben', [ans('a3', 3)]);
  const id = n => vm.runInContext(`aid_(${JSON.stringify(n)})`, s.ctx),
    A = s.sheets.Activity;
  assert.ok(A.rows[0][0].formula, 'the script made the tab with its formula');
  // The formula's values as Sheets computes them (the fake sheet has no QUERY engine): name, answers, right, last.
  A.rows.push(['Ana', 2, 2, new Date(T(40))], ['Ben', 1, 1, new Date(T(3))]);
  assert.deepStrictEqual(copy(s.post({readLive: 1, token: TOK}).last), {[id('Ana')]: Date.parse(T(40)), [id('Ben')]: Date.parse(T(3))});
  // A formula edited by hand: the columns.
  A.rows[0][0] = {formula: '=QUERY(Answers!A:B, "select A")'};
  assert.deepStrictEqual(copy(s.post({readLive: 1, token: TOK}).last), {[id('Ana')]: Date.parse(T(2)), [id('Ben')]: Date.parse(T(3))});
});

test("Code.gs readLive: the roster's time moves with a delete, as readAnswers's (Codex review #775)", () => {
  const s = loadCodeGs();
  save(s, 'Ana', [ans('a1', 1)]);
  save(s, 'Ben', [ans('a2', 2)]);
  const r0 = s.post({readLive: 1, token: TOK}).roster;
  assert.strictEqual(r0, s.post({readAnswers: 1, token: TOK}).roster);
  assert.ok(s.post({userDelete: 'Ana', answers: true, token: TOK}).ok);
  const j = s.post({readLive: 1, token: TOK});
  assert.ok(j.roster > r0, JSON.stringify([r0, j.roster]));
  assert.strictEqual(j.roster, s.post({readAnswers: 1, token: TOK}).roster);
});

test("Code.gs readLive: a deleted account's kept answers and an archive have no last answer (rule D7)", () => {
  const s = loadCodeGs();
  save(s, 'Ana', [ans('a1', 1)]);
  save(s, 'Ben', [ans('a2', 2)]);
  save(s, 'Cy', [ans('a3', 3)]);
  assert.ok(s.post({userDelete: 'Ana', token: TOK}).ok);
  assert.ok(s.post({userArchive: {from: 'Ben', into: 'Ben-old'}, token: TOK}).ok);
  const j = s.post({readLive: 1, token: TOK}),
    id = n => vm.runInContext(`aid_(${JSON.stringify(n)})`, s.ctx);
  assert.deepStrictEqual(Object.keys(j.last), [id('Cy')]);
  assert.deepStrictEqual(
    j.rows.map(r => r[11]),
    [2, 2, 0],
    'their rows flagged as readAnswers flags them'
  );
});

test('Code.gs readLive takes no script lock and writes nothing', () => {
  const s = loadCodeGs();
  save(s, 'Ana', [ans('a1', 1)]);
  const before = JSON.stringify(s.sheets);
  s.lock.busy = true;
  assert.strictEqual(s.post({readLive: 1, token: TOK}).ok, true, 'answered while another request holds the lock');
  s.lock.busy = false;
  assert.strictEqual(JSON.stringify(s.sheets), before);
});

// ---- the admin's merge ----

const admin = read('admin.js');
const mergeOf = () => {
  const ctx = {winkRow: C.winkRow};
  vm.createContext(ctx);
  vm.runInContext(block(admin, '// livemerge: begin', '// livemerge: end', {file: 'admin.js'}) + '\nthis.f = liveMerge;', ctx);
  return (all, j, roster) => copy(ctx.f(all, j, roster));
};
// A readAnswers row: [player, time, shown, answered, right, mode, photos, ..., anonymous flag at 11].
const row = (who, t, x = {}) => [who, t, x.g || 'Acropora', 'Acropora', 1, x.m || 'quiz', x.ph || 'p' + t, 0.5, null, null, '', x.f ?? 0];

test('liveMerge: the rows not held are added, in order; nothing new adds nothing', () => {
  const m = mergeOf(),
    all = [row('A', 1), row('A', 2), row('B', 3)],
    j = {ok: true, rows: [row('A', 2), row('B', 3), row('B', 4), row('C', 5, {f: 1})], last: {A: 2, B: 4, C: 5}, n: 5, k: 4};
  assert.deepStrictEqual(m(all, j), {add: [row('B', 4), row('C', 5, {f: 1})]});
  assert.deepStrictEqual(m([...all, row('B', 4), row('C', 5, {f: 1})], j), {add: []});
  // A surprise card's answer is never added (readLive serves none; belt and braces).
  assert.deepStrictEqual(m(all, {...j, rows: [row('B', 3), row('B', 9, {m: C.WINK_MODE})], last: {A: 2, B: 3}}), {add: []});
});

test('liveMerge: the whole log again when the window misses rows, a row changed player, or a last answer is not held', () => {
  const m = mergeOf(),
    all = [row('A', 1), row('A', 2)];
  // 60 answers came in between: none of the window's 50 rows is held, the tab has more.
  const W = Array.from({length: 50}, (_, i) => row('B', 100 + i));
  assert.deepStrictEqual(m(all, {rows: W, last: {}, n: 62, k: 50}), {full: true});
  // The whole tab fits in the window: every row there, the new ones added.
  assert.deepStrictEqual(m([], {rows: [row('B', 5)], last: {B: 5}, n: 1, k: 1}), {add: [row('B', 5)]});
  // Answers claimed at sign-in (or renamed, merged): a held row under another player id.
  assert.deepStrictEqual(m([row('~anon', 1), row('~anon', 2)], {rows: [row('N', 2), row('N', 3)], last: {N: 3}, n: 3, k: 3}), {full: true});
  // A player's last answer later than every row held of them, outside the window (or a second later at most: rounding).
  assert.deepStrictEqual(m(all, {rows: [row('A', 2)], last: {A: 2, D: 9000}, n: 60, k: 50}), {full: true});
  assert.deepStrictEqual(m(all, {rows: [row('A', 2)], last: {A: 900}, n: 60, k: 50}), {add: []});
  // A deleted account's or an archive's rows (flag 2) never stand for a player's last answer.
  assert.deepStrictEqual(m([row('X', 5000, {f: 2})], {rows: [row('X', 5000, {f: 2})], last: {X: 5000}, n: 1, k: 1}), {full: true});
  // A last answer earlier than the one held (an answer deleted since): nothing to read.
  assert.deepStrictEqual(m(all, {rows: [row('A', 2)], last: {A: 1}, n: 2, k: 2}), {add: []});
});

test('liveMerge: a deleted, merged or archived account never stays in the log held (rule D7; Codex review #775)', () => {
  const m = mergeOf(),
    all = [row('A', 1), row('A', 2), row('B', 3)],
    j = {rows: [row('B', 3)], last: {A: 2, B: 3}, n: 60, k: 50};
  assert.deepStrictEqual(m(all, j), {add: []});
  // An account left normal operation since the log held was read (Code.gs rosterAt_), whatever the window shows.
  assert.deepStrictEqual(m(all, {...j, roster: 5000}, 4000), {full: true});
  assert.deepStrictEqual(m(all, {...j, roster: 4000}, 4000), {add: []});
  assert.deepStrictEqual(m(all, {...j, roster: 4000}), {full: true}, 'a log read with no roster');
  // A held player with no last answer any more (their answers deleted, renamed or claimed), out of the window.
  assert.deepStrictEqual(m(all, {...j, last: {B: 3}}), {full: true});
  // A deleted account's kept answers (flag 2) are no player: their absence from last asks nothing.
  assert.deepStrictEqual(m([...all, row('~d', 0, {f: 2})], j), {add: []});
});

// ---- the admin's timer ----

// admin.js's live block run on stubs: the page (cur), its visibility, the clock (timers run by hand), the sheet replies.
function liveAdmin({v = C.SHEET_FLOOR, rows = [row('A', 1)], reply} = {}) {
  const timers = [],
    calls = [],
    ctx = {
      idAnswersIn: require('../idin.js').idAnswersIn, // admin.js liveRead reads the reply's units in either form (idin.js)
      winkRow: C.winkRow,
      subjRows: R => R.filter(r => r[17] == null || r[17] === 'coral'),
      cur: 'players/activity',
      TOKEN: 'tok',
      SYNC_URL: 'https://script.google.com/macros/s/test/exec',
      USERS: {users: [{id: 'A', name: 'Ana'}]},
      ANS: {ok: true, v, rows, all: rows, players: {}, at: 0},
      renders: 0,
      reads: 0,
      users: 0,
      render: () => ctx.renders++,
      loadStats: () => (ctx.reads++, ctx.fullFails ? (ctx.ANS = {old: true, rows: []}) : 0, Promise.resolve()),
      PSAVED: {},
      cleared: 0,
      savedClear: () => ctx.cleared++,
      loadUsers: () => (ctx.users++, ctx.usersFail ? (ctx.USERS = {err: 'Offline'}) : 0, Promise.resolve()),
      Date: {now: () => ctx.now},
      now: 1e6,
      document: {visibilityState: 'visible', on: {}, addEventListener: (k, f) => (ctx.document.on[k] = f)},
      setTimeout: (f, ms) => (timers.push({f, at: ctx.now + ms, id: timers.length + 1}), timers.length),
      clearTimeout: id => {
        const t = timers.find(x => x.id === id);
        if (t) t.done = true;
      },
      fetch: (u, o) => {
        calls.push(JSON.parse(o.body));
        const j = typeof reply === 'function' ? reply(calls.length) : reply || {ok: true, rows: [], last: {}, n: 1, k: 1};
        return Promise.resolve({json: () => Promise.resolve(j)});
      },
      earlyKept: () => false, // admin.js's, outside the block run here
      sheetFetch: (u, o) => ctx.fetch(u, o) // admin.js's gate (REE-348), open here: the test's fetch is the sheet's stand-in
    };
  ctx.ANS.at = ctx.now;
  vm.createContext(ctx);
  vm.runInContext(
    'const SHEET_READS = {}, SHEET_GEN = {};\n' +
      block(admin, 'function sheetRead(k, go) {', '\nfunction sheetAgain(', {file: 'admin.js'}) +
      block(admin, 'const LIVE_READ = ', "document.addEventListener('visibilitychange', liveArm);", {file: 'admin.js', through: 1}) +
      '\nthis.L = {liveArm, liveRead, LIVE_READ};',
    ctx
  );
  const pending = () => timers.filter(t => !t.done);
  // Moves the clock on by ms, running the timers due (and the replies they wait for).
  const tick = async ms => {
    ctx.now += ms;
    for (let t; (t = pending().find(x => x.at <= ctx.now));) {
      t.done = true;
      await t.f();
      await new Promise(r => setImmediate(r));
    }
  };
  return {ctx, calls, pending, tick, L: ctx.L};
}

test('Activity: a light read every minute while open and in view; none hidden; at once back in view after a minute', async () => {
  const a = liveAdmin();
  a.L.liveArm();
  assert.strictEqual(a.pending().length, 1);
  assert.strictEqual(a.pending()[0].at - a.ctx.now, 60000, 'a minute after the log was read');
  await a.tick(59000);
  assert.strictEqual(a.calls.length, 0);
  await a.tick(1000);
  assert.deepStrictEqual(a.calls, [{readLive: 1, token: 'tok'}]);
  assert.strictEqual(a.ctx.renders, 1, 'drawn again ("as of", who is playing now)');
  a.L.liveArm(); // the render's bindStats arms the next one
  await a.tick(60000);
  assert.strictEqual(a.calls.length, 2);
  // Hidden: the timer stops, nothing is read.
  a.L.liveArm();
  a.ctx.document.visibilityState = 'hidden';
  a.ctx.document.on.visibilitychange();
  assert.strictEqual(a.pending().length, 0);
  await a.tick(300000);
  assert.strictEqual(a.calls.length, 2);
  // Back in view five minutes later: at once.
  a.ctx.document.visibilityState = 'visible';
  a.ctx.document.on.visibilitychange();
  await a.tick(0);
  assert.strictEqual(a.calls.length, 3);
  // Another page: no read.
  a.ctx.cur = 'players/list';
  a.L.liveArm();
  await a.tick(120000);
  assert.strictEqual(a.calls.length, 3);
});

test('Activity: no light read without the token or while the whole log is read', async () => {
  for (const [label, prep] of [
    ['no token', a => (a.ctx.TOKEN = null)],
    ['an old log', a => (a.ctx.ANS = {old: true, v: 999, rows: []})]
  ]) {
    const a = liveAdmin();
    prep(a);
    a.L.liveArm();
    await a.tick(600000);
    assert.strictEqual(a.calls.length, 0, label);
  }
});

test('Activity: the answers given since are added; a gap reads the whole log in the background; a new player the list', async () => {
  const a = liveAdmin({reply: () => ({ok: true, rows: [row('A', 1), row('A', 7)], last: {A: 7}, n: 2, k: 2})});
  await a.L.liveRead();
  await new Promise(r => setImmediate(r));
  assert.deepStrictEqual(copy(a.ctx.ANS.all), [row('A', 1), row('A', 7)]);
  assert.deepStrictEqual(copy(a.ctx.ANS.rows), [row('A', 1), row('A', 7)]);
  assert.strictEqual(a.ctx.ANS.at, a.ctx.now, '"as of" the light read');
  assert.deepStrictEqual([a.ctx.reads, a.ctx.users], [0, 0]);
  // A gap: the whole log again, the page kept (no ANS dropped before the new one is in).
  const b = liveAdmin({reply: () => ({ok: true, rows: [row('B', 50)], last: {B: 50}, n: 80, k: 50})}),
    held = b.ctx.ANS;
  await b.L.liveRead();
  await new Promise(r => setImmediate(r));
  assert.deepStrictEqual([b.ctx.reads, b.ctx.users], [1, 1], 'the whole log and the player list (Codex review #775)');
  assert.strictEqual(b.ctx.ANS, held, 'shown until the whole log is in');
  // The whole log read but not the player list (after a delete or an archive): the list is asked again at each light
  // read until it is in, though nothing else calls for it.
  const ul = liveAdmin({
    reply: n =>
      n === 1 ? {ok: true, rows: [row('B', 50)], last: {B: 50}, n: 80, k: 50} : {ok: true, rows: [row('A', 1)], last: {A: 1}, n: 1, k: 1}
  });
  ul.ctx.usersFail = true;
  await ul.L.liveRead();
  await new Promise(r => setImmediate(r));
  assert.strictEqual(ul.ctx.users, 1);
  ul.ctx.usersFail = false;
  for (const want of [2, 2]) {
    ul.ctx.now += 60000;
    await ul.L.liveRead();
    await new Promise(r => setImmediate(r));
    assert.strictEqual(ul.ctx.users, want, 'asked again once, then no more once it is in');
  }
  // The whole log could not be read (offline, an error): the log held stays, the next light read in a minute.
  const e = liveAdmin({reply: () => ({ok: true, rows: [row('B', 50)], last: {B: 50}, n: 80, k: 50})}),
    he = e.ctx.ANS;
  e.ctx.fullFails = true;
  await e.L.liveRead();
  await new Promise(r => setImmediate(r));
  assert.strictEqual(e.ctx.ANS, he, 'not replaced by an unreadable log');
  e.L.liveArm();
  assert.strictEqual(e.pending().at(-1).at - e.ctx.now, 60000, 'and the timer still runs');
  // An unfolded session's saved copy follows its player's new answers.
  const f = liveAdmin({reply: () => ({ok: true, rows: [row('A', 1), row('A', 9)], last: {A: 9}, n: 2, k: 2})});
  f.ctx.PSAVED.Ana = {by: {}};
  await f.L.liveRead();
  await new Promise(r => setImmediate(r));
  assert.strictEqual(f.ctx.cleared, 1);
  // A signed-in player the list does not know yet (a new account): the player list is read again.
  const c = liveAdmin({reply: () => ({ok: true, rows: [row('A', 1), row('N', 8)], last: {A: 1, N: 8}, n: 2, k: 2})});
  await c.L.liveRead();
  await new Promise(r => setImmediate(r));
  assert.strictEqual(c.ctx.users, 1);
  // The list could not be read (offline): the last good one kept, and asked again at the next light read, though it
  // brings no new answer, until it holds the new player.
  const g = liveAdmin({reply: () => ({ok: true, rows: [row('A', 1), row('N', 8)], last: {A: 1, N: 8}, n: 2, k: 2})}),
    U0 = g.ctx.USERS;
  g.ctx.usersFail = true;
  await g.L.liveRead();
  await new Promise(r => setImmediate(r));
  assert.deepStrictEqual([g.ctx.users, g.ctx.USERS === U0], [1, true]);
  g.ctx.usersFail = false;
  g.ctx.now += 60000;
  await g.L.liveRead();
  await new Promise(r => setImmediate(r));
  assert.strictEqual(g.ctx.users, 2, 'asked again with no new answer');
  // A failed read keeps the log and waits a minute.
  const d = liveAdmin({reply: () => ({ok: false, error: 'server'})}),
    h = d.ctx.ANS;
  await d.L.liveRead();
  await new Promise(r => setImmediate(r));
  assert.strictEqual(d.ctx.ANS, h);
  assert.strictEqual(d.pending()[0].at - d.ctx.now, 60000);
});

test('Activity: a reply that comes after ↻ (a new log read) is dropped', async () => {
  let go;
  const a = liveAdmin();
  a.ctx.fetch = () => new Promise(r => (go = r));
  const p = a.L.liveRead();
  await new Promise(r => setImmediate(r));
  const fresh = {ok: true, v: a.ctx.ANS.v, rows: [], all: [], players: {}, at: a.ctx.now};
  a.ctx.ANS = fresh; // ↻: sheetAgain, then the new log
  go({json: () => Promise.resolve({ok: true, rows: [row('Z', 9)], last: {Z: 9}, n: 1, k: 1})});
  await p;
  assert.strictEqual(a.ctx.ANS, fresh);
  assert.deepStrictEqual(copy(a.ctx.ANS.all), []);
});

// ---- (2) a device not signed in sends about 3 s after each answer ----

const sync = read('sync.js');
function anonApp(q = []) {
  const timers = [],
    ctx = {
      sent: 0,
      store: {get: (k, d) => (k === 'reefid-anonq' ? q : d)},
      ANONQ: 'reefid-anonq',
      sheetV: () => 108,
      setTimeout: (f, ms) => (timers.push({f, ms}), timers.length),
      clearTimeout: id => id && (timers[id - 1].cleared = true)
    };
  vm.createContext(ctx);
  vm.runInContext(
    'let anonTimer = 0;\nconst sendAnon = () => sent++;\n' +
      block(sync, 'const ANON_SEND = ', '\nfunction sendAnon(', {file: 'sync.js'}) +
      '\nthis.A = {anonSoon, ANON_SEND};',
    ctx
  );
  return {ctx, timers, A: ctx.A};
}

test('sync.js anonSoon: one send about 3 s after each answer, whatever the queue holds; answers in a row share one', () => {
  assert.strictEqual(anonApp().A.ANON_SEND.MS, 3000);
  for (const n of [1, 9, 10, 40]) {
    const a = anonApp(Array.from({length: n}, (_, i) => ({id: 'q' + i})));
    a.A.anonSoon();
    assert.deepStrictEqual(
      a.timers.map(t => t.ms),
      [3000],
      `${n} queued: no batch of 10 any more`
    );
  }
  // Two answers within 3 s: the first timer is replaced, one request.
  const a = anonApp([{id: 'q1'}]);
  a.A.anonSoon();
  a.A.anonSoon();
  assert.deepStrictEqual(
    a.timers.map(t => [t.ms, !!t.cleared]),
    [
      [3000, true],
      [3000, false]
    ]
  );
});

test("sync.js: a device not signed in sends each answer on its own, and the sheet's caps still hold", async () => {
  // The send itself (sendAnon): the queue, at most 100 a request, a refused send kept for the next answer.
  const s = loadCodeGs();
  for (let i = 0; i < 5; i++) assert.ok(s.post({anon: 'abcdefghij', anonAnswers: [ans('c' + i, i)], av: '1-x'}).log);
  assert.strictEqual(s.sheets.Answers.getLastRow(), 6, 'five requests, five rows');
  // 600 answers per device every 6 hours, counted by answer, not by request: one a request reaches it as 10 a request did.
  const t = loadCodeGs();
  let last;
  for (let i = 0; i < 601; i++) last = t.post({anon: 'abcdefghij', anonAnswers: [ans('d' + i, i % 50)], av: '1-x'});
  assert.strictEqual(last.error, 'busy');
  assert.strictEqual(t.sheets.Answers.getLastRow(), 601);
  // The anonymous queue and its retry are unchanged: the sending code still keeps what a refused send carried.
  assert.match(block(sync, 'function sendAnon(', '\n}\n', {file: 'sync.js', through: 1}), /if \(!j \|\| !j\.log\) return ev\('sync'/);
});

// ---- the admin reads a unit id in both forms (idin.js; tests/idin.test.js holds the functions) ----

// What the admin takes in from the sheet (the answer log, the players' genera and the pooled statistics, the light read, the
// reports, a saved copy, a subject's own ratings, the stored analyses report), spelt in the ids in use before the scheme
// (old), in the scheme's (new) or in a mix, lands in the same state; admin.js's reads run on stubbed replies.
const {speller, ALL, rowsOf, ctxOf, reply, text: fixText} = require('./idinfix.js');
const A = require('../analysis.js');

test('admin.js loadStats: the answer log, the players’ genera and the pooled statistics land in the old form whichever form the sheet sends', async () => {
  const run = async form => {
    const S = speller(form);
    const stats = {
      ok: true,
      v: 250,
      photos: {f1: [0.2, 3, 2, 4, S('Acropora')]},
      gd: {[S('Acropora')]: [0.3, 9]},
      mem: {},
      conf: {[[S('Acropora'), S('Porites')].sort().join('|')]: [3, 1]}
    };
    const answers = {ok: true, v: 250, rows: ALL(S, 'ans'), players: {p0: [1, 2, 3, {[S('Acropora')]: 0.5}]}, roster: 0};
    const ctx = ctxOf({
      sheetFetch: (u, o) => reply(JSON.parse(o.body).readStats ? stats : answers)
    });
    vm.runInContext(
      'const SHEET_READS = {}, SHEET_GEN = {}, SOPEN = new Set();\nlet STATS = null, RAS = null, GD = null, SMEM = null, SCONF = null, SFMT = null, ANS = null, ANS_EARLY = null, MEID = "", cur = "";\nconst earlyKept = () => false;\n' +
        block(admin, 'function sheetRead(k, go) {', '\nfunction sheetAgain(', {file: 'admin.js'}) +
        block(admin, 'const LOG_WAIT = [],', '\nconst logWait', {file: 'admin.js'}) +
        block(admin, 'function leanIn(j) {', 'function loadStats(ratingsOnly, first) {', {file: 'admin.js'}) +
        block(admin, 'function loadStats(ratingsOnly, first) {', '\n}\n', {file: 'admin.js', through: true}) +
        '\nthis.run = () => loadStats().then(() => ({ANS, STATS, GD, SCONF}));',
      ctx
    );
    const r = copy(await ctx.run());
    delete r.ANS.at; // when it was read
    return r;
  };
  const old = await run('old');
  assert.ok(old.ANS.all.length > 10 && old.ANS.rows.length > 4, 'the corals’ rows are kept apart from every subject’s');
  for (const form of ['new', 'mixed']) assert.deepStrictEqual(await run(form), old, form);
  assert.ok(
    old.ANS.all.some(r => r[2] === 'f:Damselfishes'),
    'the other subjects’ rows read too (ANS.all)'
  );
});

// admin.js as the page runs it (tests/load.js: the real file, its own loadStats, sheetRead, logWait, renderStats), the sheet
// stubbed at its one door (sheetFetch, rule D1).
const activityPage = (cur, extra = {}) => {
  const S = speller('old'),
    calls = [],
    stats = {ok: true, v: 250, photos: {f1: [0.2, 3, 2, 4, S('Acropora')]}, gd: {}, mem: {}, conf: {}},
    answers = {ok: true, v: 250, rows: ALL(S, 'ans'), players: {p0: [1, 2, 3, {}]}, roster: 0},
    renders = [];
  const {realLive, ...more} = extra; // realLive: the page's own liveArm (the light read's timer) in place of a stub
  const {app, page} = load(['idin.js', 'autosort.js', 'admin.js'], {
    stubs: {
      TOKEN: 'tok',
      cur,
      sheetFetch: (u, o) => {
        if (!o) return reply({ok: false}); // a GET (the player state's models, ?stm=1): none served
        const r = JSON.parse(o.body);
        calls.push(r.readStats ? 'stats' : 'answers');
        return reply(r.readStats ? stats : answers);
      },
      ...(realLive ? {} : {liveArm: () => {}}),
      render: () => renders.push(copy({ans: !!app.ANS, stats: !!app.STATS})),
      ...more
    }
  });
  return {app, page, calls, renders};
};

test('admin.js loadStats first (Players › Activity, REE-411 c): the log alone, ANS_EARLY at once, the ratings only once asked, ANS the same log after them', async () => {
  const {app, calls} = activityPage('players/activity');
  const p = app.loadStats(false, true);
  await app.logWait();
  assert.ok(app.ANS_EARLY && !app.ANS && !app.STATS, 'the log, not the ratings');
  assert.ok(app.ANS_EARLY.rows.length > 4);
  const early = app.ANS_EARLY;
  await new Promise(f => setTimeout(f, 20));
  assert.deepStrictEqual(calls, ['answers'], 'only the log asked for until the page has drawn');
  app.ratingsGo();
  await p;
  assert.ok(app.ANS === early && !app.ANS_EARLY && app.STATS, 'ANS is that same log, once the ratings are in');
  assert.deepStrictEqual(calls, ['answers', 'stats']);
});

test('admin.js loadStats first: any other page asking for the log meanwhile releases the ratings at once, before or after the log lands (a release that comes first is not lost)', async () => {
  for (const wait of [20, 0]) {
    const {app, calls} = activityPage('players/list');
    const q1 = app.loadStats(false, true);
    if (wait) await new Promise(f => setTimeout(f, wait));
    await app.loadStats();
    await q1;
    assert.ok(app.ANS && app.STATS, `asked ${wait} ms after`);
    assert.deepStrictEqual(calls, ['answers', 'stats'], `one read of each, ${wait} ms after`);
  }
});

test('admin.js renderStats on Activity with the log in and the ratings forgotten (Leave out, Count again: sheetAgain stats) asks for the ratings and draws an unfolded session again (Codex review)', async () => {
  const {app, calls, renders} = activityPage('players/activity', {
    ANS: {ok: true, rows: [], all: [], players: {}, at: 1},
    USERS: {users: []},
    STATS: null,
    SOPEN: new Set(['p0|1']),
    statusIdle: () => {},
    statsPlayers: () => {},
    actUsers: () => {}
  });
  app.renderStats();
  await new Promise(f => setTimeout(f, 20));
  assert.deepStrictEqual(calls, ['stats'], 'the ratings asked for, not the log again');
  assert.deepStrictEqual(renders, [{ans: true, stats: true}], 'drawn again once they are in');
  // nothing unfolded: they are read, the page as drawn
  const b = activityPage('players/activity', {
    ANS: {ok: true, rows: [], all: [], players: {}, at: 1},
    USERS: {users: []},
    STATS: null,
    statusIdle: () => {},
    statsPlayers: () => {},
    actUsers: () => {}
  });
  b.app.renderStats();
  await new Promise(f => setTimeout(f, 20));
  assert.deepStrictEqual([b.calls, b.renders], [['stats'], []]);
  // the ratings in: no read
  const c = activityPage('players/activity', {
    ANS: {ok: true, rows: [], all: [], players: {}, at: 1},
    USERS: {users: []},
    STATS: {},
    statusIdle: () => {},
    statsPlayers: () => {},
    actUsers: () => {}
  });
  c.app.renderStats();
  await new Promise(f => setTimeout(f, 20));
  assert.deepStrictEqual(c.calls, []);
});

// Activity's first answer in its short form (REE-411 e; Code.gs answers_ with short): the admin asks for it, reads from the
// reply whether it is the short form (rule D4), draws from it, then reads the whole log with the ratings once Activity has
// drawn. A script before that change sends the whole log to the same request: read as any whole log, no second read.
test('admin.js loadStats first, the short answer (REE-411 e): asked, read when the reply says it is short, the whole log after the first draw; an older script answers the whole log at once', async () => {
  const S = speller('old'),
    whole = ALL(S, 'ans'),
    shortOf = r => r.map((v, j) => ([0, 1, 4, 5, 11, 17].includes(j) ? v : null)).slice(0, 18),
    stats = {ok: true, v: 250, photos: {f1: [0.2, 3, 2, 4, S('Acropora')]}, gd: {}, mem: {}, conf: {}};
  const mk = (cur, newScript) => {
    const calls = [],
      page = activityPage(cur, {
        sheetFetch: (u, o) => {
          if (!o) return reply({ok: false});
          const r = JSON.parse(o.body);
          calls.push(r.readStats ? 'stats' : r.short ? 'short' : 'answers');
          if (r.readStats) return reply(stats);
          return reply(
            newScript && r.short
              ? {ok: true, v: 307, short: 1, rows: whole.map(shortOf), players: {}, roster: 0}
              : {ok: true, v: newScript ? 307 : 250, rows: whole, players: {p0: [1, 2, 3, {}]}, roster: 0}
          );
        }
      });
    return {app: page.app, calls};
  };
  const widths = app => [app.ANS, app.ANS_EARLY, app.STATS].map(x => !!x).concat([((app.ANS || app.ANS_EARLY).rows[0] || []).length]);
  // the new script
  let {app, calls} = mk('players/activity', true);
  const p = app.loadStats(false, true);
  await app.logWait();
  await new Promise(f => setTimeout(f, 20));
  assert.deepStrictEqual(calls, ['short'], 'the short form asked for, nothing else until the page has drawn');
  assert.ok(app.ANS_EARLY.short && !app.ANS, 'Activity draws from the short log');
  assert.deepStrictEqual(widths(app), [false, true, false, 18]);
  assert.deepStrictEqual(Object.keys(app.ANS_EARLY.players), [], 'no player summaries');
  app.ratingsGo();
  await p;
  assert.ok(app.ANS && !app.ANS.short && !app.ANS_EARLY && app.STATS, 'ANS is the whole log, with the ratings');
  assert.strictEqual(app.ANS.all[0].length, whole[0].length);
  assert.deepStrictEqual(Object.keys(app.ANS.players), ['p0']);
  assert.deepStrictEqual(
    calls.slice(0, 1).concat(calls.slice(1).sort()),
    ['short', 'answers', 'stats'],
    'the whole log and the ratings after the first draw'
  );
  // another page asking for the log while the short answer is on its way gets the whole log, read once
  ({app, calls} = mk('players/list', true));
  const q = app.loadStats(false, true);
  await app.loadStats();
  await q;
  assert.ok(app.ANS && !app.ANS.short && app.STATS);
  assert.strictEqual(calls.filter(c => c === 'answers').length, 1, 'one whole read');
  // a script before that change: the reply to the same request is the whole log, taken as it is, no second read
  ({app, calls} = mk('players/activity', false));
  const o = app.loadStats(false, true);
  await app.logWait();
  assert.ok(
    app.ANS_EARLY && !app.ANS_EARLY.short && app.ANS_EARLY.all[0].length === whole[0].length,
    'the whole log is Activity’s first answer'
  );
  app.ratingsGo();
  await o;
  assert.deepStrictEqual(calls, ['short', 'stats'], 'the one read asked for the short form; no second read of the log');
});

// Codex review of #1968: the short read in, the whole read failing behind it. Activity keeps the short log it drew from, says the
// read failed, and asks again at the next light read's time; any other page has the failed read as for any read.
test('admin.js loadStats first, the whole read failing after the short answer: Activity keeps the short log, draws the failure, asks again, and draws once it is in', async () => {
  const S = speller('old'),
    whole = ALL(S, 'ans');
  let fail = true;
  const {app, page, renders} = activityPage('players/activity', {
    realLive: true,
    sheetFetch: (u, o) => {
      if (!o) return reply({ok: false});
      const r = JSON.parse(o.body);
      if (r.readStats) return reply({ok: true, v: 307, photos: {}, gd: {}, mem: {}, conf: {}});
      if (r.short) return reply({ok: true, v: 307, short: 1, rows: whole.map(r => r.slice(0, 18)), players: {}, roster: 0});
      return reply(fail ? {ok: false, error: 'busy'} : {ok: true, v: 307, rows: whole, players: {p0: [1, 2, 3, {}]}, roster: 0});
    }
  });
  const again = () => page.timers.find(t => t.f.name === 'wholeAgain');
  const p = app.loadStats(false, true);
  await app.logWait();
  app.ratingsGo();
  await p;
  assert.ok(app.ANS.old, 'the failed read is the whole log’s result, as for any page');
  assert.ok(app.ANS_EARLY && app.ANS_EARLY.short && !app.ANS_EARLY.old, 'the valid short log is kept');
  assert.strictEqual(app.ansNow(), app.ANS_EARLY, 'Activity draws from it');
  assert.ok(renders.length >= 1, 'the page is drawn again, with the failure said');
  app.liveArm(); // the draw's own step
  assert.ok(
    again() && !page.timers.some(t => t.f.name === 'liveRead'),
    'the whole log is asked again at the next light read’s time, no light read on a log that failed'
  );
  // still failing: the same, and armed again
  again().f();
  await new Promise(f => setTimeout(f, 20));
  assert.ok(app.ANS.old && app.ANS_EARLY.short, 'a second failure keeps the short log too');
  app.liveArm();
  assert.ok(again());
  // back on line: the whole log replaces both, the page is drawn again and the light read is armed
  fail = false;
  const n = renders.length;
  again().f();
  await new Promise(f => setTimeout(f, 20));
  assert.ok(app.ANS && !app.ANS.old && !app.ANS.short && !app.ANS_EARLY, 'the whole log is in');
  assert.strictEqual(app.ansNow(), app.ANS);
  assert.ok(renders.length > n, 'drawn again: the failure note goes');
  // a page other than Activity sees the failed read as before (no loop of reads, no short log)
  const o = activityPage('players/list', {
    sheetFetch: (u, q) =>
      q && JSON.parse(q.body).short
        ? reply({ok: true, v: 307, short: 1, rows: whole.map(r => r.slice(0, 18)), players: {}, roster: 0})
        : reply({ok: false}),
    liveArm: () => {}
  });
  const q = o.app.loadStats(false, true);
  await o.app.logWait();
  await o.app.loadStats();
  await q;
  assert.ok(o.app.ANS.old && o.app.ansNow() === o.app.ANS);
});

// Activity's first draw names its players (REE-411, after #1968: Pierre, 2026-12-15 11:05, «J'ai plus les noms»; every
// signed-in player showed "…" until the player list came in, seconds later). The page as it runs (renderStats, statsPlayers,
// recentSessions), the sheet stubbed at sheetFetch; the player list is held back (`users` answers only when let go).
const NAMES = [
  {name: 'Ana Demo', id: 'p0', board: 1},
  {name: 'Bo Demo', id: 'p1', board: -1}
];
const firstDraw = ({names = NAMES} = {}) => {
  const S = speller('old'),
    whole = ALL(S, 'ans'),
    shortOf = r => r.map((v, j) => ([0, 1, 4, 5, 11, 17].includes(j) ? v : null)).slice(0, 18),
    calls = [];
  let letUsers;
  const usersIn = new Promise(f => (letUsers = f));
  const {app, page} = load(['idin.js', 'autosort.js', 'admin.js'], {
    stubs: {
      TOKEN: 'tok',
      cur: 'players/activity',
      liveArm: () => {},
      statusIdle: () => {},
      render: () => app.renderStats(),
      sheetFetch: (u, o) => {
        if (!o) return reply({ok: false});
        const r = JSON.parse(o.body);
        calls.push(r.users ? 'users' : r.readStats ? 'stats' : r.short ? 'short' : 'answers');
        if (r.users) return usersIn.then(() => reply({ok: true, v: 308, users: NAMES.map(u => ({...u, answers: 1}))}));
        if (r.readStats) return reply({ok: true, v: 308, photos: {}, gd: {}, mem: {}, conf: {}});
        if (r.short)
          return reply({ok: true, v: 308, short: 1, rows: whole.map(shortOf), players: {}, roster: 0, ...(names ? {names} : {})});
        return reply({ok: true, v: 308, rows: whole, players: {p0: [1, 2, 3, {}]}, roster: 0});
      }
    }
  });
  // Each session's player cell as text: its text nodes read (the parts between tags), no markup removed from a string.
  const textOf = cell => (cell.includes('<') ? [...cell.matchAll(/>([^<]*)</g)].map(x => x[1]).join('') : cell).trim();
  const players = () => [...app.$v.innerHTML.matchAll(/<tr class="adm-urow[^>]*><td>(.*?)<\/td>/g)].map(m => textOf(m[1]));
  // the list let go, and the page's timers run (the ratings are released 50 ms after the first draw)
  const settle = async () => {
    letUsers();
    for (let i = 0; i < 5; i++) {
      page.flush();
      await tick();
    }
  };
  return {app, calls, players, settle};
};
const tick = (ms = 20) => new Promise(f => setTimeout(f, ms));

test('Activity first draw: every player named from the short log, before the player list is in (REE-411)', async () => {
  const {app, calls, players, settle} = firstDraw();
  app.renderStats();
  await app.logWait();
  await tick();
  const names = players();
  assert.ok(names.length > 0, 'Recent sessions is drawn');
  assert.ok(!calls.includes('users') || !app.USERS, 'the player list is not in');
  assert.ok(!names.includes('…') && !names.includes(''), `no "…" in place of a name: ${JSON.stringify(names)}`);
  assert.ok(names.includes('Ana Demo') && names.includes('Bo Demo'), JSON.stringify(names));
  assert.ok(names.includes('p2'), 'an id with no name is shown by its id');
  // the list in: the same names
  await settle();
  assert.deepStrictEqual(players(), names);
});

test('Activity first draw: a short log without names (a script before them) waits for the player list, never drawing "…"', async () => {
  const {app, calls, players, settle} = firstDraw({names: null});
  app.renderStats();
  await app.logWait();
  await tick();
  assert.match(app.$v.innerHTML, /Loading…/, 'the page waits');
  assert.deepStrictEqual(players(), []);
  assert.ok(calls.includes('users'), 'the player list is asked at once');
  await settle();
  const names = players();
  assert.ok(names.length && names.includes('Ana Demo') && !names.includes('…'), JSON.stringify(names));
});

test('Activity: an unfolded session waits for its rows with "Loading…", never an empty "…", then shows its summary (REE-411)', async () => {
  const {app, players, settle} = firstDraw();
  app.sessionSummary = () => '<p data-summary>summary</p>'; // admin-journey.js, not loaded here
  app.renderStats();
  await app.logWait();
  await tick();
  assert.ok(players().length);
  app.SOPEN.add(/data-sopen="([^"]+)"/.exec(app.$v.innerHTML)[1]); // a tap on the first session (bindSess)
  app.renderStats();
  const det = () => (/<tr class="adm-udet" data-sdet><td[^>]*>(.*?)<\/td><\/tr>/.exec(app.$v.innerHTML) || [])[1];
  assert.strictEqual(det(), '<p class="note">Loading…</p>', 'unfolded before the whole log, the ratings and the list are in');
  await settle();
  assert.ok(app.ANS && app.STATS && app.USERS);
  assert.strictEqual(det(), '<p data-summary>summary</p>', 'drawn again once they are');
});

test('Activity first draw: the header numbers from the short log are the whole log’s (REE-411)', async () => {
  const {app, settle} = firstDraw();
  const kpi = () => (/^(.*?)<section/s.exec(app.$v.innerHTML) || [])[1];
  app.renderStats();
  await app.logWait();
  await tick();
  assert.ok(app.ANS_EARLY && app.ANS_EARLY.short && !app.ANS);
  const early = kpi();
  await settle();
  assert.ok(app.ANS && !app.ANS.short);
  app.renderStats();
  assert.ok(early && /Players/.test(early));
  assert.strictEqual(kpi(), early);
});

test('admin.js liveRead: the rows of the light read are added in the old form whichever form the sheet sends', async () => {
  const run = async form => {
    const S = speller(form),
      rows = rowsOf('fish', S, 'ans').filter(r => r[5] !== 'wink'),
      last = {};
    rows.forEach(r => (last[r[0]] = Math.max(last[r[0]] || 0, r[1])));
    const ctx = ctxOf({
      cur: 'players/activity',
      USERS: {
        users: [
          {id: 'p0', name: 'Ana'},
          {id: 'p1', name: 'Ben'},
          {id: 'p2', name: 'Cy'}
        ]
      },
      ANS: {ok: true, rows: [], all: [], players: {}, at: 0},
      PSAVED: {},
      render: () => 0,
      savedClear: () => 0,
      loadStats: () => Promise.resolve(),
      loadUsers: () => Promise.resolve(),
      Date: {now: () => 1e6},
      document: {visibilityState: 'visible', addEventListener: () => 0},
      setTimeout: () => 1,
      clearTimeout: () => 0,
      sheetFetch: () => reply({ok: true, rows, last, n: rows.length, k: rows.length, roster: 0})
    });
    vm.runInContext(
      'const SHEET_READS = {}, SHEET_GEN = {};\n' +
        block(admin, 'function sheetRead(k, go) {', '\nfunction sheetAgain(', {file: 'admin.js'}) +
        block(admin, 'const LIVE_READ = ', "document.addEventListener('visibilitychange', liveArm);", {file: 'admin.js', through: 1}) +
        '\nthis.go = () => liveRead();',
      ctx
    );
    await ctx.go();
    for (let i = 0; i < 5; i++) await new Promise(r => setImmediate(r));
    return copy(ctx.ANS.all);
  };
  const old = await run('old');
  assert.ok(old.length >= 4 && old.every(r => r[17] === 'fish'));
  for (const form of ['new', 'mixed']) assert.deepStrictEqual(await run(form), old, form);
});

test('admin.js loadReports: a report’s units are read in the old form whichever form the sheet sends', async () => {
  const run = async form => {
    const S = speller(form),
      rows = [
        [
          'r1',
          1e12,
          'Ana',
          1,
          'wrong',
          S('f:Damselfishes'),
          S('f:Wrasses'),
          S('g:Chromis'),
          'note',
          'quiz-duel|' + S('f:Damselfishes') + '|' + S('f:Wrasses'),
          'ph',
          ''
        ]
      ],
      ctx = ctxOf({
        sheetFetch: () => reply({ok: true, v: 250, rows}),
        handledLoad: () => Promise.resolve(),
        Date
      });
    vm.runInContext(
      'const SHEET_READS = {}, SHEET_GEN = {};\nlet REPS = null, repsAt = 0;\n' +
        block(admin, 'function sheetRead(k, go) {', '\nfunction sheetAgain(', {file: 'admin.js'}) +
        block(admin, 'function loadReports(force) {', '\n}\n', {file: 'admin.js', through: true}) +
        '\nthis.go = () => loadReports(true);',
      ctx
    );
    return copy(await ctx.go());
  };
  const old = await run('old');
  assert.strictEqual(old.rows[0][5], 'f:Damselfishes');
  for (const form of ['new', 'mixed']) assert.deepStrictEqual(await run(form), old, form);
});

test('admin.js userPost and loadOwnStats: a saved copy and a subject’s own ratings are read in the old form', async () => {
  const copyOf = form => {
    const S = speller(form);
    return {
      [C.subjKey('fish', 'progress')]: JSON.stringify({[S('f:Damselfishes')]: {ok: 2, ko: 1, conf: {[S('f:Wrasses')]: 1}}}),
      [C.subjKey('fish', 'intro')]: JSON.stringify({[S('g:Chromis')]: {seen: 1}})
    };
  };
  const ownOf = form => {
    const S = speller(form);
    return {ok: true, s: 'fish', v: 250, photos: {f1: [0.2, 3, 2, 4, S('f:Damselfishes')]}, gd: {[S('f:Damselfishes')]: [0.3, 9]}};
  };
  const run = async form => {
    const ctx = ctxOf({
      OWNST: {},
      sheetFetch: (u, o) => reply(o && o.body ? {ok: true, data: copyOf(form)} : ownOf(form)),
      ownRead: undefined
    });
    vm.runInContext(
      'const SHEET_READS = {}, SHEET_GEN = {};\nconst OWNST = {};\n' +
        block(admin, 'function sheetRead(k, go) {', '\nfunction sheetAgain(', {file: 'admin.js'}) +
        block(admin, 'const userPost = body =>', '\n    });\n', {file: 'admin.js', through: true}) +
        block(admin, 'function ownRead(j, S) {', '\n}\n', {file: 'admin.js', through: true}) +
        block(admin, 'function loadOwnStats(S) {', '\n}\n', {file: 'admin.js', through: true}) +
        '\nthis.go = async () => { const u = await userPost({userData: "Ana"}); await loadOwnStats({id: "fish", stats: 1}); return {u, o: OWNST.fish}; };',
      ctx
    );
    return copy(await ctx.go());
  };
  const old = await run('old');
  assert.ok(old.u.data[C.subjKey('fish', 'progress')].includes('f:Damselfishes') && old.o.photos.f1[4] === 'f:Damselfishes');
  for (const form of ['new', 'mixed']) assert.deepStrictEqual(await run(form), old, form);
});

test('admin-analyses.js anLoad: the stored report is read in the old form whichever form its units are in', async () => {
  const src = fixText('admin-analyses.js');
  const rep = form => {
    const S = speller(form);
    return {
      M: [1000],
      R: {1000: {genus: {[S('Acropora')]: {n: 3}}, pairs: [[S('Acropora'), S('Porites')].join('|')], fp: 'a:b'}},
      AV: A.AV
    };
  };
  const run = async form => {
    const ctx = ctxOf({
      ANREPS: {},
      ANREP: null,
      ASUBJ: {id: 'coral'},
      replaySubject: () => 'coral',
      ANALYSIS: {STEP: 1000},
      sheetFetch: () =>
        reply({ok: true, subject: 'coral', report: JSON.stringify(rep(form)), counts: {coral: 1000}, stored: {answers: 1000}})
    });
    vm.runInContext(
      block(src, 'function anLoad(S = ASUBJ) {', '\n}\n', {file: 'admin-analyses.js', through: true}) + '\nthis.go = () => anLoad();',
      ctx
    );
    return copy(await ctx.go());
  };
  const old = await run('old');
  assert.deepStrictEqual(old.rep, rep('old'));
  for (const form of ['new', 'mixed']) assert.deepStrictEqual(await run(form), old, form);
});
