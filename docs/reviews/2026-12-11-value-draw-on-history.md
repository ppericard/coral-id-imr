# PR 9's value draw on the players' histories: what it would have picked, how near the aim, how informative (REE-483, 2026-12-11)

**Status: a study (read-only, REE-483).** It changes no code of the app, no sheet tab and no rule. Written against
`origin/main` at `113c2082` (#1907, PR 9 merged). No player is named (rule D2): players appear as the extract's
pseudonyms P1, P2... (`tools/sheetdata/`, REE-482).

**Pierre's question** (REE-483, 2026-12-11 10:20 Manila): «et on a moyen d'utiliser les donnees historiques pour simuler
ce que ca aurait donne ou pas?»; at 10:27, «oui» to running it on whole player histories once #1907 merged and the
extraction tool was ready.

**Labels (rule W11).** [code]: read in the repository. [measured]: computed on the log by
[tools/studies/ree483/](../../tools/studies/ree483/README.md). [model]: a measure that rests on the player state's own
predictions (its known limits: REE-474). [inferred]: this note's reading of a measure. [guess]: labelled where used.

## Summary

1. **The offers have been logged for one day, on the fish only** [measured]. Of 16,224 answers read (17 players), 299
   carry a readable `o`: fish rows from 2026-12-10, builds 1872 and 1882, by two players (P14: 277, P17: 22). No coral
   or sea slug answer holds it (the one coral player since 2026-12-09 played on build 1829). After 8 comebacks are left
   out, 291 rows are read (P14 273, P17 18). Rule L11's gate (about 1,500 answers from 5 players with 100 each) is
   far from reached: **everything below is exploratory, and the declared reading says "the measure cannot tell"** for
   every comparison (one player with 20 rows or more).
2. **The rebuild is faithful** [measured]. Every logged offer's chance is rebuilt from the replayed state within 0.006
   (median 0.0046: the record's rounding), its spread within 0.005. The units in play could not be checked against
   the record's `pl` stamp, so the draw's targets are the units met; with the slate and the opt-in sets added, nothing
   moves at the third decimal.
3. **Near the aim: the value draw holds it, the bracket as served did not** [model]. P14 (aim 0.84, 273 rows): the
   value draw's expected chance −0.005 from the aim, the bracket's rule on the same offers −0.007, the questions the
   bracket served −0.071 on the state's scale (their logged `pp` −0.077: `SEL_V` 4 read today's prediction, not the
   state's), today's baseline −0.078. P17 (aim 0.75, 18 rows): +0.031 (the offers mostly above the aim: 10 of 18 rows
   in the fallback `one`), +0.034, +0.089, +0.089. The served questions' right rate sat at the state's chance for P14
   (0.769 against 0.764), 0.05 above it for P17 (18 rows).
4. **Information per answer: not more than what was served when the served questions were harder** [model]. For P14
   the served questions, 0.07 under the aim, carried more information than the value draw's (h 0.110 against 0.089;
   U 0.080 against 0.065): an answer nearer 0.5 tells more, and the value draw gives that up to hold the aim. On the
   same offers the bracket's rule told about as much as the value draw (h 0.092, U 0.067). For P17, where everything
   was too easy, the value draw told a little more than what was served (h 0.106 against 0.099).
5. **"A player far above the start found sooner": no such player in the window** [model]. P14's root ends 0.70 start
   spreads below the start, P17's 0.26 above. At their own rates, halving the root's spread from the start would take
   24 answers under the value draw against 20 as served (P14), 21 against 23 (P17).
6. **What it would have picked** [model]: far more contrast questions than were served. P14: an Again 43% of the time
   (22% served), a duel 17% (4%), names 31% (65%); the same unit as the one served in 3% of the rows.
7. **What it cannot tell**: whether players would have learned more (no answer to its picks exists: PR 10 and a check
   on unseen specimens); any real outcome of its picks (the served question is not among the offers); anything for the
   corals and the sea slugs; anything at the gate's size.

## 1. The declared plan (committed before any row was read; rule L11)

### 1.1 What it answers, and what it cannot

1. **What the value draw would have picked.** At each answer whose selection record holds the offers over the whole
   tree (`o`, logged since 2026-12-09), the player's state is rebuilt by the replay and `model.js` `valueDraw` is run on
   the logged offers: each offer's chance to be served given the set, its fallback, its pick.
2. **What it would have given** [model]: the distance of the expected chance from the aim, the information per answer,
   and how soon a player far above the start would be found, against the bracket (served today) and today's baseline
   rule (what the frozen baseline would have served on the same question).

It **cannot** say whether players would have learned more: the value draw served nothing, so no answer to its picks
exists, and every measure of section 1.4 reads the state's own predictions. That needs serving (PR 10) and a check on
unseen specimens. It cannot either evaluate a pick on real outcomes off-policy: the served question is not one of the
offers `o` samples, and the bracket's own propensity of the question it served is not fully logged (the unit is drawn
first by `weight`, whose chance is not in the record).

