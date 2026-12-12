# Engine refit: one shared drift, the photo parts and the corals' guess, switched on (REE-478, 2026-12-11)

**Status: the refit is switched on in this PR, on Pierre's answer of 2026-12-11 21:55 (section 17). Nothing is
left for him to decide here.** The note has four parts. Sections 7 to 13 are the second run, by the recipe Pierre
decided on the evening of 2026-12-11; its plan (section 7) was committed before the log was read for it
(`5181d2dc`). Sections 14 to 16 are two follow-ups of the same night, declared first (`ab27a2f4`): four ways of
pinning the scale on the players, kept as measured and not served, and why the corals' margin is too sure. Sections
17 and 18 are Pierre's answers, the scale defined from the model (declared first, `08f6074e`) and the switch.
Sections 0 to 6 are the first run, of the morning, kept as they were written: nothing of it is served.

## The second run, in plain words

**Five words, by what they do for a player.** The *drift* is how far the engine lets a level move between two
answers. The *photo memory* is what a player holds of a colony they were shown before. The *part per photo* is how
hard each photo is for everyone, learned from the answers. The *descriptor prior* is where that part starts before
any answer: what the photo's judged ease, judged tags and crop say. The *computed guess* is the chance of a right
answer by luck, worked out from which wrong names were offered.

**What was read.** The whole answer log on 2026-12-11: 16,239 answers of 17 players. A part is judged on the players
with 100 judged answers or more (13 for the corals, 12 for the fish), each predicted by numbers that never saw their
answers. Sea slugs have one such player: nothing can be told for them.

| | Corals | Fish |
| --- | --- | --- |
| The drift, one value for every subject, each answer weighing the same | 0.000347 → **0.000125** | 0.00158 → **0.000125** |
| The margin a long player's level settles at | ±70 → **±60** | ±122 → **±65** |
| The photo memory | **kept**, its size estimated again (0.98 → 0.64) | none (read: it does not help) |
| The part per photo | **passes** (11 players better, 2 worse) | **passes** (9 / 3, on top of the prior) |
| The descriptor prior | not tested: no judged ease yet (REE-386) | **passes** (10 / 2) |
| The computed guess, class rates only | **passes** (10 / 3) | read: does not pass (8 / 4) |
| The refit against the numbers of before | better for 11 players of 13 | better for 10 of 12 |
| Is the margin honest? (95 forecasts in 100 should fall inside) | **89**, too sure (before 90) | **98**, honest |
| Levels shown at the switch, for information | median **−14 points** (−66 to +9) | median **−58 points** (−103 to +34) |
| Where a new player starts, in points | 1114 → **1168** | 1318 → **1255** |

- **Everything that was to be tested passed.** Nothing stayed off for failing its test.
- **The shared drift is not carried by one player**: leaving out any player keeps it between 0.00006 and 0.0002.
- **A level is now defined from the model alone, the same way in every subject**: the log-odds of a right answer,
  luck aside, on the subject's median photo (section 17.1). No player's level enters the scale. The levels shown
  move with it, and that is accepted (Pierre, 21:55: the game is in alpha).
- **Every player's level is recomputed from the first answer of their log** (section 18.4).
- **The corals' margin is still too sure of itself**, as it was. It is not the refit's parts: a coral player's
  results vary from one stretch of play to the next more than the engine holds (section 15.2; REE-506).
- **The draw's photo ratings sit a little off the model's scale** (section 18.3): an open point.
- **What the sheet serves grows from 17 KB to 398 KB** (section 9.6). The fish keep their part per photo (Pierre,
  21:55).
- **It is on.** One constant switched it (sections 10 and 18.5, with the first check after deploy and how to go
  back). Five agreed parts of the engine are still missing, each with its issue (section 12).
**The first run.** Section 1 is its plan, committed
before any row of the log was read for this refit (rule L11, `f970373d`), and amended before any fit (section 1.9,
`1e7e8c05`). Part of REE-395; REE-437, REE-438 and REE-474 bring the three items together. Written against
`origin/main` at `2de12aa1`. No player is named (rule D2): players appear only as local labels P1, P2... (since
section 1.9), the name map in a private file outside the repository.

## 0. Summary [measured unless marked]

| Part | Verdict | Figures |
| --- | --- | --- |
| A. The corals' specimen, on the later cohort | **Cannot tell yet: stays off** | Coral rows after 11748: 128 answers from 1 player, all on the Duel tab. The gate needs 5 players with 100. Nothing was fitted, and the earlier rows were not used in its place |
| B. The corals' computed guess, class rates only | **Does not pass: stays off** | Classes against the state, 14 judged players: +0.0007 nats per answer [−0.0105, +0.0119], 11 better and 3 worse, one-sided p 0.49 |
| C. The process noise, estimated again (players weighing the same) | **Estimated and served; the corals' figure goes to Pierre** | Fish: root 0.00158 → **0.000148** per answer, unit 0.0000097 → 0.00076; the band's floor ±119 → **±66** points. Corals: root 0.000347 → **0.00408**, memory spread 0.98 → **0.02**; the band's floor ±72 → **±156**. Held out, that corals' noise predicts players worse than no noise: 5 better and 9 worse, p 0.035 |

- **The refit itself**: the pooled side and the player's spreads are fitted again on every row from the first. Each
  answer is linked to its player (REE-481): corals 7,517 answers by 19 players (2,729 of them before the Device column),
  fish 8,523 by 13 players. The state beats today's scorer replayed for 11 coral players of 14 (+0.0062, p 0.017) and
  11 fish players of 12 (+0.0254, p 0.001).
- **The two weightings disagree on the corals** (section 3.3). Answers pooled, the corals keep a small noise (0.000235)
  and their memory (0.90), as in the 2026-12-08 run. Each player weighing the same, two players of 15 pull the root's
  noise to 0.004. Without either of the two in the training, the noise is near 0. With each player weighing the same,
  the memory's spread is under 0.15 in every fold (0.98 served today). The declared rule (section 1.5) serves this value. The
  held-out reading goes against its noise, so per rule L11 it goes to Pierre (section 6).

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

## 2. The rows [measured]

