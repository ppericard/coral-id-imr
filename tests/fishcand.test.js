require('./slot.js').testGuard();
// The tree subjects' Candidates swiper (autosort.js "Fish Candidates", the `tree` builder of admin.js CAND_BUILD, in admin-fish.js): the queue
// lists what Pierre has not decided, the thinnest species first, stops at each species' target, keeps the fish
// auto-sort's Checks his to answer; his clicks write the fish part of the draft as the auto-sort does (tags and ease
// beside the add), never "out" (Not this) and never a coral key; his answers to Checks are timed for the agreement.
const test = require('node:test'),
  assert = require('node:assert');
const {
  treeQueue,
  treePlay,
  treeGameIn,
  treeAdd,
  treeReject,
  treeExclude,
  treeRun,
  treeCompare,
  treeSigs,
  treeStamp,
  treeIdx,
  treeKeepOf,
  treeNotThis,
  treeStateOf,
  treePhotoOn,
  treePhase,
  treePhotoSet,
  treeTag,
  treeUndo,
  autoCheck
} = require('../autosort.js');
const {merge3} = require('../core.js');

const ids = (() => {
  const out = [];
  for (let i = 2000; out.length < 40; i++) if (!autoCheck(`fish-q-cand-${i}`)) out.push(`fish-q-cand-${i}`);
  return out;
})();
const chkId = (() => {
  for (let i = 2000; ; i++) if (autoCheck(`fish-q-cand-${i}`)) return `fish-q-cand-${i}`;
})();
const ph = (f, o = f, x = {}) => ({f, o, t: 'X', ...x});

test('treeQueue: the thinnest species first, its photos together; best, alt, not judged, dup, then the easiest, whoever took them', () => {
  const cands = {
      s1: [ph(ids[0]), ph(ids[1])],
      s2: [ph(ids[2]), ph(ids[3], ids[3], {own: true}), ph(ids[4]), ph(ids[5]), ph(ids[6])],
      s3: [ph(ids[7])]
    },
    species = {s1: {id: 's1'}, s2: {id: 's2'}, s3: {id: 's3', cs: 1}},
    sug = {
      [ids[2]]: {jt: 'p1g0sm1', e: 5, k: 'dup'},
      [ids[3]]: {jt: 'p1g0sm1', e: 2, k: 'best'},
      [ids[4]]: {jt: 'p1g0sm1r', e: 2, k: 'best'},
      [ids[5]]: {jt: 'p1g0sm1', e: 4, k: 'best'},
      [ids[6]]: {jt: 'p1g0sm1', e: 5, k: 'alt'}
    },
    // s1 has one observation in play out of 8, s3 none out of 12 (a cheatsheet species), s2 none out of 8.
    F = {add: {[ids[1]]: 's1'}};
  const Q = treeQueue(cands, sug, species, F);
  assert.deepStrictEqual(
    Q.map(x => [x.sid, x.p.f]),
    [
      ['s2', ids[5]], // the best photos first, the easiest first
      ['s2', ids[4]], // at equal ease, the reference photo
      ['s2', ids[3]], // Pierre's own: no priority
      ['s2', ids[6]], // another angle
      ['s2', ids[2]], // a near-duplicate last (the pass is sure it goes: set aside)
      ['s3', ids[7]],
      ['s1', ids[0]] // 1 of 8 in play: thicker than the two empty species
    ]
  );
  assert.strictEqual(Q.find(x => x.p.f === ids[2]).aside, true);
  assert.deepStrictEqual(
    Q.filter(x => x.sid === 's3').map(x => [x.n, x.target]),
    [[0, 12]]
  );
  assert.ok(!Q.some(x => x.p.f === ids[1]), 'a photo in play is not a candidate');
});

test('treeQueue: what Pierre decided leaves it (in play, rejected, excluded, Not this); an auto decision he undid comes back', () => {
  const cands = {s1: [ph(ids[0]), ph(ids[1]), ph(ids[2]), ph(ids[3]), ph(ids[4])]},
    F = {
      add: {[ids[0]]: 's1'},
      seen: {[ids[1]]: 1},
      exclude: {[ids[2]]: 'excluded'},
      out: {[ids[3]]: 'x'},
      auto: {'2026-11-05': {[ids[4]]: '-at'}}
    };
  const Q = treeQueue(cands, {}, {s1: {}}, F);
  assert.deepStrictEqual(
    Q.map(x => x.p.f),
    [ids[4]]
  );
  assert.strictEqual(Q[0].aside, false);
});

