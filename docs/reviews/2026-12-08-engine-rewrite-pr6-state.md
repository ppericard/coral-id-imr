# Engine rewrite, PR 6: the player state, switched off, and its replay on the real log (2026-12-08)

**Status: built and switched off (Part of REE-395).** The state is in the core (`core/ability.js` `stateParts`,
`stateStep`, `stateScore`) and runs only in a replay asked for it and in the tests. No game and no part of the sheet
script passes the switch: every score is today's. It is PR 6 of the ordered PR list on REE-395 ("The rewrite as an ordered
PR list", 2026-12-07 20:43 Manila), which Pierre approved with PRs 1 to 10 at 20:49. Sources: the synthesis's section
6.5 and section 11 row 4 (branch `claude/ree-395-synthesis`), study S2's section 4 (branch `claude/ree-395-s2-tree`),
the comparison's sections 4.2, 4.3 and 7.1 step 5 (branch `claude/ree-395-comparison`), PR 5's fit
([note](2026-12-07-engine-rewrite-pr5-fit.md), #1828) and PR 1's readings (#1826, open: branch
`claude/ree-395-rw1-readings`). Written against `origin/main` at `dd113a07`. Scripts and the estimated model:
[tools/studies/ree395/rewrite-pr6/](../../tools/studies/ree395/rewrite-pr6/README.md). The decision:
[2026-12-08-player-state-switched-off.md](../decisions/2026-12-08-player-state-switched-off.md). No player is named
(rule D2). **Section 8 is an addendum**: the photo-memory part Pierre decided on after reading section 6, built and
switched off, and its own replay.

**Labels (rule W11).** [measured]: computed on the Answers tab (sheet rows 4268 to 11748, the last one of 2026-12-06
18:45; the tab had no later row), read at about 02:25 Manila on 2026-12-08. [inferred]: this note's reading of a
measure. Players are the unit (rules L11, L12); the device is their stand-in.

**Pierre's words that set the build.** The coarser fallback (question 3, answer (a)): a part with no data is zero
relative to its parent, with its uncertainty, refined by the data. The list he approved, item 6: the player state as
both syntheses define it.

## Summary

1. **The state** keeps a mean and a variance per part on both sides, and one answer gives one surprise, shared by the
   variances. It has no step size: the two Elo steps, their eight constants, the level's share and the unit's start
   are not read when it runs. One recall lapse per question. One code path for every subject: the levels are data.
2. **Fish** [measured]: 9 test players, 2,569 answers. Next-answer log-loss 0.379 for the state against 0.410 for
   today's scorer replayed (gain +0.031, 95% [+0.002, +0.060], better for 9 of 9 players, p = 0.004) and 0.393 for the
   Expected the app logged (+0.014 [+0.001, +0.028], 8 of 9, p = 0.035). Calibration gap 0.027 against 0.063 and 0.046.
   Past each device's first 100 answers the gain over today's is +0.018 (6 of 9, p = 0.21): within chance.
3. **Corals** [measured]: 10 test players, 4,445 answers. 0.483 against 0.490 for today's scorer replayed (+0.006
   [+0.001, +0.012], 7 of 10, p = 0.041) and 0.485 for the logged Expected (+0.001 [−0.006, +0.009], 6 of 10,
   p = 0.71: a tie). Calibration gap 0.015 against 0.028 and 0.030.
4. **The burst after new units** [measured] is not predicted by the state, as it is not by today's scorer: on the
   corals, after 2 new units in the last 20 answers, right minus expected is −1.5 points for the state, −0.4 for today's
   replay and −1.3 for the logged Expected (device means; pooled −3.6, −3.9, −4.3); after 3 or more, −3.8, −2.1 and
   −3.6. The fish show none.
5. **The return of a missed photo** [measured] is where the state is worse than today's scorer, on the corals: on the
   287 answers that show a photo the device missed last time, the state expects 5.0 points too much (today's replay 1.0,
   the logged Expected 1.7), and on the 582 that show a photo it got right, 5.6 too little. The state has no part for the
   photo or the player's memory of it. A variant with a photo-memory level brings the missed return to −1.7, but does
   not predict the test players better overall, so the declared rule leaves it off.
6. **Sea slugs**: nothing is measured (PR 5), so there is no model and no replay: the measure cannot tell.
7. **Switching on is a separate step** (section 6). [inferred] The replay supports it for the fish. For the corals it
   ties the app as it was and mispredicts the photo's return: the photo-memory part is the condition this note
   recommends before any switch there.

