# Question selection in shadow, and the selection record (design note, REE-377, 2026-12-02)

**Status: a design note (docs only).** It changes no code, no sheet tab and no rule. It makes Pierre's decisions 3 and 5
of the REE-374 comparison buildable, and asks him one question (section 7) before the sheet part is built. Written
against `origin/main` at `2a7f58a7`, with REE-373's branch `claude/ree-373-reach` at `fc52a8d9` (not merged).

**Labels (rule W11).** [decided]: Pierre's words or a decision record, quoted. [code]: read in the code at those
commits. [measured]: a figure measured earlier and recorded where cited (no log was read for this note). [inference]: this
note's own reasoning. [starting value]: a number chosen by logic, to change only on the real log or Pierre's word (rule
L11). Nothing here names a player (rule D2) or reads the sheet (rule D1).

## 1. What is decided, and what this note adds

- **Decision 3** [decided: Pierre, 2026-12-02 07:28 Manila, «3 ok», on the comparison's decision 3, option (c)]:
  1. REE-373's reach shortlists the units.
  2. The served question's own predicted chance is checked.
  3. Study A's soft reach weight and study B's bracket (each question within T ± 0.10, one easier and one harder mixed
     so the expected chance lands on the aim) run in shadow on the same offers. One is chosen later by measurement.
- **Decision 5** [decided: same message, «5 ok»]: the log keeps a versioned selection record (study B's), trimmed to the
  fields a later reading (rule L12) uses: policy version, target and temporary aim, route, planning and served predicted
  chance, fallback reason, waiting age of an Again.
- **Not asked now** [decided, REE-374 comment of 07:28]: the two-way loop (tested later) and formats in the same choice
  (later, with REE-362). The game keeps serving today's choice, or REE-373's once it ships (REE-377 "Outcome").
- **Any new sheet column goes to Pierre with its exact list before it is built** (AGENTS.md "Always ask first": sheet
  column changes; the integrator's note on REE-374, 07:28). Section 7 asks it.

This note adds the record's exact fields and their place (section 2), how the shadow choices are made at a bounded cost
(section 3), how it fits the engine and the sheet (section 4), the build order (section 5) and the reading that will
judge (section 6).

## 2. The selection record

### 2.1 The fields

One JSON object per answer, entry key `sl`, its keys in this order, each present only when it holds a value (the
spelling is the build's, as the Context's was: docs/decisions/2026-11-27-answers-context-offered-columns.md).

| Key | What | When present | Made by | The reading uses it for |
| --- | --- | --- | --- | --- |
| `v` | the selection policy version: a whole number, raised by one whenever the served policy (REE-373's switch `REACH` included) or a shadow selector changes, with its line in docs/LEARNING.md | always | `model.js` `SEL_V` (new) | which rows to pool; rows of two versions never mix |
| `t` | the target T, the aim at the player's level (`model.js` `aimP`), to 0.01 | always | the planner | the band T ± 0.10 and the gap to the aim |
| `ta` | the temporary aim: T moved by the opening hold, as a chance (section 3.4), to 0.01 | only while the hold eases | the planner | the aim the selectors compared with on that turn |
| `r` | the route that chose the question: `draw` (the ordinary draw), `open` (a unit's first question), `again`, `duel`, `findx`, `exam`, `comeback`, `custom` | always | `quiz.js` `planPhoto` | only `draw` carries shadows; the other routes are counted apart |
| `pp` | the planning predicted chance of the served question: the full prediction, format offset included, for the photos and format planned, to 0.01 | always | the planner (section 3.5) | the served question's own chance (decision 3, item 2) |
| `pd` | the served predicted chance: the same, as the scorer saw the question shown (a hint opened, a view failed, the choices drawn), to 0.01 | when the answer is scored | `quiz.js` `recordAnswer`, from the scorer's `e` and its offset `o` | calibration (section 6, M0); `pd − pp` shows what changed between plan and screen |
| `wa` | an Again's waiting age: answers since its mix-up was queued | route `again` only | `planPhoto` (the queue entry's `at`) | whether out-of-reach pairs come back, and how late |
| `sa` | selector A's shadow choice: `[unit, predicted chance]` | route `draw`, shadow on | section 3.3 | the comparison (section 6, M1) |
| `sb` | selector B's shadow choice after its lottery: `[unit, predicted chance]` | route `draw`, shadow on | section 3.3 | the comparison |
| `fb` | why B could not bracket: `one` (one side of the band only), `near` (none in the band: the closest), `hard` (all below the band: the likeliest), `easy` (all above: the least likely), `gap` (only extremes on both sides: the safer) | route `draw`, when B fell back | section 3.3 | B's cost (section 6, G1) |
| `pl` | the pool's stamp: 8 characters of a hash of the sorted ids of the units the ordinary draw may choose from, after the player's settings (the units in play, `app.js` `poolCalc`, with the levels `bonusSet` adds) | route `draw` | the planner, once per state version | G2 counts only stretches with one stamp, so a unit taken out by the player's settings is never read as one a selector neglected |

- **Three keys beyond decision 5's list: `sa`, `sb` and `pl`** [inference]. Decision 3 chooses by measurement between
  the two shadow selectors; without their choices in the log nothing can be measured. Each is two values, the unit and
  its predicted chance. `pl` lets the coverage guardrail (G2) tell a pool the player changed from a unit a selector left
  out. Section 7 puts them to Pierre in the exact list, so the scope stays his (REE-353).
- **Left out of study B's record** (trimmed): the counts on each side of the band, the candidate range, the finalists'
  summary, the mixing probability, the chance floor and the score definition. No measure of section 6 reads them, and
  the chance floor and format are already in Mode and Scoring [code: docs/spec/answer.md].
- **Already in the log, so not repeated**: the served unit, photos, choices and format (Genus shown, Photos, Offered,
  Mode), and the scoring inputs (Scoring) [code: docs/spec/answer.md "The fields"]. The mix-ups that queue an Again are
  rows answered wrong with Answered set, so a pair that never comes back shows as a mix-up with no later Again on it
  [inference]; no waiting-pair count is needed.
- **Size** [inference]: about 115 characters on a coral answer, about 175 with the long ids REE-311 plans (33
  characters each). The sheet caps the object at 400 characters and writes nothing when it fails its check (section 4.3).

### 2.2 Where it lives

| Place | Fits? |
| --- | --- |
| **Scoring** (`sc`) | No: the replay reads it (`Code.gs` `rowOf_`, `core.js` `logRow`), so a selection field there would sit inside what rule D5 guards [code] |
| **Offered** (`of`) | No: it lists the stimuli shown, with their roles; the shadow choices were never shown [code: docs/spec/answer.md "Offered"] |
| **Context** (`cx`), as a nested key `s` | Yes. Context is "what produced the answer"; no reader takes it (the readers stop before it, `Code.gs` `READ_W`). REE-362's plan puts its group id and study B's prior there for the same reason, with no new column (docs/reviews/2026-12-01-compound-formats-plan.md, P2) [code] |
| **A new column "Selection"**, at the end after Offered | Yes. It keeps Context to versions and ids, and shows the record apart to whoever opens the tab. A new column only ever goes at the end (`Code.gs` `LOG`) and is past `READ_W`, so no reader takes it either [code] |

Both workable places give the replay the same thing: nothing (section 4.2). The choice is Pierre's (section 7). The
recommendation is Context [inference]: no column change, one place for per-answer data that is logged only, as REE-362
already does. Either way the entry key on the device is `sl` and its gate is the same (section 4.3).

## 3. The shadow selectors, computed at a bounded cost

### 3.1 When

On the ordinary draw only (route `draw`) of the main photo quiz, once per planned question, inside `quiz.js`
`planPhoto`, after the served question is chosen and before it is shown [inference]. The exam, the comeback, a unit's
first question and the contrast routes are obligations both studies keep outside the selection [decided: comparison §1
"Design"; REE-373 for the Again]. They get `r`, `pp`, `pd` and `wa`, and no shadow. The custom quiz is left for later;
study B starts with the ordinary quiz too.

### 3.2 The offers, the same for both selectors

1. **The shortlist.** Up to `SHADOW_K` = 6 [starting value] units of the pool the draw itself drew from (the list
   `planPhoto` passes to `nextTarget`), drawn without replacement with a chance proportional to REE-373's reach
   (`model.js` `reachOf`, the photo draw's own curve) after the rank share (`shareW`), so a subject with several ranks
   keeps its share [code: branch `claude/ree-373-reach`]. Units on an exam's turn (`examOn`) are left out. The served
   unit is always added. The draw already computed every unit's reach in `weighted` (it reads `drawPhotos` once per
   loop); the build keeps those values instead of computing them again.
2. **Offers per unit.** Up to 4 [starting value] complete questions per unit: its easiest question (`drawPhotos` `lo`,
   from REE-373), its hardest (`hi`, the same rule the other way), and 2 observations drawn at random. Each is an
   observation as a question shows it, in the format the schedule gives the unit at its ability (as `reachOf`: 2
   plausible choices while fewer than 2 traps, else 4; all views). The view gets one list per unit of each observation's
   question difficulty, built once per data version beside `lo`, so a random pick is one index [inference].
3. **The served question** is one of the offers, its chance by the same offer predictor as the others (3.5), not its
   `pp`, so every offer the selectors compare is predicted one way.

So both selectors choose among at most 7 units × 4 offers + 1 = 29 offers.

### 3.3 The two selectors

Each offer has a predicted chance p (3.5). Both selectors read the same aim T' (3.4).

- **A, study A's soft reach weight** [adapted from study A §8.1]. Each offer weighs the photo draw's targeting weight
  `exp(−z²/2)`, z its distance from the photo target for T' over its width (`calSd`), on both sides. A unit weighs the
  best of its offers × the lift for units with few answers, study A's starting form `1 + 1/√(1 + m)`, × 0.1 if asked in
  the last 4 (as `weight`). A unit is drawn by that weight, then its offer by its own weight. `sa` = that offer's unit
  and p.
- **"The last 4" is read before the served choice.** `model.js` `nextTarget` appends the unit it draws to `lastQs` at
  once [code], so a shadow run after it would hold the served unit back as if asked just before. `planPhoto` copies
  `lastQs` before the served choice and both selectors read that copy: the served unit is held back only if it was
  already among the last 4 questions [inference].
- **B, study B's bracket** [adapted from study B section 3, items 3 and 4]. The band is [T − 0.10, T + 0.10]. Among the offers in the
  band, one below T' (pL) and one at or above it (pH) are drawn, each by the same lift as A, ties at random. H is taken
  with chance (T' − pL)/(pH − pL), else L, so the expected chance is T'. Fallbacks, from study B section 3, item 4: one side only,
  the offer on it closest to T' (`one`); none in the band, the closest (`near`); all below, the likeliest (`hard`); all
  above, the least likely (`easy`); extremes on both sides, never paired, the safer one (`gap`). `sb` = the choice,
  `fb` = the fallback.
- **B's fallbacks are an upper bound** [inference]. Study B widens its search before falling back; the shadow samples a
  bounded set and does not. So `near`, `hard` and `easy` here mean "none among the offers sampled", not "none legal".
  Section 6 reads them so.

### 3.4 The aim both selectors read

T' is T while the hold is off. While it eases, T' is T moved up on log-odds by the hold's ease (`model.js` `holdEase`,
in logits), clamped to T + 0.10: study B's starting rule (section 3, item 6) [adapted]. The same T' for both selectors keeps them
differing only in how they choose. Once REE-376 ships, the hold sums the full prediction; `ta` records T' whichever way
the hold is fed, and `v` tells the eras apart.

### 3.5 The predicted chance, checked for the served question

- **One function** [inference]: the full prediction `g + (1 − g)·R·σ(S·(θ − d − m − c + o))`, format offset `o`
  included, the scorer's own terms (core.js `scoreAnswer`; study B section 3, item 2). REE-376 needs the same function
  for the hold. The build reuses the one REE-376 adds; if it adds none, it lives in `core/ability.js` beside the scorer,
  so the device and the sheet share it (rule S1).
- **The served question (`pp`)** takes every term [inference: the plan holds its photos, format and choices]: its photos, the photo memory, the mix-up cost of the choices drawn,
  the recall. `pd` is the same quantity from the scorer at the answer (`e` with `o`); a test holds `pp = pd` when nothing
  changed between plan and screen.
- **The offer predictor** is the same function with the personal mix-up term c set to 0: a candidate has no choices
  drawn, and the mix-up cost depends on them (`quiz.js` `confTerm`, which `recordAnswer` adds to the served question)
  [code]. Each offer takes its photo's difficulty and width, the photo memory (one lookup in the seen-photo map
  `photoSet` reads), its format's guess rate and offset. Every offer, the served one included, is predicted this way, so
  A and B compare like with like [inference].
- **Both predictors are validated** (section 6, M0). The offer predictor of a served question is its full prediction
  with Scoring's `c` set to 0: the logged row holds every other term (Ability, Mode's plausible choices, Scoring's `d`,
  `f`, `o`, `r`), as study A §13 rebuilt it [code]. So no field is added for it.
- **"Checked" means measured, now.** In shadow, `pp` is computed and logged for every served question; no question is
  refused for it, since the game keeps serving today's choice [decided: REE-377 "Outcome"]. Study B's review asks that
  "the release decision turn on the predicted chance of the question actually served" [cited: the review's
  recommendation]: section 6 reads it so.

### 3.6 Pure, and within the answer cost

- **Pure** [inference, to be tested]: the shadow reads only views already filled for the draw (`drawPhotos` of units
  the draw just weighed) and the player's state. It writes nothing: no seen mark, no `lastQs`, no queue, no stored key.
  It draws its random numbers from a generator of its own, seeded from the answer count and the served unit, never from
  `Math.random`. So the served sequence on a seed is the same with the shadow on or off, and the answer cost stays
  repeatable (REE-281's seeded `Math.random`).
- **Cost** [inference, measured by CI in the build]: at most 29 predictions of a few named calls each, two weighted picks
  and the shortlist draw over reach values already computed. About 150 to 300 named calls on an ordinary answer. The
  heaviest answer measured on any state is 79,005 calls (fish:3000, signed in) and the corals' 18,142 or less
  [measured: REE-265 comments of 2026-12-01, #1680, #1683], against REE-265's line of no answer over 100,000 calls.
  The added work does not grow with the history or the number of photos: no pass over a unit's photos, which is
  `photoSet`'s cost on a fish family.
- **The rule for the build**: `tools/answercost.js` in CI passes every ceiling of `tools/answercost-budget.json` as it
  stands; no ceiling is raised. If one fails, `SHADOW_K` comes down first. The record adds about 115 characters to each
  queued answer, so the storage ceilings (`setChars`, `getChars`) are held too.
- **Switch**: `SHADOW` (`model.js`), 0 turns the shadow off; the record then keeps `v`, `t`, `ta`, `r`, `pp`, `pd`,
  `wa`.

## 4. One engine, the sheet's replay and the gates

### 4.1 One engine (rule S1)

The shadow reads quantities every subject has: abilities, `drawPhotos`, the aim, the format offsets (0 where the sheet
rates none, `pfmt`), the rank share. It names no subject. The fish's single view and ranks, and the sea slugs, go
through the same functions. Declared difference: none. Its tests run on all three subjects, as REE-373's
`tests/drawview.test.js` does on its branch [code: branch].

### 4.2 The replay ignores the record (rules D3, D5, D9)

- The sheet's readers take the Answers tab only up to Content version (`Code.gs` `READ_W` = the Context's index), so
  neither Context nor a column after it reaches the replay, the statistics or the boards [code].
- On the device, `core.js` `logRow` reads the entry's scoring keys; it must not read `sl`. The build adds the test
  docs/spec/answer.md's contract already uses for `cx` and `of`: the replay of an entry with and without `sl` gives the
  same records (`tests/answercontract.test.js`) [code].
- Scoring is untouched, so **no rules version** (rule D5) [inference, as for Context and Offered: decision record
  2026-11-27]. The hold (`hold_`, `holdSync`) does not read the record; REE-376 changes its input on its own.

### 4.3 The version gates (rules D3, D4)

- **The sheet**: the record's check `selRec` in `core/rules.js` (each key checked; the whole object dropped when one
  fails or it passes 400 characters; never a refused answer), built into `core.js` and its copy in `Code.gs`
  (`tools/sync_core.py --fix`). Then `context_` adds it as `s`, or a new `selection_` writes the new column, by Pierre's
  answer. One changes file; `VERSION` assigned at merge (rule D3).
- **The app**: the entry key `sl` is sent only once the script says v >= `SL_SHEET` (main's `VERSION` + 1, set at
  merge), through `LOG_GATES`, like `cx` and `of` (rule D4). Below it the copy sent leaves `sl` out and the queue keeps
  it.
- **The record format** `ANS_FMT` goes up by one, with its line in docs/spec/answer.md "Record formats". REE-362's P2
  raises it too: whichever merges second takes the next number. The reading counts only rows whose Context `v` is at
  least `SL_SHEET`, so a missing `sl` there means an older app, never a dropped record [inference].
- **The policy version** `SEL_V` is the device's and needs no gate.
- **Players' data** (rule D7): the record lives in the Answers rows, which delete, merge and archive already handle; no
  new store. Tests use the in-memory sheet `tests/gas.js` (rule D1).

## 5. Build steps and lanes (rule W27)

| Step | What | Files (W27 lane) | Waits for |
| --- | --- | --- | --- |
| 0 | REE-373 merged (`reachOf`, `drawPhotos` `lo`), then REE-376 (the full prediction, the hold) | `model.js`, `quiz.js`, `Code.gs` | their own PRs |
| 1 | **The shadow on the device.** `hi` and the per-observation list in `drawPhotos`; the shortlist, the offers, selectors A and B on a copy of `lastQs` taken before the served choice, the offer predictor and the full prediction for `pp`; the pool stamp `pl`; `SEL_V`, `SHADOW`; the record built and put in the answer's entry as `sl` (sent untrimmed to today's script, which drops a key it does not know: nothing logged yet). docs/LEARNING.md section "Selection in shadow" (rule W19). Tests: purity (same served sequence and same state on a seed, shadow on and off); the bracket's expected chance equals T'; each fallback; A's weights; the served unit not held back by its own draw; `pp = pd` when nothing changes; the offer predictor of a served question equal to its rebuild from the logged row; `pl` moving when a setting changes the pool and only then; all three subjects. Checks: regression only (rule L11: the served questions do not change, so no mechanics simulation), the answer cost in CI | `model.js`, `quiz.js` | step 0 |
| 2 | **The record in the log.** `selRec`, `SL_SHEET` in `LOG_GATES`, `ANS_FMT` + 1, Context `s` or the new column; the changes file; docs/spec/answer.md and docs/spec/sync.md "The Answers tab"; a decision record. Tests: `tests/answercontract.test.js` (replay unchanged with `sl`; a bad record written blank), the gate test, `tests/gas.js` | `core/rules.js`, `core.js`, `Code.gs` | Pierre's answer (section 7); REE-362's P2 if open on the same files |
| 3 | **The Data issue** with the reading of section 6 declared, opened when step 2 merges (rule L11) | Linear | step 2 |
| 4 | **The reading** at its gate, then Pierre chooses | none | step 3's gate |

- Steps 1 and 2 share no sensitive file, so they can be open together; step 2 can wait with `needs-pierre` without
  holding step 1 (rule W27). Either can merge first: if step 1 does, today's script drops `sl` (nothing is logged until
  step 2); if step 2 does, nothing builds `sl` yet.
