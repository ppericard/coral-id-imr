require('./slot.js').testGuard();
// The device's two queues moved to the id scheme once, under their own marker (REE-256 A1;
// docs/reviews/2026-12-11-id-scheme-plan.md §4.3 "The queues' own marker"; Pierre, 2026-12-11 21:55 Manila: the new ids
// everywhere, no conversion left). The players' reports waiting to be sent (reefid-reports) and the events waiting to be
// sent (reefid-evq) were left out of the first move (core.js idsMove), which a current phone never runs again: the move
// of its own (core.js queuesMove, run at the top of idsMove) respells them whatever reefid-ids-moved says. The engine on
// a stubbed storage, then the app's own sync code (tests/syncpage.js) against the sync script on an in-memory sheet
// (tests/gas.js), with a sheet that refuses the old shell's request. Made-up data only; nothing leaves this process
// (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert');
const C = require('../core.js');
const {page, withData, loadCodeGs} = require('./syncpage.js');

const MARK = 'reefid-queues-moved',
  IDS = 'reefid-ids-moved',
  REP = 'reefid-reports',
  EVQ = 'reefid-evq',
  ALL = C.SUBJECTS.map(S => S.id);
const KEYS = {
  log0: 'reefid-log0',
  anonq: 'reefid-anon-queue',
  acked: 'reefid-acked',
  anonBase: 'reefid-anon-base',
  account: 'reefid-account'
};
const T = i => new Date(Date.UTC(2026, 10, 30, 2, 0, 0) + 1000 * i).toISOString();

// What an app from before the switches left queued: each report as sync.js reportDialog writes it (w its address), each
// event as sync.js ev writes it. Beside them, what an app of today queues (already in the scheme) and entries that hold no
// unit. Each entry with the fields that must move, as they must read after the move.
const report = (id, o) => ({id, t: T(0), why: 'wrong', g: '', a: '', ph: '', m: 'quiz', w: '', fix: '', note: 'made-up', rn: 'P1', ...o});
const REPORTS = [
  // a coral game before the corals' addresses took their prefix (#1679): the address names no subject, so the corals
  [
    report('r1', {g: 'Acropora', a: 'Montipora', ph: 'acropora-cand-1', w: 'practice/quiz', fix: 'Porites'}),
    {g: 'coral:genus:Acropora', a: 'coral:genus:Montipora'}
  ],
  // a fish duel: an old entry (t01, the Damselfishes), a family, the duel's pair in its mode
  [
    report('r2', {g: 't01', a: 'f:Wrasses', m: 'quiz-duel|f:Damselfishes|f:Wrasses', w: 'fish/practice/duels', fix: 'Wrasses'}),
    {g: 'fish:family:Damselfishes', a: 'fish:family:Wrasses', m: 'quiz-duel|fish:family:Damselfishes|fish:family:Wrasses'}
  ],
  // a sea slug sheet, a species by its scientific name in the lightbox
  [report('r3', {why: 'info', g: 'g:Chromodoris', m: 'sheet', w: 'seaslug/learn/genus/Chromodoris'}), {g: 'seaslug:genus:Chromodoris'}],
  [report('r4', {why: 'photo', g: 'sci:s119434', m: 'photo', w: 'seaslug/learn/species/sci:s119434'}), {g: 'seaslug:sciname:s119434'}],
  // feedback from a page: no unit
  [report('r5', {why: 'idea', m: 'page', w: 'about', note: 'Acropora page idea'}), {}],
  // queued by an app of today: already in the scheme; its suggestion is a name, as today's dialog writes it
  [report('r6', {g: 'coral:genus:Acropora', a: 'coral:genus:Porites', w: 'coral/practice/quiz', fix: 'Acropora'}), {}]
];
const event = (id, k, o) => ({id, t: T(1), k, pg: 'learn/genus/Acropora', av: '100-abc', ua: 'Chrome 120 mobile', ...o});
const EVENTS = [
  [event('e1', 'card', {msg: 'Acropora', s: 'coral', st: 1}), {msg: 'coral:genus:Acropora'}],
  [event('e2', 'cmp', {msg: 'f:Damselfishes|t02', s: 'fish'}), null], // t02's family is read below
  [event('e3', 'card', {msg: 'sci:s119434', s: 'seaslug', st: 0}), {msg: 'seaslug:sciname:s119434'}],
  [event('e4', 'cmp', {msg: 'Acropora|Porites', s: 'coral'}), {msg: 'coral:genus:Acropora|coral:genus:Porites'}],
  // no unit, or one already in the scheme, or no known subject: as they are
  [event('e5', 'err', {msg: 'Acropora is not defined', src: 'quiz.js:1:1'}), {}],
  [event('e6', 'photo', {f: 'acropora-cand-1'}), {}],
  [event('e7', 'card', {msg: 'fish:family:Wrasses', s: 'fish', st: 1}), {}],
  [event('e8', 'card', {msg: 'Acropora', s: 'nosuch', st: 1}), {}]
];
// e2: the pair kept smaller first in the scheme, as learn.js writes it
{
  const p = ['fish:family:Damselfishes', C.unitIn(C.subjectOf('fish'), 't02')].sort();
  EVENTS[1][1] = {msg: p.join('|')};
}
const OLD_REP = REPORTS.map(x => x[0]),
  NEW_REP = REPORTS.map(([r, d]) => ({...r, ...d})),
  OLD_EV = EVENTS.map(x => x[0]),
  NEW_EV = EVENTS.map(([e, d]) => ({...e, ...d}));

