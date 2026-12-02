# ReefID independent review 07: quality engineering, delivery and operations

| | |
|---|---|
| Perspective | 07, quality engineering, delivery and operations. Mandate: assess how confidently ReefID can be tested, delivered and operated over time. |
| Pinned commit | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (local checkout, read-only). All `path:line` references are at this commit. |
| Live build observed | Build 1583; `index.html` `Last-Modified` 2026-11-26 10:23:21 GMT, read once as a visitor at 13:19 UTC on 2026-11-26. It is the build of the pinned commit (merged 10:22:18 UTC). I did not interact with the live app. |
| Date | 2026-11-26 |
| Author | One reviewer (Claude, model Fable 5.2). No helper agents. |
| Not observed | The real administration, the Google Sheet, the Apps Script project (its quotas, triggers, Deploy log, Timings), Linear, Drive, `docs/reviews/`, GitHub settings that the public API does not show (secrets, notification routing, Pages settings), the Cloudflare and pCloud accounts, any real phone, and any browser engine other than Chromium (the only one installed). Local tools differed from CI: Node 22.23, Python 3.13 and Playwright 1.63, where CI pins Node 26, Python 3.15 and Playwright 1.65.1. |
| One disclosure | A browser probe I wrote opened the local copy without blocking outside hosts. The local copy then made three of its built-in, read-only requests to the live sheet script. Section 2 says what they can and cannot have written. |

## 1. In brief

ReefID's test and delivery machinery is unusually thorough for a project that is 27 days old, and it is run with
discipline: I found no re-run among about 4,300 workflow runs, the tree that a merge train tests is the tree that goes
live, and the built site is played in a browser before it is published. A change reaches production about an hour after its pull request opens
(median over the last 600), and the site is deployed about 48 times a day.

That confidence is uneven. It is high for the logic the tests execute in Node and in Chromium on made-up data. It is
lower in four places that matter more as real people depend on the app:

1. **Recovery of learners' records is untested and coarse.** The answer log is the only reference for progress
   (`docs/rules/sheet.md:171`), it has one weekly copy (`docs/BACKUP.md:27`), nothing monitors that the copy was made
   (`docs/PAGES.md:253`), and I found no record that a restore was ever tried. A loss could cost every active learner up
   to a week of progress.
2. **The backend is released straight to production with no rehearsal and no way back.** The sheet script installs
   itself from a branch every 15 minutes. It is tested only against a 297-line imitation of Google's services, there is
   no second (staging) sheet, the updater does not check that the new version answers, and the branch it installs from
   has no protection. The one multi-day incident so far (33 hours) was on this path.
3. **Every check runs in one browser engine, Chromium.** Learners on iPhones use another one, WebKit, which no test
   runs, and the specifications themselves say "Safari is not checked" (`docs/spec/storage.md:103`).
4. **Operation depends on one person and one account at every point**, and alerts go to a place the owner is
   documented not to read (`docs/rules/ship.md:44`).

A fifth point is about time: the system is sustainable only while agents maintain it. Checks, the faster of the two CI
workflows a week ago, nearly doubled in wall time in two days and is now the slower one; the repository holds about 650,000
words of Markdown and 85 standing rules. None of this is wrong for an alpha, but it is a cost that grows.

I would keep the architecture of delivery (trunk, train, built-and-played artifact, version gating, answer log as the
source of truth). I would change the release path of the backend, the backup, the browser coverage, and who is told
when something breaks. Before an open edition I would move the shared store off Google Sheets (section 9).

## 2. How I looked

