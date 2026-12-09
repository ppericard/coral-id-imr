# Response time, and enlarging a photo, as a dimension of the engine's model (2026-12-08)

**Status: a study, with an offline tool (REE-406, part of REE-395). Nothing is served and nothing in the app, the
core or the sheet changed.** It answers Pierre's request of 2026-12-08 05:33 Manila and the finding of 05:28 on
REE-395: the meta-study's synthesis and PR 6's state had no place for the seconds of an answer. Written against
`origin/main` at `6dfbc275`. Scripts and their aggregates:
[tools/studies/ree395/rt-dimension/](../../tools/studies/ree395/rt-dimension/README.md). No player is named (rule D2).

**Labels (rule W11).** [measured]: computed for this note on the Answers tab (sheet rows 4268 to 11748, the last one
of 2026-12-06 18:45; the tab had no later row), read at about 05:40 Manila on 2026-12-08: the extract of PRs 5 and 6.
[Analyses]: read in the admin's stored report, which has its own models. [inferred]: this note's reading. The marks
of section 1 say how far each source was read. Players are the unit (rules L11, L12); the device is their stand-in.

**Pierre's words, with their scope.** 2026-12-08 05:33: «je suis convaincu, absolument convaincu, que le temps de
réponse est un signal important sur la capacité d'un joueur à reconnaître, à avoir une bonne réponse ou pas … on a
même l'information dans les analyses … une réponse où les gens ont mis longtemps ou ont même ouvert la photo par
exemple a plus de risques d'être erronée … même pour un joueur qui ne fait jamais d'erreur, ce temps de réponse pour
moi il est indicatif de son niveau de connaissance … une vraie dimension dans le modèle mathématique qui conçoit le
moteur … même si par défaut on ne l'active pas forcément pour tout le monde … seulement si on a suffisamment
d'informations et si ça apporte une meilleure précision». His standing fact of 2026-11-20 (docs/LEARNING.md
"Response time, re-measured over every subject"): response time carries difficulty, experts included, a fact to
integrate, not a hypothesis. Rule L1: the seconds are evidence about that answer, never a decay, never a penalty for
being slow on its own.

## Summary (two minutes)

1. **What Pierre sees is real, for every player** [measured]. An answer slower than the player's own pace is more
   often wrong than the full prediction says: about 8 points of right answers for an answer twice as slow, in every
   one of the 10 coral test players and the 9 fish test players (corals −0.109 per log unit [−0.151, −0.068],
   p = 0.002; fish −0.117 [−0.156, −0.078], p = 0.004). The fastest third of answers is right 8 points more than
   predicted, the slowest third 6 points less, in both subjects. Taking off the unit's own slowness changes nothing.
2. **It is information about that answer, and the answer already says it** [measured]. Once the state knows whether
   the answer was right, its seconds do not predict the player's next answers better. Each way of letting the seconds
   move the ability fails the acceptance test in both subjects: a right answer's seconds (corals −0.0003 nats per
   answer [−0.0017, +0.0012], better for 5 of 10 players; fish −0.0011 [−0.0059, +0.0036], 6 of 9), and a wrong
   answer's (3 of 10; 1 of 9). The intervals rule out a gain above 0.0012 (corals) and 0.0036 (fish); the species
   level PR 5 switched on gained about 0.005.
3. **Players who never miss** [measured]. On a unit a player has never missed, their time is a stable trait: slower
   than their pace before, slower again next time (8 of 9 coral players, p = 0.012; 9 of 9 fish players, p = 0.004).
   Whether that time says how well they know the unit cannot be shown yet: it predicts their later misses in the
   expected direction on the corals without being clear (−8 points per log unit [−17.8, +1.3], 7 of 10 players,
   p = 0.078) and not on the fish. No coral player is right nine times in ten, and three fish players are: the
   measure cannot tell at the level of players. The answer needs a test a perfect player can fail (section 2.5).
4. **The time's side of the model is real and switches on** [measured]: the player's own pace, and a time intensity
   per unit, which predicts the held-out players' seconds for 10 of 10 and 9 of 9. A photo's own intensity adds
   nothing clear beyond its unit's.
5. **A slow unit counts as a harder one: the closest to switching on, not there** [measured]. Gain +0.0009 on the
   corals (6 of 10, p = 0.045 before correction, 0.13 after) and +0.0013 on the fish (6 of 9; 0.068, 0.13). This is
   Pierre's fact of 2026-11-20 on the pooled side. The same for a photo enlarged more than usual (corals +0.0013, 7
   of 10; 0.064, 0.12).
6. **Enlarging** [measured]: on the corals an answer on an enlarged photo is 9 points less often right than
   predicted, not clear at 5% (6 of 8 players, p = 0.055); letting it move the ability gains nothing (5 of 10). Fish:
   29 enlarged answers, one player with 10: the measure cannot tell.
7. **Formats** [measured, exploratory]: the signal is in the questions with four plausible names (−16 to −17 points
   per log unit, every player, both subjects). With two plausible names it is absent on the corals. Typed answers
   are too few to read (33 and 95).
8. **Recommendation** [inferred]. Response time becomes a dimension of the state as a second observed variable of
   the same answer, with its own likelihood and the same shared surprise (section 3). Its time side is on now. Its
   links to the ability and to the difficulty are parts of the model whose size is estimated and which stay at 0
   until the fit's acceptance test passes, subject by subject, at each refit: this note's reading of Pierre's
   condition («seulement si … ça apporte une meilleure précision»). Today's `rtWeight` is neither supported nor contradicted by the log
   (+0.0004, 5 of 10; +0.0012, 7 of 9): it stays in today's scorer until the switch and is not carried into the
   state. Section 6 puts the choice to Pierre.

