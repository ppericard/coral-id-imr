require('./slot.js').testGuard();
// The sheet overlay's step 3 (docs/reviews/2026-11-14-sheet-overlay-design.md): the content editor's circles and
// look-alike pairs in the apply (core.js structApply, treeStructure), the structure stamp (structStamp), the sheet's
// replay under the structure in force (Code.gs subjRpl_, replay_, replays_, boardRpl_), and the photo tools' circles in
// force (tools/fish_inforce.py). The edits here are made-up fixtures: the real curation.json holds none.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  {execFileSync} = require('child_process'),
  block = require('./block.js'),
  {loadCodeGs} = require('./gas.js');
const C = require('../core.js');
const ROOT = path.join(__dirname, '..'),
  src = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  FJSON = src('fish.json'),
  F = JSON.parse(FJSON),
  CUR = JSON.parse(src('curation.json')),
  S = C.subjectOf('fish');
// The variant table the sheet's fish replay reads (Code.gs subjRpl_, core.js treeVarTable) under curation c and
// structure-applied fish.json A, from the photo files tests/gas.js serves.
const PHJ = JSON.parse(src('fish-photos.json')),
  GMJ = JSON.parse(src('fish-game.json')),
  varsOf = (c, A) => S.replayed.vars(A, [F, PHJ, GMJ, c], S);
const fam = (R, id) => R.families.find(f => f.id === id);
const ids = L => L.map(x => x.id);
// A curation holding fish content map c.
const cur = c => ({fish: {content: c}});
const circ = (v, was = 1) => ({circle: {v, was, t: 1}});
// The edits the tests make: Soapfishes (circle 1, with the Groupers under one teaching node, t13) to circle 3; the
// Spadefishes (circle 1, a teaching node of their own) to no circle; a circle-3 family into circle 1.
const C3 = 'f:Soapfishes',
  OUT = 'f:Spadefishes',
  IN = F.families.find(f => f.circle === 3 && !f.wink).id;
const MOVES = {nodes: {[C3]: circ(3), [OUT]: circ(null), [IN]: circ(1, 3)}};
// The words a text slot carries (no structure): a family's ID tips and a look-alike line reworded.
const TEXT = {
  nodes: {
    'f:Damselfishes': {cues: {v: ['Small, continuous dorsal fin'], was: fam(F, 'f:Damselfishes').cues, t: 1}},
    'f:Parrotfishes': {'look/f:Wrasses': {v: 'Wrasse: no beak', was: 'Wrasse: thick lips, no visible teeth', t: 1}}
  }
};

// ---- The apply ----

test('no structure edit: the built file itself, the stamp empty, the replay units unchanged (text edits included)', () => {
  assert.strictEqual(C.contentApply(S, F, CUR), F);
  assert.strictEqual(C.structStamp(S, F, CUR), '');
  assert.strictEqual(C.structFp(S, CUR), '');
  const T = C.contentApply(S, F, cur(TEXT));
  assert.notStrictEqual(T, F);
  assert.strictEqual(C.structStamp(S, F, cur(TEXT)), '');
  assert.strictEqual(C.structFp(S, cur(TEXT)), '');
  assert.deepStrictEqual(C.treeReplayGen(T), C.treeReplayGen(F));
  // An entry the base already says (absorbed: a circle equal to the base, a pair the base declares in one direction
  // only, f:MoorishIdol → f:Butterflyfishes) changes nothing, nor the stamp.
  const same = cur({nodes: {'f:Damselfishes': circ(1)}, pairs: {'f:Butterflyfishes|f:MoorishIdol': {v: 1, was: 1, t: 1}}});
  assert.strictEqual(C.contentApply(S, F, same), F);
  assert.strictEqual(C.structStamp(S, F, same), '');
  assert.notStrictEqual(C.structFp(S, same), '', 'the cache key sees the entries');
});

test("a circle edit writes the family, its genera, its species and its teaching nodes; start keeps circle 1's", () => {
  const A = C.contentApply(S, F, cur(MOVES));
  // into circle 3: the family, every genus and species of it; the teaching node it shares with the Groupers keeps
  // circle 1 (its families' smallest), and the Groupers are untouched
  assert.strictEqual(fam(A, C3).circle, 3);
  assert.ok(A.genera.filter(g => g.family === C3).every(g => g.circle === 3));
  assert.ok(A.species.filter(s => s.family === C3).length > 0);
  assert.ok(A.species.filter(s => s.family === C3).every(s => s.circle === 3));
  assert.strictEqual(A.teach.find(t => t.id === 't13').circle, 1);
  assert.strictEqual(fam(A, 'f:Groupers'), fam(F, 'f:Groupers'), 'a record no edit touches is shared');
  // into circle 1: its genera and species too, its teaching node too
  assert.strictEqual(fam(A, IN).circle, 1);
  assert.ok(A.genera.filter(g => g.family === IN).every(g => g.circle === 1));
  assert.ok(A.species.filter(s => s.family === IN).every(s => s.circle === 1));
  const tIn = F.teach.find(t => (t.species || []).some(id => (F.species.find(s => s.id === id) || {}).family === IN));
  assert.strictEqual(A.teach.find(t => t.id === tIn.id).circle, 1);
  // start: the starter core stays the circle-1 entries; one moved out leaves it
  assert.deepStrictEqual(A.start, F.start);
  const B = C.contentApply(S, F, cur({nodes: {'f:Butterflyfishes': circ(2)}}));
  assert.deepStrictEqual(
    B.start,
    F.start.filter(id => id !== 't02')
  );
  // the base never changes (a new object)
  assert.strictEqual(fam(F, C3).circle, 1);
});

