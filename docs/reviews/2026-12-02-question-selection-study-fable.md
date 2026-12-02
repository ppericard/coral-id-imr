# How the engine chooses each question: selection by reachable success against the target (design study, 2026-12-02, Fable)

**Status: a read-only design study for REE-374 (docs only).** It changes no code, no sheet tab and no rule, and it
decides nothing: Pierre's choices are in section 12. Written on 2026-12-02 (Manila morning) against `origin/main` at
`99d8ec39` and the sync sheet's Answers tab as read at about 06:30 Manila. An independent study of the same question
is being written in parallel; this one was written without reading it or anything about it.

**Labels (rule W11).** [measured]: read on the real answer log today (section 2 says how). [code]: read in the code or
its history at `99d8ec39`. [cited]: a published source: "read today" when the paper's own text was opened and read,
"summary" when only its abstract or a search tool's summary of it was read today, "not re-read" when cited from the
standard reference. [inference]: this study's own reasoning. Players are pseudonyms (rule D2): P1, P2 and P3 are the
three players who started corals on 2026-12-01 (REE-191's labels); E1 to E15 are the earlier coral players, in the
order of their first coral answer.

## 1. The summary (two minutes)

### 1.1 The diagnosis

Pierre's sentence is right in direction, and the log moves where the weight of the problem sits.

1. **The engine holds the target one question at a time, and only with the photo.** The unit is drawn first, almost
   blind to the success it can give. The photo is then aimed so that this one question meets the aim [code]. When the
   player's ability on the unit is under its easiest photo, the photo has nothing left to give, the question goes out
   under the aim, and nothing anywhere makes up for it. Where a unit's ability is under −0.75, the photo asked sits
   1.45 logits above the ability on average and the answers are right 67% of the time (153 answers, 9 players)
   [measured]. No part of the engine looks at the realised rate against the aim and steers the next questions.
2. **The unit draw does lean on the weakest units, but by very little.** `drawW = 1 − x·c` gives the weaker half of a
   player's units 2 to 4 points more of the draw than a uniform draw would, on the players' real states; what was asked
   agrees (+1 to +4 points on the weakest quarter) [code on real states, measured]. The lean has been there since the
   first commit, and the formula was stronger before 2026-11-03 [code]. Removing the lean alone would change almost
   nothing. The defect is what is missing: a term for the success the unit can give now.
3. **The path that really presses where it hurts is the "Again".** Every mix-up queues a 2-choice question on the same
   pair, two questions later, whatever its chance [code]. Agains are 9 to 31% of a player's answers, about one in
   five. On units with an ability under 0 they are right 67% of the time. For P1 they were 24% of the answers, at 54%
   right; outside them P1 was at 78% [measured].
4. **The engine's own prediction is good on average and was wrong for P1.** With the format offset added back, the
   predicted chance matches the realised rate band by band over 2,219 answers. For P1 it was 8 points too high (0.80
   predicted, 0.72 right) [measured, one player]. So choosing questions by their predicted chance is workable, and it
   needs a correction from what the player really does.
5. **It is not new, and the cohort cannot say more.** Five of the 13 players with 100 coral answers or more had a
   50-answer stretch at 66% or under in their first 200 answers, under every version of the draw [measured]. What is
   particular to P1 is a slide with no recovery over 200 answers. The three new players are also the first to start
   corals on the engine as it has stood since 2026-11-06, when the format offset entered the photo's aim [code]. One
   sliding player among three cannot separate "the engine changed" from "a true beginner" (section 5).

### 1.2 The recommended design

Keep one engine and the aim as decided (85% to 75% by level). Change what is selected, in four pieces (A to D) that
can ship one at a time behind one switch, then a fifth (E) later:

- **A. The unit draw reads reach.** A unit weighs by how well the best question it can show now (its nearest photo, in
  the format the engine would ask) matches the target success, times a mild lift for units with few answers. A unit
  with no question near the target fades, continuously, whether it is too hard for the player or too easy. It returns
  by itself when the player's level rises, when its photos have been seen, or when the target moves. This replaces
  "weighs what the player does not know".
- **B. A closed loop on the realised rate.** The player's recent success against the aim moves the target for the next
  questions, both ways: easier after a bad stretch, harder after a run of easy wins. The opening hold already is such a
  loop, one way, reading the model's own expectation without the format offset. It becomes the loop, reads the aim,
  and every question counts in it (Agains, duels, exam and comeback questions included).
- **C. The contrast questions follow the same rule.** An Again or a duel is asked when it is within reach of the
  target. Otherwise its pair waits in the queue and comes back when it is.
- **D. One predicted chance everywhere.** The selection, the loop and the admin read the engine's full prediction, with
  the format offset. The logged `e` stays as it is for the format fit.
- **E. Later, with REE-362: the format is chosen the same way.** Among the formats available, the one that brings the
  question nearest the target, given the unit and its photos.

**What this does to the degenerate mix.** The selection scores each question's own distance from the target. A sure
win and a sure loss both score near zero, so an 80/20 mix of them cannot be chosen. The average holds because each
question is near the target and the loop moves the target, not because extremes are averaged.

**What it would have done for P1, honestly.** Hindsight arithmetic on P1's 203 answers: asking the five weakest units
half as often gives about 76% instead of 72%, and P1 was at 78% outside the Agains. So A and C reach perhaps half of
the gap to the aim. The rest depends on the loop slowing new cards and easing questions sooner, which the log cannot
replay [inference from measured counts].

### 1.3 Where each piece comes from

| Piece | Status | Built on |
| --- | --- | --- |
| A. Choose the unit by the closeness of its predicted success to the target | **Adapted** | Papoušek, Pelánek & Stanislav 2014 §5.2 and Pelánek et al. 2017 §6.2: the target item is scored by `S_prob(P_est, P_target)`, with time since last asked and number of answers. Klinkenberg et al. 2011: items sampled around a target success probability. Eggen & Verschoor 2006: adaptive tests aimed at a success probability above 50% |
| A. A unit's chance read as a range (its easiest to its hardest question) | **New**, small | No source found: in the systems cited an item has one probability. Here a unit has many photos, so its chance is the best one it can offer. It reuses the photo draw's own targeting weight (LEARNING.md "What a question shows"; REE-245) |
| A. The lift for units with few answers | **Taken** | Papoušek et al. 2014: `S_count = 1/√(1 + n)`. The engine's `c = m / (m + ELO.n)` plays this part today |
| B. The target moves with the recent success rate | **Combination** | Papoušek & Pelánek 2015 §2.2: the target is modified from the success rate on the last ten questions, which «indirectly correct[s] a potential estimation bias». The engine's opening hold, a CUSUM (Page 1954), already in `model.js` |
| C. A missed pair comes back after a delay, paced by performance | **Adapted** | Mettler & Kellman 2014 and Mettler, Massey & Kellman 2016 (ARTS): missed items and categories return after an enforced delay, by a priority score. Combined with A's reach |
| C, option: re-show the comparison instead of re-asking a pair out of reach | **Adapted** | Bloom 1968 (corrective instruction after a failed check). Beck & Gong 2013 (wheel-spinning: more practice does not help a learner who is not getting there) |
| D. One predicted chance for every reader | **Reef ID's own** | A consistency fix inside the engine. No outside source needed |
| E. Choose the format so the question lands on the target | **Adapted** | Papoušek et al. 2014 §5.3 "Choosing options": the number of options is set so that `P_success` is close to `P_target`, an open question when even that is too easy. Pelánek et al. 2017 §6.4.1 measured that this step is the one that helps learning |
| No sure wins, no sure losses | **Taken** | `S_prob`'s normalisation (both ends score low). Wilson et al. 2019 (one optimal error rate, 15.87%, for their class of learners). Item information in test theory, zero at both ends (Birnbaum 1968; Lord 1980) |

### 1.4 The main alternatives and their costs

| Alternative | What it gives | What it costs |
| --- | --- | --- |
| REE-373 alone (set aside a unit with no photo in reach) | The lower half of piece A, soon | A threshold where Pierre prefers continuous rules. It leaves the Agains, the loop and the too-easy side untouched. Hindsight on P1: a few points |
| One joint choice over every (unit, photo, format) candidate, as adaptive tests assemble a test under constraints (Stocking & Swanson 1993; van der Linden 2005) | The most literal "whole question space" | A score for thousands of photos at each answer on a phone. Exposure control to add, as those tests need it. Tighter selection inflates Elo ratings' variance (Bolsinova et al. 2025) |
| Units chosen by measured learning progress, a bandit (Clement et al. 2015, ZPDES) | Follows where the player is improving, needs no difficulty estimates | A new state per unit and many answers per unit before progress can be told from noise. A second selection logic beside the Elo |
| A fixed ratio of known to unknown items (incremental rehearsal, about nine known for one unknown: Burns 2005) | Simple, documented, a high success rate | It is the 80/20 drift Pierre rules out. The literature finds it slow per minute of practice (Nist & Joseph 2008) |
| The player picks an easy, medium or hard setting, a target rate each | The player's own comfort | Against rule L3 (no manual selector). Not proposed |

### 1.5 What Pierre decides

Section 12 has each question with its options and a recommendation. In short: (1) the principle of piece A; (2) the
loop of piece B and its form; (3) what an Again does when its pair is out of reach; (4) whether REE-373 is built as
it stands or directly as piece A; (5) exam and comeback questions outside the selection and inside the loop; (6)
piece E later, with REE-362.

### 1.6 Where this study is unsure

- The size of the gain. The log cannot replay a different draw (rule L12). The figures for P1 are hindsight
  arithmetic on one player.
- Whether P1's slide is the engine or the player. One beginner, one evening.
- Pieces A and B together could leave a unit unasked for too long. The design has four ways back (section 8.5), and
  the mechanics run of section 11 is there to check exactly that.
- Pelánek et al. 2017 found that adaptive choice of the item helped early engagement and that adaptive choice of the
  format helped learning. So piece A is more likely to keep a beginner playing than to make them learn faster. Piece E
  is where the literature expects the learning gain.

## 2. What was read, and how

- **Linear** (2026-12-02, about 06:10 Manila): REE-374 in full (no comment yet), REE-373, REE-191 with its 20 comments,
  REE-245, REE-259, REE-362 (descriptions).
- **Pierre's words.** The issue quotes his words of 05:58 and 06:05. Two later messages reached this study through the
  integrator and were not in the issue when it was read, so they are reported as relayed: 06:08, «il faut vraiment se
  baser sur la littérature […] sur ce que font les autres. Il ne faut pas qu'on invente des trucs qui n'existent pas»;
  06:11, «Je n'empêche pas forcément une invention spécifique pour nous […] ça peut être une adaptation des choses
  existantes ou une combinaison de choses existantes». Section 1.3 follows them.
- **Docs**: AGENTS.md, docs/LEARNING.md ("What each number measures" to "Custom quiz"), rules L1 to L15,
  docs/spec/model.md (start), the REE-245 note of 2026-11-24 (sections 1 to 6), the compound formats plan (sections
  1 to 3), rules D1 to D5 and W18 to W19.
- **Code and history** at `99d8ec39`: `model.js` (`drawW`, `weight`, `nextTarget`, `photoSet`, `aimOff`, `shaky`,
  `openChance`, `holdStep`, `holdEase`, `comebackOf`), `quiz.js` (`planPhoto`, `recordAnswer`, `rematchAdd`),
  `core.js` (`AIM`, `ELO`, `eloStep`, `levelMove`, `scoreAnswer`); `git log -S` on the terms of section 5.
- **The real log** (rule L12), read-only through the Google Sheets connector: the Answers tab, columns A to W, every
  row (8,348 answers from 2026-11-01 17:47 to 2026-12-01 23:13; 4,643 coral answers by 18 players). The Name column
  was read only to separate players. The Events tab was not read: the level and hold figures quoted for P1 are
  REE-191's. The extract stayed outside the repository and was deleted after the study. The scripts are not in this
  PR (docs only); section 13 defines each measure so it can be redone.
- **Outside practice**, public query terms only (rules C2, C7): section 6 and the references.

**What the log reading is and is not.** It is descriptive: no test, no constant fitted, nothing proposed from a value
it found. Eighteen coral players in all, three of them new, most answers before 2026-11-12. Rows carry a scoring record only
since 2026-11-06 (2,590 of the 4,643 coral rows), so every figure that needs the photo difficulty or the format
offset covers that period only.

## 3. What the engine does today (Outcome 1)

### 3.1 The order of the choices

A question is made in three steps, in this order [code: `quiz.js` `planPhoto`]:

1. **The unit**: forced by a queue or a rule (table below), else drawn among the units met by `weight`.
2. **The format**: from the unit's ability by a fixed schedule (`FORMAT`: no trap at an ability of 0 or under, three
   by 0.54, single views up to 1.8), typed questions from the unit's bar (`TYPED`).
