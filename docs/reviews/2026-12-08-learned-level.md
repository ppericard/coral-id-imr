# What level of recognition "learned" requires (2026-12-08)

**Status: a study with an offline tool (REE-407, part of REE-395). Nothing is served and nothing in the app, the core
or the sheet changed.** It informs question 6 of the engine meta-study (what "learned" means), which Pierre left open
on 2026-12-08 05:40 Manila, and question 3 of the [response-time study](2026-12-08-response-time-dimension.md) (#1836,
open: branch `claude/rt-dimension-study`). Written against `origin/main` at `cc9474b4`. Scripts and their aggregates:
[tools/studies/ree395/learned/](../../tools/studies/ree395/learned/README.md). No player is named (rule D2).

**Labels (rule W11).** [measured]: computed for this note on the Answers tab (sheet rows 4268 to 11748, the last one
of 2026-12-06 18:45; the tab had no later row), read at about 08:10 Manila on 2026-12-08: the extract of PRs 5 and 6.
The Name column was not read; a device stands for a player. [model world]: the arithmetic of a rule in the engine's
own model, a mechanics reading (rule L11); it says nothing of how real people learn. [inferred]: this note's reading.
Each source of section 1 says how far it was read. Players are the unit (rules L11, L12).

**Pierre's words, with their scope.** 2026-12-08 05:44 Manila, after the integrator reformulated question 6 as "the
engine's estimate at or above the game's aim (about 80%), with high certainty":

- «pour moi c'est pas appris. 80% c'est pas appris. Appris, c'est plus haut que ça. Appris, c'est quelqu'un qui verrait
  un spécimen non connu dans des conditions dégradées, alors dégradées mais quand même reconnaissables, et qui serait
  quand même capable de le reconnaître au moins à 90 voire 95%.»
- «à nouveau, c'est un exemple que je donne, c'est arbitraire. Ça mérite d'être réfléchi, ça mérite d'être sourcé, ça
  mérite d'être confronté aux données réelles … on a peut-être déjà quelques joueurs réels ou experts sur lesquels on
  peut confronter nos valeurs … qu'est-ce que la littérature considère comme appris.»

**Settled** (REE-407): "learned" emerges from the engine's estimate, not from a separate exam definition, and the bar
is above the game's practice aim. **Not a decision**: his 90 to 95% is an example. This note records no decision.

## Summary (two minutes)

1. **The literature has no natural constant for "learned"** (section 1). Bloom set no number; classrooms use 80 to
   90%. Knowledge tracing's 0.95 is a certainty that a skill is known under a yes-or-no model of knowledge, not a
   success rate, and its critics show it awards too early when knowledge has degrees. The clearest statement is
   Pelánek's: a criterion has two parts, how much knowledge is enough and how sure one wants to be.
2. **Reef programmes that certify identification use 90% and 95%.** REEF's fish surveyors are "expert" at 90% on its
   test with 35 surveys, and reach its top level at 95% with 50. Reef Check asks 90% on its identification test.
   Trained experts do not agree with themselves or each other above that range on hard taxa: 84 to 95% for people
   who do a discrimination routinely (plankton), a kappa of 0.79 for a local expert re-labelling common coral genera
   after one to six years. Pierre's example sits where these programmes put an expert.
3. **Perceptual-learning modules ask for accuracy and speed across spaced items** (three right in a row, each within
   10 to 15 seconds), test on exemplars never seen, and keep "a substantial proportion" of the gain after a year.
   Gains from extra practice past a criterion fade within weeks.
4. **What the best players of the log reach on photos never seen** [measured]. Fish: three players name them at 89 to
   96% once the guess is taken off, past their first 100 answers. Corals: the best player is at 79%, the ten players
   together at 62%. No coral player is near Pierre's example today; three fish players are at it.
5. **The engine's estimate is honest at the top where the log can judge** [measured]. On fish units the state rates
   at 0.90 or more, the players' answers on photos never seen are right 96% of the time (583 answers, 5 players,
   expected 95%). Corals have 17 such answers, from one player.
6. **"Degraded" is not in the estimate yet** [measured]. On the corals' harder quarter of photos each player does 11
   points worse than the state predicts (9 of 10 players, p = 0.008). The state knows the unit, the species and the
   memory of a photo, not a photo's own difficulty. The fish show no such gap.
7. **After a break the log cannot tell** [measured]: 94 coral answers follow a break of one to seven days, 20 a longer
   one; the fish have 29. No drop shows, and the intervals span ten points either way.
8. **A bar alone awards units the player never answered, and players just under it** [measured, model world]. On the
   fish log a 0.90 bar on the estimate awards 159 units, half of them before the player's first answer on the unit:
   the level predicts the unit. In the model's world a fish player truly at 0.85 gets a unit at that bar within 50
   answers four times in ten.
9. **A stated certainty turns "at least 90, even 95" into one rule** [model world]. "90% sure the chance is at least
   0.90" awards a player truly at 0.95 after about 20 answers on the unit (median 17 on the corals, 21 on the fish),
   a player at 0.90 seldom, and a player at 0.85 almost never (under 4% within 200 answers). The same at 0.95 asks
   a player to be at about 0.98, which no source asks of a trained observer.
10. **Today** [measured]: that rule would hold on 17 fish units of 398 (3 of 9 players) and on no coral unit of 391.
11. **Recommendation** [inferred], for Pierre to decide (section 3.6): a bar of 0.90 on the engine's chance for a
    specimen never seen, with a certainty equal to the bar, so one number; the unit still earned by a silent check on
    photos never seen, which also carries "degraded" until the state has a part for a photo's conditions; no time
    condition. Section 5 lists the questions.

## 1. The literature

Public query terms only (rules C2, C7). "Read" means the passages named; "abstract" or "search summary" means no more
than that, and such a source supports nothing beyond the sentence it is cited for.

### 1.1 Mastery criteria in teaching

- **Bloom set no number.** Guskey (2010), read on the publisher's page: Bloom held that nearly all students could
  reach a high level under favourable conditions; the one figure the article gives is a study that took mastery as
  "80 percent or more correct" on a cumulative examination (Leyton 1983). Bloom (1968) was not read at the source.
  Search summaries of Slavin (1987) and of a reference entry give the formative test's cutoff as "usually in the
  range of 80-90% correct"; neither was read.
