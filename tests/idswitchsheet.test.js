require('./slot.js').testGuard();
// The sheet after the sea slugs' switch (REE-256 step 6a, docs/reviews/2026-11-23-one-id-scheme.md §4 A3 to A7, A11, B1 to
// B4): the same script on the in-memory sheet (tests/gas.js), run twice on the same requests, with the switch off (the sea
// slugs as every subject is before it: the script of v245 in effect) and on. An app that names no subject gets the very reply
// it always had; an app that names the sea slugs gets the reply of the script before the switch for an app that names them;
// what the script keeps and computes in is the scheme's spelling for the sea slugs, the old one for the others; and a sheet that
// is switched in the middle of its life (its log and copies from before, the caches warm) replays every player as before.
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
const SS = C.subjectOf('seaslug'),
  SWITCH = "CORE_.SUBJECTS.find(S => S.id === 'seaslug').renamed = {ids: {}, scheme: true}",
  UNSWITCH = "CORE_.SUBJECTS.find(S => S.id === 'seaslug').renamed = undefined";
// A sheet; on: the switch (the script as it is) or off (the sea slugs as before it).
function sheet(on, opts = {}) {
  const s = loadCodeGs({fetch: fetchOf(FILES), ...opts});
  if (!on) vm.runInContext(UNSWITCH, s.ctx);
  return s;
}
const flip = (s, on) => vm.runInContext(on ? SWITCH : UNSWITCH, s.ctx);
const up = id => C.idUp(id, 'seaslug'),
  down = id => C.idDown(id);
const old = id => id,
  neu = id => (typeof id === 'string' && id ? up(id) : id);

// ---- made-up players on the real sea slug units ----

const RAW = {f: J('seaslug.json'), gm: J('seaslug-game.json'), cur: J('curation.json')};
const POOL = C.unitPool(SS, [RAW.f, RAW.gm, RAW.cur]);
// six genera with photos in play: the units (old spelling) and a photo of each
const GEN = Object.entries(POOL)
  .filter(([u, L]) => /^g:/.test(u) && L.length >= 2)
  .slice(0, 6)
  .map(([u, L]) => ({u, f: L.map(c => c[0])}));