3. **The photo**: aimed so that this question, in this format, is right with the aim's chance (`aimOff`, the
   targeting of `photoSet`).

Only step 3 reads the aim. It is the method of Papoušek, Pelánek & Stanislav (2014), which LEARNING.md cites for the
controller, with one part left out. Their system makes the same three decisions and scores the first one by the
predicted success too: «the country with highest total score is selected as a target», the first attribute being
«the probability the student knows the country» against the target (§5.2) [cited, read today]. Reef ID took their
second half (make the chosen question meet the target) and not their first (choose what to ask by its distance from
the target) [inference from code and the paper].

### 3.2 Every path that puts a unit in front of the player

| Path | What decides | Reads the chance of success? | Source |
| --- | --- | --- | --- |
| The unit draw | `drawW = 1 − x·c`, `x = σ(ability − genus offset)`, `c = m / (m + 15)`. × 0.1 for a unit asked in the last 4 questions | No. It reads how badly the unit is known | `model.js` `drawW`, `weight` |
| The Again | Every mix-up queues its pair (3 at most). Asked 2 questions later, on a unit of the pair, 2 choices | No. Its photo is aimed, the question is asked whatever the photo can do | `quiz.js` `rematchAdd`, `planPhoto` |
| The duel slipped in | 10% of questions with nothing queued, on a pair weighted × 3 for the player's own mix-ups | No | `quiz.js` `duelPick`, `CONTRAST` |
| A unit just opened | Asked as soon as it is ready, before any draw | No | `model.js` `openDue` |
| The mastery exam | A unit at 85% of its bar weighs 1 when its next exam question is due. The question is as hard as the game gets | No, by design (rule L9) | `model.js` `examReady`, `examSet` |
| The comeback | After a break: units answered right, the surest half first, photos aimed lower by the recall | Partly: it starts where success is likeliest | `model.js` `comebackOf` |
| The custom quiz | The same `weight` among the units picked | No | `model.js` `customDraw` |
| The opening | A new card with the chance `1 − shaky / 8`, held by the opening hold, the pace and "after a right answer" | The hold reads right against the logged `e` | `model.js` `openChance`, `introHold` |