- **The criterion's strictness matters** [search summary]: mastery learning programmes raise examination results
  (Kulik, Kulik & Bangert-Drowns 1990, 108 evaluations), and a meta-analysis of 49 studies of mastery testing of the
  same year found the size of the effect depends on how stringent the criterion is. Both are read only through a
  search summary, which did not name the second paper's authors.
- **A higher threshold fades.** In a randomised comparison of two thresholds in ALEKS, students who learned at the
  higher one forgot less at first, and the difference shrank with time (Matayoshi, Cosyn & Uzun, *Journal of
  Educational Data Mining*; search summary of the abstract; cited in study S6 too).

### 1.2 Knowledge tracing's 0.95 and its critics

- **The convention.** Bayesian knowledge tracing declares mastery when the probability that the skill is in its
  "learned" state passes 0.95 (Corbett & Anderson 1995; not read at the source, cited through the two papers below).
  Other systems use 0.8, 0.9 or a threshold per topic (Zhang et al. 2025, read: abstract, sections 1 and 2, table 1).
- **What 0.95 means, and when it fails.** Pelánek (2018, read: sections 1, 2, 3.3 and 4): under a yes-or-no model of
  knowledge the threshold is a certainty, "there is 95% chance that the learner has already mastered the topic". On
  coarser skills, where knowledge has degrees, the same number mixes how much is known with how sure the estimate is,
  and "nearly always declares mastery too early". His proposal is a criterion with two thresholds, "which state is
  sufficient for mastery" and "how certain we want to be": mastery when P(skill ≥ Tm) ≥ Tu. A sound detector lags the
  true moment of mastery: "if we want to detect mastery with reasonable certainty from noisy observations, there is a
  necessary lag". He adds that simple statistics that keep the two apart "may be in some cases sufficient".
- **The data and the threshold matter more than the model** (Pelánek & Řihák 2017, abstract through a search summary):
  an exponential moving average does as well as richer models, and the choice of threshold is the decision.
- **Higher than 0.95 can pay.** In 543 students' lessons of a mathematics tutor, those who ended a lesson with an
  estimate of 0.98 or more did better on the next lesson than those between 0.95 and 0.98 (a mean accuracy of 0.83
  against 0.69, its table 1; Zhang et al. 2025).
- **When to stop without a threshold.** Käser, Klingler & Gross (2016, abstract through a search summary) stop when
  the predicted chance of a right answer no longer moves, which ends in mastery or in "wheel-spinning". Pelánek notes
  that such policies add a size of change "it is not clear how to set and interpret".

**For this study** [inferred]: the engine's state is a continuous model with a mean and a variance per part, so it is
Pelánek's case. It can state both thresholds in their own terms: a chance on a specimen never seen, and how sure the
state is. The 0.95 of knowledge tracing is the second kind of number, not the first, and is no source for a success
rate of 95%.

### 1.3 Perceptual and category expertise

- **Retirement criteria in perceptual-learning modules** (Kellman & Krasne 2018, read: the passages on mastery
  criteria and on the electrocardiogram module): "Meeting mastery criteria requires successful responses within a
  designated maximum response time to multiple successive spaced exemplars of a category", for example "three
  consecutive, accurate identifications … each … within 10 seconds"; the electrocardiogram module retires a category
  at three in a row within 15 seconds. "Fluent mastery is realized when a learner can respond accurately and rapidly
  over long delays." The histopathology module does the same with a target of 12 seconds (Krasne et al. 2013, read
  through a fetched summary of the open text). Survey C of the meta-study lists the others: five of six under 3
  seconds, three in a row within 6 seconds, a score of 5, "more than 2" ([survey C](2026-12-04-engine-meta-c-systems.md),
  "Retirement or mastery is a hand-set streak everywhere it is used").
- **What their learners reach.** Tests use exemplars never seen. After the electrocardiogram module, students and
  residents "reached close to the same levels of accuracy and fluency" (the figure's labels, as extracted, read 85%
  and 86%), and "a substantial proportion of their improvement was maintained over at least 1 year". In
  histopathology, accuracy on unseen exemplars fell between the post-test and a test 6 to 7 weeks later<!-- effort-ok: a retention delay --> and stayed
  far above the pre-test.
- **Speed as a mark of expertise.** Bird and dog experts name the species as fast as novices name "bird" (Tanaka &
  Taylor 1991, abstract through a search summary). Expert chick sexers work "at over 98% accuracy" at about 1,000
  birds an hour (Biederman & Shiffrar 1987, the opening as secondary sources reproduce it; not read).
- **Experience is no guarantee.** On pairs of bumblebee pictures from field guides, experts and non-experts were both
  below 60%, and experts with field experience were the more self-consistent, 97% against 75% (Austen et al. 2016,
  abstract through a search summary).

### 1.4 Trained observers in reef and wildlife surveys

| Programme or study | What it asks or found | Read |
| --- | --- | --- |
| **REEF Volunteer Fish Survey Project**, experience levels | Level 2 (novice): 80% on a quiz of 20 to 25. Level 3: 80% on 100 questions and 25 surveys. **Level 4, "Expert Surveyor": 90% and 35 surveys. Level 5: 95% and 50 surveys** | The page, fetched |
| **Reef Check EcoDiver** | "Pass a written ID test – 90% to pass", with a field practice and test | The page, fetched |
| Beijbom et al. 2015, *PLoS ONE*: six experts, 4 Pacific sites, 200 images each, 10 points an image | Against the archived labels, Cohen's kappa for the coral group: 0.90 for the local expert, 0.84 for visitors. For common coral genera: **0.79 for the local expert after one to six years, 0.59 for visitors**. Algal groups far lower (0.36 to 0.71) | A fetched summary of the open text (its first 100,000 characters) |
| Culverhouse et al. 2003, *MEPS*: dinoflagellates | People "routinely engaged in particular discriminations" return 84 to 95%; "neither human nor machine can be expected to give highly accurate or repeatable labelling" | Abstract, through a search summary |
| Swanson et al. 2016: camera-trap images, volunteers | Pooled volunteer answers agree with experts on 98% of images; one volunteer alone, a median of 88.8% | Abstract and supplement, through a search summary |
| iNaturalist's accuracy experiments, 2024 | Research Grade observations estimated 95% correct (three runs: 95%, 97%, 95%; the third on 10,000 observations) | Search summary of iNaturalist's posts |
| Williams et al. 2006, *MEPS*: fish counts by experience | The least experienced observers counted 66 to 71% as many fish of some families as the most experienced | Search summary; counts, not identification |
| ReefCloud | Public pages claim "80 to 90% accuracy" for its automatic analysis. **No published requirement of its human annotators was found** | Search summary |
| AIMS long-term monitoring, procedure 10; NOAA's CoralNet procedures | Both have a training and an inter-calibration section. **Neither could be read** (the files did not open) | Not read |

