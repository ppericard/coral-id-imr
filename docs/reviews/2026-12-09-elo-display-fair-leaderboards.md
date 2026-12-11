# When and how the Elo is shown, and fair leaderboards: study A (2026-12-09)

**Status: a study and its read-only tool (REE-414, study A). Nothing is built, served or changed in the app, the core
or the sheet. Pierre decides.** Written against `origin/main` at `9a9b79eb` (the run made at `c01480d4` and the one
made again at `9a9b79eb` give the same report, byte for byte). The tool:
`tools/studies/ree414/display.js` (its header says what it reads and computes). No player is named and no row of one
device is published (rule D2).

**Pierre's words that set it** (2026-12-09, about 11:29 Manila, on REE-414):

- «je me demande s'il ne faudrait pas qu'on attende plus de réponses avant d'afficher le ILO score, ou au moins d'avoir
  ouvert presque toutes les familles … avant de définir un ILO score. Parce que sinon … on compare des gens alors
  qu'ils n'ont pas tous ouvert le même nombre de familles».
- «nos leaderboards ils sont classés par progrès dans le jeu. Mais en fait, ça représente pas le niveau des gens …
  qu'ils puissent se battre un peu sur leur niveau, et notamment sur les niveaux Elo. Mais … il faut qu'ils le
  méritent, et il faut surtout qu'on puisse comparer des choses comparables».
- «Pas forcément sur comment on le calcule, mais plutôt quand est-ce qu'on l'affiche, comment on l'affiche, à partir de
  quand on l'affiche, et comment on fait en sorte d'avoir une vraie compétition qui soit juste».
- His standing view (08:50), on the engine: «entièrement automatique et mathématique, en éliminant le maximum
  d'exceptions et de paramètres en durs».

These are questions and a view, not decisions. Nothing below is recorded as decided.

**Labels (rule W11).** [measured]: computed on the Answers tab, sheet rows 4268 to 11989, read read-only through the
Sheets connector at about 17:55 Manila on 2026-12-09 (columns B to O, R to W and Y; never the Name column, the Activity
tab or any column with names). 7,712 rows with a device: 4,788 coral, 2,756 fish, 168 sea slug. [inferred]: this
note's reading. [read …]: how far a source was read. The device is the players' stand-in (rules L11, L12).

**Blindness.** Study B is written apart on the same question. Its document was not opened. The integrator's comment on
REE-414 that announces it was read with the issue, before any analysis here: it says in two sentences that study B
keeps Progress from the start, tests a separate Level board on a common subject-wide benchmark and gates on that
level's uncertainty. Where this study lands near those two sentences, it is not independent evidence.

## Summary (two minutes)

1. **Today**: the level shown is the state's root (the global level), from 200 answers, in the app, on the board and
   for the Elo achievements. The board ranks by progress %, then by that Elo.
2. **Practice splits three ways** (section 1): a count of games (US Chess, FIDE, our 200), a bar on the rating's own
   uncertainty (Lichess, from Glicko's deviation), and a conservative value shown from the first game (TrueSkill's
   mean minus 3 standard deviations, so that the top of a board holds only players «highly skilled with high
   certainty»). No study of how a rating should be shown to learners was found. The leaderboard studies found are
   small and disagree.
3. **A count of answers does not mean the same certainty everywhere** [measured]. At its 200th answer a coral device's
   level has a standard deviation of 42 to 46 Elo points; a fish device's, 65 to 78. Neither falls much further: the
   lowest on any path is 38 for the corals and 63 for the fish.
4. **Under the state, the level over the whole tree is the root** [measured]. Reading every unit never met at its
   coarser level's value moves the level by −3 to +6 points and its standard deviation by about 2. The order of the
   devices is the same by the root, by the level over the tree, by the expected score over the tree and by the level
   on the units every shown device has met (0 pairs swapped of 91 for the corals but one, 0 of 36 for the fish).
5. **What is not comparable today is the board and the gate, not the level** [measured]. Progress and level order 24
   of 91 pairs of coral devices the other way round. Of the 7 coral devices hidden by the 200-answer gate, by level
   one would be first and one second among the 7 shown (a device with few rows here may be a long-standing player).
