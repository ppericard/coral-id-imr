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
const {curationOldText} = require('./curationold.js');

const ROOT = path.join(__dirname, '..'),
  // (curation.json is respelt, REE-256 lane F4; this suite is about reading the old spelling, so it reads it back: tests/curationold.js)
  text = f => (f === 'curation.json' ? curationOldText() : fs.readFileSync(path.join(ROOT, f), 'utf8')),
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

test('the switch is data: SUBJECTS renamed scheme, on the sea slugs (6a), the fish (6b) and the corals (6c)', () => {
  assert.deepStrictEqual(C.idSwitchedList(), ['coral', 'fish', 'seaslug']);
  assert.strictEqual(C.idSwitched('seaslug'), true);
  for (const id of ['nope', undefined]) assert.strictEqual(C.idSwitched(id), false, String(id));
  // record format 2 for its answers, now 3 (SEL_FMT: format 2's ids, and the selection record in the Context)
  assert.strictEqual(C.SEL_FMT, 3);
  assert.strictEqual(C.ansFmtOf(SS), C.SEL_FMT, 'the scheme’s record format for its answers');
  assert.strictEqual(C.ansFmtOf(FSUBJ), C.SEL_FMT, 'and the fish’s, from step 6b');
  assert.strictEqual(C.ansFmtOf(C.subjectOf('coral')), C.SEL_FMT, 'and the corals’, from step 6c');
  assert.deepStrictEqual(C.ctxOf('b1', 7, SS), {b: 'b1', r: 7, f: C.SEL_FMT});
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
  assert.strictEqual(C.idKept('g:Goniobranchus', 'coral'), 'g:Goniobranchus', 'a word that is no coral’s unit: as it is');
  assert.strictEqual(C.idKept('g:Goniobranchus'), 'g:Goniobranchus', 'no subject: as it is');
  assert.strictEqual(C.idKept('fish:genus:Chromis'), 'fish:genus:Chromis', 'the fish’s are kept in the scheme too, from step 6b');
  assert.strictEqual(C.idKept('coral:genus:Acropora'), 'coral:genus:Acropora', 'the corals’ are kept in the scheme too, from step 6c');
  assert.strictEqual(C.idKept('coral:genus:Acropora', 'coral'), 'coral:genus:Acropora');
  assert.strictEqual(C.idKept('Acropora', 'coral'), 'coral:genus:Acropora', 'a bare name read with its subject');
  assert.strictEqual(C.idKept('Acropora'), 'Acropora', 'with no subject a bare name is no unit’s');
  for (const x of ['~level', '', 'quiz-duel', '_sbasics']) assert.strictEqual(C.idKept(x, 'seaslug'), x, x);
  assert.deepStrictEqual([C.idKept(5, 'seaslug'), C.idKept(null, 'seaslug')], [5, null]);
  const named = C.idAsk(['seaslug']),
    none = C.idAsk([]);
  assert.strictEqual(named('g:X', 'seaslug'), 'seaslug:genus:X');
  assert.strictEqual(named('seaslug:genus:X', 'seaslug'), 'seaslug:genus:X');
  assert.strictEqual(none('seaslug:genus:X', 'seaslug'), 'g:X', 'an app that does not name the subject: the ids of before the scheme');
  assert.strictEqual(none('g:X', 'seaslug'), 'g:X');
  assert.strictEqual(none('g:X', 'coral'), 'g:X', 'a word that is no coral’s unit, an app that does not name the corals: as it is');
  assert.strictEqual(none('coral:genus:Acropora', 'coral'), 'Acropora', 'the corals, an app that does not name them: the names of before');
  assert.strictEqual(C.idAsk(['coral'])('Acropora', 'coral'), 'coral:genus:Acropora', 'named: the scheme');
  assert.strictEqual(none('fish:genus:X', 'fish'), 'g:X', 'the fish, an app that does not name them: the ids of before the scheme');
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
  assert.deepStrictEqual(mapIds(K.fish, down), RAW.cur.fish, 'the fish’s part is in the scheme too (step 6b)');
  assert.deepStrictEqual(
    Object.keys(K.genera),
    Object.keys(RAW.cur.genera).map(id => C.idUp(id, 'coral')),
    'the corals’ part (at the top level) is in the scheme too (step 6c, tests/idswitchcoral.test.js)'
  );
  assert.deepStrictEqual(mapIds(K.seaslug, down), RAW.cur.seaslug);
  const flags = Object.values(K.seaslug.flag || {});
  assert.ok(flags.length && flags.every(f => /^seaslug:(family|genus):/.test(f.unit)), 'the flags name their unit in the scheme');
  const Ko = C.idsOfFile(RAW.cur, 'curation.json', true);
  assert.strictEqual(Ko.quality, RAW.cur.quality, 'own: what no subject’s units key (photos, reports) is the very same object');
  assert.deepStrictEqual(Ko.seaslug, K.seaslug);
  // the corals’ data.json is read in the scheme too (step 6c); the others as they were: the same object when nothing moves
  const dj = J('data.json');
  assert.notStrictEqual(C.idsOfFile(dj, 'data.json'), dj);
  assert.deepStrictEqual(
    Object.keys(C.idsOfFile(dj, 'data.json', true).gen),
    Object.keys(dj.gen).map(id => C.idUp(id, 'coral'))
  );
  for (const f of ['fish-game.json', 'fish-photos.json']) {
    const x = J(f);
    assert.strictEqual(C.idsOfFile(x, f), x, f + ': keyed by entries and species, no id of the fish to move');
  }
  assert.notStrictEqual(C.idsOfFile(J('fish.json'), 'fish.json'), J('fish.json'));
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
  // the corals’ part (at the top level, step 6c): its node and its keyed slot move, a slot that holds no unit as it is
  const coral = {content: {nodes: {Acropora: {'look/Montipora': {v: 'x'}, cues: {v: ['a/b:c']}}}}};
  const moved = C.idsOfFile(coral, 'curation.json', true);
  assert.deepStrictEqual(Object.keys(moved.content.nodes), ['coral:genus:Acropora']);
  assert.deepStrictEqual(Object.keys(moved.content.nodes['coral:genus:Acropora']), ['look/coral:genus:Montipora', 'cues']);
  assert.strictEqual(moved.content.nodes['coral:genus:Acropora'].cues, coral.content.nodes.Acropora.cues, 'no unit in it: as it was');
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
  // the fish file as the admin and the tools read it (raw, in the old ids: the spelling is the file’s own, idSubjectOf) gives
  // the old units; the app and the sheet read it through idsOfFile, in the scheme (tests/idswitchfish.test.js)
  const fish = J('fish.json'),
    FU = C.treeSpUnits(fish, units2(fish), 'sci');
  assert.ok(
    FU.every(u => /^sci:/.test(u.id)),
    'the fish file as it is written: the species units are the old ones'
  );
  assert.strictEqual(C.spUnitId('sci', 's119434'), 'sci:s119434');
  assert.strictEqual(C.spUnitId('sci', 's119434', 'seaslug'), 'seaslug:sciname:s119434');
  assert.strictEqual(C.spUnitId('sci', 'x:goniobranchus-sp5', 'seaslug'), 'seaslug:sciname:xgoniobranchussp5');
  assert.strictEqual(C.spUnitId('cn', 's091', 'coral'), 's:s091', 'a subject not switched: the old spelling');
  assert.strictEqual(C.spUnitId('cn', 's091', 'fish'), 'fish:species:s091', 'the fish’s, from step 6b');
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
  const f = {Acropora: {ok: 1, ko: 0}};
  assert.deepStrictEqual(Object.keys(C.renameUnits(C.subjectOf('coral'), f)), ['coral:genus:Acropora'], 'the corals, switched in step 6c');
  const fo = {'f:Damselfishes': {ok: 1, ko: 0}};
  assert.deepStrictEqual(Object.keys(C.renameUnits(FSUBJ, fo)), ['fish:family:Damselfishes'], 'the fish, switched in step 6b');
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
  const fa = {id: 'a2', g: 'Acropora', a: 'Montipora', m: 'quiz', ch: 'Acropora Montipora'};
  assert.deepStrictEqual(
    [C.renameLogEntry(C.subjectOf('coral'), fa).g, C.renameLogEntry(C.subjectOf('coral'), fa).m],
    ['coral:genus:Acropora', 'quiz'],
    'the corals, switched in step 6c: the unit moves, the word of the mode does not'
  );
  assert.strictEqual(
    C.renameLogEntry(FSUBJ, {id: 'a2', s: 'fish', g: 'f:Damselfishes', a: 'f:Wrasses', m: 'quiz', ch: 'f:Damselfishes f:Wrasses'}).g,
    'fish:family:Damselfishes'
  );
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
  const f = row('fish', 'fish:genus:A', 'fish:genus:B', 'quiz', 'fish:genus:A fish:genus:B');
  assert.strictEqual(C.idRowKept(f), f, 'the fish’s, in the scheme already (step 6b)');
  const fo = row('fish', 'g:A', 'g:B', 'quiz', 'g:A g:B');
  assert.deepStrictEqual([C.idRowKept(fo)[2], C.idRowKept(fo)[11]], ['fish:genus:A', 'fish:genus:A fish:genus:B']);
  // the corals’ (a blank Subject is theirs), switched in step 6c: a bare name is read as the scheme’s, the mode’s words never
  const c = row('', 'Acropora', 'Montipora', 'quiz|c|k3', 'Acropora Montipora');
  assert.deepStrictEqual(
    [C.idRowKept(c)[2], C.idRowKept(c)[3], C.idRowKept(c)[5], C.idRowKept(c)[11]],
    ['coral:genus:Acropora', 'coral:genus:Montipora', 'quiz|c|k3', 'coral:genus:Acropora coral:genus:Montipora']
  );
  const short = ['Ana', '', 'g:A'];
  assert.strictEqual(C.idRowKept(short), short);
});

