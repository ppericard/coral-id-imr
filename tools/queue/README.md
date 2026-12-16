# tools/queue: the integrator's merge-queue scripts

Bash and Python helpers that carry PRs to a green merge train (rule W26) while the integrator does other work. They need
`gh`, `jq` and `python3`. Settings, all optional (`lib.sh`):

- `QUEUE_DIR`: log and state directory, outside the repo (default `~/.cache/reefid-queue`; the log is `nightq.log`).
- `QUEUE_REPO` (default `ppericard/coral-id-imr`), `REPO_DIR` (default: the main checkout this folder belongs to).
- `QUEUE_TRAILERS`: commit trailers for `assignver.sh`'s commit (default: none).

Update worktrees go to `.claude/worktrees/` (rule W22, git-ignored). When worktrees already hold a PR's branch,
`uptodate.sh` and `assignver.sh` use one, chosen the same way every time (`lib.sh` `branch_worktree`: the first in path
order with no local changes to tracked files). If every one has local changes they say so, list them and leave them
alone; if none holds the branch they make their own (`up<N>`, `av<N>`).

`prstate.sh`'s checks field reads `N runs, P pending, 0 failed`, or `N runs, P pending, failed: name, name` when some
check failed; `nightq.sh` skips a PR on the names after `failed: `.

