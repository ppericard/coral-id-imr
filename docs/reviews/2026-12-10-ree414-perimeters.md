# Level boards per perimeter, and Pierre's hypothesis on who plays (REE-414, 2026-12-10)

**Status: a study and its read-only tool. Nothing is built, served or changed in the app, the core or the sheet.** A
follow-up to step 1 ([2026-12-09-ree414-level-replay.md](2026-12-09-ree414-level-replay.md), #1864). It reuses that
study's replay and its one scale (its correction 6): every quantity compared across devices is an expected success on a
frozen reference draw, read through the device's own model. No player is named and no device id is written (rule D2).

**Pierre's words that set it** (REE-414, 2026-12-10). These are his questions, concerns and ideas, not decisions,
except where marked.

- 06:05, decided: no extra test to measure the level. «On va pas faire des tests supplémentaires, rajouter des tests
  pour avoir un niveau … Le niveau, il doit émerger du moteur. On a plein d'informations sur le joueur au fur et à
  mesure qu'il joue.»
- 06:05, the real question: «à partir de quand est-ce que il fait du sens, à partir du quand est-ce que on le montre
  aux joueurs et aux autres joueurs, et à partir de quand est-ce que on peut correctement l'utiliser dans un
  classement compétitif».
- 06:05, his concern: «on ne peut pas estimer correctement un niveau global sur l'ensemble des unités taxonomiques
  seulement après avoir ouvert une petite partie de ces unités».
- 06:05, an idea to study: boards per perimeter (fish circles 1 and 2; the corals IMR covers, without the bonus
  corals). «Ça voudrait dire que potentiellement, on a des classements, plusieurs classements en fait différents,
  avec des périmètres différents».
- 06:05, his observation: the players he knows to be strong have the highest Elo. «peut-être que je me pose trop de
  questions».
- 06:10, progress as the board's order: «classer un leaderboard sur un progrès, ça fait pas forcément énormément de
  sens … C'est plus représentatif d'une capacité à passer du temps dans le jeu et à grind … dans quelle mesure est-ce
  que le progrès … c'est vraiment un bon proxy pour le niveau d'un joueur».
- 06:10, who plays: «les bons joueurs, c'est ceux qui finalement jouent quasiment le moins … Ceux qui jouent le plus,
  c'est souvent ceux qui en ont le plus besoin».
- 06:10, what he wants: «arriver à accrocher les bons joueurs et donc leur donner une raison de jouer … le côté
  compétitif … il faut que le côté compétitif, il entre très tôt dans le jeu».

## Summary (two minutes; written after the run)

1. **Perimeters do not admit sooner** [measured]. The corals' IMR perimeter (40 genera) behaves like all 45. On the
   fish, circle 1 and circles 1–2 are *wider* than the whole at every answer count (24.6 points at 100 answers for
   circle 1 against 22.2 for everything), because the level's uncertainty is mostly the shared root's. Misordered
   pairs: corals 8% to 12% for D 18 to 30 on both perimeters; the fish rosters (3 devices) cannot tell.
2. **Pierre's hypothesis** [measured], devices standing in for players: progress follows the level on the fish (+0.74
   [+0.12, +0.99], 11 devices) and cannot be told on the corals (+0.53 [−0.07, +0.94], 14 devices). The number of
   answers says nothing measurable on either. "The strongest play the least" is not seen: on the fish the stronger
   devices were active on *more* days (+0.54 [+0.08, +0.88]); on the corals the measure cannot tell.
3. **A strong device can enter early under a width gate, not under a smaller perimeter** [measured]. From D 18 to 25,
   the 5 strongest coral devices enter after about 45 to 110 answers and the 4 strongest fish devices after 13 to 55,
   mostly in their first sitting, against 200 today. On the fish they enter the whole board as early as circle 1's.
4. **Hysteresis ends the fall-backs** [measured]. Corals: a 10% exit margin removes them all. Fish: 1.25 leaves 0 to 2
   devices with one exit each; 1.5 leaves none (without a margin, up to 5 devices and 40 exits at D 20).
5. Nothing is chosen: the perimeter, D and the exit margin stay Pierre's (section 8).

## 1. Declared before the run (rule L11)

This section is written and committed before the replay is run on the log.

**The perimeters**, from the data's own fields, nothing invented:

- **Corals, IMR**: the slate, `core.js` `slateOf(data.json)`: the genera the IMR course teaches, Millepora included,
  the bonus genera (`core.js` `BONUS`) left out.
