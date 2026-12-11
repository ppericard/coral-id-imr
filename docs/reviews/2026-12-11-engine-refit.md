# Engine refit: the coral specimen, the coral computed guess, the served noise estimated again (REE-478, 2026-12-11)

**Status: section 1 is the plan, committed before any row of the log was read for this refit (rule L11).** The later
sections hold the results and what the PR switches on. Part of REE-395; REE-437, REE-438 and REE-474 bring the three
items together. Written against `origin/main` at `2de12aa1`. No player is named (rule D2): devices stand in for
players and appear only as local labels D1, D2..., never committed.

**Pierre's words this refit carries out.**

- 2026-12-11 09:51 Manila, «ok» to «Je lance les deux ?» (REE-478): this refit and PR 9 in shadow.
- 2026-12-10 06:46, «ok pour ta recommandation» (REE-438): the corals' computed guess at the next refit, class rates only.
- 2026-12-10 06:46 (REE-437's source): the app is still in alpha, so levels are recalculated silently.

**Labels (rule W11).** [measured]: computed on the log by the tools named. [code]: read in the repository.
[inferred]: this note's reading of a measure. [guess]: not checked.

## 1. Declared before reading the log (rule L11)

Nothing below is changed after the rows are read. A departure is named in section 5, where it happens.

### 1.1 The rows

- **Source.** The sync sheet's Answers tab, read-only through the Google Sheets connector, sheet rows 4268 (the first
  with a device) to the tab's last row at the time of reading. The tab's metadata gives 16,225 rows today; the rows read
  are named in section 2.
- **Columns**: B to O, R to W and Y, what `tools/studies/ree395/rewrite-pr6/prep.js` reads. **Never read**: column A
  (Name), P (Typed), Q (Retyped right), X (Rejected tries), the Activity tab, any name column.
- The connector's replies are saved to a private folder outside the repository, read by the loaders, and deleted with
  every extract after the runs. Devices become D1, D2... in memory; no label is committed.
- A test player is a device with at least 100 answers the fit reads in the subject (`levelfit.py` `RULE`); under 5
  test players a subject reads "the measure cannot tell".

### 1.2 What "the refit" is

The served model of each subject (`tools/sync/src/statemodel.gs`, written by `switchon/served.js`) is estimated again
on the rows of section 1.1, by the tools that built it, in their order:

1. `rewrite-pr6/prep.js`, then `photo-memory/prep.js` (what a memory is of);
2. `rewrite-pr6/folds.py`: the pooled side and the player's spreads, fitted on every player and without each test
   player, with the pooled levels `params.json` has on (corals: units and species; fish: units);
3. `rewrite-pr6/replay.js --state`: the build (PR 6's rule: `pure`, `prac` on it, `mem` on that) and the process noises
   (part C below);
4. `photo-memory/replay.js --state`: the corals' memory spread and rate with their noises (the served arm is the
   unshrunk one, Pierre 2026-12-08 07:39, «Ok pour b»), the same weighting as part C;
5. `rewrite-pr7/replay.js --guess`: the guess (part B);
6. `switchon/served.js --fix`.

**Not done again here, and why.**

- **The selection of the pooled levels** (`levelfit.py run`): which levels are on stays as `params.json` records it
  (corals: units and species; fish: units); only their values are estimated again, in step 2. Running the selection
  again on rows that hold the earlier selection's rows would be another repeated look (the status review's D8), and a
  run of `levelfit.py run` drops each subject's time block.
- **The time block** (`params.json` `time`, served as `M.t`): kept as fitted on rows 4268 to 11748. Its own refit
  (`timeprep.js`, `timefit.py run`) is another lane. The served links are all 0, so only its own scale's numbers and the
  corals' `eta` (times the model's k) are read.
- **The first-launch priors and the readers' scale** (`priors.json`): kept. The served models give the three answers
  one root today (REE-458), and the typical level t0 is a reader's number.

### 1.3 Part A: the corals' specimen, on a later cohort only

At the coordinator's word (the independent cross-check of REE-474, study B): #1891's pass and #1905's coral
photo-difficulty pass rest on nearly the same play (4,660 of 4,788 coral answers, 97%). So the specimen is judged
again on **coral rows after 11748 only**, and never on the earlier rows.

- **The gate first.** Before any fit, the coral rows after 11748 are counted per device. With fewer than 5 devices of
  at least 100 such coral answers, the part reads **"cannot tell yet"**, nothing is fitted, the specimen stays off, and
  this note says so. The earlier rows are not used in its place.
- **If the gate holds**, the comparison is:
  - **The item bank, frozen before evaluation**: two models fitted on coral rows 4268 to 11748 only, by the fit's own
    code (`levelfit.py`, `photo-part` keys): the base (player side, formats, units, species) and the base with the
    specimen level `obs`. Their numbers are written to a private file, and its hash is recorded, before any later row is
    predicted.
  - **The evaluation**: each test player of the later rows predicted answer by answer by the fit's held-out filter
    (`levelfit.py` `predict`), their own parts from their earlier answers only, under each frozen model. Nothing is
    fitted on the later rows.
  - **The gain**: the player's mean next-answer log-loss without the specimen minus with it. It passes when the mean
    over the players is positive and the one-sided sign-flip test over them is at 5% (one level, no family).
  - **Per player, three slices reported separately**: answers on a photo the bank rated (shown on rows up to 11748);
    on a new photo of a specimen the bank rated; on a specimen the bank never met.
