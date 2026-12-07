# Engine rewrite, PR 5: the offline fit, coarse first (2026-12-07)

**Status: a study with an offline tool (Part of REE-395).** Nothing here is served: no score, draw, progress or sheet tab
changes, and no file the game or the sheet loads reads the fitted parameters. It is PR 5 of the ordered PR list on
REE-395 ("The rewrite as an ordered PR list", 2026-12-07 20:43 Manila), which Pierre approved with PRs 1 to 10 at 20:49.
Sources: the synthesis's sections 6 and 11 (branch `claude/ree-395-synthesis`), the comparison's sections 4.2, 4.3, 4.6
and questions 2 and 3 (branch `claude/ree-395-comparison`), PR 1's readings (#1826) and the lineage of #1827. Written
against `origin/main` at `7b4f1943`. Scripts and parameters:
[tools/studies/ree395/rewrite-pr5/](../../tools/studies/ree395/rewrite-pr5/README.md). No player is named (rule D2).

**Labels (rule W11).** [measured]: computed on the Answers tab read at 22:53 Manila on 2026-12-07 (sheet rows 4268 to
11748, the last one of 2026-12-06 18:45). [inferred]: this note's reading of a measure. Players are the unit (rules L11,
L12); the device is their stand-in.

**Pierre's words that set the rule.** The coarser fallback (question 3, answer (a)): a part with no data is zero relative
to its parent, with its uncertainty, refined by the data. On the levels above the units: «n'activer les noeuds plus
hauts que si on a suffisamment d'information pour calculer une différence qui n'est pas due au hasard» (2026-12-07,
[decision record](../decisions/2026-12-07-taxonomic-lineage-inert.md)). His words are about the higher nodes. The same
test for the species and the tags is item 5 of the list he approved: "A level switches on only if it predicts better
on held-out players".

## Summary

1. **Corals** [measured]: 4,660 answers, 16 devices, 10 of them with 100 answers or more. Two levels are on: the
   **units** (τ = 0.62 logits, 95% [0.45, 0.84]; held-out gain +0.0104 nats per answer, better for 8 of 10 players,
   p = 0.008) and the **species under their genus** (τ = 0.82 [0.60, 1.13]; gain +0.0050, better for 10 of 10 players,
   p = 0.001, the smallest p ten players can give). Every lineage rank above the genus is off (the family: τ = 0.22
   [0.03, 1.69], gain −0.0002, p = 0.72), and so is every photo tag (the nearest is the source: τ = 0.25, gain +0.0015,
   8 of 10 players, p = 0.052 alone and 0.21 within the four tags).
2. **Fish** [measured]: 2,614 answers, 12 devices, 9 tested. One level is on: the **units** (τ = 0.94 [0.68, 1.31]; gain
   +0.0089, 7 of 9 players, p = 0.016). The species stay off (τ = 0.52 [0.27, 1.01], but gain +0.0008, 6 of 9 players,
   p = 0.20), as PR 1 read them. Every lineage rank is off (the WoRMS family is the nearest: gain +0.0005, 7 of 9,
   p = 0.076 alone, 0.61 within its family of tests), and every tag.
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

    P(right) = g + (1 − g) σ(η),   g = 1 / (names shown), 0 for a name typed
    η = c + b1 log(1 + earlier answers in the subject) + b2 log(1 + earlier answers on the unit)
        + a_p + d_(p, u) + f_format − Σ β_node          (the sum over the pooled levels switched in)

It is one sum at the node asked, the form both syntheses build first (the comparison's section 4.2). The player has no
part of their own below the node asked: that part stays at zero (question 3, (a)). `c` is the subject's root. Every other
part is a deviation of mean 0 with one spread per level, estimated from the answers; the synthesis's one spread per
parent starts from this one.

**The acceptance test of a level**, on top of the levels already on, coarse to fine (units; species; each lineage
rank, broadest first; each tag). Within a family the selection is forward: the passing level with the smallest p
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
| The test is one-sided 5%, with Holm's correction within a family (a subject's lineage ranks; its tags), step-down along the forward selection | **A convention, not structural and not Pierre's words**: the repository's 95% (`tools/abilityeval.js`) and rule L11's Holm. One constant (`levelfit.py` `RULE`); every p is in the tables. No lineage rank or tag passed its first step, so every figure in the tables is a test on the base. The decision is the fit's, at full precision; the figures in `params.json` and here are rounded for reading, and `levelfit.py --check` does not apply the rule to them again (it checks the recorded selection agrees with itself) |

