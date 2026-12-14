#!/usr/bin/env python3
"""Refreshes tools/taxonomy.json, the build-time reference of names: for each genus the app touches, the name each
authority accepts now (WoRMS, iNaturalist), the former genus names, the species rows that pay, and a watch list.

Decided with Pierre, 2026-11-05 (Q49, from docs/reviews/2026-11-05-coral-taxonomy-study.md section 5, its small form):
- **Build time only**: the app never loads it (Pierre: "it must not weigh on the app"). Tools read it, through the
  readers at the end of this file (second PR, docs/ROADMAP.md "Taxonomy reference"): tools/fetch_local.py,
  tools/cand_gaps.py and tools/coral_presence.py search the iNaturalist taxon it gives a genus (`inat_taxon`: no name
  search, no homonym guard), and tools/presence.py matches checklist names through its species rows (`aliases`). The
  admin never loads it either: it reads data/names.json, the small extract this tool writes beside it (`names_extract`), to
  flag a photo or candidate whose name is a former combination, a moved genus or an iNaturalist spelling WoRMS writes
  otherwise (presence.js nameFlag).
- **It never changes the IMR wording** (rule C1): `app` is copied verbatim from data.json (the family the app
  shows, the IMR lecture's own "formerly..." lines), and a difference from WoRMS is reported, never applied.
- **Watch list** (Q51): the items of taxonomy.json `watch` are reported when WoRMS or iNaturalist moves on them; that
  never changes the app either (rule C1: the app follows IMR's wording).

The file, one section per subject (core.js SUBJECTS ids, through SUBJECTS below, with no subject named in the engine).
A subject whose unit is the genus (the corals) has this section:
  {"v", "doc", "refs": {key: citation}, "<subject>": {
     "refreshed": {"worms", "inat", "checklist"}: the dates of the data (the last network fetch of each source),
     "gen": {genus: {role, app: {fam, imr?}, worms: {id, st, now?, fam, mod, spp}, inat: {id, now?, fam, act?, miss?,
             extra?}, flags?}}, one genus per line: every genus of data.json (gen and x.gen), role = slate | benthic |
             bonus | key (tools/genera.py);
     "old": {former genus name: {worms: {id, st, now, mod}, inat: {id, act, now?}, into?: {app genus: species}}}: the
             hand-listed former genera plus WoRMS's genus synonyms of the app genera still met (an inactive
             iNaturalist taxon, a checklist or photo genus); a name once listed stays;
     "spp": {species name: {now, id, src, iname?, inat?, by?}}: a species row only where it pays: a WoRMS move into an
             app genus whose old name iNaturalist knows (src worms), a checklist name (Corals of the World, src cotw) or a
             photo name (served, or a candidate: src photo) that WoRMS writes differently;
             iname = iNaturalist's spelling when it differs, inat: false when iNaturalist has no active taxon for it,
             by: "checklist" when the mapping is a decision of tools/presence_checklists.json (`decided`), not WoRMS's;
     "watch": [{id, what, ref, names, genera, seen}]: hand-written but `seen` (what the sources say now, per name);
     "log": [{date, what}]: one line per change found by a refresh, dated with the data}}
A subject whose unit is the species (the fish: ROADMAP "Taxonomy reference" step (d); build_species) has the same
section with a `species` part beside `gen`, from its own file (fish.json: tools/build_fish.py names each species' WoRMS
AphiaID and iNaturalist taxon): "species": {name: {app: {id}, worms: {id, st, now?, acc?, exact?}, inat: {id, name?,
act?, now?}, flags?}} for every species of the file, in the game or out; `gen` without the WoRMS species lists; `spp`
rows only for the names met that resolve to one of its species (its own names, src app; the photo names, src photo;
the checklist's, src checklist); `old` the genera of those names WoRMS no longer accepts; no watch list yet. Its
WoRMS synonyms stay in the file's own `ref` (syn). Every species flag says what differs (rule C1: reported, never
applied, never a change of a game name: rule C5): "WoRMS: <status> -> <name> (spelling | genus | species)", "WoRMS: no
record of this spelling", "iNaturalist: <name> (... of WoRMS <name>)", "iNaturalist: inactive taxon", "stale: the file
has <name> (<AphiaID>), WoRMS now ...". `python3 tools/taxonomy.py --subject fish` refreshes that section only.
Hand-kept (the tool reads them and never rewrites them): `refs`, `watch` (but `seen`) and the names in `old`. All the
rest is written by the refresh.

The lineage, after the sections (`lineage`, every subject of LINEAGE, the sea slugs included; build_lineage;
docs/decisions/2026-12-07-taxonomic-lineage-inert.md): {subject: {"src": "WoRMS", "refreshed", "root": AphiaID,
  "nodes": {AphiaID: {name, rank, up?}}: WoRMS's classification of every genus, every rank it gives, from the subject's
           root (the lowest common ancestor of its genera) down, a parent before its children, one taxon per line;
  "gen": {genus: {id, src, now?}}: each genus's node and source}}. Its levels are inert: the game reads none of it;
data/<subject>-tree.json's Lineage view (tools/tree_section.py) is its copy for the engine's tree.

The census, after the lineage (`census`, every subject of LINEAGE, build_census; REE-398 step 1, Pierre 2026-12-07 14:05
Manila: "few species" is 5 or fewer worldwide, "recent" is since 2000, the year of Corals of the World): {subject: {"src":
"WoRMS", "refreshed", "since": 2000, "few": 5, "gen": {genus: {"id": the accepted genus's AphiaID (the lineage's), "n": its
accepted extant species, "x"?: its accepted extinct species, "moves": [{"was": the name before, "now": the name now, "y":
the year, "how", "src"?: {t, u?}}], "und"?: species moved with no date}}}}. A move is a species written in another genus
that WoRMS now files in this one (an accepted species whose authority is in parentheses) or out of it (a species of the
genus WoRMS marks "superseded combination" with the same epithet in another genus); the same move is in both genera. It is
kept when dated since 2000: `how` combination (the source WoRMS marks "new combination reference"), revision (the source
WoRMS gives as the record's basis, after the description and not a catalogue) or described (the year the species was
described in another genus: the move is that year or later). Never the earliest source after the description
(docs/reviews/2026-12-05-genus-intake-check.md section 2: Heliofungia fralinae would be 1989, not 2011). Every candidate
move goes once through screen_moves (same genus, phylum, one line per move), dated or not; then it is dated, or counted in
`und`, the moves WoRMS gives no date for (nothing else is kept of them). `flagged` lists the genera with 5 species or fewer and a
move since 2000, the step the builders and the admin build on (REE-398 steps 3 and 4). `--census` refreshes only it.

Network: WoRMS REST (batched AphiaRecordsByNames, 50 names a call; children and synonyms by AphiaID, 50 a page) and the
iNaturalist API v2 (the genera and species of the subject's root taxa in bulk, 500 a page, active and inactive each read
by id windows with a total check as v2 has no stable pages: tools/inat.py taxa_walk; the other taxa by name, with
an ancestor guard against homonyms, active then inactive; details 30 ids a call), sequential, about one request per second for iNaturalist and
0.3 s for WoRMS, a User-Agent naming the app, retries on 429 / 5xx after a pause (Retry-After when given; rule
C7). Every reply is cached in tools/.cache/taxonomy.json (git-ignored): a rerun is offline and writes the same file;
--refresh asks again; --offline fails instead of asking.

data/names.json (the admin's extract, written with the file, never edited by hand): {"v", "doc", "<subject>": {"date",
  "sp": {species name: {now, iname?, inat?}}: the species rows; "gen": {former genus: the genus WoRMS (else iNaturalist)
  accepts now}: the `old` names that are no longer a genus of their own; "worms": {app genus: {id, fam}}: each genus's
  WoRMS AphiaID and the family WoRMS files it under (gen.<genus>.worms), for the WoRMS view of the admin's Photos › Tree
  (tools/tree_section.py builds that view from it, data/coral-tree.json, and the tool writes it again whenever this extract
  is written; not for a subject whose Tree reads its own file: SUBJECTS names_worms)}}. The admin
  reads every subject's section (admin.js nameTag: the coral photos, the fish tiles and the fish Candidates card).

Usage: python3 tools/taxonomy.py [--offline | --refresh] [--dry] [--subject S...]   (--dry: print the report, leave the
       files as they are; --subject: refresh only that section, the others kept as they are)
       python3 tools/taxonomy.py --lineage [--offline]   (only the lineage; the sections kept as they are)
       python3 tools/taxonomy.py --census [--offline]    (only the census, on the lineage's genera; the rest kept)
       python3 tools/taxonomy.py --names   (offline: write data/names.json again from taxonomy.json)
       python3 tools/taxonomy.py --check   (offline, no cache needed: the layout, data/names.json in step, and every genus
       and its `app` and `role` as data.json and core.js say now, every genus's lineage up to its root;
       tests/taxonomy.test.js and tests/lineage.test.js run it)
"""
import argparse
import json
import re
import signal
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import genera  # noqa: E402  (the game genera, defined once in core.js)
import inat  # noqa: E402  (the one paced, retried client, rule C7: WoRMS 0.3 s, iNaturalist 1 s between requests)
import unitids  # noqa: E402  (a content file with its units in the scheme, whichever spelling it holds: REE-256)
from idkey import key_of  # noqa: E402  (the Key two files meet at, for the length of the switch)

OUT = ROOT / "tools" / "taxonomy.json"
NAMES = ROOT / "data/names.json"  # the admin's extract (names_extract)
CACHE = ROOT / "tools" / ".cache" / "taxonomy.json"
CHECKLISTS = ROOT / "tools" / "presence_checklists.json"
V = 1
WORMS = "https://www.marinespecies.org/rest/"
INAT = "https://api.inaturalist.org/v2/"  # API v2 (REE-122): a reply holds only the fields asked
BATCH_WORMS, BATCH_INAT, PAGE_INAT = 50, 30, 500
INAT_FIELDS = "id,name,rank,is_active,ancestor_ids,current_synonymous_taxon_ids"  # what the build reads of a taxon
INAT_DETAIL_FIELDS = INAT_FIELDS + ",ancestors.id,ancestors.name,ancestors.rank,ancestors.is_active"  # and of a taxon by id
IMR_SAYS = re.compile(r"\bformerly\b|\bnow includes?\b", re.I)  # the IMR lecture's own lines about former names


def coral_inputs():
    """The coral subject's inputs: its genera (data.json gen + x.gen, role from core.js through tools/genera.py, `app`
    verbatim), the photo names (data.json views and more, and every candidate, approved or waiting in data/cand.json: the
    admin flags a candidate's name too, data/names.json), the checklist (Corals of the World's Philippine list).
    The files are read in the scheme (tools/unitids.py load): a genus is its unit id there and its record carries its name.
    taxonomy.json is a reference of taxa: its genera stay keyed by the genus's name (a name is not an id), which is read
    from the record."""
    d = unitids.load("data.json", root=ROOT)
    # A genus's candidates are in data.json and in data/cand.json: the two files meet at the genus's Key (idkey.py),
    # whichever spelling each holds until the switch is done.
    waiting = {}
    for src in (d, unitids.load("data/cand.json", root=ROOT) if (ROOT / "data/cand.json").exists() else {}):
        for k, L in (src.get("cand") or {}).items():
            waiting.setdefault(key_of(k), []).extend(L)
    X = (d.get("x") or {}).get("gen") or {}
    benthic, bonus = ({key_of(x) for x in L} for L in genera.lists())
    gen, names = {}, set()
    for uid, g in [*d["gen"].items(), *X.items()]:
        n = g["name"]
        role = "slate" if uid not in X else "benthic" if n in benthic else "bonus" if n in bonus else "key"
        app = {"fam": g.get("fam")}
        says = [s for s in g.get("imr") or [] if uid not in X and IMR_SAYS.search(s)]
        if says:
            app["imr"] = says
        gen[n] = {"role": role, "app": app}
        for v in [*(g.get("views") or {}).values(), *(g.get("more") or {}).values(), waiting.get(key_of(n)) or []]:
            for p in v:
                w = (p.get("t") or "").split()
                if len(w) >= 2 and w[1][:1].islower():
                    names.add(" ".join(w[:2]))
    c = json.loads(CHECKLISTS.read_text(encoding="utf-8"))["cotw"]
    return {"genera": gen, "photos": sorted(names),
            "checklist": {"names": c["names"], "decided": c.get("decided") or {}, "date": c.get("date")}}


