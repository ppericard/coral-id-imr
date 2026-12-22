# The learning term in the player state: a design (REE-474, 2026-12-14)

**Status: a design note (docs only, REE-474, part of REE-395).** Nothing here is built, served or switched on, and no
answer row was read for it: every figure comes from a merged note, named where it is used. Written against
`origin/main` at `4b846477`. No player is named (rule D2): players appear by their answer counts only. A second design
on the same question is asked of another model family, launched by Pierre and blind to this one (INTEGRATOR "Which
models carry a study"); this note was written without it.

**Pierre's words this design answers** (Manila time; player names left out).

- 2026-12-11 08:53 (REE-474): «Ce que j'observe sur le graphe du ELO du Journey c'est que le "niveau" ne progresse pas
  et que l'incertitude ne diminue pas, meme apres 1000-2000 questions. Ce qui n'est juste pas possible. … il y a
  clairement quelque chose qu'on ne modelise pas correctement dans le moteur … Le moteur ne s'ajuste pas bien au vrai
  niveau, et ne tient pas compte de l'apprentissage». Decided in the same message, on putting REE-474 into the rewrite
  right after step 2: «oui!!!».
- 2026-12-11 13:40 (relayed, REE-485's note): «Du coup on ne prévoit toujours pas de variable pour l'apprentissage
  dans le modèle?», and «Ben oui» to "a fast-learning beginner should move a lot, a settled player hardly at all".
- 2026-12-11 14:22 (relayed): «Le niveau ne devrait pas pouvoir bouger autant sur la base des toutes dernières
  réponses. Le niveau devrait être calculé au global (avec éventuellement un terme d'apprentissage)».
- 2026-12-11 14:24 (relayed), his model of the level: «Stable mais dont l'incertitude diminue avec le nombre de
  réponses, et dont la valeur peut évoluer (plutôt vers le haut) en fonction de l'apprentissage.» And at 14:25, on an
  uncertainty that shrinks with every answer: «A condition que le moteur modélise les processus correctement. C'est
  une grosse hypothèse et objectif ambitieux».
- 2026-12-11 13:36, on the refit's drift: «Pourquoi c'est un réglage en dur plutôt qu'un paramètre dynamique?», and
  «Le moteur doit fonctionner pareil partout».

**Where things stand.** The refit went live on 2026-12-12 (#1911, REE-478) with one shared drift, a random walk, and
no learning term (REE-522, sections C and D2). The growth test of REE-480 is merged (#1912): "leave the current
recipe". The decision on the learning term stays on REE-474.

**Labels (rule W11).** [measured: where]: a figure of a merged note. [code]: read in the repository for this note.
[arithmetic]: follows from figures named. [inferred]: this note's reading. [guess]: not checked. [literature]: a
public source, with how far it was read (section 8).

## Summary, in plain words

**What the engine does today.** It holds a level per player and lets it wander a little after each answer (the
drift). That one mechanism has to do three jobs: follow a player who learns, absorb a bad day, and stay open to
anything else. So it can never become sure: the margin stops narrowing after 200 to 500 answers and stays there.

**What this note proposes.**

1. **One more number in each player's state: their own learning rate.** A unit the player has answered n times reads
   that rate times log(1 + n) higher than a unit they have never met. The gain is large on the first answers of a
   unit and fades: the 1st answer adds 14 times what the 20th adds [arithmetic]. The rate starts at the players'
   common value and is corrected by the player's own answers, like the level. A beginner who learns keeps a high
   rate; a player who already knows the units, or who does not progress, ends with a rate near zero.
2. **The level shown counts what was learned.** Today the level shown is the level on a unit never met, so practice
   on forty genera does not move it by itself. Proposed: the level on a unit of the subject taken at random, as the
   player has practised it so far. It starts where it starts today and rises as units are practised.
3. **The drift is estimated again with the learning rate in the model, zero allowed.** Once learning has its own
   place, the drift only has to hold what is left. If the log then asks for less drift, the margin narrows with
   practice. If it does not, the note says what else moves a level (section 2.6), and nothing is forced.
4. **Every number is fitted offline from the log** by the refit's own recipe: the common rate and how much players
   differ in it, per subject; the drift, shared. The curve's shape has no number.

**What the five earlier runs already say** (section 1.2). Learning is in the log, at the unit, of modest size (about
0.6 to 1 logit over a unit's first 20 answers for the corals), and the forms that read the unit predict the corals'
players a little better. None passes the test: with 15 coral players and 12 fish players a gain of this size passes
about four times in ten, and about 40 players per subject would be needed [arithmetic, section 3.4]. All five judged
the same thing, the very next answer, which the present engine already follows well. None judged what a learning
term is for: predicting further ahead, and an honest margin.

**The test proposed** (section 3). The live refit against the same model with the learning rate, on the whole log,
each player left out in turn. Two judges: the next answer, as always, and the number right among the next 50 answers
with its margin. Both are reported beside three guards: the margin stays honest, a few misses do not sink a settled
level, and the levels shown at the switch are listed.

**What needs Pierre** (section 6): what the level shown counts; whether the term goes on if it helps without passing
at today's number of players; and the checklist's missing elements.

## 1. The question (rule L11), and what is already measured

### 1.1 The question, in one line

**Does a state that holds each player's learning as a term of its own predict their later answers better than the
live refit's random walk, and can its margin then narrow with practice while staying honest?**

It is an **effect** and a **value** question (rule L11): no simulation decides it. The logic of the term and Pierre's
decision of 2026-12-11 08:53 come first, then the real log (rule L12), players as the unit. One **mechanics** question
sits inside it (section 3.5): whether the state's update, which keeps no covariance between parts, gives an honest
margin on the level shown when a rate is one of the parts.

### 1.2 What the studies measured

**A learning term, on held-out players' next answer.** Gains are in nats per answer, positive when the term predicts
better; then players better and worse, and the one-sided p. All [measured: the note named].

| Test | Form | Corals | Fish |
| --- | --- | --- | --- |
| Rewrite PR 6 ([note](2026-12-08-engine-rewrite-pr6-state.md) section 2; rows 4268 to 11748, devices) | The offline fit's two pooled slopes, on the log of 1 + the answers in the subject and on the unit | +0.0002, 5 / 5, 0.39 | +0.0010, 7 / 2, 0.096 |
| Study A, whole histories ([note](2026-12-11-learning-in-the-player-state.md) section 10.2; #1905, re-run in #1912) | The same two pooled slopes | +0.0008, 8 / 7, 0.33 | +0.0005, 7 / 5, 0.17 |
| The same | Each player's own slope on the log of 1 + their answers on the unit | +0.0015, 12 / 3, 0.056 (0.12 within its family) | +0.0008, 8 / 4, 0.085 (0.23) |
| The same | Each player's own slope on the log of 1 + their answers in the subject | −0.0001, 5 / 10, 0.55 | +0.0003, 5 / 7, 0.40 |
| Study B's model ([note](2026-12-11-growth-test-study-b.md); #1912) | Two pooled diminishing gains, at the root and at the unit | +0.0013, 9 / 6, 0.095 | +0.0006, 8 / 4, 0.33 |
| The drift study ([note](2026-12-11-level-drift.md) section 5.1; #1922) | A rise that fades with the answers on the unit, beside the drift | +0.0012, 9 / 6, 0.065 | −0.0001, 4 / 8, 0.57 |
| The same, section 5.2 | Pierre's model: no drift, that rise, time away | +0.0012, 11 / 4, 0.058 | −0.0003, 6 / 6, 0.63 |

Study A's first run, on devices, read its three forms too: +0.0005, +0.0013 and −0.0010 for the corals, +0.0001 each
for the fish, all within chance [measured: its section 3]. That makes five runs.

**The sizes the fits found.** The corals' pooled slope is +0.27 logit per unit of log practice on the unit, which is
+0.8 logit over a unit's first 20 answers; the fish's is +0.10. On the answers in the subject the corals' slope is
−0.12 and the fish's +0.04 [measured: study A, section 3, the device run]. Study B's folds chose 0.2 at the unit and
0.02 to 0.05 at the root. The fading rise came out at 0.73 to 0.97 logit with a half-life of 7 to 13.5 answers on the
unit, and with no difference between players in 14 sets of 15 [measured: the drift study, section 5.1]. Each player's
own slope had a spread of 0.11 in both subjects [measured: study A, section 10.2].

**The other facts this design rests on.**

| Fact | Figure | Source |
| --- | --- | --- |
| The margin stops at the drift's floor | Long players: ±73 to ±77 against floors of ±68 to ±74 (corals), ±117 to ±120 against ±116 to ±118 (fish), before the refit. After it: a floor of ±60 and ±65 for a drift of 0.000125 per answer | Study A, section 10.3; LEARNING.md "The player state" |
| With no drift the margin narrows without end | ±30 to ±44 at 700 to 1,700 answers, in the fit's filter | Study A, section 4.3 |
| The fish's margin is honest with no drift at all | 95.7 forecasts in 100 inside, squared z 1.03 | The drift study, section 5.3 |
| The corals' margin is too sure under every drift, and it is not a drift | 88.9 in 100 inside under the refit; a forecast's error tells little about the same player's next one (lag-1 share 0.07) | [The refit](2026-12-11-engine-refit.md), section 15.2; REE-506 |
| Players do a little better over the next 50 answers than forecast | Mean z +0.15 (corals) and +0.25 (fish) under the refit's build | The refit, section 15.2 |
| The served curve does rise for the players who learn | Between answers 201 to 300 and the last 100: +148 for the coral player of 1,587 answers, +172 for the fish player of 1,736; the other seven long players from −170 to +68 | Study A, section 10.3 |
| Learning shows for some long players, not as a cohort | With no model of learning: clear for 3 long players of 9 | Study A, section 10.3 |
| The rise sits in the level, not in the unit parts | A long player's unit parts stay within 11 points of 0 on average. With each player's own unit slope in the model the level stays flat and the slope carries 61 to 140 points | Study A, sections 10.3 and 4.3 |
| A unit just met is answered worse than the level says | A shift of the mean, not a wider variance: right minus expected is 4 to 8 points lower after two new units or more than after none (corals; the fish show nothing) | Rewrite PR 6's note, section 4 |
| A drift the state learns per player predicts worse | −0.0015 (corals), −0.0012 (fish) | The drift study, section 5.1 |
| Time away: almost no fall of the level | 0.04 logit for ten days away; a model that reads time away took one long player's level down 146 points on a day of 38 answers with 3 misses | The drift study, sections 5.2 and 5.4 |
| The curve's start mixes finding the level and learning | The three long devices whose curve falls are 169 to 211 points under their start at answer 100 | Study A, section 6. The Journey now marks those answers (REE-477, done) |

### 1.3 What that settles

1. **The margin's floor is the drift's, and nothing else's.** While the level is a random walk with a fixed drift, no
   number of answers narrows the margin past about ±60 to ±65 points.
2. **Learning is in the log, at the unit.** Every reading at the unit is positive for the corals (the six of the
   table that are not the gain on the answers in the subject), and the size agrees between forms: 0.6 to 1 logit
   over a unit's first 20 answers. The fish show less, or nothing.
3. **No form predicts the very next answer better beyond chance.** The state already follows a player answer by
   answer, so a trend adds little to that judge (study A says so in its sections 6 and 9).
4. **Three alternatives are not supported**: a wider unit spread (never chosen in any fold of study B), a drift the
   state learns per player (worse), and a gain on the answers in the subject (the two instruments disagree on its
   sign for the corals).
5. **A level that falls with time away is not supported**, and rule L1 stands: this design reads no calendar time.
6. **The corals' missing margin is not something a learning term or a drift repairs** (REE-506).

### 1.4 What it does not settle

- **Whether a learning term predicts further ahead.** Every test judged the next answer. A random walk forecasts that
  nothing changes; a learning term forecasts the gain still to come. The only reading further ahead, the refit's
  50-answer forecasts, shows players doing better than forecast in both subjects, and no learning form was ever
  scored on it.
- **Whether the drift can fall once learning has its own term.** In study B's folds the corals' model with growth
  took the largest root noise offered more often than the model without it (× 4 in 10 folds of 15, against 6), not
  less often [measured: its section 2.2]. That model gave every player the same gain. Whether a rate per player
  changes it is not known.
- **Whether players differ in their rate.** A spread of 0.11 in one form, none in 14 sets of 15 in another.
- **The curve's shape.** The logarithm and the fading rise agree over a unit's first 20 answers and part after: the
  first keeps rising slowly, the second stops.
- **What the level shown should count** once a term holds the learning (section 2.3).
- **The draw's part in the curves.** Questions get harder as a player improves (the photos, the look-alike choices,
  typed answers). The photo parts and the corals' computed guess hold some of it; the corals' negative slope on the
  answers in the subject is still unexplained (study A, section 9). Reference questions drawn at random (REE-505)
  would measure learning without that bias.
- **Independence.** The five runs read the same players' answers: rows 4268 to 11748 by device for PR 6, rows up
  to 16,225 for the runs of 2026-12-11. A sixth look at the next answer is not a new experiment.

## 2. The proposed form

### 2.1 In one formula

The chance of a right answer keeps its form, g + (1 − g) · R · σ(η) (`core/ability.js` `stateStep`). On the player's
side, η gains one term:

    η  =  a_p  +  d_p,u  +  r_p · log(1 + n_p,u)  +  the memory of the photos shown  −  the pooled difficulties

- **a_p**, the level: the player's level on a unit they have never met. Unchanged.
- **d_p,u**, the unit part: how the player differs on this unit. Unchanged.
- **r_p, the learning rate: new.** One part per player and subject, a mean and a variance like every part. It starts
  at the subject's pooled rate, with the spread between players as its uncertainty.
- **n_p,u**: the player's earlier answers on the unit asked, the count the record already holds and
  `core/ability.js` `stateParts` already reads for the fit's practice curve (`before`) [code].

One answer still gives one surprise, shared among the parts by their variance times their loading
(`core/ability.js` `stateStep` takes any loading [code]). The rate loads log(1 + n): an answer on a unit never met
says nothing of it, and an answer on a practised unit corrects it most.

This is study B's diminishing gain at the unit, βu · log((n + 2) / (n + 1)) per answer, with the rate held per player
and corrected by their answers, which is the form of study A that leaned in both subjects. With a spread of zero it
is exactly study B's unit term, which the core already reads as a fixed part (`M.prac`, never served) [code].

### 2.2 Why this form

- **At the unit, not at the root.** The unit gain is the one every test agrees on. For a gain on the answers in the
  subject the two instruments disagree on the sign, and each player's own slope on it does not even lean. Rule L11:
  it stays at zero, the value at which the model is today's, and is read again beside each refit.
- **A rate per player, not one for all.** Pierre's «Ben oui» asks for a beginner who moves a lot and a settled
  player who hardly moves. With one pooled gain, a player who does not improve is still predicted to, and only a
  drift can keep correcting their level: the margin could then never narrow [inferred]. The largest public study of
  learning rates finds initial knowledge very different between students and rates much alike [literature: Koedinger
  et al. 2023]. So the spread may come out small. It is estimated, and at 0.02 or under the rate is one pooled
  number, with no part per player (the fit's own rule for a part with a spread).
- **The logarithm.** It has no number of its own, it is the form of the two tests that leaned in both subjects
  (each player's own unit slope, and study B's unit gain), and it lets a unit keep improving slowly. Learning curves of single learners are often better described by a curve
  that levels off than by a power law, which averaging favours [literature: Heathcote et al. 2000]. The fading rise
  is therefore read beside it (section 3.3), and replaces it only by its own test at a later refit.
- **In the ability, where the photo memory is not.** The gain is knowledge of the unit: it counts on a specimen
  never seen. The memory of a photo stays in the chance only, as decided on 2026-12-08.
- **No time.** Nothing reads the calendar (rule L1).
- **One mechanism for every subject** (Pierre, 13:36). A subject whose rate is estimated at zero has the model it
  has today.

### 2.3 The level shown

With the term in the model the level a_p goes flat, because the rate now carries the learning (study A, section
4.3). A reader who shows a_p alone would show less progress than today. So the reader has to change with the model:

    level shown  =  a_p  +  r_p · G_p        G_p = the mean of log(1 + n_p,u) over the units of the subject

**In words: the log-odds of a right answer, luck aside, on the subject's median photo in the standard question, for
a unit of the subject taken at random, as the player has practised it so far.** It is the definition of 2026-12-11
(the refit's note, section 17.1), with the unit said. "The units of the subject" are those its progress already
counts (`app.js` `scaleUnits`: for the corals, their one scale) [code]. The count of units was not read for this
note; the example below takes the 45 unit nodes of the corals' model (the refit's note, section 12.1).

- **A new player starts where they start today** (G is 0).
- **It rises with practice, in breadth and in depth**, by the player's own rate, and never falls because a unit
  opens: a unit not yet answered counts for 0.
- **An example** [arithmetic]: 30 answers on each of 40 coral units of 45 give G = 3.05. At the corals' fitted
  slope of 0.27 that is 0.82 logit, about 130 points (161 points per logit of the corals' state: 174 over the
  refit's factor of 1.078); at study B's 0.2, about 100. The two long players of section 1.2 rose by 148 and 172.
- **Its margin** is the level's own variance plus G squared times the rate's. Both fall with answers; only the
  level's has a floor, the drift's.
- **A unit's own ability** reads the same term at its own count, so the draw, the look-alike choices and typed
  questions follow a unit as it is learned. A unit never answered reads the level alone, as today.

What the level shown counts is a choice for Pierre (section 6, choice 1).

### 2.4 How it composes with the other parts

| Part | Today | With the learning rate |
| --- | --- | --- |
| The drift (one pair, shared, each answer weighing the same; Pierre, 2026-12-11 18:21) | 0.000125 per answer on the level | Kept as decided. Estimated again in the same refit with the rate in the model, zero allowed. It no longer has to carry learning; whether it falls is measured (section 2.6) |
| The unit part | A deviation with a spread, corrected answer by answer | Unchanged. It holds what is particular to one unit; the rate holds what a player gains on every unit they practise |
| The part per photo and its descriptor prior (pooled) | On for the corals and the fish since 2026-12-12 | Fitted again together with the rate. A photo mostly shown to practised players would otherwise read too easy, and the rate too small |
| The specimen's part (pooled) | Off: it cannot tell on the later cohort | Nothing to compose. A pooled part if it comes back |
| The corals' photo memory (player's side) | On; in the chance, never in the ability | Unchanged, and estimated again after the rate. Both make a repeat easier. They are told apart by what they count: the memory an observation on the player's answer clock, the rate a unit by its own answers. Section 3.3 reads the rate on observations never shown |
| The computed guess, the recall after a break, the formats | As served | Unchanged: none reads the practice count |
| The time block | Reads the same η | It reads the term with η. Its links are all at 0, so no ability moves by it; the mean of η it centres on is derived again |
| The value draw (#1920, built off) | Reads the state's prediction and variances | It reads the term through `stateParts` with no change of its own. The rate also gives, for the first time, what one more answer on a unit is expected to teach: r_p · log((n + 2) / (n + 1)). The synthesis has no such estimate (its section 4). Using it in the draw is a later decision, not this build |

### 2.5 How the numbers are fitted (none set by hand)

| Number | How | Where |
| --- | --- | --- |
| The pooled rate and the spread between players, per subject | In the offline fit, with the pooled side (the root, the spreads, every node), by its estimator. The factor exists: a pooled slope and each player's own deviation on the log of 1 + their answers on the unit | `tools/studies/ree395/rewrite-pr5/levelfit.py` (`slope:`), `tools/studies/ree395/rewrite-pr6/folds.py` |
| The drift's pair | The refit's search, as Pierre decided: one pair for every subject, each answer weighing the same, zero tried | `tools/studies/ree395/refit/refit.js` |
| The corals' memory (spread, rate) | The refit's search, after the rate | The same |
| The curve's shape | None: log(1 + n). The fading rise read beside it has one, a half-life, searched like the memory's rate | |
| The units of the level shown | The subject's own progress scale: content, not a number | |

Every number a test player is predicted with comes from the other players (`refit.js` refuses a fit that saw them).
The sea slugs have one player with 100 answers: nothing of theirs can be estimated (section 6, choice 6).

### 2.6 How the margin narrows, and when it should not

The margin of the level shown has two sources. **What is not yet known of the player** falls with every answer.
**The drift** adds a little back at every answer and sets a floor: ±60 points for the corals and ±65 for the fish at
today's 0.000125 per answer [measured: the refit's note, section 9.4; it is 1.96 · (q / h)^¼ logit, h an answer's
information]. With no drift the half-width is 1.96 / √(N · h) logit: about ±32 to ±35 points at 1,000 answers and
±22 to ±25 at 2,000 [arithmetic: h 0.099 and 0.094, 161 and 174 points per logit].

What this design does is take the predictable part of a level's movement, learning, out of the drift, and then let
the log say how much drift is left:

1. The rate carries the trend, per player.
2. The drift is estimated again with it, zero allowed. The fish's forecasts are already honest with none (section
   1.2), so there the log allows a margin that keeps narrowing.
3. The margin is then read for honesty in three bands of practice (100 to 299 answers, 300 to 999, 1,000 or more):
   how many forecasts fall inside, and the squared z.

**No width is promised.** Pierre's condition of 14:25 is the rule: the margin narrows as far as the model predicts
honestly, and no number is chosen to make it narrow.

**If the drift does not fall**, three things are known to move a level besides learning, each its own part with its
own test, none in this build:

- **Variation from one stretch of play to the next** (REE-506, asked of Pierre on 2026-12-11 21:17, not answered).
  It is the corals' missing margin, and what a bad session is («Là c'est juste que j'étais pas échauffé», 14:47). A
  part that does not carry over belongs in the forecast of a session and stays out of the level's margin. While the
  drift is the only place for it, it holds the drift up [inferred].
- **The first answers after a long break**: the log holds 7 coral and 6 fish returns after a week or more, too few
  to fit (the drift study, section 5.7).
- **A drift that follows the gain still expected**: large while units are new, vanishing on practised ones, one
  number in place of the drift. It is the candidate if the bands above show a margin too wide for the long players
  and too narrow for the new ones. A hypothesis; nothing here tests it.

## 3. The acceptance test on the real log

Declared here; the test's own note copies this section and commits it before any row is read (rule L11).

### 3.1 The rows, the players, the arms

- **Rows**: the whole Answers tab from its first row, linked by player, through the canonical extract
  (`tools/sheetdata/`), kept outside the repository and deleted after the run. One clock, at rule L11's cap, under
  the machine slot.
- **Judged players**: at least 100 judged answers in the subject (Pierre, 2026-12-11 18:17). Under 5, the measure
  cannot tell.
- **The comparator, `live`**: the live refit's recipe, fitted without the test player. **The challenger, `learn`**:
  the same with the learning rate, the pooled side, the drift and the memory estimated again as in section 2.5.
- **One instrument**: the refit's (`refit.js`). Every replay is the app's own `replayProgress`, so the core's part
  is built first (section 5, PR 1).

### 3.2 Two judges, per subject

Each test player is left out in turn; the corals and the fish are judged apart.

- **J1, the next answer.** The player's mean next-answer log-loss under `live` minus under `learn`: the fit's gate
  since the rewrite's PR 5.
- **J2, fifty answers ahead.** Every 50 scored answers from the 100th, the player's parts are frozen and the number
  right among the next 50 is forecast with its variance, as the refit reads the margin's honesty (`refit.js`
  `honesty`). **The practice counts advance through the block as the questions asked do; the parts do not.** So
  `learn` forecasts the gain it expects, and `live` forecasts no change. Each forecast is scored by the log of its
  variance plus its squared z, which is proper: it rewards a forecast that is right and a margin that is neither too
  wide nor too narrow [literature: Dawid and Sebastiani 1999; Gneiting and Raftery 2007]. A player's score is their
  mean over their forecasts.
- **The rule.** A judge passes when the players' mean gain is positive and the one-sided exact sign-flip p is at most
  5%, corrected by Holm over the two judges. **The term passes in a subject when one judge passes and the other is
  not worse** (a mean gain at or above 0, or below 0 with a two-sided p above 5%).

**Why a second judge, said plainly.** J2 is added after five tests on J1 did not pass. It is declared before any
learning form has been scored on it, it is rule L12's calibration read as a score, and J1 keeps its full weight. It
remains a choice made after seeing results, and the first thing the blind reading should challenge (section 4.3).

### 3.3 Three guards, and the readings beside

**Guards.** A guard that goes against the change beyond chance stops the switch and goes to Pierre (rule L11, "What
goes to Pierre").

1. **The margin stays honest**: each player's mean squared z under `learn` is not worse than under `live`.
2. **A few misses do not sink a settled level** (Pierre, 14:22): for the players of 500 answers or more, past their
   500th answer, the fall of the level shown on one miss and its worst fall over 20 answers, beside `live`'s (the
   drift study's reading, section 5.4).
3. **The levels at the switch**: the median and the range of the change of the level shown, per subject. For
   information: levels are recalculated silently while the app is in alpha (Pierre, 2026-12-11 21:55).

**Readings, descriptive, never a second gate.**

- **The later rows alone**: both judges on the answers after row 16,225, the last row the runs of 2026-12-11 read.
  The refit asked the same of the specimen (its Part A). Under 5 judged players there, the measure cannot tell.
- **What Pierre looks at**: for the players of 1,000 answers or more, the level shown at answers 201 to 300 and over
  the last 100, with its margin, under `live` and `learn`.
- **Where the gain is**: a unit's answers 1 to 5, 6 to 20 and later, right minus expected.
- **Memory or learning**: the rate estimated on the observations never shown before, against all.
- **The drift each arm asks for**, and the margin's honesty in the three bands of practice.
- **Three variants**, each against `learn`: the rate pooled (no spread); the fading rise in place of the logarithm;
  study B's gain on the answers in the subject on top.

### 3.4 What each result leads to

| Result, per subject | What follows |
| --- | --- |
| The term passes and the guards hold | Built switched off (section 5), then the gate of section 4 |
| It passes in one subject only | Section 6, choice 4 |
| Both mean gains positive, no pass, the guards hold | Pierre decides (section 6, choice 2) |
| A guard goes against it | It stays off; the reading goes to Pierre |
| Under 5 judged players (the sea slugs) | The measure cannot tell (section 6, choice 6) |

**What to expect, before the run** [arithmetic, rough]. On J1 the best form so far gained +0.0015 nats for the
corals, with a 95% interval of −0.0004 to +0.0035 over 15 players, and +0.0008 for the fish (−0.0004 to +0.0020, 12
players). Read as a mean and two standard errors, that is an effect of about 0.4 standard deviation between players.
A test at 5% sees such an effect about four times in ten with 15 players, and eight times in ten with about 40. So
**J1 will most likely not pass at today's number of players**, whatever is true. J2 is a first look: its power is not known.

### 3.5 One mechanics check, by simulation

The state keeps no covariance between its parts, and on a practised unit the level and the rate are read together.
Whether the margin of the level shown is then honest follows from the update's rule alone, so a simulation may decide
it (rule L11).

- **Players made up by the model itself**, with the numbers the log gave: a constant level; a rate common to all; a
  rate of their own. The filter alone, as the drift study's section 5.5 ran it.
- **Failure, declared now**: past the 300th answer, the true level shown is inside its 95% margin fewer than 90
  times in 100.
- **If it fails**: the rate is read around the player's typical practice (a loading centred on it), which makes the
  level the quantity most answers bear on; or the rate stays pooled. The choice is then reported, not asked.

## 4. The switch-on gate

Four conditions, all needed.

### 4.1 The acceptance of section 3

The term passes, or Pierre decides it under choice 2.

### 4.2 The checklist of the agreed engine

The plan of 2026-12-11 15:20 promised, before a switch: every element agreed in the synthesis as built, deferred with
Pierre's OK, or missing, and «Un élément manquant bloque la mise en jeu» [as quoted in REE-522, section D3; the plan
itself was not read for this note]. The refit went on without it. Its section 12 holds the list; below is that list
brought to today, the elements grouped by state.

| State today | Elements | Checked how |
| --- | --- | --- |
| **Built and on** | The player's parts on the lineage; one surprise shared by variance; the units' difficulty (corals, fish); the corals' species; the part per photo (corals, fish); the fish's descriptor prior; the corals' lasting photo memory; the format level; the corals' computed guess, class rates; the blend with the parent | `core/rules.js` `STATE_REFIT` is true [code]; the decision of 2026-12-11 |
| **On, with numbers set by hand** | The recall after a break (FSRS's constants) | REE-499 |
| **Tested and off** | Not passed: the fish's species; the ranks above the unit; the fish's photo memory and computed guess. Cannot tell: the specimen on the later rows; the sea slugs' photo parts. Built another way: several photos shown together. Not served, by the decision of 2026-12-10: a pair's own pooled part | The refit's note, section 12. Pierre's OK for leaving each off was not read again here |
| **Deferred, a decision named** | The steps along the tree, the closeness of siblings, one pooled part per fork, compound formats (REE-362; the sum first, Pierre 2026-12-08 05:40); the corals' descriptor prior (their judged ease, REE-386); the photo memory's short-lived part; the ceiling of a photo; the chance of being taken in | The refit's note, section 12; the rewrite status, section 1.2. His words were read for the sum only |
| **Missing, tested on 2026-12-11, none passes** | The player's own mix-ups of a pair (REE-496, In Progress); the part below the node asked (REE-498, Backlog); the recall estimated from the answers (REE-499, Backlog); a kind as a node (REE-500, marked Done: the test is done, the part is not built) | #1930's [note](2026-12-11-state-missing-parts.md); Linear, read 2026-12-14 |
| **Missing, cannot tell** | The sea slugs' unit difficulty (REE-497, Backlog) | The same |
| **Missing, never tested** | The descriptors' weights hung from the tree (REE-504, Backlog); reference questions by design (REE-505, Backlog; the typed share is decided, REE-520) | Linear, read 2026-12-14 |
| **In shadow** | The value as expected information (the value draw; #1920 serves it, built switched off, and waits for Pierre) | REE-522, sections B and E1 |
| **Not in the synthesis: added by Pierre on 2026-12-11** | **The learning term** (this note). The synthesis says the engine has no model of what a question teaches, and puts "what each kind of exposure teaches" in the "Later" row of its build path | The synthesis, sections 4 and 11 |
| **Not in the synthesis: asked of Pierre** | A part for the variation between stretches of play (REE-506, Backlog) | REE-522, section E3 |

**Read by the rule as written, seven missing elements block any switch.** Whether "tested on the log, not passing,
judged again at each refit" counts as deferred is Pierre's to say (section 6, choice 3). The integrator's pass at the
gate checks each row again, with his words for each deferral.

### 4.3 The blind reading

A design from another model family on the question of section 1.1, launched by Pierre and blind to this note, then
its cross-check of this note as an anonymous copy (INTEGRATOR "Astra, a view from another model family"). The
integrator compares the two with their authors hidden, checks against the code and the log where they differ on a
point that matters, and Pierre settles it. Before the switch, the same reader cross-checks the test's results. Three
points to put to it without this note's answer: the form of the term; what the level shown should count; and whether
a judge added after five failed tests may decide.

### 4.4 The merge contract

One switch, a rules version per subject that names its model, every level recomputed from the first answer of each
history (the decision of 2026-12-11), a further version to go back, and the after-merge checks on the live sheet that
#1911 ran.

## 5. The implementation PRs, in order

Opus writes the code (INTEGRATOR's model table). Each PR is small and behind a switch. "Lanes" are rule W27's
sensitive files; the builder confirms them before starting.

| # | PR | Files (expected) | Switch | Needs |
| --- | --- | --- | --- | --- |
| 1 | **The learning rate as a part of the state, inert** | Lane `core/ability.js` (`stateParts`: the part and its loading; a unit's ability reads it; `stateDrop`); `core/merge.js` and `core/delta.js` if the record's new field travels through them; `tests/state.test.js` and a test of its own; `docs/LEARNING.md`, `docs/spec/model.md`; `core.js` and `tools/sync/Code.gs` generated, with the sheet's changes file | The part exists only under a model that carries its numbers; none does. Without them every score is today's, byte for byte, on the same replay | Nothing |
| 2 | **The fit and the test on the real log** (section 3, declared first; the mechanics check of 3.5) | `tools/studies/ree395/rewrite-pr6/folds.py` (a variant with the rate), `tools/studies/ree395/refit/refit.js` (the arm, the forecasts that advance the counts, the second judge, the bands) and its `README.md`; the test's note in `docs/reviews/`. No lane | Offline: nothing served | 1 |
| 3 | **The level shown reads the gain** | Lane `core/ability.js` again (the global level's reading; the size of the subject's scale kept in the record, as the scale is); `admin-journey-pure.js` (the curve and its margin); `tests/journeylevel.test.js`, `tests/stateview.test.js` | It reads the gain only where a record holds a rate; none does | 1; choice 1 |
| 4 | **The model with the rate, built switched off** | `tools/studies/ree395/switchon/served.js`, `tools/studies/ree395/refit/state.json`; lanes `tools/sync/src/staterefit.gs` (generated) and `core/rules.js` (one constant, false, and the rules versions it would add); `tests/staterefit.test.js`; the sheet's changes file | One constant | 2 passed or decided; 3 |
| 5 | **The switch** | Lane `core/rules.js` (the constant); a decision record; `docs/ANSWERS.md`; `docs/LEARNING.md` | It is the switch | The gate of section 4 |

**Open PRs, checked on 2026-12-14** (GitHub REST). #1920 holds `model.js` and `quiz.js` and waits for Pierre: none of
the five PRs touches either, because the part reads the record's counts and a question's inputs do not change
[code: `core/ability.js` `stateParts`]. #1920 and PRs 1 and 5 both edit `docs/LEARNING.md`: a text merge, no lane.
#1936 holds `core/ids.js` and #1939 `tools/sync/src/once.gs`: other lanes; the generated `core.js` and `Code.gs` are
made again on a conflict. PRs 1 and 3 share a lane and go in turn.

## 6. Choices for Pierre

None is asked now (Rule 0); each waits on REE-474. The first three block the most.

1. **What the level shown counts.** Recommended: the level on a unit of the subject taken at random, as practised so
   far (section 2.3). It rises with what the player has learned, and starts where it starts today. Every level
   shown, the leaderboards and the Elo achievements move with it. **Fallback**: the level shown stays the level on a
   unit never met, and the admin's Journey draws the level with practice as a second curve; players see nothing new,
   and the level they see goes flatter than today's once the term is on.
2. **If the term helps without passing.** At today's 15 and 12 judged players the next-answer judge will most likely
   not pass (section 3.4). Recommended: switch it on when both judges' mean gains are positive in the subject and the
   three guards hold, as a decision of yours under rule L11 ("while the real log cannot judge yet"): reversible by a
   rules version, with a Data issue that reads it again at each refit. **Fallback**: built, switched off, judged
   again at each refit, as every part of the rewrite so far.
3. **The checklist's missing elements** (section 4.2). «Un élément manquant bloque la mise en jeu». Recommended:
   count as deferred, with your OK, the four parts tested on 2026-12-11 that did not pass and the sea slugs' units
   that cannot be told, each judged again at every refit; defer the descriptors' weights on the tree until the
   corals' ease is judged (REE-386); and decide the share of reference questions (REE-505) with this switch, since
   they are what would measure learning without the draw's bias. **Fallback**: the rule as written: no switch until
   each is built.
4. **The rate's numbers by subject.** [Q466, 22 December 2026](https://linear.app/reef-id/issue/REE-474#comment-aa41ec61-4d16-485b-9584-6b5698c7c0d4).
   Pierre chose a starting mean and spread per subject, with the same mechanism everywhere. Compare three models
   on real histories. The control has no growth. The two growth models estimate a personal rate within each
   subject and either share the starting mean and spread or fit them separately by subject. The comparison
   precedes any switch. Choices 2 and 6 remain separate.
5. **The variation between stretches of play** (REE-506, asked 2026-12-11 21:17). Recommended: test it in the same
   run, offline only. It is the likeliest reason a drift would stay up (section 2.6). Serving it would read the
   30-minute boundary of a visit, a third use of time beside rule L1's two exceptions: that would be a second
   decision, with the figures. **Fallback**: not tested; the corals' margin stays as sure of itself as today.
6. **The sea slugs.** Recommended: once the term is on for the corals and the fish, the sea slugs take the pooled
   numbers, as their model's other numbers do (your words of 2026-12-08 05:28). **Fallback**: off for them until 5
   players have 100 answers.

## 7. What is proposed as the integrator's call, what stays a hypothesis, limits

**Proposed as the integrator's call** (method, nothing a player meets): one challenger with its variants read
beside; the second judge, within rule L12's calibration; the gain on the answers in the subject left at zero; the
order of the PRs.

**Hypotheses, not shown.**

- That a learning term predicts further ahead better than the random walk. The forecasts' positive mean z is
  consistent with it and has other possible causes.
- That the drift falls once the rate is in. Study B's folds point the other way for a pooled gain.
- That players differ in rate enough for a part of their own.
- That the logarithm is the shape. A count of distinct observations met, in place of answers, may fit a unit's
  learning better; not tested.
- That the gain belongs at the unit asked alone. For a species asked under a practised family the family's gain is
  not read; the pooled species' difficulty absorbs it on average [inferred]. The tree's form, a gain per node of the
  lineage, waits for more answers below the unit.

**Limits, and what was not verified.**

- **No answer row was read.** Every figure is a merged note's, and several are the device run's of study A, which its
  section 10 partly corrected; the source is named each time.
- **Not read**: the plan of 2026-12-11 15:20 (quoted through REE-522); study B's own document in Drive (read through
  #1912's note and REE-474's comment of 09:58); Pierre's words for each deferral of the checklist.
- **The power arithmetic** reads an interval as two standard errors and the players' gains as normal: an order of
  magnitude.
- **The files of section 5** are read from today's code, not from a build.
- **The literature** was read through abstracts, or cited from memory where section 8 says so.

## 8. Sources

Public literature, found with public query terms only (rules C2, C7): "exponential law of practice", "additive
factors model learning curves knowledge tracing", "Elo rating system adaptive educational systems", "proper scoring
rules Dawid-Sebastiani".

- Heathcote, A., Brown, S. and Mewhort, D. J. K. 2000. The power law repealed: the case for an exponential law of
  practice. *Psychonomic Bulletin & Review* 7. Abstract read: across 7,910 learning series the exponential fitted
  single learners better; averaging favours the power law.
- Evans, N. J., Brown, S. D., Mewhort, D. J. K. and Heathcote, A. 2018. Refining the law of practice. *Psychological
  Review*. Abstract read: a delayed exponential in most paradigms.
- Koedinger, K. R. et al. 2023. An astonishing regularity in student learning rate. *Proceedings of the National
  Academy of Sciences*. Abstract read: 1.3 million observations in 27 datasets; initial performance varies much
  between students, the rate little, about 0.1 log-odds per practice opportunity.
- Effenberger, T., Pelánek, R. and Čechák, J. 2020. Exploration of the robustness and generalizability of the
  additive factors model. *Learning Analytics and Knowledge*. Abstract read: the model's learning curves can mislead
  when item difficulty differs. Its third author is cited from memory.
- Pelánek, R. 2016. Applications of the Elo rating system in adaptive educational systems. *Computers & Education*
  98. Abstract read; already the source of rule L3.
- Bolsinova, M. et al. 2025. Keeping Elo alive: evaluating and improving measurement properties of learning systems
  based on Elo ratings. *British Journal of Mathematical and Statistical Psychology*. Abstract read: under adaptive
  selection with items updated alongside, the ratings' variance grows and they do not converge.
- Gneiting, T. and Raftery, A. E. 2007. Strictly proper scoring rules, prediction, and estimation. *Journal of the
  American Statistical Association* 102. Abstract read.
- Cited from memory, not read again: Dawid, A. P. and Sebastiani, P. 1999. Coherent dispersion criteria for optimal
  experimental design. *Annals of Statistics* 27 (the score of J2). Cen, H., Koedinger, K. and Junker, B. 2006.
  Learning factors analysis. *Intelligent Tutoring Systems* (the additive factors model: a gain per practice
  opportunity on a skill). Corbett, A. T. and Anderson, J. R. 1995. Knowledge tracing. *User Modeling and
  User-Adapted Interaction* 4. Glickman, M. E. 2001. Dynamic paired comparison models with stochastic variances.
  *Journal of Applied Statistics* 28 (cited by the drift study).

In the repository: the notes linked in section 1.2; the
[synthesis](2026-12-05-engine-reference-model-synthesis.md); the [rewrite's status](2026-12-09-engine-rewrite-status.md);
the [decision of 2026-12-11](../decisions/2026-12-11-engine-refit.md); [LEARNING.md](../LEARNING.md) "The player
state"; the [learning rules](../rules/learning.md) L1, L11 and L12. In Linear, read on 2026-12-14: REE-474 and REE-480
with every comment, REE-522 and its comments, and the states of REE-496 to REE-500 and REE-504 to REE-506.
