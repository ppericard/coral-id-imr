# Comparison: psychometrics and measurement (perspective 11)

- **Perspective:** 11, psychometrics and measurement. Mandate: "Assess what can reasonably be inferred about learning
  from the evidence ReefID produces."
- **Linear issue:** REE-331.
- **Reports:** G3P, <https://docs.google.com/document/d/1q4xZcgk9AmyBaBr5C19beZtZ2ajO2P8ZsjYU2RbhBNM/edit>;
  L2Q, <https://docs.google.com/document/d/1WYCHTW-_NZosRwDLc_iLvLoiixAk9tW20G2A15VXMio/edit> (read from the local
  Markdown copy).
- **Commit:** `7cbd5460db89b42e5d711f56ca8b098a4241440c` (checkout `/home/user/reefid-review-7cbd546`).
- **Date:** 2026-11-26.
- **Checked myself:** I re-ran G3P's scoring calculation and its reserve count against the checkout, read the
  practice model and its synthetic generator in `analysis.js`, read the progress help text, the reserve spec and
  code, rules L1 to L3 and L15, and the ROADMAP's declined list. I inspected L2Q's Probe B patch and output files
  without re-running them. I ran a small single-genus version of L2Q's Probe A instead of the full run. I re-read
  Beijbom et al. 2015 on PMC for the figure the two reports read differently. Scripts are in
  `/tmp/claude-0/-home-user-coral-id-imr/2051dcd0-6436-56fa-ab62-79a52c20cbd3/scratchpad/work/cmp11/`.
- **Not read or not checked:** the live backend. L2Q's live aggregates come from it: 13 ranked players, 1,449 rated
  photos with a median of 3 answers, 77 typed answers and no exam passed. I did not repeat either reviewer's browser
  session.

## 1. What the two reports establish together

The two reports reach the same verdict by different routes, and neither depends on the other's evidence. G3P works
from the meaning of each displayed number and from the target task. L2Q works from simulation probes and from sample
sizes. Their shared conclusions:

1. **Nothing yet links a ReefID score to survey labelling.** Both say this is the inference that matters most for
   IMR (G3P, "Put the next measurement where it changes a decision"; L2Q §4.1). L2Q shows that the app nevertheless
   tells players its corals are "as on ReefCloud photos". I confirmed the wording at `app.js:2536`.
2. **A change in the progress percentage is not evidence of learning.** G3P reaches this by taking the score apart.
   L2Q reaches it with a simulated non-learner whose percentage still rises (§4.2).
3. **The admin's practice slope mixes learning with the engine's own adaptivity.** G3P argues it; L2Q measures it
   (§4.3). I confirmed that the model has no term for photo difficulty (`analysis.js:2269-2299`) and that the
   synthetic generator draws photos at random (`analysis.js:4107`).
4. **The mastery exam is a same-day performance, not retention.** Both reports cite Soderstrom and Bjork 2015. That is
   one source, not two. The project's own rule L1 makes the same choice on purpose.
5. **Keep the adaptive engine for teaching, and get the evidence of learning from outside it.** L2Q proposes a fixed
   non-adaptive probe and a criterion check against survey points. G3P proposes an independently scored sample of the
   real work.

## 2. Discoveries found in one report only

### Only in G3P, and reproduced

- **The displayed score is not what the help says it is.** I ran `domStep(s, ok, 0, 4)` four times (miss, right,
  right, right) and got exactly G3P's numbers. The model's expectation was 19.90% and the displayed score 9.11% after
  three answers; after four they were 25.79% and 20.90%. The help calls the percentage "the share of all its photos …
  you would name alone and typed, as far as your answers on it have shown" (`progress.js:268`).

  The cause is in `core/score.js:220-227`. Below a knee set at twice the prior's own expectation (15.34% for a genus at
  offset 0, so the knee is about 31%), the bar is a ramp that starts at 0, not the expectation. Above the knee, the
  bar is reduced by false alarms, capped at 95% and then filled by exam steps.

  This matters most in the zone a new RA sees in a first session. G3P's alternative wording is cheap: "progress
  towards the practice milestone". It is a wording change, so the integrator can make it under AGENTS.md.
- **For most genera the reserve is empty.** I rebuilt the coral units the way `tests/reserve.test.js` does. For three
  synthetic ids, 25 of the 39 coral units with an exam reserved no observation, and 29 reserved fewer than five. The
  per-genus counts match G3P's: Acropora 15, Porites 15, Pocillopora 11, Stylophora 1, Anacropora 0, Seriatopora 0.
  G3P counts 40 slate genera; the extra one is presumably a genus with no exam (my guess).

  The cause is the floor: a unit keeps 30 observations in practice before it reserves any
  (`RESERVE.floor`, `core/tree.js:849`). The spec says so: "a thinner unit reserves little or nothing"
  (`docs/spec/reserve.md`). The help nevertheless promises exam photos "never seen before" without qualification.
