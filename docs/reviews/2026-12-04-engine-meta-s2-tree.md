# The tree, at any depth: what the player knows and how hard things are (REE-395, sub-study S2, 2026-12-04, Fable)

**Status: a study (docs only, Part of REE-395).** It changes no code, no sheet tab and no rule, fits no value and
decides nothing. It carries out the entry "S2" of the meta-study plan
(`docs/reviews/2026-12-04-engine-reference-meta-study-plan.md`, PR #1799, on its branch at writing) and uses the plan's
notation (its section 5); section 8.6 says where it breaks it. Written on 2026-12-04 from about 21:10 Manila against
`origin/main` at `443d193c`, and finished on 2026-12-05 at about 01:45 with the three surveys, which had reached their
PRs' branches by then. Another team writes the same study; this pass read nothing of it.

**Labels (rule W11).** [Pierre, date]: his dated words, quoted from REE-395, REE-26 or a rule's source line. [rule X]:
a standing rule. [code]: read at `443d193c`. [doc]: a document of the repository, with its figures as published there
(not re-read on the log). [A], [B], [C]: the surveys of this meta-study, read on their PRs' branches (section 2);
their figures are theirs. [source, how far read]: an outside source; "search" means a search summary or an abstract
read today, "repo" that a repository note cites it and says how far it was read there, "memory" that it is cited from
memory and must be verified by whoever relies on it. [hypothesis]: this study's own reasoning, to be tested. No player
is named (rule D2).

## 1. The summary

1. **Parameters add along paths; a question multiplies over steps.** The plan's fork F1 (one sum along the path, or
   one success per step down the tree) is not a choice between two models. The tree enters twice. What the player
   knows and how hard a photo is are each a sum of deviations along a path, whatever its length. What a question asks
   is a set of **steps**: the places where the right answer parts from each alternative offered. A question with one
   step is one logistic, today's scorer. A question with several is their product (section 4.4).
2. **There is no "depth asked" (F2).** Nothing in the model reads a rank or a depth. The alternatives decide the steps:
   a species asked among three species of other families is a family question; a name typed is every step down to it.
   The difficulty sum always runs down to the photo [Q316, decided 2026-11-09, kept]. The knowledge sum runs down to
   the node of each step.
3. **No constant per depth, and none per rank.** Every deviation is drawn around its parent. The spread among the
   children of a node starts at the spread of the level above it and moves away only when the pooled answers show it
   (section 4.6). A level that carries no question and whose spread nobody has measured is **inert**: the engine
   computes on the tree without it. That is how the model falls back, by itself, to the levels today's engine has.
4. **One answer gives one surprise per step**, shared among everything that step read, on the player's side and on the
   pooled side alike, by how uncertain each part is. This one rule replaces the step sizes of the unit's Elo, the
   level's Elo, the lazy move of a unit with the level, and the start of a unit never answered (section 7).
5. **A wrong pick says where the player went wrong** [Pierre, 2026-11-26, REE-26: «La question se pose quelque soit
   le niveau taxonomique»]. The step where the pick parts from the key was most likely missed, the steps above it
   most likely known, the steps below not answered. Each moves by what the pick observed says of it, never by a rule
   that marks it right or wrong: a guess can land in the right branch (section 4.5). The false alarm of rule L2 goes
   to every node of the name given that the photo is not under (section 4.9). The hand-set shares of a "smaller fault" (a genus typed where a species was
   asked) become a consequence (section 7).
6. **Groupings that are not taxonomic** are levels when they nest (each thing below has one parent in them) and
   descriptors when they cross (section 4.7). A life stage or a colour phase is both: a node under its species, whose
   start is predicted by its kind.
7. **Today's scorer is the special case** with two live nodes on each path and one step (section 5.4; survey A reads
   it the same way). Its form is kept; its step sizes are not, so the numbers it gives would differ.
8. **The log cannot judge the step product yet.** Each subject is asked at one rank in practice: of 10,365 answers,
   168 are at the fish genus, 4 at the fish species and 1 at a sea slug species; none asks one photo at two depths
   and no walk-down is logged [B]. Almost every answer has one step, where both readings of F1 are the same model.
   Section 8.4 gives the measures and their gates.
9. **One level could be measured now, and it is the one the players' report points at.** The species of the photo
   shown is known on 3,785 coral answers, 44 species with 30 answers or more [B]. Whether species differ inside a
   coral genus (the spread of that level) can be put to the offline fit's test today, with no question asked at the
   species (section 8.4, J7).
10. **Expect small gains in prediction.** No comparable system models a taxonomy of any depth; the one that adds a
    single level of concepts to a global skill gained little (RMSE 0.4142 to 0.4115) [C]. The case for the tree is
    what it removes (hand-set shares, a rule per rank, three player models) and what it makes possible (a species
    under a genus), more than log-loss.
11. **For Pierre, before the second wave: F1** (section 9). Recommended: "paths add, steps multiply", built in that
    order, the sums first. Three smaller questions wait for the synthesis: one recognition tree under two name
    systems, or two trees; the rank offset of Q316 dropped; what the steps passed are worth when a coarser name is
    typed.

## 2. What was read, and how

- **Linear** (21:10 Manila): REE-395's description in full, with its "Comments, summarised" (Pierre's words of 20:54
  and 21:04); the descriptions of REE-26 and REE-28. No comment thread was opened.
- **The plan**: sections 3 to 9 and its entry for S2, on the branch `claude/ree-395-meta-study-plan` at `3df3b751`.
- **Docs**: AGENTS.md, the agent brief, rules L1 to L15 and S1 to S3; docs/LEARNING.md ("What each number measures"
  to "Per-format offsets", "Known mix-ups", "The domain-score bar", "Juveniles and colour phases", "The mimicry class",
  the fish levels from "Scientific genera" to "The global score", "Pooled statistics" to "Hierarchical photo Elo");
  docs/reference/lit-componential-difficulty.md in full; the heads and tables of the two Q316 fits
  (docs/reviews/2026-11-21-q316-offline-fit.md, 2026-11-25-q316-refit.md), of the sea slug score-tree study and of
  REE-393's design note.
- **Code** at `443d193c`: `core/ability.js` in full (`abilityOf`, `levelMove`, `eloStep`, `scoreStep`, `PART`,
  `scoreInputs`); `core/tree.js` `LEVELS`, `treeSpUnits`; `core/start.js` `playerStart`, `levelSeed`; `model.js`
  `SHARE`, `sharesNow`; the places where `rankKind` and `rankKey` are read.
