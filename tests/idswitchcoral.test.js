require('./slot.js').testGuard();
// The corals' switch to the id scheme (REE-256 step 6c, docs/reviews/2026-11-23-one-id-scheme.md §3 row 6c and §4), as the sea
// slugs' (tests/idswitch*.test.js, step 6a) and the fish's (tests/idswitchfish*.test.js, step 6b), with what is the corals' own:
// their units' ids are BARE NAMES (Acropora), which no prefix tells from the words around them (a mode's suffixes quiz|c|d|h,
// a role, a feat, a typed text), the content files that hold them are written in names (data.json, curation.json, the
// calibration set), their pooled statistics are kept under the plain key, and they are the subject whose answers a blank
// Subject cell means.
//
// Written first, as the lesson of 6a (Codex found a missed record kind three times there): the CLOSING SCAN. The move runs
// over a device holding every kind of record the corals keep, then EVERY string and key of every coral store is scanned,
// whole and in the halves of a pair (A|B) and of a list (a space), in the JSON texts inside, for a genus name left in its bare
// form (the names a unit may be told from: tn, ta, sp, ty, name, the fields that hold a name, are the only ones skipped). What it
// finds is a place the move missed. Part 1 is the device; part 2 the content files and the curation; part 3 the engine; the
// sheet's side is tests/idswitchsheet.test.js. The fish's and the sea slugs' stores stay byte for byte. Made-up players
// only, nothing leaves this process (rules D1, D2).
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
const CS = C.subjectOf('coral'),
  up = id => C.idUp(id, 'coral');
const KEYS = {
  log0: 'reefid-log0',
  anonq: 'reefid-anon-queue',
  acked: 'reefid-acked',
  anonBase: 'reefid-anon-base',
  account: 'reefid-account'
};
const RAW = {d: J('data.json'), cur: J('curation.json'), cal: J('calibration-set.json')};
// every genus name of the corals' data (the slate's and the extra ones): what a unit was before the scheme
const NAMES = new Set([...Object.keys(RAW.d.gen), ...Object.keys(RAW.d.x.gen)]);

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

// The state an app from before the switch saved: every store of the corals in bare names (the slate's, Millepora the benthic
// one and a bonus genus among them), the fish's and the sea slugs' beside, already moved by their own steps.
const G = ['Acropora', 'Montipora', 'Porites'],
  MIL = 'Millepora',
  BON = 'Isopora';
const rec = (ok, ko, extra) => ({ok, ko, h: '1101', ...extra});
const progress = {
  [G[0]]: rec(5, 1, {conf: {[G[1]]: 2}, off: {[G[2]]: 3}, dd: 4, dl: 1700000000000, ro: 1, cor: 2, ex: {k: 3}, mx: 1}),
  [G[1]]: rec(2, 2, {fc: {[G[0]]: 1}, fo: {[G[0]]: 2}}),
  [MIL]: rec(1, 0),
  [BON]: rec(1, 1, {conf: {[MIL]: 1}}),
  '~level': {ok: 8, ko: 3, th: 0.2},
  _basics: 1
};
const entry = (id, g, a, extra) => ({
  id,
  t: '2026-11-03T06:00:00.000Z',
  rk: 'genus',
  g,
  a,
  ok: g === a ? 1 : 0,
  m: 'quiz|c',
  ph: 'acropora-medium-1',
  ch: [g, a, G[2]].join(' '),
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
// A mode with every suffix a question may carry (quiz.js mq): none is a unit, whatever its spelling would make of it.
const MODE = 'quiz|s|d|f|c|h|sc|so|k2|t|x|w';
const log = [
  entry('a1', G[0], G[1]),
  entry('a2', G[1], G[1], {
    s: 'coral',
    m: 'quiz-duel|' + G[1] + '|' + G[2],
    of: [
      ['t', G[1], 'x'],
      ['c', G[2], 's'],
      ['r', 'genus', 'names']
    ]
  }),
  // a typed answer: the unit read, the raw text and the names the app logs beside the units (names, never moved)
  entry('a3', G[0], G[0], {m: 'quiz|t', ch: '', ty: 'acropora', tn: 'Acropora', ta: 'Acropora', sp: 'Acropora hyacinthus'}),
  entry('a4', G[0], '', {m: 'quiz|k3|d', ch: [G[0], G[1], G[2]].join(' ')}), // "I don't know"
  entry('a5', MIL, BON, {m: MODE, ch: [MIL, BON].join(' '), of: [['c', BON, 's']]}),
  slugEntry('s1'),
  fishEntry('f1')
];
const copyText = JSON.stringify(progress);
// The questions kept unanswered (quiz.js PEND: pendRec's record under the game's key), one of each kind the corals keep.
const PH = [['acropora-medium-1', 'medium']];
const PENDING = {
  quiz: {t: G[0], c: G, k: 1, kind: 'which', sh: PH},
  'quiz-again': {t: G[1], c: [G[1], G[0]], k: 0, kind: 'again', pr: [G[1], G[0]], sh: PH},
  'quiz-look': {t: G[2], c: [G[2], G[0]], k: 0, kind: 'look', pr: [G[2], G[0]], sh: PH},
  'quiz-duel': {t: G[0], c: [G[0], G[1]], k: 0, kind: 'duel', sh: PH},
  ['quiz-duel|' + G[1] + '|' + G[2]]: {t: G[1], c: [G[1], G[2]], k: 0, kind: 'duel', sh: PH},
  'quiz-custom|play': {t: G[2], c: G, k: 2, kind: 'which', sh: PH, cu: 1},
  'quiz-type': {t: G[0], c: [G[0], G[1]], k: 0, kind: 'type', sh: PH, ty: 1}
};
// A store's name from before the app's rename (core.js withLegacy), spelt in two pieces so tools/rename_app.py leaves it be.
const LEG = n => 'im' + 'r-' + n;
const stored = () => ({
  'reefid-sync-coral-progress': progress,
  'reefid-sync-coral-intro': {[G[0]]: [3, 1, 1000, 's', 3], [MIL]: [2, 0, 900, 's', 1]},
  'reefid-sync-coral-custom': {g: [G[0], G[1], BON], t: 5},
  'reefid-sync-coral-wink': {[G[0]]: 210}, // the store the engine keeps for every subject (the fish's surprise cards)
  'reefid-pending': PENDING,
  'reefid-log0': log,
  'reefid-anon-queue': log.slice(0, 5),
  'reefid-acked': {n: 'ana', u: 'https://x/exec', L: [[1700000000000, log[0]]], r: [[1700000000000, log[1]]], h: 0},
  // the corals' pooled statistics, under the plain key (the others' under their own: model.js PBASE, OWN_STATS)
  'reefid-photo-stats': {
    t: 1,
    v: 245,
    photos: {'acropora-medium-1': [0.1, 3, 2, 4, G[0]], 'montipora-wide-2': [0.2, 1, 1, 1, G[1]]},
    conf: {[G[0] + '|' + G[1]]: [5, 1]},
    gd: {[G[0]]: [0.1, 3], [MIL]: [0.2, 1]},
    mem: [0, 0.1],
    fmt: {k4: 0}
  },
  'reefid-anon-base': {[G[0]]: {ok: 1, ko: 0}}, // the corals' alone (SUBJECTS anonBase)
  'reefid-account': {
    name: 'Ana',
    pin: '1234',
    log,
    base: progress,
    pending: copyText,
    fbase: {'fish:family:Damselfishes': {ok: 1, ko: 0}},
    sbase: {'seaslug:genus:A': {ok: 1, ko: 0}},
    sd: {
      rev: 3,
      d: {
        'reefid-sync-coral-progress': copyText,
        [LEG('coral-progress')]: copyText, // under the name from before the app's rename (core.js withLegacy)
        'reefid-sync-coral-intro': '{"Acropora":[3,1,1000,"s",3]}',
        [LEG('coral-intro')]: '{"Acropora":[3,1,1000,"s",3]}',
        'reefid-sync-coral-custom': '{"g":["Acropora","Isopora"],"t":5}',
        'reefid-sync-coral-quiz': '{"lv":"auto"}',
        'reefid-sync-fish-progress': '{"fish:family:Damselfishes":{"ok":1,"ko":0}}',
        'reefid-sync-seaslug-progress': '{"seaslug:genus:A":{"ok":1,"ko":0}}'
      }
    },
    srv: 3
  },
  'reefid-sync-fish-progress': {
    'fish:family:Damselfishes': {ok: 3, ko: 1, conf: {'fish:family:Wrasses': 1}},
    '~level': {ok: 3, ko: 1, th: 0.1}
  },
  'reefid-sync-fish-intro': {'fish:family:Damselfishes': [3, 1, 1000, 's', 3]},
  'reefid-sync-fish-custom': {g: ['fish:family:Damselfishes'], t: 2},
  'reefid-sync-fish-wink': {'fish:family:WhaleSharks': 210},
  'reefid-fish-pending': {quiz: {t: 'fish:family:Damselfishes', c: ['fish:family:Damselfishes', 'fish:family:Wrasses']}},
  'reefid-photo-stats-fish': {t: 1, v: 245, s: 'fish', photos: {}, conf: {'fish:family:A|fish:family:B': [1, 1]}, gd: {}},
  'reefid-sync-seaslug-progress': {
    'seaslug:genus:Chromodoris': {ok: 3, ko: 1, conf: {'seaslug:genus:Nembrotha': 1}},
    '~level': {ok: 3, ko: 1, th: 0.1}
  },
  'reefid-sync-seaslug-intro': {'seaslug:genus:Chromodoris': [3, 1, 1000, 's', 3]},
  'reefid-sync-seaslug-custom': {g: ['seaslug:genus:Chromodoris'], t: 2},
  'reefid-seaslug-pending': {quiz: {t: 'seaslug:genus:Chromodoris', c: ['seaslug:genus:Chromodoris', 'seaslug:genus:Nembrotha']}},
  'reefid-photo-stats-seaslug': {t: 1, v: 245, s: 'seaslug', photos: {}, conf: {'seaslug:genus:A|seaslug:genus:B': [1, 1]}, gd: {}},
  // the fish's and the sea slugs' switches (steps 6b, 6a) have moved this device's stores already: they are in the scheme above
  // and marked, so they are the stores the corals' move leaves byte for byte
  'reefid-ids-moved': ['fish', 'seaslug']
});
// the corals' stores, the ones the move must leave with no bare genus name
const CORAL = [
  'reefid-sync-coral-progress',
  'reefid-sync-coral-intro',
  'reefid-sync-coral-custom',
  'reefid-sync-coral-wink',
  'reefid-pending',
  'reefid-log0',
  'reefid-anon-queue',
  'reefid-acked',
  'reefid-photo-stats',
  'reefid-anon-base',
  'reefid-account'
];
// the stores of the other subjects: byte for byte
const OTHERS = [
  'reefid-sync-fish-progress',
  'reefid-sync-fish-intro',
  'reefid-sync-fish-custom',
  'reefid-sync-fish-wink',
  'reefid-fish-pending',
  'reefid-photo-stats-fish',
  'reefid-sync-seaslug-progress',
  'reefid-sync-seaslug-intro',
  'reefid-sync-seaslug-custom',
  'reefid-seaslug-pending',
  'reefid-photo-stats-seaslug'
];

// The fields that hold a name, never a unit (a name typed, a taxon, the species shown, the account's own name): not scanned.
const NAMEFIELDS = ['tn', 'ta', 'sp', 'ty', 'name'];
// A unit of the old form: a genus name of the corals' data, bare. (A bare word is told from a unit by being one of these; the
// scheme's ids carry colons.)
const old = id => NAMES.has(id);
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
      if (!NAMEFIELDS.includes(k)) leftOver(v[k], where + '.' + k, out);
    });
  return out;
}
// the corals' part of a store that also holds the other subjects' (a queue, the sign-in record)
function coralPart(k, v) {
  const mine = a => a && (a.s === 'coral' || !a.s);
  if (Array.isArray(v)) return v.filter(mine);
  if (k === 'reefid-acked') return {...v, L: v.L.filter(x => mine(x[1])), r: v.r.filter(x => mine(x[1]))};
  if (k === 'reefid-account')
    return {
      ...v,
      log: v.log.filter(mine),
      fbase: 0,
      sbase: 0,
      name: 0,
      sd: {...v.sd, d: {...v.sd.d, 'reefid-sync-fish-progress': 0, 'reefid-sync-seaslug-progress': 0}}
    };
  return v;
}
// A value with every unit of the scheme given back its bare name, in keys, in the halves of a pair and of a list, and inside
// the JSON texts: what the move did not change is the state as it was.
const back = v => {
  const one = x => (/^coral:genus:/.test(x) ? C.idDown(x) : x),
    str = s => {
      if (/^\s*[[{]/.test(s))
        try {
          return JSON.stringify(back(JSON.parse(s)));
        } catch (e) {}
      return s
        .split('|')
        .map(a => a.split(' ').map(one).join(' '))
        .join('|');
    };
  if (typeof v === 'string') return str(v);
  if (Array.isArray(v)) return v.map(back);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [str(k), back(x)]));
  return v;
};
const jtext = v => JSON.stringify(JSON.parse(JSON.stringify(v)));