- **Reading**: `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, the shipping and sheet rules, `docs/PAGES.md`,
  `docs/BACKUP.md`, `docs/HANDOVER.md`, `docs/SECURITY.md`, `docs/INTEGRATOR.md`, `docs/STATUS.md`, the deploy, storage
  and photo specifications, every workflow in `.github/workflows/`, `tools/train.py`, `tools/health.py`, `sw.js`, and the
  relevant parts of `tools/sync/Code.gs`, `sync.js` and `app.js`.
- **GitHub Actions history** (read-only `gh api`, this repository only): every Deploy Pages run (1,583), the latest 1,000
  runs each of Checks and Smokes (2026-11-20 to 11-26), all Health (197), Candidate photos (211) and Learning check (90)
  runs, the latest 200 Analyses runs, the last 600 pull requests, the logs of the seven failed merge trains in the
  sample, the public health issue, and the branch rules.
- **Running the project's tests**: the fast unit tier on a private copy of the checkout. Result: 3,049 tests, 3,041
  passed, 3 skipped, 5 failed, in 505 seconds. All five failures come from `docs/reviews/` being absent from the review
  checkout (four documentation checks and `tests/subject-neutral-admin.test.js`, which reads a review file when it loads).
  The machine was shared (1-minute load 7 to 14 on 4 cores), so the duration says little; the rule's "about 1-2 min"
  (`docs/rules/ship.md:168`) is for a quiet machine. I started two Playwright smokes and stopped them before they
  finished, so I report no smoke result of my own; the CI history is the better evidence.
- **A static probe**: ESLint 10 with 35 correctness rules that need no knowledge of globals, on the 61 application
  scripts (about 60,000 lines). 35 messages, none a defect on inspection (15 unused locals, 10 intentional array holes,
  9 numeric or regular-expression literals, one `v !== v` not-a-number idiom).
- **Direct observation**: the local copy at phone size, and `admin.html?demo` (Inbox with Reports, Errors, Alerts,
  Health; the Errors view counts app errors, photos not loaded, failed saves and old app versions).
- **A check of a safety rule** in my sandbox (section 5.5).

**The disclosure in full.** Rule D1 gives a recipe so that nothing escapes to Google: map the script's hosts to this
computer with Chromium's `--host-resolver-rules` (`docs/rules/sheet.md:17`). My first probe used it and did not also
abort outside requests. The mapping did not hold in my sandbox, and the page made three plain GET requests to the live
script. I recorded only the host, not the addresses. They are among the reads a local copy is built to make: the photo
statistics (`README.md:48`, `sync.js:102`, `sync.js:139`) and, unguarded by the local switch as well, the public
leaderboard and achievement counts (`progress.js:576`, `progress.js:1267`). Reading `Code.gs` for the statistics read:
without a device id it writes no event (`tools/sync/Code.gs:2364`), and any request can append one row of operation name
and duration to the Timings tab if sampled at 1 in 50 or slower than 5 seconds (`tools/sync/Code.gs:166`). No player
data is sent, and I read no reply. I could not see the sheet to confirm. Every later browser run aborted all requests
off the machine. A side note for the project: the README and the review brief say a local copy sends nothing but the
statistics read; the two reads in `progress.js` are a small exception to that sentence.

## 3. The system as I found it

A static site on GitHub Pages; a Google Apps Script web app writing to one Google Sheet; photos on Cloudflare R2. No
package manager and no build step in development; the deploy stamps content hashes and minifies a staged copy.

- **Tests**: 336 unit-test files (about 3,165 test cases by my count, 15 files tagged slow and left out of the fast
  tier) under `node --test`, and ten Playwright smoke scripts (about 31,000 lines) that CI runs as 17 parallel smoke
  jobs plus a per-answer cost job (`.github/workflows/smokes.yml`). The sheet script is tested by loading the real `Code.gs`
  into Node against `tests/gas.js`, an in-memory stand-in for Google's services (39 test files use it).
- **Delivery**: agents open pull requests; one integrator merges through `tools/train.py`, which builds `main` plus the
  ready heads on a `train/<time>` branch, waits for Checks and Smokes, squash-merges, verifies that `main`'s tree
  equals the tested tree, then moves the `release` branch (`tools/train.py:1`, rule W26 at `docs/rules/ship.md:382`).
  Every push to `main` deploys (`.github/workflows/pages.yml:4`). The sheet script installs whatever higher `VERSION`
  it finds on `release` within about 15 minutes (`tools/sync/Code.gs:3979`).
- **Operations**: an hourly Health workflow (site answers, live build holds `main`'s commits, script answers and is not
  behind, infrastructure sizes; `tools/health.py`), client error reports with build id and source maps
  (`sync.js:1642`, `docs/PAGES.md:280`), a Timings tab, an Alerts tab, a weekly backup to the owner's pCloud, a session
  brief and a night report for the integrator.

## 4. Measurements

All from the public Actions and pull-request history unless stated. Dates are UTC.

| What | Value | Note |
|---|---|---|
| Repository age | 27 days (created 2026-10-31) | 1,621 pull requests, about 60 a day |
| Pull requests #1020 to #1621 | 600 closed, all merged, all authored by the owner's account | Agents act under the owner's identity |
| Open-to-merge time | median 61 min; 10th percentile 15 min; 90th 7.1 h | 600 PRs, 11-16 to 11-26 |
| Deploy Pages runs | 1,583: 1,370 succeeded, 58 failed, 155 cancelled (superseded) | Median 48 successful deploys a day, maximum 125 |
| Deploy duration | median 51 s, 90th percentile 89 s | |
| Site behind `main` after a failed deploy | 35 episodes; median 14.5 min, 90th percentile 54 min, longest 214 min (11-24) | From first failed run to the end of the next good one |
| Deploy failures on 11-25 and 11-26 | 0 of 59 | After the second attempt was added (`pages.yml:174`); the GitHub-side fault may also have subsided |
| Checks, pull requests | 5.4% failed of 628 completed | Includes work in progress |
| Smokes, pull requests | 8.2% failed of 598 completed; of the 53 failed runs off the trains, 41 had exactly one failed job | |
| Merge trains | 7 red in about 300 (6 of 308 Smokes runs, 1 of 272 Checks runs) | Section 5.3 |
| Re-runs | 0 with `run_attempt` above 1 in about 4,300 runs sampled | Rule W23 is followed |
| Checks wall time, median by day | 206, 212, 238, 228, 336, 435, 416 s (11-20 to 11-26) | Unit shard 1 of 2 is the long job: 326 to 512 s |
| Smokes wall time | median 285 s | |
| Cost of one full CI pass | about 68 runner-minutes (Smokes 51 to 56, Checks 11 to 14; 14 runs sampled) | Roughly 10,000 runner-minutes a day; free because the repository is public |
| Health | 33 failed of 197: 1 on 11-21, 24 on 11-22, 8 on 11-23 | One incident, below |
| Longest incident seen | 33 h 10 min, health issue opened 11-21 23:42, closed 11-23 08:52 | Self-update stuck at the 200-version limit; `Code.gs:4029` says 36 hours |
| Analyses report | 54 failed of the latest 200 (17 on 11-20, 3 on 11-21, 24 on 11-22, 9 on 11-23, 1 on 11-24) | Cause not diagnosed by me; two of the days are those of the stuck self-update |
| Sheet script versions | `VERSION = 236` (`Code.gs:69`); 40 commits to `Code.gs` in the last 7 days | |
| Shell churn, last 7 days | `app.js` 60 commits, `quiz.js` 49, `core.js` 34, `fish-game.json` 27 (711 KB gzipped) | Section 6.2 |

By DORA's four measures (deployment frequency, lead time, change failure rate, time to restore), the first two are at
or beyond the top tier DORA describes. The other two are not measured by the project, and I could not measure them from outside:
there is no record that links a change to a later fix. Only 13 of the 600 pull-request titles read like a fix, which
understates the truth because titles here describe the new behaviour.

## 5. Testing: what the suite can and cannot tell you

### 5.1 What it does well

- **The engine is testable by construction.** Pure logic lives in `core/*.js`, assembled into `core.js` and embedded in
  the sheet script, with a CI check that the copies agree (`.github/workflows/checks.yml`, `tools/sync_core.py --check`).
  The app and the server replay progress with the same code.
- **The built artifact is tested, not only the source.** The deploy stages `git archive`, stamps, minifies, then plays
  the copy in a browser before uploading (`pages.yml:98`), and a pull request runs the same build in the `staged` smoke.
- **Performance has a gate.** The work of one answer is counted for three subjects at three history lengths, in a
  session and after a break (18 counts), and held to a budget; one of the seven red trains was this gate catching a real
  overrun (183,144 calls against a ceiling of 170,000).
- **Smokes are mostly hermetic.** Contexts abort every request that does not go to the local server
  (`tests/pages.smoke.js:122`), block service workers where they would escape, and answer photo hosts from local files
  (`tests/photostub.js:1`).
- **Static hygiene is good without a linter.** My ESLint probe found nothing to fix.

### 5.2 One browser engine for a phone audience

CI installs Chromium only (`smokes.yml:127`), and I found no `webkit` or `firefox` launch in `tests/` or `tools/`. Every
browser on an iPhone or iPad runs on WebKit under Apple's rules outside the EU and Japan (App Store Review Guideline
2.5.6), so the learners on iOS are covered by no automated test. The owner uses the app on his own phone a lot (rule W4),
which is one device of manual coverage; I do not know which. The code already knows of differences: a cropped photo shown from its
original "shows the whole photo" on Safari and Firefox (`docs/spec/photos.md:82`), the storage model was reasoned for
Chromium and Firefox and "Safari is not checked" (`docs/spec/storage.md:103`), and the install flow has an iOS branch
tested only by user-agent strings (`tests/install.test.js:57`). The riskiest areas for an offline-first app are exactly
the ones that differ most on iOS: service worker lifecycle, storage eviction, and background sends when a page closes.

Playwright's own guidance is to test across all browsers. There is a real limit: Playwright supports service workers
only in Chromium-based browsers, so the offline path cannot be automated on WebKit with this tool. What I would do:
run a subset on Playwright's WebKit in CI (boot, one question per format, sign-in against the stub, My progress), which
catches layout, CSS and JavaScript differences; and add a short manual pass on one real iPhone and one low-end Android
on a throttled line after any change to `sw.js`, storage or the loader. The admin already records each visit's device
class; that data, which I could not see, says how much weight this deserves.

### 5.3 Nondeterminism: small today, structural in origin

I read the logs of the seven red trains. One was the cost budget (a true catch). Two I could not classify: two tests of
a statistical simulation in the unit tests, and two checks on a card's flow in a fish smoke. The other four read like
timing or chance, not like a defect in the change: "no question with a hint in 60", "a new version did not take over in
the background", "the time away is not counted (read null, looked 2 s, away 2.5 s)" and "no Published toast". This is my
reading of the messages; I could not confirm it. If right, the full suite fails for no reason in roughly 1.5% of runs,
which is the rate Google reported for its own test runs in 2016. With a rule that forbids re-running, each such failure
costs a new train.

The rate is tolerable. The sources are worth removing before the suite grows further: the smokes contain 168 fixed waits
(`waitForTimeout`; 113 in `tests/pages.smoke.js`), which Playwright's documentation discourages as inherently flaky, and
some checks depend on what the random draw happens to serve. No smoke job uploads a trace or screenshot on failure, so
a red job is diagnosed from one line of text. I would seed the app's randomness in every smoke, replace fixed waits by
waits on a condition where one exists, record a Playwright trace and keep it as an artifact on failure, and keep a
count of red trains by cause, so that "never re-run" stays affordable.

### 5.4 The sheet script is tested against an imitation only

`tests/gas.js` is a 297-line stand-in for Sheets, locks, caches, properties and URL fetches. It makes 12,703 lines of
`Code.gs` testable in milliseconds, which is valuable. But nothing compares the stand-in with the real services, and
there is no staging script or sheet where a version runs before it is the production one. The standard advice for a
fake is that its fidelity is itself tested, with the same contract tests run against the fake and the real thing
(Software Engineering at Google, chapter 13; Fowler, "ContractTest"). What a stand-in cannot show: the 6-minute limit
per execution, 30 simultaneous executions per user, lock waits under real concurrency (`lock.waitLock(10000)`,
`docs/spec/sync.md:210`), real latency, authorisation prompts when a scope changes, and limits such as the 200 versions
per project, which is what stopped the self-update for 33 hours.

A second Apps Script project bound to a second sheet, owned by the same account and fed from the train's branch, would
close most of this gap. It would not break rule D1, which protects the real sheet. It is also where a restore can be
rehearsed and a load test run.

### 5.5 A safety net that did not hold where I tested it

The first barrier of rule D1 is in the app: a local or automated browser never sends answers or signs in
(`app.js:3414`). The second barrier is the host mapping quoted above, used in three places in `tests/pages.smoke.js`
(lines 1706, 2447, 2725), in `tests/net.smoke.js:1542` and in `tools/answercost.js:1007`. In my sandbox, a Chromium
launched by Playwright reached `example.com` although I had mapped it to 127.0.0.1, with and without
`--no-proxy-server`. I did not establish the mechanism; outbound traffic in that sandbox goes through a proxy. The
project's notes say the agents' machine also sits behind a proxy (`tools/stack.json:143`). I could not test on the agents' machine, so this
is a hypothesis for it and a fact for mine. The remedy is cheap: a test that maps a neutral host and fails loudly if it
is still reachable, so that the second barrier is known to exist wherever smokes run.

### 5.6 Volume, and who checks the checkers

There are about 135,000 lines of tests for about 60,000 lines of application code. The tests and the code are written by
the same family of agents under the same rules, so they can share a blind spot, and 294 of the 336 unit-test files read
source or documentation text from disk, which suggests a large share of assertions are about how the code is written
(I did not classify them one by one). Such tests are useful as guards for rules, and they are what Google's testing
blog called change detectors when they restate the implementation: they fail on harmless edits and pass on wrong
behaviour. Nothing measures what the suite would miss. Line coverage would say little here. A mutation-testing sample
on `core/` (alter the engine, count the alterations no test notices) is the measure I would trust, run once as an audit
and not on every pull request.

Cost is the other side. Checks went from a median of 228 seconds on 11-23 to 435 on 11-25, and one test file couples
product tests to a prose study. The project already skips smokes for documentation changes; the same idea, tests chosen
by the paths a pull request touches with the full suite on the train only, would cut the roughly three CI passes each
pull request pays before its train.

## 6. Delivery: from merge to a learner's phone

### 6.1 What it does well

The train tests the exact combination that will be on `main`, refuses when `main` moved, and compares trees afterwards.
Version numbers are stamped from content at deploy, so pull requests never conflict on them. The app turns a feature on
only when the script reports the version it needs (rule D4, `docs/rules/sheet.md:93`), which makes the unavoidable gap
between a static site and a self-updating backend safe. The service worker copies unchanged files from the old cache
and retries each file on its own (`sw.js:90`). The reasoning behind the two GitHub-side deploy faults, and the bounded
second attempt that absorbs the current one, is documented with what each log line proves and does not prove
(`docs/PAGES.md:109`). GitHub's own merge queue is not available to a repository owned by a personal account, so
building a train was a reasonable answer.

### 6.2 Every merge is a release, at any hour

There is no place between "merged" and "on learners' phones". Rule W4 says the owner judges new things in use: "ship,
then iterate" (`docs/rules/ship.md:33`), and "a merge to `main` is live on GitHub Pages within a minute or two"
(`docs/rules/ship.md:269`). Deploys happen at every hour of the Manila day, about 50 to 100 in each daytime hour summed
over the 26 days. Three consequences:

- **The owner evaluates in production.** A design he rejects has already been met by learners.
- **Phones re-download constantly.** `app.js` changed 60 times in seven days and `fish-game.json` (711 KB gzipped) 27
  times. At the 86 kbit/s the code quotes for the field station (`sw.js:90`), that one file is about a minute of
  transfer each time it changes, and a learner who opens the app daily can fetch several hundred kilobytes to a megabyte
  of changed shell before the new version takes over (my arithmetic from file sizes, not a measurement on a phone). The
  worker hides this well, but it is bandwidth spent on churn, and it means many builds are in use at once.
- **A bad release has no fast way back.** The deploy always checks out `main` (`pages.yml:47`), so undoing a change is a
  revert pull request through a train: at least the seven minutes Checks now takes, plus the deploy. The only rollback I
  found documented is for the minifier (`docs/PAGES.md:310`).

I would separate merging from releasing. Merge as now; publish each merge to a preview address; promote to production
on a schedule in a quiet hour or on the owner's tap; keep the last good built artifacts so that "go back to build N" is
one action. GitHub Pages offers neither previews nor atomic rollback. Cloudflare Pages, on the vendor that already
holds the photos, offers both: a preview per branch, and a rollback that the documentation describes as changing the
production deployment "instantly".

### 6.3 The backend release path

This is the part of delivery I trust least.

- **No rehearsal.** A version's first run on Google's runtime is its production run (section 5.4).
- **No verification and no way back.** `autoUpdate_` writes the new code, creates a version and repoints the web app
  (`tools/sync/Code.gs:3994` to `4005`). It installs only a higher `VERSION` and refuses a file without `autoUpdate`,
  but it does not call the new deployment to see that it answers, and it cannot return to the previous version. If a
  version failed on load in Google's runtime in a way the Node stand-in did not show, the 15-minute trigger would run
  that same broken code and could not repair itself. Recovery is the owner pasting code by hand in the editor
  (`docs/HANDOVER.md:43`). After 236 versions this has not happened, which is evidence the risk is low, not that it is
  absent. The remedy fits in the same function: after repointing, request the script's own address; if it does not
  answer `ok` with the new version, repoint the deployment to the previous version number and write an alert.
- **The cadence creates manual work.** Forty commits a week to `Code.gs` consume Google's 200 versions per project in
  weeks. The API can create and list versions but not delete them (`tools/sync/Code.gs:4028`), so the owner deletes them
  by hand, and when that was missed the update stopped. Moving `release` once a day instead of at every train would
  divide this by five to ten at no cost to learners, since rule D4 already makes the app wait for the script.
- **The branch is unguarded.** `release` has no ruleset (the API reports `protected: false`; `docs/HANDOVER.md:78` says
  "Not set yet"). A `Code.gs` with a higher version number pushed there runs within 15 minutes under the owner's Google
  authorisation, with access to the sheet. Blocking deletion and force pushes, as planned, is two minutes of settings.

### 6.4 The contract is enforced by convention

`main` is protected against deletion and force pushes only; required checks are "deliberately not set"
(`docs/HANDOVER.md:82`), because the admin's Publish and the photo workflow push to `main`. Every pull request in my
sample was authored by the owner's account. So GitHub cannot tell the owner from the integrator from a subagent, and
the merge contract (`AGENTS.md:33`) rests on prompts, hooks and `tools/train.py` behaving. That has worked. It would be
sturdier if agents used a separate identity (a machine user or a GitHub App), which lets a ruleset require the train's
checks for that identity while still letting the owner's Publish through.

One smaller point in the same family: Python packages are installed by hash (`checks.yml:105`), but the minifier that
produces the production scripts is installed at each deploy with `npm install --no-save terser@5.51.4`
(`pages.yml:84`) and no lockfile, so its transitive dependencies are whatever their version ranges resolve to that
minute. A lockfile in a tools folder with `npm ci --ignore-scripts` would pin them without adding a build step to
development.

## 7. Operations: noticing, recovering, lasting

### 7.1 What it does well

The Health check is better than most small projects have: it detects a site that is behind `main` by reading back the
commit each deploy archived, it detects a stuck self-update, and it publishes sizes against free-tier limits
(`tools/health.py:1`). Client errors arrive with a build id and can be mapped to source lines for builds no longer live
(`docs/PAGES.md:280`). The app is device-first: answers queue on the phone and retry with back-off, so an outage of the
script delays data and does not stop learning. The admin's Inbox gathers reports, errors, alerts and health in one
place.

### 7.2 Backup and restore

Section 1 gave the facts; here is why they compound.

- **Recovery point: up to 7 days.** The backup runs on Sundays (`docs/BACKUP.md:27`). Rule D9 says the log is the only
  reference and "answers it does not have are dropped" (`docs/rules/sheet.md:171`), and devices keep only unsent
  answers, not history (`docs/spec/storage.md:94`). So after a restore, each learner's next sync would replace their
  progress with what the week-old log supports. For assistants preparing to label survey photos within weeks, a lost
  week is a large share of their training. I infer this from the rules; it is exactly what a restore drill would
  confirm or correct.
- **Nobody is told if the backup stops.** The hourly check reports that the backup's age is not exposed, and passes,
  because nothing public shows it; wiring the token is left as a pending decision (`docs/PAGES.md:221`, `:253`). The age
  shows only in the admin.
- **The restore is a written procedure with untested steps** (`docs/BACKUP.md:117`). It names one unverified limit
  (`docs/BACKUP.md:132`) and one secret that is not in the backup and must be re-entered exactly, or every anonymous
  player's identifier changes (`docs/BACKUP.md:126`). Where that secret is kept besides the script's settings is not
  documented in what I read.
- **Copies accumulate.** With the upload link the script cannot delete old files (`docs/BACKUP.md:29`), so removed
  accounts persist in old backups until the owner prunes by hand, which is also a privacy matter.

Google's site reliability book puts it bluntly: nobody wants backups, people want restores, and a recovery process is
known to work only if it is exercised continuously. A daily backup costs one trigger line. A restore drill into the
staging sheet of section 5.4, once now and then on a calendar, turns a document into a capability and yields a real
recovery time. I do not know whether building the file stays inside the 6-minute execution limit as the log grows; the
tests cover 20,000 rows (`tests/backup.test.js:332`).

### 7.3 Who is told, and who can act

A failed Health run e-mails the GitHub account that last edited the schedule and opens one issue
(`docs/PAGES.md:225`); GitHub's documentation confirms that scheduled-workflow notifications go to one user. The owner
"does not browse GitHub" (`docs/rules/ship.md:44`), and the admin's alert card does not read the Health run, "so a stale
site does not reach it from here" (`docs/PAGES.md:214`). In practice an alert is seen when an agent session next runs
the brief, or if the owner reads that mailbox. The 33-hour incident began on a Sunday morning, Manila time, and its
fix needed a person's hands in the Apps Script editor.

More generally, every credential and every manual recovery belongs to one person: the Google account that owns the
sheet and script, the personal GitHub account that owns the repository and Pages site, the Cloudflare account, the
pCloud account, a 90-day admin token (`docs/HANDOVER.md:28`), a yearly token for the analyses job, and the R2 keys. No
expiry is tracked by a check. For a personal project this is normal. For an institute's training tool, and more so for
other organisations, I would want a second custodian with access to each account, a one-page runbook for "the owner is
unreachable for two weeks", alerts delivered to a channel the owner reads on his phone, and the token expiry dates on a
calendar.

One external rule deserves a line in the handover: in a public repository GitHub disables scheduled workflows after 60
days without repository activity. If development ever pauses while the app stays in use, Health, the analyses report
and the weekly photo checks stop silently.

### 7.4 Capacity

The answer log has 27 columns (`tools/sync/Code.gs:47`). The project's check assumes 10 million cells per spreadsheet
(`tools/health.py:59`, with a note that the figure is to confirm); Google's help page read on the day of this review
says 20 million. So the log alone tops out between about 370,000 and 740,000 answers, less with the other tabs;
archiving is listed as not done (`docs/SECURITY.md:320`). Writes wait on one script lock as I read
`docs/spec/sync.md:210`, so write throughput is serial. The public health issue recorded a statistics read taking 7.0
seconds on 11-22, during the stuck update. For one institute's cohort these
ceilings are distant. For an open edition they are near, and no load test exists because there is nowhere to run one. I
could not measure the live script, by the rules of this review.

### 7.5 No stated targets

Nothing I read says what availability, what sync delay or what data loss is acceptable. Without such targets, the
45-minute staleness threshold, the weekly backup and the 5-second timing budget are choices no one can call right or
wrong. Three sentences agreed with IMR's trainers (for example: the quiz works offline at all times; an answer is safe
on the server within an hour; no more than one day of answers can ever be lost) would let every operational decision
above be judged against something.

## 8. Sustaining it over time

The delivery system is tuned for agent throughput with one human approver. Its numbers are remarkable, and they show
the dependence: 60 pull requests a day, 458 numbered questions to the owner in 26 days (`docs/STATUS.md:47`), about
650,000 words of Markdown across the repository (264 files under `docs/` alone, without the reviews folder), 85 rules,
202 decision records, a 12,703-line single-file backend and a 13,793-line admin script. I do not think one person could
maintain this by hand at anything like this pace, and a new human contributor would need days to read the rules alone. The project knows the pressure: its rules record a machine brought down at load 16
(`docs/rules/ship.md:340`), a week in which more than half the agent quota went on a handful of pull requests
(`docs/rules/ship.md:433`), and a decision to put guards in place of prose rules where a rule kept being broken
(`docs/decisions/2026-11-18-guards-not-prose.md`).

External evidence points the same way. DORA's 2024 report estimated that higher AI adoption went with lower delivery
stability and named small batches and robust testing as the fundamentals that still decide outcomes; its 2025 report
describes AI as an amplifier of the system it is placed in. ReefID has the small batches and the testing. What it lacks
is a measure of stability, so it cannot tell whether speed is being paid for later.

Three things I would do about it:

- **Measure failure, not only flow.** Label each pull request that repairs a shipped defect with the pull request that
  introduced it, and record each incident with its start, detection and end. That gives change failure rate and time to
  restore for the cost of a label.
- **Treat CI time as a budget.** It is free only while the repository is public; at about 10,000 runner-minutes a day
  it would be a real bill otherwise, and the content's uncertain rights (`README.md:111`) make a private repository a
  plausible future.
- **Plan the end of alpha.** Rule W3 allows old app versions to break (`docs/rules/ship.md:17`). The day a second
  organisation depends on the app, releases need notes, a version learners can quote, and a tested upgrade path for
  stored progress. I found an instance layer for content (`tools/instance.py:1`), but no description of how a second
  deployment would be hosted, updated and backed up; with the current design each one would be another self-updating
  script in another Google account.

## 9. Questioning the foundations

The brief invites this. Two foundations shape most findings above: Google Sheets with Apps Script as the shared store,
and GitHub Pages as the host with production as the only environment.

**Why they were right to start with.** No cost, no server, the owner can open the data in a spreadsheet, agents can read
it through a connector, and learners need no Google account. For a first cohort that was the fastest path to a working
tool.

**What they now cost.** Around the store the project has had to build a self-updater, a release branch, a version
counter with manual clean-up, a home-made spreadsheet exporter for backups, a stand-in for Google's services, timing
samplers, lock handling and version gates. That is real engineering spent on making a spreadsheet behave like a
service, and it still leaves no staging, no rollback, weekly recovery and a ceiling in sight.

**Three options.**

| Option | What changes | Gains | Costs and risks |
|---|---|---|---|
| A. Harden what exists | Staging script and sheet; post-install check and repoint; daily backup, monitored, with a drill; `release` moved daily; archive tab for old answers | Weeks of agent work at most; keeps the owner's spreadsheet view; fixes the most likely failures | Ceilings remain; tests still run against an imitation; every new deployment repeats the setup |
| B. Move the store to Cloudflare Workers with a D1 database | The script becomes a Worker that imports `core.js` directly; answers go to SQL tables; a scheduled export keeps a read-only spreadsheet for the owner if wanted | Tests run in the same runtime as production (Cloudflare's local simulator); named staging and production environments; versioned deployments with rollback; point-in-time recovery to any minute of the last 7 days on the free plan, 30 on the paid one; no version limit, no script-wide lock; the free plan allows 100,000 rows written a day | A migration of live records, which rule D9's replay makes checkable row for row; the owner loses direct editing of data; photos and backend with one vendor; a new skill set for whoever operates it |
| C. B, plus hosting on Cloudflare Pages | Previews per branch, instant rollback, no artifact fault | Solves section 6.2 at the platform level | Leaves the GitHub Pages address: installed apps and offline caches start again on a new origin (the project already notes this for a domain move, `sw.js:9`), and progress kept only on the device of a learner who never signed in would not follow without a migration step |

My view: do A now, because it is cheap and addresses the failures most likely to hurt IMR's assistants this season.
Decide on B before any open edition, with evidence from A: the answer growth rate, the timing percentiles the sheet
already records, and one load test on the staging script. Rule W3 says the effort of a migration is not an argument
during alpha, which makes this the cheapest moment the project will ever have to change its store. I hold this view
with moderate confidence: I could not see the real load, the real timings or how much the owner relies on opening the
sheet directly.

## 10. What I would keep

- The answer log as the source of truth with replay under versioned rules; it is what makes a migration or a restore
  verifiable.
- The device-first design with queued answers and version-gated features.
- The merge train, its tree comparison, and the rule against re-running failed jobs.
- Building, stamping and playing the staged copy before publishing.
- The Health check's read-back of the published commit, and client error reports with build id and source maps.
- The per-answer cost budget in CI and the machine slot that protects a shared machine.
- Pinned tool versions in one file with a CI check, and Dependabot for the rest.
- Decision records and rule identifiers, with tests that a document's references still exist.

## 11. What I would change, in order

1. **Daily backup; alert on its age; one restore drill** into a staging sheet, timed, with the missing-secret step
   exercised. Write down the acceptable loss.
2. **A staging Apps Script project and sheet**, fed from the train branch; run a small contract suite against it; use it
   for the drill and one load test.
3. **Post-install verification and repoint in the self-updater**; move `release` once a day; protect `release`.
4. **Alerts where the owner reads them, and a second custodian** for each account, with a short absence runbook and an
   expiry calendar. Note GitHub's 60-day rule.
5. **A WebKit subset in CI and a real-device pass** after changes to the worker, storage or loader.
6. **Separate merge from release**: a preview address at every merge, promotion on a schedule or a tap, and a one-step
   return to a previous build.
7. **Make nondeterminism visible and smaller**: seeded smokes, fewer fixed waits, a trace artifact on failure, red
   trains counted by cause, and a canary for the host-mapping barrier.
8. **Measure stability**: link fixes to causes, log incidents, and run one mutation-testing audit on `core/`.
9. **A separate identity for agents** so the platform can enforce the contract; a lockfile for the deploy's minifier.
10. **Choose tests by changed paths on pull requests**, full suite on the train.

Items 1 to 4 are small and protect people's records; I would not wait for anything else to do them.

## 12. What needs checking with people or real data

- **Device mix**: the share of visits from iOS, from the admin's visit records. It sets the priority of item 5.
- **The real line**: on the field station's connection, how long does a learner wait for a new version, and do they
  notice? One observed session with a throttled phone would answer it.
- **Tolerable loss and delay**: ask IMR's trainers what a lost day or week of an assistant's progress would mean for
  their schedule. This sets the backup frequency and the recovery target.
- **How the owner learns of a failure today**, and how long it takes when no agent session is open: one unannounced test
  alert on a weekend would measure it.
- **Whether releases during training hours disturb learners** (a card that changes, a reload): the error and event
  records by hour against deploy times could show it; I had no access.
- **The owner's question load**: 458 numbered questions in 26 days. Whether that pace is sustainable for him is a
  matter for him, and it bounds everything else.

## 13. Uncertainties and limits

- I measured CI and delivery from public history; I did not see the sheet, the script's Deploy log or Timings, so
  statements about backend behaviour in production rest on the code, the documents and one public health issue.
- My reading of four red trains as nondeterminism is an inference from failure messages; I did not check whether the
  same pull requests then merged unchanged.
- The consequence I describe for a restore (learners losing up to a week) follows from rule D9 and the storage
  specification; no one has run it, including me.
- The host-mapping result is from my sandbox. The agents' machine may differ.
- The share of tests that restate implementation is not measured; "294 files read text from disk" is a proxy.
- My local unit run used Node 22, not CI's Node 26, on a loaded machine, without `docs/reviews/`.
- Cloudflare's limits and features are from its documentation on the day of the review, and I have not built the
  alternative; migration effort is an estimate of kind, not of size.
- Change failure rate and time to restore are unknown. The absence of visible incidents beyond the three in section 4
  (the stuck self-update, the deploy failures, the stuck Pages lock of 11-01 in `docs/PAGES.md:3`) is weak evidence,
  since nothing records them systematically.
- The project's Bash guard was active in my session and refused an in-place file edit; I used the file tools as it
  asks. It did not limit the review.

## 14. Sources

External:

- DORA, the four key metrics: <https://dora.dev/guides/dora-metrics-four-keys/>
- DORA, Accelerate State of DevOps 2024 (AI adoption, stability and throughput; small batches):
  <https://dora.dev/report/2024> and <https://cloud.google.com/blog/products/devops-sre/announcing-the-2024-dora-report>
- DORA, State of AI-assisted Software Development 2025: <https://dora.dev/dora-report-2025/>
- Google Testing Blog, "Flaky Tests at Google and How We Mitigate Them" (2016):
  <https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html>
- Google Testing Blog, "Change-Detector Tests Considered Harmful" (2015):
  <https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html>
- Software Engineering at Google, chapter 13, Test Doubles (fidelity of fakes):
  <https://abseil.io/resources/swe-book/html/ch13.html>
- Martin Fowler, "ContractTest": <https://martinfowler.com/bliki/ContractTest.html>
- Petrović et al., "Practical Mutation Testing at Scale" (2021): <https://arxiv.org/abs/2102.11378>
- Site Reliability Engineering, chapter 26, Data Integrity ("what people really want are restores"):
  <https://sre.google/sre-book/data-integrity/>
- The Site Reliability Workbook, Implementing SLOs: <https://sre.google/workbook/implementing-slos/>
- Playwright, Best Practices: <https://playwright.dev/docs/best-practices>
- Playwright, Service Workers ("only supported on Chromium-based browsers"): <https://playwright.dev/docs/service-workers>
- Playwright, `page.waitForTimeout` (discouraged): <https://playwright.dev/docs/api/class-page#page-wait-for-timeout>
- Apple, App Store Review Guidelines, 2.5.6 (WebKit): <https://developer.apple.com/app-store/review/guidelines/>
- Google Apps Script quotas: <https://developers.google.com/apps-script/guides/services/quotas>
- Apps Script API, `projects.versions` (create, get, list):
  <https://developers.google.com/apps-script/api/reference/rest/v1/projects.versions>
- Google Drive help, files you can store (Sheets: "up to 20 million cells", read 2026-11-26):
  <https://support.google.com/drive/answer/37603>
- GitHub Pages limits: <https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits>
- GitHub, disabling and enabling workflows (scheduled workflows and 60 days of inactivity):
  <https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows>
- GitHub, notifications for workflow runs:
  <https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs>
- GitHub, merge queue availability:
  <https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-a-pull-request-with-a-merge-queue>
- Cloudflare D1 Time Travel: <https://developers.cloudflare.com/d1/reference/time-travel/>
- Cloudflare D1 pricing and limits: <https://developers.cloudflare.com/d1/platform/pricing/>
- Cloudflare Pages rollbacks: <https://developers.cloudflare.com/pages/configuration/rollbacks/>
- Cloudflare Pages preview deployments: <https://developers.cloudflare.com/pages/configuration/preview-deployments/>
- Cloudflare Workers testing (local runtime): <https://developers.cloudflare.com/workers/testing/>
- Cloudflare Workers rollbacks: <https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/>

How far I checked each one in this session. Opened and read: the SRE data-integrity chapter, Playwright's best
practices and service-worker pages, Apple's guideline, the Drive limits page, GitHub's notifications page, the
mutation-testing paper's record, and Cloudflare's pages on D1 pricing, Pages rollbacks and Workers rollbacks. Read
through search-result summaries only: the DORA 2024 and 2025 reports, the Google flaky-tests post, the Apps Script
quotas, GitHub's pages on Pages limits, disabled scheduled workflows and merge queue, and D1 Time Travel. Cited from
prior knowledge and not re-opened: the DORA four-keys guide, the change-detector post beyond its title, Software
Engineering at Google, Fowler, the SLO chapter, the Apps Script API reference, Playwright's `waitForTimeout` entry, and
Cloudflare's pages on preview deployments and Workers testing.

Project evidence is cited inline as `path:line` at the pinned commit. The Actions and pull-request figures come from
the repository's public API on 2026-11-26; the scripts that computed them, the run lists and four screenshots (the
local Home at 390 px, and the admin demo's Inbox, Alerts and Errors views at 1280 px) are in the reviewer's scratch
folder `work/07/`.