- **Outside sources**, public query terms only (rules C2, C7): fifteen searches today, on tree-based item response
  models, nested logit models of multiple-choice answers, transfer of perceptual expertise by level of training,
  bi-factor and testlet models, estimation on trees, hierarchy-aware mistakes in visual recognition, hierarchical item
  priors in practice systems, variance priors and adaptive filtering. Each reference says how far it was read
  (section 10). None was read in full text today.
- **The surveys**, absent when the body was written and read before finishing, each on its PR's branch: A, the
  inventory (#1804 at `b15b8c8c`: its summary, sections 3, 4.1, 8 and 9); B, the log (#1803 at `40a623e4`, in full);
  C, comparable systems (#1802 at `97310e39`: its summary and what it says of the tree). Sections 4 to 7 were written
  without them and checked against them after; where a survey changed a statement, the text cites it.
- **Not read**: the real answer log (this study fits nothing; B's counts are B's); the other structural sub-studies'
  files; any Drive document; any other pass on this issue.
- **Not verified**: the code outside the files named above, for which A's tables are the reference; the surveys'
  figures at their source.

## 3. The inputs that touch this part, weighed

| Input | This study's reading | Where it differs, and why |
| --- | --- | --- |
| Any number of levels, never named ranks [Pierre, 2026-12-04 19:37: «Ce qu'on a besoin de modéliser, c'est un nombre arbitraire de niveaux taxonomiques»] | Agreed, and taken one step further: the model reads no depth either. A node knows its parent and nothing else | The plan's caution (a constant per depth is a named rank in disguise) is kept. One more: "the rank asked" is itself a named rank. It is replaced by the steps the alternatives require (section 4.3) |
| «un nom est un nom, pour un niveau taxonomique donné. Une photo peut représenter la même bestiole, mais le taux de réussite peut varier» [Pierre, 2026-11-26 14:53, REE-26] | Agreed: the name asked and the photo shown are separate things. The name sets the steps; the photo carries the difficulty at every step | None |
| A wrong pick across ranks «ne devrait pas être un problème spécifique d'un taxon» [Pierre, 2026-11-26, between 14:07 and 14:23, REE-26] | Agreed. The step form answers it for every depth with no rule of its own (section 4.4) | The scoring choice (what the family's bar takes) stays S5's and S6's, and Pierre's |
| Q316 as decided on 2026-11-09 [doc: lit-componential-difficulty.md, top note]: one difficulty = rank offset + family + genus + species + photo; the surprise split by uncertainty; all parts count whatever the rank asked | The sum over the path and the split are kept, generalised to any path and extended to the player's side | **The rank offset is challenged**: it is a constant per named rank. What it stood for (a finer question is harder) is carried by the steps and by how close the siblings are. Named ranks in the sum become "every node of the path" |
| Species by common name and by scientific name as «2 arbres pédagogiques indépendants» [Pierre, 2026-11-18, quoted in docs/LEARNING.md "Species by their scientific names"] | Kept for what it was said of: what opens and what is earned (S6) | **Challenged for the prediction only** [hypothesis]: telling two species apart on a photo is one skill whatever the label asked. One recognition tree, with name systems as labels on its nodes, would let an answer under one name inform the other (section 4.1) |
| The plan's guess F2: the knowledge sum stops at the node asked; the depth asked acts only through the alternatives | Agreed on the second half, sharpened on the first: the sum stops at the node of each step, which the alternatives set | Below the step node the player's side goes on (a species the player misreads inside a genus they know): that part is S3's and S4's (F3), in the same algebra |
| Every rule may be challenged [Pierre, 2026-12-04 21:04: «les agents ont le droit de tout remettre en jeu»] | Used for the rank offset, the two trees, the "never a gain" of a smaller fault and the reach of rule L9's "own answers". Listed in section 8.7 | Rules L1 and L2 are kept as aims and restated for any depth |

## 4. The formulation

### 4.1 The tree and its words

- **The tree.** A subject is a rooted tree. π(n) is the parent of node n, path(n) the nodes from the root r to n. The
  nodes are data: each names its parent, and the engine reads nothing else about where it sits. Below the finest taxon
  the tree goes on with the observation and the photo (the plan's path⁺(x); S3 owns that part).
- **Live and inert.** A node is **live** when answers bear on it directly (it is the root, it carries a question for
  some player, or it is the photo shown), or when the pooled answers have measured the spread of its level (section
  4.6). Any other node is **inert**: it has no deviation of its own, and the engine computes on the tree with it
  removed and its children hung from its parent. Inert is not a state to manage: it is what a spread of zero means.
- **The answer set.** A question offers, or accepts when typed, a set of nodes of which none sits above another, so
  that one of them at most is right for a photo. "The families", "the species of this genus" and "the units this
  player has opened", whatever their depths, are such sets. The model never needs them to be of one rank.
- **A step.** For the key a and an alternative b, v(a, b) is the deepest live node above both, and c(a, b) the next
  live node after v(a, b) on the way to a. c(a, b) is the **step** where a parts from b: to prefer a to b on this photo, the player
  must tell c(a, b) from its sibling that leads to b. The steps of a question are the distinct c(a, b) over its
  alternatives, c₁ to c_m from the root down. K_i is the number of choices still possible at step i: the key and the
  alternatives that part from it at step i or lower.
- **Name systems** [hypothesis]. A name system (common names, scientific names) labels some nodes of the one
  recognition tree. Today each is a tree of its own: a species by its common name hangs from its family, by its
  scientific name from its genus [code: `LEVELS`]. Under one tree, a common-name question whose alternatives are in
  another genus has a genus step, though no genus is named. What knowing a label adds is the name form's effect, S5's.

### 4.2 Two sums along paths

    Θ_p(c) = Σ_{n ∈ path(c)} δ_p(n)          what player p knows at step node c
    B(x)   = Σ_{n ∈ path⁺(x)} β_n            how hard photo x is to read, at any step

- **δ_p(n)** is how much better or worse p is at n than at its parent. The root's δ_p(r) is the global level. For
  every other node it is centred on 0 across players, so that "everyone is weak here" is the node's difficulty and
  never the players' (the condition of Q136; testlet models) [doc: lit-componential-difficulty.md §6].
- **β_n** is how much harder the photos under n are than those under its parent. Its start is what the node's
  descriptors predict, 0 without any (the plan's ωᵀz, extended from the photo to every node; S3).
- **Both are drawn around the parent**: δ_p(n) with spread τ_{π(n)}, β_n with spread σ_{π(n)}, one spread shared by
  the children of a node. This is the nested random-item model on the pooled side and the bi-factor or testlet model
  on the player's side, at any depth [doc: lit-componential-difficulty.md §3; Rijmen 2010, search: the testlet and the
  second-order models are restricted bi-factor models]. In one practice system, a prior over item difficulties by
  item group predicted best among the models compared, with one level of grouping (Wilson et al. 2016 [search]).
- **The pooled sum always runs down to the photo**: a species that looks unlike its family is hard at the family step
  too [Q316, decided by Pierre on 2026-11-09: the note's §8 point 1, "do the genus and species components also count
  when the question is asked at family rank?", answered yes].
- **The player's sum stops at the step node.** What p's history adds below it (with a species under the genus asked,
  with this specimen, with this photo) is the plan's m_p, which F3 proposes to write as the same kind of sum from the
  step node down to the photo. The report that opened REE-395 is such a case: players sure of the genus, wrong on one
  of its species. S3 and S4 own it; this study only notes that the algebra is the same.

For step i of a question on photo x:

    η_i = Θ_p(c_i) − B(x) − κ_p(c_i) + m_p(x) + φ_f          s_i = σ(η_i)

κ_p(c_i) is how close c_i is to the sibling branches that hold alternatives (S5), m_p and φ_f as in the plan. The
recall R after a break multiplies s_i as it multiplies σ today (S4).

### 4.3 What a question asks: its steps (F2)

- A family among families: one step, the family.
- A species among species of its genus: one step, the species.
- A species among species of three other families: one step, the family. The question is a family question asked with
  species names.
- A species among one species of its genus, one of another genus of its family and one of another family: three steps.
- A name typed: every live node of the path down to it, since every name of the answer set was possible.
- A walk down the tree (REE-362): the same steps, answered one at a time.

The finer question is harder for two reasons, and neither is a rank: it has more steps, and siblings are closer at its
lower steps (κ). Whether siblings are in fact closer lower down is the data's to say, node by node. The published
figure that two plausible choices among four are right 87% of the time where the app expected 74% [doc:
docs/LEARNING.md "Per-format offsets"] is what this form expects when the two other choices fall at an upper step the
player passes easily; it is not a proof of it (F5 is S5's).

### 4.4 The outcome: steps multiply (F1)

W_i is the chance that step i is the first one the player does not know:

    W_i = (1 − s_i) · ∏_{j<i} s_j     for i = 1 … m          W_{m+1} = ∏_{j ≤ m} s_j     (every step known)

    P(right)                           = W_{m+1} + Σ_{i ≤ m} W_i / K_i
    P(pick b, which parts at step i)   = Σ_{l ≤ i} W_l / K_l

- **What it assumes** [hypothesis; the response function is S5's]: a player who does not know a step picks evenly
  among the choices still possible there. Knowing the family leaves fewer names to guess from, so the guess rate is
  no longer one number in front: it follows from the alternatives, step by step.
- **With one step it is today's model**: P = s + (1 − s)/K, the plan's G + (1 − G)·σ(η) with G = 1/K.
- **Typed**: the K_i are large, so P ≈ ∏ s_i.
- **Where it comes from.** Models whose answer categories form a tree, each node a logistic step, are a family of
  their own (Tutz's sequential model [repo]; De Boeck and Partchev 2012 [search]; Jeon and De Boeck 2016 [search]).
  For multiple-choice answers, nested logit models take the wrong option picked as information without changing the
  curve of the right answer (Suh and Bolt 2010 [search]). In choice theory the nested logit is the form consistent
  with alternatives that resemble each other in groups, with no claim that people decide in sequence (McFadden 1978
  [search]). In visual recognition by machines, the depth of the deepest common ancestor is the usual measure of how
  bad a wrong class is (Bertinetto et al. 2020 [search]). None of these is a species-identification trainer for
  people, and none of the sixteen systems of survey C models a taxonomy of any depth [C]: putting them together stays
  ours to validate, as the Q316 note already said of its part.
- **What it is not.** It does not say that an expert walks down the tree. An expert names at the fine level as fast as
  at the coarse one (Tanaka and Taylor 1991 [repo]); for them the upper steps are near 1 and the product is the last
  step. The product is a statement about evidence, not about the order of thought.

**The other reading of F1**, one sum at the node asked (the plan's skeleton with one judgement; Q316 as decided):

    P(right) = G + (1 − G) · σ( Θ_p(a) − B(x) − κ_p(a, A⁻) + m_p(x) + φ_f )

It is the one-step case of the form above, and its approximation when the lowest step is by far the weakest. It
cannot say which step failed, so a wrong pick across branches needs a rule of its own (REE-26), a coarser name typed
needs set shares (`PART`), and a finer question needs a term for its depth. Section 9 puts the choice to Pierre.

### 4.5 One answer, one surprise per step

- **What an answer says.** A right answer: every step known, or guessed. A pick of b: the steps above where b parts
  were known, or guessed past; that step or one above it was not. A coarser name typed (a genus where a species was
  asked): the steps down to it known, the next one not attempted. "I don't know": some step unknown, the model's best
  guess of which.
- **No step is marked right or wrong by rule.** What moves a step is the likelihood of the response observed (the
  formulas of section 4.4), and with a guess that likelihood mixes several stories. A pick inside the right family
  does not prove the family step: the player may have missed it and guessed into the right branch. In the fish
  example of section 5.2, the chance of picking the congener is (1 − s_f)/4 + s_f·(1 − s_g)/3 + s_f·s_g·(1 − s_s)/2,
  and its slope in s_f is −1/4 + (1 − s_g)/3 + s_g·(1 − s_s)/2. When the genus and species steps were near certain
  (0.99 each) the slope is negative, about −0.24: the likeliest story left for such a pick includes a miss at the
  family, so the family estimate goes down a little. When the species step was weak (s_g = 0.9, s_s = 0.3) it is
  positive, about +0.10. For a name typed there is almost no guess, and "known down to the name typed" holds.
- **The rule** [hypothesis; the pooled side decided as Q316 on 2026-11-09]. Each step is one observation of η_i. Its
  surprise g_i is the slope in η_i of the log-likelihood of the response observed. Its information h_i is the Fisher
  information of η_i, the sum over the possible responses o of (∂P_o/∂η_i)² / P_o, which is never negative. Every
  part of η_i, on both sides, keeps a mean and a variance, and moves by its variance times g_i, damped by
  1 + V_i·h_i, V_i the sum of the variances of the parts of η_i. This is the rule of lit-componential-difficulty.md
  §5 (TrueSkill and the simplified Kalman filter of Szczecinski and Tihon 2023 [repo]), taken step by step from the
  root down. With one step and the guess rate 1/K, the surprise is that note's a·d and the information its h (the
  one `core.js` `infoAt` computes): its formulas unchanged.
- **Why not the information read from the one response observed** (minus the second derivative of its
  log-likelihood). With a guess floor it can be negative: for a right answer among four choices by a player with a
  chance of 0.1 of knowing, it is about −0.12, and the damping 1 + V·h would fall towards 0 and change sign as V
  grows. The Fisher information cannot, which is why the note uses it and why it is kept for several steps.
- **Both sides share one V.** The app moves the player and reads the pooled parts with their variances; the sheet
  moves both. An answer on a photo nobody has rated moves the player less, and an answer by a player nobody knows yet
  moves the photo less, with no number of their own (today: `PHOTO_W.N` on the sheet, nothing in the app).
- **A unit leans on the level by itself.** For a tree whose parts are normal, the exact estimate of a node is a blend
  of what its own branch has shown and of what its parent is estimated to be from everything else, weighted by how
  much each is known (the two-sweep estimation on trees: Chou, Willsky and Benveniste 1994 [search]; Pearl 1988
  [memory]):

      Θ̂_p(n) = w_n · (the evidence of n's own branch) + (1 − w_n) · Θ̂_p(π(n)),     w_n = J_n / (J_n + 1/τ²)

  J_n is the information the answers on n's branch hold. Today's `levelMove` has this very shape, with 1 − w_n =
  1 / (1 + answers / `ELO.n`) [code]. So `ELO.n` is 1 / (h·τ²) in disguise. As an illustration only, with the
  information of about 0.15 per answer that the Q316 note uses, 15 stands for a spread τ of about 0.67, where the
  refit of 2026-11-25 measured about 0.9 on the corals, which would read as about 8 [doc; arithmetic, not a proposal].
  A filter that keeps one variance per part and no link between them drops this blend; the reference model keeps it.
- **Knowledge moves with answers only** [rule L1, kept]. Before an answer at a node, the variance of its part grows by
  a process noise q, on the answer clock, never on the calendar. Without q the filter would stop listening after many
  answers. q is not set: it is adjusted so that the filter's surprises are as large as it expects them to be
  (innovation-based adaptive filtering: Mehra 1970 [search]; the volatility of Glicko-2 [repo] is the same idea, and
  today's `s.vr` a hand-tuned form of it). A break changes nothing here: the comeback's R is S4's.
- **Two readings of one state.** The **prediction** of a node uses everything: its branch, its parent, the root. The
  **proof** of a node uses its own branch only, against a sceptical start: it is what the domain-score bar is today
  ("their own answers on that unit": rule L9). The blend above keeps the two apart by construction, so rule L9's
  aim needs no exception. Whether answers under a node (its species) count as its own proof is S6's. Today these are
  three player models with their own priors and steps (the app's Elo, the bar's posterior, the sheet's player chain)
  [A, section 3]; here they are one state, read two ways and replayed by the sheet.
- **One uncertainty, read wherever it is needed.** `ELO.n` serves today as the Elo's uncertainty, as the unit's share
  of the level's move and as the draw's certainty [A, section 9]. All three would read the node's variance.
- **Under adaptive selection** online ratings spread and drift (Bolsinova et al. 2025 [repo]). The remedy the Q316
  note gives holds for any depth: an offline refit at each milestone, served as the starting means and spreads.

### 4.6 Spreads, with no constant per depth

The numbers of this part are spreads: τ_u (how far players differ among the children of u) and σ_u (how far those
children differ in difficulty). The plan asks for them without a constant per depth.

- **Rule.** The spread among the children of u starts at the spread among u and its siblings, and moves away only by
  what the pooled answers show:

      log τ_u = log τ_{π(u)} + log ρ + ε_u,     ε_u ~ N(0, ψ²)          (σ alike)

  ρ (do spreads shrink or grow one level down) and ψ (how much a node's children differ from that) are estimated from
  the pooled answers. Before data ρ = 1 and ψ = 0: every live level takes the spread of the nearest measured level
  above it. Modelling a spread itself as a random effect is established (Hedeker, Mermelstein and Demirtas 2008
  [search]); the prior of a spread with few groups is Gelman's 2006 question [search; REE-393's note uses it too].
- **Inert until asked or measured.** A level that carries no question keeps a spread of 0 until the offline fit
  measures it above 0 with its acceptance test (the protocol of the Q316 fits [doc]).
- **The fallback of the plan's third caution has two parts.** An inert level is absent. A live node with few answers
  stays near its parent, by shrinkage. On today's content, with nothing new measured, the live nodes are the root,
  the units the game asks and the photo. For the corals that is exactly today's two levels on each side. For the fish
  and the sea slugs it is the units already asked at each level, now summed along the path as Q316 decided, each
  near 0 while its answers are few.
- **A new subject** takes its first spreads from the subjects that have measured theirs: the subjects' roots are
  siblings too. It is a borrowed estimate, labelled so until its own answers reach their gate.
- **What is measured today** [doc: 2026-11-25-q316-refit.md]: the coral genus spread (0.83, 95% 0.61 to 1.12), the
  corals' player-by-genus spread (about 0.9, by the sampler); the fish family spread in the first fit (0.84) and not
  in the refit (cut by its clock); nothing for the fish genera and species, the photos, or the sea slugs. So ρ and ψ
  are far from estimable, and stay at 1 and 0.
- **What the log holds for it** [B]: a coral genus has 152 answers from 11 devices at the median, a fish family 28
  from 4, a fish genus 7, a sea slug genus 6 from 1; a coral photo 4 answers, a fish photo 1. Below the unit asked,
  the species of the photo is known on 58% of coral answers (131 species, 44 with 30 answers or more) and on every
  fish answer (550 species, 5 answers at the median). So the corals' species level is the first unasked level whose
  spread could be tested; the fish's species and every photo level rest on their parents and their descriptors.
- **A hole in the plan's three classes** [hypothesis]. For a mean, "0 before any data" is neutral. For a spread it is
  not: 0 says the children are their parent, a very large value says they are unrelated, and the first live level
  under the root needs a real value on the first day. The same holds for q. This study's answer: such a number is
  estimated, and before its own estimate exists it is borrowed from the nearest place that has one (the level above,
  another subject), never set. The very first value of the very first subject is history: the corals' are measured.

### 4.7 Groupings that are not taxonomic

**The test.** A grouping is a **level** of the tree when it nests: each node below has exactly one parent in it. It
is a **descriptor** when it crosses: a node may fall in several of its groups, or the grouping cuts across branches. A
level need not be asked; unasked and unmeasured it is inert, so declaring one costs nothing. A descriptor predicts the
start of a β (S3) or the closeness of a pair (S5), and its effect is itself an estimated part.

| Grouping today | Nests? | Reading |
| --- | --- | --- |
| The fish's identification groups of the regional key [rule S3: every family attaches to one] | Yes | A level above the family, inert until measured |
| The sea slugs' families and taxonomic groups (structure only, never asked) [doc] | Yes | Levels above the genus, inert until measured |
| The corals' lecture groups | To check in the data | A level above the genus if each genus has one |
| The corals' growth forms (a genus may have several) | No | A descriptor of the colony or the photo; today it also says which choices are plausible, which is κ's part |
| The circles, commonness | No (not about what things look like) | A descriptor of a node, read by the path and the objective, not by the prediction |
| Juveniles, sexes, colour phases [doc: "Juveniles and colour phases"] | Both | A node under its species (a slice of its photos), whose β starts from its kind's effect; the kind's effect is shared across species |
| Declared look-alikes, the mimicry class, confusion groups | No (pairs across branches) | Closeness of pairs: κ, S5 |
| The region a photo was taken in | No | A descriptor of the observation, S3 |

A species never named in the game (the corals' species, which the report of 18:35 points at) is a node like any
other: inert until S3's content side names it on observations, live once its spread is measured or it is asked.

### 4.8 A node never asked, the root, several subjects

- **A node this player has never answered** has δ_p(n) = 0 with its level's spread: its prediction is its parent's,
  with a wide uncertainty, so its first answers weigh much. This is `from` and `playerStart`, without `START.W`: how
  much of the parent carries over is the blend of section 4.5, not a set share.
- **Does all of the parent carry over?** Training to sort birds at the species level transferred to new birds and new
  species better than training at the family level (Tanaka, Curran and Sheinberg 2005 [search]). So knowing a family
  may say less
  about its genera than the plain sum assumes. The first refinement, if the log shows it (section 8.4, J2), is a
  carry-over λ below 1, estimated, 1 before data. It is left out of the core on purpose [rule L11].
- **A node no question ever names** pools its children when its spread is measured, and is inert otherwise.
- **The root** is the global level: the part every answer of the subject informs. Its start is what the first-launch
  answer predicts [rule L10], which becomes an estimated number: the mean level of the players who gave that answer,
  0 before data.
- **Several subjects.** The same algebra would hang the subjects' roots from one more node (a strong coral player
  starting the fish a little higher). Today subjects are unrelated, and they stay so here: that link is a level whose
  spread nobody has measured.

### 4.9 The false alarm of rule L2, at any depth

Naming b on a photo of a [rule L2, its aim kept]:

- **On a's side**: the abilities that move are on a's path only, each by the likelihood of the pick (section 4.5).
  c(a, b) is the step most likely missed and the steps above it most likely known; none is marked right or wrong by
  rule, since a guess can land in the right branch.
- **On b's side**: every node of path(b) below v(a, b) was named for a photo that is not under it. Each takes a false
  alarm in its proof (its bar), none in its ability. The nodes above v(a, b) take none: the name given is under
  them, and so is the photo. This is a fact about the name, not a claim about what the player knew.
- **The pair**: the confusion is recorded where the two paths part, on the siblings c(a, b) and c(b, a), and on the
  pair (a, b) itself as a deviation from it (S5).
- **Nothing named, nothing alarmed**: a tap on a photo or a "same or different" names no node [rule L2's clarification
  of 2026-12-01], whatever the depth.

Evaluations of hierarchical classifiers count a wrong class that shares ancestors with the true one as partly right in
the same way (Silla and Freitas 2011 [memory]). Today's denominators are kept per named rank (`rankKey`); they become
"the questions whose answer set held this node or a node under it".

## 5. Checked by hand on three trees, and on today's scorer

Symbols only: no value is fitted or proposed.

### 5.1 The corals: one level of taxa

path⁺(x) = root, [lecture group, inert], genus g, [species, inert], colony o, photo x. Every question has one step,
the genus, whatever its alternatives, because every genus hangs from the root:

    P = s + (1 − s)/K,     η = δ_p(r) + δ_p(g) − (β_g + β_o + β_x) − κ + m + φ

This is today's form, with the colony added by S3. The two readings of F1 are one model here. If S3 makes a species
live under a genus, β gains a term and the step stays the genus: an atypical species is then hard at the genus step
for everyone, and what one player misreads in it sits below the step node (section 4.2). The log already names the
species on 3,785 coral answers [B], and two laboratory results say the same of other domains: a category whose
members do not look alike was learned better by its sub-types, and learners shown a genus of unlike species assumed
one look for it [C: Nosofsky et al. 2017 and Johns et al. 2015, as C read them].

### 5.2 The fish: three levels of taxa, two name systems

path⁺(x) = root, [key group, inert], family f, genus g, species s, [variant], observation o, photo x.

- **Family among four families**: one step, f. η = δ_p(r) + δ_p(f) − (β_f + β_g + β_s + β_o + β_x) − … β_o is inert.
  β_g and β_s are live where the game asks genera and species, and stay near 0 while their answers are few: it is
  then today's family question.
- **Species by scientific name, among a congener, a species of another genus of the family and a species of another
  family**: steps f, g, s with K = 4, 3, 2:

      P(right) = s_f·s_g·s_s + (1 − s_f)/4 + s_f·(1 − s_g)/3 + s_f·s_g·(1 − s_s)/2

  The four outcomes sum to 1 (checked by hand). Picking the other family's species says most about the family step;
  picking the congener says the family and the genus were more likely known than not, and how much each estimate
  moves, and which way, follows from the likelihood (section 4.5).
- **The same species typed**: P ≈ s_f·s_g·s_s. The genus alone typed: the family and genus steps known, the species
  step not attempted. Today that answer is a quarter of a miss on the species unit [code: `PART.g`].
- **Species by common name among species of its family**: a genus step when an alternative is of another genus, a
  species step when one is a congener. Today the unit hangs from the family and holds one ability.

### 5.3 The sea slugs: two levels asked, two above them never asked

path⁺(x) = root, [taxonomic group, inert], [family, inert], genus g, species s, observation o, photo x. A genus among
genera: one step, as today. A species among its congeners: one step, with Θ_p(s) = δ_p(r) + δ_p(g) + δ_p(s). If the
families' spread is one day measured, two genera of one family part at the family and two of different families at
the root, with no change of code: only the tree the engine computes on has one more live level.

### 5.4 Today's scorer as the special case

| Today [code; doc] | In this model |
| --- | --- |
| P = 1/k + (1 − 1/k)·R·σ(th − dm), k plausible choices | One step, K = k |
| `P[unit].th`, read through `abilityOf` | Θ_p(unit) = δ_p(r) + δ_p(unit) for a unit that hangs from the root (a coral genus, a fish family). A fish species' path also holds its family and genus: today they give its start and nothing after |
| `P['~level'].th` | δ_p(r) |
| `levelMove`, `s.lt`, "One surprise, counted once" | The blend of section 4.5 and the split of one surprise between the root and the unit |
| `playerStart`, `START`; `from` for a species | A node never answered predicts as its parent |
| The unit's offset `gd` plus the photo's residual; the app swaps in the offset of the unit asked | B(x) with two live nodes; no swap is needed once the sum runs over the photo's own path |
| `confTerm`, the most over the choices | κ at the one step |
| `plausibleK` | The K_i of the steps, when what makes a choice implausible is a branch of the tree; κ otherwise |
| `rankKind`, `rankKey` | The answer set |

**Where it is not equal.** Today each of the two Elo steps takes the whole surprise with its own step size, and the
unit's reading leaves out the level's move on that same answer. Here the surprise is shared once, by variances. The
form is the special case; the numbers differ. A build would pin the variances to imitate today's step sizes for its
parity test, as Q316 required of the pooled side, and say so.

## 6. What it costs, and what is core

- **Core** [rule L11]: path sums over live nodes on both sides; the split of each surprise by variance; the product
  over steps for the questions that have several.
- **Inert until the log asks for them**: the drift of spreads (ρ, ψ), the carry-over λ, the unasked levels, the link
  between subjects, a name-form part per player, a photo difficulty that differs by step (F9, S3).
- **Per answer** the work is one pass over the steps, each over a path: a few dozen additions on the deepest tree.
  The state is a mean and a variance per node answered, updated in place (the direction of REE-265). A change of what
  a record holds is a data format other code follows: it waits for Pierre at build time [AGENTS.md "Working mode"].

## 7. What today's parts become

| Today | Becomes | Class (plan §4) |
| --- | --- | --- |
| `LEVELS` (family, genus, cn, sci, each with its parent level) [code] | Data: each node names its parent. The rank stays a label for display and for the log, read by no formula | Structural |
| `from` | The prior of a node around its parent, kept coupled after the first answer | Structural |
| `levelMove`, `s.lt` | The blend and the one split (section 4.5) | Structural |
| `START = {W, N, LO, HI}` | W and N: the blend. LO and HI: gone, the prior bounds the start | Legacy, removed |
| `ELO = {kmax, kmin, n, vr, vg}` | The spreads τ, the process noise q | Estimated |
| The first-launch levels (`CHOICE`: 0, 0.5, 1.25 [A, Table 1]) | The mean level of the players who gave each answer, 0 before data | Estimated |
| `ELO.lo`, `ELO.hi` | Numerical guards at most, outside the model | Legacy |
| The sheet's `PLAYER0`, 0.6 / (1 + n/40), `GENUS_K`, 0.8, the two dampings of 10, `PHOTO_W.N`; the app's `PDIFF.W` | One variance per part (already the direction of Q316) | Estimated |
| Q316's b_F + b_G + b_S + b_I | β_n over path⁺(x), any depth | Estimated |
| Q316's rank offset r_rank | Gone: the steps, and κ per node | Removed (a named rank) |
| Q316's sibling term c_G | The closeness of a node to its siblings, κ at its step (S5) | Estimated |
| Q136's centring | Kept: every δ below the root is centred on 0 across players | Structural |
| `PART = {cn: 0.5, g: 0.25}` | `g`: the steps passed and the step not attempted (section 4.5). `cn`: the name form, S5 | `g` structural; `cn` S5's |
| `rankKey` in the false-alarm counts | The answer set (section 4.9) | Structural |
| `DOM.TAU`, `DOM.Q` | σ at the photo's level; q | Estimated |
| `SHARE`, `LV_AT`, the group of four | S6's | Not this study's |

`PART.g` needs a word. Under steps, a genus typed for a species is a miss at the species node and right answers at the
family and the genus (a typed name leaves almost no guess, so here the steps above are known, not merely likely). The design Pierre chose for a smaller fault (Q394, 2026-11-17: "A") makes it a weighed-down
miss, "never a gain" in docs/LEARNING.md's words. Those words are about the unit asked, which does take its miss here;
whether the nodes above may gain from it is his to say (section 9).

## 8. The closing lists

### 8.1 What this study assumes of the others

- **S3**: the observation and the photo continue the same path with the same algebra; descriptors give the start of a
  β at any node; a variant is a node. If F9 splits a photo's difficulty in two parts, B(x) may differ by step, and
  section 4.2's "at any step" becomes the default it falls back to.
- **S4**: m_p and R enter each step as written; the player's side below the step node (F3) takes the same form of sum.
  What an answer teaches, beyond what it reveals, is a drift of the mean that this study leaves at 0.
- **S5**: owns the response function inside a step (here: know, or pick evenly among what is left), κ on sibling
  pairs, the name form, and what is not tree-shaped in the closeness of alternatives. It may replace the function
  without touching the steps, the sums or the split.
- **S6**: reads the proof of a node (section 4.5) for bars and exams; the set of nodes a player may be asked is an
  answer set that moves down the tree as they progress [hypothesis, offered to S6].
- **S1 and S7**: read the prediction with its variance. Nothing here depends on the form of the objective.
- **A**: its Table 1 is the reference for every number; section 7 lists only those of this part. A names the places
  where a rank or a subject is written into the engine [A, section 9]: of those, `LEVELS`, `rankKey` and `from` are
  this study's; the rare cap on "the subject's unit rank" is S6's and S7's, the per-subject calibration and offsets
  S3's and S5's.
- **B**: its counts are used as given. One count is missing for J1: among the 173 answers below the unit rank, how
  many had alternatives in two branches. The Offered column (2,551 rows [B]) would say.
- **C**: nothing here rests on a system C describes; C's two laboratory leads (training by sub-type, one look assumed
  per genus) are S3's to weigh, and agree with making a species a node under its genus.

### 8.2 The numbers of this part, by class

- **Structural**: the parent of each node (data); the mean 0 of every deviation below the root; the K_i, from the
  alternatives; ρ = 1, ψ = 0, λ = 1 and a spread of 0 for an unasked level, before data; the split rule.
- **Estimated**, pooled, with shrinkage and their own spread: every β_n and δ_p(n); the spreads τ and σ of each live
  level; ρ, ψ and λ; q, from the filter's own surprises; the root's start by first-launch answer. Borrowed from the
  nearest estimate while their own is missing (section 4.6).
- **Declared** (Pierre's): which groupings the content declares as levels; whether a name system is a tree of its own
  for the path; what counts as a node's own proof (rule L9, S6).
- **Legacy that goes**: section 7's table.

### 8.3 What each open issue of this part becomes

- **REE-28** (one engine, "later, corals as a tree"): every subject is a tree by construction, the corals' of one
  level. `LEVELS` and the `flat` case become data.
- **REE-26** (a wrong pick across ranks): the step likelihood says what the pick proves about each node, and section
  4.9 where the false alarm goes. What the bars take stays S5's, S6's and Pierre's.
- **Q316 and Q136** (ROADMAP "Engine coherence review"): the pooled half of this model, already decided in direction;
  the rank offset goes; the sibling term is κ.
- **REE-362** (compound formats): a walk down the tree is this model's steps answered one at a time; the link and step
  weights are S5's to restate.
- **REE-55, REE-393** (offsets): the typed offset and the "2 plausible choices" offset may partly be steps; S5 says.
- **REE-191** (pace, finer ranks): a finer node predicts from its parent with wide uncertainty, so a strong player's
  first answers there count much. The pace itself is S6's and S1's.
- **REE-265** (the state kept incrementally): the state here is incremental by construction.

### 8.4 How the real log could judge each choice

Players as the unit, next-answer log-loss scored before the answer moves anything, one player left out in turn, a
sign-flip test over players [rules L11, L12]. Where no gate is proposed, the default of rule L11 applies: about 1,500
answers of the kind named, from at least 5 players with at least 100 each. The log holds 17 devices since the device
was logged, 12 of them with 100 answers or more, and a device is not always a player [B].

| # | Choice | What is compared | On which answers | Today |
| --- | --- | --- | --- | --- |
| J1 | Steps multiply (F1) | The step form against one logistic at the node asked: log-loss of right or wrong, and of which alternative was picked | Answers whose alternatives part from the key at two live levels or more; walk-down answers once REE-362 logs them | Cannot tell: 173 answers below the unit rank in all, fewer with two steps, no walk-down, no photo asked at two depths [B]. The log already holds what is needed (the choices offered and the name given), given the tree as it was |
| J2 | A node predicts from its parent, and stays coupled | The coupled sum against a copied start (today), and against a carry-over λ below 1 | The first answers of each player on a newly opened unit that has a parent unit | Cannot tell: 16 fish genera with 168 answers in all, 4 species answers [B]; the corals have no such unit |
| J3 | β over the photo's own path | Q316's four declared arms, primary already declared there: fish answers on photos with fewer than 3 earlier answers | As declared in lit-componential-difficulty.md §7 | "The measure cannot tell" on 2026-11-21 and 11-25 [doc] |
| J4 | The split by variance on the player's side | Calibration and log-loss overall, by level band and by format, against today's step sizes | Every scored answer; a replay, since the draw is unchanged | Feasible at build time on the corals, with the variances of the Q316 fits; not done here (no fit in this study) |
| J5 | One recognition tree under two name systems | Does a player's record on a species under one name predict their answers under the other, beyond its genus and the root? | Players with answers on the same species under both names | Not estimable: 4 fish answers at the species, and 70 answers with common names shown against 2,457 scientific [B] |
| J6 | Spreads that follow the tree (ρ, ψ) | The spreads of each level with their intervals | Needs two measured levels in one subject | Far: one level measured per subject at most |
| J7 | An unasked level earns its place | Its spread's acceptance test in the offline fit | Pooled, per subject | Feasible now for one level: the corals' species under their genus (44 species with 30 answers or more [B]). Not run: this study fits nothing. The fish's key groups and the sea slugs' families: a later gate |

The Q316 note's caution holds for all of them: with about 0.15 of information per answer, a part with a spread of 0.8
weighs as much as its prior after roughly ten answers of its own, and one with 0.3 after roughly seventy-five [doc:
lit-componential-difficulty.md §4, same arithmetic].

### 8.5 What stays a hypothesis

- That steps multiply, and that a player who does not know a step picks evenly among what is left.
- That one path sum serves every step above a photo (no difficulty by step).
- That a child's ability is centred on its parent's (λ = 1), against Tanaka, Curran and Sheinberg's result.
- That the spread of a level starts at the spread of the level above (ρ = 1).
- That recognition is one tree under several name systems.
- That the approximations hold up: one variance per part, steps taken one after the other, a logistic read as a
  normal observation; and that an offline refit is enough against the drift under adaptive selection.
- That q can be read from the filter's own surprises with the answers one player gives.
- That no published system does this for a taxonomy and people: none was found here, and survey C found none among
  sixteen systems [C], which is not proof.
- That the tree is worth its cost in prediction: the nearest published case gained little [C], and the Q316 note
  said the same of Q136. Its case rests on what it removes and allows.

### 8.6 Where it breaks the plan's notation

- G_q is no longer one number in front of the product: the guess enters at each step (section 4.4). With one step the
  two are equal.
- The plan's first sum is over path(a_j), a_j the true branch of a judgement. Here a judgement is a step and the sum
  is over path(c_i): the same thing once "the true branch" is read as c_i.
- τ and σ are indexed by the parent whose children they spread, not by a level.
- "Live", "inert", "step", "answer set" and K_i are added.

### 8.7 Rules and decisions this study challenges

- The rank offset of Q316 (2026-11-09): dropped as a constant per named rank.
- Two independent trees for the two name systems (2026-11-18): one tree for the prediction, his decision untouched for
  the path.
- A smaller fault as "never a gain" (docs/LEARNING.md's words for the design of Q394, 2026-11-17): kept for the unit
  asked, open for the nodes above it.
- Rule L9's "own answers on that unit only": kept as the proof reading; whether a node's descendants are "its own" is
  open (S6).

Rules L1 and L2 are kept and restated for any depth (sections 4.5 and 4.9). Nothing changes in the app before Pierre
decides at the synthesis [Pierre, 2026-12-04 21:04].

## 9. Questions for Pierre

Under Rule 0 they wait in the issue's Decisions view.

1. **F1, before the second wave: how the tree enters the outcome of a question.**
   - (a) **Paths add, steps multiply.** The reference model is section 4. A wrong pick, a coarser name typed, a walk
     down the tree and a typed species need no rule of their own. It costs a scorer with one more loop, and it cannot
     be judged on the log yet (J1).
   - (b) **One sum at the node asked** (the plan's skeleton with one judgement). Simpler to state. It needs a term for
     how fine the question is (per node, never per rank), a separate rule for a wrong pick across branches (REE-26),
     and declared shares for a smaller fault.
   - **Recommended: (a) as the reference, built in the order that makes the choice cheap.** The two are the same
     model on every question with one step, which is every coral question and almost every answer logged so far. The
     path sums and the split come first and serve both; the product arrives with the first format that has several
     steps (REE-26, REE-362, the typed species).
   - **What changes for the second wave under (b)**: S6 and S7 read one chance per question either way; S5 keeps the
     guess rate as one number and writes the wrong pick's rule itself.
2. **At the synthesis: one recognition tree under two name systems, or two trees, for the prediction?** Recommended:
   one tree, the path's two trees kept as you decided on 2026-11-18. The log cannot say yet (J5).
3. **At the synthesis: the rank offset of Q316 is dropped** in favour of steps and of the closeness of siblings.
   Recommended: yes; it is the one named rank left in the formula you decided on 2026-11-09.
4. **At the synthesis: a genus typed where a species was asked.** (a) The species takes its miss and the family and
   the genus take right answers, as the steps say. (b) The species takes its miss and nothing above moves (today's
   "never a gain", read for every node). Recommended: (a), with S5's and S6's view of what the bars take.

## 10. References

How far each was read today is in brackets. "Search": a search summary or an abstract only.

- Bertinetto, L., et al. (2020). Making better mistakes: leveraging class hierarchies with deep networks. *CVPR
  2020*. https://arxiv.org/abs/1912.09393 [search]
- Chou, K. C., Willsky, A. S., & Benveniste, A. (1994). Multiscale recursive estimation, data fusion, and
  regularization. *IEEE Transactions on Automatic Control* 39(3), 464-478. https://doi.org/10.1109/9.280746 [search]
- De Boeck, P., & Partchev, I. (2012). IRTrees: tree-based item response models of the GLMM family. *Journal of
  Statistical Software* 48, code snippet 1. https://www.jstatsoft.org/v48/c01 [search]
- Gelman, A. (2006). Prior distributions for variance parameters in hierarchical models. *Bayesian Analysis* 1(3),
  515-534. https://doi.org/10.1214/06-BA117A [search]
- Hedeker, D., Mermelstein, R. J., & Demirtas, H. (2008). An application of a mixed-effects location scale model for
  analysis of ecological momentary assessment data. *Biometrics* 64(2), 627-634.
  https://doi.org/10.1111/j.1541-0420.2007.00924.x [search]
- Jeon, M., & De Boeck, P. (2016). A generalized item response tree model for psychological assessments. *Behavior
  Research Methods* 48(3), 1070-1085. https://doi.org/10.3758/s13428-015-0631-y [search]
- McFadden, D. (1978). Modelling the choice of residential location. [search: secondary descriptions of the nested
  logit and its derivation; the volume it appeared in was not verified]
- Mehra, R. K. (1970). On the identification of variances and adaptive Kalman filtering. *IEEE Transactions on
  Automatic Control*. https://doi.org/10.1109/TAC.1970.1099422 [search; later work disputes its conditions]
- Rijmen, F. (2010). Formal relations and an empirical comparison among the bi-factor, the testlet, and a second-order
  multidimensional IRT model. *Journal of Educational Measurement* 47(3), 361-372. [search]
- Suh, Y., & Bolt, D. M. (2010). Nested logit models for multiple-choice item response data. *Psychometrika* 75(3),
  454-473. [search]
- Tanaka, J. W., Curran, T., & Sheinberg, D. L. (2005). The training and transfer of real-world perceptual expertise.
  *Psychological Science* 16(2). [search]
- Wilson, K. H., Karklin, Y., Han, B., & Ekanadham, C. (2016). Back to the basics: Bayesian extensions of IRT
  outperform neural networks for proficiency estimation. *EDM 2016*. https://arxiv.org/abs/1604.02336 [search: a
  practice system in which a prior over item difficulties by item group predicted best; one level of grouping]
- From memory, to verify by whoever relies on them: Pearl, J. (1988), *Probabilistic Reasoning in Intelligent
  Systems* (exact inference on trees); Silla, C. N., & Freitas, A. A. (2011), a survey of hierarchical classification,
  *Data Mining and Knowledge Discovery* 22.
- In the repository's notes, with their own status there: docs/reference/lit-componential-difficulty.md (Tutz 1990;
  Tanaka and Taylor 1991; Szczecinski and Tihon 2023; Bolsinova et al. 2025; the testlet, nested-item and hierarchical
  Elo sources); docs/LEARNING.md "Research we rely on" (Glicko-2); docs/reviews/2026-11-21-q316-offline-fit.md and
  2026-11-25-q316-refit.md (the measured spreads and counts); docs/reviews/2026-12-04-seaslug-score-tree-study.md (the
  sea slugs' and the fish's tree sizes).
