# The level replay: root Elo against a whole-tree reference score (REE-414, step 1, 2026-12-09)

**Status: a study and its read-only tool. Nothing is built, served or changed in the app, the core or the sheet.**
Step 1 of the sequence Pierre approved on REE-414 (2026-12-09 21:34 Manila, «ok pour la séquence de B»): first this
replay, then a private estimate with its range in the profile, then a public Level board once validated. That
approval sets the order of work only. What "level" means, what earns a public place, which prize and what evidence
is enough are still Pierre's open questions (section 7). **The reference score below is a provisional research
benchmark, chosen for this study. It is not Pierre's decision** (REE-353).

The tool: `tools/studies/ree414/replay.js` (its header says what it reads and computes), with
`tools/studies/ree414/folds_pure.py`. No player is named and no device id is written (rule D2). Devices are labelled
by the order they first appear in the extract.

## 1. Declared before the run (rule L11)

This section was written and committed before the replay was run on the log.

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

## 2. The run

*(Filled in after the run.)*
