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
entre le début de la session et la fin de la session». Decided the same day, on putting REE-474 into the rewrite right
after step 2: «oui!!!».

**Labels (rule W11).** [measured]: computed on the log by the tools of this PR. [code]: read in the repository.
[arithmetic]: follows from numbers in the repository. [inferred]: this note's reading of a measure. [guess]: not
checked.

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
passing. One clock of 40 minutes per run (rule L11).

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
