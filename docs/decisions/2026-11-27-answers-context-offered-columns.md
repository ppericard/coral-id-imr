# Answers tab: Context and Offered columns, with the record format stamped in Context

Date: 2026-11-27. PR: #1644. Rules or docs touched: docs/spec/answer.md, docs/spec/sync.md "The Answers tab", D3, D4, D5.

## Context

The Answers tab kept what the player answered but not what produced the answer (app build, rules version) nor what the
question showed (which photos and names, in which roles). Two readers of the log, the replay and the statistics, could
not tell an answer's era or its stimuli without guessing. Adding a column to the sheet is a sheet column change, which
needs Pierre's OK (AGENTS.md "Always ask first").

## Decision

- **Context column** (Pierre, 2026-11-27 ~08:43 Manila, on REE-311 point 8): «oui». The cell is one JSON object holding the
  app build, the subject's rules version, the record format and the script's version; rows before it stay blank.
- **Offered column** (Pierre, 2026-11-27 ~08:43 Manila, on REE-26 point 11, option (b)): «ok». The cell is one JSON list of
  every stimulus the question showed with its role, one rule for every format.
- **Column caps raised for the longer ids** (Pierre, 2026-11-27, REE-311 point 9): «oui», "the sheet's column caps raised
  accordingly"; "details of the spelling and the caps come back as implementation".
- **The cells' spelling** (keys `b r f v`, roles `t d a c r`, name forms `c s cs sc`, the typed rule `[r, class, names]`,
  record format `f` = 1): the integrator's call as implementation of the approved principle, told to Pierre in the chat
  on 2026-11-27. Not decided with him item by item.
- **Readers read the tab only up to Content version** (`READ_W`): the integrator's call, an implementation detail.

## Consequences

- The app sends `cx` and `of` only once the sheet script says v >= `CX_SHEET` / `OF_SHEET` (rule D4); the gates are the
  script version assigned at merge (rule D3).
- The replay and the statistics are unchanged, so no rules version is raised (rule D5); `tests/answercontract.test.js`
  checks the replay with and without the two fields.
- The format stamp `f` is raised whenever a key is added, removed or changes meaning. What each key holds, the caps and
  the record formats are specified in docs/spec/answer.md "Context", "Offered" and "Record formats", and the columns in
  docs/spec/sync.md "The Answers tab".
