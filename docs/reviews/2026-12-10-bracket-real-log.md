# The bracket on the real log, and the gap between the two predictions (REE-395, 2026-12-10)

**Status: a study (read-only, Part of REE-395).** It changes no code of the app, no sheet tab and no rule. It is step 1
of section 5 of the status review (`docs/reviews/2026-12-09-engine-rewrite-status.md`, branch `claude/rewrite-status`),
which Pierre placed before PR 9 on 2026-12-10 at 06:46 Manila, on the review's question 1: «on va suivre ta
recommandation de les insérer avant la pull request numéro 9». It is the bracket's real-log reading (the review's
section 4.1, row 2; docs/LEARNING.md "The bracket", "The reading") and the size of the review's drift D1. Written against
`origin/main` at `fffcff36`. No player is named (rule D2): devices stand in for players and appear as local labels D1,
D2..., in order of first appearance in this extract. **Section 9 re-runs it linked by player (REE-481): the fix alone
changes no figure; with the newer rows, question 1's verdict becomes "no" (1 hit of 5 players read).**

**Pierre's question.** On 2026-12-07 at 14:09 Manila (chat, as the decision record
[2026-12-07-bracket-served.md](../decisions/2026-12-07-bracket-served.md) quotes it; it is not in `docs/ANSWERS.md`):
«Cette refonte du moteur devrait être une priorité maintenant, parce que j'ai des RAs qui jouent tout les jours en ce
moment, et leurs taux de réussite moyen ne sont pas ceux qu'on attend du moteur». The bracket was served on 2026-12-07
20:41 to answer it. This reading says whether it does.

**Labels (rule W11).** [measured]: computed on the log read on 2026-12-10 at about 06:50 Manila, newest row 2026-12-09
23:44, by [tools/studies/ree395/bracket-real/read.js](../../tools/studies/ree395/bracket-real/README.md) (its aggregates in
`results.json` beside it). [code]: read in the repository at `fffcff36`. [inferred]: this note's reading of a measure.
Points are percentage points of the chance of a right answer.

## Summary

1. **What the log holds** [measured]. Under `SEL_V` 4 (the bracket served), 4,157 quiz answers from 6 devices, from
   2026-12-08 13:02 to 2026-12-09 23:44. **Every question the bracket chose is a fish question of 2026-12-09**: 3,542
   of them, 5 devices. No coral player has played the quiz since 2026-12-06 (128 coral answers under `SEL_V` 4, all from
   the Duel tab, which keeps the baseline rule); no sea slug answer. Rule L11's gate is reached by count (4,157 answers,
   6 devices with 100 or more), but the reading is one subject and one day.
2. **Question 1, does the bracket hit its aim? Partly: 1 of the 4 devices read** [measured]. Where an offer was in the
   band, the mean `pd` − target is −0.021 (D6), −0.046 (D7), +0.051 (D8) and +0.036 (D4, 33 rows); D2 (27 rows) is not
   read alone (+0.056). Declared: "no" when none or one of five hits; with four devices read, one hit is reported as
   "partly", at the edge of "no". The rule does what it is built to do where it can: when two offers straddle the
   target and are mixed, the planned chance `pp` averages the target within 0.007 for every device; but that happens on
   21.5% of the in-band questions only (505 of 2,346, read from the served chances the record logs), the rest have an
   offer on one side only (`pp` − target from −0.04 to +0.05), and the gap of question 2 adds on top (corrected after
   review, section 8).
3. **Pierre's question, the success rates** [measured]. Over all the bracket's questions, the right rate minus the aim is
   −2.6 points (D6, 1,602 questions) and −5.9 (D7, 1,205) for the two devices that play most, and +6.3 (D8), +8.1 (D4)
   and +15.5 (D2) for the three lighter ones. The scorer is calibrated on these rows (right − `pd` within ±1 point for
   D6, D7, D8 where an offer was in the band): the success rates are off the aim because of what is served, not because
   the prediction is wrong. For D6 and D7, 29% and 37% of the questions were served more than 10 points under the target.
4. **Question 2 (D1), the gap between the two predictions** [measured]. On 4,090 answers scored by the state (6 devices),
   `pd` − `pp` has a mean of +0.015 (90% interval +0.013 to +0.017) but a mean absolute size of 0.059, from −0.08 (10th
   centile) to +0.11 (90th); 47% of answers differ by 5 points or more. **Its sign depends on the format**: the bracket
   plans 4-name questions 3.8 points harder than the state expects (+0.038; Find the X +0.042, exam +0.078), and 2-choice
   questions 2.3 to 2.5 points easier (an Again −0.024, a duel slipped in −0.023, 4 names with 2 plausible −0.025; the
   coral Duel tab −0.021). Per device the mean absolute gap is 0.025 to 0.069 and material (0.05 or more) for D6, D7 and
   D8; D8's signed mean is +0.043. Control: the 68 `SEL_V` 4 answers scored before the switch-on have a gap of exactly 0.
   `pd` predicts the answers better than `pp` for 4 of 6 devices (log-loss).
