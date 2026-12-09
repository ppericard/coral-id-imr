# The engine's reference model: the two syntheses compared (REE-395, 2026-12-07)

**Status: a comparison (docs only, Part of REE-395).** It changes no code, no sheet tab and no rule, fits no value and
decides nothing. It is step 8 of [the meta-study's plan](2026-12-04-engine-reference-meta-study-plan.md): the two
independent syntheses of the engine's reference model set side by side, by an agent that wrote neither. The authors
are named here only as **study A** and **study B**. Pierre decides after this (Pierre, 2026-12-05 06:25: «tu me forces à
prendre des décisions alors qu'on est dans une phase d'étude»). Every recommendation below is a recommendation.

**Labels (rule W11).** [A §n]: study A's synthesis, section n. [B]: study B's synthesis; [B-Sn ×]: the section "Cross
check of study A" at the end of study B's sub-study Sn; [B ×]: the same section of study B's synthesis. [code]: read
here in the repository at `4331f6a5`. [algebra]: redone here by hand. [judgement]: this comparison's opinion, with its
reason. [hypothesis]: a point the real log cannot judge yet. No player is named (rule D2).

## 1. Summary for Pierre

- **The two teams agree on most of the model.** Both say the engine is for one thing: helping a player name, later and
  without help, a specimen they have never seen, at any depth of the tree, including on poor photos where the
  identification is still possible. Both drop "choose the genus first", read no named rank, keep the specimen apart from
  the photo and memory apart from knowledge, compute the guess from the names actually shown, keep the reserve as the
  exam's stock, and want a declared "learned" claim instead of today's fixed exam. They agree that almost nothing of the
  general model can be estimated on today's log, and that everything starts read-only, then in shadow.
- **That agreement is real evidence, but not proof.** The teams worked blind to each other, with different sources in
  part, and reached the same structure. But both started from the same plan, the same repository reviews and your same
  words, and neither fitted a value. Agreement says the design is coherent; only the log and players can say it works.
- **They differ on six points that matter.** (1) Study B adds a direct test on how pleasant the game is: a policy that
  makes players more frustrated can be rejected even if they keep playing; study A only watches it. (2) Study A writes a
  name given in one answer as several hidden steps down the tree; study B keeps one sum and tests steps later. In
  practice both build the sum first. (3) Study A gives each player their own knowledge of a species below the genus
  asked from the start; study B keeps that on the photos' side until the data show players differ there. (4) Study A's
  first rule for choosing a question has a mathematical flaw that study B found: its score changes when one skill is
  written as two parts, even though every prediction stays the same. It can be fixed. (5) Study B wants any claim that
  a policy *teaches* more to come from players assigned to policies and tested later on protected specimens; study A
  relies on shadow readings and questions mixed into practice. (6) For numbers the data cannot give yet, study A borrows
  a start (from the level above, another subject, a published fit); study B falls back to the coarser model.
- **Study B's cross checks are mostly right.** Of the 24 points checked against study A, 19 hold as stated, 4 were
  already fixed in study A's synthesis, and 1 is right but narrower than written (section 5). Study A wrote no cross
  check of study B, and study B's documents had no automated review; this comparison is the only outside check on them.
- **Eight questions for you** (section 6). On four of them the teams already agree (poor conditions, what "learned"
  claims, how the path opens, the feedback for an unusual species); those need only your yes. The other four carry the
  differences above.
- **A first build path both would accept exists** (section 7): read-only readings, a richer selection record, the
  current engine kept as the baseline, the offline fit coarse first, the new player state in replay, and the selectors
  compared in shadow. None of it changes what players see.

## 2. What was read, and how

- **Study A's synthesis** in full: `docs/reviews/2026-12-05-engine-reference-model-synthesis.md` on the branch
  `claude/ree-395-synthesis` at `dd467031` (PR #1820), including its section 7.3 on the six review findings it took in.
  The one review comment on #1820 itself (no tilt exists when the offers do not bracket the aim) was read too.
- **Study B's synthesis** in full, and the section "Cross check of study A" of each of study B's seven sub-studies
  (Drive › Reef_ID › Studies, the documents titled "REE-395 — engine meta-study — Sn — study B" and "REE-395 — engine
  reference model — synthesis — study B", last changed 2026-12-07). The bodies of study B's sub-studies were read where
  a disagreement needed them; this pass happened to see most of them.
- **Study A's sub-studies** (S1 and S4 on `main`; S2 #1809, S3 #1810, S5 #1808, S6 #1815, S7 #1818 on their branches)
  were not re-read; they are cited as study A's synthesis cites them. They hold no cross check of study B.
- **REE-395** on Linear: the mandate ("What each pass delivers") and the latest comments, including study B's
  completion note and Pierre's note of 2026-12-05 that study A's documents had automated review and study B's had not.
- **The code**, only where a cross check made a factual claim: the photo draw's cap and memory buckets (`model.js`
  around line 459, `core/elo.js` `memBucket`), the shadow record (`model.js` around line 2360), `SEL_V`.
- **Not done**: no log read, no value fitted, no outside source opened. Study B read an older `main` (`443d193c`)
  without the three surveys for its studies and used the published survey only in its cross checks; study A had the
  surveys. Where the two differ on a count, study A's are the surveys'.

## 3. Where the two syntheses agree

The strength column says how much the agreement weighs: **strong** when the two reached it by different routes and it
holds against the code; **moderate** when both rest mostly on the same inputs (the plan, the repository's literature
reviews, Pierre's words); **weak** when it is agreement on a hypothesis neither can test yet.

| # | Agreed point | A | B | Strength |
| --- | --- | --- | --- | --- |
| 1 | The objective is later, unaided naming of an unseen specimen, at any node, on good and poor-but-identifiable photos, after a break. The level, the bar and the exam are proxies. Time played earns nothing | §1.1, §4 | "The objective and its limits" | Strong. Different wording (a table V by depth and band; a declared assessment distribution D), same object |
| 2 | Engagement counts through the learning a player loses by leaving (a voluntary horizon), not as a second currency with an exchange rate | §4 | same | Strong. Both reject an exchange rate unless Pierre asks for one; both say the evidence gives no optimal success rate |
| 3 | The success aim stays as a declared, provisional guard while teaching effects are unknown | §4, fork I | "What is the game optimizing?" | Strong |
| 4 | Choosing the unit first is legacy: the engine compares complete questions (specimen, photos, alternatives, format) | §5, §6.7 | "The path, the draw" | Strong. Both cite Pierre's REE-374 words and the same failure (the only good question can be discarded before it is compared) |
| 5 | One tree per subject, any depth; no number reads a named rank or a depth; parts add along the path and are centred on the parent; crossing groupings (sex, phase, look-alikes) are descriptors, not levels; an unasked or inert level changes no prediction | §6.1, §6.3 | "The questions the engine can choose", "Predicting a response" | Strong |
| 6 | `LEVELS` as code, `levelMove`, `START` and Q316's rank offset go; one update, shared by how uncertain each part is | §6.5, §8 | "How the current engine maps" | Strong |
| 7 | A specimen is not a photo; transfer is a fresh specimen; memory of a specimen or photo is apart from knowledge of a taxon, counted once per specimen, and collapsed to one term where the log cannot split them | §6.6 | "Predicting a response" | Strong |
| 8 | The photo is the choice; its descriptors predict its difficulty **and** say which conditions the measure and the exam must cover. The engine never ramps conditions by itself | §5, K6 | "The questions…", "What may earn a mark?" | Strong. This answers Pierre's 20:54 question the same way twice |
| 9 | The guess comes from the names actually offered, not from `plausibleK` thresholds; a typed name has no finite guess; the Matrix's 0.74 is not derived from the model and stays a comparator | §6.4, §7.3 | "Predicting a response" | Strong. Study B reached 0.74's flaw by another argument (a blind player carries no information) |
| 10 | Compound formats get one likelihood over the legal responses; REE-362's product form is a special case | §6.4 | same | Strong |
| 11 | A wrong name is one event: a named false alarm (rule L2) and one miss at the first fork where the two names part; never a full loss at every level. REE-26's choice of weights becomes moot | §6.5, §10.2 | "Predicting…", issues table | Strong |
| 12 | The missed-photo cap (#1816) was right; after a miss, under today's evidence, prefer a fresh specimen testing the same distinction, with an explanation, and no automatic rematch | §6.7, fork H | "An example after a miss", "What should happen after a miss?" | Strong on the cap (built, and the code confirms it); moderate on the order |
| 13 | Readiness may open a finer question; only direct, unaided answers award a mark; the universal four-unit group and the gates on the bar go | §6.8, fork K | "The path, the draw" | Strong |
| 14 | "Learned" becomes a declared claim (node, conditions, name form, delay), sampled by design; today's exam stays as a versioned baseline; where the reserve is thin, practice goes on and the claim says so | §6.8, fork L | "What may earn a mark?" | Strong. Both take Pierre's 2026-12-05 19:12 words on the reserve |
| 15 | The next action after each answer, not a planned series | fork J | "The path, the draw" | Strong |
| 16 | Three classes of numbers (structural, estimated with shrinkage, declared by Pierre); every legacy number is a comparator, not an optimum | §8 | "Numbers by class" | Moderate: both took the classes from the plan |
| 17 | Almost nothing of the general model is estimable today; build read-only readings first, then the state in replay, then selectors in shadow; players are the unit; held-out per-player log-loss and calibration | §11 | "Redesign order", "How the real log could judge" | Strong |
| 18 | Most issue dispositions: REE-245's second draw unnecessary, REE-136's duel rate loses its reason, REE-191 follows from readiness, REE-28 becomes one traversal, REE-257's duplicate adds no specimen | §10.2 | "What the engine issues become" | Moderate |

## 4. Where they disagree, point by point

### 4.1 Fun and frustration: watched, or a test a policy must pass

- **A** [§4]: fun is in the objective only through the horizon (a question that makes a player stop costs the learning
  left). Meanwhile a short list of declared requirements stands in (a tenable success rate, no item again and again,
  coverage, honest exams). Fun is "measured and watched, never pushed up".
- **B** ["The objective and its limits"; B-S1 ×]: the same horizon, plus a **direct experience floor** checked when a
  policy is evaluated: if reported enjoyment, boredom or frustration gets worse than an accepted baseline by more than a
  declared tolerance, the policy is rejected even if players keep playing. Its argument: IMR's trainees play as part of a
  course, so staying is not proof that the game is bearable. Two policies can tie on transfer and stopping and differ
  only in frustration; study A's formula leaves that case undecided.
- **Sources.** Both read the same target-difficulty experiments (geography practice; the number-line game). Study B
  adds the self-chosen versus assigned difficulty experiment: what players call motivating differs when they choose.
- **The cross check** [B-S1 ×] supports B, and study A's own text concedes the captive-player case without a rule.
- **Judgement.** B's floor is an addition to A, not a rival: it is one more declared requirement, applied to a policy,
  never to a single question, so it is not the «variable plaisir … en dur» Pierre rejected on 2026-12-05 06:25. It has a
  real cost: today's pulse comes late in a visit and misses early departures (70 ratings in 332 pulse events [survey B,
  via both]), so the floor needs a measure that also reaches short visits. Recommended: the horizon plus the floor.
  Question 1.

### 4.2 The tree: hidden steps, or one sum

- **A** [§6.2-6.4, fork B]: a question asks the forks where the key parts from each alternative; each fork is a step
  whose chances multiply, and a player who fails a step guesses among what they could not rule out. On a one-step
  question (almost every logged answer) this is one sum, today's scorer. Recommended "(a), built sums first".
- **B** ["Predicting a response"; B-S2 ×]: one additive sum for a direct answer; conditional steps only for a walk the
  player actually takes; a hidden sequence only if it predicts direct answers better. Its counter-arguments: (i) the
  recall term R applied at each of m steps gives R^m, a deeper question lapsing more after a break for no reason;
  (ii) a coarser name typed is not in A's answer set; (iii) a stepwise update can be overconfident against a joint one;
  (iv) two wrong names at the same fork get the same chance even if one is a convincing mimic.
- **Checks.** (i) is right: A writes s_i = R_i · ι_i · σ(η_i) [A §6.3, algebra]. (ii) is right; A sends it to a later
  PR [A §12.1, S2 4]. (iii) is a fair caution. (iv) holds against A's S2 study but not against the synthesis, which
  adds pair-specific rule-outs ς(a, b) and ς_p(a, b) inside each step [A §6.4, K1]. B's other point, that inserting an
  unasked node must not change a prediction, holds in A too: a node with one child is never a fork.
- **Judgement.** The two agree on what to build now (the sum) and differ on what the reference document states for a
  multi-step direct answer. The log cannot judge: 173 answers below the unit rank and none on one photo at two depths
  [survey B, via A]. [hypothesis] Recommended: the sum as the served form; steps as the hypothesis tested with the
  first format that has several (REE-26's fix, Down the tree, a typed species), adopted only if they predict better per
  player; and one recall lapse per question, not one per step, whichever form wins. Question 2.

### 4.3 What a player knows below the node asked

- **A** [§6.3, K2, fork C]: the player's sum runs over the specimen's whole lineage, down to its finest taxon and kind.
  This is where "a species unlike its genus" lives for the player: a miss on it goes mostly to that species, and the
  genus hardly moves. It leaves open whether "telling n from its siblings" and "reading n's specimens as members of a
  coarser node" are one term or two.
- **B** ["Predicting a response"; B-S3 ×; B ×]: the player's sum stops at the node asked. An atypical species is a
  pooled, item-side effect (b(n, a): how much harder a node is when asked at a given ancestor), so its miss is expected
  and barely moves the genus anyway. A personal species term shrinks to zero until replicated. Its counter-arguments:
  A credits a player who recognises the species under its genus name with knowing the species name (B-S3, "transferred
  credit"); where a surprise goes depends on the starting spreads, which are borrowed (B-S4 ×, risk 2); and writing one
  skill as two parts changes A's selection value (section 4.4).
- **Judgement.** On the pooled side the two agree: a species unlike its genus is hard at every depth asked. That alone
  removes most of the loop of 2026-12-04 18:35, because the engine stops reading the miss as news about the genus. The
  disagreement is only whether each player gets a term of their own below the node asked from the start. With few
  answers per player and species, that term would move mostly by its borrowed spread, which is study B's point, and
  study A's own build step 3 is the right test ("does their record on a species predict their next answer on another
  specimen of it, beyond the genus?"). [hypothesis] Recommended: keep the term in the reference model with its spread
  at zero until that test passes, which makes A's model equal to B's on the first day. Question 3.

### 4.4 The value used to choose a question

- **A** [§6.7]: before what a question teaches can be estimated, its value is the expected fall in uncertainty about
  the player's parts, weighted by node and band, discounted for a repeat (λ) and by the photo's ceiling; the draw
  follows that value in proportion and is tilted so that the mean predicted chance equals the aim.
- **B** ["The path, the draw"; B ×; B-S7 ×]: the real value is the gain in later transfer, which cannot be estimated per
  question today; meanwhile a fallback: among attainable offers, bracket the aim with the nearest offer on each side and
  mix them so the expected chance is the aim, keep a running balance of realised success, serve coverage promises in
  order, and offer a fresh specimen for an unresolved confusion.
- **B's objections, checked.**
  1. *The value depends on how a skill is written* [B ×]. Write S = X + Y, X and Y independent with equal variance. An
     answer that cuts the variance of S by d cuts that of X and of Y by d/4 each, so A's sum gives d/2 instead of d,
     though every prediction is the same. **Right** [algebra]. It matters exactly where A's tree splits a lineage into
     parent and atypical child.
  2. *A pair's own part can earn weight without changing unaided naming* [B ×, risk 1]. In A, a typed answer has
     G = 0, so the player's rule-out parts ς_p(a, b) never enter V. **Right** [A §6.4, algebra]; it is A's open K9.
  3. *Two sources of randomness* [B ×, risk 3]. Dividing by the sampling probability inside one shortlist does not give
     the offer's chance before the shortlist was drawn. **Right in principle**; the shadow record today stores, per
     selector, a unit and a rounded chance only [code: `model.js`, `selRec`], so neither chance is logged yet.
  4. *With two offers bracketing the aim, the mean fixes the draw* [B-S7 ×]. The chance of the easier one must be
     (T − L) / (H − L), whatever their teaching values. **Right** [algebra], but narrower than it reads: it is equally
     true of study B's own bracket, and with more offers the value acts within what the mean leaves free.
  5. *Signed values* [B-S7 ×]: at A's later stage, U = L + I − S · W can be negative, and a draw in proportion cannot
     take negative weights. **Right**; A's stage 2 needs another rule.
  6. *No tilt exists when no offer is on one side of the aim* (the review comment on #1820). **Right**; study B's
     fallback has the answer (take the nearest acceptable offer, stop accumulating an unattainable debt).
- **Judgement.** Objections 1 and 2 have one fix that also fits study A's own objective: value a question by how much
  it reduces the uncertainty of the *predictions that V is made of* (unaided naming of fresh specimens over the declared
  cells), covariance kept, instead of the sum of each part's variance. That is invariant to how a skill is split and
  counts a pair exactly as much as it changes naming. Objections 3, 5 and 6 are changes to the record and the
  fallbacks. Whether the tilted draw or the bracket holds the aim better per player is for the shadow to say, not for
  Pierre. [hypothesis] Recommended: study B's bracket as the interim rule and the comparator; study A's draw, with the
  corrected value and the fallback, as a third shadow selector. Question 8.

### 4.5 How a policy is judged

- **A** [fork M, §11]: the draw logs its probability; a declared share of reference questions in practice (rule L3's
  30%, its purpose stated) measures V over what the draw can show; two policies served by blocks to each player judge
  short outcomes only (study A says a block design cannot say which rule teaches more over a month).
- **B** ["How the real log could judge"; B-S1, S6, S7 ×]: a claim that a policy teaches more needs players assigned to
  policies, a common delayed probe sampled from protected specimens independently of the player's route and exam
  entry, everyone assigned counted (leavers included), and bounds for missing probes. Its counter-arguments: reference
  questions on nodes the player already holds favour a policy that opens fewer hard nodes (B-S7 ×, risk 2); an exam
  reaches only its entrants (B-S6 ×); learning carries over between blocks (B-S7 ×).
- **Judgement.** Both are right about different claims. A's tools judge challenge, calibration and short outcomes
  now; B's design is the only one that can judge teaching. B's design costs something real: probes outside a player's
  opened names meet rule L4's single path and REE-253 (research probes need Pierre's approval), and at today's scale
  (17 devices, 12 with 100 answers or more [survey B, via A]) a player-level trial would be weak for a long time.
  Recommended: A's instruments now; B's design written down as the gate before any policy is called "better for
  learning". Question 8.

### 4.6 A number the data cannot give yet

- **A** [fork O, Q8]: a part with no neutral start (a level's first spread, a pair's distance, the shape of the
  short-lived memory curve) borrows its start, named with its source and replaced at a stated gate.
- **B** ["Numbers by class"; B-S2, S4 ×]: no evidence for a spread means the served prediction uses the coarser sum and
  reports the finer variation as unknown; inseparable parts stay combined. Its response model (each rival's attraction
  in a softmax) starts all rivals equal, which needs no borrowed pair distance.
- **Judgement.** B shows that most of A's borrowed starts can be avoided by choosing a form whose zero is the coarser
  model; a borrowed number is then needed only where no coarser model exists. That is closer to Pierre's 2026-12-04
  06:16 words against hand-set numbers. Recommended: the coarser fallback first, a named borrowing only where there is
  none. Question 3.

### 4.7 Smaller differences

| Point | A | B | Judgement |
| --- | --- | --- | --- |
| After a miss, the same photo | Last, as a consequence of the value | A cue-guided replay stays eligible; the order is a hypothesis to test | B is right that A's λ does not put a missed photo last: when memory makes it harder, P with memory ≤ P new and λ = min(1, ·) = 1 [algebra]. The order is a direction from the literature, as A §6.7 admits. Keep the interim (fresh specimen first, never pushed), test replay against it |
| The cap's scope | Every bucket of a shown photo, capped at e^min(0, offset) | Would have tried the "shown, never right" bucket alone | The built cap is A's [code: `model.js` line 459 applies it to every bucket]; only that bucket is positive today, so the two are the same in effect. Nothing to decide |
| Several photos of one specimen | The most legible photo; ceiling = the best one's | Mean over distinct views plus a set term h(a, X) | Both are hypotheses with a structural neutral value; B notes complementary views (outline plus detail) that neither "max" nor a mean captures. The log decides (A fork F) |
| The response model | Recognise, rule out, guess among the rest; a "taken in" chance | One attraction score per rival (nominal model) | B-S5 × shows recognition and rule-out are exchangeable on a single duel: they are only told apart across varied alternatives. Add B's model as a third candidate to the read-only reading of the guess. The log decides |
| Find the X's wrong tap | Study A's S5 proposed a false alarm of the name asked (sent to its PR) | Never, without a name the player gave | B's argument (more easy decoys lower the reported rate) is right [B-S5 ×]; it is a progress rule, asked with its PR |
| A card's value | Only through the questions it unlocks | A card can teach on its own | B's point is right and untestable today. A hypothesis for the card PR |
| Coverage | A declared requirement, carried by weights and reference questions | Owner-declared promises with due dates, served oldest-feasible first | B is more concrete and needs no new value from the model; folded into Question 7 |
| Retries at an exam | Not treated | A retry changes the chance of a false award | B is right; it belongs in the claim's design (Question 6) |

## 5. What study B's cross checks found about study A

Study A wrote no cross check of study B. Study B's eight checks are listed with this comparison's verdict:
**right**, **already fixed** (study A's synthesis took the point in before this comparison), **narrower** (right, but
the case is smaller than written), or **not shown**.

| Check | Finding | Verdict |
| --- | --- | --- |
| S1 | A has no rule when reported frustration rises while players stay | Right (4.1) |
| S1 | The unseen pool changes with teaching; a policy can spend its hardest specimens early | Right: fix the protected distribution before assignment |
| S1 | One weight per finest taxon moves when a taxon is split | Right: freeze taxonomy and weights within a comparison |
| S1 | A draw probability corrects only where the target has support | Right: a cell no route reaches stays unmeasured |
| S2 | A mimic and an unlike name at the same fork get the same chance | Already fixed (pair-specific rule-outs, A §6.4) |
| S2 | Partial typing (a coarser name) is not in the answer set | Right; A sends it to its PR |
| S2 | R at each step gives R^m | Right (4.2) |
| S2 | A stepwise update can be overconfident | Right as a caution; the joint update is the check |
| S3 | The set ceiling 1 − ∏(1 − ι) lets a duplicate raise it | Already fixed (finding 5, ι = max, A §7.3) |
| S3 | A full-lineage sum credits a recognised species with its name | Right (4.3) |
| S3 | A selector can hold the aim using clear views only | Right: coverage of promised conditions must be explicit |
| S4 | A's cap covers every positive bucket, not only "shown, never right" | Right as a fact [code]; no effect today |
| S4 | λ cannot put the missed photo last | Right (4.7) |
| S4 | Summing ancestor and descendant gains can count one gain twice | Right; the same fix as 4.4 (value the predictions) |
| S4 | A hold on a reported file leaks through a sibling view | Right: hold the observation, not the file |
| S5 | Recognition and rule-out are exchangeable on a duel | Right [algebra: P = (1 + s + r − sr) / 2 is symmetric] |
| S5 | Find the X's false-alarm denominator grows with easy decoys | Right |
| S5 | 0.74 is a ratio of entropies, not evidence | Already fixed (finding 1, A §7.3) |
| S6 | An exam measures transfer among entrants only | Right; A's §7.1 K5 already splits the two instruments, B adds that leavers are missing |
| S6 | Compound questions cross specimen boundaries | Already fixed (finding 6, per stimulus) |
| S6 | A retry changes the award error | Right |
| S7 | Two bracketing offers fix the draw whatever their value | Narrower (true of any mean-holding rule, B's own included) |
| S7 | Signed values cannot be drawn in proportion | Right, for A's later stage only |
| Synthesis | The value changes when a skill is written as two parts | Right (4.4); the strongest finding of all |

**The strongest counter-arguments**, in order: the representation dependence of A's value (it touches the selector,
the atypical species and the pairs at once); the captive-player argument for an experience floor; and the evaluation
design (only players assigned to policies and probed independently can show what teaches). **Missed by both**: neither
synthesis says how the selection should treat a player who arrives through a live game or placement with answers
outside their opened names, beyond calling it rule L4's exception; and neither measures the phone cost of evaluating
complete offers, though both name it (study B's "device budget", study A's "budget of the device").

## 6. Questions for Pierre

Each question has options, a recommendation, whether the two studies agree, and what changes under each option.
Nothing is decided by this list.

1. **The objective and the game's experience.**
   - (a) Learning over the time players freely give the game, inside declared requirements, plus a floor on reported
     experience: a policy that makes players clearly more frustrated or bored than today is rejected even if they stay.
   - (b) The same without the floor: experience measured and watched only.
   - (c) Learning plus an exchange rate for fun, the rate yours.
   - (d) Limits only, today's shape written down.
   - **Recommended: (a).** *Agreement:* both reject (c) and (d); study B recommends (a), study A (b).
   - *Changes:* (a) needs a pleasure and frustration measure that reaches short visits (today's pulse comes late) and a
     tolerance you declare, checked per policy, never per question. (b) lets a tedious but effective policy through for
     trainees who must play. (c) needs a measure of fun and a rate. (d) keeps every limit as a number.
2. **The tree.**
   - (a) One sum along the path for a direct answer, served now; hidden steps tested with the first format that has
     several, kept only if they predict better; one recall lapse per question.
   - (b) Steps written into the reference now (study A's text), still built as a sum first.
   - (c) Today's two levels.
   - **Recommended: (a).** *Agreement:* both build the sum first; study B recommends (a), study A (b).
   - *Changes:* under (a) and (b) Q316's rank offset goes and REE-26's weight choice is moot. (a) keeps the reference
     model's text closer to what is served; (b) makes the first multi-step format inherit the step form without its own
     test. (c) keeps rank-keyed code.
3. **A part the data cannot estimate yet** (a player's own knowledge of a species below the node asked; a level's
   first spread; a pair's distance; the memory curve's shape).
   - (a) Fall back to the coarser model, the part kept in the reference with its effect at zero, and switched on only
     when the offline fit shows it (for the species term: a player's record on a species predicts their next answer on
     another specimen of it, beyond the genus). Borrow a named start only where no coarser model exists.
   - (b) Borrow a start for each (the level above, another subject, a published fit), named, with its gate.
   - (c) You declare each number.
   - **Recommended: (a).** *Agreement:* study B recommends (a), study A (b).
   - *Changes:* under (a) the first day is today's engine plus the pooled atypical-species effect, which already removes
     most of the loop of 2026-12-04 18:35; a player's own species term waits for evidence. Under (b) where a miss goes
     depends on borrowed spreads. Under (c) several small numbers are yours.
4. **A species or kind unlike its genus: what the player is told after a miss.**
   - (a) A short explanation of the visible cue, curator-supported, with the photo beside a typical specimen of the
     unit, and the species named where IMR content allows; first a read-only description of the *Heliofungia* answers.
   - (b) In the model only, nothing shown.
   - (c) Nothing: the unit asked stays the finest grain.
   - **Recommended: (a).** *Agreement:* both, with no agent curation (rules A1, C1); study B puts the cue first, study A
     the name.
   - *Changes:* (a) adds IMR-owned coral content below the genus and a check that the photo shows the cue; if it does
     not, the photo is asked at a coarser node or reviewed. (b) routes the miss right but the player can only learn the
     photo. (c) leaves the loop to curation.
5. **Poor observation conditions** (your question of 2026-12-04 20:54).
   - (a) Descriptors predict difficulty and say which conditions the measure and the exam must cover; rule L15 keeps
     clear photos first and widens the eventual claim to poor but identifiable natural photos.
   - (b) Predictors only.
   - (c) The engine brings poorer conditions on purpose as a player progresses.
   - **Recommended: (a).** *Agreement:* both.
   - *Changes:* (a) needs the stock of poor-but-identifiable photos counted per node before a claim promises them.
     (b) leaves "learned" silent on conditions. (c) needs a declared ramp.
6. **What "learned" claims.**
   - (a) A claim you declare (node, conditions, name form, delay, the false-award risk you accept, what a retry does),
     drawn by design among protected specimens, starting from today's values so nothing moves on the first day; today's
     exam kept as a versioned milestone; a mark says what it was checked on when the stock was thin.
   - (b) Rule L9's exam as it is.
   - **Recommended: (a).** *Agreement:* both. Study A adds a sub-choice: does every mark need answers from two visits (as
     the species' box does today)? It recommends yes, for every node.
   - *Changes:* (a) touches marks already earned only through versioned replay; the retry rule becomes part of the claim.
     (b) keeps the hardest photo of each view, which finds the unidentifiable photos first.
7. **How the path opens.**
   - (a) The prediction opens, the proof awards: no gate on the bar, no four-unit group; a card is offered when it makes
     a fair next question possible; you declare which targets and conditions a course promises and by when, and the
     engine serves overdue promises first.
   - (b) The same with a declared limit on how many unsettled nodes a player holds at once.
   - (c) Today's rules, each number declared.
   - **Recommended: (a), with (b) as the fallback** if a count after each card shows a burst. *Agreement:* both; the
     promises with due dates are study B's, the burst check study A's.
   - *Changes:* (a) lets an experienced player reach finer questions sooner (REE-191) and needs the promises written per
     course. (c) keeps the wait unit by unit.
8. **How questions are chosen, and how a new rule is judged.**
   - (a) The aim stays declared. In shadow, on the same complete offers: today's two selectors, study B's bracket with
     its running balance, and study A's value draw with the value corrected (section 4.4) and a fallback when no offer
     is on one side of the aim. Any served change is first judged on challenge, calibration and short outcomes per
     player; a claim that a rule teaches more waits for players assigned to rules and probed later on protected
     specimens, independently of their route (which needs your approval of such probes, REE-253).
   - (b) Study A's draw as the target rule, with reference questions in practice (rule L3's 30%) as the measure.
   - (c) Study B's bracket as the rule; no value draw.
   - **Recommended: (a).** *Agreement:* both want shadow first and complete offers; they differ on the value and on the
     evidence for teaching.
   - *Changes:* (a) adds a selector and a richer record, and makes no promise of a teaching gain before a player-level
     comparison. (b) serves a value with a known flaw unless corrected, and measures transfer only on held nodes.
     (c) gives up the value's preference among offers of equal chance.

## 7. The build path

### 7.1 What both would accept now

Nothing below changes what players see. Each line is read-only, a record, or shadow. Players are the unit (rules
L11, L12); where no gate is named, rule L11's default applies. Lanes are expected, the builder confirms (rule W27).

| # | Step | Both because | Lane | How the real log judges it |
| --- | --- | --- | --- | --- |
| 1 | **Read-only readings**: the *Heliofungia* answers described; the computed guess against `plausibleK`, with study B's per-rival model as a third candidate; the loop after a miss per device before and after the cap; the stock per node and per condition band; reserve leakage across roles (cards, foils, feedback, crops) | A §11 step 1; B steps 1-2 | `tools/studies/` | Per-player log-loss and calibration for the guess; counts for the rest |
| 2 | **The selection record**: the generator's version, the offer set or its seed, each offer's sampling chance and its chance of being served given the set, and new / shown / missed per offer | A step 2; B's correction (two sources of randomness) | `model.js` | Nothing to judge; it makes weighted readings possible |
| 3 | **Today's scorer and selectors frozen as versioned baselines** | B step 2; implicit in A | `model.js`, `core/` | Every later step is compared with them |
| 4 | **The offline fit, coarse first**: the coral species under their genus (pooled), then specimen against photo, then the unread photo tags | A step 3; B step 3 | the fit's tools | The spread's acceptance test; held-out players |
| 5 | **The player state**: one update shared by uncertainty, both sides, in replay first; one recall lapse per question | A step 4; B "one joint update" | `core/ability.js`, `core/elo.js`, then `replay.gs` | Next-answer log-loss and calibration against today's step sizes, one player left out |
| 6 | **Selectors in shadow** on the same complete offers, with the fallback for offers that miss the aim | A step 6; B "What would decide it" | `model.js` | Per player: distance to the aim, spread, share on new specimens and on missed photos, nodes never chosen |

### 7.2 What depends on Pierre's answers

| Step | Waits for | Note |
| --- | --- | --- |
| A measure of experience that reaches short visits | Question 1 | Only under (a) |
| The step form, with the first multi-step format | Question 2, and step 5 | REE-26's fix, Down the tree or a typed species |
| A player's own term below the node asked | Question 3, and step 4's test | Under (a), switched on by the test |
| The feedback line for an unusual specimen | Question 4, step 1, IMR content | No agent curation |
| The declared claim and the exam drawn by design | Questions 5, 6 | Stock per cell from step 1 |
| The path asking on the prediction, gates leaving one at a time | Question 7, step 5 | With the burst count |
| A served change to the draw | Question 8, step 6 | Short outcomes only |
| A player-level comparison with protected delayed probes | Question 8 (and REE-253) | The only test of what teaches more |

## 8. Where this comparison is unsure

- **It read study A's sub-studies only through its synthesis** and study B's mostly through their cross checks. A
  disagreement settled in a body section neither summary shows may be missed.
- **The verdicts on the cross checks are its own.** Eight were checked by algebra or code; the others by reading
  study A's synthesis against them.
- **The two syntheses use different words for the same things** (V and D, kind and subtype, card and introduction).
  Section 3 pairs them as this comparison read them.
- **The counts quoted are the surveys'**, with their limits: a device is not always a player, and the residuals run
  across app versions.
