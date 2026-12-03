require('./slot.js').testGuard();
// The sheet after the corals' switch (REE-256 step 6c, docs/reviews/2026-11-23-one-id-scheme.md §4 A3 to A7, A11, B1 to B4), as
// tests/idswitchfishsheet.test.js for the fish (step 6b) and tests/idswitchsheet.test.js for the sea slugs (step 6a): the same
// script on the in-memory sheet (tests/gas.js), run twice on the same requests, with the corals' switch off (the corals as
// every subject is before it) and on. An app that names no subject gets the very reply it always had; an app that names the
// corals gets the reply of the script before the switch for an app that names them; what the script keeps and computes in is
// the scheme's spelling for the corals as for the fish and the sea slugs; and a sheet that is switched in the middle of its
// life (its log and copies from before, the caches warm) replays every player as before. The corals' own: the first path (the
// unprefixed rv and replay, the plain pooled statistics, the By genus tab, the summary's genera) and a blank Subject.
// The fish's and the sea slugs' replies stay byte for byte. Made-up players only, nothing leaves this process (rules D1, D2).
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
const CS = C.subjectOf('coral'),
  SWITCH = "(S => { S.renamed = Object.assign({}, S.renamed, {scheme: true}); })(CORE_.SUBJECTS.find(S => S.id === 'coral'))",
  UNSWITCH =
    "(S => { const R = Object.assign({}, S.renamed); delete R.scheme; S.renamed = R; })(CORE_.SUBJECTS.find(S => S.id === 'coral'))";
// A sheet; on: the switch (the script as it is) or off (the corals as before it). The sea slugs and the fish are switched in both.
function sheet(on, opts = {}) {
  const s = loadCodeGs({fetch: fetchOf(FILES), ...opts});
  if (!on) vm.runInContext(UNSWITCH, s.ctx);
  return s;
}
const flip = (s, on) => vm.runInContext(on ? SWITCH : UNSWITCH, s.ctx);
const up = id => C.idUp(id, 'coral'),
  down = id => C.idDown(id);
const old = id => id,
  neu = id => (typeof id === 'string' && id ? up(id) : id);

// ---- made-up players on the real coral units ----