6. **The coverage condition Pierre asks about** [measured]: "every unit met" would show 3 coral devices of 16 and no fish device of
   13; "80% met", 8 and 3. The units met say almost nothing of the corals' level (rank correlation 0.02). A level
   built on few units flatters a little: a coral unit's first question goes about 5 points worse than its later ones
   against what the state expects.
7. **The state cannot rank everyone** [measured]: it tells apart 57 of 91 pairs of coral devices and 26 of 36 pairs of
   fish devices at 90%. That is about 4 tiers for the corals and 3 for the fish.
8. **Recommendation** [inferred] (section 4): show a conservative level from the first answer, the level the engine is
   90% sure the player has at least, in place of the 200-answer gate; add a Level order to the board beside Progress,
   ranked by it; show the units met beside it rather than making them a condition. It adds no hand-set number and
   removes one (200). It needs Pierre's answers to the questions of section 6.

## 1. Literature and practice

Public query terms only (rules C2, C7). Each source says how far it was read. "Search summary" means the search tool's
summary of the result pages, not the page itself.

### 1.1 Provisional ratings and shown uncertainty

**Rating systems as specified (primary documents and their summaries)**

- **Glicko** (Glickman 1999, *Applied Statistics* 48(3); `docs/LEARNING.md` already cites it). A rating has a ratings
  deviation (RD); an unrated player starts at RD 350; a player rated 1500 with RD 50 has a 95% interval of 1402 to
  1598; RD falls with games and grows with time away. Glicko-2 adds a volatility. [read: the Wikipedia article "Glicko
  rating system" through the fetch tool; Glickman's own description at glicko.net did not load (a bot check), so his
  wording on reporting an interval is not quoted here.] **Not to import**: RD growing with the calendar is against
  rule L1. The state's variance grows per answer, never per day.
- **TrueSkill** (Herbrich, Minka & Graepel 2006, NIPS). [read: section 4.2 and the convergence paragraph of the
  paper's text; the rest not read.] A skill is a mean μ and a deviation σ, starting at 25 and 25/3. «The TrueSkill
  skill of a player i is currently displayed as a conservative skill estimate given by the 1% lower quantile
  μi − 3σi. This choice ensures that the top of the leaderboards … are only populated by players that are highly
  skilled with high certainty, having worked up their way from 0 = μ0 − 3σ0». A dynamics variance keeps σ from
  reaching 0.
- **US Chess** (Glickman & Doan's specification, 2025-07-26). [search summary only; the specification and the FAQ
  did not load.] A rating is provisional over its first 25 games and is printed with a slash and the number of games
  it rests on; it is established past 25.
- **FIDE** (rating regulations in force from 2024-03-01). [search summary only; the handbook page did not load.] An
  unrated player enters the list from a performance against rated opponents. The exact minimum of games in force was
  not verified here.

**Practitioners**

- **Lichess** (Glicko-2). [search summary of the official FAQ and of forum answers; the FAQ page refused the fetch.]
  A rating shows a "?" while its deviation is above 110 (forum answers, not the FAQ). The leaderboards ask for 30
  rated games, a rated game in the last week and a deviation under 75 (65 in variants).
- **"How not to sort by average rating"** (Evan Miller 2009). [read: the page, through the fetch tool.] Rank items by
  the lower bound of a confidence interval, not by the mean: «Given the ratings I have, there is a 95% chance that the
  "real" fraction of positive ratings is at least what?». A statistics blog, widely applied; the interval is
  Wilson's (1927, not read).

**What this gives** [inferred]: three families. A count gate is simple and means a different certainty from one
subject to the next (section 3.2). An uncertainty gate needs one threshold. A conservative value needs one
multiplier and no gate, and is the only one of the three designed for a board.

### 1.2 Elo in learning apps

- **Pelánek 2016**, *Computers & Education* 98 (the accepted manuscript). [read: sections 2.3, 4.1 and 4.2, found by
  text search; the rest not read.] Learning systems replace Elo's K by an uncertainty function of the number of
  answers. For prediction, «principled approaches to modeling uncertainty actually do not bring significant
  advantages». One global skill is an assumption: computed on independent subsets of items (the countries of
  different continents), the skills correlate around 0.6, which he reads as «quite high» given the noise; a hierarchy
  of skills improves predictions «but small». His system lets students see «a visualization of their knowledge using
  an open learner model»; the paper does not study how.
- **Math Garden** (Klinkenberg, Straatemeier & van der Maas 2011, *Computers & Education* 57). [search summary only.]
  Its Elo ratings correlate highly with paper tests. Children see coins won or lost per item; whether they see their
  rating was not found.
- **Open learner models** (Bull & Kay; Demmans Epp & Bull 2015, *IEEE Transactions on Learning Technologies*).
  [search summary only.] Showing a learner the model's estimate is studied; showing its uncertainty is rare, and
  proposed as a partly filled meter or an error bar so that the estimate is not read as indisputable.

**What this gives** [inferred]: no studied evidence on when a learning app should start showing an Elo, or in what
form. The 0.6 between subsets is the nearest published figure to Pierre's worry: a level computed on one part of a
domain carries over to another part only partly.

### 1.3 Fairness across players who covered different parts of a domain

- **A common scale** (item response theory; Lord 1980). Once items are calibrated together, an ability estimated from
  any subset of them is on the same scale: this is what adaptive tests rest on. [not read here: a textbook result,
  from memory.]
- **An expected score over the whole domain** (Bock, Thissen & Zimowski 1997, *Journal of Educational Measurement*
  34(3)). The domain score is the expected share right over every item of the domain, computed from the ability and
  each item's difficulty, the items never taken included. [not read here; the bibliographic record was checked, no
  abstract was available. `docs/LEARNING.md` "The domain-score bar" already rests on it.]
