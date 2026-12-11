# How fast does the player state find a player's level from the first answers? (REE-458, 2026-12-10)

**Status: a study (read-only, REE-458).** It changes no code of the app, no sheet tab and no rule. It informs Pierre's
decision on the first-launch level question (REE-456); it does not take it. Written against `origin/main` at
`5babbc7b`. No player is named (rule D2): devices stand in for players and appear as local labels D1, D2..., in order of
first appearance in this extract. **Section 8 re-runs it on whole histories linked by player (REE-481): the corals the
same; for the fish, 11 players read instead of 3, the declared answer predicts the first 20 answers worse for 7 of 11
(median −0.036 nats), and the reading becomes "the measure cannot tell". The recommendation stands.**

**Pierre's question** (REE-458, 2026-12-10 16:30 Manila): «est-ce que cette première question sur le niveau, elle est
même encore pertinente? Si on a un moteur qui est très bon à détecter le niveau rapidement, c'est quoi presque l'intérêt
encore de cette question sur le niveau?» At 16:36: «tu peux éventuellement lancer la mesure, hein, puisqu'elle se fait
sur le log».

**Labels (rule W11).** [code]: read in the repository at `5babbc7b`. [measured]: computed on the log by
[tools/studies/ree458/read.js](../../tools/studies/ree458/README.md). [inferred]: this note's reading of a measure.
[guess]: labelled where used. Gains are in nats per answer (natural log); for scale, the neutral arm's own log-loss
over these windows runs from 0.05 to 0.85.

## Summary

1. **The live engine already ignores the answer for the level** [code]. The served models give `new`, `imr` and `know`
   one root prior (section 1.1). Since the state's switch-on, the answer moves the level only through the very first
   question (`playerStart`, before any answer is scored). It still offers the basics first (`new`), runs the coral
   fallback card, and `imr` opens the IMR genera (REE-456).
2. **If the state used the answer as a prior, it would stop mattering fast** [measured]. Started from the answer's
   prior (with the served wide variance) rather than the neutral one, the predictions differ by more than 5 points for
   a median of 0 answers on the corals (7 devices; at most 11), 13 on the fish (3 devices; 5 to 19) and 2 on the sea
   slugs (1 device). Even the two extreme answers, `new` against `know`, settle within 5 points after a median of 21
   coral answers (14 to 53) and 11 fish answers (2 to 14).
3. **After answer 20, the starts tested bring little** [measured]. The start fitted on each device's answers 1–20 (the
   "oracle") does not help on the next answers: a median gain of −0.002 (corals, 6 devices) and +0.003 (fish, 5) over
   the neutral start on answers 21–40, +0.005 and −0.002 on 41–60. It is fitted in sample, so it bounds nothing out of
   sample: on 21–40 the declared start does a little better on the corals (median +0.009, 5 of 6 devices, sign test
   p = 0.22), and one coral device gains +0.061 from the fitted start (D8). A better start chosen another way (fitted
   on more answers, placed or weighted differently) was not tested. Within the first 20 answers the declared answer
   helps the two fish beginners (+0.067, +0.068) and costs a strong fish player who answered "IMR course" (−0.053). It
   is a wash on the corals (median −0.003, 3 of 7 devices better).
4. **The fallback's check almost never fires** [measured]. On the devices whose answer is read, `startCheck` says `lo`
   for none at 40 or 60 answers. It says `hi` twice, both at 60 and both on subjects whose card is never shown (a fish
   `imr` and a sea slug `new`). On the corals: 0 of 6.
5. **The declared reading (section 1.7)** [measured]: corals "quick" (4 of 6 devices, exactly at the two-thirds line);
   fish "quick" (2 of 3, the minimum number of devices); sea slugs "the measure cannot tell" (1 device).
6. **What the data cannot tell**: only 7 coral, 3 fish and 2 sea slug devices with a read answer, and 3 fish devices
   with none. Every read device played between 2026-11-09 and 2026-12-10, most on one to three days. No coral device
   has started since the switch-on.
