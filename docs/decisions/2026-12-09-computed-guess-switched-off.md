# The player state's computed guess: built in the core, switched off, judged on the real log

Date: 2026-12-09. PR: #1851. Rules or docs touched: L11, L12, S1, D3, D4, D5; LEARNING.md "The player state", the note of 2026-12-09; REE-395.

## Context

The state's chance is g + (1 − g) R σ(η), with g = 1 / k, k the plausible choices `model.js` `plausibleK` counts: a
wrong name is plausible (a look-alike, a shared growth form) or not, with at least 2. The synthesis's decision E, «The
response rule», recommends (b): the player recognises the photo, or guesses among what they could not rule out; (a),
1 / k with its floor of 2 corrected, is the fallback if the real log shows no gain. PR 1's reading 2 (#1826) found the
computed guess better for 7 of 9 fish devices and a tie on the corals, where one pooled prior kept the far names of
the 2-plausible questions too often; it asked for a prior by the pair's descriptors first.

## Decision

Pierre approved the rewrite's PRs 1 to 10 on 2026-12-07 20:49 Manila, PR 7 being «The computed guess, if reading 1
supports it», then for PRs 3, 7, 8 and 9 on 2026-12-09 08:27: «let's go». Reading 1 supported it with the condition
above, so it is built with that prior, and switched off.

- **The guess** (`core.js` `stateGuess`, `guessQ`): g = E[1 / (1 + N)] over the wrong names offered, each kept with its
  pair's rate; read only from a model that carries the block `gs`, else 1 / k as before. One code path; the classes and
  rates are data (rule S1).
- **Switched off.** No served model carries `gs`, and no subject's rules switch the state on. No rules version (rule
  D5). The sheet script's copy of the core changes, so it takes a version at merge (rule D3); no gate yet (rule D4:
  the gate comes with the script that serves the block).

Chosen while building, the integrator's call (each easy to correct while it is off):

- **The pair's prior is its class**: look (either unit lists the other as a look-alike), form (they share a form),
  far, read from the content as the game reads it; the pair's own rate shrunk toward it with PR 1's declared weight
  (2 expected picks) and floor (0.01). The recognition it is estimated on is the state's own, one pass.
- **The judge** is T3's held-out replay against the frozen baseline `v1` (#1848), with PR 5's acceptance rule for a
  part (one-sided 5%, players as the unit), declared in the tool before the real run.
- **A player's own rule-out record is not built**: it needs a new record field; a later part, tested as one.

## Consequences

- Nothing changes for players, the sheet or the leaderboards: with no block, this branch's core and `main`'s replay the
  real extract to the same bytes (60 replays, 7,472 rows).
- **The replay** [measured, 2026-12-09]: the corals pass the acceptance (log-loss 0.4766 against 0.4835, 8 of 10
  players, one-sided p 0.017; the 2-plausible questions gain most); the fish do not, though 8 of 9 players are better
  (0.3735 against 0.3808, p 0.064); the sea slugs cannot be judged. Against today's scorer: +0.013 (9 of 10) and
  +0.036 (8 of 9). Without the descriptors the corals' 2-plausible questions lose again, as reading 1 found.
- Switching on (each subject whose acceptance passes, a rules version, the block served behind a gate, its size
  weighed: 50 KB for the corals with every pair, a few KB for the classes alone) waits for Pierre.
- Specified in [LEARNING.md › The player state](../LEARNING.md#the-player-state) and the
  [note](../reviews/2026-12-09-engine-rewrite-pr7-guess.md).
