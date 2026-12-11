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

## Summary, in plain words

**What was asked.** For each part, does adding it make the engine predict a player's next answers better, on players
it has not seen? Each part was tried on the players with 100 answers or more in a subject (15 for the corals, 12 for
the fish, 1 for the sea slugs), each left out in turn, with everything else learned from the others.

**What the log says today** [measured]:

| Part | Corals | Fish | Sea slugs |
| --- | --- | --- | --- |
| REE-496: the player's own mix-ups of a pair | fails | fails, just: the pairs a player has already mixed up gain for 9 players of 12, adjusted p 0.051 | cannot tell yet |
| REE-497: the sea slugs' unit difficulty | – | – | cannot tell yet: 168 answers, 1 player with 100 |
| REE-498: the player's own part below the node asked | fails | fails | cannot tell yet |
| REE-499: the recall after a break, estimated | fails | fails; long breaks: cannot tell yet | cannot tell yet |
| REE-500: a kind as a node | no kind on the photos | fails | no kind on the photos |

- **Nothing passes, so nothing is built in `core/` and players see nothing.** No part makes the predictions worse
  either: every mean gain is within chance, most of them slightly above 0.
- **The closest is the fish's own mix-ups.** Reading only the pairs a player has already confused, the engine predicts
  9 of 12 fish players better. The rule asks for 5% after correcting for trying two forms; it came out at 5.1%. At the
  gain seen, about 19 fish players with 100 answers would settle it (12 today).
- **A kind (juvenile, male, female) is very different from its unit for the fish** (a spread of 0.92 logits, larger
  than a unit's), but its 649 answers over 68 kinds are too few per kind to help a new player yet (about 53 players).
- **The recall estimated from the answers does not beat today's set constants**, and neither beats no recall at all on
  most players. Breaks of a week or more are few: 6 coral players and 4 fish players have 10 answers after one.
- **The sea slugs cannot be judged by anything yet**: one player has 100 answers; the gate needs 5.

What would settle each part is in section 4.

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
  <!-- effort-ok: a recall's stability in days, not an estimate of effort -->
- **The gate**: `estimated` against `logged` (does estimating beat the set constants?). Beside it, uncorrected:
  `estimated` against `none`, `logged` against `none`.
- **Breaks.** Reported per subject: the judged answers after 1 day or more away from the unit and after 7 days or
  more, and the test players with 10 such answers. Under 5 test players with 10 answers after 7 days or more, the
  lasting part (the long breaks) cannot tell yet, whatever the gate says (REE-485 found such breaks few).
  <!-- effort-ok: days away from a unit, not an estimate of effort -->

**REE-500: a kind as a node.** `kind`: a pooled node per unit and kind (the photo's judged phase: juvenile, female,
male, intermediate; an adult or an undistinguished photo has none), under the unit, its spread fitted. On the fish
(the one subject whose photos carry a phase today); the corals and the sea slugs have no kind to read.

### 1.6 Limits declared

- The filter has no photo memory, as the fit's (REE-485's limit). The recall is applied to the base's chances and does
  not weigh the filter's step (the state's step does).
- A part's spread is fitted with the other players' answers in it, as every level of the fit.
- Each run takes the machine slot (rule W24) and one 40-minute clock (rule L11).

## 2. The rows and the shared noise [measured]

### 2.1 What was read

- **The extract** (`tools/sheetdata/extract.js`): sheet rows 2 to 16,343; 16,342 rows read, 16,255 kept, 87 dropped
  (`anon`: a device never signed in; no row without a name, no deleted account); 17 players.
- **The fit's rows** (`rewrite-pr6/prep.js`): 16,255 read, 16,239 kept (corals 7,430, fish 8,641, sea slugs 168), 16
  dropped (winks). Every kept row is one the fit reads. The study's `prep.js` drops nothing.
- **Test players** (100 answers or more the fit reads in the subject): corals 15 of 17, fish 12 of 13, sea slugs 1 of 2.
- **Keys** (rows the fit reads): pairs offered on 7,333 coral, 8,046 fish and 164 sea slug answers; a pair the player
  had already mixed up on 4,392, 4,903 and 71; a species below the unit asked on 4,325, 8,013 and 144; a kind on 649
  fish answers (juvenile 407, male 141, female 88, intermediate 13), none elsewhere; a logged recall on 5,443, 8,641 and
  168.
- The replies, the extract, the exports and the name map stay outside the repository and are deleted after the runs.

### 2.2 The shared process noise

