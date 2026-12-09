require('./slot.js').testGuard();
// The taxonomic lineage above the units, levels inert (docs/decisions/2026-12-07-taxonomic-lineage-inert.md; REE-395 PR 4):
// tools/taxonomy.json `lineage` (every genus of every subject with WoRMS's classification up to the subject's root, the
// lowest common ancestor of its genera) and its Lineage view in data/<subject>-tree.json (tools/tree_section.py
// lineage_view). Complete: every genus has a path to its subject's root. Inert: nothing the game runs reads it, and the
// engine's units, predictions and draws are the same, on a fixed seed, with the lineage handed to them or not.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');
const {ttBuild} = require('../taxtree.js');
const {engine} = require('./rareease.js');

const ROOT = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const dup = x => JSON.parse(JSON.stringify(x));
const T = read('tools/taxonomy.json');
const D = read('data.json');
// Each subject's genera, from the file its units come from (tools/taxonomy.py LINEAGE).
const GENERA = {
  coral: [...Object.keys(D.gen), ...Object.keys(D.x.gen)],
  fish: read('fish.json').genera.map(g => g.name),
  seaslug: read('seaslug.json').genera.map(g => g.name)
};

// A synonym (a name the section's refresh found unaccepted) takes its accepted genus's node, its own name kept as the key
// and the accepted one as `now`: one genus node, never a second one for the synonym (Codex review of #1827). Made-up
// WoRMS replies; the AphiaClassification of a synonym's own id ends at the synonym, as WoRMS answers it.
test('build_lineage: a synonym shares its accepted genus node, named in now', () => {
  const {spawnSync} = require('child_process');
  const py = `import json, sys
sys.path.insert(0, 'tools')
import taxonomy as X
W = X.WORMS
def cl(*t):
    x = None
    for i, n, r in reversed(t):
        x = {"AphiaID": i, "scientificname": n, "rank": r, "child": x}
    return x
R, F, G = (10, "Root", "Order"), (11, "Fam", "Family"), (12, "Fam2", "Family")
REPLY = {W + "AphiaClassificationByAphiaID/1": cl(R, F, (1, "Yy", "Genus")),
         W + "AphiaClassificationByAphiaID/2": cl(R, F, (2, "Xx", "Genus")),
         W + "AphiaClassificationByAphiaID/3": cl(R, G, (3, "Zz", "Genus")),
         W + "AphiaRecordByAphiaID/2": {"AphiaID": 2, "status": "junior subjective synonym", "valid_AphiaID": 1, "valid_name": "Yy"}}
o = {"s": {"gen": {"Xx": {"worms": {"id": 2, "st": "junior subjective synonym", "now": "Yy"}},
                   "Yy": {"worms": {"id": 1, "st": "accepted"}}, "Zz": {"worms": {"id": 3, "st": "accepted"}}}}}
spec = {"genera": lambda: ["Xx", "Yy", "Zz"], "ids": X.ids_of_section("s"), "phylum": "P"}
sec, problems = X.build_lineage(spec, lambda u: REPLY[u], o)
print(json.dumps({"sec": sec, "problems": problems}))`;
  const r = spawnSync('python3', ['-c', py], {cwd: ROOT, encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stderr);
  const {sec, problems} = JSON.parse(r.stdout);
  assert.deepStrictEqual(problems, []);
  assert.deepStrictEqual(sec.gen.Xx, {id: 1, src: 'worms', now: 'Yy'});
  assert.deepStrictEqual(sec.gen.Yy, {id: 1, src: 'worms'});
  assert.deepStrictEqual(Object.keys(sec.nodes).sort(), ['1', '10', '11', '12', '3'], 'one node for the synonym and its genus');
  assert.strictEqual(sec.root, 10);
});

test('every subject has a lineage, and the subjects are core.js SUBJECTS', () => {
  assert.deepStrictEqual(Object.keys(T.lineage).sort(), C.SUBJECTS.map(s => s.id).sort());
  assert.deepStrictEqual(Object.keys(GENERA).sort(), C.SUBJECTS.map(s => s.id).sort());
});

for (const [s, names] of Object.entries(GENERA)) {
  test(`${s}: every genus has a path to the subject's root, the lowest common ancestor of its genera`, () => {
    const L = T.lineage[s],
      N = L.nodes,
      root = String(L.root);
    assert.ok(N[root] && N[root].up === undefined, 'the root is a node with no parent');
    assert.deepStrictEqual(Object.keys(L.gen).sort(), [...names].sort(), 'the genera of the subject, no more');
    const reached = new Set(),
      under = new Set();
    for (const n of names) {
      const g = L.gen[n];
      assert.strictEqual(g.src, 'worms', `${n}: its source`);
      assert.ok(N[g.id] && /^genus$/i.test(N[g.id].rank), `${n}: a genus node`);
      const seen = [];
      let x = String(g.id);
      while (x !== root && N[x] && !seen.includes(x)) (seen.push(x), (x = String(N[x].up)));
      assert.strictEqual(x, root, `${n}: stops at ${x}`);
      seen.forEach(i => reached.add(i));
      under.add(seen[seen.length - 1]);
    }
    reached.add(root);
    assert.deepStrictEqual(
      Object.keys(N).filter(i => !reached.has(i)),
      [],
      'no node without a genus under it'
    );
    assert.ok(under.size >= 2, 'the root is the lowest common ancestor: its genera part at it');
    // Ranks as the reference gives them: every node has one, none added by hand (each node is a WoRMS AphiaID).
    for (const [i, r] of Object.entries(N)) assert.ok(/^\d+$/.test(i) && r.rank && r.name, `${i}: a WoRMS taxon with its rank`);
  });

  test(`${s}: the Lineage view of data/${s}-tree.json is the lineage, every level inert`, () => {
    const V = read(`data/${s}-tree.json`).views,
      W = V.lineage,
      L = T.lineage[s];
    assert.ok(V.key && V.key.nodes.length, 'the hand-made groupings stay in their own view');
    assert.strictEqual(W.nodes.length, Object.keys(L.nodes).length);
    assert.ok(
      W.nodes.every(n => n.inert === true),
      'every node inert'
    );
    assert.ok(W.levels.length && W.levels.every(l => l.inert === true), 'every level inert');
    const B = ttBuild(W.nodes);
    assert.deepStrictEqual(B.problems, []);
    assert.deepStrictEqual(B.roots, [W.root]);
    const has = new Set(W.nodes.flatMap(n => n.genera || []));
    assert.deepStrictEqual(
      names.filter(n => !has.has(n)),
      [],
      'every genus on a node'
    );
  });
}

test('the coral root is the phylum Cnidaria (Millepora, a hydrozoan; Heliopora and Tubipora, octocorals)', () => {
  const L = T.lineage.coral;
  assert.strictEqual(L.nodes[L.root].name, 'Cnidaria');
});

// ---- inert -------------------------------------------------------------------------------------------------------------

// The files the game loads (the service worker's shell: index.html, its scripts, the ones loaded later, the Lab's): none
// names the tree sections, the taxonomy reference or a lineage, so no prediction, draw or score can read a level of it.
test('inert: nothing the game loads reads the tree sections, taxonomy.json or the lineage', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'),
    shell = [...sw.matchAll(/'([\w./-]+\.(?:js|html))(?:\?v=[^']*)?'/g)].map(m => m[1].replace(/^\.\//, ''));
  ['index.html', 'core.js', 'model.js', 'quiz.js', 'app.js'].forEach(f => assert.ok(shell.includes(f), `${f} in the shell`));
  for (const f of new Set(['sw.js', ...shell])) {
    const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const w of ['-tree.json', 'taxonomy.json', 'lineage']) assert.ok(!t.includes(w), `${f} names ${w}`);
  }
});

