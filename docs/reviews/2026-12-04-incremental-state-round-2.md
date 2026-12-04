# The engine's state, kept incrementally, round 2: what still reads the history on today's `main`, and the design that ends it (2026-12-04)

Status: design study, docs only (Linear REE-265, relaunched by the integrator on 2026-12-04 with the issue's "Next
action"; parent REE-263). It builds on the first round,
[2026-11-24-incremental-engine-state.md](2026-11-24-incremental-engine-state.md) (PR #1523, "round 1" below), and on
the 20 PRs built from it. No app code, data file, curation or sheet was changed. Every state measured is the
simulator's (`tools/learnsim.js`, the pinned players of `tools/answercost.js`), never the real sheet's (rule D1); the
real sheet was not read. No player appears. Section 7 lists what was Pierre's to choose; he answered «ok» to both
questions on 2026-12-04 15:33 Manila (Q461, REE-265).

Pierre, 2026-11-24 06:22 Manila: «ça c'est juste pas possible. On doit trouver un autre moyen de faire ces calculs sans
devoir ré-interroger l'historique entier à chaque réponse. C'est un vrai gros problème de conception … Il faut envisager
de vrais changements structurels si besoin … comment font les autres apps qui font des choses similaires? Il faut
vraiment creuser pour trouver la/les causes originales, et penser comme un scientifique en développement logiciel /
algorithmicien pour trouver des solutions propres, simples et efficaces.»

Labels (rule W11): **[measured]** counted or timed for this note on `main` @532d6d58 (section 1.1 says how);
**[read]** read in the code, a doc, a Linear comment or a cited source; **[guess]** a judgement or an extrapolation.

Symbols: **H** the answers in the player's history; **C** the device's log cap (2,000 answers, `quiz.js` `logAnswer`);
**U** the units with a record; **V** the units in play; **T** every unit of the subject's tree; **R** the pair counts;
**k** the choices of a question (at most 4); **W** the write set of one answer (the records an answer writes, defined in
4.3); **N** every row of the sheet's Answers tab, all players together.

## Answer first

- **Round 1 is built, and it did what it said** [read: REE-265's comments, PRs below]. The scorer was already
  incremental; round 1 made the false-alarm rates two counters kept by the scorer, and every value read across the
  units a view computed once per version of the state instead of once per reader. A fish answer at 3,000 answers went
  from 8.7 million function calls to **36,000** [measured today], with every value bit-identical (same-seed learnsim
  bytes, property tests against the old code, `VIEW_CHECK`/`FA_CHECK`/`KEPT_CHECK` in every smoke).
- **No engine computation reads the history any more.** From 50 to 3,000 answers (×60), the calls of one answer grow
  ×1.5 on the fish, ×2.0 on the corals and ×1.3 on the sea slugs [measured]: they follow the units the player has met
  (bounded by the tree), not the log.
- **Three things still read or write the whole history at each answer** [measured]:
  1. **The device's two answer logs**, signed out (`reefid-log0`, `reefid-anonq`): each answer reads their stored text
     three times and rewrites both whole. At the cap (2,000 answers) that is **2.2 to 2.8 M characters read and 1.5 to
     1.9 M written per answer**, 99% of the storage read and 89% to 95% of the storage written, on every subject. The
     storage operation alone costs **10 ms at 1× and 46 ms at 4× CPU** per fish answer; appending to a block of 50
     costs **0.1 ms** [measured, 4.2]. In a profile of whole answers it is **the largest piece of JavaScript at 3,000
     answers on every subject** (23% to 29% of the answer) and 61% of what the fish answer gained from 50 to 3,000
     answers [measured, 1.3].
     Signed in, the account record (the queue and a copy of every subject's progress) is rewritten whole at each answer:
     0.46 M characters at fish 3,000 [measured].
  2. **The corals' first-answer check** (`quiz.js` `answer`, `subjEntries(LOG0)`) filters the whole log at each coral
     answer signed out: 4,000 of a coral answer's 11,400 named calls at 3,000 answers (35%) [measured].
  3. **The sheet's save** reads every answer id of every player (`freshAnswers_`, `logAnswers_`) and, because a logged
     answer drops the hold's cache, the whole Answers tab again for the opening hold (`hold_`): O(N) per save, 2 to 3.5
     s of a 5.6 to 16.4 s save on 2026-11-22 [read: round 1's reading of the Timings tab; not measured again].
- **What is still recomputed from the whole state at each answer** [measured]: every view. One answer bumps the one
  state version, so every view is computed again at its next read: **594 view computations per fish answer at 3,000
  answers** (corals 120, sea slugs 359), 97% of them per-unit bars, exam entries and levels, while an answer changes a
  handful of records. Round 1 chose this on purpose (its alternative E, "views updated by difference", was left out):
  it removed the readers × passes product, not the pass. **But the pass is now cheap**: the views are 4% of a profiled
  fish answer at 3,000 answers and under 2% on the corals and sea slugs [measured, 1.3].
- **What an answer costs today** [measured]: 45 to 84 ms of main-thread work at 1×, 170 to 275 ms at 4×; most of it is
  drawing the page, which does not grow with the history; the scorer is 1 ms.
- **The original causes** (section 2): the device keeps a log as one JSON value in a string store, so appending is
  rewriting; one global version means "something changed" and never "what changed"; a fact only the log's edges change
  (is a coral answer among the device's last C) is asked of the whole log instead of kept; the sheet stores every
  player's answers in one tab with no per-player index, so a per-player fold is a full scan.
- **How others do it** (section 3): Anki appends one review row and updates one card; FSRS, SM-2, Duolingo's half-life
  regression and Birdbrain, Elo (Pelánek) and knowledge tracing all update a per-item state from the old state and the
  answer. Around such a state, event-sourced systems append events and update projections with a handler; incremental
  view maintenance updates counts and sums by deltas; Salsa and Adapton recompute a derived value only when something it
  read changed, and stop the propagation when the new value equals the old one ("backdating"). The web platform's
  guidance is that `localStorage` is synchronous and blocks the main thread.
- **Recommended design** (section 4): build parts 1 and 3, keep part 2 designed but not built now.
  1. **The device's logs append-only, in blocks** (Pierre's «ok» to "the queue in blocks", 2026-11-24 14:06, (a)): a
     log is a run of keys of about √C = 45 answers each; an answer writes only the open block. Optionally one log with a
     send cursor instead of two copies (question (a′)). The account record split so an answer writes its queue block and
     nothing else. **Per answer: O(√C) characters instead of O(min(H, C))**, about 20,000 instead of 4.5 M at the cap.
     The corals' first-answer check becomes a lookup kept with the log, over the same last C answers as today's filter
     (or, before the blocks, a scan that stops at the first match).
  2. **The views by what changed** (designed, **not recommended now**: 4% of a fish answer to gain, for a write set, a
     read recorder and a reverse index to maintain; rule L11, the simplest algorithm that works): the scorer reports
     the records it wrote (W); per-unit views keep the units they read and are computed again only when one of them
     changed; a view whose new value equals the old one does not
     invalidate its readers (Salsa's backdating); counts over the units (levels, units met, achievements) are updated by
     ±1. Every other writer (a merge, an adopted replay, a reset, a visit, the data) still invalidates everything, as
     today. **Per answer: O(k + |W| + the views that read W)** on a choice question, about 30 to 60 view computations
     instead of 594 at fish 3,000 [guess, 5]; a typed question still recomputes the bars of its rank (their false-alarm
     denominator changed), each O(1), and nothing downstream unless a level moved.
  3. **The sheet's hold as a fold** (round 1's step 7, which Pierre tied to the storage decision, Q352, «ok»
     2026-11-24 (e); now question (b′)): the hold kept per player and folded over the save's own new rows. **The hold
     per save: O(the save's rows)** instead of O(N + H) while the device's oldest queued answer is within the last 500
     ids kept; after a lost reply that left an older queue, the reply's ids are read from the rows as today (4.8), so
     `holdSync` never counts a logged answer twice. The duplicate check against the player's own ids is designed
     too, and left to Q352, which gives a per-player index.
- **It stays the log's projection** (rule D9): nothing derived is saved, sent or merged; every kept value is a function
  of the records alone, dropped when the records are replaced, and checked against its full recomputation (4.6). No
  value moves, so **no rules version** (rule D5). The log blocks are the one change of the device's stored format: they
  hold unsent answers, so they ship last and alone with a migration test, as Pierre asked. The hold's fold needs a
  place on the sheet (question (b′)).
- **Expected** (section 5): the per-answer storage at the cap from ~4.5 M characters to ~0.05 M and from 46 ms to under
  1 ms at 4× [measured for the storage operation alone]; a fish answer at 3,000 answers from 275 ms to about 230 ms at
  4×, a coral answer from 199 to about 160 ms [guess: today's time less the storage operation]. **Nothing left in an
  answer then grows with the history**; what grows with the state (the units met, the units in play) adds about 60 ms
  at 4× on the fish from 50 to 3,000 answers [guess: 105 ms of growth less the storage's 46]. On the sheet, the hold
  stops growing with N, except after a lost reply (4.8); the duplicate check still reads every id until Q352.

## 0. What already exists

Asked by the integrator: an earlier study and its follow-ups ran on this issue. I build on them and redo none.

| What | Where | State |
| --- | --- | --- |
| Measure of the per-answer cost (fish 0.5 to 2.5 s at 1×) | REE-263, PR #1516, [2026-11-24-per-answer-cost.md](2026-11-24-per-answer-cost.md) | Merged |
| Round 1: inventory, causes, others, design B, plan 0 to 7 | PR #1523, [2026-11-24-incremental-engine-state.md](2026-11-24-incremental-engine-state.md) (Fable, effort high; the first Opus launch was stopped, REE-266) | Merged |
| Step 0: the work of one answer counted and budgeted (`tools/answercost.js`, CI's "answer cost" job) | #1528, then #1540, #1557, #1559 (every subject, repeatable counts, REE-274, REE-281) | Merged |
| Steps 1 and 2: `lvlNext` once per call; storage parsed once | #1522, #1527 | Merged |
| Step 3: one state version, the units in play a view | #1531 | Merged |
| Step 4: the tree's score and the levels as views | #1533 | Merged |
| Step 5: the false-alarm counters kept by the scorer, `faHeld` retired | #1549 (the sheet's leaderboard % 10.7 → 1.5 ms, replay 68 → 47 ms) | Merged |
| Storage compared once per task | #1556 | Merged |
| More views: units met, bars, exam entries, classes, the draw's data, the wrong choices, the opening's checks, the groups | #1560, #1561, #1572, #1576, #1583 | Merged |
| Single-answer peaks: the typed-name build, the groups' pairs, the draw's first fill in idle time | #1591, #1598, #1600, #1601 | Merged |
| A visit keeps the views (sync visits the other subjects) | #1603 (REE-298), #1604 (REE-300) | Merged |
| Re-measures: no answer over 100,000 calls, signed out and in | #1680, #1683, #1685; [2026-12-01-answer-cost-remeasure.md](2026-12-01-answer-cost-remeasure.md), [2026-12-01-answer-cost-signed-in.md](2026-12-01-answer-cost-signed-in.md) | Merged |
| Step 6a: the device's queue in blocks | Pierre's «ok», 2026-11-24 14:06 (a): "last and alone in its PR, with a migration test" | **Not built**: #1683 found no call-count reason for it; it measured calls, not characters (1.2) |
| Step 7: the sheet's hold and ids by fold | Pierre's «ok» to doing it with Q352, 2026-11-24 14:06 (e) | **Not built** |
| Process incidents on the first launch | REE-271 (measures without `SMOKE_SLOTS=1`), REE-266 (effort "max") | Not this note's to close; its runs each took the one slot (W24, `SMOKE_SLOTS=1`) |

So the question left is narrower than round 1's: not "why does an answer cost seconds" (it no longer does) but
"what, in one answer, still grows with the history or with the whole state, and how do we make it grow only with what
the answer changed".

## 1. Inventory on today's `main`

### 1.1 Method

[measured] `tools/answercost.js` on `main` @532d6d58, seed 1, nine session states (fish, corals, sea slugs at 50, 500
and 3,000 answers, the pinned players and data), signed out, then four states signed in (`--syncs 1`); each counts the
named-function calls of 8 answers (V8 coverage) and the `localStorage` traffic per key. A scratch copy of the tool with
the coverage replaced by the main thread's busy time (CDP `Performance.getMetrics` `TaskDuration`) timed the same
answers at 1× and 4× CPU, and a second copy sampled a CPU profile (100 µs) at 4× and cut each sample by what its stack
was inside (1.3). A scratch page timed the logs' storage operation alone from the cached fish and coral states
(`storebench`, 4.2). Every Chromium run took the machine slot (`SMOKE_SLOTS=1 node tests/slot.js`, rule W24; REE-271).
The scratch scripts stay outside the repository (section 8). Limits: one simulated player and seed; a desktop CPU
throttled, not a phone; no photos served; the simulated page never sends (rule D1), so its anonymous queue stays full
where a device online empties it (the log `reefid-log0` does not empty before a sign-in either way [read]).

### 1.2 By history length

| State | U | V | T | Calls per answer | View computations per answer | Storage read per answer (chars) | Storage written per answer (chars) | Of which the two logs (read / written) | Busy ms per answer, 1× (median of 8) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| fish:50 | 12 | 69 | 1,625 | 23,874 | 121 | 94,156 | 65,793 | 83,129 / 54,170 | 44.9 |
| fish:500 | 72 | 79 | 1,625 | 31,061 | 250 | 0.72 M | 0.52 M | 0.72 M / 0.46 M | 48.5 |
| fish:3000 | 149 | 347 | 1,625 | 36,181 | 594 | 2.78 M | 1.99 M | 2.77 M / 1.77 M | 82.5 |
| coral:50 | 11 | 40 | 66 | 5,838 | 80 | 79,489 | 57,542 | 68,680 / 46,606 | |
| coral:500 | 45 | 45 | 66 | 9,572 | 146 | 0.60 M | 0.44 M | 0.59 M / 0.39 M | |
| coral:3000 | 45 | 45 | 66 | 11,409 | 120 | 2.20 M | 1.54 M | 2.18 M / 1.46 M | 63.3 |
| seaslug:50 | 10 | 78 | 317 | 14,752 | 136 | 94,183 | 67,967 | 83,313 / 56,444 | |
| seaslug:500 | 68 | 82 | 317 | 14,796 | 242 | 0.73 M | 0.55 M | 0.72 M / 0.48 M | |
| seaslug:3000 | 119 | 164 | 317 | 18,813 | 359 | 2.80 M | 2.06 M | 2.79 M / 1.86 M | 83.9 |

"View computations" sums the state views' `…Calc` functions per answer (`tools/answercost.js` `STATE_CALCS`, plus
`lvStepCalc`). Read [measured]:

- **Calls follow the state, not the log.** The corals' U stops at 45 and their calls flatten (9,572 → 11,409 from 500
  to 3,000 answers, of which 4,000 are the log scan of 1.4); the fish's calls grow with U and V.
- **Storage follows the log, up to its cap.** Read and written characters grow about ×30 from 50 to 3,000 answers on
  every subject, and the two logs are 81% to 99.6% of them. At 3,000 answers the logs are at their cap (2,000 answers,
  about 0.9 M characters each on the fish).
- **The views follow U.** 97% of the fish's 594 are per-unit (`genScoreCalc` 292, `lvStepCalc` 149, `examOnCalc` 138);
  the global views (units in play, units met, ready, levels table, tree score, comeback, sets) are about 15 an answer,
  each once.
- **Time grows by 38 ms at 1× (105 ms at 4×) on the fish from 50 to 3,000 answers**; the logs' storage operation alone
  is about 10 ms (46 ms) of it (4.2) [measured]; 1.3 cuts the rest.

### 1.3 Where an answer's time goes

[measured] Busy time per answer (median of 8, the same answers as 1.2), then a sampled CPU profile at 4× cut by what
each sample's stack was inside (the first match on the whole stack, in the table's order, so a view called by the draw
counts as a view). The profiler slows the page (fish 3,000: 338 ms a profiled answer against 275 ms unprofiled), so
read the profile's columns as shares, not as times.

| State | Busy, 1× | Busy, 4× | Profiled at 4×: the two logs | Views (`…Calc`) | Draw and planning | Achievements | Progress write | Scorer | Other app JS (drawing the page, the rest) | Browser native (style, layout, paint) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| fish:50 | 44.9 ms | 170 ms | 2.9 | 6.0 | 35.0 | 7.2 | 1.1 | 1.0 | 66.1 | 128.0 |
| fish:500 | 48.5 ms | 175 ms | | | | | | | | |
| fish:3000 | 82.5 ms | 275 ms | **91.4** | 15.1 | 23.1 | 7.3 | 8.2 | 1.1 | 74.5 | 171.8 |
| coral:3000 | 63.3 ms | 199 ms | **74.0** | 1.4 | 8.1 | 1.2 | 4.2 | 0.7 | 66.2 | 98.5 |
| seaslug:3000 | 83.9 ms | 245 ms | **99.3** | 4.5 | 16.3 | 4.4 | 6.5 | 0.9 | 72.1 | 132.7 |

Profiled ms per answer; garbage collection (0.1 to 1.5) and the harness (about 10) left out. Read:

- **The answer logs are the largest piece of JavaScript in an answer at 3,000 answers, on every subject**: 23% of the
  profiled busy time on the fish, 28% on the corals, 29% on the sea slugs, from 1% at 50 answers. Of the fish's growth
  from 50 to 3,000 answers (+145 profiled ms), they are 89 ms (61%). The corals' first-answer scan (1.4) sits in "other
  app JS".
- **The views are small**: 15 ms of 403 profiled on the fish at 3,000 (4%), 1.4 ms on the corals, 4.5 ms on the sea
  slugs. Round 1 removed what was large; what is left is about one pass of cheap reads.
- **What does not grow with the history is most of the answer**: the browser's native work (style, layout, paint) and
  the rest of the app's code, mostly drawing the page, are about 60% of it on every subject. The native part grows
  somewhat with the units in play on the fish (128 → 172 ms), not with the log [guess: not cut further].
- **The scorer is 1 ms** at every history length: the model was never the cost.

### 1.4 Every per-answer computation on the device, by class

"Calls" are per answer at fish 3,000 [measured]; "class" is how the work grows; "kept" says whether the value is
updated in place, kept for a version, or made again from its whole input.

| Computation (where) | Class | Kept or made again | Calls or volume |
| --- | --- | --- | --- |
| The score (`quiz.js` `recordAnswer` → `core.js` `scoreAnswer`, `scoreStep`): the three records touched, the bar's posterior, abilities, pair counts | O(k + G) | **Updated in place** | `scoreStep` 1 |
| False-alarm rates (`core.js` `faOf`) | O(k) an answer, O(1) a read | **Updated in place** by the scorer (#1549), dropped when the records are replaced | `faOf` 631 reads |
| Per-unit bars, exam entries, levels (`model.js` `genScore`, `examOn`, `lvStep`) | O(U) an answer | **Made again for every unit read**, once per version | 292 + 138 + 149 |
| The units in play, units met, ready, sets, levels table, tree score, comeback units (`app.js` `bonusList`, `pool`, `sciUp`; `model.js` `introduced`, `introReady`, `lvTable`, `headScore`, `cbPlay`) | O(T) or O(V) an answer | **Made again**, once per version | about 15 computations |
| The draw (`model.js` `nextTarget`, `weighted`, `photoSet`; the wrong choices) | O(V) a question | Made per question (random draws, the clock); the photos' data kept per data version (#1561, #1600) | 2 questions an answer |
| Achievements (`progress.js` `achSnap`) | O(T) reads of the levels table | Counted again after each answer from the kept table | `achSnap` 1 |
| The coral first-answer check (`quiz.js` `answer`: `subjEntries(keptGet(LOG0))`) | **O(min(H, C))**, corals signed out | **Made again** (a fact that changes only at an append, at an answer leaving the cap, or when the log is cleared) | 2,000 `ansSubject` + 2,000 `winkEntry` at coral 3,000 |
| The two logs (`quiz.js` `logAnswer` → `sync.js` `keptPush` ×2) | **O(min(H, C))** characters | Kept parsed (#1556); **the stored text compared at the task's first read, the array spread, stringified and written whole** | 2.77 M read, 1.77 M written |
| The progress (`app.js` `save`) | O(U) characters | Written whole | 216,210 characters |
| Settings and first-launch record (`sync.js` `keptBy`, `stateNow`) | O(1) | Kept, compared once per task (#1556) | 8 reads, 8,400 characters |
| Tips (`quiz.js` `tipsLoad` → `tipRun`) | O(min(H, C)) only while the player's "I don't know" run is short | Seeded from the log | not in the top counts |

### 1.5 Signed in

[measured, `--syncs 1`, the in-memory sheet of `tests/gas.js`] The answers cost the same calls as signed out (fish 3,000:
35,975 against 36,181). The logs are gone from the traffic; instead `sync.js` `syncSoon` writes the whole account record
`reefid-account` at each answer [read: `store.set('reefid-account', SYNC)`]: 0.46 M characters at fish 3,000, 0.42 M
at sea slugs 3,000, 0.17 M at corals 3,000, 0.16 M at fish 500 [measured]. It holds the unsent queue and, for the light
saves, a copy of each subject's progress as last sent [read: round 1, 1.4]: so it grows with U of every subject, and,
for a player offline, with the queue up to C. A sync costs 26,000 to 80,000 named calls [measured; round 1's step 6 and
#1683 found no sync over 100,000 and no idle refill].

### 1.6 The sheet

[read, code on `main`; not measured here: the in-memory sheet is not Apps Script, and the real sheet was not read]

| Step (`tools/sync/src/*.gs`) | Reads | Class |
| --- | --- | --- |
| A save with answers: `freshAnswers_` then `logAnswers_` (`answers.gs`) | Column 8 (the answer id) of every row, to refuse a double | **O(N)** per save |
| The same save: `dropHold_` then `hold_` (`answers.gs`) | Every logged answer drops the player's hold cache and `ROWS_`; the reply's hold then reads the whole tab (`answerRows_`, every column) and folds the player's rows from the first | **O(N + H)** per save |
| The replay (`replay.gs` `replay_`): only when the app's rules version or structure stamp is behind | The player's rows since their reset, scored by `core.js` `replayProgress` | O(H) by definition (a new rule over the whole log, rule D5); reused while the row count is the same (`rplFresh_`) |
| The pooled statistics (`stats.gs`) | New rows folded into a snapshot | **Already incremental** (Q123, `tests/statsfold.test.js`) |
| The leaderboard (`board.gs`) | Each player's bars | O(U) a player since #1549 |

Round 1 read the Timings tab on 2026-11-22: saves of 5.6 to 16.4 s, the two full reads 2 to 3.5 s of them. N grows with
every player's play, so this is the one place where one answer's cost grows with **everyone's** history.

## 2. The original causes

1. **A log stored as one value in a string store** [read]. `localStorage` holds strings; the log is one JSON array
   under one key. Appending one answer means reading the array, adding one item and writing the whole text again. The
   kept parse of #1556 removed the parsing, not the rewrite: an append to a value is a write of the value. Two logs hold
   the same answers (`reefid-log0` until a sign-in, `reefid-anonq` until the sheet confirms), so the rewrite is paid
   twice. Signed in, the queue lives inside the account record, which also holds the progress copies, so the append
   rewrites those too.
2. **One version for all the state** [read: `app.js` `STATE_V`, `stateBump`]. A version answers "did anything change?",
   never "what changed?". Round 1 chose it because it was the smallest change that ended the readers × passes product,
   and it proved equality cheaply (one rule: every writer bumps). Its cost is that each answer invalidates every view,
   so each per-unit view runs again for every unit read (594 at fish 3,000) though an answer writes a few records.
   The scorer knows exactly which records it wrote; nothing carries that knowledge to the views.
3. **No early cutoff** [read]. A view computed again to the same value (a level that did not move, the units in play
   that did not change: round 1 counted the units in play changing after 1 of 36 fish answers) still counts as new for
   its readers, so the global views are recomputed at each answer too.
4. **Facts asked of the log that only its edges change** [read: `quiz.js` `answer`, `logAnswer`]. "Is a coral answer
   of this device, signed out, among the log's last C?" goes from no to yes at a coral append, and back to no only
   when the last coral answer leaves the capped log (2,000 later answers of other subjects or surprise cards, which
   `subjEntries` skips) or the log is cleared; it is answered by filtering the whole log at each coral answer.
5. **The sheet has a log and no index** [read]. Every player's answers are rows of one tab. A per-player fact (the
   player's hold, the ids they sent) is a fold over the player's rows, and finding them is a scan of every row; the
   cache keyed by the tab's row count (`hold_` `o.n === nAll`) is invalidated by any player's new row, including the
   save's own. The pooled statistics escaped this because Q123 made them a fold.
6. **Snapshots written as if they were events** [read]. The progress (`save`) and the account record are whole
   snapshots, written at every answer. Event-sourced systems write the event at each change and a snapshot now and then
   (section 3). Here the event (the answer) is written in the logs and the snapshot in the progress, both at each
   answer: the snapshot is O(U), bounded by the tree, so it is a smaller cost than 1 [measured: 0.22 M against 4.5 M
   characters], but it is the same pattern.

Not causes: the model (each update is O(1) per record touched: the bar's posterior, the Elo steps, the counters), and the
draw (a weighted draw over the units in play must read every weight, and the weights move with the clock and the global
level: section 4.5).

## 3. How comparable systems do it

Round 1's section 3 has the per-item state of SM-2, Anki, FSRS, Duolingo's half-life regression and Birdbrain, Elo in
adaptive learning (Pelánek) and knowledge tracing, each cited; I reuse it and add what round 2 needs.

| System | What it keeps | What one answer or event does | What reads the whole history | Source |
| --- | --- | --- | --- | --- |
| Anki | A card row (`due`, `ivl`, `factor`, `reps`, `lapses`) and an append-only review log (`revlog`, «a row for every review you've ever done») | Updates one card row, **appends one** `revlog` row (one SQLite insert) | Statistics, an FSRS refit | [AnkiDroid database structure](https://github.com/ankidroid/Anki-Android/wiki/Database-Structure) [read in round 1] |
| FSRS, SM-2, half-life regression, Birdbrain, Elo, BKT | A few numbers per item (and per learner) | New state from the old state and the answer | Fitting the parameters, offline | Round 1, section 3 [read] |
| Event sourcing | The event log as the system of record; projections («materialized views») and snapshots | Appends the event; a handler updates each projection; a snapshot now and then, «an optimization, not a replacement for the eventstream» | Rebuilding a projection or a snapshot, by choice | [Fowler](https://martinfowler.com/eaaDev/EventSourcing.html); [Microsoft, Event Sourcing pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing) [read in round 1] |
| A log as the database's centre (Kleppmann) | A durable append-only log; every index and view derived from it, rebuildable from it | Append; derived views updated from the change stream | A new view, built from the log | [Kleppmann, "Turning the database inside-out" (2015)](https://martin.kleppmann.com/2015/03/04/turning-the-database-inside-out.html) [read: the search's summary, title and thesis] |
| Incremental view maintenance | A materialized view | «sum and count are updated by simply adding or subtracting delta value»; min and max may need the base rows | Nothing for counts and sums | [PostgreSQL wiki, IVM](https://wiki.postgresql.org/wiki/Incremental_View_Maintenance) [read in round 1]; DBToaster maintains the deltas themselves as views («higher-order delta processing»): [Koch et al., VLDB Journal 23(2), 2014](https://link.springer.com/article/10.1007/s00778-013-0348-4) [read: the search's summary] |
| Incremental computation (Salsa, under rust-analyzer) | Each derived value with what it read | «Each time you set an input, the revision is incremented»; a value is computed again only «if any of the inputs to this function have changed»; «If it's the same as last time, we can backdate the result, meaning that we say that, even though the inputs changed, the output didn't» | Nothing | [Salsa, the algorithm](https://salsa-rs.github.io/salsa/reference/algorithm.html) [read, quotes fetched] |
| Adapton | The same, demand-driven | «Change propagation is split into dirtying and propagation phases»: dirtying when an input changes, recomputation when a result is asked for | Nothing | [Hammer et al., PLDI 2014](https://people.mpi-sws.org/~hammer/adapton-pldi2014.pdf) [read: the search's summary] |
| Weighted sampling with a tree | Partial sums of the weights | Changing one weight updates O(log n) sums; a draw is O(log n) | Nothing | [Wong and Easton, SIAM J. Comput. 9(1), 1980](https://epubs.siam.org/doi/10.1137/0209009) [read: the reference; the paper is paywalled] |
| Exact summation | A superaccumulator: the exact sum of many floating-point numbers, correctly rounded once | Adding or removing a term is exact, so the result does not depend on the order | Nothing | [Neal, arXiv:1505.05571 (2015)](https://arxiv.org/abs/1505.05571) [read: the abstract via the search] |
| The web platform's storage | `localStorage`: strings only, about 5 MB; IndexedDB: records, asynchronous | «LocalStorage should be avoided because it is synchronous and will block the main thread» | | [web.dev, Storage for the web](https://web.dev/articles/storage-for-the-web) [read: the search's quote] |

**What carries over.**

1. **Append, don't rewrite.** Anki appends a review row; event sourcing appends an event; Kleppmann's log is append-only.
   A log stored as one value cannot be appended to. In a key-value string store, the nearest thing is a run of keys,
   each holding a block, with only the last one written (4.2).
2. **Say what changed.** Salsa and Adapton keep, for each derived value, what it read, and recompute it only when one of
   those changed. Our scorer is the one writer of a record during an answer: it can say what it wrote at no cost (4.3).
3. **Stop when nothing changed.** Backdating is what makes fine-grained invalidation pay: a level computed again to the
   same value leaves the units in play valid. Round 1 measured that the units in play changed after 1 of 36 fish
   answers.
4. **Counts by delta.** IVM's safe class: a count of units at a level is updated by −1 and +1 when one unit moves. A
   floating-point sum is safe only if it is exact (Neal's superaccumulator), or else recomputed (4.4).
5. **The log stays the reference.** Every one of these systems keeps the log or the base data and can rebuild every
   derived value from it; ours already does (rule D9).

**What does not carry over.** A spaced-repetition app finds its next card through an index on the due date; Wong and
Easton's tree finds a weighted draw in O(log n) when few weights change. Our draw's weights all move at each answer:
they read the clock (the recall, the rust), the global level (every unit's ability shifts with `levelMove`) and the
planner's short memory (the last units asked) [read: `model.js` `weight`; round 1, section 3, measured on average 4
other abilities moved per answer]. A tree of weights would be rebuilt in full at each draw, which is the O(V) pass the
draw already makes. So the draw stays a pass over the units in play (4.5).

## 4. Proposed design

### 4.1 One rule

Every value the device derives from the log is a projection with two ways to get it, kept equal by construction:

- **the update**: from the previous value and what the answer changed, in time that grows with what changed;
- **the rebuild**: from its whole input, as today's code computes it.

The update is the path of an answer; the rebuild is the path of every other writer (a load, a merge, an adopted
replay, a reset, a visit, new data) and the reference of every check. A writer that cannot say what it changed takes
the rebuild: the safe default, and today's behaviour.

### 4.2 The device's logs: append-only blocks

**What changes** (Pierre's «ok» (a), 2026-11-24 14:06; step 6a of round 1).

- A log is a run of keys: `reefid-log0` holds a small head record (the first and last block numbers, the count), and
  `reefid-log0:<n>` the blocks, each a JSON array of at most B answers. `reefid-anonq` likewise, and the signed-in
  queue moves out of `reefid-account` into the same form, with the progress copies in a key of their own, written at a
  sync, not at an answer.
- **An answer writes the open block** (and the head when a block opens). The cap stays C answers: the readers see the
  last C, exactly as `slice(-2000)` gives today; the oldest block is dropped whole once it holds only answers beyond C,
  so the storage holds at most C + B.
- **B is not a tuning knob** [derived]: an append rewrites the open block (cost ∝ B); a reader of the whole log pays a
  fixed cost per key, C / B keys. With the two unit costs taken equal, B + C / B is smallest at B = √C, so **B ≈ 45
  for C = 2,000**, and a change of C moves B with it. The sum is flat around its minimum (half or twice that size costs
  25% more, 2.5√C against 2√C), and either way an answer writes about 20,000 to 40,000 characters instead of 1.8 M, so
  nothing depends on the exact value [derived; the per-key cost not measured]. Round 1's "blocks of 50" is the same
  value rounded.
- **Readers** of the whole log (the sign-in's move, `tipsLoad`'s seeding, `lastAt`'s fallback, `anonResend`,
  `anonMoved`, the restore) read the blocks in order through one function that returns today's array; `sendAnon` reads
  the head blocks it sends (at most 100 answers). They are rare: a boot, a sign-in, a send.
- **The corals' fact** of 1.4 and cause 4 (is an answer of this subject, signed out, among the log's last C) is asked
  of the same window as today's `subjEntries(keptGet(LOG0, []), SUBJ.id)`: the capped log, surprise-card answers
  excluded [read: its only use is `quiz.js` `answer`'s `ANONB` check]. It is not monotone: once the last coral answer
  leaves the cap (a signed-out player who then gives 2,000 fish answers), today's filter finds none and the next coral
  answer refreshes `ANONB`, and the kept form must too. The head record keeps, per subject, the position in the log of
  its newest answer that `subjEntries` keeps (a surprise card's moves nothing), set by the append (the head, a few
  dozen characters, written with the block); the check is "that position is among the last C": O(1), and it ends
  exactly when today's filter does, with nothing to decrement.
  (A count per subject is equivalent only if it counts the last C and is decremented as each answer leaves the cap,
  which needs the leaving answer's subject at every append past C.) A writer other than the append (the sign-in's move,
  a restore, the migration) rebuilds the positions from the blocks. The check can also ship before the blocks, alone,
  as a scan from the newest answer that stops at the first match (no format change; the same capped window, so the
  same answer).

**Option (a′): one log and a send cursor** instead of two copies [read: `sync.js` `anonResend`, `anonMoved`,
`sendAnon`]. `reefid-anonq` holds the answers of `reefid-log0` the sheet has not confirmed, in the same order; the
re-queues of `anonResend` and `anonMoved` put older answers back, which a cursor expresses by moving back (the sheet
skips the ids it has: `answers.gs` `newIds_`). One log halves the writes and removes a class of disagreement between two
copies. It changes what holds the unsent answers, so it is Pierre's call (section 7).

**Measured** [`storebench`, Chromium, the cached states' `reefid-log0` at the cap, median of 15]:

| State (log size) | Today: 3 reads compared, 2 arrays stringified and written | Blocks of 50: one block read and written, both logs | One cold parse of the whole log (a boot) |
| --- | --- | --- | --- |
| fish 3,000 (2,000 answers, 0.78 M characters) | 10.1 ms at 1×, 46.3 ms at 4× | 0.0 ms at 1×, 0.1 ms at 4× | 2.3 ms at 1×, 10.3 ms at 4× |
| corals 3,000 (2,000 answers, 0.62 M) | 7.8 ms at 1×, 37.6 ms at 4× | 0.0 ms, 0.1 ms | 1.9 ms, 9.7 ms |
| fish 500 (500 answers, 0.20 M) | 2.0 ms at 1×, 7.9 ms at 4× | 0.1 ms, 0.1 ms | 0.6 ms, 2.5 ms |

This times the page's side only. Whether the browser's own commit to disk (outside the page's thread) grows with the
text written was not checked; if it does, the saving on a phone is larger [guess].

**What it does not change**: the answers sent, the sheet, the progress, any value. The migration (the one-time move of
the two keys into blocks, and of the account's queue) runs at the start, before any read, like `core.js` `idsMove`
[read]; a test kills the page at every write of the move and checks that no answer is lost or doubled, as Pierre asked.

### 4.3 The views by what changed (designed, not recommended now)

This is the answer to "recompute only what the answer changed" for the views, written out so it is ready. The profile
(1.3) says it is not where the time is: 15 ms of a 403 ms profiled fish answer at 3,000 answers, 1.4 ms on the corals.
It adds a write set to keep complete, a read recorder and a reverse index, each a new way to be wrong, for a few percent
(rule L11: the simplest algorithm that works). It becomes worth building if the views grow again (the answer cost
budget's `…Calc` ceilings would show it in CI), or when REE-380's context (`ctx.memo`) replaces today's versions and
their visit aliases, which is the natural moment to change how views are kept.

**The write set.** `core.js` `scoreAnswer` already writes, in place, exactly these [read: `core/ability.js`
`scoreStep`, `core/score.js`]: the record of the unit shown, of the unit given when wrong, the level's pseudo-record,
the false-alarm counters of the units given and offered, and, for a typed question, the typed chances of its rank
(`P[LEVEL].tyk`), which every unit of that rank reads in its false-alarm denominator. `quiz.js` `recordAnswer` then
writes the exam and learned marks of the unit shown. The scorer returns that list, **W**, built where it writes (no
search). Its size [measured in round 1 on the fish log]: on average about 15 units an answer at 2,000 to 3,000 answers,
up to half of the units on a typed answer.

**Per-unit views.** Each per-unit view (`genScore`, `examOn`, `lvStep`, and the others keyed by a unit) records, when it
computes, the records it read (an accessor that notes the key: no list written by hand, so none to drift). A reverse
index maps each record to the views that read it. On an answer, the views reading a record of W are marked dirty and
computed again at their next read; every other view keeps its value. `examOn` reads the look-alikes' records, so a
unit asked dirties its look-alikes' exam entries too, as it should.

**Early cutoff.** A dirty view computed again to an equal value (`app.js` `viewSame`, already the check's comparison)
marks nothing further. So a typed answer recomputes its rank's bars (each O(1): `ds − fa / (typed + offered)`), but a
level computed again to the same step leaves the levels table, the units in play and the achievements valid.

**Global views.** The units in play, the units met, the units ready, the sets, the comeback's units read the levels and
the intro map: they are dirty only when a level they read changed, the intro map was written, or the settings were.
The draw and anything that reads the clock stay outside views, as today.

**Every other writer invalidates everything**, as `stateBump` does today: `store.set` of an input key that is not the
scorer's, `sync.js`'s refills of `P`, a reset, a visit, the data and tree builds. The two versions (`STATE_V`,
`DATA_V`) stay as the "everything" signal; the write set is a finer signal under them.

**Where it lives.** `app.js`'s view machinery (`verView`, `keyView`) and `model.js`'s views; the write set in
`core/ability.js` and `core/score.js`. REE-380's target structure puts the views in `ctx.memo` and removes the visit's
version aliases [read: its section 3.3]; this design needs nothing from the visit machinery, so it fits either.

### 4.4 Counts and sums over the units

- **Counts** (units per level for the achievements and My progress, units met, a level's met units in `lvlNext`): kept
  as integers, updated when a unit's value changes (−1 from its old bucket, +1 to its new one). Exact, so equal to the
  rebuild.
- **The tree's score** (`headScore`: a weighted mean of every tree entry's bars). Today it is one O(T) computation per
  answer. A running floating-point sum updated by differences would not give today's bits (round 1, 4.3: `treeC3`
  compares the unrounded mean with a threshold). Two clean ways: keep it a global view recomputed when a bar it reads
  changed (still once per answer, since the unit asked is in the tree), or make both the update and the rebuild an
  exact sum (Neal's superaccumulator), order-independent, so the update equals the rebuild by construction. The second
  may change the last bit of today's mean once; if any learnsim byte moved, it would be a rules version (rule D5).
  **Recommendation: leave it as it is** unless the profile (1.3) shows it among the costs: one O(T) pass of cheap reads
  per answer is not where the time goes [guess, to check with 1.3].

### 4.5 What is not made incremental, on purpose

| Part | Why it stays | Cost |
| --- | --- | --- |
| The draw | Its weights all move with the clock, the global level and the planner's memory (section 3); a tree of weights would be rebuilt at each draw | O(V) a question, O(1) a unit once the views are read |
| The progress write (`save`) | O(U), bounded by the tree; writing only the records in W would need one key per record, and the sync reads the progress as one value (the saved format, the sheet's Data column). A change of saved format for 1 to 5 ms at 4× [guess] | 216,000 characters at fish 3,000 |
| The replay on a rules change | It is the definition of a rules version: the new rules over the whole log (rule D5). Rare, on the sheet, reused while the row count holds | O(H) per player, once per version |
| The data views (`DATA_V`) | They do not move with answers (the player's bump leaves them) | 0 per answer |

### 4.6 How it is proved equal to the full replay

1. **Check mode** (`VIEW_CHECK`, extended): on every smoke page and in `tools/learnsim.js --facheck`, every read of a
   view not marked dirty is computed again by the rebuild and compared, order included; a difference throws (today's
   check, unchanged in what it compares). It is the guard for the one new risk: a record written by the scorer and
   missing from W.
2. **A read audit**: in check mode, a view's computation runs under the recording accessor, and its recorded reads must
   cover every record its rebuild reads (a test on the code that a view never reads `P` around the accessor).
3. **Property tests**: random answer streams (units, wrong answers, typed answers, exams, look-alikes) cut by merges,
   adopted replays, resets, visits and data writes; after each operation, every view by the update equals the rebuild
   and equals a verbatim copy of today's code (the pattern of `tests/stateview.test.js`, `levelview`, `faof`).
4. **Mutation checks**: dropping one unit from W, or one read from the recorder, must fail them.
5. **Same seed, same bytes**: `tools/learnsim.js` fish, corals and sea slugs, with comebacks and `--facheck`, before
   and after each PR (round 1's proof for every step).
6. **The logs** (4.2): a property test that any sequence of appends, sends, re-queues, sign-ins and kills read back as
   blocks equals today's array (`slice(-C)`) at every point; the migration killed at each write. In the same streams
   (every subject mixed, surprise-card answers included), the corals' kept check equals today's
   `subjEntries(keptGet(LOG0, []), 'coral').length > 0` before every answer, with the cross-subject eviction case
   named: a signed-out coral answer, then C answers of other subjects and surprise cards push it out of the cap, and
   the next coral answer refreshes `ANONB` as today's code does.
7. **The budget**: `tools/answercost.js` already budgets the view computations it watches; the `…Calc` counts fall
   with the step and their ceilings are lowered by the step-0 rule (measure × 1.25, never raised).

### 4.7 The log's projection (D9) and migration (D5)

- **Nothing derived is stored**: W, the read sets, the dirty marks and the counts live in memory, are never saved,
  sent or merged, and are dropped whenever the records are replaced (an adopted replay, a merge, a reset, a load), as
  the false-alarm counters are since #1549. A full replay gives the same state, and the next read rebuilds the views
  from it. Rule D9 is unchanged: the log wins.
- **No rules version** (rule D5): no value moves. A value that moved would be a bug the checks catch, never a version
  to add. The one exception would be an exact sum for the tree's score (4.4), not recommended.
- **The blocks are a stored format** for the device's own logs (not the sheet's, not the progress): a one-time move at
  start, idempotent, tested by killing at every write. Rolling back is a reverse move (the blocks read and written as
  one array), so the change can be undone by a later app version [guess: not designed further]; it touches unsent answers, which is why Pierre asked for it last and alone.

### 4.8 The sheet

Round 1's step 7, which Pierre tied to Q352 («ok», 2026-11-24 14:06 (e)). The fold, so it is ready either way:

- **The hold**: today's `hold_` is already a fold (`h = max(0, h + e − ok − SLACK)` over the player's rows in time
  order). Kept per player and subject in a row (h, the last time folded, the count, the last 500 ids and their times),
  and folded over the save's own new rows, which `logAnswers_` has in hand: O(the save's rows). A row older than the
  last time folded (a device that played offline and syncs late) cannot be folded in order: that row restarts the
  player's fold from the full read, as `statsFold_` restarts when what it settled no longer holds (Q123's pattern).
- **The hold's ids keep today's fallback.** The reply carries, with h, the ids of every counted row from the request's
  `pt` on (the time of the oldest answer the device still queues, `sync.js` `pendingFrom`), so that `model.js`
  `holdSync` does not add again the queued answers already in h [read: `answers.gs` `hold_`, `sync.js` at the save's
  `pt`]. A lost save reply can leave up to C = 2,000 answers in the queue that the sheet has already logged and folded;
  the last 500 ids cannot list the older of them, and `holdSync` would count those twice. Today's `hold_` reads the
  player's rows again when `pt` is at or before the first of its cached ids (`from > o.t` fails); the fold keeps that
  rule: when `pt` falls before the kept window, h still comes from the fold, and the ids from a read of the player's
  rows, O(N) as today. So the hold is **O(the save's rows) while the oldest queued answer is inside the kept window**
  (always when the earlier replies arrived: the queue then holds only answers not yet logged, newer than every kept
  id), and O(N) after a lost reply that left more logged answers in the queue than the window holds, as today. Keeping
  C ids and their times instead of 500 would remove the fallback, at about 66,000 characters in JSON (16-character ids,
  `core/rules.js` `answerId`, and 13-digit times), over a cell's 50,000 [guess: the cell limit not checked here]; not
  proposed.
- **The duplicate check**: against the player's own ids instead of every row's. A device resends only from its own
  queue (at most C answers) or the restore's re-queue (`ACKED`, within `ACKED.DAYS`) [read: `sync.js`], so the player's
  ids from the oldest of those on suffice; a resend older than the kept window would fall back to the full read.
  Whether the window can be proved complete for every path (two devices, a restore, an anonymous merge) is the part
  that needs care, and the reason a database's per-player index (Q352) is the cleaner end state.
- **Recommendation**: build the hold's fold now, in `answers.gs`' lane, with a test that the fold equals today's full
  read on random interleavings (late rows included), and a lost-reply test: more than 500 of a device's queued answers
  are logged by saves whose replies are lost, and the next save carries that queue with its `pt`; the reply's h and
  ids equal today's `hold_`, and `holdSync` over that queue counts none of the logged answers again. Leave the ids'
  duplicate check to Q352. It needs a place to keep the fold: a new
  tab or the existing Replayed tabs' rows, which is a sheet structure change and Pierre's call (question (b′)).

### 4.9 Alternatives

| | Design | For | Against |
| --- | --- | --- | --- |
| A | Keep round 1's design as it is | Built; every value checked; no answer over 100,000 calls | The logs' O(H) storage stays (the largest piece of JavaScript at 3,000 answers on every subject); the sheet's save keeps reading every row |
| **B2** | **Blocks for the logs and the corals' check kept with them (4.2), the hold as a fold on the sheet (4.8); the views by write set designed and left for later (4.3)** | **Each part built removes a whole class where the time is: rewriting a log to append to it, scanning every player's rows for one** | The blocks touch unsent answers: a migration with a kill test, last and alone |
| B2 + 4.3 | The same, with the views by write set now | O(what changed) for the views too | 4% of a fish answer to gain for three new structures to keep right (write set, read recorder, reverse index) |
| C | The logs in IndexedDB, one record per answer | A real append, no block size, no 5 MB limit | Asynchronous: an answer's durability before the next must be re-argued; a new store, a bigger migration; every reader becomes async |
| D | The progress as a snapshot plus the log's tail, written every so often | Removes the O(U) progress write | A replay of the tail must give today's bits, but some writes depend on things that are not in the log (the pooled statistics of the moment, the recalculations); a change of saved format |
| E | A Web Worker for the planning | The tap never waits | Moves the work, does not remove it |
| F | The draw on a tree of weights | O(log V) a draw | Every weight moves at each answer (section 3) |

**Recommendation: B2.** Its parts are independent of each other; 4.3 waits for a reason the measure does not give yet.

## 5. Expected cost per answer

At fish 3,000 answers, and corals 3,000 where it differs; "after" assumes steps 1, 3 and 4 of section 6.

| Part | Class today | Today | After | Class after | Label |
| --- | --- | --- | --- | --- | --- |
| The two logs, signed out | O(min(H, C)) | 2.77 M characters read, 1.77 M written; the operation 10.1 ms at 1×, 46.3 ms at 4× | One block of about 45 answers read and written per log (about 20,000 characters each; with (a′) one log); 0.1 ms at 4× | O(√C) | [measured] for the operation; [guess] for the characters |
| The account record, signed in | O(queue + every subject's progress) | 0.46 M characters written | The queue's block only; the progress copies written at a sync | O(√C) | [measured] today; [guess] after |
| The corals' first-answer check | O(min(H, C)) | 4,000 named calls (35% of a coral answer's) | 1 lookup | O(1) | [measured] today; [read] after |
| The score and the false-alarm counters | O(k + G) | 1 ms at 4× | The same | O(k + G) | [measured] |
| The views | O(U + V + T) once | 594 computations, 15 ms of a profiled answer at 4× | The same (4.3 not built) | O(U + V + T) once | [measured] |
| The draw | O(V) a question | 23 ms of a profiled answer at 4× | The same | O(V) | [measured] |
| The progress write | O(U) | 216,000 characters, 8 ms of a profiled answer | The same | O(U) | [measured] |
| Drawing the page | O(what is shown) | about 60% of the answer | The same | | [measured] |
| **The whole answer, 4×** | | **fish 275 ms, corals 199 ms, sea slugs 245 ms** | **about 230, 160 and 200 ms** | nothing grows with H | [measured] today; [guess] after: today less the storage operation, not run |
| The sheet's save | O(N) twice | 2 to 3.5 s of the reads in a 5.6 to 16.4 s save (2026-11-22) | The hold folded over the save's rows; the ids still O(N) until Q352 | O(the save's rows) for the hold (O(N) after a lost reply, 4.8) + O(N) for the ids | [read] |

If 4.3 were built too: the views from 594 computations to about 30 to 60 on a choice answer [guess, from round 1's
write sets of about 15 units, three per-unit views each, plus look-alikes], about 10 ms less at 4× on the fish [guess,
from the profile's 15 ms].

## 6. Plan, by lane

Lanes (rule W27): each part of `core/*.js` and of `tools/sync/src/*.gs` is its own lane; `sync.js` and `model.js` one
lane each; `quiz.js` and `app.js` one lane each until REE-380 cuts them. Level of each step (rule L11): "regression"
for all of them, the question being "does it give the same output": same seed, same bytes, and the checks of 4.6. No
simulation is needed to judge any of them; no rules version; only step 3 touches the sheet's script.

| Step | PR | Files (lanes) | Proof | Depends on |
| --- | --- | --- | --- | --- |
| 1 | The corals' first-answer check without the scan (from the newest answer, stopping at the first match; the subject's newest position in the head record once step 4 lands, 4.2) | `quiz.js` | A test against today's filter on random logs of every subject with surprise cards, the cross-subject eviction case included (4.6 (6)); answer cost (corals' `ansSubject` 2,000 → a few at 3,000) | Nothing |
| 3 | The hold as a fold on the sheet | `tools/sync/src/answers.gs`; `Code.gs` regenerated, a changes file, `VERSION` at merge (rule D3) | A fold-equals-full-read test on random interleavings, late rows included (as `tests/statsfold.test.js`); the lost-reply test with more than 500 queued answers already logged (4.8) | Pierre's (b′) |
| 4 | The device's logs in blocks (with (a′) if Pierre agrees), the account record split | `sync.js`, `quiz.js`, the core part that moves the stores (`idsMove`) | 4.6 (6); the migration killed at each write; the sign-in, restore and pending smoke parts; answer cost (`getChars`, `setChars` ceilings lowered) | **Last and alone** (Pierre, (a)) |
| later | 4.3: the write set (`core/ability.js`, `core/score.js`), then the views by read set with early cutoff (`app.js`, `model.js`), then the counts by delta | Each its lane; after REE-380's context if it lands first | 4.6 (1) to (5) | A reason from the measure (4.3) |

Steps 1 and 3 can run in parallel now (different lanes). Step 4 holds `sync.js` and `quiz.js` while it is open, so it
goes when no other PR needs them, as Pierre asked. Agent time, by merged PRs of the same kind [read]: step 1 about
#1591's size (a local change with an equality test); step 3 about #1549's sheet part plus a fold test like `tests/statsfold.test.js`;
step 4 the largest, about #1556 (every writer of a stored key routed, with its property test) plus a migration test.

## 7. Questions for Pierre

Step 1 needs no decision (no data format, no player's record, no visible change but speed), and step 4 has his «ok»
already; (a′) widens it.

**Answered** (Q461): Pierre, 2026-12-04 15:33 Manila (chat, recorded on REE-265), «ok» to (a′) and (b′) as recommended
below: one log with a send cursor, inside the blocks move; the hold's fold over each save's own rows now rather than
with Q352, kept in a new tab.

- **(a′) One log with a send cursor, inside the blocks move.** Today two copies of the same answers are kept and both
  rewritten at each answer. One log plus "sent up to here" halves the writes and removes the case where the two
  disagree. It changes how unsent answers are kept on the device, so it is costly to get wrong. **Recommendation:
  yes**, in the same PR as the blocks (one migration, one kill test), since that PR already moves those answers.
- **(b′) The sheet's hold as a fold now, not with Q352.** On 2026-11-24 (e) he said «ok» to round 1's recommendation, which
  was to leave the save path to the storage decision (Q352) "unless saves over 10 s become a problem for players before
  then" (round 1's words, not his); most saves of 2026-11-22 already took 8 to 12
  s, and every save re-reads every player's rows. The fold needs a place: a new hidden tab "Holds" (a sheet structure
  change), or columns of the Replayed tabs. **Recommendation: yes, in a new tab**, so no existing tab's columns change;
  the fold is rebuilt from the Answers tab at any time, so it is easy to undo. The duplicate check by player stays with
  Q352.
- Not a question, recalled: the device's queue in blocks was his «ok» on 2026-11-24 (a), and the target «Les
  optimisations doivent être valables pour tous les sujets» (b): every step here is the engine's, for every subject;
  1.2 measures all three.

## 8. Scripts, limits and what was not done

- The scratch scripts (outside the repository, in the session's scratchpad): `storebench.js` (the logs' storage
  operation, 4.2), a copy of `tools/answercost.js` timing each answer's busy time, another sampling a CPU profile
  (1.3), and three summarisers of the `--out` files. If a step needs them again, they go to `tools/studies/REE-265/`
  with a README, as the agent brief says.
- Not measured: a phone; the real sheet's save times today (the 2026-11-22 Timings figures are round 1's); the size of
  W on today's `main` (round 1's figures, on the fish log); the views' share of an answer beyond the profile of 1.3.
- Not prototyped: the write set, the read recorder, the blocks. Their gains in section 5 are the counts above and the
  storage timing, not a run of the design.

## Sources

- AnkiDroid wiki, Database structure: https://github.com/ankidroid/Anki-Android/wiki/Database-Structure
- M. Fowler, Event Sourcing: https://martinfowler.com/eaaDev/EventSourcing.html
- Microsoft, Event Sourcing pattern: https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing
- M. Kleppmann, Turning the database inside-out (2015): https://martin.kleppmann.com/2015/03/04/turning-the-database-inside-out.html
- PostgreSQL wiki, Incremental View Maintenance: https://wiki.postgresql.org/wiki/Incremental_View_Maintenance
- C. Koch et al., DBToaster: higher-order delta processing for dynamic, frequently fresh views, VLDB Journal 23(2),
  253–278 (2014): https://link.springer.com/article/10.1007/s00778-013-0348-4
- Salsa, the algorithm: https://salsa-rs.github.io/salsa/reference/algorithm.html
- M. A. Hammer, K. Y. Phang, M. Hicks, J. S. Foster, Adapton: composable, demand-driven incremental computation, PLDI
  2014: https://people.mpi-sws.org/~hammer/adapton-pldi2014.pdf
- C. K. Wong, M. C. Easton, An efficient method for weighted sampling without replacement, SIAM J. Comput. 9(1),
  111–113 (1980): https://epubs.siam.org/doi/10.1137/0209009
- R. M. Neal, Fast exact summation using small and large superaccumulators (2015): https://arxiv.org/abs/1505.05571
- web.dev, Storage for the web: https://web.dev/articles/storage-for-the-web
- Round 1's sources for SM-2, FSRS, half-life regression (Settles and Meeder 2016), Birdbrain, Pelánek 2016 and
  knowledge tracing: [2026-11-24-incremental-engine-state.md](2026-11-24-incremental-engine-state.md), section 3.
