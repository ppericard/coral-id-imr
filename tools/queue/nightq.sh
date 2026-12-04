#!/usr/bin/env bash
# The merge queue, one PR at a time: wait for checks and both Codex reviews, then dry-run and train the reviewed
# head on current main (rule W26). Conflicts, red checks and findings are logged for the integrator.
# Usage: bash nightq.sh N [N...]   (log: $QUEUE_DIR/nightq.log)
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
log() { echo "$(TZ=Asia/Manila date +%H:%M) $*" | tee -a "$LOG"; }
# Codex's security review from a prstate line: "<state> <full sha>" (secreview.py), read from the first field that starts
# with "security@head: " (the line ends with the PR's own "Choices I made" text, which could imitate the field)
security_of() { echo "$1" | awk -F' [|] ' '{for (i = 1; i <= NF; i++) if (index($i, "security@head: ") == 1) {print substr($i, 16); exit}}'; }
# Codex reviews security by itself only when a PR opens or a draft is marked ready; "@codex security review" started a
# code review instead (#1466, 2026-11-22). So for a head with no security review: draft, then ready (CCR routes, REST
# only). Every failure is logged, naming the call (REE-299); a PR left a draft is logged too: train.py refuses drafts, so
# nothing merges unseen. The caller retries a failed ask (a few turns apart) and counts it done only on success. ASK_DRAFTED
# remembers a PR this function turned to draft but could not mark ready, so a retry goes straight to ready_for_review.
ASK_DRAFTED=""
ask_security() {
  if [ "$ASK_DRAFTED" != "$1" ]; then
    gh api -X POST $R/pulls/$1/ccr/convert_to_draft >/dev/null 2>&1 ||
      { log "#$1: convert_to_draft refused, Codex's security review not asked"; return 1; }
    ASK_DRAFTED=$1
  fi
  gh api -X POST $R/pulls/$1/ccr/ready_for_review >/dev/null 2>&1 ||
    gh api -X POST $R/pulls/$1/ccr/ready_for_review >/dev/null 2>&1 ||
    { log "#$1: left as a draft (ready_for_review refused twice): mark it ready by hand"; return 1; }
  ASK_DRAFTED=""
}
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
  # a draft is its author's work in progress: never marked ready by the queue (ask_security)
  if [ "$(gh api $R/pulls/$n --jq .draft)" != "false" ]; then log "#$n: draft (or unreadable), skipped"; continue; fi
  # wait for checks (max ~40 min) and Codex's receipt on the head (max ~30 min more)
  sleep 60
  bash "$Q/wait_ready.sh" "$n" >/dev/null 2>&1
  i=0
  sm=0
  asked=""
  tries=0
  tries_sha=""
  tries_turn=0
  ASK_DRAFTED=""
  while [ $i -lt 60 ]; do
    i=$((i + 1))
    line=$(bash "$Q/prstate.sh" "$n")
    pend=$(echo "$line" | sed -n 's/.* \([0-9]*\) pending.*/\1/p')
    codex=$(echo "$line" | sed -n 's/.*codex@head: \([^|]*\) |.*/\1/p')
    sec=$(security_of "$line")
    echo "$(TZ=Asia/Manila date +%H:%M) #$n wait $i pend=$pend codex=$codex security=$sec" >> "$QUEUE_DIR/nightq.debug"
    # the security review settled (completed, findings or failed); running, absent, stale and "?" are waited for
    case "${sec%% *}" in completed|findings|failed:*) secdone=1;; *) secdone=0;; esac
    # a later head (an agent's push, uptodate.sh's merge of main, a VERSION assign) gets no security review by itself:
    # once per head, once its checks are done, draft then ready (ask_security; REE-232). A head counts as asked only
    # when the call succeeded; a failed one is retried at least 2 turns (a minute) later, 3 attempts per head (REE-299)
    case "${sec%% *}" in stale|absent)
      if [ "$pend" = "0" ] && [ "$asked" != "${sec#* }" ]; then
        if [ "$tries_sha" != "${sec#* }" ]; then tries_sha=${sec#* }; tries=0; tries_turn=$((i - 2)); fi
        if [ $tries -lt 3 ] && [ $((i - tries_turn)) -ge 2 ]; then
          tries=$((tries + 1))
          tries_turn=$i
          if ask_security "$n"; then
            asked=$tries_sha
            log "#$n: draft then ready, so Codex reviews the security of ${asked:0:7}"
          elif [ $tries -ge 3 ]; then
            log "#$n: security review of ${tries_sha:0:7} not asked after 3 attempts"
          fi
        fi
      fi;;
    esac
    if [ "$pend" = "0" ] && [ "$codex" != "none" ] && [ "$codex" != "summary" ] && [ $secdone = 1 ]; then break; fi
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
  # Codex's security review completed for the exact full head (merge contract; REE-232): running, absent, done on
  # another commit, failed, with findings or unreadable is not ready, and no findings is no proof it finished
  sec=$(security_of "$line")
  secsha=${sec#* }
  case "$sec" in "completed "*) ;; *) log "#$n: SKIPPED (Codex security review not completed on the head: ${sec:-?})"; continue;; esac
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
  # the security review must be for this very head, full SHA (not a prefix)
  if [ "$cur" != "$secsha" ]; then log "#$n: SKIPPED (the security review read is not for head $cur)"; continue; fi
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
