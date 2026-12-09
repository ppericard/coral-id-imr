# The engine's reference model: the synthesis of the meta-study (REE-395, 2026-12-05, Fable)

**Status: a synthesis (docs only, Part of REE-395).** It changes no code, no sheet tab and no rule, fits no value and
decides nothing. It is the Claude side's pass of step 7 of
[the meta-study's plan](2026-12-04-engine-reference-meta-study-plan.md): the reference model, with the six points of
REE-395's mandate. Written on 2026-12-05 from about 19:20 Manila against `origin/main` at `cee8a8c4`. Another team
writes the same synthesis; this pass read nothing of it, and did not read REE-395's comments.

**Nothing is settled here.** Pierre decided the method only. On 2026-12-05 06:25 Manila: «tu me forces à prendre des
décisions alors qu'on est dans une phase d'étude». So this document states each fork with its options, a
recommendation and what changes under each branch (section 9), and ends with the questions that go to him after it
(section 12). His points on the content are weighed as inputs (section 3). Where the text below says "the reference
model", read "the model this pass recommends, under the branches it recommends".

**Labels (rule W11).** [Pierre, time]: his dated words, quoted from REE-395's description, a decision record or the
integrator's launch message for this pass. [rule X]: a standing rule. [code], [doc]: read in the repository at
`cee8a8c4`. [A], [B], [C]: the surveys. [S1] to [S7]: the Claude side's sub-studies, at the heads section 2 names.
[source, via Sn]: an outside source as that sub-study read it; this pass re-read no outside source. [logic]: follows
from definitions written here. [synthesis]: a composition made here because two studies' forms do not fit as written;
always a hypothesis. [hypothesis]: reasoning to be tested. No player is named (rule D2).

## 1. The summary (two minutes)

1. **What the engine is for.** V: the chance that a player names a specimen never seen, with no choices offered, at any
   node of the subject's tree, in the conditions in which it can still be identified, and after a break. V is a table
   (a cell per depth and per band of conditions), not one number. The engine's objective is the V a player leaves
   with. The level, the bar and the exam are proxies of it [S1].
2. **Fun and engagement are in the objective through what the player would still have learned**, not as a second
   currency. A question is worth what it teaches, plus what it tells the engine, less the chance that it ends the play
   times the learning that was left. While the log cannot estimate the last two, a short list of requirements that
   Pierre declares holds their place (a tenable success rate, no item again and again, coverage, honest exams), and
   fun is measured and watched, never pushed up. That closes both bad corners: the instructive game nobody plays and
   the pleasant game that teaches nothing [S1].
3. **One tree per subject, of any depth, extended below its taxa** by the kind (a life stage, a sex, a phase), the
   specimen and the photo. Every node carries a pooled part (how hard) and a part per player (what they know), each
   with its uncertainty. No formula reads a rank or a depth. A level nobody asks and nobody has measured is inert, so
   the model falls back by itself on the levels today's engine has [S2, S3].
4. **A question is a set of stimuli, a set of names, a key and a response procedure.** What it asks is the forks where
   the key parts from each alternative. One fork is today's scorer. Several forks multiply. The alternatives act
   through what is left to guess among, which the model computes instead of counting "plausible choices" [S2, S5].
5. **One answer, one surprise per fork**, shared among everything that fork read, on the player's side and the pooled
   side alike, by how uncertain each part is. This one rule replaces the step sizes of the unit's Elo, the level's
   Elo, the lazy move and a new unit's start, and the set shares of a smaller fault [S2, S5].
6. **The report of 2026-12-04 18:35 has a place in the model.** A species unlike its genus is a node below the unit
   asked. A miss on it goes mostly to that node, the genus hardly moves, and what is worth bringing back is another
   specimen of that species, the same photo last. Knowledge of a taxon counts in V; memory of a specimen or a photo
   does not, so a repeat is worth only what memory does not explain [S3, S4].
7. **One draw over complete questions.** The unit, the specimen, the photos, the alternatives and the format are all
   in the offer; none is chosen first. The draw follows the value in proportion and is tilted so that the mean
   predicted chance is the declared aim. The routes of today (the Again, the duel, typed, the comeback) become offers
   in that draw; a mode is a limit; the certificate is a second sampler, by design [S7].
8. **The path keeps two mechanisms of its own**: the names a player has been shown (with the card that shows them), and
   the certificate. What is asked follows the prediction; what is awarded follows the proof. "Learned" is a declared
   claim, one form at every node [S6].
9. **Every number is in one of three classes** (section 8): it follows from the model, it is estimated from pooled
   answers with shrinkage, or it is Pierre's choice. Three studies found a fourth case the plan had no word for: a
   start that has no neutral value (a spread, a distance, a curve's shape) and is borrowed until our answers can
   estimate it. Question 8 puts it to Pierre.
10. **The studies do not fit together everywhere.** Section 7 names eleven contradictions. Seven are resolved, two of
    them by a composition made here, and one of those two leaves a point open; four stay open with their reasons. The
    six Codex findings that were forwarded to this synthesis are all right, and each changes the model's text
    (section 7.3).
11. **Little of the general model can be estimated today** [B: 10,365 answers, 17 devices, 12 with 100 answers or
    more]. Every new part has a structural value at which the model is today's scorer. The build path (section 11)
    starts with four readings that serve nothing to players, then the state, then the draw in shadow.
12. **Eight questions for Pierre** (section 12). The seven studies asked forty-nine: twenty-two are merged into
    these eight, fourteen wait for the PR that would need them, and the others are the integrator's call, the log's
    to settle, or closed (section 12.1).

## 2. What was read, and how

- **The plan** in full, on `main`. **REE-395's description** through Linear on 2026-12-05 (its "What each pass
  delivers" and the summary of comments it embeds); its comments were not listed.
- **The studies**: on `main`, [S1](2026-12-04-engine-meta-s1-objective-measures.md),
  [S4](2026-12-04-engine-meta-s4-memory-returns.md) and the surveys [A](2026-12-04-engine-meta-a-inventory.md),
  [B](2026-12-04-engine-meta-b-log.md) and [C](2026-12-04-engine-meta-c-systems.md). S2 at `4d6c0b5e` (PR #1809), S3
  at `4695bb93` (#1810), S5 at `88a24049` (#1808), S6 at `791bc95d` (#1815) and S7 at `f5be7671` (#1818), each read on
  its branch and named here by PR, since those files are not on `main` yet.
  For every study: its summary, its formulation, its closing lists (assumptions, numbers by class, issues, log
  readings, hypotheses), its questions and its "other branches" table. **Not read in full**: the literature sections
  of S1, S4 and S5, S6's sections 4 to 7 except 5.2 and 6.5, S7's sections 7 to 12, and the surveys beyond their
  summaries and B's section 9. A claim below that rests on an unread section is cited from the study's own summary.
- **The Codex review threads** on #1808, #1809, #1810, #1815 and #1818, every comment (ten threads; none on #1818,
  where the review found nothing).
- **Since the studies**: [the decision record of the cap](../decisions/2026-12-05-missed-photo-weight-cap.md)
  (#1816), and two inputs given by the integrator's launch message for this pass: a read-only check on the served
  offsets, and Pierre's words of 19:12 on the reserve. Neither was re-read at its source.
- **Not done**: no answer log was read, no value fitted, no simulation run, no outside source opened. The code was not
  re-read beyond `SEL_V` in `model.js`; every [code] claim is a study's or survey A's.
- **One pass per study.** The plan's rule for what enters (a conclusion both passes of a sub-study reached enters as
  it is) could not be applied: this pass is blind to the other team's studies and was given no comparison. Every
  conclusion below rests on the Claude side's pass alone.

## 3. Pierre's points, weighed

| His point | This synthesis | Where it differs, and why |
| --- | --- | --- |
| Learning is naming specimens never seen [2026-12-04 19:37] | Taken as the definition of V | Nothing. One precision from S1: "after a break", since what is right in the minute that follows is performance, not learning |
| Fun and engagement belong in the objective; variety of formats and units; easier and harder questions alternating [19:37] | The engine must model it, and does: through the horizon, and through declared requirements meanwhile | Not as a term of its own. No source S1 read gives an exchange rate, what players report as pleasant leans to the easy once it is the target, and none of the sixteen systems of survey C puts fun in its selection rule [S1; C]. Variety is not a rule either: it comes from offers sampled at random, a value used up where it was just collected, and the formats as choices [S7]. Alternation appears where the content has nothing near the aim, and only there [S7, section 6.5] |
| The photo is the variable; view and zoom are its descriptors [19:37] | Agreed: the engine draws specimens and photos, never a view | The descriptors predict a photo's parameters, and they are coordinates of the measure: V and an exam cover the bands of conditions. The engine does not target a descriptor by a ramp [S3]. His own open point of 20:54 («est-ce que c'est une variable au sens où moi je l'entends? Je ne sais pas») is question 4 |
| Any number of taxonomic levels, never named ranks [19:37] | Agreed, and stricter: no constant per depth either, since depth 2 is not the same rank in two subjects | The one named rank left in the formula he decided on 2026-11-09 (Q316's rank offset) goes [S2]. Some groupings are not taxonomic: they are levels when they nest and descriptors when they cross [S2] |
| "The engine chooses the genus first" is legacy [19:37] | Agreed for the selection: the unit emerges from one draw | The unit stays the grain of what players see and earn. Coverage is then a stated requirement, carried by the reference questions [S6, S7] |
| Poor observation conditions are part of what learning is validated on [20:54] | In V, as bands; in "learned", as what it was checked on | Rule L15 reads as the order in which the bands fill, not as the list of bands. That reading adds something to what "learned" says, so it is his (question 4) |
| No outside measure of learning, ever [20:54] | Transfer is measured inside the game | Three cautions from S1: the success rate on first-met specimens says nothing (the engine holds it at the aim); a weighted estimate reaches only what the draw can show; nothing inside the game shows the field or the players who left |
| «il faut pouvoir tout casser» [21:04] | Used: section 10 lists the rules and decisions the model restates | Nothing changes in the app before he decides |
| The reserve [2026-12-05 19:12]: «la réserve elle était calculée pour chaque joueur … La réserve ne doit jamais impacter le jeu. Si on n'a pas assez de photos, au moment de l'examen, on prendra des photos qui ont été peu vues.» | Agrees with S6: the reserve is the certificate's stock, per player, an order of use and not a wall; practice comes first | It removes one option S6 offered (the reserve first on thin nodes). What is left is whether a mark earned on photos already seen says so (question 5) |

## 4. The objective, for decisions (mandate 1)

**In one formula** [S1, section 8]:

    choose the policy that maximises   J = mean over players of [ V_p at the end of their play − V_p at its start ]
    inside the declared requirements,  each question being worth   U = L + I − S · W

L is what the question teaches (a change in the player), I what it tells the engine (a change in the estimate), S the
chance that it ends the play and W the learning that was left.

**In one paragraph.** The engine chooses, among every question that exists for the player now, the one most likely to
raise what they will name on specimens never seen, unaided, at whatever depth the subject has, on good photos and on
poor ones that can still be identified, for good rather than for the minute. Time played earns nothing by itself
(rules L1 and L8 already say so). A few requirements that Pierre declares stand in for what the log cannot yet
estimate.

- **V as a table.** V_p(a, band): node a at any depth, a band of one conditions descriptor. It is averaged over the
  specimens of a declared population per edition (the finest taxa by the edition's commonness where it has one,
  equally otherwise), with the player's memory of specimens and photos set to nothing [S1, S3]. Any single figure is a
  summary whose weights are declared.
- **How learning and engagement trade off.** In one currency: a question that makes the player stop costs the
  learning that was left. No rate is set. Until the stopping model can be estimated (far: 54 sessions [B]), the
  declared aim is the stand-in, and the draw's tilt is its price (section 5.9).
- **How «juste pénible» is avoided.** By construction, twice. A sure loss has no value (nothing is learned or found
  out), and the tenable-rate requirement holds the mean. And how play stops is watched as an outcome: 37% of 54
  sessions end on a miss against a miss rate of about 19% [B], a lead, not an estimate.
- **The aim** (`TARGET_P` in rule L3; `AIM`'s two points, hand-set [A]) is declared until its gates, then produced: a
  target rate is the peak of a value nobody has written [S1]. So the plan's fork F7 is an order, not a choice: the
  value ranks, the target is a declared requirement on the mean [S1, S7].
- **The level is a proxy**, and so are the bar and the exam. The engine has no model of what a question teaches; it
  reads what an answer reveals as if it were that [S1]. Section 5.9 says what stands in for L meanwhile.
- **The requirements, whatever the form**: a tenable success rate, progress along the path, honest exams (rule L9),
  no decay with time (L1), no manual difficulty selector (L3), one path for every game (L4), one engine (S1).

## 5. The universe of questions and its dimensions (mandate 2)

The engine has **two kinds of action**: to ask a question and to show a card [S6]. The plan's universe held questions
only.

| Kind | Dimension | Note |
| --- | --- | --- |
| **Choice** | The specimen and its photo or photos | One stimulus is the photos of one specimen (rule P4). A question may hold several stimuli (section 7.3, finding 6) |
| | The key, at any node above the specimen | The "taxonomic unit". No rank is read |
| | The alternatives | Names or photos beside the key. They decide which forks the question asks and what is left to guess among |
| | The response procedure and the name form | Choose a name, type it, choose a photo, judge a relation, match several, walk down the tree |
| | A card | Shows the names of the smallest group a question needs |
| **Descriptor** | Of a photo: view, framing, the seven judged tags (pose, whole, light, colour loss, sharpness, size in the frame, count), the ease index, crop | Predictors of the photo's parameters, and coordinates of the measure (bands). Not a thing the draw targets [S3] |
| | Of a specimen: its finer taxon, its kind, the region | A kind is a node; the region a descriptor |
| | Of a node: commonness, key group, growth form, declared look-alikes | Commonness is read by the objective, not by the prediction. Look-alikes describe a pair [S2, S5] |
| | Of a procedure: the number of names, of stimuli, of steps | Declared per format |
| **The player's state** | A mean and a variance at every node of the tree they have met, down to the finest taxon and kind; memory of each specimen shown; the own part of each pair; false alarms per name; the names shown; the session's recent questions | One state, read two ways: prediction and proof [S2] |
| **Pooled** | Difficulty at every node, specimen and photo; each descriptor's effect, hung from the tree; the closeness of each fork and pair; a procedure's residual; the ceiling of a photo; the spreads of all these | Estimated with shrinkage toward the parent |
| **Not a dimension** | The route | A label on the served offer: a reason the value already holds, a limit a player or trainer set, or the design sampler [S7] |

## 6. The formulation (mandate 3)

One language for the seven studies. Each line is a hypothesis; section 6.9 gives the source of each choice and
section 7 the places where the studies' own forms had to be composed.

### 6.1 The tree and the lineage of a specimen

A subject is a rooted tree; π(n) is the parent of n and path(n) the nodes from the root to n. The nodes are data: each
names its parent and nothing reads where it sits [S2]. A specimen o hangs from τ(o), the finest taxon its
identification supports, through its kinds K(o) (possibly none); a photo x hangs from its specimen [S3].

    lin(o)   = path(τ(o)) · K(o)          the lineage of the specimen: its taxa and kinds
    path⁺(x) = lin(o) · o · x              down to the photo

A node is **live** when answers bear on it or when the pooled answers have measured the spread of its level; otherwise
it is **inert**, and the engine computes with it removed [S2]. A grouping is a level when it nests and a descriptor
when it crosses [S2]. S2 checked the form by hand on three trees: the corals (one level of taxa), the fish (three
levels and two name systems) and the sea slugs (two levels asked, two above them never asked). Nothing in it names a
subject.

### 6.2 What a question asks: forks

For a stimulus S (photos of one specimen o), a key a on lin(o) and alternatives A⁻: the **steps** c₁ to c_m are the
distinct live nodes where a parts from an alternative, from the root down [S2]. A name typed has every live node of
the path to a as a step. A question whose alternatives all sit in other families is a family question, whatever names
it shows.

### 6.3 The chance of each step

    η_i = Θ_p(o) − D(o, S; c_i) − κ(c_i) + μ_p(o) + φ_f
    s_i = R_i · ι_i · σ(η_i)

    Θ_p(o)      = Σ_{n ∈ lin(o)} δ_p(n)                       what p knows of this specimen's lineage      [S2, S3, S4]
    D(o, S; c)  = Σ_{n ∈ lin(o)} β_n + β_o + min_{x ∈ S} β_x(c)   how hard this specimen and these photos are  [S2, S3]
    β_x(c)      = ω(c)ᵀ z̃(x) + ε_x,   ω(c) = ω₀ + Σ_{m ∈ path(c)} Δω_m,   z̃(x) = z(x) − z̄(τ(o))             [S3]
    κ(c)        the closeness of c to its siblings, pooled, hung on the node                              [S2, S5]
    μ_p(o)      = s(history of p with o) + h · D_lag(answers since o was shown)     memory, not knowledge  [S4]
    φ_f         the residual of the response procedure; 0 for "choose a name"                             [S5]
    R_i         the recall of the step's node after a break (rule L1's first exception)                    [S4]
    ι_i         = ι_S(c_i) / ι_S(c_{i−1}),   ι_S(c) = max_{x ∈ S} ι_x(c),   ι_x(c) ≤ ι_x(π(c))               [S3]

- **δ_p(n)** is how much better or worse p is on what sits under n than under its parent. The root's is the global
  level. Every other one is centred on 0 across players (Q136) [S2].
- **β_n** is how much harder the photos under n are than those under its parent. The pooled sum always runs down to
  the photo [Q316, decided 2026-11-09, kept].
- **Both are drawn around the parent**, with one spread per parent (τ for the players, σ for the difficulties). The
  spread among the children of u starts at the spread among u and its siblings and moves only by what the pooled
  answers show [S2]. There is no constant per depth.
- **The player's sum runs over the whole lineage of the specimen**, below the node asked included [S3, S4]. This is
  where a species unlike its genus lives. Section 7.1, K2, says what follows from it.
- **The ceiling ι** is the chance that the photos shown hold what naming the node needs: 1 structurally. It tells a
  poor but identifiable photo (more difficulty) from one nobody can identify (a ceiling), which one difficulty per
  photo cannot [S3]. It is written per step as a ratio so that the product over the steps is the ceiling at the
  deepest one [synthesis; S3 wrote it for one judgement].

### 6.4 The response

W_i is the chance that step i is the first one the player does not resolve; W_{m+1} that all are resolved [S2].

    W_i = (1 − s_i) · ∏_{j<i} s_j          W_{m+1} = ∏_{j ≤ m} s_j
    P(right) = (1 − t) · [ W_{m+1} + Σ_{i ≤ m} W_i · G_i ]
    G_i = E[ 1 / (1 + N_i) ]        N_i: the alternatives parting at step i or below that p could not rule out
    r_b = σ( δ_p(root) + ς(a ∧ b) + ς(a, b) + ς_p(a, b) − β_x )     the chance that p rules out b on this photo  [S5]

- **One pooled part per fork, read on both sides** [synthesis]. ς(a ∧ b) is how far apart the branches of the fork
  are, for everyone; κ(c) of section 6.3 is the same part seen from the step: the closer the siblings, the harder the
  step is to resolve and the harder its alternatives are to rule out. ς(a, b) is the pair's own part, its start set by
  the pair's descriptors (a declared look-alike, a shared group), and ς_p(a, b) the player's own.
- **The guess is computed** from the alternatives shown: a player who did not resolve a step answers at random among
  what they could not rule out (the Nedelsky model [source, via S5: read in part]). It is a property of the response
  procedure: for a typed answer G_i = 0 structurally (section 7.3, finding 3).
- **t** is the chance of being taken in, sure that the photo is something else: 0 structurally. It lets the chance
  fall under the guess rate, which a misleading specimen needs [S5]; it is the directional face of an atypical
  species [S3].
- **Special cases.** One step with r_b in {0, 1}: P = 1/k + (1 − 1/k) · R · σ(η), today's scorer [code, via A and
  S2]. Every r_b = 0: S2's form. One step: S5's form. One sum at the node asked (the other branch of F1) is the
  one-step case and the approximation when the lowest step is by far the weakest.
- **Several stimuli** (the compound formats). With z a pattern of which judgements the player resolved and M_f(r | z)
  the share of response r among the responses of the procedure that fit z [S5]:

      P(response r) = Σ_z P(z) · M_f(r | z)

  The product G + (1 − G) · ∏ s_j that Pierre chose as the starting form (REE-362, decision 11) is the case where a
  partly resolved question is worth a blind guess: exact for Same or different?, a lower bound where a partly
  resolved board still helps.

### 6.5 What an answer moves

- **One surprise per step.** g_i is the slope in η_i of the log-likelihood of the response observed; h_i is the Fisher
  information of η_i, never negative. Every part of η_i, on both sides, keeps a mean and a variance and moves by its
  variance times g_i, damped by 1 + V_i · h_i, V_i the sum of the variances of the parts [S2; the rule decided for the
  pooled side as Q316].
- **No step is marked right or wrong by rule**: a guess can land in the right branch, so a pick inside the right
  family may lower the family a little [S2, after its review]. For a name typed there is almost no guess, and "known
  down to the name typed" holds.
- **The name's side is a fact, not a likelihood** (rule L2, kept at any depth): every node of the name given that the
  photo is not under takes a false alarm in its proof, none in its ability [S2, S5].
- **A node leans on its parent by itself.** The estimate of a node blends what its own branch has shown with what its
  parent is estimated to be from everything else; the weight of the branch is J(U + τ²) / (1 + J(U + τ²)), J the
  information of the branch, τ² the spread and U the uncertainty of that parent estimate (section 7.3, finding 4).
- **Knowledge moves with answers only** (rule L1, kept). Before an answer the variance of a part grows by a process
  noise q on the answer clock, estimated from the filter's own surprises [S2].
- **Two readings of one state.** The prediction of a node uses its branch, its parent and the root. The proof uses its
  own branch only, against a sceptical start: rule L9's "own answers" [S2]. An offline refit at each milestone serves
  the starting means and spreads, against the drift of online ratings under adaptive selection [S2].

### 6.6 Several photos, and the same specimen coming back

- **Several photos of one specimen**: the shared parts count once, and the photos' own part is that of the most
  legible photo for the node asked. No constant for a view alone (`PICKD.SINGLE` goes) [S3]. This is the one new part
  that changes a prediction from the first answer, for the corals' multi-view questions; its fallback is the mean
  plus a constant that the sheet fits.
- **The same specimen coming back**: μ_p(o) holds a lasting part that depends on the outcomes (today's bucket, at the
  specimen) and a short-lived part that does not. The log cannot tell the specimen from the photo (3 returns of
  another photo of a missed specimen [B]), so one term at the specimen is what it can carry [S4].
- **Transfer has a definition the model computes**: the prediction with μ_p set to nothing and the pooled parts of an
  unseen specimen and photo drawn from their spreads [S3].

### 6.7 The selection criterion

**The value of an offer, by stage** [S7]. Before S2's state exists: a count per unit, as both shadow selectors use.
Stage 0, on S2's state:

    U_a = λ(a) · ι(a) · Σ_{n ∈ know(a)} w_n · Δv_n(a)

Δv_n is the expected fall of the variance of p's part at n; know(a) the knowledge the answer bears on (the nodes of
its steps, the specimen's finer taxa and kinds, the player's own part of each pair to rule out), memory left out; w_n
the declared weight of the node and of the band of the photo shown; λ(a) = min(1, P with the specimen taken as new / P
with the player's memory) the discount of a repeat [S4]. Stage 1 adds what each kind of exposure teaches; stage 2
replaces the aim by the stopping model [S1, S7].

**The draw** [S7]:

    draw(a | O) ∝ U_a · e^(y · P_a) / prop(a)          y such that the mean of P over the draw is the aim

O is a bounded set of complete offers sampled over the whole universe, prop(a) the probability with which the offer
was sampled, y a tilt solved at each turn and never set. A second sampler, by design, serves the certificate's
questions and the reference questions, with stated probabilities; its turns count in the mean.

**What follows with no rule of its own** [S4, S7; logic on the formulas]: a new specimen is worth more than a repeat;
another specimen of a species the player misreads is worth much while the genus is not; a contrast is worth much
while the pair is uncertain, so an Again cannot chain; a sure win and a sure loss are both worth nearly nothing.

**What it is not.** Information is not learning. A node the engine is sure the player does not know has little
information left, and may be where most is to be learned [S7]. Until stage 1, the return after a miss and the opening
of a node rest on the information term and on declared directions, which is less than "a consequence of the
objective" [S6, section 12].

### 6.8 The path and the certificate

- **The scope.** I_p is the set of (node, name form) pairs the player has been shown, by a card or by their own
  declaration. A question of the photo quiz, and of every game that draws from the units unlocked, exists for p when
  every name it shows or accepts is in I_p, each of its stimuli is the photos of one specimen not held from p, and its
  procedure exists for p [S6; the specimen limit per stimulus after finding 6]. A live game and the placement test
  ask outside I_p, as rule L4's named exception.
- **A card is priced like a question**: it is worth the questions it makes possible. Three limits stay: names shown
  first, prerequisites written in the data, the scope an edition or the player set [S6].
- **The prediction asks, the proof awards.** No teaching gate reads the bar [S6].
- **A certificate** is a declared decision on the proof (a level reached, a level lost, a confidence, the bands, a
  typed share, a delay), drawn by design over the node's finer taxa, kinds and bands among photos that can be
  identified, one form at every node [S6]. Its stock is the reserve, per player, used last by practice; where the
  stock is thin the exam takes photos little seen [Pierre, 2026-12-05 19:12].
- **What the player sees** needs no pleasure variable: signs of progress that are true and that do not lag what the
  player has shown [S6].

### 6.9 Where each choice comes from

This pass opened no source. "Read" is how far the sub-study says it read it.

| Choice | Source, as the sub-study read it | Status |
| --- | --- | --- |
| Parts that add along a path, drawn around the parent | Nested random-item, bi-factor and testlet models [doc: lit-componential-difficulty.md §3, via S2] | Adapted; decided in direction for the pooled side (Q316) |
| Steps that multiply | Tutz's sequential model; De Boeck and Partchev 2012; nested logit (McFadden 1978) [search, via S2] | Hypothesis. No surveyed system models a taxonomy for people [C] |
| One surprise shared by variance | TrueSkill; Szczecinski and Tihon 2023 [doc, via S2] | Decided for the pooled side; a hypothesis on the player's |
| The blend with the parent | Two-sweep estimation on trees (Chou, Willsky and Benveniste 1994) [search, via S2] | Taken, with finding 4's correction |
| Process noise from the filter's own surprises | Mehra 1970; Glicko-2 [search, doc, via S2] | Hypothesis on one player's answers |
| Descriptors as item covariates | Mislevy 1988; the LLTM with an error term [doc, via S3] | Taken |
| A ceiling | The four-parameter logistic's upper asymptote (Barton and Lord 1981) [abstracts, via S3] | Hypothesis, the weakest of S3 with the set rule |
| Recognise, rule out, guess among what is left | The Nedelsky model (Bechger et al. 2003) [read in part, via S5] | Hypothesis; readable now on the corals (C1, C2, C8) |
| Knowledge above the specimen, memory below | Mettler and Kellman 2014 (the missed category returns on a random exemplar); Nosofsky et al. on sub-types [via S4, C] | Hypothesis; the two rock studies disagree on sub-type returns [S4] |
| The repeat's discount | The progress's own `pgMemW`; retrieval effort (Pyc and Rawson 2009) [memory, via S4] | Hypothesis |
| The value as expected information | Item information in test theory [doc, via S7] | Taken; the objective's weights on it are new |
| A draw in proportion | Randomised selection among the best items; Tabibian et al. 2019 [page, via S7] | Hypothesis: nothing read gives the exponent |
| The tilt that holds the mean | The projection of a distribution under a mean constraint [memory, via S7] | New as a way to hold a success target; checked on four made-up sets of offers only |
| Reference questions by design | Every tenth question at random in the geography system [C, row 1] | Taken |
| Learning through the horizon | The Masaryk experiments on target rates; Lomas et al. 2013 [C; abstracts, via S1] | Hypothesis; may never be estimable here [S1, section 15] |
| The outer fringe; mastery as a decision | Knowledge space theory; classification tests [secondary accounts, via S6] | Adapted |

## 7. Where the studies disagree, and the review findings

### 7.1 Contradictions between studies

| # | The contradiction | Verdict |
| --- | --- | --- |
| K1 | **Where the closeness of the alternatives acts.** The plan, S3 and S4 keep κ_p in η. S2 keeps a κ per step in η and lets a player who misses a step pick evenly among what is left. S5 takes κ out of η: the alternatives act only through the guess | **Resolved by a composition [synthesis].** S2 itself leaves the response inside a step to S5. So the pairs act through the rule-outs and the computed guess (S5), inside S2's steps. One part stays in η: the pooled closeness of a fork, κ(c). Reason: V is defined with no choices offered, and a typed name shows none; without a fork term in η a typed species would cost no more than a typed family except by the count of steps. Readable now on the corals for the guess (S5's C1, C2, C8); the η side needs typed answers at two depths |
| K2 | **Where the player's sum stops.** The plan's guess under F2 and S5: at the node asked. S2: at the step node, with the part below left to S3 and S4. S3 and S4: it runs on to the specimen's finest taxon and kinds | **Resolved for the extension; one point open.** Without it the 18:35 report has no place on the player's side. A consequence no study drew [logic]: under steps, path(c_i) plus the lineage below c_i is the whole lineage, so the player's sum is the same at every step of a question on one specimen, as the pooled sum already is by Q316. The steps then differ by their fork's closeness and their guess. **Open**: whether "telling n from its siblings" and "reading n's specimens as members of a coarser node" are one term per player and node (written above) or two. The log holds no answer on one photo at two depths [B] |
| K3 | **A wrong pick.** S5's stopped walk reads it as right above the fork, a miss at the fork, silent below. S2, after its review, marks no step right or wrong by rule | **Resolved.** The abilities move by the likelihood (S2). The stopped walk is its limit when guesses are negligible, and it stays the rule for the name's side, which is a fact about the name |
| K4 | **The Matrix link weight.** S5 calls 0.74 a consequence of its model. The review shows it is not | **Resolved: finding 1.** It stays REE-362's decided starting value |
| K5 | **The exam as a measure of transfer.** S1: the exam is honest, small and at the hard end; the reserve is outside every estimate. S6: drawn as a sample, the certificate could be S1's reference question. S7: reference questions sit in practice, on nodes the player holds | **Resolved: two instruments.** Reference questions in practice measure V over what the draw can show. A certificate claims "learned" by design. A certificate's answers read as a sample only when drawn at random inside each cell with logged chances; on photos little seen [Pierre, 19:12] they claim less, and the claim says so |
| K6 | **Do the descriptors steer the draw?** S3: coordinates of the measure, not a thing the engine chooses on. S7: the value weighs the band of the photo shown | **Resolved.** The draw reads the band through declared weights of the objective. It never targets a descriptor's value by a ramp. A per-player skill on poor conditions stays behind S3's gate |
| K7 | **Gaps between repeats.** S4: the hand-set gaps become one estimated curve, its shape borrowed meanwhile. S7: the session's window stays as a declared floor. S1: the wear of repetition is 0 before data | **Resolved as an order.** The declared floor of 2026-11-19 now; the curve when the log can carry it. The borrowed shape is question 8 |
| K8 | **One tree or a state per name form.** S2: one recognition tree for the prediction, the path's two trees untouched. S5: one node and a small state per name form, which would change what players see of their progress on species. S6 keys the scope by (node, name form) | **Open.** The three agree on the prediction. What players see is Pierre's, and the log cannot say (70 answers with common names shown [B]). Not asked now |
| K9 | **Does V hold the pairs?** S1 defines V with no choices offered. S7 needs a pair's own part to count in the objective for a contrast to be worth anything at stage 0 | **Open.** With no choices shown every sibling is in play at each fork, so the player's own parts of those pairs should count in V; how they add up over the siblings is not written by any study |
| K10 | **A burst of openings.** S6 prices a card like a question. S7 notes that a node never asked is where information is largest | **Open, a shared risk.** S6's count K2 can be made now on the corals; its fallback is one declared limit on unsettled nodes |
| K11 | **"A consequence of the objective."** S4 and S6 derive the return after a miss and the openings from the value. S1 says what a question teaches is flat on today's log; S7's first value is information only | **Open by nature.** The directions S1 takes from the literature agree with what the information term prefers; that is a reason to accept it first, not a proof |

Notation: S1, S2 and S4 each use λ for another thing. Here λ is S4's discount of a repeat; S2's carry-over from a
parent and S1's exchange rate of fun are named in words.

### 7.2 Smaller differences, reconciled

- **The recall R and the ceiling ι with several steps.** S2 multiplies R into each step; S3 writes ι once per
  judgement. Written here per step so that one step gives today's form [synthesis].
- **S3's count of levels.** "Four levels below the taxa" counts a finer taxon under the unit asked; S2 makes it a node
  of the tree like any other. Same model, two ways to count.
- **What survey B says of the conditions.** B found them "not described"; S3 found seven judged tags on every fish and
  sea slug photo in play, which no log reading has used. Both are right: the tags are in the game files and outside
  the admin's analysis.
- **The interim on the missed photo.** The plan recommended waiting for S4's note; S4 recommended the cap; Pierre said
  yes on 2026-12-05 06:27 and #1816 built it. S4's question 1 is closed.

### 7.3 The review findings forwarded to this synthesis

Six Codex findings were answered as forwarded here without a fix in the studies [Pierre, 2026-12-05 19:06, option B,
as the PR threads quote it]. Each was checked on the study's own formulas. All six are right.

| # | Finding (PR) | Weighed | Taken in as |
| --- | --- | --- | --- |
| 1 | The Matrix link weight 0.74 is not a consequence of S5's update (#1808) | Right. For a blind player a fully right board multiplies the odds of having recognised one photo by (1/24) / (1/120) = 5, the same as a right answer among five names: the ratio of the two updates tends to 1, not to ln 120 / ln 625 [arithmetic, redone here] | 0.74 stays the decided starting value of REE-362, a convention about the size of two response spaces. In the model a link has no weight: the board's likelihood moves each recognition |
| 2 | Naming questions already measure a name's false alarms (#1808) | Right: every question that offers b beside another unit's photo is a chance of b's false alarm, which S5's own section 7.3 says | S5's "variety as coverage" is narrowed. What naming alone does not read is the pair without the name, and recall. Mixing formats rests on those two and on Pierre's point about fun, and the unnamed formats' worth as evidence is itself open (S5's C9) |
| 3 | A typed answer has no finite-choice guess (#1809) | Right. By S2's own definition the last step of a typed species keeps only the species of the genus, so K = 2 would give a floor of 0.55 where S2 claims about 0.1 | The guess belongs to the response procedure (section 6.4): 0 for typing, structurally. A player who knows the genus and guesses between two species names they know is an estimated part, 0 before data |
| 4 | The parent's uncertainty is missing from the blend (#1809) | Right: with a parent estimate of variance U the branch's weight is J(U + τ²) / (1 + J(U + τ²)) | Section 6.5 states it so. S2's reading of `ELO.n` as 1 / (h · τ²) holds only for a parent that is well known; its illustration is that limit |
| 5 | The set's ceiling treats photos as independent (#1810) | Right: 1 − ∏(1 − ι_x) lets a duplicate raise the ceiling, against S3's own section 8 | ι_S = max ι_x (section 6.3), the mirror of the most legible photo. What a different view adds beyond it is an estimated part, 0 before data |
| 6 | The one-specimen limit is per stimulus, not per question (#1815, P1) | Right: Same or different?, Odd one out, the Matrix and Find the X show several specimens, and rule P4 is about photos shown together as one stimulus | Section 6.8 states the limit per stimulus. S3 already gives each specimen its own difficulty in a compound question |

The four findings fixed in the studies (the probabilistic ancestors and the Fisher information in S2; the exam that is
held out but not a sample, and the live route, in S6) are used here in their fixed form.

## 8. Every number, by class

Survey A counts 114 rows of numbers today: 16 structural, 5 estimated families, 7 written in a rule that quotes
Pierre, 84 set by hand [A]. In the model:

| Class | Numbers |
| --- | --- |
| **Follows from the model** | The parent of each node (data). Mean 0 of every deviation below the root. 0 for every effect not yet estimated: a descriptor's effect, a node's deviation of it, a procedure's residual, the taken-in chance, the dependence between judgements on one stimulus, what an exposure teaches, how a question changes stopping, the wear of repetition, an answer's worth to the pooled parts. 1 for the ceiling, the repeat's discount, the carry-over from a parent and the ratio of spreads between levels. The blind pick 1 / (1 + N); 0 for typing. The split of a surprise by variance. The tilt y, solved at each turn. No exponent on the value. The division by prop(a). The floor of each response set. The price of stopping (the learning left). The group's size (the names a question shows). The reserve's size and an exam's length, from the certificate's claim |
| **Estimated from pooled answers, with shrinkage, each with its spread** | Every β and δ; the spreads τ and σ of each live level; the process noise q; the root's start by first-launch answer; each descriptor's effect and its deviations at nodes; the specimen's and the photo's spreads; the ceiling; the closeness of each fork and pair, and the coefficients of a pair's descriptors; a player's own part of a pair; the residual of each response procedure; the recall of a name form; the memory offsets and the short-lived curve; the learning per kind of exposure; the change in the chance of stopping; an edition's commonness where it comes from counts |
| **Pierre's choice (declared)** | The aim while it is not produced. The weights between depths and between bands, one set for the headline score and the value. What "learned" claims: two levels, a confidence, the bands, a typed share, a delay. The share of reference questions and their design. Which groupings the content declares as levels. An edition's scope, weights and starter list. Which formats exist and how many names each shows. The session's window until its curve is estimated. That a reported photo is held from its reporter. The rules of presentation (a card after a right answer, a silent exam). The modes offered |
| **Borrowed until estimated** (question 8) | The first spread of a subject's first live level, from the level above or another subject [S2]. A pair's distance before any answer, from other subjects [S5]. The shape of the short-lived memory curve, from the published fit nearest to ours; the comeback's `FSRS` constants [S4] |
| **A budget of the device** | The number of offers per turn; the questions planned ahead [S7] |

**Legacy that goes**, with the study that says where: the steps and starts of the Elo (`ELO`, `START`, `levelMove`),
the sheet's dampings, Q316's rank offset, `PART` [S2]; `PICKD.SINGLE`, `CALIB.ease` as a set value, `PDIFF.W`, the
typical-look threshold, `RARE`, `VAR_AT` [S3]; the memory prior and its weight, the never-seen bonus, the Again's gap
and the duel's factors [S4]; `plausibleK` and its floor, the `CONF` family, `confTerm`, the cells `k2`, `k3`, `k4`,
the Matrix weight and the forced half as set numbers [S5]; `OPEN`, `SHARE`, `TREE_SCORE`, the exam's numbers as
hand-set values [S6]; `drawW`, `REACH`, `PICKD.SIGMA`, `FORMAT`, `TYPED`, `CONTRAST`, the hold and the shadow's band
[S7]. Until the reference document is decided and built, every one of them stays the value it is.

## 9. The forks

Each row: the options, this pass's recommendation, and what changes under the other branches. "Q" is the question of
section 12 that carries it; "log" means the real log settles it and Pierre need not; "PR" means it is asked with the
PR that would need it.

| # | Fork | Options | Recommended | Under the other branches | Goes to |
| --- | --- | --- | --- | --- | --- |
| A | **The form of the objective** (plan 3.1; S1 A) | (a) learning through the horizon, inside declared requirements, fun watched; (b) learning + an exchange rate × fun; (c) limits only | (a) | (b): a card and an offer gain a worth of their own, the engine opens sooner, the proof must be walled off harder, the aim is never produced by learning alone. (c): the draw still samples offers and holds the mean, and every preference between two questions at the same chance becomes a declared number [S6 §9, S7 §14] | Q1 |
| B | **The tree in the outcome** (F1, F2; S2 1; S5 3; S6 F, G) | (a) paths add, steps multiply; (b) one sum at the node asked | (a), built sums first: the two are one model on every one-step question, which is almost every answer logged | (b): a wrong pick across branches needs a rule of its own (REE-26), a coarser name typed needs set shares (`PART`), a finer question needs a term per node for how fine it is; a finer right answer proves its own node only; a level's group stays per level; the value cannot see a species under the genus asked unless S3's terms are kept | Q2 |
| C | **Knowledge below the node asked** (F2, F3; S3 fork 1; S4) | (a) the player's sum runs over the specimen's whole lineage; (b) it stops at the node asked | (a) | (b): an atypical species is known to the pooled side only; a miss on it lowers the whole genus for that player, as today | Q2 |
| D | **A species or kind inside the unit, shown to the player** (S3 q1, q4; S4 6) | (a) in the model and named in the feedback; (b) in the model only; (c) curation only | (a), after a read-only description of the *Heliofungia* case | (b): the engine routes the miss rightly and the player can still only learn the photo. (c): no new content, and the loop stays until someone curates | Q3 |
| E | **The response rule** (F5; S5 1) | (a) know or guess among k plausible choices, k from thresholds; (b) recognise, or guess among what could not be ruled out; (c) a pure choice rule | (b) | (a) with the floor of 2 corrected is the fallback if the reading shows no gain. (c) changes the scale of every rating | log (C1, C2, C8), then PR |
| F | **Below the taxa** (F6, F9; S3 forks 2 to 5) | A ceiling or a hand-kept list; the most legible photo or a mean plus a fitted constant; conditions shift the evidence or scale it; descriptor effects hung from nodes or one per subject | The first of each pair | Each has a structural value at which the model is today's, except the set rule. The leaner alternative of each is in S3 | log |
| G | **Descriptors as dimensions** (F10; S1 D; S3 q3; S6 D) | (a) predictors, and coordinates of the measure; (b) predictors only; (c) the engine targets conditions as a player progresses | (a); (c) only if the log shows players differ on conditions beyond their level | (b): the exam draws as the game does and "learned" says nothing of conditions. (c): a ramp per band, declared | Q4 |
| H | **After a miss** (F4; S4 2, 5; S7 D) | (a) a consequence of the value: another specimen of the same finest taxon, then the unit, the pair as a contrast, the same photo last; (b) the same photo drilled; (c) no targeted return | (a) | (b) is what the corals did by accident until #1816; its evidence is from fact learning. Under limits only, the Again stays a mechanism | Q7; its player-facing parts by PR |
| I | **A target or a value; the draw** (F7; S7 A, B, F, G; S1 B) | (a) one draw over complete offers, in proportion to the value, tilted to the declared mean; (b) a kernel on each question (selector A); (c) a bracket inside a band (selector B); (d) today's order | (a), reached through a third selector in shadow; (b) or (c) is the interim by REE-377's reading | (b), (c): one hand-set width or band each, and a count for the value. (d): 34 of 44 draw numbers stay set by hand [A, via S7] | Q7 |
| J | **The next question or a series** (F8; S7 E) | The next action, a card and its first question the one series; or a planner | The next action | The sources S7 read do not support a planner here | Integrator's call, recorded |
| K | **What opens, and what gates** (S6 A, B) | (a) a card priced like a question inside three limits, and no teaching gate on the bar; (b) the same with one declared limit on unsettled nodes; (c) today's rules, each number declared | (a), with the count K2 as its check and (b) as the fallback | (c): the four gates on the bar stay, and a player who already knows waits for each, unit by unit (REE-191) | Q6 |
| L | **What "learned" claims** (S6 C, D, E, F, I; S1 F) | (a) rule L9's numbers and the hardest photos; (b) a declared claim, photos spread over kinds and bands among identifiable ones, one form at every node | (b), starting from today's values read into its form | (a): the hardest photo of a view is the draw that finds the photos nobody can identify first [S6] | Q5 |
| M | **A measure of transfer the selection does not bias** (S1 E; S7 C) | (a) the draw logs the probability of what it serves; (b) a declared share of reference questions; (c) both; (d) neither | (c): (a) now, (b) as rule L3's 30% with its purpose stated | (d): only the model's own readings, which the selection shapes | (a): integrator's call. (b): Q7 |
| N | **Names** (S2 2; S5 4) | One recognition tree under two name systems, or two trees | One for the prediction; what players see untouched | K8 | PR; the log cannot say |
| O | **Numbers with no neutral start** (S2, S4, S5) | (a) a borrowed start, named with its source and its gate; (b) declared one by one; (c) the part waits for our data | (a) | (b): several small numbers for Pierre. (c): no spread on the first day, so no model | Q8 |

## 10. Today's code in the model, and the open issues (mandates 4 and 5)

### 10.1 How today's code maps onto it

| Today [code, via A and the studies] | In the model | Verdict |
| --- | --- | --- |
| One scorer, P = g + (1 − g) · R · σ(θ_unit − [d_photo + m + c + μ_unit] + o) | One step, two live nodes on each side, r_b in {0, 1}, ι = 1, no kind and no finer taxon | The special case; its form is kept, its step sizes are not |
| The unit first (`drawW`), then a photo near a target (`photoSet`) | One draw over complete offers | **Legacy**: the unit emerges [Pierre, REE-374] |
| Terms keyed on a rank: `LEVELS`, `rankKey`, `from`, Q316's rank offset, the species' box | Data (each node names its parent); the answer set; the prior around the parent; gone; one certificate form | **Legacy** as code keyed on ranks; the rank stays a label for display and the log |
| The missed-photo weight: the fitted offset of "shown, never right" reused as a draw weight | Gone: a repeat is worth at most a new specimen (λ ≤ 1) | **Legacy link.** Capped since #1816 at e^min(0, offset), `SEL_V` 2. The coral offset served turned positive between 2026-11-03 and 11-06 [the integrator's read-only check, as given to this pass], so the push lasted about a month [logic] |
| Three player models: the app's Elo, the bar's posterior, the sheet's chain | One state, read as prediction and as proof | Merged [S2] |
| `plausibleK`, `confTerm` | The computed guess | Replaced if the reading supports it |
| The memory bucket per photo | μ_p(o) at the specimen, a lasting and a short-lived part | Kept in substance |
| The Again's queue, the duel's chance, Find the X's chance, the typed schedule, the calibration bonus, the comeback's halves | Offers in the one draw | Routes dissolve |
| The gates on the bar (finer levels, hard photos, variants, typed) | Reach on the prediction | Restated |
| The exam: 5 questions, all right, the hardest photo of each view | A declared claim, drawn by design | Restated |
| The reserve as a cut | The certificate's stock, an order of use | Kept, with REE-248's second note |

### 10.2 What each open issue becomes

| Issue | What it changes in the model, and what becomes moot |
| --- | --- |
| REE-374 (how the engine chooses) | Its outcome, written: one draw over complete questions, the mean held. The target is the declared stand-in of the value's peak |
| REE-377 (selection in shadow) | Its two selectors are two members of the family. Its reading stands for its own question. It gains a third selector, the draw's probability, and whether the offer's specimen was new, shown or missed. Its gate counts from `SEL_V` 2 |
| REE-26 (a wrong pick across ranks) | The step likelihood for the abilities, the name's side for the bars. **Moot**: the choice between its options (a), (b), (c), which are three weights |
| REE-55 (the fish's and sea slugs' offsets) | Unchanged as decided. Later most of what those offsets hold moves to the subject's own difficulties [S5] |
| REE-393 (the offsets' fit without hand-set numbers) | Its method is the method for every estimated number. Its cells change: one per response procedure; `k2`, `k3`, `k4` go if the guess is computed |
| REE-101 (the lag table) | The estimation of the short-lived curve. Worth running again only after a draw that makes short repeats; the lag that gains weight is at the species and the pair |
| REE-245 (the draw by ease before Open Water) | **Moot as a mechanism**: one draw at every level, poorer photos by the chance and the value. What is left is a declared weight per band |
| REE-248 (the per-player reserve) | The certificate's stock, per player, sized by the certificate's design, used last by practice, never weighing on the game [Pierre, 2026-12-05 19:12]. One addition: the cell (finer taxon or kind, band) once an exam covers them |
| REE-362 (compound formats) | Its build plan goes on unchanged. Its prior is a response rule over judgements; its numbers stay starting values (finding 1). Its observation week can compare a third prior from the rows logged |
| REE-252 (every photo of an observation) | "Which views identify at which rank" is the descriptor effects and the ceiling, hung from nodes. The sea slugs' one photo per observation: every usable rendering, or their specimen and photo parts can never be told apart |
| REE-257 (what a duplicate is) | Backed as proposed; a duplicate does not raise the ceiling (finding 5) |
| REE-191 (pace for fast learners) | Its finer ranks sooner are a consequence of asking on the prediction. **Moot**: a threshold on the level or the answers |
| REE-136 (more duels when several units are shaky) | **Moot as a rate**: how often a contrast is asked follows from its value |
| REE-83 (does the quiz press one pair too long) | First answered by survey B (the pair came back after 1,084 of 1,141 misses). Left: the per-player split and the Again's learning curve |
| REE-105 (photo features in the difficulty) | One effect per tag, the ease index as the starting direction. Five tags have never been read on the log |
| REE-28 (one engine) | Every subject is a tree by construction; `LEVELS` and the flat case become data |
| REE-96, REE-112, REE-158, REE-194, REE-253, REE-255, REE-265, REE-27, REE-78, REE-381, REE-386 | As the studies say: S1 §11, S3 §11.3, S6 §10.3, S7 §15.3. **Moot**: REE-253 (a reference question counts like any other), REE-78 as tuning |

## 11. The build path, and how the real log judges each step

Nothing here is built by this document. Players are the unit in every line (rules L11, L12); where no gate is named,
rule L11's default applies (about 1,500 answers of the kind named, from at least 5 players with at least 100 each).
The lanes are rule W27's; "expected lane" is an inference the builder confirms. Two PRs on one lane go in turn.

| # | PR | Expected lane | Needs | How the real log judges it |
| --- | --- | --- | --- | --- |
| 1 | **Four readings, read-only** (Data issues; nothing served): the *Heliofungia* case described; the computed guess against `plausibleK` and `confTerm`; the loop after a miss split by subject and by device, before and after the cap; the stock per node and per band of each descriptor, and the burst after a card | `tools/studies/` (no sensitive file) | Nothing | They are the judgement. Log-loss and calibration per player, one player left out, for the guess (corals 4,539 naming rows, 10 devices with 100 answers or more [B, via S5]). The same-photo return after a miss per device, corals, `SEL_V` 1 against 2, the fish as the control (25.1% against 12.5% under version 1 [the check of 2026-12-05, via S7]). Counts for the rest |
| 2 | **The selection record gains the draw's probability**, a mark on rule L3's exploring questions, and new / shown / missed per offer | `model.js` | Nothing | Nothing to judge: it makes the weighted reading of first-met answers possible, per player |
| 3 | **An unasked level in the offline fit**: the corals' species under their genus, with the fit's acceptance test; then the unread photo tags | The fit's tools; `stats.gs` when served | 1 | The spread's acceptance test, pooled (44 species with 30 answers or more [B]). For a player's own term at a species: does their record on it predict their next answer on another specimen of it, beyond the genus? Gate: L11's default on such answers |
| 4 | **S2's state**: a mean and a variance per part, one surprise shared by variance, on both sides; first in the replay, then in the app behind a rules version | `core/ability.js`, `core/elo.js`; then `replay.gs` | 3 | A replay, since the draw is unchanged: next-answer log-loss and calibration against today's step sizes, overall, by level band and by format, one player left out, the sign across players. Feasible on the corals |
| 5 | **The computed guess**, if reading 1 supports it | `core/ability.js`, `model.js` | 1, 4 | The same replay with and without; which wrong name was given (1,323 coral misses [B, via S5]) |
| 6 | **A third selector in shadow**: the value in proportion, tilted, on the same offers | `model.js` | 2, 4 | Per player: the mean chance of each rule's choices against the aim, their spread, the share on specimens never shown, the share on a photo the player has missed, the nodes a rule never chooses. Gate: the record's, under one policy version |
| 7 | **The path asks on the prediction**: the four gates leave the bar, one at a time | `model.js` | 4, Q6 | At a player's first answers on a newly reached finer unit: right minus expected under the parent's prediction. Cannot tell today (168 fish genus answers [B]) |
| 8 | **The certificate as a declared claim**, its photos spread over kinds and bands among identifiable ones | `model.js`, `core/score.js` | Q4, Q5 | Per player and unit: answers from the exam's entry to the mark, restarts, marks withdrawn; the photo today's exam would take against the photos reported. Few exam answers (29 [B]) |
| 9 | **The steps**, with the first format that has several (REE-26's fix, Down the tree, a typed species) | `core/ability.js` | 4, Q2 | The step form against one logistic, on answers whose alternatives part from the key at two live levels: log-loss of right or wrong and of which alternative was picked. Cannot tell today |
| 10 | **The draw served**, each player taking both rules by blocks in an order drawn at random | `model.js` | 6, Q7 | Short outcomes only: the realised rate against the aim, the tails, the stops, the surprise on reference questions. It cannot say which rule teaches more over a month [S7] |
| Later | What each kind of exposure teaches; the stopping model; the aim produced | | Far gates | Learning curves on first-met answers by kind of exposure; the chance that an answer is the last of a visit, per player. Before their gates, failure-sized differences only |

The order holds one caution from S7 and S6: the draw of step 6 can run in shadow on counts before step 4, but the
stage-0 value needs step 4's variances. And one from rule L11: the ceiling and the set rule must earn their place
before they are built; each has a leaner alternative in S3.

## 12. Questions for Pierre

They go to him after this synthesis and its comparison (Rule 0; none is asked now). Each merges the questions of
several studies; section 12.1 says where every other question went.

1. **The form of the objective** (fork A; S1 A).
   - (a) Learning through the horizon, inside a short list of requirements you declare; fun measured and watched.
   - (b) Learning plus an exchange rate × fun, the rate yours, with a measure of fun to choose.
   - (c) Limits only: today's shape, written down.
   - **Recommended: (a).** It needs no exchange rate and says by itself why a boring easy game and a punishing
     instructive one are both bad. If the stopping model is never estimable, (a) is in practice (c) with a reason
     behind each limit.
2. **The tree** (forks B and C; S2 1, S3 fork 1).
   - (a) Paths add, steps multiply, and what a player knows runs on below the node asked to the specimen's species and
     kinds.
   - (b) One sum at the node asked, with the same extension below it.
   - (c) Today's two levels as the reference, a species unlike its genus handled by curation.
   - **Recommended: (a), built sums first**, so that the choice between (a) and (b) costs nothing until the first
     format with several steps. With (a), Q316's rank offset goes.
3. **A species or a kind inside the unit asked: does the player see it?** (fork D; S3 q1 and q4, S4 6).
   - (a) In the model and named in the feedback after an answer, with a cue line per marked node and the photo beside
     a typical specimen of its unit.
   - (b) In the model only.
   - (c) No: the unit asked stays the finest grain.
   - **Recommended: (a), after a read-only description of the *Heliofungia* answers** (build path, step 1). It adds
     coral content below the genus, which is IMR-owned (rule C1), and the second *Heliofungia* species may be a true
     member, a wrong label or a disagreement between sources: no agent curates it (rule A1).
4. **Poor observation conditions: your open question of 20:54** (fork G; S1 D, S3 q3, S6 D).
   - (a) The descriptors predict, and they are coordinates of the measure: V and "learned" are read by band, rule L15
     is the order in which the bands fill, and an exam covers the poor band among photos that can be identified.
   - (b) Predictors only: ideal photos stay the limit for now, and the exam draws as the game does.
   - (c) More: the engine brings poorer conditions on purpose as a player progresses.
   - **Recommended: (a)**, with natural poor photos only (generated degradations stay parked by rule L15).
5. **What "learned" claims** (fork L; S6 C, D, E, F, I; S1 F).
   - (a) Rule L9's numbers as they are (85%, 95%, 5 questions, 2 typed, all right), on the hardest photo of each view.
   - (b) A claim you declare (a level reached, a level lost, a confidence, a typed share), starting from the values of
     (a) so that nothing moves on the first day; one form at every node; its photos spread over the node's finer taxa,
     kinds and bands. Where the stock is thin the exam takes photos little seen, as you said on 2026-12-05 19:12, and
     the mark, or the admin's view of it, says what it was checked on.
   - **Recommended: (b).** One sub-choice is yours because it touches rule L1's promise: whether every certificate
     needs evidence from two visits (as the species' box does today), none does, or the species only. Recommended: one
     answer for every node, and two visits.
6. **The path: the prediction asks, the proof awards** (fork K; S6 A, B).
   - (a) Yes: no teaching gate reads the bar, your «maîtrisés» of Q382 is read as what the engine predicts, and a
     card is priced like a question inside three limits (names shown first, prerequisites in the data, the scope).
   - (b) The same, with one limit you declare on how many unsettled nodes a player holds at once.
   - (c) Today's rules, each number declared.
   - **Recommended: (a), with (b) as the fallback** if the count after each card shows a burst.
7. **The selection** (forks H, I and M; S1 B and E, S4 2, S7 A, B, C).
   - (a) The aim declared as it stands, as a starting value. One draw over complete questions, in proportion to their
     value and tilted to hold the mean, with no band on a single question, reached through a third selector in shadow
     before anything is served. A share of reference questions that you declare (rule L3's 30% with its purpose
     stated). After a miss, what returns follows from the value: another specimen of the same species first, the same
     photo last.
   - (b) The same, with a band you declare around the aim for every question.
   - (c) Selector A or B as the rule, by REE-377's reading.
   - **Recommended: (a).** Where the content has nothing near the aim, (a) mixes harder questions with easy ones; you
     may prefer a limit on the hard side for a beginner.
8. **A number with no neutral start** (fork O; S2, S4, S5).
   - (a) It is borrowed, named with its source (the level above, another subject, a published fit), and replaced at a
     stated gate.
   - (b) You declare each one.
   - (c) The part waits until our answers can estimate it.
   - **Recommended: (a).** It is the one place where "no hand-set constant" cannot be met by 0: a spread of 0 says
     the children are their parent, and a distance of 0 says a pair is ruled out half the time.

### 12.1 Where the studies' other questions went

- **Closed since**: S4 1, the cap [Pierre, 2026-12-05 06:27; #1816].
- **Asked with the PR that would need it**, each with its recommendation kept as written: a reported photo held from
  its reporter (S4 3); the Again on a confirmed confusion, two photos side by side, never chained (S4 5, S7 D); Find
  the X's false alarm on the name asked (S5 2, a progress rule); a coarser name typed and the nodes above it (S2 4,
  against Q394's "never a gain"); a level's group per parent (S6 G, under 2 (a)); one set of declared weights between
  depths and bands, per edition (S1 C, S3 q5, S6 H); the name form as a state (S2 2, S5 4; K8); the compound formats'
  shares as limits (S7 I); two rules compared by blocks (S7 H); the presentation as a proxy of a brief look (S3 q2).
- **The integrator's call, recorded**: the draw's logged probability (S1 E (a)); the next action, not a planner (S7
  E); the loop as the tilt and the state's own correction (S7 G); a sure miss inferred from what is logged (S4 4); a
  third prior computed in the observation week (S5 5); the stage-0 value (S7 F), which is a shadow computation.
- **Settled by the log, not by Pierre**: the response rule (S5 1), S3's forks 2 to 5.
- **Follows from question 2**: Q316's rank offset (S2 3); the wrong pick across ranks (S5 3).

## 13. What stays a hypothesis

- **The compositions made here**: the fork's closeness in η with the pairs in the guess (K1); one term per player and
  node read both as "telling apart" and as "member of" (K2); the ceiling and the recall written per step.
- **That steps multiply**, and that a player who misses a step guesses among what they could not rule out. The log
  holds 173 answers below the unit rank and none on one photo at two depths [B].
- **That sharing a surprise by variance routes an unusual species' miss to its own term in practice**, with the few
  answers a species gets [S4].
- **The ceiling's form and the most-legible-photo rule**, the weakest of S3 by its own account.
- **That information, weighted by the objective, is a fair first value**, and that it does not starve the nodes a
  player surely does not know. That a draw in proportion is the right sharpness. That the tilt behaves on real offers
  as on four made-up sets. That dividing the sampling out works with thirty offers [S7].
- **That a card can be priced by the value** while what a question teaches is flat on the log, and that the stage-0
  value does not open cards in a burst [S6, S7].
- **That stopping depends on the last questions enough to be modelled** in a game played by course students [S1].
- **That the tree is worth its cost in prediction.** The nearest published case gained little [C]. Its case rests on
  what it removes (hand-set shares, a rule per rank, three player models) and what it makes possible.
- **Every direction taken from a source on another material or population.** No source any study read is about
  naming reef organisms from photos by trainees.
- **That the model does not hold too many parts for the data.** Each has a value at which it vanishes, so the cost is
  in the estimation's design and in this document's length, not in what players meet. Rule L11 still asks each part
  to earn its place.

## 14. Where this synthesis is unsure

- **It read the studies in part** (section 2). A claim cited from a summary may be qualified in a body section this
  pass did not open.
- **Its two compositions are its own**, written in one sitting and checked by hand on the one-step case only. K1 and
  K2 are where the other pass is most likely to differ, and where a short extra pass would be best spent.
- **It merges twenty-two of the studies' questions into eight.** The merge is a judgement: question 7 in particular
  bundles four choices, and Pierre may want them apart.
- **It re-read no code and no source.** The figures are the surveys' and the studies', with their own limits: a
  device is not always a player, and survey B's residuals run across app versions.
