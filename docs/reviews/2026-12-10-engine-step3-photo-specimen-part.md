# Engine step 3: the photo's and the specimen's own part in the fit, with the hand-made groupings (REE-437, 2026-12-10)

**Status: a study with its fit code (offline, REE-437, part of REE-395).** Nothing here is served, switches a part on,
changes the app, a sheet tab or a rule. It is step 3 of section 5 of the status review
(`docs/reviews/2026-12-09-engine-rewrite-status.md`, branch `claude/rewrite-status`, its drift D3 and its rows 1 and 5),
which Pierre placed before PR 9 on 2026-12-10 at 06:46 Manila: «on va suivre ta recommandation de les insérer avant la
pull request numéro 9». Written against `origin/main` at `778b220d`. No player is named (rule D2): devices stand in for
players and appear only as local labels D1, D2..., never committed.

**Pierre's words this study answers.**

- 2026-12-04 19:37, on the photo as a variable (REE-395's description): «la vue et le zoom, ce sont des
  caractéristiques des photos. Mais pour moi, la variable […] c'est la photo.» And 20:54: «je suis d'accord que
  l'observation est un niveau à part entière, tout comme la photo est un niveau à part entière.»
- 2026-12-07 14:43, on the hand-made groupings (REE-395, comment of that time): «Les groupes "à la main" sont aussi
  utiles et doivent être modélisés puisque utiles pour l'app».
- 2026-12-09 08:50 (the fit's README quotes it): «je veux justement que le moteur soit entièrement automatique et
  mathématique, en éliminant le maximum d'exceptions et de paramètres en durs». So each part below is a level like any
  other, on only through the fit's acceptance test.

**Labels (rule W11).** [measured]: computed on the log by the tools of this PR. [code]: read in the repository.
[inferred]: this note's reading of a measure. [guess]: not checked.

## 1. Declared before reading the log (rule L11)

This section was committed before any row of the log was read for this study. Later sections do not change it; a
departure from it is named where it happens.

### 1.1 The rows

- **Source.** The sync sheet's Answers tab, read-only through the Google Sheets connector, from sheet row 11748 (the last
  row of the levels' extract of 2026-12-07, `tools/studies/ree395/rewrite-pr5/params.json` `log`) to the newest row at
  the time of reading. The replies are saved in a private folder outside the repository and deleted after the run.
- **Columns read**: C to G (Genus shown, Answered, Right, Mode, Photos), L (Choices), R to V (Subject, Rank, Taxon shown,
  Taxon answered, Species shown) and Y (Device): what the fit's loader reads (`rewrite-pr5/prep.js`). **Never read**:
  column A (Name), P (Typed), Q (Retyped right), X (Rejected tries), the Activity tab or any other column holding names.
- **Players.** The device is the players' stand-in (rule L12); each id becomes D1, D2... in memory. A row without a
  device is left out.
- **Rows of the fit**: every quiz question, as the fit reads it (a name chosen or typed, a Find the X; a wink and a
  live answer are not). A device's earlier-answer counts start at row 11748: the practice terms are those of this
  extract only (a limit, section 1.7).
- **Known before reading, from committed notes** (not from the rows): the bracket's reading
  (`2026-12-10-bracket-real-log.md`) found 4,157 quiz answers from 6 devices between 2026-12-08 13:02 and 2026-12-09
  23:44, nearly all fish, 128 coral answers (the Duel tab) and no sea slug answer. So the fish may reach the gate; the
  corals and the sea slugs are expected to read "the measure cannot tell" unless they were played on 2026-12-10.

### 1.2 The model and the parts

The reference model extends each subject's tree below the taxa by the specimen and the photo (synthesis, section 6.1:
`path⁺(x) = lin(o) · o · x`; section 6.3: `D = Σ β_n + β_o + min β_x`), and Pierre's groupings sit above the units.
The fit is the offline fit's own (`rewrite-pr5/levelfit.py`: `P(right) = g + (1 − g) σ(η)`, `g` the guess the game
logged, every part a deviation of mean 0 with one spread per level, maximum marginal likelihood under the Laplace
approximation). Nothing of its estimator, its held-out filter or its rule is changed.

**The base** of each subject: the player's level, the player's deviation per unit, the formats, and the pooled levels
switched on in `params.json` (corals: the units and the species; fish: the units; sea slugs: none). Which levels are in
the base is not decided again here; their values are estimated on the rows read.

**The parts tested**, each a level of the fit, in two families:

| Family | Level | What a node is | Read from |
| --- | --- | --- | --- |
| groupings | `key:<rank>` | The hand-made group a unit sits in: each rank of the subject's Key view above the unit asked (the corals' IMR lecture groups; the fish's regional-key groups, and the family above a genus unit; the sea slugs' groups), broadest first | `data/<subject>-tree.json` `views.key` through `taxtree.js` (`ttSection`, `ttBuild`, `ttPath`); a unit by its old id (`core.js` `idDown`) |
| below the unit | `species` | The species of the photo under its unit, where the base does not hold it already (the fish, the sea slugs) | `core.js` `stateTaxon` through the loader, as today |
| below the unit | `obs` | **The specimen**: the observation the photos shown come from (a colony, a fish, an iNaturalist observation); a photo without one is its own | `core.js` `statePhotoMap` (`obsKey`), the key of the state's photo memory |
| below the unit | `photo` | **The photos shown**: the photo of a question that shows one; the set of photos of a question that shows several | the Photos logged, the tile of the unit asked for a Find the X (`prep.js` `keyPhotos`) |

