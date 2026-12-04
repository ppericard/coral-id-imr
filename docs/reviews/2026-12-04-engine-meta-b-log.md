# Engine meta-study, survey B: what the answer log can and cannot estimate (2026-12-04)

**Status: a survey (docs only, Part of REE-395).** Counts only, no fit. It changes no code, no sheet tab and no rule.
It answers survey B of the meta-study's plan (`docs/reviews/2026-12-04-engine-reference-meta-study-plan.md`, section 6
B; PR #1799), chosen by Pierre on 2026-12-04 at 21:04 Manila. Written against `origin/main` at `443d193c`. The scripts
and their inputs: [tools/studies/ree395/survey-b/](../../tools/studies/ree395/survey-b/README.md). No player is named
(rule D2); devices appear only as counts.

**Labels (rule W11).** [measured]: counted on the log read at 21:06 Manila. [inferred]: this survey's reading of a count
(an estimability call, a likely cause); the structural sub-studies decide. A "right − expected" figure is the mean of
(right − the logged Expected) in points over the answers that carry one; the logged Expected is the app's chance before
the format's offset (`core/elo.js` `fmtOffsetsOf`), so a format's figure includes what its offset corrects.

## Summary

1. **The log is fresh, today's answers included** [measured]. 10,365 answer rows from 2026-11-01 19:54 to 2026-12-04
   20:56 (sheet time zone Asia/Taipei, UTC+8, the same as Manila; the newest row's UTC offset is +480, i.e. UTC+8). Today:
   320 rows, rows 10047 to 10366, the first at 16:29; 108 between 16:00 and 18:00, all from one device (the coral player of
   this afternoon). Every row of today comes after every older row: the tab is in order.
2. **Who played** [measured]. 17 devices since the Device column began (row 4268, 2026-11-08 21:14): 12 with 100 answers
   or more, 4 with 500 or more, 1 with 1,000 or more. The 4,266 earlier rows carry no device, so every per-player figure
   and every sequence below reads 6,090 of the 10,365 answers. Corals 6,576 answers (16 devices), fish 3,621 (9), sea
   slugs 168 (2).
3. **The tree** [measured]. Each subject is asked at one rank in practice: coral genus (45 units, median 152 answers and
   11 devices each), fish family (65 units, median 28 answers and 4 devices), sea-slug genus (26 units, median 6 answers,
   1 device). Below the unit asked: fish genus 168 answers over 16 units, fish species 4, sea-slug species 1. The species
   of the photos shown is known for 3,785 coral answers (131 species, 44 with 30 answers or more) and every fish answer
   (550 species, median 5 answers).
4. **The specimen and the photo** [measured]. Corals: 1,655 photos (median 4 answers, 132 with 10 or more), 1,111
   observations (median 4, 115 with 10 or more). Fish: 2,895 photos, median 1 answer, none with 10. A fish photo's own
   difficulty cannot be estimated from its answers; only through its unit, its species and its descriptors [inferred].
5. **Descriptors** [measured]. The corals' view, quality, sharpness and source cover 94-99% of coral answers, each level
   with 160 answers or more from 12 or more devices. The fish's judged ease, phase and framing cover 83% of fish answers;
   right − expected falls from +13.9 points at ease 1 to +3.0 at ease 5. Sea slugs: 168 answers, 2 devices. No coral photo
   carries a judged ease. Seconds are logged on 9,740 rows, the enlarged flag on 9,797 (638 enlarged).
6. **Formats and alternatives** [measured]. A look-alike among the choices (the scoring record's `l`): 3,164 answers at
   −4.4 points right − expected, against +12.1 without one (5,137 answers). Coral 2-plausible questions (k2) +13.7, k3
   +15.9, 4 choices +4.0. Typed 200 answers, Find the X 20, exams 29, ultimate none. 264 coral mix-up pairs (36 with 10
   misses or more), 121 fish pairs (13 with 10 or more).
7. **What comes back after a miss** [measured, 17 devices]. Of 1,141 misses, the same photo came back to the same device
   217 times (19%), against 423 of 4,949 right answers (8.5%): a missed photo returns about 2.2 times as often. Its right %
   on return: 58% at 11-30 answers later, 68% at 31-100, 66% beyond. Another photo of the same specimen came back 3 times
   only. Of 1,212 photos a device missed, 979 were never answered right by it, 86 were missed twice or more, 17 three
   times or more. The mix-up pair came back after 1,084 of the misses, 676 of them within 2 answers (622 by the Again).
8. **Sessions and the one-tap answers** [measured]. 54 sessions (a 30-minute gap ends one; the 10-minute or 60-minute cut gives 61
   and 50), median 67 answers. 37% end on a miss, against a miss rate of about 19%; the last 5 answers of a session of 10
   or more are right 77% of the time against 81% over the whole session. 332 pulse events from 23 devices hold 70
   ratings (57 ok, 12 easy, 1 hard); how many prompts were shown or dismissed cannot be read from the columns read.
9. **The selection record** [measured]. 193 rows carry one (sheet v267, from 2026-12-04 20:18; 2 devices); 113 hold both
   shadow selectors' choices. It is the start of REE-377's record, too young to read.
10. **One line per part of the skeleton**: section 9.

## 1. Freshness: the newest row, its time zone, today's answers

[measured] The spreadsheet's own time zone is Asia/Taipei (UTC+8, Manila's offset); the Time cells are written in it.
The newest row, 10366, is 2026-12-04 20:56 with a UTC offset of 480 (the device at UTC+8). UTC offsets over the whole log:
480 on 10,009 rows, 60 on 345, 180 on 3, blank on 8.

| | Value |
| --- | --- |
| Data rows (row 1 is the header) | 10,365 (rows 2 to 10366) |
| Last row before today | 10046, 2026-12-03 22:29 |
| Today's rows | 320, rows 10047 to 10366, from 16:29 |
| Today by hour | 16:00-16:59: 81; 17:00-17:59: 27; 18:00-18:59: 18; 20:00-20:59: 194 |
| Today between 12:00 and 18:00 | 108, one device |
| Today's devices | 3 (164, 146 and 10 answers) |
| Reports tab | 36 reports, the last 4 dated 2026-12-04 (the Time column only was read) |

**Today's answers are in the sheet** (the afternoon's ~100 answers of a coral player: 108 from one device between 16:29
and 18:00). The integrator relayed that an earlier connector read saw no answer after 2026-12-03 22:29 and no report
after 2026-11-21. That timestamp is exactly the last row before today's (row 10046). Today's rows sit at the end of the tab,
in order, in the same tab and spreadsheet the admin reads (the sync script `tools/sync/Code.gs` is bound to it and reads
its Answers and Reports tabs). The likeliest cause is a read bounded to the tab's earlier length or a copy made before
16:29 [inferred; the earlier read itself was not available to check]. To check freshness, read the tab's row count first
(the spreadsheet's `gridProperties.rowCount`, 10366 here) and then the last rows.

Answers per day, for the record: 2026-11-01 to 11-09 between 31 and 1,183 a day, then gaps (none on 11-10, 11-11,
11-14 to 11-16, 11-23, 11-26, 11-29, 11-30), 537 on 12-01, 822 on 12-02, 872 on 12-03, 320 on 12-04.

## 2. Players

[measured] The Answers tab has no anonymous id: the Name column (never read here) and, from row 4268 (2026-11-08
21:14), the device's anonymous id. The device stands in for the player; a player with two devices counts twice
[inferred: the number of players is at most 17 since 2026-11-08 and REE-393's note counted 18 over the whole log].

| Devices with at least | 1 | 10 | 50 | 100 | 200 | 500 | 1,000 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| All subjects | 17 | 16 | 13 | 12 | 11 | 4 | 1 |

Answers per device: median 241 (quartiles 81 and 404, at most 1,144).

| Subject | Answers | Answers with a device | Devices | ≥ 50 | ≥ 100 | ≥ 200 | ≥ 500 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | 6,576 | 3,847 | 16 | 13 | 10 | 7 | 2 |
| Fish | 3,621 | 2,084 | 9 | 6 | 6 | 3 | 1 |
| Sea slugs | 168 | 168 | 2 | 1 | 1 | 0 | 0 |

## 3. Nodes at each depth

[measured] The unit asked (Genus shown, read in its subject's scheme, `core.js` `unitIn`); "devices" counts only rows
with a device. Wink answers (10, fish) are left out of every table from here on.

| Subject, rank asked | Answers | Units | Answers per unit: median (quartiles, range) | Units ≥ 30 answers | Devices per unit: median | Units with ≥ 5 devices |
| --- | --- | --- | --- | --- | --- | --- |
| Coral genus | 6,576 | 45 | 152 (110-178, 24-295) | 44 | 11 | 40 |
| Fish family | 3,439 | 65 | 28 (18-83, 9-188) | 31 | 4 | 32 |
| Fish genus | 168 | 16 | 7 (2-16, 1-29) | 0 | 0 | 0 |
| Fish species | 4 | 4 | 1 | 0 | 1 | 0 |
| Sea-slug genus | 167 | 26 | 6 (3-9, 1-17) | 0 | 1 | 0 |
| Sea-slug species | 1 | 1 | 1 | 0 | 1 | 0 |

**Below the unit asked: the species of the photos shown** (Species shown, else the photo record's taxon when it names a
species; a coral record identified to the genus only is left out).

| Subject | Answers with a species | Species | Answers per species: median (quartiles) | ≥ 10 | ≥ 30 | ≥ 100 |
| --- | --- | --- | --- | --- | --- | --- |
| Corals | 3,785 | 131 | 16 (7-38) | 84 | 44 | 8 |
| Fish | 3,611 | 550 | 5 (2-9) | 122 | 7 | 0 |
| Sea slugs | 145 | 73 | 2 (1-3) | 0 | 0 | 0 |

Every question asks one rank, and its choices are of that rank (genus asked, over the three subjects, 6,812 answers with
choices; fish family 3,338; fish species 5) [measured]. The log holds no answer where the rank asked differs from the rank of the
alternatives, and no answer at two depths about one photo [measured]; the walk-down format (F1's sequential tree) is
not logged yet [measured: no such mode].

## 4. The specimen and the photo

[measured] A photo's observation is the iNaturalist observation its record names (`o`) in the public content files.

| Subject | Photos shown per question | Photos | Answers per photo: median (quartiles, max) | Photos ≥ 10 answers | Photos with ≥ 3 devices | Answers with an observation | Observations | Answers per observation: median (max) | Observations ≥ 10 answers |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | 1: 5,130; 2: 1,167; 3: 279 | 1,655 | 4 (3-6, 35) | 132 | 694 | 5,808 | 1,111 | 4 (31) | 115 |
| Fish | 1: 3,611 | 2,895 | 1 (1-1, 7) | 0 | 30 | 3,003 | 2,470 | 1 (7) | 0 |
| Sea slugs | 1: 168 | 163 | 1 (1-1, 2) | 0 | 0 | 168 | 163 | 1 (2) | 0 |

[inferred] A coral photo's own part (β_x) rests on about 4 answers at the median, and only 694 of the 1,655 photos
have answers from 3 devices or more (devices are known from 2026-11-08 only): shrinkage toward its
observation and unit will dominate it for most photos. The coral observation level (1,111 observations, median 4 answers)
is barely distinct from the photo level (1,655 photos): most observations have one or two photos in play. A fish photo or
observation has one answer at the median: nothing below the species can be estimated from its own answers.

## 5. Descriptors of a photo and its conditions

[measured] One descriptor value per question: the value when every photo shown shares it, "mixed" when described photos
differ, "partly unknown" when some photo shown has no description, "unknown" when none has one. Right % is held near the aim by the engine for every player (rule L12), so right − expected is the
column to read; the logged Expected already includes the judged ease where the app reads it (fish), so a gradient in that
column says how far the app's use of the ease misses, not the ease's effect.

**Corals** (`analysis.js` `photoMeta`: 2,054 photos described; no coral photo has a judged ease).

| Descriptor | Level | Answers | Right % | Right − expected | Devices |
| --- | --- | --- | --- | --- | --- |
| View | wide | 3,417 | 79.3 | +6.3 | 15 |
| | medium | 1,216 | 81.0 | +6.9 | 14 |
| | macro | 427 | 83.1 | +3.4 | 15 |
| | several photos | 1,446 | 78.6 | +3.8 | 14 |
| Quality | good | 1,974 | 81.6 | +7.1 | 15 |
| | fair | 3,980 | 78.3 | +4.6 | 15 |
| | poor | 160 | 81.3 | +9.5 | 12 |
| | mixed | 371 | 84.1 | +9.0 | 13 |
| Sharpness (tertile of the described photos) | high | 1,887 | 79.2 | +5.2 | 14 |
| | mid | 1,759 | 81.8 | +8.5 | 14 |
| | low | 1,691 | 80.1 | +4.7 | 15 |
| | mixed | 821 | 78.2 | +3.1 | 14 |
| | partly unknown | 54 | 85.2 | +14.4 | 6 |
| Source | iNaturalist | 4,865 | 78.7 | +5.6 | 15 |
| | the admin's own | 943 | 83.1 | +6.3 | 15 |
| | IMR lecture | 677 | 82.3 | +5.8 | 14 |

Unknown on 70 to 364 answers per descriptor. "Partly unknown" (some photos of a several-photo question described, others
not) is kept apart: 54 answers, sharpness only.

**Fish** (`analysis.js` `photoMetaFish`; 608 answers, 17%, on photos with no judged record).

| Descriptor | Level | Answers | Right % | Right − expected | Devices |
| --- | --- | --- | --- | --- | --- |
| Judged ease | 1 | 166 | 92.2 | +13.9 | 7 |
| | 2 | 327 | 90.5 | +11.1 | 8 |
| | 3 | 626 | 87.9 | +6.4 | 8 |
| | 4 | 1,364 | 86.1 | +3.7 | 9 |
| | 5 | 520 | 84.0 | +3.0 | 9 |
| Phase | none | 2,741 | 86.7 | +5.3 | 9 |
| | juvenile | 149 | 87.9 | +8.1 | 8 |
| | male | 62 | 87.1 | +4.2 | 7 |
| | female | 42 | 95.2 | +9.5 | 6 |
| | intermediate | 9 | 100 | +10.3 | 4 |
| Framing | profile | 2,330 | 86.3 | +4.8 | 9 |
| | oblique | 522 | 88.3 | +6.9 | 8 |
| | from above | 110 | 93.6 | +11.4 | 6 |
| | head-on | 37 | 89.2 | +11.8 | 4 |
| | tail | 4 | 100 | +16.3 | 2 |
| Whole fish | whole | 2,889 | 86.7 | +5.2 | 9 |
| | part | 114 | 93.9 | +12.6 | 8 |

**Sea slugs**: ease 4 on 45 answers, ease 5 on 118, the rest 5; framing profile 83, oblique 54, from above 30; 2 devices.

**Conditions not described** [measured: no field]: light, the subject's size in the frame, its position, turbidity. The
corals' quality and sharpness and the fish's framing are the nearest proxies. Pierre's "degraded conditions" (2026-12-04
20:54) has no descriptor of its own in the files; a judged condition would have to be added before the log can say
anything about it [inferred].

## 6. Formats and kinds of alternatives

[measured] The format as `core/elo.js` `fmtOf` reads it from the Mode and the number of choices.

| Format | Corals: answers, right − expected, devices | Fish | Sea slugs |
| --- | --- | --- | --- |
| 4 choices (k4) | 2,790, +4.0, 15 | 2,494, +7.3, 8 | 99, +1.6, 1 |
| 4 shown, 2 plausible (k2) | 1,529, +13.7, 14 | 371, +4.7, 8 | 32, −3.3, 2 |
| 4 shown, 3 plausible (k3) | 220, +15.9, 10 | 10, +21.9, 1 | |
| Again (2 choices after a mix-up) | 1,002, +1.6, 14 | 384, −0.4, 8 | 24, +1.8, 1 |
| Duel tab | 730, +0.3, 4 | 12, −14.5, 1 | |
| Duel in the quiz | 208, +3.9, 12 | 205, +5.0, 6 | 4, +7.0, 1 |
| Typed | 94, −8.9, 6 | 102, +3.0, 6 | 4, −16.0, 1 |
| Exam | 3, +8.0, 1 | 18, +6.2, 3 | |
| Find the X | | 15, +14.5, 3 | 5, +15.2, 1 |
| Ultimate exam | none | none | none |

Other flags over all subjects: custom quiz `|s` 766 answers (2 devices), comeback `|c` 413 (16), reserve `|h` 13, typed
trial `|e` 19.

**Kinds of alternatives.**

| What | Answers | Right % | Right − expected | Devices |
| --- | --- | --- | --- | --- |
| A look-alike among the choices (scoring `l`) | 3,164 | 69.6 | −4.4 | 15 |
| No look-alike | 5,137 | 90.9 | +12.1 | 17 |
| A known mix-up term in the score (scoring `c`) | 1,608 | 77.9 | +9.1 | 14 |
| A photo memory term (scoring `f`) | 1,065 | 78.6 | +4.3 | 15 |
| Names shown scientific (Offered, from v239) | 2,457 | 76.6 | +5.4 | 10 |
| Names shown common | 70 | 78.6 | +2.7 | 2 |

The scoring record is on 8,301 answers, the Offered column on 2,551; a decoy photo (a Find the X's other tiles) is in the
Offered of 1 answer only.

**Mix-up pairs** (a wrong name given, as an unordered pair).

| Subject | Misses | Pairs | Misses per pair: median (max) | Pairs ≥ 5 misses | ≥ 10 | ≥ 20 | Pairs missed by ≥ 3 devices |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | 1,323 | 264 | 2 (58) | 76 | 36 | 14 | 44 |
| Fish | 441 | 121 | 2 (30) | 23 | 13 | 4 | 12 |
| Sea slugs | 27 | 17 | 1 (4) | 0 | 0 | 0 | 0 |

[inferred] The look-alike split (16.5 points between with and without) is larger than any format's, which supports F5's
guess that the k2 and k3 offsets measure how far the wrong choices are; S5 decides.

## 7. Repeats after a miss: photo, specimen, species, unit, pair

[measured] Per device, in time order (6,090 answers, 17 devices). For each answer, the next answer of the same device
that shares the photo (any photo shown), another photo of the same observation, another observation of the same species
and unit, the same unit, or, after a miss, both units of the mix-up in play (the unit shown and the name given: one of
the two asked and the other among the choices; an unrelated unit asked with both offered does not count). An observation
is one key whether its record gives its URL or its bare number. Lag in answers; "right %" on the return.

| Kind | After a miss: returned / misses | After a right answer: returned / rights |
| --- | --- | --- |
| Same photo | 217 / 1,141 (19.0%) | 423 / 4,949 (8.5%) |
| Another photo of the same specimen | 3 / 1,141 | 13 / 4,949 |
| Another specimen of the same species | 459 / 1,141 (40.2%) | 1,877 / 4,949 (37.9%) |
| Same unit | 1,043 / 1,141 (91.4%) | 4,214 / 4,949 (85.1%) |
| The mix-up pair | 1,084 / 1,141 (95.0%) | not applicable |

**By lag, after a miss** (returns, right % on return; the route is the selection record's, else the format).

| Lag (answers) | Same photo | Another specimen, same species | Same unit | Mix-up pair |
| --- | --- | --- | --- | --- |
| 1-2 | 1, 100% | 74, 69% (Again 71) | 357, 77% (Again 339) | 676, 77% (Again 622) |
| 3-5 | 1, 100% | 56, 77% | 169, 79% | 227, 75% |
| 6-10 | 0 | 35, 71% | 112, 64% | 49, 57% |
| 11-30 | 24, 58% | 92, 78% | 200, 79% | 62, 68% |
| 31-100 | 74, 68% (Duel tab 16) | 122, 69% | 166, 68% | 56, 68% |
| over 100 | 117, 66% (Duel tab 54) | 80, 73% | 39, 80% | 14, 86% |

The same photo after a right answer, for comparison: 81% at 31-100 answers, 83% beyond.

**The loop of the 18:35 report** [measured]. Photos a device missed: 1,212. Never answered right by that device: 979
(81%), most of them never shown to it again. Missed twice or more: 86 (7%); three times or more: 17. Never right and shown
twice or more: 56.

[inferred] A missed photo comes back about 2.2 times as often as one answered right, mostly 31 or more answers later and
the same day; a quarter of those late returns (54 of 217) are the Duel tab's, whose photos the draw does not choose. The
specimen level is not separable from the photo level in the log (3 returns): another photo of a missed specimen almost
never comes back, so F3's middle of the scale (same specimen, other photo) has no data and F4 (another specimen against
the same photo) can be compared only between "same photo" (217) and "same species, other specimen" (459).

## 8. Sessions, their ends, and the one-tap answers

[measured] Sessions per device, a gap longer than the 30-minute cut ending one (a declared cut for counting, not a rule;
the 10-minute and 60-minute cuts give the same picture).

| Gap | Sessions | Length: median (quartiles, max) | ≥ 10 | ≥ 100 | Ends on a miss | Right % of the last 5 (sessions ≥ 10) | Right % over the session |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 10-minute | 61 | 52 (11-101, 789) | 48 | 16 | 36.1% | 76.7 | 80.6 |
| 30-minute | 54 | 67 (16-110, 789) | 45 | 18 | 37.0% | 77.3 | 80.5 |
| 60-minute | 50 | 67 (16-110, 789) | 41 | 17 | 38.0% | 77.6 | 80.5 |

[inferred] Sessions end on a miss about twice as often as a random answer is a miss; with 45 to 54 sessions over 17
devices this is a lead for S1's engagement measures, not an estimate.

**Events** [measured], 2026-11-02 to 2026-12-04 20:55: load 923, pulse 332, sync 90, fromhome 77, err 44, old 19,
photo 3. **The one-tap pulse**: 332 pulse events on 23 devices (16 of which also answered). They are events, not prompts:
one prompt logs its display and then its response, and the tips log pulse events too (`quiz.js` `pulseAsk`, the tips'
`ev('pulse', …)`); the Detail column keeps the rating only when it is easy, ok or hard (`tools/sync/src/events.gs`).
So 70 events hold a rating (ok 57, easy 12, hard 1), and the other 262 mix displays, "Not now" and tip actions: the
number of prompts shown and of prompts dismissed is not available from the columns read (telling them apart needs the
Message and Where columns, not read here: Message can carry a name in other kinds of event). By the player's recent
right % (`rr`), of the rated events: under 60%, 1 hard and 5 ok; 80% and over, 7 easy and 19 ok.

## 9. The skeleton, part by part: estimable now, at a gate, or not logged

[inferred] A survey's call from the counts above, to be weighed by each structural study. "Now": enough answers from
enough devices for a pooled parameter with shrinkage (roughly hundreds of answers from 5 devices or more per parameter, or
partial pooling over many items each with a few). "Gate": the count it needs, in the log's own terms. Players are the
unit (rules L11, L12): with 17 devices, any per-player effect rests on few players.

| Part (plan section 5.2) | Coral | Fish | Sea slugs | What the log holds |
| --- | --- | --- | --- | --- |
| δ_p(n), knowledge at the node asked | Now (genus: 45 units, median 11 devices) | Now at family (median 4 devices); gate at genus and species (168 and 4 answers) | Gate (2 devices) | One rank asked per subject |
| δ_p(n) at nodes above the asked one | Not logged as such: no question asks above the unit; only through pooling of the units' answers | Same (no order or class asked) | Same | |
| β_n, pooled difficulty per node | Now (genus); species below it: now for 44 species with ≥ 30 answers | Family now; species: gate (median 5 answers, 7 species ≥ 30) | Gate | Species shown on every fish row, 58% of coral rows |
| β at the observation | Weak: 1,111 observations, median 4; barely distinct from the photo | Not estimable (median 1) | Not estimable | |
| β_x, the photo | Through shrinkage only (median 4 answers, 2 devices) | Not estimable on its own (median 1) | Not estimable | |
| ωᵀz(x), descriptors | Now: view, quality, sharpness, source, each level ≥ 160 answers, ≥ 12 devices | Now: judged ease, framing; phase gate (male 62, female 42) | Gate | Conditions (light, size, position) not logged |
| κ_p, closeness of the alternatives | Pooled now (264 pairs, 36 with ≥ 10 misses); per player: gate | Pooled for 13 pairs with ≥ 10 misses; rest gate | Gate | Look-alike flag on 8,301 rows |
| m_p, photo history | Same photo after a miss: 217 returns; gate for a lag curve per bin (24 to 117 per bin) | Few returns (fish photos rarely repeat) | Not estimable | Device era only |
| m_p, specimen history | Not estimable: 3 returns of another photo of a missed specimen | Same | Same | |
| m_p, species or unit history (transfer) | Now: 459 returns of another specimen after a miss, 1,877 after a right | Included in those counts | Gate | |
| φ_f, the format | Now for k4, k2, Again, quiz duel; Duel tab 730 answers from 4 devices; gate for typed (94), k3 (220), exam (3), find (0) | Now for k4, k2, Again, quiz duel, typed; gate for exam (18), find (15), k3 (10) | Gate | Ultimate: none logged |
| The name form | Scientific only in practice (2,457 of 2,527 Offered rows) | | | Common names: 70 answers |
| Several photos together (F6) | Now: 1,167 questions with 2 photos, 279 with 3 | Not logged (one photo each) | Not logged | |
| G_q, guess rate | Structural (1/k); the logged k and choices allow a check | Same | Same | |
| R, recall after a break | Comeback answers 413 (16 devices) | Included | | |
| J(q), several judgements | Not logged: no compound format yet (REE-362) | Same | Same | |
| Sessions and their ends (S1) | 54 sessions; a lead, not an estimate | Included | | Pulse: 70 ratings among 332 events from 23 devices; prompts shown and dismissed not separable in the columns read |
| The selection record (S7, REE-377) | 193 rows from 20:18 today (v267), 2 devices | | | Gate: the shadow needs weeks of play |
| The route | In the selection record only, from v267 | | | Before v267: inferred from the Mode only |

**What the log cannot say at any size, as logged today** [measured: no field]: the observation conditions (beyond the
proxies), a question asked at two depths of one photo, a walk down the tree, confidence, and what a player looked at
before answering (only the time and the enlarged flag).

## 10. For the structural sub-studies

- **S1** (objective and measures): sessions, their ends and the pulse are in sections 8 and 9; transfer can be read as
  "another specimen of the same species" (section 7), 459 returns after a miss.
- **S2** (the tree): one rank asked per subject; the depth below the unit is in the photos' species, not in questions.
  F1 (sequential tree) has no logged walk-down to test.
- **S3** (specimen and photo): photos and observations are nearly the same level on the corals; fish photos answer once.
  Descriptors carry what the photo's own answers cannot (section 5); degraded conditions are not described.
- **S4** (memory): section 7's table is the data; the specimen middle of F3 is empty; the Duel tab's photos are a quarter
  of the late returns of a missed photo.
- **S5** (formats and alternatives): the look-alike split and the k2/k3 residuals (section 6).
- **S6, S7**: the selection record began today; REE-377's shadow will be the data.

## 11. Method and limits

- **Read** (2026-12-04, 21:05 to 21:12 Manila, Google Sheets connector, read-only): the spreadsheet's tab list and time
  zone; Answers rows 1 to 10366, columns B to O, Q to W and Y to AC; Events rows 1 to 1489, columns A to C and G; Reports
  column A (Time) only. Never read: the Name column, the typed text and rejected tries, the Events' Message. The replies
  were kept outside the repository and deleted after the counts.
- **Devices are not players**; the first 4,266 rows have no device. A count of players over the whole log needs the
  Name column, pseudonymised at once (the integrator's to run).
- **Photo records** come from today's content files: a photo removed since it was answered has no descriptor or
  observation ("unknown" rows).
- **Right − expected** uses the logged Expected, which changed with the app's versions (rules versions coral r17 and r18,
  fish r11 where logged); it is a check across versions, not a calibration of one.
- No fit, no interval: the counts say what could be estimated, not what the estimate would be (plan section 6 B).

Reproduce: `node tools/studies/ree395/survey-b/count.js <raw dir> --json <out.json>`
([README](../../tools/studies/ree395/survey-b/README.md)).