test('in no circle: the family and its genera left out, its species out, look-alike lines to it dropped', () => {
  const A = C.contentApply(S, F, cur({nodes: {'f:Angelfishes': circ(null), [OUT]: circ(null)}}));
  [OUT, 'f:Angelfishes'].forEach(id => {
    assert.ok(!fam(A, id));
    assert.ok(!A.genera.some(g => g.family === id));
    const sp = F.species.filter(s => s.family === id).map(s => A.species.find(x => x.id === s.id));
    assert.ok(sp.length && sp.every(s => s.out === 'family in no circle' && !s.circle && !s.family && !s.genus));
  });
  // the Butterflyfishes' look-alike line to the Angelfishes goes (a pair with one side gone is not applied)
  assert.ok(fam(F, 'f:Butterflyfishes').look.some(y => y[0] === 'f:Angelfishes'));
  assert.ok(!fam(A, 'f:Butterflyfishes').look.some(y => y[0] === 'f:Angelfishes'));
  // a teaching node with no family left in a circle has none; start loses it
  assert.ok(!('circle' in A.teach.find(t => t.id === 't03')));
  assert.ok(!A.start.includes('t03'));
  // Every reader of the units takes it: the units, the replay's units, the typed names (core.js treeNameIndex), the
  // app's scientific genera (app.js treeGenera).
  const X = C.treeGen(A, {});
  assert.ok(!X.gen['f:Angelfishes'] && ![...X.c1, ...X.c2, ...X.c3].includes('f:Angelfishes'));
  const G = C.treeReplayGen(A);
  assert.ok(!G['f:Angelfishes'] && !G['f:Butterflyfishes'].look.includes('f:Angelfishes'));
  assert.ok(!C.treeNameIndex(A, {}).some(e => e.g === 'f:Angelfishes'));
  const ctx = {
    DOM: {EX: 0.9},
    easyCover: C.easyCover,
    treeScoreTree: C.treeScoreTree,
    treeSpUnits: C.treeSpUnits,
    treeGenSets: C.treeGenSets,
    rankWeights: C.rankWeights,
    ORG: C.ORG
  };
  vm.createContext(ctx);
  vm.runInContext(
    block(src('app.js'), 'function treeGenera(X, F) {', '\n}\n', {through: 1, file: 'app.js'}) + '\nthis.treeGenera = treeGenera;',
    ctx
  );
  const U = ctx.treeGenera(C.treeGen(A, {}), A);
  assert.ok(!Object.values(U.gen).some(u => u.parent === 'f:Angelfishes'));
  assert.ok(Object.values(U.gen).some(u => u.parent === 'f:Butterflyfishes'));
});

test("in no circle: the family's photos leave the game, never lent to the other family of its teaching node", () => {
  // t13 (Groupers) holds the Soapfishes' species too: a photo listed under it went to its species' family.
  const PH = JSON.parse(src('fish-photos.json')),
    GM = C.treeGameRead(JSON.parse(src('fish-game.json'))),
    photos = C.treePhotos(PH.photos, GM.photos, CUR),
    soap = new Set(fam(F, C3).species),
    X0 = C.treeGen(F, photos, PH.sheet);
  assert.ok(X0.gen[C3].views.wide.length > 0, 'the base shows them');
  const X = C.treeGen(C.contentApply(S, F, cur({nodes: {[C3]: circ(null)}})), photos, PH.sheet);
  assert.ok(!X.gen[C3]);
  assert.ok(Object.values(X.gen).every(u => u.views.wide.every(p => !soap.has(p.sp))));
  assert.deepStrictEqual(
    X.gen['f:Groupers'].views.wide.map(p => p.f),
    X0.gen['f:Groupers'].views.wide.map(p => p.f)
  );
});

test('pairs: a withdrawn pair leaves both sides, an added one joins both with its source, its words in the text slot', () => {
  const P = {
      'f:Parrotfishes|f:Wrasses': {v: null, was: 1, t: 1},
      'f:Butterflyfishes|f:MoorishIdol': {v: null, was: 1, t: 1},
      'f:Damselfishes|f:Wrasses': {v: 1, was: null, src: {t: 'An instructor', u: 'https://example.org'}, t: 1},
      'f:Goatfishes|f:Wrasses': {v: 1, was: null, t: 1}
    },
    A = C.contentApply(S, F, cur({nodes: {'f:Damselfishes': {'look/f:Wrasses': {v: 'Wrasse: long body', was: null, t: 1}}}, pairs: P})),
    has = (id, o) => (fam(A, id).look || []).some(y => y[0] === o);
  assert.ok(!has('f:Parrotfishes', 'f:Wrasses') && !has('f:Wrasses', 'f:Parrotfishes'));
  assert.ok(!has('f:MoorishIdol', 'f:Butterflyfishes'), 'a pair the base declares one way only, withdrawn');
  assert.ok(has('f:Damselfishes', 'f:Wrasses') && has('f:Wrasses', 'f:Damselfishes'));
  assert.deepStrictEqual(
    fam(A, 'f:Damselfishes').look.find(y => y[0] === 'f:Wrasses'),
    ['f:Wrasses', 'Wrasse: long body'],
    'the words land on the line added'
  );
  assert.deepStrictEqual(
    fam(A, 'f:Wrasses').look.find(y => y[0] === 'f:Damselfishes'),
    ['f:Damselfishes', '']
  );
  assert.strictEqual(fam(A, 'f:Damselfishes').lsrc['f:Wrasses'], 'An instructor');
  assert.strictEqual(fam(A, 'f:Goatfishes').lsrc['f:Wrasses'], C.EDITOR_PAIR, 'never the IMR presentation');
  // the lines the base had keep their source (lsrc made from the base's own when it had none)
  assert.strictEqual(fam(A, 'f:Wrasses').lsrc['f:Parrotfishes'], C.treeGen(F, {}).gen['f:Wrasses'].lsrc['f:Parrotfishes']);
  // the units read them: a pair declared both ways, the old ones gone
  const G = C.treeReplayGen(A);
  assert.ok(G['f:Damselfishes'].look.includes('f:Wrasses') && G['f:Wrasses'].look.includes('f:Damselfishes'));
  assert.ok(!G['f:Parrotfishes'].look.includes('f:Wrasses'));
  // a withdrawn pair's words (a text slot) are orphaned, kept and not applied; restored with the pair
  const W = cur({
    nodes: {'f:Parrotfishes': {'look/f:Wrasses': {v: 'x', was: 'y', t: 1}}},
    pairs: {'f:Parrotfishes|f:Wrasses': {v: null, was: 1, t: 1}}
  });
  assert.ok(!(fam(C.contentApply(S, F, W), 'f:Parrotfishes').look || []).some(y => y[0] === 'f:Wrasses'));
  const back = cur({nodes: W.fish.content.nodes});
  assert.deepStrictEqual(
    fam(C.contentApply(S, F, back), 'f:Parrotfishes').look.find(y => y[0] === 'f:Wrasses'),
    ['f:Wrasses', 'x']
  );
});