- If REE-376 adds no shared prediction function, step 1 adds it in `core/ability.js`; steps 1 and 2 then share
  `core.js` and go one after the other.
- `sync.js` is not touched [inference]: the gate lives in `core.js` `logOut`, which every send already goes through.

## 6. The reading (rule L12)

**What it decides.** Whether study A's soft form keeps the chosen questions inside the band almost as well as study B's
bracket. If it does, the simpler continuous form is enough; if not, the bracket earns its new constant. That is the open
point the comparison leaves to measurement (its section 4, decision 3: «it decides by measurement which tail the soft form lets through»).

**The gate** [starting value: rule L11's default, REE-304's form]: about 1,500 answers on route `draw` with both `sa`
and `sb` and Context `v` ≥ `SL_SHEET`, from at least 5 players with at least 100 each, all under one `v`. Corals first;
fish and sea slugs are read apart, and decided only when each reaches the gate alone.

**The unit is the player** (rules L11, L12): each measure per player, then the median across players.

- **M0, the precondition: is the prediction calibrated where the selectors differ?** Two predictors, each on every
  served question against Right, in five bands (under 0.65, 0.65–0.75, 0.75–0.85, 0.85–0.95, over 0.95), with each
  player's right − predicted and the log-loss: the full prediction `pd`, and the offer predictor the selectors use
  (section 3.5: `pd`'s terms with Scoring's `c` at 0), the bands of the latter being the ones that count for the
  comparison. A band of the offer predictor that holds 10% or more of either selector's choices must be validated: at
  least 100 served questions in it (pooled), missing by 0.10 or less. If such a band has fewer than 100 served
  questions, or misses by more, the predictions the A/B comparison rests on are not checked there, and the comparison
  (M1, M2 and the decision rule below) says "the measure cannot tell" [starting values].