## 1. The literature: joint models of accuracy and time

How far each source was read is said beside it: [text] the full text or the sections named; [abstract] the abstract
or the publisher's page only; [search] a search result's summary; [via C] the meta-study's survey C, which read it.
The searches used public terms only (authors, titles, model names; rules C2, C7). The item side (a photo's time as
evidence of its difficulty) was reviewed on 2026-11-09 for Q315: [lit-response-time.md](../reference/lit-response-time.md).
This section is about the player's side and the joint model.

**1.1 The hierarchical framework** (van der Linden 2007 [text: the 2005 research-report version, model sections]).
Two models side by side for one answer, and two levels above them.

    answer    P(right) = c_i + (1 − c_i) Φ(a_i (θ_j − b_i))            θ_j the person's ability
    seconds   ln T_ij ~ Normal(β_i − τ_j, 1 / α_i²)                    τ_j the person's speed, β_i the item's time intensity
    persons   (θ_j, τ_j) ~ Normal(μ_P, Σ_P)          items   (a_i, b_i, α_i, β_i) ~ Normal(μ_I, Σ_I)

- Given a person's ability and speed, the answer and its seconds are independent. Time tells about ability only
  through the two covariances: fast persons are abler or not (Σ_P), slow items are harder or not (Σ_I).
- The paper warns that the raw correlation between scores and times can take any sign, and gives the adaptive case:
  with no correlation between ability and speed, abler test takers still spent longer, because an adaptive test
  gives them harder items and hard items take longer. Our game is adaptive, so a raw "slow answers are wrong" count
  proves nothing by itself: the time must be read against the player's own pace and the question's own intensity,
  and judged beyond the prediction.
- What it gives us: the time side's three parts (the player's pace, the item's intensity, a residual spread), the
  lognormal form, and the item-level link that today's photo time term already is (`PTIME.C`).

**1.2 Its descendants: the answer's own seconds carry more.** The framework's independence fails in practice, and the
later models put the residual time into the answer's model.

- Bolsinova, De Boeck & Tijmstra 2017 [abstract]: the residual time enters the intercept and the slope of the
  answer's curve. On a low-stakes test, a slower answer than expected went with a higher chance of a right answer on
  hard items and a lower one on easy items, and slower answers were less informative about ability on many items.
- Bolsinova & Tijmstra 2018 [abstract]: the residual times hold "collateral information" about ability that the
  hierarchical model ignores; using it can improve the precision of the ability estimate.
- Molenaar, Tuerlinckx & van der Maas 2015 [abstract]: one framework (B-GLIRT) with a cross-relation between the
  answer's and the time's models; the hierarchical model and others are special cases of it.
- What they give us: the link of section 3 (the seconds load on the ability with a size L) is that cross-relation,
  and its sign may depend on the answer and on the difficulty. Our questions are aimed easy (75 to 85% right), the
  side where slower went with wrong.

**1.3 Evidence accumulation.** In the diffusion model (Ratcliff & McKoon 2008 [search]) evidence drifts toward one of
two bounds; the drift rate is the quality of the information, and a higher drift gives both more right answers and
shorter times. Read as a measurement model, the drift is ability over difficulty (van der Maas et al. 2011, the
Q-diffusion model [search: named in a later paper, not read]).

- Kiani, Corthell & Shadlen 2014 [text: the PMC manuscript, summary and results]: six people judged noisy motion and
  reported their confidence with the choice. Confidence fell with decision time and rose with the strength of the
  evidence, for right answers and for errors alike: fast errors were the confident ones. A manipulation that
  lengthened decisions by about 0.2 s without changing accuracy still lowered confidence: "elapsed decision time
  informs certainty because it serves as a proxy for task difficulty".
- What it gives us: one reading for both outcomes. The seconds say how far the player was from indifference, the
  answer says on which side. A slow right answer was close to the line; a slow wrong answer was close to it too, so
  it is less bad than a fast wrong one. The link then has one sign for right answers and the opposite one for wrong
  answers, which the meta-study's S4 had as a hypothesis ("a fast wrong answer is a confident one").

**1.4 Response time in Elo and adaptive practice.**

- Math Garden (Klinkenberg, Straatemeier & van der Maas 2011 [abstract; the rule via C]): the Elo's score is the
  share of the time left, with the answer's sign (right and fast +1, right at the limit 0, wrong and fast −1). Maris
  & van der Maas 2012 [abstract] derive the model this rule is the sufficient statistic of. It needs a visible
  deadline, which the photo quiz does not have (rule L8 keeps speed formats apart).
- Papoušek, Pelánek, Řihák & Stanislav 2015 [text: the two-page paper], geography facts, 8 million answers, a 75%
  target like ours. Against the current answer the time is not monotonic (very fast answers mix solid knowledge and
  pure guessing). Against the next answer on the same item: after a right answer the chance of the next one falls
  linearly with the time, from 95% for very fast to nearly 80% for slow; after a wrong answer the trend is weaker and
  reversed, "longer response time actually means higher chance that the next answer will be correct". These are raw
  rates, not what a model adds to its own prediction.
- Pelánek 2018 [text]: over several exercise types, wrong answers say more than times; for right answers the relation
  of time to later performance is linear and "quite limited"; for wrong answers the useful split is very fast against
  the rest. Pelánek's 2023 survey of response times in learning systems was found and could not be opened.
