require('./slot.js').testGuard();
// The sure rule's one home (autosort.js photoSure; rules S1 and W12): one mechanism for every subject, its named
// exceptions each with a reason and a case it decides, and the copies it replaced (autosort.js autoSure and treeSure,
// admin.js aside) giving the same decision on every judgement of data/suggest.json. The cases of each step stay in
// tests/autosort.test.js (the corals') and tests/fishphotos.test.js, tests/seaslugadmin.test.js (the tree subjects').
const test = require('node:test'),
  assert = require('node:assert');
const A = require('../autosort.js'),
  {SUBJECTS, TREE_COUNT} = require('../core.js'),
  {load} = require('./load.js'),
  SUG = require('../data/suggest.json');

const FLAT = SUBJECTS.find(S => S.flat),
  TREES = SUBJECTS.filter(S => !S.flat);

// The copies this home replaced, as they stood: the parity check goes with the PR that removes them (rule W12).
const V1 = {wide: 'w', medium: 'm', macro: 'c'},
  TREE_TAGS = /^[pohtdv][01][gdn][0-3][smb][lms][1smxok][jcawprf]*$/;
function oldAutoSure(j) {
  if (!j || (j.u && j.u.length)) return null;
  if (j.g === 'exclude') return {keep: 'exclude'};
  if (j.g) return null;
  if (j.k === 'dup' || j.m || j.q === 1) return {keep: 'reject', why: j.k === 'dup' ? 'dup' : j.m ? 'multi' : 'poor'};
  if (j.k === 'best' && V1[j.v] && (j.q === 2 || j.q === 3) && j.fm)
    return {keep: 'add', view: j.v, quality: j.q, form: j.fm, crop: j.c || null};
  return null;
}
function oldTreeSure(j) {
  if (!j || ((j && j.u) || []).filter(x => x !== 'bb').length) return null;
  if (j.egg) return {keep: 'reject', why: 'egg'};
  if (j.k === 'dup') return {keep: 'reject', why: 'dup'};
  if (!TREE_TAGS.test(j.jt || '') || !(j.e >= 1 && j.e <= 5)) return null;
  if (j.jt[6] === 'x') return {keep: 'reject', why: 'unclear'};
  if (j.jt[6] === 'k') return {keep: 'reject', why: 'other species'};
  if (j.jt.slice(7).includes('a')) return {keep: 'reject', why: 'out of water'};
  if (!TREE_COUNT.play.includes(j.jt[6])) return null;
  if (j.k === 'best' || j.k === 'alt') return {keep: 'add', tags: j.jt, ease: j.e, phase: j.ph || null, crop: j.c || null};
  return null;
}
const oldAside = p =>
  !!(p.j && (p.j.g === 'exclude' || p.j.g === 'cmp' || p.j.k === 'dup' || p.j.m || p.j.q === 1) && !(p.j.u && p.j.u.length));

// Every judgement of the pass, raw and as the admin reads it (visualOnly), plus the edges the real file may lack.
const EDGES = {
  flat: [null, {}, {k: 'best'}, {g: 'Acropora', k: 'dup'}, {k: 'best', v: 'wide', q: 0, fm: 'B'}, {k: 'alt', v: 'top', q: 2, fm: 'B'}],
  tree: [null, {}, {k: 'dup', jt: 'bad'}, {egg: 1, u: ['keep']}, {k: 'best', jt: 'p1g0sm1', e: 6}, {k: 'alt', jt: 'p1g0smm', e: 3}]
};
const cands = () => [...Object.values(SUG.cand || {}), ...Object.values(A.visualOnly(SUG).cand || {}), ...EDGES.flat];
const trees = () => [...TREES.flatMap(S => Object.values(SUG[S.id] || {})), ...EDGES.tree];

test('one home: every judgement of the pass gets the decision the two readers it replaced gave, on every subject', () => {
  const C = cands(),
    T = trees();
  assert.ok(C.length > 1000 && T.length > 1000, 'the pass holds judgements of both shapes');
  // The one change: a coral alt (another zoom, framing or angle of its observation) is decided as its best would be,
  // where the old reader left it to Pierre (the exception altHis, removed: REE-422 (2)).
  const was = j => (j && j.k === 'alt' && !(j.u && j.u.length) ? oldAutoSure({...j, k: 'best'}) : oldAutoSure(j));
  const differ = [];
  let alts = 0;
  for (const j of C) {
    if (JSON.stringify(A.photoSure(FLAT, j)) !== JSON.stringify(was(j))) differ.push(['flat', j]);
    if (JSON.stringify(A.autoSure(j)) !== JSON.stringify(was(j))) differ.push(['autoSure', j]);
    if (j && j.k === 'alt' && (A.autoSure(j) || {}).keep === 'add') alts++;
  }
  assert.ok(alts > 100, `the coral alt photos the pass is sure of are added (${alts})`);
  for (const j of T)
    for (const S of TREES) if (JSON.stringify(A.photoSure(S, j)) !== JSON.stringify(oldTreeSure(j))) differ.push([S.id, j]);
  for (const j of T) if (JSON.stringify(A.treeSure(j)) !== JSON.stringify(oldTreeSure(j))) differ.push(['treeSure', j]);
  assert.deepStrictEqual(differ.slice(0, 5), []);
});

test("the admin's set-aside reads the same rule: what it hid before, it hides now", () => {
  const {app} = load(['autosort.js', 'admin.js']),
    differ = Object.entries(A.visualOnly(SUG).cand || {})
      .map(([f, j]) => ({f, j}))
      .concat([{f: 'none'}, {f: 'cmp', j: {g: 'cmp'}}, {f: 'cmp?', j: {g: 'cmp', u: ['keep']}}])
      .filter(p => app.aside(p) !== oldAside(p));
  assert.deepStrictEqual(differ.slice(0, 5), []);
});

test('the named exceptions: each listed with its subjects, its step and its reason, and each decides a case', () => {
  assert.deepStrictEqual(
    A.SURE_EXCEPT.map(x => x.name),
    ['poorOut'],
    'a new exception is declared here, with its case below'
  );
  const CASE = {
    poorOut: [
      {k: 'best', v: 'wide', q: 1, fm: 'B'},
      {keep: 'reject', why: 'poor'}
    ]
  };
  for (const x of A.SURE_EXCEPT) {
    assert.ok(x.reason && x.reason.length > 40, `${x.name}: its reason`);
    assert.ok(!!x.reject !== !!x.his, `${x.name}: one step, reject or his`);
    const [j, want] = CASE[x.name],
      on = SUBJECTS.filter(S => x.on(S));
    assert.deepStrictEqual(
      on.map(S => S.id),
      [FLAT.id],
      `${x.name}: the subjects it applies to`
    );
    assert.deepStrictEqual(A.photoSure(FLAT, j), want, `${x.name}: with it`);
    const without = A.photoSure(
      FLAT,
      j,
      A.SURE_EXCEPT.filter(y => y !== x)
    );
    assert.notDeepStrictEqual(without, want, `${x.name}: without it the shared steps decide otherwise`);
    assert.strictEqual(without.keep, 'add', `${x.name}: without it the photo is added like any`);
  }
});

test('one mechanism: the tree subjects take a low ease and an alt by the shared steps, with no exception of their own', () => {
  for (const S of TREES) {
    assert.deepStrictEqual(
      A.SURE_EXCEPT.filter(x => x.on(S)),
      [],
      S.id
    );
    assert.strictEqual(A.photoSure(S, {k: 'alt', jt: 'p1g0bm1', e: 1}).keep, 'add', S.id);
  }
});