- **Nudibranchs**: one search found no study of identification error rates. **Coral genera by trained volunteers**:
  none found either; the nearest measure cover estimates, not names.
- **For this study** [inferred]. The two reef programmes that certify people put an expert at 90% and their top level
  at 95%, on a test of about 100 questions, with field surveys beside it. Where expert repeatability has been
  measured on hard taxa it is in the same range or lower. A bar above 95% would ask of a player more than these
  sources show experts do.

### 1.5 Retention after a break

- About two thirds to three quarters of basic science knowledge is kept after a year, and under half after the next
  (Custers 2010, abstract through a search summary). It is knowledge of facts, not recognition.
- Practice past a criterion helps at one week and the gain "decreased dramatically" by nine weeks (Rohrer et al.
  2005, search summary); the meta-analysis before it found a moderate effect that depends on the delay (Driskell,
  Willis & Copper 1992, search summary).
- Perceptual modules: section 1.3 (most of the gain at 6 to 7 weeks<!-- effort-ok: a retention delay -->; a substantial proportion at a year).
- **For this study** [inferred]: no source gives a level that, once reached, stays. The sources that care about
  lasting skill test it after a delay instead of raising the bar.

## 2. The real log

### 2.1 What was read, and the estimate

The extract of PRs 5 and 6, read again through the Sheets connector (columns B to O, R to W and Y; 7,472 rows with a
device). The engine's state is the core's (`core/ability.js` `stateParts`, `stateStep`), with the model Pierre chose
for the switch-on (2026-12-08 07:39, «Ok pour b»): PR 6's fit, and for the corals the photo memory without its
shrinkage (spread 0.98, every number of the fit times 1.17). Each test player (100 answers or more: 10 for the corals,
9 for the fish; the sea slugs have one, so the measure cannot tell) is replayed from the first row of the extract with
the pooled side fitted on the other players. The tool steps the same parts beside the core's replay to read them, and
the two chances agree on every one of the 4,445 coral and 2,599 fish answers.

**The estimate of a unit for a player**, declared in the tool before the run: the chance the state gives a question on
that unit with a photo never met (the photo part at 0 with its spread), no guess, no lapse, no format part, and the
specimen's species at its unit's mean. The uncertainty left on the player and on the unit's pooled node is folded in
by the state's own formula. Three variants: any species of the unit (the species level's spread folded in), the
hardest tenth of its species, and the same chance from the player's answers on that unit alone, as rule L9 reads a
unit. "Knowing rate" below is the right rate with the guess taken off, (right − g) / (1 − g): the engine holds the
raw success rate near its aim, so it is not a level (rule L12).

**What a bar means on the engine's scale** [model world].

| Bar on a specimen never seen | Corals: above the average player | The same bar on any species | The typical specimen when the hardest tenth of species is at the bar | Fish: above the average player |
| --- | --- | --- | --- | --- |
| 0.80 | +178 points | 0.83 | 0.92 | −32 points |
| 0.90 | +343 points | 0.92 | 0.96 | +109 points |
| 0.95 | +496 points | 0.965 | 0.98 | +239 points |

Points are Elo-style (174 to a logit, the integrator's reading on REE-395 of Pierre's words of 2026-12-08 05:28 on
keeping an Elo-like number). The fish have no level below
the unit, so the two middle columns are the corals' only. The average fish player of the log is already above 0.80 on
a typical unit: the fish units are mostly families.

### 2.2 What the players reach on photos never seen

First sight: the player had never met the observation shown. All [measured]. Players are ranked by their answers.

| Player | Answers | Level, logits (sd) | First-sight answers past the first 100 | Right % | Expected % | Knowing rate % | The same on the harder quarter (answers) | Units answered | Units with the estimate at 0.80, 0.90, 0.95 | Median, highest estimate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Coral P1 | 1,159 | −0.06 (0.27) | 641 | 75.7 | 74.6 | 52.5 | 46.8 (187) | 45 | 0, 0, 0 | 0.51, 0.76 |
| Coral P2 | 791 | 0.25 (0.25) | 475 | 75.6 | 73.2 | 59.1 | 50.1 (121) | 40 | 0, 0, 0 | 0.58, 0.71 |
| Coral P3 | 694 | 1.16 (0.25) | 489 | 80.8 | 77.7 | 69.2 | 66.9 (133) | 45 | 11, 0, 0 | 0.71, 0.89 |
| Coral P4 | 428 | −0.06 (0.28) | 265 | 73.2 | 71.5 | 49.6 | 27.6 (79) | 38 | 0, 0, 0 | 0.49, 0.78 |
| Coral P5 | 379 | 1.67 (0.26) | 261 | 85.8 | 82.5 | 79.3 | 70.7 (100) | 45 | 24, 2, 0 | 0.81, 0.92 |
| Coral P6 to P10 | 164 to 254 | 0.50 to 1.23 | 55 to 137 | 74 to 84 | 74 to 82 | 59 to 74 | 31 to 68 (10 to 31) | 25 to 41 | 1 to 5, 0, 0 | 0.59 to 0.76, 0.81 to 0.89 |
| Fish P1 | 542 | 1.74 (0.37) | 428 | 83.9 | 81.9 | 73.9 | 80.2 (108) | 46 | 26, 10, 0 | 0.84, 0.95 |
| **Fish P2** | 532 | 2.64 (0.43) | 412 | 94.9 | 91.9 | **92.6** | 95.5 (140) | 69 | 64, 48, 7 | 0.93, 0.97 |
| Fish P3 | 448 | 1.73 (0.40) | 328 | 89.3 | 86.6 | 84.1 | 82.3 (94) | 71 | 42, 7, 0 | 0.82, 0.95 |
| Fish P4, P5, P7, P9 | 157 to 197 | 0.45 to 0.95 | 55 to 93 | 75 to 81 | 75 to 79 | 57 to 70 | 56 to 74 (5 to 24) | 22 to 36 | 2 to 8, 0, 0 | 0.55 to 0.66, 0.82 to 0.88 |
| **Fish P6** | 184 | 2.56 (0.45) | 84 | 91.7 | 91.6 | **89.3** | 96.9 (43) | 70 | 60, 38, 3 | 0.91, 0.96 |
| **Fish P8** | 172 | 2.92 (0.44) | 70 | 97.1 | 91.7 | **96.2** | 100 (28) | 33 | 30, 22, 8 | 0.92, 0.97 |