`prstate.sh` reads review threads through `reviewthreads.py`. If the Claude Code route
`pulls/N/ccr/review_threads` returns HTTP 404, the helper queries GitHub's read-only
[`reviewThreads` field](https://docs.github.com/en/graphql/reference/objects#pullrequest) with `gh api graphql`.
Each page must name the same repository, PR and full head SHA. The helper counts every unresolved thread,
including outdated ones, and matches each root comment's full numeric ID to the REST comments used by
`headfind.py`. An incomplete list, a changed head or a failed read leaves both `open threads` and
`unanswered@head` at `?`, which blocks the train. This fallback only reads threads. The draft and ready
calls for a missing security review still require the CCR routes.

| Script | What it does |
|---|---|
| `nightq.sh N…` | One PR at a time: wait for every check, Codex's receipt and completed security review for the full head SHA. Dry-run and train that SHA on current main under W26. A draft, red PR, unresolved thread or finding, missing review, pending VERSION assign or refused train is skipped and logged. |
| `fifoq.sh N…` | **Waves in arrival order (REE-220).** Takes a ticket (`$QUEUE_DIR/fifoq.tickets`, named by arrival; a dead queue's ticket, or a wrapped pid, is dropped), waits until no train and no `nightq`, `seqver`, `chainq` or `afterver` runs and no earlier `fifoq.sh` is alive, then takes an exclusive lock (`$QUEUE_DIR/fifoq.lock`, `flock`, held while `nightq.sh` runs), so two waves never run together, and runs `nightq.sh N…` and returns its status. All gates, the security ask and the pinned trains stay `nightq.sh`'s. |
| `uptodate.sh N` | An explicit branch update for the integrator when needed. Merges `origin/main` into the PR's branch, settling only the decisions index, append-only files and generated data, `core.js` and `Code.gs` among them (rebuilt from the merged `core/*.js` by `sync_core.py --fix`, and all of `Code.gs` from the merged `tools/sync/src/*.gs` by `sync_gs.py --fix` when the branch kept it its parts joined, `lib.sh` `gs_generated`; rule W27, REE-380). Anything else aborts ("needs a hand"), a part both sides changed included, and, on a branch that edited `Code.gs` itself, a `Code.gs` conflict outside its core.js block (`resolve_gs.py --core-only`). Pushes and asks `@codex review`. |
| `assignver.sh N` | Code.gs PR: update it, then assign the sheet VERSION (rule D3). Takes only main's line 1 and `VERSION`, keeps the branch's own code; `core.js` and `Code.gs` are rebuilt from the merged parts (rule W27, REE-380), a sheet part's version lines settled (`resolve_gs.py`); `--assign` writes the next `VERSION` in `Code.gs` and in `tools/sync/src/head.gs`. A conflict in a part outside its version lines, or, on a branch that edited `Code.gs` itself, outside the version lines and the core.js block, is "needs a hand". Pushes and asks Codex (`codex.md`). |
| `seqver.sh N…` | Code.gs PRs one after another: `assignver.sh`, then `nightq.sh`, for each. |
| `resume.sh [--list]` | **After a restart (REE-121).** Queues again, in their first order, the PRs labelled queued with no live waiter: version PRs through `seqver.sh`, the others each through `fifoq.sh` at their first ticket time ([Restarts](#restarts-the-queues-place-is-on-github-ree-121)). |
| `queued.py` | The labelled open PRs, oldest first: ticket stamp, `version` or `normal`, PR, queued time, `waiter` or `no-waiter`. |
| `chainq.sh`, `afterver.sh`, `afterall.sh` | The same queues, started once the others have finished (`afterall.sh` waits for everything, the version queue first). |
| `prstate.sh N…`, `wait_ready.sh N…` | The PR state line (with `security@head: <state> <full SHA>`); wait for the checks, then print it. |
| `secreview.py SHA FILE` | The state of Codex's security review for that full head SHA, read from the Codex bot's summary markers only: `completed`, or not ready (`running`, `absent`, `stale`, `failed:<status>`, `findings`, `?`). |
| `pushwait.sh DIR BRANCH` | Push once no train runs. |
| `failjobs.sh REF` | The failing jobs of a commit or train branch, with their error lines. |
| `thr.py`, `resolve_block.py`, `resolve_append.py`, `resolve_gs.py`, `mainver.py`, `headfind.py` | Helpers: unresolved threads, conflict-block, append-only and `Code.gs` metadata resolution, main's version line, unanswered findings on the head. |
| `codex.md` | The `@codex review` comment with its footer. |

The queue passes the same full SHA to both `tools/train.py --dry-run --sha SHA N` and `tools/train.py --sha SHA N`.
It logs the train's one-line "Reuse audit" (and in shadow mode whether the train agreed) and gives the train
`TRAIN_EVIDENCE=$QUEUE_DIR/train-evidence.jsonl`, the per-obligation evidence of each pushed train (REE-121 (a),
`tools/train_reuse.py`).
Being behind main is fine if the pinned head composes cleanly. A conflict leaves the branch to the integrator. If a fix,
conflict resolution or VERSION assignment creates a new head, it needs its own checks and reviews.

For a head with absent or stale security review, `nightq.sh` uses the existing draft/ready fallback after checks,
once per head, a failed call logged and retried a minute later, 3 attempts per head (REE-299). A running, failed, unreadable or flagged review cannot pass, and an author's draft is never picked up.

`tools/train.py`'s GitHub reads (GET) that fail with a 5xx or a connection error are asked again, 5 times with a 5 s
delay that doubles (`TRAIN_RETRIES`, `TRAIN_RETRY_DELAY`), each retry logged; a 4xx answer, the merge PUT and a red job are
never retried (a red train stops, rule W23). Before this, one "HTTP 502" while waiting for CI stopped a green train
(#1765, 2026-12-04 08:35 Manila).

## Trusted tools

The queue runs with the integrator's credentials, so a PR's own `tools/*.py` never run in it. `uptodate.sh` and
`assignver.sh` run `check_versions.py`, `sync_core.py`, `sync_gs.py`, `sheet_version.py`, `decisions_index.py` and the generated-data
builders from `origin/main`'s reviewed copy over the PR's data (`trusted_root` in `lib.sh`: a throwaway shadow root, `python3 -E`),
the way the session hooks run main's `tools/brief.py`. A PR that changes one of these tools is checked by main's copy
until it merges.

So a trusted tool takes from the PR whatever a PR may change in its own area as data it checks, never as a list kept in
the tool: `sync_core.py` reads the core parts from the PR's `core/parts.txt` (REE-365), accepting only plain part names,
each once, each the plain file of that name in `core/` (no path, no link). A PR that adds, renames or removes a core part
changes that list in the same PR, and main's tool joins exactly those parts. The queue links `core/` as a whole, so the
list is the PR's without a change to `trusted_root`.

## Follow-ups (cut from the PR under rule W27; none is a one-line fix)

- **A security alert needs an explicit answer.** `headfind.py` counts a person's later issue comment as the answer
  (except `@codex review` requests); the full fix ties the answer to the alert (a reply to its thread or a quoted id).
- **`fish.json` conflicts.** `uptodate.sh` takes the PR's copy (`--ours`) and runs `build_fish.py --regroup`, which
  regroups the existing file and does not regenerate the species lists from the merged sources. Until it does a full
  rebuild (or aborts to "needs a hand" when both sides changed species), the integrator checks a `fish.json` conflict's
  result by hand.
- **A security alert survives a new head.** `headfind.py` reads alerts posted after the head's commit, so an
  unanswered alert drops out of view once a catch-up merge makes a newer head; the full fix carries every unanswered
  alert across heads. Meanwhile a CodeQL alert also fails its check, which the checks gate stops.
- **Wait for the Candidate photos workflow.** A judging merge starts `approved-photos.yml`, whose `photos-push` job
  pushes to `main`; a train started meanwhile aborts because main moved (nothing merges, the PR is skipped). The full
  fix waits for that workflow before the next train.
- **A data file the PR deletes under `tools/`.** `trusted_root` overlays the PR's tracked files on main's `tools/`, so
  a file the PR deleted stays as main's copy for the tools run through it; the full fix removes from the shadow tree
  every file the PR deleted.

## Order

Code.gs PRs first, one at a time: `bash tools/queue/seqver.sh N1 N2`. The rest after them:
`bash tools/queue/afterall.sh N3 N4`. Start each in the background (`run_in_background`).

**Start every `fifoq.sh` and `nightq.sh` wave with the longest background limit** (Claude Code `timeout` 7200000 ms; the
default 30 minutes is not enough). A wave waits behind every earlier wave, then for each PR's checks and for the train's
CI, so it can be killed mid-wait (REE-350, 2026-11-27 07:32: `fifoq.sh 1626` died at the default limit while
`train.py` waited for CI; nothing merged, and its `train/*` branch stayed on origin). The same holds for `seqver.sh`,
`chainq.sh`, `afterver.sh` and `afterall.sh`, which wait for other waves and then run `nightq.sh` or `seqver.sh`.

A cut wave's `train/*` branch is stale, not a blocker: the next `tools/train.py` names the earlier `train/*` branches on
origin, never waits for their CI, reuses nothing from them, never deletes one (the weekly clean does, after two days)
and takes a free branch name when an orphan holds its own. Relaunch the wave; it needs no cleanup first.

Several waves at once: start each as `bash tools/queue/fifoq.sh N…` instead, from the main checkout, one call per wave
as its PRs come. They run one wave at a time, the oldest call first, so no wave stops with "main moved" because another
trained first. A wave that waits for its turn holds back those behind it, and a PR in it that is not ready is waited
for by `nightq.sh` (up to about an hour) or skipped. Each wave trains its PRs one train per PR (never several in one
train, so a stack cannot fail at the merge after the first squash; land a stack as its top PR, rule W22).

## Restarts: the queue's place is on GitHub (REE-121)

A container change kills the scripts, their waits and `$QUEUE_DIR` with them, and a background command dies at Claude
Code's 2-hour limit. On 2026-12-04 at 13:00 Manila a container change lost every waiter and its ticket, and 12 green PRs
sat unmerged for 3 hours. So a PR's place in the queue is a label on the PR, not a process:

- **Marked when queued.** `fifoq.sh`, `chainq.sh`, `afterall.sh` and `nightq.sh` itself (a wave started directly) put
  `queued` on each PR they take; `seqver.sh` and `afterver.sh` put `queued-version` (the sheet VERSION step first). A
  PR already marked keeps its label, so its place is the first time it was queued, and a version PR is never marked
  `queued` as well. A mark that fails is logged and the wave goes on.
- **Taken off when the PR leaves the queue.** `nightq.sh` takes both labels off once a PR is trained, skipped at a gate
  or closed, as the next PR starts or the wave ends; `seqver.sh` when the version step needs a hand or the PR is closed.
  A skipped PR is queued again by the integrator once fixed, as before. A wave killed mid-PR never gets there, so that
  PR and the ones after it keep their labels. A PR whose state cannot be read is skipped and keeps its place. To take a
  PR out of the queue on purpose (a wave stopped by hand), take its label off too.
- **Seen.** `tools/brief.py` (the short brief, on its time line, and `--checkin`) names the PRs that carry a label and
  that no queue script on this machine names: `QUEUE: N queued PRs with no live waiter (…)`.
- **Resumed with one command:** `bash tools/queue/resume.sh`, from the main checkout, in the background with the longest
  limit. It reads the queue (`queued.py`), starts the version PRs through `seqver.sh`, then each other PR through its own
  `fifoq.sh` whose ticket is the time it was first queued (`QUEUED_AT`), so it goes back to its place among the waves
  still waiting; a PR with a live waiter is left to it. Until every resumed `fifoq.sh` has published its ticket,
  `resume.sh` holds a ticket of its own just older than the oldest resumed PR, so no younger wave, resumed or live, is
  admitted first. `seqver.sh` holds `$QUEUE_DIR/seqver.lock` while it runs, so a resumed version queue waits for one
  already running and two never assign the same VERSION. Every gate stays `nightq.sh`'s. Killed in turn, `resume.sh`
  loses nothing: run it again. `bash tools/queue/resume.sh --list` prints the queue and starts nothing.
- **A checkout that cannot refresh stops before any PR.** `nightq.sh`, `fifoq.sh`, `seqver.sh` and `resume.sh` first
  check that the main checkout follows `origin/main` and has no commit `origin/main` lacks (`lib.sh` `checkout_ready`,
  read-only), and say how to fix it; the PRs keep their place. A `git pull` that fails at a PR's turn stops the wave
  there, with the same effect. Before this, a fresh container's checkout on the session's own branch with no upstream
  skipped #1776 (2026-12-04 15:35 Manila).

The trust model stays the one above: labels need triage access, so no outsider can queue a PR, and `queued.py` counts
only a label put on by the account the queue runs as (`gh api user`); one put on by anyone else is named and ignored.
The order is the label event's time, ties within a second broken by event order (event ids grow over time: observed,
not documented by GitHub). `queued.py` reads every page of the labelled PRs and of each one's events; anything unread
starts nothing. The check-in (`tools/checkin.md`) runs `resume.sh` whenever the brief names a queued PR with no waiter.