test('the scan sees the bare names of a state not moved (it would find the misses)', () => {
  const d = device(stored());
  const left = [];
  for (const k of CORAL) leftOver(coralPart(k, d.get(k)), k, left);
  assert.ok(left.length >= 90, 'the scan finds the bare names of an old state: ' + left.length);
  for (const k of CORAL)
    assert.ok(
      left.some(x => x.startsWith(k)),
      k + ' is scanned'
    );
  // and it skips the names a record holds beside the units
  assert.ok(!left.some(x => /\.(tn|ta|sp|ty)\b/.test(x)));
});

test('after the move no bare genus name is left in any coral store: the scan of every string and key (the closing scan, A10)', () => {
  const d = device(stored());
  const others = Object.fromEntries(OTHERS.map(k => [k, d.raw(k)]));
  d.start();
  assert.ok(d.moved(CS), 'marked done');
  assert.deepStrictEqual(d.get('reefid-ids-moved'), ['fish', 'seaslug', 'coral'], 'the others’ marks kept, the corals’ added');
  const left = [];
  for (const k of CORAL) leftOver(coralPart(k, d.get(k)), k, left);
  assert.deepStrictEqual(left, [], 'bare names left after the move');
  // every coral store holds the scheme’s ids
  for (const k of CORAL) assert.ok(d.raw(k).includes('coral:genus:'), k + ' holds the scheme’s ids');
  // the fish’s and the sea slugs’ stores, byte for byte
  for (const k of OTHERS) assert.strictEqual(d.raw(k), others[k], k);
  // the queues also hold the other subjects’ answers: as they were
  const q = d.get('reefid-log0');
  assert.deepStrictEqual(
    q.map(a => a.id),
    ['a1', 'a2', 'a3', 'a4', 'a5', 's1', 'f1']
  );
  assert.deepStrictEqual([q[5], q[6]], [log[5], log[6]], 'the sea slugs’ and the fish’s answers as they were');
  // every kept question, as the game builds it (quiz.js pendBuild): its units known, the key of a pair’s duel the page it opens
  const P = d.get('reefid-pending');
  assert.deepStrictEqual(Object.keys(P).sort(), [
    'quiz',
    'quiz-again',
    'quiz-custom|play',
    'quiz-duel',
    'quiz-duel|coral:genus:Montipora|coral:genus:Porites',
    'quiz-look',
    'quiz-type'
  ]);
  assert.deepStrictEqual(P['quiz-again'].pr, [up(G[1]), up(G[0])]);
  assert.deepStrictEqual(P['quiz-look'].pr, [up(G[2]), up(G[0])]);
  assert.deepStrictEqual(P['quiz-custom|play'].c, G.map(up));
  assert.deepStrictEqual(
    [P.quiz.sh, P.quiz.kind, P.quiz.k],
    [PH, 'which', 1],
    'the rest of a record kept (the photos, the game, the question’s number)'
  );
  assert.strictEqual(P['quiz-type'].ty, 1);
});