- **Corals, all**: `core.js` `gameOf(data.json)`, the slate and the bonus genera.
- **Fish, circle 1; circles 1–2; everything**: the families of each circle in the structure in force (`fish.json`
  with `curation.json`'s structure, `core.js` `structApply`, then `treeGen`'s `c1`, `c2`), and for "everything" every
  family the game asks (step 1's list).
- Sea slugs: not studied (no perimeter asked, and step 1 found too little data).

**The reference draw of a perimeter** is step 1's `ref-1` restricted to that perimeter's end units: equal weight per
unit, then per observation. S, its 90% width WS, the root's reading rootS and the later outcome L are read on it, as in
step 1. The judged answers of a window are those on the perimeter's units. Everything else is step 1's: the held-out
models, the daily cutoffs and the count cutoffs, the 100-answer window, rosters of 3 devices or more, 400 draws, 2,000
resamples over whole devices.

**Question 1: the frontier per perimeter.** For each perimeter and gate, from the daily cutoffs: the share of roster
device-days admitted and the share of admitted pairs ordered against L; along each device's path (every 5 answers):
the devices that ever pass, their answers and days to the first pass, and the devices that fall back. Gates: today's
200 answers in the subject, ordered by the root; W ≤ D on the perimeter's S, D from 1 to 50 points of expected success,
ordered by S; study A's lower bound from the first answer. No D is chosen.

**Question 2: Pierre's hypothesis**, per subject, devices standing in for players, on the "everything" perimeter, at the
end of the log, devices with 30 answers or more:

- progress as a proxy for level: Spearman's rank correlation of the progress % (the board's, `core.js` `pctOf` over the
  coral game, `treeScore` for the fish) with the level rootS;
- the number of answers as a proxy: Spearman's correlation of the device's answers in the subject with rootS;
- the strongest the least active: Spearman's correlation of the device's active days (days with an answer) with rootS;
  and, so that the level is read before the activity it is compared with, the level at the 50th answer against the
  answers after it (devices with 50 answers or more).
- Each with a 95% interval over 2,000 resamples of whole devices. Reading declared now: "a proxy" needs the interval's
  lower end above 0; "the strongest are the least active" needs the upper end below 0; an interval across 0 is "the
  measure cannot tell"; under 8 devices, "too few devices to tell", whatever the interval.

**Question 3: how early a strong device could enter a small-perimeter board.** Strong devices: the top third by rootS
at the end of the log among the devices with 30 answers or more (whole subject). For each perimeter and gate: their
answers and days to the first pass (median, fewest, most), and how many never pass.

