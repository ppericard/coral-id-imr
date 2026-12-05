# Status

The integrator's short entry point, kept to what Linear cannot hold (REE-389; Pierre, 2026-12-03 09:06 Manila: «ok»):
the dates and the last question number below, and the resume notes. The work mode is not here: it is the git-ignored
`.claude/work-mode`, switched at once with `python3 tools/mode.py` ([INTEGRATOR "Work modes"][modes]; REE-244). Work,
its state, the questions for Pierre and who waits on what live in Linear: [Project Home][home] and its views Now, Next,
Decisions for Pierre, and Waiting and blockers. The handover issue holds the order to resume in. This file changes
when one of these lines changes, never on the sweep's rhythm. `python3 tools/brief.py --short` reads it.

Last checked: reports and events: 2026-12-05 ~06:22 Manila (4 new reports, all to REE-397; 0 alerts; no JS crash, sync saves slow on one device)

Last summary sent: 2026-12-04 ~16:20 Manila, the evening summary

Last question number: Q462

## Resume notes

Written 2026-12-02 ~22:10 Manila, for the next integrator.

- Pierre's priorities stay 1 working methods, 2 foundations, 3 features.
- Never take `git checkout --theirs core.js` on a conflict (it wipes the part edits): resolve with `--ours` and
  `tools/sync_core.py --fix`.
- A part cut under W27 restarts from a short design note, never as a case-by-case fix (REE-379).
- A design or architecture choice goes to Fable plus Astra, not to an Opus plan.
- Pierre's passing comments stay in their context (REE-375); his questions are not decisions (REE-353).

[home]: https://linear.app/reef-id/document/project-home-reef-id-d5a0fef1ecbc
[modes]: INTEGRATOR.md#work-modes-auto-and-pilote
