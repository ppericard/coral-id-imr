# The selection policy: by what rule the next question is drawn (REE-395, sub-study S7, 2026-12-05, Fable)

**Status: a study (docs only, Part of REE-395).** It changes no code, no sheet tab and no rule, fits no value and
decides nothing. It is the Claude side's pass of sub-study S7 of the meta-study's plan
(`docs/reviews/2026-12-04-engine-reference-meta-study-plan.md`, on `main`), written on 2026-12-05 in two sittings:
from about 07:00 Manila against `origin/main` at `c7c11b16`, then from about 11:20 against `9f61f7d7`, after the cap on
the missed-photo weight had merged (#1816). It builds on the Claude side's S1 to S6 and on the three surveys. Another
team writes the same study; this pass read nothing of it.

**The forks are open.** Pierre, 2026-12-05 06:25 Manila (the integrator's launch message): «tu me forces à prendre des
décisions alors qu'on est dans une phase d'étude». No fork is settled before the synthesis. This study follows S1's
own recommendation (learning through the horizon, inside declared requirements) and S2's (paths add, steps multiply),
and section 14 says what would change under the other branch of each.

**Labels (rule W11).** [Pierre, date]: his dated words, quoted from REE-395, REE-374, a rule's source line or a
repository document that quotes them. [rule X]: a standing rule. [code]: read at `9f61f7d7`. [doc]: a document of the
repository, its figures as published there. [A], [B], [C]: the surveys, with their own labels. [S1] to [S6]: the Claude
side's sub-studies, read as section 2 says. [source, how far read]: an outside source ("search": a search summary or
an abstract read today; "page": a fetched page read through a summarising tool; "repo": as a repository note describes
it, not re-read; "memory": cited from memory, to verify). [arithmetic]: computed here on made-up inputs by a scratch
script that is not committed; an illustration, never a proposal. [logic]: follows from definitions written here.
[hypothesis]: this study's reasoning, to be tested. No player is named (rule D2).

## 1. The summary (two minutes)

1. **Today the engine decides in a fixed order: a route, then a unit, then a format, then a photo.** Only the last step
   reads the aim. Each earlier step has its own numbers: survey A's two tables for the draw hold 44 rows, 34 of them
   set by hand [A, counted here]. Three returns after a miss (the unit, the pair, the photo) come from three of these
   steps and add up on the player who misses most [S4].
2. **The reference rule is one draw over complete questions.** At each turn the engine samples a bounded set of
   **offers** from everything that exists for the player now (S6's candidates and cards), computes for each its
   predicted chance and its value, and draws one. The unit, the photo, the alternatives and the format are all in the
   offer; none is chosen first. Pierre's «le genre choisi devrait émerger» is then a property of the draw.
3. **The draw follows the value in proportion, tilted so that the mean predicted chance is the declared aim.**

       draw(a | offers) ∝ U_a · e^(y · P_a),     y solved at each turn so that the mean of P over the draw is the aim

   U_a is what the offer is worth, P_a its chance of a right answer. The tilt y is not a setting: it is the one value
   that holds the aim, found again at each turn. No width, no band and no weight is set by hand (section 6.4).
4. **F7, a target or a value: both, in two different roles.** The value ranks the offers. The target is a requirement
   on the mean, which Pierre declares, and the tilt is its price. When the log can one day estimate what a miss costs
   (how much it raises the chance that the player stops, times what they would still have learned), the price is
   produced, the tilt goes, and the aim becomes a result, as S1 says it should (section 6.6).
5. **Before any gate, the value is what an answer tells the engine about what the player would do on specimens never
   seen.** S1 says the engine cannot yet tell what teaches more. What it can compute from S2's state is the expected
   information of an answer, weighted by how much each node counts in the objective, with S4's discount for a repeat
   and S3's ceiling for a photo nobody can identify. That is the stage-0 value. It is small at both ends by itself,
   so a sure win and a sure loss are both nearly worthless (section 6.3).
6. **The two shadow selectors are two members of this family.** Selector A holds the aim question by question with a
   kernel whose width is a hand-set number. Selector B holds it on the mean, exactly, inside a hand-set band. The
   reference rule keeps B's exact mean and A's smoothness and replaces both numbers by the value. A third selector in
   shadow, on the same offers, would let the log compare the three before anything is served (section 6.7).
7. **The closed loop has two halves, and neither needs a number of its own.** The tilt holds the mean of the
   *predicted* chances at each turn. The difference between the result and the prediction moves the player's state by
   S2's one rule, so the prediction follows a player the model misjudges. The opening hold's threshold and allowance
   go. Until S2's update is built, the loop of the REE-374 study stands in (section 7).
8. **F8, the next question or a series: the next action, on a state that carries what a series would plan for.**
   Information is used up where a question was just asked and comes back with the answers given elsewhere, so the draw
   rotates without planning. The one series the model needs is a card and the first question it makes possible. The
   sources read do not support a planner here (section 8).
9. **Variety and coverage have four sources, none a rule of its own**: random offers at each turn, a value that falls
   where it was just collected, the alternatives and the formats as choices, and a declared share of **reference
   questions** drawn by design. That share is the one new number this study asks Pierre to own. It does four jobs:
   a floor of coverage, a measure of transfer the selection cannot bias, an anchor for the pooled ratings, and the
   place of rule L3's exploring questions (section 9).
10. **A route is not a dimension of a question.** Today's routes are of three kinds. Most are reasons the value already
    holds (the Again, the duel, Find the X, typed, calibration, the comeback): they become offers in the one draw, and
    their numbers go. Some are limits a player or a trainer sets (the custom quiz, the Duel tab, a live game). One is
    another sampler: the certificate, by design, outside the value (section 10).
11. **The log can judge little of this by serving, and much of it in shadow.** The selection record is one day old and
    restarted at policy version 2 with the cap of #1816. Section 15.4 gives ten readings with players as the unit. Two
    need no new build: the calibration of the offer predictor, and the same-photo return after a miss before and
    after the cap.
12. **Nine questions for the synthesis** (section 16). None is asked now.

## 2. What was read, and how

- **Linear** (2026-12-05, about 07:00 Manila): REE-395's description in full, its "Comments, summarised" included; its
  comments were not listed, to stay blind. REE-374's eight latest comments (2026-12-04 07:36 to 2026-12-05 06:33
  Manila), for Pierre's words of 07:36 and 07:41, the inventory of 18:50 and the read-only check of 2026-12-05. No
  Drive document was opened.
- **The plan** on `main`, in full: sections 3 to 5 as the frame, its section 6 entry for S7 as the mandate.
- **The Claude side's sub-studies**: S1 (PR #1806, at `0cda2d44`), S2 (PR #1809, at `67741a61`), S4 (on `main`) and S6
  (PR #1815, at `5898cc82`) in full; S3 (PR #1810, at `4695bb93`): its summary and sections 3 to 4.7 and 7 to 12; S5
  (PR #1808, at `88a24049`): its summary and sections 2 to 5.4 and 7 to 16.
- **The surveys**: A (PR #1804, at `b15b8c8c`): its summary and sections 3, 4.4 to 4.6 and 5 to 10, then its change to
  `f7e0f147` ("Four expectations, not one"); B (PR #1803, at `47dc9212`) in full, then its change to `aea1398c` (the
  one-tap events); C (on `main`): its summary, its table, its notes and its sections 4 and 5.
- **Docs**: AGENTS.md; rules L1 to L15 and S1 to S3; docs/LEARNING.md ("What each number measures", "The players we
  design for", "Research we rely on", "Beginners and experts", "One difficulty controller", "Per-format offsets", "One
  draw weight", "Within reach", "Selection in shadow", "Which genus comes next: the progressive path");
  docs/reviews/2026-12-02-question-selection-study-fable.md in full (the REE-374 study);
  docs/reviews/2026-12-02-selection-record-design.md, sections 1 and 6;
  docs/decisions/2026-12-02-selection-in-shadow.md and 2026-12-05-missed-photo-weight-cap.md; row 10 of the compound
  formats plan's table of decisions, and no more of it.
- **Code**: `model.js` `photoSet` (its weights), `drawW`, `reachOf`, `reachPick`, `weight`, `weighted`, `nextTarget`
  and the shadow from `fullP` to `shadowDraw`; `quiz.js` `planPhoto` down to the choice of the wrong answers;
  the header of `tools/answercost.js` and the start of its budget. `core/` was not opened: survey A and S2 are the
  reference for the scorer.
- **Outside sources**, public query terms only (rules C2, C7): fourteen searches and two page fetches today. Section 18
  says how far each was read. None was read in full text.
- **Not read**: the answer log and the Events tab (this study counts and fits nothing); the other team's pass; the
  loop measure of PR #1805 (cited as REE-374's comment reports it); the bodies of `distractors`, `openPick`,
  `duelPick`, `examSet` and `planFind`.

## 3. The inputs that touch this part, weighed

| Input | This study's reading | Where it differs, and why |
| --- | --- | --- |
| «on choisit le genre avant de choisir la difficulté. […] le genre choisi devrait émerger du moteur et du choix de la difficulté» [Pierre, 2026-12-04 07:36, REE-374] | Agreed, and made exact: the draw is over complete questions, and what the sampling of offers does first is divided out, so no stage decides (section 6.2) | "The difficulty" is not chosen first either. The chance and the value of each complete question are read together |
| «les questions, la série de questions, ou la question suivante» [Pierre, 2026-12-04 19:27, REE-395] | The next action, on a state that carries the series' effects (section 8) | A planned series is not recommended. One exception: a card with its first question |
| «alterner entre des questions plus faciles, des questions difficiles, entre des genres différents»; «la diversité des formats aussi aide beaucoup» [Pierre, 2026-12-04 19:37, REE-395] | Variety between nodes and formats follows from the draw (section 9). Easier and harder questions alternate when the content has nothing near the aim, and only then (section 6.5) | S1 found no source for alternating difficulty on purpose. This study adds none. The draw makes the alternation measurable, since it mixes harder and easier offers with known chances |
| «dynamique et qui tiennent compte de cet objectif de tenir le taux de réussite» [Pierre, 2026-12-02, as the REE-374 study quotes it]; REE-374, decided: hold the target success rate | Kept, and stronger: the mean predicted chance is the aim at each turn, by construction | It holds the *mean*. No single question is kept inside a band unless Pierre declares one (question B) |
| «il ne faut jamais que ça fasse chuter notre taux de réussite local à un stade où en fait on finit par nous décourager» [Pierre, 2026-11-23 21:05, as S1 quotes it] | Every question counts in the mean, a certificate's and a reference question included; the other turns pay for them (section 7) | None |
| «je préfère beaucoup plus les solutions simples et continues» [Pierre, 2026-11-23, as the REE-374 study quotes it]; «C'est quoi ces seuils arbitraires en dur??????» [Pierre, 2026-12-04 06:16, REE-395] | The rule has no threshold, no band and no schedule. Its numbers are in section 15.2 | "Simple" is true of the rule and less true of the computation: thirty predictions and one root at each turn (section 12) |
| «si on n'a pas de photos faciles pour ces genres, ben, il faut pas proposer ces genres dans le quiz» [Pierre, 2026-12-02 05:58, docs/LEARNING.md "Within reach"] | Kept as a consequence: an offer far under the aim keeps almost no share once the tilt holds the mean | It is soft, as the decided rule is |
| «c'était une solution très temporaire, le temps de revoir complètement le moteur de jeu» [Pierre, 2026-12-04 07:41, REE-374; the comment that quotes him reads it of REE-373's reach and of the selectors in shadow] | The shadow selectors and the reach factor are read as interim members of the family (section 6.7) | None; what his «c'» covers was not checked beyond that comment |
| «il faut vraiment se baser sur la littérature […] Il ne faut pas qu'on invente des trucs qui n'existent pas»; «ça peut être une adaptation des choses existantes ou une combinaison» [Pierre, 2026-12-02 06:08 and 06:11, as the REE-374 study relays them] | Section 6.8 says for each piece whether it is taken, adapted, combined or new | Two pieces are new and small: the tilt as the way to hold a success target, and the value weighed by the objective |
| «il ne faut pas le définir de manière arbitraire et en dur comme une variable plaisir» [Pierre, 2026-12-05 06:25, as S6 quotes the launch message] | The rule has no pleasure term. What a question does to the rest of the play enters as the price of a miss, declared through the aim today and estimated later | None |
| «pour plafonner le poids des photos ratées, oui, on peut faire ça de suite» [Pierre, 2026-12-05 06:27, the decision record of #1816] | Built and merged. In the reference rule the link it caps does not exist: memory enters the prediction, and a repeat is worth at most what a new specimen is (section 6.3) | The cap moved the served draw, so the selection record restarts at policy version 2 |

**Three inputs that came after S6 started.**

- **The cap is live** [code; doc: the decision record of 2026-12-05]. In `photoSet` a colony already shown weighs
  e^min(0, offset). `SEL_V` is 2, and rows of versions 1 and 2 are never pooled.
- **When the weight turned** [REE-374, the read-only check of 2026-12-05]. The served offset of "shown, never right"
  for the corals crossed zero between 2026-11-03 and 2026-11-06, not on 11-08 as S4's table reads. Every device logged
  since 2026-11-08 played the corals under the push. So no group of players can be compared across the turn, and the
  cap's effect can only be read before and after #1816.
- **What comes back, on the corals alone** [same check; devices as the unit]. After a miss the same photo returned
  25.1% of the time, against 12.5% after a right answer, on 11 of the 12 devices with enough answers. On the fish:
  0.9% against 2.3%, in pools much larger. Survey B's 19.0% against 8.5% is the two subjects together. The excess on
  the corals mixes the photo's weight with the unit and the pair coming back [the check's own caution].

**Against the plan.** Three points, argued below. The plan lists the route as a context, "a reason and a set of
limits": it is three different things (section 10). It asks how variety arises "from the value itself, from the
engine's uncertainty, or from a measured wear of repetition": the answer here is the first two through one term,
since at stage 0 the value *is* the engine's uncertainty, and the third when the log allows. And its policy draws "the
next question, or the next few, from candidates sampled over the whole universe": the sampling must leave no trace in
what is served, or it becomes "the unit first" again by another door (section 6.2).

## 4. Today's policy, as the reference model sees it

**The order of the decisions** [code: `quiz.js` `planPhoto`; A, Table 3]. A queued Again first; then the cards and the
comeback; then the draw of a unit (`weighted`: `drawW` × reach × 0.1 for a unit asked in the last four questions);
then a duel or a Find the X slipped in with a set chance; then an exam question; then typed or not; then `photoSet`,
which draws an observation near a target and is the only step that reads the aim.

**What that order costs.**

- **A unit can be chosen that has no question near the aim.** The reach factor (REE-373) softens it for the draw and
  the contrast questions. On the Duel tab, which has no such factor, a third of the answers given at a global level
  under 0.5 were out of reach by the model's own figures (33% of 594 coral answers, in a reading of 713 answers from
  8 players) [REE-374, the comment on the stopped Duel-tab patch, read on 2026-12-04 about 06:35 Manila].
- **Two questions at the same chance are worth the same.** The draw cannot prefer a new specimen to a photo known by
  heart, look-alikes to far choices, or a node with much left to learn to one the player holds [S1, section 6.3].
- **The returns add up.** After a miss the pair came back 1,084 times in 1,141, 676 of them within 2 answers; the unit
  1,043 times; the same photo 217 times [B, section 7]. A missed Again queues another. For two players who were
  missing often the Again was 24% and 30% of their answers, answered near chance [doc: the REE-374 study, section
  4.4].
- **Nothing answers a question that goes out under the aim.** 13% of the questions served were predicted under 0.65
  and 5% over 0.93 when the REE-374 study measured it (2,219 answers), with nothing that reacts to either tail [doc:
  that study, section 4.2].
- **The numbers.** Survey A's Table 1 gives the unit draw, the opening, the photo draw and the format 44 rows
  (sections 4.4 and 4.5): 34 set by hand, 6 structural, 2 written in a rule that quotes Pierre, 1 estimate reused as
  a weight, and the switches of the one-draw trial, which are off [A; counted here from its rows by a scratch
  script].

**What it does well, and the rule should keep.** The prediction is calibrated band by band on the pooled answers
[doc: the REE-374 study, section 4.2: read at the time of each answer, so a forecast]. Almost no question is a sure
win or a sure loss. The draws are random, so no photo is always the one served. And a question is always built from
one observation (rule P4).

**One expectation.** The engine has four readings of its own prediction today: the Elo steps leave the recall out, the
logged `e` leaves the format offset out, and the bar, the hold and the shadow take both [A, section 3 as changed at
`f7e0f147`]. The policy below reads one: the full prediction, with every term the scorer has (the REE-374 study's
piece D).

## 5. The candidate rules, compared

Each is written on the plan's skeleton: given the candidates C_p (S6), the prediction P and S1's value, how is the next
action drawn? "Numbers of its own" counts what someone must set, beyond the model's.

| Rule | What it needs to know | Numbers of its own | Where variety comes from | How it holds the aim | Where it fails |
| --- | --- | --- | --- | --- | --- |
| **Today**: a unit, then a photo near a target, routes first | The ability and the photo's difficulty | The 34 hand-set rows of section 4 | The weighted draws and the hold-backs | By the photo alone, question by question | Section 4 |
| **A kernel on complete questions** (shadow selector A; the geography system's first score [C, row 1]) | The full prediction of each offer | A width; the form of the lift for nodes with few answers | The kernel | Softly, per question; the mean drifts when the offers sit on one side | The width is set by hand. Two offers at the same chance differ only by the lift |
| **A bracket on the mean** (shadow selector B) | The same | A band and a wider band | A coin between two offers | Exactly, on the mean, inside the band | The band is set by hand; five fallbacks for when it cannot bracket |
| **The most informative question** (adaptive tests [C, row 16]) | The prediction with its uncertainty | None | None: it needs an exposure control with numbers of its own | It does not: the most informative chance is 0.68 with four choices, 0.81 with two and 0.50 typed [doc: the REE-374 study, section 6.3] | Too hard for a game; it overuses a few items and leaves many unused [C, row 16] |
| **The largest expected gain on a model of the learner** (machine teaching [C, rows 9 to 11]) | What each question teaches | The learner model's | None | It does not | What a question teaches is flat on today's log [S1]. Such teachers picked outliers, and one "cannot recover from earlier wrong answers" [C] |
| **A planned series** (a policy from reinforcement learning or planning) | The same, over a horizon | Many | The plan | By the reward's design | Section 8 |
| **A bandit on measured progress** [source: Clement et al. 2015, as S6 read it] | The recent success per activity | A window, thresholds and rates, set by hand there | The bandit's draw | It does not | With about a dozen answers per node in a first session, progress cannot be told from noise [doc: the REE-374 study, section 9] |
| **The value in proportion, tilted to the mean** (section 6) | The prediction with its uncertainty (S2's state) | None of its own; three declared (section 15.2) | Random offers; a value that is used up and comes back; the draw | Exactly, on the mean of the predictions; no band | Its stage-0 value is information alone. "In proportion" is a convention. The spread grows where the content has a gap |

The last row is the recommendation. The second and third rows are what it becomes when the value is replaced by a
count and one number is added (section 6.7), which is why the shadow record stays worth reading.

## 6. The rule

### 6.1 Two samplers

At each turn one of two samplers serves [S6, section 6.1].

- **The teaching sampler** draws by the value: sections 6.2 to 6.6.
- **The design sampler** draws a question whose choice does not depend on the engine's estimate of this player: a
  certificate's question (rule L9's exam and its kin) or a reference question (section 9). Its design is S6's. What
  S7 adds: its turns are drawn with stated probabilities and logged as such, and they count in the mean the teaching
  sampler holds (section 7).

### 6.2 The offers: sampled over the whole universe, at a bounded cost

**The universe at a turn** is S6's: every question in C_p (its key and its alternatives among the names shown, its
photos of one specimen not held from the player, its format available, the mode's own limits) and every card of the
fringe F_p.

**The offers.** The engine cannot score the universe: the fish alone have 26,534 photos in play [S3], and each can be
asked with many sets of alternatives. It samples a bounded set O of complete questions, each from one of five strands:

1. **By weight.** A node among the names shown, drawn by its weight in the objective; then a specimen under it not held
   from the player; then a rendering (one photo or several); then a few versions of the question (the alternatives:
   the key's siblings, a mix, far names; the response procedure: choose a name, type it, choose a photo).
2. **At the aim.** For some of those nodes, the specimen and the version whose predicted chance is nearest the aim,
   found in an index of the node's specimens sorted by difficulty and drawn around the aimed place, not taken
   exactly. `drawPhotos` already keeps a node's easiest and hardest question and its observations [code; doc:
   docs/LEARNING.md "Selection in shadow"].
3. **The pairs.** For the pairs on which the engine is least sure of this player (S5's own part of a pair), a contrast
   on fresh specimens, in the formats that read a pair.
4. **The fringe.** Questions that need a name not shown yet. If one wins the draw, the action served is the card for
   the smallest group it needs (S6: the key's siblings under one parent, the prerequisites written in the data), and
   the question follows it.
5. **By the mode.** In a mode that limits the candidates, the same strands inside its set.

**The sampling leaves no trace** [hypothesis]. Each offer is sampled with a probability the engine can compute,
prop(a). The draw of section 6.4 divides each offer's weight by prop(a): sampling-importance-resampling [source:
Rubin 1988, memory]. With many offers the question served then follows the value over the whole universe, whatever
the strands favoured. A node sampled first is not a node chosen first. With thirty offers it holds only roughly, and
an offer sampled with a small probability carries a large weight; a strand that samples evenly keeps those weights
bounded [source: defensive importance sampling, Hesterberg 1995, memory]. The engine has done this once already: the
one-draw trial of REE-245 divides each observation's weight by the density of the pool at its difficulty, so that "how
hard" is chosen before "which observation" [code: `photoSet`, the `ONE.on` branch, off].

**How many offers** is a budget of the device, not a number of the model: more is better, and `tools/answercost.js`
holds the ceiling (section 12).

### 6.3 What an offer is worth

S1 writes U = L + I − S · W: what the question teaches, what it reveals, and what it does to the rest of the play. Each
part has a stage at which it can be computed [hypothesis].

| Stage | What the engine knows | The value of an offer | The aim |
| --- | --- | --- | --- |
| **Before S2's state** (today's Elo: a count per unit, no variance per part) | How many answers a unit has | A count: 1 + 1/√(1 + m), the lift both shadow selectors use | Declared; held by a kernel (A) or a band (B) |
| **0. S2's state** | A mean and a variance for every part of the prediction | The expected information of the answer about what the player knows, weighted by the objective | Declared; held by the tilt |
| **1. The learning rates** (S1, section 5.2: one rate per kind of exposure, shrunk to equal rates, each with its spread) | Which kinds of exposure teach more | What the offer teaches, plus the information valued by the better choices it allows later | Declared; held by the tilt |
| **2. The stopping model** (S1, section 5.3) | How a question changes the chance that the player stops, and what is left to learn | L + I − S · W | Produced: no tilt; the realised rate is an outcome |

**The stage-0 value.**

    U_a = λ(a) · ι(a) · Σ_{n ∈ know(a)} w_n · Δv_n(a)

- **Δv_n(a)** is how much the answer is expected to reduce the variance of the player's part at n. S2's update gives
  it with no new number: a part moves by its variance times the step's surprise, damped by the sum of the variances
  of every part the step read [S2, section 4.5]. It is zero when the outcome is sure, right or wrong. It is small
  when the answer would mostly be explained by something else: a guess the alternatives leave (S5), or the memory of
  a photo already seen (S4).
- **know(a)** is the knowledge the answer bears on: the nodes of the question's steps, the specimen's own finer taxa
  and kinds below them [S3, S4], and the pair's own part for each alternative the player must rule out [S5]. The
  player's memory of the specimen and of the photo is left out. It carries to nothing unseen, so it is no part of V
  [S4, section 4].
- **w_n** is the weight of node n in the objective: the edition's weights of the taxa (S1's Ω), times the weights
  between depths and between bands of conditions that Pierre declares [S1, section 10; S6, question H]. The band is
  the one of the photo shown, so that practice on a poor photo counts in the poor band (S1, section 4.4: what is
  practised should resemble what is tested).
- **λ(a)** is S4's discount for a repeat, at most 1: the chance on the same photos taken as new over the chance with
  the player's memory. **ι(a)** is S3's ceiling: the chance that the photos shown hold what naming the node needs.
  Both have the structural value 1.

**What it gives with no rule of its own** [logic].

- A new specimen is worth more than a repeat, twice over: the memory explains part of a repeat's answer, and λ counts
  what is left.
- A specimen of a species the player misreads inside a genus they hold is worth much: its own node is uncertain and
  the genus is not. This is S4's "another specimen of the same finest taxon first".
- A contrast after a mix-up is worth much while the pair's part is uncertain, and less after each answer on it. So an
  Again cannot chain: the information it was asked for is used up.
- A question a strong player is sure to get right is worth nothing. A question a beginner is sure to miss is worth
  nothing either.
- A node nobody has asked this player is worth much as soon as a question on it is within reach.

**What it does not give.** It is not a measure of what teaches. A node the engine is sure the player does not know has
little information left, and so little value, while it may be exactly where there is most to learn. Three things
soften this at stage 0. Such a node is usually out of reach, and the decided rule already sets it aside softly. Its
uncertainty comes back with the answers given elsewhere (S2's process noise, on the answer clock). And a surprise
there raises its uncertainty at once. The real answer is stage 1. Until its gate, the directions S1 takes from the
literature (a new specimen, look-alikes mixed, the answer after an error) agree with what the information term
prefers, which is a reason to accept it as the first value, not a proof that it is the right one.

**One part is left open: what an answer tells every player.** An answer also reduces the uncertainty of the pooled
parts (a photo nobody has rated). Today the calibration bonus and the calibration set stand for that (`CAL`, `CSET`)
[A, Table 1]. In this frame it is the same term on the pooled side, weighted by how often the item will be drawn for
anyone. This study leaves it at its structural value, 0, and gives the job to the reference questions (section 9)
and to the offline refit, until the log shows that new photos stay unrated too long.

### 6.4 The draw: in proportion to the value, tilted to hold the aim (F7)

    draw(a | O) = [ U_a · e^(y · P_a) / prop(a) ] / Σ_{b ∈ O} [ U_b · e^(y · P_b) / prop(b) ]
    y  such that  Σ_{a ∈ O} draw(a | O) · P_a = T′

P_a is the full prediction of the offer: S2's steps, S5's guess, S4's memory, the recall after a break. T′ is the aim
for this turn (section 7). Three choices are in these two lines.

1. **In proportion.** An offer is drawn with a chance proportional to its value. It is not always the best offer.
   Three reasons. The values are estimates, and choosing the largest estimate is choosing the one most over-rated
   [source: Smith and Winkler 2006, search: the abstract]. A rule that always takes the best overuses a few items
   [C, row 16]. And a random draw with stated chances is what lets the log judge the rule later (section 11).
   Drawing in proportion to a need is not new: one derivation of the best review schedule under a quadratic cost of
   reviewing gives a review rate proportional to the chance that the item is forgotten, with one parameter that
   trades reviews against recall [source: Tabibian et al. 2019, page]. That it is the right sharpness here is a
   hypothesis: an exponent other than 1 on U would be a number, and nothing read gives one.
2. **Tilted.** Among all the draws whose mean chance is T′, the tilted one is the nearest to the draw in proportion:
   the least change that holds the requirement [source: the projection of a distribution under a mean constraint,
   Csiszár 1975, memory]. y rises when the valuable offers are too hard and falls below zero when everything is too
   easy. Solving it is a search in one dimension on a function that only rises.
3. **On the mean, not on each question.** The requirement is that the player's success rate is tenable. It is a
   statement about a rate. One large trial found learning about the same for targets from 50% to 80% of success, and
   worse only at 95% [C, row 1 and its note]: nothing read says that each single question must sit at the aim. What
   keeps a question from the extremes is its value, which is nearly nothing there.

**What the tilt means.** y is the rate at which the draw gives up value for a higher chance of success. Read through
S1's formula it is the price of a miss that the declared aim implies: if each miss raises the chance of stopping by
some amount, and stopping costs what the player would still have learned, then holding an aim is the same as
charging that price [hypothesis]. The log has a first lead on that amount: 37% of 54 sessions end on a miss, against
a miss rate of about 19% [B, section 8]. At stage 2 the price is estimated, the tilt is dropped, and the aim is what
comes out. So F7 is not a choice between a target and a value. The value ranks; the target is a declared requirement
on the mean while the price of a miss is unknown.

**A use of y nobody asked for.** Logged at each turn, y says for each player how far the content within reach sits
from the aim: high when everything of value is too hard, negative when everything is too easy. It is a measure of the
engine's third aim, "content is the binding constraint" [doc: docs/LEARNING.md "The players we design for"], per
player and per node, with no new count.

### 6.5 An illustration, and the case with nothing near the aim

Made-up offers, each with a chance and a value [arithmetic].

| Offers (chance, value) | The aim | The draw in proportion alone | With the tilt | The chances served |
| --- | --- | --- | --- | --- |
| (0.55, 1.0) (0.72, 0.8) (0.80, 0.6) (0.88, 0.4) (0.98, 0.05) | 0.85 | Mean chance 0.70 | y = 11.9: shares 2%, 13%, 25%, 43%, 17% | Mean 0.85, spread 0.09 |
| The same five | 0.75 | Mean chance 0.70 | y = 2.9: shares 21%, 28%, 26%, 22%, 4% | Mean 0.75, spread 0.12 |
| (0.55, 1.0) (0.60, 0.9) (0.97, 0.08) (0.98, 0.05): nothing near the aim | 0.85 | Mean chance 0.60 | y = 8.7: shares 13%, 18%, 41%, 28% | Mean 0.85, spread 0.18 |
| (0.90, 0.2) (0.95, 0.1) (0.98, 0.05): everything too easy | 0.75 | Mean chance 0.93 | No y holds the aim: the least likely is served | 0.90 |

The third row is the one to look at. When the content has nothing near the aim, the draw holds the mean by mixing
harder questions that are worth something with easy ones that are worth little: about one in three hard, two in three
nearly sure. That is Pierre's «alterner entre des questions plus faciles, des questions difficiles», produced only
where the content forces it. It is also the nearest this rule comes to the mix the REE-374 study rules out (sure wins
with sure losses). The difference is that a sure loss has no value and is never served. Whether the mix is wanted, or
whether the easier side alone should be served there as selector B does, is question B.

### 6.6 The limits and the fallbacks

**Limits**, all from the other studies: the names shown, the prerequisites and the scope [S6]; one specimen per
question (rule P4); a photo the player has reported is held from them [S4]; a specimen shown in the session's last
questions waits while another can be drawn, as decided on 2026-11-19, until S4's short-lived memory term is estimated
[S4, section 8]; the mode's own set; the rules of presentation Pierre keeps (a card only after a right answer, an
exam unannounced).

**Fallbacks.**

| Case | What is served | Why |
| --- | --- | --- |
| Every offer is under the aim | The likeliest; the fringe is closed by the same fact | No tilt can hold the mean. y says so in the log |
| Every offer is over the aim | The least likely | The same on the other side; REE-191's expert |
| No offer has any value | The nearest to the aim, at random among equals | S1: with nothing left to learn or to find out, the engine is indifferent |
| A new subject, with no pooled answers | The same rule on structural values: difficulties at 0, spreads borrowed [S2, section 4.6] | The value is then nearly even, and the draw nearly uniform over the offers |
| A mode with very few candidates | The same rule on its set | Section 10 |
| Questions planned ahead of the answers (`AHEAD`, for slow lines) [A] | Each is drawn on the state at the time it is planned, and logged with its planned and its scored chance, as today | A limit of the device, visible in the record |
| The model falls back to two levels [S2] | The value is then per unit and per pair | Today's grain, with nothing to switch |

### 6.7 What the two shadow selectors are within it

Both run on each ordinary draw, on the same offers, and serve nothing [doc: docs/LEARNING.md "Selection in shadow"].

| | Selector A, the soft reach weight | Selector B, the bracket | The reference rule |
| --- | --- | --- | --- |
| The value of an offer | A count: 1 + 1/√(1 + m); × 0.1 for a unit asked in the last four | The same | Section 6.3 |
| How the aim is held | Per question: a kernel around the aim, its width the photo draw's (`PICKD.SIGMA` and the photo's own uncertainty) | On the mean, exactly: one offer under the aim and one over, mixed | On the mean, exactly: the tilt |
| What keeps a question from the extremes | The kernel | A band of 0.10 around the aim; 0.20 before it falls back | Its value |
| What is set by hand | The width; the lift; the 0.1 | The band and the wider band; the lift; the 0.1 | Nothing of its own |
| What the offers are | Up to 6 units by reach, up to 4 questions each, each in the format a schedule gives | The same | Section 6.2: the versions and the formats are among the offers |

- **B is the sharp limit of the same idea.** Holding a mean while taking the best value needs at most two offers, one
  under the aim and one over [logic: a linear programme with one constraint]. B is that, with a band in place of a
  value.
- **A is the per-question reading.** It is the reference rule with a count for the value and a kernel for the tilt.
  Its mean drifts when the offers sit on one side of the aim, which is the point REE-377's reading measures (its M2).
- **What REE-377's reading decides is unchanged, and narrower than the reference rule's question.** It asks whether
  A's soft form keeps the chosen questions inside T ± 0.10 almost as well as B [doc: the record's design note, section
  6]. The reference rule would not pass that test by design: it lets a question of value sit further from the aim and
  pays for it elsewhere. So a third selector in shadow, on the same offers, is the measurement that compares the
  three (section 15.4, line J2). Until then A and B are the interim, which is how REE-374's comment
  of 2026-12-04 reads Pierre's words of 07:41.
- **The gate restarted.** The record's gate is about 1,500 answers on the ordinary draw from at least 5 players with
  100 each, all under one policy version. The record began on 2026-12-04 at 20:18 (193 rows from 2 devices at survey
  B's reading), and #1816 raised the version to 2 on 2026-12-05.

### 6.8 Where each piece comes from

| Piece | Status | Built on |
| --- | --- | --- |
| Complete questions as the candidates; a bounded sample scored at each turn | **Taken** | The selection record's design (REE-377); item selection in adaptive tests [C, row 16] |
| The sampling divided out | **Adapted** | Importance resampling [source: Rubin 1988, memory]; the engine's own one-draw trial (REE-245) |
| The value as expected information | **Taken**, then weighed | Item information in test theory [doc: the REE-374 study, section 6.3: Birnbaum 1968, Lord 1980, not re-read]. The weights of the objective on it are **new**, and small |
| Information used up and coming back | **Adapted** | A model in which an action's worth grows with the time since it was last taken, named with online education among its uses [source: Kleinberg and Immorlica 2018, search] |
| A draw in proportion | **Adapted** | Randomised selection among the best items in adaptive tests [doc: the REE-374 study, section 6.3]; a review rate proportional to the chance of forgetting [source: Tabibian et al. 2019, page] |
| The tilt that holds the mean | **New**, small | No practice system found today holds a success target this way. The published forms are a distance to the target per item [C, row 1], sampling around a target [C, row 2] and tests aimed above 50% [doc: the REE-374 study, Eggen and Verschoor 2006]. The device itself is standard in statistics [memory] |
| The loop as the model's own correction | **Adapted** | The target moved by the last ten answers, which "indirectly correct[s] a potential estimation bias" [doc: the REE-374 study, Papoušek and Pelánek 2015]; a rating whose uncertainty grows when results keep surprising [doc: docs/LEARNING.md "Research we rely on"] |
| Reference questions by design | **Taken** | Every tenth question on a random item, in the geography system; tests on held-out images [C, rows 1, 7, 8] |
| A card priced by its first question | **Adapted** | S6; the outer fringe of knowledge spaces, as S6 read it |
| The next action, not a plan | **Taken** | Section 8's sources |
| A route as a label | **Reef ID's own** | A consistency change inside the engine |

## 7. The closed loop on the realised rate

REE-374 decided that the engine holds the target success rate. Three things can pull the realised rate away from the
aim, and each has its own answer.

1. **The offers are not at the aim.** The tilt answers it at each turn, exactly, for the predicted chances. No window
   and no gain.
2. **The prediction is wrong for this player.** The REE-374 study found the prediction right on average and 8 points
   too high for one beginner over 200 answers. In S2's model the difference between a result and its prediction moves
   every part the answer read, the root first while it is uncertain, and the process noise keeps the root listening
   [S2, section 4.5]. So a player the model over-rates sees their level come down, and the next offers are priced
   lower. This is the loop the geography system runs on its last ten answers, done by the model on itself. Nothing is
   moved but the prediction: the proof, the bar and the marks do not read it (S6: the prediction asks, the proof
   awards).
3. **Some questions are not drawn by the value.** A certificate's question is as hard as its design says. The
   teaching turns pay for it: if a share s of the turns are design turns expected at a chance P_d for this player,
   the teaching aim is T′ = (T − s · P_d) / (1 − s). With an aim of 0.80 and one design turn in ten at 0.60, T′ is
   0.82 [arithmetic]. The exam then costs the player slightly easier questions around it and never a lower bar,
   which is what the REE-374 study recommended (its question 5).

**What goes.** The opening hold's sum, its threshold and its allowance (`INTRO.HOLD`, `SLACK`), and `holdEase`. The
hold also keeps new cards back while a player is under the aim: in the rule, a card is served only when a question
that needs it wins the draw, and a player whose level has just come down has few such questions within reach.

**What stays to be watched** (S1's requirement, as an outcome): per player, the realised rate against the aim over
their last answers, and the shares of questions predicted under 0.65 and over 0.93. If a player's realised rate stays
off the aim while the predictions sit on it, the model is wrong for them in a way its state cannot absorb. The
remedy is then one more part in the state, a fast one, which is inert until the log asks for it [S2's own rule for a
level].

**If S2's update is not built first.** The Elo has no variance per part, and the first half alone would leave the
second undone. The interim is the REE-374 study's piece B as written there: the hold's sum, read against the aim,
moving the aim of the next questions both ways. It keeps two hand-set numbers until the model replaces them.

**The aim itself** is not moved by the loop. It is declared [S1, question B], by the level today. S1 argues that what
it should follow is how new the player is and how much they have left to learn. That is a change to a declared
number, for Pierre, and the draw is the same either way.

## 8. The next question, or a series (F8)

**The answer** [hypothesis]. The engine chooses the next action. It does not plan a series. What a series would plan
for is carried by the state the next choice reads.

| What a planned series would arrange | How the next-action rule gets it |
| --- | --- |
| Not the same node again and again | The information on a node is used up by each answer and comes back with the answers given elsewhere |
| A missed specimen's kin soon, the same photo late | The surprise raises the uncertainty of the specimen's finer taxa; the memory lowers a repeat's worth [S4] |
| Easier questions after a bad run | The level comes down (section 7), so every offer is priced lower and the tilt moves the draw to the easier ones |
| A new name, then questions on it | The one true series: the card is served because a question that needs it won the draw (section 6.2) |
| A test of several questions on one node | The certificate, a sample by design [S6] |
| Several things compared on one screen | A compound format: one question with several judgements [S5] |

**Why not more.**

- **The evidence.** Of the published comparisons of sequencing policies found by reinforcement learning with a
  baseline, over half favoured the policy, and the review's conclusion is that they did best where they were
  constrained by ideas from the learning sciences [source: Doroudi, Aleven and Brunskill 2019, search]. Two simple
  heuristics came close to the best schedule in two models of memory [source: Khajah, Lindsey and Mozer 2014,
  search]. Teaching framed as planning under uncertainty taught a simple concept faster than its baselines, in one
  laboratory task [source: Rafferty et al. 2016, search: the abstract of its 2011 conference version]. A framework
  with performance guarantees for teaching several concepts to a learner who forgets was tried on recognising animal
  species from images [source: Hunziker et al. 2019, page: the abstract; its algorithm and its guarantee were not
  read]. And none of the sixteen systems of survey C plans a series adaptively [C, section 4].
- **The model.** A plan is as good as the model of what teaches, and that model is flat here [S1]. A plan built on a
  guess goes wrong over several questions where a single choice goes wrong over one.
- **The cost**, on a phone, and rule L11.

**What the next-action rule cannot do**, said plainly: anything where the order itself matters beyond the state.
Starting on clear cases and fading to hard ones [S1, section 4.4]; ending a visit on easier questions [S1, section
7.3]; a warm-up after a break. Each is a hypothesis about how a question's worth depends on what came just before,
so a term of S(q | h), 0 before data. The draw's own randomness is what lets the log look for them (section 15.4,
line J7).

**A third way exists and is not proposed**: to describe a family of policies by a few parameters and search it with
few players per setting [source: Lindsey et al. 2013, search]. It is the published answer to "many settings, few
learners". It needs an outcome measured per learner within a short horizon, which is S1's hardest measure.

## 9. Variety, coverage, and the range of conditions (F10)

**Variety** [logic].

- **Between nodes**: the offers are sampled anew at each turn across the names shown, by weight; and a node just asked
  has less information left.
- **Between specimens**: a new specimen is worth more than one seen; a specimen just shown waits (section 6.6).
- **Between alternatives and formats**: they are among the offers. A format reads something the others do not (a duel
  the pair, Find the X a name's false alarms, a typed answer the recall) [S5, section 9], so its information is
  highest where the engine knows least of that kind. A mix of formats follows, with no share per format.
- **A measured wear of repetition** is the third source the plan names. It is a term of S, 0 before data: whether a
  player stops more readily after several questions of one kind. One company found that the same reminder sent again
  soon loses its effect and recovers with time, and built its choice on that [C, row 5]. Nothing of the kind is
  measured here yet.

**Coverage of every node.** The teaching draw covers the nodes where something is left to find out. It lets a node
fade in two cases: the player holds it (nothing left), or it is out of reach. The second is wanted (the decided rule).
The first is where a floor is needed, for three reasons: a bar that rests on old answers should be checked; a learned
node is where transfer can be measured cleanly; and one system left five items unplayed for eighty-one weeks without
anyone noticing [C, row 2].

**The reference questions** [hypothesis]. A declared share of the turns is drawn by the design sampler, with no
certificate under way: a node the player holds, drawn by weight; a specimen never shown; one photo alone; the format
the design names. They are rule L3's exploring questions (30% of the questions on a unit held, a colony never seen)
with their purpose stated. Four jobs:

1. **The floor of coverage** for held nodes.
2. **A measure of transfer the selection cannot bias.** S1's question E: it is the geography system's reference
   question, taken where rule L3 already has one.
3. **An anchor for the pooled ratings** (section 11).
4. **The stock is used evenly**: every specimen keeps a chance of being shown to someone.

Their cost is section 7's third point: they are off the aim, and the other turns pay. The share is Pierre's to declare
(question C). Rule L3's 30% is the value it would start from; this study proposes none.

**The range of conditions as a player progresses.** S3's answer is kept: a descriptor is not a thing the engine
chooses on. Poorer photos come through two doors [logic].

- **The chance.** A poor photo is harder (S3's conditions part), so it sits near the aim only when the player's
  knowledge has risen.
- **The value.** The objective is a table by band (S1). Practice on a photo counts in its own band. When the clear
  band of a node is known, nothing is left to find out there, and what is left is in the poor band. So the draw moves
  to poorer photos of a node the player holds, by the weights between bands that Pierre declares, with no ramp and no
  gate. `RARE` and the lean of the first questions are today's hand-set forms of that.

The design sampler is where a descriptor is read directly: a certificate and the reference questions are spread over
the bands the stock has [S6, section 6.3]. So F10 has the same answer as in S1 and S3: a coordinate of the measure,
and through the weights a coordinate of the value; never a dial.

## 10. What a route is

The plan sorts the route as a context: "a reason and a set of limits". REE-395 lists it as a choice variable. Today's
routes [A, Table 3] are three different things [hypothesis].

| Kind | Today's routes | In the model | What goes |
| --- | --- | --- | --- |
| **A reason the value already holds** | The Again; the duel slipped in; Find the X; typed or not; the calibration question; a unit due after its card; the comeback | An offer among the others. Its reason is that it is worth something now: the pair is uncertain, the name's false alarms are unread, the specimen is new, the recall after a break has lowered every prediction | `CONTRAST` (the chance, the gap, the queue of 3), the duel's × 3 and × 2, `FIND.P`, `TYPED`'s shares and the trial's numbers, `CAL.RATE` as a mechanism, the comeback's halves |
| **A limit someone set** | The custom quiz; the Duel tab; a live game; any game or mode | The same draw inside a smaller set of candidates: the player's selection, a set of formats, the trainer's list. S6's fifth limit | Nothing: the modes stay Pierre's and the player's |
| **Another sampler** | The mastery exam; the species' box and group exam; the ultimate exam; the reference questions | The design sampler (section 6.1) | The exam unit's weight × 0.05 [S6] |

**A card is not a route.** It is an action (S6), served when a question that needs it wins the draw.

**The route in the log.** The selection record's `r` stays, as a label read off the offer that was served: its
format, whether its pair had just been mixed up, whether its specimen was new, which strand sampled it. A reading
that asks "how long did a mix-up wait for its contrast" needs the label. No branch of the engine does.

**What this does to the three returns after a miss** [logic, on S4's section 6]. They become one offer set priced by
one value. After a miss the uncertain parts are the specimen's finer taxon, the pair, and a little of the unit. The
offers that read them (another specimen of that taxon, a contrast on fresh specimens, the unit at large) all rise,
and each falls as soon as an answer has read it. The same photo does not rise: the miss is in its memory, which the
prediction reads and the value leaves out. Against the measured returns, the photo's return after a miss should then
be no higher than after a right answer (25.1% against 12.5% on the corals before the cap), and the pair's return
should stop after one or two answers where today a missed Again queues another.

**A caution on "soon".** Nothing in the stage-0 value makes a contrast wait. It may come on the very next question,
when the feedback that showed both photos is seconds old. S4 gives the specimen a short-lived memory term and finds
none at the unit. The pair may need one: a mix-up's pair asked again within 2 answers was answered right 77% of the
time, and 57% of the time when it came 6 to 10 answers later [B, section 7: 676 and 49 returns, with no control for
which pairs came when]. That is a lead for S4's term at the pair, and the same curve would then space the contrast
with no gap set by hand.

## 11. The pooled ratings under the selection, and the record

**The risks** [C; doc].

- **Ratings drift under adaptive selection.** An Elo's variance inflates when the items are chosen by the ratings
  [doc: docs/LEARNING.md "Research we rely on", Bolsinova et al. 2025].
- **The selection reads its own noise.** Among the photos near a beginner's aim, the draw favours those rated easy,
  and those include the ones rated too easy by chance. The chosen photo then tends to be harder than its rating: the
  same effect as choosing the best of several noisy estimates [source: Smith and Winkler 2006, search].
- **Exposure.** A rule that prefers a few items rates them well and leaves the rest unrated [C, rows 2 and 16].

**The guards**, all already in this study or in S2.

1. **The offline refit at each milestone**, served as the starting means and spreads [S2, section 4.5].
2. **Shrinkage.** A photo with few answers stays near its observation, its taxon and its descriptors (S2, S3), which
   is the cure the decision literature gives for the second risk.
3. **The reference questions.** Their specimens are drawn without reading the photos' ratings or the player's
   estimate. Their answers are the part of the log on which a rating can be checked free of the selection.
4. **A random draw with stated chances.** Every offer keeps a share in proportion to its value, and the strand that
   samples by weight reaches every specimen.
5. **One surprise shared on both sides** [S2]: an answer by a player the engine hardly knows moves a photo less.

**What the record needs**, beyond today's keys (`v t ta r pp pd wa sa sb fb pl`).

| Field | Why |
| --- | --- |
| The version of the sampling, and the seed of the turn's offers | The offers can then be rebuilt from the replayed state, and any other rule run on them |
| The served offer's value, and its chance in the draw given the offers | S1's reading 3 and its "coin flips": every turn is a draw with a stated chance |
| y | Section 6.4: the price of a miss this turn; the content gap per player |
| Whether the specimen was new, shown or missed; the strand | S4's request; the route as a label |
| A third selector's choice | Section 6.7 |
| The cards among the offers | S6's request |

- **What "a stated chance" covers.** The chance of the served offer *given the offers* is exact. Its chance over every
  set of offers that could have been sampled is not in closed form. Two readings do not need it: a comparison of
  rules on the same offers (the shadow), and a comparison of what followed the harder or the easier of two offers
  that the same turn could have served. An estimate of V over the whole population does need known chances, and the
  reference questions have them by design.
- **The policy must be replayable.** A reading that rebuilds the offers needs the draw to read only the replayed
  state, the content and statistics in force, and the seed. Today the draw also reads what is kept in memory only
  (the last four units, the session's window, the Again's queue) [A, Table 2]. The record's design note met the same
  wall for the reach [doc: docs/LEARNING.md "Within reach", the real log]. This is a requirement on the build, and
  what the state holds is a data format other code follows: Pierre's at build time (AGENTS.md "Working mode").
- **Each new key in the Context column** needs the script's next version, and a sheet column needs Pierre's word. None
  is proposed here.

## 12. The cost on a phone

`tools/answercost.js` counts the work of one answer and CI holds its ceilings [code; rule L13].

- **Per turn**: one full prediction per offer (S5 counts at most 8 patterns for four names), a path sum per step (a
  few dozen additions on the deepest tree [S2, section 6]), the information of each step from quantities the update
  already holds, and a search in one dimension for y (a few dozen passes over the offers). The shadow already makes
  about 29 predictions on each ordinary draw inside every ceiling [doc: docs/LEARNING.md "Selection in shadow"]. The
  rule replaces the unit draw, `photoSet` and the shadow with one pass of that size, and adds the versions of each
  question. Whether it fits is the tool's to say, at build time. The number of offers comes down first.
- **Computed once** (rule L13): per data version, each node's index of specimens by difficulty, its weights and its
  pairs; per state version, each node's mean and variance. `drawPhotos` is the first of these today.
- **Planned ahead.** Three questions are planned ahead of the answers for slow lines. The rule tolerates it as the
  draw does today.

## 13. Rule by rule

Every standing rule may be challenged [Pierre, 2026-12-04 21:04, REE-395]. What this part keeps, changes or drops.

| Rule or decision | Its aim | In the model | Verdict |
| --- | --- | --- | --- |
| **REE-374**, hold the target success rate; choose over the whole question space | A tenable rate; no unit chosen blind | The tilt; the offers | **Kept**, made exact for the mean |
| **L3**, "~80% target success"; no manual selector | Adaptive difficulty | The declared aim; the modes are limits, not a selector | **Kept**. The aim's two points by level stay S1's question B |
| **L3**, 30% of the questions on a unit held explore a colony never seen | New specimens; photos rated | A new specimen is worth more by the value; the reference share takes the rule's place, with its four jobs | **Restated: for Pierre** (question C) |
| **L3**, more single-view questions as the level rises | Each view learned alone | The rendering is among the offers; one photo alone is harder, so it comes as the chance allows (S3's set rule) | **Aim kept**; `FORMAT`'s third column goes |
| **L7**, choices harder gradually; look-alikes soon | A simple start; look-alikes teach | The alternatives are among the offers, held at the aim. "Soon" is an outcome to watch while what a contrast teaches cannot be estimated | **Aim kept**; `FORMAT`'s points go |
| **Within reach** (REE-373) | No unit forced on a player who cannot answer it near the aim | A consequence of the tilt, for every offer | **Kept**, generalised; `REACH` goes |
| **L1**, time never schedules a question | No habit tool | The value reads answers, never days. The recall after a break is in the prediction, as the rule's first exception allows | **Kept** |
| **L2** | A false alarm in the bar | Untouched; S5's | **Kept** |
| **L4**, one path for every game | One source of truth | Every mode draws from C_p; a mode is a limit | **Kept** |
| **L9**, the silent exam | An honest "learned" | The design sampler; its turns count in the mean | **Kept** (S6) |
| **The Again** (one contrast queue; within reach since 2026-12-02) | A mix-up is corrected by a contrast | An offer, worth much while the pair is uncertain; it cannot chain | **Changed**: the queue, the gap and the chain go. S4's question 5 and S5's formats decide how it is asked |
| **A photo not twice in the session's window** (2026-11-19) | No photo seen again within minutes | A limit on the offers until S4's short-lived term is estimated | **Kept** as a declared floor |
| **The cap on the missed-photo weight** (2026-12-05) | A missed photo is not pushed | The link it caps is gone; a repeat is worth at most a new specimen | **Kept in substance**, moot in form |
| **Selection in shadow** (REE-377) | Measure before serving | Section 6.7: a third selector | **Kept**, extended |
| **The compound formats' shares**: 5% each, a cap of 30% [Pierre, 2026-12-01 19:49: «ok pour l'instant, 5% par mode, un plafond à 30% comme valeur de départ»] | A careful start | A format's share is an output of the draw. His caps can stay as limits | **For Pierre** (question I) |
| **L11**, the simplest algorithm that works | Few parts to calibrate | One rule replaces the routes' numbers. The computation is larger, and the stage-0 value needs S2's state | **Kept**, with that cost said |

## 14. Under the other branches

This study stands on S1's form (a) and S2's form (a). What changes under the others [logic].

| Choice of this study | Objective (b): learning + λ × fun | Objective (c): limits only | Tree (b): one sum at the node asked |
| --- | --- | --- | --- |
| One draw over complete offers (6.2) | Unchanged | Unchanged in form: the offers are those inside the limits | Unchanged: one chance per question either way |
| The value of an offer (6.3) | A second term per offer, the fun it is expected to give, times λ. It needs a prediction of fun per question, from one-tap answers that are few and lean to the easy [S1] | No value: every offer inside the limits is worth the same | Information lands on the node asked and the root. A species under the genus asked has no part of its own unless S3's terms are kept apart from F1, so "another specimen of the missed species" cannot rise by itself |
| In proportion, tilted to the mean (6.4) | The tilt becomes the guard against the pleasant corner: a value that leans to the easy is pulled *back* to the aim | The draw is even inside the limits and tilted to the aim. That is selector B without its lift, or A with a flat value. Each limit is a threshold someone declares: a band, a gap, a share per format | Unchanged |
| The aim as a declared mean, later produced (6.4) | The aim is never produced by learning alone: λ enters it | The aim stays declared for good | Unchanged |
| The loop (7) | Unchanged | The REE-374 study's piece B, as a mechanism with its numbers | Unchanged in form; S2's update has fewer parts to share a surprise among |
| The next action, not a series (8) | Novelty and wear get a worth of their own, so the "worth that comes back with rest" model applies directly [C, row 5] | Unchanged | Unchanged |
| The reference share (9) | **More needed**: with fun in the value, a measure the value cannot touch is the only check | Unchanged | Unchanged |
| Routes dissolve (10) | Unchanged | They stay as mechanisms: with no value, nothing else says when a contrast is due | The Again and the wrong pick across branches need rules of their own (S2, section 9), so two routes stay. The depth asked becomes a choice the draw makes, where under steps it follows from the alternatives |
| Conditions through the value (9) | Unchanged | A ramp per band, declared | Unchanged |

Two readings. Under limits only, this study's machinery survives and its content does not: the draw still samples
offers and holds the mean, and every preference between two questions at the same chance becomes a declared number.
Under the one-sum tree the rule is the same and it sees less: what the players' report of 2026-12-04 18:35 is about,
a species inside a genus, is below what the value can read.

## 15. The closing lists

### 15.1 What this study assumes of the others

- **S1**: the value U = L + I − S · W in one currency; the tenable rate, coverage and honest exams as declared
  requirements; V as a table by depth and band over a declared population with the edition's weights; the aim
  declared until its gates. If S1's population is the pool as it stands, the weights w_n are the stock's.
- **S2**: a mean and a variance for every part, on both sides; one surprise per step, shared by uncertainty; a process
  noise on the answer clock, estimated; a node never answered predicted from its parent. **The stage-0 value needs
  this state.** Without it the value falls back to a count, which is what the shadow selectors use.
- **S3**: the ceiling ι; the conditions part of a photo's difficulty and the bands; kinds as nodes; the set rule for
  several photos. Without ι, a photo nobody can identify drifts to "very hard", keeps a high uncertainty, and is
  worth much to the value: the failure the engine's second aim names would come back through the information term.
- **S4**: memory at the specimen and the photo, left out of the value; the discount λ; a short-lived term, perhaps at
  the pair too (section 10); a reported photo held; the session's window as a floor meanwhile.
- **S5**: the guess computed from the alternatives; the alternatives and the format as choices; what each format
  reads. **A pair's own part must count in the objective** for a contrast to be worth anything at stage 0. If V reads
  recognition alone, a contrast stays a declared direction, and section 10's first row keeps one rule.
- **S6**: C_p, F_p and the card as an action; the certificate's design, its entry on the proof and its stock; the
  weights between depths. The burst of openings is S6's open risk and this study adds to it: a node never asked is
  where information is largest. What tempers it is the chance (a telling question on a new node is hard for a
  beginner). S6's check K2 and its fallback, one declared limit on unsettled nodes, apply.
- **A**: its Tables 1 to 3 for every number and route named here. **B**: its counts as they stand at `47dc9212`, and
  its correction of the one-tap events. It does not split the returns by subject or by device; the check of
  2026-12-05 does, for the same photo on the corals. **C**: its rows 1, 2, 5, 7 to 11 and 16 and its section 4, with
  its own labels.

### 15.2 The numbers of this part, by class

| Class | Numbers |
| --- | --- |
| **Structural** | The tilt y: solved at each turn, never set. The draw in proportion: no exponent. The division by prop(a). The teaching aim that pays for the design turns. 1 for λ and ι before data. 0 for: the wear of repetition, a fast part of the player's state, the worth of an answer to the pooled parts, any effect of the order of questions. Ties: the nearer to the aim |
| **Estimated** | None of the policy's own at stage 0: it reads S2's means, variances and process noise. Later, pooled and shrunk, each with its spread: the learning per kind of exposure (stage 1); how a miss, a repeat or a run changes the chance of stopping, and what is left to learn (stage 2), which produce the price of a miss and then the aim |
| **Declared** (Pierre) | The aim while it is not produced (S1's question B). The share of reference questions, and their design (question C). The weights between depths and between bands, shared with the headline score (S1; S6's question H). A band around the aim for single questions, only if he wants one (question B). The modes offered. The rules of presentation kept (a card after a right answer; a silent exam). The session's window, until S4's term is estimated |
| **A budget of the device**, not of the model | The number of offers per turn and the questions planned ahead, inside `tools/answercost.js`'s ceilings |
| **Legacy that goes** [A, Table 1, for where each is] | The unit draw: `drawW`, `REACH`, the × 0.1 of the last four, `nextTarget`'s retries. The photo draw: `PICKD.SIGMA`, `VARIETY`, `FLOOR` and the variety lift, `CAL.U`, `CAL.B`, `CAL.N`, `CSET`, the never-seen bonus, the memory factor and its cap, the last two colonies' × 0.15. The format: `FORMAT`, the choice shuffle, `TYPED` and `TYPED_TRIAL`. The contrasts: `CONTRAST`, `FIND.P`, the duel's × 3 and × 2. The loop: `INTRO.HOLD`, `SLACK`. The shadow: `SHADOW_BAND`, `SHADOW_WIDE`, the unit lift. From S6's list, by the same draw: `OPEN`, `INTRO.GAP`, `GROUP.MAX`, `SHARE`, `RARE`, `VAR_AT`, `COMEBACK.FLOOR`, the comeback's halves |
| **Moved to a declared number** | `CAL.RATE` (rule L3's 30%) to the reference share. `AIM`, `TARGET_P`: S1's |

This study sets no number and fits none.

### 15.3 What each open issue of this part becomes

| Issue | What it becomes |
| --- | --- |
| REE-374 (how the engine chooses each question) | Its outcome, written: one draw over complete questions, each with its own chance, the mean held. The study's pieces map as: A (the unit draw reads reach), the offers and the value; B (the loop), section 7; C (the contrasts read reach), offers in the same draw; D (one predicted chance), kept; E (the format chosen the same way), the versions among the offers |
| REE-377 (selection in shadow) | Its two selectors are two members of the family (section 6.7). Its reading stands for its own question. A third selector and six fields are what the reference rule would ask of it (section 11). Its gate counts from policy version 2 |
| REE-245 (the draw before Open Water) | Moot as a mechanism: there is one draw at every level, and poorer photos come by the chance and the value (section 9). Its one-draw trial is the first instance of dividing the sampling out |
| REE-83 (does the quiz press one pair too long), REE-136 (more duels when several units are shaky) | Outputs of the value. A pair is pressed while it is uncertain and no longer. The reading that is left: contrasts per mix-up, and the length of a chain, per player |
| REE-191 (pace for fast learners) | For a player who holds everything in reach the value is near nothing and y is negative: the draw moves to the hardest offers of any worth, the finer steps and the typed answers among them, with no schedule. The bored expert is the fourth row of section 6.5's table |
| REE-362 (compound formats) | Their share becomes an output, their decided caps limits (question I). Their observation week is unchanged |
| REE-381 (the typed trial), REE-78 (typed tuning) | A typed answer is a version of an offer, held at the aim like the others |
| REE-112 (the placement test) | The draw's own first questions when the root is wide and high [S6, section 5.7] |
| REE-96 (the aim by level, from the one-tap answers) | y per player is a second measure beside it: what the declared aim costs in value, by level |
| REE-253 (questions that do not count) | Not needed: a reference question counts like any other |
| REE-248 (the reserve) | The design sampler's stock [S6] |
| REE-378 (the replay and the reach) | A policy that reads only replayed state and a seed makes the draw replayable, which that note found missing (section 11) |
| REE-265 (the engine's state kept incrementally) | The per-node views the draw reads are state views of that kind |
| REE-101 (the lag table) | S4's. One lead for it from this part: the pair (section 10) |
| REE-55, REE-393 (offsets) | They enter the prediction. When the served statistics change, the offers' chances change: the record keeps the statistics' version for that |

### 15.4 How the real log could judge each choice

Players are the unit in every line (rules L11, L12). Where no gate is named, rule L11's default applies: about 1,500
answers of the kind named, from at least 5 players with at least 100 each. Nothing was read on the log for this
study. Where the log stands [B; the check of 2026-12-05]: 17 devices, 12 with 100 answers or more; a selection record
one day old, under two policy versions.

| # | Choice | The reading | Today |
| --- | --- | --- | --- |
| J1 | The offer predictor is calibrated where the rules differ | REE-377's M0: right − predicted by band of the predicted chance, per player | **Readable as soon as the record has rows**, as a description; its gate is the record's |
| J2 | The value in proportion, tilted, against A and B | A third selector in shadow on the same offers. Per player: the mean chance of each rule's choices against the aim; their spread; the share outside T ± 0.10; the share on specimens never shown; the share on a photo the player has missed; the nodes one rule never chooses (REE-377's G2) | Needs a build (a policy version) and S2's variances; with counts in their place it can run on today's state |
| J3 | The unit emerges | Per player: how often the reference rule's node differs from the unit served; the share of served questions whose unit had nothing near the aim | With J2 |
| J4 | The photo is no longer pushed after a miss | The same photo's return after a miss against after a right answer, per device, corals, under policy version 1 and under 2, the fish as the control | **Readable now** for version 1 (25.1% against 12.5%); version 2 began on 2026-12-05. The decision record of #1816 declares this reading |
| J5 | The contrasts end by themselves | Per player: contrasts asked per mix-up; the longest chain; success by place in the chain (S4's reading 3) | Readable now for today's rule, as the baseline. Gate: 6 players with three or more on one pair [S4] |
| J6 | The model's own correction is fast enough (section 7) | Per player: after a run of answers under their predictions, how many answers until right − predicted is back near 0; and whether right − predicted is correlated from one answer to the next beyond that | Readable on today's Elo as the baseline. For S2's update: a replay, at build time |
| J7 | The order of questions matters beyond the state (section 8) | Per player: the chance that an answer is the last of a visit, and the next answers' surprise, by what the last few questions were (a run of misses, a run of easy wins, harder then easier) | Far: 54 sessions [B]. Under the reference rule the draw's own coin makes the comparison a fair one |
| J8 | The price of a miss, and so the aim (section 6.4) | Per player: of two offers the same turn could have served, the harder and the easier, what followed each: a stop, a return | The furthest. It is S1's last line too |
| J9 | The selection reads its own noise (section 11) | Per player: right − predicted on served questions by the number of answers behind the photo's rating | **Readable now** from the scoring record and the served statistics, as a description |
| J10 | The reference share is worth its cost | Per player: right − predicted on reference questions against the other first-met answers; the share of the stock shown to nobody | Rule L3's exploring questions are the nearest today; the log does not mark them. A mark is one key |

**The measurement that would choose between two rules once served.** The players are few, so the design should compare
each player with themselves: a rule per block of answers, the order of the blocks drawn at random for each player, the
policy version in every row. It is the design used where one unit must take both treatments in turn; its known
weakness is what one block leaves behind in the next, and its literature is about how to bound that [source: Bojinov,
Simchi-Levi and Zhao 2023, search]. Here the carry-over is large by nature (what a player learned under one rule stays
learned), so the outcomes it can read are the short ones: the realised rate against the aim, the tails, the stops,
the surprise on reference questions. It cannot say which rule teaches more over a month. It changes what a player
meets from one block to the next, so it is Pierre's to allow (question H).

### 15.5 What stays a hypothesis

- That information, weighted by the objective, is a fair first value while what teaches cannot be estimated; and that
  it does not starve the nodes a player surely does not know.
- That a draw in proportion to the value is the right sharpness. Nothing read gives the exponent.
- That the price of a miss is linear enough for a mean to be the right requirement, and that nothing is lost by
  letting single questions sit far from the aim when their value is high.
- That dividing the sampling out works with as few as thirty offers.
- That S2's update corrects a misjudged player fast enough to stand for the loop on the last answers.
- That the next action on a rich state does as well as a plan; and that the order of questions matters little beyond
  the state.
- That a pair's uncertainty brings a contrast when it is useful and stops it when it is not.
- That reference questions on held nodes cover what the value lets fade, at a cost a player does not feel.
- That the stage-0 value does not open cards in a burst.
- That the tilt y means what section 6.4 reads into it.
- Every reading of an outside source here. None was read in full, and none is about naming reef organisms from photos.

### 15.6 Where it breaks the plan's notation

- It adds the offers O, the sampling probability prop(a), the draw(a | O), the tilt y, the teaching aim T′, the set
  know(a) and Δv_n.
- The plan's U_p(q | session) is written by stage (section 6.3); at stage 0 it holds S1's I alone, with S1's L left
  flat and S · W standing behind the tilt.
- The policy draws an action from one of two samplers; "the limits of the route" become the limits of a mode.
- The route is a label on the served offer, not a context of the question.
- S4 writes λ for the repeat's discount, S2 for the carry-over from a parent and S1 for the exchange rate of fun. Here
  λ(a) is S4's, and the two others are named in words.

## 16. Questions for the synthesis

None is asked now. Each has its options and a recommendation.

- **A. The form of the rule.**
  - (a) One draw over complete offers, in proportion to their value, tilted so that the mean predicted chance is the
    aim (section 6).
  - (b) A kernel around the aim on each question (selector A's form).
  - (c) A bracket on the mean inside a declared band (selector B's form).
  - (d) Today's order: a route, a unit, a format, a photo.
  - **Recommended: (a) as the reference, reached through the shadow.** (b) or (c) is the interim, by REE-377's
    reading. A third selector in shadow comes before anything of (a) is served.
- **B. A single question far from the aim.**
  - (a) No band: the mean is held, the value decides how far a question may sit, and the spread is watched (the
    shares under 0.65 and over 0.93).
  - (b) A band you declare around the aim for every question (selector B has 0.10).
  - (c) A limit on the hard side only, as "within reach" is today.
  - **Recommended: (a), with (c) as the fallback** if the watched shares rise. Where the content has nothing near the
    aim, (a) mixes harder questions with easy ones (section 6.5, third row): you may prefer (c) for a beginner.
- **C. The reference questions.**
  - (a) A share you declare, drawn by design on nodes the player holds, on specimens never shown: rule L3's 30% with
    its purpose stated (section 9).
  - (b) None: the value and the offline refit alone.
  - (c) The certificates only.
  - **Recommended: (a).** It is S1's question E (b), taken where the rule already has it. The number is yours.
- **D. The routes.**
  - (a) The Again, the duel, Find the X, typed, calibration and the comeback become offers in the one draw; a mode is
    a limit; the certificate is a second sampler (section 10).
  - (b) They stay as mechanisms, each within reach.
  - **Recommended: (a).** It ends the chain of Agains with no rule about chains. It needs S5's part of a pair to count
    in the objective.
- **E. The next question or a series (F8).** The next action, with a card and its first question as the one series;
  no planner. **Recommended: yes.**
- **F. The first value, before what teaches can be estimated.**
  - (a) The expected information of the answer about what the player knows, weighted by the objective (section 6.3).
  - (b) A count per node, as today's selectors.
  - (c) An even value: the draw is random inside the limits and held at the aim.
  - **Recommended: (a).** It needs S2's state. (b) is where the engine stands until then.
- **G. The loop.**
  - (a) The tilt for the predictions, and S2's update for a player the model misjudges; the hold's numbers go
    (section 7).
  - (b) The hold's sum read against the aim, moving the aim both ways (the REE-374 study's piece B).
  - (c) The published form: the rate over the last ten answers.
  - **Recommended: (a), and (b) as the interim** if the draw changes before S2's update is built.
- **H. Comparing two rules once served.** Each player takes both, by blocks of answers in an order drawn at random
  (section 15.4). **Recommended: yes in principle**; it changes what a player meets from block to block, so it is
  yours, with the blocks' length.
- **I. The compound formats' shares.** Your starting values of 2026-12-01 (5% each, at most 30% together) as limits on
  a share the draw produces, or kept as shares. **Recommended: as limits**, until the first reading of their
  observation week.

## 17. Where this study is unsure, and what was not done

- **It stands on S2's state, which does not exist yet.** The stage-0 value reads a variance per part. Today's engine
  has a count per unit. Until S2's update is built and replayed, the reference rule can only run in shadow with
  counts in place of variances, which is selector A or B with one more choice.
- **Information is not learning.** Section 6.3 says where the two part. If the nodes a player surely does not know
  turn out to be starved, the first remedy is the stage-1 term with equal rates (what is left to learn at each node,
  the same for every kind of exposure), which would add a second part to the value and the question of how the two
  are weighed.
- **The tilt is new as a way to hold a success target.** It was not found in any practice system today. Its
  behaviour was checked on four made-up sets of offers and nowhere else.
- **Nothing was simulated.** Whether the rule leaves a node unasked, opens cards in a burst or serves a wide spread
  is a mechanics question that `tools/learnsim.js` could take (rule L11), with failure-sized thresholds declared
  first. It was not run: the mandate is documents, and the simulator has no model of S2's state.
- **The log was not read.** Lines J1, J4, J5 and J9 could be read now as descriptions. They are the integrator's to
  order as Data issues.
- **The outside sources are thin.** Fourteen searches gave abstracts and summaries. The planning and bandit papers
  were read at the abstract only; the two classics on importance sampling and the projection under a constraint are
  cited from memory.
- **The code was read in the draw and the shadow only.** `core/` was not opened, and the bodies of the functions that
  choose the wrong answers, open a unit and build an exam were not read.
- **Survey B's figures moved once** while this was written (its one-tap events). The figures used here are those of
  its sections 6 to 8, which did not change.

## 18. References

How far each was read today is in brackets.

- Bojinov, I., Simchi-Levi, D., & Zhao, J. (2023). Design and analysis of switchback experiments. *Management
  Science* 69(7). https://arxiv.org/abs/2009.00148 [search: a summary of the abstract; the journal reference from
  memory]
- Doroudi, S., Aleven, V., & Brunskill, E. (2019). Where's the reward? A review of reinforcement learning for
  instructional sequencing. *International Journal of Artificial Intelligence in Education* 29(4), 568-620.
  https://doi.org/10.1007/s40593-019-00187-x [search: a summary of the abstract]
- Hunziker, A., Chen, Y., Mac Aodha, O., et al. (2019). Teaching multiple concepts to a forgetful learner. *NeurIPS
  2019*. https://arxiv.org/abs/1805.08322 [page: the abstract]
- Khajah, M. M., Lindsey, R. V., & Mozer, M. C. (2014). Maximizing students' retention via spaced review: practical
  guidance from computational models of memory. *Topics in Cognitive Science* 6(1), 157-169. [search: a summary of the
  abstract]
- Kleinberg, R., & Immorlica, N. (2018). Recharging bandits. *FOCS 2018*, 309-319. [search: a summary of the
  authors' abstract and of a talk abstract]
- Li, L., Chu, W., Langford, J., & Wang, X. (2011). Unbiased offline evaluation of contextual-bandit-based news
  article recommendation algorithms. *WSDM 2011*. https://arxiv.org/abs/1003.5956 [search; read for the replay of a
  logged random draw, and not used for a claim above]
- Lindsey, R. V., Mozer, M. C., Huggins, W. J., & Pashler, H. (2013). Optimizing instructional policies. *NIPS 2013*,
  2778-2786. [search: a summary of the abstract and of the reviews]
- Mu, T., Wang, S., Andersen, E., & Brunskill, E. (2018). Combining adaptivity with progression ordering for
  intelligent tutoring systems. *Learning at Scale 2018*. [search; a progress bandit extended for forgetting,
  evaluated by simulation there; not used for a claim above]
- Rafferty, A. N., Brunskill, E., Griffiths, T. L., & Shafto, P. (2016). Faster teaching via POMDP planning.
  *Cognitive Science* 40(6). https://doi.org/10.1111/cogs.12290 [search: the abstract of the 2011 conference version]
- Russo, D., Van Roy, B., Kazerouni, A., Osband, I., & Wen, Z. (2018). A tutorial on Thompson sampling. *Foundations
  and Trends in Machine Learning* 11(1). https://arxiv.org/abs/1707.02038 [search. Drawing by the chance of being
  best was weighed as the way to bring the engine's uncertainty into the draw. It was not kept: the chance of the
  served offer is then not in closed form, and an uncertain node of the fringe would be opened on an optimistic
  sample. The information term does the same work in closed form]
- Smith, J. E., & Winkler, R. L. (2006). The optimizer's curse: skepticism and postdecision surprise in decision
  analysis. *Management Science* 52(3), 311-322. https://doi.org/10.1287/mnsc.1050.0451 [search: a summary of the
  abstract]
- Sympson, J. B., & Hetter, R. D. (1985), and the exposure controls that followed it (Stocking and Lewis 1995;
  Revuelta and Ponsoda 1998; the review of Georgiadou, Triantafillou and Economides 2007). [search: summaries; they
  give each item a parameter set by simulation, which this study does not take]
- Tabibian, B., Upadhyay, U., De, A., Zarezade, A., Schölkopf, B., & Gomez-Rodriguez, M. (2019). Enhancing human
  learning via spaced repetition optimization. *PNAS* 116(10), 3988-3993.
  https://pmc.ncbi.nlm.nih.gov/articles/PMC6410796 [page: the full text through a summarising tool. Its evidence is a
  natural experiment on two weeks of one platform's data, not an intervention, by its own account]
- van der Linden, W. J., & Reese, L. M. (1998). A model for optimal constrained adaptive testing. *Applied
  Psychological Measurement* 22, 259-270; and the shadow-test approach that followed. [search: a full test assembled
  under every constraint before each item. It is the adaptive tests' answer to "several requirements at once", and
  heavier than one requirement on a mean needs]
- From memory, to verify by whoever relies on them: Csiszár, I. (1975), on the projection of a distribution under
  linear constraints, *Annals of Probability* 3; Hesterberg, T. (1995), on defensive mixtures in importance sampling,
  *Technometrics* 37; Rubin, D. B. (1988), on sampling-importance-resampling, in *Bayesian Statistics 3*.
- In the repository, with their own status there: the plan; the Claude side's S1 (PR #1806), S2 (PR #1809), S3 (PR
  #1810), S4 (docs/reviews/2026-12-04-engine-meta-s4-memory-returns.md), S5 (PR #1808) and S6 (PR #1815); surveys A (PR
  #1804), B (PR #1803) and C (docs/reviews/2026-12-04-engine-meta-c-systems.md, whose rows give the geography system,
  the arithmetic system, the notification bandit, the perceptual-learning systems, the machine teachers and adaptive
  testing); docs/reviews/2026-12-02-question-selection-study-fable.md (Papoušek and Pelánek 2015; Eggen and Verschoor
  2006; Birnbaum 1968; Lord 1980; Clement et al. 2015); docs/reviews/2026-12-02-selection-record-design.md;
  docs/decisions/2026-12-05-missed-photo-weight-cap.md; docs/LEARNING.md.