- **M1, the primary: the tail share.** For each player, the share of `draw` turns where the selector's choice has a
  predicted chance outside [T − 0.10, T + 0.10]: for A (`sa`), for B (`sb`), and for the served question (`pp`). The
  paired difference A − B per player, tested one-sided with a sign-flip test across players [method: rule L11 "Real
  data"]. With 5 players the smallest p is 1/32, so a call needs every player to agree.
- **M2, the gap**: each selector's mean predicted chance minus T', per player. B is built to land on T' when it
  brackets; A's gap shows whether its soft form drifts.
- **G1, B's cost**: the share of B's turns with `fb`, by reason (an upper bound: section 3.3).
- **G2, coverage**: per player, within each stretch of at least 200 consecutive `draw` turns that share one pool
  stamp `pl` (the player's settings did not change the pool), the units one selector or the served draw chose at least
  once that the other selector never chose (study A §11's threshold) [starting value]. A stretch shorter than 200 turns
  is not read. Units no one chose are not visible in the log and are not counted [inference].
- **Described, not decided on**: the served tail share (today's draw, or REE-373's); how often `sa`, `sb` and the
  served unit agree; `pd − pp`; the Agains' waiting age `wa` and the mix-ups never asked again; the turns with `ta`.

**The decision rule, declared before reading** [starting values, for the Data issue; Pierre can change them]. It
applies only when M0 validates every band the selectors use (10% or more of either's choices); otherwise the result is
"the measure cannot tell":

- **A is enough** when the median of A − B is 0.05 or less, and A's gap (M2) is within ±0.03 for most players.
- **B** when the median of A − B is over 0.05 with the sign-flip test at p ≤ 0.05, and B's guardrails hold: `fb` on 20%
  or fewer of its turns (G1, median player), and no unit left out by B under G2 that A does not leave out.
- **Otherwise "the measure cannot tell"**, said so; Pierre chooses on the logic.

**What it cannot tell** [inference; rule L12]. Neither selector is served, so no realised success, learning or
motivation under A or B is observed. The comparison is on predicted chances, valid only where M0 holds. Once Pierre
chooses, the chosen selector serves behind its switch, and a second reading on the real success against the aim
follows; that one is not designed here.

## 7. The question for Pierre

**Where does the selection record live, with exactly these keys?** (AGENTS.md "Always ask first": sheet column changes.)

The keys, inside one JSON object: `v` policy version; `t` target; `ta` temporary aim; `r` route; `pp` planning predicted
chance; `pd` served predicted chance; `wa` an Again's waiting age; `sa` selector A's shadow choice (unit, chance); `sb`
selector B's shadow choice (unit, chance); `fb` B's fallback reason; `pl` the pool's stamp. Eight come from decision 5;
`sa` and `sb` are added because decision 3's measurement reads them, `pl` because the coverage guardrail does
(section 2.1).

- **(a) In the Context column**, as a key `s`. No new column, as REE-362 does for its group id. **Recommended.**
- **(b) In a new column "Selection"**, at the end of the Answers tab, after Offered.
- **(c) Either, without `sa`, `sb` and `pl`.** Then decision 3 cannot be measured on the log (section 6 needs them).

Until he answers, step 1 (the device) can be built; step 2 (the sheet) waits.

## 8. What was read, and what was not checked

- **Read**: Linear REE-377 (no comments), REE-374 (description and all comments, the 07:28 decisions included),
  REE-373 (the two latest comments), REE-376, REE-265 (comments with the 100,000-call measures); AGENTS.md;
  docs/rules/sheet.md (D1–D9), docs/rules/learning.md (L11–L12), docs/rules/ship.md (W11, W18, W19, W27);
  docs/spec/answer.md; docs/decisions/2026-11-27-answers-context-offered-columns.md; study A
  (2026-12-02-question-selection-study-fable.md, sections 1, 3, 8–13); the compound-formats plan's P2; study B, study B's
  review of study A and the comparison (Google Docs, in full).
- **Code**: `model.js` (`aimP`, `aimOff`, `formatAt`, `holdEase`, `holdNext`, `drawW`, `weight`), `core/rules.js`
  (`LOG_GATES`, `ANS_FMT`, `ctxRec`, `offerRec`), `core/ability.js` (`scoreAnswer`, `scoreRec`), `Code.gs` (`LOG`,
  `READ_W`, `context_`, `offered_`), `tools/answercost.js` and its budget, at `2a7f58a7`; REE-373's diff of `model.js`
  and `quiz.js` on its branch.
- **Not checked**: the cost figures of section 3.6 are arithmetic, not a run; the shadow's purity is a design property
  to be tested in step 1; how often B falls back on real pools, and the sizes of `SHADOW_K` and the offers per unit, are
  unknown until step 1 runs on the simulated players and the log fills. Whether REE-376 adds a shared prediction function
  is not known yet.
