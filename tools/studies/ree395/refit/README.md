# REE-478: the refit of the served player state, switched on

The tools of the refit of 2026-12-11 by the recipe Pierre decided that evening. The plan, the results and the
checklist of the agreed engine: [docs/reviews/2026-12-11-engine-refit.md](../../../../docs/reviews/2026-12-11-engine-refit.md),
whose section 7 was committed before the log was read for this run (rule L11). Offline only: nothing here changes the
app, writes the sheet or reaches it from a test (rules D1, L11, L12). **The refit is switched on** since 2026-12-11
(`core.js` `STATE_REFIT`): the sheet serves the models built here.

    node tools/sheetdata/extract.js --plan <last row>          then fetch the plan's ranges through the connector
    node tools/sheetdata/extract.js <raw dir> <extract.json> --names <names.json>
    node tools/studies/ree395/rewrite-pr6/prep.js <extract.json> <export.json>
    node tools/studies/ree395/photo-memory/prep.js <export.json> <export-ob.json>
    node tools/studies/ree395/refit/prep.js <export-ob.json> <export-refit.json>
    python3 tools/studies/ree395/rewrite-pr6/folds.py <export-refit.json> <folds.json> --variants pure,photo,fish:desc,fish:photod --cross [--jobs n]
    node tools/studies/ree395/refit/refit.js run <export-refit.json> <folds.json> --report <report.json> [--jobs n] [--record]
    node tools/studies/ree395/refit/refit.js scale [<export-refit.json>] [--record]
    node tools/studies/ree395/switchon/served.js --fix
    node tools/studies/ree395/refit/refit.js shown <export-refit.json> [--record]
    node tools/studies/ree395/refit/refit.js honest <export-refit.json> <folds.json> <report.json> --out <honest.json> [--record]
    node tools/studies/ree395/refit/refit.js anchor <export-refit.json> [--record]
    node tools/studies/ree395/refit/refit.js --check

**Inputs, private (rules D1, D2, L12).** The canonical extract of the sync sheet's Answers tab
([tools/sheetdata/](../../../sheetdata/README.md)): every row from the first, players as P1, P2..., never P, Q or X.
The extract, the exports, the folds and the report stay outside the repository and are deleted after the run.
**Public inputs**: the content files, `core.js`, `../rewrite-pr5/params.json` (the levels on, the time block),
`../switchon/priors.json`.

## One recipe, no second engine

- `prep.js` adds to each row of the replay's export what the photo parts read, each by its own study's code: the
  photos that describe the question, their node, their centred descriptors.
- `../rewrite-pr6/folds.py` fits PR 5's model on every player and without each test player, in up to four fits: the
  base (`pure`), with the part per photo (`photo`), with the descriptor prior (`desc`), with both (`photod`). With
  `--cross` a subject is also fitted without each test player of another subject who has answers in it, since the
  noises are shared: `refit.js` refuses to predict a player from a fit that saw them (`fitsWithout`).
- `refit.js` is the recipe. Every replay is `core.js` `replayProgress` with `stateOpt`, as the sheet replays a
  player. Every model is assembled by `../switchon/served.js`, the functions that write the served copy. It adds only
  what is new: the numbers searched over the subjects together, the order of the gates, the honesty reading and the
  record.

## What `refit.js` does

1. **The numbers, on the other players.** For each test player left out: the two process noises (level, unit), one
   pair for every subject, are the pair that gives the others' judged answers the lowest next-answer log-loss, the
   corals' and the fish's answers pooled, each answer weighing the same. The corals' photo memory (spread, rate) is
   the pair that predicts the others' coral returns best. The search is the photo memory's (`golden`, each number in
   turn, twice, 0 tried).
2. **Every arm**, the left-out player replayed under their fold's model: the base, each candidate part on top, the
   noise's own readings (none, the subject's own), the build of today's served numbers, today's scorer and the logged
   Expected.
3. **The gates** (`RULE`, `PARTS`, `gatesOf`). A judged player is a test player with 100 judged answers. A part
   passes when the judged players' mean gain is positive and the one-sided exact sign-flip p is at most 5%; two parts
   tested on one base are corrected by Holm. The candidates are the parts Pierre decided, per subject; the fish's
   photo memory and computed guess are read the same way and never served.
