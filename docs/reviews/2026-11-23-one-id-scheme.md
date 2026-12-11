# One id scheme and one data structure for every subject: design note (2026-11-23)

Design note (docs only, read-only on code, data and the sheet) for
[REE-256](https://linear.app/reef-id/issue/REE-256), a child of [REE-28](https://linear.app/reef-id/issue/REE-28). It
read `main` at `4a1aa353`; the amendment of 2026-11-30 reads `main` at `3f4d21d0` (sheet script v242; rules versions
corals 17, fish 9, sea slugs 6).

The trigger was REE-249 (2026-11-23). The corals' units are keyed by their bare genus name (`Acropora`). The fish's and
the sea slugs' units are keyed by a prefixed id (`f:Damselfishes`, `g:Naso`, `sci:s091`). `tools/learnsim.js` worked for
the corals only because their id is their name (fixed in #1502). Pierre, 2026-11-23 21:31 Manila: «ça montre encore
qu'il y a des choses qui sont pas communes … dans les structures de données … je suis d'accord pour réécrire des
données à partir du moment où on vise à homogénéiser et à rendre plus simple l'ensemble.» The migration plan still goes
to him before it runs (players' records and the sheet are involved: rules D3-D5, D9).

**Status:** not built. Amended 2026-11-30 for the scheme Pierre approved in principle on 2026-11-27 (§0): the spelling
(§2.1), the migration of every subject (§2.2, §2.8-§2.10), the PR order (§3), the tests (§4) and one question (§5). The
first version proposed the rank prefixes (`g:Acropora`) for the corals only; he set them aside on 2026-11-26, and that
text is in #1508 and in git. The amendment was written after 17:30 Manila (Rule 0): its question is in this note and its
PR only.

**Short answer.**

- **Ids.** Every unit of every subject is named `<subject>:<rank>:<Key>`: `coral:genus:Acropora`,
  `fish:family:Damselfishes`, `fish:genus:Naso`, `fish:species:s091`, `fish:sciname:s091`, `seaslug:sciname:s119434`.
  The subject and the rank are lower-case words; the Key is the unit's own key as it was minted, frozen. The taxon is an
  attribute in a registry of units that only grows, never part of the id. Letters, digits and two colons only, at most 64
  characters (33 today). Display names and addresses stay as they are.
- **Every subject migrates.** The map from today's ids is one to one and mechanical for 2,234 of 2,235 units (the
  rank prefix becomes the subject and the rank word); one informal sea slug species gets its letters-and-digits key.
- **The switch.** The fish's 2026-11-06 machinery (Q159; #653, #654, #656) widened to every subject: one alias table per
  subject, a rules version per subject with no rule change (silent, rules D5, D6, D8), the log the reference (D9). One
  subject at a time: the sea slugs, then the fish, then the corals.
- **Order.** The sheet's caps raised and both forms read first (D4); then the switches; after a 14-day
  <!-- effort-ok: a waiting window, not an estimate --> window and an Answers backup to pCloud, the stored data
  rewritten once; then the reading of the old form in stored data removed (W3). Old ids arriving later are translated
  on receipt for good (Pierre, 2026-11-27).
- **Proof.** Each player's replayed progress, in each subject, must be identical before and after, the keys mapped,
  on a pseudonymised extract of the log with the pooled statistics frozen (§4). An old device's state saved before the
  switch loses nothing after the rewrite (§4 A10).

## 0. Earlier decisions this note completes

Searched: `docs/ANSWERS.md`, `docs/decisions/`, `docs/reviews/`, `docs/ROADMAP.md`, and REE-256, REE-28, REE-311 and
their comments, with the two studies linked there (study A and study B, "Ids and versions across devices", 2026-11-27,
Google Docs in Drive Reef_ID).

- **Q159 (Pierre, 2026-11-06 13:39), [fish units plan](2026-11-06-fish-units-plan.md) §4.** This is the precedent. The
  fish entries `t01`… became the book's families (`f:Damselfishes`): "the rows already logged rewritten once, and any old
  id the sheet still receives mapped". It was built as #653 (data), #654 (the sheet, v69) and #656 (the switch, v84). The
  machinery is still in `core.js`: `FISH_RENAMED`, `SUBJECTS` `renamed`, `renamedId`, `renameUnits`, `renameLogEntry`;
  in `app.js` `unitsRenamed`, `sync.js` `mergeSubject` and `signIn`; and in `Code.gs` `logAnswers_` and the
  `fishunits` one-shot. This note reuses all of it for every subject.
- **Q406 (Pierre, 2026-11-18)**, "The corals move onto the tree engine, their ids unchanged", is lifted for the ids:
  question (A) of the first version, «oui!» (2026-11-26 17:15 Manila).
- **The prefixes set aside (2026-11-26 17:15 and 17:18 Manila).** On `g:`, `f:`, `s:`: «Pas assez spécifique à mon avis.
  Et si on fini avec 100 matières?»; on short ids: «Globalement c'est une mauvaise pratique d'utiliser des identifiants
  aussi courts». The scheme was redesigned (REE-256, comment of 17:18).
- **(B) the migration (2026-11-26 17:18 Manila), «ok pour les 2».** Re-explained as: step 1, the app and the sheet read
  both ids and a rules version with no rule change replays everyone's progress, checked identical; step 2, after a
  14-day <!-- effort-ok: a waiting window, not an estimate --> window and an Answers backup to pCloud, the log, the
  Reports cells and the saved copies rewritten once. Given after the prefixes were set aside, it applies to the new
  scheme (REE-256, comment of 17:18: "the 11 PRs of #1508, amended by the new scheme").
- **(C) the curation in phase 2:** «Tu me demandes un détail d'implémentation que je ne maitrises pas», the integrator's
  call. **(D) the coral cache tabs renamed and `By genus` retired:** «Oui, et ce sont des détails d'implémentation…».
- **An old device (2026-11-26 17:22 Manila):** «Il faut prévoir ce qu'il se passe si quelqu'un se reconnecte sur son
  app après longtemps, depuis une vieille version». The requirement recorded on REE-256: a device that comes back after
  the window with an old app, old ids in its local progress and its unsent queue, loses nothing; tested with a device
  state saved before the switch.
- **The principle (2026-11-27 ~08:43 Manila, REE-311 point 9), «oui»:** ids `subject:rank:Key`, minted once and frozen;
  the taxon an attribute in a registry that only grows; old ids translated on receipt for good; the sheet's column caps
  raised (the choices cell cut at 200 today); versions as numbers per contract plus dated builds per release. The
  integrator's reading: "in principle"; the spelling and the caps come back as implementation, and anything that changes
  a stored format beyond the principle comes back to him. §2.1 is that implementation; §5 holds what goes beyond it.
- **New since the first version.** The answer contract ([spec/answer.md](../spec/answer.md)) with the Context and
  Offered columns (#1644, script v239; [decision](../decisions/2026-11-27-answers-context-offered-columns.md)): Offered
  holds unit ids, and its caps were sized for this scheme. The replay counts an id once (REE-351). Devices keep
  confirmed answers about 14 days <!-- effort-ok: a retention period, not an estimate --> and send them again to a
  restored sheet (REE-335, #1664; [decision](../decisions/2026-11-27-keep-confirmed-answers.md)). The rules versions are
  now corals 17, fish 9, sea slugs 6 (#1663). The backup runs twice a week (REE-337, #1665).
- **Rules.** W3: migrate the data once, then no permanent dual read; old app versions may break, but no real data may be
  lost (the translation on receipt is the exception Pierre allowed, above). D4: the app never gets ahead of the sheet.
  D5, D6 and D8: rules versions, applied silently, and the leaderboards follow. D9: the log is the reference. A1:
  `curation.json` is Pierre's. D1 and D2: tests and names. S1: a difference between subjects is declared. W27: one open
  PR per sensitive file.

## 1. Inventory: where the subjects' data differ

"Declared" means listed by rule S1's test, `tests/subject-neutral.test.js`: the `FLAGS` (`flat`, `replay`, `offsets`,
`anonBase`, `achFeats`, `admin.autosort`, `admin.csrc`, `admin.target`) and the two `ALLOWED` lines (the first board
subject in `Code.gs` `boardCache_` and `board_`). That test flags a top-level `SUBJECTS` field only when it is `true` for
one subject, and a subject only when it is named in code. An object or a string that differs (`renamed`, `dev`, `admin.cur`,
`unitRank`), or a field a subject lacks (`sheets`), passes it unseen.

Counts are from the files on `main` at `4a1aa353` (a script in the scratchpad, not committed). The amendment's counts
of unit ids (§2.1) are from `3f4d21d0`.

| # | Area | Corals | Fish | Sea slugs | Where; who reads and writes | Declared? |
|---|---|---|---|---|---|---|
| 1 | **Unit ids** | The bare genus name, `Acropora` (66 genera: `data.json` `gen` 39, `x.gen` 27) | `f:<label>` families, from the key's English label (67, `f:Damselfishes`, `f:Anthias`); `g:<Genus>` (239); species units `s:<id>` by common name and `sci:<id>` by scientific name (`s:s091`, `sci:s091`) | `f:<Family>`, scientific names (33, `f:Chromodorididae`); `g:` (78); `sci:s<iNat taxon>` (`sci:s119434`) | `core.js` `LEVELS`, `spUnitId`, `levelOf` (`''` for a coral genus), `sheetIdOf` (a subject with no `sheets` takes any id); `app.js` `GX` (reads `DATA.gen[n]` first, then `TREEU`), `unitName` (`''` "for a coral genus (its id is its name)"), `unameT`, `rankOf`; `Code.gs` `logAnswers_` (the id patterns). Written by the builders (fish, sea slugs) or used as is (the corals' keys). | No. `flat` declares the corals' data layout, not their ids. `levelOf`'s `''` and `unitName`'s `''` are implicit coral cases. |
| 2 | **Old ids still read** | None | `FISH_RENAMED` (`t01` → `f:Damselfishes`, 47 old ids, a `split` table for 3 entries that went to two families), read at every load, at every merge and at logging; the game files are still keyed by the old teaching ids (row 4) | None | `core.js` `renamedId`, `renameUnits`, `renameLogEntry`, `POOLS` (exposure under "the ids its answer log holds"); `app.js` `unitsRenamed`; `sync.js` `mergeSubject`, `signIn`; `Code.gs` `logAnswers_`, the `fishunits` one-shot, `unitUp_` | No (`renamed` is an object, so the test does not see it) |
| 3 | **Content files** | `data.json`, one file that is both the source and the built file. Genera are keyed by name (`gen`, `x.gen`, `course`, `cand`), cross-references are by name (`look`, `lsrc`, `ap`, `apsrc`, `x.leaf`, `x.groups`), and there are three views and no `e`, `sp` or `circle`. Written by `tools/datajson.py` `dump()` and the `apply_*` tools; the instance's layer is `tools/instances/imr/coral.json` | `fish.json`: lists of records with ids (`teach`, `families`, `genera`, `species`), built by `tools/build_fish.py` from `tools/fish_source.json` and the instance's layer | `seaslug.json`: the same lists without `teach`, built by `tools/seaslug_game.py`, which shares no code with `build_fish.py` (audit item 11) | Readers: `app.js` `build` and `treeBuild`, `core.js` `genLooks` and `treeGen`/`treeReplayGen`, the admin, `proto/lab.js`, the tools. The corals' slate rules are names in code: `core.js` `BENTHIC` (Millepora), `BONUS` (5 genera), `slateOf`, `gameOf`, `starRefs` (`n`, `ig`; audit item 5) | `flat` (FLAGS). The names in code are not declared. |
| 4 | **Game data (photos in play)** | Inside `data.json` `gen` `views{wide, medium, macro}`, under the curation (`core.js` `applySlots`) | `fish-game.json` `photos{teaching id: [photo]}` (64 keys `t01`…, not families) and `fish-photos.json` (the first photos, same keys) | `seaslug-game.json` `photos{family id: [photo]}` (33 keys `f:…`) | `core.js` `POOLS` (`slots` and `entries`), `treePhotos` ("{teaching id: [photo]}"), `treeCur`; `Code.gs` `pools_` reads them from `main`. Writers: `tools/fish_game.py`, `tools/fish_photos.py`, `tools/seaslug_game.py` | No. Two tree subjects, two keyings. |
| 5 | **Photo ids** | `<genus>-<view>-<n>`, `<genus>-cand-<n>` | `fish-<species id>-cand-<n>`; flags `i<n>` | `seaslug-<iNat taxon>-cand-<n>` | They key the curation (`quality`, `gf`, `exclude`, `crop`, `seen`, `tags`, `ease`), the photo memory, the pooled statistics' `photos`, the log's Photos column, the R2 objects and `data/suggest.json` | One shape (an opaque string); the values differ. Kept (§2.5). |
| 6 | **Candidates** | `data/cand.json` `cand{Genus: [photo]}` (`tools/datajson.py` `dump_all`, `tools/fetch_local.py`) | `data/fish-cand.json` `{v, cand{s091: [photo]}}` (`tools/fetch_fish.py`) | `data/seaslug-cand.json` `{v, cand{119434: [photo]}}`: the bare iNaturalist taxon, while `seaslug.json` writes `s119434` (`tools/fetch_seaslugs.py`) | Readers: the admin's Candidates, `tools/fish_game.py`, `tools/seaslug_game.py`, `tools/licences.py`. Admin and tools only | No |
| 7 | **Judging records** | `judging/cand/<Genus>.json`; `data/suggest.json` `by{Genus}` (the genus pass) and `cand{photo}`; `judging/manifest.json` `genera{Genus}` | `judging/fish/<s091>.json`; `data/suggest.json` `fish{photo}` | `judging/seaslug/<119434>.json` (bare taxon); `data/suggest.json` `seaslug{photo}` | `tools/judging_cand.py`, `tools/judging_import.py`, `tools/judging_fish.py` (`--subject seaslug`); read by the admin, `tools/fish_game.py`, `tools/seaslug_game.py`. Admin and tools only | No |
| 8 | **Curation keys** | At the top level, mixed with the shared keys: `genera{Genus}` (62), `mont{"A\|B"}` by names (8), the content editor's `content` at the top (its `nodes` by genus name and `pairs` `"A\|B"`; none published yet), and the shared `exclude`, `seen` (`cand:`, `rep:`, `rule:`, `sa:`), `quality`, `gf`, `crop`, `auto`, `flag`, `points`, `reps` | Under `fish`: `genera{f:…}` (28, by ids), `add{photo: species id}`, `tags`, `ease`, `phase`, `seen`, `exclude`, `crop`, `rot`, `auto`, `flag{i<n>}` | `seaslug{flag}` only (its photos in play come from its game file) | `SUBJECTS` `admin.cur` (`''` for "the top level", `fish`, `seaslug`); `core.js` `treeCur` passes the sea slugs' part under the fish's key; `applyCuration`, `contentApply`; `tools/curplay.py`. Written only by the admin's Publish (rule A1) | No. The value `''` hides a different shape (the architecture review: "the subject layout is asymmetric") |
| 9 | **The answer log's columns** | The same 27 columns for every subject (`Code.gs` `LOG`). But in coral rows: Genus shown, Answered, Choices and a duel's Mode hold bare names; Subject and Rank are blank in the oldest rows; Taxon shown and Taxon answered are blank (id = name); Species shown is blank (genus photos) | `f:`, `g:`, `s:`, `sci:` ids, with Taxon shown and Taxon answered filled; a `t01` from an old app is renamed at logging | `g:`, `sci:` ids, with the taxa filled | Readers by position: `Code.gs` `answers_`, `stats_`, `hold_`, `replay_`, `users_`, `live_`; the admin's `ANS`; the tools' `normalise` (`tools/abilityeval.js`, and `memreplay.js`, `realcheck.js`, `rtprep.js`, `fallbackeval.js`, `analyses.js`, `learnsim.js`). The Reports tab's Expected, Answered and Suggested genus hold unit ids too | Partly: "the subject of an unlabelled row" is one meaning of `replay` (FLAGS) |
| 10 | **The progress JSON and its keys** | The keys follow one pattern for every subject (`subjKey`: `reefid-sync-coral-progress`, `-intro`, `-custom`, `-rv`, `-st`, `-reset`, `-start`), and so does the record (`{unit: {ok, ko, streak, conf, off, …}, '~level'}`). In the corals' it is the unit keys that differ (bare), the `conf` and `off` maps inside each record too | Prefixed keys | Prefixed keys | Other stores of coral unit ids: the first-meeting cards (`-intro`), the custom quiz's genera (`-custom`), the pending question (`reefid-pending`), the queues (the account's log, `LOG0`, the anonymous queue), the sign-in record's copies (`SUBJECTS` `base`: `base`/`pending`, `fbase`/`fpending`, `sbase`/`spending`), the pooled statistics kept on the device (`reefid-photo-stats`, `PGD`, `PCONF`; the others' are `reefid-photo-stats-<id>`) and `calibration-set.json` `coral{Genus}` (`tools/calibset.js`). Device-only prefix `SUBJECTS` `dev` (`''`, `fish-`, `seaslug-`). Achievement ids: `met10`, `fmet5`, `ssmet5`; basics feats `_basics`, `_fbasics`, `_sbasics`; the feats `_run`, `_best`, `_hard`, `_cor` exist for the corals only. Readers and writers: `app.js`, `model.js`, `sync.js` `mergeSubject`, `progress.js`, `core.js` `mergeProgress`, `mergeUsers`; `Code.gs` `dataKey_` (`DATA_KEYS_`: the coral progress and reset under their pre-rename names too) | `achFeats` (FLAGS). The rest: no |
| 11 | **The sheet's tabs and replay** | The first path: tabs `Replayed` (`RPL.TAB`) and `Stats`, property `STATS_FOLD`, caches `gen1`, `slate1`, `scale1`, `stats17`, `board14`; the `By genus` tab (its header is the genus names, `scale_`; the board of the first board subject reads it); a request's `rv`, `reset`, `start`; the reply's `replay`, `hold`, `holdIds`; `answerRows_` | `Replayed Fish`, `Stats Fish` (`rplTab_`, `statsTab_`), `STATS_FOLD_fish` (`statsProp_`), `sgen…:fish`, `board14:fish`; `rvs`, `sreset`, `sstart`, `rv_fish`; `replays.fish`, `holds.fish`; `subjRows_` | The same as the fish under its own name | `Code.gs` `replay_`, `replays_`, `subjRpl_`, `rplMake_`, `boardWarm_`, `board_`, `boardUnits_`, `statsFold_`; `sync.js` `replayAdopt`, `replaysAdopt`, `holdAdopt` (one-engine audit 1.3 and 6) | Yes: `replay` (FLAGS) and the two `ALLOWED` board lines |
| 12 | **Rules versions and structure stamps** | `RVS`, `reefid-sync-coral-rv`, `reefid-sync-coral-st` | `FISH_RVS` | `SEASLUG_RVS` | `core.js` `rvsOf`, `rvOf`; one shape for every subject | The same shape for every subject: nothing to declare |

**Summary.**

- **Declared and tracked by REE-28:** the corals' flat data (row 3), their first replay path and tabs (row 11), the
  feats (row 10), the admin's three fields, and the two board lines.
- **Not declared:**
  - the corals' bare ids (row 1), the root of the class REE-249 met;
  - the fish's teaching-id game files and their forwards table (rows 2 and 4);
  - the candidates' and judging keys (rows 6 and 7);
  - the curation's layout (row 8);
  - the coral slate's names in code (row 3).
- **Same shape, different values (§2.9):** the photo ids, the `dev` prefix, the sign-in record's field names, the
  achievement ids and the basics feats.

Found since: the Offered column (#1644) holds unit ids in its items, and the sea slugs' informal species has the one
id that is not letters and digits after its prefix (`s:x:goniobranchus-sp5`; its scientific-name unit is already
`sci:xgoniobranchussp5`).

## 2. The common shape proposed, and the migration of each

### 2.1 Unit ids: `subject:rank:Key`, and the registry

The principle is Pierre's (§0). What follows is its spelling, the integrator's call within it (the integrator's
reading of his «oui» of 2026-11-27: "the spelling and the caps come back as implementation"), with the sources it
follows.

**The spelling.**

| Part | What it is | Values today | Characters, case, length |
| --- | --- | --- | --- |
| subject | The subject's `SUBJECTS` id, the catalogue that minted the unit | `coral`, `fish`, `seaslug` | `[a-z][a-z0-9]*`, lower case, at most 12 |
| rank | The unit's level in its subject's tree, the word `core.js` `LEVELS` gives each level | `family`, `genus`, `species` (a species named by its common name), `sciname` (a species named by its scientific name) | `[a-z][a-z0-9]*`, lower case, at most 10 |
| Key | The unit's own key in its subject, as it was minted, frozen | a coral genus, a fish genus, a sea slug family or genus: its scientific name (`Acropora`, `Naso`, `Chromodorididae`); a fish family: the key's English label as minted on 2026-11-06 (`Damselfishes`, `MoorishIdol`); a fish species: its source id (`s091`); a sea slug species: `s` and its iNaturalist taxon at minting (`s119434`) | `[A-Za-z][A-Za-z0-9]*`, case kept as minted, at most 40 |

The whole id is `<subject>:<rank>:<Key>`, exactly two colons, at most 64 characters. Ids compare exactly (case
counts); no two ids may differ only by case. Examples: `coral:genus:Acropora`, `fish:family:Damselfishes`,
`fish:genus:Naso`, `fish:species:s091`, `fish:sciname:s091`, `seaslug:family:Chromodorididae`,
`seaslug:sciname:s119434`. Phase 2's coral families would be `coral:family:Acroporidae`.

**Measured on `3f4d21d0`** (a read-only script in the scratchpad, not committed): 2,235 units (corals 66 genera; fish
67 families, 239 genera, 670 species in two kinds; sea slugs 33 families, 78 genera, 206 species in two kinds). Spelt
this way: no duplicate, no two ids equal but for case, the longest 33 characters (`seaslug:sciname:xgoniobranchussp5`),
the median 17. No old id is shared by two subjects. Every new id passes today's sheet patterns for a unit and for
Choices (`Code.gs` `logAnswers_`: letters, digits and the colon). One key is not letters and digits: the informal
species `x:goniobranchus-sp5` (with a colon and a hyphen) takes `xgoniobranchussp5`, the key its scientific-name unit
already has.

**Why each choice.**

- **The subject and the rank spelt out.** Pierre's objection to `g:` was that it does not scale («Et si on fini avec
  100 matières?»). With the subject first, an id is unique across any number of subjects by construction; with the rank
  a word, a new level never runs out of letters. This is the compact `prefix:local id` form that keeps local ids unique
  once they leave their context (McMurry et al. 2017, lesson 2 [1]; the W3C CURIE syntax [2]), as WoRMS names its taxa
  `urn:lsid:marinespecies.org:taxname:<AphiaID>` [3].
- **The Key minted once and frozen, the taxon beside it.** A name in an id becomes wrong when the name changes; the
  literature advises meaning in the record, not the id (lesson 4: «favor opaque identifiers and convey meaning in the
  entity's metadata» [1]), and an id that never changes or is reused (lesson 7, «must never be deleted or reassigned» [1];
  RFC 8141 §5 [4]; "Cool URIs don't change" [5]). The Key keeps today's key, so ids stay readable where they are names
  today, and the move is mechanical. It is never derived again: after a revision the Key shows the former name, and the
  registry and the row's Taxon columns show the current one. This is why the fish species keep `s091` rather than a
  name: species names change often (rule S2), and a key from the name would be re-minted at each change.
- **`family` for the fish's families, not `group`.** 56 of the fish's 67 families are exactly one taxonomic family; the
  11 others are subfamilies (Parrotfishes: Scarinae), a genus (Seahorses: *Hippocampus*) or two families (Gobies,
  Lizardfishes, Soapfishes). The rank word names the unit's level in the tree, which the Rank column already logs as
  `family`; whether a unit is a taxon or a teaching group is the registry's attribute, not the id's.
- **`sciname` for the species named by their scientific name.** One species is two units today (`s:s091` and
  `sci:s091`, `core.js` `LEVELS` `cn` and `sci`); the id must keep them apart, in one word, since a hyphen fails
  today's Choices pattern. The Rank column keeps `species` for both (the Offered class already writes `species:sci`).
- **Letters, digits and colons only.** Every pattern of today's script takes them, so an id is never refused by a
  script that has not updated yet, and nothing can start a formula. AIP-122 [6] advises lower case and letters, digits
  and hyphens for resource ids; this scheme keeps the scientific names' capital for readability and the colon as
  separator instead, and holds the rest (a documented format, an upper bound, unique within the system).
- **At most 64 characters.** Twice today's longest; RFC 1034's 63 per label, which AIP-122 follows, is the same order.
  The caps of §2.8 are sized from it.

Rejected: the review's lower-case slug `genus:acropora` (no subject, and names changed by case); opaque ids
(`u7k3m9q2`, RFC 9562 UUIDs): unreadable in the sheet and the admin, against the readable ids REE-256 records as the
aim after his words of 2026-11-26 17:18 (the integrator's summary, not his words); a four-part `fish:species:sci:s091`: more than the `subject:rank:Key` he approved.

**What code may read from an id:** its subject and its rank (they never change: a unit that changes subject or level is
a new unit), through one function (`idParts`, beside `LEVELS`). Never its Key: names, taxa and labels come from the
content and the registry.

**The registry.** One file, `data/units.json`, built by a tool from the content files and the file before it: an entry
per id ever minted, `{id, name, taxon {name, rank, authority, authority id}, since, status, to, old}`. `status` is
`retired` with `to` when a unit is merged into another or split; `old` lists its former ids. The builder never drops an
entry, and a test fails when an entry on `main` is missing: the registry only grows, and a retired id is never given to
another unit. It answers REE-256's description: the unit (the teaching unit), its accepted taxon and authority (an
attribute), two aliases of one taxon (two names on one entry, so a synonym is no wrong answer and a species counts
once), an organisation's own label (an overlay keyed by the unit id in the instance's layer, changing no id). The
photos keep their source observation and rendition in the photo records (§2.5). The fish's `sci` and the sea slugs'
WoRMS and iNaturalist fields fill the taxa; the corals' entries start with the genus name and no authority id, filled
later from sources (rule C2) without changing what IMR's material shows (rule C1).

**The alias tables.** One per subject in `core.js`, append-only, read on receipt for good (§2.2): the rule (a bare
coral genus, then `f:`, `g:`, `s:`, `sci:` to the subject and its rank word) and the exceptions by name (the informal
species). Over today's ids it is one to one, so it has an inverse. An old id is looked up with its subject (a row's
Subject, a copy's or queue entry's subject; blank means coral, as `Code.gs` reads it today). An id already in the new
form passes unchanged, so the translation is idempotent: every old form and the new form are told apart by their shape,
which a test checks on every id.

**The fish's historical ids stay a step of their own** (Codex on this amendment). `FISH_RENAMED` maps the teaching ids
(`t01` → `f:Damselfishes`), several to one, and its `split` entries need the row's species shown, not the id alone. So
it stays where it is, a context-aware step in front (`renameLogEntry` with the row, `renameUnits` with the record), and
its output goes through the subject's table (`t01` → `f:Damselfishes` → `fish:family:Damselfishes`). Neither the
inverse nor the round-trip tests cover it: nothing down-maps to a `t01` id, and the rewrite of §2.2 never meets one
(the 2026-11-06 one-shot already rewrote them).

**Addresses stay as they are, except that the corals take the `coral/` prefix** (amendment of 2026-12-01, REE-256;
Pierre, 13:45: «En alpha on s'en fout de perdre des anciens liens», on keeping the bare ones: «Non !!!!!!!!!! C'est pas la
règle !!!!!!»). A coral genus sheet is `#coral/learn/genus/Acropora`, like `#fish/learn/family/Damselfishes` and
`#seaslug/…`: `SUBJECTS` `hash` is `coral/`, not `''`, and the bare address (`#learn/genus/Acropora`) is read as no
page (rule W3: no alias, no redirect). The rest of this paragraph, written before the amendment, still holds with the
prefix: every subject gets `sheets`, so `routeIn` and `routeOut` translate. `sheets` does not cover the pair pages (Codex on #1508). Today `routeOut` would turn a page key
`cmp-<id>|<id>` into an address with the colons escaped, and `routeIn` passes a pair's parameters through unchanged, so
an old Compare, look-alike or duel bookmark would bring keys no unit answers to. So each switch also translates the
units of a pair page both ways: the name in the address, the id in the page key, an old id or bare name taken as the
unit it names, with round-trip tests on every such route (§4 A9). File names in `judging/` and the candidates keep the
Key alone (§2.6): a colon is not safe in every file system.

### 2.2 The migration of the ids, every subject

**The tables.** §2.1's alias tables, with their inverse (`idDown`, for the waiting window only). One to one over
today's ids, so the inverse round-trips; the fish's `t01` ids go through their own context-aware step first (§2.1). Keys that are not units (`~level`, `_`-feats, an empty "I don't know", the Offered roles and the
typed class) never move.

**Why a rules version per subject carries each switch.** The fish's switch of 2026-11-06 renamed each device's records
at load and relied on `renameUnits` keeping "the busier record" when both ids were present. That is not enough now:

- `core.js` `mergeProgress` adds deltas against the merge baseline (`out.ok = r.ok + l.ok − b.ok`). A baseline under
  one form against copies under the other counts answers twice or drops them. That is why `sync.js` `mergeSubject`
  renames the saved copy and the baseline before merging.
- An old app and a new app on one account would save the two forms in turn. Every subject is replayed under rules
  versions now, and a lost delta would stay until the subject's next rules version.

Each switch adds its subject's rules version (the next `v` of `RVS`, `FISH_RVS` or `SEASLUG_RVS`, `msg: null`, its
`why` "unit ids spelt subject:rank:Key; no rule changes"). The sheet then replays every player's log of that subject
under the new ids; each device adopts the replay once, silently (D5, D6); the boards follow for players who never
reconnect (D8, `boardWarm_`); the log is the reference (D9). This is the path every rules version takes, and it keeps
old and new apps apart without new code:

- an old app refuses a replay newer than its rules (`sync.js` `replayAdoptS`: "Never a version newer than this app's own
  rules");
- a new app that meets a copy saved under an older rules version does not merge it: it takes its version back and
  adopts the replay of the whole log (`sync.js` `mergeSaved`; `docs/spec/sync.md` "Full replay", Adopting).

**One subject at a time: the sea slugs, then the fish, then the corals.** Each switch is one PR on the same five files
(§3). The sea slugs go first: in beta, they are likely the smallest log (a guess; the extract counts it), and the
switch's path is then proved before the main subject's. Each next switch waits for the previous one live and its
check on the extract clean.

**What players see: nothing.** Names, addresses and colours are unchanged. The bars are unchanged too, which §4 must
prove: per subject, the replay under the new ids equals today's replay with its keys mapped, player by player. A player
whose device holds answers the log lacks sees the log's value, as with every rules version (D9); §4 counts those players
before the first switch.

**Old app, old script (D4).** The order in §3 keeps both working:

- The sheet first raises its caps and reads both forms (§3 steps 3-4). A new app sending new ids to that script is
  understood: its rows, its saved copy, its summary and its reports are taken to one internal form.
- A switch merges once step 4's version is at `SHEET_FLOOR` (three days or more after its merge), so no gate code is
  needed (D4 by order); if the floor cannot move, the switch gates on that version.
- During the window the sheet gives an app that does not name the subject as switched (a request field naming the
  subjects an app holds in the new form: `idform`, step 4's PR) its saved copy, its replay, its pooled statistics and
  its hold in the old form. Without it, an old app on an account a new device has moved would show only its own recent
  answers until it updates. Its answers keep landing in the log either way.
- The replay is translated in both directions (Codex on #1508). During a deploy window an updated app can reach the
  previous script, whose rules version is older; an app whose applied version is below it would take that script's
  replay under old keys. So the replay goes in the asker's form too, and, as a second guard, the updated app passes
  every replay record it adopts through the alias table, as `Code.gs` already does for the board.

**An old device after the window (Pierre, 2026-11-26 17:22).** It has an old shell, old ids in its progress, cards,
custom list and pending question, and old ids in its queue, its `reefid-acked` answers (#1664) and, signed out, `LOG0`
and the anonymous queue. Nothing is lost because:

- **the sheet translates on receipt, for good,** every payload that names a unit: the answers (Genus shown, Answered,
  Choices, Mode, Offered), the saved copy and its summary, a report, a page key, a live answer, the answers a device
  sends again after a restore. The fish's `renameLogEntry` at logging becomes this, for every subject;
- **the app moves its own stored keys at start-up** through the same tables, before its first sync (W3's data
  migration), and keeps doing so for an old state found later (recommended; §5's question). The service worker may run the old
  shell once before the new one: what that shell sends is translated by the sheet;
- **its old saved copy cannot overwrite the new one's meaning:** it is translated on receipt, then, being under an
  older rules version, replaced by the replay of the log on the next load (D9), its device-only facts (an exam passed,
  `dd`, `dl`, `ro`, `cor`) kept by `replayedOf` as today.

§4 A10 tests it with a device state saved by a build before the switch, per subject.

**The stored data rewritten once (§3 step 8).** After the window and the backup, one sheet one-shot, for every subject:

- the Answers tab: Genus shown, Answered, Choices, a duel's Mode and the units of Offered, one map per row as `fishunits`
  does; the blank Subject and Rank cells of the oldest coral rows filled with `coral` and `genus`; their blank Taxon
  shown and Taxon answered filled with the genus names;
- the Reports tab's Expected, Answered and Suggested genus;
- every saved copy's unit keys (progress, cards, custom list) and summary (the RAs row's Data, Progress and Review
  first; `RAs` column H), under the lock;
- every subject's Replayed rows dropped (a cache, made again), and the pooled statistics marked dirty so the fold
  rebuilds from row 1 (`statsDirty_`).

It writes only those cells (no Id, no Time, no Scoring, no Context: a row's id form is told by its shape, §2.1), so no
cell turns into a formula and no attempt id moves. It is idempotent by shape, and it runs whenever the stored data holds
an old form, not only once by a `ONCE_` flag: a restore brings a sheet at a new address with a new script (#1664,
BACKUP.md "Restore"), and a backup from before the rewrite then holds old rows, which the one-shot rewrites again.
No journal tab is added: the maps are one to one, so the inverse map undoes the rewrite, and the backup Pierre asked
for is taken first.

Then the reading of the old form in stored data is removed (W3). What stays for good: the translation on receipt, the
alias tables and the registry, and the app's start-up move if Pierre answers §5's question with option 1.

### 2.3 Content files: one tree layout, in a second phase

The common shape is the tree subjects' one: a built file of lists of records with ids (`families`, `genera`, `species`;
`{id, name, …}`), built by one tool from sources plus the instance's layer. The corals reach it when they become a tree
(REE-28 "later, corals as a tree"; Q406: "a detailed plan to him first"):

- a `coral.json` with families and genera;
- `BENTHIC`, `BONUS` and the slate order as data;
- `flat` and `genLooks` retired, so `GX` has one read;
- the two builders' shared code (`build_fish.py` and `seaslug_game.py` share none today).

That is a design note of its own. Until then the content files keep the keys they hold: `data.json` its genus names,
`fish.json` and `seaslug.json` their prefixed ids. The app makes each unit's id when it loads the file (`app.js` `build`
for the corals, `core.js` `treeGen` for the trees), through the alias table, and the sheet does the same (`genLooks`,
`treeGen`). The builders write the new ids into a subject's file only once nothing that reads it still makes the old
ids (§3 step 10, Codex on this amendment): the sheet reads both forms from step 4 (D4 the other way round), but today's
app builds a unit's key straight from the record's id (`core/tree.js` `treeGen`) and reads progress by it, so a file
in the new form fetched by an app before its subject's switch would cut its units off from the player's progress. So
step 10 waits for the clean-up (step 9): every switch live and the window's count of old apps at zero.

### 2.4 Game data: keyed by family id

Common shape: `<subject>-game.json` `photos{family id: [photo]}`, as the sea slugs' file is. The fish's `fish-game.json`
and `fish-photos.json` move from teaching ids (`t01`) to family ids. That takes the last old ids out of the fish's data,
and the forwards table out of `POOLS`. Keyed by the full id once the builders write it (§3 step 10).

The sheet reads these files from `main` (`Code.gs` `pools_`), so this is D4 the other way round: a file the sheet reads
changes shape only after the live script reads the new shape (step 4 reads every keying). The app reads them too
(`core.js` `POOLS`, `treePhotos`), so, as for the content files (§2.3), they are rebuilt by `tools/fish_game.py` and
`tools/fish_photos.py` only in step 10, once no app that reads the old keying is counted. The corals' game file comes
with phase 2. Nobody's progress moves. No
rules version.

### 2.5 Photo ids: kept

Photo ids are opaque, stable keys in every store: the curation, the photo memory, the pooled statistics, the log's
Photos column, the R2 objects, the reports and the judging. One shape already (a string); only their spelling differs
per subject. Renaming them would touch every store and the photo files, for no change anyone sees. Not proposed. A
coral photo's stem names its genus at the time it was added, and a photo moved to another genus keeps it: harmless,
since nothing parses it.

### 2.6 Candidates and judging records: keyed by the unit's Key

Common shape: `data/<subject>-cand.json` `{v, cand{Key: [photo]}}` and `judging/<subject>/<Key>.json`, where the Key is
§2.1's (the subject is the file's, the colon unsafe in a file name):

- the sea slugs: `s119434`, not `119434`. One tool pass rewrites `data/seaslug-cand.json`'s keys and renames the
  `judging/seaslug/` files, and its readers (`tools/fetch_seaslugs.py`, `tools/seaslug_game.py`,
  `tools/judging_fish.py`, the admin) take the new key;
- the corals: their genus names already are their Keys; `data/cand.json` moves out of `data.json`'s layout in phase 2.

Admin and tools only. No player and no sheet is involved, so this is easy to correct and the integrator's call.

### 2.7 Curation keys: read through the alias tables until phase 2

`curation.json` is Pierre's (rule A1): a pull request never writes it, and a bulk curation change is asked first
(AGENTS.md). Through phase 1 it keeps its keys: the corals' part at the top level by genus names, the fish's `genera`
by `f:` ids. The app and the admin read its unit keys through the alias tables. In phase 2 it moves to each subject's
part under its own key (`coral`, `fish`, `seaslug`), keyed by the new ids, with the shared keys (`exclude`, `seen`,
`points`, `reps`) apart, together with the review's question (e) (his decisions apart from the machine's judgements),
as one rewrite the admin prepares as a draft and he publishes. That is question (C) of the first version, the
integrator's call (§0).

### 2.8 The answer log: the same columns, every subject's rows rewritten once, the caps raised

No column moves or is renamed. The columns are read by position, and some by name (`Code.gs` `C('Genus shown')`), so
"Genus shown" keeps its header. The rows' content is rewritten once (§2.2).

**The caps** (Pierre, 2026-11-27: "the sheet's column caps raised"). `Code.gs` `logAnswers_` cuts a value to its cap,
then checks it (`word_`), so a cut id that still looks like an id is stored as a wrong one. Today a unit is cut at 40,
the Mode at 80, the Choices at 200. From §3 step 3:

| Cell | Today | Raised to | Sized from |
| --- | --- | --- | --- |
| Genus shown, Answered; the Reports tab's Expected, Answered, Suggested genus | 40 | 64 | one id at most 64 (§2.1) |
| Choices | 200 | 800 | 12 ids of 64 and their spaces (779); 12 is Offered's cap on items |
| Mode | 80 | 200 | a duel's game, its suffixes and two ids of 64 |
| Offered | 80 per unit, 2,000 a cell | unchanged | already sized for this scheme (#1644) |

A unit value longer than its cap is written blank, never cut. Measured today: 6 choices of the longest id (33) take
203 characters, past the cap of 200 (study B's finding, confirmed in `Code.gs`).

Species shown stays blank for coral rows. Filling it from each photo's `t` is possible but changes what the column
records for the corals; it is not proposed here.

**The record format.** Answers logged in the new form carry record format 2 in their Context (`core.js` `ANS_FMT`;
[spec/answer.md](../spec/answer.md) "Record formats": the unit fields now `subject:rank:Key`). The rewrite does not
touch Context: a rewritten row keeps the format it was logged in, and its ids' form is read from their shape.

### 2.9 The progress JSON: every subject's unit keys moved, the rest kept

Moved at start-up through the alias tables, as the fish's were (`app.js` `unitsRenamed`, `sync.js` `mergeSubject`,
`signIn`), and replaced by the replay (§2.2), in every subject:

- the progress record and its inner `conf` and `off`;
- the first-meeting cards;
- the custom quiz's units;
- the pending question;
- the sign-in record's `base` and `pending` (`fbase`, `fpending`, `sbase`, `spending`);
- the queues (the account's log, `LOG0`, the anonymous queue) and the confirmed answers kept for a restore
  (`reefid-acked`, #1664), read through the alias tables entry by entry.

`reefid-photo-stats` and its subject copies are fetched again under the new ids. `calibration-set.json` is rewritten by
`tools/calibset.js`.

Kept, because they are one shape with different values, and renaming them moves records for nothing anyone sees:
`SUBJECTS` `dev` (the corals' device keys `reefid-hold` against `reefid-fish-hold`), the storage keys themselves
(`reefid-sync-coral-progress` …), the `base` field names, the achievement ids and the basics feats. The coral-only
feats are the audit's step 7 (REE-28), not part of the ids.

### 2.10 The sheet's tabs and replay: one path, under REE-28

The id switch needs no change to the tabs. The rewrite drops every subject's Replayed rows (§2.2), which the trigger
makes again. The corals' first path (`replay`, `hold`, `holdIds`, `Replayed`, `Stats`, `By genus`, `answerRows_`)
becomes one per-subject path in the one-engine audit's step 9 (REE-28): `replays.coral`, `rvs.coral` and `holds.coral`,
with the unprefixed slots kept for old apps until the floor passes them. Then the corals' cache tabs take their
subject's name like the others (`Replayed Corals`, `Stats Corals`) and `By genus` is retired, its rows kept and no
longer written: question (D) of the first version, «Oui» (§0). Until then `By genus` keeps the genus names as its header
(the board reads it through the alias table), so its columns do not move.

## 3. Order of PRs, smallest risk first

Lanes: `core.js` (with its `core/*.js` parts), `tools/sync/Code.gs`, `sync.js`, `model.js` and `app.js` take one open PR
at a time each (rule W27). Every `core.js` change is a sheet release (D3: a changes file, `VERSION` assigned at merge).
REE-28's other steps on those files queue with these. Each PR gets its estimate from `tools/effort.py` when it is
planned.

| Step | PR | Files (lanes) | Sheet release | Waits for | Players see | Proof |
|---|---|---|---|---|---|---|
| 0 | This note and its amendment | `docs/reviews/` | No | Nothing | No | `tests/docs.test.js` |
| 1 | **The app reads every unit through its record.** No code reads `DATA.gen[n]` with a unit id, uses a unit id as a name, or tests an id's prefix outside `LEVELS`/`levelOf` (the REE-249 class): names via `GX(n)`, `unameT`, the record's `name`. A harness builds every subject's units under a throw-away spelling and plays the quiz, duels, Find the X, Learn, My progress and the admin's views, and fails on any miss. No id changes | `app.js`, `model.js`, `quiz.js`, `learn.js`, `progress.js`, `home.js`, `proto/lab.js`, `admin*.js`; `tools/learnsim.js` (cut in two if `app.js` and `model.js` are busy: REE-64) | No | Nothing | No | The harness; every existing test unchanged |
| 2 | **The id contract and the registry, dormant.** `core/` part: `idParts`, the alias tables and `idUp`/`idDown` (§2.1); `data/units.json` and its builder; nothing calls them yet | `core.js` (a new part), `tools/`, `data/units.json` | Yes (no behaviour change) | Nothing | No | §4 A1, A12 |
| 3 | **The caps raised** (§2.8): units 64, Choices 800, Mode 200, the Reports cells 64; an over-long unit written blank, never cut | `Code.gs` | Yes | Nothing | No | §4 A3 (caps) |
| 4 | **The sheet reads both forms.** Every payload (§2.2) through `idUp` to one internal form, the old one for now; the content files it reads from `main` in either form; the request field naming the subjects an app holds in the new form, and the replies that carry unit keys (saved copy, replay, pooled statistics, hold, board units) in the asker's form. Current apps get byte-identical replies | `core.js`, `Code.gs` | Yes | Steps 2, 3 | No | §4 A2-A4 |
| 5 | **The admin and the tools read both forms** (idempotent: each row through `renameLogEntry`, each record through `renameUnits`, now on the alias tables) | `admin*.js`, `analysis.js`, `tools/analyses.js`, `tools/abilityeval.js` `normalise` and its users, `tools/calibset.js` | No | Step 2 | No | Their tests on mixed fixtures |
| 6a | **The sea slugs' switch.** `SUBJECTS` `renamed` (the alias table) and `sheets`; its `SEASLUG_RVS` entry; its units in the new form in the app; the device's stores moved at start-up (§2.9) and every adopted replay record through `idUp`; the pair pages' routes (§2.1); the request names the subject; `Code.gs` computes and replays the subject in the new form (in the old one for an app that does not name it); record format 2 for its answers | `core.js`, `Code.gs`, `app.js`, `sync.js`, `model.js` (alone on all five) | Yes | Step 4's version at `SHEET_FLOOR`; steps 1 and 5 merged | No (proved) | §4 A3-A7, A9-A11 and B1-B4 for the subject, before the merge |
| 6b | **The fish's switch**, as 6a (`FISH_RENAMED` chained in front of its table; `FISH_RVS`) | As 6a | Yes | 6a live and its check on a fresh extract clean | No (proved) | As 6a |
| 6c | **The corals' switch**, as 6a (`RVS`; `levelOf`'s `''` and `unitName`'s coral case no longer reached; `calibration-set.json` rewritten) | As 6a | Yes | 6b live and its check clean | No (proved) | As 6a |
| 7 | **The waiting window.** The sheet counts the requests that do not name a switched subject (as `oldApp_` counts those without `av`), from 6c live | Nothing to merge | No | 6c live | No | The count stays at zero for 14 days <!-- effort-ok: a waiting window, not an estimate --> |
| 8 | **Backup, then the stored data rewritten once.** The Answers tab copied to pCloud and the backup run and checked first; then the one-shot `unitids` (§2.2) on every subject: Answers, Reports, saved copies and summaries, Replayed rows dropped, the statistics rebuilt; run again whenever stored data holds an old form | `core.js`, `Code.gs` | Yes | Step 7; Pierre's (B) (§0) | No | §4 A8, A11, B5; the Deploy log's counts; a fresh extract with no old form |
| 9 | **Clean-up** (W3): the reading of the old form in stored data removed (the sheet's readers, the admin's and the tools' dual reads), with `idDown` and the request field's down-map. Kept for good: `idUp` on every payload received, the alias tables and the registry, and the app's start-up move as §5's answer says | `Code.gs`, `core.js`, `sync.js`, `admin*.js`, `tools/` | Yes | Step 8 and the fresh extract | No | The S1 test (no coral case left in `levelOf`, `unitName`, `GX`); §4 A10 still passes |
| 10 | **Content and tool files in the new form**: the builders write the new ids (`fish.json`, `seaslug.json`); the fish's game files by family id (§2.4); the sea slugs' candidates and judging by Key (§2.6) | `tools/`, the data files, then the admin | No (step 4 reads both) | Step 9 (every app switch live, no old app counted: §2.3) | No | `POOLS` and `treePhotos` give the same units and photos from both keyings; the admin's Candidates and the judging tools on the renamed files |
| 11 | **One replay path (REE-28 step 9) and question (D)**: the corals' cache tabs renamed, `By genus` retired | `Code.gs`, `sync.js` | Yes | Step 9 | No | The board's %, each subject's hold, unchanged |
| 12 | **Phase 2: the corals as a tree** (§2.3, §2.7; Q406's plan): its own design note first | — | — | Steps 1-9 | — | — |

Steps 1 to 5 change nothing for any player or any device, and each can be reverted on its own. Steps 6a-6c are the only
ones that move records, each through the rules-version path, one subject at a time; before step 8 each can be reverted
too, since the sheet still stores the old form. Step 8 is the only irreversible one by code: it rewrites the sheet's
rows and saved copies after the backup, and its inverse map undoes it.

**Step 6b, as built (2026-12-02; [record](../decisions/2026-12-02-fish-id-switch.md)).** The fish's switch is 6a's, one field
(`SUBJECTS` fish `renamed.scheme`) and `FISH_RVS` 11, with what is the fish's own: the IMR entries (`t01`…) stay in front of the
scheme's table (`unitIn`), and after a device has moved its ids nothing of an old form is read from it, the entry table's
answer included (6a's "reads the entry table alone" was written when no switched subject had an entry table); the surprise
cards met (`wink`, keyed by unit) join the stores the move and the saved copy's translation cover. Its closing scan
(`tests/idswitchfish.test.js`) runs the move over a device holding every kind of record and asserts no old fish id is left,
and lists every per-subject store the sign-out clears, so a new store of unit ids fails there. Step 6b waits, per the
table, for 6a live and its check on a fresh extract clean: the integrator confirms both before the merge.

**Step 6c, as built (2026-12-03; [record](../decisions/2026-12-03-corals-id-switch.md)).** The corals' switch is 6a's, one field
(`SUBJECTS` coral `renamed.scheme`) and `RVS` 18, with what is the corals' own: their old ids are bare names, so a flat
subject's alias table takes only a capitalised word for a unit (a mode's `quiz|c|d`, a role or a feat is never one), and
their content files, which hold bare names no colon tells from the text around them, are read by their own names
(`idsFlat`, `idsFlatCur`; each genus record gains its `name`), the files themselves keeping the names until step 10. The
sheet's first path is covered the same way: the corals' caches (`gen1`, `slate1`, `scale1`, the statistics' `stats17`) are
keyed apart (`ckey_`), the summary's genera are the corals' (`sumSubj_`), the `By genus` tab keeps its names as its header,
and `calibration-set.json` is rewritten by `tools/calibset.js` in the scheme. Its closing scan
(`tests/idswitchcoral.test.js`) runs the move over a device holding every kind of record the corals keep (the queues with
every suffix of a mode, a typed answer and its names, the sign-in record under both key names, the plain pooled statistics,
the pending questions) and asserts no bare genus name is left, with the other two subjects' stores byte for byte;
`tests/idswitchsheet.test.js` (then `idswitchcoralsheet`) runs the script with the corals' switch off and on, and lists every place a genus name is
met in `data.json`. Step 6c waits, per the table, for 6b live and its check clean: the integrator runs the §4 B checks
(`tools/studies/ree256/`) on a fresh extract once v256 serves, before the merge.

## 4. Tests that prove nothing is lost

Rule D1: no test reaches the real sheet. Rule D2: real names never enter the repository.

**A. In the repository (CI, synthetic data, the in-memory sheet of `tests/sync.test.js` and `tests/gas.js`):**

1. **The id contract.** Every unit of every subject (and every id `look`, `lsrc`, `mont`, `calibration-set.json`,
   `BONUS`, `BENTHIC`, the fish's look-alikes and pairs name) has one id that matches §2.1: two colons, the subject and
   the rank known, the Key `[A-Za-z][A-Za-z0-9]*`, at most 64 characters. No duplicate, none equal but for case. Each
   subject's alias table is one to one over today's ids and its inverse round-trips on them; every old form and the new
   form are told apart by shape; `idUp` is idempotent. Apart: the fish's `t01` rows and records (a split entry
   included, decided by the species shown) reach the right new id through `FISH_RENAMED` then the table, and no
   inverse is asked of them.
2. `renameUnits` and its inverse on progress records of every subject (with `conf`, `off`, `~level`, the feats) and on
   the cards seen: identity after a round trip; non-unit keys untouched.
3. **Steps 3 and 4 are dormant.** Every existing sync test passes unchanged; a request that names no switched subject
   gets byte-identical replies. The caps: a duel's Mode with two 64-character ids and 12 choices of 64 characters are
   stored whole; a 65-character unit is written blank, never cut. A fake app naming a subject gets the same content in
   the new form (its saved copy, its replay, its statistics, its hold), and its rows, copy and summary are stored as an
   old app's would be. The deploy window: an app of a switch with an applied version below the previous script's gets
   its replay in the new form; fed one in the old form, it maps it before adopting.
4. `renameLogEntry` on rows of every subject: a duel's Mode `quiz-duel|A|B`, Choices, the units of Offered (and its
   `r` class untouched), a typed answer (`|t`: Answered is the unit read, Choices empty), "I don't know" (empty), a
   live answer, a surprise card's row (untouched).
5. **The replay, per subject.** `replayProgress` on a multi-player synthetic log, (i) old form and mapped after, and
   (ii) mapped rows, and (iii) a log mixing both forms at random: the same records, `~level`, abilities, %, learned
   marks and `lm`. Rows of every era (without Subject, without a scoring record, without Context), with the pooled
   statistics frozen (study B: rows from before the scoring record replay with today's statistics).
6. Mixed apps on one account through each switch: an old app and a new app saving and loading in turn, a sign-in merge,
   an anonymous claim, a reply lost and its answers resent. The end state equals the replay of the log (D9), and no
   answer is counted twice or dropped.
7. The structure stamp (`reefid-sync-<subject>-st`) is unchanged by a switch, or changes once with the same replay
   (a wave with nothing to move). The board's %, the `By genus` cells and each subject's hold are unchanged.
8. Step 8's one-shot: idempotent (run twice); only the id cells written (Id, Time, Scoring and Context untouched), so no
   cell turns into a formula (as #654's Codex finding); the Reports cells; the summaries; the Replayed rows dropped;
   `statsDirty_` set; the inverse map restores the cells it wrote.
9. Addresses: every page key and address of every subject round-trips through `routeOut` and `routeIn`, the unit
   sheets and the pair pages (Compare, the look-alike pairs, the duels) included. An address of today opens the same
   page after the switch.
10. **An old device after the window (Pierre, 2026-11-26 17:22).** Per subject, a device state saved by a build from
    before the switch (a committed fixture of its storage: progress with `conf` and `off`, cards, custom list, pending
    question, sign-in copies, the account's queue, `reefid-acked`, `LOG0` and the anonymous queue, all with old ids, and
    device-only facts: an exam passed, `dd`, `ro`, `cor`). Loaded by today's build after steps 8 and 9 against the
    in-memory sheet after the rewrite: every queued answer logged once under the new ids; the device-only facts kept;
    the adopted replay equal to the log's; no old key left in storage. And the old build's own sends (its queue and its
    saved copy, in the old form) to that sheet: every answer logged and translated, the copy translated and then
    replaced by the replay. Nothing lost.
11. **A restore across the rewrite.** A backup from before step 8, restored at a new address after step 9 (#1664): the
    one-shot runs again and leaves no old form; the answers devices send again (`reefid-acked`, old or new form) are
    logged once (the id dedupe, REE-351); the replay equals the one before the restore.
12. **The registry** (REE-256's description). It only grows (an entry on `main` missing fails); a retired id is never
    reused. Two aliases of one taxon and an organisation's label: no id changes, progress replays identical, and the
    species coverage counts each taxon once. A historical export (rows of every era, old and new forms) reads back to
    the same units.

**B. On a pseudonymised extract of the real log (read-only, outside the repository).** The integrator exports the
Answers tab and the saved copies through the read-only connector, replaces each name with a pseudonym (P1, P2…, the
mapping kept outside the repository), and keeps the files in a scratch folder deleted after use (rule D2; a real-data
check under rule L12). A script committed without data (for example under `tools/studies/ree256/`) runs, for every
player and every subject, with the pooled statistics frozen at the extract's (so only the ids differ):

1. **The replay.** Today's replay of the rows with its keys mapped, against the switched sheet's replay of the same
   rows. Deep equality per unit and for `~level`; the same %, level, learned set and achievements derived from them.
   Any difference stops the switch: it is a bug, not a rules version.
2. **The subjects not yet switched.** Their replays byte for byte unchanged.
3. **The pooled statistics** (`stats_`, per subject): `photos`, `gd`, `conf`, `mem`, `fmt` equal after the key mapping.
   The hold of each subject equal. The board's order and % equal.
4. **The saved copies.** Each copy's unit keys are either a table entry or a known non-unit key (the list of unknown
   keys is empty), and no logged unit id is unknown to the alias tables (study B: an unknown id makes a silent record).
   Also counted: the players whose saved copy differs from today's replay of their log, those whose bars any rules
   version would already move (D9); and the rows per subject, which confirm or correct the order of the switches.
5. **Step 8's one-shot.** Its row function on the extract gives rows whose replay equals 1's. After it runs on the
   sheet, a fresh extract holds no old form, and the Deploy log's counts are read.

## 5. Questions for Pierre

Unnumbered here: the integrator numbers the ones that pass the two tests (AGENTS.md "Working mode").

Checked first against `docs/ANSWERS.md`, the decision records and REE-256's and REE-311's comments; these are covered and
are not asked again:

| Point | Covered by |
| --- | --- |
| The spelling, the rank words, the Key per subject, the caps (§2.1, §2.8) | The principle, 2026-11-27 ~08:43 («oui»), the integrator's reading: implementation |
| The registry and its file (§2.1) | The same principle ("the taxon an attribute in a registry that only grows") |
| Every subject migrating, fish and sea slugs included | The same principle (`subject:rank:Key` for every unit) |
| A rules version per subject with no rule change; the 14-day <!-- effort-ok: a waiting window, not an estimate --> window, the backup to pCloud, then the log, the Reports cells and the saved copies rewritten once, every subject's rows included | (B), 2026-11-26 17:18 («ok pour les 2»), given for the new scheme |
| The sheet translating old ids on receipt, for good | The principle, 2026-11-27 ~08:43 |
| The corals' curation keyed by names until phase 2; the fish's read through the alias tables | (C), 2026-11-26 17:15: the integrator's call |
| The coral cache tabs renamed, `By genus` retired | (D), 2026-11-26 17:15: «Oui» |
| Devices keeping confirmed answers about 14 days <!-- effort-ok: a retention period, not an estimate --> | REE-335, 2026-11-27 ~08:43 («ok») |
| The order of the PRs, one subject at a time, the tests | The integrator's call (AGENTS.md "Easy to correct": implementation details) |

**The one question beyond his answers:**

- **The app's own move of old ids, kept for good (rule W3).** W3 says: migrate the data once, then "no permanent dual
  read". Your «oui» of 2026-11-27 keeps one exception: the sheet translates old ids on receipt for good. Your words of
  2026-11-26 17:22 ask that a device coming back late with an old app loses nothing. The sheet's translation covers what
  the device sends. It does not cover what the device keeps for itself: when the new app starts before the old one has
  synced, an exam passed, the cards seen or the custom list exist only in its storage, under old ids. So the app also
  moves its own stored ids at every start, through the same tables (a few lines, the same function as the sheet's).
  Options:
  1. Both for good: the sheet translates what it receives and the app moves what it finds in its storage, with no end
     date.
  2. The sheet only: an app that starts before syncing drops those device-only facts (the answers are never lost: they
     are in its queue).
  3. The app's move kept for a set time (for example until the next foundation milestone), then removed.

  *Recommendation:* 1. It is the same table and function as the translation you approved, it costs nothing to keep,
  and it is the only way a phone left in a drawer for months loses nothing.

  **Answered, then changed (Pierre, 2026-12-01; [docs/ANSWERS.md](../ANSWERS.md); REE-369).** 13:15 Manila: «ok», to
  option 1, both for good. 13:48 Manila: «oui», to the option that follows rule W3, which replaces it: the app moves the
  ids stored on the device **once**, at start-up, through the alias tables, marks it done and never reads the old form
  again (a one-time migration like `migrateRoutes`, no permanent dual read on the device); the sheet still translates
  the old ids it receives, for good (2026-11-27). So §2.2's "keeps doing so for an old state found later" and step 9's
  "the app's start-up move kept for good" do not hold: step 9 keeps `idUp` on every payload the sheet receives, the alias
  tables and the registry; the device's move runs once per subject (its marker kept on the device).

**Not asked now** (it blocks nothing in this plan): what a player's progress does when two units are merged or one is
split later (a genus revised, a family regrouped). The registry records it (`retired`, `to`), and the fish's split
entries of 2026-11-06 (Q159) mapped the rows by the species shown. It moves players' progress, so it comes to him with
the first real case.

## 6. What was checked and how, what was not (rule W11)

**Checked.**

- Read for the first version: REE-256, REE-28 and its comment of 2026-11-23; the
  [one-engine audit](2026-11-19-one-engine-audit.md); the [architecture review](2026-11-18-architecture-code-review.md)'s
  ids and layout sections and its questions; the [fish units plan](2026-11-06-fish-units-plan.md) §4; the
  [sheet overlay design](2026-11-14-sheet-overlay-design.md)'s node ids; `docs/ANSWERS.md` (Q159 context, Q406, S1's
  wording), `docs/decisions/2026-11-18-architecture-steps-3-4.md`; rules S1, D1-D9, W3, W27, A1; `docs/spec/data.md`,
  `subjects.md`, `sync.md`, `storage.md`; `tests/subject-neutral.test.js`; in the code, the functions §1 names.
- Read for the amendment: REE-256 and its seven comments (Pierre's answers of 2026-11-26 17:15, 17:18 and 17:22, the
  principle of 2026-11-27 ~08:43); REE-311 and its nine comments, with study A and study B (Google Docs, read through
  the Drive connector); `docs/ANSWERS.md` 2026-11-26 to 2026-11-30; the decision records of 2026-11-26 to 2026-11-30;
  `docs/spec/answer.md` (Context, Offered, record formats, the acknowledgement); rules W3, D1-D9, S1, A1, W27;
  `tools/sync/Code.gs` `logAnswers_` (its patterns and caps, `word_`), `LOG`, `REP`, `HEAD`; `core/tree.js` `LEVELS`,
  `spUnitId`, `levelOf`; `core/subjects.js` `SUBJECTS`; `core/rules.js` (the rules versions, `ANS_FMT`);
  `core/ability.js` `scoreRec` (no unit id in the scoring record); `sync.js` `ACKED`, `syncSummary`.
- Measured on `3f4d21d0` with two read-only scripts in the scratchpad (not committed): the 2,235 unit ids of
  `data.json`, `fish.json` and `seaslug.json`, their new spelling, lengths, duplicates, case collisions, keys outside
  letters and digits, the patterns of `logAnswers_`, the Choices and Mode lengths; the fish families against their
  `sci` field (56 of 67 one family).
- Public sources, read 2026-11-30 with public query terms only (rules C2, C7): [1] to [6] below, and iNaturalist's
  "How Taxon Changes work" page (a taxon can be swapped, merged or split, which is why an outside taxon id is an
  attribute, not our Key's meaning).

**Not checked.**

- The real sheet (never read here). How many rows each subject has, how many saved copies and old-app requests, and
  whether the log holds an id the alias tables do not know, are for the extract (§4 B4).
- Every reader of a unit id in the app's, the admin's and the Lab's files and in `tools/` (counted by grep for the first
  version only). Step 1's harness is meant to find them mechanically, for every subject now.
- The Events, Pages and live-game tabs: whether they hold unit ids (the live game's questions; a page key). Step 4 lists
  them. Page keys follow the addresses, which keep names.
- Whether the sheet stores an old app's saved copy over a newer one's revision today (study A left it as a guess);
  §4 A10 tests the outcome either way.
- The size cost of longer ids on a phone: study B measured +17% and +24% on a synthetic progress record (a wider
  history than a real player's). Step 2 measures it on a realistic one before step 6a.

**Guesses (labelled):**

- The sea slugs have the smallest log of the three subjects, so they go first (§4 B4 counts it).
- The 14-day <!-- effort-ok: a waiting window, not an estimate --> window is enough. The service worker updates an app
  at its next opening; a device left closed longer is the case §2.2 and §4 A10 cover.
- The structure stamp does not change with the ids, because it is computed from the curation's pair keys, which stay
  as they are in phase 1. §4 A7 must confirm it.
- Line references are to function names; their line numbers move.

**Sources.**

1. J. A. McMurry et al., "Identifiers for the 21st century: How to design, provision, and reuse persistent identifiers
   to maximize utility and impact of life science data", PLOS Biology 15(6): e2001414, 2017, lessons 2, 4 and 7:
   <https://doi.org/10.1371/journal.pbio.2001414>
2. W3C, "CURIE Syntax 1.0", Working Group Note, 2010 (a compact `prefix:reference` form):
   <https://www.w3.org/TR/curie/>
3. WoRMS, web service page: its LSIDs, `urn:lsid:marinespecies.org:taxname:<AphiaID>`:
   <https://www.marinespecies.org/aphia.php?p=webservice>
4. RFC 8141, "Uniform Resource Names (URNs)", §2.1 (the namespace id case-insensitive), §3.1 (the rest compared
   case-sensitively), §5 (a name "never reassigned to a different resource"): <https://www.rfc-editor.org/rfc/rfc8141>
5. T. Berners-Lee, "Cool URIs don't change", W3C, 1998 (leave out of a name what may change, subject labels included):
   <https://www.w3.org/Provider/Style/URI>
6. Google, AIP-122 "Resource names" (documented formats, lower case, RFC 1034's letters, digits and hyphens, unique
   within the API): <https://google.aip.dev/122>
