require('./slot.js').testGuard();
// The fish's switch to the id scheme (REE-256 step 6b, docs/reviews/2026-11-23-one-id-scheme.md §3 row 6b and §4), as the sea
// slugs' (tests/idswitch*.test.js, step 6a), with what is the fish's own: the entries of the first IMR course (t01...,
// SUBJECTS renamed ids and split, chained in front of the scheme's table), the surprise cards met (the wink store, keyed by
// unit), the species by two names (s: and sci:), the species' box (bx), and a device that moved its sea slugs already.
//
// Written first, as the lesson of 6a (Codex found a missed record kind three times there): the CLOSING SCAN. The move runs
// over a device state holding every kind of record the fish keeps on a device, then EVERY string and key of every fish store
// is scanned, whole and in the halves of a pair (A|B), in the JSON texts inside, for an id of the old form. What it finds is
// a place the move missed. Part 1 is the device; part 2 the content files, the curation and the sheet's copies; part 3 the
// engine's functions. Made-up players only, nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const {curationOldText} = require('./curationold.js');

const ROOT = path.join(__dirname, '..'),
  // (curation.json is respelt, REE-256 lane F4; this suite is about reading the old spelling, so it reads it back: tests/curationold.js)
  text = f => (f === 'curation.json' ? curationOldText() : fs.readFileSync(path.join(ROOT, f), 'utf8')),
  J = f => JSON.parse(text(f)),
  app = text('app.js'),
  sync = text('sync.js');
const FS = C.subjectOf('fish'),
  SS = C.subjectOf('seaslug'),
  up = id => C.idUp(id, 'fish');
const mapIds = (v, f) => C.idsRead(v, f);
const KEYS = {
  log0: 'reefid-log0',
  anonq: 'reefid-anon-queue',
  acked: 'reefid-acked',
  anonBase: 'reefid-anon-base',
  account: 'reefid-account'
};

// ---- part 1: the device ----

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
  // app.js unitsRenamed for every subject, then sync.js storesIn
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
  return {store, m, get, raw: k => m.get(k), refuse, start, moved: S => C.idsMoved(store, S), localStorage};
}

// The state an app from before the switch saved: every store of the fish in the old ids (the entries of the IMR course
// included: a phone from before the families), the corals' and the sea slugs' beside.
const FAM = ['f:Damselfishes', 'f:Wrasses', 'f:Anthias'],
  GEN = ['g:Chromis', 'g:Naso'],
  SP = 's:s091',
  SCI = 'sci:s091',
  SCI2 = 'sci:s084',
  WINKS = ['f:WhaleSharks', 'f:Threshersharks'];
