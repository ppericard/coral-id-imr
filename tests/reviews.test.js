require('./slot.js').testGuard();
// The review sets (docs/spec/reviews.md): the committed sets' shape (data/reviews/, written by agents, read by the admin's
// To do › Reviews) and the answers' logic (reviews.js, shared with admin-reviews.js). Made-up answers only.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..'),
  DIR = path.join(ROOT, 'data', 'reviews'),
  read = f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const R = require('../reviews.js'),
  {SUBJECTS} = require('../core.js'),
  SUBJ = SUBJECTS.map(s => s.id);
const I = read('index.json'),
  SETS = I.sets.map(id => [id, read(id + '.json')]);

test('data/reviews: the index lists every set file once, each set has the right shape and its file name as id', () => {
  assert.deepStrictEqual(R.reviewIndexProblems(I), []);
  const files = fs
    .readdirSync(DIR)
    .filter(f => f.endsWith('.json') && f !== 'index.json')
    .map(f => f.replace(/\.json$/, ''))
    .sort();
  assert.deepStrictEqual([...I.sets].sort(), files);
  for (const [id, J] of SETS) {
    assert.deepStrictEqual(R.reviewSetProblems(J, SUBJ), [], id);
    assert.strictEqual(J.id, id);
  }
});

test('data/reviews: the first two sets, What makes a 5 and gold set 2, as their studies hold them', () => {
  const W = SETS.find(([id]) => id === 'what-makes-a-5')[1],
    G = SETS.find(([id]) => id === 'gold-set-2')[1];
  assert.strictEqual(W.items.length, 46);
  assert.strictEqual(G.items.length, 42);
  // Each item checks the decision of its own photo: the ease the judge typed (What makes a 5), may it play (gold set 2).
  assert.ok(W.items.every(it => it.kind === 'ease' && it.img.includes(it.f) && it.lines.length === 9));
  assert.ok(G.items.every(it => it.kind === 'play' && it.f.endsWith('-cand-' + it.img.match(/\/photos\/(\d+)\//)[1])));
  // Neither was drawn with known chances: every item is a chosen case (hunt), counting in no rate.
  assert.ok([...W.items, ...G.items].every(it => it.lane === 'hunt' && it.w === 0));
  // Gold set 2's judge is unknown (its key is lost): one configuration record, named as such.
  assert.deepStrictEqual(Object.keys(G.judges), ['gold-set-2-unknown']);
  assert.deepStrictEqual(
    [
      G.items.filter(it => it.shown === 'in').length,
      G.items.filter(it => it.shown === 'out').length,
      G.items.filter(it => it.doubt).length
    ],
    [33, 9, 11]
  );
});

test('data/reviews: a decision is corrected in a subject with its own part of the curation (the tree subjects)', () => {
  // admin-reviews.js RV_FIX writes the ease and in play for the tree shape only; a flat subject's item would be recorded
  // and correct nothing, so no committed set holds one yet.
  for (const [id, J] of SETS)
    for (const it of J.items) {
      const S = SUBJECTS.find(s => s.id === it.subject);
      assert.ok(S && S.admin.cur && !S.flat, `${id} ${it.id}: ${it.subject}`);
    }
});

// A made-up set: two items, one of each kind.
const J = {
  v: 1,
  id: 'made-up',
  name: 'Made up',
  at: '2026-11-30',
  criteria: [
    {k: 'C1', name: 'Pose', help: 'h'},
    {k: 'C2', name: 'Whole', help: 'h'}
  ],
  judges: {j: {by: 'a judge', at: null, model: null, effort: null, rubric: null}},
  items: [
    {
      id: '1',
      f: 'x-1',
      subject: SUBJ[1],
      img: 'https://example.org/1.webp',
      lane: 'hunt',
      w: 0,
      kind: 'ease',
      decision: 'ease:x-1',
      judge: 'j',
      shown: 4,
      lines: [
        {k: 'C1', m: 'ok', t: 'side'},
        {k: 'C2', m: 'no', t: 'partial'}
      ]
    },
    {
      id: '2',
      f: 'x-2',
      sid: 's1',
      subject: SUBJ[1],
      img: 'https://example.org/2.webp',
      lane: 'measure',
      w: 12.5,
      kind: 'play',
      decision: 'play:x-2',
      judge: 'j',
      shown: 'in',
      lines: [{k: 'C1', m: 'profile'}]
    }
  ]
};

test('reviews.js: a set with a wrong lane weight, decision, judge or play item without its unit is refused', () => {
  assert.deepStrictEqual(R.reviewSetProblems(J, SUBJ), []);
  const bad = ch => {
    const K = JSON.parse(JSON.stringify(J));
    ch(K);
    return R.reviewSetProblems(K, SUBJ).join(' | ');
  };
  assert.match(
    bad(K => (K.items[0].w = 1)),
    /w must be 0 in the hunt lane/
  );
  assert.match(
    bad(K => (K.items[1].w = 0)),
    /above 0 in the measure lane/
  );
  assert.match(
    bad(K => (K.items[0].decision = 'ease:x-2')),
    /decision must be <kind>:<f>/
  );
  assert.match(
    bad(K => (K.items[0].judge = 'nobody')),
    /judge nobody not in judges/
  );
  assert.match(
    bad(K => delete K.items[1].sid),
    /needs sid/
  );
  assert.match(
    bad(K => (K.items[0].shown = 6)),
    /shown must be one of/
  );
  assert.match(
    bad(K => (K.items[0].lines[0].k = 'C9')),
    /k must be a criterion/
  );
  assert.match(
    bad(K => (K.items[0].subject = 'nowhere')),
    /subject must be one of/
  );
  assert.match(
    bad(K => (K.items[1].lane = 'random')),
    /lane must be one of/
  );
  assert.match(
    bad(K => (K.criteria[0].k = R.REV_DECISION)),
    /criteria keys must be unique/
  );
});

test('reviews.js: answers, Agree with all, a grade, words, and the correction a disagree makes (R5)', () => {
  const [E, P] = J.items;
  let a = {};
  // A disagree on an ease decision asks his grade: no correction until he gives one.
  a = R.revLine(a, E, R.REV_DECISION, false, 't1');
  assert.deepStrictEqual(a.l[R.REV_DECISION], [0, 't1']);
  assert.strictEqual(R.revFixOf(E, a), null);
  a = R.revGrade(a, E, 3, 't2');
  assert.deepStrictEqual(R.revFixOf(E, a), {kind: 'ease', f: 'x-1', v: 3});
  // His grade equal to the shown one is an agree: the correction goes.
  const same = R.revGrade(a, E, 4, 't3');
  assert.deepStrictEqual([same.l[R.REV_DECISION][0], same.g, R.revFixOf(E, same)], [1, undefined, null]);
  // Agree with all fills only the lines left blank, marked as such.
  a = R.revLine(a, E, 'C2', false, 't4');
  a = R.revAll(a, E, 't5');
  assert.deepStrictEqual(a.l, {[R.REV_DECISION]: [0, 't2'], C2: [0, 't4'], C1: [1, 't5', 'all']});
  assert.strictEqual(a.g, 3, 'his grade stays: the decision was answered before');
  // A disagree on a play decision turns it at once; an agree takes the correction off.
  let b = R.revLine({}, P, R.REV_DECISION, false, 't6');
  assert.deepStrictEqual(R.revFixOf(P, b), {kind: 'play', f: 'x-2', v: 'out'});
  b = R.revLine(b, P, R.REV_DECISION, true, 't7');
  assert.strictEqual(R.revFixOf(P, b), null);
  // Words: kept trimmed, empty ones leave; an emptied answer leaves the set, an emptied set leaves the state.
  let w = R.revWord({}, '', '  de profil ');
  assert.deepStrictEqual(w, {w: {'': 'de profil'}});
  w = R.revWord(w, '', ' ');
  let S = R.revPut({}, 'made-up', '1', a);
  S = R.revPut(S, 'made-up', '2', b);
  assert.deepStrictEqual(Object.keys(S['made-up']), ['1', '2']);
  S = R.revPut(S, 'made-up', '1', w);
  S = R.revPut(S, 'made-up', '2', {});
  assert.deepStrictEqual(S, {});
});

test('reviews.js: taking a correction off gives back what it displaced, never over a later change (Codex, #1659)', () => {
  // A photo he had added; the review's "Out" took the add off and set it aside.
  const P0 = {add: {a: 's1', b: 's2'}, ease: {a: 4}},
    x = R.revSnap(P0, 'a', ['add', 'seen']);
  assert.deepStrictEqual(x, {add: 's1', seen: null});
  const fixed = {add: {b: 's2'}, seen: {a: 1}, ease: {a: 4}},
    wrote = {seen: 1, add: null};
  // Taken off: his add comes back, the rejection goes, the rest untouched.
  assert.deepStrictEqual(R.revRestore(fixed, 'a', x, wrote), {add: {b: 's2', a: 's1'}, seen: {}, ease: {a: 4}});
  // He added it again by hand meanwhile (add now s3): that add stays; the rejection the review wrote still goes.
  assert.deepStrictEqual(R.revRestore({...fixed, add: {b: 's2', a: 's3'}}, 'a', x, wrote), {
    add: {b: 's2', a: 's3'},
    seen: {},
    ease: {a: 4}
  });
  // An ease: his own earlier grade comes back, not a blank.
  const e = R.revSnap({ease: {a: 4}}, 'a', ['ease']);
  assert.deepStrictEqual(R.revRestore({ease: {a: 2}}, 'a', e, {ease: 2}), {ease: {a: 4}});
  assert.deepStrictEqual(R.revRestore({ease: {a: 2}}, 'a', R.revSnap({}, 'a', ['ease']), {ease: 2}), {ease: {}});
  // An answer from before x existed: the correction's own values go, nothing else.
  assert.deepStrictEqual(R.revRestore({ease: {a: 2}}, 'a', undefined, {ease: 2}), {ease: {}});
});

test('reviews.js: taking a correction off gives the auto-sort its log code back, never over a later change (Codex, #1659)', () => {
  // The auto-sort wrote the ease (log code "ate", e: the ease is the run's); his correction took the e off ("at"), which
  // would leave the restored ease read as his own for good.
  const P0 = {ease: {a: 3}, auto: {'2026-11-01': {a: 'abc'}, '2026-11-20': {a: 'ate', b: 'r'}}},
    log = R.revLogSnap(P0, 'a');
  assert.deepStrictEqual(log, ['2026-11-20', 'ate']);
  assert.deepStrictEqual(R.revLogSnap({auto: {}}, 'a'), null);
  const after = {ease: {a: 3}, auto: {'2026-11-01': {a: 'abc'}, '2026-11-20': {a: 'at', b: 'r'}}},
    x = [...log, 'at'];
  assert.deepStrictEqual(R.revLogRestore(after, 'a', x).auto, P0.auto);
  // The log changed since (a newer run, or his Undo of the auto add): left as it is.
  const later = {auto: {'2026-11-01': {a: 'abc'}, '2026-11-20': {a: '-at', b: 'r'}}};
  assert.deepStrictEqual(R.revLogRestore(later, 'a', x), later);
  assert.deepStrictEqual(R.revLogRestore(after, 'a', undefined), after);
});

test('reviews.js: the counts per set and per line, and the next item to open', () => {
  const t = 'x',
    st = R.revPut({}, 'made-up', '2', R.revAll({}, J.items[1], t));
  const c = R.revCounts(J, st);
  assert.deepStrictEqual([c.n, c.done, c.open], [2, 1, 1]);
  assert.deepStrictEqual(c.lines[R.REV_DECISION], {agree: 1, disagree: 0, all: 1});
  // The next item not answered, from the start or after one; once all are answered, the same one.
  assert.strictEqual(R.revNext(J, st, null), '1');
  assert.strictEqual(R.revNext(J, st, '1'), '1');
  const all = R.revPut(st, 'made-up', '1', R.revAll({}, J.items[0], t));
  assert.strictEqual(R.revNext(J, all, '2'), '2');
  assert.strictEqual(R.revStamp(36000), '10');
});
