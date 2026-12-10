# Testing an app like ours: good practice from the sources, against our suite (REE-466, 2026-12-10)

**Status: a read-only study. No test, no app code and no rule is changed.** It answers the eight questions of Linear
REE-466 from public sources, confronts each answer with the suite as it stands on `origin/main` `778b220d`, and ends
with recommendations ranked by gain. It is one of the two blind studies REE-466 asks for; the integrator compares them.

Labels (rule W11): **[source]** a public source, linked; **[measured]** counted by a read-only script or read in a CI
log, method in part 0; **[read]** I opened the file or the rule named; **[judgement]** my reading of the sources
applied to us, which Pierre can overrule; **[guess]** an estimate I could not measure.

## Two-minute summary (for Pierre)

**Your frame is half right, and the half that is right is not where you put it.**

- **"More test code than app code" is not the problem.** Against the app alone the suite is 1.9 lines of test per
  line of code. Against everything the tests cover (the app, the Lab, the sheet script and the tools the agents run)
  it is about 1.2 to 1. Well-tested projects sit around 1 to 1; one well-known practitioner calls anything above 2 to
  1 a smell. We are at the top of the normal range, not outside it. What is abnormal is the slope: in ten days of
  December the unit tests gained 34,000 lines and lost 2,800. Only 3 pull requests out of 192 made the suite smaller.
- **The slowness is 16 files, not 436.** On GitHub, 16 test files (4% of them) take 61% of the unit-test time. Five
  of those replay long simulated games to prove that a speed-up of late November gives "exactly what the code before
  gave". That speed-up has been live for sixteen days. Those replays alone are a third of every unit run, and the unit
  run is now slower than the whole browser matrix.
- **"The same thing redone" is true, but not as copy-paste.** Literal copies are under 2% of the lines. What is
  repeated is the scaffolding: 213 test files each rebuild by hand the little world the app code needs, because the
  app's browser files export nothing. That is why one new core function broke 71 tests the same way. The sources call
  this a brittle test: one that fails "in the face of an unrelated change".
- **Tests for cases that never happen: yes, and our own rule manufactures them.** Rule W23 says each review finding is
  fixed "with a test that fails first". 176 test titles name a Codex review or a PR. The vendor's own guide for
  coding agents warns of exactly this: fix every reviewer finding and "you end up with … tests for cases that can't
  happen".

**Where good practice would stop you from cutting.** With agents writing nearly all the code and nobody reading every
line, the tests are the only reader. The sources would keep: everything that can lose or corrupt a player's record
(sync, merge, the sheet script, migrations until they have run), the learning engine's rules, the few browser smokes
of real flows on a phone, and the cheap checks of rules that allow no exception (D1, D2, S1). They would keep the
statistical tests too, but not on every push.

**What to do, by gain** (part 4 has the detail and the risks):

1. Retire the "code before" replays, keep their short consistency checks: about a third off every unit run on GitHub.
2. Run locally only the tests of the files touched (REE-465, already started): the local wait goes from the queue to
   almost nothing.
3. On a PR, run the slow tests only when the change touches what they read, and only the docs tests on a docs-only
   PR: about half off a PR's unit job, and almost all of it for the one PR in five that is docs only.
4. One shared loader for the app's files in tests (REE-425): the "71 tests broke the same way" class disappears.
5. Change the rules that make the suite only ever grow: a review finding gets a test only if the case can happen and
   would hurt; a removed path takes its tests with it; a refactor's proof is deleted once it has served.

Most of the time gain (1 to 3) needs no rewrite of the suite.

## Pierre's words

From REE-466 (2026-12-10, Manila time), kept in their context: a diagnosis and a request for a study, not yet a
decision on any test.

- 18:54: «la suite de tests, elle est bien trop lourde … on a plus de code pour le test que pour l'app … on teste
  notamment des cas qui n'arrivent jamais, des cas limites … plein de recopies … on refait 50 000 fois la même chose
  pour tester un truc légèrement différent … 4 à 6 jours pour la refonte, c'est juste pas possible … J'ai écrit au
  début du mois de novembre, j'ai écrit 90% de l'application en 3 heures en utilisant des agents IA Claude.»
- 18:59: «tu vas lancer un agent qui va regarder c'est quoi les bonnes pratiques en termes de test d'une app comme la
  nôtre. Qu'est-ce qui est censé être là, qu'est-ce qu'on est censé réellement tester, quelle est la quantité de
  tests qui est généralement visée, est-ce qu'on s'attend à avoir plus de tests, de code de test que de code
  fonctionnel, comment les tests sont censés être construits, qu'est-ce qui doit déclencher la création d'un test,
  est-ce qu'on doit tester absolument tous les cas limites qui sont possibles et imaginables … Parce que là c'est
  juste pas possible quoi.»
- 18:48, on REE-425: «il y a plein de tests qui plantent de la même manière parce qu'en fait ils testent 50 000 fois
  la même chose et les mêmes concepts et qu'ils n'ont pas été regroupés ensemble correctement.»

## 0. How this was done

**Sources.** Public pages only, found with public terms (rule C2): Google's "Software Engineering at Google" (the
testing chapters), Martin Fowler's site, Kent C. Dodds, Kent Beck, the published research on test smells, flaky tests
and coding agents, and the vendor guide for the coding agent we use. Each claim carries its link (rule C7); the list
is at the end. Quotes were extracted by a page-reading tool; I read two of them directly in the page text (the agent
guide's note on reviewers and Tahir and MacDonell's sentence on ratios). Three Google Testing Blog posts did not load
their body; they are listed under "Not verified" and carry no claim here.

**Our side.** Read on `origin/main` `778b220d` (2026-12-10), without running the suite (rule W14: a docs change runs
the docs test only):