7. **Recommendation** [inferred]: for the level's sake, the question can go, as far as these measures carry it. Among
   the starts tested, the answer's prior stops moving the predictions within about 0 to 20 answers (the extremes
   within about 10 to 50), and after answer 20 its gain is small (median +0.009 corals, 0.000 fish). Keep "Are you in IMR's RA programme?" (REE-456,
   option a). The basics offer (today tied to `new`) and the fallback card (which checks the answer) would need another
   trigger or would go with it. That is a design choice for Pierre, section 6.

## 1. The declared plan (committed before any row was read; rule L11)

### 1.1 What the code says before the data [code]

- The first-launch answer (`core/start.js` `CHOICE`: `new` p 0, `imr` p 0.5, `know` p 1.25) seeds `playerStart`, the
  Elo's start for a unit never answered (0.8 × p for a fresh player: 0, 0.4, 1.0; 0, 0.32, 0.8 under the earlier
  priors 0, 0.4, 1.0), offers the basics (`basics`), and is checked by the fallback (`startCheck`) at 40 and 60
  answers after it.
- Since the switch-on of the player state (#1846, 2026-12-09), a scored record reads its abilities from the state
  (`core/ability.js` `abilityOf` → `stateAb`). The state's root starts from the served model's `M.pr[c]`
  (`stateRoot`). **Today's served models give the three answers the same root** (`tools/sync/src/statemodel.gs`:
  `pr` new, imr and know all at the pooled mean `c` with the root's wide variance; the 2026-12-08 run found no spread
  between the answers' groups, τ² = 0, `tools/studies/ree395/switchon/README.md`). So the live state already plays the
  "neutral prior" arm below; the "declared prior" arm is the counterfactual of a state that would use the answer.
- The Answers tab has no field for the answer (columns A to AC; the Scoring record and the Context carry none). The only
  trace is the Ability logged on a device's first answer in a subject: 0.8 × p while the Elo scored it. Under the state
  the first logged Ability is the root's mean on the readers' scale (`stateLv`), the same for every answer.

### 1.2 The questions

- **Q1, narrowing.** From how many answers do the predictions of the state started from the declared answer's prior
  stop differing from those of the same state started from one neutral prior?
- **Q2, prediction.** Does the declared prior predict the next answers better than the neutral one over answers 1–20,
  21–40 and 41–60? And how much could the best possible starting level gain over the neutral one (an upper bound for
  any first-launch question)?
- **Q3, the declared answer checked.** How often was the declared answer clearly wrong, by the fallback's own check
  (`startCheck`) at 40 and 60 answers?

### 1.3 How learning is kept apart from an estimate that narrows

A level that rises with learning is not the starting level, so no late estimate is ever used as the truth of the start.

1. **Q1 compares two replays of the same answers.** Both see the same questions, the same right and wrong answers and
   the same learning; they differ only in where the root starts. Their gap is the prior's weight alone, whatever the
   player learns meanwhile. When it falls under the margin, the starting answer no longer changes what the engine
   predicts. This measures narrowing, not learning.
2. **The best start is read from the first answers only.** The "oracle start" of Q2 is the root's starting mean that
   gives the lowest log-loss over the device's answers 1–20, the state's own dynamics (its process noise lets the level
   move) left as they are. It is fitted on those 20 answers and judged on them (in-sample: an upper bound on any
   prior's gain) and on 21–40 and 41–60 (out of sample). Nothing after answer 20 enters it.
3. **Q3 is the engine's own check**, at the checkpoints the app uses, on the level the live engine had then.
4. The neutral replay's global level at answers 20, 40 and 60 is shown for description only, labelled as an estimate
   that mixes narrowing and learning; it is never compared with the declared answer.

### 1.4 Data

- The sync sheet's Answers tab, read-only through the Google Sheets connector: columns B to O, R to W and Y, rows 2 to
  the last. Never column A (Name), P (Typed), Q (Retyped right), X (Rejected tries), the Activity tab or any column
  holding names. The replies are saved in a folder outside the repository and deleted after the run, with any
  tool-results extracts the connector made.
- The rows are built by `tools/studies/ree395/rewrite-pr6/prep.js` (devices relabelled D1, D2... at once; rows without
  a device and surprise cards left out), the export kept outside the repository.
- **The declared answer** of a device in a subject: its first exported row in that subject logged an Ability within
  0.005 of 0 (`new`), 0.32 or 0.4 (`imr`), 0.8 or 1.0 (`know`). A first row that logged the state's fresh start
  (`stateLv` of the served root, to 0.01) is a fresh device whose answer is unknown: it enters the comparison of priors
  (Q1's extremes, Q2's oracle), not Q3 nor the declared-versus-neutral rows. Any other first value: a device that
  started before the Device column or after playing on another device; left out (its history is incomplete).
- Each device is replayed from its first row in the subject, its first 200 replayable answers at most (rule L11's
  compute cap), through `core.js` `replayProgress` with the state option as `tools/studies/ree395/switchon/levels.js`
  builds it (the served model of the rules in force, `stateFor`, the subject's photo records, the enlarging mark and
  the rank on the rows). Answers are counted in the device's replayable answers of the subject (`onAnswer`), the
  window the fallback counts.

### 1.5 The arms (one model, only the root's prior changes)

- **Neutral**: the served model as it is (root at `c`, variance root²). Today's engine.
- **Declared**: the served model with `pr[c]` = [c_s + k (0.8 p − t0), root²] for each answer, `c_s`, `k`, `t0` the
  subject's (`sc`), the map `served.js` uses from the readers' scale to the state's; the device's declared answer.
- **Extremes** (every fresh device, answer known or not): the declared map with `new` and with `know`.
- **Oracle**: the root's mean on the grid c_s − 2 to c_s + 2 by 0.25 (17 values), variance root².
- **Exploratory, labelled so**: the declared arm with a narrow variance 0.25 (sd 0.5 state logits, about the gap
  between two neighbouring answers), Q1 and Q2 only: how the reading changes if the engine trusted the answer more.

### 1.6 Measures, per device, never pooled (rule L12)

- **Q1**: n\*(m), the answer after which every later prediction of the two replays differs by at most m in the chance
  of a right answer; m = 0.05 primary (five points, the size REE-395's bracket reading calls material), 0.02
  secondary. Declared versus neutral (devices with a declared answer) and `new` versus `know` (every fresh device). A
  device whose gap never stays under m within its replayed answers reads "> n".
- **Q2**: mean next-answer log-loss (natural log, predictions clipped to [1e-6, 1 − 1e-6]) of each arm over answers
  1–20, 21–40, 41–60, a window read only when the device has all of it; the gain neutral − declared and neutral −
  oracle, in nats per answer.
- **Q3**: `startCheck(w, c, lv, met, held)` at 40 and 60 answers: w the window's [dm, 1 / k, right, first answer on the
  unit] (dm = d0 + fam + cf, as `quiz.js` passes it), c the declared answer, lv the neutral replay's global level
  after that answer, met the distinct units answered in the window (a stand-in for the slate genera met), held 0 (the
  opening hold is not in the log, so the count of `lo` is a lower bound). Reported for the fish too, though their card
  is never shown (`startFb` false).
- Per subject: the devices read, then the per-device figures, their median and range; how many devices the declared
  prior beats the neutral one in each window (with an exact two-sided sign test only with 5 devices or more). No test
  over answers.

### 1.7 The reading, declared now

- **"The engine finds the level quickly; the answer adds little to the level estimate"**: for most devices of a subject
  (two thirds or more), n\*(0.05) declared-versus-neutral ≤ 20 and the oracle's gain over neutral in answers 21–40
  ≤ 0.01 nats per answer.
- **"The starting answer matters for a while"**: for most devices n\*(0.05) > 40, or the oracle's gain in 21–40 > 0.02.
- Anything else, or fewer than 3 devices read in a subject: **"the measure cannot tell"** for that subject.
- Q3 is reported as counts; it says how often the answer given was clearly wrong, not whether asking is worth it.
- Whatever the reading, it bears on the level estimate only. The answer's other roles (the basics offered first, the
  IMR genera, REE-456) are outside what a replay can judge; the note says so.

### 1.8 Limits stated in advance

Few devices, most of them played on few calendar days; the fish card never shown; the answer unreadable for devices that started
under the state; the opening hold and the slate genera met not in the log; the declared map and the narrow variance
are the study's choices, not the engine's (there is no declared prior in the served model to copy).

## 2. What was read [measured]

The Answers tab, rows 2 to 15953, read on 2026-12-10 at about 16:45 Manila, newest row 2026-12-10 16:36. `prep.js`
kept 11,671 rows with a device (corals 4,788, fish 6,715, sea slugs 168; 4,266 rows without a device and 15 surprise
cards left out), 18 devices. Rules in force: corals 20, fish 12, sea slugs 9, every one under the state (models
`mcq3aw4`, `m13pdeql`, `m1f46p06`).

| Subject | Devices | Answer read | Fresh under the state (answer unknown) | Unread (history incomplete) |
| --- | --- | --- | --- | --- |
| Corals | 16 | 7: `new` 1, `imr` 3, `know` 3 | 0 | 9 |
| Fish | 15 | 3: `new` 2, `imr` 1 | 3 | 9 |
| Sea slugs | 2 | 2: `new` 2 | 0 | 0 |

The unread devices' first logged Ability (from −0.78 to 2.65) is a level carried from another device or from before
the Device column. The run took under a minute of compute, after a 26-minute wait for the machine slot (rule W24).

## 3. Results per device [measured]

Columns: the answer read; the replayable answers in the subject; Q1, n\*(0.05) and n\*(0.02), declared against neutral;
Q1 for the extremes, n\*(0.05) `new` against `know`; Q2, the declared arm's gain over neutral on answers 1–20 / 21–40
/ 41–60; the oracle's gain over neutral on the same windows (\* its best start on the grid's edge, so the gain is a lower
bound); Q3, `startCheck` at 40 and 60 answers. "–": the device has not the whole window.