test('orphans: a node the base lacks, a circle not declared, a bad pair key or value: kept, never applied', () => {
  const c = {
      nodes: {
        'f:Nope': circ(1),
        'f:Damselfishes': circ(4),
        'g:Chromis': circ(2), // not a rank that carries a circle
        'f:Wrasses': {circle: {v: '2', was: 1}}
      },
      pairs: {
        'f:Wrasses|f:Damselfishes': {v: 1, was: null}, // not in code-point order
        'f:Damselfishes|f:Nope': {v: 1, was: null},
        'f:Damselfishes|f:Goatfishes': {v: 2, was: null},
        'f:Damselfishes': {v: 1, was: null}
      }
    },
    E = C.structEntries(S, F, c);
  assert.deepStrictEqual(
    E.circles.map(x => [x.id, x.state, x.why]),
    [
      ['f:Damselfishes', 'orphan', 'value'],
      ['f:Nope', 'orphan', 'node'],
      ['f:Wrasses', 'orphan', 'value'],
      ['g:Chromis', 'orphan', 'node']
    ]
  );
  assert.deepStrictEqual(
    E.pairs.map(x => [x.key, x.why]),
    [
      ['f:Damselfishes', 'key'],
      ['f:Damselfishes|f:Goatfishes', 'value'],
      ['f:Damselfishes|f:Nope', 'node'],
      ['f:Wrasses|f:Damselfishes', 'key']
    ]
  );
  assert.strictEqual(C.contentApply(S, F, cur(c)), F, 'nothing applied');
  assert.strictEqual(C.structStamp(S, F, cur(c)), '');
  // The circle slot is never a text slot: the admin's text editor lists no orphan for it (core.js contentEntries).
  assert.deepStrictEqual(C.contentEntries(S, F, {nodes: {'f:Damselfishes': circ(2)}}), []);
  // A stale entry (the base moved since) still applies (the editor's value holds until the editor answers it).
  const st = C.structEntries(S, F, {nodes: {'f:Damselfishes': {circle: {v: 2, was: 3}}}}).circles[0];
  assert.strictEqual(st.state, 'stale');
  assert.strictEqual(fam(C.contentApply(S, F, cur({nodes: {'f:Damselfishes': {circle: {v: 2, was: 3}}}})), 'f:Damselfishes').circle, 2);
  // A subject with no circle declared (the corals: pairs only, design note step 8): a circle slot applies nothing, the
  // stamp is empty.
  const K = C.subjectOf('coral');
  assert.ok(K.structure && !K.structure.circle);
  assert.strictEqual(C.structStamp(K, {gen: {Acropora: {look: []}}}, {content: {nodes: {Acropora: circ(2)}}}), '');
});

// ---- The stamp ----

test('the stamp: one per structure in force, the same from the players copy, empty again at the undo', () => {
  const a = C.structStamp(S, F, cur(MOVES)),
    b = C.structStamp(S, F, cur({pairs: {'f:Parrotfishes|f:Wrasses': {v: null, was: 1, t: 1}}}));
  assert.match(a, /^[0-9a-z]+$/);
  assert.ok(a && b && a !== b);
  // the same structure reached by other entries (a text slot beside, another t, a source): the same stamp
  assert.strictEqual(C.structStamp(S, F, cur({...TEXT, nodes: {...TEXT.nodes, ...MOVES.nodes}})), a);
  // undone (the entries removed, or set back to the base): empty again
  assert.strictEqual(C.structStamp(S, F, cur({nodes: {[C3]: {}, [OUT]: {}, [IN]: {}}})), '');
  assert.strictEqual(C.structStamp(S, F, cur({nodes: {[C3]: circ(1), [OUT]: circ(1), [IN]: circ(3, 3)}})), '');
  // the app's players copy (tools/curplay.py: v and src only) gives the sheet's stamp (curation.json, whole)
  const full = {...CUR, fish: {...CUR.fish, content: {...MOVES, pairs: {'f:Damselfishes|f:Wrasses': {v: 1, was: null, t: 5, by: 'x1'}}}}},
    slim = JSON.parse(
      execFileSync(
        'python3',
        ['-c', 'import sys, json; sys.path.insert(0, "tools"); import curplay; print(json.dumps(curplay.slim(json.load(sys.stdin))))'],
        {
          cwd: ROOT,
          input: JSON.stringify(full),
          maxBuffer: 1 << 28
        }
      ).toString()
    );
  assert.ok(C.structStamp(S, F, full));
  assert.strictEqual(C.structStamp(S, F, slim), C.structStamp(S, F, full));
  assert.strictEqual(C.structFp(S, slim), C.structFp(S, full));
});

