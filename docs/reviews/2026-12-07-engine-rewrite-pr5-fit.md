# Engine rewrite, PR 5: the offline fit, coarse first (2026-12-07)

**Status: a study with an offline tool (Part of REE-395).** Nothing here is served: no score, draw, progress or sheet tab
changes, and no file the game or the sheet loads reads the fitted parameters. It is PR 5 of the ordered PR list on
REE-395 ("The rewrite as an ordered PR list", 2026-12-07 20:43 Manila), which Pierre approved with PRs 1 to 10 at 20:49.
Sources: the synthesis's sections 6 and 11 (branch `claude/ree-395-synthesis`), the comparison's sections 4.2, 4.3, 4.6
and questions 2 and 3 (branch `claude/ree-395-comparison`), PR 1's readings (#1826) and the lineage of #1827. Written
against `origin/main` at `7b4f1943`. Scripts and parameters:
[tools/studies/ree395/rewrite-pr5/](../../tools/studies/ree395/rewrite-pr5/README.md). No player is named (rule D2).

**Labels (rule W11).** [measured]: computed on the Answers tab (sheet rows 4268 to 11748, the last one of 2026-12-06
18:45), read at 22:53 Manila on 2026-12-07 and again, the same rows, at about 01:20 on 2026-12-08 for the rerun below.
[inferred]: this note's reading of a measure. Players are the unit (rules L11, L12); the device is their stand-in.

**Pierre's words that set the rule.** The coarser fallback (question 3, answer (a)): a part with no data is zero relative
to its parent, with its uncertainty, refined by the data. On the levels above the units: «n'activer les noeuds plus
hauts que si on a suffisamment d'information pour calculer une différence qui n'est pas due au hasard» (2026-12-07,
[decision record](../decisions/2026-12-07-taxonomic-lineage-inert.md)). His words are about the higher nodes. The same
test for the species and the tags is item 5 of the list he approved: "A level switches on only if it predicts better
on held-out players".

## Summary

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
   8 of 10 players, p = 0.050 alone and 0.16 within the four tags).
2. **Fish** [measured]: 2,614 answers, 12 devices, 9 tested. One level is on: the **units** (τ = 1.01 [0.73, 1.40]; gain
   +0.0090, 8 of 9 players, p = 0.012). The species stay off (τ = 0.46 [0.19, 1.09], but gain +0.0006, 7 of 9 players,
   p = 0.16), as PR 1 read them. Every lineage rank is off (the WoRMS family is the nearest: gain +0.0006, 8 of 9,
   p = 0.027 alone, 0.22 within its family of tests), and every tag.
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
| Units (genera) | 45 | 4,660 | 0.65 [0.47, 0.89] | 0.4991 → 0.4888 | +0.0104 [+0.0031, +0.0177] | 8 / 2 | 0.009 | 0.009 | 0.018 → 0.019 | **on** |
| Species | 131 | 2,780 | 0.85 [0.61, 1.17] | 0.4888 → 0.4837 | +0.0051 [+0.0014, +0.0088] | 10 / 0 | 0.001 | 0.001 | 0.019 → 0.021 | **on** |
| Subphylum | 2 | 4,660 | 0.01 [0, 4.15] | 0.4837 → 0.4837 | 0.0000 | 6 / 4 | 0.33 | 0.98 | 0.021 → 0.021 | off: spread at 0 |
| Class (the order has its partition) | 3 | 4,660 | 0.01 [0, 3.19] | 0.4837 → 0.4837 | 0.0000 | 6 / 4 | 0.21 | 0.84 | 0.021 → 0.021 | off: spread at 0 |
| Suborder | 3 | 4,635 | 0.01 [0, 0.86] | 0.4837 → 0.4837 | 0.0000 | 5 / 5 | 0.50 | 1 | 0.021 → 0.021 | off: spread at 0 |
| Family | 14 | 4,660 | 0.21 [0.02, 2.12] | 0.4837 → 0.4838 | −0.0002 [−0.0005, +0.0002] | 7 / 3 | 0.77 | 1 | 0.021 → 0.021 | off |
| Tag: view | 4 | 4,657 | 0.13 [0.03, 0.53] | 0.4837 → 0.4840 | −0.0004 [−0.0017, +0.0009] | 5 / 5 | 0.74 | 0.78 | 0.021 → 0.022 | off |
| Tag: quality | 4 | 4,657 | 0.19 [0.03, 1.33] | 0.4837 → 0.4835 | +0.0001 [−0.0009, +0.0011] | 5 / 5 | 0.39 | 0.78 | 0.021 → 0.023 | off |
| Tag: source | 3 | 4,657 | 0.27 [0.09, 0.87] | 0.4837 → 0.4821 | +0.0016 [−0.0004, +0.0036] | 8 / 2 | 0.050 | 0.16 | 0.021 → 0.016 | off |
| Tag: one or several photos | 2 | 4,660 | 0.01 [0, 0.97] | 0.4837 → 0.4837 | 0.0000 | 7 / 3 | 0.041 | 0.16 | 0.021 → 0.021 | off: spread at 0 |

- **The species level** [measured] is the clearest result: every one of the ten players is predicted better with it.
  Fitted together with the units, the units' spread is 0.56 and the species' 0.85. PR 1 read τ = 0.57 on the 79
  species with 10 answers or more by another estimator; it lies just under this interval.
