require('./slot.js').testGuard();
// Photo checks (checks.js, admin-checks.js; docs/spec/photo-checks.md, REE-194): the committed set data/photo-checks.json
// has the right shape and names photos and species that exist; a row's choices, its done state and the plan Apply makes are
// pure; the write of a tree subject's row is the admin's own Remove / Not this on a copy (autosort.js treeExclude,
// treeNotThis), never anything else, and the file's rows never reach curation.json by a script (rule A1).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  C = require('../checks.js'),
  {SUBJECTS} = require('../core.js');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  FILE = JSON.parse(read('data/photo-checks.json')),
  ids = SUBJECTS.map(s => s.id),
  rows = C.checkRows(FILE);

test('data/photo-checks.json: the shape is right and the REE-194 set has its 9 fish and 11 other photos', () => {
  assert.deepStrictEqual(C.checkProblems(FILE, ids), []);
  const S = FILE.sets.find(s => s.id === 'ree-194'),
    items = S.groups.flatMap(G => G.items),
    kind = s => items.filter(it => it.subject === s);
  assert.strictEqual(kind(ids.find(i => /fish/.test(i))).length, 9, 'the nine fish photos of the issue');
  // the 11 photos the others miss (one of them, a Dipsastraea, sits in its own group), the one more Dipsastraea of the issue's
  // point 4, and the one whose photo left its observation (a coral, the integrator's comment of 2026-11-21)
  assert.strictEqual(items.length - 9, 13);
  assert.ok(items.filter(it => it.act === 'look').length === 12 && items.filter(it => it.act === 'exclude').length === 7);
  assert.deepStrictEqual(
    items.filter(it => it.act === 'move').map(it => [it.f, it.to]),
    [
      ['fish-s074-cand-701900425', 's073'],
      ['fish-s074-cand-701901884', 's073'],
      ['fish-s327-cand-519643870', 's326']
    ]
  );
});

test('data/photo-checks.json: every photo and species it names is in the data now (a stale row would apply to nothing)', () => {
  const game = read('fish-game.json'),
    data = JSON.parse(read('data.json')),
    fish = JSON.parse(read('fish.json')),
    sp = Object.fromEntries(fish.species.map(s => [s.id, s])),
    coral = new Map();
  const walk = (o, p) => {
    if (Array.isArray(o)) o.forEach(x => walk(x, p));
    else if (o && typeof o === 'object') {
      if (typeof o.f === 'string') coral.set(o.f, p[1]);
      Object.entries(o).forEach(([k, v]) => walk(v, [...p, k]));
    }
  };
  walk(data, []);
  const flat = SUBJECTS.find(s => s.flat).id,
    CUR = JSON.parse(read('curation.json'));
  rows.forEach(([, , it]) => {
    // A row Pierre has done (his published curation excludes or moves the photo) may have left the game data, which the
    // Candidate photos workflow rebuilds without it: only a row still open must name what exists.
    if (C.checkState(it, SUBJECTS.find(s => s.id === it.subject).admin.cur ? CUR[SUBJECTS.find(s => s.id === it.subject).admin.cur] : CUR))
      return;
    if (it.subject === flat) {
      // (the checks file names a genus as the admin does for now; data.json keys it by unit id, its record carries the name)
      assert.strictEqual((data.gen[coral.get(it.f)] || {}).name, it.unit, `${it.f}: the genus it sits in`);
      return;
    }
    assert.ok(game.includes(`"f":"${it.f}"`), `${it.f} is a photo in play`);
    assert.ok(sp[it.unit] && sp[it.unit].name === it.sp, `${it.f}: unit ${it.unit} is the species ${it.sp}`);
    assert.ok(it.f.startsWith(`fish-${it.unit}-cand-`), `${it.f} is a candidate of its unit`);
    if (it.act === 'move') {
      const to = sp[it.to];
      assert.ok(to && to.name === it.toName, `${it.f}: ${it.to} is ${it.toName}`);
      assert.ok(to.circle && !to.out, `${it.toName} is taught`);
      assert.ok(to.family === sp[it.unit].family, 'the same family');
    }
  });
});

