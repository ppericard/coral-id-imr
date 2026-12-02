require('./slot.js').testGuard();
// The sea slugs' switch to the id scheme (REE-256 step 6a, docs/reviews/2026-11-23-one-id-scheme.md §3 row 6a and §4): the
// sea slugs' units are spelt subject:rank:Key in the content as the app and the sheet read it, in the sheet's keeping and
// computing, in the device's stores and in the routes, and the corals and the fish are untouched. Part 1: the engine's
// functions (A1, A2, A9); part 2: the sheet on its in-memory stand-in (tests/gas.js; A3 to A7, B1 to B4), each proof a
// differential run of the same script with the switch on and off; part 3: the device (A10). Made-up players only, nothing
// leaves this process (rules D1, D2).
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
const SS = C.subjectOf('seaslug'),
  FSUBJ = C.subjectOf('fish'),
  OFF = {...SS, renamed: undefined}; // the sea slugs before the switch
const up = id => C.idUp(id, 'seaslug'),
  down = id => C.idDown(id);
// every id a value holds, mapped (keys, values, the halves of a pair)
const mapIds = (v, f) => C.idsRead(v, f);

// ---- part 1: the engine ----

const RAW = {f: J('seaslug.json'), gm: J('seaslug-game.json'), cur: J('curation.json')};
const NEWF = C.idsOfFile(RAW.f, 'seaslug.json');
const units = F => C.treeGen(F, {}, undefined, C.unitRankOf(SS));

test('the switch is data: SUBJECTS renamed scheme, on the sea slugs alone', () => {
  assert.deepStrictEqual(C.idSwitchedList(), ['seaslug']);
  assert.strictEqual(C.idSwitched('seaslug'), true);
  for (const id of ['coral', 'fish', 'nope', undefined]) assert.strictEqual(C.idSwitched(id), false, String(id));
  assert.strictEqual(C.ansFmtOf(SS), 2, 'record format 2 for its answers');
  assert.strictEqual(C.ansFmtOf(FSUBJ), C.ANS_FMT);
  assert.strictEqual(C.ansFmtOf(C.subjectOf('coral')), C.ANS_FMT);
  assert.deepStrictEqual(C.ctxOf('b1', 7, SS), {b: 'b1', r: 7, f: 2});
  assert.deepStrictEqual(C.ctxOf('b1', 7), {b: 'b1', r: 7, f: C.ANS_FMT});
  // a rules version of its own, no rule change, silent
  const v = C.SEASLUG_RVS.find(x => /subject:rank:Key/.test(x.why));
  assert.deepStrictEqual([v.v, v.msg], [7, null]);
  assert.ok(C.rvOf('seaslug') >= 7);
});

test('idKept: the form each subject is kept in; idAsk: the form of the asker', () => {
  assert.strictEqual(C.idKept('g:Goniobranchus', 'seaslug'), 'seaslug:genus:Goniobranchus');
  assert.strictEqual(C.idKept('seaslug:genus:Goniobranchus', 'seaslug'), 'seaslug:genus:Goniobranchus', 'idempotent');
  assert.strictEqual(C.idKept('seaslug:genus:Goniobranchus'), 'seaslug:genus:Goniobranchus', 'it names its subject');
  assert.strictEqual(C.idKept('g:Goniobranchus', 'fish'), 'g:Goniobranchus', 'another subject: as it is');
  assert.strictEqual(C.idKept('g:Goniobranchus'), 'g:Goniobranchus', 'no subject: the corals, as it is');
  assert.strictEqual(C.idKept('fish:genus:Chromis'), 'g:Chromis', 'an id of an unswitched subject goes to the form kept: the old one');
  assert.strictEqual(C.idKept('coral:genus:Acropora', 'coral'), 'Acropora');
  for (const x of ['~level', '', 'quiz-duel', '_sbasics']) assert.strictEqual(C.idKept(x, 'seaslug'), x, x);
  assert.deepStrictEqual([C.idKept(5, 'seaslug'), C.idKept(null, 'seaslug')], [5, null]);
  const named = C.idAsk(['seaslug']),
    none = C.idAsk([]);
  assert.strictEqual(named('g:X', 'seaslug'), 'seaslug:genus:X');
  assert.strictEqual(named('seaslug:genus:X', 'seaslug'), 'seaslug:genus:X');
  assert.strictEqual(none('seaslug:genus:X', 'seaslug'), 'g:X', 'an app that does not name the subject: the ids of before the scheme');
  assert.strictEqual(none('g:X', 'seaslug'), 'g:X');
  assert.strictEqual(none('g:X', 'fish'), 'g:X', 'a subject not switched, not named: as it is');
  assert.strictEqual(C.idAsk(['fish'])('g:X', 'fish'), 'fish:genus:X', 'named though not switched: the scheme, as step 4');
});