// ---- The check plan (rule L11): the real structure replayed with no edit gives the same progress ----

// A made-up fish log over every unit the replay reads (families, scientific genera, species), mix-ups with their
// look-alikes among them.
function fixtureLog(R) {
  const G = C.treeReplayGen(R),
    U = Object.keys(G).sort(),
    out = [];
  let x = 7;
  const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 600; i++) {
    const g = U[Math.floor(rnd() * U.length)],
      L = G[g].look.filter(o => G[o]),
      pool = U.filter(o => o !== g && o.slice(0, 2) === g.slice(0, 2)),
      wrong = L.length && rnd() < 0.6 ? L[Math.floor(rnd() * L.length)] : pool[Math.floor(rnd() * pool.length)],
      ok = rnd() < 0.7,
      ch = [g, wrong, ...pool.filter(o => o !== wrong).slice(0, 2)];
    out.push({
      id: 'x' + i,
      t: new Date(Date.UTC(2026, 10, 7, 6, 0, 0) + i * 61000).toISOString(),
      s: 'fish',
      rk: g.startsWith('g:') ? 'genus' : 'family',
      g,
      a: ok ? g : wrong,
      ok: ok ? 1 : 0,
      m: 'quiz|c',
      ph: 'fx' + (i % 50),
      ch: ch.join(' '),
      e: 0.8,
      th: 1,
      sc: {d: 0, r: 1}
    });
  }
  return out;
}
const replayOf = (L, gen) =>
  C.replayProgress(
    L.map(a => C.logRow(a, 'p1')),
    {gen}
  ).p1.P;

test('L11: the fixture log replayed under the real structure with no edit gives the same progress, bit for bit', () => {
  const L = fixtureLog(F),
    base = replayOf(L, C.treeReplayGen(F));
  assert.ok(Object.keys(base).length > 20);
  [CUR, cur(TEXT), cur({nodes: {'f:Damselfishes': circ(1)}, pairs: {'f:Butterflyfishes|f:MoorishIdol': {v: 1, was: 1}}})].forEach(c =>
    assert.deepStrictEqual(replayOf(L, C.treeReplayGen(C.contentApply(S, F, c))), base)
  );
  // Pairs alone move no record: every fish answer carries its scoring record (quiz.js), which the replay scores as the
  // game did (core.js replayProgress sc), look-alike flag included. Nor does a family moved between circles: it keeps its
  // genera, every circle has them. A family in no circle does: its units leave the units, and are no longer counted as
  // the unit wrongly given (rule L2's second unit). Its undo gives the same progress back.
  const P = cur({pairs: {'f:Parrotfishes|f:Wrasses': {v: null, was: 1}, 'f:Emperors|f:Snappers': {v: null, was: 1}}});
  assert.deepStrictEqual(replayOf(L, C.treeReplayGen(C.contentApply(S, F, P))), base);
  assert.deepStrictEqual(replayOf(L, C.treeReplayGen(C.contentApply(S, F, cur({nodes: {[C3]: circ(3), [IN]: circ(1, 3)}})))), base);
  assert.notDeepStrictEqual(replayOf(L, C.treeReplayGen(C.contentApply(S, F, cur({nodes: {'f:Wrasses': circ(null)}})))), base);
  assert.deepStrictEqual(replayOf(L, C.treeReplayGen(C.contentApply(S, F, cur({nodes: {[C3]: {}, [OUT]: {}, [IN]: {}}})))), base);
});

// ---- The photo tools (tools/fish_inforce.py): the circles in force, as core.js applies them ----

test("tools/fish_inforce.py: the circles in force, the apply's own (family, genera, species, teaching nodes, start)", () => {
  const py = c =>
      JSON.parse(
        execFileSync(
          'python3',
          [
            '-c',
            'import sys, json; sys.path.insert(0, "tools"); import fish_inforce as f; d = json.load(sys.stdin); print(json.dumps(f.in_force(d["fish"], d["cur"])))'
          ],
          {cwd: ROOT, input: JSON.stringify({fish: F, cur: c}), maxBuffer: 1 << 28}
        ).toString()
      ),
    pick = R => ({
      families: R.families.map(f => [f.id, f.circle, (f.look || []).map(y => y[0])]),
      genera: R.genera.map(g => [g.id, g.circle]),
      species: R.species.map(s => [s.id, s.circle, s.family, s.genus, s.out]),
      teach: R.teach.map(t => [t.id, t.circle]),
      start: R.start
    });
  [
    cur(MOVES),
    cur({nodes: {'f:Angelfishes': circ(null), 'f:Butterflyfishes': circ(2), 'f:Nope': circ(1), 'f:Wrasses': circ(5)}}),
    cur({nodes: {'f:Groupers': circ(3), [C3]: circ(null)}}),
    CUR
  ].forEach(c =>
    assert.deepStrictEqual(JSON.parse(JSON.stringify(pick(py(c)))), JSON.parse(JSON.stringify(pick(C.contentApply(S, F, c)))))
  );
  // nothing to apply: fish.json itself
  assert.deepStrictEqual(ids(py(CUR).families), ids(F.families));
});