test('data/photo-checks.json: a set that is wrong is named, never half read', () => {
  const ok = () => JSON.parse(JSON.stringify(FILE)),
    first = J => J.sets[0].groups[0].items[0],
    bad = (fn, re) => {
      const J = ok();
      fn(J);
      assert.ok(
        C.checkProblems(J, ids).some(m => re.test(m)),
        `${re} in ${JSON.stringify(C.checkProblems(J, ids))}`
      );
    };
  bad(J => (J.v = 2), /v must be 1/);
  bad(J => (first(J).act = 'delete'), /act must be one of/);
  bad(J => (first(J).subject = 'nowhere'), /subject nowhere/);
  bad(J => (first(J).img = 'http://x/y.jpg'), /img must be/);
  bad(J => delete first(J).now, /no now/);
  bad(J => (first(J).to = 's001'), /only a move has to/);
  bad(J => J.sets[0].groups[1].items.push({...J.sets[0].groups[1].items[0]}), /twice in the set/);
  bad(J => (J.sets[0].groups[0].items = []), /items must be a non-empty list/);
  bad(J => J.sets.push({...J.sets[0]}), /id used twice/);
  const mv = ok().sets[0].groups[1].items[0];
  bad(J => (J.sets[0].groups[1].items[0] = {...mv, to: mv.unit}), /another species than its own/);
  bad(J => (J.sets[0].groups[1].items[0] = {...mv, toName: ''}), /names its species/);
});

const item = (o = {}) => ({f: 'fish-s1-cand-1', subject: 'x', unit: 's1', sp: 'A b', now: 'n', img: 'img/a.webp', act: 'exclude', ...o}),
  move = item({f: 'fish-s1-cand-2', act: 'move', to: 's2', toName: 'A c'}),
  look = item({f: 'fish-s1-cand-3', act: 'look'}),
  set = {
    id: 's',
    name: 'S',
    at: '2026-12-01',
    groups: [
      {id: 'g', title: 'G', items: [item(), move, look]},
      {id: 'h', title: 'H', items: [item({f: 'fish-s1-cand-4'})]}
    ]
  };

test('a row opens on its proposal (a look on Keep) and offers Exclude, its move and Keep', () => {
  assert.strictEqual(C.checkDefault(item()), 'exclude');
  assert.strictEqual(C.checkDefault(move), 'move');
  assert.strictEqual(C.checkDefault(look), 'keep');
  assert.deepStrictEqual(C.checkChoices(item()), ['exclude', 'keep']);
  assert.deepStrictEqual(C.checkChoices(move), ['move', 'exclude', 'keep']);
  assert.deepStrictEqual(C.checkChoices(look), ['keep', 'exclude']);
});

test('a row is done once its photo is excluded or moved in the draft; the open count is the proposals not done', () => {
  const P = {exclude: {'fish-s1-cand-1': 'excluded'}, out: {'fish-s1-cand-2': 's2'}},
    partOf = () => P;
  assert.strictEqual(C.checkState(item(), P), 'removed');
  assert.strictEqual(C.checkState(move, P), 'moved');
  assert.strictEqual(C.checkState(look, P), '');
  assert.strictEqual(C.checkState(look, undefined), '');
  // a look is no proposal: it counts for nothing; the other group's photo is still open
  assert.deepStrictEqual(
    C.checkOpen(set, partOf).map(it => it.f),
    ['fish-s1-cand-4']
  );
  assert.strictEqual(C.checkOpen(set, () => ({})).length, 3);
});

