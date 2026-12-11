# Engine refit: the coral specimen, the coral computed guess, the served noise estimated again (REE-478, 2026-12-11)

**Status: a second recipe is declared (section 7) and not run yet.** Sections 0 to 6 are the first run of this refit
(the morning of 2026-12-11), kept as they were written. Pierre answered its open question the same evening (section
7.1), so the refit is run again with the recipe he decided. Nothing of the first run is served.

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
  rules version each, `msg: null`, naming the model (`sv`): `RVS` 21, `FISH_RVS` 13, `SEASLUG_RVS` 10 (rule D5).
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
