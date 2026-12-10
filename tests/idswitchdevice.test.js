require('./slot.js').testGuard();
// The device's side of the sea slugs' switch (REE-256 step 6a, docs/reviews/2026-11-23-one-id-scheme.md §2.9 and §4 A10;
// Pierre, 2026-12-01 13:48: the ids stored on the device move ONCE, then the old form is never read again): a device state
// saved by the app from before the switch, with old ids in every store, is moved at the first start of the app that knows
// it, loses nothing (the device-only facts, the queues' answers, the baselines), leaves the corals' and the fish's stores
// byte for byte, is marked done only once every store is read back moved, and is never moved again. The engine's move
// (core.js idsMove, unitJobs, moveJobs) on a stubbed storage, started as the app starts it (app.js unitsRenamed for every
// subject, then sync.js storesIn: the two wrappers are checked against their source below). Made-up data only (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');

const ROOT = path.join(__dirname, '..'),
  app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'),
  sync = fs.readFileSync(path.join(ROOT, 'sync.js'), 'utf8');
const up = id => C.idUp(id, 'seaslug');
const mapIds = (v, f) => C.idsRead(v, f);
const KEYS = {
  log0: 'reefid-log0',
  anonq: 'reefid-anon-queue',
  acked: 'reefid-acked',
  anonBase: 'reefid-anon-base',
  account: 'reefid-account'
};

// A device: its localStorage (a key in fails may refuse a write, as a full storage does) under the app's store.
function device(ls, fails = []) {
  const m = new Map(Object.entries(ls).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])),
    refuse = new Set(fails);
  const localStorage = {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => {
      if (refuse.has(k)) throw new Error('quota');
      m.set(k, String(v));
    },
    removeItem: k => m.delete(k)
  };
  const store = {
    get(k, d) {
      const v = localStorage.getItem(k);
      try {
        return v === null ? d : JSON.parse(v);
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {}
    }
  };
  // app.js unitsRenamed, then sync.js storesIn
  const start = () => {
    C.SUBJECTS.forEach(S => {
      const moving = !!(S.renamed && S.renamed.scheme) && !C.idsMoved(store, S);
      ['progress', 'intro'].forEach(k => {
        const key = C.subjKey(S.id, k),
          o = store.get(key, null),
          r = C.renameUnits(S, o, moving);
        if (r !== o) store.set(key, r);
      });
      if (moving) C.moveJobs(store, C.unitJobs(S), true);
    });
    C.idsMove(store, KEYS);
  };
  const get = k => (m.has(k) ? JSON.parse(m.get(k)) : null);
  return {
    store,
    m,
    get,
    raw: k => m.get(k),
    refuse,
    start,
    moved: S => C.idsMoved(store, S),
    account: () => store.get('reefid-account', null),
    localStorage
  };
}

