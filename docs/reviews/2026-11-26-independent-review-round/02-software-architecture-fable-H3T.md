# ReefID: software architecture and maintainability

| | |
|---|---|
| **Perspective** | 02, software architecture and maintainability |
| **Reviewer** | One independent reviewer (Claude, model Fable 5.2), working alone. No helper agents were started. |
| **Pinned commit** | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (local checkout `/home/user/reefid-review-7cbd546`) |
| **Live site observed** | Build 1583 (`<meta name="build">`), `index.html` Last-Modified Thu 26 Nov 2026 10:23:19 GMT, shell cache `reefid-shell-v916d1a07d9`. Static files only, fetched as a visitor; no question answered, nothing sent. |
| **Date** | 2026-11-26 |
| **Not observed** | The real Google Sheet, the Apps Script endpoint and its response times (never called, by the review's rule: my browser runs blocked its host); the real administration; real players' data and volumes; Linear, Drive and `docs/reviews/` (excluded for independence); the git history before the last 50 commits (the checkout is shallow); the GitHub Actions run history. |

Evidence is cited as `path:line` at the pinned commit. Measurements are mine unless a source is named. Scripts and
screenshots are in the review's scratch folder (`work/02/`), described in words here.

## 1. Summary

ReefID has two architectures of very different quality, one on top of the other.

**The conceptual architecture is strong, and I would keep nearly all of it.** Every answer is an event in an
append-only log. One deterministic scoring engine (`core.js`) runs on the phone, in the admin and in the server
script, so progress is derived state that can be recomputed when the rules change. The engine does not name a
subject: corals, fish and sea slugs are entries of one registry. Content and curation are versioned data. Loading is
tiered for a line measured at about 86 kbit/s, and the app works offline. Guards in CI hold these properties in place.

**The physical architecture is a prototype's, stretched a long way.** The database is a spreadsheet behind one
global lock, served by a script that checks every 15 minutes for a new version of itself and installs it. The
browser code is 37 classic scripts that share one global scope of about 3,100 names, with no modules, no linter and
no type check. More than half the unit-test files reach the code by cutting its source text between two markers. The
lists a bundler would generate are kept by hand and checked by custom tools.

The project compensates for each of these weaknesses, with unusual thoroughness: 134,600 lines of tests against 68,000
lines of application code, 100 Python tools, 28 version gates, a merge train, an hourly health check. The compensation
works. In my runs the code was internally consistent, and the tests caught four of the six real behaviour changes I
planted (section 4.9).
But the compensation is now a large part of the system and of the cost of every change, and it is growing at about
60 merged pull requests a day.

Three changes matter most, in this order:

1. **Move the back end to a real store with a normal deploy**, keeping the log-and-replay design unchanged
   (section 4.2). The spreadsheet is the main obstacle to a second organisation and to an open edition.
2. **Give the browser code module boundaries and static checking, without a framework and without a development
   build** (section 4.3). Native ES modules keep "the files are what the server shows".
3. **Separate content, instance and release from the code repository's `main`** (sections 4.5, 4.6, 4.8): subjects and
   instances as data packages, content rights that do not need a code token, and a release step between "merged" and
   "on every player's phone".

One decision has to come before the first and third: whether other organisations get **their own copy** (a fork, a
sheet, a deployment each) or **a place in one hosted system**. The code currently prepares both, and they pull the
design in different directions (section 4.5).

I also question one part of the framing. "A static site on free tiers with no build step" was the right frame for
a prototype for one class. The product in the brief is a platform with roles, live classes, analytics, several
organisations and an open edition. The parts of the old frame worth defending are narrower than its slogan: nothing
between the source and what runs in development, and no dependency in what players download. Both survive every
change proposed here.

The owner's rule of 2026-11-26, "in alpha, the effort of a refactor is never an argument"
(`docs/decisions/2026-11-26-refactor-effort-no-argument.md`), is the right rule for these changes. The risk I see is
the opposite one: that feature speed keeps winning the queue, and consolidation is never the next task.

## 2. How I looked

- **As a newcomer**: I ran the pinned commit on a local server and drove it with Playwright as a Pixel 5 with a 4×
  CPU slowdown: Home, the welcome tour, the first-launch question, a first coral question and its feedback, Coral
  basics, the genus list, My progress, the identification key, the fish quiz, and the admin demo. Screenshots: the
  tour's first card ("What do you want to start with?" over three subject cards); the question "How well do you know
  corals?" with three answers; a wrong answer's feedback (the photo of the genus shown and of the genus I picked, one
  decisive line, "More" and "Next"); the admin demo's Activity page (4 counters and a sessions table at phone width).
  The product is polished and coherent. That matters for this review: the weaknesses below have not reached players.
- **By reading**: `docs/ARCHITECTURE.md`, the specs it points to, `docs/SECURITY.md`, `docs/PAGES.md`,
  `docs/BACKUP.md`, the rules, the decision records, and the code of the loader, the service worker, the core, the
  quiz's answer path, the sync client and the sheet script.
- **By measuring** (scripts in the scratch folder): sizes by load tier, locally and on the live site; global names
  and cross-file references; how each unit test reaches the code; which core exports each surface uses.
