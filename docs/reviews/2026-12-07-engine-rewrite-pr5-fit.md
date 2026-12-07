# Engine rewrite, PR 5: the offline fit, coarse first (2026-12-07)

**Status: a study with an offline tool (Part of REE-395).** Nothing here is served: no score, draw, progress or sheet tab
changes, and no file the game or the sheet loads reads the fitted parameters. It is PR 5 of the ordered PR list on
REE-395 ("The rewrite as an ordered PR list", 2026-12-07 20:43 Manila), which Pierre approved with PRs 1 to 10 at 20:49.
Sources: the synthesis's sections 6 and 11 (branch `claude/ree-395-synthesis`), the comparison's sections 4.2, 4.3, 4.6
and questions 2 and 3 (branch `claude/ree-395-comparison`), PR 1's readings (#1826) and the lineage of #1827. Written
against `origin/main` at `7b4f1943`. Scripts and parameters:
[tools/studies/ree395/rewrite-pr5/](../../tools/studies/ree395/rewrite-pr5/README.md). No player is named (rule D2).

**Labels (rule W11).** [measured]: computed on the Answers tab (sheet rows 4268 to 11748, the last one of 2026-12-06
18:45), read at 22:53 Manila on 2026-12-07 and again, the same rows, at about 01:20 on 2026-12-08 for the rerun below,
and a third time at 05:27 on 2026-12-08 for the max-T rerun: the tab still ended at row 11748.
[inferred]: this note's reading of a measure. Players are the unit (rules L11, L12); the device is their stand-in.

**Pierre's words that set the rule.** The coarser fallback (question 3, answer (a)): a part with no data is zero relative
to its parent, with its uncertainty, refined by the data. On the levels above the units: «n'activer les noeuds plus
hauts que si on a suffisamment d'information pour calculer une différence qui n'est pas due au hasard» (2026-12-07,
[decision record](../decisions/2026-12-07-taxonomic-lineage-inert.md)). His words are about the higher nodes. The same
test for the species and the tags is item 5 of the list he approved: "A level switches on only if it predicts better
on held-out players".

## Summary

