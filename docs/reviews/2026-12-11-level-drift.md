# Why the fitted level drift differs between corals and fish, and whether the state should learn it (REE-485, 2026-12-11)

**Status: a study with its tools (offline, REE-485, under REE-474; part of REE-395).** Nothing here is served, switches
a part on, changes the app, a sheet tab or a rule. Written against `origin/main` at `0f9b7d6e`, with #1908's
`tools/sheetdata/` merged in. No player is named (rule D2): players appear only as local labels in memory, and the
name map stays in a private file outside the repository. Tools: [tools/studies/ree485/](../../tools/studies/ree485/README.md).

**Pierre's words this study answers** (2026-12-11, Manila time; player names left out).

- 13:36, on the refit #1911. On a small drift, where the level settles and the margin shrinks: «Et c'est pas ça qu'on
  veut?». «Pourquoi c'est un réglage en dur plutôt qu'un paramètre dynamique?». On the corals' fit choosing a drift ten
  times larger: «Pourquoi???? Je ne comprend pas». On keeping today's value for corals and the new one for fish: «Non!
  Le moteur doit fonctionner pareil partout. Du coup je veux qu'on comprenne le problème plutôt que de l'accepter comme
  acquis, et qu'on le règle». On the computed guess failing: «Je suis septique».
- 13:40 (relayed by the integrator), on a right answer on a photo seen before being memory or a rise in level:
  «Probablement un peu des deux. Et beaucoup sur "il se souvient" notamment s'il y a peu d'observations différentes
  pour une unité qui lui ont été proposées récemment». On learning: «Du coup on ne prévoit toujours pas de variable
  pour l'apprentissage dans le modèle?», and «Ben oui» to "a fast-learning beginner should move a lot, a settled player
  hardly at all".
- 13:44 (relayed), two readings to test as hypotheses. The coral player of 578 answers: «C'est pas un niveau qui bouge
  beaucoup, c'est l'ouverture des genres qui a fortement impacté son taux de réussite avant qu'il n'arrive à se
  rattraper. C'est un joueur qui était vraiment débutant, que l'on n'a pas su accompagner correctement dans sa
  progression, et qui a quand même réussi à beaucoup apprendre malgré ces bâtons dans les roues». The coral player of
  136 answers: «Du coup elle a trop peu de réponses pour être pertinente».

**Labels (rule W11).** [measured]: computed on the log by the tools of this PR. [code]: read in the repository.
[arithmetic]: follows from numbers in the repository or measured here. [inferred]: this note's reading of a measure.
[guess]: not checked.

## Summary

Written after the runs (section 2 onward). Section 1 was committed before any row was read.

## 1. Declared before reading the log (rule L11)

Committed and pushed before any row of the Answers tab was read for this study. What departs from it afterwards is
listed in section 2, where it happens.

### 1.1 The questions, and what kind they are

Values and effects on the real log (rules L11, L12): no simulation decides any of them. Players are the unit, and
nothing is judged pooled over answers.

1. Why the level's drift, fitted as one number per subject with each player weighing the same, comes out ten times
   above today's value for the corals and ten times under it for the fish.
2. What, in a right answer on a photo seen again, is memory of the photo and what is a rise of the level.
3. Whether a drift the state learns for each player, without or with a direction, predicts held-out players better
   than one number per subject, in both subjects, with one mechanism and nothing set by hand.
4. Why the computed guess passed on #1851's rows and not on whole histories, and what the test can see at this size.

**Words.** The *drift* is the state's process noise on the player's level (`core.js` `stateParts`, `M.p.root[1]`): the
variance added to the level before each answer, in logits squared per answer. The *photo memory* is the state's part
per observation shown (`M.p.photo`). A *history* is one player's answers in one subject.

### 1.2 The rows

