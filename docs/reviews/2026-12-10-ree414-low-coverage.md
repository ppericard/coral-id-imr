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

*(Filled in after the run.)*
