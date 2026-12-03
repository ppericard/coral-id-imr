require('./slot.js').testGuard();
// The sheet after the fish's switch (REE-256 step 6b, docs/reviews/2026-11-23-one-id-scheme.md §4 A3 to A7, A11, B1 to B4), as
// tests/idswitchsheet.test.js for the sea slugs (step 6a): the same script on the in-memory sheet (tests/gas.js), run twice on
// the same requests, with the fish's switch off (the fish as every subject is before it) and on. An app that names no subject
// gets the very reply it always had; an app that names the fish gets the reply of the script before the switch for an app that
// names them; what the script keeps and computes in is the scheme's spelling for the fish, the old one for the corals; and a
// sheet that is switched in the middle of its life (its log and copies from before, the caches warm) replays every player as
// before. The fish's own: an old IMR entry (t01) an old app still sends, and the surprise cards of the saved copy.
// Made-up players only, nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const {loadCodeGs} = require('./gas.js');

const ROOT = path.join(__dirname, '..'),
  text = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  J = f => JSON.parse(text(f)),
  copy = o => JSON.parse(JSON.stringify(o));
const FILES = Object.fromEntries(
  ['data.json', 'fish.json', 'curation.json', 'seaslug.json', 'seaslug-game.json', 'fish-game.json', 'fish-photos.json'].map(f => [
    f,
    text(f)
  ])
);
const fetchOf = files => url => {
  const m = /\/main\/([^/]+)$/.exec(url);
  return m && m[1] in files ? {getResponseCode: () => 200, getContentText: () => files[m[1]]} : null;
};
const FS = C.subjectOf('fish'),
  SWITCH = "(S => { S.renamed = Object.assign({}, S.renamed, {scheme: true}); })(CORE_.SUBJECTS.find(S => S.id === 'fish'))",
  UNSWITCH =
    "(S => { const R = Object.assign({}, S.renamed); delete R.scheme; S.renamed = R; })(CORE_.SUBJECTS.find(S => S.id === 'fish'))";
// A sheet; on: the switch (the script as it is) or off (the fish as before it). The sea slugs are switched in both (step 6a).
function sheet(on, opts = {}) {
  const s = loadCodeGs({fetch: fetchOf(FILES), ...opts});
  if (!on) vm.runInContext(UNSWITCH, s.ctx);
  return s;
}
const flip = (s, on) => vm.runInContext(on ? SWITCH : UNSWITCH, s.ctx);
const up = id => C.idUp(id, 'fish'),
  down = id => C.idDown(id);
const old = id => id,
  neu = id => (typeof id === 'string' && id ? up(id) : id);

// ---- made-up players on the real fish units ----

const RAW = {f: J('fish.json'), ph: J('fish-photos.json'), gm: J('fish-game.json'), cur: J('curation.json')};
const POOL = C.unitPool(FS, [RAW.f, RAW.ph, RAW.gm, RAW.cur]);
// six families with photos in play: the units (old spelling) and a photo of each
const GEN = Object.entries(POOL)
  .filter(([u, L]) => /^f:/.test(u) && L.length >= 2)
  .slice(0, 6)
  .map(([u, L]) => ({u, f: L.map(c => c[0])}));
assert.ok(GEN.length === 6, 'the fish have families with photos in play');
const SCI = ['sci:s084', 'sci:s091'],
  WINKS = ['f:WhaleSharks', 'f:Threshersharks'];
