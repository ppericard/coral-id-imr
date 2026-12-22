# The learning rate, tested in the app's own engine: the protocol (REE-474, 2026-12-22)

**Status: a protocol, sections 1 to 5 committed before section 3's simulation was run and before any answer row is read
(rule L11). Section 6, added after, holds that simulation's result: it fails. Sections 7 and 8 compare the update built
since with the full one: it falls short in 5 cells of 16, then in 1 once corrected. Section 9 holds the drift for the real run,
and section 10 gives its result: a gain from a learning rate is not shown, in the corals or in the fish.**
Offline only: nothing here is served, switches a part on, or changes what a player meets. No player is named (rule D2).
The part under test is `core.js` `stateRate` (#1981), which no served model carries. The update of sections 6 to 10 (`cov: 1`,
`stateStepCov`) is not in `main`: it is commit `7d0ef327` of #1984, the engine sections 8.3 to 10 ran on (section 7's first
round: `c481dff4`, in the same PR).

**Pierre's words.** 2026-12-22 16:06 Manila: «Go 1 et 2», on item 2 as put to him, «rejouer l'historique complet avec
le vrai moteur, sans rien changer pour les joueurs». Q466, the same day, ~06:59: «avoir un terme d'apprentissage par
matière, ça me semble juste» and «comparer les trois modes, les trois modèles sur les données historiques». His go
covers the replay. Switching on, the levels and the sea slugs' fallback are not decided by it.

It amends sections 3 and 5 of the [design](2026-12-14-learning-term-design.md). Where the two differ, this note holds.

**Labels (rule W11).** [measured: where], [simulated], [arithmetic], [inferred], as in the design.

## 1. The questions, in one line each

- **Mechanics** (section 3): with the engine's own update, is the margin of the level shown honest once a learning rate
  is one of the parts? It follows from the update's rule alone, so made-up players may decide it.
- **Value and effect** (section 4): on real players left out whole, does a personal learning rate predict the next answer
  better than no growth, and do starting numbers per subject predict better than shared ones? Only the real log may
  decide it.

## 2. What was settled, and what was already seen

### 2.1 The amendments

Accepted by the integrator on 2026-12-22 (between 16:38 and 16:40 Manila), as method choices (design, section 7). **All
nine, the fifth included, were settled before any answer row was read for this test.** The outcome of Q466's offline
comparison on the same histories (#1978) was known.

| # | Amendment | Why |
| --- | --- | --- |
| 1 | Three arms: no growth, shared starting numbers, starting numbers per subject. The control is a rate of `[0, 0]`. The live model, at 4 decimals, is reported beside them | Q466 asks for three. A control at 4 decimals would mix the rounding with the learning rate |
| 2 | The pooled side of every arm comes from one joint fit over the subjects | `folds.py` fits one subject at a time and cannot estimate a mean and a spread they share |
| 3 | A test player is left out of every subject, in every arm and for every number | A shared number would otherwise have seen their other subject |
| 4 | Three contrasts per subject on the next answer, corrected by Holm | Q466's own protocol |
| 5 | The 50-answer forecast is a reading, never a gate. Its result is reported whatever it says | It reads the questions served later, which depend on the answers inside the block; the independent review asks to keep it a diagnostic until the questions are fixed. It was added to the design after five tests on the next answer had not passed |
| 6 | New specimens and repeats are reported apart | The independent review: a gain on repeats alone may be memory of a photo |
| 7 | Predictions are frozen before the answers, and a test on made-up rows shows it | The independent review |
| 8 | "Later rows" are those after row 16,383 | The refit read up to 16,343 and Q466's comparison up to 16,383: none before is new |
| 9 | Section 3 runs before any row is read | If the margin's rule is wrong, the engine changes before the real test, not after it |

### 2.2 What was already explored on made-up players

Before this note, while building #1981, on 2026-12-22. It was exploration, with no bar declared. **It showed that section
3 is likely to fail near the 300th answer**, so section 3 is a confirmation with more players, not a blind test.

- **The engine's own update, no drift** (150 players, 40 units, spreads 1, 0.5 and 0.11, a mean rate of 0.2): the true
  level shown was inside its 95% margin 86 and 89 times in 100 at 300 answers and 95 at 1,000 (two ways of choosing the
  questions). The rate's own margin held 75 to 82 times in 100 at 300 answers and 51 to 55 at 1,000.
- **The same players, every covariance kept**: 93 and 94 at 300, 94 and 96 at 1,000; the rate 96 to 97 throughout.
- **A simplified copy of the update** (300 players): with no drift 83, 89 and 94 at 300, 500 and 1,000 answers; at
  today's drift 88, 95 and 95. Centring the rate's loading, the design's first remedy, gave from 69 to 94 with the centre
  and the count of answers, and did not repair the level's margin reliably.
- **A rate far from the start is only partly recovered**: 0.31 of 0.45 after 1,500 answers from a start of 0.2.

## 3. The mechanics check, on made-up players

### 3.1 The players and the engine

- **The engine is the app's**: each made-up answer goes through `core.js` `scoreAnswer` with the state's inputs. Nothing
  of the update is copied for the verdict.
- **The numbers are the log's** [measured: merged records]. The root's and the unit's spreads are the served models':
  0.7981 and 0.4228 (corals), 0.8479 and 0.491 (fish). The rate's mean and spread are study A's on whole histories, times
  the corals' factor of 1.0781 for their served scale: 0.2128 and 0.1205 (corals), 0.1168 and 0.1065 (fish). The subjects
  have 45 and 93 units, the served models' unit nodes.
- **Three kinds of players, each drawn from the model that scores it**: `flat`, a level with no gain (the control's
  model, a rate of `[0, 0]`); `common`, one rate for all (the mean, a spread of 0); `own`, a rate of their own.
- **Two drifts, in the players and in the model alike**: today's (0.000125 per answer on the level, 0.000206 per answer
  on the unit) and none.
