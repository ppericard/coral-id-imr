require('./slot.js').testGuard();
// The gate (REE-256 S2; docs/reviews/2026-12-11-id-scheme-plan.md §3; Pierre, 2026-12-11 21:55 Manila: the new ids
// everywhere, no conversion left). The sync script (Code.gs events.gs UPDATE_, idfOld_, idOld_, idAnswerOld_, gateNo_;
// requests.gs doGet_, loadPost_, doPost_; anon.gs anon_; live.gs lv_, lvOld_; reports.gs logReports_; events.gs events_,
// cardClean_) refuses a request from an app shell that still holds the ids of before the scheme with {ok: false, error:
// 'update'} only, before anything is counted, logged or written, and writes every new row in subject:rank:Key. Reports and
// card events are taken item by item: a cell or an event it cannot place is set aside in the Events tab, never the batch
// refused. On the in-memory sheet (tests/gas.js), made-up names only (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  vm = require('vm');
const C = require('../core.js');
const {loadCodeGs, confirmed} = require('./gas.js');

const TOK = 'ghp_write000000000000000000',
  AV = '1520-0a1b2c3d4e', // an app build's version (sync.js appVer), as the count reads it (tests/idformcount.test.js)
  SW = C.idSwitchedList(),
  FULL = SW.join(','),
  PART = SW.slice(0, -1).join(','),
  DEV = 'devgate001';
const copy = o => JSON.parse(JSON.stringify(o)),
  run = (s, js) => copy(vm.runInContext(js, s.ctx)),
  T = i => new Date(Date.UTC(2026, 11, 12, 1, 0, 0) + 1000 * i).toISOString();
// A tab's rows under its header, as written.
const rows = (s, tab) => (s.sheets[tab] ? copy(s.sheets[tab].rows.slice(1).filter(r => r && r.some(c => c !== '' && c != null))) : []);
// What a refused request may have changed: the answer log, the accounts, their copies, the reports and the cards.
const stored = s => JSON.stringify(['Answers', 'RAs', 'Progress data', 'Reports', 'Cards', 'Pages'].map(t => rows(s, t)));
const refused = r => assert.deepStrictEqual(Object.keys(r).sort(), ['error', 'ok', 'v'].sort()) || assert.strictEqual(r.error, 'update');
// Today's app: its units in the scheme (core.js), its version, its idform.
const ans = (id, o = {}) => ({
  id,
  t: T(0),
  g: 'coral:genus:Acropora',
  a: 'coral:genus:Porites',
  ok: 0,
  m: 'quiz',
  ph: 'acropora-1',
  ch: 'coral:genus:Acropora coral:genus:Porites coral:genus:Montipora coral:genus:Pocillopora',
  s: 'coral',
  ...o
});
const prog = u => ({'reefid-sync-coral-progress': JSON.stringify({[u]: {ok: 1, ko: 0}})});
const save = (s, o = {}) =>
  copy(
    s.post({
      name: 'P1 Gate',
      pin: '1234',
      data: prog('coral:genus:Acropora'),
      summary: {},
      answers: [],
      av: AV,
      idform: FULL,
      dev: DEV,
      ...o
    })
  );
const gates = s => rows(s, 'Events').filter(r => r[2] === 'gate');

