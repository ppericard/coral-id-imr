# The format and memory offsets fitted with no hand-set number, for every subject: design note (REE-393)

**Status: a design note (docs only).** It changes no code, no sheet tab and no rule. It lists every hand-set number in
the fit of the per-format offsets and the photo memory offsets, proposes a replacement derived from the data for each,
and measures the replacements on a read-only extract of the real answer log (rule L12). The design goes to Pierre
(section 9). Written against `origin/main` at `a6250c75`, after the REE-55 build design
(`docs/reviews/2026-12-04-fish-offsets-build-design.md`, #1773, open at writing: its section 4 and option C).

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
- **The question this change answers** (rule L11): a value question ("which number?") turned into a method. No
  simulation decides it; the real log does where it can (rule L12), and the logic of the method decides the rest.

## 2. The hand-set numbers in the offsets' fit today

### 2.1 The numbers this design removes

| Number | Value | What it does | Where [code] | Measured effect today [measured] |
| --- | --- | --- | --- | --- |
| `FMT.N` | 20 answers | A format with fewer trusted answers gets no offset at all (0), however clear its answers | `core/elo.js` `fmtFit` (`if (L.length < FMT.N) return`); served by `tools/sync/src/stats.gs` `statsOut_` as `fmt`; read by `model.js` `pfmt`, `core/elo.js` `fmtOff` (absent = 0) | 8 of 23 cells are under 20 answers and served 0: coral exam (3); fish duel (12), exam (17), find (15), k3 (10); sea slug find (5), qduel (4), typed (4); one answer more turns a cell from 0 to its estimate |
| `FMT.SD` | 1 logit | The prior N(0, 1) on every format offset: how far an offset may go from 0 with few answers | `core/elo.js` `fmtFit` (`gr = -d / FMT.SD ** 2`, `h = 1 / FMT.SD ** 2`) | The data put the spread of the offsets at about 0.5 (section 4.2): the prior's variance of 1 is four times the data's, so a small cell is shrunk less than the data say |
| `MEM.N` | 10 answers | The weight of the memory prior, in answers at 80% right with 4 choices: precision τ = 10 × 0.135 = 1.35 (a prior SD of 0.86) | `core/elo.js` `MEM`, `eloReplay`; `tools/sync/src/stats.gs` `MEM`, `statsStep_` (`tau = MEM.N * infoAt_(1, 4)`) | Coral bucket 3 (200 answers) moves from −0.38 to −0.51 to −0.99 with `MEM.N` at 1, 10 and 100 (section 4.3): the online update makes the prior weigh on a well-sampled bucket too |
| `MEM.PRIOR` (from `PHOTO_W.NEW` 0.5 and `PHOTO_W.KNOWN` −1) | [0, −0.5, −0.5, −1.5] | Where each memory bucket starts and is shrunk toward; the whole memory of a subject the sheet does not rate | `core/elo.js` `MEM`, `memOf` (fallback); `stats.gs` `MEM`, `statsNew_`; `model.js` `PMEM0` (the fish and sea slugs until REE-55, any subject before its first reply) | Fish bucket 3 is −1.53 on 4 answers, the prior itself; sea slug buckets 1 and 3 have no answer and serve −0.5 and −1.5 |
| `PHOTO_W.N` in the memory fit | 10 answers | Weighs each answer in the memory fit by n / (n + 10), n the player's answers so far; the format fit weighs every answer 1 | `core/elo.js` `eloReplay` (`w`); `stats.gs` `statsStep_` (`wt`) | Weighed or not changes the coral buckets by 0.01-0.02 (section 4.3); the two fits disagree on the rule [code] |
| The online memory update | (no number) | The memory offsets move one answer at a time inside the photo replay, so early answers take big steps and the result depends on order | `eloReplay`, `statsStep_` | It is why `MEM.N` matters on a bucket with 200 answers (above) |

### 2.2 What stays, and why

- **Structural** [inference]: the guess rate 1/k (and 0 for typed); "no offset" (0) for a format or bucket no subject
  has answered; the four memory buckets themselves (a model's categories, not a tuned value); the logged expectation e
  as the base the format fit reads ("Per-format offsets", LEARNING.md: the guess rate and the offset are not
  identifiable together).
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

## 3. The method: one hierarchical model for every offset of every subject

**The model** [research, then inference]. Every offset is one effect e (a format, or a memory bucket) seen in one
subject s:

- offset(s, e) = μ_e + u(s, e): μ_e, the effect shared by the subjects; u(s, e), the subject's own deviation.
- μ_e ~ N(0, σ²) and u ~ N(0, τ²): σ, how far the effects spread around 0; τ, how far a subject departs from the
  shared effect. **σ and τ are estimated from the data**, the formats and memory buckets of every subject together.
- The likelihood of a cell is its answers' own: for a format point, P(right) = g + (1 − g) σ(x + d), x the logged
  log-odds as `fmtFit` reads them today; for a memory point, P(right) = g + (1 − g) σ(x − a m), x the replay's log-odds
  before memory and a the share of the question's photos in that bucket.
- The served offset is the posterior mean of offset(s, e), with σ and τ **integrated over** under a uniform prior on
  each (computed on the grid of section 2.2), not fixed at a point estimate.
- **No threshold.** A cell with few answers stays near μ_e by itself; a cell with none takes μ_e (a subject's first
  answers in a format start from the other subjects' effect); an effect no subject has answered is 0 (structural).
- **One batch fit for both offsets.** The memory offsets are fitted like the format offsets, on the points the fold
  keeps (section 6), instead of the online update: no `MEM.N`, no `MEM.PRIOR`, no order effect, and every trusted answer
  weighs 1, as in the format fit (`PHOTO_W.N` leaves the memory fit; it stays in the photo ratings).

**Sources.**
- Estimating the shrinkage from the spread of the groups themselves is empirical Bayes [research: Efron and Morris,
  "Data analysis using Stein's estimator and its generalizations", JASA 1975, cited from memory, not read at the
  source; query "empirical Bayes shrinkage estimating the prior variance from the data Stein estimator", as in #1773].
- Partial pooling, between "every cell alone" (no pooling) and "one value for all" (complete pooling), with the amount
  set by the estimated variances [research: Gelman and Hill, *Data Analysis Using Regression and
  Multilevel/Hierarchical Models*, 2007, ch. 12, cited from memory]. The normal-approximation form of the same idea,
  with one deviation variance estimated across studies, is the random-effects meta-analysis [research: DerSimonian and
  Laird, "Meta-analysis in clinical trials", Controlled Clinical Trials 1986, cited from memory].
- **Why integrate σ and τ rather than plug in their best value**: the point estimate of a hierarchical variance can sit
  at 0 when the groups are few, which pools everything into one value; a uniform prior on the standard deviation is
  the recommended default, a half-t when the groups are very few [research: Gelman, "Prior distributions for variance
  parameters in hierarchical models", Bayesian Analysis 2006, abstract read; Polson and Scott, "On the Half-Cauchy
  Prior for a Global Scale Parameter", Bayesian Analysis 2012, abstract read; both found through the Consensus search
  with the query "prior distributions for variance parameters in hierarchical models few groups uniform half-Cauchy"]. The half-t needs a scale set by hand, so this design takes the uniform prior, which needs none
  [inference]. The real log shows the collapse (section 4.3): fitted on the memory buckets alone, τ's best value is 0.
- A format as a property that shifts a question's difficulty is the linear logistic test model's form [research:
  Fischer 1995, as cited in #1773 section 4]; a format shared by the subjects with a deviation for each is that form
  with a random effect [inference].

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

### 4.1 Variants compared

Formats: **V0** today (`fmtFit`: `FMT.N` 20, `FMT.SD` 1); **V1** `FMT.N` removed, `FMT.SD` kept; **V2** one scale per
subject, estimated from that subject's formats (empirical Bayes, best value); **V3** one scale for every cell of every
subject (best value); **V4** the hierarchical model of section 3 with σ and τ at their best values; **V5** the same with
σ and τ integrated (**the design**). Memory: **today** (the online fit, `photoMemOf`); **MB** its batch analogue
(today's prior and weights, on the same points); **ME** hierarchical across subjects on the memory buckets alone, μ_j
flat, τ at its best value; **MF** the same with τ integrated; **MJ** the memory buckets as three more effects of the
one model, σ and τ taken from the formats' fit (V4: σ 0.5, τ 0.4), an approximation of the joint fit (section 3).

### 4.2 Format offsets

**The scales the data give** [measured]: V3, one scale 0.55; V2 per subject, corals 0.70, fish 0.45, **sea slugs 0**
(three cells with answers: the collapse of section 3); V4, σ 0.5 (the formats' spread) and τ 0.4 (a subject's
deviation). Hand-set today: 1, and nothing for τ.

| Cell | Answers | Right % | Mean e % | V0 today | V1 | V2 | V3 | V4 | **V5** |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| coral again | 953 | 76.6 | 75.0 | 0.10 | 0.09 | 0.09 | 0.09 | 0.09 | 0.09 |
| coral duel | 713 | 75.3 | 74.8 | −0.02 | −0.02 | −0.02 | −0.02 | −0.03 | −0.03 |
| coral exam | 3 | 100 | 92.0 | (0) | 0.24 | 0.12 | 0.07 | 0.23 | 0.29 |
| coral k2 | 1,438 | 84.4 | 70.4 | 1.21 | 1.21 | 1.20 | 1.19 | 1.18 | 1.19 |
| coral k3 | 216 | 81.0 | 64.4 | 1.18 | 1.18 | 1.12 | 1.06 | 1.11 | 1.13 |
| coral k4 | 2,657 | 79.4 | 75.7 | 0.26 | 0.26 | 0.25 | 0.25 | 0.26 | 0.26 |
| coral qduel | 196 | 83.2 | 80.5 | 0.19 | 0.18 | 0.17 | 0.16 | 0.23 | 0.22 |
| coral typed | 90 | 76.7 | 85.4 | −0.59 | −0.58 | −0.54 | −0.50 | −0.48 | −0.49 |
| fish again | 384 | 81.8 | 82.1 | 0.00 | 0.00 | 0.00 | 0.00 | 0.01 | 0.01 |
| fish duel | 12 | 66.7 | 81.2 | (0) | −0.52 | −0.17 | −0.24 | −0.23 | −0.27 |
| fish exam | 17 | 94.1 | 88.4 | (0) | 0.46 | 0.15 | 0.21 | 0.30 | 0.37 |
| fish find | 15 | 100 | 85.5 | (0) | 1.04 | 0.31 | 0.43 | 0.65 | 0.82 |
| fish k2 | 368 | 80.2 | 75.8 | 0.29 | 0.28 | 0.25 | 0.26 | 0.33 | 0.32 |
| fish k3 | 10 | 60.0 | 38.1 | (0) | 0.38 | 0.08 | 0.12 | 0.79 | 0.71 |
| fish k4 | 2,489 | 89.5 | 82.2 | 0.70 | 0.70 | 0.69 | 0.69 | 0.69 | 0.69 |
| fish qduel | 204 | 91.2 | 86.2 | 0.60 | 0.61 | 0.47 | 0.52 | 0.54 | 0.55 |
| fish typed | 102 | 89.2 | 86.2 | 0.26 | 0.29 | 0.21 | 0.24 | 0.13 | 0.16 |
| sea slug again | 24 | 83.3 | 81.6 | 0.09 | 0.06 | 0.00 | 0.04 | 0.06 | 0.06 |
| sea slug find | 5 | 100 | 84.8 | (0) | 0.54 | 0.00 | 0.19 | 0.53 | 0.65 |
| sea slug k2 | 29 | 79.3 | 81.5 | −0.22 | −0.26 | 0.00 | −0.14 | 0.26 | 0.15 |
| sea slug k4 | 99 | 84.8 | 83.2 | 0.13 | 0.15 | 0.00 | 0.12 | 0.22 | 0.20 |
| sea slug qduel | 4 | 100 | 93.0 | (0) | 0.24 | 0.00 | 0.08 | 0.34 | 0.31 |
| sea slug typed | 4 | 75.0 | 91.0 | (0) | −0.39 | 0.00 | −0.16 | −0.25 | −0.26 |

(0): served 0 today because of `FMT.N`. Shared effects μ_f under V5, what a subject's first answers in a format would
start from: k2 0.38, k3 0.60, k4 0.25, qduel 0.25, again 0.03, duel −0.09, typed −0.13, exam 0.23, find 0.51.

**Leave one player out** [measured] (each trusted player's answers predicted with offsets fitted without them; players
with 20 answers or more; per-player log-loss differences against V0, one-sided sign-flip test).

| Subject | Variant | Answers | Log-loss | Predicted | Observed | Right − expected | Players better than V0 | Mean per-player difference | p |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | no offsets | 6,266 | 0.5006 | 0.742 | 0.798 | +0.056 | | | |
| Corals | V0 today | 6,266 | 0.4883 | 0.793 | 0.798 | +0.004 | | | |
| Corals | V3 | 6,266 | 0.4882 | 0.792 | 0.798 | +0.006 | 9 of 18 | −0.0001 | |
| Corals | **V5** | 6,266 | 0.4883 | 0.792 | 0.798 | +0.005 | 9 of 18 | −0.0001 | |
| Fish | no offsets | 3,601 | 0.3697 | 0.818 | 0.877 | +0.059 | | | |
| Fish | V0 today | 3,601 | 0.3577 | 0.874 | 0.877 | +0.004 | | | |
| Fish | V3 | 3,601 | 0.3575 | 0.872 | 0.877 | +0.005 | 5 of 9 | −0.0005 | 0.09 |
| Fish | **V5** | 3,601 | 0.3575 | 0.873 | 0.877 | +0.004 | 5 of 9 | −0.0003 | 0.13 |
| Sea slugs | V0 today | 165 | 0.4165 | 0.832 | 0.842 | +0.011 | | | |
| Sea slugs | **V5** | 165 | 0.4173 | 0.855 | 0.842 | −0.013 | 0 of 1 | +0.0007 | |

(V1, V2 and V4 fall between these rows: corals all within 0.0001, fish within 0.0006. The corals' 18 players exceed
the exact sign-flip enumeration's limit in the script, so no p is given; 9 of 18 better is no direction.)

- **Corals and fish: the method changes nothing a player could feel on today's log** [measured]: log-loss and
  calibration within 0.0006 and 0.002 of today, in no direction the test can tell. The large cells keep their values
  (within 0.03); the change is in the small cells, which are few answers each.
- **Where it changes a cell, it predicts the observed rate better on most** [measured, by format, leave one player out]:
  fish find, predicted 0.855 today against 1.000 observed, 0.903 under V5 (log-loss 0.175 → 0.115); fish k3 0.381 →
  0.405 against 0.600; coral k3 and typed within 0.01 of today. Fish exam (17 answers) moves the other way (log-loss
  0.269 → 0.286). Each of these is 10-20 answers: a direction, not a proof.
- **Sea slugs: one trusted player, so leaving them out leaves no sea slug answer**: V0-V3 predict with every offset at 0,
  V5 with the other subjects' shared effects, and over-predicts this player by 1.3 points (+0.0007 in log-loss). One
  player cannot tell [measured]. It shows the model's property: a subject starts from the others' format effects
  [inference].

### 4.3 Memory offsets

**Sensitivity of today's fit** [measured] (the online update, `MEM.N` at 1 / 10 / 100; the prior set to 0 with `MEM.N`
10): corals [0.49, −0.40, −0.38] / [0.40, −0.42, −0.51] / [0.08, −0.47, −0.99], prior 0 [0.46, −0.39, −0.39]; fish
[−1.25, −0.34, −1.76] / [−0.91, −0.43, −1.53] / [−0.57, −0.48, −1.50], prior 0 [−0.60, −0.32, −0.13]. The hand-set
numbers decide the fish's buckets 1 and 3 outright and move the corals' bucket 3 by 0.6.

| Cell | Repeat answers | Right % | Today (online) | MB | ME | MF | **MJ** |
| --- | --- | --- | --- | --- | --- | --- | --- |
| coral 1 (shown, never right) | 345 | 67.0 | +0.40 | +0.37 | +0.33 | +0.37 | +0.34 |
| coral 2 (right once) | 725 | 84.3 | −0.42 | −0.45 | −0.46 | −0.46 | −0.45 |
| coral 3 (right 2+) | 189 | 83.6 | −0.51 | −0.56 | −0.49 | −0.50 | −0.43 |
| fish 1 | 16 | 93.8 | −0.91 | −0.98 | +0.33 | −0.43 | −0.13 |
| fish 2 | 82 | 91.5 | −0.43 | −0.49 | −0.46 | −0.51 | −0.41 |
| fish 3 | 4 | 100 | −1.53 | −1.54 | −0.49 | −0.72 | −0.30 |
| sea slug 2 | 5 | 100 | −0.71 | −0.74 | −0.46 | −0.87 | −0.43 |

(A negative offset: the photo is expected easier. Sea slug buckets 1 and 3 have no answer: today −0.5 and −1.5, the
prior; under MJ the shared μ_1 +0.08 and μ_3 −0.28. 48 repeat answers whose photos sit in two non-new buckets are left
out of the batch fits; the online fit counts them.)

- **ME collapses** [measured]: fitted on the memory buckets alone, τ's best value is 0, so every subject takes the
  corals' buckets, and the fish's bucket 1 jumps from −0.91 to +0.33. This is the failure Gelman (2006) describes, and
  why the design integrates σ and τ and fits the memory buckets with the formats (MJ), where τ is held by the formats'
  clear subject deviations (fish k4 +0.69 against coral k4 +0.26).

**Leave one player out, repeat answers** [measured] (x from today's replay; the per-player difference against MB, the
batch analogue of today):

| Subject | Variant | Answers | Log-loss | Predicted | Observed | Right − expected | Players better than MB | Mean per-player difference |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | today's prior alone | 1,259 | 0.4825 | 0.834 | 0.794 | −0.039 | 8 of 16 | −0.0044 |
| Corals | MB | 1,259 | 0.4725 | 0.796 | 0.794 | −0.002 | | |
| Corals | MF | 1,259 | 0.4726 | 0.796 | 0.794 | −0.001 | 7 of 16 | 0.0000 |
| Corals | **MJ** | 1,259 | 0.4713 | 0.794 | 0.794 | +0.001 | 8 of 16 | −0.0001 |
| Fish | today's prior alone | 102 | 0.2471 | 0.915 | 0.922 | +0.007 | 4 of 9 | −0.0060 |
| Fish | MB | 102 | 0.2521 | 0.919 | 0.922 | +0.003 | | |
| Fish | ME | 102 | 0.2782 | 0.904 | 0.922 | +0.018 | 0 of 9 | +0.0288 |
| Fish | MF | 102 | 0.2624 | 0.912 | 0.922 | +0.010 | 1 of 9 | +0.0096 |
| Fish | **MJ** | 102 | 0.2577 | 0.900 | 0.922 | +0.021 | 2 of 9 | +0.0041 |
| Sea slugs | MB | 5 | 0.0976 | 0.908 | 1.000 | +0.092 | | |
| Sea slugs | **MJ** | 5 | 0.1136 | 0.894 | 1.000 | +0.106 | 0 of 1 | +0.0160 |

- **Corals: no change** [measured]: MJ is as good as today's fit (−0.0001 per player, calibration +0.001).
- **Fish: a little worse, and the log cannot tell** [measured]: 102 repeat answers from 9 players; MJ under-predicts
  repeats by 2.1 points where MB is 0.3 off, +0.004 in log-loss per player, 2 of 9 better. The hand-set prior happens to
  fit the fish's few repeats best (0.2471): its −0.5 and −1.5 were set as a guess and the fish's repeats are 92% right
  [inference]. The fish see few photos twice (102 repeat answers among about 3,600 trusted ones), so this costs little
  in play.
- **Sea slugs: 5 repeat answers, one player**: nothing can be read.
- **Today's online fit, as it runs** (each answer predicted before it moves anything): coral repeats predicted 0.809
  against 0.796 observed, fish 0.917 against 0.922 [measured].

## 5. What players would meet, per subject

The app reads the served offsets in its scoring, the photo's aim, the opening hold, within reach and the shadow
selectors (#1773 section 2) [code]. After REE-55 the fish and sea slugs read their own; before it, only the corals'
change in play.

| Subject | Format offsets | Memory offsets | Calibration on today's log (right − expected, leave one player out) |
| --- | --- | --- | --- |
| Corals | Unchanged in the large cells (k2, k4, again, duel, within 0.03); k3 1.18 → 1.13, typed −0.59 → −0.49, exam 0 → +0.29 (3 answers) | [+0.40, −0.42, −0.51] → about [+0.34, −0.45, −0.43] | formats +0.004 → +0.005; repeats −0.002 → +0.001 |
| Fish | Unchanged in k4, again, k2 (within 0.04); qduel 0.60 → 0.55, typed 0.26 → 0.16; find, exam, k3, duel from 0 to +0.82, +0.37, +0.71, −0.27 | [−0.91, −0.43, −1.53] → about [−0.13, −0.41, −0.30] | formats +0.004 → +0.004; repeats +0.003 → +0.021 |
| Sea slugs | k4 0.13 → 0.20, k2 −0.22 → +0.15, again 0.09 → 0.06; find, qduel, typed from 0 to +0.65, +0.31, −0.26 | [−0.50, −0.71, −1.50] → about [+0.08, −0.43, −0.28] | formats +0.011 → −0.013; repeats +0.092 → +0.106 (one player, 5 answers) |

- **In play** [inference]: a format with a larger offset is aimed at harder photos and counts a right answer for a
  little less (`aimOff`, the ability step); the fish's Find the X, from 0 to about +0.8, is the largest move, on 15
  answers so far, all right. A memory offset closer to 0 (fish bucket 3, −1.53 → −0.30) expects a photo seen twice
  to be less easy, so it counts a right answer on it for more; 4 such fish answers so far.
- **Progress already reached** [code: `core/replay.js`, as #1773 section 3]: a row with a scoring record replays with
  its logged `o` and `m`; a row without one is re-scored with the new served offsets. Which rows lack a record (the
  oldest coral answers, logged before the scoring record) was not counted for this note; the build's before/after
  replay counts who moves (section 8) [inference].
- **The offsets become shared** [inference]: a fish answer moves the corals' served offsets a little (through μ_e and
  τ), and the reverse. This is the pooling working, and why every subject changes together (rule S1).

## 6. Rules versions and the sheet (rules D3, D4, D5)

- **Rules versions (rule D5)** [inference from D5: "what an answer weighs … the photo memory"]: one entry appended to
  each subject's list, `RVS`, `FISH_RVS`, `SEASLUG_RVS` (`core/rules.js`), the next number each, `msg: null` (no card,
  rule D5's first point). The sheet then replays every player at their next sign-in.
- **Sheet script (rule D3)**: `tools/sync/src/stats.gs` and `core/elo.js` change, so `Code.gs` changes: one changes
  file in the PR, `VERSION` assigned at merge.
  - The fold keeps each trusted repeat answer's memory point (x before memory, guess rate, right, bucket shares) beside
    the format points it already keeps (`S.L`), and uses the last fitted memory offsets while it folds (0 on a fresh
    rebuild, a structural start, refitted at the end of each run).
  - `statsOut_` serves both offsets from one fit, `core/elo.js` `offsetsFit`, the model of section 3, over every
    subject's points: it reads the other subjects' snapshots (`statsLoad_` on their Stats tabs) [inference: the main
    build cost; option B in section 7 avoids it].
  - `STATS.FMT` + 1: the snapshot's shape changes, so each subject's fold rebuilds once.
  - The admin's `eloReplay` (`core/elo.js`) follows the same fit, so the admin and the sheet agree
    (`tests/core.test.js` compares them).
- **No app gate (rule D4)** [inference]: the reply keeps its shape (`fmt` {format: [offset, answers]}, `mem` and `memn`
  four numbers each). A format a subject has not answered is served as [μ_f, 0], which `fmtOff` reads as today. An old
  script serves the old fit, which the app reads the same way. `model.js` `PMEM0` and `memOf`'s fallback (the
  hand-set prior, before a reply or offline) become 0, structural; the corals keep their stored reply
  (`reefid-photo-stats`), so only a first launch offline meets it.
- **Cost of the fit** [inference, not measured in Apps Script]: about 10,000 points × 201 grid nodes for the cells'
  likelihoods, then about 11 values of τ × 30 cells × 201² for the integration: some 15 million operations a refit, at
  the end of a fold run, cached with the reply.

## 7. Options

| | What | Benefits | Risks | Cost to undo | Depends on |
| --- | --- | --- | --- | --- | --- |
| **A** | Remove `FMT.N` only | Smallest; no structure change | Keeps `FMT.SD`, `MEM.N`, `MEM.PRIOR`, the weights and the online update: falls short of REE-393's outcome | A rules version per subject | REE-55 |
| **B** | Empirical Bayes per subject: each subject's formats and memory buckets share one scale, estimated from that subject alone (integrated), shrinking toward 0 | No cross-subject read in the sheet; no hand-set number | A subject with few cells cannot estimate its scale (sea slugs: 0, measured under V2), so its offsets stay near 0 whatever its answers; memory buckets shrunk toward 0, not toward the other subjects' memory | As A | REE-55 |
| **C** | **The design (section 3)**: one hierarchical model over every subject's formats and memory buckets, σ and τ integrated; the memory fit batch, like the format fit | No hand-set number in the fit; one method for both offsets and every subject (S1); a subject's new format starts from the others' effect, not 0; no order effect | The sheet reads every subject's snapshot to serve one; a subject's offsets move with the others' answers; the fish's few repeats predicted a little worse on today's log (cannot tell, section 4.3) | As A (a rules version per subject); `offsetsFit` replaced by the old pair | REE-55; `stats.gs` and `core/elo.js` free |
| **C'** | C with σ and τ at their best values (type-II maximum likelihood) | Cheaper (no integration) | τ collapses to 0 where data are few (measured: ME), pooling a subject into the others: fish memory +0.029 per player | As C | As C |
| **D** | Keep today's fit | No work | Keeps four hand-set numbers, against Pierre's aim | None | |

## 8. The build, in today's lanes (rule W27), and its checks

Lanes: each `core/*.js` part, `model.js` and `sync.js` one PR at a time; each `tools/sync/src` part likewise; `core.js`
and `Code.gs` are generated. Open PRs at writing [measured: `gh api .../pulls?state=open`, 2026-12-04]: #1765 holds
`sync.js` and `tools/sync/src` parts other than `stats.gs`; #1775 holds `core/achievements.js`; none holds
`core/elo.js`, `stats.gs` or `core/rules.js`. REE-55's two PRs come first (its PR 2 holds `core/rules.js`).

1. **PR 1, the fit as a pure function** (lane `core/elo.js`; tests): `offsetsFit` over {subject: {cell: points}} →
   {subject: {fmt, mem, memn}}, nothing calling it yet. Tests: a cell with few answers lands near its effect, with none
   on it, an effect nobody answered at 0; no cell is cut at any count; the same output on the same input (regression).
   Comparable to #1513, #1521, #1581, #1591, #1707: median 1.7 h (range 1.6 h-1.8 h) [measured: `tools/effort.py`].
2. **PR 2, the switch** (lanes `tools/sync/src/stats.gs`, `core/elo.js` again, `core/rules.js`; a changes file; the
   LEARNING.md sections "Per-format offsets" and "Photo memory"): the fold keeps the memory points, `statsOut_` serves
   `offsetsFit` over every subject, `eloReplay` follows, `FMT` and `MEM` leave `core/elo.js`, `STATS.FMT` + 1, a rules
   version per subject. Checks: the unit tests and `tests/core.test.js`'s sheet-against-core comparison; the real-log
   before/after replay of every player of every subject (each player's %, learned units and level Elo, today's fit
   against the new one; any player who moves reported by pseudonym to the integrator, never in the repo); the
   leave-one-player-out tables of section 4 re-run on the build's day. Comparable to #1509, #1644, #1693, #1706, #1760:
   median 4.6 h (range 4.2 h-6.7 h) [measured: `tools/effort.py`].
3. **PR 3, the app's fallback** (lane `model.js`): `PMEM0` 0 instead of the hand-set prior; regression only, after
   REE-55's PR 1, which holds `model.js`. Comparable to #1513, #1521, #1581, #1591, #1707: median 1.7 h (range
   1.6 h-1.8 h) [measured: `tools/effort.py`, the engine M band, the nearest measured].

**After the switch** (rule L11 "While the real log cannot judge yet"): the fish's repeat answers are too few to judge
the memory part. A Data issue reads, at about 1,500 fish answers scored after the switch from at least 5 players with
at least 100 each (REE-304's form), the fish's repeat answers, right against expected per player; and the formats'
small cells the same way.

## 9. Question for Pierre (under Rule 0)

**The offsets fitted with no hand-set number: one model for every subject (C)?** Today four hand-set numbers set the
format and memory offsets (`FMT.N` 20, `FMT.SD` 1, `MEM.N` 10, the memory prior −0.5 / −1.5). The design replaces them
with one hierarchical model whose shrinkage is estimated from the offsets of every subject together. On the real log it
changes nothing measurable for the corals and fish formats, fills the small cells (fish Find the X 0 → +0.8), and
predicts the fish's 102 repeat answers a little worse (the log cannot tell). It changes the corals' scoring, so it is a
rules version for every subject.
- **a**: C, the design (recommendation).
- **b**: B, the same per subject, no subject borrowing from another (simpler in the sheet; the sea slugs stay near 0).
- **c**: A, only `FMT.N` removed now.

*Recommendation: a.* It meets REE-393's outcome whole, one method for every offset and subject (rule S1), and on
today's log it costs nothing the measure can see.

## Integrator's calls (easy to correct, stated, not asked)

- This note's scope (the offsets' fit; trust and the photo replay's constants named, left out, section 2.3); the three
  PRs and their order; integrating σ and τ under a uniform prior rather than a half-t, which would need a scale set by
  hand; 0 as the structural start of an effect nobody answered and of the app's offline fallback.