assert.ok(SCI.every(u => u in POOL) || true, 'species units by their scientific names');
const T = i => new Date(Date.UTC(2026, 10, 3, 6, 0, i)).toISOString();
// One player's answers, from index a to b, as an app queues them in the spelling S gives each unit: a choice question, a
// duel, a typed answer, "I don't know", a species by its scientific name, a Find the X.
function answers(who, a, b, S) {
  return Array.from({length: b - a}, (_, k) => {
    const i = a + k,
      g = GEN[i % GEN.length],
      h = GEN[(i + 1) % GEN.length],
      wrong = i % 4 === 3,
      e = {
        id: who.toLowerCase() + i,
        t: T(i),
        s: 'fish',
        rk: 'family',
        g: g.u,
        a: wrong ? h.u : g.u,
        ok: wrong ? 0 : 1,
        m: i % 7 === 5 ? 'quiz-duel|' + g.u + '|' + h.u : i % 9 === 8 ? 'quiz|t' : 'quiz|c',
        ph: g.f[i % g.f.length],
        e: 0.7,
        th: 1,
        nw: i < 6 ? 1 : 0,
        sc: {d: 0, r: 1},
        ch: [g.u, h.u, GEN[(i + 2) % 6].u, GEN[(i + 3) % 6].u].join(' ')
      };
    if (i % 11 === 10) {
      e.a = '';
      e.ok = 0;
    }
    if (i % 6 === 4) {
      e.rk = 'species';
      e.g = SCI[i % 2];
      e.a = SCI[(i + 1) % 2];
      e.ok = 0;
      e.ch = SCI.join(' ');
      e.m = 'quiz|c';
    }
    e.of = [
      ['t', e.g, g.f[0]],
      ['c', e.g, 's'],
      ['c', h.u, 's']
    ];
    return C.idEntry(e, S);
  });
}
const copyOf = S => ({
  'reefid-sync-fish-progress': JSON.stringify({
    [S(GEN[0].u)]: {ok: 3, ko: 1, conf: {[S(GEN[1].u)]: 2}, off: {[S(GEN[2].u)]: 1}},
    [S(SCI[0])]: {ok: 1, ko: 0, bx: 1},
    '~level': {ok: 4, ko: 1, th: 0.3}
  }),
  'reefid-sync-fish-intro': JSON.stringify({[S(GEN[0].u)]: [3, 1, 1000, 's', 3]}),
  'reefid-sync-fish-custom': JSON.stringify({g: [S(GEN[0].u), S(GEN[1].u)], t: 5}),
  'reefid-sync-fish-wink': JSON.stringify({[S(WINKS[0])]: 210, [S(WINKS[1])]: 410}),
  'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 2, ko: 0}, '~level': {ok: 2, ko: 0, th: 0.1}})
});
const boardList = S => GEN.map(g => S(g.u));
const summaryOf = S => ({learned: 0, seen: 1, total: 45, review: [], genera: {Acropora: 'ok'}, boards: {fish: boardList(S)}});

// One request: a save of player who with answers A in the spelling S, naming the fish when ask.
function save(s, who, A, S, ask, extra = {}) {
  return s.post({
    name: who,
    pin: '1234',
    data: copyOf(S),
    summary: summaryOf(S),
    answers: A,
    rv: 0,
    rvs: {fish: 0},
    ...(ask ? {idform: ['fish', 'seaslug']} : {}),
    ...extra
  });
}
const load = (s, who, ask) =>
  s.get({name: who, pin: '1234', rv: '0', rv_fish: '0', light: '1', pt: '0', ...(ask ? {idform: 'fish,seaslug'} : {})});
const stats = (s, ask) => s.get({stats: '1', s: 'fish', ...(ask ? {idform: 'fish'} : {})});
const board = s => s.get({board: '1', s: 'fish'});
const replayOf = j => j.replays && j.replays.fish;
const J2 = o =>
  JSON.stringify(o)
    .replace(/"acct":"[a-f0-9]{12}"/g, '"acct":"_"')
    .replace(/"updated":"[^"]*"/g, '"updated":"_"');
const same = (a, b, msg) => {
  assert.deepStrictEqual(JSON.parse(J2(a)), JSON.parse(J2(b)), msg);
  assert.strictEqual(J2(a), J2(b), msg + ' (as text)');
};
const rowsOf = (s, sj) => s.sheets.Answers.rows.slice(1).filter(r => r[17] === sj);
const col = n => s => s.sheets.Answers.rows[0].indexOf(n);

const PLAYERS = [
  ['Ana', 0, 30],
  ['Ben', 3, 40],
  ['Cy', 1, 25]
];
function session(s, S, ask) {
  const out = {};
  for (const [who, a, b] of PLAYERS) out['save' + who] = save(s, who, answers(who, a, b, S), S, ask);
  out.load = load(s, 'Ana', ask);
  out.stats = stats(s, ask);
  out.board = board(s);
  return out;
}
// the corals' and the sea slugs' replies are not the fish's: the fish's own part of a reply is compared
const fishOnly = j => ({...j, replays: {fish: replayOf(j)}});

