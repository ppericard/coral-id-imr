# What comes back after a miss: a real-log measure (REE-374, REE-395)

**Question (rule L11: a measure, no simulation).** Pierre, 2026-12-04 18:35 Manila, on player feedback: «les questions
sur lesquelles les gens se trompaient avaient tendance à revenir, et du coup c'était toujours les mêmes questions /
photos qui revenaient». At 21:04 he pointed to the coral player of that afternoon, about a hundred answers, who sent the
*Heliofungia* reports, and to the debate on the iNaturalist observation. This note counts, on the real answer log (rule
L12), what comes back after a miss: the same photo, the same observation, the same pair of genera or the same genus,
after how many answers, through which route, and how it is then answered. It changes nothing.

**Labels (rule W11).** [measured]: computed for this note on the extract below. [code]: read in the code at
`origin/main` `443d193c`. [source]: an outside page, cited. [inference]: this note's reasoning. Players are P1, P2…
(rule D2); P1 is the afternoon's player. The scripts are in `tools/studies/ree374-loop/`.

## 1. The extract, and why an earlier read saw nothing after 2026-12-03 22:29

- **Source** [measured]: the sync sheet's Answers tab (A1:AC10366) and Reports tab, read-only through the Sheets
  connector on 2026-12-04 about 21:10 Manila. This is the spreadsheet and the tabs the sheet script, and so the admin,
  reads (`tools/sync/Code.gs`: `getActiveSpreadsheet().getSheetByName('Answers')`, appended at `getLastRow`; the sheet id
  in `docs/HANDOVER.md`) [code].
- **Freshness** [measured]: 10,365 answer rows. The last is row 10,366 at 2026-12-04 20:56. Rows 10,047 to 10,366 (320
  answers) are all from 2026-12-04, 16:29 to 20:56: P1's 164 coral answers, another player's 146 coral answers
  (20:18-20:56) and 10 fish answers (18:28-18:29). Row 10,046 is 2026-12-03 22:29. **No answer was logged between
  2026-12-03 22:29 and 2026-12-04 16:29.** The Reports tab holds 36 reports. The four newest are P1's of 2026-12-04;
  the one before them is dated 2026-11-21. Their ids decode to 16:48, 16:51, 16:52 and 16:59 Manila.
- **Time zone** [measured]: the Time column is the device's local time. Every row of 2026-12-04 has UTC offset 480
  (UTC+8, Manila). Over the whole tab, 10,009 rows have 480, 345 have 60, 3 have 180 and 8 are blank.
- **Order** [measured]: the tab is in arrival order, not sorted. 48 rows sit before an earlier answer because they
  synced late. None of them is from 2026-12-04. Today's rows are at the end of the tab.
- **Why the earlier read differed** [inference]: the data hold no other tab, no sort, no time-zone shift and no
  unsynced answers that would explain it. The tab simply held nothing after 2026-12-03 22:29 until P1's first answer
  synced at 16:29, and nothing in Reports after 2026-11-21 until 16:48. So that read was either taken before 16:29
  (Answers) and 16:48 (Reports), or bounded to rows at or before 10,046. I could not see that read, so I cannot say
  which.

## 2. P1's session of 2026-12-04

**The session** [measured]:

- 164 coral answers, 85% right (25 misses): 108 answers from 16:29 to 17:06, 8 from 18:28 to 18:45, 48 from 20:27
  to 20:36. 25 genera were asked.
- Routes:
  - draw: 118;
  - duel: 25 (17 in the Duel tab, 8 slipped into the photo quiz);
  - Again: 13;
  - opening: 6;
  - comeback: 2.
- 48 rows carry the logged selection record (`Context.s.r`, from v267). For the others the route is read from the
  Mode and the choices: a two-name question in the photo quiz that is not a duel counts as an Again, and the draw and
  the opening are not told apart (§5).

**What came back after each of her 25 misses** [measured]:

