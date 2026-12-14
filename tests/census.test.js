require('./slot.js').testGuard();
// The census of tools/taxonomy.json (REE-398 step 1a; Pierre, 2026-12-07 14:05 Manila: "few" is 5 species or fewer
// worldwide, "recent" is since 2000): each genus's accepted species count, and the hand-kept moves a person verified
// (docs/spec/tools.md "taxonomy.py"). The moves WoRMS dates are the follow-up. Needs python3; never asks the network
// (made-up WoRMS replies for the build).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  {execFileSync, spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const py = code =>
  JSON.parse(
    execFileSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools')\nimport taxonomy as X\n${code}`], {
      cwd: ROOT,
      encoding: 'utf8'
    })
  );
const T = read('tools/taxonomy.json');
const C = require('../core.js');

// A made-up genus: Aa, 4 accepted extant species (one in a subgenus), one extinct (counted apart), one synonym and one
// superseded combination (neither counted), and a species written in another genus.
const REPLY = `
W = X.WORMS
def sp(i, name, **k):
    r = {"AphiaID": i, "scientificname": name, "rank": "Species", "status": "accepted"}
    r.update(k)
    return r
KIDS = [
 sp(1, "Aa one"), sp(2, "Aa two"), sp(3, "Aa three"), sp(4, "Aa four", isExtinct=1),
 sp(6, "Aa six", status="superseded combination"), sp(8, "Aa eight", status="junior subjective synonym"),
 sp(9, "Bb nine"),
 {"AphiaID": 20, "scientificname": "Aa (Sub)", "rank": "Subgenus", "status": "accepted"},
]
REPLY = {
 W + "AphiaChildrenByAphiaID/100?marine_only=false&offset=1": KIDS,
 W + "AphiaChildrenByAphiaID/20?marine_only=false&offset=1": [sp(21, "Aa (Sub) five")],
}
`;
test('census_genus: the accepted extant species, the extinct ones apart, a subgenus opened, no synonym', () => {
  const r = py(`${REPLY}
print(json.dumps(X.census_genus(lambda u: REPLY[u], 100, "Aa")))`);
  assert.strictEqual(r.id, 100);
  assert.strictEqual(r.n, 4, 'accepted extant species: one, two, three, and the one in the subgenus');
  assert.strictEqual(r.x, 1, 'the extinct one counted apart');
  assert.deepStrictEqual(r.moves, [], 'the moves are the hand-kept ones, added by build_census');
  const none = py(`${REPLY}
REPLY[W + "AphiaChildrenByAphiaID/100?marine_only=false&offset=1"] = []
print(json.dumps(X.census_genus(lambda u: REPLY[u], 100, "Aa")))`);
  assert.deepStrictEqual(none, {id: 100, n: 0, moves: []}, 'no species: no x');
});

test('build_census: each genus of the lineage with its count; a hand-kept verified move is added to the genera it leaves and enters', () => {
  const r = py(`${REPLY}
mv = lambda was, now, y, **k: dict(was=was, now=now, y=y, how="study", **k)
SRC = {"t": "Lee A. (2011). Revision.", "u": "https://doi.org/10.1/abc"}
REPLY[W + "AphiaChildrenByAphiaID/101?marine_only=false&offset=1"] = [sp(40, "Bb one")]
REPLY[W + "AphiaChildrenByAphiaID/102?marine_only=false&offset=1"] = []
lin = {"gen": {"Aa": {"id": 100}, "Bb": {"id": 101}, "Cc": {"id": 102}, "Dd": {"id": None}}}
prev = {"known": [mv("Bb three", "Aa three", 2011, src=SRC), mv("Aa two", "Cc two", 2005, src=SRC)]}
sec = X.build_census({"genera": lambda: ["Aa", "Bb", "Cc", "Dd"]}, lin, lambda u: REPLY[u], prev)
print(json.dumps(sec))`);
  assert.deepStrictEqual(Object.keys(r.gen), ['Aa', 'Bb', 'Cc'], 'a genus the lineage did not place is left out');
  const moves = g => r.gen[g].moves.map(m => `${m.was} > ${m.now} ${m.y} ${m.how}`);
  assert.deepStrictEqual(moves('Aa'), ['Bb three > Aa three 2011 study', 'Aa two > Cc two 2005 study']);
  assert.deepStrictEqual(moves('Bb'), ['Bb three > Aa three 2011 study']);
  assert.deepStrictEqual(moves('Cc'), ['Aa two > Cc two 2005 study']);
  assert.strictEqual(r.known.length, 2);
  assert.strictEqual(r.since, 2000);
  assert.strictEqual(r.few, 5);
  const bare = py(`${REPLY}
sec = X.build_census({"genera": lambda: ["Aa"]}, {"gen": {"Aa": {"id": 100}}}, lambda u: REPLY[u], None)
print(json.dumps(sec))`);
  assert.strictEqual(bare.known, undefined, 'no known moves, no key');
  assert.deepStrictEqual(bare.gen.Aa.moves, []);
});