test('treeQueue stops at the target: an observation more is "full", another photo of one in play is not; a Check never is', () => {
  const cands = {s1: []},
    F = {add: {}};
  for (let i = 0; i < 8; i++) {
    cands.s1.push(ph(ids[i], 'obs' + i));
    F.add[ids[i]] = 's1';
  }
  cands.s1.push(ph(ids[20], 'obs3'), ph(ids[21], 'obs99'), ph(chkId, 'obs98'));
  F.auto = {'2026-11-05': {[chkId]: '?a'}};
  const Q = treeQueue(cands, {}, {s1: {id: 's1'}}, F),
    by = Object.fromEntries(Q.map(x => [x.p.f, x]));
  assert.strictEqual(by[ids[20]].full, false, 'another photo of an observation in play adds none');
  assert.strictEqual(by[ids[21]].full, true);
  assert.strictEqual(by[chkId].full, false);
  assert.strictEqual(by[chkId].chk, true);
  assert.strictEqual(treePlay(cands, F).s1.size, 8);
  // A rejected add frees its observation: the species is under its target again.
  const G = treeReject(F, ids[0]);
  assert.strictEqual(treePlay(cands, G).s1.size, 7);
  assert.strictEqual(treeQueue(cands, {}, {s1: {}}, G).find(x => x.p.f === ids[21]).full, false);
});

test("treeQueue: Pierre's own are outside the room (REE-412): never full at the target, ranked by his own observations in play", () => {
  const cands = {s1: [], s2: [ph(ids[30], 'obs30')]},
    F = {add: {}};
  // s1: 9 observations in play, one of them his (obs0): the other observers' 8 meet the target; his pool's fill is 1 of 8.
  for (let i = 0; i < 9; i++) {
    cands.s1.push(ph(ids[i], 'obs' + i, i === 0 ? {own: true} : {}));
    F.add[ids[i]] = 's1';
  }
  // s1 is at its target (8 others' of 8): another observer's new observation is full, his is not.
  cands.s1.push(ph(ids[21], 'obs99'), ph(ids[22], 'obs97', {own: true}));
  F.add[ids[30]] = 's2';
  cands.s2.push(ph(ids[31], 'obs31'));
  const Q = treeQueue(cands, {}, {s1: {id: 's1'}, s2: {id: 's2'}}, F),
    by = Object.fromEntries(Q.map(x => [x.p.f, x]));
  assert.strictEqual(by[ids[21]].full, true, "another observer's: full at the target");
  assert.strictEqual(by[ids[22]].full, false, 'his: never full');
  assert.deepStrictEqual([by[ids[22]].n, by[ids[22]].others], [9, 8], 'the row still says what its species has in play');
  // His observation in play is outside the target: with 8 others' and 2 of his, still 8 of 8.
  const G = {...F, add: {...F.add, [ids[23]]: 's1'}};
  const c2 = {...cands, s1: [...cands.s1, ph(ids[23], 'obs96', {own: true}), ph(ids[24], 'obs95')]};
  assert.strictEqual(treeQueue(c2, {}, {s1: {id: 's1'}, s2: {id: 's2'}}, G).find(x => x.p.f === ids[24]).full, true);
  // s2 has 1 of 8 in play; his row of s1 counts his 1 of 8, so it ranks with s2 (by species id), and s1's other one last.
  assert.deepStrictEqual(
    Q.map(x => x.p.f),
    [ids[22], ids[31], ids[21]]
  );
  // A second observation of his in play in s1: his row then ranks after s2's (2 of 8 against 1 of 8).
  cands.s1.push(ph(ids[23], 'obs96', {own: true}));
  F.add[ids[23]] = 's1';
  assert.deepStrictEqual(
    treeQueue(cands, {}, {s1: {id: 's1'}, s2: {id: 's2'}}, F).map(x => x.p.f),
    [ids[31], ids[22], ids[21]]
  );
});