**Corals**

| Device | Answer | Answers | n\*(0.05), n\*(0.02) | new–know | Declared gain | Oracle gain | Q3 at 40, 60 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D4 | know | 20 | 3, 19 | 19 | +0.036 / – / – | +0.115\* / – / – | too few |
| D8 | know | 379 | 0, 53 | 53 | +0.030 / +0.018 / +0.005 | +0.094\* / +0.061 / +0.009 | none, none |
| D11 | imr | 428 | 0, 2 | 21 | −0.013 / +0.006 / +0.001 | +0.090\* / −0.070 / +0.002 | none, none |
| D12 | imr | 791 | 0, 1 | 17 | −0.003 / +0.002 / +0.001 | +0.003 / −0.005 / −0.003 | none, none |
| D13 | new | 214 | 11, 38 | 25 | −0.034 / +0.011 / −0.008 | +0.050\* / −0.043 / +0.013 | none, none |
| D14 | know | 131 | 0, 47 | 44 | +0.001 / +0.020 / +0.008 | +0.001 / +0.020 / +0.008 | none, none |
| D17 | imr | 164 | 0, 1 | 14 | −0.010 / −0.001 / +0.001 | +0.053\* / +0.001 / −0.012 | none, none |

Per subject: n\*(0.05) declared median 0 (0 to 11); `new`–`know` median 21 (14 to 53). The declared arm is better than
neutral for 3 of 7 devices on 1–20 (median −0.003), 5 of 6 on 21–40 (median +0.009; sign test p = 0.22) and 5 of 6 on
41–60 (median +0.001). The oracle's median gain is +0.053 on 1–20 (in-sample), −0.002 on 21–40 and +0.005 on 41–60.

