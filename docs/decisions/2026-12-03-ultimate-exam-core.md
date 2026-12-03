# The ultimate exam in the shared core: the % stops at 99 until it is passed, its answers have their own format

Date: 2026-12-03. PR: #1759. Rules or docs touched: D3, D4, D5, S1; docs/LEARNING.md "Fish: the global score, built" and "Per-format offsets"; docs/spec/fish-game.md "The fish global score"; docs/spec/sync.md "Mode"; docs/FISH_PATH.md; docs/reviews/2026-11-23-fish-species-exams-design.md §9 (step 3); REE-27.

## Context

Since the species' group exam (#1726), a fish player's species can be learned, so the fish global score can reach 100%.
Q395 makes an ultimate exam the only way from 99% to 100%. Step 3 of the design note puts in the shared core what the
app (step 4) and the sheet will both read: the cap on the %, the format of the exam's answers, and the level record's
two fields, kept across devices and accounts.

## Decision

Pierre's words, which settle what the cap does:

- Q395 (2026-11-17 evening, 2026-11-18 morning): an ultimate exam, 100 to 200 questions, 95% to pass, the only way from
  99% to 100%: «oui».
- (e), 2026-11-26 13:38 Manila: on by default for every subject that reaches species: «Same thing. Sauf exception
  justifiée».
- (f), 2026-11-26 13:38 Manila: the stored shapes (`um` and `ux` on the level record, the log suffix `|u`): «C'est du
  détail d'implémentation», the integrator's call, as written in the design note (section 4).

The integrator's calls, easy to correct:

- The cap sits in `core.js` `treeScore` (`ultPct`, `ULT.cap` 99), so the app, the sheet's board and the achievements read
  one %. Every score tree reaches species (its credit is its species'), so the cap is on for every subject with one,
  without a switch. `treeScore` also returns `pre`, the % before the cap, which step 4 reads to open the exam.
- Once passed, the % is 100 while the rounded score stays at 99 or more, and the score itself below that (design note
  section 4).
- `fmtOf` reads `|u` as a format of its own, `ultimate`, before `|x` and after typed (`|t`), as a typed mastery exam
  question reads `typed`: the exam's photos come from a band of their own, so its offset is fitted apart, as Find the X's
  was (2026-11-20-find-the-x-own-offset.md). `analysis.js` reads it alike and its Formats report has a row for it.
- The merge of two devices and of two accounts keeps the larger `um` and the `ux` with the later `ts`, whichever side
  answered more; the replay keeps both, as it keeps every level field that is not the log's.

## Consequences

- Players see no change: nobody can have learned every species of the fish tree (a box needs right answers on two
  different days, and the group exam merged on 2026-12-03), so no fish % is above 99 before the cap. Before #1726 a fish %
  could not pass 99 (every species bar stopped at 95%). No rules version (rule D5): no replay moves, and no answer logged
  carries `|u` yet.
- The sheet script embeds `core.js` (rule D3: a changes file). No gate (rule D4): the app's cap and the board's come from
  the same `core.js`; until the script updates, its board can show 100 where the app shows 99, for a player nobody is.
- A `ux` is never deleted to end an exam under way: a merge keeps the later one, so step 4 marks a failure or a stop with
  a newer `ux`, and a pass with `um`.
- The sea slugs have no score tree (`tests/subjects_parity.test.js` declares `score`: their headline is the genera's
  mean, `model.js` `progPct`, `Code.gs` `pctOf_`), so the cap does not reach their % here. Their ultimate exam needs a
  % that counts their species first, outside this step's parts.