test('tools/fish_inforce.py rootless, and build_fish.py --rootless: the genera a circle edit brings into circle 1 with no name root', () => {
  const run = (c, skip) =>
      JSON.parse(
        execFileSync(
          'python3',
          [
            '-c',
            'import sys, json; sys.path.insert(0, "tools"); import fish_inforce as f; d = json.load(sys.stdin); print(json.dumps(f.rootless(d["fish"], d["cur"], d["skip"])))'
          ],
          {cwd: ROOT, input: JSON.stringify({fish: F, cur: c, skip}), maxBuffer: 1 << 28}
        ).toString()
      ),
    bare = F.genera.filter(g => g.family === IN && !g.root);
  assert.ok(bare.length > 0, 'the fixture family has a genus with no root');
  assert.deepStrictEqual(run(CUR, {}), [], 'no edit: nothing to report');
  assert.deepStrictEqual(run(cur({nodes: {[C3]: circ(3), [OUT]: circ(null)}}), {}), [], 'a move out of circle 1 brings none in');
  assert.deepStrictEqual(
    run(cur({nodes: {[IN]: circ(1, 3)}}), {}),
    bare.map(g => [g.name, IN, null])
  );
  const why = {[bare[0].name]: 'a made-up reason'};
  assert.deepStrictEqual(run(cur({nodes: {[IN]: circ(1, 3)}}), why)[0], [bare[0].name, IN, 'a made-up reason']);
  // the build's own report, on the committed fish.json and a curation file holding the edit
  const f = path.join(require('os').tmpdir(), `rootless-${process.pid}.json`);
  try {
    fs.writeFileSync(f, JSON.stringify(cur({nodes: {[IN]: circ(1, 3)}})));
    const out = execFileSync('python3', ['tools/build_fish.py', '--rootless', '--curation', f], {cwd: ROOT}).toString();
    assert.ok(out.startsWith(`genera a circle edit brings into circle 1 with no name root: ${bare.length}\n`));
    bare.forEach(g => assert.ok(out.includes(`  ${g.name} (${IN}): `)));
  } finally {
    fs.rmSync(f, {force: true});
  }
  assert.ok(
    execFileSync('python3', ['tools/build_fish.py', '--rootless'], {cwd: ROOT})
      .toString()
      .startsWith('genera a circle edit brings into circle 1 with no name root: 0')
  );
});

// ---- The sheet (Code.gs): the replay under the structure in force, keyed by the stamp ----

const FRV = C.rvOf('fish');
// GitHub main as the sheet reads it: fish.json, and a curation.json the test changes (ok false: unreadable).
function mainFiles() {
  const m = {cur: CUR, ok: true, n: {fish: 0, cur: 0}};
  m.fetch = url =>
    /\/main\/fish\.json$/.test(url)
      ? (m.n.fish++, {getResponseCode: () => 200, getContentText: () => FJSON})
      : /\/main\/curation\.json$/.test(url)
        ? (m.n.cur++, {getResponseCode: () => (m.ok ? 200 : 500), getContentText: () => JSON.stringify(m.cur)})
        : null;
  return m;
}
// Fish answers with mix-ups inside the declared pairs (the parrotfishes and wrasses, the snappers and emperors).
const fishLog = (p, n = 24) =>
  Array.from({length: n}, (_, i) => {
    const [g, o] = i % 2 ? ['f:Parrotfishes', 'f:Wrasses'] : ['f:Snappers', 'f:Emperors'],
      ok = i % 3 !== 0;
    return {
      id: p + i,
      t: new Date(Date.UTC(2026, 10, 7, 6, 0, i)).toISOString(),
      s: 'fish',
      rk: 'family',
      g,
      a: ok ? g : o,
      ok: ok ? 1 : 0,
      m: 'quiz|c',
      ph: 'fi' + (100 + (i % 4)),
      ch: [g, o, 'f:Damselfishes', 'f:Angelfishes'].join(' '),
      e: 0.8,
      th: 1,
      sc: {d: 0, r: 1}
    };
  });
// A structure Publish: the two pairs withdrawn, and the wrasses (a unit the log gives wrongly) taken out of the game, so
// the replay's records move (the pairs alone move none: the L11 test above).
const PAIRS = cur({
  nodes: {'f:Wrasses': circ(null)},
  pairs: {'f:Parrotfishes|f:Wrasses': {v: null, was: 1, t: 1}, 'f:Emperors|f:Snappers': {v: null, was: 1, t: 1}}
});
const savedUpToDate = {
  'reefid-sync-coral-progress': '{}',
  'reefid-sync-coral-rv': JSON.stringify(C.RV),
  'reefid-sync-fish-progress': '{}',
  'reefid-sync-fish-rv': JSON.stringify(FRV)
};
// The fish are kept and computed in the id scheme (REE-256 step 6b): the files as the sheet reads them (core.js idsOfFile), the
// log in the scheme's ids, and the structure stamp over them; the replay an app that names no subject is given is in the ids
// from before the scheme (oldRec), the one the Replayed tab keeps in the scheme's.
const FK = C.idsOfFile(F, 'fish.json'),
  PAIRSK = C.idsOfFile(PAIRS, 'curation.json'),
  CURK = C.idsOfFile(CUR, 'curation.json'),
  varsK = (c, A) => S.replayed.vars(A, [FK, PHJ, GMJ, c], S),
  rowsK = (L, who) => L.map(a => C.logRow(C.renameLogEntry(S, a), who)),
  oldRec = rec => C.idReplay({rec}, C.idDown).rec,
  // the player state under the fish's rules in force (FISH_RVS 12), in the form the sheet keeps (tests/stm.stub.js)
  FST = require('./stm.stub.js').sheetState('fish', [F], null);