### 1.2 The data (rules D1, D2, L12)

- **Only through `tools/sheetdata/`** (REE-482): its fixed fetch plan through the Google Sheets connector, one extract
  linked by player (a never-signed-in device and a deleted account's rows dropped), its counts of rows read, kept and
  dropped. The selection record lives in the Answers tab's Context column (AB; `docs/spec/answer.md`), which the plan
  does not read yet: this study adds AB to the plan (`tools/sheetdata/README.md`: «A study that needs another column adds
  it to the plan here»), in the same chunks as the other wide groups. Never P, Q or X. The replies, the extract and the
  name map stay outside the repository and are deleted after the run.
- **The unit is the player** (rule L12), per subject. Every row of a player's subject is replayed from their first one
  (their whole history, every device), so the state at each answer is the one the whole history gives.
- **The window**: the rows whose record holds a readable `o` (`core.js` `offRead`). Left out, each counted by reason: a
  comeback (its recall `R` is not logged), a custom quiz or ultimate exam (no `o` by design), an offer whose unit or
  observation tag matches nothing in the committed data, a row the replay does not score.
- **Before 2026-12-09** (optional in REE-483): skipped. The offers were not logged, and rebuilding them needs REE-462's
  tool, which is not built.

### 1.3 The rebuild

- **The state**: `core.js` `replayProgress` with the state option the sheet's replay uses
  (`tools/studies/ree395/switchon/levels.js` `stateSetup`, `liveRow`; the served model at `113c2082`), stopped before each
  window row; nothing of the replay or the draw is copied.
- **The offers**: each logged offer's unit and observation from their 5-character tags (`model.js` `obsTag`) matched
  against the committed units and their observations; its format from the record (names with 0 to 3 traps, an Again, a
  duel, a Find the X, typed). The alternatives are not logged. The served models carry no computed guess, so the chance
  reads only the number of plausible choices k and the format's node: k = 4 for 2 or 3 traps; for 0 or 1 trap, k is the
  one of 2, 3, 4 whose rebuilt chance is nearest the logged one. The draw reads each offer's **logged** chance `p` as
  P_a and its logged sampling chance (m / N of its stratum, `offerAlloc`, times 1 / c); its value U_a is computed by
  `valueDraw` itself on the rebuilt state and question. The aim is the record's `ta`, else `t` (`bracketAim`'s Ts).
- **The targets** (the units in play, w_n equal): the engine's pool on the replayed records (`tools/ratedworld.js`
  `engine`, the shared loader), checked against the record's `pl` stamp (`model.js` `poolStamp`); where it does not
  match, the units with a record in the replayed state, and the row is counted "pool unverified".
- **Fidelity** [measured], per row: the record's `md` stamp against the model used; every offer's rebuilt chance
  (`offerChance` on the rebuilt state) against its logged `p`. A row is **faithful** when every tag matched and every
  offer's rebuilt chance is within 0.02 of the logged one. The results are read on faithful rows; all rows beside.

### 1.4 The measures, per row, then per player (each player's mean over their window rows)

Four arms on the same row: **VD**, the value draw on `o`; **B(O)**, the bracket's rule (`bracketPick`, `servedChances`)
on the same logged offers, the same selector question on the same set; **served**, the question the bracket served
(its `pp`, and `pd` beside); **baseline**, what today's frozen baseline rule would have served (`s0`'s chance when the
record has `r0`, else `of`'s first chance).

- **M1, the aim** [model]: the expected chance minus the aim (VD: Σ pr·P − T; B(O) the same; served pp − T; baseline
  its chance − T), its size, and for VD and B(O) the spread E|P − T| under the draw; VD's fallback shares (`one`, `nv`).
- **M2, information per answer** [model]: h, the information of the answer's right or wrong under the state
  (`core.js` `stateValue`'s, the same as `stateStep` weighs it), and U, the value (the fall in the targets'
  variance); for VD and B(O) their expectations over the draw; for the served question, its own inputs from the row
  (unit, mode, choices, photos) on the replayed state; for the baseline, the served question's parts at the baseline's
  chance (approximate, labelled so).
