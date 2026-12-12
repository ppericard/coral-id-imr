require('./slot.js').testGuard();
// The log of cards seen and comparisons opened (events card and cmp: sync.js ev, cardsOn; quiz.js introShow; learn.js
// viewCompare; Code.gs events_, cardClean_, readEvents_ cards, answers_ devs; docs/spec/sync.md "Cards seen"; REE-41).
// The app's own sync code on stubs (tests/syncpage.js) against the sync script on an in-memory sheet (tests/gas.js).
// Synthetic devices and players only; nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const {page, withData, loadCodeGs} = require('./syncpage.js');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  GATE = Number(/^const CARDS_SHEET = (\d+);/m.exec(read('sync.js'))[1]),
  TOK = 'ghp_write000000000000000000',
  DEV = 'k3v9q0x7mz',
  at = i => new Date(Date.UTC(2026, 11, 2, 1, 0, 0) + 1000 * i).toISOString();
const copy = o => JSON.parse(JSON.stringify(o)),
  later = async () => {
    for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r));
  };
const evq = A => copy(A.store.get('reefid-evq', []) || []);
const mk = (n, k, msg, extra = {}) => ({id: 'e' + String(n).padStart(4, '0'), t: at(n), k, msg, s: 'coral', ...extra});

test('the app queues the log only from the script that keeps it (CARDS_SHEET), nothing before, nothing without a version', () => {
  const s = loadCodeGs(withData());
  for (const [v, on] of [
    [GATE - 1, false],
    [undefined, false],
    [GATE, true],
    [GATE + 3, true]
  ]) {
    const A = page(s, {v: v === undefined ? 0 : v, ls: v === undefined ? {'reefid-sheet-v': '0'} : {}});
    A.ctx.ev('card', {msg: 'coral:genus:Acropora', s: 'coral', st: 1});
    A.ctx.ev('cmp', {msg: 'coral:genus:Acropora|coral:genus:Montipora', s: 'coral'});
    assert.strictEqual(evq(A).length, on ? 2 : 0, `v ${v}`);
  }
});

test('a visit logs a unit and a pair once each, 30 at most, on top of the 15 messages the errors have', () => {
  const A = page(loadCodeGs(withData()), {v: GATE});
  A.ctx.ev('card', {msg: 'coral:genus:Acropora', s: 'coral', st: 1});
  A.ctx.ev('card', {msg: 'coral:genus:Acropora', s: 'coral', st: 1});
  A.ctx.ev('cmp', {msg: 'coral:genus:Acropora|coral:genus:Montipora', s: 'coral'});
  A.ctx.ev('cmp', {msg: 'coral:genus:Acropora|coral:genus:Montipora', s: 'coral'});
  assert.deepStrictEqual(
    evq(A).map(e => [e.k, e.msg]),
    [
      ['card', 'coral:genus:Acropora'],
      ['cmp', 'coral:genus:Acropora|coral:genus:Montipora']
    ]
  );
  for (let i = 0; i < 60; i++) A.ctx.ev('card', {msg: 'U' + i, s: 'coral', st: 0});
  assert.strictEqual(evq(A).filter(e => e.k === 'card' || e.k === 'cmp').length, 30, 'the log has a budget of its own');
  for (let i = 0; i < 20; i++) A.ctx.ev('err', {msg: 'boom ' + i, src: 'quiz.js:1:1'});
  assert.strictEqual(evq(A).filter(e => e.k === 'err').length, 15, 'EV_MAX errors a visit, as before');
});

