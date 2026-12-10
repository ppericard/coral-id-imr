# Workflow and shipping rules

How agents work with Pierre (W1-W11) and how a change ships and merges (W12-W27). Who merges, and when: only AGENTS.md "Working
mode" (the merge contract). The index of every rule is in [README.md](README.md#the-index).

## Working with Pierre

### W1

**Everything produced is in English** (UI, docs, data, code, commit messages, PRs, artifact titles); **only the chat with
Pierre is in French**: he writes in French, often dictated (expect speech-to-text slips), so reply in French. In French,
Pierre is "tu", never "vous"; call him Pierre. Even in French, name fish families by their English common names (Sea
chubs, Grunters, Archerfishes), never a French translation.
*Why:* IMR is an English-speaking workplace; he knows the fish families by their English names. *Source:* Pierre, by
2026-11-01; "tu", 2026-11-05; fish families, 2026-11-26.

### W3

**Alpha phase: no backward compatibility for old URLs, old keys or old app versions.** Rename cleanly, everywhere (code
must say what things are). Where real data would be lost (a player's saved data under a renamed key, logged rows under
an old page name), migrate the data once, in the data itself (the app moves its own stored keys at start-up, e.g.
`core.js` `migrateRoutes`; the sheet script moves its own rows once after its install, `Code.gs` `ONCE_`, logged in the
Deploy log), then forget the old name: no redirect, no permanent dual read. Old app versions may break; players update.
The deploy-order rule D4 still holds (the app never relies on a sheet feature before the sheet has it).

While the app is in alpha, the effort of a refactor or a migration is never an argument for a design choice: only the
end result and the design decide. A change costly to undo for players or their records still waits for Pierre's OK.
*Source:* Pierre, 2026-11-04; the effort of a refactor, 2026-11-26.

### W4

**Many prototypes first, trim later.** Pierre judges UX by taps/clicks, scrolls, and what is on screen versus
elsewhere; he uses the app on his phone a lot, prefers visuals to text and judges new things in use: ship, then iterate on his feedback.
*Source:* Pierre, by 2026-11-01.

### W6