test('nothing lost: the old state mapped back is the new state, the device-only facts among it (A10)', () => {
  const before = stored(),
    d = device(before);
  d.start();
  const P = d.get('reefid-sync-coral-progress');
  assert.deepStrictEqual(Object.keys(P).sort(), ['_basics', '~level', ...[BON, ...G.slice(0, 2), MIL].map(up)].sort());
  assert.deepStrictEqual(
    ['dd', 'dl', 'ro', 'cor', 'ex', 'mx'].map(f => P[up(G[0])][f]),
    [4, 1700000000000, 1, 2, {k: 3}, 1],
    'an exam passed, the days answered, the learned mark, the rest: kept'
  );
  assert.deepStrictEqual(P[up(G[0])].conf, {[up(G[1])]: 2});
  assert.deepStrictEqual(P[up(G[0])].off, {[up(G[2])]: 3});
  assert.deepStrictEqual(P[up(G[1])].fo, {[up(G[0])]: 2});
  assert.deepStrictEqual(P[up(BON)].conf, {[up(MIL)]: 1});
  assert.deepStrictEqual(P['~level'], progress['~level'], 'the level is no unit: kept');
  assert.strictEqual(P._basics, 1, 'a feat is no unit: kept');
  for (const k of [
    'reefid-sync-coral-progress',
    'reefid-sync-coral-intro',
    'reefid-sync-coral-custom',
    'reefid-sync-coral-wink',
    'reefid-pending',
    'reefid-anon-base',
    'reefid-photo-stats'
  ])
    assert.deepStrictEqual(back(d.get(k)), JSON.parse(JSON.stringify(before[k])), k + ' mapped back is the state as it was');
  assert.deepStrictEqual(d.get('reefid-sync-coral-intro'), {[up(G[0])]: [3, 1, 1000, 's', 3], [up(MIL)]: [2, 0, 900, 's', 1]});
  assert.deepStrictEqual(d.get('reefid-sync-coral-custom'), {g: [up(G[0]), up(G[1]), up(BON)], t: 5});
  assert.deepStrictEqual(d.get('reefid-sync-coral-wink'), {[up(G[0])]: 210});
  // the queues: each answer once, the corals’ in the scheme, a mode’s suffixes and the names beside the units as they were
  const q = d.get('reefid-log0'),
    L = q.slice(0, 5);
  assert.strictEqual(q[0].g, up(G[0]));
  assert.deepStrictEqual([q[0].m, q[0].ch], ['quiz|c', [G[0], G[1], G[2]].map(up).join(' ')]);
  assert.strictEqual(q[1].m, `quiz-duel|${up(G[1])}|${up(G[2])}`);
  assert.deepStrictEqual(q[1].of, [
    ['t', up(G[1]), 'x'],
    ['c', up(G[2]), 's'],
    ['r', 'genus', 'names']
  ]);
  assert.deepStrictEqual(
    [q[2].g, q[2].a, q[2].m, q[2].ch, q[2].ty, q[2].tn, q[2].ta, q[2].sp],
    [up(G[0]), up(G[0]), 'quiz|t', '', 'acropora', 'Acropora', 'Acropora', 'Acropora hyacinthus'],
    'a typed answer: the unit read in the scheme, the text and the names as sent'
  );
  assert.deepStrictEqual([q[3].a, q[3].m], ['', 'quiz|k3|d'], '"I don’t know" is no unit');
  assert.deepStrictEqual(
    [q[4].g, q[4].a, q[4].m, q[4].ch],
    [up(MIL), up(BON), MODE, `${up(MIL)} ${up(BON)}`],
    'every suffix of a mode is a word, never a unit'
  );
  assert.deepStrictEqual(q[4].of, [['c', up(BON), 's']]);
  assert.deepStrictEqual(
    L.map(a => back(a)),
    log.slice(0, 5).map(a => JSON.parse(JSON.stringify(a))),
    'the queue mapped back is the queue as it was'
  );
  const ak = d.get('reefid-acked');
  assert.strictEqual(ak.L[0][1].g, up(G[0]));
  assert.strictEqual(ak.r[0][1].m, q[1].m);
  assert.deepStrictEqual([ak.n, ak.u, ak.r[0][0]], ['ana', 'https://x/exec', 1700000000000]);
  const acc = d.get('reefid-account');
  assert.deepStrictEqual(acc.log, q);
  assert.deepStrictEqual(Object.keys(acc.base).sort(), Object.keys(P).sort(), 'the baseline in the scheme: nothing counts twice');
  assert.ok(C.sameText(acc.pending, JSON.stringify(P)), 'the text of a send on its way, as the sheet will say it');
  assert.deepStrictEqual(acc.fbase, before['reefid-account'].fbase);
  assert.deepStrictEqual(acc.sbase, before['reefid-account'].sbase);
  const sd = acc.sd.d;
  for (const k of ['reefid-sync-coral-progress', LEG('coral-progress')])
    assert.deepStrictEqual(Object.keys(JSON.parse(sd[k])).sort(), Object.keys(P).sort(), k + ': the copy, under both names');
  for (const k of ['reefid-sync-coral-intro', LEG('coral-intro')]) assert.deepStrictEqual(Object.keys(JSON.parse(sd[k])), [up(G[0])], k);
  assert.deepStrictEqual(JSON.parse(sd['reefid-sync-coral-custom']).g, [up(G[0]), up(BON)]);
  assert.strictEqual(
    sd['reefid-sync-coral-quiz'],
    before['reefid-account'].sd.d['reefid-sync-coral-quiz'],
    'a store with no unit: as it was'
  );
  assert.strictEqual(sd['reefid-sync-fish-progress'], before['reefid-account'].sd.d['reefid-sync-fish-progress']);
  assert.strictEqual(sd['reefid-sync-seaslug-progress'], before['reefid-account'].sd.d['reefid-sync-seaslug-progress']);
  assert.strictEqual(acc.srv, 3);
  assert.deepStrictEqual([acc.name, acc.pin], ['Ana', '1234'], 'the account’s own name is no unit');
  // the anonymous base and the statistics kept from the sheet
  assert.deepStrictEqual(d.get('reefid-anon-base'), {[up(G[0])]: {ok: 1, ko: 0}});
  const st = d.get('reefid-photo-stats');
  assert.deepStrictEqual(Object.keys(st.gd), [up(G[0]), up(MIL)]);
  assert.deepStrictEqual([st.photos['acropora-medium-1'][4], st.photos['montipora-wide-2'][4]], [up(G[0]), up(G[1])]);
  assert.deepStrictEqual(Object.keys(st.conf), [up(G[0]) + '|' + up(G[1])]);
  assert.deepStrictEqual([st.mem, st.fmt], [[0, 0.1], {k4: 0}], 'the photos’ memory and formats are no unit’s: kept');
});

test('moved once: marked in reefid-ids-moved beside the others’, and an old state found later is never read (rule W3, Pierre 2026-12-01 13:48)', () => {
  const d = device(stored());
  d.start();
  const moved = d.raw('reefid-sync-coral-progress');
  d.start();
  assert.strictEqual(d.raw('reefid-sync-coral-progress'), moved, 'a second start moves nothing');
  // an old-form record that turns up afterwards (another tab, an old app’s save): left as it is, not read
  d.localStorage.setItem('reefid-sync-coral-progress', JSON.stringify({Porites: rec(1, 0)}));
  d.localStorage.setItem('reefid-log0', JSON.stringify([entry('z9', G[0], G[1])]));
  d.localStorage.setItem('reefid-sync-coral-wink', JSON.stringify({[G[0]]: 1}));
  d.start();
  assert.deepStrictEqual(Object.keys(d.get('reefid-sync-coral-progress')), ['Porites'], 'the old form is no longer moved');
  assert.strictEqual(d.get('reefid-log0')[0].g, G[0]);
  assert.deepStrictEqual(d.get('reefid-sync-coral-wink'), {[G[0]]: 1});
  // a device with nothing stored is marked done at its first start: it has nothing to move
  const e = device({});
  e.start();
  assert.deepStrictEqual(e.get('reefid-ids-moved'), ['coral', 'fish', 'seaslug']);
  // a device that moved nothing: all three, in the registry's order
  const b = device(stored());
  b.localStorage.removeItem('reefid-ids-moved');
  b.start();
  assert.deepStrictEqual(b.get('reefid-ids-moved'), ['coral', 'fish', 'seaslug']);
  // and the corals’ device read as the engine reads a moved one: no old form is read from it
  assert.strictEqual(C.unitIn(CS, 'Acropora', undefined, false), 'Acropora');
  const o = {Acropora: rec(1, 0)};
  assert.strictEqual(C.renameUnits(CS, o, false), o);
});