### 3.3 The photo target, the format offset and the hold

- **The target** is `ability − aimOff(k, d_f)`, lower by 0.5 for a single view [code]. For a beginner's usual
  question (no trap, so 2 plausible choices) the aim of 85% gives `aimOff` = 0.85 logits, less the format offset.
- **The format offset.** Since #638 (2026-11-06) the photo's aim takes the sheet's offset for the format [code]. For
  2 and 3 plausible choices among 4 buttons the logged offset is about 1.1 to 1.3 logits [measured: `o` in the scoring
  records]. So a beginner's photo is aimed slightly above their ability, where it was aimed 0.85 under before #638.
  The offset is fitted on every player pooled.
- **The logged `e` leaves the offset out** (so the format fit always reads one quantity) [code]. The admin shows it,
  and the opening hold sums right − `e`. REE-191's reading found the hold on for 44 of P1's answers, against 98 with
  the offset added back.
- **The hold's ease** lowers the ability the photo and the format aim at (`holdEase`) [code]. It is the same lever
  again: it cannot ease a question on a unit whose easiest photo is already above the target.
- **The floor.** A unit's ability is kept at −1.5 or above (`ELO.lo`) [code]. P1 ended at −1.50 on one unit and under
  −1.0 on ten of sixteen [measured].
- **The aim rises as the level falls**: 85% under a level of 0.5 [code]. P1's level fell from 0.79 to −0.96 (REE-191),
  so the aim went up while the questions could not follow.

## 4. Why the success rate falls: what the log shows

### 4.1 The photo runs out of room at both ends

Answers with a scoring record since 2026-11-06, by the unit's ability when asked [measured]:

| Unit ability | Answers | Players | Photo difficulty less ability | Predicted, with offset | Logged `e` | Right |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| under −0.75 | 153 | 9 | +1.45 | 0.66 | 0.60 | 0.67 |
| −0.75 to 0 | 405 | 12 | +0.65 | 0.77 | 0.67 | 0.82 |
| 0 to 0.75 | 600 | 14 | +0.03 | 0.75 | 0.69 | 0.76 |
| 0.75 to 1.5 | 651 | 14 | −0.73 | 0.79 | 0.76 | 0.78 |
| 1.5 and over | 410 | 12 | −1.57 | 0.88 | 0.86 | 0.90 |

- At the bottom the photo is far above the ability and the questions come out at 67%. At the top they come out at
  90%, above the 75 to 85% the aim asks of anyone: the same saturation, on the easy side. REE-191's two studies
  found that side ("no detector for a player who runs ahead").
- The prediction with the offset follows the realised rate in every band. The estimate is not spiralling away from
  the truth: these questions really are 67% questions. It is the selection that keeps asking them [inference].

### 4.2 The mix of chances the engine asks today

The same answers (2,219), by the engine's own predicted chance with the offset [measured]:

| Predicted chance | Share of answers | Mean predicted | Right |
| --- | ---: | ---: | ---: |
| under 0.50 | 1% | 0.46 | 0.64 (25 answers) |
| 0.50 to 0.65 | 12% | 0.60 | 0.66 |
| 0.65 to 0.75 | 21% | 0.70 | 0.72 |
| 0.75 to 0.85 | 34% | 0.80 | 0.81 |
| 0.85 to 0.93 | 26% | 0.89 | 0.88 |
| 0.93 to 0.97 | 5% | 0.95 | 0.94 |
| over 0.97 | 0% (4 answers) | 0.99 | 1.00 |

- **Today's engine is far from the degenerate mix**: almost no sure win, no sure loss. Its fault is a low tail (13%
  of questions under 0.65) with no matching high tail (5% over 0.93) and nothing that reacts to it.
- **The prediction is calibrated band by band.** This was logged at the time of each answer, so it is a forecast, not
  a fit after the fact. It is pooled over players; per player it ranges from −0.11 to +0.06 (right less predicted,
  12 players with 40 scored answers or more). Selecting by predicted chance rests on this table.

### 4.3 The unit draw's lean is small

On each player's real state before each plain quiz question (units met, last logged ability, answers per unit; the
genus offset taken as 0), the share of the draw that goes to the weaker half of the units [code on real states, and
measured]:

| Answers | Questions | Uniform draw | `drawW` | Asked | Weakest quarter over uniform: `drawW`, asked |
| --- | ---: | ---: | ---: | ---: | --- |
| Since #408, a player's answers 1 to 200 | 823 | 46% | 48% | 46% | +2, +1 points |
| Since #408, answers 201 to 400 | 494 | 49% | 52% | 51% | +2, +3 |
| Since #408, answers 401 and over | 451 | 49% | 53% | 56% | +3, +4 |
| The three new players | 220 | 47% | 49% | 45% | +1, −3 |
| Before #408 (the status weights) | 556 | 48% | 49% (not in force then) | 52% | +1, +6 |

- A beginner's units are all weak and barely measured, so their weights are nearly equal (0.8 to 0.9). The lean
  grows with the answers per unit and is still a few points after 400 answers.
- P1's five units with the lowest success took 55 of 203 answers, 27%, for 31% of the units: not over-asked. The draw
  does not chase them. It does not avoid them either.

### 4.4 The Again is the path that presses

Coral answers since 2026-11-06 [measured]:

| | Again's share of answers | Again: predicted, right | Other answers: right |
| --- | ---: | --- | ---: |
| P1 (first 200) | 24% | 0.72, 0.54 | 0.78 |
| P2 | 19% | 0.82, 0.71 | 0.82 |
| P3 | 16% | 0.80, 0.82 | 0.83 |
| E13 | 30% | 0.68, 0.58 | 0.74 |
| E11 | 19% | 0.71, 0.74 | 0.80 |

(P2 has 89 answers and P3 135. E13's and E11's rows are their first 200 coral answers, the part since 2026-11-06.)