- **If it fails**, the specimen stays off. If it passes, it is switched on with this refit (the level in `stateKeys`,
  the served model, the corals' rules version).

### 1.4 Part B: the corals' computed guess, class rates only

- **The judge**: `rewrite-pr7/replay.js` on the refit's export and folds, its held-out models built from the refit's
  state files (steps 2 to 4). Its arm `classes` (each pair at its class's rate, `guess.js` mode `classOnly`) against
  `state` (1 / k): each test player's mean next-answer log-loss, state minus classes. **Passes** when that mean is
  positive and the one-sided exact sign-flip p is at most 5% (PR 5's rule for a part).
- **Rows**: the whole of section 1.1. For the corals this is not an independent look: 97% of their rows are those of
  #1851. That is stated, and Pierre's decision of 2026-12-10 rests on #1851's run; this run checks it still holds on
  the refit's models.
- **Served if it passes**: the block `gs` with the class rates and the units' descriptors only (`q0`, `u`; no pair of
  its own), estimated on every device, the corals only. A gate on the script that serves it (rule D4).
- **The fish**: read the same way, reported, **not switched on** (the decision covers the corals; #1851's fish did not
  pass).

### 1.5 Part C: the process noise, estimated again

- **What**: the two process noises (root, unit) of each subject, the pair that gives the other players' next answers
  the lowest log-loss with the pooled side held (`rewrite-pr6/replay.js` `noises`; for the corals with the memory,
  `photo-memory/replay.js` `estimate`). A value, not a part: it is estimated, never set by hand (REE-474's note, section 8).
- **The weighting** (the coordinator's word, from study B): the inner loss is **each player's mean next-answer log-loss,
  then the mean over the players**, so a device of 1,700 answers weighs as one of 100. This is the served value. The
  same search with the loss pooled over answers (the tools' weighting until now) is run on every player and reported
  beside it.
- **The noise's own gate**, beside (PR 6's reading): each test player under their fold's noise against no noise. It
  does not decide the value.
- **Sea slugs**: their model stays the corals' and the fish's pooled (`served.js` `pooledOf`), so their noise follows.

### 1.6 Readings beside the gates (descriptive, no verdict)

- **The band**: the floor of the root's 95% half-width the served noise gives (the fixed point of the state's own step,
  `stateStep`, for the mean information per answer of the subject's test players' answers past their 500th, as REE-474
  read it), in points shown, under the served noise of today and of the refit. No reading takes a player's lowest point
  as a reference: where a level is compared across answers, the windows are answers 1 to 100, 101 to 200, 201 to 500
  and 501 onward, fixed here.
- **The served model's own numbers**, old against new: the root, the spreads, k, the noises, the guess's class rates.
- **Volume of the later coral cohort**: answers, devices, formats.

### 1.7 What each result leads to

- One rules version per subject whose served model changes (rule D5: `RVS`, `FISH_RVS`, `SEASLUG_RVS`, `msg: null`),
  each naming its model's version `sv`, every player replayed silently (rules D6, D8).
- A part that fails stays off, and the PR says so. A subject under the gate keeps its parts as they are.
- One sheet changes file (rule D3) and the gate of rule D4; the sheet's `VERSION` is the integrator's.

### 1.8 Limits known before the run

- The device is not the player; rows before 4268 have no device and are not read.
- The pooled side is fitted on the whole period, the test player left out; the noises are estimated with the pooled side
  held, on players whose answers are already in it.
- The corals have been barely played since row 11748 (REE-474's run: 128 coral answers there, one device): part A is
  expected to read "cannot tell yet" [inferred from committed notes, not from the rows].
- One clock per run, rule L11's 40-minute cap, each under the machine slot (rule W24). A run stopped by the clock reads
  "the measure cannot tell". A run is repeated only for a fault in the tools, named in section 5.

### 1.9 Amendment, declared before any fit: the player is the unit, every row counts (REE-481, REE-482)

Added on 2026-12-11 at about 10:40 Manila, before any fit or replay of this refit ran. Until then the only reading of
the rows was part A's gate count (section 2).

- **Why.** The study tools linked answers by device and left out the rows before the Device column. That was never
  Pierre's rule: rule D2 lets agents read the names, and only what is committed stays anonymous. Pierre, 2026-12-11
  09:57: «On s'en fout de quel appareils ils ont utilise... On a sauvegarde les donnees de tout le monde depuis le
  debut». Then 10:02 and 10:05 (REE-482): one extraction tool for every study.
- **The rows** (in place of section 1.1). The whole Answers tab from row 2 to row 16,225, fetched by the fixed plan of
  `tools/sheetdata/extract.js` (#1908): columns A, B to O, R to W and Y; never P, Q, X, the Activity tab or any other
  name column. Each answer is linked to its player as P1, P2..., and a player's devices are joined. The name map stays in
  a private file outside the repository.
- **The unit** of every gate, fold and weighting of sections 1.3 to 1.5 is the player, not the device. A test player has
  at least 100 answers the fit reads in the subject, wherever they were logged.
- **Part A's later cohort** stays the coral rows after 11748, counted by player. The earlier rows are still never used
  for it.
- Nothing else of sections 1.2 to 1.8 changes.