- What they give us: the same two signs as 1.3, measured in practice systems of our kind, and a warning on size: the
  seconds are a second-order signal beside right or wrong.

**1.5 Perceptual category learning.** ARTS (Mettler & Kellman 2014 [via C: sections 1 to 3]) uses no latent model: a
category's priority for coming back grows with the log of its last response time when the answer was right, and by a
large constant when it was wrong; a category retires after 5 of its last 6 answers right, each under 3 s. The
dermatology modules (Rimoin et al. 2015 [via C]) retire a category at 3 right in a row within 6 s and call a slow
right answer not yet recognition. Both are Pierre's claim in practice: among right answers, the time is the measure of
how far the learning has gone. Both set their thresholds by hand; neither estimates what a second is worth, and
neither was tested against the same sequencing without the time.

**1.6 What fits a tree of any depth.** Each model above is flat: one ability, one item. None needs the flatness. The
state's sum η runs over the lineage, and a time model that reads η (the cross-relation of 1.2, the drift of 1.3)
reads the tree through it. The time side's own parts (a pace per player, an intensity per node) are deviations around
a parent like any other part, so a level with no data is 0 with its spread (Pierre's question 3). No formula reads a
depth.

## 2. What the real log shows

### 2.1 The data and the method, declared before the run

- **The extract** is PR 6's: 7,472 answers with a device, 17 devices. Corals 4,660 answers, 16 devices, 10 test
  players (100 answers or more); fish 2,644, 12 devices, 9 test players; sea slugs 168 answers, 2 devices, no test
  player: nothing can be told for them. Seconds are on 4,657 coral rows and 2,634 fish rows. Never read: the Name
  column.
- **The full prediction** of an answer is the state's chance before it, as PR 6 judged it: for each test player the
  pooled side is fitted on the other players and the process noises estimated on them. `prep.js` runs PR 6's own
  functions and reproduces its figures (log-loss 0.4833 corals, 0.3787 fish). The logged Expected (the app as it
  was) is the second reference.
- **The seconds are read against** the mean of their format cell (the game, the format, the number of photos, the
  rank asked), then the player's own pace before the answer (a part with its uncertainty, section 3), then the
  unit's and the photos' own time intensity, fitted on the other players. The time channel reads an answer with
  seconds, a name chosen and no photo enlarged: 4,231 coral answers and 2,511 fish answers. An enlarged answer's
  seconds hold the time spent enlarged, and a typed answer's the typing: both are counted apart.
- **The acceptance test is the fit's** (PR 5's rule with the correction of #1832, whose `maxt` the tool calls): a part is on when the
  held-out players are predicted better with it, the mean gain positive and the one-sided exact sign-flip test over
  the players at 5%, corrected within its family by step-down max-T, forward selection within a family. A link is
  judged on the next-answer log-loss; a part of the time side that predicts no answer is judged on the seconds.
  Every estimated number of a test player's model comes from the other players, each link's size included (the
  value that predicts the others' next answers best, 0 tried too).
- **The descriptive readings** are slopes per player (right minus expected on the time in log units, clipped at ±2),
  then the mean over the players, a 95% t interval and the two-sided exact sign-flip test. They are not corrected for
  their number, except where a family is named.
- The rules are in `rtfit.py`'s header, written before the real run. The tool checks at each run that its own state,
  with the answer alone, gives PR 6's chances: the largest difference was 0.00000 in both subjects.

### 2.2 What the Analyses show (the admin's stored report)

Pierre's «on a même l'information dans les analyses» [Analyses: corals at 7,000 answers, 16 players; fish at 4,000,
12 players; mixed models over every answer, not held-out players]:

| View | Corals | Fish |
| --- | --- | --- |
| Answer time: a right answer against a wrong one | 19% shorter (−0.21 log [−0.26, −0.15]) | 31% shorter (−0.37 [−0.45, −0.22]) |
| Answer time: per logit of expected difficulty | 11% longer (+0.107 [+0.072, +0.133]) | 11% longer (+0.104 [+0.049, +0.142]) |
| Answer time: an enlarged photo | 2.8 times longer | 2.9 times longer (50 answers) |
| Answer time: who carries the variance (player, unit, photo, the rest) | 24%, 2%, 4%, 70% | 15%, 4%, 5%, 76% |
| Enlarging: enlarged, against the player's habit, on right or wrong | −0.56 logit [−0.87, −0.26] (629 enlarged) | −0.79 [−1.73, +0.42]: thin |
| Time and difficulty: a photo the others answered right slowly | −1.35 logit per log unit [−2.31, −0.74] | −1.52 [−4.40, +0.35]: thin |
| Time and difficulty: a photo the others enlarged more | −1.80 logit [−2.95, −0.66] | thin |

These are associations with the same answer. They do not say what the seconds add to what the engine will predict
next, which is what a dimension of the state is for.

### 2.3 The answer's own seconds and its own outcome, beyond the full prediction

All [measured]. A slope is in right answers per log unit of time; twice as slow is 0.69 of a log unit.

| Reading | Corals (10 test players) | Fish (9) |
| --- | --- | --- |
| Against the player's own pace, beyond the state | −0.109 [−0.151, −0.068], 10 of 10 lower, p = 0.002 | −0.117 [−0.156, −0.078], 9 of 9, p = 0.004 |
| The same, beyond the logged Expected | −0.099 [−0.138, −0.060], 10 of 10 | −0.102 [−0.141, −0.063], 9 of 9 |
| Net of the unit's and the photos' intensity too, beyond the state | −0.108 [−0.155, −0.061], 9 of 10, p = 0.004 | −0.117 [−0.160, −0.074], 9 of 9 |
| Fastest third: right, expected; right minus expected (players lower) | 85.5%, 77.6%; +8.4 (0) | 92.9%, 84.2%; +8.3 (0) |
| Middle third | 80.5%, 76.6%; +4.4 (0) | 90.6%, 85.2%; +6.2 (0) |
| Slowest third | 69.7%, 75.4%; −6.6 (10 of 10) | 77.2%, 83.2%; −6.0 (9 of 9) |
| Seconds of a right answer, per logit of the state's ability on the question | −0.131 log [−0.185, −0.077], 10 of 10 | −0.063 [−0.144, +0.018], 7 of 9, p = 0.13 |
| Seconds of a wrong answer, the same | +0.066 [−0.038, +0.171], 8 of 9 higher, p = 0.18 | +0.144 [+0.010, +0.277], 6 of 7, p = 0.047 |
| A fast player is a stronger one (rank correlation, pace and level) | −0.03 | −0.25 |

- The thirds are cut on the time net of the intensities (corals at 0.77 and 1.24 times the expected time). The state
  expects a little too little overall (corals 76.6% for 77.9%, fish 84.3% for 86.8%), which is in each third.
- **The two signs of section 1.3 are there** [inferred]: where the state gives the player a higher ability on the
  question, a right answer comes faster and a wrong answer comes slower (clear in the corals for right answers, in
  the fish for wrong ones).
- **A player's pace says nothing of their level** on 10 and 9 players: the person-level link of the hierarchical
  model has nothing to rest on. This is rule L1's "never a penalty for being slow on its own", measured.

### 2.4 The next answers: what the seconds add once the answer is known

All [measured]. The slope is right minus expected of the player's next answer on the same unit, on the time of the
answer before it.

| Reading | Corals | Fish |
| --- | --- | --- |
| After a right answer | −0.019 [−0.049, +0.011], 6 of 10 lower, p = 0.20 | −0.007 [−0.030, +0.015], 7 of 9, p = 0.48 |
| After a wrong answer | −0.015 [−0.088, +0.059], 8 players, p = 0.64 | +0.033 [−0.022, +0.089], 6 of 7 higher, p = 0.14 |

The directions are those of Papoušek et al. (slower right, worse next; slower wrong, better next on the fish); none
is clear. For the corals the interval rules out more than about 3.4 points on the next answer for a right answer
twice as slow. The re-measure of 2026-11-20 read the same thing against the app's own Expected and found the same.

**The acceptance test** (the links of the time family; a gain is in nats per answer, the state without the link minus
with it; "size" is the median of the sizes found on the other players, with its range over the folds):

| Part | Corals: gain [95%], better / worse, p before and after correction | Fish | Verdict |
| --- | --- | --- | --- |
| Time side: the unit's time intensity (judged on the seconds) | +0.0264 [+0.0145, +0.0383], 10 / 0, 0.001, 0.001 | +0.0383 [+0.0185, +0.0581], 9 / 0, 0.002, 0.004 | **on**, both |
| Time side: each photo's intensity, on top of the unit's | +0.0049 [−0.0023, +0.0122], 7 / 3, 0.067 | −0.0004 [−0.0017, +0.0009], 5 / 4, 0.74 | off |
| R: a right answer's seconds move the ability | −0.0003 [−0.0017, +0.0012], 5 / 5, 0.65, 0.85; size 0.108 [0.091, 0.153] | −0.0011 [−0.0059, +0.0036], 6 / 3, 0.71, 0.89; size 0.123 [0.023, 0.272] | off |
| W: a wrong answer's seconds move it | −0.0003 [−0.0013, +0.0008], 3 / 7, 0.73, 0.85; size +0.125 | −0.0031 [−0.0082, +0.0019], 1 / 6, 0.97; size −0.006 [−0.285, +0.077] | off |
| X: a unit's time intensity counts as difficulty | +0.0009 [−0.0002, +0.0021], 6 / 4, 0.045, 0.129; size 0.97 | +0.0013 [−0.0004, +0.0030], 6 / 3, 0.068, 0.133; size 0.98 | off, the closest |
| Today's `rtWeight`, in today's scorer (not a part of the state) | +0.0004 [−0.0017, +0.0025], 5 / 5, two-sided 0.67 | +0.0012 [−0.0004, +0.0028], 7 / 2, 0.11 | unclear |

- The seconds' own spread: 0.69 log units against the format cell, 0.64 against the player's pace, 0.62 net of the
  unit (fish 0.71, 0.66, 0.64). Most of an answer's time stays unexplained, as the Analyses' 70% and 76% say.
- **R's size is not small where it was chosen** [inferred]: at 0.108 and 0.123 a timed answer's seconds would carry
  about as much information on the ability as the median answer itself (0.051 against 0.087 on the corals, 0.072
  against 0.073 on the fish), and more on the questions a player almost surely gets. Yet on the others' own answers,
  where each size was chosen, it gains 0.0004 and 0.0003, and on the held-out players nothing. The link is not
  refused for being too small to matter: with the answer known, it does not predict.
- **X's size sat at the search's upper bound** (1) in every fold. An exploratory rerun with the bound at 10 gives
  1.02 on the corals and 1.40 on the fish, gains +0.0010 and +0.0016, corrected p 0.14 and 0.18: the verdict is the
  same. A size near 1 would mean that a unit slower by one log unit is harder by one logit.

### 2.5 A player who never misses

Pierre: «même pour un joueur qui ne fait jamais d'erreur, ce temps de réponse … est indicatif de son niveau de
connaissance». Two readings, both [measured].

**By players.** No coral test player is right nine times in ten (the highest 88%). Three fish test players are (94 to
96%, 888 answers): fewer than five, the measure cannot tell.

**By units a player has never missed so far** (two timed right answers or more on the unit and no miss: 746 coral
answers with 119 misses after, 907 fish answers with 68).

| Reading | Corals | Fish |
| --- | --- | --- |
| The mean time of those right answers, on the time of the next right answer on the unit | +0.32 [+0.11, +0.52], 8 of 9, p = 0.012 | +0.26 [+0.16, +0.36], 9 of 9, p = 0.004 |
| The same, on right minus expected of the next answer on the unit | −0.083 [−0.178, +0.013], 7 of 10 lower, p = 0.078 | +0.025 [−0.085, +0.135], 4 of 9, p = 0.79 |

- **A player's time on a unit they never miss is a stable trait of that player and that unit** [inferred]: the
  seconds measure something that lasts, where right or wrong has nothing left to say.
- **Whether it is knowledge is not shown.** The only judge the log has is a later miss, and a player who never
  misses gives few. For the corals the direction is Pierre's and the size would matter (8 points per log unit); it is
  not clear, and the fish show nothing.
- **What would settle it** [inferred]: a question such a player can fail. The log has three candidates, each too
  thin today: typed answers (33 and 95), the mastery exam (3 and 20 answers), and the first answers on a harder
  photo of the unit. Section 4 proposes the Data issue and its gate.

### 2.6 Enlarging a photo

[measured] The mark is logged on every row of the extract. Corals: 399 enlarged answers, 8 test players with 10 or
more. Fish: 29, one player with 10: the measure cannot tell for the fish, in every row below.

| Reading (corals) | Result |
| --- | --- |
| Enlarged, against the player's own rate so far: right minus expected, beyond the state | −0.093 [−0.189, +0.003], 6 of 8 lower, p = 0.055 |
| The same, beyond the logged Expected | −0.071 [−0.154, +0.012], 5 of 8, p = 0.094 |
| The next answer on the unit after it | +0.023 [−0.040, +0.087], p = 0.48 |
| The photos' own propensity to be enlarged predicts the held-out players' marks | +0.0035 nats per mark [+0.0007, +0.0062], 7 of 10, p = 0.008: **on** |
| E: enlarging moves the ability | −0.0004 [−0.0010, +0.0002], 5 / 4, corrected 0.90: off |
| EX: a photo enlarged more than usual counts as harder | +0.0013 [−0.0004, +0.0030], 7 / 3, 0.064, corrected 0.124: off, close |

The same picture as the seconds, on a tenth of the data: an enlarged photo goes with a miss on that answer (the
Analyses' −0.56 logit; here 9 points, not clear at 5% over 8 players), says nothing of the next answer, and is closer
to a property of the photo than of the player. Pierre said so on 2026-11-21 (Q451): «plus indicatif de la difficulté
d'une photo que de la difficulté du taxon pour le joueur».

### 2.7 Formats, and typed answers apart

[measured, exploratory: a row per format, not corrected] The slope of section 2.3 (net time, beyond the state), by
format; a player informs a row from 20 timed answers in it.

| Format | Corals | Fish |
| --- | --- | --- |
| 4 plausible names | −0.163 [−0.225, −0.101], 10 of 10, p = 0.002 (1,465 answers) | −0.169 [−0.252, −0.086], 9 of 9, p = 0.004 (1,595) |
| 2 plausible of 4 | −0.017 [−0.091, +0.058], 5 of 7, p = 0.59 (1,029) | −0.084 [−0.155, −0.012], 5 of 5, p = 0.06 (366) |
| Again | −0.035 [−0.137, +0.067], 6 of 9, p = 0.45 (708) | −0.095 [−0.231, +0.040], 6 of 7, p = 0.047 (293) |
| Duel tab, duel in the quiz, 3 plausible, exam | fewer than 5 players with 20: cannot tell | the same |
| Typed | 33 answers, no player with 20, median 7.5 s: cannot tell | 95 answers, 2 players with 20, median 5.9 s: cannot tell |

[inferred] With two plausible names a beginner's question is mostly a guess between two, and its time says little;
the time speaks where there is something to hesitate between. A time model per format cell is therefore needed (the
cell's mean is in section 3), and a link's size may have to differ by format once a link passes.

### 2.8 What these results can and cannot conclude

- **They can**: the seconds and the enlarging mark are tied to the same answer's outcome for every player; the time
  side (pace, unit intensity) is real; with the answer known, neither improves the prediction of a player's next
  answers by more than the intervals above; a player's time on a never-missed unit is stable.
- **They cannot**: say that time carries no knowledge (a gain under 0.001 to 0.004 nats per answer is not ruled
  out, and the never-missed reading has no judge yet); say anything for the sea slugs, for typed answers, for the
  fish's enlarging, or for players right nine times in ten; say what the photo's own time adds once the state has a
  photo part (PR 6's state has none; the photo-memory part is being built).
- **Against Pierre's standing fact?** No [inferred]. His fact of 2026-11-20 is on the pooled side (the time carries
  difficulty), and that is the part closest to switching on here (X, EX), as it was on the corals' photos on
  2026-11-21 (12 of 12 players). What the log does not support today is the player-side step: moving a player's
  ability by their seconds, which is what `rtWeight` does.

## 3. The parameterisation in the state

**The principle.** An answer is no longer one observation (right or wrong) but two: the answer and its seconds (or its
enlarging mark). Each has its own likelihood. Both read the same η, the sum of the question's parts. One joint update
moves every part by its variance, as today: the more uncertain part takes more of the surprise, with no step size.

    answer     P(right) = g + (1 − g) · R · σ(η)                                             PR 6, unchanged
    seconds    ln t = μ(cell, outcome) + π_p + ι_unit + ι_photo − L_outcome · η + ε          ε: Huber's density, scale σ_t
    enlarged   logit P(enlarged) = a + h_p + ε_photo − γ · (η − η̄)

    update     Δ = D A (I − M B) g,    variances lose diag(D A M Aᵀ D),    B = Aᵀ D A,    M = W^½ (I + W^½ B W^½)⁻¹ W^½

D holds the parts' variances, A their loadings on the observations, W the observations' informations, g their
surprises. With the answer alone this is `stateStep` to the last digit (checked on the real extract). The time's
information is constant (1 / σ_t²), where the answer's falls to nothing as the chance nears 1: this is where the
model holds Pierre's point about the player who never misses. A link L of 0 leaves the ability untouched by the
seconds.

**The parts, their owner and their fallback.**

| Part | Per | Where it lives | Prior, the coarser fallback | Today [measured] |
| --- | --- | --- | --- | --- |
| The pace π_p, in log seconds | Player and subject | The level's record, beside its `st`: two numbers, in place of `rt`'s count per tenth of a second | 0 (the cell's mean) with the players' spread; a process noise on the answer clock (players speed up) | On. Spread 0.45 corals, 0.30 fish; noise 0.0006, 0.0005 |
| The cell's mean μ, by outcome | Format cell (game, format, photos, rank) | The model | The subject's mean for that outcome under 20 answers | Estimated |
| The time intensity ι of a unit | Pooled node, one level of the tree | The model's levels, like a difficulty | 0 around its parent with the level's spread | On. Spread 0.135, 0.183 |
| The time intensity of a species or a photo | Pooled node below | The same | Its unit's | Off: nothing clear beyond the unit |
| σ_t, the spread of an answer's time | Subject | The model | None needed | 0.48, 0.46 (σ_t² 0.229, 0.210) |
| L_right, L_wrong: the seconds move the ability | Subject (by format once on) | The model | 0: structural | Off, both subjects |
| κ: a node's time intensity counts as difficulty | Subject | The model | 0: structural | Off, the closest |
| The enlarging habit h_p | Player and subject | The level's record | 0 (the base rate) with the players' spread | Corals: spread 1.25 logit. Fish: cannot tell |
| A photo's propensity ε to be enlarged | Pooled node | The model | 0 around its unit | Corals: on, spread 0.53 |
| γ: enlarging moves the ability; κ_e: a photo's propensity counts as difficulty | Subject | The model | 0: structural | Corals: off (κ_e close). Fish: cannot tell |

- **Nothing per player and per unit is added.** A player's fluency on a unit is the unit's own part δ_p(u), read by
  the seconds through L: the simplest form (rule L11). Section 2.5's stable trait says a part of its own may be
  needed; it would be tested like any level.
- **"Not for everyone" needs no threshold** [inferred]. Pierre: «on ne l'active pas forcément pour tout le monde …
  seulement si on a suffisamment d'informations». A new player's pace is uncertain, so their first seconds go to
  the pace and not to the ability; the share that reaches the ability grows as the pace settles. `RTIME.MIN` (10
  answers) is replaced by the variance.
- **Rule L1 holds by construction**: the calendar is in no formula; a slow player has a slow pace and loses nothing;
  the pace's noise runs on the answer clock.

**The acceptance test that switches each part on** is the fit's, as section 2.1 states it, run at each refit (every
1,000 answers, REE-193) on the players then in the log:

- a part of the time side (an intensity level, a photo's propensity) is on when it predicts the held-out players'
  seconds or marks better, beyond chance;
- a link is on when it predicts their next answers better, beyond chance, max-T within its family (the time links;
  the enlarging links), forward selection;
- under 5 test players, or 5 with 10 enlarged answers, the verdict is "the measure cannot tell" and the part is off;
- a part that is off is not forgotten: its size is estimated at each refit and kept with its figures.

**What replaces `rtWeight`.** Under the state, the time channel does, with L_right at the value the fit accepts: 0
today. `RTIME`'s four numbers, `rtMedian`, the `rt` record and the netting by the photo's term (`ti`) are not read.
`PTIME`'s enlarging habit (`E0`, `EM`, `NE`) becomes the habit part.

**Should today's rule be kept meanwhile?** In today's scorer, yes: with it today's replay is better by 0.0004 on the
corals (5 of 10 players) and 0.0012 on the fish (7 of 9, p = 0.11). It does no measurable harm and no measurable
good, and removing it would take a rules version for nothing. In the state, no: its four numbers are set by hand
(the meta-study's legacy class), and R, its estimated form, does not pass.

## 4. The build

One PR per lane (rule W27), each ready with `@codex review`. None is built here.

| # | PR | Lane | Needs | How it is judged |
| --- | --- | --- | --- | --- |
| T1 | **The time side in the offline fit**: a `time` block per subject beside the levels (cell means, σ_t, the pace's spread and noise, the unit intensities with their nodes, the photos' enlarging propensity, each link's size with on or off and its figures) | `tools/studies/ree395/` (the fit's tools) | Nothing | This note's tests, run by the fit itself; `--check` applies the rule again to the recorded gains |
| T2 | **The joint update in the core**: `stateStep` takes an optional second observation; `stateParts` adds the pace, the habit and the time nodes when the model has a `time` block; the level's record keeps the pace. Switched off like the state: without the block, byte-identical | `core/ability.js` (after the photo-memory part, which is on the same lane) | T1 | `tests/state.test.js`: the answer alone unchanged; the core's step against `rtfit.py`'s on made-up answers; a planted link recovered |
| T3 | **The replay judges it**: PR 6's replay with the `time` block, the state with and without it, today's scorer with and without `rtWeight` | `tools/studies/ree395/rewrite-pr6/` | T2 | Per player: next-answer log-loss and calibration, overall, by band and by format; right minus expected by thirds of the time (section 2.3's table must flatten only if a link is on); the never-missed rows |
| T4 | **The model served carries the block** (PR 6's item 1) | The sheet's stats part | T1 | The version gate (rule D4); nothing reads a link that is off |
| T5 | **The Data issue**: the gates below, and the reading at each refit | Linear | None | Declared here |

Size: T2 is comparable to #1531, #1568, #1604, #1717, #1726: median 87 min (range 49 min-2.8 h). T1 and T3 are
comparable to #1564, #1654, #1711, #1743, #1774: median 37 min (range 19 min-45 min).

**How it enters the switch-on of the new state**, which Pierre made wait for response time (REE-395, 2026-12-08
05:28). The recommended reading [inferred], for his decision (section 6, question 1):

- The state is switched on **with** its time dimension: every timed answer is observed twice, the pace and the unit
  intensities are tracked from the first day, and the record keeps them.
- Its links are at the value the fit accepts, 0 for the corals and the fish today, so no player's ability moves by
  their seconds on the first day. This reads his condition («seulement si … ça apporte une meilleure précision») as
  the fit's acceptance test; the dimension is not dropped. Whether that reading is his is question 1.
- A link switches on at the refit where its test passes, for the subject where it passes. That changes how answers
  move the level, so it takes a rules version and a silent replay (rules D5, D6), and one line to Pierre.
- The switch-on PR needs T1, T2 and T4 before it, and T3's table in its description.

**The gates proposed for the Data issue** (the integrator's to set, rule L11):

- the links: re-read at each refit; a first reading worth a decision when 10 test players have 300 timed answers
  each in a subject (corals 5 today, fish 3);
- the player who never misses: 5 players right nine times in ten with 100 answers each in a subject (fish 3 today),
  or 5 players with 20 typed answers each on units they have never missed;
- typed answers' time: 5 players with 20 typed, timed answers (fish 2, corals 0);
- the fish's enlarging: 5 players with 10 enlarged answers (1 today).

## 5. Every number, by class, and what stays a hypothesis

| Class | Numbers |
| --- | --- |
| **Follows from the model** | 0 for every link not accepted. Mean 0 of the pace, the habit and every intensity, and the parent's value with the level's spread for a node never timed. The joint update: the split of the surprises by variance and the informations. The time channel reads the logarithm of the seconds |
| **Estimated from pooled answers, with shrinkage, each with its spread** | Each cell's mean time by outcome. σ_t. The pace's spread and its noise. Each intensity level's spread and each node. The enlarging base rate, the habit's spread and noise, the photos' propensity. The size of each link: L_right, L_wrong, κ, γ, κ_e |
| **Rules already decided** | Players as the unit (rule L12). A part enters only beyond chance (Pierre, 2026-12-07, on the higher nodes; PR 5's rule), corrected within a family by step-down max-T (the fit's rule since #1832; its source was not checked here). 5 players of 100 answers (rule L11). The answer clock (rule L1). An enlarged answer's seconds are not read as time (the photo time term's rule, 2026-11-21) |
| **Pierre's choice** | Whether the state is switched on with its links at 0 (question 1). Whether a level may go down after a right answer once a link is on (question 2). Whether "learned" asks for time (question 3) |
| **Conventions, one constant each, flagged** | Huber's 1.345 for the tails of the time's noise. 20 answers for a format cell's own mean. The links' search range, 0.003 to 1. 10 enlarged answers for a player to inform the enlarging family. The 5% level (the fit's) |
| **Borrowed** | None |
| **Legacy that goes under the state** | `RTIME` (`K` 1.5, `LO` 0.5, `HI` 1.5, `MIN` 10), `rtMedian` and the `rt` record; the netting `ti`. From `PTIME`, when the pooled side takes it over: `C`, `TAU2`, the weighting by level and its caps, the fade, `E0`, `EM`, `NE` |

**What stays a hypothesis.**

- That a player's seconds on a unit they never miss measure how well they know it (section 2.5: stable, not yet
  shown to be knowledge).
- That a slow wrong answer is a better sign than a fast one (sections 1.3, 1.4; the fish lean that way, nothing is
  clear).
- That the link, once real, has one size per subject and not one per format (section 2.7 says the signal is in the
  four-name questions).
- That a unit's slowness is difficulty the answers have not yet shown (X: positive in both subjects, not accepted).
- That the seconds would add more once the state has a photo part, or less once the photo-memory part explains the
  returns.
- That the lognormal form with heavy tails is the right one: it was not compared with another.

## 6. For Pierre

The integrator carries these to Linear's Decisions; the recommendations are this note's [inferred].

1. **Switch the state on with its time dimension observed and its links at 0, each link switching on at the refit
   where its test passes?** Recommended. The other readings of «prerequisite»: carry `rtWeight`'s hand-set rule into
   the state meanwhile (not supported: section 2.4's last row), or hold the switch until a link passes (the log may
   take weeks to tell, and the fish's gain of PR 6 would wait with it).
2. **Once a link is on, may a right answer lower the level?** In the joint model a right answer much slower than
   expected can pull the ability down more than being right pushes it up, mostly for strong players, whose right
   answers push little. It is what the dimension means, and players would see a level fall after a right answer.
   The alternative caps the time's pull at the answer's own push. Nothing to decide before a link passes.
3. **Should "learned" ask for time, as ARTS and the dermatology modules do** (right, and within a time)? Not proposed
   here: it is a rule of the certificate, not of the estimate, rule L8 keeps speed apart, and section 2.5 cannot yet
   say that time is knowledge. It is where his claim about the perfect player would have the most effect.

## 7. Limits, and what was not verified

- **The device is not the player**, and the 4,266 answers before the Device column are not read.
- **The state judged is PR 6's**, without a photo part and without the photo-memory part being built: what the
  seconds add is measured against that state.
- **The links are estimated with the pooled side held**, on players whose answers are already in it (as PR 6
  estimates its noises); the test players' own figures are out of sample.
- **The link moves the root and the unit together**, by their variances. A link on the unit's part alone was not
  tried.
- **Adaptive selection**: the app asks near an aimed success rate, so slow answers are not a random sample of
  questions; the readings are beyond the prediction, which takes the question's difficulty, and within player.
- **The seconds run from the photos in view to the answer**, capped at 600: reading the choices, a distraction, a
  slow phone are all in them. Huber's tails bound what one long answer can do.
- **Parts keep no covariance** (PR 6's limit), so the pace and the ability are updated as if independent.
- **The format rows and the descriptive readings are not corrected for their number.**
- **The correction** is the fit's step-down max-T (#1832), which `rtfit.py` calls. Holm's, the rule before it, gives
  the same verdicts here (no link's uncorrected p is under 0.045 with three links in the family).
- **Sources not opened**: van der Linden's published 2007 text (the 2005 report was read), Klinkenberg et al. 2011
  and Maris & van der Maas 2012 beyond their abstracts, Ratcliff & McKoon 2008, van der Maas et al. 2011, Pelánek
  2023.
- One clock per run, rule L11's cap: the folds took about 250 s (PR 6's), `prep.js` about 180 s, `rtfit.py`
  about 150 s on three processes. The declared run was made twice with the same output; the exploratory rerun of
  section 2.4 once.

## References

- Bolsinova, M., De Boeck, P., Tijmstra, J. (2017). Modelling conditional dependence between response time and
  accuracy. *Psychometrika* 82, 1126-1148.
- Bolsinova, M., Tijmstra, J. (2018). Improving precision of ability estimation: getting more from response times.
  *British Journal of Mathematical and Statistical Psychology* 71, 13-38.
- Kiani, R., Corthell, L., Shadlen, M. N. (2014). Choice certainty is informed by both evidence and decision time.
  *Neuron* 84, 1329-1342. (https://pmc.ncbi.nlm.nih.gov/articles/PMC4271191)
- Klinkenberg, S., Straatemeier, M., van der Maas, H. L. J. (2011). Computer adaptive practice of Maths ability using
  a new item response model for on the fly ability and difficulty estimation. *Computers & Education* 57, 1813-1824.
- Maris, G., van der Maas, H. (2012). Speed-accuracy response models: scoring rules based on response time and
  accuracy. *Psychometrika* 77, 615-633.
- Mettler, E., Kellman, P. J. (2014). Adaptive response-time-based category sequencing in perceptual learning. *Vision
  Research* 99, 111-123.
- Molenaar, D., Tuerlinckx, F., van der Maas, H. L. J. (2015). A bivariate generalized linear item response theory
  modeling framework to the analysis of responses and response times. *Multivariate Behavioral Research* 50, 56-74.
- Papoušek, J., Pelánek, R., Řihák, J., Stanislav, V. (2015). An analysis of response times in adaptive practice of
  geography facts. *Proceedings of EDM 2015*, 562-563.
  (https://www.educationaldatamining.org/EDM2015/proceedings/poster562-563.pdf)
- Pelánek, R. (2018). Exploring the utility of response times and wrong answers for adaptive learning. *Learning @
  Scale 2018*. (https://www.fi.muni.cz/~xpelanek/publications/las18-observational-data.pdf)
- Ratcliff, R., McKoon, G. (2008). The diffusion decision model: theory and data for two-choice decision tasks.
  *Neural Computation* 20, 873-922.
- Rimoin, L., Altieri, L., Craft, N., Krasne, S., Kellman, P. J. (2015). Training pattern recognition of skin lesion
  morphology, configuration, and distribution. *Journal of the American Academy of Dermatology* 72, 489-495.
- van der Linden, W. J. (2007). A hierarchical framework for modeling speed and accuracy on test items.
  *Psychometrika* 72, 287-308. (The 2005 report: https://ris.utwente.nl/ws/files/5129699/Linden05hierarchical.pdf)
- van der Maas, H. L. J., Molenaar, D., Maris, G., Kievit, R. A., Borsboom, D. (2011). Cognitive psychology meets
  psychometric theory: on the relation between process models for decision making and latent variable models for
  individual differences. *Psychological Review* 118, 339-356.