5. **What the gap does to the band** [measured, the served offer only]. Of the 2,388 offers the bracket served inside the
   band by `pp`, 544 (23%) are outside it by `pd` (215 above, 329 below); of the 789 served below the band by `pp`, 287
   (36%) are inside it by `pd`.
6. **Question 3, units and formats** [measured]. By format (fish): 4 names with 2 plausible choices are served under the
   aim (`pd` − target −0.092, 375 answers); 4 names (−0.027), an Again (−0.026), a duel slipped in (+0.025) and typed
   (+0.024) are within 0.03. By unit, of 34 fish units with 20 answers from 2 devices, 19 are served under the aim
   (Emperors −0.17, Filefishes −0.15, Angelfishes −0.14, Snappers −0.12, Wrasses −0.12), 6 at it and 9 over it
   (Trumpetfishes +0.11, Shrimpfishes +0.09, Moorish Idol +0.08).
7. **D2, a unit out of reach is still served: yes** [measured]. 30.4% of the bracket's ordinary draws had every offer
   under the band (`bf` `hard`; 90% interval 29.0 to 31.9%): 40% of D7's draws, 31% of D6's, 18% of D8's. An Again and a
   duel never are (the rule holds them back). These questions are answered right 70% (D6) and 75% (D7) of the time
   against the devices' mean targets of 0.81 and 0.84, and the state expected 0.67 and 0.69 of them.
8. **For step 2** [inferred]. Reading `pd` in the bracket removes a bias whose sign is the format's (4 names planned too
   hard, 2 choices too easy) and would put about a third of today's out-of-reach questions back in the band. It does not
   remove the unit-first draw's questions that no offer can bring to the aim (D2), nor the one-sided picks: with three
   offers of one unit and format, the band is straddled on a fifth of the questions only.

## 1. Declared before reading the log (rule L11)

This section was committed before any row of the log was read for this study. Later sections do not change it; a
departure from it is named where it happens.

### 1.1 The rows

- **Source.** The sync sheet's Answers tab, read-only through the Google Sheets connector, the replies saved in a
  private folder outside the repository and deleted after the run. Columns read: B to I (Time, Genus shown, Answered,
  Right, Mode, Photos, Id, Expected), R (Subject), Y (Device) and AB (Context). Never read: column A (Name), P (Typed),
  X (Rejected tries), the Activity tab or any other column holding names. Each device id becomes D1, D2... in memory and
  is never written.
- **The record.** The Context's selection record `s` (docs/spec/answer.md "Context"): `v` (`SEL_V`), `t` (the aim T),
  `ta` (T' while the opening hold eases), `r` (the route), `pp` (`plannedP`, what the bracket picks on), `pd` (the
  prediction as scored, `core.js` `holdE`), `of` (the offers' planned chances, the first the baseline's), `bf`. The
  Context's own `r` is the subject's rules version the device scored under.
- **The bracket's rows.** `s.v` = 4, route `draw`, `again` or `duel`, with `of` logged (the bracket built the
  question), a quiz mode, and both `pp` and `pd`. The rows with `s.v` = 3 are the baseline, read beside, never pooled
  with them.