// A fixed-seed generator: the same numbers at every run.
const rng = seed => () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
// Each genus's path, broadest first, as a fit would hand it on (the Lineage view's ids).
const pathOf = (s, n) => {
  const L = T.lineage[s],
    out = [];
  for (let x = L.gen[n] && L.gen[n].id; x !== undefined && L.nodes[x]; x = L.nodes[x].up) out.unshift('l:' + x);
  return out;
};

test('inert: the engine units of the tree subjects are the same with the lineage on their genera', () => {
  for (const [s, ph] of [
    ['fish', 'fish-game.json'],
    ['seaslug', 'seaslug-game.json']
  ]) {
    const F = read(`${s}.json`),
      P = read(ph).photos || {},
      G = dup(F);
    G.genera.forEach(g => (g.lin = pathOf(s, g.name)));
    G.lineage = read(`data/${s}-tree.json`).views.lineage;
    assert.ok(
      G.genera.every(g => g.lin.length > 1),
      s
    );
    assert.deepStrictEqual(C.treeGen(G, dup(P)), C.treeGen(F, dup(P)), s);
  }
});

// The prediction and the score: one scorer (core.js scoreAnswer) over a fixed-seed run of answers on every subject's
// genera, the questions carrying their genus's lineage or not; each answer's expectation and the final progress match.
test('inert: predictions and scores are the same, on a fixed seed, with the lineage handed to the scorer', () => {
  const run = withLin => {
    const r = rng(20261207),
      out = [];
    for (const [s, names] of Object.entries(GENERA)) {
      const P = {};
      for (let i = 0; i < 400; i++) {
        const t = names[Math.floor(r() * names.length)],
          ok = r() < 0.7,
          c = ok ? t : names[Math.floor(r() * names.length)],
          k = [2, 3, 4, Infinity][Math.floor(r() * 4)],
          q = {t, c, ok, k, chs: [t, c], ph: [], cv: !ok, d0: r() * 3 - 1.5, mu: 0, sec: 2 + r() * 10};
        if (withLin) Object.assign(q, {lin: pathOf(s, t), clin: pathOf(s, c)});
        out.push(C.scoreAnswer(P, q));
      }
      out.push(P);
    }
    return JSON.stringify(out);
  };
  assert.strictEqual(run(true), run(false));
});

// The draw (model.js photoSet, the rareease harness: seeded): a genus's real photos, each carrying its genus's lineage or
// not, give the same photos in the same order.
test('inert: draws are the same, on a fixed seed, with the lineage on the photos', () => {
  for (const [s, n] of [
    ['coral', 'Acropora'],
    ['coral', 'Millepora']
  ]) {
    const g = D.gen[n] || D.x.gen[n],
      L = Object.values(g.views || {})
        .flat()
        .map(p => ({f: p.f, o: p.o || p.f, e: p.e || 3})),
      seq = L2 => {
        const E = engine(s, L2);
        return Array.from({length: 200}, () =>
          E.photoSet('u', null, 0, 4, 'k4')
            .shown.map(x => x.f)
            .join()
        );
      };
    assert.ok(L.length > 3, `${n}: photos`);
    const lin = pathOf(s, n);
    assert.deepStrictEqual(seq(L.map(p => ({...p, lin}))), seq(L), n);
  }
});