def photo_names(files):
    """{species name: [the unit ids its photos are filed under]} from photo files {"cand" | "photos": {unit: [photo]}}
    (their names in the repository, read in the scheme): a photo's name (t, iNaturalist's or FishBase's at fetch time),
    its first two words when the second is an epithet; the unit is the photo's own `sp` when it has one (fish-game.json
    files photos by teaching entry)."""
    out = {}
    for name in files:
        d = unitids.load(name, root=ROOT)
        for unit, ps in [*(d.get("cand") or {}).items(), *(d.get("photos") or {}).items()]:
            for p in ps if isinstance(ps, list) else []:
                w = (p.get("t") or "").split() if isinstance(p, dict) else []
                if len(w) >= 2 and w[1][:1].islower():
                    out.setdefault(" ".join(w[:2]), set()).add(p.get("sp") or unit)
    return {k: sorted(v) for k, v in sorted(out.items())}


def fish_inputs():
    """The fish subject's inputs, from fish.json: its genera (`role` its circle, `app` the WoRMS family or families of
    its teaching family, fish.json families sci), its species (every one, in the game or out: `app` = fish.json's id,
    WoRMS AphiaID `ref`, iNaturalist taxon `inat` and WoRMS name `now` as tools/build_fish.py last wrote them; `game`
    = in the game, for the report), the photo names (every candidate, data/fish-cand.json, and every photo in play,
    fish-game.json: the admin flags their names, data/names.json) and the checklist (FishBase's Philippine Table 1)."""
    F = unitids.load("fish.json", root=ROOT)
    sci = {f["id"]: f.get("sci") or [] for f in F.get("families") or []}
    rank = {r["name"]: r.get("rank") for r in (F.get("ref") or {}).values()}
    gen = {}
    for g in F.get("genera") or []:
        fam = sci.get(g.get("family")) or []
        # fams: the teaching family's names WoRMS ranks as a family, the only ones a genus's WoRMS family is compared
        # with (a teaching family may be a subfamily, Scarinae, or a genus, Hippocampus: no family to compare)
        gen[g["name"]] = {"role": f"circle {g['circle']}" if g.get("circle") else "out",
                          "app": {"fam": fam[0] if len(fam) == 1 else fam},
                          "fams": [x for x in fam if rank.get(x) == "Family"]}
    species = {}
    for s in F.get("species") or []:
        app = {k: s[k] for k in ("id", "ref", "inat", "now") if s.get(k) is not None}
        species[s["name"]] = {"app": app, "game": bool(s.get("circle")) and not s.get("out")}
    c = json.loads(CHECKLISTS.read_text(encoding="utf-8"))["fishbase"]
    return {"genera": gen, "species": species,
            "photos": photo_names(["data/fish-cand.json", "fish-game.json"]),
            "checklist": {"names": {n: [] for n in c["names"]}, "decided": {}, "date": c.get("date")}}


# A subject = where its units come from and how to recognise its taxa. `unit`: the rank the game asks ("genus": one
# record per genus with its WoRMS species, build(); "species": one record per species too, build_species(), whose
# names come from the subject's own file). Nothing below names a subject.
SUBJECTS = {
    "coral": {
        "inputs": coral_inputs,
        "src": "data.json / core.js",  # where its units come from, named by --check
        "unit": "genus",
        "phylum": "Cnidaria",  # WoRMS: records of another phylum are homonyms (Astrea the snail)
        "roots": [47532],  # iNaturalist taxa whose genera and species are listed in bulk (Scleractinia)
        "guard": 47534,  # an iNaturalist ancestor of every taxon of the subject (Cnidaria): the homonym guard elsewhere
    },
    "fish": {
        "inputs": fish_inputs,
        "src": "fish.json",
        "unit": "species",
        "phylum": "Chordata",
        # No bulk roots and no fixed guard: the species' iNaturalist taxa are those fish.json names, and the homonym
        # guard is their deepest common iNaturalist ancestor, read from their records (build_species).
        "names_worms": False,  # its Tree reads fish.json ref, not data/names.json worms
    },
}


class Net:
    """GET JSON with a cache ({url: reply}, plus "_dates": {source: the date of its last fetch}); None for an empty
    reply (WoRMS answers 204 when nothing matches) or a 404."""

    def __init__(self, offline=False, refresh=False, path=CACHE, today=None):
        self.offline, self.refresh, self.path, self.new, self.asked = offline, refresh, Path(path), 0, set()
        self.c = json.loads(self.path.read_text(encoding="utf-8")) if self.path.exists() else {}
        self.today = today or time.strftime("%Y-%m-%d")

    def dates(self):
        return dict(self.c.get("_dates") or {})

    def get(self, url):
        if url in self.c and not (self.refresh and url not in self.asked):
            return self.c[url]
        if self.offline:
            sys.exit(f"--offline: not cached: {url}")
        base = WORMS if url.startswith(WORMS) else INAT
        v = inat.get(url, missing=True)  # paced per host, 429 / 5xx retried after a pause (Retry-After when given); 204 / 404: None
        self.c[url] = v
        self.c.setdefault("_dates", {})["worms" if base == WORMS else "inat"] = self.today
        self.asked.add(url)
        self.new += 1
        if self.new % 40 == 0:
            self.save()
        return v

    def save(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.c, sort_keys=True, separators=(",", ":")), encoding="utf-8")
        tmp.replace(self.path)


q = urllib.parse.quote


def epithet(name):
    w = (name or "").split()
    return w[1] if len(w) > 1 else ""


def norm(name):
    """One spelling for matching a species between WoRMS and iNaturalist: an epithet in -ii and its -i form are one
    (valenciennesii / valenciennesi, as tools/presence.py _norm), and so are its -us / -a / -um endings (pacificus /
    pacifica: the epithet agrees with the genus's gender, and the sources do not always follow a move)."""
    w = (name or "").split()
    if len(w) >= 2:
        e = w[1][:-1] if w[1].endswith("ii") else w[1]
        w[1] = re.sub(r"(us|um|a)$", "", e)
    return " ".join(w[:2])


def chunks(xs, n):
    return [xs[i:i + n] for i in range(0, len(xs), n)]


# ---------------------------------------------------------------- WoRMS

def worms_names(get, names, phylum):
    """{name: [records of the subject's phylum with that exact name]} in batches of BATCH_WORMS names."""
    out = {}
    for ch in chunks(sorted(set(names)), BATCH_WORMS):
        url = WORMS + "AphiaRecordsByNames?" + "&".join("scientificnames[]=" + q(n) for n in ch) + "&like=false&marine_only=false"
        r = get(url) or [[] for _ in ch]
        for n, recs in zip(ch, r):
            out[n] = [x for x in recs or [] if x.get("phylum") == phylum and x.get("scientificname") == n]
    return out


def best(recs, rank):
    """The record that stands for a name: its rank, accepted first, then the lowest AphiaID (stable)."""
    rs = [x for x in recs if x.get("rank") == rank] or recs
    return sorted(rs, key=lambda x: (x.get("status") != "accepted", x["AphiaID"]))[0] if rs else None


def paged(get, url):
    out, off = [], 1
    while True:
        rs = get(f"{url}{'&' if '?' in url else '?'}offset={off}") or []
        out += rs
        if len(rs) < 50:
            return out
        off += 50


def children(get, aid):
    """WoRMS children of a genus (species and subgenera, any status); an accepted subgenus is opened too."""
    out = []
    for x in paged(get, f"{WORMS}AphiaChildrenByAphiaID/{aid}?marine_only=false"):
        if x.get("rank") == "Subgenus" and x.get("status") == "accepted":
            out += children(get, x["AphiaID"])
        else:
            out.append(x)
    return out


def wrec(r, key=None):
    o = {"id": r["AphiaID"], "st": r.get("status") or ""}
    if r.get("valid_name") and r["valid_name"] != (key or r.get("scientificname")):
        o["now"] = r["valid_name"]
    if r.get("family"):
        o["fam"] = r["family"]
    o["mod"] = (r.get("modified") or "")[:10]
    return o


def wstate(r):
    """A name's WoRMS state in one string, for the watch list."""
    if not r:
        return None
    st = r.get("status") or ""
    return st if st == "accepted" else f"{st} -> {r.get('valid_name')}"


# ---------------------------------------------------------------- iNaturalist

def inat_bulk(get, root, rank):
    """Every taxon of a rank under an iNaturalist root, active or not, by ascending id. API v2 has no is_active=any, no
    order_by and no stable pages: the active taxa and the inactive ones are each read by id windows with a total check
    (tools/inat.py taxa_walk, PAGE_INAT a call), then merged."""
    rs = [t for active in (True, False) for t in inat.taxa_walk(get, f"taxon_id={root}&rank={rank}", INAT_FIELDS, active, PAGE_INAT)]
    return sorted(rs, key=lambda t: t["id"])


def inat_find(get, name, rank, guard):
    """iNaturalist taxa of a rank with exactly this name under the guard ancestor (active or not: v2 has no
    is_active=any, so the active ones, then the inactive ones, as two requests)."""
    rs = inat.taxa_search(get, f"q={q(name)}&rank={rank}", INAT_FIELDS, inactive=True)
    return [t for t in rs if t.get("name") == name and guard in (t.get("ancestor_ids") or [])]


def pick(ts):
    """The taxon that stands for a name on iNaturalist: the active one, else the inactive one with the lowest id."""
    return sorted(ts, key=lambda t: (not t.get("is_active"), t["id"]))[0] if ts else None


def inat_details(get, ids):
    out = {}
    for ch in chunks(sorted(set(ids)), BATCH_INAT):
        for t in (get(f"{INAT}taxa/{','.join(map(str, ch))}?per_page={BATCH_INAT}&fields={INAT_DETAIL_FIELDS}") or {}).get("results") or []:
            out[t["id"]] = t
    return out


def family_of(t):
    return next((a["name"] for a in t.get("ancestors") or [] if a.get("rank") == "family"), None)


# ---------------------------------------------------------------- build