- **The target** of a question is the aim in force the bracket aimed at: `ta` where it is logged, else `t` (`model.js`
  `bracketAim`: Ts = T'). The band is T ± 0.10 around `t` (`bracketPick`). Figures against `t` alone are given beside.
- **"An offer in the band".** No `bf` in the record. The case is split again from `of`, `t` and `ta` by `bracketPick`'s
  own rule: a bracket (one offer below Ts and one at or above it, both in the band) or `one` (one side only).
- **The switch-on.** A row is scored by the player state when its Context `r` is at least the state's first rules
  version for its subject (`RVS` 19 corals, `FISH_RVS` 12 fish, `SEASLUG_RVS` 9 sea slugs; `core/rules.js`). The time
  2026-12-09 11:21 Manila (#1846) is the other bound: rows after it still scored under an older version are counted
  apart.
- **A device's figure** is given from 30 rows in the scope read; fewer, it is counted but not read alone. Rule L11's
  gate for the bracket (docs/LEARNING.md "The bracket"): about 1,500 answers under `SEL_V` 4 from at least 5 devices
  with at least 100 each. Whether the gate is reached is said first; under it the reading is labelled "under the gate".
- **Players are the unit** (rules L11, L12): every comparison is per device. A pooled figure, when given, sits beside
  the per-device ones and decides nothing.

### 1.2 Question 1: does the bracket hit its aim?

- **Primary, per device:** the mean of `pd` − target over the device's bracket rows with an offer in the band. The
  device **hits** when that mean is within ±0.03 (docs/LEARNING.md "The bracket": «`pd` within 0.03 of `t` where `bf`
  is not `hard`»). Its 90% interval (a t interval over the device's rows) is given beside; the verdict reads the mean.
- **The answer:** "yes" when every device read hits; "partly" when some do; "no" when none or one of five does. The
  count of devices hitting is the answer's figure.
- **The realised right rate against the aim**, per device, over the same rows and over all its bracket rows: the right
  rate minus the mean target, with its 90% Wilson interval. And right − `pd` (is the scorer calibrated on these rows),
  so a miss of the aim can be told apart from a miss of the prediction.
- **The tails**, per device: the share of its bracket rows served with `pd` under target − 0.10 and over target + 0.10,
  and the 10th and 90th centiles of `pd`; the same for the right rate is not read per question (one answer is 0 or 1).
- **Beside it** (docs/LEARNING.md's reading; secondary, exploratory): the same per device under `SEL_V` 3; for devices
  with 30 rows under both, whether the right rate moved toward the aim (a count of devices, no test); what the baseline
  would have served (`of`'s first chance against the `pp` served); the share of `bf` `hard`; the share of the questions
  within two answers after a miss that are an Again or a duel, under `SEL_V` 3 and 4.

### 1.3 Question 2 (D1): the gap between the planned prediction and the scored one

- **Rows:** the bracket's rows scored by the state (above), and every other route's rows with both `pp` and `pd` beside
  them. **Control:** the `SEL_V` 4 rows scored before the state, where `pp` and `pd` came from the same formula.
- **Measures, per device:** the mean of `pd` − `pp` (the sign: negative means the state expects less than the bracket
  planned), the mean of |`pd` − `pp`|, and the same on the logit scale; the 10th and 90th centiles of `pd` − `pp`.
- **How it varies:** by subject, by format (`core.js` `fmtOf` on the mode: k4, k3, k2, again, qduel, duel, typed,
  find), by route, and by device; a cell is read from 30 rows.
- **Material** when a device's, a subject's or a format's mean signed gap is beyond ±0.03, or its mean absolute gap is
  0.05 or more. The threshold is this note's, the same tolerance as question 1's.
- **Which one the answers follow** (secondary): per device, the next-answer log-loss of `pp` and of `pd` on the same
  rows, and right − `pp`, right − `pd`. A count of devices, no test: the state's predictive gain was tested at the
  switch-on (#1846).

### 1.4 Question 3: which units and formats are served under or over the aim; a unit out of reach (D2)

- **By format and by unit** (Genus shown), over the bracket's rows: n rows, n devices, the mean `pd` − target and the
  right rate − target. A cell is listed from 20 rows and 2 devices. **Under** when its mean `pd` − target is below
  −0.03, **over** when above +0.03.
- **Out of reach** (D2): the share of `bf` `hard` among the bracket's rows, per device and by route; the units whose rows
  are most often `hard`, with their `pd` and right rate; whether a unit that was `hard` is still drawn (its rows of
  route `draw` with `bf` `hard`). The answer is "still served" when any device has rows of route `draw` with `bf`
  `hard`. `easy` and `gap` are counted beside.

### 1.5 What this cannot say

A served rule's effect on learning is not read here (rule L11: no simulation and no replay decides it; the comparison,
PR #1822, section 4.5). The device is the player's stand-in: one player may use several devices. `pd` is the prediction
the device scored with; whether it is right is the scorer's question, read here only as right − `pd`.

## 2. The rows read

- **The extract** [measured]: sheet rows 11000 to 15912 (2026-12-05 to 2026-12-09 23:44 Manila), read on 2026-12-10 at
  about 06:50. Answers with a selection record: `SEL_V` 2, 506 (3 devices, 12-05 to 12-06); `SEL_V` 3, 243 (2 devices,
  12-06 08:39 to 12-09 19:44: one device still on an older build on 12-09); `SEL_V` 4, 4,157 (6 devices, 12-08 13:02 to
  12-09 23:44).
- **By subject** [measured]: under `SEL_V` 4, the coral answers are 128 Duel-tab duels from one device (12-08 and 12-09);
  every coral quiz answer of the extract is from 12-05 and 12-06. Every fish answer under `SEL_V` 4 is from 2026-12-09
  (draw 2,743, Again 728, duel slipped in 178, exam 127, open 108, Find the X 70, comeback 63, custom 12). No sea slug
  answer. So questions 1 and 3 read the fish only, and one day of play.
- **The bracket's rows** (section 1.1) [measured]: 3,542, 5 devices (D2 192, D4 61, D6 1,602, D7 1,205, D8 482). By
  kind: a bracket 505, one side 1,841, `hard` 806, `easy` 389, `gap` 1. By route: draw 2,651 (356 bracket, 1,230 one
  side, 806 hard, 258 easy, 1 gap), Again 713 (119, 520, 0, 74), duel slipped in 178 (30, 91, 0, 57). `hard`, `easy`
  and `gap` are the logged `bf`; a bracket and one side are read from the served chances in the generator's record
  (`g`), which every one of the 2,346 in-band rows carries (corrected after review, section 8). The kind recomputed from
  `of`, `t` and `ta` agrees with the logged `bf` on every row (no in-band row recomputed out of the band).
- **The switch-on** [measured]: every answer with both `pp` and `pd` after 2026-12-09 11:21 is scored under the state's
  rules version, and none scored under it is earlier: the time and the rules version split the rows the same way.
- **The gate** (rule L11's default) [measured]: reached by count, 4,157 answers under `SEL_V` 4 from 6 devices with 100
  or more each. Not reached in spirit [inferred]: one subject, one day, and two devices hold 80% of the bracket's rows.
- **Departures from section 1** (named here, decided after the declaration and before the reading): two more column
  blocks were read, L (Choices: `fmtOf` needs the number of choices to tell an Again from 4 names) and Q to W (the
  Subject column R came back inline from the connector, so it was read again in a block saved to a file; Q Retyped
  right, S Rank, T and U taxa, V Species shown and W Scoring hold no name). Question 1's "yes / partly / no" counted
  devices "of five"; four devices could be read.

## 3. Question 1: the bracket against its aim

Per device, the bracket's rows; "in band": an offer was within T ± 0.10. Target: `ta` where logged (193 of D6's
in-band rows, 167 of D7's, 16 of D8's, 2 each of D2's and D4's), else `t` [measured].

| Device | Bracket rows | In band (bracketed) | `pd` − target, in band (90%) | `pp` − target, in band | Verdict | Right − target, in band | Right − `pd`, in band |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D2 | 192 | 27 (3) | +0.056 (+0.029, +0.082) | +0.044 | not read (27 rows) | +0.100 | +0.044 |
| D4 | 61 | 33 (7) | +0.036 (+0.010, +0.063) | +0.018 | misses | +0.093 | +0.057 |
| D6 | 1,602 | 1,136 (229) | −0.021 (−0.026, −0.017) | −0.016 | **hits** | −0.012 | +0.010 |
| D7 | 1,205 | 824 (185) | −0.046 (−0.051, −0.041) | −0.030 | misses | −0.054 | −0.008 |
| D8 | 482 | 326 (81) | +0.051 (+0.044, +0.059) | +0.017 | misses | +0.042 | −0.009 |

- **Where two offers were mixed** (21.5% of the in-band rows, read from `g`), the mean `pp` − target is −0.007 (D2),
  +0.001 (D4), +0.003 (D6), +0.002 (D7), +0.004 (D8): the rule's expectation holds on its own prediction [measured].
  Where only one side was in the band, `pp` − target is +0.051, +0.022, −0.021, −0.039 and +0.021 [measured]. The bracket's miss of the aim, on `pp`, comes from the
  one-sided picks; on `pd`, the gap of question 2 adds to it (D8: +0.017 on `pp`, +0.051 on `pd`).
- **The realised right rate over all the bracket's rows** [measured]:

| Device | Right rate (90%) | Mean target | Right − target | `pd` − target | `pd` under target − 0.10 | `pd` over target + 0.10 | `pd` 10th–90th centile | `bf` `hard` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D2 | 0.906 (0.866, 0.935) | 0.751 | +0.155 | +0.156 | 1% | 86% | 0.83–0.96 | 1% |
| D4 | 0.836 (0.744, 0.899) | 0.755 | +0.081 | +0.077 | 5% | 46% | 0.69–0.94 | 5% |
| D6 | 0.787 (0.769, 0.803) | 0.813 | −0.026 | −0.041 | 29% | 8% | 0.64–0.89 | 23% |
| D7 | 0.777 (0.756, 0.796) | 0.836 | −0.059 | −0.072 | 37% | 3% | 0.64–0.87 | 30% |
| D8 | 0.824 (0.793, 0.850) | 0.761 | +0.063 | +0.052 | 8% | 34% | 0.68–0.91 | 15% |
- **Pierre's question** [inferred from the two tables]: the two devices that play most are still under the aim, the
  three lighter ones over it. On these rows the scorer is not the cause (right − `pd` within ±1 point for D6 to D8 in
  the band); what is served is. Under the aim: the draws with no offer in reach (`hard`, question 3) and the one-sided
  picks below the target. Over it: the lighter devices' offers all above the band (D2: 86% of its questions more than
  10 points over the target) and the one-sided picks above it.
- **What the baseline would have served**, minus the target, against the `pp` served minus the target [measured;
  corrected after review, section 8]. The baseline's question is the earlier proposal the bracket did not serve (an
  Again or a duel, at `s0`'s chance) on the 214 rows with `r0` and `s0` (every row with `r0` has `s0`), else the
  question's first offer (`of`'s first chance): D2 +0.165 → +0.152, D4 +0.066 → +0.057, D6 −0.071 → −0.052, D7 −0.112
  → −0.084, D8 +0.008 → +0.006. The bracket moves the planned chance 1 to 3 points toward the target. On the rows with
  `s0` alone (75 of D6's, 138 of D7's, 1 of D8's), the proposal held back was at −0.177 (D6) and −0.178 (D7) and the
  question served in its place at −0.085 and −0.094: about 9 points closer. On the other rows its three offers of one
  unit and one format differ little.
- **`SEL_V` 3 against 4** [measured]: only D4 has 30 rows under both (36 and 61): `pd` − target +0.019 → +0.077, right −
  target +0.144 → +0.081. One device: whether the right rate moved toward the aim cannot be read. D3 (159 rows under
  `SEL_V` 3 only): `pd` − target −0.103, right − target −0.077.
- **After a miss** [measured]: of the two answers that follow a miss, 39% (D2), 50% (D4), 46% (D6), 44% (D7) and 43%
  (D8) are an Again or a duel slipped in, under `SEL_V` 4; 43% for D3 under `SEL_V` 3. The diagnosis of 2026-12-07
  (REE-374) gave 39% Again and 20% duel for the corals under an older version; the subjects differ, so the two are not
  compared [inferred].

## 4. Question 2 (D1): the planned prediction against the scored one

`pd` − `pp` on the 4,090 answers scored by the player state (6 devices; 4,030 fish, 60 coral Duel-tab duels), every
route [measured]. Positive: the state expects more success than the bracket planned.

| | Answers | Devices | Mean (90%) | Mean absolute | Logit | 10th–90th centile | Material |
| --- | --- | --- | --- | --- | --- | --- | --- |
| All, state | 4,090 | 6 | +0.015 (+0.013, +0.017) | 0.059 | +0.09 | −0.08 to +0.11 | yes (absolute) |
| The bracket's rows | 3,542 | 5 | +0.015 (+0.013, +0.017) | 0.060 | +0.09 | −0.08 to +0.11 | yes |
| Control: `SEL_V` 4, before the state | 68 | 1 | 0 (every row) | 0 | 0 | 0 to 0 | no |

**By format** (`core.js` `fmtOf`) [measured]:

| Format | Answers | Devices | Mean (90%) | Mean absolute | Logit | 10th–90th centile |
| --- | --- | --- | --- | --- | --- | --- |
| 4 names (k4) | 2,171 | 6 | +0.038 (+0.035, +0.041) | 0.067 | +0.21 | −0.06 to +0.14 |
| 4 names, 2 plausible (k2) | 400 | 5 | −0.025 (−0.029, −0.020) | 0.048 | −0.15 | −0.10 to +0.04 |
| Again | 728 | 6 | −0.024 (−0.027, −0.021) | 0.047 | −0.14 | −0.09 to +0.05 |
| Duel slipped in (qduel) | 178 | 5 | −0.023 (−0.028, −0.018) | 0.040 | −0.15 | −0.08 to +0.03 |
| Duel tab (coral) | 60 | 1 | −0.021 (−0.029, −0.013) | 0.034 | −0.16 | −0.07 to +0.03 |
| Typed | 420 | 6 | +0.011 (+0.005, +0.016) | 0.055 | +0.12 | −0.08 to +0.09 |
| Find the X | 70 | 5 | +0.042 (+0.022, +0.062) | 0.082 | +0.18 | −0.07 to +0.17 |
| Exam | 53 | 4 | +0.078 (+0.062, +0.095) | 0.081 | +0.69 | 0.00 to +0.16 |

**By route** [measured]: draw +0.028 (2,743, absolute 0.065), Again −0.024 (728), duel −0.022 (238, both kinds), exam
+0.063 (127), open −0.020 (109), Find the X +0.042 (70), comeback +0.009 (63).

**By subject** [measured]: fish +0.016 (4,030, absolute 0.060); corals −0.021 (60 Duel-tab answers, one device), too
few for more.

**By device** [measured]:

| Device | Answers | Mean (90%) | Mean absolute | 10th–90th | Material | Right − `pp` | Right − `pd` | Log-loss `pp` | Log-loss `pd` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D2 | 298 | −0.003 (−0.007, 0) | 0.025 | −0.04 to +0.04 | no | −0.007 | −0.004 | 0.279 | 0.287 |
| D4 | 104 | +0.011 (+0.001, +0.021) | 0.047 | −0.07 to +0.08 | no | +0.014 | +0.003 | 0.446 | 0.439 |
| D5 | 86 (60 coral) | −0.015 (−0.024, −0.006) | 0.040 | −0.07 to +0.05 | no | +0.133 | +0.147 | 0.282 | 0.299 |
| D6 | 1,736 | +0.012 (+0.009, +0.015) | 0.060 | −0.08 to +0.10 | yes | +0.030 | +0.018 | 0.507 | 0.493 |
| D7 | 1,284 | +0.014 (+0.010, +0.018) | 0.065 | −0.09 to +0.12 | yes | +0.029 | +0.016 | 0.525 | 0.510 |
| D8 | 582 | +0.043 (+0.037, +0.049) | 0.069 | −0.05 to +0.16 | yes | +0.064 | +0.021 | 0.467 | 0.452 |

- **Which one the answers follow** [measured]: `pd` has the lower log-loss for 4 of 6 devices (D4, D6, D7, D8);
  `pp` for D2 and D5 (D5's answers are mostly the coral Duel tab's). Both under-predict the three busiest devices slightly,
  `pp` more (right − `pp` +3.0, +2.9, +6.4 points against right − `pd` +1.8, +1.6, +2.1 for D6, D7, D8).
- **The band, read on each** [measured; only the served offer's `pd` is known, not the other offers']:

| Served offer by `pp` | Then by `pd`: in the band | under it | over it |
| --- | --- | --- | --- |
| In the band (2,388) | 1,844 | 329 | 215 |
| Under the band (789) | 287 | 497 | 5 |
| Over the band (365) | 56 | 0 | 309 |

- **Why the sign follows the format** [code, inferred]: `pp` is `plannedP`, the scorer of before the switch-on with its
  plausible-choices guess, its format offsets, the old photo ratings and mix-up cost, fed the state's ability on a mapped
  scale (`model.js` `plannedP`, `quiz.js` `selPP`); `pd` is the state's chance with its own format, unit and species
  parts (#1846). The two disagree most on the format: the old offsets for 4 names and for 2 choices are not the state's
  format level. That is the reading of a sign by format; this note does not take `plannedP` apart term by term.

## 5. Question 3: units and formats under or over the aim; a unit out of reach

**By format** (fish, the bracket's rows; under / over at ∓0.03 on `pd` − target) [measured]:

| Format | Answers | Devices | `pd` − target | `pp` − target | Right − target | `hard` | `easy` | Flag |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 4 names (k4) | 1,937 | 5 | −0.027 | −0.069 | −0.008 | 36% | 10% | at |
| 4 names, 2 plausible (k2) | 375 | 3 | −0.092 | −0.068 | −0.024 | 21% | 2% | **under** |
| 4 names, 3 plausible (k3) | 10 | 1 | −0.153 | −0.269 | −0.332 | 90% | 0% | too few |
| Again | 713 | 5 | −0.026 | −0.002 | −0.036 | 0% | 10% | at |
| Duel slipped in | 178 | 5 | +0.025 | +0.048 | +0.032 | 0% | 32% | at |
| Typed | 329 | 5 | +0.024 | +0.020 | −0.004 | 6% | 17% | at |

**By unit** (34 fish units with 20 answers from 2 devices) [measured]: 19 under, 6 at, 9 over.

| Unit | Answers | Devices | `pd` − target | `pp` − target | Right − target | `hard` | `easy` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Emperors | 107 | 5 | −0.170 | −0.130 | −0.098 | 50% | 6% |
| Filefishes | 84 | 5 | −0.148 | −0.128 | −0.142 | 49% | 4% |
| Angelfishes | 88 | 5 | −0.137 | −0.055 | −0.084 | 24% | 7% |
| Snappers | 150 | 4 | −0.118 | −0.099 | −0.090 | 33% | 1% |
| Wrasses | 129 | 4 | −0.116 | −0.106 | −0.108 | 40% | 4% |
| Lizardfishes | 104 | 5 | −0.115 | −0.027 | −0.046 | 15% | 11% |
| Soapfishes | 84 | 4 | −0.095 | −0.148 | −0.082 | 61% | 4% |
| Coral breams | 120 | 5 | −0.092 | −0.086 | −0.102 | 41% | 10% |
| Surgeonfishes | 100 | 5 | −0.087 | −0.014 | −0.145 | 13% | 7% |
| Groupers | 105 | 4 | −0.084 | −0.071 | −0.106 | 26% | 6% |
| Squirrelfishes | 90 | 5 | −0.080 | −0.104 | −0.086 | 43% | 7% |
| Rabbitfishes | 110 | 5 | −0.072 | −0.090 | −0.089 | 33% | 2% |
| Cardinalfishes | 110 | 5 | −0.059 | −0.071 | −0.053 | 34% | 10% |
| Species s429 | 38 | 2 | −0.058 | −0.082 | −0.093 | 26% | 0% |
| Goatfishes | 105 | 5 | −0.044 | −0.059 | −0.117 | 24% | 3% |
| Puffers | 95 | 5 | −0.035 | −0.058 | +0.016 | 33% | 5% |
| Species s323 | 22 | 2 | −0.035 | −0.141 | −0.115 | 55% | 0% |
| Sandperches | 96 | 5 | −0.034 | −0.051 | +0.060 | 25% | 9% |
| Damselfishes | 91 | 5 | −0.032 | −0.021 | −0.019 | 10% | 9% |
| Triggerfishes, Soldierfishes, Boxfishes, Anthias, Sweetlips, Butterflyfishes | 82 to 124 each | 4 to 5 | −0.016 to +0.019 | | | | |
| Barracudas | 81 | 4 | +0.036 | −0.040 | +0.045 | 14% | 7% |
| Parrotfishes | 94 | 5 | +0.038 | −0.008 | +0.077 | 15% | 14% |
| Fusiliers | 87 | 5 | +0.041 | −0.025 | +0.073 | 17% | 8% |
| Lionfishes | 62 | 4 | +0.043 | +0.003 | +0.143 | 5% | 8% |
| Sweepers | 86 | 5 | +0.055 | −0.027 | +0.102 | 13% | 5% |
| Spadefishes | 65 | 4 | +0.067 | −0.031 | +0.080 | 15% | 5% |
| Moorish Idol | 71 | 4 | +0.083 | +0.052 | +0.115 | 0% | 25% |
| Shrimpfishes | 67 | 4 | +0.093 | +0.073 | +0.175 | 2% | 43% |
| Trumpetfishes | 72 | 5 | +0.108 | +0.043 | +0.143 | 7% | 35% |

(The units' ids are the fish game's, `fish:family:<name>`; the two species are the game's anonymous species ids.)

**Out of reach (D2)** [measured]:

- By route: the ordinary draw's questions are `hard` 30.4% of the time (806 of 2,651; 90% 29.0 to 31.9%); an Again 0
  of 713 and a duel slipped in 0 of 178 (an Again or a duel with every offer under the band is not served, `model.js`
  `bracketServes`).
- By device, the ordinary draw: D7 40% (359 of 894), D6 31% (372 of 1,184), D8 18% (70 of 380), D4 7% (3 of 41), D2 1%
  (2 of 152). **A unit out of reach is still served: yes**, for every device read.
- These questions are answered right 70% (D6), 75% (D7) and 83% (D8) of the time, the state expected 0.67, 0.69 and
  0.71, against the devices' mean targets of 0.81 (D6), 0.84 (D7) and 0.76 (D8): under the aim for D6 and D7, and the
  state under-predicts them by 3 to 6 points.
- The units most often `hard`, all through the ordinary draw: Emperors (54 of 107), Wrasses (52 of 129), Soapfishes (51
  of 84), Coral breams (49 of 120), Snappers (49 of 150), Filefishes (41 of 84), Squirrelfishes (39 of 90).

## 6. What it means for the next steps [inferred]

- **Step 2 (the served rule reads the state)** has its figures: a mean gap of +1.5 points but a mean size of 5.9, its
  sign set by the format (4 names +3.8, 2 choices −2.3 to −2.5), material for the three busiest devices. Reading `pd`
  would move 23% of today's in-band offers out of the band and 36% of today's below-band offers into it (served offers
  only). The regression after step 2 is this reading again, on the same columns.
- **What step 2 cannot fix**: the one-sided picks (78.5% of the in-band questions; three offers of one unit and format
  rarely straddle the target) and the unit drawn first (30% of the ordinary draws out of reach). Both are PR 9's and
  PR 10's (D2 of the status review), not the prediction's.
- **The corals and the sea slugs are not read.** The coral players have not played the quiz under the bracket. The
  reading needs a second look when they have, at the same gate (the Data issue the status review asks for).
- **Two devices hold 80% of the bracket's rows.** "Per player" here means mostly two players on one day.

## 7. Limits

- One subject, one day, five devices for questions 1 and 3; six devices, mostly fish, for question 2.
- The intervals treat a device's answers as independent; they are not (one session, one unit drawn several times), so
  they are too narrow [inferred]. The verdicts read the means, as declared.
- `of`, `pp`, `pd`, `t` and `ta` are logged to 0.01; the kind read back from them agrees with every logged `bf`. Whether
  an in-band question was a bracket or one side is read from the served chances of `g`, not from the rounded offers
  (section 8).
- The served offer's `pd` is known; the other offers' are not, so what the bracket would have served on `pd` is not
  computed here (section 4's band table is about the served offer only).
- The device is the player's stand-in; the Name column was not read.

## 8. Post-review corrections (Codex on #1869)

Both found by Codex's review of the first head; the same rows (sheet rows 11000 to 15912, the same counts in every
`SEL_V`) were read again read-only on 2026-12-10, the script run again, and the private extract deleted after. No other
figure of the note moved (`results.json`: every block but the kinds, question 1's per-device rows and the baseline is
identical) [measured].

1. **A bracket or one side, from rounded offers** (comment 4865236963). The first run read the kind of an in-band
   question from `of`, `t` and `ta`, which are logged to 0.01, so two offers near the target (0.846 and 0.854 around
   0.85) could read as one side, and one near the band's edge as in or out. The kind is now read from the generator's
   served chances (`g`, `core.js` `genRead`; `model.js` `servedChances`: two offers above 0 in a bracket), which every
   one of the 2,346 in-band rows carries; where `g` is missing, a row whose kind the rounding cannot settle is counted
   apart as ambiguous (none here). **What moved:** a bracket 532 → 505 and one side 1,814 → 1,841, so the bracketed
   share is 21.5% (was given as 22%) and the one-sided 78.5% (was 78%); exact, not bounds. By device, bracketed: D2 4 →
   3, D4 8 → 7, D6 247 → 229, D7 195 → 185, D8 78 → 81. `pp` − target where two offers were mixed: within 0.007 of the
   target (was "within 0.005"; D2 −0.005 → −0.007). Question 1's verdicts, `pd` − target and every other figure of
   section 3's first table are unchanged: they read every in-band row, whatever its kind.
2. **What the baseline would have served** (comment 4865236979). The first run took the question's first offer
   (`of[0]`) for every row; on the rows with `r0` and `s0`, the baseline rule would have served the earlier proposal
   the bracket held back, at `s0`'s chance. It is now `s0`'s chance there (214 rows; no row has `r0` without `s0`), else
   `of[0]`. **What moved:** D6 −0.068 → −0.071, D7 −0.105 → −0.112, D8 +0.009 → +0.008 (D2 and D4 have no such row); the
   bracket now moves the planned chance 1 to 3 points toward the target (was "1 to 2"), and on the rows with `s0` about
   9 points (the proposal held back at −0.18, the question served at −0.09).

## 9. Re-run linked by player (REE-481, 2026-12-11)

REE-481 found that the study tools linked answers by device only, which rule D2 never asked for (it lets agents read
the names; only what is committed is anonymous). The script now reads the canonical extract of `tools/sheetdata/`: each row
keyed to its player (the name turned into a pseudonym P1, P2..., a player's devices joined), every row from the tab's
first answer, the rows of a device never signed in ("~anon") or of a deleted account dropped as the sheet's
`readlog.gs` reads them (pooled photo statistics only), and the rows read and dropped recorded. The Answers tab was read
read-only on 2026-12-11 (rows 2 to 16225, newest row 2026-12-10 23:38), the script run, the private extract deleted
after. `results.json`
now holds this run (players as P labels). Sections 2 to 8 keep the device run's figures and labels [measured].

| | Rows read | Kept | Dropped | Units | `SEL_V` 4 rows | Bracket rows |
| --- | --- | --- | --- | --- | --- | --- |
| Published (rows 11000–15912, by device) | 4,913 | 4,913 | 0 (rows without a device kept, unlabelled) | 6 devices under `SEL_V` 4 | 4,157 | 3,542 |
| Rows 2–16225, by device | 16,224 | 11,958 | 4,266 without a device | 18 devices (7 under `SEL_V` 4) | 4,470 | 3,800 |
| Rows 2–16225, by player | 16,224 | 16,137 | 87 of two devices never signed in | 17 players (6 under `SEL_V` 4) | 4,470 | 3,800 |

- **The fix alone changes nothing here: the same.** On the published rows (up to row 15912) linked by player, every
  figure of sections 2 to 5 comes back to the last digit: each of the 6 devices under `SEL_V` 4 was one player there
  (D2, D4, D6, D7 and D8 are P17, P2, P16, P14 and P3). The bracket is younger than the Device column, so no bracket row
  was ever dropped; only the labels change.
- **On the newer rows** (313 more `SEL_V` 4 answers, to 2026-12-10 23:38), one player (P14, D7 before) played on a
  second device, joined to the first: 1,444 bracket questions, `pd` − target −0.046 [−0.050, −0.041], unchanged.
  Device-linked, the same rows would have shown two devices (−0.043 and −0.058).
- **Question 1 with the newer rows**: 5 players read, 1 hits (P16, −0.021); P17 (D2) now has 36 in-band rows and is
  read, +0.052 [+0.029, +0.075]. By the declared rule (one hit of five), the verdict is **"no"**, where the published
  one was "partly" with four devices read. This moves because P17 crossed the 30-row line on 2026-12-10, not because of
  the linking: the device-linked run on the same rows reads 6 devices with 1 hit.
- **Question 2** (4,403 answers scored by the state, 6 players): `pd` − `pp` mean +0.014 [+0.013, +0.016], mean size
  0.059, 46% over 5 points; by format 4 names +0.037, 2 choices −0.024, an Again −0.024. The same.
- **Question 3 and D2**: 30.4% of the ordinary draws out of reach (863 of 2,837), P14 39%, P16 31%, P3 18%. The same.
