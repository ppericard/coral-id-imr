# Tools: what each script does

The details behind the one-line rows of [tools/README.md](../../tools/README.md): what each script in `tools/` reads,
writes and checks, its options and its tests. Read the README first (its groups, the conventions every tool follows);
each file's header gives its usage. This is the specification of what the code does now; why each
tool was made is in [docs/decisions/](../decisions/README.md) and the PRs.

Python 3 scripts; `tools/archive/` holds scripts that cannot run again. `data.json` is
written with `tools/datajson.py`.

## Checks and the build

- **`datajson.py`**: the one writer of `data.json` (`load()`, `dump(d, path)`, one genus per line:
  [data.md › Layout](data.md#layout)). Run alone it rewrites the file in
  that layout with the instance's coral and course layers laid on; `--check` is the PR check (the layout, the layers and
  the slate the coral layer declares against `data.json` and the core's `BENTHIC`). `dump()` is also where the lecture's photo
  records (`course` and its `cmp` record) reach their layer file, `instances/imr/course.json` (served beside `data.json`), so the tools that
  write `data.json` do not change ([data.md › The instance's layer](data.md#the-instances-layer)).
- **`tree_section.py`**: the builds' generic `tree` section (Pierre, 2026-11-13, Q339-Q341): each subject's Key and WoRMS
  classifications as `data/<subject id>-tree.json`, built from its sources (`fish.json`, `seaslug.json`, or `data.json` and
  `data/names.json`) by one module with one adapter per data shape (`SUBJECTS`), written by the tools that write the sources
  (`build_fish.py`, `seaslug_game.py`, `taxonomy.py`, `datajson.py` `dump`) or by running it alone. Every subject's
  section also holds the Lineage view, the WoRMS lineage of `tools/taxonomy.json` `lineage` with every level inert
  (`lineage_view`; [data.md › The taxonomic lineage](data.md#the-taxonomic-lineage)). `--check` fails on a section
  that is missing or out of date (run by `tests/treesection.test.js`), `--print SUBJECT [FILE ...]` prints one from other
  files. The admin reads them ([admin-tree.md › The tree section](admin-tree.md#the-tree-section-toolstree_sectionpy)).
- **`sync_core.py`**: copies `core.js` into `tools/sync/Code.gs` between its BEGIN / END markers (`--fix`), or checks
  that the copy is current (`--check`, CI): the sheet script replays progress with the app's own engine
  ([sync.md › Full replay](sync.md#full-replay)); after a `--fix`, rule D3. `core.js` is built from `core/*.js`, the parts
  that `core/parts.txt` names in order (a PR that adds, renames or removes one edits that list; the tool checks it, REE-365).
- **`sync_gs.py`**: builds the deployed sheet script, `tools/sync/Code.gs`, from its parts (REE-380): the script's own
  code in `tools/sync/src/*.gs`, in the order `tools/sync/src/parts.txt` gives (read as `core/parts.txt` is), then the
  core block made straight from `core/*.js`. `--check` (CI) fails, writing nothing, when `Code.gs` is not those parts
  joined byte for byte, naming the first line that differs and its part; `--fix` writes `Code.gs` from the parts (an
  edit made in `Code.gs` itself is replaced, and it says where); `--cut` carries such an edit back into its part;
  `--where N` names the part holding `Code.gs` line N (or the `core.js` line, for the block); `--list` the parts. The
  two tools chain: a core part changed, `sync_core.py --fix` (core.js and the block); a sheet part changed,
  `sync_gs.py --fix` (all of `Code.gs`); each `--check` needs the other's files in step. `sheet_version.py --assign` and
  `--digest` write their lines (line 1 and `VERSION` in `head.gs`, `MANIFEST_SHA256` in `selfupdate.gs`) into the parts
  as well as `Code.gs`. The version record (line 1, `const VERSION`) only goes up (rule D3): the join takes the newer
  of `Code.gs`'s and `head.gs`'s, so `head.gs`'s copy lagging a version `main` assigned meanwhile passes `--check` with a
  note (the merge train merges a PR as it is) and `--fix` sets it; the queue's merge, which keeps the branch's
  `Code.gs` on a conflict, takes `main`'s from the merged `head.gs`. The deployed script stays one file and the self-update is unchanged.
- **`core_cli.js`, `corecall.py`**: the one door from the Python tools to the shared JS rules (REE-421 step 0, REE-425;
  one module per rule, whatever the language). A Python tool calls a named function of `core.js` or `autosort.js`
  instead of writing the rule again: `corecall.call(fn, args)` for one value, `corecall.batch([(fn, args), ...])` for a
  run's calls in one Node start (`python3 tools/corecall.py FN [ARGS_JSON]` prints one). `core_cli.js` reads one call
  `{"fn", "args"}` or a list of them on stdin and writes the value or the list of values as JSON (Infinity and NaN as
  the bare words Python's `json` reads; a Set as a list, a Map as an object). Only the names of its `ALLOW` run, each
  with its module and what a tool reads it for: `kOf`, `guessOf`, `fmtOf` (the answer's mode), `treePid` (a photo
  id from a file name), `idParts` and `idsOfFile` (unit ids, for `unitids.py`). Any other name, an inherited one, a missing export, a bad request or a throw exits 1 with the
  reason and prints nothing. A rule a tool needs is added to `ALLOW` with its caller. `core_cli.js --lines` keeps one
  Node process for many small calls, one call per line in and `{"v": value}` or `{"e": reason}` per line out;
  `corecall.ask(fn, args)` is its Python side, one process for the run, a failed call raising `RuntimeError`.
  `tests/corecli.test.js`.
- **`unitids.py`**: the Python tools' one way to a unit id and in and out of a content file (REE-256), through
  `corecall.ask`, with no rule of its own: `of(subject, rank, key)` (the id as `core.js` `idOf` mints it, `ValueError`
  naming the part that breaks the grammar), `parts(id)`, `path(id)` and `of_path(p)` (the path form
  `fish/species/s091`), `load(name, root)` (a repository content file with its units in the scheme whichever spelling it
  holds, through `core.js` `idsOfFile`; `root` another checkout, default this one) and `dump(name, value, fmt, root)`
  (refuses a value `load` would still move).
  Until `core.js` exports `idOf`, `idPath` and `idOfPath`, `of`, `path` and `of_path` join the parts and check them
  with `idParts`; `tests/unitids.test.js` checks they agree with `core/ids.js` on every unit of the registry.
  **The one-home registry**, `tests/onehome.test.js`, names each rule written more than once, its one home (file and
  function) and the patterns that betray a copy in JS, `.gs` or Python, over the app's files, `proto/`, `core/`, the
  sheet's parts and `tools/` (the frozen study, baseline and archive folders and the generated `core.js` and `Code.gs`
  left out). A **done** rule fails on any match outside its home. A **pending** rule lists today's copies by file and
  count: a new copy fails, a removed one fails until its count is lowered, and the fix that leaves one home flips it to
  done. A rule with its own scanner (the mode flags, #1876; the own-photo count, #1852) is listed with that test as its
  `guard`, checked to exist once its home is on `main`. Each
  entry's examples pin what its patterns see and what only looks alike.
- **`photos.py`**: the four photo sizes (`SIZES`, `save()`, `remove()`) and where a photo lives (`online()`: on R2 only;
  `gitonly()`: in git; `every()`; `path()`: a local file, copied from R2 when need be; `url()`); run alone it fills the
  missing smaller files of `img/`; `--check` (CI), `--r2-list` (for `r2_sync.sh`).
  [photos.md](photos.md#where-the-files-are).
- **`build_site.py`**: the deploy's build of its staged copy (`pages.yml`; the staged smoke `tests/staged.smoke.js` runs
  it too): `curplay.py`, `stamp_versions.py`, `minify.js`, `stamp_versions.py` again on the minified bytes with the build
  number, `check_versions.py --dir` ([PAGES.md › The build at deploy](../PAGES.md#the-build-at-deploy)).
- **`curplay.py`**: the players' copy of the curation, `curation-play.json`, written at deploy (`pages.yml`, on the
  staged copy, before the stamps) and by the smokes (`tests/calm.js`): `curation.json` without what the app never reads
  ([loading.md › The players' curation](loading.md#the-players-copy-of-the-curation)).
- **`minify.js`**: the scripts of a staged copy minified by terser (pinned: `TERSER`, installed outside the repository,
  found through `NODE_PATH`), a source map beside each; never `sw.js`, `proto/lab.js`, the pages or the CSS; it fails when
  a file's `?v=` references change.
- **`unminify.js`**: an error report's `file:line:column` (or a pasted stack) mapped back to the original file and line
  through the `.map` files of the live site, of a built copy (`--dir`) or of a commit rebuilt here (`--commit`); the
  report's `av` hash must match the maps' `app.js`, else exit 2 ([PAGES.md](../PAGES.md#the-build-at-deploy);
  `tests/unminify.test.js`, `tests/staged.smoke.js`).
- **`stamp_versions.py`**: the version numbers stamped at deploy (`pages.yml`, on the staged copy): every `?v=` a content
  hash, `LAB_V` and the `sw.js` Lab list one hash of the Lab files, `sw.js` `V` a hash of its `SHELL`, the build number in
  the pages. PRs never edit them (rule W15).
- **`check_versions.py`**: cache-busting consistency, in the source and in a stamped copy (`--dir`): one `?v=` per file
  everywhere, `sw.js` `SHELL` lists what `index.html` and `app.js` load, the Lab list matches `LAB.files` and `LAB_V`. In
  the source it also runs `sheet_version.py`'s check (`--sheet-base REF` on a
  pull request, CI passing the merge ref's `HEAD^1`; `--main` on `main` or a merge train).
- **`sheet_version.py`**: the sheet script's `VERSION`, given at merge (rule D3). `--check`: a PR waiting for
  its version carries one `tools/sync/changes/<branch>.md` and leaves `VERSION`, line 1 and `tools/sync/HISTORY.md` as on
  its base; an assigned one is the base plus one entry on top of HISTORY.md, line 1 short; HISTORY.md has one entry per
  version, no duplicate, no gap; with `--main`, no changes file left, no gate above `VERSION`, no bare `vNEXT`; a pull
  request never changes a gate `main` has. `--assign` (the integrator, at merge, on a branch that holds `origin/main`,
  the merge committed or stopped on a resolved conflict): `VERSION` + 1, the entry at the top of HISTORY.md under the
  Manila date, line 1 short, every gate the PR adds against `origin/main` and every bare `vNEXT` set to it,
  `main`'s gates left alone, the changes file removed; `--dry-run`. `tests/sheetversion.test.js`.
- **`stack.json`, `stack_check.py`**: the pins of the technology stack (rule W9): one item per runtime, tool, runner
  image, data snapshot or external API whose version the repository chooses and no package manager tracks (Node,
  Python, the runner label, Prettier, Playwright, Pillow, rclone, the FishBase snapshot, the iNaturalist and GitHub REST
  API versions, the Apps Script runtime), with where each is written and where its latest stable is looked up.
  `--check` (offline, the PR check) fails when a pin in the repository differs from `stack.json`; `--latest` looks every
  item up at its source and prints what is behind (informational, exit 0; `--all`, `--json`). `tools/brief.py` shows the
  `--latest` count once a Manila day (`main`'s copy, 3 s at most, cached in `tools/.cache/`). GitHub Actions are
  Dependabot's (`.github/dependabot.yml`).

## Working with the repository

- **`train.py`**: the merge train (rule W26). `python3 tools/train.py [--dry-run] N…` checks each PR (open, on `main`,
  no draft, no `needs-pierre`, green on its head, no sheet changes file; from `BODY_FROM` on, its description: "Choices
  I made" None, and each item of "Players see" quoting Pierre with a date or marked "integrator's call"), builds `main`
  plus their heads in a temporary worktree (the sheet rules checked by `main`'s copy of `sheet_version.py`: no PR's
  code runs), checks the heads and base again before pushing `train/<UTC time>` and waits for Checks and Smokes.
  It lists the jobs that must succeed from the train's own workflow files (`smoke (…)` jobs only unless the whole diff
  is docs, `smoke_scope.py`) and refuses a train where one was skipped or missing (rule W12).
  For one PR, `train_reuse.py` then drops from that list what the PR's own CI proved on the identical tree.
  It squash-merges each PR at its tested head in order (stopping if `main` moved) and compares `main`'s tree with
  the train's. The queue gives both runs `--sha FULL_SHA` for one PR, so a moved head must pass its own gates
  before it can train. `gh api` GET and PUT only, no force-push. See `tests/train.test.js` (a stand-in `gh`, a bare origin).
- **`train_reuse.py`**: same-tree reuse of a PR's CI on its train (rule W26; Pierre, 2026-11-26, REE-121 (a)). For a
  one-PR train it proves, obligation by obligation, that the PR head's latest Checks run (all three jobs) and its
  `answer cost` job ran on GitHub's merge of that same head into the same `main` commit, with the train's tree: run
  and jobs successful at attempt 1, `pull_request` event, this repository, at most a day old, the workflow file the
  base's, no job reading its event, and the "Tested commit" annotation each job writes read back through the API
  (parents and tree). The versions check's train mode is the build's `sheet_version.py --check --main`. Anything not
  proven runs. `TRAIN_REUSE`: `on` (default) names the branch
  `train/<time>-reuse-checks` / `-reuse-cost` so the jobs' `if:` skips them, `shadow` logs a "Reuse audit" line and runs
  everything, `off` is the rollback (`TRAIN_REUSE=off`). The browser
  matrix is never reused. The queue logs the audit line and appends each train's evidence to `train-evidence.jsonl`.
- **`smoke_scope.py`**: whether a Smokes run needs the browser matrix (rule W12), in its `browser scope` job. On a train
  push it walks the "Train: …" merges down to the base, checks the base is on `main` and classifies every path of the
  diff (`--no-renames`: deletions and both sides of a rename) against `DOCS`, the PR `paths-ignore` list read with
  GitHub's rules. Only a proven docs-only train answers `browser=false`; anything it cannot prove runs the matrix.
  `train.py` classifies the same diff. See `tests/smokeparts.test.js` and `tests/train.test.js`.
- **`codeql_scope.py`**: whether a CodeQL run analyses its commit (`.github/workflows/codeql.yml`, its `CodeQL scope`
  job; REE-121 (c)). A PR's change is GitHub's merge commit against its first parent, its second parent checked to be
  the PR head; a push to `main` is the change from the commit before the push. Every path (`--no-renames`) must match
  `EXEMPT`, an explicit list of docs and data, and none `NEVER` (code, workflows, configuration and dependency files)
  for `analyze=false`; anything unknown is analysed, and so is the weekly run. See `tests/codeql.test.js`.
- **The session hooks** (`.claude/settings.json`) run tools from a trusted Git revision. SessionStart,
  InstructionsLoaded and SubagentStart each fetch `origin/main` before selecting a script, because eager instruction
  loads can run asynchronously before SessionStart. The fetch is non-interactive, bounded to three seconds and
  updates only the named remote-tracking ref. The branch, index, working tree, tags and FETCH_HEAD stay as they were.
  Each event pins the selected commit. A failed fetch or timeout makes freshness unknown and skips the affected
  startup script. SessionStart supplies the Manila clock and recovery pointers on failure. InstructionsLoaded errors
  appear in Claude hook diagnostics. The prompt clock works offline, with a direct Manila clock if its script is
  unavailable. The tool guards retain their existing behavior on the cached ref, including recovery when it is absent.
  This refresh cannot change instructions that Claude already loaded from the checkout (`tests/hooks.test.js`).
- **Brief freshness** is still read-only. `brief.py` compares the local ref to remote main with a bounded
  `git ls-remote`. This covers manual runs and main moving after a hook's fetch. It reports agreement, a different ref
  with the fetch command, or unknown freshness. The local ref's age comes from its reflog or commit.
  See `tests/brief_fresh.test.js`.
- **`guard_bash.py`**: the Bash guard (PreToolUse, given with `-c`: the JSON stays on stdin): refuses at once, with the
  way out, a shell command carrying code or editing in place (heredoc, `python -c`, `node -e`, `perl -e`, `sed -i`,
  `bash -c`, code piped into an interpreter). Quoted text is not read as a command; a command
  substitution is, and so is the body of a `cat <<EOF` heredoc with a bare delimiter, which the shell expands;
  `git show origin/main:tools/X.py | python3 -I -` stays allowed; an error in it lets the command through, except in
  the push rule. That rule is a strict allowlist, not a reading of where a push goes (every attempt to resolve the
  destination left another bypass in the Codex review of #1631, so that part was cut, rule W27): a command line with
  `push` or `send-pack` as a word beside a `git` word (any position, wrapper, condition or quoting; a git alias for a
  push, or any word of a git command that the shell expands: a variable, a substitution, an unquoted glob or brace, except
  a commit message; over-refusal is accepted) is refused unless the whole line is exactly `[cd <literal path> && ]git push [-q] [-u]
  origin <branch>`, `… origin HEAD:refs/heads/<branch>` or `… origin <branch>:refs/heads/<branch>`, with `<branch>` a
  literal `claude/*`, `codex/*`, `train/*` or `ccr-*` name, and only when the repository configures no
  `remote.origin.push`, `remote.origin.mirror` or local `push.default` (a configuration it cannot read refuses; REE-346,
  REE-345). A line refused only for its form gets a message that names the exact allowed command (`git push -q -u origin
  <refspec>`, the refspec as written, so `HEAD:refs/heads/<branch>` stays one, with the line's `cd <path> && `) and says
  running it is the intended way. That holds only when the push is the line's only command: at most the literal
  `cd <path> && ` of the allowed form before it, origin and a literal branch, a redirection or a plain extra flag, and
  after it only a pipe into `tail`, `head`, `cat`, `grep` or `wc`. Any other command before or after it (a checkout, a
  `&&`, `;`, `||`, `&`, a newline, a quote or an expansion) gets the ordinary refusal and no suggested command: the
  stripped push would not be equivalent, and which prerequisites are safe to drop is not for the guard to decide (Codex
  on #1740). The "do not work around" sentence is kept for every refusal that is not form-only. The wording changes, not what is allowed. The merge train needs no exception: `tools/train.py` pushes from its own process, not through Bash. The guard
  is a seat belt: the protection of `main` and `release` is server-side (REE-72's release ruleset, REE-345's deny rules,
  Pierre's). `--check 'CMD'` by hand; `tests/guard_bash.test.js`.
- **`agent_guard.py`**: the same on Agent: refuses a launch without `model` or `effort` (a fork passes), naming the
  keys seen, and refuses effort `max` without a line starting "Effort max because:" and a reason in the description or
  prompt (REE-266; `xhigh` is not checked); logs each (model, effort, type, description, never the prompt) to `claude-agent-launches.jsonl` in the
  git common dir, counted per day by `brief.py`. `--check JSON`, `--report [DAY]`; `tests/agent_guard.test.js`.
- **`issue_guard.py`**: the same on Linear's `save_issue` (matcher `^mcp__.*[Ll]inear.*__save_issue$`, any server name
  holding "linear"): refuses a new issue (no `id`; an update passes) whose description has no line
  `Searched: <what> — <what was found>`, and says where to search and to fold into an existing issue instead.
  `--check JSON`; `tests/issue_guard.test.js`.
- **`stop_guard.py`**: a Stop hook (REE-244): in mode auto, holds the turn of a session that has launched agents from its
  main thread while `brief.py` warns that the last launch or the last sweep is older than the interval of
  `tools/checkin.md` (the brief's own mode, launch log and warnings, loaded from main). It lets the stop through in
  pilote, for a subagent or another session, when a tool is missing (no launch log, no brief, no interval) or on its own
  error, and after a hold when the last message has a line "No launch possible:" with a reason. No counter: the log is
  read again at each stop. `tests/stop_guard.test.js`; the hook command in `tests/hooks.test.js`.
- **`instr_log.py`**: the core trial's log (#1200 §3), `claude-instructions.jsonl` in the git common dir: InstructionsLoaded,
  SessionStart and SubagentStart hooks note which file loaded for which agent and why (with its hash and core line);
  SubagentStart gives the Manila time and main's core line. Missing tools and recording failures are surfaced.
  `--report [--since HH:MM]`, `--expect [REF]`;
  `tests/instr_log.test.js`. `brief.py` warns when CLAUDE.md, AGENTS.md or `.claude/` differ from origin/main, and
  names the docs past their size mark (read from `tests/docs.test.js` `DOC_MARKS`;
  [decision](../decisions/2026-11-19-doc-size-marks.md)). The second line of `--short` links Project Home and
  Drive Reef_ID. The questions line points to Linear's Decisions for Pierre view and reads the last question
  number from STATUS. The brief never queries Linear ([decision](../decisions/2026-11-21-linear-tracking.md)).
- **`night.py`**: the night report (17:30 to 04:00 Manila): PRs merged in
  it with their agent time (`effort.py`'s measure) and total, trains run and red, PRs opened and still open with what
  holds them, and a pointer to the night's launches, which Linear holds (REE-389); "⚠ Nothing
  merged" when the night was empty. A PR by anyone but the repository owner or a known agent identity shows as
  `[outside] by <login>`, with no title (the same in `brief.py`; REE-346; `tests/outside_prs.test.js`). Follow [Integrator startup](../INTEGRATOR.md#integrator-startup) to decide when to
  send it. UserPromptSubmit supplies the clock. It receives technical events too. The legacy `--night-due` flag reports
  uncertainty and leaves the old local marker alone. `--json FILE` reports a saved snapshot. See `tests/night.test.js`.
- **`effort.py`**: the measured agent effort of the last ~300 merged PRs: agent time is the branch's first
  commit to the head's checks going green, open-to-merge apart; commits, Codex rounds (the "@codex review" asks), files
  and lines; a type (fix, feature, study, content, engine, sheet, admin, docs, tooling; `a+b` for one touching both) and
  a size band (XS up to 20 lines, S up to 100, M up to 400, L up to 1500, XL above). `--table` (medians and the 25-75%
  range per type and band), `--like 1084,1082` (the PRs cited), `--estimate TYPE SIZE` (the median, the range
  and the 5 closest PRs to cite: "comparable to #A, #B, #C: median X (range Y-Z)"), `--check FILE.md` (fails on
  an effort figure with no `#NNN` on its line or bullet; `<!-- effort-ok: why -->` marks a figure that is no estimate; run
  by `tests/docs.test.js` on the studies of 2026-11-19 on). It reads GitHub through `gh api` (REST), cached under
  `$XDG_CACHE_HOME/coral-id-imr/effort` (never in the repository). Long sheet PRs include the waits for the
  `VERSION` and for Pierre's answers: read the median and the range, not the mean.
- **`asked.py TERM…`** (`--any`): before any question, prints the entries of `docs/ANSWERS.md`, AGENTS.md, the rules
  and the decision records holding the terms (accents ignored), file:line, and the ledger on each open PR's branch
  (`gh`, `git fetch`; "PR #N"; skipped with a note offline, `--no-prs`); its last line goes under the question. A hit
  is evidence to check for its scope and later amendments, never by itself an instruction.
- **`answers_check.py`** (`--check` in the docs test): each ledger entry from 2026-11-19 says "Applied: <doc or #PR>"
  or "no doc change", or a later "Applied in #N:" entry names its Q or its time and first words (`KNOWN`: older); a
  ROADMAP or reviews index status waiting on an answered Q fails; studies are only reported.
- **`decisions_index.py`** (`--fix`, `--check`): the decisions index from the records, by date then file name.
- **`health.py`, `infra.json`**: the hourly Health workflow's script (`.github/workflows/health.yml`;
  [PAGES.md › Infrastructure health](../PAGES.md#infrastructure-health)): the live site (`index.html` and `data.json` with
  their stamps), the live build against `main` (the Deploy Pages run its `<meta name="build">` names, and the commits of `main`
  not live after 45 minutes: REE-279), the sheet script's public read-only request and its `v`, the twice-weekly backup's age (only with the admin
  token), and the infrastructure numbers against their free-tier limits (Pages 1 GB from `main`'s tree, R2 50 GB (the free tier is 10 GB) from
  `infra.json`, measured by hand; the sheet's cells and slowest operation through `readInfra` with the token), a
  warning past 70%. Standard library only, every request injectable; `tests/infra.test.js` on `tests/infra.fixtures.py`.
  `brief.py` shows the numbers as one `Infra:` line, read from the run's annotation; the admin's To do › Alerts card reads
  the sheet live (`Code.gs` `readInfra_`).

## Per-answer cost

The work one answer makes on the device, counted so that a change can be judged on it (section 1 of
[the design study of REE-265](../reviews/2026-11-24-incremental-engine-state.md); the per-answer timings are in
[the measurement note](../reviews/2026-11-24-per-answer-cost.md)).

The target is the app's, not a subject's (Pierre, 2026-11-24 14:06: «Les optimisations doivent être valables pour tous les
sujets, pas juste les poissons. On optimise l'app, pas un sujet en particulier», REE-274): every subject is measured at a
short history, a medium one and a long one (fish, corals and sea slugs at 50, 500 and 3,000 answers), and the heaviest
subject is a test case, not the definition of the target.

- **`answercost.js`**: plays a few answers on a simulated player's saved state, signed out (signed in with `--syncs`, below), in Chromium, and counts how
  many times each named function of the app runs per answer (V8's precise coverage) and the characters
  `localStorage` reads and writes (at its `getItem` and `setItem`, so the kept queues' direct writes count too). Work counts, not timings: they do not move with the machine's load, so a ceiling can
  fail a check. The page's `Math.random` is seeded and its clock starts 30 s after the state's last answer (a player in
  the middle of a session; `--clock 14400` is the study's condition). **Each state is also counted back after a break**
  (`subject:answers:back`): the clock starts 30 days (`BACK`) after the state's last answer, so the first question starts
  a new visit and a comeback (`model.js` `rustNow`: the rust is summed again at every answer of it, `rustAdd`), no
  warm-up is played (the visit's first answer is the comeback's first; a session state's two warm-up answers are left
  out), and only the answers given in the comeback (rust left, `CB.r`) are counted. **Every answer is taken alone**, in
  a session as in a comeback (the coverage and the storage counters read and started over after each answer, which
  leaves the totals as they were): the row's `each` keeps each answer's calls, `eachTop` each answer's 12 heaviest
  functions, `peakCalls` the heaviest answer, `peakAt` which answer it was and `peakTop` its 30 heaviest functions, and
  the table shows it ("Heaviest answer"); `--repeat` compares the heaviest answer too, so a build that lands on one
  answer (once a page load, or once the units in play change) is seen and budgeted, not only its share of the average. After a short
  history the comeback ends within a few answers (corals and sea slugs at 50 answers: 3), and fewer than `BACK_MIN` (2)
  fails the run. **A count is repeatable** (REE-281): the clock is virtual
  (`Date` and `performance.now` stand still between the tool's ticks: 4 s of thinking and 6 s of pause an answer), the random
  numbers start over from the seed at each tick, every photo is the same 1 x 1 picture served at once, the **page boots on About
  and is at rest before the quiz opens** (the script tiers come in as they load, and a `route()` of theirs
  (`proto/lab.js` `labLoad`: the last Lab file in redraws Home or a Lab page) renders Home before the quiz in some loads
  and not in others; the question a boot draws is kept by the quiz
  (`quiz.js` `pendShow`, `pendTake`) and shown again by any later `route()`, with the photos it joined to the session's
  window (`model.js` `SEENQ`) and the planner's memory of it (`last`, `lastQs`), so no restart of the plans or the numbers
  could undo it: `fish:50` at seed 3 asked another sequence in one run of five, 0.113 M or 0.118 M calls an answer. About
  draws no question; the tool waits for every tier set up (`HAVE`), the Lab files loaded (`LAB.pending`), the planned
  questions' photos and the idle tasks, fails
  naming the page's state when a question, a window of photos or a bar is still there, then drops the plans, starts the
  numbers from the seed and opens the quiz), the draw's data is filled in idle time before the count (below), and the data (every
  `.json` file the page asks for) is the pinned tree's, as the players are, while the code is the tree under test's. So
  neither the machine's load, nor the order of an idle task, nor a photo that fails, nor a bot's refill of the photos
  (a Candidate photos commit changes `seaslug-game.json` and `data/cand.json` on main with no change of code) moves a
  count; the seed alone changes the questions drawn. Before this, the same `fish:50` and seed counted 133,183 calls an
  answer twice and 183,144 the third time (on one commit), which failed a merge train. **The draw's data filled in idle
  time is counted apart** (`app.js` `drawFillSoon`): held since the boot by `DRAW_FILL_HOLD`, let go once the quiz is
  open and awaited (`drawFillDone`) in a window of its own, the row's `fill` (the units its slices went through, their
  named calls and `top` functions; the table's "Filled idle" column). Its calls are in no answer's count, as a player's
  answers find it done once the quiz has been open a moment; a fill still running inside an answer's window would move
  between answers with the machine's speed. Not before the quiz opens: its first `route()` applies a rebuild pending
  since the boot (`CUR_NEW`: a fetched curation that differs from the page's copy, another reserve id, the script's
  structure version; then `build`), which moves the data version and drops every data view (the fish 3,000-answer
  states do). `fillIn` counts the units
  filled idle within each answer counted (the data version moved during the count): their calls are that answer's, and
  the column names them. A change that needs newer data (a
  field the code now reads) moves the pin. The run fails, naming the state, when the page loaded another
  subject than the state's, holds a history far from the state's, played under three quarters of its answers or raised a
  page error. Options: `--states fish:50,coral:500,seaslug:3000:back` (subject `fish`, `coral` or `seaslug`, then the answers,
  then `:back` for the comeback; the default is the eighteen states of the budget), `--dump A.json,B.json` (states made earlier), `--n`, `--warm`, `--seed 1,2,3` (each state
  counted once a seed), `--clock`, `--out FILE`, `--budget FILE` (exit 1 when a count passes its ceiling, naming the state and the count),
  `--write-budget FILE [--margin 1.25] [--also A.json,B.json]` (the largest counts of this run and of earlier `--out`
  files, times the margin, as the ceilings of the states measured only), `--regen`, `--par N` (N states made or counted
  at once, each count in a Chromium of its own; 1 by default, 3 on CI), `--throttle N` (the page's CPU N times slower),
  `--trace` (each row keeps where every random number was drawn, `rtrace`, to find what a draw depends on when two runs
  part; it also writes the page's state at the restart), `--data-now` (the tree's own data, to see what a refill changes),
  `--repeat N` (each state and seed counted N times; exit 1, naming the run, when the questions asked (`asked`) differ or
  the calls an answer differ by more than 0.1% or the storage counts by more than 5%; `--out` keeps every run and
  `--write-budget` takes the largest), `--check` (`VIEW_CHECK` on: every read of a kept view computed again and compared,
  a difference a page error that fails the run; no budget), **`--syncs K` (signed in, REE-298)**: the page signs in to a
  made-up account (`Answercost Probe`, its answer log the state's, as `sync.js` `signIn` leaves a new account) and the
  sync script answers from an in-memory sheet in the tool's process (`tests/gas.js` through `tests/syncpage.js`: the
  page is a local copy, `app.js` `LOCAL`, so its requests to the sheet go to `window.SHEET_STUB` alone, and every other
  request is aborted: none reaches the real sheet, rule D1). The page syncs at its boot and once more before the restart
  (the account made, its first load); after the idle fill, K syncs (`syncPush`: the copy held or a load, the merge, the
  save and its reply) are each counted in a window of their own with the fill they leave (asked as the next plan asks
  it), the row's `syncs`: whether the data version moved, the units filled again, `drawPhotosCalc`, whether the state
  version moved and the state views computed (`STATE_CALCS`, REE-300), the views the next read computes (a window of its
  own after the sync: the score of each unit of the subject on screen's progress scale, as its pill, its progress page and
  the draw read them; a view the sync's visits took the place of is made again there), the named calls,
  the requests the sheet answered, the views computed (`calcs`), a table of its own. The tool also waits, after the
  syncs, for the tip outside the games (`quiz.js` `tipOut`, `TIP.OUT` ms on the machine's clock, started over by every
  page drawn, a sync's merge redraws included) to have fired: its card logs an event whose id takes a number from
  `Math.random`, the draw's seeded stream, so a card landing in the first answer's window (before or after that
  answer's planning, with the machine's speed) moved the numbers by one and the questions asked with them (REE-265:
  `seaslug:3000` seed 3 asked `g:Melibe` or `g:Dendrodoris` first). The history is the one the sheet
  replays from the device's log, which keeps the last 2,000 answers, so the history check is off; no budget. To check a change to the tool or to how the page is started: `--repeat 5`
  on the eighteen states and seeds 1 to 3, unloaded and with `--throttle 4` or a few CPU-bound processes beside it.
  A state is made once by `learnsim.js --dump` (profile `lectureRA`, seed 1; the fish and the sea slugs answer yes to the
  card that offers a part of the slate by choice, the corals meet none) and kept in `REEFID_ANSWERCOST_CACHE`, by default
  `reefid-answercost` in the temporary directory. The missing states of a subject are made by one run to the longest of
  them, which saves the shorter ones on its way. **The players are made on a pinned version of the app**
  (`PLAYERS_AT`, a commit of main, read with `git archive` and served to `learnsim --root`; the tools, the profiles and
  the answering are the current ones), not on the version being counted: a change of the draw changes the player the app
  makes of the same simulated person (the sea slugs at 500 answers: 82 units met on one commit and 68 on the next, after
  the ease weight changed, and twice the `scoreOf` calls), which would move the counts of a change that did not touch the
  code counted. The same pin serves the page its data (every `.json` file, above), so the players' units are the data's they
  were made on. A player is what an older save is; the version counted must read it. Moving the pin means making the
  players again and setting every ceiling again, in a PR of its own. The sea slugs are played through the same fish engine
  (`learnsim.js --subject seaslug`: each profile's fish part, `tools/learnprof.js` `ENGINE`, rule S1). It takes the machine
  slot (rule W24).
- **`answercost-budget.json`**: the ceilings, per state, of the total calls per answer, the calls of the heaviest
  answer (`peakCalls`), the storage read and written, and
  the functions that grew with the state (`introduced`, `scoreOf`, `faOf`, `lvStepCalc`, `bonusCalc`, `lvlNext`,
  `treeScore`, `achSnap`, `sheetV`; `bonusCalc` is the units in play computed and `lvStepCalc` a unit's level computed,
  once per version of the state: `app.js` `bonusList` and `model.js` `lvTable` are views whose readers V8 cannot name,
  their reads counted as `stateNow`). Each is the largest count over three seeds (1 to 3) of the state, times a stated
  margin (`margin`), rounded up to two significant digits; CI's job counts seed 1 only (the default), so a ceiling is
  written from three seeds and held at the first (the file's `about` says why: fish:50:back at seeds 2 and 3 is above its
  ceiling). A step that lowers a count rewrites its ceilings with
  `--write-budget` in the same PR, for the states it measured.
- **Where it runs.** Not in the agents' local checks: `tests/answercost.test.js` holds the pure parts only (the states,
  the ceilings, the verdict, the budget file's coverage, the shape of the CI job), and `node tests/run.js` never starts a
  browser for it (Pierre, 2026-11-24 14:06: «Une à deux minutes x le nombre de vérifications x le nombre d'agents par
  jour, ça monte très très vite»). Every count, every subject, runs in the **`answer cost`** job of
  `.github/workflows/smokes.yml`, beside the smokes (no `needs`, its own runner, Playwright as the smokes have it): a
  count over its ceiling fails that job and names the state and the count (an `OVER BUDGET` line and an error
  annotation), and the job's summary holds the table of every state's calls per answer. A pull request that changes only
  docs skips it with the smokes; a merge train runs it. The job makes the saved players afresh each run, on the
  pinned version of the app (three `learnsim` runs, one a subject, side by side, then the eighteen counts three at a
  time; the comeback states read the same saved players),
  and keeps nothing between runs. If its time ever passes the longest smoke's (the job's time is in each run, and in the
  PR that added it), the next step is the Actions cache for the players, under a key of the pin and
  `tools/learnprof.js`; a cache made on a branch is read by that branch only, so a merge train would need it made on main.
- **By hand, for an agent working on speed** (the nine saved players: about 2 minutes 15 s to make on a quiet machine,
  once, then the eighteen states about 3 minutes to count, 1 minute 30 s with `--par 3`; much longer when the machine is
  loaded or the slot is taken):
  `SMOKE_SLOTS=1 node tests/slot.js --name answercost -- node tools/answercost.js --budget tools/answercost-budget.json`,
  or `--states fish:500,seaslug:500` for the states a change touches.

## The sheet script

- **`timings.js`**: the sheet's `Timings` tab summed up ([sync.md › The Timings tab](sync.md#the-timings-tab)): read the
  tab read-only through the Google Sheets connector (range `Timings!A1:G`, saved as the JSON it returns) or as a CSV,
  then `node tools/timings.js <file>` (`--json`, `--day` / `--week`): per operation the weighted count, median, p90, max
  ms and most rows read, the trend over time, and the quota lines (6 min an execution, 90 min of triggers a day). Pure
  functions exported for `tests/timings.test.js`.
- **`analyses.js`**: the admin's Analyses report ([analyses.md › Where it computes](analyses.md#where-it-computes)).
- **`ansize.js`**: the admin's answer-log read measured, plain against lean ([sync.md › The lean answer log](sync.md#the-lean-answer-log)):
  `node tools/ansize.js` (made-up logs of 7,700 and 23,100 answers, `tests/anslog.js`, through the script on the tests'
  stub; `--n N` other sizes) or `--in answers.json` (a saved plain readAnswers reply): the bytes, raw and gzipped, the
  times to pack, write and read back, the rows checked equal.

## Coral content

- **`build_extra.py`**: the extra Dauin genera for the Coral ID Key and the bonus genera (`data.json` `x`); it keeps the
  plain sentence on a rebuild and holds the reworded texts of the bonus genera (`apply_book_rewrite.py` below).
- **`apply_bonus.py`**: the bonus genera in games: marks the photos of observations that are not Research Grade
  `gid: 1` (it asks iNaturalist) and moves their multi-coral photos to `more`. Its list is `core.js` `BENTHIC` + `BONUS`
  (`tools/genera.py`; Millepora's photos follow the same rule); run it again after `build_extra.py`.
- **`genera.py`**: shared helper: the game genera and the Key-only ones (`game_genera`, `key_only`, as `core.js`
  `gameOf`), read from `core.js` `BENTHIC` / `BONUS`, and `cap_sheet()` (`CAP.sheet`).
- **`commonness.py`**: how common each game genus is near Dauin (iNaturalist, read only: verifiable observations and
  distinct observers within 40 km, plus the old name of a genus whose `crit` / `imr` lines say "formerly X") → `cm` on its
  `data.json` record (their geometric mean). It prints the table; `--dry` writes nothing. Run it again to update.
- **`presence.py`, `presence_checklists.json`**: the presence rule, defined once (rule C8): `near_dauin`,
  `ph_confirmed`, the checklists (FishBase Table 1 for the Philippines, Corals of the World's Philippine ecoregions, the
  derived name lists), `species_presence` / `confirmed_species` per genus, and `label_confirmed` for a species with no
  published name (3 observers with its label in the Philippines). Read by `build_fish.py`, `fetch_local.py`,
  `coral_presence.py` and the sea-slug tools. Checklist names are matched through the species rows of `taxonomy.json`
  (`taxonomy.py` `aliases`: the name WoRMS accepts now and iNaturalist's spelling), for the subjects the file holds
  (corals and fish). A Corals of the World name mapped by decision rather than by WoRMS carries its reason in the
  checklists' `cotw` `decided` (*Plesiastrea versipora* of the Philippine lists is *P. peroni*, Juszkiewicz et al. 2022;
  `data/presence.json` picks it up at the next `coral_presence.py` run).
- **`coral_presence.py`**: `data/presence.json`, the presence rule per coral photo species, for the admin's "out of rule"
  flag (`presence.js`; [data.md › Presence](data.md#presence-of-coral-species-presencejson)).
- **`taxonomy.py`, `taxonomy.json`**: the build-time reference of names
  ([taxonomy study](../reviews/2026-11-05-coral-taxonomy-study.md) section 5, small form). **The app never loads it.**
  One section per subject (`SUBJECTS` in the tool, by `unit`), one record per line.
  - **The corals**: for every `data.json` genus, its role, the app's own wording copied verbatim (`app`: family, the IMR
    lecture's "formerly…" lines; never corrected, rule C1), WoRMS (id, status, family, accepted species) and iNaturalist
    (id, family, the species it lacks or spells otherwise); the former genus names (listed by hand, plus WoRMS's genus
    synonyms still met on iNaturalist or in a checklist or photo name); species rows where they pay (WoRMS moves into an
    app genus whose old name iNaturalist knows, Corals of the World names and photo names, served or candidates, waiting
    ones included, WoRMS writing otherwise); the watch list (the Favites revision and *F. irregularis*, the unnamed genus
    inside *Fungia fungites*, Tubipora's lineages, *Cyphastrea agassizi*: reported when WoRMS or iNaturalist moves,
    never applied); a dated log of the changes each refresh found.
  - **The fish** (`build_species`, `python3 tools/taxonomy.py --subject fish`): every `fish.json` genus (role its
    circle, `app` its teaching family's scientific names) and every species, in the game or out (`species`: WoRMS's
    record of the name as written, else of the AphiaID `fish.json` gives it, `exact: false` for a spelling WoRMS does not
    know; the accepted name and AphiaID; the iNaturalist taxon `fish.json` gives it, its name when it differs, the taxa
    an inactive one points to; flags for a former combination, a moved genus, a spelling, iNaturalist differing from
    WoRMS and `fish.json` behind WoRMS); species rows for the names met that resolve to a fish species (`fish.json`'s own,
    the photo names of `data/fish-cand.json` and `fish-game.json`, FishBase's checklist); the genera of those names WoRMS no
    longer accepts. The WoRMS synonyms stay in `fish.json` `ref`. WoRMS by name and by AphiaID
    (`AphiaRecordsByAphiaIDs`), 50 a call; iNaturalist details, 30 ids a call.
  - A report, never a change: the game's names are Pierre's (rule C5). WoRMS batched (50 names a call), iNaturalist in
    bulk (the Scleractinia genera and species, 500 a page) and paced (~1 request/s, a User-Agent, 429 / 5xx retries);
    the replies cached in `tools/.cache/taxonomy.json`, so a rerun is offline and identical (`--offline`, `--refresh`,
    `--dry`); `--check` (offline, `tests/taxonomy.test.js`) checks the layout, `data/names.json` in step and the copied wording
    against `data.json`. Run it monthly, and before a content pull request that touches names or families.
  - **The lineage** (`lineage`, `build_lineage`, every subject of `LINEAGE`: the corals' `data.json` genera, the
    `fish.json` and `seaslug.json` genera): each genus's WoRMS record and classification, with every rank WoRMS gives,
    from the subject's root, the lowest common ancestor of its genera
    ([data.md › The taxonomic lineage](data.md#the-taxonomic-lineage)). The genus AphiaIDs the repository holds (the
    section's own, else the subject file's `ref`; WoRMS by name, the subject's phylum as the homonym guard, only for a
    genus with none), then `AphiaClassificationByAphiaID` for each genus, about one request a second, cached with the rest. The monthly run refreshes it, and `--lineage` refreshes it alone. `--check` fails, offline, when a genus
    has no path to its root, a node has no genus under it, or the root is not the lowest common ancestor
    (`tests/lineage.test.js`). After the file, the tool writes every subject's tree section, whose Lineage view reads it.
  - **The census** (`census`, `build_census`, every subject of `LINEAGE`; [REE-398](https://linear.app/reef-id/issue/REE-398)
    step 1, Pierre 2026-12-07: "few species" is 5 or fewer worldwide, "recent" is since 2000): for each genus the lineage
    placed, `n` its accepted extant species (`x` the extinct ones), and `moves`, the species moved into or out of it since
    2000 (`was`, `now`, the year `y`, `how` it is dated and its `src`, from WoRMS's sources of the accepted record), `und`
    the moves WoRMS gives no date for. Dated by WoRMS's "new combination reference", else the source it gives as the
    record's basis when that is a revision, else the year of description in another genus (a lower bound): never the
    earliest source after the description. `flagged(sec)` lists the genera with 5 species or fewer and a move; the report
    prints them, with the moves dated by a record's basis, to read. About 3,000 WoRMS requests on a first run
    (`--census` alone; the cache holds the replies), one genus per line in the file. `--check` fails offline when a genus
    has no census, a count or a move is malformed or a move is older than 2000 (`tests/census.test.js`). The served
    species count and former names on the sheets, the builders' warning and the admin's list are the next steps; the
    family-level counts are not built.
  - **Its readers**: `inat_taxon(genus)`, the iNaturalist taxon `fetch_local.py`, `cand_gaps.py` and `coral_presence.py`
    search for a genus (`gen.<genus>.inat.id`: no search by name, no homonym guard; a genus the file does not hold, or
    with an inactive taxon, is skipped and said so; another taxon only by Pierre's decision); `aliases(name)`, through
    which `presence.py` matches checklist names.
  - **`data/names.json`**, written with the file (and alone, offline, by `--names`): the admin's extract,
    `{v, doc, coral: {date, sp: {name: {now, iname?, inat?}}, gen: {former genus: genus now}, worms: {genus: {id, fam}}}}`
    (the species rows, the former genus names that are no longer a genus of their own, and each genus's WoRMS AphiaID
    and family, for the corals' Photos › Tree WoRMS view; `fish: {date, sp, gen}`, no `worms`: the fish Tree reads
    `fish.json` `ref`). The admin loads every subject's section (`NAMEJ`, by subject id; `NAMES` the first subject's, for
    the corals' Tree), never `taxonomy.json`, and `presence.js` `nameFlag(p, nm)` puts a neutral **WoRMS: <name>** tag
    next to the source of a photo or candidate whose name (`t`) is a former name, a former genus or iNaturalist's
    spelling of a name WoRMS writes otherwise (`admin.js` `nameTag(p, S)`: in `srcTag` for the corals, the fish photo
    tiles, the fish Candidates card `admin-fish.js` `fishSrcTag` and Photo review's tiles; its tooltip says which).
    Information only: nothing is renamed (rule C1). A candidate fetched after the last refresh gets its row at the next.
- **`game_forms.js`**: the game photos with no growth form (`node tools/game_forms.js`), and `--apply FILE` writes a
  growth-form pass's guesses into `forms.json` `gf` / `gunsure` (never over Pierre's curation `gf`).
- **`apply_plain_sheets.py`**: the plain sentence of every genus (`gen` and `x.gen`) → `plain` (re-runnable;
  `build_extra.py` keeps it on a rebuild); its sources per genus in `tools/plain_sources.json`.
- **`apply_name_roots.py`**: the sourced roots of the coral genus names → `root` (re-runnable); the slate genera left
  without one, each with its reason (`SKIP`). The fish genus roots are `tools/fish_genus_roots.json`, read by
  `build_fish.py`.
- **`apply_id_tips.py`**: `tools/id_tips.txt` → `gen[g].qt`, written in the IMR instance's coral layer
  (`tools/instances/imr/coral.json`) and laid on `data.json`, except the Coral Finder genera's, below, which stay in
  `data.json`. A line with a third column, "Coral Finder", is a slate genus
  the lecture slides do not cover (no `imr`: Merulina, Cyphastrea, Halomitra): its tips are condensed from its Coral
  Finder criteria (`crit`, book pages `pages`) and the script also writes `gen[g].tl`, "ID tips (Coral Finder p. …)",
  the heading every tips box shows (`app.js` `tipsLabel`, `learn.js` `viewGenus`), never "ID tips (IMR)" (rules C1, C2).
- **`apply_coral_apart.py`**: the declared coral pairs' tell-apart lines. It checks the hand-kept `tools/coral_apart.json`
  (every declared pair of `gen` and `x.gen` genera, the slate's with Millepora's and those with a bonus or Key-only
  genus, in `pairs` or in `none` with a reason; each side its own genus's words with its sources) and writes
  `data.json` `ap` / `apsrc` on every coral record (`--check`: exit 1 when they differ,
  `tests/tellapart.test.js`; `--list`: the pairs with what the data says of each genus). Shown in the feedback sheet:
  [quiz.md › The feedback sheet](quiz.md#the-feedback-sheet).
- **`apply_species_notes.py`**: a genus's species notes. It checks the hand-kept `tools/species_notes.json` (a source
  for every line, accepted species of the genus, each species photo one of the genus's own whose species is sure, the
  species of a line under the ID tips confirmed in the country) and writes `data.json` `tax` and the instance's coral
  layer `qn` (`--check`: exit 1 when they differ, `tests/speciesnotes.test.js`):
  [data.md › Species notes](data.md#species-notes).
- **`apply_imr_corrections.py`**: four IMR wordings Pierre corrected after the plain sentences' sources: Seriatopora,
  Lobactis, Heliofungia, Herpolitha (lecture notes, review slides, mnemonic, `sum`, `check` → `info`; the ID tips in
  `id_tips.txt`).
- **`apply_some_species.py`**: the traits of some species only (`gen[g].trs`): Favites `pali`, Goniastrea `plo` (species
  present in the Philippines by rule C6; its header gives the sources and why Dipsastraea gets none).
- **`apply_favites.py`**: Favites and its neighbours: sourced "Other sources" notes on Favites and Goniastrea (species
  recorded in the Philippines only, rule C6), Favites `sum` and size class `s3`, *F. magnistellata* in the slide 65 line,
  `spell` for Diploastreidae. Its header lists what was checked (iNaturalist counts, Corals of the World, WoRMS).
- **`apply_imr_forms.py`**: the IMR growth-form definitions into `forms.json`.
- **`imr_sources.json`** (in `tools/instances/imr/`, with the IMR layer): where each IMR lecture photo in `img/` was found online
  ([study](../reviews/2026-11-15-imr-lecture-photo-sources-study.md)): per photo the deck's file name, `found`
  (`original`, `copy-only`, `none`), the source page and picture, the species and place it is captioned with, the
  photographer and the site's terms, the copies; `searched` says what was searched.
  `apply_imr_sources.py` reads it and credits each photo found as an original on its course record in `data.json` and
  `data/excluded.json` (`a` the credit, `pg` the page that states it; `--check`); the admin shows the traced sites' terms
  from its own copy of the file's `terms` (`admin.js` `LECT_TERMS`) (`tests/imrsources.test.js`).
- **`apply_book_rewrite.py`, `book_rewrite.json`**: the Coral Finder texts (criteria, summaries, look-alike sources, Coral
  ID Key box labels) that followed the book too closely, reworded in our own words (found by comparing each text with an
  OCR of its cited pages, outside the repository: a 6-word run shared, or 80% of its words in the book's order). The map
  keeps only hashes of the old wording and of its 5-word runs, never book text; `tests/booktext.test.js` fails when any of
  these fields shares a 5-word run with the old wording again (`--check`: exit 1 when a listed text has its old
  wording). `build_extra.py` holds the same new wording for the bonus genera.
- **`apply_no_book.py`**: takes every Coral Finder book crop record out of `data.json` and `data/cand.json` (`gen` `book`,
  the key boxes' `ph`); re-runnable, guarded by `tests/nobook.test.js`.
- **`apply_skeletons.py`**: the coral skeleton photos (rule P6): `skel: 1` on every record `judging/skeletons.json`
  lists, in `data.json` and `data/cand.json`, and on no other (`--check`: exit 1 when they disagree); `core.js`
  `applyCuration` drops them, the admin (`own`, `rawCands`) and `fetch_local.py` (`colonies`, the waiting count) skip them
  (`tests/skeletons.test.js`). Run it again after editing the list or rebuilding records (`build_extra.py`).
- **The one-time content passes**, `apply_covers.py`, `apply_look_sources.py`, `apply_sources.py`,
  `apply_review_slides.py`, `apply_cmp.py`, `apply_multi.py`: idempotent; they record how those fields were built.
- **`apply_loc_fix.py`**: hand corrections of a photo's `loc` (five Anacropora photos from Sabah labelled `ph` → `world`).
- **`calibset.js`** → `calibration-set.json`: the coral calibration set
  ([data.md](data.md#the-calibration-set-calibration-setjson), [LEARNING.md](../LEARNING.md) "The calibration set"):
  writes the file from `data.json`, `curation.json`, `quality.json`, `forms.json` and the file itself (sticky);
  `--check` (exit 1 when a run would change it: a member out of play, a genus short; by hand, not in CI, since Pierre's
  Publish can take a member out of play), `--progress STATS` (each member's answers from a saved `?stats=1` reply, the
  members at 20, the difficulty spread, what it can conclude); `tests/calibset.test.js`.

## Photos

- **`fetch_approved.py`, `fetch_local.py`**: the candidates' download and refill, run by the Candidate photos workflow
  ([photos.md › The Candidate photos workflow](photos.md#the-candidate-photos-workflow)). `fetch_local.py <Genus…>`
  limits a run, `--plan` shows offline what it would refill, `--tidy` runs the tidy step alone, `--own` takes only
  Pierre's own observations (below: every genus, whatever its room); it searches the
  iNaturalist taxon `taxonomy.json` gives each genus (`taxonomy.py` `inat_taxon`). `fetch_approved.py --games` (the
  workflow passes it) also downloads any photo of Millepora and the bonus genera still remote (`r: 1`, as
  `build_extra.py` imports them), so every game photo is hosted like the others; the other extra Dauin genera (Coral ID
  Key only) stay on iNaturalist.
- **`cand_gaps.py`**: the game genera short of candidates waiting ([photos.md](photos.md) "No more candidates");
  Key-only genera are left out. It asks iNaturalist as `fetch_local.py` does (its `get`, paced with retries; the genus
  taxon from `taxonomy.json`).
- **`r2_move.py`**: lists what leaves `img/` (a photo with an online original) and what stays, by kind, owner and genus,
  with sizes; `--verify` checks each file on R2 byte for byte (R2's ETag is the file's MD5); `--apply` removes from `img/`
  the files R2 holds identically.
- **`r2_list.sh`, `r2_unused.py`**: the read-only list of the R2 objects nothing uses ([photos.md](photos.md) "Listing
  the unused R2 files"). `r2_list.sh` writes rclone's `lsjson` of the whole bucket (the rclone release pinned in
  `r2_sync.sh`); `r2_unused.py --listing FILE --out DIR` compares it with the repository and writes the report, the
  unused and doubtful lists and the figures in DIR. Neither can modify the bucket; `tests/r2unused.test.js` keeps it so.
- **`photo_recheck.py`**: the read-only re-check of the photos in play ([photos.md](photos.md) "Re-checking the photos
  in play"). `python3 tools/photo_recheck.py [--root DIR] [--out DIR] [--only coral,fish,seaslug] [--cache FILE]` asks
  iNaturalist (ids only, 200 a request, `inat.py`) for every game photo's observation, judges it with the fetchers' own
  predicates (`fetch_local.accepted`, `fetch_fish.usable_obs`, `fish_refs.passes`, `fetch_seaslugs.usable` and
  `usable_gl`) and writes the report (markdown), the failing photos (tab-separated) and the figures (JSON) in DIR. It writes nowhere else and exits 1 only
  when the run cannot be trusted; `tests/photo_recheck.test.js` keeps it so.
- **`photo_quality.py`**: the automatic quality rating → `quality.json`. Rule P1: never Poor for an IMR lecture photo
  (`autoq.py`, also applied by `judging_import.py`; the app and the admin read it so too); the measures stay as they are.
- **`photo_metrics.py`**: objective metrics (sharpness, size, colour cast) of live photos and iNaturalist candidates →
  `data/metrics.json`, the auto-sort's tie-breakers and sanity flags (`--live`, `--cand`, `--calib` against Pierre's ratings).
- **`photo_measure.py`**: [measured.md](measured.md).
- **`find_dups.py`**: near-duplicates → `data/dups.json` (run it again after adding photos). The twin it suggests to keep
  is the larger image, then the licence as the last tie-break (`dup_keep.py`); rule P1, no source priority: IMR's and the
  admin's own photos included. `judging_import.py` likewise never checks a duplicate's or a featured photo's source.
- **`tag_origin.py`**: the `loc` tag (`dauin` / `ph` / `world`) on iNaturalist photos.
- **`judging_manifest.py`, `judging_import.py`, `judging_cand.py`**: the outside photo-judging agent's package
  (`judging/`); `--check` validates. **Strict arguments** (REE-385, `cliargs.py`; also `judging_fish.py`, `cand_gaps.py`):
  `-h` / `--help` print the usage and exit 0; an unknown flag, a mistyped command or genus, or a `--by` with no value
  prints the usage on stderr and exits 2. Both come before anything is read or written: the bare call is a write (the
  import) only when it is a bare call, never by fall-through. `tests/toolargs.test.js` runs each on a scratch copy and
  asserts `data/` and `judging/` unchanged.
  **`judging_cand.py --check`** (REE-537): a judgment of a candidate added, rejected or excluded since stays in its
  `judging/cand/<Genus>.json` as history (the admin reads it in `data/suggest.json` "cand" for every candidate, and
  re-importing a genus replaces all of its candidates' entries), so it is no error and counts for its observation's one
  `best` per view; an id that is not the genus's own is a typo. `--check --backlog` (with `--check` only) makes the
  candidates not judged yet a warning: the Checks workflow runs it on every genus.
  **The same for every `apply_*.py`, `fetch_approved.py`, `fetch_imr_originals.py`, `fetch_local.py`, `commonness.py`,
  `coral_presence.py`, `curplay.py`, `photo_metrics.py`, `r2_move.py` and `tree_section.py`** (REE-385, second part):
  `--help` exits 0, and an unknown flag, a stray word (a genus or subject that does not exist, a directory that is not
  one) or a value flag with no value exits 2, before anything is read, fetched, written or deleted. The `apply_*.py`
  one-shots take no argument besides the `--check`, `--list` or `--files` their header names; `fetch_local.py` takes
  `[Genus ...]`, `--plan`, `--tidy`, `--own`, `--dauin N`, `--ph N` and `--ph-all`; `fetch_approved.py` takes `--games`,
  `--fish`, `--all-remote-unused` and `--out DIR`; `r2_move.py` lists by default (read only, no network) and only
  `--verify` (network) and `--apply` (deletes from `img/`) go further. `fetch_fish.py`, `fetch_fishbase.py` and
  `fetch_seaslugs.py` were argparse already (strict). `tests/toolargs2.test.js` runs all of them on a scratch copy and
  asserts every file unchanged and no network connection opened (a `sitecustomize` refuses and logs any socket connect).
- **`excluded.py`, `data/excluded.json`**: shared helper for the excluded photos: imports skip them, `drop_excluded` keeps
  what it removes in `data/excluded.json`, `restore_unexcluded` puts back what Pierre restored
  ([photos.md › Excluded photos](photos.md#excluded-photos)). `apply_excluded_archive.py` seeds `data/excluded.json` from git
  history; `--files` takes a restored lecture photo's file back from it.
- **`apply_ratios.py`**: the photo shape `ar` into `data.json` (the quiz's layout before the photos load); run it after
  adding photos (the workflow runs it too).
- **`inat.py`**: the one HTTP client of every tool that asks iNaturalist (rule C7; also WoRMS for `build_fish.py` and
  `taxonomy.py`). `get(url)` waits `PACE` after the last request to that host (1 s iNaturalist, 0.3 s WoRMS), sends the
  project's User-Agent (`UA`: `coral-id-imr/1.0 (IMR Reef ID)`, no personal address or account), retries a 429, a 5xx, a
  network error or a cut reply after `WAITS` (5, 15, 30, 60, 120 s; Retry-After when given, at most 300 s), never another
  4xx; `missing=True` reads a 204 / 404 as None. The batched counts: `leaf_counts` (`species_counts` for many taxa, exact
  where iNaturalist's leaf counting allows, else None to ask alone) and `observer_counts` (the distinct observers of the
  taxa with few observations counted from their observations read together, `observations/observers` for the others),
  used by `presence.py`, `build_fish.py`, `fish_commonness.py`; `chunks` for `id=` / `taxon_id=` lists.
  **Every tool asks API v2** (`inat.V2`, REE-122): a v2 reply holds only the `fields=` asked, so each tool names the fields it
  reads; v2's `is_active` takes true or false (no `any`), so `taxa_search` asks the active taxa then the inactive ones; v2's
  `/taxa` has no `order_by` and no stable pages, so `taxa_walk` reads every taxon of a root by id windows with a total
  check (`taxonomy.py`). v2 has no list of a taxon's names (v1's `all_names`): `taxon_names` reads it from the website's
  taxon_names JSON (the same rows, `parameterized_lexicon` as `lexicon`, 30 taxa a request, the same pace clock), for
  `fish_common.py` and `seaslug_names.py`. `tools/stack.json` `inat_api` fails on any v1 URL left in `tools/*.py`.
  `tests/inat.test.js` runs it against a made-up iNaturalist (`tests/inatstub.py`).

## Fish

The fish content and photos themselves: [fish.md](fish.md), [fish-photos.md](fish-photos.md).

- **`build_fish.py`**: the fish content: `tools/fish_source.json` with the instance's layer, WoRMS and iNaturalist
  (cached in `tools/.cache/`) → `fish.json` ([fish.md](fish.md)); `--commonness` applies the species order again, offline.
- **`fish_common.py`**: the curated common names per fish species (1 to 3, written into `fish.json` `cn` by the build;
  `tools/fish_common.json`, its inputs `tools/fish_common_src.json`): `--inat` (batched, ~1 request/s), `--fishbase DIR`
  (the rfishbase parquet tables, pyarrow), then offline; `--check`. [FISH_PATH.md](../FISH_PATH.md) "Common names".
- **`fish_commonness.py`**: the fish species' commonness index within their entry (field counts near Dauin, IMR 24,
  iNaturalist observers in three rings; inputs `tools/fish_commonness.json`, `tools/fish_commonness_inat.json`), applied
  to `fish.json` by `build_fish.py`. `--fetch` asks iNaturalist (batched, ~1 request/s, cached); given entry ids, it
  prints each species' raw values. [FISH_PATH.md](../FISH_PATH.md) "Species order: the commonness index".
- **`fetch_fish.py`**: fish candidate photos from iNaturalist → `data/fish-cand.json`
  ([fish-photos.md › Candidates](fish-photos.md#candidates-from-inaturalist-toolsfetch_fishpy); `--plan` offline,
  `--only`, `--circle`, `--cap`; `--rep` tags the candidates that are their taxon's iNaturalist cover, 30 taxa a
  request; `--refill` refills the short species only and remembers the ones searched to the end in
  `tools/fish_refill.json`, run by the Candidate photos workflow).
- **`fetch_fishbase.py`**: fish candidate photos from FishBase → `data/fish-cand.json`, after `fetch_fish.py`:
  `--fishbase DIR` reads the rfishbase parquet snapshot (pyarrow) into `tools/fishbase_src.json`, then runs offline
  (`--plan`, `--only`, `--circle`, `--cap`); also the FishBase source of the sheet-only photos (`fish_photos.py --sheet`).
- **`fish_refs.py`**: the fish units' reference photos (iNaturalist covers and every taxon-page photo passing the game
  photo rules, FishBase's photos) → `tools/fish_refs.json`, by species, and `away`: the taxon-page photos outside the
  Indo-West Pacific, listed only with their rough region (`region()`; `--relabel` labels the list again after a change
  to it, offline); for every game species, every genus the game has (`game_genera`, the game's genus units as `app.js`
  `treeGenera` has them: every circle's, a surprise card's family excepted) and every entry's family; `--genera` asks
  only the genera with no reference photo yet and adds theirs, the rest kept (`add_genera`). Judged ones join the game
  photos ([fish-photos.md › Reference photos](fish-photos.md#candidates-from-inaturalist-toolsfetch_fishpy)).
- **`judging_fish.py`**: the fish candidate pass on the fish rubric (`judging/FISH.md` "Candidates"): contact sheets,
  `--check`, the import into `data/suggest.json` `fish`. `--subject seaslug` runs the same pass on the sea slugs' candidates
  (`data/seaslug-cand.json`) and rubric (`judging/SEASLUG.md`; `fish_judge.py` `RUBRICS`), files
  `judging/seaslug/<taxon id>.json`, imported into `data/suggest.json` `seaslug`. Arguments are strict
  (`--check`, `--by`, `--subject` and the commands in its docstring only; `--help` exits 0, anything else unknown exits 2,
  nothing written; the bare call and `[id ...]` still import). The corals' ease rubric
  (`judging/BRIEF.md` "Ease: 1 to 5", the shared grid `judging/GRID.md`) has its `fish_judge.py` `RUBRICS` entry
  `"coral"`: its code and caps for `cap` and `with_flag`; no judging file or import takes a coral code yet.
- **`fish_draw_sim.js`**: the fish draw's easy share in the real app: `model.js` `photoSet` drawn per entry and stage of
  a player's level, the share of photos under ease 4 (`--photos FILE`, `--calib JSON`, `--entries`, `--draws`;
  Playwright, in the machine slot); [LEARNING.md](../LEARNING.md) "The fish draw in big pools".

## Sea slugs

The subject in the app: [seaslugs.md](seaslugs.md).

- **`build_seaslugs.py`, `seaslug_source.json`, `seaslugs.json`**: the subject's species list, app-free: the species
  rule C8 confirms in the Philippines (iNaturalist Research Grade over the subject's own area, WoRMS names), their
  commonness (distinct observers), "seen near Dauin", the popularity signals (English Wikipedia pageviews, mentions on
  the public pages the source lists), the stars set, the circles and the photo supply → `tools/seaslugs.json`, which the
  app does not read (`seaslug_game.py` writes the app's own files from it). Pierre's stars edits, the look-alike pairs
  and the photo target are in the source. Cached in `tools/.cache/`; `--check` derives the stars and circles again
  offline and fails when the copied look-alikes or photo target are not the source's; `--target` copies them in again,
  offline, nothing else changed (the cache is not needed). [Note](../reviews/2026-11-15-seaslug-list.md).
- **`seaslug_game.py`** → `seaslug.json`, `seaslug-game.json`: the subject's game data, from `tools/seaslugs.json`
  circles 1 to 3 (`CIRCLES`) and the judged candidates (`data/suggest.json` "seaslug"):
  - **The tree** in `fish.json`'s shape: a family or genus takes its best species' circle; the families' taxonomic
    groups come from the hand-kept `tools/seaslug_groups.json` (WoRMS's classification: `taxa` and each family's
    `tgroup`; a family in no group fails the build); the reference taxonomy `ref` and each genus's `ref`, its WoRMS
    genus, from `tools/seaslug_worms.json` (`seaslug_worms.py` below). The names: `en`, `ensrc` from
    `tools/seaslug_names.json`; the ID marks and tell-apart lines from `seaslug_cues.py`.
  - **The photos in play** in `fish-game.json`'s record shape: sure judgements only, the photo target's start and cap
    for every circle, `ph` "juvenile" as a fish record's phase.
  - **Pierre's curation** (`curation.json` `seaslug`, the sea slugs' part, `core.js` `SUBJECTS` `admin.cur`; written by
    the admin only, rule A1) reaches the file as the fish part reaches `fish-game.json` (`tools/fish_game.py` `in_play`,
    `record`, `gone_ids` with the part's key): a photo he removed, excluded (his part's or the top-level `exclude`, by
    photo id too) or moved with Not this is not in play, and the next sure photo takes its place under the cap; his adds
    (`add`, a species or a genus id) are in play whatever their judgement and never trimmed by the cap (no `auto`; named
    after the species he moved them to); his ease and tags are the record's, a count of other species one could take
    for the subject keeping a photo out (rule P3); his crop (the whole photo `[0, 0, 1, 1]` included) replaces the
    judge's and his rotation turns the files (`ro`), both made at the next `--r2` run (a photo on R2 whose crop or
    rotation changed is listed with its old files, `iv` bumped).
  - **The genus look-alikes** (`genus_looks`, from `tools/seaslug_lookalikes_cand.json`): a genus's `look`, the genera a
    literature set of the survey names with it (the Sea Slug Forum, Nudi Pixel's look-alike index, the papers; the
    set's members rule C6 keeps), are **declared**: `app.js` `treeGenera` adds them to its `look` (the family's other
    genera, `core.js` `treeGenUnits`) and its `decl` (the confusion groups), `UNITS.seaslug` `pairs` makes them the duels,
    and they stay look-alikes whatever the players answer. Its `dlook`, the genera across families only iNaturalist's
    identifications show (the file's genus pairs, not `genusOnly`), are **data** look-alikes: `treeGenera` `dl`;
    `model.js` `dataSeed` gives the pair the declared prior (`confPrior`, `CONF.LOOK`), so it is a trap and a data
    look-alike (`isDataLook`, `dataLooks`: duels, sheets) from the start, until the pooled answers bring its score under
    `CONF.TRAP`. `lsrc` holds each one's sources `[{t, u}]`, said on the sheets (`learn.js` `treeGenusLooks`,
    `treeGenusLookCard`: a genus's page, or the family's or the species' sheet it opens, `treeGenusLooksOn`). A pair
    inside one family adds nothing (the siblings already are look-alikes); a species pair is never taken from the candidates: only the decided ones of `tools/seaslug_source.json`
    `lookalikes` reach `seaslug.json` (species `look`, the species units' declared look-alikes, `core.js` `treeSpUnits`).
    A species judged later enters at the next build.
  - **The sea slugs without a species name**: a species of `tools/seaslug_informal.json` (*Goniobranchus* sp. 5 of Soong
    et al. 2020) joins the tree as a species of its genus when its label passes the presence rule beside C8
    (`tools/presence.py` `label_confirmed`) and its genus is in the tree: id `x:<key>`, no `inat` or WoRMS `ref`,
    `inf: 1`, `src` (its source, shown in small type beside its name: `learn.js` `spNameH`, `app.js` `taxonLine`; never a
    guide's number), `cite`, `doi`, `field` (the iNaturalist observation field, linked from its sheet: `learn.js`
    `spLinks`), its genus's circle, `present` from its label's counts; while the species are not units it is a species
    sheet, and its photos in play play for its genus.
  - **Genus-level photos**: the sure judgements of a genus's genus-level candidates are in play with `sp` the genus's id
    and `gl: 1`, at most the cap, once the genus's photos in play reach the start; `core.js` `treeGen` sends them to the
    genus's family and `treeGenUnits` (`treeGlOf`) to that genus unit only, never to a species (`app.js` `treeGenera`,
    `treeCurate` alike; `treeTaxon` names no species for them).
  - **R2**: `--r2 [--out DIR] [--max N]` downloads the photos in play that R2 lacks with the fish's pipeline
    (`tools/fish_game.py` `download`: an iNaturalist photo host only, Pierre's crop else the judge's, his rotation, the
    four sizes) into `r2-upload/`, and lists them without `r` (`ar`, `cr`, `iv`), the original kept as the fallback; a
    photo not downloaded yet, or whose download failed, stays remote (`r: 1`); a photo whose crop changed keeps its files
    until the next run makes them again (`iv` bumped). The offline build (the default, `--check`) keeps what the
    committed file has on R2, so it writes the same file. `--plan`: what `--r2` would download, by circle, and the R2
    volume. The Candidate photos workflow runs `--r2` while its `SEASLUG_R2` is `on`; `tools/photos.py` `DATA` lists
    `seaslug-game.json`, so `tools/r2_sync.sh` checks the bucket holds the sea slugs' files once they are on R2.
    `tests/seaslug-game.test.js` (the R2 step on a fixture, the host stubbed).
- **`fetch_seaslugs.py`** → `data/seaslug-cand.json`: the sea slugs' candidate photos, data only (nothing downloaded, judged
  or uploaded here):
  - per species of `tools/seaslugs.json` circles 1, 2 and 3 (`--circle`), the photo target's 20 candidates (+5 Life
    Stage: Juvenile places for a documented juvenile form, `photoTarget.juvenile`: *Hexabranchus lacer*), **every usable
    photo of an observation** as the fish's (`fetch_fish.py`: the first photo 1 of the target, each further one 0.5,
    `obs_cost`; the fish's `select` picks them), Research Grade, CC0 / CC BY / CC BY-NC (rule P1), observations annotated
    Egg dropped (`photoTarget.exclude`), the Philippines as one pool, then the fish's Indo-West Pacific box when short.
    Rule P4 is about what a question shows, not about what is fetched: the game draws one observation a question, and the
    judging marks the other photos of an observation `alt` or `dup`
    ([decision](../decisions/2026-11-24-seaslug-every-photo.md));
  - **`--topup`** completes every list already in the file (species, genus-level, species with no name; `--only` takes
    their keys): each observation among the candidates is asked again by id (200 a request, rule C7; more than
    `TOPUP_MAX` (40) requests stops it before the first) and every usable photo of it not taken yet comes, each for 0.5
    of room, never blocking (a list it puts over its target only waits longer for new observations; nothing is removed),
    unless the observation is no longer that taxon or usable, or one of its photos is in curation.json `seaslug` `out`.
    The new candidates wait unjudged and out of play for the judging pass (rule P7);
  - **Pierre's own observations: the fish's rule** (rule P1's fish exception, rule S2): identified to the species
    they are usable even when Needs ID (`ni`), his photos whatever their licence, read by `fetch_fish.usable_obs`
    itself; asked on his own search (`--own`: that search only, every species together, full or not) and taken first,
    so none is left out, every one with every usable photo, whatever the list's room, target and `max` (30): on top of a
    list already full too, and in the genus-level and no-name lists his agreed observations are taken the same way; they
    count in the room, so a full list takes no other observer's photo; never boosted, judged on the rubric like any
    candidate ([record](../decisions/2026-11-24-own-observations-everywhere.md));
  - it reuses `fetch_fish.py`'s searches, cache and pacing (~1 request/s, cached in
    `tools/.cache/seaslug_photos.json`). The file has `data/fish-cand.json`'s shape and record fields, keyed by the species'
    iNaturalist taxon id, `f` = `seaslug-<taxon id>-cand-<photo id>` (the docstring lists the differences);
  - **The sea slugs without a species name** ([study](../reviews/2026-11-17-seaslug-undescribed-species-study.md)):
    `--informal` measures the presence of each species of `tools/seaslug_informal.json` (its label's observations and
    distinct observers in the Philippines and near Dauin, `v1` counts, written into its `presence`) and, when
    `presence.py` `label_confirmed` passes, takes its candidates as a species' (20, keyed by its `key`) from the
    observations in the Philippines carrying its label at its genus, agreed;
  - `--genus-level` takes, for each genus unit (the genera of circles 1-3), observations in the Philippines identified
    at that genus and **agreed** (`agreed`: Research Grade at the genus, or 2 current identifications at the genus or
    below it and none off its line; a coarser one on its line does not disagree), 20 a genus (the photo target's
    `candidates`, never above `max`), keyed by the genus's name, each record `gl: 1` (a photo of the genus, never a
    species'); eggs, Dead, share-alike and ND out, every usable photo of an observation, never an observation in two
    lists (`--informal` first). The genus ids come from one species of each genus (`v2/taxa`, its ancestors, 30 a request); the genus-level
    searches are batched, 30 genera a search read to its end (`id_below`). Both wait in
    `tools/judging_fish.py --subject seaslug todo` (by key and by genus name);
  - **The very variable genera's ceiling**: a species of a genus in `photoTarget.maxGenera` (*Chromodoris*, *Phyllidia*)
    has `max` (30) as its target (`target`), never above it; a very variable genus's genus-level list takes the 30 too,
    any other keeps 20;
  - **What frees room, and egg masses**: the target counts the candidates still usable, by the fish's own rule
    (`fetch_fish.state`, `sure_out`, through `Gone`): one Pierre rejected, excluded or sent elsewhere, one the judging set
    aside for sure (`dup`, a subject not obvious, other species in view) and one judged an egg mass (`data/suggest.json`
    `"seaslug"` `{egg: 1}`, the egg rule's filter 2) count nothing (`held`), and an observation
    whose every candidate is one brings its next usable photos first (`eggs_back`: asked again by id, every observation
    with an egg-mass candidate in the run's lists in one request, under a new candidate's rules; for a species with no
    name, still its label, its observation fields read), the egg-mass record kept beside it (its judgement keeps it out
    of play); `--suggest` names the judgements read.
- **`seaslug_names.py`, `seaslug_names_src.json`** → `seaslug_names.json`: the English common names and nicknames, for
  every family, genus and species of circles 1 to 3, as information (never a choice), each name with its sources (rule
  C2): iNaturalist (its preferred English name and its English lexicon, Latin script only; `/v2/taxa` and the website's
  taxon_names JSON for the names, 30 a request through `tools/inat.py`), WoRMS (English vernaculars; the genera's and families' AphiaIDs by
  `AphiaRecordsByMatchNames`), English Wikipedia (the article's own English title, the intro's "known as" / "nicknamed"
  names, the redirects that are no scientific name; 20 titles a request), the guides of the hand-kept source (an index
  page's links named by a scientific name: Florent's Guide; one page per species, its heading: SEASLUG.WORLD), and the
  names read by hand on public pages (`web`: the page, its words, the date). About one request a second to each API, 2 s
  between two pages; a page that refuses is recorded, never worked around. A name is a nickname when its source says so.
  A name given to two taxa (`shared`) goes to `data/points.json` (rule C5). Cached in `tools/.cache/`; `--check` derives the
  merge again offline from the committed raw replies and fails when a taxon of the game is missing. `seaslug_game.py`
  copies the names into `seaslug.json` (`en`, `ensrc`). `tests/seaslug-names.test.js`.
- **`seaslug_cues.py`, `seaslug_cues.json`**: the sourced ID marks: `seaslug_cues.json` holds, by genus and by family, 1
  to 3 short visible features in our words (`marks`, each line with its sources: `src` {t, u} and where in it), and
  `none`, a genus left without marks and why. `seaslug_cues.py` (`apply`, run by `tools/seaslug_game.py`
  `build`) checks them (a source on every line, https, at most 80 characters, no number, a species named only among the
  genus's game species, rule C6; every circle-1 genus in marks or none; every source used) and puts `marks`, `msrc`,
  `mby` on `seaslug.json`'s genera and families, as on a fish genus (`tools/fish_genus_marks.json`), so the fish engine
  shows them unchanged: `learn.js` `genMarks` and `treeMarks` on the sheets, `app.js` `treeGenera` in the quiz feedback
  ("ID marks (Sea Slug Forum, …)"); run alone, it prints what it covers. Its `apart` holds the
  declared genus pairs' tell-apart lines (`apart_of`, the same checks, on a declared pair only, one side or both) and
  `apartNone` the pairs left without one, with why
  ([quiz.md › The feedback sheet](quiz.md#the-feedback-sheet)). The sheets speak the sea slugs' words (`app.js`
  `UNITS` `words`, `learn.js` `sheetWord`). Sources:
  [2026-11-18-seaslug-cues-sources](../reviews/2026-11-18-seaslug-cues-sources.md). `tests/seaslug-cues.test.js`.
  `species_apply`: the same for `seaslug_species_marks.json` onto the species ([seaslugs.md](seaslugs.md)).
- **`seaslug_lookalikes.py`, `seaslug_lookalikes_source.json`** → `seaslug_lookalikes_cand.json`: the look-alike
  candidates ([survey](../reviews/2026-11-17-seaslug-lookalikes-survey.md)); the app does not read the file:
  `seaslug_game.py` `genus_looks` takes its genus pairs into `seaslug.json`; its species pairs stay candidates, and the
  decided species pairs come from `tools/seaslugs.json` `lookalikes` (species `look`). It gathers iNaturalist's similar species for
  each species and genus of `seaslug.json`, in the Philippines and worldwide, with their observations (`--pull`,
  ~1 request/s through `tools/inat.py`), the references WoRMS cites, the comparing sentences of English Wikipedia and of
  GBIF's descriptions, and the hand-kept literature sets (Sea Slug Forum, Nudi Pixel, papers; each with its source and
  quote), into pairs and groups whose members are in the subject or confirmed in the Philippines (rules C6, C8), the
  others apart with why; the raw replies in `tools/seaslug_lookalikes_pull.json` (`--pull PARTS` asks one part again);
  `--check`. A species of the tree with no iNaturalist taxon (no name yet: the `x:` ids) is left out of its iNaturalist
  parts. `tests/seaslug-lookalikes.test.js`.
- **`seaslug_worms.py`** → `seaslug_worms.json`: the reference taxonomy from WoRMS, for Photos › Tree's Key | WoRMS
  views: `AphiaClassificationByAphiaID` for every species of `seaslugs.json` and every family of `seaslug_groups.json`
  (and `AphiaRecordsByName` for a genus no species' classification names), one request a second through `inat.py`,
  cached in `tools/.cache/seaslug_worms.json`; it writes `nodes` {AphiaID: {name, rank, parent}} from the class
  (Gastropoda) down and `genera` {name: AphiaID}, which `seaslug_game.py` puts into `seaslug.json` `ref` and each genus's
  `ref`. `--check` offline (the shape and the coverage of `seaslugs.json`; equal to what the cache gives when it is
  here), `--report` the game's grouping against WoRMS (rule C5: listed, never settled). `tests/seaslug-worms.test.js`.
- **`seaslug_lit.py`, `seaslug_lit_source.json`, `seaslug_lit.json`**: the literature watch (new names come from the
  literature; [scan](../reviews/2026-11-17-seaslug-literature-scan.md)), read by people, never by the app or a build: it
  compares `tools/seaslugs.json` with WoRMS today (our species' status, family, genus and their 2018+ sources; every
  species of our genera, and of the source's `extraGenera`, described since `since`, with its original description) and
  iNaturalist's Philippine counts (rule C8 through `tools/presence.py`), into `look` lists: `rename`, `placement`,
  `genus`, `add`, `watch`, `inList`, `revised`, `named` (the hand-kept links from an informal "sp. N" label or an old name
  to a published name, each with its paper), `unnamed` (the informal labels still without one). Network replies cached
  in `tools/.cache/seaslug_lit.json` (WoRMS 0.3 s, iNaturalist through `tools/inat.py`, rule C7); `--derive` rewrites
  `look` from the committed `raw` and the current species list, offline; `--check` (offline) fails when `look` is not
  what `raw` gives (`raw.list`: the species list of the pull), and only reports a later change to `tools/seaslugs.json`.
  It changes no game data: a proposed change goes to a pull request of its own, a discrepancy to `data/points.json` (rule C5).
  `tests/seaslug-lit.test.js`.

## The instance

- **`instance.py`, `instance.json`, `instances/`**: the instance (id, name, centre) and its layer files, laid on the
  sources at build (`fish_source`, `coral_compose`; [data.md › The instance](data.md#the-instance)); `--check`: the layer
  files in their layout.