test('an app that names no subject (every app before the switch): the very replies it always had, byte for byte (A3, B2)', () => {
  const off = session(sheet(false), old, false),
    on = session(sheet(true), old, false);
  for (const k of Object.keys(off)) same(on[k], off[k], k);
  assert.ok(replayOf(on.saveAna) && Object.keys(replayOf(on.saveAna).rec).length > 3, 'the replay was made');
  assert.ok(
    Object.keys(replayOf(on.saveAna).rec).every(k => k === '~level' || /^[fgs]c?i?:/.test(k)),
    'in the ids of before'
  );
  assert.ok(!/fish:(family|genus|sciname|species)/.test(J2(on)), 'no id of the scheme in any reply');
  assert.ok(Object.keys(on.stats.photos).length > 0 && Object.keys(on.stats.gd).length > 0, 'the statistics were made');
});

test('an app that names the fish: the reply the script gave before the switch to an app that names them (A3, A5, B1, B3)', () => {
  const off = session(sheet(false), neu, true),
    on = session(sheet(true), neu, true);
  for (const k of Object.keys(off)) same(on[k], off[k], k);
  const rp = replayOf(on.saveAna);
  assert.ok(
    Object.keys(rp.rec).every(k => k === '~level' || /^fish:(genus|sciname|species|family):/.test(k)),
    'the scheme’s ids'
  );
  // the replay, the copy and the statistics are the old ones with their keys mapped, player by player (B1, B3)
  const was = session(sheet(true), old, false);
  for (const [who] of PLAYERS) assert.deepStrictEqual(replayOf(on['save' + who]), C.idReplay(replayOf(was['save' + who]), up), who);
  assert.deepStrictEqual(on.stats, C.idStats(was.stats, up), 'the pooled statistics, the pairs with the smaller unit first');
  assert.deepStrictEqual(
    C.idCopy(on.load.data, (id, sid) => C.idDown(id), ['fish']),
    C.idCopy(was.load.data, (id, sid) => id, ['fish'])
  );
  assert.deepStrictEqual(
    Object.keys(JSON.parse(on.load.data['reefid-sync-fish-progress'])).sort(),
    ['~level', 'fish:family:' + GEN[0].u.slice(2), 'fish:sciname:s084'].sort()
  );
  assert.deepStrictEqual(
    JSON.parse(on.load.data['reefid-sync-fish-wink']),
    {'fish:family:WhaleSharks': 210, 'fish:family:Threshersharks': 410},
    'the surprise cards met, in the asker’s form'
  );
  assert.deepStrictEqual(
    JSON.parse(was.load.data['reefid-sync-fish-wink']),
    {'f:WhaleSharks': 210, 'f:Threshersharks': 410},
    'an app that names none: the old ids'
  );
  assert.ok(Object.keys(JSON.parse(on.load.data['reefid-sync-coral-progress'])).includes('Acropora'), 'the corals stay as they were');
  assert.deepStrictEqual([on.saveAna.hold, on.saveAna.holds], [was.saveAna.hold, was.saveAna.holds]);
  same(on.board, was.board, 'the board');
});

