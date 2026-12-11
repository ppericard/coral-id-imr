# REE-395, status review step 1: the bracket on the real log

The script of step 1 of the status review's section 5 (`docs/reviews/2026-12-09-engine-rewrite-status.md`, branch
`claude/rewrite-status`), placed before PR 9 by Pierre on 2026-12-10 06:46. The results and their reading:
[docs/reviews/2026-12-10-bracket-real-log.md](../../../../docs/reviews/2026-12-10-bracket-real-log.md), whose section 1
was declared and committed before the run. Nothing here changes the app, writes the sheet or reaches it from a test
(rules D1, L11, L12).

**Inputs, private (rules D1, D2, L12).** The sync sheet's Answers tab, read-only through the Google Sheets connector,
the replies saved in a folder outside the repository and deleted after the run, in any row chunks (each reply's range
gives its first row), the files the shared prep reads (`../rewrite-pr6/prep.js`): columns B to O (`bo-*.json`), R to W
(`rw-*.json`; R is the Subject), Y (`y-*.json`), A (`a-*.json`) and AB (`ab-*.json`), from the tab's first answer.
Never read: P (Typed), Q (Retyped right), X (Rejected tries), the Activity tab. **The player is the unit** (REE-481):
`../rewrite-pr5/prep.js` `playerKey` turns each name into P1, P2... in memory, in order of first appearance, a
player's devices joined; no name reaches a file. Without `a-*.json` each device stands in as D1, D2.... The labels are
local to one extract; the output's `dev` holds them, and `extract.read` the rows read, kept and dropped by reason.

    node tools/studies/ree395/bracket-real/read.js <raw dir> [--json <out.json>]

- **Question 1**, per device: the bracket's rows (`SEL_V` 4, route `draw`, `again` or `duel`, with `of`), the mean
  `pd` − target where an offer was in the band (target: `ta` when logged, else `t`), the realised right rate against the
  target, right − `pd`, the tails, the in-band rows split into a bracket and one side (`bandKind`: the served chances
  of `g`, else the rounded offers by `bracketPick`'s rule, ambiguous where rounding cannot settle it), what the baseline
  would have served (`s0`'s chance where logged, else `of`'s first); `SEL_V` 3 beside it; the share of Again and duels
  in the two answers after a miss.
- **Question 2**, the gap `pd` − `pp` on the rows scored by the player state (the Context's rules version at least
  `RVS` 19, `FISH_RVS` 12, `SEASLUG_RVS` 9), by subject, format (`core.js` `fmtOf`), route and device, its logit, the
  log-loss of each; the control (`SEL_V` 4 rows scored before the state); the served offer's place against the band
  read on `pp` and on `pd`.
- **Question 3**, by format and by unit over the bracket's rows, and the share of `bf` `hard` by route, device and unit.

`results.json` holds the aggregates of the run the note's section 9 reads (players as local labels only). Tests:
`tests/bracketreal.test.js` (the kind read from the offers, the intervals).
