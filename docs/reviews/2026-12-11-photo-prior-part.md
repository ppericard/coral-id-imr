# The photo's prior difficulty as the prior of a photo part of the player state (REE-494, 2026-12-11)

**Status: a study with its fit code (offline, REE-494, part of REE-395).** Nothing here is served, switches a part on,
changes the app, a sheet tab or a rule. Written against `origin/main` at `11cc3741`, with the branch of the players'
link merged in (`claude/ree481-player-link`, PR #1908). No player is named (rule D2): players appear only as P1, P2...
in private files, never committed.

**Pierre's words this study answers.** 2026-12-11 15:06 Manila, on estimating a photo's difficulty from its judged
ease, its view, its zoom and its quality: «ça c'est l'a priori. Je croyais qu'on avait gardé notre a priori dans notre
nouveau moteur bayesien???? C'est passé à la trappe du coup?» And 15:04, after a series of hard fish questions:
«comment le moteur sait que ces questions/photos étaient difficiles?»

**Labels (rule W11).** [measured]: computed by the tools of this PR. [code]: read in the repository. [inferred]: this
note's reading of a measure. [guess]: not checked.

## Summary for Pierre

**Yes, the photo's prior was dropped when the new engine was switched on. Brought back and tested, it helps: a
little for the fish, and for the corals only through what the players' answers say of each photo.**

- **How it was tested.** Every answer since the first day (16,239 quiz answers, 17 players). The engine predicts each
  player's next answer without having seen that player, once with the photo's part and once without, and we count
  how many players it predicts better. Each player weighs the same.
- **Fish: it passes.** What we know of a photo before anyone answers it (its judged ease, its seven judged tags, its
  crop) predicts part of how hard it is: 11 players of 12 are predicted better. What the answers then say of each
  photo adds as much again: 11 of 12. Together they pass, so the fish photo part with its prior is worth building.
- **The gain is small.** The prediction error falls by a quarter of one percent. A photo its descriptors place one
  typical step above its family's average is expected to be answered right about 1.5 points less often (83.5% where it was 85%). On
  the photos judged hard (ease 1 and 2), the players answered 0.8 point worse than the engine expected; with the
  prior, 0.2 point better.
- **The judged ease weighs much less than in the old engine**: about 0.06 per point of ease, where the old engine
  used 0.3. No single tag stands out; it is the set that carries the signal.
- **Corals: a photo's own difficulty passes, its descriptors do not.** Learned from the answers, each photo's
  difficulty predicts 14 players of 15 better. The descriptors the corals have today (the view, the quality 1 to 3,
  the crop) add nothing. They have no judged ease yet (REE-386), so the one descriptor that works for the fish could
  not be tried.
- **Sea slugs: cannot tell.** One player has enough answers.
- **What is built.** The engine can now carry a part for the photo shown, starting from its descriptors. It is
  **switched off**: no player sees any change. Switching it on is a decision with a few steps (section 8): fit it
  again with the other parts, check it inside the full engine, publish the new model, and recalculate every player.
- **What to keep in mind.** These answers have been examined before for other questions, so this is a confirmation
  on known ground, not a fresh proof. And the game still chooses which photo to show from the old ratings: this part
  changes what an answer proves, not yet what is asked.

## 1. Declared before reading the log (rule L11)

This section was committed before any row of the log was read for this study. Later sections do not change it; a
departure from it is named where it happens.

### 1.1 What the Elo engine did with the judged ease, and what was dropped [code]

- **The Elo engine's prior** (`model.js` `photoDiff`, `easeMid`, `PDIFF = {W: 5, MID: 3}`; `core/subjects.js`
  `CALIB.ease`): a photo's difficulty is (n × its rating + 5 × its prior) / (n + 5), n the weighed answers the sheet
  holds on it. The prior is its unit's offset plus, for a photo with a judged ease, (its unit's mean ease − its ease) ×
  0.3 logit. So a photo nobody answered sits at its prior, and the prior keeps the weight of 5 answers. The ease is
  centred on the unit asked: it places a photo among its unit's photos and never ranks units
  (`docs/decisions/2026-11-26-judged-ease-within-unit.md`). The weight 0.3 was measured on the fish answers of November
  (REE-85: 0.2 to 0.4).
