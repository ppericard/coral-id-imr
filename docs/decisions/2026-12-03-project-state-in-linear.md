# The project's state lives in Linear; STATUS keeps only what Linear cannot hold

Date: 2026-12-03. PR: #1747. Rules or docs touched: AGENTS.md "Start here" and Rule 0, docs/INTEGRATOR.md, rule W10
(docs/rules/ship.md), tools/checkin.md, docs/HANDOVER.md, docs/STATUS.md, `tools/night.py`, `tools/answers_check.py`,
`tools/brief.py`, CONTRIBUTING.md, docs/ANSWERS.md.

## Context

`docs/STATUS.md` repeated Linear's views in its sections Now, Next, Questions for Pierre and Pierre's hands, and the
check-in rewrote it at each sweep, about every 90 minutes. On 2026-12-03 at 08:38 the integrator read its own lists
instead of the Decisions for Pierre view, which held 16 open issues where it reported one. Earlier cases of the same
kind are REE-258, REE-277, REE-314 and REE-220. Pierre asked (08:40): «je me demande si tous les fichiers qu'on écrit à
la main pour suivre l'état du projet ne viennent juste pas empêcher une gestion de projet normale basée sur
Linear???». The integrator wrote a proposal on REE-389. Astra gave an outside view on it at 08:57.

## Decision

Pierre, 2026-12-03 09:06 Manila: «ok», to «on adopte REE-389 avec les ajustements d'Astra ?».

- STATUS keeps the work mode, the link to Project Home and the session's resume notes. The integrator works from the
  Linear views: Now, Next, Decisions for Pierre, and Waiting and blockers.
- Each issue is updated when its work changes. A question goes to its issue with the Decision for Pierre label. When
  Pierre answers, the answer is recorded there and the label removed.
- The check-in only looks for gaps between Linear, the agents and the PRs.
- The handover issue holds the order to resume in: what first, why, and what unblocks the next.
- Both daily summaries stay, in French, built from the issues, the PRs and the agents' actual activity.
- Nothing meant to last lives only in a session scratchpad. A local draft is fine while writing; once it serves a
  decision or a handover, its issue links to it.
- The last question number and the dates of the last reports and events check and of the last summary stay in STATUS.
  This was the integrator's call, said in the question.

## Consequences

- STATUS drops Now, Next, Questions for Pierre, Pierre's hands, Parked after hours and Last stop. `tests/docs.test.js`
  checks the lines it keeps and that the retired sections stay out, in place of the numbered "Next" check of
  2026-11-26 (REE-316).
- `tools/checkin.md` step 5 no longer refreshes STATUS. `tools/night.py` no longer reads a "Night queue": it points to
  Linear for the night's launches, since no tool queries Linear
  ([2026-11-21-linear-tracking.md](2026-11-21-linear-tracking.md)). `tools/answers_check.py` no longer reads STATUS.
- Rule W10's reminders of what only Pierre can do live on their Linear issue, labelled Pierre (action).
- REE-389 closes after a real handover, one week on: the next integrator finds the decisions waiting for Pierre, says
  what to start first and why, and picks up a deliverable without asking him where it is.
