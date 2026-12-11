# REE-26: the false alarm's L12 count on the real log

A read-only count for [REE-26](https://linear.app/reef-id/issue/REE-26) (rule L12): what rule L2's false alarm does on the
real answer log, before the false-alarm estimator is chosen. It changes nothing in the app, the sheet or the rules and
sends nothing anywhere. The figures and their limits are in the issue's comment of 2026-12-03.

**Inputs, private (rules D1, D2).** A pseudonymised extract of the sync sheet's Answers tab (columns A to AC) and Progress
data tab, read through the Sheets connector and made by [`../ree256/extract.js`](../ree256/README.md), kept outside the
repository and deleted after the run. The output holds aggregates only, no pseudonym. No test reads the sheet.

    node tools/studies/ree26/count.js <extract.json> <out.json> [--repo <checkout>]
    node tools/studies/ree26/show.js <out.json>

**How.** The sheet's own script (`tools/sync/Code.gs` `replay_`, on the in-memory sheet of `tests/gas.js`) replays every
player of every subject it replays; each call of its `core.js` `replayProgress` is captured. An instrumented copy of
`replayProgress` (this checkout's text, a hook before `scoreAnswer` and one at the end of each row, nothing else) replays
the same rows and must give the sheet's result for every player; every bar the count reads must equal `core.js` `barOf`.
It runs in seconds (no machine slot needed).

**What it counts, per subject.**

- The false alarms: a unit named for another unit's photo (a Find the X tap is none, as `scoreAnswer` scores it), by
  format (`core.js` `fmtOf`); the forced ones, with 2 plausible choices (duel, qduel, again, k2).
- The bar points each takes off the unit named at its row, split by the unit's history: its first offer as a possible
  answer for another unit's photo, under 16 offers, never asked itself before.
- The exams it ends (an exam in course: an `|x` question on the unit since the last end) and the exam entries (85%) and
  learned marks it closes, against those an own miss ends. An exam passes as `model.js` `examPassed` passes it: 5 right,
  2 of them typed, and no variant group left (`core.js` `varLeftOf` on the subject's variant table, at the unit's bar).
  The learned mark is held per estimator from the pass until a miss or a false alarm leaves the bar under `DOM.KEEP`
  (`quiz.js` drops `s.mx` there), so a mark is lost once.
- At the end of the log, each record's lasting cost: its bar without its false alarms less its bar; and the share of that
  cost due to the false alarms made before the unit was asked, or on its first offer.
- Nine estimators of the false-alarm rate on the same rows, the bars recomputed from the record's own domain score:
  today's (false alarms / offers, `core.js` `faOf`); study B's prior of 8 clean offers with forced picks exempt, and its
  prior alone (a hand-set number: Pierre set it aside on 2026-12-04, kept as the reference of the 2026-12-03 count); B's
  forced-pick exemption alone; study A's weighting of each false alarm and each offer by (e − g) / (1 − g), e the logged
  expectation, g the guess rate (`core.js` `guessOf`); and with no hand-set number:
  - **AE**, A's weighting with B's forced picks exempt;
  - **G**, the false alarms beyond chance: each wrong answer among k plausible choices spread over the other choices as a
    random pick among them would (1 / (k − 1) each, `guessCredit`; a 2-choice pick wholly, so B's exemption is its k = 2
    case; a typed answer not at all), the unit's rate max(0, false alarms − its chance shares) / offers;
  - **EB**, an empirical Bayes rate (false alarms + μM) / (offers + M), μ and M a beta-binomial fitted by maximum
    marginal likelihood on the subject's end-of-log records, every player pooled (`ebFit`, a first pass);
  - **GEB**, G's excess with the same kind of prior fitted on the pooled excesses.
- For an estimator with a prior mean above 0 (EB, GEB), the points it takes off the records with no false alarm.
- Each own answer with a logged expectation: right − expected, apart for the units an estimator takes points off at that
  moment and the others, and weighed by its rate: does a unit an estimator corrects do worse than the game expects?
- The fish's wrong picks that cross a family, per rank asked: genus, species by common name, species by scientific name
  (`sciname`) (study A's figure, study B's count 4).

**What it cannot see.** The exam is not replayed (the sheet takes it from the saved copy): it is read from the `|x`
questions alone, and a species' group exam (`model.js` `grpPassed`) is read as the species' own. The pooled statistics
are rebuilt from the extract, not the live Stats tabs. A's weights use the game's expectation, not what the player knew.
EB's and GEB's priors are fitted once on the end of the log and applied to every row (a look-ahead the sheet would not
have); GEB's fit treats a fractional excess as a count. The plausible choices of a `|k2`/`|k3` question are not logged: G
takes the one picked as plausible and spreads the rest evenly.

Tests: `node --test tools/studies/ree26/count.test.js` (a synthetic extract: the copy equals `replayProgress`, the counts, the exam's pass,
the scientific-name picks, the refusals). It lives here, not in `tests/`: the unit suite does not run it (REE-471), so run it with the study.
