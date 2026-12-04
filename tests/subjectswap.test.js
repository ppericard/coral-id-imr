require('./slot.js').testGuard();
// The subject swap, as sync.js uses it, for the corals, the fish and the sea slugs: a baseline before the swap's lanes move
// (REE-380 step 1, study B's first step; characterization, no change of behaviour; read-only use of the code under test).
//
// The swap is app.js inSubject(id, fn) (fn run as if subject id were on screen, then back) and treeWith(id, fn) (fn run with
// tree subject id's units in force, then the tree before). Both are ambient: they move SUBJ, P and TREE_AT, and every reader
// in between sees the visited subject without being told. sync.js is their one caller (4 treeWith callers, 5 inSubject
// callers); this test runs its real code, as the page runs it (tests/syncpage.js: sync.js whole, app.js's globals stubbed),
// for each subject on screen, with units whose every read says which subject and which tree were in force when it was made.
// It pins what sync.js asks of the swap (which subject it visits, from where, how often, and with what in force at each read)
// and what it leaves behind (the subject and the tree on screen back, the record of each subject its own).
//
// The swap's own body is app.js's and is not run here: it cannot be imported until app.js is cut into modules, and a new
// block() use is refused (tests/blockratchet.test.js, REE-352). It is the model below, written once from app.js's contract
// (subjectLoad puts the visited subject and its tree in force; treeAt ignores a subject with no tree, the corals; both put
// back what was on screen), and tests/visitview.test.js runs the real body against the versions and memos. When the swap moves
// to a module, this test runs its real functions in place of the model, and every expectation below must still hold.
const test = require('node:test'),
  assert = require('node:assert'),
  vm = require('vm');
const C = require('../core.js'),
  {page} = require('./syncpage.js');

const IDS = ['coral', 'fish', 'seaslug'],
  TREES = ['fish', 'seaslug']; // the tree subjects (app.js UNITS get): the corals have no tree

// A page of sync.js on the subject `on`, with the swap modelled and every swap logged. at: the tree in force (app.js
// TREE_AT: on the corals, the last tree subject's stays, here the fish's).
function world(on) {
  const A = page({}, {SYNC: {srv: 0}}),
    ctx = A.ctx,
    swaps = [],
    recs = Object.fromEntries(IDS.map(id => [id, {record: id}])), // each subject's own progress record (P)
    w = {A, ctx, swaps, recs, at: TREES.includes(on) ? on : 'fish', reads: []};
  const treeAt = id => {
    if (TREES.includes(id)) w.at = id; // app.js treeAt: nothing for a subject with no tree
  };
  ctx.SUBJ = C.subjectOf(on);
  ctx.P = recs[on];
  ctx.treeWith = (id, fn) => {
    const was = w.at;
    swaps.push(`treeWith ${id} (tree in force: ${was})`);
    treeAt(id);
    try {
      return fn();
    } finally {
      if (was) treeAt(was);
    }
  };
  ctx.inSubject = (id, fn) => {
    const S = C.subjectOf(id);
    if (S === ctx.SUBJ) return fn(); // app.js: the subject on screen is not visited
    const was = {S: ctx.SUBJ, P: ctx.P, T: w.at};
    swaps.push(`inSubject ${id} (on screen: ${was.S.id})`);
    ctx.SUBJ = S;
    treeAt(id); // app.js subjectLoad
    ctx.P = recs[id];
    try {
      return fn();
    } finally {
      ctx.SUBJ = was.S;
      if (was.T) treeAt(was.T);
      ctx.P = was.P;
    }
  };
  // The units: every read says what was in force when it was made (the subject on SUBJ, the tree in force at).
  const seen = what => `${what} as ${ctx.SUBJ.id}, tree ${w.at}`;
  ctx.UNITS = {
    coral: {}, // the corals: no tree, no replay units, no stamp
    fish: {
      slate: () => [seen('fish slate')],
      tree: () => ({f: [seen('fish tree')], s: []}),
      gen: () => ({gen: seen('fish gen')}),
      vars: S => ({vars: seen('fish vars of ' + S.id)}),
      st: () => seen('fish st')
    },
    seaslug: {
      slate: () => [seen('seaslug slate')],
      tree: () => ({f: [seen('seaslug tree')], s: []}),
      gen: () => ({gen: seen('seaslug gen')}),
      vars: S => ({vars: seen('seaslug vars of ' + S.id)}),
      st: () => seen('seaslug st')
    }
  };
  // sync.js's own consts (rpUnits, stNow...) are lexical globals of the page's context: reached through it.
  w.own = vm.runInContext('({rpUnits, rpVars, stNow, boardUnits, treeSum, store, TREES})', ctx);
  // Which subject was on screen at the corals' readers (syncSummary asks the corals' units whatever is on screen).
  ctx.slateGenera = () => (w.reads.push('slateGenera as ' + ctx.SUBJ.id), ['Acropora']);
  ctx.scaleUnits = () => (w.reads.push('scaleUnits as ' + ctx.SUBJ.id), ['Acropora']);
  ctx.level = () => (w.reads.push('level as ' + ctx.SUBJ.id), ['ok']);
  ctx.progPct = () => (w.reads.push('progPct as ' + ctx.SUBJ.id), 12);
  ctx.boardOn = () => (w.reads.push('boardOn as ' + ctx.SUBJ.id), true);
  // What is on screen again: the subject, its record, the tree in force.
  w.back = (tree = w.at0) => {
    assert.strictEqual(ctx.SUBJ.id, on, 'the subject on screen back');
    assert.strictEqual(ctx.P, recs[on], 'its own record back');
    assert.strictEqual(w.at, tree, 'the tree in force back');
  };
  w.at0 = w.at;
  return w;
}