- The sync sheet's Answers tab, read-only through the Google Sheets connector, from row 2 to the tab's last row when
  read, by the fixed plan of `tools/sheetdata/extract.js` (#1908, merged into this branch): columns A, B to O, R to W
  and Y. **Never read**: P (Typed), Q (Retyped right), X (Rejected tries), the Activity tab, any other name column.
- Each answer is linked to its player; a player's devices are joined; the rows before the Device column are kept.
  Rows of a device never signed in and of a deleted account are dropped by the extract, with their counts.
- The replies, the extract, the exports, the folds and the name map stay in a private folder outside the repository
  and are deleted after the runs. Names never reach a file of the repository, the PR, Linear or the hand-back.
- A test player has at least 100 answers the fit reads in the subject (`levelfit.py` `RULE`); under 5 test players a
  subject reads "the measure cannot tell".

### 1.3 The instruments: the existing ones, with options

No second filter and no copy of one.

- **The fit's held-out filter**, `tools/studies/ree395/rewrite-pr5/levelfit.py` `predict`: a player's level and unit
  parts filtered from their own earlier answers, the pooled side being the fit of the other players
  (`rewrite-pr6/folds.py`, its `pure` variant: no practice curve). It reads every answer the fit reads, so the rows
  logged before the scoring record count. It gains two options, off by default (the filter is then what it was, to
  the last digit):
  - `side.vol`: the level's drift learned per player (1.6);
  - `side.learn`: which answers move the parts (1.5); an answer left out is still predicted.
  A player's learned direction (1.6) uses the filter's existing per-player slope (`slope:`, REE-474) with another
  weight; the filter is not changed for it.
- **The state's own replay**, `rewrite-pr6/replay.js` and `photo-memory/replay.js` (`core.js` `replayProgress`,
  `stateStep`), called and not changed: the equal-player loss over a grid of drifts and of memory spreads, per player,
  which is where #1911's coral value comes from. It reads the answers with a logged Expected and a scoring record.
- **The computed guess's judge**, `rewrite-pr7/replay.js`, run as it is, from this checkout (today's served models)
  and from #1911's (the refit's).

The filter has no photo memory and reads the pooled side without its uncertainty; the replay has both. Where both can
give a figure (a fixed drift, no memory), both are reported.

### 1.4 Question 1: why the subjects differ

**The fixed values, first.** For each subject: the drift that gives the other players the lowest mean next-answer
log-loss, by the search of `replay.js` `noises` (the level's and the unit's, from 10⁻⁶ to 1, 0 tried too), in the
filter and, on a grid, in the replay. Three weightings of the players' losses:

- **answers pooled**: each answer weighs the same. This is the likelihood of one value common to every player.
- **players equal** (#1911's): each player's mean, then the mean over the players, among every player, and among the
  histories of at least 100 answers.
- **random-effects weights**: a player of n answers weighs n / (n + c), with c the ratio of the variance of one
  answer's loss difference within a player to the variance between players of their true mean difference (the
  DerSimonian and Laird estimate), on the contrast between no drift and a drift of 0.001. For n far under c a player
  weighs by their answers; far above it, every player weighs the same. c is computed, not chosen. **Declared now:**
  this is the weighting this note takes as the principled one, because it is what follows from stating both
  uncertainties (a short history is known loosely; players differ); the two others are its two limits (c infinite, c
  zero). The contrast's 0.001 is a convention, flagged; 0.0001 is read beside it.

Each estimate is reported with its value when each test player is left out in turn. A **carrier** is a player whose
leaving out moves the players-equal estimate by a factor of 3 or more. The two coral players of #1911 are found again
by their answer counts (578 and 136 in that run).

**Per history** (every test player of both subjects; one unlabeled line each, ordered by answer count), under their
fold's pooled side:

