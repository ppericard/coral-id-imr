# The weight of the unit-test suite: where the time goes, the copies, the history, a plan (REE-425, 2026-12-10)

**Status: a read-only measurement and its scripts. No test, app file or sheet file is changed. Nothing in the plan is
decided: what to cut, merge or move is Pierre's call.** Measured on `origin/main` `778b220d`, Node 22.23.5, on the
shared 4-core machine.

**Pierre's words that set it** (REE-425, 2026-12-10 18:54). These are his concerns, not decisions: «chaque test complet
attend 15 à 30 minutes son tour. C'est impossible … la suite de tests, elle est bien trop lourde … on a plus de code <!-- effort-ok: Pierre's words on the slot wait, not an estimate -->
pour le test que pour l'app … on teste notamment des cas qui n'arrivent jamais, des cas limites … plein de recopies,
plein de tests qui sont pas optimisés parce qu'on refait 50 000 fois la même chose».

**How it was measured.** Every figure is labelled **measured** (counted or timed by the scripts below) or **judged** (my
reading of a sample or an estimate, rule W11).
- `tools/studies/test-weight/time_files.js` ran each `tests/*.test.js` alone, one after another, under
  `node --test`, in **one slot session** (`node tests/slot.js -- bash tools/studies/test-weight/measure.sh`, rule
  W24). For each file it recorded the wall time, the CPU of the whole process tree, the TAP counts and each test's
  duration.
- `count_vm.js` was preloaded into each of those processes through `NODE_OPTIONS`, so no test changed. It counted
  vm contexts, the characters of code run in them, reads of repository files and child processes.
- `static.js`, `pins.js` and `plan.js` count text patterns in the test files of `778b220d`. `analyse.js` joins the
  two sides.
- The published timing read each file's CPU with bash `times`. The script now calls `node` with no shell and reads
  the same kernel counters (`cutime` + `cstime` in `/proc/self/stat`). Both give 6.63 s for `montcovtile`.
- The machine's 1-minute load during the timing had a median of 1.8, a minimum of 0.7 and a maximum of 4.5, because
  other sessions did light work. Per-file times are therefore indicative to perhaps ±20% (judged). Every file passed.
- Nothing reached the sheet (rule D1): the tests run as they always do, and the counter only counts.

**Cross-check with [2026-12-10-testing-practice.md](2026-12-10-testing-practice.md)** (REE-466, the same commit, a
practice study written apart from this one). Where the counts differ, the definitions differ:

| Its figure | This report | Why they differ |
| --- | --- | --- |
| 213 files that run code in vm | 218 files `require('vm')`; 240 build a context at run time, some through a helper; 168 pass a hand-written context object | Each counts a different thing |
| At least 337 source-text assertions | 1,242 | It counts `assert.match` on known variable names. This report also counts `.includes`, `.indexOf`, `.test` and `block()` inside an assertion. Both are patterns |
| Slow files at 61% of GitHub time | 58% of local serial time | Different machine; the share and the files agree |

Both name the "code before" replays as the largest single cost.

## The headline

| | Measured |
| --- | --- |
| App | 91,098 lines: root `*.js/css/html` 74,234 (without the built `core.js`), `core/` 10,913, sheet `tools/sync/src/*.gs` 5,951 |
| Unit tests | 137,679 lines in 436 `*.test.js`, plus 6,427 lines in 51 helpers: **144,106 lines in 487 files** |
| Smokes | 33,469 lines in 11 files |
| Tests | 4,246 `test(` calls in the source; 4,333 tests reported by the runner (loops and subtests) |
| Lines per test | median 29 per file, p90 53 |
| All 436 files, one after another | **4,010 s wall, 4,347 s CPU** |
| Fast tier (420 files, not `@slow`), serial | 1,701 s |
| Fast tier as `node tests/run.js` runs it (3 files at a time), in the same slot session | **664 s**, 4,172 tests, all passing |
| The 16 `@slow` files | 2,309 s, 58% of the serial total |
| One `node --test` process for an empty test | 0.11 s |