**Fish** (the fallback card is never shown on the fish, `startFb` false)

| Device | Answer | Answers | n\*(0.05), n\*(0.02) | new–know | Declared gain | Oracle gain | Q3 at 40, 60 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D12 | new | 188 | 13, 80 | 11 | +0.067 / +0.003 / −0.007 | +0.078\* / +0.003 / −0.010 | none, none |
| D15 | new | 157 | 5, 68 | 2 | +0.068 / 0.000 / −0.016 | +0.079\* / −0.001 / −0.021 | none, none |
| D17 | imr | 473 | 19, 91 | 14 | −0.053 / −0.026 / −0.015 | +0.029\* / +0.032 / +0.018 | none, `hi` |
| D11 | fresh | 1,322 | – | 11 | – | +0.005 / +0.007 / −0.002 | `know` would be `lo` at 40 |
| D14 | fresh | 26 | – | > 26 | – | +0.001 / – / – | too few |
| D18 | fresh | 1,736 | – | 9 | – | +0.016 / −0.010 / +0.001 | no answer flagged |

Per subject: n\*(0.05) declared median 13 (5 to 19); `new`–`know` median 11 (2 to 14; D14 still apart at its 26th
answer). The oracle's median gain is +0.023 on 1–20 (6 devices), +0.003 on 21–40 and −0.002 on 41–60 (5 devices).
For a fresh device, Q3 was run for each of the three answers (exploratory): of the two with 60 answers, only D11's
`know` would have been flagged (`lo` at 40).

