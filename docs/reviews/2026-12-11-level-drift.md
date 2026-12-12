# The level's drift: why corals and fish differ, and whether the state should learn it (REE-485, 2026-12-11)

**Status: a study with its tools (offline, REE-485, under REE-474; part of REE-395).** Nothing here is served, switches
a part on, changes the app, a sheet tab or a rule. Written against `origin/main` at `0f9b7d6e`, with #1908's
`tools/sheetdata/` merged in. No player is named (rule D2): players appear only as local labels in memory, and the
name map stays in a private file outside the repository. Tools:
[tools/studies/ree485/](../../tools/studies/ree485/README.md).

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

- 14:22 (relayed): «Aujourd'hui j'ai fait quelques dizaines de réponses sur les poissons, dont plusieurs fausses, et
  mon niveau Elo s'est effondré... Le niveau ne devrait pas pouvoir bouger autant sur la base des toutes dernières
  réponses. Le niveau devrait être calculé au global (avec éventuellement un terme d'apprentissage) donc c'est hyper
  punitif (et faux) d'impacter autant le score sur la base de quelques réponses fausses».
- 14:24 (relayed), his model of the level: «Stable mais dont l'incertitude diminue avec le nombre de réponses, et dont
  la valeur peut évoluer (plutôt vers le haut) en fonction de l'apprentissage. La seule raison qui ferait tomber un
  niveau réel, c'est le temps entre les moments de pratique pour la personne, en jeu ou dans la réalité.»
- 14:25 (relayed), on an uncertainty that shrinks with every answer: «A condition que le moteur modélise les processus
  correctement. C'est une grosse hypothèse et objectif ambitieux».

- 14:47 (relayed), on forgetting: «en science de l'apprentissage il y a 2 temporalités pour l'oubli. Une pause courte
  se rattrape vite. On est "rouillé" mais l'information est encore dans notre cerveau. Mais plus la pause est longue
  et plus on a tendance à vraiment oublier des trucs, notamment ceux qu'on connaît le moins. Et il faudra donc plus de
  travail de rattrapage pour revenir au niveau d'avant.» And on his own fish session of the day, after three weeks
  away: «Là c'est juste que j'étais pas échauffé».

The first three are in the declaration (section 1). The last four came after the rows were read: what they added is
listed in section 2.2, each built before its own run.

**Labels (rule W11).** [measured]: computed on the log by the tools of this PR. [code]: read in the repository.
[arithmetic]: follows from numbers in the repository or measured here. [inferred]: this note's reading of a measure.
[guess]: not checked. [simulated]: on made-up players.

## Summary, in plain words

**Three words, by what they do for a player.**

- The **drift** is how far the engine lets a player's level move between two answers. With a large drift the level
  follows the latest answers closely, a few misses pull it down, and its margin never narrows. With a small drift the
  level settles and its margin narrows, and a real change is followed more slowly.
- The **photo memory** is the engine remembering that a player has already been shown a colony or a fish. A right
  answer on it then says less about their level.
- The **computed guess** is the chance of a right answer by luck, worked out from which wrong names were offered (a
  look-alike is hard to rule out, a far genus easy) instead of one chance in four.

**What was read.** The whole answer log on 2026-12-11 (16,121 answers of 17 players, each player's devices joined):
7,430 coral answers, 8,523 fish answers. 15 coral players and 12 fish players have 100 answers or more and are the
test players. Sea slugs have one such player: nothing can be told for them. All figures are [measured] unless marked.

**1. Why the corals' drift came out ten times larger than the fish's.** It is not that corals are learned another
way. Three things, in this order:

- **The way the refit weighed players.** In the engine's own replay, two coral histories ask for a large drift. The
  replay can read only 203 and 51 of their answers (the others predate what it needs), and the refit gave each the
  weight of a player of 1,587 answers. With every answer weighing the same, the replay finds **the same small drift
  for the corals and the fish, about 0.0001**. On the 136-answer player Pierre is right: 51 answers decided.
- **Older coral answers the engine never replays.** 1,964 coral answers, almost all from the app's first weeks, are
  outside the replay. Read with them, the corals do move more: 4 coral players of 15 clearly ask for a drift, against
  2 fish players of 12, who ask for a small one. On the answers the replay does read, corals and fish agree (0.0002
  and 0.0001).
- **Where the movement sits**, for those four: in the first 100 answers, on the first answers of a genus just
  opened, and after a break. It is not the repeats of photos, and it is not fast learning.
- **Pierre's reading of the 578-answer player holds only in part.** Genera did open fast (33 in the first 300
  answers) while the success fell from 92% to 68%. But in answers 201 to 300 the success is 68% on genera just opened
  and 68% on genera already met. What the engine cannot follow is a level that comes back much higher at the end
  (96% right on the last 78 answers), in a history with three breaks, the longest a 25-day one.

**2. A right answer on a photo seen again: memory or level?** Both, as Pierre said, and they can be told apart.

- With the level measured on new photos only, a photo seen again is answered **4.4 points better** on the corals
  (8 players of 12, beyond chance) and 3.6 points on the fish (6 players: cannot tell).
- The drift does not stand in for the memory. Without the repeats the corals' drift is the same. The memory's best
  size does not change with the drift either.
- The refit's "memory falls to nothing" came from the same weighting: a player with one return weighed as much as
  the player with 686. Among players with 10 returns or more, the memory keeps a size of 0.35 to 0.5.
- **Pierre's idea that memory is stronger when few different observations of a unit were shown recently is not
  supported.** As first declared the sign is the other way (5 players of 6). Read fairly, on answers with a full
  window of 20 earlier answers on the unit, there is no difference (5 coral players, 2 fish players: too few).

**3. Should the drift be learned per player, with a direction?** Eleven ways to set it were judged on held-out
players, each the same in both subjects.

- **No way predicts players better beyond chance than one drift per subject**, in either subject. One drift shared
  by the subjects is not worse than one per subject. The drift's value hardly changes the predictions; it changes
  the margin shown, and how hard a miss hits.
- **A drift learned per player after every answer, as Glicko-2 does, predicts worse.** One right-or-wrong answer says
  almost nothing about how fast a level moves. Learned over 15 answers at a time it leans for the corals (better for
  11 players of 15) and does nothing for the fish. It also makes some players' levels swing by hundreds of points.
- **A learning term exists in the log for the corals**: a genus starts about 0.8 logit lower and catches up within
  about 10 answers on it. It leans (11 coral players of 15) and does not pass. The fish show nothing.
- **Pierre's model** (no drift within a session, a learning term, time away) is the best-supported learned model on
  the corals (better than a drift per subject for 11 of 15, not beyond chance) and ties on the fish. But the log
  fills in "time away" differently from his sentence: it finds almost no fall of the level after a break, and a
  large loss of certainty. After a break the level then moves a lot on the first answers. As fitted, it would take
  his own fish level down by 146 points on his last day (38 answers, 3 misses), against 51 today.
- **His model with two kinds of forgetting** (a warm-up after a break, a lasting loss on what is known least) does
  not predict better either, and the log cannot say whether the two kinds exist: it holds 7 coral returns and 6 fish
  returns after a week or more away. What it fits is a dip after a break that fades slowly, and no lasting loss. On
  his own requirement it does best: his 3 misses of that day would move his level by 6 points.
- **A few misses.** For a player right 95% of the time, a miss costs 29 points and a right answer gives back 1.6
  under today's fish drift. Under one small shared drift a miss costs 8 points, and the worst fall over 20 answers of
  any long player is 31 points instead of 117.
- **Is the margin honest?** For the fish, yes, at every drift, even none: forecasts of the next 50 answers fall
  inside the margin 96 to 98 times in 100. For the corals no way is fully honest: 87 to 89 times in 100 with a small
  drift, 89 to 94 with a larger or a learned one. A larger drift does not repair it. Something else about the corals
  is not modelled [inferred].

**Recommendation: one fixed drift for every subject, estimated with every answer weighing the same.** In the
engine's replay that is about 0.0001 for corals and fish: a margin of about ±60 points for a long player, in both
subjects, instead of ±78 and ±119 today [arithmetic]. It is the only way that meets "one engine", "the margin
narrows" and "a few misses do not sink a level" together, and no other way predicts better. Its known cost is that
the corals' margin is then too confident. Pierre's model is the candidate to judge again when more players have
long histories.

**4. The computed guess: Pierre's doubt is justified.** It did not fail because it predicts worse. It predicts
better for 11 coral players of 14. One of the players the whole histories add is predicted much worse, on only 51
answers, and the test reads the players' mean. On #1851's rows the guess still passes today (8 players of 9, p
0.006), with today's engine and with the refit's. With the 13 players of whom 100 answers or more are judged, it
passes on the whole histories too (+0.0062, 11 of 13, p 0.002). At this size the test would see a real gain of
#1851's size about one time in three.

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

## 2. The runs

### 2.1 The rows

The declaration (commit `cb7d5418`) was pushed before the first read. The Answers tab, rows 2 to 16,225 (its last row
at about 13:45 Manila on 2026-12-11), fetched by `tools/sheetdata/`'s plan: columns A, B to O, R to W and Y; P, Q and X
never. The replies were saved to private files by the connector and never entered the agent's context. All [measured].

| | Rows |
| --- | --- |
| Read | 16,224 |
| Dropped: a device never signed in | 87 |
| Kept, each with its player | 16,137, of 17 players on 17 devices |
| Not quiz answers (winks) | 16 |
| Answers | 16,121 |

| | Answers the fit reads | Players | Test players (100+) | Read by the state's replay |
| --- | --- | --- | --- | --- |
| Corals | 7,430 | 17 | 15 | 5,421 of the test players' 7,385 |
| Fish | 8,523 | 13 | 12 | all 8,426 of the test players' |
| Sea slugs | 168 | 2 | 1: **the measure cannot tell** | |

The state's replay reads an answer only with a logged Expected and a scoring record. 1,964 coral answers of the test
players have neither: sheet rows 92 to 9,236, of which 1,963 are before the Device column (row 4268). Every fish
answer has both. So "whole histories" means two things here: the filter reads every answer (section 1.3), the replay
reads what it can.

### 2.2 What changed after the declaration, and why

Each item was built before its own run. No figure of an earlier run changed when a run was repeated with more parts.

1. **The newly opened unit.** The declared mark (until the unit part's variance has halved) does not discriminate: a
   unit takes 31 to 46 answers to be half known where one is, and most players never reach that, so every answer
   read as "newly opened". Replaced by right minus expected by the answer's rank on its unit (section 3.4): a unit
   is newly opened for its first N answers, N being where the dip ends (corals 5, fish 3). The variance reading is
   kept in the record.
2. **Two declared thresholds turned out unable to discriminate.** No player moves the players-equal estimate by a
   factor of 3 (the two named players move it by 2.1 and 2.5), so by the declared rule nobody is a "carrier" in the
   filter; the replay's readings are given beside. And the answers-pooled estimate of the corals is itself large in
   the filter (0.0017), so "within a factor of 3 of it" names nothing; the counterfactuals are read against the
   fish's value instead.
3. **`vol15`: Glicko-2's step with a rating period of 15 answers.** Before question 3 ran, a simulation on made-up
   players showed that one answer a period learns nothing: with the constraint τ at 3 or under, the drift does not
   move in 1,500 answers whatever the player; at 10 it climbs for every player and predicts worse (−0.012 nats)
   [simulated]. With 15 answers a period (Glickman advises 10 to 15) it falls for a still player and not for a
   moving one. The step then reads the period's drift (15 times the per-answer one). Judged beside the declared
   family, never inside it.
4. **`shared_re`**: `shared` under the random-effects weights, the value the rule of 1.6 serves.
5. **Counterfactuals C5 to C8** (section 3.5), from what the declared readings showed: a learned direction, a
   player's own part per format, the player's spread, and the rows the replay reads.
6. **M2 on a full window** (section 4.2): the declared split confounds few observations with few answers on the unit.
7. **On Pierre's words of 14:22, 14:24, 14:25 and 14:47**:
   - how far a few misses move a settled level (section 5.4);
   - the arm `stable`, his model, with its own family under max-T (section 5.2); the arm `served`, today's drift;
   - the honesty of each arm's uncertainty (section 5.3), and a simulation where the true level is known (5.5);
   - the arm `stable2`, his model with forgetting on two time scales, and the first answers back after a break read
     on the log (section 5.7).
8. **The guess**: the players of whom the judge reads 100 answers or more, and a sign test, beside the declared test
   (section 6). The power's resamples read each test by its normal approximation.
9. **Not done**: the rated world (`tools/ratedworld.js`). Its players go through the game's state, and the arms live
   in the fit's filter. Section 5.5 is a simulation of the filter on made-up players instead.

Compute, each run under the machine slot: the folds 158 s and 92 s; question 1, 133 s (run three times as parts
were added); question 3, 147 s on three processes with every arm (four times); the replay's grid 16 s; the guess's
judge 180 to 360 s a run, four runs; question 2, the breaks, the misses and the simulation, under 2 s each.

## 3. Question 1: why the subjects differ

### 3.1 The fixed drift, by weighting and by instrument

The level's drift that predicts the players' next answers best, per answer. "Without" is the range when each test
player is left out in turn. [measured]

| | Corals | Fish |
| --- | --- | --- |
| **The filter, every answer.** Answers pooled | 0.00166 (without: 0.00045 to 0.0023) | 0.000136 (0.00008 to 0.00018) |
| Players equal, every player (#1911's weighting) | 0.00288 (0.0011 to 0.0034) | 0.000178 (0.00012 to 0.00032) |
| Players equal, histories of 100+ | 0.00299 (0.0012 to 0.0036) | 0.000175 (0.00012 to 0.00031) |
| Random-effects weights | 0.00186 (0.00045 to 0.0024); c = 1,551 answers | 0.000136; c infinite |
| **The filter, judged on the rows the replay reads.** Answers pooled | 0.000168 | 0.000136 |
| The filter fed those rows alone. Answers pooled; players equal | 0.000263; 0.000175 | the same rows |
| The filter judged on the other rows. Answers pooled | 0.0036 | none |
| **The replay (a grid).** Answers pooled | 0.0001 | 0.0001 |
| Players equal (every player; 100+) | 0.003; 0.003 | 0.0001; 0.0001 |
| Today's served, and #1911 as built | 0.000347 (0.00025 on the fit's scale); 0.00408 | 0.00158; 0.000148 |

- **The random-effects weights** (section 1.4). For the fish the variance between players of the contrast is
  estimated at 0: every answer weighs the same. For the corals a player weighs n / (n + 1,551): close to their
  answers, since no history is far above 1,551. On both subjects together it is 0 again. So the principled weighting
  is, on these data, answers pooled; players-equal is what a much larger difference between players would justify.
  At the convention's other value (0.0001) the between-player variance is 0 in both subjects.
- **Leaving out one player.** Players equal: 0.0014 without the 578-answer history and 0.0012 without the 136-answer
  one, between 0.0028 and 0.0036 without any other. Answers pooled: 0.00045 without the 578-answer history, 0.0012
  to 0.0023 otherwise. So in the filter the two players pull the corals' value up, and without either it is still 7
  to 8 times the fish's.
- **In the replay the two decide it.** Each test player's own best drift there, and what it gains per answer:
  0.03 and +0.0235 nats for the 578-answer history (203 answers read), 0.03 and +0.0303 for the 136-answer one (51
  read), 0.003 and +0.0022 for the 1,587-answer one, 0.01 and +0.0018 for a 197-answer one, and at most +0.0005 for
  the eleven others. Players equal, two means of +0.02 to +0.03 over 15 players outweigh everything else; answers
  pooled, their 254 answers are 5% of 5,443.

### 3.2 Who asks for a drift

A history asks for a drift when its own best drift gains 1.92 nats or more over none (section 1.4; in the filter,
every answer). [measured]

| History (answers) | Own drift | Gain, nats (per answer) | Where the gain falls | Under the counterfactuals: without the repeats, the start, the newly opened units |
| --- | --- | --- | --- | --- |
| Corals, 1,587 | 0.01 | 9.7 (+0.0061) | The first 100 answers hold 2.5 times their share; 43% of its answers show a colony seen before; no break | 2.6, 8.3, 11.1 |
| Corals, 691 | 0.01 | 4.8 (+0.0069) | The first 5 answers on a unit hold 2.8 times their share (3.3 nats on 173 answers) | 5.8, 5.1, 3.4 |
| Corals, 578 | 0.03 | 15.1 (+0.0261) | The Duel tab 8.4 nats (301 answers), four choices 5.6 (150); neither the start nor new units | 10.3, 15.5, 13.6 |
| Corals, 136 | 0.03 | 5.7 (+0.0419) | 4.8 of the 5.7 nats in its first 100 answers | 6.2, **1.1**, **0.2** |
| Fish, 1,736 | 0.0003 | 2.7 (+0.0015) | Typed answers 2.0 nats | 2.0, 2.7, 2.6 |
| Fish, 1,234 | 0.0003 | 2.2 (+0.0018) | Typed answers 3.1 nats | 2.1, 2.2, 1.8 |

The eleven other coral histories gain 0.8 nats at most, six of them nothing; the ten other fish histories 1.3 at
most. Of the four coral histories that ask, the replay reads 1,587, 154, 203 and 51 answers.

### 3.3 What the candidate causes measure

Each cause against the histories' own gain per answer, by rank, over the test players. Descriptive. [measured]

| Cause, and its measure | Corals (15): Spearman | Fish (12) |
| --- | --- | --- |
| Fast learning: the rise from the first fifth to the last | −0.20 | +0.28 |
| A level that goes up and down: the range between fifths | +0.51 | +0.20 |
| Long breaks: how many | −0.19 | −0.11 |
| The change across a break (20 answers after against 20 before, absolute) | **+0.77** | +0.20 |
| Repeats: the share of answers on a colony seen before | +0.38 | −0.38 |
| Few units: the units met | −0.21 | +0.27 |
| The start: the last level's distance from the mean | +0.34 | −0.23 |
| The answers | +0.10 | +0.10 |

- **Not fast learning.** The four coral histories that ask do not rise more than the others. Two of them move
  without rising: the 578-answer one reads +9.7, −4.0, −4.3, −10.0, +11.8 points by fifths (right minus expected
  under a constant level); the 136-answer one falls, +22.9, +17.7, −8.1, −21.2, −9.2.
- **The change across breaks goes with it most**, for the corals: +15.8 points after the 578-answer history's breaks
  (3 breaks, the longest a 25-day one), −41 after the 691-answer one's single break.
- **What differs between the subjects' histories**: a coral history shows a colony seen before on 2% to 43% of its
  answers (26% to 43% for the three longest), a fish history on 0% to 9%; the corals' answers are spread over the
  formats (two, three and four choices, Again, the Duel tab), the fish's are mostly four choices.

### 3.4 The newly opened units, and Pierre's reading of the 578-answer player

**The dip of a unit just opened** [measured]. Right minus expected by the answer's rank on its unit, each test
player's own mean, then the mean over them:

| Earlier answers on the unit | 0 | 1 | 2 | 3 | 4 | 5 to 9 | 10 to 19 | 20+ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals, points (± its standard error) | −5.2 (2.3) | −3.6 (2.1) | −0.2 (1.5) | −0.4 (2.6) | −1.4 (2.0) | +0.8 (1.3) | −0.2 (2.5) | +3.8 (1.9) |
| Fish | −3.4 (2.0) | −1.0 (2.0) | −0.1 (1.7) | +0.7 (2.3) | +4.8 (1.2) | +0.9 (1.1) | +1.9 (1.2) | +0.4 (4.2) |

A unit is answered 5 points worse than the player's level says on its first answer (corals; 3 for the fish), and
the dip is gone by the third. By the rule fixed in the tool a coral unit counts as newly opened for 5 answers, a
fish unit for 3.

**The 578-answer history** [measured], per block of 100 answers: the genera opened in the block, then the share
right on genera newly opened and on genera already met (answers).

| Answers | 1 to 100 | 101 to 200 | 201 to 300 | 301 to 400 | 401 to 500 | 501 to 578 |
| --- | --- | --- | --- | --- | --- | --- |
| Genera opened | 16 | 9 | 8 | 1 | 0 | 0 |
| Right on genera newly opened | 86% (57) | 88% (42) | 68% (40) | 80% (10) | 91% (11) | none |
| Right on genera already met | 100% (43) | 84% (58) | 68% (60) | 81% (90) | 85% (89) | 96% (78) |

- **Genera opened fast**: 33 in the first 300 answers, where the success falls from 92% to 68%. That part of
  Pierre's reading holds.
- **The fall is not on the new genera.** In answers 201 to 300 the success is 68% on both. And without the newly
  opened units' answers in the judgment this history still asks for a drift (13.6 nats of 15.1): its movement is on
  genera it had met.
- **What moves is the end.** Its last 78 answers are 96% right, with no genus opened. Its drift's gain is on the
  Duel tab (8.4 nats; 301 of its 578 answers) and on four-choice questions (5.6). Whether those last answers are
  the Duel tab after the 25-day break was not checked row by row [guess, from #1911's note of 128 late coral answers
  by one player on the Duel tab].
- **The 136-answer history is the one Pierre's two readings fit.** 32 genera opened in its first 100 answers (72%
  right on newly opened, 87 answers; 85% on met, 13). It stops asking for a drift when its first 100 answers are not
  judged (1.1 nats) and when the newly opened units' answers are not (0.2). And the replay reads 51 of its answers.

### 3.5 The counterfactuals

The players-equal estimate of the level's drift, estimated again. [measured]

| | Corals | Fish |
| --- | --- | --- |
| As it is | 0.00299 | 0.000175 |
| C1, without the repeats (they neither move the level nor are judged) | 0.00381 | 0.000163 |
| C2, without the first 100 answers in the judgment | 0.00117 | 0.000144 |
| C3, without the newly opened units' answers in the judgment | **0.00043** | 0.000168 |
| C3, the unit part's starting spread searched too | 0.00309 (spread 0.30; fitted 0.43) | 0.000193 (0.42; 0.46) |
| C4, the unit's own drift searched too | 0.00299 (unit: 0) | 0.000175 (unit: 0.00043) |
| C5, with a learned direction (the unit rising with practice) | 0.00276 (rise 1.19, half-life 12) | 0 (rise 0.48, spread 0.45, half-life 1.9) |
| C6, with a player's own part per format | 0.00208 (spread 0.23) | 0.000112 (0.15) |
| C7, the player's starting spread searched too | 0.00312 (0.64; fitted 0.72) | 0.000186 (0.88; 0.83) |
| C8, judged on the rows the replay reads (answers pooled) | 0.00539 (0.000168) | the same rows |

**Corrected after Codex on #1922.** An answer the filter refuses (`side.learn`: C1 and C8's "alone") grew the level's
and the unit's variance by the drift all the same, so the refused answers widened the state they were meant to leave
alone. The filter now leaves the state as it was for such an answer (no mean, no variance, no volatility step;
`levelfit.py` `predict`, with a test on a filter that carries a drift). Question 1 was run again on the same rows (2 to
16,225, cut from the sheetdata extract of rows 2 to 16,343). Only the refusing counterfactuals moved: C1 (corals 0.00309
to 0.00381, fish 0.000154 to 0.000163; the own drifts and gains of the histories in 3.2's last column), and C8's
"fed those rows alone" for the corals (answers pooled 0.000235 to 0.000263; players equal 0.000394 to 0.000175). Every
other figure of question 1, and every figure of the other questions, is identical. No reading changes direction.

**Reading** [inferred].

- **Not the repeats, not the spreads, not the unit's drift.** C1, C3's spread, C4 and C7 leave the corals' value
  near where it was (C1 raises it from 0.00299 to 0.00381, none of them lowers it).
- **The drift pays on the answers where only the level speaks.** Without the first answers on a unit in the
  judgment the corals' value falls sevenfold, to 2.4 times the fish's. On a unit a player has practised, the unit
  part has learned what the level got wrong; on a unit just opened the prediction is the level alone, and a level
  left behind shows. A curve for the dip itself (C5) does not replace the drift: the dip is small and the same for
  everyone, the stale level is not.
- **The start** holds part of it (C2: a factor of 2.6), **the formats** a smaller part (C6: 1.4).
- **The same model reads the same drift on the same kind of rows.** Answers pooled, on the rows the replay reads,
  the corals are at 0.00017 and the fish at 0.00014. The corals' larger value in the filter comes from the 1,964
  answers of the app's first weeks (0.0036 there).
- **Not explained**: why four coral players and no fish player have a level that goes up and down this much. The
  measures point to breaks and to the formats they played; no counterfactual here removes it for the 1,587-, 691-
  and 578-answer histories.

## 4. Question 2: drift against photo memory

### 4.1 M1, the size of the memory

The level is moved by never-seen photos only; right minus expected on photos seen again, minus the same on photos
never seen, per player with 10 seen-again answers or more. [measured]

| | Corals | Fish |
| --- | --- | --- |
| Seen-again answers of the test players | 1,832 of 7,385 | 405 of 8,426 |
| Seen again, never seen (points) | +4.2, −0.2 | +4.9, +1.3 |
| **The difference** [95%], players better / worse, one-sided p | **+4.4 [+0.6, +8.2], 8 / 4 of 12, 0.014** | +3.6 [−2.8, +9.9], 4 / 2 of 6, 0.14: cannot tell |
| Last answer on the photo right | +8.1 [+3.5, +12.8], 10 / 1 | +5.9, 4 / 1 |
| Last answer on the photo missed | −7.7 [−13.3, −2.0], 1 / 7 | 2 players |

The split by the last outcome is biased apart, as declared: a photo missed is on average a harder photo, and this
model holds no difficulty of the photo. The unsplit figure is the one to read.

### 4.2 M2, Pierre's hypothesis: fewer different observations shown recently, more memory

| | Corals | Fish |
| --- | --- | --- |
| As declared: the previous 20 answers on the unit, split at the median (13 observations) | few +2.5, many +7.6: **−5.1** [−12.3, +2.0], 1 / 5 of 6; p for his direction 0.95 | 2 players: cannot tell |
| The previous 10; 50 (exploratory) | −5.2, 1 / 5; −6.7, 0 / 6 | cannot tell |
| A full window only: 20 answers on the unit before (added, exploratory) | few +6.6, many +8.0: **−1.5** [−8.8, +5.9], 3 / 2 of 5 | few +10.9, many +5.4, 2 players |

- **Not supported as declared**, and the declared reading is flawed: few observations in the window also means few
  answers on the unit yet, where a unit is answered worse anyway (section 3.4).
- **With a full window there is no difference** between few and many, for 5 coral players. The measure cannot tell
  a small effect at this size; the two fish players go his way.

### 4.3 M3 and M4: the drift does not stand in for the memory

- **M3.** Without the repeats the corals' drift is 0.00381 against 0.00299 (C1). The one history where repeats
  hold much of the gain is the 1,587-answer one (9.7 nats with them, 2.6 without).
- **M4, in the state's replay** [measured]. The drift's best value with no memory and with today's memory: answers
  pooled 0.0001 and 0.0003 (corals), 0.0001 and 0.0001 (fish); players equal 0.003 and 0.003, 0.0001 and 0.0001.
  The memory's best spread on the returns, at three drifts:

| | Corals: drift 0; 0.000347; 0.00408 | Fish: drift 0; 0.00158; 0.000148 |
| --- | --- | --- |
| Answers pooled | 1.0; 1.0; 1.0 | 1.0; 0.7; 0.7 |
| Players equal, every player with a return (#1911's search) | **0; 0; 0** | 0; 0; 0 |
| Players equal, 10 returns or more (10 players; 6) | 0.35; 0.5; 0.5 | 0; 0; 0 |

- **The memory's spread does not depend on the drift.** #1911's fall from 0.98 to 0.02 is the weighting: the
  replay's 1,374 coral returns are 686, 219, 186, 61, 56, 55, 37, 29, 17, 14, 6, 4, 3 and 1 per player, and each
  player weighed the same. It is 0 under that weighting even with no drift.

## 5. Question 3: the ways to set the drift, on held-out players

### 5.1 The declared family, and what was added beside

Each test player left out in turn; every number of an arm from the other players. Gains are in nats per answer
against `subject`, the reference: positive, the arm predicts that player better. [measured]

| Arm | Corals (15): mean loss; gain [95%], better / worse, one-sided p | Fish (12) |
| --- | --- | --- |
| `subject`, one drift per subject | 0.46141 | 0.40134 |
| `none` | 0.46288; −0.0015, 8 / 7 | 0.40158; −0.0002, 4 / 8 |
| `served`, today's drift | 0.46205; −0.0006, 8 / 7 | 0.40157; −0.0002, 4 / 8 |
| `shared`, one drift for every subject (players equal) | 0.46166; −0.0002 [−0.0014, +0.0009], 9 / 6 | 0.40160; −0.0003 [−0.0009, +0.0004], 4 / 8 |
| `shared_re`, the same under the random-effects weights (added) | 0.46202; −0.0006 [−0.0026, +0.0014], 8 / 7 | 0.40128; +0.0001 [−0.0002, +0.0003], 7 / 5 |
| `vol`, learned per player after each answer | 0.46292; **−0.0015** [−0.0037, +0.0007], 8 / 7, 0.90 | 0.40253; **−0.0012**, 4 / 8, 0.79 |
| `vol15`, learned over 15 answers (added) | 0.45948; +0.0019 [−0.0007, +0.0046], 11 / 4, 0.057 | 0.40164; −0.0003, 7 / 5, 0.64 |
| `dir`, a learned direction on `shared` | 0.46025; +0.0012 [−0.0004, +0.0027], 9 / 6, 0.065 | 0.40148; −0.0001, 4 / 8, 0.57 |
| `stable`, Pierre's model (added) | 0.46022; +0.0012 [−0.0003, +0.0027], 11 / 4, 0.058 | 0.40168; −0.0003, 6 / 6, 0.63 |
| `stable2`, the same with two kinds of forgetting (added) | 0.46160; −0.0002 [−0.0016, +0.0013], 8 / 7, 0.61 | 0.40163; −0.0003, 6 / 6, 0.63 |

**The declared family** (step-down max-T): `vol` over `subject` does not pass (adjusted p 0.90 and 0.79). `dir`
over `subject` does not pass (0.13 and 0.77). `dir` over `vol` passes for the corals (+0.0027, 11 / 4, adjusted p
0.040) and not for the fish (0.66).

**The numbers found**, over the 15 sets of other players [measured]:

- `subject`: corals 0.0012 to 0.0036 (median 0.0032), unit 0; fish 0.00012 to 0.00031 (0.00017), unit 0 to 0.0025.
- `shared`: 0.0006 to 0.0017 (median 0.0016). `shared_re`: 0.0002 to 0.0008 (0.00047).
- `vol`: a start of 0.0006 to 0.0017 and τ of 12.6 to 18.5, in the range where the simulation shows the step
  chasing noise. One history ends at a drift of 0.31 and one at the bound of 1.
- `vol15`: a start of 0.0004 to 0.0023 and τ of 2.6 to 4.8. The corals' histories end between 0.00017 and 0.012;
  the five highest are the four that ask for a drift in section 3.2 and the 197-answer one.
- `dir`: a rise of 0.73 to 0.97 logit, a half-life of 7 to 13.5 answers on the unit, and **a spread of 0 in 14 sets
  of 15**: beside a drift, the log gives every player the same rise.

### 5.2 Pierre's model, `stable`

No drift per answer. A rise the state learns per player, which fades as a unit is practised (`dir`'s part). Time
away: the level's mean falls by λ times the log of 1 + the days since the last answer, and its variance grows by κ
times the same. Five numbers, estimated on the other players of both subjects together. [measured]

| Its own family (max-T) | Corals | Fish |
| --- | --- | --- |
| Over `served` | +0.0018 [−0.0013, +0.0049], 8 / 7, adjusted p 0.11 | −0.0001, 5 / 7, 0.59 |
| Over `subject` | +0.0012 [−0.0003, +0.0027], 11 / 4, 0.088 | −0.0003, 6 / 6, 0.63 |
| Over `vol` | **+0.0027 [+0.0001, +0.0053], 10 / 5, 0.047: passes** | +0.0009, 6 / 6, 0.47 |
| Beside: over `vol15`; `shared`; `dir`; `none` | −0.0007, 6 / 9; +0.0014, 8 / 7; 0.0000, 4 / 11; +0.0027, 8 / 7 | 0.0000; −0.0001; −0.0002; −0.0001 |

- **The numbers found** (medians over the 15 sets, with their range): a rise of 0.81 logit (0.61 to 1.05); a spread
  between players of 0.48 (0 to 0.88; 0 in 2 sets); a half-life of 6.6 answers on the unit (1.8 to 12.5); **λ 0.015
  (0 to 0.047)**; **κ 0.18 (0.06 to 0.23)**.
- **What the log makes of "time away"** [arithmetic]. Ten days away lower the level by 0.015 × log 11 = 0.04 logit,
  6 points: almost no fall. One day away adds a variance of 0.18 × log 2 = 0.12, which alone is a margin of ±120
  points. So the log does not show levels falling after a break; it shows levels that come back changed, either way.
  This is section 3.3's strongest sign again.
- **The data's support, per subject.** Corals: it predicts 11 players of 15 better than one drift per subject, not
  beyond chance; it is as good as `dir` and behind `vol15`. Fish: no difference from any fixed drift.
- **It does not pass, so by the rule it stays out.** Serving a level that depends on time away would also change
  rule L1 as written (time between sessions never moves the ability): that is Pierre's to decide, with these figures.

### 5.3 Is the uncertainty honest?

Every 50 answers from the 100th, the filter is frozen and the number right among the next 50 answers is forecast
with its own 95% interval (each answer's own chance, mu(1 − mu), which already holds what the filter does not know
about that answer, plus, between two answers, what the filter does not know as it loads on both: `drift.py`
`count_var`). An honest filter has 95% of the counts inside and a mean squared z of 1; above 1, it is too sure. 108
coral forecasts of 12 players, 138 fish forecasts of 11. "Gap" is the calibration of the chances by tenths. [measured]

**Corrected after Codex on #1922.** The first run counted the filter's uncertainty twice on each answer's own term
(the diagonal), so every interval was a little too wide. Re-run on the same rows (the same extract counts, every arm's
losses, numbers and gate unchanged to the last digit), only the coverage and z² moved: z² rose by 0.01 to 0.03 for
every arm, and five arms lost one forecast inside of 108 or 138 (coral `vol`, `dir`, `vol15`, `stable`, `stable2`;
fish `stable2`). No reading below changes direction.

**A second correction (Codex on #1922).** Two answers of one forecast on the same unit also share the unit drift
added through the earlier one, which the covariance left out. `drift.py` `evaluate` now adds it (`q1` times the number
of answers on the unit through the earlier of the two). Only an arm whose fit has a unit drift above zero is touched.
`drift.py run --part q3` was run again on the same rows, 2 to 16,225, cut from the extract of rows 2 to 16,343 that
`tools/sheetdata/` made on 2026-12-11 (the same counts as above: 7,430 coral and 8,523 fish answers, 168 sea slug, 17
players). Every loss, number, gate, recommendation and count of forecasts inside is identical to the last digit; only
the squared z of three arms moved, each by less than 0.001 (coral `shared_re` 1.4782 to 1.4779; fish `subject` 0.89838
to 0.89825 and `shared_re` 0.81420 to 0.81416), so no figure in the table below changes at the precision it is printed with.

| Arm | Corals: inside, z², mean band, gap | Fish |
| --- | --- | --- |
| `none` | 87.0%, 1.77, ±74, 0.010 | **95.7%, 1.03**, ±72, 0.012 |
| `served` | 88.9%, 1.53, ±90, 0.007 | 97.8%, 0.70, ±129, 0.010 |
| `shared_re` | 88.0%, 1.48, ±99, 0.006 | 97.8%, 0.81, ±102, 0.009 |
| `stable` | 89.8%, 1.32, ±109, 0.006 | 97.8%, 0.78, ±95, 0.009 |
| `stable2` | 88.0%, 1.60, ±75, 0.008 | 95.7%, 0.87, ±74, 0.009 |
| `shared` | 91.7%, 1.29, ±122, 0.006 | 97.8%, 0.70, ±126, 0.010 |
| `dir` | 88.9%, 1.29, ±123, 0.010 | 97.8%, 0.70, ±127, 0.008 |
| `subject` | 90.7%, 1.14, ±144, 0.006 | 97.8%, 0.90, ±88, 0.010 |
| `vol15` | 91.7%, 1.23, ±147, 0.007 | 97.8%, 0.80, ±113, 0.008 |
| `vol` | 93.5%, 1.18, ±152, 0.010 | 97.8%, 0.74, ±135, 0.010 |

- **The fish's uncertainty is honest at every drift, none included.** With no drift at all the forecasts are
  covered 95.7% of the time with a squared z of 1.03; every drift above it is wider than it needs (0.70 to 0.90).
  Today's served band (±129 here) is about a fifth too wide [arithmetic: the root of 0.70].
- **The corals' is too sure under every arm**, the narrow ones most: 87% to 89% inside for the drifts under 0.0005.
  Sixteen times more drift (`subject`, ±144) brings 90.7%. With 108 forecasts, 88% is 3 standard errors under 95%
  and 91% is 2 [arithmetic; forecasts of one player are not independent]. The level's drift is not what is missing
  [inferred]: candidates are the photo's own difficulty (REE-437), the formats (C6) and the returns after a break
  (κ), none of them tested as a cure here.
- **Calibration of the chances** is within 0.006 to 0.012 for every arm: it does not separate them.
- **`stable` is narrower than `shared`** in both subjects (±109 against ±122, ±95 against ±126): for the fish at the
  same coverage (97.8%), for the corals at a little less (89.8% against 91.7%, z² 1.32 against 1.29; one forecast
  of 108 is 0.9 points).

### 5.4 A few misses, on long players

Added on Pierre's words of 14:22. The 12 histories of 500 answers or more (6 corals, 6 fish), past their 500th
answer, in points shown. "Shared, replay" is the replay's shared value (0.0001); "shared, filter" the filter's,
answers pooled (0.00045). [measured]

| Way | Corals: one miss; worst fall over 20 answers | Fish: one miss; worst fall over 20 answers |
| --- | --- | --- |
| Today's served drift | −4 to −5; −45 | **−13 to −29; −117** |
| One drift per subject, as fitted | −15 to −20; −167 | −4 to −10; −39 |
| #1911 as built | −17 to −24; −194 | −4 to −9; −36 |
| Shared, filter | −6 to −7; −63 | −7 to −15; −63 |
| **Shared, replay** | **−3 to −4; −26** | **−3 to −8; −31** |
| No drift | −1 to −2; −13 | −1 to −5; −17 |
| `vol15` | −5 to **−63**; **−382** | −7 to −23; −63 |
| `stable` | −4 to −18; −111 | −2 to −30; **−155** |
| `stable2` | −1 to −2; −14 | −1 to −5; −17 |

- **A miss weighs more the stronger the player.** Two fish histories are right 95% of the time past their 500th
  answer. Under today's drift a miss costs them 28 to 29 points and a right answer returns 1.6 to 1.8: 16 to 18
  right answers for one miss. That ratio is the model's (a miss at 95% is that much more surprising) and no drift
  changes it; the drift sets the size.
- **Pierre's own fish history, on its last day in the log** (38 answers, 3 misses; identified in private). From the
  level at the day's start to its lowest point, and to its end:

| Today's served | Per subject, as fitted | #1911 | Shared, filter | Shared, replay | No drift | `vol15` | `stable` | `stable2` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| −51, −17 | −18, −7 | −16, −7 | −28, −11 | **−14, −6** | −7, −3 | −39, −15 | **−146, −63** | −6, 0 |

- **Today's fish drift is what he felt**: three misses took the level 51 points down. The filter is the fit's, not
  the app's own state, so the app's figure may differ [inferred].
- **The learned ways do worse on this.** `vol15` raises the drift of the players it finds moving, and their level
  then swings by hundreds of points. `stable`, as the log fits it, widens the level after every break, so the first
  misses after a return hit hardest: 146 points for his 3 misses.
- **`stable2` moves least**: it has no drift, and it reads the misses after a break as the warm-up's. Its band is
  then as narrow as with no drift, and as overconfident on the corals (section 5.3).
- His words give 27% of misses on that session; the log held 38 of its answers when it was read, 3 of them missed.

### 5.5 Where the true level is known

A simulation of the filter on made-up players (rule L11: it decides what follows from each rule, nothing about real
players). 40 players of each kind, 800 answers, each way with the numbers the real log gave. How often the true
level on the unit asked is inside the 95% band; the band's half-width in points (it holds the unit part's
uncertainty, so it is wider than the level's own). [simulated]

| Way | A constant level | Units that rise with practice | A level that walks (0.001 per answer) |
| --- | --- | --- | --- |
| No drift | 95.8%, ±125 | 92.1%, ±124 | 84.5%, ±126 |
| Shared, replay (0.0001) | 96.4%, ±131 | 94.8%, ±130 | 88.2%, ±132 |
| Shared, filter (0.00047) | 97.0%, ±144 | 96.7%, ±143 | 92.8%, ±144 |
| Today's fish drift (0.00158) | 97.7%, ±163 | 97.9%, ±162 | 95.8%, ±163 |
| #1911's corals (0.00408) | 98.3%, ±186 | 98.3%, ±185 | 97.3%, ±186 |
| `vol15` | 96.9%, ±148 | 96.7%, ±147 | 93.6%, ±155 |
| `stable` | 95.0%, ±140 | 97.1%, ±139 | 90.4%, ±140 |

A small drift is honest for players whose level is constant or who learn unit by unit, and too sure for players
whose level really walks. Whether the corals' players are of the third kind is what sections 3 and 5.3 leave open.

### 5.6 The recall after a break the game already logs

The scoring record's recall (the comeback's forgetting curve, on a unit) is under 1 on 207 coral answers and 166
fish answers of the test players. Applied to the chances of `none`, it gains 0.9 nats in total for the corals (4
players better, 10 worse, p 0.41) and 2.7 for the fish (4 and 6, p 0.18). **The measure cannot tell**: too few
answers carry it. The filter itself does not read it; `stable`'s time away is at the level, not the unit.

### 5.7 Forgetting on two time scales, `stable2`

Added on Pierre's words of 14:47. `stable` without its fall and widening of the level, and with:

- **a warm-up decrement** (the retrieval side: Adams, J. A. 1961, The second facet of forgetting: a review of
  warm-up decrement, *Psychological Bulletin* 58, 257–273; Bjork, R. A. and Bjork, E. L. 1992, A new theory of disuse
  and an old theory of stimulus fluctuation, in *From learning processes to cognitive processes*, Erlbaum; cited
  from memory, not read again [guess on the page numbers]): after a break of half an hour or more the chance is lower
  by w times the log of 1 + the days away, halved every so many answers since the return. It is taken from the
  answer, not from the level, so the misses of a warm-up do not move the level;
- **a lasting loss on the units known least** (the storage side; Ebbinghaus's savings): a unit answered n times
  before is lower by l times the summed time away, times ρⁿ, ρ being the fading of the learned rise. Practice on the
  unit takes the loss away at the pace the unit is learned. Relearning faster than first learning is not modelled
  apart.

Six numbers, estimated on the other players of both subjects together. [measured]

| Its family (max-T) | Corals | Fish |
| --- | --- | --- |
| Over `served` | +0.0005 [−0.0016, +0.0025], 8 / 7, adjusted p 0.51 | −0.0001, 7 / 5, 0.58 |
| Over `subject` | −0.0002 [−0.0016, +0.0013], 8 / 7, 0.61 | −0.0003, 6 / 6, 0.63 |
| Over `vol` | +0.0013 [−0.0009, +0.0036], 9 / 6, 0.28 | +0.0009, 7 / 5, 0.45 |
| Beside: over `stable`; `shared`; `none`; `dir` | −0.0014, 6 / 9; +0.0001, 8 / 7; +0.0013, 7 / 8; −0.0014, 5 / 10 | 0.0000; 0.0000; −0.0001; −0.0002 |

- **The numbers found** (medians over the 15 sets, with their range): a rise of 0.87 logit (0.65 to 1.13), a spread
  between players of 0.75 (0.38 to 1.09), a half-life of 5 answers on the unit; **a decrement of 0.18 logit per log
  of 1 + the days away (0.11 to 0.22), halved every 100 answers, the search's upper bound** (75 to 100); **a lasting
  loss of 0 in 14 sets of 15**.
- **So the log fits one kind of forgetting, and not as Pierre describes it**: a dip after a break that is still half
  there 75 to 100 answers later, which is neither a warm-up of a few answers nor a loss on the weakest units. Three
  weeks away read 0.18 × log 22 = 0.55 logit [arithmetic]: for a player at 95% right, about 92%.
- **It does not pass**, in either subject, and on the corals it predicts worse than `stable` and `dir` (5 to 6
  players of 15 better).

**The first answers back, read on the log** [measured]. Right minus expected under the no-drift filter, in points,
each test player's own mean, then the mean over them (its standard error; the players):

| Break | Returns | Answers 1 to 5 back | 6 to 10 | 11 to 20 | 21 to 40 |
| --- | --- | --- | --- | --- | --- |
| Corals, half an hour to a day | 42 | +0.9 (3.3; 11) | −2.5 (3.7; 11) | −0.2 (2.7; 11) | 0.0 (2.3; 11) |
| Corals, a day to a week | 20 | −5.3 (7.9; 9) | +3.6 (6.3; 9) | +0.3 (3.8; 9) | +3.0 (3.6; 9) |
| Corals, a week or more | 7 | 0.0 (8.5; 5) | −2.4 (5.9; 5) | −11.2 (8.5; 5) | −3.9 (4.5; 5) |
| Fish, half an hour to a day | 27 | +1.3 (3.6; 8) | +0.1 (6.1; 8) | −0.6 (3.0; 7) | −0.7 (1.9; 7) |
| Fish, a day to a week | 10 | +3.9 (5.6; 4) | +4.7 (2.1; 4) | −3.1 (6.9; 4) | +0.4 (2.4; 4) |
| Fish, a week or more | 6 | +8.2 (6.7; 5) | −5.7 (6.8; 5) | −3.4 (8.1; 5) | +2.8 (4.2; 4) |

- **A short break costs nothing**: after half an hour to a day away the first answers are at the level, in both subjects.
  That part of Pierre's description holds.
- **After a week or more the log cannot tell**: 7 coral returns and 6 fish returns, 5 players each. The corals' units
  answered fewer than 10 times read −10.7, −12.4 and −18.2 points over the first 20 answers back, on 2 to 3 players
  (the better known units +18.7, −14.6 and +0.1, on 1 to 3): the direction of "what is known least is lost most",
  and nothing more.
- **The recall the game already logs** (section 5.6) is the unit's form of the same idea: a chance of recall under
  1 on a unit not answered for long, taken from the answer and not from the level, as the warm-up here. It rests on
  the days since the unit was last answered right, per unit, where `stable2` reads the days since the player last
  played, with one size for every unit. Neither can be told from nothing on this log; they were not judged together.

## 6. Question 4: the computed guess

`rewrite-pr7/replay.js`, the class-rate arm against the state, per player. Corals. [measured]

| | Today's served state | The refit's (#1911) |
| --- | --- | --- |
| Sheet rows 4268 to 11748, 9 players | **+0.0064 [+0.0024, +0.0104], 8 / 1, p 0.006: passes** | **+0.0060 [+0.0025, +0.0096], 8 / 1, p 0.004: passes** |
| Whole histories, 14 players | +0.0002 [−0.0131, +0.0135], 11 / 3, p 0.50 | +0.0008 [−0.0103, +0.0119], 11 / 3, p 0.49 |
| of which the 9 players of the window | +0.0063, 8 / 1, p 0.006 | +0.0059, 8 / 1, p 0.006 |
| the 5 players added | −0.0108, 3 / 2 | −0.0085, 3 / 2 |
| The 13 players with 100 judged answers or more (added) | **+0.0062, 11 / 2, p 0.002** | **+0.0057, 11 / 2, p 0.001** |
| Power to see #1851's gain (+0.0058): window; whole | 96%; **35%** | 99%; 35% |
| The gain seen 80% of the time: window; whole | +0.0045; +0.020 | +0.0040; +0.017 |

- **Not the engine's noise or memory**: the two columns agree line by line.
- **Not the older rows**: the nine players of #1851's rows gain the same on their whole histories.
- **The players added, and one of them.** The 14 players' gains under today's state are +0.0034, −0.0024, +0.0096,
  +0.0066, +0.0101, +0.0056, +0.0073, 0.0000, +0.0075, +0.0111, +0.0110, −0.0051, +0.0153 and **−0.0773**. The last
  is the 136-answer history, of which the judge reads 51 answers. A test player has 100 answers the fit reads; the
  judge may read fewer of them, and here one such player decides the mean.
- **The test's power.** With that player the players' gains have a spread of 0.023 and the test sees a true gain of
  #1851's size 35 times in 100; on the window's nine players the spread is 0.005 and it sees it 96 times in 100. By
  the players' count alone the guess is ahead 11 to 3 (a sign test would read p 0.029; not the declared test).
- **Why that player loses** was not read row by row. A beginner far under the mean (level −1.05) may not rule out
  the far genera that the class rates say everyone rules out [guess].
- **The fish**, reported: the window +0.0070, 8 / 1, p 0.045 (9 players); whole histories +0.0023 [−0.0023, +0.0069],
  7 / 5, p 0.15 (12 players); its power for +0.0058 is 82%. Nothing is switched on.

## 7. The recommendation, and what #1911 would serve

**By the rule fixed in section 1.6: `shared`, one fixed drift for every subject.** No learned arm passes against
`subject`, in either subject, and `shared` is not worse than `subject` in either. Its value is the random-effects
estimate on every player, which on these data is every answer weighing the same (section 3.1).

**One mechanism, for every subject**:

- **The drift**: one pair of numbers (the level's, the unit's), estimated on the players of every subject together,
  every answer weighing the same.
- **Its value**: about 0.0001 for the level in the state's own replay (a grid; its search gives the figure), and
  0.00045 in the filter that also reads the corals' first weeks. The replay's is the one the served state lives on.
- **The band's floor** for a long player [arithmetic, at the mean information per answer of the test players past
  their 500th answer, 0.092 for the corals and 0.103 for the fish]:

| | Corals | Fish |
| --- | --- | --- |
| Today | ±78 (#1911 read ±72 on its rows) | ±119 |
| #1911 as built | ±155 | ±66 |
| One shared drift of 0.0001 (the replay's) | **±62** | **±60** |
| One shared drift of 0.00045 (the filter's) | ±90 | ±88 |

**What #1911 would then serve** (the integrator's and Pierre's to decide; nothing is built here):

1. The noises estimated once for every subject, with `--weigh answers` on the players of the subjects together, in
   place of one search per subject with players equal. The sea slugs follow, as today.
2. The corals keep their photo memory. Its search weighs answers, or players of 10 returns or more; never every
   player with a return (section 4.3).
3. The computed guess: the declared test on whole histories does not pass, so by Pierre's «ok» of 2026-12-10 it
   stays off. Section 6 is the evidence that the test, not the guess, failed: whether the judge should count a test
   player by the answers it reads is a question for the integrator and Pierre.
4. The coral specimen is not touched by this study.

**What it costs, said plainly.** At 0.0001 the corals' band would be too sure: about 88 forecasts in 100 inside
where it says 95 (section 5.3), and a larger drift does not repair that. If the corals' players are among those
whose level really walks, the level will follow them more slowly (section 5.5).

**The candidates that lean and do not pass**, to judge again when more players have long histories, with this
note's tools: `stable` (Pierre's model: 11 coral players of 15; its time away as the log fits it works against his
own requirement on misses), `vol15` (11 of 15; large swings) and `dir` (9 of 15). All three lean for the corals
only. `stable2` (two kinds of forgetting) does not lean; it is the one that moves a settled level least, and the log
holds too few long breaks to fit it.

**Where the recommendation and Pierre's model meet.** A small fixed drift and `stable2` give a long player nearly
the same thing: a level that hardly moves on a few misses and a margin that narrows. The model adds a learning term
and a reading of breaks that this log supports weakly (the learning term, corals only) or cannot fit (the breaks).
Nothing here argues against building his model in the state, switched off, and judging it at each refit.

## 8. Limits, and what was not verified

- **Two instruments, two sets of rows.** The filter reads every answer and has no photo memory, no recall, no
  uncertainty of the pooled side. The replay has them and reads 73% of the corals' answers. Where they differ
  (section 3.1) the difference is traced to the rows, not proven to be only that.
- **Few players.** 15 and 12 test players: the exact test's smallest p is 0.00003 and 0.0002, but gains of 0.001 to
  0.002 nats are within the players' spread. The learned arms that lean could be real and fail this gate.
- **Departures.** Section 2.2 lists what was added after the rows were read; `vol15`, `shared_re`, `stable`,
  `stable2`, C5 to C8, the full-window M2, the breaks, the misses, the honesty readings and the guess's 100-answer
  reading are of that kind.
- **The numbers of each arm are estimated with the pooled side held**, on players whose answers are already in it,
  with players equal among histories of 100 answers or more; `shared_re` alone uses the random-effects weights.
- **The honesty reading** forecasts 50 answers with a linear approximation of the count's variance, and treats a
  player's forecasts as independent. Its variance formula is checked against an exact enumeration on a made-up case
  (`test_check.py`); the reading itself was not checked on simulated players.
- **The simulation** is our own made-up players: three kinds, no breaks (so `stable`'s time away is idle there), a
  pooled side known exactly. Not the rated world.
- **The misses** are read in the fit's filter, not in the app's state; the level shown by the app also carries the
  first-launch prior and, for the corals, the memory's scale.
- **The 578-answer history's last answers** (the Duel tab, after the break) were not checked row by row.
- **Why one beginner loses under the class-rate guess** was not checked.
- **The random-effects weights** treat a player's answers as independent; the contrast's 0.001 is a convention.
- **`stable2`'s forms are this note's**: the log of 1 + the days for both kinds, one size for every unit, the loss
  fading at the learning's pace. Its warm-up's half-life ends at the search's bound of 100 answers. Its citations
  are from memory.
- **Not run**: the guess's judge with a judged-answers rule, a rating period other than 1 and 15 answers, the game's
  logged recall inside the filter, sea slugs (one test player).

Reproduce: [tools/studies/ree485/README.md](../../tools/studies/ree485/README.md). The record:
`tools/studies/ree485/results.json`; `python3 tools/studies/ree485/drift.py --check` applies the gate again to it.