- **Their own drift**: the drift on the grid 0, 10⁻⁵, 3·10⁻⁵, 10⁻⁴, 3·10⁻⁴, 10⁻³, 3·10⁻³, 10⁻², 3·10⁻², 10⁻¹ that
  gives their own answers the lowest log-loss (unit drift 0), and the gain over no drift, per answer and in total.
  A history **asks for a drift** when that total gain is at least 1.92 nats (half of 3.84, the 5% point of a
  likelihood ratio on one number). Descriptive: the value is chosen on the answers it is read on.
- **Where their gain falls.** The per-answer gain of their own drift over none, summed over groups of answers, each
  group's share of the gain over its share of the answers (above 1: the drift helps there more than elsewhere):
  - the first 100 answers, against the later ones (finding the level);
  - the first 20 answers after a break of a day or more, against the others (long breaks);
  - answers that show an observation met before, against never met (repeats);
  - answers on a **newly opened unit**, against an established one (Pierre's hypothesis for the 578-answer player). A
    unit is newly opened for a player until the filter's variance of that unit part has fallen to half its start; the
    number of answers this takes comes from the filter and is reported (its median, its range). The half is a
    convention, flagged;
  - by format.
- **What the candidates predict, measured**:
  - *fast learning*: right minus expected by fifths of the history under a constant level (the no-drift filter's last
    state, applied to every answer): the rise from the first fifth to the last, and the range between fifths;
  - *long breaks*: breaks of a day or more, the longest, and the mean of right minus expected over the 20 answers
    after each break minus the 20 before;
  - *repeats*: the share of answers that show an observation met before;
  - *few units, and their opening*: units met, answers per unit, and per block of 100 answers the units opened in the
    block and the share right on newly opened and on established units. The 578-answer history is described in the
    note, unlabeled;
  - *the start*: the distance of the history's last level from the pooled mean, in player spreads (a player far from
    the mean needs the level to move further than the prior allows).
  Each against the history's own gain from drift: Spearman's rank correlation over the test players, per subject,
  descriptive.

