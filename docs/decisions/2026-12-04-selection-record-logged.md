# The selection record on every route, logged in the Answers' Context as s: no new column, no gate, no rules version

Date: 2026-12-04. PR: #PRNUM. Rules or docs touched: D3, D4, D5, L11, L12, S1; docs/LEARNING.md "Selection in shadow", docs/spec/answer.md "Context" and "Record formats", docs/spec/sync.md "The Answers tab", docs/spec/quiz.md "The pending question"; REE-377, REE-374.

## Context

Pierre decided on 2026-12-02 07:28 Manila («3 ok», «5 ok», decisions 3 and 5 of the REE-374 comparison) that both
candidate selectors run in shadow before one is chosen by measurement, and that the log keeps a versioned selection
record trimmed to the fields a log reading uses. Step 1 (#1720) computed the record on the ordinary draw, in memory only.
Nothing could be measured until the record reached the log. [The design note](../reviews/2026-12-02-selection-record-design.md)
(#1696) listed the routes, the keys, and two places for it: the Context column or a new column.

## Decision

- **Every route carries the record.** The ordinary draw keeps the shadow's (`draw`). Every other question gets one when it
  is planned (`quiz.js` `selPlan`): `open`, `again` (with its waiting age `wa`), `duel` (in the quiz and the Duel tab),
  `findx`, `exam` (the mastery exam, and the ultimate exam, told apart by the mode's `|u`), `comeback`, `custom`. The
  answer adds `pd` and logs it as the entry's `sl`.
- **In the Context, as `s`; no new column.** The integrator's call applying decision 5 (REE-377 comment of 2026-12-02):
  no sheet column changes, so «Always ask first» on sheet columns is not triggered.
- **No rules version** (rule D5): the replay reads no column from the Context on, so the record moves no progress.
- **No gate on the script's version** (rule D4): a script before this one drops the unknown `sl`, as it drops any
  unknown key, and the app needs nothing back. The design note planned an `SL_SHEET` gate; docs/spec/answer.md says a new
  field needs one only when the app must know it was kept, and this one need not. The row's Context `v` says which script
  logged it.
- **Record format 3** (`core.js` `SEL_FMT`), so a reader tells an answer with no record from one logged before it.
- **The reading's gate is not built.** The note's section 6 sets one of hand-set sizes ("about 1,500 draw answers from at
  least 5 players with 100 or more each"). Pierre, 2026-12-04 06:16 Manila, said of another hand-set number (REE-26's
  option B): «C'est quoi ces seuils arbitraires en dur?????? Pas du tout l'esprit de l'app. On cherche justement à s'en
  débarasser». The integrator applies it to this gate (its call, in the launch of this step): when the log holds enough
  is left to REE-393's data-derived approach, and no number is built here.

## Consequences

- `core.js` `selCheck`, `SEL_KEYS`, `SEL_ROUTES`, `SEL_FBS`, `SEL_MAX`, `SEL_FMT`; `Code.gs` `context_`; `quiz.js`
  `selPlan`, `selKeep`, `SELQ`, `planPhoto`, `planDuel`, `quizUltimate`, `recordAnswer`, `pendRec`, `pendBuild`;
  `model.js` `plannedP` reads the answer's mode and a comeback's recall.
- The record writes nothing and draws no random number: from the same state on the same seed, the questions and every
  value logged but `sl` are the same with it and without it (`tests/draw.smoke.js`). So there is no mechanics simulation
  (rule L11: nothing served changes).
- The sheet's `VERSION` is assigned at merge (rule D3); the reading (rule L12) can start once that script is live.