- **Only the ease was a prior.** The view, the size in the frame, the clarity and the other tags reached the Elo engine
  only through the ease the rubric caps with them (`judging/GRID.md`), and through the draw's order of photos. The
  corals' quality 1 to 3 ordered a view's photos and never entered a difficulty.
- **What the state has** (`core/ability.js` `stateKeys`, `stateQuestion`, `stateParts`): a question's pooled nodes are
  its format, its unit and its photos' species. No key reads the photo, and no served model holds a photo level
  (`tools/sync/src/statemodel.gs`). The draw still reads `photoDiff`; the state's score does not. So the prior was
  not carried into the state when it was switched on (2026-12-08, #1846).

### 1.2 The descriptors each subject's photos carry [measured on the content files of `11cc3741`, no log row]

| Subject | Photos in play | Judged ease 1 to 5 | View | Zoom | Quality |
| --- | --- | --- | --- | --- | --- |
| Fish (`fish-game.json`) | 26,659 | all (`e`) | all: the pose, first tag of `jt` (`p` 15,983, `o` 8,579, `d` 1,478, `h` 589, `t` 30) | all: the size in the frame, sixth tag (`l` 11,693, `m` 10,944, `s` 4,022) | all: the clarity, fifth tag (`s` 21,970, `m` 2,811, `b` 1,878) |
| Sea slugs (`seaslug-game.json`) | 5,121 | all (`e`) | all: the pose (`o` 2,514, `p` 1,160, `d` 1,017, `h` 411, `t` 18, `v` 1) | all: the size (`l` 3,816, `m` 1,043, `s` 262) | all: the clarity (`s` 3,715, `m` 1,302, `b` 104) |
| Corals (`data.json`, `curation.json`, `quality.json`) | 2,334 | none (REE-386's pass has not run) | all: the view the game shows it in, which is its zoom level (Colony 1,295, Close-up 625, Corallites 414) | the same field | 1,860 rated 1 to 3 (Pierre's, else the automatic rating); 474 not rated |

So one mechanism can read every subject, with the descriptors each has: the fish and the sea slugs the four of
Pierre's list, the corals two of them until their photos are judged on the 1 to 5 grid.

### 1.3 The model

The offline fit's own (`tools/studies/ree395/rewrite-pr5/levelfit.py`: `P(right) = g + (1 − g) σ(η)`, every part a
deviation with one spread per level, maximum marginal likelihood under the Laplace approximation). The photo part of a
question q is one more difficulty in η:

    D_photo(q) = w · z(q) + b_shown(q),      b ~ N(0, τ²)