test('the plan Apply makes: every row not on Keep and not done, on its choice; a choice a row does not offer is ignored', () => {
  const none = () => ({}),
    f = L => L.map(([it, c]) => `${it.f.slice(-1)}:${c}`);
  assert.deepStrictEqual(f(C.checkPlan(set, {}, none)), ['1:exclude', '2:move', '4:exclude']);
  assert.deepStrictEqual(f(C.checkPlan(set, {'fish-s1-cand-1': 'keep', 'fish-s1-cand-3': 'exclude'}, none)), [
    '2:move',
    '3:exclude',
    '4:exclude'
  ]);
  // Exclude on a move row is offered; Move on an exclude row is not (it names no species): that row is left alone
  assert.deepStrictEqual(f(C.checkPlan(set, {'fish-s1-cand-2': 'exclude', 'fish-s1-cand-1': 'move'}, none)), ['2:exclude', '4:exclude']);
  // a row already excluded is not applied again
  assert.deepStrictEqual(f(C.checkPlan(set, {}, it => (it.f === 'fish-s1-cand-1' ? {exclude: {[it.f]: 'excluded'}} : {}))), [
    '2:move',
    '4:exclude'
  ]);
});

test('a flat subject’s row is done by its genus-level moves and its old Remove too, not only the top-level exclude (Codex #1692)', () => {
  const it = item({f: 'a-cand-1', unit: 'Agenus'}),
    other = item({f: 'a-cand-2', unit: 'Agenus'});
  // Not this genus: genera[genus].out; the old Remove: genera[genus].hide; a tree subject's genera hold covers only
  const P = {genera: {Agenus: {out: {'a-cand-1': 'Bgenus'}, hide: ['a-cand-2']}, Cgenus: {cover: 'a-cand-3'}}};
  assert.strictEqual(C.checkState(it, P), 'moved');
  assert.strictEqual(C.checkState(other, P), 'removed');
  assert.strictEqual(C.checkState(item({f: 'a-cand-3'}), P), '');
  // so a done row leaves the plan and the open count
  const S = {id: 's', name: 'S', at: '2026-12-01', groups: [{id: 'g', title: 'G', items: [it, other, item({f: 'a-cand-3'})]}]};
  assert.deepStrictEqual(
    C.checkPlan(S, {}, () => P).map(([x]) => x.f),
    ['a-cand-3']
  );
  assert.strictEqual(C.checkOpen(S, () => P).length, 1);
});

test('a done row is worded by where its photo went, not by the proposal (Codex #1692)', () => {
  const mv = item({f: 'fish-s1-cand-2', act: 'move', to: 's2', toName: 'A c'});
  assert.strictEqual(C.checkWord(mv, {out: {'fish-s1-cand-2': 's2'}}), 'Moved to A c', 'sent where it was proposed');
  assert.strictEqual(C.checkWord(mv, {out: {'fish-s1-cand-2': 'x'}}), 'Moved', 'no game species: not the proposed species');
  assert.strictEqual(C.checkWord(mv, {out: {'fish-s1-cand-2': 's3'}}), 'Moved', 'another species');
  assert.strictEqual(C.checkWord(mv, {genera: {G: {out: {'fish-s1-cand-2': 's2'}}}}), 'Moved to A c', 'a flat subject keeps it per genus');
  assert.strictEqual(C.checkWord(mv, {genera: {G: {out: {'fish-s1-cand-2': 'H'}}}}), 'Moved');
  assert.strictEqual(C.checkWord(item(), {exclude: {'fish-s1-cand-1': 'excluded'}}), 'Removed');
  assert.strictEqual(C.checkWord(item(), {}), '', 'a row not done says nothing');
  assert.strictEqual(C.checkDest(mv, {out: {'fish-s1-cand-2': 's2'}}), 's2');
  assert.strictEqual(C.checkDest(mv, {}), '');
});

test('clearing the rows’ done state leaves a part where every proposal is open, and nothing else (the smoke’s seed, Codex #1692)', () => {
  const a = item({f: 'a1'}),
    b = item({f: 'a2', act: 'move', to: 's2', toName: 'X'}),
    c = item({f: 'a3', act: 'look'}),
    P = {
      exclude: {a1: 'excluded', keep: 'excluded'},
      out: {a2: 's2', other: 's9'},
      genera: {G: {out: {a3: 'H', other: 'K'}, hide: ['a1', 'z'], cover: 'q'}},
      add: {z: 's1'}
    },
    before = JSON.stringify(P),
    N = C.checkClear(P, [a, b, c]);
  assert.strictEqual(JSON.stringify(P), before, 'the part it came from is untouched');
  assert.deepStrictEqual(N.exclude, {keep: 'excluded'});
  assert.deepStrictEqual(N.out, {other: 's9'});
  assert.deepStrictEqual(N.genera.G, {out: {other: 'K'}, hide: ['z'], cover: 'q'});
  assert.deepStrictEqual(N.add, {z: 's1'});
  [a, b, c].forEach(it => assert.strictEqual(C.checkState(it, N), ''));
  assert.deepStrictEqual(C.checkClear(undefined, [a]), {});
});