**Sea slugs** (no card either, `startFb` false)

| Device | Answer | Answers | n\*(0.05), n\*(0.02) | new–know | Declared gain | Oracle gain | Q3 at 40, 60 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D7 | new | 165 | 2, 26 | 7 | −0.001 / −0.020 / −0.004 | +0.001 / −0.008 / −0.002 | none, `hi` |
| D9 | new | 3 | 2, > 3 | > 3 | – | – | too few |

**Exploratory: the narrow prior** (variance 0.25, the declared means). It takes far longer to stop mattering (n\*(0.05)
up to 101 coral answers and 196 fish answers), and it helps or hurts by the same signs as the declared arm, more
strongly: fish beginners +0.059 to +0.063 on 1–20, the fish `imr` player −0.112 / −0.098 / −0.063, corals median
−0.002 / +0.019 / −0.004.

## 4. The reading [inferred]

**Narrowing, not learning.** Q1 compares two replays of the same answers, so the gap is the prior's alone: with the
served wide variance, a declared answer moves the engine's predictions by more than 5 points for at most a handful of
answers (corals) or about a dozen (fish). Even the widest disagreement, `new` against `know`, is gone after about 10 to
20 answers on the median device, and after about 50 on the slowest coral device (D8).

**The first 20 answers are not a clean read of the start.** The oracle's best starts sit on the grid's edge for 5 of 7
coral devices, all 2 state logits above the pooled mean whatever their answer, and for 3 of 6 fish devices (the two
beginners 2 below, D17 2 above). The opening serves easy units first: the neutral
log-loss is 0.15 on D11's first 20 answers, then 0.61 on the next 20, and 0.17 then 0.60 for D13. A start fitted to
those 20 answers then hurts on the next 20 (D11 −0.070, D13 −0.043). What predicts the first answers is partly what the
opening serves, not only the player's level. So a "level" read from the first answers, by a question or by the engine,
is soft: it is the next 20 answers that place the player.

**Who the answer helps and who it costs.** Where the answer is right and far from the pooled mean (the fish beginners,
the coral `know` D8), a prior from it predicts the first 20 answers better, by about 0.03 to 0.07 nats per answer. That
is roughly one more right-or-wrong call in 20 going the right way [guess, from the arithmetic: 20 × 0.07 = 1.4 nats].
Where it is wrong (the fish D17, `imr`, playing at a level of 2.4 to 2.9), it costs as much and for longer. On the
corals the answers are close to the pooled mean, and the net is nil.

**The fallback check has almost nothing to correct.** It never said `lo`. Its two `hi` came at 60 answers on subjects
without the card, one of them the fish D17, the one device whose answer the declared arm says was wrong. By then the
engine had already placed it (its level 2.4 at 20 answers).

**By the declared rule** (section 1.7): corals "quick", at the edge (4 of 6); fish "quick", on 3 devices only; sea
slugs "the measure cannot tell".

## 5. What the data can and cannot tell

- **Corals**: 7 devices with a read answer, from 2026-11-09 to 2026-12-09 (D4 and D17 on one day each). It can tell the
  prior's weight on these devices. It cannot tell how a new coral player starting today behaves: none has started since
  the switch-on, and the coral opening those devices met was the Elo's. The `new` group is one device.
- **Fish**: 3 devices with a read answer (two `new` on 2026-12-05 and 2026-12-06, one `imr` from 2026-12-05 to 12-10),
  3 fresh devices of 2026-12-09 with no answer readable. No fish `know` was read. Two devices and one day per answer: a
  direction, not an estimate.
