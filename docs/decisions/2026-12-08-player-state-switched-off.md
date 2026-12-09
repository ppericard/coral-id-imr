# The player state of the engine's rewrite: built in the core, switched off, judged by a replay before anything is served

Date: 2026-12-08. PR: #1831. Rules or docs touched: L1, L11, L12, S1, D3, D5; LEARNING.md "The player state", spec/model.md, the note of 2026-12-08; REE-395 (PR 6 of the rewrite).

## Context

The engine's rewrite (REE-395) replaces the Elo's hand-set steps with a state that both syntheses of the meta-study
describe the same way: a mean and a variance per part, on the player's side and on the pooled side, and one surprise per
answer shared by the variances. PR 5 fitted the pooled levels and the spreads on the real answer log. This PR builds the
state on them. An answer then moves a player's level and ability differently, and those show in the game, on the
leaderboards and in the admin: that is costly to undo.

## Decision

Pierre, 2026-12-07 20:49 Manila: PRs 1 to 10 of the rewrite's ordered list approved. This record is PR 6, the player
state. On a part without data (question 3 of the comparison, answer (a)): zero relative to its parent, with its
uncertainty, refined by the data.

What is built, and what is left to him:

- **The state is in the core, one code path for every subject** (rule S1): `core.js` `stateParts`, `stateStep`,
  `stateScore`. The levels and every number are data handed in; none is set in the code.
- **Switched off.** `scoreAnswer` runs it only when a question carries the state's inputs, `replayProgress` only with
  its `state` option. No game and no part of the sheet script passes either. There is no rules version: rule D5's entry
  is appended by the step that switches it on. Integrator's call (the switch as an input no served caller passes:
  easy to correct).
- **Judged by a replay of the real log first** (rule L12), against today's scorer frozen as the baseline, players as the
  unit, one player left out. The figures are in the note.
- **Turning it on is a separate step, with Pierre's OK**, per subject. The note's section 6 holds the plan and the
  questions it puts to him.

Chosen while building, the integrator's call to check (each easy to correct while the state is off):

- The model the state starts from is PR 5's fit redone without its two practice slopes (PR 5's note: they are not to
  be taken as they are), kept in `tools/studies/ree395/rewrite-pr6/state.json`.
- A further part (the practice curve, a photo-memory level) enters by PR 5's acceptance rule: only when the players
  left out are predicted better with it, beyond chance. Neither passed.
- The response-time weight, the smaller fault's size and the first-launch answer's start are not in the state: each is
  a step size or a start set by hand today.

## Consequences

- Nothing changes for players, the sheet or the leaderboards. `tests/state.test.js` checks that no game file and no
  part of the sheet script passes the switch, and that a replay without the option holds no state and gives the Elo's
  abilities. The sheet script's copy of the core changes, so it takes a version at merge (rule D3); no gate (rule D4).
- The replay's result [measured, 2026-12-08]: the state predicts the fish players better than today's scorer (9 of 9
  players) and than the app as it was (8 of 9); on the corals it is a little better than today's scorer replayed (7 of
  10) and ties the app as it was; it does not predict the burst after new units, as today's scorer does not; and on the
  corals it mispredicts the return of a missed photo by 5 points, where today's scorer is at 1.
- Before any switch: the model served by the sheet behind a version gate, the readers of the ability on the state's
  scale, the record's `st` through the merges, and for the corals a part for the photo.
- Specified in [LEARNING.md › The player state](../LEARNING.md#the-player-state) and the
  [note](../reviews/2026-12-08-engine-rewrite-pr6-state.md).
