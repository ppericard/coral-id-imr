require('./slot.js').testGuard();
// The census of tools/taxonomy.json (REE-398 step 1; Pierre, 2026-12-07 14:05 Manila: "few" is 5 species or fewer
// worldwide, "recent" is since 2000): each genus's accepted species count and the species moved into or out of it since
// 2000, each with its year, how it is dated and its source (docs/spec/tools.md "taxonomy.py"). Needs python3; never asks
// the network (made-up WoRMS replies for the build).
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

// WoRMS's own words, from the case that started it (REE-397): Heliofungia fralinae's record lists Hoeksema 1989 as an
// additional source and Gittenberger, Reijnen & Hoeksema 2011 as the basis of the record.
test('date_move: the move is dated by the combination reference, else the revision, else the description; never the earliest source', () => {
  const r = py(`
HOEK = {"use": "additional source", "reference": "Hoeksema BW. (1989). Taxonomy, phylogeny and biogeography of mushroom corals. Zool. Verh. 254: 1-295."}
GITT = {"use": "basis of record", "reference": "Gittenberger A, Reijnen BT, Hoeksema BW. (2011). A molecularly based phylogeny reconstruction of mushroom corals. Contributions to Zoology. 80: 107-132.", "doi": "10.1163/18759866-08002002"}
CAT = {"use": "basis of record", "reference": "Fricke R, Eschmeyer WN, van der Laan R. (2020). Eschmeyer's Catalog of Fishes: genera, species, references."}
NEW = {"use": "new combination reference", "reference": "Smith J. (2015). A new combination."}
OLD = {"use": "new combination reference", "reference": "Jones K. (1980). An old combination."}
out = {
 "heliofungia": X.date_move([HOEK, GITT], 1955),
 "catalogue": X.date_move([CAT], 2005),
 "combination": X.date_move([GITT, NEW], 1955),
 "latest combination": X.date_move([OLD, NEW], 1955),
 "described": X.date_move([HOEK], 2008),
 "nothing": X.date_move([HOEK], None),
 "before the description": X.date_move([GITT], 2015),
}
print(json.dumps({k: [v[0], v[1]] if v else None for k, v in out.items()}))`);
  assert.deepStrictEqual(r.heliofungia, [2011, 'revision'], 'not 1989, the earliest source after the description');
  assert.deepStrictEqual(r.catalogue, [2005, 'described'], 'a catalogue is not the paper that moved it');
  assert.deepStrictEqual(r.combination, [2015, 'combination']);
  assert.deepStrictEqual(r['latest combination'], [2015, 'combination']);
  assert.deepStrictEqual(r.described, [2008, 'described'], 'a species described in 2008 in another genus moved in 2008 or later');
  assert.strictEqual(r.nothing, null, 'no date at all');
  assert.deepStrictEqual(r['before the description'], [2015, 'described'], 'a source older than the description is not its move');
});

test('date_move: a species cannot move into a genus before the genus exists; a source older than that is not the move', () => {
  const r = py(`
HOEK = {"use": "basis of record", "reference": "Hoeksema BW. (1989). Taxonomy, phylogeny and biogeography of mushroom corals."}
print(json.dumps({"genus": X.date_move([HOEK], 1801, 2011), "later": X.date_move([HOEK], 1801, 1966), "described": X.date_move([], 2008, 2001),
                  "none": X.date_move([], None, None)}))`);
  assert.deepStrictEqual(
    r.genus.slice(0, 2),
    [2011, 'genus'],
    'Lobactis (2011) holds Fungia scutaria (1801): the 1989 source is older than the genus'
  );
  assert.deepStrictEqual(r.later.slice(0, 2), [1989, 'revision']);
  assert.deepStrictEqual(r.described.slice(0, 2), [2008, 'described']);
  assert.strictEqual(r.none, null);
});

test('authority_year, recombined, source_year read WoRMS authorities and references', () => {
  const r =
    py(`print(json.dumps([X.authority_year("(Quoy & Gaimard, 1833)"), X.authority_year("Nemenzo, 1955"), X.authority_year("(Lamarck, 1816) sensu Veron, 2000"),
 X.authority_year(None), X.recombined("(Nemenzo, 1955)"), X.recombined("Nemenzo, 1955"), X.recombined(None),
 X.source_year({"reference": "Veron JEN. (2000). Corals of the World. 1-3. 1998."}), X.source_year({"reference": "no year"})]))`);
  assert.deepStrictEqual(r, [1833, 1955, 2000, null, true, false, false, 2000, null]);
});