test("treeRun: Pierre's own sure adds are outside the target (REE-412): they always fit and hold no room for the others", () => {
  const sure = {jt: 'p1g0sm1', e: 5, k: 'best'};
  // s1 has a target of 2: one other observer's observation already in play, two sure adds of others, one of his.
  const cands = {s1: [ph(ids[0], 'o0'), ph(ids[1], 'o1'), ph(ids[2], 'o2'), ph(ids[3], 'o3', {own: true}), ph(ids[4], 'o4', {own: true})]},
    F = {add: {[ids[0]]: 's1', [ids[4]]: 's1'}},
    sug = Object.fromEntries([ids[1], ids[2], ids[3]].map(f => [f, sure]));
  const {F: N, R} = treeRun(cands, sug, {s1: {id: 's1', tgt: 2}}, F, '2026-12-09');
  // His add in play (o4) holds no room: one other fits beside o0; his sure add (o3) goes in whatever the target.
  assert.strictEqual(N.add[ids[3]], 's1', 'his sure add goes in');
  assert.strictEqual([ids[1], ids[2]].filter(f => N.add[f] === 's1').length, 1, "one other observer's: the target of 2");
  assert.strictEqual(R.full, 1);
});

test("treeAdd: in play for its species with the pass's tags, ease, phase and crop where Pierre has none; never out", () => {
  const j = {jt: 'p1g0sm1j', e: 3, k: 'best', ph: 'female', c: [0.1, 0.1, 0.9, 0.9]};
  const F0 = {tags: {[ids[0]]: 'o1g0sm1'}, seen: {[ids[0]]: 1}};
  const F = treeAdd(F0, ids[0], 's7', j);
  assert.strictEqual(F.add[ids[0]], 's7');
  assert.strictEqual(F.tags[ids[0]], 'o1g0sm1', 'a tag he gave stays his');
  assert.strictEqual(F.ease[ids[0]], 3);
  assert.strictEqual(F.phase[ids[0]], 'female');
  assert.deepStrictEqual(F.crop[ids[0]], j.c);
  assert.ok(!(ids[0] in F.seen), 'a photo he had rejected and adds now is no longer rejected');
  assert.strictEqual(treeKeepOf(F, ids[0]), 'add');
  assert.ok(!F.out && !F.auto, 'never Not this, never logged as auto');
  assert.deepStrictEqual(F0, {tags: {[ids[0]]: 'o1g0sm1'}, seen: {[ids[0]]: 1}}, 'the draft given is not changed');
  // Not judged: the add alone.
  assert.deepStrictEqual(treeAdd({}, ids[1], 's7', null), {add: {[ids[1]]: 's7'}});
});

test('treeReject and treeExclude take a photo out of play; Pierre answering a Check is compared, a correction too', () => {
  const cands = {s1: [ph(ids[0]), ph(ids[1]), ph(chkId)]},
    sug = {[ids[0]]: {jt: 'p1g0sm1', e: 4, k: 'best'}, [chkId]: {jt: 'p1g0sm1', e: 4, k: 'best'}};
  let {F} = treeRun(cands, sug, {s1: {}}, {}, '2026-11-05');
  assert.strictEqual(F.add[ids[0]], 's1');
  assert.strictEqual(F.auto['2026-11-05'][chkId], '?a');
  // His answer to the Check (Reject) and his correction of the auto add (Out of play): two disagreements.
  F = treeReject(treeReject(F, chkId), ids[0]);
  assert.ok(!(ids[0] in F.add));
  assert.strictEqual(F.seen[ids[0]], 1);
  const C = treeCompare(F);
  assert.deepStrictEqual(
    C.map(c => [c.f, c.how, c.ok]).sort(),
    [
      [chkId, 'check', false],
      [ids[0], 'fix', false]
    ].sort()
  );
  const X = treeExclude({add: {[ids[1]]: 's1'}}, ids[1]);
  assert.deepStrictEqual(X, {add: {}, exclude: {[ids[1]]: 'excluded'}});
});

