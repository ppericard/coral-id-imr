# The admin's Reviews page: review sets checked by hand, a disagree corrects the decision

Date: 2026-11-30. PR: #1659. Rules or docs touched: docs/spec/reviews.md, docs/spec/admin.md, docs/spec/admin-players.md,
docs/spec/data.md, docs/DATA.md, docs/ARCHITECTURE.md "Admin back-office".

## Context

The auto-sort's 1-in-20 Checks were never answered: Pierre validates only by pressing Publish and does not want hundreds
of photos by hand (2026-11-24). The design note of #1551 proposed a Reviews page in the admin, and he answered its
questions R1-R7 on 2026-11-26 (docs/ANSWERS.md). REE-357 then widened the idea to quality control of everything the AIs
decide alone; two blind studies and their comparison (2026-11-29) recommended building this page first.

## Decision

- Build the Reviews page first, opened with «What makes a 5» and gold set 2 (Pierre, 2026-11-30 09:43: «ok», to the
  comparison's recommendation).
- His answers in a `review` part of `curation.json`, sent by Publish (R1, 2026-11-26: «ok»). The count shows on the
  Reviews view only, never the Inbox (R4: «ok»).
- A disagree corrects the decision (R5: «Pas d'accord veut bien dire qu'il faut corriger...»), and his corrections feed
  the judging's calibration (R3: «Mes corrections devront être prises en compte pour affiner/calibrer/corriger le
  jugement»).
- The set-file format is the integrator's call, told to him (2026-11-30 09:41: «ok»): each item records its lane (hunt
  or measure), its weight, the kind of check, the id of the decision it checks and the judge configuration. A round is
  about 20 items, mostly hunted hard cases plus a few drawn by chance with known weights (09:41: «ok»); under a field's
  threshold the page will flag only, the coral auto-sort is not switched off (09:41: «ok»). Those two are later PRs.
- The integrator's calls while building (easy to correct): a hunted item has weight 0 (it counts in no rate); an item
  checks one decision, its other lines feed calibration only; the view's count is the sets still open; on a phone each
  view of a tab's switch is as wide as its words (To do holds seven); the two first sets are in the hunt lane (neither
  was drawn with known chances).
- A correction is withdrawn with Undo; the page does not reverse it (W27 cut, 2026-11-30). Reversing it from the answer
  buttons drew three Codex findings in a row on the same part (what the correction displaced, the auto-sort's log
  ownership, a later hand change), so that part left the PR (rule W27; integrator's call, admin only, easy to correct).
  The admin's step-by-step Undo (rule A2) gives the draft back exactly; an Agree after a Disagree records the answer only.
- The 1-in-20 Checks stay for now: they feed the auto-sort's agreement window and are drawn from its sure decisions,
  which this page does not do yet. They go with the PR that feeds the agreement from the sets and releases the
  held-back decisions (R2: «ok»).

## Consequences

`reviews.js`, `admin-reviews.js` and `data/reviews/` (the two sets, written by `to_set.py` in each study folder) make
Inbox › To do › Reviews, every subject's page. A Disagree on an ease writes his grade as the photo's ease; on In play it
sets the photo aside, on Out it puts it in play, in the item's subject's part of his draft, one Undo step; Publish sends
it with his answers. Players never download `review` (`tools/curplay.py`). The corals have no correction writer yet
(no coral set exists). Specified in [docs/spec/reviews.md](../spec/reviews.md).