- counts by read-only scripts over `tests/*.test.js` (lines, `test()` calls, `require('./block.js')`, `vm` use,
  assertions made on source text, lines before the first test, test titles);
- run times from the unit-test logs of one merge train, `train/20261210-103323` (Checks run 48526257561, Smokes run
  48526257392), where `node --test` prints each test's duration; 4,194 of the 4,333 tests in the logs were matched to
  their file by title;
- red trains and PR runs since 2026-12-01 from the GitHub Actions API (GET only);
- growth from `git log --numstat` on `main`.

The other measurement of the suite (branch `claude/test-suite-weight`) was not pushed when this was written, so none
of its figures is used here. Nothing reached the real sheet (rule D1) and no player or staff name appears (rule D2).

**Limits.** One CI run gives the times; a second would move them by a few percent. The script that sorts test files
by what they test reads `require` and file names, so its classes are approximate. I did not count how many tests
check the same concept twice: that needs reading tests one by one, and the other measurement does it.

## 1. Our suite as measured

### 1.1 Size

| Part | Lines | Files | Note |
| --- | --- | --- | --- |
| Unit tests, `tests/*.test.js` | 137,679 | 436 | 4,246 `test()` calls [measured] |
| Test helpers and check scripts under `tests/` | about 6,400 | 51 | REE-466's 487 files and 144,000 lines are these two rows together [measured] |
| Browser smokes, `tests/*.smoke.js` | 33,469 | 11 | `admin.smoke.js` alone is 12,259 lines, `pages.smoke.js` 8,742 [measured] |
| App: root JS, CSS, HTML without the generated `core.js` | 74,234 | 53 | as in REE-466 |
| App: `core/` parts | 10,913 | 24 | |
| App: sheet script parts | 5,951 | 23 | |
| The Lab, `proto/` | 12,789 | 25 | not in REE-466's app total |
| Tools the agents and CI run (`tools/`, Python and JS, without studies and the frozen baseline) | 41,384 | 147 | tested by the same suite |
| One-off study scripts, `tools/studies/` | 25,564 | | some have tests in the suite |

Ratios, unit tests and smokes together (171,148 lines) [measured]:

- against the app as REE-466 counts it (91,098 lines): **1.9 to 1**;
- against the app and the Lab (103,887): 1.65 to 1;
- against everything the suite covers but the study scripts (145,271): **1.2 to 1**.

By what a unit test file reads (approximate classes): 312 files and about 103,000 lines test the app, the core and
the sheet script; 81 files and about 29,000 lines test the tools; 17 files test the docs and 26 other things (CI
files, the test helpers themselves) [measured].

### 1.2 Growth

| Date (start of day, Manila) | Unit test lines | Unit test files | Root app lines (with `core.js`) | Tests per app line |
| --- | --- | --- | --- | --- |
| 2026-11-05 | 11,817 | 40 | 37,061 | 0.3 |
| 2026-11-15 | 40,679 | 151 | 58,907 | 0.7 |
| 2026-11-25 | 92,963 | 320 | 74,827 | 1.2 |
| 2026-12-05 | 127,369 | 397 | 82,258 | 1.5 |
| 2026-12-10, the head read | 137,679 | 436 | 85,151 | 1.6 |

Between 2026-11-15 and 2026-12-10 the root app grew by 45% and the unit tests by 238% [measured].

The 192 PRs squash-merged since 2026-12-01 [measured]:

- unit tests: 34,093 lines added, 2,810 removed;
- of the 138 PRs that added code, 89 added more test lines than code lines, 46 more than twice as many, 4 none;
- 3 PRs removed more test lines than they added. The largest is #1686, which removed 30 version gates and their
  tests together: the one clear case of a path leaving with its tests;
- 37 PRs changed docs only. Each still ran the whole unit suite on GitHub.

### 1.3 Where the time goes

On the train read, the two unit shards took 673 s and 718 s of wall time; the whole browser matrix took 556 s, its
longest job (`pages rest`) 545 s. **The unit job is now the slowest thing on a train** [measured].

The 4,333 tests add up to 3,622 s of test time (the shards run about 2.7 files at once). The first row below is a
share of that total; the others are shares of the 3,418 s matched to a file [measured]:

| What | Files | Tests | Test time | Share |
| --- | --- | --- | --- | --- |
| The ten slowest tests | 9 | 10 | 1,715 s | 47% |
| Files tagged `@slow` | 16 | 161 | 2,072 s | 61% |
| Of which the five "code before" files | 5 | 25 | 1,367 s | 40% |
| Every other file | 420 | 4,033 | 1,346 s | 39% |
| Files whose tests total under one second | 273 | 2,166 | 55 s | 2% |