test('the page’s CSS uses only the shared breakpoints, 600 and 1024 px (rule U4, Codex #1692)', () => {
  const css = read('admin.css'),
    at = css.indexOf('To do › Photo checks (admin-checks.js)'),
    mine = css.slice(at);
  assert.ok(at > 0 && /\.adm-chkrow/.test(mine));
  const w = [...mine.matchAll(/@media \((?:min|max)-width: (\d+)px\)/g)].map(m => Number(m[1]));
  assert.ok(w.length > 0 && w.every(x => x === 600 || x === 1024), `breakpoints ${w}`);
});

test('one Undo step for the batch even when the history’s limit cut its front meanwhile (Codex #1692)', () => {
  const LIMIT = 300,
    push = (H, s) => {
      H.push(s);
      if (H.length > LIMIT) H.shift(); // saveDraft's own cut
    };
  [0, 5, 295, 299, 300].forEach(n0 => {
    const H = Array.from({length: n0}, (_, i) => 'old' + i);
    for (let i = 0; i < 10; i++) push(H, i === 0 ? 'pre' : 's' + i); // 10 saves: the first pushes the draft before the batch
    const F = C.checkFold(H, 10);
    assert.strictEqual(F[F.length - 1], 'pre', `${n0} old steps: the last step is the draft before the batch`);
    assert.ok(!F.some(s => /^s\d/.test(s)), `${n0}: no intermediate step left`);
    assert.strictEqual(F.length, Math.min(n0 + 10, LIMIT) - 9);
  });
  // one write (or none) is its own step already
  assert.deepStrictEqual(C.checkFold(['a', 'b'], 1), ['a', 'b']);
  assert.deepStrictEqual(C.checkFold(['a'], 3), ['a']);
});

test('a tree subject’s row: Exclude is the admin’s Remove, Move is its Not this, on a copy; covers and features let go', () => {
  const F = {
      add: {'fish-s1-cand-1': 's1', 'fish-s1-cand-2': 's1'},
      genera: {'f:A': {cover: 'fish-s1-cand-1', feat: {s1: ['fish-s1-cand-1', 'fish-s1-cand-2']}}},
      seen: {x: 1}
    },
    before = JSON.stringify(F),
    X = C.checkTree(F, item(), 'exclude');
  assert.strictEqual(JSON.stringify(F), before, 'the draft it came from is untouched (Undo gives it back)');
  assert.strictEqual(X.exclude['fish-s1-cand-1'], 'excluded');
  assert.ok(!('fish-s1-cand-1' in X.add) && 'fish-s1-cand-2' in X.add, 'its add goes, the other photo’s stays');
  assert.ok(!X.genera['f:A'].cover, 'no longer a cover');
  assert.deepStrictEqual(X.genera['f:A'].feat.s1, ['fish-s1-cand-2'], 'no longer featured');
  assert.deepStrictEqual(X.seen, {x: 1});
  const M = C.checkTree(F, move, 'move');
  assert.strictEqual(M.out['fish-s1-cand-2'], 's2', 'sent to its new species as its candidate');
  assert.ok(!('fish-s1-cand-2' in M.add), 'no longer its add under the old species');
  assert.ok(!M.exclude, 'a move excludes nothing');
  assert.deepStrictEqual(C.checkTree(undefined, item(), 'exclude').exclude, {'fish-s1-cand-1': 'excluded'});
  // done in the draft after either write
  assert.strictEqual(C.checkState(item(), X), 'removed');
  assert.strictEqual(C.checkState(move, M), 'moved');
});
