#!/usr/bin/env bash
# Code.gs PRs one after another: for each, once no queue wave runs, assign its sheet version on the current main
# (assignver.sh), then run its own wave (nightq.sh). A PR whose assignment fails is logged and skipped.
# Each PR gets the `queued-version` label first and loses it once it has left the queue (lib.sh, REE-121).
# Usage: bash seqver.sh N [N...]
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
mark_queued "$QUEUE_LABEL_VERSION" "$@"
cd "$REPO_DIR" || exit 1
# a checkout that cannot refresh would assign a version and then skip the train: stop first, the PRs stay queued
if ! why=$(checkout_ready); then qnote "seqver $* not started: $why; the PRs stay queued: bash tools/queue/resume.sh once fixed"; exit 1; fi
for n in "$@"; do
  sleep 5
  while running nightq; do sleep 30; done
  st=$(gh api $R/pulls/$n --jq .state)
  # closed: off the queue; unreadable: skipped, its place kept for resume.sh
  [ "$st" != "open" ] && { echo "$(TZ=Asia/Manila date +%H:%M) #$n: ${st:-unreadable}, skipped (seqver)" >> "$LOG"; [ "$st" = closed ] && unqueue "$n"; continue; }
  out=$(bash "$Q/assignver.sh" "$n" 2>&1 | tail -1)
  echo "$(TZ=Asia/Manila date +%H:%M) #$n assignver: $out" >> "$LOG"
  case "$out" in *"assigned, pushed"*|*"nothing to assign"*) bash "$Q/nightq.sh" "$n" ;; *) echo "$(TZ=Asia/Manila date +%H:%M) #$n: SKIPPED (version step needs a hand)" >> "$LOG"; unqueue "$n" ;; esac
done