test('treeStamp: the time of his answer goes into the log code of the photo he just answered, only that one', () => {
  const F0 = {auto: {'2026-11-05': {[chkId]: '?a', [ids[0]]: 'at'}}, add: {[ids[0]]: 's1'}};
  const before = treeSigs(F0);
  assert.deepStrictEqual(before, {});
  const F1 = treeAdd(F0, chkId, 's1', null);
  const A = treeStamp(F1, before, 1762300000);
  assert.strictEqual(A['2026-11-05'][chkId], '?a@' + (1762300000).toString(36));
  assert.strictEqual(A['2026-11-05'][ids[0]], 'at');
  assert.strictEqual(treeIdx({...F1, auto: A})[chkId].d.t, 1762300000);
  // Nothing new answered: nothing to stamp.
  assert.strictEqual(treeStamp(F1, treeSigs(F1), 1762300100), null);
});

test('fish Candidates clicks never touch a coral key, through the Publish merge', () => {
  const base = {genera: {Acropora: {add: {c1: 'wide'}}}, seen: {'cand:c2': 1}, fish: {add: {[ids[0]]: 's1'}}};
  let fish = treeAdd(base.fish, ids[1], 's1', {jt: 'p1g0sm1', e: 4, k: 'best'});
  fish = treeReject(fish, ids[0]);
  fish = treeExclude(fish, ids[2]);
  const draft = {...base, fish};
  const out = merge3(base, draft, base);
  assert.deepStrictEqual(out.genera, base.genera);
  assert.deepStrictEqual(out.seen, base.seen);
  assert.strictEqual(out.fish.add[ids[1]], 's1');
  assert.ok(!(ids[0] in out.fish.add));
  assert.strictEqual(out.fish.seen[ids[0]], 1);
  assert.strictEqual(out.fish.exclude[ids[2]], 'excluded');
  assert.ok(!out.fish.out);
});

test("Not this (5b): the photo waits as the other species' candidate, marked from; Add puts it in play there; never proposed again", () => {
  const cands = {s1: [ph(ids[0]), ph(ids[1])], s2: [ph(ids[2])]},
    sug = {[ids[0]]: {jt: 'p1g0sm1', e: 4, k: 'best'}};
  let {F} = treeRun(cands, sug, {s1: {}, s2: {}}, {}, '2026-11-05');
  assert.strictEqual(F.add[ids[0]], 's1');
  F = treeNotThis(F, ids[0], 's2', 's1');
  assert.deepStrictEqual(F.out, {[ids[0]]: 's2'});
  assert.ok(!(ids[0] in F.add), 'its add on the wrong species goes');
  assert.deepStrictEqual(treeStateOf(F, ids[0], 's1'), {sid: 's2', st: null});
  assert.strictEqual(treeKeepOf(F, ids[0]), 'reject', 'against the auto add on its first species: a correction');
  assert.deepStrictEqual(
    treeCompare(F).map(c => [c.f, c.how, c.ok]),
    [[ids[0], 'fix', false]]
  );
  let Q = treeQueue(cands, sug, {s1: {}, s2: {}}, F);
  const m = Q.find(x => x.p.f === ids[0]);
  assert.strictEqual(m.sid, 's2');
  assert.strictEqual(m.from, 's1');
  F = treeAdd(F, ids[0], 's2', sug[ids[0]]);
  assert.ok(treePhotoOn(F, ids[0], 's2'));
  assert.strictEqual(treePlay(cands, F).s2.size, 1);
  assert.ok(!treePlay(cands, F).s1, 'nothing in play on its first species');
  assert.ok(!treeQueue(cands, sug, {s1: {}, s2: {}}, F).some(x => x.p.f === ids[0]));
  // The auto-sort never proposes it again, an Undo of its first decision leaves the move alone.
  assert.strictEqual(treeRun(cands, sug, {s1: {}, s2: {}}, F, '2026-11-06').F, F);
  const U = treeUndo(F, ids[0], 's1');
  assert.strictEqual(U.out[ids[0]], 's2');
  assert.strictEqual(U.add[ids[0]], 's2');
  // Back to its first species: the mark goes, it waits there again; "x": gone from every species.
  const B = treeNotThis(treeNotThis({}, ids[1], 's2', 's1'), ids[1], 's1', 's1');
  assert.deepStrictEqual(treeStateOf(B, ids[1], 's1'), {sid: 's1', st: null});
  assert.deepStrictEqual(B.out, {});
  const X = treeNotThis({add: {[ids[1]]: 's1'}, seen: {}}, ids[1], 'x', 's1');
  assert.strictEqual(treeStateOf(X, ids[1], 's1').st, 'gone');
  assert.ok(!treeQueue(cands, {}, {}, X).some(x => x.p.f === ids[1]));
  // An add that names another species than the out (a stale add) is not in play.
  assert.ok(!treePhotoOn({add: {[ids[1]]: 's1'}, out: {[ids[1]]: 's2'}}, ids[1], 's1'));
});