test('the sea slugs’ files read as the scheme’s: every unit id spelt subject:rank:Key, and the file as it was when mapped back', () => {
  assert.notStrictEqual(NEWF, RAW.f);
  [...NEWF.families, ...NEWF.genera].forEach(x => {
    const p = C.idParts(x.id);
    assert.ok(p && p.subject === 'seaslug', x.id);
    assert.strictEqual(p.rank, x.id.includes(':genus:') ? 'genus' : 'family');
    assert.ok(C.ID_RE.test(x.id));
  });
  assert.deepStrictEqual(mapIds(NEWF, down), RAW.f, 'a round trip is the file');
  assert.strictEqual(C.idsOfFile(NEWF, 'seaslug.json'), NEWF, 'idempotent: the very same file');
  const G = C.idsOfFile(RAW.gm, 'seaslug-game.json');
  assert.ok(Object.keys(G.photos).every(k => /^seaslug:family:/.test(k)));
  assert.deepStrictEqual(mapIds(G, down), RAW.gm);
  // the curation: its sea slug part in the scheme's spelling, the rest as it is
  const K = C.idsOfFile(RAW.cur, 'curation.json');
  assert.deepStrictEqual(K.fish, RAW.cur.fish);
  assert.deepStrictEqual(K.genera, RAW.cur.genera);
  assert.deepStrictEqual(mapIds(K.seaslug, down), RAW.cur.seaslug);
  const flags = Object.values(K.seaslug.flag || {});
  assert.ok(flags.length && flags.every(f => /^seaslug:(family|genus):/.test(f.unit)), 'the flags name their unit in the scheme');
  const Ko = C.idsOfFile(RAW.cur, 'curation.json', true);
  assert.strictEqual(Ko.fish, RAW.cur.fish, 'own: what is not the subject’s is the very same object');
  assert.deepStrictEqual(Ko.seaslug, K.seaslug);
  // the others are read as they were: the same object when nothing moves
  for (const f of ['data.json', 'fish.json', 'fish-game.json', 'fish-photos.json']) {
    const x = J(f);
    assert.strictEqual(C.idsOfFile(x, f), x, f);
    assert.strictEqual(C.idsOfFile(x, f, true), x, f);
  }
});

// Codex, PR #1714: an edit the admin published keeps its place under the scheme. A keyed slot's name holds a unit id
// (lsrc/g:Nembrotha: the look-alike line of a pair), so it moves with the node's id and the file's own keys; else
// contentEntries finds no such line and the edit is orphaned (A1: curation is never changed automatically).
test('the curation’s keyed slots (lsrc/<unit>) read in the scheme: a published edit of a look-alike line still applies (A1)', () => {
  const g = NEWF.genera.find(x => x.lsrc && Object.keys(x.lsrc).length),
    k = Object.keys(g.lsrc)[0],
    line = [{t: 'My own line', u: 'https://example.org/x'}],
    // as the admin writes it, in the old ids
    cur = {
      seaslug: {
        content: {nodes: {[down(g.id)]: {['lsrc/' + down(k)]: {v: line, was: g.lsrc[k], t: 1, by: 'ed'}}}},
        flag: {}
      }
    },
    got = C.idsOfFile(cur, 'curation.json');
  assert.deepStrictEqual(Object.keys(got.seaslug.content.nodes), [g.id], 'the node');
  assert.deepStrictEqual(Object.keys(got.seaslug.content.nodes[g.id]), ['lsrc/' + k], 'the slot name holds the unit in the scheme');
  const L = C.contentEntries(SS, NEWF, C.contentOf(got, SS));
  assert.deepStrictEqual(
    L.map(x => [x.node, x.slot, x.state]),
    [[g.id, 'lsrc/' + k, 'fresh']],
    'not an orphan'
  );
  const R = C.contentApply(SS, NEWF, got);
  assert.deepStrictEqual(R.genera.find(x => x.id === g.id).lsrc[k], line, 'the edit is in force');
  // read back in the old ids (the sheet and the admin read the file so): the file as it was written
  assert.deepStrictEqual(mapIds(got, down), cur);
  assert.strictEqual(C.idsOfFile(got, 'curation.json', true), got, 'idempotent (the app’s read)');
  // the other subjects' slots, and any slot name that holds no unit, as they are
  const fish = {fish: {content: {nodes: {'f:Damselfishes': {'look/f:Angelfishes': {v: 'x'}, cues: {v: ['a/b:c']}}}}}};
  assert.strictEqual(C.idsOfFile(fish, 'curation.json', true), fish, 'own: the fish’s part untouched');
});