- **PR 1's three atypical species** are harder than their genus here too [measured]: *Pocillopora acuta* +2.09 logits
  (standard deviation 0.56, 20 answers), *Acropora echinata* +0.84 (0.63, 10 answers), *Heliofungia fralinae* +0.60
  (0.59, 20 answers). Only the first is clear of 0 by two standard deviations, with *Goniopora albiconus* (+1.32);
  three species are clearly easier than their genus (*Acropora millepora*, *Tubastraea micranthus*, *Heliofungia
  actiniformis*).
- **The source tag** [inferred] is the one level near the line: better for 8 of 10 players, p = 0.050 before Holm, 0.16
  after. It is off today and is the first to test again when the log has grown. The one-or-several-photos tag has
  p = 0.041 before Holm but a spread at 0.
- **The player side** [measured]: a player's own level has spread 0.96 [0.54, 1.69], their own deviation per unit 0.47
  [0.31, 0.70], the formats 0.46 [0.23, 0.93].

### 3.2 Fish (9 tested players)

| Level | Nodes | Answers | τ [95%] | Log-loss without → with | Gain [95%] | Better / worse | p | Holm p | Gap without → with | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Units (the game's families and genera) | 76 | 2,614 | 1.01 [0.73, 1.40] | 0.3885 → 0.3795 | +0.0090 [+0.0018, +0.0163] | 8 / 1 | 0.012 | 0.012 | 0.027 → 0.017 | **on** |
| Species | 527 | 2,614 | 0.46 [0.19, 1.09] | 0.3795 → 0.3789 | +0.0006 [−0.0006, +0.0018] | 7 / 2 | 0.16 | 0.16 | 0.017 → 0.014 | off |
| Parvphylum (the class has its partition) | 2 | 2,614 | 4.12 [0.30, 5] | 0.3795 → 0.3791 | +0.0004 [−0.0002, +0.0009] | 6 / 3 | 0.094 | 0.66 | 0.017 → 0.016 | off |
| Infraclass | 2 | 36 | 5 [0.11, 5] | 0.3795 → 0.3793 | +0.0002 [−0.0002, +0.0006] | 6 / 3 | 0.16 | 0.81 | 0.017 → 0.015 | off |
| Suborder | 18 | 770 | 0.01 [0, 0.76] | 0.3795 → 0.3795 | 0.0000 | 4 / 5 | 0.86 | 1 | 0.017 → 0.017 | off: spread at 0 |
| Order | 33 | 2,614 | 0.70 [0.32, 1.53] | 0.3795 → 0.3790 | +0.0005 [−0.0010, +0.0020] | 6 / 3 | 0.26 | 1 | 0.017 → 0.017 | off |
| Family (WoRMS) | 62 | 2,614 | 0.83 [0.47, 1.44] | 0.3795 → 0.3789 | +0.0006 [−0.0001, +0.0012] | 8 / 1 | 0.027 | 0.22 | 0.017 → 0.023 | off |
| Subfamily | 29 | 786 | 0.19 [0, 5] | 0.3795 → 0.3801 | −0.0006 [−0.0020, +0.0007] | 3 / 6 | 0.90 | 1 | 0.017 → 0.018 | off |
| Tribe | 2 | 72 | 0.03 [0, 5] | 0.3795 → 0.3795 | 0.0000 | 4 / 5 | 0.82 | 1 | 0.017 → 0.017 | off |
| Genus (WoRMS) | 196 | 2,614 | 0.52 [0.23, 1.17] | 0.3795 → 0.3788 | +0.0007 [−0.0006, +0.0020] | 5 / 4 | 0.13 | 0.81 | 0.017 → 0.026 | off |
| Tag: ease | 5 | 2,554 | 0.08 [0, 2.27] | 0.3795 → 0.3796 | −0.0001 [−0.0005, +0.0002] | 6 / 3 | 0.66 | 1 | 0.017 → 0.016 | off |
| Tag: phase | 5 | 2,554 | 0.01 [0, 1.25] | 0.3795 → 0.3795 | 0.0000 | 5 / 4 | 0.096 | 0.38 | 0.017 → 0.017 | off: spread at 0 |
| Tag: framing | 5 | 2,554 | 0.01 [0, 0.69] | 0.3795 → 0.3795 | 0.0000 | 5 / 4 | 0.58 | 1 | 0.017 → 0.017 | off: spread at 0 |
| Tag: whole fish | 2 | 2,554 | 0.42 [0.04, 4.30] | 0.3795 → 0.3794 | +0.0001 [−0.0003, +0.0004] | 6 / 3 | 0.36 | 1 | 0.017 → 0.015 | off |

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
| **Conventions of this tool, one constant each** | The test's level, one-sided 5%, and Holm within a family. The spread's boundary 0.02, its bounds 0.005 and 5, and the weak prior of the fixed parts (Q316's). The constant π / 8 of the logistic-normal approximation |
| **Borrowed** | None |
| **A budget of the machine** | One clock per run, rule L11's cap. The corals took 333 s, the fish 144 s; a second run gave the same figures to the last digit. The rerun with the
logged guess rate: corals 451 s, fish 232 s, on a busier machine |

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
  spread of 0 off, a real level on, a grouping drawn at random rejected.