// A made-up genus: Aa, 4 accepted species (one extinct, one counted apart), one species moved in since 2000 with a
// combination reference, one moved in long ago, one moved out (a revision), one moved out undated, one synonym of another
// species (not a move) and a subgenus.
const REPLY = `
W = X.WORMS
def sp(i, name, auth, **k):
    r = {"AphiaID": i, "scientificname": name, "authority": auth, "rank": "Species", "status": "accepted", "valid_AphiaID": i, "valid_name": name, "originalNameUsageID": i, "phylum": "Cnidaria"}
    r.update(k)
    return r
KIDS = [
 sp(1, "Aa one", "Smith, 1900"),
 sp(2, "Aa two", "(Brown, 1850)", originalNameUsageID=22),
 sp(3, "Aa three", "(Green, 2004)", originalNameUsageID=33),
 sp(4, "Aa four", "Jones, 1800", isExtinct=1),
 sp(5, "Aa five", "(Old, 1700)", originalNameUsageID=55),
 sp(6, "Aa six", "Smith, 1920", status="superseded combination", valid_AphiaID=66, valid_name="Bb six", valid_authority="(Smith, 1920)"),
 sp(7, "Aa seven", "Smith, 1930", status="superseded combination", valid_AphiaID=77, valid_name="Bb seven", valid_authority="(Smith, 1930)"),
 sp(8, "Aa eight", "Smith, 1940", status="junior subjective synonym", valid_AphiaID=88, valid_name="Cc nine", valid_authority="Smith, 1940"),
 sp(11, "Aa (Sub) eleven", "Smith, 1960", status="superseded combination", valid_AphiaID=1111, valid_name="Bb eleven", valid_authority="(Smith, 1960)"),
 sp(10, "Aa ten", "Smith, 1950", status="superseded combination", valid_AphiaID=1010, valid_name="Algae ten", valid_authority="(Smith, 1950)"),
 {"AphiaID": 9, "scientificname": "Aa (Sub)", "rank": "Subgenus", "status": "superseded combination", "valid_name": "Sub"},
 # a revision older than the genus it moved into (Aa twelve, 1930, revision 1989, into Cc, established 2011): the genus's year
 sp(12, "Aa twelve", "Smith, 1930", status="superseded combination", valid_AphiaID=1212, valid_name="Cc twelve", valid_authority="(Smith, 1930)"),
 # one former combination written with and without its subgenus
 sp(13, "Aa (Aa) thirteen", "Smith, 1960", status="superseded combination", valid_AphiaID=1313, valid_name="Bb thirteen", valid_authority="(Smith, 1960)"),
 sp(14, "Aa thirteen", "Smith, 1960", status="superseded combination", valid_AphiaID=1313, valid_name="Bb thirteen", valid_authority="(Smith, 1960)"),
 # a basionym in a subgenus of the same genus: no move, and not an undated one
 sp(15, "Aa fifteen", "(Smith, 1850)", originalNameUsageID=1515),
]
REPLY = {
 W + "AphiaChildrenByAphiaID/100?marine_only=false&offset=1": KIDS,
 W + "AphiaSourcesByAphiaID/2": [{"use": "basis of record", "reference": "Catalog of the corals. (2010). A list of names."}],
 W + "AphiaSourcesByAphiaID/3": [{"use": "new combination reference", "reference": "Lee A. (2009). The new genus Aa.", "url": "https://www.marinespecies.org/aphia.php?p=sourcedetails&id=5"}],
 W + "AphiaSourcesByAphiaID/5": [{"use": "basis of record", "reference": "Veron JEN. (1985). Revision of the old genus."}],
 W + "AphiaSourcesByAphiaID/1212": [{"use": "basis of record", "reference": "Hoeksema BW. (1989). Taxonomy, phylogeny and biogeography of mushroom corals."}],
 W + "AphiaRecordByAphiaID/1212": {"AphiaID": 1212, "phylum": "Cnidaria", "parentNameUsageID": 1213},
 W + "AphiaRecordByAphiaID/1213": {"AphiaID": 1213, "scientificname": "Cc", "authority": "Park, 2011"},
 W + "AphiaSourcesByAphiaID/1313": [{"use": "basis of record", "reference": "Lee A. (2012). Taxonomic revision of Bb."}],
 W + "AphiaRecordByAphiaID/1313": {"AphiaID": 1313, "phylum": "Cnidaria"},
 W + "AphiaRecordByAphiaID/1515": {"AphiaID": 1515, "scientificname": "Aa (Sub) fifteen"},
 W + "AphiaRecordByAphiaID/22": {"AphiaID": 22, "scientificname": "Zz two"},
 W + "AphiaRecordByAphiaID/55": {"AphiaID": 55, "scientificname": "Zz five"},
 W + "AphiaSourcesByAphiaID/1111": [{"use": "basis of record", "reference": "Lee A. (2015). Taxonomic revision of Bb."}],
 W + "AphiaRecordByAphiaID/1111": {"AphiaID": 1111, "phylum": "Cnidaria"},
 W + "AphiaSourcesByAphiaID/1010": [{"use": "basis of record", "reference": "Guiry M. (2020). Taxonomy of an alga."}],
 W + "AphiaRecordByAphiaID/100": {"AphiaID": 100, "scientificname": "Aa", "authority": "Smith, 1900"},
 W + "AphiaRecordByAphiaID/66": {"AphiaID": 66, "phylum": "Cnidaria"},
 W + "AphiaRecordByAphiaID/1010": {"AphiaID": 1010, "phylum": "Rhodophyta"},
 W + "AphiaSourcesByAphiaID/66": [{"use": "basis of record", "reference": "Park B, Kim C. (2017). Phylogeny of Bb and Aa. Journal. 1: 1-9.", "doi": "10.1/abc"}],
 W + "AphiaSourcesByAphiaID/77": [],
 W + "AphiaRecordByAphiaID/77": {"AphiaID": 77, "phylum": "Cnidaria", "parentNameUsageID": 700},
 W + "AphiaRecordByAphiaID/700": {"AphiaID": 700, "scientificname": "Bb", "authority": "Park, 2010"},
 W + "AphiaRecordByAphiaID/33": {"AphiaID": 33, "scientificname": "Zz three"},
}
`;
test('census_genus: the count, the moves since 2000 with year, how and source, and what stays out', () => {
  const r = py(`${REPLY}
print(json.dumps(X.census_genus(lambda u: REPLY[u], 100, "Aa")))`);
  assert.strictEqual(r.id, 100);
  assert.strictEqual(r.n, 5, 'accepted extant species: one, two, three, five, fifteen');
  assert.strictEqual(r.x, 1, 'the extinct one counted apart');
  assert.deepStrictEqual(r.moves, [
    {
      was: 'Aa six',
      now: 'Bb six',
      y: 2017,
      how: 'revision',
      src: {t: 'Park B, Kim C. (2017). Phylogeny of Bb and Aa. Journal. 1: 1-9.', u: 'https://doi.org/10.1/abc'}
    },
    {was: 'Aa (Sub) eleven', now: 'Bb eleven', y: 2015, how: 'revision', src: {t: 'Lee A. (2015). Taxonomic revision of Bb.'}},
    // one former combination written with and without its subgenus is one move, in the spelling without it (Codex, #1959)
    {was: 'Aa thirteen', now: 'Bb thirteen', y: 2012, how: 'revision', src: {t: 'Lee A. (2012). Taxonomic revision of Bb.'}},
    // a revision older than the genus it moved into is not the move: the genus's year is (Aa twelve, revision 1989, Cc 2011)
    {was: 'Aa twelve', now: 'Cc twelve', y: 2011, how: 'genus'},
    // a move out into a genus established since 2000 is dated by that genus's year, with no source (Aa seven, Bb 2010)
    {was: 'Aa seven', now: 'Bb seven', y: 2010, how: 'genus'},
    {
      was: 'Zz three',
      now: 'Aa three',
      y: 2009,
      how: 'combination',
      src: {t: 'Lee A. (2009). The new genus Aa.', u: 'https://www.marinespecies.org/aphia.php?p=sourcedetails&id=5'}
    }
  ]);
  assert.strictEqual(r.und, 1, 'Aa two (a catalogue only, described 1850: undated): only counted');
});