test("the log never takes an error its place: a full queue drops the log's oldest first", () => {
  const A = page(loadCodeGs(withData()), {v: GATE}),
    old = [];
  for (let i = 0; i < 45; i++)
    old.push({id: 'old' + String(i).padStart(3, '0'), t: at(i), k: i % 2 ? 'card' : 'cmp', msg: 'U' + i, pg: 'x', av: '1', ua: 'x'});
  for (let i = 0; i < 5; i++) old.push({id: 'err' + i, t: at(100 + i), k: 'err', msg: 'old error ' + i, pg: 'x', av: '1', ua: 'x'});
  A.store.set('reefid-evq', old);
  for (let i = 0; i < 4; i++) A.ctx.ev('err', {msg: 'new error ' + i, src: 'a.js:1:1'});
  const q = evq(A);
  assert.strictEqual(q.length, 50);
  assert.strictEqual(q.filter(e => e.k === 'err').length, 9, 'every error is kept');
  assert.deepStrictEqual(
    q.filter(e => e.k !== 'err').map(e => e.msg),
    old.slice(4, 45).map(e => e.msg),
    "the log's 4 oldest went"
  );
  // Nothing but log events: the 50 newest stay, as before.
  A.store.set('reefid-evq', old.slice(0, 45));
  for (let i = 0; i < 8; i++) A.ctx.ev('card', {msg: 'N' + i, s: 'coral'});
  assert.deepStrictEqual(
    evq(A).map(e => e.msg),
    [...old.slice(3, 45).map(e => e.msg), ...Array.from({length: 8}, (_, i) => 'N' + i)]
  );
});

test('an app that plays a card and a comparison reaches the Cards tab, never the Events tab', async () => {
  const s = loadCodeGs(withData()),
    A = page(s, {v: GATE});
  A.ctx.ev('card', {msg: 'coral:genus:Acropora', s: 'coral', st: 1});
  A.ctx.ev('card', {msg: 'fish:family:Damselfishes', s: 'fish', st: 0});
  A.ctx.ev('cmp', {msg: 'coral:genus:Porites|coral:genus:Acropora', s: 'coral'});
  A.ctx.ev('err', {msg: 'boom', src: 'quiz.js:1:1'});
  A.ctx.sendEvents();
  await later();
  const C = s.sheets.Cards.rows;
  assert.strictEqual(C[0].join(), 'Time,Device,Kind,Message,Where,Page,Detail,App,Browser,Id');
  assert.deepStrictEqual(
    C.slice(1).map(r => [r[2], r[3], JSON.parse(r[6])]),
    [
      ['card', 'coral:genus:Acropora', {s: 'coral', st: 1}],
      ['card', 'fish:family:Damselfishes', {s: 'fish', st: 0}],
      ['cmp', 'coral:genus:Acropora|coral:genus:Porites', {s: 'coral'}]
    ],
    'a pair is kept smaller first'
  );
  assert.deepStrictEqual(
    s.sheets.Events.rows.slice(1).map(r => r[2]),
    ['err']
  );
  assert.deepStrictEqual(evq(A), [], 'sent: the queue is empty');
  A.ctx.sendEvents();
  await later();
  assert.strictEqual(s.sheets.Cards.rows.length, 4, 'nothing logged twice');
});

