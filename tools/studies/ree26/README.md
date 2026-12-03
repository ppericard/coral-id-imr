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
- Five estimators of the false-alarm rate on the same rows, the bars recomputed from the record's own domain score:
  today's (false alarms / offers, `core.js` `faOf`); study B's prior of 8 clean offers with forced picks exempt; each of
  B's two parts alone; study A's weighting of each false alarm and each offer by (e − g) / (1 − g), e the logged
  expectation, g the guess rate (`core.js` `guessOf`).
- The fish's wrong picks that cross a family, per rank asked: genus, species by common name, species by scientific name
  (`sciname`) (study A's figure, study B's count 4).

**What it cannot see.** The exam is not replayed (the sheet takes it from the saved copy): it is read from the `|x`
questions alone, and a species' group exam (`model.js` `grpPassed`) is read as the species' own. The pooled statistics
are rebuilt from the extract, not the live Stats tabs. A's weights use the game's expectation, not what the player knew.

Tests: `tests/ree26count.test.js` (a synthetic extract: the copy equals `replayProgress`, the counts, the exam's pass,
the scientific-name picks, the refusals).
