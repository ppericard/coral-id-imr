# The photo memory of the player state: built, switched off, and what its replay says before the switch

Date: 2026-12-08. PR: the one that adds this record (Part of REE-395). Rules or docs touched: L1, L11, L12, S1, D3, D5;
LEARNING.md "The player state", spec/model.md, the note of 2026-12-08 (its section 8).

## Context

PR 6 put the player state in the core, switched off, and replayed it on the real answer log. On the corals it tied
the prediction the app logs and expected 5 points too much on the 287 answers that show a photo the device had
missed, where the logged prediction is off by 1.7: the state had no part for the photo. The served bracket picks the
question after a miss from these predictions. A memory level had been tried in PR 6 and left off by PR 5's acceptance
rule, because it did not predict the players left out better overall.

## Decision

Pierre, 2026-12-08 05:21 Manila, on the switch-on questions of PR 6's note: «ok, construis la mémoire photo puis
active les deux». This record is the first half: the part is built. Switching on is the next PR.

What is built:

- **One more part on the player's side, one code path for every subject** (rule S1): `core.js` `stateParts`,
  `stateMem`. A mean and a variance per photo or observation shown, 0 with the memory's spread when never met, moved
  by the same surprise as every part, gone back toward 0 by the player's answers at a rate (rule L1's answer clock).
  The model says whether a subject has a memory; the caller says what a memory is of. It is in the chance, never in
  the ability.
- **Switched off with the state.** No game and no part of the sheet script passes the state's inputs. No rules
  version (rule D5): the switch-on appends it.
- **Nothing set by hand**: the spread and the rate are estimated from the pooled answers; the note's section 8.5
  lists every number by class.

Chosen while building, the integrator's call to check (each easy to correct while the state is off):

- **A memory is of the observation** (a colony, an iNaturalist observation), as study S4 recommends and the draw
  already counts a colony.
- **The spread is not taken from PR 5's fit.** As a level of that fit it comes back at a tenth of a known spread on
  simulated answers. It is estimated as PR 6 estimates the process noises, on the other players' returns, and the
  model with a memory is the fit times the factor of the state's own approximation.
- **Shrinkage toward "no memory"** by the players' own gains on their returns, players as the unit (rule L12): few
  returns, or gains no clearer than their noise, keep nothing.
- **The bar**, declared before the real run: the missed return at or below the logged prediction's, and the overall
  prediction not worse, a loss within chance counting as not worse.
- Study S4's short-lived term is not built: almost no return of the log comes within 10 answers.

## Consequences

- Nothing changes for players, the sheet or the leaderboards. With the switch off the real extract replays to the
  same bytes as before (30 replays, 7,472 rows). The sheet script's copy of the core changes, so it takes a version
  at merge (rule D3); no gate (rule D4).
- **As declared, the bar is missed on the corals** [measured, 2026-12-08]. The spread that predicts the returns best
  is 0.98, with no fading, but the players disagree (4 of 7 gain, t 0.03), so the shrinkage keeps nothing and the
  missed return stays at −5.0 against the logged −1.7. Without the shrinkage (exploratory, added after the first
  run) the missed return is −0.5 and the overall prediction a tie (5 players better, 5 worse, p 0.95), with a
  calibration a little worse on photos never shown. The fish have 46 returns and no memory either way.
- **The switch-on step starts from a choice** that is not made here: no memory on the corals, by the declared
  estimate, or the part without its shrinkage, which repairs the answers the bracket reads after a miss. The note's
  section 8.6 lists what else that step takes.
- The burst after new units is not in the part and does not belong to it: it shows on photos never shown.
- Specified in [LEARNING.md › The player state](../LEARNING.md#the-player-state) and the
  [note](../reviews/2026-12-08-engine-rewrite-pr6-state.md#8-addendum-the-photo-memory-part).
