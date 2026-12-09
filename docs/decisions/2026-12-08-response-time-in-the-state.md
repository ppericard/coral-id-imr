# Response time in the player state: the seconds and the enlarging mark observed beside the answer, the player-side links waiting for a decision

Date: 2026-12-08. PR: #1842. Rules or docs touched: L1, L11, L12, S1, D3, D4, D5; LEARNING.md "The player state"; REE-406, REE-395.

## Context

The response-time study (REE-406; `docs/reviews/2026-12-08-response-time-dimension.md` on PR #1836) made the seconds
of an answer, and whether a photo was enlarged, a second observed variable of the same answer, with its own likelihood
and one joint update of the state (its section 3). The offline fit's time block (#1840, lane T1) estimates each part.
This record is lane T2: the joint update in the core, switched off with the state.

## Decision

Pierre, 2026-12-08, on the study's Q1: «ok». The state is switched on with the time observed from day one and its links
to the ability at 0; each link switches on, subject by subject, at the refit where the fit's test passes.

His view on Q2, **not a decision**: «Je suis pas sûr. Pour moi, le temps des réponses informe surtout sur la difficulté
(générale ou pour le joueur), mais une question juste reste une question juste, sauf si on est dans un mode time
attack». So a player-side link (L_right, L_wrong, gamma: the seconds or the mark moving the ability) is not switched on
without going back to him, even if its test passes. The integrator's call for the code: such a link stays exactly 0
unless the served model names the decision for it (`t.decided`), whatever the fit records.

Chosen while building, the integrator's call (each easy to correct while the state is off):

- **The served form of the block** (`core.js` `stateObs`, `stateTime`; M.t): `sigma`, `cells` (each format cell's
  mean log seconds, right and wrong; `cell0` the subject's), `pace` ([spread, noise]), `b` (the time intensities on:
  `unit`, `photo`), `enl` (`base`, `eta`, `habit`, `b`: the photos' propensity), `link` (the sizes the fit switched on)
  and `decided`. The fit's `params.json` block maps onto it field by field; the served model (lane T4) writes it.
- **Both observations at once.** A timed answer is observed with its seconds and its mark, an enlarged one with its mark
  only, in one joint update over any number of observations; the fit judged each side apart. With every link at 0 no
  part loads on two observations, and the update splits into one per observation: the answer's is today's, byte for byte.
- **The record**: the pace and the habit in the global level's record (`tp`, `zh`: [mean, variance]), kept like `st` by
  the merges, the adopted replay, `stateDrop` and the lighter saves (whole, with their record).
- **The photo levels** (`photo` in `b` and in `enl.b`) are read too, though only the units' time intensity and the
  photos' enlarging propensity (corals) are on today: the fit's step reads them, and a refit that switches one on then
  needs no core change.
- **The game names the time's inputs**: `quiz.js` `recordAnswer` hands `core.js` `scoreInputs` the rank asked and the
  mark, which adds the format cell, the photo files and the mark to the state's inputs; the replay reads the same from
  the log's row.

## Consequences

- No model the sheet serves has a time block and no rules version switches the state on: every score, replay and save
  is the one of before, byte for byte (`tests/statetime.test.js`, against main's bytes and PR 6's replay).
- The core's step gives the offline fit's (`timefit.py` `step`) to the last digit on made-up answers, links on and off.
- No sheet version gate (rule D4): the core reads a block only when the served model carries one, which only the served
  model's lane (T4) adds, with its own gate. No rules version (rule D5): nothing that moves a player's progress changes
  until a rules version switches the state on. Sheet changes file added (rule D3): the script's copy of `core.js` changed.
- Today's `rtWeight` stays on the Elo's steps only, as #1837 left it.
- LEARNING.md "The player state" says what the core does now.
- **Lane T4** (the served model): `tools/studies/ree395/switchon/served.js` `timeOf` writes `M.t` from the fit's block,
  only the parts it judged (a level only when on, a link judged at its size when on and 0 when off, nothing for a part
  it could not judge), and no `decided` while none is written. The corals and the fish carry a block, the sea slugs none.
  The app reads it only from the script of `core.js` `STATE_TIME_SHEET` (rule D4). The model's version `v` changes with
  it; still no rules version, since none switches the state on (rule D5). Integrator's calls, each easy to correct while
  the state is off: the links and η's mean put on the served corals' scale (k), a cell with no mean left out, and the
  photos' enlarging propensity served without its 1,547 nodes while γ and κ_e are both 0 (each photo then read at 0
  with the level's spread; the nodes would move only the mark's prediction, for 67 KB a reply; the refit that switches
  one of those links on serves them).
