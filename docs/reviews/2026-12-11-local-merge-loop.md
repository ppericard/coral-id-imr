# The merge loop without GitHub Actions and without the 2-hour cut (REE-470, 2026-12-11)

**Status: a read-only study. No queue script, workflow, rule or setting is changed.** It answers Pierre's question of
2026-12-11 06:00 Manila (REE-470): «le problème de GitHub Actions, c'est que si le jour où je bascule sur un repo privé,
ça va me coûter des sous … Alors que le faire tourner localement, ça me coûte rien. Donc, est-ce qu'on n'a pas d'autres
solutions? Est-ce que tu peux regarder aussi un peu ce qui se fait? … les recommandations sur ce mode de développement,
de cycle de développement, et pour essayer d'améliorer quand même comment on fait ça en local.» Measured on `origin/main`
`60c01694`, the queue log of 2026-12-04 15:34 to 2026-12-11 06:00 Manila, and GitHub's own records.

Labels (rule W11): **[source]** a public source, linked; **[measured]** counted by a read-only script (part 0);
**[read]** I opened the file or the rule named; **[judgement]** my reading, which Pierre can overrule; **[guess]** an
estimate I could not measure.

## Two-minute summary (for Pierre)

**Where the 2 hours come from, and what it cost.** Claude Code stops a background command in a cloud session after 2 <!-- effort-ok: a documented limit, not effort -->
hours at most. Its documentation says so, and says the cap can be raised with one setting
([Claude Code, tools reference][cc-tools]). Our queue keeps each PR's waiting inside such a command. In the week measured,
20 waiting PRs had to be queued again before their turn came, 8 of them on the night of 12-10 to 12-11 [measured]. Their
labels kept their place (REE-121), but each needed a restart by hand.

**What the money question really is.** Where the queue runs costs almost nothing either way. The tests cost the money. On
2026-12-09 GitHub ran 6,853 job-minutes for this repository, and 6,602 on 12-10 [measured]. Today that is free, because the repository is
public. On a private repository at GitHub's list price it would be about $41 a day, roughly $1,200 a month
([GitHub billing][gh-bill]). The free allowance is $12 a month on GitHub Free and $18 on Pro. Merge trains are 47% of those
minutes, the PR checks 32%, CodeQL 10%. Running the queue locally does not change this bill. Running fewer, cheaper tests
does, and so would self-hosted runners.

