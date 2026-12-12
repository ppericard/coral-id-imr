# Why our PRs wait to merge: the night of 2026-12-11 measured, and what to change (REE-121, 2026-12-12)

**Status: a read-only study. No queue script, workflow, rule or setting is changed by it.** It answers Pierre's words of
2026-12-12 06:18 Manila: «cette histoire de file de fusion qui est le goulot, c'est quand même un problème … le
bottleneck, c'est le fait qu'on n'arrive pas à fusionner nos pull requests. Donc il va falloir trouver une solution, il
va falloir comprendre comment est-ce que c'est quoi qui bloque à chaque fois et comment est-ce qu'on peut améliorer ça …
cette nuit, tu as eu 8 heures et en fait, il y a très peu de pull requests qui ont été fusionnés au final … il y a un
problème dans … notre cycle de développement … il va falloir trouver des solutions soit créatives, ou … aller explorer
les différents types de modes de travail … quitte à … choisir éventuellement un autre framework de travail, une autre
manière de développer qui soit plus compatible avec ce qu'on fait, parce que là c'est bloquant.»

It builds on the earlier work of REE-121 and does not redo it: the latency study and pilots of 2026-11-22 to 11-27, and
yesterday's study of the queue, [2026-12-11-local-merge-loop.md](2026-12-11-local-merge-loop.md) (REE-470), whose
options A, E, D and B Pierre decided on 2026-12-11 06:26: «A et E tout de suite, D ensuite et B comme chantier à part».
A and E are merged (#1901). This note measures one night under them and says what the night adds.

Labels (rule W11): **[measured]** counted by a read-only script (part 0); **[read]** I opened the file, the log line or
the rule named; **[source]** a public page, linked; **[judgement]** my reading, which Pierre can overrule; **[guess]**
an estimate I could not measure. Times are Manila times. This is a design study: the integrator will propose an
independent Astra pass to Pierre (docs/INTEGRATOR.md, rule W8).

## Two-minute summary (for Pierre)

**The night.** From 18:00 to 06:00, 16 PRs merged, the first at 19:51 and the last at 05:56. 18 were still open at
06:00. A PR whose tests were green and whose Codex review was clean still waited a median of 95 minutes before it <!-- effort-ok: measured wait, not effort -->
merged, and up to 7 hours (#1915). With today's gates the least possible is about 20 minutes: one security review and <!-- effort-ok: measured wait, not effort -->
one train [measured; the floor, judgement].

**Three things took the night** [measured].

1. **Main was red for five hours, from 14:43 to 19:51.** <!-- effort-ok: measured, not effort --> One line written by an admin Publish broke a test. Nothing
   can merge on a red main. Then every open PR needed main merged into it to turn green again. That was done by hand,
   one PR after another, the last one at 05:13. The 13 PRs concerned waited 48 PR-hours for it. <!-- effort-ok: measured wait, not effort -->
2. **The queue lets one PR through at a time, and each PR does its last waits there, in front of all the others.**
   The line worked 616 minutes. 222 were trains that merged. 247 were waits for Codex's security review: 135 of them <!-- effort-ok: measured wait, not effort -->
   on two reviews that had failed on Codex's side, which the queue kept waiting for. 100 were waits after writing a <!-- effort-ok: measured wait, not effort -->
   sheet version number. 19 of the line's 35 turns merged nothing.
3. **PRs collide on a few files that every PR edits.** They are the list of studies, the list of decisions, a list of
   doc sizes inside a test, and the sheet's version number. 7 of the night's 14 merge conflicts were only in those
   lists. Since 13:00 on 12-11 the version number was written 13 times, for 5 numbers that merged.

**What is not the problem** [measured]. Codex's code review answers in 2.5 minutes (median). A train takes 9 to 19 <!-- effort-ok: measured run time, not effort -->
minutes. GitHub's machines were not short.

**One hole, to look at today.** #1933 merged at 05:56 with two Codex findings (both marked P1) that nobody had read.
They arrived 30 seconds after the queue looked. One says a Publish could lose hand-made curation choices when a unit
is stored under both spellings of its id (part 5).

**What I recommend** (part 4).

- **Today, tooling only, no rule changes:** the queue asks for the security review when a PR enters it, never at its
  turn; a failed review is asked again once and the PR steps aside at once; every gate is read before a version number
  is written; one waiting order for all PRs; the queue stops, loudly, when main is red, but for the train of the PR
  that repairs it, and catches every PR up in one go when it is green again; the lists that every PR edits stop being
  shared files.
- **My recommendation, if you say yes to Question 3: B now, not later.** B is the queue that keeps no waiting process.
  On 12-11 you decided «D ensuite et B comme chantier à part», and that order stands until you answer. Last night is
  B's case: with it the line holds trains only.
- **Three questions for you**, each with my recommendation and a fallback: the sheet's version number written by the
  train itself; both Codex reviews asked at each push; B before the next engine step.

No safety gate is dropped by the "today" list. The two rule questions each name what they change.

## 0. Method

- **The queue's log** (`$QUEUE_DIR/nightq.log` on the integrator's machine, read-only; a copy taken at 06:28), from its
  line of 18:37 on 2026-12-11 to 06:00 on 12-12, and `nightq.debug` for the security review's state every 30 seconds.
  Lines have a time and no date. A turn is one PR at the head of the line, from the end of the turn before it.
- **GitHub's REST API** (GET only): the 34 PRs updated since 16:00 on 12-11, each with its timeline, comments, reviews,
  review comments, commits, the check runs of every commit, and its file list; the 467 Actions runs since then.
- **A replay of the catch-up merges**: for each merge of `main` pushed to a PR in the window, `git merge-tree
  --write-tree` of its two parents says whether git alone merges them, and names the files in conflict.
- **"Ready"** means: every check green on the head, Codex's clean code-review receipt on that head, and every Codex
  finding made so far answered on its thread. The security review is not in it: GitHub keeps only its latest state.
- **The scripts** are scratch files, not committed (this PR is docs only). Each table says what it counts.
- **Sources**: the public pages linked at the end, read on 2026-12-12 with public query terms only (rules C2, C7).

## 1. The night in numbers

### 1.1 What happened [measured]

| When | What |
| --- | --- |
| 12-11 14:43 | An admin Publish puts on `main` a flag whose unit is in the new id spelling. Two unit shards go red on `main` and on every PR tested from then on. |
| 14:43 to 17:13 | The queue goes on: 5 trains run on the red `main` and stop red (#1908 twice, #1916, #1912 twice), 6 PRs are skipped "red on head". |
| 15:50 | The fix, #1921, opens. Codex finds that it repairs one line of `curation.json` (rule A1). Pierre gives a one-off exception at 18:08. Codex is asked again at 19:37. |
| 19:51 | #1921 merges. `main` is green after 5 h 08. <!-- effort-ok: measured, not effort --> |
| 19:52 to 05:13 | 13 PRs red by `main` get `main` merged into them, one by one (#1909 first, #1940 last). |
| 20:08 to 06:00 | The line always has a PR waiting. 34 more turns, 15 more merges. |
| 12-12 06:00 | 18 PRs open: 7 in or just out of the queue, 3 waiting for Pierre, 8 with findings or red checks and no agent on them, or built on another open PR. |

### 1.2 The line, by what it did [measured]

One PR at a time holds the line (`seqver.sh`'s lock, then `nightq.sh`, then `tools/train.py`). From 19:40 to 05:56 the
line worked 616 minutes. <!-- effort-ok: measured, not effort -->

| What the line was doing | Minutes | Share | Turns |
| --- | --- | --- | --- |
| A train that merged | 222 | 36% | 16 | <!-- effort-ok: measured run time, not effort -->
| Waiting for a security review that had failed on Codex's side (#1915 three times, #1861 once) | 135 | 22% | 4 |
| Waiting for the security review it had just asked for, at the PR's turn | 112 | 18% | 27 asks | <!-- effort-ok: measured wait, not effort -->
| The VERSION step: assign, then the new head's checks and Codex | 100 | 16% | 7 | <!-- effort-ok: measured wait, not effort -->
| A train that stopped red (`smoke (pages main)` on #1924 and on #1931, each a real failure of that PR) | 27 | 4% | 2 |
| Gaps between turns | 20 | 3% | — | <!-- effort-ok: measured wait, not effort -->

| How a turn ended | Turns |
| --- | --- |
| Merged | 16 |
| Skipped: security review not completed | 4 |
| Skipped: version step "needs a hand" (a conflict: `docs/reviews/README.md` twice, `tests/docs.test.js`, `app.css`) | 4 |
| Skipped: open threads | 3 |
| Skipped: red on its head | 3 |
| Skipped: the dry run refused (the "Players see" wording of #1911; a conflict with `main` on #1924) | 2 |
| The train stopped red | 2 |
| Cut: no result line (#1938, 7 minutes after its version was assigned; the log does not say why) | 1 |

- **19 of 35 turns merged nothing.** They held the line 254 minutes, 41% of its time. <!-- effort-ok: measured wait, not effort -->
- **A train alone takes a median of 13.5 minutes** in a turn (9 to 19). <!-- effort-ok: measured run time, not effort --> Its length is the unit tests': on the 13
  trains that ran them, Checks took 11 to 18 minutes and the browser matrix 9 to 10. <!-- effort-ok: measured run time, not effort --> The 5 trains that reused their
  PR's own checks (rule W26) took 9 to 10. <!-- effort-ok: measured run time, not effort --> All 18 trains held one PR.
- **The line gave 1.6 merges an hour.** <!-- effort-ok: a rate, not effort --> Trains alone would give 4.3.

### 1.3 Each PR the queue took [measured]

"First ready" is as defined in part 0. Findings are Codex's, over the PR's whole life.

| PR | First ready | Merged | Its stops, in order |
| --- | --- | --- | --- |
| #1921 fix `main` | 19:39 | 19:51 | One finding on rule A1, answered after Pierre's exception; Codex asked again 89 minutes later. |
| #1909 (sheet) | 12-11 13:22 | 20:28 | v293, then the dry run refused its "Players see" wording; a red train of its own; red by `main`; v293 again. 4 finding rounds. |
| #1929 | 20:08 | 20:45 | Red by `main` until its catch-up. 13 pushes in 35 minutes, each one reviewed. |
| #1908 | 12-11 13:36 | 21:53 | Two trains on the red `main`; a catch-up that git merged alone on a green head. |
| #1913 (sheet) | 12-11 13:23 | 23:17 | v293, then a red train of its own; a catch-up for the decisions index and the version history; v294. |
| #1916 | 12-11 14:58 | 23:43 | A train on the red `main`; a catch-up that git merged alone on a green head; 66 minutes in line. |
| #1934 | 22:49 | 01:20 | None. 129 minutes in line. |
| #1930 | 23:00 | 01:41 | Skipped red on its own test; 144 minutes in line. |
| #1919 (docs) | 23:55 | 02:11 | Red by `main`; 3 h 53 before its catch-up; 113 minutes in line. |
| #1926 | 00:29 | 03:00 | Red by `main`; 4 h 21 before its catch-up; 120 minutes in line; 16 for the security review. |
| #1915 | 12-11 14:43 | 03:26 | Waited for Pierre until 18:24; red by `main`; the security review failed, and the queue waited for it three times (102 minutes of line). |
| #1931 | 20:22 | 03:48 | 2 finding rounds; skipped for an open thread; a red train of its own; 3 turns. |
| #1932 (sheet) | 21:24 | 04:13 | v294, then skipped: a finding from the review the queue's own request started; #1913 took v294; 285 minutes in line while 8 later PRs went first; v295. |
| #1928 (docs) | 20:52 | 05:06 | 6 finding rounds (11 findings on a plan); skipped for findings from the queue's own request; its wave never got a turn; a conflict in `docs/reviews/README.md`. |
| #1925 (sheet) | 05:01 | 05:36 | Red by `main`; 8 h 57 before its catch-up (a conflict in `docs/reviews/README.md`); v296. |
| #1933 | 00:17 | 05:56 | Its wave never got a turn (22:08, then 00:17); queued again at 05:06; merged with two findings unread (part 5). |
| #1861 (docs) | 03:36 | open | Red by `main`; 7 h 28 before its catch-up; the security review failed on Codex's side, 33 minutes of line. |
| #1911 (sheet) | 21:02 | open | Waited for Pierre until 22:29; v295, then the dry run refused its "Players see" wording; a finding from the queue's own request; a conflict in `docs/reviews/README.md`. |
| #1912 | 12-11 13:38 | open | Two trains on the red `main`; 163 minutes in line; a conflict in `tests/docs.test.js` (the doc sizes list) and one study file; caught up at 01:53, Codex not asked since. |
| #1924 | 22:42 | open | Red by `main`; a red train of its own; a conflict with `main`; a conflict in `app.css` after #1931 merged. 8 catch-ups in its life. |
| #1927 | — | open | A finding and a red test until 05:57; queued then. |
| #1938 (sheet) | 23:04 | open | 158 minutes in line; v295; Codex answered the review request with a set-up message; its waiter ended with no result. #1935, #1936 and #1941 are built on it. |
| #1940 (sheet) | 23:15 | 06:26 | Ready and not queued for 5 h 57; v297. Merged after the window. |

- **From ready to merged**, for the 16 merged PRs, counted from the head that went to the line: median 95 minutes, <!-- effort-ok: measured wait, not effort -->
  longest 428 (#1915), 35 hours in all. <!-- effort-ok: measured wait, not effort --> Counted from the first time each PR was ready: median 6.2 hours. <!-- effort-ok: measured wait, not effort --> Five
  were first ready in the afternoon, before `main` went red.
- **Opened to merged**: median 9 h 45. <!-- effort-ok: measured wait, not effort --> The week of 12-04 to 12-10 had 4.3 hours (#1898).

### 1.4 Where the PR-hours went [measured]

Each of the 34 PRs is in one state per minute, from the later of 18:00 and its opening to the earlier of 06:00 and its
merge: 277 PR-hours. <!-- effort-ok: measured wait, not effort --> The first state that applies counts.

| State | PR-hours | PRs |
| --- | --- | --- |
| **The queue and the line** | **93** | | <!-- effort-ok: measured wait, not effort -->
| Queued, waiting for its turn | 53.7 | 23 | <!-- effort-ok: measured wait, not effort -->
| Ready, not queued yet (it waits for a hand, or for a PR it is built on) | 21.9 | 15 | <!-- effort-ok: measured wait, not effort -->
| At the head of the line (1.2) | 10.5 | 23 | <!-- effort-ok: measured wait, not effort -->
| Out of the queue after a skip, or its waiter gone | 7.0 | 6 | <!-- effort-ok: measured wait, not effort -->
| **A red `main`** | **74** | | <!-- effort-ok: measured wait, not effort -->
| `main` green again, waiting for a catch-up merge | 48.0 | 13 | <!-- effort-ok: measured wait, not effort -->
| `main` red: nothing can merge | 26.2 | 19 | <!-- effort-ok: measured wait, not effort -->
| **Review rounds and agents** | **79** | | <!-- effort-ok: measured wait, not effort -->
| A Codex finding not answered yet | 33.4 | 8 | <!-- effort-ok: measured wait, not effort -->
| Red on its own head | 21.4 | 6 | <!-- effort-ok: measured wait, not effort -->
| Checks running on a new head (work push 8.8, catch-up merge 5.7) | 14.5 | 27 | <!-- effort-ok: measured run time, not effort -->
| No Codex receipt on the head: not asked, asked late, or the request got no review | 9.6 | 7 | <!-- effort-ok: measured wait, not effort -->
| **Waiting for Pierre** (`needs-pierre`) | **30.5** | 5 | <!-- effort-ok: measured wait, not effort -->

- **Six PR-hours in ten went to the queue or to the red `main`**, not to building or reviewing. <!-- effort-ok: measured wait, not effort -->
- The 55 PR-hours with an unanswered finding or a red head are PRs whose agent had handed back. <!-- effort-ok: measured wait, not effort --> They wait to be
  resumed (about 3 agents at work, rule W22), while the integrator tends the queue [judgement].

### 1.5 Pushes, reviews and catch-ups [measured]

- **116 heads were pushed** in the window: 78 work pushes, 32 merges of `main`, 6 version assigns. Each ran the PR's
  checks: a median of 13 minutes when they ran to the end. <!-- effort-ok: measured run time, not effort -->
- **Codex was asked for a code review 118 times.** It answered 96 of the 116 heads, in a median of 2.5 minutes <!-- effort-ok: measured wait, not effort -->
  (9 in 10 within 4.4). <!-- effort-ok: measured wait, not effort --> 25 of its answers carried findings, 40 in all.
- **The queue asked for the security review 27 times**, always at the PR's turn. Codex reviews security by itself only
  when a PR opens or a draft is marked ready, so the queue turns the PR to draft and back [read: `nightq.sh`]. **That
  also starts a second code review of the same head** [read: Codex's summary on #1933 and #1861, "Review trigger:
  Draft marked ready" on both lines]. On 5 of the 27 requests, that second review found 7 new things on a head that
  already had a clean receipt (#1928 twice, #1932, #1911, #1933).
- **The 32 catch-up merges, replayed:**

| The catch-up | Count | Was it needed to merge? |
| --- | --- | --- |
| Git merges the two sides alone; the head before was red by `main` | 9 | Only because `main` had been red. |
| Git merges alone; the head before was green | 7 | No (rule W26: a PR is never brought up to date just to merge). |
| Git merges alone; made by the version step | 2 | Rule D3 as it stands. |
| A conflict only in an index or version file | 7 | Only because every PR edits those files. |
| A real conflict in code, a test or a doc's text | 7 | Yes. Two come from a PR built on another PR, once that one was squashed. |

  The files in conflict: `docs/decisions/README.md` 8 times, `docs/reviews/README.md` 3, `tests/docs.test.js` (the
  doc sizes list) 2, `tools/sync/HISTORY.md` 2. Of the 34 PRs, 10 change `docs/reviews/README.md`, 10
  `docs/decisions/README.md` and 9 `tests/docs.test.js`.
- **The version number**: from 13:00 on 12-11 to 06:26 on 12-12 it was assigned 13 times, for the 5 numbers that
  merged (v293 to v297). v293 was assigned six times on three PRs, v294 twice, v295 three times. In the window, #1932
  (v294), #1911 (v295) and #1938 (v295) each lost theirs after the line had waited for the new head.
- **Findings by kind**: 13 of the 63 findings these PRs ever got, and 13 of their 23 marked P1, are the test smells of
  AGENTS.md's review guidelines (source text pinned, a one-off vm context, a duplicate case). In the window: 6 of 40.

### 1.6 The critical path [measured, judgement]

1. **Until 19:51, `main`.** No PR could merge for 5 h 08. <!-- effort-ok: measured, not effort --> The fix itself waited 2 h 16 for an exception to <!-- effort-ok: measured wait, not effort -->
   rule A1, then 89 minutes before Codex was asked again. <!-- effort-ok: measured wait, not effort -->
2. **From 20:08, the line.** It never emptied. It spent 38.5 minutes per merge where a train takes 14. <!-- effort-ok: measured, not effort --> 60% of
   its time was not a train.
3. **Beside it, the hand.** A PR red by `main` waited a median of 2.5 hours for its catch-up, and up to 9. <!-- effort-ok: measured wait, not effort -->
   A ready PR waited up to 6 hours to be queued (#1940). <!-- effort-ok: measured wait, not effort --> Each skip sent a PR back to that hand.

### 1.7 What I could not measure

- **The machine slot for local smokes** (rule W24): `tests/slot.js` keeps no log of its waits.
- **Waiters killed by a time limit**: none seen. The 12-hour limit of #1901 was in force [read: the session's <!-- effort-ok: a setting, not effort -->
  `BASH_MAX_TIMEOUT_MS`]. One waiter ended with no result (#1938), cause not logged.
- **When each security review finished**: only for the PR at its turn (`nightq.debug`).
- **How long an agent takes to be resumed on a finding**: not in GitHub's records.

## 2. What is avoidable, by cause

| # | Cause | Last night [measured] | Avoidable part [judgement] |
| --- | --- | --- | --- |
| 1 | The queue runs on a red `main`, and the catch-ups after it are by hand | 5 red trains; 48 PR-hours waiting for a catch-up; 9 catch-ups for that alone | The trains: all. The wait: about 45 of the 48, with one sweep when `main` turns green. | <!-- effort-ok: measured wait, not effort -->
| 2 | The security review is asked at the PR's turn | 112 minutes of line; 27 requests | All of the line time: ask when the PR enters the queue, or at each push. | <!-- effort-ok: measured wait, not effort -->
| 3 | A security review that failed is waited for | 135 minutes of line; 4 skips | About 120: ask again once, then step aside. | <!-- effort-ok: measured wait, not effort -->
| 4 | The queue's request starts a second code review, read too early or at the head of the line | 7 findings on 5 requests; 3 skips; 1 merge with findings unread | The skips at the head of the line and the unread merge: all, once the request is made earlier and both reviews are waited for. |
| 5 | The version number is written before the other gates are read, on a new head | 100 minutes of line; 3 numbers lost; 13 writes for 5 numbers | The lost numbers: all, with the gates read first. The 100 minutes: all, if the train writes the number (question 1). | <!-- effort-ok: measured wait, not effort -->
| 6 | A refusal found only at the train's dry run | 2 skips (#1911's wording after 21 minutes of line and a number) | All: the same check when the PR opens. | <!-- effort-ok: measured wait, not effort -->
| 7 | Files every PR edits | 7 of 14 conflicting catch-ups; 3 of 4 "needs a hand" skips | All 7, and the 3 skips, once the lists are no longer shared files. |
| 8 | Catch-ups that were not needed | 7 of 32 | All 7: each is a run of checks, a Codex review and a security request. |
| 9 | Two waiting orders | #1933 ready 5 h 39 before it merged; #1932 passed by 8 PRs; #1928's wave never ran | All: one order, by arrival. | <!-- effort-ok: measured wait, not effort -->
| 10 | Ready, not queued | 21.9 PR-hours | Most: a PR can be queued at hand-back and wait in the queue for its last receipt. | <!-- effort-ok: measured wait, not effort -->
| 11 | One PR per train | 18 trains for 16 merges, with a PR waiting behind every one after 20:08 | About half the trains (decided: option D of #1898). |
| 12 | Test-smell findings | 6 of 40 in the window; 13 of 63 over these PRs' lives | Most: a check of the three smells before the first push. |
| 13 | One push per small step | #1929: 13 pushes and 13 Codex reviews in 35 minutes | The reviews and checks: one push per round. | <!-- effort-ok: measured, not effort -->

Not avoidable, and working as meant: the two red trains (real failures, found where rule W12 puts them), the 7 real
conflicts, the findings on real defects, the PRs that wait for Pierre.

## 3. Ways of working, against last night

Each row says what the way would change here. "Gain" is on last night's figures [judgement, from parts 1 and 2].
Every safety gate touched is named: rule W23 (Codex on every head, findings answered, no re-run to get green),
REE-232 (Codex's security review completed on the exact head), rule D3 (the sheet's version, one at a time), rule W26
(a green train, and `main`'s tree equal to the train's).

| Way | What it would change here | Gain on last night | Cost | Safety kept or lost |
| --- | --- | --- | --- | --- |
| **GitHub's merge queue** ([docs][gh-mq]) | GitHub keeps the order, tests groups of PRs and drops the one that fails. Our gates would become required checks. | The line's 60% that is not a train. | Open only to public repositories owned by an organization, or to any repository on GitHub Enterprise Cloud ([changelog][gh-mq-ga]); ours is owned by a person. It cannot write our version number. | W26's tree check and the `release` move would be rebuilt as workflows. Not available here; not recommended. |
| **Batches, with a split on failure** ([Mergify][mergify-batch]; [GitLab merge trains][gitlab-trains]) | Up to 3 ready PRs in one train; a red train is split to find the PR at fault. | About 8 trains for the night's 16 merges. | A red batch costs one or two more trains. "A batch pays off when most pull requests pass" ([Mergify][mergify-batch]); 2 of our 18 trains were red. | All kept. Decided on 12-11 (option D). |
| **Trains tested in parallel, each on the ones ahead** ([Zuul][zuul]; [GitLab][gitlab-trains]) | The second PR's train starts while the first one runs. | No wait behind a train. | A code train asks for 23 jobs at once and a free account runs 20 (#1898): two trains at once would queue on GitHub. | All kept. Not now. |
| **Trunk-based development, unfinished work behind a switch** ([DORA][dora-tbd]; [Fowler][fowler-toggles]; [trunkbaseddevelopment.com][tbd-flags]) | Small changes land on `main` at least daily; a feature not ready is merged switched off. | We already build switched off (#1911, #1920, #1925). Our branches live hours. The night's gap is the merge, not the branch. | Each switch is code to remove later ([Fowler][fowler-toggles]). | Pushing to `main` without a PR would lose W23 and REE-232, and `main` is live within minutes. Not proposed. |
| **Review in step with the work** ([DORA][dora-tbd]: no asynchronous review, "the longer a merge is delayed, the more likely it is to create merge conflicts") | Both Codex reviews run at each push, while the checks run, not when the PR reaches the line. | The 247 minutes of security waits leave the line; the second review's findings come hours earlier. | One request per push instead of one comment. | Kept: both reviews on the exact head. Question 2. | <!-- effort-ok: measured wait, not effort -->
| **Stacked PRs** ([Pragmatic Engineer][pragmatic]) | A PR built on another is reviewed and merged in order. | None: they rely on rebasing, and our squash makes the child conflict (2 of the 7 real conflicts). | Rules W18 and W22 forbid both. | Not proposed. A PR built on another still waits for it: #1938 held three. |
| **Lists assembled from one small file per change** ([towncrier][towncrier]: against "one single file which developers all write to and produce merge conflicts"; [Changesets][changesets]) | A study or a decision carries its own row. The list is built when asked for, or checked from the files. No PR edits a shared list. | 7 of 14 conflicting catch-ups; 3 of 4 "needs a hand" skips. | A small tool and a test for each list, as the decisions index already has. | All kept. |
| **The number given at release, never in the change** ([semantic-release][semrel]: "no human is directly involved"; [towncrier][towncrier-tut]: the version is passed at build; our own rule W15 for `?v=`) | The train writes the sheet's version on the tree it tests. No PR head carries a number. | 100 minutes of line; 3 lost numbers; version PRs need not go first, and two can share a train. | `tools/train.py` adds one commit to `main` after the squash. | D3 changes: the assign commit is tested by the train and not reviewed by Codex. Question 1. | <!-- effort-ok: measured wait, not effort -->
| **Gates before the PR is "ready"** | The description check, the conflict check and the open threads are read when the PR opens and when it is queued, not at the train. | 2 dry-run refusals; 3 lost numbers; 3 thread skips at the head of the line. | One small command the agent and the queue both run. | All kept: the same checks, earlier. |
| **Checks the agent runs before opening the PR** ([trunkbaseddevelopment.com][tbd]: the build before the push) | The fast tier (rule W14) gains the description check and the three test smells. | 6 of 40 findings; 1 refusal. | Seconds per push. | All kept. |
| **Stop and fix a red `main` first** ([DORA][dora-ci]: fixing a broken build takes "priority over any other work") | The queue reads `main`'s own checks before a train. Red: it stops and says so. Green again: every PR red by `main` is caught up in one go. | 5 trains; about 45 PR-hours. | One read per train; one sweep. | All kept. |
| **Fewer, bigger PRs, or more, smaller ones** ([Google][google-small]: small changes are "reviewed more quickly"; [DORA][dora-small]) | Small PRs stay the rule (W27). The fixed cost of each merge must fall instead. | Last night each merge cost 38.5 minutes of line. At that rate the 23 PRs queued that night needed about 15 hours of line in a 12-hour night. | — | Bigger PRs would cut the count and raise the review rounds (#1911: 19 pushes, 42 commits, still open). Not proposed. | <!-- effort-ok: measured, not effort -->

## 4. What I recommend, in order

### 4.1 Today: the integrator's call (tooling; no rule changes)

Each applies the merge contract as written. Each is small and has a test with stand-in data, as the queue's scripts do.

1. **Close the hole of part 5.** After the queue's own draft-then-ready, it waits for the code review that request
   started, as it waits for the security review, and reads the threads after it.
2. **Ask for the security review when the PR enters the queue**, not at its turn: 112 minutes of line. <!-- effort-ok: measured wait, not effort --> The second
   code review then reports while the PR waits, before any version number.
3. **A failed or unreadable security review: ask again once, then step aside at once.** Today the queue waits 30 <!-- effort-ok: measured wait, not effort -->
   minutes for a state that cannot change, and does so again at each turn: 135 minutes. <!-- effort-ok: measured wait, not effort --> Only "completed on the exact
   head" still passes (REE-232).
4. **Read every gate before the version step**: open threads, unanswered findings, the description, a conflict with
   `main` (`git merge-tree`). A refusal costs seconds, and no number.
5. **One command for that**, say `tools/queue/preflight.sh N`, which the agent runs before it hands back, the
   integrator before it queues, and the queue first. `tools/train.py` gets a way to check a description alone.
6. **One waiting order.** Today the version queue's lock gives the turn to any waiter, and a `fifoq.sh` wave waits for
   every version waiter. The scratch wrappers that send every PR through `seqver.sh` move into `tools/queue/`.
7. **Read `main`'s health before a train.** Red: one loud line in the log and the brief, and no train but the repair's.
   The PR that fixes `main`, named as such when it is queued, runs its train alone, through the same gates and a green
   train as every merge; every other train waits (Codex on #1946: a gate on `main`'s own checks would block the very
   repair that turns it green, as #1921 did on 12-11). Green again: one sweep brings every PR that was red by `main` up
   to date (`uptodate.sh`), in parallel. No catch-up otherwise (W26).
8. **The shared lists stop being shared files.** `docs/reviews/README.md`: each study's row comes from its own
   header, and the list is built by a tool, as `tools/decisions_index.py` does; both lists are then built on demand or
   checked, not committed by every PR. `tests/docs.test.js`: one default mark for a study's README, as decision
   records have, so a new study adds no line. Until then, `assignver.sh` settles `docs/reviews/README.md` as
   `uptodate.sh` does.
9. **The brief's local checks gain two lines**: the description check, and the three test smells read against the
   diff. One push per round.
10. **Two missing measures**: `tests/slot.js` logs each wait; the queue logs each skip with the PR's ready time.

### 4.2 My recommendation, pending Question 3: B now, then D

Decided (Pierre, 2026-12-11 06:26): «A et E tout de suite, D ensuite et B comme chantier à part». REE-470 places B
after the next engine step. What follows is my recommendation, not a decision: it needs Pierre's yes to Question 3
(4.3) before anyone acts on it.

Items 2 to 7 are what B does by construction: a queue that takes one step per run, keeps its state on GitHub, and
never waits inside a process (#1898, option B). Built on today's scripts they are patches on code B retires. So, if
Question 3 is yes: items 1, 3, 4 and 8 at once, and **B started from its design note**, with items 2, 5, 6 and 7
inside it; then D (up to 3 PRs a train), which B's last step makes a few lines. If it is no, the order decided on
12-11 stands: D next, items 1 to 10 as patches on today's scripts, B later as its own project.

Expected on last night's figures [judgement]: the line holds trains only, 249 minutes for the same 16 merges, then <!-- effort-ok: measured run time, not effort -->
about half that with D. A ready PR merges about 20 to 30 minutes later, where it took a median of 95. <!-- effort-ok: measured wait, not effort --> The
catch-ups fall from 32 to about 9.

### 4.3 Questions for Pierre

The integrator gives them their numbers in the ledger.

**Question 1. May the train write the sheet's version number itself?**
Today a PR that changes the sheet script gets its number on its own branch just before merging. That makes a new
head, which waits for its checks and for Codex while the line stands still, and the number is lost if anything then
refuses the PR. Proposed: the train assigns the number on the tree it tests, with `main`'s own reviewed tool, and
lands it as one commit right after the PR's squash. `main`'s tree still equals the train's, and `release` still
moves only then.

- *What changes in the rules:* D3 says the head with the number "is checked and reviewed like any other". The
  assign commit would be checked by the train (Checks, the smokes, the sheet rules) and **not reviewed by Codex**,
  code or security. It is a mechanical edit: the number, line 1, the history entry, the gates, the changes file
  removed. `tools/train.py` would push that one commit to `main`; today it only merges through the API.
- *Gain:* 100 minutes of line a night, no lost numbers, no "sheet PRs first". <!-- effort-ok: measured wait, not effort -->
- *My recommendation:* yes. *Fallback, used meanwhile:* 4.1 item 4, and with B the new head waits off the line.

**Question 2. May each push ask Codex for both reviews at once?**
Today a push is followed by the comment `@codex review`, which starts the code review only. The security review of a
later head is asked by the queue, at the PR's turn, by turning the PR to draft and back, which starts both reviews.
Proposed: after each push the agent turns the PR to draft and back, once. Both reviews run on the new head while the
checks run. `@codex review` stays for asking again after an answer with no new head.

- *What changes in the rules:* W23's "comment `@codex review`" after each push. Nothing is dropped: both reviews
  still cover the exact head (REE-232), earlier.
- *Gain:* the 247 minutes of security waits leave the line, and one review pass per head instead of two. <!-- effort-ok: measured wait, not effort -->
- *My recommendation:* yes. *Fallback:* 4.1 item 2, the queue asks when the PR enters it.

**Question 3. B before the next engine step?**
On 12-11 you placed B «comme chantier à part»; REE-470 records it as a separate project after the next engine step. Last night the line was the limit for
every PR, the engine's included (#1911, #1925). *My recommendation:* B first, from today. *Fallback:* the patches of
4.1 on today's scripts, which give about two thirds of the gain [guess].

Not asked, and why: GitHub's own merge queue (it needs a repository owned by an organization, and GitHub Enterprise
Cloud once private); a standing exception to rule A1 for a red `main` (one case; the better fix is that the admin cannot
publish what a test refuses, which is its own issue).

## 5. A hole found on the way: #1933 merged with two findings unread

[measured, from GitHub's records and the queue's log]

- 00:09: Codex's receipt on head `ee3167c` says no major issue.
- 05:38:22: at the PR's turn, the queue turns it to draft and back, for the security review. Codex starts a security
  review **and a code review** of the same head.
- 05:41:15: the security review completes. The queue reads the gates in that minute: the 00:09 receipt, no open
  thread. The train starts.
- 05:41:48: the second code review posts two findings, both marked P1, on `admin.js` ("Preserve curation choices
  when both ID forms collide") and on `tests/iddoors.test.js` (a duplicate case).
- 05:56:54: the train merges #1933. Both threads are still open and unanswered.

The merge contract asks for every Codex finding answered. The queue met its letter at 05:41 and missed it by 30
seconds. The same request brought new findings on 4 other heads that night; those landed before the gates were read.
Also seen: Codex's summary still says its code review is "running", so that field alone cannot be the gate.

To do, the integrator's: read the two findings and answer or fix them on `main`; 4.1 item 1.

## Sources

[gh-mq]: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue
[gh-mq-ga]: https://github.blog/changelog/2023-07-12-pull-request-merge-queue-is-now-generally-available/
[mergify-batch]: https://docs.mergify.com/merge-queue/batches
[gitlab-trains]: https://docs.gitlab.com/ci/pipelines/merge_trains/
[zuul]: https://zuul-ci.org/docs/zuul/latest/gating.html
[dora-tbd]: https://dora.dev/capabilities/trunk-based-development/
[dora-ci]: https://dora.dev/capabilities/continuous-integration/
[dora-small]: https://dora.dev/capabilities/working-in-small-batches/
[tbd]: https://trunkbaseddevelopment.com/
[tbd-flags]: https://trunkbaseddevelopment.com/feature-flags/
[fowler-toggles]: https://martinfowler.com/articles/feature-toggles.html
[pragmatic]: https://newsletter.pragmaticengineer.com/p/stacked-diffs
[towncrier]: https://towncrier.readthedocs.io/en/stable/
[towncrier-tut]: https://towncrier.readthedocs.io/en/stable/tutorial.html
[changesets]: https://github.com/changesets/changesets
[semrel]: https://github.com/semantic-release/semantic-release
[google-small]: https://google.github.io/eng-practices/review/developer/small-cls.html
[gh-rerun]: https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs
[git-attr]: https://git-scm.com/docs/gitattributes

- Merge queues: [GitHub, managing a merge queue][gh-mq]; [GitHub, merge queue generally available][gh-mq-ga];
  [Mergify, batches][mergify-batch]; [GitLab, merge trains][gitlab-trains]; [Zuul, gating][zuul]. The earlier sources
  (Shopify, Uber, bors-ng, prices) are in [2026-12-11-local-merge-loop.md](2026-12-11-local-merge-loop.md).
- Practice: [DORA, trunk-based development][dora-tbd]; [DORA, continuous integration][dora-ci]; [DORA, working in
  small batches][dora-small]; [trunkbaseddevelopment.com][tbd] and its [feature flags][tbd-flags]; [Fowler, feature
  toggles][fowler-toggles]; [Pragmatic Engineer, stacked diffs][pragmatic]; [Google, small CLs][google-small].
- Lists and numbers: [towncrier][towncrier] and its [tutorial][towncrier-tut]; [Changesets][changesets];
  [semantic-release][semrel].
- Two facts used in part 3 and part 4: a re-run of a workflow keeps the commit of its first run, so it cannot test a
  PR on a `main` fixed since ([GitHub, re-running workflows][gh-rerun]); git's `union` merge driver applies to merges
  git itself makes, not to GitHub's ([git, gitattributes][git-attr]; docs/INTEGRATOR.md, "The shared index files").