- **Fish** [measured]: three players name photos never seen at 89 to 96% without the guess (91 to 94% over all their
  first-sight answers), and at 95% or more on the harder quarter. They hold an estimate of 0.90 on 54 to 70% of
  their units and of 0.95 on 4 to 24%. They are the response-time study's three players who "never miss".
- **Corals** [measured]: the best player knows 79% and holds an estimate of 0.90 on 2 units of 45. The player with
  the most answers (1,159) knows 53%: answers played are not a level. Over the ten players the knowing rate on first
  sight is 62% past the first 100 answers (2,592 answers).
- **Who is an expert** the log cannot say: this study does not read names, and no column says who has field
  experience. The highest levels stand in for them.

**The estimate against what happened, on first sight** [measured].

| The unit's estimate before the answer | Corals: answers, players | Right % | Expected % | Knowing rate % (expected) | Fish: answers, players | Right % | Expected % | Knowing rate % (expected) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Under 0.60 | 1,812, 9 | 74.3 | 71.9 | 52.8 (48.8) | 530, 6 | 74.5 | 70.7 | 53.4 (46.3) |
| 0.60 to 0.80 | 1,450, 10 | 81.0 | 79.7 | 71.3 (69.1) | 718, 9 | 82.7 | 80.8 | 73.6 (70.8) |
| 0.80 to 0.90 | 282, 6 | 90.4 | 88.3 | 86.9 (84.1) | 691, 7 | 91.9 | 89.5 | 88.5 (85.4) |
| 0.90 to 0.95 | 17, 1 | 100 | 91.9 | 100 (89.4) | 497, 5 | 96.2 | 94.2 | 94.8 (92.4) |
| 0.95 and over | none | | | | 86, 4 | 96.5 | 96.7 | 95.3 (95.8) |

The state is a little cautious everywhere (right minus expected +1.9 points on the corals, 8 of 10 players,
p = 0.008; +2.3 on the fish, 8 of 9, p = 0.008) and shows no optimism at the top on the fish. On the corals the top
is one player's 17 answers: **the log cannot judge the corals' estimate at 0.90 or above.**