The Answers tab, rows 2 to 16,225 (the tab's last row at 09:56 Manila on 2026-12-11), fetched by `tools/sheetdata/`'s
plan. Columns A, B to O, R to W and Y were read; P, Q and X never. 16,224 rows were read and every one has a name. 16 winks are
not quiz questions. There are 19 players on 18 devices.

| | Answers the fit reads | Before the Device column (row 4268) | Players | Test players (100+) | Judged (a logged Expected and a scoring record) |
| --- | --- | --- | --- | --- | --- |
| Corals | 7,517 | 2,729 | 19 | 15 | 5,421 answers of 14 players |
| Fish | 8,523 | 1,536 | 13 | 12 | 8,426 answers of 12 players |
| Sea slugs | 168 | 0 | 2 | 1: the measure cannot tell | |

Linked by device as before (rows from 4268), the same tab gave 11,943 answers from 18 devices: the player link adds
4,265 rows. One coral test player's answers all predate the logged Expected. That player is in every fold and every
training set, and is never judged.

## 3. The parts [measured]

### 3.1 Part A: the specimen, on the later cohort

The coral rows after 11748 hold 128 answers, from 1 player, all on the Duel tab (read first by device, then by player
after section 1.9: the same count). The gate needs 5 players with 100 such answers. **Cannot tell yet**: nothing was
fitted, the item bank was not built, and the specimen stays off. The earlier rows were not used in its place.

### 3.2 Part B: the corals' computed guess, class rates only

`rewrite-pr7/replay.js` on the refit's export and folds. Its held-out models come from the refit's state files. Each
arm is against `state` (1 / k), over the 14 judged test players.

| Arm | Corals: gain [95%], better / worse, one-sided p | Fish (reported, not switched on) |
| --- | --- | --- |
| **classes** (the declared arm) | +0.0007 [−0.0105, +0.0119], 11 / 3, 0.49: **does not pass** | +0.0024 [−0.0022, +0.0070], 7 / 5, 0.14 |
| guess (pairs shrunk toward their class, #1851's arm) | +0.0050 [−0.0049, +0.0150], 12 / 2, 0.16 | +0.0032, 9 / 3, 0.14 |
| pooled (one prior) | +0.0059 [−0.0008, +0.0126], 10 / 4, 0.024 | −0.0009, 8 / 4, 0.53 |

- The class rates on every device: corals look 1, form 0.684, far 0.223 (#1851: 1, 0.62, 0.23); fish look 1, form 1,
  far 0.435.
- **Reading** [inferred]. Most coral players are better with the class rates (11 of 14). But three are worse by more
  than the others gain, so the mean is near 0 and the sign-flip test cannot tell it from chance. On #1851's rows
  (10 players) the same arm gave +0.0058, 7 of 10, p 0.008. The two runs differ in the noise the state carries and in
  the 5 players and 2,729 early rows added. Which of these turns the result was not tested.
- `rewrite-pr7/guess.json` now records this run: the class arm's acceptance and rates (`classes`) beside #1851's
  fields. `switchon/served.js` serves the block only for a subject the decision names (`GUESS_SERVED`: the corals,
  class rates only) and only while that acceptance passes. None does, so no model carries `gs`.

### 3.3 Part C: the process noise

Each subject's noise is estimated on every player and, for the held-out judge, on the others in each fold. Corals:
the photo memory's search, `photo-memory/replay.js`, unshrunk arm. Fish: the same search, which keeps no memory. In
[root noise, unit noise, memory spread, memory rate]:

| | Served today | The refit: each player weighing the same (**served**) | The same search, answers pooled (for the record) |
| --- | --- | --- | --- |
| Corals | 0.000347, 0, 0.984, 0 | **0.00408, 0, 0.0208, 0** | 0.000235, 0, 0.901, 0.000196 |
| Fish | 0.00158, 0.0000097, none | **0.000148, 0.000761, none** | 0.000128, 0.0000123, 0.845, 0 |

PR 6's search without a memory gives corals 0.00397 and 0 by players, and 0.000163 and 0.000816 by answers. For the
fish it gives 0.000148 and 0.000761 by players, and 0.000128 and 0.000608 by answers.

- **The corals' folds**: the root's noise is 0.0036 to 0.0049 in 13 folds of 15. It is 0.000002 and 0 in the two
  folds that leave out P8 and P9. With each player weighing the same, these two players carry the estimate. Answers
  pooled, the long players carry it, and they want almost no noise. P8's right share, in windows fixed in section 1.6:
  92% on answers 1 to 100, 86% on 101 to 200, 78% on 201 to 500, 96% on 501 on (78 answers). P9 has 136 answers.
  That right share is descriptive only: the draw aims every player at the same success (rule L12).
- **The noise's own gate** (PR 6's reading, beside: section 1.5). Each held-out player under their fold's noise,
  against no noise:
  - corals: −0.0019 nats per answer, 5 better and 9 worse, two-sided p 0.035. **The served noise predicts held-out
    players worse.**
  - fish: +0.0001, 8 and 4, p 0.53.
- **The corals' memory.** Each player weighing the same, its spread falls to 0.0208, just over Q316's floor of 0.02:
  k = 1.0001, almost no memory. The shrunk arm keeps nothing (t 0.89). The return of a missed photo is predicted
  4.4 points too high, where the logged Expected is +0.4. The memory's bar (PR 6's note, section 8.3) is missed.
  Answers pooled, the spread is 0.90, as on 2026-12-08.
- **The band's floor** (section 1.6): the root's 95% half-width the state's own step settles at, for the mean
  information per answer of the test players past their 500th answer (corals h 0.094, 6 players; fish 0.106, 6), in
  points shown:

  | | Served today | Refit, players (served) | Answers pooled |
  | --- | --- | --- | --- |
  | Corals | ±72 | **±156** | ±66 |
  | Fish | ±119 | **±66** | ±56 |

### 3.4 The refit's state against today's scorer (PR 6's judge)

| | Players | Log-loss: state, today, logged | Today − state [95%], better / worse, p | Logged − state, p |
| --- | --- | --- | --- | --- |
| Corals (pure build) | 14 | 0.4811, 0.4872, 0.4863 | +0.0062 [+0.0011, +0.0112], 11 / 3, 0.017 | +0.0052, 11 / 3, 0.038 |
| Fish (pure build) | 12 | 0.4006, 0.4260, 0.4199 | +0.0254 [+0.0152, +0.0355], 11 / 1, 0.001 | +0.0193, 11 / 1, 0.002 |

PR 6's build rule keeps `pure` in both subjects:
- corals: the practice curve 0.0000, 7 / 7, p 0.51; the memory level on it +0.0017, 12 / 2, Holm 0.080;
- fish: the practice curve +0.0007, 8 / 4, Holm 0.16.

### 3.5 The model's numbers, old → new

| | c (state scale) | Root spread | Unit spread | k | Noise: root, unit | Memory spread |
| --- | --- | --- | --- | --- | --- | --- |
| Corals | 0.606 → 0.924 | 1.099 → 0.745 | 0.530 → 0.425 | 1.175 → 1.000 | 0.000347, 0 → 0.00408, 0 | 0.984 → 0.021 |
| Fish | 1.570 → 1.402 | 1.204 → 0.831 | 0.660 → 0.464 | 1 → 1 | 0.00158, 0.0000097 → 0.000148, 0.000761 | none |
| Sea slugs (the two pooled) | 1.088 → 1.163 | 1.152 → 0.789 | 0.599 → 0.445 | 1 → 1 | 0.000964 → 0.00211, 0.00038 | none |

The readers' scale (`sc.t0`) and the first-launch priors are kept (section 1.2): a typical player still shows today's
typical level.

## 4. What this PR switches on

- **The refitted models** of the three subjects, `tools/sync/src/statemodel.gs` through `switchon/served.js`, with one
  rules version each, `msg: null`, naming the model (`sv`): `RVS` 21, `FISH_RVS` 14, `SEASLUG_RVS` 10 (rule D5).
- **Not switched on**: the specimen (part A), the computed guess (part B).
- **No gate** (rule D4): no new reply field. A device reads a model only when its rules version names it (`core.js`
  `stateModelOf`), and adopts a replay only with that model (`sync.js` `replayAdopt`). From the merge until the script
  updates itself (rule D3), a device on the new rules holds the earlier model. It scores with the Elo, as a
  device without a model does, and the next replay of its log replaces those answers' steps (rule D9).

## 5. Departures and faults

- **Section 1.9 came after the rows were read**, before any fit: the integrator's word (REE-481), relayed at about
  10:20 Manila. Part A's gate had been counted by device. It was counted again by player, with the same result.
- **A fault in the tools, fixed, the run repeated.** PR 6's judge (`rewrite-pr6/replay.js`) took each test player's
  mean over their judged answers. The coral test player whose answers all predate the logged Expected had none, so a
  NaN entered the build's steps and the noise's gate. The judge now reads the test players with a judged answer
  (`judgedPlayers`), and the replay was run again. The first run's noises were the same to the last digit.
- **The weighting is new to the tools.** `rewrite-pr6/replay.js` `meanLoss` and `--weigh`, used by `noises` and by
  `photo-memory/replay.js` `estimate`. The default stays `answers`, so the earlier runs reproduce.
- One run each, under the machine slot (rule W24) and well inside rule L11's cap: `folds.py`, PR 6's judge (twice:
  the fault above), the memory's judge, the guess's judge.

## 6. For Pierre: the corals' noise and memory [inferred, from section 3.3]

The declared rule serves the corals' noise estimated with each player weighing the same. Two of the 15 coral players
carry that estimate. Held out, it predicts 9 coral players of 14 worse than no noise (p 0.035). It doubles the corals'
band (±72 → ±156), and it removes the photo memory decided on 2026-12-08 («Ok pour b»).

The PR is built as declared. Two other readings are possible:
- (a) serve the declared value, as built;
- (b) keep today's corals' noise and memory, refitting the rest. The answers-pooled search gives almost today's values
  (0.000235, memory 0.90), but that is the weighting the declared rule set aside.

The fish are not in question: both weightings agree there (0.000148 or 0.000128), and their band narrows from ±119 to
±66.

## 7. The second recipe, declared before the log is read again (rule L11)

Written on 2026-12-11 at about 18:45 Manila, against `origin/main` at `11cc3741` with three branches merged in:
`claude/ree481-player-link` (#1908, the extraction tool), `claude/ree485-drift` (#1922, the drift study) and
`claude/ree494-photo-prior` (#1925, the photo part, built switched off). This section is committed before the Answers
tab is fetched for this run. Nothing below is changed after the rows are read. A departure is named in section 11,
where it happens. Sections 1 to 6 stand as the record of the first run; where this section differs, this one holds.

### 7.1 Pierre's decisions this run carries out

All on 2026-12-11, Manila time, unless dated otherwise.

- **One shared drift, each answer weighing the same.** 18:21, «Aaaaah. Ok alors», after the integrator explained
  REE-485's finding (the drift says how fast a person's level changes, which belongs to how people learn and not to
  the subject). This answers section 6: the fit with each player weighing the same is dropped.
- **Who is judged.** 18:17, «oui» to «Pour juger le guess et les éléments suivants, on ne compte que les joueurs ayant
  au moins 100 réponses ?».
- **The corals' photo memory is kept.** 2026-12-08 07:39, «Ok pour b»; REE-485's study confirms the memory is real
  (+4.4 points on photos seen again, 8 players of 12).
- **The photo's prior knowledge comes back into the state.** 15:06 to 15:08, «Je croyais qu'on avait gardé notre a
  priori dans notre nouveau moteur bayesien???» … «oui!». The parts are REE-494's (#1925): for the fish the descriptor
  prior and the part per photo, for the corals the part per photo.
- **The corals' computed guess, class rates only.** 2026-12-10 06:46, «ok pour ta recommandation»: on once it passes.
- **Levels are recalculated silently** while the app is in alpha (2026-12-10).
- **One engine.** 13:36, «Le moteur doit fonctionner pareil partout».

**Words.** The *drift* (process noise) is how far the engine lets a level move between two answers. The *photo memory*
is what a player holds of a colony or a fish they were shown before. The *part per photo* is how hard each photo is
for everyone, learned from the answers. The *descriptor prior* is where that part starts before any answer: what the
photo's judged ease, judged tags and crop say. The *computed guess* is the chance of a right answer by luck, worked
out from which wrong names were offered.

### 7.2 The rows

- The whole Answers tab from row 2 to its last row when fetched, by the fixed plan of `tools/sheetdata/extract.js`:
  columns A, B to O, R to W and Y. **Never read**: P (Typed), Q (Retyped right), X (Rejected tries), the Activity tab.
- Each answer is linked to its player (P1, P2...), a player's devices joined. Rows of a device never signed in and of
  a deleted account are dropped by the extract, with their counts (this is the correction REE-478 asked for after the
  first run).
- The replies, the extract, the exports, the folds, the reports and the name map stay in a private folder outside the
  repository and are deleted after the runs.

### 7.3 The players

- **A test player** has at least 100 answers the fit reads in the subject (`levelfit.py` `RULE`). Each is left out in
  turn: no number that predicts their answers has seen them.
- **A judged answer** is one the state's replay scores (a logged Expected and a scoring record) on a format the fit
  reads or on a Find the X: the rows of the computed guess's judge (`rewrite-pr7/replay.js` `judgedRow`).
- **A judged player** is a test player with at least 100 judged answers (7.1). Every gate below reads the judged
  players only. Under 5 judged players a subject reads "the measure cannot tell".

### 7.4 The pooled side

`rewrite-pr6/folds.py`, PR 5's model and estimator, on every player and without each test player. The pooled levels on
stay as `params.json` records them (corals: units and species; fish: units): the selection is not run again (section
1.2). The practice curve stays out: the first run judged it this morning on these rows and kept the build without it
(section 3.4), and judging it again would be one more look at the same rows.

Four fits per subject at most, for the gates of 7.6:

| Fit | Levels beside the base |
| --- | --- |
| `pure` | none |
| `photo` | the part per photo shown (step 3's `photo` level) |
| `desc` | the descriptor prior alone (REE-494's regression part), fish only |
| `photod` | both, fish only |

The corals' descriptors (view, quality, crop) did not pass REE-494's gate today on the same rows, and their photos
have no judged ease yet (REE-386). They are not fitted again. The sea slugs have one test player.

### 7.5 The numbers estimated in the state's own replay

Every replay here runs the served form: `core.js` `replayProgress` with `stateOpt`, the subject's photo records, the
pooled side read as served, the model assembled by `switchon/served.js`. This is how the sheet replays a player. The
first run's judge let a test player's answers move the pooled side; a device never does.

- **The two process noises (level, unit), shared by every subject.** The pair that gives the lowest next-answer
  log-loss over the judged answers of the corals' and the fish's players together, each answer weighing the same,
  each subject under its own model, the pooled side held. The search is `rewrite-pr6/replay.js` `noises`' (a
  golden section on log10 from 10⁻⁶ to 1, each in turn, twice, 0 tried too).
- **The corals' photo memory (spread, rate)**, the arm without the shrinkage (Pierre's «Ok pour b»): the pair that
  predicts the corals' returns best (answers that show an observation the player had met), each answer weighing the
  same, searched with the two noises as `photo-memory/replay.js` `estimate` does.
- **For a gate**, these numbers are estimated on the other players: for a test player of a subject, every answer of
  that player is left out, in both subjects. They are estimated under the base fit (`pure`) and held for every arm of
  that player, so a gain is the part's own.
- **For the served models**, they are estimated on every player, under the build the gates chose.
- **The sea slugs** keep the corals' and the fish's pooled (`served.js` `pooledOf`); the shared noises are theirs too.

### 7.6 The parts and their gates

**The rule, for every part** (PR 5's for a part): the gain is a judged player's mean next-answer log-loss without the
part minus with it, on their judged answers. A part passes when the mean gain over the judged players is positive and
the one-sided exact sign-flip test over them is at 5%. Two parts tested on the same base are corrected by Holm. A part
that fails stays off.

**The candidates are the parts Pierre decided (7.1), per subject, in this order:**

| Subject | Base | Then, each on top of what is on |
| --- | --- | --- |
| Corals | `pure`, the shared noises, the photo memory (kept by decision: its figures are reported, its gate does not switch it) | 1. the part per photo (`photo` against `pure`). 2. the computed guess, class rates only, estimated on the others (`rewrite-pr7/guess.js`, mode `classOnly`) |
| Fish | `pure`, the shared noises | 1. the part per photo and the descriptor prior, by forward selection as REE-494 ran it: both tested on the base (Holm), the passing one with the smaller p goes on, the other is tested on top of it |
| Sea slugs | the two others pooled | nothing can be told with one test player |

**Read the same way, reported, not served** (no decision covers them): the fish's photo memory and the fish's
computed guess. If one passes, it goes to Pierre as a question.

**The noise is a value, not a part.** Its own reading is reported beside: each judged player under the shared noises
against no noise, and against the noises of their own subject alone.

**The build against today's scorer** (PR 6's judge: the frozen baseline `v1`, and the logged Expected), per judged
player, reported.

### 7.7 The readings beside the gates (descriptive, no verdict)

- **The band's floor**, as section 1.6: the 95% half-width the level settles at under a noise, in points shown, for
  the mean information per answer of the judged players past their 500th answer. Under today's served noise, the
  first run's and this run's.
- **Is the band honest?** REE-485's reading, in the state's own replay: every 50 scored answers from the 100th, a
  judged player's state is frozen and the number right among their next 50 scored answers is forecast with its 95%
  interval. Each answer's chance and its uncertainty come from `core.js` `statePredict`; what two answers share comes
  from the player's parts both read (`stateValue`), with the drift to come added. Reported: the share of forecasts
  inside and the mean squared z (1 for an honest band), for the corals and the fish, under today's served numbers on
  the same pooled side and under the refit's build.
- **The models' numbers**, today's against the refit's, and the size of the reply that serves them.

### 7.8 What each result leads to

- **Everything is built switched off.** The sheet keeps serving today's models. The refit's models, with the parts
  that passed, are written beside them. One switch turns them on: it appends one rules version per subject naming its
  refit model (`RVS`, `FISH_RVS`, `SEASLUG_RVS`, `msg: null`; rule D5), and the sheet then serves the model each
  subject's rules name. "Switch the refit on" goes to Pierre with the figures.
- One sheet changes file (rule D3); the sheet's `VERSION` is the integrator's.
- A checklist of every element of the agreed engine (the synthesis of 2026-12-05, sections 6.3 and 6.4 and the
  choices it marks "Taken"): built and on, built and off, deferred, or missing with its issue.

### 7.9 Limits known before the run

- **Not an independent look.** These rows were read this morning by the first run, by REE-485's study and by
  REE-494's. This run applies a recipe decided on their results. Its gates are a confirmation on known ground. The
  next answers are the fresh proof.
- The state's replay scores only the answers with a logged Expected and a scoring record: the corals' first weeks are
  outside it (about 1,964 answers, REE-485).
- The pooled side is fitted on the whole period. The noises and the memory are estimated with the pooled side held.
- The descriptors are read from today's content files, not those of the day of each answer.
- The honesty reading leaves out what two answers share through the pooled side's own uncertainty, and a memory moved
  inside a block of 50.
- One clock per run, rule L11's 40-minute cap, each under the machine slot (rule W24). A run stopped by the clock
  reads "the measure cannot tell". A run is repeated only for a fault in the tools, named in section 11.

## 8. The rows of the second run [measured]

The Answers tab, rows 2 to 16,343 (its last row at 18:43 Manila on 2026-12-11, the same as at 15:10), by the plan of
`tools/sheetdata/extract.js`. Columns A, B to O, R to W and Y were read; P, Q and X never.

- The extract: 16,342 rows read, 16,255 kept. 87 are rows of devices that never signed in, dropped. 17 players.
- The export: 16,239 quiz answers (16 winks left out).

| | Answers | Players | Test players (100 answers the fit reads) | Judged players (100 judged answers) | Their judged answers |
| --- | --- | --- | --- | --- | --- |
| Corals | 7,430 | 17 | 15 | 13 | 5,370 |
| Fish | 8,641 | 13 | 12 | 12 | 8,544 |
| Sea slugs | 168 | 2 | 1 | the measure cannot tell | |

The first run read 19 coral players: two were devices that never signed in (87 rows), which the extract now drops.

## 9. The results [measured]

Gains are nats per answer: a judged player's mean next-answer log-loss without the part minus with it, then the mean
over the judged players. "Better / worse" counts players. p is the one-sided exact sign-flip p over them. The
intervals are 95%, Student's t. Every player is predicted by numbers that never saw their answers (section 7.5).

### 9.1 The numbers

| | Served today | This run, on every player (**in the refit's models**) | Without each judged player in turn |
| --- | --- | --- | --- |
| The level's noise, every subject | corals 0.000347, fish 0.00158 | **0.000125** | 0.000064 to 0.000198 |
| The unit's noise, every subject | corals 0, fish 0.0000097 | **0.000206** | 0 to 0.00128 |
| The corals' photo memory: spread, rate | 0.984, 0 | **0.643, 0.000378** | under the base: 0.73 to 1.06, 0 to 0.0005 |

- **The shared value is not carried by one player.** Leaving out any judged player keeps the level's noise between
  0.00006 and 0.0002. Each subject alone gives 0.00013 (corals) and 0.00012 (fish).
- **The memory's spread is smaller beside the part per photo.** Under the base it is 0.894. With each photo's own
  difficulty in the model it is 0.643: part of what the memory held was the photo being easy for everyone.
- **The noise is a value, and predicts as well as none.** Shared against none: corals −0.00024 (6 better, 7 worse,
  p 0.68), fish +0.00019 (9 / 3, p 0.029). Shared against each subject's own: corals +0.00027 (8 / 5, p 0.058), fish
  +0.00003 (8 / 4, p 0.068). No difference a player would feel.

### 9.2 The gates

**Corals** (base: the fit without a practice curve, the shared noises, the photo memory; 13 judged players).

| Part | Tested on top of | Gain [95%] | Better / worse | p | Verdict |
| --- | --- | --- | --- | --- | --- |
| The part per photo | the base | +0.00291 [+0.00076, +0.00506] | 11 / 2 | 0.0018 | **passes** |
| The computed guess, class rates only | the base with the part per photo | +0.00609 [+0.00276, +0.00943] | 10 / 3 | 0.0020 | **passes** |

- **The guess passes under the 100-answer rule**, as REE-485's study expected (it read +0.0062, 11 / 2 under today's
  served state). Its class rates on every player: a look-alike is never ruled out (1), a name of the same growth form
  0.69, a far name 0.23.
- **The photo memory, kept by decision** (its figures; no gate switches it). Overall the base with the memory
  against without: −0.00047 [−0.00395, +0.00301], 8 better and 5 worse, p 0.59. On the returns alone: −0.0021, 6 / 4
  among the 10 players with 10 returns. On the 427 answers that show a photo the player missed the last time: the
  players are 5.4 points under the estimate without the memory and 1.3 points under with it (the Expected the game
  logged: 0.2 over). So it still does what it was approved for on 2026-12-08, repairing the return of a missed
  photo, and it still does not improve the overall prediction.

**Fish** (base: the same fit, the shared noises; 12 judged players). The two parts were tested on the base together
(Holm), then the second on top of the first.

| Part | Tested on top of | Gain [95%] | Better / worse | p (Holm) | Verdict |
| --- | --- | --- | --- | --- | --- |
| The descriptor prior | the base | +0.00037 [+0.00009, +0.00065] | 10 / 2 | 0.0039 (0.0078) | **passes**, on first |
| The part per photo | the base | +0.00035 [+0.00008, +0.00062] | 9 / 3 | 0.0098 (0.0098) | passes |
| The part per photo | the base with the prior | +0.00030 [+0.00005, +0.00056] | 9 / 3 | 0.0149 | **passes** |

- **Both parts are small**: together 0.0007 nats, a sixth of one percent of the prediction error. They pass because
  most players go the same way.
- The judged ease weighs 0.044 logit a point beside the tags (the Elo engine used 0.3).
- **Read the same way, not served** (no decision covers them):
  - the fish's computed guess, class rates, on top of the build: +0.00242 [−0.00216, +0.00700], 8 / 4, p 0.14. It
    does not pass.
  - the fish's photo memory: −0.00085, 3 better and 8 worse, p 0.97. No.

**Sea slugs**: one test player. Nothing can be told. Their model stays the two others pooled.

### 9.3 The builds against today's scorer and today's numbers

| | Corals (13 players) | Fish (12 players) |
| --- | --- | --- |
| Mean log-loss: today's scorer, the Expected logged, the refit | 0.4715, 0.4707, **0.4567** | 0.4269, 0.4211, **0.4020** |
| Today's scorer minus the refit | +0.0148 [+0.0075, +0.0221], 11 / 2, p 0.0009 | +0.0249 [+0.0145, +0.0353], 11 / 1, p 0.0005 |
| The Expected logged minus the refit | +0.0139, 11 / 2, p 0.0022 | +0.0191, 11 / 1, p 0.0010 |
| Today's served numbers on the same pooled side, minus the refit | +0.0087 [+0.0043, +0.0130], 11 / 2, p 0.0009 | +0.0010 [+0.0003, +0.0017], 10 / 2, p 0.007 |

### 9.4 The band

**Its floor** (section 7.7; the mean information of an answer past a player's 500th: corals 0.099, fish 0.094, six
players each), in points shown:

| | Today's served noise | The first run | This run |
| --- | --- | --- | --- |
| Corals | ±70 | ±156 | **±60** |
| Fish | ±122 | ±66 | **±65** |

**Is it honest?** Forecasts of the next 50 scored answers, the state frozen. An honest band has 95% of them inside
and a mean squared z of 1.

| | Corals: inside, z² (108 forecasts) | Fish: inside, z² (140 forecasts) |
| --- | --- | --- |
| Today's served numbers on the same pooled side | 97 = 89.8%, 1.47 | 137 = 97.9%, 0.71 |
| The base with the shared noises | 96 = 88.9%, 1.56 | 136 = 97.1%, 0.92 |
| The refit's build | **94 = 87.0%, 1.60** | **137 = 97.9%, 0.95** |

- **The fish's band is honest and no longer wider than it needs.** z² goes from 0.71 to 0.95.
- **The corals' band stays too sure, a little more than today**: 87% of the forecasts inside where it says 95%
  (today's numbers: 90%). The part per photo does not repair it; the computed guess takes two forecasts out. REE-485
  found the same with every drift it tried. What is missing for the corals is not found yet [inferred]. With 108
  forecasts, 87% is about 4 standard errors under 95% [arithmetic; a player's forecasts are not independent].
- **Read again in section 15.2**, with what two answers share through the pooled side counted: 88.9% for the
  corals' build, 89.8% under today's numbers.

### 9.5 The levels players would see at the switch

**This section is the build as it first stood.** The corals' scale has since been pinned on the present levels, and
their median change is 0: section 15.1.

Each player with 200 answers in a subject (a level shows from 200), replayed under today's served model and under
the refit's, as the sheet replays them. Neither replay reads the first-launch answers.

| | Players shown a level | Median level: today, refit | Change: median, lowest, highest | Moving by 50 points or more | Mean band: today, refit |
| --- | --- | --- | --- | --- | --- |
| Corals | 10 | 1135, 1068 | **−67**, −119, −44 | 9 | ±76, ±68 |
| Fish | 10 | 1278, 1279 | +5, −40, +97 | 3 | ±127, ±72 |
| Sea slugs | 0 | | | | |

- **Every coral player's level reads lower**, by 44 to 119 points. This is where the scale is pinned, not ten
  players getting worse [inferred]. The level shown is counted from the model's pooled mean, which reads as the
  typical level of 2026-12-08 (section 1.2: kept). The refit's pooled mean is fitted on whole histories, first weeks
  included, and sits about 0.3 logit higher against the long players' present levels than the fit of rows 4268 to
  11748 did. Taking one part out at a time [measured with a throwaway script, the same reading]: the refit without the
  guess and the photo level moves the corals' median by −51; the guess adds −25 (it gives more of a right answer to
  luck, and the pooled side was fitted with the old guess); the part per photo gives back 10; the memory 6.
- **The fish's median does not move**; their band is nearly halved.
- **What follows for play** [inferred, not measured]: the draw aims a photo with the level on this scale. A level
  that reads lower gets slightly easier photos at first, and rises again as the player answers them.
- **The other way to pin the scale** would keep the long players' levels where they are, and start a new player
  0.4 logit higher against the photos, which makes a beginner's first questions harder. It was not built at first.
  It is now, after it was measured against real beginners: section 15.1.

### 9.6 The size of what the sheet serves

| | Today | The refit |
| --- | --- | --- |
| Corals' model | 10 KB | 102 KB (1,772 photo nodes, the guess's units) |
| Fish's model | 7 KB | 295 KB (5,954 photo nodes, 25 weights, a centre for each of 1,623 units) |
| The `?stm=1` reply, the three models | 17 KB | 398 KB |
| The sheet script (`Code.gs`) | 1.13 MB | 1.53 MB (it holds both tables) |

The app asks for the models at each load and keeps them on the device. Only 57 of the fish's nodes stood 0.1 logit
from their prior in REE-494's run; serving the fish's prior without its nodes would be 55 KB, and was not
tested as a build of its own here. What the fish would lose: section 15.3.

## 10. What is built, and the one switch

**It was built switched off, and is switched on since Pierre's answer of 21:55** (sections 17 and 18.5). The models
of before stay in the script, byte for byte (`tools/sync/src/statemodel.gs`), beside the refit's.

- **The refit's models** are a second table in the sheet script, `STATE_REFIT_` (`tools/sync/src/staterefit.gs`),
  built by `switchon/served.js` `servedRefit` from the record `tools/studies/ree395/refit/state.json`, by the same
  functions that build today's. With the scale of section 18.1: corals `mc0ie9o`, fish `mv4nwml`, sea slugs
  `m15bz5iv`.
- **What each carries.**

  | | Corals | Fish | Sea slugs |
  | --- | --- | --- | --- |
  | The pooled side, refitted on whole histories | formats, 45 units, 131 species | formats (new: below), 93 units | the two others pooled, no node |
  | The shared noises | yes | yes | yes |
  | Photo memory | kept (0.643, fading at 0.00038 an answer) | none | none |
  | The part per photo | 1,772 nodes | 5,954 nodes | none |
  | The descriptor prior | none (no judged ease yet) | the ease, the seven tags, the crop: 25 weights | none |
  | The computed guess, class rates | yes | no (read: does not pass) | no |
  | First-launch priors, the time block | each answer at the model's own mean; the block as today | the same | the same |
  | The readers' typical level, from the model (section 18.1) | 0.8375 (before 0.5712) | 1.2767 (before 1.591) | 1.1654 (before 0.6328) |

- **The fish's format level is new in their model.** The formats are a part of every fit (PR 5), served when their
  spread is above the boundary (PR 6's rule). On rows 4268 to 11748 the fish's was 0.006; on whole histories it is
  0.23, so the refit's fish model carries it, as the corals' does. It is on both sides of every gate above and was
  not gated by itself.
- **The switch is one constant**, `core.js` `STATE_REFIT` (`core/rules.js`), true since section 18.5. The refit's
  three rules versions are written beside it (`STATE_REFIT_RVS`: `RVS` 21, `FISH_RVS` 14, `SEASLUG_RVS` 10,
  `msg: null`, each naming its model, rule D5). False, they are in no list. True, each is the last entry of its
  subject's list. The sheet then
  serves, subject by subject, the model its rules in force name (`stateServing`, `Code.gs` `stmNow_`), and replays
  every player under it at their next sign-in, load or save; its 15-minute trigger warms the boards (rules D6, D8).
  This is the existing switch of the served model, a rules version that names its model. The constant only decides
  whether the prepared entries are in the lists.
- **To switch on**: set the constant, run `python3 tools/sync_core.py --fix`, add the sheet changes file, set each
  entry's `at` to the day. The integrator assigns the sheet's `VERSION`.
- **No gate** (rule D4): no new reply field. A device reads a model only when its rules version names it (`core.js`
  `stateModelOf`). Between the merge of the switch and the script's own update (rule D3's delay), a device on the
  new rules is served today's model, scores with the Elo, and the next replay of its log replaces those steps (rule
  D9). An app whose copy of the core is older has no such rules version and keeps today's model.
- **The photo records a replay reads** (`core.js` `statePmFiles`, `statePhotoMapFor`; `Code.gs` `statePm_`). The
  sheet's replay of a tree subject read its units file, which holds no photo record. Under a model that starts a
  photo from its descriptors it now reads the subject's game file too, so the sheet reads the judged ease and tags
  that the game's own question reads. Under any other model it reads and caches what it did.

## 11. Departures from the declaration, and faults

- **Two test players were run alone before the run**, to find faults in the new tool: one fish history of 103
  answers and one coral history of 578. Their figures were seen. Nothing of the recipe, the rule or the parts was
  changed after them. Two things in the tool were changed after them, neither for a figure: the next two items.
- **The honesty reading counts a unit's drift between two answers on that unit.** Codex's finding on the same
  reading in `drift.py` (#1922) was applied to this run's reading before the run.
- **A fish photo's observation is read as every reader of the game file reads it** (`core.js` `treeGameRead`). It
  changes a memory's key only; the fish carry no memory.
- **Two readings were added after the run, descriptive**: the levels players would see (section 9.5), with one part
  taken out at a time, and the sizes (section 9.6, declared in 7.7 only as "the size of the reply").
- **A fault in the first run, found here: the first-launch priors.** The first run's models kept the earlier fit's
  two numbers (the pooled mean and the root's spread of 2026-12-08) as each first-launch answer's start, under a model
  whose own mean and spread had moved. A coral player who had answered the first-launch question would have started
  0.32 logit under the pooled mean, with twice the variance. `served.js` `prOf` now reads the two numbers from the
  model being built while the recorded answers' means keep nothing (every run so far). Today's models are unchanged
  by it.
- **A fault in #1925's build, found here: a level's centres were not renamed with its units** (`core.js`
  `stateModelsAsk`). A replay whose rows spell a unit another way would have read every centre as 0. No served model
  carried a centre.
- **The sheet's replay of a fish read no photo record** (section 10). No served model read one for the fish.
- **The corals' judged ease** (the coordinator's word during the run, after the rows were read): REE-386's pass has
  judged 390 coral photos so far (#1929). They cover 1,691 of the 7,430 coral answers (314 of the 1,668 coral photos
  of the log); 6 players have 100 such answers. Counted only: no answer was read against an ease. The corals'
  descriptor prior is tested once the pass is complete.
- **A player left out of one subject and not of the other** (Codex on #1911, after the run). The shared noises are
  estimated for a test player on both subjects. A test player of one subject with fewer than 100 answers in the other
  had no fit of that other subject without them, so their few answers there would have stayed in it. On this log no
  player is in that case (counted: none of the 15 coral and 12 fish test players has 1 to 99 answers in the other
  subject), so every figure here is held out as section 7.5 declares. The tools now close the case: `folds.py
  --cross` fits it, and `refit.js` refuses a player with answers in a fit and no fold of it.
- **The runs.** The folds once (15 coral and 12 fish test players, four fits at most each). The refit once: 27 test
  players over three workers, then the numbers on every player, under the machine slot and inside rule L11's cap. No
  run was repeated.

## 12. The agreed engine, element by element

The agreed engine is the reference model's synthesis of 2026-12-05
([2026-12-05-engine-reference-model-synthesis.md](2026-12-05-engine-reference-model-synthesis.md)): its section 6.3
(the chance of each step), its section 6.4 (the response) and the choices its section 6.9 marks "Taken". Each element
has one state:

- **on**: built and in play today;
- **off, in the refit**: built, passed its gate, and in the refit's models, which wait for the switch (section 10);
- **off**: built or tested, and not in the refit, with why;
- **deferred**: not built, by a decision named;
- **missing**: agreed, not built, with its issue.

Read in the code of this branch and in the audit of REE-495 (#1919). Pierre's words for a deferral are quoted where
this run read them; elsewhere the decision is named as the audit records it, and his words were not read again here.

### 12.1 Section 6.3, the chance of each step

| Element of the synthesis | State | Where, and why |
| --- | --- | --- |
| Θ_p: what the player knows, a part per node of the lineage, each around its parent | **on** for the level, the unit a unit starts from and the unit asked | `core.js` `stateParts`, since 2026-12-08 |
| The player's own part below the node asked (a species unlike its genus, for this player) | **missing** | REE-498 |
| β_n: how hard a unit is | **on** (corals 45 nodes, fish 76); refitted values **off, in the refit** | `M.b` `unit` |
| β_n for the sea slugs' units | **missing** | REE-497. Their model is the corals' and the fish's pooled, no node |
| β_n: the species under the unit | **on** for the corals; **off** for the fish | The fish's did not pass PR 5's gate (p 0.16) nor step 3's (0.22) |
| β_n: the ranks above the unit, the hand-made groups | **off** | Tested by PR 5 and step 3: no level passed. Read again at a refit of the levels |
| β_o: the specimen | **off** | It passed on rows 4268 to 11748 (#1891). On the later cohort it cannot tell yet (section 3.1). This refit carries the part per photo instead (Pierre, 2026-12-11 15:06 to 15:08; REE-494) |
| β_x: the part per photo, learned from the answers (ε_x) | **off, in the refit** for the corals and the fish; sea slugs cannot tell | `M.b` `photo`, one node per photo or set of photos shown. Section 9.2 |
| ω·z̃(x): the photo's descriptors as the prior of that part | **off, in the refit** for the fish | `statePrior`: the judged ease, the seven judged tags, the crop, centred on the unit. Section 9.2 |
| The same for the corals | **deferred** to their judged ease | Their view, quality and crop did not pass REE-494's gate. Their ease is being judged (REE-386; section 11). The test runs once the pass is complete |
| The same for the sea slugs | **off**: cannot tell | One test player. Their photos carry every descriptor |
| ω hung from the tree (a weight per node, Δω) | **missing**, no issue found | One set of weights per subject (REE-494's form) |
| Several photos: the most legible one (the least difficult of the photos shown) | **off**, built another way | A set shown together is one node of its own (step 3, after Codex on #1820) |
| κ(c): how close a node is to its siblings, as a difficulty of the step | **deferred** with the steps | REE-362 |
| μ_p(o): the memory of a specimen, its lasting part | **on** for the corals, kept in the refit; **off** for the fish | `M.p.photo`. Pierre, 2026-12-08 07:39, «Ok pour b». The fish's was read here and does not pass |
| μ_p(o): its short-lived part | **deferred** | The record of 2026-12-08: almost no return of the log comes within 10 answers |
| φ_f: the residual of the response procedure | **on** for the corals; **off, in the refit** for the fish | `M.b` `fmt` (section 10) |
| R: the recall after a break | **on**, with set constants | Its numbers are FSRS's, not estimated: REE-499 |
| ι: the ceiling of a photo | **deferred** | The synthesis, section 11: it must earn its place before it is built. 1 by structure |

### 12.2 Section 6.4, the response

| Element of the synthesis | State | Where, and why |
| --- | --- | --- |
| One step: P = g + (1 − g) · R · σ(η) | **on** | `stateChance` |
| The steps along the tree (a question's forks multiplied) | **deferred** | Sums first, the steps with the first format that has several (the synthesis's fork B (a), as the audit records it). REE-362 |
| G: the guess computed from the alternatives shown | **off, in the refit** for the corals; **off** for the fish | `stateGuess`, `M.gs`. Pierre, 2026-12-10 06:46, «ok pour ta recommandation»: the corals', class rates only. The fish's was read here and does not pass |
| The pair's own pooled part ς(a, b) | **off** | Built (`M.gs.q`, #1851). The decision of 2026-12-10 serves the class rates only |
| The player's own part of a pair ς_p(a, b): their mix-ups | **missing** | REE-496 |
| One pooled part per fork, read on both sides | **deferred** with the steps | REE-362 |
| t: the chance of being taken in | **deferred** | 0 by structure; a hypothesis of the synthesis |
| Several stimuli (the compound formats) | **deferred** | REE-362 |
| A kind (life stage, sex, phase) as a node (sections 5 and 6.1) | **missing** | REE-500 |

### 12.3 The choices marked "Taken" (section 6.9)

| Choice | State | Where, and why |
| --- | --- | --- |
| The blend with the parent | **on** | Every part is a deviation from its parent and takes its share of one surprise (`stateStep`). Not checked here against the synthesis's finding 4 |
| Descriptors as item covariates | **off, in the refit** for the fish | The rows of ω·z̃(x) above |
| The value as expected information | **off**: in shadow | `stateValue`; the value draw runs in shadow (#1907, REE-479) |
| Reference questions by design | **missing**, no issue of its own found | Not built. REE-479 and REE-492 carry the draw; neither names them |

### 12.4 What the checklist says

- **Brought back by this refit, waiting for the switch**: the photo's own difficulty (corals, fish), its descriptor
  prior (fish), the computed guess (corals), the format level (fish).
- **Missing, each with its issue**: the player's own mix-ups (REE-496), the sea slugs' units (REE-497), the part
  below the node asked (REE-498), the recall from the data (REE-499), a kind as a node (REE-500). Another agent tests
  these five on the log tonight. They are missing today too: the refit neither adds nor removes them.
- **Missing, with no issue found**: the descriptors' weights hung from the tree, and the reference questions by
  design. For the integrator.
- **Waiting on content**: the corals' descriptor prior, on their judged ease (REE-386).

## 13. For Pierre: switch the refit on?

**Answered by Pierre on 2026-12-11 at 21:55** (section 17): yes to the switch; the fish keep their nodes; the
scale is not to be pinned on the players' levels but defined from the model; the session part of the corals' margin
is REE-506. What follows is the question as it was put to him, kept as written. Its figures on the levels shown are
those of the scale that was undone: the ones in force are in section 18.2.

**The question.** The refit is built and switched off. One change switches it on for the corals, the fish and the
sea slugs together.

**What it changes for players, in plain words.**

- **A few misses no longer sink a settled level.** What the engine allows a level to move between two answers is
  about a third of today's for the corals, and a thirteenth for the fish. For the players who see a level, the
  fish's margin goes from ±127 points to ±72 on average, the corals' from ±76 to ±68.
- **The engine knows again that some photos are harder than others**: each photo's own difficulty for the corals
  and the fish, and for the fish where it starts from before any answer (the judged ease and tags).
- **Corals: a right answer counts for less when the wrong names offered were easy to rule out.**
- **No level drops from where the scale sits** (section 15.1). The ten coral players who see a level keep it in
  the median: five read a little higher, five a little lower, from −52 to +23 points, each inside their own margin.
  Fish levels stay where they are in the median (from −40 to +97; the three who move by 50 points or more all rise).
- **A new coral player starts a little higher against the photos**: 0.34 logit, the model's own mean. Real
  beginners stood higher still on their first 30 answers, so the first photos stay easier than the aim.
- Levels are recalculated silently (Pierre, 2026-12-10).

**What it does not fix.** The corals' margin stays too sure of itself (89 forecasts in 100 inside, where it says 95;
today 90). Five agreed parts of the engine are still missing (section 12.4).

**What could not be checked from here.** Whether Google's script accepts a file a third larger, how long a fish
replay takes when it reads the fish's photo records (2.3 MB, cached in parts), and how the app behaves with models
of 398 KB kept on a phone (17 KB today).

**Recommendation: yes, switch it on**, after the integrator has seen one replay of a coral account and one of a
fish account complete on the live sheet under it. The engine predicts players better than today's numbers for 11
coral players of 13 and 10 fish players of 12, and it is the first refit that carries the photo knowledge agreed on
2026-12-05. **Fallback: it stays off**, and nothing changes for anyone.

**The coral drop is gone from the build** (section 15.1). It was a second question here. The integrator asked for
it to be settled before the switch is put to Pierre, reading his words of 2026-12-11 (quoted in section 14; they
were about his fish level falling after a few wrong answers) as covering a drop that comes from the scale. The
scale is pinned on the present levels by the rule declared in section 14.1, and the way chosen passed each of its
three checks.

**Two smaller questions, neither blocks the switch.**

1. **The fish's part per photo, or its descriptor prior alone?** As built the fish's model is 295 KB. With the
   prior alone it would be 55 KB, and the fish would lose 0.0003 nats an answer (9 players of 12 predicted better
   with the nodes; section 15.3). Recommendation: keep the nodes, since they passed their test and the size is what
   could not be checked from here, not a known problem. Fallback: as built.
2. **The corals' margin: a part for how much a player varies from one session to the next?** The margin is too
   sure because a coral player's results over 50 answers vary more than the engine holds, and the variation does not
   carry over (section 15.2). No number of today's engine repairs it. A new part could, estimated from the log and
   tested like the others. Recommendation: open it as an issue beside REE-496 to REE-500, and do not hold the switch
   for it: the margin is as sure under today's numbers. Fallback: nothing changes.

## 14. Two follow-ups, declared before their rows are read (rule L11)

Written on 2026-12-11 at about 20:55 Manila, at the integrator's word after section 13 was read. Pierre's words of the
same day apply to the corals' drop of section 9.5: on his own fish level's fall, 14:22, «hyper punitif (et faux)»,
and 14:24, «La seule raison qui ferait tomber un niveau réel, c'est le temps entre les moments de pratique». A drop
that comes from where the scale is pinned is of that kind. Nothing below is changed after its rows are read; a
departure is named in section 16. The 100-answer rule holds wherever a gate is read.

**What this run has already seen** [measured, sections 9.4 and 9.5]: the levels shown under today's models and under
the refit's, per subject; the corals' and the fish's band coverage per arm. No reading below has been made.

### 14.1 Where the scale is pinned

**The scale** (`core.js` `stateLv`): a level shown is t0 + (x − c) / k, with x the player's root in the model, c the
model's pooled mean, which is also where a new player's root starts, t0 the subject's typical level, kept from
2026-12-08, and k the model's factor. So a new player shows t0, and the draw aims their photos from t0.

**Two aims**, from the integrator:

1. A player with a long history keeps their level at the switch, to within their own band.
2. A new player starts against the photos where the model's own start puts them, and not further from real
   beginners than today.

**Four ways to pin it**, each a pair (where the root starts, the typical level):

| | The root's start | The typical level t0 |
| --- | --- | --- |
| A, as built | the fit's pooled mean | kept |
| B, pinned on the present levels | the fit's pooled mean | moved so that the median change of the levels shown is 0 |
| C, B with the start from the data | the start that predicts best the answers of the players whose first answer the replay scores (one number a subject, a golden section on its distance to the pooled mean, 0 tried) | moved as in B |
| D, the long players' levels kept and today's start kept | moved so that the median change of the levels shown is 0 with t0 kept: a new player still shows t0 | kept |

B is the integrator's first proposal: the scale on the players' present levels, the first-launch start from the
model. D keeps both ends by moving the model's start instead of the typical level. No number is set by hand: each is
solved from the replays by the rule in its cell. A subject with no player shown a level keeps its scale (the sea
slugs).

**The readings**, per subject, for each way:

- **The levels shown**, per player shown one (200 answers): today's, the way's, the change; how many stay within
  their own band (the 95% half-width they are shown under the way); the median, the lowest and the highest change.
- **Where a new player starts against the photos**: the level S a new player has on the photos' scale (the scale the
  draw aims with).
  - Against **today's start** (t0 of 2026-12-08).
  - Against **real beginners**. For each player whose first answer in the subject the replay scores, the level that
    fits their first 30 scored answers best on the photos' scale: the difficulty each answer was scored with (its
    photo's, its memory term and its mix-up term as today's frozen scorer replays them, `tools/baseline` v1), its
    guess and its outcome; one number a player, the maximum of the likelihood, between −4 and 6. Ā is the median over
    these players. Under 5 such players the reading cannot tell.
  - In plain terms: the success a beginner at Ā would have on a four-choice question aimed for a player at S at the
    game's aim (80%).
- **What the start costs the prediction** (C and D move it): each of those beginners left out, their mean
  next-answer log-loss over their first 50 scored answers with the fit's start minus with the way's, the way's number
  estimated without them; the mean over the players and the one-sided exact sign-flip p, both directions.

**The choice**, fixed now. A way is kept when:

1. every player shown a level stays within their own band;
2. its start S is not further from Ā than today's start is (when Ā cannot tell: not above today's start);
3. its start does not predict the beginners' first answers worse than the fit's beyond chance (5%, one-sided; when
   this cannot tell, it does not exclude).

Among the ways kept, the first in the order B, D, C is built (the fewest numbers moved first). If none is kept, the
build stays A, and each way's cost goes to Pierre.

**Limits known now.** The draw's own response is not simulated: a level that reads higher gets harder photos and the
state then moves (section 9.5's inference stays an inference). The beginners of the log began under the Elo engine,
whose draw chose their first photos. The 30 and the 50 are this note's (the first answers; a block of section 7.7).

### 14.2 Why the corals' band is too sure

Section 9.4: 87.0% of the corals' forecasts fall inside their 95% interval under the refit's build (89.8% under
today's numbers; the fish 97.9%). The reading counted, between two answers, only what the player's own parts hold
(section 7.9 says what it left out).

**Step 1, the reading completed.** The forecast's variance is computed four ways, each adding one source to the one
before, for every arm already read:

1. each answer's own chance alone;
2. the player's parts both answers read (the level, the units), with their drift: section 9.4's reading;
3. the pooled nodes both answers read (the unit's, the species', the format's, the photo's), each with the variance
   the model serves for it, or its level's spread for a node the model does not hold;
4. the memory of an observation both answers show, with the variance the player's record holds.

Reported for each: the forecasts inside, the mean squared z, the mean z (a forecast that is off in one direction is
a bias, not a width).

**Step 2, the sources.** Under the completed reading, the corals' build with one thing taken out at a time: the
unit's drift (set to 0), the memory, the part per photo, the guess; and the level's drift (none). Each with the
numbers the fold estimated; nothing is searched again.

**What counts as a fix**, fixed now:

- a source the engine's own variances already hold and the reading left out: the reading is completed, and the
  coverage is reported under it;
- a number that the diagnosis shows was estimated under another model than the one served: it is estimated again by
  the recipe of section 7, and every gate that reads it is read again.

**What does not**: a number chosen to bring the coverage to 95%, a variance multiplied by hand, or a drift estimated
by another rule than Pierre's (one value for every subject, each answer weighing the same). If the cause is the
level's own variance, it is reported with its size and goes to Pierre.

**Limits known now.** A memory still moves inside a block: the forecast holds its variance, not the answer that moves
it. The forecast of a count is a linear approximation.

### 14.3 The fish's part per photo against its size

Read from section 9.2 and from the models built, no new row: what the fish lose with the descriptor prior alone
instead of the prior and the nodes, in nats and in players, and the size of each.

## 15. The follow-ups' results [measured unless marked]

Read on the same export as section 8, by `refit.js anchor` and `refit.js honest`; recorded in `refit.json` (`anchor`,
`honest`). The plan of section 14 was committed first (`ab27a2f4`).

### 15.1 Where the scale is pinned

**Undone on Pierre's answer of 21:55 (section 17): no scale here is served.** What follows is the reading as it was
measured and built that evening, kept as written.

**In short.** The corals' scale is now pinned on the levels their players have today (way B). No coral level moves
from the scale any more: the median change at the switch is 0, and each of the ten players stays inside their own
band. A new player still starts at the model's own pooled mean. The fish keep their scale: no way of pinning it
keeps one fish player inside their band, and that player's move is a rise that comes from the refit, not from the
scale.

**Two groups of players.** *Shown a level*: 200 answers in the subject (10 coral players, 10 fish players, no sea
slug player). *Beginners*: the players whose first answer in the subject today's scorer scores, with 30 scored
answers (15 for the corals, 13 for the fish, 1 for the sea slugs: cannot tell).

**Where real beginners stand.** The level that fits a beginner's first 30 answers best, on the photos' scale:

| | Corals | Fish |
| --- | --- | --- |
| Beginners | 15 | 13 |
| Their median level | **1.96** (from −0.06 to 3.05) | **1.77** (from −3.99 to 5.99; three sit at a bound of the search) |
| Today's start for a new player | 0.57 | 1.59 |
| A beginner's success on a four-choice question aimed at 80% for today's start | 94% | 82% |

Real beginners did better on their first 30 answers than today's start expects: by 1.4 logit for the corals, by 0.2
for the fish. A limit: those answers were asked on units the game had just taught, on photos the Elo engine drew from
its own start. So the figure says how beginners did on their first photos, not on any photo [inferred].

**The corals, the four ways.**

| Way | The root's start | The typical level t0 | Levels shown: median change, lowest, highest | Inside their own band | A new player starts at | Away from the beginners | A beginner's success | What the start costs the beginners' first 50 answers | Kept |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A, as it was built | 0.966, the fit's | 0.5712, today's | −67.5, −119, −44 | 5 of 10 | 0.57 (1114 points) | 1.38 under | 94% | the fit's start | **no**: the levels |
| **B, pinned on the present levels** | 0.966, the fit's | **0.9087** | **0, −52, +23** | **10 of 10** | 0.91 (1182 points) | 1.05 under | 92% | the fit's start | **yes** |
| C, B with the start from the data | 1.4374 | 1.2737 | −0.5, −53, +31 | 10 of 10 | 1.27 (1255 points) | 0.68 under | 88% | −0.0013 nats an answer, 7 players better and 8 worse, p 0.27 for worse | yes |
| D, today's start kept | 0.5241 | 0.5712, today's | 0, −51, +17 | 10 of 10 | 0.57 (1114 points) | 1.38 under | 94% | −0.0045 nats, 6 better and 9 worse, **p 0.029 for worse** | **no**: the start predicts worse |

- **B is built**: the first way kept, in the order fixed in section 14.1 (B, D, C).
- **The ten changes under B**, in points, sorted: −52, −34, −31, −8, −5, +5, +8, +13, +15, +23. The bands are ±63
  to ±80. One player moves by 50 points or more (nine under A). All ten also stay inside the band they are shown
  today (±73 to ±85).
- **What is left is the refit, not the scale.** Five players read a little higher, five a little lower. A new
  estimate of every number moves each player a little; none of it is a common drop.
- **A new coral player starts 0.34 logit higher against the photos than today** (1182 points against 1114). That is
  where the model's own pooled mean sits once the scale is pinned on the present players. It is still 1.05 logit
  under where real beginners stood, and closer to them than today's start. The first photos drawn are a little
  harder: a beginner's expected success on a question aimed at 80% goes from 94% to 92%.
- **D fails on the beginners.** Keeping today's start means starting a new player 0.44 logit under the model's own
  mean, and that predicts the beginners' first 50 answers worse than the fit's start (p 0.029).
- **C does not earn its extra number.** The start that fits the beginners best is 0.47 logit above the pooled mean,
  but it does not predict a beginner left out better (7 better, 8 worse).

**The fish, the four ways.**

| Way | The root's start | The typical level t0 | Levels shown: median change, lowest, highest | Inside their own band | A new player starts at | Away from the beginners | What the start costs | Kept |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **A, as built** | 1.3649, the fit's | 1.591, today's | +5, −40, +97 | 9 of 10 | 1.59 (1318 points) | 0.18 under | the fit's start | no: the levels |
| B | 1.3649 | 1.566 | 0, −45, +92 | 9 of 10 | 1.57 (1313 points) | 0.20 under | the fit's start | no: the levels, and a start further from the beginners than today's |
| C | 1.7387 | 1.876 | 0, −46, +93 | 9 of 10 | 1.88 (1375 points) | 0.11 over | −0.0025 nats, 7 better and 6 worse, p 0.22 for worse | no: the levels |
| D | 1.3943 | 1.591 | 0, −45, +92 | 9 of 10 | 1.59 (1318 points) | 0.18 under | +0.000002 nats, 7 better and 6 worse | no: the levels |

- **No way is kept, so the fish stay as built (A)**, by the rule of section 14.1. The fish's scale was never the
  problem: its median change is +5 points, and pinning it again would move every level by 5.
- **One fish player is outside their band under every way**: a rise of 97 points (92 under B, C and D) against a
  band of ±78 under the refit. It is inside the band that player is shown today (±129). The rise comes from the
  refit: with a drift 13 times smaller, a level keeps more of the player's whole history [inferred].
- **The three fish players who move by 50 points or more all rise** (+62, +73, +97).

**The sea slugs** keep their scale: no player is shown a level. Their model is pooled from the corals' and the
fish's fits before any scale is applied, so the corals' new typical level does not reach them.

**What changed in the build.** `state.json` records the corals' scale (`scale: {c: 0.966, t0: 0.9087}`),
`served.js` applies it (`rescale`), and the corals' refitted model has a new version, `my6llv5`. The levels read
again through the served copy (`refit.js shown`): corals 1135 today and 1135 under the refit, change 0 in the
median, from −52 to +23; fish unchanged from section 9.5.

### 15.2 Why the corals' band is too sure

**In short.** Part of the gap was the reading's own: it left out what two answers share through the pooled
side. With that counted, 88.9% of the corals' forecasts fall inside under the refit (87.0% before), against 89.8%
under today's numbers: one forecast of 108 apart. The rest is not the unit's drift, the part per photo, the guess
or the memory. A coral player's results over 50 answers vary more than any number of the state holds, and little of
it carries to the next 50. Nothing was changed in the engine: the rule of section 14.2 allows no fix for this.

**Step 1, the reading completed.** Forecasts inside their 95% interval, and the mean squared z (1 when honest), as
each source of what two answers share is added. Corals 108 forecasts, fish 140.

| | Each answer's chance alone | + the player's parts (section 9.4) | + the pooled nodes | + the memory |
| --- | --- | --- | --- | --- |
| Corals, today's numbers | 84.3%, 1.87 | 89.8%, 1.47 | 89.8%, 1.36 | 89.8%, 1.36 |
| Corals, the base with the shared noises | 85.2%, 1.89 | 88.9%, 1.56 | 88.9%, 1.44 | 88.9%, 1.44 |
| Corals, the base and the guess | 84.3%, 1.91 | 85.2%, 1.60 | 88.9%, 1.50 | 88.9%, 1.50 |
| Corals, the base and the part per photo | 86.1%, 1.88 | 88.9%, 1.57 | 88.9%, 1.46 | 88.9%, 1.46 |
| **Corals, the refit's build** | 82.4%, 1.89 | 87.0%, 1.60 | **88.9%, 1.50** | **88.9%, 1.50** |
| Fish, today's numbers | 94.3%, 1.19 | 97.9%, 0.71 | 97.9%, 0.70 | 97.9%, 0.70 |
| **Fish, the refit's build** | 93.6%, 1.16 | 97.9%, 0.95 | **97.9%, 0.92** | **97.9%, 0.92** |

- The pooled nodes bring two forecasts back inside for the corals' build. The memory brings none: two answers of a
  block rarely show the same colony.
- The mean z is positive everywhere (corals' build +0.15, fish's +0.25): players do a little better over the next 50
  answers than forecast. It is a small part of the gap (0.3 of the 15.2 below).

**Step 2, one thing taken out of the corals' build at a time**, under the completed reading (the build: 96 inside
of 108, 88.9%, z² 1.50):

| Taken out | Inside | z² |
| --- | --- | --- |
| The unit's drift (set to 0) | 96 = 88.9% | 1.50 |
| The level's drift (none) | 97 = 89.8% | 1.56 |
| The memory | 95 = 88.0% | 1.54 |
| The part per photo | 96 = 88.9% | 1.50 |
| The guess | 96 = 88.9% | 1.46 |

No part moves the coverage by more than one forecast. None is the cause.

**Where the gap is.** In answers of a block of 50, the mean over the forecasts:

| | The count's error, mean square | The forecast's variance | of which: the answers' own chance, the player's parts, the pooled nodes, the memory | Error over variance |
| --- | --- | --- | --- | --- |
| Corals, today's numbers | 15.6 | 11.6 | 8.49, 2.30, 0.79, 0.03 | 1.28 |
| Corals, the refit's build | 15.2 | 10.5 | 8.27, 1.53, 0.65, 0.02 | 1.42 |
| Fish, today's numbers | 8.6 | 11.7 | 6.78, 4.61, 0.29, 0 | 0.69 |
| Fish, the refit's build | 8.4 | 8.7 | 6.80, 1.59, 0.27, 0 | 0.90 |

(Error over variance is read around the mean error.)

- **The corals' forecasts miss by the same amount under both sets of numbers** (15.2 and 15.6). The refit's
  interval is narrower by 1.1: 0.8 from the player's parts (the shared drift is a third of today's corals' drift),
  0.2 from the answers' own chance (the guess), 0.1 from the pooled nodes. That is the whole of "a little more
  overconfident".
- **About 4.4 answers² are missing for the corals** (14.9 around the mean error, against 10.5). Put on the level
  alone, the band would need to be about twice as wide [arithmetic: (1.53 + 4.4) / 1.53 in variance; not a
  proposal].
- **It does not carry over.** A forecast's error tells little about the same player's next one: the lag-1 share
  is 0.07 for the build (0.09 under today's numbers). A level that had really moved would keep its error. So the
  missing part behaves like a variation from one stretch of play to the next, not like a drift [inferred]. That is
  why the drift, estimated to predict the next answer, stays small, and why no drift repairs the band (REE-485 found
  the same).
- **It is concentrated.** One coral player holds 6 of the 12 forecasts outside (29 forecasts). The fish have no such
  player (3 outside of 140).
- **The fish are honest with the same engine and the same drift.** So the cause is in the corals' answers, not in a
  number shared by the subjects [inferred].

**What was fixed, and what was not.** By the rule of section 14.2:

- The reading is completed: the corals' coverage under the refit is **88.9%** (96 of 108), the fish's 97.9%.
- No number was found to be estimated under another model than the one served. Nothing was estimated again.
- The cause is in what the level's variance does not hold. A term for it (how much a player's results vary from one
  session to the next) would be a new part of the engine, estimated from the log and tested by the gate. It is not
  built here. It goes to Pierre in section 13.

### 15.3 The fish's part per photo against its size

| | The prior and the nodes (as built) | The descriptor prior alone |
| --- | --- | --- |
| The fish's model | 295 KB (294,940 bytes) | 55 KB (55,099 bytes) |
| The `?stm=1` reply, the three models | 398 KB | 158 KB |
| Prediction, against the base | +0.00067 nats an answer | +0.00037 (10 players better, 2 worse, p 0.004) |

- **What the fish lose without the nodes: 0.00030 nats an answer** [0.00005, 0.00056], 9 players of 12 predicted
  better with the nodes and 3 worse, p 0.015 (section 9.2, the part per photo on top of the prior).
- **For scale**: the whole refit gains 0.0010 nats on the fish against today's numbers on the same pooled side
  (section 9.3). The nodes are about a third of that.
- **Where the bytes are**: the 5,954 nodes are 240 KB. Of the 55 KB left, 47 KB are the units' centres (1,623
  centres, 62 distinct values).
- **Not measured**: a model built with the prior alone from the start. The sizes above are the built model with its
  nodes taken out; the shared noises were estimated with the nodes in.
- The corals' nodes (1,772) are in a model of 102 KB, with no prior to fall back on yet.

## 16. Departures of the follow-ups

- **A beginner needs 30 scored answers.** Section 14.1 named "their first 30 scored answers" and did not say what a
  shorter history gives. Players with fewer are left out of the beginners (fixed before the reading). The cost of a
  start is read on a beginner's first 50 answers the state scores, or on all of them when they have fewer.
- **Way C's start is estimated on the beginners' judged answers, all of them**, each weighing the same, as the words
  of section 14.1 say; the cost is read on their first 50.
- **The secant that solves a typical level or a start** stops when the median change is under half a point, and
  keeps the closest try. Way C ends at −0.5.
- **Three readings were added after the first results, descriptive**: each source's mean variance against the
  count's error, how much of a forecast's error carries to the next (lag 1), and the most forecasts outside held by
  one player (section 15.2, "Where the gap is"). They chose nothing.
- **"Inside the band shown today"** (section 15.1) is a second reading beside the declared one (the band shown
  under the way). The choice uses the declared one only.
- **The two readings took no machine slot.** Each is one process on one core and searches nothing heavy: no fit,
  no worker. The refit run of section 9 took the slot.
- **Not done**: the draw's response to a level that reads higher is still not simulated (section 14.1's limit).

## 17. Pierre's answers of 21:55, and the scale defined from the model (declared before any level is read)

Written on 2026-12-11 at 22:00 Manila. Pierre answered the integrator at 21:55. His words are quoted here as the
integrator relayed them; this run could not read them at their source.

- On the corals' drop: «On s'en fout que le niveau des joueurs qui ont un historique bouge et diminue. … La règle
  c'est que le jeu il est en mode alpha, donc c'est pas grave si ça bouge … quand je dis que c'est punitif et faux …
  c'était pas du tout le bon contexte. Donc non, s'il faut recalculer les niveaux de l'ensemble des joueurs qui ont
  un historique, on recalcule l'ensemble des niveaux. Et du coup, on le recalcule depuis le début si on peut.»
- On the scale: «Le niveau, il faut qu'il soit normalisé correctement. Pas juste parce qu'on a peur que ça descende.
  Ça c'est un mauvais argument pour changer l'échelle des niveaux. Donc les niveaux, il faut qu'ils soient définis
  de manière objective et mathématique, sans devoir être influencés par ce que les anciens joueurs avaient vu.»
- On the size: «pour l'instant, l'histoire du coup du poids qui est envoyé à l'app, on s'en fiche … ce qui va peser
  le plus envoyé à l'app, c'est les photos. C'est pas le modèle.» And: «la difficulté par photo des poissons, on met
  tout.»
- On the switch: «oui, on met le recalage en jeu à partir du moment où ça marche bien.»

**What follows.**

- **Way B of section 15.1 is undone.** It pinned the corals' scale on the levels their players have today. That was
  asked by the integrator on a reading of Pierre's 14:22 words that he has now set aside. Sections 14.1 and 15.1
  stay as the record of what was measured; nothing of them is served.
- The fish keep their nodes. The session part of the corals' band is REE-506.
- The refit is switched on in this PR (section 18).

### 17.1 The definition

Fixed now, before the number it gives is computed for any subject and before any level is read under it. Already
seen: each model's pooled mean, and the levels of sections 9.5 and 15.1 under the two earlier scales.

**A level, on the readers' scale, is the log-odds of a right answer, luck aside, on the subject's median photo.**

- **The question**: the standard one. One photo shown alone, one name among four plausible ones (format `k4`).
- **The player**: with no strength or weakness of their own on that photo's unit, and no memory of the photo.
- **The median photo**: among the photos in play of the subject (`core.js` `unitPool` on the subject's game files
  of this checkout, each photo once with its own unit), the one of median difficulty in the model. A photo's
  difficulty in the model is what its pooled parts add against the player in that question (`core.js` `stateParts`:
  its format's, its unit's, its species', the photo's own; a photo the model holds no node for is read at its prior,
  as the engine reads it). Call the median β\*.
- **The unit**: one logit of the photo scale, the model's logit over its factor k (the corals' memory factor; 1
  elsewhere), as today.

So a player whose root is x reads th = (x − β\*) / k. The model serves it as its typical level t0 = (c − β\*) / k,
with c the model's own pooled mean, where a new player starts: **the start is not moved**. The points shown follow by
the core's formula, unchanged: 1000 + 200 · t0 for a player at the start, and 174 points a logit around it. A subject
whose model holds no pooled level (the sea slugs: the two others pooled) has every photo at 0, so β\* = 0.

**The same definition for the corals, the fish and the sea slugs.** `state.json` records each subject's β\*;
`served.js` computes t0 from it; `refit.js --check` and a test compute β\* again from the served model and the
content.

**Why this one.**

1. **It reads the model and the content, nothing else.** No player's level enters, nor who played, nor what anyone
   was shown before. Today's typical level is the median level of the devices shown one on 2026-12-08: a number of
   the players.
2. **It does not move when a fit shifts a constant between its pooled mean and its nodes.** The fish's refit gained
   a format level: its pooled mean fell and its standard format's node with it. Counted from the median photo, a
   level is unchanged by that. Counted from the pooled mean alone, it is not.
3. **It is what the readers' scale already means.** The draw compares a level to a photo's difficulty. A level of 0
   is an even chance, luck aside, on the median photo; a level of 1 is 73%.
4. **A new player's place follows from the model**: they start at its pooled mean, and read how far that mean
   stands above the median photo.

**What it is not.** It is not the scale that keeps anyone's level. The levels shown before and after are measured
for information (`refit.js shown`), and choose nothing.

**Two readings beside it, for information, fixed now.**

- **The levels shown**: per player shown one, today's and the refit's; the median, the lowest and the highest
  change; where a new player starts in each subject, today and after.
- **The draw's own ratings against the model's scale.** The draw aims with photo ratings from the sheet's pooled
  statistics (`model.js` `photoDiff`), which are not in the model. On the log's answers in the standard format with
  one photo, the difficulty the game logged for the photo minus the model's difficulty of the same question on the
  readers' scale as defined; the median over the photos, each photo once (its last such answer). If it is further
  than 0.25 logit from 0 in a subject, the draw serves photos that much easier or harder than it aims at until the
  ratings are derived again or the draw reads the model (REE-492): it is reported as an open point, and does not
  change the definition.

**Limits known now.** The photos in play change with the content: β\* is computed at a refit, with the model. The
pooled nodes are estimated from the players' answers, as every number of the model is; a photo few players met
sits near its prior. The core's formula for the points mixes two slopes (200 a logit for the typical level, 174
around it); it is kept as it is.