- Over every player, by the ability on the unit asked: under 0, 168 Agains, 0.68 predicted and 0.67 right; from 0
  to 1, 182 Agains, 0.79 and 0.77.
- Each mix-up queues an Again, and a missed Again queues its pair again [code]. For a player who misses often, one
  question in four is a 2-choice question on a pair they have just confused, at 55 to 67%.
- The Again has a basis: missed items should come back soon (section 6.4). What it lacks is pacing by what the player
  can do.
- Over every player, the answer after a miss is right as often as the answer after a right one (0.79 against 0.80).
  The spiral is not a player losing their footing answer by answer. It is the composition of the questions
  [measured; inference].

### 4.5 P1's evening, unit by unit

P1 met 9 units by answer 50, 13 by 100 and 16 by 150 [measured]. Every unit's ability fell, the well-answered ones
included, because each unit also follows the global level (`levelMove`) [code]:

| Unit | Answers | Right | Ability, first to last | Easiest question asked | Mean predicted |
| --- | ---: | ---: | --- | ---: | ---: |
| Acropora | 22 | 16 | +0.44 to −1.50 | −1.59 | 0.84 |
| Lobophyllia | 21 | 18 | +0.48 to −0.65 | −1.28 | 0.88 |
| Heliofungia | 15 | 14 | +0.76 to −0.42 | −0.81 | 0.88 |
| Galaxea | 13 | 6 | −0.16 to −1.46 | −0.95 | 0.76 |
| Millepora | 13 | 8 | +0.44 to −1.11 | +0.05 | 0.66 |
| Montipora | 12 | 6 | +0.58 to −1.08 | +0.16 | 0.65 |
| Alveopora | 12 | 7 | −0.38 to −1.18 | −0.80 | 0.75 |
| Pocillopora | 5 | 3 | −0.19 to −1.21 | −0.17 | 0.77 |

(Eight of P1's sixteen units; the other eight are between these.)

- Two units were out of reach by the engine's own numbers (Millepora, Montipora: by the end, the easiest question
  they had been shown sat more than a logit above the ability). Three more were weak in results while the engine
  predicted 0.75 or more (Galaxea, Alveopora, Pocillopora). A rule that reads only the predicted chance sees the
  first two. The other three need the loop.
- The five units with the lowest success: 55 answers, 30 right (55%). The other eleven: 148 answers, 117 right (79%).

## 5. New, or always there? (Pierre's question)

### 5.1 The history of the code

| Date (Manila) | Change | Effect on this question |
| --- | --- | --- |
| 2026-10-31, #1 | The first unit weight: `(1 + 2·misses) / (1 + right)`, × 0.3 after three right in a row | The draw leans on missed units from the first day |
| 2026-11-01, #197 | Continuous photo difficulty, the Elo with its floor at −1.5 | The photo becomes the only lever on the aim |
| 2026-11-01, #273 | Easy choices first (plausible choices) | A beginner's questions become 2-choice ones |
| 2026-11-02, #340 | Status weights: never asked 10, to review 3 to 5, learning 1 to 4, learned 0.25 | The strongest lean on weak units the engine ever had |
| 2026-11-03, #364 | The opening hold, a CUSUM of right against expected | The one closed loop, on new cards only |
| 2026-11-03 19:34, #408 | `drawW = 1 − x·c` replaces the status weights; one contrast queue | A weaker lean; the Again as it is today |
| 2026-11-03, #415, #425 | Units follow the global level; the aim follows the level; `holdEase` | A falling level pulls every unit down and raises the aim |
| 2026-11-06 16:09, #638 | The format offset in the scorer and in the photo's aim; `e` logged without it | A beginner's photo is aimed about 1 logit harder; the hold and the admin do not see it |

So the lean on weak units is as old as the app and was reduced on 2026-11-03. The saturation of the photo and the
Again loop date from the first days. The one change that makes a beginner's questions harder is #638 [code].

### 5.2 The log by cohort

Right % by 50 answers over each player's first 200 coral answers (players with 100 coral answers or more, and the
new cohort) [measured]. Engine: A before #408, B from #408 to #638, C since #638.

| Player | First coral answer | Engine in those 200 | 1 to 50 | 51 to 100 | 101 to 150 | 151 to 200 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| E1 | 11-01 | A, C | 98 | 90 | 94 | 82 |
| E2 | 11-01 | A, B, C | 84 | 78 | **64** | 78 |
| E5 | 11-02 | A | 84 | 84 | 72 | 84 |
| E6 | 11-02 | A | 84 | 94 | | |
| E7 | 11-02 | A, B | 86 | 76 | 72 | 78 |
| E8 | 11-02 | A, B | 90 | 88 | 86 | 68 |
| E9 | 11-03 | A, B | 96 | 88 | 88 | 84 |
| E10 | 11-03 | A, C | 90 | **58** | 69 | |
| E11 | 11-03 | B, C | 92 | **66** | 80 | 81 |
| E12 | 11-06 | B | 98 | 90 | 90 | 94 |
| E13 | 11-06 | B, C | 74 | **60** | 84 | |
| **P1** | 12-01 | C | 80 | 72 | 72 | **66** |
| P2 | 12-01 | C | 76 | 85 | | |
| P3 | 12-01 | C | 86 | 88 | 71 | |

- **Dips are not new.** Four earlier players fell to 66% or under for 50 answers within their first 200, under each
  engine. Pierre reported the pattern himself on 2026-11-09 (REE-191: the opening burst), and REE-191's study A
  counted four of 22 player-subjects going from 90-95% to 55-60%.
- **P1's shape is different**: each earlier player was back up in the next stretch. P1 slid for 200. Blocks of 20 answers
  at 12 right or fewer: P1 four of ten; the most among earlier players is three of 34 (E7).
- **Runs of misses are not what sets P1 apart**: four runs of three misses or more in the first 200 answers, as E7,
  E10 and E13.

### 5.3 What the log can and cannot say

- It can say that the mechanisms of section 4 act on every player and every period it covers [measured].
- It cannot say whether P1's slide is new behaviour of the engine. Before 2026-12-01 only two players had started
  corals on engine C, with about 20 answers each, and most earlier players were not beginners (Pierre, 2026-12-01 13:25, REE-191: a
  cohort mixes levels). One player against a different engine and a different level is no comparison.
- A reasoned guess, labelled so: #638 made the first sessions harder for a true beginner than they were for the
  players of early November, because the 2-choice offset is fitted on players who already knew most units
  [inference]. The new cohort's own 2-choice answers do not contradict the offset (0.84 predicted, 0.81 right, 103
  answers); their Again and 3-choice answers do (0.76 and 0.64; 0.83 and 0.70, on 89 and 30 answers) [measured, 3
  players]. This is REE-55's ground: no tuning on these few answers.
- Pierre's own spirals when playing were not looked at: the study does not identify players. The Again loop and the
  photo's saturation act at every level [inference].

## 6. Outside practice (Outcome 5)