// Codex review of #1959: WoRMS may not give a species' original name (no originalNameUsageID); the move keeps `was` null and
// neither the build nor the check stops on it.
test('a move whose original name WoRMS does not give has no was, and the build and the check go on', () => {
  const r = py(`${REPLY}
for k in KIDS:
    if k["AphiaID"] == 3:
        k["originalNameUsageID"] = None
census = X.census_genus(lambda u: REPLY[u], 100, "Aa")
sec = X.build_census({"genera": lambda: ["Aa"]}, {"gen": {"Aa": {"id": 100}}}, lambda u: REPLY[u], None)
lin = {"gen": {"Aa": {"id": 100}}}
sec["since"] = 2000
print(json.dumps({"moves": census["moves"], "built": sec["gen"]["Aa"]["moves"], "problems": X.census_problems(sec, ["Aa"], lin)}))`);
  const m = r.moves.find(x => x.now === 'Aa three');
  assert.ok(m && m.was === null, 'the move is kept, its original name unknown');
  assert.deepStrictEqual(r.built, r.moves);
  assert.deepStrictEqual(r.problems, []);
});

// Codex review of #1967: `und` is a count of candidate moves, so it goes through the same filters as the dated moves.
const OLDSP = `
def old(i, name, valid, phylum="Cnidaria", dated=False, auth="Smith, 1850"):
    # a superseded combination written in Aa, now in another genus: described in 1850 (a lower bound before 2000), its
    # accepted record's sources give 2010 when dated, nothing otherwise
    k = sp(i, name, auth, status="superseded combination", valid_AphiaID=i + 5000, valid_name=valid, valid_authority="(" + auth + ")", phylum="Cnidaria")
    REPLY[W + "AphiaSourcesByAphiaID/%d" % (i + 5000)] = [{"use": "basis of record", "reference": "Lee A. (2010). Taxonomic revision of Bb."}] if dated else []
    REPLY[W + "AphiaRecordByAphiaID/%d" % (i + 5000)] = {"AphiaID": i + 5000, "phylum": phylum}
    return k
def only(*kids):
    KIDS[:] = list(kids)
    return X.census_genus(lambda u: REPLY[u], 100, "Aa")
`;
test('census_genus: an undated name of the genus that is now in another phylum (an alga) is not counted', () => {
  const r = py(`${REPLY}${OLDSP}
print(json.dumps({"homonym": only(old(31, "Aa algal", "Algae algal", phylum="Rhodophyta")), "animal": only(old(32, "Aa animal", "Bb animal"))}))`);
  assert.strictEqual(r.homonym.und, undefined, 'Codex, #1967: a cross-phylum homonym is no move, dated or not');
  assert.deepStrictEqual(r.homonym.moves, []);
  assert.strictEqual(r.animal.und, 1, 'the same name in the same phylum is an undated move');
});