### 17.2 Every level recomputed from the start of each history

To check in the sheet script and to say how (section 18): at the switch, is every player replayed from their first
answer under the refit's model?

## 18. The scale as computed, and the switch [measured unless marked]

### 18.1 The scale

Computed once, by `refit.js scale`, from the refit's models and the content of this checkout, after section 17.1
was committed (`08f6074e`).

| | Corals | Fish | Sea slugs |
| --- | --- | --- | --- |
| Photos in play | 1,925 | 26,645 | 5,121 |
| The median photo's difficulty in the model, β\* | 0.0631 | 0.0882 | 0 (no pooled level) |
| The model's pooled mean c, its factor k | 0.966, 1.0781 | 1.3649, 1 | 1.1654, 1 |
| **The typical level served, (c − β\*) / k** | **0.8375** | **1.2767** | **1.1654** |
| The typical level served before (the players' median of 2026-12-08) | 0.5712 | 1.591 | 0.6328 |
| What the definition gives on the model served before | 0.558 | 1.480 | 1.088 |
| A new player reads, in points: before, now | 1114, **1168** | 1318, **1255** | 1127, **1233** |

- **On the models served before, the definition gives nearly what was served** for the corals (0.558 against
  0.571) and the fish (1.48 against 1.59). So the earlier scale was close to the model's own, and the refit's pooled
  means are what moved: the corals' average player stands higher above the median photo than the earlier fit said,
  the fish's lower.
- **The sea slugs move most** (0.63 to 1.17), and for a reason of their own: their model is the corals' and the
  fish's pooled, with no node. The earlier typical level was the median of a few sea slug devices. One sea slug
  player has 100 answers: nothing of their own can be estimated yet (REE-497).

The models' versions with the scale: corals `mc0ie9o`, fish `mv4nwml`, sea slugs `m15bz5iv`.

### 18.2 The levels shown, for information

They chose nothing. Each player with 200 answers, replayed under the models served before and under the refit's
(`refit.js shown`).

| | Players shown a level | Median level: before, now | Change: median, lowest, highest | Moving by 50 points or more | Mean band: before, now |
| --- | --- | --- | --- | --- | --- |
| Corals | 10 | 1135, 1121 | −14, −66, +9 | 1 | ±76, ±68 |
| Fish | 10 | 1278, 1216 | −58, −103, +34 | 6 | ±127, ±72 |
| Sea slugs | 0 | | | | |

The fish's levels read lower by 58 points in the median: 63 from the scale (their typical level goes from 1.591 to
1.277), the rest from the refit (+5, section 9.5). The corals' read lower by 14: the scale gives back 53 of the 67
points of section 9.5.

