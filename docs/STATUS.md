# Status

Mode: auto (Pierre, 2026-12-01 13:48 Manila: «on repasse en mode auto»; [INTEGRATOR "Work modes"][modes]): decided
Linear issues launched toward about 4 agents at work, the check-in and sweep every 90 minutes
([tools/checkin.md](../tools/checkin.md)). His priorities stay 1 working methods, 2 foundations, 3 features, and the
cohort rule under "Now" holds.

The next session's summary, rewritten at each stop by the integrator only; subagents report their updates to it.
Linear holds the truth (work, state, questions, who waits on what): [Project Home][home]. This file only summarises and
may be incomplete. `python3 tools/brief.py --short` gives live GitHub and sheet version signals; check-ins follow
[tools/checkin.md](../tools/checkin.md). [ANSWERS.md](ANSWERS.md) holds Pierre's answers; git and PRs hold what shipped.

Last checked: reports and events: 2026-11-27 06:49 Manila (nothing new). Due again once the new RA cohort has played
(2026-12-01 afternoon). PRs, checks and Linear re-read at 2026-12-01 ~13:40 Manila.

Night report: last sent 2026-12-01 (13:10 Manila, the morning summary)

## Now

Snapshot of 2026-12-01 ~13:40 Manila.

- **A new RA cohort starts today** (Pierre, 13:21): corals today, fish early next week. A cohort mixes true beginners and
  players who already know corals or fish well; their play is voluntary, nothing is asked of them (13:25, 13:29).
  Integrator's rule while they start: no REE-256 step that changes the coral path lands in their first days, nor the
  fish path when fish start; bug fixes and REE-366 pass.
- **Merged since 2026-11-30:** the order's tasks 1-5 (#1644, #1554, #1663 Find the X, #1664 the 14-day keep, #1665 the
  twice-weekly backup) and REE-256 steps 1-5 (#1667-#1672; sheet script v245, live and on main). Players saw nothing of
  steps 1-5. Pierre also pushed curation and candidate refills himself (main 70195b1).
- **In flight:**
  - REE-366 (Pierre, 13:20): colonies judged "form not visible" back in the coral game (`model.js`, `admin.js`
    `gamePool`, `tools/fetch_local.py`). An agent builds it; it merges first, for the cohort (his «ok», 13:25).
  - REE-256 step 6a (sea slugs to the new ids, `SHEET_FLOOR` v245): an agent builds it and holds its PR until REE-366
    merges; then merged today only if ready and quick (Pierre, 13:27), else later.
- **Open PRs:** #1660 (REE-361 Coverage: Obs. Dauin, Own, Gap), green; one Codex P2 open on the Gap counting a
  "form not visible" candidate. REE-366 makes it moot: merge #1660 after REE-366.
- **Decided today:** REE-256 §5, the app moves its stored old ids once at start-up, then forgets them (rule W3; 13:48,
  replacing 13:15's "for good", REE-369); the corals' addresses take `coral/`, no old address read (13:45, launched
  now); the push guard stays as it is (13:30, REE-297). REE-297 C1 stays dropped (2026-11-29) and C2, C3, A1 shipped (#1648, #1649, #1654).
- **Lapses filed:** REE-367 (C1 and C3 re-proposed from a description read without its comments), REE-368 (the Astra
  prompt written from memory), REE-369 (W3 exceptions proposed again and again on the same imagined scenario).
- **The Answers tab:** column A is Name and B is Time (`Code.gs` `LOG`). A read-only agent reads columns C onwards only,
  never A or B. Earlier briefs said "A and C-L": wrong; no agent read A (their reports).

## Next

The start order as of 2026-12-01 ~13:40 Manila. One line per step: the issues, then the reason after the dash.

1. REE-366 — Pierre's decision of 13:20; more colony photos for the cohort; merge as soon as it is green.
2. REE-256: the corals' addresses take `coral/` — Pierre, 13:45 «Si, maintenant !»; no old address read (W3).
3. REE-361: #1660 — after REE-366, which removes its one Codex finding; admin only.
4. REE-256: step 6a — after REE-366 and the addresses (same files, rule W27); today only if ready and quick.
5. REE-256: steps 6b, 6c, 7-12 — in the plan's order, never in a cohort's first days on that subject.
6. REE-362, REE-67: the compound-format study F (Fable, launched 13:36; Astra's prompt goes to Pierre in the chat once
   study F's anonymous copy is in Drive, REE-368) and the Matrix "answer after the four clicks" in the Lab (launched
   13:36) — Pierre's «ok», 13:36; neither touches the quiz.
7. REE-365 — the queue cannot pass a PR that adds a core part; the integrator's call (a rule or a parts file).

## Questions for Pierre

Linear's [Decisions for Pierre](https://linear.app/reef-id/view/cc08634e-681a-4f23-bad9-44505f52118d) view holds them,
not this file. Audited 2026-12-01 13:35 (every comment read): 4 settled issues left the view (REE-347, REE-101, REE-229,
REE-265); 22 remain, 13 waiting for him and 9 unclear. To word as questions or drop: REE-28 step 7 (the feats
migration), REE-61's line slot. The integrator owes him its REE-26 recommendation (Astra's view arrived 11-27). REE-309
(the P7 judging go) carries "Pierre (action)" and sits outside the view.

Last question number: Q458

## Pierre's hands

From the view: REE-275 (review "What makes a 5" in the admin), REE-282 (the gold set 2 key, his other account), REE-72
(delete the 13 branches he OK'd), REE-74 (his curation in the admin). Also the CodeQL cutover (#1642, if still open),
the budget alert (his settings) and the Astra prompts he chooses to launch.

## Parked after hours

The questions above, in Linear.

## Last stop

2026-12-01 ~13:50 Manila, mid-session refresh by the integrator at Pierre's return to mode auto (13:48).

[home]: https://linear.app/reef-id/document/project-home-reef-id-d5a0fef1ecbc
[modes]: INTEGRATOR.md#work-modes-auto-and-pilote