test('its units, the replay’s units and the leaderboard tree: the old ones mapped, nothing else moves (A1)', () => {
  const O = units(RAW.f),
    N = units(NEWF);
  assert.deepStrictEqual(Object.keys(N.gen), Object.keys(O.gen).map(up), 'the same units, in the same order');
  for (const [k, g] of Object.entries(O.gen)) {
    const n = N.gen[up(k)];
    assert.strictEqual(n.name, g.name, k);
    assert.strictEqual(n.id, up(k));
  }
  for (const lv of ['sci']) {
    const o = C.treeSpUnits(RAW.f, O, lv),
      n = C.treeSpUnits(NEWF, N, lv);
    assert.ok(o.length > 100);
    assert.deepStrictEqual(
      n.map(u => [u.id, u.family, u.genus, u.from, u.look]),
      o.map(u => [up(u.id), up(u.family), up(u.genus), up(u.from), u.look.map(up)])
    );
    n.forEach(u => assert.ok(C.ID_RE.test(u.id) && /^seaslug:sciname:/.test(u.id), u.id));
  }
  assert.deepStrictEqual(C.treeReplayGen(NEWF, 'genus'), mapIds(C.treeReplayGen(RAW.f, 'genus'), up), 'the replay’s units');
  assert.deepStrictEqual(C.treeBoardTree(NEWF), C.idBoard(C.treeBoardTree(RAW.f), up), 'the leaderboard tree');
  // the species level as a fish unit keeps its form: the fish file reads as it did
  const fish = J('fish.json'),
    FU = C.treeSpUnits(fish, units2(fish), 'sci');
  assert.ok(
    FU.every(u => /^sci:/.test(u.id)),
    'the fish’s species units are the old ones'
  );
  assert.strictEqual(C.spUnitId('sci', 's119434'), 'sci:s119434');
  assert.strictEqual(C.spUnitId('sci', 's119434', 'seaslug'), 'seaslug:sciname:s119434');
  assert.strictEqual(C.spUnitId('sci', 'x:goniobranchus-sp5', 'seaslug'), 'seaslug:sciname:xgoniobranchussp5');
  assert.strictEqual(C.spUnitId('cn', 's091', 'fish'), 's:s091', 'a subject not switched: the old spelling');
  // levels read from either spelling
  assert.deepStrictEqual(
    [
      'seaslug:family:A',
      'seaslug:genus:A',
      'seaslug:sciname:s1',
      'seaslug:species:s1',
      'f:A',
      'g:A',
      'sci:s1',
      's:s1',
      'Acropora',
      'coral:genus:Acropora'
    ].map(C.levelOf),
    ['family', 'genus', 'sci', 'cn', 'family', 'genus', 'sci', 'cn', '', '']
  );
});
const units2 = F => C.treeGen(F, {}, undefined, '');

// every id the content holds as a unit is valid and none repeats or collides but for case
test('the sea slugs’ ids pass the contract (A1): shape, caps, no duplicate, none equal but for case', () => {
  const all = Object.keys(units(NEWF).gen).concat(C.treeSpUnits(NEWF, units(NEWF), 'sci').map(u => u.id));
  assert.strictEqual(new Set(all).size, all.length);
  assert.strictEqual(new Set(all.map(x => x.toLowerCase())).size, all.length);
  all.forEach(x => assert.ok(C.ID_RE.test(x) && x.length <= 64 && C.idParts(x).subject === 'seaslug', x));
});