**The time is concentrated (measured).** The 256 files under 1 s hold 2,081 tests and take 84 s in all (2%). The 20
files over 30 s hold 329 tests and take 2,681 s (67%). The median file takes 0.62 s.

| Per-file wall | Files | Seconds | Share | Tests |
| --- | ---: | ---: | ---: | ---: |
| under 1 s | 256 | 84 | 2.1% | 2,081 |
| 1–2 s | 43 | 62 | 1.6% | 444 |
| 2–5 s | 38 | 119 | 3.0% | 378 |
| 5–10 s | 34 | 241 | 6.0% | 322 |
| 10–30 s | 45 | 823 | 20.5% | 779 |
| 30 s and more | 20 | 2,681 | 66.9% | 329 |

**The fast tier today.** `node tests/run.js` runs 3 files at once. It took **664 s**, measured in the
same slot session. My estimate from the per-file CPU (the CPU sum over 3, floored by the longest file) was 620 s, so
the estimates below are about 7% low. The same estimate puts `--all` (CI and the train) at about 1,450 s. The rule's
"about 1–2 minutes" (W14) is off by 5 to 10 times: 664 s against 60–120 s. <!-- effort-ok: rule W14's own words, a machine run time -->
Pierre's wait for a slot comes from several sessions queueing for runs of 600 s or more each.

## 1. Time: where it goes

### The 30 slowest files (measured; cause: measured counters, the slowest test's name, and my reading of the file)

`S` marks a file tagged `@slow`. "Share" is the file's part of the 4,010 s serial total. Contexts, MB run (code
evaluated in vm) and spawns come from the preloaded counter.