test('a store that cannot be written leaves the corals unmarked, and the next start finishes it', () => {
  const d = device(stored(), ['reefid-sync-coral-wink']);
  d.start();
  assert.ok(!d.moved(CS), 'not marked: a store still holds an old name');
  assert.deepStrictEqual(d.get('reefid-ids-moved'), ['fish', 'seaslug']);
  assert.deepStrictEqual(Object.keys(d.get('reefid-sync-coral-wink')), [G[0]], 'the one that could not stays as it was, nothing lost');
  assert.ok(!leftOver(d.get('reefid-sync-coral-progress')).length, 'the stores that could be written are moved');
  d.refuse.clear();
  d.start();
  assert.ok(d.moved(CS));
  assert.deepStrictEqual(Object.keys(d.get('reefid-sync-coral-wink')), [up(G[0])]);
});

test('the app and the sync call the engine as this test does', () => {
  assert.match(app, /const moving = !!\(S\.renamed && S\.renamed\.scheme\) && !idsMoved\(store, S\);/);
  assert.match(app, /if \(moving\) moveJobs\(store, unitJobs\(S\), true\);/);
  assert.match(sync, /idsMove\(store, \{log0: LOG0, anonq: ANONQ, acked: ACKED\.KEY, anonBase: ANONB, account: 'reefid-account'\}\);/);
  // the copy that reaches the app from the sheet (a merge, a sign-in) is mapped once, whole, before anything reads it
  assert.match(sync, /const unitsOfCopy = d => idCopy\(d, \(id, sid\) => unitIn\(subjectOf\(sid\), id\), idSwitchedList\(\)\);/);
  // the corals’ statistics ask for the scheme like every subject’s (idform on the plain ?stats=1 too)
  assert.ok(sync.includes('?stats=1&av=${appVer()}${me}${idformParam()}'), 'loadStats names the subjects held in the scheme');
  // the content the app reads is mapped when it comes in: data.json, the draft’s candidates, the curation
  assert.ok(app.includes("const rawIn = d => (d && typeof d === 'object' ? idsOfFile(d, 'data.json', true) : d);"));
  assert.ok(app.includes('const d = rawIn(d0);') && app.includes('RAW = rawIn(d);'), 'both places RAW is set');
  assert.ok(app.includes('g = unitIn(FLAT, g0)'), 'the draft’s candidates by genus name');
  assert.ok(app.includes('CUR = curIn(c);'));
});

// Every store a subject keeps on a device and that travels in the account’s saved copy (sync.js, the list of what a sign-out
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
    basics: 'the basics module’s record: steps and checks, no genus',
    'allmet-c3': 'a time',
    'allmet-beyond': 'a time',
    'allmet-all': 'a time',
    'phase-juvenile': 'a time',
    'phase-phase': 'a time',
    mim: 'the pairs shown, by the pair’s id (M1)',
    pulse: 'the one-tap question’s pacing: counts and times'
  };
  assert.ok(
    /\.\.\.\['progress', 'quiz', 'reset', 'intro', 'intro-offer', 'rv', 'st', 'start', 'wink', 'custom'\]/.test(sync),
    'sync.js clears the stores this test names'
  );
  assert.ok(/\.\.\.\['hold', 'comeback', 'custom-left', 'basics', 'pending'\]/.test(sync));
  const jobs = C.unitJobs(CS).map(([k]) => k);
  for (const [k, what] of Object.entries(NAMED))
    if (what === 'moved')
      assert.ok(
        jobs.some(j => j.endsWith(k)),
        k + ' is in unitJobs'
      );
  assert.strictEqual(jobs.length, Object.values(NAMED).filter(x => x === 'moved').length, 'unitJobs names no store this list lacks');
  // the corals’ own keys: the progress, the cards, the custom list under the travelling prefix, the pending question on the device
  assert.deepStrictEqual(jobs.slice(0, 3), ['reefid-sync-coral-progress', 'reefid-sync-coral-intro', 'reefid-sync-coral-custom']);
  assert.ok(jobs.includes('reefid-pending'));
  // and every per-subject name the source reads or writes is in the list (a store added later is met here)
  const src = ['app.js', 'model.js', 'quiz.js', 'learn.js', 'progress.js', 'sync.js', 'home.js', 'live.js'].map(text).join('\n');
  const used = [...src.matchAll(/(?:sKey|sDev|subjKey|subjDev)\([^)]*?'([a-z0-9-]+)'\)/g)].map(m => m[1]);
  for (const k of new Set(used))
    assert.ok(k in NAMED, `a store "${k}" the source names is not in the closed list: moved, or holds no unit id?`);
  // The stores of the app that are no subject’s hold no unit either, or the sheet translates what they carry:
  const GLOBAL = {
    'reefid-reports': 'the report queue: a report’s units are translated on receipt (the sheet’s idReport), the reports sent soon',
    'reefid-evq':
      'the events queue: page keys of what was done, a log never read back as a unit; the pages summary keeps the genus sheets by name as the address spells them (core.js PAGES.GENUS), as sync.js pvGenus reads them',
    'reefid-board-trees': 'the checksums of the leaderboard trees sent',
    'reefid-sync-ach': 'achievement ids and their times',
    'reefid-mx-lost': 'learned marks taken away: never written while MXL.QUIET (model.js), moved by no subject',
    'reefid-ach-new': 'achievement ids',
    'reefid-ach-old': 'achievement ids',
    'reefid-recalc': 'a note id'
  };
  const quiet = /const MXL = \{KEY: 'reefid-mx-lost', QUIET: true\};/.test(text('model.js'));
  assert.ok(quiet, 'MXL.QUIET keeps reefid-mx-lost unwritten, as for the other subjects’ switches');
  for (const k of Object.keys(GLOBAL)) assert.ok(src.includes(`'${k}'`) || src.includes(k), k + ' is a store of the app');
});

// ---- part 2: the content, the curation, the calibration set ----

const NEWD = C.idsOfFile(RAW.d, 'data.json', true);
const NEWC = C.idsOfFile(RAW.cur, 'curation.json', true);

// every path a unit's bare name is met at in data.json: when the data gains another, this list fails and says which
const UNIT_PATHS = [
  '$.gen.{unit key}',
  '$.gen.{unit}.look[]',
  '$.gen.{unit}.lsrc.{unit key}',
  '$.gen.{unit}.ap.{unit key}',
  '$.gen.{unit}.apsrc.{unit key}',
  '$.gen.{unit}.root.warn[][]',
  '$.x.gen.{unit key}',
  '$.x.gen.{unit}.look[]',
  '$.x.gen.{unit}.lsrc.{unit key}',
  '$.x.gen.{unit}.ap.{unit key}',
  '$.x.gen.{unit}.apsrc.{unit key}',
  '$.x.leaf.{k}[]',
  '$.course.{unit key}',
  '$.cand.{unit key}',
  '$.cmp[].g[]',
  '$.key[].leaves[].g[]',
  '$.x.groups[].leaves[].g[]'
];
// the fields that hold a name, not a unit, and may equal one: a photo's taxon and its confirmed taxon (ct,
// docs/decisions/2026-12-09-taxon-counts-when-confirmed.md), never mapped (and the name a mapped record carries, which
// is its old key)
const NAME_PATHS = [/\.t$/, /\.ct$/, /\.name$/];
function pathsOf(d) {
  const found = new Set();
  const walk = (v, p) => {
    if (typeof v === 'string') {
      if (NAMES.has(v) && !NAME_PATHS.some(re => re.test(p))) found.add(p);
    } else if (Array.isArray(v)) v.forEach(x => walk(x, p + '[]'));
    else if (v && typeof v === 'object')
      Object.keys(v).forEach(k => {
        const isUnit = NAMES.has(k);
        if (isUnit) found.add(p + '.{unit key}');
        walk(v[k], p + '.' + (isUnit ? '{unit}' : /^[A-Z][0-9]$/.test(k) && p === '$.x.leaf' ? '{k}' : k.length > 14 ? '{k}' : k));
      });
  };
  walk(d, '$');
  return found;
}