test('census_genus: an undated move written with and without its subgenus is counted once, and as one identity', () => {
  const r = py(`${REPLY}${OLDSP}
undated = []
KIDS[:] = [old(33, "Aa (Aa) twin", "Bb twin"), old(34, "Aa twin", "Bb twin")]
a = X.census_genus(lambda u: REPLY[u], 100, "Aa", undated)
print(json.dumps({"und": a.get("und"), "ids": undated}))`);
  assert.strictEqual(r.und, 1, 'Codex, #1967: one former combination, one undated move');
  assert.deepStrictEqual(r.ids, [['Aa twin', 'Bb twin']]);
});

test('census_genus: dated and undated moves meet the same filters (one pipeline: same genus, phylum, one line per move)', () => {
  const r = py(`${REPLY}${OLDSP}
REPLY[W + "AphiaRecordByAphiaID/9001"] = {"AphiaID": 9001, "scientificname": "Aa (Sub) inside"}
REPLY[W + "AphiaRecordByAphiaID/9002"] = {"AphiaID": 9002, "scientificname": "Aa (Sub) inside two"}
REPLY[W + "AphiaSourcesByAphiaID/41"] = [{"use": "new combination reference", "reference": "Lee A. (2010). New combination."}]
REPLY[W + "AphiaSourcesByAphiaID/42"] = []
def inside(i, name, orig, auth="(Smith, 1850)"):
    return sp(i, name, auth, originalNameUsageID=orig)
twins = lambda dated: {
    "phylum": old(51, "Aa phy", "Algae phy", phylum="Rhodophyta", dated=dated),
    "subgenus": old(52, "Aa (Aa) sub", "Bb sub", dated=dated),
    "plain": old(53, "Aa sub", "Bb sub", dated=dated),
    "inside": inside(41 if dated else 42, "Aa inside" if dated else "Aa inside two", 9001 if dated else 9002),
}
out = {}
for dated in (True, False):
    t = twins(dated)
    a = only(*t.values())
    out["dated" if dated else "undated"] = {"moves": [m["now"] for m in a["moves"]], "und": a.get("und", 0)}
print(json.dumps(out))`);
  assert.deepStrictEqual(r.dated, {moves: ['Bb sub'], und: 0}, 'one line for the pair, nothing for the alga or the subgenus basionym');
  assert.deepStrictEqual(
    r.undated,
    {moves: [], und: 1},
    'the same filters: the pair counted once, nothing for the alga or the subgenus basionym'
  );
});