The search of 1.3 chose **0.0003 for the level and 0.0003 for the unit**, for every subject: next-answer log-loss 0.43078
per answer over the 16,239 answers, against 0.43136 with no noise. [measured] REE-485's replay found about 0.0001 for the
level with each answer weighing the same; this search reads the fit's filter on every player, and the grid holds both
values. [inferred: the two methods differ; both are small, and each side of every comparison here reads the same one]

## 3. The five parts [measured]

The gain is in nats per answer (the held-out log-loss without the part minus with it; positive: the part helps), its
95% interval over the players, then the players better and worse, the part's own one-sided p, and the p adjusted within
its family by step-down max-T. "Needed": the test players a one-sided 5% test would need for 80% power at the gain and
spread seen (1.3).

### 3.1 REE-496: the player's own mix-ups of a pair

| Subject | Level | Spread (95%) | Nodes | Gain (95%) | Better, worse | p | max-T | Verdict | Needed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | `own:pair` | 0.35 (0.26, 0.47) | 4,551 | +0.00026 (−0.00095, +0.00147) | 8, 7 | 0.33 | 0.42 | fails | 440 |
| Corals | `own:mixed` | 0.58 (0.44, 0.78) | 638 | +0.00039 (−0.00125, +0.00203) | 8, 7 | 0.32 | 0.42 | fails | 362 |
| Fish | `own:pair` | 0.26 (0.17, 0.40) | 5,658 | +0.00047 (−0.00044, +0.00138) | 6, 6 | 0.14 | 0.14 | fails | 58 |
| Fish | `own:mixed` | 0.37 (0.25, 0.56) | 469 | +0.00086 (−0.00008, +0.00179) | 9, 3 | 0.019 | **0.051** | fails | 19 |
| Sea slugs | both | – | 175, 16 | – | – | – | – | cannot tell (1 test player) | – |

**Reading.** A player's own pairs do vary: the spreads are well above the 0.02 boundary in both subjects, larger for the
pairs a player has already confused (0.58 and 0.37 logits) than for every pair offered (0.35 and 0.26). For new
players that variation is not yet worth predicting on the corals. On the fish, the pairs already mixed up help 9 players
of 12 and miss the rule by the correction for trying two forms (0.019 alone, 0.051 adjusted). [inferred]

**As REE-496 asks, around the pooled closeness** (added after the rows were read): section 3.6; that run did not
finish, so the agreed form is still untested.

### 3.2 REE-497: the sea slugs' unit difficulty

168 sea slug answers from 2 players; 1 has 100. The unit level's spread on the whole log is 0.02 (0 to 5): the log
cannot bound it. **Cannot tell yet**, and no borrowed spread can be judged either: the gate has one player to judge it on.

### 3.3 REE-498: the player's own part below the node asked

| Subject | Spread (95%) | Nodes | Gain (95%) | Better, worse | p | Verdict | Needed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Corals (a species under its genus) | 0.36 (0.16, 0.81) | 1,056 | +0.00009 (−0.00020, +0.00039) | 8, 7 | 0.25 | fails | 198 |
| Fish (a species under its family or genus) | 0.65 (0.51, 0.82) | 3,035 | +0.00078 (−0.00085, +0.00241) | 6, 6 | 0.16 | fails | 68 |
| Sea slugs | 0.67 (0.04, 5) | 73 | – | – | – | cannot tell | – |

**Reading.** The fish's part is large (0.65 logits) but spread over 3,035 player-species pairs, about 2.6 answers each.
A species a player has met a few times tells little about the next. [inferred]

### 3.4 REE-499: the recall after a break, estimated

The recall's two numbers for a test player are chosen on the other test players, each of them predicted by a fit
without the test player and without themselves, so no answer of the test player reaches the choice. (The first run of
this PR chose them on the other players' held-out chances from fits that still held the test player's answers: Codex's
finding on #1930. On the same rows, the fixed run moves the figures a little and no verdict: corals −0.0026 to −0.0027,
6 / 8 to 5 / 9; fish +0.00007 to +0.00012, p 0.38 to 0.29.) [measured]

| Subject | Judged answers | After 1 day or more | After 7 days or more | Test players with 10 after 7 days | Estimated against logged (the gate) | Estimated against none | Logged against none | <!-- effort-ok: days away from a unit, not an estimate of effort -->
| --- | --- | --- | --- | --- | --- | --- | --- |
| Corals (14 judged players) | 5,421 | 523 | 234 | 6 | −0.0027, 5 better, 9 worse, p 0.81: **fails** | +0.0010, 5 and 9, p 0.32 | +0.0037, 4 and 10, p 0.27 |
| Fish (12) | 8,544 | 479 | 225 | 4 | +0.00012, 8 and 4, p 0.29: **fails** (350 needed) | +0.0005, 6 and 6, p 0.11 | +0.0004, 4 and 6, p 0.19 |
| Sea slugs | – | – | – | – | cannot tell (1 test player) | | |

