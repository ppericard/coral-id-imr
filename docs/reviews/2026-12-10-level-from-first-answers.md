# How fast does the player state find a player's level from the first answers? (REE-458, 2026-12-10)

**Status: a study (read-only, REE-458).** It changes no code of the app, no sheet tab and no rule. It informs Pierre's
decision on the first-launch level question (REE-456); it does not take it. Written against `origin/main` at
`5babbc7b`. No player is named (rule D2): devices stand in for players and appear as local labels D1, D2..., in order of
first appearance in this extract.

**Pierre's question** (REE-458, 2026-12-10 16:30 Manila): «est-ce que cette première question sur le niveau, elle est
même encore pertinente? Si on a un moteur qui est très bon à détecter le niveau rapidement, c'est quoi presque l'intérêt
encore de cette question sur le niveau?» At 16:36: «tu peux éventuellement lancer la mesure, hein, puisqu'elle se fait
sur le log».

**Labels (rule W11).** [code]: read in the repository at `5babbc7b`. [measured]: computed on the log by
[tools/studies/ree458/read.js](../../tools/studies/ree458/README.md). [inferred]: this note's reading of a measure.
[guess]: labelled where used.

## 1. The declared plan (committed before any row was read; rule L11)

### 1.1 What the code says before the data [code]

- The first-launch answer (`core/start.js` `CHOICE`: `new` p 0, `imr` p 0.5, `know` p 1.25) seeds `playerStart`, the
  Elo's start for a unit never answered (0.8 × p for a fresh player: 0, 0.4, 1.0; 0, 0.32, 0.8 under the earlier
  priors 0, 0.4, 1.0), offers the basics (`basics`), and is checked by the fallback (`startCheck`) at 40 and 60
  answers after it.
