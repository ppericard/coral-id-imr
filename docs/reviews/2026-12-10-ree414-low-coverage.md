# The level of players who reach the gate having opened few units (REE-414, 2026-12-10)

**Status: a study and its read-only tool. Nothing is built, served or changed in the app, the core or the sheet.** A
follow-up to step 1 ([2026-12-09-ree414-level-replay.md](2026-12-09-ree414-level-replay.md), #1864) and to the
perimeters study ([2026-12-10-ree414-perimeters.md](2026-12-10-ree414-perimeters.md), #1870). It reuses their replay
and their one scale: every quantity compared across devices is an expected success on a frozen reference draw, read
through the device's own model. No player is named and no device id is written (rule D2).

**Pierre's words that set it** (REE-414, 2026-12-10 07:59), a doubt, not a decision: «plein de gens qui arrivent et qui
ont ouvert peut-être 8 genres ou 10 … sur 60 et qui arrivent à ces 200 questions … surtout ceux qui sont pas très bons
parce qu'ils n'ouvrent pas rapidement les unités … est-ce qu'on arrive vraiment à estimer correctement leur niveau pour
ces cas-là?»

## Summary (two minutes; written after the run)

1. **Under today's 200-answer gate, no device in this log arrived with few units opened** [measured]: the fewest were
   16 of 45 coral genera (36%) and 27 of 67 fish families (40%). A width gate (W20) is where low coverage appears: 2
   coral and 4 of 8 fish devices enter with under 25% opened, the fewest with 8 genera and 6 families.
2. **For the fish devices admitted that way, the level is relatively overestimated on the families they open next**
   [measured]: −4.6 points [−7.3, −1.8], all 4 devices below 0 (first answers in new families against answers on known
   ones, from the state frozen at the gate). The 2 coral devices are too few to tell (−12.1). Elsewhere the measure
   cannot tell, and today's gate has no device in that band.
3. **The verdict holds on average but moves** [measured]: after a low-coverage admission the level dips by a median 4
   to 6 points of expected success (up to 17), against 1 to 5 for the others, and ends the log no lower (median 0 to
   +10). Pairs with a low-coverage device flip 2.5 to 6 times per 100 pair-days on the boards, the others 0 to 1.
4. **Fixes, none chosen** [measured]: a 25% coverage floor removes every low-coverage entry and delays the fish's median
   entry from 65 to 118 answers; widening the inherited part's variance changes nothing (in the diagonal state the
   per-unit widening averages out); a level on opened units only admits like W20, from 9–10% opened. No candidate's
   misordering can be told from W20's at these sizes.
5. A device stands for a player, and rows before the Device column are not read: Pierre's «8 genres ou 10» at 200
   answers may be players this log counts from row 4268 only (section 8).

## 1. Declared before the run (rule L11)

This section is written and committed before the replay is run on the log.

**Definitions.**

- **Units** are step 1's end units of the whole subject (corals: the 45 game genera; fish: the 67 families). A unit is
  **opened** at a moment when the device's state holds a part of its own for it (the device has answered it). The
  **coverage** is the share of the units opened.
- **The gates**, read along each device's path every 5 answers:
  - **n200**: 200 answers in the subject (today's rule);
  - **W20**: the 90% width of S, the whole-tree score, at most 20 points of expected success (entry; with r = 1.25 a
    device leaves above 25 points, as in the perimeters study).
  The **gate moment** is the first point where the gate admits the device.
- **The level** is rootS, the root's expected success on the reference draw (the Elo shown, on the one scale); S, the
  whole-tree score, is read beside it.
- **Coverage bands** at the gate moment: under 25%, 25% to 50%, over 50%.

**Question 1: how much is opened at the gate.** Per subject and gate: the distribution of units opened and of coverage
at the gate moment over the devices admitted, and how many are admitted with under 25%.

**Question 2: does the level at the gate predict the units opened later?** For each device admitted, its state frozen
at the gate moment predicts its later answers (to the end of the log) on observations never seen, as step 1's arms do.
Two sets of later answers:

- **first answers in later-opened units**: the first such answer on each unit that was not opened at the gate moment;
- **the rest**: the later answers on units already opened at the gate moment.

Per device: right minus expected on each set, and the paired difference (first answers minus the rest), which removes
what the device learned after the gate from both. Then the mean over devices, overall and per coverage band, with 95%
intervals over 2,000 resamples of whole devices. Reading declared now: "the level is overestimated where coverage is
low" needs the paired difference below 0 with its interval's upper end below 0 in the lowest band; an interval across 0
is "the measure cannot tell"; fewer than 3 devices in a band, "too few devices to tell". Step 1 measured −4.7 points on
the corals and +8.9 on the fish for first answers, without the pairing.

**Question 3: does the gate's verdict change later?** For the devices admitted with under 50% coverage, against the
others: along the path after the gate moment, the largest fall of the level (rootS and S, in points of expected
success) and its end-of-log change; on the daily boards after admission (each gate's own order: n200 by the level,
W20 by S), the order flips between consecutive days per pair-day, for pairs with a low-coverage device and for the
others.

**Question 4: candidate fixes, none chosen.** Each is replayed on step 1's daily rosters (admitted share of device-days,
share of admitted pairs ordered against the later outcome L) and along the paths (devices admitted, their coverage at
admission):

- **coverage in the gate**: W20 (and n200) with at least 25%, or at least 50%, of the units opened;
- **a widened inherited part**: S recomputed with each unopened unit's deviation variance increased by the square of
  the bias measured in question 2 (the lowest band's paired difference, in logits through the mean chance of those
  answers), the gate W ≤ 20 on that S and its order by it. The bias is measured on the same devices: an in-sample
  candidate, labelled so;
- **opened units only**: S computed over the opened units alone (equal weight among them), its width gate at 20 and
  its order by it. Each device is then read on a different draw, which the one scale was built to avoid: the study
  reports what it does, not that it is comparable.

**What the run must not do**: choose a fix, a band or a threshold; name a device; read a figure from fewer than three
devices as a result.

## 2. The run

**Labels (rule W11).** [measured]: computed on the Answers tab of the sync sheet, rows 4268 to 15950, read read-only
through the Google Sheets connector at about 08:00 Manila on 2026-12-10 (columns B to O, R to W and Y; never the Name
column, the Activity tab or any column with names). 11,668 rows with a device: 4,788 coral, 6,712 fish, 168 sea slug;
16 coral and 15 fish devices. [inferred]: this note's reading. Everything in sections 3 to 6 is [measured] unless
marked.

- **A check of the tool**, as in step 1: the frozen state's chance for the first answer after each cutoff equals the
  replay's own (122 of 122 coral answers, 114 of 114 fish answers).
- **Compute**: the folds (39 s) and the replay (103 s) in one machine slot (rule W24). One run. A crash check on a slice
  of four devices per subject ran before it and gave no figures used here. A first launch was stopped before it
  produced anything, to move this run's private files into their own folder.
- **Departure from section 1**: section 1 takes the widened candidate's bias from "the lowest band". The tool takes the
  lowest band with 3 paired devices or more. On the fish that is the lowest band (under 25%, 4 devices), as declared.
  On the corals the lowest band holds 2 devices, so the tool took the 25–50% band (+2.5 points, an underestimate):
  section 6's coral "widened" row is therefore not the candidate section 1 describes, and says nothing.
- **Small numbers.** 7 coral and 6 fish devices pass today's gate; 11 and 8 pass W20. Every band holds 0 to 5 devices.

## 3. How much is opened at the gate (question 1)

| | Corals, n200 | Corals, W20 | Fish, n200 | Fish, W20 |
| --- | --- | --- | --- | --- |
| Devices admitted (of all) | 7 of 16 | 11 of 16 | 6 of 15 | 8 of 15 |
| At answers: median (fewest–most) | 200 | 95 (40–140) | 200 | 65 (15–430) |
| Units opened: median (fewest–most) | 33 (16–44) of 45 | 17 (8–38) of 45 | 32 (27–62) of 67 | 20 (6–32) of 67 |
| Coverage: median (fewest–most) | 73% (36–98%) | 38% (18–84%) | 48% (40–93%) | 30% (9–48%) |
| Admitted with under 25% | 0 | 2 | 0 | 4 |

**Reading** [inferred]. Under today's rule no device in this log reached 200 answers with fewer than 16 coral genera or
27 fish families opened: Pierre's case of «8 genres ou 10 … sur 60» at 200 answers is not in this log, though a device
that played before the Device column (row 4268) is counted from row 4268 only. A width gate is where the case appears:
W20 admits 2 coral devices with under 25% of the genera (the fewest with 8) and 4 of the 8 fish devices with under 25%
of the families (the fewest with 6), much earlier than 200 answers.

## 4. Does the level at the gate predict the units opened later? (question 2)

The state frozen at the gate moment predicts every later answer on an observation never seen. "First" is the first
answer in each unit not opened at the gate; "rest", the answers on units opened then. Right minus expected in points;
the paired difference is first minus rest, per device, then the mean, with its 95% interval over devices.

| Gate, band | Devices | First answers | First: right − expected | Rest | **Paired difference** | Devices below 0 |
| --- | --- | --- | --- | --- | --- | --- |
| Corals n200, all | 7 | 73 | −16.6 [−40.6, +4.5] | +3.5 | −20.1 [−45.2, +1.1] | 4 of 7 |
| … 25–50% | 2 | 45 | +5.4 | +4.0 | +1.4: too few devices | 1 of 2 |
| … over 50% | 5 | 28 | −25.4 [−55.7, +3.6] | +3.3 | −28.7 [−58.0, −0.9] | 3 of 5 |
| Corals W20, all | 11 | 152 | +2.7 [−3.4, +8.3] | +4.0 | −1.3 [−7.5, +3.9] | 5 of 11 |
| … under 25% | 2 | 39 | −0.7 | +11.5 | −12.1: too few devices | 2 of 2 |
| … 25–50% | 5 | 97 | +3.7 [+0.9, +6.9] | +1.2 | +2.5 [−0.1, +5.0] | 1 of 5 |
| … over 50% | 4 | 16 | +3.1 [−8.1, +14.3] | +3.7 | −0.6 [−11.6, +10.4] | 2 of 4 |
| Fish n200, all | 6 (4 paired) | 94 | +5.2 [+0.3, +9.3] | +3.7 | +3.8 [−1.0, +8.7] | 1 of 4 |
| … 25–50% | 4 (2 paired) | 65 | +1.0 | +5.2 | −1.0: too few devices | 1 of 2 |
| … over 50% | 2 | 29 | +9.3 | +0.7 | +8.7: too few devices | 0 of 2 |
| Fish W20, all | 8 (6 paired) | 249 | +3.5 [+0.5, +5.7] | +2.6 | −0.3 [−5.5, +6.1] | 4 of 6 |
| … **under 25%** | **4** | 209 | +2.4 [−1.6, +4.9] | +7.0 | **−4.6 [−7.3, −1.8]** | **4 of 4** |
| … 25–50% | 4 (2 paired) | 40 | +5.9 | −1.9 | +8.5: too few devices | 0 of 2 |

No device passed today's gate with under 25% opened, so that band is empty for n200 on both subjects.

**Reading** [inferred], with section 1's rule.

- **Fish, admitted by the width gate with under 25% of the families: the level is relatively overestimated on what
  they open next** (−4.6 points [−7.3, −1.8], all 4 devices below 0). The declared reading holds, on 4 devices. Its size
  is close to step 1's coral first-meeting figure (−4.7). Read with care: their first answers in new families still go
  slightly *better* than the frozen state expects (+2.4); what is worse is that they gain less there than on the
  families they already know (+7.0). The level is not too high in absolute terms; it is too high for the new families
  relative to the old.
- **Corals, admitted by the width gate with under 25%**: 2 devices, both below 0 (−12.1): too few devices to tell.
  Pierre's doubt cannot be answered there.
- **Corals, today's gate**: the strongest shortfall (−28.7 [−58.0, −0.9]) is in the devices with *over 50%* opened, on 28
  first answers: the genera a well-covered device opens last are the hard ones it avoided, not a low-coverage effect.
- **Elsewhere** the measure cannot tell, or the band is too small.

## 5. Does the verdict change later? (question 3)

After the gate moment, along each admitted device's path: the largest fall of the level (rootS) below its value at the
gate, and its change to the end of the log, in points of expected success; the change of the Elo the device itself is
shown, for display. Low coverage: under 50% at the gate. Flips: order changes between consecutive days among admitted
devices on the daily boards, per pair-day.

| Gate, group | Devices | Largest fall: median (max) | Change to the end: median (range) | Elo shown, change: median | Flips per pair-day |
| --- | --- | --- | --- | --- | --- |
| Corals n200, low | 2 | 3.6 (4.5) | +8.5 (+6.9 to +10.0) | +74 | 4 of 65 (pairs with a low device) |
| Corals n200, others | 5 | 0.6 (4.3) | +1.4 (−0.6 to +7.9) | +16 | 0 of 88 |
| Corals W20, low | 7 | 4.2 (9.8) | +3.0 (−4.9 to +14.6) | +29 | 4 of 101 |
| Corals W20, others | 4 | 1.4 (9.9) | +1.5 (−2.0 to +3.7) | +13 | 2 of 244 |
| Fish n200, low | 4 | 6.4 (7.7) | +10.3 (−7.7 to +18.6) | +97 | 1 of 40 |
| Fish n200, others | 2 | 5.3 (8.6) | −2.7 (−6.8 to +1.4): too few | −26 | 0 of 18 |
| Fish W20, low | 8 (every device admitted) | 6.0 (17.4) | 0.0 (−4.3 to +4.9) | −2 | 3 of 78 |
| Fish W20, others | 0 | – | – | – | 0 of 63 |

(On the daily boards the coverage is read on the day a device is first admitted there, which can come after its path's
gate moment: so the fish W20 boards show pairs without a low device although no device passed the gate on its path with
50% or more.)

**Reading** [inferred]. The level of a device admitted with low coverage dips after admission: a median fall of 4 to 6
points of expected success, up to 17 on the fish, against 1 to 5 points for the others. By the end of the log it is
not lower: the median change is 0 to +10 points. The dips are the first meetings with new units (section 4)
[inferred]; the level comes back as those units are learned. On the boards, pairs with a low-coverage device flip
about 2.5 to 6 times in 100 pair-days, the others 0 to 1. So the verdict at admission holds on average, but a
low-coverage device's place moves more while it opens the rest of the tree.

## 6. Candidate fixes (question 4)

Each candidate on the daily rosters (admitted share of device-days, misordered admitted pairs against L, the pairs in
brackets) and along the paths (devices admitted, when, and their coverage then). None is chosen.

| Candidate | Corals: admitted; misordered | Corals: devices; first at (answers); coverage then (fewest) | Fish: admitted; misordered | Fish: devices; first at; coverage then (fewest) |
| --- | --- | --- | --- | --- |
| n200 (today) | 52%; 14% (14) | 7; 200; 73% (36%) | 67%; 29% (7) | 6; 200; 48% (40%) |
| n200 + 25% opened | the same | the same | the same | the same |
| n200 + 50% opened | 44%; 10% (10) | 7; 200 (200–380); 73% (51%) | 48%; 0% (3) | 4; 213 (200–510); 55% (51%) |
| W20 | 64%; 8% (24) | 11; 95 (40–140); 38% (18%) | 100%; 14% (21) | 8; 65 (15–430); 30% (9%) |
| W20 + 25% opened | 64%; 8% (24) | 10; 98 (65–140); 42% (27%) | 100%; 14% (21) | 8; 118 (20–430); 34% (25%) |
| W20 + 50% opened | 56%; 6% (18) | 10; 128 (85–380); 53% (51%) | 62%; 0% (6) | 5; 175 (45–510); 51% (51%) |
| W20 on S, inherited part widened | not the declared candidate (section 2) | 11; 100 (40–140) | 100%; 14% (21) | 8; 68 (15–430); 30% (9%) |
| W20 on S over the opened units only | 62%; 9% (23) | 11; 90 (20–185); 40% (9%) | 100%; 14% (21) | 8; 75 (20–660); 35% (10%) |

The fish's widened candidate adds 0.47² logit² (−4.6 points at a mean chance of 0.89) to each unopened family's
variance.

**Reading** [inferred].

- **A coverage floor in the gate** does what it says: at 25% it removes every low-coverage admission (corals 2,
  fish 4) and delays them, the fish median entry moving from 65 to 118 answers; at 50% it delays more (corals 128, fish
  175 answers) and admits fewer. The misordered share moves within the noise of 6 to 24 pairs (fish: 3 to 21).
- **Widening the inherited part changes nothing**: the same devices enter at the same answers. In the diagonal state
  each unopened unit's deviation is drawn on its own, so a wider variance per unit averages out over 67 families and
  barely widens S. The bias section 4 finds is a shift shared by the new units, which this state cannot express as an
  uncertainty (step 1, "What the diagonal state omits"). A fix along this line would need a shared term for "the units
  not yet opened", an engine question (REE-395), not a display one.
- **A level over the opened units only** admits much as W20 does, and lets a device in with 9% (corals) or 10% (fish)
  of the units opened. It reads each device on a different set of units, which the one scale exists to avoid.
- On the misordering, none of the candidates can be told apart from W20 at these sizes.

## 7. Limits

- **Devices stand in for players**; rows before the Device column (row 4268) are not read, so a device's units opened
  and answers count only what it did since.
- **Few devices**: 0 to 5 per band, 6 to 11 per gate. Most cells read "too few devices to tell".
- **The adaptive draw chose when each unit opened.** The units a device opens late are those the draw held back, or
  that it avoided; their first answers mix the inherited estimate's bias with their difficulty for that device.
- **The frozen state** does not learn after the gate; the pairing removes what the device learned on the units it
  already knew, not what it learned on the new ones before their first answer.
- Step 1's limits hold: the held-out pooled side uses the other devices' whole logs; no common assessment exists
  (ruled out by Pierre, 2026-12-10 06:05).

## 8. Questions for Pierre

Open; nothing here decides them.

1. **Today's gate and few units opened**: in this log no device reaches 200 answers with under 36% of the coral genera
   or 40% of the fish families opened. Is the case you have in mind players before the Device column, or players on
   another device?
2. **A width gate admits low coverage**: 2 coral and 4 fish devices enter with under 25% opened, and on the fish the
   level then reads about 4.6 points high on the families they open next, relative to the ones they know. Add a
   coverage floor (25% costs the fish about 50 answers of waiting), or accept a level that dips and recovers?
3. **An engine change for the inherited part** (a shared term for the units not yet opened, so the uncertainty of a
   low-coverage level is honest): send it to REE-395?

## 9. Reproduce

    node tools/studies/ree395/rewrite-pr6/prep.js <raw dir> <export.json>
    python3 tools/studies/ree414/folds_pure.py <export.json> <folds.json>
    node tools/studies/ree414/lowcov.js <export.json> <folds.json> [--json <report.json>]

The raw directory holds the Sheets connector's replies of the Answers tab, columns B to O, R to W and Y, from row
4268. Never column A or any column with names. The raw replies, the export, the folds and the report stay outside the
repository and are deleted after the run. Tests: `tests/levelreplay.test.js` (`lowcov.js`'s S over the opened units
and with a widened inherited part, on the served model).
