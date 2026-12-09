# Response time, lane T3: the state with its time block, judged by a replay of the real log (2026-12-08)

**Status: a study tool and this note (Part of REE-395, REE-406 lane T3). Nothing is served, and nothing in the app,
the core or the sheet changed.** Lane T3 of the response-time study's section 4 (branch `claude/rt-dimension-study`,
`docs/reviews/2026-12-08-response-time-dimension.md`, PR #1836): PR 6's replay run on the state with its time block,
before the state is switched on. It reads the core's joint update (#1842), the fit's time block (#1840) and the served
model as lane T4 builds it (#1843, branch `claude/rt-t4-served-block` at `423da93d`, not merged when this ran). Written
against `origin/main` at `77d909a2`. The tool:
[tools/studies/ree395/rewrite-pr6/timereplay.js](../../tools/studies/ree395/rewrite-pr6/README.md#lane-t3-the-state-with-its-time-block).
No player is named (rule D2).

**Labels (rule W11).** [measured]: computed on the Answers tab, sheet rows 4268 to 11748 (the rows the served models
were fitted on), read read-only at about 17:50 Manila on 2026-12-08. The tab then held 68 later rows (2026-12-08
13:02 onwards), left out (below, "Limits"). [inferred]: this note's reading. Players are the unit (rules L11, L12); the
device is their stand-in.

**Correction (2026-12-08, #1845).** The sheet's replay **does** find every unit node. `Code.gs` `answerRows_` turns every
Answers row into the scheme form (`core.js` `idRowKept`: `Acropora` is replayed as `coral:genus:Acropora`), and
`STATE_MODEL_` is in that form too. Measured on the in-memory sheet (`tests/statereplayin.test.js`): every row found its
node. This note read the tab's raw cells, not the rows as the sheet replays them. The real mismatch was the admin's
replay: its rows are in the old form (`idin.js` `idAnswersIn`) and its `?stm=1` in the scheme's. #1845 fixed it
(`idin.js` `idStmIn`). The figures of the arm "sheet" stand as measured, but they describe a replay that finds no unit
node, which was the admin's replay before #1845, never the sheet's (Summary point 6, "Results", "Limits", "Choices").
The second finding (the mark and the rank missing from the replay rows) stands, and #1845 fixed it.

**Pierre's words that set it.** Q1 of the study, 2026-12-08: «ok»: the state is switched on with the time observed and
its links at 0. His view on Q2, not a decision: «une question juste reste une question juste, sauf si on est dans un
mode time attack». On "learned" (REE-407, 2026-12-08 17:28): the bar is 0.90 on the chance for an unseen specimen,
the certainty equals the bar, and a unit is never learned without the player's own answers. "Learned" is not built
here; section 5 says where this replay can show it later.

## Summary (two minutes)

1. **The state with its time block predicts the next answer better than today's scorer** [measured], held-out
   players, the served model built from each one's fold. Corals: log-loss 0.4835 against 0.4896 (gain +0.0062 nats
   per answer [+0.0005, +0.0119], better for 8 of 10 players, p = 0.041). Fish: 0.3808 against 0.4097 (+0.0289
   [−0.0007, +0.0585], 8 of 9, p = 0.008). It is better calibrated in both (gap 0.023 against 0.028; 0.027 against
   0.063). These are PR 6's gains (0.4833 and 0.3787 there), with the photo memory and the served form.
2. **The time block changes nothing but the pace and the intensities** [measured]. With every link at 0, the state with
   and without its block gave the same chance and the same ability before every answer (4,445 coral and 2,599 fish
   answers held out; 7,304 on the served models: 0 differences), and every record the same bytes but the pace (`tp`)
   and the habit (`zh`). The four arms' log-loss is therefore three numbers per subject.
3. **The thirds of the time do not flatten** [measured]. The slowest third of answers is right 5.4 points less than
   the state expects on the corals (10 of 10 players lower) and 6.5 points less on the fish (9 of 9); the fastest
   third 10.6 and 8.9 points more. The slope is −0.113 and −0.125 per log unit (9 of 10 and 9 of 9 players negative).
   This is what links at 0 must give: the state does not read the seconds into its chances.
4. **Today's `rtWeight`** stays as the study found it [measured]: without it today's scorer is worse by 0.0004 on the
   corals (5 of 10, p = 0.67) and 0.0012 on the fish (7 of 9 players worse, p = 0.11).
5. **Cost** [measured]: the block adds about 23% to a coral replay (150 ms against 122 ms for 4,660 answers of 16
   devices, the median of 7 runs) and 19% to a fish replay (59 against 49 ms), 4 to 6 µs per answer, and about 21
   bytes per player record.
6. **Two things should hold the switch-on** [measured, then inferred]:
   - *Superseded (correction above, 2026-12-08): the sheet's replay finds every unit node; a replay that finds none,
     as measured here, was the admin's before #1845.* **The sheet's replay would not find a single unit node.** The served model's units are in the scheme's form
     (`coral:genus:Acropora`), the Answers tab's rows in the form of before (`Acropora`, `f:Anthias`). An app reads the
     model renamed (`?stm=1`, `core.js` `stateModelsAsk`), the sheet's replay reads `STATE_MODEL_` as it is
     (`tools/sync/src/replay.gs` `stateRpl_`). Replayed that way, 0 of 7,304 rows find their unit's difficulty or time
     intensity, and the corals' gain is gone (0.4922 against today's 0.4896, better for 4 of 10). The fish keep about
     half (+0.0136, 6 of 9). An adopted replay (rule D9) would then overwrite what the device computed. This belongs
     to the switch-on plumbing (#1837), not to the time block.
   - **The log's replay rows carry neither the enlarging mark nor the rank** (`replay.gs` `rowOf_`, `core.js`
     `logRow`: indices 13 to 21 are empty). The game passes both. A replay then finds no format cell of the time (0 of
     7,304 rows, against 7,043 with the rank), reads the seconds of 428 enlarged answers as time, and never observes
     the mark. The chances do not move (the links are 0), but the pace a replay keeps differs from the game's by 0.17
     log units on average for the corals (0.39 at most) and 0.05 for the fish, and an adopted replay would replace it.

## 1. The method, declared before the run

- **The extract** is PR 6's (`prep.js`, now with the enlarging mark and the rank kept beside each row): 7,472 answers
  with a device, 17 devices. Corals 4,660 answers, 16 devices, 10 test players; fish 2,644, 12 devices, 9 test players;
  sea slugs 168 answers, 2 devices, no test player and no time block served: nothing can be told for them. Never read:
  column A (Name), P, Q, X, the Activity tab.
- **The served models** are those `switchon/served.js` `build` makes with the time block (#1843): the corals PR 6's fit
  times the photo memory's factor k = 1.1748 with its memory, the fish PR 6's fit; each with the time block of
  `rewrite-pr5/params.json` (the seconds' model, the units' time intensity, every link at 0). They are replayed as the
  switch-on replays them: `core.js` `stateOpt` with the subject's photo records (`statePhotoMap` of the file the sheet
  reads), the pooled side read as served (fix), through `replayProgress`. The model's units are renamed into the
  rows' form as an app reads them (`stateModelsAsk` with `idAsk`); the model as it is gives the arm "sheet"
  (Summary, point 6; *the sheet reads its rows in the model's form, so this arm is a replay that misses every unit node,
  not the sheet's: correction above*).
- **The four arms**: (1) the state with its time block; (2) the same model without it (what `stateServed` gives from
  an older script); (3) today's scorer with `rtWeight` (`replayProgress` as the sheet runs it); (4) today's scorer
  without it (`time: false`). Arms 3 and 4 are read with the format's logged offset (`holdE`), as PR 6 reads them.
- **Held out, the judge**: each test player (100 answers or more PR 5's fit reads) is predicted from a model built the
  served way (`served.js` `baseOf`, `timeOf`) from PR 6's "pure" fold without them; the noises, the photo memory, the
  priors and the time block are as served (fitted on every player). **Served**: the served models as they are, every
  device replayed, the test players judged: in sample for the pooled side.
- **The judge** (rule L12): each test player's mean next-answer log-loss; each arm against today's scorer with a 95% t
  interval and the exact two-sided sign-flip test over the players. Calibration: the mean absolute gap between right
  and expected over ten equal-count bins. By band (thirds of the logged Ability) and by format, the same, exploratory
  (a player from 20 answers in the cell).
- **The thirds** are the study's section 2.3 reading: the answer's log seconds net of the format cell's mean (both
  outcomes, the fit's cells), of the player's own pace before the answer (the time block's pace as the core keeps it,
  on the rows as the game passes them; the tool's copy of it equals the core's final pace for every test player) and of
  the unit's time intensity, cut at its terciles over the judged timed answers.
- **The never-missed rows** are the study's section 2.5: an answer on a unit the player has answered right twice or
  more with seconds and never missed so far.

## 2. The table the switch-on PR will quote

Held-out players, next-answer log-loss (the mean of the players' means; lower is better). "today − arm": the gain of
the arm over today's scorer, positive when the arm is better, with its 95% interval, players better/worse and the
two-sided p. Gap: calibration, lower is better.

| Subject | Answers (players) | 1 state + time block | 2 state, no block | 3 today, rtWeight | 4 today, no rtWeight | today − (1 and 2) | today − 4 | Gap 1 / 3 / 4 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | 4,445 (10) | 0.4835 | 0.4835 | 0.4896 | 0.4900 | +0.0062 [+0.0005, +0.0119], 8/2, p 0.041 | −0.0004 [−0.0025, +0.0017], 5/5, p 0.67 | 0.023 / 0.028 / 0.030 |
| Fish | 2,569 (9) | 0.3808 | 0.3808 | 0.4097 | 0.4109 | +0.0289 [−0.0007, +0.0585], 8/1, p 0.008 | −0.0012 [−0.0028, +0.0004], 2/7, p 0.11 | 0.027 / 0.063 / 0.065 |
| Sea slugs | 168 (no test player) | – | – | – | – | the measure cannot tell | – | – |

- **Served** (in sample for the pooled side): corals 0.4656, gain +0.0241 [+0.0179, +0.0302], 10 of 10; fish 0.3651,
  +0.0446 [+0.0153, +0.0740], 9 of 9.
- **As the sheet's replay keys it today** (the model's units not found; *superseded, correction above: this is a replay
  that finds no unit node, the admin's before #1845, not the sheet's, which gives the "Served" figures*): corals 0.4922, −0.0026 [−0.0117, +0.0065], 4
  of 10 better, p 0.52; fish 0.3961, +0.0136 [−0.0161, +0.0433], 6 of 9, p 0.38.
- The logged Expected (the app as it was, with each player's whole history): corals 0.4846, fish 0.3930.

**By band and by format** [measured, exploratory; arm 1 = arm 2]:

| Cell | Corals: answers (players), arm 1, arm 3, today − arm 1 | Fish: the same |
| --- | --- | --- |
| Low ability | 1,467 (7), 0.4717, 0.4814, +0.0097 [−0.0018, +0.0212], 5/2 | 850 (6), 0.5423, 0.5457, +0.0034 [−0.0215, +0.0283], 3/3 |
| Middle | 1,488 (10), 0.5073, 0.5158, +0.0085 [−0.0052, +0.0222], 6/4 | 855 (8), 0.3521, 0.3899, +0.0378 [+0.0185, +0.0571], 7/1 |
| High | 1,490 (10), 0.4791, 0.4897, +0.0106 [−0.0052, +0.0264], 7/3 | 864 (6), 0.2463, 0.2870, +0.0407 [−0.0129, +0.0943], 6/0 |
| 4 plausible names | 1,643 (10), 0.5013, 0.5054, +0.0041 [−0.0031, +0.0112], 7/3 | 1,614 (9), 0.3670, 0.3993, +0.0322 [+0.0028, +0.0616], 8/1 |
| 2 plausible of 4 | 1,158 (7), 0.4210, 0.4322, +0.0113 [−0.0087, +0.0312], 5/2 | 379 (5), 0.5066, 0.4977, −0.0089 [−0.0448, +0.0270], 2/3 |
| Again | 748 (9), 0.5305, 0.5457, +0.0152 [+0.0059, +0.0246], 9/0 | 296 (7), 0.4416, 0.4426, +0.0011 [−0.0155, +0.0177], 5/2 |
| Duel in the quiz | 153 (4), 0.4735, 0.5123, +0.0388, 4/0 | 149 (3), 0.3077, 0.3314, +0.0237, 3/0 |
| Duel tab, 3 plausible, exam, typed | under 5 players with 20 answers: cannot tell | the same |

- `rtWeight` by format: without it, today's scorer is worse on the four-name questions (corals 8 of 10 players worse,
  p 0.012; fish 8 of 9, p 0.008) and no clearer elsewhere [measured, exploratory, not corrected]. It touches the Elo
  only; the state does not read it.

**Per player** (held out, log-loss of arms 1, 3, 4) [measured]. Corals: D1 0.4635, 0.4803, 0.4801; D2 0.4881, 0.4842,
0.4856; D6 0.4698, 0.4787, 0.4804; D8 0.3515, 0.3452, 0.3444; D9 0.5503, 0.5535, 0.5551; D11 0.5575, 0.5687, 0.5736;
D12 0.5551, 0.5713, 0.5686; D13 0.4853, 0.4859, 0.4899; D15 0.5371, 0.5480, 0.5464; D17 0.3764, 0.3807, 0.3763. Fish:
D1 0.4989, 0.5042, 0.5059; D2 0.2021, 0.3252, 0.3253; D6 0.3636, 0.3904, 0.3925; D8 0.2194, 0.2432, 0.2436; D9 0.4153,
0.4434, 0.4459; D10 0.4989, 0.5060, 0.5069; D12 0.5050, 0.5079, 0.5134; D15 0.5456, 0.5436, 0.5421; D17 0.1783, 0.2237,
0.2229. (D labels are local to this extract.)

## 3. Arms 1 and 2: the same ability and chances

[measured] Each test player replayed under both arms, held out and served:

| Setting | Answers compared | Chances that differ | Abilities before the answer that differ | Records that differ, `tp` and `zh` aside |
| --- | --- | --- | --- | --- |
| Held out, corals (10 players) | 4,445 | 0 | 0 | 0 |
| Held out, fish (9) | 2,599 | 0 | 0 | 0 |
| Served, corals (16 devices) | 4,660 | 0 | 0 | 0 |
| Served, fish (12) | 2,644 | 0 | 0 | 0 |

The rows in the game's form (with the mark and the rank) gave the same chances again, on every judged answer. So with
the links at 0 the block moves only the pace, the habit and their predictions; the switch-on's gain is the state's, and
the time block costs it nothing [inferred].

## 4. The thirds of the time, and the slope

Held out, the time net of the format cell, the pace before the answer and the unit's intensity [measured]. A cell:
expected %; right minus expected, the mean of the players' own (players lower).

| Third (corals: 4,022 timed answers; cut at −0.27 and +0.21 log units) | Right % | 1 state + block | 2 no block | 3 today | 4 no rtWeight | Logged |
| --- | --- | --- | --- | --- | --- | --- |
| Fastest | 86.5 | 76.9; +10.6 (0 of 10) | the same | 78.8; +10.1 (0) | 78.0; +10.5 (0) | 79.5; +8.4 (1) |
| Middle | 79.9 | 75.8; +4.0 (2) | the same | 76.3; +4.6 (1) | 75.5; +4.9 (1) | 76.8; +3.4 (3) |
| Slowest | 69.4 | 74.3; −5.4 (10 of 10) | the same | 74.9; −4.2 (9) | 74.2; −4.0 (9) | 75.4; −5.6 (9) |
| Slope per log unit | | −0.113 [−0.160, −0.066], 9 of 10 negative, p 0.004 | the same | −0.102, 9 of 10 | −0.104, 9 of 10 | −0.102, 10 of 10 |

| Third (fish: 2,436 timed answers; cut at −0.23 and +0.21) | Right % | 1 state + block | 2 no block | 3 today | 4 no rtWeight | Logged |
| --- | --- | --- | --- | --- | --- | --- |
| Fastest | 94.2 | 85.1; +8.9 (0 of 9) | the same | 82.3; +11.3 (0) | 82.0; +11.7 (0) | 84.0; +9.4 (0) |
| Middle | 90.8 | 85.0; +6.5 (0) | the same | 81.0; +9.6 (0) | 80.8; +10.0 (0) | 82.8; +7.9 (1) |
| Slowest | 75.7 | 82.5; −6.5 (9 of 9) | the same | 78.1; −2.0 (6) | 78.0; −1.9 (5) | 79.5; −3.7 (5) |
| Slope per log unit | | −0.125 [−0.172, −0.078], 9 of 9 negative, p 0.004 | the same | −0.108, 9 of 9 | −0.110, 9 of 9 | −0.108, 9 of 9 |

- **It does not flatten** [measured]: the study's table (section 2.3: +8.4, +4.4, −6.6 corals; +8.3, +6.2, −6.0 fish,
  against PR 6's state) keeps its shape with the served state, and every player is lower in the slowest third. The
  net time is the block's own here (its pace and its unit intensities), so the cuts are not the study's.
- **Today's `rtWeight` does not flatten it either** [measured: slope −0.102 with it, −0.104 without]. [inferred] It
  moves the Elo's steps after the answer, not the answer's own chance, so the same answer's slowness stays
  unexplained under it. The table
  would flatten only through a link, which is 0; whether one should ever be on is the fit's test at each refit and
  Pierre's Q2.

## 5. The never-missed rows, and where "learned" can show

[measured] Corals: 746 answers on units never missed so far, 119 misses after (the study's count); fish: 907, 68.

| Arm | Corals: expected %, log-loss, slope of right minus expected on their mean net time | Fish: the same |
| --- | --- | --- |
| Right % | 84.0 | 92.5 |
| 1 and 2, the state | 80.1, 0.4123, −0.086 [−0.175, +0.003], 7 of 10 negative, p 0.068 | 89.2, 0.2936, +0.023 [−0.098, +0.143], 6 of 9 negative, p 0.86 |
| 3 today | 83.2, 0.4116, −0.049, p 0.28 | 85.5, 0.3199, +0.046, p 0.57 |
| 4 no rtWeight | 82.6, 0.4167, −0.074, p 0.14 | 85.2, 0.3227, +0.024, p 0.79 |

- On these rows the state is as good as today on the corals (0.4123 against 0.4116) and better on the fish (0.2936
  against 0.3199). The corals' direction is the study's (slower on a never-missed unit, more misses after), still not
  clear; the fish show nothing [measured].
- **"Learned" (REE-407)** [inferred]: the bar is 0.90 on the chance for an unseen specimen. These rows hold the answers
  the bar can be read on: 724 coral and 876 fish never-missed answers were on a photo the device had never been shown;
  the state gave 101 and 487 of them a chance of 0.90 or more (mean chance 80.2% for 83.7% right; 89.2% for 92.2%).
  Once "learned" is built, the tool can read it there (the chance before the answer, the answer that followed, the
  player's own answers on the unit), with the time read beside it, not inside it, while the links are 0.

## 6. Limits, and what was not verified

- **The device is not the player.** Rows before the Device column (sheet row 4268) are not read: both replays start
  cold there, while the logged Expected had each player's whole history.
- **Held out is for the pooled side only**: the noises, the photo memory's two numbers and the time block were fitted
  on every player, the test players included. With the links at 0 the time block cannot move a chance, so the answers'
  table is held out where it matters; the pace and the thirds read time nodes fitted with the player in.
- **The 68 rows after 11748** (2026-12-08) are left out: they are after every served fit, too few to judge alone, and
  would change PR 6's folds. A later run on a longer log reads them.
- **The sheet's id form** (Summary, point 6) was read from the code (`replay.gs` `stateRpl_`, `rowOf_`;
  `requests.gs` `?stm=1`) and the extract's rows; the admin's replay (`admin.js` `stateOptFor`) was not checked. The
  sheet itself was not run. *That missed `answerRows_` `idRowKept`, and the reading was wrong (correction above,
  2026-12-08: the in-memory sheet run in #1845 finds every node; the admin's replay was the one that missed them).*
- **What the replay cannot judge**: a different draw. The state would ask other questions once on; the replay scores
  the questions today's game asked (rule L12).
- **Study B's three risks** (REE-406, 2026-12-08) are untouched: with the links at 0 the pace's information, the
  enlarging selection and repeated looks do not reach the ability. They gate a link, not the switch-on.
- **Formats and bands are exploratory**, not corrected for their number.

## 7. Choices made here (the integrator's call, easy to correct)

- The extract stops at the served models' last row (11748).
- The held-out models take the served noises, memory and time block (fitted on every player) around each fold's pooled
  side, rather than re-estimating them per fold.
- The judge reads the model renamed into the rows' form (what an app reads); the model as the sheet's replay reads it
  is reported apart as the arm "sheet" (*a replay that misses every unit node, not the sheet's: correction above*).
- The arms are judged on the rows as the log's replays build them; the time's readings use the rows as the game passes
  them (with the mark and the rank), the channel the fit estimated.
- The net time's cell mean pools both outcomes, weighted by the fit's counts (the study's reading, "not split by
  outcome").