| # | File | Wall s | Share | Cum | Tests | S | Contexts | MB run | Spawns | What makes it slow |
| ---: | --- | ---: | ---: | ---: | ---: | :-: | ---: | ---: | ---: | --- |
| 1 | levelview | 416.8 | 10.4% | 10.4% | 4 | S | 17 | 3.9 | 0 | Model replay: four rated-world players (fish and corals, 400–1,500 answers) played twice (`VIEW_CHECK` off and on); every read after every answer is compared with the code before |
| 2 | modelviews | 371.1 | 9.3% | 19.6% | 5 | S | 21 | 4.9 | 0 | Same rated-world replay on overlapping worlds (fish lectureRA seed 1, coral lectureRA seed 3…) |
| 3 | stateview | 311.8 | 7.8% | 27.4% | 8 | S | 37 | 2.4 | 0 | Same rated-world replay, old and new state compared after every answer |
| 4 | lvlnext | 282.8 | 7.1% | 34.5% | 5 | S | 128 | 0.9 | 0 | Rated-world fish runs, every read every 50 answers |
| 5 | examlooks | 234.4 | 5.8% | 40.3% | 3 | S | 9 | 1.8 | 0 | Rated-world runs (up to 2,200 answers), every `examLooks` call |
| 6 | ratedworld | 214.5 | 5.3% | 45.7% | 20 | S | 43 | 10.3 | 0 | The rated-world tool's own tests: simulated worlds |
| 7 | opengroup | 151.3 | 3.8% | 49.4% | 5 | S | 7 | 1.1 | 0 | Rated-world play to open a level |
| 8 | train | 125.3 | 3.1% | 52.6% | 37 | | 0 | 0 | **2,485** | Builds git repositories and runs the train tool per case; 28 s of it is waiting |
| 9 | faof | 107.1 | 2.7% | 55.2% | 9 | S | 11 | 2.0 | 0 | Rated-world runs of every subject, checked after every answer |
| 10 | offers | 73.0 | 1.8% | 57.1% | 33 | | 38 | 9.1 | 0 | Seed loops: each stratum's draw repeated until its share converges |
| 11 | ree395rw5 | 51.0 | 1.3% | 58.3% | 14 | | 0 | 0 | 39 | Runs `levelfit.py` (Python) on simulated answers; 112 s CPU on 51 s wall |
| 12 | analysis-verdicts | 48.5 | 1.2% | 59.5% | 16 | S | 1 | 0.2 | 0 | Bootstrap of 999 draws |
| 13 | bracket | 46.6 | 1.2% | 60.7% | 16 | | 94 | 23.1 | 0 | Simulation: fish and coral play after a miss |
| 14 | idboth | 41.1 | 1.0% | 61.7% | 15 | | 36 | 39.9 | 0 | Data load: content files read in both id forms (88 MB read) |
| 15 | swcache | 39.5 | 1.0% | 62.7% | 12 | | 22 | 0.3 | 0 | **Waiting**: 0.3 s CPU; real timers run out |
| 16 | idswitchfishsheet | 37.2 | 0.9% | 63.6% | 9 | | 18 | 20.0 | 0 | The sheet script run twice per case (switch off and on), 47 MB read |
| 17 | sheetversion | 35.2 | 0.9% | 64.5% | 33 | | 0 | 0 | **785** | Child processes (git, the Python tool) per case |
| 18 | shadow | 32.4 | 0.8% | 65.3% | 30 | | 35 | 8.3 | 0 | Seeded served sequences, played twice |
| 19 | ree256check | 31.1 | 0.8% | 66.1% | 12 | | 20 | 22.2 | 2 | Data load: 278 MB read (the audit over the content files) |
| 20 | analysis | 30.6 | 0.8% | 66.9% | 43 | S | 6 | 2.2 | 0 | Synthetic answer logs for every analysis |
| 21 | ree395rw5time | 29.8 | 0.7% | 67.6% | 2 | S | 0 | 0 | 3 | `timefit.py --selftest` (Python) |
| 22 | mimreach | 28.7 | 0.7% | 68.3% | 7 | | 16 | 4.0 | 0 | Mutants checked by brute force |
| 23 | queue | 27.3 | 0.7% | 69.0% | 67 | | 0 | 0 | 393 | Child processes per case |
| 24 | analysis-names-fit | 27.3 | 0.7% | 69.7% | 5 | S | 0 | 0 | 0 | A model fit |
| 25 | fishcovers | 26.9 | 0.7% | 70.4% | 24 | | 58 | 1.4 | 0 | Data load: real data, 109 MB read |
| 26 | roles | 24.3 | 0.6% | 71.0% | 14 | | 284 | **315.2** | 0 | **A vm context per case**: the sheet script loaded 284 times |
| 27 | sync | 23.9 | 0.6% | 71.6% | 141 | | 281 | 180.2 | 1 | A vm context per case (sync.js and the sheet script) |
| 28 | analysis-checks | 23.2 | 0.6% | 72.1% | 6 | S | 0 | 0 | 0 | Model checks on simulated players |
| 29 | typednames | 23.2 | 0.6% | 72.7% | 11 | | 99 | 1.2 | 0 | One test of 22.5 s: a loop over every name |
| 30 | analysis-comeback | 22.9 | 0.6% | 73.3% | 7 | | 0 | 0 | 0 | Simulation, not tagged `@slow` |

These 30 files take 73% of the serial time.

### The fast tier's own weight (measured; 420 files, 1,701 s serial)

The `@slow` tag already keeps 2,309 s out of the local run. What is left is 1,701 s, with these causes:

| Cause | Files | Serial s | Notes |
| --- | ---: | ---: | --- |
| Child processes (20 or more per file) | 35 | 473 | train 2,485, sheetversion 785, queue 393, guard_bash 336, toolargs2 262, learncheck 235, hooks 175, coreparts 149, docs 128… |
| At least one vm context per test (10 or more) | 86 | 739 | 8,906 contexts and 1,812 MB of code evaluated; for example visitview builds 2,434 contexts for 4 tests, montcovtile 1,932 for 27, roles 284 for 14 |
| Waiting, not computing (wall − CPU > 1 s) | 10 | 278 (106 idle) | swcache 39 s idle, train 28, slot 9, sheetversion 7, queue 5, hooks 5 |
| Files of 5 s or more | 83 | 1,435 | 84% of the fast tier's time in 20% of its files |
| Files under 1 s | 256 | 84 | Of that, 28 s is the fixed cost of one process each (0.11 s) |

Repository files are read again in every process: the fast tier reads **7.4 GB** in all. `core.js` is read by 313
test processes, `app.js` by 141, `data.json` by 113 and `fish.json` by 109 (measured).

## 2. Copies

### Contexts built by hand (measured counts; "could share" judged)

- 218 files `require('vm')`. At run time, 240 files build at least one context, some through a helper, and **9,837
  contexts** are built in all.
- 168 files pass a hand-written object to `createContext` (its first argument) or `runInNewContext` (its second).
  Those literals have **139 distinct key sets** (median 6 keys, at most 67, 1,607 keys in all); 22 files pass an
  empty one. They are not byte-for-byte copies. Each file lists, by hand, the part of the app it needs.
- 83 files list `core.js` exports one by one, 294 names in all, often the same ones: `SUBJ` in 38 files, `GX` 36,
  `esc` 26, `store` 25, `P` 23, `ORG` 22, `DATA` 18, `slateGenera` 16, the tree's `treeScoreTree`, `treeSpUnits`,
  `treeGenSets`, `rankWeights` and `easyCover` 14 each. 32 files spread an object (`...C`, `...ctx`).
- Browser globals are listed less often than core names: `document` in 18 files, `window` 15, `setTimeout` 11,
  `localStorage` 8.
- These app files are loaded into vm: `core.js` by 153 files, `app.js` 81, `quiz.js` 59, `model.js` 57, `admin.js`
  43, `sync.js` 32, `progress.js` 27, `learn.js` 20.
- Shared loaders already exist for the sheet (`tests/gas.js`, used by 55 files) and the sync page (`syncpage.js`, 18).
  `subj.stub.js` (13) and `stm.stub.js` (14) are smaller shared stubs, and `block.js` (184 imports) is the shared text
  cut. **No shared loader exists for the browser files.**
- **Judged:** most of the 168 hand-built contexts could come from one loader: "load these app files (or blocks), on
  core.js and these stubs, once per file". The 83 files that list core exports by hand gain the most.

### Tests of the same function (measured by pattern)

A test counts for a function when it calls an app function on an assertion line. Only distinctive camelCase names
defined in the app and not in a test helper count, so this undercounts tests that assert on a value computed earlier.

| Function (defined in) | Tests asserting on it | Files | Tests calling it at all | Files |
| --- | ---: | ---: | ---: | ---: |
| `subjectOf` (core/subjects.js) | 39 | 28 | 106 | 61 |
| `tipDue` (tips.js) | 22 | 1 | 22 | 1 |
| `rvOf` (core/rules.js) | 20 | 14 | 36 | 20 |
| `startVars` (core/start.js) | 17 | 5 | 20 | 5 |
| `contentApply` (core/content.js) | 17 | 7 | 50 | 13 |
| `rvApplied` (sync.js) | 14 | 3 | 15 | 3 |
| `idParts` (core/tree.js) | 14 | 9 | 20 | 10 |
| `replayProgress` (core/replay.js) | 13 | 12 | 97 | 37 |
| `idUp` (core/tree.js) | 13 | 9 | 28 | 18 |
| `faOf` (core/score.js) | 13 | 4 | 16 | 4 |
| `idReplay` (core/tree.js) | 13 | 4 | 20 | 10 |
| `mergeProgress` (core/merge.js) | 12 | 8 | 27 | 13 |
| `treeScore` (core/score.js) | 12 | 6 | 22 | 9 |
| `structStamp` (core/content.js) | 12 | 4 | 20 | 5 |
| `dataSum` (core/delta.js) | 12 | 5 | 14 | 5 |