test('Code.gs keeps only what a unit or a pair of the scheme can be: the rest is set aside in Events, an empty one dropped', () => {
  const s = loadCodeGs(),
    post = L => s.post({dev: DEV, events: L});
  const r = copy(
    post([
      mk(1, 'card', '=HYPERLINK("x")'),
      mk(2, 'card', ''),
      mk(3, 'card', 'coral:genus:Acropora', {s: '<b>coral</b>', st: 'yes'}),
      mk(4, 'cmp', 'coral:genus:Acropora'),
      mk(5, 'cmp', 'coral:genus:Acropora|coral:genus:Acropora'),
      mk(6, 'cmp', 'a|b|c'),
      mk(7, 'cmp', 'coral:genus:Montipora|coral:genus:Acropora', {s: 'Coral!'}),
      mk(8, 'card', 'x'.repeat(65)),
      mk(9, 'card', 'fish:genus:Naso', {s: 'fish', name: 'Ana', unit: 'Porites'}),
      mk(10, 'card', 'g:Naso', {s: 'fish'}),
      mk(11, 'err', 'boom')
    ])
  );
  // The batch is confirmed whatever it held (sync.js sendEvents drops a batch on ev), never refused with 'input', 'busy'
  // or the gate's 'update' (REE-256 S2), and says how many it set aside.
  assert.deepStrictEqual(r, {ok: true, ev: true, aside: 6, v: r.v});
  const R = s.sheets.Cards.rows.slice(1);
  assert.deepStrictEqual(
    R.map(r => [r[9], r[1], r[2], r[3], r[6]]),
    [
      ['e0003', DEV, 'card', 'coral:genus:Acropora', '{"s":"","st":1}'],
      ['e0007', DEV, 'cmp', 'coral:genus:Acropora|coral:genus:Montipora', '{"s":""}'],
      ['e0009', DEV, 'card', 'fish:genus:Naso', '{"s":"fish","st":0}']
    ]
  );
  assert.ok(!JSON.stringify(R).includes('Ana') && !JSON.stringify(R).includes('Porites'), 'no field the sheet does not name');
  // What names no unit or pair of the scheme (an old spelling among them: REE-256 S2) is set aside in Events, as text that
  // never runs as a formula, with only {k, s}; the empty one is dropped.
  const E = s.sheets.Events.rows.slice(1);
  assert.deepStrictEqual(
    E.map(r => [r[9], r[2], r[3], r[6]]),
    [
      ['e0001', 'aside', '=HYPERLINK("x")', '{"k":"card","s":"coral"}'],
      ['e0004', 'aside', 'coral:genus:Acropora', '{"k":"cmp","s":"coral"}'],
      ['e0005', 'aside', 'coral:genus:Acropora|coral:genus:Acropora', '{"k":"cmp","s":"coral"}'],
      ['e0006', 'aside', 'a|b|c', '{"k":"cmp","s":"coral"}'],
      ['e0008', 'aside', 'x'.repeat(65), '{"k":"card","s":"coral"}'],
      ['e0010', 'aside', 'g:Naso', '{"k":"card","s":"fish"}'],
      ['e0011', 'err', 'boom', '']
    ],
    "the batch's other events logged as ever"
  );
  assert.ok(
    E.every(r => typeof r[3] === 'string'),
    'no formula'
  );
  assert.ok(!JSON.stringify(E).includes('Ana'));
  // Sent again: an id already logged is skipped, in the Cards tab and among the events set aside.
  post([
    mk(3, 'card', 'coral:genus:Acropora'),
    mk(7, 'cmp', 'coral:genus:Montipora|coral:genus:Acropora'),
    mk(10, 'card', 'g:Naso', {s: 'fish'})
  ]);
  assert.strictEqual(s.sheets.Cards.rows.length, 4);
  assert.strictEqual(s.sheets.Events.rows.length - 1, 7);
  // cardClean_ itself (the contract S3's rewrite probes, once.gs unitIdsGate_): an id of the scheme as it is given, else ''.
  const clean = x => copy(require('vm').runInContext('cardClean_(' + JSON.stringify(x) + ')', s.ctx));
  assert.deepStrictEqual(clean({k: 'card', msg: 'coral:genus:Aa', s: 'coral'}), ['coral:genus:Aa', JSON.stringify({s: 'coral', st: 0})]);
  assert.deepStrictEqual(clean({k: 'card', msg: 'Acropora', s: 'coral'}), ['', '']);
});

test('Code.gs counts the log apart: over its cap it is dropped and the errors of the same request are kept', () => {
  const s = loadCodeGs(),
    post = (L, dev = DEV) => s.post({dev, events: L});
  let n = 0;
  const cards = k => Array.from({length: k}, () => mk(n++, 'card', 'coral:genus:U' + n));
  for (let i = 0; i < 6; i++) assert.strictEqual(post(cards(50)).ok, true);
  assert.strictEqual(s.sheets.Cards.rows.length - 1, 300);
  const r = post([...cards(5), mk(n++, 'err', 'boom')]);
  assert.strictEqual(r.ok, true, 'the request is not refused');
  assert.strictEqual(s.sheets.Cards.rows.length - 1, 300, 'the log is over its cap, dropped');
  assert.deepStrictEqual(
    s.sheets.Events.rows.slice(1).map(x => [x[2], x[3]]),
    [['err', 'boom']],
    'the error is kept'
  );
  // The errors' own caps were not used by the log: 200 more errors from the same device are all accepted.
  for (let i = 0; i < 3; i++) assert.strictEqual(post(Array.from({length: 50}, () => mk(n++, 'err', 'e' + n))).ok, true);
  assert.strictEqual(post(Array.from({length: 49}, () => mk(n++, 'err', 'e' + n))).ok, true);
  assert.strictEqual(s.sheets.Events.rows.length - 1, 200, 'the errors have 200 of their own, the first already used');
  assert.strictEqual(post(Array.from({length: 5}, () => mk(n++, 'err', 'over'))).error, 'busy', 'and no more, as before');
  // Another device has its own log cap.
  assert.strictEqual(post(cards(50), 'dev0000002').ok, true);
  assert.strictEqual(s.sheets.Cards.rows.length - 1, 350);
});

