# Restructuring the current JS and GS files so they can be changed in parallel: target structure and steps (REE-380, Claude-side study, 2026-12-02)

**Status: a design study, docs only (REE-380). It decides nothing: Pierre decides.** It changes no code, no test, no
rule and no sheet. It is the Claude-side study of a pair. The other study runs blind to this one, and I read no other
study of REE-380. The integrator compares them.

- **Question (Pierre, 2026-12-02, REE-380):** at 15:18, «Mais du coup c'est pas vraiment des audits sur la
  restructuration de nos fichiers de codes js et gs actuels?», then at 15:19 «ok, lance Fable après la remesure». The
  issue asks for the target structure of `model.js`, `quiz.js`, `app.js`, `core/` and `tools/sync/Code.gs`, in four
  points: what each part owns and the explicit context in place of the ambient state; the server script in several
  files; steps that ship one by one; the move from `block()` cuts to imports.
- **Base:** `origin/main` at `5dc62b4b` (#1710), read 2026-12-02 from about 15:45 Manila. Every `file:line` and every
  count is at that commit. #1711 (W27 by part) merged at 15:57 while this was written; it changes none of the files
  measured, and rule W27 is quoted as merged.
- **Labels (rule W11).** **[measured]**: counted on that commit by a method stated in "Reproduce". **[code]**: read in
  the source, not run. **[cited]**: read in the named source during this session (section 10 says which were only
  recalled). **[inference]**: my reasoning from the others.
- **Where each piece comes from.** **[taken]** from a source as it is; **[adapted]** from one source for this app;
  **[combined]** from several; **[new]**: made here, found in no source. Section 7 lists every piece.
- **Quotes.** « » marks Pierre's own words only. Plain quotes mark a document's or a source's words.
- **Constraints kept:** no behaviour change for players; no framework, bundler or backend change (REE-283 and REE-81 own
  the backend); one engine for every subject (rule S1), the sheet replaying with the device's engine; no real name
  (rule D2).

## Summary for Pierre

**Diagnosis.**

1. **The lanes are a few large files, and decided work lands in them all the time.** Of the 281 commits on `main` since
   2026-11-23: `app.js` 31, `Code.gs` 31, `model.js` 26, `quiz.js` 25, `core.js` 21, `sync.js` 18 [measured].
2. **Their text would cut well.** With a candidate cut that follows each file's present order, 71% to 73% of the pairs of
   past commits on `model.js`, `quiz.js` or `app.js` touch no part in common, and 85% for the sheet script's own code
   [measured; an upper bound, section 2.2].
3. **Three shared spots would still make every change meet**: line 1 and `VERSION` of `Code.gs` (31 commits of 31), the
   core's one export list `core/exports.js` (12 of the 22 commits on a core part), and the copy of the core inside
   `Code.gs` [measured].
4. **Two things make a cut alone fragile.** 173 test files cut the source by text markers, about 600 cuts, so text that
   moves to another file breaks them [measured]. And the parts would still share hidden state: 283 top-level units name
   a global that `inSubject` swaps (`SUBJ`, `P`, `Q`, the tree) [measured], so two changes in different parts can still
   change each other's behaviour.
5. **The engine side is close to separable, and the sheet script already is.** `model.js` names a browser global in 2 of
   its 320 units; it reaches the browser through 24 names of other files, and with 13 of them handed in, 4 units still do
   [measured]. `tools/ratedworld.js` already builds that context by hand to run `model.js` in Node [code]. The sheet
   script's own 5,163 lines hold 6 `let`/`var` [measured]: there a cut of the text is nearly the whole job.

**Recommended target structure.**

- **One mechanism for the five files, the core's own since 2026-11-22: parts joined into the file that is loaded.**
  `model/`, `quiz/`, `app/` and `tools/sync/src/` hold the parts; `model.js`, `quiz.js`, `app.js` and `Code.gs` are
  generated from them, committed and checked byte for byte. A part is a lane; a generated file is none. The pages, the
  service worker, the deploy and the tests keep reading the same files.
- **Each part owns one thing** (tables in section 3.2) and **declares in its first lines what it reads from the other
  parts**; a test checks the declaration against the code.
- **The explicit context.** Engine-side parts receive the subject's context as an argument: its registry entry, its
  units, the player's records and settings, the pooled statistics, its memo, and the storage, clock and random source.
  Only page code reads the context on screen. `inSubject(id, fn)` becomes `fn(ctxOf(id))`, and the swap goes with its
  version aliases.
- **The sheet script stays one deployed file**, built from its parts. `autoUpdate_` and the manifest do not change.
  Several deployed files are possible (section 4.2) but add risk to the one path that cannot repair itself, for no
  further lane.
- **Tests import a part** instead of cutting a span of text, converted in the PR that gives the part its seam.

**The first three steps, and what each unblocks.**

1. **The sheet script's own code in parts** (`Code.gs` unchanged byte for byte, so no sheet version). Unblocks: decided
   changes to the script's own code run in parallel, one lane per part (requests, replay, rights, events, live, groups,
   the self-update…); only `VERSION` stays one at a time.
2. **`model.js` and `quiz.js` in parts** (both unchanged byte for byte; pages, tests and deploy untouched). Unblocks: the
   selection and scoring work now queued behind two files gets 16 and 18 lanes.
3. **Each core part exports its own names** (one sheet version). Unblocks: core changes on different parts no longer
   meet in `core/exports.js`.

Steps 4 to 8 then remove the hidden state, part by part (section 5). Steps 1 and 2 give lanes, not independence: that is
what the later steps are for, and section 2.2 says what the risk is meanwhile.

**The decisions that are Pierre's** (section 8 gives the options and my recommendation for each):

- (a) Whether a textual part of `model.js`, `quiz.js`, `app.js` or `Code.gs` counts as a W27 lane before its hidden state
  is gone. His «ok pour la règle W27 par partie» (15:12) was said of the core's parts.
- (b) The sheet script: one deployed file built from parts (recommended), or several deployed files with a new
  self-update.