test('the sheet: a structure Publish replays a player whose rules are applied, its undo gives the same record back', () => {
  const m = mainFiles(),
    s = loadCodeGs({fetch: m.fetch}),
    L = fishLog('a'),
    want0 = C.replayProgress(rowsK(L, 'ana'), {gen: C.treeReplayGen(FK), vars: varsK(CURK, FK), state: FST}).ana.P,
    want1 = C.replayProgress(rowsK(L, 'ana'), {
      gen: C.treeReplayGen(C.contentApply(S, FK, PAIRSK)),
      vars: varsK(PAIRSK, C.contentApply(S, FK, PAIRSK)),
      state: FST
    }).ana.P,
    st1 = C.structStamp(S, FK, PAIRSK),
    save = x => s.post({name: 'Ana', pin: '1234', data: savedUpToDate, summary: {}, answers: [], rv: C.RV, rvs: {fish: FRV}, ...x});
  s.post({name: 'Ana', pin: '1234', data: savedUpToDate, summary: {}, answers: L, rv: C.RV});
  assert.ok(st1 && JSON.stringify(want1) !== JSON.stringify(want0), 'the pairs move the bars');
  // No edit: an app that says the empty stamp gets nothing (no replay at the deploy); an older app (no sts) neither.
  assert.ok(!save({sts: {fish: ''}}).replays);
  assert.ok(!save({}).replays);
  // The Publish: read at the next trigger run, or at once when a device holds the new stamp (stn)…
  m.cur = PAIRS;
  const r1 = save({sts: {fish: ''}, stn: {fish: st1}});
  assert.ok(r1.replays && r1.replays.fish, 'replayed under the new structure');
  assert.deepStrictEqual([r1.replays.fish.rv, r1.replays.fish.st, r1.replays.fish.n], [FRV, st1, L.length]);
  assert.deepStrictEqual(r1.replays.fish.rec, oldRec(want1));
  const T = s.sheets['Replayed Fish'],
    row = Array.from(T.rows[1]);
  assert.ok(String(row[3]).endsWith('~' + st1), 'the stamp in the cache identity, no new column');
  assert.deepStrictEqual(Array.from(T.rows[0]), ['Name', 'Rules', 'Rows', 'Since', 'Updated', 'Record']);
  // Applied: nothing more; a device still on the old stamp: the same record, from the tab.
  assert.ok(!save({sts: {fish: st1}}).replays);
  assert.deepStrictEqual(save({sts: {fish: ''}}).replays.fish.rec, oldRec(want1));
  // The undo (read at the trigger's next run): the stamp empty again, the replay the first record exactly.
  m.cur = CUR;
  s.ctx.subjStRefresh_();
  const r2 = save({sts: {fish: st1}});
  assert.ok(r2.replays && !('st' in r2.replays.fish));
  assert.deepStrictEqual(r2.replays.fish.rec, oldRec(want0));
  assert.strictEqual(String(Array.from(T.rows[1])[3]).indexOf('~'), -1, 'the row back as a row from before');
  // fish.json read once per structure (the units under the curation's fingerprint), the curation at each refresh.
  assert.ok(m.n.fish <= 3 && m.n.cur >= 2);
});

test('the sheet: a device saying a stamp it does not hold makes it read the curation again, at most once a minute', () => {
  const m = mainFiles(),
    s = loadCodeGs({fetch: m.fetch}),
    st1 = C.structStamp(S, FK, PAIRSK);
  s.post({name: 'Ana', pin: '1234', data: savedUpToDate, summary: {}, answers: fishLog('b'), rv: C.RV});
  const save = x => s.post({name: 'Ana', pin: '1234', data: savedUpToDate, summary: {}, answers: [], rv: C.RV, rvs: {fish: FRV}, ...x});
  assert.ok(!save({sts: {fish: ''}}).replays);
  const n0 = m.n.cur;
  m.cur = PAIRS;
  assert.ok(!save({sts: {fish: ''}}).replays, 'the cached curation: no replay yet');
  assert.strictEqual(m.n.cur, n0);
  assert.strictEqual(save({sts: {fish: ''}, stn: {fish: st1}}).replays.fish.st, st1);
  assert.strictEqual(m.n.cur, n0 + 1);
  // the same again within the minute: no second read
  save({sts: {fish: st1}, stn: {fish: 'other'}});
  assert.strictEqual(m.n.cur, n0 + 1);
  // a load says it too (st_fish, sn_fish)
  const g = s.get({name: 'Ana', pin: '1234', rv: String(C.RV), rv_fish: String(FRV), st_fish: ''});
  assert.strictEqual(g.replays.fish.st, st1);
  assert.ok(!s.get({name: 'Ana', pin: '1234', rv: String(C.RV), rv_fish: String(FRV), st_fish: st1}).replays);
});

test('the sheet: an unreadable curation replays nothing (never the base in place of the editor’s structure)', () => {
  const m = mainFiles();
  m.ok = false;
  const s = loadCodeGs({fetch: m.fetch});
  s.post({name: 'Ana', pin: '1234', data: savedUpToDate, summary: {}, answers: fishLog('c'), rv: C.RV});
  const r = s.post({name: 'Ana', pin: '1234', data: savedUpToDate, summary: {}, answers: [], rv: C.RV, rvs: {fish: 0}, sts: {fish: ''}});
  assert.ok(!r.replays, 'no fish replay, even behind the rules');
  assert.strictEqual(m.n.fish, 0);
  m.ok = true;
  assert.ok(
    s.post({name: 'Ana', pin: '1234', data: savedUpToDate, summary: {}, answers: [], rv: C.RV, rvs: {fish: 0}, sts: {fish: ''}}).replays
      .fish
  );
});