test('data.json read as the scheme’s: every unit spelt coral:genus:Name, the name on its record, the file as it was when mapped back', () => {
  assert.notStrictEqual(NEWD, RAW.d);
  const G0 = Object.keys(RAW.d.gen),
    X0 = Object.keys(RAW.d.x.gen);
  assert.deepStrictEqual(Object.keys(NEWD.gen), G0.map(up), 'the slate’s genera, in the same order');
  assert.deepStrictEqual(Object.keys(NEWD.x.gen), X0.map(up), 'the extra genera, in the same order');
  Object.entries(NEWD.gen).forEach(([id, r], i) => {
    const p = C.idParts(id);
    assert.ok(p && p.subject === 'coral' && p.rank === 'genus', id);
    assert.strictEqual(r.name, G0[i], 'the record carries its name');
  });
  Object.entries(NEWD.x.gen).forEach(([id, r], i) => assert.strictEqual(r.name, X0[i], id));
  // the references moved with the units
  assert.deepStrictEqual(NEWD.gen[up('Acropora')].look, RAW.d.gen.Acropora.look.map(up), 'a look-alike list');
  assert.deepStrictEqual(Object.keys(NEWD.gen[up('Acropora')].lsrc), Object.keys(RAW.d.gen.Acropora.lsrc).map(up), 'a source map');
  assert.deepStrictEqual(Object.keys(NEWD.gen[up('Acropora')].ap), Object.keys(RAW.d.gen.Acropora.ap).map(up), 'the tell-apart lines');
  assert.deepStrictEqual(NEWD.cmp[0].g, RAW.d.cmp[0].g.map(up), 'a compare slide’s genera');
  assert.deepStrictEqual(NEWD.key[0].leaves[0].g, RAW.d.key[0].leaves[0].g.map(up), 'a leaf of the Coral ID Key');
  assert.deepStrictEqual(Object.keys(NEWD.course), Object.keys(RAW.d.course).map(up));
  assert.deepStrictEqual(Object.keys(NEWD.cand), Object.keys(RAW.d.cand).map(up));
  // not moved: a photo’s taxon (a name), the sentences, the texts
  const [cg, ph] = Object.entries(RAW.d.gen).flatMap(([n, g]) =>
    Object.values(g.views).flatMap(L => L.filter(p => NAMES.has(p.t)).map(p => [n, p]))
  )[0];
  assert.ok(NAMES.has(ph.t), 'a photo’s taxon can be a genus name');
  assert.ok(
    Object.values(NEWD.gen[up(cg)].views)
      .flat()
      .some(p => p.f === ph.f && p.t === ph.t),
    'a taxon is a name: kept'
  );
  assert.deepStrictEqual(NEWD.terms, RAW.d.terms);
  assert.deepStrictEqual(NEWD.spell, RAW.d.spell);
  assert.deepStrictEqual(NEWD.tips, RAW.d.tips);
  assert.deepStrictEqual(NEWD.gen[up('Acropora')].crit, RAW.d.gen.Acropora.crit);
  // the round trip is the file (the names the records gained aside): idDown on the scheme’s ids
  const names = new Set(Object.keys(NEWD.gen).concat(Object.keys(NEWD.x.gen)));
  const strip = d => {
    const o = JSON.parse(JSON.stringify(d));
    [o.gen, o.x.gen].forEach(Gx => Object.values(Gx).forEach(r => delete r.name));
    return o;
  };
  assert.deepStrictEqual(strip(C.idsFlat(NEWD, names, C.idDown)), RAW.d, 'a round trip is the file');
  assert.strictEqual(C.idsOfFile(NEWD, 'data.json', true), NEWD, 'idempotent: the very same file');
  // a file with a name already on a record keeps it
  const named = {gen: {A: {name: 'Mine'}}, x: {gen: {}}};
  assert.strictEqual(C.idsOfFile(named, 'data.json', true).gen['coral:genus:A'].name, 'Mine');
});

test('every place a genus name is met in data.json is one the scheme’s mapping covers (the list is closed)', () => {
  const found = pathsOf(RAW.d),
    unitPaths = new Set(UNIT_PATHS);
  const unknown = [...found].filter(p => !unitPaths.has(p) && !/^\$\.x\.leaf\.\{k\}\[\]$/.test(p));
  assert.deepStrictEqual(unknown, [], 'a place a name is met that this list does not cover: map it, or it is a name (NAME_PATHS)');
  // and after the mapping no bare name is left at a unit’s place
  const left = [...pathsOf(NEWD)];
  assert.deepStrictEqual(left, [], 'no bare genus name left in the mapped file, but the names (a taxon)');
});

test('the curation’s coral part (genera, mont, the content editor’s nodes and pairs, a keyed slot) reads in the scheme: a published edit still applies (A1)', () => {
  assert.notStrictEqual(NEWC, RAW.cur);
  assert.deepStrictEqual(Object.keys(NEWC.genera), Object.keys(RAW.cur.genera).map(up));
  assert.deepStrictEqual(
    Object.keys(NEWC.mont),
    Object.keys(RAW.cur.mont).map(k => k.split('|').map(up).join('|'))
  );
  assert.deepStrictEqual(NEWC.genera[up('Acropora')], RAW.cur.genera.Acropora, 'a record is kept as it is');
  // the members keyed by photo or report stay
  for (const k of ['quality', 'gf', 'exclude', 'flag', 'seen', 'crop', 'auto', 'reps']) assert.deepStrictEqual(NEWC[k], RAW.cur[k], k);
  assert.deepStrictEqual(NEWC.fish, C.idsOfFile(RAW.cur, 'curation.json', true).fish);
  // the content editor’s edits: a node of a genus, a keyed slot (lsrc/<other genus>), a pair
  const cur = {
    content: {
      nodes: {
        Acropora: {
          plain: {v: 'x', was: RAW.d.gen.Acropora.plain, t: 1, by: 'ed'},
          'lsrc/Montipora': {v: 'My words', was: RAW.d.gen.Acropora.lsrc.Montipora, t: 1, by: 'ed'}
        }
      },
      pairs: {'Acropora|Anacropora': {v: null, was: 1, t: 1, by: 'ed'}}
    },
    genera: {Acropora: {ok: 1}},
    mont: {'Acropora|Cyphastrea': {v: 'medium'}}
  };
  const got = C.idsOfFile(cur, 'curation.json', true);
  assert.deepStrictEqual(Object.keys(got.content.nodes), [up('Acropora')]);
  assert.deepStrictEqual(
    Object.keys(got.content.nodes[up('Acropora')]),
    ['plain', 'lsrc/' + up('Montipora')],
    'the unit after the slash moves'
  );
  assert.deepStrictEqual(Object.keys(got.content.pairs), [up('Acropora') + '|' + up('Anacropora')]);
  assert.deepStrictEqual(Object.keys(got.mont), [up('Acropora') + '|' + up('Cyphastrea')]);
  assert.strictEqual(C.idsOfFile(got, 'curation.json', true), got, 'idempotent: the very same file');
  // the edit is in force on the mapped data: not an orphan, and applied
  const L = C.contentEntries(CS, NEWD, C.contentOf(got, CS));
  assert.deepStrictEqual(
    L.map(x => [x.node, x.slot, x.state]).sort(),
    [
      [up('Acropora'), 'lsrc/' + up('Montipora'), 'fresh'],
      [up('Acropora'), 'plain', 'fresh']
    ].sort(),
    'not an orphan'
  );
  assert.strictEqual(C.contentApply(CS, NEWD, got).gen[up('Acropora')].lsrc[up('Montipora')], 'My words', 'in force');
  // the sheet’s reading (the others through idIn too) gives the same coral part
  assert.deepStrictEqual(C.idsOfFile(RAW.cur, 'curation.json').genera, NEWC.genera);
  assert.deepStrictEqual(C.idsFlatCur(NEWC, C.idDown).genera, RAW.cur.genera, 'a round trip is the file');
});

