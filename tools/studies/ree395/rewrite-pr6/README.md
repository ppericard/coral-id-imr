# REE-395 rewrite, PR 6: the player state, judged by a replay of the real log

The scripts of PR 6 of the engine rewrite (the ordered PR list on REE-395, 2026-12-07). The results and their reading:
[docs/reviews/2026-12-08-engine-rewrite-pr6-state.md](../../../../docs/reviews/2026-12-08-engine-rewrite-pr6-state.md).
Offline only: nothing here is served, changes the app, writes the sheet or reaches it from a test (rules D1, L11, L12).
The state itself is in `core/ability.js` (`stateParts`, `stateStep`, `stateScore`), switched off.

**Inputs, private (rules D1, D2, L12).** The canonical extract of the sync sheet's Answers tab
("IMR Coral ID – RA progress" <!-- rename-app: keep -->), made by [tools/sheetdata/](../../../sheetdata/README.md),
outside the repository and deleted after the run: every row from the first answer, never P, Q or X, each answer linked to its player as P1,
P2..., a player's devices joined (REE-481, REE-482). Of it `prep.js` reads columns B to O and R to W. The export records
the rows read, kept and dropped by reason (`read`); `prep.js --check <export.json>` checks it.
**Public inputs**, from the checkout: PR 5's `../rewrite-pr5/params.json` and `levelfit.py`, `core.js`, `data.json`,
`fish.json`, `seaslug.json`.

    node tools/studies/ree395/rewrite-pr6/prep.js <extract.json> <export.json>
    python3 tools/studies/ree395/rewrite-pr6/folds.py <export.json> <folds.json>
    node tools/studies/ree395/rewrite-pr6/replay.js <export.json> <folds.json> [--json <report.json>] [--state <state.json>]
         [--baseline v1|live] [--weigh answers|players]

**How the noise search weighs the others' answers** (`--weigh`, `replay.js` `meanLoss`): `answers`, the default, pools
the loss over the answers, so a player weighs by their answers (the runs of 2026-12-08); `players` takes each player's
mean loss, then the mean over the players (the first run of REE-478's refit, which nothing serves: REE-485).
The build's noises under the other weighting are estimated on every player beside it and kept in `state.json`
(`noises.other`). A test player with no judged answer (every answer before the logged Expected) is in the folds and the
training, never judged.

**Today's scorer is a frozen baseline** ([tools/baseline/](../../../baseline/README.md)): the today arms of `replay.js`,
`timereplay.js` and `../photo-memory/replay.js` run the version `--baseline` names, `v1` by default (the engine of
`main` before the player state's switch-on, byte for byte), or `live`, this checkout's `core.js`. The report says
which (`baseline`).

- `prep.js`: the saved replies as rows: PR 5's fields (it reproduces PR 5's row counts), the logged Expected, the
  device's history with the photos shown, and the row as `core.js` `replayProgress` reads it.
- `folds.py`: PR 5's model fitted on every player, then without each test player in turn, in three variants (without
  the practice curve; PR 5's fit as it is; with a photo-memory level). It takes the machine slot (rule W24). Asked by
  name (`--variants`, the refit of REE-478: [../refit/README.md](../refit/README.md)), it fits the base with the levels
  of the photo part beside, on rows that carry them: `photo` (the part per photo shown), `desc` (the descriptor prior),
  `photod` (both). `--subject` fits one subject, `--jobs` several fits at once, and `--cross` also fits each subject
  without the test players of another subject who have answers in it (`also_of`; `test_cross.py`).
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

## Lane T3: the state with its time block

The replay that judges the state with its time block before the switch-on (REE-406, lane T3 of the response-time
study's section 4). The results and their reading:
[docs/reviews/2026-12-08-response-time-t3-replay.md](../../../../docs/reviews/2026-12-08-response-time-t3-replay.md).

    node tools/studies/ree395/rewrite-pr6/prep.js <extract.json> <export.json>
    python3 tools/studies/ree395/rewrite-pr6/folds.py <export.json> <folds.json>
    node tools/studies/ree395/rewrite-pr6/timereplay.js <export.json> <folds.json> [--served <checkout>] [--json <report.json>]
         [--baseline v1|live]

- `prep.js` keeps each row's enlarging mark (`zm`, column N) and rank asked (`rk`, column S) beside the row, which the
  log's replay rows leave out and the game passes.
- `timereplay.js` uses the models selected by the rules of this checkout or the one named by `--served`
  (`../switchon/levels.js` `modelsAt`). Its `replayInputs` also supplies the guess and level studies. Each replay
  reads the photo records the model uses, including descriptors where needed, and renames units into the rows' form.
  It compares the state with and without its time block and today's scorer with and without `rtWeight`. It runs
  both held out (each test player from PR 6's "pure" fold without them) and served. Per player: log-loss and
  calibration overall, by band and by format; right minus expected by thirds of the net time; the never-missed rows;
  the identity of the first two arms' chances, abilities and records; the replay time each arm costs. Its header
  holds the rules. It takes the machine slot.

Tests: `tests/statetimereplay.test.js` (the checkout's rules and tables, the two state arms the same but the pace
on made-up answers, the tool's pace the core's to the last digit, a fold's model built with the served scale and
memory, the cells' means, the thirds on a planted signal).

**Its limits**, beyond PR 6's: the held-out models take the served noises, photo memory and time block (fitted on every
player) around each fold's pooled side.
