# One id scheme: where ids are read and written today, and the plan to finish (2026-12-11)

Plan (docs only, read-only on code, data and the sheet) for [REE-256](https://linear.app/reef-id/issue/REE-256). It
reads `main` at `11cc3741` (sheet script v292; rules versions corals 18, fish 11, sea slugs 7 at the switches). It
follows the design note [2026-11-23-one-id-scheme.md](2026-11-23-one-id-scheme.md) ("the first note" below) and does
not replace it: it says what that note's steps 0 to 6c left, and in which order to finish.

**Status:** a plan. Nothing is built or migrated here. Its questions are in §5; none is recorded as decided.

**Since it was read** (2026-12-11, late evening): #1921 (the flag's fix) and #1909 merged, and two of its PRs were
launched from it, C0 as REE-502 (#1932) and A1 as REE-503. The line numbers and the "on `main`" statements below
are those of `11cc3741`; §6 says which lanes the merges freed. Codex's four findings on this plan are worked into
§2 and §4, each marked.

**Why now.** On 2026-12-11 `main` went red (commit `00a697cc`). The admin copied a flag raised in the app into
`curation.json`. The app spells a unit `fish:family:Damselfishes`; the file holds `f:Damselfishes`. Three tests
caught it, and #1921 (open tonight) fixes that one writer. REE-256's comment of that day: "Each mixed boundary like this one can
break the same way until the scheme is finished at storage, the admin and the content files."

**Short answer.**

- **The id grammar is decided and live.** Every unit is `<subject>:<rank>:<Key>` (`coral:genus:Acropora`,
  `fish:family:Damselfishes`). The app, each device's stores and the sheet's own computing have used it for every
  subject since 2026-12-03 (steps 6a, 6b, 6c). Nothing in this plan changes the grammar.
- **What is left is the other half of the code and the files at rest.** The admin, the tools, the content files,
  `curation.json` and four sheet tabs still hold the ids of before the scheme. Ids cross between the two halves at
  more than 30 places (§1.5); each crossing is a translation someone must remember. The flag import was one that
  nobody had written.
- **The plan, in three phases.** A: everything in memory computes in the scheme, and each file or store is read and
  written through one declared door (no stored record changes, each PR reversible). B: the writers of the files
  switch to the scheme. C: the stored records on the sheet are rewritten once, last, after the waiting window and a
  backup, as approved on 2026-11-26.
- **Phase A alone removes the class of today's failure**, and it can start tonight on the lanes that are free.
- **A gap found:** the first note's step 7, the count of requests from apps older than the switches, was never
  built. Without it the waiting window has no proof. It is a small PR (§4, C0).

## 0. What is already decided and built (not asked again)

The brief for this plan says the corals still use bare names where the other subjects use prefixed ids. That was
true until 2026-12-03. Today the split is not between subjects: it is between the half of the system that moved
(the app, the devices, the sheet's computing) and the half that did not (the admin, the tools, the files).

**Built** (REE-256's attachments and comments; each merged):

| Step of the first note | PR | State |
| --- | --- | --- |
| 0, the note and its amendment | #1508, #1666 | merged |
| 1, every unit read through its record | #1667, #1668 | merged |
| 2, the id contract and the registry `data/units.json` | #1669 | merged; the registry is still read by nothing |
| 3, the sheet's caps (unit 64, Choices 800, Mode 200) | #1670 | merged |
| 4, the sheet reads both forms and answers `idform` | #1671 | merged (v245, now `SHEET_FLOOR`) |
| 5, the admin and the tools read both forms | #1672 | merged; they still compute in the old form |
| coral addresses take `coral/` | #1679 | merged |
| 6a, 6b, 6c, the switches | #1714, #1722, #1737 | merged; checked on real extracts (#1728, #1750) |
| page keys named for the concept, Pages tab rewritten once | #1760 | merged |
| 7, the waiting window's count | none | **not built** (§1.3) |
| 8 to 12 | none | not started |

**Decided, with Pierre's words** (REE-256's comments; `docs/ANSWERS.md`; the decision records of 2026-12-01 to
2026-12-03). The scope of each is kept as he gave it:

| Point | His words |
| --- | --- |
| Rewriting data to make the subjects alike | 2026-11-23 21:31: «je suis d'accord pour réécrire des données à partir du moment où on vise à homogénéiser et à rendre plus simple l'ensemble» |
| Coral genera get an id like the others (Q406 lifted for the ids) | 2026-11-26 17:15: «oui!» |
| The principle: ids `subject:rank:Key`, minted once and frozen, the taxon a separate attribute, old ids translated on receipt for good, the caps raised | 2026-11-27 ~08:43: «oui» |
| The switch through a rules version with no rule change; then, after a 14-day window <!-- effort-ok: a waiting window, not an estimate --> and an Answers backup to pCloud, the log, the Reports cells and the saved copies rewritten once | 2026-11-26 17:18: «ok pour les 2» |
| The corals' curation keyed by names in phase 1 | 2026-11-26 17:15: «Tu me demandes un détail d'implémentation que je ne maitrises pas» (the integrator's call) |
| The coral cache tabs renamed, `By genus` retired | 2026-11-26 17:15: «Oui, et ce sont des détails d'implémentation…» |
| A device that comes back late with an old app loses nothing | 2026-11-26 17:22: «Il faut prévoir ce qu'il se passe si quelqu'un se reconnecte sur son app après longtemps, depuis une vieille version» |
| The device moves its stored ids once, then never reads the old form | 2026-12-01 13:48: «oui» (replaces his «ok» of 13:15) |
| No old address is read | 2026-12-01 13:45: «En alpha on s'en fout de perdre des anciens liens» |
| One module per rule, whatever the language | 2026-12-10 06:39 (REE-421): «Ce principe d'avoir un module pour une chose, quel que soit finalement le langage de code, moi j'aimerais qu'il soit appliqué partout» |
| A check at Publish that refuses a file | 2026-12-11 18:21 (REE-501): «Bof». Not built, and not proposed again here |
| One line of `curation.json` repaired in #1921 | 2026-12-11 18:08: «ok», a one-off exception to rule A1 for that line only |

Still open elsewhere, and not asked here: a standing exception to rule A1 for encoding-only repairs (REE-501, asked
separately), and the four format changes that make the corals a tree subject (REE-160 (a) to (d), REE-416).

## 1. Inventory: every place a unit, photo or species id is written, read, parsed or compared

Line numbers are those of `main` at `11cc3741`; they move. Counts come from a read-only script in the scratchpad
(not committed) that reads each file's keys and asks `core.js` `idParts` for their form.

### 1.1 The forms in use

| Form | Example | Where it lives today |
| --- | --- | --- |
| **The scheme** | `coral:genus:Acropora`, `fish:sciname:s091` | The app's memory, every device store, the sheet's Answers rows since each switch, saved copies, replays, pooled statistics, `calibration-set.json`, `data/units.json` |
| **Old, bare name** (corals) | `Acropora` | `data.json`, `data/cand.json`, the corals' part of `curation.json`, `judging/cand/`, the `By genus` tab's header, coral Answers rows before 2026-12-03, the admin's and the tools' memory |
| **Old, prefixed** (fish, sea slugs) | `f:Damselfishes`, `g:Naso`, `s:s091`, `sci:s091` | `fish.json`, `seaslug.json`, `seaslug-game.json`, the `fish` and `seaslug` parts of `curation.json`, Answers rows before each switch, the Reports and Cards tabs, the admin's and the tools' memory, every address |
| **Old IMR entry** (fish) | `t01` | The keys of `fish-game.json` and `fish-photos.json` (64 each), `fish.json` `teach`; read in front of the scheme's table (`core/content.js:647` `unitIn`) |
| **A Key alone** (not a unit id) | `s091`, `119434` | Species records and their candidates: `fish.json` `species[].id`, `curation.json` `fish.add` values (6,841), `data/fish-cand.json` (662 keys), `data/seaslug-cand.json` (the bare iNaturalist taxon, where `seaslug.json` writes `s119434`), `judging/` file names |
| **A photo id** (opaque) | `acropora-cand-174426778`, `fish-s001-cand-187955100`, `i453501896` | Curation, the photo memory, the pooled statistics, the log's Photos column, R2. Kept as it is (first note §2.5). Parsed in one place, `core/tree.js:811` `treePid` |

### 1.2 The id code today

| What | Where | Note |
| --- | --- | --- |
| The grammar | `core/tree.js:1426` `ID_RE`, `:1429` `ID_RANKS` | One regular expression; 64 characters at most |
| Parse | `core/tree.js:1450` `idParts` | Gives `{subject, rank, key}` or null |
| Format | none | **No function builds an id from its three parts.** Every scheme id is made from an old id by `idUp` (`core/tree.js:1459`); `core/tree.js:485` `spUnitId` still builds `s:` and `sci:` first |
| The alias tables | `core/tree.js:1437` `ID_ALIASES`; `core/subjects.js:603` `idKeys`; `core/subjects.js:8` `FISH_RENAMED` | Old id to scheme id, one table per subject; append-only |
| Old to new, new to old | `core/tree.js:1459` `idUp`, `:1472` `idDown` | One to one over the ids of before the scheme |
| "Which form is kept" | `core/tree.js:1487` `idIn` (the admin, the tools, the files: old) and `:1504` `idKept` (the sheet: the scheme) | **Two answers to one question**, by design of step 5: "one form kept, named in one place" per half |
| What an asker gets | `core/tree.js:1513` `idAsk`, `:1491` `idForm`, `:1519` `idformParam` | The sheet answers in the form the request names |
| One mapper per payload | `core/tree.js:1529`-`1725`: `idKeys`, `idList`, `idRecord`, `idUnits`, `idCopy`, `idBoard`, `idSummary`, `idEntry`, `idReport`, `idReplay`, `idStats`; `:1894` `idRowKept` | Each knows where the units sit in one shape |
| File readers | `core/tree.js:1729` `idsRead`, `:1758` `idsOfFile`, `:1784` `idsFlat`, `:1803` `idsFlatData`, `:1832` `idsFlatCur` | The corals need their own two: a bare name has no colon to find it by |
| The old entries and the device's move | `core/content.js:17` `unitJobs`, `:69` `idsMove`, `:647` `unitIn`, `:653` `renameUnits`, `:692` `renameLogEntry`; `core/tree.js:1400` `renamedId` | Runs once per device and subject (`reefid-ids-moved`) |
| Addresses | `core/routes.js:48` `routeDown`, `:55` `routeOut`, `:103` `routeIn`; `core/tree.js:1410` `sheetIdOf` | Addresses keep the old spelling by decision; translated both ways |
| The admin's and the tools' door | `idin.js` (`idRowIn`, `idRowsIn`, `idAnswersIn`, `idStatsIn`, `idStmIn`, `idReportRowsIn`, `idSavedIn`) | Brings what the sheet hands over **down** to the old form |
| The registry | `data/units.json` (2,029 entries), `tools/units.js` | Built and checked (`tests/registry.test.js`); read by no page, tool or script |

So the module exists, but it sits inside `core/tree.js` (about 490 of its 1,913 lines) and `core/content.js`, it has
no formatter, and its "which form" question has two homes.

### 1.3 Readers and writers, by part of the system

**The app and the device: the scheme, every subject.**

| Place | What it does with an id |
| --- | --- |
| `app.js:1925` `treeIn`, `:4486` `curIn`, `:4490` `rawIn` | Reads each content file and `curation.json` into the scheme (`idsOfFile`) |
| `app.js:2327` `unitsRenamed`, `sync.js:1948` `storesIn` | The one-time move of the device's stores |
| `app.js:2369`-`2370` `BENTHIC_U`, `BONUS_U` (`core/photos.js:22` `flatUnits`) | Coral genus names written in code, spelt as units |
| `app.js:4494`, `:4745` | The picks and the candidates of the preview, keyed by genus name, taken to units |
| `sync.js:147`, `:180`, `:196`, `:327`, `:1223`, `:2043`; `live.js:257` | Every request names the subjects held in the scheme (`idform`) |
| `sync.js:738`, `:887`, `:914`, `:963`-`964`, `:2423`-`2426`; `model.js:1692` | Replays, saved copies and merges read into the scheme |
| `sync.js:2283` `pvGenus` | A page key holds the name; `idDown` to read it |
| `quiz.js:1628`; `learn.js:804`, `:1137`, `:1161`-`1181`; `proto/lab.js:141`, `proto/basics.js:40`, `proto/cards.js:6`, `proto/zoom.js:61`, `proto/anatomy.js:389` | A name or an old entry in code or data taken to its unit, or a unit shown by its name |
| `flag.js:49`-`62` | **Writes** a flag with its unit, in the scheme, to `reefid-photo-flags`, which the admin reads |
| `reports.js:70` `unitSubj`, `:92`, `:101` `unitOf` | Finds a unit's subject by its prefix (old form) or by `idParts`; hands the admin the old form |

Device stores not moved, on purpose (decision records of the three switches): `reefid-mx-lost` and the `mx:` tokens
(never written while `model.js:3299` `MXL.QUIET`), the report queue and the events queue (translated on receipt).

**The sheet script: receives any form, keeps the scheme in most tabs, answers in the asker's form.**

| Place | What it does with an id |
| --- | --- |
| `tools/sync/src/answers.gs:53` | The patterns an id must pass (`G`, `M`, `CH`); `head.gs:276` `CAP_` |
| `answers.gs:70` | **Writes** Answers rows in the scheme (`idEntry` with `idKept`, then `renameLogEntry`) |
| `answers.gs:192`; `stats.gs:336`; `pools.gs:15` | **Reads** every Answers row through `idRowKept`: a row logged before a switch is read as the scheme's |
| `requests.gs:323`; `users.gs:216` | **Writes** saved copies in the scheme (`idCopy`); `answers.gs:13` first applies a save's delta in the asker's form |
| `requests.gs:271`, `:374`; `board.gs:202`-`211`, `:22` `sumSubj_` | The summary; the `By genus` tab's header kept as **bare names** (`idIn`) and read back as units |
| `board.gs:240`, `:321`; `pools.gs:174` | A saved copy not saved since its switch is read through `renameUnits` |
| `requests.gs:94`-`102`, `:188`-`211`, `:392`; `anon.gs:24`; `live.gs:245`-`251` | Replies in the asker's form (`idAsk`, `formOut_`, `liveAs_`) |
| `reports.gs:65`, `:106`-`107` | **Writes** the Reports tab in the **old** form (`idIn`), through a pattern of its own, `/^([fg]:)?…/` |
| `events.gs:66`-`70` `cardClean_` | **Writes** the Cards tab (cards and comparisons seen) in the **old** form |
| `live.gs:37` `LV_ID`, `:42` | The live game's question kept in the **old** form for the length of a game |
| `replay.gs:278`-`282` `mainJson_` | Reads the content files from `main` in either form (`idsOfFile`) |
| `replay.gs:335` `ckey_`, `:37` `dkey_` | Cache keys carry the form (`~s`) |
| `pools.gs:112`-`118` `photoCheck_` | Knows a photo by its unit, the unit's old name and the old entry |
| `once.gs:49`-`77` | The 2026-11-06 one-shot that rewrote the fish's `t01` rows: the precedent for phase C |

Not found: any count of requests whose `idform` leaves out a switched subject. `idform` is read at `requests.gs:94`, `:151`,
`:259`, `anon.gs:24` and `live.gs:245`, and counted nowhere; `events.gs:23` `oldApp_` counts only requests with no
app version. Step 7 of the first note was not built.

**The admin: computes in the old form.**

| Place | What it does with an id |
| --- | --- |
| `admin.js:299` `GX`, `:306` `ulabel`, `:6537`-`6553` `UNITA`, `unitAdmin`, `unitRegOf` | Its registries, keyed by old ids as the files hold them. `ulabel` tries three registries in turn because `f:`, `g:` and `s:` do not say whether an id is a fish's or a sea slug's (REE-256, comment of 2026-12-10) |
| `admin.js:5765`, `:5930`, `:10957`, `:10987`, `:11192`, `:11274`, `:11426`, `:14079`, `:14100`; `admin-analyses.js:49`; `admin-cards.js:56`-`75` | Eleven reads of the sheet, each brought **down** to the old form through `idin.js` or `idsRead` |
| `admin.js:10958` | Asks the player-state models in the scheme (`idformParam`), then maps them down (`:11426`) |
| `admin.js:687` `importFlags` | Reads `reefid-photo-flags`, written by the app in the scheme, into the draft. **No translation on `main`**; #1921 adds it |
| `admin.js:644` `curPart`, `:653`-`654` `flagsOf`, `flagsSet`; `:1161`, `:1459`, `:7624`, `:8356` `DRAFT.genera[n]` | **Writes** the draft, so `curation.json`, with the keys its registries hold |
| `autosort.js:1234`, `:1240`, `:1254`; `analysis.js:1917`, `:2782`, `:2826`; `proto/fishkey.js:44`-`45` | **Hand-made ids**: `'g:' + name`, `'s:' + id`, `.replace(/^f:/, '')` |

**The tools: the old form.**

| Place | What it does with an id |
| --- | --- |
| `tools/abilityeval.js:71`, `analyses.js:24`, `fallbackeval.js:26`, `memreplay.js:31`, `reachsim.js:61`, `realcheck.js:20`, `rtprep.js:23` | Read the answer log through `idin.js` `idRowsIn`, down to the old form |
| `tools/learnsim.js:368`-`372` | Runs the app, so it holds the scheme (`unitIn`) |
| `tools/calibset.js:150`, `:239` | Reads either form, **writes the scheme** (`calibration-set.json`) |
| `tools/units.js:60` | Builds the registry: each old id through `idUp` |
| `tools/build_fish.py:578`, `:683`; `tools/seaslug_game.py:341`, `:376` | **Mint** unit ids by hand: `"f:" + …`, `"g:" + …` |
| `tools/seaslug_cues.py:92`-`147`; `tools/fish_refs.py:439`, `:482`, `:498`; `tools/tree_section.py:184` | Build or strip a prefix by hand |
| `tools/fish_game.py:262`-`264`, `:612`; `tools/fish_photos.py` | Key the fish's game files by the old IMR entries |
| `tools/studies/` (16 files under `ree256`, `ree26`, `ree395`, `q316`) | Each brings its rows to one form; history, not changed |

**Content files at rest.**

| File | Unit ids it holds | Form |
| --- | --- | --- |
| `data.json` | `gen` (39 keys), `x.gen` (27), `course` (34), `cand` (64), each genus's `look`, `lsrc`, `ap`, `apsrc`, the key's leaves, `cmp` | Bare names |
| `fish.json` | `families[].id` (67), `genera[].id` (239), each species' `family` and `genus`, `lookalikes`; `teach[].id` (64 old entries); `species[].id` (670 Keys) | Prefixed; old entries; Keys |
| `seaslug.json` | `families[].id` (33), `genera[].id` (78), each species' `family` and `genus`; `species[].id` (206 Keys, one of them `x:goniobranchus-sp5`) | Prefixed; Keys |
| `fish-game.json`, `fish-photos.json` | `photos` keys (64 each) | Old IMR entries `t01`… |
| `seaslug-game.json` | `photos` keys (33) | Prefixed (`f:`) |
| `data/cand.json`, `data/fish-cand.json`, `data/seaslug-cand.json` | `cand` keys: 65 names; 662 `s091`; 205 bare taxon numbers, 66 genus names and one informal key | Names and Keys |
| `data/suggest.json`, `judging/` | `by` keys and file names: names, `s091`, bare taxon numbers | Names and Keys |
| `calibration-set.json` | `coral` keys (40) | **The scheme** |
| `data/units.json` | 2,029 entries | **The scheme**, with each entry's old ids |

**`curation.json`** (Pierre's, rule A1; written only by the admin's Publish).

| Part | Unit ids it holds | Form |
| --- | --- | --- |
| Top level (the corals') | `genera` (65 keys), `mont` (8 pairs `A\|B`), `genera[g].out` values (none today), `content` (none published), `flag[].genus` (a name to show) | Bare names |
| `fish` | `genera` (28 keys), `flag[].unit` (3); the content editor's keyed slots would hold one too (`look/f:Angelfishes`; none published) | Prefixed, and **one in the scheme** on `main` until #1921 merges |
| `fish.add` (6,841 values), `fish.phase` keys (photo ids) | none: species Keys and photo ids | unchanged by any step |
| `seaslug` | `flag[].unit` (1) | Prefixed |

**The log and the progress records in the sheet.**

| Tab | Cells with unit ids | Form today |
| --- | --- | --- |
| Answers | Genus shown, Answered, Choices, a duel's Mode, the units of Offered | The scheme in rows logged since each subject's switch; the old form in rows before it. Read as one form (`idRowKept`) |
| RAs and Progress data (the saved copies and summaries) | Each subject's progress, cards, custom quiz, surprise cards | The scheme once the account has saved since its subject's switch; the old form otherwise |
| Replayed, Replayed Fish, Replayed Sea slugs; Stats tabs | Caches | The scheme (made again at each rules version) |
| By genus | The header row | Bare names |
| Reports | Expected, Answered, Suggested genus, Mode | Old form, new rows included |
| Cards | Message (a unit, or a pair) | Old form, new rows included |
| Pages | Genus names, never a unit id | Names, by the addresses decision |

### 1.4 Where the corals differ

- **Their old ids are bare names.** No prefix tells a genus from the words around it, so `idUp` takes only a
  capitalised word for one (`core/tree.js:1465`), and their files need readers of their own (`idsFlatData`,
  `idsFlatCur`). The fish and the sea slugs need neither.
- **Their content is one flat file keyed by name** (`data.json`), where the others have a built tree file with an id
  in each record. Each genus record gets its `name` at read time (`core/tree.js:1808`), because the key was the name.
- **Their curation sits at the top level of `curation.json`**, mixed with the shared keys (`SUBJECTS` `admin.cur`
  `''`, `core/subjects.js:320`), where the others have a part of their own.
- **Two lists of genera are names in code**: `BENTHIC` and `BONUS`, spelt as units by `flatUnits`.
- **Their sheet path is the first, unlabelled one**: a blank Subject cell means coral; the `By genus` tab; the
  summary's `genera` and `review` (`board.gs:22` `sumSubj_`).
- **Their page summary keeps genus names** (`core/visits.js:40`, `PAGES.GENUS`).

All of these are in REE-448's list of coral-only paths (rows D1, D2, H8, H10, Y7, X8) and go with the corals
becoming a tree subject (REE-416). This plan does not repeat that work; §4 says where the two meet.

### 1.5 The crossings between the two halves

Each line is a place where an id made in one form enters code or a file that holds the other.

| Crossing | Translated by | Guarded by a test? |
| --- | --- | --- |
| The sheet's replies to the admin (11 reads) | `idin.js`, `idsRead` | `tests/idin.test.js` for the functions; nothing fails when a new read forgets them |
| The app's flags to the admin's draft | nothing on `main`; #1921 | `tests/flag.test.js` in #1921 |
| The app's reports to the admin | `reports.js:101` `unitOf` | `tests/reports.test.js` |
| A unit's subject, from an old id | `reports.js:70` `unitSubj`: "the first whose prefix fits" | no: a sea slug genus can be taken for a fish's (worked around in #1890) |
| The candidates file (by genus name) to the app's preview | `app.js:4745` | not looked for here |
| Content files to the app, and to the sheet | `idsOfFile` | `tests/idboth.test.js`, `tests/idswitch*.test.js` |
| The admin's Publish to `curation.json` | nothing: the draft's keys are written as they are | the whole-file tests, after the commit is on `main` |
| The builders to the content files | nothing: Python writes the prefixes by hand | `tests/fish.test.js`, `tests/idcontract.test.js`, after the fact |
| The sheet's Reports, Cards and live question | `idIn` at each writer | `tests/idboth.test.js` |
| The tools' reads of the log | `idin.js` | `tests/idin.test.js` |

The pattern of today's failure: the two stores the admin shares with the app, and the admin's own writes, have no
single door. A new shared store, or a new write, is translated only if its author thinks of it.

## 2. The target

**The grammar: unchanged.** `<subject>:<rank>:<Key>`, as `docs/spec/data.md` "Unit ids and the registry" says.

**One form in memory, everywhere.** The app, the admin, the sheet and every tool compute in the scheme. An old form
exists only in a file or a tab that has not been rewritten yet, and in the alias tables.

**One module, one table, two doors.**

- **One core part, `core/ids.js`**, holding what `core/tree.js:1420`-`1913` and the id functions of
  `core/content.js` hold today, cut out unchanged. It is the only place that knows the grammar. Rule S1 and
  Pierre's words of 2026-12-10 ("un module pour une chose").
- **A formatter**, `idOf(subject, rank, key)`, the inverse of `idParts`. It checks the three parts and refuses an id
  that breaks the grammar. Every place that mints an id calls it: `spUnitId`, the admin's and the Lab's hand-made
  ids (§1.3), and the Python builders through `tools/core_cli.js` (REE-421's door from Python to the shared rules).
- **One table of stored forms**, `ID_STORED`: for each file, tab and shared device store, which form it holds at
  rest and where its units sit. It replaces the two homes of "which form is kept" (`idIn`, `idKept`) and the
  per-file knowledge spread over `idsOfFile`, `idsFlatData`, `idsFlatCur` and `idin.js`.
- **An in door and an out door**, `idsLoad(name, value)` and `idsStore(name, value)`: every read of a listed file,
  tab or store goes through the first and comes out in the scheme; every write goes through the second and comes
  out in the form the table gives. Flipping one entry of the table is how a file or a tab moves to the scheme in
  phases B and C: no reader or writer changes then.
- **A door always knows the subject of each id it maps.** An old id does not say its subject (`f:Damselfishes`
  could be a fish's or a sea slug's), so `idUp` needs it. Each entry of the table says where the subject of a value
  is found: the file's own, the part of `curation.json`, a row's Subject cell, a record's subject field. A mapper is
  always called as `(id, subject)`, never with the id alone (§4, "The reader carries each row's subject").
- **The out door translates; it never refuses.** It is not the check at Publish that Pierre answered «Bof» to
  (REE-501). A draft whose ids are in the scheme is written in the file's form, silently, whoever put them there.

**Its tests** (most exist; the new ones are marked):

1. The contract: every unit of every subject has one id that matches the grammar, no duplicate, none equal but for
   case (`tests/idcontract.test.js`).
2. `idOf(idParts(id))` is `id`, and `idParts(idOf(s, r, k))` is `{s, r, k}`, for every unit of `data/units.json`;
   `idOf` refuses each kind of bad part (new).
3. `idUp` then `idDown` is the identity over every old id, and `idUp` is idempotent (exists).
4. **For every entry of `ID_STORED`: `idsStore(name, idsLoad(name, file))` gives the file back byte for byte**, on
   the real file of `main` (new; it generalises `tests/idboth.test.js` "no content file changes when read").
5. **A guard that lists the doors** (new): the admin's reads of the sheet, its reads of a store the app writes, and
   its writes to the draft are each named in one list, and a read or a write outside the doors fails the test. The
   list of device stores that hold unit ids already works this way for the sign-out
   (`tests/idswitchfish.test.js`).
6. The admin under a throw-away spelling (`tests/idspell.smoke.js`, exists): it proves the pages do not depend on
   how an id is spelt.

**The registry** (`data/units.json`) stays the list of every id ever minted. From phase B the builders read it to
check that an id they write was minted, so a new unit is added there first.

## 3. What each stored thing becomes

| Stored thing | Today | Target | Moved in |
| --- | --- | --- | --- |
| Device stores | The scheme | The scheme | done (6a to 6c) |
| Answers rows, saved copies | Mixed by date | The scheme | C2 |
| Reports and Cards rows | Old | The scheme | C1 (new rows), C2 (old rows) |
| `By genus` | Bare names | Retired (question (D), «Oui») | C3 |
| `fish.json`, `seaslug.json`, the game files | Prefixed; old entries | The scheme; the game files by family unit | B1 |
| Sea slug candidates and judging | A bare taxon number | The Key (`s119434`) | B2 |
| `curation.json`, `fish` and `seaslug` parts | Prefixed | The scheme | B3, after §5 question 1 |
| `data.json`, `data/cand.json`, the corals' part of `curation.json` | Bare names | The scheme, in a tree file and a part of their own | with REE-160 (a), (b), (d); §5 question 2 |
| Addresses | Old spelling | Unchanged (decided 2026-12-01) | never |
| Photo ids, species Keys | As they are | Unchanged | never |

## 4. The migration path, in small PRs

Each PR is safe on its own. "Players' records" means what a player would lose or see change: their answers in the
log, their saved progress, what their device stores. Sizes are agent time, checks and review rounds included, read
from merged PRs with `tools/effort.py --like`.

### Phase A: readers and memory. No stored record changes; every PR is reversible by a revert

| PR | What | Lanes | Sheet version | Players' records | Reversible | Proof | Size |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A1 | **The guard and the two missing doors.** The list of doors (§2 test 5). The admin's reads of the stores the app writes, and its writes of a unit into the draft, each through one function. `importFlags` uses it (#1921's line moves there). **Each door takes the unit's subject with its id** (a flag's `s`, the subject of the draft's part): mapping down, as the admin needs today, does not use it, but A3 turns the same doors to map up, which does | `admin.js`, `tests/` | No | None | Yes | Test 5; `tests/flag.test.js`; the admin smoke | about 30 min, as #1672 (28 min) and #1668 (8 min) |
| A2 | **The id module cut out, with its formatter.** `core/ids.js` (a cut of whole statements, no change of behaviour), `idOf`, `ID_STORED` with `idsLoad` and `idsStore` built on the existing readers, **one reader of an answer row for both layouts that carries the row's subject** (below), the hand-made ids of §1.3 replaced (`analysis.js`, `autosort.js`, `proto/fishkey.js`, `reports.js:92`, `reports.gs:106`) | `core/tree.js`, `core/content.js`, `core/parts.txt`, `core/exports.js`, `reports.gs` | Yes (the code moves inside `Code.gs`) | None | Yes | Tests 1 to 4; `core.js` exports unchanged; `tests/idspell.smoke.js` | 1 to 4 h, as #1669 (70 min), #1671 (44 min) and #1760 (4.2 h) |
| A3 | **The admin computes in the scheme.** Its registries keyed by scheme ids; files in through `idsLoad`; its requests name every subject (`idform`), so the sheet answers in the scheme; each of its eleven reads goes through A2's readers, which carry each value's subject and so map up what a tab still holds in the old form (a mapper passed to today's `idin.js` cannot: see below); the draft held in the scheme and written through `idsStore`, so `curation.json` comes out byte for byte as today; `unitSubj` reads the subject from the id. **`idin.js`'s default stays the old form**: the tools that call it with no mapper get exactly what they get today (see "A3 and the tools" below) | `admin*.js`, `reports.js`, `autosort.js`, `analysis.js`; `idin.js` only if a mapper is added, its default untouched | No | None. `curation.json`: unchanged bytes, proved | Yes | A scripted admin session publishes the same bytes before and after; `tests/idspell.smoke.js` admin parts; the admin smoke at 1280 and 390; `tests/idin.test.js` unchanged (the default form), and each tool's output on a fixed log equal before and after | 6 to 13 h, as #1890 (6.5 h), #1722 (5.8 h) and #1737 (12.8 h) |
| A4 | **The tools compute in the scheme, each tool whole.** Each of the seven tools that read the log through `idin.js` moves in one change: its rows (through A2's reader, which carries each row's subject; passing a scheme mapper to today's `idRowsIn` is not enough, see below) **and** everything it compares them with (the genera of `data.json`, a truth file, a model's units, read through `idsLoad`). When the last one has moved, `idin.js`'s default flips and the old-form default is removed. The Python builders mint through `idOf` (`tools/corecall.py`) and still write today's files through `idsStore` | `tools/*.js`, `idin.js`, `tools/*.py`, `tools/core_cli.js` | No | None | Yes | Each tool's output on a fixed log fixture equal before and after, unit ids mapped; each built file byte for byte as before; `tests/idin.test.js` moved to the new default in the same PR | 1 to 4 h, as #1669 (70 min) and #1760 (4.2 h): seven tools, each with its fixture |

After A3, the admin and the app hold the same ids. The flag import needs no translation, a new shared store cannot
bring the wrong form, and the fish-or-sea-slug guess of `unitSubj` is gone.

**A3 and the tools** (Codex on this plan). `idin.js` is shared: the admin loads it, and seven tools require it and
call it with no mapper, so they get the old form. Those tools also compare the rows with names they read
themselves. `tools/abilityeval.js` is the example: it builds `GAME` from the unchanged `data.json`
(`:75`, `C.gameOf(DATA)`, bare genus names), brings its rows down with `idRowsIn` (`:118`), then keeps a confused
genus only when `GAME.has()` it (`:200`, `:312`). If A3 flipped the shared default, the rows would hold
`coral:genus:Acropora`, `GAME` would still hold `Acropora`, no answer would match, and the tool would drop its
confusion updates without an error: a study's results would change silently until A4. So A3 does not touch the
default: a caller that passes no mapper is unchanged. A3 is then safe alone, and so is each tool's move in A4. The
other six tools were not read for this pattern here: A4 reads each one before it moves it.

**The reader carries each row's subject** (Codex on this plan, second round). Mapping **down** needs only the id: an
id of the scheme names its subject. Mapping **up** needs the subject, and today's shared reader does not pass it.
Checked with a script on `main`: a fish row holding `f:Damselfishes`, through `idin.js` `idRowIn` with `idUp` or
`idKept` as its mapper, comes back unchanged, where `core.js` `idRowKept` gives `fish:family:Damselfishes`. A coral
row moves only because a blank subject reads as coral. So "pass the scheme's mapper" is not a sufficient change,
for the admin (A3) or for a tool (A4). Where each reader finds the subject:

| Reader | Calls its mapper with | Where the subject is |
| --- | --- | --- |
| `idin.js` `idRowIn`, `idRowsIn`, `idAnswersIn` (answer rows) | the id alone | The row's Subject, index 17 in both layouts (`core/subjects.js:828` `LOG_SUBJ`, `:837` `rowSubject`; blank is coral). `core/tree.js:1894` `idRowKept` already reads it, for the tab's layout only |
| `idin.js` `idAnswersIn` (`players`) | the id alone | The subject the request was made for |
| `idin.js` `idSavedIn` | the id alone, though `idCopy` offers `(id, subject)` | The saved key's subject, as `idCopy` gives it |
| `idin.js` `idStmIn` | the id alone, though `stateModelsAsk` offers `(id, subject)` | The model's subject, as `stateModelsAsk` gives it |
| `idin.js` `idStatsIn` | the id alone | The subject the statistics were asked for (the caller holds it) |
| `admin-cards.js:56` `cardsParse` | the id alone | The row's Detail, `s`, which the function already reads |
| `idin.js` `idReportRowsIn` | the id alone | **The Reports tab has no Subject column.** From the row's Where (the page's address names its subject) or its photos, as `reports.js:119`-`127` does; else from the registry (below) |

A2 builds this once: one reader of an answer row in `core/ids.js`, for both layouts, replacing `idRowIn` and
`idRowKept` (two copies of one rule today), and every mapper of `idin.js` called as `(id, subject)`. For a value
with no subject of its own, the registry answers: each entry of `data/units.json` lists its old ids, and the first
note measured that no old id is shared by two subjects, so an old id names one unit (measured again here: 2,029
entries, 2,029 old ids, none listed twice). A test keeps that true; an old id two subjects share is left as it is
and listed, never guessed.

Its tests: **old-form rows of all three subjects** (a fish family, a sea slug genus, a coral genus, a duel's Mode,
Choices, a typed answer, a blank Subject) through every reader of the table, each coming out in the scheme; the
same rows already in the scheme coming out unchanged; a saved copy, a model, a statistics reply and a card row of
each subject. A3 and A4 then call these readers; neither merges before them.

### Phase B: the writers switch. No player's record changes; each PR is reversible by a revert that rebuilds the files

Phase B waits for the count of old apps (C0, below). An app shell from before a subject's switch builds its units
straight from the file's ids, so it would not find the player's progress under a file written in the scheme. Rule
W3 lets an old app break, but the first note's §2.3 ordered these steps after the count for that reason, and the
count is what tells whether any such app is left.

| PR | What | Lanes | Sheet version | Players' records | Reversible | Proof | Size |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | **The tree subjects' files written in the scheme.** `fish.json`, `seaslug.json`, `seaslug-game.json`; `fish-game.json` and `fish-photos.json` keyed by family unit instead of `t01` (a split entry's photos go to their family by their species). One `ID_STORED` entry each flips | `tools/build_fish.py`, `fish_game.py`, `fish_photos.py`, `seaslug_game.py`, the data files | No (the live script reads both since v245) | None | Yes | The app's units, photos and pools equal from the old files and the new (`POOLS`, `treePhotos`); the sheet's replay on both; `tests/fish.smoke.js` | 4 to 6 h, as #1760 (4.2 h) and #1722 (5.8 h) |
| B2 | **Sea slug candidates and judging by Key.** `data/seaslug-cand.json` keys and `judging/seaslug/` file names take `s119434`; `data/suggest.json` `by` follows | `tools/fetch_seaslugs.py`, `judging_fish.py`, `seaslug_game.py`, the admin's Candidates | No | None (admin and tools only) | Yes | The admin's Candidates and the game file identical before and after | about 30 min, as #1672 (28 min) |
| B3 | **`curation.json`'s `fish` and `seaslug` parts in the scheme.** How it is written is §5 question 1. The code part: their `ID_STORED` entries flip; a draft saved before the flip is read in | `admin.js`, the file by Pierre's Publish | No | None. Pierre's curation: every choice kept, only keys respelt | Yes: the entry flips back and the next Publish writes the old keys | Every unit's photo lists after `applyCuration` identical before and after (the test of #1737, for the fish) | 4 to 7 h, as #1760 (4.2 h) and #1890 (6.5 h) |

B2 is admin and tools only: it does not wait for the count. The corals' files are not in phase B: see §5
question 2.

### Phase C: the stored records, last

| PR | What | Lanes | Sheet version | Players' records | Reversible | Proof | Size |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C0 | **The count the first note's step 7 needs.** The sheet counts, per day, the app requests whose `idform` does not name **every** switched subject (`idForm(p.idform)` compared with `idSwitchedList()`), in the Deploy log or a line of the Alerts tab. See "What C0 counts" below. **Can merge now** | `requests.gs`, `events.gs` | Yes | None | Yes | Counted once each: a request with no `idform`, one naming only the sea slugs, one naming the sea slugs and the fish. Not counted: one naming all three, in any order; a request of a kind that never carries `idform`; an admin read | 15 to 45 min, as #1670 (16 min) and #1671 (44 min) |
| C1 | **New rows in the scheme.** The Reports and Cards writers and the live question keep the scheme (`idIn` becomes `idKept` at `reports.gs:65`, `events.gs:70`, `live.gs:42`). Their readers already read both forms | `reports.gs`, `events.gs`, `live.gs` | Yes | New report and card rows only; nothing a player sees | Yes before C2 | `tests/idboth.test.js`; the admin's Inbox and Cards views on mixed rows | about 1 h, as #1671 (44 min) and #1669 (70 min) |
| C2 | **Backup, then the one rewrite** (the first note's step 8, approved 2026-11-26). The Answers tab to pCloud and the backup checked first. Then one one-shot: the unit cells of Answers (Genus shown, Answered, Choices, a duel's Mode, Offered), the blank Subject, Rank and Taxon cells of the oldest coral rows, the Reports cells, every saved copy and summary; the Replayed rows dropped and the statistics rebuilt. The Cards rows too if §5 question 4 says so. Each cell is mapped with its row's subject: the Subject cell for Answers, the Detail's `s` for Cards, the Where, the photos or the registry for Reports (no Subject column); a report row whose subject cannot be told is left as it is and counted in the Deploy log | `once.gs`, `answers.gs` | Yes | **Every player's rows in the log and their saved copy are rewritten.** No answer, time, score or progress value changes; only how units are spelt | By the inverse map (`idDown`, one to one) and by the backup; not by a revert | On an extract before it runs: each player's replay equal before and after (the first note's §4 B5, with `tools/studies/ree256/`). After: a fresh extract holds no old form; the Deploy log's counts | 4 to 13 h, as #1760 (4.2 h, a one-shot of this kind) and #1737 (12.8 h) |
| C3 | **Clean-up, store by store** (rule W3). The reading of the old form is removed **only for a store whose rows C2 rewrote** and whose entry of `ID_STORED` says the scheme: the Answers rows (`idRowKept`), the saved copies (the `renameUnits` of `board.gs:240` and `pools.gs:174`), the Reports rows that were rewritten, and with them the down-map of `idAsk` and the admin's and the tools' two-form reads of those stores. **A store left in the old form keeps its translation**: the Cards tab under §5 question 4 (b) or its fallback, and any report row C2 could not attribute. Kept for good: the translation of what the sheet receives, the alias tables, the registry | `core/ids.js`, `requests.gs`, `answers.gs`, `board.gs`, `pools.gs`, `sync.js`, `idin.js` | Yes | None. An app from before the switches stops being answered in its form: it must update (rule W3) | Yes, by a revert, while the alias tables stay | The first note's §4 A10 (a device state saved before the switch loses nothing); `tests/subject-neutral.test.js` | 5 to 10 h, as #1679 (5.0 h) and #1686 (10.1 h) |
| C4 | **One replay path; `By genus` retired** (the first note's step 11; REE-28) | `requests.gs`, `board.gs`, `sync.js` | Yes | None | Yes | The board's percentages and each subject's hold unchanged | Sized with REE-28's step, not here |

**What C0 counts** (Codex on this plan). An app builds its `idform` from the subjects its own build has switched
(`core/tree.js:1516` `idSwitchedList`, `:1519` `idformParam`). The three switches merged one at a time, so three
kinds of old app exist, and two of them send an `idform` that is not empty:

| App build | Its `idform` | Ids it still holds in the old form |
| --- | --- | --- |
| Before the sea slugs' switch (#1714) | none | every subject's |
| Between the sea slugs' and the fish's (#1722) | `seaslug` | the fish's and the corals' |
| Between the fish's and the corals' (#1737) | `fish,seaslug` | the corals' |
| Since the corals' | `coral,fish,seaslug` | none |

So "has an `idform`" is the wrong test: it would read the two middle rows as current and could show zero while
those apps are still in use. The count is of requests whose named subjects are fewer than the script's switched
subjects. Two more points keep the count honest:

- **Only the kinds of request that always carry `idform`** are counted: the load, the save, the anonymous send, a
  subject's statistics, the player-state models and the live game (`sync.js:659`). An events or a report post never
  carries it, from any app.
- **The admin's reads are told apart.** On `main` the admin sends `idform` on one request only (`admin.js:10958`);
  its other reads would each count as an old app until A3 makes them name every subject. Its plain `?stats=1`
  without a token (`admin.js:10957`) looks like an app's request: C0 must say how it tells it apart, or the count is
  read only once A3 is live.

**Why C3 goes store by store** (Codex on this plan, second round). The admin's Cards view matches each card seen
with the answers that followed it by the unit's id: a card's key is built from the card row's unit
(`admin-cards.js:117`), an answer's from the answer row's (`:139`). Once the answer rows are in the scheme (A3 in
the admin's memory, C2 on the sheet), a card row still spelt `f:Damselfishes` matches no answer unless it is mapped
up on read, and every answer would then be counted as given with no card before it. So a store's translation is
removed only once its own rows are rewritten. If the Cards rows are not rewritten (§5 question 4, option (b), also
its fallback), the Cards tab's entry in `ID_STORED` stays "old rows inside" and its reader keeps mapping up, for
good: a declared exception to rule W3's "no permanent double reading", named in the table with its reason.

**The order that matters.** A1 to A4 in that order, A1 first because it is the smallest and closes today's gap. C0
any time. B after C0 shows no old app. C1, then C2 after the window and the backup, then C3. B and C1 do not depend
on each other.

## 5. Questions for Pierre

None of these is decided. Each has a fallback that changes no stored record and can be undone, and the work of
phase A goes on with the fallback meanwhile. Numbered here for this plan; the integrator gives the ledger numbers.

Costly to undo, so a second opinion from another model family (an Astra pass) is normal for this kind of choice
(`docs/INTEGRATOR.md`, "Which models carry a study"). The integrator will propose one to Pierre.

**1. The fish and sea slug parts of `curation.json`: how their unit keys take the new spelling.**

*Context.* `curation.json` holds your photo choices. In it a fish family is still written `f:Damselfishes`; the app
writes `fish:family:Damselfishes`. Today's red `main` came from one line written in the app's spelling. Changing
the spelling of every key changes no choice of yours: 28 fish family keys and the unit of 4 flags (3 fish, 1 sea
slug). Rule A1 says no pull request writes this file, and a bulk change to it is asked first.

- (a) **The admin prepares it and you publish it.** Once the admin holds the new spelling (A3), it shows the change
  as one draft ("28 fish keys respelt, no choice changed"), and it is written by your Publish, as every curation
  change is. *Recommended:* it needs no exception to rule A1.
- (b) A pull request rewrites the keys once, under a one-off exception to rule A1 like the one you gave on
  2026-12-11 for one line.
- (c) The file keeps its spelling for good, and the admin translates on every read and write.

*Fallback, and what runs until you answer:* (c). It is what phase A builds anyway; nothing is rewritten.

**2. The corals' files: respell them now, or once, when they become a tree like the fish.**

*Context.* The corals' data file (`data.json`) and their part of `curation.json` are keyed by the genus name,
`Acropora`. Two things are planned for them: the new spelling (this issue), and a new layout that makes the corals
a tree subject like the fish (REE-416; REE-160 (a) and (b), not yet put to you). Each is a rewrite of the same two
files, which the app, the sheet and the tools all read.

- (a) **One rewrite**, when the tree layout is decided: the new spelling comes with it. Until then the names stay,
  read through the one door. *Recommended:* one change of format instead of two on the files everything reads.
- (b) Two rewrites: the keys respelt now, in today's layout, and the layout later.

*Fallback:* (a)'s waiting state, which is today's.

**3. The one rewrite of the log and the saved copies (C2): what proves the waiting window.**

*Context.* On 2026-11-26 you said «ok pour les 2» to: after 14 days <!-- effort-ok: a waiting window, not an
estimate --> with no old app, and a backup to pCloud, the log, the report cells and the saved copies are rewritten
once in the new spelling. The count that was to show "no old app" was never built, so today nothing proves the
window. An old app here is any app from before the corals' switch of 2026-12-03, those of the two days between
the three switches included (§4, "What C0 counts"). The log gives a partial view: an answer sent by an app older than the switch is marked as such in its row.

- (a) **The count is built now (C0), and the 14 days <!-- effort-ok: a waiting window, not an estimate --> run from
  the day it is live.** The log's marks since 2026-12-03 are read at once, as an early signal. *Recommended:* only
  the count sees an old app that opens without answering.
- (b) The window is taken as started on 2026-12-03, on the log's marks alone, and the rewrite may run from
  2026-12-17.
- (c) No rewrite: the sheet keeps reading old rows through its translation, for good. This goes against rule W3
  (no permanent double reading).

*Fallback:* nothing is rewritten; the sheet reads both spellings as it does today.

**4. The Cards tab: is it part of the same rewrite.**

*Context.* The sheet keeps a tab of the cards and comparisons each player has seen, with the unit's id. Your answer
of 2026-11-26 named the log, the report cells and the saved copies; it did not name this tab. It is read only by
the admin's Cards view.

- (a) **Its old rows are respelt in the same one-shot, under the same backup.** *Recommended:* no reader keeps two
  spellings afterwards.
- (b) Its old rows stay as logged, and the admin's Cards view keeps reading both spellings, for good. The clean-up
  (C3) then leaves this tab's translation in place: without it the view would count every old answer as given with
  no card before it. It is one declared exception to rule W3 (no permanent double reading).

*Fallback:* (b).

**Not asked, and why.**

| Point | Why no question |
| --- | --- |
| The grammar, the registry, the alias tables | Decided 2026-11-27 («oui» to the principle) |
| Tree subjects' content files written in the scheme (B1), sea slug candidates by Key (B2) | The first note's steps 10 and §2.6, under the same principle; no player's record; rebuilt by a tool, so a revert undoes them. The integrator's call, to record in each PR |
| The module, `idOf`, the table of stored forms, the doors (A1 to A4) | Implementation with no stored change; rule S1 and his words of 2026-12-10 |
| The Reports cells in C2 | Named in his answer of 2026-11-26 |
| `By genus` retired | 2026-11-26 17:15: «Oui» |

## 6. What can run in parallel with tonight's other work

Read from the files of the open PRs on 2026-12-11 at about 19:00 Manila (rule W27: one open PR per sensitive file).

| PR of this plan | Its lanes | Tonight |
| --- | --- | --- |
| A1 | `admin.js`, `tests/` | `admin.js` is also in #1909 (the level question's removal). **Can run** once #1909 merges or if it carries `needs-pierre`; no overlap with the engine refit (#1911: `core/rules.js`), the Home work (#1917 is a prototype page; a build of it would take `home.js` and `app.js`, a guess) or the guest card (#1924: `app.js`, `quiz.js`, `sync.js`, `live.js`, `tour.js`) |
| C0 | `requests.gs`, `events.gs`, a sheet version | **Can run now**: no open PR touches those parts. It takes its version at merge behind the open PRs that also change the script (#1913, #1918, #1920, #1923) |
| A2 | `core/tree.js`, `core/content.js`, `core/exports.js`, `core/parts.txt` | **Waits**: `core/tree.js` is in #1918 and #1923, `core/exports.js` in six open PRs. No conflict with the refit's own part, but a cut of `tree.js` under two open PRs would collide |
| A3 | `admin*.js`, `reports.js`, `autosort.js`, `analysis.js` | **Waits** for A1 and A2; `admin.js` is in #1909 |
| A4 | `tools/`, `idin.js` | After A3. `idin.js` is in #1909; `tools/build_fish.py` is in #1923 and #1926 |
| B1 | The builders and `fish.json` | After C0's count. `fish.json` and `tools/build_fish.py` are in #1923 and #1926 tonight |
| C1, C2, C3 | `.gs` parts, `sync.js` | Not tonight: C2 waits for the window and §5 question 3; `sync.js` is in #1909 and #1924 |

So tonight: **C0**, and **A1** as soon as `admin.js` is free. Neither touches the refit branch
(`claude/ree478-refit`), the Home work or the guest card.

Later that evening #1909 merged: `admin.js`, `idin.js` and `sync.js` are free of it, so A1 could start (REE-503),
and C0 is open as #1932 (REE-502). The table above is the state at about 19:00.

## 7. What was checked and how, what was not (rule W11)

**Checked.**

- Read: REE-256 with its 42 comments and 16 attached PRs; REE-501, REE-421 and REE-451 with their comments;
  REE-160 and REE-416 (descriptions); the first note in full; the three switch decision records; the switch check
  (2026-12-02); `docs/spec/sync.md` "Unit ids in both forms", `docs/spec/data.md` "Unit ids and the registry",
  `docs/spec/answer.md` "Record formats"; rules S1, D1 to D5, A1, W3, W14 to W19, W27; the coral-only paths study's
  rows on ids (2026-12-10); #1921's description and files.
- Searched with `grep` on `main` at `11cc3741`: every call of the id functions in `*.js`, `core/*.js`,
  `proto/*.js`, `tools/` and `tools/sync/src/*.gs`; hand-written prefixes (`'f:'`, `'g:'`, `'s:'`, `'sci:'`,
  `startsWith`, `replace(/^f:/`) in JS and Python; the admin's reads of the sheet and of device stores; `idform` in
  the sheet's parts.
- Measured with two read-only scripts (scratchpad, not committed): the form of every unit key in the content and
  data files at the root and under `data/`, and every key or value of `curation.json` that is a unit, through
  `core.js` `idParts`. The counts of §1.3 are their output.
- The sizes: `python3 tools/effort.py --like` on the fifteen PRs cited.
- Codex's four findings on this plan, each against the code before the plan changed: an app's `idform` is its own
  build's switched subjects (`core/tree.js:1516`-`1520`), so a build between two switches sends a partial one;
  `tools/abilityeval.js:75`, `:118`, `:200`, `:312` compares rows from `idRowsIn` with names from `data.json`;
  `admin-cards.js:117` and `:139` match a card and an answer by the unit's id; and, with a script (scratchpad, not
  committed), an old fish or sea slug row through `idin.js` `idRowIn` with `idUp` or `idKept` comes back unchanged,
  as does a fish saved copy through `idSavedIn`, where `idRowKept` and `idCopy` translate them.
- That no old id of `data/units.json` is listed by two entries (a script, scratchpad): 2,029 entries, none.
- The lanes: the file lists of the open PRs, through the GitHub REST API.

**Not checked.**

- The real sheet. Nothing here read it. Which forms the Answers, Reports and Cards rows hold is read from the code
  that writes them and from the switch check of 2026-12-02, not from the tabs. How many rows since 2026-12-03 carry
  an old app's mark (§5 question 3) is not counted.
- Whether any app from before the switches is still in use: that is what C0 measures.
- The line numbers of `admin.js` writes into the draft beyond the four `DRAFT.genera[n]` sites and the flags: A1's
  guard is what lists them all; this note names the pattern, not every site.
- `tools/studies/`: counted, not read file by file.
- How many Reports rows name a unit whose subject neither the Where, the photos nor the registry can tell (C2
  leaves those as they are): not counted; it needs the tab.
- In which form the sheet answers the admin's `readAnswers`, `readReports` and `readEvents` once the request names
  every subject: read from `docs/spec/sync.md` ("the admin's readers stay in the old form"), not from each handler.
- The behaviour of an app shell from before a switch on a file written in the scheme (phase B's reason to wait): it
  is read from the first note's §2.3 and from `core/tree.js` `treeGen`, not run.
- The registry's demonstrations the issue's description asks for (a historical export, two aliases of one taxon, an
  organisation's label): the first note's §2.1 and its test A12 cover them; `tests/registry.test.js` and
  `tests/registrycontent.test.js` exist and were not re-read here.

**Guesses (labelled).**

- The sizes of A3, C2 and C3: their ranges are wide because the closest measured PRs are (#1737 took 13 Codex
  rounds).
- That `idsStore` can give `curation.json` back byte for byte from a draft held in the scheme. `idDown` is one to
  one over today's ids, and #1921 found that `idsRead` round-trips the file's layout; a keyed slot's name and a
  pair's order are the cases test 4 must prove before A3 merges.
- That the game files keyed by family (B1) need no rules version: the photos in play are the same set, keyed
  differently. The first note's §2.4 says so; B1's proof must show equal pools.