test('readEvents cards: 1 serves the Cards tab to an admin, newest first; the Events read is as before', () => {
  const s = loadCodeGs();
  s.post({
    dev: DEV,
    events: [
      mk(1, 'card', 'coral:genus:Acropora', {st: 1}),
      mk(2, 'cmp', 'coral:genus:Montipora|coral:genus:Porites'),
      mk(3, 'err', 'boom')
    ]
  });
  assert.strictEqual(s.post({readEvents: 1, cards: 1}).error, 'token');
  const C = s.post({readEvents: 1, cards: 1, token: TOK}).rows;
  assert.deepStrictEqual(
    C.map(r => [r[0], r[2], r[3], r[4]]),
    [
      ['e0002', DEV, 'cmp', 'coral:genus:Montipora|coral:genus:Porites'],
      ['e0001', DEV, 'card', 'coral:genus:Acropora']
    ]
  );
  assert.strictEqual(C[0][1], Date.parse(at(2)));
  assert.deepStrictEqual(
    s.post({readEvents: 1, token: TOK}).rows.map(r => r[0]),
    ['e0003']
  );
  assert.deepStrictEqual(s.post({readEvents: 1, cards: 1, token: TOK}).ok, true);
});

test('readAnswers with devs: 1 ends each row with its Device (index 25, 24 null); without it the rows are as before', () => {
  const s = loadCodeGs(),
    ans = (id, extra = {}) => ({
      id,
      t: at(Number(id.slice(1))),
      g: 'coral:genus:Acropora',
      a: 'coral:genus:Acropora',
      ok: 1,
      m: 'quiz',
      ph: 'p-1',
      ch: 'coral:genus:Acropora coral:genus:Montipora',
      e: 0.5,
      ...extra
    });
  s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, answers: [ans('a1'), ans('a2')], dev: DEV});
  s.post({anon: 'abcdefghij', anonAnswers: [ans('a3')], dev: 'p0p0p0p0p0'});
  s.post({name: 'Ben', pin: '1234', data: {}, summary: {}, answers: [ans('a4')]}); // an app that sends no device
  const plain = s.post({readAnswers: 1, token: TOK}).rows,
    withDev = s.post({readAnswers: 1, token: TOK, devs: 1}).rows;
  assert.ok(plain.every(r => r.length === 24));
  assert.deepStrictEqual(
    withDev.map(r => r.slice(0, 24)),
    plain,
    'the same rows to index 23'
  );
  assert.deepStrictEqual(
    withDev.map(r => [r.length, r[24], r[25]]),
    [
      [26, null, DEV],
      [26, null, DEV],
      [26, null, 'p0p0p0p0p0'],
      [26, null, '']
    ]
  );
  // The lean read carries the column too, and unpacks to the same rows.
  const C = require('../core.js'),
    lean = s.post({readAnswers: 1, token: TOK, devs: 1, lean: 1});
  assert.deepStrictEqual(copy(C.rowsUnpack(lean.lean)), copy(withDev));
  // The Cards tab's Device is that key: a view joins what a device was shown to what it answered.
  s.post({dev: DEV, events: [mk(1, 'card', 'coral:genus:Acropora')]});
  const dev = s.post({readEvents: 1, cards: 1, token: TOK}).rows[0][2];
  assert.deepStrictEqual(withDev.filter(r => r[25] === dev).length, 2);
});

