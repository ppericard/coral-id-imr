# Check-in

Mode auto only ([INTEGRATOR "Work modes"](../docs/INTEGRATOR.md#work-modes-auto-and-pilote)): in mode pilote there
is no check-in and no sweep, and the integrator launches only what Pierre picks.

What every `send_later` wake of the integrator does, in order, every 90 minutes day and night: the check-in and the
sweep in the same turn (REE-244; Pierre, 2026-11-29 06:05: «Un seul réveil toutes les 90 minutes […] pour faire
tout en même temps»). The wake's prompt is the one line
"Check-in: run `python3 tools/brief.py --checkin` and follow it", never a list of items: the source of work is
Linear, so a list written into a prompt runs out while decided work remains. `--checkin` prints this text under the
live signals.

1. **Agents.** Count the running agents and their state. Resume or finish one that was cut off
   ([Merge mechanics](../docs/INTEGRATOR.md#the-merge-mechanics-what-bites): a crowded machine).
2. **Queue.** Read the queue log (`~/.cache/reefid-queue/nightq.log`, its last line above). Merge only through
   `tools/queue/nightq.sh` ([tools/queue](queue/README.md)); start several waves with `tools/queue/fifoq.sh`, which
   runs them one at a time through `nightq.sh`. When the brief names queued PRs with no live waiter (a container
   change, the 2-hour limit), start `bash tools/queue/resume.sh` in the background: it queues them again in their
   first order ([Restarts](queue/README.md#restarts-the-queues-place-is-on-github-ree-121)).
3. **Work comes from Linear, never from this prompt.** Every open issue is to be done unless it carries one of the
   five reasons of [INTEGRATOR "Linear"](../docs/INTEGRATOR.md#linear). List every open issue, whatever its column,
   and give an agent to each one that has no valid reason and is not already in progress, High first, toward about 3
   agents at work ([INTEGRATOR "Work modes"](../docs/INTEGRATOR.md#work-modes-auto-and-pilote), rule W22: waiting work
   holds no place, independent studies run outside the target, fewer than 3 at work with work ready means launch now,
   one at a time, never a burst) and as
   far as the machine slots allow (rule W24). Sensitive files go one PR at a time (rule W27); a held lane is no reason to idle:
   launch the other lanes in parallel. When a PR on a sensitive file merges, look at once for the issues that waited
   on that lane. A list of your own that is exhausted is not an empty queue. The brief's other signals are work too:
   branches with work and no PR (rule W6), docs past their size mark, outdated stack items. A judging or re-judging
   pass over more than 100 photos waits for Pierre's explicit OK ([rule P7](../docs/rules/photos.md#p7)).
4. **Sweep, at each wake,** in the same turn as steps 1-3. One Sonnet agent, launched with a description starting
   "Sweep" (the brief finds the last sweep by it), re-checks every open issue that carries a reason, against what merged, what closed and
   what Pierre answered since the last sweep. A label is a claim, not a reason: the sweep checks that the condition
   behind it still holds today: a blocked-by relation to an open issue or PR, a Scheduled date not passed, or a Waits
   on label whose stated condition is still unmet (Data: the gate measured again today; Pierre (action) and External:
   the named action or event not done). A free-text condition is turned into one of these, or the issue moves to
   Todo. It moves to Todo each issue whose reason no longer holds, with one line naming
   what unblocked it, and reports the newly ready issues. It launches nothing, merges nothing and settles no open question. The integrator then launches the ready
   issues.
5. **Gaps only.** Each issue is updated when its work changes, not here ([Habits](../docs/INTEGRATOR.md#habits),
   REE-389). The check-in looks only for gaps between Linear, the agents and the PRs (an agent or a PR whose issue's
   state or next action does not say so) and fixes each on its issue. STATUS is not rewritten here.
6. **Questions outside Linear.** A question for Pierre found anywhere else (the repo, a PR, a note, a scratchpad) goes
   to its issue with the Decision for Pierre label and its context; sorting comes later (REE-297 C4; Pierre,
   2026-11-29 06:10: «le minimum c'est que les choses soient écrites dans le linéaire»).
7. **Recovery incidents.** If recovery exposed a new failure, record the evidence on its current open owning issue.
   A routine compaction needs no entry.
8. **Rule 0.** Read the time line above. In quiet hours ask Pierre nothing; questions wait in Linear's Decisions for Pierre
   view. Work goes on.
9. **Re-arm.** End the turn with the next `send_later`, 90 minutes on, carrying the same one line.

In mode auto a Stop hook (`tools/stop_guard.py`) holds the turn open while the last agent launch or the last sweep is
older than one interval: do steps 3 and 4, or write one line "No launch possible: <reason>".