test('the idform check: every kind that carries it refuses an old shell with update only, and stores nothing', () => {
  const s = loadCodeGs();
  assert.strictEqual(save(s).ok, true, "today's app saves");
  const kinds = {
    stats: f => s.get({stats: '1', av: AV, dev: DEV, idform: f}),
    'a subject’s stats': f => s.get({stats: '1', s: 'fish', av: AV, idform: f}),
    stm: f => s.get({stm: '1', av: AV, idform: f}),
    'load GET': f => s.get({name: 'P1 Gate', pin: '1234', av: AV, idform: f}),
    'load POST': f => s.post({ld: 1, gname: 'P1 Gate', gpin: '1234', av: AV, idform: f}),
    save: f => save(s, {idform: f, answers: [ans('g1')]}),
    anon: f => s.post({anon: 'devanon001', anonAnswers: [ans('g2')], av: AV, dev: DEV, idform: f}),
    'live start': f => s.post({lv: 'start', lname: 'P1 Gate', lpin: '1234', s: 'fish', t: 'Group 1', n: 3, lim: 20, av: AV, idform: f})
  };
  const before = stored(s);
  Object.entries(kinds).forEach(([k, send]) => {
    refused(copy(send(undefined)), k + ': no idform');
    refused(copy(send(PART)), k + ': a partial idform (a shell from between two switches)');
    refused(copy(send(SW.slice(1))), k + ': the first subject missing, as a list');
  });
  assert.strictEqual(stored(s), before, 'nothing logged, written or made');
  // The full form passes the check (each then answers as it did: a stats reply, a load, a save, a live start's role check).
  Object.entries(kinds).forEach(([k, send]) => assert.notStrictEqual(copy(send(FULL)).error, 'update', k + ': the full idform'));
  // One Events line per sender and reason in 6 hours, never a name.
  const G = gates(s);
  assert.ok(G.length >= 1 && G.every(r => r[2] === 'gate' && /^refused, update: /.test(r[3])));
  assert.ok(!JSON.stringify(G).includes('P1 Gate'));
  assert.strictEqual(G.filter(r => r[1] === DEV && /: photo stats \(idform\)/.test(r[3])).length, 1, 'once a device');
});

test('outside the idform check: the admin, the monitors and the tools, a request with no app build, reports and events', () => {
  const s = loadCodeGs();
  ['admin', 'health', 'brief', 'learnsim', ''].forEach(av => {
    assert.notStrictEqual(copy(s.get({stats: '1', av, idform: PART})).error, 'update', av);
    assert.notStrictEqual(copy(s.get({stm: '1', av})).error, 'update', av);
  });
  assert.notStrictEqual(copy(s.get({stats: '1'})).error, 'update');
  // The admin's token requests never meet the gate (until REE-256 R4 moves the admin to the scheme).
  assert.strictEqual(copy(s.post({readReports: 1, token: TOK})).ok, true);
  assert.strictEqual(copy(s.post({readAnswers: 1, token: TOK})).ok, true);
  assert.strictEqual(copy(s.post({readEvents: 1, cards: 1, token: TOK})).ok, true);
  // Reports and events carry no idform and are never refused for it, whatever their av.
  assert.strictEqual(
    copy(s.post({reports: [{id: 'rq1', t: T(1), why: 'idea', m: 'page', w: 'about', note: 'x'}], rname: '', rpin: ''})).rep,
    true
  );
  assert.strictEqual(copy(s.post({dev: DEV, events: [{id: 'eq1', t: T(1), k: 'err', msg: 'boom', av: AV}]})).ev, true);
});

