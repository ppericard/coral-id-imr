# The sea slugs' species achievements: two more rungs, at 5 and 25 species at Advanced, beside 1, 10 and 50

Date: 2026-12-02. PR: #1707. Rules or docs touched: L8, D5; `core.js` `SEASLUG_ACH` `sssp5` and `sssp25`, spec/seaslugs.md, LEARNING.md "Sea slug achievements"; Linear REE-32.

## Context

[The 2026-11-24 record](2026-11-24-seaslug-species-achievements.md) built four species achievements (`sssp1`, `sssp10`,
`sssp50`, `ssstars`) and asked whether their names and thresholds stood, since species bars climb slowly even for a
perfect player. Its timing stopped at 2,250 answers, before the species ones came, and the app's work per answer then
grew so much that longer runs did not fit the 40-minute cap.

## Decision

What Pierre said, and no more:

- 2026-11-26 17:46 Manila, «ok», to the recommendation: keep the four names and the 1-species threshold, and lower the
  10 and the 50 thresholds after a timing on the app (rule L8). That approval stands; this record does not withdraw it.
- 2026-12-02 14:37 Manila, a question, not a decision: «Et pourquoi on ne rajoute juste pas des succès à 5, 10, 25 et 50
  espèces?». The integrator told him in the chat what it would build, and he did not object (not a confirmation either).

The integrator's call, reversible and easy to correct: add `sssp5` and `sssp25` and keep `sssp10` and `sssp50` at
10 and 50 with their names ("Species sleuth", "Fifty shades of slug"), instead of lowering the two. It serves Pierre's
aim of November (species achievements that come earlier) with earlier rungs, and it renames and moves nothing that a
player may have earned. If Pierre prefers the lowered counts he approved on 2026-11-26, the two new ones come out and
the 10 and 50 ask 5 and 25 (a three-line change). Two achievements are added:

| Id | Name | Condition | Tier |
|---|---|---|---|
| sssp5 | Gill five | 5 species at Advanced by their scientific names (`achSnap` `setsAdv.ssp`, as `sssp1`) | 1 |
| sssp25 | Quarter slugger | 25 species | 2 |

The two names (a pun on a high five with gills, and on a baseball slugger with a quarter-century) and their tiers (the
ladder 1, 5, 10, 25, 50 is bronze, bronze, silver, silver, gold) are the integrator's call, easy to correct. `ssstars`
and `sssp1` are untouched.

## Consequences

- Timing (rule L8), the real page played by `tools/learnsim.js --subject seaslug --ach` (profiles `expert` and
  `strongRA`, 3 seeds, 7,000 answers; the sheet's species level is on, no gate left): median answer at which each came,
  expert / strongRA. `sssp1` 1,918 / 1,985, `sssp5` 2,755 / 2,900, `sssp10` 3,352 / 3,524, `sssp25` 4,213 / 4,539,
  `sssp50` 4,934 / 6,298. For scale: `sspct90` 2,714 / 3,420, `ssc1adv` 4,730 / 2,652. `ssstars` came in none of the
  runs within 7,000 answers (nor in an earlier run of 8,000). The ladder's first rung and the one after it come
  about 800 to 900 answers apart, so a player sees a species achievement at each step of the climb, not one at the
  top only.
- These are simulated learners (our model, not fitted to real players: rule L11), so the numbers show the mechanics
  and the order, not how real players will go; the real answer log was not read for this (rule L12). Two runs of
  the same profile on different commits of `main` gave `sssp1` at 2,009 / 2,450 and 1,918 / 1,985, so the numbers
  move with the draw: read them as a range.
- `ssstars` (every star species, 21) is not changed: it is a far goal, past 7,000 answers for both simulated
  players, and the set of stars is Pierre's to edit.
- Adding achievements needs no `ACH_V` bump and no rules version: `ACH_V` makes every device recount every list once
  on the current rules (an achievement taken out of a list goes from every player at it, spec/achievements.md
  "Recount"), nothing the addition of one needs, since `achCheck` tests the whole list on the player's progress at the
  next check: a player who already meets a new one gets it at the next sea slug answer (as #1515 added its four,
  with `ACH_V` unchanged). No progress rule moves, so rule D5's `RVS` gets no entry and rule D6's recalculation does
  not run. `Code.gs` carries the copy of `core.js`.
- A player who already meets the new ones gets them with their pop-up (the first of a family and the top tier pop up,
  the others land quietly, spec/achievements.md "Pop-ups").