### 6.1 Selecting by predicted success against a target: the nearest system

The geography practice system of Masaryk University (outlinemaps.org) is the published design closest to this
engine: an Elo for learner and item, multiple-choice questions whose number of options varies, a target success
rate. All read today.

- **Three decisions, each tied to the target** (Papoušek, Pelánek & Stanislav 2014, §5; Pelánek et al. 2017, §6).
  The target item is chosen by a weighted sum of three scores: the closeness of its predicted success to the target,
  `S_prob = P_est / P_target` under the target and `(1 − P_est) / (1 − P_target)` over it; the time since it was last
  asked; and `1 / √(1 + n)` for its number of answers. Then the number of options is set so that the question's
  success is close to the target, and an open question is used when the item is still too easy.
- **Why the two sides of `S_prob` differ**: «The distance from the probability for the difficult countries (nearly 0%
  chance of the correct answer) is higher than for easy ones (almost 100%), so it is necessary to normalize it.»
- **A closed loop on the realised rate** (Papoušek & Pelánek 2015, §2.2): «the target probability is modified
  depending on student's recent performance (as a measure of recent performance we use the success rate on the last
  ten questions). Our system poses easier questions to less successful students and more difficult questions to more
  successful ones […] by using this mechanism we also indirectly correct a potential estimation bias given by the
  used student model.» Measured there: the median number of answers went from 21 to 28 with the adjustment (p =
  0.02), and it made the system «robust with respect to the choice of the target success rate».
- **What each step is worth** (Pelánek et al. 2017, §6.4.1, a randomised trial over about 20,000 learners):
  adaptive choice of the item is related to short-term engagement, adaptive choice of the options to long-term
  engagement and to learning. «Item selection does not seem to have a great impact on learning.»
- **Content limits the reachable rate**: «Although the target probability is from the interval [50%, 95%], the
  average real success rate varies only from 65% to 90%», for want of hard items. Reef ID meets the mirror image, for
  want of easy ones.

### 6.2 How high the target

- **Wilson, Shenhav, Straccia & Cohen 2019** (the 85% rule; as quoted in the REE-245 note, not re-read): for a class of
  gradient-descent learners on binary classification, learning is fastest at an error rate of 15.87%. A result about
  a model of learning, and about one difficulty held constant, not a mixture.
- **Pelánek et al. 2017; Papoušek & Pelánek 2015** (read today): on geography facts, learners' own ratings of
  difficulty peak at "appropriate" between 60 and 70% success; the 95% condition is the one that stands apart.
- **Papoušek, Stanislav & Pelánek 2016** (read today), target error rates of 5, 20, 35 and 50%, 37,000 learners:
  easier questions keep more learners over the first 10 answers (89.2% against 81.2%); harder ones bring more of them
  back later and teach more.
- **Jansen et al. 2013** (summary; the three rates 60, 75 and 90% as reported by Pelánek et al. 2017):
  in Math Garden, children given a higher success rate attempted more problems and improved more.
- **Lomas et al. 2013** (summary; "easier" as Papoušek et al. 2016 report it): in an educational game, the most
  engaging conditions were the easiest and gave the slowest learning.
- **Reading for Reef ID** [inference]: published targets run from 65 to 90% and move with the learners and the
  subject. `AIM` (85% to 75%) is inside that range and is decided. This study changes how the engine meets the aim,
  not the aim. What the sources agree on is that the first answers are where an easy start keeps a learner.

### 6.3 Adaptive tests: selection under several aims at once

Computerised adaptive testing has treated "choose the next item by a criterion, while balancing content and limiting
overuse" for decades (an overview, summary: its three components are the selection criterion, content balancing and
exposure control).

- **A target above 50%**: Eggen & Verschoor 2006 (summary) select items at a higher success probability
  to make a test easier for the test-taker; choosing by probability points works with the one-parameter model.
- **Where a question carries information** (Birnbaum 1968; Lord 1980; standard result, not re-read): a question
  answered right with a chance near 1, or near its guess rate, says almost nothing about the player. With a guess
  rate g the most informative success rate is (1 + √(1 + 8g)) / 4: 0.81 for 2 choices, 0.68 for 4. A question at 99%
  or at the guess rate is lost for the estimates as well as for learning.
- **Randomised choice and exposure control** (Kingsbury & Zara 1989; Sympson & Hetter 1985; not re-read): tests draw
  at random among the best few items rather than always the best, so no item is overused. Reef ID's weighted draw,
  the photo memory and the session window already do this.
- **A joint choice under constraints** (Stocking & Swanson 1993; van der Linden 2005; named in the overview): the
  literal "whole space" method. It is alternative 2 of section 9.
- **A caution**: with adaptive selection, Elo ratings' variance inflates over time (Bolsinova et al. 2025, in
  LEARNING.md), and easier items make the ability estimate settle more slowly (Hofman et al. 2018, as quoted in a
  search result, not read).

### 6.4 Missed items, mastery, and learners who are not getting there

- **Missed items come back soon, after a delay** (Mettler, Massey & Kellman 2016, summary of the full text): in ARTS
  each item has a priority; «An incorrectly answered item was given a large priority increment», after «an enforced
  delay» of at least one other trial; fast right answers stretch the interval; mastered items can be retired.
  Adaptive schedules beat fixed ones at a delayed test.
- **The same for visual categories** (Mettler & Kellman 2014, summary): learners classified images of 12
  butterfly genera; adaptive sequencing of the categories gave better learning efficiency than random presentation,
  and the gain held after a week and on new images. This is the published setting nearest to Reef ID's task. It
  supports bringing back what was missed. It did not hold a success rate, and its learners were students in one
  sitting.
- **Mastery learning** (Bloom 1968; not re-read): after a failed check the learner gets corrective instruction, then
  a new check, rather than the same test again.
- **Wheel-spinning** (Beck & Gong 2013; summary, its definition through later papers): a learner who has not
  reached mastery (three right in a row) within ten practice opportunities is "wheel-spinning", and more of the same
  practice is not what such a learner needs. REE-373's "set aside" is this idea.
- **Mastery criteria** (Pelánek & Řihák 2017, in LEARNING.md): already the basis of the bar and the exam.

### 6.5 Mixing units, and fixed mixes of easy and hard

- **Interleaving** (Brunmair & Richter 2019, abstract read today, 59 studies): mixing categories beats blocking them
  for learning to tell categories apart, most for paintings and other visual material (g = 0.67), and more when
  categories look alike. Reef ID's mixed draw and its look-alike contrasts stand on this. Nothing here argues for
  blocks of one unit.
- **Fixed ratios of known to unknown items** (incremental rehearsal, interspersal: Burns 2005; Nist & Joseph 2008;
  summary, through secondary sources): about nine known items for one unknown gives a very high success rate; per
  minute of practice it teaches less than plain drill, and a recent review calls its evidence mixed. This is the
  documented form of the 80/20 drift, and its known cost.

### 6.6 Motivation and runs of failure

