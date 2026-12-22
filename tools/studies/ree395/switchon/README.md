# REE-395, the player state's switch-on plumbing: the served model and the first-launch priors

The model each subject's player state starts from, as the sheet serves it, and the aggregates behind its first-launch
priors and its readers' scale (the [decision](../../../../docs/decisions/2026-12-08-player-state-served.md);
[LEARNING.md › The player state](../../../../docs/LEARNING.md#the-player-state)). The sheet holds two tables,
`tools/sync/src/statemodel.gs` and `staterefit.gs`. To read the models it serves now, studies use `levels.js` `STM`.
`modelsAt` passes both tables to the checkout's `core.js` `stateServing`, as the sheet's `stmNow_` does. The builders
`served.js` `build` and `buildRefit` produce the individual tables for generation, checks and before/after comparisons.
Nothing here reaches the sheet from a test (rule D1).

    node tools/studies/ree395/switchon/served.js --priors <raw dir> [--json priors.json]
    node tools/studies/ree395/switchon/served.js --fix | --check

**Inputs, private (rules D1, D2, L12).** The Answers tab of the sync sheet, read read-only through the Google Sheets
connector from row 2: column J (Ability), R (Subject) and Y (Device), one reply each (`j.json`, `r.json`, `y.json`) in a
folder outside the repository, deleted after the run. Never column A (Name). The device is the unit; no device id is
written. **Public inputs**: PR 6's `../rewrite-pr6/state.json`, the photo memory's `../photo-memory/state.json`.

- **The models** (`served.js` `served`, `assemble`). Corals: PR 6's fit times the photo memory's factor k = 1.1748,
  every node's variance times k², with the memory's unshrunk spread and rate and the two noises it was estimated with
  (Pierre, 2026-12-08 07:39, «Ok pour b»; the photo memory README, "To take the arm without the shrinkage"). Fish: PR
  6's fit, no memory (k = 1). Sea slugs: nothing of their own is measured, so every part comes from the coarser level
  above, the corals' and the fish's pooled with equal weight (the mean of the two means, the root of the mean of the
  two variances), no pooled level. Each model carries `v`, its numbers' fingerprint.
- **The refit of 2026-12-11, switched on** (`served.js` `servedRefit`, `buildRefit`; REE-478,
  [../refit/README.md](../refit/README.md)). The same functions build a second set of models from
  `../refit/state.json`: each subject's refitted fit, its photo memory, its photo level (`photoOf`) and its computed
  guess. `--fix` writes them to `tools/sync/src/staterefit.gs` (`STATE_REFIT_`), which the sheet holds beside
  `STATE_MODEL_` and serves while a subject's rules in force name its model (`core.js` `STATE_REFIT`,
  `stateServing`). Their typical level is read from the model itself (`typicalOf`: the pooled mean above the
  subject's median photo, over k), not from the players' levels as `priors.json` `t0` was.
- **The first-launch priors follow the model** (`prOf`). `priors.json` records that the answers' means keep nothing
  (shrink 0), so each answer starts at the pooled mean with the root's spread as its variance. Those are the model's
  own two numbers, read from the model being built: a refit moves them.
- **The computed guess** (`served.js` `GUESS_SERVED`, `guessOf`; REE-438). The corals' class rates and the units'
  descriptors, no pair of its own (Pierre, 2026-12-10 06:46, «ok pour ta recommandation»), served only where that form
  passed its test. The refitted coral model carries the block.
- **The time block** (`t`; REE-406, lane T4; `served.js` `timeOf`), from the offline fit's block in
  `../rewrite-pr5/params.json` (its README, "The time block"), in the form `core.js` `stateObs` and `stateTime` read.
  Only what the fit judged is served (Pierre, 2026-12-08, REE-406 Q1: «ok», the time observed from day one, its links at
  0, each switching on at the refit where its test passes): the seconds' model (σ, the format cells' mean log seconds
  by outcome, a cell with neither mean left out, the subject's own as `cell0`, the pace's spread and noise); a level
  (the units' or the photos' time intensity, the photos' enlarging propensity) with its nodes ([mean, variance]) only
  when it is on; each link the fit judged at its size when on, 0 when off, one it could not judge left out (the core
  reads it as 0); the enlarging side only where the fit could tell. A player-side link's decision (`decided`) is served
  only when one is written in `DECIDED`: none is (Pierre's view on Q2 is not a decision). The links and η's mean read
  the ability, so the corals' follow the model's factor k (R, W, E over k; X, EX and η times k); the rest is on its
  own scale. **The photos' enlarging propensity is served without its nodes while gamma (E) and kappa_e (EX) are both 0**
  (`enlB`; the integrator's call on #1843): it then moves neither the ability nor the difficulty, only the mark's
  prediction, and its 1,547 coral nodes would add 67 KB to every reply. The level keeps its spread, so the core reads
  every photo at 0 with it (a pooled node it does not hold); the base and the habit stay, so the mark is still observed
  from day one. The fit keeps estimating the nodes in `params.json`, and the refit at which E or EX switches on serves
  them. Today: the corals and the fish carry the seconds' model and the units' time intensity (45 and 76 nodes), the
  corals the enlarging side (base, habit, the propensity's spread), every link at 0; the sea slugs no block (the measure
  cannot tell). The blocks add 6 KB to a `?stm=1` reply. Each model's `v` covers its block.
  The app reads the block only from the script of `core.js` `STATE_TIME_SHEET` (rule D4).
- **The readers' scale** (`sc: {t0, k}`). t0 is the subject's typical level on today's scale: the median, over the
  devices with 200 answers or more in the subject (the level shows from 200), of the mean logged ability of their last
  50 answers; every device with 30 answers or more when fewer than 3 have 200.
- **The first-launch priors** (`pr: {new, imr, know}: [mean, variance]`). A device's first-launch answer is read from the
  ability the app logs on its first answer in the subject (0.8 × the answer's prior: 0, 0.4, 1.0; any other first value,
  a device that started before the Device column or on a unit it had met, reads none). Its level on the state's scale
  is c + k (lv − t0). Each answer's mean over its devices is shrunk toward c by the empirical-Bayes factor
  τ² / (τ² + s² / n): τ² the spread of the answers' means beyond their noise (moments), s² the spread within an answer,
  the fit's player spread (the devices' own, from a few degrees of freedom and Elo levels that shrink, is kept in the
  output as `s2_devices`). The variance is the root's spread², the wide uncertainty Pierre asked for.

**The run of 2026-12-08** (sheet rows 2 to 11748; 7,481 rows with a device) [measured]:

| | Devices (30+ answers) | First answer read | t0 | Devices' means by answer: new, IMR course, know well (devices) | τ² | Priors |
| --- | --- | --- | --- | --- | --- | --- |
| Corals | 13 | 5 | 0.571 (7 devices with 200+) | 0.73 (1), 0.36 (3), 1.59 (1) | 0 | all at c = 0.606 |
| Fish | 9 | 3 | 1.591 (3 with 200+) | 0.45 (2), 1.79 (1), none | 0 | all at c = 1.570 |
| Sea slugs | 1 | 1 | 0.633 (1 device, under 200) | 1.09 (1), none, none | 0 | all at c = 1.088 |

[inferred] With five coral devices and three fish devices whose answer can be read, the answers' means differ less than
their noise: the shrinkage keeps no difference, and every answer starts at the pooled mean with the wide variance. The
first run, with the devices' own spread s², gave corals 0.65, 0.45, 0.95 and fish 0.51, 1.77, 1.57 (an IMR course below
"new" on the corals): estimates of one or two devices, which the declared spread replaced (`priors.json` keeps both
readings). The tool estimates them again as devices accumulate; a refit is a rules version (the decision).

Tests: `tests/statesrv.test.js` (the served copy, the scale, the priors on simulated devices, the switch, the readers,
the merges).

**Limits.** The level read is the Elo's logged ability, not the state's own root (a replay of the state per device was
not run: rule L11's cap and the connector's reply sizes); the device is the players' stand-in; devices that began before
the Device column have no readable first answer.

## The levels players see, before and after the switch-on

    node tools/studies/ree395/switchon/levels.js <export.json> [--json <report.json>]

The export is `../rewrite-pr6/prep.js`'s (its private inputs and rules there). Each device's rows are replayed twice
through `core.js` `replayProgress`: under the subject's last rules version before the state (the Elo) and under the
rules in force with the served model (`STM`, its units in the rows' form, the subject's photo records, the
rows with the enlarging mark and the rank). The level shown is the global level's `core.js` `eloShow`, from 200
answers; the progress % is the board's (`pctOf` over the corals' game, a tree subject's `treeScore`). Aggregates only:
no device id is printed or written.

**The run of 2026-12-08** (Answers rows 4268 to 11816, 7,540 rows with a device) [measured]:

| | Devices that see a level (200+ answers) | Level shown: median today, after | Change: median, largest drop, largest rise | Down 50+ | Progress % change |
| --- | --- | --- | --- | --- | --- |
| Corals | 7 | 1136, 1104 | −32, −71, +73 | 3 | 0 for every device |
| Fish | 3 | 1432, 1353 | +16, −90, +67 | 1 | 0 for every device |
| Sea slugs | 0 | – | – | – | 0 (1 device with 30+ answers: −48, no level shown) |

With 30 answers or more (a level not shown yet): corals 14 devices, median +1.5, from −107 to +154; fish 9 devices,
median +24, from −90 to +86.

**Its limits.** Rows before the Device column (sheet row 4268) are not read, so a device that played before starts cold
in both replays: the figures are the difference between the two rules on the same rows, not the levels each device
shows. Neither replay reads the sheet's pooled photo statistics (the rows' scoring records carry their difficulty), nor
the first-launch answers (the served priors all sit at the pooled mean). Tests: `tests/stateon.test.js`.