test('the subjects the swap reaches: what core.js SUBJECTS says the sync visits and lends (corals, fish, sea slugs)', () => {
  const S = C.SUBJECTS;
  assert.deepStrictEqual(
    S.map(x => x.id),
    IDS,
    'the order the sync loops over them in'
  );
  assert.deepStrictEqual(
    S.filter(x => x.board).map(x => x.id),
    IDS,
    'every subject has a leaderboard; the first, the corals, is the one syncSummary is taken as'
  );
  assert.deepStrictEqual(
    S.filter(x => x.replay).map(x => x.id),
    ['coral'],
    'the corals are the sheet’s first replay'
  );
  assert.deepStrictEqual(
    S.filter(x => !x.replay && x.replayed).map(x => x.id),
    TREES,
    'the others the sheet replays are the tree subjects: rpUnits and rpVars lend their tree'
  );
  assert.deepStrictEqual(
    S.filter(x => x.score).map(x => x.id),
    TREES,
    'the tree subjects have a global score: boardUnits sends the tree their app gives (app.js TREE_UNITS tree), else their slate'
  );
  assert.deepStrictEqual(
    S.filter(x => x.structure).map(x => x.id),
    IDS,
    'every subject has a structure stamp (stNow)'
  );
});

for (const on of IDS) {
  test(`on screen: ${on}. syncSummary is the corals' (a visit), each other leaderboard's units read with its own tree in force`, () => {
    const w = world(on);
    const sum = w.ctx.syncSummary();
    const visit = on === 'coral' ? [] : [`inSubject coral (on screen: ${on})`];
    // the corals first (a visit, from any other subject), then the fish's tree, then the sea slugs' tree: in SUBJECTS order
    assert.deepStrictEqual(w.swaps, [...visit, `treeWith fish (tree in force: ${w.at0})`, `treeWith seaslug (tree in force: ${w.at0})`]);
    assert.deepStrictEqual(
      w.reads,
      ['slateGenera as coral', 'scaleUnits as coral', 'level as coral', 'progPct as coral', 'boardOn as coral'],
      'the summary is the corals’, whatever is on screen'
    );
    assert.deepStrictEqual(Object.keys(sum.boards), TREES, 'a board for each other subject, none for the corals');
    assert.deepStrictEqual(
      JSON.parse(JSON.stringify(sum.boards)),
      {fish: {f: ['fish tree as coral, tree fish'], s: []}, seaslug: {f: ['seaslug tree as coral, tree seaslug'], s: []}},
      'the fish and the sea slugs send their tree (global score), each read with its own tree in force'
    );
    w.back();
  });

  test(`on screen: ${on}. a leaderboard tree the sheet keeps is read, compared and not sent again; the swap still goes through`, () => {
    const w = world(on);
    // the checksum of the fish's tree, as the sheet would have kept it (sync.js TREES: {id: {h: checksum}})
    const T = w.ctx.treeWith('fish', () => w.ctx.UNITS.fish.tree());
    w.own.store.set(w.own.TREES, {fish: {h: w.own.treeSum(T)}});
    w.swaps.length = 0;
    const boards = JSON.parse(JSON.stringify(w.own.boardUnits()));
    assert.deepStrictEqual(Object.keys(boards), ['seaslug'], 'the fish’s tree kept on the sheet is left out');
    assert.deepStrictEqual(w.swaps, [`treeWith fish (tree in force: ${w.at0})`, `treeWith seaslug (tree in force: ${w.at0})`]);
    w.back();
  });

  test(`on screen: ${on}. rpUnits, rpVars and stNow read each subject with its own tree in force, then put the tree on screen back`, () => {
    const w = world(on),
      {rpUnits, rpVars, stNow} = w.own;
    const got = {};
    for (const id of IDS) {
      const S = C.subjectOf(id);
      w.swaps.length = 0;
      got[id] = JSON.parse(JSON.stringify({gen: rpUnits(S), vars: rpVars(S), st: stNow(S), swaps: w.swaps.slice()}));
      w.back();
    }
    // the corals have no tree: nothing to read, no swap asked
    assert.deepStrictEqual(got.coral, {gen: null, vars: null, st: '', swaps: []});
    // a tree subject's units are read as itself, though the subject on screen is another, whichever it is
    for (const id of TREES) {
      const asks = [`treeWith ${id} (tree in force: ${w.at0})`];
      assert.deepStrictEqual(
        got[id],
        {
          gen: {gen: `${id} gen as ${on}, tree ${id}`},
          vars: {vars: `${id} vars of ${id} as ${on}, tree ${id}`},
          st: `${id} st as ${on}, tree ${id}`,
          swaps: [...asks, ...asks, ...asks]
        },
        'rpUnits, rpVars and stNow: one lend each, even to the subject on screen'
      );
    }
  });

  for (const S of IDS) {
    test(`on screen: ${on}. holdAdopt of ${S}: its hold is taken as that subject (a visit unless it is on screen), with its own record`, () => {
      const w = world(on),
        held = [];
      w.ctx.holdSync = (h, entries, ids, v) => held.push({as: w.ctx.SUBJ.id, record: w.ctx.P.record, h, entries, ids, v});
      const j = {v: 9, holds: {coral: {h: 1, ids: ['c']}, fish: {h: 2, ids: ['f']}, seaslug: {h: 3, ids: ['s']}}};
      w.ctx.holdAdopt(C.subjectOf(S), j, []);
      assert.deepStrictEqual(held, [{as: S, record: S, h: j.holds[S].h, entries: [], ids: j.holds[S].ids, v: 9}]);
      assert.deepStrictEqual(w.swaps, S === on ? [] : [`inSubject ${S} (on screen: ${on})`]);
      w.back();
      // a reply with no hold of that subject visits nothing
      w.swaps.length = 0;
      held.length = 0;
      w.ctx.holdAdopt(C.subjectOf(S), {v: 9, holds: {}}, []);
      assert.deepStrictEqual([held, w.swaps], [[], []]);
    });

    test(`on screen: ${on}. replayAdoptS of ${S} (a reply with no replay): a visit unless it is on screen, nothing adopted, all back`, () => {
      const w = world(on);
      assert.strictEqual(w.ctx.replayAdoptS(C.subjectOf(S), null, [], 9, undefined), false);
      assert.deepStrictEqual(w.swaps, S === on ? [] : [`inSubject ${S} (on screen: ${on})`]);
      w.back();
    });
  }

  test(`on screen: ${on}. mergeSaved runs mergeSubject as each subject the saved copy holds, in SUBJECTS order, the corals always`, () => {
    const w = world(on),
      merged = [];
    w.ctx.mergeSubject = (j, d, S) => merged.push(`${S.id} as ${w.ctx.SUBJ.id}, record ${w.ctx.P.record}`);
    // a copy with the corals' and the sea slugs' progress, none of the fish's (an older app's copy lacks a newer subject)
    const d = {
      [C.subjKey('coral', 'progress')]: '{}',
      [C.subjKey('seaslug', 'progress')]: '{}'
    };
    w.ctx.mergeSaved({rev: 1, data: d});
    assert.deepStrictEqual(merged, ['coral as coral, record coral', 'seaslug as seaslug, record seaslug']);
    assert.deepStrictEqual(
      w.swaps,
      ['coral', 'seaslug'].filter(id => id !== on).map(id => `inSubject ${id} (on screen: ${on})`),
      'a visit for each of them but the one on screen'
    );
    w.back();
    // a copy with no progress key at all: the corals, the first, are merged all the same
    merged.length = 0;
    w.ctx.mergeSaved({rev: 2, data: {}});
    assert.deepStrictEqual(merged, ['coral as coral, record coral']);
    w.back();
  });
}

test('visits nested in any order (the summary taken inside two visits) put the subject, its record and its tree back', () => {
  for (const on of IDS) {
    const w = world(on);
    w.ctx.holdSync = () => {};
    for (const S of IDS) {
      w.ctx.inSubject(S, () => w.ctx.inSubject(IDS[(IDS.indexOf(S) + 1) % 3], () => w.ctx.syncSummary()));
      w.back();
    }
    assert.deepStrictEqual(
      Object.values(w.recs).map(r => r.record),
      IDS,
      'each record is still its own subject’s'
    );
  }
});
