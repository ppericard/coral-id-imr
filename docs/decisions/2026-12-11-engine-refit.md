# The player state refitted on the whole log by player: the noise estimated again, the specimen and the guess left off

Date: 2026-12-11. PR: #1911. Rules or docs touched: L11, L12, D3, D4, D5; LEARNING.md "The player state"; the note
[2026-12-11-engine-refit.md](../reviews/2026-12-11-engine-refit.md); REE-478, REE-437, REE-438, REE-474, REE-481.

## Context

Three items were waiting for the next refit of the served model:
- the corals' specimen level, which passed on rows 4268 to 11748 (#1891);
- the corals' computed guess, class rates only (#1851);
- the process noise, which REE-474's study (#1905) found 5 to 16 times too high for the fish.

During the refit, the study tools were found to link answers by device and to drop the rows before the Device column.
That was never Pierre's rule (REE-481). They now read one extract, linked by player (REE-482, #1908).

## Decision

Pierre, 2026-12-11 09:51 Manila: «ok» to «Je lance les deux ?» (REE-478: this refit and PR 9 in shadow). For the
guess, 2026-12-10 06:46: «ok pour ta recommandation» (REE-438). Each part is switched on only through its declared
test, and a part that fails stays off.

- **The refit is served.** The pooled side and the player's spreads are fitted on every row from the first, each
  answer linked to its player. The process noises and the corals' photo memory are estimated with each player
  weighing the same, at the integrator's word relaying the independent cross-check of REE-474. There is one rules
  version per subject naming its model (`RVS` 21, `FISH_RVS` 13, `SEASLUG_RVS` 10, `msg: null`). Every player is
  replayed silently (rules D5, D6, D8). The levels are recalculated silently while the app is in alpha (Pierre,
  2026-12-10).
- **The specimen stays off.** It is judged again on the coral rows after 11748 only, as a later cohort: 128 answers from
  one player, so it cannot tell yet.
- **The computed guess stays off.** The class rates against the state: +0.0007 nats per answer, 11 coral players
  better and 3 worse, one-sided p 0.49. `switchon/served.js` serves the corals' class rates by themselves, and only
  at a refit where that test passes (`GUESS_SERVED`).

## Consequences

- The fish's root noise falls from 0.00158 to 0.000148 per answer, so the floor of their level's band goes from ±119
  to ±66 points.
- **The corals' result goes to Pierre** (rule L11: a real-log reading against the change). Each player weighing the
  same, two of the 15 coral players carry a root noise of 0.004, the band's floor doubles (±72 → ±156), and the photo
  memory's spread falls to the floor (0.98 → 0.02). Held out, that noise predicts 9 players of 14 worse than no noise.
  The PR is built as declared; the note's section 6 gives the alternative.
- No new reply field, so no gate. A device reads a model only when its rules version names it.