// ---- the routes (A9) ----

test('addresses: every page key of the sea slugs round-trips through routeOut and routeIn, and an address of today opens the same page (A9)', () => {
  const N = units(NEWF),
    names = Object.keys(N.gen),
    sheets = C.treeSheets(NEWF),
    reach = key => sheets.go(C.sheetIdOf(SS, key.slice(6)));
  const keys = [];
  names.forEach(u => keys.push('sheet-' + C.sheetIdOf(SS, u)));
  // the sheet ids a species opens: by name, and by its scientific unit
  Object.values(sheets.sp)
    .slice(0, 40)
    .forEach(s => {
      keys.push('sheet-' + sheets.go(C.sheetIdOf(SS, C.spUnitId('sci', s.id, 'seaslug'))));
      keys.push('sheet-' + C.sheetIdOf(SS, C.spUnitId('sci', s.id, 'seaslug')));
    });
  const g = names.filter(n => N.gen[n].rank === 'genus' || /:genus:/.test(n));
  for (let i = 0; i + 1 < Math.min(g.length, 30); i++) {
    keys.push('cmp-' + g[i] + '|' + g[i + 1], 'cmp|' + g[i] + '|' + g[i + 1], 'quiz-duel|' + g[i] + '|' + g[i + 1]);
  }
  keys.push('units', 'quiz', 'cmp', 'quiz-duel', 'progress');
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
    if (/^sheet-s:/.test(k)) assert.strictEqual(reach(back.key), reach(k), 'the address opens the same sheet as ' + k + ' (' + addr + ')');
    else assert.strictEqual(back.key, k, 'the address opens the page key ' + k + ' (' + addr + ')');
    // idempotent: the address of an old key under the switch is the same
    assert.strictEqual(C.routeOut(oldK, SS), addr, 'an old key too');
    n++;
  });
  assert.ok(n > 100, String(n));
  // the fish (switched in step 6b, tests/idswitchfish.test.js): the address of a key in the old ids is the one it always had,
  // and opens the page key with its units in the scheme; the corals’: nothing named, nothing moved
  const fish = C.subjectOf('fish'),
    FOFF = {...fish, renamed: {...fish.renamed, scheme: undefined}},
    K = x => C.unitIn(fish, x);
  for (const [k, want] of [
    ['sheet-f:Damselfishes', 'sheet-' + K('f:Damselfishes')],
    ['sheet-g:Chromis', 'sheet-' + K('g:Chromis')],
    ['cmp-g:Chromis|g:Naso', 'cmp-' + K('g:Chromis') + '|' + K('g:Naso')],
    ['quiz-duel|f:Wrasses|f:Anthias', 'quiz-duel|' + K('f:Wrasses') + '|' + K('f:Anthias')],
    ['sheet-s:Chromis ternatensis', 'sheet-s:Chromis ternatensis']
  ]) {
    assert.strictEqual(C.routeOut(k, fish), C.routeOut(k, FOFF), 'the address of ' + k + ' is the one it had');
    assert.strictEqual(C.routeIn(C.routeOut(k, fish)).key, want, k);
    assert.strictEqual(C.routeOut(want, fish), C.routeOut(k, FOFF), 'a key in the scheme gives that address');
  }
  // the corals (switched in step 6c, tests/idswitchcoral.test.js): the address keeps the bare name, the page key holds the unit
  assert.strictEqual(C.routeOut('sheet-coral:genus:Acropora'), 'coral/learn/genus/Acropora');
  assert.strictEqual(C.routeIn('#coral/learn/genus/Acropora').key, 'sheet-coral:genus:Acropora');
});
// a page key with its units in the old spelling, as a bookmark or an old link made it
function oldKey(k) {
  const [b, ...a] = k.split('|');
  const dn = x => C.idDown(x);
  if (b.startsWith('sheet-')) {
    const id = b.slice(6),
      q = SS.sheets.species;
    return 'sheet-' + (id.startsWith(q) && C.idParts(id.slice(q.length)) ? q + dn(id.slice(q.length)) : dn(id));
  }
  if (b.startsWith('cmp-')) return ['cmp-' + dn(b.slice(4)), ...a.map(dn)].join('|');
  if (b === 'cmp' || b === 'quiz-duel') return [b, ...a.map(dn)].join('|');
  return k;
}