**Max-T in place of Holm (2026-12-08)** [measured]. Within a family (a subject's lineage ranks; its tags) the levels
are now corrected together by Westfall and Young's step-down max-T over the same sign patterns of the players, which
keeps the dependence between nested levels that Holm's bound ignores (Pierre, 05:17: «ok pour max-T, relance
l'ajustement»; section 2.1). Rerun on the same rows (sheet rows 4268 to 11748; no row was added since): **no verdict
changed**. Each level's spread, gain and own p are the same to the last digit; only the corrected p moved, down for
every level tested in a family of several (the corals' class 0.84 → 0.48, the fish's WoRMS family 0.22 → 0.17, the
corals' source tag 0.164 → 0.157). No lineage rank or tag comes near 5%: what kept them off was their own p, not the
correction. The fit's record now keeps what the decision rests on at full precision, and `levelfit.py --check` applies
the rule to it again (section 2.1).

| Subject | Level | Own p | Holm p (before) | Max-T p (now) | Verdict before → now |
| --- | --- | --- | --- | --- | --- |
| Corals | Units | 0.009 | 0.009 | 0.009 | on → on |
| Corals | Species | 0.001 | 0.001 | 0.001 | on → on |
| Corals | Lineage: subphylum, class, suborder, family | 0.33, 0.21, 0.50, 0.77 | 0.98, 0.84, 1, 1 | 0.64, 0.48, 0.76, 0.77 | off → off (the first three: spread at 0) |
| Corals | Tags: view, quality, source, one or several photos | 0.74, 0.39, 0.050, 0.041 | 0.78, 0.78, 0.164, 0.164 | 0.74, 0.65, 0.157, 0.157 | off → off (photos: spread at 0) |
| Fish | Units | 0.012 | 0.012 | 0.012 | on → on |
| Fish | Species | 0.16 | 0.16 | 0.16 | off → off |
| Fish | Lineage: parvphylum, infraclass, suborder, order, family, subfamily, tribe, genus | 0.094, 0.16, 0.86, 0.26, 0.027, 0.90, 0.82, 0.13 | 0.66, 0.81, 1, 1, 0.22, 1, 1, 0.81 | 0.38, 0.53, 0.99, 0.84, 0.17, 0.99, 0.99, 0.53 | off → off (suborder: spread at 0) |
| Fish | Tags: ease, phase, framing, whole fish | 0.66, 0.096, 0.58, 0.36 | 1, 0.38, 1, 1 | 0.72, 0.30, 0.72, 0.71 | off → off (phase, framing: spread at 0) |
| Sea slugs | Every level | — | — | — | the measure cannot tell → the same |

The units and the species are each a family of one level: max-T over one level is its own p, as Holm's was.

**Rerun with the logged guess rate** [measured]. The first run took 1 over the names shown as the guess rate. A question
logged `|k2` or `|k3` shows four names of which two or three are plausible, and the game scores it with 1 / 2 or 1 / 3
(`core.js` `guessOf`); 1,435 coral answers, 395 fish answers and 32 sea-slug answers are such questions. The figures
below are the rerun's, on the same rows. **No verdict changed**: the same levels are on and off in every subject. The
spreads moved by up to 0.07 on the levels switched on (corals: units 0.62 → 0.65, species 0.82 → 0.85; fish: units
0.94 → 1.01), the fish player level by 0.18 (1.00 → 1.18), and the format spread of the corals fell (0.69 → 0.46),
as the format no longer has to absorb the wrong guess rate.

1. **Corals** [measured]: 4,660 answers, 16 devices, 10 of them with 100 answers or more. Two levels are on: the
   **units** (τ = 0.65 logits, 95% [0.47, 0.89]; held-out gain +0.0104 nats per answer, better for 8 of 10 players,
   p = 0.009) and the **species under their genus** (τ = 0.85 [0.61, 1.17]; gain +0.0051, better for 10 of 10 players,
   p = 0.001, the smallest p ten players can give). Every lineage rank above the genus is off (the family: τ = 0.21
   [0.02, 2.12], gain −0.0002, p = 0.77), and so is every photo tag (the nearest is the source: τ = 0.27, gain +0.0016,
   8 of 10 players, p = 0.050 alone and 0.157 by max-T within the four tags, 0.164 by Holm).
2. **Fish** [measured]: 2,614 answers, 12 devices, 9 tested. One level is on: the **units** (τ = 1.01 [0.73, 1.40]; gain
   +0.0090, 8 of 9 players, p = 0.012). The species stay off (τ = 0.46 [0.19, 1.09], but gain +0.0006, 7 of 9 players,
   p = 0.16), as PR 1 read them. Every lineage rank is off (the WoRMS family is the nearest: gain +0.0006, 8 of 9,
   p = 0.027 alone, 0.17 by max-T within its family of tests, 0.22 by Holm), and every tag.
3. **Sea slugs** [measured]: 163 answers and one device with 100: the measure cannot tell. Every level stays off.
4. **The rule** switches a level on only when players left out of the fit are predicted better with it, beyond chance.
   What is structural in it and what is a convention is in section 2; the level of the test (one-sided 5%) is a
   convention, not Pierre's words and not structural, and every p is given so another level can be read.
5. **PR 6 takes** (section 5): per subject, the spreads of the player side as the starting variances of a player's
   state, the nodes of the levels switched on as the pooled side's starting means and variances, 0 with the level's
   spread for a node without data, and the same held-out judge.

## 1. What was read

- **The log** [measured]: the Answers tab of the sync sheet, read-only through the Sheets connector, columns C to G, L,
  R to V and Y, sheet rows 4268 to 11748 (7,481 rows; row 4268 is the first with a device). Not read: Name, Time, Typed,
  Rejected tries, and the logged Expected (this fit is not compared with the app's prediction: PR 6's replay does that).
  17 devices, pseudonymised in memory. Left out: 44 answers that are not a name chosen or typed (winks, Find the X).
- **The tree**: `tools/taxonomy.json` `lineage` (#1827), every rank WoRMS gives between the unit and the subject's root.
- **The coral species**: the taxon of the photo shown, from every genus a game can ask (`core.js` `gameOf`: the slate
  and the bonus genera, *Millepora* included, which PR 1's stock had missed). 2,780 of the 4,660 coral answers show a
  photo identified to the species (131 species); the others take nothing from the species level. 382 coral answers
  show a photo the game's stock no longer holds.
- **The tags**: the corals' view, quality, source, and one or several photos (`analysis.js` `photoMeta`); the fish's
  judged ease, phase, framing and whole fish (`photoMetaFish`).

## 2. The model and the acceptance rule

One answer of player p on a question of unit u, in Q316's form and with Q316's estimator (maximum marginal likelihood
under the Laplace approximation, `tools/studies/q316/fit.py`):

    P(right) = g + (1 − g) σ(η),   g the guess rate the game logged (core.js guessOf), 0 for a name typed
    η = c + b1 log(1 + earlier answers in the subject) + b2 log(1 + earlier answers on the unit)
        + a_p + d_(p, u) + f_format − Σ β_node          (the sum over the pooled levels switched in)

It is one sum at the node asked, the form both syntheses build first (the comparison's section 4.2). The player has no
part of their own below the node asked: that part stays at zero (question 3, (a)). `c` is the subject's root. Every other
part is a deviation of mean 0 with one spread per level, estimated from the answers; the synthesis's one spread per
parent starts from this one.

**The acceptance test of a level**, on top of the levels already on, coarse to fine (units; species; each lineage
rank, broadest first; each tag). Within a family the selection is forward: the passing level with the smallest adjusted p
switches on, the others are tested again on top of it, until none passes: two levels that carry one signal cannot both
switch on by passing on the same base. Each player with enough answers is left out in turn. The model is fitted with and
without the level on the others. The held-out player's answers are predicted one after the other: their own level and
unit deviations start at 0 with the fitted spreads and move after each answer by their variance times the surprise,
the same way on both sides. The gain is the player's mean next-answer log-loss without the level minus with it. A
level switches on only when all three hold:

| Condition | Where it comes from |
| --- | --- |
| At least 5 players with at least 100 answers in the subject; else "the measure cannot tell" | Rule L11's default gate |
| The level's spread on the whole log is above 0.02 logits | Structural: at 0 the model is the one without the level. The boundary 0.02 is Q316's |
| The mean gain is positive and a sign-flip test over the players rejects chance | Pierre's words above, and rule L12 (players as the unit). The test is exact: it counts every pattern of signs |
| The test is one-sided 5% | **A convention, not structural and not Pierre's words**: the repository's 95% (`tools/abilityeval.js`). One constant (`levelfit.py` `RULE`); every p is in the tables |
| Within a family (a subject's lineage ranks; its tags), the levels are corrected together by Westfall and Young's step-down max-T over the same sign patterns of the players, along the forward selection | **Pierre, 2026-12-08 05:17**: «ok pour max-T, relance l'ajustement» (section 2.1). It replaced Holm's correction, which ignores the dependence between nested levels |

A level with a single node, or with the partition of a level already in the model or already tested in its family, has
nothing to estimate (the corals' WoRMS genus is the unit; their order splits the answers as their class does). The
rule was written in the tool before the first real run. One thing was added after the first fish run, which showed
two ranks with one partition: such a rank is tested once. It changes no verdict. The correction within a family was
changed after the second run, at Pierre's word (section 2.1).

### 2.1 The correction within a family: step-down max-T (2026-12-08)

**Why.** Holm's correction bounds the chance of a false switch whatever the dependence between the tests, so under
strong dependence it asks too much. The levels of one family are strongly dependent: nested ranks (order, family,
genus) split the answers almost the same way, so a player's held-out gain is almost the same for each. Pierre raised
it: «les approches très naïves qui tiennent pas compte de la dépendance entre les variables … auront tendance à casser
complètement les effets». The integrator proposed max-T, reusing the fit's own sign-flip patterns; Pierre, 2026-12-08
05:17 Manila: «ok pour max-T, relance l'ajustement».

**The method** (`levelfit.py` `maxt`). At one step of a family's selection, each open level has one held-out gain per
tested player, the players in one order, and its statistic is the one-sample t of those gains. Under the null
hypothesis of every open level at once, each player's gains are symmetric about 0 together, so flipping the sign of a
player flips all their gains: every level is flipped by the same pattern of signs, and the dependence between the
levels is kept. Ordered by their observed t, largest first, the r-th level's adjusted p is the share of patterns whose
largest t among the levels from the r-th on reaches its observed t, with the successive maxima making the adjusted p
never smaller than the one before (Ge, Dudoit & Speed 2003, equation 15 and Box 2). Along the forward selection, a
step's adjusted p is never below that of the level switched on at the step before, and the max of the next step runs
over the levels left, tested again on top of it. All 2^n sign patterns are counted up to 16 players (here 512 or
1,024: exact); past that, 9,999 seeded draws. A level's own p, its sign-flip test alone, is kept for reading: it is the
p of section 3's first version, the t being a monotone function of the mean under a sign flip.

**Sources, and how far each was read.**
- Westfall, P. H. & Young, S. S. (1993). *Resampling-Based Multiple Testing: Examples and Methods for p-Value
  Adjustment*. Wiley. **Not read**: the book is not open online. It is cited through Ge et al., who give its step-down
  max-T (their Box 2 is "based on Westfall & Young (1993) Algorithm 4.1 p. 116-117"), its strong control of the
  family-wise error under subset pivotality (its p. 42 and section 2.8), and the imbalance of max-T when the
  statistics are not identically distributed (its p. 50).
- Ge, Y., Dudoit, S. & Speed, T. P. (2003). Resampling-based multiple testing for microarray data analysis. *Test*
  12(1), 1-77 (UC Berkeley Statistics technical report 633). **Read**: sections 3.1 and 3.2 (the single-step and
  step-down adjusted p values, Holm's included, equations 10 to 15, and the five points on minP and max-T, subset
  pivotality and its proof for statistics each computed from its own data), section 4.2 and Box 2 (the permutation
  algorithm: successive maxima, then monotonicity), and the discussion's paragraph on what each procedure assumes.
  Sections 5 to 8 (the false discovery rates, the data) were not read.

**What it assumes** [inferred]. Strong control needs subset pivotality: here each level's gains come from its own fits,
so the argument of Ge et al. carries over. Max-T weighs the levels equally only if their t have the same null
distribution; they are t of the same number of players, so nearly so, but with 9 or 10 players their sign-flip
distributions are discrete and not identical (the minP form would balance them exactly, at more cost). The proofs
cover one family tested once; the forward selection's later steps refit the levels on top of the one switched on, a
case they do not cover. The fast tier's simulation (section 6) checks the family-wise error of the whole selection on
null levels.

**The record, for `--check` (the W27 restart of REE-399).** The first version kept the decision's figures rounded,
so `levelfit.py --check` could not apply the rule again; it only checked that the record agreed with itself. Each step
of `params.json` `selection` now keeps, for every open level, `[id, spread, the per-player gains, passes]`, the spread
and the gains at full precision (a float as Python writes it, exact on reading back). `--check`, standard library
only like `maxt`, recomputes each step's t, p and adjusted p, each verdict, the level switched on and the floor of the
next step, and fails on any difference; it also fails when a level's rounded reading is not what its last recorded
figures give. The cost [measured]: `params.json` grows from 25,629 to 30,962 bytes (+5,333, +21%); the recorded steps
take 2,939 bytes for the corals (722 before) and 3,754 for the fish (930); the sea slugs' are unchanged (no player was
tested, so no gains). The gains are one unlabeled figure per tested device and test, no label and no answer.

## 3. Results

"τ" is the level's spread when it is added, with its 95% interval (the other spreads held). "Gain" is the mean over
the tested players of the held-out log-loss without the level minus with it, in nats per answer, with its 95% t
interval over the players. "Gap" is the mean absolute difference between right and expected over ten equal-count bins
of the held-out answers, pooled (descriptive). All [measured].

### 3.1 Corals (10 tested players)

| Level | Nodes | Answers | τ [95%] | Log-loss without → with | Gain [95%] | Better / worse | p | max-T p (Holm p before) | Gap without → with | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Units (genera) | 45 | 4,660 | 0.65 [0.47, 0.89] | 0.4991 → 0.4888 | +0.0104 [+0.0031, +0.0177] | 8 / 2 | 0.009 | 0.009 (0.009) | 0.018 → 0.019 | **on** |
| Species | 131 | 2,780 | 0.85 [0.61, 1.17] | 0.4888 → 0.4837 | +0.0051 [+0.0014, +0.0088] | 10 / 0 | 0.001 | 0.001 (0.001) | 0.019 → 0.021 | **on** |
| Subphylum | 2 | 4,660 | 0.01 [0, 4.15] | 0.4837 → 0.4837 | 0.0000 | 6 / 4 | 0.33 | 0.64 (0.98) | 0.021 → 0.021 | off: spread at 0 |
| Class (the order has its partition) | 3 | 4,660 | 0.01 [0, 3.19] | 0.4837 → 0.4837 | 0.0000 | 6 / 4 | 0.21 | 0.48 (0.84) | 0.021 → 0.021 | off: spread at 0 |
| Suborder | 3 | 4,635 | 0.01 [0, 0.86] | 0.4837 → 0.4837 | 0.0000 | 5 / 5 | 0.50 | 0.76 (1) | 0.021 → 0.021 | off: spread at 0 |
| Family | 14 | 4,660 | 0.21 [0.02, 2.12] | 0.4837 → 0.4838 | −0.0002 [−0.0005, +0.0002] | 7 / 3 | 0.77 | 0.77 (1) | 0.021 → 0.021 | off |
| Tag: view | 4 | 4,657 | 0.13 [0.03, 0.53] | 0.4837 → 0.4840 | −0.0004 [−0.0017, +0.0009] | 5 / 5 | 0.74 | 0.74 (0.78) | 0.021 → 0.022 | off |
| Tag: quality | 4 | 4,657 | 0.19 [0.03, 1.33] | 0.4837 → 0.4835 | +0.0001 [−0.0009, +0.0011] | 5 / 5 | 0.39 | 0.65 (0.78) | 0.021 → 0.023 | off |
| Tag: source | 3 | 4,657 | 0.27 [0.09, 0.87] | 0.4837 → 0.4821 | +0.0016 [−0.0004, +0.0036] | 8 / 2 | 0.050 | 0.157 (0.164) | 0.021 → 0.016 | off |
| Tag: one or several photos | 2 | 4,660 | 0.01 [0, 0.97] | 0.4837 → 0.4837 | 0.0000 | 7 / 3 | 0.041 | 0.157 (0.164) | 0.021 → 0.021 | off: spread at 0 |

- **The species level** [measured] is the clearest result: every one of the ten players is predicted better with it.
  Fitted together with the units, the units' spread is 0.56 and the species' 0.85. PR 1 read τ = 0.57 on the 79
  species with 10 answers or more by another estimator; it lies just under this interval.
- **PR 1's three atypical species** are harder than their genus here too [measured]: *Pocillopora acuta* +2.09 logits
  (standard deviation 0.56, 20 answers), *Acropora echinata* +0.84 (0.63, 10 answers), *Heliofungia fralinae* +0.60
  (0.59, 20 answers). Only the first is clear of 0 by two standard deviations, with *Goniopora albiconus* (+1.32);
  three species are clearly easier than their genus (*Acropora millepora*, *Tubastraea micranthus*, *Heliofungia
  actiniformis*).
- **The source tag** [inferred] is the one level near the line: better for 8 of 10 players, p = 0.050 alone, 0.157
  after max-T (0.164 after Holm). It is off today and is the first to test again when the log has grown. The
  one-or-several-photos tag has p = 0.041 alone but a spread at 0. The tags are not nested: the players' gains correlate
  0.16 on average between two coral tags, 0.45 between two coral ranks [measured, on the recorded gains of step 0], so
  max-T gains little on Holm there [inferred]. Between the fish ranks they correlate from −0.78 to 0.75 (mean −0.07):
  there max-T's gain comes from its exact count of the patterns, where Holm multiplies each p by the levels left
  [inferred].
- **The player side** [measured]: a player's own level has spread 0.96 [0.54, 1.69], their own deviation per unit 0.47
  [0.31, 0.70], the formats 0.46 [0.23, 0.93].

### 3.2 Fish (9 tested players)

| Level | Nodes | Answers | τ [95%] | Log-loss without → with | Gain [95%] | Better / worse | p | max-T p (Holm p before) | Gap without → with | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Units (the game's families and genera) | 76 | 2,614 | 1.01 [0.73, 1.40] | 0.3885 → 0.3795 | +0.0090 [+0.0018, +0.0163] | 8 / 1 | 0.012 | 0.012 (0.012) | 0.027 → 0.017 | **on** |
| Species | 527 | 2,614 | 0.46 [0.19, 1.09] | 0.3795 → 0.3789 | +0.0006 [−0.0006, +0.0018] | 7 / 2 | 0.16 | 0.16 (0.16) | 0.017 → 0.014 | off |
| Parvphylum (the class has its partition) | 2 | 2,614 | 4.12 [0.30, 5] | 0.3795 → 0.3791 | +0.0004 [−0.0002, +0.0009] | 6 / 3 | 0.094 | 0.38 (0.66) | 0.017 → 0.016 | off |
| Infraclass | 2 | 36 | 5 [0.11, 5] | 0.3795 → 0.3793 | +0.0002 [−0.0002, +0.0006] | 6 / 3 | 0.16 | 0.53 (0.81) | 0.017 → 0.015 | off |
| Suborder | 18 | 770 | 0.01 [0, 0.76] | 0.3795 → 0.3795 | 0.0000 | 4 / 5 | 0.86 | 0.99 (1) | 0.017 → 0.017 | off: spread at 0 |
| Order | 33 | 2,614 | 0.70 [0.32, 1.53] | 0.3795 → 0.3790 | +0.0005 [−0.0010, +0.0020] | 6 / 3 | 0.26 | 0.84 (1) | 0.017 → 0.017 | off |
| Family (WoRMS) | 62 | 2,614 | 0.83 [0.47, 1.44] | 0.3795 → 0.3789 | +0.0006 [−0.0001, +0.0012] | 8 / 1 | 0.027 | 0.17 (0.22) | 0.017 → 0.023 | off |
| Subfamily | 29 | 786 | 0.19 [0, 5] | 0.3795 → 0.3801 | −0.0006 [−0.0020, +0.0007] | 3 / 6 | 0.90 | 0.99 (1) | 0.017 → 0.018 | off |
| Tribe | 2 | 72 | 0.03 [0, 5] | 0.3795 → 0.3795 | 0.0000 | 4 / 5 | 0.82 | 0.99 (1) | 0.017 → 0.017 | off |
| Genus (WoRMS) | 196 | 2,614 | 0.52 [0.23, 1.17] | 0.3795 → 0.3788 | +0.0007 [−0.0006, +0.0020] | 5 / 4 | 0.13 | 0.53 (0.81) | 0.017 → 0.026 | off |
| Tag: ease | 5 | 2,554 | 0.08 [0, 2.27] | 0.3795 → 0.3796 | −0.0001 [−0.0005, +0.0002] | 6 / 3 | 0.66 | 0.72 (1) | 0.017 → 0.016 | off |
| Tag: phase | 5 | 2,554 | 0.01 [0, 1.25] | 0.3795 → 0.3795 | 0.0000 | 5 / 4 | 0.096 | 0.30 (0.38) | 0.017 → 0.017 | off: spread at 0 |
| Tag: framing | 5 | 2,554 | 0.01 [0, 0.69] | 0.3795 → 0.3795 | 0.0000 | 5 / 4 | 0.58 | 0.72 (1) | 0.017 → 0.017 | off: spread at 0 |
| Tag: whole fish | 2 | 2,554 | 0.42 [0.04, 4.30] | 0.3795 → 0.3794 | +0.0001 [−0.0003, +0.0004] | 6 / 3 | 0.36 | 0.71 (1) | 0.017 → 0.015 | off |

- The ranks Gigaclass, Superclass, Subclass and Superorder have a single node in the answers: nothing to estimate.
- **The fish species, genera, families and orders** [inferred] each show a spread on the whole log (0.5 to 0.8) and no
  gain for held-out players beyond chance. With about 5 answers per species, the log cannot tell these levels apart
  yet, and they all describe the same few photos per unit. They stay off; PR 1 came to the same for the species.
- **The player side** [measured]: level 1.18 [0.69, 2.04], unit deviation 0.65 [0.41, 1.04], formats 0.
- A spread whose interval reaches 5 (the estimator's bound) is not bounded from above by the log.

### 3.3 Sea slugs

163 answers, 2 devices, one with 100 answers [measured]: the measure cannot tell, and every level stays off. The
spreads the whole log gives are in the parameters file with intervals that reach the bound.

## 4. The method's numbers, by class

The classes are the synthesis's (its section 8).

| Class | Numbers |
| --- | --- |
| **Follow from the model** | Mean 0 of every deviation. 0, with the level's spread, for a node without data. The guess rate the game logged (1 over the plausible names, `core.js` `guessOf`), 0 for a name typed. The split of a surprise by variance in the held-out filter. One player left out, and the sign-flip test's count of every pattern of signs. A spread of 0, a single node or a repeated partition: no level |
| **Estimated from the pooled answers, with shrinkage, each with its interval** | The root `c` and the two practice slopes. The spreads of the player's level, of their unit deviations and of the formats. The spread τ of each level. Each node's effect and variance |
| **Rules already decided** | Players as the unit (rule L12). Beyond chance (Pierre, 2026-12-07). At least 5 players with at least 100 answers (rule L11's default gate) |
| **Rules already decided** (added 2026-12-08) | Step-down max-T within a family (Pierre, 2026-12-08 05:17) |
| **Conventions of this tool, one constant each** | The test's level, one-sided 5%. The t as max-T's statistic (the usual one, Ge et al.'s; the minP form is the alternative). Exact up to 16 players, else 9,999 seeded draws. The spread's boundary 0.02, its bounds 0.005 and 5, and the weak prior of the fixed parts (Q316's). The constant π / 8 of the logistic-normal approximation |
| **Borrowed** | None |
| **A budget of the machine** | One clock per run, rule L11's cap. The corals took 333 s, the fish 144 s; a second run gave the same figures to the last digit. The rerun with the
logged guess rate: corals 451 s, fish 232 s, on a busier machine. The max-T rerun: corals 389 s, fish 216 s; max-T
itself is pure Python: `--check` replays every step of the three subjects in 0.12 s |

## 5. What PR 6 (the player state) takes from this

- **The starting variances of a player's state**, per subject: the square of the player-level spread for the root part
  (corals 0.96, fish 1.18) and of the unit-deviation spread for each unit part (0.47, 0.65). They replace the hand-set
  steps as the state's first uncertainty.
- **The pooled side's starting means and variances**: for each level switched on, each node's `[effect, variance,
  answers]` in `params.json`, fitted together (`tau_joint`). A node without an entry is 0 with variance τ² (the
  coarser fallback). Corals: units and species. Fish: units.
- **The levels that are off** are left out of every sum, lineage ranks and tags alike.
- **Not to take as they are**: the two practice slopes. They stand in for learning in a fit without a state; the
  state's own update replaces them, and its replay refits the pooled side once it exists.
- **The judge**: the same leave-one-player-out next-answer log-loss and sign across players, against today's step
  sizes, which needs the logged Expected this PR did not read.
- **From PR 1**: the burst after new units and the return of missed photos are not in this model.

## 6. Limits, and what was not verified

- **The device is not the player**: one player can use several devices, and the 4,266 answers before the Device
  column are not read, so the earlier-answers counts start at row 4268.
- **No part for the specimen or the photo.** A species' part holds what its photos share, and the held-out players
  meet the same stock. The test says the level predicts other players on today's photos, not on new photos.
- **The other spreads are held** when a spread's interval is computed, so the intervals are a little narrow.
- **The held-out filter uses the means of the pooled parts**, not their uncertainty, on both sides.
- **Adaptive selection**: the app picks questions near an aimed success rate, so the answers are not a random sample
  of units and photos. Leaving players out guards against fitting the players, not against this.
- **Not compared with the app's own prediction** (the logged Expected was not read). Nothing is served, so rule L12's
  check of a change does not apply yet; PR 6's replay carries it.
- **The fast tier's check** covers the estimator on simulated answers of 8 made-up players: known spreads recovered, a
  spread of 0 off, a real level on, a grouping drawn at random rejected. Since 2026-12-08 it also compares max-T with
  Holm on simulated per-player gains of 4 nested levels (8 players, correlation 0.9 between a player's gains):
  [measured on the simulation] on 3,000 null families max-T's family-wise error is 0.052 and Holm's 0.031 (on 6,000
  more with two other seeds, outside the test: 0.046 and 0.044 against 0.025 and 0.023; the exact bound with 256
  patterns is 12 / 256 = 0.047), and that of the whole forward selection 0.048 on 400; with one real effect (0.8 of a
  player's spread) max-T finds it in 69% of 400 families and Holm in 52%, and max-T's smallest adjusted p is at most
  Holm's in 99.5% of them.
- **Max-T's own limits** [inferred]: section 2.1 (subset pivotality, near-identical null distributions of the t, the
  refits of the forward selection outside the proofs). With 9 or 10 players the smallest p is 1 / 512 or 1 / 1,024.