- **Stop on precision, not on a count** (adaptive tests). [search summary only: a 2018 simulation in *Behavior
  Research Methods*, doi 10.3758/s13428-018-1068-x.] A test ends when the standard error falls to a bar (0.30 as the
  stringent bar, 0.35 as the lenient one), with a maximum length beside it. On a scale of variance 1 a standard error
  of 0.30 is a reliability of about 0.91 (1 − 0.30²: arithmetic, not from the source).
- **Coverage as a condition**: the sports' qualifying minimums and Lichess's 30 games are conditions of this kind.
  [practitioners; not searched further.]

**What this gives** [inferred]: the state already is a common scale (the units' difficulties sit on the pooled side),
so the like-with-like comparison is the expected score over the whole tree, and its condition is a precision, not a
count of units. Whether the scale really is common across units is an assumption to check on the log (section 3.5).

### 1.4 Leaderboards and motivation

**Studied evidence** (every one through a search summary or an abstract; none read in full)

- **Hanus & Fox 2015**, *Computers & Education* 80. Two sections of one course over a semester, 71 students, one with
  a leaderboard and badges: lower intrinsic motivation, satisfaction and final exam scores with them.
- **Landers, Bauer & Callan 2017**, *Computers in Human Behavior* 71. A laboratory experiment, 240 participants: a
  leaderboard alone raised performance as much as a difficult goal; people aimed near its top.
- **Bai, Hew, Sailer & Jia 2021**, *Computers & Education* (doi 10.1016/j.compedu.2021.104297). 50 postgraduates, two
  online courses, an absolute board against a relative one (each player among their neighbours). The absolute board
  raised comparison and competitiveness more; on it the students of the bottom third preferred to be anonymous.
- **Sailer & Homner 2020**, *Educational Psychology Review* 32(1), a meta-analysis of gamification in learning: small
  positive effects on cognitive (g = 0.49) and motivational (g = 0.36) outcomes; competition combined with
  collaboration did best on behaviour. Nothing found in it on leaderboards alone.
- **Mogavi et al. 2022** (Learning @ Scale; abstract read). Nine years of a language app's forum and 15 interviews:
  some users fixate on the game and are distracted from learning; competitiveness is one named cause.
- One contrary result was only seen cited (Nebel et al. 2016: low-ranked learners retained more).

**Practitioners**

- **Duolingo's leagues** (its blog, 2023-05-03; read through the fetch tool; a fan-run description for the rest).
  Ten leagues, a new one every week, groups of about 30 ranked by the points of the week, promotion and demotion.
  The blog claims engagement («a little competition worked for a lot of learners!»), not learning. They rank volume
  per week, which rule L8 rules out here.

**What this gives** [inferred]: the evidence is mixed, from classrooms and laboratories, none on a cohort of ten to
twenty trainees who know each other. Two cautions recur: a public absolute rank weighs on the bottom of the board, and
a board invites playing for the board. Neither argues against a level board; both argue for keeping Progress, where a
beginner rises by learning, as the board everyone starts on.

## 2. What the state allows

The state keeps a part `[mean, variance]` per node on the player's side: the root (the global level) and each unit
met, a deviation from the root. A unit never met is 0 with the model's unit spread (`core/ability.js`, "The player
state"). The level shown today is the root's mean on the readers' scale (`core.js` `eloShow`); its variance is kept
and not shown.

**A level over the whole tree.** For the subject's units U, a unit never met read from its coarser level:

- **the level**: the root's mean plus the mean over U of the units' deviations. Its variance: the root's plus the sum
  of the units' variances over |U|². A unit never met adds 0 to the mean and its spread to the variance;
- **the expected score**: the mean over U of the state's chance on one question of the unit (`core.js`
  `stateChance`), for a name with nothing to guess from, at the average format, on a specimen never seen. It is
  section 1.3's domain score, in %.

