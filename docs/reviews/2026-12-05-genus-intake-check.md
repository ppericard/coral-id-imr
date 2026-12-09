# Genus check at intake: species per genus, few-species genera and recent reclassifications (REE-398)

Written by an agent (Claude, REE-398 contributor), 2026-12-05. A study: nothing in the app, the data or the tools was
changed. Not Pierre's words, except where quoted.

## Summary

- **Pierre's request** (2026-12-05 06:51 Manila): when genus data and cards come in, show how many species each genus
  holds, warn early when a genus has very few species, «Et encore plus si les espèces ont bougé récemment … dans les 20
  dernières années». Where in the process was left open. The trigger is Heliofungia (REE-397): one species until
  Gittenberger, Reijnen & Hoeksema 2011 moved *Fungia fralinae* into it.
- **Where the check belongs (recommendation):** in the taxonomy refresh, `tools/taxonomy.py` (monthly, REE-107). It
  already asks WoRMS for every coral genus's children. It would write, per genus, the accepted species count and the
  species that moved in or out, each with its date and source. These go in `tools/taxonomy.json`, which the app never
  loads, with the sea slugs added as a third subject. The builders would then warn when a flagged genus enters, and the
  admin would list the flagged genera for Pierre (rule C5). Alternatives are in §1.
- **What the sources can measure.** Species counts are solid: WoRMS, or Catalogue of Life (COL), which copies WoRMS each
  month. Presence near Dauin is cheap: 80 iNaturalist requests covered all 383 genera. **Dating a move is the weak
  part.** WoRMS rarely marks the source that made a combination. On the trigger itself, *Heliofungia fralinae*, WoRMS
  cites Gittenberger et al. 2011 as "basis of record", not as "new combination reference". It also cites Hoeksema 1989,
  so the simple rule "earliest source after the original description" dates the move to 1989, which is wrong. §2 gives
  the methods that work and where each fails.
- **First pass, 383 genera** (66 corals, 239 fish, 78 sea slugs): the full table is in
  [genus-first-pass.csv](2026-12-05-genus-intake-check/genus-first-pass.csv). Genera of 5 accepted species or fewer
  worldwide: 27 corals, 91 fish, 20 sea slugs. Median species per genus: 6 for corals, 9 for fish, 14 for sea slugs.
- **Flagged in this first pass** (5 species or fewer, *and* a move since 2006 that a source dates). The bound is only
  for this pass; the thresholds are Pierre's (§4).
  - Corals (11): Lobactis, Danafungia, Heliofungia, Fungia, Duncanopsammia, Caulastraea, Plesiastrea, Astrea,
    Oulophyllia, Euphyllia, Fimbriaphyllia.
  - Fish (1): Neochirus.
  - Sea slugs (3): Longibranchus, Cabangus, Mariaglaja.
  - Eight more small genera carry a sign of a recent change whose date is not verified: fish Carangoides and Pterois;
    sea slugs Tomoberthella, Diversidoris, Phestilla, Samla, Tubulophilinopsis and Stylocheilus (§3).
  - Three app genera are not accepted in COL 26.11 at all: Oxypora, Diproctacanthus and Ferdauia (§3).
- **What could not be done today:**
  - The WoRMS REST API answered in 8 to 25 s, then not at all. Its children endpoint returned HTTP 500, and the session's
    proxy closed the connection after about 13 s. So the bulk data came from COL 26.11, which is built from WoRMS's
    exports of 2026-11-01, and only one species was dated from WoRMS's own source list.
  - Eschmeyer's Catalog of Fishes blocks this environment's address (HTTP 403, "Access denied").
  - iNaturalist's `taxon_changes.json` returned empty lists, even for a genus with a known swap (Lobactis).
- **For Pierre** (§4, §5): what counts as "few" and "recent"; whether the flag stays build-time and admin-only or
  becomes a field the app reads. My recommendations: 5 or fewer worldwide; since 2006, as he said; no new served field
  for now.