test('the grammar on a save: an answer, the saved copy or the summary spelt as before the scheme refuses it whole', () => {
  const s = loadCodeGs(),
    before = stored(s);
  // Each place a unit sits in an answer (core.js idEntry, renameLogEntry), and an app shell too old to send its build.
  const OLD = {
    'a coral genus name': ans('o1', {g: 'Acropora'}),
    answered: ans('o2', {a: 'Porites'}),
    choices: ans('o3', {ch: 'Acropora Porites Montipora Pocillopora'}),
    "a duel's mode": ans('o4', {m: 'quiz-duel|Acropora|Porites'}),
    'what was offered': ans('o5', {of: [['c', 'Acropora', 'name']]}),
    'a fish entry': ans('o6', {s: 'fish', g: 't01', a: 't01', ch: ''}),
    'a fish family': ans('o7', {s: 'fish', g: 'f:Wrasses', a: 'f:Wrasses', ch: ''}),
    'a sea slug genus': ans('o8', {s: 'seaslug', g: 'g:Chromodoris', a: 'g:Chromodoris', ch: ''}),
    'no subject (an old app: the corals)': (({s, ...a}) => a)(ans('o9', {g: 'Acropora', a: 'Acropora', ch: ''}))
  };
  Object.entries(OLD).forEach(([k, a]) => refused(save(s, {answers: [ans('ok1'), a]}), k));
  refused(save(s, {data: prog('Acropora')}), 'the saved copy');
  refused(save(s, {data: {'reefid-sync-fish-progress': JSON.stringify({'f:Wrasses': {ok: 1, ko: 0}})}}), "the fish's saved copy");
  refused(save(s, {summary: {review: ['Acropora']}}), "the summary's review");
  refused(save(s, {summary: {genera: {Acropora: 'ok'}}}), "the summary's genera");
  assert.strictEqual(stored(s), before, 'nothing logged, no account made, no copy written');
  assert.deepStrictEqual(
    [...new Set(gates(s).map(r => r[3].replace(/^refused, update: save \((.*)\)$/, '$1')))].sort(),
    ['answers', 'saved copy', 'summary'],
    'each reason logged once a device'
  );
  // Today's app: logged and saved as sent, its units in the scheme.
  const L = [
    ans('n1'),
    ans('n2', {
      s: 'fish',
      g: 'fish:family:Wrasses',
      a: 'fish:family:Damselfishes',
      ch: '',
      m: 'quiz-duel|fish:family:Damselfishes|fish:family:Wrasses'
    })
  ];
  const r = save(s, {answers: L, summary: {review: ['coral:genus:Acropora']}});
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.log, true);
  const A = rows(s, 'Answers');
  assert.deepStrictEqual(
    A.map(x => [x[7], x[2], x[3], x[5]]),
    [
      ['n1', 'coral:genus:Acropora', 'coral:genus:Porites', 'quiz'],
      ['n2', 'fish:family:Wrasses', 'fish:family:Damselfishes', 'quiz-duel|fish:family:Damselfishes|fish:family:Wrasses']
    ]
  );
  assert.ok(
    A.every(x => C.idParts(x[2]) && C.idParts(x[3])),
    'every unit cell in the scheme'
  );
  assert.deepStrictEqual(copy(s.get({name: 'P1 Gate', pin: '1234', av: AV, idform: FULL})).data, prog('coral:genus:Acropora'));
});

test('a caller that is no app build (a tool, a test, a shell too old to send one) is not refused; what it writes is in the scheme', () => {
  const s = loadCodeGs(),
    r = copy(
      s.post({
        name: 'P3 Tool',
        pin: '1234',
        data: prog('Acropora'),
        summary: {},
        answers: [ans('t1', {g: 'Acropora', a: 'Porites', ch: ''})]
      })
    );
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(
    rows(s, 'Answers').map(x => [x[2], x[3]]),
    [['coral:genus:Acropora', 'coral:genus:Porites']],
    'brought to the scheme on receipt until the sheet reads one spelling (REE-256 S4)'
  );
  assert.deepStrictEqual(copy(s.get({name: 'P3 Tool', pin: '1234', av: AV, idform: FULL})).data, prog('coral:genus:Acropora'));
  assert.deepStrictEqual(gates(s), []);
});

test('the grammar on an anonymous send: one answer spelt as before the scheme refuses the send whole', () => {
  const s = loadCodeGs(),
    send = (L, o = {}) => copy(s.post({anon: 'devanon001', anonAnswers: L, av: AV, dev: DEV, idform: FULL, ...o}));
  refused(send([ans('a1'), ans('a2', {g: 'Acropora'})]));
  refused(send([ans('a3', {s: 'fish', g: 't01', a: 't01', ch: ''})]));
  assert.deepStrictEqual(rows(s, 'Answers'), []);
  const r = send([ans('a1'), ans('a5')]);
  assert.strictEqual(r.log, true);
  assert.deepStrictEqual(
    rows(s, 'Answers').map(x => [x[0], x[7], x[2]]),
    [
      ['~anon devanon001', 'a1', 'coral:genus:Acropora'],
      ['~anon devanon001', 'a5', 'coral:genus:Acropora']
    ]
  );
});