## 1. What was built

- **A part** is `[mean, variance]`, in logits. The chance of a right answer is g + (1 − g) · R · σ(η), η the sum of the
  question's parts: the player's root (the global level), the unit the unit asked starts from when that unit has a part
  of its own, the unit asked; then one pooled node per level of the model, a difficulty counted with a minus sign. g is
  1 / the plausible choices, 0 for a name typed. R, the recall after a break, multiplies once (the comparison's
  section 4.2: study B is right that a lapse per step gives R^m).
- **One answer** (`stateStep`): the surprise is the slope of the log-likelihood in η; h is Fisher's information. Each
  part moves by its variance times the surprise over 1 + V · h and loses that share of its variance (the rule of both
  syntheses; Q316's on the pooled side). Before the answer a part's variance grows by its process noise.
- **A part never met** is 0 with its level's spread: it predicts its parent's value (Pierre's question 3).
- **Both sides.** In a replay the pooled nodes move with the answers. A caller that only reads the pooled side (a
  device) passes `fix`: the nodes then count in the uncertainty and stay as served.
- **The switch**: `scoreAnswer` runs the state only when its question carries `st`; `replayProgress` only with its
  `state` option. A record scored with it holds `st` beside `th`, and `abilityOf` reads it. Nothing served passes
  either. `replayProgress`'s `onAnswer` also gets the chance and the ability before the answer.
- **Not in it, on purpose** (each a step size or a start set by hand today): the response-time weight, the smaller
  fault's size, the first-launch answer's start. Section 6 lists them for the switch-on step.

## 2. The model the state starts from

`tools/studies/ree395/rewrite-pr6/state.json`, per subject. It is PR 5's model and estimator on PR 5's rows, with the
levels PR 5 switched on (corals: units and species; fish: units), fitted **without the two practice slopes**. PR 5's
note said the slopes stand in for learning in a fit without a state and are not to be taken as they are; leaving them
out of the state while keeping a root and spreads fitted around them would be inconsistent, so the fit is redone
without them. The root and the spreads move with it [measured]: corals root 0.67 → 0.52, unit spread 0.55 → 0.60, player
spread 0.96 → 0.94; fish root 0.86 → 1.57, player spread 1.18 → 1.20. The formats are a pooled level like the others
(corals: spread 0.43, eight nodes; fish: spread 0.006, under Q316's boundary, so no level).

**Two further parts were tried and left off** by PR 5's acceptance rule (a part enters only when the test players are
predicted better with it, beyond chance; exact sign-flip over the players, one-sided 5%, Holm over the two steps). The
rule and the two steps were written in the tool before these variants ran, and after a first run of the state alone had
shown the two readings of section 4.

| Step | Corals: gain [95%], better / worse, p, Holm p | Fish |
| --- | --- | --- |
| The practice curve of PR 5's fit, on the state without it | +0.0002 [−0.0017, +0.0022], 5 / 5, 0.39, 0.78: off | +0.0010 [−0.0006, +0.0027], 7 / 2, 0.096, 0.19: off |
| A photo-memory level (never shown, shown and never right, right once, right twice or more), on top | 0.0000 [−0.0012, +0.0011], 5 / 5, 0.52, 0.78: off | +0.0001 [−0.0006, +0.0009], 4 / 5, 0.37, 0.37: off |

The corals' memory nodes, for the record [measured]: shown and never right −0.54 logits, right twice or more +0.56,
the two others at 0.

**The process noise** is estimated on the other players as the pair that predicts their answers best [measured]:
corals 0.00012 per answer on the root and 0 on a unit; fish 0.0016 and 0.00001. It changes nothing measurable (the
state without it differs by 0.0001 on the corals and 0.0002 on the fish).

## 3. The replay: the state against today's scorer

Each answer has three predictions, each made before it. **Today**: today's scorer through `replayProgress`, from the
extract's first row, with the difficulty the game logged, read with the format's logged offset (`holdE`): the frozen
baseline. **Logged**: the Expected the app logged at the time, read the same way; the app then had each player's whole
history, which the extract lacks before the Device column. **State**: the state through `replayProgress`, from the same
first row; for each test player the pooled side is fitted on the other players and the noises estimated on them.
Declared before the real run: players as the unit, a test player has 100 answers or more, the primary measure is the
mean over the players of their own log-loss, today minus state, with the exact sign-flip test, two-sided. "Gap" is the
mean absolute difference between right and expected over ten equal-count bins. All [measured].

| | Answers, players | Right % | Log-loss: state, today, logged | Expected %: state, today, logged | Gap | Today − state [95%], better / worse, p | Logged − state, better / worse, p |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Corals, all** | 4,445, 10 | 77.9 | 0.4833, 0.4896, 0.4846 | 76.6, 76.6, 77.2 | 0.015, 0.028, 0.030 | +0.0063 [+0.0005, +0.0122], 7 / 3, 0.041 | +0.0013, 6 / 4, 0.71 |
| Past the first 100 | 3,445, 10 | 77.3 | 0.4859, 0.4933, 0.4897 | 75.8, 76.3, 76.6 | 0.018, 0.027, 0.024 | +0.0073 [−0.0034, +0.0180], 8 / 2, 0.16 | +0.0037, 8 / 2, 0.38 |
| Ability low (under −0.04) | 1,467, 7 | 77.3 | 0.4706, 0.4814, 0.4848 | 74.1, 74.9, 73.7 | 0.032, 0.057, 0.063 | +0.0108, 4 / 3, 0.19 | +0.0142, 5 / 2, 0.11 |
| Ability mid | 1,488, 10 | 75.5 | 0.5088, 0.5158, 0.5129 | 75.4, 75.3, 75.8 | 0.020, 0.039, 0.034 | +0.0070, 7 / 3, 0.29 | +0.0041, 6 / 4, 0.62 |
| Ability high (0.77 or more) | 1,490, 10 | 80.8 | 0.4782, 0.4897, 0.4783 | 80.2, 79.6, 82.0 | 0.019, 0.030, 0.020 | +0.0116, 6 / 4, 0.17 | +0.0002, 4 / 6, 0.99 |
| 4 plausible names | 1,643, 10 | 77.5 | 0.5005, 0.5054, 0.4924 | 76.6, 73.4, 75.4 | 0.018, 0.041, 0.022 | +0.0049, 7 / 3, 0.33 | −0.0081, 3 / 7, 0.25 |
| 2 plausible of 4 | 1,158, 7 | 83.9 | 0.4212, 0.4322, 0.4326 | 81.0, 82.7, 81.7 | 0.031, 0.048, 0.055 | +0.0110, 6 / 1, 0.20 | +0.0114, 5 / 2, 0.13 |
| Again | 748, 9 | 74.5 | 0.5301, 0.5457, 0.5451 | 74.1, 75.2, 75.9 | 0.033, 0.052, 0.045 | +0.0156 [+0.0065, +0.0247], 9 / 0, 0.004 | +0.0150, 8 / 1, 0.012 |
| Duel tab | 515, 1 | 71.8 | 0.5842, 0.5848, 0.5880 | 72.1, 75.8, 75.4 | 0.030, 0.051, 0.077 | one player | one player |
| 3 plausible; duel in the quiz | 192, 3; 153, 4 | 73.4; 80.4 | 0.636, 0.677, 0.677; 0.467, 0.512, 0.500 | | | 3 / 0; 4 / 0 | 2 / 1; 3 / 1 |
| **Fish, all** | 2,569, 9 | 86.8 | 0.3787, 0.4097, 0.3930 | 84.3, 80.5, 82.2 | 0.027, 0.063, 0.046 | +0.0310 [+0.0020, +0.0601], 9 / 0, 0.004 | +0.0143 [+0.0009, +0.0277], 8 / 1, 0.035 |
| Past the first 100 | 1,681, 9 | 87.7 | 0.3792, 0.3967, 0.3878 | 85.5, 81.7, 82.4 | 0.024, 0.060, 0.054 | +0.0175 [−0.0117, +0.0468], 6 / 3, 0.21 | +0.0086, 6 / 3, 0.48 |
| Ability low (under 0.86) | 850, 6 | 77.5 | 0.5425, 0.5457, 0.5446 | 75.9, 75.8, 75.4 | 0.046, 0.047, 0.038 | +0.0032, 3 / 3, 0.69 | +0.0021, 3 / 3, 0.88 |
| Ability mid | 855, 8 | 88.1 | 0.3503, 0.3899, 0.3792 | 85.5, 81.6, 83.1 | 0.034, 0.067, 0.052 | +0.0395, 7 / 1, 0.016 | +0.0289, 7 / 1, 0.016 |
| Ability high (1.70 or more) | 864, 6 | 94.6 | 0.2413, 0.2870, 0.2485 | 91.4, 83.9, 88.0 | 0.038, 0.106, 0.066 | +0.0456, 6 / 0, 0.031 | +0.0072, 4 / 2, 0.63 |
| 4 plausible names | 1,614, 9 | 89.2 | 0.3632, 0.3993, 0.3798 | 86.4, 80.5, 82.8 | 0.029, 0.087, 0.064 | +0.0361 [+0.0082, +0.0639], 8 / 1, 0.023 | +0.0166, 7 / 2, 0.13 |
| 2 plausible of 4 | 379, 5 | 78.1 | 0.5083, 0.4977, 0.5021 | 77.4, 79.1, 78.1 | 0.057, 0.058, 0.033 | −0.0106, 2 / 3, 0.69 | −0.0062, 2 / 3, 0.56 |
| Again | 296, 7 | 83.1 | 0.4437, 0.4426, 0.4434 | 79.3, 80.5, 81.5 | 0.050, 0.067, 0.078 | −0.0011, 5 / 2, 0.89 | −0.0003, 4 / 3, 0.98 |

The band and format rows are exploratory (no correction for their number); a player informs a row from 20 answers in
it. The corals' typed answers (33) and exam questions (3), and the fish's (95 from 2 players, 20) are too few to read.

**Reading** [inferred].

- **Fish**: the state predicts every test player better than today's scorer replayed, and 8 of 9 better than the app
  as it was. Today's scorer expects too little of the fish players (80.5% against 86.8% right; 83.9% against 94.6% for
  the strongest third), and the state closes most of that. Part of the gain over the replay is the cold start: both
  start at the extract's first row and the state finds a player's level faster, which is what its uncertainty is for;
  past the first 100 answers the gain is half as large and within chance.
- **Corals**: a small gain over today's scorer replayed (7 of 10 players), and a tie with the app as it was. The state
  is better calibrated in every band. It does this without a photo's own difficulty or memory, which today's scorer
  has; with them (section 4) it would have what it lacks on the returns.
- **Where the state is not better**: the corals' 4-plausible questions against the logged Expected (3 of 10 players),
  the fish's 2-plausible and Again questions (a tie).

## 4. PR 1's two readings

Right minus expected, in points: the mean of the devices' own means (devices with 10 answers or more in the row), then
the pooled figure in brackets. All [measured], on the test players' judged answers.

**The burst after new units** (units met for the first time in the device's previous 20 answers of the subject; each
device's first 100 answers left out, as PR 1 read it).

| New units | Corals: answers, devices | State | Today | Logged | Fish: answers, devices | State | Today | Logged |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 2,230, 8 | +3.8 (+2.9) | +3.8 (+1.9) | +3.2 (+1.9) | 626, 4 | +2.1 (+2.1) | +6.2 (+6.0) | +5.5 (+6.0) |
| 1 | 437, 8 | +3.0 (+1.8) | +4.3 (+1.1) | +3.2 (+0.5) | 137, 3 | +2.5 (−0.4) | +3.1 (+1.1) | +2.5 (+0.8) |
| 2 | 217, 7 | −1.5 (−3.6) | −0.4 (−3.9) | −1.3 (−4.3) | 136, 5 | +1.6 (+0.6) | +6.2 (+4.7) | +3.9 (+3.2) |
| 3 or more | 561, 9 | −3.8 (−2.2) | −2.1 (−0.8) | −3.6 (−1.9) | 782, 8 | +2.5 (+3.2) | +5.9 (+7.1) | +4.9 (+6.1) |

On the corals each of the three predictions is 4 to 8 points lower after 2 new units or more than after none (the
state 5 to 8): the burst is in none of them. A wider variance on a new unit does not predict it, because it is a shift of
the mean (a unit just met is answered worse than the player's level says). PR 5's practice curve says the same thing
with an estimated slope; with it the corals' rows read −1.0 and −3.3, and the curve does not pass its acceptance step.
PR 1 read −5.0 after 2 new units on the logged Expected of every device, without the format offset; this table reads
the test players with it.

**The return of a photo** (the device's last answer on a question that showed one of the photos).

| The photo before | Corals: answers, devices | Right % | State | Today | Logged | State with the memory level |
| --- | --- | --- | --- | --- | --- | --- |
| Never shown | 3,576, 10 | 78.4 | +1.0 (+1.1) | +2.6 (+1.9) | +1.3 (+1.2) | +1.2 (+1.3) |
| Missed | 287, 4 | 66.2 | −4.5 (−5.0) | −1.2 (−1.0) | −2.6 (−1.7) | −2.0 (−1.7) |
| Right | 582, 7 | 80.4 | +9.3 (+5.6) | +3.9 (−1.1) | +3.4 (−1.2) | +7.2 (+3.4) |

The state expects too much of a photo the device missed (3 of 4 devices lower) and too little of one it got right (no
device lower). Today's scorer has the photo's own rating and the memory offsets; the state has neither. The memory
level repairs the missed return and half of the other; the photo's own difficulty (study S3's part, not fitted yet)
would be the rest [inferred]. Fish photos almost never return: 3 answers after a miss, 43 after a right answer.

## 5. The numbers, by class

The classes are the synthesis's (its section 8). No step size is set by hand.

| Class | Numbers |
| --- | --- |
| **Follow from the model** | Mean 0 of every deviation, and 0 with the level's spread for a part never met. The guess rate 1 / the plausible choices, 0 for a name typed. The split of the surprise by variance, and Fisher's information. One recall lapse per question. The sign of a level (a difficulty counts against). 0 for the noise of the pooled side |
| **Estimated from the pooled answers** (`state.json`; corals 8 numbers and 184 nodes, fish 6 and 76) | The root's mean. The player's two spreads (root, unit). Each pooled level's spread, and each node's mean and variance (corals: 8 formats, 45 units, 131 species; fish: 76 units). The two process noises |
| **Rules already decided** | Players as the unit (rule L12). A level or a part enters only beyond chance (Pierre, 2026-12-07, on the higher nodes; item 5 of the list he approved). A test player has 100 answers; 5 players at least (rule L11's default gate). The answer clock (rule L1) |
| **Conventions, one constant each, flagged** | π / 8, the logistic-normal approximation that folds the uncertainty into the chance. 4 decimals kept per part. Q316's boundary 0.02 under which a spread is no level. The noise search's bounds, 10⁻⁶ to 1. The acceptance level, one-sided 5% with Holm (PR 5's) |
| **Borrowed** | None. The sea slugs have no model |
| **Not carried over from today's scorer** | `ELO`'s eight constants, `START`, `levelMove`'s share: replaced by the variances. `RTIME` (the seconds' weight on a step) and `PART` (a smaller fault's size on a step): step sizes set by hand, left out; `PART` still weighs the bar. `CHOICE`'s start by first-launch answer: an effect nobody has estimated, 0 until it is |

## 6. Switching it on: the plan, and what it needs from Pierre

Switching on changes what a player's level and ability are, everywhere they show, so it is costly to undo and waits for
Pierre's OK.

**The rules-version plan (rule D5).** One entry appended to each subject's list when its switch comes: `RVS` 19 for the
corals, `FISH_RVS` 12 for the fish (`msg: null`, rule D6). The sheet's replay (`replay_`, through `replayProgress` with
`state: {M, keys, fix}`) then rebuilds every player's ability from their answer log at their next sign-in, load or save,
each device adopts it once (`replayAdopt`), and the 15-minute trigger warms the boards for the players who do not come
back (rule D8). The answer log stays the reference (rule D9): a later rules version that drops the option replays
everyone back to the Elo. The model's own version must be part of what a replay is keyed by, as the structure stamp
is: a refit replays everyone.

**What must exist first** (each its own PR, none of it built here):

1. The model served: the sheet holds each subject's model and serves it; the app turns the state on only when the
   script reports that version (rule D4).
2. The readers of the ability on the state's scale: the draw's difficulty and the aim's two thresholds (`AIM`), the
   level shown from 200 answers, the leaderboard's level, the Elo achievements. The domain-score bar keeps the game's
   difficulty and its own posterior: it is the proof, read from the player's own answers (rule L9).
3. The record's `st` through the merges, the lighter saves and what a replay keeps from the device.
4. The photo part for the corals (section 4), tested as PR 5 tests a level.

**For Pierre** (the integrator asks in the morning; recommendations are this note's, [inferred]):

1. Switch the fish on once the four items exist? The replay supports it: 9 of 9 players against today's scorer, 8 of 9
   against the app as it was.
2. The corals: wait for the photo-memory part (recommended: the state ties the app as it was and mispredicts the
   return of a missed photo by 5 points without it), or switch on with the fish?
3. The level changes scale. Today's level is on the photo ratings' scale; the state's is in logits around the pooled
   root (corals 0.52, fish 1.57). Every place a level shows moves once, silently (rules D5, D6).
4. The seconds of an answer and a smaller fault's size (Q394's half and quarter) stop weighing the ability; the
   smaller fault keeps weighing the bar. Keep that, or hold the switch until each is an estimated part?
5. The first-launch answer no longer sets where the level starts (rule L10): the state starts everyone at the pooled
   root and moves fast. Keep that until its effect is estimated?
6. The sea slugs stay on today's scorer until their levels are measured (recommended), or borrow the fish's spreads?

## 7. Limits, and what was not verified

- **The device is not the player**, and the 4,266 answers before the Device column are not read: both replays start
  cold at row 4268. The logged Expected is the only prediction with the whole history, and it was made by the app's
  versions of the time, not by today's scorer.
- **The pooled side is fitted on the whole period**, the test player left out: a test player's first answers are
  predicted with units fitted on other players' later answers. Today's scorer had only earlier answers.
- **Today's replay takes no first-launch record** (the extract has none), so a unit never answered starts from the
  default.
- **The noises are estimated with the pooled side held**, on players whose answers are already in it.
- **Parts keep no covariance**: a unit follows every later move of the root in full, where study S2's blend would hold
  a well-known unit back. Not measured here.
- **A finer unit hangs from the root on the pooled side** (PR 5 fitted the units as one level); on the player's side
  it starts from its coarser unit, as today.
- **Adaptive selection**: the app asks near an aimed success rate, so the answers are not a random sample.
- **Checked once, not kept as a test**: with the switch off, this branch's `core.js` and `origin/main`'s replay the
  whole extract to the same bytes (30 replays, 7,472 rows). `tests/state.test.js` keeps the structural half: no state
  field without the option, and the same abilities as the Elo's own functions taken by hand.
- One clock per run, rule L11's cap: the folds took about 250 s of compute and the replay about 420 s on the shared
  machine. A second run was not made.

Reproduce: `tools/studies/ree395/rewrite-pr6/README.md`.

## 8. Addendum: the photo-memory part

**Status: built and switched off with the state (Part of REE-395); as declared, the bar is missed on the corals.**
Pierre, 2026-12-08 05:21 Manila, on the questions of section 6: «ok, construis la mémoire photo puis active les deux».
The [decision](../decisions/2026-12-08-photo-memory-part.md). Scripts and the estimated numbers:
[tools/studies/ree395/photo-memory/](../../tools/studies/ree395/photo-memory/README.md). Same extract as above (sheet
rows 4268 to 11748; the tab had no later row), read again at about 05:25 Manila on 2026-12-08; PR 6's figures come
out again to the last digit (0.4833, 0.3787). Labels as above. Everything here is [measured] unless marked.

### 8.1 The part

- **What it is** (`core.js` `stateParts`, `stateMem`): one more part on the player's side, `[mean, variance]` in
  logits, per photo or observation a question shows. Never met: 0 with the memory's spread. The same surprise moves
  it: a miss lowers it, a right answer raises it, and it takes the share its variance gives it. Between two meetings
  it goes back toward 0 and its spread at a rate per answer of the player (rule L1's answer clock); rate 0, it stays.
  A question takes the mean of its memories. They live in the global level's record (`sm`), so a memory follows its
  photo whatever unit asks it. It is in the chance and never in the ability: it says nothing of a specimen never seen.
- **One code path** (rule S1): the model says whether a subject has a memory (`M.p.photo`: its spread, its rate), and
  the caller says what a memory is of (`st.ph`). No subject is named.
- **What a memory is of**: the observation (a colony, an iNaturalist observation), read from the public photo
  records. No question of the extract spans two observations (926 coral questions show two or three photos, all of
  one colony); by observation the corals have 886 returns, by photo file 871.
- **Kept from study S4 and today's buckets** (`core.js` `MEM`): the key (the player's own history with the specimen,
  at the observation as S4 recommends and the draw's `colonyMem` does), the mean over a question's photos (`memFam`),
  S4's lasting, outcome-dependent term, and its place outside the ability. **Changed**: the four offsets by history
  become one mean moved by the surprise, so a miss on an easy question weighs more than one on a hard question; the
  prior of 0, −0.5, −0.5, −1.5 weighing 10 answers becomes 0 with an estimated spread. **Dropped**: S4's short-lived
  term h · D, which no data here can carry (5 of the corals' 871 returns come within 10 answers), and a photo's own term
  beside its observation.

### 8.2 How its two numbers are estimated

- **PR 5's fit cannot give the spread.** The memory as one more level of the marginal-likelihood fit (a deviation per
  player and observation) was the first design. On simulated answers shaped like the log (12 players, 5,400 answers,
  one in five a return, a true spread of 1.0) that fit returns 0.10, and its objective falls steadily as the spread
  grows (−2,621 at 0.1, −2,655 at 1.0); with no memory it returns its lower bound. Most of the level's nodes hold one
  answer, where the Laplace approximation fails. The probe is not kept: PR 5's `levelfit.py` with one more factor.
- **So both numbers are estimated as PR 6 estimates the noises**: on the other players, by what predicts their
  answers. The spread and the rate are those that predict best the others' returns (the answers that show an
  observation the player had met), the only answers a memory speaks of.
- **The model with a memory is the fit times k.** The fit has no memory level, so what players hold of each photo is
  folded into a flatter curve. With a memory of spread s every mean and spread of the fit is multiplied by
  k = √(1 + (π / 8) s²), the factor of the state's own approximation: the chance on a photo never shown stays the
  fit's own.
- **Shrinkage toward 0, "no memory".** The spread is multiplied by √(1 − 1 / t²), 0 when t is at most 1: t is the
  mean over the players of their own gain on their returns (log-loss without the memory minus with it) over its
  standard error, the empirical-Bayes factor of one estimate under a prior centred on 0. A player counts from 10
  returns (PR 1's number). Without it a world with no memory gives a spread above 0 about half the time.
- **On simulated players** (`tests/statemem.test.js`; 10 players, 4,000 answers, two in five a return): a true spread
  of 1.2 comes back as 1.18, kept at 1.14, rate 0; the missed return goes from 11 points too much expected to 0; with
  no memory nothing is kept. Over six seeds in scratch runs the kept spread was 0.71 to 1.14, and 0 in six of six
  worlds without a memory. On a smaller world (8 players, 760 returns, true spread 1.0) two of eight seeds kept
  nothing, and one of eight worlds without a memory kept a spread of 1.0: the shrinkage is cautious with few returns,
  and no proof against chance [measured on simulated answers; the scratch runs are not kept].

### 8.3 The bar, declared before the real run

In `replay.js`'s header: (1) on the answers that show a photo the device missed the last time it saw it, the absolute
right minus expected, pooled, with the part at or below the logged Expected's; (2) the mean over the test players of
their own log-loss not worse with the part (at or above 0, or below 0 within chance: exact sign-flip, two-sided, 5%).
Under 30 such answers, (1) cannot be read. An arm without the shrinkage was added after the first real run, where the
shrinkage kept nothing. It is exploratory: the bar is judged on the declared arm.

### 8.4 The result

| | Corals: declared (shrunk) | Corals: without the shrinkage (exploratory) | Fish |
| --- | --- | --- | --- |
| The memory's spread, rate | 0 kept of 0.98: t 0.03 over 7 players (every fold: 0) | 0.98 (folds 0.91 to 1.04), rate 0 (folds at most 0.0003) | no spread either way: no part |
| Missed return, 287 answers: with, without, logged | −5.0, −5.0, −1.7 | **−0.5**, −5.0, −1.7; device means +0.1, −4.5, −2.6; 3 of 4 devices nearer 0 | 3 answers: cannot tell |
| Return of a photo answered right, 582 | +5.6 | +4.7 (logged −1.2) | 43 answers: +5.5, unchanged |
| A photo never shown, 3,576 | +1.1 | +1.9; 2 devices nearer 0, 8 further | +2.4, unchanged |
| Log-loss, 10 players: with, without | 0.4833, 0.4833 | 0.4834, 0.4833: −0.0001 [−0.0019, +0.0018], 5 better / 5 worse, p 0.95 | 0.3787, 0.3787 (9 players) |
| Calibration gap: with, without | 0.015, 0.015 | 0.021, 0.015 | 0.027, 0.027 |
| Against the logged Expected (0.4846; fish 0.3930) | +0.0013, 6 / 4, p 0.71 | +0.0012, 5 / 5, p 0.75 | +0.0143, 8 / 1, p 0.035 |
| **The bar** | **Missed**: the missed return stays at −5.0 | Met on both readings | Met on the overall reading alone |

**Reading** [inferred].

- **The corals' players disagree on the memory.** On every player's returns, a spread near 1 predicts better pooled
  (+0.0044 of log-loss on the returns), and it does so for the three devices with the most returns (422, 219, 105)
  and one small one; three devices lose (67, 19 and 17 returns). Players as the unit (rule L12), the gain is not
  told from 0 (t 0.03), so the declared estimate keeps nothing and the missed return is not repaired.
- **Without the shrinkage the missed return is repaired** (−0.5 against the logged −1.7) and the overall prediction
  is a tie, as PR 6's memory level was (5 of 5 either way). Its cost is on photos never shown, three answers in
  four: right minus expected goes from +1.1 to +1.9 and the calibration gap from 0.015 to 0.021, because the steeper
  model learns the players' levels a little differently. The return of a photo answered right stays under-predicted
  (+4.7): a miss moves a memory about four times as much as a right answer near the aim, and the photo's own
  difficulty (study S3's part) is still not in the model.
- **It persists.** The rate comes out at 0 on every player and at most 0.0003 per answer in a fold; a memory that
  never fades predicts the returns as well. Almost all returns come 11 answers or more later, so nothing here speaks
  of the first few answers after a photo.
- **The burst after new units does not belong here.** On the answers after 2 new units in the last 20, the state is
  2.8 points too high on photos never shown and 3.6 on all; after 3 or more, 2.5 and 2.2. A memory is only of photos
  already shown, so it cannot hold it. The arm without the shrinkage reads −2.7 and −1.0, but only because it expects
  less everywhere (75.8% against 76.6%).
- **Fish**: 46 returns, 2 players with 10 or more; a memory worsens their returns at every spread tried. No part,
  the same code path.

### 8.5 The numbers of the part, by class

| Class | Numbers |
| --- | --- |
| **Follow from the model** | 0 for a memory never met. The weight 1 / the question's memories. k = √(1 + (π / 8) s²). The shrinkage factor 1 − 1 / t². The memory out of the ability |
| **Estimated from the pooled answers** | The memory's spread and rate, per subject (corals 0.98 and 0, of which the shrinkage keeps 0; fish 0), with the two noises (`photo-memory/state.json`) |
| **Rules already decided** | Players as the unit (rule L12). The answer clock (rule L1). A device's own figure from 10 answers (PR 1) |
| **Conventions, one constant each, flagged** | π / 8 (PR 6's). The search's bounds: a rate from 10⁻⁶ to 1, a spread from 0.005 to 5 (Q316's). Q316's boundary 0.02. 5% for "within chance". 30 answers to read the missed return (new here) |
| **Borrowed, or set by hand** | None |

### 8.6 What the switch-on step takes from this

1. **A choice first, for the integrator to put to Pierre** [inferred]: by the declared estimate the corals get no
   memory, and the state then mispredicts the missed return by 5 points, the very answers the served bracket picks
   after a miss. The arm without the shrinkage repairs it at a tie overall and a calibration slightly worse on new
   photos. Taking it means accepting a part the players' own gains do not tell from chance, as his decision to build
   it already did for PR 5's acceptance rule. `photo-memory/README.md` says how to take either.
2. With a memory, every number of the model is on the steeper scale (× 1.17 for the corals at 0.98): the readers of
   the ability (section 6, item 2) meet that scale.
3. The record gains `sm` in the global level's record, one entry per observation met (about 30 bytes each): through
   the merges and the lighter saves with `st` (section 6, item 3).
4. A served caller must name the observation of the photos it shows (`st.ph`): the game knows it (`model.js`
   `colonyMem`), the sheet's replay must read it from the photo records.
5. Fish and sea slugs: a model without a memory. The estimate is made again at each refit.

### 8.7 Limits, and what was not verified

- Section 7's limits hold. The memory's numbers are estimated with the pooled side held, on players whose answers are
  already in it.
- The shrinkage reads 7 coral players, three of them with under 20 returns; equal weights make it cautious. A reading
  weighted by returns would keep more: not declared, not run.
- The missed-return reading rests on 4 devices with 10 such answers or more, under rule L11's 5-player gate.
- **Checked once on the real extract, not kept as a test**: with the switch off, this branch's `core.js` and
  `origin/main`'s (`6dfbc275`) replay the whole extract to the same bytes (30 replays, 7,472 rows), and so does PR 6's
  state under a model without the memory (28 replays). `tests/statemem.test.js` keeps the structural half.
- Compute: the folds 198 s, the judging replay 614 s with both arms, on the shared machine; the first run (the
  declared arm alone) and one diagnostic on every player came before it.
- PR 6's two acceptance steps (`rewrite-pr6/replay.js` `select`) still use Holm, while the fit moved to a step-down
  max-T (#1832, merged while this was being written). This judge does not call them, so they are left as they are
  here. #1832 changed no level the fit switches on, so the folds read here are the same.
