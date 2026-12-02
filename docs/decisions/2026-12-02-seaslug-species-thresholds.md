# The sea slugs' species achievements: the second and third ask 5 and 25 species at Advanced, not 10 and 50

Date: 2026-12-02. PR: #1707. Rules or docs touched: L8; `core.js` `SEASLUG_ACH` `sssp10` and `sssp50`, spec/seaslugs.md, LEARNING.md "Sea slug achievements"; Linear REE-32.

## Context

[The 2026-11-24 record](2026-11-24-seaslug-species-achievements.md) built four species achievements (`sssp1`, `sssp10`,
`sssp50`, `ssstars`) and asked whether their names and thresholds stood, since species bars climb slowly even for a
perfect player. Its timing stopped at 2,250 answers, before the species ones came, and the app's work per answer then
grew so much that longer runs did not fit the 40-minute cap.

## Decision

Pierre, 2026-11-26 17:46 Manila: «ok», to the recommendation: keep the four names and the 1-species threshold, lower the
10 and the 50 after a timing on the app (rule L8).

The two counts are the integrator's call, easy to correct, since his words fix the direction and the timing, not the
numbers: **5 and 25** (about half). The rule used: the ladder's second rung comes within about 600 answers of the first
for the simulated players, and its top rung before 5,000 answers (the 90% rung comes at 2,900 to 3,600). `sssp1` stays at
1, the names, ids and tiers do not change (`sssp10` and `sssp50` keep their ids, so nothing earned is lost), `ssstars` is
untouched (below).

## Consequences

- Timing (rule L8), the real page played by `tools/learnsim.js --subject seaslug --ach` (profiles `expert` and
  `strongRA`, 3 seeds, 7,000 to 8,000 answers; the sheet's species level is on, no gate left): median answer at which
  each came, expert / strongRA. Counts 10 and 50: `sssp1` 2,009 / 2,450, `sssp10` 3,212 / 3,358, `sssp50` 4,909 / 6,532.
  Counts 5 and 25: `sssp1` 2,009 / 2,450, `sssp10` 2,479 / 2,997, `sssp50` 4,137 / 4,552. The other late ones, for
  scale: `sspct90` 2,862 / 3,629, `ssc1adv` 3,440 / 2,580. `ssstars` came in none of the six runs within 8,000 answers.
- These are simulated learners (our model, not fitted to real players: rule L11), so the numbers show the mechanics
  and the order, not how real players will go; the real answer log was not read for this (rule L12). A later timing
  with real data may move the counts again.
- `ssstars` (every star species, 21) is not lowered: Pierre's «ok» names the 10 and 50 only, and the set of stars is
  his to edit. It is a far goal, past 8,000 answers for both simulated players.
- Names and numbers: "Fifty shades of slug" now asks 25, as Pierre kept the names; the name is a pun on the count the
  achievement used to ask.
- No rules or progress version (rule D5) and no `ACH_V` bump: a lower count only adds, and a player who already
  meets it gets it at the next sea slug answer. `Code.gs` carries the copy of `core.js`.