**What others do.** Teams of every size use a merge queue: GitHub's, Mergify, Kodiak or Graphite. GitHub's own queue
is not open to this repository: it is owned by a person, not an organization ([GitHub changelog][gh-mq-ga]). The others
are hosted services with prices per user on private repositories. None of them runs the tests, and none knows our gates
(Codex's receipt, the security review, the sheet VERSION, the PR description). Trunk-based teams merge small changes at
least daily, and branches live hours, not days ([DORA][dora-tbd]). Teams that run many AI agents say the bottleneck
becomes review and merge, not writing code ([Willison][willison]).

**What would help most (my recommendation, for your decision).**
1. **Now, with no new code:** raise the session's background limit with one setting, so a waiting PR no longer dies at 2
   hours. Turn on the train's reuse of the PR's own checks. Its shadow trial agreed 42 times out of 42 [measured].
2. **One PR: a queue that remembers everything on GitHub and never waits inside a process.** Each run takes one step,
   such as asking a review, pushing a train or merging a green one, then exits. A run that dies loses nothing. All
   queued PRs get their checks and reviews at the same time, not one after another. Today the line spends more minutes
   waiting for one PR's own reviews than running trains [measured].
3. **Then two or three ready PRs per train, when they arrive together.** Rule W26 already allows it. This means fewer
   trains, fewer minutes and less waiting.
4. **Only if the repository goes private:** first cut the test minutes (REE-468, decided; the REE-466 and #1889 plans).
   Then choose between paying, a test runner on a machine you own, or tests run in our container with their results
   posted to GitHub.

The merge contract does not change: green checks on the exact head, Codex answered, every thread resolved.

**REE-470's three stopped trains were not jobs waiting for a runner** [measured, 1.4]. Two were green on GitHub. The
train most likely read the last job a moment too early and called it "did not run": a small fix in `tools/train.py`,
outside this study. The third was a test that hung on that PR's code.

## 0. Method

- **The queue log** (`$QUEUE_DIR/nightq.log` on the integrator's machine, 1,416 timed lines from 2026-12-04 15:34 to
  2026-12-11 06:00 Manila), read by a scratch parser. Lines have a time and no date. A new day starts when the clock goes
  back. Days were anchored on GitHub's merge times of #1773, #1801, #1797, #1823, #1829, #1848, #1838, #1893 and #1892:
  12-06, a Sunday, has no line.
- **GitHub's REST API** (read only): the 114 PRs merged from 12-04 to 12-10 UTC, with their first `queued` label,
  `@codex review` requests and commits. The Actions runs of 12-09 and 12-10 UTC, job by job, each job rounded up to the
  minute as GitHub bills it.
- **The sources** below, opened and read, with public query terms only (rule C2).

## 1. Our numbers

### 1.1 The cycle, PR by PR [measured]

| From → to | PRs | Median | 75% | 90% |
| --- | --- | --- | --- | --- |
| Opened → merged | 114 | 4.3 h | 8.9 h | 31.7 h | <!-- effort-ok: measured wait, not effort -->
| Opened → first queued | 93 | 0.3 h | 2.7 h | 12.3 h | <!-- effort-ok: measured wait, not effort -->
| First queued → merged ("agent done → merged") | 93 | 1.9 h | 5.4 h | 11.0 h | <!-- effort-ok: measured wait, not effort -->
| Wave queued → its turn | 142 waves | 19 min | 84 min | 103 min (max 119) | <!-- effort-ok: measured wait, not effort -->
| Its turn → gates read (the line held by the PR's own waits) | 256 | 5 min | 15 min | 23 min | <!-- effort-ok: measured wait, not effort -->
| Gates read → merged (the train) | 102 | 14 min | 16 min | 17 min | <!-- effort-ok: measured wait, not effort -->
| VERSION assigned → merged | 25 version PRs | 34 min | 38 min | 41 min | <!-- effort-ok: measured wait, not effort -->

- A PR asked `@codex review` a median of 5 times (90%: 10) and had a median of 4 commits.
- The longest wait for a turn is 119 minutes, one short of the limit: waves cut at 120 leave no "its turn" line. <!-- effort-ok: measured wait, not effort -->
- Summed over the week, the line was held for 2,449 minutes by PRs waiting for their own checks, Codex receipt and <!-- effort-ok: measured wait, not effort -->
  security review after their turn came (each capped at 75 minutes). The 121 trains took about 1,700 minutes. So the <!-- effort-ok: measured wait, not effort -->
  serial line spent more time waiting than training.

### 1.2 What went wrong [measured]

| Event (2026-12-04 15:34 to 12-11 06:00) | Count |
| --- | --- |
| Merged through a green train | 102 |
| A train stopped: a browser smoke red | 11 |
| A train stopped: a unit shard red | 3 |
| A train stopped: a unit shard not run or not finished in time (REE-470: #1877, #1885, #1888) | 3 |
| A train stopped: the merge refused for a conflict after the train was green (#1877) | 1 |
| A train merged, `release` not moved (a local ref lock, #1859) | 1 |
| A PR skipped: Codex not clean on the head | 53 |
| A PR skipped: the dry run refused (17 conflicts with main, 14 for the description, 5 no checks yet, 2 VERSION first) | 37 |
| A PR skipped: open threads | 19 |
| A PR skipped: red on its head | 15 |
| A PR skipped: VERSION step needs a hand | 6 |
| A PR skipped: security review not completed | 3 |
| A waiting PR queued again before its turn came (its waiter had died) | 20 (8 on the night of 12-10 to 12-11) |

- **Skips outnumber merges** (147 against 102). A skip takes the PR out of the queue. The integrator must notice it, get it
  fixed and queue it again, and the PR then waits its turn again.
- The 8 losses of the night of 12-10 to 12-11 are #1877 (twice), #1891, #1852, #1892 (twice) and #1889 (twice), from 22:59 to 04:48.
- The log does not say why each waiter died. Some are clean cuts at the 2-hour limit: on 12-04, #1794 and #1796 were
  queued again exactly 2 hours apart, twice. #1859 was queued again 30 minutes after its first queuing, the default <!-- effort-ok: measured wait, not effort -->
  background limit when no longer one is given. Others came after 34 to 83 minutes, which fits a container change or a <!-- effort-ok: measured wait, not effort -->
  restart by hand [judgement].
- The train reuse audit (rule W26, `TRAIN_REUSE=shadow`) ran on 140 trains. On 58 the PR's own Checks run was on the very
  same tree. The shadow agreed 42 times, disagreed 0 times, and was inconclusive 16 times (the train was red elsewhere).

### 1.3 What the tests cost [measured, source]

On 2026-12-09 (UTC), 464 workflow runs used **6,853 job-minutes**, each job rounded up to the minute. 2026-12-10 (UTC)
was alike: 449 runs and 6,602 job-minutes, in the same shares.

| Workflow, event | Job-minutes | Runs | Median run time |
| --- | --- | --- | --- |
| Smokes on trains (the browser matrix) | 2,262 | 38 | 9.2 min | <!-- effort-ok: measured run time, not effort -->
| Checks on PR heads | 2,224 | 90 | 14.2 min | <!-- effort-ok: measured run time, not effort -->
| Checks on trains | 942 | 38 | 13.8 min | <!-- effort-ok: measured run time, not effort -->
| CodeQL (PRs and pushes) | 714 | 123 | 2.6–3.6 min | <!-- effort-ok: measured run time, not effort -->
| Smokes on PR heads (`browser scope`, `answer cost`) | 308 | 75 | 3.7 min | <!-- effort-ok: measured run time, not effort -->
| Everything else (photos, Pages, schedules) | 403 | 100 | — |

- **One code train costs about 87 job-minutes** (6,294 over the 72 trains of the two days). A PR's own Checks cost about 24. <!-- effort-ok: measured run time, not effort -->
- **Price on a private repository**: GitHub's standard Linux runner is $0.006 a minute. Public repositories and
  self-hosted runners are free. The included usage is $12 a month on GitHub Free and $18 on Pro ([GitHub billing][gh-bill]).
  At 6,853 minutes a day that is about $41 a day, or $1,200 a month [measured volume × source price]. The free <!-- effort-ok: measured run time, not effort -->
  allowance covers about seven hours of such a day. GitHub postponed its planned $0.002-a-minute charge on self-hosted
  runners ([GitHub, 2026 pricing changes][gh-2026]).
- **CodeQL on a private repository** needs GitHub Code Security, announced at $30 a month per active committer
  ([GitHub changelog][gh-codesec]) [source; the current price not confirmed].
- **Runner limits**: a GitHub Free account runs 20 jobs at once, Pro 40 ([GitHub, Actions limits][gh-limits]). A code
  train asks for 23 at once: `checks`, two unit shards, `browser scope`, `answer cost` and 18 smokes [read: `tools/train.py`
  `expected_jobs`]. Yet no job waited more than 22 seconds for a runner on 12-09, nor 33 seconds on 12-10 (1,623 jobs)
  [measured]. The limit did not bite on either day.

### 1.4 REE-470's three trains: not the runner limit

Read job by job on GitHub [measured]:

- **#1885** (`train/20261210-123237`) and **#1888** (`train/20261210-172855`) stopped on "unit tests (2/2): did not run".
  On GitHub both Checks runs are green, `unit tests (2/2)` included. In each, that job finished one second before its run
  was marked completed (12:43:48 and 12:43:49 UTC; 17:45:15 and 17:45:16 UTC), and the train stopped in that same
  minute. `tools/train.py` `wait_green` reads the jobs as soon as the run says completed, and prints a job with no
  conclusion yet as "did not run" [read]. Most likely the job's conclusion was not yet visible when the run's status was
  [judgement]: a read too early, not a job that never ran. Reading the jobs again for a short while when an expected job
  has no conclusion would fix it. That is a re-read, not a re-run (rule W23). It is a follow-up for `tools/train.py`,
  outside this study.
- **#1877** (`train/20261210-105221`) stopped on "CI not finished after 30 min". Its `unit tests (2/2)` started 3 seconds <!-- effort-ok: measured run time, not effort -->
  after the push and ran 57 minutes before failing. A test hung on that PR's code: its next train failed on the same <!-- effort-ok: measured run time, not effort -->
  shard at 23:13 Manila. The train was right to stop.

So REE-470's first "likely cause", jobs queued on the account's runner limit, is not what happened on 12-10.

## 2. What is done elsewhere

### 2.1 Merge queues

A merge queue tests each PR, or a group, on top of the current main and the PRs ahead of it, then merges it. Main is never
left broken, and nobody brings a branch up to date by hand. That is what our train and `tools/queue/` do.

| Tool | What it is | Private repository | Runs locally? |
| --- | --- | --- | --- |
| GitHub merge queue | Built into GitHub. Groups PRs, tests each group through the `merge_group` event, with a build concurrency and a time-out for checks ([GitHub docs][gh-mq]) | Only on GitHub Enterprise Cloud; on public repositories only when **owned by an organization** ([GitHub changelog][gh-mq-ga]). This repository is owned by a person: not available today [read] | No: a GitHub service; the checks run wherever CI runs |
| bors-ng | The first widely used queue (Rust). Its maintainer declared it deprecated in 2023 and pointed users to GitHub's queue ([bors-ng][bors]) | Free, self-hosted | Self-hosted server, unmaintained |
| Mergify | Hosted queue with batches and splitting on failure ([Mergify, batches][mergify-batch]) | Free for open source and private teams of up to 5; Max $21 a seat a month ([Mergify pricing][mergify-price]) | No |
| Kodiak | Hosted auto-merge and update bot | Free for personal and public repositories; $4.99 per active user a month on private organization repositories ([Kodiak billing][kodiak]) | No |
| Graphite | Stacked PRs and a stack-aware queue | Merge queue in Team, $40 a user a month billed yearly; Hobby free without it ([Graphite pricing][graphite]) | No |

What none of them does: run the tests, or read our own gates. Those are Codex's receipt on the exact head, Codex's
security review of that head, the sheet VERSION one at a time (rule D3), the PR description (rule W26) and `release` moved
only by a train. We would keep most of `tools/queue/` anyway [judgement].

What the big queues teach:

- **GitHub** replaced its own "trains" with the merge queue. With trains, developers "sometimes waited 8+ hours" and then
  saw their change removed for a conflict. The merge queue cut the average time to ship by 33%, with groups of up to
  about 15 changes ([GitHub engineering][gh-mq-eng]).
- **Shopify** tests 8 PRs per batch and runs CI on 3 batches at once. CI starts as soon as a PR enters the queue, so it
  is done when the PR's turn comes ([Shopify engineering][shopify]).
- **Uber's SubmitQueue** builds the likely outcomes ahead of time (speculation) and keeps main green. Its 2025 version
  uses 53% less CI and waits 37% less, by building first what is most likely to be needed ([Uber][uber]).
- **Zuul** (OpenStack) tests the queued changes in parallel, each on top of the ones before it, and restarts the ones
  behind a failure without it. A window caps how many run at once ([Zuul gating][zuul]).
- **Mergify's batches**: "batches pay off when most pull requests pass", because a failed batch costs extra runs to find
  the culprit. A batch's size can grow while the queue backs up ([Mergify, batches][mergify-batch]).

### 2.2 Trunk-based development, small batches, stacked PRs

- **DORA** finds that high performers keep three or fewer active branches, whose life is "no more than a few hours", and <!-- effort-ok: a branch's life in the source, not effort -->
  merge to trunk at least once a day ([DORA, trunk-based development][dora-tbd]). Small batches amplify "the positive
  impact of AI adoption"; avoid massive AI-generated PRs ([DORA, small batches][dora-small]).
- **Trunk-based development** keeps feature branches short. It runs a full pre-integration build (unit and integration
  tests) on the developer's machine before the push ([trunkbaseddevelopment.com][tbd]).
- **Stacked PRs**, small dependent PRs reviewed one by one, come from Google and Meta's Phabricator. GitHub has had them
  in public preview since 2026-07-31 ([GitHub changelog, stacked PRs][gh-stacked]; [Pragmatic Engineer][pragmatic]).
  They rely on rebasing the upper branches. Our rules forbid stacked PRs (W22) and rebasing pushed branches (W18): not for
  us [read, judgement].

### 2.3 Teams that run many AI coding agents

- **Simon Willison** runs several agents in parallel, each in its own checkout. "The natural bottleneck on all of this is
  how fast I can review the results". He lands one significant change at a time and keeps parallel agents for research,
  small maintenance and well-specified work ([Willison][willison]).
- **Claude Code's own guidance**: one git worktree per parallel session, so changes don't collide ([Claude Code,
  worktrees][cc-worktrees]). That is rule W22.
- **What this means for us** [judgement]: the sources agree with what our numbers show. Agents write faster than the
  queue merges. The gain is in the merge loop: fewer serial waits, fewer skips, smaller trains of tests, and PRs that
  arrive at the queue ready. Our cap of about 3 agents at work (W22) already follows Willison's lesson on review load.

### 2.4 What Claude Code offers for scheduling [source]

| Means | Where it runs | Needs | Shortest interval | Fit for the queue |
| --- | --- | --- | --- | --- |
| Background command (`run_in_background`) | The session's machine | The session alive | — | Today's means. In a cloud session, 30 minutes by default and 2 hours at most. `BASH_MAX_TIMEOUT_MS` above 2 hours raises that cap. A local session (terminal, desktop app, VS Code) has no cap ([tools reference][cc-tools]; [environment variables][cc-env]) | <!-- effort-ok: a documented limit, not effort -->
| `/loop`, `CronCreate`, wake-ups | Inside the session | The session open and idle | 1 minute | Each tick is a turn of the model, in the session's context. 50 tasks per session; recurring ones expire after 30 days; no catch-up of missed ticks ([scheduled tasks][cc-sched]) | <!-- effort-ok: a documented limit, not effort -->
| Desktop scheduled task | Pierre's computer | The app open and the computer awake | 1 minute when Claude sets it | A fresh model session per run; a sleeping computer skips runs, with one catch-up on waking ([desktop tasks][cc-desktop]) | <!-- effort-ok: a documented limit, not effort -->
| Cloud scheduled task (formerly routines) | Anthropic's cloud | Nothing on our side | 1 hour; also on an API call or a GitHub event | A fresh model session per run, drawn from the subscription; 100 scheduled runs an hour per account; GitHub events have hourly caps ([cloud tasks][cc-routines]) | <!-- effort-ok: a documented limit, not effort -->
| Monitor | Inside the session | The session alive | — | Streams a script's lines; each watch ends after 30 minutes at most ([tools reference][cc-tools]) | <!-- effort-ok: a documented limit, not effort -->

[judgement] The queue's logic is shell and Python: it needs no model. Every scheduler that starts a model session per
tick spends the shared quota (rule W25) to run a script. The cheap drivers are a plain loop in a shell, or the
operating system's scheduler (cron, launchd, systemd) on a machine that stays up.

## 3. The options for our queue

Each option keeps the merge contract (AGENTS.md "Working mode"): green checks on the exact head, Codex answered, the
security review completed for that head, every thread resolved, `release` moved only by a green train.

### A. Raise the session's background limit (a setting)

- **What**: `"env": {"BASH_MAX_TIMEOUT_MS": "43200000"}` (12 hours) in `.claude/settings.json`, or the same variable on the <!-- effort-ok: a setting's value and a documented limit, not effort -->
  cloud environment. Claude Code's documentation says the session reads a committed `env` block in a one-repository
  cloud session, and that a ceiling above 2 hours becomes the background limit ([settings][cc-settings]; [environment
  variables][cc-env]). Claude Code here is 2.1.341, past the 2.1.285 the limit needs [read].
- **Reliability**: ends the 2-hour cut, one of the causes of the week's 20 losses (1.2). A container change still kills the waits.
  The labels and `resume.sh` already cover that (REE-121). Not tried in our cloud session yet [guess: it works as
  documented; one wave tells].
- **Cost**: none. **Risk**: a stuck command lives up to 12 hours. <!-- effort-ok: a setting's value, not effort --> `nightq.sh` and `train.py` have their own time-outs.
- **From Pierre**: an OK, because the setting changes how every session in this repository runs background commands.
- **In `tools/queue/`**: README, "Start every wave with the longest background limit": the new figure.

### B. A stateless stepper: one step per run, the state on GitHub (recommended)

- **What**: one script, say `tools/queue/step.sh`, run every minute. Each run reads the state, takes at most one action,
  writes its log line and exits in a minute or two:
  1. If a train it pushed is on origin for main's current commit: when its CI has finished, merge it (or log it red and
     unqueue the PR); otherwise exit.
  2. Otherwise, for every queued PR at once: read the gates. Ask for the security review where the head has none, once
     per head (`nightq.sh`'s draft-then-ready). Never wait for it.
  3. Take the oldest queued PR whose gates all pass (a version PR first, rule D3) and push its train, as
     `tools/train.py` does today up to "Pushed train/…", then exit.

  `tools/train.py` splits in two: `--push` (steps 1 to 4 of its docstring) and `--land` (steps 5 to 7, found from the
  train branch alone). The train branch and its merge commits already name the PRs and heads, so a lost `$QUEUE_DIR`
  loses nothing. A PR that is not ready stays queued and waits. It is reported once, not skipped. A conflict, a red
  head or a refused description still go to the integrator, as today.
- **Driver**: version 1, a plain loop the integrator starts in the background (`while :; do bash tools/queue/step.sh;
  sleep 60; done`). When the session's limit or a restart kills it, nothing is lost, and the integrator starts it
  again on the stop notice. Version 2, if wanted: the same loop under cron or launchd on a machine Pierre owns (option C).
- **Reliability**: no wait lives in a process, so the 2-hour cut and container changes cost at most one minute. The
  waits that held the line 2,449 minutes this week happen in parallel for every queued PR [measured; the gain, <!-- effort-ok: measured wait, not effort -->
  judgement].
- **Cost**: nothing to buy. GitHub's API allows 5,000 requests an hour: the stepper reads each PR in full only when
  its head or its last update changed (one list call per run) [judgement].
- **Effort**: comparable to the queue's earlier structural PRs #1795, #1634 and #1631 (tooling, 400–1,500 lines): a
  median of 35 minutes of agent time to green checks, 45 minutes to 5.2 hours open to merge (`tools/effort.py`). It
  replaces the core of the queue, so expect several Codex rounds (rule W27) [guess].
- **From Pierre**: nothing beyond this recommendation. It is the integrator's tooling, and the merge contract is unchanged.
- **In `tools/queue/`**: `step.sh` new. `nightq.sh`, `fifoq.sh`, `seqver.sh`, `chainq.sh`, `afterver.sh`, `afterall.sh`
  and `resume.sh` retire, along with the tickets and the arrival lock: the label's time is the order. `prstate.sh`,
  `secreview.py`, `headfind.py`, `thr.py`, `assignver.sh`, `uptodate.sh` and `lib.sh` stay. The README is rewritten.

### C. A process on a machine Pierre owns

- **What**: today's scripts, or B's loop, run on Pierre's own computer (cron or launchd, or a terminal session of Claude
  Code, whose background commands have no cap).
- **Reliability**: no 2-hour cut. It stops while the computer sleeps or is off. The labels keep each PR's place.
- **Cost**: none in money. It needs the repository cloned there, `gh` signed in with a token allowed to merge and to push
  `release`, Python 3 and `flock` (missing on macOS by default) [read: `lib.sh`].
- **From Pierre**: his machine, his credentials, and keeping it awake. That is access, so his OK (AGENTS.md "Always ask first").
- **In `tools/queue/`**: with B, nothing more. Without B, a lock other than `flock` on macOS.

### D. Fewer, larger trains

- **What**: when several PRs are ready together, one train carries up to 3 of them, never a version PR with another.
  Rule W26 already allows this. The queue's README forbids it today, to avoid a stack failing after its first squash.
- **Gain**: one train costs about 87 job-minutes [measured], so 3 PRs in one train save up to two trains of minutes <!-- effort-ok: measured run time, not effort -->
  and of waiting. **Risk**: 18 of 121 trains failed (15%) [measured]. A red batch of 3 needs up to two more trains to
  find the PR at fault, as Mergify splits ([Mergify, batches][mergify-batch]). With 15% of PRs failing alone, batches of
  2 to 3 still save runs [judgement].
- **From Pierre**: nothing. It is W26 as written.
- **In `tools/queue/`**: B's step 3 takes up to 3 ready PRs. Without B, `fifoq.sh`'s one-PR-per-train line changes.

### E. Fewer CI minutes per PR

- **Turn the train's reuse on** (`TRAIN_REUSE=on`, rule W26's agreed path: shadow, then on). The shadow agreed 42 times
  out of 42 [measured]. On those trains, Checks (both unit shards) and `answer cost` do not run again. The unit shards are
  the train's slowest jobs (REE-466 study A: 673 to 718 seconds), so those trains finish sooner, and REE-470's
  missing-shard failure cannot happen on them. **In `tools/queue/`**: `nightq.sh` passes `TRAIN_REUSE=on` (one line), or
  B's step does.
- **The slow replays out of every run** (REE-468, decided) and the plans of REE-466 and #1889: REE-466 puts a shard at
  about 460 seconds without the replays, and slow tests on a PR only when it touches what they read [source: the
  studies].
- **CodeQL**: 10% of the minutes [measured]. On a private repository it also needs a paid licence ([GitHub
  changelog][gh-codesec]). Running it on trains and `main` only, not on every PR push, is a choice to weigh then
  [judgement].

### F. The tests themselves off GitHub's runners (only if the repository goes private)

- **A self-hosted runner** on a machine Pierre owns: the workflows stay as they are, with only `runs-on` changed. Free
  today ([GitHub billing][gh-bill]; the fee postponed, [GitHub, 2026 pricing changes][gh-2026]). GitHub advises against
  self-hosted runners on **public** repositories, because any pull request could run code on them ([GitHub, secure
  use][gh-secure]). On a private one that risk is gone. **Capacity**: a code train is about 87 job-minutes on 2-core <!-- effort-ok: measured run time, not effort -->
  runners [measured]. One machine needs several runner processes to finish a train in under half an hour [guess].
- **Tests in our container, results posted to GitHub**: anyone with push access can post a commit status
  ([GitHub, commit statuses][gh-status]). The merge contract would read that status instead of the Actions jobs. The
  integrator's container has 4 cores and one smoke slot (rule W24). Run there one after another, a train's 87 <!-- effort-ok: measured run time, not effort -->
  job-minutes would take most of an hour per train [guess]. Today's 20 trains a day would not fit without D and E first
  [judgement]. `act` runs the workflow files locally, but needs Docker ([act][act]).
- **From Pierre**: the choice, with the bill in front of him, once the repository is to go private.

### G. Hosted queues, and GitHub Actions for the queue

- GitHub's merge queue is not open to this repository (2.1). The hosted ones cost per user on private repositories and
  would not replace our gates (2.1).
- **The queue as a GitHub Actions workflow** (the proposal of 2026-12-11 on REE-470): a step every 10 minutes is about
  4,300 job-minutes a month, roughly $26 a month <!-- effort-ok: a schedule's cadence, not effort --> on a private repository [measured price × judgement]. Pierre turned it
  down; it also needs a token in GitHub that may merge and move `release`.
- **Claude Code's cloud or desktop scheduled tasks as the tick**: a model session per tick, hourly at best in the cloud
  (2.4). They are good for a daily check of the queue, not for its steps [judgement].

### Ranked

| Rank | Option | Gain | Risk | Needs from Pierre |
| --- | --- | --- | --- | --- |
| 1 | A. Raise the background limit | Ends the losses to the time limit at once (part of 20 a week) | Low; untested here | OK to one setting |
| 2 | E. Train reuse on | Shorter trains on about 40% of them; no shard to wait for | Low; 42 of 42 agreed | Nothing (W26) |
| 3 | B. Stateless stepper | No loss on any cut; PRs' waits in parallel; no skip for "not ready yet" | Medium: the queue's core rewritten | Nothing |
| 4 | D. Up to 3 PRs per train | Fewer trains, minutes and waits | Low to medium: a red batch costs a split | Nothing (W26) |
| 5 | E. The other cuts (REE-468, REE-466, #1889, CodeQL) | The bill, if private; shorter trains | Low; decided or the integrator's call | CodeQL scope, if private |
| 6 | C. Pierre's machine as the driver | Independent of the session | His computer must stay on | Machine and credentials |
| 7 | F. Tests off GitHub's runners | The private bill | Capacity; upkeep | The choice, if private |
| 8 | G. Hosted queues, Actions queue, cloud tasks as the tick | — | Cost per user or per tick; our gates missing | Not recommended |

## 4. The cycle: what cuts "agent done → merged" the most

A PR waits a median of 1.9 hours from its first `queued` label to its merge, and 11 hours at the 90th percentile <!-- effort-ok: measured wait, not effort -->
[measured]. In order of gain [judgement, from 1.1, 1.2 and the sources]:

1. **Never lose a place** (A, then B): 20 restarts a week, each waiting for someone to notice. A covers the time limit;
   B also covers container changes.
2. **Do each PR's waits in parallel, before its turn** (B), as Shopify starts CI when a PR enters the queue. The line
   then only trains PRs that are ready, and the 2,449 held minutes leave the critical path. <!-- effort-ok: measured wait, not effort -->
3. **A PR that is not ready keeps its place** (B). 147 skips in a week each cost a round trip through the integrator.
   The causes are fixed where they start:
   - 14 refusals were the PR description. The agent can run the train's own description check before it hands back:
     `tools/train.py`'s `body_problems`, as a small command [judgement].
   - 17 were conflicts with main. `uptodate.sh` settles the generated and append-only files. The stepper can run it
     for a conflicting PR when its turn nears, then wait for the new head's checks and Codex as for any new head.
   - 53 were "Codex not clean". That is the review loop working (W23, W27), not the queue's fault.
4. **Shorter trains** (E): reuse on, fewer unit-shard minutes, so a train is closer to the 9 minutes of the browser <!-- effort-ok: measured run time, not effort -->
   matrix than to the 14 of today's median.
5. **Fewer trains** (D): two or three ready PRs at once.
6. **Version PRs out of everyone's way** (B): today `seqver.sh` holds every wave for 20 to 42 minutes per version PR, <!-- effort-ok: measured wait, not effort -->
   while its new head waits for checks and Codex. Only the step from "assign" to "merged" must be exclusive among version
   PRs. A normal PR does not touch the VERSION, so it can train meanwhile [read: rule D3, W27].

What this keeps: the merge contract, one train at a time on main (W27), the sheet VERSION one at a time (D3), the
queue's place as a label (REE-121), `release` moved only by a green train (W26).

## 5. Choices for Pierre

1. **The recommendation**: A now, E's reuse now, then B in one PR, then D. No GitHub Actions queue and no hosted
   service. Option C later, only if the session-driven loop proves unreliable.
2. **A's setting**: OK to raise the background limit to 12 hours for every session in this repository? <!-- effort-ok: a setting's value, not effort -->
3. **If the repository goes private**: first E's cuts, then the bill measured again, then a choice between paying, a
   self-hosted runner on your machine, or tests in our container (F).

## Sources

[cc-tools]: https://code.claude.com/docs/en/tools-reference.md
[cc-env]: https://code.claude.com/docs/en/env-vars.md
[cc-settings]: https://code.claude.com/docs/en/settings.md
[cc-sched]: https://code.claude.com/docs/en/scheduled-tasks.md
[cc-desktop]: https://code.claude.com/docs/en/desktop-scheduled-tasks.md
[cc-routines]: https://code.claude.com/docs/en/routines.md
[cc-worktrees]: https://code.claude.com/docs/en/worktrees.md
[gh-bill]: https://docs.github.com/en/billing/concepts/product-billing/github-actions
[gh-2026]: https://github.com/resources/insights/2026-pricing-changes-for-github-actions
[gh-limits]: https://docs.github.com/en/actions/reference/limits
[gh-secure]: https://docs.github.com/en/actions/reference/security/secure-use
[gh-status]: https://docs.github.com/en/rest/commits/statuses
[gh-codesec]: https://github.blog/changelog/2025-03-04-introducing-github-secret-protection-and-github-code-security/
[gh-mq]: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue
[gh-mq-ga]: https://github.blog/changelog/2023-07-12-pull-request-merge-queue-is-now-generally-available/
[gh-mq-eng]: https://github.blog/engineering/how-github-uses-merge-queue-to-ship-hundreds-of-changes-every-day/
[gh-stacked]: https://github.blog/changelog/2026-07-31-stacked-pull-requests-are-now-in-public-preview/
[pragmatic]: https://newsletter.pragmaticengineer.com/p/stacked-diffs
[bors]: https://github.com/bors-ng/bors-ng
[mergify-price]: https://mergify.com/pricing
[mergify-batch]: https://docs.mergify.com/merge-queue/batches
[kodiak]: https://kodiak-docs.netlify.app/docs/billing
[graphite]: https://graphite.com/pricing
[shopify]: https://shopify.engineering/successfully-merging-work-1000-developers
[uber]: https://www.uber.com/en-US/blog/slashing-ci-costs-at-uber/
[zuul]: https://zuul-ci.org/docs/zuul/9.2.0/gating.html
[dora-tbd]: https://dora.dev/capabilities/trunk-based-development/
[dora-small]: https://dora.dev/capabilities/working-in-small-batches/
[tbd]: https://trunkbaseddevelopment.com/
[willison]: https://simonwillison.net/2025/Oct/5/parallel-coding-agents/
[act]: https://nektosact.com/introduction.html

- Claude Code documentation: [tools reference][cc-tools], [environment variables][cc-env], [settings][cc-settings],
  [scheduled tasks][cc-sched], [desktop scheduled tasks][cc-desktop], [cloud scheduled tasks][cc-routines],
  [worktrees][cc-worktrees].
- GitHub: [Actions billing][gh-bill], [2026 pricing changes][gh-2026], [Actions limits][gh-limits], [secure use][gh-secure],
  [commit statuses][gh-status], [Code Security][gh-codesec], [managing a merge queue][gh-mq], [merge queue generally
  available][gh-mq-ga], [how GitHub uses merge queue][gh-mq-eng], [stacked PRs][gh-stacked].
- Merge queues: [bors-ng][bors], [Mergify pricing][mergify-price], [Mergify batches][mergify-batch], [Kodiak
  billing][kodiak], [Graphite pricing][graphite], [Shopify][shopify], [Uber][uber], [Zuul][zuul].
- Practice: [DORA, trunk-based development][dora-tbd], [DORA, small batches][dora-small], [trunk-based development][tbd],
  [Pragmatic Engineer, stacked diffs][pragmatic], [Simon Willison, parallel coding agents][willison], [act][act].