- The stabilities chosen on the other players: corals between S0 0.4 and 6.4 days (0.8 days rising to 51 days for a
  unit known well most often); fish S0 6.4 days rising to 26 days for every test player. <!-- effort-ok: a recall's stability in days, not an estimate of effort -->
- **Long breaks: cannot tell yet for the fish** (4 test players with 10 answers after a week away, under 5). The corals
  have 6, just enough, and the estimated recall does not beat the logged one there.
- On both subjects most players lose with any recall (logged against none: 4 better, 10 worse on the corals), and the
  mean is held up by few players. [inferred: the recall helps those who come back after long breaks and costs a little
  for everyone else; a reading per break length is REE-485's `breaks` part]

### 3.5 REE-500: a kind as a node

| Subject | Kinds | Answers | Spread (95%) | Gain (95%) | Better, worse | p | Verdict | Needed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fish | 68 | 649 | 0.92 (0.60, 1.41) | +0.00053 (−0.00045, +0.00152) | 8, 4 | 0.13 | fails | 53 |
| Corals, sea slugs | 0 | 0 | – | – | – | – | no kind on the photos: nothing to estimate | – |

**Reading.** A kind differs a lot from its unit (0.92 logits, more than the fish units' own spread), so the node is
worth keeping in view. With 649 answers over 68 kinds, about 10 each, too few fall on a test player's kinds to change
their predictions beyond chance. [inferred]

### 3.6 Added after the rows were read: the mix-ups around the pooled closeness of each pair

REE-496 asks for the player's part "with a prior from the pooled closeness of the pair". The declared levels (1.5)
start at 0 around the pooled side, which holds no pair: the pooled closeness is the computed guess's, off on `main`.
So, after the declared run, the same family was run on a base that also holds the pooled closeness of each pair offered
(a pooled level `pair`, fitted on the other players): the player's own part then deviates from it. This was not
declared before the rows were read, so it cannot pass the part on its own (rule L11); it says what the agreed form gives.

**Not measured: the run did not finish.** `parts.py --part mixups_pooled` stopped at rule L11's 40-minute clock while
it was still fitting the corals' base with the pooled level `pair` (4,551 pair nodes on top of the base), before any
figure. Nothing of it is in `results.json`. REE-496's agreed form is therefore still untested: the verdicts of 3.1 are
those of the player's part around 0, not around the pooled closeness. [measured: the run's own stop] To test it, the
pooled closeness needs a faster fit (for example, the pair rates fitted once by the computed guess, PR 7's `guess.js`,
and read as a fixed offset), or a longer clock agreed for this run. [inferred]

## 4. What would settle each part

| Part | Today | What would tell |
| --- | --- | --- |
| REE-496 own mix-ups | fails (fish just), around 0; around the pooled closeness: not measured (3.6) | About 19 fish players with 100 answers for the pairs already mixed up, at the gain seen (12 today); the corals need far more (about 360). The agreed form, around the pooled closeness, needs a faster fit of that closeness (3.6). Run again at each refit |
| REE-497 sea slugs' units | cannot tell | 5 sea slug players with 100 answers each (1 today; 168 answers in all) |
| REE-498 own part below the node | fails | About 68 fish players, 198 coral players at the gains seen: not in sight. A prior from the photos' descriptors (REE-494) may change that |
| REE-499 recall estimated | fails | 5 fish players with 10 answers after a week away (4 today) for the long breaks; the comparison with the logged recall needs far more |
| REE-500 kind | fails | About 53 fish players at the gain seen; a prior for each kind from its photos' descriptors (REE-494), or a kind shared across units (juvenile against adult), would need fewer [guess] |

**Nothing is built.** Section 1.4's rule: only a part that passes is built, switched off, in `core/`. None passed, so
`core/` is unchanged. The tools stay, and each part can be judged again with one command at the next refit.

## 5. What was checked, and how

- The plan (section 1) was committed and pushed (`366ad051`) before the Answers tab was fetched.
- The gate is `levelfit.py`'s own code; `parts.py --check` applies the rule again to every recorded gain and finds the
  recorded verdicts. `levelfit.py --check` passes: `params.json` and the fit's figures are unchanged.
- The filter's new `own:` parts are, at a spread of 0, the filter without them to the last digit; a made-up player who
  always misses one pair has that pair's part take the misses (`parts.test.js`).
- Not checked: a reading per break length of the estimated recall (REE-485's `breaks` part does it for the level); the
  parts inside the state's own replay (`core.js` `replayProgress`), which reads the photo memory the fit's filter lacks.
