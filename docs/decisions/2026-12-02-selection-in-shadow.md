# Selection in shadow: both candidate selectors run on the device, in memory; the log record comes with the sheet step

Date: 2026-12-02. PR: #1720. Rules or docs touched: L11, L12, S1; docs/LEARNING.md "Selection in shadow"; REE-377, REE-374.

## Context

The REE-374 comparison of the two question-selection studies left one point to measurement: whether study A's soft reach
weight keeps the questions served inside the band almost as well as study B's bracket. That needs both selectors' choices
on the same offers, next to the chance of the question actually served, and a log that keeps them. The design note
(`docs/reviews/2026-12-02-selection-record-design.md`) split the work: the device computes in shadow (step 1), then the
record goes into the log (step 2, which waits for Pierre's answer on where it lives).

## Decision

Step 1 is built: on each ordinary draw the device computes selector A's choice, selector B's choice and the served
question's planned and scored chance, and keeps them on the question. Pierre, 2026-12-02 07:28 Manila: «3 ok», «5 ok»
(decisions 3 and 5 of the REE-374 comparison). The game serves what it served before; nothing is logged. The readings the
note left open (`near`'s widened band of 0.20, B's hold-back of the last four, an observation offered at the mean of its
views' photos, `openDue` as the `open` route, the prediction functions in `model.js`) are the integrator's calls, easy to
correct, in `docs/LEARNING.md` "Selection in shadow".

## Consequences

- `model.js` `shadowDraw` (with `selectA`, `selectB`, `plannedP`, `fullP`, `SHADOW`, `SEL_V`) and `quiz.js` `planPhoto`
  and `answer`; `drawPhotos` carries `sq`, and `lo` names its photos. No sheet change, no gate, no rules version.
- The same-seed answers do not move (the shadow has a generator of its own and writes nothing); the answer cost stays
  within every ceiling of the budget.
- Step 2 (the record in the log, `SL_SHEET`, the changes file) and the reading (rule L12) follow the note; the gate of
  the reading is the note's section 6.
