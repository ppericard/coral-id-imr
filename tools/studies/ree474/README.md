# REE-474: why the player state misses learning, and which part would follow it

The tools of the study [docs/reviews/2026-12-11-learning-in-the-player-state.md](../../../docs/reviews/2026-12-11-learning-in-the-player-state.md),
whose section 1 was committed before any row was read (rule L11). Offline only: nothing here is served, changes the app,
writes the sheet or reaches it from a test (rules D1, L11, L12). **No part is switched on anywhere**: a part that passes
is recorded as passing, and the note says what its switch-on would take.

## Comparing shared and subject-specific priors

The [three-way comparison](https://linear.app/reef-id/issue/REE-474#comment-aa41ec61-4d16-485b-9584-6b5698c7c0d4)
uses the canonical extract and PR 6 export below. Run the following from the repository root, keeping the
inputs and output outside the checkout. The last command uses made-up histories only.

    node tools/studies/ree395/photo-memory/prep.js <export.json> <export-ob.json>
    python3 tools/studies/ree474/compare.py <export-ob.json> <new-report.json>
    python3 tools/studies/ree474/test_compare.py

If the 40-minute limit interrupts a fit, the report keeps the aggregates for fully evaluated players
only. Compare `held_out` with `planned`. An incomplete run reports `the measure cannot tell` and omits
the statistical contrasts for every subject.

Each subject needs five players with at least 100 answers apiece. Hold out a person across all subjects
at once. Compare no growth, a shared starting mean and spread, and a separate pair per subject. Both
growth models update each player's own rate within each subject. See [compare.py](compare.py) for
the paired tests and the separate check on new specimens. This offline comparison precedes the full
replay and the [activation checks](../../../docs/reviews/2026-12-14-learning-term-design.md).

## The test in the app's own engine

[The protocol and the result](../../../docs/reviews/2026-12-22-learning-rate-test.md) of 2026-12-22: a gain from a learning
rate is not shown. Offline only; the export, the fits and the reports stay outside the repository.

**The engine it ran on is not in `main`.** The update with covariances (`cov: 1`) is commit `7d0ef327` of #1984
(`git fetch origin pull/1984/head && git worktree add <folder> 7d0ef327`). On `main`'s engine `margin.js run` without `--arrow`,
`repair.js`, `rehearse.js`, `ratefit.py`, `ratetest.js read` and every `--check` run; `margin.js run --arrow`, `cases.js run`,
`step.js` and `ratetest.js run` stop and say so.

    node tools/studies/ree474/margin.js run [--arrow [--today]] [--jobs n] [--record]       is the margin honest (sections 3, 9.4)
    node tools/studies/ree474/cases.js run [--low level,unit] [--jobs n] [--record]         the update against the full one (7, 8, 9.1)
    node tools/studies/ree474/repair.js; node tools/studies/ree474/step.js                  what would repair it; one answer (6.2, 8.2)
    node tools/studies/ree474/rehearse.js <raw dir>                                         made-up replies of the sheet (9.6)
    python3 tools/studies/ree474/ratefit.py <export-refit.json> <fits.json> [--jobs n]
    node tools/studies/ree474/ratetest.js run <export-refit.json> <fits.json> --report <report.json> [--jobs n]
    node tools/studies/ree474/ratetest.js read <report.json> [--low-short yes|no] [--record]

The export is [../ree395/refit/prep.js](../ree395/refit/README.md)'s. Records, aggregates only: `margin.json`,
`margin-arrow.json`, `cases.json`, `cases-2.json`, `cases-low.json`, their family cells read again after a fault in the
made-up answers (`cases-families.json`, `cases-2-families.json`, `cases-low-families.json`: the note's section 12; the
first by the code of `c481dff4` with that fix alone), `results-rate-first.json` (the first run, whose corals
had lost their growth forms), `results-rate.json`. Each tool's `--check` applies its rule to its records again. Tests:
`margin.test.js`, `ratetest.test.js`, `test_ratefit.py` (numpy and scipy).

## Original study

The model, Q316's estimator, the held-out filter, `RULE`, the forward selection and
step-down max-T are the offline fit's ([`../ree395/rewrite-pr5/levelfit.py`](../ree395/rewrite-pr5/README.md)), loaded
by path. The served curve is the Journey's own (`admin-journey-pure.js` `jLevelGen` on `core.js` `replayProgress`,
under the served model as `../ree395/switchon/levels.js` `stateSetup` builds it). `levelfit.py` gained three things
this tool calls instead of copying, and its own figures and `params.json` are unchanged (`levelfit.py --check`):

- `factor('slope:<count>')` and `weight`: a player's own slope on the log of 1 + a count of their practice (`np`: their
  earlier answers in the subject; `nu`: on the unit). One node per player, weighted by the row's log count.
- `player_side`: the factors the held-out filter starts at 0 and moves with the player's answers.
- `predict(rows, M, facs, side)`: with no `side` the filter is what it was, to the last digit. `side.q` is the two
  process noises (root, unit) a part's variance grows by before each answer that reads it, as `core.js` `stateStep`
  does. `side.trace` receives the filter's own state after each answer. A player's own slopes are filtered like their
  level.

    node tools/sheetdata/extract.js <raw dir> <extract.json> --names <private names.json>
    node tools/studies/ree395/rewrite-pr6/prep.js <extract.json> <export.json>
    node tools/studies/ree474/served.js <export.json> <rows.json> [--json <served.json>] [--long 500]
    python3 tools/studies/ree474/learnfit.py run <rows.json> <report.json> --subject <id> --out tools/studies/ree474/results.json
    python3 tools/studies/ree474/learnfit.py r1 <served.json> tools/studies/ree474/results.json
    python3 tools/studies/ree474/learnfit.py sim tools/studies/ree474/results.json
    python3 tools/studies/ree474/learnfit.py --check [results.json]
    python3 tools/studies/ree474/studyb.py run <rows.json> <report.json> --subject <id> --out tools/studies/ree474/results-b.json
    python3 tools/studies/ree474/studyb.py --check [results-b.json]

