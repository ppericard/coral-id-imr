# The engine's reference model, sub-study S5: formats, the alternatives shown, and what an answer proves (2026-12-04, Fable)

**Status: a study (docs only, REE-395, sub-study S5 of the plan).** It changes no code, no sheet tab and no rule, and
it decides nothing. It is one of two blind passes on this part; the other team's pass was not opened. Written on
2026-12-04, about 22:30 Manila, against `origin/main` at `443d193c`, on the framework of
`docs/reviews/2026-12-04-engine-reference-meta-study-plan.md` (sections 3 to 5; section 6, entry S5, is the mandate).
Completed on 2026-12-05, about 02:00 Manila, with the three surveys, which were filed after the first draft: its
reasoning was written without them, and their figures were then set against it (sections 5.1, 8 and 13).
The decisions of the compound formats plan (REE-362) stay as they are, as starting values; this study says what each
of them stands for in the model.

**Labels (rule W11).** [Pierre, time]: his dated words, quoted from REE-395, REE-362 or REE-26. [rule X]: a standing
rule. [code]: read at `443d193c`. [doc]: a document of the repository. [published figure]: a number already in a
repository document, not re-measured here. [survey A], [survey B], [survey C]: the surveys of this meta-study, read
on their open PRs (#1804, #1803, #1802); survey B's figures are its own counts on the log of 2026-12-04, and its
"right − expected" is in points, against the logged expectation before the format offset. [source, read]: an
outside source read at the source for this study, with the part read; [source, abstract]: its abstract or a search
summary only; [source, memory]: cited from memory, to verify. [arithmetic]: computed for this study from the
formulas written here (a short script in the agent's scratchpad, not committed; no data). [hypothesis]: this
study's own reasoning, to be tested. No player is named (rule D2), this study read no log itself and fits no value.

## 1. The summary (two minutes)

1. **A format has no difficulty of its own.** A question is a few small judgements and a rule that turns them into one
   response. Three kinds of judgement are enough for every format of the game and of the Lab [hypothesis]: the player
   **recognises** a photo at the node asked; the player **rules out** a wrong alternative; or the player is **taken
   in**, sure that the photo is something else. The format only says which judgements are in play and which responses
   are allowed.
2. **One response rule: the player answers at random among the responses that fit what they resolved.** With one photo
   and k names it gives P = s + (1 − s) · G, today's scorer, where G is the chance of a blind pick among the names the
   player could not rule out. Today's rule is the case where a name is ruled out for sure or not at all
   (`plausibleK`). The plan's product over judgements is the case where a partly resolved question is worth a blind
   guess. This is the Nedelsky model of multiple choice, extended to several photos [source, read].
3. **The alternatives act through the guess, not through the knowledge.** The plan's κ leaves η: how close the wrong
   choices are decides what is left to guess among. Where two names part in the tree decides which knowledge the
   alternative tests. So the depth asked acts only through the alternatives (the plan's F2), and "2 or 3 plausible
   choices" are alternatives, not formats (F5). Survey B's largest split is of that kind: with a look-alike among the
   choices players are right 69.6% of the time, 4.4 points under what the app expected; without one, 90.9%, 12.1
   points over. The corals' offsets fit the reading; the fish's do not show it, and the tables cannot say why.
4. **What an answer moves needs no set weight.** Each judgement moves by the difference between what the answer makes
   of it and what was expected (the chance it was resolved, after the answer less before). That is the "one surprise"
   rule of the plan applied to each judgement, then shared among its parts by their uncertainty. A decoy left alone
   says little, in proportion to the chance it had of being picked.
5. **The numbers of REE-362 become consequences.** The Matrix link weight 0.74 is the size of the response space of a
   blind player (ln 120 / ln 625); in the model a link's weight varies with what the other links leave. The forced
   miss at half is the chance that a player who knew a photo left a swap uncorrected. The 1/depth of Down the tree is
   the photo's part counted once. The smaller faults' half and quarter are an answer right down to the node it names.
6. **A wrong pick across ranks (REE-26) reads as a walk down the tree that stopped.** Right above the node where the
   name given leaves the true lineage, a miss at that node, silent below. The same reading serves Down the tree, a
   typed genus where a species was asked, and a species of another family picked on a species question.
7. **The false alarm of rule L2 keeps its meaning and gains one case.** In Find the X the name asked is put on a
   photo: a wrong tap is that name's false alarm, with three chances of one per question. Pierre's «ok» of 2026-11-27
   covered the tapped unit; the unit asked was left open. It is question 2 of section 15.
8. **The offsets of REE-55 and REE-393 measure five different things** under one name: the guess the alternatives
   really leave, a subject's own miscalibration, recall against recognition, when a question comes (after a mix-up, in
   an exam), and the response procedure itself. Only the last is a format offset. REE-393's method stays; its cells
   change.
9. **Formats differ in what they read and in what they teach.** Naming reads the unit, a duel the pair, Find the X
   the name's false alarms, the unnamed games the pair without the name, a typed answer the recall. A mix of formats
   is coverage of the kinds of knowledge, beside the fun Pierre names.
10. **Five questions for Pierre** (section 15): the response rule; Find the X's false alarm; the wrong pick across
    ranks; the name form as a unit or as a part of the format; whether a third prior is computed in the observation
    week. Ten real-log checks are in section 13, with what survey B's counts say of their gates: three can be read
    now, the others wait for rows the log does not hold yet.

## 2. What was read, and how

- **Linear** (2026-12-04, 21:10 to 21:30 Manila): REE-395's description in full, with its "Comments, summarised"
  (Pierre's words of 20:54 and 21:04); REE-362's description and its eleven comments; the descriptions of REE-26
  (with its "Comments, summarised") and REE-55. REE-395's comments were not listed, to keep the blindness.
- **Docs**: the plan (branch `claude/ree-395-meta-study-plan`, PR #1799, not on `main`); the compound formats plan
  (`docs/reviews/2026-12-01-compound-formats-plan.md`); `tools/agent-brief.md`; rules L1 to L15; docs/LEARNING.md
  ("The player's own model" to "One draw weight", "One contrast queue" to "Find the X", "The domain-score bar",
  "Confusions"); `docs/reference/lit-componential-difficulty.md` §5 and §6; the offsets note of REE-393 (sections 1
  to 4.2); `docs/spec/answer.md` "Offered"; `docs/decisions/2026-11-27-find-the-x-wrong-tap.md`.
- **Code** at `443d193c`: `core/elo.js` (`fmtOf`, `guessOf`, `FMT`), `core/ability.js` (`PART`), `model.js`
  (`plausibleK`, `distractors`, `confTerm`, `confOf`), `quiz.js` (the few-traps rule at the question's build), the
  header and plan functions of `proto/samediff.js`, `oddone.js`, `matrixgame.js`, `lifestages.js`, `downtree.js`.
- **Drive**: one document, opened by its id from REE-362: "Compound game formats — comparison of studies A and B
  (2026-12-01)" (the comparison of REE-362's two studies; it is the source of 0.74). The two studies of REE-362 were
  not opened. No Drive search was made and no document of REE-395 was opened.
- **Outside sources**, public query terms only (rules C2, C7), eleven searches and two documents read at the source;
  section 17 says how far each was read.
- **The surveys.** None existed at 21:15 Manila on 2026-12-04 (neither on `main` nor on an open PR), and sections 3
  to 7 were written without them. On 2026-12-05, about 01:30 Manila, the three were read on their PRs' branches:
  survey A (`2026-12-04-engine-meta-a-inventory.md`, #1804) for its sections 3, 4.3, 4.5, 7.2 and 8; survey B
  (`2026-12-04-engine-meta-b-log.md`, #1803) in full; survey C (`2026-12-04-engine-meta-c-systems.md`, #1802) for
  its sections 1 to 4. None is merged, so their figures may still change under review.
- **Not read**: the real answer log; the other sub-studies of REE-395 (no file named `engine-meta-s…` was opened);
  any comment signed by the other team.

## 3. Pierre's words that touch this part, weighed

| His words | This study's reading | Where it differs, and why |
| --- | --- | --- |
| «le format lui-même, il est plus compliqué parce qu'en fait […] suivant le format, on peut tenir compte de plusieurs difficultés» [Pierre, 2026-12-04 19:27] | Agreed, and it is the centre of this study: a format gathers several judgements, each with its own difficulty | The several difficulties are those of the judgements (a unit, a photo, a pair), never the format's. What is left to the format is one small residual (section 8) |
| «comment est-ce qu'on sépare les différents, ou pas d'ailleurs, les différents types de difficultés» [Pierre, 2026-11-30 11:20, REE-362] | Three kinds are kept apart because an answer can tell them apart: recognising a unit on a photo, telling two units apart, and the name form. No difficulty "of the question" is stored | A fourth, the specimen that takes the player in, belongs to sub-study S3; this study only leaves room for it (section 4.1) |
| «un nom est un nom, pour un niveau taxonomique donné. Une photo peut représenter la même bestiole, mais le taux de réussite peut varier en fonction de la difficulté intrinsèque de la photo» [Pierre, 2026-11-26 14:53, REE-26] | Agreed: the photo carries the difficulty of what is shown | A name carries two things all the same: its form (common or scientific, read or typed) and how readily players give it wrongly (the false alarm of rule L2). Both are small and both are measurable |
| «Ce que tu appelles les questions normales, c'est juste un mode de jeu parmi d'autres» [Pierre, 2026-12-01 19:49, a view] | Agreed, and it holds in the model: the four-name question is one row of the table of section 6, with no privilege | None |
| «la littérature semblait dire qu'il ne fallait pas "punir" les réponses fausses» [Pierre, 2026-11-26, REE-26] | Kept: a wrong name given moves the pair and the name's false-alarm rate, never the ability on the unit given (rule L2) | None; section 7.3 says where it sits in the model |
| The plan's addition: "a photo alone has no chance of success, the alternatives shown beside it carry as much" [doc: plan, section 3] | Agreed and written out in section 5 | The plan puts the closeness of the alternatives (κ) inside η. This study moves it to the guess (section 4.3) |

His words of 21:04 allow every standing rule to be challenged. This study challenges two wordings and no aim: the
clause of rule L2 on a tap (section 7.3), and the units made of a name form (section 6, "the name form").

## 4. The elementary judgement

### 4.1 Three kinds, on one photo

The plan's skeleton says: "on photo x, prefer the true branch a to the alternatives A⁻". This study cuts it one step
finer, because a player can be right in two ways and wrong in two ways [hypothesis]. For player p, photo x whose true
node at the depth asked is a:

- **Recognise.** The player sees what x is. Its chance is the skeleton's own term, without the alternatives:

      s = R · σ(η),   η = Σ_{n ∈ path(a)} δ_p(n) − Σ_{n ∈ path⁺(x)} β_n + m_p(x) + φ_f

- **Rule out.** For another node b in play, the player sees that x is not a b. Its chance is r_b = σ(ρ_p(x; a, b)),
  with ρ a sum of the same kind (section 5.2): how far apart a and b are, for everyone and for this player, less what
  this photo hides.
- **Be taken in.** The player is sure that x is a b. Its chance t_b is 0 unless the specimen or the photo is one that
  misleads, which sub-study S3 defines. It is the case of the reports of 18:35: «les gens sont persuadés d'avoir
  raison» [Pierre, 2026-12-04 18:35].

The three are needed. With recognition alone a question against far alternatives looks as hard as one against
look-alikes. Without the third the chance of a right answer can never fall under the guess rate, while a misleading
specimen is answered right less often than chance, by players who are sure [hypothesis; check C4 of section 13
counts such photos].

### 4.2 One response rule for every format

**The player answers at random among the responses of the format that fit what they resolved.** A response fits when
it contradicts nothing the player recognised or ruled out. A player taken in gives the response they are sure of.

This is the Nedelsky model of a multiple-choice question: the test-taker "first eliminat[es] the answers he recognizes
as wrong and then guesses at random from the remaining answers", each wrong answer ruled out independently with its
own chance [source, read: Bechger, Maris, Verstralen and Verhelst 2003, abstract and section 2, equations 1 to 6].
That model assumes that "the correct alternative is never rejected"; the third judgement lifts that assumption. A
model of matching tests does the same for several items at once: it separates what the test-taker knows from the
responses given, because one response constrains the others [source, abstract: Zeigenfuse, Batchelder and Steyvers
2020]. The models that keep the wrong choices in the likelihood are older [source, abstract: Thissen and Steinberg
1984; source, memory: Bock 1972].

### 4.3 The formula, and what it contains

Write z for one pattern of what the player resolved (each judgement resolved or not, independently, with its chance),
and M_f(r | z) for the format's rule: the share of response r among the responses that fit z.

    P(response r | q) = Σ_z P(z) · M_f(r | z)
    P(q right)        = Σ_z P(z) · M_f(key | z)

- **One photo, k names** (no player taken in): the key is given when x is recognised; if not, the player picks
  blindly among the key and the N wrong names not ruled out.

      P(q right) = s + (1 − s) · G_q,     G_q = E[ 1 / (1 + N) ]

  G_q is the plan's "guess rate the alternatives leave", now computed: 8 patterns for four names.
- **Today's scorer is the case where r_b is 0 or 1.** Then N is fixed, G_q = 1/k with k the plausible choices, and P
  = 1/k + (1 − 1/k) · R · σ(η) [code: `core/ability.js` `scoreStep`; `model.js` `plausibleK`]. Two details of
  today's code fall outside it: k is never under 2, and the player's own mix-ups are added to the difficulty
  (sections 5.1 and 5.2).
- **The plan's product is the case where a partly resolved question is worth a blind guess.** If M_f(key | z) = G_q
  for every pattern but "all recognised", then P = G_q + (1 − G_q) · ∏_j s_j, the starting form Pierre chose for the
  compound formats [doc: compound formats plan, decision 11]. It is exact for Same or different? and a lower bound
  where a partly resolved board still helps (section 6).
- **With a player taken in**, P(q right) is multiplied by (1 − t), t the chance of being taken in by one of the
  alternatives shown, so it can fall under G_q; and the photo is easy again when the misleading name is not offered.

**Where this breaks the plan's notation, and why.**

1. κ_p(a, A⁻) leaves η. The alternatives act through G_q (what is left to guess among), not through a shift of what
   the player knows of a. Reason: a question against far alternatives is easier for a player who does not recognise
   the photo, and no easier for one who does.
2. G_q is an expectation over what this player rules out, so it depends on the player and the photo, not only on the
   number of buttons.
3. The product over J(q) becomes one response rule among several: the sum over patterns is the general form.
4. P may fall under G_q (the third judgement).

**Cost** [hypothesis, not measured]: a sum over at most 2^(k−1) patterns for a naming question and 16 recognition
patterns for a Matrix, a few dozen multiplications per candidate question. `tools/answercost.js` would say.

## 5. The guess the alternatives leave, and how far apart two nodes are

### 5.1 The guess rate today, and what the published figures say of it

- **The rule** [code: `quiz.js`, the question's build; `model.js` `plausibleK`]. With 2 traps or more, every button
  counts: k = 4. With 0 or 1 trap, k is the target plus the choices that are confusable with it (`CONF.TRAP`) or share
  a growth form with it, **and never under 2**. So when no wrong choice is plausible, the scorer still counts a coin
  toss, where its own logic says the answer can be found by elimination.
- **The corals** [published figure: REE-393's note, section 4.2, the extract of 2026-12-04]. Two plausible choices:
  1,438 answers, right 84.4% where the app expected 70.4%, an offset of +1.21 logits. Three: 216 answers, 81.0% against
  64.4%, +1.18. Four: 2,657 answers, 79.4% against 75.7%, +0.26. docs/LEARNING.md "Per-format offsets" adds that,
  fitted freely, "the 2-choice guess rate runs off to 0.87". Both say that the guess left is well above 1/2 on those
  questions, which is what ruling out predicts [hypothesis].
- **The fish do not show it** [published figure, same table]: two plausible choices +0.29 (368 answers), four +0.70
  (2,489 answers). A few-trap question is asked at a low ability on its unit (`FORMAT`), so its offset also carries
  whatever the scorer gets wrong on a unit's first questions. The table cannot separate the two; check C8 can.
- **Survey B, read after this section was written** [survey B, section 6]. Its counts on the log of 2026-12-04 agree
  with the two points above: corals, two plausible +13.7 points (1,529 answers), three +15.9 (220), four +4.0
  (2,790); fish, two plausible +4.7 (371), four +7.3 (2,494).
- **The look-alike split** [survey B, section 6]. The scoring record keeps whether a wrong choice confused with the
  target, by the player or by everyone, was among the choices (`l`: `model.js` `pgLook`). With one: 3,164 answers,
  right 69.6%, 4.4 points **under** the app's expectation. Without one: 5,137 answers, right 90.9%, 12.1 points
  **over**. Survey B notes that this split is larger than any format's. Both signs follow from one cause in this
  frame [hypothesis]: a photo's difficulty is rated over all its questions under one guess rule, so the successes
  won by ruling out far choices are booked as recognition, the photo looks easier than it is, and the app then
  expects too much where nothing can be ruled out. The split is not clean evidence: look-alikes come as the ability
  rises, so the two groups also differ by the player's level on the unit and by the number of plausible choices.
- **The personal mix-up term** [survey B, same table]: 1,608 answers scored with it, 9.1 points over the expectation.
  It agrees with the reading of 2026-11-20 quoted in section 5.2: the term takes off too much.
- **The code already knew, by hand.** The former moving average weighed a right answer by what it proved: in full
  with a look-alike among the choices, `PROG.LOOK` (0.5) without one, and by (1 − 1/k) / (1 − 1/4) for k plausible
  choices [code: `model.js`, the comment above `pgLook`; survey A, row `PROG`]. Section 7.1 gives that weight without
  a set number.
- **Outside.** The system the difficulty controller comes from writes the same simplification and names its limit:
  "P_success = P_guess + (1 − P_guess) · P_est. This is inevitably a simplification since a multiple choice question
  can also be answered by ruling out distractor options. But if the distractors are well chosen, this simplification
  is reasonable" [source, read: Pelánek et al. 2017, section 6.3]. Its experiment gives the size of the effect: with
  random wrong options the success rate was 82% against 78% with options chosen from past mistakes, for a 75% target,
  and "learners can probably often guess the correct answer even when they are not sure" [same source, section 6.4.1].
  Survey C read the same experiment and its companion report: choosing the options adaptively improved learning and
  return, while "item selection does not seem to have a great impact on learning" [survey C, row 1 and section 4].
  In written tests few wrong options do any work: in one 200-item exam no item had four functioning wrong options
  [source, abstract: Haladyna and Downing 1993, through a citing paper; Rodriguez 2005].

**Illustration** [arithmetic; the chances of ruling out are made up for the example, not proposed]. A player with s =
0.5 on a four-name question. One look-alike that cannot be ruled out and two far names ruled out 95 times in 100: G =
0.48, P = 0.74 (today: k = 2, P = 0.75). Three far names: G = 0.93, P = 0.96 (today: still k = 2, P = 0.75). Nothing
ruled out: G = 0.25, P = 0.625 (today's four-choice case).

### 5.2 How far apart two nodes are

ρ_p(x; a, b), the strength with which p sees on x that it is not a b, is a sum of four parts [hypothesis]:

    ρ_p(x; a, b) = δ_p(root)          what the player brings in general (today, the global level)   [S2]
                 + ς(a ∧ b) + ς(a, b)  how far apart a and b are for everyone                       [this study]
                 + ς_p(a, b)           how far apart they are for this player                       [this study]
                 − β_x                 what this photo hides                                        [S3]

- **The tree.** a ∧ b is the fork: the node where the lineages of a and b part. ς(a ∧ b) is a part hung on that node,
  "how far apart its branches are", pooled between sibling nodes like every part of the tree (sub-study S2). It is not
  a constant per depth, which the plan warns is a named rank in disguise.
- **The declared look-alikes** are a descriptor of the pair, as view and zoom are descriptors of a photo. They set the
  prior mean of the pair's own part ς(a, b) through one estimated coefficient, as a photo's descriptors set the prior
  mean of its difficulty [source, memory: Mislevy 1988, as cited in `lit-componential-difficulty.md`]. A shared growth
  form or key group enters the same way.
- **The players' mix-ups** are the data. The pooled counts the sheet already folds (a pair offered together, mixed up:
  docs/LEARNING.md "Confusions") estimate ς(a, b); the player's own counts (`s.off`, `s.conf`) estimate ς_p(a, b). No
  new record is needed. What the log holds today [survey B, section 6]: 264 coral pairs with a mix-up, 36 of them with
  10 misses or more and 44 missed by 3 devices or more; 121 fish pairs, 13 with 10 or more; 17 sea slug pairs, none
  with 5. So a pair's own part is estimable for a few dozen coral pairs and a dozen fish pairs; every other pair
  rests on its fork and its descriptors, and a player's own part on nearly nothing yet.
- **Not the ability on the unit given.** ρ holds no δ_p(b). Rule L2 keeps a wrong name out of the given unit's
  ability, on a measure: "on the real answers a false alarm on B did not make the next B photo harder" [rule L2].
  Whether knowing b well also helps to rule b out is open, and one outside system assumes that it does: a birdsong
  quiz gave a weak species wrong choices the learner already knew well, as the easier alternatives [survey C, row
  12, a page summary; not read here]. Check C3 reads it.
- **Before any data, there is no structural value.** "No effect" is not defined for a distance: 0 would mean a pair
  ruled out half the time. Today the start is hand-set per kind of pair (`CONF.LOOK` 0.3, `CONF.FAM` 0.12,
  `CONF.FORM` 0.08, `CONF.BASE` 0.03, worth `CONF.W` 8 offers [doc: LEARNING.md "What a question shows"]). The
  proposal turns them into coefficients of the pair's descriptors, estimated on the pooled offers with shrinkage. For
  a subject with no answer yet the coefficients come from the subjects that have some (the form REE-393 calls C), or
  from a declared start. This is the place of this part where a hand-set number is hardest to avoid, and the
  reference document should say so.

**What it replaces.** `plausibleK` and its floor of 2; `CONF.TRAP` as a wall between plausible and not; `confTerm`,
which adds the player's excess on the worst pair to the difficulty, only from 3 plausible choices. On the real log of
2026-11-20 that term over-penalised: where it acts, players were right 0.803 while the app expected 0.696 with the
term and 0.805 without [published figure: LEARNING.md "Known mix-ups"]. A player's mix-up that only weighs on the
guess, when the photo is not recognised, is a smaller effect in the same direction [hypothesis; check C1].

### 5.3 The plan's forks F5 and F2, as far as this study can settle them

- **F5, formats or alternatives.** Alternatives. By the code, `k2`, `k3` and `k4` are the same buttons and the same
  task, and differ only by the wrong choices drawn. Their offsets measure what the scorer's guess rate misses, mixed
  with what it misses on a unit's first questions (section 5.1). Their cells should disappear from the format offsets
  once G_q is computed [hypothesis; check C8]. Survey B reads its look-alike split the same way and leaves the call
  to this study; the call stays a hypothesis until C1 and C8 are read, because the split is confounded with the level.
- **F2, where the depth asked acts.** Through the alternatives, and more precisely: **each alternative tests the fork
  where it leaves the true lineage.** A species question whose wrong choices are all in the genus tests the species
  alone. The same question with a wrong choice from another family also tests the family, a little, since that choice
  is ruled out by nearly everyone. Recognition (η) follows the plan's guess: the difficulty runs down to the photo,
  the knowledge stops at the node asked.

### 5.4 The other possible rule, and why it is not the recommendation

A pure choice rule gives every name in play a strength and picks in proportion: the odds against the key add up over
the alternatives, (1 − P) / P = Σ_b exp(−D_b), D_b the log-odds of telling a from b on x (a duel observes it directly)
[source, memory: Luce 1959; Bock 1972; Nosofsky 1986]. It needs no guess rate and falls under chance by itself.

- With equal alternatives it is today's scorer under a change of scale, D = ln(1 + k · e^η) [arithmetic, checked for
  k = 2 and 4]. So the two rules cannot be told apart on questions whose alternatives are alike; they differ on mixed
  alternatives and at the top (the choice rule makes an expert's misses grow with the number of close alternatives).
- It changes the scale of every rating, the players' and the photos', which is sub-study S2's to weigh.
- It fails where two alternatives are near copies of each other [source, memory: Tversky 1972].

Recommended: keep "recognise, or guess among what is left", which is today's scale, and compute the guess. The choice
rule is the fork to reopen if check C2 shows that the rule of section 4.2 predicts badly which wrong name is given.

## 6. Each format, as judgements and a response rule

"Floor" is the chance of a blind player. A relation judgement is a rule-out between two photos (they are not the
same thing) or its mirror (they are the same thing, in spite of their differences).

| Format | Shown | Responses (floor) | Judgements in play | What it reads best |
| --- | --- | --- | --- | --- |
| Name among k (the photo quiz, an exam, a comeback) | 1 specimen, k names | k names (1/k) | recognise x; rule out each wrong name on x | the unit, on this photo |
| Duel, Again | 1 specimen, 2 names | 2 (1/2) | recognise x; rule out the other name | the pair: it observes one rule-out almost alone |
| Typed | 1 specimen, no name | every name the player may produce (0) | recognise x; recall the name in the form asked | recognition without help, and recall |
| Find the X | 1 name, k photos | k photos (1/k) | recognise the photo of the name; rule the name out on each other photo | the name's false alarms, on other units' photos |
| Same or different? | 2 photos | 2 (1/2, less the player's lean) | Different: the pair's rule-out, on two photos. Same: the unit's range, on two specimens | the pair without the name; a unit's variety |
| Odd one out | 4 photos, 3 of one unit | 4 photos (1/4) | the pair's rule-out, the intruder against the group; the group's range | the pair without the name |
| Matrix | 4 photos, 5 names | 120 one-to-one links (1/120; one link 1/5) | recognise each photo; rule out names; the links constrain each other | four units at once, and their mix-ups |
| Life stages matched | 1 photo of a stage, 3 of another | 3 photos (1/3) | recognise the species on the reference and on its match; rule out the two others | the link between two looks of one species |
| Down the tree | 1 specimen, one step per rank | per step, the names of that rank (1/k) | per step: recognise within the parent; rule out the siblings | each node of one lineage, on one photo |

**Notes, format by format.**

- **Name among k.** Section 4.3. `choose a name` is the reference procedure: φ_f = 0.
- **Duel and Again.** P = s + (1 − s) · (1 + r_b) / 2, which is today's 1/2 + s/2 for a pair that cannot be ruled out.
  Their three tokens (`again`, `qduel`, `duel`) are one procedure; what differs is when they come (section 8).
- **Typed.** Two judgements in a row: recognise the unit, then recall its name in the form asked. The smaller faults
  of Q394 read in the same frame: a common name where the scientific one was asked is the unit recognised and the
  recall missed; the genus alone is the lineage recognised down to the genus (section 7.4). `PART`'s half and quarter
  are then no longer needed as numbers [code: `core/ability.js` `PART`; hypothesis].
- **The name form.** Today a species by its common name and the same species by its scientific name are two units
  with two abilities [doc: LEARNING.md "Find the X", `rankKind`]. In this frame the eye's work is the same and only
  the name differs: one node for the species, and one small state per name form. A right answer by common name would
  then carry over to the first scientific question, except for the name [hypothesis; check C10; question 4]. The log
  cannot say yet: of 2,527 answers whose offered name form is logged, 70 showed common names, from 2 devices [survey
  B, section 6].
- **Find the X.** The same shape as a naming question, P = s₁ + (1 − s₁) · E[1 / (1 + N)], but the rule-outs sit on
  the other photos: for each decoy, "this photo of b is not an a". So the decoys' own photos count, and every
  judgement is about one name, the one asked. Pierre's three questions of 2026-11-26 14:49 get an answer in section
  7.2: which photos learn, whether tapping and naming move progress alike, what a decoy left alone says. The format
  has a pedigree: the perceptual-learning system for butterfly genera asks exactly this with two photos, one of the
  named genus, and found its gain largest on specimens never shown [survey C, row 7; not read here].
- **Same or different?** A Different trial is the pair's rule-out, seen on two photos. A Same trial is something
  else: two specimens of one unit must be seen as one thing, which is hard when one of them is unusual (sub-study S3).
  The two trial kinds are already to be logged apart [doc: compound formats plan, P4]. The player's lean towards one
  word is a number of its own, estimated.
  The product chosen as the starting form, 1/2 + s₁s₂ / 2, **is exactly** what a player gets who classifies each
  photo between the pair's two units, right with the chance (1 + s) / 2 each, and says "same" when the two agree
  [arithmetic; the comparison of REE-362 states the same]. It is the "independent observations" rule of signal
  detection; the other classic rule compares the two photos directly [source, abstract: Petrov 2009 on Macmillan and
  Creelman's two rules]. Which one players use decides whether the names matter at all here, which is decision 1's
  open half (check C9).
- **Odd one out.** The same classifying player gets c⁴ + (1 − c)⁴ + c(1 − c)(c² + (1 − c)²), c = (1 + s) / 2: a
  three-against-one split names its single photo, any other split is a blind tap. At s = 0.8 this is **0.73**, where
  the product gives 0.56 and the role-weighted margin 0.85 [arithmetic; the last two are the compound formats plan's
  test figures]. The product is low here because three photos recognised out of four usually give the intruder away.
- **Matrix.** Photos recognised take their names; the others are linked blindly among the names left. A blind player
  has one link right 1 time in 5 and the board 1 time in 120; a player who recognises three photos has the fourth
  right 1 time in 2 [arithmetic]. So a right link proves less when the other links are known, and how much less
  follows from the board. The verdict after the four links (decided, #1677) is what makes the board one response.
- **Life stages matched.** A juvenile and its adult do not look alike, so no direct comparison helps: the only route
  is knowing both looks. It is a naming question in disguise, on a node that hangs under the species (a stage or a
  sex: sub-study S2 says whether these are levels). The product over its photos is the natural start; the fixed −ln 2
  of the logged second prior has no counterpart in this frame.
- **Down the tree.** Each step is a naming question among siblings, given the parent. The steps share one photo, so
  the photo's part and the player's memory of it are common to all of them (section 7.5). A step after a revealed
  parent reads only the last fork.

**Against the decisions of the compound formats plan** (its section 1; all stay as starting values):

| Decision | In this frame |
| --- | --- |
| 1, the pair only on the unnamed formats | Consistent: their judgements are relation judgements, which sit on the pair. The unit's credit is check C9 |
| 2, no name given, no false alarm | Consistent for the unnamed formats. One case to put to Pierre: the name asked in Find the X (section 7.3) |
| 3, Matrix link weight 0.74; 12, the forced miss at half | Section 7.5: each stands for a quantity the board gives |
| 4, one row per response and a group id | Needed: a link can only be read with the three others, so the reader must find the whole board |
| 6, Life stages through the ordinary targeting | Consistent: the format has a computed chance like any question, no gate of its own |
| 8, the Matrix judged after four links | Needed: it makes the 120 responses the response set |
| 11, the product decides, the second prior is logged | Exact for Same or different?; low for Odd one out under the classifying player. A third prior can be computed after the fact from the rows logged (question 5) |
| 13, Down the tree: depth and name form chosen by the engine, a step at most 1/depth | Consistent with "the alternatives and the depth are choices". The 1/depth is section 7.5's |
| 7 and 10, the pair drawn by `duelPick`, the shares | The policy's (sub-study S7) |

## 7. What each answer moves

### 7.1 The rule

For every judgement of the question: **the chance that it was resolved, given the response, less the chance before the
response.** For judgements that are independent before the answer this difference is exactly the slope of the
answer's log-likelihood in that judgement's logit [arithmetic: the standard identity for a mixture]. For one photo
and a right answer it is s(1 − P) / P; for a miss it is −s, what the scorer's ability step already uses up to its
step size. Each judgement's difference is then shared among its parts (the nodes of the player's knowledge, the
nodes of the difficulty down to the photo, the pair, the player's own part of the pair) by how uncertain each is: the
plan's "one answer, one surprise", sub-study S2's rule, decided for the pooled side on 2026-11-09 (Q316).

Nothing is weighted by hand. The same idea is known in tutoring systems as assigning the blame of a failed step among
the skills it needs [source, abstract: Koedinger et al. 2011, conjunctive knowledge tracing].

Three consequences, each from the formula [arithmetic]:

- **Who takes the credit of a right answer.** Recognition first. The rule-outs take only what recognition leaves
  unexplained: little for a strong player, more for a weak one who was right against far alternatives. And
  recognition itself takes less when the guess left is large: s(1 − P) / P falls as G rises. That is what the former
  moving average did with `PROG.LOOK` and its k ratio (section 5.1), here without a set number.
- **What a decoy left alone says.** That it was ruled out, in proportion to the chance it had of being picked. A far
  decoy says nothing; a look-alike left alone says something.
- **How a miss is shared in a compound question.** Under the product form the part of judgement j in a miss is
  proportional to 1 − s_j: the weakest link takes the most. With the whole response read (which link is wrong), the
  share goes to the links the response shows as unresolved.

### 7.2 The table

"Up" and "down" are the signs of the differences of 7.1; the sizes follow from the formula.

| Answer | Recognition (the unit at the node asked, and the photo) | Rule-outs (the pair, and the photo they sit on) | The name's side (rule L2) | Says nothing about |
| --- | --- | --- | --- | --- |
| A name among k, right | up, by s(1 − P) / P | each up a little, by what recognition leaves unexplained | each wrong name offered and not given: one chance of a false alarm, not taken | units not offered |
| A name among k, wrong, b given | down, by s | the pair (a, b) down; the others up a little | b: a false alarm (its bar, its run, its exam; not its ability) | b's own photos |
| A duel or an Again | as above | one pair, read almost alone | as above | the rest |
| Typed, right | up, the most (no guess) | none | the name form up | wrong names |
| Typed, wrong, b typed | down | the pair (a, b) down | b: a false alarm | whether recognition or recall failed, when nothing recognisable was typed |
| Find the X, right | the name's photo up | the name ruled out on each decoy: up a little | the name asked: three chances of a false alarm, not taken | the decoys' own names |
| Find the X, wrong tap on b's photo | the name's photo down | "this photo of b is not an a": down, for the pair and for that photo | the name asked: a false alarm on that photo (question 2) | b as a name: nothing of b's record moves, as decided |
| Same or different?, a Different trial | none (decision 1) | the pair up or down, on two photos | none: no name given | the units as names |
| Same or different?, a Same trial | the unit's range, on two specimens; a miss also points at an unusual specimen (S3) | none | none | the pair |
| Odd one out | the group's range, a little | the pair up or down; a tapped photo of the group: that specimen looks unlike its unit (S3) | none | the units as names |
| Matrix, one link | read with the whole board: up when right and not given away by the other links; down when the board shows it unresolved | the pair of the photo and the name given | a wrong name linked is a name given: a false alarm, as decided | the fifth name when it is left alone, beyond a chance not taken |
| Life stages matched | the link between the two looks of the species | the two species' looks at that stage | none | the species as names |
| Down the tree, one step | the node of that step, within its parent | the siblings offered | the name given at that rank | the ranks not reached |

**The photos.** A photo's own part moves with every judgement it sits in: the photo shown through recognition, a
decoy through the rule-out that sits on it. So in Find the X the tapped decoy learns the most (it looks more like the
name asked than thought), the right photo learns as in any question, and the decoys left alone learn a little.
Tapping among four photos and naming among four names move the unit asked alike for the recognition part; they differ
in everything else, which is why the format keeps a residual offset of its own (section 8). Keeping compound rows out
of the sheet's photo ratings at first [doc: compound formats plan, P8-P11] is a prudent start: the fold reads every
photo of a row as the unit shown's, which is wrong for a decoy.

### 7.3 The false alarm (rule L2), and Find the X

Rule L2 counts a name given wrongly as a false alarm of that name, in its bar (Pr = H − FA) and not in its ability
[rule L2; source, memory: Snodgrass and Corwin 1988]. In this frame the false alarm is a failed rule-out read from
the name's side: the answer "this is a b" to a photo that is not one. Every question that offers b beside another
unit's photo is one chance of it, which is what the denominator already counts (`s.off`).

**Find the X.** There the choices are photos, and one name is in play: the one asked. A tap says "this photo is an
a". On b's photo that is the name a given to a photo that is not an a: a false alarm of **a**, by rule L2's own
definition, and each of the three decoys is one chance of it [hypothesis]. Nothing is said of b as a name, which is
what Pierre's «ok» of 2026-11-27 settled. The decision record left the other side open: "Whether A also takes a false
alarm […] waits for the outside view on REE-26" [doc: docs/decisions/2026-11-27-find-the-x-wrong-tap.md]. The
clarification written into rule L2 on 2026-12-01 goes further than that record: "a tap on a photo […] is never a
false alarm on any unit". It was the integrator's call, on Pierre's question whether his «ok» was "une exception ou
[…] un fonctionnement général" [rule L2, its source line]. This study's reading would narrow that clause to "never a
false alarm on the unit of the photo tapped". It is put to Pierre as question 2, not applied.

If he keeps the rule as written, the model loses nothing essential: the failed rule-out still moves the pair and the
decoy's photo. What is lost is the one format that measures a name's false alarms on other units' photos directly, in
the bar.

### 7.4 The wrong answer across ranks (REE-26)

Pierre widened the question to every rank and subject: «ça ne devrait pas être un problème spécifique d'un taxon. La
question se pose quelque soit le niveau taxonomique» [Pierre, 2026-11-26 14:07].

**The reading: the answer is a walk down the true lineage that stopped where the name given leaves it** [hypothesis].
Take a photo of species a, and the name b given. Let c be the fork a ∧ b.

- **Above the fork** the answer is right: the name given shares those nodes with the truth. It counts as a right
  answer at each of them, but only as far as the question put that node at stake, that is, as far as a wrong choice
  outside it was offered and had a chance of being picked (7.1 gives the size; it is nearly nothing against far
  choices).
- **At the fork** it is a miss: for the branch of a, an ordinary miss; for the branch of b, a false alarm (rule L2),
  when a name was given.
- **Below the fork** it is silent: the player never got that far, so the finer nodes of a take no miss of their own
  and the finer nodes of b no false alarm of their own, beyond what the fork's miss already shares with them through
  the tree.

For #892 (a species of another family picked on a common-name species question): the photo's family takes an ordinary
miss at the family node, the family given takes a false alarm there, and the two species are not judged. For a wrong
species of the right genus: the family and the genus take a right answer as far as they were at stake, the species
takes the miss.

This is the sequential reading of a tree (one success per step: the plan's F1) applied to the **evidence**, whatever
form sub-study S2 gives to the **prediction** [source, abstract: De Boeck and Partchev 2012]. It is also exactly what
Down the tree logs, one row per step, so one rule reads the walk, the single question and the typed answer that
stops at the genus. The options of REE-26's description (a full bar miss for both families; the photo's family only in
its recent results and run; a share) are three weights; this reading replaces the weight by the place of the fork.
Question 3.

### 7.5 What the numbers of REE-362 become

| Number (a starting value, decided) | What it stands for | In the reference model |
| --- | --- | --- |
| Matrix link weight 0.74 | ln 120 / ln 625 = 6.9 bits / 9.3 bits: the responses of a blind player to a one-to-one board, against four free picks among five [arithmetic; the comparison of REE-362 gives the same source] | Not a number: a link's difference of 7.1, read on the whole board. It is near 0.74 on average for a blind player and varies with what the other links leave |
| The forced miss at half | A swap counted as one mistake | The chance that a player who recognised a photo left its name on another one. With free undoing until the fourth link it is small, so a swap says that neither photo was recognised [hypothesis]. A quantity to read on the boards (check C6), not to set |
| Down the tree, a step at most 1/depth | One photo is one stimulus | The photo's part and the player's memory of it are shared by the steps and counted once when the steps are applied in turn with their uncertainty. What is left is a dependence between judgements on one stimulus, a spread to estimate, 0 before data [source, memory: Bradlow, Wainer and Wang 1999, testlets] |
| The second prior's role halves and −ln 2 | The other study's form, logged for comparison | No counterpart; the comparison of the week stands |
| `PART`: half for a common name, a quarter for the genus alone (Q394) | A fault smaller than a miss | An answer right down to the node or the judgement it reaches (sections 6 and 7.4) |
| The Life stages gate at the "shaky" bar | A permissive start | No gate: the format's computed chance against the player's aim, as decided (decision 6) |

Until the reference document is decided and built, every one of these stays the starting value it is.

## 8. What the offsets of REE-55 and REE-393 measure

A format offset is fitted per subject and per mode token, on the logged expectation [doc: LEARNING.md "Per-format
offsets"]. It takes in everything the scorer misses for the answers that carry that token. Read with section 5, the
published table [published figure: REE-393's note, section 4.2, in logits] mixes five things [hypothesis]. Survey B's
table of the same cells, in points of right − expected, gives the same picture [survey B, section 6]; its figures are
added in brackets.

1. **The guess the alternatives really leave**: `k2`, `k3` (section 5.1). It belongs to the alternatives.
2. **A subject's own miscalibration**: every fish cell with many answers is positive (four choices +0.70, a duel in
   the quiz +0.60, two plausible +0.29, typed +0.26) [in points: +7.3, +5.0, +4.7, +3.0]. That is the level of the
   subject's photo difficulties, not a format. Survey B shows it by judged ease too: +13.9 points at ease 1 down to
   +3.0 at ease 5 [survey B, section 5]. It belongs to the tree's root and to the photo's descriptors (sub-studies S2
   and S3).
3. **Recall against recognition**: typed, −0.59 for the corals, and −0.44 for the fish once the subject's +0.70 is
   taken off [arithmetic on two published cells] [in points: −8.9 on 94 coral answers; +3.0 on 102 fish answers,
   against +7.3 for four choices]. It belongs to the name form and its recall (section 6).
4. **When the question comes**: `again` (+0.10 corals, 0.00 fish), `qduel` (+0.19, +0.60) and the Duel tab (−0.02)
   are one procedure, two names [in points: +1.6 and −0.4; +3.9 and +5.0; +0.3 on 730 coral answers from 4 devices].
   They differ by what preceded: a mix-up two questions earlier, a pair picked from the player's mix-ups, a session
   of duels. That belongs to the player's state on the pair and to memory (sub-study S4), and `exam` to the path
   (sub-study S6).
5. **The response procedure itself**: tapping a photo among four (`find`), judging a relation, linking, walking down.
   This is the only part that is a format's: the plan's φ_f. Find the X stands at +14.5 points on 15 fish answers and
   +15.2 on 5 sea slug answers [survey B]: too few to read, and in this frame part of it is item 1 again, since its
   decoys are other units' photos that may be easy to rule out.

**What follows.**

- φ_f keeps one cell per **response procedure** (choose a name, type it, choose a photo, judge a relation, link, walk
  down), with "choose a name" as the reference at 0. A procedure is the same task in every subject, so its effect can
  be shared across subjects once item 2 is out of it, which is the form REE-393's note calls C [hypothesis].
- **REE-393's method stays**: shrinkage whose spread the cells themselves estimate, no threshold of answers. It
  applies to these fewer cells, and equally to the pair coefficients of section 5.2.
- **REE-55's switch stays what was decided**: the same rule for every subject (rule S1). In the reference model the
  fish's and the sea slugs' offsets mostly move to item 2.
- **A caution.** The logged expectation e leaves the offset out "so the fit always reads the same quantity". A model
  whose guess rate changes makes old and new rows read different quantities; the reference document must keep what a
  replay needs to recompute both (the scoring record already keeps the inputs).

## 9. What a format teaches, as opposed to what it proves

The sections above are about evidence. A format is also practice, and the two do not coincide. The value of a
question is sub-study S1's and the policy's (S7); this study gives them four inputs, all effect questions that no
simulation decides (rule L11).

- **Wrong choices that compete teach.** Competitive alternatives make the learner retrieve what separates them, and
  the gain reaches what the wrong choices are about [source, abstract: Little and Bjork 2015]. Options chosen from
  past mistakes gave better learning curves than random options [source, read: Pelánek et al. 2017, section 6.4.1].
  So the alternatives are a lever of learning, not only of difficulty: the engine chooses them, as it chooses the
  photo.
- **A wrong choice read can be learned as right, unless feedback follows.** More wrong options read meant more of
  them given later as answers; feedback after the answer removed most of that; and extra wrong options helped when the
  first test was near the top and cost when it was low [source, abstract: Roediger and Marsh 2005; Butler and
  Roediger 2008; Butler et al. 2006]. This supports rule L7 (the look-alikes come as the ability rises) and asks
  every format, the compound ones included, to show the right answer after a miss. What the feedback says matters
  too: for bumblebee recorders, explaining why the pick was wrong and which features tell the two apart beat the
  right answer alone [survey C, row 13, a summary; not read here]. The wrong name given is exactly what the pair's
  feedback needs, in every format that has one.
- **Look-alikes side by side.** Showing members of different categories together did as well as interleaving them,
  and better than showing one category at a time [source, abstract: Kang and Pashler 2012]; organised displays of
  several specimens helped the learning of rock categories [source, abstract: Meagher et al. 2017]. Same or
  different?, Odd one out and the Matrix put look-alikes on one screen, which is rule L14's "fast side-by-side
  comparison".
- **Typing against choosing.** A test that asks to produce the answer helped later retention more than one that asks
  to choose it, in one study on texts [source, abstract: Kang, McDermott and Roediger 2007]. Whether it holds for
  naming a specimen is not shown there.

**Variety as coverage.** Each format reads a different judgement best (the last column of section 6's table). A game
of naming questions alone never measures a name's false alarms on other units' photos, nor the pair without the
name. So the variety Pierre asks for the fun [Pierre, 2026-12-04 19:37] also completes what the engine knows of a
player [hypothesis]. It gives the policy a reason of its own to mix formats, beside engagement.

## 10. What this study assumes of the other sub-studies

- **S2 (the tree).** That every node carries a pooled part and a player's part, each with its uncertainty, and one
  rule shares a difference among parts. That the scale stays today's (recognise or guess). That the evidence may be
  read step by step down the lineage (section 7.4) whatever the form of the prediction (F1). That stages and sexes
  can hang under a species as nodes. That the name form may be a state of its own rather than a unit.
- **S3 (the specimen and the photo).** A definition of the specimen that takes the player in (t_b), and of what a
  photo hides (β_x, in one part or two: F9). How several photos of one specimen combine (F6): this study uses "one
  stimulus" for them and a sum over photos only across specimens.
- **S4 (memory).** That m_p(x) enters recognition. Whether having seen a photo also helps to rule out on it is left
  to S4. The pair's own part ς_p(a, b) is the state the Again and the duels act on.
- **S1 (the objective).** That a question's value may use, per format, which judgements it reads and which it
  exercises (sections 6 and 9).
- **S6 (the path).** Which formats exist for a player at a moment (units met, tiles, stages released), and what the
  exam is made of; rule L9's exam already mixes recognition on a new photo, look-alike traps and typed recall.
- **S7 (the policy).** That the alternatives and the format are choices like the photo. `FORMAT`'s ramp of traps,
  `TYPED`'s shares, `CONTRAST` and `FIND`'s chances, `duelPick`'s weights and the 5% and 30% of the compound formats
  are today's stand-ins for that choice.
- **Surveys A, B, C.** Their figures as read on their open PRs on 2026-12-05; a change under review would change the
  figures quoted here, not the reasoning, which was written before them. From survey A this study takes the rows of
  the numbers it names (section 11); from survey B the counts of sections 5.1, 5.2, 8 and 13; from survey C the
  Masaryk experiment, the birdsong quiz's wrong choices, the butterfly modules' format and the feedback result.

## 11. The numbers of this part, by class

| Class (plan, section 4) | Numbers |
| --- | --- |
| **Structural** | The blind pick among what is left: 1 / (1 + N). The floor of each response set: 1/k, 1/2, 1/4, 1/3, 1/120. 0 for: a player taken in, the dependence between judgements on one stimulus, a procedure's residual, the lean towards "same" (1/2), before any data. The reference procedure at 0 |
| **Estimated** (pooled, shrunk, with their spread) | How far apart a fork's branches are, ς(a ∧ b); a pair's own part ς(a, b) and the coefficients of its descriptors (declared look-alike, shared group); the player's part ς_p(a, b), from the counts already kept; φ_f per response procedure; the difficulty of recalling a name form; the lean towards "same"; the dependence between judgements on one stimulus; the chance that a recognised photo is left wrongly linked on a board |
| **Declared** (Pierre) | Which formats exist and graduate (rule U13). How many names, photos and links a format shows (4 buttons, 4 photos and 5 names, 3 matches). That an answer naming nothing gives no naming credit until the log shows otherwise (decision 1). Whether a wrong tap in Find the X counts in the bar of the name asked (question 2). The observe-only week. A start for the pair coefficients of a subject with no answer, if the other subjects' are not taken |
| **Legacy** (it moves or disappears) | `plausibleK`, its floor of 2 and its growth-form test; `CONF.TRAP` as a wall; `CONF.LOOK`, `FAM`, `FORM`, `BASE`, `W`, `N`; `confTerm` and its "3 choices or more"; the format cells `k2`, `k3`, `k4`, `again`, `qduel`, `duel`, `exam`; `FMT.N`, `FMT.SD` (REE-393); `PART`; the Matrix 0.74 and the forced half; the 1/depth; the second prior's halves and −ln 2. To the policy: `FORMAT`, `TYPED`, `TYPED_TRIAL`, `CONTRAST`, `FIND.P`, `duelPick`'s × 3 and × 2, the 5% and 30% |

## 12. What each open issue of this part becomes

- **REE-362 (compound formats).** Its build plan goes on unchanged. In the reference model its six outcomes read: the
  prior is the format's response rule over the judgements (section 6), not a product by convention; attribution is
  7.1; "separate or pooled" is section 3's second row; the log shape decided is the one the model needs; the Life
  stages gate is no gate; Down the tree's levels are choices of alternatives and depth. Its starting values are
  section 7.5. Its week of observation can compare a third prior at no cost (question 5).
- **REE-26 (a wrong pick across ranks).** Section 7.4 answers the scoring choice for every rank; section 7.3 the open
  half of Find the X; section 7.2 Pierre's questions of 14:49 on multi-photo formats; `docs/spec/answer.md`
  "Offered" already answers 14:26 (one logging rule for what was offered). His 14:51 and 15:05 (the candidate photos
  and the question's difficulty against the path, juveniles) are the policy's and the path's: the computed chance of
  a question, decoys included, is what they would read. What becomes moot: the choice between options (a), (b), (c).
- **REE-55 (the fish's and sea slugs' offsets).** Unchanged as decided. Later, most of what those offsets hold moves
  to the subject's own difficulties (section 8, item 2).
- **REE-393 (the offsets' fit).** Its method is this part's method for every estimated number. Its cells change: one
  per response procedure, shared across subjects once the subject's level is out. Its memory half is sub-study S4's.
- **Touched, owned elsewhere.** REE-136 and REE-83 (duels, pressing a pair): the pair's part ς_p(a, b) is the state
  they act on; the rule is S4's and S7's. REE-381 (the typed trial): a share of the procedure "type it", the policy's.
  REE-7 (which Lab games graduate): unchanged, Pierre's.

## 13. How the real log could judge each choice

Players are the unit, the comparisons leave one player out, and a level is the global level, never a success rate
(rule L12). No check fits a number on today's players: C1, C2, C3 and C8 read the pooled pair scores the sheet
already serves; the others count or describe. The default gate is rule L11's: about 1,500 answers from at least 5
players with 100 each, on the rows concerned.

**What the log holds for them** [survey B, sections 2 to 6, the log of 2026-12-04]: 10,365 answers; 17 devices since
the Device column began, 12 with 100 answers or more (corals 10, fish 6, sea slugs 1), and a device is not quite a
player. The scoring record, with its look-alike flag, is on 8,301 answers; the choices on about 10,150; the Offered
column on 2,551. Every question asks one rank and offers choices of that rank. No compound format, no walk down the
tree and no question at two depths of one photo is logged.

| # | Choice judged | Reading | Rows it needs, and the gate today |
| --- | --- | --- | --- |
| C1 | The computed guess (section 5) against `plausibleK` and against `confTerm` | Log-loss and calibration of P with G computed from the served pair scores, against the logged e, by level band and with or without a look-alike among the choices | Naming rows with their choices: corals 4,539 in k2, k3 and k4, fish 2,875; 10 and 6 devices with 100 answers or more. **Readable now** for both, as a comparison, not a fit. The rows before the Device column (4,266) need the players' pseudonyms from the integrator |
| C2 | The response rule (4.2) against the choice rule (5.4) | Which wrong name was given: the share predicted for the name given, under each rule | Wrong naming answers: 1,323 coral misses, 441 fish misses. **Readable now** for the corals, thin for the fish |
| C3 | No δ_p(b) in the rule-out (5.2) | Does the player's ability on the wrong choices predict the answer beyond C1's P? | As C1; it needs each player's ability on every choice at the time, so a replay per player |
| C4 | The third judgement (4.1) | A count: photos answered right less often than their floor, with the wrong answers on one name; and the same photo's success with and without that name offered | 132 coral photos with 10 answers or more, no fish photo. Only at the species level for now: 44 coral species with 30 answers or more |
| C5 | Find the X as the name's false alarms (7.3) | The name asked's false alarms on decoys against its false alarms as a wrong name given, per unit | 20 Find the X answers, the decoy photos logged on 1. Far from a gate |
| C6 | The compound formats' response rules (section 6) | The week already declared [doc: compound formats plan, section 6], plus: the third prior beside the two logged; on boards, how often two links fail together against what the model gives; how a swap is followed | Not logged yet: the observe-only rows, from their first week |
| C7 | The walk that stops (7.4) | After a wrong pick inside the right family, is the next family-level answer predicted better with the family counted right than counted missed? | 168 answers at the fish genus, 4 at the species, 1 at the sea slug species. Far from a gate |
| C8 | F5: `k2` and `k3` are alternatives | Once G is computed (C1), do their residuals fall to the four-choice one's, in each subject? | As C1, per subject. **Readable now** for the corals; the fish's k3 has 10 answers |
| C9 | Decision 1's open half: do the unnamed formats carry naming evidence? | Does a player's record on a pair in Same or different? and Odd one out predict their next named answer on a unit of that pair, beside their named history? | Not logged yet: the counting rows of the compound formats plan's P8 |
| C10 | The name form as a state (section 6) | Is the first scientific-name answer on a species predicted better from the common-name record of the same species than from the family's ability (today's `from`)? | 70 answers with common names shown, 2 devices. Far from a gate |

C1, C2 and C8 are one reading on the same rows. It would be the first real-log test of this study's central claim,
and it serves nothing to players. It is the integrator's to order as a Data issue (rule L11); this study did not run
it, since the mandate is literature and logic.

## 14. What stays a hypothesis

- That three judgements are enough, and that they are independent before the answer. Two rule-outs on one photo
  share that photo; the model treats what they share through β_x and nothing more.
- That a player who has not recognised a photo picks **uniformly** among what is left. A pick in proportion to
  resemblance is the natural refinement, and is the choice rule of 5.4 inside the guess.
- That the alternatives leave recognition untouched (κ out of η). A player may recognise more readily when the right
  name is on a button; typed against chosen answers measure it, mixed with recall.
- That the rule-out holds no ability on the unit given (5.2), on rule L2's one measurement.
- That a swap on a board says neither photo was recognised (7.5).
- That the fish's few-trap figures hide the effect the corals show (5.1), that the look-alike split has the cause
  section 5.1 gives it, and the five readings of the offsets (section 8). All are readings of two tables of the same
  log, and none separates the alternatives from the player's level.
- That reading a wrong pick as a stopped walk predicts better than a weight (7.4): the log holds 5 answers below the
  fish genus and cannot say.
- The classifying player of section 6 for Same or different? and Odd one out. Players may compare the two photos
  directly instead.
- Everything of section 9 as it applies to naming specimens: the sources are about texts, paintings, rocks and
  geography.
- No upper limit under 1 for a strong player's slips is modelled; a procedure's residual would take it.

## 15. Forks and questions for Pierre

They wait for the synthesis unless the integrator needs one earlier; none blocks work already decided. They are not
numbered in the ledger.

1. **The response rule.**
   - (a) As today: the player knows or guesses among k plausible choices, k from thresholds.
   - (b) The same rule with the guess computed: the player recognises, or guesses among what they could not rule out
     (sections 4 and 5).
   - (c) A pure choice rule, which changes the scale of every rating (section 5.4).
   - **Recommended: (b).** It keeps today's scale, has today's scorer and the chosen product as special cases, and
     removes `plausibleK`, `confTerm` and three format cells. C1 and C2 can judge it without serving anything.
2. **Find the X: does a wrong tap count as a false alarm of the name asked?**
   - (a) As built: a miss on the unit asked and a mix-up of the pair; no false alarm on any unit (rule L2's clause of
     2026-12-01).
   - (b) Also a false alarm of the name asked, each decoy being one chance of it; nothing on the tapped unit, as
     decided on 2026-11-27.
   - **Recommended: (b)**, as the reading rule L2's own definition gives, and the point the decision record left
     open. It changes a progress rule (a rules version, rule D5), so it is his.
3. **A wrong pick across ranks (REE-26).**
   - (a) The photo's coarser unit takes a full miss in its bar (the branch built in November).
   - (b) It takes a miss only in its recent results and its run (the option recommended then).
   - (c) A share of a miss.
   - (d) The stopped walk: right above the fork, a miss and a false alarm at the fork, silent below (section 7.4).
   - **Recommended: (d)**, because it needs no weight and reads Down the tree and the typed smaller faults by the
     same rule. It waits for sub-study S2's form of the tree.
4. **The name form.**
   - (a) As today: a species by its common name and by its scientific name are two units.
   - (b) One node for the species and one small state per name form, so that what the eye learned carries over.
   - **Recommended: (b) as the reference model's hypothesis**, to settle with sub-study S2 and check C10. It would
     change what players see of their progress on species, so nothing moves before his decision.
5. **A third prior in the observation week** (decision 11 compares two).
   - (a) Compare the two logged priors only.
   - (b) Also compute, after the fact and from the rows logged, the prior of section 6 (for Odd one out, 0.73 where
     the two give 0.56 and 0.85 at the plan's test point). No new log field.
   - **Recommended: (b).** It is the integrator's call if it stays a reading; it is listed here because it touches a
     decision of his.

## 16. Where this study is unsure, and what was not checked

- **It may be one step too fine.** Rule L11 asks for the simplest algorithm that works. The frame adds no stored
  number for an ordinary question beyond the pair counts already kept, but it adds a computation and a way of
  thinking. If C1 shows no gain, option (a) of question 1 with `plausibleK`'s floor corrected is the fallback.
- **Identification.** On naming rows alone, recognition and ruling out are told apart only because the wrong choices
  vary from one question to the next on the same unit. docs/LEARNING.md already found the guess rate and the offset
  not identifiable together. Duels, typed answers and the unnamed formats are what separate them; before those rows
  exist in number the rule-outs lean on their prior.
- **The surveys came after the reasoning.** Their figures were set against it, not used to build it; that guards
  against fitting the story to the counts, and it also means this study never looked at the log for a counter-example.
  The three surveys are open PRs, not merged.
- **Survey B's residuals are across app versions**: its own section 11 says the logged expectation changed with the
  rules versions, so its "right − expected" is a check, not a calibration. A device is not a player.
- **Not checked in the code**: how `imrFormsOf` answers for the fish and the sea slugs (their growth-form test in
  `plausibleK`); the cost of the sum over patterns; what the Lab games do when a link is changed.
- **Sources.** Most are abstracts or search summaries. Two were read at the source in part. The classic models of
  section 5.4 are cited from memory.

## 17. References

Read at the source today (the part read is given):

- Bechger, T., Maris, G., Verstralen, H., & Verhelst, N. (2003). *The Nedelsky model for multiple choice items*.
  Measurement and Research Department Reports 2003-5, Cito, Arnhem. Abstract, sections 1 and 2 (equations 1 to 9).
  Later a chapter in van der Ark, Croon & Sijtsma (Eds.), *New developments in categorical data analysis for the
  social and behavioral sciences* (2005).
  https://cito.nl/media/qdhlfg5r/2003-the-nedelsky-model-for-multiple-choice-items.pdf
- Pelánek, R., Papoušek, J., Řihák, J., Stanislav, V., & Nižnan, J. (2017). Elo-based learner modeling for the
  adaptive practice of facts. *User Modeling and User-Adapted Interaction* 27, 89-118. Sections 6.1 to 6.4 and 7.
  https://www.fi.muni.cz/~xpelanek/publications/umuai-adaptive-practice.pdf

Abstract or search summary only:

- Butler, A. C., & Roediger, H. L. (2008). Feedback enhances the positive effects and reduces the negative effects of
  multiple-choice testing. *Memory & Cognition* 36(3), 604-616. https://pubmed.ncbi.nlm.nih.gov/18491500/
- Butler, A. C., Marsh, E. J., Goode, M. K., & Roediger, H. L. (2006). When additional multiple-choice lures aid
  versus hinder later memory. *Applied Cognitive Psychology* 20.
- De Boeck, P., & Partchev, I. (2012). IRTrees: tree-based item response models of the GLMM family. *Journal of
  Statistical Software* 48, code snippet 1. https://www.jstatsoft.org/v48/c01
- Haladyna, T. M., & Downing, S. M. (1993). How many options is enough for a multiple-choice test item? *Educational
  and Psychological Measurement* 53(4), 999-1010; Rodriguez, M. C. (2005). Three options are optimal for
  multiple-choice items: a meta-analysis of 80 years of research. *Educational Measurement: Issues and Practice*
  24(2), 3-13. Both through papers that cite them.
- Kang, S. H. K., McDermott, K. B., & Roediger, H. L. (2007). Test format and corrective feedback modify the effect
  of testing on long-term retention. *European Journal of Cognitive Psychology* 19(4-5), 528-558.
- Kang, S. H. K., & Pashler, H. (2012). Learning painting styles: spacing is advantageous when it promotes
  discriminative contrast. *Applied Cognitive Psychology* 26(1), 97-103.
- Koedinger, K. R., Pavlik, P. I., Stamper, J., Nixon, T., & Ritter, S. (2011). Avoiding problem selection thrashing
  with conjunctive knowledge tracing. *EDM 2011*, 91-100. https://digitalcommons.memphis.edu/facpubs/7461
- Little, J. L., & Bjork, E. L. (2015). Optimizing multiple-choice tests as tools for learning. *Memory & Cognition*
  43(1), 14-26. https://doi.org/10.3758/s13421-014-0452-8
- Meagher, B. J., Carvalho, P. F., Goldstone, R. L., & Nosofsky, R. M. (2017). Organized simultaneous displays
  facilitate learning of complex natural science categories. *Psychonomic Bulletin & Review* 24(6), 1987-1994.
- Petrov, A. A. (2009). Symmetry-based methodology for decision-rule identification in same-different experiments.
  *Psychonomic Bulletin & Review* 16(6), 1011-1025, for the two decision rules of Macmillan, N. A., & Creelman, C. D.
  (2005), *Detection theory: a user's guide* (2nd ed.), already in docs/LEARNING.md's references.
- Roediger, H. L., & Marsh, E. J. (2005). The positive and negative consequences of multiple-choice testing. *Journal
  of Experimental Psychology: Learning, Memory, and Cognition* 31(5), 1155-1159.
- San Martín, E., del Pino, G., & De Boeck, P. (2006). IRT models for ability-based guessing. *Applied Psychological
  Measurement* 30(3), 183-203. A guess whose chance depends on ability; a lead for section 5, not used further.
- Thissen, D., & Steinberg, L. (1984). A response model for multiple choice items. *Psychometrika* 49, 501-519.
  https://doi.org/10.1007/BF02302588
- Zeigenfuse, M. D., Batchelder, W. H., & Steyvers, M. (2020). An item response theory model of matching test
  performance. *Journal of Mathematical Psychology*. https://doi.org/10.1016/j.jmp.2020.102327

From memory, to verify at the source: Bock 1972 (the nominal response model); Bradlow, Wainer and Wang 1999
(testlets); Luce 1959 (the choice axiom); Mislevy 1988 (collateral information); Nosofsky 1986 (similarity and
identification); Snodgrass and Corwin 1988 (already rule L2's source); Tversky 1972 (elimination by aspects).

Through survey C only, not read here: Mettler and Kellman 2014 (the butterfly genera modules); Ogawa et al. 2023
(the birdsong quiz, *PeerJ*); van der Wal et al. 2016 (feedback for bumblebee recorders); Papoušek, Stanislav and
Pelánek 2016 (the companion report of the geography experiments).

In the repository and the project's Drive: docs/LEARNING.md; docs/rules/learning.md; the plan
(`2026-12-04-engine-reference-meta-study-plan.md`, PR #1799); the three surveys
(`2026-12-04-engine-meta-a-inventory.md`, PR #1804; `2026-12-04-engine-meta-b-log.md`, PR #1803;
`2026-12-04-engine-meta-c-systems.md`, PR #1802); `2026-12-01-compound-formats-plan.md`;
`2026-12-04-offsets-fit-no-hand-set-numbers.md`; `docs/reference/lit-componential-difficulty.md`;
`docs/decisions/2026-11-27-find-the-x-wrong-tap.md`; "Compound game formats — comparison of studies A and B
(2026-12-01)" (Drive Reef_ID, linked from REE-362).
