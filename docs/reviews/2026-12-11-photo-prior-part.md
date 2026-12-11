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

Written after the run: section 3.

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
