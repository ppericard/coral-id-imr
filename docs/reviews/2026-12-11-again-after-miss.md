# The Again after a miss, and the fish level after a few misses: one player's answers of 2026-12-11 (REE-436, REE-395)

**Status: a short study (read-only).** It changes no code of the app, no sheet tab and no rule. Written against
`origin/main` at `0f9b7d6e`. The measured player is P6, the stable label of this extract (`tools/sheetdata/extract.js`
labels players P1, P2... by first appearance); no name is written (rule D2).

**The question.** A player's report of 2026-12-11, relayed by the integrator after step 2 (#1896, `SEL_V` 5) was said
to bring "fewer early Agains for fish": «J'en ai encore un paquet des "Again" qui m'enfoncent à chaque fois que je fais
une erreur», and «Le niveau ne devrait pas pouvoir bouger autant sur la base des toutes dernières réponses». The
decision it bears on: 2026-12-10 16:40 (REE-395), Again becomes one 2-choice format among others, with no explicit
post-miss rule; the engine chooses.

**Labels (rule W11).** [code]: read in the repository at `0f9b7d6e`. [measured]: computed on the Answers tab read on
2026-12-11 at about 14:20 Manila (rows 2 to 16255; newest row 2026-12-11 14:14) through `tools/sheetdata/extract.js`'s
fixed plan (PR #1908), columns A, B to O, R to W and Y only. [simulated]: the file world of `tools/learnsim.js`, the
model's own simulated players. [inferred]: this note's reading. Elo points are the level the app shows (`core.js`
`eloShow`).

## Summary

1. **What makes an Again today** [code]. Every miss in the photo quiz queues its pair; its Again comes 2 questions later
   (`CONTRAST.GAP`) when the pair is within reach. Under the bracket (`SEL_V` 5) an Again is held back only when all its
   offers are under the band (chance below aim − 0.1); a strong player's Agains are never there. **In a comeback the
   bracket does not apply at all.** No Again is ever served without a miss; the "Again" offers of the whole tree
   (PR 8) are shadow only.
2. **The fish answers logged after step 2** [measured]. 30, all from P6, 14:08 to 14:14, **all of them comeback
   questions** (`|c`: P6's first fish answers since 2026-11-20), so step 2 never chose one of them. 8 misses; 7 were
   followed by an Again, 6 of them exactly 2 questions later, 1 three later; the Agains were 7 of the 30 questions
   (23%), 6 of 7 right. One chain: Dascyllus/Pomacentrus missed, its Again missed, its second Again right. Before step
   2, on P6's November fish play (758 answers), 36 of 40 misses were followed by an Again, all 2 questions later, 35 of
   37 right: the same rule; what changed is the miss rate after three weeks away (27% against 5%).
3. **The level** [measured]. Replayed as the Journey replays it, P6's fish level went from **1512 to 1416 (−96)** over
   the 30 answers. Misses on first-time questions: −113 (7 misses, −10 to −24 each). The one missed Again: −27.
   Right answers: +44 (22 answers, +0 to +5 each). **The Agains are not what sank the level: they moved it by −13 in
   all (+14 for the 6 right, −27 for the one missed), against −83 for the other questions.** With the fish drift the
   refit found (0.000148 per answer instead of the served 0.00158), the same 30 answers give **−32**; the refit's whole
   fish model (PR #1911) also −32.
4. **The 12-10 decision built now** [code, simulated]. Taking out the post-miss trigger and keeping the Again as an
   offer the bracket may serve gives **no Again at all** under `SEL_V` 5: the bracket chooses among photos of one
   question already planned, never between formats, so nothing would propose an Again until PR 10 serves the whole-tree
   offers. A short file-world run with strong simulated fish players confirms it (section 4).

**Recommendation** [inferred]. The report holds two things. A level that falls this far after a few misses is the
served fish drift, the refit's case (#1911): that is the change that answers «le niveau ne devrait pas pouvoir bouger
autant». An Again after every miss is the post-miss rule, unchanged by step 2 and untouched by the bracket in a
comeback; building the 12-10 decision now would remove the Again for every player until PR 10, not let the engine
choose it. Two ways, for the owner's decision: (a) keep the Again as it is until PR 10 serves it as a format
(recommended: P6 answered 6 of 7 right, the fish players under `SEL_V` 4 79%, and it is the one path that drills a
confusion), or (b) switch the trigger off now, knowing that no player meets an Again until PR 10.

## 1. What makes an Again appear today [code]

- **The trigger.** `quiz.js` `answer`: every mix-up in the photo quiz (not the ultimate exam) calls `rematchAdd`, which
  queues the pair (`CONTRAST.Q` 3 pairs at most; a pair already queued is not queued twice). A miss on an Again
  queues its pair again, so a missed Again brings another one.
- **The delay.** `quiz.js` `planPhoto`: a queued pair is asked once `CONTRAST.GAP` (2) questions have passed since the
  mix-up and since the last contrast question, on a unit of the pair met and ready, when `model.js` `reachPick` draws it
  (the best reach of the pair; a strong player's units are all within reach). Otherwise it waits in its place and is
  tried again at the next question.
- **The bracket at `SEL_V` 5.** Only in the photo quiz outside a comeback (`brk` is null when `cbIn(cur)`). There the
  Again is built as up to 3 offers (`photoSet` with `SHADOW_OBS`); `brkServe` reads each offer's chance (`selPP`, the
  player state's `statePredict`), `model.js` `bracketPick` picks, and `bracketServes` refuses the Again only when every
  offer is under the band (`fb` `hard`: chance under aim − `SHADOW_BAND` 0.1). Then the Again waits in its queue and
  the question goes to the ordinary draw. For the fish every offer of a question has the same chance (no photo or
  specimen part in the served model), so the bracket decides only that. Step 2 made the chance read the state's own:
  a beginner's fish Again near the model's root (about 0.5 against an aim of 0.85) waits; a strong player's (0.75 to
  0.95 today) is served.
- **In a comeback** (`|c`; `model.js` `comebackOf`): «During a comeback an Again still follows a miss (it corrects it)»,
  as a comeback question, with no bracket.
- **Without a miss.** No served path proposes an Again. The whole tree's offers (`model.js` `offerCells`, stratum
  Again: every pair the player has mixed up, «no queue, no spacing, no reach coin») are logged in shadow only, as is
  PR 9's value draw on them. Duels (`CONTRAST.P` 0.1, both units met) need no miss and stay.

## 2. P6's answers [measured]

Read per subject from P6's rows; an Again is a 2-choice row that is not a duel (`|k2` without `|d`) whose two choices
are the pair of a miss within the 11 questions before it. The rows after step 2 carry no selection record in the
plan's columns (the `SEL_V` is in column AB, which the plan does not fetch), so the app build is not verified; it does
not matter here, since a comeback question keeps the baseline rule under every `SEL_V`.

| P6's fish answers | Answers | Misses | Misses followed by an Again | Delay (questions) | Agains, right | Agains after a missed Again (chain) |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-11, 14:08 to 14:14 (all comeback) | 30 | 8 | 7 | 2 (6), 3 (1) | 7, 6 right | 1 (one chain of 2) |
| Before step 2 (2026-11-06 to 11-20) | 758 | 40 | 36 | 2 (36) | 37, 35 right | 2 (chains of 2 at most) |

P6's other subjects before step 2, the same rule: corals 244 answers, 48 misses, 42 followed (2 to 4 questions
later), 42 Agains 34 right, 8 missed Agains followed by another; sea slugs 165 answers, 26 misses, 25 followed, 24
Agains 20 right. P6 has no row under the bracket outside this comeback (none between 2026-12-02 and 2026-12-10). The
log holds no other answer after step 2's merge, so nothing yet reads step 2 itself (its gate: about 1,500 answers,
LEARNING.md "The reading of `SEL_V` 5"). For scale, every fish player under `SEL_V` 4 (2026-12-08 13:00 to 2026-12-11
08:30, 4,216 answers): 831 misses, 771 followed by an Again (508 of them 2 questions later), 790 Agains, 79% right,
chains of missed Agains up to 6 on one pair.