test("census_problems: a genus missing or extra, a count or a move that is not well formed, thresholds that are not Pierre's", () => {
  const r = py(`
lin = {"gen": {"Aa": {"id": 1}, "Bb": {"id": 2}, "Cc": {"id": None}}}
mv = {"was": "Zz one", "now": "Aa one", "y": 2011, "how": "study", "src": {"t": "A. (2011)."}}
ok = {"since": 2000, "few": 5, "known": [mv], "gen": {"Aa": {"id": 1, "n": 3, "moves": [mv]}, "Bb": {"id": 2, "n": 0, "moves": []}}}
import copy
def bad(f):
    s = copy.deepcopy(ok)
    f(s)
    return X.census_problems(s, ["Aa", "Bb", "Cc"], lin)
out = {"ok": X.census_problems(ok, ["Aa", "Bb", "Cc"], lin),
       "missing": bad(lambda s: s["gen"].pop("Bb")),
       "extra": bad(lambda s: s["gen"].update(Dd={"id": 4, "n": 1, "moves": []})),
       "n": bad(lambda s: s["gen"]["Aa"].update(n="3")),
       "old": bad(lambda s: s["gen"]["Aa"]["moves"][0].update(y=1999)),
       "how": bad(lambda s: s["gen"]["Aa"]["moves"][0].update(how="described")),
       "nosrc": bad(lambda s: s["gen"]["Aa"]["moves"][0].pop("src")),
       "other genus": bad(lambda s: s["gen"]["Aa"]["moves"][0].update(now="Qq one", was="Zz one")),
       "known": bad(lambda s: s["known"][0].update(y=1999)),
       "since": bad(lambda s: s.update(since=2006))}
print(json.dumps(out))`);
  assert.deepStrictEqual(r.ok, []);
  assert.match(r.missing.join(), /Bb has no census/);
  assert.match(r.extra.join(), /Dd has a census, no longer a genus/);
  assert.match(r.n.join(), /Aa: n '3' is not a whole number/);
  assert.match(r.old.join(), /year 1999/);
  assert.match(r.how.join(), /how 'described'/);
  assert.match(r.nosrc.join(), /has no source/);
  assert.match(r['other genus'].join(), /is not of this genus/);
  assert.match(r.known.join(), /known: move Aa one: year 1999/);
  assert.match(r.since.join(), /not Pierre's 2000 and 5/);
});

test('flagged: five species or fewer and a move since 2000', () => {
  const r = py(`
sec = {"few": 5, "gen": {"A": {"n": 2, "moves": [{"was": "x y", "now": "A y", "y": 2011, "how": "study"}]},
                         "B": {"n": 6, "moves": [{"was": "x y", "now": "B y", "y": 2011, "how": "study"}]},
                         "C": {"n": 5, "moves": []}, "D": {"n": 5, "moves": [{"was": "D y", "now": "z y", "y": 2020, "how": "study"}]}}}
print(json.dumps(sorted(X.flagged(sec))))`);
  assert.deepStrictEqual(r, ['A', 'D']);
});

test("taxonomy.json census: every subject, every genus the lineage placed, Pierre's thresholds; the monthly run reads it (taxonomy.py --check)", () => {
  const r = spawnSync('python3', ['tools/taxonomy.py', '--check'], {cwd: ROOT, encoding: 'utf8'});
  assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(Object.keys(T.census).sort(), C.SUBJECTS.map(s => s.id).sort());
  for (const [s, sec] of Object.entries(T.census)) {
    assert.strictEqual(sec.since, 2000, s);
    assert.strictEqual(sec.few, 5, s);
    assert.strictEqual(sec.src, 'WoRMS', s);
    assert.ok(/^\d{4}-\d\d-\d\d$/.test(sec.refreshed), `${s}: dated`);
    const placed = Object.entries(T.lineage[s].gen).filter(([, g]) => g.id);
    assert.ok(placed.length > 50, `${s}: genera`);
    assert.deepStrictEqual(Object.keys(sec.gen).sort(), placed.map(([n]) => n).sort(), `${s}: the genera the lineage placed`);
  }
});

test('taxonomy.json census: Heliofungia holds 2 accepted species; a verified move (known) is in the genera it leaves and enters', () => {
  const K = T.census.coral;
  assert.strictEqual(K.gen.Heliofungia.n, 2);
  assert.ok(K.known.length >= 3 && K.known.every(k => k.how === 'study' && k.src.t && k.src.u), 'verified moves with a source');
  for (const k of K.known) {
    for (const g of [k.was.split(' ')[0], k.now.split(' ')[0]])
      assert.ok(
        K.gen[g].moves.some(m => m.was === k.was && m.now === k.now && m.how === 'study'),
        `${g}: ${k.was} -> ${k.now}`
      );
  }
});