def build(sub, inp, get, prev, dates):
    """The subject's section of taxonomy.json and the report, from its inputs, a `get(url)`, the previous section (its
    hand-kept parts: the `old` names, the watch list) and `dates()`, the date of each source's last fetch, read once
    the build has fetched (Codex review #570: a first run or a --refresh is dated with its own fetch). Pure but for
    `get`."""
    G, phylum = inp["genera"], sub["phylum"]
    prev = prev or {}
    old_names = set(prev.get("old") or {}) - set(G)
    watch = [dict(w) for w in prev.get("watch") or []]
    rep = {"notes": [], "cotw": [], "photos": []}

    # iNaturalist: the genera and species of the roots in bulk.
    ig, isp = {}, {}
    for root in sub["roots"]:
        for t in inat_bulk(get, root, "genus"):
            ig.setdefault(t["name"], []).append(t)
        for t in inat_bulk(get, root, "species"):
            isp.setdefault(t["name"], []).append(t)

    # WoRMS: the app genera, batched by name.
    W = worms_names(get, G, phylum)
    wg = {n: best(W.get(n) or [], "Genus") for n in G}
    # WoRMS's genus synonyms of the app genera are former genus names too, when still met somewhere: an inactive
    # iNaturalist taxon (a name iNaturalist swapped away since 2008), or the genus of a checklist or photo name. The
    # others (about 180 for the coral genera: nineteenth-century synonyms, misspellings) would only weigh on the file.
    met = {n for n, ts in ig.items() if any(not t.get("is_active") for t in ts)}
    met |= {x.split()[0] for x in [*inp["checklist"]["names"], *inp["photos"]]}
    syn = {}
    for n in sorted(G):
        if wg[n] and wg[n].get("status") == "accepted":
            for s in paged(get, f"{WORMS}AphiaSynonymsByAphiaID/{wg[n]['AphiaID']}"):
                if s.get("rank") == "Genus" and s.get("scientificname") not in G and s["scientificname"] in met:
                    syn.setdefault(s["scientificname"], s)
    # The listed former genera WoRMS did not give as synonyms, batched by name (the same batch on a rerun: a name found
    # as a synonym is never asked by name, whether or not the file already lists it).
    W.update(worms_names(get, sorted(old_names - set(syn)), phylum))
    old_names |= set(syn)
    wo = {n: syn.get(n) or best(W.get(n) or [], "Genus") for n in old_names}

    # Children: accepted species of each app genus; a species that crossed into or out of an app genus = a move.
    spp, moves = {}, {}
    for n in sorted(G):
        if not wg[n]:
            continue
        kids = children(get, wg[n]["AphiaID"])
        spp[n] = sorted({epithet(x["scientificname"]) for x in kids if x.get("rank") == "Species" and x.get("status") == "accepted"
                         and x["scientificname"].split()[0] == n})
        for x in kids:
            v = (x.get("valid_name") or "").split()
            if x.get("rank") == "Species" and x.get("status") != "accepted" and v and v[0] != n and v[0] in G:
                moves.setdefault(x["scientificname"], x)
    into = {}
    for n in sorted(old_names):
        if not wo.get(n):
            continue
        for x in children(get, wo[n]["AphiaID"]):
            v = x.get("valid_name") or ""
            if x.get("rank") == "Species" and v and v.split()[0] in G and v.split()[0] != x["scientificname"].split()[0]:
                moves.setdefault(x["scientificname"], x)
                into.setdefault(n, {}).setdefault(v.split()[0], set()).add(v)

    # iNaturalist: the names the roots did not hold, one by one under the guard.
    for n in sorted({*G, *old_names} - set(ig)):
        ig[n] = inat_find(get, n, "genus", sub["guard"])
    for n in sorted(G):
        t = pick(ig.get(n))
        if t and t.get("is_active") and not any(r in (t.get("ancestor_ids") or []) for r in sub["roots"]):
            for s in inat_bulk(get, t["id"], "species"):
                isp.setdefault(s["name"], []).append(s)
    det = inat_details(get, [pick(ig[n])["id"] for n in G if pick(ig.get(n))])
    by_id = {t["id"]: t for ts in [*ig.values(), *isp.values()] for t in ts}
    active_sp = {}
    for name, ts in isp.items():
        t = pick(ts)
        if t and t.get("is_active"):
            active_sp.setdefault(norm(name), []).append(name)

    def inat_sp(name):
        """(iNaturalist's active name for a species, or None)."""
        hits = active_sp.get(norm(name)) or []
        return (name if name in hits else sorted(hits)[0]) if hits else None

    gen = {}
    for n in sorted(G):
        o = {"role": G[n]["role"], "app": G[n]["app"]}
        flags = []
        if wg[n]:
            o["worms"] = {**wrec(wg[n], n), "spp": spp.get(n, [])}
            if wg[n].get("status") != "accepted" and wg[n].get("valid_name") != n:
                flags.append(f"WoRMS: {wg[n].get('status')} -> {wg[n].get('valid_name')}")
            if o["app"].get("fam") and wg[n].get("family") and o["app"]["fam"] != wg[n]["family"]:
                flags.append(f"family: the app says {o['app']['fam']}, WoRMS {wg[n]['family']}")
        else:
            flags.append("not in WoRMS")
        t = pick(ig.get(n))
        if t:
            i = {"id": t["id"]}
            if not t.get("is_active"):
                i["act"] = False
                flags.append("iNaturalist: inactive taxon")
            fam = family_of(det.get(t["id"]) or {})
            if fam:
                i["fam"] = fam
            if wg[n] and fam and wg[n].get("family") and fam != wg[n]["family"]:
                flags.append(f"family: WoRMS {wg[n]['family']}, iNaturalist {fam}")
            if t.get("is_active"):
                mine = {norm(s): s for s, ts in isp.items() if pick(ts) and pick(ts).get("is_active") and t["id"] in (pick(ts).get("ancestor_ids") or [])}
                wn = {norm(f"{n} {e}"): f"{n} {e}" for e in spp.get(n, [])}
                miss = sorted(epithet(wn[k]) for k in set(wn) - set(mine))
                extra = sorted(epithet(mine[k]) for k in set(mine) - set(wn))
                if miss:
                    i["miss"] = miss
                if extra:
                    i["extra"] = extra
            o["inat"] = i
        else:
            flags.append("not on iNaturalist")
        if flags:
            o["flags"] = flags
        gen[n] = o

    old = {}
    for n in sorted(old_names):
        o = {}
        if wo.get(n):
            w = wo[n]
            o["worms"] = {"id": w["AphiaID"], "st": w.get("status") or "", "now": w.get("valid_name") or n, "mod": (w.get("modified") or "")[:10]}
        t = pick(ig.get(n))
        if t:
            i = {"id": t["id"], "act": bool(t.get("is_active"))}
            if not t.get("is_active"):
                now = sorted({by_id[k]["name"] for k in t.get("current_synonymous_taxon_ids") or [] if k in by_id})
                if now:
                    i["now"] = now
            o["inat"] = i
        if n in into:
            o["into"] = {g: len(v) for g, v in sorted(into[n].items())}
        old[n] = o

    # Species rows: WoRMS moves across app genera, checklist names and served photo names WoRMS writes differently.
    rows = {}

    def row(name, now, aid, src, extra=None):
        r = rows.setdefault(name, {"now": now, "id": aid, "src": []})
        if src not in r["src"]:
            r["src"].append(src)
        r.update(extra or {})

    ck = inp["checklist"]
    CW = worms_names(get, [*ck["names"], *[m for acc in ck["names"].values() for m in acc], *inp["photos"]], phylum)
    # A WoRMS move pays when its old name is still met: iNaturalist has (or had) a taxon of that name (the checklist's
    # and the served photos' names get their rows below); the hundreds of older combinations stay out (Lamarck's Astrea
    # alone held half the stony corals).
    for name, x in sorted(moves.items()):
        if name in isp:
            row(name, x["valid_name"], x.get("valid_AphiaID"), "worms")
    for name, acc in sorted(ck["names"].items()):
        r = best(CW.get(name) or [], "Species")
        now = r.get("valid_name") if r else None
        mapped = acc or [name]
        if name in ck["decided"]:  # mapped by a decision recorded in the checklist, not by WoRMS
            mr = best(CW.get(mapped[0]) or [], "Species")
            row(name, mapped[0], mr.get("AphiaID") if mr else None, "cotw", {"by": "checklist"})
            continue
        if now and now != name:
            row(name, now, r.get("valid_AphiaID"), "cotw")
        if now and now not in mapped:
            rep["cotw"].append(f"{name}: WoRMS {now}, the checklist {', '.join(mapped)}")
        for m in mapped:  # every name the checklist gives must still be accepted in WoRMS
            mr = best(CW.get(m) or [], "Species")
            if not mr and not (m == name and now):
                rep["cotw"].append(f"{name}: no exact WoRMS record for {m}")
            elif mr and mr.get("valid_name") != m and m != name:
                rep["cotw"].append(f"{name}: the checklist gives {m}, WoRMS now {mr.get('valid_name')}")
    for name in inp["photos"]:
        r = best(CW.get(name) or [], "Species")
        g = name.split()[0]
        same = [e for e in spp.get(g, []) if norm(f"{g} {e}") == norm(name)]
        if not r and len(same) == 1:  # iNaturalist's spelling of a species WoRMS spells otherwise (valenciennesi)
            row(name, f"{g} {same[0]}", None, "photo")
        elif not r:
            rep["photos"].append(f"{name}: not in WoRMS")
        elif r.get("valid_name") and r["valid_name"] != name:
            row(name, r["valid_name"], r.get("valid_AphiaID"), "photo")
    for name, r in rows.items():
        r["src"].sort()
        i = inat_sp(r["now"]) if r["now"] else None
        if i is None:
            r["inat"] = False
        elif i != r["now"]:
            r["iname"] = i
    rows = {k: rows[k] for k in sorted(rows)}

    # The watch list: what each source says now about its names.
    wn = worms_names(get, [n for w in watch for n in w.get("names") or []], phylum)
    for w in watch:
        seen = {"worms": {}, "inat": {}}
        for n in w.get("names") or []:
            seen["worms"][n] = wstate(best(wn.get(n) or [], "Species" if " " in n else "Genus"))
            alt = inat_sp(n) if " " in n else None  # its iNaturalist spelling, when it differs
            t = pick(isp.get(n) if " " in n else ig.get(n))
            if t is None and " " in n and not alt:
                t = pick(inat_find(get, n, "species", sub["guard"]))
            if alt and not (t and t.get("is_active")):
                seen["inat"][n] = "active" if alt == n else f"active as {alt}"
            elif t is None:
                seen["inat"][n] = None
            elif t.get("is_active"):
                seen["inat"][n] = "active"
            else:
                now = sorted({by_id[k]["name"] for k in t.get("current_synonymous_taxon_ids") or [] if k in by_id})
                seen["inat"][n] = "inactive" + (f" -> {', '.join(now)}" if now else "")
        seen["spp"] = {g: {"worms": len((gen.get(g) or {}).get("worms", {}).get("spp", [])),
                           "inat_miss": (gen.get(g) or {}).get("inat", {}).get("miss", []),
                           "inat_extra": (gen.get(g) or {}).get("inat", {}).get("extra", [])} for g in w.get("genera") or []}
        w["seen"] = seen

    dt = dates()
    out = {"refreshed": {"worms": dt.get("worms"), "inat": dt.get("inat"), "checklist": ck.get("date")},
           "gen": gen, "old": old, "spp": rows, "watch": watch, "log": list(prev.get("log") or [])}
    return out, rep


# ---------------------------------------------------------------- build, a subject whose unit is the species

def worms_ids(get, ids):
    """{AphiaID: its record} in batches of BATCH_WORMS ids (a record WoRMS no longer has is left out)."""
    out = {}
    for ch in chunks(sorted(set(ids)), BATCH_WORMS):
        for r in get(WORMS + "AphiaRecordsByAphiaIDs?" + "&".join(f"aphiaids[]={i}" for i in ch)) or []:
            if r and r.get("AphiaID"):
                out[r["AphiaID"]] = r
    return out


def edits(a, b):
    """The Levenshtein distance between two words."""
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return row[-1]


def kind(name, now):
    """How a name differs from the one a source accepts: None (the same), "spelling" (the same genus, an epithet that
    is another spelling or ending of it: rafflesi / rafflesii, nigricaudus / nigricauda), "genus" (another genus, the
    same epithet but for its ending: Chromis retrofasciata / Pycnochromis retrofasciatus), "species" (another epithet:
    the name is a synonym of another species, Siganus margaritiferus / Siganus fuscescens)."""
    if not name or not now or name == now:
        return None
    a, b = name.split()[:2], now.split()[:2]
    if len(a) < 2 or len(b) < 2:
        return "species"
    same = norm(name).split()[1] == norm(now).split()[1] or edits(a[1], b[1]) <= 2
    return ("spelling" if a[0] == b[0] else "genus") if same else "species"