- **Two ways of practising**: `broad` opens a unit every 15 answers, `narrow` every 40, from three units. Each question
  is drawn evenly among the open units, with four choices and its difficulty set for a chance of about 80% from the
  engine's own ability, as the game aims.
- 1,000 players per cell, 1,500 answers each; seeds fixed in the tool. 2 subjects × 3 kinds × 2 drifts × 2 ways: 24 cells.
- Left out, on purpose: the photo memory, the pooled side's uncertainty, the computed guess, the breaks. The question is
  the update's rule with a rate, nothing else.

### 3.2 The bar

- **What is read**: every 25 answers past the 300th, whether the true level shown, a + r · G (the design's section 2.3),
  is inside the engine's mean ± 1.96 standard deviations. The variance is the level's plus G² times the rate's, the
  design's own formula.
- **Three bands**: answers 301 to 499, 500 to 999, 1,000 to 1,500. In each, a player's share of readings inside is one
  value; the coverage is their mean over the players, with a 95% interval of 1.96 standard errors between players.
- **It fails** when, in any band of any cell, the whole interval is under 90%. **It passes** when, in every band of every
  cell, the whole interval is at 90% or over. In between, the measure cannot tell, and it is not a pass.
- The design's sentence can also be read as one figure over all answers past the 300th. That figure is reported beside.
  The bands are the stricter reading, chosen because section 2.2 shows the shortfall early and a pooled figure would hide it.

### 3.3 Read beside, never the verdict

- The band 100 to 300; the rate's own margin; the mean squared z; the margin's half-width in points.
- **`flat` players under the `own` model**: a player who does not learn, scored by a model that expects some.
- **Two other updates on the same made-up answers**, written in the study's tool only: `one`, which keeps a single
  covariance, between the level and the rate; `full`, which keeps every one (on the first 200 players of a cell). They say
  which change would repair a failure. The questions they see are the ones the engine's own ability drew.

### 3.4 What each result leads to

- **It passes**: the tools of section 4 are built, and the work stops before the data is fetched.
- **It fails or cannot tell**: the work stops. The figures go to the integrator with the smallest inert change that would
  repair it, and how the control keeps the same update as the growth arms. No covariance is built before that decision.

## 4. The test on the real log

### 4.1 Rows and players

- The whole Answers tab from its first row, read only through `tools/sheetdata/` (never P, Q or X), kept outside the
  repository and deleted after the runs. The last row read is recorded.
- A **judged answer** is one the replay scores with a logged Expected and a scoring record. A **judged player** has 100 of
  them in the subject (Pierre, 2026-12-11 18:17). Under 5, the measure cannot tell; the sea slugs are expected there.
- Each judged player is left out whole: every device, every subject, in every arm and every number.

### 4.2 The arms

**Amended by section 9**, before any answer row was read: the drift is held, one pair per fold, for the three arms.

All three hold the same parts, the live build's: the root, the unit, the photo part of each subject with the fish's
descriptor prior, the format, the corals' species, photo memory and computed guess. All three run the same update and the
same 8 decimals. In each arm, on the other players: the pooled side and the rate's numbers by the joint fit, then the one
pair of drifts shared by the subjects and the corals' memory by the refit's search, zero allowed.

- **`control`**: a rate of `[0, 0]`.
- **`shared`**: a personal rate per player and subject, one starting mean and one spread for the subjects.
- **`subject`**: the same, with a starting mean and spread per subject.
- **`live`**, beside: the control's numbers with no rate block, so at 4 decimals. It says what the rounding alone does.

The rate's mean and spread take the corals' memory factor as every number of the pooled side does (`served.js` `baseOf`).

### 4.3 The gate: the next answer

- A player's score in an arm is their mean log-loss over their judged answers, each predicted before it moves the state.
- **Three contrasts per subject**: `shared` over `control`, `subject` over `control`, `subject` over `shared`. Each is the
  mean over the players of the difference in their scores, with the one-sided exact sign-flip test, Holm over the three.
- **A growth arm passes in a subject** when its mean gain over `control` is positive and its corrected p is at most 5%.
  **Starting numbers per subject are supported** when the third contrast meets the same bar. Q466 chose them as a design:
  without that support they stay a choice, not a finding.
- Reported with each: the players better and worse, the 95% interval, the gain with each player removed in turn.
- **A second condition for any claim that the learning rate helps** (added by the integrator, 2026-12-22, about 17:14
  Manila, before any answer row was read). The growth arm must pass the bar above over the control under the same update,
  **and** do no worse than the control under today's live update, on the same held-out answers: `live`, with its own
  drifts and memory from the same search. "No worse" is a mean gain over the players at or above 0. **If only the first
  holds, the result is reported as "not shown".** Both comparisons are printed side by side, with their intervals. Why:
  section 7.3 found that the control can predict worse under the new update than under today's. A gain over that control
  alone could come from a weaker control, not from learning.

### 4.4 Read beside, never a second gate

(The 50-answer forecast, the margin's honesty read from it, the few misses and the level shown were read and are withdrawn:
section 13.)

- **The 50-answer forecast** (amendment 5): from the 100th scored answer, whole blocks of 50 only, so a player needs 150
  scored answers; how many players and blocks that leaves is reported. The parts are frozen at the block's start and the
  practice counts advance. Its score, its mean squared z and its share inside 95%, per arm, whatever they say.
- **The margin's honesty in three bands of practice** (100 to 299, 300 to 999, 1,000 or more). It is read from those
  forecasts, so the design's first guard is a reading too. If a growth arm's margin is less honest than the control's, the
  report says so first.
- **New specimens and repeats**, by the classes of `compare.py`: a first answer on a unit; a new specimen of a practised
  unit; the same after 20 answers or more on the unit; any repeat; an unverified identity. Players, answers and mean loss
  per arm.
- **Calibration** in ten bins, overall and per format.
- **A few misses on a settled level**, and **the change of the level shown** (the design's guards 2 and 3), computed by the
  tool as a + r · G, since no reader shows it yet.
- **The rows after 16,383**, alone, if 5 players have 100 judged answers there.
- The drifts, the memory and the rate's numbers each arm finds, with their range over the players left out.
- The design's three variants (a pooled rate, the fading rise, a gain on the answers in the subject) wait for a run of
  their own, after this one, on its own clock.

### 4.5 Checks before the data

On made-up rows only: changing an answer changes no prediction made at or before it, in any arm; a model refuses to
predict a player its fits saw; the control gives the same bytes whatever the rate's update rule; the joint fit recovers
planted rates, shared and per subject.

### 4.6 What each result leads to

The design's section 3.4 holds, with the gate of 4.3 in place of its two judges. No result switches anything on: that is
the design's section 4 and Pierre's.

### 4.7 The runs

Two clocks, each under rule L11's 40-minute cap and the machine slot: the fits, then the replays with their readings. A run
stopped by its clock reads "the measure cannot tell". A run is repeated only for a fault in the tools, named in the note.

## 5. Limits known before the runs

- **The same players again.** Q466's comparison and six earlier runs read nearly the same rows. This is the engine's own
  answer to a known question, not an independent sample.
- **Low power** [arithmetic: the independent review]. At the effect seen so far, one uncorrected test sees it a little
  under half the time with 15 players, less with Holm. An inconclusive result is likely whatever is true.
- **The questions were chosen by the engine in force then**: the log compares predictions, not ways of teaching.
- The descriptors and photo records are today's, not those of the day of each answer.

## 6. The mechanics check's result: it fails [simulated]

Run once on 2026-12-22 by `tools/studies/ree474/margin.js` (record: `margin.json`), after sections 1 to 5
and the tool were committed. **Of the 72 bands under the bar, 51 fail, 11 cannot tell and 10 pass.** Section 4 waits.

### 6.1 The failure is not the learning rate's alone

Coverage of a 95% margin, lowest and highest band of the cells (4 cells, 12 bands each):

| Players, each under their own model | App, today's drift | App, no drift | Level and rate covariance, today / none | Every covariance, today / none |
| --- | --- | --- | --- | --- |
| `flat`: no rate, the live form | 84 to 92 | 62 to 85 | the app's | 93 to 96 / 90 to 95 |
| `common`: one pooled rate | 83 to 92 | 65 to 87 | the app's | 92 to 96 / 92 to 96 |
| `own`: a personal rate | 72 to 96 | 50 to 95 | 91 to 93 / 77 to 89 | 92 to 96 / 92 to 95 |

- **The live form of the state fails too.** The level and the unit deviations are read together, and nothing records that
  they pull against each other. With few units open the level looks surer than it is. A drift hides part of it.
- **A personal rate adds its own shortfall**, the largest with few units open.
- **So the design's fallback does not pass either**: a pooled rate behaves as no rate does.
- `flat` players under the model of `own` are covered 42 to 96 times in 100 by the app, 57 to 96 at today's drift.

### 6.2 What would repair it (exploratory, after the failure, no bar)

`tools/studies/ree474/repair.js`, 400 players in each of the 16 cells of `flat` and `own`, other seeds. A third update,
`arrow`, keeps the covariance of the level and the rate, and each unit's covariance with those two. Two units' own
covariance is read from these, never kept: the same as every covariance while the level does not drift
(`margin.test.js`).

- **Its margin**: 48 bands, none fails; 40 pass and 8 cannot tell with 400 players. Coverage 92 to 96 at today's drift,
  90 to 95 with none.
- **The next answer, the gate of section 4.** For players who learn at their own rate, the gain of the growth model over
  the control, each arm under the same update, on the same answers, in nats per answer:

| Update | Corals (4 cells) | Fish (4 cells) | Share of `arrow`'s gain |
| --- | --- | --- | --- |
| The app's | +0.0017 to +0.0027 | +0.0006 to +0.0007 | 42 to 69% |
| `one`: level and rate only | +0.0019 to +0.0031 | +0.0010 to +0.0011 | 67 to 84% |
| `arrow` | +0.0024 to +0.0044 | +0.0013 to +0.0016 | 100% |

- For players who do not learn, a personal rate costs 0.0007 to 0.0015 under the app's update, 0.0002 to 0.0008 under
  `arrow`.
- **So the app's update would undersell a learning rate in the test itself**, not only in the margin: on these made-up
  players about a third to over a half of its gain is lost [simulated]. How much on real players is not known.

### 6.3 What was decided on it

The integrator, 2026-12-22 (between 16:49 and 16:51 Manila): build `arrow` in the engine, inert, in a PR of its own, and
run the three arms of section 4 on it. It is off, offline and reversible. **Serving it is not decided, and would be
Pierre's.** Section 3 is run again on the built code, with the same bar and the same bands (section 8.3). The two cases not
tried come first (section 7).

One reading is added to section 4.4: **the control under today's update against the control under `arrow`**, on the next
answer and on the margin. It says what the better margin does alone. It is reported apart and never counted as learning.

### 6.4 Limits of this result

- Made-up players, drawn from the model that scores them, with no photo memory, no uncertainty on the difficulties, and one
  unit per question. A fish species also reads its family, which `arrow` was not tried on.
- That the live level's margin is too narrow by the same mechanism on real players is a hypothesis. It may bear on REE-506
  (the corals' margin too sure), whose forecasts also read the unit parts.

## 7. The parts the real replay adds: what `arrow` keeps, and its comparison with every covariance

Sections 7.1 and 7.2 were committed before the comparison ran.

### 7.1 Kept and dropped, for each part `stateParts` returns

`core.js` `stateStepCov`, asked for by a model with `cov: 1`; no served model asks.

| Part | Kept | Dropped, taken as none |
| --- | --- | --- |
| The level and the learning rate | Their covariance | Nothing |
| The unit asked, and every unit already answered | Each one's with the level and with the rate. An answer moves them all | Two units' own, beyond what both share with the level and the rate |
| The unit a species or a genus starts from (its family) | The same as any unit, and it is moved by the species' answers | What the species and its family owe each other directly |
| The photo memory | Nothing: a memory is moved by its own variance, as today | A memory's with the level, the rate, its unit and other memories |
| The pooled side (format, unit, species, photo) | Its variance is in the chance, as today | All: the player's answers never move it |
| The pace and the enlarging habit | Nothing to keep: with the links at 0 they read other observations | Nothing. A model with a link on keeps no covariance at all and takes today's joint update |

A merge of two devices or two accounts keeps none, until the next replay.

### 7.2 The comparison, and when `arrow` falls clearly short

The engine's own `arrow` against a filter that keeps every covariance (`tools/studies/ree474/cases.js`), on the same
made-up answers, under the same reading of a question. 200 players of 1,500 answers in each cell; `flat` and `own`
players; both drifts; the `narrow` practice, where section 3 found the most trouble. Four cases:

- **`family`**: the fish's served units, 65 that start from nothing and 28 that start from one of 14 of them.
- **`family-heavy`**: 31 families with two species each, a harder case than the log's.
- **`memory`**: the corals with their photo memory (spread 0.643, rate 0.000378 per answer), 60 observations a unit.
- **`memory-heavy`**: the same with 10 observations a unit, so that most questions are repeats.

**`arrow` falls clearly short** if, in any cell, one of these holds with its whole 95% interval between players:

1. its level shown is covered under 90 times in 100 in a band of section 3.2;
2. that coverage is more than 2 points under the full filter's, player by player;
3. its next-answer loss is more than 0.0002 nats above the full filter's, for the growth model or the control;
4. the gain of the growth model over the control is more than 0.0002 nats under the full filter's.

0.0002 is about a fifth of the gains read so far on the log (0.0008 to 0.0010). If it falls short, the work stops and is
reported, and section 3 is not run again.

### 7.3 The result: clearly short in 5 cells of 16, all with no drift [simulated]

Run once on 2026-12-22 (record: `cases.json`). By the bar of 7.2 the work stops here. Section 3 has not been run again.
(The family cells had a fault in their made-up answers and were read again: section 12. The count stays 5.)

| Cells | Clearly short | Why |
| --- | --- | --- |
| Today's drift, 8 cells | 0 | |
| No drift, family, 4 cells | 1 (`family`, `own`) | The gain: 0.00029 nats under the full filter's, 0.00135 against 0.00164 |
| No drift, memory, 4 cells | 4 | The level covered 79 to 85 times in 100 past the 1,000th answer; for `memory-heavy`, `own`, the gain too: 0.00043 under, 0.00366 against 0.00410 |

**On the family**, `arrow`'s margin is the full filter's: 92 to 96 in 100, never more than 1 point under it. Its next-answer
loss is up to 0.00023 above, which is what dropping the species' and the family's direct covariance costs. At today's
drift that cost is the same in the growth model and the control, so the gain is not touched (from −0.00001 to +0.00005).

**On the memory, the full filter is short as well**: 80 to 86 in 100 with no drift, 88 to 89 at today's, late in the
history. `arrow` is at most 2.1 points under it. So the covariances are not the cause of the first shortfall.

**Its cause** (exploratory, after the result, 100 players in three of the cells). The step reads an answer's surprise at the
parts' mean, while the chance it predicts folds the uncertainty in (`stateChance`). Each new photo brings a wide memory,
so the two differ at almost every answer, and the level drifts from the truth. The full filter with its surprise read at the
folded chance covers 93 to 98 in 100 where `arrow` covers 78 to 91. Today's engine has the same step.

**For comparison, today's update** in the same 16 cells: the level covered 37 to 85 times in 100.

**The control under today's update against the control under `arrow`** (section 6.3's reading, today's loss less
`arrow`'s): from +0.00009 to +0.00074 on the families, from −0.00130 to +0.00018 with the memory. A better margin does not
always predict better: on players who learn, the control, which has no place for learning, does worse with the memory once
it is surer of what it shares.

## 8. One correction, one more round

The integrator, 2026-12-22, about 17:14 Manila: one round only, under `cov: 1`, in every arm. Inert, offline, reversible.
Sections 8.1 to 8.3 were committed before the corrected update ran.

### 8.1 The derivation

Before an answer, the question's sum η is known as a normal of mean m and variance V. With the guess rate g and the recall
R, the chance of a right answer given η is g + (1 − g) R σ(η). What the state predicts is that chance **averaged over η**:

    p̄(m, V) = g + (1 − g) R σ(κ m)        κ = 1 / √(1 + π V / 8)        (`core.js` `stateChance`)

p̄ is also the likelihood of the answer once η is averaged out: Z = p̄ for a right answer, 1 − p̄ for a miss. For a normal
prior, two identities hold for any likelihood (integration by parts):

    the mean of η after the answer      m + V · ∂ log Z / ∂m
    its variance after the answer       V + V² · ∂² log Z / ∂m²

A part x whose covariance with η is c moves in proportion: its mean by c · ∂ log Z / ∂m, its variance by
c² · ∂² log Z / ∂m². So the surprise and the gain both come from p̄. With p̄' = ∂p̄/∂m = κ (1 − g) R σ(κm) (1 − σ(κm)):

    surprise       u = (y − p̄) · p̄' / (p̄ (1 − p̄))
    information    i = p̄'² / (p̄ (1 − p̄))
    a part's mean      + c · u
    a part's variance  − c² · i

i is the mean of −∂² log Z / ∂m² over the two answers, weighed by the chance the state gives each. That keeps the rule the
state has today: Fisher's information, the same whatever the answer, never negative. **There is no 1 + V h any more.** That
damping is how a step read at the mean allows for V, and averaging over η already does it.

**It never takes more than there is.** V · i ≤ V κ² σ(κm) (1 − σ(κm)) ≤ V / (4 + πV/2) < 2/π, whatever g and R.

**When V goes to zero**, κ goes to 1, p̄ to the chance at the mean, u to today's surprise and i to today's information.
Today's step divides both by 1 + V h, which goes to 1. The two steps then agree, and differ only by terms in V.

### 8.2 What is checked first: single answers against numerical integration

The normal prior times the exact likelihood, integrated numerically, for one answer at a time. On a grid of m (−2, 0, 1,
2.5), V (0.01, 0.1, 0.5, 1, 2), g (0, 0.25, 0.5) and R (1, 0.8): the mean's move for a right answer and for a miss, and the
variance averaged over the two. `margin.test.js` holds it. The corrected step is right if its largest error is under
today's on each of the three, and if both errors go to zero with V.

The result, before the second round (`tools/studies/ree474/step.js`): **it is right by that rule.** The largest error over
m, g and R, of the mean's move in logits and of the variance taken off as a share of V:

| V | Today's step: right, miss, variance | Corrected step: right, miss, variance |
| --- | --- | --- |
| 0.01 | 0.0000, 0.0000, 0.0% | 0.0000, 0.0000, 0.0% |
| 0.1 | 0.0006, 0.0012, 0.1% | 0.0007, 0.0011, 0.0% |
| 0.5 | 0.018, 0.027, 1.0% | 0.012, 0.020, 0.4% |
| 1 | 0.070, 0.088, 2.9% | 0.029, 0.053, 0.9% |
| 2 | 0.240, 0.330, 7.4% | 0.051, 0.104, 1.9% |

What is left comes from the logistic-normal approximation of p̄ itself. For a question of the corals with a new photo and
nothing else unknown (m 1, V 0.41, g 0.25) a miss moves the sum by −0.271 exactly, −0.284 by today's step, −0.273 by the
corrected one.

### 8.3 The second round

The comparison of section 7.2 again, same cells, same bar, seeds 474800 and up, both filters with the corrected step
(record `cases-2.json`). `cases.json` stays as it was read; its step is the code's at commit `c481dff4`. If no cell is
clearly short, section 3 is run again on the engine with `cov: 1`, same bar, same bands (record `margin-arrow.json`). If
either fails, the work stops, with no other repair.

### 8.4 The second round's result: one cell of 16 clearly short, with no drift [simulated]

Run once on 2026-12-22 (record: `cases-2.json`). **By the bar the comparison fails, so section 3 was not run again**, and
no other repair was tried. (The family cells were read again: section 12. The count stays 1.)

**The cell**: `memory-heavy`, no drift, `own`. The gain of the growth model over the control is 0.00290 nats under `arrow`
against 0.00326 under the full filter: 0.00037 under, interval 0.00031 to 0.00042. The growth model predicts as the full
filter's does (0.00002 apart). It is `arrow`'s control that predicts better than the full filter's, by 0.00035. So the
rate's gain is understated there, by 11%.

| | Today's drift, 8 cells | No drift, 8 cells |
| --- | --- | --- |
| Cells clearly short | 0 | 1 |
| The level covered by `arrow`, lowest and highest band | 93 to 96 | 92 to 96 |
| Bands whose interval reaches under 90 (200 players) | 0 of 24 | 8 of 24 |
| The level covered by today's update | 57 to 90 | 37 to 73 |
| Players who learn: the share of the full filter's gain that `arrow` keeps | 98 to 104% | 77 to 98% |
| The same under today's update | 47 to 88% | 36 to 85% |

- **The correction repaired the memory's margin**: `arrow` covers 92 to 96 in 100 with the memory, where the first round
  read 79 to 92.
- **The bar is absolute, so it lets a relative loss through.** On the families with no drift `arrow` keeps 77 to 78% of the
  gain. That is 0.00023 nats, and its interval reaches under the bar's 0.0002, so these cells are not counted short.
- **The control is no longer weaker.** Under `arrow` it predicts better than under today's update in all 16 cells, by
  0.0005 to 0.0008. Section 7.3's warning came with the uncorrected step.
- **Both conditions of section 4.3 are needed.** On the families, for players who do not learn, the growth model under
  `arrow` still beats the control under today's update, by 0.0003 to 0.0004. It loses to the control under the same update.

### 8.5 What the real test could conclude with the drift held at today's value, and what it could not

A proposal for the integrator, not a decision. Section 4.2 lets each arm estimate its drifts, zero allowed. Zero is where
`arrow` is short. Held at 0.000125 and 0.000206 in every arm, the test would stay where no cell was short.

**It could conclude**, on the players of the log and within its power (section 5):

- whether a personal learning rate predicts the next answer better than no growth, by both conditions of section 4.3;
- whether starting numbers per subject predict better than shared ones;
- where a gain sits: new specimens, repeats, a unit's first answers;
- what the new update does alone, control against control.

**It could not conclude**:

- whether the drift falls once learning has its own part, nor whether the margin then narrows with practice, which is half
  of the design's question (its section 1.1). Both need the drift free;
- how large the gain would be at another drift. A drift already follows part of a player's learning, so a held one may
  hide some of the rate's gain, or favour an arm it suits better [inferred];
- anything on the margin of the level by section 3's bar: it has not passed on the corrected update. The cells above are
  narrow practice only, with 200 players.

**One leak to name if it is run that way**: the held drifts were estimated on every player, the held-out ones included. It
is the same in every arm, and small beside two numbers for the whole log [inferred], but it is not a clean hold-out. Two
drifts estimated on the other players under the control, then held for every arm, would close it, if they stay away from 0.

## 9. The run with the drift held: the last amendments

The integrator, 2026-12-22, about 17:33 Manila, on section 8.5: run the real test with the drift held. A choice of method,
within the replay Pierre launched at 16:06. **Everything in this section was committed before any answer row was read**, and
no bar, arm or subset changes after a real result is seen. Anything looked at afterwards is labelled exploratory.

### 9.1 The drift (in place of section 4.2's search per arm)

- **One pair per fold**: the level's drift and the unit's, one pair for every subject, each answer weighing the same, zero
  allowed (the refit's decided recipe, `refit.js` `estimate`). It is estimated under the `control` arm, on the live
  build's pooled side, on the other players only. The test player is out of every subject. It is then **held for the three
  arms**. This closes the leak section 8.5 names.
- The corals' memory is searched with it under `control`, then again in each growth arm with the drift held.
- `live` keeps its own pair and memory, from the same search under today's update.
- **A low pair.** Today's values are 0.000125 (level) and 0.000206 (unit). If a fold's pair is under half of either, the
  comparison of section 7.2 is run again (`cases.js`, same bar, seeds 474900 and up) with the lowest level drift and the
  lowest unit drift met in any such fold, together. If `arrow` is clearly short there, every result is given with and
  without those folds, and nothing is claimed that needs them.

### 9.2 What this run cannot conclude, whatever it finds

- Whether the drift falls once learning has its own part.
- Whether the margin of the level then narrows with practice.
- How large the gain would be at another drift. A held drift already follows part of a player's learning.

Beside any gain, one known limit is given: with no drift, on made-up players, `arrow` understated the rate's gain by 11% with
the photo memory and by 22 to 23% with families (section 8.4).

### 9.3 The outcomes and their words, per subject

"No worse than the live control", a mean gain at or above 0 over `live`, is a necessary condition. **It is never evidence by
itself**: section 8.4 shows growth arms meeting it on players who do not learn.

| Outcome | When | The words |
| --- | --- | --- |
| **helps** | A growth arm passes section 4.3's bar over `control` (mean gain above 0, corrected p at most 5%) **and** its mean gain over `live` is at or above 0 | "A personal learning rate helps predict the next answer." With the arm that shows it |
| **not shown** | The run is complete, at least 5 players are judged, and no growth arm meets both | "A gain from a learning rate is not shown." Always followed by: this does not say that players do not learn, nor that the rate is useless; the test sees an effect of the size read so far less than half the time |
| **cannot tell** | Under 5 judged players; or a run stopped by its clock; or a "helps" that holds only with folds section 9.1 sets aside | "The measure cannot tell." |

The third contrast has its own line: starting numbers per subject are "supported" when they beat the shared ones by the same
bar, else "not shown to be better". No outcome switches anything on.

### 9.4 Section 3 again, at today's drift only

The 12 judged cells at today's drift, on the corrected update, same players, same bands, same bar (`margin.js run --arrow
--today`, record `margin-arrow.json`). **The no-drift cells are out of scope for this run. They have not passed.** If a band
fails, or cannot tell (section 3.4), the work stops.

### 9.5 Details fixed for the tools

- **Subjects**: the corals and the fish give the shared starting numbers and the drift. The sea slugs (two players at the
  refit) are counted and not fitted.
- **The live build**: the part per photo for both, with the descriptor prior for the fish; the corals' species, memory and
  computed guess. A part's spread at 0.02 or under is 0, the rate's too: the rate is then one pooled number.
- **The 50-answer forecast** counts what two answers share through the player's parts, the pooled nodes and the memories
  (`refit.js`'s completed reading), with the covariances an arm keeps.
- **A few misses on a settled level** is read as the worst fall of the level shown over 20 answers, every 10 answers past
  the 500th. The fall on a single miss is left out: it needs a replay per answer.
- **The level shown** takes, as the subject's units, the units the arm's pooled side holds.
- The rate's count is the engine's own (every replayed answer on the unit); the offline fit's also counts the few
  surprise-photo answers the replay leaves out.

### 9.6 Before the data: section 9.4's result, the checks and the rehearsal [simulated]

- **Section 3 at today's drift passes**: 36 bands of 36, the level covered 94 to 97 times in 100. The no-drift cells were
  not run.
- **The checks of section 4.5** hold on made-up answers (`ratetest.test.js`, `test_ratefit.py`): an answer changed moves no
  prediction at or before it, in the four arms; a fit that read the player is refused; the control's update keeps no
  covariance with a rate; planted rates are found, shared and per subject.
- **The whole run was rehearsed** on 16,071 made-up answers of the log's size, from made-up replies of the sheet to the
  tables (`rehearse.js`), then on a third of that with fish species asked under their families. Both ended under the cap.
- **Two things the rehearsal said.** The fit finds a planted mean rate without bias, but loosely: 0.05 to 0.19 for 0.12 over
  12 made-up fish logs. And the search can choose no drift at all when the made-up players have none, so section 9.1's low
  pair can happen.

## 10. The runs on the real log

### 10.1 The first run, and the fault that has it repeated

Read on 2026-12-22, 18:24 Manila: rows 2 to 16,383, the tab's last. 16,382 rows, 117 of devices never signed in and 16
surprise photos dropped; 17 players. **No row is newer than Q466's comparison**, so section 4.4's later rows are none.

The first run gave **not shown** for both subjects [measured: `results-rate-first.json`]:

| | Corals, 13 judged players | Fish, 12 judged players |
| --- | --- | --- |
| `shared` over `control` | +0.00110, corrected p 0.31 | +0.00103, corrected p 0.073 |
| `subject` over `control` | +0.00092, corrected p 0.31 | +0.00085, corrected p 0.073 |

**A fault in a tool, found by comparing the `live` arm with the refit's own figures.** The fish agree (0.40197 against
0.40198). The corals did not: 0.46445 against 0.45673. `../ree395/rewrite-pr7/replay.js` `subjectDescriptors` looked up a
coral's growth forms by its bare name, where the rated world's units carry the scheme's ids since #1941 (REE-256). Every
coral lost its forms without an error, so the computed guess was fitted without them, in the four arms alike. The corals
were not the live build section 4.2 declares.

Corrected, the `live` arm alone reads 0.45810. No growth arm was looked at under the correction before this was written.
**The replays are run again on the same fits** (section 4.7: a run is repeated only for a fault in the tools, named here).
No rule, arm, subset or bar changes. The guess enters neither the fits nor the search of the drifts and the memory, and the
fish carry none: their figures must come out the same to the last digit, which checks the repeat.

### 10.2 The result [measured: `results-rate.json`]

The repeat gave the fish, and every drift, memory and rate, the same to the last digit. All 15 left-out players finished,
each run under its cap.

**Corals: a gain from a learning rate is not shown. Fish: a gain from a learning rate is not shown.** This does not say that
players do not learn, nor that the rate is useless: the test sees an effect of the size read so far less than half the time.
**Starting numbers per subject are not shown to be better than shared ones**, in either subject.

Mean gain per answer in nats, players as the unit; positive when the first arm predicts better:

| Corals: 13 judged players, 5,380 answers | Mean gain | 95% interval | Better, worse | p | Corrected p |
| --- | --- | --- | --- | --- | --- |
| `shared` over `control` | +0.00113 | −0.00081 to +0.00306 | 9, 4 | 0.115 | 0.34 |
| `subject` over `control` | +0.00093 | −0.00092 to +0.00277 | 9, 4 | 0.146 | 0.34 |
| `subject` over `shared` | −0.00020 | −0.00064 to +0.00023 | 7, 6 | 0.81 | 0.81 |
| Beside: `shared` over `live` | +0.00098 | −0.00119 to +0.00315 | 9, 4 | | |
| Beside: `subject` over `live` | +0.00078 | −0.00158 to +0.00314 | 8, 5 | | |

| Fish: 12 judged players, 8,544 answers | Mean gain | 95% interval | Better, worse | p | Corrected p |
| --- | --- | --- | --- | --- | --- |
| `shared` over `control` | +0.00103 | −0.00007 to +0.00214 | 9, 3 | 0.030 | 0.073 |
| `subject` over `control` | +0.00085 | −0.00001 to +0.00171 | 9, 3 | 0.024 | 0.073 |
| `subject` over `shared` | −0.00018 | −0.00045 to +0.00008 | 4, 8 | 0.91 | 0.91 |
| Beside: `shared` over `live` | +0.00119 | −0.00008 to +0.00245 | 8, 4 | | |
| Beside: `subject` over `live` | +0.00101 | −0.00005 to +0.00206 | 8, 4 | | |

Mean loss, `control` / `shared` / `subject` / `live`: corals 0.45824 / 0.45711 / 0.45732 / 0.45810; fish 0.40181 / 0.40078 /
0.40096 / 0.40197. The second condition (no worse than `live`) holds in both subjects. The first does not.

**The new update alone**, the control under `arrow` over `live`: corals −0.00015 (−0.00240 to +0.00211), fish +0.00015
(−0.00078 to +0.00109). It changes nothing that can be seen, and is not learning.

**The low pairs.** The held level drift was 0.000134 to 0.000208 over the 15 folds, the unit's 0 to 0.00141. Two folds had a
unit drift under half of today's. At the lowest pair, 0.000134 and 0, `arrow` was clearly short in one made-up cell of 8, by
its next-answer loss (`cases-low.json`). So both readings are given. Without the two folds, 11 coral and 10 fish players:

| `over control` | Corals | Fish |
| --- | --- | --- |
| `shared` | +0.00102, corrected p 0.54 | +0.00110, corrected p 0.14 |
| `subject` | +0.00073, corrected p 0.54 | +0.00089, corrected p 0.14 |

The outcomes are the same. (With the family cells read again, `arrow` is short in none of the 8 cells at that pair, so the
reading on all the folds stands alone by section 9.1: section 12.)

### 10.3 The declared readings, never a gate

Where the gain sits, `shared` over `control` (players better, worse):

| | Corals | Fish |
| --- | --- | --- |
| First answer on a unit | +0.0113 (8, 5) | +0.0047 (6, 5) |
| New specimen, practised unit | +0.0005 (7, 6) | +0.0003 (5, 6) |
| The same, after 20 answers or more | −0.0033 (3, 4) | −0.0034 (4, 6) |
| Any repeat | +0.0035 (9, 4) | +0.0070 (10, 1) |
| Unverified identity | −0.0041 (3, 10) | +0.0041 (7, 4) |

- **On new specimens of practised units, where learning should show, the gain is near nothing.** It is larger on repeats and
  on first answers. The fish have no photo memory in the live build, so their rate may stand in for one [inferred]. These
  are subsets of the same few players, with no correction: they say where to look, not what is so.
- **Calibration gap** in points: corals 1.75 / 1.93 / 2.10 / 2.12, fish 1.09 / 1.01 / 0.98 / 1.51.
- **The rates found**, over the folds: shared mean 0.14 to 0.18, spread 0.05 to 0.14. Per subject: corals 0.15 to 0.22, fish
  0.10 to 0.17.
- Formats: in the record.
- Three declared readings are withdrawn: section 13.

### 10.4 What this run cannot conclude

- Whether the drift falls once learning has its own part.
- Whether the margin then narrows with practice.
- How large the gain would be at another drift. Beside any gain stands the known limit: with no drift, on made-up players,
  `arrow` understated the rate's gain by 11% with the photo memory and by 22 to 23% with families.
- Anything new about these players: every row was already in Q466's comparison, and the sizes agree with it (+0.0008 for the
  corals, +0.0010 for the fish).

The raw replies, the extract, the name map, the exports, the fits and both private reports were deleted after the run.

## 11. What was decided

The learning rate gives no reason to merge the `cov: 1` update now: the integrator's call, 2026-12-22. It can be reopened if
a later test needs it. Nothing about activation is decided.

## 12. A fault in the family cells of sections 7 to 9, and those cells read again

Found by Codex on #1984. **The made-up answers of the `family` and `family-heavy` cells did not follow the model they were
compared with.** A species' chance held its family's part from its first question, where the app (`core.js` `stateParts`)
and the full filter read that part only once the family has been asked. In those cells 8% of the species were met before
their family. That is 0.3% of the answers: about 4 of a player's 1,500, 2 of them past the 300th.

Nothing else has the gap: `margin.js` and `repair.js` hold no families, `rehearse.js` already waits for the family's first
question, and the memory cells have none.

**A second limit, seen on the way: `family-heavy` is not harder than `family`.** Both open the same 40 units in 1,500
answers, 14 families and 26 of their species, so they are two draws of one case. Two answers in three are on a species: more than
section 7.2 says of `family`, which counts the 93 units, not those opened. The cells are kept as declared.

The generator is put right (`cases.js` `truthOf`), and the 20 family cells of the three records are read again: same bar
(section 7.2), same players' seeds, the engine each record ran on. The figures of sections 7.3, 8.4 and 10.2 stay as they were
read. This was committed before the cells ran again.

### 12.1 The cells read again [simulated: `cases-families.json`, `cases-2-families.json`, `cases-low-families.json`]

| Family cells | First read | Read again |
| --- | --- | --- |
| Section 7.3, 8 cells: clearly short | 1, the gain (`family`, no drift, `own`) | 1, the same cell for the same reason |
| Its gain against the full filter's | 0.00135 against 0.00164 | 0.00134 against 0.00162 |
| Section 8.4, 8 cells: clearly short | 0 | 0 |
| The level covered by `arrow`, today's drift, none | 93 to 96, 92 to 96 | 93 to 96, 92 to 96 |
| The gain kept with no drift | 77 to 78% | 77% |
| The gain kept at today's drift | 100% | 100% |
| Section 10.2's lowest pair, 4 cells: clearly short | 1, a loss 0.00027 (from 0.000201) above | 0, 0.00026 (from 0.000191) |

- **Sections 7.3 and 8.4 keep their conclusions**: 5 cells of 16 clearly short, then 1. That one is a memory cell, which
  the fault does not touch.
- **The understatement with families and no drift stays**: 23% in both cells, where 22 to 23% was read.
- **One verdict changes, and no outcome**: at the lowest pair of drifts the real run met, `arrow` is clearly short in none of
  the 8 cells, where one was, by a hair (the bar is 0.0002). By section 9.1 the real result then needs no second reading
  without the two folds. Section 10.2 gave both, and both say not shown.
- On players who do not learn, section 8.4's gain of the growth model over the live control is 0.0002 to 0.0004 on the
  families, where 0.0003 to 0.0004 was read. Both conditions of section 4.3 are still needed.

**The real-log result of section 10 does not depend on these cells.** It reads real answers, through the app's engine and the
fits, and no made-up one. What rested on the cells is the decision to run it (section 9): no cell of 8 clearly short at
today's drift, which holds. Section 3 at today's drift, the other ground, holds no family.

## 13. Three readings withdrawn

Sections 4.4 and 9.5 promised these readings whatever they said. **They were read, the tool was wrong, and they are
withdrawn**: the integrator's call, 2026-12-22. Codex found both faults on #1984.

| Withdrawn | Why |
| --- | --- |
| The level shown against `live`, and its worst fall over 20 answers | The tool looked a unit's answers up by the scheme's id where the replay's records hold the tools' spelling. It found none, so what the rate had gained was left out and the level was the root alone |
| The 50 answers ahead: coverage, squared z, score, and the margin's honesty in the three bands of practice | What two answers on one observation share was read at the variance its memory had when last met, not at the wider one it has gone back to by the question's clock. The count looked surer than the model said |

The second fault concerns the corals alone, since the fish have no memory in the live build. The fish's forecasts are
withdrawn with it: they are the same code, and nobody has checked them apart.

- **The gate does not use them.** The losses, the contrasts, the p values, the outcomes of section 10.2 and the table of where
  the gain sits (10.3) come from the replay's own chance before each answer. The readings came after, from replays of their
  own. The calibration gap reads those same chances and stands.
- **Nothing is concluded on them**: not on the margin of any arm on real answers, nor on REE-506, nor on how the level shown
  would move. The sentence that the update does not repair the corals' margin is withdrawn too.
- **The log is not read again for them.** Their code is out of `ratetest.js` and their figures out of both records. The old
  figures stay in the PR's history, at commit `63516be7`.

**The parts that stay were checked once for the same two faults**, on made-up answers through the real preps and fits, for
both subjects. Ids: every question of the players fitted finds its unit, species and photo node; every format, descriptor
centre and guess descriptor is found; each answer's class and outcome are joined by its sheet row. Clocks: the fit's practice
count is the replay's at every answer; the chance scored is the one the state held just before the answer; the full filter of
`cases.js` relaxes a memory as `core.js` `stateMem` does. No other case was found.