- Since the switch-on of the player state (#1846, 2026-12-09), a scored record reads its abilities from the state
  (`core/ability.js` `abilityOf` → `stateAb`). The state's root starts from the served model's `M.pr[c]`
  (`stateRoot`). **Today's served models give the three answers the same root** (`tools/sync/src/statemodel.gs`:
  `pr` new, imr and know all at the pooled mean `c` with the root's wide variance; the 2026-12-08 run found no spread
  between the answers' groups, τ² = 0, `tools/studies/ree395/switchon/README.md`). So the live state already plays the
  "neutral prior" arm below; the "declared prior" arm is the counterfactual of a state that would use the answer.
- The Answers tab has no field for the answer (columns A to AC; the Scoring record and the Context carry none). The only
  trace is the Ability logged on a device's first answer in a subject: 0.8 × p while the Elo scored it. Under the state
  the first logged Ability is the root's mean on the readers' scale (`stateLv`), the same for every answer.

### 1.2 The questions

- **Q1, narrowing.** From how many answers do the predictions of the state started from the declared answer's prior
  stop differing from those of the same state started from one neutral prior?
- **Q2, prediction.** Does the declared prior predict the next answers better than the neutral one over answers 1–20,
  21–40 and 41–60? And how much could the best possible starting level gain over the neutral one (an upper bound for
  any first-launch question)?
- **Q3, the declared answer checked.** How often was the declared answer clearly wrong, by the fallback's own check
  (`startCheck`) at 40 and 60 answers?

### 1.3 How learning is kept apart from an estimate that narrows

A level that rises with learning is not the starting level, so no late estimate is ever used as the truth of the start.

1. **Q1 compares two replays of the same answers.** Both see the same questions, the same right and wrong answers and
   the same learning; they differ only in where the root starts. Their gap is the prior's weight alone, whatever the
   player learns meanwhile. When it falls under the margin, the starting answer no longer changes what the engine
   predicts. This measures narrowing, not learning.
2. **The best start is read from the first answers only.** The "oracle start" of Q2 is the root's starting mean that
   gives the lowest log-loss over the device's answers 1–20, the state's own dynamics (its process noise lets the level
   move) left as they are. It is fitted on those 20 answers and judged on them (in-sample: an upper bound on any
   prior's gain) and on 21–40 and 41–60 (out of sample). Nothing after answer 20 enters it.
3. **Q3 is the engine's own check**, at the checkpoints the app uses, on the level the live engine had then.
4. The neutral replay's global level at answers 20, 40 and 60 is shown for description only, labelled as an estimate
   that mixes narrowing and learning; it is never compared with the declared answer.

### 1.4 Data

- The sync sheet's Answers tab, read-only through the Google Sheets connector: columns B to O, R to W and Y, rows 2 to
  the last. Never column A (Name), P (Typed), Q (Retyped right), X (Rejected tries), the Activity tab or any column
  holding names. The replies are saved in a folder outside the repository and deleted after the run, with any
  tool-results extracts the connector made.
- The rows are built by `tools/studies/ree395/rewrite-pr6/prep.js` (devices relabelled D1, D2... at once; rows without
  a device and surprise cards left out), the export kept outside the repository.
- **The declared answer** of a device in a subject: its first exported row in that subject logged an Ability within
  0.005 of 0 (`new`), 0.32 or 0.4 (`imr`), 0.8 or 1.0 (`know`). A first row that logged the state's fresh start
  (`stateLv` of the served root, to 0.01) is a fresh device whose answer is unknown: it enters the comparison of priors
  (Q1's extremes, Q2's oracle), not Q3 nor the declared-versus-neutral rows. Any other first value: a device that
  started before the Device column or after playing on another device; left out (its history is incomplete).
- Each device is replayed from its first row in the subject, its first 200 replayable answers at most (rule L11's
  compute cap), through `core.js` `replayProgress` with the state option as `tools/studies/ree395/switchon/levels.js`
  builds it (the served model of the rules in force, `stateFor`, the subject's photo records, the enlarging mark and
  the rank on the rows). Answers are counted in the device's replayable answers of the subject (`onAnswer`), the
  window the fallback counts.

### 1.5 The arms (one model, only the root's prior changes)

- **Neutral**: the served model as it is (root at `c`, variance root²). Today's engine.
- **Declared**: the served model with `pr[c]` = [c_s + k (0.8 p − t0), root²] for each answer, `c_s`, `k`, `t0` the
  subject's (`sc`), the map `served.js` uses from the readers' scale to the state's; the device's declared answer.
- **Extremes** (every fresh device, answer known or not): the declared map with `new` and with `know`.
- **Oracle**: the root's mean on the grid c_s − 2 to c_s + 2 by 0.25 (17 values), variance root².
- **Exploratory, labelled so**: the declared arm with a narrow variance 0.25 (sd 0.5 state logits, about the gap
  between two neighbouring answers), Q1 and Q2 only: how the reading changes if the engine trusted the answer more.

### 1.6 Measures, per device, never pooled (rule L12)

- **Q1**: n\*(m), the answer after which every later prediction of the two replays differs by at most m in the chance
  of a right answer; m = 0.05 primary (five points, the size REE-395's bracket reading calls material), 0.02
  secondary. Declared versus neutral (devices with a declared answer) and `new` versus `know` (every fresh device). A
  device whose gap never stays under m within its replayed answers reads "> n".
- **Q2**: mean next-answer log-loss (natural log, predictions clipped to [1e-6, 1 − 1e-6]) of each arm over answers
  1–20, 21–40, 41–60, a window read only when the device has all of it; the gain neutral − declared and neutral −
  oracle, in nats per answer.
- **Q3**: `startCheck(w, c, lv, met, held)` at 40 and 60 answers: w the window's [dm, 1 / k, right, first answer on the
  unit] (dm = d0 + fam + cf, as `quiz.js` passes it), c the declared answer, lv the neutral replay's global level
  after that answer, met the distinct units answered in the window (a stand-in for the slate genera met), held 0 (the
  opening hold is not in the log, so the count of `lo` is a lower bound). Reported for the fish too, though their card
  is never shown (`startFb` false).
- Per subject: the devices read, then the per-device figures, their median and range; how many devices the declared
  prior beats the neutral one in each window (with an exact two-sided sign test only with 5 devices or more). No test
  over answers.

### 1.7 The reading, declared now

- **"The engine finds the level quickly; the answer adds little to the level estimate"**: for most devices of a subject
  (two thirds or more), n\*(0.05) declared-versus-neutral ≤ 20 and the oracle's gain over neutral in answers 21–40
  ≤ 0.01 nats per answer.
- **"The starting answer matters for a while"**: for most devices n\*(0.05) > 40, or the oracle's gain in 21–40 > 0.02.
- Anything else, or fewer than 3 devices read in a subject: **"the measure cannot tell"** for that subject.
- Q3 is reported as counts; it says how often the answer given was clearly wrong, not whether asking is worth it.
- Whatever the reading, it bears on the level estimate only. The answer's other roles (the basics offered first, the
  IMR genera, REE-456) are outside what a replay can judge; the note says so.

### 1.8 Limits stated in advance

Few devices, most of them from a few days; the fish card never shown; the answer unreadable for devices that started
under the state; the opening hold and the slate genera met not in the log; the declared map and the narrow variance
are the study's choices, not the engine's (there is no declared prior in the served model to copy).