### 18.3 The draw's ratings against the model's scale, for information

The difficulty the game logged for a photo, minus the model's difficulty of the same question on the readers' scale;
the median over the photos (each once, its last answer in the standard format alone).

| | Photos read | Under the models served before | Under the refit, the scale as defined (quartiles) |
| --- | --- | --- | --- |
| Corals | 1,110 | +0.32 | **+0.45** (+0.20, +0.66) |
| Fish | 3,626 | +0.04 | **+0.34** (−0.05, +0.92) |
| Sea slugs | 97 | −0.04 | **−0.50** (−0.50, 0) |

- **An open point in each subject** (further than 0.25 logit from 0, the mark fixed in section 17.1). The draw's
  ratings read the corals' and the fish's photos as harder than the refit's model does. So the draw serves photos a
  little easier than it aims at: about 86% of success for the corals and 85% for the fish where it aims at 80%
  [arithmetic from the medians]. The corals were already at +0.32 before.
- **The sea slugs go the other way**: about 72% where it aims at 80%. Their ratings are mostly a prior (the
  quartiles are −0.5 and 0 exactly) and their model has no node, so this says little more than section 18.1 does.
- It does not change the definition. It goes away when the ratings are derived again under the refit, or when the
  draw reads the model (REE-492).
- **Limits.** A photo is read under the unit that holds it in play, which is not always the unit a question asked.
  The rating is the one logged when the answer was given.