- 2,231 tests run in under 10 ms each and 3,134 in under 100 ms. 52 tests take 10 s or more.
- **The five "code before" files** are `levelview`, `examlooks`, `modelviews`, `stateview` and `lvlnext`
  (`tests/*.test.js`, 1,795 lines). Each keeps a frozen copy of the code as it was before a speed-up of 2026-11-24
  and 25 (#1521, #1522, #1531, #1533, #1560) and replays long simulated games to check that the new code gives the
  same answers. Their seven long replays take 1,306 s, 36% of all test time [read, measured]. The same files also
  hold short tests of the lasting rule (the app's `VIEW_CHECK` recomputes a kept value and compares; a write without
  a version bump throws), and every browser smoke runs with `VIEW_CHECK` on (`tests/facheck.js`, loaded by
  `tests/calm.js`) [read].
- In the fast tier (the 420 files that agents run locally), the 105 files that start Python take 566 s, 42% of the
  tier's test time, and the 62 files that load the sheet script take 419 s, 31% (the two groups overlap) [measured].

### 1.4 How the tests reach the code

- **172 files cut source text with `block()`** (the ratchet's own count, `tests/blockratchet.test.js`) and **213
  files run code in a `vm` context**; 230 files do one or the other, 81,659 lines, 59% of the suite [measured].
- 111 test files read `app.js`, 79 `quiz.js`, 74 `admin.js`, 64 `model.js` [measured]. Each makes its own cut and its
  own stubs: a `vm` file declares ten stub names by hand on average, and 17.7% of all unit-test lines come before the
  file's first test [measured].
- About 17 of the `vm` files hand the whole core to the page they build; the others list the core functions they
  need by name [measured, by pattern]. That list is what broke on 2026-12-10: a new core function, and 71 tests in
  about 15 files failed with the same "is not defined" (REE-425).
- **At least 337 assertions in 98 files compare source text with a pattern** [measured, a lower bound: the script
  only knows common variable names]. Two kinds, read in `tests/montcovtile.test.js`:
  `assert.match(ADMIN, /if \(cur === 'photos\/look-alikes'\) return renderMont\(ASUBJ\);/)` pins one line of
  `admin.js` as written, and `assert.doesNotMatch(ADMIN, /\brenderFishMont\b|\bFMONT_T\b/)` pins that a removed
  name never comes back.
- Literal copy-paste is small: lines of 40 characters or more that appear in three test files or more add up to
  1,815 occurrences, under 2% of the suite, and the most copied are `require` lines [measured].
- What already follows the sources: `tests/gas.js`, one fake of the Apps Script services used by 63 files;
  `tests/answer.js`, the one answerer of the smokes (rule W12); property tests of merge and sync; titles that state a
  behaviour ("opening pace: no new genus while one carded in the window is not asked yet") [read].

### 1.5 What triggers a test today

- Rule W12: "add a test with the logic". Rule W23: "Each finding: fix it with a test that fails first, or answer with
  the reason it does not apply" [read].
- 176 test titles name a Codex review or a review number; 97 files cite Codex; the suite names 145 distinct PR
  numbers [measured].
- 99 test titles in 53 files speak of a legacy, retired, removed or migrated path (a keyword search, so some are
  about records that old devices still hold, which is a live case) [measured].

### 1.6 Failures since 2026-12-01

- 245 merge trains: 20 red on a browser smoke, 5 red on a unit shard [measured]. I did not open the 25 logs, so I
  cannot say how many were real bugs and how many were timing.
- 576 Checks runs on PR heads: 469 green, 41 red, 63 cancelled by a newer push [measured].
- `main` went red twice in two days because a test read live data while pinning a seed's result (REE-457, #1862,
  #1879).

## 2. The eight questions

### Q1. What should be tested in an app like this, and what should not?

**The sources.**

- Fowler's test for "self-testing code": the tests are such that you can "be confident that, should the tests pass,
  your code is free of any substantial defects" ([Fowler, Self Testing Code][f-self]).
- Google's "Beyoncé Rule": "If you liked it, then you shoulda put a test on it": test what you do not want broken,
  including how the system handles failure ([SWE book, ch. 11][swe-11]).
- What not to test: "you don't test trivial code"; private methods "should generally be considered an implementation
  detail"; "Test for observable behaviour instead" ([Vocke, The Practical Test Pyramid][vocke]). Implementation
  details are "things which users of your code will not typically use, see, or even know about"
  ([Dodds, Testing Implementation Details][kcd-impl]). In the browser: "Only test what you control"
  ([Playwright, Best Practices][pw]).
- The yardstick is cost against benefit: "the benefit derived must be greater than the cost to make it"
  ([DHH, Testing like the TSA][dhh]); Kent Beck's much-quoted line begins "I get paid for code that works, not for
  tests" ([Stack Overflow answer][beck-so], not opened from here; see "Not verified").

**For an app like ours** [judgement]. Test, in this order of value:

1. what can lose or corrupt a player's record, and cannot be undone: the merge, the sync, the sheet script, a
   migration until it has run on the real sheet;
2. the learning engine's rules (the draw, the ratings, progress, what opens when): nobody can see by eye that they
   are wrong;
3. the data's shape (unique ids, the layout of `data.json`, the photo rules): cheap, and a bad file breaks every
   phone at once;
4. a few whole flows on a phone-sized browser: first launch, answer, sign in, offline;
5. the project rules that allow no exception (nothing reaches the real sheet, no real name, no subject named in the
   engine), as static checks.

Do not test: how the code is written (its text, its private helper names, the order of its internal calls); a case
no caller can produce; a path that has been removed; the same rule again in each file that uses it; a one-off study
script once its study is delivered.

**Our suite.** All five kinds to keep are present, and the first two are deep. So are four of the five kinds not to
test: source text (1.4), removed names and legacy paths (1.4, 1.5), rules tested once per copy (REE-421's finding,
which REE-425 is removing), and study scripts (`ree395rw5time.test.js` runs a study script's self-test for 63 s on
every run; whether that study is closed I did not check) [read, measured].

### Q2. What quantity is usual? Is more test code than app code expected?

**The sources.**

- No authority gives a target. Google's chapter gives none ([SWE book, ch. 11][swe-11]). Fowler gives two signs of
  enough: "You rarely get bugs that escape into production" and "You are rarely hesitant to change some code for
  fear it will cause production bugs". And of too much: "You are testing too much if you can remove tests while
  still having enough"; the signs are "a simple change to code causes excessively long changes to tests" and
  duplication in the tests. He does not count a slow run as over-testing by itself: slow tests can move to a later
  stage ([Fowler, Test Coverage][f-cov]).
- Ratios. Research: "The ideal ratio of test code to production code (particularly in systems implemented with
  methods similar to TDD) is said to be 1:1; however, the typical ratio in OSS is estimated to be 2:3 … or less"
  ([Tahir and MacDonell, 2015][tahir]). A practitioner's ceiling: "Code-to-test ratios above 1:2 is a smell, above
  1:3 is a stink" ([DHH][dhh]).
- The far end: SQLite reports 590 times as much test code as library code, and justifies it by being "a very widely
  deployed infrastructure library" and a database ([How SQLite Is Tested][sqlite]).
- Coverage is not the goal either: "If you make a certain level of coverage a target, people will try to attain it"
  ([Fowler][f-cov]); it "is not a substitute for thinking critically" ([SWE book, ch. 11][swe-11]); returns diminish
  well before 100% ([Dodds, Write tests][kcd-write], who says his 70% figure is made up).

**So** [judgement]: more test code than app code is ordinary in a well-tested project, up to about twice. Large
multiples belong to libraries that thousands of other programs depend on, and to code where an error is costly and
silent. A small product with one instance sits at the low end, except for its parts that write irreversible data.

**Our suite.** 1.9 to 1 against the app alone, 1.2 to 1 against all the code the suite covers (1.1): inside the
range, near DHH's "smell" line on the narrow count. The ratio is not the anomaly. The anomalies are Fowler's two
signs of too much, both present: a one-function change that forced the same edit in 15 test files (REE-425), and a
suite that only grows (1.2). At December's slope the ratio leaves the normal range within weeks [judgement].

### Q3. How should tests be built?

**The sources.**

- **Through the public door.** Call the system "in the same way its users would", against "its public API" and not
  "its implementation details" ([SWE book, ch. 12][swe-12]).
- **Unchanging tests.** A brittle test is "one that fails in the face of an unrelated change to production code that
  does not introduce any real bugs". "the ideal test is unchanging": a refactoring, a new feature and a bug fix
  should not require changing existing tests; only a change of behaviour should ([SWE book, ch. 12][swe-12]). Beck
  lists the same property: tests "should not change their result if the structure of the code changes"
  ([Test Desiderata][beck-des]). Dodds: tests of implementation details "can give you a false negative when you
  refactor your code" ([Dodds][kcd-impl]).
- **Behaviours, not methods; results, not steps.** "Rather than writing a test for each method, write a test for
  each behavior"; "usually you should care only what the result is" ([SWE book, ch. 12][swe-12]).
- **Sharing.** "a little bit of duplication is OK in tests so long as that duplication makes the test simpler and
  clearer"; shared setup can hide what a test depends on; helpers are fine when they do one thing ([SWE book, ch.
  12][swe-12]). "When in doubt use the Rule of Three" ([Vocke][vocke]). Share through functions, not through hidden
  state ([Dodds, Avoid Nesting][kcd-nest]). Shared test infrastructure "needs to be treated as its own separate
  product" and "must always have its own tests" ([SWE book, ch. 12][swe-12]).
