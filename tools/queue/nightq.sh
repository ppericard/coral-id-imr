#!/usr/bin/env bash
# The merge queue, one PR at a time: wait for checks and Codex's review, then dry-run and train the reviewed
# head on current main (rule W26). Conflicts, red checks and findings are logged for the integrator.
# Usage: bash nightq.sh N [N...]   (log: $QUEUE_DIR/nightq.log)
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
log() { echo "$(TZ=Asia/Manila date +%H:%M) $*" | tee -a "$LOG"; }
cd "$REPO_DIR" || exit 1
# a wave started directly is durable too: its PRs are marked before anything can stop it (REE-121; a version PR keeps
# its own label, lib.sh mark_queued)
mark_queued "$QUEUE_LABEL" "$@"
# a checkout that cannot refresh would skip every PR one by one: stop before the first, the PRs keep their place (REE-121)
if ! why=$(checkout_ready); then log "queue not started: $why; the PRs stay queued: bash tools/queue/resume.sh once fixed"; exit 1; fi
left=""
for n in "$@"; do
  # the PR before has left the queue (trained, skipped or closed): its label goes. A wave killed mid-PR never gets here,
  # so that PR and the ones after it stay queued for resume.sh (REE-121)
  [ -n "$left" ] && unqueue "$left"
  left=$n
  # wait for any running train (never the waiter's own line: match the python process)
  while train_running; do sleep 30; done
  state=$(gh api $R/pulls/$n --jq .state)
  # an unreadable state skips the PR but keeps its place for resume.sh (REE-121)
  if [ "$state" != "open" ]; then log "#$n: ${state:-unreadable}, skipped"; [ -n "$state" ] || left=""; continue; fi
  # a draft is its author's work in progress: never marked ready by the queue
  if [ "$(gh api $R/pulls/$n --jq .draft)" != "false" ]; then log "#$n: draft (or unreadable), skipped"; continue; fi
  # wait for checks (max ~40 min) and Codex's receipt on the head (max ~30 min more)
  sleep 60
  bash "$Q/wait_ready.sh" "$n" >/dev/null 2>&1
  i=0
  sm=0
  while [ $i -lt 60 ]; do
    i=$((i + 1))
    line=$(bash "$Q/prstate.sh" "$n")
    pend=$(echo "$line" | sed -n 's/.* \([0-9]*\) pending.*/\1/p')
    codex=$(echo "$line" | sed -n 's/.*codex@head: \([^|]*\) |.*/\1/p')
    echo "$(TZ=Asia/Manila date +%H:%M) #$n wait $i pend=$pend codex=$codex" >> "$QUEUE_DIR/nightq.debug"
    if [ "$pend" = "0" ] && [ "$codex" != "none" ] && [ "$codex" != "summary" ]; then break; fi
    # a findings receipt ("summary") on the head is Codex's answer: give it 3 minutes, then go on
    if [ "$pend" = "0" ] && [ "$codex" = "summary" ]; then
      sm=$((sm + 1))
      [ $sm -ge 6 ] && break
    fi
    sleep 30
  done
  line=$(bash "$Q/prstate.sh" "$n")
  log "$line"
  # the names after "failed: " (prstate.sh prints "0 failed" when none did)
  failed=$(echo "$line" | sed -n 's/.*pending, failed: \([^|]*[^| ]\) *|.*/\1/p')
  if [ -n "$failed" ]; then log "#$n: SKIPPED (red on head: $failed)"; continue; fi
  # the receipt field only, never the whole line (a PR's own text could carry the phrase)
  codex=$(echo "$line" | sed -n 's/.*codex@head: \([^|]*\) |.*/\1/p')
  case "$codex" in "Didn't find any major issues"*) ;; *) log "#$n: SKIPPED (Codex not clean on head)"; continue;; esac
  case "$line" in *"open threads: 0 |"*) ;; *) log "#$n: SKIPPED (open threads)"; continue;; esac
  # a finding on the head can exist before its thread does, and a security bot's comment is no thread: both count
  # like a Codex finding (merge contract); "?" (unreadable) skips too
  case "$line" in *"unanswered@head: 0 |"*) ;; *) log "#$n: SKIPPED (findings or security comments on the head, not answered)"; continue;; esac
  # Refresh the integrator checkout. The train checks pending VERSION entries on the pinned head.
  # a refresh that fails would fail for every PR after it too: the wave stops and they all keep their place (REE-121)
  if ! git pull -q --ff-only; then
    log "#$n: SKIPPED (could not refresh the integrator checkout): wave stopped, #$n and the PRs after it stay queued: $(checkout_ready || true)"
    exit 1
  fi
  # The same full head must pass the gates and both train invocations.
  cur=$(gh api $R/pulls/$n --jq .head.sha)
  case "$cur" in "$(echo "$line" | awk '{print $3}')"*) ;; *) log "#$n: SKIPPED (head moved since the gates were read)"; continue;; esac
  if ! out=$(TRAIN_REPO="$QUEUE_REPO_NAME" python3 tools/train.py --dry-run --sha "$cur" "$n" 2>&1); then
    log "#$n: SKIPPED (train dry run refused): $out"
    continue
  fi
  # TRAIN_EVIDENCE: each pushed train's per-obligation reuse evidence, one JSON line (tools/train_reuse.py, REE-121 (a))
  if out=$(TRAIN_EVIDENCE="$QUEUE_DIR/train-evidence.jsonl" TRAIN_REPO="$QUEUE_REPO_NAME" python3 tools/train.py --sha "$cur" "$n" 2>&1); then
    log "#$n train: $(echo "$out" | tail -4 | tr '\n' ' ')"
  else
    log "#$n train stopped: $out"
  fi
  # the train's one-line reuse audit, and in shadow mode whether the train agreed, whatever the outcome
  echo "$out" | grep -E '^Reuse (audit|shadow)' | while IFS= read -r l; do log "#$n $l"; done
done
[ -n "$left" ] && unqueue "$left"
log "queue done"