Spreading one function across many files (`subjectOf` 28, `rvOf` 14, `replayProgress` 12) is the scattering Pierre
describes. Each file rebuilds its own world before it asserts.

**File families written once per subject (measured lines; "copy" judged from the headers and test names):**
- `idswitch*`: 7 files, 78 tests, 4,191 lines.
  - The three sheet files (`idswitchsheet`, `idswitchfishsheet`, `idswitchcoralsheet`, 1,423 lines, 74 s) run the
    same 9 tests, once per subject. Their headers say "as tests/idswitchsheet.test.js for the sea slugs".
  - The device files for the coral, the fish and the sea slugs (with `idswitch.test.js` and `idswitchdevice.test.js`,
    2,768 lines) mirror each other test by test, with wording per subject.
- `fish*` has 33 files and 12,143 lines; `seaslug*` has 18 files and 5,900 lines. Some pairs mirror a coral file, for
  example `seaslug-species-marks` and `speciesmarks` share a context key set. Judged: worth a pair-by-pair look,
  since rule S1 asks for one engine with named exceptions.

## 3. Edge cases and history

**Old paths and formats (measured counts by pattern; what they cover is judged).**
- 260 test names use a word of history: old, legacy, migration, former, removed, renamed, `vN`, "still reads", an
  older app. Of those, 128 name a migration (52), an older app, script or device (52) or an old data form (43).
- **Judged, cannot recur once run.** The sheet's one-off migrations run on one real sheet: the rights, the roles, the
  player groups, the code hash and the page names. 23 tests in 6 files are named as such a migration (624 lines). When
  the integrator confirms they ran on the real sheet, nothing in the app can call them again, unless a backup older
  than the migration is restored.
- **Judged, still reachable while old app versions run.** These cover requests from apps from before a change:
  - the id-scheme switch's "off" side (the three sheet copies above);
  - "rows written by v5", the "v50" device, `RVS v3`, "an older app's save";
  - the device's id move.

  How long an old app keeps calling depends on the service worker's update path. The integrator can check this with
  the "replaced app version" log line, which `sync.test.js` tests.
- **Judged, equivalence proofs of finished refactors.** Six rated-world files in the slow tier (`levelview`,
  `modelviews`, `stateview`, `lvlnext`, `examlooks`, `faof`: 1,725 s) compare each kept view with "the code before"
  after every answer, and play each world twice. Once the new path is the only path, the "before" side is history.
  `opengroup` (151 s) also plays a rated world but is not one of them. It checks today's opening of a level in one
  simulation, and stays as behaviour.
- **Example of a format past (judged):** `sheetversion.test.js` checks that "every entry of the old line 1 (v176 and
  below) is in HISTORY.md, word for word".

**Edge cases (judged on a sample).**
- 644 test names use an edge word: empty, missing, never, unknown, invalid, zero…
- A sample of 40 of them is mostly **invariants** ("never a several-corals photo", "never one Pierre rejected"), which
  are real rules and not impossible inputs.
- About 3 of 40 test inputs the app cannot produce as it stands, for example counters that disagree with a scan, or a
  negative offset. Extrapolated, that is on the order of 50 tests: a guess, not a count.
- Edge cases are therefore not where the weight is.

**Tests that pin source text rather than behaviour (measured by pattern).**
- `block()` cuts: 604 in 133 files. A cut runs the real code, taken out of the file between two text markers. It
  tests behaviour, but breaks when a comment or a function moves.
- `assert.match` / `doesNotMatch`: 2,357 calls in 240 files. Most read rendered HTML or tool output, which is
  behaviour.