- The measured facts closest to Reef ID are its own: sessions end on a miss far more than chance (29 of 72, REE-191
  study B), and the first-answers survival figures of section 6.2.
- Other systems state the aim without publishing a mechanism this study could check: Duolingo's Birdbrain gives the
  session generator each exercise's predicted chance so that exercises are neither too easy nor too hard (Duolingo's
  blog and IEEE Spectrum, through a search summary; no target figure confirmed).
- No source read today measures the effect of a run of misses as such. The design does not rest on one.

## 7. The objective (Outcome 2)

What the selection should serve, in the order the design enforces it [inference, from section 6 and the rules]:

1. **Each question near the target success**, by its own predicted chance. This is the first criterion of the
   published system, and what rules out the degenerate mix: a question is judged by its own distance from the target,
   never by what it does to an average.
2. **The realised rate near the aim**, by the loop. This is Pierre's «dynamique et qui tiennent compte de cet objectif
   de tenir le taux de réussite». It also carries his condition of 2026-11-23 on questions that serve the engine:
   «il ne faut jamais que ça fasse chuter notre taux de réussite local à un stade où en fait on finit par nous
   décourager» (REE-191). So every question counts in it, whatever its kind.
3. **Coverage**: every unit met keeps a chance to be asked, and units with few answers come first (the published
   `S_count`; today's `c`).
4. **Spacing and variety**: not the same unit twice running, not the same photo in a few questions, the comeback
   after a break. All as today; rule L1 holds (answers, not days).
5. **Learning what was missed**: the mix-ups come back as contrasts, paced by 1 and 2.
6. **The certificate**: the exam stays as hard as decided (rule L9). It sits outside 1 and inside 2.

**How they trade off.** 1 and 2 bound everything else: a unit, a contrast or a format is asked when it can be asked
near the target. 3 and 4 choose among what passes. 5 waits when it does not pass. 6 is an exception, counted.

**The band.** The issue suggests a band on each question's predicted chance. The recommended form is soft: the
weight falls smoothly on both sides of the target, with the photo draw's own curve, so there is no edge to tune
(Pierre, 2026-11-23: «je préfère beaucoup plus les solutions simples et continues»). The shares of questions
predicted under 0.65 and over 0.93 are then watched as a check (13% and 5% today, section 4.2), not enforced
as a rule. A hard band is the alternative (question 1b).

## 8. The design (Outcome 3)

### 8.1 Piece A: the unit draw reads reach

- **Reach.** For a unit, the question nearest the target that it can show now: its photo nearest the photo target,
  in the format the engine would ask (plausible choices, single view), with the format offset, the photo memory and
  the player's own mix-ups. Its weight is the photo draw's targeting weight for that photo, `exp(−x²/2)` with x the
  distance to the target over the photo's width (`PICKD.SIGMA`, `calSd`): 1 when the unit has a question on target,
  falling smoothly as its nearest question moves away, on either side.
- **The unit's weight** is its reach times a mild lift for units with few answers (starting form: the published
  `1 + 1/√(1 + m)`; its exact form is a build detail). The exam's weights and the × 0.1 for the last 4 units stay.
- **What goes**: the term `x` of `drawW`, "weighs what the player does not know". A weak unit with an easy photo in
  reach weighs as much as any other and is practised on that photo. A weak unit with nothing in reach weighs little.
  A unit the player masters keeps its place while it still has a hard photo or format to offer, and fades when it
  has none, which answers the "running ahead" side of REE-191.
- **No new constant**: the curve and its width are the photo draw's. The cost per answer is one lookup per unit met,
  in the per-unit photo data the draw already keeps (`drawPhotos`).
- **On P1's last state** (arithmetic from section 4.5, illustration only): Millepora's nearest question is 0.78
  logits above its target and Montipora's 0.86, so their reach is 0.54 and 0.47 at the narrowest width. Two units
  with five or six answers come out at 0.53 and 0.64 on thinner evidence, and the other twelve at 0.9 or more.
  Millepora and Montipora would be asked about half as often.

### 8.2 Piece B: the loop on the realised rate

- **What it reads**: each answer's result against the aim in force (not against the model's `e`), every kind of
  question included. The engine has the mechanism: the hold's sum, with its slack and its floor at 0 (`holdNext`).
- **What it moves**: the target used by piece A and by the photo's aim, in logits, as `holdEase` already moves the
  aimed ability. Easier when the player is under the aim, as today. Harder when the player has been over it for a
  while: this side is new for the engine and is the published behaviour («more difficult questions to more
  successful ones»).
- **It keeps holding new cards** while the player is under the aim, as the opening hold does. Reading the aim, it
  would have come on earlier for P1 than a hold that reads `e` without the offset (REE-191: 44 answers against 98
  with the offset; against the aim, earlier still) [inference].