// A device's localStorage under the app's store (a key in fails refuses a write, as a full storage does).
function device(ls, fails = []) {
  const m = new Map(Object.entries(ls).map(([k, v]) => [k, JSON.stringify(v)])),
    refuse = new Set(fails);
  const store = {
    get(k, d) {
      return m.has(k) ? JSON.parse(m.get(k)) : d;
    },
    set(k, v) {
      if (!refuse.has(k)) m.set(k, JSON.stringify(v));
    }
  };
  return {store, m, get: k => store.get(k, null), bytes: () => JSON.stringify([...m.entries()].sort())};
}
const oldQueues = {[REP]: OLD_REP, [EVQ]: OLD_EV};

test('a phone whose three subjects are already moved still gets its two queues moved, and marked', () => {
  const D = device({...oldQueues, [IDS]: ALL});
  assert.deepStrictEqual(C.idsMove(D.store, KEYS), [], 'the first move has nothing left to do');
  assert.deepStrictEqual(D.get(REP), NEW_REP);
  assert.deepStrictEqual(D.get(EVQ), NEW_EV);
  assert.strictEqual(D.get(MARK), 1, 'the marker, a version number');
  assert.deepStrictEqual(D.get(IDS), ALL, "the first move's marker as it was");
});

test('a phone that never moved gets both moves, each with its own marker', () => {
  const D = device({...oldQueues});
  assert.deepStrictEqual(C.idsMove(D.store, KEYS), ALL);
  assert.deepStrictEqual(D.get(REP), NEW_REP);
  assert.deepStrictEqual(D.get(EVQ), NEW_EV);
  assert.strictEqual(D.get(MARK), 1);
});

test('a second run changes nothing, and once marked the queues are never read in the old form again', () => {
  const D = device({...oldQueues, [IDS]: ALL});
  C.idsMove(D.store, KEYS);
  const once = D.bytes();
  C.idsMove(D.store, KEYS);
  assert.strictEqual(D.bytes(), once, 'every key byte for byte');
  // An old entry put back after the mark (no app of today writes one) is left alone: the move is done.
  D.store.set(REP, OLD_REP);
  C.idsMove(D.store, KEYS);
  assert.deepStrictEqual(D.get(REP), OLD_REP);
  // A phone with nothing queued is marked at once, and nothing else is written.
  const E = device({[IDS]: ALL});
  C.idsMove(E.store, KEYS);
  assert.deepStrictEqual([...E.m.keys()].sort(), [IDS, MARK].sort());
});

test('nothing is lost: every queued item kept in its place, each field as it was but the spelling of its unit ids', () => {
  const D = device({...oldQueues, [IDS]: ALL});
  C.idsMove(D.store, KEYS);
  const S = id => C.subjectOf(id),
    // the subject each old entry was queued for: a report's address, an event's s
    subj = {
      r1: 'coral',
      r2: 'fish',
      r3: 'seaslug',
      r4: 'seaslug',
      r5: 'coral',
      r6: 'coral',
      e1: 'coral',
      e2: 'fish',
      e3: 'seaslug',
      e4: 'coral'
    };
  const check = (olds, news, fields) => {
    assert.deepStrictEqual(
      news.map(x => x.id),
      olds.map(x => x.id),
      'the same items, in the same order'
    );
    olds.forEach((o, i) => {
      const n = news[i];
      assert.deepStrictEqual(Object.keys(n), Object.keys(o), o.id + ': the same fields');
      Object.keys(o).forEach(k => {
        if (!fields.includes(k) || !subj[o.id]) return assert.deepStrictEqual(n[k], o[k], `${o.id}.${k} unchanged`);
        // a unit field: each id in it the old one's, one to one (the pair of a comparison sorted again)
        const sep = k === 'msg' || k === 'm' ? '|' : ' ',
          L = String(o[k])
            .split(sep)
            .map(x => (x ? C.unitIn(S(subj[o.id]), x) : x)),
          want = o.k === 'cmp' ? L.sort().join(sep) : L.join(sep);
        assert.strictEqual(n[k], want, `${o.id}.${k}`);
        if (n[k] !== o[k])
          assert.deepStrictEqual(
            n[k].split(sep).map(x => (x.includes(':') && C.idParts(x) ? C.idParts(x).subject : 'kept')),
            n[k].split(sep).map(x => (C.idParts(x) ? subj[o.id] : 'kept')),
            `${o.id}.${k}: in its own subject`
          );
      });
    });
  };
  check(OLD_REP, D.get(REP), ['g', 'a', 'm']);
  check(OLD_EV, D.get(EVQ), ['msg']);
  // and the suggestion stays a name: never an id
  assert.deepStrictEqual(
    D.get(REP).map(r => r.fix),
    OLD_REP.map(r => r.fix)
  );
});