test("missing phases first (5b): a phase none of the species' photos in play shows comes first in its species", () => {
  const cands = {s1: [ph(ids[0]), ph(ids[1], ids[1], {st: 'juvenile'}), ph(ids[2]), ph(ids[3])]},
    sug = {
      [ids[0]]: {jt: 'p1g0sm1', e: 5, k: 'best'},
      [ids[2]]: {jt: 'p1g0sm1', e: 4, k: 'best', ph: 'terminal'},
      [ids[3]]: {jt: 'p1g0sm1', e: 3, k: 'best', ph: 'female'}
    };
  // In play: a female (ids[3]).
  const F = {add: {[ids[3]]: 's1'}};
  const Q = treeQueue(cands, sug, {s1: {}}, F);
  assert.deepStrictEqual(
    Q.map(x => [x.p.f, x.ph, x.nph]),
    [
      [ids[2], 'male', true], // terminal phase: the pass's tag, a new phase, the easier of the two
      [ids[1], 'juvenile', true], // juvenile: the source's life stage, not judged
      [ids[0], '', false]
    ]
  );
  // Pierre's values win over the pass's and the source's: his tags without j and no phase make it an adult.
  assert.strictEqual(treePhase(cands.s1[1], null, {tags: {[ids[1]]: 'p1g0sm1'}}), '');
  assert.strictEqual(treePhase(cands.s1[0], sug[ids[0]], {tags: {[ids[0]]: 'p1g0sm1j'}}), 'juvenile');
  assert.strictEqual(treePhase(cands.s1[2], sug[ids[2]], {phase: {[ids[2]]: ''}}), '');
  // Add copies the pass's tags beside the add with the source's phase (treeCopy): a juvenile by its source stays one once
  // added, so another juvenile of the species is no longer a missing phase; Pierre's toggle of the flag then wins, even
  // back to the pass's very code.
  const j1 = {jt: 'p1g0sm1', e: 4, k: 'best'},
    sug2 = {...sug, [ids[1]]: j1},
    cands2 = {s1: [...cands.s1, ph(ids[4], ids[4], {st: 'juvenile'})]},
    F2 = treeAdd(F, ids[1], 's1', j1, cands.s1[1]);
  assert.strictEqual(F2.tags[ids[1]], 'p1g0sm1j');
  assert.strictEqual(treePhase(cands.s1[1], j1, F2), 'juvenile');
  const x4 = treeQueue(cands2, sug2, {s1: {}}, F2).find(x => x.p.f === ids[4]);
  assert.deepStrictEqual([x4.ph, x4.nph], ['juvenile', false]);
  const F3 = treePhotoSet(F2, ids[1], 'tags', treeTag(F2.tags[ids[1]], 'j'));
  assert.strictEqual(F3.tags[ids[1]], 'p1g0sm1');
  assert.strictEqual(treePhase(cands.s1[1], j1, F3), '');
  // A source phase other than juvenile goes in as the phase word; the pass's own phase is kept as it is.
  assert.strictEqual(treeAdd({}, ids[5], 's1', j1, {f: ids[5], st: 'female'}).phase[ids[5]], 'female');
  assert.strictEqual(treeAdd({}, ids[2], 's1', sug[ids[2]], {f: ids[2], st: 'juvenile'}).tags[ids[2]], 'p1g0sm1');
  // Juvenile set by Pierre before Add on a photo whose source says male: his flag stands, no male phase copied over it.
  const Fj = {tags: {[ids[5]]: 'p1g0sm1j'}},
    Fa = treeAdd(Fj, ids[5], 's1', {jt: 'p1g0sm1', e: 4, k: 'best'}, {f: ids[5], st: 'male'});
  assert.strictEqual((Fa.phase || {})[ids[5]], undefined);
  assert.strictEqual(treePhase({f: ids[5], st: 'male'}, null, Fa), 'juvenile');
  // No phase chosen by Pierre before Add on a juvenile by its source: no juvenile flag copied over his choice.
  const Fn = treeAdd({phase: {[ids[6]]: ''}}, ids[6], 's1', {jt: 'p1g0sm1', e: 4, k: 'best'}, {f: ids[6], st: 'juvenile'});
  assert.strictEqual(Fn.tags[ids[6]], 'p1g0sm1');
  assert.strictEqual(treePhase({f: ids[6], st: 'juvenile'}, null, Fn), '');
});

