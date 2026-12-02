# The opening hold reads the full prediction, the format offset included

Date: 2026-12-02. PR: #1706. Rules or docs touched: D3, D4, D5, L11, L12, S1; docs/LEARNING.md "Per-format offsets", "Held while the player falls behind"; docs/spec/sync.md "The opening hold"; REE-376, REE-374.

## Context

The opening hold (`model.js` `holdStep`, `holdSync`; the sheet's `hold_`) sums how far the answers fall below the success
the game expected. It read the logged `e`, which leaves the per-format offset `o` out by design since #638 (2026-11-06),
so the fit of the offsets always reads one quantity. For a format the players find easier than the app thought (2
plausible choices among 4 shown, an offset of about +1.2 logits) the expectation was too low, so the hold ran short.
REE-191's reading found P1's hold on for 44 of 203 answers on cohort day 1 and 98 with the offset; both studies of the
REE-374 comparison (Fable, Astra) agreed that the hold should read the prediction with the offset.

## Decision

The hold reads the full prediction wherever it is computed, on the device and in the sheet's replay, with a sheet gate
and a changes file: Pierre, 2026-12-02 07:28 Manila, «2 oui» (decision 2 of the REE-374 comparison; «1 oui, 2 oui, 3 ok,
4 oui, 5 ok» to its five numbered decisions).

The reading itself is the integrator's call, easy to correct: the logged `e` moved by the answer's own offset the way the
fit of the offsets reads `e` (`core.js` `holdE`), so the hold and the ability steps expect the same question. The
comeback's own sum is not part of it.

## Consequences

- `core/elo.js` `holdE` is the one function; `model.js` `holdRead` (in `holdStep` and `holdSync`) and `Code.gs` `hold_`
  both call it, so the device and the sheet give the same hold from the same log (`tests/holdfull.test.js`,
  `tests/sync.test.js` "REE-376 hold:").
- The app reads it from the script version `HOLD_SHEET` on (rule D4; `holdSync` takes the reply's own `v`), the logged `e`
  before. The sheet's cached hold carries how it was summed, so one cached by the script before is read again.
- No progress moves: no rules version (rule D5). The hold decides when a card opens and how far the photos aim lower.
- A beginner the formats favour is held longer: on P1's log the hold is on for 98 answers of 203, where it was on for 44.
  The real log reads the value (rule L12); nothing in the simulator could (rule L11).
- It leaves the REE-374 decisions 1, 3, 4 and 5 to their own issues.