**Four counterfactuals**, each the players-equal estimate (and each history's own drift) computed again:

- C1, *without the repeats*: only answers on observations never met move the parts and are judged (`side.learn`).
- C2, *without the start*: the first 100 answers move the parts and are not judged.
- C3, *without the newly opened units' answers in the judgment*, and, apart, with the unit part's starting spread
  searched together with the drift (whether the unit parts would absorb what the level's drift absorbs).
- C4, *with the unit's own drift searched too* against the level's alone.

**A cause is named** for a carrier when its counterfactual brings the history's own drift under 0.001 or its total
gain under 1.92 nats, and for the subject when it brings the players-equal estimate within a factor of 3 of the
answers-pooled one. Several may hold; none may. What holds for no counterfactual is reported as not explained.

### 1.5 Question 2: drift against photo memory

An answer is **seen again** when it shows an observation the player was shown before (as `photo-memory/replay.js`
`met`), else **never seen**.

- **A level that only new photos move** (`side.learn`: never-seen answers move the parts; every answer is predicted).
  What this level says of a seen-again answer holds no memory of that photo, and the level's rise is what new photos
  show.
- **M1, the size of the memory.** Per player with at least 10 seen-again answers: the mean of right minus expected on
  seen-again answers minus the same on never-seen answers, under that level, without drift. The mean over the players,
  its interval, the exact sign-flip test, per subject. Split by the last outcome on the photo (missed, right) beside,
  with a named limit: the split selects photos by their difficulty, which this model does not hold, so its two halves
  are biased apart; the unsplit figure is biased against memory if missed photos return more often [inferred].
- **M2, Pierre's hypothesis: memory is stronger when few different observations of the unit were shown recently.** For
  each seen-again answer, the number of distinct observations of its unit shown to the player in their previous 20
  answers on that unit. Seen-again answers are split at the pooled median of that number (few: at or under it), a split
  on the count alone. Per player with at least 10 in each half: right minus expected, few minus many. Pierre's
  direction is few above many: the mean over the players and the one-sided sign-flip test, per subject; under 5 such
  players, the measure cannot tell. The window of 20 is a convention, flagged; 10 and 50 are read beside it,
  exploratory.
- **M3, the drift without the repeats** is C1 above: if the corals' players-equal drift falls by a factor of 3 or more
  when repeats neither move the level nor are judged, the drift stood in for memory by that much.
- **M4, in the state's own replay**: the players' losses over the grid of drifts with the memory at 0 and at today's
  served spread, and the memory spread that predicts the returns best (a grid from 0 to 2) at drift 0, today's served
  drift and #1911's value. The returns' loss is read with answers pooled, and with players equal among those of at
  least 10 returns (#1911's search gave a player of one return the weight of one of 400; the count of returns per
  player is reported).

### 1.6 Question 3: a drift the state learns per player, and a direction

**The arms**, each a way to set the drift of the level. Each number an arm needs is estimated on the other players,
by the lowest mean next-answer log-loss, players equal among the histories of at least 100 answers.

| Arm | The level's drift | Numbers estimated |
| --- | --- | --- |
| `none` | 0 | none |
| `subject` | one number per subject (#1911's design; the reference) | the level's and the unit's drift, per subject |
| `shared` | one number for every subject | the level's and the unit's drift, on the players of both subjects together |
| `vol` | learned per player, with no direction | a starting drift and a rate of change, for every subject together |
| `dir` | `shared`'s, and a rise the state learns per player | the mean and the spread of that rise and its fading, for every subject together |
| `vol+dir` (exploratory) | both | those of `vol` and `dir`, as found |

- **`vol`, after Glicko-2's volatility** (Glickman, M. E. 2012, *Example of the Glicko-2 system*,
  glicko.net/glicko/glicko2.pdf; the model is Glickman, M. E. 2001, Dynamic paired comparison models with stochastic
  variances, *Journal of Applied Statistics* 28, 673–689). The state holds one more number per player, their
  volatility σ², which is the drift added to their level before each answer. After each answer it is updated by
  Glicko-2's step 5 with one answer as the rating period: Δ = the answer's surprise over its information, v = 1 over
  that information, φ² = the variance of the answer's logit, and the new ln σ² is the root of Glickman's function f
  with the constraint τ. An answer more surprising than the uncertainty allows raises σ²; answers as expected lower it.
  The new value is used from the next answer on, so every prediction uses only earlier answers. Two numbers, the
  starting σ² and τ, are estimated on the other players of both subjects together. With τ at 0 this arm is `shared`.
  The unit's drift is `shared`'s.
- **`dir`, a learning direction.** One more part per player: how far a unit rises for them as they practise it. An
  answer on a unit the player has answered n times before reads that part times 1 − ρⁿ, so the expected rise per answer
  is largest on a unit just opened and fades as the unit settles; a player whose units are all practised is expected
  to rise no more. The part starts at the players' mean rise with its spread and is filtered from the player's own
  answers like their level (the filter's `slope:` part, REE-474). Three numbers, the mean, the spread and the
  half-life of the fading, are estimated on the other players of both subjects together; the drifts are `shared`'s.
  With the mean and the spread at 0 this arm is `shared`. **Prior evidence, not repeated**: REE-474's `grow_u` (a
  per-player slope on the log of the answers on the unit, per subject, by marginal likelihood) and study B's
  diminishing gains (REE-480, #1912) did not pass. What differs here: the fading's time scale is estimated, the
  numbers are shared by the subjects and found by held-out prediction, and the arm is judged against a learned drift.
  No root-level direction is built: REE-474 found none (a negative slope on the answers in the subject).

**The judge** (the fit's gate, `levelfit.py` `RULE`, unchanged). Each test player is left out in turn: the pooled side
is their fold's, every number of their arm comes from the other players, their own parts are filtered from their
earlier answers only. The gain of arm A over arm B is the player's mean next-answer log-loss under B minus under A.
A passes against B when the mean gain is positive and the one-sided exact sign-flip test over the players is at 5%,
per subject.

- **The primary family**, per subject, corrected by step-down max-T (`levelfit.py` `maxt`): `vol` over `subject`,
  `dir` over `subject`, `dir` over `vol`.
- **Beside it**, each alone, reported with its interval and two-sided p: `shared` against `subject`, `shared` against
  `none`, `vol` and `dir` against `shared`, `vol+dir` against each.

**The recommendation, by a rule fixed now.** One mechanism for every subject (Pierre, 13:36).

1. `vol` or `dir` is recommended when it passes against `subject` in at least one subject, is not worse than it in
   the other (a mean gain at or above 0, or below 0 with a two-sided p above 5%), and the same against `shared`. If
   both qualify, `dir` when it passes over `vol`, else `vol` (rule L11: the simpler).
2. Otherwise `shared`, one estimated number for every subject, unless it is worse than `subject` beyond chance in a
   subject (a negative mean gain with a two-sided p at or under 5%). Its value is then the random-effects estimate of
   1.4 on every player.
3. If `shared` is worse beyond chance in a subject, the note says that no arm tested serves both subjects, and what
   question 1's causes point to.

A learned part that does not pass stays out, as every part of the rewrite does. The value of a fixed drift is an
estimate, 0 included; `none` is read beside it and is not a candidate on its own (with no drift a level stops
following a player for good).

**What #1911 would serve under each outcome**: the numbers on every player, and the floor of the level's band they
give for each subject (the fixed point of the state's step at the mean information per answer of the test players
past their 500th answer, in points shown, as #1911 read it).

### 1.7 Question 4: the computed guess

The judge is `rewrite-pr7/replay.js`, arm `classes` against `state` (the declared arm of #1911, REE-438), per player.
Four runs, two factors:

| | Today's served coral state (drift 0.000347, memory 0.98) | The refit's (#1911: drift 0.00408, memory 0.02) |
| --- | --- | --- |
| Sheet rows 4268 to 11748 (#1851's rows), linked by player | run 1 | run 2 |
| Whole histories | run 3 | run 4 (#1911's own) |

- Per run: the mean gain, its interval, the players better and worse, the one-sided p. Run 1 is expected to
  reproduce #1851 up to the player link (#1851 read devices), and run 4 #1911 up to the rows dropped since.
- **What turned it**: the change of the result along each factor, and on run 3 and 4 the players split into those
  with at least 100 answers in rows 4268 to 11748 and the players the whole histories add.
- **Power.** For each run, from its players' gains: the share of 10,000 resamples of the players (with replacement,
  their gains recentred on a true mean δ) in which the one-sided sign-flip test is at 5%, for δ at #1851's gain
  (+0.0058 nats per answer) and for the δ that gives 80%. A test with under 50% at #1851's gain is said unable to
  see a gain of that size.
- The fish are read the same way and reported; nothing is switched on.

### 1.8 What is concluded from what, and limits known before the run

- Readings per history are descriptions. The gates are the players' paired tests above. With n players the exact
  test's smallest p is 1 / 2ⁿ.
- The app asks near an aimed success rate: a player's level, the difficulty served and the photos that return move
  together. Questions 1 and 2 are about exactly that; where a reading cannot separate them, the note says so.
- The pooled side is fitted on the whole period with the test player left out, and the numbers of each arm are
  estimated with it held, on players whose answers are already in it.
- The filter keeps no covariance between parts, as the state does not.
- `vol` uses one answer as Glicko-2's rating period, where Glickman advises 10 to 15 games: the step is then small and
  noisy, and τ is what bounds it. A period of several answers is not tested.
- One clock per run, rule L11's 40-minute cap, each heavy run under the machine slot (rule W24). A run stopped by
  the clock reads "the measure cannot tell". A run is repeated only for a fault in the tools, named in section 2.
- Sea slugs: too few players (one test player on 2026-12-11); every line reads "the measure cannot tell".