- **M3, how soon a player far above the start is found** [model]: the root's information per answer,
  j = h / (1 + h (V − v_root)) (the precision a rank-one step adds to the root; `stateStep`'s arithmetic), and
  n_half = 3 / (v0 · mean j), the answers that would halve the root's spread from its start v0 (`stateRoot` of the
  model and the player's first-launch answer `fl`) at that rate. "Far above the start": the replayed root mean at the
  player's last row of the subject minus its start mean at least one start spread.
- **What VD picks**: its expected shares of each format and stratum, against the formats served; how often its pick's
  unit is the unit served.

### 1.5 The reading rule (declared)

- Per subject, the players with at least 20 faithful window rows. For each of M1 (the size of the per-player mean
  expected chance minus the aim), M2 (mean h, mean U) and M3 (mean j): the count of players for whom VD does better
  than the served question, and than the baseline, with a two-sided exact sign test, players as the unit. "VD better"
  when at least two thirds of the players and p < 0.05; "the measure cannot tell" with fewer than 5 such players or
  otherwise. B(O) against VD is read the same way, exploratory.
- Rule L11's default gate (about 1,500 answers from at least 5 players with at least 100 each) is reported as reached or
  not per subject; when not, every result is exploratory.
- Compute: the run takes the machine slot (rule W24) and stops at rule L11's compute cap. (Reworded after the run
  only for `tools/effort.py`, which reads a duration as an effort figure; the cap is unchanged. The run took 3 s.)

## 2. The data read [measured]

Read on 2026-12-11 (12:50 to 13:00 Manila) through `tools/sheetdata/` with AB added to its plan (section 1.2): rows 2
to 16,225 of the Answers tab. The replies, the extract and the name map are outside the repository, to be deleted after
the run.

| | Rows |
| --- | --- |
| Read (a Genus shown, not the header) | 16,224 |
| Kept, linked to a player | 16,137 (17 players) |
| Dropped: a device never signed in (`anon`) | 87 |
| Left out by the prep: a surprise card (`wink`) | 16 |
| Fish answers, whole histories replayed | 8,523 (13 players) |
| Corals since 2026-12-09 | 60 (1 player, build 1829: no `o`) |
| Sea slugs since 2026-12-09 | 0 |
| **The window: a readable `o`** | **299**, fish only, builds 1872 and 1882 (from row 15,913, 2026-12-10 07:31) |
| Left out: a comeback (recall not logged) | 8 |
| Read | 291: P14 273, P17 18 |