**Inputs, private (rules D1, D2, L12).** The Answers tab of the sync sheet, read-only through the Google Sheets
connector by the fixed plan of [../../sheetdata/](../../sheetdata/README.md), turned into its canonical extract outside
the repository and deleted after the runs. **The player is the unit** (REE-481, REE-482): each name a pseudonym P1,
P2..., a player's devices joined, every row from the tab's first answer, never P, Q or X; no label is printed or
written. (The first run, before REE-481, read
devices from row 4268; the note's sections 2 to 9 are that run's, section 10 the re-run's.)

- `served.js`: the rows the fit reads, with what the scoring record logged (`rows.json`, private); and reading R1:
  each long device's served curve at answers 50, 100, 200, 500, 1,000, 1,500, 2,000 and the last: the root's level as
  the Journey shows it, its 95% half-width, the mean of the device's unit parts; where the curve starts and its lowest
  point; and the floor the root's noise gives (`floorOf`: the fixed point of the state's own step for the mean
  information of the device's answers past 500).
- `learnfit.py r1`: copies that report into the record.
- **The scoring record's look-alike mark (`l`) is not a predictor**: `core.js` `scoreAnswer` counts the answer's own
  mix-up before it runs the look-alike test, so the mark holds part of the outcome. `served` reads the logged photo
  difficulty (`d`) alone; `rows.json` keeps the mark (`lk`) for R5's blocks only.
- `learnfit.py run`: one subject per run (one clock each, at rule L11's cap; it takes the machine slot). The gate:
  each family of `PARTS` through `levelfit.py` `select` (`prac`, `grow_u`, `grow_s`; `noise`; `served`). The readings
  beside it: R0, R2, R4a, R4b, R4c, R5 and R6, as the note's sections 1.6 and 1.9 define them. R6 is the filter's own
  certainty, not its accuracy. The two noises of `noise` are the pair that predicts the other players best per answer
  (as `../ree395/rewrite-pr6/replay.js` `noises`): the long players decide them. `noise_p` is the same search with
  each player weighing the same (the note's 1.11), gated as a family of its own. R2 also reads each curve's mean over
  answers 201 to 300 and over the last 100 (`WINDOWS`), and the rise between them; `served.js` the same on the served
  curve.
- `studyb.py`: REE-480, study B's growth model against the no-growth recipe by study B's own rule
  ([../../docs/reviews/2026-12-11-growth-test-study-b.md](../../../docs/reviews/2026-12-11-growth-test-study-b.md),
  section 1): each held-out player's comparator and challenger chosen on the others (noise and spread multipliers, and
  the two slopes on a grid), the growth as `levelfit.py` `predict`'s `side.grow`; the record in `results-b.json`
  (`studyb.py --check`: each gain, the mean, the counts, the p and the verdict again; no label).
- `learnfit.py sim`: reading R7 (the note's 1.10), simulated: players of constant, known level through the fit's own
  filter (`recognise`), asked at the aim or capped at what suits a typical player, at each subject's spreads as the
  record's `base_fit` holds them. When the filter is sure of a level (`known`) against when it is within half a logit
  of it for good (`found`). Written to the record's `simulated` key; the arm `aim_no_unit` and `units` are exploratory.
- `results.json`: the record. Aggregates only. Per subject: the gate's parts (`on`, `why`, `tau`, the pooled slopes,
  the test's figures) and each family's steps as `levelfit.py` keeps them (`[id, spread, the per-player gains at full
  precision, passes]`; a part with no spread has `null`), then the readings, one unlabeled entry per player, in the
  order of their answer counts. `served`: R1, copied from `served.js`'s report.
- `learnfit.py --check` (standard library only): `RULE` is `levelfit.py`'s; each family's recorded steps give the
  recorded verdicts when the rule is applied to them again (`levelfit.py` `replay`); each part's reported summary is
  what its last step gives (`summary_bad`: its verdict and reason, its spread, the players, the gain with its interval,
  the players better and worse, both p values, the log-losses' difference, "leans"); one gain per test player; the
  base is the levels on in `params.json`; no device label. A part's pooled slopes, the folds' noises and the readings
  are not in the steps and are not checked.

Tests, beside the tools: `served.test.js` (`served.js` on made-up players: the curve is the Journey's, the band meets
its floor; `--check` on the committed record and on changed copies: a step, a reported summary or a label changed
alone fails, each for its own reason) and `learnfit.test.js`, tagged slow (with numpy and scipy, `test_check.py`: the
filter without a side is unchanged; planted learning passes the gate and raises the level; nothing passes when nobody
learns; R7's reading of a run, a typical player found at once, an expert sure before right and later when capped).

**Limits.** The first run read devices from row 4268 (a player with several devices, or who played before it, cut into
pieces); the re-run reads players from the first row. The noises are estimated with the
pooled side held, on players whose answers are already in it. A part with pooled slopes only has no spread, so the
fit's spread rule does not apply to it.
