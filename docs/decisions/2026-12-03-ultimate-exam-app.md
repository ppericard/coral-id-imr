# The ultimate exam in the app: announced on My progress at 99%, 150 questions on the Quiz page, at most 7 misses

Date: 2026-12-03. PR: #1763. Rules or docs touched: L9, L11, D3, D4, D5, S1; docs/LEARNING.md "Fish: the global score, built"; docs/spec/quiz.md; docs/spec/sync.md "Mode"; docs/FISH_PATH.md; docs/reviews/2026-11-23-fish-species-exams-design.md §9 (step 4); REE-27.

## Context

Step 3 ([the core decision](2026-12-03-ultimate-exam-core.md), #1759) holds the fish % at 99 until the ultimate exam is
passed, reads `|u` as its own format and keeps `um` and `ux` across devices and accounts. Step 4 builds the exam itself,
on the player's side: when it opens, what it asks, how it passes or fails, and what the player sees.

## Decision

Pierre's words, which settle what the exam is:

- Q395 (2026-11-17 evening, 2026-11-18 morning): an ultimate exam, hard but recognisable photos, the only way from 99% to
  100%: «oui» (the ledger's paraphrase).
- (c), 2026-11-26 13:38 Manila: announced, started from My progress, which can stop and resume: «Je suis d'accord! Il peut
  même être visualisé sous la forme d'un succès caché mais avec un hover text un peu mystérieux ^^». The hidden
  achievement is REE-30's (step 5), not built here.
- (d), 2026-11-26 17:29 Manila: 150 questions, at most 7 misses (the option as put to him on REE-27 stopped as soon as
  failure is certain): «Ok. A ré-évaluer lorsqu'on aura déjà quelques personnes qui l'auront passé.»
- (e), 2026-11-26 13:38 Manila: on by default for every subject that reaches species: «Same thing. Sauf exception
  justifiée». It is keyed on the subject's score tree (rule S1); the sea slugs have none yet, so theirs waits for a sea
  slug % that counts their species.
- (f), 2026-11-26 13:38 Manila: the stored shapes: «C'est du détail d'implémentation», the integrator's call.

The integrator's calls, easy to correct, made while building:

- **Where it plays.** On the Quiz page, while the player plays it from My progress: Start or Resume on its card, Pause in
  its bar over each question. Any other page, or a reload, stops it; its answers are kept and the card resumes it, the
  question left unanswered coming back within the visit. It has no address of its own: `core/routes.js` is another open
  PR's lane (rule W27), and an address can come later.
- **Nothing between its questions**: no card, duel, Again, wink, tip or prompt, no photo-quiz question planned ahead.
  Each answer shows its feedback as in the Quiz.
- **When it opens**: the % before the cap (`treeScore` `pre`) at 99 or more, and a level record (its state lives there).
  An exam under way goes on whatever the % does meanwhile. After a failure it opens again 100 answers later on the answer
  clock (design note §4), while the % before the cap is still 99 or more.
- **What it asks**: every unit of the score tree the player has met and has in play; each family once, in slots spread
  evenly over the 150, in an order of the exam's own; every other question by the score's weights, never one of the last
  4 asked nor a family whose slot comes in the next 4; no photo of the session's window while another is left. Its photo is one alone, between the unit's median and 90th percentile of rated difficulty, the reserve never
  shown first, then never shown, then the least seen. Choices with every trap, as the mastery exam's. Typed at the unit's
  usual share.
- **The stored shape**: `ux = {t0, k, ok, ts, at, e}`, `e` `'f'` (failed) or `'p'` (passed); `t0`, its start, orders its
  families; a new try is a newer `ux`, never a deleted one; `um`, the time it was passed.
- **The words**: the card ("The ultimate exam. Your fish % stops at 99% until you pass it…"), the bar ("Ultimate exam ·
  Question 38/150 · 2/7 misses · Pause"), the end ("Passed", or "8 misses: the exam stops here"), the help text. No
  toast at the pass: the end screen says it, and fpct100 (step 5) will.

## Consequences

- `model.js`: `ULTX`, `ultState`, `ultWait`, `ultStart`, `ultAnswer`, `ultUnits`, `ultPics`, `ultUnit`, `ultQuestion`;
  `clockMarks` reads `ux.at`. `quiz.js`: `ULTRUN`, `ultGo`, `ultKeep`, `quizUltimate`, `ultAfter`, `ultEnd`; `answer` logs
  `|u` before `|kN`, `recordAnswer` counts it (`ultAnswer`) before saving. `progress.js` `ultCard`; `app.js` route stops
  it on another page; the fish help text; `app.css` `.pult`, `.ultbar`, `.ultend`.
- No rules version (rule D5): no replay moves (`|u` answers replay as any answer; `ux` and `um` are level fields the
  replay keeps). No changes file and no gate (rules D3, D4): `Code.gs` is untouched, and the sheet stores the level
  record as it comes.
- `tools/ratedworld.js` plays the exam as soon as it opens (`qs.ult`: the answers at which it opened, passed and failed).
- Tests: `tests/ultexam.test.js`; the fish smoke's "ultimate exam" (start, pause, resume, a failure, a pass).

Changed by: [2026-12-04-ultimate-exam-trunk-genus.md](2026-12-04-ultimate-exam-trunk-genus.md) (a genus on the trunk, the
sea slugs', weighs its species once in the draw).