test('renameUnits and renameLogEntry: the sea slugs’ records and answers in the scheme, the others untouched (A2, A4)', () => {
  const rec = {
    'g:Goniobranchus': {ok: 3, ko: 1, conf: {'g:Hypselodoris': 2}, off: {'g:Chromodoris': 1}, dd: 2, ro: 1},
    'sci:s119434': {ok: 1, ko: 0, fc: {'sci:s119429': 1}, fo: {'sci:s119429': 2}},
    '~level': {ok: 4, ko: 1, th: 0.3},
    _sbasics: 1
  };
  const r = C.renameUnits(SS, rec);
  assert.deepStrictEqual(Object.keys(r), ['~level', '_sbasics', 'seaslug:genus:Goniobranchus', 'seaslug:sciname:s119434']);
  assert.deepStrictEqual(r['seaslug:genus:Goniobranchus'].conf, {'seaslug:genus:Hypselodoris': 2});
  assert.deepStrictEqual(r['seaslug:genus:Goniobranchus'].dd, 2, 'the device-only facts stay');
  assert.deepStrictEqual(r['seaslug:sciname:s119434'].fo, {'seaslug:sciname:s119429': 2});
  assert.strictEqual(C.renameUnits(SS, r), r, 'idempotent: the very same object');
  assert.deepStrictEqual(mapIds(r, down), JSON.parse(JSON.stringify(rec)), 'mapped back: the record as it was');
  // an old and a new record of one unit (an old and a new app saved in turn): the busier one stays
  const both = C.renameUnits(SS, {'g:Goniobranchus': {ok: 5, ko: 0}, 'seaslug:genus:Goniobranchus': {ok: 2, ko: 0}});
  assert.deepStrictEqual(both, {'seaslug:genus:Goniobranchus': {ok: 5, ko: 0}});
  const f = {'f:Damselfishes': {ok: 1, ko: 0}};
  assert.strictEqual(C.renameUnits(FSUBJ, f), f, 'the fish: the very same object');
  // once a device has moved its ids (scheme false): the sea slugs' old ids are left as they are, never read again
  const old = {'g:Goniobranchus': {ok: 1, ko: 0}};
  assert.strictEqual(C.renameUnits(SS, old, false), old);
  assert.strictEqual(C.unitIn(SS, 'g:Goniobranchus', undefined, false), 'g:Goniobranchus');
  assert.strictEqual(C.unitIn(SS, 'g:Goniobranchus'), 'seaslug:genus:Goniobranchus');
  const a = {id: 'a1', s: 'seaslug', g: 'g:A', a: 'g:B', m: 'quiz-duel|g:A|g:B', ch: 'g:A g:B sci:s1', tn: 'A', ta: 'B', sp: 'x'};
  assert.deepStrictEqual(C.renameLogEntry(SS, a), {
    ...a,
    g: 'seaslug:genus:A',
    a: 'seaslug:genus:B',
    m: 'quiz-duel|seaslug:genus:A|seaslug:genus:B',
    ch: 'seaslug:genus:A seaslug:genus:B seaslug:sciname:s1'
  });
  const done = C.renameLogEntry(SS, a);
  assert.strictEqual(C.renameLogEntry(SS, done), done, 'idempotent');
  const fa = {id: 'a2', s: 'fish', g: 'f:Damselfishes', a: 'f:Wrasses', m: 'quiz', ch: 'f:Damselfishes f:Wrasses'};
  assert.strictEqual(C.renameLogEntry(FSUBJ, fa), fa, 'the fish: the very same entry');
});

test('an answer-log row of a switched subject is read in the scheme, any other as it is', () => {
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
  const s = row('seaslug', 'g:A', 'g:B', 'quiz-duel|g:A|g:B', 'g:A g:B', [
    ['t', 'g:A', 'ph1'],
    ['c', 'g:B', 's'],
    ['r', 'genus', 'names']
  ]);
  const k = C.idRowKept(s);
  assert.deepStrictEqual(
    [k[2], k[3], k[5], k[11]],
    ['seaslug:genus:A', 'seaslug:genus:B', 'quiz-duel|seaslug:genus:A|seaslug:genus:B', 'seaslug:genus:A seaslug:genus:B']
  );
  assert.strictEqual(
    k[28],
    JSON.stringify([
      ['t', 'seaslug:genus:A', 'ph1'],
      ['c', 'seaslug:genus:B', 's'],
      ['r', 'genus', 'names']
    ])
  );
  assert.strictEqual(C.idRowKept(k), k, 'idempotent: the same row');
  assert.strictEqual(s[2], 'g:A', 'never changed in place');
  const f = row('fish', 'g:A', 'g:B', 'quiz', 'g:A g:B');
  assert.strictEqual(C.idRowKept(f), f);
  const c = row('', 'Acropora', 'Montipora', 'quiz', 'Acropora Montipora');
  assert.strictEqual(C.idRowKept(c), c);
  const short = ['Ana', '', 'g:A'];
  assert.strictEqual(C.idRowKept(short), short);
});

