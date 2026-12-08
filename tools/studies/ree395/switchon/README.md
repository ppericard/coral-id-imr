# REE-395, the player state's switch-on plumbing: the served model and the first-launch priors

The model each subject's player state starts from, as the sheet serves it, and the aggregates behind its first-launch
priors and its readers' scale (the [decision](../../../../docs/decisions/2026-12-08-player-state-served.md);
[LEARNING.md › The player state](../../../../docs/LEARNING.md#the-player-state)). The served copy is
`tools/sync/src/statemodel.gs` (`STATE_MODEL_`), generated here; `tests/statesrv.test.js` checks it is what this tool
builds. Nothing here reaches the sheet from a test (rule D1).

    node tools/studies/ree395/switchon/served.js --priors <raw dir> [--json priors.json]
    node tools/studies/ree395/switchon/served.js --fix | --check

**Inputs, private (rules D1, D2, L12).** The Answers tab of the sync sheet, read read-only through the Google Sheets
connector from row 2: column J (Ability), R (Subject) and Y (Device), one reply each (`j.json`, `r.json`, `y.json`) in a
folder outside the repository, deleted after the run. Never column A (Name). The device is the unit; no device id is
written. **Public inputs**: PR 6's `../rewrite-pr6/state.json`, the photo memory's `../photo-memory/state.json`.

- **The models** (`served.js` `served`). Corals: PR 6's fit times the photo memory's factor k = 1.1748, every node's
  variance times k², with the memory's unshrunk spread and rate (Pierre, 2026-12-08 07:39, «Ok pour b»; the photo
  memory README, "To take the arm without the shrinkage"). Fish: PR 6's fit, no memory (k = 1). Sea slugs: nothing of
  their own is measured, so every part comes from the coarser level above, the corals' and the fish's pooled with equal
  weight (the mean of the two means, the root of the mean of the two variances): root 1.088, root spread 1.152, unit
  spread 0.599, no pooled level. Each model carries `v`, its numbers' fingerprint.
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