- **Order.** The groupings first (coarser), then the levels below the unit on top of the groupings switched on. Within
  a family, the fit's forward selection: every open level is tested on the same base, the passing one with the smallest
  adjusted p switches on, the others are tested again on top of it. So the specimen is tested against the photo, and
  both against the species, on the same answers: two levels that carry one signal cannot both pass.
- **A level with the partition of another** (a subject whose every specimen has one photo in play: `photo` and `obs`
  split the answers the same way) is tested once, under the first of the two, as the fit already does.
- **Several photos of one question: one photo, one set of parameters** (Codex on #1820, carried on REE-395 on
  2026-12-09: the ceiling and the difficulty of a stimulus must come from the same photo, never the best of each). The
  estimator is linear, so it cannot take the minimum over a question's photos. The `photo` level therefore gives a
  question that shows several photos **one node of its own, the set shown**, under their specimen: its parameters are
  one set by construction, and no two photos' favourable values are ever combined. A photo shown alone is its own node.
  What this form cannot say is which photo of a set is the most legible one; section 1.7.
- **No ceiling is estimated**: it is 1 by structure (synthesis, section 6.3), and no answer of the log separates a
  ceiling from a difficulty yet [inferred from survey B].
- **Not in this study**: the photo tags and the observer (judged in #1828 and #1855, re-read at a refit of the levels);
  the corals' growth forms (a descriptor that crosses the genera, read as a class of the guess since #1851); the pair
  terms of the second finding carried with the first (the rule-out parameters: the guess's part, the status review's
  row 16).

### 1.3 The questions

1. **Per subject, does each hand-made grouping carry information on top of the units?** (Pierre, 2026-12-07 14:43.)
2. **Per subject, does the specimen carry its own difficulty on top of its taxa?**
3. **Per subject, does the photo carry its own difficulty, and beyond its specimen?** (The comparison's step 4, "then
   specimen against photo"; the status review's D3.)
4. **Where the base holds no species, is what looks like a specimen's part its species'?** (The species is tested in
   the same family, so the forward selection answers it.)

### 1.4 The acceptance gate

The fit's rule, unchanged (`levelfit.py` `RULE`), players as the unit (rule L12), never pooled over answers:

- A **test player** is a device with at least 100 answers in the subject on the rows read. With fewer than 5 test
  players in a subject, **"the measure cannot tell"** and every level of that subject is off (rule L11's default gate).
- Each test player is left out in turn. The model is fitted with and without the level on the other players; the
  held-out player's answers are predicted one after the other, their own level and unit deviations filtered from their
  earlier answers only, the same way on both sides. The **gain** is the player's mean next-answer log-loss without the
  level minus with it.
- A level **passes** only when all three hold: the gate above; its spread on the rows read is above 0.02 logits; the
  mean gain over the test players is positive and the one-sided sign-flip test over the players, corrected within its
  family by step-down max-T, is at 5%.
- **One run per subject**, one clock under rule L11's 40-minute cap, under the machine slot (rule W24). A run stopped by the
  clock reads "the measure cannot tell". A run is repeated only for a fault in the tools, named in section 5, never
  to change a choice after seeing a result.

### 1.5 What a result leads to

- **A level that passes switches nothing on.** The note then says what its switch-on would take: the rules version of
  the subject, the level in the served model and in the state's keys, and the cost in bytes and per answer. Switch-ons
  are grouped per refit and come back to the integrator.
- **A level that does not pass** stays inert: a node takes its parent's value, and the level is read again at a refit.
- **A subject under the gate** is reported as "the measure cannot tell", with what it would take to tell.

### 1.6 Readings beside the gate (descriptive, no verdict)

- **Volume**, per level: its nodes, the answers per node (median, and the share of nodes with at least 5 answers), and
  the share of answers on a node that at least two test players answered. It says what the log can estimate.
- **Calibration on the questions a part calls hard**, per test player: on the quarter of the player's answers whose
  chance the part lowers most (held-out, the others' estimate), right minus expected without the part and with it. It
  is the form of the status review's figure (the corals' harder quarter of photos, 6.0 points under the estimate), now
  per player and on held-out estimates. Exploratory, uncorrected.

### 1.7 Limits known before the run

- **The rows are four days of play**, mostly one subject. A verdict here is that subject's, on those days.
- **Earlier answers before row 11748 are not read**: a device's practice counts restart, and its level is filtered from
  this extract only. Both sides of each comparison share it.
- **The fit has no memory part**: a photo a player meets again is predicted as if new, on both sides. A photo that
  comes back after a miss (the bracket's Again) is then a harder question than its difficulty says. The state holds the
  memory (#1834); the fit does not.
- **The draw chose the photos**: a photo was shown to the players the draw aimed it at. The players' own parts are in
  the model, and the test is on held-out players, but the answers per photo are few and uneven.
- **A set of photos as one node** cannot give a new set a value from its photos (it falls back on the specimen), and
  cannot name the most legible photo. The reference's minimum over the photos needs an estimator that is not linear,
  or photos shown both alone and together. It matters for the corals' several-view questions only.
- **The device is not the player**: one player may use several devices.