def build_species(sub, inp, get, prev, dates):
    """The section of a subject whose unit is the species (its file names each species' WoRMS AphiaID and iNaturalist
    taxon: tools/build_fish.py), and the report. Pure but for `get`.
    - species: {name: {app, worms: {id, st, now?, acc?, exact?}, inat: {id, name?, act?, now?}, flags?}} for every
      species of the file (in the game or out): `worms` is the record of the name as written (exact match), else, when
      WoRMS has no record of that spelling (the file's build matched it fuzzily), of the AphiaID the file gives it
      (exact: false); acc = the accepted AphiaID when it differs from id; `inat` the taxon the file gives it, with
      iNaturalist's name when it differs from the species' name, and the taxa it now points to when inactive.
    - gen: {genus: {role, app, worms: {id, st, now?, fam, mod}, inat: {id, fam?, act?}, flags?}} for every genus of the
      file (its name as the file writes it); the iNaturalist genus is the one above its species' taxa, else found by
      name under the guard.
    - spp: a species row ({now, id, src, iname?, inat?}) for every name met that WoRMS writes otherwise and that
      resolves to a species of the file: its own names (src app), the photo names (src photo: a name WoRMS does not
      know at all is iNaturalist's name of the photo's species, its row points to that species' WoRMS name) and the
      checklist's names (src checklist); iname = iNaturalist's name of the species `now` names, when it differs;
      inat: false when iNaturalist has no active taxon for it. Other WoRMS synonyms stay in the file's own ref (syn).
    - old: the genera of those names that WoRMS no longer accepts as a genus (plus the hand-listed ones)."""
    G, S, phylum, ck = inp["genera"], inp["species"], sub["phylum"], inp["checklist"]
    prev = prev or {}
    rep = {"worms": [], "inat": [], "stale": [], "photos": [], "family": []}

    # WoRMS: every name met, by name (exact), and the AphiaIDs the file gives, by id.
    W = worms_names(get, sorted({*S, *G, *(s["app"]["now"] for s in S.values() if s["app"].get("now")), *inp["photos"],
                                 *ck["names"]}), phylum)
    R = worms_ids(get, [s["app"]["ref"] for s in S.values() if s["app"].get("ref")])

    # iNaturalist: the taxa the file gives its species, 30 a call; for an inactive one, the taxa it now points to.
    det = inat_details(get, [s["app"]["inat"] for s in S.values() if s["app"].get("inat")])
    det.update(inat_details(get, [k for t in list(det.values()) if not t.get("is_active")
                                  for k in t.get("current_synonymous_taxon_ids") or [] if k not in det]))
    anc = [t.get("ancestor_ids") or [] for t in det.values() if t.get("rank") == "species"]
    common = set.intersection(*map(set, anc)) if anc else set()
    guard = next((a for a in reversed(anc[0]) if a in common), None) if anc else None

    def inat_now(tid):
        """iNaturalist's active name for the species of a taxon id (an inactive taxon: the one it now points to)."""
        t = det.get(tid) or {}
        if t.get("is_active"):
            return t.get("name")
        cur = [det[k]["name"] for k in t.get("current_synonymous_taxon_ids") or [] if k in det]
        return cur[0] if len(cur) == 1 else None

    species, acc_of, sp_of_acc = {}, {}, {}
    for n in sorted(S):
        a = S[n]["app"]
        o = {"app": {k: a[k] for k in ("id",) if k in a}}
        flags = []
        r = best(W.get(n) or [], "Species")
        exact = bool(r)
        r = r or R.get(a.get("ref"))
        if r:
            acc = r.get("valid_name") or r["scientificname"]
            aid = r.get("valid_AphiaID") or r["AphiaID"]
            w = {"id": r["AphiaID"], "st": r.get("status") or ""}
            if acc != n:
                w["now"] = acc
            if aid != r["AphiaID"]:
                w["acc"] = aid
            if not exact:
                w["exact"] = False
            o["worms"] = w
            acc_of[n] = (acc, aid)
            sp_of_acc.setdefault(acc, []).append(n)
            k = kind(n, acc)
            if not exact:
                flags.append(f"WoRMS: no record of this spelling; the file's AphiaID {r['AphiaID']} is {acc}")
            elif k:
                flags.append(f"WoRMS: {r.get('status')} -> {acc} ({k})")
            if (a.get("now") or n) != acc or (a.get("ref") and a["ref"] != aid):
                flags.append(f"stale: the file has {a.get('now') or n} ({a.get('ref')}), WoRMS now {acc} ({aid})")
        else:
            flags.append("not in WoRMS")
        t = det.get(a.get("inat"))
        if t:
            i = {"id": t["id"]}
            if t.get("name") != n:
                i["name"] = t["name"]
            if not t.get("is_active"):
                i["act"] = False
                i["now"] = sorted(det[k]["name"] for k in t.get("current_synonymous_taxon_ids") or [] if k in det)
                flags.append("iNaturalist: inactive taxon" + (f" -> {', '.join(i['now'])}" if i["now"] else ""))
            o["inat"] = i
            inow = inat_now(t["id"])
            if inow and n in acc_of and kind(inow, acc_of[n][0]):
                flags.append(f"iNaturalist: {inow} ({kind(inow, acc_of[n][0])} of WoRMS {acc_of[n][0]})")
        else:
            flags.append("no iNaturalist taxon in the file" if not a.get("inat") else "iNaturalist: no such taxon")
        if flags:
            o["flags"] = flags
        species[n] = o

    # Genera: WoRMS by name; iNaturalist's genus above the species' taxa of that genus name, else found by name.
    ig = {}
    for t in det.values():
        for x in t.get("ancestors") or []:
            if x.get("rank") == "genus":
                ig.setdefault(x["name"], x)
    for n in sorted(set(G) - set(ig)):
        t = pick(inat_find(get, n, "genus", guard)) if guard else None
        if t:
            ig[n] = t
    gdet = inat_details(get, [ig[n]["id"] for n in G if n in ig])
    gen = {}
    for n in sorted(G):
        o = {"role": G[n]["role"], "app": G[n]["app"]}
        flags = []
        r = best(W.get(n) or [], "Genus")
        fams = G[n].get("fams")
        if fams is None:
            fams = G[n]["app"].get("fam")
            fams = fams if isinstance(fams, list) else [fams] if fams else []
        if r:
            o["worms"] = wrec(r, n)
            if r.get("status") != "accepted" and r.get("valid_name") != n:
                flags.append(f"WoRMS: {r.get('status')} -> {r.get('valid_name')}")
            if fams and r.get("family") and r["family"] not in fams:
                flags.append(f"family: the app says {' / '.join(fams)}, WoRMS {r['family']}")
        else:
            flags.append("not in WoRMS")
        t = ig.get(n)
        if t:
            i = {"id": t["id"]}
            if t.get("is_active") is False:
                i["act"] = False
                flags.append("iNaturalist: inactive taxon")
            fam = family_of(gdet.get(t["id"]) or {})
            if fam:
                i["fam"] = fam
            if r and fam and r.get("family") and fam != r["family"]:
                flags.append(f"family: WoRMS {r['family']}, iNaturalist {fam}")
            o["inat"] = i
        else:
            flags.append("not on iNaturalist")
        if flags:
            o["flags"] = flags
        gen[n] = o

    # Species rows: the names met that WoRMS writes otherwise, when they resolve to a species of the file.
    rows = {}

    def row(name, now, aid, src):
        r = rows.setdefault(name, {"now": now, "id": aid, "src": []})
        if src not in r["src"]:
            r["src"].append(src)

    for n, (acc, aid) in acc_of.items():
        if acc != n:
            row(n, acc, aid, "app")
    for name, units in inp["photos"].items():
        r = best(W.get(name) or [], "Species")
        # a photo's unit and a species record meet at the species' Key: fish.json and the photo files are respelt apart
        keys = {key_of(u) for u in units}
        mine = sorted({acc_of[x][0] for x in S if key_of(S[x]["app"].get("id")) in keys and x in acc_of})
        if r:
            v = r.get("valid_name") or name
            if v != name and v in sp_of_acc:
                row(name, v, r.get("valid_AphiaID"), "photo")
            elif v not in mine and mine:
                rep["photos"].append(f"{name}: WoRMS {v}, a photo of {', '.join(mine)}")
        elif len(mine) == 1:  # iNaturalist's name of a species WoRMS writes otherwise (Concholabrus fasciatus)
            row(name, mine[0], None, "photo")
        else:
            rep["photos"].append(f"{name}: not in WoRMS")
    for name in ck["names"]:
        r = best(W.get(name) or [], "Species")
        v = r.get("valid_name") if r else None
        if v and v != name and v in sp_of_acc:
            row(name, v, r.get("valid_AphiaID"), "checklist")
    by_acc = {}  # the iNaturalist taxon of each WoRMS name: that of the species written so first
    for n, (acc, _) in sorted(acc_of.items(), key=lambda x: (x[0] != x[1][0], x[0])):
        by_acc.setdefault(acc, S[n]["app"].get("inat"))
    for name, r in rows.items():
        r["src"].sort()
        i = inat_now(by_acc.get(r["now"]))
        if i is None:
            r["inat"] = False
        elif i != r["now"]:
            r["iname"] = i
    rows = {k: rows[k] for k in sorted(rows)}

    # Former genera: the genera of the rows' names WoRMS no longer accepts as a genus (and the hand-listed ones).
    cand = (set(prev.get("old") or {}) | {k.split()[0] for k in rows}) - set(G)
    WO = worms_names(get, sorted(cand), phylum)
    old = {}
    for n in sorted(cand):
        r = best(WO.get(n) or [], "Genus")
        if not (n in (prev.get("old") or {}) or (r and r.get("status") != "accepted")):
            continue
        o = {}
        if r:
            o["worms"] = {"id": r["AphiaID"], "st": r.get("status") or "", "now": r.get("valid_name") or n, "mod": (r.get("modified") or "")[:10]}
        t = pick(inat_find(get, n, "genus", guard)) if guard else None
        if t:
            i = {"id": t["id"], "act": bool(t.get("is_active"))}
            if not t.get("is_active"):
                now = sorted(x["name"] for x in inat_details(get, t.get("current_synonymous_taxon_ids") or []).values())
                if now:
                    i["now"] = now
            o["inat"] = i
        old[n] = o

    dt = dates()
    out = {"refreshed": {"worms": dt.get("worms"), "inat": dt.get("inat"), "checklist": ck.get("date")},
           "gen": gen, "species": species, "old": old, "spp": rows, "watch": [dict(w) for w in prev.get("watch") or []],
           "log": list(prev.get("log") or [])}
    rep["game"] = sorted(n for n in S if S[n].get("game"))
    return out, rep


# ---------------------------------------------------------------- the lineage: every genus up to its subject's root

def genera_of_file(rel):
    """The genera of a subject whose file lists them (fish.json, seaslug.json: `genera` [{name}]), in the file's order."""
    def read():
        F = json.loads((ROOT / rel).read_text(encoding="utf-8"))
        return [g["name"] for g in F.get("genera") or []]
    return read


def ids_of_section(subject):
    """The genera's WoRMS AphiaIDs this file's own section holds (gen.<genus>.worms.id, the last refresh's): {genus: (id,
    accepted)}, accepted when that refresh found the name accepted."""
    return lambda o: {n: ((g.get("worms") or {}).get("id"), (g.get("worms") or {}).get("st") == "accepted")
                      for n, g in ((o.get(subject) or {}).get("gen") or {}).items()}