test('date_move: a field guide, a first record or a regional list is not the paper that moved a species', () => {
  const r = py(`
mk = lambda t: [{"use": "basis of record", "reference": t}]
print(json.dumps({"guide": X.date_move(mk("Gosliner T. et al. (2023). Southern African Sea Slugs. Southern Underwater Research Group."), 2000),
  "record": X.date_move(mk("Sabour W. (2023). First record of the Rosy goatfish in the sea."), 2000),
  "guide2": X.date_move(mk("Gosliner T. (2018). Nudibranch & sea slug identification: Indo-Pacific."), 2000),
  "occurrence": X.date_move(mk("Cabebe R. (2023). Two new records of moray eels representing genera Gymnothorax and Strophidon from the Philippines."), 2000),
  "distribution": X.date_move(mk("Lee B. (2015). Phylogeography and distribution of the genus Aa."), 2000),
  "revision": X.date_move(mk("Pola M. (2006). Taxonomic revision and phylogenetic analysis of Tambja."), 1990)}))`);
  assert.strictEqual(r.guide[1], 'described');
  assert.strictEqual(r.record[1], 'described');
  assert.strictEqual(r.guide2[1], 'described');
  assert.strictEqual(r.occurrence[1], 'described', 'Codex review of #1959: "genera" in a record of occurrence is no revision');
  assert.strictEqual(r.distribution[1], 'described');
  assert.deepStrictEqual(r.revision.slice(0, 2), [2006, 'revision']);
});

test('census_genus: a recombined species whose basionym is in the same genus is no move; a rerun asks nothing new', () => {
  const r = py(`${REPLY}
REPLY[W + "AphiaRecordByAphiaID/33"] = {"AphiaID": 33, "scientificname": "Aa three"}
asked = []
def get(u):
    asked.append(u)
    return REPLY[u]
a = X.census_genus(get, 100, "Aa")
print(json.dumps({"moves": [m["now"] for m in a["moves"]], "asked": len(asked)}))`);
  assert.deepStrictEqual(r.moves, ['Bb six', 'Bb eleven', 'Bb thirteen', 'Cc twelve', 'Bb seven']);
});

test('build_census: one move has one date in both genera, the exact one over a lower bound, and a hand-kept verified move is added', () => {
  const r = py(`
mv = lambda was, now, y, how, **k: dict(was=was, now=now, y=y, how=how, **k)
SRC = {"t": "Lee A. (2011). Revision."}
DATA = {"Aa": {"id": 1, "n": 3, "moves": [mv("Bb one", "Aa one", 2017, "described"), mv("Bb two", "Aa two", 2011, "revision", src=SRC)], "und": 1},
        "Bb": {"id": 2, "n": 4, "moves": [mv("Bb one", "Aa one", 2020, "genus"), mv("Bb nine", "Cc nine", 2005, "described"),
                                          mv("Bb zed", "Aa zed", 2012, "revision", src=SRC)], "und": 2},
        "Cc": {"id": 3, "n": 9, "moves": []}}
# the species each genus counted undated: Bb's two are the moves the study knows and Aa two dated; Aa's own is another species
UND = {"Aa": [("Yy other", "Aa other")], "Bb": [("Bb two", "Aa two"), ("Bb three", "Aa three")], "Cc": []}
def census_genus(get, gid, name, undated=None):
    undated.extend(UND[name])
    return json.loads(json.dumps(DATA[name]))
X.census_genus = census_genus
lin = {"gen": {n: {"id": d["id"]} for n, d in DATA.items()}}
prev = {"known": [mv("Bb three", "Aa three", 2011, "study", src=SRC)]}
sec = X.build_census({"genera": lambda: ["Aa", "Bb", "Cc"]}, lin, None, prev)
print(json.dumps(sec))`);
  const moves = g => r.gen[g].moves.map(m => `${m.was} > ${m.now} ${m.y} ${m.how}`);
  assert.deepStrictEqual(moves('Aa'), [
    'Bb one > Aa one 2020 genus',
    'Bb zed > Aa zed 2012 revision',
    'Bb three > Aa three 2011 study',
    'Bb two > Aa two 2011 revision'
  ]);
  assert.deepStrictEqual(moves('Bb'), [
    'Bb one > Aa one 2020 genus',
    'Bb zed > Aa zed 2012 revision',
    'Bb three > Aa three 2011 study',
    'Bb two > Aa two 2011 revision',
    'Bb nine > Cc nine 2005 described'
  ]);
  assert.strictEqual(r.gen.Bb.und, undefined, 'the two moves WoRMS had no date for in Bb are dated now');
  assert.strictEqual(r.gen.Aa.und, 1, "Aa's undated species is another one: a move added to Aa does not take it off (Codex, #1959)");
  assert.deepStrictEqual(moves('Cc'), ['Bb nine > Cc nine 2005 described'], 'a genus that a move enters gets it');
  assert.deepStrictEqual(r.known, [{was: 'Bb three', now: 'Aa three', y: 2011, how: 'study', src: {t: 'Lee A. (2011). Revision.'}}]);
});