// ---- the routes (A9) ----

test('addresses: every page key of the sea slugs round-trips through routeOut and routeIn, and an address of today opens the same page (A9)', () => {
  const N = units(NEWF),
    names = Object.keys(N.gen),
    sheets = C.treeSheets(NEWF),
    reach = key => sheets.go(C.sheetIdOf(SS, key.slice(2)));
  const keys = [];
  names.forEach(u => keys.push('g-' + C.sheetIdOf(SS, u)));
  // the sheet ids a species opens: by name, and by its scientific unit
  Object.values(sheets.sp)
    .slice(0, 40)
    .forEach(s => {
      keys.push('g-' + sheets.go(C.sheetIdOf(SS, C.spUnitId('sci', s.id, 'seaslug'))));
      keys.push('g-' + C.sheetIdOf(SS, C.spUnitId('sci', s.id, 'seaslug')));
    });
  const g = names.filter(n => N.gen[n].rank === 'genus' || /:genus:/.test(n));
  for (let i = 0; i + 1 < Math.min(g.length, 30); i++) {
    keys.push('cmp-' + g[i] + '|' + g[i + 1], 'cmp|' + g[i] + '|' + g[i + 1], 'quiz-duel|' + g[i] + '|' + g[i + 1]);
  }
  keys.push('genera', 'quiz', 'cmp', 'quiz-duel', 'progress');
  let n = 0;
  keys.forEach(k => {
    const oldK = oldKey(k),
      addr = C.routeOut(k, SS),
      was = C.routeOut(oldK, OFF);
    assert.ok(addr !== null, k);
    assert.strictEqual(addr, was, 'the address of ' + k + ' is the one the old key had');
    const back = C.routeIn(addr);
    assert.strictEqual(back.S.id, 'seaslug');
    // a species' sheet id is spelt as the sheet knows it (s:<its scientific unit>, in either spelling): the page it opens is the one
    if (/^g-s:/.test(k)) assert.strictEqual(reach(back.key), reach(k), 'the address opens the same sheet as ' + k + ' (' + addr + ')');
    else assert.strictEqual(back.key, k, 'the address opens the page key ' + k + ' (' + addr + ')');
    // idempotent: the address of an old key under the switch is the same
    assert.strictEqual(C.routeOut(oldK, SS), addr, 'an old key too');
    n++;
  });
  assert.ok(n > 100, String(n));
  // the corals and the fish: addresses unchanged by the switch (the same function, nothing named)
  const fish = C.subjectOf('fish');
  for (const k of ['g-f:Damselfishes', 'g-g:Chromis', 'cmp-g:Chromis|g:Naso', 'quiz-duel|f:Wrasses|f:Anthias', 'g-s:Chromis ternatensis'])
    assert.strictEqual(C.routeIn(C.routeOut(k, fish)).key, k, k);
  assert.strictEqual(C.routeOut('g-Acropora'), C.routeOut('g-Acropora', {...C.subjectOf('coral')}));
});
// a page key with its units in the old spelling, as a bookmark or an old link made it
function oldKey(k) {
  const [b, ...a] = k.split('|');
  const dn = x => C.idDown(x);
  if (b.startsWith('g-')) {
    const id = b.slice(2),
      q = SS.sheets.species;
    return 'g-' + (id.startsWith(q) && C.idParts(id.slice(q.length)) ? q + dn(id.slice(q.length)) : dn(id));
  }
  if (b.startsWith('cmp-')) return ['cmp-' + dn(b.slice(4)), ...a.map(dn)].join('|');
  if (b === 'cmp' || b === 'quiz-duel') return [b, ...a.map(dn)].join('|');
  return k;
}