const D = J('data.json');
// six genera of the slate with a photo each, in the old spelling (a bare name)
const GEN = ['Acropora', 'Montipora', 'Porites', 'Pocillopora', 'Stylophora', 'Goniopora'].map(u => {
  const L = Object.values(D.gen[u].views)
    .flat()
    .map(p => p.f);
  assert.ok(L.length >= 2, u + ' has photos');
  return {u, f: L};
});
const BON = 'Isopora';
assert.ok(D.x.gen[BON], 'a bonus genus of the extra genera');
const T = i => new Date(Date.UTC(2026, 10, 3, 6, 0, i)).toISOString();
// One player's answers, from index a to b, as an app queues them in the spelling S gives each unit: a choice question, a duel, a
// typed answer, "I don't know", a bonus genus, every mode's suffixes. The corals' rows carry no Subject (a blank one is the corals').
function answers(who, a, b, S) {
  return Array.from({length: b - a}, (_, k) => {
    const i = a + k,
      g = GEN[i % GEN.length],
      h = GEN[(i + 1) % GEN.length],
      wrong = i % 4 === 3,
      e = {
        id: who.toLowerCase() + i,
        t: T(i),
        ...(i % 2 ? {s: 'coral'} : {}),
        rk: 'genus',
        g: g.u,
        a: wrong ? h.u : g.u,
        ok: wrong ? 0 : 1,
        m: i % 7 === 5 ? 'quiz-duel|' + g.u + '|' + h.u : i % 9 === 8 ? 'quiz|t' : i % 5 === 1 ? 'quiz|c|h|k3' : 'quiz|c',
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
    if (i % 13 === 12) {
      // a bonus genus asked
      e.g = BON;
      e.a = BON;
      e.ok = 1;
      e.ch = [BON, g.u, h.u, GEN[(i + 2) % 6].u].join(' ');
    }
    e.of = [
      ['t', e.g, g.f[0]],
      ['c', e.g, 's'],
      ['c', h.u, 's']
    ];
    return C.idEntry(e, id => (id === '' ? id : S(id)));
  });
}
const copyOf = S => ({
  'reefid-sync-coral-progress': JSON.stringify({
    [S(GEN[0].u)]: {ok: 3, ko: 1, conf: {[S(GEN[1].u)]: 2}, off: {[S(GEN[2].u)]: 1}},
    [S(BON)]: {ok: 1, ko: 0},
    '~level': {ok: 4, ko: 1, th: 0.3}
  }),
  'reefid-sync-coral-intro': JSON.stringify({[S(GEN[0].u)]: [3, 1, 1000, 's', 3]}),
  'reefid-sync-coral-custom': JSON.stringify({g: [S(GEN[0].u), S(GEN[1].u)], t: 5}),
  'reefid-sync-fish-progress': JSON.stringify({'fish:family:Damselfishes': {ok: 2, ko: 0}, '~level': {ok: 2, ko: 0, th: 0.1}})
});
const summaryOf = S => ({
  learned: 0,
  seen: 1,
  total: 45,
  review: [S(GEN[0].u)],
  genera: Object.fromEntries(GEN.map((g, i) => [S(g.u), ['ok', 'weak', 'mid'][i % 3]])),
  boards: {fish: ['fish:family:Damselfishes', 'fish:family:Wrasses']}
});

// One request: a save of player who with answers A in the spelling S, naming the corals when ask.
function save(s, who, A, S, ask, extra = {}) {
  return s.post({
    name: who,
    pin: '1234',
    data: copyOf(S),
    summary: summaryOf(S),
    answers: A,
    rv: 0,
    ...(ask ? {idform: ['coral', 'fish', 'seaslug']} : {}),
    ...extra
  });
}
const load = (s, who, ask) => s.get({name: who, pin: '1234', rv: '0', light: '1', pt: '0', ...(ask ? {idform: 'coral,fish,seaslug'} : {})});
const stats = (s, ask) => s.get({stats: '1', ...(ask ? {idform: 'coral'} : {})});
const board = s => s.get({board: '1', s: 'coral'});
const J2 = o =>
  JSON.stringify(o)
    .replace(/"acct":"[a-f0-9]{12}"/g, '"acct":"_"')
    .replace(/"updated":"[^"]*"/g, '"updated":"_"');
const same = (a, b, msg) => {
  assert.deepStrictEqual(JSON.parse(J2(a)), JSON.parse(J2(b)), msg);
  assert.strictEqual(J2(a), J2(b), msg + ' (as text)');
};
const rowsOf = s => s.sheets.Answers.rows.slice(1).filter(r => r[17] === '' || r[17] === 'coral');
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

test('an app that names no subject (every app before the switch): the very replies it always had, byte for byte (A3, B2)', () => {
  const off = session(sheet(false), old, false),
    on = session(sheet(true), old, false);
  for (const k of Object.keys(off)) same(on[k], off[k], k);
  const rp = on.saveAna.replay;
  assert.ok(rp && Object.keys(rp.rec).length > 4, 'the replay was made');
  assert.ok(
    Object.keys(rp.rec).every(k => k === '~level' || !k.includes(':')),
    'in the names of before'
  );
  assert.ok(!/coral:genus:/.test(J2(on)), 'no id of the scheme in any reply');
  assert.ok(Object.keys(on.stats.photos).length > 0 && Object.keys(on.stats.gd).length > 0, 'the statistics were made');
  assert.ok(on.saveAna.hold !== undefined && on.saveAna.holdIds, 'the hold, the corals’ own');
});

test('an app that names the corals: the reply the script gave before the switch to an app that names them, in the scheme (A3, A5, B1, B3)', () => {
  const off = session(sheet(false), neu, true),
    on = session(sheet(true), neu, true);
  for (const k of Object.keys(off)) same(on[k], off[k], k);
  const rp = on.saveAna.replay;
  assert.ok(
    Object.keys(rp.rec).every(k => k === '~level' || /^coral:genus:/.test(k)),
    'the scheme’s ids'
  );
  // the replay, the copy and the statistics are the old ones with their keys mapped, player by player (B1, B3)
  const was = session(sheet(true), old, false);
  for (const [who] of PLAYERS) assert.deepStrictEqual(on['save' + who].replay, C.idReplay(was['save' + who].replay, up), who);
  assert.deepStrictEqual(on.stats, C.idStats(was.stats, up), 'the pooled statistics, the pairs with the smaller unit first');
  const coralOf = d => Object.fromEntries(Object.entries(d).filter(([k]) => /coral/.test(k)));
  assert.deepStrictEqual(
    coralOf(C.idCopy(on.load.data, (id, sid) => C.idDown(id), ['coral'])),
    coralOf(C.idCopy(was.load.data, (id, sid) => id, ['coral'])),
    'the corals’ part of the copy, mapped back, is the old one'
  );
  assert.deepStrictEqual(
    Object.keys(JSON.parse(on.load.data['reefid-sync-coral-progress'])).sort(),
    ['~level', up(GEN[0].u), up(BON)].sort()
  );
  assert.deepStrictEqual(
    Object.keys(JSON.parse(was.load.data['reefid-sync-coral-progress'])).sort(),
    ['~level', GEN[0].u, BON].sort(),
    'an app that names none: the names'
  );
  assert.deepStrictEqual([on.saveAna.hold, on.saveAna.holdIds], [was.saveAna.hold, was.saveAna.holdIds], 'the hold has no unit');
  same(on.board, was.board, 'the board');
  // the fish’s part of every reply, the other subjects' own, is byte for byte what it was
  assert.deepStrictEqual(JSON.parse(on.load.data['reefid-sync-fish-progress']), JSON.parse(off.load.data['reefid-sync-fish-progress']));
});

test('what the script keeps: the scheme’s ids for the corals, whichever the app sent, a blank Subject among the rows (A3, A4)', () => {
  const rows = {};
  for (const [k, S, ask] of [
    ['old', old, false],
    ['new', neu, true],
    ['mixed', (n => id => (n++ % 2 ? neu(id) : id))(0), false]
  ]) {
    const s = sheet(true);
    const A = answers('Ana', 0, 40, S).concat([
      // a fish answer, whose ids no switch of the corals moves
      {
        id: 'fi1',
        t: T(100),
        s: 'fish',
        rk: 'family',
        g: 'fish:family:Wrasses',
        a: 'fish:family:Damselfishes',
        ok: 0,
        m: 'quiz',
        ph: 'fi1',
        ch: 'fish:family:Wrasses fish:family:Damselfishes'
      }
    ]);
    save(s, 'Ana', A, S, ask);
    rows[k] = s;
  }
  const H = n => col(n)(rows.old);
  const ref = rowsOf(rows.old);
  assert.strictEqual(ref.length, 40);
  // the Genus shown, Answered, Choices and Mode: every genus in the scheme, no word of a mode turned into one
  const NAMES = new Set([...Object.keys(D.gen), ...Object.keys(D.x.gen)]);
  for (const r of ref) {
    for (const n of ['Genus shown', 'Answered', 'Choices', 'Mode'])
      for (const x of String(r[H(n)]).split(/[ |]/).filter(Boolean)) {
        assert.ok(!NAMES.has(x), n + ': a bare name is left: ' + x);
        if (/:/.test(x)) assert.ok(/^coral:genus:/.test(x), n + ' ' + x);
      }
    assert.ok(/^(quiz|quiz-duel)/.test(String(r[H('Mode')])), 'the game of the mode is a word: ' + r[H('Mode')]);
  }
  for (const k of ['new', 'mixed']) {
    const want = rowsOf(rows.old),
      got = rowsOf(rows[k]);
    assert.strictEqual(got.length, want.length, `${k}: the coral rows`);
    got.forEach((r, i) =>
      r.forEach((v, c) =>
        assert.strictEqual(
          JSON.stringify(v),
          JSON.stringify(want[i][c]),
          `${k}: coral row ${i} (${want[i][7]}), column ${rows.old.sheets.Answers.rows[0][c]}`
        )
      )
    );
    assert.strictEqual(
      JSON.stringify(rows[k].sheets.Answers.rows.slice(1).filter(r => r[17] === 'fish')[0]),
      JSON.stringify(rows.old.sheets.Answers.rows.slice(1).filter(r => r[17] === 'fish')[0]),
      'the fish’s row: as it was'
    );
  }
  // a mode that is a duel keeps its game and its suffixes, its two units in the scheme
  const duel = ref.find(r => /^quiz-duel/.test(String(r[H('Mode')])));
  assert.ok(/^quiz-duel\|coral:genus:[A-Za-z]+\|coral:genus:[A-Za-z]+$/.test(duel[H('Mode')]), duel[H('Mode')]);
  const suffixed = ref.find(r => /\|c\|h\|k3$/.test(String(r[H('Mode')])));
  assert.ok(suffixed, 'a mode with suffixes: quiz|c|h|k3, its words untouched');
  // Offered: the units of its items in the scheme, its roles untouched
  const of = JSON.parse(ref[0][H('Offered')]);
  assert.deepStrictEqual(
    of.map(x => x[0]),
    ['t', 'c', 'c']
  );
  assert.ok(of.every(x => /^coral:genus:/.test(x[1])));
  // "I don't know" is blank, never a unit
  assert.ok(
    ref.some(r => r[H('Answered')] === ''),
    'an "I don’t know" row'
  );
  // the saved copy and the summary: the copy in the scheme whoever sent it, both key names; the By genus tab keeps the names
  const copies = ['old', 'new', 'mixed'].map(k => JSON.parse(rows[k].sheets.RAs.rows[1][7]));
  for (const c of [1, 2])
    for (const key of Object.keys(copies[0]).filter(k => k !== '_acct'))
      assert.strictEqual(copies[c][key], copies[0][key], ['', 'new', 'mixed'][c] + ': ' + key);
  assert.ok(Object.keys(JSON.parse(copies[0]['reefid-sync-coral-progress'])).every(k => k === '~level' || /^coral:genus:/.test(k)));
  const bg = rows.old.sheets['By genus'].rows;
  assert.deepStrictEqual(
    bg[0].slice(2, 5),
    [...Object.keys(D.gen)].slice(0, 3),
    'the By genus tab’s columns are the genus names, as they were (until the one replay path, step 11)'
  );
  for (const k of ['new', 'mixed']) assert.deepStrictEqual(rows[k].sheets['By genus'].rows, bg, k + ': the same tab');
  // the sheet’s own scale (the units its Progress counts over) is in the scheme
  const scale = copy(vm.runInContext('scale_()', rows.old.ctx));
  assert.ok(scale.length >= 40 && scale.every(u => /^coral:genus:/.test(u)), 'the scale in the scheme');
  assert.deepStrictEqual(scale.map(down), copy(vm.runInContext('CORE_.gameOf(' + JSON.stringify(D) + ')', rows.old.ctx)));
  assert.deepStrictEqual(
    copy(vm.runInContext('sumUnits_()', rows.old.ctx)).slice(0, 3),
    Object.keys(D.gen).slice(0, 3).map(up),
    'the units read back from the tab’s header, in the scheme'
  );
});

test('a sheet switched in the middle of its life: its log and copies from before, its caches warm, every player replayed as before (A5, B1)', () => {
  const x = sheet(false),
    ref = sheet(false);
  const first = {},
    both = [x, ref];
  for (const [who, a, b] of PLAYERS) {
    const m = Math.floor((a + b) / 2);
    both.forEach(s => save(s, who, answers(who, a, m, old), old, false));
    first[who] = m;
  }
  both.forEach(s => (load(s, 'Ana', false), stats(s, false), board(s)));
  assert.ok(
    Object.keys(x.cache).some(k => /^gen1:coral$/.test(k) || /^stats17:coral$/.test(k) || /^slate1:coral$/.test(k)),
    'the corals’ caches are made before the switch: ' + Object.keys(x.cache).join(' ')
  );
  flip(x, true);
  // The switch is a new script version in life: the pooled statistics' snapshot written by the version before is no longer served
  // (statsOk_ reads the version it was written under) and the fold starts again (statsFold_ 'new version'); the test's script keeps
  // its VERSION, so the same is done by marking the log rewritten.
  assert.ok(
    /Number\(g\.meta\[1\]\) === VERSION/.test(vm.runInContext('statsOk_.toString()', x.ctx)),
    'a snapshot of another version is never served'
  );
  vm.runInContext('statsDirty_(true)', x.ctx);
  // (the corals' replays read the pooled statistics: the reference's cache, made over the first half, is dropped as the
  // switched sheet's key is new, so both read the statistics of the whole log)
  Object.keys(ref.cache).forEach(k => /^stats/.test(k) && delete ref.cache[k]);
  vm.runInContext('statsDirty_(true)', ref.ctx);
  // and the first request after the switch is an app's ?stats=1, which reads the game pools in their new form before any save's
  // replay (under the lock a pool not cached is not fetched, and the statistics made then are kept unchecked, chk 0)
  stats(x, false);
  stats(ref, false);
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
    same(an.replay, r.replay, who + ': unnamed');
    same(an.data, r.data, who + ': its copy');
    assert.deepStrictEqual(bn.replay, C.idReplay(r.replay, up), who + ': named');
    assert.strictEqual(bn.replay.n, PLAYERS.find(p => p[0] === who)[2] - PLAYERS.find(p => p[0] === who)[1]);
  }
  [x, ref].forEach(s => Object.keys(s.cache).forEach(k => /^(stats|board)/.test(k) && delete s.cache[k]));
  same(stats(x, false), stats(ref, false), 'the pooled statistics, unnamed');
  assert.deepStrictEqual(stats(x, true), C.idStats(stats(ref, false), up), 'the pooled statistics, named');
  same(board(x), board(ref), 'the board');
  const H = n => col(n)(x),
    forms = new Set(rowsOf(x).map(r => /^coral:genus:/.test(r[H('Genus shown')])));
  assert.deepStrictEqual([...forms].sort(), [false, true], 'the rows from before are still in the old form, and are read as the scheme’s');
  assert.strictEqual(
    vm.runInContext("subjSt_('coral')", x.ctx),
    vm.runInContext("subjSt_('coral')", ref.ctx),
    'the structure stamp is the same (A7)'
  );
});