test("treePhotoSet and treeTag (5b): Pierre's tag, ease, phase or crop; a field the auto-sort wrote becomes his", () => {
  const cands = {s1: [ph(ids[0])]},
    sug = {[ids[0]]: {jt: 'p1g0sm1r', e: 4, k: 'best'}};
  let {F} = treeRun(cands, sug, {s1: {}}, {}, '2026-11-05');
  assert.strictEqual(F.auto['2026-11-05'][ids[0]], 'ate');
  F = treePhotoSet(F, ids[0], 'tags', treeTag(F.tags[ids[0]], 2, 'n'));
  assert.strictEqual(F.tags[ids[0]], 'p1n0sm1r');
  assert.strictEqual(F.auto['2026-11-05'][ids[0]], 'ae', 'its tags are his now: an Undo leaves them');
  F = treePhotoSet(F, ids[0], 'ease', 2);
  assert.strictEqual(F.auto['2026-11-05'][ids[0]], 'a');
  const U = treeUndo(F, ids[0], 's1');
  assert.strictEqual(U.tags[ids[0]], 'p1n0sm1r');
  assert.strictEqual(U.ease[ids[0]], 2);
  assert.ok(!(ids[0] in U.add));
  // Flags: toggled, kept in the rubric's order with the tool's own; a bad code starts from a plain profile one.
  assert.strictEqual(treeTag('p1g0sm1r', 'j'), 'p1g0sm1jr');
  assert.strictEqual(treeTag('p1g0sm1jcr', 'j'), 'p1g0sm1cr');
  assert.strictEqual(treeTag('', 6, 'x'), 'p1g0smx');
  assert.strictEqual(treeTag('o1g1ssm', 3, '3'), 'o1g3ssm');
  // null takes his value off.
  assert.ok(!(ids[0] in treePhotoSet(F, ids[0], 'phase', null).phase));
  assert.strictEqual(treePhotoSet({}, ids[0], 'phase', '').phase[ids[0]], '');
});

test("treeRun counts a photo moved with Not this and added to its new species toward that species' target (Codex review #602)", () => {
  const cands = {s1: [ph(ids[30], 'm1')], s2: []},
    sug = {};
  for (let i = 0; i < 9; i++) {
    cands.s2.push(ph(ids[i], 'o' + i));
    sug[ids[i]] = {jt: 'p1g0sm1', e: 4, k: 'best'};
  }
  let F = treeAdd(treeNotThis({}, ids[30], 's2', 's1'), ids[30], 's2', null);
  const {F: G, R} = treeRun(cands, sug, {s1: {}, s2: {}}, F, '2026-11-05');
  assert.strictEqual(treePlay(cands, G).s2.size, 8, 'the target, the moved observation included');
  assert.strictEqual(R.add, 7);
  assert.strictEqual(R.full, 2);
});