**Harder photos** [measured]. "Harder" is the quarter of a subject's answers whose photo the game rated hardest for
its unit (the logged photo difficulty less the unit's); the state does not read that rating.

| Past the first 100 answers, first sight | Corals: harder quarter | The others | Each player's difference | Fish: harder quarter | The others | Each player's difference |
| --- | --- | --- | --- | --- | --- | --- |
| Answers, players | 727, 10 | 1,865, 10 | 10 | 465, 7 | 1,171, 9 | 7 |
| Knowing rate % | 52.1 | 65.4 | −19.1 points [−30.6, −7.7], 9 of 10 lower, p = 0.004 | 86.7 | 78.2 | +5.1 [−0.6, +10.8], 5 of 7 higher, p = 0.06 |
| Right minus expected, points | −5.9 | +5.1 | −11.0 [−18.6, −3.5], 9 of 10 lower, p = 0.008 | +2.1 | +1.3 | +0.1 [−5.0, +5.1], p = 0.98 |

- **Corals**: on a harder photo each player is 11 points below what the state expects. The state has no part for a
  photo's own difficulty (PR 5 switched every photo tag off), so its estimate is of an average photo of the unit.
  The photos judged poorest are too few to read (59 answers, 2 players).
- **Fish**: no gap. The harder photos go to the stronger players, which is why the knowing rate is higher there; the
  prediction holds either way. Photos of judged ease 1 or 2: 227 answers, 5 players, knowing rate 88.4% (expected
  86.2%).

### 2.3 After a break

Right minus expected in a player's first ten answers after a break, against their answers deeper in a visit; then by
the time since their last answer on the unit (three earlier answers on it or more). All [measured].

| | Corals: answers, players | Right minus expected | Against the base, each player | Fish: answers, players | Right minus expected |
| --- | --- | --- | --- | --- | --- |
| Deeper in a visit (the base) | 4,197, 10 | +2.3 | | 2,460, 9 | +2.5 |
| After 30 minutes to a day<!-- effort-ok: a break in play --> | 134, 6 | −3.9 | −5.4 [−19.3, +8.5], 1 of 6 higher, p = 0.38 | 80, 4 | −0.8 |
| After 1 to 7 days<!-- effort-ok: a break in play --> | 94, 7 | +3.7 | +2.6 [−7.4, +12.6], 5 of 7 higher, p = 0.52 | 10, 1 | +15.8 |
| After 7 days or more<!-- effort-ok: a break in play --> | 20, 2 | +2.1 | 2 players | 19, 1 | +0.5 |
| Last answer on the unit under an hour ago (the base) | 2,977, 10 | +2.6 | | 1,381, 9 | +2.6 |
| A day to 7 days ago<!-- effort-ok: a break in play --> | 143, 6 | +5.5 | +3.2 [−7.3, +13.8], p = 0.47 | 47, 1 | −0.8 |
| 7 days ago or more<!-- effort-ok: a break in play --> | 63, 2 | +3.6 | 2 players | 42, 2 | +4.8 |
| 100 answers of the player ago or more | 182, 4 | −1.8 | −8.7, 4 players | 84, 3 | +2.5 |

- **The measure cannot tell.** No drop after a break is visible, and none is ruled out: the intervals span about ten
  points either way and the long breaks come from one or two players. The recall the game logged for these answers
  is 0.95 to 1.
- The one reading on units already rated 0.90 or more: 17 fish answers a day or more after the last one on the unit,
  from one player, right 94.1% (expected 92.8%). No coral answer.
- Rule L1's answer clock: after 100 of the player's own answers away from a unit, 4 coral players are 8.7 points
  lower than just after an answer on it. Four players are under the gate of five; it is the direction to watch.

### 2.4 The rules, on the log

A rule awards a player's unit at the first of their answers on it before which it holds. "P" reads the estimate, "O"
the same from the unit's own answers, "C" asks a certainty: C90@90 is "90% sure the chance is at least 0.90". All
[measured]; 391 coral and 398 fish player-units.

| Rule | Corals: units awarded in the extract (players) | Holding at its end | Fish: units awarded (players) | Own answers on the unit at the award: quartiles | Holding at the end (players) | Later first-sight answers on awarded units: answers, players | Right % | Knowing rate % (expected) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P80, the aim | 66 (9) | 46 | 290 (9) | 0, 0, 1 | 240 (9) | 1,558, 8 | 91.6 | 87.1 (84.6) |
| **P90** | 2 (1) | 2 | 159 (7) | **0, 0, 2** | 125 (5) | 694, 6 | 95.4 | 93.4 (91.6) |
| P95 | 0 | 0 | 29 (4) | 0, 2, 4 | 18 (3) | 117, 4 | 94.9 | 92.6 (95.0) |
| O80 | 39 (9) | 32 | 235 (9) | 0, 1, 2 | 202 (9) | 1,337, 9 | 91.2 | 86.3 (82.8) |
| **O90** | 0 | 0 | 48 (9) | 4, 6, 7 | 49 (9) | 182, 6 | 94.5 | 91.9 (90.4) |
| O95 | 0 | 0 | 0 | | 0 | | | |
| **C90@90** | 0 | 0 | 29 (4) | 0, 3, 4 | 17 (3) | 119, 4 | 95.0 | 92.7 (95.0) |
| C95@90 | 0 | 0 | 6 (4) | 0, 4, 7 | 7 (3) | 17 | 94.1 | 92.2 (96.6) |
| C90@95 | 0 | 0 | 1 (1) | 5 | 1 (1) | 4 | 100 | |
| C95@95 | 0 | 0 | 0 | | 0 | | | |
| The hardest tenth at 0.90 | 0 | 0 | no level below the unit | | | | | |

- **Who would pass today.** At 0.90 with a certainty: 17 fish units of 398, from 3 of the 9 players, and no coral
  unit. At 0.90 on the estimate alone: 125 fish units from 5 players, and 2 coral units from one player. At 0.95 with
  a certainty: one fish unit.
- **A bar on the estimate awards units never answered.** Half of the 159 fish units P90 awards are awarded before the
  player's first answer on the unit: a strong level predicts the unit. Rule L7 says "Learned" is "still earned unit by
  unit"; this reading is not that.
- **From the unit's own answers** the fish reach 0.90 after about six right answers on the unit, and every one of the
  nine players has such a unit: it behaves like a run of right answers. No coral unit reaches it.
- **Were the awards right?** On the fish, later first-sight answers on awarded units are at the bar for P90 and O90
  (knowing rate 93% and 92%) and a little under the state's own expectation for the stricter rules (93% against 95%
  on about 118 answers, 6 misses: within what 118 answers can show).
- **False and missed awards, unit by unit: the log cannot tell.** Only 32 fish and 83 coral player-units have five
  first-sight answers or more after the unit's tenth. Five answers all right happen by chance to a player at 0.80 one
  time in three. For P90 on the fish: 4 such units were awarded by then (3 held, 1 did not), 28 were not (9 held).

### 2.5 The rules, in the model's own world

How many answers on a unit, and how often a rule awards a player who is under the bar [model world]. The world: a
player whose level is settled and gives a known chance q on a typical specimen never seen; a unit of average
difficulty which they know as their level says; questions with the guess rates and formats of the subject's log, on
specimens drawn from the unit; 2,000 players per q, 200 answers on the unit at most. The share awarded within 20, 50
and 200 answers on the unit; "at once" is before the first.

| Rule | Corals, a player truly at 0.85 | at 0.90 | at 0.95 | at 0.98 | Fish, a player truly at 0.85 | at 0.90 | at 0.95 | at 0.98 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P90 | 0, 7, 13% | 49, 61, 78% | at once | at once | **22, 42, 68%** | 66, 84, 98% | at once | at once |
| P95 | 0 | 0, 0, 1% | 0, 29, 47% | at once | 0, 1, 2% | 0, 8, 21% | 39, 64, 90% | at once |
| O90 | 0, 1, 3% | 0, 4, 15% | 0, 8, 64% | 0, 11, 97% | **30, 46, 55%** | 47, 67, 86% | 62, 88, 100% | 81, 94, 100% |
| **C90@90** | 0, 0, 0% | 0, 0, 3% | **58, 67, 85%** | at once | 0, 1, 3% | 0, 10, 34% | **44, 67, 96%** | at once |
| C95@90 | 0 | 0, 0, 1% | 0, 24, 49% | at once | 0, 0, 1% | 0, 0, 11% | 0, 27, 75% | 99% within 10 answers |
| C90@95 | 0 | 0 | 0, 0, 1% | 83, 84, 91% | 0 | 0 | 0, 0, 21% | 0, 68, 92% |
| C95@95 | 0 | 0 | 0 | 0, 1, 47% | 0 | 0 | 0, 0, 4% | 0, 0, 62% |

- **A bar on the estimate alone is lax just under the bar.** A fish player truly at 0.85 gets a unit at P90 two times
  in three if they answer it long enough; a player at 0.80, one time in four (23% within 200). This is the early
  award Pelánek describes for a threshold that mixes degree and certainty.
- **The unit's own answers alone** are lax on the fish (a player at 0.80 passes O90 one time in three; at 0.70, one in
  six) and very slow on the corals (a player at 0.95: a median of 146 answers on the unit). A coral answer carries
  less: the guess, the photo memory's spread and the species all blur it.