test("census_problems: a genus missing or extra, a count or a move that is not well formed, thresholds that are not Pierre's", () => {
  const r = py(`
lin = {"gen": {"Aa": {"id": 1}, "Bb": {"id": 2}, "Cc": {"id": None}}}
ok = {"since": 2000, "few": 5, "gen": {"Aa": {"id": 1, "n": 3, "moves": [{"was": "Zz one", "now": "Aa one", "y": 2011, "how": "revision", "src": {"t": "A. (2011)."}}]},
                                       "Bb": {"id": 2, "n": 0, "moves": []}}}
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
       "nosrc": bad(lambda s: s["gen"]["Aa"]["moves"][0].pop("src")),
       "other genus": bad(lambda s: s["gen"]["Aa"]["moves"][0].update(now="Qq one", was="Zz one")),
       "since": bad(lambda s: s.update(since=2006))}
print(json.dumps(out))`);
  assert.deepStrictEqual(r.ok, []);
  assert.match(r.missing.join(), /Bb has no census/);
  assert.match(r.extra.join(), /Dd has a census, no longer a genus/);
  assert.match(r.n.join(), /Aa: n '3' is not a whole number/);
  assert.match(r.old.join(), /year 1999/);
  assert.match(r.nosrc.join(), /has no source/);
  assert.match(r['other genus'].join(), /is not of this genus/);
  assert.match(r.since.join(), /not Pierre's 2000 and 5/);
});

test('flagged: five species or fewer and a move since 2000', () => {
  const r = py(`
sec = {"few": 5, "gen": {"A": {"n": 2, "moves": [{"was": "x y", "now": "A y", "y": 2011, "how": "revision"}]},
                         "B": {"n": 6, "moves": [{"was": "x y", "now": "B y", "y": 2011, "how": "revision"}]},
                         "C": {"n": 5, "moves": []}, "D": {"n": 5, "moves": [{"was": "D y", "now": "z y", "y": 2020, "how": "described"}]}}}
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

test('taxonomy.json census: Heliofungia holds 2 species and H. fralinae moved in 2011 (Gittenberger et al.), as the study of #1819 found', () => {
  const g = T.census.coral.gen.Heliofungia;
  assert.strictEqual(g.n, 2);
  const m = g.moves.find(x => x.now === 'Heliofungia fralinae');
  assert.ok(m, 'the move is there');
  assert.strictEqual(m.was, 'Fungia fralinae');
  assert.strictEqual(m.y, 2011);
  assert.strictEqual(m.how, 'revision');
  assert.match(m.src.t, /Gittenberger/);
  assert.ok(
    T.census.coral.gen.Fungia.moves.some(x => x.was === 'Fungia fralinae' && x.y === 2011),
    'and out of Fungia, the same move'
  );
});

test('taxonomy.json census: the moves WoRMS dates by a lower bound need no source; a verified one (known) is in the genera it leaves and enters', () => {
  const C = T.census.coral;
  assert.ok(C.known.length >= 3 && C.known.every(k => k.how === 'study' && k.src.t && k.src.u), 'verified moves with a source');
  for (const k of C.known) {
    for (const g of [k.was.split(' ')[0], k.now.split(' ')[0]])
      assert.ok(
        C.gen[g].moves.some(m => m.was === k.was && m.now === k.now && m.how === 'study'),
        `${g}: ${k.was} -> ${k.now}`
      );
  }
  assert.ok(!C.gen.Lobactis.und, 'the move WoRMS gave no date for is no longer counted undated');
});