4. **The honesty of the band** (`honesty`): every 50 scored answers from the 100th, the state is frozen and the
   number right among the next 50 is forecast with its 95% interval, from `core.js` `statePredict` and `stateValue`.
5. **The served numbers**, on every player, under the build the gates chose (`finalOf`), and the record.
6. **The readers' scale, from the model** (`scale`, `photoRef`, `scaleOf`; the note's sections 17.1 and 18.1). A
   level is the log-odds of a right answer, luck aside, on the subject's median photo in the standard question (one
   photo, four plausible names). `photoRef` reads, for each photo in play, what the model's pooled levels add against
   the player in that question, and takes the median. `state.json` records it per subject (`scale`), and
   `served.js` `typicalOf` serves (the pooled mean minus it) over k as the model's typical level. The same for
   every subject; no player's level enters. Run it after a refit's record and before `served.js --fix`. With an
   export it also reads the draw's own photo ratings against that scale (`ratingsGap`), for information.
7. **The band read again** (`honest`, `honestyWays`; sections 14.2 and 15.2): the same forecasts with the count's
   variance computed four ways, each adding one source of what two answers share (the player's parts, the pooled
   nodes, the memory), on every arm and on the build with one thing taken out at a time. It reads the private
   report's fold numbers and searches nothing.
8. **Four ways of pinning the scale on the players** (`anchor`, `anchorOf`; sections 14.1 and 15.1): a reading of
   2026-12-11, kept as measured. Nothing of it is served (Pierre, 2026-12-11 21:55: the scale is not chosen to keep
   anyone's level).

## The record

- `refit.json`: the rows, the rule, the parts, the numbers (shared, under the base, each subject alone), and per
  subject its judged players, each test with its gains (unlabelled, sorted), the readings, the honesty of the band,
  the band's floors and the model's sizes; `scale` (each subject's median photo, typical level and start, and the
  draw's ratings against it), `shown` (the levels before and after, aggregates), `honest` (per arm and per way: the
  forecasts inside, z², and each source's mean variance) and `anchor` (the four ways, as measured). No player.
- `state.json`: what `served.js` `servedRefit` reads to build `tools/sync/src/staterefit.gs`: each subject's median
  photo (`scale`: its difficulty `ref`, the photos read), and per subject its fit (`model`, `levels`), its photo
  memory (`mem`), its photo level (`photo`: the fit's two levels, each unit's centre, each node's prior mean) and
  its computed guess (`gs`). One node per line.
- `refit.js --check` (no data needed): the rule and the parts are the tool's; each recorded test gives its recorded
  figures and verdict when the rule is applied again to its gains; a part on passed; `state.json` holds exactly the
  parts on, and the median photo the record read, whose typical level is the definition's; the band read again
  gives the run's own reading on its second way; no player label. It does not read the content again: the median
  photo is the content's as it stood at the refit.

## The switch

`core.js` `STATE_REFIT` (in `core/rules.js`), true since 2026-12-11 (Pierre, 21:55): each subject's list ends with
its refit entry, the sheet serves and replays with the model that entry names (`core.js` `stateServing`), and every
player is replayed from the first answer of their log, silently. False: the three entries are in no list and the
sheet serves `STATE_MODEL_`. A rules version a device applied is not taken back: going back is a further entry of
each list that names the model of `STATE_MODEL_` (the note's section 18.5). A new refit: run the tools above, set
each entry's `sv` to its model's version (a new rules version if the refit is to replace one already applied),
`python3 tools/sync_core.py --fix`, and a sheet changes file (rule D3).

Tests: `tests/staterefit.test.js` (the served copy against the record, the refit's own entries, the switch off in a
test only, in the core and in the sheet script, going back by a further entry, a replay made again from the first
answer, the photo records a replay reads, the scale's definition on the served models and on a made-up one, the
gate's arithmetic on made-up players, the honesty reading's question against the replay's own and its four ways, the
four ways of the anchor reading on a made-up player, a run's workers, `--check`). The switch's shared contract (each
subject's rules version in force and the model it names) is `tests/statesrv.test.js`'s.

**Limits.** The note's section 7.9.