- The reading under the models served before was added after the first figures, for comparison.

### 18.4 Every level is recomputed from the start of each history

Read in the sheet script (`tools/sync/src/replay.gs`, `answers.gs`), and held by `tests/staterefit.test.js`.

- **What triggers it.** The refit's entry is the last of each subject's rules (`RVS` 21, `FISH_RVS` 14,
  `SEASLUG_RVS` 10). A device whose applied rules version is older gets a replay at its next load, save or sign-in
  (`replay_`). The 15-minute trigger replays the players listed on a leaderboard (`boardWarm_`), so a listed
  player who does not open the app is recomputed too.
- **From which answer.** `rplMine_` takes every row of the player in the subject from the whole Answers tab
  (`answerRows_` reads it from row 2), since that player's own progress reset if they made one. `rplMake_` hands them
  all to `core.js` `replayProgress`, which starts from an empty record: the root at the model's own start, every
  answer applied in order under the refit's model (`stateRpl_`, `stmNow_`).
- **Nothing kept from before.** A replay stored under the rules of before is never reused (`rplFresh_` asks for the
  same rules version), and the device replaces its records with the replay (rule D9).
- **Two limits, as today.** An answer logged before the scorer's record existed and without its Expected cannot be
  replayed by any engine. A player's history starts at their own reset when they made one.