- **"Instructor … you could teach it"** is in the help and in the first-pass toast. G3P proposes "Passed the genus
  challenge". It is a wording change that removes a claim no evidence supports.
- **Help during typing.** In an ambiguous match, the typed-entry help can show two candidate names and allow another
  try. A claim of unprompted recall should count first uncued submissions separately.
- **The hint photo is counted.** The photo-memory term uses only the photos the player saw (`seenPh`), but `nw`
  (fresh photos) and `d0` (photo difficulty) count the unopened hint photo too (`quiz.js:763-778`). I confirmed this.
  It is small, and it is related to REE-254, which is Done.
- **The survey task is a marked point, not a photogenic organism.** A point can fall on substrate, a boundary or
  survey hardware. Per-class errors also bias percent cover: G3P's worked example turns 5% true cover into 9.25%
  reported, at 94.75% accuracy. This changes what a criterion check must measure. L2Q's design scores right or wrong
  per point and does not address it.
- **Prediction and effect are separate questions.** G3P separates "does the score predict the work" from "does adding
  ReefID to the course help". For the second it proposes a randomised delayed-start design, and for an open edition it
  treats portability: each outcome names its subject, rank, label set and target task.

### Only in L2Q

- **Probe A: a non-learner's progress rises with volume.** For a simulated player fixed at 0.85, the bar goes from 9%
  at 50 answers to 67% at 900. I did not re-run it. My single-genus version (fixed difficulty 0, four choices) shows
  where the effect comes from. Within one genus the bar levels off after about 25 to 50 answers: about 66% at 25
  answers for p = 0.85.

  Over the whole slate, then, most of the rise is coverage: genera open one at a time, and an unanswered genus stays at
  0. Read this way, the leaderboard's first key mostly measures how many genera a player has shown, not how well they
  know them. This sharpens L2Q's point and agrees with G3P's "progress index". REE-191 (Pace for fast learners, In
  Review) works on the same symptom from the product side.
- **Probe B puts a size on the bias in the practice slope.** With a planted slope of 0.55, the model recovers 0.16 to
  0.34 under adaptive photo choice, and its 95% interval never contains the true value. The verdict "clear" survives.
  I checked that the patch changes only the photo pick (`patch_synth.py`) and that the output table matches the report.

  Two displays depend on the size of the slope: "+5 pts for twice the
  answers" and "answers to 80%". So does the "flat genus" flag.
- **The calibration is thin.** Photos have a median of 3 answers, and 77 typed answers stand behind the format that
  defines 100%. The figures come from the live backend, so I could not verify them. They are consistent with the
  project's own note that the photo spread rests on the prior.
- **Arithmetic of the exam.** Five right out of five gives a 95% lower bound of only 0.55, and a player whose true
  chance is 0.70 passes one attempt in six. The arithmetic is correct.
- **Smaller points:** the owner's account as a calibration contaminant (§4.4), "I don't know" scored as a plain miss,
  the error rate of the answer key, and 15 progress-rules versions in three weeks, so a percentage does not mean the
  same thing across weeks.

## 3. Disagreements that change something

### 3.1 How far the reserve protects the exam

L2Q rates generalisation as "good in design" because of the per-player reserve. It says the exam draws "first from up
to 15 observations that this player has never been shown" (§4.1, §4.5). G3P's count, which I reproduced, shows the
reserve exists for 14 of 39 units. For the rest, the exam falls back to observations never shown, then to the least
seen (`docs/spec/reserve.md`, "The exam").

Both reports describe the design correctly. Only G3P measured how often it applies. **Consequence:** L2Q's
endorsement holds for the large genera only. For the 25 others, it is an open question whether exam photos were really
unseen.

My guess, unchecked: an RA who reaches 85% on a genus of 18 to 30 colonies has seen most of them, because 30% of
practice draws a colony never seen (rule L3). The observation that would settle it is G3P's proposed audit: first
exposure by observation, per exam answer, in the real log. REE-58 (held-out transfer analysis), REE-248 (reserve built
from the species up) and REE-319 (specimen overlap) already cover it.

### 3.2 How good expert agreement is (Beijbom et al. 2015, one source)

L2Q reads the paper as setting a fuzzy ceiling: inter-annotator κ 0.59 on common coral genera. G3P calls the
agreement on coral genera "relatively high" and "encouraging".

I re-read the paper. The κ of 58.6 ± 2.9% for common coral genera is for visiting experts scored against a site's
archived labels; the same annotators repeating their own work reach 79.4 ± 4.2%. Agreement on the functional group
"coral" is high (about 84 to 90%). The paper's conclusion does describe coral genera as low-variability, but its own
genus figures are moderate. L2Q's reading fits the genus-level numbers; G3P's fits the paper's summary and the
functional-group level.