- **90% sure of 0.90** awards a player at 0.95 after a median of 17 answers on the unit (corals) or 21 (fish), a
  player at 0.90 seldom, a player at 0.85 fewer than 4 times in 100. In effect "learned at 0.90, with certainty" means
  being about 0.95: Pierre's «au moins à 90 voire 95%» as one rule.
- **90% sure of 0.95** awards a player at 0.98 (a median of 13 answers on the corals, 29 on the fish) and almost
  nobody at 0.95.
- **A player at 0.98 passes the 0.90 rules before any answer on the unit**, certainty or not: for a player that
  strong the model is 90% sure of any average unit.
- **What the certainty still lacks is mostly the pooled side.** A fish unit's pooled node has a median standard
  deviation of 0.70 logits and a coral's 0.44. More answers from everyone shrink it; one player's cannot much.

## 3. Options

Three things are to be chosen: the bar, how sure, and what "unseen and degraded but identifiable" reads. Then two
side questions: a break, and time. Each option says how it translates into the engine's estimate, what it costs and
what it means for players.

### 3.1 The bar

| Option | In the engine's estimate | Sources | Players |
| --- | --- | --- | --- |
| 0.80 | The game's aim | Classroom mastery, the low end (80 to 90%) | Ruled out by Pierre, 2026-12-08: «80% c'est pas appris» |
| **0.90** | The chance on a specimen never seen at 0.90: +343 points above the average coral player, +109 for the fish | REEF's "Expert Surveyor" and Reef Check's test (90%); the top of classroom mastery; what trained people reach on hard taxa (84 to 95%) | Fish: the three strongest players hold it on more than half their units. Corals: 2 units of one player; the best player knows 79% of first-sight photos |
| 0.95 | +496 points (corals), +239 (fish) | REEF's top level (95% and 50 surveys); the ultimate exam (150 questions, at most 7 misses; Pierre, 2026-11-26: «Ok. A ré-évaluer lorsqu'on aura déjà quelques personnes qui l'auront passé.») | Fish: 18 units of 398, 3 players. Corals: none, and no player near |
| Above 0.95 | | No source asks it of a trained observer; expert repeatability on hard taxa is lower | |

### 3.2 How sure