test('the load by POST names the subject too (idform in the body): the same reply as the GET (REE-371)', () => {
  const s = sheet(true);
  save(s, 'Ana', answers('Ana', 0, 20, neu), neu, true);
  const pairs = {av: '1', rv: '0', light: '1', pt: '0', idform: 'coral,fish,seaslug'};
  const g = s.get({name: 'Ana', pin: '1234', ...pairs}),
    p = s.post({ld: 1, gname: 'Ana', gpin: '1234', ...pairs});
  same(p, g, 'the POST and the GET');
  assert.ok(
    Object.keys(p.replay.rec).every(k => k === '~level' || /^coral:genus:/.test(k)),
    'in the scheme'
  );
  const o = s.post({ld: 1, gname: 'Ana', gpin: '1234', ...{...pairs, idform: undefined}});
  assert.ok(
    Object.keys(o.replay.rec).every(k => k === '~level' || !k.includes(':')),
    'an app that names none: the names'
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
    assert.strictEqual(load(x, 'Ana', ask).replay.n, n, 'turn ' + i + ': every answer once');
  });
  const o = load(x, 'Ana', false),
    nw = load(x, 'Ana', true),
    r = load(ref, 'Ana', false);
  same(o.replay, r.replay, 'the old app’s replay');
  assert.deepStrictEqual(nw.replay, C.idReplay(r.replay, up));
  same(o.data, r.data, 'the old app’s copy');
  assert.deepStrictEqual(
    Object.keys(JSON.parse(nw.data['reefid-sync-coral-progress'])).sort(),
    Object.keys(JSON.parse(r.data['reefid-sync-coral-progress'])).map(up).sort()
  );
  assert.strictEqual(rowsOf(x).length, 32);
  // an anonymous claim: the device’s answers, sent in either spelling, become the name’s
  const y = sheet(true);
  y.post({anon: 'devanon201', anonAnswers: answers('Dee', 0, 10, neu), rv: 0, idform: ['coral', 'fish', 'seaslug'], av: '190'});
  y.post({anon: 'devanon201', anonAnswers: answers('Dee', 10, 20, old), rv: 0, av: '190'});
  const claim = save(y, 'Dee', [], neu, true, {anon: 'devanon201'});
  assert.strictEqual(claim.replay.n, 20);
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
  assert.strictEqual(rowsOf(x).length, 30, 'each answer logged once');
  same(load(x, 'Ana', false).replay, before.replay, 'the replay is the one before');
  assert.deepStrictEqual(load(x, 'Ana', true).replay, C.idReplay(before.replay, up));
});