- (c) The principle of the context: engine code receives it, only page code reads the one on screen.
- (d) Whether `app.js` continues piece by piece into separate scripts (REE-64's accepted way) or as joined parts.
- (e) Where the engine stops stays open (the reconciliation left it to him); this structure keeps both answers possible.

## 1. What was read, and how the counts were made

Read: REE-380; REE-284 with its two frozen audits (F27, A27), the reconciliation of 2026-11-27 06:50 and the comments of
2026-12-02 (15:12, 15:15); [the first Claude pass](2026-11-27-architecture-audit.md) (#1623);
[the re-measure](2026-12-02-architecture-remeasure.md) (#1710);
[the architecture review of 2026-11-18](2026-11-18-architecture-code-review.md) (R2, R5, R6, R9);
[the core parts decision](../decisions/2026-11-22-core-parts.md); AGENTS.md; `docs/ARCHITECTURE.md`; rules W12 to W27,
S1, D1 to D5; the code named in each section; #1711 (W27 by part); REE-64 and its four merged pieces.

Measured, with acorn 8.14.0 and eslint-scope 8.2.0 in a temporary folder (the audit's own tools), on a sparse worktree
of `5dc62b4b`. A **unit** is one top-level function declaration or one declarator of a top-level `const`/`let`/`var`.
The methods are in "Reproduce". No test suite, smoke or simulation was run, and no live service was read (rules D1, D2).

## 2. Diagnosis

### 2.1 The lanes are the largest files

| File | Lines | Commits since 2026-11-23, of 281 [measured] | Rule W27 as merged in #1711 |
| --- | ---: | ---: | --- |
| `app.js` | 4,664 | 31 | not in the rule's list; "one PR at a time" in REE-64's notes |
| `tools/sync/Code.gs` | 13,853 (5,163 its own) | 31, of which 12 only carry a core change | its hand-written code: one lane |
| `model.js` | 2,876 | 26 | one lane |
| `quiz.js` | 3,774 | 25 | not in the rule's list; REE-380 records one PR at a time |
| `core.js` (23 parts) | 8,686 | 21 | each part its own lane |
| `sync.js` | 2,564 | 18 | one lane |

The 281 commits include the admin's Publish and the photo workflow's commits, which touch none of these files. At
16:20 Manila three PRs were open, none on `model.js`, `quiz.js` or `app.js` [measured, GitHub REST].

### 2.2 The text would cut well; what a cut alone leaves

**The cut [measured].** I drew a candidate cut of each file along its present order (section 3.2): runs of whole
top-level statements, as the core's parts are. Each candidate part parses on its own, the parts joined are the file,
byte for byte, and each part's first line is found once in its file, which is what `tools/sync_core.py --fix` needs to
carry an edit back (16 parts of `model.js`, 18 of `quiz.js`, 19 of `app.js`, 22 of `Code.gs`'s own code). Then, for each
past commit on a file, I looked up which candidate parts its changed lines fall in:

| File | Commits | Touch one part | Touch two or three | Pairs of commits with no part in common |
| --- | ---: | ---: | ---: | ---: |
| `model.js` | 26 | 8 | 13 | 232 of 325 (71%) |
| `quiz.js` | 25 | 10 | 11 | 219 of 300 (73%) |
| `app.js` | 31 | 13 | 9 | 334 of 465 (72%) |
| `Code.gs`, its own code, the version lines and the core copy set aside | 31 | 5 | 7 | 396 of 465 (85%) |

This is an upper bound. The history was written under one lane per file, so nobody tried to keep a change inside a
part; and a pair that shares no text can still share behaviour (below). In `Code.gs`, 12 of the 31 commits change no line
of the script's own code and count as sharing nothing.

**Shared spots that every change touches [measured].**

- **`Code.gs` line 1 and `const VERSION`** (`Code.gs:1`, `:77`): 31 commits of 31. This is the version, assigned at merge,
  one per train (rule D3). It stays one at a time in rule W27 as merged.
- **`core/exports.js`**, the core's one export list (`core/exports.js`, 441 lines, one name a line): 12 of the 22 commits
  that touch a core part touch it, more than any other part (`tree.js` 8, `subjects.js` 7, `rules.js` 7). Under W27 by
  part it is a lane that more than half of the core changes need.
- **The copy of `core.js` inside `Code.gs`** (8,690 lines): every core change rewrites it. It is generated, and since
  15:12 it holds no lane (#1711).

**Tests bound to the text [measured].** 173 files in `tests/` require `tests/block.js` (the ratchet's ceiling,
`tests/blockratchet.test.js:16`). Their cuts whose first marker is a plain string, located in the one file that holds
it: about 600 (a regular expression over the calls, aliases included, so read it as ±10%).

| Source file | Cuts | Test files |
| --- | ---: | ---: |
| `app.js` | 159 | 49 |
| `admin.js` | 121 | 34 |
| `model.js` | 109 | 37 |
| `quiz.js` | 79 | 32 |
| `learn.js` | 40 | 13 |
| `progress.js` | 36 | 13 |
| `sync.js` | 20 | 11 |
| `tools/sync/Code.gs` | 0 | 0 |

A function that moves to another file breaks each test that cuts it out of the old one. The sheet script has no such
cut: its tests load the whole file (`tests/gas.js` `loadCodeGs`).

**Hidden state [measured].** The 17 scripts of the player page declare 1,652 top-level names and 169 `let`/`var` (the
re-measure, two commits earlier and with the core's exports, counts 2,085 names in the one scope). What a visit to
another subject swaps (`app.js:1903-1927`: `SUBJ`, `P`, `Q`, the tree in force) is named directly by 283 units and
top-level statements:

| File | Naming a swapped global | Of which |
| --- | ---: | --- |
| `app.js` | 89 | `SUBJ` 46, `TREEU` 25, `Q` 19, `TREE_AT` 12 |
| `model.js` | 64 | `P` 48, `SUBJ` 19 |
| `quiz.js` | 63 | `SUBJ` 55 |
| `progress.js` | 24 | `SUBJ` 22 |
| `learn.js` | 23 | `SUBJ` 15, `TREEU` 11 |
| `sync.js` | 12 | `SUBJ` 10, `P` 5 |
| six smaller files | 8 | `SUBJ` |

So after a cut, a change in `model/open` and a change in `model/draw` can pass alone and fail together without sharing
a line. The merge train tests the combination (rule W26), so such a break shows as a red train, not as a bug on `main`
[inference]. That is the price of lanes before seams, and what decision (a) weighs.

**What the swap costs in code [code].** To let a visit put everything back, `app.js:120-200` keeps two version counters
with aliases (`DATA_SW`, `STATE_SW`, `DATA_AS`, `STATE_AS`, `dataMark`, `dataBack`), a count of record writes per subject
(`REC_BY`) and a registry of other files' memos to save and restore (`SUBJ_MEMOS`, `memoGet`, `memoPut`), and every file
registers a hook to reload its own state (`SUBJ_HOOKS`, `app.js:1882`). The re-measure counts the same 15 `inSubject` call
sites as on 2026-11-27, and 4 `treeWith`.

### 2.3 The engine side is close to separable

| | `model.js` | `quiz.js` | Method |
| --- | ---: | ---: | --- |
| Named units | 320 | 253 | [measured] |
| Units that name a browser global directly | 2 | 29 | [measured] |
| Units that reach the browser through the functions they name, transitively | 147 | 133 | [measured] |
| Names of other files through which they reach it | 24 | 124 | [measured] |
| Units still reaching it with 7 names handed in (`store`, the four view functions, `slateGenera`, `UNITS`) | 24 | 72 | [measured] |
| The same with 6 more (`syncSoon`, `save`, `keptBy`, `keptGet`, `sheetV`, `ev`) | 4 | 65 | [measured] |

- **`model.js` is page code only by what it names.** It reaches the browser through the storage (`store`, read in 31
  units; the state views compare a stored text, `app.js:245`) and through `UNITS` (`app.js:2464`), the per-subject object
  that holds both how the engine reads a subject's units (`slate`, `scale`, `tree`, `gate`) and the subject's pages
  (`list`, `sheet`, which call `learn.js`) [measured chains; code]. The 4 units left are the ones that tell the page
  something (`mxLost`, `mxRecalc`, `memRecalcAll`, `startResume`).
- **`quiz.js` is mostly page code** (the question on screen, the answer handler, the cards), with three engine-side
  pieces inside it: the typed-answer matching, the recorder (`recordAnswer`, `quiz.js:836`, 218 lines) and the planner
  (`planPhoto`, `quiz.js:3110`, 193 lines). The planner reaches the browser only through the storage [measured chain].
- **The context already exists, written by hand, twice [code].** `tools/ratedworld.js:262-357` runs `model.js` whole in a
  `vm` on a context of about 30 names it builds itself (`store`, `SUBJ`, `DATA`, `P`, `Q`, `PMEM`, `PFMT`, `GX`,
  `rankOf`, `slateGenera`, `pool`, `bonusList`, a seeded `Math.random`, a clock…), and rewrites eight `app.js` functions
  and the planner to do so. `tests/subj.stub.js` hands the tests a current subject the same way. F27's finding F2 named
  the cost (two paths to keep in step); the same code shows what the interface is.

### 2.4 The core and the sheet script

- **The core holds no state [measured].** The one function's body has 566 units and no `let`/`var`. Its 23 parts have 10
  mutual pairs of 253 (F27 counted 9 of 231 lexically). Besides the export list, nothing in it needs restructuring for
  parallel work.
- **The sheet reads most of the core [measured].** Its own code reads 76 core names in 15 parts. Closed over what those
  read, it needs 355 of the 566 units; only `typing.js`, `routes.js`, `pulse.js` and `stats.js` (629 lines of 8,686) hold
  nothing it needs, and at the level of whole parts only `pulse.js` and `stats.js` could be left out as the code stands.
  An engine-only copy in the sheet would save little, and those parts changed once since 2026-11-23. It is not in the
  target (section 3.5).
- **The sheet script's own code [measured].** 474 units, 6 `let`/`var` (per-request caches: `TIM_`, `ROWS_`, `CURF_`…),
  16 mutual pairs of 253 among its candidate parts. Two parts are hubs that read most others: the router (`doPost_`,
  `Code.gs:353`, 178 lines) and `usersDo_` (`Code.gs:4073`, 267 lines). Each request is a fresh execution, so there is no
  state that lasts between two changes to hide.

## 3. Target structure

### 3.1 One mechanism: parts joined into the file that is loaded

**[taken]** from this repository: the core's parts ([decision of 2026-11-22](../decisions/2026-11-22-core-parts.md),
`tools/sync_core.py`, `core/parts.txt` after REE-365). It is itself an old practice: script files that share one scope,
joined in a declared order. TypeScript's namespaces are compiled so, "using concatenated output", the files given in
order [cited, source 13]; and Apps Script runs a project the same way: "All script files in your project are executed in
a global scope" [cited, source 11].

- **The parts are the source.** `model/*.js`, `quiz/*.js`, `app/*.js` and `tools/sync/src/*.gs`, each a run of whole
  top-level statements, in the order of a `parts.txt` beside them (data, read from the PR's checkout by main's tool, as
  `core/parts.txt`).
- **The joined file is generated, committed and checked.** `model.js`, `quiz.js`, `app.js` and `Code.gs` are the parts
  joined, byte for byte; a `--check` fails otherwise, in the fast tier and in CI. They are marked generated
  (`.gitattributes`), formatted through the joined file, and left out of the published site as `/core/` is.
- **Nothing that loads them changes.** `index.html`'s tiers, `sw.js` `SHELL`, the deploy's stamps and minifying, the
  smokes, and the tests that read these files as text keep working on the same bytes [inference from the core's
  record: "every byte the browsers and the sheet run" was unchanged].
- **A part is a lane; a generated file is none.** A conflict in a generated file is settled by regenerating it. This is
  Pierre's rule of 15:12 for the core, which #1711 wrote into W27 and the queue; extending it to these files is
  decision (a).
- **Why not one script per part.** The core's record measured it: 15 scripts instead of one cost 11% more bytes and 14
  more requests in tier 1, "over half a second more before Home" on the field link. Each new file would also edit
  `index.html` and `sw.js`, two files every PR would then share [inference]. REE-64's four pieces (`zoom.js`,
  `gloss.js`, `idtips.js`, `install.js`) stay as they are.

**Checked here [measured, on a scratch repository holding `model.js` cut into the 16 candidate parts].** Two branches
that change parts far apart: git merges both, and the merged `model.js` is its parts joined. Two branches that change
the last line of one part and the first line of the next: git reports a conflict in `model.js` only; the parts merge by
themselves, and regenerating the joined file settles it.

**The cost [inference].** The repository holds these lines twice (about 16,500 more, beside the core's), and a PR's diff
shows a change in the part and in the generated file (collapsed on GitHub). The alternative, building the joined files
at deploy only, would end "no build step while developing" and is not proposed.

### 3.2 What each part owns

The cuts below are **[new]**: my reading of each file's present order, checked only by the measures in the columns.
The criterion is **[adapted]** from Parnas: a module hides one design decision likely to change, so that a change stays
inside it (source 20, recalled); the columns say how well the past changes would have stayed inside. Line ranges are at
`5dc62b4b`, each from a part's first declaration: a real cut starts a few lines higher, at the comment above it. Names
are placeholders; small neighbours can be merged. "Swapped" is the number of units naming a swapped
global; "cuts" the `block()` cuts starting in the part, with their test files; "commits" those since 2026-11-23.

**`model.js` → `model/` (16 parts).** Four owners: what to ask (the draw), the opening path, time, and the evidence.

| Part | Lines | Owns | Swapped | Cuts (files) | Commits |
| --- | --- | --- | ---: | ---: | ---: |
| `tune` | 1-168 | The draw's tunable values: rarity, the aim, the formats, the calibration set | 5 | 7 (6) | 3 |
| `draw` | 169-507 | Which photos of a unit: recency, the photo draw, `photoSet` | 1 | 3 (2) | 7 |
| `variants` | 508-722 | Variant classes (juveniles, phases), the mimicry class, the exam's photo set | 4 | 4 (4) | 4 |
| `pick` | 723-797 | The weighted pick, the unit's weight, within reach | 1 | 7 (7) | 1 |
| `open` | 798-1298 | The opening path: which unit opens next, shares, confusion groups, levels | 6 | 16 (11) | 10 |
| `intro` | 1299-1555 | The intro map: units met and ready, their merge and reset | 6 | 6 (3) | 4 |
| `start` | 1556-1695 | The first-launch question's record and steps | 2 | 1 (1) | 1 |
| `hold` | 1696-1762 | The opening hold | 0 | 2 (2) | 1 |
| `memory` | 1763-1950 | Time: the answer clock, recall, the comeback after a break | 7 | 3 (2) | 7 |
| `target` | 1951-2024 | Which unit next (`nextTarget`), recent answers, the start level | 4 | 2 (1) | 3 |
| `stats` | 2025-2244 | The pooled statistics read back from the sheet, photo difficulty | 9 | 29 (14) | 5 |
| `exam` | 2245-2360 | The mastery exam and its look-alike review | 8 | 6 (4) | 3 |
| `levels` | 2361-2439 | Scores, mastery levels, the header's score | 5 | 4 (2) | 2 |
| `confusion` | 2440-2551 | Confusion scores and look-alikes | 3 | 15 (8) | 1 |
| `choices` | 2552-2693 | The wrong choices (`distractors`) | 1 | 2 (2) | 2 |
| `custom` | 2694-2877 | The custom quiz's draw, mix-up clusters, pairs | 2 | 2 (2) | 2 |

21 mutual pairs of 120 [measured]. `tune` reads two names of the others and is read by 18: it is the leaf to seam first.

**`quiz.js` → `quiz/` (18 parts).** Three are engine-side (`typed`, `record` with `log`, `planner` with `plans`); the
rest is the page.

| Part | Lines | Owns | Swapped | Cuts (files) | Commits |
| --- | --- | --- | ---: | ---: | ---: |
| `nav` | 1-46 | The quiz's tabs and ledes | 3 | 0 | 1 |
| `typed` | 47-319 | Typed answers: the names, the match, the near-miss lines | 6 | 13 (6) | 1 |
| `clock` | 320-392 | The question's clock and gates | 0 | 4 (2) | 2 |
| `stage` | 393-817 | The question on screen: its render, view switch, fit | 1 | 1 (1) | 6 |
| `record` | 818-1055 | The recorder: the scorer's inputs, the score, the exam marks, the logged answer | 1 | 8 (6) | 7 |
| `answer` | 1056-1286 | The answer handler (what the tap does on screen) | 1 | 6 (6) | 8 |
| `feedback` | 1287-1477 | The feedback sheet | 1 | 8 (4) | 3 |
| `log` | 1478-1502 | The answer queue (`logAnswer`), the content and context fields | 2 | 4 (2) | 2 |
| `wink` | 1503-1632 | The surprise cards | 4 | 5 (4) | 2 |
| `cards` | 1633-2289 | Prompts and cards around a game: hints, phases, mimicry, tips, the one-tap question | 20 | 7 (5) | 5 |
| `again` | 2290-2342 | Again, rematch, Find the X state | 0 | 1 (1) | 1 |
| `plans` | 2343-2372 | The plans kept ahead (`NEXTQ`, `dropPlans`) | 1 | 4 (3) | 0 |
| `pending` | 2373-2544 | The question kept for the player's return | 0 | 0 | 0 |
| `prefetch` | 2545-2704 | Planning ahead and fetching the next photos, `quizPhoto` | 0 | 1 (1) | 3 |
| `offers` | 2705-3053 | The start, names, bonus and opening offers, the first cards | 8 | 1 (1) | 4 |
| `planner` | 3054-3305 | The planner: `planFind`, `planPhoto` | 3 | 9 (6) | 3 |
| `duel` | 3306-3456 | The duel and its relief card | 3 | 1 (1) | 1 |
| `custom` | 3457-3775 | The custom quiz page | 9 | 6 (3) | 3 |

10 mutual pairs of 153 [measured]. The planner's text is in three runs today (`plans`, `prefetch`, `planner`): a
byte-for-byte cut keeps the order, and a later PR may join them.

**`app.js` → `app/` (19 parts).**

| Part | Lines | Owns | Swapped | Cuts (files) | Commits |
| --- | --- | --- | ---: | ---: | ---: |
| `base` | 1-119 | DOM and text helpers, the hash, the admin flags | 2 | 5 (4) | 1 |
| `views` | 120-362 | The state and data versions and their memo views, the visit's aliases | 2 | 12 (10) | 7 |
| `store` | 363-388 | The storage wrapper | 0 | 0 | 2 |
| `photos` | 389-903 | Photo addresses, sizes, fallbacks, crops, rotations, covers, credits | 3 | 9 (4) | 1 |
| `build` | 904-964 | The data built from the files and the curation, the content version | 1 | 2 (1) | 3 |
| `tree` | 965-1602 | The tree subjects' units (`treeGenera`), names, taxon lines, ranks, `GX` | 14 | 48 (15) | 9 |
| `treestate` | 1603-1881 | The tree in force, its build, load and reserve | 10 | 8 (5) | 5 |
| `subject` | 1882-2062 | The subject on screen: load, the visit (`inSubject`), the switch | 7 | 1 (1) | 5 |
| `forms` | 2063-2166 | Game photos and growth forms, card helpers | 0 | 3 (2) | 4 |
| `session` | 2167-2217 | The player's records and settings (`SUBJ`, `P`, `Q`, `save`), the session | 5 | 0 | 2 |
| `treegate` | 2218-2383 | The tree subjects' gates and next units | 5 | 8 (7) | 5 |
| `units` | 2384-3129 | `UNITS`: each subject's description, data access and pages together | 6 | 26 (15) | 10 |
| `sets` | 3130-3372 | Unit sets, names choice, bonus, opening, the pool, unit names | 20 | 31 (8) | 9 |
| `sheet` | 3373-3418 | The sheet's address, `LOCAL`, `sheetFetch`, the account | 0 | 0 | 1 |
| `settings` | 3419-3584 | Basics, sizes, theme, palette: the ⚙ panel | 6 | 0 | 0 |
| `modes` | 3585-3712 | The modes and the context bar | 2 | 0 | 3 |
| `cards` | 3713-3882 | The one card builder | 0 | 1 (1) | 0 |
| `route` | 3883-4263 | Routing, help, the settings panel, the header | 3 | 1 (1) | 2 |
| `boot` | 4264-4665 | Files, the curation fetch, the tiers, start-up, new versions | 3 | 4 (4) | 1 |

24 mutual pairs of 171 [measured]. Two parts need a real cut later, not only a move: `units` (it is what ties
`model.js` to the Learn pages, section 2.3) and `views` with `subject` (the visit).

**`core/` (23 parts, unchanged).** One change: **each part exports its own names**, in its last lines, instead of the one
list in `core/exports.js` **[adapted]** from the same practice (in TypeScript's namespaces the files "can each contribute
to the same namespace", source 13). The exported set stays the same 437 names; a test compares it.

**`tools/sync/Code.gs` → `tools/sync/src/` (22 parts and the core block).**

| Part | Lines | Owns | Commits |
| --- | --- | --- | ---: |
| `head` | 1-77 | Line 1, the salt, the tabs' columns, `VERSION` | every one |
| `base` | 78-226 | Names, the lock, the data chunks, the Timings | 4 |
| `requests` | 227-539 | `doGet_`, `doPost_`, the load: the router | 8 |
| `answers` | 540-648 | The intake: new ids, `logAnswers_`, the columns' cleaners | 4 |
| `hold` | 649-710 | The opening hold | 2 |
| `rows` | 711-759 | The answer rows read once | 1 |
| `replay` | 760-1120 | The replay, the subjects' files and structure stamps | 5 |
| `read` | 1121-1251 | The admin's reads: anonymous ids, answers, abilities | 4 |
| `stats` | 1252-1695 | The pooled photo statistics and their fold | 2 |
| `reports` | 1696-1822 | Players' reports and their images | 2 |
| `rights` | 1823-2452 | Roles, grants, `can_`, the Audit tab, `rightsWrite_` | 1 |
| `live` | 2453-2695 | Live games | 3 |
| `analyses` | 2696-2800 | The reports list, the stored analyses | 0 |
| `events` | 2801-3121 | Events, old apps, cards and pages logs, alerts | 5 |
| `board` | 3122-3540 | The leaderboards and their replays made ahead | 2 |
| `accounts` | 3541-3607 | Removed and archived accounts | 0 |
| `groups` | 3608-3927 | Player groups and their migration | 1 |
| `users` | 3928-4346 | Account deletion, redaction, `usersDo_` | 4 |
| `photos` | 4347-4542 | Exposure, pools, the big cache, photo checks | 4 |
| `update` | 4543-4781 | The self-update | 3 |
| `once` | 4782-4950 | One-time moves of stored data | 4 |
| `backup` | 4951-5163 | The backup to pCloud | 1 |
| (core) | 5164-13853 | The embedded `core.js`, written by the tool | 21 |

### 3.3 The explicit context

**[combined]** from four sources: the context `tools/ratedworld.js` already hands `model.js` (this repository); the
`SubjectContext` of the 2026-11-18 review (R2); F27's session object (F1); and the literature's name for today's design
and for its remedy. A dependency reached through a global is the "Ambient Context", which Seemann and van Deursen list
among four dependency-injection anti-patterns [cited for the list, source 21]. The remedy is to hand the dependency in,
with the outside world behind small interfaces, "ports" [cited, source 22], so that the core can be built and tested
apart from the devices it will run on.

**What it is.** One object per subject, built by `app/session`, and one device-wide session beside it.

| Field | Today, ambient | Evidence |
| --- | --- | --- |
| `ctx.subj` | `SUBJ` (`app.js:2175`) | named by 175 units [measured] |
| `ctx.units` | `GX`, `rankOf`, `slateGenera`, `pool`, `bonusList`, `gamePics`…; the tree in force (`TREEU` and five more, `app.js:1603`); the data half of `UNITS[id]` | `GX` in 45 statements of `model.js` [measured] |
| `ctx.rec` | `P`, the player's records (`app.js:2191`) | named by 71 units, 48 in `model.js` [measured] |
| `ctx.set` | `Q`, the player's settings (`app.js:2211`) | named by 29 units [measured] |
| `ctx.stats` | The pooled statistics (`PSTAT`, `PGD`, `PCONF`, `PMEM`, `PFMT`, `PTM`, `model.js:2025-2073`) | `sync.js` writes two of them from outside (#1623) |
| `ctx.memo` | `STATE_V`, `DATA_V`, `stateView`, `dataView` (`app.js:120-362`) | one memo per context ends the aliases [inference] |
| `ctx.host` | `store` (`app.js:363`), `Date.now`, `Math.random` | `model.js`: 45 storage calls, 12 clock reads, 8 random draws [measured, grep] |
| `ctx.out` | What the engine asks of the page: `save`, `syncSoon`, `ev`, `dropPlans`, `achRecheck`, `mxLostNotice` | the names left in section 2.3's last row |
| `session` | `SYNC`, `session`, `last`, `lastQs`, `NEXTQ`, `QOPEN` | 17 writes across files (#1623, re-measure) |

**The rule.** Engine-side parts (`model/*`, `quiz/typed`, `quiz/record`, `quiz/planner`, later whatever joins them)
take `ctx` as their first argument and never name the ambient globals. Page-side parts show one subject, the one on
screen: they read the current context once, at their entry (a route, a tap), and pass it down. This is the "functional
core, imperative shell" split (source 23, title only read) **[adapted]**. The test of section 3.4 enforces it.

**What goes [inference, from the code read].** `inSubject(id, fn)` becomes `fn(ctxOf(id))`, and `treeWith(id, fn)`
becomes `fn(ctxOf(id).units)`. Nothing is swapped, so nothing is put back: `DATA_SW`, `STATE_SW`, `DATA_AS`, `STATE_AS`,
`dataMark`, `dataBack`, `REC_BY`, `SUBJ_MEMOS`, `SUBJ_HOOKS(true)` and `SUBJ_VISIT` have no reader left. A callback that
waits (`await`) keeps its context, which the swap cannot promise today (2026-11-18 review, R2). `tools/ratedworld.js`
builds the same object from its synthetic world and drops its copies of `app.js` functions as each becomes part of
`ctx.units`.

**What it does not decide.** REE-265's incremental state would live in `ctx.memo`; the reconciliation already pairs the
two. Whether engine-side parts later join the core and the sheet's copy (where the engine stops) is left open: with
this structure it is a line in a parts list, not a rewrite [inference].

**How it gets there without a behaviour change** **[taken]**, from the refactoring literature:

1. *Encapsulate Variable* (source 16): the current context first exists as a view over today's globals (its `rec` reads
   `P`, its `subj` reads `SUBJ`). Under a visit it shows the visited subject, exactly as the globals do. Nothing changes.
2. *Parallel Change*: "expand", "migrate", "contract" (source 18). A part gains functions that take `ctx`; the old
   names stay as one-line wrappers that pass the current context, kept in the part's own file so that no shared file
   appears; callers move part by part; the wrappers go last. The code "can be released in any of these three phases".
3. *Seams* (Feathers, through source 17): "a place where you can alter behavior in your program without editing in that
   place". The context is the seam: a test hands in a plain object.
4. When every reader under a visit takes `ctx`, the contexts become real objects and the swap is deleted (the
   "contract" of the whole).

### 3.4 The dependency rule, as tests

**[adapted]** from ESLint's declared globals (`/* global var1, var2:writable */`, source 14) and from this repository's
habit of rules as tests (`tests/globalnames.test.js`, `tests/blockratchet.test.js`, `tests/orgwords.test.js`).

- **Each part declares what it reads from other parts**, in a comment of that form in its first lines; a name it may
  assign is marked writable. A check parses the part (acorn and eslint-scope, as #1623's `depmap.js`) and fails on an
  undeclared read or a declared name no longer read. It changes no byte the browsers run.
- **Ratchets that may only fall**, in the style of REE-352: the top-level names of the page's one scope (1,652); the
  writes into another file's variable (17, #1623's second proposal, not built: no such test exists [code, grep]); the
  ambient globals declared by engine-side parts (to zero); `BLOCK_USERS` (173).
- **A part is "done"** when its header names no swapped global, no test cuts it with `block()`, and it reaches the
  browser only through `ctx.host` and `ctx.out`. That is the measurable form of "parts with explicit inputs and no
  hidden state", the integrator's record of what Pierre approved at 15:12 (not his own words).
- **For the integrator**, the headers answer the W27 question before a launch: which parts a task will touch.

The parser is a pinned tool installed at check time, like Prettier (rules W9, W12: no `package.json`). #1623 raised the
same point; it is the integrator's call.

### 3.5 What is deliberately not in the target

- **ES modules and a bundler.** Apps Script "doesn't support ES6 modules" [cited, source 11], so the core would still be
  joined for the sheet; unbundled modules mean one request per file (section 3.1's measure); a bundler is F27's decision
  P5, Pierre's. Nothing here closes that door: a part with declared reads and an explicit context converts to a module
  mechanically, and Node can `require()` a synchronous ES module since 22.12 [cited, source 15]. Not needed for parallel
  work [inference].
- **An engine-only copy of the core in the sheet** (section 2.4): little to gain today.
- **Any change to the backend, the wire protocol or the admin's files.** `admin.js` (13,827 lines, 27 commits) is
  outside REE-380's list; the same mechanism would serve it.
- **`sync.js`** is in rule W27's list and takes the same mechanism; I drew no candidate cut for it.

## 4. The server script in several files

Pierre, 15:13: «Donc en gros, le problème fondamental c'est qu'on passe par une Google Sheet?» The integrator answered
mostly not. The code agrees [code]: Apps Script takes several script files, and the API that the self-update already
calls replaces a project's whole file list in one request (source 9). What takes one file is `autoUpdate_`
(`Code.gs:4603-4609`): it stops unless the project holds exactly one script file, and writes the new code into that one.

### 4.1 Option A (recommended): several source files, one deployed file

**[adapted]** from the 2026-11-18 review (R5, step 3: "Build `Code.gs` from parts") and from the core's mechanism.

- `tools/sync/src/*.gs` are the parts of section 3.2; `Code.gs` is them joined, then the core block the tool writes
  today. The first cut changes no byte of `Code.gs`: no sheet version and no changes file, as for the core's cut.
- **`autoUpdate_`, `MANIFEST_SHA256` and `appsscript.json` do not change.** The script still reads one file from the
  `release` branch and installs it. Rule D3 and the release branch hold as written.
- What changes is tooling: the join and its check; `tools/sheet_version.py --assign` writes `VERSION` in the `head` part
  and regenerates (it already writes a gate in its core part). The queue's resolver (`tools/queue/resolve_gs.py`) today
  settles the version lines and the core block and leaves any other conflict in `Code.gs` to a person [code]; it would
  regenerate `Code.gs` from the merged parts, and leave to a person only a conflict inside a part.
- The tests keep loading `Code.gs` whole (`tests/gas.js`): **the file tested is the file deployed, byte for byte**.

### 4.2 Option B: several deployed files, and what the self-update must become

**[combined]**: the API's own contract (sources 9, 10), this repository's manifest digest (REE-349), and the update
framework's rule that a client verifies each file against the hashes its metadata lists, against "a combination of
metadata that never existed together" (source 24).

1. **An index in the entry file.** `Code.gs` stays the entry and names every other file, in load order, with its
   SHA-256, beside `MANIFEST_SHA256`; `tools/sheet_version.py --digest` writes it and `tools/check_versions.py` fails a
   commit where it is wrong, as for the manifest today.
2. **`autoUpdate_` reads the entry alone when up to date** (as now). For a newer version it reads every named file and
   the manifest, and installs only when every digest matches; else one Deploy log line, and the next run reads all again
   (today's rule for the manifest). The files come from a branch that a train may move between two reads: the digests are
   what makes the set consistent.
3. **One install call.** `updateContent` "clears all the existing files in the project" and takes the whole list
   [cited, source 9], so the set is replaced at once. The guard "exactly one script file" becomes "the project's files
   are those the running version's index names".
4. **Two releases.** A version that is still one file must first carry the new updater; only the next can be a set.
5. **`tests/gas.js` and the self-update's local harness** (#1630, #1689) load the set in index order.

**What is not known [cited, then inference].** Google documents that files share one scope and says to "Explicitly order
your files in the editor if dependencies exist between them" (source 11). It does not say that the order of the API's
file list is the order of execution; clasp has a `filePushOrder` setting "for scripts that rely on order of execution"
(source 12), which suggests the pushed order counts. A wrong order can fail when the script loads, and then
`autoUpdate` cannot run either: the script could not repair itself, and Pierre would paste a file by hand. Before any
release relied on it, the order would have to be measured on a throwaway project in a test Google account, which is an
account matter (AGENTS.md "Always ask first").

### 4.3 The two side by side

| | A: one deployed file | B: several deployed files |
| --- | --- | --- |
| Lanes for parallel work | one per part | the same |
| Self-update | unchanged | new read, new guard, two releases |
| File tested = file deployed | yes, byte for byte | only if the harness loads files as Apps Script does (not documented) |
| Worst failure | none new | a script that cannot load cannot update itself |
| Generated copy in the repository | `Code.gs` whole | none (the core could be installed as its own file) |
| Errors and the editor show | `Code`, a line of 13,853 | the part's name |
| Needs from Pierre | nothing | a test account; his OK on the updater |

B's gains are comfort (file names in errors, no generated copy); it adds no lane. I recommend A, and B only if the
generated copy ever becomes a problem of its own [inference].

## 5. Steps that ship one by one

Each step leaves `main` shippable, changes no behaviour, and can stop there. "Lanes" is what W27 by part gives once the
step is merged, if decision (a) says a textual part is a lane. Comparable merged PRs give the measured agent time
(`tools/effort.py --like`); where none is comparable I give none.

| Step | What changes | How "unchanged" is shown | Unblocks |
| --- | --- | --- | --- |
| 1. The join tool for any parts list; the sheet script's own code in `tools/sync/src/` | Tooling; `Code.gs` byte-identical | `--check`; `cmp` with `main`'s `Code.gs`; no sheet version | Parallel PRs on the script's own code: 21 lanes, and `head`, which holds the version, still one per train |
| 2. `model.js` and `quiz.js` in parts | Both byte-identical | `--check`; `cmp`; the unit tier untouched | 16 and 18 lanes for the selection and scoring work; later seam PRs each stay in one or two parts |
| 3. Each core part exports its own names | `core.js` bytes change; one sheet version (rule D3) | A test: the same 437 exported names; the unit tier | Core PRs on different parts stop meeting in `exports.js` (12 of 22) |
| 4. Declared reads and the ratchets | Comments and tests only | The check itself | The integrator's lane check; every later step's guard |
| 5. The context as a view; the scorer's input builder as its first user | The session lines of `app.js`; `model/stats`, `quiz/record` | `tests/scorer.test.js`'s six tests on the imported builder; answer cost | The reconciliation's item 1; `tools/ratedworld.js` drops its two copies (`:610`, `:752`) |
| 6. `model/` parts take `ctx`, one PR a part | One part, its wrappers, its tests | The part's former `block()` tests, now imports; a seeded run before and after (below); the draw and profiles smokes (rule W14) | That part is "done" (section 3.4): what it does can no longer be changed from another part through hidden state |
| 7. The engine-side parts of `quiz.js` (`typed`, `record`, `planner`) take `ctx` | As step 6 | As step 6; the pending and pages smokes | The simulator's second planner can go (F27 F2) |
| 8. The visit removed | The 15 `inSubject` and 4 `treeWith` sites; the views and subject lines of `app.js` | `tests/stateview.test.js`, the sign-in and replay smoke parts, answer cost | The versions and the visit stop being every file's concern; REE-265's state has its place |
| 9. `app.js` in parts, `sync.js` likewise | Byte-identical | `--check`; `cmp` | 19 lanes on `app.js`; needs decision (d) |

- **Order.** Steps 1, 2, 3 and 9 are independent of each other and of the rest. Step 4 needs the parts of the files it
  checks. Steps 5 to 8 are in order; within step 6 the parts can go in parallel once step 5 is in, each in its lane,
  leaves first: `tune`, `stats`, then the draw (`draw`, `pick`, `target`, `choices`, `confusion`), then `exam`, `levels`,
  `memory`, then the path (`open`, `intro`, `start`, `hold`).
- **Measured comparables.** Step 1 and each half of step 2 are of the kind of #1452 (the core's first cut with its tool:
  25 min of agent time), #1456 and #1457; step 9 of #1606 (9 min). Step 4's ratchets are of the kind of #1641 (18 min).
  Steps 5 to 8 have no merged PR of their kind, so I give no figure.
- **A seeded run as the proof for a draw seam** **[adapted]** from Feathers' characterization tests (recalled, section
  10). `tools/ratedworld.js` runs the app's own `model.js` on a seeded `Math.random` and its own clock ("the same seed,
  the same world", `ratedworld.js:17`) [code]. A seam that keeps the order of the random draws must give the same log,
  answer for answer, before and after. It is a heavy run (rule W24's slot). I did not run it.
- **Sheet versions.** Only step 3 changes what the sheet runs, by one version. Steps 5 to 8 touch `core/` only if a
  seam moves a function into it, which this plan does not ask.
- **In flight.** Step 2 moves every line of `model.js` and `quiz.js` into parts: an open PR on either file then merges
  `main` and carries its edit into the part (for the core, `--fix` does this when the edit sits in the joined file).
  The cut is cheapest when few PRs are open on those two files [inference]; at 16:20 Manila none was (section 2.1).

## 6. From `block()` cuts to imports

The reconciliation's item 4 stands: area by area, in the PR that creates each seam. The mechanism in two forms, both
already in the repository:

- **A wrapped part** **[taken]**: the form of `core.js` and of nine modules (`autosort.js`, `analysis.js`,
  `taxtree.js`…): one function, an explicit list of what it gives, `module.exports` in Node and the same names as
  globals in the page (`autosort.js:22-24` and its last lines). An engine-side part that takes `ctx` becomes one. Its
  tests `require` it and hand in a plain context; no `vm`, no marker.
- **A whole part loaded by name** **[adapted]** from `tools/ratedworld.js:363` and `tests/syncpage.js`, for page-side
  parts that stay classic script: a small helper runs the part's file in a `vm` on the names its header declares, and
  returns its functions by name. The test still supplies stubs, but for names the header lists, and a missing one fails
  by name. No span of text is cut, so a function that moves inside its part, or a reworded comment, breaks nothing.
- **One shared fixture** **[adapted]**: a test context built once (`tests/subj.stub.js` grown into the context of section
  3.3, on an in-memory storage), in place of the stubs each of the 173 files writes for itself.

**Order and size [measured, section 3.2's "cuts" columns].** `model.js`'s parts carry 109 cuts in 37 test files; most
sit in `stats` (29 cuts, 14 files), `open` (16, 11) and `confusion` (15, 8). `quiz.js`'s three
engine-side pieces carry 38 cuts. `app.js`'s cuts are concentrated in `tree` (48), `sets` (31) and `units` (26).
`BLOCK_USERS` falls in each such PR, by the ratchet's own rule. The sheet script needs none of this.

**What reads the text on purpose [code, grep].** A few tests read the source as text because the text is their subject:
`tests/globalnames.test.js` and `tests/treenames.test.js` without `block()`; `tests/gates.test.js`, `tests/tiers.test.js`
and `tests/subject-neutral.test.js` with it. The last three keep `block()` until they are rewritten on the declared
reads of section 3.4, or stay as the ratchet's last users; that is the integrator's call.

## 7. Where each piece comes from

| Piece | Kind | Source |
| --- | --- | --- |
| Parts joined into the loaded file, generated, committed, checked byte for byte | taken | This repository: the core parts decision, `tools/sync_core.py`; the practice: sources 11, 13 |
| The parts list as data read from the PR | taken | `core/parts.txt` (REE-365, #1699) |
| A generated file holds no lane; a conflict is regenerated | taken | Pierre, 2026-12-02 15:12; #1711 |
| The sheet script's own code in parts, one file deployed | adapted | 2026-11-18 review, R5 step 3; the core's mechanism |
| Several deployed files: an index of digests, one install call | combined | Sources 9, 10, 24; REE-349's manifest digest |
| The candidate cuts and the names of the parts | new | My reading of each file's order; measured in section 3.2 |
| Ownership by what changes together | adapted | Parnas (source 20); the co-change count is mine |
| The explicit context | combined | `tools/ratedworld.js`, `tests/subj.stub.js`; 2026-11-18 review R2; F27 F1; sources 21, 22, 23 |
| Engine code receives the context, page code alone reads the one on screen | adapted | Source 23; the reconciliation ("an explicit context passed in, not a global owner module") |
| The path: a view first, expand, migrate, contract | taken | Sources 16, 17, 18, 19 |
| The wrappers kept in the part's own file | new | A detail of the above, so that no shared file appears |
| Declared reads in a header, checked | adapted | Source 14; `depmap.js` (#1623) |
| Ratchets that may only fall | taken | `tests/blockratchet.test.js` (REE-352); F27's first step |
| Each part exports its own names | adapted | Source 13 |
| Tests require a wrapped part | taken | `core.js`, `autosort.js` and eight more |
| Tests load a whole part by name; one shared fixture | adapted | `tools/ratedworld.js`, `tests/syncpage.js`, `tests/subj.stub.js` |
| A seeded run before and after a draw seam | adapted | `tools/ratedworld.js`; Feathers (recalled) |
| The "reaches the browser" measure | new | A static closure over the names each unit reads ("Reproduce") |

Nothing in the target is a new mechanism. What is new is the cut lines, one wrapper detail and two measures.

## 8. The decisions that are Pierre's, and the integrator's calls

**For Pierre.** None is asked here; the integrator carries them.

- **(a) Lanes on textual parts.** *Context:* his «ok pour la règle W27 par partie» answered a proposal about the core,
  whose parts hold no state. A part of `model.js` cut today still shares hidden state with the others (section 2.2).
  *Options:* (1) a part is a lane as soon as the file is cut; (2) only once the part is "done" (section 3.4); (3) at
  once for the sheet script (6 `let`/`var`) and the core, and for the page files with one condition: a PR names the
  parts it touches, and a red train caused by two PRs on different parts is counted. *My recommendation:* (3), since
  the train tests every combination before `main` and the count says whether the risk is real.
- **(b) The sheet script's deployed form.** *Options:* A or B of section 4. *My recommendation:* A.
- **(c) The context's principle** (section 3.3's rule). It is not a data format and no player's record changes, but
  every engine function will follow it, so it commits later work. *My recommendation:* yes; the field names are the
  integrator's call.
- **(d) `app.js`.** REE-64 records, as a paraphrase, that he accepted "one PR per piece, the smoke tests as the safety
  net"; it was carried out as separate scripts. *Options:* go on so; or joined parts, which need no new request and no
  change to the tests that cut `app.js` (159 cuts). *My recommendation:* joined parts for what is left; the four pieces
  already out stay.
- **(e) Where the engine stops** stays his (the reconciliation). Nothing here needs it now.

**Integrator's calls, as I read AGENTS.md** (no behaviour change, easy to correct): the tool's shape and the folders'
names; the cut lines and part names; the per-part exports (one sheet version); the parser pinned for the check; the
order of the seams; `sync.js`'s cut.

## 9. What I did not verify, and where I am unsure

- **No test, smoke or simulation was run** for this study, beyond the docs test on the file. Every "byte for byte" claim
  about a future step is an inference from the core's cut and from my scratch cut, not a run of the tier.
- **The cuts are mine.** They follow the files' order and the measures, not the judgement of whoever works in each file
  daily. Some names are weak (`sets`, `cards`), and `quiz.js`'s planner is in three runs.
- **The "no part in common" figures are an upper bound** (section 2.2), and they say nothing of semantic breaks.
- **The reach measure is static.** A name read only inside a `typeof` guard counts as a read; a function reached through
  an object's property or through `window.X` is not followed; a unit whose initialiser holds a function counts as code.
  The figures of section 2.3 are the measure's, not a run in Node. `tools/ratedworld.js` is the evidence that the model
  does run headless.
- **The merge behaviour of generated page files** was tried on a scratch repository with three pairs of branches, not on
  the queue's scripts.
- **The cost of passing a context on a phone** was not measured. The answer-cost check runs on every code PR.
- **Apps Script's execution order for several files** installed through the API is not documented where I read
  (section 4.2). Nothing live was touched.
- **Whether the seeded rated world is reproducible to the answer** is read from its header, not run.
- **Step 3's export order.** The exported set stays the same; the order of the keys changes. A search for
  `Object.keys` over the core's exports found one reader, which takes them as a set (`tests/answercontract.test.js:210`);
  I did not prove there is no other. `tests/coreparts.test.js`, `tests/sheetversion.test.js` and #1623's two scripts
  read `core/exports.js` by name and would change with it [code, grep].
- **The self-update's code path was read, not run**, including the local harness of #1689.

## 10. Sources

Queries used public terms only (rule C2). "Fetched" means the page was read in this session.

1. Repository: [the core parts decision](../decisions/2026-11-22-core-parts.md); `tools/sync_core.py`; `core/parts.txt`.
2. Repository: [the architecture review of 2026-11-18](2026-11-18-architecture-code-review.md), R2, R5, R6, R9.
3. Linear, REE-284: the frozen audits F27 and A27; the reconciliation (2026-11-27 06:50); the comments of 2026-12-02.
4. Repository: [the first Claude pass](2026-11-27-architecture-audit.md) (#1623) and
   [the re-measure](2026-12-02-architecture-remeasure.md) (#1710).
5. Repository: `tools/ratedworld.js` `engine`; `tests/subj.stub.js`; `tests/syncpage.js`; `tests/gas.js`.
6. GitHub: #1452, #1456, #1457 (the core's cut); #1496, #1510, #1513, #1606 (REE-64); #1641 (the ratchet); #1699;
   #1711 (W27 by part); #1630, #1689 (the self-update's digest and harness).
7. Linear: REE-64, REE-265, REE-380.
8. Repository: `tools/sync/Code.gs` `autoUpdate_`, `selfApi_` (`:4571-4651`); `tools/sync/appsscript.json`.
9. Google, Apps Script API, `projects.updateContent` (fetched):
   <https://developers.google.com/apps-script/api/reference/rest/v1/projects/updateContent>
10. Google, Apps Script API, the `File` resource (fetched):
    <https://developers.google.com/apps-script/api/reference/rest/v1/File>
11. Google, "V8 runtime overview" (fetched): <https://developers.google.com/apps-script/guides/v8-runtime>
12. google/clasp, README, `filePushOrder` (fetched): <https://github.com/google/clasp#readme>
13. TypeScript Handbook, "Namespaces", "Splitting Across Files" (fetched):
    <https://www.typescriptlang.org/docs/handbook/namespaces.html>
14. ESLint, "Configure Language Options", declared globals (fetched):
    <https://eslint.org/docs/latest/use/configure/language-options>
15. Node.js, "Modules: CommonJS modules", loading ES modules with `require()` (fetched):
    <https://nodejs.org/api/modules.html>
16. M. Fowler, *Refactoring* catalog, "Encapsulate Variable" (fetched; the name and aliases only):
    <https://refactoring.com/catalog/encapsulateVariable.html>
17. M. Fowler, "Legacy Seam", quoting M. Feathers, *Working Effectively with Legacy Code* (fetched):
    <https://martinfowler.com/bliki/LegacySeam.html>
18. D. Sato, "Parallel Change" (fetched): <https://martinfowler.com/bliki/ParallelChange.html>
19. M. Fowler, "Branch By Abstraction" (fetched): <https://martinfowler.com/bliki/BranchByAbstraction.html>
20. D. L. Parnas, "On the Criteria To Be Used in Decomposing Systems into Modules", *Communications of the ACM* 15(12),
    1972, 1053-58, doi:10.1145/361598.361623. The reference was checked on a secondary page; the paper's criterion is
    recalled, not re-read.
21. M. Seemann, S. van Deursen, *Dependency Injection Principles, Practices, and Patterns* (2019), chapter 5: the four
    anti-patterns, "Ambient Context" among them (the chapter's outline read through a search; the section itself not
    read); M. Seemann, "Some thoughts on anti-patterns":
    <https://blog.ploeh.dk/2019/01/21/some-thoughts-on-anti-patterns/>
22. A. Cockburn, "Hexagonal architecture" (2005) (fetched): <https://alistair.cockburn.us/hexagonal-architecture/>
23. G. Bernhardt, "Functional Core, Imperative Shell" (the title page only; its content is recalled):
    <https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell>
24. The Update Framework, specification (fetched): <https://theupdateframework.github.io/specification/latest/>

Recalled, not fetched: Feathers' "characterization test" (in the book of source 17).

## Reproduce

On a worktree of `5dc62b4b`, with acorn 8.14.0 and eslint-scope 8.2.0 installed by npm in a temporary folder. The
scripts are throwaway and are not in this PR (the brief asked for one file). Each count's method is below; the scripts
stay in the session's scratch folder, whose path the integrator has, and are committed only if he asks.

- **Units.** Each player-page script parsed as a classic script. A unit is a top-level function declaration or one
  declarator of a top-level variable declaration; it "holds code" when it is a function or its initialiser contains one.
  For each unit, the names it reads or writes that resolve to the global scope (eslint-scope).
- **Churn.** `git log origin/main --since=2026-11-23 --oneline -- <file>`, counted; for the core,
  `--name-only -- core/`, counted per part.
- **Candidate parts.** A list of first lines per file. Each part: the lines from its first line to the line before the
  next part's; checked to parse alone (acorn) and to rejoin into the file (string equality).
- **Past commits per part.** For each commit touching the file: `git diff -U0 <c>^ <c> -- <file>`; each changed line of
  either side mapped to the top-level declaration that holds it in that side's file (a declaration owns the comment
  lines above it); each declared name mapped to the part that holds a declaration of that name today. Names gone today
  are left out.
- **`block()` cuts.** In the `tests/*.js` that require `./block` or `./block.js`: each call of `block`, `cut`, `blk` or
  `B` whose second argument is a string literal; the literal searched in every root script, `proto/lab.js` and
  `Code.gs`; kept when exactly one file holds it exactly once; its line gives the part.
- **Swapped globals.** Units that name `SUBJ`, `P`, `Q`, `TREE_AT`, `TREEU`, `TREEP`, `TREEH`, `TREERAW`, `TREEF` or
  `TREEST` and do not declare it.
- **Reaches the browser.** A unit reaches it when it names a browser global that no script declares (`document`,
  `window`, `localStorage`, `fetch`, `matchMedia`… a fixed list), or names a code-holding unit that reaches it; the
  fixed point over the 17 scripts. "Handed in": the same with the given names treated as reaching nothing.
- **The core.** `core.js` parsed; the units of the one function's body mapped to parts by line (three wrapper lines, then
  the parts in `core/parts.txt`'s order); reads between parts through the function's scope; the sheet's reads as
  `CORE_.name` in `Code.gs` above the embedded block; the closure over reads at unit level and at part level.
- **The merge trial.** A scratch repository with `model.js` cut into the 16 candidate parts and the joined file
  committed; branches that insert one comment line in a part and regenerate; `git merge` of two branches; the joined
  file compared with the parts joined.