test('rule D8: the trigger replays under the new structure a player who never reconnects, for the leaderboard', () => {
  const m = mainFiles(),
    s = loadCodeGs({fetch: m.fetch}),
    L = fishLog('d'),
    st1 = C.structStamp(S, FK, PAIRSK);
  s.post({name: 'Ben', pin: '1234', data: savedUpToDate, summary: {}, answers: L, rv: C.RV});
  assert.strictEqual(s.ctx.boardWarm_(), 0, 'up to date: nothing to make');
  m.cur = PAIRS;
  s.ctx.subjStRefresh_();
  assert.strictEqual(s.ctx.boardWarm_(), 1, 'his replay made under the new structure');
  const T = s.sheets['Replayed Fish'],
    row = Array.from(T.rows[1]);
  assert.deepStrictEqual([row[0], row[1], row[2]], ['Ben', FRV, L.length]);
  assert.ok(String(row[3]).endsWith('~' + st1));
  assert.deepStrictEqual(
    JSON.parse(row.slice(5).join('')),
    C.replayProgress(rowsK(L, 'ben'), {
      gen: C.treeReplayGen(C.contentApply(S, FK, PAIRSK)),
      vars: varsK(PAIRSK, C.contentApply(S, FK, PAIRSK)),
      state: FST
    }).ben.P
  );
  assert.strictEqual(s.ctx.boardWarm_(), 0, 'made once');
  // His own app adopted it (its saved data says the stamp): nothing more to make.
  s.post({
    name: 'Ben',
    pin: '1234',
    data: {...savedUpToDate, 'reefid-sync-fish-st': JSON.stringify(st1)},
    summary: {},
    answers: [],
    rv: C.RV
  });
  assert.strictEqual(s.ctx.boardWarm_(), 0);
});

// ---- The leaderboard's score tree under the structure (design note, step 4) ----

test("treeBoardTree is the app's own score tree (app.js UNITS tree), with and without a structure edit", () => {
  const ctx = {
    DOM: {EX: 0.9},
    easyCover: C.easyCover,
    treeScoreTree: C.treeScoreTree,
    treeSpUnits: C.treeSpUnits,
    treeGenSets: C.treeGenSets,
    rankWeights: C.rankWeights,
    ORG: C.ORG
  };
  vm.createContext(ctx);
  vm.runInContext(
    block(src('app.js'), 'function treeGenera(X, F) {', '\n}\n', {through: 1, file: 'app.js'}) + '\nthis.treeGenera = treeGenera;',
    ctx
  );
  [CUR, cur(MOVES), PAIRS].forEach(c => {
    const A = C.contentApply(S, F, c);
    // the species level's tree (app.js treeSp) with the scientific species on (treeScoreTree sci, SCI_SHEET; their app
    // PR makes it the app's own): the sheet that holds this code replays both species levels
    const X = ctx.treeGenera(C.treeGen(A, {}), A);
    assert.deepStrictEqual(C.treeBoardTree(A), C.treeScoreTree(X, A, true, true));
  });
  // the subject's own declaration, which the sheet reads (no subject named there: rule S1)
  assert.deepStrictEqual(S.replayed.tree(F), C.treeBoardTree(F));
  // a circle Publish moves the tree: the family taken off the game leaves it, the one moved changes circle
  const T0 = C.treeBoardTree(F),
    T1 = C.treeBoardTree(C.contentApply(S, F, cur(MOVES)));
  assert.ok(T0.f.some(x => x[0] === OUT) && !T1.f.some(x => x[0] === OUT));
  assert.deepStrictEqual([T0.f.find(x => x[0] === C3)[2], T1.f.find(x => x[0] === C3)[2]], [1, 3]);
});

// The sea slugs' tree (docs/decisions/2026-12-04-seaslug-score-tree-core.md): the same function at their unit rank, their
// genera on the trunk, is the tree their app makes from its own units (app.js treeGenera at the genus, treeSci), in the ids
// the app holds and in those the sheet reads (core.js idsOfFile), under the structure published.
test("treeBoardTree at the sea slugs' unit rank is their app's own tree, and their declaration", () => {
  const SEA = C.subjectOf('seaslug'),
    raw = JSON.parse(src('seaslug.json')),
    ctx = {
      DOM: {EX: 0.9},
      easyCover: C.easyCover,
      treeScoreTree: C.treeScoreTree,
      treeSpUnits: C.treeSpUnits,
      treeGenSets: C.treeGenSets,
      rankWeights: C.rankWeights,
      ORG: C.ORG
    };
  vm.createContext(ctx);
  vm.runInContext(
    block(src('app.js'), 'function treeGenera(X, F) {', '\n}\n', {through: 1, file: 'app.js'}) + '\nthis.treeGenera = treeGenera;',
    ctx
  );
  [raw, C.idsOfFile(raw, 'seaslug.json')].forEach(R => {
    const A = C.contentApply(SEA, R, CUR),
      X = ctx.treeGenera(C.treeGen(A, {}, undefined, C.unitRankOf(SEA)), A),
      T = C.treeBoardTree(A, 'genus');
    assert.deepStrictEqual(T, C.treeScoreTree(X, A, true, true));
    assert.deepStrictEqual(SEA.replayed.tree(A), T);
    assert.deepStrictEqual([T.f.length, T.s.length], [78, 206]);
  });
});