- **Starting values** (from the source and the code, labelled so, none from today's players): the published window
  is the last ten answers; the engine's CUSUM with `INTRO.SLACK` 0.1 and `INTRO.HOLD` 1.5 is the form already
  replayed by the sheet. The move is bounded so the target stays between about 0.65 and 0.95, the range the sources
  of section 6.2 cover. Which form is question 2.
- **Why it matters most for a player the model misjudges**: section 4.5's three units that were weak in results and
  "in reach" on paper. When the realised rate falls, the target rises, those units fall out of reach, and the draw
  moves to the units whose easy photos are far under the player's ability.

### 8.3 Piece C: the contrast queue reads reach

- A mix-up still queues its pair, and the pair is still asked first when its turn comes. The change: its turn comes
  when the question is within reach of the target (piece A's weight for a 2-choice question on that pair, against
  the target after piece B). Until then the pair waits; the queue's size and gap stay.
- A slipped duel is drawn among the pairs in reach.
- Option, a player-facing choice (question 3): when a pair has waited through several of its turns, show the two
  units side by side once more, ungraded, instead of asking. The wrong-answer feedback already offers both photos
  [code: `quiz.js`, the `zoom` of the two photos; not checked on screen].

### 8.4 Pieces D and E

- **D.** The full prediction is `e` with the format offset `o`, both already in each row (the Expected column and the
  scoring record). No new field is needed to compute it. The loop, piece A and the admin's "expected" read it; the
  format fit keeps reading `e`.
- **E, later.** Today the format follows a fixed schedule on the unit's ability and the typed share a schedule on its
  bar. The published rule is one step more general: pick the format that brings the question nearest the target,
  given the unit and its best photo. A hard unit then gets the easiest format the game has; a mastered one gets the
  hardest (typed, single view, look-alike traps, a compound format, a lower rank). This is where Pierre's
  «l'ensemble des modes de jeu» enters, and his view of 2026-12-01 19:49 that the ordinary question is «juste un mode
  de jeu parmi d'autres». It waits for the compound formats' offsets (their observation week) and replaces two
  schedules, so it is a second decision.

### 8.5 How a weak unit is practised, and how it comes back

- **Practised at a reachable difficulty**: while it has a photo near the target, it is asked on that photo, in the
  easiest format, as often as any unit.
- **When it has none**, it fades, never to zero, and comes back four ways, all existing mechanisms [code]:
  1. the global level rises with the player's other answers and lifts the unit's ability (`levelMove`: a unit with
     12 answers takes a little over half of the level's move);
  2. its photos already seen count as easier (the photo memory), so a second pass is within reach sooner;
  3. the loop lowers or raises the target, which widens or narrows what is in reach;
  4. the lift for units with few answers, and the small weight it always keeps.
- **Its mix-ups** wait in the contrast queue and return first when in reach.
- **The risk** is a unit that stays out for too long because nothing updates its estimate. The mechanics run of
  section 11 has this as its first failure threshold.

## 9. The alternatives, in more detail

1. **REE-373 alone.** A gate: a unit whose easiest photo is out of reach weighs little. It is piece A's lower side
   with a threshold. It is quick, and sections 4.3 and 4.5 say it removes little by itself: two of P1's sixteen units
   were out of reach by the engine's own numbers. Built in piece A's continuous form it costs about the same and needs no
   threshold [inference].
2. **A joint choice over every candidate question.** Faithful to «l'ensemble des questions possibles». A fish family
   has thousands of photos, and `photoSet` already costs a millisecond or more a draw on them [code comment]; a joint
   score over all units at every answer is a real cost on a phone, against the answer-cost budget. Piece A is its
   factorised form: the unit by its best question, then the photo by its own weight (REE-245), then the format
   (piece E).
3. **Learning-progress bandit (ZPDES).** Tested with children on arithmetic, with a field study reporting better
   learning and experience (2024, through a search summary). It selects where recent success is rising. With about a
   dozen answers per unit in a first session, progress per unit cannot be told from noise, and it would be a second
   engine beside the Elo (rule L11).
4. **A fixed ratio of easy to hard.** Section 6.5. Not recommended.
5. **Nothing in the selection; fewer units instead.** Open new units more slowly for a player under the aim. Piece B
   does this as a side effect; alone it leaves the Agains and the saturated units as they are.

## 10. Into the engine (Outcome 4)

### 10.1 One engine, and what the sheet must follow

- **Rule S1.** Every piece reads quantities each subject already has (abilities, photo difficulties, format offsets,
  the aim). Nothing names a subject. A subject the sheet does not rate plays with every offset at 0, as today
  (`pfmt`). The custom quiz and the Duel tab take piece A and C through the same functions (`weight`, `duelPick`).
- **Pieces A, C and E change what is asked, not how an answer is scored.** `scoreAnswer` is untouched, so there is no
  rules version (rule D5) and no sheet change: the sheet replays answers, not the draw [code].
- **Piece B changes the hold**, which the sheet rebuilds for a signed-in player from every answer (`hold_`,
  `holdSync`) [code]. The sheet must compute the same sum, so: one changes file (rule D3), and a gate so the app keeps
  today's hold until the script reports the new version (rule D4). The hold moves no progress, so no rules version
  [inference from rule D5's wording; to confirm at build].
- **Rule L1** holds: nothing here reads time between sessions. The published "time since last asked" is taken as
  answers since last asked, which the engine already uses.

### 10.2 The log

- **Already there**: `e`, the ability, the mode with its plausible choices, and the scoring record with the photo
  difficulty, the memory, the mix-ups and the offset `o`. They rebuild the full prediction of any answer.
- **To add, so the later check can read what the selection meant** (rule L11, "make sure what the later check needs
  is logged"): the target in force for the answer (after the loop). One value, in the scoring record or the Context
  column; the old script drops a field it does not know, so it needs the script's next version to keep it.
- **Not needed**: the reach of every unit at every answer. It can be rebuilt from the replayed state.

### 10.3 Migration and reversal

- No stored record changes shape. Piece B reuses the hold's stored sum.
- One switch turns pieces A to C off and gives today's draw back, with no trace in a player's progress, since scoring
  is unchanged.
- Lane (rule W27): `model.js` and `quiz.js`, behind REE-256 step 6a, #1690 (REE-245) and REE-373 in `model.js`;
  piece B also takes `tools/sync/Code.gs`.

### 10.4 How it fits the neighbouring work

- **REE-373** is piece A's lower side. Question 4 asks whether to build it in that form at once.
- **REE-245** (one draw at every level) makes the photo's weight follow its expected success, and its note already
  says what no photo weight can do: on a unit with no easy photo, "every photo is harder than the target, and the
  draw takes the nearest". It lists the unit's draw weight among the levers that protect a beginner there. Section
  4.3 shows that lever does not act. Piece A is that lever, with the same weight, one level up. The two fit; neither
  needs the other to ship first.
- **REE-362** (compound formats): each new format arrives with a prior and an offset fitted after its observation
  week. Until piece E, they keep their decided shares (5% each, a cap of 30%). Their answers should count in the
  loop from the first day, observe-only or not, by Pierre's condition of 2026-11-23 (the local success rate). With
  piece E their share becomes an output of the same rule; the decided shares then become caps.
- **REE-259** (the guiding aims). Aim 1, each player in their own zone, both ways: reach is symmetric, and the loop
  moves both ways. Aim 2, hard and identifiable challenges: a mastered unit stays in play while it has a hard photo
  left. Aim 3, content is the binding constraint: reach makes the limit visible per player; a count of units out of
  reach, by unit, would tell where easy or hard photos are missing (not proposed here). Aim 4, variety multiplies
  content: piece E.
- **REE-191**: the "ahead" detector both studies found missing is the upper side of pieces A and B. The typed trial
  decided on 2026-12-01 is a first case of piece E.

## 11. Checks (rules L11 and L12)

**The mechanics question, for a simulation** (named before any run): *with the unit draw reading reach, the loop
reading the realised rate against the aim and the Again paced by reach, does any unit met stay unasked for good, and
does a learner the model over-rates come back to the aim?* Failure-sized thresholds, to declare before running: a
unit met and open not asked within 200 answers; a simulated beginner more than 10 points under the aim over 100
answers where today's draw is not; the share of questions predicted over 0.93 doubling. Both learners (item and
count). The simulator's learner is the model itself, so it cannot be over-rated unless a profile is added that is
weaker than the model assumes on 2-choice questions; without it the PR says "the simulator cannot see this". It
decides mechanics only.

**The real log.**

- What it judged today: section 4, descriptive.
- What it cannot judge: a replay cannot score a different draw, because other questions would have been asked (rule
  L12). No figure in this study is a forecast of the design's effect.
- After a reversible build, a Data issue with its gate (REE-304's form: about 1,500 answers from at least 5 players
  new since the change, 100 each) and the reading declared in advance: right against the aim by 50 answers; the
  share of questions predicted under 0.65 and over 0.93; the Agains' share and success; units met and not asked
  again; the loop's time on.

**The effect question** (do players learn more, do they stay?) is for the log at its gate and for Pierre, never for
a simulation.

**No tuning.** Every value named in section 8 is a starting value from a source or from the code. None comes from
the answers of today's players.

## 12. Questions for Pierre

Asked by the integrator under Rule 0. Each has a recommendation; none is decided here.

1. **The principle.** The unit asked is chosen by how near its best available question is to the target success,
   continuously, on both sides, in place of "what the player knows worst".
   (a) Yes, in the soft form (recommended). (b) Yes, with a hard band on each question's predicted chance, its edges
   to set. (c) No: keep the draw and only set aside units out of reach (REE-373).
2. **The loop.** The player's recent success against the aim moves the target for the next questions, both ways, and
   holds new cards while the player is under the aim.
   (a) The existing hold's sum, read against the aim (recommended: one mechanism, already synced). (b) The published
   form, the rate over the last ten answers. (c) Easier only, never harder.
3. **An Again whose pair is out of reach.** (a) It waits and returns when in reach (recommended). (b) As (a), and
   after several turns the two units are shown side by side once, ungraded. (c) As today: asked whatever its chance.
4. **REE-373.** (a) Build it directly as piece A (recommended: same lane, no threshold). (b) Ship REE-373 as
   specified first, then this: relief sooner for the cohort playing now, and a threshold to remove later.
5. **The exam and the comeback.** Outside the selection (they keep their rules), inside the loop's count
   (recommended). The exam then costs the player easier questions around it, never a lower bar.
6. **Piece E**, the format chosen by the same rule: to decide with REE-362 once the compound formats' observation
   week has given their offsets. No answer needed now.

## 13. Limits, and how each measure was made

**Limits.**

- Fifteen earlier coral players and three new ones; one beginner carries section 4.5. Nothing here is a test.
- The genus offset was taken as 0 in section 4.3 (the sheet's value at each moment is not in the log).
- "Easiest question asked" in section 4.5 is the easiest the player was shown, not the unit's easiest photo in the
  pool; the pool itself was not read.
- Sources marked "not re-read" or "summary" were not opened in full today. The figure of the dynamic target's
  function (Papoušek & Pelánek 2015, Fig. 1) could not be read from the text.
- The Events tab, the admin screens and the app on a phone were not looked at.

**Measures** (coral answers; "since #638" = from 2026-11-06 16:09 with a scoring record).

- *Predicted, with offset*: `g + (1 − g) · r · σ(th − (d + f + c) + o)`, g = 1/k from the mode (`|kN`; 2 for a duel;
  none for a typed answer), `th` the logged ability, `d`, `f`, `c`, `r`, `o` from the scoring record.
- *Format*: typed; duel; Again (two choices, not a duel); else `k2`, `k3`, `k4` by the plausible choices.
- *Section 4.3*: for each plain quiz question (no duel, Again, comeback, exam or custom) with six units or more
  already answered, each unit's last logged ability and count; weaker half = under the upper median; `drawW` with
  `ELO.n` = 15; "asked" = whether the unit asked is in the set.
- *Section 5.2*: each player's coral answers in time order; blocks of 20 from the first answer.

## References

- Beck, J. E., & Gong, Y. (2013). Wheel-spinning: students who fail to master a skill. *AIED 2013*, LNCS 7926.
- Birnbaum, A. (1968). Some latent trait models. In Lord & Novick, *Statistical theories of mental test scores*.
- Bloom, B. S. (1968). Learning for mastery. *Evaluation Comment* 1(2).
- Bolsinova, M., et al. (2025). Keeping Elo alive (as cited in docs/LEARNING.md).
- Brunmair, M., & Richter, T. (2019). Similarity matters: a meta-analysis of interleaved learning and its moderators.
  *Psychological Bulletin* 145.
- Burns, M. K. (2005). Using incremental rehearsal to increase fluency of single-digit multiplication facts.
  *Education and Treatment of Children* 28.
- Clement, B., Roy, D., Oudeyer, P.-Y., & Lopes, M. (2015). Multi-armed bandits for intelligent tutoring systems.
  *Journal of Educational Data Mining* 7(2).
- Eggen, T. J. H. M., & Verschoor, A. J. (2006). Optimal testing with easy or difficult items in computerized
  adaptive testing. *Applied Psychological Measurement* 30.
- Jansen, B. R. J., et al. (2013). The influence of experiencing success in math on math anxiety, perceived math
  competence, and math performance. *Learning and Individual Differences* 24.
- Kingsbury, G. G., & Zara, A. R. (1989). Procedures for selecting items for computerized adaptive tests. *Applied
  Measurement in Education* 2.
- Klinkenberg, S., Straatemeier, M., & van der Maas, H. L. J. (2011). Computer adaptive practice of maths ability
  using a new item response model for on the fly ability and difficulty estimation. *Computers & Education* 57.
- Lomas, D., Patel, K., Forlizzi, J., & Koedinger, K. (2013). Optimizing challenge in an educational game using
  large-scale design experiments. *CHI 2013*.
- Lord, F. M. (1980). *Applications of item response theory to practical testing problems*. Erlbaum.
- Mettler, E., & Kellman, P. J. (2014). Adaptive response-time-based category sequencing in perceptual learning.
  *Vision Research* 99.
- Mettler, E., Massey, C. M., & Kellman, P. J. (2016). A comparison of adaptive and fixed schedules of practice.
  *Journal of Experimental Psychology: General* 145.
- Nist, L., & Joseph, L. M. (2008). Effectiveness and efficiency of flashcard drill instructional methods on urban
  first-graders' word recognition, acquisition, maintenance, and generalization. *School Psychology Review* 37.
- Page, E. S. (1954). Continuous inspection schemes. *Biometrika* 41.
- Papoušek, J., & Pelánek, R. (2015). Impact of adaptive educational system behaviour on student motivation. *AIED
  2015*, LNCS 9112.
- Papoušek, J., Pelánek, R., & Stanislav, V. (2014). Adaptive practice of facts in domains with varied prior
  knowledge. *EDM 2014*.
- Papoušek, J., Stanislav, V., & Pelánek, R. (2016). Impact of question difficulty on engagement and learning. *ITS
  2016*, LNCS 9684.
- Pelánek, R., Papoušek, J., Řihák, J., Stanislav, V., & Nižnan, J. (2017). Elo-based learner modeling for the
  adaptive practice of facts. *User Modeling and User-Adapted Interaction*, pp. 89-118.
- Pelánek, R., & Řihák, J. (2017). Experimental analysis of mastery learning criteria. *UMAP 2017*.
- Stocking, M. L., & Swanson, L. (1993). A method for severely constrained item selection in adaptive testing.
  *Applied Psychological Measurement* 17.
- Sympson, J. B., & Hetter, R. D. (1985). Controlling item-exposure rates in computerized adaptive testing.
  *Proceedings of the 27th Military Testing Association conference*.
- van der Linden, W. J. (2005). *Linear models for optimal test design*. Springer.
- Wilson, R. C., Shenhav, A., Straccia, M., & Cohen, J. D. (2019). The Eighty Five Percent Rule for optimal
  learning. *Nature Communications* 10, 4646.
