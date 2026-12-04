# The ultimate exam's weights: a genus on the trunk weighs its species once, so the sea slugs' exam asks 114 genera, not 126

Date: 2026-12-04. PR: #1797. Rules or docs touched: S1, L11; docs/LEARNING.md "Fish: the global score, built"; docs/reviews/2026-12-04-seaslug-score-tree-study.md §3.4; REE-27.

## Context

Since #1781 the sea slugs have a score tree, so they have the ultimate exam ([the app's decision](2026-12-03-ultimate-exam-app.md)).
`model.js` `ultUnits` weighed each unit of the tree as the score does: a trunk unit by its species, and a genus by its
species again from each species' genus place. The fish never meet both: their trunk is families. The sea slugs' trunk is
their genera, which are also their species' genus, so each genus took its species' weight twice and genera got 2/3 of the
drawn questions: with every unit met, 126 of 150 on genera (84%), against 86 of 150 (58%) on the fish's families
([the study](../reviews/2026-12-04-seaslug-score-tree-study.md) §3.4, recomputed on this PR's head).

## Decision

The integrator's call, easy to correct: the study's §3.4 fix, which names no subject (rule S1). A genus on the trunk takes
its species' weight once, as a trunk unit, never again from its species' genus place. The integrator scheduled it on
REE-27 (2026-12-04: "the study's §3.4 fix in `model.js` `ultUnits` names no subject"); Pierre picked it in mode pilote
(2026-12-04 15:33 Manila: «ok» to the list where it was "REE-27: `ultUnits` dans `model.js`"). It changes no decision of
his: the exam's length, misses, opening and announcement stay as (c) and (d) decided; the draw by the score's weights,
each trunk unit once, stays the integrator's starting value (design note §8).

## Consequences

- The sea slugs' exam, with every unit met: 114 of 150 questions on genera (76%), 36 on species. The fish's weights are
  unchanged, unit by unit (86 of 150 on families).
- No player meets it yet: the sea slug players' % before the cap is far from 99 (44% at most on 2026-12-04's replay).
- No rules version (rule D5): the weights only choose the next question; no replay reads them. No sheet change, no gate.
- The trunk slot per unit (78 of 150 for the sea slugs) is unchanged: the design note's rule, the integrator's to revisit
  should the real log show the exam leaning too much on its trunk.
- Tests: `tests/ultexam.test.js` "its weights" (the fish's weights; a tree of the sea slugs' shape built from the fish
  world's units: each trunk genus once).