## 3. P6's fish level after each answer of 2026-12-11 [measured]

`core.js` `replayProgress` one answer at a time, each on the state the previous left (`admin-journey-pure.js`
`jLevelGen`'s path), with the served fish model (`tools/sync/src/statemodel.gs`, `m13pdeql`) and the rules in force,
from P6's first fish answer; the stepwise replay ends where the whole replay does (1416). The level is `eloShow` of the
global level. Two other arms, reported and not built: the served model with the root's drift set to the refit's
0.000148, and the refit's whole fish model from PR #1911 (`m1dhxng1`, its root spread 0.831 and its unit parts too).

| P6's 30 answers of 2026-12-11 | Answers | Served model | Refit's drift only | Refit's model |
| --- | --- | --- | --- | --- |
| Level before | | 1512 | 1515 | 1522 |
| Misses, first-time questions | 7 | −113 (−10 to −24 each) | −36 | −37 |
| Misses on an Again | 1 | −27 | −9 | −8 |
| Right, first-time questions | 16 | +30 | +10 | +8 |
| Right on an Again | 6 | +14 | +3 | +5 |
| **Level after** | 30 | **1416 (−96)** | **1483 (−32)** | **1490 (−32)** |

Each miss costs about 20 points because the served model holds the level loosely: the root's spread after P6's 770
earlier answers is 0.44 logits (about ±150 points at 95%), and a miss at a chance of 0.9 is a surprise of 0.9. That
looseness is the drift, 0.00158 a fish answer, which REE-474 found 5 to 16 times what the log supports (#1905, H2)
and the refit sets to 0.000148. With it each miss costs 3 to 9 points. A right answer at 0.9 is no surprise, so it
moves the level by 0 to 5 under any model: the asymmetry is the arithmetic of a strong player's expected answers, and
its size is the drift's.

## 4. The 12-10 decision built now [code, simulated]

Built as "remove the post-miss trigger, keep the Again as an offer the bracket may serve": `rematchAdd` queues nothing.
Then no code path proposes an Again (section 1, "Without a miss"), and the bracket, which picks among photos of a
question already planned, cannot make one. Agains vanish until PR 10 serves the whole-tree offers, where the Again
stratum exists. Duels stay.

The rated world holds no Again, duel or comeback (`tools/ratedworld.js`), so it cannot answer this; the short check
ran in the file world instead (`tools/learnsim.js --subject fish --profiles expert,strongRA --seeds 2 --questions 200
--budget 8`, through the machine slot, rule W24; arm B a scratch copy of the app with `rematchAdd` returning at once,
`--root`). Mechanics only: the simulated players are the model's own.

| 200 fish questions, 4 runs (2 profiles × 2 seeds) | Agains per run | Duels per run |
| --- | --- | --- |
| A: the app as on main (`SEL_V` 5) | 4, 10, 6, 12 (32 of 800 answers, 4%) | 19, 17, 11, 8 |
| B: no post-miss trigger | 0, 0, 0, 0 | 15, 16, 10, 14 |

So on main a strong player does meet Agains under `SEL_V` 5 (each one 2 questions after a miss), and with the
trigger removed none at all. The question this answers (rule L11, mechanics): does an Again appear without the
trigger before PR 10? No. Nothing here says what either arm teaches.

## 5. Limits

- One player, one session of 30 answers, all in a comeback: nothing here reads the bracket's own effect on Agains.
- The Again is recognised from its choices, not from the selection record (column AB is not in the fixed plan).
- The level replay starts each arm from the same rows with the model swapped; the refit's model is the branch's, not
  served, and its fingerprint was set to the served one in a scratch copy so the rules in force accept it.
- P6 is a label of this extract only; another extract may number the players differently.
