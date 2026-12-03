# Comparison 01: algorithms and data structures

| | |
| --- | --- |
| Perspective | 01, algorithms and data structures |
| Linear issue | REE-321 |
| Report E8W | <https://docs.google.com/document/d/1Qk_q0HdUuTF-zpYHH5ki6du9ITD7PN0GGHvdtfgSycE/edit> |
| Report Q7M | <https://docs.google.com/document/d/1XrxIqnQ61ZnWovaCcMPEsUPtYhGT4eksM1a342ez7AE/edit> (read from the local Markdown copy) |
| Commit | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (checkout `/home/user/reefid-review-7cbd546`) |
| Date | 2026-11-26 |
| Not read or not checked | No real answer log, sheet or phone. I did not rerun Q7M's experiments E1, E2 or E4, nor E8W's bank-coverage count or comeback harness. I checked their claims against the code at the commit, and I reproduced E8W's typed-confusion and trust edge case on the compiled `core.js` (script: `scratchpad/work/cmp01/check.js`). I read one decision record (`docs/decisions/2026-11-18-typed-answers-rest.md`) and `docs/LEARNING.md` in the checkout, but no `docs/reviews/` file. Linear was searched by keyword. Two searches hit a rate limit and were retried, so the coverage of issues may be incomplete. |

## 1. What reading the two together shows

The two reports share almost no findings. Q7M looks at **capacity and estimation**: what the stores can hold, what the
answer volume can identify, and how fast the estimators converge. E8W looks at **semantic correctness**: whether each
number means what the code says it means (exam evidence, the photos scored, a denominator, a gate). Neither report
contradicts the other's evidence. Each misses a class of problem the other finds. A review limited to either one would
have left out about half of what matters.

Read together, they meet in three places that neither report connects:

1. **The bar and the exam are one decision, and each report examined half of it.** Q7M §4.3 measures how slowly the
   bar opens the exam. A player who never misses needs 20 to 25 answers on a unit, and an expert reaches 53% shown
   progress after 300 questions. Q7M's preferred fix (option 3, centring a new unit's prior on the player's other units)
   is defended by saying "the exam still stands between the bar and the mark". E8W §1 shows that this guard is weaker
   than assumed. The exam picks a view before it looks for unseen photos (`model.js:610-637`, checked), so it can ask a
   photo the player has already answered right five times while an unseen reserved photo waits in another view. By
   E8W's reconstruction, 31 of 45 playable coral units have no reserved observation at all. The two findings therefore
   pull against each other. Shortening the bar's proof is safe only if the exam's evidence is sound. **The exam's
   evidence should be recorded, and where possible strengthened, before or together with any change that makes the
   exam open sooner.** Q7M option 2 (a placement test) depends on the same reserve and calibration material, so it has
   the same dependency.

2. **The two mix-up statistics are each half right.** Q7M §4.4 finds that the per-player false-alarm rate is a raw ratio
   with no prior. It recommends borrowing the pooled confusion score's form, "a prior worth eight offers"
   (`core/elo.js:530-531`). E8W §4 finds that the pooled confusion score has the wrong denominator for typed answers.
   Each typed substitution counts as one offer and one mix-up, and right typed answers count nothing. I checked the
   code: the per-player false-alarm rate already uses the denominator E8W asks for. `faTyped` (`core/score.js:283`)
   counts every typed question on another unit of the same rank as a chance to give the wrong name. So one statistic
   has the right denominator and no prior, and the other has a prior and the wrong denominator. Both live in the same
   engine, and rule S1 asks for one rule. The fix is one shared form for both: counts of real opportunities, including
   typed ones, plus a prior worth W opportunities.

3. **The confusion layer is fragile from two directions.** Q7M §4.2 cites the project's own measure of 2026-11-20
   (`docs/LEARNING.md:343-357`, checked). Where the mix-ups term acts, players are right 0.803 of the time. The app
   expects 0.696 with the term and 0.805 without it, so the term is still in the scorer after its evidence reversed.
   That term reads the pooled score that E8W §4 shows can be inflated. These are two independent lines of evidence
   (one on the real log, one a synthetic edge case) on the same layer.

## 2. Findings found by only one report

### 2.1 E8W only

