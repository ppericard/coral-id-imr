# Agents hand back at PR open; the integrator resumes the same agent on a finding, a red check or a conflict

Date: 2026-12-04. PR: #1793. Rules or docs touched: AGENTS.md "Working mode", docs/INTEGRATOR.md "Habits",
tools/agent-brief.md "Push and review" and "Report", docs/ANSWERS.md.

## Context

AGENTS.md said that each subagent "builds, tests and runs the review loop" in its own PR, so an agent stayed on its PR
until CI and Codex were done. On 2026-11-26 17:40 Pierre agreed to P2a as a one-week trial (REE-229): the agent hands
back at PR open, and the integrator resumes the same agent on a Codex finding. The day-7 report (REE-229 comment of
2026-12-03 23:38 UTC) counted 130 same-agent resumes against 3 replacements, the same share of PRs with findings cleared in one round as
before (60%), two missed notices
(both found by the queue's skip), and no measurable effort saving; it offered four options.

## Decision

Pierre, 2026-12-04 15:33 Manila (chat): «ok» to the integrator's recommendation, option 2 (Q459):

- For agents that open a PR, the agent builds, tests, opens a ready PR, asks `@codex review` and hands back at once.
- The integrator resumes the same agent (`SendMessage`) on a finding, a red check or a conflict, and names a
  replacement from the issue, PR and head only if the agent cannot be resumed.
- Subagents still never merge, and every merge gate is unchanged.
- (a) The queue's skip and a red train are the notice, and the integrator sends each to the author at the same
  check-in. (b) Each resume and each replacement gets one line on the issue.

## Consequences

- AGENTS.md "Working mode" says it in one sentence; docs/INTEGRATOR.md "Habits" holds the whole option with (a) and (b);
  the agent brief tells the agent to hand back at once and lets its report give the checks and the Codex receipt as
  pending.
- The trial ends, and its contract becomes the standing one (integrator's reading). The merge contract (green checks on the head, every finding
  fixed or answered, every thread resolved) is untouched, and `tools/queue/` still enforces it.
- Not decided here: how the effort saving would be measured (the report found it unmeasurable); the resume lines of (b)
  are what a later review can count.