def ids_of_file(rel):
    """The genera's WoRMS AphiaIDs a subject's file holds (`genera` [{name, ref}], seaslug.json: tools/seaslug_worms.py):
    {genus: (id, accepted)}, accepted when the id is the parent of a species in the file's `ref` (WoRMS's classification
    of an accepted species runs through accepted taxa only)."""
    def read(o):
        F = json.loads((ROOT / rel).read_text(encoding="utf-8"))
        R = F.get("ref") or {}
        up = {str(r.get("parent")) for r in R.values() if str(r.get("rank")).lower() == "species"}
        return {g["name"]: (g.get("ref"), str(g.get("ref")) in up) for g in F.get("genera") or []}
    return read


def accepted(get, aid):
    """WoRMS's accepted taxon for an AphiaID (its record's valid_AphiaID and valid_name), (aid, None) when it is
    accepted, has no other valid taxon, or WoRMS has no record."""
    r = get(f"{WORMS}AphiaRecordByAphiaID/{aid}") or {}
    v = r.get("valid_AphiaID")
    if r.get("status") != "accepted" and v and v != aid:
        return v, r.get("valid_name")
    return aid, None


# The subjects of the lineage (every core.js subject: the sea slugs have no section of their own above): where their
# genera come from, where their genera's WoRMS AphiaIDs already are (a genus without one is looked up by name), and the
# phylum that tells their WoRMS records from homonyms. Nothing below names a subject.
LINEAGE = {
    "coral": {"genera": lambda: list(coral_inputs()["genera"]), "ids": ids_of_section("coral"), "src": "data.json",
              "phylum": "Cnidaria"},
    "fish": {"genera": genera_of_file("fish.json"), "ids": ids_of_section("fish"), "src": "fish.json", "phylum": "Chordata"},
    "seaslug": {"genera": genera_of_file("seaslug.json"), "ids": ids_of_file("seaslug.json"), "src": "seaslug.json",
                "phylum": "Mollusca"},
}
LINEAGE_PACE = 1.0  # seconds before each request the cache does not hold: about one a second (rule C7's pace, for WoRMS too)


def paced(net):
    """net.get, waiting LINEAGE_PACE before a request the cache does not hold (a cached reply is read at once)."""
    def get(url):
        if net.refresh or url not in net.c:
            time.sleep(LINEAGE_PACE)
        return net.get(url)
    return get


def classification(get, aid):
    """WoRMS's classification of a taxon, broadest first: [{id, name, rank}], every rank WoRMS gives, down to the taxon."""
    out, x = [], get(f"{WORMS}AphiaClassificationByAphiaID/{aid}")
    while x:
        out.append({"id": x["AphiaID"], "name": x["scientificname"], "rank": x.get("rank") or ""})
        x = x.get("child")
    return out


def build_lineage(spec, get, o):
    """A subject's lineage: each genus's WoRMS AphiaID (the one the repository already holds, `spec` ids, read from the
    file `o`; else WoRMS by name) and its classification, every rank WoRMS gives, kept from the subject's root, the lowest
    common ancestor of all its genera, down. An id not known to be accepted is checked against its WoRMS record first: a
    synonym takes its accepted genus (`id`), the subject's own name kept as the key and the accepted one as `now`, so a
    synonym and its genus share one node; a classification that ends at another taxon does the same. Returns ({src,
    refreshed, root, nodes {AphiaID: {name, rank, up}}, gen {genus: {id, src, now?}}}, problems [str]). A genus WoRMS
    does not know gets {id: null, src: null} and a problem: no rank is added by hand, and no other source is mixed into
    the tree."""
    names = spec["genera"]()
    known = spec["ids"](o)
    asked = [n for n in names if not (known.get(n) or (None,))[0]]
    recs = worms_names(get, asked, spec["phylum"]) if asked else {}
    gen, paths, problems = {}, {}, []
    for n in sorted(names):
        aid, ok = known.get(n) or (None, False)
        if not aid:
            r = best(recs.get(n) or [], "Genus") or {}
            aid, ok = r.get("AphiaID"), r.get("status") == "accepted"
        if not aid:
            gen[n] = {"id": None, "src": None}
            problems.append(f"{n}: no WoRMS record of this genus in {spec['phylum']}")
            continue
        if not ok:
            aid, _ = accepted(get, aid)
        chain = classification(get, aid)
        if not chain or str(chain[-1]["rank"]).lower() != "genus":
            gen[n] = {"id": None, "src": None}
            problems.append(f"{n}: WoRMS gives no classification down to a genus for {aid}")
            continue
        row = {"id": chain[-1]["id"], "src": "worms"}
        if chain[-1]["name"] != n:
            row["now"] = chain[-1]["name"]
        gen[n], paths[n] = row, chain
    P = list(paths.values())
    top = 0  # the root: the deepest taxon every genus's classification shares
    while P and all(len(p) > top + 1 and p[top + 1]["id"] == P[0][top + 1]["id"] for p in P):
        top += 1
    nodes, kids = {}, {}
    for p in P:
        for i in range(top, len(p)):
            t = p[i]
            nodes.setdefault(t["id"], {"name": t["name"], "rank": t["rank"], **({"up": p[i - 1]["id"]} if i > top else {})})
            if i > top:
                kids.setdefault(p[i - 1]["id"], set()).add(t["id"])
    root = P[0][top]["id"] if P else None
    order = []  # depth first from the root, siblings by name: a parent before its children, one stable order

    def walk(i):
        order.append(i)
        for c in sorted(kids.get(i) or (), key=lambda c: (nodes[c]["name"], c)):
            walk(c)
    if root is not None:
        walk(root)
    sec = {"src": "WoRMS", "refreshed": None, "root": root, "nodes": {str(i): nodes[i] for i in order}, "gen": gen}
    return sec, problems


def lineage_problems(sec, names):
    """What is wrong in a subject's lineage against its genera now: a genus missing or extra, one with no path to the root
    (a parent not in the nodes, a cycle), a node no genus reaches, a root that is not the lowest common ancestor."""
    errs, N, G = [], sec.get("nodes") or {}, sec.get("gen") or {}
    root = str(sec.get("root"))
    if root not in N or "up" in N[root]:
        return [f"root {sec.get('root')} is not a node without a parent"]
    for n in sorted(set(names) - set(G)):
        errs.append(f"{n} has no lineage (run python3 tools/taxonomy.py --lineage)")
    for n in sorted(set(G) - set(names)):
        errs.append(f"{n} has a lineage, no longer a genus of the subject")
    reached, below = set(), set()
    for n in sorted(set(G) & set(names)):
        x, seen = G[n].get("id"), []
        if x is None or str(x) not in N:
            errs.append(f"{n}: no node {x} (source {G[n].get('src')})")
            continue
        if str(N[str(x)].get("rank")).lower() != "genus":
            errs.append(f"{n}: its node {x} is a {N[str(x)].get('rank')}, not a genus")
        while str(x) in N and str(x) != root and str(x) not in seen:
            seen.append(str(x))
            x = N[str(x)].get("up")
        if str(x) != root:
            errs.append(f"{n}: no path to the root {root} (stops at {x})")
            continue
        reached.update(seen + [root])
        if len(seen):
            below.add(seen[-1])
    for i in N:
        if i not in reached:
            errs.append(f"node {i} {N[i].get('name')}: no genus under it")
    if len(set(G) & set(names)) > 1 and len(below) < 2:
        errs.append(f"root {root} is not the lowest common ancestor: every genus is under {sorted(below)}")
    return errs


def depth(N, i):
    """How many parents a node of a lineage has up to its root."""
    d, seen = 0, set()
    while "up" in N[i] and i not in seen:
        seen.add(i)
        i, d = str(N[i]["up"]), d + 1
    return d


def check_lineage(o):
    errs, L = [], o.get("lineage") or {}
    for s, spec in LINEAGE.items():
        if s not in L:
            errs.append(f"lineage: no section {s} (run python3 tools/taxonomy.py --lineage)")
            continue
        errs += [f"lineage {s}: {e}" for e in lineage_problems(L[s], spec["genera"]())]
    errs += [f"lineage: {s} is not a subject" for s in L if s not in LINEAGE]
    return errs


# ---------------------------------------------------------------- the census: species per genus, species moved since 2000

# Pierre, 2026-12-07 14:05 Manila (REE-398, answering #1819): "recent" is since 2000, the year of Corals of the World;
# "few species" is 5 or fewer worldwide. The first bound dates a move; both mark a genus in the report.
CENSUS_SINCE = 2000
CENSUS_FEW = 5
YEAR = re.compile(r"(?<!\d)(1[5-9]\d\d|20\d\d)(?!\d)")
# A source that lists names is not the paper that moved one: WoRMS often cites a catalogue as the "basis of record".
CATALOGUE = re.compile(r"catalog|checklist|check-list|check list|list of|nomenclator|classification and|fishbase|database|"
                       r"register|species of the world|annotated|inventory|compendium|world list|guide|atlas|handbook|"
                       r"algaebase|electronic publication|corals of the world|eponym|identification:|systematic index|sea slugs|"
                       r"new records?\b|first records?\b|records? of\b|occurrences?\b|distribution|range extension", re.I)
# What a paper that moved species is called. WoRMS's "basis of record" is also a field guide, a first record, a diet study:
# a title with none of these words is not taken for the move (the first run, 2026-12-14, dated 362 sea-slug moves by
# guides and regional lists). The title is the only text WoRMS gives; a hit is reported to be read, never trusted.
REVISION = re.compile(r"revision|revised|phylogen|molecular|systematic|taxonom|monophyl|new genus|new genera|reclassif|"
                      r"resurrect|redescri|rearrang|integrative|multidisciplinary|cryptic|species complex|generic|"
                      r"genus|genera|delimit|barcod|evolution|reappraisal|synonym", re.I)
HOW = ("combination", "revision", "described", "genus", "study")  # a move's date: WoRMS's "new combination reference", the
# revision WoRMS cites as the record's basis, or a lower bound (the move is that year or later): the year the species was
# described in another genus, or the year its genus was established; study, a move a person verified (`known`)


def authority_year(a):
    """The year in a WoRMS authority ("(Quoy & Gaimard, 1833)" -> 1833), the last one in the string; None without one."""
    ys = YEAR.findall(a or "")
    return int(ys[-1]) if ys else None


def recombined(a):
    """An authority in parentheses: the species was described in another genus (zoological convention)."""
    return (a or "").strip().startswith("(")


def no_subgenus(name):
    """A name without its parenthesized subgenus ("Fungia (Pleuractis) seychellensis" -> "Fungia seychellensis")."""
    return " ".join(re.sub(r"\([^)]*\)", " ", name or "").split())


def genus_of(name):
    """The first word of a name, None for an unknown one (a move whose original name WoRMS does not give has `was` None)."""
    w = (name or "").split()
    return w[0] if w else None


def source_year(s):
    """The year of a WoRMS source: the first year of its reference, which opens with the authors and their year."""
    ys = YEAR.findall(s.get("reference") or "")
    return int(ys[0]) if ys else None


def date_move(srcs, y0, yg=None):
    """When a species was moved to its accepted genus, from the WoRMS sources of its accepted record, the year `y0` it
    was described and the year `yg` the genus was (the authority of the genus): (year, how, source) or None. In order
    (docs/reviews/2026-12-05-genus-intake-check.md section 2):
    combination, a source WoRMS marks "new combination reference" (the latest); revision, the source WoRMS marks "basis
    of record", when it is later than the description and is not a catalogue (rule: never the earliest source after the
    description: Heliofungia fralinae would be dated 1989); then the certain lower bound, the later of `y0` (described
    in another genus: the authority in parentheses) and `yg` (a species cannot move into a genus before it exists:
    Lobactis, 2011): described or genus. A source older than that bound is not the move."""
    by = lambda s: (source_year(s) or 0)
    lb = max(y0 or 0, yg or 0) or None
    new = [s for s in srcs if s.get("use") == "new combination reference" and source_year(s)]
    rev = [s for s in srcs if s.get("use") == "basis of record" and source_year(s) and (y0 is None or source_year(s) > y0)
           and REVISION.search(s.get("reference") or "") and not CATALOGUE.search(s.get("reference") or "")]
    for L, how in ((new, "combination"), (rev, "revision")):
        if L:
            s = max(L, key=by)
            if not lb or source_year(s) >= lb:
                return source_year(s), how, s
    if lb:
        return lb, "genus" if yg and yg >= (y0 or 0) else "described", None
    return None