- **Doubles.** Prefer the real thing when it is fast and deterministic; then a fake, which "behaves similarly to
  the real implementation"; "Overuse of stubbing leads to tests that are unclear and brittle"; stubbing "leaks
  implementation details of your code into your test" ([SWE book, ch. 13][swe-13]).
- **Code that cannot be imported** needs a seam, "a place where you can alter behavior in your program without
  editing in that place" (Feathers, quoted in [Fowler, Legacy Seam][f-seam]).
- **Pinning what the code does today** is a characterization test: its purpose is "to document your system's actual
  behavior", "particularly useful when we want to refactor or rewrite" ([Feathers][feathers]). It serves a change;
  the article gives it no fixed lifetime.

**Our suite.**

- The good half: the sheet script is tested through one fake (`tests/gas.js`), titles state behaviours, the core is
  imported for real by 258 files [read, measured].
- The brittle half: the browser files export nothing, so 172 files reach private functions by cutting text and 213
  rebuild the page's globals by hand (1.4). By Google's definition these tests are brittle by construction: they
  know marker comments, internal names and the list of core functions a block happens to call. The assertions inside
  them are mostly about behaviour; it is the way in that is coupled [judgement].
- Shared setup is the one place where the sources and Pierre's instinct meet the same way: the Rule of Three says
  share at the third copy, and we have 111 copies of "load part of `app.js`". The sources' caution applies to what
  the loader must not hide: each test still states its own player record and its own overrides [judgement].
- Pinned source text (337 assertions) and the frozen "code before" copies are characterization tests kept after the
  change they served [judgement].

### Q4. What should trigger a new test?

**The sources.**

- New behaviour: "No programming episode is complete without working code and the tests to keep it working"
  ([Fowler, Self Testing Code][f-self]). A new feature brings new tests and leaves the old ones alone
  ([SWE book, ch. 12][swe-12]).
- A bug: "write a test that exposes the bug, and only then to try to fix it" ([Fowler][f-self]); when a broad test
  catches it, "replicate the bug with a unit test" first ([Fowler, Test Pyramid][f-pyr]); "If the secondary build
  detects a bug, that's a sign that the commit build could do with another test" ([Fowler, Continuous
  Integration][f-ci]). The agent guide says the same for a bug report: "write a failing test that reproduces it,
  then fix it" ([Claude Code, Best practices][cc]).
- A risky refactoring: a characterization test, for the time of the change ([Feathers][feathers]).
- Not every remark of a reviewer: "A reviewer that's asked to find problems will always find *something*. If you
  fix every finding, you end up with extra abstraction layers and tests for cases that can't happen"
  ([Claude Code, Best practices][cc]). Google's own mutation tool shows reviewers only a filtered subset of its
  findings, on changed lines ([Petrović and Ivanković, 2018][mut]).

**Our suite.** W12 matches the sources. W23 goes further than they do: every Codex finding gets a failing test unless
it is argued away, and arguing is the costlier path for an agent. The result is visible in the titles (176) and in
the slope (1.2). A test per real bug is good practice; a test per finding is a growth rule [judgement].

### Q5. Should every possible edge case be tested, and how is the line drawn?

**The sources.**