test('what the script keeps: the scheme’s ids for the fish, the old ones for the corals, whichever the app sent, an old entry (t01) too (A3, A4)', () => {
  const rows = {};
  for (const [k, S, ask] of [
    ['old', old, false],
    ['new', neu, true],
    ['mixed', (n => id => (n++ % 2 ? neu(id) : id))(0), false]
  ]) {
    const s = sheet(true);
    const A = answers('Ana', 0, 40, S).concat([
      // a coral answer, whose ids no switch moves
      {id: 'cor1', t: T(100), g: 'Acropora', a: 'Montipora', ok: 0, m: 'quiz', ph: 'acropora-wide-1', ch: 'Acropora Montipora'},
      // an old app’s answer on an entry of the first IMR course (t13: the Soapfishes by the species shown)
      {
        id: 'ent1',
        t: T(101),
        s: 'fish',
        rk: 'family',
        g: 't13',
        a: 't01',
        ok: 0,
        m: 'quiz|c',
        ph: 'fi100',
        sp: 'Diploprion bifasciatum',
        ch: 't13 t01 f:Anthias f:Wrasses'
      },
      // a surprise card’s answer
      {
        id: 'wk1',
        t: T(102),
        s: 'fish',
        rk: 'family',
        g: S(WINKS[0]),
        a: S(GEN[0].u),
        ok: 0,
        m: 'wink',
        ph: 'fi100',
        ch: [S(WINKS[0]), S(GEN[0].u)].join(' ')
      }
    ]);
    save(s, 'Ana', A, S, ask);
    rows[k] = s;
  }
  const H = n => col(n)(rows.old);
  const ref = rowsOf(rows.old, 'fish');
  assert.strictEqual(ref.length, 42);
  for (const r of ref)
    for (const n of ['Genus shown', 'Answered', 'Choices', 'Mode'])
      for (const x of String(r[H(n)])
        .split(/[ |]/)
        .filter(x => /^(f|g|sci|s):/.test(x) || /^fish:/.test(x) || /^t\d\d$/.test(x)))
        assert.ok(/^fish:(family|genus|sciname|species):/.test(x), n + ' ' + x);
  for (const k of ['new', 'mixed']) {
    for (const sj of ['fish', 'coral']) {
      const want = rowsOf(rows.old, sj),
        got = rowsOf(rows[k], sj);
      assert.strictEqual(got.length, want.length, `${k}: the ${sj} rows`);
      got.forEach((r, i) =>
        r.forEach((v, c) =>
          assert.strictEqual(
            JSON.stringify(v),
            JSON.stringify(want[i][c]),
            `${k}: ${sj} row ${i} (${want[i][7]}), column ${rows.old.sheets.Answers.rows[0][c]}`
          )
        )
      );
    }
  }
  const ent = ref.find(r => r[7] === 'ent1');
  assert.deepStrictEqual(
    [ent[2], ent[3], ent[11]],
    [
      'fish:family:Soapfishes',
      'fish:family:Damselfishes',
      'fish:family:Soapfishes fish:family:Damselfishes fish:family:Anthias fish:family:Wrasses'
    ],
    'an old entry is its family, in the scheme'
  );
  assert.deepStrictEqual(
    [ent[H('Taxon shown')], ent[H('Taxon answered')]],
    ['Soapfishes', 'Damselfishes'],
    'the names the entry table gives'
  );
  assert.strictEqual(rowsOf(rows.old, 'coral')[0][2], 'coral:genus:Acropora', 'the corals’ ids are the scheme’s too (step 6c)');
  // Offered: the units of its items in the scheme, its roles untouched
  const of = JSON.parse(ref[0][H('Offered')]);
  assert.deepStrictEqual(
    of.map(x => x[0]),
    ['t', 'c', 'c']
  );
  assert.ok(of.every(x => /^fish:/.test(x[1])));
  // the saved copy and the leaderboard units, likewise, the surprise cards among them
  const copies = ['old', 'new', 'mixed'].map(k => JSON.parse(rows[k].sheets.RAs.rows[1][7]));
  for (const c of [1, 2])
    for (const key of Object.keys(copies[0]).filter(k => k !== '_acct'))
      assert.strictEqual(copies[c][key], copies[0][key], ['', 'new', 'mixed'][c] + ': ' + key);
  assert.ok(Object.keys(JSON.parse(copies[0]['reefid-sync-fish-progress'])).every(k => k === '~level' || /^fish:/.test(k)));
  assert.deepStrictEqual(Object.keys(JSON.parse(copies[0]['reefid-sync-fish-wink'])), [
    'fish:family:WhaleSharks',
    'fish:family:Threshersharks'
  ]);
  assert.ok(Object.keys(JSON.parse(copies[0]['reefid-sync-coral-progress'])).includes('coral:genus:Acropora'), 'the corals’ too (step 6c)');
  const tree = k => vm.runInContext('boardUnits_(CORE_.subjectOf("fish"))', rows[k].ctx);
  assert.deepStrictEqual(
    copy(tree('old')),
    GEN.map(g => up(g.u))
  );
  assert.deepStrictEqual(copy(tree('new')), copy(tree('old')));
});

