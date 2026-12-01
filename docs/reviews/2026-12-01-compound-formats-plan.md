# Compound formats in the main quiz: the build plan (2026-12-01)

Build plan (docs only, REE-362, REE-7) for bringing five Lab games into the main quiz: Same or different?, Odd one out,
the Matrix, Down the tree and Life stages matched. It uses **only what is decided**. Pierre answered the last open
decisions of the comparison at 19:49, so nothing of REE-362 is left to him (section 8). This plan decides nothing;
each PR below cites its source again.

**Labels.** [Pierre, date]: his dated words. [rule X]: a standing rule. [code]: read on `origin/main` at `63a68fd2`
today. [study A], [study B], [comparison]: the two blind studies and their comparison (Drive Reef_ID, links in section
10; A = Fable, B = Astra, key of 2026-12-01 14:47 on REE-362). [inference]: this plan's own reasoning.

**Read:** REE-362's description and all ten of its comments (to the one of 19:49), REE-7's description and its
"Comments, summarised", the three Drive documents, AGENTS.md, CONTRIBUTING.md, rules L2, L11, L12, D3-D5, W3, W27, S1, U13, docs/LEARNING.md
"Per-format offsets", docs/spec/answer.md, and the code named below. **Not read:** the real answer log (this plan reads
none; section 6 says who reads it and when), REE-55's comments (cited only through study A and the comparison).

## 1. What is decided

The plan numbers these decisions 1-13 and cites them so below; the comparison's own numbers are named "the comparison's
decision N".

