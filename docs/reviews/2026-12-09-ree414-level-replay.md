# The level replay: root Elo against a whole-tree reference score (REE-414, step 1, 2026-12-09)

**Status: a study and its read-only tool. Nothing is built, served or changed in the app, the core or the sheet.**
Step 1 of the sequence Pierre approved on REE-414 (2026-12-09 21:34 Manila, «ok pour la séquence de B»): first this
replay, then a private estimate with its range in the profile, then a public Level board once validated. That
approval sets the order of work only. What "level" means, what earns a public place, which prize and what evidence
is enough are still Pierre's open questions (section 8). **The reference score below is a provisional research
benchmark, chosen for this study. It is not Pierre's decision** (REE-353).

The tool: `tools/studies/ree414/replay.js` (its header says what it reads and computes), with
`tools/studies/ree414/folds_pure.py`. No player is named and no device id is written (rule D2). Devices are labelled
by the order they first appear in the extract.

## Summary (two minutes; written after the run)

1. **No: on this log the whole-tree reference score does not order players better than the root Elo.** Against the
   devices' later answers on observations they had never seen, the difference in ordering concordance at daily
   cutoffs is −0.010 [95% interval −0.046, 0] on the corals (9 devices: 0 better, 2 worse, 7 tied) and 0 on the
   fish (4 devices, all tied). At fixed answer counts it is −0.010 [−0.058, +0.015] on the corals (14 devices: 2
   better, 3 worse, 9 tied) and 0 on the fish (11 devices, all tied). The two scores rarely disagree: their expected
   success on the reference draw ends within 1 point of each other. Equal weight per fork changes nothing here. Sea
   slugs: not enough data (2 devices, one day). Every comparison between devices is now made on one scale, the
   expected success on the reference draw (the design note after section 1); the figures of the runs before it,
   corrected along the way, are in section 2.
2. **Per answer, the units' own deviations help the fish a little** (log-loss 0.005 lower, 3 of 4 devices) and not
   the corals. That gain does not reach the order of players: a level averages the deviations over the whole tree,
   where they cancel.
3. **The estimate inherited by an unopened unit is biased, in opposite directions.** A first answer on a unit not
   practised goes about 10 points worse than the frozen state expects on the corals (7 devices), and about 7 points
   better on the fish (3 devices). Both the root Elo and the whole-tree score carry this bias. It is study B's first
   hypothesis, seen on the log, on few devices.
4. **The gates.** D is now a width in points of expected success. A 90% width rule W ≤ D on the whole-tree score
   behaves almost like the same rule on the root. On the corals, today's 200 answers (52% admitted, 14% of pairs
   misordered) sits between D = 16 (35%, 0% of 4 pairs) and D = 17 (60%, 10% of 20 pairs); D = 20 admits 11 devices
   from about 40 to 140 answers; admitting everyone misorders 16%, as A's lower bound does. A width on this scale
   depends on where a player stands, so a device can pass and fall back (up to 4 coral and 6 fish devices for some
   D). The frontier is too noisy at these sizes to choose from; on the fish it cannot be read (4 devices in rosters
   of 3).
5. **What it means for step 2** [inferred]: on this evidence the root Elo with its own interval is as good an
   ordering as the whole-tree score, and simpler. A whole-tree score would still be the honest definition of "level"
   if Pierre wants one, but this replay gives no performance reason to prefer it, and its inherited estimate for
   unopened units needs its own check first. Pierre's four questions stay open (section 8).

## 1. Declared before the run (rule L11)

This section was written and committed (`575dd510`, pushed to the branch) before the replay was run on the log. It is
unchanged since.

**The question.** Does a whole-tree reference score order players better than the present root Elo on their later
identification of observations they had never seen?

**The two scores, at a cutoff.** Both read the player state frozen at the cutoff, from the device's own rows before it.