test('rule D8: the board ranks by the tree the sheet makes under the structure in force, with no device saving', () => {
  const m = mainFiles(),
    s = loadCodeGs({fetch: m.fetch}),
    K = S.score,
    T0 = C.treeBoardTree(F),
    T1 = C.treeBoardTree(C.contentApply(S, F, cur(MOVES))),
    // the Spadefishes mastered (taken off the game by the Publish), a little on two other families
    P = {[OUT]: {ok: 9, ko: 0, mx: 1}, 'f:Damselfishes': {ok: 3, ko: 1}, [C3]: {ok: 4, ko: 0}, '~level': {ok: 220, ko: 30, th: 1}},
    data = {...savedUpToDate, 'reefid-sync-fish-progress': JSON.stringify(P)},
    save = T => s.post({name: 'Ana', pin: '1234', data, summary: {board: 1, boards: {fish: T}}, answers: [], rv: C.RV}),
    board = () => {
      Object.keys(s.cache)
        .filter(k => k.startsWith('board15:'))
        .forEach(k => delete s.cache[k]);
      return s.get({board: '1', s: 'fish'}).rows.find(r => r[0] === 'Ana')[1];
    },
    p0 = C.treeScore(P, T0, K).pct,
    p1 = C.treeScore(P, T1, K).pct;
  assert.notStrictEqual(p0, p1, 'the Publish moves her %');
  // The tree an app sent, until the sheet holds its own (nothing read yet: the board never fetches).
  assert.strictEqual(save(T0).ok, true);
  assert.strictEqual(board(), p0);
  s.ctx.subjStRefresh_();
  assert.strictEqual(board(), p0, "the base's structure: the same tree");
  // The Publish, read by the 15-minute trigger: the board moves with no device saving.
  m.cur = cur(MOVES);
  s.ctx.subjStRefresh_();
  assert.strictEqual(board(), p1);
  // A device still on the old units sends its tree: the board keeps the structure in force.
  save(T0);
  assert.strictEqual(board(), p1);
  // The undo: back to the base's tree.
  m.cur = CUR;
  s.ctx.subjStRefresh_();
  assert.strictEqual(board(), p0);
  // The sheet's tree not cached (evicted): the apps' tree; made again at the next read.
  Object.keys(s.cache)
    .filter(k => k.startsWith('stree4:'))
    .forEach(k => delete s.cache[k]);
  save(T1);
  assert.strictEqual(board(), p1, 'the tree the app sent last');
  const n1 = m.n.fish;
  s.ctx.subjStRefresh_();
  assert.strictEqual(board(), p0);
  assert.strictEqual(m.n.fish, n1 + 1, 'fish.json read once to make it again');
  // A tree the sheet could not make or refused is kept as 0: no tree of its own (the apps'), and fish.json is not read
  // again at every call for it.
  Object.keys(s.cache)
    .filter(k => k.startsWith('stree4:'))
    .forEach(k => (s.cache[k] = '0'));
  s.ctx.subjStRefresh_();
  s.ctx.subjStRefresh_();
  assert.strictEqual(m.n.fish, n1 + 1);
  assert.strictEqual(board(), p1, 'the tree the app sent last');
});

// With the species units the replay's units are over the script cache's 100 KB a value, so they are kept in parts
// (Code.gs cacheBigPut_), read back whole, and the public board reads the stamp from them (subjStKept_, never a fetch):
// a put over the limit would throw unseen and the board would never see a Publish's stamp.
test('the sheet: the replay units over one cache value are kept in parts; the stamp is read from the cache alone', () => {
  const m = mainFiles(),
    s = loadCodeGs({fetch: m.fetch, cacheMax: 100 * 1024}),
    st1 = C.structStamp(S, FK, PAIRSK),
    gen1 = C.treeReplayGen(C.contentApply(S, FK, PAIRSK)),
    key = () => Object.keys(s.cache).filter(k => k.startsWith('sgen6:fish~s:') && !k.includes('#'));
  assert.ok(JSON.stringify({gen: gen1, st: st1}).length > 100 * 1024, 'over one cache value');
  assert.strictEqual(s.ctx.subjStKept_('fish'), null, 'nothing cached yet: no stamp, nothing fetched');
  assert.strictEqual(m.n.fish, 0);
  s.ctx.subjStRefresh_();
  assert.strictEqual(key().length, 1);
  assert.match(String(s.cache[key()[0]]), /^#\d+@[0-9a-z]+$/, 'kept in parts');
  assert.strictEqual(s.ctx.subjStKept_('fish'), '', "the base's structure: the empty stamp, read");
  // A structure Publish, read by the 15-minute trigger: the board reads its stamp.
  m.cur = PAIRS;
  s.ctx.subjStRefresh_();
  assert.strictEqual(s.ctx.subjStKept_('fish'), st1);
  // Read back whole from the cache: fish.json not read again.
  const n1 = m.n.fish,
    x = s.ctx.subjRpl_('fish');
  assert.strictEqual(m.n.fish, n1, 'from the cache');
  assert.strictEqual(JSON.stringify(x), JSON.stringify({gen: gen1, st: st1}));
  // A part gone: read as missing (never a part for the whole), made again at the next call.
  const k = key().find(k => k.endsWith(':' + C.structFp(S, PAIRSK)));
  delete s.cache[Object.keys(s.cache).find(x => x.startsWith(k + '#1@'))];
  assert.strictEqual(s.ctx.subjStKept_('fish'), null);
  assert.strictEqual(s.ctx.subjRpl_('fish').st, st1);
  assert.strictEqual(m.n.fish, n1 + 1);
  assert.strictEqual(s.ctx.subjStKept_('fish'), st1);
});