- Assertions on the source text itself, where a variable read from an app file is matched, searched or cut inside an
  assertion: **1,242 in 424 tests** (13,182 lines for those tests).
- **62 tests (751 lines) are pure pins**: they assert only on source text and run no app code (measured, then checked
  by hand).
  - **How a test is counted.** The rule is conservative. With its strings, comments and regexes removed, a pure pin
    may call only assertions, text and collection methods, `block()` and the file's own one-line
    `fs.readFileSync` wrappers. Any other call disqualifies it: a helper, an assertion alias such as `eq()`, a page, a
    context, a tool, an `await` or a `require`. The list is `OUT/pure-pins.txt`; the tests kept out by a single call
    are in `pin-candidates-out.txt`.
  - **The manual check.** I read all 62 bodies (`pure-pins-bodies.txt`), and none runs app code. They fall into four
    kinds (judged):
    - **36 pin implementation text**, e.g. `scorer`: "quiz.js answer scores through core.js scoreAnswer"; `offers`:
      "quiz.js answer makes the offers before the answer is scored"; `adminpubblind`; `montcovtile`'s coverage
      builder.
    - **14 enforce a rule across the code**: no subject named (S1), no person (D2), no removed name, no credential in
      a URL.
    - **8 check that docs or config agree**: `q316` README against `gibbs.py`, the `infra` workflow, the
      `sheetversion` digest, the `slot` CI glob.
    - **4 check a Lab tool's registration.**
  - Pins are fast, so they weigh in lines, not in time.
- The most-pinned files:
  - `queue` 65 pins (1,747 lines);
  - `montcovtile` 53;
  - `adminlazy` 27;
  - `contentver` and `scigenera` 26 each;
  - `answercost` 25;
  - `syncgs` 21.

**What the tests are about (measured by the files they name).**

| Area | Files | Tests | Lines | Time |
| --- | ---: | ---: | ---: | --- |
| The app and the sheet | 359 | 3,615 | 117,917 | |
| The content tools | 64 | 481 | 14,881 | 434 s serial |
| The agents' and CI's workflow (brief, guards, slot, train, hooks, mode) | 13 | 144 | 4,881 | 181 s serial |

## 4. A plan with its gain (proposals only; cutting is Pierre's call)

The time and the lines are two different problems. **Time is in a few files and in how they build their world.
Lines are spread everywhere.** Moving files between tiers fixes the local wait at once and deletes nothing. Lines only
go down through merging, a shared loader, or cuts.

### A fast tier of 60–120 s

**Proposal F (no test changed; measured estimate).** The fast tier keeps the files not tagged `@slow` that take
**under 3 s alone**:

| Cap | Files | Tests | Lines | Estimated wall at 3 in parallel |
| --- | ---: | ---: | ---: | ---: |
| Under 3 s | 320 | 2,732 | 78,686 | about 75 s |
| Under 5 s | 337 | 2,903 | | about 100 s |

The 3 s cap is 63% of the tests in 6% of the fast tier's time. The other 100 files (1,435 s serial over 5 s) go to a
**CI-only tier**, run on each PR and on the train, as the `@slow` files are today. The mechanism already exists in
`tests/run.js`: a second tag, or a timing list that CI refreshes. The cost: an agent learns about a break in those
files from CI, a CI run later, instead of locally.

### Steps, each with its estimated gain