test('a queue the device refuses to write leaves the marker unset: the move is tried again at the next start', () => {
  const D = device({...oldQueues, [IDS]: ALL}, [EVQ]);
  C.idsMove(D.store, KEYS);
  assert.deepStrictEqual(D.get(REP), NEW_REP, 'the other queue moved');
  assert.deepStrictEqual(D.get(EVQ), OLD_EV, 'this one still old');
  assert.strictEqual(D.get(MARK), null, 'not marked');
  const E = device(JSON.parse(JSON.stringify(Object.fromEntries([...D.m].map(([k, v]) => [k, JSON.parse(v)])))));
  C.idsMove(E.store, KEYS);
  assert.deepStrictEqual(E.get(EVQ), NEW_EV);
  assert.strictEqual(E.get(MARK), 1);
});

// The app's own start and sends (sync.js storesIn, sendReports, sendEvents) on a device an old shell left with its queues.
const later = async () => {
  for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r));
};
const lsOf = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)]));
const REFUSE = {ok: false, error: 'update'}; // the gate's refusal (plan §3): no log, no rep, no ev
// a queue as the page holds it, copied out of the page's realm
const q = (A, k) => JSON.parse(JSON.stringify(A.store.get(k, null)));
const sends = A => A.reqs.filter(r => r.kind === 'post' && r.body && (r.body.reports || r.body.events));

test('at start the app moves the queues, and a request the sheet refuses leaves both queues whole', async () => {
  const s = loadCodeGs(withData()),
    A = page(s, {ls: lsOf({...oldQueues, [IDS]: ALL}), net: (kind, b) => (b && (b.reports || b.events) ? REFUSE : undefined)});
  assert.deepStrictEqual(q(A, REP), NEW_REP, 'moved at start (sync.js storesIn)');
  assert.deepStrictEqual(q(A, EVQ), NEW_EV);
  A.sendReports();
  A.ctx.sendEvents();
  await later();
  assert.deepStrictEqual(
    JSON.parse(JSON.stringify(sends(A).map(r => r.body.reports || r.body.events))),
    [NEW_REP.map(({rn, ...r}) => r), NEW_EV],
    'both sent, in the scheme'
  );
  assert.deepStrictEqual(q(A, REP), NEW_REP, 'refused: every report kept (sync.js sendReports drops only on rep)');
  assert.deepStrictEqual(q(A, EVQ), NEW_EV, "refused: every event kept (sync.js sendEvents drops on ev, 'input' or 'busy')");
  assert.ok(!s.sheets.Reports || s.sheets.Reports.rows.length <= 1, 'nothing stored from the refused requests');
  assert.ok(!s.sheets.Cards || s.sheets.Cards.rows.length <= 1);
  // The next start, the sheet answering: each is logged once and leaves its queue.
  const ls = {};
  for (let i = 0; i < A.ctx.localStorage.length; i++) ls[A.ctx.localStorage.key(i)] = A.ctx.localStorage.getItem(A.ctx.localStorage.key(i));
  const B = page(s, {ls});
  B.sendReports();
  B.ctx.sendEvents();
  await later();
  assert.deepStrictEqual(
    s.sheets.Reports.rows.slice(1).map(r => r[11]),
    OLD_REP.map(x => x.id),
    'every report logged once'
  );
  assert.deepStrictEqual(
    s.sheets.Cards.rows
      .slice(1)
      .map(r => r[9])
      .sort(),
    ['e1', 'e2', 'e3', 'e4', 'e7'],
    'every card and comparison logged once'
  );
  // e8 names no subject, so its move kept it as written: the sheet sets it aside (Events, kind aside), never refuses its
  // batch (REE-256 S2).
  assert.deepStrictEqual(
    s.sheets.Events.rows
      .slice(1)
      .filter(r => r[2] === 'aside')
      .map(r => [r[9], r[3]]),
    [['e8', 'Acropora']]
  );
  assert.deepStrictEqual(q(B, REP), [], 'the queues are empty');
  assert.deepStrictEqual(q(B, EVQ), []);
});