| Item | Misses followed by a return in the session | Gap in answers | Route of the return | Right at the return |
| --- | ---: | --- | --- | ---: |
| The same photo | 5 of 25 | 34, 36, 37, 38, 41 | draw 3, duel 1, Again 1 | 4 of 5 |
| The same observation | 5 of 24 | the same 5 events | the same | 4 of 5 |
| The genus shown | 20 of 24 | median 5, minimum 2 | draw 9, Again 8, duel 3 | 14 of 20 |
| The mixed-up pair (both genera on screen, one asked) | 23 returns | median 2 | draw 10, Again 10, duel 3 | 18 of 23 |

Her mix-ups by pair:

- Danafungia–Fungia: 6;
- Fungia–Lithophyllon: 4;
- Heliofungia–Lithophyllon, Seriatopora–Stylophora and Pocillopora–Stylophora: 2 each;
- five other pairs: 1 each.

So 13 of her 25 misses were on the four Fungiidae genera (Fungia 5, Lithophyllon 4, Heliofungia 2, Danafungia 2), each
mixed up with another of them.

**Heliofungia** [measured; species from `data.json`'s labels]:

- She met the genus 10 times. The seven *H. actiniformis* or genus-only photos were all answered right.
- The three *H. fralinae* questions:

| # | Time | Route | Observation (photo) | Answer | Predicted |
| ---: | --- | --- | --- | --- | ---: |
| 41 | 16:33 | draw | [406194894](https://www.inaturalist.org/observations/406194894) (`heliofungia-macro-746237143`) | Lithophyllon, miss | 0.82 |
| 46 | 16:49 | draw | [156010407](https://www.inaturalist.org/observations/156010407) (`heliofungia-cand-269732506`) | Lithophyllon, miss | 0.62 |
| 80 | 16:59 | duel slipped into the quiz, Heliofungia or Fungia | 156010407, the same photo as #46 | Heliofungia, right | 0.69 |

- **The sequence.** After #41 she paused 15 minutes; her first report is timed 16:48. The genus came back by the draw
  5 answers later (#46), on another *H. fralinae* observation. The Again two answers after that (#48) asked
  "Lithophyllon or Heliofungia?" on a *Lithophyllon* photo, and she answered it right. The photo she missed at #46 came
  back 34 answers later in a duel (#80). She answered it right, then reported it at 16:59 as still wrong.
- **Her reports, quoted as data:**

| Time | Photo | Her answer | Her text |
| --- | --- | --- | --- |
| 16:48 | `heliofungia-macro-746237143` | Lithophyllon | «this is lithophyllon right ??? helio has long tentacles» |
| 16:51 | `heliofungia-cand-269732506` | Lithophyllon | «again lithophyllon» / «Helio fungia has long tentacles and white tips» |
| 16:52 | `lithophyllon-cand-247135106` (#49) | Danafungia | «Walls too rigged to be lithophyllon and also no extended polyps.» |
| 16:59 | `heliofungia-cand-269732506` (#80) | Heliofungia | suggested «lithophyllon»: «No white tips and too short tentacles for heliofungia» |

- **The Fungiidae loop after that** [measured]. Fungia–Danafungia mix-ups came back as Agains that she missed again,
  at #125 and #161. Each missed Again queues another [code: `quiz.js` `CONTRAST`]. Every return showed a new photo.

## 3. Every coral player: what comes back after a miss

**Scope and unit** [measured]: the 15 players with at least 100 coral answers (6,444 answers, every date), the player as
the unit (medians over players, rule L11 "Real data"). The figures are descriptive, with no test.

**3.1 The same observation, within the next 50 answers, any route.**

- After a miss it came back for a median 8% of answers, against 3% after a right answer. 13 of the 15 players had
  more returns after a miss.
- By memory bucket after the answer: bucket 1 (shown, never right) 8%, bucket 2 (right once) 3%, bucket 3 (right
  twice or more) 4%.
- The return comes late: the median gap after a miss is 25 answers (median over players; per player from 2 to 39).
- Two players with small or custom pools (P6, P9) see about a fifth to a half of their observations come back within
  50 answers whatever the outcome.

**3.2 The draw's choice of observation within a genus** (draw and opening routes only).

For each draw of a genus, every observation of that genus is classed by its state for the player. The pick rate of
each state is compared with that of an unseen observation (bucket 0). Over players with at least 30 chances in the
state:

| State | Median ratio to unseen | Range | Players above 1 |
| --- | ---: | --- | --- |
| bucket 1: shown, never right | 1.20 | 0.42-3.16 | 8 of 13 |
| bucket 2: right once | 0.57 | 0.00-5.00 | 2 of 15 |
| bucket 3: right twice or more | 1.04 | 0.00-4.04 | 4 of 8 |
| shown in the last 10 answers (the hold) | 0.24 | 0.00-2.20 | 1 of 14 |

- **What the engine sets** [code; source]. A missed photo weighs `exp(mem[1])`, about ×1.42 with the coral offsets of
  2026-11-15. An unseen photo weighs ×(1 + 1.5·hot) (`model.js` `photoSet`; docs/reviews/2026-11-25-photo-memory-lag-table-2.md).
- **How the measure compares** [inference]. The measured 1.20 points the same way as the code but sits lower. The
  never-seen bonus and the pool proxy (§5) are enough to explain the difference.
- **The hold** [inference]. The 10-answer hold is not airtight (0.24, not 0). `SEENQ` is kept in memory only, so it
  restarts when the page reloads [code: `model.js` `SEENQ`]. A Duel-tab question may also not enter it; this is
  unverified.

**3.3 The genus and the pair.**

- **The genus.** After a miss it comes back after a median 6 answers, against 16 after a right answer (median over
  the 15 players).
- **The pair.** After a mix-up, the pair comes back within 10 answers for a median 92% of mix-ups. Pooled over
  players, the routes of those returns were:
  - Again: 765;
  - custom quiz: 138;
  - duel: 79;
  - comeback: 51;
  - draw: 46.
- **The Again shows a new photo.** Each Again is matched to the mix-up that queued its pair: the waiting pairs are
  rebuilt from the log, one per pair, with every mix-up on it while it waited (`quiz.js` `rematchAdd`) [code]. All 818
  Agains matched a waiting pair. 8 of them (1%) showed an observation of one of those mix-ups.

**3.4 Heliofungia across players** [measured]:

- **The pool.** `data.json` holds 39 *Heliofungia* photos from 25 observations: 20 labelled *H. actiniformis*,
  4 *H. fralinae* (10 photos) and 1 at genus.
- **Results.** Over 16 players, *H. fralinae* photos were shown 28 times with 7 misses (25%). *H. actiniformis*
  photos were shown 106 times with 4 misses (4%).
- **Wrong answers on *H. fralinae*:**
  - Lithophyllon: 3;
  - Fungia: 2;
  - Pocillopora: 1;
  - Plerogyra: 1.
- **Per player.** Of the 10 players who met both species, 5 missed *H. fralinae* more often than *H. actiniformis*,
  1 the reverse and 4 equally. The numbers are small.

## 4. The iNaturalist observations behind P1's misses

Read on 2026-12-04 through the public API (`api.inaturalist.org/v1/observations/<id>`, `/v1/taxa/53677,847183`), with
the observation id as the only query term [source]. Identifiers are not named here.

- **[156010407](https://www.inaturalist.org/observations/156010407)** (Dauin, 2023-04-19; game photos
  `heliofungia-cand-269732379` and `-269732506`). The identifications, in order:
  1. 2023-04-22: the observer put Fungiidae (family). Identifier A put *Cycloseris* (genus, "cf").
  2. 2023-04-23: identifier A changed to *Lithophyllon*, and the observer followed. Identifier B put *Lithophyllon*
     too, with the comment «Cycloseris septa are usually a bit thicker and rougher along the margin. The specimens on
     the top edge of the photo show the usual saw-tooth shape of the Lithophyllon/Fungia/Danafungia group». A comment
     asked for identifier B's input.
  3. 2023-04-29: identifier B proposed *Heliofungia fralinae* (species), marked as disagreeing with the standing
     *Lithophyllon*. Identifier A and the observer agreed, and their earlier identifications were withdrawn.

  The result: community taxon *H. fralinae*, Research Grade, with 3 current identifications. **The experts went
  Fungiidae → *Cycloseris* → *Lithophyllon* → *H. fralinae*: P1 stopped at the same *Lithophyllon* step they passed
  through.**
- **[406194894](https://www.inaturalist.org/observations/406194894)** (Dauin, 2026-10-03, IMR's own photo; game photos
  `heliofungia-medium-746237165`, `-macro-746237143` and `-cand-746237195`).
  - Identifications: the observer, Fungiidae (family, current). Identifier A, 2026-10-07, *H. fralinae* (species), with
    the note «purple acrospheres».
  - Status: observation taxon *H. fralinae*, but the community taxon is Fungiidae, at family. Quality grade: Needs ID.
  - **So the genus this photo is asked under rests on one identification, and the community agrees only at family.**
- **156011277 and 156011354**, the other two *H. fralinae* observations, are Research Grade. Identifier A put
  *H. fralinae* from the first day, and 3 others agreed. There was no debate.

## 5. Limits

- **The pool is a proxy** [inference]. The draw's real pool is not logged. §3.2 uses every observation shown for the
  genus to anyone, so photos removed or added over the month blur it.
- **The memory buckets follow the engine's rule** [code]. A history is kept per photo (`core/ability.js`), and an
  observation takes its highest photo bucket (`model.js` `colonyMem`), not a sum over its photos. The device's memory
  is rebuilt from the log, so answers given on another device or before a reset may differ from what the device held.
- **Observations are mapped with today's `data.json`.** 790 photo ids are no longer there, and each counts as its own
  observation.
- **The route is inferred for rows without the selection record** (before v267). A two-name question in the photo quiz
  that is not a duel or an exam is counted as an Again, including in the custom quiz and a comeback (quiz.js
  `planPhoto` allows an Again there). The draw and the opening are not told apart. Live-game answers (mode `live`,
  trainer-selected) form their own route and their order comes from the recorded time, not from the id (live.js
  `liveAid`). The study script now does both; **the figures in this note were computed before that fix and are to be
  recomputed on a fresh read of the answer log** (routes in §3.3, the engine draw pick rates in §3.2, the photo-reuse
  comparison and the return windows may move slightly).
- **The custom quiz is included.** It narrows the genera, so pairs and observations come back more there.
- **The numbers are small:** 15 players, and a few events per player for the observation returns. The medians are
  descriptive; no test was run and no value is fitted (REE-395: no tuning on today's players).
- **One evening.** P1 met 3 *H. fralinae* questions. Her case illustrates the loop; it does not size it.

## 6. Conclusion: which mechanism drives the loop

1. **What comes back first and fastest is the pair and the genus, each time with a new photo** [measured]. A mix-up's
   pair is back within 10 answers about 9 times in 10, mostly through the Again 2 questions later. A missed Again
   queues another. Duels weigh the player's own mix-ups ×3. The missed genus is back after about 6 answers instead of
   16, through its draw weight [code: `CONTRAST`, `duelPick`, `drawW`]. For P1 this produced 23 pair returns and 20
   genus returns from 25 misses.
2. **The exact photo or observation comes back too, but less often and later** [measured]. That is about 8% within
   50 answers after a miss against 3% after a right answer, through the memory weight of bucket 1 (×1.42 in code,
   about ×1.2 measured against unseen photos). For P1 it was 5 of 25 misses, each 34 to 41 answers later. One of them
   was the *H. fralinae* photo she had disputed.
3. **A small atypical subset turns the genus loop into "the same photos"** [inference from §2, §3.4, §4]. *H. fralinae*
   is 4 of the 25 *Heliofungia* observations, and players miss it about 6 times more often than *H. actiniformis*
   (pooled). Each miss raises the genus's draw weight. That brings back *Heliofungia*, and with it, often enough, one of
   the same few atypical observations. The Again then practises the typical other genus (#48 showed a *Lithophyllon*),
   not the atypical species. Nothing in the engine tells an atypical species from a genus not learned yet: there is no
   species term and no per-observation difficulty for corals (REE-374 inventory, 2026-12-04).
4. **For REE-395** [inference]:
   - The missed-photo weight is a real but secondary driver.
   - The Again, the duels' mix-up weight and the genus draw weight carry most of the returns players feel.
   - One *H. fralinae* observation is asked at genus on a single identification (§4). That is a curation point for
     Pierre, not an engine one.