def source_ref(s):
    """The source of a move as the file keeps it: {t: its reference, u: its DOI or WoRMS page}."""
    ref = " ".join((s.get("reference") or "").split())
    u = f"https://doi.org/{s['doi']}" if s.get("doi") else s.get("url") or ""
    return {"t": ref[:220], **({"u": u} if u else {})}


MOVE_RANK = lambda m: (m["how"] == "study", m["how"] in ("combination", "revision", "study"), m["y"])  # the best date of a move


def move_key(m):
    """What makes two lines one move: its two names without their subgenus ("Acropora (Acropora) togianensis" and
    "Acropora togianensis" are one former combination)."""
    return (no_subgenus(m.get("was")) or None, no_subgenus(m["now"]))


def sort_moves(moves):
    return sorted(moves, key=lambda m: (-m["y"], m["was"] or "", m["now"]))


def screen_moves(cands, name):
    """The one filter every candidate move goes through, dated or not, before it is dated: a candidate is
    {was, now, aid, y0, yg, phyla: (the species', its other name's)}. Dropped, in this order:
    - the same genus (a basionym or a name in a subgenus or a spelling of this genus is no move);
    - another phylum (an old name of the genus that is now an alga or a snail, Millepora, Astrea: not a move of this
      subject); a phylum WoRMS does not give is no evidence;
    - a move already seen: two names are one move when they are the same without their subgenus ("Acropora (Acropora)
      togianensis" and "Acropora togianensis"), the spelling without a subgenus kept.
    Returns the candidates left, each with its identity `key` (move_key's: (was or None, now))."""
    seen = {}
    for c in cands:
        if genus_of(no_subgenus(c["was"])) == genus_of(no_subgenus(c["now"])):
            continue
        a, b = c["phyla"]
        if a and b and a != b:
            continue
        k = (no_subgenus(c["was"]) or None, no_subgenus(c["now"]))
        if k not in seen or ("(" in (seen[k]["was"] or "") and "(" not in (c["was"] or "")):
            seen[k] = {**c, "key": k}
    return list(seen.values())


def census_genus(get, gid, name, undated=None):
    # `undated`: a list that gets the identity of each undated move, move_key's (was or None, now); build_census matches a
    # move another genus dated to these, so that it takes one off `und` only for the species it is (no format change)
    """One genus of the census: {id, n: accepted extant species, x?: accepted extinct species, moves: [{was, now, y, how,
    src?}], und?: moved species with no date}, from WoRMS (`gid`, the accepted genus's AphiaID; `name` its name).
    - n counts the accepted species-rank children, subgenera opened (`children`).
    - A move IN: an accepted species with its authority in parentheses (described in another genus), `was` the name of its
      basionym (originalNameUsageID).
    - A move OUT: a child that WoRMS marks "superseded combination", now written in another genus with the same
      epithet (its `valid_name`).
    One order for both, dated or not: candidates (the two lists above), screen_moves (same genus, phylum, one line per
    move), then each is dated by date_move from the sources of its accepted record. A move is kept when dated since
    CENSUS_SINCE; one with no date is only counted (`und`). Extinct species are left out of the moves."""
    kids = children(get, gid)
    sp = [x for x in kids if x.get("rank") == "Species" and x["scientificname"].split()[0] == name]
    live = [x for x in sp if x.get("status") == "accepted"]
    out = {"id": gid, "n": sum(1 for x in live if x.get("isExtinct") != 1)}
    dead = len(live) - out["n"]
    if dead:
        out["x"] = dead
    undated = [] if undated is None else undated
    yg = authority_year((get(f"{WORMS}AphiaRecordByAphiaID/{gid}") or {}).get("authority"))
    rec = lambda aid: (get(f"{WORMS}AphiaRecordByAphiaID/{aid}") if aid is not None else None) or {}

    cands = []
    for x in live:
        if x.get("isExtinct") == 1 or not recombined(x.get("authority")):
            continue
        o = x.get("originalNameUsageID")
        wr = rec(o if o != x["AphiaID"] else None)
        cands.append({"was": wr.get("scientificname"), "now": x["scientificname"], "aid": x["AphiaID"],
                      "y0": authority_year(x.get("authority")), "yg": yg, "phyla": (x.get("phylum"), wr.get("phylum"))})
    for x in sp:
        v = (x.get("valid_name") or "").split()
        if x.get("status") != "superseded combination" or len(v) < 2 or v[0] == name or x.get("isExtinct") == 1:
            continue
        if epithet(norm(no_subgenus(x["scientificname"]))) != epithet(norm(no_subgenus(x["valid_name"]))):
            continue  # another epithet: a synonym of another species, not a move
        # the genus it moved into, the parent of the accepted record, in or out of the app: a species cannot move into a
        # genus before it exists, so its year bounds the date even when a source gives an older one
        vr = rec(x["valid_AphiaID"])
        gr = rec(vr.get("parentNameUsageID"))
        cands.append({"was": x["scientificname"], "now": x["valid_name"], "aid": x["valid_AphiaID"],
                      "y0": authority_year(x.get("valid_authority") or x.get("authority")),
                      "yg": authority_year(gr.get("authority")), "phyla": (x.get("phylum"), vr.get("phylum"))})

    moves, und = [], 0
    for c in screen_moves(cands, name):  # the only place a move is dated or counted undated
        d = date_move(get(f"{WORMS}AphiaSourcesByAphiaID/{c['aid']}") or [], c["y0"], c["yg"])
        if d and d[1] in ("described", "genus") and d[0] < CENSUS_SINCE:
            d = None  # only "moved after it was described, in 1850": the date is not known, and may be since 2000
        if d is None:
            und += 1  # `und`: this and the next line are all that counts undated moves
            undated.append(c["key"])
        elif d[0] >= CENSUS_SINCE:
            m = {"was": c["was"], "now": c["now"], "y": d[0], "how": d[1]}
            if d[2]:
                m["src"] = source_ref(d[2])
            moves.append(m)
    out["moves"] = sort_moves(moves)
    if und:
        out["und"] = und
    return out


def build_census(spec, lin, get, prev=None):
    """A subject's census: each genus of the lineage `lin` (its accepted genus node, `gen.<genus>.id`) with census_genus.
    {src, refreshed, since, few, gen: {genus: census_genus}}; a genus the lineage could not place (id null) is left out.
    `known` is hand-kept, read from `prev` and never rewritten: moves a person verified in a source (how "study") that
    WoRMS gives no date for (Lobactis and Danafungia, raised in 2011: WoRMS has no source of that year on their species).
    Each is added to the genus it leaves and the one it enters, replacing WoRMS's own line for the same name, and takes
    one from that genus's `und` when it has any. Pure but for `get`."""
    G, now, und_of = lin.get("gen") or {}, {}, {}
    known = [dict(k) for k in (prev or {}).get("known") or []]
    for n in spec["genera"]():
        g = G.get(n) or {}
        if g.get("id"):
            und_of[n] = []
            now[n] = census_genus(get, g["id"], g.get("now") or n, und_of[n])
    # One move, one date, in both genera: the one that is not a lower bound (a combination, a revision, a person's
    # study), else the later bound; a genus that lacked it gets it, and loses that move from its `und` only if that very
    # species was counted there.
    best_of = {}
    for m in [*(m for c in now.values() for m in c["moves"]), *known]:
        k = move_key(m)
        if k not in best_of or MOVE_RANK(m) > MOVE_RANK(best_of[k]):
            best_of[k] = m
    for n, c in now.items():
        mine = {move_key(m): m for m in c["moves"]}
        for k, m in best_of.items():
            if n in {genus_of(m.get("was")), genus_of(m["now"])} and mine.get(k) != m:
                if k not in mine and k in und_of[n]:
                    und_of[n].remove(k)
                    c["und"] -= 1
                    if not c["und"]:
                        del c["und"]
                mine[k] = m
        c["moves"] = sort_moves(mine.values())
    return {"src": "WoRMS", "refreshed": None, "since": CENSUS_SINCE, "few": CENSUS_FEW, "gen": dict(sorted(now.items())),
            **({"known": known} if known else {})}


def census_problems(sec, names, lin):
    """What is wrong in a subject's census against its genera now: a genus (that the lineage placed) missing or extra, a
    count that is not a whole number, a move that is not {was, now, y >= since, how, src?} or not in the genus."""
    errs, G = [], sec.get("gen") or {}
    placed = {n for n in names if ((lin.get("gen") or {}).get(n) or {}).get("id")}
    for n in sorted(placed - set(G)):
        errs.append(f"{n} has no census (run python3 tools/taxonomy.py --census)")
    for n in sorted(set(G) - placed):
        errs.append(f"{n} has a census, no longer a genus of the subject")
    if sec.get("since") != CENSUS_SINCE or sec.get("few") != CENSUS_FEW:
        errs.append(f"since {sec.get('since')} and few {sec.get('few')} are not Pierre's {CENSUS_SINCE} and {CENSUS_FEW}")
    for n in sorted(set(G) & placed):
        g = G[n]
        if g.get("id") != lin["gen"][n]["id"]:
            errs.append(f"{n}: census id {g.get('id')}, lineage {lin['gen'][n]['id']}")
        for k in ("n", "x", "und"):
            if k in g and not (isinstance(g[k], int) and g[k] >= (0 if k == "n" else 1)):
                errs.append(f"{n}: {k} {g[k]!r} is not a whole number")
        errs += move_problems(g.get("moves") or [], n)
    errs += move_problems(sec.get("known") or [], None)
    return errs


def move_problems(moves, genus):
    """What is wrong in a list of moves ({was, now, y >= since, how, src?}; a lower bound needs no source): of `genus`
    when given (the genus's moves), else the hand-kept `known` ones, which each need a source."""
    errs = []
    for m in moves:
        at = f"{genus}: " if genus else "known: "
        if not (isinstance(m, dict) and set(m) <= {"was", "now", "y", "how", "src"} and {"now", "y", "how"} <= set(m)):
            errs.append(f"{at}a move is {{was, now, y, how, src?}}: {m!r}")
        elif not (isinstance(m["y"], int) and m["y"] >= CENSUS_SINCE and m["how"] in HOW):
            errs.append(f"{at}move {m['now']}: year {m['y']!r} or how {m['how']!r}")
        elif (m["how"] not in ("described", "genus") or not genus) and not (m.get("src") or {}).get("t"):
            errs.append(f"{at}move {m['now']} has no source")
        elif genus and genus not in (genus_of(m["now"]), genus_of(m.get("was"))):
            errs.append(f"{at}move {m.get('was')} -> {m['now']} is not of this genus")
    return errs


def check_census(o):
    errs, C, L = [], o.get("census") or {}, o.get("lineage") or {}
    for s, spec in LINEAGE.items():
        if s not in C:
            errs.append(f"census: no section {s} (run python3 tools/taxonomy.py --census)")
            continue
        errs += [f"census {s}: {e}" for e in census_problems(C[s], spec["genera"](), L.get(s) or {})]
    errs += [f"census: {s} is not a subject" for s in C if s not in LINEAGE]
    return errs