- "Exhaustive testing is impossible": "Rather than attempting to test exhaustively, risk analysis, test techniques,
  and priorities should be used" ([ISTQB principles, ASTQB][istqb]).
- Diminishing returns ([Dodds][kcd-write]) and cost against benefit ([DHH][dhh]) as in Q2.
- A technique that covers a family of edges with one test: property-based testing, where a stated property is
  checked on many generated inputs ([MacIver, What is Property Based Testing?][hyp]).
- Error handling is where agent-written tests are thinnest: in 4,882 agent PRs, try/catch blocks were missed by the
  tests 86% (Java) and 81% (Python) of the time ([Dipongkor et al., 2026][dip]). So the answer is not "fewer edge
  tests everywhere".

**The line** [judgement, built on the risk principle]:

| The edge | Test it? |
| --- | --- |
| Can happen, and the damage is permanent (a record lost, the sheet written wrongly) | Yes, even when rare; a property test where the edges are many |
| Can happen, and a player is taught something wrong or blocked | Yes, once, where the rule lives |
| Can happen, cosmetic or cured by a reload | Rarely; a smoke check of fit at most |
| Cannot happen given the callers | No. State the invariant in the code (a check that throws) and test that check once |
| Happened only in a path now removed | No. The test leaves with the path |

**Our suite.** The first row is well served and cheaply: three sync property tests cover lost replies, refusals,
older clients and resets in 53 s. The fourth and fifth rows are where the excess is: tests named after one review
round's hypothetical, and tests that a retired name "never comes back" (one of them takes 13.8 s) [measured, read].

### Q6. Which pyramid, or which split, fits?

**The sources.**

- The pyramid: "many more low-level UnitTests than high level BroadStackTests running through a GUI", because the
  broad ones are "brittle, expensive to write, and time consuming to run" ([Fowler, Test Pyramid][f-pyr]). Google's
  mix: about 80% unit, 15% integration, 5% end-to-end by count, "every team's mix will be a little different"
  ([SWE book, ch. 11][swe-11]).
- The trophy: static checks at the base, then unit, a wide middle of integration tests, a few end-to-end, because
  "The more your tests resemble the way your software is used, the more confidence they can give you" and
  "Integration tests strike a great balance on the trade-offs between confidence and speed/expense"
  ([Dodds, trophy][kcd-trophy], [Dodds, Write tests][kcd-write]).
- The quarrel between the two is partly about words: "unit test" and "integration test" "have always been rather
  murky", and what matters is tests that "establish clear boundaries, run quickly & reliably, and only fail for
  useful reasons" ([Fowler, Shapes of Testing][f-shapes]).
- Larger tests exist for fidelity and cost more; "a handful of large tests is preferable to an enormous one"
  ([SWE book, ch. 14][swe-14]). Google sorts tests by size, by what they may touch (one process, one machine,
  several), not by what they are called ([SWE book, ch. 11][swe-11]).

**The split that fits us** [judgement]: four layers, sorted by what a test touches and how long it runs.

1. **Static checks**, seconds: format, syntax, versions, data layout, the rule checks. Ours: the `checks` job, 37 s.
2. **Small tests of pure logic through exports**, milliseconds each, by the thousand: `core.js`, the `*-pure.js`
   files, the tools' pure functions. Ours: 2,231 tests under 10 ms.
3. **Medium tests**, up to a few seconds: a whole app file loaded in a fake page by one loader; the sheet script in
   the fake Apps Script; a tool run on a fixture; a short simulation on frozen data.
4. **A few browser smokes** of flows at phone width, on the train only, as today.

Long simulations and statistical recoveries are a fifth kind, "large" in Google's sense whatever their file name:
they belong on the train or on a schedule, not in the layer agents run at each push.

**Our suite.** By count it is a pyramid (4,246 unit tests, 11 smoke scripts). By time it is not: the "unit" layer
costs 3,622 s of test time and holds 16 files that are large tests; and the smokes are few scripts but 33,469 lines.
The red trains agree with Fowler on where brittleness lives: 20 on smokes against 5 on units (1.6). That argues for
keeping the smokes few and for pushing checks down, not for dropping them: an RA found the tour and the first card
on screen together, and no lower test could have (rule W17's "why") [read].

### Q7. What runs locally, and what on CI?

**The sources.**

- Before submit, "only fast, reliable ones"; larger and less stable tests after. Google picks the tests to run from
  "the downstream dependency graph for every change" ([SWE book, ch. 23][swe-23]).
- "the XP guideline of a ten minute build is perfectly within reason"; a first stage of fast tests on every commit,
  a second stage of slower ones that "may not run after every commit" ([Fowler, Continuous Integration][f-ci]).
- Test impact analysis: map source files to the tests that exercise them and run those; slower tests run later in
  the pipeline ([Hammant, The Rise of Test Impact Analysis][hammant]).
- In the browser: run on each commit and pull request on CI, in parallel shards ([Playwright][pw]).

**Our suite.** Rule W14 already says it: "Locally, run what your change can break, once", a fast tier of one to two
minutes, the full tier on CI [read]. The rule was written when the full unit run took that long. Its fast tier still
lists the whole `node tests/run.js`, which now takes about eleven minutes on the shared machine and waits behind the
one slot (REE-464, REE-465). On GitHub, a unit shard (673 to 718 s on the train read) is past the ten-minute guide, and
the unit job runs whole for a docs-only PR.

**The split** [judgement]:

| Where | What runs | Target |
| --- | --- | --- |
| Locally, before a push | Format, syntax and version checks; the test files that cover the files changed (REE-465); the one smoke part touched | W14's own one to two minutes, no slot |
| GitHub, on each PR push | Static checks; every small and medium test; a slow test only when the PR touches what it reads; for a docs-only PR, the docs tests | Under half of today's unit job |
| The merge train | Everything: the slow tests and the browser matrix | As today |
| On a schedule, on `main` | Long simulations kept for reference, a mutation sample | Off every cycle |

### Q8. Which practices fit AI agents that write both the code and the tests?

**The sources.**

- An agent needs a check it can run: "If it has nothing to run that tells it whether the work actually *is* done,
  'looks done' is all it has to go on. In practice that makes you the test suite" ([Claude Code, Best
  practices][cc]). This is the case for keeping a real suite when nobody reads every line.
