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
# one version worker at a time: two seqver.sh (a live one and resume.sh's, or two afterver.sh) would assign the same next
# VERSION on the same main (Codex review of #1795). The lock (fd 8) is held until this script ends; a waiting seqver.sh
# still counts as running, so fifoq.sh waves wait behind it.
command -v flock >/dev/null || { qnote "seqver: flock not found (util-linux)"; exit 1; }
exec 8> "$QUEUE_DIR/seqver.lock"
flock -n 8 || { qnote "seqver $*: waiting for the version queue already running"; flock 8; }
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