**Consequence:** the two reports agree on the method (several experts, adjudication, an "unclear" route). They
disagree on expectations. A readiness threshold must be set against the agreement measured among IMR's own reference
labellers, as G3P itself recommends. A cross-site figure cannot fix it.

### 3.3 What to do with the progress percentage

L2Q keeps it as a "conservative floor": it adds a range, puts answers given beside it, and ranks boards by level past
200 answers. G3P relabels it as a progress index and would show a predictive percentage only after a prospective
calibration on a defined task.

The fixes are compatible. G3P's diagnosis is the more precise: the help sentence is wrong below the knee and
uncalibrated above it. L2Q's floor reading still holds as a description of how the number behaves. **Recommendation:**
apply both. Change the wording and add the range now; a predictive percentage waits for the criterion study.

### 3.4 What to do about the practice slope

L2Q would add the logged difficulty, memory, mix-up and format terms as covariates, and an adaptive arm to the
recovery test. G3P would change the wording: "higher/lower success on these questions" instead of "helps/hurts". It
adds that who keeps playing, and when, is itself selected.

The covariates correct for the choice of photos, but not for the choice of who plays. The wording handles both, but
leaves a biased size on screen. Both are needed. Of the two, only L2Q's test arm would stop the bias coming back.

### 3.5 The criterion study and the declined list

L2Q points out that "Asking for ReefCloud images" is declined (`docs/ROADMAP.md:222`). Rule L15 makes ideal photos
the short-term goal, and ReefCloud point drills are parked for the medium term. L2Q argues that using IMR's own
survey points internally is a different request. G3P does not engage with the declined list.

Whether IMR's own points count as "ReefCloud images" is Pierre's reading to give, not a reviewer's. Until then, the
claim in the tour ("as on ReefCloud photos") is the one thing that can be softened at no cost. The related issues are
REE-174 (Training for survey organisations), REE-289 (Red Team 2, validity) and REE-320 (comparison with flashcards on
unfamiliar specimens).

## 4. Existing choices defended well

Both reports defend:

- the answer log with a scoring record per answer, as the single reference;
- per-player held-out exam material (G3P adds: where it exists);
- pre-declared primary effects, Holm and Benjamini-Hochberg control, and "cannot tell" verdicts;
- refusing to read the success rate as a level.

G3P adds the comeback page's explicit warning that stopping depends on success, which should be the model for every
analysis. It also defends constructive typing feedback in practice. L2Q defends the conservative bar as a floor, the
roughly 50-photo calibration set as the seed of a fixed probe (REE-112, the placement test, could carry it), and the
rule that a simulation never decides an effect on real people.

## 5. Scope and what needs real people

**Established for IMR at this commit:**

- the help text overstates what the percentage, the exam photos and "Instructor" mean;
- 25 of 39 coral exam units have no reserve;
- the practice-slope model has no difficulty term, and its recovery test cannot see the resulting bias.

**For another organisation or an open edition:** G3P's portability point holds. An outcome must name its target task
and label set before its numbers are reused. Fish and sea slugs share the engine with less data, and neither report
checked them. L2Q says so.

**What needs real people:**

- whether ReefID scores predict first-attempt agreement with adjudicated IMR survey points, per genus;
- whether gains hold after weeks without practice;
- how RAs read "2%", "Instructor" and the Elo;
- whether exam photos were really unseen;
- how often answers are given with help;
- the error rate of the answer key against a blind second identification.

## For the synthesis

1. **Correct three claims in the app's wording now.** The help's "share of photos you would name" (below the knee
   it is a ramp), exam photos "never seen before" (25 of 39 coral units have no reserve), and "you could teach it".
   Add the bar's range, and soften "as on ReefCloud photos". *Established* (reproduced at the commit). IMR and wider.
   REE-248.
2. **The practice slope is biased towards zero by adaptive photo choice.** Add the logged difficulty terms, an
   adaptive arm to the recovery test, and observational wording. *Established* in direction; size on real data
   *open*. Wider. REE-41.
3. **Progress mostly measures coverage of genera, not knowledge.** Do not rank or compare RAs on it alone. *Plausible*
   (simulation plus my single-genus check). IMR and wider. REE-191.
4. **One criterion check against adjudicated IMR survey points, with the expectation set by IMR's own inter-expert
   agreement.** Whether this conflicts with the declined "ReefCloud images" item is Pierre's call. *Open*, and the
   central unknown for IMR. REE-174, REE-289, REE-320.
5. **A fixed non-adaptive probe (before, after and delayed) and an audit of first exposure on exam answers.** *Open.*
   Wider. REE-112, REE-58, REE-319.
