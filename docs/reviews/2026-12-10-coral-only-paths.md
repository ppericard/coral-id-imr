# Every coral-only path, one by one: what differs, what the user sees, and the plan to remove them (REE-448, 2026-12-10)

**Status: a read-only study. Nothing is built or changed in the app, the admin, the core, the sheet or the tools.** It
answers REE-448 for Linear REE-416 ("The corals become a tree subject"). It folds in what REE-416's audit of
2026-12-09, REE-421's area 3 report and REE-420 study A §1 already listed, and adds what they did not: one row per fork,
with what each side does, what Pierre or the players see differently, its source and its verdict. The photo rules
(`best`, `alt`, Poor, the sure rule, the run) stay with REE-420 and REE-422; their rows here only point there.

Labels (rule W11): **[code]** read at the file and line named, on `origin/main` `dfb87b54`; **[shown]** seen on the
admin demo (`admin.html?demo`) at 1280 px, corals beside fish (the screenshots are listed in part 6); **[measured]**
counted by a probe script over the files named in part 0; **[guess]** my reading, which can be wrong.

## Pierre's words

- 2026-12-10 09:13, on Photos › Photo stats › Overview (fish: "26669 photos in play, 25272 observations in play, 67
  families in play"; corals: "1905 photos in play, 1345 colonies in play, 45 genera in play"): «Observations vs
  Colonies & Genera......... On n'a jamais fini non plus d'homogénéiser l'admin. On a identifié toutes les "vieux
  codes" de la partie Coraux qui sont différents du reste?» A question.
- 2026-12-09 20:55: «les coraux, c'est aussi un sujet en arbre». 20:56: «j'avais déjà demandé … d'unifier complètement
  la partie admin … ça fait partie des choses qui n'ont jamais été faites».
- 2026-11-20 05:53, decided (decision record `2026-11-20-one-admin-every-subject`): «l'admin doit être le même ou presque
  le même pour l'ensemble des matières … un admin qui ensuite est adapté pour chacune des matières».
- 2026-11-23 21:31: «je suis d'accord pour réécrire des données à partir du moment où on vise à homogénéiser et à rendre
  plus simple l'ensemble» (docs/ANSWERS.md; applied to REE-256). A general agreement, not an OK for one format.
- 2026-12-10 06:36 (relayed in REE-420 study A): one module per rule, called by every tool.

## Summary

- **The answer to his question: now yes.** On `dfb87b54` there are **126 forks** where the corals take a path of their
  own (parts 2 and 3). Each row names its file and line, what each side does, what is seen differently, its source and
  its verdict. **107 are merged** into the shared path, driven by the subject's data; **19 stay declared exceptions**
  (rule S1), and 5 merges keep one part as one. These come to 16 named exceptions, each with its reason and the test
  that should hold it (part 4).
- **What the user sees differently.** In the admin, 67 of the forks show something different: words (Colonies against
  Observations, "full" against "at target", two help texts per page), controls (source tabs against All | Checks,
  Good/Fair/Poor against ease 5 to 1, + Colony/+ Close-up/+ Corallites against + Add, "✓ Done" against "Done"),
  numbers from different sources (the sheet's photo ratings against the answer log), and pages one side has and the
  other does not (Retest, the full-cell replace page, Light and Cover proposals, Coverage › Sheets & ID Key, To
  review on a journey). Players see 14 differences: content and declared choices (the sheet's sections, the corallites
  hint, the IMR groups, the mystery tiles) and the photo rule REE-422 already decided. Two steps of the plan change what
  they see (part 5); the others do not.
- **Colony and observation are one concept under two names.** The text of rule L3, written from Pierre's answers of
  2026-11-06 (Q187-Q190), says it: "a colony (fish: an observation) counts as seen whatever view or photo of it was
  shown". Both count distinct iNaturalist observations (and, for the corals, each lecture photo). The word comes from
  one place, `SUBJECTS` `admin.obs`, which the tree subjects already declare and the corals do not: the corals'
  Overview builder writes `'Colonies'` itself (`admin.js:9956`). **"Genera" against "families" is not a fork**: it is each subject's unit, and
  both builders print it; the corals' builder writes `'genus'`/`'genera'` itself instead of reading `S.one`/`S.many`,
  which hold the same words.
- **The plan** (part 5): one wording step now; then the data, REE-160's four parts, each a format Pierre approves
  first; then one PR per lane, each removing its coral builder and lowering the S1 ratchet. Of 19 steps, players see a
  change in two: D-c (the draw's prior gains an ease term for corals, checked on the real log first) and step 6 (the
  photos REE-422 already decided). In the admin most steps make words and controls uniform. The largest risk is in
  two data steps, `data.json` as a tree file and the curation's coral part, because the sheet's replay reads both (a
  sheet version each).

## 0. How the forks were found

1. **The sites named before**: REE-416's description and comment (#1860's file:lines), REE-421 area 3 (F1-F26) and
   area 2 and 4 where they touch the corals, REE-420 study A §1 rows 1-21, the one-engine study's Dup-1 to Dup-21
   ([2026-11-19-admin-one-engine.md](2026-11-19-admin-one-engine.md) §3), and the S1 tests' lists
   (`tests/subject-neutral.test.js` `FLAGS`, `ALLOWED`; `tests/subject-neutral-admin.test.js` `PROXIES`, `NAMES`).
   Each was re-read at its current line; several moved since those audits.
2. **The rest, by search** [measured]: a probe over `admin*.js`, `app.js`, `learn.js`, `quiz.js`, `model.js`,
   `progress.js`, `sync.js`, `autosort.js`, `analysis.js`, `home.js`, `reports.js`, the other app scripts, `core/*`,
   `tools/sync/src/*.gs` and `proto/*.js`, for `.flat`/`treeShape`, `.replay`/`replaySubject`, `.offsets`,
   `.anonBase`, `.achFeats`, `.sheets`, `.admin.cur`/`TK`, `S.rank`/`rank: 'family'`, `FISHS`/`FISHA`/`FISHC`,
   `DATA.gen`/`imrg`/`key`/`cmp`, `PHOTOS`, `TREES`/`treeOf`, `*_BUILD`, `fishLoad`/`unitRead`/`unitAdmin`, `UNITS`,
   `data.json`, and the coral words (colony, genera, corallites, growth form). It found 664 non-comment lines on the
   shape proxies and 589 with a coral word. Each line was read in its function; a line on the tree side that only reads
   its own state (most `FISHC` reads inside the tree builders) is not a fork. The rest were grouped into fork sites:
   one row per decision, with the line where the path splits.
3. **The tools** by their input files: `data.json`, `data/cand.json` and `data/suggest.json` `cand` against
   `fish.json`, `seaslug.json` and their candidate and game files.
4. **What is seen**: the admin demo at 1280 px, every page of part 6 for the corals and the fish, with its text dumped
   and compared.

**Not covered** (part 7): `proto/*.js` (the Lab, outside the brief's list) is counted only where a shared page reads it;
the demo's own data (`admin-demo.js`) is one row; the sea slugs' admin was not opened (their pages follow the fish's).

## 1. Words: one concept, one place

| Word | Corals | Tree subjects | One concept? | Where it should come from |
| --- | --- | --- | --- | --- |
| Colony / Observation | `admin.js:9956` `obs: 'Colonies'`; Coverage's legend `aria-label="Colonies"` (`:10454`); Where to look's column (`:13258`); the Candidates' replace page ("colonies in the games", `:8139`) | `SUBJECTS` `admin.obs: 'Observations'` (`core/subjects.js:552`, `:771`), read by `pstatsFish` (`admin.js:10102`) | **Yes** (rule L3) | `SUBJECTS` `admin.obs`, declared for the corals too |
| Unit: genus, family | `'genus'`, `'genera'` written in `pstatsCoral` (`:9954-9955`), `TREE_BUILD.flat` (`:3013`, `:3021`), `CAND` help | `S.one`, `S.many` | No: two units | `S.one`, `S.many` (the corals hold `genus`, `genera`) |
| The unit's page link | "Open genus" (`genusHref`, `:1787`) | "Open family" (`famHref`, `:6494`) | Yes | the unit's rank |
| Enough photos | "full" (a genus × view at 40 colonies, `:22`) | "at target" (`autosort.js` `treeTarget`) | Yes: the cell or the unit has what it needs | one rule, its numbers per subject (row C3) |
| Done on a tile | "✓ Done" (`TILE_BUILD.flat`, `:6660`) | "Done" (`:6640`) | Yes | one tile |
| The sheet word | "Genus sheets" (`admin-visits.js:29`) | "Sheets" | Yes | `S.one` + " sheets" |
| Photo rated or answered | "the 248 rated" (sheet's photo ratings) | "the 48 answered" (answer log) | Two sources (row S5) | one source per subject |

## 2. The inventory, by lane

Columns: **Where** (file:line on `dfb87b54`); **Corals** and **Tree** (fish and sea slugs) say what each side does;
**Seen** says what Pierre (admin) or the players see differently, "—" when nothing; **Source**: the dated decision
found with `python3 tools/asked.py`, or "none found"; **Verdict**: *merge* (one path driven by the subject's data) or
*exception* (S1, part 4). "REE-420" in Source means the photo rule is that issue's; this study does not judge it.

### 2.1 Data (REE-160): 4 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| D1 | `core/rules.js:662` `curPart`; `core/content.js:147,154`; `core/tree.js:845,1379,1766-1771`; `admin-content.js:52,232,451`; `tools/sync/src/replay.gs:345` | `curation.json` top level (`admin.cur ''`): the part is "every key but the other subjects'" | `curation.json[S.admin.cur]` | — | REE-160 (a), not proposed; 2026-11-23 21:31 (general) | merge (step D-a) |
| D2 | `data.json` (and `app.js:4728`, `replay.gs:63,199`, `tools/datajson.py`) | a flat file keyed by name: `gen`, `x.gen`, `course`, `imrg`, `key`, `cmp` | `fish.json`, `seaslug.json`: a tree of ids, ranks, circles | — | REE-160 (b); Tree tab row (Q339-Q341, 2026-11-13: "each subject builds its own tree") | merge (step D-b) |
| D3 | `quality` in `curation.json`, `quality.json` (`tools/photo_quality.py`) | quality Good/Fair/Poor (1-3), plus an automatic quality | judged ease 1-5 with caps (`tools/fish_judge.py`) | the review scale (rows C4, R1) | REE-160 (c); coral ease grid decided 2026-12-03 (REE-386), not judged yet | merge (step D-c) |
| D4 | `data/cand.json`, `data/suggest.json` `cand` (`tools/judging_cand.py`) | `{v, q, k, fm, m, g, c, u, n}`, one `best` per observation and view | `data/fish-cand.json`, `suggest.json` `fish`/`seaslug`: `{jt, e, k, ph, c, bb, u, n}` | — | REE-160 (d); REE-420 rows 5-6 | merge (step D-d, after REE-420's model) |

### 2.2 The admin frame and registry: 13 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | `admin.js:312-316` `TREES`, `FISHS`, `TK`, `AK`, `ASORT`; `:7690` `treeIn` | no part key; state read from `DATA`, `PHOTOS` | one global "tree subject in force" swapped on the switch (`FISHC`, `FISHA`, `TK`) | — | none found (the fish-parity row, 2026-11-08) | merge: state keyed by subject |
| F2 | `admin.js:6530` `reg(S)` | `flatReg` built in memory from `data.json` (`reports.js`) | `unitRegOf(S)` from its files | — | decision record 2026-11-20 (adapter: integrator's call) | merge after D2 |
| F3 | `admin.js:6534` `regRec` | `R.gen[n]` | `fishUnitRec(R, n, …)` | — | as F2 | merge after D2 |
| F4 | `admin.js:281`, `:656`, `:6466-6510` `PHOTOS`, `unitRead`, `unitAdmin`, `fishAdmin` | `PHOTOS` map of every photo, built at load | `UNITA[S.id]`, `FISHA`, read on demand | "Loading…" on a tree page's first visit | none found | merge after D2 |
| F5 | `admin.js:7612-7700` `fishLoad`, `FISHC`, `TLOAD` | page data in `data.json` and `cand.json` at load | candidates, plays, species read behind the page | as F4 | none found | merge after D2, D4 |
| F6 | `admin.js:303-304` `unameT`, `uname` | `GX` (data.json) first; every unit in italics | registry name; italics too | fish common names in italics on some pages (REE-421 F2) | none found | merge (REE-430) |
| F7 | `admin.js:1787` `genusHref`, `:2277` `fuHref`, `:6494` `famHref` | `genusHref` | `fuHref`, `famHref` (three builders, one address shape) | — | none found | merge |
| F8 | `admin.js:5753` `repPhotoSubj`, `:6548` `repUnit` | the fallback: a photo in `PHOTOS`, else the corals | found by registry (`S.sheets`) | — | none found | merge after D2 |
| F9 | `admin.js:1768` `subjK` | the admin's memory keys carry no subject | `<key>-<id>` | — | none found | merge (the admin's own browser memory, read once under the old key) |
| F10 | `admin.js:1743` `hasPage`; `GROUPS` options `rank: 'family'`, `axis`; `core/subjects.js:317` `admin.pages: null` | every page (`pages: null`) | the pages listed; views by rank | "Not for fish yet" on pages the corals have (Coverage › Sheets & ID Key, Analyses › Trajectories) | rule A4 (2026-11-04) | merge: a page exists when the subject's data has what it reads |
| F11 | `admin.js:2149-2183` `modeKey`, `:4954-4965` `toggleHelp` | help `cov`, `mont`, `todo`, `pstats`, `statsheat`, `cand`, `statsph` | `fishcov`, `fishmont`, `fishtodo`, `fishpstats`, `fishheat`, `fcand`, `ownstatsph`, picked by `rank === 'family'`, `admin.cur`, `sheets` | two help texts per page, one in coral words (genus × view, colonies) | none found | merge: one help per page in the subject's words |
| F12 | `admin.js:1774` `subjTodo`, `:1780` `todoHere` | the switch counts reports, flags, suggestions, presence, share-alike, Poor featured | flags and open reports | the counts beside Corals and Fish count different things [shown: Corals 3, Fish 2] | none found | merge: the count of the sections the subject's To do has |
| F13 | `admin.js:10783` `loadStats`, `:13845` `loadOwnStats`, `:13806` `statsPhotos`, `:4277` `ASUBJ.stats` | the sheet's main `?stats=1` (`STATS`, `SMEM`, `SCONF`, `SFMT`, `GD`) | `?stats=1&s=<id>`, its own fold | Difficulty's numbers and help differ (rows S5, S6) | REE-416 comment (#1860): three loaders | merge after REE-28's offsets step |

### 2.3 Tree: 9 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | `admin.js:3001` `TREE_BUILD.flat` vs `:3062` `.tree`; `:3326` `treeShape` | a one-rank tree of genera under the IMR groups, from `data/coral-tree.json` | key groups, families, genera, species from `fish.json`; WoRMS above | node lines "genus · No. 1 · 88 photos" against "family · Chaetodontidae · circle 1 · IMR course · 34 sp. · 1286 photos" [shown] | Q339-Q341 (2026-11-13); genera into the Tree (2026-11-19) | merge after D2: the corals' tree is one rank shorter, by data |
| T2 | `admin-coraltree.js` (`ctTree`, `ctRow`, `ctFilters`, `CTREES`) vs `admin.js` `fuTreeOf`, `fuWormsOf`, `fuRow`, `fuFilters` (~2186-2700) | its own tree reader and Tag… options (classic pairs, needs, waiting, draft, removed) | its own | different Tag… options | Dup-1 | merge |
| T3 | `admin.js:3034` | All \| IMR as "Every genus \| The IMR slate" by `slate` | `FU_IMR` by the node's IMR course tag | words differ | none found | merge: one filter on a node flag |
| T4 | `admin.js:3040-3060`, `:1214` `coverOf`; `admin-covers.js` `nodeCover` | a cover on genera only, ★ or "the genus page's automatic one"; none on groups | a cover at every rank, the default by the rule (most seen near the centre) | corals' groups have no cover; the "why" line differs | comment: the rule needs observers per genus the coral data lacks | merge after D2 |
| T5 | `admin-nodephotos.js:110` `NODE_PHOTOS.flat` (`coralLive`) vs `:151` `.tree`; `:197` `npOf` | one section per view (Colony, Close-up, Corallites), candidates and Not this genus in the body | species sections | the node page's body differs [shown] | views: rule P2; zooms are the corals' (Pierre, 2026-12-10 06:35) | merge: sections from the subject's views (data) |
| T6 | `admin.js:1601` `tile` vs `:2397` `fishTile` | Good/Fair/Poor, growth-form letters, view buttons, Look-alike comparison | ease, Tags, Feature, Not this, Open in Tree | the tile's tools differ [shown: To do] | Dup-8 | merge: one tile, its rows from the subject's rubric |
| T7 | `admin-content.js:101` `sheetOwn` | the content editor on a genus sheet only | sheets at three ranks (`S.sheets`) | Sheet box on genus nodes only | none found | merge: ranks from data |
| T8 | `admin-content.js:853-964` names and common-names boxes | none (no `TK`) | common names editor | no Names box on coral nodes | none found | merge: shown where the node's data has names |
| T9 | `admin.js:3013`, `:3021` | "No genera in the tree section yet", `word: 'genera'` written in | from the ranks | — (same words today) | none found | merge (`S.many`) |

### 2.4 Candidates and the auto-sort: 12 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | `admin.js:8199` `CAND_BUILD.flat` vs `admin-fish.js:264` `.tree`; `admin.js:7982` `candQueue`, `autosort.js:662` `treeQueue` | a weighted random draw, the emptiest genus × view far more often (`best` 1, `alt` 0.3, Poor 0.15) | the thinnest species first, then a missing phase | the order of the queue | none found (REE-420 row 17) | merge (REE-420's queue PR) |
| C2 | `admin.js` `FB.srcs`, `CSRC`; `SUBJECTS` `admin.csrc` | source tabs: Pierre 169 \| Dauin 84 \| PH 232 \| All 592 | All 1888 \| Checks 1878 | the queue switch [shown] | none found (`FLAGS` `admin.csrc`) | merge: sources and Checks for every subject |
| C3 | `admin.js:22-34` `CELL_MAX` 40, `CAP.sheet` 6; `autosort.js:138` `cellRoom` vs `:224` `treeTarget`; #1852 open | a cap per genus × view, "20 full" | a target per species, "159 at target" | the chip and its meaning [shown] | cap 40 and no fish cap: Q187, Q189 (2026-11-06); Key-only 6: none found | merge: one "enough" rule, its numbers per subject in `SUBJECTS` |
| C4 | `CAND_BUILD` card rows | Good \| Fair \| Poor, then growth form Br En Ta Mu Ma Sm Fo ∅ ✿ | 5 easy … 1 hard, Tags | the decision rows [shown] | ease grid for corals, 2026-12-03; growth form rule C4 | merge after D3; the growth-form row is exception E1 |
| C5 | `CAND_BUILD` adds | + Colony, + Close-up, + Corallites (keys 1-3) | + Add | the add buttons [shown] | rule P2; Pierre 2026-12-10 06:19-06:35 (`best` per view questioned) | merge (REE-420's model): one Add, the view a field where the subject has views |
| C6 | `CAND_BUILD` card head and strip | the genus alone | species, common name, family; "In play 1/8" with the species' photos in play | the head and the strip [shown] | none found | merge |
| C7 | `admin.js:7914-7960` Retest | a blind retest of his own ratings every `AUTO.retest` decisions | none | Retest cards on the corals only | none found (a #400-era feature) | merge (for every subject's ratings) |
| C8 | `admin.js:8109` `renderRepl`; `CAND_BUILD.flat.instead` | adding to a full cell asks which colony it replaces | none (a target, no cap) | the replace page | Q187 (cap) | merge with C3 |
| C9 | `admin.js:7524` `autoRun` vs `:7698` `fishAutoRun` → `autosort.js:345` `treeRun` | the run in admin.js, no route back | a pure function with routes back; none for the sea slugs | "Auto · under" with four fields against "Auto" | 2026-11-03; Q438 (2026-11-19); REE-420 row 14 | merge (REE-420) |
| C10 | `autosort.js:104` `autoSure` vs `:194` `treeSure` | `alt` waits for him, Poor rejected | `alt` added, any ease | — on this page; which photos play | REE-420 row 12; REE-422 (decided) | merge (REE-422) |
| C11 | `autosort.js:33`, `:268`; `admin.js:7575` vs `autosort.js:393` | agreement on keep, view, quality, form; a Check applied with its add | agreement on keep; a Check logged `?a` | the agreement block | REE-357; decision record 2026-12-10 check-into-play | merge (REE-420) |
| C12 | `CAND_BUILD` Not this | every genus plus "Look-alike comparison" (`cmp`) | species plus "No game species" | the select's options [shown] | none found | merge: targets from the registry, `cmp` where the subject has comparison plates |

### 2.5 Photo review: 4 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | `admin.js:5155` `REVIEW_BUILD.flat` vs `.tree`; `:1849-1856` axes | Quality, Growth form; filters View and genus (`reefid-admin-qfilter`) | Ease, Phase & framing, per family | the views and the bands [shown] | rule C4; D3 | merge after D3; Growth form is exception E1 |
| R2 | `REVIEW_BUILD` `diff` (flat `:5314`, tree `:5534`) | By difficulty from the sheet's photo ratings, prior from the genus offset, Good/Fair/Poor on the tile | from the answer log, prior with ease, the family tile's tools | "9 · 33% right · recognised by 18% · prior 31%" against "0% right · 2 answers · 1/1 players · prior 65% · ease 5" [shown] | none found (comment: "the sheet rates the corals' photos only") | merge after F13 |
| R3 | `GROUPS` `light-proposals`, `cover-proposals` `rank: 'family'`; `admin-light.js`, `admin-covers.js` | none | proposals of the light re-judge and of the cover rule | two views missing on the corals | light is every photo's condition (Pierre, 2026-12-10 06:54) | merge after D3 (light) and T4 (covers) |
| R4 | `admin.js:6938` "Featured but rated Poor" | a To do section on Poor featured photos | none | a section on the corals only | none found | merge after D3 (an ease cap) |

### 2.6 Look-alikes: 4 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| L1 | `admin.js:3913` `MONT_BUILD.flat` vs `.tree` | axis View (Colony, Close-up, Corallites, All), every photo in the strip, source tags | axis Phase (Adult, Juvenile, All), 24 in the strip, short origin tags | the switch and the strips [shown] | rule P2 (views); fish phases | merge: the axis from the subject's data |
| L2 | `admin-content.js:284` `montPairs` flat branch; `admin.js:7191` `classicPairs` | pairs from `data.json` (`look`, the classic pairs), the lecture's line | the pairs in force, both units' lines | the head line | Dup-6 | merge after D2 |
| L3 | `MONT_BUILD` `none`, `noPhotos` | no text when no pair; "No view with photos of both." | "No look-alike pairs."; "No photo in play in both families yet." (families written in) | empty states | none found | merge, words from `S.many` |
| L4 | `MONT_BUILD.tree` `after` | none | species pairs, read only, under the rows | a section on the fish only | none found | merge: shown where the data has pairs below the unit |

### 2.7 Photo stats: 7 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | `admin.js:9920` `renderPstats`: `S.sheets ? pstatsFish : pstatsCoral`; `:9859` `poolStats` | its own builder; `one`, `many`, `obs` written in (`:9954-9956`) | `S.one`, `S.many`, `S.admin.obs` (`:10100-10102`) | "COLONIES IN PLAY" against "OBSERVATIONS IN PLAY" [shown] | rule L3 (Q187-Q190): one concept | merge: one builder, the word from `admin.obs` |
| S2 | the `pool` rows | Comparison only; "Not in games: 335 Key-only genus · 14 several corals · 58 not Research Grade" | Other species, Not this; no reasons line | the All photos card [shown] | none found | merge: the states the subject's data has |
| S3 | `parts` | Views (per view, NONE 1 / 45) | Circles | the third card [shown] | views: P2; circles: fish structure | merge: from data (both where both exist) |
| S4 | `spread` | none | Photos per genus, per species | the Per unit card [shown] | none found | merge: one row per lower rank the tree has |
| S5 | `A`, `answered`, `flag` | answers per photo from the sheet's ratings ("rated"); Far harder (Difficulty) | from the answer log ("answered"); Missed (Health's rule) | "the 248 rated" against "the 48 answered"; the last column [shown] | none found | merge after F13 |
| S6 | `admin.js:4277` Difficulty: `ASUBJ.stats` | the sheet's main ratings; a Views section; genera by view | the subject's own ratings; "Far harder than their family" table | the page's sections [shown] | none found | merge after F13 |
| S7 | `admin-taxa.js:138` `S.flat` branch | Key only, from `DATA.gen` | outside the circles, not confirmed, no photo, under target (`treeCov`) | one reason against five [shown] | none found | merge after D2 |

### 2.8 Coverage: 5 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| V1 | `admin.js:3624` `COV_BUILD`: `:10400` `covFlatPage` vs `:3479` `covTreePage` | a row per genus, a column per view, levels 0/1-2/3-4/5-7/8+ colonies, the cap's outline, the "excl." line | a row per family, genus or species, At target, Easy, Ref., Phases, Missing | the whole table [shown] | Q187 (cap); fish target Q36, Q226; decision record 2026-11-30 usable observations | merge: one table, columns from data (views or phases) |
| V2 | `covTreePage` To do and Where to look | Where to look by genus × view cell | a To do block (species under target, no photo, families not ready) and Where to look by species | the blocks above the table [shown] | none found | merge |
| V3 | `admin.js:10541` `renderKcov` (Coverage › Sheets & ID Key) | the sheets' and the Coral ID Key's photos per genus and view | none ("Not for fish yet") | a page the corals alone have | the Coral ID Key is the corals' (UNITS `identify`) | merge: shown for a subject whose data has sheets with views or a key |
| V4 | `admin.js:3710-3780` `rightsLvs`, `rightsRows`, `rightsAll`: `rank === 'family'` | rows per genus | a level switch (family, genus, species) | the Rights page's switch | none found | merge |
| V5 | `admin.js:2039-2078` `OVER` | cells over the cap counted on Inbox (⚠) | none | "Inbox (3) ⚠" on the corals [shown] | Q187 | merge with C3 |

### 2.9 Inbox: To do, Health and the tiles: 6 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| I1 | `admin.js:6807` `renderTriage`: `own = !ASUBJ.admin.cur`; `:3636` `fishTodoLines`; `SUBJECTS` `admin.todo` | flagged photos from `PHOTOS`; sections rule, sa, poor, sug, each listing photos to act on in place | counts that open pages (candidates, cover and light proposals, coverage) | To do › All's layout [shown] | none found | merge: the sections the subject's data has |
| I2 | `admin.js:6633` `TILE_BUILD.flat` (`coralRepTile`) vs `.tree` (`fishRepTile`) | "✓ Done" (`data-tdone`) | "Done" (`data-act="tdone"`) | the button [shown] | rule A2 (one button style) | merge |
| I3 | `admin.js:6828-6838` `flagTile` | missing data: Poor and Done | Done only | the tools on a flagged photo whose data are missing | none found | merge |
| I4 | `admin.js:6880-6881` `repCard` | "Open genus" via `genusHref` | "Open family" via `famHref` | the link's word [shown] | none found | merge (the unit's rank) |
| I5 | `admin.js:13302` `PS`, `:13346` `healthUnits` (`!S.sheets → GAME`), `:13398` `healthLine`, `:13550` | Health from `photoStats()` and the game genera | from `FISHA` and the registry | "genera players are stuck on" against "families or genera" | none found | merge after D2 |
| I6 | `reports.js:75-81` `unitSubj`, `:117` `repCtx` | a report's unit with no sheet prefix falls to the corals | found by its sheet prefix | — | none found | merge after D2 (ids) |

### 2.10 Players: Activity, List, Journey, Visits: 12 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | `admin.js:11222` `replayS`, `:11236` `unitsOf` | units from `data.json` (`gen`, `slateOf`, `gameOf`) | the registry and `unitRpl` | — | `FLAGS` `replay` | merge after D2 |
| P2 | `admin.js:11284` `statsFor` | the pooled numbers (mem, conf, fmt, gd, photos) | none | — | `FLAGS` `offsets` (REE-28) | exception E5 until REE-28 |
| P3 | `admin.js:11352`, `:11389`, `:11404-11409` `progOf`, `uprogHtml` | the sheet's `rp` (Code.gs `replayedAll_`) | replayed in the admin | — | REE-28 "one replay and board path" | merge after REE-28 |
| P4 | `admin.js:11479` `SCOLS` Progress column (`S => !!S.replay`) | Players › List has a Progress column | none | a column on the corals only | none found | merge after P3 |
| P5 | `admin.js:12962`, `:13053` `statsPlayers` | an Elo column (the sheet sends the replayed subject's levels) | none | Activity's Elo column on the corals only | comment; none found | merge after P3 |
| P6 | `admin.js:12528` `sSet` | a start answer at the top of the saved copy | inside `by[sid]` | — | rule D4 (older apps) | exception E2 |
| P7 | `admin-journey.js:364`, `:669` | "To review" from the sheet (`u.review`) | none | a section on the corals' journey only | none found | merge (the sheet sends it per subject) |
| P8 | `admin-journey.js:792-808` `pagesTop` | `pv` is `''`, so every subject's pages are listed under the corals | the subject's prefix | the corals' "pages they spent most time on" include fish and sea slug pages [code] | none found | merge: a page belongs to the subject its key names |
| P9 | `admin-journey.js:102`, `:160` | one question rank | Family, Genus, Species questions (`S.sheets`) | — (one rank shown) | none found | merge: ranks from data |
| P10 | `admin-journey.js:1066` | an achievement key with no subject prefix is the corals' | found among `TREES` | — | rule D4 | exception E3 (stored keys) |
| P11 | `admin-visits.js:29` | "Genus sheets" | "Sheets" | the Visits column | none found | merge |
| P12 | `admin-visits.js:126`, `:351` `GS0` | the replay subject reads the sheet's first tab | its own | — | `FLAGS` `replay` | merge with Y4 |

### 2.11 Analyses: 6 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | `admin-analyses.js:45`, `:2505`; `tools/sync/src/analyses.gs:23,52,73` | its report in the unnamed tab (`AN_TAB`), the default subject | `AN_TAB <name>` | — | none found | merge the reader; the tab name is exception E4 |
| A2 | `analysis.js` `photoMeta` (`analyses.photos: true`) vs `photoMetaFish` (`'judged'`); `tools/analyses.js:28-45` `metaOf` | features: view, quality, sharpness, source | judged ease, phase, framing | What makes a photo hard lists other features | Dup-21 | merge after D3 |
| A3 | `admin-heatmap.js:203-210` `many = !!S.sheets`; help `statsheat`/`fishheat` | one map, genera in family blocks, tiers Look-alike/Family/Other | one map per rank, tiers Look-alike/Key group/Other | the rank switch and the legend | none found | merge: ranks and tiers from data |
| A4 | `admin-analyses.js:2528` | no sheet prefixes | `S.sheets` prefixes | — | none found | merge |
| A5 | Analyses › Learning › Trajectories (`tests/admin.smoke.js` `NOT_YET`) | shown | "Not for fish yet" | a view missing on the tree subjects | REE-23 (waits for the PR holding core.js) | merge (REE-23) |
| A6 | `admin-demo.js:51`, `:398-399`, `:856`, `:1001-1029`, `:1264`, `:1777` | the demo builds the corals from `data.json` and the replay | the tree subjects by `!replay && sheets` | — (the demo's own data) | REE-421 area 2 P3 | merge with each lane (the demo follows the real paths) |

### 2.12 Publish: 3 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| U1 | `admin-publish.js:17-19`, `:39`, `:82`; `admin.js:8722`, `:8874-8916` `pubParts`, `pubWord` | changes listed by genus ("N genera:"), the photo from `PHOTOS` | by part (`TREES`), the photo from its registry | the Publish sheet's lines | rule A1 (`merge3`) | merge after D1 |
| U2 | `admin.js:8959` `save` | the commit message names genera, "quality ratings", "growth forms" | the part's words | the commit's title (as on `dfb87b54`) | none found | merge after D1 |
| U3 | `tools/curplay.py` | drops the corals' `seen` marks not `rep:`, the coral auto log | keeps a tree part's `seen` whole | — (players' copy) | integrator's call recorded in ANSWERS ("retest") | merge after D1 |

### 2.13 The app: Learn, sheets, Home: 13 forks

| # | Where | Corals | Tree | Seen (players) | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| H1 | `learn.js:182` `LIST_BUILD.flat` vs `.tree`, `:427` `listBuild` | the Genera list by IMR group, family or A-Z, ★ filter, `DATA.imrg` | by rank and parent | the list's chips | Dup-13; UNITS `listBy` | merge (same HTML, a snapshot per subject) |
| H2 | `learn.js:563` `viewGenus` vs `:1245` `viewTreeSheet`; `:569`, `:653`, `:705`, `:730-742` | a genus sheet from `DATA.gen`, `DATA.key`, `DATA.cmp` | sheets at three ranks, `sheetParts` | the sections (by design) | Dup-14 | merge: one component, sections from `sheetParts` (data) |
| H3 | `learn.js:778` `classics`, `:867` `viewLookalikes`, `:984` `viewCompare` vs `:1619` `treeGenusLooks` | the deck and Compare read `DATA.gen` | look-alikes inside the sheets | the Look-alikes deck's source | Dup-15; Q437 (2026-11-19: every mode for every subject) | merge (opening pages to fish is Pierre's, not this) |
| H4 | `learn.js:805` `MONT_V`; `:1027` | the curation's `mont` read for the flat subject; IMR comparison plates | the subject's part | — | none found | merge after D1 |
| H5 | `app.js:2628` `UNITS.coral` | 11 of the 20 `TREE_UNITS` members written again (memory, load, slate, st, mystery, species, photo, norm, list, sheet, sheetParts); 9 absent (named, tree, gen, core, circles, hunt, gate, typeOther, bar) | `...TREE_UNITS` | — where the values match | REE-416; REE-421 F9 | merge: the corals spread `TREE_UNITS` after D2, keeping their real differences as members |
| H6 | `app.js:1719` `GX`, `:1723` `onList`, `:2266`, `:2277`, `:2282`, `:3804`; `model.js:3007`, `:3288`, `:4042`; `sync.js:1540`; `progress.js:915`; `idtips.js:120`; `home.js:67` | units in `DATA.gen` and `DATA.x.gen` | `TREEU.gen` | — | none found | merge after D2 |
| H7 | `app.js:999` `build`, `:4487-4488`, `:4728`, `:4805` vs `:1964` `treeLoad` | `data.json` loaded and built at start, doors before data | `treeLoad(id)` | Home's doors drawn before the data (corals) | UNITS `doorsFirst` | merge after D2 |
| H8 | `core/routes.js:50-132` | addresses `coral/learn/genus/Acropora`: the bare name | `f:`, `g:`, `s:` ids | the address's shape | one id scheme §3 step 6c | exception E6 (players' links) |
| H9 | `sync.js:2183` `pvUnit`; `core/photos.js:22` `flatUnits` | `SUBJECTS.find(flat)` | — | — | none found | merge |
| H10 | `core/tree.js:1439-1465` `ID_ALIASES`, `idUp`; `:1763-1771` `idsOfFile` | old ids are bare capitalised names; `idsFlatData` for `data.json` | prefixed ids | — | one id scheme (REE-256) | merge the file reader after D2; the old-id table is exception E7 |
| H11 | `proto/basics.js` vs `proto/fishbasics.js`; feat `_basics`, `_fbasics` | the basics engine holds the coral content | registers into it | — | Dup-18 | merge the engine; the feat keys are exception E8 |
| H12 | `proto/idkey.js` vs `home.js:172` `viewFishKey` | the Coral ID Key | "coming soon" | the Identify door | ROADMAP "Fish ID Key for EventMeasure"; rule U13 | merge later (one key engine, each key data); not this plan |
| H13 | `app.js` `UNITS.coral` `mystery: c => c === 'new'` vs `TREE_UNITS` `mystery: () => true` | mystery tiles only for "I'm new to corals" | for everyone | My progress's tiles | none found | exception E9 (declared, its reason to record with Pierre) |

### 2.14 Quiz and draw: 6 forks

| # | Where | Corals | Tree | Seen (players) | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Q1 | `quiz.js:1118`; `sync.js:2310-2327` | `anonBase`: signing in adds only what was played since the first signed-out answer | the whole device record | the progress kept at sign-in | `FLAGS` `anonBase`; one-engine step 6 | exception E10 (players' progress) |
| Q2 | `model.js:2972`, `:2980` `pmem`, `pfmt` | the sheet's fitted memory and format offsets | the prior and none | — | `FLAGS` `offsets` | exception E5 (REE-28) |
| Q3 | `model.js:3076` `domRecalcAll` | skipped for the replayed subject | recomputed | — | none found | merge (REE-28) |
| Q4 | `quiz.js:3978` `cqByIMR` vs `:4016` `cqByFamily` (UNITS `cq`) | the custom quiz's first view by IMR group | by family | the view's name | UNITS `cq` (declared) | exception E11 (data: the IMR groups) |
| Q5 | UNITS `hint` ("Show the corallites (hint)") | a hint adds a close-up | none | the hint link | decision record 2026-11-25 tip G | exception E12 (data: a subject with views) |
| Q6 | UNITS `tiles: () => []` (Find the X) | never played | played | Find the X absent for corals | UNITS comment; none found | exception E13 (its reason to record) |

### 2.15 Progress: 4 forks

| # | Where | Corals | Tree | Seen (players) | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| G1 | `progress.js:1110` `achFeats` | feats (runs, Sharp eye, corallites) kept by coral answers only | none | the feats | `FLAGS` `achFeats` | exception E14 (achievements record) |
| G2 | `progress.js:1663` `rvId`, `:1667` `rvAll` | rules versions unprefixed | `sid:v` | — | rules D4, D5 | exception E2 (stored keys) |
| G3 | `core/rules.js:328` `rvsOf` | the unnamed `RVS` table | `replayed.rvs()` | — | rule D5 | merge the reader; the version numbers stay |
| G4 | `SUBJECTS` `progress: ['slate', 'photos', 'groups']`; UNITS `group` (`app.js:2686`) | a groups view by IMR lecture group | none | My progress's Groups view | Dup-17 | exception E11 (data: the IMR groups) |

### 2.16 Sync, app and sheet: 9 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Y1 | `sync.js:413-430`, `:641`, `:660`, `:682`, `:702`, `:1313`, `:1322`, `:1466`, `:1908`, `:1960` | the reply's unprefixed `replay`, `hold`, `rv` | `replays[id]`, `holds[id]`, `rv_<id>` | — | rule D4 (older apps); `FLAGS` `replay` | exception E2 |
| Y2 | `sync.js:750` | units from `DATA.gen` + `x.gen` | `rpUnits(S)` | — | none found | merge after D2 |
| Y3 | `sync.js:784` | the pooled numbers into the adopted replay | none | — | `FLAGS` `offsets` | exception E5 (REE-28) |
| Y4 | `tools/sync/src/replay.gs:29`, `:37`, `:63`, `:136`, `:199`, `:226`, `:410`; `pools.gs:151-174` | the replay reads `data.json`, its own stamp and state | `subjFile_(S)` | — | none found | merge after D2 (a sheet version) |
| Y5 | `requests.gs:132-133`, `:175-176`, `:195-197`, `:404-405`; `anon.gs:20` | the request's unprefixed `rv`, `reset`, `start` | `rv_<id>` and per-subject fields | — | rule D4 | exception E2 |
| Y6 | `answers.gs:121-204` (`holdKey_`, `replayed_`, `subjRows_`); `stats.gs:239-240`; `core/subjects.js:814-841` | an unlabelled row and the main stats are the corals' | labelled | — | rule D4 (old rows carry no subject) | exception E15 |
| Y7 | `board.gs:22` `sumSubj_` (`ALLOWED`) | the save summary's "By genus" columns | none | the Board's columns | REE-256 question D | exception E16 (already in `ALLOWED`) |
| Y8 | `SUBJECTS` `replayed.tab: 'Replayed'`; `pools.gs:159` | the tab "Replayed" | "Replayed <name>" | the sheet's tab names | none found | exception E4 (sheet tabs) |
| Y9 | `reports.gs:10`, `sync.js:1509`, `reports.js:142` | "Several corals" | written to the Reports tab for fish too | the Reports tab's words | REE-429 | merge (REE-429) |

### 2.17 Tools: 9 forks

| # | Where | Corals | Tree | Seen | Source | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| X1 | `tools/fetch_local.py` vs `fetch_fish.py`, `fetch_seaslugs.py` | a genus, RG or two people; room 15/6/6 per source | a species; 30 + 10 per phase | — (through Candidates, row C1) | REE-420 rows 1, 3 | merge (REE-420, REE-435) |
| X2 | `tools/judging_cand.py` vs `judging_fish.py` | the `cand` record, one `best` per view | the tree record | — | REE-420 rows 5-6 | merge after D4 |
| X3 | `tools/datajson.py` and about 25 `tools/apply_*.py` vs `build_fish.py` + `fish_game.py`, `build_seaslugs.py` + `seaslug_game.py` | `data.json` written by hand-run scripts | built files | — | Dup-20 | merge after D2: one tree-game builder |
| X4 | `core.js` `applyCuration`, `applySlots` (REE-420 row 20) vs the built game files | the game built at page load from the curation | built by the tools; a sure photo plays before Publish | players: which photos play | REE-422 (decided) | merge (REE-422) |
| X5 | `tools/tree_section.py` flat adapter | `data.json` + `data/names.json` → `data/coral-tree.json` | the tree file's own | — | decision record 2026-11-21 tree section | merge after D2 (the file is its tree) |
| X6 | `tools/coral_presence.py` vs the fish builds' presence | a coral driver of rule C8 | inside the builds | — | rule C8 | merge (REE-435) |
| X7 | `tools/photo_quality.py`, `quality.json` vs `tools/fish_judge.py` | an automatic quality | judged ease with caps | — (through D3) | D3 | merge after D3 |
| X8 | `tools/units.js`; `core` `idsFlat` | `data.json` read in its flat ids | ids | — | REE-256 | merge after D2 |
| X9 | `tools/reachsim.js`, `realcheck.js`, `ratedworld.js`, `judging_manifest.py` | default to the replay subject, `data.json`, its `levels` | — | — | REE-421 (areas 1, 2, 4; REE-431) | merge (REE-421) |

## 3. Counts per lane

| Lane | Forks | Merge | Exception | Seen by Pierre (admin) | Seen by players |
| --- | --- | --- | --- | --- | --- |
| Data (REE-160) | 4 | 4 | 0 | 1 | 0 |
| Admin frame and registry | 13 | 13 | 0 | 7 | 0 |
| Tree | 9 | 9 | 0 | 8 | 0 |
| Candidates and auto-sort | 12 | 12 | 0 | 12 | 0 |
| Photo review | 4 | 4 | 0 | 4 | 0 |
| Look-alikes | 4 | 4 | 0 | 4 | 0 |
| Photo stats | 7 | 7 | 0 | 7 | 0 |
| Coverage | 5 | 5 | 0 | 5 | 0 |
| Inbox: To do, Health, tiles | 6 | 6 | 0 | 5 | 0 |
| Players | 12 | 9 | 3 | 5 | 0 |
| Analyses | 6 | 6 | 0 | 3 | 0 |
| Publish | 3 | 3 | 0 | 2 | 0 |
| The app: Learn, sheets, Home | 13 | 11 | 2 | 0 | 7 |
| Quiz and draw | 6 | 1 | 5 | 0 | 4 |
| Progress | 4 | 1 | 3 | 0 | 2 |
| Sync, app and sheet | 9 | 3 | 6 | 3 | 0 |
| Tools | 9 | 9 | 0 | 0 | 1 |
| **All** | **126** | **107** | **19** | **66** | **14** |

Rows that share an exception (E2, E5, E11) are counted once per row. Rows A1, C4, R1, H10 and H11 are each a merge
with one part kept as an exception; they count as merges, their exception in part 4. "Seen" counts the rows whose
Seen cell is not "—"; the sheet's tabs (Y7-Y9) count as Pierre's.

## 4. The declared exceptions

Each stays a difference the subject declares in one place, never a branch on the subject. "Test" is the test that
should hold it; where it does not exist yet, the step that removes the fork adds it.

| # | What stays different | Rows | Reason | Where it is declared | Test |
| --- | --- | --- | --- | --- | --- |
| E1 | The growth-form row and axis (corals) | C4, R1 | Rule C4: a growth form is tagged and taught, never a grouping of genera | `SUBJECTS` `admin.review` axes (new: today the builder's `axes`) | `tests/subject-neutral.test.js` `FLAGS` gains `admin.review` growth-form, or a rubric test |
| E2 | The sync's unprefixed fields and keys of the first subject (`replay`, `hold`, `rv`, `start`, rules versions) | P6, G2, Y1, Y5 | Rule D4: an older app sends and reads them | `SUBJECTS` `replay` | `FLAGS` `replay` (exists) |
| E3 | Achievement and saved keys with no subject prefix | P10 | Rule D4: players' stored records | `SUBJECTS` `replay` | a key-register test (REE-433, "the account key register") |
| E4 | Sheet tab names "Replayed" and the Analyses tab with no name | A1, Y8 | A sheet tab is a sheet change (AGENTS.md: sheet changes ask first) | `SUBJECTS` `replayed.tab` | `tests/subjects.test.js` (a tab per subject, the corals' named) |
| E5 | The pooled offsets (memory, format, confusions) the sheet fits for the corals alone | P2, Q2, Y3 | REE-28: the sheet computes them for one subject until its step gives every subject its own | `SUBJECTS` `offsets` | `FLAGS` `offsets` (exists) |
| E6 | Learn addresses with the bare genus name (`coral/learn/genus/Acropora`) | H8 | Players' links and bookmarks; rule W3 keeps no alias, so a change breaks them | `SUBJECTS` `hash`, `renamed.scheme` | `tests/routes.test.js` (the address per subject) |
| E7 | Old coral ids read as bare names | H10 | One id scheme: old ids in stores and the log are read forever | `core/tree.js` `ID_ALIASES` | `tests/idcontract.test.js`, `tests/idswitchcoral.test.js` |
| E8 | The basics feat keys `_basics`, `_fbasics` | H11 | Players' achievements record | `SUBJECTS` `basics.feat` | `tests/subjects.test.js` |
| E9 | Mystery tiles for "new" coral players only | H13 | none recorded: ask Pierre whether it is one rule | UNITS `mystery` | a test that every UNITS `mystery` has its reason |
| E10 | `anonBase` at sign-in | Q1 | Players' progress: Pierre's (one-engine step 6) | `SUBJECTS` `anonBase` | `FLAGS` `anonBase` (exists) |
| E11 | The IMR lecture groups (custom quiz, My progress) | Q4, G4 | Data: the IMR course groups the coral genera | UNITS `cq`, `group`; `SUBJECTS` `progress` | `tests/subjects.test.js` |
| E12 | The corallites hint | Q5 | Data: a subject whose units have several views | UNITS `hint`; `SUBJECTS` `views` | `tests/subjects.test.js` |
| E13 | No Find the X for corals | Q6 | UNITS comment: coral photos do not read as thumbnails; no decision found | UNITS `tiles` | the `closed` reasons test (`tests/subjects.test.js`) |
| E14 | Feats kept by coral answers only | G1 | Achievements record | `SUBJECTS` `achFeats` | `FLAGS` `achFeats` (exists) |
| E15 | An unlabelled answer row is a coral row | Y6 | Rule D4: rows logged before the subject column | `core.js` `replaySubject` | `tests/core.test.js` |
| E16 | The save summary's "By genus" columns | Y7 | REE-256 question D, open | `ALLOWED` | `ALLOWED` (exists) |

Count: 16 exceptions, over the 19 rows that are wholly exceptions and the 5 merges that keep a part as one (part 3).

## 5. The ordered plan

Data first, then one PR per lane (W27). Each lane's PR removes its coral builder, lowers the S1 ratchet
(`tests/subject-neutral-admin.test.js`) and adds the test its exceptions need. Sizes in agent time with checks and
reviews, from `python3 tools/effort.py --estimate admin <size>`: S comparable to #1640, #1661, #1738, #1742, #1751
(median 12 min, range 12-15 min); M comparable to #1593, #1640, #1655, #1860, #1868 (median 40 min, range 12-69 min);
L and XL comparable to #1582, #1724, #1730, #1761, #1783 (median 32 min, range 25 min-4.6 h), XL being several PRs.

| Step | What | Pierre sees in the admin | Players see | Size | Risk | Waits for |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | The words: the corals declare `admin.obs`; `pstatsCoral` reads `S.one`, `S.many`, `S.admin.obs`; the corals' help says the same | "Observations in play" (or "Colonies", his choice) on both sides; nothing else | nothing | S | none | nothing |
| D-a | The coral curation in a part of its own (`curation.json` `coral`), D1; `curPart`, `contentOf`, `merge3`, the sheet's replay | nothing (Publish's lines unchanged) | nothing | M | high: every curation reader, `merge3` (rule A1), a sheet version, `curplay.py` | his OK (a data format); REE-422 merged first (it rewrites who writes the coral keys) |
| D-b | `data.json` as a tree file (D2): ids, ranks, the IMR groups as key groups, `course` and `cmp` kept as fields | nothing | nothing (HTML identical, a snapshot per page) | XL, two PRs (the file and its readers, then the builders) | high: the app's start, the sheet's replay (a version), the service worker, the tools | his OK in one line (the Tree tab row agrees in principle); REE-425 (core_cli), REE-431 (views in force), REE-435 (tools zone) |
| D-c | One quality scale (D3): coral photos judged on the 1-5 grid, quality kept as a read field until every reader moved | Good/Fair/Poor become ease 5 to 1 on the corals' pages | the draw's prior gains an ease term for corals | L | medium: a learning value (rules L11, L12: its question and the real log) | the coral ease pass (REE-386, his OK of 2026-12-03 10:43); REE-420's questions |
| D-d | `cand.json` in the tree shape (D4) | nothing | nothing | M | medium: the judging tools | REE-420's model (views and `best`), D-c |
| 1 | Frame: one registry and one state per subject (F1-F5, F7-F9, F13) | "Loading…" behaves the same on every side | nothing | L | medium: every page reads it | D-a, D-b; REE-430 (one unit label, F6); REE-434 (one file loader) |
| 2 | Tree (T1-T9) | coral groups get a cover; the Tag… and IMR filters read the same | nothing | M | low | step 1 |
| 3 | Photo review (R1-R4) and the tile (T6, I2) | one band page; Light and Cover proposals for corals; "Done" | nothing | M | low | D-c, step 2 |
| 4 | Look-alikes (L1-L4) | the empty states in the subject's words | nothing | S | low | D-b |
| 5 | Coverage (V1-V5) | one table, "at target" and "full" one rule; Sheets & ID Key wherever a subject has a key | nothing | M | low | REE-420's cap/target answer; #1852 (caps) merged |
| 6 | Candidates and the auto-sort (C1-C12) | one swiper: sources and Checks on every side, one Add, Retest for every subject | which photos play follows REE-422 | L | medium: the draft writes | REE-420's PRs (queue, sure rule, one run), REE-422, D-a, D-c, D-d |
| 7 | Photo stats (S1-S7) and Difficulty | one Overview; the ratings from one source | nothing | M | low | F13 (REE-28's offsets step) |
| 8 | Inbox (I1-I6, F10-F12) | one To do of the subject's sections; one help per page | nothing | M | low | steps 2-7 |
| 9 | Players (P1, P3-P5, P7-P9, P11-P12) | Progress and Elo columns and "To review" for every subject; the corals' journey lists their own pages | nothing | M | medium: the replay in the admin | REE-28 ("one replay and board path in Code.gs"), D-b |
| 10 | Analyses (A1-A6) | What makes a photo hard reads the ease for corals too; Trajectories for every subject | nothing | M | low | D-c, REE-23 |
| 11 | Publish (U1-U3) | nothing | nothing | S | medium: rule A1 | D-a |
| 12 | The app: UNITS, Learn, Home (H1-H7, H9) | nothing | nothing (HTML identical) | L, one PR per page (list, sheet, deck) | medium: players' pages, W27 lane of `app.js` | D-b; REE-434 (UNITS) |
| 13 | Sync and sheet (Y2, Y4, Y9) and the draw (Q3) | nothing | nothing | M | high: a sheet version | D-b; REE-427, REE-428, REE-429 |
| 14 | Tools (X1-X9) | nothing | nothing | L, by tool | low | REE-425, REE-435, REE-420's modules |

What stays after step 14: the 16 exceptions of part 4, each declared once with its test, and the questions they hold
for Pierre (E9, E10, E13, E16, and E4 if he wants the sheet's tabs renamed).

**What this plan is not**: it decides no photo rule (REE-420, REE-422), no learning value (D-c's prior is checked on
the real log first, rule L12) and no format: D-a, D-b, D-c and D-d each go to Pierre before they are built (REE-160).

## 6. Screenshots

The admin demo at 1280 px, corals left and fish right, in the integrator's scratchpad `ree448/` (not committed):
`pstats-overview`, `coverage-games`, `candidates`, `review-axis` (Quality against Ease), `review-by-difficulty`,
`stats-difficulty`, `look-alikes`, `tree`, `todo-all`, `taxa`, `heatmap`, `activity`, each as
`<page>-side-by-side.png` with its two halves and their text dumps.

## 7. What was checked, and what was not

- **Checked** [code]: every row's lines on `dfb87b54`; the S1 tests' lists; REE-416's #1860 lines (moved: the Journey's
  forks now sit at `admin-journey.js:102`, `:160`, `:364`, `:669`, `:792-808`, `:1066`); the `UNITS` members by a
  script (11 of 20 written again, as REE-416 counted). **Shown**: the twelve demo pages, corals and fish.
- **Sources**: `python3 tools/asked.py` for colony, one admin, homogén, quality scale, cand.json, Retest, mystery, Find
  the X, anonBase and each row's subject; "none found" means none of the ledger, rules and decision records holds one.
- **Not checked**: the sea slugs' admin pages on screen; `proto/*.js` beyond the basics and the Coral ID Key; the
  demo's tallies against the sheet (REE-421 area 2); whether each merge leaves every number on screen unchanged (each
  lane's PR shows it with its smoke).
- **REE-420 study A** is read from its branch (`claude/ree420-photo-model-study-a`, PR #1867), not yet on `main`.
- **[guess]**: the sizes; that D-b can keep the players' HTML identical (the one-engine study made the same bet for
  the Learn pages, §6).
