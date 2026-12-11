# One id scheme, everywhere: the full switch and the PRs to get there (2026-12-11)

Plan (docs only, read-only on code, data and the sheet) for [REE-256](https://linear.app/reef-id/issue/REE-256). Its
inventory (§1) reads `main` at `11cc3741`; the rest was rewritten late on 2026-12-11 after Pierre's answer of 21:55
Manila, on `main` at `be5fd54d`. It follows the design note
[2026-11-23-one-id-scheme.md](2026-11-23-one-id-scheme.md) ("the first note" below), whose steps 0 to 6c are merged.

**Status:** a plan. Nothing is built or migrated here. Two questions are left for Pierre (§5); neither is recorded
as decided.

**Why now.** On 2026-12-11 `main` went red (commit `00a697cc`). The admin copied a flag raised in the app into
`curation.json`. The app spells a unit `fish:family:Damselfishes`; the file held `f:Damselfishes`. #1921 fixed that
one writer. The cause is wider: half of the system holds the new ids and half the old, and every crossing between
them is a translation someone must remember (§1.5 lists more than 30).

**Pierre, 2026-12-11 21:55 Manila:**

> «il faut que ça soit les nouveaux identifiants partout pareil. … Les identifiants complets, donc le format sujet,
> rang, clé, il faut que ça soit partout pareil, et du coup il faut faire la traduction partout, et il faut pas qu'il
> y ait des endroits qui convertissent encore de l'ancien vers le nouveau ou du nouveau vers l'ancien. C'est on
> bascule tout vers le nouveau format, point. Tout ce qu'ils utilisent. On fait pas de choses à moitié. … On modifie
> tout ce qui touche, y compris du coup les outils qui lisent les anciens identifiants.»

**Short answer.**

- **The end state: `subject:rank:Key` in every file, every tab, every store and every tool, and no code that turns
  one spelling into the other.** The alias tables, `idUp`, `idDown`, `idIn`, `idKept`, `idAsk`, `idRowIn`,
  `idRowKept`, `idin.js`, the admin's doors and every reader of two forms are deleted at the end (§2).
- **The way there keeps every step safe on its own.** Readers first hold the scheme and accept either spelling; then
  each file and each tab is rewritten with its writer; then the readers of two forms are deleted. The scaffolding
  lives for the length of the switch, not for good (§4).
- **No player loses a record.** A gate at the sheet refuses a request from an app shell that still holds old ids,
  stores nothing from it, and the shell updates itself within minutes; its queue is kept and sent by the new shell
  (§3).
- **#1933 (the admin's doors) should merge first** (§4.1). Its guard, which lists every crossing, becomes the proof
  at the end that no conversion is left.
- **Two questions for Pierre** (§5): how `curation.json` is respelt under rule A1, and when the device's own
  one-time move is deleted.
- **Nine PRs can be built in parallel tonight** without two of them on one sensitive file (§6).

## 0. What is decided, and what his words of 21:55 change

**Built** (REE-256's attachments and comments; each merged unless said):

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
| the flag's unit, the one writer of 2026-12-11 | #1921 | merged |
| 7, the count of requests from old app shells | #1932 (REE-502) | open, queued |
| the admin's doors and the guard of every crossing | #1933 (REE-503) | open, ready, held |
| 8 to 12 | none | this plan |

**Decided, with Pierre's words.** The scope of each is kept as he gave it:

| Point | His words |
| --- | --- |
| Rewriting data to make the subjects alike | 2026-11-23 21:31: «je suis d'accord pour réécrire des données à partir du moment où on vise à homogénéiser et à rendre plus simple l'ensemble» |
| Coral genera get an id like the others | 2026-11-26 17:15: «oui!» |
| The principle: ids `subject:rank:Key`, minted once and frozen, the taxon a separate attribute | 2026-11-27 ~08:43: «oui» |
| The log, the Reports cells and the saved copies rewritten once, after a backup to pCloud | 2026-11-26 17:18: «ok pour les 2» |
| The coral cache tabs renamed, `By genus` retired | 2026-11-26 17:15: «Oui, et ce sont des détails d'implémentation…» |
| A device that comes back late with an old app loses nothing | 2026-11-26 17:22: «Il faut prévoir ce qu'il se passe si quelqu'un se reconnecte sur son app après longtemps, depuis une vieille version» |
| The device moves its stored ids once, then never reads the old form | 2026-12-01 13:48: «oui» |
| No old address is read | 2026-12-01 13:45: «En alpha on s'en fout de perdre des anciens liens» |
| One module per rule, whatever the language | 2026-12-10 06:39 (REE-421): «Ce principe d'avoir un module pour une chose, quel que soit finalement le langage de code, moi j'aimerais qu'il soit appliqué partout» |
| A check at Publish that refuses a file | 2026-12-11 18:21 (REE-501): «Bof». Not built, not proposed here |
| **The new ids everywhere, no conversion left, the tools included** | **2026-12-11 21:55, quoted above** |

**What the 21:55 words settle in this plan's earlier draft.** Its four questions are answered by them:

| Earlier question | Answer read from his words |
| --- | --- |
| 1. `curation.json`'s fish and sea slug keys: respelt, or translated for good | Respelt («partout pareil»), and the corals' keys with them. Only **how** it is written under rule A1 is left (§5 question 1) |
| 2. The corals' files: now, or with their tree layout | Now («On fait pas de choses à moitié») |
| 3. The log's one rewrite | It goes ahead, with its backup (approved 2026-11-26) |
| 4. The Cards tab | Rewritten with the rest («Tout ce qu'ils utilisent») |

**What they change in earlier answers.** Each line is a reading of his words, made with the coordinator on
2026-12-11; it is said here so that it can be corrected.

| Earlier answer | Becomes | Why it is safe |
| --- | --- | --- |
| "Old ids translated on receipt for good" (2026-11-27, «oui») | The sheet stops translating once its tabs are rewritten: «il faut pas qu'il y ait des endroits qui convertissent encore» | The gate of §3 refuses an old shell's request whole, so nothing in an old spelling is stored or lost |
| The 14-day <!-- effort-ok: a waiting window, not an estimate --> window before the rewrite (2026-11-26) | Not waited for. The window was there so that no old shell was still being answered in its own spelling | The gate makes an old shell update instead; #1932 counts how many will meet it |
| The corals' curation keyed by names "in phase 1" (2026-11-26, the integrator's call) | Respelt now | — |
| Addresses keep the old spelling (the first note §2.1, the integrator's choice) | An address spells the same three parts (§2) | Old links are not kept (2026-12-01 13:45) |
| The device moves its ids once (2026-12-01 13:48) | Unchanged as a migration. **When its code is deleted is §5 question 2**: it is the last conversion left, and his words of 2026-11-26 17:22 depend on it | Until he answers, it stays, alone and fenced |

Still open elsewhere, and not asked here: a standing exception to rule A1 for encoding-only repairs (REE-501), and
the layout changes that make the corals a tree subject (REE-160 (a) to (d), REE-416). This plan respells the
corals' files in today's layout; the tree layout stays its own decision.

## 1. Inventory: every place a unit, photo or species id is written, read, parsed or compared

Line numbers and "on `main`" are those of `11cc3741`, before #1921, #1932 and #1933; they move. Counts come from a
read-only script in the scratchpad (not committed) that reads each file's keys and asks `core.js` `idParts` for
their form. This is the list of what must hold the scheme, and of the conversions to delete, at the end (§2).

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
app version. Step 7 of the first note was not built; #1932 (REE-502) builds it.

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

All of these are in REE-448's list of coral-only paths (rows D1, D2, H8, H10, Y7, X8). The bare names, the
names in code and the page summary's names end with this plan (F2, F4, S2 and S3). The flat layout of `data.json`,
the top-level place of the corals' curation and the first sheet path are the tree question (REE-416, REE-160,
REE-28), not this plan's.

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

The pattern of today's failure: the two stores the admin shares with the app, and the admin's own writes, had no
single door. A new shared store, or a new write, was translated only if its author thought of it. #1933 gives them
a door and a guard; the end state has no crossing at all.

## 2. The end state

**One grammar, one spelling.** A unit is `<subject>:<rank>:<Key>` (`docs/spec/data.md` "Unit ids and the
registry"), in full, wherever a unit is named: a key or a value in a JSON file, a cell of the sheet, a key of a
device store, a variable in the app, the admin or a tool.

**In a path, the same three parts.** A colon is not safe in a file name, and an address already has its subject in
front. So a file path and an address spell the three parts with `/`: `judging/fish/species/s091.json`,
`#fish/learn/family/Damselfishes`. One pair of functions reads and writes that form from the parts; no table, no
old spelling.

**One small module.** `core/ids.js` holds the grammar (`ID_RE`, `ID_RANKS`), `idParts(id)`, its inverse
`idOf(subject, rank, key)`, which refuses a part that breaks the grammar, and the path form. Nothing else about ids
is code. The Python tools reach it through `tools/core_cli.js` (REE-421's door), never through a copy.

**What every store holds at the end.**

| Store | Today | At the end | Moved by (§4) |
| --- | --- | --- | --- |
| The app's memory, the device's stores | The scheme (since 6a to 6c); the report and event queues as queued | The scheme | done; A1 for the two queues |
| The admin's memory, its draft | Old | The scheme | R4 |
| The JS tools that read the log | Old | The scheme | R5 |
| `data.json`, the instance's coral layer, `picks.json`, `BENTHIC` and `BONUS` in code | Bare names | The scheme; each genus record carries its `name` | F2 |
| `fish.json`, `seaslug.json`, `seaslug-game.json`, `fish-phases.json` | Prefixed; species by Key | The scheme | F1a (units), F1b (species, after K2) |
| `fish-game.json`, `fish-photos.json` | Keyed by the IMR entries `t01`… | Keyed by the family unit | F1b (after K2) |
| `data/cand.json`, `data/fish-cand.json`, `data/seaslug-cand.json`, `data/suggest.json` `by`, `judging/` | Names, Keys, bare taxon numbers | The scheme; `judging/<subject>/<rank>/<Key>.json` | F3 |
| `curation.json`, all three subjects (65 coral genera, 8 pairs, 28 fish families, 4 flags, 6,841 `fish.add` values) | Names; prefixed; species by Key | The scheme | F4 |
| `calibration-set.json`, `data/units.json` | The scheme | The scheme | done |
| Every Python tool | Hand-made prefixes and names | The scheme, minted by `idOf` | F1a, F1b, F2, F3, F5 |
| Answers rows, saved copies and summaries | Mixed by date | The scheme | S3 |
| Reports and Cards rows, the live question | Old | The scheme | S2 (new rows), S3 (old rows) |
| The Pages summary's genus map | Genus names, sent by the app | Units | A2 (new rows, the sheet reading first), S3 or A2's one-shot (old rows) |
| `By genus` | Bare names in its header | Retired (2026-11-26, «Oui»); respelt until then | S3, after R4; then REE-28 |
| Addresses | Old spelling, translated | The three parts as a path | A2 |

**What is deleted at the end** (Z1, S4). The alias tables (`ID_ALIASES`, `SUBJECTS` `idKeys`, `renamed.scheme`);
`idUp`, `idDown`, `idIn`, `idAs`, `idKept`, `idAsk`, `idForm`, `idformParam`, `idformField`, `idSwitched`; the
mappers (`idKeys`, `idList`, `idRecord`, `idUnits`, `idCopy`, `idBoard`, `idSummary`, `idEntry`, `idReport`,
`idReplay`, `idStats`); the file readers (`idsRead`, `idsOfFile`, `idsFlat`, `idsFlatData`, `idsFlatCur`);
`idRowKept`; `renamedId`, `unitIn`, `renameUnits`, `renameLogEntry`; `routeDown`, `routeUp`; `LEVELS` `pre` and
`SUBJECTS` `sheets` (the prefixes `f:`, `g:`, `s:`, `sci:`); `idin.js` whole, with `idRowIn` and the admin's
`doorIn` and `doorOut`; the request field `idform`; the cache keys' `~s` mark; the sheet's one-shots once they have
run. The device's one-time moves (`idsMove`, `unitJobs`, and A1's move of the two queues) are the last, under §5
question 2.

**What his words are not read to cover**, said here so that nobody reads them wider or narrower by accident:

- **Photo ids stay as they are** (`acropora-cand-174426778`, `fish-s001-cand-187955100`). A photo is not a unit;
  its id is an opaque name that keys the curation, the photo memory, the log's Photos column and the files on R2
  (the first note's §2.5).
- **A species is named by its full id too.** Today a species record is `s091` and its two units are `s:s091` and
  `sci:s091`. At the end the record, `curation.json` `fish.add`, the candidates' keys, a photo's `sp` and
  `fish-phases.json` all say `fish:species:s091`; the unit asked by its scientific name is `fish:sciname:s091`.
- **The IMR lecture's fish entries (`t01`…) are not units.** They stay as the entries of `fish.json` `teach`. What
  goes is their use as an old unit id: the table `FISH_RENAMED` leaves the code, each entry names its family in the
  data, and the game files are keyed by family.
- **Names are not ids.** A taxon's name in `data/presence.json`, `data/names.json` or a photo's `t` is unchanged.
- **The registry keeps each unit's former ids** (`data/units.json` `old`) as history that no code reads. It is how
  a person, or the tagged converter of §4.4, reads an export from before the switch.

**The proof that nothing converts any more.** Two tests, kept for good:

1. `tests/iddoors.test.js` (from #1933): its list of every crossing, each with its door, ends with every entry
   saying "no door", and the door functions gone.
2. A new `tests/idsonly.test.js`: every unit key and value of every content file, of `curation.json` and of the
   in-memory sheet's tabs after the one-shot passes `idParts`; none of the deleted names is defined or called in
   the repository outside `docs/` and the tagged history; no source file builds an id with a hand-written prefix;
   the sheet's patterns for a unit cell are the grammar's.

## 3. Old app shells: what an installed old shell does, and the gate

When every file and the sheet speak only the scheme, a shell built before the corals' switch (2026-12-03) still
holds old ids for at least one subject. Read from the code on `main`:

| Case | What happens today | Where |
| --- | --- | --- |
| The installed app is opened online | The page itself comes from the network, so the new shell starts at once | `sw.js:286`-`316`: the page is revalidated; the cached copy is served only offline or after 2 s on a slow link |
| It is opened on a slow link, or offline | The old page starts, with **its own** cached copies of `data.json`, `fish.json` and the game files: they are fetched under a versioned address and cached first, so an old shell never reads a new file. Offline it sends nothing | `sw.js:25`-`60` (`SHELL`), `:266`-`284` |
| A page was left open | The new worker asks it its version; it reloads at its next page change or when it comes back into view. A page too old to answer is reloaded by the worker | `app.js:4851`, `:4078`, `:4866`; `sw.js:132`, `:159` |
| The old page fetches the one unversioned data file, `curation-play.json` | It gets the new file. A shell from before its subject's switch does not find its units in it: the photo choices are not applied for the minutes that page lives. No record is involved | `app.js:4477`; `sw.js:60` |
| The old page saves, loads or sends answers | **The sheet translates what it receives**, in any spelling | `requests.gs`, `answers.gs:70` |

Only the last line can cost a record once the translation is gone. So the sheet gets a **gate**, built before
anything is rewritten:

- **Two checks, each on the kinds of request it fits** (the table below). The first, on `idform`: a request of a
  kind that always carries the field is refused when its `idform` does not name every switched subject (the test
  #1932 already makes, `events.gs` `idformSeen_`). It is retired in a sheet deployment of its own (S4) **before**
  any app stops sending the field (§4.3). The second, on the grammar: a unit that a request carries must be spelt
  in the scheme. That one is validation, not a conversion, and it stays.
- **How it refuses a load, a save or an anonymous send.** The whole request, before anything is logged or written,
  with `{ok: false, error: 'update'}` and no `log` field. The app drops an answer from its queue only when the
  reply's `log` confirms it (`sync.js:1272`), so a refused request leaves the queue whole.
- **What the shell does next.** A shell that knows `update` asks its worker for the new version and reloads at
  once (A3). An older shell treats the reply as a failed save and keeps its queue; its worker's own check reloads
  it within minutes, as above.
- **What the new shell does with an old device.** At its first start it moves the device's stores once
  (`core/content.js:69` `idsMove`: the progress, the cards, the queues, the answers kept for a restore), then sends
  the queue. Nothing is lost. This one-time move is the only conversion that must outlive the switch for a while:
  §5 question 2.
- **What the gate records.** Each refused device once, in the Events tab, as the sheet already does for a shell
  left behind (`events.gs:42` `behind_`), and a count in the admin beside #1932's.

**Every kind of request today's app sends, and which check it gets** (Codex on this plan, fifth round; read from
every `sheetFetch` and `sheetCall` of the app's scripts on `main`). A request that today's app sends without
`idform` must never meet the first check, or the newest app itself would be refused:

| Request | Where | Sends `idform` today | Carries units | The `idform` check | The grammar check |
| --- | --- | --- | --- | --- | --- |
| The pooled statistics, the player-state models | `sync.js:147`, `:180`, `:196` | Yes | In the reply only | Yes | Nothing to check |
| The load (POST, or GET for an older script) | `sync.js:290`, `:305`, with `:327` | Yes | In the reply only | Yes | Nothing to check |
| The save | `sync.js:1243` | Yes | Answers, the saved copy, the summary | Yes | Yes: refused whole |
| The anonymous send | `sync.js:2030` | Yes | Answers | Yes | Yes: refused whole |
| The live game (start, host, join, poll, answer) | `live.js:255` | Yes, on every call | The question's choices, an answer | Yes, where #1932 counts (start, host, join) | Yes |
| **The reports** | `sync.js:1609` `sendReports` | **No** | The unit expected and the one answered | **No: exempt** | Yes, per report (below) |
| **The events** (errors, load times, pages, cards and comparisons seen) | `sync.js:2171` `sendEvents` | **No** | A card's unit, a comparison's pair | **No: exempt** | Yes, per card event (below) |
| The probe of the script's version | `sync.js:346` | No | None | No: exempt | Nothing to check |
| The leaderboards, the achievements | `progress.js:600`, `:1323` | No | None sent | No: exempt | Nothing to check |
| The account's own deletion | `sync.js:2847` | No | None | No: exempt | Nothing to check |
| The admin's reads and writes (its token, or `av=admin`) | `admin.js` | On one read only, until R4 | A merged copy, in the old spelling until R4 | No: exempt, as #1932 does | **Not until R4 is live**: the admin still sends and reads the old spelling. S4 puts it under the check, so S4 comes after R4 |

**Reports and events need no change in the app.** They are outside the `idform` check, so today's app passes as it
is. Their units get the grammar check, one item at a time, and nothing is dropped:

- **A report.** The well-formed reports of a batch are written (a report already in the tab is skipped by its id,
  `reports.gs`). If one names a unit that is not spelt in the scheme, the reply does not say `rep`. The app removes
  reports from its queue only on `rep` (`sync.js:1615`), so the batch stays, and the written ones are skipped when
  it comes again. Today such a unit is written as a blank cell (`whole_`): a lost value, which the gate ends.
- **A card or a comparison seen.** The same: the well-formed events are written (an event already in its tab is
  skipped by its id, `events.gs`), and a batch that holds a card event with a malformed unit is answered without
  `ev`. The app removes a batch only on `ev`, `input` or `busy` (`sync.js:2176`), so it stays. Today such an event
  is left out of the tab silently (`events.gs:66` `cardClean_`). The queue holds 50 events at most, so one that
  could never be respelt cannot hold more than that.
- **How a queued old-format report or event passes.** A1 is live before S2 is deployed: at the phone's next start
  its own one-time move respells both queues (§4.3, "The queues' own marker"), and the next send is well formed. A
  shell from before A1 keeps its batch, updates within minutes as above, and the new shell makes the move.
- **What a report's unit can be** is for S2 to list before it validates: a unit, nothing (a page's feedback), and,
  from a species sheet, the sheet's own id, which today joins a prefix and a unit (`reports.js:92`). Until A2
  respells the sheets, S2 takes that form as today's app sends it. Not checked here against the Reports tab.

The gate's proof (S2): three shells checked out from history (before 6a, between 6b and 6c, after 6c), each with a
device state holding queued answers, run against the gated script on the in-memory sheet. Each ends with every
queued answer logged once in the scheme and nothing stored from the refused requests. It is the first note's test
A10, with the gate in place of the translation.

The app is in alpha: a forced update is acceptable (rule W3). The gate is that forced update, and it is the reason
no window is waited for.

## 4. The work, in PRs

"Players' records" means what a player would lose or see change: their answers in the log, their saved progress,
what their device stores. Sizes are agent time, checks and review rounds included, read from merged PRs with
`tools/effort.py --like`.

### 4.1 #1933 merges first

#1933 gives the admin `doorIn` and `doorOut` (in `idin.js`) and a guard, `tests/iddoors.test.js`, that reads the
admin's scripts and lists every call of the sheet (14), every read of a store the app also writes (9) and every
write of `curation.json` (2), each with its door.

**Recommendation: merge it as the first step.** The other choice is to drop it and build "the admin computes in the
scheme" directly. Three reasons to merge:

1. **The guard is the proof the end needs.** Its list of crossings is the inventory of what must end as "no door".
   Building it again inside a larger PR adds nothing.
2. **The doors are where the admin's switch happens.** R4 turns two functions to face the other way, instead of
   changing 25 call sites in a 13,000-line file in one go; and R3 uses the in door to let the content files move
   before the admin does.
3. **It is ready and small**, and it closes today's class of failure tonight. The larger PR is 6 to 13 h away
   (#1890: 6.5 h; #1737: 12.8 h).

The doors do not stay: Z1 deletes them, and the guard fails if they are still called then.

### 4.2 The PRs

**Readers first: each holds the scheme and accepts either spelling.** No stored record changes; each is reversible
by a revert.

| PR | What | Files | Sheet version | Players' records | Proof | Size |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | #1933: the admin's doors and the guard | `admin.js`, `admin-analyses.js`, `idin.js`, `tests/` | No | None | Its own tests | ready |
| K1 | **The formatter, and Python's door to it, without touching `core/exports.js`** ("K1 and the exports lane" below). A new core part `core/ids.js`, listed before the exports, with `idOf(subject, rank, key)` and the path form, defined and tested but not exported yet; `idParts` and `idsOfFile`, both exported today, on `tools/core_cli.js`'s list; `tools/unitids.py`, which only calls them (`parts(id)`, `of(subject, rank, key)`, and `load(name)` and `dump(name, value)`, the tools' one way in and out of a content file, reading either spelling through `core.js` `idsOfFile` until Z1). No Python copy of a rule (REE-421) | `core/ids.js`, `core/parts.txt`, `tools/core_cli.js`, `tools/corecall.py`, `tools/unitids.py`, `tests/` | Yes (a core part) | None | `idOf(idParts(id))` is `id` for all 2,029 units and `idOf` refuses each bad part, on `core.js` read through the tests' loader; `unitids.of` equals `idOf` on every unit; a round trip through Python | 30 to 70 min, as #1672 (28 min) and #1669 (70 min) |
| K1b | **The one export line.** `idOf` and the path functions join `core/exports.js`'s list; `unitids.of` calls `idOf` itself | `core/exports.js`, `tools/core_cli.js`, `tools/unitids.py` | Yes (a core part) | None | `tests/coreparts.test.js`; K1's tests through the export | about 15 min, as #1670 (16 min) |
| R2 | **The shared reader carries the subject, and the out door follows the file.** Every function of `idin.js` calls its mapper as `(id, subject)` (the table below); `doorIn` can map up; `doorOut` writes each part of `curation.json` in the spelling the published file holds, so the file can be respelt (F4) with no change of code that day | `idin.js`, `tests/idin.test.js`, `tests/iddoors.test.js` | No | None | Old-form rows of all three subjects through every reader come out in the scheme; a draft is published in the published file's spelling, old or new | 30 to 70 min, as #1672 (28 min) and #1669 (70 min) |
| R3 | **The admin reads its content files through the in door.** `data.json`, the tree files, the game files, the candidates, `data/suggest.json`: whichever spelling a file holds, the admin gets the one it computes in. After this a file can be respelt without waiting for the admin | `admin.js`, `admin-fish.js`, `admin-nodephotos.js`, `autosort.js`, `tests/iddoors.test.js` (the file reads join the guard's list) | No | None | Each page's HTML identical with a file in either spelling; the admin smoke | about 1 h, as #1669 (70 min) and #1893 (13 min) |
| R4 | **The admin holds the scheme.** Its registries, its draft and every page compute in `subject:rank:Key`; the doors map up what a file or a tab still holds in the old spelling; `unitSubj` reads the subject from the id. Built once for every subject | `admin*.js`, `reports.js`, `autosort.js`, `analysis.js` | No | None; `curation.json` published byte for byte | A scripted admin session publishes the same bytes before and after; `tests/idspell.smoke.js` admin parts; the admin smoke at 1280 and 390 | 6 to 13 h, as #1890 (6.5 h) and #1737 (12.8 h) |
| R5 | **The JS tools hold the scheme, each tool whole**: its rows through R2's reader and everything it compares them with (the genera of `data.json`, a truth file, a model's units), each content file read through `core.js` `idsOfFile`, so the tool is right whichever spelling the file holds. **It merges before any content file is respelt** (§4.3, "The tools are readers too") | `tools/abilityeval.js`, `analyses.js`, `fallbackeval.js`, `memreplay.js`, `reachsim.js`, `realcheck.js`, `rtprep.js`, `calibset.js`, `barjudge.js`, `perf.js`, `fish_draw_sim.js`, their tests | No | None | Each tool's output on a fixed log equal before and after, unit ids mapped, **and equal again with `data.json` respelt in memory** | 1 to 4 h, as #1669 (70 min) and #1760 (4.2 h) |

**K1 and the exports lane** (Codex on this plan, third round). `core/exports.js` is a core part, so one lane (rule
W27), and it is in five open PRs tonight (#1913, #1918, #1920, #1923, #1925). K1 must not be a sixth. Checked in
the code:

- A new part cannot export its own names from somewhere else. `core/exports.js` builds the one object `CORE` and
  hands it over in its last two lines, and `tests/coreparts.test.js:49` holds that it is the last part. That test's
  own example of a new part is `ids.js`, listed just before the exports (`:230`).
- So K1 adds the part and `core/parts.txt` only. `idOf` is in `core.js`, tested through the tests' loader, and
  reached by nothing outside yet.
- The Python tools do not wait for the export. `idParts` is exported today (`core/exports.js:403`). Until K1b,
  `unitids.of(subject, rank, key)` joins its three parts and has `idParts` check the result through
  `tools/core_cli.js`: the grammar stays in the one JS place, and a test holds that `unitids.of` and `idOf` agree on
  every unit. This is the one line of Python that K1b replaces by a call.
- **K1b is the deferred line.** It starts when the exports lane is free: after the last of #1913, #1918, #1923 and
  #1925 has merged (#1920 waits for Pierre, so it does not hold the lane), from `main`. If one of those PRs is still
  open late, the integrator may instead ask that PR's agent to carry the line; that is its call.
- `core/parts.txt` is a data file, not a core part. A second PR that adds a part meets K1 there on one line; it
  merges `main` and regenerates (`python3 tools/sync_core.py --fix`).

The same rule holds for every PR of this plan: A1, A2 and Z1 name the core parts they hold, and none of them adds
an export while that lane is busy. A1 needs no new export: its move runs inside `idsMove`, which is exported and
called already.

Where each reader of R2 finds the subject (an old id does not say it; checked with a script: an old fish row
through `idRowIn` with `idUp` comes back unchanged, where `idRowKept` translates it):

| Reader | Where the subject is |
| --- | --- |
| Answer rows (`idRowIn`, `idRowsIn`, `idAnswersIn`) | The row's Subject, index 17 in both layouts (`core/subjects.js:828` `LOG_SUBJ`; blank is coral) |
| A saved copy (`idSavedIn`), the player-state models (`idStmIn`) | The key's or the model's subject, which `idCopy` and `stateModelsAsk` already offer |
| The pooled statistics (`idStatsIn`), the `players` of an answers reply | The subject the request was made for |
| Card rows (`admin-cards.js:56` `cardsParse`) | The row's Detail, `s` |
| Report rows (`idReportRowsIn`) | The Reports tab has no Subject column: the row's Where or its photos, as `reports.js:119`-`127` does; else the registry (no old id is listed by two entries: 2,029 checked); else left as it is and listed |

**The core's readers, before the files that need them** (Codex on this plan, fourth round).

| PR | What | Files | Sheet version | Players' records | Proof | Size |
| --- | --- | --- | --- | --- | --- | --- |
| K2 | **The shared core reads a species named in full and the game files keyed by family, beside today's forms.** `spUnitId` and `treeSpUnits` take a species record's id as `fish:species:s091` or as `s091`; `treePhotos`, `POOLS` and `unitPool` take a game file keyed by family unit or by IMR entry; `treeCur` and the readers of `fish.add` take a species value in either form; the sheet's `photoCheck_` the same. The app and the sheet run this one code, and the sheet reads the files straight from `main` (`replay.gs:278` `mainJson_`), so **its script must be confirmed live before F1b or F4 merges** | `core/tree.js`, `core/photos.js`, `pools.gs` | Yes | None | Each file in both forms gives deep-equal units, species units at both levels, photos and pools, in the app's reading and the sheet's; the sheet's replay of a fixture on both; every existing test unchanged | 1 to 4 h, as #1671 (44 min: the sheet reads both forms) and #1760 (4.2 h) |

What today's readers can and cannot read, checked with a script on `main` (the file respelt in memory, then read
through `core.js` `idsOfFile` as the app does and as the sheet does, and compared with the reading of today's file):

| File respelt | Read by today's app and sheet? |
| --- | --- |
| `data.json`, every genus key and reference in the scheme, each record with its `name` | **Yes**: deep-equal readings, and `slateOf` and `gameOf` equal |
| `curation.json`, every unit key of the three subjects in the scheme | **Yes**: deep-equal readings |
| `fish.json`, `seaslug.json`: families, genera and the references to them in the scheme, species by Key | **Yes**: deep-equal readings |
| The same with species records in full (`fish:species:s091`) | **No.** `spUnitId` puts the old prefix in front of whatever id the record holds (`core/tree.js:485`): it gives `s:fish:species:s091` and `fish:sciname:fishspeciess091`; `treeSpUnits` finds no species unit by common name, and wrong ones by scientific name |
| `fish.add` values in full; the game files keyed by family | Not run; read from the code as **no** (`treePhotos` takes `{teaching id: [photo]}`, `core/tree.js:848`) |

So only the species and the game files wait for K2. F1a and F2 do not: the readers that are live today read them.
Not checked for F2: the instance's course file and `picks.json` through their own readers; F2's proof runs them, and
the sheet's replay, on both files before it merges.

**K2 and rule W27.** `core/tree.js` is in #1918 and #1923 tonight. K2 does not start beside them: it starts from
`main` when both have merged, as the rule says for a second PR on a core part, and while it is open no other PR of
this plan touches `core/tree.js` (A2 holds `core/routes.js`, `core/visits.js` and `core/pages.js`; Z1 comes at the
end). `core/photos.js` and `pools.gs` are in no open PR. It adds no export. Like every reader of two forms, K2's
is deleted in Z1.

**Then the files and their writers.** Each PR is "the file, its writer, and every tool that reads it". No player's
record changes; each is reversible by a revert that rebuilds the files. Each merges only when every reader of its
file is ready (§4.3's table). Each needs K1, and R3 for the admin; F1b, F3 and F4 need R4; F1b
and F4 need K2 live.

| PR | What | Files | Sheet version | Players' records | Proof | Size |
| --- | --- | --- | --- | --- | --- | --- |
| F1a | **The tree subjects' units, fish and sea slugs in one change.** Every family and genus id, and every reference to one (a species' `family` and `genus`, the look-alikes, the keys of `seaslug-game.json`), in the scheme. Species records and the fish's game files as they are. Today's readers already read this (checked, below) | `fish.json`, `seaslug.json`, `seaslug-game.json`, `tools/instances/imr/fish.json`; `tools/build_fish.py`, `fish_refs.py`, `fish_common.py`, `fish_commonness.py`, `fish_facts.py`, `fish_names.py`, `seaslug_game.py`, `seaslug_cues.py`, `seaslug_lookalikes.py`, `tree_section.py` | No (the live script reads both since v245) | None | The app's and the sheet's reading of each file deep-equal from the old file and the new (`idsOfFile`); the sheet's replay on both; `tests/fish.smoke.js` | 4 to 6 h, as #1760 (4.2 h) and #1722 (5.8 h) |
| F1b | **The species in full, and the fish's game files by family.** `species[].id`, a photo's `sp`, `fish-phases.json`'s keys say `fish:species:s091`; `fish-game.json` and `fish-photos.json` are keyed by the family unit (a split entry's photos go to their family by their species); each IMR entry names its family in the data. **Merges only when K2 is confirmed live** | `fish.json`, `seaslug.json`, `fish-game.json`, `fish-photos.json`, `seaslug-game.json`, `fish-phases.json`; `tools/build_fish.py`, `fish_game.py`, `fish_photos.py`, `fish_short.py`, `fish_phases_site.py`, `seaslug_game.py` | No (K2 carried it) | None | The app's units, photos and pools equal from the old files and the new; the sheet's replay on both, run with K2's script; `tests/fish.smoke.js` | 5 to 13 h, as #1722 (5.8 h) and #1737 (12.8 h) |
| F2 | **The corals' content.** `data.json` keyed by `coral:genus:…`, every cross-reference with it (`look`, `lsrc`, `ap`, `apsrc`, `course`, `cand`, `cmp`, the key's leaves, the extra groups), each record carrying its `name`; `picks.json` `feat`; the instance's layer; the Candidate photos workflow, which writes `data.json` on `main` | `data.json`, `tools/instances/imr/coral.json`, `instances/imr/course.json`, `picks.json`; `tools/datajson.py`, `genera.py`, `instance.py`, `build_extra.py`, `health.py`, `game_forms.js`, the `apply_*.py` scripts still run; `tests/idswitchcoral.test.js` | No | None | The app's coral units, slate, look-alikes and photo lists equal from both files; the sheet's replay on both; `tools/datajson.py --check`; `tests/draw.smoke.js` | 6 to 13 h, as #1722 (5.8 h) and #1737 (12.8 h) |
| F3 | **Candidates and judging, every subject.** Keys and file paths by the unit or the species in full | `data/cand.json`, `data/fish-cand.json`, `data/seaslug-cand.json`, `data/suggest.json`, `judging/`; `tools/fetch_local.py`, `fetch_fish.py`, `fetch_fishbase.py`, `fetch_seaslugs.py`, `fetch_approved.py`, `judging_cand.py`, `judging_fish.py`, `judging_import.py`, `judging_manifest.py`, `fish_judge.py`, `excluded.py`, `cand_gaps.py`, `find_dups.py`, `tag_origin.py`, `photo_quality.py`; `.github/workflows/approved-photos.yml` | No | None (admin and tools only) | The admin's Candidates and the game files identical before and after; a dry run of the fetch and the judging pass | 4 to 6 h, as #1760 (4.2 h) and #1722 (5.8 h) |
| F4 | **`curation.json` respelt, all three subjects.** One script (`tools/curation_respell.js`) run on `main`'s copy: every unit key, pair, transfer value, flag unit and species value; nothing else. Rule A1: §5 question 1. **Labelled `needs-pierre` for that alone, small and separate.** Today's readers read the unit keys in the scheme (checked, below), not the species values of `fish.add` in full: so it **merges only when K2 is confirmed live**, in one rewrite of the file, not two | `curation.json`, `tools/curation_respell.js`, `tests/` | No | None. Every curation choice kept | The test maps each new key back and finds the old file byte for byte; every unit's photo lists after `applyCuration` identical before and after, all three subjects | 1 to 4 h, as #1669 (70 min) and #1760 (4.2 h) |
| F5 | **The tools that read several subjects' files hold the scheme** | `tools/licences.py`, `taxonomy.py`, `photos.py`, `photo_measure.py`, `photo_recheck.py`, `photo_metrics.py`, `r2_move.py`, `r2_unused.py`, `curplay.py`, `brief.py`, `codeql_scope.py`, `ratedworld.js`, `learnsim.js`, `units.js` | No | None | Each tool's output identical on files in either spelling | 1 to 4 h, as #1669 (70 min) and #1760 (4.2 h) |

A builder of F1a, F1b, F2, F3 or F5 starts by listing the tools that read a unit key of its files (the lists above come
from a grep of file names, not from reading each tool). A tool that turns out to belong to two lists goes to F5.

**The sheet.** Each PR takes a sheet version at merge (rule D3), one at a time.

| PR | What | Files | Players' records | Reversible | Proof | Size |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | #1932: the count of requests from old shells | `requests.gs`, `events.gs`, `anon.gs`, `live.gs`, `selfupdate.gs`, `admin.js` | None | Yes | Its own tests | queued |
| S2 | **The gate (§3), and every new row in the scheme. No change in the app.** The `idform` check on the kinds that carry the field; the grammar check on a save, an anonymous send, a live call, and item by item on reports and card events (§3's table). The Reports and Cards writers and the live question keep the scheme. Left as they are until their reader is ready: the admin's requests (until R4), the `By genus` header, which the admin reads by name (S3, after R4), and the Pages summary's genus names, which the app sends (A2) | `requests.gs`, `events.gs`, `anon.gs`, `live.gs`, `reports.gs` | New report and card rows only. A refused request, report or event stays queued on the device | Yes, before S3 | §3's three shells; **today's app unchanged against the gated script: every kind of request of §3's table passes, reports and events included**; a queued old-format report and card event, held, then passed after A1's move; `tests/idboth.test.js`; the admin's Inbox and Cards on mixed rows | 4 to 6 h, as #1760 (4.2 h) and #1722 (5.8 h) |
| S3 | **Backup, then the one rewrite** (approved 2026-11-26). The Answers tab to pCloud and the backup checked first. Then one one-shot, each cell mapped with its row's subject: Answers (Genus shown, Answered, Choices, a duel's Mode, Offered; the blank Subject, Rank and Taxon cells of the oldest coral rows); Reports (the subject from Where, the photos or the registry; a bare coral address in Where given its `coral/`, as REE-256's comment of 2026-12-01 planned); Cards; every saved copy and summary; the Pages genus maps; the `By genus` header; the Replayed rows dropped and the statistics rebuilt | `once.gs`, `tools/studies/ree256/` | **Every player's rows in the log and their saved copy are rewritten.** No answer, time, score or progress value changes; only how units are spelt | By the backup, and by the converter kept under a tag (§4.4); not by a revert | On an extract before it runs: each player's replay equal before and after (`tools/studies/ree256/`). After: a fresh extract holds no old spelling; the Deploy log's counts; a row it could not attribute is left as it is and counted | 4 to 13 h, as #1760 (4.2 h, a one-shot of this kind) and #1737 (12.8 h) |
| S4 | **The sheet reads one spelling, and its gate is the grammar alone.** The gate stops asking for `idform`: a request with the field, with part of it or without it is accepted when every unit it carries passes the grammar, and refused with `update` otherwise. `idRowKept`, the `renameUnits` of `board.gs` and `pools.gs`, `formOut_` and `idAsk`, the two-form read of the files from `main`, the `~s` cache marks and the old one-shots go | `answers.gs`, `board.gs`, `pools.gs`, `requests.gs`, `replay.gs`, `stats.gs`, `once.gs` | None | Yes, by a revert, while Z1 has not merged | The replay of every player equal before and after on a fresh extract; `tests/idsonly.test.js` for the sheet | 5 to 10 h, as #1679 (5.0 h) and #1686 (10.1 h) |

**The app.**

| PR | What | Files | Sheet version | Players' records | Proof | Size |
| --- | --- | --- | --- | --- | --- | --- |
| A3 | **The app answers the gate at once.** On `update` it asks its worker for the new version and reloads, instead of waiting for the worker's own check. Not a precondition of S2: without it a shell still updates within minutes | `sync.js` | No | None | A refused save leaves the queue whole and the page reloads on the new version; `tests/net.smoke.js` | about 1 h, as #1669 (70 min) and #1671 (44 min) |
| A1 | **A second one-time move respells the two queues the first left out.** The report queue (`reefid-reports`) and the events queue (`reefid-evq`) relied on the sheet's translation; they get **a move of their own, with its own marker** ("The queues' own marker" below). It goes live before S2 is deployed. It touches neither `sync.js` nor `core/exports.js`: the move runs at the top of `idsMove`, before its early return, and `sync.js` already calls `idsMove` at start-up (`sync.js:1949`) | `core/content.js` | Yes (a core part) | The device's two queues, respelt in place | Two device states, each with both queues in the old spelling: one that never moved, and **one whose `reefid-ids-moved` already lists all three subjects**. In both, the queues are moved, sent and logged once, and the marker is set only when both read back moved | 4 to 6 h, as #1760 (4.2 h) and #1722 (5.8 h) |
| A2 | **Addresses and sheets spell the three parts; the pages summary names units.** `#fish/learn/family/Damselfishes` is read from the parts; a pair page names its two units in full; `SUBJECTS` `sheets` and its prefixes go. Old addresses are not read (2026-12-01 13:45). The summary of pages opened sends each sheet's unit instead of a coral genus name (`core/visits.js:40`, `sync.js:2283`). **The sheet reads first** (rule D4): the script takes a unit or a name in that map; the app sends units only when the script reports that version (`sheetV()`). `sync.js` is a lane of its own: that one line waits for it, or goes with A3. If A2 is live when S3 runs, S3 respells the logged addresses and genus maps; if not, A2 carries its own small one-shot for them, as #1760 did for the page names | `core/routes.js`, `core/visits.js`, `core/pages.js`, `app.js`, `learn.js`; `sync.js` for the summary's line | Yes (a core part) | None. A bookmark of a pair page stops opening its page | Every page key and address of every subject round-trips; a summary with names and one with units both stored; `tests/pages.smoke.js` | about 5 h, as #1679 (5.0 h) |

**The end.**

| PR | What | Files | Sheet version | Players' records | Proof | Size |
| --- | --- | --- | --- | --- | --- | --- |
| Z1 | **Every reader of two spellings and every door deleted** (§2's list, but the device's moves), in the app, the admin, the tools and the core; `idform` no longer sent, **only once S4's script is confirmed live** (§4.3, "The `idform` gate is retired before the field"); `tools/studies/` files that call a deleted function moved to the scheme or retired with their tests | `core/tree.js`, `core/content.js`, `core/subjects.js`, `core/routes.js`, `core/exports.js`, `app.js`, `sync.js`, `idin.js` (deleted), `admin*.js`, `tools/` | Yes | None | `tests/iddoors.test.js` with every entry "no door"; `tests/idsonly.test.js`; the three subjects' smokes | 5 to 10 h, as #1679 (5.0 h) and #1686 (10.1 h) |
| Z2 | **The device's two one-time moves deleted** (the stores' and the queues'), with the alias tables they read | `core/content.js`, `core/tree.js`, `app.js`, `sync.js` | Yes | §5 question 2 | `tests/idsonly.test.js` with no exception left | about 1 h, as #1669 (70 min) |

### 4.3 The order

```
R1 (#1933) ─┬─ R2 ─┬─ R4 ──────────────┐
            │      └─ R5 ──┐           │
            └─ R3 ─────────┤           │
K1 ── F5 ──────────────────┼─ F1a, F2 ─┼─ Z1 ── Z2
  └─ K1b (exports)         │           │
K2 (live), R4 ─────────────┴─ F1b, F3, F4
A1 ── S2 ── S3 ── S4 (live, after R4) ─┤
S1 (#1932) ─┘        A2 ───────────────┘
```

**A file moves only when every reader of it is ready.** The readers of each file, and what makes each ready
(Codex on this plan, fourth and fifth rounds; the list was re-read whole for this):

| File | The app | The deployed sheet | The admin | The deploy and CI | So it merges after |
| --- | --- | --- | --- | --- | --- |
| `data.json`, `picks.json` (F2) | Ready today (checked) | Ready today (checked) | R3: the in door maps a genus down | The tools CI and the deploy run on it are in F2, or in F5 | K1, R3, **R5, F5** |
| Tree files, units only (F1a) | Ready today (checked) | Ready today (checked) | R3 | In F1a, or in F5 | K1, R3, **R5, F5** |
| Species in full, game files by family (F1b) | K2 | K2 **confirmed live** | **R4**: the in door cannot give the admin a species' Key back (it would hand it `s:s091`, a unit's old id, where the admin's pages key a species by `s091`) | In F1b, or in F5 | K2 live, R4, F1a |
| Candidates and judging (F3) | Not read, but for the corals' candidates in the preview (`app.js:4745`, ready today) | Not read | **R4**, for the same reason: fish and sea slug candidates are keyed by species | `tools/curplay.py` reads `data/fish-cand.json` and `data/suggest.json` at every deploy: **F5 first** | K1, R4, F5 |
| `curation.json` (F4) | Unit keys ready today (checked); species values K2 | The same | R2 for its writes; **R4** for the species values | `tools/curplay.py` writes the players' copy from it at every deploy: **F5 first** | R2, R4, K2 live, F5, R5 |

**The tools are readers too** (Codex on this plan, sixth round). A tool that reads a content file and compares
its keys with ids from somewhere else breaks, silently, the day the file is respelt and the tool is not.
`tools/abilityeval.js` is the case: it builds `GAME` from `data.json` (`:74`-`75`) and brings its answer rows to the
old spelling (`idRowsIn`'s default); with `data.json` in the scheme, `GAME.has()` (`:200`, `:312`) matches nothing
and the confused genera drop out of a study's results with no error. So **every tool that reads a file is moved
before the file is**:

- **R5** moves the JS tools that read the log or a content file. Each then reads a content file through
  `core.js` `idsOfFile` and its rows through R2's reader, so it gives the same output whichever spelling the file
  holds. Its proof runs each tool on today's `data.json` and on the file respelt in memory, and gets one output.
- **F5** moves the tools shared by several subjects' files, the same way through `unitids.load`.
- **No file PR (F1a, F1b, F2, F3, F4) merges before R5 and F5.** A file PR then carries only the tools that write
  its own file.

Two rules for every file PR: it carries, or waits for, every tool that CI or the deploy runs on its file
(`.github/workflows/checks.yml`: `check_json.py`, `datajson.py --check`, `photos.py --check`;
`.github/workflows/pages.yml`: `build_site.py`, which runs `curplay.py`); and the tests that pin a file's spelling
(`tests/idswitchcoral.test.js`, `tests/idboth.test.js`, `tests/idswitchfish.test.js`) change in the same PR.

- **K2 confirmed live before F1b and F4 merge**: the sheet reads the files from `main` with the script that is
  deployed, and today's cannot read a species named in full or a game file keyed by family (§4.2).

- R2 before F4: the out door must follow the published file's spelling before the file changes.
- S2 live before S3 runs: after the gate nothing in an old spelling can be stored, so the rewrite is final.
- A1 live before S2 is deployed: a phone with an old report or card event in its queue must be able to move it
  before the sheet refuses it.
- S4 after S3 and after F1a, F1b, F2, F3 and F4: the sheet reads the files from `main`.
- S4 after R4, and S3's respelling of the `By genus` header after R4: until the admin holds the scheme it sends a
  merged copy in the old spelling and reads that header by genus name.
- S4 confirmed live before Z1 merges (below).
- Z1 last but one: only when the guard's list shows no door in use.
- K1b when the exports lane is free (§4.2, "K1 and the exports lane").

**The `idform` gate is retired before the field** (Codex on this plan, third round; rule D4: the app never gets
ahead of the sheet). From S2 the sheet refuses a request whose `idform` does not name every switched subject. Z1's
app sends no `idform`. If the two met, every load and save of the newest app would be refused as needing an
update, and removing the requirement in Z1's own script would not help: the app is live minutes after the merge,
the script only at its next self-update. So the order is fixed in three steps:

1. **S4's script** stops asking for `idform` and gates by the grammar alone. It still accepts the field from apps
   that send it, and ignores it.
2. **S4 is confirmed live**: the Deploy log shows its deploy and a serving check OK (the floor's rule, Pierre,
   2026-12-02 05:35), and `SHEET_FLOOR` moves to its version.
3. **Then Z1 merges**, and its app stops sending the field. Because the floor is S4's version, the app needs no
   gate of its own; if Z1 had to merge before the floor moved, its app would keep sending `idform` until the script
   reports that version (`sheetV()`), as rule D4 says.

S4's proof includes the three kinds of request against its script: the full `idform`, a partial one and none, each
accepted when its units pass the grammar. Z1's proof includes its app against S4's script and, to show why the
order matters, against S2's, where it must not be run.

**The queues' own marker** (Codex on this plan, third round). The first move ends early on a phone that has done
it: `core/content.js:70` keeps only the subjects not yet listed in `reefid-ids-moved`, and returns when none is
left. Every phone that has opened the app since 2026-12-03 lists all three. Adding the two queues to that move's
jobs would therefore do nothing on exactly the phones that are current, and a report or a card event queued on one
of them before its switch, and never sent, would stay in the old spelling and be refused by the grammar gate for
good. So A1 adds a second move, apart from the first:

- its own marker, `reefid-queues-moved` (a version number, so that a later queue can be added the same way);
- it runs at start-up whatever `reefid-ids-moved` says (at the top of `idsMove`, before the early return), on
  `reefid-reports` and `reefid-evq`, each entry mapped with its own subject (a report's, a card event's `s`);
- the marker is set only when both queues read back moved, as the first move does;
- it is deleted with the first move, under §5 question 2.

What the sheet's reply does to those two queues on a refusal was read for the answers only (`sync.js:1272`); that a
refused report or event stays queued is for A1's tests to show.

### 4.4 The backup, a restore, and old exports

The first note kept the one-shot runnable for good, because a backup from before the rewrite, restored later,
holds old rows. With no converter left in the code, that case is covered another way:

- **A backup is taken right after S3 runs** and checked; from then the twice-weekly backups hold only the scheme.
- **The last commit that still holds the one-shot and the device's move gets a tag** (`ids-converter`), and
  `docs/BACKUP.md` says so: a backup from before the rewrite is restored with the script of that tag, which
  converts it, then the current script is installed. The same tag reads an old export for a study.
- The converter then lives in the history, not in what runs.

## 5. Questions for Pierre

Neither is decided. Each has a fallback that changes no stored record, and all the other work goes on meanwhile.
Numbered here for this plan; the integrator gives the ledger numbers.

This is a choice that is costly to undo (a data format, a migration), so a second opinion from another model
family (an Astra pass) is normal for it (`docs/INTEGRATOR.md`, "Which models carry a study"). The integrator will
propose one to Pierre.

**1. `curation.json`: who writes the new spelling into it.**

*Context.* Your words of 21:55 settle that the file is respelt, all three subjects. It holds your photo choices,
and rule A1 says no pull request writes it: only your Publish does. The respelling changes how units are named
(65 coral genera, 8 pairs, 28 fish families, 4 flags, 6,841 species values) and no choice.

- (a) **One small pull request respells it by script**, as a one-off exception to rule A1 for the spelling only. A
  test checks every key one to one, and that every unit's photos are the same before and after. *Recommended:* it
  is checked line by line before it lands, and it lands at the same moment as the rest.
- (b) The admin prepares the respelt file as one draft, and you publish it.

*Fallback, and what runs until you answer:* (b) stays possible at any time; until then the file keeps today's
spelling and the admin's door reads and writes it. The pull request of (a) waits with the label `needs-pierre`.

**2. The device's own one-time move: when its code is deleted.**

*Context.* When a phone first starts a new version of the app, the app rewrites once what that phone has stored
(progress, cards, answers not yet sent) from the old spelling to the new. Every phone that has opened the app
since 2026-12-03 has done it. This is the last piece of code that turns old into new. Your words of 21:55 say
none should remain; your words of 2026-11-26 17:22 say a phone that comes back after a long time must lose
nothing. A phone not opened since before 2026-12-03 has not made its move yet.

- (a) Deleted with everything else. A phone that comes back later starts clean: its progress is rebuilt from the
  answers the sheet already has, but answers it never sent, an exam passed only on that phone and the cards it
  had seen are lost.
- (b) **Deleted when the sheet shows that every device that has answered since 2026-11-01 has come back on a new
  version**, or on a date you give for the ones that never do. Until then the move stays, alone, fenced by the
  guard so that nothing else may call it. *Recommended:* it keeps both of your requirements, and the admin shows
  the list of devices still missing.
- (c) Kept for good, as the one named exception.

*Fallback, and what runs until you answer:* the move stays as in (b), with no date.

**Readings of your words that the builders will follow.** They are in §2 ("What his words are not read to cover")
and §0: photo ids unchanged; a species named by its full id; the lecture's fish entries kept as entries; addresses
and file paths spelling the same three parts; the sheet no longer translating once the gate is live; no 14-day
<!-- effort-ok: a waiting window, not an estimate --> window. Each is a data format or a change of an earlier
answer, so each is listed rather than assumed.

## 6. What can be built in parallel tonight

Open PRs read through the GitHub API at about 22:30 Manila. Rule W27: no two open PRs on one core part, one `.gs`
part, `sync.js` or `model.js`.

**Busy tonight:** `core/tree.js` (#1918, #1923), `core/exports.js` (#1913, #1918, #1920, #1923, #1925),
`core/subjects.js` and `sync.js` (#1924), `requests.gs`, `events.gs`, `anon.gs`, `live.gs` (#1932),
`fish.json` and `tools/build_fish.py` (#1923, #1926, #1927), `data/fish-cand.json` and `data/suggest.json` (#1926,
#1927), `app.js` (#1918, #1923, #1924, #1931), `admin.js` and `idin.js` (#1932, #1933).

**Nine builders, no two on one sensitive file.** Checked against rule W27's list (each `core/*.js` part, each
`.gs` part, `sync.js`, `model.js`): the core parts held are `core/ids.js` (new, lane 1) and `core/content.js`
(lane 9), neither in an open PR; no lane edits `core/exports.js`, `core/tree.js`, `sync.js` or `model.js`; the
`.gs` parts of lanes 4 and 5 are disjoint, and lane 4's are free once #1932 has merged. Three lanes carry a sheet
version (1, 5, 9) and a fourth later (4); the queue assigns them one at a time.

| Lane | PR | Its files | Sheet version | Start |
| --- | --- | --- | --- | --- |
| 1 | K1, the formatter and Python's door | `core/ids.js` (new), `core/parts.txt`, `tools/core_cli.js`, `tools/corecall.py`, `tools/unitids.py`. **Not `core/exports.js`**, which five open PRs hold: the export line is K1b, when that lane is free (§4.2) | **Yes** | Now. First to merge: F2 and F5 build on its names |
| 2 | R2, the reader carries the subject | `idin.js`, `tests/idin.test.js`, `tests/iddoors.test.js` | No | When #1933 has merged |
| 3 | R3, the admin's file reads through the door | `admin.js`, `admin-fish.js`, `admin-nodephotos.js`, `autosort.js` | No | When #1933 has merged; not the lines #1932 changes (`infraRows`) |
| 4 | S2, the gate and the new rows | `requests.gs`, `events.gs`, `anon.gs`, `live.gs`, `reports.gs` | **Yes** | Built when #1932 has merged; merged when A1 is live. No change in the app |
| 5 | S3, the one-shot, built and held | `once.gs`, `tools/studies/ree256/`, its test | **Yes** | Now. It merges only after S2 is live and the backup is checked |
| 6 | F2, the corals' content and its tools | `data.json`, the instance's coral layer, `picks.json`, `tools/datajson.py`, `genera.py`, `instance.py`, `build_extra.py`, `health.py`, `game_forms.js`, `apply_*.py` | No | Now, against K1's names (`unitids.of`, `parts`, `load`, `dump`); it merges after K1, R3, **R5 and F5** (every tool that reads `data.json` moved first). It does not wait for K2: today's app and sheet read `data.json` in the scheme (checked, §4.2); its own proof adds the course file, `picks.json` and the sheet's replay |
| 7 | F5, the shared tools | `tools/licences.py`, `taxonomy.py`, `photos.py`, `photo_*.py`, `r2_*.py`, `curplay.py`, `brief.py`, `codeql_scope.py`, `ratedworld.js`, `units.js` | No | Now, against K1's names; it merges after K1, and **before every file PR** (F1a, F1b, F2, F3, F4): the deploy runs `curplay.py` on some of their files, and its other tools read the rest |
| 8 | F4, `curation.json` respelt | `curation.json`, `tools/curation_respell.js`, its test | No | Built now. Labelled `needs-pierre`; it merges after R2, R4 and F5 **and after K2 is confirmed live** (§4.3's table of readers), and the script is run again on `main`'s copy right before |
| 9 | A1, the queues' own move | `core/content.js` | **Yes** | Now: `core/content.js` is in no open PR. It must be live before S2 is deployed |

**Next, as lanes free:** R4 and R5 after R2 and R3; R5 early, since every file PR, F2 included, waits for it. **K2 as soon as #1918 and #1923 have merged** (`core/tree.js`):
it is the first thing to launch on that lane, since F1b and F4 wait for it to be live. F1a after #1923, #1926 and
#1927; F3 after them and after R4 and F5; F1b after F1a, K2 and R4. A3 after #1924
(`sync.js`). A2 after K1 (`core/routes.js` is free tonight). K1b when `core/exports.js` is free. S4, Z1 and Z2 at
the end.

**Two cautions for tonight.** `data.json` is also written on `main` by the Candidate photos workflow: F2 moves that
writer in the same PR, and on a conflict it takes `main`'s copy and runs its script again (rule W18). `admin.js`
has three open PRs on it (#1932, #1933, #1924): it is not on W27's list, but R3 merges `main` often.

None of the nine touches the engine refit (#1911), the Home work (#1931) or the guest card (#1924).

## 7. What was checked and how, what was not (rule W11)

**Checked.**

- Read: REE-256 with its 42 comments and 16 attached PRs; REE-501, REE-421 and REE-451 with their comments; REE-160
  and REE-416 (descriptions); the first note in full; the three switch decision records; the switch check
  (2026-12-02); `docs/spec/sync.md` "Unit ids in both forms", `docs/spec/data.md` "Unit ids and the registry",
  `docs/spec/answer.md` "Record formats"; rules S1, D1 to D5, A1, W3, W14 to W19, W27; the coral-only paths study's
  rows on ids; the descriptions and file lists of #1921, #1932 and #1933.
- Searched with `grep` on `main` at `11cc3741`: every call of the id functions in `*.js`, `core/*.js`,
  `proto/*.js`, `tools/` and `tools/sync/src/*.gs`; hand-written prefixes in JS and Python; the admin's reads of the
  sheet and of device stores; `idform` in the sheet's parts. On `be5fd54d`: which tool names which content file.
- Measured with read-only scripts (scratchpad, not committed): the form of every unit key in the content and data
  files and in `curation.json`; that no old id of `data/units.json` is listed by two entries (2,029 entries); that
  an old fish or sea slug row through `idin.js` `idRowIn` with `idUp` comes back unchanged.
- The old shell's behaviour, from the code: `sw.js` (the shell list, the cache-first rule for versioned files, the
  page's revalidation), `app.js` (the version question, the reloads), `sync.js:1249`-`1273` (what a reply drops from
  the queue), `events.gs:42` (`behind_`).
- The sizes: `python3 tools/effort.py --like` on the fifteen PRs cited.
- The lanes: the file lists of the 23 open PRs, through the GitHub REST API.
- Codex's four findings on the earlier draft, each against the code: a build between two switches sends a partial
  `idform`; `tools/abilityeval.js` compares rows with names from `data.json`; the Cards view matches a card and an
  answer by the unit's id; a mapper needs the row's subject. Each is carried into this version (S1 and the gate;
  R5 "each tool whole"; the Cards rows rewritten in S3; the table of R2).
- Codex's three findings on this version, each against the code: `core/content.js:70` ends the first move early
  on a phone whose marker lists every subject; `core/exports.js` ends by handing over the one object `CORE`, and
  `tests/coreparts.test.js:49` holds it as the last part, so a new part cannot export from elsewhere;
  `core/tree.js:1519` builds `idform` in the app, which is live before the script (rule D4).
- Codex's fourth finding on this version, with a script (scratchpad, not committed): each content file respelt in
  memory and read through `core.js` `idsOfFile` as the app and as the sheet do. `data.json`, `curation.json`'s unit
  keys and the tree files' families and genera read the same in the scheme; species records in full do not
  (`spUnitId` gives `s:fish:species:s091`). The table is in §4.2.
- Codex's fifth finding, and the same class looked for across the whole plan: every `sheetFetch` and `sheetCall`
  of the app's scripts, with what each sends (§3's table: reports, events, the probe, the leaderboards, the
  achievements and the account's deletion send no `idform`); how the app treats each reply (`sync.js:1272`,
  `:1615`, `:2176`); and, for each file a PR respells, who reads it (the app, the deployed sheet, the admin, the
  deploy's `curplay.py`, CI's checks), in §4.3's table. That reading added four orders the plan lacked: the admin's
  requests outside the gate until R4; S4 after R4; F5 before F3 and F4; F1b, F3 and F4 after R4.

**Not checked.**

- The real sheet. Nothing here read it. How many devices have not come back since 2026-12-03 (§5 question 2), and
  how many Reports rows no source can attribute to a subject, need the tabs.
- **The shells of before the switches were not run.** That an old shell keeps its queue on a refused request is
  read from today's `sync.js`, not from the code of those builds: S2's proof runs three of them.
- What today's app puts in a report's unit from each page (a unit, nothing, a species sheet's id): read from
  `reports.js`, not from the Reports tab. S2 lists the forms before it validates them.
- The admin's own requests, one by one: that a merge sends a saved copy in the old spelling is read from
  `admin.js:11274` and `users.gs:216`; its other writes were not listed. R4 lists them, and S4 waits for R4.
- Whether the leaderboards' and the achievements' replies carry a unit: not looked at; they send none.
- Each tool. The lists of F1a, F1b, F2, F3 and F5 come from which tool names which file; a tool may read a file without
  reading a unit key in it, or the reverse. Each builder lists its own first.
- Whether `licences.py`, `photos.py` and the other shared tools hold any unit key at all: F5 may turn out small.
- The 19 `apply_*.py` scripts: which are still run and which are records of a past change.
- What the game files keyed by family do to an app that still holds the entries' keys in a device store: read
  from the first note's §2.4 ("nobody's progress moves"), not run.
- `tools/studies/`: 16 files call an id function; which of them a test still runs was not counted.

**Guesses (labelled).**

- The sizes of R4, F1b, F2 and S3: their ranges are wide because the closest measured PRs are (#1737 took 13 Codex
  rounds).
- That an address can spell every unit from its three parts with no table: true for the sheets
  (`#fish/learn/family/Damselfishes`); the species sheets, which today join two prefixes (`s:sci:…`), are the case
  A2 must prove.
- That the gate can refuse by `idform` until Z1 and by the grammar alone afterwards with no gap: it holds if no
  payload names a unit outside the cells the gate checks; S2 lists them.