| Step | Kind | What | Lines saved | Time saved | Basis |
| --- | --- | --- | ---: | --- | --- |
| 1 | Move | Proposal F: files of 3 s or more to a CI-only tier | 0 | Local fast tier 664 s → about 75–80 s | Measured, then estimated |
| 2 | Move | The 13 workflow files (train, queue, hooks, guards…) to the CI-only tier, or run only when `tools/`, `.github/` or the hooks change | 0 | 181 s serial off every local run | Measured |
| 3 | Fix | `swcache` on a fake clock (as `tests/clock.js` does for others); `train`, `sheetversion`, `queue` build their git fixture once per file, not per case | Small | About 39 s idle; judged 100–150 s of the 473 s of child processes | Measured idle, judged rest |
| 4 | Merge | **One browser-file loader** (`tests/load.js`: app files or blocks on core.js and named stubs, files read once per process, a context per file unless a test needs a fresh one); the 168 hand-built contexts move to it | Judged 3,000–5,000 (about 20 lines of setup per file) | Judged 30–60% of the 739 s of the 86 per-test-context files: 220–440 s serial | Measured base, judged gain |
| 5 | Merge | The three `idswitch*sheet` copies → one file looped over the subjects; the three device copies the same way | Judged about 900 + 1,200 | Judged 25–45 s | Measured base |
| 6 | Merge | Sub-1 s files by area (256 files → about 40) | Small | About 23 s serial (the fixed cost), about 8 s at 3 in parallel | Measured; not worth it for time alone |
| 7 | Cut | Of the 62 pure source pins, the 36 that pin implementation text, where a behaviour test exists or the wiring shows in a smoke. The 26 rule, consistency and registration checks stay | Up to 751 (the 36 are a part of it) | About 0 | Measured; the kinds judged |
| 8 | Cut | The sheet's one-off migration tests, once the integrator confirms they ran on the real sheet | 624 | About 0 | Measured lines; reachability judged |
| 9 | Cut or reduce | Slow tier: the six rated-world equivalence proofs of finished refactors (not `opengroup`). Either retire them, or play each shared world once per CI job with every read (no second `VIEW_CHECK` pass) | 0–3,000 | Judged 1,050–1,200 s of CI's 1,725 s (60–70% of those files' time) | Measured base, judged gain |
| 10 | Move or cut | The `ree<N>` study files (8 files, 1,501 lines, 119 s, 90 s of it in the fast tier): to CI-only, or cut when their study is closed | 0–1,501 | 90 s off the local run | Measured |

**Together (judged).**
- **Local fast tier: 664 s → about 80–90 s.** Steps 1–2 alone do this, without deleting anything.
- **Slot waits:** about 10 times shorter for every session behind a run, since the slot's holding time drops by the
  same factor.
- **CI's full run:** steps 3, 4 and 9 could cut it by about a third to 45%: 1,400–1,800 s of the 4,010 s serial.
- **Lines:** about 6,500–12,500 lines (5–9% of the 144,000), from steps 4, 5, 7, 8, 9 and 10.

Halving the test code would mean cutting behaviours that are tested today. This measurement cannot say which of those
behaviours are worth keeping. That is a review per family (fish, sea slugs, idswitch, analysis), and Pierre's call.

## Choices in this measurement (for Pierre to check)

- The 3 s per-file cap for Proposal F, picked to land within W14's 60–120 s. 5 s gives about 100 s.
- What counts as a "pure pin", a "migration" or "workflow": the patterns in `static.js` and `pins.js`.
- Which slow-tier files I call equivalence proofs of finished refactors (judged from their test names and bodies).

## The scripts

In `tools/studies/test-weight/`, all read-only:
- `measure.sh`: the one slot session;
- `time_files.js` with `count_vm.js`: the per-file timing and counters;
- `static.js`: line counts, contexts, functions under test, source pins, the history and edge names;
- `pins.js`: pins, contexts, what the files test;
- `analyse.js`: the timing tables;
- `plan.js`: the sums behind the plan.

To rerun:
`node tests/slot.js --name test-weight -- bash tools/studies/test-weight/measure.sh OUT`, then
`node tools/studies/test-weight/static.js ST`, then `node tools/studies/test-weight/analyse.js OUT ST`.
Each run of `time_files.js` empties `OUT/vm` and `OUT/tap` first. The counters are one file per process, and
`analyse.js` sums every file it finds, so this keeps a rerun into the same folder from adding an earlier run's counters
to its own.