- **Scoring a photo the player never saw (E8W §2). Established by code reading.** In `quiz.js:763-785` the unseen hint
  is excluded from `ph` and `fam`, but `d0` averages over `ph` including the closed hint, and the single-view penalty
  tests `ph.length === 1`. The photo time term (`photoTimeQ(ph)`) and the new-photo count (`nw`) also use the full list.
  `docs/LEARNING.md:1249` defines an answer as "the photos seen when answering (a corallites hint left closed is not
  logged with the answer)", and `:1245` adds "+0.5 for a photo shown alone". **The code contradicts the project's own
  specification.** REE-254 (Done) fixed the logging of the closed hint (#1529, 2026-11-24) but not these scorer inputs,
  so E8W's finding is a leftover of REE-254. E8W's arithmetic (difficulty 0.5 → −1 or +1) follows directly from the code
  shown. The fix is local and has a clear invariant. As with any change to the scorer's inputs, it needs a rules
  version (D5).
- **Exam evidence (E8W §1).** The view-first order is established by code reading. The coverage counts (9 of 45 coral
  units with five or more reserved observations) come from a single reconstruction that I did not rerun. They are
  plausible given the reserve's minimum bank sizes, but should be recomputed before anyone cites them to Pierre.
  Existing issues: REE-248 (reserve built from the species up), REE-319 (specimen overlap), REE-58 (held-out transfer
  analysis) and REE-27 (fish species exams). None of them covers recording first-exposure evidence per exam question or
  the view-first order, which is the new contribution.
- **The comeback floor can stall automatic introductions (E8W §3). Established by construction.** A new visit sets
  `CB.f = tally() + 10` (`model.js:1768-1769`), and `noOpen` holds while `tally() < CB.f`. A learner who answers fewer
  than 10 questions per visit therefore never meets an automatic new unit. This is the literal consequence of a
  documented rule ("a new visit after 30 minutes … opens no unit in its first 10 answers", `docs/rules/learning.md`), not
  a bug. Its weight depends on the deployment. The same rules say "someone should be able to master everything in a
  few hours", and IMR RAs train in long sessions, so the stall probably rarely occurs at IMR (my guess). For an
  independent learner on a phone, five questions a day is a natural rhythm. Related: REE-99 (comeback recalibrated,
  Backlog). Pierre's own words in REE-191 about the opposite problem (an "opening burst" that crushes success rates)
  show that the floor exists for a reason, so this change is one he should decide.
- **Typed substitutions in the pooled pairs (E8W §4). Reproduced.** I ran `confusionOf` on the compiled `core.js`.
  Twenty typed misses of A as B from one player give no pair, because the player is untrusted (variance 0, 0/0 is NaN).
  One right typed answer added makes the player trusted, because the z-score becomes 1/0 = ∞, and the pair is
  `[20,20]`. Adding 980 more right typed answers leaves it `[20,20]`. The score is 0.723, above `CONF.TRAP` (0.2) at
  `CONF.N` 20, so `dataLook` is true. For a player who also answers four-choice questions the pair becomes `[50,20]`
  (score 0.35, still above the threshold). E8W did not cite the decision record that set this rule
  (`docs/decisions/2026-11-18-typed-answers-rest.md`, integrator's call, "easy to correct"). That record weighed "not
  every unit as offered" and found that on the real log of 2026-11-18 no pair crossed `CONF.TRAP`. **The current effect
  on IMR is therefore measured as nil, but the rule has no safeguard against the case.** Typed answers will grow under
  REE-78 and under REE-191's lever 1 (up to 30% typed questions), so a typed-only pair can turn a few spellings into an
  automatic look-alike. The trust division by zero is a separate defect in `trustOf` (`core/elo.js:149`) and should be
  fixed in any case.
- **Evaluation method.** E8W recommends freezing pooled estimates and trust at each evaluation cutoff. It also notes
  that replaying actual questions can compare predictors but cannot compare draw policies, which need randomised
  logging. This sets the limits of the project's paired-replay habit (rules L11 and L12) and is worth recording as a
  limit there.

### 2.2 Q7M only

- **Storage that fails without notice (§4.1).** `app.js:372-377` (checked) catches every `setItem` error and drops it,
  and I found no quota handling. That a refused write is lost silently is established. Whether any player has hit
  the quota is unknown, and so is the cost in milliseconds on a phone. The work-per-answer figures are the project's own
  CI ceilings, not new measurements. Q7M's first step (catch the error, count it, show "Not saved") costs a few lines
  and turns an unknown into a measurement, so it should be done before arguing about IndexedDB. Existing issues: REE-263
  (work per answer on a phone-like CPU) and REE-265 (state kept incrementally).
- **What the data can estimate (§4.2).** Q7M's experiment E2 suggests that a photo's own residual adds nothing
  measurable at about 6,600 answers. The app's shrinkage (`PDIFF.W`) is what keeps it harmless. E2 is one synthetic
  world, as its author says. The information arithmetic behind it (standard error about 1/√(0.135 n)) is standard and
  agrees with the project's own offline fit ("not estimable yet"). The recommendation to tie each model layer to a
  stated estimability threshold is a principle, not a code change, and it would have prevented the mix-ups term case
  (§1, point 3). Predicting difficulty from photo features (explanatory IRT) fits the judged-ease prior the project
  already has. Related: REE-85 (fish judged-ease prior) and REE-193 (offline fit).
- **The bar's fixed prior (§4.3).** This finding meets REE-191 (In Review): an RA was bored because progress moved too
  slowly, and Pierre named the beginner/expert tension. REE-191's listed levers (typed share, finer ranks, placement
  test REE-112) do not include the bar's prior. Q7M adds a number REE-191 lacks: with the prior N(−2, 1.5²)
  (`core/score.js:168`, checked), a perfect player needs about 21 answers per unit, and about 12 if the prior is
  centred on what the player has shown elsewhere. The wording in `docs/LEARNING.md:682` ("never the global level, never
  another unit") makes this a rule Pierre owns, as Q7M says. See §1, point 1 for the condition.
- **The false-alarm lock (§4.4).** `examOpen` requires `ds − FA ≥ 0.85`, and the code caps `barOf` at 0.95
  (`core/score.js:367-369`, checked), so a false-alarm rate of 0.15 or more makes the exam unreachable. The raw ratio
  is established. How often the lock occurs among real players is not (Q7M's frequency comes from one simulated
  learner).
- **Two estimators, a noise floor, global state, and the sheet's ceiling (§4.5 to §4.7).** These are architecture
  questions with no harm shown to players. §4.7 matches REE-300 and REE-298. No issue I found names a threshold for
  moving the answer log off the sheet (Q7M §4.6). REE-283 and REE-81 are the nearest. IMR alone is far from that
  ceiling.
- **Smaller points.** The typed-answer tolerance is safe for scientific names. The trust rule is a cliff (an
  inference, not measured).

## 3. Choices both reports defend

Both reports name the same core as worth keeping: **one scorer shared by the game and the replay, the scoring record
logged with each answer, and the log as the only reference**. They arrive there by different routes. Q7M values it
because it made modelling mistakes recomputable. E8W values it as the model for a new observation-exposure index.
Both also endorse checking incremental values against a full recomputation (`VIEW_CHECK`, `FA_CHECK`). E8W keeps the
draw's controller as a baseline; Q7M asks for property tests on its exposure shares; these are compatible. The
agreement rests on independent readings of the code, not on one shared source.

## 4. Disagreements with consequences

- **Shortening the proof versus strengthening the evidence** (§1, point 1). This is the only real conflict between the
  recommendations. It is settled by order of work, not by choosing one report. Record each exam question's exposure
  class (E8W) first. Then any faster route to the exam (Q7M options 2 and 3) can be judged on whether learners pass
  exams on unseen observations. What would change the decision: if the real log shows that exam questions are almost
  always first exposures, Q7M option 3 can go ahead sooner.
- **Which repair for the mix-up statistics.** Q7M would copy the confusion score's prior into the false-alarm rate. E8W
  would split the confusion table into a choice table and a typed table. Copying the prior alone would carry E8W's
  denominator problem along unseen, so the shared form described in §1, point 2 is needed.
- **Trust.** Q7M suggests a continuous weight in place of the cliff. A continuous weight built from the same z-score
  would inherit the zero-variance edge case. Any redesign must handle typed-only histories explicitly, which E8W's
  test makes concrete.

## 5. Established for IMR versus open for other settings

- **Established in code, whatever the deployment:** the hidden hint affects scoring, refused writes are dropped
  silently, the typed denominator is inflated, trust divides by zero, false alarms use a raw ratio and can lock the
  exam, and the exam picks a view first.
- **Measured for IMR's content only (one reconstruction):** the reserve coverage per unit.
- **Measured nil for IMR on 2026-11-18, open as typed answers grow:** look-alikes created from typed answers.
- **Probably minor at IMR, likely to matter for an open edition (guess):** the comeback stall, the storage quota (more
  players who never sign in), and the sheet's ceiling.
- **To check with people:** whether trainers or RAs read "Instructor" or a passed exam as readiness for ReefCloud
  labelling; whether strong players read a slow bar as unfair (REE-191 holds one RA report); whether real learners
  play visits of under 10 answers; whether students pass exams on new individuals at the same rate as on familiar
  photos (REE-58).

## For the synthesis

1. **Score only the photos visible at answer time** (E8W §2). This contradicts `LEARNING.md` and is left over from
   REE-254. Established; applies to every deployment that has hints. Smallest fix, do it first, with a rules version.
2. **Record each exam question's exposure class before making the exam reachable sooner.** Q7M §4.3's faster bar
   relies on an exam that E8W §1 shows can reuse familiar photos. Code order established; coverage counts plausible
   (one reconstruction). Applies to IMR and more widely. Related: REE-191, REE-112, REE-248, REE-58.
3. **One form for both mix-up statistics:** real opportunities, typed ones included, plus a prior. Q7M §4.4 and E8W §4
   each found half. Established in code (I reproduced the `[20,20]` case and found that the false-alarm rate already
   counts typed opportunities). Current IMR impact measured nil on 2026-11-18; the risk grows with REE-78 and REE-191's
   typed lever. Also fix `trustOf`'s zero-variance case.
4. **Make refused storage writes visible** (Q7M §4.1). Silent loss is established; how often it happens is open.
   A few lines; matters most for an open edition. Related: REE-263, REE-265.
5. **Tie each model layer to the volume at which it can be estimated, and review the mix-ups term** whose evidence
   reversed (Q7M §4.2, the project's own measure of 2026-11-20). Plausible in general, established for that term.
   Applies widely.