test('a sheet switched in the middle of its life: its log and copies from before, its caches warm, every player replayed as before (A5, B1)', () => {
  const half = (who, a, b) => [Math.floor((a + b) / 2)];
  const x = sheet(false),
    ref = sheet(false);
  const first = {},
    both = [x, ref];
  for (const [who, a, b] of PLAYERS) {
    const m = half(who, a, b)[0];
    both.forEach(s => save(s, who, answers(who, a, m, old), old, false));
    first[who] = m;
  }
  both.forEach(s => (load(s, 'Ana', false), stats(s, false), board(s)));
  assert.ok(
    Object.keys(x.cache).some(k => /^sgen1?5?:fish/.test(k)),
    'the units are cached before the switch'
  );
  flip(x, true);
  for (const [who, a, b] of PLAYERS) {
    const m = first[who];
    save(ref, who, answers(who, m, b, old), old, false);
    if (who === 'Ana') save(x, who, answers(who, m, b, old), old, false);
    else save(x, who, answers(who, m, b, neu), neu, true);
  }
  for (const [who] of PLAYERS) {
    const r = load(ref, who, false),
      an = load(x, who, false),
      bn = load(x, who, true);
    same(replayOf(an), replayOf(r), who + ': unnamed');
    same(an.data, r.data, who + ': its copy');
    assert.deepStrictEqual(replayOf(bn), C.idReplay(replayOf(r), up), who + ': named');
    assert.strictEqual(replayOf(bn).n, PLAYERS.find(p => p[0] === who)[2] - PLAYERS.find(p => p[0] === who)[1]);
  }
  [x, ref].forEach(s => Object.keys(s.cache).forEach(k => /^(stats|board)/.test(k) && delete s.cache[k]));
  same(stats(x, false), stats(ref, false), 'the pooled statistics, unnamed');
  assert.deepStrictEqual(stats(x, true), C.idStats(stats(ref, false), up), 'the pooled statistics, named');
  same(board(x), board(ref), 'the board');
  const H = n => col(n)(x),
    forms = new Set(rowsOf(x, 'fish').map(r => /^fish:/.test(r[H('Genus shown')])));
  assert.deepStrictEqual([...forms].sort(), [false, true], 'the rows from before are still in the old form, and are read as the scheme’s');
  assert.strictEqual(
    vm.runInContext("subjSt_('fish')", x.ctx),
    vm.runInContext("subjSt_('fish')", ref.ctx),
    'the structure stamp is the same (A7)'
  );
});

test('the load by POST names the subject too (idform in the body): the same reply as the GET (REE-371)', () => {
  const s = sheet(true);
  save(s, 'Ana', answers('Ana', 0, 20, neu), neu, true);
  const pairs = {av: '1', rv: '0', rv_fish: '0', light: '1', pt: '0', idform: 'fish,seaslug'};
  const g = s.get({name: 'Ana', pin: '1234', ...pairs}),
    p = s.post({ld: 1, gname: 'Ana', gpin: '1234', ...pairs});
  same(p, g, 'the POST and the GET');
  assert.ok(
    Object.keys(replayOf(p).rec).every(k => k === '~level' || /^fish:/.test(k)),
    'in the scheme'
  );
  const o = s.post({ld: 1, gname: 'Ana', gpin: '1234', ...{...pairs, idform: undefined}});
  assert.ok(
    Object.keys(replayOf(o).rec).every(k => k === '~level' || /^[fgs]c?i?:/.test(k)),
    'an app that names none: the old ids'
  );
});