Every window row is `SEL_V` 4 (the bracket picking on today's prediction), its `o` scored by the state (`src` `s`),
with `pl` but none of the other marks (`ps`, `mt`, `md`, `fl`, `im`): the model is taken as the one served at
`113c2082` and the first-launch answer as unknown (the fish's served model gives the three answers one root prior).

**Fidelity** (section 1.3). Every offer's tag matched a committed unit and observation. The rebuilt chance against
the logged one: median 0.0046, at most 0.006 (the record keeps 2 decimals); the spread at most 0.005. All 291 rows are
faithful. The units in play: no candidate list (every unit, the units met, the slate, the slate with the opt-in sets,
with the units met, the engine's pool) gives the record's `pl` stamp, so all 291 rows are "pool unverified" and the
targets are the units met (54 for P14, 73 for P17). Run again with the slate and the opt-in sets added to them (about
305 units), the value draw's means move by at most 0.0003.

**Three departures from section 1, each read before any result** [code]. (1) The draw reads each offer's rebuilt
chance, not the logged one: the logged one is rounded to 0.01, and the repeat discount min(1, P new / P) then reads a
rounding up as a photo seen. The rebuilt chance is the device's own: `value.test.js` holds that the rebuild gives the
same chances, values, chances to be served and pick as `wholeOffers`' own offers. (2) The served question's and the
baseline's chances are read on the state's scale (the served question rebuilt from its row; the baseline's `s0` unit,
or the served question when the baseline differs only by its photo, which the fish's model does not read), since
`SEL_V` 4's `pp`, `of` and `s0` hold today's prediction; the logged ones are shown beside. (3) The gate is counted on
the window's answers.

## 3. Results, per player (fish) [model]

Each figure is the player's mean over their window rows; T the aim in force (`ta`, else `t`). E[P] − T: the expected
chance minus the aim; spread: E|P − T| under the draw; h: the information of the answer; U: the value (the fall in the
targets' variance, the draw's own scale); j: the root's information; n½: the answers that would halve the root's spread
from the start at that rate (3 / (v0 · j)).

**P14**: 1,730 fish answers, 273 in the window, mean aim 0.836; the root ends 0.70 start spreads below the start.

| Arm | E[P] − T | Spread | h | U | j | n½ |
| --- | --- | --- | --- | --- | --- | --- |
| Value draw (on `o`) | −0.005 | 0.051 | 0.089 | 0.065 | 0.086 | 24.2 |
| Bracket's rule on `o` | −0.007 | 0.024 | 0.092 | 0.067 | 0.088 | 23.5 |
| Served (the bracket, `SEL_V` 4) | −0.071 (`pp` −0.077, `pd` −0.072) | | 0.110 | 0.080 | 0.103 | 20.1 |
| Today's baseline | −0.078 (logged −0.110) | | 0.104 | 0.077 | 0.097 | 21.3 |

The value draw fell back (`one`: valued offers on one side of the aim only) in 43 rows (16%); the bracket's rule on the
same offers found no bracket in 69. The served questions were right 76.9% of the time against the state's 76.4%.
The baseline is `s0` in 33 rows. Expected shares of what the value draw would have served: names 31% (0 traps 11%,
1 trap 9%, 2 traps 7%, 3 traps 5%), an Again 43%, a duel 17%, a Find the X 2%, typed 7%; served: names 64%, an Again 22%,
a duel 4%, typed 9%, a Find the X 1%. Its pick's unit was the one served in 3% of the rows.

**P17**: 494 fish answers, 18 in the window (under the reading's 20), aim 0.75; the root ends 0.26 start spreads above.

| Arm | E[P] − T | Spread | h | U | j | n½ |
| --- | --- | --- | --- | --- | --- | --- |
| Value draw (on `o`) | +0.031 | 0.051 | 0.106 | 0.176 | 0.098 | 21.1 |
| Bracket's rule on `o` | +0.034 | 0.043 | 0.104 | 0.172 | 0.097 | 21.4 |
| Served (the bracket, `SEL_V` 4) | +0.089 (`pp` +0.076, `pd` +0.090) | | 0.099 | 0.166 | 0.091 | 22.7 |
| Today's baseline | +0.089 (logged +0.092) | | 0.099 | 0.166 | 0.091 | 22.7 |

The value draw fell back (`one`) in 10 of 18 rows: the offers sat above the aim. Served right 88.9% against the state's
83.9%. The value draw: names 20%, an Again 35%, a duel 13%, a Find the X 17%, typed 15%; served: names 11, typed 5, an
Again 1, a duel 1.

## 4. The declared reading [measured]

Per subject: fish only. One player (P14) has 20 faithful window rows or more, under the 5 the reading asks: for every
comparison (the aim, h, U, j; the value draw against the served question, the baseline and the bracket's rule on the
same offers), **the measure cannot tell**. The gate: 291 window answers, 2 players, 1 with 100 or more: not reached,
everything is exploratory. "Far above the start" holds for no player, so M3's question has no case.

[inferred] As far as one player carries it: the value draw does what it is built to do, an expected chance at the aim
(within 0.01) where the served questions sat 0.07 under it for P14 and 0.09 over it for P17. It is not more
informative per answer than what was served when the served questions were harder than the aim: more information per
answer and the aim pull apart, and the value draw holds the aim. Against the bracket's rule on the same offers it is
neither nearer the aim nor more informative here; it differs by what it asks (twice the contrast questions) and by a
wider spread around the aim (0.05 against 0.02).

## 5. What it cannot tell

- **Whether players would have learned more.** The value draw served nothing; every measure here is the state's
  prediction of its own information. That needs serving (PR 10) and a check on unseen specimens.
- **Real outcomes of its picks.** The served question is not one of the offers `o` samples, and the bracket's
  propensity of what it served is not fully logged (the unit is drawn first), so no off-policy estimate of a real right
  rate under the value draw can be formed. The value draw's chances over `o` are themselves the self-normalised
  importance-weighted estimate of its draw over the whole universe (the division by the sampling chance), and the
  figures above are its expectations under the state.
- **The state's limits (REE-474).** No growth term and a small unit spread: h, U and j are what the state believes it
  would learn about itself, and the "found" rates assume its model of the root.
- **The corals and the sea slugs**: no window row. **Before 2026-12-09**: not rebuilt (REE-462).
- **The units in play**: not checked against `pl`; the sensitivity says the targets barely move the draw here.

The reading can run again unchanged once the window reaches the gate (`node tools/studies/ree483/value.js`); the `vd`
log field (the decision of 2026-12-11) will then give the device's own draw beside this rebuild.
