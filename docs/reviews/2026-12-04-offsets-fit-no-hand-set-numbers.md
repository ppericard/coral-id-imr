# The format and memory offsets fitted with no hand-set number, for every subject: design note (REE-393)

**Status: a design note (docs only).** It changes no code, no sheet tab and no rule. It lists every hand-set number in
the fit of the per-format offsets and the photo memory offsets, proposes a replacement derived from the data, and
measures it on a read-only extract of the real answer log (rule L12). The design goes to Pierre (section 9). Written
against `origin/main` at `a6250c75`, after the REE-55 build design
(`docs/reviews/2026-12-04-fish-offsets-build-design.md`, #1773, open at writing: its section 4 and option C).
Revised after review: the per-subject model measured with its scale integrated (it was judged from a best-value variant
before), the recommendation changed from the model across subjects to the per-subject one (section 7), and the fold's
memory refits pinned to positions in the log (section 6).

**Labels (rule W11).** [decided]: Pierre's words or a decision record, quoted. [code]: read in the code at `a6250c75`.
[measured]: computed for this note on the extract (section 4). [research]: an outside source, with the public terms it
was found by and whether it was read at the source. [inference]: this note's own reasoning. No player is named (rule D2).

**Words.** An **offset** is a number in logits added to the app's log-odds of a right answer. A **format offset** d_f
(`core/elo.js` `fmtFit`): how much easier format f (k4, k2, typed…) is than the guess rate 1/k explains. A **memory
offset** m_j (`MEM`): how much easier a photo is for a player who has seen it, by bucket j (1 shown never right, 2 right
once, 3 right twice or more; bucket 0, new, is the reference). A **cell** is one subject's offset for one format or one
memory bucket (coral k2, fish bucket 3…). **Shrinkage**: an estimate from few answers is pulled toward a common value,
the more the fewer its answers.

## 1. What is decided, and the constraints

- **Pierre's aim** [decided]: Pierre, 2026-12-04 06:16 Manila, on REE-26 option B's hand-set prior: «C'est quoi ces
  seuils arbitraires en dur?????? Pas du tout l'esprit de l'app. On cherche justement à s'en débarasser». He said it of
  a number proposed on REE-26; REE-393 (the integrator, 2026-12-04) applies his last sentence to the offsets' fit:
  "the per-format and memory offsets are fitted with no hand-set number. Every subject uses one method (rule S1)". This
  note keeps that scope: the offsets' fit, not the whole engine (section 2.3 lists what it leaves out).
- **What counts as hand-set** [decided: REE-393's brief from the integrator]: a structural constant (the guess rate
  1/k, 0 for "no effect before any data") is allowed; anything else set by hand is not. A threshold for "enough data" is
  replaced by shrinkage, which handles a small n by itself.
- **Order** [decided: REE-393, "Sequence (integrator's call, 2026-12-04)"]: the fish and sea slug switch (REE-55) is
  built first and adds no number; this change follows, for every subject at once.
- **One engine** [decided: rule S1]: one fit, the same for every subject; no per-subject number
  (`tests/subjects_parity.test.js`).
- **The simplest algorithm that works** [decided: rule L11]: between two methods the real log cannot tell apart, the
  simpler one.
- **The question this change answers** (rule L11): a value question ("which number?") turned into a method. No
  simulation decides it; the real log does where it can (rule L12), and the logic of the method decides the rest.

## 2. The hand-set numbers in the offsets' fit today

### 2.1 The numbers this design removes

| Number | Value | What it does | Where [code] | Measured effect today [measured] |
| --- | --- | --- | --- | --- |
| `FMT.N` | 20 answers | A format with fewer trusted answers gets no offset at all (0), however clear its answers | `core/elo.js` `fmtFit` (`if (L.length < FMT.N) return`); served by `tools/sync/src/stats.gs` `statsOut_` as `fmt`; read by `model.js` `pfmt`, `core/elo.js` `fmtOff` (absent = 0) | 8 of 23 cells are under 20 answers and served 0: coral exam (3); fish duel (12), exam (17), find (15), k3 (10); sea slug find (5), qduel (4), typed (4); one answer more turns a cell from 0 to its estimate |
| `FMT.SD` | 1 logit | The prior N(0, 1) on every format offset: how far an offset may go from 0 with few answers | `core/elo.js` `fmtFit` (`gr = -d / FMT.SD ** 2`, `h = 1 / FMT.SD ** 2`) | The data put the spread of a subject's offsets at 0.4-0.7 (section 4.2): the prior's variance of 1 is two to six times the data's, so a small cell is shrunk less than the data say |
| `MEM.N` | 10 answers | The weight of the memory prior, in answers at 80% right with 4 choices: precision τ = 10 × 0.135 = 1.35 (a prior SD of 0.86) | `core/elo.js` `MEM`, `eloReplay`; `tools/sync/src/stats.gs` `MEM`, `statsStep_` (`tau = MEM.N * infoAt_(1, 4)`) | Coral bucket 3 (200 answers) moves from −0.38 to −0.51 to −0.99 with `MEM.N` at 1, 10 and 100 (section 4.3): the online update makes the prior weigh on a well-sampled bucket too |
| `MEM.PRIOR` (from `PHOTO_W.NEW` 0.5 and `PHOTO_W.KNOWN` −1) | [0, −0.5, −0.5, −1.5] | Where each memory bucket starts and is shrunk toward; the whole memory of a subject the sheet does not rate | `core/elo.js` `MEM`, `memOf` (fallback); `stats.gs` `MEM`, `statsNew_`; `model.js` `PMEM0` (the fish and sea slugs until REE-55, any subject before its first reply) | Fish bucket 3 is −1.53 on 4 answers, the prior itself; sea slug buckets 1 and 3 have no answer and serve −0.5 and −1.5 |
| `PHOTO_W.N` in the memory fit | 10 answers | Weighs each answer in the memory fit by n / (n + 10), n the player's answers so far; the format fit weighs every answer 1 | `core/elo.js` `eloReplay` (`w`); `stats.gs` `statsStep_` (`wt`) | Weighed or not changes the coral buckets by 0.01-0.02 (section 4.3); the two fits disagree on the rule [code] |
| The online memory update | (no number) | The memory offsets move one answer at a time inside the photo replay, so early answers take big steps and the result depends on order | `eloReplay`, `statsStep_` | It is why `MEM.N` matters on a bucket with 200 answers (above) |

### 2.2 What stays, and why

- **Structural** [inference]: the guess rate 1/k (and 0 for typed); 0, "no effect", as the centre every offset is
  shrunk toward and the value of a cell with no answer; the four memory buckets themselves (a model's categories, not a
  tuned value); the logged expectation e as the base the format fit reads ("Per-format offsets", LEARNING.md: the
  guess rate and the offset are not identifiable together).
- **Numerical** [inference]: the clamp of e to 1-99% before its logit, the grid the fit is computed on (offsets from −4
  to +4 logits, step 0.04; scales from 0 to 2 logits), rounding to 0.01. Widening the scale grid to 4 logits moved no
  offset by more than 0.02 [measured]. Newton's step clamp, 50 iterations and 1e-6 go with `fmtFit`'s Newton loop.

### 2.3 Hand-set numbers near the fit but not of it (left out, named)

- **Who enters the fit**: `TRUST.N` (10 answers) and `TRUST.Z` (1.645) in `trustOf` decide whose answers rate the
  photos, the confusions and both offsets [code]. A data-derived replacement would weigh each player by the posterior
  chance that they play rather than guess, from a two-part mixture (one part at chance) [inference]. It changes the photo
  ratings and the confusions too, so it is a change of its own, not this one.
- **The photo replay the memory fit sits in**: `PLAYER0` (−1), the +0.5 for a single view in the replay's difficulty,
  the photo step 0.8 / (1 + n / 10), the player step 0.6 / (1 + n / 40), `GENUS_K` (0.4) [code]. They set the
  expectation x the memory offsets are fitted against; `GENUS_K` was chosen on the real log (LEARNING.md "Hierarchical
  photo Elo"). Out of scope here; a follow-up issue can list them the same way.

## 3. The method: shrinkage estimated from the data, one fit for both offsets

**The model** [research, then inference]. Each subject's offsets, its formats and its memory buckets together, are
drawn around 0 with one spread S for that subject:

- offset(s, c) ~ N(0, S_s²) for every cell c of subject s; **S_s is estimated from that subject's own offsets**, and
  integrated over under a uniform prior (computed on the grid of section 2.2), not fixed at a best value.
- The likelihood of a cell is its answers' own: for a format point, P(right) = g + (1 − g) σ(x + d), x the logged
  log-odds as `fmtFit` reads them today; for a memory point, P(right) = g + (1 − g) σ(x − a m), x the replay's log-odds
  before memory and a the share of the question's photos in that bucket.
- The served offset is the posterior mean of the cell. **No threshold**: a cell with few answers stays near 0 by
  itself, as far as the subject's own spread allows; a cell with none is 0 (structural), as a format absent is today.
- **One batch fit for both offsets.** The memory offsets are fitted like the format offsets, on points the fold keeps
  (section 6), instead of the online update: no `MEM.N`, no `MEM.PRIOR`, no order effect, and every trusted answer
  weighs 1, as in the format fit (`PHOTO_W.N` leaves the memory fit; it stays in the photo ratings).
- **The alternative across subjects (option C, section 7)**: offset(s, c) = μ_c + u(s, c), an effect shared by the
  subjects plus the subject's deviation, μ ~ N(0, σ²), u ~ N(0, τ²), σ and τ integrated. A subject's unanswered cell
  then starts from the other subjects' effect instead of 0. Measured beside B in section 4; the log cannot tell them
  apart, and C needs every subject's points to serve one (section 6).

**Sources.**
- Estimating the shrinkage from the spread of the groups themselves is empirical Bayes [research: Efron and Morris,
  "Data analysis using Stein's estimator and its generalizations", JASA 1975, cited from memory, not read at the
  source; query "empirical Bayes shrinkage estimating the prior variance from the data Stein estimator", as in #1773].
- Partial pooling, between "every cell alone" (no pooling) and "one value for all" (complete pooling), with the amount
  set by the estimated variance [research: Gelman and Hill, *Data Analysis Using Regression and
  Multilevel/Hierarchical Models*, 2007, ch. 12, cited from memory]. The normal-approximation form of the same idea,
  one deviation variance estimated across studies, is the random-effects meta-analysis [research: DerSimonian and
  Laird, "Meta-analysis in clinical trials", Controlled Clinical Trials 1986, cited from memory].
- **Why integrate the spread rather than plug in its best value**: the point estimate of a hierarchical variance can
  sit at 0 when the groups are few, which pools everything into one value; a uniform prior on the standard deviation is
  the recommended default, a half-t when the groups are very few [research: Gelman, "Prior distributions for variance
  parameters in hierarchical models", Bayesian Analysis 2006, abstract read; Polson and Scott, "On the Half-Cauchy
  Prior for a Global Scale Parameter", Bayesian Analysis 2012, abstract read; both found through the Consensus search
  with the query "prior distributions for variance parameters in hierarchical models few groups uniform half-Cauchy"].
  The half-t needs a scale set by hand, so this design takes the uniform prior, which needs none [inference]. The real
  log shows the collapse twice (section 4): the sea slugs' best-value spread is 0, and so is the best-value deviation
  across subjects of the memory buckets fitted alone.
- A format as a property that shifts a question's difficulty is the linear logistic test model's form [research:
  Fischer 1995, as cited in #1773 section 4]; option C's shared effect with a deviation per subject is that form with a
  random effect [inference].

## 4. Measured on the real log (rule L12)

**The extract** [measured]. The Answers tab, rows 2-10,046, read through the Sheets connector (`get_values`) in ranges
of 1,000 rows on 2026-12-04 (Manila morning), pseudonymised at once (P1-P18), kept in the session's scratchpad and
deleted after; nothing committed. 10,045 answers logged 2026-11-01 17:47 to 2026-12-03 22:29 Manila: corals 6,266,
fish 3,601, sea slugs 168. The scripts call `core.js` `trustOf`, `fmtPoint`, `fmtFit`, `fmtOffsetsOf` and
`photoMemOf` as the sheet runs them, per subject.

**Reproduction check** [measured]. The refit of today's coral format offsets (k2 1.21, k3 1.18, k4 0.26, qduel 0.19,
again 0.10, typed −0.59) is within 0.03 of the offsets logged in the latest coral scoring records (`o`: 1.23, 1.17,
0.25, 0.18, 0.11, −0.62). The Duel tab is the exception: logged 0.25-0.27 on 2026-12-03, refitted −0.02 with that day's
500 duel answers in; the sheet's served value follows its fold and leaves out the ids it excludes, which the extract
cannot see [inference]. The script's copy of the memory replay gives exactly `photoMemOf`'s offsets for the three
subjects.

**How the variants are compared** [measured]. Leave one player out: each trusted player's answers are predicted with
offsets fitted without them; log-loss, mean predicted, observed and right − expected per subject; players with 20
format answers or more for the formats, every player with repeat answers for the memory; players are the unit (rule
L12). The memory points' x comes from today's replay, an approximation of the build's (section 6).

### 4.1 Variants compared

- **B** (the design): one spread per subject over its formats and memory buckets, integrated.
- **C**: the model across subjects (section 3), σ and τ integrated, formats and memory buckets fitted together.
- Today: **V0** (`fmtFit`: `FMT.N` 20, `FMT.SD` 1) and the online memory fit (`photoMemOf`); **MB** its batch analogue
  (today's prior and weights, on the same points), the memory reference for the leave-one-out table.
- Exploration, formats only: **V1** `FMT.N` removed, `FMT.SD` kept; **V2** one spread per subject at its best value;
  **V3** one spread for every cell of every subject, best value; **V4** C at the best σ and τ; **V5** C integrated, on
  the formats alone. Memory only: **ME** C on the memory buckets alone, best τ.

### 4.2 Format offsets

**The spreads the data give** [measured]: B integrated, corals 0.71, fish 0.60, sea slugs 0.39 (posterior means); at
their best values (V2) 0.70, 0.45 and **0** for the sea slugs, whose three cells with many answers are too few to place
a spread: the collapse of section 3, which the integration avoids. C: σ 0.42, τ 0.46. Hand-set today: 1.

| Cell | Answers | Right % | Mean e % | V0 today | **B** | C | V1 | V2 | V3 | V4 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| coral again | 953 | 76.6 | 75.0 | 0.10 | 0.09 | 0.09 | 0.09 | 0.09 | 0.09 | 0.09 |
| coral duel | 713 | 75.3 | 74.8 | −0.02 | −0.02 | −0.03 | −0.02 | −0.02 | −0.02 | −0.03 |
| coral exam | 3 | 100 | 92.0 | (0) | 0.13 | 0.22 | 0.24 | 0.12 | 0.07 | 0.23 |
| coral k2 | 1,438 | 84.4 | 70.4 | 1.21 | 1.20 | 1.18 | 1.21 | 1.20 | 1.19 | 1.18 |
| coral k3 | 216 | 81.0 | 64.4 | 1.18 | 1.11 | 1.10 | 1.18 | 1.12 | 1.06 | 1.11 |
| coral k4 | 2,657 | 79.4 | 75.7 | 0.26 | 0.25 | 0.26 | 0.26 | 0.25 | 0.25 | 0.26 |
| coral qduel | 196 | 83.2 | 80.5 | 0.19 | 0.17 | 0.21 | 0.18 | 0.17 | 0.16 | 0.23 |
| coral typed | 90 | 76.7 | 85.4 | −0.59 | −0.53 | −0.48 | −0.58 | −0.54 | −0.50 | −0.48 |
| fish again | 384 | 81.8 | 82.1 | 0.00 | 0.00 | 0.01 | 0.00 | 0.00 | 0.00 | 0.01 |
| fish duel | 12 | 66.7 | 81.2 | (0) | −0.27 | −0.24 | −0.52 | −0.17 | −0.24 | −0.23 |
| fish exam | 17 | 94.1 | 88.4 | (0) | 0.24 | 0.30 | 0.46 | 0.15 | 0.21 | 0.30 |
| fish find | 15 | 100 | 85.5 | (0) | 0.51 | 0.66 | 1.04 | 0.31 | 0.43 | 0.65 |
| fish k2 | 368 | 80.2 | 75.8 | 0.29 | 0.26 | 0.32 | 0.28 | 0.25 | 0.26 | 0.33 |
| fish k3 | 10 | 60.0 | 38.1 | (0) | 0.16 | 0.62 | 0.38 | 0.08 | 0.12 | 0.79 |
| fish k4 | 2,489 | 89.5 | 82.2 | 0.70 | 0.69 | 0.69 | 0.70 | 0.69 | 0.69 | 0.69 |
| fish qduel | 204 | 91.2 | 86.2 | 0.60 | 0.51 | 0.53 | 0.61 | 0.47 | 0.52 | 0.54 |
| fish typed | 102 | 89.2 | 86.2 | 0.26 | 0.23 | 0.16 | 0.29 | 0.21 | 0.24 | 0.13 |
| sea slug again | 24 | 83.3 | 81.6 | 0.09 | 0.02 | 0.06 | 0.06 | 0.00 | 0.04 | 0.06 |
| sea slug find | 5 | 100 | 84.8 | (0) | 0.16 | 0.50 | 0.54 | 0.00 | 0.19 | 0.53 |
| sea slug k2 | 29 | 79.3 | 81.5 | −0.22 | −0.09 | 0.16 | −0.26 | 0.00 | −0.14 | 0.26 |
| sea slug k4 | 99 | 84.8 | 83.2 | 0.13 | 0.07 | 0.20 | 0.15 | 0.00 | 0.12 | 0.22 |
| sea slug qduel | 4 | 100 | 93.0 | (0) | 0.07 | 0.28 | 0.24 | 0.00 | 0.08 | 0.34 |
| sea slug typed | 4 | 75.0 | 91.0 | (0) | −0.12 | −0.23 | −0.39 | 0.00 | −0.16 | −0.25 |

(0): served 0 today because of `FMT.N`. B and C are fitted with the memory buckets in the same model (section 3);
V1-V4 on the formats alone. C's shared effects, what a subject's first answers in a format would start from: k2 0.36,
k3 0.53, k4 0.24, qduel 0.22, again 0.03, duel −0.07, typed −0.12, exam 0.17, find 0.37.

**Leave one player out, formats** [measured]:

| Subject | Variant | Answers | Log-loss | Predicted | Observed | Right − expected | Players better under B than C | Mean per-player B − C |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | no offsets | 6,266 | 0.5006 | 0.742 | 0.798 | +0.056 | | |
| Corals | V0 today | 6,266 | 0.4883 | 0.793 | 0.798 | +0.004 | | |
| Corals | **B** | 6,266 | 0.4884 | 0.793 | 0.798 | +0.005 | 7 of 18 | +0.0002 |
| Corals | C | 6,266 | 0.4883 | 0.792 | 0.798 | +0.005 | | |
| Fish | no offsets | 3,601 | 0.3697 | 0.818 | 0.877 | +0.059 | | |
| Fish | V0 today | 3,601 | 0.3577 | 0.874 | 0.877 | +0.004 | | |
| Fish | **B** | 3,601 | 0.3576 | 0.872 | 0.877 | +0.005 | 4 of 9 | −0.0002 |
| Fish | C | 3,601 | 0.3577 | 0.873 | 0.877 | +0.005 | | |
| Sea slugs | V0 today | 165 | 0.4165 | 0.832 | 0.842 | +0.011 | | |
| Sea slugs | **B** | 165 | 0.4165 | 0.832 | 0.842 | +0.011 | 1 of 1 | −0.0008 |
| Sea slugs | C | 165 | 0.4173 | 0.855 | 0.842 | −0.012 | | |

- **No variant moves a subject's predictions by anything the measure can see** [measured]: against today, B and C are
  within 0.0002 in log-loss and 0.001 in calibration for the corals and fish; V1-V4 are within 0.0006 (fish V3 −0.0005
  per player, 5 of 9 better than V0, one-sided sign-flip p = 0.09; no direction for the corals, 9 of 18). The large
  cells keep their values (within 0.09); the change is in the small cells, a few answers each.
- **Where a small cell changes, the observed rate mostly agrees** [measured, by format, leave one player out, V5,
  exploratory]: fish find, predicted 0.855 today against 1.000 observed, 0.903 with its offset; fish k3
  0.381 → 0.405 against 0.600; fish exam (17 answers) the other way. 10-20 answers each: a direction, not a proof.
- **Sea slugs: one trusted player**, so leaving them out leaves no sea slug answer: B predicts with every offset at 0
  (today's 0 as well), C with the other subjects' shared effects, over-predicting this player by 1.3 points. One player
  cannot tell [measured]; it shows C's borrowing at work [inference].

### 4.3 Memory offsets

**Sensitivity of today's fit** [measured] (the online update, `MEM.N` at 1 / 10 / 100; the prior set to 0 with `MEM.N`
10): corals [0.49, −0.40, −0.38] / [0.40, −0.42, −0.51] / [0.08, −0.47, −0.99], prior 0 [0.46, −0.39, −0.39]; fish
[−1.25, −0.34, −1.76] / [−0.91, −0.43, −1.53] / [−0.57, −0.48, −1.50], prior 0 [−0.60, −0.32, −0.13]. The hand-set
numbers decide the fish's buckets 1 and 3 outright and move the corals' bucket 3 by 0.6.

| Cell | Repeat answers | Right % | Today (online) | MB | **B** | C | ME |
| --- | --- | --- | --- | --- | --- | --- | --- |
| coral 1 (shown, never right) | 345 | 67.0 | +0.40 | +0.37 | +0.38 | +0.35 | +0.33 |
| coral 2 (right once) | 725 | 84.3 | −0.42 | −0.45 | −0.44 | −0.44 | −0.46 |
| coral 3 (right 2+) | 189 | 83.6 | −0.51 | −0.56 | −0.43 | −0.42 | −0.49 |
| fish 1 | 16 | 93.8 | −0.91 | −0.98 | −0.36 | −0.20 | +0.33 |
| fish 2 | 82 | 91.5 | −0.43 | −0.49 | −0.29 | −0.38 | −0.46 |
| fish 3 | 4 | 100 | −1.53 | −1.54 | −0.09 | −0.25 | −0.49 |
| sea slug 2 | 5 | 100 | −0.71 | −0.74 | −0.14 | −0.37 | −0.46 |

(A negative offset: the photo is expected easier. Sea slug buckets 1 and 3 have no answer: today −0.5 and −1.5, the
prior; under B 0 (structural), under C the shared effects +0.06 and −0.20. 48 repeat answers whose photos sit in two
non-new buckets are left out of the batch fits; the online fit counts them.)

- **ME collapses** [measured]: across subjects on the memory buckets alone, τ's best value is 0, so every subject takes
  the corals' buckets and the fish's bucket 1 jumps from −0.91 to +0.33 (fish repeats +0.029 in log-loss per player
  against MB, 0 of 9 better). This is the failure Gelman (2006) describes, and why both B and C integrate.

**Leave one player out, repeat answers** [measured]:

| Subject | Variant | Answers | Log-loss | Predicted | Observed | Right − expected | Players better under B than C | Mean per-player B − C |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | no memory | 1,259 | 0.4759 | 0.766 | 0.794 | +0.029 | | |
| Corals | today's prior alone | 1,259 | 0.4825 | 0.834 | 0.794 | −0.039 | | |
| Corals | MB | 1,259 | 0.4725 | 0.796 | 0.794 | −0.002 | | |
| Corals | **B** | 1,259 | 0.4716 | 0.793 | 0.794 | +0.002 | 4 of 16 | +0.0006 |
| Corals | C | 1,259 | 0.4714 | 0.793 | 0.794 | +0.001 | | |
| Fish | no memory | 102 | 0.2593 | 0.876 | 0.922 | +0.046 | | |
| Fish | today's prior alone | 102 | 0.2471 | 0.915 | 0.922 | +0.007 | | |
| Fish | MB | 102 | 0.2521 | 0.919 | 0.922 | +0.003 | | |
| Fish | **B** | 102 | 0.2576 | 0.897 | 0.922 | +0.025 | 6 of 9 | −0.0005 |
| Fish | C | 102 | 0.2580 | 0.900 | 0.922 | +0.022 | | |
| Sea slugs | MB | 5 | 0.0976 | 0.908 | 1.000 | +0.092 | | |
| Sea slugs | **B** | 5 | 0.1481 | 0.864 | 1.000 | +0.136 | | |
| Sea slugs | C | 5 | 0.1258 | 0.883 | 1.000 | +0.117 | | |

- **Corals: no change** [measured]: B and C are as good as today's fit (log-loss 0.4716 and 0.4714 against 0.4725,
  calibration within 0.002).
- **Fish: a little worse than today, and the log cannot tell** [measured]: 102 repeat answers from 9 players. B and C
  under-predict the repeats by 2.2-2.5 points where MB is 0.3 off (log-loss +0.005 pooled). The hand-set prior happens
  to fit the fish's few repeats best (0.2471): its −0.5 and −1.5 were set as a guess and the fish's repeats are 92% right
  [inference]. The fish see few photos twice (102 repeat answers among about 3,600 trusted ones), so this costs little
  in play.
- **Sea slugs: 5 repeat answers, one player**: nothing can be read. Under B the held-out player has no other sea slug
  repeat to learn from, so its memory is 0.
- **B against C**: within 0.0006 per player on every subject, in no consistent direction (4 of 16 coral players
  better under B, 6 of 9 fish players).
- **Today's online fit, as it runs** (each answer predicted before it moves anything): coral repeats predicted 0.809
  against 0.796 observed, fish 0.917 against 0.922 [measured].

## 5. What players would meet, per subject (option B)

The app reads the served offsets in its scoring, the photo's aim, the opening hold, within reach and the shadow
selectors (#1773 section 2) [code]. After REE-55 the fish and sea slugs read their own; before it, only the corals'
change in play.

| Subject | Format offsets | Memory offsets | Calibration on today's log (right − expected, leave one player out) |
| --- | --- | --- | --- |
| Corals | Unchanged in k2, k4, again, duel (within 0.01); k3 1.18 → 1.11, typed −0.59 → −0.53, qduel 0.19 → 0.17, exam 0 → +0.13 (3 answers) | [+0.40, −0.42, −0.51] → [+0.38, −0.44, −0.43] | formats +0.004 → +0.005; repeats −0.002 → +0.002 |
| Fish | Unchanged in k4, again (within 0.01); k2 0.29 → 0.26, qduel 0.60 → 0.51, typed 0.26 → 0.23; find, exam, k3, duel from 0 to +0.51, +0.24, +0.16, −0.27 | [−0.91, −0.43, −1.53] → [−0.36, −0.29, −0.09] | formats +0.004 → +0.005; repeats +0.003 → +0.025 |
| Sea slugs | k4 0.13 → 0.07, k2 −0.22 → −0.09, again 0.09 → 0.02; find, qduel, typed from 0 to +0.16, +0.07, −0.12 | [−0.50, −0.71, −1.50] → [0, −0.14, 0] | formats +0.011 → +0.011; repeats: one player, 5 answers |

- **In play** [inference]: a format with a larger offset is aimed at harder photos and counts a right answer for a
  little less (`aimOff`, the ability step); the fish's Find the X, from 0 to about +0.5, is the largest move, on 15
  answers so far, all right. A memory offset closer to 0 (fish bucket 3, −1.53 → −0.09) expects a photo seen twice to
  be less easy, so it counts a right answer on it for more; 4 such fish answers so far.
- **Progress already reached** [code: `core/replay.js`, as #1773 section 3]: a row with a scoring record replays with
  its logged `o` and `m`; a row without one is re-scored with the new served offsets. Which rows lack a record (the
  oldest coral answers, logged before the scoring record) was not counted for this note; the build's before/after
  replay counts who moves (section 8) [inference].

## 6. Rules versions and the sheet (rules D3, D4, D5)

- **Rules versions (rule D5)** [inference from D5: "what an answer weighs … the photo memory"]: one entry appended to
  each subject's list, `RVS`, `FISH_RVS`, `SEASLUG_RVS` (`core/rules.js`), the next number each, `msg: null` (no card,
  rule D5's first point). The sheet then replays every player at their next sign-in.
- **Sheet script (rule D3)**: `tools/sync/src/stats.gs` and `core/elo.js` change, so `Code.gs` changes: one changes
  file in the PR, `VERSION` assigned at merge.
  - **The format points need nothing new**: they read the logged e, which no fold changes (`S.L` today).
  - **The memory points depend on the fold** (found in review): `statsStep_` moves the photo and player ratings with an
    expectation that holds the memory term, and `statsFold_` keeps those ratings between runs, so a memory point's x
    depends on the memory offsets used for every earlier answer. If those offsets were refitted at the end of each
    trigger run, the same log folded in one run or in several would give different points, and the admin's fresh
    replay would not match the sheet.
  - **So the memory term the fold uses is refitted at positions in the log, never at run boundaries** [inference]: 0
    (structural) until the subject's first trusted repeat answer, then the fit over the subject's memory points before
    each position where their count doubles (1, 2, 4, 8…), held fixed until the next. A run that reaches such a
    position refits there and folds on. The positions are a property of the log, so a fresh replay (a rebuild, the
    admin's `eloReplay`) and any series of runs fold the same points; doubling keeps it to about 11 refits for today's
    1,300 coral repeats, each adding as many points as all before it. Option B needs only the subject's own points,
    so no fold waits on another subject's; option C would refit on every subject's points before each position, so a
    fold would stop at a position until the other subjects' folds have passed its time.
  - **What is served** is the fit over every point at serve time (`statsOut_`), formats and memory together, from
    `core/elo.js` `offsetsFit`.
  - `STATS.FMT` + 1: the snapshot keeps the memory points and the refit positions, so each subject's fold rebuilds once.
  - The admin's `eloReplay` (`core/elo.js`) follows the same schedule and fit, so the admin and the sheet agree.
- **No app gate (rule D4)** [inference]: the reply keeps its shape (`fmt` {format: [offset, answers]}, `mem` and `memn`
  four numbers each), which `fmtOff` and `memOf` read as today; an old script serves the old fit, read the same way.
  `model.js` `PMEM0` and `memOf`'s fallback (the hand-set prior, before a reply or offline) become 0, structural; the
  corals keep their stored reply (`reefid-photo-stats`), so only a first launch offline meets it.
- **Cost of the fit** [inference, not measured in Apps Script]: about 10,000 points × 201 grid nodes for the cells'
  likelihoods, then 21 spreads × about 12 cells × 201 nodes for a subject's integration under B (C: about 21² pairs of σ and
  τ, with 30 cells × 201² per τ): well under a second of arithmetic for B, a refit at serve time cached with the reply.

## 7. Options

| | What | Benefits | Risks | Cost to undo | Depends on |
| --- | --- | --- | --- | --- | --- |
| **A** | Remove `FMT.N` only | Smallest; no structure change | Keeps `FMT.SD`, `MEM.N`, `MEM.PRIOR`, the weights and the online update: falls short of REE-393's outcome | A rules version per subject | REE-55 |
| **B** | **The design (section 3)**: per subject, its formats and memory buckets share one spread estimated from that subject (integrated); the memory fit batch, like the format fit, refitted at positions in the log | No hand-set number in the fit; one method for both offsets and every subject (S1); each subject's fit reads only its own answers, so no fold waits on another; as good as C on today's log | A subject's new format starts from 0, not from what other subjects show; the fish's few repeats predicted a little worse than today (the log cannot tell, section 4.3) | A rules version per subject; `offsetsFit` replaced by the old pair | REE-55; `stats.gs` and `core/elo.js` free |
| **C** | The model across subjects: shared effect + subject deviation, σ and τ integrated | A subject's new format or memory bucket starts from the others' effect; same measured quality as B | The sheet reads every subject's points to serve one, and a fold stops at its refit positions until the other subjects' folds catch up; a subject's offsets move with the others' answers | As B | As B, plus the folds' synchronisation |
| **C'** | C with σ and τ at their best values | Cheaper | τ collapses to 0 on few data (measured: ME), fish memory +0.029 per player | As C | As C |
| **D** | Keep today's fit | No work | Keeps four hand-set numbers, against Pierre's aim | None | |

*Recommendation: B.* B and C cannot be told apart on today's log (within 0.0006 per player everywhere, section 4), and
B is the simpler (rule L11): each subject's fit reads its own answers, which also keeps the fold's memory points
independent of other subjects. C's one advantage, a new format starting from the other subjects' effect, would matter
when a subject opens or a format arrives; it can be revisited then with the log of that moment.

## 8. The build, in today's lanes (rule W27), and its checks

Lanes: each `core/*.js` part, `model.js` and `sync.js` one PR at a time; each `tools/sync/src` part likewise; `core.js`
and `Code.gs` are generated. Open PRs at writing [measured: `gh api .../pulls?state=open`, 2026-12-04]: #1765 holds
`sync.js` and `tools/sync/src` parts other than `stats.gs`; #1775 holds `core/achievements.js`; none holds
`core/elo.js`, `stats.gs` or `core/rules.js`. REE-55's two PRs come first (its PR 2 holds `core/rules.js`).

1. **PR 1, the fit as a pure function** (lane `core/elo.js`; tests): `offsetsFit` over one subject's {cell: points} →
   {fmt, mem, memn}, and the refit positions, nothing calling them yet. Tests: a cell with few answers lands near 0 by
   the subject's spread, a cell with none at 0; no cell is cut at any count; the same output on the same input.
   Comparable to #1513, #1521, #1581, #1591, #1707: median 1.7 h (range 1.6 h-1.8 h) [measured: `tools/effort.py`].
2. **PR 2, the switch** (lanes `tools/sync/src/stats.gs`, `core/elo.js` again, `core/rules.js`; a changes file; the
   LEARNING.md sections "Per-format offsets" and "Photo memory"): the fold keeps the memory points and refits at the
   log's positions, `statsOut_` serves `offsetsFit`, `eloReplay` follows, `FMT` and `MEM` leave `core/elo.js`,
   `STATS.FMT` + 1, a rules version per subject. Checks: the unit tests and `tests/core.test.js`'s sheet-against-core
   comparison; a new test that folding a log in one run and in many small runs serves the same offsets (the review's
   point); the real-log before/after replay of every player of every subject (each player's %, learned units and level
   Elo, today's fit against the new one; any player who moves reported by pseudonym to the integrator, never in the
   repo); the leave-one-player-out tables of section 4 re-run on the build's day. Comparable to #1509, #1644, #1693,
   #1706, #1760: median 4.6 h (range 4.2 h-6.7 h) [measured: `tools/effort.py`].
3. **PR 3, the app's fallback** (lane `model.js`): `PMEM0` 0 instead of the hand-set prior; regression only, after
   REE-55's PR 1, which holds `model.js`. Comparable to #1513, #1521, #1581, #1591, #1707: median 1.7 h (range
   1.6 h-1.8 h) [measured: `tools/effort.py`, the engine M band, the nearest measured].

**After the switch** (rule L11 "While the real log cannot judge yet"): the fish's repeat answers are too few to judge
the memory part. A Data issue reads, at about 1,500 fish answers scored after the switch from at least 5 players with
at least 100 each (REE-304's form), the fish's repeat answers, right against expected per player; and the formats'
small cells the same way.

## 9. Question for Pierre (under Rule 0)

**The offsets fitted with no hand-set number: per subject (B)?** Today four hand-set numbers set the format and memory
offsets (`FMT.N` 20, `FMT.SD` 1, `MEM.N` 10, the memory prior −0.5 / −1.5). The design replaces them with a fit whose
shrinkage each subject's own offsets estimate. On the real log it changes nothing measurable for the corals and the
fish's formats, fills the small cells (fish Find the X 0 → +0.5), and predicts the fish's 102 repeat answers a little
worse (the log cannot tell). It changes the corals' scoring, so it is a rules version for every subject.
- **a**: B, the design (recommendation).
- **b**: C, one model across subjects, so a subject's first answers in a format start from the others' (as good on
  today's log; the sheet's folds then depend on each other).
- **c**: A, only `FMT.N` removed now.

*Recommendation: a.* It meets REE-393's outcome whole, one method for every offset and subject (rule S1), the simplest
of the two the log cannot separate (rule L11).

## Integrator's calls (easy to correct, stated, not asked)

- This note's scope (the offsets' fit; trust and the photo replay's constants named, left out, section 2.3); the three
  PRs and their order; integrating the spread under a uniform prior rather than a half-t, which would need a scale set
  by hand; 0 as the structural centre, the value of an unanswered cell and the app's offline fallback; the doubling
  positions for the fold's memory refits.
