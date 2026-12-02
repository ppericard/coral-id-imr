# The species' group exam: the species of a family or a genus learned together once every box is ticked

Date: 2026-12-02. PR: #1726. Rules or docs touched: L9, L11, D4, S1; docs/LEARNING.md "The species' group exam"; docs/FISH_PATH.md; docs/spec/model.md; docs/spec/fish-game.md; docs/reviews/2026-11-23-fish-species-exams-design.md §3 (step 2); REE-27.

## Context

A species unit had no exam, so its bar stopped at 95% and no species was ever Learned (Q395). Step 1 (#1718) built the
species' hidden checklist, a box per species kept by the replay. Step 2 makes the exam read it: the species of one family
(common names) or one genus (scientific names, fish and sea slugs) are examined together and learned together.

## Decision

Pierre's words, which settle what the exam does:

- Q395 (2026-11-17 evening, 2026-11-18 morning): a family exam at species level kept by a hidden checklist, asking only the
  remaining boxes: «bonne idée».
- (a), 2026-11-26 13:38 Manila: the rolling set, a species at its entry examined together with the others, one that reaches
  it joining: «ok».
- (b), 2026-11-26 17:29 Manila: no minimum number of questions; the exam passes when every box is ticked: «ok».
- (e), 2026-11-26 13:38 Manila: on by default for every subject that reaches species, the sea slugs included: «Same thing.
  Sauf exception justifiée». No exception is declared: the same code runs for both subjects (rule S1).
- (g), 2026-11-26 13:38 Manila: a box needs right answers on two different days (step 1).

The integrator's calls, easy to correct, made while building:

- **Typed.** Rule L9's "at least 2 typed" does not carry to the group exam. With no minimum of questions (b) a group can pass
  with no exam question at all, so a count of typed answers could never be asked. An exam question on a species is typed at
  the unit's usual share (`typedP`), as a normal question is.
- **One species at a time.** The exam asks the species of the set that still need it one at a time, the least recently asked
  first (a species whose exam a miss ended comes first again), `EXAM.gap` answers apart for the whole group (its latest
  question, on the answer clock), not per species.
- **What "still needs it" means.** A species whose box waits on a first qualifying answer given today is not asked today (a
  second right answer the same day ticks nothing, so the question would prove nothing); the exam is dormant until the next
  day. A species with a variant group left is asked even with its box ticked (Q391 b).
- **The pass** is checked after each right answer on a species of the group: every species of the set has its box ticked and no
  variant group left, then every species of the set is learned (`s.mx`) and one toast names the group. A species that reaches
  its entry with its box already ticked is learned at the next right answer in its group, with no question of its own.
- **The words**: the toast ("Butterflyfishes: 7 species learned"), the help texts, what a tile says it still needs.
- **The reserve is left alone.** A species unit keeps `noex` (the reserve's unit list skips it, `core.js` `reserveOf`), and
  says `exam: 'group'` and `sibs` besides, so no core part moves and the reserve's output is the same. A later rename of
  `noex` to a reserve-only flag belongs to the reserve's rebuild (REE-248).
- **The gate** (rule D4): `model.js` `EXAMS_SHEET` is 255 (not `sync.js`, whose lane #1722 holds; `sheetV` is read there), the sheet script that replays the boxes (#1718), already live, so no
  assignment at merge. Before it the species have no exam, as before.

## Consequences

- `model.js`: `examOn` lets a group species in; `examReady` asks the group's next species; `grpSet`, `grpNext`, `grpNeeds`,
  `grpPassed`, `boxWait`, `grpOf`, `grpOn`; `examTyped`; `missing` says what a species waits for.
- `quiz.js` `recordAnswer`: the device keeps the box as the replay does (`bxStep`, the replay is the reference), a species'
  exam question counts on its own record and the group's pass learns the whole set.
- `app.js`: `exam: 'group'` and `sibs` on every species unit; the help texts of the fish and the sea slugs.
- What players meet: a species at its entry has the Divemaster level and its exam questions, slipped unannounced into the
  Quiz; the species of a group become Instructors together; the fish % and the sea slugs' rise as species reach 100%.
- Not here: the ultimate exam and fpct100 (REE-27 steps 3 to 5), the sheet's own reading of the exam (it replays the boxes,
  not the exam, which stays the device's, as the mastery exam is).
- `tools/ratedworld.js` keeps the box and the group's pass as `quiz.js` does and moves a day every `--per-day N` answers
  (`tools/learnsim.js`); `tests/speciesexam.test.js`.
