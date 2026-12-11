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

## Summary

Two runs, each declared before its rows were read: the first on rows 11748 to 15974 (sections 1.1 to 1.7, 2 to 8),
the second for the corals on rows 4268 to 11748 (the amendment, section 1.8; its results, section 9).

- **Corals, second run: the specimen's own difficulty passes** [measured]. 4,660 answers, 10 test players. On top of
  the units and the species, the specimen has a spread of 0.52 [0.34, 0.79] over 1,200 specimens; every one of the 10
  players is predicted better with it (gain +0.0033 nats an answer [+0.0013, +0.0052], adjusted p 0.002).
- **Corals: the photo holds nothing beyond its specimen.** Tested alone the photos shown pass too (+0.0022, 9 players
  of 10, adjusted p 0.002), and the selection switched them on first; the specimen then passed on top of them (+0.0011,
  7 of 10, p 0.016). With both in, the photo's spread falls to the estimator's floor (0.005) and the prediction is the
  specimen's alone. The rule records both as passing; what is estimated is one part, the specimen's.
- **Corals: the IMR lecture groups carry nothing on top of the units** (gain −0.0002, 4 better and 6 worse, p 0.91).
- **This is a pass on the rows where the shortfall was first seen, not a replication** (section 1.8). Nothing is
  switched on; section 9.6 says what a switch-on would take.

The first run:

1. **No part passes** [measured]. On the rows read (11748 to 15974: 4,221 quiz answers from 6 devices), only the
   fish reach the gate, with exactly 5 test players.
2. **Fish, the specimen and the photo: within chance.** The specimen: spread 0.26 [0.06, 1.25], gain +0.0001 nats an
   answer, 3 players better and 2 worse, adjusted p 0.22. The photo: 0.26 [0.05, 1.27], +0.0001, 4 and 1, 0.22.
3. **Fish, the species: it leans, and does not pass.** Spread 0.71 [0.55, 0.91], gain +0.0018, 4 players better and 1
   worse, p 0.094, adjusted 0.22. The levels' extract leaned the same way (#1828: +0.0008, p 0.20).
4. **Fish, the hand-made groups: nothing on top of the units.** The regional key's groups: gain −0.0009, 2 better and
   3 worse, adjusted p 0.91. The family above a genus unit: 91 answers, −0.0013, 0.91.
5. **Corals and sea slugs: the measure cannot tell on these rows.** 128 coral answers from one device, all on the Duel
   tab; no sea slug answer. Hence the second run for the corals.
6. **What the fish log cannot estimate** [measured]. 3,168 specimens were met in 4,093 answers: a median of 1 answer a
   specimen, 0.3% of the specimens with 5 answers or more. 19 specimens were shown through two photos, so the photo
   cannot be told from its specimen. With 5 test players the test's smallest p is 1/32.
7. **So for the fish the answer is not "the specimen has no part"**: it is that their log, on these days, cannot show
   one [inferred]. The fish met 3,168 specimens once each; the corals met 1,200 specimens three times each (median),
   nearly all of them by two test players or more, and there the part shows. Section 6 says what would tell.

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

### 1.8 Amendment, declared before reading rows 4268 to 11747: the corals on the levels' extract

Added on 2026-12-10, after the first run (sections 2 to 8) and before any row under 11748 was read for this study.
Sections 1.1 to 1.7 stand as they were for the first run.

**Why it is added.** The first run could not judge the corals: the rows from 11748 hold 128 coral answers from one
device. The shortfall behind drift D3 was measured on the earlier rows. Reading from row 11748 was the wording of this
study's brief, not a decision of Pierre's; the integrator decided on 2026-12-10, after the first run's hand-back, to
judge the corals on the earlier rows too.

**The rows.** Answers rows 4268 to 11748, the rows `params.json` was fitted on (its `log`), read the same way: the same
columns, the same columns never read, devices as the players' stand-in, the replies deleted after the run. One run,
for the corals only. The fish and the sea slugs of these rows are not run: that was not asked, and it would be
another amendment.