test("the wiring: a card is logged when shown, a comparison when it opens, and the Lab's cards page logs nothing", () => {
  const quiz = read('quiz.js'),
    learn = read('learn.js'),
    i = quiz.indexOf('function introShow('),
    card = quiz.slice(i, quiz.indexOf('const next = ', i));
  assert.match(
    card,
    /introAdd\(\[n\], start, kind\);[\s\S]*?ev\('card', \{msg: n, s: SUBJ\.id, st: start \? 1 : 0\}\);[\s\S]*?introCard\(n, /
  );
  const introCard = quiz.slice(quiz.indexOf('function introCard('), quiz.indexOf('function introStart('));
  assert.ok(!/\bev\(/.test(introCard), 'introCard only builds the card: the Lab shows one with nothing recorded');
  const cmp = learn.slice(learn.indexOf('function viewCompare('), learn.indexOf('const col = ', learn.indexOf('function viewCompare(')));
  assert.match(
    cmp,
    /if \(!A \|\| !B\) return viewLookalikes\(\);[\s\S]*?ev\('cmp', \{msg: a < b \? `\$\{a\}\|\$\{b\}` : `\$\{b\}\|\$\{a\}`, s: SUBJ\.id\}\);/
  );
  assert.strictEqual((quiz.match(/ev\('card'/g) || []).length, 1);
  assert.strictEqual((learn.match(/ev\('cmp'/g) || []).length, 1);
});

// Rule D7: the Cards tab follows the answers by device, as the Pages tab follows them by player.
const DEV2 = 'p0p0p0p0p0',
  ans = id => ({
    id,
    t: at(Number(id.slice(1))),
    g: 'coral:genus:Acropora',
    a: 'coral:genus:Acropora',
    ok: 1,
    m: 'quiz',
    ph: 'p-1',
    ch: 'coral:genus:Acropora coral:genus:Montipora',
    e: 0.5
  });
const save = (s, name, L, dev) => s.post({name, pin: '1234', data: {}, summary: {}, answers: L, dev});
const cardsOf = s => s.post({readEvents: 1, cards: 1, token: TOK}).rows.map(r => [r[2], r[4]]);
// Ana plays on DEV, Ben on DEV2; each device logged a card and a comparison.
const twoPlayers = () => {
  const s = loadCodeGs();
  save(s, 'Ana', [ans('a1'), ans('a2')], DEV);
  save(s, 'Ben', [ans('a3')], DEV2);
  s.post({dev: DEV, events: [mk(1, 'card', 'coral:genus:Acropora'), mk(2, 'cmp', 'coral:genus:Montipora|coral:genus:Porites')]});
  s.post({dev: DEV2, events: [mk(3, 'card', 'coral:genus:Porites')]});
  return s;
};

test('a deleted account leaves nothing in the Cards tab: deleted with its answers, or with them kept', () => {
  for (const answers of [true, false]) {
    const s = twoPlayers();
    assert.strictEqual(cardsOf(s).length, 3);
    assert.ok(s.post({userDelete: 'Ana', ...(answers ? {answers: true} : {}), token: TOK}).ok);
    assert.deepStrictEqual(cardsOf(s), [[DEV2, 'coral:genus:Porites']], `answers ${answers}: only Ben's row is read`);
    assert.ok(!JSON.stringify(s.sheets.Cards.rows).includes(DEV), `answers ${answers}: its device is in no row of the tab`);
    assert.deepStrictEqual(
      s.sheets.Cards.rows.slice(1).map(r => r[9]),
      ['e0003']
    );
  }
});

test("a device that another player's answers still come from keeps its rows, and the self-delete cleans them too", () => {
  const s = twoPlayers();
  assert.ok(s.post({anon: 'abcdefghij', anonAnswers: [ans('a4')], dev: DEV}).log); // an anonymous player on Ana's device
  assert.ok(s.post({userDelete: 'Ana', answers: true, token: TOK}).ok);
  assert.strictEqual(cardsOf(s).length, 3, 'the rows follow the answers that remain on the device');
  const t = twoPlayers();
  assert.ok(t.post({selfDelete: 1, dname: 'Ben', dpin: '1234'}).ok);
  assert.deepStrictEqual(
    cardsOf(t).map(r => r[0]),
    [DEV, DEV]
  );
});

// A card or comparison whose message is spelt as before the scheme is set aside in Events (REE-256 S2), with its device: it
// follows its device's Cards rows (rule D7), so the same cleanups and the same shared-device checks.
const asideOf = s =>
  s
    .post({readEvents: 1, token: TOK})
    .rows.filter(r => r[3] === 'aside')
    .map(r => [r[2], r[4]]);
const withAside = () => {
  const s = twoPlayers();
  s.post({dev: DEV, events: [mk(4, 'card', 'Acropora'), mk(5, 'cmp', 'Montipora|Porites')]});
  s.post({dev: DEV2, events: [mk(6, 'card', 'Porites')]});
  assert.deepStrictEqual(
    asideOf(s)
      .map(r => r[0])
      .sort(),
    [DEV, DEV, DEV2].sort(),
    'the three old-spelling events are set aside'
  );
  return s;
};

test("a deleted account's device takes its set-aside card events with it, whether deleted by the admin or by the player", () => {
  for (const how of ['admin, answers deleted', 'admin, answers kept', 'self-delete']) {
    const s = withAside();
    if (how === 'self-delete') assert.ok(s.post({selfDelete: 1, dname: 'Ana', dpin: '1234'}).ok);
    else assert.ok(s.post({userDelete: 'Ana', ...(how === 'admin, answers deleted' ? {answers: true} : {}), token: TOK}).ok);
    assert.deepStrictEqual(asideOf(s), [[DEV2, 'Porites']], `${how}: only Ben's device keeps its set-aside event`);
    assert.ok(!JSON.stringify(s.sheets.Events.rows).includes('Acropora'), `${how}: nothing of what Ana's device sent is left`);
  }
});

test("a device that another player's answers still come from keeps its set-aside card events", () => {
  const s = withAside();
  assert.ok(s.post({anon: 'abcdefghij', anonAnswers: [ans('a4')], dev: DEV}).log); // an anonymous player on Ana's device
  assert.ok(s.post({userDelete: 'Ana', answers: true, token: TOK}).ok);
  assert.strictEqual(asideOf(s).length, 3, 'the events follow the answers that remain on the device');
});

test("an archived record's set-aside card events are left out of the Events read, kept in the tab", () => {
  const s = withAside();
  assert.ok(s.post({userArchive: {from: 'Ana', into: 'Ana-old'}, token: TOK}).ok);
  assert.deepStrictEqual(asideOf(s), [[DEV2, 'Porites']]);
  assert.strictEqual(s.sheets.Events.rows.filter(r => r[2] === 'aside').length, 3, 'nothing deleted');
});

test("anonDelete cleans the Cards rows of the anonymous device it deletes, never a named player's", () => {
  const s = twoPlayers();
  s.post({anon: 'abcdefghij', anonAnswers: [ans('a5')], dev: 'q1q1q1q1q1'});
  s.post({dev: 'q1q1q1q1q1', events: [mk(9, 'card', 'coral:genus:Goniopora')]});
  const id = require('vm').runInContext("aid_('~anon abcdefghij')", s.ctx);
  assert.strictEqual(cardsOf(s).length, 4);
  assert.ok(s.post({anonDelete: [id], token: TOK}).ok);
  assert.deepStrictEqual(
    cardsOf(s)
      .map(r => r[1])
      .sort(),
    ['coral:genus:Acropora', 'coral:genus:Montipora|coral:genus:Porites', 'coral:genus:Porites']
  );
});

test("an archived record's device is left out of the Cards read; the rows stay for its owner's Journey, never for a live device", () => {
  const s = twoPlayers();
  assert.ok(s.post({userArchive: {from: 'Ana', into: 'Ana-old'}, token: TOK}).ok);
  assert.deepStrictEqual(cardsOf(s), [[DEV2, 'coral:genus:Porites']], 'the archive is out of the normal read');
  assert.strictEqual(s.sheets.Cards.rows.length - 1, 3, 'nothing deleted');
  // A new Ana on the same device makes it a live device again.
  save(s, 'Ana', [ans('b1')], DEV);
  assert.strictEqual(cardsOf(s).length, 3);
});

test('signing out or deleting the account on a device drops the log still queued, never sent under the next player', () => {
  const A = page(loadCodeGs(withData()), {v: GATE});
  A.ctx.ev('card', {msg: 'coral:genus:Acropora', s: 'coral', st: 1});
  A.ctx.ev('cmp', {msg: 'coral:genus:Acropora|coral:genus:Porites', s: 'coral'});
  A.ctx.ev('err', {msg: 'boom', src: 'quiz.js:1:1'});
  A.ctx.signOutClear(true);
  assert.deepStrictEqual(
    evq(A).map(e => e.k),
    ['err']
  );
});
