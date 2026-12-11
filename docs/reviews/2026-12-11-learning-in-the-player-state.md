# Why the player state misses learning, and what would fix it (REE-474, 2026-12-11)

**Status: a study with its fit code (offline, REE-474, part of REE-395).** Nothing here is served, switches a part on,
changes the app, a sheet tab or a rule. Written against `origin/main` at `9e43cd44`. No player is named (rule D2):
devices stand in for players and appear only as local labels D1, D2..., never committed. Scripts:
[tools/studies/ree474/](../../tools/studies/ree474/README.md).

**Pierre's words this study answers** (REE-474, his comment of 2026-12-11 08:53 Manila; player names left out):
«Ce que j'observe sur le graphe du ELO du Journey c'est que le "niveau" ne progresse pas et que l'incertitude ne
diminue pas, meme apres 1000-2000 questions. Ce qui n'est juste pas possible. [Two players] ont commencé comme
debutants et je te garanti qu'apres avoir joué des heures et des heures a l'app leur niveau reel a progressé. Du coup
il y a clairement quelque chose qu'on ne modelise pas correctement dans le moteur … Le moteur ne s'ajuste pas bien au
vrai niveau, et ne tient pas compte de l'apprentissage». And on 2026-12-10 16:36: «leur niveau il a forcément augmenté
entre le début de la session et la fin de la session». Decided on 2026-12-11 at 08:53, on putting REE-474 into the
rewrite right after step 2: «oui!!!».

**Labels (rule W11).** [measured]: computed on the log by the tools of this PR. [code]: read in the repository.
[arithmetic]: follows from numbers in the repository. [inferred]: this note's reading of a measure. [guess]: not
checked.

## Summary

**Re-run on whole histories, linked by player (REE-481; section 10).** No part passes in either subject: the corals'
photo difficulty, the one part that passed below, does not on the whole log (+0.00004 nats, 9 of 15 players better,
p 0.49). Each player's own rate of learning a unit leans in both subjects without passing. The band is still at the
noise floor, but the corals' log now asks for about four times their served noise. The summary below is the device
run's.

Rows 4268 to 16225 of the Answers tab, read at about 09:25 Manila on 2026-12-11: 11,943 answers the fit reads on 18
devices (fish 6,987, corals 4,788, sea slugs 168). 11 test players in each of the corals and the fish. Long players:
3 fish devices with 1,000 answers or more; 3 coral devices with 500 or more, one of them above 1,000. All [measured]
unless marked.

1. **The curve Pierre describes is what the served state draws for a beginner, and three things make it** (section
   6). A fish device that began on 2026-12-09 starts at 1318 points, the typical level; falls to 1048 by answer 242;
   climbs back to 1297 by answer 1,736. Its band is ±122 at answer 200 and ±119 at the end. So the chart ends where
   it began, in a band that never moves, while the engine's own estimate rose by 175 points between answer 200 and
   the last (two points fixed before the rows were read; the lowest point is only descriptive, section 4.1).
2. **H2, the noise floor: supported, in both subjects.** At 1,000 answers or more the band is ±77 for the corals
   against a floor of ±74, and ±118 to ±119 for the fish against ±116 to ±117. It is close to that floor from about
   answer 200. The noise buys no prediction: +0.00015 nats per answer for the corals (4 players better, 6 worse, p 0.19),
   +0.00008 for the fish (5 and 5, p 0.15). Today's log puts it at 0 to 0.0003 per answer in every fold; the fish are
   served 0.00158.
3. **The start, found after the declaration.** Every player starts at the pooled mean, because the first-launch
   priors all sit there. A beginner's first answers are the engine finding that they are under it: at answer 100 the
   curve is 169 to 211 points under its start for the three long devices that fall, in the same answers where they
   learn fastest. The learning shows only as the climb back.
4. **H1, a growth part: not supported by this log.** No growth part passes the gate, in either subject, alone or on
   top of the served difficulty. The best, each player's own rate of learning a unit, gains +0.0013 nats for the
   corals (5 better, 6 worse, p 0.26) and +0.0001 for the fish (6 and 5, p 0.42). The state already follows the learning
   the log shows. For five of the six long players, with no model of learning, the level rose by 43 to 132 points
   between their first and last fifth of answers, and the served curve rose by 43 to 175 points after answer 200. The
   sixth, an experienced fish player, fell by 68 and 90.
5. **H3, the unit parts: not supported.** The mean of a long player's unit parts stays within 9 points of 0 at every
   checkpoint, in both subjects.
6. **H4, the photo ratings absorbing progress: the direction holds for the legacy ratings, and it is small; it does
   not hold for the state.** The logged difficulty of the same coral photos fell for 23 units of 34, by 0.055 logits a
   unit, while the long players progressed by 0.37 logits: about a sixth. With the state's pooled side frozen after a
   warm-up, the long players' curves rise by 13, 7 and −2 points more (corals) and −2, −5 and −1 (fish), and the later
   answers are predicted worse. The fish photos return too rarely to read their ratings (15 photos).
7. **H5, the draw: supported for the corals in its main part, not for the fish.** The logged photo difficulty rises
   with practice for the 6 long players of both subjects. For the corals, a part that reads it passes the gate: +0.0043
   nats per answer, 8 players better and 3 worse, p 0.024, with a slope of −1.01. For the fish it does not (−0.0008, 6
   and 5). As declared the part also read the look-alike mark; that mark turned out to be written from the answer
   itself, and it was taken out after the first run (section 2.2).
8. **Recognising an expert fast** (section 7; corrected after the review of the PR). On the log the filter is *sure*
   of a level to half a logit after 24 to 45 answers. Sure is not right: the log holds no true level. On simulated
   players whose level is known (R7), a typical player is found within half a logit at once, but an expert two
   spreads above the mean is found only at a median of answer 63 (corals) and 59 (fish) when asked at the aim, while
   the filter is sure of them from answer 23 and 20. At answer 50 it still puts them half a logit low. So **the
   update itself is slow for an expert**, past Pierre's bound of 50. What they are asked adds to it: capped at
   questions that suit a typical player, the median is 126 and 102. On the log, expert-looking devices get 60 to 75%
   of the others' information per answer, on 4 units in their first 20 answers and 6 to 12 in their first 50.
9. **What passes, and what a switch-on would take** (section 8). One part passes: the difficulty of the photo
   served, for the corals. It is the shortfall REE-437 already found (the specimen's own part), so its switch-on is
   REE-437's. The band and the start are not fixed by a part that passes the gate: they are a value to estimate again
   at the next refit (the noise) and a reader's choice (how the Journey draws the first answers), with one model
   question left open (the growth part, which the log cannot yet tell).

## 1. Declared before reading the log (rule L11)

This section was committed before any row of the Answers tab was read for this study. Sections 2 onward were written
after the runs.

### 1.1 The question, and what kind it is

**Value and effect on the real log** (rules L11, L12): why does the player state's level stay flat, with a band that
does not narrow, for players who learned? Which part of the model would follow their learning, as judged by the fit's
own acceptance test on held-out players? No simulation decides it. Players are the unit; nothing is judged pooled.

### 1.2 The five hypotheses of REE-474, and what each predicts

| | Hypothesis | What it predicts on the log |
| --- | --- | --- |
| H1 | No growth or practice term: the level is a random walk with a tiny zero-mean noise | A growth part predicts held-out players' next answers better; their level rises under it |
| H2 | The process-noise floor keeps the band from narrowing | The band's half-width after 1,000 answers sits at the floor the noise's own arithmetic gives; the noise buys no prediction |
| H3 | The curve shows the root only, while learning lands in the unit parts | For long players, the mean of their unit parts rises while the root does not |
| H4 | The photo ratings move with the players: photos are rated easier as players improve, which absorbs their progress | The ratings of the same photos fall over the log; with ratings frozen after a warm-up, the players' curves rise |
| H5 | The draw serves harder questions as players improve, so success stays at the aim, and the difficulty served is not estimated well enough to credit them | Success by block stays at the aim; the difficulty the state does not read rises with practice; a part that reads it predicts better |

Pierre, 2026-12-11 08:57 (relayed by the integrator): the five are good, and H4 is «very good»: it gets a direct test
(readings 4a to 4c below).

### 1.3 The rows

The Answers tab of the sync sheet, read-only through the Google Sheets connector, from sheet row 4268 (the first row
with a device) to the tab's last row when it is read. Columns B to O, R to W and Y, as
`tools/studies/ree395/rewrite-pr6/prep.js` reads them. Never read: column A (Name), P, Q, X, the Activity tab, any
name column. The replies and every extract stay outside the repository and are deleted after the runs. Rows are the
fit's (`prep.js` `fit`: every quiz question; a wink and a live answer are not).

### 1.4 The model and the parts tested

One fit, the offline fit's own (`tools/studies/ree395/rewrite-pr5/levelfit.py`, loaded by path: its design, Q316's
estimator, its held-out filter, `RULE`, step-down max-T). **The base** is the model the state is served from: the
root, the player's level, the player's unit parts, the formats, and the pooled levels on in `params.json` (corals: units
and species; fish: units), without a practice curve. Which pooled levels are in is not decided again.