**The parts and the gate.** Those of sections 1.2 to 1.6, unchanged: on the corals' base (the player side, the
formats, the units, the species), the groupings family (`key:group`, the IMR lecture groups), then the family below the
unit (`obs`, the specimen; `photo`, the photos shown, a set of several one node); the fit's `RULE`; one run under one
clock and the machine slot; the two readings beside the gate.

**A check before the fit, and when it stops the run.** The specimen is read from today's photo records. A photo shown
then and gone from the content files since has no record and stands as its own specimen. The loader counts, for the
corals: the answers with a photo logged, and those whose every photo has a record today. The fit runs only if the
fit's own gate holds on the answers with a record: at least 5 devices with at least 100 such coral answers. Otherwise
this note says so and stops, with no fit.

**Known before reading, from committed notes and records** (not from the rows):

- The levels' fit read 4,660 coral answers from 16 devices there, 10 of them test players (`params.json`, #1828).
- The corals' questions show one or several photos of one colony, so the set-as-one-node form meets real answers here.
- **This is not an independent look.** The status review's figure (the corals' harder quarter of photos, 6.0 points
  under the estimate, 8 of 10 players, p 0.07) was computed on these same answers. A pass here would confirm, on
  held-out players and under the fit's correction, a pattern already seen in them; it would not replicate it.