- Agents write and change tests more than people do: 23% of agent commits add or change test files against 13% of
  the others, and agents add mocks to tests more often (36% against 26%), in 1.2 million commits of 2025
  ([Hora and Robbes, 2026][hora]).
- Their tests often add little: in 4,882 agent PRs, the agent's tests raised coverage of the changed lines in a
  minority of cases (35.9% in Java, 22.5% in Python) ([Dipongkor et al., 2026][dip]). Generated tests carry known
  smells, "Assertion Roulette and Magic Number Test" first ([Ouédraogo et al., 2024][oue]).
- Industry answers with a filter, not with volume. Meta's generator keeps only the tests that pass filters assuring
  a measurable improvement; in its evaluation 75% of its test cases built, 57% passed reliably and 25% increased
  coverage ([Alshahwan et al., 2024][meta]). Google shows mutation results on changed code in review
  ([Petrović and Ivanković, 2018][mut]).
- A practitioner's account of the failure mode: an agent "reads the implementation, infers what the implementation
  currently does, and writes assertions that confirm" it, "a mirror", because a green run is the target it can see
  ([Tian Pan, 2026][pan]). One blog, not a study.
- I found no study that measures over-testing by volume in agent-built projects. The published worry is weak tests,
  not too many. Our case, where rules oblige a test at each step, is not in the literature I found.

**Why agents over-test here** [judgement]:

1. Writing a test costs an agent almost nothing. Its cost comes later and lands on others: run time at every push of
   every agent, and edits at every refactoring. Beck's list has "tests should be cheap to write relative to the cost
   of the code being tested" ([Test Desiderata][beck-des]); with agents that brake is gone, so a rule has to
   replace it.
2. A test is the agent's proof of done and its answer to each review finding. W12 and W23 reward adding; no rule
   rewards removing.
3. An agent cannot import browser code that exports nothing, so it copies the nearest test's scaffolding: 213
   hand-built contexts.
4. An agent reads the source first, so asserting on source text is the shortest path: the mirror test.

**Practices that fit** [judgement, each tied to a source above]:

- Ratchets, which agents obey well: the `block()` ratchet exists; add one for assertions on source text.
- One way in (a loader, exports), so the cheapest test to write is also a sturdy one.
- Triage of review findings before any test is written (Q4).
- A stated reason for each test removed and each test file added, in the PR description: the agent guide warns that
  a green run alone "tells you very little", and the same holds in reverse for a deleted test.
- A value check on a sample: break the code under 50 random tests and count how many fail, before any bulk cut and
  once a quarter after (the mutation idea, by hand).
- A line for the reviewer: AGENTS.md "Review guidelines" can ask Codex to flag a test that pins source text, repeats
  an existing test's concept or covers a case no caller can produce.

## 3. The frame, tested

| Pierre's statement | Verdict | Evidence |
| --- | --- | --- |
| «la suite de tests, elle est bien trop lourde» | **Right on time and on change cost, not on size as such** | 673 to 718 s per unit shard, slower than the browser matrix; 71 tests broken by one function (1.3, 1.4) |
| «on a plus de code pour le test que pour l'app» | **True, and within what good practice expects** | 1.9 to 1 on the app alone, 1.2 to 1 on what is covered; sources put the normal range around 1 to 1 and the smell at 2 to 1 (Q2) |
| «des cas qui n'arrivent jamais, des cas limites» | **Partly right** | W23 and 176 review-born titles (Q4); but the edge tests on sync and merge are the suite's best value (Q5) |
| «plein de recopies» | **Wrong as copy-paste, right as repeated scaffolding** | Under 2% literal copies; 213 hand-built contexts, 17.7% of lines before the first test (1.4) |
| «on refait 50 000 fois la même chose» | **Plausible, not measured here** | REE-421 found rules implemented in several places with parity tests; I did not count concepts tested twice (part 0) |
| «4 à 6 jours pour la refonte, c'est juste pas possible» | **A full rewrite is not what the sources ask for** | Most of the time gain is three small changes (R1 to R3); the structural part can ride with the seams already planned (REE-352, REE-425) |

**What good practice would keep, though it looks heavy** [judgement]:

- **The sheet script's tests through `tests/gas.js`** (62 files, 419 s). One real sheet, real people's records, no
  undo: the Beyoncé Rule's plainest case. Make them faster, do not thin them.
- **The property tests of sync and merge.** A few tests, slow for unit tests, covering the edge cases that do
  happen on phones with bad signal.
- **The statistical tests of the Analyses** (seven `analysis-*` files, about 208 s). They prove that the methods
  recover an effect planted in made-up data; a wrong method would mislead decisions on learning. They belong on the
  train and when `analysis.js` changes, not on every push.
- **The browser smokes.** They are the only tests that resemble a phone in an RA's hand. Their weight is a reason
  to classify their 20 red trains, not to cut them.
- **The rule checks** (`docs.test.js`, `slot.test.js`, the engine's no-subject rule, isolation from the real
  sheet). They are static checks written as tests: cheap, and they replace Pierre's attention.
- **Migration and id-scheme tests, until the migration has run** on the real sheet (REE-256). Then they leave with
  the old spellings, as #1686 did for the gates.
- **Regression tests of bugs players met.** Fowler's rule; they are few compared with the review-born ones.

## 4. Recommendations, ranked by gain