| Family | Part | What it is |
| --- | --- | --- |
| growth (H1) | `prac` | The offline fit's two pooled slopes: one on the log of 1 + the player's earlier answers in the subject, one on the log of 1 + their earlier answers on the unit. The same for every player |
| | `grow_u` | A pooled slope on the log of 1 + the earlier answers on the unit, and each player's own deviation from it: a part of the player's side with a spread, filtered from their own answers like their level |
| | `grow_s` | The same on the log of 1 + the earlier answers in the subject |
| noise (H2) | `noise` | The two process noises (root, unit) in the held-out filter, at the pair that predicts the other players' next answers best (a grid from 0.0001 to 0.03 per answer, 0 tried too), against no noise |
| served (H5) | `served` | Two pooled slopes on what the draw chose and the state does not read: the photo difficulty the game logged in the scoring record (`d`), and whether look-alike traps were offered (`l`). A row without a scoring record reads 0 with an indicator of its own |

A family's parts are tested on the same base with the fit's forward selection. A second step tests the passing
growth part on top of `served` when both pass, and the reverse, so that one signal is not counted twice.

### 1.5 The gate and the judge

`levelfit.py` `RULE`, unchanged: a test player has at least 100 answers the fit reads in the subject; under 5 test
players the measure cannot tell. Each test player is left out in turn; every number of their model comes from the
other players; their own parts are filtered from their earlier answers only. The gain is the player's mean
next-answer log-loss without the part minus with it. A part passes when the mean gain is positive and the one-sided
sign-flip test over the players, corrected within its family by step-down max-T, is at 5%; a part with a spread
also needs that spread above 0.02. "Leans": a positive mean gain with two thirds of the players better, without
passing. One clock per run, at rule L11's cap.

### 1.6 The readings beside the gate, per player

**Long players**: devices with 1,000 answers or more the fit reads in a subject (500 or more when fewer than 3 reach
1,000, said so). A **declared beginner** is a device whose first logged ability in the subject is 0 (the first-launch
answer "new", as `tools/studies/ree395/switchon/` reads it); a device that started before the Device column has no
such reading. Levels are in Elo-type points, 174 per logit of the fit (400 / ln 10, the scale the level is shown on).
Every reading is one line per long player, with the count of players it holds for. Fewer than 5 long players: the
readings are descriptive, not a test.

- **R0, does the log see learning at all, with no model of it?** Under the base fitted on every player, each long
  player's right minus expected by fifths of their own answers, their level held at one constant value. Learning
  shows as a rise from the first fifth to the last. Declared threshold: +5 points or more, for two thirds of the long
  players.
- **R1, the served curve** (H2, H3): the served model replayed as the Journey replays it (`admin-journey-pure.js`
  `jLevelGen` on `core.js` `replayProgress`), per long player: the root's level and its 95% half-width at answers 200,
  500, 1,000, 1,500, 2,000 and the last; the mean of their unit parts over the units they meet in the log, at the
  same answers. **H2's arithmetic**: the floor of the root's variance is about the square root of q over h, with q the
  served noise and h the mean information an answer gives on the root, measured on the same replay. H2 holds as the
  cause of the band when the measured half-width at 1,000 answers or more is within 20% of that floor. **H3 holds**
  when the mean unit part rises by 50 points or more than the root between answer 200 and the last, for two thirds of
  the long players.
- **R2, the level under a part that passes** (H1): the same curve from the fit's filter with the part, the long player
  held out of the fit: the level over the units they meet (the root, plus the mean of their unit parts, plus the
  growth part at their practice counts). "Rises": +50 points or more between answer 200 and the last. "The band
  narrows": a 95% half-width under 50 points at the last answer.
- **R4a, the logged ratings' drift** (H4, the legacy scorer): for each photo asked 6 times or more with a scoring
  record, the logged difficulty `d` at its last third of appearances minus its first third. Per unit, the mean over
  its photos. H4 predicts a fall for most units. Beside it, the cohort's progress over the same rows: the mean over
  the long players of R0's rise, in logits.