- **These rows have been tested before**: for the species, the lineage ranks and the tags (#1828), and for the
  observer (#1855). The correction of this run covers its own levels only; the rule for repeated looks is not settled
  (the status review's D8).
- The first run's results (sections 2 to 8) were known when this was written. Nothing of the method is changed in
  their light: the parts, the order, the rule and the readings are those declared in sections 1.2 to 1.6.

**Limits of this run, beside those of 1.7.** A device's earlier answers before row 4268 are not read (no Device
column). The photo records and the Key view are today's, not those of the day of each answer. The per-player gains
are kept in the record without a label; which device is which is reported to the integrator only (rule D2).

## 2. What the log holds [measured]

Read on 2026-12-10 at about 19:10 Manila: sheet rows 11748 to 15974, the tab's last row then (4,227 rows). The time
column was not read, so this note gives no date for the rows.

| | Answers of the fit | Devices | Test players (100 answers or more) | Verdict of the gate |
| --- | --- | --- | --- | --- |
| Fish | 4,093 | 6 (26, 105, 322, 582, 1,322 and 1,736 answers) | 5 | read |
| Corals | 128, all on the Duel tab | 1 | 1 | the measure cannot tell |
| Sea slugs | 0 | 0 | 0 | the measure cannot tell |

- 6 rows are not quiz questions (a wink or a live answer) and are left out; no row lacks a device.
- **Fish formats**: 2,211 answers among four names, 734 Agains, 432 typed, 402 with two plausible names, 181 duels
  slipped in, 70 Find the X, 53 exam questions, 10 with three plausible names. Every fish question shows one photo. 8
  answers have no confirmed species.
- **Corals**: 17 of the 128 answers show several photos. They are the only such rows, so the set-as-one-node form of
  section 1.2 was not exercised on real answers, only on made-up ones (section 7).

## 3. The verdicts [measured]

Gains are nats per answer, the held-out player's mean next-answer log-loss without the level minus with it. "p" is
the level's own one-sided sign-flip p over the 5 players, "max-T" its p adjusted within its family.

**Fish** (base: the player side, the formats, the units; held-out log-loss of the base 0.4430).

| Family | Level | Nodes | Spread on the rows read, 95% interval | Gain, 95% interval | Better, worse | p | max-T | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| groupings | `key:group`, the regional key's groups | 20 | 0.17 [0.01, 2.25] | −0.0009 [−0.0034, +0.0015] | 2, 3 | 0.81 | 0.91 | off, within chance |
| groupings | `key:family`, the family above a genus unit | 3 (91 answers) | 0.13 [0, the estimator's bound] | −0.0013 [−0.0050, +0.0023] | 2, 3 | 0.84 | 0.91 | off, within chance |
| below | `species` | 560 | 0.71 [0.55, 0.91] | +0.0018 [−0.0018, +0.0054] | 4, 1 | 0.094 | 0.22 | off, within chance |
| below | `obs`, the specimen | 3,168 | 0.26 [0.06, 1.25] | +0.0001 [−0.0003, +0.0006] | 3, 2 | 0.19 | 0.22 | off, within chance |
| below | `photo`, the photos shown | 3,187 | 0.26 [0.05, 1.27] | +0.0001 [−0.0002, +0.0005] | 4, 1 | 0.16 | 0.22 | off, within chance |

No level passed at the first step of either family, so nothing was tested a second time on top of another.

**Corals** (base: the player side, the formats, the units, the species): `key:group` (6 groups met), `obs` (110
specimens) and `photo` (111 nodes) are all "the measure cannot tell". Their spreads on 128 answers (0.01, 0.03, 0.02,
each with an interval reaching the estimator's bound) say nothing.

**Sea slugs**: no row.

**Answers to the questions of section 1.3.**

1. The hand-made groupings: for the fish, no information on top of the units on these rows. For the corals and the
   sea slugs, the measure cannot tell.
2. The specimen's own difficulty: for the fish, not distinguishable from chance. Elsewhere, cannot tell.
3. The photo's own difficulty, and beyond its specimen: for the fish, not distinguishable from chance, and not
   separable from the specimen at all (section 4). Elsewhere, cannot tell.
4. The species against the specimen: the species is the level that leans (4 players of 5), the specimen is not. Neither
   passes, so the forward selection never tested the specimen on top of the species.

## 4. The readings beside the gate [measured; descriptive, no verdict]

**Volume, fish.**

| Level | Nodes | Median answers a node | Nodes with 5 answers or more | Answers on a node two test players or more met |
| --- | --- | --- | --- | --- |
| `key:group` | 20 | 157 | 100% | 100% |
| `species` | 560 | 4 | 45% | 95% |
| `obs` | 3,168 | 1 | 0.3% | 35% |
| `photo` | 3,187 | 1 | 0.3% | 34% |

- The fish draw met 3,168 specimens in 4,093 answers. That spread is what transfer asks for, and it leaves almost no
  specimen measured twice [inferred].
- 3,187 photo nodes for 3,168 specimens: 19 specimens were shown through two different photos. The photo and the
  specimen split the answers the same way but for those.

**Calibration on the quarter of a player's answers a level calls hardest, fish** (1,019 answers over the 5 players;
right minus expected, the mean over the players, in points of chance).

| Level | Without it | With it | Players under their estimate without it | Players nearer 0 with it |
| --- | --- | --- | --- | --- |
| `key:group` | −0.1 | +0.4 | 2 of 5 | 2 of 5 |
| `species` | −3.3 | +2.2 | 5 of 5 | 2 of 5 |
| `obs` | −0.6 | −0.5 | 3 of 5 | 3 of 5 |
| `photo` | −0.8 | −0.7 | 3 of 5 | 3 of 5 |

- On the questions the others' species estimate calls hard, every one of the 5 players is under the base's estimate,
  by 3.3 points on average. With the species in, they are 2.2 points over it: the level corrects too far on these
  rows. Exploratory, uncorrected, 5 players.
- The specimen and the photo move the estimate by a tenth of a point on their own hard quarter: with a median of one
  answer a node, the others' fit has almost nothing to say of the specimen a held-out player meets.

## 5. Departures from the declaration, and faults

- **One sentence of section 1.4 was reworded after its commit** (`2f4adfae`): the clock, first written as a bare
  duration, became "one clock under rule L11's 40-minute cap". The docs test reads a bare duration as an effort
  estimate without its PR. The clock is the same.
- **The real run ran before the tool's test on made-up players.** Both were queued for the machine slot, the test
  first. The slot's queue was long (one holder of another session alone kept it past 2,280 s); the test was stopped at
  the session's limit after 2,373 s of waiting and queued again, behind the real run. The real run waited 4,571 s and ran in about 100 s.
  The test then ran on the same fitting code and passed (section 7), so the run was not repeated.
- **No fault was found in the tools**, and the run was made once.
- The loader reported 17 several-photo rows as a whole, not by subject; the count by subject (all coral) was read from
  the export before it was deleted.

## 6. What the data cannot tell, and what would

1. **The corals, at all.** These rows hold 128 coral answers from one device, on the Duel tab. The status review's
   shortfall (the corals' harder quarter of photos, 6.0 points under the estimate) was measured on the earlier rows,
   4268 to 11748, where the levels' fit had 4,660 coral answers and 10 test players (#1828). The same two commands on
   those rows would judge the corals; this study was given the rows from 11748 only. It is also the only place the
   several-photo form would meet real answers. **Done since, as the amendment of section 1.8: section 9.**
2. **The sea slugs.** No answer.
3. **The fish specimen's own part.** The interval of its spread, 0.06 to 1.25, runs from nothing to more than the
   units' own spread. With one answer a specimen the log cannot narrow it, and more days of the same draw would add
   specimens faster than answers per specimen [inferred]. Two things would measure it: the same specimens shown to
   every player (the share of reference questions, the status review's row 7), or descriptors that pool across
   specimens (the reference's `ω z(x)`: the judged ease, the framing, the phase, which #1828 tested as tags on the
   earlier rows, all off).
4. **The fish photo against its specimen.** 19 specimens of 3,168 were seen through two photos. Nothing can be said.
5. **A small effect, with 5 test players.** The sign-flip test has 32 sign patterns, so its smallest p is 1/32
   (0.031) before the correction. In a family of three levels, a level passes only if all five players gain and its t
   is the family's largest. The species, at 4 of 5, could not have passed whatever its size.
6. **Whether the fish species is real.** Two extracts lean the same way and neither passes (here +0.0018, 4 of 5,
   p 0.094; the levels' extract +0.0008, p 0.20, 9 players, #1828). This note does not combine them: that is the
   refit of the levels on both extracts, and it needs the rule for repeated looks first (the status review's D8).
7. **Whether the hand-made groups are useful to the app.** The test only asks whether a group predicts an answer
   better than its units do. The fish units are the families under the groups, and each has answers of its own, so a
   group could only help a unit with few answers. The verdict is about the prediction, not about the groups as views.
8. **The memory and the draw** (section 1.7). An Again is 18% of the fish answers (734 of 4,093), and the fit predicts
   it as a new question. Both sides of each comparison share it; it may still blur a specimen's part [guess].

## 7. What was checked, and how

- **The fit is unchanged**: `levelfit.py --check` passes on the committed `params.json` after the three levels and the
  two helpers were added, and its test file passes (14 tests).
- **The record is what the rule gives**: `photofit.py --check` applies `levelfit.py` `RULE` again to the recorded
  per-player gains of every step, and passes. Changed copies fail (`tools/studies/ree395/photo-part/photo.test.js`).
- **The tool finds what is planted** (`tools/studies/ree395/photo-part/photofit.test.js`, 8 made-up players of 220 answers, 106 s): a
  specimen spread of 1.2 switches the specimen on (spread found 1.31, 8 of 8 players, adjusted p 0.004) and leaves the
  photo off on top of it (spread at 0); a spread of 1.2 on each thing shown, a set of two photos a node of its own,
  switches the photo on (0.96, 8 of 8); with nothing planted nothing switches on. On the planted specimen's hard
  quarter the players are 15.2 points under the estimate without the level and 1.2 over with it.
- **The loader's keys** on made-up rows, and the real Key views: every fish and sea slug unit sits in a group; 39 of
  the 66 coral genera sit in an IMR lecture group, the other 27 in none and take nothing from the level [measured on
  `data/coral-tree.json`].
- **Not checked**: the dates of the rows; whether two devices are one player; the several-photo form on real answers.

## 8. What a switch-on would take

Nothing passes, so there is nothing to switch on. For the refit at which one of these levels passes, from the code as
it is [code]:

- **The level in the levels' refit.** `levelfit.py run` selects the served levels and writes their nodes to
  `params.json`; the level joins its stages there. This study's record holds verdicts, and nodes only for a level on.
- **The state's key.** `core.js` `stateKeys` gives a question its format, unit and species. A specimen level needs
  the question's observation there; the state already receives it for the photo memory (`st.ph`, `obsKey`).
- **The served model and the sheet.** `tools/studies/ree395/switchon/served.js` writes the level into
  `tools/sync/src/statemodel.gs`; that is a sheet script change with its version and gate (rules D3, D4).
- **A rules version per subject** (`RVS`, `FISH_RVS`, `SEASLUG_RVS`; rule D5), every player replayed silently while
  the app is in alpha (Pierre, 2026-12-10 06:46: «je considère l'app encore en mode alpha, donc on corrige»).
- **The cost.** #1843 measured 67 KB for 1,547 photo nodes in a served reply, about 43 bytes a node. At that rate the
  3,168 fish specimens met here are about 136 KB a reply and the 560 species about 24 KB [arithmetic on #1843's
  figure, not measured]. A specimen level would need the form #1843 chose for the enlarging propensity (the spread
  served, the nodes not) or nodes only where the answers support one. Per answer: one more node read [guess].
- **For the corals' several-view questions**, a decision on the set: this study's one node per set, or the
  reference's most legible photo with another estimator (section 1.7).

## 9. The corals on rows 4268 to 11748 (the run of the amendment, section 1.8)

### 9.1 What the rows hold, and the check before the fit [measured]

Read on 2026-12-10 at about 20:55 Manila, after section 1.8 was committed (`b08587c5`): rows 4268 to 11748, 7,481
rows, 7,472 quiz answers from 17 devices. Only the corals are run.

- **Corals**: 4,660 answers from 16 devices, on 45 units. 10 devices have 100 answers or more (164 to 1,159), the
  other 6 between 1 and 81.
- **The declared check holds, so the fit ran.** Every coral answer has a photo logged. 4,657 of the 4,660 have every
  photo in today's records; the 10 test devices each keep 100 such answers or more (the gate asks 5).
- **Formats**: 1,713 answers among four names, 1,241 with two plausible names, 791 Agains, 527 on the Duel tab, 194
  with three plausible names, 158 duels slipped in, 33 typed, 3 exam questions.
- **Specimens and photos**: 1,200 specimens and 1,486 photo nodes (1,190 photos shown alone, 296 sets of several).
  926 answers show several photos. 183 specimens were met through more than one photo node (1,090 answers): there the
  photo can be told from its specimen. 382 answers show one photo whose record names no observation: it is its own
  specimen.
- 253 answers are on a unit in no IMR lecture group, and 1,895 have no confirmed species: they take nothing from
  those levels.

### 9.2 The verdicts [measured]

Base: the player side, the formats, the units and the species; held-out log-loss of the base 0.4838. The 10 test
players give 1,024 sign patterns, all counted.

| Family | Step | Level | Nodes | Spread, 95% interval | Gain, 95% interval | Better, worse | p | max-T | Verdict of the rule |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| groupings | 0 | `key:group`, the IMR lecture groups | 11 | 0.18 [0.01, 2.30] | −0.0002 [−0.0004, +0.0001] | 4, 6 | 0.91 | 0.91 | off, within chance |
| below | 0 | `obs`, the specimen | 1,200 | 0.52 [0.34, 0.79] | +0.0033 [+0.0013, +0.0052] | 10, 0 | 0.001 | 0.002 | passes |
| below | 0 | `photo`, the photos shown | 1,486 | 0.44 [0.26, 0.74] | +0.0022 [+0.0011, +0.0032] | 9, 1 | 0.002 | 0.002 | passes, switched on first |
| below | 1 | `obs` on top of `photo` | 1,200 | 0.52 [0.34, 0.79] | +0.0011 [+0.0001, +0.0021] | 7, 3 | 0.016 | 0.016 | passes, switched on |

**The rule's record: both levels below the unit pass; the lecture groups do not.**

### 9.3 The specimen against the photo [measured, then inferred]

- At step 0 the two levels have the same adjusted p (0.002). The rule breaks the tie by the larger t, and the photo's
  is larger (4.50 against 3.72): its gains are smaller but more even. So the photo was switched on first, and the
  specimen tested on top of it.
- **Held-out log-loss**: the base 0.4838; with the photo 0.4817; with the specimen alone 0.4806; with both 0.4806.
  The specimen alone does all that both do.
- **The joint fit**: with both levels in, the specimen's spread is 0.52 and the photo's is 0.005, the estimator's
  floor, under the rule's own boundary of 0.02. Every photo node's value is 0 to four digits.
- **Reading** [inferred]: there is one part here, the specimen's. A photo node is a slice of its specimen (a colony's
  photo alone, or a set of its views), so on its own it carries the specimen's signal, split over more nodes. Once the
  specimen is in, the photos shown add nothing the log can see, on the 183 specimens where they could. Had the tie
  gone the other way, the photo would have been tested on top of the specimen, as in this PR's made-up test, where it
  then reads "spread at 0". The forward selection has no step that takes a level out again; the record keeps what the
  declared rule gave, and this reading is beside it.
- **For the several-view questions**: a set of views is not easier or harder than its colony, beyond what the tag "one
  or several photos" would hold (tested off in #1828). The set-as-one-node form was exercised on 926 answers.

### 9.4 The readings beside the gate [measured; descriptive]

| Level | Nodes | Median answers a node | Nodes with 5 answers or more | Answers on a node two test players or more met |
| --- | --- | --- | --- | --- |
| `key:group` | 11 | 298 | 100% | 100% |
| `obs` | 1,200 | 3 | 30% | 94% |
| `photo` | 1,486 | 3 | 20% | 88% |

**Calibration on the quarter of a player's answers a level calls hardest** (1,115 answers over the 10 players; right
minus expected, the mean over the players, in points).

| Level | Without it | With it | Players under their estimate without it | Players nearer 0 with it |
| --- | --- | --- | --- | --- |
| `key:group` | +0.1 | +0.3 | 4 of 10 | 4 of 10 |
| `obs`, on the base | −3.4 | −1.4 | 8 of 10 | 6 of 10 |
| `photo`, on the base | −2.5 | −1.2 | 7 of 10 | 6 of 10 |
| `obs`, on top of `photo` | −2.1 | −1.2 | 7 of 10 | 7 of 10 |

- On the questions the others' estimate of the specimen calls hard, the players are 3.4 points under the base's
  estimate, 8 of 10 of them, and 1.4 under with the specimen in. This is the status review's shortfall in another
  form: there, the harder quarter by the old photo ratings, 6.0 points under, 8 of 10 players; here, the harder
  quarter by held-out estimates of the specimen. The specimen's part takes up about three fifths of it and leaves 1.4
  points [exploratory, uncorrected].
- **The specimens' values** (the record's 1,200 nodes): from −0.65 to +0.64 logits, 58 of them at 0.3 or more from
  their species or unit; most are shrunk near 0, as a median of 3 answers a specimen allows.
- **The gain per player is uneven**: from +0.0001 and +0.0002 for the two devices with most answers (791 and 1,159) to
  +0.0064 to +0.0074 for three devices with 164 to 254 answers.

### 9.5 What this run still cannot tell

1. **Whether it holds on new answers.** These are the rows the shortfall was seen on, already tested for other
   levels. No coral player has played the photo quiz since (the first run found 128 coral answers, on the Duel tab).
   The confirmation is the next coral answers, read under a rule for repeated looks (the status review's D8).
2. **How much of the part is the specimen and how much is memory.** The fit has no memory part. The corals' stock is
   small (a median of 39 photos a genus, #1826) and, on these rows, a missed photo came back more often than a right
   one (#1826, reading 3). A specimen's value is estimated from other players, so a memory of one's own does not
   create it; but a specimen met mostly on returns after a miss is measured on harder occasions [inferred]. The state's
   replay, which holds the photo memory, is where the two are told apart (section 9.6).
3. **The most legible photo.** The photo holds nothing beyond its specimen as a set or alone; that does not say that
   no photo of a colony is easier than another, only that the log does not show it at a median of 3 answers a node.
4. **The lecture groups for a new player.** A group can only help a unit with few answers; here every unit has many.
5. **The sea slugs, and the fish beyond the first run.** The fish and the sea slugs of rows 4268 to 11748 were not
   run (section 1.8).
6. **Which device is which player.** One player may use several devices.

### 9.6 What a switch-on of the corals' specimen would take

Nothing is switched on here. From the code as it is [code], and beside section 8:

- **Which level.** The specimen, not the photos shown: the joint fit gives the photo no spread.
- **A refit of the levels** with the specimen in `levelfit.py run`'s stages, on the rows of that refit, so that
  `params.json` holds its nodes; then PR 6's state fit and the served model read it. On these rows, 1,200 nodes.
- **The state's replay with the photo memory** (`rewrite-pr6/replay.js`), the specimen's part beside it: the served
  corals carry a memory at the same key, the observation (`obsKey`, the state's `sm`), and its factor (k = 1.17, the
  switch-on's README) scales every node. The acceptance of the part in the state is that replay's, as for the memory
  (#1834) and the guess (#1851); this study judged it in the fit.
- **The key and the served model**: the question's observation in `stateKeys`; the level in `statemodel.gs` through
  `switchon/served.js`; a sheet script version and its gate (rules D3, D4).
- **A rules version for the corals** (`RVS`), every player replayed silently (Pierre, 2026-12-10 06:46), grouped with
  the refit's other switch-ons.
- **The cost**: at #1843's 43 bytes a node, 1,200 specimens are about 52 KB a served reply [arithmetic, not
  measured]; the corals' stock in play is larger than the 1,200 met. Per answer, one more node read [guess].
- **The draw**: the served bracket still reads the old photo ratings (drift D1). Once it reads the state's prediction
  (step 2), a specimen's part in the state is what makes the draw aim by the photo again.
- **A rule for repeated looks** before the switch-on (D8), since this pass is not an independent look.

### 9.7 Departures and faults of this run

- **No departure from section 1.8**: one run, for the corals only, about 470 s under the machine slot.
- **A fault found in the record's check, not in the fit.** `photofit.py --check` refused 4 of the 1,200 specimen nodes
  for "a variance within the level's spread": nodes of one or two answers whose variance stood 1 to 3% above the
  spread squared (0.272 to 0.280 against 0.2715). The estimator takes the observed curvature, and under a guess a right
  answer can take curvature away; the bound of 1%, taken over from `levelfit.py --check`, did not allow for it. The
  bound is now the one the model gives, in one function both checks call (`levelfit.py` `node_bad`: at most
  tau² / (1 − n tau² / 4) for a node of n answers, 1/4 being the most curvature one right answer can add). It is
  never stricter than before, and for a node of 15 answers or more at this spread it no longer bounds the variance
  from above. No figure of the run changed; the record is the run's.
- **The record's format**: each subject's block now names its own rows (`log`), since the corals and the fish are
  judged on different rows. The first run's two blocks were moved to that form without any other change; the corals'
  block of the first run (128 answers, "the measure cannot tell") is replaced by this run's.
- **The device ids of the 10 test devices** were read from column Y to tell the integrator which is which, as section
  1.8 says. They are in no committed file.