- **`w · z(q)` is the prior mean**: a regression on the descriptors of the photos shown, its weights `w` fitted like
  the fit's other fixed parts (a weak N(0, 10²) prior, as the root's). **`b` is the photo's own part around it**, with
  the fitted spread τ: step 3's `photo` level (a photo shown alone is a node; the set of photos a question shows
  together is one node). So a photo's difficulty is its unit's (and its species') plus the prior its descriptors give
  it, moved by its own answers as much as τ and their number allow: the Bayesian form of the Elo engine's blend, with
  the weights and the prior's trust estimated instead of 0.3 and 5.
- **The descriptors `z` of one photo**, each centred on the mean of the photos in play of its list in the content file
  (a fish's or a sea slug's list in `<subject>-game.json` `photos`; a coral's genus), as the Elo engine centred the ease
  on the unit: the prior places a photo among its unit's photos and never ranks units.

  | Descriptor | Fish and sea slugs | Corals | Coding (before centring) |
  | --- | --- | --- | --- |
  | `ease` | `e` | none | the ease, counted against: − e |
  | `oblique`, `offaxis` (view) | the pose `o`; the poses `h`, `t`, `d`, `v` | none | 1 or 0 each; the reference pose `p` is 0 |
  | `closeup`, `corallites` (view and zoom) | none | the game's view `medium`; `macro` | 1 or 0 each; the colony view is 0 |
  | `small` (zoom) | the size: `l` 0, `m` 1, `s` 2 | none | linear |
  | `soft` (quality) | the clarity: `s` 0, `m` 1, `b` 2 | 3 − the quality (Good 0, Fair 1, Poor 2) | linear |

  Five weights for the fish and the sea slugs, three for the corals. The ordered tags are read as one slope each so
  that the weights stay few; a positive weight means harder.
- **A photo with no descriptor falls back to its unit**: a photo without a record in today's content files, or a
  coral photo not rated, has z = 0 for what it lacks, which is its list's mean. A question that shows several photos
  takes the mean of their z.
- **The weights are fitted on the training players**: in each fold the held-out player's answers take no part in `w`,
  in τ or in any node.

### 1.4 The rows

- **Source.** The sync sheet's Answers tab, read-only through the Google Sheets connector with the fixed fetch plan of
  `tools/sheetdata/extract.js --plan 16343` (the tab's row count in the sheet's metadata at 15:10 Manila on
  2026-12-11): columns A, B to O, R to W and Y from row 2; never P, Q or X. The replies, the extract and the name map
  stay in a private folder outside the repository and are deleted after the runs.
- **Players.** The extract's P1, P2... (column A, a player's devices joined; REE-481). No name reaches an export.
- **Rows of the fit**: every quiz question of every row of the extract, as the fit's loader reads it
  (`rewrite-pr5/prep.js`), per subject. So the runs read more rows than step 3's (rows 4268 to 15974) and the levels'
  (4268 to 11748): the rows before the Device column count now.
- **The base** of each subject: the player side, the formats and the pooled levels on in `params.json` (corals: the
  units and the species; fish: the units). Which levels are in is not decided again; their values are estimated on the
  rows read.

### 1.5 The three forms and the gate

One family per subject, `photo part`, with two levels, under the fit's own forward selection and rule
(`levelfit.py` `select`, `RULE`): players as the unit, each weighing the same; a test player has at least 100 answers
in the subject; each is left out in turn and predicted answer after answer from the others' fit; the gain is the mean
next-answer log-loss without the level minus with it; a level passes when the gate holds (5 test players), its spread
is above 0.02 logits, the mean gain is positive and the one-sided sign-flip test, corrected within the family by
step-down max-T, is at 5%.

| Level | What it is | Its spread for the rule |
| --- | --- | --- |
| `desc` | the descriptor prior alone: `w · z`, no part per photo | the standard deviation of `w · z` over the answers with a descriptor (a regression has no τ; under 0.02 logits it is the model without it) |
| `photo` | step 3's form: a part per photo shown, around 0 | τ |

The three forms Pierre's question needs are then read from the selection's steps:

1. **The descriptor prior alone**: `desc` on the base.
2. **Without descriptors (step 3's form)**: `photo` on the base.
3. **With descriptors**: both. The selection tests the second level on top of the first that passes; the photo part
   with its prior passes when both are on.

**Beside the gate, descriptive, no verdict**: the gain of both levels together against the base, per player, when the
selection did not test it (labelled exploratory); the weights with their standard errors, beside the Elo engine's 0.3
a point of ease; the coverage (answers whose photos all have a descriptor); the answers per photo node; and, per test
player, right minus expected on the answers by the band of the prior (the harder quarter by `w · z`), without and with
the prior.

**One run per subject**, one clock under rule L11's 40-minute cap, under the machine slot (rule W24). A run stopped by
the clock reads "the measure cannot tell". A run is repeated only for a fault in the tools, named in the note, never
to change a choice after seeing a result.

### 1.6 What a result leads to

- **A subject where the photo part passes** (form 3, or form 1 alone): the photo key is built into `stateKeys` and
  `stateQuestion`, and the level into the served model's generator, **switched off** (no rules version switches it on;
  no served model carries it), with tests. Switching it on then takes a refit of the levels with it in, the sheet
  version and its gate, and a rules version per subject, grouped with the refit's other switch-ons.
- **A subject where nothing passes**: the study stops there, and says what would be needed.
- **A subject under the gate**: "the measure cannot tell".

### 1.7 Limits known before the run

- **Not an independent look.** The fish's ease, phase, framing and whole-fish tags were tested as levels on rows 4268
  to 11748 (#1828, all off), the photo and the specimen on rows 4268 to 15974 (#1891), the ease's slope on the fish
  answers of November (REE-85). The correction of this run covers its own two levels only; the rule for repeated looks
  is not settled (the status review's D8).
- **The draw chose the photos by this very prior.** Under the Elo engine the draw aimed a photo at a player by
  `photoDiff`, so hard-judged photos went to stronger players. The players' own parts are in the model and the test is
  on held-out players, but the answers on a low-ease photo are few and come from the strong.
- **Today's records.** The descriptors, the views and the lists are read from today's content files, not those of the
  day of each answer; a photo gone since has no descriptor.
- **A fish asked at its genus or its species** is centred on its family's list, not on that unit's own photos (about 2%
  of the fish answers on step 3's rows).
- **The fit has no memory part**, as in step 3: a photo met again is predicted as if new, on both sides.
- **The ease was judged by agents on a rubric**, and the tags cap it: the tags' weights are what they hold beyond the
  ease.
- **The specimen is not in this family.** Step 3 found the corals' specimen carries what their photo does. This study
  asks Pierre's question, the photo with its prior; whether the node should be the specimen is the refit's.

### 1.8 Amendment, declared before any fit was run: the descriptors and their weights

Added on 2026-12-11 after sections 1.1 to 1.7 were committed (`68be0c73`), **after the rows were fetched and counted
and before any fit, weight or outcome by descriptor was computed**. Sections 1.1 to 1.7 stand except where this one
replaces them.

**What was known when this was written** [measured]: the extract's counts (16,342 rows read, 16,255 kept, 87 of
devices never signed in; 17 players) and the loader's (16,239 quiz answers: corals 7,430 from 17 players, 15 of them
with 100 answers or more; fish 8,641 from 13 players, 12 with 100 or more; sea slugs 168 from 2 players, 1 with 100 or
more; answers none of whose photos has a descriptor today: corals 89, fish 608, sea slugs 0). No right or wrong answer
was read against a descriptor.

**Why.** The integrator passed on the audit of what the state dropped (REE-495, PR #1919,
`docs/reviews/2026-12-11-what-the-state-dropped.md`): the reference model's descriptors of a photo are "view, framing,
the seven judged tags (pose, whole, light, colour loss, sharpness, size in the frame, count), the ease index, crop"
(`2026-12-05-engine-reference-model-synthesis.md` section 5), its photo part is
`β_x = ωᵀ (z(x) − z̄(taxon)) + ε_x` (section 6.3), and five of the fish's seven tags were never read on the log.
Section 1.3's table took three of the seven tags by hand. This amendment takes the reference's list as it is.

**The descriptors**, replacing section 1.3's table; each is centred on its list's mean as before:

| Descriptor | Fish and sea slugs | Corals | Columns |
| --- | --- | --- | --- |
| The ease index | `e` | none | one: − e, so its weight is logits a point of ease |
| The seven judged tags (the pose is the view and the framing; the size in the frame is the zoom) | `jt`, positions 1 to 7 | none on the photos in play | one per value a tag takes: 1 for the photo's own value, 0 for the others |
| The view, which is the zoom level | none | the game's view | one per view |
| The quality | in the tags (clarity, light, colour loss) | 1 to 3 when rated | one per value |
| Crop | the record's `cr` | the crop in `curation.json` | one: 1 when the photo in play is a crop of its original |

Coverage on the content files of `11cc3741` [measured, no log row]: fish, all 26,659 photos carry the ease and the
seven tags, 118 are cropped; sea slugs, all 5,121 carry the ease and the tags, none is cropped; corals, 2,334 photo
records carry a view, 1,860 a quality, 322 are cropped. The 2,334 are every coral record the fit's reader describes,
game genera and Key-only ones, in a slot or not: section 1.2 called them "in play", which is too narrow a word.

**The weights are shrunk.** With one column per value, a subject has up to 27 weights, and the columns of one tag are
tied once centred. So the weights of a subject are drawn around 0 with **one fitted spread**, in logits, estimated with
the fit's other spreads (each fold on its training players): a descriptor the answers do not support keeps a weight
near 0, and no weight is set by hand. This replaces section 1.3's weak prior. The figure the rule reads as the spread
of `desc` stays section 1.5's: the standard deviation of `w · z` over the answers with a descriptor.

**Nothing else changes**: the rows, the base, the two levels, the forward selection, the rule, the readings beside the
gate, one run per subject.

## 2. What the log holds [measured]

Read on 2026-12-11 at about 15:15 Manila: sheet rows 2 to 16343, the tab's last row then. The time column is in the
extract but was not read by this study, so this note gives no date for the rows.

| | Answers of the fit | Players | Test players (100 answers or more) | Answers whose every photo has a descriptor today | With none | With several photos | The gate |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fish | 8,641 | 13 | 12 | 8,033 | 608 | 0 | read |
| Corals | 7,430 | 17 | 15 | 7,341 | 89 | 1,615 | read |
| Sea slugs | 168 | 2 | 1 | 168 | 0 | 0 | the measure cannot tell |

- The extract: 16,342 rows read, 16,255 kept; 87 are devices that never signed in, no player. The loader leaves out 16
  rows that are not quiz questions (a wink, a live answer).
- An answer with no descriptor shows a photo that today's content files no longer hold: it falls back to its unit.
- The player is the unit (REE-481): a player's devices are joined, and the rows before the Device column count. So
  the fish have 12 test players where step 3 had 5 devices on its rows, and the corals 15 where it had 10.

## 3. The verdicts [measured]

Gains are nats per answer: the held-out player's mean next-answer log-loss without the level minus with it, then the
mean over the test players, each weighing the same. "p" is the level's own one-sided sign-flip p over the players,
"max-T" its p adjusted within the family. The intervals are 95%, Student's t over the players.

**Fish** (base: the player side, the formats, the units; held-out log-loss of the base 0.4028).

| Step | Level | What it tests | Spread | Gain, 95% interval | Better, worse | p | max-T | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | `desc` | the descriptor prior alone | 0.12 (the weights' own spread 0.12 [0.05, 0.32]) | +0.00058 [+0.00019, +0.00097] | 11, 1 | 0.0022 | 0.0022 | passes |
| 0 | `photo` | without descriptors (step 3's form) | 0.32 [0.14, 0.72] | +0.00054 [+0.00027, +0.00081] | 11, 1 | 0.0010 | 0.0012 | passes, switched on first (the smaller adjusted p) |
| 1 | `desc` on top of `photo` | the prior of a photo part that learns | 0.12 | +0.00050 [+0.00010, +0.00089] | 9, 3 | 0.0103 | 0.0103 | passes, switched on |

**The fish's three forms**: the prior alone passes; the photo part without descriptors passes; with descriptors, both
levels are on, so the photo part with its prior passes. Both together against the base (descriptive, not a test of
the rule): +0.00103, 11 players better and 1 worse, log-loss 0.4028 to 0.4017.

**Corals** (base: the player side, the formats, the units, the species; held-out log-loss of the base 0.4621).

| Step | Level | What it tests | Spread | Gain, 95% interval | Better, worse | p | max-T | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | `desc` | the descriptor prior alone (view, quality, crop) | 0.07 (the weights' own spread 0.08 [0.02, 0.33]) | −0.00017 [−0.00085, +0.00051] | 7, 8 | 0.70 | 0.70 | off, within chance |
| 0 | `photo` | without descriptors (step 3's form) | 0.55 [0.41, 0.73] | +0.00337 [+0.00050, +0.00624] | 14, 1 | 0.013 | 0.024 | passes, switched on |
| 1 | `desc` on top of `photo` | the prior of a photo part that learns | 0.06 | −0.00021 [−0.00075, +0.00034] | 6, 9 | 0.76 | 0.76 | off, within chance |

**The corals' three forms**: the prior alone does not pass; the photo part without descriptors passes; with their
descriptors it predicts no better than without (both together against the base: +0.00316, 14 and 1, less than the
photo alone).

**Sea slugs**: one test player. The measure cannot tell; both levels are off.

## 4. The readings beside the gate [measured; descriptive, no verdict]

**The fish's weights** (logits; a positive weight is harder; the fit with both levels on; each with its standard
error). The ease: **+0.064 ± 0.053 a point**, against the Elo engine's 0.3. The largest of the others: clarity medium
+0.105 ± 0.104, no colour loss +0.105 ± 0.092, one fish alone +0.098 ± 0.098, a partial fish +0.093 ± 0.111 (a whole
one −0.093), a large fish −0.076 ± 0.092, a medium one +0.067 ± 0.088; the crop +0.019 ± 0.118; every pose within
0.04 of 0. **No weight stands apart from 0 on its own**: each is about one standard error or less. The set passes;
no single descriptor does [inferred]. All 25 weights are in `prior.json`.

- The ease is one of the tags' own summary (the rubric caps it by them), and the weights are shrunk together, so its
  weight here is what it holds beside the tags, not its whole worth [inferred]. REE-85's slope on the November answers
  was 0.19 to 0.24 a point with the ease alone in the model.
- What the prior gives an answer has a standard deviation of 0.12 logit over the fish answers. At a chance of 85%, a
  photo one such step harder is expected at 83.4% [arithmetic].

**Right minus expected, the mean over the players, in points** (the fish; `desc` on top of `photo`):

| Answers | Number | Without the prior | With it |
| --- | --- | --- | --- |
| Photos judged hard (ease 1 and 2) | 1,384 | −0.8 | +0.2 |
| Ease 3 | 1,314 | +0.5 | +1.2 |
| Photos judged easy (ease 4 and 5) | 5,334 | +1.0 | +0.8 |
| The quarter of each player's answers the prior lowers most | 2,139 | −1.3 | +0.1 |

The prior takes up the shortfall on the photos judged hard, and overshoots on the middle band. On the hard quarter 6
players of 12 are under their estimate without it, and 4 are nearer 0 with it: the mean improves, most players do not
[exploratory, uncorrected]. The reading by band of the ease was not in the declaration (section 5).

**The photo's own part.**

| | Nodes | Median answers a node | Nodes with 5 answers or more | Answers on a node two test players or more met | Nodes 0.1 logit or more from their prior | 0.3 or more | Range |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fish | 5,954 | 1 | 91 | 47% | 57 | 0 | −0.12 to +0.23 |
| Corals | 1,772 | 4 | 678 | 94% | 944 | 109 | −0.67 to +0.85 |

- **Fish**: with one answer a photo, no photo moves far; the part passes because many small moves point the right
  way for 11 players of 12. On the quarter of a player's answers it lowers most, the players are 2.1 points under the
  estimate without it and 1.8 with it (10 of 12 nearer 0).
- **Corals**: the photos are met four times each, and the part holds real differences. On its hard quarter the
  players are 2.1 points under the estimate without it and 0.3 over with it (11 of 15 under without it, 8 nearer 0
  with it). Step 3 found the same part on 10 devices and rows 4268 to 11748 (+0.0022, 9 of 10), and found that it is
  the specimen's.
- **The corals' weights**: every one within one standard error of 0 (the colony view +0.056 ± 0.069, the quality
  Fair +0.057 ± 0.069, Good −0.052 ± 0.070, the crop +0.002 ± 0.069).

## 5. Departures from the declaration, and faults

- **The amendment of section 1.8**, made after the rows were counted and before any fit: the reference model's
  descriptors and shrunk weights replaced section 1.3's three tags and weak prior. The first form was never fitted.
- **The reading by band of the judged ease** (section 4) was added with the tool; section 1.5 declared only the
  harder quarter by the prior. Exploratory.
- **The loader was changed after the runs, with no change to its output.** A photo's columns are now read through the
  core's one reader (`core.js` `statePhotoDesc`), which the game and the replays use, instead of a copy in `prep.js`.
  The export made again is byte for byte the one the runs read (`cmp`).
- **The record keeps a summary of the photo nodes, not the nodes.** The runs wrote 7,726 nodes (399 KB); the record
  was written again from the runs' private reports with their count, range and shifts only (9 KB), every other figure
  checked equal. A refit estimates the nodes again before anything is served.
- **The order of the checks.** The tool's test on made-up players ran under the machine slot before the three real
  runs (section 9). The fish ran in about 730 s, the corals in about 455 s, each once.
- **No fault was found in the tools**, and no run was repeated.

## 6. What the data cannot tell, and what would

1. **Whether it holds on new answers.** These rows were examined before: the fish's ease and three tags as groupings
   (#1828), the photo and the specimen (#1891), the ease's slope (REE-85). This run corrects for its own two levels
   only. The next answers, read under a rule for repeated looks (the status review's D8), are the confirmation.
2. **Which descriptor matters.** No weight stands apart from 0. More answers on photos judged hard would tell: the
   draw showed them rarely (1,384 answers at ease 1 and 2 against 5,334 at 4 and 5) and mostly to strong players.
3. **The corals' prior.** Their photos carry a view, a quality for four in five and a crop, and none of these
   predicts. The descriptor that works for the fish, the judged ease on the shared grid, is not on their photos:
   REE-386's calibration batch judged 142 of them, and the rest of the pass waits on Pierre there. After that pass the same two
   commands judge the corals again.
4. **The sea slugs.** Their photos carry every descriptor; they have 168 answers and one test player. It takes four
   more players with 100 answers.
5. **The photo against its specimen and against memory.** The fit has no memory part and this family has no specimen
   level. For the corals step 3 found the specimen carries the photo's signal; the state's replay, which holds the
   photo memory, is where the three are told apart.
6. **A photo's part for the fish, photo by photo.** With one answer a photo the nodes barely move; the part is real
   in the mean and nearly empty for any one photo. It fills only as photos are met again.

## 7. What is built, switched off [code]

- **The photo node** (`core/ability.js` `stateKeys`): a question's pooled nodes now include `photo`, the photos it
  shows as one node (a photo alone itself; the set shown together one node, sorted and joined), in the game's question
  (`stateQuestion`) and in every replay's row (`core/replay.js` `stateOpt`) alike.
- **The descriptors** (`statePhotoDesc`, `stateDesc`): a photo's columns from its record's own fields (the ease `e`,
  the tags `jt`, the crop `cr`; a view and a quality where a record names them), the one reader the offline fit's
  loader uses too; a question carries the mean over its photos (`desc`), only under a model one of whose levels
  reads it (`statePriored`), so today's questions compute none. A replay's photo map keeps a record's descriptor
  fields third (`statePhotoMap`).
- **The prior** (`statePrior`, read by `stateParts`): a pooled level that carries weights (`w`) and each unit's centre
  (`c`) starts a photo it holds no node for at `w · z − c[unit]`, the descriptors' value centred on the unit asked. A
  photo with no descriptor starts at its unit's value. A node the level holds is read as served.
- **The served model's generator** (`tools/studies/ree395/switchon/served.js` `photoOf`): writes the level from the
  fit's two levels, only what is on (the prior alone: weights and centres, no node; the photo's own part: its spread
  and nodes, each at its prior plus its effect). `build()` hands it no level, so `statemodel.gs` is unchanged.
- **Switched off by construction**: no served model has a level named `photo` or a level with weights, so every score,
  replay and reply is what it was (`tests/statephoto.test.js`: under each served model, a photo with and without its
  descriptor fields scores the same to the byte). The sheet script's copy of the core changed, so it takes a version
  (rule D3, `tools/sync/changes/`); its own code did not.
- **Centred on the unit asked.** The fit centred a photo on its list in the content file, which is the family's. For a
  family question that is the unit asked. A fish asked at its genus or species (about 2% of the answers) would take its
  family's centre: the refit hands `photoOf` one centre per unit, the family's for the units under it.

## 8. What a switch-on takes

Nothing is switched on. For the fish (the photo part with its prior) and the corals (the photo part, no prior):

1. **A refit of the levels with the part in** (`levelfit.py run`: `desc` and `photo` among its stages), so that
   `params.json` holds the weights and the nodes on the rows of that refit. A rule for repeated looks first (D8), since
   this pass is on rows examined before.
2. **The state's replay with the part beside the photo memory** (`rewrite-pr6/replay.js`): the acceptance of a part
   in the state is that replay's, as for the memory (#1834) and the guess (#1851). For the corals it also settles
   the specimen against the photo (step 3) and the scale k of the memory.
3. **The centres**, computed from the content files (each unit's mean descriptors times the weights; a genus or a
   species unit takes its family's), handed to `served.js` `photoOf`; `build()` then adds the level and
   `statemodel.gs` changes: a sheet script version (rule D3). No new gate: a device scores with the state only when the
   script serves the very model its rules version names (rule D4, `core.js` `stateModelOf`).
4. **A rules version per subject** naming the new model (`FISH_RVS`, `RVS`; rule D5), every player replayed silently.
5. **The size of the reply.** The prior alone is 25 weights and one centre a unit: about 3 KB for the fish
   [arithmetic]. The nodes at #1843's 43 bytes each: 5,954 fish nodes are about 256 KB and 1,772 coral nodes about
   76 KB [arithmetic, not measured]. The fish's nodes are not worth serving as they are (57 stand 0.1 logit from their
   prior, none 0.3): serve the prior alone, or the nodes that moved. A decision of the refit.
6. **The draw.** The bracket still reads the old photo ratings (the status review's D1). Until it reads the state's
   prediction, this part changes what an answer proves and not which photo is asked.
7. **For the corals' descriptors**, nothing now: they did not pass. If they pass after REE-386, the game's coral
   records need their view and quality on the question (`vw`, `ql`), which they do not carry today.

## 9. What was checked, and how

- **The fit is unchanged for every level it had**: `levelfit.py --check` passes on the committed `params.json` after
  the regression part was added, and `photofit.py --check` on step 3's record.
- **The record is what the rule gives**: `priorfit.py --check` applies `levelfit.py` `RULE` again to the recorded
  per-player gains of every step; changed copies fail (`tools/studies/ree395/photo-prior/prior.test.js`).
- **The tool finds what is planted** (`priorfit.test.js`, `test_prior.py`: 8 made-up players of 220 answers, run under
  the machine slot before the real runs). Descriptors worth 0.6 logit a point of ease and 0.8 for an oblique pose,
  photos met about once: the prior switches on (8 of 8 players, adjusted p 0.004; the ease found at 0.61 ± 0.06) and
  the photo's part, tested on top, has no spread. The same with a part of 1.2 per photo on 60 photos: both switch on.
  Nothing planted: nothing switches on.
- **The loader** on made-up records (the columns, the centring on the list, a question's mean, the fallback) and on
  the real files (every fish and sea slug photo in play carries the ease and the seven tags).
- **The core** (`tests/statephoto.test.js`, through `tests/load.js` for the game's question): the node, the
  descriptors, the prior's arithmetic and its centring, a replay's row against the game's question, the generator's
  level read by the core, and that nothing moves under the served models.
- **Not checked**: the dates of the rows; the part inside the state's replay (item 2 of section 8); the size of a
  served reply with the level in; a coral question's view and quality on the device.
