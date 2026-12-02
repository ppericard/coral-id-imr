# Players of every level: pace and challenge across subjects and starting levels (study, 2026-12-02, Fable)

**Status: a read-only design study for REE-191 (docs only).** It changes no code, no sheet tab and no rule, and it
decides nothing: Pierre's choices are in section 9. Written on 2026-12-02 (Manila evening) against `origin/main` at
`95d6fb02`.

**Where it stands among the earlier work.** Pierre's question of 2026-11-26 14:07 («est-ce qu'on a eu une vrai
réflexion globale sur comment garder intéressés les joueurs de tout niveaux? Ca mérite une étude multi-modèle ça»)
already has two studies of 2026-11-27 (A and B, summarised on REE-191) and an outside review, and Pierre answered part
of them on 2026-12-01 (section 3). This study is a later view, not a blind first one. It takes what has changed since:
a new cohort that started corals on 2026-12-01, and the engine work of 2026-12-02 (REE-373, REE-376, REE-374,
REE-377). It does not redo any of them. It answers REE-191's Next action: compare pace and challenge across subjects
and starting levels, including a mid-level player overwhelmed after a run of unlocks, and say what is still open.

**Labels (rule W11).**

- **[measured: source]**: a figure measured on the real answer log by the study named. This study measured nothing
  new on the log (section 2 says why).
- **[code]**: read in the code or the docs at `95d6fb02`. **[rule]**, **[decided]**: a standing rule, or Pierre's
  dated words.
- **[research]**: a published source. "abstract" means its abstract was read today through a research search tool;
  "as cited" means it is quoted from a repo document that read it; "not re-read" means the standard reference.
- **[inference]**: this study's own reasoning.
- Each idea says whether it is **taken** from a source, **adapted** from one, a **combination**, or **new**
  (Pierre, 2026-12-02 06:08 and 06:11, on REE-374's study; applied here by the task's brief).

