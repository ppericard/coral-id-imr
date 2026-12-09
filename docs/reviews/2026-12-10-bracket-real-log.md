# The bracket on the real log, and the gap between the two predictions (REE-395, 2026-12-10)

**Status: a study (read-only, Part of REE-395).** It changes no code of the app, no sheet tab and no rule. It is step 1
of section 5 of the status review (`docs/reviews/2026-12-09-engine-rewrite-status.md`, branch `claude/rewrite-status`),
which Pierre placed before PR 9 on 2026-12-10 at 06:46 Manila, on the review's question 1: «on va suivre ta
recommandation de les insérer avant la pull request numéro 9». It is the bracket's real-log reading (the review's
section 4.1, row 2; docs/LEARNING.md "The bracket", "The reading") and the size of the review's drift D1. Written against
`origin/main` at `fffcff36`. No player is named (rule D2): devices stand in for players and appear as local labels D1,
D2..., in order of first appearance in this extract.

**Pierre's question.** On 2026-12-07 at 14:09 Manila (chat, as the decision record
[2026-12-07-bracket-served.md](../decisions/2026-12-07-bracket-served.md) quotes it; it is not in `docs/ANSWERS.md`):
«Cette refonte du moteur devrait être une priorité maintenant, parce que j'ai des RAs qui jouent tout les jours en ce
moment, et leurs taux de réussite moyen ne sont pas ceux qu'on attend du moteur». The bracket was served on 2026-12-07
20:41 to answer it. This reading says whether it does.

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