test('no unit the log holds is unknown to the alias table, and the fish and the sea slugs replay as they did (B2, B4)', () => {
  const x = sheet(true);
  save(x, 'Ana', answers('Ana', 0, 30, old), old, false);
  const H = n => col(n)(x);
  for (const r of rowsOf(x)) {
    for (const v of [r[H('Genus shown')], r[H('Answered')], ...String(r[H('Choices')]).split(' ')].filter(Boolean)) {
      assert.ok(C.idParts(v), 'a unit of the scheme: ' + v);
      assert.ok(C.idUp(v, 'coral') === v, 'the table maps nothing further: ' + v);
    }
  }
  // the fish and the sea slugs: their replays are byte for byte those of a sheet whose corals are not switched
  const ref = sheet(false);
  save(ref, 'Ana', answers('Ana', 0, 30, old), old, false);
  const f = s => s.get({name: 'Ana', pin: '1234', rv: '0', rv_fish: '0', rv_seaslug: '0', light: '1', idform: 'fish,seaslug'});
  same(f(x).replays, f(ref).replays, 'the other subjects’ replays');
});

test('a unit’s caches are keyed apart by the form it is kept in: nothing cached before the switch is read after it', () => {
  const x = sheet(false);
  save(x, 'Ana', answers('Ana', 0, 20, old), old, false);
  load(x, 'Ana', false);
  stats(x, false);
  const before = Object.keys(x.cache).filter(k => /coral/.test(k));
  assert.ok(before.length && before.every(k => !/coral~s/.test(k)), 'before: ' + before.join(' '));
  assert.ok(
    Object.keys(x.cache).some(k => /^stats17:coral$/.test(k)),
    'the pooled statistics’ own cache'
  );
  flip(x, true);
  load(x, 'Ana', true);
  stats(x, true);
  const after = Object.keys(x.cache).filter(k => /coral~s/.test(k));
  assert.ok(after.length, 'new keys: ' + before.join(' '));
  assert.ok(
    after.some(k => /^stats17:coral~s$/.test(k)) && after.some(k => /^(sgen|scur|slate1|gen1|scale1)/.test(k)),
    'the pooled statistics and the units: ' + after.join(' ')
  );
  assert.ok(
    Object.keys(x.cache)
      .filter(k => /^(sgen|stree|svar|scur)/.test(k) && /fish|seaslug/.test(k))
      .every(k => /~s/.test(k)),
    'the others’ keys, already in the scheme, are as they were'
  );
});