- **Root Elo** (today's level): the root's mean, shown through `core.js` `eloShow` on the readers' scale.
- **Whole-tree reference score S** (benchmark `ref-1`, provisional): the expected share right on a fixed reference
  draw. `ref-1` is:
  - the subject's assessable end units: the units of the rank its game asks most (corals: the 45 game genera; fish:
    the 67 families; sea slugs: the 78 genera), as study A's tool lists them;
  - equal weight per end unit, then equal weight per observation within it. Views of one observation count once. The
    observations are the photos in play in this checkout's content files (corals: `data.json`, its candidates left
    out). A unit with no photo is one generic observation;
  - the reference conditions: a name typed with nothing to guess from (guess 0), the average format (the format
    level's spread integrated), an observation never seen (the photo memory's spread integrated);
  - a unit without personal answers inherits the nearest coarser estimate (here the root) with the prior spread of its
    deviation (the model's unit spread);
  - **a sensitivity check, `ref-1f`**: equal weight per child at each fork (corals: root, coral family, genus,
    confirmed species, observation; fish and sea slugs: root, unit, then below it).
  - Under the served models the fish and sea slugs have no pooled part below the unit and no photo memory, so every
    observation of a unit has the same chance and `ref-1f` gives the same score as `ref-1` there. This follows from
    the models, it is not a measured result.
- **S's uncertainty.** 400 draws. Each draw takes one root, one deviation per unit and one value per pooled node
  (unit and species difficulty), each from its state or model mean and variance, and reuses them for every
  observation that shares them. The score is averaged within a draw; the interval is the 5% and 95% quantiles over
  draws (a 90% interval: this study's convention, not a decision). The same draws of the standard normals are used
  for every device (common random numbers).
- **S in Elo points.** B(a) is the reference score of a player whose root is exactly a and whose deviations are
  unknown (0 with the unit spread). S, and each end of its interval, is mapped back through B to a root, then through
  `stateLv` and `eloShow`. W is the interval's width in those points.

**The replay.**

- Each device is replayed chronologically through `core.js` `replayProgress` with the state on, as study A and the
  switch-on replays do. The device stands for the player. Corals and fish separately. Sea slugs only if three devices
  or more qualify at some cutoff; otherwise "not enough data".
- **The pooled side** comes from the other devices: for each device with 100 answers or more, PR 6's "pure" fit
  without that device, built into a model the served way (`rewrite-pr6/timereplay.js` `foldModel`). A device with
  fewer answers takes the fit on every device. **Leaks, labelled**: the fits use the other devices' whole logs, after
  the cutoff included (refitting at every cutoff is beyond rule L11's 40-minute cap); the process noises, the photo
  memory and the time block are as served, fitted on every device; a device under 100 answers is in its own fit.
- **Cutoffs, primary**: every day at 00:00 Manila across the log. A device is in that day's roster when it has 10
  answers or more in the subject before the cutoff and 20 judged answers or more in its window after it.
- **Cutoffs, secondary**: the device's 25th, 50th, 100th, 200th and 400th answer, the roster being the devices at
  the same count.
- **The window**: the device's next 100 answers in the subject after the cutoff.
- **Judged answers**: answers in the window on a unit of the reference rank, with a scoring record, on an observation
  the device had never been shown before that answer. Other answers are counted and left out.
- **Later performance L** (the outcome): one ability per device and cutoff, estimated from its judged answers alone,
  each answer predicted from the pooled side only (no personal part: the unit's deviation unknown, the memory fresh,
  the answer's real format and guess), weighted to `ref-1` over the units the window sampled (equal per unit, equal
  per observation within it), with the model's root as a weak prior (maximum a posteriori). It shares no personal part
  with either score.

**The measures, per device, then over devices.**

- **Primary: pairwise ordering concordance.** For device i at a cutoff, the share of the other devices of the roster
  that the score orders the same way as L (a tie in the score counts one half). Per device: the mean over its cutoffs
  of (concordance under S minus concordance under the root Elo). Positive means S orders better.
- **Next-answer log-loss** on judged answers, each predicted from the state frozen at the cutoff. Root arm: the root
  with the unit's deviation unknown (0 with the unit spread). Tree arm: the root with the unit's own deviation at the
  cutoff (the state as it is). Both with the question's real format, guess and pooled parts. Per device: root minus
  tree (positive: tree better).
- **Right minus expected**, per arm, and the paired difference of its absolute value.
- **Calibration by coverage band**: the share of `ref-1`'s weight the device had met at the cutoff, under 50%, 50–80%,
  80% and over; each band's mean right minus expected per arm (devices with 10 judged answers or more in the band).
- Each measure apart for **first answers in unpracticed units** (the first judged answer in the window on a unit the
  device had not answered before the cutoff) and for the rest.
- **Uncertainty**: a 95% percentile interval from 2,000 resamples of whole devices (the rosters and concordances
  recomputed within each resample, a device never paired with its own copy), and the counts of devices better, worse
  and tied.

**The candidate gates, replayed side by side** (no threshold is chosen):

- **n200**: 200 answers in the subject (today's rule), ordered by the root Elo.
- **W ≤ D**: the whole-tree interval's width at most D Elo points, D swept from 50 to 800 by 25, ordered by S's
  central value. The same sweep on the root's own 90% width is shown beside it (a root-only precision rule).
- **A's lower bound from the first answer**: every device admitted, ordered by study A's level minus 1.28 of its
  standard deviation.
- For each, from the daily cutoffs: the share of the roster admitted, the share of admitted pairs ordered against L
  (the frontier), the number of devices that lose eligibility at a later cutoff, and the pairs of devices admitted on
  two consecutive days whose order flips. Along each device's own path, every 5 answers: the answers and days to first
  eligibility, and later losses.

**What the run must not do**: pick a threshold, choose D or the interval mass, or read a figure from fewer than three
devices as a result.

## One scale for every comparison (design note, added after review)

Three review findings in a row came from one cause: comparing across devices quantities that live in each device's
own model. Each device is read in its model fitted without it, and a model's logits move with its centre and its
pooled difficulties. A centre +1 with every pooled difficulty term (eta) −1 gives exactly the same chances, yet moves
every ability, every root and every later ability by +1. So no logit, and no Elo point derived from one, may be
compared between two devices. This part of the tool was rebuilt from that one rule (rule W27: a part whose findings
keep coming back is restarted, not patched).

**The scale.** Every quantity compared across devices is an expected success on the frozen reference draw `ref-1`
(section 1), a share from 0 to 1, computed in the device's own model. It is observable: it says what share of the
same reference questions the device is expected to name right, whatever the model's coordinates. It is invariant to
the shift above, because the reference curve B moves with the model (B(a) in the shifted model equals B(a − 1) in the
first), and the test `tests/levelreplay.test.js` checks it.

- **Scores.** S, the whole-tree score, is already on it. The root Elo's reading is rootS = B(root mean): the expected
  success of a player known by the root alone, every unit deviation unknown. Within one model it orders devices as the
  Elo shown does. Study A's level and its lower bound are read through B the same way.
- **Gate widths.** The 90% interval of S, in points of expected success (WS), and the root's interval read through B
  (rootWS). D is swept in the same points.
- **The later outcome.** L is the device's later ability, fitted from its judged answers in its own model, read through
  that model's B: the expected success on the reference draw that its later answers support. The raw share right
  cannot serve, because the adaptive draw picks each device's later questions near its own level; the fitted ability
  takes each question's pooled difficulty into account, and B puts it on the common draw. It still shares the pooled
  side with both scores (section 6).
- **Pair orders.** Every concordance, misordered pair and flip compares two devices on these values only.
- **Elo points appear in one place, for display**: `refModel`'s `pts` and `toPts` in `tools/studies/ree414/replay.js`,
  each device's own figures turned into points, and the D sweep's equivalent in points for a typical device. Nothing
  is compared or gated in points.

**The audit** (every comparison between devices in `tools/studies/ree414/replay.js`, at the line where it is made,
each now on the one scale):

| Line | What is compared | Before | Now |
| --- | --- | --- | --- |
| 220 | B itself, `R.fwd`: a root to the expected success | (none) | the one map onto the scale |
| 261–262 | the root Elo's score and its 90% width | `root`, `rootW` in points | `rootS`, `rootWS` |
| 271 | S and its 90% width | `W` in points | `S`, `WS` |
| 291–292 | study A's level and lower bound | `A`, `LB` in points | `AS`, `LBS` |
| 355, 473 | the later outcome L | the raw later ability, in each model's logits | `laterS`, B of it |
| 534 | the scores every concordance orders by | root in points, A and LB in points | `rootS`, `S`, `AS`, `LBS` |
| 549, 570 | concordance against L, and the root baseline | L raw | L on the scale |
| 688–689 | the gates' widths against D | W, rootW in Elo points | WS, rootWS in points of success |
| 692 | the order each gate ranks by | root in points, LB in points | `rootS`, `LBS`, `S` |
| 717 | misordered admitted pairs against L | L raw | L on the scale |
| 737–738 | flips between consecutive days | orders in points | orders on the scale |
| 229, 683 | `toPts`, and D in points (`dInPts`) | | display only |

## 2. The run

**Labels (rule W11).** [measured]: computed on the Answers tab of the sync sheet, rows 4268 to 14043, read read-only
through the Google Sheets connector at about 21:40 Manila on 2026-12-09 (columns B to O, R to W and Y; never the Name
column, the Activity tab or any column with names). 9,761 rows with a device: 4,788 coral, 4,805 fish, 168 sea slug,
from 18 devices. [inferred]: this note's reading. Every figure in sections 3 to 5 is [measured] unless marked.

| | Corals | Fish | Sea slugs |
| --- | --- | --- | --- |
| Devices; held out (100 answers or more, fit without them) | 16; 11 | 15; 11 | 2; 0 |
| End units in `ref-1`; reference cells | 45 genera; 91 cells, 65 confirmed species | 67 families; 67 | 78 genera; 78 |
| Days with a cutoff | 35 | 31 | 0 (one day of play) |
| Daily rosters with 3 devices or more; their sizes; devices in any | 14; 3 to 5; 9 | 7; 3 each; 4 | none |
| Count rosters (25 to 400 answers); sizes; devices in any | 5; 4 to 14; 14 | 5; 6 to 11; 11 | none |
| Rows not judged: an observation seen before; not a unit of U; no scoring record | 904; 0; 1 | 85; 304; 0 | 5; 1; 0 |

- **Corrections after review (Codex, on PR #1864).** The first run had four faults in the tool, the second one
  more (5) and the third one more (6), all below. Each was fixed, and the same sheet rows (4268 to 14043, read again
  each time: the same 9,761 rows) were run again. Every figure in this note is from the last run, after correction 6.
  1. **The root baseline is ordered by the root Elo players see**, each fold's own centre and scale applied (`snap`'s
     root in points), not by the raw root mean. Two folds have different pooled centres, so the raw means of two
     devices can order them the other way round from their shown Elo. This changed the primary results (section 3).
     Superseded by correction 6: the root is now read on the one scale.
  2. **Each device's rows are sorted by time** (a stable sort) before the cutoffs, the windows and the unseen flags are
     built, as `replayProgress` itself reads them. No figure moved: the rows were already in time order.
  3. **The observation of each photo shown is read from every content file of the subject**, the fish's and sea
     slugs' `fish-game.json` and `seaslug-game.json` included, so a second photo of an observation already shown is
     not counted as unseen. 5 more fish rows are left out as seen (85 against 80). The state itself still reads the
     photo records the sheet's replay reads (`Code.gs` `statePm_`); the fish and sea slug models read no photo below
     the unit.
  4. **The bootstrap keeps repeated devices.** The three-device rule applies to the original rosters only. In a
     resample a device can appear several times and is compared with every copy of another device, never with a copy
     of itself. The first run dropped resampled rosters with fewer than three distinct devices, which narrowed the
     intervals.
  5. **The width gates on S rank by S's central value**, as section 1 declares, not by S's points. Each fold maps S to
     points through its own reference curve B, so points from two folds need not keep S's order. Found by Codex on
     the corrected run; the same rows were run a third time. This moved only the corals' width-gate rows (section
     5.2): the misordered share at W ≤ 200 from 7% to 11%, at 225 to 275 from 9% to 12%, at 300 from 19% to 21%, at
     325 and over from 22% to 16%, and the flips up by 1 to 4. Who is admitted and when did not move; the fish rows
     and every other section are unchanged. Superseded by correction 6.
  6. **Every comparison between devices is made on one scale**, the expected success on the reference draw (the
     design note after section 1). The third finding on the same part (the later outcome L was a raw ability in each
     model's logits, so a model's centre moved it) showed the cause was the part's design, not one line, so the part
     was rebuilt (rule W27): the root's reading rootS, S, study A's level and lower bound, the gate widths, the
     outcome L and every pair's order are all expected successes; Elo points are for display only. **This departs
     from section 1 on one point**: D was declared in Elo points (50 to 800) and is now swept in points of expected
     success (1 to 50), because a width in points is a width in one model's coordinates. Section 5.2 gives each D's
     equivalent in Elo points for a typical device, for orientation only. What it moved: the primary results (section
     3), all the width-gate rows and the flips (section 5.2). The predictions, the calibration and the first-meeting
     bias (section 4) read no comparison between devices and did not move. The last of these runs also widened the D
     sweep from 1–30 to 1–50 points so that it reaches full admission; nothing else changed between those two runs.
- **A check of the tool.** At each cutoff the tree arm's chance for the first answer after it must equal the
  chance the replay itself gave that answer: 122 of 122 coral answers and 113 of 113 fish answers equal, to the last
  digit.
- **Compute.** Each run took about 40 s for the folds and 44 s for the replay, in one machine slot (rule W24). Five
  runs: the first, three corrected after review, and the last with the D sweep widened (correction 6). Nothing was changed to move a result. A crash check on a
  slice of four devices per subject, with the served model, ran before each and gave no figures used here.
- **Sea slugs: not enough data.** Two devices, 168 answers, all on one day: no roster has three devices.
- **Where the run departs from section 1.** The concordance is not split into first answers and the rest: L reads
  all the window's judged answers (20 at least); an L from the first answers alone was not built. Log-loss and right minus expected are split
  as declared; the coverage bands are not split (too few devices per cell). The paths are read every 5 answers, so
  "from the first answer" shows as 5.
- An answer can sit in the windows of several cutoffs (a device that plays fewer than 100 answers a day), so the
  answer counts below count answer-cutoff pairs.

## 3. Does the whole-tree score order players better? (the primary)

Concordance is the share of the other devices in the roster that a score orders the same way as the later
performance L, every score and L on the one scale. The difference is S's minus the root's, per device, then the mean
over devices. The interval is over 2,000 resamples of whole devices.

| | Corals | Fish |
| --- | --- | --- |
| **Daily cutoffs (primary)**: S minus root; 95% interval | **−0.010; [−0.046, 0]** | **0; [0, 0]** |
| Devices better, worse, tied | 0, 2, 7 (of 9) | 0, 0, 4 (of 4) |
| Mean concordance: root, S | 0.838, 0.827 | 0.879, 0.879 |
| `ref-1f` (equal per fork) minus root | −0.010; [−0.046, 0] | 0 (the same score) |
| **Count cutoffs**: S minus root; interval | −0.010; [−0.058, +0.015] | 0; [0, 0] |
| Devices better, worse, tied | 2, 3, 9 (of 14) | 0, 0, 11 (of 11) |
| Mean concordance: root, S | 0.763, 0.753 | 0.806, 0.806 |

By count checkpoint (S minus root; devices better, worse): corals 0 at 25 answers, +0.015 at 50 (2, 0), −0.018 at
100 (0, 2), 0 at 200, −0.167 at 400 (0, 2 of 4); fish 0 at every checkpoint.

**Reading** [inferred]. **The whole-tree score does not order players better than the root Elo on this log.** On the
fish the two scores order every roster, daily and by count, the same way: there is nothing to tell them apart. On
the corals S does worse for 2 devices at daily cutoffs and better for none (−0.010, an interval that reaches 0 from
below); at fixed counts it does better for 2 and worse for 3 (−0.010, an interval across 0). Both scores order later
performance far better than chance (concordance 0.75 to 0.88 against 0.5). The two scores rarely disagree, so there
is little for the outcome to judge: their expected success ends within −0.8 to +0.6 points of each other on the
corals and −1.3 to 0 on the fish (section 5.1). This agrees with study A's finding that the root and the whole tree
give nearly the same order, now against later answers on unseen observations instead of against the model itself.

**What the corrections changed** (section 2). The primary figures went through three readings:

| | Corals, daily | Corals, counts | Fish, daily | Fish, counts |
| --- | --- | --- | --- | --- |
| First run (root by raw mean, L raw) | −0.010 [−0.030, 0] | −0.004 | +0.107 [0, +0.40] | −0.004 |
| Corrections 1–5 (root by Elo shown, L raw) | +0.040 [−0.046, +0.29] | −0.022 [−0.070, 0] | 0 | +0.001 |
| Correction 6, the one scale (now) | −0.010 [−0.046, 0] | −0.010 [−0.058, +0.015] | 0 | 0 |

The corals' daily sign turned twice and is back where it started; the fish lean of the first run was an artifact and
stays gone; at counts the corals' lean against S weakened from 6 devices worse to 3 worse and 2 better, and its
interval now spans 0. No reading excluded "no difference" in favour of S, so the conclusion never changed.

**Exploratory, not declared as a primary**: study A's level (the root plus the mean deviation in logits, read through
B) against the root: corals 0 at daily cutoffs, −0.010 [−0.062, +0.016] at fixed counts; fish 0. Study A's lower bound
against the root: corals −0.019 [−0.30, +0.16] daily (1 device better, 1 worse) and −0.008 [−0.055, +0.020] at counts;
fish 0.

## 4. The predictions behind the ordering

Each judged answer predicted from the state frozen at the daily cutoff. Root arm: the unit's own deviation set aside.
Tree arm: the state as it is. Per device, then the mean over devices; 95% intervals over devices.

| | Corals (10 devices, 5,594 answer-cutoff pairs) | Fish (4 devices, 4,832) |
| --- | --- | --- |
| Log-loss: root, tree | 0.4615, 0.4609 | 0.3229, 0.3176 |
| Root minus tree (positive: tree better); interval | +0.0006; [−0.0019, +0.0031] | +0.0053; [0, +0.0105] |
| Devices better, worse | 5, 5 | 3, 1 |
| Right minus expected: root; tree (points) | +4.9 [+1.9, +8.6]; +5.0 [+2.0, +8.6] | +2.6 [+0.4, +5.1]; +2.3 [0, +4.7] |
| Absolute bias, root minus tree; better, worse | +0.01 points; 5, 5 | +0.28 [+0.15, +0.41]; 4, 0 |

**First answers in unpracticed units** (the first judged answer in the window on a unit the device had not answered
before the cutoff). There the two arms are the same number by construction: a unit with no personal part reads the
root in both. What can be read is how well the inherited estimate predicts:

| | Corals | Fish |
| --- | --- | --- |
| First answers: devices, pairs; right minus expected (points) | 7, 671; **−4.7 [−12.7, +2.2]** | 3, 248; **+8.9 [+4.2, +11.8]** |
| The rest: devices, pairs; right minus expected, root arm | 10, 4,912; +5.9 [+3.0, +9.5] | 4, 4,584; +1.9 [−0.1, +4.9] |
| The rest: log-loss root minus tree; better, worse | +0.0008 [−0.0019, +0.0034]; 5, 5 | +0.0055 [0, +0.0110]; 3, 1 |

**Calibration by coverage band** (the share of `ref-1`'s weight the device had met at the cutoff): right minus
expected in points, root arm then tree arm; devices with 10 judged answers or more in the band.

| Band | Corals | Fish |
| --- | --- | --- |
| Under 50% | +6.5, +6.7 (6 devices) | +3.6, +3.4 (2) |
| 50% to 80% | +2.8, +2.9 (5) | +3.6, +3.2 (1) |
| 80% and over | +4.1, +3.9 (3) | +1.8, +1.4 (2) |

**Reading** [inferred].

- Per answer, the unit's own deviation helps the fish a little (3 of 4 devices, log-loss 0.005 lower, the bias 0.3
  points smaller) and does nothing measurable on the corals. This matches PR 6's note, where the state gained more
  on the fish. It does not carry into the order of players, because a level averages the deviations over 45 or 67
  units, where they mostly cancel.
- Both arms under-predict later success by 2 to 5 points. The state is frozen at the cutoff while the players keep
  learning through the window, so this is expected and is the same for both arms.
- **The inherited estimate is off on a first meeting, in opposite directions.** A coral device answers its first
  question on a unit it never practised about 10 points worse, relative to the frozen state, than its other
  questions (−4.7 against +5.9). A fish device answers it about 7 points better (+8.9 against +1.9). Both rest on 7
  and 3 devices, and the draw chose when each unit opened. The coral sign agrees with study A's first-meeting reading
  and PR 6's burst after new units. This is study B's first hypothesis ("unvisited branches may inherit a biased
  mean"), seen on this log. A whole-tree score inherits that bias for every unit a player has not opened; the root
  Elo carries it too, as the only estimate it has.
- The coverage bands show no trend that either arm follows: with 1 to 6 devices per band, the measure cannot tell.

## 5. The candidate gates, side by side

### 5.1 How wide the intervals are

The 90% interval's width on the one scale, in points of expected success (median, and fewest to most), whole-tree
score WS and root rootWS; then, for display only, each device's own width in Elo points.

| Answers | Corals: devices; WS; rootWS; W in Elo points | Fish: devices; WS; rootWS; W in Elo points |
| --- | --- | --- |
| 25 | 14; 31.7 (24.9–41.1); 31.2; 319 | 12; 31.9 (16.5–38.2); 32.5; 326 |
| 50 | 14; 25.2 (19.1–32.5); 24.4; 250 | 11; 24.7 (12.0–34.4); 24.9; 273 |
| 100 | 11; 19.5 (16.6–21.9); 18.6; 186 | 11; 21.8 (11.6–25.8); 22.0; 233 |
| 200 | 7; 16.6 (13.7–17.6); 15.2; 150 | 6; 18.3 (11.6–23.8); 18.1; 218 |
| 400 | 4; 16.0 (14.7–16.7); 14.8; 140 | 6; 16.4 (10.9–20.8); 16.5; 224 |
| End of the log | 15; 16.1 (12.2–32.5); 14.6; 153 | 15; 21.1 (11.2–41.3); 20.9; 212 |

At the end of the log S sits at 36% to 81% (median 62%) on the corals and 59% to 90% (median 70%) on the fish. S minus
the root's reading: −0.8 to +0.6 points (median −0.1) on the corals, −1.3 to 0 (median −0.3) on the fish. `ref-1f`
reads 2.0 to 3.7 points higher than `ref-1` on the corals (it weighs the coral families equally) and the same on the
fish; it orders the devices the same way (section 3).

- **A width in points of success depends on where the player stands**, as well as on how sure the model is. The same
  uncertainty in the model's logits gives a wide interval near 50% and a narrow one near 90%. A strong fish device
  reaches a width of 11 points; a middling one stays above 20. In Elo points the fish's floor near 200 is the same for
  everyone (as study A found); on the one scale it is not.
- WS is 0.5 to 1.5 points wider than rootWS on the corals: the pooled nodes' own uncertainty, which the whole-tree draw
  includes. On the fish the two are within 0.7 points.
- For orientation only, a width D on the one scale is, for a typical device (the median S at the end of the log,
  through the fit on every device), about: corals 10 points ≈ 91 Elo points, 15 ≈ 137, 20 ≈ 184, 25 ≈ 232, 30 ≈ 282,
  40 ≈ 389; fish 10 ≈ 100, 15 ≈ 151, 20 ≈ 204, 25 ≈ 259, 30 ≈ 317, 40 ≈ 450.

### 5.2 The frontier

From the daily cutoffs: "admitted" is the share of the roster's device-days that pass; "misordered" is the share of
admitted pairs that the gate's order puts the other way round from L (a tie counts one half). Along each device's
path, every 5 answers: the devices that ever pass, their answers and days to the first pass (median, fewest to
most), and the devices that pass and later fall back. "Flips": pairs of devices admitted on two consecutive days
whose order changes, of the pairs admitted on both days. Every width, order and outcome is on the one scale: a width
gate on S ranks by S's central value; today's rule and a root width rank by the root's reading; A's rule by its lower
bound read through B. D is in points of expected success.

**Corals** (16 devices; 52 roster device-days; 9 devices in the rosters).

| Gate | Admitted | Misordered (pairs) | Ever pass | First pass: answers | First pass: days | Fall back | Flips |
| --- | --- | --- | --- | --- | --- | --- | --- |
| n200 (today), by the root | 52% | 14% (14) | 7 | 200 | 1.0 (0.0–3.9) | 0 | 4 of 153 |
| A's lower bound, from the first answer | 100% | 16% (73) | 15 of 15 with 5 answers | 5 | 0.0 (0.0–6.6) | 0 | 28 of 1,423 |
| W ≤ 12 or less | 0% | – | 0 | – | – | – | – |
| W ≤ 13 to 15 | 0% | – | 1 to 3 | 305 to 170 (130–475) | 3.9 to 12.0 | 1 | 0 of 6 |
| W ≤ 16 | 35% | 0% (4) | 8 | 213 (80–495) | 1.0 (0.0–10.7) | 4 | 0 of 90 |
| W ≤ 17 | 60% | 10% (20) | 10 | 175 (60–235) | 0.9 (0.0–22.4) | 3 | 4 of 235 |
| W ≤ 18 to 21 | 64% to 65% | 8% (24 to 26) | 10 to 11 | medians 140 to 80 (35–190) | 0.0 to 0.5 (0.0–22.4) | 0 to 1 | 5 to 6 of 243 to 351 |
| W ≤ 22 to 24 | 67% to 69% | 10% to 11% (28 to 30) | 12 to 14 | medians 70 to 58 (20–100) | 0.0 (0.0–18.1) | 1 | 8 to 11 of 459 to 791 |
| W ≤ 25 to 32 | 71% | 12% (33) | 14 | medians 50 to 25 (10–75) | 0.0 (0.0–18.1) | 0 to 2 | 11 of 802 |
| W ≤ 33 and over | 100% | 16% (73) | 15 | medians 25 to 5 (5–50) | 0.0 (0.0–18.1) | 0 to 1 | 14 to 23 of 1,086 to 1,168 |

**Fish** (15 devices; 21 roster device-days; 4 devices in the rosters).

| Gate | Admitted | Misordered (pairs) | Ever pass | First pass: answers | First pass: days | Fall back | Flips |
| --- | --- | --- | --- | --- | --- | --- | --- |
| n200 (today), by the root | 67% | 29% (7) | 6 | 200 | 0.0 (0.0–4.1) | 0 | 1 of 55 |
| A's lower bound, from the first answer | 100% | 14% (21) | 15 | 5 | 0.0 (0.0–0.6) | 0 | 3 of 704 |
| W ≤ 8 or less | 0% | – | 0 | – | – | – | – |
| W ≤ 9 to 11 | 0% to 19% | – (0 pairs) | 1 to 2 | 265 to 208 (150–325) | 0.0 to 4.2 | 1 to 2 | 0 |
| W ≤ 12 to 16 | 19% to 33% | – (0 pairs) | 4 to 5 | medians 138 to 75 (30–335) | 0.0 (0.0–0.8) | 2 to 4 | 0 of 3 to 23 |
| W ≤ 17 | 48% | 0% (3) | 5 | 70 (25–250) | 0.0 (0.0–0.7) | 3 | 0 of 29 |
| W ≤ 18 | 90% | 0% (17) | 5 | 65 (25–155) | 0.0 (0.0–0.7) | 2 | 0 of 79 |
| W ≤ 19 to 20 | 95% | 11% (19) | 7 to 8 | 65 to 70 (15–470) | 0.0 (0.0–0.7) | 4 to 6 | 1 of 86 to 89 |
| W ≤ 21 and over | 100% | 14% (21) | 9 to 15 | medians 78 to 5 (5–355) | 0.0 (0.0–7.0) | 0 to 5 | 1 of 227 to 704 |

The same sweep on the root's own width, read through B, gives close rows: on the corals 9 devices pass at R ≤ 15
(3 fall back), 11 at R ≤ 20 (first at 40 to 115 answers), 14 at R ≤ 25 and 30, 15 at R ≤ 35, with 9% misordered at
R ≤ 25 to 30 (33 pairs); on the fish 5 pass at R ≤ 15 (3 fall back), 8 at R ≤ 20 (4 fall back), 11 at R ≤ 25.

**Reading** [inferred].

- **The frontier is still too noisy to choose from.** On the corals, admitting from about a third to about
  two-thirds of the device-days keeps the misordered share between 0% and 12%, on 4 to 33 pairs; admitting everyone
  gives 16%, the same as A's lower bound. On the fish the rosters hold 3 devices a day and 4 in all: the fish
  frontier cannot tell anything.
- **A width on the one scale is not monotone along a path.** Because it depends on where the player stands as well as
  on how sure the model is, a device can pass, drift toward 50%, and fall back: up to 4 coral devices and 6 fish
  devices do so for some D. A gate on this width would show a place and take it away; a gate on the model's own
  certainty (study A's reliability, or a width in one model's logits) would not, but cannot be compared across
  devices without a common scale. This is a property of the measure Pierre would choose, not a fault of either.
- **Today's 200 answers sits near D = 16 to 17 on the corals** (52% admitted against 35% to 60%, first passes at a
  similar count) and admits 7 devices; D = 20 admits 11, from about 40 to 140 answers.
- **A width on S and a width on the root behave alike.** The whole-tree interval adds the pooled nodes' uncertainty,
  which is common to every player, and very little that is personal.
- One coral device at R ≤ 15 and one fish device at W ≤ 18 to 20 lost eligibility between two days on the daily
  boards; every other loss shows only along the paths.
- These rows are for Pierre to choose D from, with its interval mass, on the scale he chooses for "level". This study
  chooses neither.

## 6. What the replay cannot identify

Study B lists three gaps. Each holds here.

- **Adaptive paths.** The draw chose every later question for that device, toward its weak or new units and toward
  its level. No two devices answered the same set. L reweights the judged answers to `ref-1` only over the units the
  window sampled; the units it did not sample carry no outcome. The selection probabilities were not logged, so no
  answer can be weighted back to the reference draw (study B's condition for doing so).
- **Missing branches.** A unit no device sampled after a cutoff has no outcome at all. The units a device met late
  are the ones the draw opened late. So "does the inherited estimate of an unopened unit hold?" is answered only
  for the units the draw then opened, not for the whole tree.
- **No common assessment.** Nobody identified the same fresh specimens. L is a model-based outcome on each device's
  own later questions, read through the pooled difficulties. It is independent of both scores' personal parts but
  not of the pooled side, which both scores and L share.

Two more limits of this replay:

- **The device is the player's stand-in.** Rows before the Device column (sheet row 4268) are not read, so a device
  that played before starts cold here. A person on two devices counts twice.
- **Leaks, as declared.** The pooled side of each device's model is fitted without that device but with the other
  devices' whole logs, after the cutoff included. The process noises, the photo memory and the time block are as
  served, fitted on every device. A device under 100 answers is in its own fit.

## 7. What the diagonal state omits

The state keeps a mean and a variance per part, and no covariance (`core/ability.js`, "The player state"). One answer
moves the root and the unit asked by one shared surprise. After that answer the two parts' errors are correlated,
most often negatively: the model cannot tell whether the root or the unit explains a surprise. The draws here take
each part independently from its own variance. So:

- for a unit the device has met, root plus deviation is drawn with the sum of the two variances, while the joint
  posterior would give it less when the covariance is negative. On that part the interval is likely too wide;
- across units, deviations that share one cause (a coral family the device misreads, a branch it never studied) would
  have positively correlated errors in a richer model. Averaging them buys less precision than independent draws
  suggest. On that part the interval is likely too narrow.

Which effect wins is not known from the state alone. Study A called the sum of marginal variances an upper reading;
study B showed the sign of the omitted covariance decides the direction. Reusing the shared nodes within a draw
captures the structure (one root, one pooled node per unit and species), not these correlations. The calibration of
the interval against a common assessment is what would settle it (section 8, question 4).

## 8. Questions for Pierre

These are open. Nothing in this study decides them.

1. **What "level" means.** `ref-1` (equal weight per end unit), `ref-1f` (equal weight per child at each fork), or
   field frequency. This study used `ref-1` as a provisional research benchmark only.
2. **What earns a public place.** A count (today's 200), an interval limit W ≤ D at a chosen interval mass, a lower
   bound from the first answer (study A), or a mix. Section 5 gives the frontier to choose D from; it picks no D.
3. **Which prize.** Present skill (rank by the central estimate) or demonstrated certainty (rank by a lower bound).
4. **What evidence is enough** to open the Level board: this replay alone, or this replay plus a common assessment
   on fresh linked observations, plus a reversible test of the display.

## 9. Reproduce

    node tools/studies/ree395/rewrite-pr6/prep.js <raw dir> <export.json>
    python3 tools/studies/ree414/folds_pure.py <export.json> <folds.json>
    node tools/studies/ree414/replay.js <export.json> <folds.json> [--json <report.json>]

The raw directory holds the Sheets connector's replies of the Answers tab, columns B to O, R to W and Y, from row
4268 (`../ree395/rewrite-pr6/README.md`). Never column A or any column with names. The raw replies, the export, the
folds and the report stay outside the repository and are deleted after the run. Tests: `tests/levelreplay.test.js`
(the draws, the reference cells' weights, a player with no unit evidence read back at its root, the later ability
recovered on made-up answers).