| # | Decision | Source |
| --- | --- | --- |
| 1 | Same or different?, Odd one out and Life stages (no name given): only the pair is credited; a unit's naming credit only if the real log later shows it helps; Odd one out's target unit then does not change scoring | Pierre, 2026-12-01 15:47, «ok» to the comparison's (c) (REE-362 comment; docs/ANSWERS.md) |
| 2 | No name given, no false alarm, in every format, present and future | rule L2 as clarified in #1678 (integrator's call, 2026-12-01 15:49, applying L2's own definition) |
| 3 | Matrix: a per-link weight below 1, about 0.74, as a starting value | Pierre, 2026-12-01 15:47, «ok» |
| 4 | One Answers row per response, with a group id shared by the round | Pierre, 2026-12-01 19:43: «une ligne par réponse avec une identification de groupe commun à la partie» |
| 5 | A separate observe-only route that moves nothing in progress, exams, marks, runs, false-alarm counts or variant groups; one week at most after a format goes live; then compare predicted and real success and let the format count, even roughly calibrated | Pierre, 2026-12-01 19:43: «Au maximum, on se donne une semaine», «quitte à les mettre […] en circulation, même pas très bien calibré»; the integrator's reading in the REE-362 comment of 19:43 |
| 6 | Life stages through the engine's ordinary difficulty targeting (its computed difficulty against the player's level), at most a permissive starting gate, observe-only first like the others | Pierre, 2026-12-01 19:43: «il ne faut pas que ça soit des seuils qui soient quand même trop contraignants»; the integrator's reading of 19:43 |
| 7 | The Lab pairs drawn through `quiz.js` `duelPick`, no fallback to unrelated units | #1676, docs/decisions/2026-12-01-lab-duels-favour-confusions.md (Pierre, 2026-11-30 11:16-11:18) |
| 8 | Matrix: four links, then one verdict | #1677, docs/decisions/2026-11-30-matrix-four-links.md |
| 9 | Graduation (rule U13): Same or different? and Odd one out on condition they favour what players confuse (met by 7); the Matrix once the verdict waits for the four links (met by 8); Life stages late. **The Fish ID Key is not graduated** | Pierre, 2026-11-30 11:16-11:22, REE-7 "Comments, summarised" |
| 10 | Share of the quiz: 5% per format, a 30% cap, as starting values | Pierre, 2026-12-01 19:49: «ok pour l'instant, 5% par mode, un plafond à 30% comme valeur de départ» |
| 11 | The prior: study A's product over the photos decides; study B's role-weighted mean is computed and logged beside it; the observation week compares them; every value stays a starting value | Pierre, 2026-12-01 19:49: «on applique la méthode de Fable, mais on calcule et on enregistre aussi celle d'Astra, et comme ça on verra à l'observation en réalité ce que ça va donner» |
| 12 | Starting values (the comparison's decision 10): approved as starting values, each labelled so, with the real-log reading declared in a Data issue: the Matrix forced-miss half, the Life stages gate's threshold, study B's −ln 2 and role halves (for the logged form), the shares | Pierre, 2026-12-01 19:49, «je suis d'accord avec ta recommandation» (the comparison's decisions 6 and 10 together) |
| 13 | Down the tree graduates (rule U13) with study B's levels: depth and name form chosen by the engine, each step weighing at most 1/depth; one Answers row per step; the observe-only week like the others | Pierre, 2026-12-01 19:49: «pour down the tree, je vais suivre ta recommandation»; the integrator's reading in the REE-362 comment of 19:49 |

His longer-term view of 19:49 is a view, not a rule, and this plan builds nothing from it: «à terme, il faudra que la
diversité soit plus importante que ça. Ce que tu appelles les questions normales, c'est juste un mode de jeu parmi
d'autres […] il y a des modes de jeu qui sont plus faciles que d'autres et donc qui arriveront plus rapidement au début
que d'autres modes de jeu potentiellement plus difficiles et qui arriveront plus tard.»

**A reading to confirm (the integrator's, not Pierre's).** "Un plafond à 30%" answered the comparison's decision 9,
which quoted study A's cap of 0.30 on the slot's chance (about 23% of questions with the spacing). The plan reads the
cap as that chance, 0.30. With the duel (0.10), Find the X (0.05) and five formats at 0.05 the slot would sum to 0.40,
so the cap binds: the plan scales the new formats' chances down by one factor whenever those eligible for a question
sum past it [inference; easy to correct].

Decision 1's wording, as the comparison's comment on REE-362 put the option he accepted: "the pair results feeding only
that format's draw". The plan applies it so: a format's pair counters steer that format's own draw; the ordinary named
confusions keep seeding every format [comparison, decision 1]. Whether the «ok» covered that second line is the
integrator's to confirm, not a question for Pierre: the ledger entry of 15:47 quotes only the first [inference].

## 2. What the code does today, and why a new route is needed

- **No game logs anything.** `proto/samediff.js`, `oddone.js`, `matrixgame.js`, `lifestages.js` record nothing; their
  pairs come from `duelPick` since #1676 [code].
- **Mode tokens.** `core/elo.js` `fmtOf` reads `|d`, `|f`, `|x`, then `nch === 2` → `again`, then `|kN` with a single
  digit: a `|k5` row reads as `k4`, and a two-unit Same or different? row as `again` [code; comparison §2.11].
  `guessOf` reads `|kN` only at the end of the mode [code].
- **Right is coerced.** `core/ability.js` `scoreStep`: `ok = !!q.ok`, so 0.5 counts as right; `Code.gs` `rowOf_` writes
  `Number(r[4]) ? 1 : 0` [code; comparison §2.11].
- **"Counts only" is not "observe only".** A row with no scoring record and no logged `e` and `th` is not
  replayable (`core/replay.js` line 258), so its ability and bar steps are skipped, but `scoreStep` still adds the
  offers and the mix-up (with `faAdd`, the false-alarm counters, unless `fx`), the unit's right/wrong counts, its run
  (`streak`), its recent results (`s.h`, `P[LEVEL].h`), and each photo of the row as shown and, when right, as
  recognised (`ps`). The replay then sets `lx` on a miss (ends an exam in course) and `lm` when the bar is under the keep
  rule (takes a learned mark away), on the unit shown and on a unit given (`core/replay.js` lines 301-307). A photo counted
  right clears its variant group for the mastery exam (`core/tree.js` `varLeftOf` reads `ps[f][1] > 0`; rule L9) [code;
  comparison §2.10]. On the device, `quiz.js` `recordAnswer` also calls `varRight`, deletes `s.ex` on a miss, sets
  `s.du` and drops the planned questions on a miss (`dropPlans`) [code].
- **The sheet's fold** (`Code.gs` `statsStep_`) counts every row's pair in the pooled confusion (`confAdd`), its format
  point (`fmtPoint`), its photos' difficulty, memory and time terms, its unit offset and the player's sheet rating, and
  reads every photo of a row as the unit shown's [code; comparison §2.11].

So decision 5 needs a route of its own, not the "counts only" rows study A proposed [comparison, decision 8].

## 3. The PR sequence

**Lanes (rule W27).** Sensitive files: `tools/sync/Code.gs`, `core.js` and `core/*.js`, `sync.js`, `model.js`. Any
change to `core/*.js` is also a change to `Code.gs`, which embeds `core.js` (`tools/sync_core.py --check`), so each
core PR carries a sheet changes file (rule D3) [code]. **Now:** REE-256 step 6a (the sea slugs to the new ids, with the
`SHEET_FLOOR` change) holds these lanes, with REE-256 steps 6b-12 queued in the same files (STATUS "Next" 4-5; no PR
open for them at `63a68fd2`, only #1660) [STATUS; `gh api` pulls]. Every sensitive PR below waits for the integrator's
slot: the integrator orders them against REE-256, never two open at once. The non-sensitive lane (`quiz.js`, `app.js`,
the CSS, `analysis.js`, `proto/`, tests, docs) can run beside it, but every format PR below also needs a gate in
`core/rules.js`, so it joins the sensitive lane [code; inference].

| PR | Lane | Files (main ones) | Depends on | Players see |
| --- | --- | --- | --- | --- |
| P0 (this one) | docs | this plan, docs/ANSWERS.md, docs/reviews/README.md | none | no |
| P1 Build-now guards | sensitive | `core/elo.js`, `core/ability.js`, a new pure prior function in `core/` (unused), `core.js`, `Code.gs` copy, `analysis.js` `FORMATS`, a `tools/sync/changes/` file | REE-256's slot | no |
| P2 Record format 2: the group id | sensitive | `core/rules.js` (`ANS_FMT` 2, `ctxRec`), `Code.gs` (logs and keeps the keys), `sync.js` (a group queued and sent whole), docs/spec/answer.md | P1 | no |
| P3 The observe-only route | sensitive | `core/replay.js`, `core/ability.js` (no call), `Code.gs` `statsStep_` and `rplMake_`, `quiz.js` `recordAnswer` (an observe path), a decision record | P2 | no |
| P4 Same or different? and Odd one out in the quiz, observe-only | sensitive (gate) | `quiz.js` `planPhoto` (the contrast slot), the two screens, `core/rules.js` gate, CSS | P3, live | yes |
| P5 Matrix in the quiz, observe-only | sensitive (gate) | `quiz.js` planner and screen (the Lab's four-link board of #1677), `core/rules.js` gate, CSS | P4 | yes |
| P6 Down the tree in the quiz, observe-only | sensitive (gate) | `quiz.js` planner and screen (the Lab's walk, `proto/downtree.js` `dtSteps`, `dtChoices`), the level choice, `core/rules.js` gate | P5 | yes |
| P7 Life stages in the quiz, observe-only | sensitive | `model.js` (`photoSet` aim for several photos), `quiz.js`, `core/rules.js` gate | P6 | yes |
| P8-P11 Each format counts | sensitive | `core/ability.js` (pair-only path; Matrix and tree step weights), `core/replay.js`, `core.js` `RVS`, `FISH_RVS`, `SEASLUG_RVS` (rule D5), `Code.gs`, LEARNING.md | its week (section 6) | yes |

P8 counts Same or different? and Odd one out (their weeks start together), P9 the Matrix, P10 Down the tree, P11 Life
stages. The order of P4-P7 follows the graduation words (Life stages "late") and study A's order (the shapes nearest
Find the X first, then the Matrix, then Down the tree, Life stages last) [Pierre, 2026-11-30; study A §7]; it is the
integrator's to change. The Fish ID Key gets no PR: not graduated (rule U13).

A PR whose Codex findings keep coming back on one part (the group checks are the likeliest) cuts that part into a short
design note and restarts it (rule W27) [inference on rule W27].

### P1: build-now guards (no decision needed)

The comparison's list "Buildable now, needing no decision", minus the Lab draw already done in #1676 [comparison §5].

- **Mode tokens read before `|kN` and the choice count**, in `fmtOf`, `guessOf` and the admin's `analysis.js`
  `FORMATS` (which `tests/analysis.test.js` checks against `fmtOf`), one token per format and one observe marker.
  Their names are the build's (examples: `|sd`, `|oo`, `|mx`, `|ls`, `|o`); none may collide with a suffix already
  logged (`|s`, `|sc`, `|so`, `|c`, `|h`, `|t`, `|x`, `|d`, `|f`) [code: `quiz.js` mode build; inference].
- **A guard against a non-boolean Right**: the scorer and the answer contract accept `true`, `false`, 1 and 0 (what the
  sheet writes back) and refuse anything else, so partial credit can never pass through Right silently [comparison
  §2.11; code].
- **A pure prior function** computing both forms, unused by the game until P4: study A's product
  P = g + (1 − g) × s₁ × … × sₙ, which decides, and study B's role-weighted margin P = 1/k + (1 − 1/k) σ(M − C + F)
  (role halves, F = −ln 2 for Life stages), logged beside it [decision 11; study A §4; study B].

Tests (`tests/` with the guards, rule W12):
- a `|k5` row is `k5` (or its format's token), never `k4`; a Same or different? row with two units is never `again`;
  each new token's `fmtPoint` lands under its own key, never `k4`, `k2` or `again`;
- every mode string of the existing fixtures (`tests/anslog.js`) keeps its format and its guess rate (no existing row
  moves);
- `scoreAnswer` with `ok: 0.5` throws and leaves `P` unchanged (`faDrop` path); the contract refuses a Right of 0.5;
- the prior function at every photo at s = 0.80 gives the comparison's figures: product 0.82, 0.56, 0.61; role margin
  0.90, 0.85, 0.78 for Same or different?, Odd one out, Life stages; it stays within [g, 1] and rises with each s
  [comparison §2.2 table];
- the whole existing log fixture replays to the same state (the regression question, rule L11).

Sheet: `Code.gs` changes only through the `core.js` copy; changes file, no gate (no row uses a token yet: the old script
handles everything as it is, rule D4). Rules version: none, no existing answer's effect changes (rule D5) [inference;
the test above proves it].

### P2: record format 2, the group id

- **Context keys** (docs/spec/answer.md "Context"), record format `f` 1 → 2 with its line in "Record formats": the
  group id, the response's place in the group, the group's expected size, and study B's prior (Expected holds study
  A's) so the week's reading can compare the two [decisions 4 and 11]. The key names are the build's.
- **What the sheet stores for a group id**: the Context column's JSON, validated by `ctxRec` like the other keys (a
  short id of letters, digits, `_`, `-`; the place and size whole numbers); no new column (a column change is Pierre's,
  AGENTS.md "Always ask first") [code: docs/spec/answer.md; AGENTS.md]. A natural group id is the first row's answer id,
  which is already unique and made on the device [inference].
- **Group checks** (the comparison's for decision 7): expected size, unique places, one commit (the device sends a
  group's rows together and keeps them queued together, `sync.js`), scored at most once as a whole [comparison §2.5,
  decision 7]. Each answer id stays its own; `onceById_` keeps deduplicating by row [code].

Tests: a record-format-2 Context passes `ctxRec` and an ill-formed key is dropped as today; a group's rows logged in one
send; an offline resend of a group logs each id once and leaves the group whole; a group with a missing row, a repeated
place or rows from two commits is flagged by the reader the week uses (section 6) and never counted (P8-P11). Sheet: a
changes file; the app writes format-2 keys only from that script version (a gate, rule D4: main's `VERSION` + 1 in this
PR, set at merge by `tools/sheet_version.py --assign`, rule D3). Rules version: none.

### P3: the observe-only route

A row carries the observe marker in its mode; its meaning is read from the row, never from a date, so it stays
observe-only for good once the format counts (study A's "the rows of phase 1 stay counts only for good, so no replay is
ambiguous", applied to the new route) [study A §7; inference].

- **On the device** (`quiz.js` `recordAnswer`): the row is logged with Expected (the prior) and its Offered, its Context
  group keys, no scoring record, no ability; no `scoreAnswer` call, no `varRight`, no `s.ex` change, no `mxKept`, no
  `s.du`, no `dropPlans`, nothing written to `P` [code: the calls listed in section 2].
- **In the replay** (`core/replay.js` `replayProgress`, the sheet's `rplMake_` through the embedded copy): an observe row
  is passed over before `scoreAnswer`, `lx`, `lm` and the variant table.
- **In the sheet's fold** (`Code.gs` `statsStep_`): an observe row adds only its format point under its own token; no
  `confAdd`, no photo difficulty, memory or time term, no unit offset, no player rating.

**The proof (the comparison's finding as tests).** One fixture per subject holds: a unit with an exam in course, a
unit learned with its bar just above the keep rule, a run, recent results, a unit an observe row names wrongly (a Matrix
link), a pair offered, and a Life stages species whose juvenile photo an observe row shows right while its juvenile
variant group is still left. Replaying the log with the observe rows interleaved must give **deep-equal** results to
the log without them: `P` (every unit's `ok`, `ko`, `streak`, `h`, `ps`, `off`, `conf`, `lx`, `lm`, ability, bar;
`P[LEVEL]` and its `h`), `faOf` for every unit, `varLeftOf` for every unit, `replayedOf`'s exams and marks, and the
leaderboard rows (rule D8). Then one assertion per item of the comparison's list, so a regression names what moved:
no exam ended, no learned mark taken, no run or recent result moved, no false-alarm counter moved, no variant group
cleared. The same on the device: `recordAnswer` in a vm (as `tests/findx.test.js` runs `quiz.js`) leaves `P`, `s.ex`
and the planned questions untouched. The sheet fold over both logs serves identical photos, pairs, memory, unit offsets
and player ratings, and differs only by the observe format's points. A mixed group (some rows observe, some not) is
refused.

Sheet: a changes file and a gate (main's `VERSION` + 1): the app writes observe rows only once the script reports that
version, and before it does exactly what it does today (rule D4). Rules version: none if no existing row's effect
changes, which the full-log equality above proves; the PR says so (rule D5) [inference on rule D5's text: it covers a
change "that moves a player's progress"]. A decision record (rule W19) carries decisions 4 and 5.

### P4-P7: the formats in the quiz, observe-only

Common to the four PRs:
- **Inside the one contrast slot** (`quiz.js` `CONTRAST`, `FIND`), each format a constant of its own at 0.05 so each
  turns off alone, the slot capped at 0.30 (decision 10 and the reading under section 1), decided before any random
  draw that would change the other questions (as `planFind`) [comparison §1.3; study A §7; code].
- **The pair through `duelPick`**, no fallback to unrelated units: no pair, the ordinary question [decision 7].
- **Expected** = study A's product; study B's form in Context; the group keys on every row, a group of one for a
  single-tap format [decisions 4 and 11; inference: one rule for every format, rule S1].
- **No subject named** (rule S1): a format is offered where the content allows it (Life stages where a subject has
  documented phases) [study A §7; code: the Labs' `on`]; `tests/subject-neutral.test.js` passes with no new exception.
- **The gate**: the format plays only from the script version of P3 (rule D4).
- **Look at it** on a phone and a desktop, light and dark (rule W17); screenshots to Pierre as files.
- **After the merge** the integrator tells Pierre in one line (AGENTS.md); the format's week starts when the train that
  merged it is live (section 6).

Per format:
- **P4, Same or different?**: the balanced Same/Different coin and the trial kind logged (a false "same" and a false
  "different" are different errors) [comparison §1.11]. **Odd one out**: one row, the four tiles in Offered [study A §7].
- **P5, Matrix**: the Lab's four-link board and one verdict (#1677) in the quiz; four rows, one per link, each among 5
  names, the fifth name kept, one group [decisions 4 and 8; comparison §1.4]. The two other units and the fifth name are
  the units most confused with those shown, ranked as the quiz ranks its traps [study A §10; study B].
- **P6, Down the tree**: study B's levels [decision 13]. A level is an ordered list of (unit, rank, name form) with its
  depth; the engine chooses the depth and the name form from the step predictions, never the player (rule L3); one row
  per step, one group per walk; a step's choices are that rank's units, its wrong names the confusable siblings first;
  a step after a revealed parent is marked assisted in its row; an unasked rank writes no row [study B "Down the tree";
  comparison §2.8]. The walk stays on unlocked units (rule L4) and needs at least two viable steps, as the Lab does
  [code: `proto/downtree.js`]. Offered per row: the photo and the step's names, within the 12-item cap [code].
- **P7, Life stages**: the ordinary targeting [decision 6]: the photos drawn at the format's aim (`model.js` `photoSet`
  takes the number of photos in the prior, so each photo is easier when the prior multiplies several) [study A §4], and
  the format offered when the round's predicted success for this player passes a permissive starting gate [decisions 6
  and 12]. The plan takes the lower of the two thresholds the comparison computed, study A's (the existing "shaky" bar,
  `OPEN.P` + aim − 0.8), because his 19:43 words ask for a gate «pas trop contraignant» [comparison §2.7; inference from
  his words; easy to correct]. Structure conditions the rules already hold: its species met and ready (rule L4), the
  stages shown released by the variant ramp (`core/tree.js` `VAR_AT`), the decoy species met [study A §8].

Tests per PR: the planner never picks two unrelated units (a fixture with no look-alike asks the ordinary question);
a fixture player's own mixed-up pair comes up more often (`tests/labduel.js` runs the real `duelPick`); the rows written
match the contract (mode token, observe marker, Offered, group keys, Expected in [g, 1]); below the gate version the
quiz's draws for a fixed seed are unchanged (`tests/choicelabels.test.js`); P3's equality test passes with the new
rows; Down the tree offers no depth or name-form setting to the player, writes one row per step asked and none for an
unasked rank, and its rows share one group; Life stages is never offered when its predicted success is under the
starting gate, and is offered on the same fixture once the player's abilities rise.

### P8-P11: each format counts

Each after its week's reading (section 6), one PR per group of formats, each with a rules version for every subject
that offers it (rule D5: `RVS`, `FISH_RVS`, `SEASLUG_RVS`, `msg: null`, rule D8) and its changes file and gate.

- **Same or different?, Odd one out, Life stages**: only the pair is credited (decision 1): the format's own pair
  counters, which steer that format's draw; no ability, bar, photo difficulty or unit offset moves; no false alarm on
  any unit (decision 2). Their place in the player's record is the build's (the replay rebuilds it).
- **Matrix**: each link one naming answer among 5 names, at the weight 0.74 (decision 3), a forced miss (its right
  name put on another photo) at half (decision 12; study A §5), both logged in the scoring record so the replay meets
  them (as a smaller fault's kind `z`, Q394); an explicit wrong name takes rule L2's false alarm on the unit named.
- **Down the tree**: each step one naming answer on the unit of its rank and name form, weighing at most 1/depth
  (decision 13), logged as the Matrix's weight is; rule L2 on the name given; a directly revealed answer counts nothing
  [study B].
- **Every compound row stays out of the sheet's photo ratings** at first (the fold reads every photo of a row as the
  unit shown's) [comparison §2.11]; a Matrix link's photo rating can come later by a rules version [study A; study B].
- **The format offset** is the sheet's existing fit (`core/elo.js` `FMT`: prior N(0, 1), from 20 answers) under the
  format's token, as for every format [code]. The fish and the sea slugs score with every offset at 0 today
  (`model.js` `pfmt`, `SUBJECTS` `offsets`), so a fitted offset changes nothing for them until that changes (REE-55,
  not re-read here) [code; study A §2].

Tests: the device's scoring and the replay agree on every new row (the replay of the device's own log equals the
device's `P`); a wrong tile, a wrong "same" or a wrong stage match creates no false-alarm event on any unit; a Matrix
swap A→B, B→A gives two directed errors, each a forced miss at half the link weight, and B's and A's false alarms; a
tree hit survives a later miss, an unreached rank counts nothing, and a walk weighs at most one answer; observe rows logged
before the switch still move nothing (P3's equality test over a log that spans the switch); an old app still writing
observe rows after the switch moves nothing either (rule W3: old app versions may lag; their rows simply do not count)
[inference].

## 4. The sheet side

| Item | What | Rule |
| --- | --- | --- |
| Changes files | P1, P2, P3, P8-P11 each add `tools/sync/changes/<branch>.md`; none edits `VERSION`, line 1 or HISTORY.md | D3 |
| Gates | P2: Context keys from its version; P3: observe rows from its version; P4-P7: each format from P3's version; P8-P11: counting rows from their own version. Below a gate the app does exactly what it did | D4 |
| Record format | Context `f` = 2: the group id, the place, the size, study B's prior; Right stays 1 or 0; Offered as the contract lists per format (at most 12 items: the Matrix's 1 + 5 per row and a tree step's 1 + its names fit) | decisions 4, 11; docs/spec/answer.md |
| Group id storage | In the Context JSON, checked by `ctxRec`; no new column | AGENTS.md "Always ask first" |
| Observe rows | Logged in full; folded only into their format's points; skipped by the replay | decision 5 |
| Rules versions | Only P8-P11 | D5 |
| After each merge | Read the Deploy log (read-only) until the version is live; tell Pierre | D4 |

## 5. Starting values the plan uses

Each is a starting value, labelled so in the code and the docs, never fitted on today's players (rule L11; REE-55):

| Value | Source |
| --- | --- |
| Matrix link weight 0.74 | decision 3 |
| Matrix forced miss at half | decision 12 (study A §5) |
| Down the tree: each step at most 1/depth | decision 13 (study B) |
| 0.05 per format, the slot capped at 0.30 | decision 10 |
| Study B's role halves and −ln 2 for Life stages, in the logged second prior | decisions 11-12 (study B) |
| Life stages gate: the "shaky" bar, `OPEN.P` + aim − 0.8 | decision 12; the lower of the comparison's two thresholds, read from his 19:43 words (section 3, P7) |
| Format offsets from 0 | the sheet's existing fit (`core/elo.js` `FMT`) |

## 6. The week: observe, then count

**When.** Day 0 is the day a format's PR is live (its train merged and the script at the gate version, Deploy log). The
reading happens within seven days of day 0, and the count PR follows it [decision 5].

**Who.** The integrator launches one read-only data agent per reading (a Data issue under REE-362, rule L11's
declared check). The reading needs each row's player and time (players as the unit, the week's window, the per-player
replay check), which are columns A (Name) and B (Time), while STATUS "Now" limits a read-only agent to columns C
onwards. So the integrator supplies them: it reads the Answers tab itself (rule D2's read-only data access) and hands
the agent an extract kept outside the repository, each Name replaced by the player's stable pseudonym (the admin's
anonymous id, rule D2) and Time kept; or it lifts the STATUS limit for that one agent, on the same terms. Nothing with
a real name is committed; the table on REE-362 and in LEARNING.md uses the pseudonyms. No one writes to the sheet
(rules D1, D2, L12; AGENTS.md) [code: `Code.gs` `LOG`; Codex's finding on #1681]. The integrator checks the table and posts it on REE-362; the count PR shows it and
docs/LEARNING.md keeps it (rule L12).

**What is compared**, per format and subject, players as the unit (rule L12):
- the mean predicted success (Expected) against the share right, overall and per player, with the number of answers
  and of players;
- calibration by bins of Expected, and the log-loss of Expected against a constant at the observed rate, by level band
  (the global level, never the success rate: rule L12);
- the two priors side by side (Expected, study A's, and the Context's study B prior): which one predicted better
  (log-loss and calibration), as Pierre asked («on verra à l'observation en réalité […] laquelle est la plus
  pertinente»); the reading reports it, and a change of the form that decides is his [decision 11];
- Same or different?: the two trial kinds apart; Matrix: per link and per board, and how often two links fail together
  against what independent links at the same rate would give [study A §13]; Down the tree: per step, by depth and name
  form, and the steps after a revealed parent apart [study B]; Life stages: by stage transition and by
  level band (who was offered it), Pierre's own question «à voir ce que ça donne en réalité chez des gens qui ont un bon
  niveau» [REE-7];
- the log's soundness: every group whole, unique places, one commit; no Expected outside [g, 1]; no observe row moved a
  player's record (the replay check of P3 on the real rows, read-only).

**What it does not do.** It fits no value on today's players: the readings describe, the starting values stay starting
values (REE-55; rule L11). At about 40 answers a day over every subject [study A §2, measured 2026-12-01], a format at a
0.05 chance gathers few answers in seven days [study A §13, arithmetic], so the table states its uncertainty; Pierre
accepted a format that counts "même pas très bien calibré".

**Then.** The format counts (P8-P11) whatever the count, within the week [decision 5]. A defect the reading finds in the
mechanics (a broken group, an observe row that moved a record, an Expected out of range) is fixed first; that is a bug,
not a calibration [inference].

## 7. Build now

Everything in this plan is decided, so every PR can start in its order and lane. The comparison's "buildable now"
items come first, in P1 [comparison §5]: mode tokens read before `|kN`, the guard against a non-boolean Right, the
pure function computing both priors. Its synthetic fixtures go with the PR they test: a wrong tile creates no
false-name event and a board swap gives two directed errors (P8, P9); a tree hit survives a later miss and an unreached
rank counts nothing (P10); an offline resend scores once (P2); a learner in an exam keeps the exam, the mark and the
variant groups across an observe row (P3).

## 8. Still Pierre's

Nothing of REE-362: the comparison's ten decisions are answered (15:47, 19:43, 19:49; section 1). Two follow-ups are
his only if the week's reading raises them, and neither is asked now:
- a change of the prior's form that decides, if study B's predicts better on the real log (decision 11);
- naming credit on the unnamed formats, if the real log later shows it helps (decision 1).

Readings this plan makes are the integrator's to confirm, easy to correct: the slot cap as a chance of 0.30 (section
1), the Life stages gate at the lower threshold (P7), decision 1's second line (section 1). The Fish ID Key's graduation
stays open on REE-7, outside this plan.

## 9. Not checked

- No open PR held these files at `63a68fd2` except #1660 (admin only); REE-256 step 6a's PR was not yet open [`gh api`].
- The real log: not read for this plan.
- How `tools/sync/Code.gs` `rplMake_` passes a group's rows when the sheet replays a player: read only through the
  embedded `core/replay.js` path; P3 tests it.
- The leaderboards' reading of observe rows (rule D8): assumed through the replay; P3 tests it.

## 10. Sources

- REE-362 (description, comments of 2026-12-01 06:02-11:43 UTC), REE-7 (description, "Comments, summarised").
- Study A (Fable): <https://docs.google.com/document/d/1zMkTNVRwMH-oGwalKETQRfZjpE-AarhGSde5DuOx0wE/edit>
- Study B (Astra): <https://docs.google.com/document/d/1LCQ1-X7LG2_OIqH5umYhl_pn17SKIgGvRR6Vk5rY7S8/edit>
- The comparison: <https://docs.google.com/document/d/1wmjJoWUJaYkwd7HqLgTAdpO1k2jAlogSar_os59kz-g/edit>
- Code at `63a68fd2`: `core/elo.js` (`fmtOf`, `guessOf`, `FMT`), `core/ability.js` (`scoreStep`, `PART`), `core/replay.js`
  (lines 240-308), `core/tree.js` (`varLeftOf`, `VAR_AT`), `core/rules.js` (`ANS_FMT`, the gates), `quiz.js`
  (`recordAnswer`, the mode build, `CONTRAST`, `FIND`, `duelPick`), `model.js` (`OPEN`, `pfmt`), `tools/sync/Code.gs`
  (`statsStep_`, `rowOf_`, `onceById_`), docs/spec/answer.md.
