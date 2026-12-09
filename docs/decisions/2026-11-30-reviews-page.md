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

## Applied: a field under its threshold is flagged, the Checks hold nothing back (2026-12-09)

The 09:41 answer on thresholds was not applied by #1659 and the auto-sort still switched a field off: the corals' keep
stood at 0 of 11 comparisons (all 11 corrections of 2026-11-03 and 11-04, out of 1,004 applied adds, while none of the
105 Checks was answered and an uncorrected add counts nothing), so no coral add was applied; the fish's keep was one
comparison from the same state (0 of 4). Pierre, 2026-12-09 20:46 (REE-357): «La règle sur laquelle on était arrivé,
c'était que par défaut, tout rentrait … une fois que ça passait par le jugement, tout rentrait de manière automatique.
Si on passe tous les critères qui permettent que ça rentre automatiquement. Et que si j'ai le temps, et seulement si
j'ai le temps, de vérifier de temps en temps … la page review … qui permettrait d'affiner et d'améliorer la calibration
de l'agent de jugement. Mais là, c'est pas normal en fait qu'il y ait des trucs qui bloquent comme ça.»

- A field under its threshold is flagged, never switched off, for every subject with an auto-sort (the corals' four
  fields, the fish's keep; the sea slugs have none): `autosort.js` `autoState` gives `low` and no on/off, `treeRun` lost
  its switch, and the Auto line and its table mark the field "under". The Reviews page reads no agreement yet; its
  figures will flag the same way (PR 2).
- The 1-in-20 Checks stay until the Reviews page feeds the agreement (R2), but nothing waits for them. A coral sure add
  drawn as a Check is applied (code `!`, its add in its view only), still shown blind until Pierre answers it, and his
  answer counts then; one in a full cell waits like any add and is applied once there is room; the Checks logged
  before (code `?`) are applied at his next load the same way. A sure reject or exclusion drawn as a Check stays
  unapplied (`?`): the photo is out of play either way. A fish Check already held nothing back: the game plays every
  sure candidate he has not decided (`tools/fish_game.py` `in_play`).
- The integrator's calls while applying it (easy to correct, admin only): an applied coral Check writes its add alone,
  its quality, growth form and crop left to Pierre's blind card (the photo keeps its first guesses meanwhile), so the
  card stays blind and its answer stays a fair comparison; an applied Check counts in the agreement once he answers it
  on its card or corrects it (its time, `@t`), never by its own add; Reject on its card takes the add away in the
  same Undo step; no "auto" tag on it (the card would show it).

## Consequences

`reviews.js`, `admin-reviews.js` and `data/reviews/` (the two sets, written by `to_set.py` in each study folder) make
Inbox › To do › Reviews, every subject's page. A Disagree on an ease writes his grade as the photo's ease; on In play it
sets the photo aside, on Out it puts it in play, in the item's subject's part of his draft, one Undo step; Publish sends
it with his answers. Players never download `review` (`tools/curplay.py`). The corals have no correction writer yet
(no coral set exists). Specified in [docs/spec/reviews.md](../spec/reviews.md).