Gains in time are computed from the train read in 1.3 (3,622 s of test time, about 2.7 files at once) and are to be
confirmed by one run after each change. I give no agent-time estimate: sizes are "one small PR" or "a PR per area".
"Needs Pierre" marks a change of rule or a test removed for good.

| # | Change | Expected gain | Risk | Whose call |
| --- | --- | --- | --- | --- |
| R1 | **Retire the seven "code before" replays** in `levelview`, `examlooks`, `modelviews`, `stateview`, `lvlnext`; keep each file's short `VIEW_CHECK` and version tests, and one short replay per subject with `VIEW_CHECK` on | 1,306 s of 3,622 s of test time on every GitHub unit run (36%); a shard from about 695 s to about 460 s [guess from the measured parallelism]; about 900 lines [guess]; 821 Checks runs were started in ten days (576 on PR heads, 245 on trains) | A kept value going stale in a state the short replay and the smokes do not reach. Softer option: move the replays to a weekly run on `main` | Needs Pierre (tests removed for good), once, through R5 |
| R2 | **Locally, only the tests of the files touched** (REE-465, started) | The local check leaves the slot queue: from about eleven minutes plus the wait to W14's one to two minutes [REE-464's figures] | A test that covers a file by cutting its text must be seen by the selector; REE-465 says so | Decided (W14, Pierre 2026-12-10 18:58) |
| R3 | **On a PR, a slow test runs only when the PR touches what it reads; a docs-only PR runs the docs tests only.** The train still runs everything | With R1, a PR's unit shard at about 320 s [guess]; for the 37 docs-only PRs of 192, the unit job near zero | A slow-test failure shows first on the train, as smoke failures already do (W12). Train reuse (W26) must not count a skipped test as run | Integrator's call (CI scope, as `tools/smoke_scope.py` did for the browser matrix, REE-121) |
| R4 | **One shared loader for the app's files in tests** (REE-425): whole files, the real core handed over entire, a fake page and store, overrides stated by each test; itself tested; a ratchet so no new hand-built context appears | The "one core function, 71 tests" class ends; part of the 14,913 lines that precede the first test in `vm` files goes, perhaps half [guess]; test selection (R2) becomes exact | A loader that hides what a test depends on: keep each test's record and overrides in the test (SWE book, ch. 12) | Integrator's call, behaviour-preserving; already asked by Pierre on REE-425 |
| R5 | **Rules that let the suite shrink.** (a) A review finding gets a test only if the case can happen and would cost a record, wrong teaching or a blocked player; otherwise an invariant in the code or a reasoned reply. (b) A removed path takes its tests in the same PR. (c) A refactoring's proof (a frozen copy, a "never comes back" check) is deleted when the next PR on that code merges. (d) The PR says which tests it removed and why | Stops the slope: 34,093 lines added against 2,810 removed in ten days; 176 review-born titles so far | Under-testing a real finding. The triage is written in the PR, so the reviewer and Pierre can see each "cannot happen" | Needs Pierre: it rewords W23 and adds to W12 |
| R6 | **A ratchet on assertions that pin source text** (337 in 98 files), like the `block()` ratchet. Those that state a rule move to one check per rule; those that pin one line as written, or a retired name, are deleted with R5 (c) | Fewer failures on harmless edits; each conversion frees a seam for REE-352 | Losing a guard that was the only one. Convert rule by rule, not in bulk | Integrator's call for the ratchet; R5 covers the deletions |
| R7 | **Frozen data for every seed-pinned simulation** (REE-457) | The "main red after a photo refill" class ends: twice in two days | None beyond the fixture's size | Decided (REE-457) |
| R8 | **Fewer process starts in the fast tier**: the 105 files that start Python take 566 s. One start per file where a test only reads output; rule-only tools called through `tools/core_cli.js` or ported (REE-425 (b)) | Up to 42% of the fast tier's test time, less in practice [guess] | Tests sharing one process must not share state | Integrator's call |
| R9 | **Classify the 20 smoke-red trains** since 2026-12-01: a real bug, or timing. Timing ones are fixed at their cause or moved to a quarantine with a deadline (Fowler) | Each red train merges nothing and is rebuilt (W26): up to 20 rebuilds in ten days | None: a read-only study first | Integrator's call |
| R10 | **A value sample**: break the code under 50 random tests, count the tests that fail; repeat by layer | Tells which kinds of tests can be cut without loss, before any bulk cut | None: read-only, on a branch | Integrator's call |
| R11 | **A line in AGENTS.md "Review guidelines"**: flag a test that pins source text, repeats an existing test's concept, or covers a case no caller can produce | The reviewer pulls in the same direction as R5 | Noise in reviews; drop it if it adds rounds | Needs Pierre (AGENTS.md) |
| R12 | **A time budget that shows itself**: the unit run prints its ten slowest files, and a file whose tests pass a set time without the `@slow` tag fails | The next slow test is seen the day it lands, not at eleven minutes | A threshold to tune | Integrator's call |

**Order** [judgement]: R1, R2 and R3 first: they need no rewrite and remove most of the wait. R5 next, because
without it the suite regrows whatever is cut. R4 and R6 ride with the seams of REE-352 and REE-425, area by area.
R10 before any cut wider than R1.

**What I do not recommend** [judgement]: a target ratio of test to code, or a cap on test lines per PR. The sources
are plain that a numeric target gets gamed ([Fowler, Test Coverage][f-cov]), and an agent would game it faster than
a person. Show the numbers (R12, R5 (d)); do not gate on them.

## 5. What I did not check

- Whether the 25 red trains and the 41 red PR runs were real bugs or timing (R9).
- How many tests check one concept twice, and which (the other measurement, REE-425).
- Whether each one-shot migration named in a test title has already run on the real sheet; I did not read the sheet
  (rule D1) and the repository does not say.
- The time each change would take an agent: I give sizes, not durations.
- The second blind study of REE-466, by design.