test("treeRun's copy of the pass's values carries the source's phase, as Add's (treeCopy; Codex review #602)", () => {
  const cands = {s1: [ph(ids[36], 'q1', {st: 'juvenile'}), ph(ids[37], 'q2', {st: 'male'})]},
    sug = {[ids[36]]: {jt: 'p1g0sm1', e: 4, k: 'best'}, [ids[37]]: {jt: 'p1g0sm1', e: 4, k: 'best'}};
  const {F} = treeRun(cands, sug, {s1: {}}, {}, '2026-11-05');
  assert.deepStrictEqual([F.tags[ids[36]], F.phase && F.phase[ids[36]]], ['p1g0sm1j', undefined]);
  assert.deepStrictEqual([F.tags[ids[37]], F.phase[ids[37]]], ['p1g0sm1', 'male']);
  assert.strictEqual(treePhase(cands.s1[0], sug[ids[36]], F), 'juvenile');
});

test("treeGameIn: the photos the game plays count whatever their route; Pierre's rejects and moves leave", () => {
  const G = [
    {f: 'fish-s1-cand-111', o: 'o1', sp: 's1', auto: 'cand'},
    {f: 'fish-s1-cand-222', o: 'o2', sp: 's1', auto: 'cand'},
    {f: 'fi333', o: 'o3', sp: 's1', auto: 'ref'},
    {f: 'fish-s1-cand-444', o: 'o4', sp: 's1'},
    {f: 'fish-s1-cand-555', o: 'o5', sp: 's1', auto: 'cand'}
  ];
  const cur = {fish: {add: {'fish-s1-cand-444': 's1'}, seen: {'fish-s1-cand-222': 1}, out: {'fish-s1-cand-555': 's2'}}};
  // 111 and 333 enter by themselves; 444 is his add; 222 rejected and 555 moved leave.
  assert.deepStrictEqual(
    treeGameIn(G, cur).map(p => p.f),
    ['fish-s1-cand-111', 'fi333', 'fish-s1-cand-444']
  );
  assert.ok(
    treeGameIn(G, cur).every(p => p.sid === p.sp),
    'the admin reads the species as sid'
  );
  assert.strictEqual(treeGameIn(G, {fish: {}, exclude: {'fi111': 1}}).length, 3, 'a top-level exclude by photo id');
  assert.strictEqual(treeGameIn(G, null).length, 4, 'no curation: the automatic ones');
  // Counted by observation beside the adds; the auto-sort\'s own room (treeRun) does not read them.
  const cands = {s1: [{f: 'fish-s1-cand-444', o: 'o4'}]};
  assert.strictEqual(treePlay(cands, cur.fish).s1.size, 1);
  assert.strictEqual(treePlay(cands, cur.fish, treeGameIn(G, cur)).s1.size, 3);
  // The swiper's "at target": 8 observations from the game stop a species taking candidates.
  const many = Array.from({length: 8}, (_, i) => ({f: 'fish-s1-cand-9' + i, o: 'ob' + i, sp: 's1', auto: 'cand'})),
    c2 = {s1: [{f: 'fish-s1-cand-700', o: 'new'}]};
  assert.strictEqual(treeQueue(c2, {}, {s1: {}}, {}).find(x => x.p.f === 'fish-s1-cand-700').full, false);
  assert.strictEqual(treeQueue(c2, {}, {s1: {}}, {}, treeGameIn(many, {})).find(x => x.p.f === 'fish-s1-cand-700').full, true);
});

test('treeQueue: a photo the game already plays by itself is not offered again, a blind Check still is', () => {
  const cands = {
      s1: [
        {f: 'fish-s1-cand-111', o: 'o1'},
        {f: 'fish-s1-cand-112', o: 'o1'},
        {f: 'fish-s1-cand-113', o: 'o9'}
      ]
    },
    game = [{f: 'fish-s1-cand-111', o: 'o1', sp: 's1', auto: 'cand'}],
    F = {auto: {'2026-11-05': {'fish-s1-cand-113': '?a'}}};
  assert.deepStrictEqual(
    treeQueue(cands, {}, {s1: {}}, {}, game).map(x => x.p.f),
    ['fish-s1-cand-112', 'fish-s1-cand-113']
  );
  assert.ok(treeQueue(cands, {}, {s1: {}}, F, [...game, {f: 'fish-s1-cand-113', o: 'o9', sp: 's1', auto: 'cand'}]).some(x => x.chk));
});