Players are pseudonyms (rule D2). N1, N2 and N3 are the three players who started corals on 2026-12-01 (P1 to P3 in
REE-191's cohort reading and in the REE-374 study). Labels quoted from the fast-learner note (#1503) keep that note's
numbering and are always written "#1503's P10".

## 1. The summary (two minutes)

### 1.1 The reading

1. **The engine now protects a player who falls behind in three ways, and still has nothing for one who runs ahead.**
   Behind: the opening hold (which reads the full prediction since REE-376), the hold's easier questions, and "within
   reach" (REE-373) [code]. Ahead: where a unit's ability is 1.5 or more, answers are right 90% of the time against an
   aim of 75 to 85% [measured: REE-374 study, section 4.1]. The two selectors now run in shadow (REE-377); the upper
   side was left to be tested later [decided: 2026-12-02 07:28].
2. **The level is a claim about every unit, built from the few units met.** For the first 100 to 300 answers it cannot
   tell a good eye from an expert [measured: #1503; Pierre, 2026-11-23 20:49]. Every new unit still inherits that
   claim: a unit never answered starts from the global level, trusted by the number of answers, not by the number of
   units they came from [code: `playerStart`]. This is the mechanism left behind the mid-level player's collapse after
   a run of unlocks. The first-launch fallback card already guards against it (10 units met, and a fit on each unit's
   first answer); the start of a new unit does not [code].
3. **The subjects differ in where a strong player's challenge can come from, never in the rule.** Corals: look-alikes,
   one view alone, typed names. Fish: hard photos do not resist the fast starters (94% right); only the lower ranks do
   (70%), and they are 1 to 5% of their questions. Sea slugs: the hard content is thin (15% of photos under ease 4)
   [measured: #1503].
4. **Progress and challenge are two different things for a strong player.** She answers 89 to 97% right, and her
   shown % at 200 answers is about 24 in corals and 30 in fish (group medians) [measured: #1503]. The engine is too
   easy and the progress too slow at once. The typed trial decided on 2026-12-01 acts on both.
5. **The research does not support one "right difficulty" for everyone.** Help for novices matters more than removing
   help for experts; an easy start keeps beginners in their first answers; boredom lasts and harms more than
   frustration; a difficulty the player chose motivates where the same difficulty assigned does not; novelty and
   visible progress carry interest beside difficulty (section 5).

### 1.2 The principle proposed

**Automatic and cautious for everyone; fast and explicit for those who ask.** The engine raises the challenge on a
unit only from that unit's own evidence, and carries a level over to new units only as far as its breadth allows. A
player who wants more, sooner, takes an explicit, opt-in route: the placement test first, a time attack later. It is a
**combination**: per-unit evidence is where studies A and B converged; the opt-in route follows the experiments on
chosen against assigned difficulty (Lomas et al. 2017) and the asymmetry of the expertise reversal effect (Tetzlaff et
al. 2025); the placement test is already decided. Section 9, question 1, puts it to Pierre.

### 1.3 The options, and what is recommended

| | Option | Label | Recommended | Waits for |
| --- | --- | --- | --- | --- |
| A | A new unit starts from the level as far as its breadth allows (units answered, not answers) | Adapted | A design note and a mechanics run; a build only on Pierre's yes | Probably a rules version (rule D5) |
| B | The "ahead" side: questions that are too easy | Taken (already studied) | No new build; add declared readings to REE-377's first log reading | REE-377's record in the log |
| C | One ladder of challenge per unit: typed (decided), then finer ranks in a continuous form, then timed | Combination | Finer ranks after REE-26, in the continuous form | REE-26; Q382 is Pierre's |
| D | Time attack: an occasional timed format in the quiz, and a separate game | Adapted | A design note under rule L8 as amended; its own format, out of the response-time signal | REE-338, REE-343, REE-26 |
| E | The placement test as the declared fast lane, with its re-offer | Taken and adapted | Build as decided; re-offer on the player's own words or a measured "ahead" | REE-112's build |
| F | Questions that do not count | Kept concept | No new probe; reuse one of the three treatments the engine already has | Pierre's reading of Q385 |
| G | Progress shown at the player's pace, without speeding up the bar | Adapted | A mock-up of the unit's steps and of "the challenge rose here" | Screens to look at first |
| H | Beginners | | Nothing new now: the changes of 2026-12-02 first, then a reading at their gate | The cohort's next answers |

### 1.4 Where this study is unsure

- **Whether the unlock collapse still happens.** Every deep dip in the log predates 2026-11-12, when the offer card
  for "Open all" was removed. N1's slide on 2026-12-01 has another shape (no fast openings). Three new players cannot
  say.
- **The size of anything.** No figure here forecasts an effect. Every number proposed is a starting value from logic
  or a source (REE-55).
- **The outside studies.** Most of the research is on facts, arithmetic or games, with thousands of learners. Reef ID
  has about 18 players and a visual task. The nearest published settings are the butterfly-genera studies (Mettler &
  Kellman 2014; Blalock 2022).

## 2. What was read, and how

- **Linear** (2026-12-02, about 22:10 Manila): REE-191 in full with its 22 comments; REE-374 with its comments;
  REE-377, REE-112, REE-147, REE-78, REE-253, REE-26 and REE-16 (descriptions).
- **Studies A and B of 2026-11-27**: their summaries on REE-191 only, which the comment list returns. Their Drive
  documents were not opened. Figures taken from them are labelled so.
- **The outside studies.** No outside study of REE-191 was opened. The outside reviewer's own short comments on
  REE-191 and REE-374 are in the comment lists and were seen there; nothing here rests on them.
- **Docs**: AGENTS.md, tools/agent-brief.md, rules L1 to L15, docs/LEARNING.md ("What each number measures" to "The
  first-launch question", "The rank share", "Fish on the same model"), docs/ANSWERS.md (the entries of 2026-11-12,
  2026-11-16, 2026-11-23, 2026-11-26 and 2026-12-01 cited below), docs/STATUS.md.
- **The earlier studies in the repo**: [the fast-learner note](2026-11-23-fast-learners-hard-questions.md) (#1503),
  [the question-selection study](2026-12-02-question-selection-study-fable.md) (REE-374) and
  [the selection record's design](2026-12-02-selection-record-design.md) (REE-377, its sections 1 and 2).
- **Code** at `95d6fb02`: `core/ability.js` (`ELO`, `abilityOf`, `levelMove`, `eloStep`, `playerStart` as LEARNING.md
  describes it), `core/pulse.js` (`PULSEQ`), `model.js` (`TYPED`, `typedP`), `tools/learnprof.js` (the profiles).
- **The real log.** No answer row was read. The log is 8,349 rows and the connector returns them into the session;
  the REE-374 study and the REE-373 replay read all of it today, and their figures are cited. One thing was read
  through the Google Sheets connector, read-only (rules D1, D2): the tab list of the sync sheet and the Kind column of
  its Events tab (1,307 rows; no name, no device id, no answer). It shows that the one-tap questions have a few
  hundred answers logged. They were not read; section 8 names the measure.
- **Research**, public query terms only (rules C2, C7): section 5 and the references. Seven searches on a research
  search engine; abstracts read, no full text.

## 3. What is decided or built since 2026-11-26

So that nothing below is proposed twice (REE-367).

| What | State on 2026-12-02 | Source |
| --- | --- | --- |
| Typed questions keyed on each unit's ability | Decided as an automatic, reversible trial: up to 30% typed on a unit with ability 1.5 or more from at least 2 right answers (starting values), beginners unchanged. Not built: `typedP` still reads the unit's bar only | Pierre, 2026-12-01 19:58: «je suis d'accord avec un essai automatique réversible. C'est une bonne idée.»; [code] |
| The placement test | A first, imperfect test is built now from the difficulty already estimated; the calibration target drops to 10 answers a photo if anything still waits on it. Not built yet: REE-112 is in Backlog and the app's code holds no such test | Pierre, 2026-12-01 19:58 (docs/ANSWERS.md); [code] |
| Speed challenges | Allowed: rule L8 forbids rewarding time spent or days played, not answer speed. A speed format is treated apart in the difficulty computation and in what is concluded from it | Pierre, 2026-12-01 19:58; rule L8 |
| Time attack, its two forms | To think through: an occasional format in the general quiz, and a separate game. This study is where REE-147 asks for it | Pierre, 2026-11-26 17:46 (docs/ANSWERS.md) |
| Questions that do not count | The concept is kept; nothing is built | Pierre, 2026-11-23 21:22: «garder l'idée du concept» |
| Finer ranks sooner for a strong player (input (b)) | Open. One rule for every subject. Both studies of 2026-11-27 put it after REE-26 | Pierre, 2026-11-23 21:22; REE-191, 2026-12-01 |
| A unit out of reach is set aside softly; an Again out of reach waits | Merged (REE-373, #1701), one switch (`REACH`) | Pierre, 2026-12-02 07:28: «1 oui», «4 oui» |
| The opening hold reads the full prediction | Merged (REE-376, #1706) | Pierre, 2026-12-02 07:28: «2 oui» |
| Both selectors in shadow, and a selection record in the log | Step 1 merged (#1720, on the device, in memory); the log part follows | Pierre, 2026-12-02 07:28: «3 ok», «5 ok» |
| The two-way loop; the format chosen by the same rule | Not asked: tested later; with REE-362 | REE-374, comment of 2026-12-02 07:28 |
| The "Offer to open all" card | Removed on 2026-11-12. "Open all" itself stays as a tap | Q337 (a), #852 |
| RAs play when they want | Nothing can be asked of them | Pierre, 2026-12-01 13:29 |
| A cohort mixes levels | True beginners and people who know corals or fish well | Pierre, 2026-12-01 13:25 |

## 4. The map: pace and challenge by starting level and by subject

### 4.1 Who plays

Three typical players, one algorithm (LEARNING.md "The players we design for"): a complete beginner, an RA after one
lecture, an expert. The first-launch question gives each a start: "new" (prior 0, the basics offered), "IMR" (0.5),
"know well" (1.25) [code: `CHOICE`]. A real cohort mixes them [decided: 2026-12-01 13:25], and the declared answer can
be wrong: N1 answered "IMR" and played as a true beginner [measured: REE-373's replay table, LEARNING.md "Within
reach"].

### 4.2 By starting level

"Challenge" is the realised right rate against the aim (85% under a level of 0.5, 75% from 1.5). "Pace" is how the
shown progress moves. Each cell names its source.

| | Answers 1 to 50 | Answers 51 to 300 | The long middle |
| --- | --- | --- | --- |
| **A true beginner** | Four units on cards, questions with two plausible choices. N3 ("new"): 86% right. N1: 80%. Nine earlier players pooled: 88% [measured: REE-191, 2026-12-01] | N1 slid to 72, 72, then 66% by 50 answers, 55% on the last 20; N3 fell to 71% at 101 to 135. Four of 11 earlier players had a 50-answer stretch at 66% or under in their first 200, and each was back up in the next stretch [measured: REE-374 study, 5.2] | Not observed: no true beginner has gone far yet |
| **A mid-level player** (a good eye, or an RA after the lecture) | For most players the level reaches 1.5 within 10 to 30 answers, on the 6 to 11 units met by answer 50: the aim drops to 75% and every new unit starts with traps. Their first 50 answers look like an expert's (92 to 98% right) [measured: #1503] | The gap shows when many units are in play. #1503's P10: 8 to 31 units between answers 50 and 100, 94% then 55% right on informative questions. #1503's P8: the evidence reversed between answers 200 and 300, at 25 to 33 units. 4 of 22 player-subjects fell from 90-95% to 55-60% after 14 to 30 new units, all started before 2026-11-09 [measured: #1503; study A] | Every level: sessions end on a miss far more often than chance, 29 of 72 against 12 predicted [measured: study B] |
| **An expert** | Expected 0.83 to 0.86, right 0.96 to 0.97: too easy. Almost no easy format (5% of coral answers) [measured: #1503] | Corals: look-alikes start to resist at 51 to 100 (88%) and reach the aim's neighbourhood at 201 to 300 (82%). Fish: 89 to 94% right from answer 51 to 300. Shown % at 200 answers: about 24 (corals) and 30 (fish) [measured: #1503] | Typed questions were 0 to 7% of any player's answers; two fish players stayed at 18 of 20 or more for 380 and 540 answers in a row [measured: study B] |

What the table says [inference]:

- **The beginner's risk is early and visible** (a slide under the aim). Three mechanisms now act on it (section 1.1).
  Their effect on real beginners is not yet known.
- **The mid-level player's risk comes later and from breadth.** The engine believes the first units and applies that
  belief to the next ones.
- **The expert's cost is silent**: nothing fails, the questions are too easy and the % barely moves. One RA said it
  aloud on 2026-11-21 (REE-191's description), and tapped "Bored" once around 55 fish questions.

### 4.3 By subject

One engine, different content (rule S1). What differs is where a harder question can come from.

| | Corals | Fish | Sea slugs |
| --- | --- | --- | --- |
| Units and ranks | 45 game genera, one rank today (species may come) | Families, then scientific genera and species under the rank share | Several ranks, the finer ones under the rank share |
| Views | Colony and close-up: "one view alone" is a lever | One photo | One photo |
| Log on 2026-11-22 | 3,971 answers, 15 players (4,643 and 18 on 2026-12-01) | 3,537 answers, 9 players | 168 answers, 2 players |
| Does the early level predict the later one? | No: Spearman 0.05 at answer 50 (8 players) | Yes, 0.86 (7 players), with one player who looked expert for 200 answers | Not measurable |
| What resists a fast, right starter | Look-alike choices, from answers 51 to 100; 82% at 201 to 300 | Not the hard photos (346 of 369 right). The lower ranks (16 of 23 right), 1 to 5% of their answers | One player: 5 photos under ease 4 in 165 answers |
| Content limit | A genus's photos span about 0.8 logits (study A). For some genera every photo was above a beginner's reach (N1's Millepora, Montipora); Pierre, 2026-12-02 05:58: not a photo defect, the engine must not force those genera | 71% of 25,148 photos are under ease 4: plenty of hard photos | 15% of 3,014 photos under ease 4; 4 of 33 families have none |
| Level-change cards at 40 and 60 answers | On | Off (`startFb` false) | Off |

Sources: [measured: #1503, sections 1 to 3; REE-374 study, section 2]; [code: LEARNING.md "Fish on the same model",
"The first-launch question"].

- **Fish and sea slugs have no guard on a wrong first-launch answer** today (the cards are off until their levels are
  better calibrated) [code]. The new cohort starts fish early next week (docs/STATUS.md).
- **Guiding aim 3 holds per subject**: an expert cannot be challenged with photos that do not exist, and a beginner
  cannot be eased with photos that do not exist. The rule can be one; its result will differ by subject, and that is
  not an exception [inference].

### 4.4 The mid-level player after a run of unlocks

Pierre, 2026-11-09 16:30: a middling player with few genera open gets everything right, the engine opens many genera
in a row, «et du coup, boum, … notre taux de réussite s'écroule pendant un certain temps»; find a way to soften it
«sans pour autant freiner trop les vrais experts».

**The mechanism, step by step** [code, then arithmetic]:

1. The first units a path opens are the easiest and most common. A player with a good eye answers them right. Four
   coral players had a level of 1.9 or more at answer 50, and two of them ended under 0.7 [measured: #1503].
2. A unit never answered starts at `START.W` × (m · level + `START.N` · p) / (m + `START.N`), W 0.8, N 10, at most
   1.5, **m being the answers so far**. After 50 answers at a level of 2.3 that is 1.5, whatever number of units the
   50 answers came from.
3. At 1.5 the new unit's first question has three look-alike traps, is a single view about two times in three, and
   its photo is aimed for a 75% chance at that ability [code: `FORMAT`, `aimOff`].
4. If the player's true ability on that unit is near 0, the same question is right about half the time (0.25 + 0.75 ·
   σ(−0.8) ≈ 0.48, format offsets left out) [arithmetic]. #1503's P10 was at 55% [measured].
5. Each such unit corrects itself in two or three misses (the first steps are large, `ELO.kmax` 0.8). The misses also
   lower the level, which pulls every unit with few answers down and raises the aim [code: `levelMove`, `aimOf`].

**What limits it today** [code]:

- The opening pace (3 new units per 15 answers at most), the work-in-progress limit (no opening while 8 units are
  shaky), "an opening only after a right answer", and the opening hold. The hold now sees the misses it used to miss
  (REE-376).
- "Open all" skips the pace. Its offer card is gone; the tap remains, with its "One at a time" card after a bad run.
- "Within reach" then keeps the worst units from being asked again and again (REE-373).

**What the log shows.**

- The four deep falls all started before 2026-11-09, and three opened 5 units within 5 answers, which looks like
  "Open all" [measured: study A; its guess]. The read-only study of 2026-11-12 found that 4 of the 9 players who
  accepted the offer card fell clearly over the next 30 answers (right % −13.5 points, as REE-191's description
  reports it), and the card was removed.
- Since then almost nobody started a subject until 2026-12-01. N1's openings were not fast (9 units by answer 50, 13
  by 100) [measured: REE-191, 2026-12-01]. Most of N1's units started between +0.4 and +0.8 and all of them fell,
  one to the floor of −1.5 [measured: REE-374 study, 4.5]: an over-rated start, from the declared answer and the
  first easy units, not a run of unlocks.

**What is left** [inference]. The pace of openings is bounded. The start of each new unit is not: step 2 trusts the
level by answers, and a level built on 8 units says little about the 37 others (#1503: in corals the level at answer
50 does not predict the later level). Option A is about that step only.

### 4.5 Progress at the player's pace

- The bar of a unit reads the player's own answers on that unit and nothing else (rule L9). One right answer among
  four choices proves little, so a strong player's bars rise slowly; in fish the score's structure adds a cap
  [measured: the 2026-11-21 study].
- The typed trial is the decided answer: a typed right answer has no guess rate, so it moves the bar faster (3 right
  answers to 50% instead of 5; a strong player's coral % at 200 answers from about 33-36 to about 45-55, a model's
  rough size) [the 2026-11-21 study, as cited on REE-191].
- The placement test brings the challenge sooner, not the % (25 answers over 40 genera barely move a bar) [#1503].
- The bar itself should not be sped up for its own sake. The ledger records Pierre's preference for a progress that
  moves too slowly over one that moves too fast and must be lowered later (Q155, 2026-11-06, about the bar's
  calibration; quoted in English there).
- So "at their pace" has two parts [inference]: evidence that is worth more per answer where the player is strong
  (typed, then finer ranks), and showing the steps that already move fast (option G).

## 5. Outside research

### 5.1 Help for novices matters more than its removal for experts

- **Tetzlaff et al. 2025** [research, abstract], a meta-analysis of the expertise reversal
  effect (60 experiments, 5,924 participants): learners with low prior knowledge learn better with high assistance
  (d = 0.505), learners with high prior knowledge with low assistance (d = −0.428), and «providing novices with
  assistance has a stronger effect than withholding assistance from experts». Less clear for younger students and for
  the humanities and languages.
- **Kalyuga 2007** [research, abstract]: instruction should be tailored to the learner's expertise as it changes; help
  that is essential for a novice becomes redundant for an expert.
- **Reading for Reef ID** [inference]: when the engine must err, erring towards the beginner costs less. The cards,
  the easy wrong choices and the two-view questions are assistance; the engine already fades them with each unit's
  ability (`FORMAT`). The principle of section 1.2 extends that fading to the start of a new unit.

### 5.2 Easy keeps beginners at first; harder keeps and teaches later

- **Papoušek, Stanislav & Pelánek 2016** [research, as cited in the REE-374 study]: with target error rates from 5 to
  50% over 37,000 learners, easier questions kept more learners over the first 10 answers (89.2% against 81.2%);
  harder ones brought more of them back later and taught more.
- **Papoušek & Pelánek 2015** [research, as cited there]: moving the target with the success rate on the last ten
  questions raised the median number of answers from 21 to 28.
- **Lomas et al. 2017** [research, abstract]: in an online educational game, «when difficulty was blindly assigned,
  the easiest games were most motivating».
- **Jansen et al. 2013** [research, as cited in the REE-374 study]: in Math Garden, children given a higher success
  rate attempted more problems and improved more.
- **Reading** [inference]: the upper side ("harder for those ahead") should not act in a player's first answers of a
  subject, and should be paid from a surplus of success, as study B said from the session-ending measure.

### 5.3 Balance of challenge and skill: weaker than its reputation

- **Fong et al. 2015** [research, abstract], a meta-analysis of 28 studies: the relation between challenge-skill
  balance and flow is moderate, smaller with intrinsic motivation, weaker in work and education; clear goals and a
  sense of control are «robust» contributors beside it.
- **Cutting et al. 2023** and **Deterding et al. 2023** [research, abstracts]: two preregistered experiments (n = 311
  and 309) with an opponent tuned by software found no effect of the difficulty-skill ratio on enjoyment, engagement
  or play behaviour, and no uniform inverted U. The second proposes novelty and progress among the alternative
  factors.
- **Abuhamdeh et al. 2012** [research, abstract]: in internet chess, games against stronger opponents and
  close games were enjoyed more. Chess players chose the activity; the effect depended on intrinsic motivation.
- **Jin 2012** [research, abstract]: highly skilled players report more flow under higher challenge; players of low
  and moderate skill report less.
- **Reading** [inference]: "keep everyone at 80%" is not a sufficient theory of interest. The aim stays as decided;
  this study adds nothing to it. What the sources add beside difficulty: choice, novelty, progress that can be seen.

### 5.4 Boredom lasts

- **Baker et al. 2010** [research, abstract], three learning environments, two countries (one the Philippines):
  boredom «was very persistent» and was associated with poorer learning and with gaming the system; frustration was
  less persistent and less associated with poorer learning. They ask for effort on detecting boredom.
- **Reading** [inference]: the expert's silent cost in section 4.2 is not a comfort. The engine asks the question
  already ("Right now I feel: Bored / In the zone / Struggling", `core/pulse.js`) and nothing reads the answer.

### 5.5 Chosen difficulty

- **Lomas et al. 2017** [research, abstract], over 20,000 play sessions: «Moderately difficult levels were most
  motivating when self-selected; yet, when difficulty was blindly assigned, the easiest games were most motivating.»
  Moderate novelty was optimal; suspense in close games helped.
- **Tyni et al. 2024** [research, abstract], a bird-picture matching game, 66 sessions: voluntarily raising the
  difficulty raised intrinsic motivation scores; badges and points made no significant difference.
- **Reading** [inference]: rule L3 forbids an Easy/Medium/Hard selector, and nothing here proposes one. An explicit
  challenge the player opts into (a placement test, a time attack) is a different object: one decision, a bounded
  event, the same engine afterwards.

### 5.6 Starting a learner or a unit with little evidence

- **van der Velde et al. 2021** [research, abstract]: in an adaptive fact-learning system, starting
  from informed predictions (per learner, per fact, or both) instead of a default improved accuracy during the session
  and retention after it, «provided that there was sufficient variability in the difficulty of the study material».
- **Pelánek et al. 2017** [research, as cited in LEARNING.md]: a global skill plus a correction per concept; the
  engine's `levelMove` is that model.
- **Partial pooling** [research, not re-read: Efron & Morris 1977; Gelman & Hill 2007]: how far a group's mean can be
  trusted for a new group depends on the number of groups observed, not on the number of observations inside them.
  Fifty answers on 8 units are 8 observations of "how good is this player on a unit", not 50.
- **Reading** [inference]: step 2 of section 4.4 counts answers where the statistics count units.

### 5.7 How many units at once

- **Blalock 2022** [research, abstract], learning butterfly species with flashcards: starting with three items and
  adding one when an item is mastered taught as much as keeping all items from the start; starting with all and
  dropping the mastered ones was worst at the immediate test, and the difference was gone a week later. Cognitive
  ability changed nothing.
- **Mettler et al. 2020** [research, abstract]: adaptive spacing beat random schedules, with or
  without mastered items dropping out.
- **Reading** [inference]: the progressive path (add units as the ones met become solid) stands on published ground,
  and nothing there argues for opening faster or slower. The risk is in what is believed about a new unit, not in the
  count of units.

### 5.8 Recall, finer categories and speed as the expert's ladder

- **Typed against chosen** [research, not re-read: Roediger & Karpicke 2006; Kang, McDermott & Roediger 2007]: recall
  practice teaches more than recognition, and is harder. LEARNING.md "Typed questions" rests on it.
- **Papoušek, Pelánek & Stanislav 2014, §5.3** [research, as cited in the REE-374 study]: the number of options is
  chosen so that the success lands on the target, with an open question when the item is still too easy. Pelánek et
  al. 2017 measured that this step, not the choice of the item, is the one related to learning.
- **Fluency** [research, abstracts: Kellman et al. 2018; Kellman 2013; Mettler & Kellman 2014]: perceptual and
  adaptive learning modules (dermatology, histology, radiology, electrocardiography; butterfly genera in the
  laboratory) use accuracy **and speed** to pace practice and to define mastery, and report gains in both that last.
  A related trial in ophthalmology (Ahmad et al. 2023, abstract) found fluency kept at one month only by the module's
  group.
- **Speed changes the answer itself** [research, abstract: Devine et al. 2024]: near a goal, with the goal visible,
  people answer faster by lowering their caution. An answer given against a clock is not the same evidence as an
  answer given freely.
- **Reading** [inference]: speed is a sound expert's challenge and a published mastery criterion, and Pierre's
  condition of 2026-12-01 (treated apart in the difficulty and in the conclusions) is what the literature would ask.

### 5.9 Progress that can be seen

- **Devine et al. 2024** [research, abstract]: the effort rose near the goal only when participants were shown how
  near they were.
- **Osawa et al. 2025** [research, abstract; an experiment on imagined scenarios]: far from the goal, counting what
  remains lowers motivation unless there are subgoals.
- **Deterding et al. 2023** [research, abstract]: progress named among the candidate drivers of engagement.
- **Reading** [inference]: a strong player whose % barely moves is far from a goal with no subgoal in sight. Showing
  nearer steps is cheap and does not touch the bar.

## 6. The frame

1. **One ladder of challenge per unit, climbed on that unit's own evidence** [combination; decided in part]. Today:
   easy wrong choices, then look-alike traps, then one view alone, then typed names, then the exam [code]. The typed
   trial puts "typed" on the ability's side of the ladder [decided]. Finer ranks and a timed format are the next
   rungs. A good eye on a few distinctive units climbs on those units only. Pierre observed on 2026-11-23 20:49 that
   fast right answers on the first easy families do not reveal an expert; reading it as "conclude nothing about
   units not yet met" is this study's step, not his words [inference].
2. **A level carried to new units as far as its breadth allows** [adapted]. Option A.
3. **An explicit fast lane** [taken and adapted]. The placement test asks hard questions over many units to whoever
   wants it; its re-offer comes when the player says so or when the engine sees a surplus.
4. **Both sides of the aim measured before the upper one is built** [decided]. REE-377.
5. **Progress shown where it moves** [adapted]. Option G.

Nothing in the frame names a subject (rule S1), reads time between sessions (rule L1), rewards time spent (rule L8),
tunes a value on today's players (REE-55) or spends the exam reserve (Q385).

## 7. The options

### A. A new unit starts from the level as far as its breadth allows

- **What.** In `playerStart`, the weight of the global level against the first-launch prior grows with the units the
  level rests on, not with the answers. Starting form, from logic, to settle in a design note: m becomes the number
  of units answered. With 8 units at a level of 2.3, a new unit would start at about 0.8 for a player who said "new",
  1.0 for "IMR" and 1.4 for "know well", against 1.5 for all three today [arithmetic from `START`]. With 30 units
  the three are within about 0.1 of each other again, near today's cap.
- **Label: adapted.** Partial pooling (section 5.6); cold-start mitigation (van der Velde et al. 2021); and the
  engine's own guard on the "higher" fallback card (`CHOICE.MET` 10 units, `levelFit` on first answers), which
  already says that doing well on the few units met proves little.
- **Benefits.** The mid-level player's new units start with fewer traps and easier photos until breadth is there.
  The declared answer weighs more while breadth is small, which is its role (rule L10). A placement test taken gives
  breadth at once (its answers count as evidence on locked units, rule L4), so the fast lane and the cautious start
  fit together. No new constant; `START.N` (10) would then count units where it counts answers today, and whether
  10 is still the right starting value belongs to the design note (a starting value from logic, REE-55).
- **Risks.** A real expert who answered "new" waits for breadth before every new unit starts hard: slower by one or
  two easy questions a unit over the first ten to twenty units [inference, not measured]. This is the «freiner les
  vrais experts» side, bounded by the first-launch answer and the test. It changes the ability a replay rebuilds, so
  probably a rules version per subject (rule D5) and the sheet's copy of the core: costly to undo.
- **Dependencies.** A design note; a mechanics run (section 8); Pierre's yes before any build.
- **Alternatives.** (A0) Nothing: the hold and "within reach" bound the damage; read the measure of section 8 first.
  (A2) A generous first question on every new unit for everyone: simpler, and it costs every expert one easy question
  per unit for good.

### B. The "ahead" side

- **What.** Nothing new to build. REE-377's first log reading gets three declared readings for players ahead: the
  share of draw questions whose served prediction is over 0.93, by level band; the blocks of 20 answers at 18 or
  more; whether each shadow selector would have served a harder question there. The upper side of the loop is then
  decided with the choice of the selector.
- **Label: taken** (Papoušek & Pelánek 2015; the REE-374 study's pieces A and B).
- **Benefits.** No second mechanism beside the one being measured (rule L11). The cost is a few lines in a Data
  issue.
- **Risks.** It waits for answers; strong players stay under-challenged meanwhile, apart from the typed trial.
- **Dependencies.** REE-377's record reaching the log.

### C. Finer ranks as a rung of the same ladder

- **What.** Input (b), in a continuous form: the share of questions that go to the units hanging from a level reads
  each parent unit's own evidence (how well it is known and how well measured), instead of counting parents past the
  Advanced threshold. No threshold on the player's level, no count of 200 answers, no subject named.
- **Label: combination.** Fading assistance with expertise (section 5.1); the format chosen so that success lands on
  the target (section 5.8); study A's continuous form.
- **Benefits.** It serves the one place where the fish experts met resistance. A subject with one rank is untouched
  until it gets a second one.
- **Risks.** It moves Q382's «tant que les autres niveaux … ne sont pas maîtrisés» from a threshold to a slope: his
  to decide. A wrong pick across ranks is REE-26's open question; building before it would score those answers under
  a rule about to change.
- **Dependencies.** REE-26; the typed trial's first reading.

### D. Time attack: the two forms (REE-147)

**In the quiz, now and then** [adapted: fluency as a mastery criterion, section 5.8]:

1. **Where**: only on a unit the player is strong on, read from the same per-unit evidence as the typed trial. A
   beginner never meets it.
2. **Announced**: the question says it is timed before the photo shows, and the clock starts when the photo is on
   screen (REE-338, REE-343).
3. **Its own format**: its own offset, fitted like any format, after the observation period decided for new formats
   (Pierre, 2026-12-01 19:43, REE-362: observed without counting first, then counted even if roughly calibrated).
4. **Out of the response-time signal**: its seconds never enter the player's median nor the weight of the answer
   (rule L8 as amended; REE-16).
5. **Counted in the hold** like any question once it counts, so a missed one is followed by easier questions.
6. **The limit**: a starting value from the player's own usual time on that format, not a fixed number of seconds
   for everyone [inference: a fixed limit measures the phone and the reader as much as the knowledge].
7. **What running out of time means**: a miss on the unit, or nothing. It names no unit, so it is never a false alarm
   (rule L2). REE-26 covers what a wrong answer changes; this case belongs there.

**A separate game** [adapted]: opt-in, on unlocked units only (rule L4), its answers logged under their own mode and
kept out of every estimate at first. A personal best measures fluency, not time spent; whether it may be shown is
Pierre's reading of rule L8 (REE-164 is the neighbouring issue).

- **Benefits.** A challenge that needs no new photo (guiding aim 4), where photos do not resist (fish).
- **Risks.** Rushing as a habit could lower the player's usual time and blur the response-time signal even with the
  timed seconds kept out [inference]; the reading at the gate should watch the untimed median before and after.
- **Dependencies.** REE-338, REE-343, REE-26, the id scheme (REE-256). A design note first.

### E. The placement test as the fast lane

- **What.** Built as decided. This study adds three points to its design:
  1. **Its question set** aims at breadth: about 25 units, look-alike pairs, the hard units, lower ranks where the
     subject has them, typed where possible (#1503's finding).
  2. **Its re-offer card** (Pierre, 2026-11-23 21:22: conditions to define, among them a success well above the aim
     and the one-tap answers) reads the player's own words first: "Bored", "Too easy", "Want harder photos? Yes"
     (`core/pulse.js`). The measured "ahead" of option B is the second trigger. "Too hard" leads to the existing
     gentle offer (the basics, a lower start), not to the test. That offer exists for the corals only today (the
     level-change cards are off in fish and sea slugs, `startFb` false).
  3. **What its result sets**: the first-launch variables (rule L10), and, with option A, the breadth its answers
     bring.
- **Label: taken** (adaptive placement, decided) **and adapted** (chosen difficulty, section 5.5; boredom, 5.4).
- **Benefits.** The only route that asks hard questions over many units early, at no cost to those who skip it.
- **Risks.** A first test from rough difficulties places roughly (#1380); its guard against a lucky start carries the
  weight. In fish and sea slugs the level-change cards are off, so the test would be those subjects' only correction
  of a wrong first-launch answer.
- **Dependencies.** REE-112's build.

### F. Questions that do not count

- **What exists**: three treatments. Never counted (the wink) [code]. Observed, then counted (a new format's first
  period) [decided: 2026-12-01 19:43, REE-362; not checked in the code]. Counted as evidence, never as the path (a
  live game today, the placement test once built: rule L4) [rule].
- **Recommended.** No fourth treatment and no probe now. A future need picks one of the three.
- **Open.** Whether Q385 («Je pensais qu'on gardait des photos pour la fin») is about the reserve's photos only is
  still Pierre's to say. His condition of 2026-11-23 about the local success rate is recorded as not settled
  (docs/ANSWERS.md); this study does not use it as a rule.

### G. Progress shown at the player's pace

- **What.** Two displays, to mock up before anything is built: the rung a unit has reached on its ladder (choices,
  look-alikes, one view, typed, exam), and one line when the engine raises the challenge on a unit (study A's V2).
  The bar is untouched.
- **Label: adapted** (section 5.9).
- **Benefits.** A strong player sees movement from her first right answers on a unit. A beginner sees nearer steps.
- **Risks.** One more thing on a phone screen. The My progress page has a "Next step" line since #1688, and
  today's screens were not looked at for this study.
- **Dependencies.** Screenshots of today's app first (Pierre, 2026-11-26 17:46, on REE-70: «T'as vérifié que c'était
  toujours valable encore maintenant?»).

### H. Beginners

- **Nothing new now.** Three changes for them merged today. Adding a fourth before the first three are read would
  make none of them readable (rule L11).
- **A watch list for the next reading** [measured where cited; no change proposed, REE-55]:
  - a declared answer that does not fit (N1): whether the gentle "lower" card showed at 40 or 60 answers was not
    checked;
  - the Agains (24% of N1's answers at 54% right, REE-374 study), now gated;
  - sessions that end on a miss (study B), to read again by level;
  - the two-choice offset, possibly generous for beginners (REE-191, 2026-12-01, point e).

### What is not proposed

Streaks, decay, rewards for coming back or for time spent (rules L1, L8); an Easy/Medium/Hard selector (rule L3); a
faster or slower opening pace for anyone (section 5.7; the 2026-11-21 study measured about 4 points before 150 answers
and nothing after); harder questions at a fixed rate; evidence-only probes inside the quiz (#1503); any fitted value
(REE-55); any question from the exam reserve (Q385).

## 8. Checks (rules L11 and L12)

**A mechanics question for option A**, for a simulation, named before any run: *with a new unit starting from the
level by units answered, does a learner who knows some groups of units and not the others stop collapsing when units
of the other groups open, and how many answers later does a uniform expert reach look-alike traps on a new unit?*
The simulator has such a learner for the corals (`tools/learnprof.js` `spotty`, `strongBack`) and experts.
Failure-sized thresholds to declare first: the spotty learner more than 10 points under the aim over 50 answers after
openings where today's start is too; a unit that never reaches traps; the expert's first trap on a new unit more than
5 answers later. Both learners (item and count). If today's start does not make the spotty learner fall in the first
place, the run says "the simulator cannot see this" and stops (rule L11). It decides mechanics only.

**The real log**, read per player and by subject, descriptive. Reading 2 waits for the selection record (REE-377).
Readings 1, 3, 4 and 5 need no new field and could be made on today's log; this study did not make them (section 2).

1. **New units**: the first 5 answers on each newly opened unit, right against the served prediction, by the number
   of units the level rested on at the opening. This is the measure of section 4.4's step 2. It says whether option A
   answers a present problem.
2. **Ahead**: option B's three readings.
3. **Behind**: right against the aim by 50 answers; blocks of 20 at 12 or fewer.
4. **Pace**: the shown % at 100, 200 and 400 answers, by first-launch answer and subject; the typed share once the
   trial runs.
5. **The players' own words**: the one-tap answers already in the Events tab (a few hundred rows), by subject and by
   the level and recent right rate each row carries. Study B read them to 2026-11-25; its summary on REE-191 gives no
   figure by level. No new logging needed.

**The gate** for each reversible build is a Data issue in REE-304's form (about 1,500 answers from at least 5 players
new since the change, 100 each), its reading declared in advance. The effect question (do players stay, do they
learn?) is for the log at its gate and for Pierre, never for a simulation.

## 9. Questions for Pierre

Asked by the integrator under Rule 0. Each has a recommendation; none is decided here.

1. **The principle.** The engine stays cautious and raises the challenge only from each unit's own evidence; a player
   who wants more, sooner, takes an explicit route (the placement test, later a time attack).
   (a) Yes (recommended). (b) No: the engine should also guess experts by itself and push them early.
2. **The start of a new unit (option A).** (a) A design note and the mechanics run now, then his decision on a build
   (recommended). (b) Wait for the log's measure of new units first. (c) No change.
3. **Finer ranks sooner (option C, input (b)).** (a) After REE-26, in the continuous form, as one rule for every
   subject (recommended). (b) After REE-26, as worded on 2026-11-23 (a level settled at 1.5 after 200 answers).
   (c) As today.
4. **Time attack in the quiz (option D).** (a) A design note now on the seven points, built after REE-338, REE-343
   and REE-26 (recommended). (b) Keep it as an idea.
   And for the separate game: may a personal best be shown (rule L8 as amended)? Recommended: yes, as a count of
   right answers within the time, never a count of sessions or days.
5. **The placement test's re-offer (option E).** On the player's own one-tap answers ("Bored", "Too easy", "Want
   harder photos? Yes") and on a measured surplus; "Too hard" leads to the gentle lower offer. His list of
   2026-11-23 21:22 also named «c'est trop dur» among the conditions for offering the test again, so sending "Too
   hard" elsewhere is a change to it, and his to accept or not.
   (a) Yes (recommended). (b) As his list of 2026-11-23: "Too hard" offers the test too. (c) On the measured surplus
   only. (d) No re-offer.
6. **Q385.** Does «on gardait des photos pour la fin» limit only the reserve's photos (the integrator's reading), or
   any question that does not count? Recommended: the reserve's photos only; nothing is built either way.
7. **Progress shown (option G).** A mock-up of the unit's steps and of the "challenge rose" line, for him to judge on
   screen. (a) Yes (recommended). (b) Not now.

The upper side of the loop (option B) needs no answer now: it is decided with REE-377's selector.

## 10. Limits

- **No new measure.** Every log figure comes from an earlier study, each with its own date, extract and player
  labels. The figures of 2026-11-22 predate the cohort; those of 2026-12-02 cover one evening of three new players.
- **Studies A and B** are quoted from their summaries on REE-191. Their documents may hold limits the summaries leave
  out.
- **The research** was read as abstracts, or cited through a repo document that read the paper. Three standard
  references are not re-read and marked so. Effect sizes come from other tasks and far larger samples.
- **Option A's arithmetic** leaves out the format offsets and uses one starting form; a design note would settle the
  form and whether a rules version is needed.
- **The screens** (My progress, the cards, the one-tap questions) were not looked at.
- **Few players.** About 18 coral players, 9 fish, 2 sea slug. Nothing here is a test, and nothing tunes a constant.

## References

Read today as abstracts, through a research search tool; authors, year and venue as it returned them (first author
"et al." where it gave no more):

- Abuhamdeh, S., et al. (2011, in print 2012). The importance of challenge for the enjoyment of intrinsically
  motivated, goal-directed activities. *Personality and Social Psychology Bulletin*.
- Ahmad, T. R., et al. (2023). Training visual pattern recognition in ophthalmology using a perceptual and adaptive
  learning module. *Canadian Journal of Ophthalmology*.
- Baker, R. S., et al. (2009, in print 2010). Better to be frustrated than bored: the incidence, persistence, and
  impact of learners' cognitive-affective states during interactions with three different computer-based learning
  environments. *International Journal of Human-Computer Studies*.
- Blalock, L. D. (2022). Adaptively adding cards to a flashcard deck improves learning compared to adaptively dropping
  cards regardless of cognitive ability. *Lecture Notes in Computer Science*.
- Cutting, J., et al. (2023). Difficulty-skill balance does not affect engagement and enjoyment: a pre-registered
  study using artificial intelligence-controlled difficulty. *Royal Society Open Science*.
- Deterding, S., et al. (2023). Objective difficulty-skill balance impacts perceived balance but not behaviour: a
  test of flow and self-determination theory predictions. *Proceedings of the ACM on Human-Computer Interaction*.
- Devine, S., et al. (2024). Proximity to rewards modulates parameters of effortful control exertion. *Journal of
  Experimental Psychology: General*.
- Fong, C. J., et al. (2014, in print 2015). The challenge-skill balance and antecedents of flow: a meta-analytic
  investigation. *The Journal of Positive Psychology*.
- Jin, S.-A. A. (2012). "Toward integrative models of flow": effects of performance, skill, challenge, playfulness,
  and presence on flow in video games. *Journal of Broadcasting & Electronic Media*.
- Kalyuga, S. (2007). Expertise reversal effect and its implications for learner-tailored instruction. *Educational
  Psychology Review*.
- Kellman, P. J. (2013). Adaptive and perceptual learning technologies in medical education and training. *Military
  Medicine*.
- Kellman, P. J., et al. (2018). Accelerating expertise: perceptual and adaptive learning technology in medical
  learning. *Medical Teacher*.
- Lomas, D., et al. (2017). Is difficulty overrated? The effects of choice, novelty and suspense on intrinsic
  motivation in educational games. *CHI 2017*.
- Mettler, E., & Kellman, P. J. (2014). Adaptive response-time-based category sequencing in perceptual learning.
  *Vision Research* 99.
- Mettler, E., et al. (2020). Comparing adaptive and random spacing schedules during learning to mastery criteria.
  *Annual Conference of the Cognitive Science Society*.
- Osawa, K., et al. (2025). Effects of progress monitoring and subgoals on increasing goal pursuit motivation. *The
  Japanese Journal of Personality* (abstract in Japanese; a 2026 paper by the same first author, with an English
  abstract, reports the same line of work).
- Tetzlaff, L., et al. (2025). A cornerstone of adaptivity: a meta-analysis of the expertise reversal effect.
  *Learning and Instruction*.
- Tyni, J., et al. (2024). A bird matching game: difficulty, rewards and intrinsic motivation. *International Journal
  of Serious Games*.
- van der Velde, M., et al. (2021). Alleviating the cold start problem in adaptive learning using data-driven
  difficulty estimates. *Computational Brain & Behavior*.

As cited in a repo document that read them (the REE-374 study, docs/LEARNING.md):

- Jansen, B. R. J., et al. (2013). The influence of experiencing success in math on math anxiety, perceived math
  competence, and math performance. *Learning and Individual Differences* 24.
- Papoušek, J., & Pelánek, R. (2015). Impact of adaptive educational system behaviour on student motivation. *AIED
  2015*, LNCS 9112.
- Papoušek, J., Pelánek, R., & Stanislav, V. (2014). Adaptive practice of facts in domains with varied prior
  knowledge. *EDM 2014*.
- Papoušek, J., Stanislav, V., & Pelánek, R. (2016). Impact of question difficulty on engagement and learning. *ITS
  2016*, LNCS 9684.
- Pelánek, R., Papoušek, J., Řihák, J., Stanislav, V., & Nižnan, J. (2017). Elo-based learner modeling for the
  adaptive practice of facts. *User Modeling and User-Adapted Interaction*.

Standard references, not re-read:

- Efron, B., & Morris, C. (1977). Stein's paradox in statistics. *Scientific American* 236(5).
- Gelman, A., & Hill, J. (2007). *Data analysis using regression and multilevel/hierarchical models*. Cambridge
  University Press.
- Kang, S. H. K., McDermott, K. B., & Roediger, H. L. (2007). Test format and corrective feedback modify the effect of
  testing on long-term retention. *European Journal of Cognitive Psychology* 19.
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: taking memory tests improves long-term
  retention. *Psychological Science* 17.
