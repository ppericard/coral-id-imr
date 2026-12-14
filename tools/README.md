# Tools

Scripts that build, check and analyse the data, the site and the work around them. Run them from the repository root
(`python3 tools/<name>.py`, `node tools/<name>.js`). The header of each file says its usage, what it reads and what it
writes. [docs/spec/tools.md](../docs/spec/tools.md) holds the long descriptions (inputs, outputs, options, tests),
[docs/DATA.md](../docs/DATA.md) says which tool writes which data file.

Conventions that hold across them:

- A tool that writes `data.json` goes through `datajson.py` (rule W16). No tool writes `curation.json` (rule A1): only the
  admin's Publish does.
- A tool that asks iNaturalist or WoRMS goes through `inat.py` (rule C7: paced, a User-Agent, paced retries).
- A heavy tool takes a machine slot (rule W24): `node tests/slot.js -- <command>` for one that does not do it itself.
- `--check` means "change nothing, exit 1 if the repository disagrees". Those marked **CI** run on every PR.
- A tool that ran once to change content and can run again without harm is idempotent; its header says what it changed.
  Those named `apply_*` are of that kind.
- Many tools cache network replies in `tools/.cache/` (not in git), so a second run can be offline.

## Checks and the build

| Tool | What it does |
|---|---|
| `check_json.py` | Every JSON file git tracks parses. **CI**, and before each deploy |
| `check_versions.py` | Cache-busting consistency (`?v=`, the service worker's lists) and the sheet script's version rules; `--dir` checks a built copy. **CI** |
| `datajson.py` | The one writer of `data.json` and `data/cand.json` (one genus per line); `--check` is the layout check. **CI** |
| `tree_section.py` | The builds' generic `tree` section: each subject's Key and WoRMS classifications, written to `data/<subject>-tree.json` for the admin's Tree tab; `--check` fails on a section out of date with its sources (`tests/treesection.test.js`). The builds that write a source run it |
| `sync_core.py` | Copies `core.js` into `sync/Code.gs`; `--check` fails when the copy is stale, `--fix` rewrites it. **CI** |
| `sync_gs.py` | Builds `sync/Code.gs` from its parts, `sync/src/*.gs` (in the order of `sync/src/parts.txt`), then the core block; `--check` fails when it is not their join byte for byte, `--fix` writes it, `--cut` carries an edit of `Code.gs` back into its part, `--where N` names the part of line N. **CI** |
| `core_cli.js`, `corecall.py` | The one door from the Python tools to the shared JS rules: a tool calls a named function of `core.js` or `autosort.js` from core_cli's allow-list, one Node start per batch; `tests/onehome.test.js` names each rule's one home |
| `units.js` | Builds the unit registry `data/units.json` from the content files and the file before it, through `core.js` `idUp`; never drops an entry; `--check` fails on a unit with no entry (`tests/units.test.js`) |
| `sheet_version.py` | The sheet script's version rules; `--assign` gives the next version at merge (the integrator); `--digest` writes the manifest's digest into `Code.gs` (a PR that changes `tools/sync/appsscript.json`) |
| `stack.json`, `stack_check.py` | The pins of the whole stack (runtimes, tools, APIs); `--check` offline is **CI**, `--latest` lists what is behind |
| `requirements.txt` | The Python packages CI installs, pinned by hash |
| `rename_app.py` | Applies the app's names and the organisation's bare words (from `core.js` `ORG`) to the static files; `--check` is **CI** |
| `photos.py` | The four photo sizes and where a photo lives; fills missing sizes; `--check` is **CI** |
| `build_site.py` | The deploy's build of its staged copy: `curplay.py`, `stamp_versions.py`, `minify.js`, the checks |
| `curplay.py` | Writes `curation-play.json`, the players' copy of the curation |
| `stamp_versions.py` | Stamps version numbers and the build number at deploy (a PR never edits them, rule W15) |
| `minify.js` | Minifies the scripts of a staged copy, with source maps |
| `unminify.js` | Maps an error report's file, line and column back to the source |
| `og/` | `make_og.js` renders `og.html` into `og.jpg`, the link preview image |

## Working with the repository

| Tool | What it does |
|---|---|
| `brief.py` | The session brief: Manila time and the Rule 0 window, open PRs, questions for Pierre, the links to Linear (where open work is tracked), and whether the local `origin/main` is the remote's main (one bounded `git ls-remote`, nothing fetched). The session hooks run it (`--short`, `--time`); every `send_later` check-in runs `--checkin`, which prints the live signals and then `checkin.md`, the check-in's fixed text |
| `agent-brief.md` | What every launched agent is told, in any tool: the lines a launch prompt used to repeat, the report, the Linear conventions. A launch prompt says to read it and names the task |
| `train.py` | The merge train (rule W26): builds `main` plus the ready PRs, waits for the checks, merges them, moves `release` |
| `train_reuse.py` | For `train.py`: which jobs a one-PR train need not run again, proven from the PR's own CI on the same tree (REE-121 (a)) |
| `smoke_scope.py` | Whether a Smokes run needs the browser matrix: none on a docs-only train, all on any other (rule W12) |
| `codeql_scope.py` | Whether a CodeQL run analyses its commit: not a docs- or data-only change on its explicit list, every other one (REE-121 (c)) |
| `guard_bash.py` | The Bash guard (a PreToolUse hook): refuses at once, with the way out, a shell command carrying code or editing in place |
| `agent_guard.py` | The same on Agent: refuses a launch without `model` and `effort`; logs each |
| `issue_guard.py` | The same on Linear's `save_issue`: refuses a new issue whose description has no `Searched:` line |
| `stop_guard.py` | A Stop hook: in mode auto, holds the integrator's turn while the last agent launch or sweep is older than one check-in interval |
| `mode.py` | `mode.py auto\|pilote ["his words"]` switches the work mode at once: writes the git-ignored `.claude/work-mode` that the brief and the stop guard read, no PR |
| `instr_log.py` | Session hooks log which instruction files reached which agent, and why |
| `night.py` | The night report: what the agents did from 17:30 to 04:00 Manila (PRs merged with their agent time, trains, PRs left open; the night's launches are in Linear) |
| `effort.py` | Measures the agent time of merged PRs, so an estimate cites comparable ones; `--check FILE.md` checks a study |
| `asked.py` | Searches the answers ledger, the rules and the decision records before any question to Pierre |
| `answers_check.py` | Every ledger answer names its doc; nothing answered is cited as waiting (the docs test) |
| `decisions_index.py` | Writes the decisions index from the records (`--fix`, `--check`) |
| `slot.py` | The machine-slot guard for heavy Python tools (`tests/slot.js` is the lock) |
| `health.py`, `infra.json` | The hourly Health workflow: the live site, the sheet script, the infrastructure numbers against their free-tier limits |

## The sheet script

| Tool | What it does |
|---|---|
| `sync/Code.gs` | The Google Apps Script behind the sheet, one deployed file, generated from its parts by `sync_gs.py`: never edit it, nor `VERSION`, its first line or `HISTORY.md` in a PR (rule D3) |
| `sync/src/*.gs`, `sync/src/parts.txt` | The sheet script's own code in parts, each a lane (rule W27), and their order: write here, then `python3 tools/sync_gs.py --fix` |
| `sync/HISTORY.md`, `sync/changes/` | The script's version history, and the entry a PR adds for its change ([README](sync/changes/README.md)) |
| `sync/appsscript.json` | The script's manifest and its scopes |
| `analyses.js` | The admin's Analyses report on the answer log, stored in the sheet; run by the Analyses workflow |
| `timings.js` | Sums up the sheet's `Timings` tab: median, slowest, trend, quotas |
| `syncperf.js` | Bytes and round trips per answer of the progress sync, on slow lines |

## Coral content

| Tool | What it does |
|---|---|
| `build_extra.py` | The extra Dauin genera and the bonus genera (`data.json` `x`) |
| `apply_bonus.py` | Marks bonus-genus photos that are not Research Grade, moves multi-coral photos to `more` |
| `commonness.py` | How common each game genus is near Dauin (`cm`) |
| `genera.py` | Shared helper: the game genera and the Coral ID Key-only ones, from `core.js` |
| `coral_presence.py`, `presence.py`, `presence_checklists.json` | The presence rule (C8) defined once, and its result per coral photo species (`data/presence.json`) |
| `taxonomy.py`, `taxonomy.json` | The build-time reference of names (WoRMS, iNaturalist); writes `data/names.json`; reports, never renames |
| `game_forms.js` | Lists game photos with no growth form; `--apply` writes a judging pass's guesses into `forms.json` |
| `apply_plain_sheets.py`, `plain_sources.json` | The plain sentence of each genus |
| `apply_plain_terms.py` | The glossary's plain first sentences |
| `apply_name_roots.py` | The sourced roots of genus names |
| `apply_id_tips.py`, `id_tips.txt` | Writes the short ID tips into the IMR coral layer (the Coral Finder's into `data.json`) |
| `apply_coral_apart.py`, `coral_apart.json` | The declared coral pairs' tell-apart lines with their sources (the slate's, and those with a bonus or Key-only genus), into `data.json` `ap` / `apsrc`; `--check` for a test |
| `apply_imr_corrections.py`, `apply_review_slides.py`, `apply_favites.py`, `apply_some_species.py` | One-time content passes on the lecture notes and the traits of some genera |
| `apply_imr_forms.py` | The IMR growth-form definitions into `forms.json` |
| `apply_imr_sources.py`, `instances/imr/imr_sources.json` | Credits the IMR lecture photos traced to their original source |
| `apply_book_rewrite.py`, `book_rewrite.json` | Rewords the texts that followed a book too closely; `--check` for a test |
| `apply_no_book.py` | Takes the book's crops out of `data.json` and `data/cand.json` |
| `apply_skeletons.py` | Marks skeleton photos from `judging/skeletons.json` (rule P6) |
| `apply_covers.py`, `covers.txt`, `apply_cmp.py` (its list `instances/imr/lecture_cmp.tsv`; `--check`), `apply_multi.py`, `recrop.txt`, `multi.txt`, `apply_look_sources.py`, `apply_sources.py` | One-time passes that record how covers, comparison images, multi-coral photos and sources were set |
| `apply_loc_fix.py` | Hand corrections of a photo's `loc` |
| `apply_no_share_alike.py` | Takes share-alike coral candidates out of `data/cand.json` |
| `views.txt`, `summaries.txt`, `instances/imr/course_views.txt`, `instances/imr/lecture_more.tsv` | Inputs of the passes above and of the archived first build (the lecture photos' lists are the IMR layer's) |

## Photos

| Tool | What it does |
|---|---|
| `fetch_local.py` | Coral candidate photos from iNaturalist, near Dauin first; `--plan` shows offline what it would fetch |
| `fetch_approved.py` | Downloads the candidates Pierre added, in four sizes, for R2; run by the Candidate photos workflow |
| `cand_gaps.py` | Game genera short of candidates (spec/photos.md "No more candidates") |
| `photo_measure.py` | Measured photo values into `data/measured.json` |
| `r2_sync.sh` | Copies photos to the Cloudflare R2 bucket; never deletes. Run by workflows |
| `r2_move.py` | Lists what leaves `img/` for R2 and verifies the bucket |
| `photo_recheck.py` | Read only: asks iNaturalist again for every game photo's observation and reports the photos that no longer pass their fetcher's rule (deleted, casual, other taxon, ID lost); weekly in `photo-recheck.yml` |
| `r2_list.sh`, `r2_unused.py` | Read only: the bucket's listing, and the objects nothing in the repository uses (`r2-unused.yml`). Delete nothing |
| `photo_quality.py`, `quality_eye.json` | Automatic quality rating into `quality.json` |
| `photo_metrics.py` | Objective metrics into `data/metrics.json` |
| `find_dups.py` | Near-duplicate photos into `data/dups.json` |
| `tag_origin.py` | Tags each iNaturalist photo `dauin`, `ph` or `world` |
| `excluded.py`, `data/excluded.json`, `apply_excluded_archive.py` | Excluded photos and their archive, so Restore works |
| `apply_ratios.py` | Writes each photo's shape (`ar`) into `data.json` |
| `licences.py` | Re-reads licences and credits from iNaturalist and updates the stored ones |
| `rights.py` | The rights class and tie-break of a photo (the copy of `core.js`) |
| `judging_manifest.py`, `judging_import.py`, `judging_cand.py`, `judging_fish.py` | The outside judging agent's package: build the manifest and contact sheets, check and import its results ([judging/BRIEF.md](../judging/BRIEF.md)) |
| `inat.py` | The one HTTP client for iNaturalist and WoRMS |

## Fish

| Tool | What it does |
|---|---|
| `build_fish.py`, `fish_source.json`, `fish_sheets.json`, `fish_facts.json`, `fish_genus_names.json`, `fish_wink_photos.json` | Builds `fish.json` from the sources and the instance's layer |
| `fish_common.py`, `fish_common.json`, `fish_common_src.json` | The curated common names |
| `fish_commonness.py`, `fish_commonness.json`, `fish_commonness_inat.json` | The commonness index that orders species |
| `fish_names.py` | The kind words of common names, written into `fish.json` |
| `fish_facts.py` | Size and depth facts for species sheets, with their sources |
| `fish_genus_roots.json`, `fish_genus_marks.json` | Name roots and ID marks of fish genera, read by `build_fish.py` |
| `fish_phases.json` | The colour phases a cited source documents per fish species in play (juvenile, sub-adult, initial/terminal, female/male), with quotes; no tool reads it yet |
| `fish_lookalikes.json` | Species look-alike pairs and regional species, quoted from their sources; `build_fish.py` `lookalikes` writes `fish.json` `lookalikes` and `region` |
| `fetch_fish.py`, `fish_refill.json` | Fish candidate photos into `data/fish-cand.json`; `--refill` for short species |
| `fetch_fishbase.py`, `fishbase_src.json` | Fish candidates from FishBase |
| `fish_refs.py`, `fish_refs.json` | Reference photos of the fish units |
| `fish_judge.py`, `fish_judge.json` | The fish photo rubric's code and judgements |
| `fish_inforce.py` | The fish circles in force (the content editor's moves laid over `fish.json`) |
| `fish_game.py`, `fish_short.py` | Write `fish-game.json` and its short form |
| `fish_photos.py` | Writes the sheet-only photos into `fish-photos.json` |
| `fish_draw_sim.js` | Measures the easy share of the fish draw in the real app |

## Sea slugs

| Tool | What it does |
|---|---|
| `build_seaslugs.py`, `seaslug_source.json`, `seaslugs.json` | The species list, circles and photo targets |
| `seaslug_game.py` | Builds `seaslug.json`, `seaslug-game.json` from the list and the judged candidates |
| `fetch_seaslugs.py`, `seaslug_informal.json` | Candidate photos into `data/seaslug-cand.json`; species with no published name |
| `seaslug_names.py`, `seaslug_names_src.json`, `seaslug_names.json` | English common names with their sources |
| `seaslug_cues.py`, `seaslug_cues.json`, `seaslug_species_marks.json` | Sourced ID marks per family, genus and species, and the genus pairs' tell-apart lines |
| `seaslug_lookalikes.py`, `seaslug_lookalikes_source.json`, `seaslug_lookalikes_pull.json`, `seaslug_lookalikes_cand.json` | Look-alike candidates from iNaturalist and the literature |
| `seaslug_worms.py`, `seaslug_worms.json`, `seaslug_groups.json` | The reference taxonomy from WoRMS and the hand-kept taxonomic groups |
| `seaslug_lit.py`, `seaslug_lit_source.json`, `seaslug_lit.json` | The literature watch: new names and revisions, read by people only |

## The instance

| Tool | What it does |
|---|---|
| `instance.py`, `instance.json`, `instances/` | The organisation the content is built for, and its content layer |

## Learning checks and analyses

All offline, read files, send nothing to the sheet (rule D1). See [docs/LEARNING.md](../docs/LEARNING.md) "Validating a
learning change" (rule L11).

| Tool | What it does |
|---|---|
| `learnsim.js` | Simulates players in the real app (`--subject coral`, `fish` or `seaslug`); the base of every learning check. `memstorage.js` is its in-memory storage; `--dump DIR` saves the page's state at chosen questions |
| `answercost.js`, `answercost-budget.json` | The work of one answer, counted (calls of each named function, storage read and written) on a simulated player's saved state, for every subject (fish, corals, sea slugs) at 50, 500 and 3,000 answers, against a budget. Not in the agents' fast tier: CI's `answer cost` job runs every count, and an agent working on speed runs it by hand ([docs/spec/tools.md](../docs/spec/tools.md#per-answer-cost)); `tests/answercost.test.js` holds the pure parts |
| `learnprof.js` | The simulated players' profiles (the sea slugs play each profile's fish part) |
| `ratedworld.js` | The rated synthetic world the app's engine also runs on |
| `checkbudget.js` | The checks' 40-minute budget (plan, refuse over it, stop and mark a cut run; `--budget`, `--per-job`) and level 3's gate (`--pierre-go`, GitHub runner only), shared by `learnsim.js` in both worlds (rule L11) |
| `learncmp.js` | Compares two `learnsim.js` runs: the guardrails and the declared primary measure. The Learning check workflow (`.github/workflows/learncheck.yml`: one 40-minute deadline for the whole check, the level-3 go checked first) runs it; it says so when a file was cut by the budget, and reads no primary from an arm cut before any run finished |
| `abilityeval.js`, `fieldeval.js`, `barjudge.js` | Score a rule against simulated runs or the answer log |
| `reachsim.js` | Within reach (`model.js` `reachOf`, REE-373): two `learnsim.js` runs compared (`--sim`: right % by 50 answers against the aim, answers on units out of reach, how long one waits), and the real log replayed one answer at a time (`--log`, rule L12, REE-378): each player's first-launch history as `starts`, answers in time order, `model.js`'s own `reachOf` read for every draw question, Again and duel; reads exported files only (`--lo` from `learnsim.js --out`'s `reachLo`, `--stats`, `--starts`: the RAs and Progress data tabs), prints P1, P2… |
| `realcheck.js`, `memreplay.js` | Check the model's estimates against the real answer log (rule L12) |
| `sheetdata/extract.js` | The answer log for every study ([README](sheetdata/README.md), REE-482): the fixed fetch plan through the Sheets connector, one canonical extract linked by player (P1, P2..., devices joined, every row from the first, never P, Q or X), the counts of rows read and dropped (`--check`), the name map kept apart |
| `sheetdata/statskept.js`, `sheetdata/keptarchive.js` | The pooled-statistics replies the sheet keeps for the offer replay (REE-516, REE-525; [README](sheetdata/README.md#the-kept-pooled-statistics-replies-their-archive)): the fetch plan and the reader, then a snapshot every 3 days or less in Drive Reef_ID, merged with each reply once by its stamp, a possible gap or a row that does not rebuild named by the exit code |
| `rtprep.js`, `rtdecomp.py` | Response time: prepare the log, decompose the time |
| `perf.js` | Speed from a player's side: cold and warm start, throttled phone and network |
| `studies/<issue>/` | A study's scripts go in a folder named for its Linear issue, with a README that names its inputs and whether they are private; its results go to the PR or the study document |
| `studies/q351/` | The scripts of one batch-model study |
| `studies/q316/` | Q316's offline fit (with Q136): the componential difficulty model by Laplace marginal likelihood, its acceptance test on simulated answers, the Q136 centring check (2C) and the step-2 candidates replayed against today's engine (2B, `replay2b.js`) on the real log; the Gibbs sampler for the small-cluster SDs (`gibbs.py`) and the refit's extract tools (`refit/`); read-only, one 40-minute clock per run ([README](studies/q316/README.md)) |
| `studies/ree112/`, `studies/ree191/` | The placement shrinkage check's and the pace-for-fast-learners study's scripts, recovered from the integrator's workspace at the 2026-11-22 pause: reference code, not reviewed tools; inputs private ([REE-112](studies/ree112/README.md), [REE-191](studies/ree191/README.md)) |
| `queue/recovered/` | The integrator's grouped-train queue scripts of 2026-11-21/22, kept as reference, never run by CI ([README](queue/recovered/README.md), REE-220) |

## Archive

[archive/](archive/README.md) holds the first build's scripts. They read files that no longer exist and cannot be re-run.