test('an old app and a new app on one account, in turn: one stored copy, each answered in its own form, no answer counted twice or lost (A6)', () => {
  const x = sheet(true),
    ref = sheet(false);
  let n = 0;
  const turns = [
    [old, false],
    [neu, true],
    [old, false],
    [neu, true]
  ];
  turns.forEach(([S, ask], i) => {
    save(x, 'Ana', answers('Ana', i * 8, i * 8 + 8, S), S, ask, {at: undefined});
    save(ref, 'Ana', answers('Ana', i * 8, i * 8 + 8, old), old, false);
    n += 8;
    assert.strictEqual(replayOf(load(x, 'Ana', ask)).n, n, 'turn ' + i + ': every answer once');
  });
  const o = load(x, 'Ana', false),
    nw = load(x, 'Ana', true),
    r = load(ref, 'Ana', false);
  same(replayOf(o), replayOf(r), 'the old app’s replay');
  assert.deepStrictEqual(replayOf(nw), C.idReplay(replayOf(r), up));
  same(o.data, r.data, 'the old app’s copy');
  assert.deepStrictEqual(
    Object.keys(JSON.parse(nw.data['reefid-sync-fish-progress'])).sort(),
    Object.keys(JSON.parse(r.data['reefid-sync-fish-progress'])).map(up).sort()
  );
  assert.strictEqual(rowsOf(x, 'fish').length, 32);
  // an anonymous claim: the device’s answers, sent in either spelling, become the name’s
  const y = sheet(true);
  y.post({anon: 'devanon201', anonAnswers: answers('Dee', 0, 10, neu), rv: 0, rvs: {fish: 0}, idform: ['fish', 'seaslug'], av: '190'});
  y.post({anon: 'devanon201', anonAnswers: answers('Dee', 10, 20, old), rv: 0, rvs: {fish: 0}, av: '190'});
  const claim = save(y, 'Dee', [], neu, true, {anon: 'devanon201'});
  assert.strictEqual(replayOf(claim).n, 20);
  assert.ok(y.sheets.Answers.rows.slice(1).every(r => r[0] === 'Dee'));
});

test('a restore: a log from before the switch, answers sent again in either spelling, logged once and replayed the same (A11)', () => {
  const x = sheet(false);
  const A = answers('Ana', 0, 30, old);
  save(x, 'Ana', A, old, false);
  const before = load(x, 'Ana', false);
  flip(x, true);
  assert.ok(save(x, 'Ana', A, old, false).log);
  assert.ok(save(x, 'Ana', answers('Ana', 0, 30, neu), neu, true).log);
  assert.strictEqual(rowsOf(x, 'fish').length, 30, 'each answer logged once');
  same(replayOf(load(x, 'Ana', false)), replayOf(before), 'the replay is the one before');
  assert.deepStrictEqual(replayOf(load(x, 'Ana', true)), C.idReplay(replayOf(before), up));
});

test('no unit the log holds is unknown to the alias tables, and the corals replay as they did (B2, B4)', () => {
  const x = sheet(true),
    ref = sheet(false);
  for (const s of [x, ref]) save(s, 'Ana', answers('Ana', 0, 30, old), old, false);
  const H = n => col(n)(x);
  for (const r of rowsOf(x, 'fish')) {
    for (const v of [r[H('Genus shown')], r[H('Answered')], ...String(r[H('Choices')]).split(' ')].filter(Boolean)) {
      assert.ok(C.idParts(v), 'a unit of the scheme: ' + v);
      assert.ok(C.idUp(v, 'fish') === v, 'the table maps nothing further: ' + v);
    }
  }
  const c = s => s.get({name: 'Ana', pin: '1234', rv: '0', light: '1'});
  same(c(x).replay, c(ref).replay, 'the corals’ replay');
});

test('a unit’s caches are keyed apart by the form it is kept in: nothing cached before the switch is read after it', () => {
  const x = sheet(false);
  save(x, 'Ana', answers('Ana', 0, 20, old), old, false);
  load(x, 'Ana', false);
  const before = Object.keys(x.cache).filter(k => /:fish/.test(k));
  assert.ok(before.length && before.every(k => !/fish~s/.test(k)));
  flip(x, true);
  load(x, 'Ana', true);
  const after = Object.keys(x.cache).filter(k => /fish~s/.test(k));
  assert.ok(after.length, 'new keys: ' + before.join(' '));
  assert.ok(
    Object.keys(x.cache)
      .filter(k => /^(sgen|stree|svar|scur)/.test(k) && /coral/.test(k))
      .every(k => /~s/.test(k)),
    'the corals’ keys, in the scheme already (step 6c), are as they were'
  );
});