test('the app and the sync call the engine as this test does', () => {
  assert.match(app, /const moving = !!\(S\.renamed && S\.renamed\.scheme\) && !idsMoved\(store, S\);/);
  assert.match(app, /renameUnits\(S, o, moving\)/);
  assert.match(app, /if \(moving\) moveJobs\(store, unitJobs\(S\), true\);/);
  assert.match(app, /SUBJECTS\.forEach\(unitsRenamed\);/);
  assert.match(sync, /idsMove\(store, \{log0: LOG0, anonq: ANONQ, acked: ACKED\.KEY, anonBase: ANONB, account: 'reefid-account'\}\);/);
  assert.match(sync, /^storesIn\(\);$/m);
  assert.deepStrictEqual(
    [KEYS.log0, KEYS.anonq, KEYS.acked, KEYS.anonBase],
    [/LOG0 = '([^']+)'/, /ANONQ = '([^']+)'/, /ACKED = \{KEY: '([^']+)'/, /ANONB = '([^']+)'/].map(re => re.exec(sync)[1]),
    'the stores the sync names'
  );
});

// The state an app from before the switch saved: every store of the sea slugs in the old ids, the corals' and the fish's beside.
const G = ['g:Chromodoris', 'g:Hypselodoris', 'g:Nembrotha'],
  SCI = 'sci:s119434';
const rec = (ok, ko, extra) => ({ok, ko, h: '1101', ...extra});
const progress = {
  [G[0]]: rec(5, 1, {conf: {[G[1]]: 2}, off: {[G[2]]: 3}, dd: 4, dl: 1700000000000, ro: 1, cor: 2, ex: {k: 3}}),
  [G[1]]: rec(2, 2, {fc: {[G[0]]: 1}, fo: {[G[0]]: 2}}),
  [SCI]: rec(1, 0),
  '~level': {ok: 8, ko: 3, th: 0.2, tyk: {g: 4}},
  _sbasics: 1
};
const entry = (id, g, a, extra) => ({
  id,
  t: '2026-11-03T06:00:00.000Z',
  s: 'seaslug',
  rk: 'genus',
  g,
  a,
  ok: g === a ? 1 : 0,
  m: 'quiz|c',
  ph: 'seaslug-1',
  ch: [g, a, G[2]].join(' '),
  ...extra
});
const fishEntry = id => ({
  id,
  t: '2026-11-03T06:00:00.000Z',
  s: 'fish',
  rk: 'family',
  g: 'fish:family:Damselfishes',
  a: 'fish:family:Wrasses',
  ok: 0,
  m: 'quiz|c',
  ch: 'fish:family:Damselfishes fish:family:Wrasses'
});
const log = [
  entry('a1', G[0], G[1]),
  entry('a2', G[1], G[1], {
    m: 'quiz-duel|' + G[1] + '|' + G[2],
    of: [
      ['t', G[1], 'x'],
      ['c', G[2], 's']
    ]
  }),
  fishEntry('f1'),
  // (a coral answer: the corals' switch, step 6c, has moved this device's coral stores already, so it is in the scheme)
  {
    id: 'c1',
    t: '2026-11-03T06:00:00.000Z',
    g: 'coral:genus:Acropora',
    a: 'coral:genus:Montipora',
    ok: 0,
    m: 'quiz',
    ph: 'ac-1',
    ch: 'coral:genus:Acropora coral:genus:Montipora'
  }
];
const copyText = JSON.stringify(progress);
// The questions kept unanswered (quiz.js PEND: pendRec's record under the game's key), one of each kind the app keeps: a
// Which, a Find the X (fd: each tile's unit and photo), an Again and a Look-alike (pr: the pair), a duel with no pair and a
// pair's duel (its key holds the pair: quiz-duel|a|b), the custom quiz's.
const PH = [['seaslug-1', 'wide']];
const PENDING = {
  quiz: {t: G[0], c: G, k: 1, kind: 'which', sh: PH},
  'quiz-find': {t: G[0], c: G, k: 0, kind: 'find', sh: PH, fd: G.map((g, i) => [g, [`seaslug-${i + 1}`, 'wide']])},
  'quiz-again': {t: G[1], c: [G[1], G[0]], k: 0, kind: 'again', pr: [G[1], G[0]], sh: PH},
  'quiz-look': {t: G[2], c: [G[2], G[0]], k: 0, kind: 'look', pr: [G[2], G[0]], sh: PH},
  'quiz-duel': {t: G[0], c: [G[0], G[1]], k: 0, kind: 'duel', sh: PH},
  ['quiz-duel|' + G[1] + '|' + G[2]]: {t: G[1], c: [G[1], G[2]], k: 0, kind: 'duel', sh: PH},
  'quiz-custom|play': {t: G[2], c: G, k: 2, kind: 'which', sh: PH}
};
const stored = () => ({
  'reefid-sync-seaslug-progress': progress,
  'reefid-sync-seaslug-intro': {[G[0]]: [3, 1, 1000, 's', 3]},
  'reefid-sync-seaslug-custom': {g: [G[0], G[1]], t: 5},
  'reefid-seaslug-pending': PENDING,
  'reefid-log0': log,
  'reefid-anon-queue': log.slice(0, 2),
  'reefid-acked': {n: 'ana', u: 'https://x/exec', L: [[1700000000000, log[0]]], r: [[1700000000000, log[1]]], h: 0},
  'reefid-photo-stats-seaslug': {
    t: 1,
    v: 245,
    s: 'seaslug',
    photos: {'seaslug-1': [0.1, 3, 2, 4, G[0]]},
    conf: {[G[0] + '|' + G[1]]: [5, 1]},
    gd: {[G[0]]: [0.1, 3]}
  },
  'reefid-account': {
    name: 'Ana',
    pin: '1234',
    log,
    sbase: progress,
    spending: copyText,
    base: {'coral:genus:Acropora': {ok: 1, ko: 0}},
    fbase: {'fish:family:Damselfishes': {ok: 1, ko: 0}},
    sd: {
      rev: 3,
      d: {
        'reefid-sync-seaslug-progress': copyText,
        'reefid-sync-coral-progress': '{"coral:genus:Acropora":{"ok":1,"ko":0}}',
        'reefid-sync-fish-progress': '{"fish:family:Damselfishes":{"ok":1,"ko":0}}'
      }
    },
    srv: 3
  },
  'reefid-sync-coral-progress': {'coral:genus:Acropora': {ok: 4, ko: 0}, '~level': {ok: 4, ko: 0, th: 0.1}},
  'reefid-sync-fish-progress': {
    'fish:family:Damselfishes': {ok: 3, ko: 1, conf: {'fish:family:Wrasses': 1}},
    '~level': {ok: 3, ko: 1, th: 0.1}
  },
  'reefid-sync-fish-intro': {'fish:family:Damselfishes': [3, 1, 1000, 's', 3]},
  'reefid-sync-fish-custom': {g: ['fish:family:Damselfishes'], t: 2},
  'reefid-fish-pending': {quiz: {t: 'fish:family:Damselfishes', c: ['fish:family:Damselfishes', 'fish:family:Wrasses']}},
  'reefid-photo-stats': {t: 1, v: 245, photos: {}, conf: {}},
  // the fish's switch (step 6b, tests/idswitchfish.test.js) and the corals' (step 6c, tests/idswitchcoral.test.js) have moved
  // this device's fish and coral stores already: they are in the scheme above and marked, so they are among the stores the
  // sea slugs' move leaves byte for byte
  'reefid-ids-moved': ['coral', 'fish']
});
const SEA = [
  'reefid-sync-seaslug-progress',
  'reefid-sync-seaslug-intro',
  'reefid-sync-seaslug-custom',
  'reefid-seaslug-pending',
  'reefid-log0',
  'reefid-anon-queue',
  'reefid-acked',
  'reefid-photo-stats-seaslug',
  'reefid-account'
];
const OTHERS = [
  'reefid-sync-coral-progress',
  'reefid-sync-fish-progress',
  'reefid-sync-fish-intro',
  'reefid-sync-fish-custom',
  'reefid-fish-pending',
  'reefid-photo-stats'
];
const OLD = /(^|[^A-Za-z"])(g|f|sci|s):[A-Za-z]/;
const oldIds = text =>
  (m => (m ? m[0] + ' in ' + text.slice(Math.max(0, m.index - 20), m.index + 40) : ''))(OLD.exec(text.replace(/seaslug:[a-z]+:/g, '')));

test('an old device at its first start with the switch: every store of the sea slugs moved, nothing lost, the others untouched (A10)', () => {
  const before = stored(),
    d = device(before);
  const others = Object.fromEntries(OTHERS.map(k => [k, d.raw(k)]));
  d.start();
  // every sea slug store holds the scheme's ids and no other
  const acc = d.get('reefid-account');
  assert.ok(d.moved(C.subjectOf('seaslug')), 'marked done');
  assert.deepStrictEqual(
    d.get('reefid-ids-moved'),
    ['coral', 'fish', 'seaslug'],
    'the corals’ and the fish’s marks kept, the sea slugs’ added'
  );
  for (const k of SEA) {
    const t = d.raw(k);
    assert.ok(t.includes('seaslug:'), k + ' holds the scheme’s ids');
    // (a queue holds the fish's and the corals' answers too, under their own ids: its sea slug answers are checked below)
    if (!['reefid-account', 'reefid-log0', 'reefid-anon-queue', 'reefid-acked'].includes(k))
      assert.ok(!oldIds(t), k + ' holds no old id: ' + t.slice(0, 200));
  }
  assert.ok(
    !oldIds(
      JSON.stringify({
        ...acc,
        log: acc.log.filter(a => a.s === 'seaslug'), // (the fish's and the corals' answers keep their own ids)
        name: 0,
        base: 0,
        fbase: 0,
        sd: {d: {...acc.sd.d, 'reefid-sync-fish-progress': 0, 'reefid-sync-coral-progress': 0}}
      })
    ),
    'the account record: its queue, baseline, pending text and copy'
  );
  // nothing lost: the old state mapped is the new state, the device-only facts among it
  assert.deepStrictEqual(
    mapIds(d.get('reefid-sync-seaslug-progress'), id => C.idDown(id)),
    progress
  );
  const P = d.get('reefid-sync-seaslug-progress');
  assert.deepStrictEqual(
    ['dd', 'dl', 'ro', 'cor', 'ex'].map(f => P['seaslug:genus:Chromodoris'][f]),
    [4, 1700000000000, 1, 2, {k: 3}],
    'an exam passed, the days answered, the rest: kept'
  );
  assert.deepStrictEqual(P['~level'], progress['~level']);
  assert.deepStrictEqual(d.get('reefid-sync-seaslug-custom'), {g: ['seaslug:genus:Chromodoris', 'seaslug:genus:Hypselodoris'], t: 5});
  const pend = d.get('reefid-seaslug-pending').quiz;
  assert.deepStrictEqual([pend.t, pend.c, pend.k, pend.kind], ['seaslug:genus:Chromodoris', G.map(up), 1, 'which']);
  // the queues: each sea slug answer once, under the new ids, the fish's and the corals' as they were
  const q = d.get('reefid-log0');
  assert.deepStrictEqual(
    q.map(a => a.id),
    ['a1', 'a2', 'f1', 'c1']
  );
  assert.strictEqual(q[0].g, 'seaslug:genus:Chromodoris');
  assert.strictEqual(q[1].m, 'quiz-duel|seaslug:genus:Hypselodoris|seaslug:genus:Nembrotha');
  assert.deepStrictEqual(q[1].of, [
    ['t', 'seaslug:genus:Hypselodoris', 'x'],
    ['c', 'seaslug:genus:Nembrotha', 's']
  ]);
  assert.deepStrictEqual([q[2], q[3]], [log[2], log[3]]);
  assert.deepStrictEqual(acc.log, q);
  const ak = d.get('reefid-acked');
  assert.strictEqual(ak.L[0][1].g, 'seaslug:genus:Chromodoris');
  assert.deepStrictEqual([ak.n, ak.u, ak.r[0][0]], ['ana', 'https://x/exec', 1700000000000]);
  // the sign-in record: baseline, the text of a send on its way (the same progress, spelt as the sheet will say it), the copy held
  assert.deepStrictEqual(
    mapIds(acc.sbase, id => C.idDown(id)),
    progress
  );
  assert.ok(C.sameText(acc.spending, JSON.stringify(d.get('reefid-sync-seaslug-progress'))));
  assert.deepStrictEqual(acc.base, before['reefid-account'].base, 'the corals’ baseline');
  assert.deepStrictEqual(acc.fbase, before['reefid-account'].fbase, 'the fish’s baseline');
  assert.strictEqual(acc.sd.d['reefid-sync-coral-progress'], before['reefid-account'].sd.d['reefid-sync-coral-progress']);
  assert.strictEqual(acc.sd.d['reefid-sync-fish-progress'], before['reefid-account'].sd.d['reefid-sync-fish-progress']);
  assert.deepStrictEqual(Object.keys(JSON.parse(acc.sd.d['reefid-sync-seaslug-progress'])).sort(), Object.keys(P).sort());
  assert.strictEqual(acc.srv, 3);
  const st = d.get('reefid-photo-stats-seaslug');
  assert.deepStrictEqual(Object.keys(st.gd), ['seaslug:genus:Chromodoris']);
  assert.strictEqual(st.photos['seaslug-1'][4], 'seaslug:genus:Chromodoris');
  assert.deepStrictEqual(Object.keys(st.conf), ['seaslug:genus:Chromodoris|seaslug:genus:Hypselodoris']);
  // the corals' and the fish's stores: byte for byte
  for (const k of OTHERS) assert.strictEqual(d.raw(k), others[k], k);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(d.account().log)), q, 'the record in memory is the one stored');
});

test('moved once: marked in reefid-ids-moved, and an old state found later is never read (rule W3, Pierre 2026-12-01 13:48)', () => {
  const d = device(stored());
  d.start();
  const moved = d.raw('reefid-sync-seaslug-progress');
  d.start();
  assert.strictEqual(d.raw('reefid-sync-seaslug-progress'), moved, 'a second start moves nothing');
  // an old-form record that turns up afterwards (another tab, an old app’s save): left as it is, not read
  d.localStorage.setItem('reefid-sync-seaslug-progress', JSON.stringify({'g:Nembrotha': rec(1, 0)}));
  d.localStorage.setItem('reefid-log0', JSON.stringify([entry('z9', G[0], G[1])]));
  d.start();
  assert.deepStrictEqual(d.get('reefid-sync-seaslug-progress'), {'g:Nembrotha': rec(1, 0)}, 'the old form is no longer moved');
  assert.strictEqual(d.get('reefid-log0')[0].g, G[0]);
  // nothing is read in an old form from a moved device, the fish's entry table (t01 → f:Damselfishes) included: its answer is
  // an old id too (REE-256 step 6b; before the fish's switch the entry table was read at every start)
  assert.deepStrictEqual(Object.keys(C.renameUnits(C.subjectOf('fish'), {t01: rec(1, 0)}, false)), ['t01']);
  // a device with nothing stored is marked done at its first start: it has nothing to move
  const e = device({});
  e.start();
  assert.deepStrictEqual(e.get('reefid-ids-moved'), ['coral', 'fish', 'seaslug']);
});

test('a store that cannot be written leaves the move unmarked, and the next start finishes it', () => {
  const d = device(stored(), ['reefid-log0']);
  d.start();
  assert.deepStrictEqual(d.get('reefid-ids-moved'), ['coral', 'fish'], 'not marked: a store still holds an old id');
  assert.ok(!d.moved(C.subjectOf('seaslug')));
  assert.ok(!oldIds(d.raw('reefid-sync-seaslug-progress')), 'the stores that could be written are moved');
  assert.strictEqual(d.get('reefid-log0')[0].g, G[0], 'the one that could not stays as it was, nothing lost');
  d.refuse.clear(); // the storage has room again: the next start
  d.start();
  assert.deepStrictEqual(d.get('reefid-ids-moved'), ['coral', 'fish', 'seaslug']);
  assert.strictEqual(d.get('reefid-log0')[0].g, 'seaslug:genus:Chromodoris');
  // the progress moved at the first start is not moved twice (the same ids)
  assert.ok(!oldIds(d.raw('reefid-sync-seaslug-progress')));
});

test('a device with only part of the stores (signed out, no queue): the move runs on what it has', () => {
  const d = device({'reefid-sync-seaslug-progress': {[G[0]]: rec(1, 0)}, 'reefid-log0': [entry('a1', G[0], G[1])]});
  d.start();
  assert.deepStrictEqual(Object.keys(d.get('reefid-sync-seaslug-progress')), ['seaslug:genus:Chromodoris']);
  assert.strictEqual(d.get('reefid-log0')[0].a, 'seaslug:genus:Hypselodoris');
  assert.deepStrictEqual(d.get('reefid-ids-moved'), ['coral', 'fish', 'seaslug']);
  assert.strictEqual(d.get('reefid-account'), null, 'no account made');
});

test('the request names the subjects the app holds in the scheme (idform), on every request that carries units (A3)', () => {
  assert.strictEqual(C.idformParam(), '&idform=coral,fish,seaslug');
  assert.deepStrictEqual(C.idformField(), {idform: ['coral', 'fish', 'seaslug']});
  // every request the sheet answers with units names them: the load, the save, the anonymous send, the subject's statistics, the live game
  for (const m of [
    "['idform', idSwitchedList().join(',')]", // the load's pairs: its GET query or its POST body
    '...idformField(), // the subjects whose units this save',
    '...idformField(), // the subjects whose replay comes back',
    '&av=${appVer()}${idformParam()}`)'
  ])
    assert.ok(sync.includes(m), m);
  assert.ok(fs.readFileSync(path.join(ROOT, 'live.js'), 'utf8').includes('idformField()'), 'the live game');
  // a replay that reaches the app in the old ids is mapped before it is adopted
  assert.match(sync, /if \(S\.renamed && S\.renamed\.scheme\) rp = idReplay\(rp, id => unitIn\(S, id\)\);/);
  // the same map on a replay of the old ids
  const S = C.subjectOf('seaslug'),
    old = {rv: 6, n: 2, rec: {'g:A': {ok: 1, ko: 0, conf: {'g:B': 1}}, '~level': {ok: 1, ko: 0}}, ids: ['x']},
    got = C.idReplay(old, id => C.unitIn(S, id));
  assert.deepStrictEqual(got.rec, {'seaslug:genus:A': {ok: 1, ko: 0, conf: {'seaslug:genus:B': 1}}, '~level': {ok: 1, ko: 0}});
  assert.strictEqual(
    C.idReplay(got, id => C.unitIn(S, id)),
    got,
    'idempotent'
  );
});

// The class of miss a Codex review found three times in this step (PR #1714): a stored unit id the move or a reader does not
// translate (a Find the X's tiles, the page key of a pair's duel, a slot name, a route's unit). This test closes it for what
// the device keeps: the move runs over a state holding every kind of record, then EVERY string and key of every sea slug
// store is scanned, whole and in the halves of a pair (A|B), in the JSON texts inside (a queue entry's Offered, the copy's
// texts), for an id of the old form. What it finds is a place the move missed.
const old = id => /^(g|f|s|sci|c):[A-Za-z0-9]/.test(id) || C.idUp(id, 'seaslug') !== id;
function leftOver(v, path = '$', out = []) {
  const str = (s, where) => {
    if (/^\s*[[{]/.test(s))
      try {
        return leftOver(JSON.parse(s), where + '(json)', out);
      } catch (e) {}
    s.split('|').forEach(x => old(x) && out.push(where + ' = ' + x));
  };
  if (typeof v === 'string') str(v, path);
  else if (Array.isArray(v)) v.forEach((x, i) => leftOver(x, path + '[' + i + ']', out));
  else if (v && typeof v === 'object')
    Object.keys(v).forEach(k => {
      str(k, path + ' key');
      leftOver(v[k], path + '.' + k, out);
    });
  return out;
}
test('after the move no old sea slug id is left in any store (the scan of every string and key)', () => {
  const d = device(stored());
  d.start();
  const left = [];
  for (const k of SEA) {
    let v = d.get(k);
    // (a queue also holds the fish's and the corals' answers, under their own ids: only the sea slugs' are scanned)
    if (Array.isArray(v)) v = v.filter(a => a && a.s === 'seaslug');
    if (k === 'reefid-acked') v = {...v, L: v.L.filter(x => x[1].s === 'seaslug'), r: v.r.filter(x => x[1].s === 'seaslug')};
    if (k === 'reefid-account')
      v = {
        ...v,
        log: v.log.filter(a => a.s === 'seaslug'),
        base: 0,
        fbase: 0,
        name: 0,
        sd: {...v.sd, d: {...v.sd.d, 'reefid-sync-fish-progress': 0, 'reefid-sync-coral-progress': 0}}
      };
    leftOver(v, k, left);
  }
  assert.deepStrictEqual(left, [], 'old ids left after the move');
  // the scan itself finds them where there are some (a state not moved)
  const raw = device(stored());
  assert.ok(leftOver(raw.get('reefid-seaslug-pending'), 'pending').length >= 10, 'the scan sees the old ids of the kept questions');
  // every kept question is a record pendBuild accepts as to its units (quiz.js: t, c, pr and every tile's unit are known units;
  // the key of a pair's duel is the page the app opens, with the pair in the scheme)
  const P = d.get('reefid-seaslug-pending');
  assert.deepStrictEqual(Object.keys(P).sort(), [
    'quiz',
    'quiz-again',
    'quiz-custom|play',
    'quiz-duel',
    'quiz-duel|seaslug:genus:Hypselodoris|seaslug:genus:Nembrotha',
    'quiz-find',
    'quiz-look'
  ]);
  assert.deepStrictEqual(
    P['quiz-find'].fd.map(x => x[0]),
    G.map(up)
  );
  assert.deepStrictEqual(P['quiz-again'].pr, [up(G[1]), up(G[0])]);
  assert.deepStrictEqual(P['quiz-look'].pr, [up(G[2]), up(G[0])]);
  assert.deepStrictEqual(
    P['quiz-find'].fd.map(x => x[1]),
    G.map((g, i) => [`seaslug-${i + 1}`, 'wide']),
    'the photos kept'
  );
  // the fish's and the corals' kept questions are not touched
  assert.deepStrictEqual(d.get('reefid-fish-pending'), stored()['reefid-fish-pending']);
});