- **Sea slugs**: one device with enough answers, one day (2026-11-20). The measure cannot tell.
- **For every subject**: the answer is read only from the first logged Ability, so a device that started on another
  device or before the Device column is out (9 coral, 9 fish). A device stands for a player and may not be one. The
  opening hold is not in the log, so the count of `lo` is a lower bound. The slate genera met are approximated by the
  units answered. And the replay judges only the level estimate: whether the basics offer, the IMR path or the feeling
  of being asked help a player is outside it.

## 6. For Pierre's decision (REE-456, REE-458) [inferred]

The study supports his intuition for the level, within what it measured. Among the starts tested (the declared
answer's prior, the neutral one, `new` and `know`, and a start fitted on answers 1–20), the answer stops moving the
engine's predictions by more than 5 points within about 0 to 20 answers on the median device. After answer 20 the
fitted start does not help (median −0.002 corals, +0.003 fish), and the declared start brings little (median +0.009
corals, 5 of 6 devices; 0.000 fish). The fitted start is fitted in sample, so it is no upper bound on what a start could
do after answer 20, and a better start chosen another way was not tested. The live engine no longer uses the answer for
the level anyway. **Recommendation, as far as these measures carry it: drop the level question and keep the IMR
question** (REE-456 option
a: "Are you in IMR's Research Assistant programme?", changeable in settings and set by an admin group). What goes with
the level question, each a choice for him:

- **The basics offered first** (today for `new` only): offer them to every new player of the subject at the start, or
  from the engine's level after the first answers, or leave them on the Learn page only.
- **The fallback card** (corals only): it checks an answer that would no longer exist; it goes, or becomes a check on
  the engine's level.
- **The very first question** starts from the default player's level instead of the answer's (`playerStart` p 0).
  That is one question.

What it would cost, from the data: a fish beginner's first 10 to 20 questions are predicted slightly worse (about
0.07 nats per answer); a strong player who under-rates themselves (the fish D17) is predicted better. On the corals,
at most the declared start's small gain on answers 21–40 (median +0.009, not significant), which today's engine does
not take either.

## 7. Deviations from the plan

- **A bug fixed after the first run, before the reading**: a window a device does not fully have gave a gain of 0
  instead of none (two missing log-losses subtracted). It touched coral D4 and sea slug D9 only, and moved the corals'
  21–40 median from +0.006 to +0.009 and the oracle's from 0.000 to −0.002. The figures above are the corrected run's.
- **One wording change in section 1.8**, for the docs check only (`tools/effort.py` read its phrase on the days played
  as an effort figure): it now says "played on few calendar days"; the meaning is the same (the plan's commit
  `5c76021c` keeps the first wording).
- **The oracle's grid was not widened** after its best starts were seen on its edge: its in-sample gains on answers
  1–20 are lower bounds, so they are reported as such.
- **The plan's "upper bound" (sections 1.2 and 1.3) holds only in sample** (after review, Codex on #1883): the start
  fitted on answers 1–20 bounds what a start on the grid, with the served variance, can gain on those 20 answers. On
  21–40 and 41–60 it is one start among others, not a bound: the declared start does better on the corals' 21–40. The
  summary, section 6 and the reviews index now say only what was measured.
- **Added beside the plan, labelled exploratory**: Q3 for each of the three answers on the fresh fish devices, and the
  oracle's start read against the answers' bands (`results.json`, `oracle.band`). Neither enters the reading.

## 8. Re-run on whole histories, linked by player (REE-481, 2026-12-11)

REE-481 found that the study tools linked answers by device only and left out every row before the Device column (sheet
row 4268), which rule D2 never asked for. The script ran again, unchanged but for one guard below, on the Answers tab
read on 2026-12-11 at about 10:10 Manila (rows 2 to 16225, newest row 2026-12-10 23:38) through the canonical extract
(`tools/sheetdata/`): the player is the unit, a player's devices joined, every row kept but those of a device never
signed in ("~anon", 87 coral rows of two devices) or of a deleted account (none), which the sheet's `readlog.gs` keeps
for the pooled photo statistics only. `results.json` now holds this run; sections 2 to 7 keep the device run's figures
and labels [measured].