### 18.5 The switch

- **On in this PR**: `core.js` `STATE_REFIT` is true. Each subject's list ends with its refit entry, `msg: null`
  (rules D5, D6), naming its model. The sheet script serves each subject the model its rules name (`stmNow_`) and
  holds the models of before beside them.
- **Between the app's deploy and the script's** (rule D3's delay): a device already on the new rules is served the
  model of before, which its rules do not name. It scores with the Elo until the script serves the refit's model;
  the next replay of its log replaces those steps (rule D9).
- **The first thing to check after the script is deployed.**
  1. `?stm=1` answers with the three models `mc0ie9o`, `mv4nwml`, `m15bz5iv`.
  2. One coral account and one fish account with a long history are loaded on a device. Each gets a replay: its
     row in the subject's Replayed tab reads Rules 21 (fish 14) with its full count of rows, and the Timings tab
     shows the replay inside Apps Script's time limit. The fish replay is the one to watch: it reads the fish's photo
     records (2.3 MB, cached in parts).
  3. The level each shows is inside what section 18.2 gives.
  4. The next leaderboard warm-up leaves no error.
- **If it fails.**
  - *The script cannot be deployed* (its size, 1.53 MB, is the unverified part): no replay under the new rules was
    made anywhere. Revert the merge commit; the app goes back to the rules of before and nothing was adopted.
  - *The script is deployed and a replay fails or misbehaves*: do not take a rules version away, devices may have
    adopted it. Append a further entry to each list (`RVS` 22, `FISH_RVS` 15, `SEASLUG_RVS` 11, `msg: null`,
    `state: true`) whose `sv` names the model of before (`mcq3aw4`, `m13pdeql`, `m1f46p06`). The sheet then serves
    those models again and replays every player under them (`core.js` `stateServing`; the case is in
    `tests/staterefit.test.js`).

### 18.6 Departures

- **The scale's check does not read the content again.** Section 17.1 said `refit.js --check` and a test would
  compute β\* again from the model and the content. They check that the record, `state.json` and the served model
  agree, and the function is tested on a made-up model. Computing it again from the checkout would fail every later
  PR that adds a photo: β\* is the content's as it stood at the refit.
- **A photo two units hold is read once**, under the first unit in order.
