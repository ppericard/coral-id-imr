# The offer replay's two missing inputs kept: each pooled-statistics reply by its stamp, and a comeback's clock

Date: 2026-12-12. PR: #1943. Rules or docs touched: D3, D4, D5, D7; docs/spec/sync.md "Pooled photo statistics";
docs/spec/answer.md "Context"; REE-516, REE-517, REE-462.

## Context

The offer replay (REE-462, PR #1942, its note `docs/reviews/2026-12-11-offer-replay.md` on that branch) rebuilds a device's
offers from the answer log and the marks [the decision of 2026-12-10](2026-12-10-offer-inputs-logged.md) logs. On the
rows that log every mark it finds every input but the pooled statistics (`ps`), which the sheet did not keep, so no
record rebuilt byte for byte (0 of 80); and it left out 487 comebacks, whose offers read each unit's recall at a clock
no mark held. That decision's open point (a) and its follow-up asked Pierre whether to keep both.

## Decision

Pierre, 2026-12-12 06:24 Manila: «si c'est garder des infos en plus … pour permettre de reconstruire mieux les questions
passées, oui, il faut le faire».

- **The pooled statistics** (REE-516): each subject's Stats tab keeps, from row 5, every reply the fold writes to be
  served, once, by its stamp (docs/spec/sync.md "The replies kept"). No new tab and no new column.
- **A comeback's clock** (REE-517): the selection record gains `ck`, the time in ms the comeback's offers read the
  recall at, beside `o` (docs/spec/answer.md "Context"). The sheet keeps it from this script (`core.js` `selCheck`).

Chosen while building, the integrator's call (each easy to correct: kept or logged only, nothing served, scored or
replayed reads them):

- **Where**: the subject's Stats tab, below the three rows it already holds, in the same columns (the reply served is
  already there, row 2): no tab and no column for Pierre to accept.
- **Small**: one row per distinct reply (its stamp: 12 characters of a SHA-256); gzip in base64 (about 23% of the
  text, measured on the fish's reply of 2026-12-12); a delta on the reply kept before when it is under half the text
  and rebuilds it to the character, a photo moved only by its unit's offset written as one character. Retention: a
  budget of 300,000 characters a subject (and 30 days, 3,000 rows), so the rows stay under about 8% of the sheet's
  text: whole rows for 30 days would have kept about 7 million characters, as much as the Answers tab (the figures:
  docs/spec/sync.md "Their size"). That keeps about a week of the fish and three to four weeks of the corals: the
  replay's extraction is run within a week.
- **Kept at the fold**, which writes what `?stats=1` serves, rather than in `doGet` (`requests.gs`, held by the id
  switch's lanes): a reply `stats_` serves while no snapshot may be (after a new version, until the next run) is not
  kept, and is usually the text the next fold keeps.
- **The clock as the time itself** (13 digits) rather than an offset from the logged `t`: the Answers tab's Time cell
  and a read of formatted values do not keep the millisecond.
- **`ck` only beside `o`**, refused otherwise as every bad key is (the record left out whole); not tied to the route,
  which the app decides (a comeback's Again also reads the recall).

## Consequences

- Players see nothing: no rules version (rule D5), no gate (rule D4: an older script keeps nothing and drops `ck`; the
  app needs nothing back). A changes file (rule D3).
- What remains: **the app's part of `ck`** waits for PR 10 (#1920, which holds `model.js` and `quiz.js`): `model.js`
  `offerTag` reads the clock once (`const ck = Date.now()`), gives the offers `n => recallAt(n, ck)` in place of
  `recallAt` and adds `ck` to the marks (`offerMarks`' object, so it goes and stays with `o`), on a question whose
  recall is given (`quiz.js` passes it on a comeback's). **The replay tool's reading** waits for #1942 (it holds
  `tools/studies/ree395/offerreplay.js`): it reads the kept rows with `tools/sheetdata/statskept.js` (`matcher`: the
  device's set of replies found by `ps` through the page's own `statsStamp`) and gives a comeback's offers `recallAt`
  at `ck`.
- Rows logged before both stay as #1942 measured them: approximate.