**No work sleeps on a branch.** A branch with work worth keeping gets a PR the same day (a draft PR only while an agent is still building it; a PR that waits only for
Pierre's decision is opened ready, with the `needs-pierre` label, never as a draft: the integrator may not mark a draft
ready, so a draft would wait for Pierre's click, Pierre 2026-11-06), and an
active line of work (a "track": the fish mode, the analyses…) is on its Linear issue (or its `docs/ROADMAP.md` row while
not transferred) with its branch or PR and its next step, so a successor sees it without the chat. Before ending a session or a night, list the branches with commits not
in `main` and no PR (`python3 tools/brief.py` lists them), and open or close each one. The `needs-pierre` label is the
integrator's own reminder (Pierre does not browse GitHub), not the source of truth: before merging, read the PR's open
questions themselves, and remove the label in the same step that records his answer (`tools/train.py` refuses a PR
that still has it).
*Why:* the fish mode, built on branches that never got a PR, went silent for a day although beta players had been
promised it. *Source:* Pierre, 2026-11-04; the track on its Linear issue, 2026-11-21 (#1360).

### W7

**Work autonomously; fix by default; never re-ask what was answered**: branch, build, test, open PRs and fix every
review finding without asking. Ask Pierre only what is costly to undo (AGENTS.md "Working mode") or needs his hands
(his curation, IMR content); anything destructive or irreversible: AGENTS.md "Always ask first". Before any question,
search the ledger ([docs/ANSWERS.md](../ANSWERS.md)), the rules and `docs/decisions/`: a hit is evidence, checked for
its scope, later amendments and whether it still applies; a decision that settles the point is applied, never asked
again; on incomplete or contradictory evidence, say what is unsure, leave that point open and go on with the work
already allowed.
- **Questions, the details** (AGENTS.md "Working with Pierre"): keep open decisions in Linear's Decisions for Pierre
  with the number if any, context, question, recommendation and PR. During Rule 0's quiet window, they wait there too.
  Past numbers stay as they are. When asking, include enough
  context for Pierre to place the question.
*Source:* Pierre, 2026-11-01 (fix by default; work autonomously); the questions, 2026-11-08; the ledger, 2026-11-19; a hit as
evidence, 2026-11-21 (#1361).

### W8

**Independent reviews: an open mission, and question our choices.** Give the reviewer a profile, access to the repo and
the app, and a mission as open as possible: no checklist, no fixed scope, no imposed form for the proposals. The mission
says to keep an open mind, to explore what we did not think of, and to **question the choices already made** rather than
take them as given (would we have done it differently, is something better possible), up to proposing a complete
redesign. For a whole-project round, use the [shared brief and 14 perspectives](../reference/independent-reviews.md).
The integrator follows up on the findings under rule W7. Reviews are copied in
[`docs/reviews/`](../reviews/README.md).
*Source:* Pierre, 2026-11-04 (a general rule for every independent review).

### W9

**Always the latest stable version of every tool and dependency** (Prettier, Playwright, Node in CI, GitHub Actions,
Python packages…). Look the version up (`npm view <pkg> version`, <https://nodejs.org/dist/index.json> for the Node LTS)
instead of picking one from memory, and when you touch a pinned version, bring it to the latest stable. An exception
needs a written reason next to the pin.

**Keeping the stack current:**
- Every version the repo pins that no package manager tracks lives in `tools/stack.json` (Node and Python in CI, through
  `actions/setup-node` and `actions/setup-python`, never the image's own; the runner image by its
  name, `runs-on: ubuntu-26.04`, never `ubuntu-latest`); a bump updates `stack.json` in the same PR, the same value in
  every workflow; `python3 tools/stack_check.py --check` runs in CI. Run `--latest` at least weekly (the brief shows its
  count daily). Prettier, Playwright and terser are the exception: their version is the one in `tools/ci/package.json`
  (rule W12), which `stack.json` reads (`version_from`) and does not copy.
- Dependabot (`.github/dependabot.yml`) proposes the GitHub Actions, `tools/requirements.txt` and `tools/ci` (the npm
  tools of CI: Prettier, Playwright, terser; rule W12) bumps, one grouped PR a
  week at most per ecosystem. The integrator merges them once every check is green, up to date and squash-merged, with no
  Codex loop for a pure version bump, after reading the release notes of any new major (renamed inputs, permissions,
  the Pages artifact) and adapting the workflows in the same PR; for pip it bumps `stack.json` too. A `tools/ci` bump
  needs no edit of `stack.json`: a Playwright bump needs nothing more and arrives green. Two bumps arrive red on purpose,
  until a person has read what they change: terser (`TERSER` in `tools/minify.js`, since it changes the served bytes;
  `stack_check.py --check` fails until it follows) and Prettier (the docs that name its version, and a reformat if its
  output changed, with the comparison of rule W13: `stack_check.py --check` and the formatting check fail until done). The PR runs only
  `checks.yml` and `smokes.yml`: after the merge, watch the next run of each workflow that runs on `main` only (Deploy Pages at once;
  Candidate photos, Photos to R2, Analyses report at their next run) and fix forward.
- Patch and minor bumps, and runtime or action majors, with green checks and identical outputs are the integrator's
  call; a bump that changes what players see, how photos are produced, or what Pierre does goes to Pierre.

*Source:* Pierre, 2026-11-01; the whole stack on the latest stable, 2026-11-05 (#584, #587).

### W10

**Never list Pierre's curation choices item by item** (which photo, which candidate, which pair, content choices): not
in status messages, not in ROADMAP. **Reminders of what only he can do live where he reads them when he wants**: their
Linear issue, labelled Pierre (action) (REE-389; later the admin's To do › Points). In the chat, a reminder is given once, when it is useful and
related to the work at hand (e.g. "these units are short of photos", "these 31 photos are out of the presence rule"),
never repeated or nagged. The points to settle (rule C5: IMR trainer questions, content questions, in `data/points.json`)
stay: he asked for that list.
*Why:* an agent reminded him every few minutes, in the chat, of things unrelated to its own work.
*Source:* Pierre, 2026-11-01; scope restored, 2026-11-05; subject-neutral wording, 2026-11-06.

### W11

**Say what you checked and how**: never describe a photo (growth form, quality, what it shows) without having looked at
it; otherwise say where the claim comes from (a species name, an old ROADMAP note, a data field). A guess is labelled as
a guess.
*Source:* Pierre, 2026-11-01.

## How to ship a change

### W12

**Branch from a fresh `main`; run it locally; add a test with the logic.** Fetch first (`main` moves often). Serve with
`python3 -m http.server 8000` and open <http://localhost:8000>; the admin without a token at
<http://localhost:8000/admin.html?demo>: every page works on made-up players, answers and reports (`admin-demo.js`
answers the sync script and GitHub calls in memory; nothing is sent, Publish is kept in memory, its storage keys are
prefixed `demo:`). Use it for screenshots and to test an admin change; when you change a sync reply or an admin call,
keep `admin-demo.js` in step. No build step. Tests: `node tests/run.js --changed` (the `tests/*.test.js` that cover your change, before a push: rule W14;
`node tests/run.js` runs every one under `node --test`, in the machine slot: rule W24; Node only, no npm) and the Playwright
smokes (`tests/*.smoke.js`; CI installs Playwright with `npm ci` from the lockfile in `tools/ci`, in a temporary folder: never add
a `package.json`, except with a lockfile for the CI tools in a tools folder, which must not stop them from being updated:
Dependabot watches it, W9); add a case when
you change logic they cover (a photo rule: `tests/photos.test.js`; the question draw: `tests/draw.smoke.js`). **A
removed path takes its tests with it.** **Each PR's body says in one line which failure would have survived the old
tests**; "already caught by …" is a full answer for a refactor. **The shape of a test**: it tests public behaviour,
shares its setup through the one shared loader (REE-425) and pins source text only when the text itself is the
contract (a link, a rule id). **A smoke
waits for and answers a quiz question only through `tests/answer.js`** (`qa.ready(p)`, then `smokeAnswer(right | unit)`
in the page): it answers whatever format is shown (the choices, a typed question, a fish surprise) and fails at once
with what is on screen, never as a bare timeout; a check of one format asserts the `fmt` it returns. `tests/answer.test.js`
fails on a smoke line that names a quiz answer control or answers with a number key itself (a deliberate one, a read of
the choices or a check of one format, says `answer.js: <why>` on or above its line) and on an answer control in `app.js`
`qAnswers` the helper does not know. Pure logic
shared by app and admin (curation merge, progress merge, photo Elo) lives in `core.js` so it can be tested. **One
module, one test suite**: a rule is tested once, at its one home; a test imports the code it checks and never copies
it; a parity test between two copies of a rule goes in the PR that removes the copy. `tests/onehome.test.js` names each
rule's one home and fails on a new copy (a Python tool calls the home through `tools/corecall.py`). Every PR runs
`.github/workflows/checks.yml` (JS syntax, tests in two shards, JSON, `data.json` layout, Python, versions); so does
`main` after each Candidate photos run, for the Publish and the bot's refill that no train tests (REE-281).
`.github/workflows/smokes.yml` holds the browser matrix, each Playwright smoke in its own parallel job `smoke (<name>)`
(pages in four groups and fish in two, `SMOKE_PART`, each group in a job of its own or `tests/smokeparts.test.js` fails;
admin whole at 390 px and in three groups at 1280, `SMOKE_W` / `SMOKE_PART`), `fail-fast: false` so every failing smoke
reports, and `answer cost` beside it. **The browser matrix runs once, on the merge train, not on a PR head**: locally the
agent runs the smoke part its change touches (rule W14), and a smoke failure first shows on the train. A code PR still
runs `answer cost`. **A PR that changes only docs skips the Smokes workflow** (every file under `docs/`, a `*.md` at the
root, the PR template or `LICENSE`; GitHub's `*` stops at `/`); `checks` still runs on it, `tests/docs.test.js` included.
On a train, the `browser scope` job (`tools/smoke_scope.py`) reads the whole diff from the train's base, deletions and
both sides of a rename included: **a docs-only train skips the browser matrix**, a code, mixed or unknown one runs all of
it, and `answer cost` and Checks run on both (rule W26). `workflow_dispatch` runs everything on any branch. A new push
cancels the run still going on the PR. **Rollback of the PR-head rule:** delete the scope job's
`if: github.event_name != 'pull_request'` line, and every code PR runs the matrix again. **Session hooks**
(`.claude/settings.json`) print the Manila time and the Rule 0 window at each session start and prompt
(`tools/brief.py --short`, `--time`). The startup hook refreshes `origin/main` before selecting the reviewed script.
The prompt clock uses the cached ref offline. Both pass the trusted script to `python3 -I -`. A branch's own
`tools/brief.py` reaches the hooks once merged and fetched. See [the hooks](../spec/tools.md#working-with-the-repository).
*Source:* repository practice, by 2026-11-01; hooks, 2026-11-05; docs-only PRs skip the smokes, Pierre, 2026-11-08
(Q305); docs-only trains skip the browser matrix (b), and it runs once per train only (d), Pierre, 2026-11-26 (REE-121:
«ok», measuring the extra round trips, back if it slows delivery too much); one answerer for the smokes, Pierre, 2026-11-13 (fix the structure, not the one spot: a typed question hung the
overlays smoke on #855); a lockfile for the CI tools, Pierre, 2026-12-03 08:27 (REE-284 point 3: «ok. Il faut pas que ça
empêche de les mettre à jour toutefois», #1748); a removed path takes its tests, the PR's line on the failure that would
have survived and the shape of a test, Pierre, 2026-12-10 19:40 (REE-466, recommendations 2 and 3: «2 oui, 3 oui»); one
module, one test suite, from Pierre's question of 2026-12-10 07:59 (REE-421): «D'ailleurs, tu parles des tests. Est-ce qu'on n'a pas le même problème sur les tests? C'est-à-dire qu'en
fait, des tests qui sont dupliqués parce que le code est dupliqué. Et du coup, ce qui permettrait de réduire les tests
en ne testant qu'une seule fois un module, un bout de code qui est unique.» The integrator answered yes and put it in
the plan, which Pierre approved in the same message («Ensuite, oui, ok…»); one module per rule, «quel que soit
finalement le langage», 06:39.

### W13

**Format JS and CSS with Prettier 3.10.2** and `.prettierrc.json` (print width 140): app, admin, Lab, tests; not
`tools/`, HTML or JSON. Before pushing: `npx --yes prettier@3.10.2 --write "*.js" "*.css" "proto/*.js" "proto/*.css"
"tests/*.js"` (CI runs the lockfile's copy, `tools/ci`); the PR check fails otherwise. After a formatter upgrade, compare the syntax trees before
and after, and run it until the files stop changing (Prettier 3.3.3, picked from memory, dropped array elements inside
a template literal in `proto/anatomy.js`, found by an AST comparison on 2026-11-01). `.git-blame-ignore-revs` lists the
reformatting commits (`git config blame.ignoreRevsFile .git-blame-ignore-revs` once for local blame).
*Source:* 2026-11-01.

### W14

**The fast tier before each push, the full tier on CI.** Several agent sessions share one machine, and running every
smoke on every push loaded it until fixed timeouts failed; CI runs everything on the merge train, each smoke on its own runner,
and reports every failing one. Locally, run what your change can break, once:
- **Fast tier, before each push**: `npx --yes prettier@3.10.2 --check` on the changed `.js`/`.css`;
  `node --check` on the changed JS; `python3 tools/check_versions.py` (consistency, and the sheet's changes file: never
  bump a number, rules W15 and D3);
  `python3 tools/datajson.py --check`; `python3 tools/sync_core.py --check`; `python3 tools/sync_gs.py --check`;
  then **`node tests/run.js --changed`**: only the unit test files that cover what your branch changes against
  `origin/main` (`tests/changed.js`: a test covers a source it requires, reads with `fs.readFileSync` directly or through
  a helper such as `block()`, `tests/kept.js` or a vm loader, or names in a list of files it loads; a changed helper
  under `tests/` selects its users, a changed `core/*.js` part the tests of the generated `core.js`, a docs-only change
  nothing), never the slow tests tagged `slow`, and it prints how many of the test files it ran. A handful run one at
  a time without the machine slot, which is for heavy runs (rule W24). **No full unit run locally: GitHub runs the
  whole suite on the PR and on the merge train.** `node tests/changed.js [files]` lists the selection alone. It is a
  local shortcut with **known blind spots**, which CI's full run backs up and nobody chases: a Python module loaded
  through `python3 -c "import x"`, a test that lists a directory (`readdirSync`), a file named only in a template
  string (`${dir}/${name}.js`). Then
  **the one smoke part your change touches** (below). Docs-only changes: no smoke, and no unit test.
- **Full tier**: CI on the PR (Checks, the unit tests, and `answer cost`; the browser matrix on the train only, rule W12)
  and on the merge train (rule W26). Run the whole unit suite or every smoke
  locally only when CI is down. After a big interface change, the
  brand-new-player replay of rule W17 stays a separate manual step.
- **Which smoke part**: `admin*.js`, `admin.css`, `admin.html`, `autosort.js`, `analysis.js` →
  `SMOKE_W=1280 node tests/admin.smoke.js` (`SMOKE_W=390` for a layout change). The question draw (`model.js`, the draw
  in `quiz.js`, `core.js` `photoSet`/`distractors`/the path) → `node tests/draw.smoke.js`, and
  `node tests/profiles.smoke.js` when the learning path changes (rule L11). Fish, `SUBJECTS`, `UNITS` →
  `node tests/fish.smoke.js`. The question kept for the player's return (`quiz.js` `PEND`) → `node tests/pending.smoke.js`.
  `sw.js`, the loader in `index.html`, photo sizes and fallbacks, R2 →
  `node tests/net.smoke.js`. A unit's id read for its record, its name, its prefix or its sheet (`app.js`, `model.js`,
  `quiz.js`, `learn.js`, `progress.js`, `proto/lab.js`, `admin*.js`, `reports.js`, the files `tests/idspell.js` serves) →
  `node tests/idspell.smoke.js` (about 5 minutes: every unit of the three subjects under a throw-away spelling, the app
  played, then the admin's pages, nodes, journey and heatmap for each subject; it fails on an id shown as a name, a lookup by an
  old id or a page error; `SMOKE_ONLY=coral,fish,seaslug,admin-coral,admin-fish,admin-seaslug` runs some of it). In `tests/pages.smoke.js`, `SMOKE_ONLY=<part>[,<part>]` runs some of its parts: `tips`
  (`tips.js`), `relief` (the Duel tab's relief card, `quiz.js` `reliefShow`), `start` (the first-launch question, its
  fallback cards: `startSmoke`), `subjtour` (the subject to start with in the tour: `subjTour`; no tour arrow over page text: `tourArrowsCheck`), `install` (the offer to install the app: `installCheck`), `fishkey` (the Fish ID Key in the Lab: `fishKeyCheck`), `noupscale` (an IMR lecture photo never drawn past its own pixels: `noUpscaleCheck`), `signin` (sign-in, the `sync.js` UI), `replay` (the sheet's replay
  adopted), `overlays` (cards, prompts, the one-tap question, the tour), `credits` (Home, credits, header fit), `basics`
  (Coral basics), `visit` (the pages-opened summary), `main` (routes, sheets, lightbox, history: anything else in
  `app.js`, `app.css`, `index.html`; with `SMOKE_W=390` for one width). `SMOKE_PART=main|overlays|rest|more` is the group CI runs
  on one runner. For `fish.smoke.js`, `SMOKE_PART=main` runs games, sync and load order, and `SMOKE_PART=fresh` runs the
  brand-new players, quiz, beta access and Memory. Use `SMOKE_ONLY=quiz,access` to run just those two parts.
  Default (no variable): everything. `PAGES_ONLY=` (the older name) still works.
- **One Playwright run at a time on the machine** (the default; rule W24): every smoke and every Playwright tool (`tools/learnsim.js`,
  `tools/perf.js`, `tools/rtprep.js`, `tools/og/make_og.js`) takes a slot from `tests/slot.js` before it starts
  Chromium, waits while the machine's load is above twice its core count (rule W24), and gives the slot back when it ends
  (a crashed holder's slot is taken back). A new Playwright script calls `await require('./slot.js')(name)` (from `tests/`) the same
  way. A smoke loads Playwright's `chromium` through `tests/calm.js`, which opens every context in reduced motion (no
  entrance animation to wait for) unless the context asks otherwise (a check about motion, the brand-new player). Never
  run two smokes at once from one session; `SMOKE_SLOTS=n` raises the cap (the integrator's heavy runs only), CI ignores it.

*Source:* test-suite review, 2026-11-04, approved by Pierre; the docs-only and train runs, Pierre, 2026-11-08 (Q305); the
`slow` tests out of the fast tier, 2026-11-19 (Q414); the fast tier runs only the unit tests the change touches, no
full run locally, Pierre, 2026-12-10 18:58 (REE-465, REE-464: «le fait qu'un agent ne lancerait que les fichiers de test
de ce qu'il a touché, c'était censé être la règle depuis quasiment un mois»), applying «run what your change can break, once».

### W15

**Never edit a version number: the deploy stamps them.** `.github/workflows/pages.yml` runs `tools/stamp_versions.py`
on its staged copy: every `?v=` becomes a hash of the file it names, `LAB_V` and the `sw.js` Lab list one hash of the
Lab files, the `sw.js` cache name `V` a hash of everything its `SHELL` keeps, and the pages get the deploy's build number
(`<meta name="build">`, `sync.js` `appVer` reports `<build>-<hash>`). So a PR **never edits `?v=N`, `LAB_V` or `sw.js`
`V`**, even after changing a file, and a merge never conflicts on them. The numbers in the source are frozen; a **new**
versioned reference takes any number (`?v=1`), the same at every place it appears (`index.html` or `admin.html`, `sw.js`
`SHELL` when the app loads it, `app.js` for a fetch). `python3 tools/check_versions.py` checks that consistency
(one value per file everywhere, `SHELL` lists what `index.html` and `app.js` load, the Lab list matches `LAB.files` and
`LAB_V`) and, in the source, the sheet's `VERSION` rules (rule D3: `--sheet-base REF` on a PR, `--main` on `main` or a
merge train); it has no `--fix`. Locally the browser may keep an old copy of a file you changed (no
service worker on http): reload with the cache disabled. The sheet's `VERSION` is not stamped: the integrator assigns
it at merge (rule D3).
*Why:* five open PRs carried the same `sw.js` V, so each merge forced the others to bump again. *Source:* Pierre,
2026-11-04.

### W16

**Corals: write `data.json` only with `tools/datajson.py`.** Editing it by hand is normal (the original build script reads a
scratchpad that no longer exists), but write it with `from datajson import dump` then `dump(d, path)`, never
`json.dump`: one top-level key per line and one genus per line in `gen`, `course`, `cand`, `x` and `x.gen`, compact
within a line, so two edits to different genera merge cleanly. Candidates waiting live in `data/cand.json`, admin only: read
both with `load_all()`, write with `dump_all()`, which keeps in `data.json` only the candidates `curation.json` names.
After a hand edit, `python3 tools/datajson.py` puts the file back in that layout; the PR check (`--check`) fails
otherwise. The IMR instance's fields are its layer's: edit them in `tools/instances/imr/` (the lecture's photo records
`course` and `cmp` through any tool that writes `data.json`, which `dump()` writes to `course.json` too), never by hand
in `data.json`, where the layer wins ([data.md](../spec/data.md#the-instances-layer)). Prefer a small, re-runnable `tools/apply_*.py` script that documents the change.
*Source:* repository practice, by 2026-11-01; subject-neutral wording, 2026-11-06.

### W17

**Check visually with Playwright (Chromium), light and dark**: a small change at one phone and one desktop width, **a big
interface change or redesign at every width of rule U4** (surprises hide in the other sizes); check that games fit one
screen; open the browser console: no errors. **Dark is the app's ⚙ Theme, never the system's**: set `reefid-sync-theme`
to `dark` (plain text) in localStorage before the page loads (an init script), or `data-theme="dark"` on `<html>`; Playwright's
`colorScheme: 'dark'` changes nothing, since the app and the admin ignore `prefers-color-scheme` (rule U3), so its "dark"
screenshot is the light page (#908's were). The recipe, checked at 390 px
(`colorScheme: 'dark'` alone: no `data-theme`, light background; with the init script: `data-theme="dark"`, dark
background): `const c = await b.newContext({viewport: {width: 390, height: 800}}); await c.addInitScript("try{localStorage.setItem('reefid-sync-theme','dark')}catch(e){}");`,
then `p.goto(...)`. Read it back (`document.documentElement.dataset.theme === 'dark'`) before trusting a shot; launch
through `tests/calm.js` so the machine slot is taken (rule W24). **After a big change to the interface or the flow, replay the whole app as
a brand-new player**: an empty browser, phone and desktop, light and dark, from the first load through the tour, the
first cards, a few dozen questions (Again, duels, the offer, achievements), My progress, the other games, Identify,
Tools, help and settings; screenshots at each step, every overlay alone on screen and closable. Not needed for internal
code or small fixes.
*Why:* an RA found the tour and the first genus card on screen together: the tests pre-set "tour seen" or "cards seen",
so no test met both. *Source:* Pierre, 2026-11-02; every width, 2026-11-05; how to set dark, 2026-11-15 (screenshots
taken with `colorScheme` showed the light admin).

### W18

**Open a PR with a short English description** following `.github/pull_request_template.md` (what changed, why, the
Decisions, screenshots for UI). The integrator merges it under the merge contract (AGENTS.md "Working mode") as a
**squash merge** whose title ends with ` (#N)` (that is how `git log` reads).
- Two kinds of commits land on `main` without a PR: Pierre's admin **Publish** ("Photo curation: …", writes
  `curation.json` only) and the GitHub Action that follows it ("Candidate photos: …", writes `data.json` and `img/`). So
  a PR merges through a green merge train, which tests it on the current `main` (rule W26). With one coral genus per line in `data.json`, edits to different genera
  merge by themselves;
  on a real `data.json` conflict, take `main`'s copy and re-run your `tools/apply_*.py` script rather than hand-merging.
- **Never rebase a pushed branch and never force-push**, `main`, `release` or a PR branch, `--force-with-lease`
  included: bring a PR up to date by merging `origin/main` into it (a merge commit). Never rewrite history without
  Pierre's explicit go-ahead (GitHub blocks force pushes on `main` too, HANDOVER.md "Protect main").
- The one history rewrite that shrank `.git` was done on 2026-11-08 (Pierre, 2026-11-02, 2026-11-08; HANDOVER.md "Photos
  out of the repo, step 3"): the photos left for Cloudflare R2, git keeps only those with no other backup. Any other
  rewrite needs Pierre's explicit go first, and a backup clone.
- A merge to `main` is live on GitHub Pages within a minute or two; open tabs pick up the new shell on the next visit
  (service worker) and a new `curation.json` within 30 min or when the tab comes back into view.

*Source:* Pierre, by 2026-11-01; merge contract, 2026-11-05; subject-neutral wording, 2026-11-06; merge train,
2026-11-08 (Q305); merge, never rebase or force-push, 2026-11-19.

### W19

**A PR updates the docs that describe what it changes (the map or the spec it touches) and, when it carries out a
decision, adds a short decision record in `docs/decisions/`, named YYYY-MM-DD-topic.md (context, the decision with Pierre's words,
consequences). History stays in git and the PRs, never in the docs.** **A code comment says what the code does and why,
in the present tense, in a few lines; a decision links its record in docs/decisions/; no version tags, dates, quotes or
Q-numbers.** A change is not done until the docs say what the
code now does: `AGENTS.md` and `docs/rules/` (a new lasting rule from Pierre, a changed workflow), the map or spec the
change touches (`docs/ARCHITECTURE.md`, `docs/LEARNING.md`), `README.md` (anything a newcomer sees), the admin help.
Say "Docs: none needed" in the PR description when nothing applies. The records' format is in
[docs/decisions/README.md](../decisions/README.md). **Open work is tracked in Linear** (team REE; the integrator keeps
it, [INTEGRATOR.md](../INTEGRATOR.md#linear)): **every idea discussed but not built goes into a Linear issue** (label
Idea, with its source; development ideas only, rule W10); deferred = label Parked. A PR names its issue (REE-N in its description) and the integrator moves it: In Review when the PR opens,
Done at merge. `docs/ROADMAP.md` keeps orientation, a pointer for each subject transferred to Linear, and the rows of
the subjects not transferred yet (ship = delete the row, or update its status) until they move. **No "done" list or
changelog in any doc**: the squash title ` (#N)`, the PR description and git are the record of what shipped, the docs
say what the code does now; a shared list that every PR appends to made every two open PRs conflict, so never start
one again (ROADMAP's old list is frozen in `docs/archive/`). Linear keeps its closed issues (Done, Canceled): that is
the tracker's record, not a doc. `tests/docs.test.js` holds the rest: AGENTS.md's size budget, every rule ID cited resolving to one
rule, no reference to the retired rule numbers, the living docs' relative links and anchors resolving, every
ARCHITECTURE section cited by its name existing, `docs/PAGES.md` naming every workflow, and the identifiers the governing docs (AGENTS.md, `docs/rules/`, ARCHITECTURE, HANDOVER, INTEGRATOR, LEARNING) cite in backticks still existing: a path, or a file followed by a name it holds (`core.js` `faOf`); the test's `ID_ALLOW` lists, with a reason each, the few a doc names on purpose though they are gone (a retired tool, a branch's note): fix the doc first.
*Why:* another agent (Codex, a Claude Project, a new developer) must be able to take over from the repo alone, with no
chat history or memory; ARCHITECTURE.md and LEARNING.md had grown past 700 KB each as changelogs (docs audit, PR
#1089). *Source:* Pierre, 2026-11-01; no done list, 2026-11-04; docs tests, 2026-11-05; decision records and no
history in the docs, 2026-11-18; code comments, 2026-11-19 (Q409); ideas not built into ROADMAP, by 2026-11-01; Linear
as the tracker, 2026-11-21 (#1360).

### W21

**One consistent naming.** The app is IMR Reef ID; the organisation and app names come from `core.js` `ORG` (JS-built
text reads it; static files are written from it by `tools/rename_app.py`), never typed again in JS. A new storage key is
`reefid-<name>` (stays on the device, the default) or `reefid-sync-<name>` (travels with the player: progress files, the
sheet, other devices), with the group of organisms in it when it belongs to one (`reefid-sync-coral-progress`, later
`reefid-sync-fish-progress`): `core.js` `KEYS`. Never a key named after the organisation (a fork must not migrate keys).
Code that must name an old key on purpose carries `rename-app: keep`.
*Why:* a developer reading the code finds one consistent naming. *Source:* Pierre, 2026-11-03.

### W22

**Several agents at once: a worktree each, one smoke at a time.** The integrator launches decided work at once (AGENTS.md
"Working mode"), **about 3 agents at work, in every mode**: an agent or a PR waiting for Codex, for Pierre or for its
own test runs holds no place, and independent studies run outside the target; never a burst, launched one by one;
after a usage-limit reset, at most 2 resumed, the most blocking first (Pierre, 2026-12-09 20:31: «je suis assez
d'accord avec ta proposition C … une seule règle qui garde le meilleur des deux»; 13:31: «c'est pas plus mal d'éviter
des dizaines d'agents en parallèle, parce que ça rend la gestion de projet et l'intégration beaucoup plus complexe»; it
replaces the 2026-11-29 trial of about 4 in mode auto, [INTEGRATOR](../INTEGRATOR.md#work-modes-auto-and-pilote); a
resumed agent re-sends its whole context, and a burst of 11 on 2026-12-05 spent the 5-hour quota in 15 minutes). Time
with work ready and no agent at work is still a problem for the evening summary. The shared machine is protected
by `tests/slot.js`. Every branch starts from
`origin/main`, never from another PR's branch: no stacked PRs (a PR that would contain another is the same PR). Each agent works in a
**worktree of its own** (`.claude/worktrees/<name>`), sparse when it does not need the photos (`git sparse-checkout set --no-cone '/*' '!/img/'`: the disk is small): link `img` to
the main checkout only to run a test, never stage it, stage files by name, and remove the worktree when the work is
merged. **One Playwright smoke at a time on the machine** (`tests/slot.js`; one slot by default),
only the part your change touches (rule W14), the unit tests your change covers (`node tests/run.js --changed`, rule W14),
never the full suite (`node tests/run.js`, one at a time, rule W24), CI for the full runs. One open PR per
agent. The stash is shared by every worktree: never `git stash pop` blindly (push with a unique message, apply by SHA).
Who merges: AGENTS.md "Working mode" (the integrator, never a subagent).
*Source:* 2026-11-04; launch at once, Pierre, 2026-11-05; no stacked PRs, 2026-11-09; one PR per agent, 2026-11-19; the
agent cap lifted, 2026-11-18 (rules audit decision 1).

### W23

**The review loop on every PR.** After each push, comment `@codex review` on the PR (the Codex bot reviews the new head).
Each finding: **a test that fails first only when the case can happen in the app and has a consequence** (data lost,
wrong teaching, a player blocked). Such a real defect keeps the failing-first discipline: its test fails on the parent
revision and passes on the fix, or the reply cites the existing test that already reproduces it. Otherwise answer the
finding in review with that reason (it does not apply, cannot happen or has no consequence). Then reply on its thread
and resolve it (`gh api -X POST repos/{owner}/{repo}/pulls/N/ccr/comments/ID/resolve`). **Never re-run a failed CI job to
get green**: find why it failed (a known flake is no root cause), fix it or say so. GitHub's GraphQL API is unavailable
from Claude Code sessions: use the REST API (`gh api repos/...`; open a PR with `gh api repos/{owner}/{repo}/pulls -f
title=… -f head=… -f base=main -F body=@file`; ready for review: `.../pulls/N/ccr/ready_for_review`).
*Why:* a test for every finding fed the suite with tests of cases that never happen (176 test titles name a Codex
review; REE-466, study A).
*Source:* 2026-11-04; a failing-first test only for a case that can happen and has a consequence, Pierre, 2026-12-10
19:40 (REE-466, recommendation 2: «2 oui»).

### W24

**Every heavy run takes the machine slot; the load budget is twice the cores; keep 5 GB free and clean up behind you.**
Many agents share one 4-core machine with a small disk: a load near 16 brought it down and killed every agent on it.
`tests/slot.js` is the one lock, automatic and a no-op on CI (`CI` set):
- **A full unit-test run: `node tests/run.js`** (`node --test` options pass through, e.g. `--test-name-pattern=merge`;
  files given replace the default), never a bare `node --test tests/*.test.js`; an agent does not start one before a push
  (rule W14). One file stays unlocked, for the fast
  loop: `node --test tests/x.test.js`. **`node tests/run.js --changed`** runs the files covering the change one at a time
  without the slot when there are few (up to 8) and none slow, and through the slot as one run when there are more.
- **Playwright**: every launch takes a slot first: a smoke through `tests/calm.js` (its `chromium.launch` takes it) or
  `await require('./slot.js')(name)`, a Playwright tool the same way (`tools/learnsim.js`, `tools/perf.js`,
  `tools/rtprep.js`, `tools/og/make_og.js`). `tests/slot.test.js` fails on a launch in `tests/` or `tools/` without it.
- **Heavy tools** call the guard at the top of their heavy path, after the usage check: Node
  `require('../tests/slot.js').guard('tools/x.js')`, Python `import slot; slot.guard('tools/x.py')` (`tools/slot.py`); it
  re-runs the tool in a slot and exits with its code. Guarded: `tools/analyses.js`, `abilityeval.js`, `fallbackeval.js`,
  `realcheck.js`, `memreplay.js`; `photo_metrics.py`, `photo_quality.py`, `find_dups.py`, `photos.py`
  (when it writes), `judging_cand.py` (sheets, detail), `judging_fish.py` (sheets), `fish_judge.py` (`--sheets`),
  `fetch_approved.py`. A new heavy tool gets the guard (`tests/slot.test.js` lists them); any other heavy command runs as
  `node tests/slot.js -- cmd args`.
- **Load budget**: a slot is given while the 1-minute load average is at most twice the cores (`tests/slot.js` `LOAD`: 8
  on 4 cores); above, the run waits. At most `SMOKE_SLOTS` heavy runs at once: **the default is one, whatever the cores**;
  only the integrator's heavy runs ask for more with `SMOKE_SLOTS=n` (Pierre, 2026-11-29, REE-297 C3). A holder's children run in its slot (`REEFID_SLOT`): a full run or a smoke that starts a
  guarded tool never waits for itself.
- **Arrival order**: each waiter takes a ticket in the slots directory and a free slot goes to the oldest live ticket; a
  dead waiter's ticket is skipped (the holders' PID and start-time check).
- **Disk**: a heavy run refuses to start with less than 5 GB free on the repository's disk (`tests/slot.js` `diskOk()`,
  `MIN_FREE_GB`), and says what to clean. **A heavy run takes the slot for one command and releases it when that
  command ends; never a script that keeps a slot between runs.** **Every agent cleans up behind itself**: its worktree once its PR is merged
  (`git worktree remove`), temporary downloads, venvs, screenshots it no longer needs.

*Why:* an agent that forgets the rule must not be able to overload the machine. *Source:* Pierre, 2026-11-05 ("the
automatic lock of the unit tests"; the load budget of twice the cores and the disk rule the same day; the slot for one command, 2026-11-23 16:38 Manila,
«ok», REE-227).

### W25

**Use the quota with care, never at the cost of the result.** Precise briefs, query instead of reading, no subagent for a
small task, stop agents when done, one wake-up per wait, local checks before each push. Use the model and effort
table in [INTEGRATOR.md, Working with Pierre](../INTEGRATOR.md#working-with-pierre). Ordinary code runs on the
intermediate model; the lightest model only for mechanical work, after the sample test against a strong model (the
threshold set beforehand counts agreement and serious errors; example tasks: framing, sorting photos, conversions).
Use a stronger model for judgment, including photo judging.

*Why:* the Claude quota is shared by every agent and runs out for days; the result comes first. *Source:* Pierre,
2026-11-08.

### W26

**Every PR merges through a green merge train, alone or with other ready PRs.** When a PR meets the merge contract on
its own head, the integrator runs `python3 tools/train.py N` (`--dry-run` first; PRs ready at the same time ride one
train: `N1 N2 …`, in merge order). A PR is never brought up to date with `main` just to merge: a new branch
`train/<time>` holds `main` plus the heads, Checks and Smokes run once on it (the browser matrix unless the whole train is
docs only, rule W12), and if it is green each PR is squash-merged through the API in
order at the head the train tested, with no update-branch (no new head, so no new Codex wait); then `main`'s tree must
equal the train's, and the train stops if a Publish, an Action or another merge lands in between; then it moves the
`release` branch (the sheet script's source) to the commit `main` ended on, and nothing else does (rule D3). Green means
every job the train needs succeeded: `tools/train.py` reads them from the train's own workflow files (every Checks job,
both unit shards, `browser scope`, `answer cost`, and each `smoke (…)` job unless docs-only), and a job skipped or
missing is never a pass. A train of one PR whose tree is the one its own PR run tested (GitHub's merge of the same
head into the same `main` commit) reuses what that run proved: Checks (all three jobs) and `answer cost`, never the
browser matrix; `tools/train_reuse.py` proves it job by job, and anything missing, stale, cancelled, re-run, partial or
unreadable runs on the train (`TRAIN_REUSE`: `on` by default since Pierre's OK of 2026-12-11, after the `shadow` audit; `TRAIN_REUSE=off` rolls back). The Codex reviews are never
replaced. A red train merges
nothing: leave out the PR the failing job points to and build a new train, never re-run it (rule W23). A PR that changes
`Code.gs` rides a train only once its `VERSION` is assigned on its branch (rule D3), one such PR per train (two would
conflict on the header line). Any other new head (a fix, a catch-up merge of `main`, the `VERSION` assign) waits for
Codex as always. A train branch gets no PR (rule W6 skips it; the weekly "Clean branches and Actions" workflow deletes it after two
days, docs/HANDOVER.md); `tools/train.py` sends only GET and PUT to GitHub and
never force-pushes.
*Why:* each merge leaves the other PRs behind `main`, and a catch-up merge is a new head, so a CI run and a Codex wait;
the train tests a PR on `main` without one (87 of the 98 trains of 2026-11-14 to 16 held a single PR). *Source:* Pierre,
2026-11-08 (Q305); every PR, even alone, 2026-11-16; the browser matrix by train class, 2026-11-26 (REE-121 (b), (d));
a train identical to its PR reuses the PR's CI, 2026-11-26 (REE-121 (a): «ok»).

### W27

**Bounded cost, no conflicts: small PRs, no two open PRs on the same sensitive file, a part whose findings keep coming
back leaves the PR.** The integrator holds to these, each checked before it launches or relaunches an agent:
- **Each agent is on one PR or one study with one subject**; a finished agent is stopped, not kept waiting. Heavy
  agents (simulations, smoke runs, long test suites) share the machine through `tests/slot.js` (rule W24). Branches:
  rule W22.
- **No two open PRs on the same sensitive file at once**: each part of the sheet script's own code,
  `tools/sync/src/*.gs` (each part its own lane, in the order of `tools/sync/src/parts.txt`: `head.gs`, `requests.gs`,
  `answers.gs`, `replay.gs`, `readlog.gs`, `stats.gs`, `reports.gs`, `rights.gs`, `live.gs`, `analyses.gs`,
  `events.gs`, `board.gs`, `removed.gs`, `groups.gs`, `deletion.gs`, `users.gs`, `pools.gs`, `selfupdate.gs`,
  `once.gs`, `anon.gs`, `backup.gs`), each part of the shared core, `core/*.js` (each part its own lane), `sync.js` and
  `model.js`. The second waits until the first is merged, then starts from `main`. Before launching, the integrator
  checks the files of the open PRs that do not wait for Pierre. `Code.gs`, `core.js` and the copy of `core.js`
  embedded in `Code.gs` are generated from the parts: they hold no lane, and a conflict on them is resolved by
  regenerating them (`python3 tools/sync_core.py --fix`, then `python3 tools/sync_gs.py --fix`; the queue's
  `uptodate.sh` and `assignver.sh` do it), not by holding the lane. The sheet script `VERSION` stays one at a time,
  assigned at merge by the train (`tools/queue/seqver.sh`, rule D3); it sits in `head.gs`, which `--assign` writes.
- **When a cut part becomes a lane.** The parts of the sheet script's own hand-written code are each a lane as soon as
  their byte-identical cut merges. A part of `model.js`, `quiz.js`, `app.js` or `sync.js` becomes its own lane only
  once it takes its subject explicitly and a test with several subjects covers its boundary; until then those files
  keep one lane each.
- **A PR that waits only for Pierre does not hold its files** (Pierre, 2026-11-25, REE-244). While it carries
  `needs-pierre`, the other PRs on the same sensitive files go ahead, one at a time as above. When he answers, it
  merges `main` (never a rebase), resolves its conflicts, takes its sheet VERSION at its own merge, and passes the
  checks and Codex again. A real dependency, a PR built on its code, still waits for it, through a blocked-by
  relation in Linear.
- **Codex findings are fixed while they are new and small; a part whose findings keep coming back leaves the PR.** When
  findings keep coming back on the same part (say twice in a row), the integrator cuts the PR's scope (that part moves
  to a branch of its own) and tells Pierre; there is no fixed number of rounds. Findings that keep coming on the same part point to a structural problem: that part restarts from a short
  design note (the need, the model that removes the whole class of cases, e.g. one writer instead of locks around many),
  not from a fix of the latest case. Spotting the structural problem and choosing the model is the agents' and the
  integrator's job, not Pierre's (Pierre, 2026-11-09: "c'est pas à moi de trouver les solutions"; "ça reste vous, les
  designers"). When the choice changes what he or the players see, he gets the options, each with its benefits and
  risks, and the one recommended.
- **A simulation reads only what is declared**: answers capped at the largest count a guardrail or the primary reads,
  and an unclear cell's second look on that cell alone. A check longer than 40 minutes is a tooling bug to fix (rule L11's cap).
- **One train at a time** (`tools/train.py` through a queue, never two in parallel).
- **A short or ambiguous request from Pierre**: build the reading that is easy to correct and say which; ask back
  (one question in the chat) only when both readings are costly to undo.
- **Agents' scratch files carry the PR or topic in their name** (`pr-<N>-<topic>.md`): the scratchpad is shared.

*Why:* on 2026-11-09 about a dozen agents ran at once with very large contexts, stacked PRs and parallel trains caused
conflicts and red trains, one PR (#798) went through six Codex rounds in a day, a three-hour simulation read 10,000
answers where the guardrails read 3,000, and misread requests were built twice; more than half of a week's quota went
on a handful of PRs. *Source:* Pierre, 2026-11-09; the agent cap lifted and the ask-back, 2026-11-18 (rules audit decisions 1 and 2); no
fixed number of Codex rounds, reworded 2026-11-21 (#1355); the shared core counted part by part, «ok pour la règle W27
par partie», Pierre, 2026-12-02 15:12 (REE-284); when a cut part becomes a lane, «ok» to Q1, Pierre, 2026-12-03 08:34
(REE-380, #1748).
