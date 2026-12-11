# REE-495's five follow-ups: the parts the player state lacks, judged on the real log

The tools of the study [docs/reviews/2026-12-11-state-missing-parts.md](../../../docs/reviews/2026-12-11-state-missing-parts.md),
whose section 1 was committed before any row was read (rule L11). The parts come from the audit of what the state
dropped from the Elo engine's knowledge (REE-495, #1919): REE-496 the player's own mix-ups of a pair, REE-497 the sea
slugs' unit difficulty, REE-498 the player's own part below the node asked, REE-499 the recall after a break estimated,
REE-500 a kind as a node. Offline only: nothing here is served, changes the app, writes the sheet or reaches it from a
test (rules D1, L11, L12). **No part is switched on anywhere.**

**One fit, not a second one.** Every figure comes from the offline fit's own code, loaded by path
([`../ree395/rewrite-pr5/levelfit.py`](../ree395/rewrite-pr5/README.md)): the design, Q316's estimator, the held-out
filter (`predict`), `Study`, the forward selection (`select`), step-down max-T and `RULE`, in its `pure` variant (no
practice curve, as the state reads it). `levelfit.py` gained two kinds of factor, each absent from every fit unless a
tool names it (its figures and `params.json` are unchanged: `levelfit.py --check`):

- `own:<key>`: a player's own part at each node a row's `own[<key>]` names, on the player's side. The fit estimates its
  spread on the training players; the held-out filter starts each node at 0 with that spread at its first answer and
  moves it with the same surprise as the level and the unit deviations (`predict`).
- `kind`: a pooled node per unit and kind (`r['kind']`), under the unit.

The shared process noise (Pierre, 2026-12-11 18:21 Manila, «Ok alors» on REE-485's finding: one drift for every subject,
each answer weighing the same) is `parts.py --part noise`'s, read by every other part through the filter's `side.q`.

    node tools/sheetdata/extract.js --plan <last row>          then fetch the plan's ranges through the connector
    node tools/sheetdata/extract.js <raw dir> <extract.json> --names <names.json>
    node tools/studies/ree395/rewrite-pr6/prep.js <extract.json> <export.json>
    node tools/studies/ree395/photo-memory/prep.js <export.json> <export-ob.json>
    node tools/studies/ree495/prep.js <export-ob.json> <export-495.json>
    python3 tools/studies/ree495/parts.py run <export-495.json> --part noise
    python3 tools/studies/ree495/parts.py run <export-495.json> --part recall,kind,seaslug,below,mixups
    python3 tools/studies/ree495/parts.py --check

**Inputs, private (rules D1, D2, L12).** The Answers tab of the sync sheet, read-only through the Google Sheets
connector by the fixed plan of [`tools/sheetdata/`](../../sheetdata/README.md): columns A, B to O, R to W and Y, from the
tab's first answer. Never read: P, Q, X, the Activity tab. Players are P1, P2...; no label is printed or written. The
replies, the extract, the exports, the name map and the run's own results file stay outside the repository and are
deleted after the runs.

- `prep.js`: each row's keys: `own.pair` (each unordered pair of the unit asked and a wrong alternative's unit offered,
  `../ree395/rewrite-pr7/replay.js` `question`), `own.mixed` (those this player already mixed up, either way round),
  `own.species` (the photo's confirmed species when it is below the unit asked), `kind` (a fish photo's judged phase
  under its unit, `analysis.js` `photoMetaFish`), `du` (days since the player's previous answer on the unit) and `R`
  (the recall the game logged in the scoring record).
- `parts.py --part noise`: the one pair of process noises (the level's, the unit's) shared by the subjects, the
  coordinate search of the note's 1.3 on every answer.
- `parts.py --part mixups|seaslug|below|kind`: each family on top of the subject's base (the player side, the formats,
  the levels on in `params.json`), by `levelfit.py`'s `select` and `Study.test_level` with the shared noise.
- `parts.py --part mixups_pooled` (added after the rows were read): the mix-ups family on a base that also holds the
  pooled closeness of each pair (`pair`). Its run of 2026-12-11 stopped at the 40-minute clock before any figure
  (the note's 3.6); nothing of it is recorded.
- `parts.py --part recall`: the base's held-out chances with the recall applied, p' = g + R (p − g), on the answers the
  game scored with a logged recall: none, logged, and estimated (FSRS's curve, its stability from the base's chance of
  knowing, (S0, S1) chosen on the other test players, each predicted by a fit without them and without the test
  player). The gate: estimated against logged.
- `results.json`: the record. Aggregates only: one unlabeled gain per test player, in the order of their answer counts;
  `declared` holds the constants fixed before the rows were read.
- `parts.py --check` (standard library only): `RULE` is `levelfit.py`'s; each family's recorded steps give their
  recorded verdicts when the rule is applied again (`levelfit.py` `check_selection`); each recall comparison gives its
  recorded figures from its gains; no player label.

Each run takes the machine slot (rule W24) and one clock per part, rule L11's 40 minutes. <!-- effort-ok: a run's clock, not an estimate of effort -->

Tests: `node --test tools/studies/ree495/parts.test.js` (`test_parts.py`: the filter with an own part at spread 0 is the
filter without it to the last digit; a made-up player who always misses one pair has that pair's part take the misses;
the recall is FSRS's curve; the gate's reading; then `prep.js` on made-up rows and `parts.py --check` on the committed
record). It lives here, not in `tests/`: run it with the study.

**Limits.** Those of the fit (its README) and the note's 1.6: the filter has no photo memory; the noise is estimated
with every player in; a part's spread is fitted with the other players' answers in it; the recall is applied to the
base's chances and does not weigh the filter's step.
