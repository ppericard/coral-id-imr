# The missed-photo weight in the draw capped at 1: a photo already shown never weighs more than with no memory

Date: 2026-12-05. PR: #1816. Rules or docs touched: L11, L12; docs/LEARNING.md "What a question shows", "Selection in shadow", "Photo memory"; REE-374, REE-395, REE-377.

## Context

In the photo draw (`model.js` `photoSet`) a colony already shown weighed e^offset of its photo-memory bucket. The
offsets are fitted predictions of how much easier a remembered photo is; the draw reused them as weights when every
offset was negative. The corals' fitted offset of "shown, never right" has since turned positive (about +0.4, × 1.42 to
× 1.54 on the readings of November), so a missed coral photo was pushed back above a new one, most of all when the
player was doing badly on the unit; nobody had decided that. The engine meta-study's S4 note
([section 0](../reviews/2026-12-04-engine-meta-s4-memory-returns.md), PR #1807) recommended capping the factor at 1 as
an interim, its option (a), before the synthesis.

## Decision

The draw's memory factor becomes e^min(0, offset): one line in `photoSet`, no new number (the bound is 1, "memory
changes nothing"), for every subject and every question drawn by `photoSet` (the ordinary draw, an Again, a duel, a
Find the X, the Duel tab). Pierre, 2026-12-05 06:27 Manila (chat): «pour plafonner le poids des photos ratées, oui, on
peut faire ça de suite».

## Consequences

- Only the draw's weight changes. The expectation (`famOf`, `memFam`), the scoring, the progress (`pgMemW`,
  `memRecalc`), the sheet's fit and the replay keep the fitted offset itself; the one-draw memory arm (`ONE.memT`, off)
  reads the offset as difficulty and is untouched. Nothing changes where the offsets are negative: the fish and the sea
  slugs (the prior) and the corals' other buckets.
- The served draw moves, so the selection policy version `SEL_V` rises to 2 (the
  [selection record](2026-12-04-selection-record-logged.md)); rows of versions 1 and 2 are never pooled.
- Rule L11: the question is a regression one (a decided cap of a side effect, no new value, no choice between designs),
  so no mechanics simulation; the unit test `tests/missedcap.test.js` checks the weights. Rule L12: the real log judges
  it by the same-photo return rate after a miss on the corals, per device, before (`SEL_V` 1) and after (2), beside the
  fish as the unchanged control, with the accuracy on that return (survey B, PR #1803, §7; the loop measure, PR #1805).
- Players see: a coral photo they missed no longer comes back more often than one they have not seen.