- **R4b, the ratings frozen after a warm-up** (H4, the fit): the warm-up is the first half of a subject's rows, in
  sheet order. Two arms, each test player held out: the pooled side fitted on every row of the others (today's way),
  and fitted on the others' warm-up rows only, then frozen. Both filter the player from their first answer with the
  noises of `noise`. Per long player: the root's rise from the end of the warm-up to the last answer under each arm,
  the half-width at the last answer, and the log-loss on their answers after the warm-up, on the nodes both arms hold.
  **H4 holds in the fit** when the frozen arm's rise is larger by 0.2 logits (35 points) or more for two thirds of the
  long players, and it predicts their later answers no worse (mean gain at or above 0, or below within chance).
- **R4c, what a static fit puts in the ratings** (H4, exploratory): each unit node under the base minus under the
  growth part that predicts best, against the mean practice stage (log of 1 + earlier answers in the subject) of its
  answers. Absorption shows as units answered late in practice rated easier by the static fit: a negative slope.
- **R5, the draw** (H5): per long player and block of 200 answers, the success rate, the mean Expected the game
  logged, and the mean of what the state does not read (logged `d`, the share of questions with look-alike traps, the
  share typed, the mean number of plausible choices). **H5 holds** when success stays within 5 points of the logged
  Expected in most blocks for two thirds of the long players, the logged `d` rises with practice for two thirds of
  them, and `served` passes the gate.

### 1.7 What is concluded from what

- A hypothesis is **supported** when its declared condition holds, **not supported by this log** when it does not,
  and **the measure cannot tell** under the gate. H1, H2 (the noise's worth) and H5 are judged by the gate; H2's
  arithmetic, H3 and H4 by their readings, which are descriptive under 5 long players.
- **The proposal** is the smallest set of parts that pass the gate, with R2's curves, and what a switch-on would take.
  A change that is a reader's (which number the Journey shows) and not a model's is said to be one.
- Other causes found on the way are reported as found after the declaration, with that label.

### 1.8 Limits known before the run

- The device is the player's stand-in. Rows before the Device column are not read, so every replay starts cold at
  row 4268: a player who began before it is not a beginner at their first row here.
- The app asks near an aimed success rate: the answers are not a random sample of questions, and a player's progress
  and the difficulty served move together. H4 and H5 are about exactly that; the readings above cannot fully
  separate them, and the note says where they cannot.
- Few test players: with n players the test's smallest p is 1 / 2^n.
- The logged difficulty `d` is the legacy scorer's photo rating, served by the sheet's pooled statistics at the time
  of each answer. The state's own pooled side is refitted offline and served fixed: its ratings do not move between
  refits [code]. R4a reads the first, R4b and R4c the second.

### 1.9 Added after the rows were read, before its own reading was run: recognising a level fast

This subsection is not part of the declaration above. It was written at about 09:50 Manila, after the rows were read
and R1 had run, and before R6 below had run on the log.

Pierre, 2026-12-11 09:11 Manila (relayed by the integrator), on the level-question study's finding (#1902: in the
rated world the state finds a simulated coral expert within 0.5 logits from answer 27, a fish expert from 63, and
never a beginner or an IMR-course RA within 100): «i'm challenging that! Le moteur *devrait* etre capable de
reconnaitre vite un expert. Si ce n'est pas le cas c'est que le moteur n'est pas assez bon». The integrator asks this
study to treat slow recognition as the same family of fault, to say which hypothesis explains it, and whether the
opening's fixed pace (`model.js` `openPace`, `OPEN.MAX`) should follow the state's certainty. No build.

- **R6, how fast the filter can know a level** (descriptive, per test player, each held out): the answer from which
  the root's standard deviation is under 0.5 logits; the mean information an answer gives on the level over answers 1
  to 20, 21 to 50, 51 to 100 and later; the share right and the units met in the first 20 and 50 answers.
- **What it would show.** A player's level is known to a standard deviation s after about (1 / s² − 1 / v0) / h
  answers, v0 the prior variance and h the information of an answer [arithmetic]. An answer at the aim with four
  choices gives about 0.13; one a player gets right 98 times in 100 gives under 0.02. So an expert served questions
  far too easy is recognised slowly whatever the model's parts. **Declared reading**: a device "looks expert" when 90%
  or more of its first 50 answers are right. If those devices get less information per answer in answers 1 to 50 than
  the others, and meet no more units, the fault is in what they are asked (H5's family: the draw and the opening),
  not in the state's update.

### 1.10 Added after the first review of the PR, before its own run: a level known against a level found

Not part of the declaration of 1.1 to 1.8. Written after the review of #1905 and before R7 below ran.

The review's finding: R6 reads when the filter is sure of a level (its own standard deviation), not when it is right
about it. A filter can be sure and still off, pulled toward where it started. The real log holds no true level to
check against, and its rows are deleted. So R7 is a **simulation of the filter's own rule** (a mechanics question in
rule L11's sense: what follows from the update alone). Its player does not learn, so it says nothing of how people
learn, and it sets no value.

- **The filter**: `levelfit.py` `predict`, the base's, without noise, with each subject's spreads on today's log (the
  player's level and the unit part: corals 0.95 and 0.46, fish 0.85 and 0.37), the root at 0.
- **The players**: a typical one (true level at the pooled mean) and an expert (two player spreads above it). A
  constant level, the same on every unit. Four choices.
- **The units open as the game paces them**: 4 at the start, 3 more every 15 answers (`model.js` `OPEN.MAX`, `OPEN.WIN`
  [code]); each question is on one open unit, drawn at random.
- **Two arms that differ in one thing.** "At the aim": each question has the difficulty that puts the filter's own
  estimate of the player at a chance of 0.80. "Capped": the same, but never harder than the difficulty that puts a
  typical player at 0.80, which is what open units too easy for an expert do.
- **200 answers, 400 seeds** for each player, arm and subject.
- **Measures.** The error is the filter's level minus the true one, after each answer. **Found** (as #1902 reads it):
  the first answer, from the 10th, from which the mean absolute error over the last 10 answers stays at or under 0.5
  logits up to answer 200. **Known** (R6's measure): the first answer at which the filter's own standard deviation is
  under 0.5. Medians and quartiles over the seeds; the mean error at answers 25, 50 and 100; the share right in the
  first 50 answers.
- **The reading, declared now.** "Sure is not right" shows as found later than known. **The update is fast enough at
  the aim** when the expert's median found, at the aim, is 50 or less (Pierre's bound, REE-456, 2026-12-11 05:55:
  «une vingtaine et peut-être au maximum une cinquantaine de questions»). **What the expert is asked is the cause**
  when the capped arm's median found is at least twice the arm at the aim's. Otherwise the note says which fails.

### 1.11 Declared before the re-run on whole histories (REE-481)

Not part of the declaration of 1.1 to 1.8. Committed on 2026-12-11 at 10:14 Manila (`6f585a5c`), after REE-481 found that the
study tools linked answers by device only and dropped every row before the Device column (sheet row 4268), and before
any reading below ran on the new extract. The extract was fetched and the shared prep run for its counts only (rows
read, kept, dropped; players): no outcome was read.

- **The rows**: the Answers tab from row 2 (its first answer) to its last row when read, through the shared prep
  (`../ree395/rewrite-pr6/prep.js` with column A): **the player is the unit**, each name turned into a local label in
  memory and never written, a player's devices joined, the rows before the Device column kept. Never read: P, Q, X.
- **Unchanged**: the parts, the families, the gate and its rule (1.4, 1.5), the readings R0 to R6 as declared or added
  (1.6, 1.9), R7 at the new base's spreads (1.10), the long-player threshold (1,000 answers, 500 when fewer than 3
  reach it). Every result of sections 2 to 9 is kept as the device-only run's, and the re-run is reported beside it
  (section 10), with what changes: the same, changed or reversed.
- **Rises between windows fixed now** (the cross-check's point; never from the lowest point): for each long player,
  the first 200 answers are the start (the search for the level, not read as progress). The **early window** is
  answers 201 to 300; the **late window** is the player's last 100 answers. A curve's rise is the mean of its level
  over the late window minus over the early window, in points, for the served curve (R1: the root as the Journey
  shows it) and the fit's filter (R2: the root and the level over the player's units). The band is read as the mean
  half-width over the late window. The points at the checkpoints stay as before, for description.
- **The noise, weighed two ways**: the declared `noise` part keeps its search (the pair that predicts the other
  players' answers best per answer). A second part, `noise_p`, is the same search with each other player weighing the
  same (the mean of the players' mean log-losses). Each is gated alone on the same base, as a family of one part, and
  both folds' values are reported. Neither is switched on anywhere.
- **What is read as a change**: a hypothesis's verdict (1.7) that differs from the device-only run is "reversed"; a
  verdict that holds with figures that move by more than their interval is "changed"; otherwise "the same".

## 2. The runs

### 2.1 The rows

Sheet rows 4268 to 16225, read at about 09:25 Manila on 2026-12-11 through the connector, columns B to O, R to W and
Y: 11,958 rows, 11,943 answers the fit reads, 18 devices [measured]. The declaration (commit `f262dbfe`) was pushed
before the first read. The replies never entered the agent's context: the connector saved each to a private file,
which the fit's own loader read (`tools/studies/ree395/rewrite-pr6/prep.js`). They were deleted after the runs.

| | Answers | Devices | Test players (100+) | Long players | Base |
| --- | --- | --- | --- | --- | --- |
| Corals | 4,788 | 16 | 11 | 3 with 500+ (1,159, 791, 694): fewer than 3 reach 1,000 | units, species |
| Fish | 6,987 | 15 | 11 | 3 with 1,000+ (1,736, 1,322, 1,030) | units |
| Sea slugs | 168 | 2 | 1 | none | none: **the measure cannot tell** |

With 3 long players a subject, every reading on them is descriptive (section 1.6). The corals have barely been played
since the levels' extract (4,660 answers then). Two of the fish long players began on 2026-12-09 and gave their 1,736
and 1,322 answers within that day and the next. A declared beginner (first logged ability 0) exists among the test
players of each subject, with 214 coral answers and 408 and 188 fish answers: none is a long player.

### 2.2 What changed after the declaration, and why

1. **The `served` part lost its look-alike mark.** The first corals run gave `served`, as declared, a gain of +0.0372
   nats per answer (10 players better, 1 worse, p 0.001), with a slope of −2.00 logits on the mark. That is ten times
   any part the rewrite has tested. The reason is in the code [code]: `core/ability.js` `scoreAnswer` counts the
   answer's own mix-up (`inc('conf', q.c)`) before it runs the look-alike test, and the test reads the player's own
   mix-ups. So a wrong answer can set the mark: it holds part of the outcome. `served` now reads the logged photo
   difficulty alone, which the game sets before the answer (`quiz.js` `d0`). Every other figure of that first run came
   out again to the last digit. The mark is still listed in R5's record, where it predicts nothing.
2. **The growth family was tested again on top of `served`** for the corals, where `served` passes and no growth
   part does. Section 1.4 asked for that step only when both pass. It is exploratory.
3. **R1 also reads answers 50 and 100, where the curve starts, and its lowest point.** Added after the first R1 run
   showed curves that end under their start.
4. **R4b's starting point** for a long player with no answer in the warm-up is answer 200, as in R2.
5. **Section 1.9 and R6** (Pierre's words of 09:11), written before R6 ran.
6. One coral row has no scoring record: it reads a difficulty of 0, with no indicator (a single row would set it).
7. **After the review of the PR** (#1905): R7, declared in section 1.10 before it ran; then, after its declared run,
   one exploratory arm (no unit part) and the mean unit part. R6 is now worded as what it measures, the filter's own
   certainty. `learnfit.py --check` also holds each reported summary against its recorded steps.
8. **After an independent cross-check**: the rise "from the lowest point" is kept as a description only (a minimum
   searched over a whole curve rises afterwards even for a constant level), and the note reads rises between answers
   fixed in advance. The limit of the noise search (it weighs answers, not players) is stated where it bears
   (sections 3, 8 and 9).

Compute: the corals 271 s, the fish 113 s, each under one clock and the machine slot. A first corals run (181 s) came
before the correction above. The served replay ran twice and was not timed.

## 3. The gate

`levelfit.py` `RULE`, each test player held out in turn. Gains are in nats per answer: the player's mean next-answer
log-loss without the part minus with it. "p" is the part's own one-sided sign-flip p, then its p adjusted within its
family where the family has several parts. All [measured]. Nothing is switched on.

| Family, part | Corals: gain [95%], better / worse, p, adjusted p | Fish |
| --- | --- | --- |
| growth, `prac` | +0.0005 [−0.0022, +0.0031], 6 / 5, 0.35, 0.56: off | +0.0001 [−0.0014, +0.0016], 6 / 5, 0.43, 0.50: off |
| growth, `grow_u` | +0.0013 [−0.0021, +0.0047], 5 / 6, 0.26, 0.41: off (spread 0.19) | +0.0001 [−0.0011, +0.0013], 6 / 5, 0.42, 0.50: off (spread 0.03) |
| growth, `grow_s` | −0.0010 [−0.0022, +0.0001], 4 / 7, 0.96, 0.96: off (spread 0.09) | +0.0001 [−0.0017, +0.0020], 6 / 5, 0.44, 0.50: off (spread 0.02) |
| noise, `noise` | +0.00015 [−0.0002, +0.0005], 4 / 6, 0.19: off | +0.00008 [−0.0001, +0.0002], 5 / 5, 0.15: off |
| served, `served` (the logged photo difficulty) | **+0.0043, 8 / 3, 0.024: passes** (slope −1.01) | −0.0008 [−0.0023, +0.0008], 6 / 5, 0.84: off (slope −0.14) |
| growth on top of `served` (exploratory) | `prac` +0.0010, 6 / 5, 0.20; `grow_u` +0.0016, 7 / 4, 0.21; `grow_s` −0.0006, 4 / 7, 0.74: off | not run: `served` is off |

No part "leans" by the declared reading (a positive gain with two thirds of the players better).

**The pooled slopes the fit finds** [measured]. Corals, `prac`: +0.27 logits per unit of the log of 1 + the earlier
answers on the unit, and −0.12 per unit of the same log in the subject. Fish: +0.10 and +0.04. With the logged
difficulty in the model the corals' subject slope is still −0.10. So the corals' fit sees a player get better on a
unit they practise, and sees the same player answer worse as their answers in the subject add up, for a reason
neither the units, the species, the formats nor the logged photo difficulty hold [inferred]. Held-out players are not
predicted better by either slope.

**The noise found on today's log**: 0 to 0.0003 per answer on the root and 0 on a unit, in every fold of both
subjects (median 0.0001). The corals are served 0.000347 on the state's scale, which is 0.00025 on the fit's: inside
that range. The fish are served 0.00158: five to sixteen times above it. **A limit of that search**: it takes the pair
that predicts the other players' answers best *per answer*, not per player, as the state's own replay does
(`rewrite-pr6/replay.js` `noises`). A device with 1,700 answers weighs 17 times one with 100, and three devices hold
59% of the fish answers. The gate on the noise is per player; the value found is not. A search that weighs players
equally was not run (the rows are deleted), so the range above is the long devices' more than everyone's.

**The base on today's log**: corals root 0.70, player spread 0.95, unit part 0.46; fish root 1.28, player spread 0.85,
unit part 0.37 (served: 0.66). REE-474's question on a larger unit spread: the log asks for a smaller one for the
fish and the same for the corals.

## 4. The readings

### 4.1 R1, the served curve (H2, H3)

The served models replayed as the Journey replays them, in the points the Journey shows. "Units": the mean of the
device's unit parts. "Floor": what the root's noise gives for the mean information of the device's answers past 500
(0.08 to 0.12 per answer). All [measured].

| Device (answers) | Start | Lowest (at answer) | 50 | 100 | 200 | 500 | 1,000 | Last | Floor | Units, 200 to last |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals, 1,159 | 1114 | 805 (24) | 930 ±147 | 903 ±110 | 981 ±87 | 1000 ±80 | 1042 ±77 | 1045 ±76 | ±74 | +2 to +6 |
| Corals, 791 | 1114 | 994 (519) | 1057 ±125 | 1066 ±97 | 1029 ±79 | 1006 ±75 | | 1072 ±73 | ±70 | −4 to −1 |
| Corals, 694 | 1114 | 1114 (3) | 1215 ±149 | 1187 ±107 | 1124 ±83 | 1190 ±74 | | 1199 ±73 | ±69 | −3 to +2 |
| Fish, 1,736 | 1318 | 1048 (242) | 1097 ±152 | 1129 ±128 | 1122 ±122 | 1268 ±120 | 1265 ±118 | 1297 ±119 | ±116 | −4 to +1 |
| Fish, 1,322 | 1318 | 1062 (1,020) | 1134 ±157 | 1149 ±132 | 1113 ±123 | 1222 ±120 | 1152 ±119 | 1254 ±119 | ±117 | −9 to −8 |
| Fish, 1,030 | 1318 | 1229 (895) | 1287 ±170 | 1319 ±138 | 1352 ±128 | 1342 ±135 | 1279 ±119 | 1262 ±119 | ±116 | +1 to −4 |

- **H2's arithmetic holds** for the 4 devices with 1,000 answers or more: the band is within 5% of its floor (declared:
  within 20%). It is within 20% of it by answer 500 for all six.
- **H3 does not hold**: between answer 200 and the last, the mean unit part moves by +4, +3, +5, +5, +1 and −5 points,
  while the root moves by +64, +43, +75, +175, +141 and −90. The learning is in the root.
- **The curve ends under its start for 5 of the 6** (−69, −42, −21, −64 and −56 points), and the two fish beginners of
  2026-12-09 are among them.
- **Rises are read between answers fixed in advance** (section 1.6: answer 200 and the last): +64, +43, +75, +175,
  +141 and −90. From answer 100 to the last: +142, +6, +12, +168, +105 and −57. Each is a difference of two points
  of a curve whose band is ±73 to ±138 there, so one device's figure is loose; window means could not be added, the
  rows being deleted.
- **The "Lowest" column is a description, not a measure of progress.** A minimum searched over the whole curve is
  followed by a rise even when the level is constant, so the rise from it (+249 and +192 for the two fish beginners)
  overstates. It is kept to show where the curve bottoms, and it is read nowhere else in this note.

### 4.2 R0, learning with no model of it

Under the base fitted on every player, each long player's level held constant: right minus expected by fifths of
their answers, in points of success, then the first-to-last difference as a level [measured].

| Long player (answers) | Fifths, right minus expected | Rise | As a level |
| --- | --- | --- | --- |
| Corals, 1,159 | −3.7, +1.1, −4.2, −0.8, +2.9 | +6.6 | +0.58 logits, 101 points |
| Corals, 791 | +0.6, −4.2, −2.9, −3.3, +4.8 | +4.2 | +0.29, 50 |
| Corals, 694 | −2.5, −1.9, −1.2, +2.4, +0.4 | +2.9 | +0.25, 43 |
| Fish, 1,736 | −5.4, −0.4, −0.2, +1.3, +4.2 | +9.7 | +0.76, 132 |
| Fish, 1,322 | −4.3, +1.5, +2.6, −5.0, +3.3 | +7.7 | +0.60, 104 |
| Fish, 1,030 | +0.5, +5.4, −2.5, +0.3, −3.8 | −4.4 | −0.39, −68 |

The declared threshold (+5 points for two thirds of the long players) holds for 3 of the 6: the two fish beginners
and one coral device. So the log does see learning, and its size is 43 to 132 points over 700 to 1,700 answers
[inferred]. It is not several hundred points. This reading holds the units and the formats constant, so it measures
getting better on the same kind of question, not knowing more units.

### 4.3 R2, the level under each model (H1)

The fit's filter, the long player held out, in points. "Root" and "level" are the rise from answer 200 to the last;
the level is the root, plus the mean unit part, plus the growth part at the player's practice counts. "Half" is the
95% half-width of the level at the last answer (the root's own in brackets) [measured].

| Long player | Base, no noise: root, level, half | With the noise | `grow_u`: root, level, half | The growth part itself, first answer to last |
| --- | --- | --- | --- | --- |
| Corals, 1,159 | +31, +34, ±39 (±36) | +73, +75, ±84 | −10, +72, ±56 (±35) | +140 |
| Corals, 791 | +10, +14, ±42 (±38) | +62, +65, ±81 | +19, +70, ±59 (±38) | +61 |
| Corals, 694 | +48, +55, ±44 (±39) | +79, +84, ±81 | +18, +84, ±69 (±40) | +96 |
| Fish, 1,736 | +77, +104, ±30 (±24) | the same: its fold's noise is 0 | +54, +110, ±31 (±24) | +62 |
| Fish, 1,322 | +58, +68, ±33 (±28) | +78, +85, ±62 | +23, +81, ±48 (±28) | +78 |
| Fish, 1,030 | −6, −8, ±37 (±35) | −52, −53, ±79 | −40, −1, ±38 (±36) | +76 |

- **No model sees a large rise after answer 200.** With the noise or with a growth part the level rises by 65 to 110
  points for the five who learn; with neither, by 14 to 104.
- **Without the noise the band narrows**: ±30 to ±44 at the last answer, against ±62 to ±84 with it. Without it the
  corals' root also follows less (+10 to +48 against +62 to +79).
- **With each player's own rate of learning a unit**, the root stays flat and the growth part carries the learning: 61
  to 140 points from the first answer. The level's band is ±31 to ±69. It does not pass the gate (section 3).
- For the corals, `served` alone: root +43, +14, +61. Reading the photo difficulty adds 4 to 13 points of rise.

### 4.4 R4, the photo ratings (H4)

- **R4a, the legacy ratings of the same photos** [measured]. Corals: 167 photo sets asked 6 times or more. Their
  logged difficulty fell between their first and last third of appearances for 109 and rose for 58; mean −0.073
  logits. Per unit: 23 of 34 fall, mean −0.055, median −0.06. The long players' progress over the log (R0): +0.37
  logits on average. The ratings move the way H4 says, by about a sixth of the progress. Fish: 15 photo sets, 8 units
  (6 rise): too few to read.
- **R4b, the state's pooled side frozen after a warm-up** [measured]. The warm-up ends at sheet row 8829 for the
  corals and 12731 for the fish. Rises are in points, from the end of the player's warm-up answers to their last.

| Long player | Rise, fitted on every row | Rise, frozen after the warm-up | Half-width, both |
| --- | --- | --- | --- |
| Corals, 1,159 (none of its answers in the warm-up) | +73 | +86 | ±82, ±83 |
| Corals, 791 | +59 | +66 | ±79, ±81 |
| Corals, 694 | +6 | +4 | ±78, ±79 |
| Fish, 1,736 | +92 | +90 | ±24, ±25 |
| Fish, 1,322 | +86 | +81 | ±59, ±59 |
| Fish, 1,030 | −65 | −66 | ±79, ±79 |

  The frozen arm's rise is larger by 13, 7 and −2 points for the corals and −2, −5 and −1 for the fish (declared: 35
  for two thirds). The bands do not move. On their answers after the warm-up the frozen arm predicts the test players
  worse: corals −0.0125 nats (1 better, 6 worse; worse beyond chance, p 0.016), fish −0.0020 (2 and 4, p 0.09). **H4
  does not hold in the fit.**
- **R4c** (exploratory): the corals' unit nodes under the base minus under `grow_u`, against the practice stage of
  their answers: slope +0.027, correlation +0.41. Absorption would be a negative slope. Fish, against `prac`: 0.00.

### 4.5 R5, the draw (H5)

Per long player, in blocks of 200 answers [measured].

| Long player | Right %, by block | Blocks within 5 points of the logged Expected | Logged photo difficulty, first block to last | Its slope on the log of practice |
| --- | --- | --- | --- | --- |
| Corals, 1,159 | 79, 78, 71, 69, 81 | 2 of 5 | −0.01 to +0.30 | +0.13 |
| Corals, 791 | 75, 72, 75 | 3 of 3 | −0.08 to +0.04 | +0.17 |
| Corals, 694 | 77, 82, 83 | 0 of 3 | +0.45 to +0.54 | +0.03 |
| Fish, 1,736 | 75, 79, 80, 76, 81, 82, 79, 82 | 8 of 8 | −0.38 to +0.14 | +0.19 |
| Fish, 1,322 | 73, 81, 81, 78, 76, 78 | 6 of 6 | −0.20 to −0.08 | +0.06 |
| Fish, 1,030 | 87, 93, 84, 85, 83 | 4 of 5 | +0.13 to +0.32 | +0.06 |

Success stays in a corridor of 69 to 83% for the five who learn, whatever their practice. The photos served get
harder for all six, by 0.1 to 0.5 logits of the legacy rating. For the fish the typed share also rises, from 1 to 2%
in the first block to 11 to 20% in the last. Against the declared conditions: the logged difficulty rises for 6 of 6;
success is within 5 points of the logged Expected in most blocks for the 3 fish players and 1 coral player (the
corals' success is above the raw logged Expected by 5 to 13 points in 6 blocks of 11); `served` passes for the corals
and not for the fish.

### 4.6 R6, how fast the filter is sure of a level (section 1.9)

Each test player held out, the base's filter without noise [measured]. **This is the filter's own certainty, not its
accuracy**: the log holds no true level, and a filter can be sure and off. R7 (section 4.7) measures the second on
simulated players.

| | Corals, 11 test players | Fish, 11 |
| --- | --- | --- |
| The root's standard deviation under 0.5 logits from answer | 26 to 43 | 24 to 45 |
| Its standard deviation at answer 100 | 0.28 to 0.34 | 0.29 to 0.36 |
| Information per answer, answers 21 to 50, the devices that do not look expert (median) | 0.099 | 0.093 |
| The devices that look expert (90%+ right in their first 50 answers) | 2: 98% and 92% right | 3: 100%, 98%, 90% |
| Their information per answer, answers 21 to 50 | 0.064, 0.072 | 0.055, 0.059, 0.072 |
| The units they met in their first 20 and 50 answers | 4 and 9; 4 and 6 | 18 and 37; 5 and 11; 7 and 12 |
| Typed questions in their first 50 answers | 0, 0 | 6, 2, 0 |

### 4.7 R7, a level known against a level found (section 1.10; simulated)

The filter's own rule on simulated players of constant, known level: 400 seeds of 200 answers for each cell. "Found":
the answer from which the error stays within 0.5 logits (median, with the quartiles). "Known": the answer at which the
filter's own standard deviation is under 0.5. The error is the filter's level minus the true one. All [simulated].

| | Known | Found | Never in 200 answers | Mean error at 25, 50, 100 | Right in the first 50 |
| --- | --- | --- | --- | --- | --- |
| Corals, typical, at the aim | 23 | 10 (10 to 42) | 4 of 400 | −0.03, −0.03, −0.01 | 80% |
| Corals, typical, capped | 24 | 12 (10 to 46) | 4 | −0.01, −0.02, −0.01 | 82% |
| **Corals, expert (+1.91), at the aim** | 23 | **63** (36 to 108) | 24 | −0.76, −0.51, −0.32 | 89% |
| Corals, expert, capped | 35 | 126 (74 to 198) | 94 | −0.94, −0.72, −0.49 | 96% |
| Fish, typical, at the aim | 20 | 10 (10 to 38) | 5 | −0.02, −0.02, −0.01 | 80% |
| Fish, typical, capped | 21 | 10 (10 to 43) | 4 | 0.00, −0.01, 0.00 | 82% |
| **Fish, expert (+1.69), at the aim** | 20 | **59** (34 to 99) | 22 | −0.73, −0.48, −0.30 | 89% |
| Fish, expert, capped | 27 | 102 (55 to 164) | 63 | −0.86, −0.65, −0.44 | 95% |

Against the declared reading:

- **Sure is not right.** The expert is known by answer 20 to 23 and found at 59 to 63: the review's point holds.
- **The update is not fast enough at the aim**: 63 and 59, over the bound of 50, for both subjects. At answer 50 the
  filter's standard deviation is 0.35 to 0.36 and it is still 0.48 to 0.51 logits under the expert's level.
- **What the expert is asked doubles it for the corals** (126 against 63: the declared factor of 2, just) **and does not
  reach the factor for the fish** (102 against 59: 1.7). Both causes are at work; the update comes first.
- A typical player is found at once and without bias, capped or not.

Exploratory, added after the declared run: with no unit part at all the expert at the aim is found at 53 in both
subjects, with a mean error of −0.46 and −0.45 at answer 50; and with the unit part, the mean of the unit parts met is
+0.07 (corals) and +0.05 (fish) at answer 50, where the truth is 0. So the unit parts hold a small share of the
expert's evidence, and most of the lag is the root's own.

**Why the root lags** [inferred, from the update's rule; not tested apart]. Plain shrinkage toward the start would
leave the corals' expert 0.27 logits low at answer 50 [arithmetic: the level times the variance left over the
starting variance]; the filter is 0.46 low with no unit part. The update shrinks the variance by the information an
answer is *expected* to give at the current estimate, whatever the answer was, and a right answer near the aim moves
the level less than a wrong one moves it back. So after a run of right answers the filter has become sure faster than
it has moved. It finds a player under its start quickly, and one far above it slowly.

## 5. The hypotheses, per subject

| | Corals | Fish |
| --- | --- | --- |
| H1, no growth term | **Not supported by this log.** No growth part passes, alone or on top of the served difficulty. The fit's own estimate of learning a unit is large (+0.27 per log unit) | **Not supported by this log** (+0.0001, 6 / 5) |
| H2, the noise floor | **Supported.** The band is at its floor; the noise buys no prediction | **Supported**, and the served noise is 5 to 16 times what today's log finds |
| H3, the root against the unit parts | **Not supported**: the unit parts' mean does not move | **Not supported** |
| H4, the ratings absorbing progress | **The legacy ratings: supported in direction, small** (a sixth of the progress). **The state: not supported** | **The legacy ratings: cannot be read. The state: not supported** |
| H5, the draw | **Supported in its main part**: the photos served get harder, and reading their difficulty passes the gate. The declared condition on success against the logged Expected does not hold | **Not supported as a cause**: the draw holds success at 73 to 82% and serves harder photos, but reading their difficulty predicts no better. The state already credits these players |
| The start (found after the declaration) | Every device starts at 1114; 2 of the 3 long ones end under it | Every device starts at 1318; the 3 long ones end under it |

Sea slugs: 1 test player. The measure cannot tell, on every line.

## 6. What makes the curve Pierre sees

[inferred] from sections 4.1 to 4.3.

1. **The band is the noise's floor, and nothing else.** The root's variance stops falling when each answer adds as
   much noise as it removes: about the square root of the noise over an answer's information. The half-width goes
   with the fourth root of the noise, so it barely answers to it: a noise 16 times smaller halves the band. It
   reaches the floor by answer 200 to 500 and stays there for good. This is H2, and it is the whole of "l'incertitude
   ne diminue pas".
2. **The curve starts every player at the typical level.** For a beginner the first answers bring it down to their
   own level: 169 to 211 points under the start at answer 100, for the three long devices that fall. That fall is the
   engine being right about where they are. But they also learn fastest in those answers, and the two cannot be told
   apart on the chart.
3. **After that the state does follow them**, by about what the log shows with no model: 43 to 175 points between
   answer 200 and the last, for the five who learn. That climb is of the size of the band (±76 for the corals, ±119
   for the fish) or under it, and brings the curve back to about where it started. So "le niveau ne progresse pas"
   is true of the chart and not of the estimate.
4. **What the level measures.** The root is the player's level on a unit they have never met. A player who has
   played for a long time knows many more units and is better on each; the first is the progress bar's subject, and
   only the second moves the root. The fit sees the learning of a unit clearly on the corals (+0.27 logits per unit of
   log practice: +0.8 over the first 20 answers on a unit [arithmetic]), but a state that holds it as a part does not
   predict held-out players better, because the unit part already follows it answer by answer.

What Pierre's two players show in his Journey cannot be read here: a Journey is replayed per player from the first row
of the tab, and this study reads devices from row 4268 (section 9).

## 7. Recognising an expert fast, and the opening's pace

Pierre, 2026-12-11 09:11: «Le moteur *devrait* etre capable de reconnaitre vite un expert. Si ce n'est pas le cas
c'est que le moteur n'est pas assez bon».

This section was corrected after the review of the PR. Its first version read the filter's certainty (R6) as its
accuracy and concluded that the update was not what is slow. R7 says otherwise.

- **The filter is sure of a level fast** [measured, arithmetic]. Its standard deviation falls to s after about
  (1 / s² − 1 / v0) / h answers. With the players' spread on today's log (v0 0.91 for the corals, 0.72 for the fish)
  and an answer at the aim (h about 0.11), half a logit takes 24 to 26 answers; on the log it takes 24 to 45.
- **It is right about a typical player at once, and about an expert late** [simulated, R7]. Asked at the aim, an
  expert two spreads above the mean is found within half a logit at a median of answer 63 (corals) and 59 (fish),
  past Pierre's bound of 50; at answer 50 the filter is sure to 0.36 and still 0.5 low. **So the update is part of
  what is slow, and the first part.** Pierre's challenge holds against the engine's update, not only against what it
  asks.
- **What an expert is asked makes it up to twice as slow** [simulated, measured]. Capped at questions that suit a
  typical player, the median is 126 and 102. On the log the devices that look expert get 0.055 to 0.072 of
  information per answer from answer 21, against a median of 0.093 to 0.099 for the others; four of the five met 4 to
  7 units in their first 20 answers and 6 to 12 in their first 50.
- **Which hypothesis explains it.** Neither H1 to H4. Two causes, in this order: the update's own lag for a player
  far above its start (found after the declaration; section 4.7 says why [inferred]), then H5's family, the draw and
  the opening, which keep an unknown expert on questions too easy to say much. #1902's 27 answers for a simulated
  coral expert and 63 for a fish expert are of the same size as R7's [inferred: another world and another draw].
- **The beginner who is never found within 0.5 logits in 100 answers** (#1902) is a simulated learner who improves
  fast. That one is H1's family: a root that moves by noise alone lags a level that rises. On the real log the
  beginners' level moves by 43 to 132 points over 700 to 1,700 answers, the filter is sure of it to 0.3 logits by answer
  100, and no growth part predicts better. Real beginners here learn more slowly than the simulated ones [inferred].
- **Should the opening's pace follow the state's certainty?** [inferred; not built; R7's capped arm is the only
  simulation of it here.] Yes, with a caution R7 adds: the state's certainty is ahead of its accuracy for an expert,
  so a pace that waits for the state to be sure that a player is strong waits for an estimate that is late. The pace
  alone will not make recognition fast; the update has to stop being sure before it is right, or the questions have to
  be chosen to tell an expert apart while the band is wide. As for the pace: `model.js` `OPEN.MAX` (3 units in any 15
  answers [code]) is a hand-set cap, and it is what keeps an expert on 4 to 12 easy units for 50 answers. The state
  already holds what a certainty-driven pace needs: its prediction on a unit not opened yet, with its variance. Two cautions, from #1902 and from this log. The certainty to
  read is the unit's, not the root's alone: an IMR-course RA knows some units and not others, 2.4 logits apart, and
  #1902's rule on the root's lower bound opened everything for that RA in 8 to 9 seeds of 10. And the opening's own
  brake (no opening while `OPEN.K` units are shaky) must stay, read from the state: it is what stops a wrong opening
  from compounding. Harder questions on the units already open (typed, look-alike choices, one photo) raise the
  information without opening anything: the expert-looking devices got 0 to 6 typed questions in their first 50
  answers. Which of the two does more is a mechanics question for the rated world (rule L11), with #1902's arms.

## 8. The proposal, and what a switch-on would take

Nothing is switched on by this PR.

**1. The part that passes: the difficulty of the photo served, corals.** The state does not read it, the draw raises
it as players improve, and a part that reads it predicts 8 held-out players of 11 better (+0.0043 nats).

- It is not to be served as tested. The logged `d` is the legacy scorer's rating: it moves with the players (R4a)
  and it goes when the legacy scorer goes. It was the instrument that shows the shortfall.
- The part to switch on is the one REE-437 found on the corals' rows 4268 to 11748: the specimen's own difficulty,
  a pooled level under the species (+0.0033 nats, 10 players of 10; `tools/studies/ree395/photo-part/README.md`).
  Its switch-on is REE-437's: a refit of the levels with the specimen level, the served model carrying its nodes, a
  rules version with progress replayed.
- At that refit, test `served` again on top of the specimen level. If the logged difficulty still passes, the
  specimen level does not hold all of it.
- Its effect on the curve is small: 4 to 13 points of rise for the corals' long players.

**2. The band: the noise is a value to estimate again, not a part to add.** It passes no test, and today's log
puts it at 0 to 0.0003 per answer for both subjects.

- At the next refit the fish's noise falls from 0.00158 to that range, and their band from ±117 to about ±59 to ±77
  [arithmetic: the floor at the folds' noises, for 0.115 of information per answer]. The corals' served noise is
  already in the range. **That range comes from a search that weighs answers, not players** (section 3): three long
  devices hold 59% of the fish answers, so the narrower band is what suits them, and it is not shown to suit the
  shorter players. Before a refit takes it, the search is to be run again with each player weighing the same, and
  both values reported.
- With no noise at all the band would narrow with the square root of the answers (±30 to ±44 at 700 to 1,700 answers),
  and the level would stop following anyone. The log does not ask for that: 0 is found in one fold of eleven.
- A band that narrows and a level that follows learning need the learning held by a part with few numbers, which is
  what `grow_u` is. It does not pass. Its gate is to be read again when more players have long logs: the reading
  needs players who start as beginners and go on for 1,000 answers, which this log holds for two fish devices and no
  coral device.

**3. The start and the chart: a reader's change, not the model's.** The state is right to start at the pooled mean
with a wide variance, and the first-launch priors are estimated (they sit at the mean because five coral devices and
three fish devices could be read, `tools/studies/ree395/switchon/README.md`). What misleads is drawing the search for
the level and the learning as one line from the typical level. Options for the Journey, for the integrator and
Pierre: draw the curve from the answer where its band reaches its floor; or mark the first answers as "finding the
level"; or show the rise between two answers fixed in advance beside the level (never from the lowest point, which
overstates). None changes a score.

**4. The update's lag for a player far above the start, and the opening's pace** (sections 4.7 and 7). R7 shows the
lag on simulated experts; nothing here tests a remedy. Candidates, each to be judged in the rated world with #1902's
arms and then on the log [inferred]: an update whose variance falls by what an answer did tell, not by what it was
expected to tell; questions chosen to separate levels while the band is wide; a start that uses what the player says
of themselves, which bears on REE-456's question of removing the level question. Then the pace.

**5. The look-alike mark in the scoring record** holds part of the outcome (section 2.2). A reading that takes it as
a predictor of the answer is wrong by construction. The game itself reads it only to weigh a right answer's progress
(`pgRightW`), where the answer adds no mix-up [code]. Worth a line where the record is described.

## 9. Limits, and what was not verified

- **The device is not the player, and the log is read from row 4268.** Pierre's two players have 1,000 to 2,000
  answers in their Journey; a Journey replays a player's whole log, across devices and from the tab's first row. This
  study cannot read names, so it cannot follow them. The two fish devices of 2026-12-09 look like such players;
  whether they are the ones he means is a [guess].
- **Three long players a subject.** Every reading on them is a description of six devices. The gate rests on 11 test
  players a subject, most of them with 150 to 700 answers: it speaks for players of that length.
- **A growth part could be real and fail this gate.** The gate asks for a better prediction of the next answer. The
  unit part and the root already follow a player answer by answer, so a growth part adds little to that, even where
  the fit estimates a clear slope. The gate does not say players do not learn; R0 says they do.
- **R0 is in-sample**: each long player's constant level is fitted on the answers it is read on.
- **The noises are estimated with the pooled side held**, on players whose answers are in it, on a grid, **and per
  answer, not per player**: the long devices decide them (sections 3 and 8). The equal-player search was not run.
- **R7 is a simulation of the filter on our own made-up players**: a constant level, the same on every unit, no
  learning, a draw reduced to one rule. It decides what follows from the update's rule and nothing about real
  experts; the lag it shows was not looked for on the log, which holds no true level.
- **Single points of a wide curve.** Every rise read on the served curve is a difference of two points, each known to
  ±73 to ±138. The lowest point is descriptive only.
- **The logged difficulty may also change with the app's versions** (a rescaling of the ratings), not only with the
  players: whether one fell inside these rows was not checked [guess]. If so, R4a's fall overstates what the players
  alone moved.
- **Adaptive selection**: the questions follow the player. R5 shows the difficulty served rising with practice, so a
  slope on practice and the difficulty served cannot be fully told apart; the corals' negative subject slope (section
  3) is left unexplained.
- **No remedy of section 8, item 4, is simulated or built.** The level-question study's world (#1902, open) would
  test them.
- **Not run**: the state's own replay with each part in `core.js`; the parts are in the fit's filter, which mirrors
  the state's step. Sea slugs: nothing can be told.

## 10. Re-run on whole histories, linked by player (REE-481)

Declared in section 1.11 before it ran. The Answers tab read again on 2026-12-11 at about 10:10 Manila, rows 2 to
16225 (newest row 2026-12-10 23:38), through the canonical extract of `tools/sheetdata/` (linked by player; a device
never signed in, "~anon", and a deleted account's answers are no player, as the sheet's `readlog.gs` reads them); the
extract deleted after the runs. `results.json` now holds this run; sections 2 to 9 keep the device run's figures. All
[measured] unless marked.

### 10.1 The rows

| | Device run (sections 2 to 9) | Player run |
| --- | --- | --- |
| Rows read | 11,958 (from row 4268) | 16,224 (from row 2) |
| Dropped | 4,266 before the Device column (not read), 15 winks | 87 of two devices never signed in (corals), 16 winks |
| Answers the fit reads | 11,943 on 18 devices | 16,121 from 17 players |
| Corals | 4,788, 16 devices, 11 test players | 7,430, 17 players, 15 test players |
| Fish | 6,987, 15 devices, 11 test players | 8,523, 13 players, 12 test players |
| Sea slugs | 168, 2 devices, 1 test player | 168, 2 players, 1 test player |
| Long players | corals 3 (500+), fish 3 (1,000+) | corals 6 (500+: 1,587, 1,072, 791, 691, 645, 578; two reach 1,000), fish 3 (1,000+: 1,736, 1,730, 1,234) |

The fish player with 1,730 answers was two devices in the device run (1,322 and 408 answers); the one with 1,234 had
1,030 answers from row 4268. "First ability 0" below is the first logged Ability; for a coral player whose first row
predates the first-launch question (2026-11-04) it is the Elo's start, not the answer "new". The corals gained
over half again of their answers and four test players, all from before row 4268. The base on the whole log: corals root
0.86, player spread 0.72, unit part 0.43 (device run 0.70, 0.95, 0.46); fish root 1.40, 0.83, 0.46 (1.28, 0.85, 0.37).

### 10.2 The gate

| Family, part | Corals: gain [95%], better / worse, p, adjusted p | Fish | Against the device run |
| --- | --- | --- | --- |
| growth, `prac` | +0.0008 [−0.0029, +0.0044], 8 / 7, 0.33, 0.44: off | +0.0005 [−0.0006, +0.0016], 7 / 5, 0.17, 0.34: off | the same |
| growth, `grow_u` | +0.0015 [−0.0004, +0.0035], 12 / 3, 0.056, 0.12: off, **leans** (spread 0.11) | +0.0008 [−0.0004, +0.0020], 8 / 4, 0.085, 0.23: off, **leans** (spread 0.11) | changed: from 5 / 6 and 6 / 5 to leaning in both |
| growth, `grow_s` | −0.0001, 5 / 10, 0.55: off | +0.0003, 5 / 7, 0.40: off | the same |
| noise, `noise` (per answer) | +0.0011 [−0.0009, +0.0031], 7 / 8, 0.14: off | +0.0002 [−0.0001, +0.0006], 8 / 4, 0.13: off, leans | the same verdict |
| noise, `noise_p` (each player the same) | +0.0014 [−0.0012, +0.0040], 7 / 8, 0.13: off | +0.0002 [−0.0003, +0.0006], 8 / 4, 0.20: off, leans | new |
| served, `served` | +0.0000 [−0.0033, +0.0034], 9 / 6, 0.49: **off** (slope −0.60) | −0.0002, 6 / 6, 0.73: off | **reversed for the corals**: it passed (+0.0043, 8 / 3, p 0.024) |

- **No part passes in either subject.** The corals' photo difficulty no longer passes: on the 15 test players of the
  whole log the logged difficulty predicts no better (+0.00004 nats). Its pass rested on the device run's 11 coral
  test players, who were nearly the same play as REE-437's rows (study B's point).
- **Each player's own rate of learning a unit leans in both subjects** (12 of 15 coral players better, 8 of 12 fish),
  without passing after the family's correction. It is the part study B's test (REE-480,
  [2026-12-11-growth-test-study-b.md](2026-12-11-growth-test-study-b.md)) asks about in another form.
- **The noise the log finds moved.** Weighed per answer, the corals' root noise is 0.0003 to 0.003 per answer
  (median 0.001; device run 0 to 0.0003), four times what they are served (0.00025 on the fit's scale); weighed per
  player, 0.001 to 0.003 (median 0.003). The fish: 0.0001 in 11 folds of 12 and 0.0003 in one, per answer; 0.0001 to
  0.0003 per player: the served 0.00158 is still 5 to 16 times above it. Neither weighing passes the gate. So the
  device run's "the corals' served noise is already in the range" is **reversed**: on whole histories the corals' log
  asks for more noise, not the same; the fish's for less, as before.

### 10.3 The long players' curves, between the fixed windows

Rises are the mean over each player's last 100 answers minus the mean over their answers 201 to 300, in points
(section 1.11). R1 is the served curve as the Journey draws it (`served.js`, players with 500 answers or more); R2 the
fit's filter, the player held out (the root; for `grow_u`, the level over the player's units).

| Long player | R1 served: early → late, rise; late band | R2 base | R2 `noise` | R2 `noise_p` | R2 `grow_u` level |
| --- | --- | --- | --- | --- | --- |
| Corals, 1,587 | 916 → 1064, **+148**; ±76 (floor ±74) | +88 | +241 | +263 | +161 |
| Corals, 1,072 (first ability 0) | 1115 → 1183, +68; ±73 (±68) | +29 | +56 | +56 | +51 |
| Corals, 791 | 1042 → 1076, +34; ±73 (±70) | +2 | +95 | +95 | +54 |
| Corals, 691 (first ability 0) | 1054 → 1108, +54; ±73 (±69) | +53 | +2 | −45 | +58 |
| Corals, 645 (first ability 0) | 1135 → 1134, −1; ±73 (±69) | −23 | +47 | +47 | −9 |
| Corals, 578 (first ability 0) | 1163 → 1179, +16; ±77 (±73) | −28 | +7 | +75 | 0 |
| Fish, 1,736 | 1082 → 1254, **+172**; ±117 (±116) | +94 | +131 | +131 | +157 |
| Fish, 1,730 (first ability 0) | 1144 → 1145, +1; ±120 (±117) | +39 | +29 | +29 | +51 |
| Fish, 1,234 | 1438 → 1268, −170; ±119 (±118) | −86 | −124 | −140 | −76 |

The served curve's other fish players with 500 answers or more (R1 only): 770 −30, 688 +59, 559 +1.

- **R0**, with no model of learning (first fifth to last, threshold +5 points for two thirds): corals +13.8 (1.13
  logits, about 200 points), +3.5, +4.7, −5.2, −7.4, +2.2: 1 of 6; fish +9.9 (+0.78 logits), +6.4 (+0.52), −6.8: 2 of
  3. The device run: 3 of 6. **Changed**: learning shows clearly for three long players (one coral, two fish), not as
  a cohort.
- **The band is at its floor** (H2): ±73 to ±77 against floors of ±68 to ±74 for the corals, ±117 to ±120 against
  ±116 to ±118 for the fish. **The same.**
- **The unit parts** (H3): the mean of a long player's unit parts stays within 11 points of 0 at every checkpoint.
  **The same.**
- **The two players Pierre named** cannot be named here (rule D2); the integrator maps the answer counts back. The
  coral player with 1,587 answers rose by 148 points on the served curve between the windows, and by 241 to 263 under
  the noise the log finds; the fish player with 1,736 by 172.

### 10.4 The other readings

- **R4a** (legacy ratings): corals 230 photo sets, 145 fall and 85 rise (mean −0.059 logits); 23 units of 37 fall,
  mean −0.046. The long players' mean progress by R0: +0.19 logits. Direction holds, about a quarter of the progress
  (device run: a sixth). Fish: 27 photo sets, 13 units, 10 rise: too few. **The same reading.**
- **R4b** (the state's pooled side frozen after the warm-up): the frozen arm's rise is larger by −12, +7, −25, −1, +5 and
  −3 points for the corals and −8, +2, −2 for the fish (declared: 35 for two thirds); later answers: corals +0.0007
  (4 better, 6 worse), fish −0.0031 (1 and 4). **H4 does not hold in the fit: the same.**
- **R4c** (exploratory): corals +0.078 (correlation +0.63), fish +0.048: no absorption. The same.
- **R5** (the draw): the logged photo difficulty rises with practice for 4 of the 6 coral long players and the 3 fish;
  success stays within 5 points of the logged Expected in most blocks for 2 of 6 coral and 3 of 3 fish players.
  With `served` off, **H5 is not supported for the corals: reversed**; the fish: the same.
- **R6**: the filter is sure to half a logit from answer 9 to 32 (corals) and 25 to 41 (fish). The players who look
  expert get 0.076 to 0.086 of information per answer on answers 21 to 50 (corals, 6 players) against a median of
  0.092, and 0.053 to 0.083 (fish, 5) against 0.086; they met 4 to 6 units in their first 20 answers. The same.
- **R7** (simulated, at the new spreads: experts two spreads above the mean, +1.43 and +1.66 logits): known at answer
  17 and 20; found at a median of 58 (corals) and 62 (fish) at the aim, 85 and 102 capped. **The update is still too
  slow at the aim (over 50): the same. What the expert is asked no longer doubles it for the corals (1.5 times, the
  declared factor is 2): changed**; the fish 1.6 times, the same.

### 10.5 What changes in the conclusions

| | Device run | Player run | |
| --- | --- | --- | --- |
| H1, growth | not supported | not supported; `grow_u` leans in both subjects | changed (figures) |
| H2, noise floor | supported | supported; the corals' log asks for 4 times the served noise, the fish's for a fifth to a sixteenth | the floor the same; the corals' noise reversed |
| H3, unit parts | not supported | not supported | the same |
| H4, ratings | legacy: small; state: not supported | the same | the same |
| H5, the draw | corals supported in its main part (`served` passes) | corals not supported (`served` +0.0000, p 0.49); fish not | **reversed for the corals** |
| Section 8, item 1 (switch on the coral photo difficulty through REE-437) | the one part that passes | nothing passes on whole histories | **reversed**: REE-437's specimen level needs its own test on a later cohort (study B), not this support |
| Section 8, item 2 (the fish band to about ±59–77 at the next refit) | from a per-answer search | per player too: the fish noise 0.0001 to 0.0003 | the same |
| Section 8, item 4 (the update's lag for an expert) | 63 and 59 answers | 58 and 62 | the same |

Reproduce: [tools/studies/ree474/README.md](../../tools/studies/ree474/README.md). The record:
`tools/studies/ree474/results.json`.