Both follow from the model; neither needs a new number. What they are worth [measured, section 3.2]: the level over
the tree is the root to within 6 points, because the deviations of the units met average near 0 and the units never
met add 0. All 45 coral units never met weigh 78 / √45 = 12 points of standard deviation, and variances add: beside
a root that starts at 162, that is under 1 point more. So under the state, **coverage costs almost no certainty**: the
model assumes a player's deviations on units are independent, so they average out. That assumption is what section 3.5
checks.

**A display gated on the state's own uncertainty.** The gate reads the level's variance, not a count. Its bar needs
one number. The form with a meaning is a reliability: the share of the players' spread that the answers have
resolved, 1 − variance / the root's spread squared. 0.90 means a standard deviation of 51 points for the corals and
66 for the fish. Today's 200 answers already sit near it (section 3.3).

**A conservative value: the mean minus k standard deviations.** It needs no gate: with no answer it sits k standard
deviations under the typical level, and it rises as the answers come. Where k can come from:

| k | From | Reads as |
| --- | --- | --- |
| 1.28 | The certainty Pierre decided for "learned" (REE-407, 2026-12-08: «ok pour ta recommandation d'une certitude égale au seuil», the bar 0.90). **Using it here is this study's proposal, not his decision** | "90% sure the level is at least this" |
| 1.64 | Evan Miller's 95% lower bound | "95% sure" |
| 2 | Glicko's interval | the low end of a 95% interval |
| 3 | TrueSkill | "the 1% lower quantile" |

With k = 1.28 a coral player starts at 1114 − 208 = 906 and a fish player at 1318 − 268 = 1050; with k = 3, at 628 and
691. k changes the start and how long a newcomer waits; it barely changes the order (section 3.4).

**What the state does not give.** It keeps no covariance between the root and a unit, so the variances above are
sums: an upper reading of the uncertainty [inferred]. It has no part for a unit's first meeting (section 3.5).

## 3. The real log

`display.js` replays each device's rows under the rules in force with the served model, on every prefix five answers
apart, and reads the state there. 16 coral devices (14 with 30 answers or more, 7 with 200 or more), 13 fish devices
(9 and 4), 2 sea slug devices (1 with 30 or more: 165 answers). Everything in this section is [measured] unless
marked. Elo points are the points players see (148 per logit of the corals' state, 174 for the fish).

### 3.1 How many units each player has opened

"Met" is a unit asked at least once: the log's reading of "opened". U is the corals' 45 game genera, the fish's 67
families (93% of the fish rows ask a family) and the sea slugs' 78 genera.

| | Corals | Fish |
| --- | --- | --- |
| Units met, devices with 30+ answers: fewest, median, most | 10, 39, 45 | 22, 39, 65 |
| Units met, devices with 200+ answers | 34, 41, 45 | 39, 53, 65 |
| Units those devices had met at their 200th answer | 16, 33, 44 | 27, 34, 62 |
| Every device, by share met: under 25%, 25–50%, 50–75%, 75–99%, all | 3, 0, 2, 8, 3 | 3, 5, 2, 3, 0 |
| Rank correlation, units met with answers | 0.81 | 0.63 |
| Rank correlation, units met with progress % | 0.57 | 0.81 |
| Rank correlation, units met with the level | 0.02 | 0.83 |
| Rank correlation, progress % with the level | 0.59 | 0.93 |

The sea slug device with 165 answers has met 26 of 78 genera: the measure cannot tell more.

**Reading** [inferred]. The devices that see a level today compare levels built on 16 to 44 coral units at the moment
the level appeared: Pierre's observation is right on the facts. On the corals, units met track the answers and the
progress, and say nothing of the level. On the fish they go with the level: the strong fish devices are also the ones
that opened most, and nine devices cannot say which causes which.

### 3.2 What a count of answers is worth in certainty

The level over the tree's standard deviation, in Elo points (median, and fewest to most), and its reliability.

| Answers | Corals: devices, sd, reliability | Fish: devices, sd, reliability |
| --- | --- | --- |
| 0 (the model) | 162, 0 | 209, 0 |
| 25 | 14, 96 (85–119), 0.65 | 10, 120 (101–132), 0.67 |
| 50 | 14, 73 (65–92), 0.80 | 9, 93 (78–109), 0.80 |
| 100 | 11, 56 (51–60), 0.88 | 9, 74 (68–92), 0.88 |
| 200 | 7, 44 (42–46), 0.93 | 4, 69 (65–78), 0.89 |
| 400 | 4, 41 (40–42), 0.94 | 3, 71 (65–78), 0.88 |

- **A floor.** The lowest standard deviation on any device's path is 38 points for the corals and 63 for the fish. The
  root's process noise sets it (corals 0.00035 per answer, fish 0.0016): past about 150 answers a fish level is as
  uncertain as it will ever be.
- **How much the level moves over 25 answers** (each device's median move, then the devices' median): corals 32 points
  under 100 answers, 11 from 100 to 200, 8 past 200; fish 47, 27 and 22.
- **Its largest fall over 25 answers once past 200**: corals 21 points (median of 6 devices; the largest 48); fish 76
  (4 devices; the largest 79). A conservative value falls as much: past 100 answers its margin no longer shrinks.
- **The level over the tree against the root**: −3 to +6 points (corals), −4 to +5 (fish). Its standard deviation is
  about 2 points above the root's.
- **The expected score over the tree**: corals 36% to 80% (median 62%), fish 61% to 92% (median 80%), with a
  standard deviation of 3 to 10 points of score.

**Reading** [inferred]. 200 answers is a reliability of 0.93 on the corals and 0.89 on the fish: one count, two
certainties. Waiting for more answers than 200 buys almost nothing (44 to 41 points at 400). The fish level stays
volatile whatever the gate; that is the engine's noise estimate, not a display matter (section 6, question 7).

### 3.3 When each player would first be shown

"First at" is the answer count on these rows, to 5 answers. Rows before the Device column are not read, so a device
that played before starts cold: only 1 coral device and 2 fish devices start on a first-launch ability.

| Gate | Corals: devices passing now (of 16); first at: fewest, median, most; sd then | Fish (of 13) |
| --- | --- | --- |
| 200 answers (today) | 7; 200; 42–46 | 4; 200; 65–78 |
| Reliability 0.90 | 10; 95, 130, 150; 51 | 4 (6 passed, 2 fell back under); 125, 154, 160; 66 |
| Reliability 0.80 | 13; 40, 50, 70; 71 | 9; 35, 50, 90; 91 |
| 80% of the units met | 8; 60, 148, 790; 40–70 | 3; 115, 160, 280; 66–90 |
| Every unit met | 3; 225, 230, 910; 41–44 | 0 |
| 200 answers and 80% met | 6; 200, 258, 790; 40–46 | 2; 200, 240, 280; 67–76 |
| No gate (a conservative value) | 16, from the first answer | 13 |

- The three devices that start on a first-launch ability pass reliability 0.90 at 115 answers (coral) and at 150 and
  157 (fish).
- **A reliability bar at 0.90 sits on the fish's floor** (66 points against a floor of 63): two fish devices passed it
  and fell back under. A bar that a level crosses both ways makes a number that appears and disappears.
- **A coverage gate is a pace gate**: 80% of the coral units is first met between 60 and 790 answers. It measures how
  fast the path opened, which the corals' level does not follow (section 3.1).

### 3.4 How ranks would differ

The orders at the end of the log. "Swapped" is the pairs of devices two orders rank the other way round.

| Two orders | Corals, 14 devices with 30+ answers (91 pairs) | Fish, 9 devices (36 pairs) |
| --- | --- | --- |
| The board (progress %, then Elo from 200) against the level | 24 swapped; a device moves up to 9 places; another first | 3 swapped; up to 2 places; another first |
| The root (shown today) against the level over the tree | 1 | 0 |
| The level against the expected score over the tree | 0 | 0 |
| The level against the level on the common set (33 units; fish 36) | 0 | 0 |
| The level against the conservative level, k = 1.28 | 1 (another first) | 0 |
| The level against the conservative level, k = 3 | 4; up to 2 places | 0 |

- **Among the devices shown today** (7 coral, 4 fish), every pair of orders above agrees, but the board against the
  level on the fish: 1 pair of 6.
- **The devices the 200-answer gate hides** (30 to 199 answers). By level the 7 hidden coral devices would take places
  1, 2, 3, 3, 5, 8 and 8 among the 7 shown; with k = 1.28, places 2, 2, 3, 3, 5, 8, 8; with k = 3, places 2, 3, 3, 4,
  5, 8, 8. The 5 hidden fish devices: 3, 5, 5, 5, 5 whatever k. A device with few rows here may be a player with a long
  history before the Device column or on another device, so "hidden" is not "new".
- **The pairs the state tells apart** (the levels differ by more than 1.28 standard deviations of their difference):
  57 of 91 coral pairs and 26 of 36 fish pairs; among the devices shown today, 13 of 21 and 4 of 6. Read down the
  order, that is 4 tiers for the corals (over 390 points) and 3 for the fish (over 444). Two coral players within
  about 78 points, or two fish players within about 120, are not told apart.

**Reading** [inferred]. Three things do not change the order: the tree against the root, a score against a level, a
common set against the whole tree. So "compare like with like" does not call for a new score. Two things change it:
ranking by progress or by level (a quarter of the coral pairs), and who is admitted. A conservative value changes the
order only for devices still uncertain, which is its purpose, and even k = 3 leaves a strong device with few answers
near the top: it has earned it in the model's eyes within a few dozen answers.

### 3.5 Is a level built on few units fair to the others?

Two checks of the assumption that a unit never met reads its coarser level's value.

**The first meetings.** Right minus the state's chance before the answer, in points, by the device's earlier answers
on the unit: each device's own mean (10 answers or more in the cell), then the mean of the devices.

| Answer on the unit | Corals: mean; answers, devices; devices under 0 | Fish |
| --- | --- | --- |
| The first | −1.9; 492, 14; 9 | −0.9; 462, 12; 5 |
| 2nd to 5th | +3.0; 1,504, 15; 6 | +2.6; 1,218, 9; 1 |
| 6th to 10th | +3.5; 1,098, 11; 2 | +0.3; 673, 8; 3 |
| 11th and later | +3.0; 1,677, 8; 1 | +4.1; 361, 6; 1 |
| The first, past the device's 50th answer | −2.6; 225, 10; 5 | +0.1; 259, 8; 3 |

**The level while few units were met, against the level at the end.** For the devices that went on to meet 60% of the
units, the level when they had met 25% (at 15 to 80 answers) against their level at the end of the log.

| | Corals | Fish |
| --- | --- | --- |
| Devices | 11 | 3 |
| Level at the end minus level then: lowest, median, highest | −173, −24, +179 | −35, −18, +98 |
| Ended above the earlier conservative value (k = 1.28) | 10 of 11 | 3 of 3 |

**Reading** [inferred]. A coral unit's first question is answered about 5 points worse than its later ones against
what the state expects (−1.9 against +3.0); the fish show less. PR 6's note found the same on the burst after new
units. So a level built on few units flatters a little: at most a few points of expected score for a player with
half the units still to meet, against a spread of 44 points of score between coral devices. The early levels were
neither far above nor far below the later ones, and the stated uncertainty covered the difference 10 times in 11.
These are descriptions of 11 and 3 devices with learning mixed in, not tests: the reading that would judge it is in
section 5.

## 4. Options and recommendation

Costs are the measured agent time of comparable merged PRs (`tools/effort.py`). Every option but the first changes
what the sheet's board serves as a player's level (`tools/sync/src/board.gs` `levelOf`, `ELO_MIN`), so a sheet script
version (rules D3, D4), and no progress rule [inferred from the code, not built].

| Option | What players see | Hand-set numbers | Cost | Risks |
| --- | --- | --- | --- | --- |
| **A. As today** | "Elo 1104" from 200 answers; the board by progress %, then Elo | 200 | none | One count, two certainties (0.93 and 0.89). The board ranks coverage, not level. 7 coral devices of 14 have no level |
| **B. An uncertainty gate** | "Elo 1104 ± 51" once the level's reliability passes a bar; nothing before | The bar (0.90 or 0.80) | comparable to #1581, #1665, #1746, #1775, #1781: median 3.0 h (range 49 min-9.8 h) | At 0.90 the fish level flickers around the bar (section 3.3); at 0.80 a level appears at 40 to 90 answers with ± 71 to ± 91 points. A new number |
| **C. A conservative level, no gate** (recommended) | An Elo from the first answer, near 906 for a coral player then, rising with the answers as the engine grows sure; the ? help says "the level we are 90% sure you have at least" | none new: k follows from the 0.90 of "learned" if Pierre extends it; 200 goes | comparable to #1581, #1665, #1746, #1775, #1781: median 3.0 h (range 49 min-9.8 h) | Every player shown today drops once, silently, by about 56 points (corals) or 88 (fish). Early on the number rises with answers as much as with skill. The fish value still falls up to 80 points in 25 answers |
| **D. Coverage as a condition** (the one Pierre asks about) | A level only once (almost) every unit is met | The share (80%, 100%) | as B, on the same PRs (#1581, #1665, #1746, #1775, #1781): median 3.0 h | "All": 3 coral devices and no fish device. A pace gate that the corals' level does not follow. Deeper ranks never end |
| **E. A Level order on the board**, beside Progress (with B or C) | The board's two orders: Progress (as today, first) and Level; each row its level and "34 of 45 genera met" | none | comparable to #1581, #1665, #1746, #1775, #1781: median 3.0 h (range 49 min-9.8 h) | A public rank by level weighs on the bottom of a small cohort (section 1.4); staff are already on their own board |
| **F. Tiers** (with E) | Players the engine cannot tell apart share a place: 4 coral tiers, 3 fish tiers today | none: the same 90% | not estimated: no comparable merged PR was looked up | Tiers move as margins overlap; harder to explain than a rank |
| **G. A common test** | A fixed set of questions everyone takes, ranked apart | Its length and its units | not estimated: several PRs, a game mode and its own study | The only strict like-with-like. Outside "when and how to show"; photos seen once stop being a test |

**Recommendation** [inferred]: **C with E**, and the units met shown beside the level instead of D.

- **Why C over B.** It answers «il faut qu'ils le méritent» directly: a level that starts low and is earned by answers
  the engine can learn from. It needs no gate, so no count and no bar, and it behaves the same on every subject, where
  a reliability bar sits on the fish's floor. It is the only form of the three that practice designed for a board.
  **What speaks for B instead**: it is the familiar form, it keeps the values players see today, and it never shows a
  number that rises from certainty alone. If Pierre prefers it, a bar at 0.80 behaves on both subjects; 0.90 only on
  the corals.
- **Why not D.** The condition Pierre asks about is his worry turned into a rule, and the log says the worry is real on
  the facts (levels built on 16 to 44 units) and small in its effect on the level (section 3.5): the state already
  compares on a common scale, and the order does not move between the whole tree and a common set. Showing "34 of 45
  genera met" beside the level says what a level rests on, without hiding it.
- **Why E.** The board ranks progress, which is mostly units met and answers: a quarter of the coral pairs come out
  the other way round by level. A second order lets players compete on level and keeps the board a beginner climbs by
  learning.
- **What it leaves alone**: how the level is computed, the progress %, "learned", the Elo achievements' thresholds
  (they would read the conservative level, question 6).
- **F and G** are later steps if Pierre wants them.

## 5. The readings that would judge it

Declared here, before anything is built (rule L11: while the real log cannot judge yet). Players as the unit. The
integrator proposes the gate; rule L11's default is about 1,500 answers from at least 5 players with at least 100
each, after the change.

1. **Is the margin honest?** For devices with a complete history, their level 200 answers later is above their
   earlier conservative value at least 9 times in 10. Below 8 in 10, the margin is too narrow: k, or the variances.
2. **Is a level on few units fair?** The level when a device had met half the units against its level once it has
   met every unit: a median difference inside one standard deviation, and the first-meeting figure of section 3.5 no
   lower than −5 points. Outside either, the units never met need their own mean (a first-meeting part in the
   state), which is an engine question for REE-395.
3. **Is the number steady enough to show?** Past the 200th answer, its largest fall over 25 answers stays under its
   own 90% margin for 9 devices in 10. Today [measured]: the corals pass with room (falls of 21 points at the median
   and 48 at most, against a margin of 56); the fish pass narrowly (76 and 79 against 88).
4. **Does a Level order hurt the bottom of the board?** No log reading decides it (rule L11: how people stay
   motivated). Exploratory only: the answers per visit of the lower half of the Level order before and after, and
   what players say.

## 6. The numbers by class, and the questions for Pierre

| Class | Numbers |
| --- | --- |
| **Follow from the model** | The level over the tree and its variance. 0 with the level's spread for a unit never met. The expected score's chance. 12 points for 45 units never met. The start of a conservative level (the typical level minus k times the root's spread) |
| **Estimated from the pooled answers** (the served model) | The root's and the units' spreads (corals 162 and 78 points, fish 209 and 115). The process noises, which set the floors of 38 and 63 points. The units' difficulties |
| **Already decided by Pierre, for something else** | 0.90, the certainty of "learned" (REE-407). Its use for the level is proposed here, not decided |
| **Follow from a decided number** | k = 1.28 (the 90% point of a normal); with the measured margins, 78 and 120 points to tell two players apart |
| **Conventions already in the app** | 1000 + 200 × the typical level and 174 points per logit (`core.js` `eloShow`). π / 8 in the state's chance |
| **Hand-set, removed by the recommendation** | 200 answers (`progress.js` `ELO_MIN`, the board's copy) |
| **Hand-set, added by an option not recommended** | B: the reliability bar. D: the share of units. G: the test's length |
| **This study's own conventions** | Prefixes 5 answers apart. A window of 25 answers for a move. 30 answers to count in an order, 10 in a cell. The benchmark question of the expected score (a name with nothing to guess from, the average format) |

**Questions for Pierre**

1. The form: A as today, B an uncertainty gate, or **C a conservative level from the first answer** (recommended)?
2. May the 0.90 you decided for "learned" also be the certainty of the level shown (k = 1.28), or do you want a
   stricter one (95%; TrueSkill's 3)?
3. With C, every level shown today drops once by about 56 points (corals) or 88 (fish), silently (rule D6). Accept
   that, or show the mean with its margin ("1104 ± 56") and rank by the lower end?
4. A Level order on the board beside Progress, Progress staying first (E)?
5. The units met shown beside the level, instead of a coverage condition (D)?
6. The Elo achievements: read the conservative level and drop their 200-answer wait?
7. The fish level never gets surer than ± 63 points and still moves 22 points in 25 answers past 200. Send the fish
   root's noise back to the engine's refit (REE-395)?
8. Tiers (F) or a common test (G): now, later or never?

## 7. Limits, and what was not verified

- **The device is not the player**, and rows before the Device column (sheet row 4268) are not read: a device that
  played before starts cold here. Its answer counts and "first at" figures are then lower than the app's, and its
  place among "hidden" devices says nothing of a newcomer.
- **Small numbers.** 14 coral and 9 fish devices with 30 answers or more. Nothing here is a test; no interval is
  given because none would be honest at these sizes. The sea slugs cannot be read.
- **The pooled side is the served model's**, fitted on rows 4268 to 11748: the devices are in their own model's
  sample but for the last 241 rows.
- **No covariance** between the parts: the level's variance is a sum, an upper reading [inferred, not measured].
- **The fish units** are the 67 families of the game's list; the served model has 76 family nodes. A family without
  a node reads 0 with the level's spread. Genus and species units (7% of the fish rows) inform the root and are not in
  the expected score.
- **The literature** was read mostly through search summaries; each entry says so. Glickman's own text, the US Chess
  specification, FIDE's handbook and Lichess's FAQ did not load. No source was found on showing a rating to learners.
- **Not run**: a simulation (the question is not one of mechanics, rule L11); a second read of the tab; a replay with
  held-out models.
- Three runs of about 17 s of compute each, in the machine slot (rule W24): the first, one with two readings added
  (the falls by starting point, the pairs told apart), one on the fresh `origin/main`. The private extract was deleted
  after them.

Reproduce: the header of `tools/studies/ree414/display.js`, on an export made by
`tools/studies/ree395/rewrite-pr6/prep.js`.