// A report as sync.js reportDialog queues it (rn, rs, ra left on the device: sync.js repBatch).
const rep = (id, o) => ({id, t: T(2), why: 'wrong', g: '', a: '', ph: '', m: 'quiz', w: '', fix: '', note: 'made-up', ...o});
test('reports: each cell placed or set aside, the batch never refused, nothing respelt, the suggestion kept as typed', () => {
  const s = loadCodeGs(),
    B = [
      rep('rn1', {g: 'coral:genus:Acropora', a: 'coral:genus:Porites', w: 'coral/practice/quiz', fix: 'Acropora'}),
      // a species' sheet, as today's app sends it: the species' Key alone (learn.js sheetRep), until REE-256 A2
      rep('rn2', {why: 'info', g: 's091', m: 'sheet', w: 'fish/learn/species/s091'}),
      rep('rn3', {why: 'idea', m: 'page', w: 'about'}),
      // a queue an old shell left, which its move could not respell (an address with no subject), or an old shell's own
      rep('ro1', {g: 'Acropora', a: 'Montipora', w: 'practice/quiz', fix: 'Porites'}),
      rep('ro2', {g: 'f:Damselfishes', a: 'f:Wrasses', m: 'quiz-duel|f:Damselfishes|f:Wrasses', w: 'about'}),
      rep('ro3', {g: 't01', a: 'fish:family:Wrasses', w: 'live'})
    ];
  const r = copy(s.post({reports: B, rname: '', rpin: ''}));
  assert.deepStrictEqual(r, {ok: true, rep: true, aside: 6, v: r.v}, 'confirmed (sync.js sendReports drops on rep), six cells set aside');
  const R = rows(s, 'Reports').map(x => ({id: x[11], g: x[4], a: x[5], fix: x[6], m: x[8]}));
  assert.deepStrictEqual(R, [
    {id: 'rn1', g: 'coral:genus:Acropora', a: 'coral:genus:Porites', fix: 'Acropora', m: 'quiz'},
    {id: 'rn2', g: 's091', a: '', fix: '', m: 'sheet'},
    {id: 'rn3', g: '', a: '', fix: '', m: 'page'},
    {id: 'ro1', g: '', a: '', fix: 'Porites', m: 'quiz'},
    {id: 'ro2', g: '', a: '', fix: '', m: ''},
    {id: 'ro3', g: '', a: 'fish:family:Wrasses', fix: '', m: 'quiz'}
  ]);
  // Every unit cell written is in the scheme, or the species' Key of a sheet; none in an old spelling.
  R.forEach(x => [x.g, x.a].forEach(u => assert.ok(!u || C.idParts(u) || u === 's091', u)));
  const aside = () =>
    rows(s, 'Events')
      .filter(x => x[2] === 'aside')
      .map(x => [x[9], x[3]]);
  assert.deepStrictEqual(aside(), [
    ['ro1', 'report Expected: Acropora'],
    ['ro1', 'report Answered: Montipora'],
    ['ro2', 'report Expected: f:Damselfishes'],
    ['ro2', 'report Answered: f:Wrasses'],
    ['ro2', 'report Mode: quiz-duel|f:Damselfishes|f:Wrasses'],
    ['ro3', 'report Expected: t01']
  ]);
  // The same batch again (a lost reply): nothing twice.
  assert.strictEqual(copy(s.post({reports: B, rname: '', rpin: ''})).rep, true);
  assert.strictEqual(rows(s, 'Reports').length, 6);
  assert.strictEqual(aside().length, 6);
});

const ev = (n, k, msg, o = {}) => ({id: 'ev' + n, t: T(n), k, msg, s: 'coral', av: AV, ...o});
test('card events: a unit of the scheme kept as sent, one in an old spelling set aside, the batch confirmed', () => {
  const s = loadCodeGs(),
    B = [
      ev(1, 'card', 'coral:genus:Acropora', {st: 1}),
      ev(2, 'cmp', 'coral:genus:Porites|coral:genus:Acropora'),
      ev(3, 'card', 'Acropora'),
      ev(4, 'cmp', 'f:Damselfishes|t02', {s: 'fish'}),
      ev(5, 'err', 'boom', {src: 'quiz.js:1:1'}),
      ev(6, 'card', '')
    ];
  const r = copy(s.post({dev: DEV, events: B}));
  assert.deepStrictEqual(r, {ok: true, ev: true, aside: 2, v: r.v}, "never 'input', 'busy' or 'update': sync.js sendEvents drops on ev");
  assert.deepStrictEqual(
    rows(s, 'Cards').map(x => [x[9], x[2], x[3]]),
    [
      ['ev1', 'card', 'coral:genus:Acropora'],
      ['ev2', 'cmp', 'coral:genus:Acropora|coral:genus:Porites']
    ]
  );
  const E = () => rows(s, 'Events').map(x => [x[9], x[2], x[3], x[6]]);
  assert.deepStrictEqual(E(), [
    ['ev3', 'aside', 'Acropora', JSON.stringify({k: 'card', s: 'coral'})],
    ['ev4', 'aside', 'f:Damselfishes|t02', JSON.stringify({k: 'cmp', s: 'fish'})],
    ['ev5', 'err', 'boom', '']
  ]);
  copy(s.post({dev: DEV, events: B}));
  assert.strictEqual(rows(s, 'Cards').length, 2, 'sent again: nothing twice');
  assert.strictEqual(E().length, 3);
});

