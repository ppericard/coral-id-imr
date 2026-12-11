# Five parts the player state lacks, tested on the real log (REE-495: REE-496 to REE-500, 2026-12-11)

**Status: a study with its tools (offline).** Nothing here is served, switches a part on, changes the app, a sheet tab
or a rule. Written against `origin/main` at `11cc3741`, with #1908's `tools/sheetdata/` merged in. The served models
(`tools/sync/src/statemodel.gs`) and their builder are not touched: REE-478 refits them on #1911. No player is named
(rule D2). Tools: [tools/studies/ree495/](../../tools/studies/ree495/README.md).

**Where the five parts come from.** The audit of what the player state dropped from the Elo engine's knowledge
(REE-495, #1919, `docs/reviews/2026-12-11-what-the-state-dropped.md`) found five rows with no issue. Each became one:

| Issue | Audit row | The part |
| --- | --- | --- |
| REE-496 | 10 | The player's own mix-ups of a pair (the Elo's `cf`; the synthesis's ς_p(a, b), §6.4) |
| REE-497 | 13 | The sea slugs' unit difficulty (their served model has no unit node) |
| REE-498 | 17 | The player's own part below the node asked (a species unlike its genus, for this player) |
| REE-499 | 19 | The recall after a break, estimated from the answers (today FSRS's set constants and the Elo-era unit offset) |
| REE-500 | 26 | A kind (life stage, sex, phase) as a node in the fit |

**Labels (rule W11).** [measured]: computed on the log by this PR's tools. [code]: read in the repository.
[arithmetic]: follows from numbers here. [inferred]: this note's reading. [guess]: not checked.

## 1. The plan, declared before any answer row was read (rule L11)

Committed before the Answers tab was fetched. Section 2 onwards holds the results; anything added after the rows were
read is marked so there.

### 1.1 The question, in one line (rule L11's kinds)

**Effect, on the real log:** does each part predict a held-out player's next answers better than the state without it,
beyond chance? A simulation decides none of it.

### 1.2 The rows

- The whole Answers tab of the sync sheet on 2026-12-11 (its last row 16,343), read only through
  [`tools/sheetdata/`](../../tools/sheetdata/README.md) by its fixed plan: columns A, B to O, R to W and Y; never P, Q, X
  or the Activity tab. Each answer is linked to its player (P1, P2...). Rows read, kept and dropped by reason are
  reported (`extract.js` and each prep's `read`).
- Then the fit's own rows: `../ree395/rewrite-pr6/prep.js` (a name chosen or typed, a Find the X), with
  `../ree395/photo-memory/prep.js`'s observations, and this study's `prep.js`, which adds the keys of the parts
  (section 1.5). Nothing is dropped there; a row without a key for a part takes nothing from it.

### 1.3 The base and the gate: the fit's own

- **The base** of a subject is the state as the offline fit models it (`../ree395/rewrite-pr5/levelfit.py`, the
  `pure` variant the state reads: no practice curve): the player's level and their own part per unit, the formats,
  and the pooled levels on in `../ree395/rewrite-pr5/params.json`.
- **One shared process noise.** Pierre, 2026-12-11 18:21 Manila, «Ok alors» on REE-485's finding: one drift for every
  subject, fitted with each answer weighing the same. Here: one pair (the level's, the unit's), shared by the three
  subjects, chosen on the grid 0, 1e-5, 3e-5, 1e-4, 3e-4, 1e-3, 3e-3, 1e-2 by a coordinate search (the level's first,
  two rounds) that minimises the next-answer log-loss summed over every answer of every player of every subject, under
  each subject's base fitted on every player. The same noise is used by both sides of every comparison. Limit: it is
  estimated with every player in (it is one shared number of two; each side of a comparison reads it alike).
- **The gate** is `levelfit.py`'s (`RULE`, `Study`, `maxt`, `decide`), as #1911, REE-485 and REE-494 use it: each test
  player is left out in turn; the base and the base with the part are fitted on the other players; the held-out
  player's answers are predicted one after the other, their own parts filtered from their earlier answers only. The
  gain is the player's mean next-answer log-loss (nats per answer) without the part minus with it. A part passes when
  1. at least 5 test players exist; a test player has at least 100 answers the fit reads in the subject (Pierre,
     2026-12-11 18:17 Manila, «oui»; rule L11's gate), else **cannot tell yet**;
  2. a level's spread on the whole log is above 0.02 logits (Q316's boundary);
  3. the mean gain is positive and the one-sided sign-flip test over the players, corrected within the part's family by
     step-down max-T, is at 5%.
  Each part is its own family: the five answer five issues, and no correction runs across them. Reported for each:
  the players better and worse, the mean gain with its 95% interval, the own p and the adjusted p.
- **Verdicts.** *Passes*; *fails* (enough test players, the rule not met); *cannot tell yet* (under the gate's
  players, or, for the recall, too few breaks: 1.5). For a part that fails with a positive mean gain, the test players
  a one-sided 5% test would need for 80% power at the observed mean and spread (the normal approximation,
  n = ((1.645 + 0.842) × sd / mean)², players of 100 answers).

### 1.4 What a part that passes becomes

It is built switched off, in `core/`, one module per part beside the state math, reading the state's own parts
(`stateParts`, `statePredict`, `stateValue`), never a copy of them, with its unit tests. Nothing serves it: the served
models are not touched, and its numbers come at the refit after REE-478's. A part that fails or cannot tell is not
built; the note says what would tell.

### 1.5 The five parts

**REE-496: the player's own mix-ups of a pair** (family "mix-ups", two levels, forward selection with max-T):

- `own:pair`: a part of the player per unordered pair of the unit asked and the unit of a wrong alternative offered
  (names, or a Find the X's tiles: `../ree395/rewrite-pr7/replay.js` `question`), summed over the alternatives a
  question offers. It starts at 0 with one spread, fitted on the other players' answers. A typed question offers none.
- `own:mixed`: the same, only for the pairs this player has already mixed up, either way round (an earlier answer of
  theirs in the subject that asked one of the two and gave the other). Like the Elo's `cf`, it reads the player's
  own mix-ups and is 0 until there is one.
- Their prior mean is 0 around the pooled side; the pooled closeness of a pair is the computed guess's (PR 7, #1851,
  off on `main`), not part of this base. [inferred: a pair the pooled rate already makes hard is not counted twice]

**REE-497: the sea slugs' unit difficulty.** The `unit` level, on the sea slugs' base, by the same gate. If fewer than 5
sea slug players have 100 answers, it cannot tell yet, and no borrowed spread is judged either (the gate has nobody to
judge it on).

**REE-498: the player's own part below the node asked.** `own:species`: a part of the player per species of the photo
shown (its confirmed species, `core.js` `stateTaxon`), when that species is below the unit asked (the unit's name is
not the species). Prior 0 with one spread fitted on the other players. Corals (a genus asked, a species shown), fish
and sea slugs asked at a genus.

**REE-499: the recall after a break, estimated.** The state multiplies the chance of knowing by the recall R
(`stateStep`: g + (1 − g) R σ). Here R is applied to the base's held-out chances, p' = g + R (p − g), on the answers
the game scored with a logged recall (the scoring record, column W):

- `none`: R = 1; `logged`: the recall the game logged (FSRS's set constants and the Elo-era stability);
- `estimated`: FSRS's curve R = (1 + F t / S)^C with F = 19/81 and C = −0.5 (model.js `FSRS`), t the days since the
  player's previous answer on the unit, and the stability S = S0 (S1 / S0)^x read from the state itself, x = (p − g) /
  (1 − g) the base's chance of knowing. (S0, S1) are chosen on the grid S0 in 0.1, 0.2, 0.4, 0.8, 1.6, 3.2, 6.4 days and
  S1 / S0 in 1, 4, 16, 64, 256, plus no recall at all, on the other test players' judged answers, answers pooled.
- **The gate**: `estimated` against `logged` (does estimating beat the set constants?). Beside it, uncorrected:
  `estimated` against `none`, `logged` against `none`.
- **Breaks.** Reported per subject: the judged answers after 1 day or more away from the unit and after 7 days or
  more, and the test players with 10 such answers. Under 5 test players with 10 answers after 7 days or more, the
  lasting part (the long breaks) cannot tell yet, whatever the gate says (REE-485 found such breaks few).

**REE-500: a kind as a node.** `kind`: a pooled node per unit and kind (the photo's judged phase: juvenile, female,
male, intermediate; an adult or an undistinguished photo has none), under the unit, its spread fitted. On the fish
(the one subject whose photos carry a phase today); the corals and the sea slugs have no kind to read.

### 1.6 Limits declared

- The filter has no photo memory, as the fit's (REE-485's limit). The recall is applied to the base's chances and does
  not weigh the filter's step (the state's step does).
- A part's spread is fitted with the other players' answers in it, as every level of the fit.
- Each run takes the machine slot (rule W24) and one 40-minute clock (rule L11).