- **Build estimate** (§6): three PRs (the refresh, the builders' warning, the admin list). Measured comparable PRs are
  cited there.

## What was checked, and how

All queries were read-only and sent no project data. Each request carried the generic User-Agent `reefid-tools/1.0`,
went through the repository's paced client `tools/inat.py` (rule C7), and was paced at about one request a second per
host. They ran on 2026-12-05, Manila morning.

| Source | Query | Requests |
|---|---|---|
| COL, ChecklistBank release `3LR` (COL 26.11) | `nameusage/search` by exact genus name (rank genus, kingdom guard: Cnidaria, Chordata or Mollusca); then `TAXON_ID=<genus>` for every usage under it (accepted species and their synonyms); then a prefix search on `"<Genus> "` (synonyms) for the names written in the genus that COL now files elsewhere. COL's sources for these groups were checked through `/sector`: World List of Scleractinia (WoRMS), WoRMS FishBase and MolluscaBase, all exported 2026-11-01. | about 1,150 |
| iNaturalist API v1 | `observations/species_counts`, Research Grade, within 40 km of the instance centre (`tools/instance.json`: 9.19, 123.26; the brief's 123.27 is 1 km away, so the repository's definition was used). Coral and fish genera were queried by their iNaturalist taxon from `tools/taxonomy.json`, 100 a request; the sea slugs by the five order roots of `seaslug.json`, mapped to genus by name. Then distinct observers per species through `tools/inat.py` `observer_counts` (batched). | 80 |
| WoRMS REST | `AphiaChildrenByAphiaID`, `AphiaSourcesByAphiaID`, `AphiaRecordsByName` and `AphiaSynonymsByAphiaID`, on a few genera and species. Answers took 8 to 25 s, or came back as HTTP 500. From about 11:30 Manila the proxy closed every connection after about 13 s. | about 20 |
| ChecklistBank source datasets (1196, 1130, 1010) | `taxon/{AphiaID}/info`: the WoRMS export's references for a record. This was tested as a stand-in for WoRMS sources: it lacks the source WoRMS cites as "basis of record" (*H. fralinae*: Gittenberger et al. 2011 is missing). | about 50 |
| GBIF, Catalog of Fishes, iNaturalist taxon changes | Reachability only: GBIF `species/match` works. Catalog of Fishes: HTTP 403, the address is blocked. `www.inaturalist.org/taxon_changes.json?taxon_id=503431` (Lobactis): `[]`. | 5 |
| Repository | `tools/taxonomy.json` (corals: WoRMS species lists, refreshed 2026-11-18; fish: species flags), `tools/seaslug_lit.json` (WoRMS sources since 2018 for the sea slugs, read 2026-11-16), `fish.json`, `seaslug.json`, `data.json`, `tools/instances/imr/coral.json`, the tools named in §1, [the coral taxonomy study](2026-11-05-coral-taxonomy-study.md) §3. | |

**Counting.** An accepted species is an accepted, extant species-rank usage whose name is in the genus (subspecies and
fossils left out). Fossils are counted apart in the CSV's source data.

As a cross-check, COL's counts equal the WoRMS species lists in `tools/taxonomy.json` for 64 of the 65 coral genera that
have one. Acropora differs (157 against 171): the WoRMS list keeps names COL files apart, not studied further. Oxypora
has no accepted usage in COL.

**Moves.** COL lists a synonym under an accepted species of the genus. When the synonym is in another genus and has the
same epithet stem, the species moved in. A name written in the genus that COL files under a species of another genus,
with the same epithet stem, moved out. Three things are left out:

- spelling variants of the genus name (Caulastrea / Caulastraea, a name similarity of 0.85 or more);
- homonyms in another group (Astrea the snail, Dactylopus the copepod), by requiring the same COL sector as the genus;
- heterotypic synonyms (another species name sunk into this one).

**Near Dauin** is rule C8's third test: Research Grade observations within 40 km by at least 2 distinct observers. The
CSV also lists species with Research Grade observations from one observer only, which do not pass the test.

## 1. The intake process as it is, and where the check belongs

### Where genera, cards, cue lines and photos come in

| Step | Corals | Fish | Sea slugs |
|---|---|---|---|
| The list of genera | `data.json` `gen` and `x.gen` (the slate, Millepora, the bonus and Key-only genera; roles from `core.js` through `tools/genera.py`); extra genera by `tools/build_extra.py` | `tools/fish_source.json` → `tools/build_fish.py` → `fish.json` (239 genus nodes; presence rule C8 decides in or out of the game) | `tools/seaslug_source.json` → `tools/build_seaslugs.py` → `tools/seaslugs.json` → `tools/seaslug_game.py` → `seaslug.json` (78 genus nodes) |
| The taxonomy reference | `tools/taxonomy.py`, coral section of `tools/taxonomy.json`: WoRMS status, family, **accepted species list** per genus, former genera, a watch list; refreshed by hand (last 2026-11-18) | the fish section: genera and every species, with flags when WoRMS files a species elsewhere; **no species count per genus**; monthly refresh (REE-107, next about 2026-12-18) | not in `taxonomy.json`. `tools/seaslug_worms.py` (the WoRMS classification) and `tools/seaslug_lit.py` (the literature watch: renames, placements, papers since 2018 on our species) |
| Cards and cue lines | lecture cues and ID tips in the IMR layer `tools/instances/imr/coral.json` (`imr`, `qt`, from `tools/id_tips.txt`); `crit`, `look`, `info` ("Other sources", rule C1), `plain` in `data.json`; pair lines `tools/coral_apart.json` | genus `cues`, `marks` (`tools/fish_genus_marks.json`), roots, common names; built by `build_fish.py` | `tools/seaslug_cues.py` → genus and species marks, pair lines |
| Photo candidates | `tools/fetch_local.py` (the iNaturalist taxon from `taxonomy.json`), `tools/cand_gaps.py` | `tools/fetch_fish.py`, `tools/fetch_fishbase.py` | `tools/fetch_seaslugs.py` |
| Judging and curation | the outside judging agent (`judging/BRIEF.md`; quality, form, ease, never the identity), then Pierre's admin Publish (rule A1) | the same, `tools/fish_judge.py` | the same |

A photo's species name (`t`) comes from iNaturalist's community identification and travels with the photo. `data/names.json`
(written by `taxonomy.py`) already tags in the admin a photo whose name is a former combination ("WoRMS: <name>").

### Where the check could sit

| Option | What it does | For | Against |
|---|---|---|---|
| **A. In the taxonomy refresh (recommended)** | `taxonomy.py` writes per genus the accepted species count (`spn`) and the moves (species in and out, old and new name, date, method, source); a sea-slug section joins; the report lists the genera that cross Pierre's thresholds; `--check` stays offline in CI | One place, one cache, the calls it already makes for corals (children per genus) give the count and the moves; the monthly refresh catches a genus that becomes flagged *after* intake (a revision published next year), which a one-off check at intake would miss; the app never loads the file (no weight on players) | WoRMS is slow or down at times (today): the refresh must tolerate it (it caches, `--offline`) |
| **B. A warning in the builders** | `build_fish.py`, `seaslug_game.py`, `build_extra.py` read `taxonomy.json` offline and print a warning naming each genus that is flagged, or that `taxonomy.json` does not hold yet (so not yet checked) | "Early", as Pierre asked: at the moment a genus enters | Alone it has no data: it needs A |
| **C. An admin list** | The flagged genera (from `data/names.json`, extended) on the admin's Taxa page, or one point each in `data/points.json` for Pierre to settle (rule C5) | Pierre sees it where he decides; points are his existing inbox | Needs A for the data |
| D. A network check script in CI | Asks WoRMS on every PR | — | CI runs offline today; WoRMS was unreachable for most of this study; a red check that is not the PR's fault |
| E. At candidate time (`fetch_*`) | Flags when photos of a moved species come in | Close to the photos | Too late (the genus is already in), and per photo instead of per genus |

**Recommendation: A, then B and C.** The data is built where the names are already reconciled. The builders say it
when a genus enters, and Pierre sees it in the admin. Each flagged genus becomes a point in `data/points.json`, worded
neutrally (rules C1 and C5). Nothing is applied automatically.

## 2. What public sources can measure

### Species per genus

| Source | How | Reliability | Fails where |
|---|---|---|---|
| WoRMS REST | `AphiaChildrenByAphiaID/{genus}` (50 a page; subgenera opened), status accepted, rank Species, `isExtinct` not 1 | The reference for all three subjects (corals: World List of Scleractinia; molluscs: MolluscaBase; fish: WoRMS's fish part, fed from FishBase and the Catalog of Fishes) | Slow or down at times (today); counts fossil species unless filtered; a genus with an undescribed lineage (Fungia fungites, Oku et al. 2020; Tubipora, Macrina et al. 2026) counts as fewer species than exist |
| COL (ChecklistBank `3LR`) | `nameusage/search?TAXON_ID=` | A monthly copy of the same WoRMS exports; fast (about 1 s a request); one search gives the accepted species *and* their synonyms | Lags WoRMS by up to a month; homonyms across kingdoms need a guard; Oxypora (valid in WoRMS as a *nomen novum*) has no accepted usage in COL |
| GBIF backbone | `species/match`, then children | Reachable | Lags and keeps stale genera accepted (Symphyllia, coral taxonomy study §2); not a reference |
| Catalog of Fishes (Eschmeyer) | Its web query (`fishcatget.asp`) | The fish authority behind WoRMS's fish | No API; blocks this environment's address (HTTP 403, "Access denied", asks for an e-mail to unblock: not done, an account and contact matter is Pierre's) |

### Species near Dauin (rule C8)

iNaturalist `species_counts`, Research Grade, 40 km, batched by genus taxa, then distinct observers per species
(`tools/inat.py` `observer_counts`). 80 requests covered every genus. It is reliable for what it measures. Two things it
cannot see: species that iNaturalist observers rarely identify (corals: 32 of 66 coral genera have no species passing the
test near Dauin), and species iNaturalist files under a different genus than WoRMS. The sea slugs are mapped by name,
and the fish flags list a few such species.

### Dating a reclassification

| Method | What it reads | Reliability | Fails where |
|---|---|---|---|
| A. WoRMS "new combination reference" | `AphiaSourcesByAphiaID/{accepted species}`, the source whose `use` is "new combination reference": its year | Exact when present | Rarely filled. Absent for *H. fralinae* (checked today: its sources are "basis of record" Gittenberger et al. 2011 and "additional source" Hoeksema 1989) |
| B. The basionym year | The accepted name's authority in parentheses, e.g. *Neochirus hemprichi* (Matsunuma, Motomura & Bogorodsky, 2017) | Certain lower bound: the move is that year or later. Offline from any species list. | Only catches species described since 2006; misses old species moved recently (H. fralinae, 1955 → 2011) |
| C. WoRMS "basis of record" | The source WoRMS based the current record on, when it is a revision (title: phylogeny, revision, systematics, molecular, new genus…) published after the basionym | Dates H. fralinae right (2011) | For fish, the basis of record is often a catalogue (FishBase, Catalog of Fishes, Fricke et al.), which must be filtered; the rule "earliest source after the original description" is **wrong** (H. fralinae: Hoeksema 1989) |
| D. The superseded combination's own record | `AphiaSynonymsByAphiaID` gives the old combination; its `modified` date is the WoRMS edit, not the publication | Shows that a move exists | Not a date of the move |
| E. iNaturalist taxon changes | The swap's date and its cited source (the coral study used them on 2026-11-05) | The cited paper is the move; the swap date is an upper bound on when players' guides could follow | `taxon_changes.json` returned empty lists today; only covers taxa iNaturalist curators changed |
| F. The literature watch already in the repository | `tools/seaslug_lit.json` `revised`: our species whose WoRMS sources cite a paper since 2018 | Says a recent paper exists on the species | Not every recent paper is a move: *Tubulophilinopsis lineolata* (a new Mediterranean record, 2026) and *Stylocheilus* (cryptic diversity, 2020) are not moves; a paper to read, not a date |
| G. A taxonomist's reading | The study that made the change (the coral taxonomy study, §3) | The best | Does not scale; done once for corals |

**Recommended dating for the build:**

1. Use A when it is there.
2. Else use C, with catalogues filtered out.
3. Else use B as a lower bound.
4. Else mark the move "undated". The flag still shows the move; Pierre or an IMR trainer reads the source.

Never date a move from the earliest source WoRMS cites.

## 3. First pass over every genus in the app

The full table is [genus-first-pass.csv](2026-12-05-genus-intake-check/genus-first-pass.csv), one row per genus. It
holds:

- the accepted species worldwide (COL 26.11, i.e. WoRMS of 2026-11-01);
- the species near Dauin under C8, with their names, and the one-observer species apart;
- the number of species that carry a combination in another genus;
- the number of names moved out;
- the absorbed genus names;
- the species described since 2006;
- the evidence of a move since 2006, with its source and code:
  - S: the coral taxonomy study §3, verified there;
  - B: the basionym year;
  - L: a paper since 2018 that WoRMS cites, to read (§2 F);
  - F: a fish species the app files under this genus that WoRMS now files elsewhere, undated.

Per subject: corals from the World List of Scleractinia, fish from WoRMS FishBase, sea slugs from MolluscaBase, all
through COL.

**The dating is incomplete.** Because WoRMS REST was down, methods A and C were not run at scale. The coral rows
carry the verified moves of the coral taxonomy study. Fish and sea-slug rows carry only B, plus the in-repository
signals F and L. 17 coral, 43 fish and 4 sea-slug genera of 1 or 2 species hold a species written in another genus
at some time, with the move undated; most of those moves are old (19th-century authors), which I did not check one by
one. The build's refresh (§1 A) is what closes this gap.

### Flagged: 5 species or fewer worldwide, and a dated move since 2006

| Subject | Genus | Species worldwide | Near Dauin (C8) | Move since 2006 (source) |
|---|---|---|---|---|
| Coral | Lobactis | 1 | 0 | Genus raised from *Fungia*: *L. scutaria* (Gittenberger et al. 2011) |
| Coral | Danafungia | 2 | 0 | Raised from a *Fungia* subgenus: *horrida*, *scruposa* (Gittenberger et al. 2011) |
| Coral | Heliofungia | 2 | 2 (*actiniformis*, *fralinae*) | *H. fralinae* from *Fungia* (Gittenberger, Reijnen & Hoeksema 2011) |
| Coral | Fungia | 2 | 1 (*fungites*) | Split: species to Danafungia, Lobactis, Pleuractis, Lithophyllon, Cycloseris, Heliofungia, Cantharellus (Gittenberger et al. 2011); an unnamed genus inside *F. fungites* (Oku et al. 2020, on the watch list) |
| Coral | Duncanopsammia | 2 | 1 (*peltata*) | *D. peltata* from *Turbinaria* (Baird & Thomson 2018) |
| Coral | Caulastraea | 2 | 1 (*furcata*) | *curvata*, *tumida*, *connata* out to Astraeosmilia (Arrigoni et al. 2021) |
| Coral | Plesiastrea | 2 | 0 | *P. peroni* revived for the tropical populations (Juszkiewicz et al. 2022) |
| Coral | Astrea | 4 | 0 | Revived: *curta*, *annuligera* (from *Montastraea*, *Phymastrea*), *devantieri* (Huang et al. 2014) |
| Coral | Oulophyllia | 4 | 1 (*crispa*) | *O. wellsi* (Erythrastrea; Arrigoni et al. 2021) |
| Coral | Euphyllia | 5 | 2 (*cristata*, *glabrescens*) | Five species out to Fimbriaphyllia (Luzon et al. 2017) |
| Coral | Fimbriaphyllia | 5 | 1 (*ancora*) | Subgenus raised to genus (Luzon et al. 2017) |
| Fish | Neochirus | 5 | 1 (*brachyptera*) | *N. hemprichi* (2017), *N. tuamotuensis* (2013), described in *Dendrochirus* (B: moved in that year or later) |
| Sea slug | Longibranchus | 1 | 1 (*putnami*) | *L. putnami* described in *Eubranchus* in 2023 (B); WoRMS cites Martynov & Korshunova 2025 |
| Sea slug | Cabangus | 2 | 0 | *C. noahi*, *C. regius* described in *Dendronotus* in 2008 (B); WoRMS cites Korshunova et al. 2020, a review of Dendronotidae |
| Sea slug | Mariaglaja | 4 | 1 (*tsurugensis*) | *M. mandroroa* (2011) and *M. alexisi* (2015) described in *Chelidonura* (B) |

### Small genera with a sign of recent change, date not verified

| Subject | Genus | Species worldwide | Near Dauin (C8) | Sign |
|---|---|---|---|---|
| Fish | Carangoides | 5 | 0 | WoRMS files *C. plagiotaenia* under *Craterognathus* now (F; `fish.json` still has *Carangoides*) |
| Fish | Pterois | 5 | 2 | WoRMS files *P. antennata* under *Pteropterus* now (F) |
| Sea slug | Tomoberthella | 1 | 0 | *T. martensi* (from *Berthella*); WoRMS cites Moles et al. 2023, "Systematic rearrangements … side-gilled slugs" (L) |
| Sea slug | Phestilla | 4 | 0 | Three species from *Tenellia* / *Cuthona*; WoRMS cites Korshunova, Fletcher & Martynov 2025 (L) |
| Sea slug | Samla | 5 | 1 | Four species from *Flabellina*; WoRMS cites Ekimova et al. 2026, a global revision of Flabellinidae (L) |
| Sea slug | Diversidoris | 4 | 1 | *D. flava* from *Chromodoris* / *Noumea*; WoRMS cites Yonow 2018 (L) |
| Sea slug | Tubulophilinopsis | 4 | 2 | From *Philinopsis*; the 2026 paper WoRMS cites is a new record, not a move (L) |
| Sea slug | Stylocheilus | 4 | 1 | From *Aplysia*; the 2020 paper is on cryptic diversity, not a move (L) |

**Genera the app holds that COL 26.11 does not accept:**

- Oxypora: WoRMS gives it as valid (*nomen novum*).
- Diproctacanthus: WoRMS files *D. xanthurus* under *Labropsis* (`tools/taxonomy.json` fish flag).
- Ferdauia: not an accepted genus in COL 26.11; one of the 2020s splits of *Carangoides*, not verified here.

All three are known to the taxonomy reference or are points for Pierre already (rules C1 and C5). Listed, not judged.

**Larger genera with a dated move since 2006** are in the CSV:

- corals: Isopora, Lithophyllon, Merulina, Acanthastrea, Pleuractis, Goniastrea, Pectinia, Psammocora, Turbinaria,
  Cycloseris, Tubastraea, Lobophyllia, Favites, Dipsastraea;
- fish: Pteropterus, Vanderhorstia, Ophichthus, plus the WoRMS flags of Chromis (five species now *Pycnochromis*),
  Pseudanthias and Plectroglyphidodon;
- sea slugs: Tyrannodoris, Marioniopsis, Bermudella, Pelagella, Tenellia, and about ten more with recent revision
  papers (L).

These are not "few species", but a player who learned an old name meets the same confusion there.

## 4. Thresholds: Pierre's choice

**Distribution of accepted species per genus** (COL 26.11, genera found):

| Species worldwide | 1 | 2 | 3–5 | 6–10 | 11–20 | 21–50 | >50 | Quartiles |
|---|---|---|---|---|---|---|---|---|
| Corals (65) | 7 | 12 | 8 | 18 | 12 | 5 | 3 | 2 / 6 / 12 |
| Fish (237) | 27 | 27 | 37 | 48 | 38 | 39 | 21 | 3 / 9 / 21 |
| Sea slugs (78) | 2 | 4 | 14 | 10 | 21 | 18 | 9 | 5 / 14 / 25 |

Species near Dauin (C8) per genus: corals 0 for 32 genera, 1 for 23, 2 for 8, 3 or more for 3; fish 12 / 121 / 42 / 64;
sea slugs 16 / 29 / 13 / 20.

**"Few species"**:

1. Monotypic only (1): 36 genera. Misses Heliofungia.
2. 2 or fewer: 79 genera. Catches Heliofungia, Fungia, Danafungia.
3. 5 or fewer: 138 genera (27 corals, 91 fish, 20 sea slugs). **My recommendation:** with "recent" added, the list
   stays short (15 flagged today).
4. A local measure instead of a world one: at least 2 species near Dauin and 5 or fewer worldwide. That is the
   Heliofungia case: the photos show a species the cues do not describe. It is narrower, but it depends on iNaturalist
   identifications, which are thin for corals.

**"Recent"**:

1. Since 2006 (Pierre's «20 dernières années»): **my recommendation**, as he said it.
2. Since 2000, the year of Veron's *Corals of the World*, which many divers learned from and which still lists
   *Fungia fralinae*. It covers what a coral guide of that time does not know.
3. Relative to the source the trainees learn from: after the IMR lecture's or the field guide's edition. It is the most
   to the point, but needs that date per subject.

## 5. How a flagged genus reaches players

The facts come from the taxonomy reference: how many species, which moved, when, by which paper, and which are near
Dauin. What players see stays human-written and sourced, and Pierre settles it.

- **The genus card** (`learn.js` `viewGenus`). The corals already have the place: `gen[g].info`, shown as "Other
  sources", dated and sourced (rule C1). The precedent is «Symphyllia was merged into Lobophyllia in 2016 (Huang et al.
  2016, …)». A flagged genus gets such a line, for example "Since Gittenberger et al. 2011 this genus holds two
  species: …". Fish and sea-slug genus nodes have no `info` today. Whether the same card would show one for them was
  not checked.
- **The ID tips and cues** (`qt`, `imr`, fish `cues`, sea-slug marks). The flag asks one question: do the cues fit
  every species near Dauin? That is what failed for Heliofungia, whose cues describe *H. actiniformis* only (REE-397).
  The answer is content, so Pierre or an IMR trainer gives it (rules C1, C2, C5).
- **The wrong-answer card** (rule C3: the verdict, the photo's own species line, one decisive line). It already shows
  the photo's species name (*Heliofungia fralinae*). A moved species could add its former name ("formerly *Fungia
  fralinae*"), so a player who learned the old name understands the miss. The admin already knows those names
  (`data/names.json`); the app does not.

The Heliofungia proposal itself is REE-397's, written in parallel: it is not repeated here. The flag gives that
proposal its facts: 2 species, *H. fralinae* moved in 2011 by Gittenberger et al., both species near Dauin. The same
facts would come for every other flagged genus.

**A new data field?** A field other code follows is costly to undo, so this is Pierre's choice:

- **(a) No new served field (recommended for now).** The flag lives in `tools/taxonomy.json` (build time) and the
  admin. People write the player text in fields that exist: coral `info`, cues and tips. Easy to correct.
- (b) A per-genus field in the served files, for example the species count and the moves, rendered by the app on the
  card. It is automatic and the same for every subject, but it is a data format the app and the sheet would follow.
- (c) A per-photo "formerly …" on the feedback sheet, from a served map of former names. It helps exactly at the miss,
  but it is another served file and a change to the feedback sheet's three lines (rule C3).

## 6. Estimate for the build (agent time, checks and reviews included)

| Step | Comparable measured PRs (`tools/effort.py`) |
|---|---|
| 1. `taxonomy.py`: species count and moves per genus (corals, fish), the sea slugs as a subject, dating A → C → B, the report, `--check`; one refresh run (about 1,200 WoRMS requests at one a second, when WoRMS answers) | tooling, size L: median 46 min, range 28 min-2.0 h (#1547, #1550, #1632, #1634, #1753) |
| 2. The builders' warning (`build_fish.py`, `seaslug_game.py`, `build_extra.py`), offline, with a test | tooling, size M: median 33 min, range 19 min-45 min (#1507, #1514, #1564, #1711, #1743) |
| 3. The admin list, or points in `data/points.json` | admin, size S: median 12 min, range 10 min-15 min (#1542, #1661, #1738, #1742, #1751) |

The player-facing text for each flagged genus is content for Pierre, not counted here. Option (b) or (c) in §5 would be
a fourth step, scoped once he chooses.

## 7. What stays a hypothesis

- **That few species plus a recent move predicts players' errors.** It holds for Heliofungia (REE-397: *H. fralinae*
  photos missed 25% of the time against 4% for *H. actiniformis*). For the other flagged genera it is not measured. The
  answer log could test it (rule L12) once the flag exists.
- **The move dates of fish and sea-slug genera** beyond methods B and F. Moves I know of but did not verify today
  [guess]:
  - Samla split from *Flabellina* (around 2017);
  - Mariaglaja from *Chelidonura* (around 2016);
  - Tubulophilinopsis from *Philinopsis* (around 2017-2018);
  - Diversidoris from *Noumea* (around 2012);
  - Pycnochromis taken out of *Chromis* (around 2021);
  - Carangoides split into several genera (2020s).
  The build's WoRMS pass should confirm or drop each.
- **The 2020s moves of sea slugs** (Ekimova et al. 2026, Korshunova et al. 2025) are cited by WoRMS. Whether each moved
  a species of ours, or only revised it, was not read.
- **Old moves.** The undated moves in small genera are assumed old (19th-century authors). Not checked one by one.
- **iNaturalist's taxon-change JSON** may need another endpoint now (it returned empty lists). Not investigated.
- **Acropora's count** differs between COL (157) and the WoRMS list in `taxonomy.json` (171); the cause was not studied.
