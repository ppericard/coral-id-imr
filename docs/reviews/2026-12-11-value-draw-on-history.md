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
- Compute: the run takes the machine slot (rule W24) and stops at 40 minutes (rule L11).