// Found in review (Codex, 3bc5cbe): a "Not this → another genus" transfer names its destination as a VALUE (genera[g].out
// {photo: genus | 'cmp'}), which a conversion of the keys alone left bare, so applyCuration dropped the photo instead of
// moving it. The proof is on the real files: every genus's photos after applyCuration, with the transfers of the published
// curation (none today) and one made-up transfer out of every genus (a photo of each place: view, more, course, candidate,
// and one to the comparison images), are the same before and after the switch, under the id mapping.
test('curation: every genus’s photos after applyCuration are the same before and after the switch, every “Not this” transfer included', () => {
  const clone = x => JSON.parse(JSON.stringify(x)),
    names = Object.keys(RAW.d.gen),
    cur = clone(RAW.cur);
  cur.genera = cur.genera || {};
  let made = 0;
  names.forEach((n, i) => {
    const g = RAW.d.gen[n],
      to = names[(i + 1) % names.length],
      to2 = names[(i + 2) % names.length],
      first = L => (Array.isArray(L) && L[0] ? L[0].f : null),
      views = ['wide', 'medium', 'macro'].map(v => first((g.views || {})[v])).filter(Boolean),
      more = ['wide', 'medium', 'macro'].map(v => first((g.more || {})[v])).filter(Boolean),
      mine = {};
    const put = (f, dest) => {
      if (f && !mine[f] && !(cur.exclude || {})[f]) {
        mine[f] = dest;
        made++;
      }
    };
    put(views[0], to);
    put(views[1], 'cmp');
    put(more[0], to2);
    put(first((RAW.d.course || {})[n]), to);
    put(first((RAW.d.cand || {})[n]), to2);
    cur.genera[n] = {...(cur.genera[n] || {}), out: {...((cur.genera[n] || {}).out || {}), ...mine}};
  });
  assert.ok(made > names.length, 'the made-up transfers cover every place a photo is');
  const sig = (d, k) => {
    const g = d.gen[k];
    const fs = L => (L || []).map(p => p.f);
    return {
      views: Object.fromEntries(Object.entries(g.views || {}).map(([v, L]) => [v, fs(L)])),
      more: Object.fromEntries(Object.entries(g.more || {}).map(([v, L]) => [v, fs(L)])),
      feat: g.feat || null,
      cover: g.coverP ? g.coverP.f : null,
      levels: g.levels || null,
      course: (d.course[k] || []).map(p => [p.f, p.v]),
      cand: fs((d.cand || {})[k])
    };
  };
  const run = (data, curation) => {
    const d = clone(data);
    C.applyCuration(d, curation);
    return d;
  };
  const before = run(RAW.d, cur),
    after = run(NEWD, C.idsOfFile(cur, 'curation.json', true));
  names.forEach(n => assert.deepStrictEqual(sig(after, up(n)), sig(before, n), n + ': its photos after applyCuration'));
  // the comparison images: the same photos, each for the genera it came from, in the scheme's spelling
  const cmp = d => (d.cmp || []).map(p => [p.f, (p.g || []).map(x => (NAMES.has(x) ? up(x) : x))]);
  assert.deepStrictEqual(cmp(after), cmp(before), 'the comparison images');
  // the test is not vacuous: photos did move to another genus, and out of the published curation's own transfers (none today) too
  const moved = names.filter(n => sig(before, n).views.wide.length !== (RAW.d.gen[n].views.wide || []).length);
  assert.ok(moved.length > 10, 'transfers changed the lists');
  // a transfer’s destination is mapped, 'cmp' stays, the photo's key too
  const k = names.find(n => cur.genera[n].out && Object.values(cur.genera[n].out).includes('cmp'));
  const got = C.idsOfFile(cur, 'curation.json', true),
    out = got.genera[up(k)].out;
  assert.ok(Object.values(out).includes('cmp'), "'cmp' stays");
  assert.ok(
    Object.values(out).every(v => v === 'cmp' || /^coral:genus:/.test(v)),
    'a destination is a unit of the scheme'
  );
  assert.strictEqual(C.idsOfFile(got, 'curation.json', true).genera[up(k)].out, out, 'idempotent');
  // the sheet's reading (the others through idIn too) agrees, and the round trip is the file
  assert.deepStrictEqual(C.idsOfFile(cur, 'curation.json').genera, got.genera);
  assert.deepStrictEqual(C.idsFlatCur(got, C.idDown).genera, cur.genera, 'a round trip is the file');
});

// Found in review (Codex, 3bc5cbe): tools/learnsim.js --truth file.json carries its genus offsets (gd) keyed by the genus names,
// which the app's units no longer are. The truth is read in the app's form where play() takes it (an older app has no unitIn).
test('learnsim --truth: the file’s genus offsets are read in the app’s units, an older app keeps the names', () => {
  // (the one statement of play() that reads the truth, run on its own: learnsim needs a browser, so it cannot be imported; it is
  // found by its text, and the test fails at once when it is not, as tests/block.js would, which the block ratchet forbids here)
  const vm = require('vm'),
    src = text('tools/learnsim.js'),
    found = /const truth =\n[^;]*;\n/.exec(src);
  assert.ok(found && src.indexOf(found[0]) === src.lastIndexOf(found[0]), 'play() reads cfg.truth through one `const truth =` statement');
  const code = found[0];
  const run = ctx => vm.runInNewContext(`const truth0 = T0;\n${code}\ntruth`, ctx);
  const T0 = {photos: {'a-1': 0.5}, gd: {Acropora: 1.5, Porites: -0.5}, sd: 0.4};
  const got = run({T0, unitIn: C.unitIn, SUBJ: CS});
  // (made in another realm: compared as plain objects)
  const plain = o => JSON.parse(JSON.stringify(o));
  assert.deepStrictEqual(plain(got.gd), {[up('Acropora')]: 1.5, [up('Porites')]: -0.5});
  assert.deepStrictEqual(plain(got.photos), T0.photos);
  assert.strictEqual(got.sd, 0.4);
  // a truth already in the scheme stays, a truth with no gd is as it is
  assert.deepStrictEqual(plain(run({T0: {gd: {[up('Acropora')]: 2}}, unitIn: C.unitIn, SUBJ: CS}).gd), {[up('Acropora')]: 2});
  const nogd = {photos: {}};
  assert.strictEqual(run({T0: nogd, unitIn: C.unitIn, SUBJ: CS}), nogd);
  // an older app (--root): no unitIn, the names are its units
  assert.strictEqual(run({T0, SUBJ: CS}), T0);
  // the --met table finds a genus by its name among the app's units
  assert.ok(/metOf = \(r, g\) =>/.test(src) && src.includes("u.split(':').pop() === g"), '--met names a genus, metAt is keyed by units');
});

test('the slate, the benthic genus and the bonus genera are the same set in the scheme (core.js slateOf, gameOf, flatUnits)', () => {
  assert.deepStrictEqual(C.slateOf(NEWD), C.slateOf(RAW.d).map(up));
  assert.deepStrictEqual(C.gameOf(NEWD), C.gameOf(RAW.d).map(up));
  assert.deepStrictEqual(C.flatUnits(C.BENTHIC), C.BENTHIC.map(up));
  assert.deepStrictEqual(C.flatUnits(C.BONUS), C.BONUS.map(up));
  assert.ok(C.slateOf(NEWD).includes(up('Millepora')) && C.gameOf(NEWD).includes(up('Isopora')));
  // the tools and the admin read data.json bare: the lists give bare names there
  assert.ok(C.slateOf(RAW.d).includes('Millepora'));
});

test('the calibration set is rewritten in the scheme (tools/calibset.js): every genus it keys is a unit of the scheme, its photos untouched', () => {
  const K = Object.keys(RAW.cal.coral);
  assert.ok(K.length > 20);
  // the file is read by the app through its photos alone (model.js setFiles), the units only name them
  for (const k of K) {
    const p = C.idParts(k);
    assert.ok(p && p.subject === 'coral' && p.rank === 'genus' && NAMES.has(C.idDown(k)), k + ' is a genus of the scheme');
  }
  assert.strictEqual(Object.values(RAW.cal.coral).flat().length, 50, 'its 50 photos');
  // the tool reads it as the names (docIn) and writes it back the same: the file is what the rule gives
  const T = require('../tools/calibset.js');
  assert.deepStrictEqual(Object.keys(T.docIn(RAW.cal).coral), K.map(C.idDown), 'read as the names the rule computes in');
  assert.deepStrictEqual(
    T.docIn(RAW.cal),
    T.docIn({...RAW.cal, coral: Object.fromEntries(Object.entries(RAW.cal.coral).map(([k, v]) => [C.idDown(k), v]))}),
    'either form is the same set'
  );
});