| Option | Rule | Numbers Pierre declares | Cost, and what players meet |
| --- | --- | --- | --- |
| **(P) The estimate alone**, its uncertainty folded in | Chance ≥ bar | One | The simplest, and the closest to «émerger du modèle». Awards units never answered, and players a little under the bar if they play a unit long enough (fish at 0.85: 42% within 50 answers) |
| **(O) The unit's own answers alone** | The same chance from the answers on the unit | One | Rule L9's "own answers on that unit only". About six right answers on a fish unit, so partly luck; out of reach on the corals (about 150 answers for a player at 0.95) |
| **(C) A stated certainty** | P(chance ≥ bar) ≥ certainty | Two, or one if the certainty is the bar ("90% sure of 0.90") | Pelánek's two thresholds. Few awards under the bar (under 4% at 0.85). About 20 answers on the unit for a player at 0.95. A very strong player still passes units never answered. At 0.95 it asks about 0.98 |
| **(E) The estimate opens, a check awards** | (P) or (C) opens a silent check on photos never seen; the check awards | The estimate's, and the check's size | What Pierre took as the target for the path (question 7, 2026-12-08 05:40: «oui, ce que tu proposes, c'est ce que j'aimerais qu'on ait in fine»; recorded on REE-395 as "the prediction opens, the proof awards"). Applying it to "learned" is this note's proposal. Every unit is earned on the player's own answers. The check's size is a number; today's is rule L9's (5 questions, all right) |

Under today's check a player truly at 0.90 passes one run of five 59 times in 100, and one at 0.95, 77 times (study
S6's arithmetic). With (C) opening it, the players who reach the check are mostly at 0.95 or more.

### 3.3 "Unseen and degraded but identifiable"

| Option | In the engine's estimate | Cost |
| --- | --- | --- |
| (a) Unseen | The photo part at 0 with its spread: every figure of section 2 | "Degraded" is not read at all |
| **(b) Unseen, any species of the unit** | (a) with the species level's spread folded in: a 0.90 bar then asks 0.92 on the typical specimen, 0.95 asks 0.965 | Corals only: the fish have no level below the unit yet, so (b) is (a) for them |
| (c) The hardest tenth of the unit's species at the bar | A 0.90 bar asks 0.96 on the typical specimen, 0.95 asks 0.98 | No coral unit holds it; in the model's world a coral player at 0.95 gets it 9 times in 100 |
| (d) A band of photo conditions in the estimate | Needs a part of the state for a photo's own difficulty or conditions | Not possible today: PR 5 switched the photo tags off, and section 2.2 shows the corals' harder quarter 11 points under the estimate |
| **(e) Through the check's sample** | The check of 3.2 (E) draws its photos over the unit's species and conditions, among photos that can be identified | What Pierre decided for poor conditions (question 5, 2026-12-08 05:40: «je vais suivre la recommandation A»; recorded on REE-395: the descriptors say which conditions the measure and the exam must cover, the stock per node counted first) |

### 3.4 After a break

Rule L1: time never decays progress or mastery; someone "should be able to master everything in a few hours"<!-- effort-ok: rule L1's words -->. The
outcome REE-407 states reads the estimate "after a break". The literature tests lasting skill after a delay and finds
gains above a criterion fade (section 1.5). The log cannot tell (section 2.3).

- (a) **Nothing more**: the mark is awarded when the rule holds and kept by today's keep rule. Costs nothing; a
  player can earn everything in one sitting; nothing says the level lasts.
- (b) **Evidence from two visits**: the award needs the rule to hold on a visit after the one where the unit's first
  answers came (the species' boxes already ask right answers on two days). It is the synthesis's recommendation for
  its question 5. Cost: no unit is learned in one sitting, which bends rule L1's sentence, so it is Pierre's.
- (c) **The estimate at a horizon**: multiply the chance by the recall the engine expects after a set time. It needs
  a horizon, a number nobody has a source for.

### 3.5 Should "learned" ask for time?

- **The evidence** (the response-time study, #1836, sections 2.3 to 2.5): a slow answer is more often wrong than
  predicted, for every player (about 8 points for an answer twice as slow). Once the answer's outcome is known, its
  seconds do not predict the next answers better, in either subject. On units a player has never missed, their time
  is a stable trait; whether it says how well they know the unit is not shown (corals −8 points per log unit of time
  on later misses, 7 of 10 players, p = 0.078; the fish show nothing).
- **The literature**: the perceptual-learning modules do ask for speed (three right in a row, each within 10 to 15
  seconds), and expertise shows as speed (section 1.3). Their limits are generous and hand-set.
- **Pierre's view, not a decision** (REE-406, 2026-12-08), asked whether a right but very slow answer could one day
  lower the level: «Je suis pas sûr. Pour moi, le temps des réponses informe surtout sur la difficulté (générale ou
  pour le joueur), mais une question juste reste une question juste, sauf si on est dans un mode time attack». He has
  not yet answered whether "learned" should ask for time.
- **This note's reading** [inferred]: not now. The log does not show that time adds knowledge once right and wrong
  are known; a time limit would be a hand-set number per unit and per format; rule L8 keeps speed formats apart; and
  his own view is that a right answer stays a right answer. If the response-time link to the ability later passes its
  acceptance test, time enters the estimate itself, and "learned" then reads it with no rule of its own.

### 3.6 Recommendation

[inferred]; Pierre decides.

1. **The bar: 0.90** on the engine's chance that the player names a specimen never seen of the unit, any species of
   it (3.3 (b)). It is where the reef programmes put an expert, and what the strongest fish players of the log reach.
   0.95 stays what the ultimate exam asks of a whole subject.
2. **How sure: as sure as the bar** (3.2 (C), "90% sure of 0.90"), so "learned" is one number. In the model's world
   this is the rule that separates a player at 0.95 from one at 0.85, and it reads his «au moins à 90 voire 95%» as it
   stands: sure of 90 means about 95.
3. **Earned on the unit: the estimate opens a silent check on photos never seen, and the check awards** (3.2 (E)),
   with today's size until real passes can judge it. It keeps rule L7's "earned unit by unit" and rule L9's "no
   milestone that a player can pass by luck or in a few questions", and it is the only place "degraded" can be read
   today (3.3 (e)).
4. **Degraded**: in the check's sample now; in the estimate when a part for a photo's conditions passes PR 5's
   acceptance test. The corals' gap of 11 points on harder photos is the case for building that part.
5. **A break**: two visits (3.4 (b)) if Pierre accepts what it does to rule L1's "a few hours"<!-- effort-ok: rule L1's words -->; otherwise (a).
6. **Time**: no condition.

**What it means for players** [inferred]. "Learned" becomes rarer than a bar at 80% would make it, and no rarer than
today's exam makes it: the log holds 3 coral and 20 fish exam answers in all. Corals: nobody would hold a unit at the
recommended rule today. Fish: 17 units, 3 players. The first units come when a player's level passes about 0.95 on
units they have answered about twenty times. Nothing changes for players until Pierre decides and the state is on.

## 4. Every number, by class

| Class | Numbers |
| --- | --- |
| **Follow from the model** | The chance on a photo never met (the photo part at 0 with its spread), no guess, no lapse. The fold of the uncertainty into the chance. What counts as still unknown (the player's parts and the unit's node) and what does not (the spread of a photo never met, of a species). The level a bar asks, and the same bar on any species or on the hardest tenth. With a certainty: the answers needed, which follow from the bar |
| **Estimated with shrinkage** (the fits of PRs 5 and 6 and of the photo memory) | The pooled mean of a subject, the spreads of a player's level and of a unit, each unit's and species' node with its variance, the species level's spread (corals 0.99 on the switch-on scale), the photo memory's spread (corals 0.98, without its shrinkage by Pierre's choice), the two process noises |
| **Pierre's choice** | The bar. The certainty, or that it equals the bar. Whether a unit can be learned with no answer of the player's on it. The size of the check while it stays (rule L9's 5, all right). Which species and conditions the check covers. Two visits or not. Time or not |
| **Conventions of this study, flagged** | The hardest tenth (1.28 spreads) as the reading of "degraded" in option 3.3 (c). The harder quarter of photos in section 2.2. Ten answers for a player to inform a cell, five players for a test (rule L11's gate). The first 100 answers left out as a cold start (PR 6's). The world of section 2.5: 2,000 players, 200 answers, a unit of average difficulty |
| **Sourced, not ours** | 90% and 95% (REEF; Reef Check). 0.95 as a certainty (knowledge tracing). 80 to 90% (classroom mastery) |

**What stays a hypothesis.**

- That a chance read with no guess and no format part is the right reading of «reconnaître». The log's typed answers
  are 33 on the corals and 95 on the fish: too few to compare a typed chance with it.
- That the estimate is honest at 0.90 and above on the corals. The fish support it; the corals have 17 answers.
- That a level holds after a break. Rule L1 assumes it for the mark; the log cannot test it.
- That the three strongest fish devices are experts. No column says so.
- That "any species of the unit" covers "degraded". It covers atypical species, not poor light or a small animal.
- That the model's own world describes real players: it has no learning during the answers, no burst after new units
  and no photo difficulty, three things the log shows.
- That 0.90 is the same demand in every subject. A fish unit is mostly a family and a coral unit a genus; the same
  bar is 109 points above the average fish player and 343 above the average coral player.

## 5. For Pierre

The integrator carries these to Linear's Decisions. Recommendations are this note's [inferred].

1. **The bar: 0.90 or 0.95**, on the engine's chance for a specimen never seen? Recommended: 0.90. At 0.95 with a
   certainty a player must be at about 0.98, and one fish unit holds it today.
2. **How sure?** (P) the estimate alone, (C) a certainty you set, or (C) with the certainty equal to the bar, one
   number. Recommended: equal to the bar.
3. **May a unit be learned with no answer of the player's own on it?** The estimate predicts a strong player's
   units before they answer them. Recommended: no; the estimate opens a silent check on photos never seen and the
   check awards, the form you took as the target for the path.
4. **"Degraded" today**: read through the check's sample over species and conditions, and in the estimate once the
   state has a part for a photo's conditions? Recommended: yes, and build that part (the corals' 11 points).
5. **A break**: must the rule hold on a second visit before the award? Recommended: yes; it changes rule L1's "master
   everything in a few hours"<!-- effort-ok: rule L1's words --> for the mark only, so it is yours.
6. **Time**: should "learned" ask for a response time, as the perceptual-learning modules do? Recommended: no.

## 6. Limits, and what was not verified

- **Few players**: 10 coral and 9 fish test players, and the top of each subject is one to three of them. Every
  reading at 0.90 and above on the corals is one player.
- **The device is not the player**, and the 4,266 answers before the Device column are not read: each replay starts
  cold at row 4268, so early estimates are lower than the player's true state.
- **The two noises and the memory's numbers** are those estimated on every player
  (`tools/studies/ree395/photo-memory/state.json`), the test player included; PR 6 found the noises change nothing
  measurable.
- **The pooled side moves with the test player's own answers** in the replay, as in PR 6's. On a device it stays as
  served, so a certainty there has a floor set by the pooled nodes until a refit.
- **Adaptive selection**: the app asks near its aim, and harder photos go to stronger players. Right minus expected
  and the knowing rate are read, never the raw success rate alone.
- **The knowing rate assumes** a player who does not know picks among the plausible names at random.
- **The model's world** is one scenario (a settled level, a unit known as the level says). A unit the player knows
  worse than their level was not simulated.
- **Literature**: several sources are read only as abstracts or search summaries, each marked. Bloom (1968), Corbett
  & Anderson (1995), the AIMS and NOAA procedures and ReefCloud's own documentation were not read. Nothing was found
  on nudibranch identification error rates.
- One clock per run (rule L11's cap): the folds took about 250 seconds of compute and the tool 5; no second run on
  other rows was made.

Reproduce: `tools/studies/ree395/learned/README.md`.

## References

- Austen, G. E., Bindemann, M., Griffiths, R. A. & Roberts, D. L. (2016). Species identification by experts and
  non-experts: comparing images from field guides. *Scientific Reports* 6, 33634.
- Beijbom, O. et al. (2015). Towards automated annotation of benthic survey images: variability of human experts and
  operational modes of automation. *PLoS ONE* 10(7), e0130312.
- Biederman, I. & Shiffrar, M. M. (1987). Sexing day-old chicks. *Journal of Experimental Psychology: Learning,
  Memory, and Cognition* 13(4), 640-645.
- Bloom, B. S. (1968). Learning for mastery. *Evaluation Comment* 1(2). Not read.
- Corbett, A. T. & Anderson, J. R. (1995). Knowledge tracing: modeling the acquisition of procedural knowledge. *User
  Modeling and User-Adapted Interaction* 4, 253-278. Not read.
- Culverhouse, P. F., Williams, R., Reguera, B., Herry, V. & González-Gil, S. (2003). Do experts make mistakes? A
  comparison of human and machine identification of dinoflagellates. *Marine Ecology Progress Series* 247, 17-25.
- Custers, E. J. F. M. (2010). Long-term retention of basic science knowledge: a review study. *Advances in Health
  Sciences Education* 15, 109-128.
- Driskell, J. E., Willis, R. P. & Copper, C. (1992). Effect of overlearning on retention. *Journal of Applied
  Psychology* 77, 615-622.
- Guskey, T. R. (2010). Lessons of mastery learning. *Educational Leadership* 68(2).
- iNaturalist (2024). Posts on its observation accuracy experiments (inaturalist.org/blog).
- Käser, T., Klingler, S. & Gross, M. (2016). When to stop? Towards universal instructional policies. *LAK '16*,
  289-298.
- Kellman, P. J. & Krasne, S. (2018). Accelerating expertise: perceptual and adaptive learning technology in medical
  learning. *Medical Teacher* 40(8), 797-802.
- Krasne, S., Hillman, J. D., Kellman, P. J. & Drake, T. A. (2013). Applying perceptual and adaptive learning
  techniques for teaching introductory histopathology. *Journal of Pathology Informatics* 4, 34.
- Kulik, C.-L. C., Kulik, J. A. & Bangert-Drowns, R. L. (1990). Effectiveness of mastery learning programs: a
  meta-analysis. *Review of Educational Research* 60(2), 265-299.
- Matayoshi, J., Cosyn, E. & Uzun, H. Using a randomized experiment to compare mastery learning thresholds. *Journal
  of Educational Data Mining*.
- Pelánek, R. (2018). Conceptual issues in mastery criteria: differentiating uncertainty and degrees of knowledge.
  *Artificial Intelligence in Education (AIED 2018)*.
- Pelánek, R. & Řihák, J. (2017). Experimental analysis of mastery learning criteria. *UMAP '17*, 156-163.
- Reef Check. EcoDiver course requirements (reefcheck.org, tropical program, courses), read 2026-12-08.
- REEF. Experience levels of the Volunteer Fish Survey Project (reef.org), read 2026-12-08.
- Rohrer, D., Taylor, K., Pashler, H., Wixted, J. T. & Cepeda, N. J. (2005). The effect of overlearning on long-term
  retention. *Applied Cognitive Psychology* 19, 361-374.
- Swanson, A., Kosmala, M., Lintott, C. & Packer, C. (2016). A generalized approach for producing, quantifying, and
  validating citizen science data from wildlife images. *Conservation Biology* 30(3), 520-531.
- Tanaka, J. W. & Taylor, M. (1991). Object categories and expertise: is the basic level in the eye of the beholder?
  *Cognitive Psychology* 23, 457-482.
- Williams, I. D., Walsh, W. J., Tissot, B. N. & Hallacher, L. E. (2006). Impact of observers' experience level on
  counts of fishes in underwater visual surveys. *Marine Ecology Progress Series* 310, 185-191.
- Zhang, J., Vanacore, K., Baker, R. S., Ch, N., Mills, C. & Henkel, O. (2025). How much mastery is enough mastery?
  The relationship between mastery in a lesson and the performance on the subsequent lesson. *EDM 2025*.
- In this repository: [survey C](2026-12-04-engine-meta-c-systems.md); study S6 and the synthesis (branches
  `claude/ree-395-s6-path`, `claude/ree-395-synthesis`); [PR 5's fit](2026-12-07-engine-rewrite-pr5-fit.md); [PR 6's
  state and the photo memory](2026-12-08-engine-rewrite-pr6-state.md); the ultimate exam's
  [decision](../decisions/2026-12-03-ultimate-exam-app.md).
