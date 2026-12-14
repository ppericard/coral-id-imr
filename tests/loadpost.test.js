require('./slot.js').testGuard();
// No learner code in a URL (REE-371; docs/SECURITY.md "A learner's code on the device"; docs/spec/sync.md "Gates"). The load
// of an account (sync.js syncGet; Code.gs loadReq_, loadPost_) used to be GET ?name=&pin=…: the name and 4-digit code, the
// whole login, in a URL that a history, a proxy or the script's execution log can keep. From LOADPOST_SHEET the app sends
// it in a POST body. The app's own sync code on stubs (tests/syncpage.js) against the sync script on an in-memory sheet
// (tests/gas.js): made-up accounts and codes only, nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const {page, qa, T, withData, loadCodeGs, holdsCode} = require('./syncpage.js');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
// The gate, from the source: a recalibrated gate (the integrator's assign at merge) needs no edit here.
const GATE = Number(/^const LOADPOST_SHEET = (\d+);/m.exec(read('sync.js'))[1]);
const ANA = {name: 'Ana R.', pin: '4821'},
  BEN = {name: 'Ben', pin: '7305'};
const prog = n => ({'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: n, ko: 0}})});
// A sheet holding both made-up accounts.
const sheet = () => {
  const s = loadCodeGs(withData());
  [ANA, BEN].forEach((a, i) =>
    s.post({name: a.name, pin: a.pin, data: prog(i + 1), summary: {}, answers: [qa('s' + i, 'Acropora', 1, T(i))]})
  );
  return s;
};
// The same load asked as a GET (its query) and as a POST (its body: the code in gname and gpin, the other parameters as given).
const asGet = (a, q = {}) => ({name: a.name, pin: a.pin, ...q});
const asPost = (a, q = {}) => ({ld: 1, gname: a.name, gpin: a.pin, ...q});
// (acct, the account's generation, goes in the POST's body only: the GET form is an older script's, which ignores it.)
const rest = body => {
  const o = {...body};
  ['name', 'pin', 'ld', 'gname', 'gpin', 'acct'].forEach(k => delete o[k]);
  return o;
};
const flush = () => new Promise(r => setImmediate(r));
// Every request of a page that carries a name or a code in its address, as the sheet's log or a history would keep it.
const urlsWithLogin = A =>
  A.reqs.filter(r => /[?&](name|pin)=/.test(r.url) || holdsCode(r.url, ANA.pin) || r.url.includes(encodeURIComponent(ANA.name)));
const loads = A => A.reqs.filter(r => (r.kind === 'get' && r.body.name) || (r.kind === 'post' && r.body.ld));
const signedIn = (a, x = {}) => ({...a, log: [], base: {}, ...x});

// ---- the script: the POST form answers as the GET form ----

test('the script answers the POST form exactly as the GET form: no account, a wrong code, a bad code, the account', () => {
  const s = sheet();
  const cases = [
    ['an unknown name', {name: 'Zed Q.', pin: '1111'}, {av: '1', rv: '0', light: '1'}],
    ['a bad code (not four digits)', {name: ANA.name, pin: '12'}, {av: '1'}],
    ['a wrong code', {name: ANA.name, pin: '0000'}, {av: '1', rv: '0', light: '1'}],
    ['a name in another case, light', {name: ANA.name.toLowerCase(), pin: ANA.pin}, {av: '1', rv: '0', light: '1'}],
    ['an old app (no av), no light', ANA, {}],
    ['the account, light, a replay asked', ANA, {av: '1', rv: '0', light: '1', pt: String(Date.parse(T(0)))}],
    ['the other account', BEN, {av: '1', rv: '0', light: '1'}],
    ['a unicode name', {name: 'Zoé T.', pin: '2468'}, {av: '1', light: '1'}]
  ];
  for (const [what, a, q] of cases) {
    const g1 = s.get(asGet(a, q)),
      g2 = s.get(asGet(a, q));
    assert.deepStrictEqual(g1, g2, `${what}: the GET answers the same twice (a fair comparison)`);
    assert.deepStrictEqual(s.post(asPost(a, q)), g1, `${what}: the POST answers as the GET`);
  }
  // The found account really was read: its copy and revision came back by POST.
  const j = s.post(asPost(ANA, {av: '1', light: '1'}));
  assert.deepStrictEqual([j.ok, j.found, j.rev], [true, true, 1]);
});

test('the script reads the body’s numbers and flags as the strings a query gives, and a list or a comma string for idform', () => {
  const s = sheet(),
    rev = s.get(asGet(ANA, {av: '1', light: '1'})).rev;
  const g = s.get(asGet(ANA, {av: '1', rv: '0', light: '1', have: String(rev), pt: '1700000000000', rv_fish: '0', idform: 'fish'}));
  assert.strictEqual(g.same, 1, 'the copy held is the saved one: same, no data');
  const p = s.post(asPost(ANA, {av: 1, rv: 0, light: 1, have: rev, pt: 1700000000000, rv_fish: 0, idform: ['fish']}));
  assert.deepStrictEqual(p, g, 'numbers, a flag and a list in the body are the GET’s strings');
  assert.deepStrictEqual(
    s.post(asPost(ANA, {av: '1', rv: '0', light: '1', have: String(rev), pt: '1700000000000', rv_fish: '0', idform: 'fish'})),
    g
  );
  // Not a string, a number or a flag: ignored, as an absent parameter (never a crash, never the code of another field).
  assert.strictEqual(s.post(asPost(ANA, {av: '1', light: '1', have: {rev}})).found, true);
  assert.strictEqual(s.post({ld: 1, gname: {x: 1}, gpin: [4, 8, 2, 1]}).error, 'input');
  assert.strictEqual(s.post({ld: 1, gname: ANA.name}).error, 'input', 'no code');
  assert.strictEqual(s.post({ld: 1, gpin: ANA.pin}).error, 'input', 'no name');
  assert.strictEqual(s.post({ld: 1, name: ANA.name, pin: ANA.pin}).error, 'input', 'name and pin are a save’s fields, not the load’s');
});

test('a load is answered once, in both forms: json_ is never given a reply already made (in Apps Script a TextOutput, whose payload it would lose)', () => {
  const s = sheet(),
    twice = [],
    json = s.ctx.json_;
  s.ctx.json_ = o => (s.outputs.has(o) && twice.push(o), json(o));
  const asked = [
    ['an unknown name', {name: 'Zed Q.', pin: '1111'}],
    ['a bad code', {name: ANA.name, pin: '12'}],
    ['the account', ANA],
    ['a wrong code', {name: ANA.name, pin: '0000'}]
  ];
  for (const [what, a] of asked) {
    const q = {av: '1', light: '1'};
    s.get(asGet(a, q));
    s.post(asPost(a, q));
    assert.deepStrictEqual(twice, [], `${what}: the reply was made twice`);
  }
  assert.ok(s.get(asGet(ANA, {av: '1'})).found && s.post(asPost(ANA, {av: '1'})).found);
});

test('the script counts wrong codes in a POST as in a GET: five block the name for both', () => {
  const t = sheet();
  for (let i = 0; i < 2; i++) assert.strictEqual(t.post(asPost({name: ANA.name, pin: '000' + i}, {av: '1'})).error, 'pin');
  for (let i = 2; i < 5; i++) assert.strictEqual(t.get(asGet({name: ANA.name, pin: '000' + i}, {av: '1'})).error, 'pin');
  assert.strictEqual(t.post(asPost(ANA, {av: '1'})).error, 'wait', 'the right code waits too');
  assert.strictEqual(t.get(asGet(ANA, {av: '1'})).error, 'wait');
});

test('the load by POST changes nothing: no row written, no answer logged', () => {
  const s = sheet(),
    snap = () => JSON.stringify(Object.fromEntries(['RAs', 'Answers'].map(n => [n, s.sheets[n].rows])));
  const before = snap();
  s.post(asPost(ANA, {av: '1', rv: '0', light: '1'}));
  assert.strictEqual(snap(), before);
});

test('a script from before the POST form reads {ld, gname, gpin} as no save: it answers input and writes nothing', () => {
  const src = read('tools/sync/Code.gs'),
    gate = 'if (p.ld) return loadPost_(p);';
  assert.ok(src.includes(gate), 'the dispatch line this test removes to stand for the older script');
  const old = loadCodeGs({...withData(), source: src.replace(/^.*if \(p\.ld\) return loadPost_\(p\);.*$/m, '')});
  old.post({name: ANA.name, pin: ANA.pin, data: prog(1), summary: {}, answers: []});
  const rows = JSON.stringify(old.sheets.RAs.rows);
  assert.strictEqual(old.post(asPost(ANA, {av: '1', light: '1'})).error, 'input');
  assert.strictEqual(JSON.stringify(old.sheets.RAs.rows), rows, 'no account written or changed');
  assert.strictEqual(old.sheets.Answers ? old.sheets.Answers.getLastRow() : 0, 0);
});

// ---- the app: no code in any URL once the script reads it from a body ----

test('from the gate: every load is a POST with the code in its body, no request of the page has a name or a code in its address', async () => {
  const s = sheet(),
    A = page(s, {v: GATE, SYNC: signedIn(ANA)});
  const a = A.ctx.SYNC;
  await A.syncGet(a);
  await A.syncPull();
  A.play('p1');
  await A.syncPush(); // a load, then a save
  await A.syncPull();
  await flush();
  const L = loads(A);
  assert.ok(L.length >= 3, `the loads: ${L.length}`);
  assert.ok(
    L.every(r => r.kind === 'post' && r.body.gname === ANA.name && r.body.gpin === ANA.pin),
    'each load is a POST with the name and code in its body'
  );
  assert.deepStrictEqual(
    urlsWithLogin(A).map(r => r.url),
    [],
    'no request URL holds a name or a code'
  );
  assert.ok(A.reqs.every(r => !r.url.includes('?') || !/pin/.test(r.url)));
  // The loads were answered: the account's copy came back through the POST.
  assert.ok(
    L.some(r => r.reply && r.reply.found && r.reply.data),
    'the saved copy came back by POST'
  );
  assert.ok(!A.reqs.some(r => r.kind === 'get' && !r.url.endsWith('exec')), 'and the page asked no GET at all here');
});

test('a signed-in device sends its generation with its load, so wrong codes typed elsewhere never hold it (REE-31 step 2)', async () => {
  const s = sheet(),
    acct = s.get({name: ANA.name, pin: ANA.pin, av: 't'}).acct;
  assert.match(acct, /^[0-9a-f]{12}$/);
  // Someone else types 5 wrong codes for the name: a load without the generation waits.
  for (let i = 0; i < 5; i++) assert.strictEqual(s.get({name: ANA.name, pin: '000' + i, av: 't'}).error, 'pin');
  assert.strictEqual(s.post({ld: 1, gname: ANA.name, gpin: ANA.pin, av: 't'}).error, 'wait');
  const A = page(s, {v: GATE, SYNC: signedIn(ANA, {acct})});
  const j = await A.syncGet(A.ctx.SYNC);
  const L = loads(A);
  assert.strictEqual(L[0].body.acct, acct, 'the generation in the body');
  assert.ok(j && j.ok && j.found, 'loaded: ' + JSON.stringify(j && j.error));
  assert.ok(!L[0].url.includes(acct), 'never in an address');
  // A device that has none yet (its first sign-in) sends none.
  const B = page(sheet(), {v: GATE, SYNC: signedIn(BEN)});
  await B.syncGet(B.ctx.SYNC);
  assert.ok(!('acct' in loads(B)[0].body));
});

test('a visit that stored an older script’s version asks the version first, with no name or code, then loads by POST', async () => {
  // The script was replaced since the last visit: the stored version is below the gate, its replies say the gate's.
  const s = sheet(),
    A = page(s, {v: GATE, SYNC: signedIn(ANA), ls: {'reefid-sheet-v': String(GATE - 1)}, heard: false});
  await A.syncGet(A.ctx.SYNC);
  assert.deepStrictEqual(
    A.reqs.map(r => r.kind),
    ['get', 'post'],
    'the version probe, then the load'
  );
  const probe = A.reqs[0];
  assert.ok(!/name|pin/.test(probe.url) && probe.reply.v === GATE, probe.url);
  assert.deepStrictEqual(urlsWithLogin(A), []);
  assert.strictEqual(A.reqs[1].body.gpin, ANA.pin);
  // Asked once: the next load goes without it.
  await A.syncGet(A.ctx.SYNC);
  assert.deepStrictEqual(
    A.reqs.map(r => r.kind),
    ['get', 'post', 'post']
  );
});

test('a script restored to an older version than the one stored: the probe says so, and the load is the GET it reads', async () => {
  const s = sheet(),
    A = page(s, {v: GATE - 1, SYNC: signedIn(ANA), ls: {'reefid-sheet-v': String(GATE + 3)}, heard: false});
  assert.strictEqual(A.sheetV(), GATE + 3, 'the stored version says the gate is passed');
  const j = await A.syncGet(A.ctx.SYNC);
  assert.deepStrictEqual([j.ok, j.found], [true, true], 'signed in all the same');
  assert.deepStrictEqual(
    A.reqs.map(r => r.kind),
    ['get', 'get'],
    'the probe, then the GET: no POST an older script would answer input'
  );
  assert.strictEqual(A.reqs[1].body.name, ANA.name);
  assert.strictEqual(A.sheetV(), GATE - 1, 'the version the script said replaces the stored one');
});

test('a device that has not heard the script at all (a new one, at the floor) probes first, so its first sign-in never puts a code in a URL', async () => {
  const s = sheet(),
    A = page(s, {v: GATE, SYNC: null, ls: {'reefid-sheet-v': '0'}, heard: false});
  assert.strictEqual(A.sheetV(), C.SHEET_FLOOR, 'the floor is all it knows');
  const j = await A.syncGet({name: ANA.name, pin: ANA.pin}); // what the sign-in form asks (sync.js bindSync)
  assert.deepStrictEqual([j.ok, j.found], [true, true]);
  assert.deepStrictEqual(
    A.reqs.map(r => r.kind),
    ['get', 'post']
  );
  assert.deepStrictEqual(urlsWithLogin(A), []);
});

test('a probe that fails sends no code anywhere: the load fails as a network failure, and asks again next time', async () => {
  const s = sheet(),
    A = page(s, {
      v: GATE,
      SYNC: signedIn(ANA),
      ls: {'reefid-sheet-v': String(GATE - 1)},
      heard: false,
      net: (kind, body, n) => (n === 0 ? new TypeError('Failed to fetch') : undefined)
    });
  await assert.rejects(A.syncGet(A.ctx.SYNC), /Failed to fetch/);
  assert.strictEqual(A.reqs.length, 1, 'only the probe went');
  assert.deepStrictEqual(urlsWithLogin(A), []);
  const j = await A.syncGet(A.ctx.SYNC);
  assert.strictEqual(j.found, true, 'the next load probes again and goes');
  assert.deepStrictEqual(
    A.reqs.map(r => r.kind),
    ['get', 'get', 'post']
  );
  assert.deepStrictEqual(urlsWithLogin(A), []);
});

test('below the gate (an older script): the load is the GET it always was, the query the script reads, after one probe with no code', async () => {
  const s = sheet(),
    A = page(s, {v: GATE - 1, SYNC: signedIn(ANA), heard: false});
  const j = await A.syncGet(A.ctx.SYNC);
  assert.deepStrictEqual([j.ok, j.found], [true, true], 'the account loaded');
  const L = loads(A);
  assert.strictEqual(L.length, 1);
  assert.strictEqual(L[0].kind, 'get');
  assert.strictEqual(L[0].body.name, ANA.name);
  assert.strictEqual(L[0].body.pin, ANA.pin);
  assert.ok(
    A.reqs.every(r => r.kind === 'get'),
    'nothing else is a POST'
  );
  // The query is the old one: name, pin, av, rv, light (and the optional pt, have, rv_*, st_*, sn_*).
  assert.deepStrictEqual(Object.keys(L[0].body).slice(0, 2), ['name', 'pin']);
  assert.ok(['av', 'rv', 'light'].every(k => k in L[0].body));
  // Only the probe before it, which has neither.
  assert.deepStrictEqual(
    A.reqs.filter(r => r !== L[0]).map(r => Object.keys(r.body)),
    [['av']]
  );
});

test('a reply that carries no version leaves the app on the GET, silently (rule D4)', async () => {
  const s = sheet(),
    A = page(s, {v: null, SYNC: signedIn(ANA), heard: false}); // the replies' v is null: no version
  A.ctx.localStorage.removeItem('reefid-sheet-v');
  const j = await A.syncGet(A.ctx.SYNC);
  assert.strictEqual(j.ok, true);
  assert.deepStrictEqual(
    A.reqs.map(r => r.kind),
    ['get', 'get']
  );
});

test('the two forms carry the same parameters: the queued answers, the held copy, every subject’s rules version and stamps', async () => {
  const s = sheet(); // one sheet, asked twice: the same account in the same state answers the same
  const mk = v => {
    const me = signedIn(ANA, {log: [qa('q1', 'Acropora', 1, T(5)), qa('q2', 'Acropora', 0, T(6))], srv: 1, acct: 'x'}),
      A = page(s, {v, SYNC: me});
    me.sd = {rev: 1, d: JSON.parse(JSON.stringify(prog(1)))};
    return A;
  };
  const post = mk(GATE),
    get = mk(GATE - 1);
  const jp = await post.syncGet(post.ctx.SYNC),
    jg = await get.syncGet(get.ctx.SYNC);
  const P = loads(post)[0],
    G = loads(get)[0];
  assert.strictEqual(P.kind, 'post');
  assert.strictEqual(G.kind, 'get');
  const want = ['av', 'rv', 'light', 'pt', 'have'];
  assert.ok(
    want.every(k => k in G.body),
    `the GET query: ${Object.keys(G.body)}`
  );
  assert.deepStrictEqual(rest(P.body), rest(G.body), 'the body holds the query’s other parameters, as strings');
  const differ = [...new Set([...Object.keys(jp), ...Object.keys(jg)])].filter(k => JSON.stringify(jp[k]) !== JSON.stringify(jg[k]));
  assert.deepStrictEqual(differ, ['v'], 'and the reply is the same (only the version each page was told differs)');
});

// ---- nothing builds a URL with a code ----

test('no file of the app builds a sheet URL with a code: the one GET with name and pin is the gated load’s', () => {
  const files = [
    ...fs.readdirSync(ROOT).filter(f => f.endsWith('.js')),
    ...fs.readdirSync(path.join(ROOT, 'proto')).map(f => 'proto/' + f)
  ].filter(f => f.endsWith('.js'));
  const hits = [];
  for (const f of files)
    read(f)
      .split('\n')
      .forEach((l, i) => {
        if (/[?&]pin=|\bpin=\$\{|['"`]pin['"`]\s*\+|SYNC_URL[^\n]*[?&]name=/.test(l)) hits.push(`${f}:${i + 1}: ${l.trim().slice(0, 120)}`);
      });
  assert.strictEqual(hits.length, 1, hits.join('\n'));
  assert.match(hits[0], /^sync\.js:\d+: .*name=.*encodeURIComponent\(a\.name\)/, 'the load’s GET, kept for a script below the gate');
  // ... and it sits in the branch the gate leaves for an older script.
  const src = read('sync.js'),
    at = src.indexOf('&pin=${encodeURIComponent(a.pin)}');
  assert.ok(at > src.indexOf('loadPostOn()\n        ? sheetCall('), 'after the gate’s POST branch');
});

test('the admin page asks the sheet for nothing with the caller’s name and code in an address', async () => {
  const src = read('admin.js');
  assert.ok(!/[?&]pin=|&name=\$\{encodeURIComponent\(me\)\}/.test(src), 'no GET with the caller’s name and code');
  // The answer log's reads as the page sends them (admin.js as the page runs it, the sheet stubbed at its one door): the first
  // read of Activity, asking for the short form, and the whole log after it.
  const {load} = require('./load.js'),
    {reply, ALL, speller} = require('./idinfix.js');
  const sent = [],
    rows = ALL(speller('old'), 'ans');
  const {app} = load(['idin.js', 'autosort.js', 'admin.js'], {
    stubs: {
      TOKEN: 'tok',
      cur: 'players/activity',
      liveArm: () => {},
      render: () => {},
      sheetFetch: (u, o) => {
        sent.push({u: String(u), o});
        const b = o && o.body ? JSON.parse(o.body) : {};
        return reply(
          b.short
            ? {ok: true, v: 307, short: 1, rows: rows.map(r => r.slice(0, 18)), players: {}, roster: 0}
            : {ok: true, v: 307, rows, players: {}, roster: 0}
        );
      }
    }
  });
  app.store.set('reefid-account', {name: 'Cy Demo', pin: '1234'});
  const p = app.loadStats(false, true);
  await app.logWait();
  app.ratingsGo();
  await p;
  const logs = sent.filter(x => x.o && JSON.parse(x.o.body).readAnswers);
  assert.strictEqual(logs.length, 2, 'the short read, then the whole log');
  logs.forEach(x => {
    assert.strictEqual(x.o.method, 'POST');
    assert.strictEqual(x.u, app.SYNC_URL, 'no query: nothing of the caller’s in the address');
    const b = JSON.parse(x.o.body);
    assert.deepStrictEqual(
      [b.aname, b.apin, b.token, b.lean],
      ['Cy Demo', '1234', 'tok', 1],
      'the caller’s name and code by POST, as aname and apin'
    );
    assert.ok(!('name' in b) && !('pin' in b), 'never name and pin: an older script would take them for a progress write');
  });
  assert.strictEqual(JSON.parse(logs[0].o.body).short, 1, 'the first read asks for the short form');
  assert.ok(!('short' in JSON.parse(logs[1].o.body)), 'the whole read does not');
});

test('no learner code is stored with a URL on the device: history entries are the app’s own routes, the worker answers its own origin only', () => {
  // Every history entry the app makes is a route of its own page (location.pathname, search, hash), never a sheet address.
  const hist = [];
  for (const f of fs.readdirSync(ROOT).filter(f => f.endsWith('.js')))
    read(f)
      .split('\n')
      .forEach((l, i) => /history\.(push|replace)State/.test(l) && hist.push(`${f}:${i + 1}: ${l}`));
  assert.ok(hist.length > 0);
  assert.ok(!hist.some(l => /SYNC_URL|script\.google|pin|SYNC\./.test(l)), hist.join('\n'));
  // The service worker leaves another origin's requests to the browser (the sheet script is one): it caches none.
  const sw = read('sw.js');
  assert.match(sw, /else if \(u\.origin !== location\.origin\) return;/);
  assert.match(sw, /if \(e\.request\.method !== 'GET'\) return;/);
  // No cache or storage write names the sheet's address or a code beside a URL.
  const store = ['sync.js', 'app.js', 'progress.js', 'live.js'].map(read).join('\n');
  assert.ok(!/caches\.open[^\n]*SYNC_URL|cache\.put[^\n]*SYNC_URL/.test(store));
});