def flagged(sec):
    """The genera a refresh points out (Pierre, 2026-12-07): {genus: (n, its moves)} for those with CENSUS_FEW species or
    fewer and at least one move dated since CENSUS_SINCE (the step the builders and the admin build on)."""
    return {n: (g["n"], g["moves"]) for n, g in sorted((sec.get("gen") or {}).items())
            if g["n"] <= (sec.get("few") or CENSUS_FEW) and g.get("moves")}


def report_census(s, sec):
    G = sec["gen"]
    few = [n for n, g in G.items() if g["n"] <= sec["few"]]
    mv = [n for n, g in G.items() if g.get("moves")]
    print(f"[census {s}] {len(G)} genera, {sum(g['n'] for g in G.values())} accepted species; {len(few)} genera with "
          f"{sec['few']} species or fewer; {len(mv)} with a species moved since {sec['since']} "
          f"({sum(len(G[n]['moves']) for n in mv)} moves)")
    F = flagged(sec)
    print(f"  flagged, {sec['few']} species or fewer and a move since {sec['since']}: {len(F)}")
    for n, (c, ms) in F.items():
        print(f"    {n} ({c}): " + "; ".join(f"{m['was'] or '?'} -> {m['now']} ({m['y']}, {m['how']})" for m in ms))
    und = [f"{n} ({G[n]['n']}, {G[n]['und']})" for n in few if G[n].get("und") and n not in F]
    print(f"  small genera with a moved species WoRMS gives no date for (species, undated moves): {len(und)}"
          + (": " + ", ".join(und) if und else ""))
    rev = [f"{n}: {m['now']} {m['y']} ({m['src']['t'][:90]})" for n in mv for m in G[n]["moves"] if m["how"] == "revision"]
    print(f"  moves dated by the source WoRMS gives as the record's basis, to read: {len(rev)}")
    for r in rev:
        print("    " + r)


# ---------------------------------------------------------------- diff, report

def flat(o, p=""):
    """{path: value} with lists kept whole (compared as sets)."""
    if isinstance(o, dict):
        r = {}
        for k, v in o.items():
            r.update(flat(v, f"{p}.{k}" if p else str(k)))
        return r
    return {p: o}


def diff(a, b):
    """Changes from section a to section b (gen, species, old, spp, watch), as short lines."""
    out = []
    for part in ("gen", "species", "old", "spp"):
        A, B = (a or {}).get(part) or {}, b.get(part) or {}
        for k in sorted(set(A) | set(B)):
            if k not in A:
                out.append(f"{part} {k}: new")
                continue
            if k not in B:
                out.append(f"{part} {k}: gone")
                continue
            fa, fb = flat(A[k]), flat(B[k])
            for p in sorted(set(fa) | set(fb)):
                x, y = fa.get(p), fb.get(p)
                if x == y or p.endswith(".mod"):
                    continue
                if isinstance(x, list) or isinstance(y, list):
                    sx, sy = set(map(str, x or [])), set(map(str, y or []))
                    ch = [f"+{s}" for s in sorted(sy - sx)] + [f"-{s}" for s in sorted(sx - sy)]
                    if ch:
                        out.append(f"{part} {k} {p}: {' '.join(ch)}")
                else:
                    out.append(f"{part} {k} {p}: {x} -> {y}")
    wa = {w.get("id"): w.get("seen") for w in (a or {}).get("watch") or []}
    for w in b.get("watch") or []:
        if w.get("id") in wa and wa[w["id"]] is not None:
            fa, fb = flat(wa[w["id"]]), flat(w.get("seen") or {})
            for p in sorted(set(fa) | set(fb)):
                if fa.get(p) != fb.get(p):
                    out.append(f"watch {w['id']} {p}: {fa.get(p)} -> {fb.get(p)}")
    return out


def log_changes(sec, prev, date):
    """Appends the changes since `prev` to sec["log"] (the first build gets one line). Returns them."""
    if not (prev or {}).get("gen"):
        ch = [f"first build: {len(sec['gen'])} genera, " + (f"{len(sec['species'])} species, " if "species" in sec else "")
              + f"{len(sec['old'])} former genus names, {len(sec['spp'])} species rows, {len(sec['watch'])} watched items"]
    else:
        ch = diff(prev, sec)
    sec["log"] = list(sec.get("log") or []) + [{"date": date, "what": c} for c in ch]
    return ch


def report(name, sec, rep, changes):
    g = sec["gen"]
    print(f"[{name}] {len(g)} genera, {len(sec['old'])} former genus names, {len(sec['spp'])} species rows; "
          f"data of {sec['refreshed']}")
    print(f"changes since the last refresh: {len(changes)}")
    for c in changes:
        print("  " + c)
    fl = [(n, f) for n, o in g.items() for f in o.get("flags") or []]
    print(f"flags (reported, never applied: rule C1): {len(fl)}")
    for n, f in fl:
        print(f"  {n}: {f}")
    miss = {n: o["inat"]["miss"] for n, o in g.items() if (o.get("inat") or {}).get("miss")}
    print(f"species WoRMS accepts and iNaturalist lacks (or spells otherwise), by genus: {sum(map(len, miss.values()))}")
    for n, m in miss.items():
        print(f"  {n}: {', '.join(m)}")
    sp = [(k, r) for k, r in sec["spp"].items() if r.get("iname") or r.get("inat") is False]
    print(f"species rows where iNaturalist differs from WoRMS: {len(sp)}")
    for k, r in sp:
        print(f"  {k} -> {r['now']}: iNaturalist " + (r["iname"] if r.get("iname") else "has no active taxon"))
    print(f"checklist names WoRMS reads otherwise than the checklist: {len(rep['cotw'])}")
    for x in rep["cotw"]:
        print("  " + x)
    print(f"served photo names unknown to WoRMS: {len(rep['photos'])}")
    for x in rep["photos"]:
        print("  " + x)
    print("watch list (reported only; the app follows IMR's wording):")
    moved = {c.split()[1] for c in changes if c.startswith("watch ")}
    for w in sec["watch"]:
        s = w.get("seen") or {}
        state = "; ".join(f"{n}: WoRMS {s['worms'].get(n)}, iNaturalist {s['inat'].get(n)}" for n in w.get("names") or [])
        gs = "; ".join(f"{gn}: {v['worms']} species in WoRMS" + (f", iNaturalist lacks {', '.join(v['inat_miss'])}" if v["inat_miss"] else "")
                       + (f", iNaturalist also has {', '.join(v['inat_extra'])}" if v["inat_extra"] else "") for gn, v in (s.get("spp") or {}).items())
        print(f"  {w['id']}: {'MOVED' if w['id'] in moved else 'no move since the last refresh'}. {state}" + (f". {gs}" if gs else ""))


def classes(sec, game):
    """The species in the game by what differs, each in one class per comparison (reported, never applied: rule C1):
    {"worms": {class: [line]}: the name the game uses against WoRMS's (spelling, genus, species: kind(); unknown: WoRMS
    has no record of that spelling), "inat": {class: [line]}: iNaturalist's active name against WoRMS's (spelling,
    genus, species; inactive: the taxon the file gives is inactive), "stale": [line]: the subject's file behind WoRMS}."""
    out = {"worms": {}, "inat": {}, "stale": []}
    for n in game:
        o = sec["species"].get(n) or {}
        w, i = o.get("worms") or {}, o.get("inat") or {}
        acc = w.get("now") or n
        c = "unknown" if w.get("exact") is False else kind(n, acc) if w else "not in WoRMS"
        if c:
            out["worms"].setdefault(c, []).append(f"{n} -> {acc}")
        inow = (i.get("name") or n) if i.get("act") is not False else (i.get("now") or [None])[0]
        c = "none" if not i else "inactive" if i.get("act") is False else kind(inow, acc)
        if c:
            out["inat"].setdefault(c, []).append(f"{n}: iNaturalist {inow}, WoRMS {acc}")
        out["stale"] += [f"{n}: {f[len('stale: '):]}" for f in o.get("flags") or [] if f.startswith("stale: ")]
    return out


def report_species(name, sec, rep, changes):
    """The report of a subject whose unit is the species: counts, then every line."""
    game = rep.get("game") or []
    print(f"[{name}] {len(sec['gen'])} genera, {len(sec['species'])} species ({len(game)} in the game), "
          f"{len(sec['old'])} former genus names, {len(sec['spp'])} species rows; data of {sec['refreshed']}")
    print(f"changes since the last refresh: {len(changes)}")
    for c in changes:
        print("  " + c)
    C = classes(sec, game)
    for part, title in (("worms", "species in the game whose name WoRMS writes otherwise"),
                        ("inat", "species in the game whose iNaturalist name differs from WoRMS's")):
        print(f"{title}: {sum(map(len, C[part].values()))} (" + ", ".join(f"{k} {len(v)}" for k, v in sorted(C[part].items())) + ")")
        for k, v in sorted(C[part].items()):
            for x in v:
                print(f"  {k}: {x}")
    print(f"species in the game where the subject's file is behind WoRMS: {len(C['stale'])}")
    for x in C["stale"]:
        print("  " + x)
    fl = [(n, f) for n, o in sec["gen"].items() for f in o.get("flags") or []]
    print(f"genus flags (reported, never applied: rule C1): {len(fl)}")
    for n, f in fl:
        print(f"  {n}: {f}")
    src = {}
    for k, r in sec["spp"].items():
        for s in r["src"]:
            src[s] = src.get(s, 0) + 1
    print(f"species rows: {len(sec['spp'])} (" + ", ".join(f"{k} {v}" for k, v in sorted(src.items())) + ")")
    print(f"photo names that are not their species' WoRMS name and get no row: {len(rep['photos'])}")
    for x in rep["photos"]:
        print("  " + x)


# ---------------------------------------------------------------- file

def dumps(o):
    return json.dumps(o, ensure_ascii=False, separators=(",", ":"))


def render(o):
    """One top-level key per line, and in each subject one genus, former name, species row, watched item or log line
    per line (the tools/datajson.py layout: two refreshes touching different genera merge cleanly)."""
    L = ["{", f'"v":{o["v"]},', f'"doc":{dumps(o["doc"])},', '"refs":{']
    L.append(",\n".join(f"{dumps(k)}:{dumps(v)}" for k, v in o["refs"].items()))
    subs = [k for k in o if k not in NOT_SUBJECT]
    lin, cen = o.get("lineage"), o.get("census")
    L.append("}" + ("," if subs or lin or cen else ""))
    for j, s in enumerate(subs):
        sec = o[s]
        L.append(f"{dumps(s)}:{{")
        L.append(f'"refreshed":{dumps(sec["refreshed"])},')
        for part in ("gen", "species", "old", "spp"):
            if part not in sec:  # species: only a subject whose unit is the species
                continue
            L.append(f'"{part}":{{')
            L.append(",\n".join(f"{dumps(k)}:{dumps(v)}" for k, v in sec[part].items()))
            L.append("},")
        for part, last in (("watch", False), ("log", True)):
            L.append(f'"{part}":[')
            L.append(",\n".join(dumps(x) for x in sec[part]))
            L.append("]" + ("" if last else ","))
        L.append("}" + ("," if j < len(subs) - 1 or lin or cen else ""))
    if lin:  # one node or genus per line, as the rest
        L.append('"lineage":{')
        for j, s in enumerate(lin):
            sec = lin[s]
            head = {k: v for k, v in sec.items() if k not in ("nodes", "gen")}
            L.append(f"{dumps(s)}:{dumps(head)[:-1]},")
            for part, last in (("nodes", False), ("gen", True)):
                L.append(f'"{part}":{{')
                L.append(",\n".join(f"{dumps(k)}:{dumps(v)}" for k, v in sec[part].items()))
                L.append("}" + ("" if last else ","))
            L.append("}" + ("," if j < len(lin) - 1 else ""))
        L.append("}" + ("," if cen else ""))
    if cen:  # one genus per line
        L.append('"census":{')
        for j, s in enumerate(cen):
            sec = cen[s]
            head = {k: v for k, v in sec.items() if k != "gen"}
            L.append(f"{dumps(s)}:{dumps(head)[:-1]},")
            L.append('"gen":{')
            L.append(",\n".join(f"{dumps(k)}:{dumps(v)}" for k, v in sec["gen"].items()))
            L.append("}}" + ("," if j < len(cen) - 1 else ""))
        L.append("}")
    L.append("}")
    return "\n".join(x for x in L if x != "") + "\n"