// ---- part 3: the engine ----

test('idUp: a bare coral name is the scheme’s unit; any other word is not, whatever its spelling would make of it (the flat rule)', () => {
  assert.strictEqual(up('Acropora'), 'coral:genus:Acropora');
  assert.strictEqual(up('coral:genus:Acropora'), 'coral:genus:Acropora', 'idempotent');
  for (const w of [
    'quiz',
    'c',
    'd',
    'h',
    'x',
    'sc',
    'so',
    'k2',
    'play',
    't',
    '',
    '~level',
    '_basics',
    'quiz-duel',
    'f:Damselfishes',
    'seaslug:genus:A'
  ])
    assert.strictEqual(up(w), w, JSON.stringify(w));
  // every genus of the data has its id, one to one, and idDown is the inverse
  const ids = [...NAMES].map(up);
  assert.strictEqual(new Set(ids).size, NAMES.size);
  for (const n of NAMES) {
    assert.ok(/^[A-Z]/.test(n), n + ': a genus name starts with a capital, the flat rule’s shape');
    assert.strictEqual(C.idDown(up(n)), n);
    assert.ok(C.idParts(up(n)), n);
  }
  assert.deepStrictEqual(C.idParts(up('Acropora')), {subject: 'coral', rank: 'genus', key: 'Acropora'});
  assert.strictEqual(C.levelOf(up('Acropora')), '', 'a flat subject’s genus has no level');
});

test('the switch is data: SUBJECTS renamed scheme on the three subjects, record format 2, a rules version of its own, no rule change', () => {
  assert.deepStrictEqual(C.idSwitchedList(), ['coral', 'fish', 'seaslug']);
  assert.strictEqual(C.idSwitched('coral'), true);
  // (format 2's ids, now record format 3 with the selection record: SEL_FMT)
  assert.strictEqual(C.ansFmtOf(CS), C.SEL_FMT);
  assert.deepStrictEqual(C.ctxOf('b1', 7, CS), {b: 'b1', r: 7, f: C.SEL_FMT});
  const L = C.rvsOf('coral'),
    v = L.find(x => /subject:rank:Key/.test(x.why));
  assert.ok(v && v.msg === null, 'a silent rules version');
  assert.strictEqual(v.v, 18, 'after the photos seen (17)');
  assert.ok(
    L.filter(x => x.v > v.v).every(x => x.state === true || x.v === 20),
    'the last but the player state switched on (19: docs/decisions/2026-12-08-player-state-switched-on.md) and a photo read down to its confirmed taxon (20: docs/decisions/2026-12-09-taxon-counts-when-confirmed.md)'
  );
  assert.ok(C.rvOf('coral') >= v.v);
  assert.strictEqual(C.idformParam(), '&idform=coral,fish,seaslug');
  assert.deepStrictEqual(C.idformField(), {idform: ['coral', 'fish', 'seaslug']});
  assert.strictEqual(C.unitIn(CS, 'Acropora'), 'coral:genus:Acropora');
  assert.strictEqual(C.unitIn(CS, 'coral:genus:Acropora'), 'coral:genus:Acropora', 'idempotent');
  assert.strictEqual(C.unitIn(CS, 'Acropora', undefined, false), 'Acropora', 'a moved device reads no old form');
  assert.strictEqual(C.idKept('Acropora', 'coral'), 'coral:genus:Acropora');
  assert.strictEqual(C.idKept('Acropora', ''), 'Acropora', 'with no subject a bare name is no unit’s');
  assert.strictEqual(C.idKept('coral:genus:Acropora', 'fish'), 'coral:genus:Acropora', 'it names its subject');
  assert.strictEqual(C.idAsk(['coral'])('Acropora', 'coral'), 'coral:genus:Acropora');
  assert.strictEqual(C.idAsk([])('coral:genus:Acropora', 'coral'), 'Acropora', 'an app that does not name the corals');
});

test('renameUnits and renameLogEntry: the corals’ records and answers in the scheme, the words of a mode never a unit (A2, A4)', () => {
  const r0 = {
    Acropora: rec(1, 0, {conf: {Montipora: 1}}),
    Montipora: rec(2, 0),
    '~level': {ok: 1, ko: 0},
    _basics: 1
  };
  const r = C.renameUnits(CS, r0);
  assert.deepStrictEqual(Object.keys(r), ['~level', '_basics', up('Acropora'), up('Montipora')]);
  assert.deepStrictEqual(r[up('Acropora')].conf, {[up('Montipora')]: 1});
  assert.strictEqual(C.renameUnits(CS, r), r, 'idempotent: the very same object');
  // an old and a new record of one unit (an old and a new app saved in turn): the busier stays
  const both = C.renameUnits(CS, {Acropora: {ok: 5, ko: 0}, [up('Acropora')]: {ok: 2, ko: 0}});
  assert.deepStrictEqual(both, {[up('Acropora')]: {ok: 5, ko: 0}});
  const a = {
    id: 'a1',
    g: 'Acropora',
    a: 'Montipora',
    m: 'quiz-duel|Acropora|Montipora|c',
    ch: 'Acropora Montipora Porites',
    tn: 'Acropora'
  };
  const got = C.renameLogEntry(CS, a);
  assert.deepStrictEqual(
    [got.g, got.a, got.m, got.ch, got.tn],
    [
      up('Acropora'),
      up('Montipora'),
      `quiz-duel|${up('Acropora')}|${up('Montipora')}|c`,
      ['Acropora', 'Montipora', 'Porites'].map(up).join(' '),
      'Acropora'
    ]
  );
  assert.strictEqual(C.renameLogEntry(CS, got), got, 'idempotent');
  const w = {id: 'a2', g: 'Acropora', a: '', m: MODE, ch: ''};
  assert.strictEqual(C.renameLogEntry(CS, w).g, up('Acropora'));
  assert.strictEqual(C.renameLogEntry(CS, w).m, MODE, 'no suffix of a mode is a unit');
  assert.strictEqual(C.renameLogEntry(CS, w).a, '');
  const none = {id: 'a3', g: '', a: '', m: 'quiz|c', ch: ''};
  assert.strictEqual(C.renameLogEntry(CS, none), none, 'nothing to move: the very same entry');
});

test('an answer-log row of the corals (a blank Subject among them) is read in the scheme, any other as it is', () => {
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
  for (const sj of ['', 'coral']) {
    const k = C.idRowKept(
      row(sj, 'Acropora', 'Montipora', 'quiz-duel|Acropora|Montipora', 'Acropora Montipora', [
        ['t', 'Acropora', 'ph1'],
        ['r', 'genus', 'names']
      ])
    );
    assert.deepStrictEqual(
      [k[2], k[3], k[5], k[11]],
      [up('Acropora'), up('Montipora'), `quiz-duel|${up('Acropora')}|${up('Montipora')}`, `${up('Acropora')} ${up('Montipora')}`],
      JSON.stringify(sj)
    );
    assert.strictEqual(
      k[28],
      JSON.stringify([
        ['t', up('Acropora'), 'ph1'],
        ['r', 'genus', 'names']
      ])
    );
    assert.strictEqual(C.idRowKept(k), k, 'idempotent');
  }
  const m = row('', 'Acropora', 'Montipora', MODE, 'Acropora Montipora');
  assert.strictEqual(C.idRowKept(m)[5], MODE, 'a mode’s suffixes are no unit');
  const f = row('fish', 'fish:family:A', 'fish:family:B', 'quiz', 'fish:family:A');
  assert.strictEqual(C.idRowKept(f), f);
});