- **By experiment**: the project's fast test tier; TypeScript's checker on the unchanged scripts; eight single-token
  mutations on a scratch copy.
- **External references**: vendor documentation for the limits that bear on the design, and the standard literature
  on modules, event logs, brittle tests and software evolution (section 8).

## 3. The system in numbers

| Measure | Value | Source |
|---|---|---|
| Dated record | 2026-10-31 to 2026-11-26, 27 days | earliest dates in `docs/`; `tools/sync/HISTORY.md:895` (v6, 2026-11-04) |
| Pull requests | #1621 at the pin, about 60 a day | `git log` |
| Deploys | 1,583 (the live build number is the deploy's run number) | live `index.html`; `docs/PAGES.md:196` |
| Server script versions | 236, about 10 a day | `tools/sync/Code.gs:1`, `:69`; `docs/spec/sync.md:1067` |
| Coral progress-rules versions | 15, each a full replay of every player | `core/rules.js:33-134` |
| Browser JavaScript | 60,100 lines at the root: players' pages 19,900, admin 31,600, shared core 8,250; plus 7,700 in `proto/` | `wc -l` |
| Largest files | `admin.js` 13,794 lines (819 KB), `core.js` 8,247, `analysis.js` 5,183, `app.js` 4,666 | `wc -l` |
| Server script | 4,453 lines of its own, plus an embedded copy of `core.js` (8,248 lines) | `tools/sync/Code.gs:4454`, `:12702` |
| Tools | 100 Python files (27,200 lines), 25 Node files (9,300 lines), 13 workflows (1,502 lines) | `tools/`, `.github/workflows/` |
| Tests | 134,600 lines; 336 unit-test files (3,049 tests in the fast tier, about 18,800 assertions); 10 Playwright smokes (30,800 lines) | `tests/` |
| Living documentation | about 411,000 words, plus 202 decision records | `wc -w` on `docs/`, `AGENTS.md`, `README.md`, `CONTRIBUTING.md` |
| Players | not visible to me; a spec's example line reads "fitted on 2,000 answers" and the demo shows 17 made-up players, so I assume a class-sized group | `docs/spec/analyses.md:80` |

Read together: a four-week-old system of roughly 110,000 lines of code and tools and 135,000 lines of tests, for
what appears to be one class-sized deployment, written almost entirely by AI agents under one owner who does not
hand-write the code. Any judgement of maintainability has to start from that last fact. The maintainers are agents
with a limited context window, and the owner maintains through rules, questions and reviews.

## 4. The choices that matter

### 4.1 The answer log as the source of truth, with one engine replayed everywhere: keep, and harden the schema

**What it is.** Each answer is a row of the `Answers` tab with what was shown, what was answered, the choices, the
time, the mode and how the app scored it (`tools/sync/Code.gs:23-46`). Progress is recomputed from that log by
`replayProgress`, the same function on the device and in the server script, which embeds `core.js` byte for byte
(`tools/sync_core.py:23-29`). A new rules version makes every device adopt a replay (`core/rules.js:33-134`).

**How it serves the project.** This is the best decision in the system. It is event sourcing in the textbook sense
(Fowler), and it is why the project could change its learning model 15 times in three weeks without losing a player's
history, fit analyses on the raw log, and attach photo statistics to it. It also makes every other change in this
report safe to attempt: any new store can be validated by replaying the log and comparing the result.

**What I would change.** The log's schema is implicit and stringly typed.

- The question's format is a suffix string built by concatenation, `quiz|d|f|c|h|sc|k3|t|x`, which the server reads
  "at the end" (`quiz.js:971-996`). Each new format adds a letter and an ordering rule.
- Readers take the first twelve columns by position and the rest by name (`tools/sync/Code.gs:23-26`).
- The replay always runs today's code. Older rules versions exist as prose (`why:` strings), not as runnable code, so
  a past state cannot be reproduced exactly.

I would write the answer event down as a versioned schema (a JSON Schema file, validated on both sides, with the mode
as fields rather than suffixes), keep a field for the schema version, and treat a daily export of the raw log to plain
files as part of the product. Today the only second copy is a weekly spreadsheet export (`docs/BACKUP.md:1-6`), so up
to seven days of the one irreplaceable asset can be lost.

### 4.2 A spreadsheet and a self-updating script as the only back end: plan the move now

**What it is.** One Apps Script web app, public and anonymous by design, in front of one Google Sheet
(`tools/sync/appsscript.json`). It dispatches on the shape of the posted object (`tools/sync/Code.gs:287-316`), takes
one script-wide lock of up to 20 s for writes (`:146-147`, `:318`), and stores a player's data as JSON in cells, cut
into 45,000-character chunks (`:111-113`). It installs its own new versions from the `release` branch every 15
minutes (`docs/spec/sync.md:1055-1066`).

**How it has served.** Very well as a bootstrap: no cost, no accounts for players, and an owner who can open the
data. The script is also properly testable, because the tests carry an in-memory stand-in for the Apps Script
services (`tests/gas.js`, used by 39 files in `tests/`). I would not call this choice a mistake. I would call it outgrown.

**What it costs now.**

- **Every write is serialised, and reads grow with the log.** A save that carries answers reads the whole Id column
  of `Answers` to drop duplicates (`tools/sync/Code.gs:478-485`), under the global lock, and a device sends roughly
  one request per answer (`sync.js:1031`; `docs/SECURITY.md:74`). The `Activity` tab is one `QUERY` formula over the
  whole log (`tools/sync/Code.gs:54`). A spreadsheet has no index and no transaction, so the script rebuilds both by hand. The
  project measures this (`docs/spec/sync.md:880-894`) and plans to move the log "on a measured threshold"; that is
  sound, but latency is only one of the costs.
- **Two deployables with different clocks.** The site deploys in about a minute on every push; the script follows
  within 15 minutes and only after a merge train. The app therefore has to handle a server older or newer than
  itself, and does so with named gates: I count 28 distinct `*_SHEET` version constants in the browser code, a floor
  that is raised by hand (`core/rules.js:225-255`), and rule D4. Each gate is correct. Together they are a tax on
  every feature that touches both sides.
- **Platform limits that have already bitten.** Google keeps 200 versions per script and the API cannot delete one;
  at about 10 versions a day the script stopped updating itself on 2026-11-22 until a person cleaned up
  (`docs/spec/sync.md:1067-1070`). Google's published quotas also give a consumer account 90 minutes of trigger
  run time a day and 30 simultaneous executions [G1]. The 15-minute trigger also runs migrations, leaderboard
  replays and the statistics fold (`docs/spec/sync.md:1064-1066`); whether it is near 90 minutes a day is on the
  Timings tab, which I could not see.
- **A ceiling on the open edition.** Anonymous play is capped at 6,000 answers per 6 hours for all anonymous
  players together (`docs/SECURITY.md:74-76`). That is right for one class and a hard wall for a public edition: about
  60 anonymous learners doing 100 answers each.
- **Multi-organisation operation.** The recorded direction is "one shared sheet now, one per organisation in the
  medium term" (`docs/ANSWERS.md:721`). One sheet per organisation means one script deployment per organisation, each
  with its Google Cloud project, its self-update and its 200-version clean-up, run by people who are not the owner.
- **Trust.** The script runs as the owner's Google account, takes its code from a branch, and receives the admin's
  GitHub token to check it (`docs/SECURITY.md:18`). The project documents this chain honestly and has narrowed it
  (the `release` branch, minimal OAuth scopes). It remains a long chain for a system that will hold other
  organisations' learners.

**A small correction.** The docs take the Sheets limit as 10 million cells "to confirm"
(`docs/PAGES.md:235`). Google announced 20 million on 2026-09-10, for personal accounts too [G2]. The headroom is
double what the health check assumes. This does not change the argument: the cell count was never the binding limit.

**What I would do instead.** Keep the design, change the substrate. The closest fit to how the project already works
is a Cloudflare Worker with a D1 (SQLite) database, because the project already runs its photos on Cloudflare R2:

- the Worker imports `core/*.js` as modules, so the embedded copy and `tools/sync_core.py`'s cut-and-join go away;
- answers get a primary key on their id (the duplicate check becomes a constraint), an index per account and
  subject, and an `instance` column from the first day; a save is a transaction on one account, not a global lock;
- the deploy is one atomic step from the merge train, with instant rollback and no version limit, so most gates
  shrink to one "minimum API version";
- the free plan allows 100,000 requests a day and, for D1, 5 million rows read and 100,000 written a day, failing
  hard beyond that since September 2026; the paid plan starts at 5 USD a month [C1][C2];
- the spreadsheet stays as a read-only mirror or an export for the owner, so "I can open the data" survives.

The migration can be rehearsed objectively because of 4.1: import a backup, replay every account, compare with the
stored progress. The existing fake (`tests/gas.js`) and the sync tests are already an executable specification of
the endpoints.

**Honest counter-arguments.** The script works at today's scale; a move adds a deploy secret and SQL migrations; the
owner loses in-place cell edits (the sheet is already read-only for agents); and if ReefID stays one IMR deployment for
good, staying on the sheet and simply not adding to it is a defensible choice. A Postgres service with real
authentication (Supabase, for instance) is the alternative if stronger sign-in becomes a requirement (4.7). My
recommendation depends on the product direction in the brief (other organisations, an open edition) being real.

### 4.3 One global scope, no modules, "no build step": change the mechanism, keep the principle

**What it is.** The players' page loads 18 classic scripts in tiers (`index.html:45-62`); the admin page lists 22,
three of them fetched on demand (`admin.html:44-68`). A top-level `const` or `function` in one file is visible in
all the others. `core.js` adds its 421 exports to the page's globals (`core.js:7822`, `:8246`). I count about 3,100
top-level names across 37 scripts.
The files depend on each other in cycles: by my (approximate) name matching, `quiz.js` uses about 120 names declared
in `app.js` and `app.js` about 50 declared in `quiz.js`. CI runs Prettier and the tests; there is no linter and no
type check. "No package.json" is recorded as the owner's rule (`.github/dependabot.yml:4`).

**What the principle protects.** The source is what runs; nothing ships that the owner did not see; there is no
dependency in what players download. Those are real virtues, and the measured payload shows it: the live Home needs
134 KB of scripts gzipped (10 files, 362 KB minified), all script tiers together 244 KB.

**Where the principle is already gone.** The deploy has a build: it cuts the curation for players, minifies with
terser, and stamps content hashes twice (`tools/build_site.py:1-17`). `core.js` is generated from 23 parts and copied
into the server script (`tools/sync_core.py:36-60`). The workflows install terser and Playwright with
`npm install --no-save` at pinned top-level versions and no lockfile (`.github/workflows/pages.yml:84`,
`smokes.yml:126`), so the transitive dependencies of the minifier that produces what players run are not pinned. A
`package.json` holding only development tools, with a lockfile, would be stricter than the present arrangement.

**What the global scope costs.**

- **Tests cannot import the code.** 184 of the 336 unit-test files cut a block of a browser script between two text
  markers and evaluate it in a `vm` with hand-made stand-ins (537 `block(` calls). The helper's own header describes
  the failure this caused: "a reworded comment or a moved function made indexOf return -1 and the test ran the wrong
  span, or nothing, silently" (`tests/block.js:1-8`). Moving or renaming code breaks tests that have nothing to do
  with behaviour.
- **Everything is exported so that it can be tested.** Of the 421 core exports, 261 are referenced by a player
  script, 80 only by the admin or the server script, and 80 by none of them (tools and tests only). All 421 ship to
  every phone: `core.js` is 57 KB of the 134 KB gzipped that Home waits for.
- **Duplicated helpers.** The admin does not load `app.js`, so it declares its own: 37 top-level names exist in both
  the players' and the admin's scripts, among them `esc`, `store`, `img`, the R2 fallback helpers and `SYNC_URL`
  (`app.js:8` and `admin.js:37`; `app.js:3407` and `admin.js:9452`). A decision record notes the hazard in passing:
  "an admin function shares each name" (`docs/decisions/2026-11-18-architecture-steps-3-4.md`).
- **Renames are campaigns.** Renaming the tree engine needed a test that lists retired names so that a branch cut
  earlier fails on its train (same record). With modules, an unresolved import fails by itself.
- **Hand-kept manifests.** The service worker's shell list (`sw.js:25-89`), the tier list in `index.html`, and the
  Lab's file list are kept in step by `tools/check_versions.py` and `tools/stamp_versions.py`. A bundler's manifest
  would generate all three. One sign of drift: the worker's comment says the shell is "about 1 MB" (`sw.js:93`); the
  live shell is 59 files and 1.75 MB transferred, 44% of it `fish-game.json`.

**An experiment.** I ran TypeScript 6.0.2 as a checker (`checkJs`, non-strict) over the 17 player scripts exactly as
they are, treated as global scripts in load order, with the core's exports declared `any`. It reported 460
diagnostics: 368 are DOM typing noise (`Element` against `HTMLElement`), 35 are names it cannot see because they are
defined inside wrapped files or the inline loader, and the remaining 57 are of similar kinds (callbacks inferred as
taking no argument, DOM properties). In the sample I read (9 "extra argument" sites) none was a defect. Two conclusions: the code is consistent today, which speaks well
of the smokes; and static checking is cheap to adopt, because the distance to a clean run is small.

**What I would do.**

1. Now, with no code change: run the type checker and a linter's undefined-name and redeclaration rules in CI against
   a baseline that can only shrink.
2. Make `core/*.js` real ES modules. This is nearly mechanical, since the core already has an explicit export list.
3. Convert the browser scripts to native modules, leaves first. Development stays buildless
   (`<script type="module">`); the deploy bundles one file per tier with content hashes and writes the manifest that
   the service worker and the preload tags read.
4. Convert tests from text slices to imports as each file becomes a module.

The real work is step 3's cycles between `app.js`, `quiz.js`, `model.js` and `sync.js`. Resolving them is not a cost
of the migration; it is the benefit, because it forces the question of which part owns which state (Parnas [P1]).

I would not add a UI framework. The payload and the offline behaviour are assets, and nothing I saw needs one.

### 4.4 The question as implicit state: make it an object

The quiz flow keeps its state in module-level variables set by one function and read by another
(`quiz.js:47`, `:58-60`, `:2500`: `EXAMQ`, `TYPEDQ`, `SCIQ`, `SHOWNQ`, and others). The scoring path reads part of its
input from the page: the choices offered and their count come from `querySelectorAll('[data-c]')` at answer time
(`quiz.js:947-952`). `app.js`, `quiz.js` and `model.js` declare 73 top-level `let` variables between them.

It works, and the project has built a careful memoisation layer with a self-check around it (`app.js:300-330`). But
each new format (typed answers, Find the X, comeback questions, reserve photos, scientific names) has added flags to
this implicit machine and a letter to the mode string. For a platform whose value is new formats and new subjects,
I would make the question a plain object: `plan(state) → Question`, `answer(Question, input) → AnswerEvent`, with the
page only drawing a `Question` and collecting an input. Formats then become entries in a table, testable without a
page, and the event of 4.1 is built in one place. This fits naturally into the module migration.

### 4.5 Subjects and instances: decide between "a copy each" and "one hosted system"

**What is good.** "The engine never names a subject" is a rule (S1) and is enforced by tests. `SUBJECTS` describes
each subject as data (`core.js:660` onward), and the IMR-owned content is being moved into an instance layer
(`tools/instance.json`; `docs/decisions/2026-11-25-course-layer.md`). This is the right direction and it is being
done carefully.

**What limits it.**

- The registry is code inside the shared core: 547 lines mixing words, icons, admin pages, replay settings and
  editor slots. Changing a subject's configuration changes `core.js`, hence the server script, hence a server version.
- The instance is resolved at build time: one instance per built site (`docs/spec/data.md:396-404`), and much is
  "not yet generic" (`docs/spec/data.md:382-394`: field names, nine tools and player-facing texts still say Dauin).
- The organisation's name is applied by rewriting files (`tools/rename_app.py`), "so a fork can rename the app"
  (`core.js:4-7`). The sheet address and the photo host are constants in the code (`app.js:3407`, `core.js:5708`,
  `sw.js:23`).

So the code prepares a **fork-per-organisation** model (rename, own sheet, own deployment), while the rights work
prepares a **hosted multi-tenant** model (`instance:imr`, roles scoped to an instance and its subjects:
`docs/decisions/2026-11-26-roles-groups-assignments.md`). These are different products.

- A fork each keeps every organisation's data in its own hands and costs the owner nothing to run. But forks of a
  code base that changes 60 times a day will fall behind within a week, and each organisation needs someone able to
  operate a deployment.
- One hosted system is far easier for a small organisation and keeps one code base. But the owner then operates a
  service holding other organisations' learners, with the privacy, cost and support duties that follow. GitHub
  Pages also excludes commercial services and has soft traffic limits [H1], which would matter if a hosted edition
  ever charged or grew.

I cannot settle this from the repository; it depends on who the other organisations are and what they can run. I do
think it should be decided before the roles work builds further, because the rights model, the back end (4.2) and
the content pipeline (4.6) all depend on the answer. Under either answer, the technical step is the same: a subject
and an instance become **data packages** (a manifest with a schema, content files, words) that a generic engine
loads at run time, instead of entries in the core's source.

### 4.6 Content through git, published with the owner's token: right for one curator, wrong for several

The admin writes the owner's choices as one commit of `curation.json` to `main` through the GitHub API; a workflow
then fetches photos to R2, commits the photo lists and the site redeploys (`docs/ARCHITECTURE.md:14`). Every Publish
is auditable and reversible. For a single curator this is an elegant use of free infrastructure.

Its costs appear with growth:

- `main` has three writers (the merge train, the admin's Publish, the photo bot). That is why the server script
  cannot trust `main` and needs a separate `release` branch (`tools/sync/Code.gs:3950-3959`),
  and why the health check has to work out which commits are live (`docs/PAGES.md:195-212`).
- `curation.json` is 2.8 MB and is rewritten whole on each Publish; the players' cut copy is 654 KB (130 KB
  gzipped) on the live site and is also mirrored into `localStorage` as a fallback (`app.js:4302-4305`).
- **To publish content, a person needs a token with write access to the code repository.** Today the content editor
  is the owner, "through the admin's token" (`docs/spec/content.md:3`). The rights model has a `content` right, but
  as built a content editor of another organisation could only publish by being given the keys to the code. Content
  rights and code rights should not be the same right.

I would move curation and built content out of the code repository's `main`, into a data repository per instance or
into versioned objects beside the photos, written through the back end under the `content` right. Then the merge
train is the only writer of `main`, and the `release` branch and part of the health logic are no longer needed.

### 4.7 Identity: a name and four digits is fine for a learner, not for a role

A player signs in with a name and a 4-digit code. The stored hash is SHA-256 of a salt, the name and the code, and
the salt is a constant in the public repository (`tools/sync/Code.gs:8`, `:66-68`). Anyone who obtains the hash
column (a leaked backup, for instance) recovers every code in at most 10,000 tries each. Online, five wrong codes
lock a name for ten minutes (`:107-108`): about 720 guesses a day, so any one account falls in two weeks at most,
and anyone can keep a named player locked out. Names are public on the leaderboard. The app's own comment says of
the lock, "anyone can cause it" (`app.js:3395`).

The project is clear that the code "only stops accidental overwrites" (`tools/sync/Code.gs:4`), and for a learner's
own progress that is a reasonable trade for zero friction. The problem is the recorded decision that the same
sign-in may carry rights over other people (managing players, content, hosting live games), with "no cap on rights
by sign-in strength" (`docs/SECURITY.md:186`, Q423). NIST's current guidance asks for at least 15 characters when a
password is the only factor, and 8 inside a multi-factor sign-in [N1]; four digits checked by a server is far below
both.

I would keep the code for players and require something stronger for any account that holds a right: a passkey, or
a long secret link issued by an admin. I would also hash codes with a secret, per-deployment salt, which the script
already has for anonymous ids. This is a small change now and an awkward one after other organisations hold roles.

### 4.8 Delivery: every merge goes to every phone

Every push to `main` deploys to all players at once: 1,583 deploy runs in 27 days. The service worker brings each
version in without a reload and never in the middle of a question; unchanged files are copied between caches
(`sw.js:90-100`). The staged copy is built and played by a smoke before it goes live. These mechanisms are careful.

What is missing is the step between "merged" and "released". There is no channel where a change lives with a few
players first, and no version a person can name; the owner said so himself on 2026-11-26 ("il nous faut un vrai
suivi de version pour l'app"). Fifteen rules versions in three weeks, each a recalculation of every player's
progress and one of them announced with an apology card (`core/rules.js:20-32`), are what continuous release of a
learning model looks like from the player's side. I would
publish `main` to a beta path for the existing beta group and promote to everyone on a slower rhythm, with a
readable version and a changelog.

Two hosting facts are known to the project and still open. The photos are served from an `r2.dev` address, which
Cloudflare rate-limits, does not cache and describes as for development only [C3] (`docs/ANSWERS.md:107-109`). And
the site lives on a shared `github.io` origin; moving it resets every player's local storage and caches
(`docs/spec/storage.md:141-149`). The domain move gets more expensive with every new player, so I would do it once,
soon, together with the photo domain.

On the slow line the project designs for: the live Home needs about 285 KB before photos (scripts 134 KB, data 92
KB, styles 53 KB, page 6 KB), which is about 26 seconds at 86 kbit/s on a first visit. The tiered loader and the
progress bar exist for exactly this (`index.html:31-43`). The full offline shell is 1.75 MB. This is acceptable, and
it is the budget any restructuring must respect; a per-tier bundle should come out slightly smaller, not larger.

### 4.9 The tests: a real safety net, with a structural tax

**They work.** The fast tier ran 3,049 tests in 7 min 32 s on the review machine (4 cores, shared with other work,
Node 22 where the project pins 26): 3,041 passed, 3 were skipped, and all 5 failures came from the `docs/reviews/`
folder being absent from the review checkout. CI also holds deterministic budgets on the work one answer may cost
(`tools/answercost-budget.json`), which is rare and valuable.

**A small mutation probe.** On a scratch copy I made eight single-token changes of behaviour, one at a time, and ran
the fast unit tests that mention the changed name. Two of my mutants turned out to change nothing (one sat in an
unreachable branch of `typeVerdict`, one rewrote a value with itself in `mergeAch`), so six count:

| Mutant | Tests run | Result |
|---|---|---|
| Starting-level weight 0.8 → 0.7 (`core/start.js`) | 4 files | caught |
| The model's recent window 10 → 9 (`model.js:1854`) | 4 files | caught |
| "Rated as N choices" below 4 → below 3 (`quiz.js`, the `\|kN` rule) | 20 files | caught |
| Lock a name after 5 → 6 wrong codes (`tools/sync/Code.gs:107`) | 13 files | caught |
| Trust threshold z 1.645 → 1.2 (`core/elo.js:4`) | 22 files, 449 tests | **not caught** |
| Save delay 3,000 → 2,000 ms (`sync.js:1031`) | 3 files | not caught |

Four of six is a healthy result for a probe this crude, and the catches were by tests that state behaviour ("five
wrong codes block the name for a while"). The first miss is instructive: the threshold that decides whose answers
rate the photos is defined twice, once in the core (`core/elo.js:4`) and once in the server script's own code
(`tools/sync/Code.gs:1151`), and no test I ran pins the core's value or ties the two together. The project's tool
names this duplication as the reason the core is embedded under a private name (`tools/sync_core.py:26-28`). It is
one concrete cost of two code bases sharing constants by copy. The second miss is a tunable delay, which a test
arguably should not pin. The probe selected tests by name and left out the smokes and the slow tier, so a miss here
may still be caught there.

**The tax.** More than half the unit-test files are bound to the text layout of the source (4.3). The suite grew
from 2,107 tests on 2026-11-19 (`docs/decisions/2026-11-19-ci-speed.md`) to more than 3,049 a week later, about 140 a
day. Some tests read documents, and many use the wording of a comment as the marker where their block ends
(`tests/allmet.test.js:19-22`, for one). Tests of this kind detect change rather than breakage
[T1][T2]. For human teams they slow refactoring; for agents they do something subtler: a failing text-bound test
is cheapest to "fix" by editing the test, and nothing distinguishes that from a legitimate update. Tests that import
a module and state a behaviour do not have this weakness. I would not delete guards; I would migrate them from text
to behaviour as modules appear, and count the text-bound ones as a number that should fall.

### 4.10 The development system is the real architecture

The most distinctive design here is not in the code. It is the system that produces the code: one integrator, agents
on their own branches, a merge train, rules with stable ids, decisions recorded with the owner's dated words, guards
in place of prose (`docs/decisions/2026-11-18-guards-not-prose.md`), a session hook that refuses shell commands the
owner could not judge (I met it: it refused my heredocs and pointed me to the right tool), a ledger of answers so
that nothing is asked twice. As a way for a domain expert to direct software he does not write, it is well thought
out and, as far as I can tell from the repository, it is ahead of common practice.

It has two structural risks.

- **Volume against attention.** The living documentation is about 411,000 words; the answers ledger alone is 37,600;
  comment lines are a fifth to a third of the main files and often cite decisions by date. No reader, human or model,
  holds this. The project already studies "rules not followed" (`docs/STATUS.md:21-23`). I would read that as a
  capacity signal rather than a discipline problem: past some size, adding a rule lowers the chance that any given
  rule is applied. Guards scale; prose does not, and the project's own decision says so.
- **Addition is cheap and consolidation is never urgent.** Each feature adds a flag, a storage key, a gate, a
  mode letter, a registry field, tests and a spec section, and each is locally correct. Lehman's laws describe the
  result: complexity rises unless work is spent specifically to reduce it [L1]. Industry measurements of
  AI-assisted code report the same direction, more added and duplicated code and less moved code [A1], though
  those figures are vendor research and contested. Here the evidence is direct: 37 duplicated declarations, 28 gates,
  a 13,800-line file, and a first architecture review's step 4 (splitting the core) arriving as a split of the text
  into parts rather than into modules.

I would give consolidation the same machinery features have: a few measured ceilings in CI that can only go down
(global names, text-bound tests, largest file, gates older than the floor, duplicated declarations), and a standing
share of the queue. The agents are well suited to mechanical migrations; what is scarce is the decision to spend
them there.

## 5. A target shape, and an order

| Layer | Today | Target |
|---|---|---|
| Events | Rows read by position, mode as a suffix string | A versioned answer schema, validated on both sides, exported daily |
| Engine | `core.js` generated from parts, copied into the server script, 421 globals | ES modules imported by the app, the admin, the server and the tests |
| Back end | Apps Script and a Sheet, one global lock, self-update | A Worker and a SQL store with an `instance` column; the Sheet as a read-only mirror |
| App | 37 classic scripts in one scope; hand-kept shell and tier lists | Native modules in development; one hashed bundle per tier at deploy; generated manifest |
| Quiz | State in module variables and in the page | `Question` and `AnswerEvent` objects; formats as table entries |
| Subjects, instances | Registry in the core's source; instance at build; rename by rewriting files | Data packages with a schema, loaded at run time |
| Content | Commits to the code's `main` with the owner's token | A content store per instance, written under the `content` right |
| Identity | Name and four digits for everything; public salt | The same for learners; a strong factor for any role; secret salt |
| Release | Every merge to every phone | A beta path, a promoted release, a readable version |

Order, each step useful alone:

1. **Checks that cost nothing**: type checker and linter against a baseline; the consolidation ceilings; a lockfile
   for the build tools; the daily export of the log; the secret salt.
2. **Decide** fork-per-organisation or hosted (4.5), and the strong factor for roles (4.7), before more rights work.
3. **Core as modules**, then the answer schema, then the `Question` object.
4. **The back end's move**, rehearsed by replaying a backup, with the old endpoints kept as an adapter until every
   live app is past the floor.
5. **The browser scripts as modules**, tests converted file by file; the deploy's bundle and manifest.
6. **Content and instances as packages**; the domain move with the photo domain; the beta path.

Steps 3 to 5 are large in lines and small in risk, because behaviour does not change and the smokes and the replay
can prove it. They are the kind of work the project's agents do well.

## 6. What I would keep

- The answer log, the shared engine and the replay.
- The subject-neutral engine, and tests that enforce it.
- No UI framework and no run-time dependency; the tiered loader; the offline shell and its update rules.
- The fake of the server platform in the tests, and the rule that tests never reach the real sheet.
- Decision records in the owner's words, rules with ids, and guards in place of prose.
- The staged smoke of the built copy, the per-answer cost budgets, the hourly health check.
- The anonymous-first, name-and-code sign-in for learners.
- The honesty of the documents about what is not covered.

## 7. Uncertainties, and what must be checked with real data or people

- **Server latency and load.** I never called the script. Whether saves are slow for players, how long the trigger
  runs each day and how often the lock is busy are on the Timings tab. If they are comfortable, 4.2's urgency comes
  only from the product direction, not from today's players.
- **Real volumes.** I do not know the number of players or answers. My reading of the scale rests on hints in the
  specs and the demo.
- **Cross-file coupling counts** come from name matching on unchanged source, not a parser; the admin and the
  players' scripts reuse names, so the per-file figures are approximate. The totals (about 3,100 top-level names,
  37 duplicated, 184 text-slicing test files) are counts of declarations and are solid.
- **The mutation probe is small** (eight mutants, tests chosen by name), enough to say the suite is not hollow, not
  enough to give a score.
- **The owner's operating capacity.** A Worker and a SQL store are simple for an engineer; whether they are simpler
  than a spreadsheet for this owner, working through agents, is a question for him. The mirror to a sheet is meant
  to answer it.
- **Other organisations.** Whether they would rather run a copy or join a hosted system needs asking them.
- **How players live with the release rhythm.** Whether silent updates several times a day and repeated
  recalculations of progress bother learners, or go unnoticed, can only be learned from them. The apology card
  suggests at least one episode that did not go unnoticed.
- **iOS storage.** Safari can delete a site's script-written storage after seven days of browser use without a
  visit, unless the app is installed [W1]. An anonymous learner's progress lives only in `localStorage`, and
  `store.set` discards write errors silently (`app.js:372-377`). The app asks for persistent storage
  (`sync.js:2223-2224`), which Safari may not grant. Whether real players lose progress this way should be checked
  on real iPhones; I could not.
- **Whether rules are missed because of volume** (4.10) is my inference from sizes. The project's own study of
  rules not followed will have direct evidence that I chose not to read.

## 8. Sources

External:

- [G1] Google, "Quotas for Google Services" (Apps Script): 6 min per execution, 30 simultaneous executions per user,
  triggers 90 min a day on consumer accounts, 200 versions per script.
  <https://developers.google.com/apps-script/guides/services/quotas>
- [G2] Google Workspace Updates, "Doubled cell limits in Google Sheets now generally available", 2026-09-10 (20
  million cells, personal accounts included).
  <https://workspaceupdates.googleblog.com/2026/09/doubled-cell-limits-in-google-sheets-now-generally-available.html>
- [C1] Cloudflare, Workers pricing (Free: 100,000 requests a day, 10 ms CPU; Paid from 5 USD a month).
  <https://developers.cloudflare.com/workers/platform/pricing/>
- [C2] Cloudflare, D1 pricing and limits (Free: 5 million rows read and 100,000 written a day, 5 GB; hard limit
  enforced from 2026-09-01). <https://developers.cloudflare.com/d1/platform/pricing/>,
  <https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/>
- [C3] Cloudflare, R2 public buckets ("r2.dev … is rate-limited and should only be used for development purposes";
  no caching without a custom domain). <https://developers.cloudflare.com/r2/buckets/public-buckets/>
- [H1] GitHub, "GitHub Pages limits" (soft 100 GB a month; not for running an online business or commercial
  service). <https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits>
- [N1] NIST SP 800-63B-4, passwords (15 characters minimum when used as a single factor; rate limiting required).
  <https://pages.nist.gov/800-63-4/sp800-63b/passwords/>
- [W1] WebKit, "Full Third-Party Cookie Blocking and More" (the 7-day cap on script-writable storage; home-screen
  web apps counted apart). <https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/> I read
  summaries of this post, not the post itself, in this session.
- [T1] Google Testing Blog, "Change-Detector Tests Considered Harmful", 2015.
  <https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html>
- [T2] Winters, Manshreck and Wright, *Software Engineering at Google*, chapter 12, "Unit Testing" (test through
  public interfaces; brittle tests). <https://abseil.io/resources/swe-book/html/ch12.html>
- [P1] D. L. Parnas, "On the Criteria To Be Used in Decomposing Systems into Modules", *CACM* 15(12), 1972.
  <https://doi.org/10.1145/361598.361623>
- [L1] M. M. Lehman, "Programs, Life Cycles, and Laws of Software Evolution", *Proc. IEEE* 68(9), 1980.
  <https://doi.org/10.1109/PROC.1980.11805>
- [A1] GitClear, AI code quality research, 2025 (211 million changed lines; more duplicated, less moved code);
  vendor research, contested by other surveys. Summary: <https://leaddev.com/software-quality/how-ai-generated-code-accelerates-technical-debt>
- M. Fowler, "Event Sourcing". <https://martinfowler.com/eaaDev/EventSourcing.html>
- MDN, "JavaScript modules". <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules>

Read in this session: [G1], [G2], [C1], [C3] (the pages themselves); [C2], [H1], [N1], [A1] (search summaries of the
pages). Found by search but not opened: [T1], [W1]. Cited from memory, not re-read: [P1], [L1], [T2], Fowler, MDN.

My measurements (scratch folder `work/02/`):

- `globals.js`, `dups.js`: top-level names per script, names declared on both sides, largest units.
- `teststyle.js`: how each unit-test file reaches the code.
- `coreuse.js`: which surface references each core export.
- `sizes.py`, `live_sizes.py`, `live_shell.py`: sizes by tier, locally and live (static GETs only).
- `probe.js`, `play.js`: the phone emulation runs and screenshots. Local copy, unminified, Pixel 5, CPU ×4: Home drew
  after 1.3 s with 1.8 s of long tasks (the longest 982 ms); the admin demo drew after 6.3 s with 9.0 s of long tasks
  and a 116 MB heap, having fetched 49 MB of JSON, its made-up log included.
- `tscheck.py`: the type-checker experiment. `mutate.py`: the mutation probe. `fast-tests.log`: the fast tier's run.

## 9. Limits of this review

- I did not call the sheet script, sign in, or see real data, so every statement about the live back end is from
  its code, its tests and its documents.
- `docs/reviews/` was absent by design. I know an earlier architecture review exists only because decision records
  cite it; I did not read it, and some of what I recommend may repeat or contradict it.
- The checkout holds 50 commits; history, churn per file and incident frequency are inferred from documents.
- I ran the tests on Node 22.23 and Python 3.13 where the project pins Node 26 and Python 3.15, on a machine shared
  with other work; timings are indicative.
- The project's shell guard refused heredocs, `node -e` and `sed -i` in my commands. I wrote scripts to the scratch
  folder and ran them by name, as the guard asks. Nothing was written to the checkout.
