# Status

The integrator's short entry point, kept to what Linear cannot hold (REE-389; Pierre, 2026-12-03 09:06 Manila: «ok»):
the dates and the last question number below, and the resume notes. The work mode is not here: it is the git-ignored
`.claude/work-mode`, switched at once with `python3 tools/mode.py` ([INTEGRATOR "Work modes"][modes]; REE-244). Work,
its state, the questions for Pierre and who waits on what live in Linear: [Project Home][home] and its views Now, Next,
Decisions for Pierre, and Waiting and blockers. The handover issue holds the order to resume in. This file changes
when one of these lines changes, never on the sweep's rhythm. `python3 tools/brief.py --short` reads it.

Last checked: reports and events: 2026-12-14 ~19:05 Manila (6 new reports since 12-05, all fish; 8 err events 12-05→12-11, none since; 3 rate-limit alerts on one device)

Last summary sent: 2026-12-15 ~10:27 Manila, the morning summary with the night report (a status follow-up 2026-12-16 07:53; the last evening summary: 2026-12-11 ~16:30)

Last question number: Q463

## Resume notes

**The handover issue is REE-539 (2026-12-16)**: start with its "Resume in this order". It follows REE-522
(2026-12-12, now closed), whose sections C and D stay the reference for what REE-539 does not list. First item: the
REE-411 regression (the admin's Activity shows "…" in place of names until the whole log lands, from #1968); a fix
was launched 2026-12-16 07:55 Manila: check whether its PR exists, else relaunch it from the REE-411 comment.
Sixteen PRs merged 2026-12-14 → 12-15 (REE-539 lists them); sheet script v308 live.

- A sentence saying work is launched comes after the launch, and a question to Pierre never replaces the work it
  does not block (REE-538, rule not followed).
- A change to a page's first draw ships with a screenshot of that draw on realistic data (W17; REE-538).
- #1960 waits for a completed Codex security review (REE-412): never merge without one.

- Pierre's priority is the engine rewrite (REE-395): «La refonte du moteur, c'est une priorité» (2026-12-11 05:55).
- REE-521 (#1933 merged with two Codex findings unanswered) is fixed by #1947, which merges two keys of one unit.
- The id switch follows `docs/reviews/2026-12-11-id-scheme-plan.md` §4.3; #1937 and #1939 have his answers.
- `docs/ANSWERS.md` lacks most of his answers since 2026-12-04: REE-522 lists their times; REE-440 holds the work.
- Reports and events were not read after the date above: read them first.
- Every decided piece of work and every rule not followed gets its own Linear issue at once (REE-444, REE-445).
  Agents do not remember across compactions: what is not in the repository or Linear is lost.
- A red `main` never waits on one answer: ask at once with a fallback applied the same day (2026-12-11 18:21).
- Fable for studies, design choices and reading code; code by Opus or Sonnet by difficulty (REE-518, #1944).
- Never take `git checkout --theirs core.js` on a conflict (it wipes the part edits): resolve with `--ours` and
  `tools/sync_core.py --fix`.
- A part cut under W27 moves to its own branch and restarts from a short design note (REE-379, REE-399).
- Pierre's passing comments stay in their context (REE-375, REE-508); his questions are not decisions (REE-353).

[home]: https://linear.app/reef-id/document/project-home-reef-id-d5a0fef1ecbc
[modes]: INTEGRATOR.md#work-modes-auto-and-pilote