**One guard added, found while reading the re-run's counts, before its reading**: with the whole log, a player's first
row can predate the first-launch question (it shipped on 2026-11-04 for the corals, #428, and 2026-11-05 for the
other subjects, #538); the Elo then started everyone at 0, which the plan's rule would read as `new`. Such a first row
now reads as unread (`RULE.ASKED`). Without the guard, 11 coral players read as `new`.

| | Device run (sections 2 to 7) | Device run on today's rows | Player run |
| --- | --- | --- | --- |
| Rows read, kept, dropped | 15,952; 11,671; 4,266 without a device, 15 winks | 16,224; 11,943; 4,266, 15 | 16,224; 16,121; 87 never signed in, 16 winks |
| Corals: units, answer read | 16 devices; 7 (`know` 3, `imr` 3, `new` 1) | the same | 17 players; 7 (`know` 1, `imr` 5, `new` 1), 10 unread |
| Fish | 15 devices; 3 (`new` 2, `imr` 1), 3 fresh, 9 unread | the same (two devices longer) | 13 players; 11 (`new` 3, `imr` 7, `know` 1), 1 fresh, 1 unread |
| Sea slugs | 2 devices; 2 (`new`) | the same | 2 players; the same |

The device run on today's rows gives every summary figure of section 3 again: the change below is the linking's.

| | Corals: device run → player run | Fish: device run → player run |
| --- | --- | --- |
| Q1, n\*(0.05) declared against neutral, median (range) | 0 (0–11) → 0 (0–11): **the same** | 13 (5–19) → 13 (2–27): **the same** |
| Q1, `new` against `know` | 21 (14–53) → 19 (4–34) | 11 (2–14) → 10.5 (2–14) |
| Q2, declared better than neutral, answers 1–20 | 3 of 7, median −0.003 → 2 of 7, −0.010 | 2 of 3, +0.067 → **4 of 11, −0.036** |
| answers 21–40 | 5 of 6, +0.009 → 5 of 6, +0.004 | 1 of 3, 0.000 → 3 of 11, −0.009 |
| answers 41–60 | 5 of 6, +0.001 → 4 of 6, +0.001 | 0 of 3, −0.015 → 5 of 11, −0.007 |
| The fitted start's gain on 21–40, median | −0.002 → −0.002 | +0.003 → +0.005 (12 players) |
| Q3, `startCheck` at 40 and 60 | none `lo` (0 of 6) → `lo` once at 40 (an `imr` player, 131 answers) | `hi` 1 of 3 at 60 → `lo` 1 at 40 and at 60 (an `imr` player), `hi` 5 of 11 at 60 |
| The declared reading (section 1.7) | "quick", 4 of 6 → **"quick", 4 of 6: the same** | "quick", 2 of 3 → **"the measure cannot tell"**: 7 quick and 3 slow of 11, under two thirds |

**What changes in the conclusions** [inferred]:

- **The same**: the answer's prior stops moving the predictions by 5 points within a median of 0 coral and 13 fish
  answers; after answer 20 no start tested helps much (medians within ±0.01 nats); the corals' reading stays "quick".
- **Changed, for the fish**: with 11 players read instead of 3, the declared answer **predicts the first 20 answers
  worse** for 7 of 11 players (median −0.036 nats per answer), where the device run saw it help the two beginners
  (+0.067). Seven of the eleven answered "IMR course", and their prior sits away from where they play. The fish reading
  goes from "quick" to "the measure cannot tell" (3 of 11 players settle slowly).
- **Changed, for the fallback check**: it now fires, though rarely: `lo` for one coral and one fish `imr` player, `hi`
  for 5 of 11 fish players at 60 answers (the fish have no card).
- **For Pierre's decision (section 6)**: the recommendation stands and is firmer for the fish. As a prior for the
  level, the answer does not help on the corals and costs on the fish; the IMR question is the part worth keeping.
- **Limits**: the answer is still read from the first logged Ability, so a player whose first row in a subject
  predates the question, or carried a level, is unread (10 corals, 1 fish). The coral `know` device of 20 answers (D4) was a device never signed in: it is no
player here.