assert.ok(GEN.length === 6, 'the sea slugs have genera with photos in play');
const SCI = ['sci:s119434', 'sci:s119429'];
const T = i => new Date(Date.UTC(2026, 10, 3, 6, 0, i)).toISOString();
// One player's answers, from index a to b, as an app queues them in the spelling S gives each unit: a choice question, a
// duel, a typed answer, "I don't know", a species by its scientific name.
function answers(who, a, b, S) {
  return Array.from({length: b - a}, (_, k) => {
    const i = a + k,
      g = GEN[i % GEN.length],
      h = GEN[(i + 1) % GEN.length],
      wrong = i % 4 === 3,
      e = {
        id: who.toLowerCase() + i,
        t: T(i),
        s: 'seaslug',
        rk: 'genus',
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
  'reefid-sync-seaslug-progress': JSON.stringify({
    [S(GEN[0].u)]: {ok: 3, ko: 1, conf: {[S(GEN[1].u)]: 2}, off: {[S(GEN[2].u)]: 1}},
    [S(SCI[0])]: {ok: 1, ko: 0},
    '~level': {ok: 4, ko: 1, th: 0.3}
  }),
  'reefid-sync-seaslug-intro': JSON.stringify({[S(GEN[0].u)]: [3, 1, 1000, 's', 3]}),
  'reefid-sync-seaslug-custom': JSON.stringify({g: [S(GEN[0].u), S(GEN[1].u)], t: 5}),
  'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 2, ko: 0}, '~level': {ok: 2, ko: 0, th: 0.1}})
});
const boardList = S => GEN.map(g => S(g.u));
const summaryOf = S => ({learned: 0, seen: 1, total: 45, review: [], genera: {Acropora: 'ok'}, boards: {seaslug: boardList(S)}});

// One request: a save of player who with answers A in the spelling S, naming the sea slugs when ask.
function save(s, who, A, S, ask, extra = {}) {
  return s.post({
    name: who,
    pin: '1234',
    data: copyOf(S),
    summary: summaryOf(S),
    answers: A,
    rv: 0,
    rvs: {seaslug: 0},
    ...(ask ? {idform: ['seaslug']} : {}),
    ...extra
  });
}
const load = (s, who, ask) =>
  s.get({name: who, pin: '1234', rv: '0', rv_seaslug: '0', light: '1', pt: '0', ...(ask ? {idform: 'seaslug'} : {})});
const stats = (s, ask) => s.get({stats: '1', s: 'seaslug', ...(ask ? {idform: 'seaslug'} : {})});
const board = s => s.get({board: '1', s: 'seaslug'});
const replayOf = j => j.replays && j.replays.seaslug;
// a reply as text, the account's generation (a random id the sheet makes) left out
const J2 = o =>
  JSON.stringify(o)
    .replace(/"acct":"[a-f0-9]{12}"/g, '"acct":"_"')
    .replace(/"updated":"[^"]*"/g, '"updated":"_"');
// two replies the same, byte for byte (the first check names the difference)
const same = (a, b, msg) => {
  assert.deepStrictEqual(JSON.parse(J2(a)), JSON.parse(J2(b)), msg);
  assert.strictEqual(J2(a), J2(b), msg + ' (as text)');
};
// the Answers tab as the script holds it: the rows of each subject
const rowsOf = (s, sj) => s.sheets.Answers.rows.slice(1).filter(r => r[17] === sj);
const col = n => s => s.sheets.Answers.rows[0].indexOf(n);

const PLAYERS = [
  ['Ana', 0, 30],
  ['Ben', 3, 40],
  ['Cy', 1, 25]
];
// A session on a sheet: every player saves their answers (in spelling S, naming the subject when ask), one loads.
function session(s, S, ask) {
  const out = {};
  for (const [who, a, b] of PLAYERS) out['save' + who] = save(s, who, answers(who, a, b, S), S, ask);
  out.load = load(s, 'Ana', ask);
  out.stats = stats(s, ask);
  out.board = board(s);
  return out;
}

test('an app that names no subject (every app before the switch): the very replies it always had, byte for byte (A3, B2)', () => {
  const off = session(sheet(false), old, false),
    on = session(sheet(true), old, false);
  for (const k of Object.keys(off)) same(on[k], off[k], k);
  assert.ok(replayOf(on.saveAna) && Object.keys(replayOf(on.saveAna).rec).length > 3, 'the replay was made');
  assert.ok(
    Object.keys(replayOf(on.saveAna).rec).every(k => k === '~level' || /^[fgs]c?i?:/.test(k)),
    'in the ids of before'
  );
  assert.ok(!/seaslug:(family|genus|sciname)/.test(J2(on)), 'no id of the scheme in any reply');
  assert.ok(Object.keys(on.stats.photos).length > 0 && Object.keys(on.stats.gd).length > 0, 'the statistics were made');
});

test('an app that names the sea slugs: the reply the script gave before the switch to an app that names them (A3, A5, B1, B3)', () => {
  const off = session(sheet(false), neu, true),
    on = session(sheet(true), neu, true);
  for (const k of Object.keys(off)) same(on[k], off[k], k);
  const rp = replayOf(on.saveAna);
  assert.ok(
    Object.keys(rp.rec).every(k => k === '~level' || /^seaslug:(genus|sciname|family):/.test(k)),
    'the scheme’s ids'
  );
  // the replay, the copy and the statistics are the old ones with their keys mapped, player by player (B1, B3)
  const was = session(sheet(true), old, false);
  for (const [who] of PLAYERS) assert.deepStrictEqual(replayOf(on['save' + who]), C.idReplay(replayOf(was['save' + who]), up), who);
  assert.deepStrictEqual(on.stats, C.idStats(was.stats, up), 'the pooled statistics, the pairs with the smaller unit first');
  assert.deepStrictEqual(
    C.idCopy(on.load.data, (id, sid) => C.idDown(id), ['seaslug']),
    C.idCopy(was.load.data, (id, sid) => id, ['seaslug'])
  );
  assert.deepStrictEqual(Object.keys(JSON.parse(on.load.data['reefid-sync-seaslug-progress'])), [
    'seaslug:genus:' + GEN[0].u.slice(2),
    'seaslug:sciname:s119434',
    '~level'
  ]);
  assert.ok(Object.keys(JSON.parse(on.load.data['reefid-sync-coral-progress'])).includes('Acropora'), 'the corals stay as they were');
  // the hold carries no unit; the board is the same (B3)
  assert.deepStrictEqual([on.saveAna.hold, on.saveAna.holds], [was.saveAna.hold, was.saveAna.holds]);
  same(on.board, was.board, 'the board');
});

test('what the script keeps: the scheme’s ids for the sea slugs, the old ones for the others, whichever the app sent (A3, A4)', () => {
  const rows = {};
  for (const [k, S, ask] of [
    ['old', old, false],
    ['new', neu, true],
    ['mixed', (n => id => (n++ % 2 ? neu(id) : id))(0), false]
  ]) {
    const s = sheet(true);
    const A = answers('Ana', 0, 40, S).concat(
      // a coral and a fish answer, whose ids no switch moves
      [
        {id: 'cor1', t: T(100), g: 'Acropora', a: 'Montipora', ok: 0, m: 'quiz', ph: 'acropora-wide-1', ch: 'Acropora Montipora'},
        {
          id: 'fi1',
          t: T(101),
          s: 'fish',
          rk: 'family',
          g: 'f:Damselfishes',
          a: 'f:Wrasses',
          ok: 0,
          m: 'quiz|c',
          ph: 'fi100',
          ch: 'f:Damselfishes f:Wrasses'
        }
      ]
    );
    save(s, 'Ana', A, S, ask);
    rows[k] = s;
  }
  const H = n => col(n)(rows.old);
  const ref = rowsOf(rows.old, 'seaslug');
  assert.strictEqual(ref.length, 40);
  for (const r of ref)
    for (const n of ['Genus shown', 'Answered', 'Choices', 'Mode'])
      for (const x of String(r[H(n)])
        .split(/[ |]/)
        .filter(x => /^(f|g|sci|s):/.test(x) || /^seaslug:/.test(x)))
        assert.ok(/^seaslug:(family|genus|sciname|species):/.test(x), n + ' ' + x);
  for (const k of ['new', 'mixed']) {
    // (cell by cell, as text: each sheet has its own Date)
    for (const sj of ['seaslug', 'coral', 'fish']) {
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
  assert.deepStrictEqual(
    [rowsOf(rows.old, 'coral')[0][2], rowsOf(rows.old, 'fish')[0][2], rowsOf(rows.old, 'fish')[0][11]],
    ['coral:genus:Acropora', 'fish:family:Damselfishes', 'fish:family:Damselfishes fish:family:Wrasses'],
    'the corals’ ids and the fish’s are the scheme’s (their own switches, steps 6c and 6b: tests/idswitchcoralsheet.test.js, tests/idswitchfishsheet.test.js)'
  );
  // Offered: the units of its items in the scheme, its roles untouched
  const of = JSON.parse(ref[0][H('Offered')]);
  assert.deepStrictEqual(
    of.map(x => x[0]),
    ['t', 'c', 'c']
  );
  assert.ok(of.every(x => /^seaslug:/.test(x[1])));
  // the saved copy and the leaderboard units, likewise
  const copies = ['old', 'new', 'mixed'].map(k => JSON.parse(rows[k].sheets.RAs.rows[1][7]));
  for (const c of [1, 2])
    for (const key of Object.keys(copies[0]).filter(k => k !== '_acct'))
      assert.strictEqual(copies[c][key], copies[0][key], ['', 'new', 'mixed'][c] + ': ' + key);
  assert.ok(Object.keys(JSON.parse(copies[0]['reefid-sync-seaslug-progress'])).every(k => k === '~level' || /^seaslug:/.test(k)));
  assert.ok(Object.keys(JSON.parse(copies[0]['reefid-sync-coral-progress'])).includes('coral:genus:Acropora'), 'the corals’ too (step 6c)');
  const tree = k => vm.runInContext('boardUnits_(CORE_.subjectOf("seaslug"))', rows[k].ctx);
  assert.deepStrictEqual(
    copy(tree('old')),
    GEN.map(g => up(g.u))
  );
  assert.deepStrictEqual(copy(tree('new')), copy(tree('old')));
});

test('a sheet switched in the middle of its life: its log and copies from before, its caches warm, every player replayed as before (A5, B1)', () => {
  // x: switched after the first half of every player's answers; ref: never. Both see the same requests.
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
  // everything warm: the replays kept, the units cached
  both.forEach(s => (load(s, 'Ana', false), stats(s, false), board(s)));
  assert.ok(
    Object.keys(x.cache).some(k => /^sgen1?5?:seaslug/.test(k)),
    'the units are cached before the switch'
  );
  flip(x, true);
  // after the switch: the second halves, from an app that does not know the switch and from one that does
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
    // an app that does not know the switch: byte for byte what the unswitched sheet says
    same(replayOf(an), replayOf(r), who + ': unnamed');
    same(an.data, r.data, who + ': its copy');
    // one that does: the same, mapped
    assert.deepStrictEqual(replayOf(bn), C.idReplay(replayOf(r), up), who + ': named');
    assert.strictEqual(replayOf(bn).n, PLAYERS.find(p => p[0] === who)[2] - PLAYERS.find(p => p[0] === who)[1]);
  }
  // (the statistics and the boards are cached for minutes: both sheets made again, as they are when the cache has run out)
  [x, ref].forEach(s => Object.keys(s.cache).forEach(k => /^(stats|board)/.test(k) && delete s.cache[k]));
  same(stats(x, false), stats(ref, false), 'the pooled statistics, unnamed');
  assert.deepStrictEqual(stats(x, true), C.idStats(stats(ref, false), up), 'the pooled statistics, named');
  same(board(x), board(ref), 'the board');
  // a log of both spellings, in one tab
  const H = n => col(n)(x),
    forms = new Set(
      x.sheets.Answers.rows
        .slice(1)
        .filter(r => r[17] === 'seaslug')
        .map(r => /^seaslug:/.test(r[H('Genus shown')]))
    );
  assert.deepStrictEqual([...forms].sort(), [false, true], 'the rows from before are still in the old form, and are read as the scheme’s');
  // the structure stamp is the same (A7)
  assert.strictEqual(vm.runInContext("subjSt_('seaslug')", x.ctx), vm.runInContext("subjSt_('seaslug')", ref.ctx));
});

test('the load by POST names the subject too (idform in the body): the same reply as the GET (REE-371)', () => {
  const s = sheet(true);
  save(s, 'Ana', answers('Ana', 0, 20, neu), neu, true);
  const pairs = {av: '1', rv: '0', rv_seaslug: '0', light: '1', pt: '0', idform: 'seaslug'};
  const g = s.get({name: 'Ana', pin: '1234', ...pairs}),
    p = s.post({ld: 1, gname: 'Ana', gpin: '1234', ...pairs});
  same(p, g, 'the POST and the GET');
  assert.ok(
    Object.keys(replayOf(p).rec).every(k => k === '~level' || /^seaslug:/.test(k)),
    'in the scheme'
  );
  const old = s.post({ld: 1, gname: 'Ana', gpin: '1234', ...{...pairs, idform: undefined}});
  assert.ok(
    Object.keys(replayOf(old).rec).every(k => k === '~level' || /^[fgs]c?i?:/.test(k)),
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
    const A = answers('Ana', i * 8, i * 8 + 8, S);
    save(x, 'Ana', A, S, ask, {at: undefined});
    save(ref, 'Ana', answers('Ana', i * 8, i * 8 + 8, old), old, false);
    n += 8;
    const rx = load(x, 'Ana', ask);
    assert.strictEqual(replayOf(rx).n, n, 'turn ' + i + ': every answer once');
  });
  const o = load(x, 'Ana', false),
    nw = load(x, 'Ana', true),
    r = load(ref, 'Ana', false);
  same(replayOf(o), replayOf(r), 'the old app’s replay');
  assert.deepStrictEqual(replayOf(nw), C.idReplay(replayOf(r), up));
  same(o.data, r.data, 'the old app’s copy');
  assert.deepStrictEqual(
    Object.keys(JSON.parse(nw.data['reefid-sync-seaslug-progress'])).sort(),
    Object.keys(JSON.parse(r.data['reefid-sync-seaslug-progress'])).map(up).sort()
  );
  assert.strictEqual(rowsOf(x, 'seaslug').length, 32);
  // an anonymous claim: the device’s answers, sent in either spelling, become the name’s
  const y = sheet(true);
  y.post({anon: 'devanon201', anonAnswers: answers('Dee', 0, 10, neu), rv: 0, rvs: {seaslug: 0}, idform: ['seaslug'], av: '190'});
  y.post({anon: 'devanon201', anonAnswers: answers('Dee', 10, 20, old), rv: 0, rvs: {seaslug: 0}, av: '190'});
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
  // a device sends its kept answers again: the old ones, then the same answers in the scheme
  assert.ok(save(x, 'Ana', A, old, false).log);
  assert.ok(save(x, 'Ana', answers('Ana', 0, 30, neu), neu, true).log);
  assert.strictEqual(rowsOf(x, 'seaslug').length, 30, 'each answer logged once');
  const after = load(x, 'Ana', false);
  same(replayOf(after), replayOf(before), 'the replay is the one before');
  assert.deepStrictEqual(replayOf(load(x, 'Ana', true)), C.idReplay(replayOf(before), up));
});

test('no unit the log holds is unknown to the alias tables, and the corals and the fish replay as they did (B2, B4)', () => {
  const x = sheet(true),
    ref = sheet(false);
  for (const s of [x, ref]) {
    save(s, 'Ana', answers('Ana', 0, 30, old), old, false);
    s.post({
      name: 'Fay',
      pin: '1234',
      data: {'reefid-sync-fish-progress': '{}'},
      summary: {},
      rv: 0,
      rvs: {fish: 0},
      answers: Array.from({length: 12}, (_, i) => ({
        id: 'fi' + i,
        t: T(200 + i),
        s: 'fish',
        rk: 'family',
        g: 'f:Damselfishes',
        a: i % 4 === 3 ? 'f:Wrasses' : 'f:Damselfishes',
        ok: i % 4 === 3 ? 0 : 1,
        m: 'quiz|c',
        ph: 'fi100',
        e: 0.7,
        th: 1,
        sc: {d: 0, r: 1},
        ch: 'f:Damselfishes f:Wrasses f:Angelfishes f:Butterflyfishes'
      }))
    });
  }
  const H = n => col(n)(x);
  for (const r of rowsOf(x, 'seaslug')) {
    for (const v of [r[H('Genus shown')], r[H('Answered')], ...String(r[H('Choices')]).split(' ')].filter(Boolean)) {
      assert.ok(C.idParts(v), 'a unit of the scheme: ' + v);
      assert.ok(!(C.idUp(v, 'seaslug') !== v), 'the table maps nothing further: ' + v);
    }
  }
  const f = s => s.get({name: 'Fay', pin: '1234', rv: '0', rv_fish: '0', light: '1'});
  same(f(x), f(ref), 'the fish’s load: byte for byte');
  const c = s => s.get({name: 'Ana', pin: '1234', rv: '0', light: '1'});
  same(c(x).replay, c(ref).replay, 'the corals’ replay');
});

test('a unit’s caches are keyed apart by the form it is kept in: nothing cached before the switch is read after it', () => {
  const x = sheet(false);
  save(x, 'Ana', answers('Ana', 0, 20, old), old, false);
  load(x, 'Ana', false);
  const before = Object.keys(x.cache).filter(k => /seaslug/.test(k));
  assert.ok(before.length && before.every(k => !/seaslug~s/.test(k)));
  flip(x, true);
  load(x, 'Ana', true);
  const after = Object.keys(x.cache).filter(k => /seaslug~s/.test(k));
  assert.ok(after.length, 'new keys: ' + before.join(' '));
  assert.ok(
    Object.keys(x.cache)
      .filter(k => /^(sgen|stree|svar|scur)/.test(k) && /fish|coral/.test(k))
      .every(k => /~s/.test(k)),
    'the others’ keys, in the scheme already (steps 6b and 6c), are as they were'
  );
});
