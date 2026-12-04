#!/usr/bin/env bash
# Start the merge queue again after its waiters died (a container change, the 2-hour background limit; REE-121). Every
# open PR that carries a queue label (lib.sh) and that no queue script on this machine waits for is queued again, in the
# order it was first queued (queued.py): the version PRs first, through seqver.sh (Code.gs PRs first, README "Order");
# each other PR through its own fifoq.sh, whose ticket is the time it was first queued (QUEUED_AT), so it goes back to
# its place among the waves still waiting. Every gate stays nightq.sh's. A PR that already has a live waiter is left to it.
# Start it from the main checkout, in the background with the longest limit; it ends when every wave it started has ended.
# Killed in turn, it loses nothing: run it again.
# Usage: bash resume.sh          start them
#        bash resume.sh --list   print the queue (queued.py) and start nothing
# fifoq.sh, sourced (it sources lib.sh): its tickets (TICKETS, start_of) for the admission barrier below; it runs nothing
. "$(dirname "${BASH_SOURCE[0]}")/fifoq.sh"
log() { echo "$(TZ=Asia/Manila date +%H:%M) $*" | tee -a "$LOG"; }
if [ $# -gt 1 ] || { [ $# = 1 ] && [ "$1" != --list ]; }; then echo "usage: bash resume.sh [--list]" >&2; exit 2; fi
cd "$REPO_DIR" || exit 1
if ! list=$(python3 -I "$Q/queued.py"); then log "resume: the queue could not be read (queued.py): nothing started"; exit 1; fi
if [ "${1:-}" = --list ]; then [ -n "$list" ] && echo "$list"; exit 0; fi
# a checkout that cannot refresh would skip every PR at its turn: say so before starting anything (2026-12-04, #1776)
if ! why=$(checkout_ready); then log "resume: nothing started: $why"; exit 1; fi
ver=()
norm=()
stamps=()
while read -r stamp kind n _ state; do
  [ "$state" = no-waiter ] || continue
  if [ "$kind" = version ]; then ver+=("$n"); else norm+=("$n"); stamps+=("$stamp"); fi
done <<< "$list"
if [ ${#ver[@]} -eq 0 ] && [ ${#norm[@]} -eq 0 ]; then
  log "resume: nothing to resume ($(printf '%s' "$list" | grep -c .) queued, each with a live waiter)"
  exit 0
fi
log "--- resume: version ${ver[*]:-none}; then ${norm[*]:-none}, in the order they were queued"
# seqver.sh first, and running before any fifoq.sh looks: a fifoq.sh waits while it runs (its_turn), so the version PRs go first
if [ ${#ver[@]} -gt 0 ]; then
  bash "$Q/seqver.sh" "${ver[@]}" &
  sleep 2
fi
if [ ${#norm[@]} -gt 0 ]; then
  # An admission barrier (Codex review of #1795): each fifoq.sh reads GitHub before it publishes its ticket, so a younger
  # one could publish first, find no older ticket and be admitted. resume.sh holds a ticket of its own, just older than
  # the oldest resumed PR, until every resumed fifoq.sh has published its ticket or ended: meanwhile no wave younger
  # than that PR is admitted, and then the resumed ones go in their order. A wave older than it is not held back.
  mkdir -p "$TICKETS" || exit 1
  barrier=$TICKETS/$(printf '%019d' $((stamps[0] - 1))).$$
  trap 'rm -f "$barrier" "$TICKETS/.new.$$"' EXIT
  { start_of $$ > "$TICKETS/.new.$$" && mv "$TICKETS/.new.$$" "$barrier"; } || { log "resume: cannot write $TICKETS: nothing started"; exit 1; }
fi
pids=()
for i in "${!norm[@]}"; do
  QUEUED_AT=${stamps[$i]} bash "$Q/fifoq.sh" "${norm[$i]}" &
  pids+=($!)
done
# alive PID: still running (a child that ended is never waited for here)
alive() { local s; s=$(ps -o stat= -p "$1" 2>/dev/null); [ -n "$s" ] && [ "${s#Z}" = "$s" ]; }
end=$((SECONDS + 300))
for i in "${!pids[@]}"; do
  until [ -e "$TICKETS/${stamps[$i]}.${pids[$i]}" ] || ! alive "${pids[$i]}" || [ $SECONDS -ge $end ]; do sleep 1; done
done
[ $SECONDS -ge $end ] && log "resume: some resumed tickets not published after 5 minutes; their order is no longer held"
[ -n "${barrier:-}" ] && rm -f "$barrier"
wait
log "resume: every wave it started has ended"