const rec = (ok, ko, extra) => ({ok, ko, h: '1101', ...extra});
const progress = {
  [FAM[0]]: rec(5, 1, {conf: {[FAM[1]]: 2}, off: {[FAM[2]]: 3}, dd: 4, dl: 1700000000000, ro: 1, cor: 2, ex: {k: 3}}),
  [FAM[1]]: rec(2, 2, {fc: {[FAM[0]]: 1}, fo: {[FAM[0]]: 2}}),
  [GEN[0]]: rec(3, 0, {conf: {[GEN[1]]: 1}}),
  [SP]: rec(1, 0, {bx: 1}), // a species' box ticked (replayProgress bxStep)
  [SCI]: rec(2, 1, {bx: -20400, fc: {[SCI2]: 1}, fo: {[SCI2]: 2}}), // a box waiting on a day
  t09: rec(1, 0), // an entry of the IMR course: the Wrasses' (a phone older than the families)
  '~level': {ok: 8, ko: 3, th: 0.2, tyk: {f: 4, g: 2}},
  _fbasics: 1
};
const entry = (id, g, a, extra) => ({
  id,
  t: '2026-11-03T06:00:00.000Z',
  s: 'fish',
  rk: 'family',
  g,
  a,
  ok: g === a ? 1 : 0,
  m: 'quiz|c',
  ph: 'fish-1',
  ch: [g, a, FAM[2]].join(' '),
  ...extra
});
const slugEntry = id => ({
  id,
  t: '2026-11-03T06:00:00.000Z',
  s: 'seaslug',
  rk: 'genus',
  g: 'seaslug:genus:A',
  a: 'seaslug:genus:B',
  ok: 0,
  m: 'quiz|c',
  ch: 'seaslug:genus:A seaslug:genus:B'
});
const log = [
  entry('a1', FAM[0], FAM[1]),
  entry('a2', FAM[1], FAM[1], {
    m: 'quiz-duel|' + FAM[1] + '|' + FAM[2],
    of: [
      ['t', SP, 'x'],
      ['c', FAM[2], 's'],
      ['r', 'genus', 'names']
    ]
  }),
  entry('a3', 't13', 't13', {sp: 'Diploprion bifasciatum', ch: 't13 t09 f:Anthias'}), // the entry that went to two families: the Soapfishes
  entry('a4', SCI, SCI2, {rk: 'species', m: 'quiz|c'}),
  entry('w1', WINKS[0], FAM[1], {m: 'wink', ch: [WINKS[0], FAM[1], FAM[2], GEN[0]].join(' ')}), // a surprise card's answer
  slugEntry('s1'),
  // (a coral answer, in the scheme: the corals' switch, step 6c, has moved this device's coral stores already)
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
const PH = [['fish-1', 'wide']];
// The questions kept unanswered (quiz.js PEND: pendRec's record under the game's key), one of each kind the app keeps.
const PENDING = {
  quiz: {t: FAM[0], c: FAM, k: 1, kind: 'which', sh: PH},
  'quiz-find': {t: FAM[0], c: FAM, k: 0, kind: 'find', sh: PH, fd: FAM.map((g, i) => [g, [`fish-${i + 1}`, 'wide']])},
  'quiz-again': {t: FAM[1], c: [FAM[1], FAM[0]], k: 0, kind: 'again', pr: [FAM[1], FAM[0]], sh: PH},
  'quiz-look': {t: GEN[0], c: [GEN[0], GEN[1]], k: 0, kind: 'look', pr: [GEN[0], GEN[1]], sh: PH},
  'quiz-duel': {t: FAM[0], c: [FAM[0], FAM[1]], k: 0, kind: 'duel', sh: PH},
  ['quiz-duel|' + FAM[1] + '|' + FAM[2]]: {t: FAM[1], c: [FAM[1], FAM[2]], k: 0, kind: 'duel', sh: PH},
  'quiz-custom|play': {t: SP, c: [SP, 's:s084', SCI], k: 2, kind: 'which', sh: PH, cu: 1},
  'quiz-type': {t: SCI, c: [SCI, SCI2], k: 0, kind: 'type', sh: PH, ty: 1}
};
const stored = () => ({
  'reefid-sync-fish-progress': progress,
  'reefid-sync-fish-intro': {[FAM[0]]: [3, 1, 1000, 's', 3], [GEN[0]]: [2, 0, 900, 's', 1]},
  'reefid-sync-fish-custom': {g: [FAM[0], SP, SCI], t: 5},
  'reefid-sync-fish-wink': {[WINKS[0]]: 210, [WINKS[1]]: 410}, // the surprise cards met (quiz.js WINKK: keyed by unit)
  'reefid-fish-pending': PENDING,
  'reefid-log0': log,
  'reefid-anon-queue': log.slice(0, 5),
  'reefid-acked': {n: 'ana', u: 'https://x/exec', L: [[1700000000000, log[0]]], r: [[1700000000000, log[2]]], h: 0},
  'reefid-photo-stats-fish': {
    t: 1,
    v: 245,
    s: 'fish',
    photos: {'fish-1': [0.1, 3, 2, 4, FAM[0]], 'fish-2': [0.2, 1, 1, 1, SCI]},
    conf: {[FAM[0] + '|' + FAM[1]]: [5, 1], [SCI + '|' + SCI2]: [2, 1]},
    gd: {[FAM[0]]: [0.1, 3], [GEN[0]]: [0.2, 1]}
  },
  'reefid-anon-base': {'coral:genus:Acropora': {ok: 1, ko: 0}}, // the corals' alone (SUBJECTS anonBase)
  'reefid-account': {
    name: 'Ana',
    pin: '1234',
    log,
    fbase: progress,
    fpending: copyText,
    base: {'coral:genus:Acropora': {ok: 1, ko: 0}},
    sbase: {'seaslug:genus:A': {ok: 1, ko: 0}},
    sd: {
      rev: 3,
      d: {
        'reefid-sync-fish-progress': copyText,
        'reefid-sync-fish-intro': '{"f:Damselfishes":[3,1,1000,"s",3]}',
        'reefid-sync-fish-custom': '{"g":["f:Damselfishes","s:s091"],"t":5}',
        'reefid-sync-fish-wink': '{"f:WhaleSharks":210}',
        'reefid-sync-coral-progress': '{"coral:genus:Acropora":{"ok":1,"ko":0}}',
        'reefid-sync-seaslug-progress': '{"seaslug:genus:A":{"ok":1,"ko":0}}'
      }
    },
    srv: 3
  },
  'reefid-sync-coral-progress': {'coral:genus:Acropora': {ok: 4, ko: 0}, '~level': {ok: 4, ko: 0, th: 0.1}},
  'reefid-sync-seaslug-progress': {
    'seaslug:genus:Chromodoris': {ok: 3, ko: 1, conf: {'seaslug:genus:Nembrotha': 1}},
    '~level': {ok: 3, ko: 1, th: 0.1}
  },
  'reefid-sync-seaslug-intro': {'seaslug:genus:Chromodoris': [3, 1, 1000, 's', 3]},
  'reefid-sync-seaslug-custom': {g: ['seaslug:genus:Chromodoris'], t: 2},
  'reefid-seaslug-pending': {quiz: {t: 'seaslug:genus:Chromodoris', c: ['seaslug:genus:Chromodoris', 'seaslug:genus:Nembrotha']}},
  'reefid-photo-stats-seaslug': {t: 1, v: 245, s: 'seaslug', photos: {}, conf: {'seaslug:genus:A|seaslug:genus:B': [1, 1]}, gd: {}},
  'reefid-photo-stats': {t: 1, v: 245, photos: {}, conf: {}},
  'reefid-ids-moved': ['seaslug', 'coral'] // the sea slugs' ids moved by the app of step 6a, the corals' by that of step 6c
});
// the fish's stores, the ones the move must leave with no old fish id
const FISH = [
  'reefid-sync-fish-progress',
  'reefid-sync-fish-intro',
  'reefid-sync-fish-custom',
  'reefid-sync-fish-wink',
  'reefid-fish-pending',
  'reefid-log0',
  'reefid-anon-queue',
  'reefid-acked',
  'reefid-photo-stats-fish',
  'reefid-account'
];
// the stores of the other subjects: byte for byte
const OTHERS = [
  'reefid-anon-base',
  'reefid-sync-coral-progress',
  'reefid-sync-seaslug-progress',
  'reefid-sync-seaslug-intro',
  'reefid-sync-seaslug-custom',
  'reefid-seaslug-pending',
  'reefid-photo-stats-seaslug',
  'reefid-photo-stats'
];

// An id of the old form: a prefix of LEVELS (f: g: s: sci:) before a key, an entry of the IMR course (t01), or anything the
// fish's table (entries chained in front of the scheme's) would move.
const old = id => /^(g|f|s|sci):[A-Za-z0-9]/.test(id) || /^t\d\d$/.test(id) || C.unitIn(FS, id) !== id;
function leftOver(v, where = '$', out = []) {
  const str = (s, at) => {
    if (/^\s*[[{]/.test(s))
      try {
        return leftOver(JSON.parse(s), at + '(json)', out);
      } catch (e) {}
    s.split(/[|\s]/).forEach(x => old(x) && out.push(at + ' = ' + x));
  };
  if (typeof v === 'string') str(v, where);
  else if (Array.isArray(v)) v.forEach((x, i) => leftOver(x, where + '[' + i + ']', out));
  else if (v && typeof v === 'object')
    Object.keys(v).forEach(k => {
      str(k, where + ' key');
      leftOver(v[k], where + '.' + k, out);
    });
  return out;
}
// the fish's part of a store that also holds the other subjects' (a queue, the sign-in record)
function fishPart(k, v) {
  if (Array.isArray(v)) return v.filter(a => a && a.s === 'fish');
  if (k === 'reefid-acked') return {...v, L: v.L.filter(x => x[1].s === 'fish'), r: v.r.filter(x => x[1].s === 'fish')};
  if (k === 'reefid-account')
    return {
      ...v,
      log: v.log.filter(a => a.s === 'fish'),
      base: 0, // the corals' baseline
      sbase: 0,
      name: 0,
      sd: {...v.sd, d: {...v.sd.d, 'reefid-sync-coral-progress': 0, 'reefid-sync-seaslug-progress': 0}}
    };
  return v;
}

test('the scan sees the old ids of a state not moved (it would find the misses)', () => {
  const d = device(stored());
  const left = [];
  for (const k of FISH) leftOver(fishPart(k, d.get(k)), k, left);
  assert.ok(left.length >= 60, 'the scan finds the old ids of an old state: ' + left.length);
  for (const k of ['reefid-sync-fish-wink', 'reefid-fish-pending', 'reefid-photo-stats-fish', 'reefid-account'])
    assert.ok(
      left.some(x => x.startsWith(k)),
      k + ' is scanned'
    );
});

test('after the move no old fish id is left in any store: the scan of every string and key (the closing scan, A10)', () => {
  const d = device(stored());
  const others = Object.fromEntries(OTHERS.map(k => [k, d.raw(k)]));
  d.start();
  assert.ok(d.moved(FS), 'marked done');
  assert.deepStrictEqual(
    d.get('reefid-ids-moved'),
    ['seaslug', 'coral', 'fish'],
    'the sea slugs’ and the corals’ marks kept, the fish’s added'
  );
  const left = [];
  for (const k of FISH) leftOver(fishPart(k, d.get(k)), k, left);
  assert.deepStrictEqual(left, [], 'old ids left after the move');
  // every fish store holds the scheme’s ids
  for (const k of FISH) assert.ok(d.raw(k).includes('fish:'), k + ' holds the scheme’s ids');
  // the others byte for byte
  for (const k of OTHERS) assert.strictEqual(d.raw(k), others[k], k);
  // every kept question, as the game builds it (quiz.js pendBuild): its units known, the key of a pair’s duel the page it opens
  const P = d.get('reefid-fish-pending');
  assert.deepStrictEqual(Object.keys(P).sort(), [
    'quiz',
    'quiz-again',
    'quiz-custom|play',
    'quiz-duel',
    'quiz-duel|fish:family:Wrasses|fish:family:Anthias',
    'quiz-find',
    'quiz-look',
    'quiz-type'
  ]);
  assert.deepStrictEqual(
    P['quiz-find'].fd.map(x => x[0]),
    FAM.map(up)
  );
  assert.deepStrictEqual(
    P['quiz-find'].fd.map(x => x[1]),
    FAM.map((g, i) => [`fish-${i + 1}`, 'wide']),
    'the photos kept'
  );
  assert.deepStrictEqual(P['quiz-again'].pr, [up(FAM[1]), up(FAM[0])]);
  assert.deepStrictEqual(P['quiz-look'].pr, [up(GEN[0]), up(GEN[1])]);
  assert.deepStrictEqual(P['quiz-custom|play'].c, ['s:s091', 's:s084', SCI].map(up));
  assert.deepStrictEqual(P['quiz-type'].c, [SCI, SCI2].map(up));
  assert.strictEqual(P['quiz-type'].ty, 1, 'the rest of a record kept');
});

test('nothing lost: the old state mapped back is the new state, the device-only facts, the boxes and the surprise cards among it (A10)', () => {
  const before = stored(),
    d = device(before);
  d.start();
  const P = d.get('reefid-sync-fish-progress');
  // the entry t09 and the family it was renamed into would meet in one record (the busier stays)
  assert.ok(!('t09' in P) && 'fish:family:Wrasses' in P);
  assert.deepStrictEqual(
    ['dd', 'dl', 'ro', 'cor', 'ex'].map(f => P['fish:family:Damselfishes'][f]),
    [4, 1700000000000, 1, 2, {k: 3}],
    'an exam passed, the days answered, the rest: kept'
  );
  assert.deepStrictEqual(P['fish:family:Damselfishes'].conf, {'fish:family:Wrasses': 2});
  assert.deepStrictEqual(P['fish:family:Wrasses'].fo, {'fish:family:Damselfishes': 2});
  assert.strictEqual(P['fish:species:s091'].bx, 1, 'a ticked box');
  assert.strictEqual(P['fish:sciname:s091'].bx, -20400, 'a box waiting on a day');
  assert.deepStrictEqual(P['fish:sciname:s091'].fo, {'fish:sciname:s084': 2});
  assert.deepStrictEqual(P['~level'], progress['~level'], 'the level’s rank keys (tyk) are ranks, not units: kept');
  assert.strictEqual(P._fbasics, 1);
  const rest = {...progress};
  delete rest.t09;
  assert.deepStrictEqual(
    mapIds(Object.fromEntries(Object.entries(P).filter(([k]) => k !== 'fish:family:Wrasses')), id => C.idDown(id)),
    Object.fromEntries(Object.entries(rest).filter(([k]) => k !== 'f:Wrasses')),
    'the others as they were'
  );
  assert.deepStrictEqual(d.get('reefid-sync-fish-intro'), {
    'fish:family:Damselfishes': [3, 1, 1000, 's', 3],
    'fish:genus:Chromis': [2, 0, 900, 's', 1]
  });
  assert.deepStrictEqual(d.get('reefid-sync-fish-custom'), {
    g: ['fish:family:Damselfishes', 'fish:species:s091', 'fish:sciname:s091'],
    t: 5
  });
  assert.deepStrictEqual(
    d.get('reefid-sync-fish-wink'),
    {'fish:family:WhaleSharks': 210, 'fish:family:Threshersharks': 410},
    'the surprise cards met, once each'
  );
  // the queues: each answer once, the fish's in the scheme, the others as they were
  const q = d.get('reefid-log0');
  assert.deepStrictEqual(
    q.map(a => a.id),
    ['a1', 'a2', 'a3', 'a4', 'w1', 's1', 'c1']
  );
  assert.strictEqual(q[0].g, 'fish:family:Damselfishes');
  assert.strictEqual(q[1].m, 'quiz-duel|fish:family:Wrasses|fish:family:Anthias');
  assert.deepStrictEqual(q[1].of, [
    ['t', 'fish:species:s091', 'x'],
    ['c', 'fish:family:Anthias', 's'],
    ['r', 'genus', 'names']
  ]);
  assert.deepStrictEqual(
    [q[2].g, q[2].a, q[2].ch],
    ['fish:family:Soapfishes', 'fish:family:Soapfishes', 'fish:family:Soapfishes fish:family:Wrasses fish:family:Anthias'],
    'an entry of the course, the species shown picking its family'
  );
  assert.strictEqual(q[2].tn, 'Soapfishes', 'its name as the entry table gives it');
  assert.deepStrictEqual([q[3].g, q[3].a], ['fish:sciname:s091', 'fish:sciname:s084']);
  assert.deepStrictEqual(
    [q[4].g, q[4].m, q[4].ch],
    ['fish:family:WhaleSharks', 'wink', 'fish:family:WhaleSharks fish:family:Wrasses fish:family:Anthias fish:genus:Chromis']
  );
  assert.deepStrictEqual([q[5], q[6]], [log[5], log[6]], 'the sea slugs’ and the corals’ answers as they were');
  const ak = d.get('reefid-acked');
  assert.strictEqual(ak.L[0][1].g, 'fish:family:Damselfishes');
  assert.strictEqual(ak.r[0][1].g, 'fish:family:Soapfishes');
  assert.deepStrictEqual([ak.n, ak.u, ak.r[0][0]], ['ana', 'https://x/exec', 1700000000000]);
  const acc = d.get('reefid-account');
  assert.deepStrictEqual(acc.log, q);
  assert.deepStrictEqual(Object.keys(acc.fbase).sort(), Object.keys(P).sort(), 'the baseline in the scheme: nothing counts twice');
  assert.ok(C.sameText(acc.fpending, JSON.stringify(P)), 'the text of a send on its way, as the sheet will say it');
  assert.deepStrictEqual(acc.base, before['reefid-account'].base);
  assert.deepStrictEqual(acc.sbase, before['reefid-account'].sbase);
  const sd = acc.sd.d;
  assert.deepStrictEqual(Object.keys(JSON.parse(sd['reefid-sync-fish-progress'])).sort(), Object.keys(P).sort());
  assert.deepStrictEqual(Object.keys(JSON.parse(sd['reefid-sync-fish-intro'])), ['fish:family:Damselfishes']);
  assert.deepStrictEqual(JSON.parse(sd['reefid-sync-fish-custom']).g, ['fish:family:Damselfishes', 'fish:species:s091']);
  assert.deepStrictEqual(JSON.parse(sd['reefid-sync-fish-wink']), {'fish:family:WhaleSharks': 210}, 'the copy’s surprise cards');
  assert.strictEqual(sd['reefid-sync-coral-progress'], before['reefid-account'].sd.d['reefid-sync-coral-progress']);
  assert.strictEqual(sd['reefid-sync-seaslug-progress'], before['reefid-account'].sd.d['reefid-sync-seaslug-progress']);
  assert.strictEqual(acc.srv, 3);
  const st = d.get('reefid-photo-stats-fish');
  assert.deepStrictEqual(Object.keys(st.gd), ['fish:family:Damselfishes', 'fish:genus:Chromis']);
  assert.deepStrictEqual([st.photos['fish-1'][4], st.photos['fish-2'][4]], ['fish:family:Damselfishes', 'fish:sciname:s091']);
  assert.deepStrictEqual(Object.keys(st.conf).sort(), [
    'fish:family:Damselfishes|fish:family:Wrasses',
    'fish:sciname:s084|fish:sciname:s091'
  ]);
});

test('moved once: marked in reefid-ids-moved beside the sea slugs’, and an old state found later is never read (rule W3, Pierre 2026-12-01 13:48)', () => {
  const d = device(stored());
  d.start();
  const moved = d.raw('reefid-sync-fish-progress');
  d.start();
  assert.strictEqual(d.raw('reefid-sync-fish-progress'), moved, 'a second start moves nothing');
  d.localStorage.setItem('reefid-sync-fish-progress', JSON.stringify({'g:Naso': rec(1, 0), t09: rec(1, 0)}));
  d.localStorage.setItem('reefid-log0', JSON.stringify([entry('z9', FAM[0], FAM[1])]));
  d.localStorage.setItem('reefid-sync-fish-wink', JSON.stringify({[WINKS[0]]: 1}));
  d.start();
  assert.deepStrictEqual(
    Object.keys(d.get('reefid-sync-fish-progress')),
    ['g:Naso', 't09'],
    'the old form is no longer moved, the entries’ either'
  );
  assert.strictEqual(d.get('reefid-log0')[0].g, FAM[0]);
  assert.deepStrictEqual(d.get('reefid-sync-fish-wink'), {[WINKS[0]]: 1});
  // a device with nothing stored is marked done at its first start: it has nothing to move
  const e = device({});
  e.start();
  assert.deepStrictEqual(e.get('reefid-ids-moved'), ['coral', 'fish', 'seaslug']);
  // a device that moved none: all, in the registry's order
  const b = device({...stored(), 'reefid-ids-moved': undefined});
  b.localStorage.removeItem('reefid-ids-moved');
  b.start();
  assert.deepStrictEqual(b.get('reefid-ids-moved'), ['coral', 'fish', 'seaslug']);
});

test('a store that cannot be written leaves the fish unmarked, and the next start finishes it', () => {
  const d = device(stored(), ['reefid-sync-fish-wink']);
  d.start();
  assert.ok(!d.moved(FS), 'not marked: a store still holds an old id');
  assert.deepStrictEqual(d.get('reefid-ids-moved'), ['seaslug', 'coral']);
  assert.deepStrictEqual(Object.keys(d.get('reefid-sync-fish-wink')), WINKS, 'the one that could not stays as it was, nothing lost');
  assert.ok(!leftOver(d.get('reefid-sync-fish-progress')).length, 'the stores that could be written are moved');
  d.refuse.clear();
  d.start();
  assert.ok(d.moved(FS));
  assert.deepStrictEqual(Object.keys(d.get('reefid-sync-fish-wink')), ['fish:family:WhaleSharks', 'fish:family:Threshersharks']);
});

test('the app and the sync call the engine as this test does', () => {
  assert.match(app, /const moving = !!\(S\.renamed && S\.renamed\.scheme\) && !idsMoved\(store, S\);/);
  assert.match(app, /if \(moving\) moveJobs\(store, unitJobs\(S\), true\);/);
  assert.match(sync, /idsMove\(store, \{log0: LOG0, anonq: ANONQ, acked: ACKED\.KEY, anonBase: ANONB, account: 'reefid-account'\}\);/);
  // the copy that reaches the app from the sheet (a merge, a sign-in) is mapped once, whole, before anything reads it
  assert.match(sync, /const unitsOfCopy = d => idCopy\(d, \(id, sid\) => unitIn\(subjectOf\(sid\), id\), idSwitchedList\(\)\);/);
  assert.match(sync, /const d = unitsOfCopy\(j\.data \|\| \{\}\);/);
  assert.match(sync, /Object\.entries\(unitsOfCopy\(j\.data \|\| \{\}\)\)\.filter\(\(\[k\]\) => !\(k in M\)\)/);
  // and does what it says: an old copy (old ids, an old entry, the surprise cards) in the scheme, the same object when it is
  const map = d => C.idCopy(d, (id, sid) => C.unitIn(C.subjectOf(sid), id), C.idSwitchedList()),
    old = {
      'reefid-sync-fish-progress': '{"t01":{"ok":10,"ko":2},"g:Naso":{"ok":1,"ko":0}}',
      'reefid-sync-fish-intro': '{"f:Wrasses":[3,1,1000,"s",3]}',
      'reefid-sync-fish-wink': '{"f:WhaleSharks":300}',
      'reefid-sync-coral-progress': '{"coral:genus:Acropora":{"ok":1,"ko":0}}'
    },
    got = map(old);
  assert.deepStrictEqual(Object.keys(JSON.parse(got['reefid-sync-fish-progress'])), ['fish:family:Damselfishes', 'fish:genus:Naso']);
  assert.deepStrictEqual(Object.keys(JSON.parse(got['reefid-sync-fish-intro'])), ['fish:family:Wrasses']);
  assert.deepStrictEqual(JSON.parse(got['reefid-sync-fish-wink']), {'fish:family:WhaleSharks': 300});
  assert.strictEqual(got['reefid-sync-coral-progress'], old['reefid-sync-coral-progress']);
  assert.strictEqual(map(got), got, 'idempotent: the very object');
});

// Every store a subject keeps on a device and that travels in the account's saved copy (sync.js, the list of what a sign-out
// clears) is either named in the move or holds no unit id: a new store of the app that holds one fails here, not in review.
test('every per-subject store of the app is moved or holds no unit id (the list is closed)', () => {
  const NAMED = {
    progress: 'moved',
    intro: 'moved',
    custom: 'moved',
    wink: 'moved',
    pending: 'moved',
    quiz: 'settings: view, level, opt-ins, counts',
    reset: 'a time',
    'intro-offer': 'times and counts',
    rv: 'a number',
    st: 'a checksum',
    start: 'the first-launch answer',
    hold: 'a number',
    comeback: 'a record of times and counts',
    'custom-left': 'a count and a flag',
    basics: 'the basics module’s record',
    'allmet-c3': 'a time',
    'allmet-beyond': 'a time',
    'allmet-all': 'a time',
    'phase-juvenile': 'a time',
    'phase-phase': 'a time',
    mim: 'the pairs shown, by the pair’s id (M1)'
  };
  const list = /\.\.\.\['progress', 'quiz', 'reset', 'intro', 'intro-offer', 'rv', 'st', 'start', 'wink', 'custom'\]/.test(sync);
  assert.ok(list, 'sync.js clears the stores this test names');
  assert.ok(/\.\.\.\['hold', 'comeback', 'custom-left', 'basics', 'pending'\]/.test(sync));
  const jobs = C.unitJobs(FS).map(([k]) => k);
  for (const [k, what] of Object.entries(NAMED))
    if (what === 'moved')
      assert.ok(
        jobs.some(j => j.endsWith(k)),
        k + ' is in unitJobs'
      );
  assert.strictEqual(jobs.length, Object.values(NAMED).filter(x => x === 'moved').length, 'unitJobs names no store this list lacks');
});

// ---- part 2: the content, the curation, the sheet’s copies ----

const RAW = {f: J('fish.json'), ph: J('fish-photos.json'), gm: J('fish-game.json'), cur: J('curation.json')};
const NEWF = C.idsOfFile(RAW.f, 'fish.json');

test('the fish’s files read as the scheme’s: every unit id spelt subject:rank:Key, the file as it was when mapped back, the entries of the course apart', () => {
  assert.notStrictEqual(NEWF, RAW.f);
  [...NEWF.families, ...NEWF.genera].forEach(x => {
    const p = C.idParts(x.id);
    assert.ok(p && p.subject === 'fish', x.id);
    assert.strictEqual(p.rank, x.id.includes(':genus:') ? 'genus' : 'family');
  });
  assert.deepStrictEqual(mapIds(NEWF, C.idDown), RAW.f, 'a round trip is the file');
  assert.strictEqual(C.idsOfFile(NEWF, 'fish.json'), NEWF, 'idempotent: the very same file');
  // the entries of the IMR course (the teaching entries t01..., the start list, the photo files’ keys) are not units: kept
  assert.deepStrictEqual(NEWF.start, RAW.f.start);
  assert.deepStrictEqual(
    NEWF.teach.map(t => t.id),
    RAW.f.teach.map(t => t.id)
  );
  for (const [f, k] of [
    ['fish-photos.json', 'ph'],
    ['fish-game.json', 'gm']
  ]) {
    const G = C.idsOfFile(RAW[k], f);
    assert.deepStrictEqual(Object.keys(G.photos), Object.keys(RAW[k].photos), f + ' keyed by the entries still');
    assert.deepStrictEqual(mapIds(G, C.idDown), RAW[k], f);
    assert.strictEqual(C.idsOfFile(G, f), G, f + ' idempotent');
  }
  // a genus-level photo names its genus (sp: g:Dascyllus): the genus in the scheme, as fish.json’s
  // (today no photo of either file is genus-level; one that is names its genus by id, which the file’s read moves with the rest)
  const gl = {photos: {t01: [{f: 'x', gl: 1, sp: 'g:Dascyllus'}]}};
  assert.strictEqual(C.idsOfFile(gl, 'fish-game.json').photos.t01[0].sp, 'fish:genus:Dascyllus');
  // the curation: its fish part in the scheme (the corals’ part, at the top level, is read in the scheme too since step 6c:
  // tests/idswitchcoral.test.js)
  const K = C.idsOfFile(RAW.cur, 'curation.json');
  assert.deepStrictEqual(
    Object.keys(K.genera),
    Object.keys(RAW.cur.genera).map(id => C.idUp(id, 'coral'))
  );
  assert.deepStrictEqual(mapIds(K.fish, C.idDown), RAW.cur.fish);
  assert.deepStrictEqual(K.seaslug, C.idsOfFile(RAW.cur, 'curation.json', true).seaslug);
});

test('the curation’s keyed slots of the fish (look/<unit>, apart/<unit>) read in the scheme: a published edit still applies (A1)', () => {
  const f = NEWF.families.find(x => (x.look || []).length && Array.isArray(x.look[0])),
    other = f.look[0][0],
    line = 'My own words';
  assert.ok(f && other, 'a family with a look-alike line');
  const cur = {fish: {content: {nodes: {[C.idDown(f.id)]: {['look/' + C.idDown(other)]: {v: line, was: f.look[0][1], t: 1, by: 'ed'}}}}}},
    got = C.idsOfFile(cur, 'curation.json');
  assert.deepStrictEqual(Object.keys(got.fish.content.nodes), [f.id]);
  assert.deepStrictEqual(Object.keys(got.fish.content.nodes[f.id]), ['look/' + other], 'the slot name holds the unit in the scheme');
  const L = C.contentEntries(FS, NEWF, C.contentOf(got, FS));
  assert.deepStrictEqual(
    L.map(x => [x.node, x.slot, x.state]),
    [[f.id, 'look/' + other, 'fresh']],
    'not an orphan'
  );
  assert.deepStrictEqual(
    C.contentApply(FS, NEWF, got)
      .families.find(x => x.id === f.id)
      .look.find(r => r[0] === other)[1],
    line,
    'in force'
  );
  assert.deepStrictEqual(mapIds(got, C.idDown), cur);
  // the other keyed slot, a map by unit (apart/<unit>: the Moorish Idol told apart from the Surgeonfishes)
  const m = NEWF.families.find(x => x.apart && Object.keys(x.apart).length),
    o = Object.keys(m.apart)[0],
    c2 = {fish: {content: {nodes: {[C.idDown(m.id)]: {['apart/' + C.idDown(o)]: {v: 'A new line', was: m.apart[o], t: 1, by: 'ed'}}}}}},
    g2 = C.idsOfFile(c2, 'curation.json');
  assert.deepStrictEqual(Object.keys(g2.fish.content.nodes[m.id]), ['apart/' + o]);
  assert.deepStrictEqual(
    C.contentEntries(FS, NEWF, C.contentOf(g2, FS)).map(x => [x.node, x.slot, x.state]),
    [[m.id, 'apart/' + o, 'fresh']],
    'not an orphan'
  );
  assert.strictEqual(C.contentApply(FS, NEWF, g2).families.find(x => x.id === m.id).apart[o], 'A new line', 'in force');
});

test('the sheet’s copies: a saved copy, a summary, a board and a replay in the form each asker holds, the surprise cards among them', () => {
  const d = {
    'reefid-sync-fish-progress': JSON.stringify(Object.fromEntries(Object.entries(progress).filter(([k]) => k !== 't09'))),
    'reefid-sync-fish-intro': '{"f:Damselfishes":[3,1,1000,"s",3]}',
    'reefid-sync-fish-custom': '{"g":["f:Damselfishes","s:s091"],"t":5}',
    'reefid-sync-fish-wink': '{"f:WhaleSharks":210,"f:Threshersharks":410}',
    'reefid-sync-coral-progress': '{"coral:genus:Acropora":{"ok":1,"ko":0}}'
  };
  const kept = C.idCopy(d, C.idKept),
    ask = C.idAsk(['fish']);
  assert.deepStrictEqual(JSON.parse(kept['reefid-sync-fish-wink']), {'fish:family:WhaleSharks': 210, 'fish:family:Threshersharks': 410});
  assert.ok(
    Object.keys(JSON.parse(kept['reefid-sync-fish-progress'])).every(k => /^(fish:|~|_)/.test(k)),
    'the progress’s units in the scheme'
  );
  assert.strictEqual(kept['reefid-sync-coral-progress'], d['reefid-sync-coral-progress']);
  // idempotent, and the asker of the old form gets the old ids back
  assert.strictEqual(C.idCopy(kept, C.idKept), kept);
  const back = C.idCopy(kept, C.idAsk([]), C.idSwitchedList());
  assert.deepStrictEqual(
    JSON.parse(back['reefid-sync-fish-wink']),
    {'f:WhaleSharks': 210, 'f:Threshersharks': 410},
    'an app that does not name the fish'
  );
  assert.deepStrictEqual(JSON.parse(back['reefid-sync-fish-custom']).g, ['f:Damselfishes', 's:s091']);
  // two keys that reach one unit (a copy that holds both forms): the earlier count of a surprise card stays
  const both = C.idCopy({'reefid-sync-fish-wink': '{"f:WhaleSharks":300,"fish:family:WhaleSharks":210}'}, C.idKept);
  assert.deepStrictEqual(JSON.parse(both['reefid-sync-fish-wink']), {'fish:family:WhaleSharks': 210});
  assert.strictEqual(ask('f:Wrasses', 'fish'), 'fish:family:Wrasses');
});

test('an answer-log row of the fish is read in the scheme, the others as they are', () => {
  const row = (sj, g, a, m, ch, of) => {
    const r = Array(29).fill('');
    r[0] = 'Ana';
    r[2] = g;
    r[3] = a;
    r[5] = m;
    r[11] = ch;
    r[17] = sj;
    if (of) r[28] = JSON.stringify(of);
    return r;
  };
  const f = row('fish', 'f:A', 'sci:s1', 'quiz-duel|f:A|f:B', 'f:A f:B g:C', [
    ['t', 's:s1', 'ph1'],
    ['r', 'genus', 'names']
  ]);
  const k = C.idRowKept(f);
  assert.deepStrictEqual(
    [k[2], k[3], k[5], k[11]],
    ['fish:family:A', 'fish:sciname:s1', 'quiz-duel|fish:family:A|fish:family:B', 'fish:family:A fish:family:B fish:genus:C']
  );
  assert.strictEqual(
    k[28],
    JSON.stringify([
      ['t', 'fish:species:s1', 'ph1'],
      ['r', 'genus', 'names']
    ])
  );
  assert.strictEqual(C.idRowKept(k), k, 'idempotent');
  const s = row('seaslug', 'seaslug:genus:A', 'seaslug:genus:B', 'quiz', 'seaslug:genus:A');
  assert.strictEqual(C.idRowKept(s), s);
  // (the corals’ are read in the scheme too, since step 6c: tests/idswitchcoral.test.js)
  const c = row('', 'coral:genus:Acropora', 'coral:genus:Montipora', 'quiz', 'coral:genus:Acropora coral:genus:Montipora');
  assert.strictEqual(C.idRowKept(c), c);
});

// ---- part 3: the engine ----

test('treeSheets: every unit of the fish in the scheme reaches the sheet its old id reached (families, genera, species by either name)', () => {
  const T0 = C.treeSheets(RAW.f),
    T1 = C.treeSheets(NEWF),
    species = RAW.f.species.filter(s => s.family),
    old = [
      ...RAW.f.families.map(x => x.id),
      ...RAW.f.genera.map(x => x.id),
      ...species.flatMap(s => [C.spUnitId('cn', s.id), C.spUnitId('sci', s.id)])
    ];
  let n = 0;
  for (const o of old) {
    const was = T0.go(o),
      got = T1.go(up(o));
    assert.strictEqual(got, was === null ? null : /^s:/.test(was) ? was : up(was), o + ' → ' + up(o));
    if (was !== null) n++;
  }
  assert.ok(n > 1000, String(n));
  // a species by its common name's unit and by its scientific name's open the same species sheet
  assert.strictEqual(T1.go('fish:species:s091'), 's:Chromis ternatensis');
  assert.strictEqual(T1.go('fish:sciname:s091'), 's:Chromis ternatensis');
  assert.strictEqual(T1.go('fish:family:Nope'), null);
  // the sheet id of each (what learn.js asks): the unit in the scheme, whichever way it is told
  for (const u of ['fish:species:s091', 's:s091', 'fish:sciname:s091', 'sci:s091', 'fish:genus:Chromis', 'g:Chromis', 't01'])
    assert.ok(T1.go(C.sheetIdOf(FS, u)), u);
});

test('the switch is data: SUBJECTS renamed scheme on the fish (as on the sea slugs and the corals), record format 2, a rules version of its own, no rule change', () => {
  assert.deepStrictEqual(C.idSwitchedList(), ['coral', 'fish', 'seaslug']);
  assert.strictEqual(C.idSwitched('fish'), true);
  assert.strictEqual(C.idSwitched('coral'), true);
  // (format 2's ids, now record format 3 with the selection record: SEL_FMT)
  assert.strictEqual(C.ansFmtOf(FS), C.SEL_FMT);
  assert.strictEqual(C.ansFmtOf(C.subjectOf('coral')), C.SEL_FMT);
  assert.deepStrictEqual(C.ctxOf('b1', 7, FS), {b: 'b1', r: 7, f: C.SEL_FMT});
  const L = C.rvsOf('fish'),
    v = L.find(x => /subject:rank:Key/.test(x.why));
  assert.ok(v && v.msg === null, 'a silent rules version');
  assert.strictEqual(v.v, 11, 'after the species’ box (10)');
  assert.ok(
    L.filter(x => x.v > v.v).every(x => x.state === true),
    'the last but the player state switched on (12: docs/decisions/2026-12-08-player-state-switched-on.md)'
  );
  assert.ok(C.rvOf('fish') >= v.v);
  // the entry table is kept: the course’s entries still go to their families, then to the scheme
  assert.strictEqual(C.unitIn(FS, 't01'), 'fish:family:Damselfishes');
  assert.strictEqual(C.unitIn(FS, 't13', 'Diploprion bifasciatum'), 'fish:family:Soapfishes');
  assert.strictEqual(C.unitIn(FS, 't13', 'Epinephelus'), 'fish:family:Groupers');
  assert.strictEqual(C.unitIn(FS, 't13'), 'fish:family:Groupers');
  assert.strictEqual(C.unitIn(FS, 'f:Damselfishes'), 'fish:family:Damselfishes');
  assert.strictEqual(C.unitIn(FS, 'fish:family:Damselfishes'), 'fish:family:Damselfishes', 'idempotent');
  assert.strictEqual(C.unitIn(FS, 'f:Damselfishes', undefined, false), 'f:Damselfishes', 'a moved device reads no old form');
  assert.strictEqual(
    C.unitIn(FS, 't01', undefined, false),
    't01',
    'a moved device reads the entry table no more: its answer is an old id too'
  );
  assert.strictEqual(C.unitIn(C.subjectOf('coral'), 'Acropora', undefined, false), 'Acropora');
  assert.strictEqual(C.idKept('f:Wrasses', 'fish'), 'fish:family:Wrasses');
  assert.strictEqual(C.idKept('fish:family:Wrasses', 'coral'), 'fish:family:Wrasses', 'it names its subject');
});

test('renameUnits and renameLogEntry: the fish’s records and answers in the scheme through the entry table first (A2, A4)', () => {
  const r = C.renameUnits(FS, {
    t01: rec(2, 0),
    'f:Damselfishes': rec(1, 0),
    'g:Chromis': rec(1, 0, {conf: {'f:Wrasses': 1}}),
    '~level': {ok: 1, ko: 0}
  });
  assert.deepStrictEqual(Object.keys(r), ['~level', 'fish:family:Damselfishes', 'fish:genus:Chromis']);
  assert.strictEqual(r['fish:family:Damselfishes'].ok, 2, 'the busier record of the two stays');
  assert.deepStrictEqual(r['fish:genus:Chromis'].conf, {'fish:family:Wrasses': 1});
  assert.strictEqual(C.renameUnits(FS, r), r, 'idempotent: the very same object');
  const old = {'f:Damselfishes': rec(1, 0)};
  assert.strictEqual(C.renameUnits(FS, old, false), old, 'a moved device: the old form is never read again');
  const ent = {t01: rec(1, 0)};
  assert.strictEqual(C.renameUnits(FS, ent, false), ent, 'nor the entries’ table, whose answer is an old id too');
  const a = {
    id: 'a1',
    s: 'fish',
    g: 't01',
    a: 'f:Wrasses',
    m: 'quiz-duel|t01|g:Naso',
    ch: 't01 f:Wrasses sci:s091',
    tn: 'x',
    ta: 'y',
    of: [
      ['t', 's:s091', 'p'],
      ['r', 'genus', 'names']
    ]
  };
  const got = C.renameLogEntry(FS, a);
  assert.deepStrictEqual(
    [got.g, got.a, got.m, got.ch],
    [
      'fish:family:Damselfishes',
      'fish:family:Wrasses',
      'quiz-duel|fish:family:Damselfishes|fish:genus:Naso',
      'fish:family:Damselfishes fish:family:Wrasses fish:sciname:s091'
    ]
  );
  assert.strictEqual(got.tn, 'Damselfishes', 'the name of the family the entry went to, as the table gives it');
  assert.strictEqual(got.ta, 'y', 'a family’s own name is kept as sent');
  assert.deepStrictEqual(got.of, [
    ['t', 'fish:species:s091', 'p'],
    ['r', 'genus', 'names']
  ]);
  assert.strictEqual(C.renameLogEntry(FS, got), got, 'idempotent');
  const w = {id: 'a2', s: 'fish', g: 't13', a: 't13', sp: 'Diploprion bifasciatum'};
  const split = C.renameLogEntry(FS, w);
  assert.deepStrictEqual(
    [split.g, split.a, split.tn, split.ta],
    ['fish:family:Soapfishes', 'fish:family:Soapfishes', 'Soapfishes', 'Soapfishes']
  );
});