NOT_SUBJECT = ("v", "doc", "refs", "lineage", "census")  # taxonomy.json's keys that are not a subject's section


def load(path=OUT):
    return json.loads(Path(path).read_text(encoding="utf-8")) if Path(path).exists() else None


def check(path=OUT, names_path=NAMES):
    """Offline: the layout, data/names.json in step, and every genus with the role and `app` data.json and core.js give it
    now."""
    errs = []
    text = Path(path).read_text(encoding="utf-8")
    o = json.loads(text)
    if render(o) != text:
        errs.append(f"{path.name}: not in the layout taxonomy.py writes (run python3 tools/taxonomy.py --offline)")
    names = Path(names_path)
    if not names.exists() or names.read_text(encoding="utf-8") != render_names(names_extract(o)):
        errs.append(f"{names.name}: not in step with {path.name} (run python3 tools/taxonomy.py --names)")
    for s, sub in SUBJECTS.items():
        if s not in o:
            errs.append(f"no section {s}")
            continue
        inp = sub["inputs"]()
        G, F, src = inp["genera"], o[s]["gen"], sub["src"]
        n0 = len(errs)
        for n in sorted(set(G) - set(F)):
            errs.append(f"{s}: {n} is in {src}, not in taxonomy.json")
        for n in sorted(set(F) - set(G)):
            errs.append(f"{s}: {n} is in taxonomy.json, no longer in {src}")
        for n in sorted(set(G) & set(F)):
            for k in ("role", "app"):
                if F[n].get(k) != G[n][k]:
                    errs.append(f"{s}: {n} {k}: taxonomy.json {F[n].get(k)}, {src} {G[n][k]}")
        if "species" in inp:  # every species of the subject's file, under its id (the rest is the refresh's snapshot)
            A, B = inp["species"], o[s].get("species") or {}
            for n in sorted(set(A) - set(B)):
                errs.append(f"{s}: species {n} is in {src}, not in taxonomy.json")
            for n in sorted(set(B) - set(A)):
                errs.append(f"{s}: species {n} is in taxonomy.json, no longer in {src}")
            for n in sorted(set(A) & set(B)):
                if (B[n].get("app") or {}).get("id") != A[n]["app"].get("id"):
                    errs.append(f"{s}: species {n} id: taxonomy.json {(B[n].get('app') or {}).get('id')}, {src} {A[n]['app'].get('id')}")
        if len(errs) > n0:
            errs.append(f"{s}: run python3 tools/taxonomy.py --subject {s} (it asks WoRMS and iNaturalist for what is new)")
    return errs + check_lineage(o) + check_census(o)


# ---------------------------------------------------------------- data/names.json, the admin's extract

NAMES_DOC = ("The admin's extract of tools/taxonomy.json, written by tools/taxonomy.py (never by hand): the admin flags a "
             "photo or candidate whose name is a former combination, a moved genus or an iNaturalist spelling WoRMS "
             "writes otherwise (presence.js nameFlag). Flags only: nothing is renamed (rule C1). worms: each genus's "
             "WoRMS id and family, for the WoRMS view of Photos › Tree.")


def write_coral_tree():
    """The corals' tree section (data/coral-tree.json: the Key and, from the extract's `worms`, the WoRMS view; the admin's Tree
    tab), from the extract just written (tools/tree_section.py). Only for the repository's own extract."""
    if NAMES == ROOT / "data/names.json":
        sys.path.insert(0, str(ROOT / "tools"))
        import tree_section

        tree_section.write("coral")


def write_trees():
    """Every subject's tree section (data/<subject>-tree.json), whose lineage view tools/tree_section.py reads from this
    file's `lineage`. Only for the repository's own file."""
    if OUT == ROOT / "tools" / "taxonomy.json":
        sys.path.insert(0, str(ROOT / "tools"))
        import tree_section

        for s in tree_section.SUBJECTS:
            tree_section.write(s)


def names_extract(o):
    """data/names.json from taxonomy.json: per subject, its species rows ({now, iname?, inat?}) and its former genus names
    that are no longer a genus of their own ({name: the genus accepted now}: WoRMS's, else iNaturalist's single current
    taxon; Favia or Montastraea, still accepted genera that lost species, are left out), and each genus's WoRMS AphiaID
    and family ({genus: {id, fam}}, the Tree's WoRMS view; a genus with no WoRMS record or family is left out, and the
    view reports it)."""
    out = {"v": 1, "doc": NAMES_DOC}
    for s in (k for k in o if k not in NOT_SUBJECT):
        sec = o[s]
        gen = {}
        for n, r in sec.get("old", {}).items():
            w, i = r.get("worms") or {}, r.get("inat") or {}
            now = w.get("now") if w else (i["now"][0] if len(i.get("now") or []) == 1 else None)
            if now and now != n:
                gen[n] = now
        out[s] = {"date": max((d for d in (sec.get("refreshed") or {}).values() if d), default=None),
                  "sp": {k: {f: r[f] for f in ("now", "iname", "inat") if f in r} for k, r in sec.get("spp", {}).items()},
                  "gen": gen}
        if (SUBJECTS.get(s) or {}).get("names_worms", True):  # a subject whose Tree reads its own file has none
            out[s]["worms"] = {n: {"id": w["id"], "fam": w["fam"]} for n, w in
                               ((n, r.get("worms") or {}) for n, r in sec.get("gen", {}).items()) if w.get("id") and w.get("fam")}
    return out


def render_names(o):
    """One species row or former genus per line, as taxonomy.json."""
    L = ["{", f'"v":{o["v"]},', f'"doc":{dumps(o["doc"])}' + ("," if len(o) > 2 else "")]
    subs = [k for k in o if k not in ("v", "doc")]
    for j, s in enumerate(subs):
        sec = o[s]
        L += [f"{dumps(s)}:{{", f'"date":{dumps(sec["date"])},', '"sp":{']
        L.append(",\n".join(f"{dumps(k)}:{dumps(v)}" for k, v in sec["sp"].items()))
        L += ["},", '"gen":{']
        L.append(",\n".join(f"{dumps(k)}:{dumps(v)}" for k, v in sec["gen"].items()))
        if "worms" in sec:
            L += ["},", '"worms":{']
            L.append(",\n".join(f"{dumps(k)}:{dumps(v)}" for k, v in sec["worms"].items()))
        L += ["}", "}" + ("," if j < len(subs) - 1 else "")]
    L.append("}")
    return "\n".join(x for x in L if x != "") + "\n"


# ---------------------------------------------------------------- readers, for the other tools

_FILE = {}


def section(subject, path=OUT):
    """The subject's section of taxonomy.json ({} for a subject the file does not hold)."""
    key = str(path)
    if key not in _FILE:
        _FILE[key] = load(path) or {}
    return _FILE[key].get(subject) or {}


def inat_taxon(genus, subject="coral", path=OUT):
    """The iNaturalist taxon a photo search asks for a genus: taxonomy.json gen.<genus>.inat.id (ROADMAP "Taxonomy
    reference", Pierre 2026-11-05, Q49), so no search by name and no homonym guard (the Astrea snail, the plant). None
    when the file does not hold the genus (a genus new in data.json: run tools/taxonomy.py) or its taxon is inactive
    (the refresh flags it): the caller says so and skips the genus. Another taxon for a genus (a wider IMR concept, the
    Astrea question) comes only by Pierre's decision."""
    i = ((section(subject, path).get("gen") or {}).get(genus) or {}).get("inat") or {}
    return i["id"] if i.get("id") and i.get("act") is not False else None


def aliases(name, subject="coral", path=OUT):
    """The names a species row of taxonomy.json ties to `name`: the name itself, the name WoRMS accepts now (a former
    combination, a moved genus, another spelling) and iNaturalist's spelling of it. Just the name when the file has no
    row for it."""
    r = (section(subject, path).get("spp") or {}).get(name) or {}
    return [x for x in dict.fromkeys([name, r.get("now"), r.get("iname")]) if x]


BUILD = {"genus": build, "species": build_species}  # by SUBJECTS unit
REPORT = {"genus": report, "species": report_species}


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--offline", action="store_true")
    ap.add_argument("--refresh", action="store_true")
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--names", action="store_true")
    ap.add_argument("--lineage", action="store_true",
                    help="refresh only the lineage (every subject's genera up to its root, WoRMS); the sections are kept")
    ap.add_argument("--census", action="store_true",
                    help="refresh only the census (species per genus, species moved since 2000: WoRMS); the rest is kept")
    ap.add_argument("--subject", action="append", choices=sorted(SUBJECTS),
                    help="refresh only this subject's section (repeatable); the others are kept as they are")
    a = ap.parse_args()
    if a.names:
        NAMES.write_text(render_names(names_extract(load())), encoding="utf-8")
        print(f"wrote {NAMES.relative_to(ROOT)}")
        write_coral_tree()
        return
    if a.check:
        errs = check()
        for e in errs:
            print(e, file=sys.stderr)
        sys.exit(1 if errs else 0)
    o = load()
    if not o:
        sys.exit(f"{OUT.relative_to(ROOT)} missing: it holds the hand-kept parts (refs, watch, old names)")
    net = Net(a.offline, a.refresh)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))  # a stopped run keeps the replies it already has
    try:
        for s, sub in SUBJECTS.items():
            if a.lineage or a.census or (a.subject and s not in a.subject):
                continue
            prev = o.get(s) or {}
            sec, rep = BUILD[sub["unit"]](sub, sub["inputs"](), net.get, prev, net.dates)
            date = max(d for d in sec["refreshed"].values() if d)
            changes = log_changes(sec, prev, date)
            REPORT[sub["unit"]](s, sec, rep, changes)
            o[s] = sec
        if a.lineage or not (a.subject or a.census):  # the monthly refresh and --lineage; --subject, --census leave it as it is
            get, lin = paced(net), {}
            for s, spec in LINEAGE.items():
                sec, problems = build_lineage(spec, get, o)
                sec["refreshed"] = net.dates().get("worms")
                lin[s] = sec
                N = sec["nodes"]
                ranks = sorted({r["rank"] for r in N.values()}, key=lambda r: min(depth(N, i) for i in N if N[i]["rank"] == r))
                print(f"lineage {s}: root {N[str(sec['root'])]['name']} ({N[str(sec['root'])]['rank']}), {len(N)} nodes, "
                      f"{len(sec['gen'])} genera, ranks: {', '.join(ranks)}")
                for p in problems:
                    print(f"  {p}")
            o["lineage"] = lin
        if a.census or not (a.subject or a.lineage):  # the monthly refresh and --census, on the lineage's genera
            cen = {}
            for s, spec in LINEAGE.items():
                cen[s] = build_census(spec, (o.get("lineage") or {}).get(s) or {}, net.get, (o.get("census") or {}).get(s))
                cen[s]["refreshed"] = net.dates().get("worms")
                report_census(s, cen[s])
            o["census"] = cen
    finally:
        if not a.offline:
            net.save()
    if not a.dry:
        OUT.write_text(render(o), encoding="utf-8")
        NAMES.write_text(render_names(names_extract(o)), encoding="utf-8")
        print(f"wrote {OUT.relative_to(ROOT)} ({len(render(o).encode()) // 1024} KB) and {NAMES.relative_to(ROOT)}")
        write_coral_tree()
        write_trees()


if __name__ == "__main__":
    main()