test('the sheet’s copies: a saved copy, a summary, a board and a replay in the form each asker holds, the old names under both key names', () => {
  const d = {
    'reefid-sync-coral-progress': JSON.stringify(progress),
    [LEG('coral-progress')]: JSON.stringify(progress),
    'reefid-sync-coral-intro': '{"Acropora":[3,1,1000,"s",3]}',
    'reefid-sync-coral-custom': '{"g":["Acropora","Isopora"],"t":5}',
    'reefid-sync-coral-quiz': '{"lv":"auto"}',
    'reefid-sync-fish-progress': '{"fish:family:A":{"ok":1,"ko":0}}'
  };
  const kept = C.idCopy(d, C.idKept),
    ask = C.idAsk(['coral']);
  const P = JSON.parse(kept['reefid-sync-coral-progress']);
  assert.ok(
    Object.keys(P).every(k => /^(coral:genus:|~|_)/.test(k)),
    'the progress’s units in the scheme'
  );
  assert.deepStrictEqual(
    Object.keys(JSON.parse(kept[LEG('coral-progress')])).sort(),
    Object.keys(P).sort(),
    'and under the name from before the rename'
  );
  assert.deepStrictEqual(JSON.parse(kept['reefid-sync-coral-custom']).g, [up('Acropora'), up('Isopora')]);
  assert.strictEqual(kept['reefid-sync-coral-quiz'], d['reefid-sync-coral-quiz']);
  assert.strictEqual(kept['reefid-sync-fish-progress'], d['reefid-sync-fish-progress']);
  assert.strictEqual(C.idCopy(kept, C.idKept), kept, 'idempotent');
  const back0 = C.idCopy(kept, C.idAsk([]), C.idSwitchedList());
  assert.deepStrictEqual(
    JSON.parse(back0['reefid-sync-coral-progress']),
    JSON.parse(JSON.stringify(progress)),
    'an app that does not name the corals gets the names back'
  );
  // a summary: its genera and review in the form the sheet keeps the corals in (the summary subject’s), a leaderboard by its subject
  const S = {learned: 1, total: 3, genera: {Acropora: 'ok', Montipora: 'weak'}, review: ['Porites'], boards: {fish: ['fish:family:A']}};
  const sum = C.idSummary(S, (id, sid) => C.idKept(id, sid || 'coral'));
  assert.deepStrictEqual(Object.keys(sum.genera), [up('Acropora'), up('Montipora')]);
  assert.deepStrictEqual(sum.review, [up('Porites')]);
  assert.deepStrictEqual(sum.boards, S.boards);
  assert.strictEqual(ask('Acropora', 'coral'), up('Acropora'));
  // a replay and the pooled statistics
  const rp = {rv: 17, n: 2, rec: {Acropora: {ok: 1, ko: 0, conf: {Montipora: 1}}, '~level': {ok: 1, ko: 0}}, ids: ['x']};
  const rpN = C.idReplay(rp, id => C.unitIn(CS, id));
  assert.deepStrictEqual(rpN.rec, {[up('Acropora')]: {ok: 1, ko: 0, conf: {[up('Montipora')]: 1}}, '~level': {ok: 1, ko: 0}});
  assert.strictEqual(
    C.idReplay(rpN, id => C.unitIn(CS, id)),
    rpN,
    'idempotent'
  );
  const st = C.idStats({photos: {p: [0.1, 1, 1, 1, 'Porites']}, conf: {'Montipora|Acropora': [1, 1]}, gd: {Acropora: [0, 1]}}, up);
  assert.deepStrictEqual(Object.keys(st.conf), [up('Acropora') + '|' + up('Montipora')], 'a pair keeps its smaller unit first');
});

test('addresses: a genus’s page key and an address round-trip through routeOut and routeIn; an address of today opens the same page (A9)', () => {
  const units = Object.keys(NEWD.gen).concat(Object.keys(NEWD.x.gen));
  let n = 0;
  for (const u of units) {
    const bare = C.idDown(u),
      addr = C.routeOut('sheet-' + u, CS);
    assert.strictEqual(addr, 'coral/learn/genus/' + bare, u);
    assert.strictEqual(C.routeIn('#' + addr).key, 'sheet-' + u, 'back to the page key in the scheme: ' + u);
    n++;
  }
  assert.ok(n > 60);
  const u = up('Acropora'),
    v = up('Montipora');
  assert.strictEqual(C.routeOut(`cmp-${u}|${v}`, CS), 'coral/learn/compare/Acropora/Montipora');
  assert.strictEqual(C.routeIn('#coral/learn/compare/Acropora/Montipora').key, `cmp-${u}|${v}`);
  assert.strictEqual(C.routeOut(`cmp|${u}|${v}`, CS), 'coral/learn/look-alikes/Acropora/Montipora');
  assert.strictEqual(C.routeIn('#coral/learn/look-alikes/Acropora/Montipora').key, `cmp|${u}|${v}`);
  assert.strictEqual(C.routeOut(`quiz-duel|${u}|${v}`, CS), 'coral/practice/duels/Acropora/Montipora');
  assert.strictEqual(C.routeIn('#coral/practice/duels/Acropora/Montipora').key, `quiz-duel|${u}|${v}`);
  // the bare address of before the corals took their prefix is read as no page (rule W3; Pierre 2026-12-01 13:45)
  assert.strictEqual(C.routeIn('#learn/genus/Acropora').key, null);
});

// Tables and pages of the Lab and Learn that name a genus by its bare name in their own source (found in review of the
// switch): the default closer views of the look-alike pairs (learn.js, admin.js), the anatomy photos' metadata, the memory
// cards' faces and the ID tips' look-alikes. Each reads its unit in the spelling it has, or shows its name.
test('the tables and pages that write a genus by its name read it in the spelling the data has, or show its name', () => {
  {
    // the site reads the data in the scheme's spelling: its table's pair keys are spelt as the data's units
    const s = text('learn.js'),
      i = s.indexOf('const MONT_V = Object.fromEntries(');
    assert.ok(i > 0, 'learn.js: MONT_V is built from its names');
    assert.ok(
      /unitIn\(\s*SUBJECTS\.find\(S => S\.flat\),\s*n\s*\)/.test(s.slice(i, i + 900)),
      'learn.js: its pair keys are in the data’s spelling'
    );
    // the admin reads data.json as it is (bare names until step 10; classicPairsOf keys its pairs by them): its table stays bare
    const a = text('admin.js'),
      j = a.indexOf('const MONT_V = {');
    assert.ok(j > 0, 'admin.js: MONT_V is a plain table of bare names');
    assert.ok(a.slice(j, j + 400).includes("'Acropora|Echinopora': 'medium'"), 'admin.js: Acropora|Echinopora keyed by its bare names');
  }
  assert.ok(text('proto/anatomy.js').includes('DATA.gen[labU(genus)]'), 'the anatomy photo: its genus read through labU');
  assert.ok(text('proto/anatomy.js').includes('idDown(n)'), 'the arrangements: a unit taken down to its name');
  const pairs = text('proto/pairs.js');
  assert.ok(pairs.includes('<i>${esc(unameT(c.n))}</i>') && pairs.includes('aria: c => `${unameT(c.n)}'), 'memory card: name shown');
  assert.ok(text('idtips.js').includes('<i>${esc(unameT(b))}</i>'), 'ID tips: look-alike by its name');
  // the Coral ID Key's comparison tray (proto/idkey.js drawCmp): the genera picked are shown by their names, the address keeps the ids
  const key = text('proto/idkey.js');
  assert.ok(
    key.includes('<i>${esc(unameT(S.cmp[0]))}</i> and <i>${esc(unameT(S.cmp[1]))}</i>') &&
      key.includes("hr('cmp-' + S.cmp[0] + '|' + S.cmp[1])"),
    'ID key tray: names shown, ids in the address'
  );
  assert.ok(key.includes("S.cmp[0] ? unameT(S.cmp[0]) : ''"), 'ID key tray: the first pick by its name');
  // the feature matrix's "in some X too" (proto/matrix.js moreIn): the other genus by its name. The class as a whole is guarded in the
  // browser: tests/idvisible.js reads every page of tests/pages.smoke.js for a unit's id shown as a name.
  assert.ok(text('proto/matrix.js').includes('(in some ${unameT(b)} too)'), 'feature matrix: the other genus by its name');
});