A level with a single node, or with the partition of a level already in the model or already tested in its family, has
nothing to estimate (the corals' WoRMS genus is the unit; their order splits the answers as their class does). The
rule was written in the tool before the first real run. One thing was added after the first fish run, which showed
two ranks with one partition: such a rank is tested once. It changes no verdict.

## 3. Results

"τ" is the level's spread when it is added, with its 95% interval (the other spreads held). "Gain" is the mean over
the tested players of the held-out log-loss without the level minus with it, in nats per answer, with its 95% t
interval over the players. "Gap" is the mean absolute difference between right and expected over ten equal-count bins
of the held-out answers, pooled (descriptive). All [measured].

### 3.1 Corals (10 tested players)

| Level | Nodes | Answers | τ [95%] | Log-loss without → with | Gain [95%] | Better / worse | p | Holm p | Gap without → with | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Units (genera) | 45 | 4,660 | 0.62 [0.45, 0.84] | 0.5000 → 0.4896 | +0.0104 [+0.0033, +0.0175] | 8 / 2 | 0.008 | 0.008 | 0.024 → 0.027 | **on** |
| Species | 131 | 2,780 | 0.82 [0.60, 1.13] | 0.4896 → 0.4846 | +0.0050 [+0.0014, +0.0086] | 10 / 0 | 0.001 | 0.001 | 0.027 → 0.019 | **on** |
| Subphylum | 2 | 4,660 | 0.01 [0, 3.99] | 0.4846 → 0.4846 | 0.0000 | 5 / 5 | 0.73 | 1 | 0.019 → 0.019 | off: spread at 0 |
| Class (the order has its partition) | 3 | 4,660 | 0.20 [0, 5] | 0.4846 → 0.4853 | −0.0007 [−0.0022, +0.0009] | 6 / 4 | 0.85 | 1 | 0.019 → 0.021 | off |
| Suborder | 3 | 4,635 | 0.01 [0, 0.89] | 0.4846 → 0.4846 | 0.0000 | 4 / 6 | 0.92 | 1 | 0.019 → 0.019 | off: spread at 0 |
| Family | 14 | 4,660 | 0.22 [0.03, 1.69] | 0.4846 → 0.4848 | −0.0002 [−0.0006, +0.0002] | 6 / 4 | 0.72 | 1 | 0.019 → 0.019 | off |
| Tag: view | 4 | 4,657 | 0.12 [0.03, 0.51] | 0.4846 → 0.4850 | −0.0004 [−0.0016, +0.0007] | 5 / 5 | 0.78 | 1 | 0.019 → 0.021 | off |
| Tag: quality | 4 | 4,657 | 0.17 [0.02, 1.57] | 0.4846 → 0.4846 | 0.0000 [−0.0009, +0.0008] | 5 / 5 | 0.53 | 1 | 0.019 → 0.022 | off |
| Tag: source | 3 | 4,657 | 0.25 [0.08, 0.81] | 0.4846 → 0.4831 | +0.0015 [−0.0004, +0.0033] | 8 / 2 | 0.052 | 0.21 | 0.019 → 0.023 | off |
| Tag: one or several photos | 2 | 4,660 | 0.01 [0, 0.82] | 0.4846 → 0.4846 | 0.0000 | 6 / 4 | 0.13 | 0.40 | 0.019 → 0.019 | off: spread at 0 |

- **The species level** [measured] is the clearest result: every one of the ten players is predicted better with it.
  Fitted together with the units, the units' spread is 0.53 and the species' 0.82. PR 1 read τ = 0.57 on the 79
  species with 10 answers or more by another estimator; it lies just under this interval.
- **PR 1's three atypical species** are harder than their genus here too [measured]: *Pocillopora acuta* +2.07 logits
  (standard deviation 0.54, 20 answers), *Acropora echinata* +0.86 (0.62, 10 answers), *Heliofungia fralinae* +0.59
  (0.58, 20 answers). Only the first is clear of 0 by two standard deviations, with *Goniopora albiconus* (+1.25);
  three species are clearly easier than their genus (*Acropora millepora*, *Tubastraea micranthus*, *Heliofungia
  actiniformis*).
- **The source tag** [inferred] is the one level near the line: better for 8 of 10 players, p = 0.052 before Holm. It
  is off today and is the first to test again when the log has grown.
- **The player side** [measured]: a player's own level has spread 0.96 [0.55, 1.67], their own deviation per unit 0.47
  [0.32, 0.69], the formats 0.69 [0.37, 1.28].

### 3.2 Fish (9 tested players)

| Level | Nodes | Answers | τ [95%] | Log-loss without → with | Gain [95%] | Better / worse | p | Holm p | Gap without → with | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Units (the game's families and genera) | 76 | 2,614 | 0.94 [0.68, 1.31] | 0.3890 → 0.3802 | +0.0089 [+0.0019, +0.0158] | 7 / 2 | 0.016 | 0.016 | 0.027 → 0.018 | **on** |
| Species | 527 | 2,614 | 0.52 [0.27, 1.01] | 0.3802 → 0.3794 | +0.0008 [−0.0012, +0.0027] | 6 / 3 | 0.20 | 0.20 | 0.018 → 0.023 | off |
| Parvphylum (the class has its partition) | 2 | 2,614 | 4.12 [0.30, 5] | 0.3802 → 0.3797 | +0.0004 [−0.0002, +0.0010] | 6 / 3 | 0.092 | 0.64 | 0.018 → 0.018 | off |
| Infraclass | 2 | 36 | 5 [0.13, 5] | 0.3802 → 0.3799 | +0.0002 [−0.0002, +0.0007] | 5 / 4 | 0.17 | 1 | 0.018 → 0.017 | off |
| Suborder | 18 | 770 | 0.01 [0, 0.72] | 0.3802 → 0.3802 | 0.0000 | 2 / 7 | 0.81 | 1 | 0.018 → 0.018 | off: spread at 0 |
| Order | 33 | 2,614 | 0.70 [0.33, 1.47] | 0.3802 → 0.3796 | +0.0005 [−0.0012, +0.0022] | 6 / 3 | 0.26 | 1 | 0.018 → 0.019 | off |
| Family (WoRMS) | 62 | 2,614 | 0.77 [0.44, 1.37] | 0.3802 → 0.3796 | +0.0005 [−0.0003, +0.0013] | 7 / 2 | 0.076 | 0.61 | 0.018 → 0.018 | off |
| Subfamily | 29 | 786 | 0.19 [0, 5] | 0.3802 → 0.3808 | −0.0006 [−0.0019, +0.0006] | 4 / 5 | 0.94 | 1 | 0.018 → 0.020 | off |
| Tribe | 2 | 72 | 0.02 [0, 3.19] | 0.3802 → 0.3802 | 0.0000 | 5 / 4 | 0.59 | 1 | 0.018 → 0.018 | off: spread at 0 |
| Genus (WoRMS) | 196 | 2,614 | 0.50 [0.23, 1.10] | 0.3802 → 0.3795 | +0.0007 [−0.0008, +0.0021] | 6 / 3 | 0.17 | 1 | 0.018 → 0.025 | off |
| Tag: ease | 5 | 2,554 | 0.09 [0.01, 1.06] | 0.3802 → 0.3802 | −0.0001 [−0.0004, +0.0002] | 6 / 3 | 0.62 | 1 | 0.018 → 0.019 | off |
| Tag: phase | 5 | 2,554 | 0.01 [0, 1.12] | 0.3802 → 0.3802 | 0.0000 | 6 / 3 | 0.42 | 1 | 0.018 → 0.018 | off: spread at 0 |
| Tag: framing | 5 | 2,554 | 0.01 [0, 0.67] | 0.3802 → 0.3802 | 0.0000 | 7 / 2 | 0.13 | 0.53 | 0.018 → 0.018 | off: spread at 0 |
| Tag: whole fish | 2 | 2,554 | 0.38 [0.03, 4.63] | 0.3802 → 0.3802 | 0.0000 [−0.0004, +0.0003] | 6 / 3 | 0.54 | 1 | 0.018 → 0.017 | off |

- The ranks Gigaclass, Superclass, Subclass and Superorder have a single node in the answers: nothing to estimate.
- **The fish species, genera, families and orders** [inferred] each show a spread on the whole log (0.5 to 0.8) and no
  gain for held-out players beyond chance. With about 5 answers per species, the log cannot tell these levels apart
  yet, and they all describe the same few photos per unit. They stay off; PR 1 came to the same for the species.
- **The player side** [measured]: level 1.00 [0.57, 1.74], unit deviation 0.54 [0.31, 0.94], formats 0.
- A spread whose interval reaches 5 (the estimator's bound) is not bounded from above by the log.

### 3.3 Sea slugs

163 answers, 2 devices, one with 100 answers [measured]: the measure cannot tell, and every level stays off. The
spreads the whole log gives are in the parameters file with intervals that reach the bound.

## 4. The method's numbers, by class

The classes are the synthesis's (its section 8).

| Class | Numbers |
| --- | --- |
| **Follow from the model** | Mean 0 of every deviation. 0, with the level's spread, for a node without data. The guess 1 / (names shown), 0 for a name typed. The split of a surprise by variance in the held-out filter. One player left out, and the sign-flip test's count of every pattern of signs. A spread of 0, a single node or a repeated partition: no level |
| **Estimated from the pooled answers, with shrinkage, each with its interval** | The root `c` and the two practice slopes. The spreads of the player's level, of their unit deviations and of the formats. The spread τ of each level. Each node's effect and variance |
| **Rules already decided** | Players as the unit (rule L12). Beyond chance (Pierre, 2026-12-07). At least 5 players with at least 100 answers (rule L11's default gate) |
| **Conventions of this tool, one constant each** | The test's level, one-sided 5%, and Holm within a family. The spread's boundary 0.02, its bounds 0.005 and 5, and the weak prior of the fixed parts (Q316's). The constant π / 8 of the logistic-normal approximation |
| **Borrowed** | None |
| **A budget of the machine** | One clock per run, rule L11's cap. The corals took 333 s, the fish 144 s; a second run gave the same figures to the last digit |

## 5. What PR 6 (the player state) takes from this

- **The starting variances of a player's state**, per subject: the square of the player-level spread for the root part
  (corals 0.96, fish 1.00) and of the unit-deviation spread for each unit part (0.47, 0.54). They replace the hand-set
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
  spread of 0 off, a real level on, a grouping drawn at random rejected.
