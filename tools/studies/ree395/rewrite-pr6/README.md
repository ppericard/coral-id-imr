# REE-395 rewrite, PR 6: the player state, judged by a replay of the real log

The scripts of PR 6 of the engine rewrite (the ordered PR list on REE-395, 2026-12-07). The results and their reading:
[docs/reviews/2026-12-08-engine-rewrite-pr6-state.md](../../../../docs/reviews/2026-12-08-engine-rewrite-pr6-state.md).
Offline only: nothing here is served, changes the app, writes the sheet or reaches it from a test (rules D1, L11, L12).
The state itself is in `core/ability.js` (`stateParts`, `stateStep`, `stateScore`), switched off.

**Inputs, private (rules D1, D2, L12).** The Answers tab of the sync sheet ("IMR Coral ID – RA progress" <!-- rename-app: keep -->),
read read-only through the Google Sheets connector, the replies saved in a folder outside the repository and deleted
after the run: columns B to O (`bo-*.json`), R to W (`rw-*.json`) and Y (`y-*.json`), in any row chunks. Never read:
column A (Name), P (Typed), Q (Retyped right) and X (Rejected tries). Each device id becomes D1, D2... in memory, in
order of first appearance, and never reaches a committed file; rows without a device are left out.
**Public inputs**, from the checkout: PR 5's `../rewrite-pr5/params.json` and `levelfit.py`, `core.js`, `data.json`,
`fish.json`, `seaslug.json`.

    node tools/studies/ree395/rewrite-pr6/prep.js <raw dir> <export.json>
    python3 tools/studies/ree395/rewrite-pr6/folds.py <export.json> <folds.json>
    node tools/studies/ree395/rewrite-pr6/replay.js <export.json> <folds.json> [--json <report.json>] [--state <state.json>]

- `prep.js`: the saved replies as rows: PR 5's fields (it reproduces PR 5's row counts), the logged Expected, the
  device's history with the photos shown, and the row as `core.js` `replayProgress` reads it.
- `folds.py`: PR 5's model fitted on every player, then without each test player in turn, in three variants (without
  the practice curve; PR 5's fit as it is; with a photo-memory level). It takes the machine slot (rule W24).
- `replay.js`: the judge. Today's scorer and each variant of the state replay every device from its first row, through
  `replayProgress`; the build is chosen by PR 5's acceptance rule; then the build against today's scorer and the logged
  Expected: log-loss, calibration, by ability band and by format, PR 1's burst and photo-return readings. Its header
  holds the rules, declared before the run. It takes the machine slot.
- `state.json`: the estimated numbers the state adds to `params.json`, per subject: the build the rule chose with each
  step's figures, the two process noises, and the nodes of the pooled levels `params.json` keeps no node for.
  Aggregates only, no player data.

**The state's numbers, by class**: the note's section 5.

Tests: `tests/state.test.js` (the engine's arithmetic, known parameters recovered on simulated players, an absent
node, the switch off and on, the tool's statistics, `state.json` against `params.json`).

**Limits.** The device is the players' stand-in. Rows logged before the Device column (sheet row 4268) are not read,
so both replays start cold there, while the logged Expected had each player's whole history. The noises are estimated
with the pooled side held, on players whose answers are already in it.
