# REE-485: why the fitted level drift differs between subjects, and whether the state should learn it

The tools of the study [docs/reviews/2026-12-11-level-drift.md](../../../docs/reviews/2026-12-11-level-drift.md), whose
section 1 was committed before any row was read (rule L11). Offline only: nothing here is served, changes the app, writes
the sheet or reaches it from a test (rules D1, L11, L12). **No part is switched on anywhere.**

**One filter and one replay, not copies.** The held-out filter is the offline fit's
([`../ree395/rewrite-pr5/levelfit.py`](../ree395/rewrite-pr5/README.md) `predict`), loaded by path, on the pooled side of
`../ree395/rewrite-pr6/folds.py` (its `pure` variant, each test player left out in turn). The state's own replay is
`../ree395/photo-memory/replay.js` (`modelOf`, `replays`: `core.js` `replayProgress`). `levelfit.py` `predict` gained two
keys of its `side`, each off when absent (the filter is then what it was, to the last digit):

- `vol`: the level's drift learned per player. An object with `q`, the drift added to the level's variance before the
  answer, and `step(surprise, information, variance)`, called after it; `drift.py` `Vol` is Glicko-2's volatility step
  (Glickman 2012, step 5), with one answer or a period of several as the rating period.
- `learn`: a function of the row. An answer it refuses is predicted and moves no part.

A player's learned direction needs no change to the filter: it is the filter's own per-player slope (`slope:`,
REE-474) with another weight, 1 − ρⁿ on a unit answered n times before, which `drift.py` gives through
`levelfit.py`'s `weight`. The same way gives a player's own part per format (`slope:fmt:<format>`). Time away needs
none either: the fall of the level's mean is carried in each row's pooled side, and the variance it adds is read
through `vol` (`Away`).

    node tools/sheetdata/extract.js --plan <last row>          then fetch the plan's ranges through the connector
    node tools/sheetdata/extract.js <raw dir> <extract.json> --names <names.json>
    node tools/studies/ree395/rewrite-pr6/prep.js <extract.json> <export.json>
    node tools/studies/ree395/photo-memory/prep.js <export.json> <export-ob.json>
    python3 tools/studies/ree395/rewrite-pr6/folds.py <export.json> <folds.json>
    python3 tools/studies/ree485/drift.py run <export-ob.json> <folds.json> --part q1|q2|q3|breaks|swing [--jobs n]
    python3 tools/studies/ree485/drift.py sim
    node tools/studies/ree485/engine.js <export-ob.json> <folds.json>
    node tools/studies/ree395/rewrite-pr7/replay.js <export.json> <folds.json> --json <report.json>
    python3 tools/studies/ree485/drift.py q4 <name>=<report.json> ...
    python3 tools/studies/ree485/drift.py --check

**Inputs, private (rules D1, D2, L12).** The Answers tab of the sync sheet, read-only through the Google Sheets
connector by the fixed plan of [`tools/sheetdata/`](../../sheetdata/README.md): columns A, B to O, R to W and Y, from
the tab's first answer. Never read: P, Q, X, the Activity tab. Each answer is linked to its player; players are labels
in memory, and no label is printed or written. The replies, the extract, the exports, the folds, the reports and the
name map stay outside the repository and are deleted after the runs.

- `drift.py run --part q1`: the fixed drifts of each subject under each weighting of the players' losses (answers
  pooled; players equal; the random-effects weights n / (n + c) of DerSimonian and Laird 1986), on every player and
  without each test player; one drift for every subject; each history's own drift on a grid, where its gain falls
  (the start, after a break, on photos seen again, on newly opened units, by format) and what each candidate cause
  measures; right minus expected by the answer's rank on its unit, which gives the answers a unit stays newly opened;
  the counterfactuals C1 to C7 (the drift estimated again without the repeats, without the start, without the newly
  opened units' answers, with the unit's spread or drift searched too, with a learned direction, with a player's own
  part per format, with the player's spread searched); the floor of the level's band each drift gives.
- `drift.py run --part q2`: a level that only never-seen photos move (`learn`), then right minus expected on photos
  seen again against never seen (M1), and by how many distinct observations of the unit the player was shown in their
  previous answers on it (M2).
- `drift.py run --part q3`: the arms on held-out players, every number of an arm estimated on the other players:
  `none`, `served` (today's served drift, nothing estimated), `subject`, `shared`, `shared_re` (`shared` under the
  random-effects weights), `vol`, `vol15` (a rating period of 15 answers), `dir`, `vol+dir`, and `stable` (Pierre's
  model of 2026-12-11 14:24: no drift per answer, a learned direction, and time away that lowers the level and widens
  it, `Away`) and `stable2` (the same with forgetting on two time scales, his words of 14:47: a warm-up decrement
  after a break and a lasting loss on the units known least, `World.away2`). The gate is `levelfit.py`'s (`RULE`, `maxt`, `sign_flip`); the recommendation is `recommend`, the rule
  of the note's 1.6. Beside the gate, the honesty of each arm's uncertainty (`evaluate`): calibration by tenths of
  predicted chance, the level's mean band, and the coverage of forecasts (the filter frozen every 50 answers, the
  number right among the next 50 against the forecast's own 95% interval). And the recall after a break the game
  logged, applied to `none`'s chances.
- `drift.py run --part breaks`: right minus expected on the first answers back after a break, by the break's
  length, the answers since the return and how well the unit is known.
- `drift.py run --part swing` (after q1 and q3, whose record it reads): for each history of 500 answers or more,
  under each way to set the drift, what one miss and one right answer move the level by, the largest fall over 20
  answers, the band, and the last day's answers.
- `drift.py sim` (after q3): made-up players of known level through the filter under each way, with the numbers the
  real log gave: how often the truth is inside the 95% band, the band's width, the error. A simulation of the filter's
  own rules (rule L11), not the rated world.
- `engine.js`: in the state's own replay, each player's loss over a grid of drifts with the photo memory at 0 and at
  today's served spread, and the memory's best spread on the returns at each of three drifts, under three weightings.
- `drift.py q4`: from the computed guess's reports (`rewrite-pr7/replay.js --json`, run from this checkout and from
  REE-478's branch, on the whole histories and on sheet rows 4268 to 11748): the class-rate arm against the state per
  player, the players split by whether they have 100 answers in the window, and the test's power by resampling.
- `results.json`: the record. Aggregates only: one unlabeled entry per test player, in the order of their answer
  counts; `declared` holds the constants fixed before the rows were read.
- `drift.py --check` (standard library only): `RULE` is `levelfit.py`'s; every recorded comparison gives its recorded
  mean, players better and worse, p values and verdict when the gate is applied again to its recorded gains; the
  recommendation is what the rule gives; no player label.

Each run takes the machine slot (rule W24) and has one clock, rule L11's 40 minutes.

Tests: `node --test tools/studies/ree485/drift.test.js` (`test_check.py`: the filter with and without the two keys,
the volatility step, the search, the gate and the rule, the weights, the floor, the power, on made-up players; then
`drift.py --check` on the committed record).

**Limits.** The filter has no photo memory and reads the pooled side without its uncertainty; the replay has both but
reads only the answers with a logged Expected and a scoring record. The numbers of each arm are estimated with the
pooled side held, on players whose answers are already in it. The power's resamples read each test by the normal
approximation of its sign-flip distribution.