**Question 4: fall-backs with hysteresis.** Enter when W ≤ D, leave when W > r·D, r in 1, 1.1, 1.25, 1.5 and 2 (r = 1 is
question 1's gate). For each perimeter, D and r: the devices that fall back at least once along their path, the exits,
and on the daily boards the devices that lose a place, with the admitted share and the misordered share under that
rule. No r is chosen.

**What the run must not do**: choose a perimeter, D or r; name a device; read a figure from fewer than three devices
as a result.

## 2. The run

**Labels (rule W11).** [measured]: computed on the Answers tab of the sync sheet, rows 4268 to 15912, read read-only
through the Google Sheets connector at about 07:15 Manila on 2026-12-10 (columns B to O, R to W and Y; never the Name
column, the Activity tab or any column with names). 11,630 rows with a device: 4,788 coral (the same as step 1), 6,674
fish (1,869 more than step 1), 168 sea slug; 18 devices. [inferred]: this note's reading. Everything in sections 3 to 6
is [measured] unless marked.

| Perimeter | End units | Devices (held out) | Daily rosters; devices in them | Rows outside the perimeter (not judged) |
| --- | --- | --- | --- | --- |
| Corals, IMR | 40 genera | 16 (11) | 14; 9 | 142 |
| Corals, all | 45 genera | 16 (11) | 14; 9 | 0 |
| Fish, circle 1 | 28 families | 15 (11) | 4; 3 | 1,752 |
| Fish, circles 1–2 | 32 families | 15 (11) | 4; 3 | 1,265 |
| Fish, everything | 67 families | 15 (11) | 7; 4 | 401 (genus and species questions) |

- **A check of the tool**, as in step 1: the frozen state's chance for the first answer after each cutoff equals the
  replay's own, on every perimeter (121 of 121 to 122 of 122 coral answers, 73 of 73 to 113 of 113 fish answers).
- **Compute**: the folds and the five perimeters in one machine slot (rule W24), about 240 seconds of compute. One run. A crash
  check on a slice of four devices per subject ran before it and gave no figures used here. A first launch was lost
  to a restart of the machine before it produced anything.
- **Strong devices** (question 3): 5 coral devices of 14 with 30 answers or more, 4 fish devices of 11.
- **Departures from section 1**: none. Paths are read every 5 answers, so "from the first answer" shows as 5.

## 3. The frontier per perimeter (question 1)

D is the 90% width of the perimeter's S, in points of expected success. "Admitted" is the share of roster device-days
that pass; "misordered", the share of admitted pairs ordered against the later outcome L (the pairs in brackets);
"ever pass", the devices whose path passes; "first pass", the median answers and days, and the range; "fall back",
the devices that pass and later fail again. Days are from the device's first answer in the subject; a day of 0.0 means
the same sitting.

**Corals: IMR (40 genera) against all (45).**

| Gate | IMR: admitted; misordered | IMR: ever pass; first pass at (answers) | All: admitted; misordered | All: ever pass; first pass at |
| --- | --- | --- | --- | --- |
| Today's 200 answers | 52%; 14% (14) | 7 of 16; 200, 1.0 days (0.0–3.9) <!-- effort-ok: days of play, not effort --> | 52%; 14% (14) | 7 of 16; 200 |
| A's lower bound | 100%; 14% (73) | 15; 5 | 100%; 16% (73) | 15; 5 |
| W ≤ 15 | 0% | 3; 180 (130–400), fall back 0 | 0% | 3; 170 (130–340), fall back 1 |
| W ≤ 16 | 33%; 0% (4) | 6; 185 (80–1,045), fall back 4 | 35%; 0% (4) | 8; 213 (80–495), fall back 4 |
| W ≤ 17 | 58%; 11% (19) | 10; 178 (60–290), fall back 2 | 60%; 10% (20) | 10; 175 (60–235), fall back 3 |
| W ≤ 18 | 64%; 8% (24) | 10; 143 (55–210), fall back 1 | 64%; 8% (24) | 10; 140 (55–190), fall back 1 |
| W ≤ 20 | 64%; 8% (24) | 11; 100 (40–140), fall back 1 | 64%; 8% (24) | 11; 95 (40–140), fall back 1 |
| W ≤ 25 | 69%; 10% (30) | 14; 55 (20–80), fall back 2 | 71%; 12% (33) | 14; 50 (20–75), fall back 2 |
| W ≤ 30 | 71%; 12% (33) | 14; 35 (15–40), fall back 2 | 71%; 12% (33) | 14; 33 (15–40), fall back 1 |
| W ≤ 35 and over | 100%; 19% (73) | 15; 20 to 5 | 100%; 16% (73) | 15; 20 to 5 |

The 90% width at a given count (median over devices): IMR 32.2 points at 25 answers, 19.7 at 100, 16.8 at 200; all
31.7, 19.5, 16.6.

**Fish: circle 1 (28 families), circles 1–2 (32), everything (67).**

| Gate | Circle 1: admitted; ever pass; first at; fall back | Circles 1–2 | Everything |
| --- | --- | --- | --- |
| Today's 200 answers | 67%; 6; 200; 0 | 67%; 6; 200; 0 | 67%; 6; 200; 0 |
| A's lower bound | 100%; 15; 5; 0 | 100%; 15; 5; 0 | 100%; 15; 5; 0 |
| W ≤ 12 | 33%; 2; 173 (80–265); 2 | 33%; 4; 153 (75–375); 4 | 19%; 4; 130 (50–320); 4 |
| W ≤ 15 | 33%; 4; 110 (45–305); 4 | 33%; 4; 100 (35–295); 2 | 33%; 5; 75 (30–550); 4 |
| W ≤ 18 | 33%; 6; 140 (30–1,125); 5 | 58%; 6; 73 (25–1,065); 4 | 90%; 6; 65 (20–1,005); 3 |
| W ≤ 20 | 58%; 6; 73 (25–485); 3 | 100%; 7; 65 (20–690); 5 | 95%; 8; 65 (15–430); 5 |
| W ≤ 25 | 100%; 10; 75 (15–145); 4 | 100%; 12; 53 (10–130); 6 | 100%; 12; 50 (10–120); 2 |
| W ≤ 30 | 100%; 12; 38 (10–85); 1 | 100%; 12; 33 (10–85); 2 | 100%; 12; 23 (10–80); 2 |

Misordered pairs on the fish: 0 to 29% on 3 to 21 pairs. The fish rosters hold 3 devices (4 for "everything"): the
misordered share cannot be read on any fish perimeter. The 90% width at a given count: circle 1 34.4 points at 25
answers, 24.6 at 100, 20.5 at 200; circles 1–2 33.1, 23.7, 19.4; everything 31.6, 22.2, 18.0.

**Reading** [inferred].

- **A smaller perimeter does not make the level surer sooner, on this log.** The corals' IMR perimeter behaves like the
  whole (the 5 bonus genera are 5 of 45 units). On the fish the smaller perimeters are *wider* at every count, not
  narrower: circle 1 at 100 answers is 24.6 points wide against 22.2 for everything. Two reasons, both from the model:
  the level's uncertainty is mostly the root's, which no perimeter narrows; and fewer units give each unopened unit's
  prior spread more weight in the mean. A perimeter changes *what* the level is about, not how soon the engine is sure
  of it.
- **Pierre's concern holds on the facts and not in the numbers**: after 200 answers a fish device has opened few
  families (step 1, study A), yet its whole-subject level is as sure as its circle 1 level, because the state shares
  one root across the tree. Whether that sharing is right for unopened families is what step 1's first-meeting bias
  measures (corals −4.7 points, fish +8.9 on a first answer): the risk lies there, not in the width.

## 4. Pierre's hypothesis (question 2)

Devices with 30 answers or more at the end of the log, on the whole subject; Spearman's rank correlation and its 95%
interval over 2,000 resamples of whole devices. The level is rootS, the root's expected success on the whole
reference draw (the Elo shown, on the one scale).

| | Corals (14 devices) | Fish (11 devices) |
| --- | --- | --- |
| Progress % with the level | +0.53 [−0.07, +0.94]: cannot tell | **+0.74 [+0.12, +0.99]: a proxy** |
| Answers in the subject with the level | −0.07 [−0.76, +0.55]: cannot tell | +0.43 [−0.38, +0.92]: cannot tell |
| Active days with the level | +0.06 [−0.55, +0.61]: cannot tell | **+0.54 [+0.08, +0.88]: the stronger are *more* active** |
| Level at the 50th answer with the answers after it | −0.01 [−0.72, +0.61]: cannot tell | −0.08 [−0.85, +0.58]: cannot tell |
| Answers per device: median (fewest–most) | 200 (51–1,159) | 470 (157–1,736) |
| Active days per device: median (fewest–most) | 3 (1–7) | 1 (1–7) |

**Reading** [inferred], with the declared rule (a proxy needs the interval above 0; "the strongest are the least
active" needs it below 0).

- **Progress as a proxy for level**: yes on the fish (+0.74; their progress grows with families answered well), not
  shown on the corals (+0.53, an interval reaching below 0). Even on the fish a correlation of 0.74 leaves room for
  devices whose progress and level disagree; step 1's study A found progress and level order a quarter of coral
  pairs the other way round.
- **Answers as a proxy**: the measure cannot tell on either subject.
- **"The strongest play the least"**: not seen. On the corals nothing can be told; on the fish the devices with the
  higher level were active on *more* days (+0.54), and the level at the 50th answer says nothing of how much a device
  played after it. Fourteen and eleven devices, each standing for a player, are few: a real pattern in Pierre's
  cohort could hide in these intervals, and a device that played before the Device column (row 4268) counts fewer
  answers and days here than its player did.

## 5. How early a strong device could enter (question 3)

The 5 coral and 4 fish devices with the highest level at the end of the log: when each gate first admits them (median
answers, range; median days), and how many never pass.

| Gate | Corals IMR | Corals all | Fish circle 1 | Fish circles 1–2 | Fish everything |
| --- | --- | --- | --- | --- | --- |
| Today's 200 answers | 200; 3 of 5 never (fewer than 200 answers here) | the same | 200; 1 of 4 never | the same | the same |
| A's lower bound | 5 | 5 | 5 | 5 | 5 |
| W ≤ 15 | 180 (130–400); 2 never | 170 (130–340); 2 never | 55 (45–165); 1 never | 50 (35–150); 1 never | 60 (30–550) |
| W ≤ 18 | 108 (55–155); 1 never | 98 (55–155); 1 never | 55 (30–325) | 50 (25–255) | 45 (20–140) |
| W ≤ 20 | 88 (40–90); 1 never | 85 (40–85); 1 never | 50 (25–155) | 28 (20–130) | 25 (15–70) |
| W ≤ 25 | 50 (25–60) | 45 (25–60) | 18 (15–65) | 15 (10–55) | 13 (10–50) |
| W ≤ 30 | 35 (20–40) | 35 (20–40) | 13 (10–35) | 13 (10–35) | 13 (10–35) |

Days to that first pass: at D 20 or wider, a median of 1.2 hours or less on every perimeter (the strong devices play <!-- effort-ok: time of play, not effort -->
many answers in their first sitting); the longest is about 7.6 days on the corals and 0.7 on the fish. <!-- effort-ok: time of play, not effort -->

**Reading** [inferred]. A strong device enters a width board well before 200 answers under any D from about 18 up:
corals after about 45 to 110 answers, fish after about 13 to 55. On the fish it enters the *whole* board as early as
the circle 1 board, or earlier: strong fish devices sit high on the success scale, where the width is narrow (section
3). On this log a small perimeter does not bring a strong player in sooner; a width gate does.

## 6. Fall-backs with hysteresis (question 4)

Enter at W ≤ D, leave at W > r·D. Devices that fall back at least once along their path, and the exits (in brackets);
r = 1 is section 3's gate.

| Perimeter, D | r = 1 | r = 1.1 | r = 1.25 | r = 1.5 | r = 2 |
| --- | --- | --- | --- | --- | --- |
| Corals IMR, D 17 / 20 / 25 / 30 | 2 (4) / 1 (1) / 2 (3) / 2 (2) | 0 | 0 | 0 | 0 |
| Corals all, D 17 / 20 / 25 / 30 | 3 (3) / 1 (1) / 2 (2) / 1 (1) | 0 | 0 | 0 | 0 |
| Fish circle 1, D 15 / 17 / 20 / 25 | 4 (11) / 4 (9) / 3 (31) / 4 (6) | 2 (3) / 3 (5) / 3 (7) / 0 | 1 (1) / 1 (1) / 0 / 0 | 0 | 0 |
| Fish circles 1–2, D 15 / 17 / 20 / 25 | 2 (4) / 5 (18) / 5 (23) / 6 (10) | 2 (2) / 3 (10) / 3 (7) / 2 (2) | 1 (1) / 2 (2) / 0 / 1 (1) | 0 | 0 |
| Fish everything, D 15 / 17 / 20 / 25 | 4 (11) / 3 (31) / 5 (40) / 2 (3) | 3 (7) / 3 (6) / 3 (5) / 2 (2) | 1 (1) / 2 (2) / 0 / 1 (1) | 0 | 0 |

On the daily boards at most one device lost its place for a perimeter and D, only with r = 1 or 1.1 (corals IMR at
D 17; fish at D 20), and none from r = 1.25. Hysteresis changed the admitted share by at most 8 points (fish circle 1,
D 20: 58% to 67%) and the misordered share by at most 4 points, on the few pairs the fish rosters give.

**Reading** [inferred]. On the corals any margin of 10% ends the fall-backs. On the fish, where devices flicker
around the bar (up to 40 exits for 5 devices at D 20 without a margin), 1.25 leaves 0 to 2 devices with one exit each,
and 1.5 leaves none. The ratio is Pierre's to choose with D; this study chooses neither.

## 7. Limits

- **Devices stand in for players**, and rows before the Device column (row 4268) are not read: a device's answers,
  days and progress count only what it played since. This weighs most on question 2.
- **Few devices.** 14 coral and 11 fish devices in question 2; 9 coral and 3 to 4 fish devices in the daily rosters.
  No fish misordered share can be read; the coral ones rest on 4 to 73 pairs.
- **Step 1's limits hold**: the pooled side of each device's model uses the other devices' whole logs; adaptive paths,
  missing branches and no common assessment (step 1, section 6). Pierre ruled out a common test on 2026-12-10 06:05,
  so the last of these stays a limit of every replay.
- **The level in question 2 is the engine's own estimate**, which uses the same answers as the activity it is compared
  with; the 50th-answer reading reduces, not removes, that link.

## 8. Questions for Pierre

Open; nothing here decides them.

1. **A Level board by default, Progress second?** On the fish, progress follows level (+0.74); on the corals the log
   cannot tell.
2. **Entry by an interval width instead of 200 answers**, with which D and which exit margin? A strong device enters at
   about 45 to 110 coral answers or 13 to 55 fish answers from D 18 to 25, against 200 today; a margin of 1.25 to 1.5
   ends the fall-backs.
3. **A ladder of perimeters?** On this log a small perimeter does not admit a strong player sooner (fish circle 1 is
   wider than the whole); it would change what the board measures, not when it can be trusted.

## 9. Reproduce

    node tools/studies/ree395/rewrite-pr6/prep.js <raw dir> <export.json>
    python3 tools/studies/ree414/folds_pure.py <export.json> <folds.json>
    node tools/studies/ree414/perimeters.js <export.json> <folds.json> [--json <report.json>]

The raw directory holds the Sheets connector's replies of the Answers tab, columns B to O, R to W and Y, from row
4268. Never column A or any column with names. The raw replies, the export, the folds and the report stay outside
the repository and are deleted after the run. Tests: `tests/levelreplay.test.js` (the perimeters from the data,
nested; Spearman by hand; step 1's checks).