test("cardClean_ keeps an id of the scheme as it is given (the contract S3's rewrite probes, once.gs unitIdsGate_)", () => {
  const s = loadCodeGs();
  assert.deepStrictEqual(run(s, "cardClean_({k: 'card', msg: 'coral:genus:Aa', s: 'coral'})"), [
    'coral:genus:Aa',
    JSON.stringify({s: 'coral', st: 0})
  ]);
  assert.deepStrictEqual(run(s, "cardClean_({k: 'card', msg: 'Acropora', s: 'coral'})"), ['', '']);
  assert.deepStrictEqual(run(s, "cardClean_({k: 'cmp', msg: 'fish:family:B|fish:family:A', s: 'fish'})")[0], 'fish:family:A|fish:family:B');
});

// A trainer (P2, its group carrying the trainer's rights) and a question as live.js liveBuild sends it.
const Q = (ids, k = 1) => ({
  ph: [{f: 'acropora-1', u: 'img/acropora-1-m.webp', v: 'wide'}],
  ch: ids.map(id => [id, id.split(':').pop()]),
  k
});
test('the live game: a question whose choices are no units of the scheme is refused with update; one in the scheme is kept as sent', () => {
  const s = loadCodeGs();
  s.post({name: 'P2 Trainer', pin: '1234', data: {}, summary: {}, answers: []});
  const rights = run(s, 'ROLES.DEF.trainer.rights').map(r => r + '@instance:imr'),
    g = confirmed(s, {groupMake: {n: 'trainer', rights}, token: TOK}).group.id;
  assert.strictEqual(s.post({userGroup: 'P2 Trainer', group: g, on: true, token: TOK}).ok, true);
  const lv = (step, o) => copy(s.post({lv: step, idform: FULL, ...o})),
    {code, tk} = lv('start', {lname: 'P2 Trainer', lpin: '1234', s: 'coral', t: 'Group 1', n: 3, lim: 20}),
    host = o => lv('host', {code, tk, ...o}),
    st = lv('join', {code, nick: 'Mia'});
  const OLD = ['Montipora', 'Acropora', 'Porites', 'Pocillopora'],
    NEW = OLD.map(n => 'coral:genus:' + n);
  assert.strictEqual(host({act: 'q', q: Q(OLD)}).error, 'update', "an old trainer's page: never 'input'");
  assert.strictEqual(host({act: 'q', q: Q([NEW[0], 'Acropora', NEW[2], NEW[3]])}).error, 'update');
  assert.strictEqual(host({}).ph, 'lobby', 'nothing opened');
  const h = host({act: 'q', q: Q(NEW)});
  assert.strictEqual(h.qi, 0);
  assert.deepStrictEqual(
    h.q.ch.map(c => c[0]),
    NEW
  );
  assert.deepStrictEqual(
    lv('poll', {code, pid: st.pid, pk: st.pk}).q.ch.map(c => c[0]),
    NEW,
    "the student's page gets the units as sent"
  );
  assert.deepStrictEqual(run(s, 'lvSession_(' + JSON.stringify(code) + ').q.ch.map(c => c[0])'), NEW, 'kept in the scheme for the game');
  assert.ok(gates(s).some(r => /live host \(question\)/.test(r[3])));
});