## Sources

Read on 2026-12-10.

- Google, *Software Engineering at Google* (Winters, Manshreck, Wright, 2020), free online: [ch. 11, Testing
  Overview][swe-11]; [ch. 12, Unit Testing][swe-12]; [ch. 13, Test Doubles][swe-13]; [ch. 14, Larger
  Testing][swe-14]; [ch. 23, Continuous Integration][swe-23].
- Martin Fowler: [Test Pyramid][f-pyr] (2012); [Self Testing Code][f-self] (2014); [Test Coverage][f-cov] (2012);
  [Continuous Integration][f-ci] (revised 2024); [On the Diverse And Fantastical Shapes of Testing][f-shapes]
  (2021); [Legacy Seam][f-seam] (2024). On his site: Ham Vocke, [The Practical Test Pyramid][vocke] (2018); Paul
  Hammant, [The Rise of Test Impact Analysis][hammant] (2017).
- Kent C. Dodds: [Write tests. Not too many. Mostly integration.][kcd-write] (2019); [Testing Implementation
  Details][kcd-impl] (2020); [The Testing Trophy and Testing Classifications][kcd-trophy] (2021); [Avoid Nesting
  when you're Testing][kcd-nest] (2019).
- Kent Beck, [Test Desiderata][beck-des]. David Heinemeier Hansson, [Testing like the TSA][dhh] (2012). Michael
  Feathers, [Characterization Testing][feathers] (2016).
- Ratios and limits: A. Tahir and S. G. MacDonell, [Combining Dynamic Analysis and Visualization to Explore the
  Distribution of Unit Test Suites][tahir] (WETSoM 2015); [How SQLite Is Tested][sqlite]; the ISTQB testing
  principles as published by [ASTQB][istqb]; D. R. MacIver, [What is Property Based Testing?][hyp] (2016).
- Browser tests: [Playwright, Best Practices][pw].
- Agents and generated tests: [Claude Code, Best practices][cc]; A. Hora and R. Robbes, [Are Coding Agents
  Generating Over-Mocked Tests? An Empirical Study][hora] (MSR 2026); A. K. Dipongkor, T. Baral, W. Lam and
  K. Moran, [Test Coverage Analysis of Agentic Pull Requests][dip] (2026); W. C. Ouédraogo et al., [On the Diffusion
  of Test Smells in LLM-Generated Unit Tests][oue] (2024); N. Alshahwan et al., [Automated Unit Test Improvement
  using Large Language Models at Meta][meta] (FSE 2024); G. Petrović and M. Ivanković, [State of Mutation Testing at
  Google][mut] (ICSE-SEIP 2018); Tian Pan, [The Test the Agent Wrote That Tests Nothing][pan] (2026, a blog).

**Not verified, so used for no claim.** Three Google Testing Blog posts whose body did not load: [Change-Detector
Tests Considered Harmful][g-cd] (2015), [Just Say No to More End-to-End Tests][g-e2e] (2015) and [Flaky Tests at
Google and How We Mitigate Them][g-flaky] (2016). Kent Beck's [Stack Overflow answer][beck-so] (2008): the site
refuses automated readers; its first sentence is confirmed by pages that quote it, the rest is not, so only that
sentence is used. Q. Luo et al., "An Empirical Analysis of Flaky Tests" (FSE 2014): I saw its listing only.

[swe-11]: https://abseil.io/resources/swe-book/html/ch11.html
[swe-12]: https://abseil.io/resources/swe-book/html/ch12.html
[swe-13]: https://abseil.io/resources/swe-book/html/ch13.html
[swe-14]: https://abseil.io/resources/swe-book/html/ch14.html
[swe-23]: https://abseil.io/resources/swe-book/html/ch23.html
[f-pyr]: https://martinfowler.com/bliki/TestPyramid.html
[f-self]: https://martinfowler.com/bliki/SelfTestingCode.html
[f-cov]: https://martinfowler.com/bliki/TestCoverage.html
[f-ci]: https://martinfowler.com/articles/continuousIntegration.html
[f-shapes]: https://martinfowler.com/articles/2021-test-shapes.html
[f-seam]: https://martinfowler.com/bliki/LegacySeam.html
[vocke]: https://martinfowler.com/articles/practical-test-pyramid.html
[hammant]: https://martinfowler.com/articles/rise-test-impact-analysis.html
[kcd-write]: https://kentcdodds.com/blog/write-tests
[kcd-impl]: https://kentcdodds.com/blog/testing-implementation-details
[kcd-trophy]: https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications
[kcd-nest]: https://kentcdodds.com/blog/avoid-nesting-when-youre-testing
[beck-des]: https://testdesiderata.com/
[beck-so]: https://stackoverflow.com/questions/153234/how-deep-are-your-unit-tests/153565
[dhh]: https://signalvnoise.com/posts/3159-testing-like-the-tsa
[feathers]: https://michaelfeathers.silvrback.com/characterization-testing
[tahir]: https://arxiv.org/abs/2103.07010
[sqlite]: https://www.sqlite.org/testing.html
[istqb]: https://astqb.org/istqb-foundation-level-seven-testing-principles/
[hyp]: https://hypothesis.works/articles/what-is-property-based-testing/
[pw]: https://playwright.dev/docs/best-practices
[cc]: https://code.claude.com/docs/en/best-practices
[hora]: https://arxiv.org/abs/2602.00409
[dip]: https://arxiv.org/abs/2607.18057
[oue]: https://arxiv.org/abs/2410.10628
[meta]: https://arxiv.org/abs/2402.09171
[mut]: https://research.google/pubs/state-of-mutation-testing-at-google/
[pan]: https://tianpan.co/blog/2026-05-17-test-agent-wrote-that-tests-nothing
[g-cd]: https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html
[g-e2e]: https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html
[g-flaky]: https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html
