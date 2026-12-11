# Study B's growth model tested on the whole log (REE-480, 2026-12-11)

**Status: a test with its fit code (offline, REE-480, part of REE-474 and REE-395).** Nothing here is served, switches
a part on, changes the app, a sheet tab or a rule. No player is named (rule D2): players appear as local labels only,
never committed. Script: `tools/studies/ree474/studyb.py` ([README](../../tools/studies/ree474/README.md)).

**Pierre's words this test answers** (REE-480, 2026-12-11 09:55 Manila, on waiting for beginners followed over 1,000
answers): «je comprend pas pourquoi on attend. On a deja eu des debutants sur plus de 1000 questions». And on REE-481,
10:00, on re-running the studies then this test on whole histories: «oui!!!».

**Labels (rule W11).** [measured]: computed on the log by the script. [code]: read in the repository. [inferred]:
this note's reading of a measure. [guess]: not checked.

## 1. Declared before reading answer rows

This section was committed before the script read any outcome of the extract. The extract had been fetched and the
shared prep run for its counts only (rows read, kept, dropped; players).

### 1.1 The model and the rule, as study B fixed them

Study B (Drive "REE-474 learning — study B", sections "A change worth testing" and "Decision rule fixed before reading
answer rows", phase 1, written before it read any row) fixes the model and the rule. Its words, in short:

- **The model.** Two diminishing practice effects inside the sequential replay, either allowed to be zero. After N
  completed subject answers and n on the unit, the expected gain for the next state from one completed opportunity is
  βs × log((N + 2)/(N + 1)) at the root and βu × log((n + 2)/(n + 1)) at the practised unit, N and n the counts just
  before that opportunity, both from zero. The first answer is scored at the starting state; its outcome corrects the
  state; its opportunity can help the next answer even after an error.
- **Comparator.** The served no-growth method reconstructed from training players. In inner training-player folds it
  chooses among multipliers 1, 2 or 4 on the fold's fitted root noise q and on the unit standard deviation, by the
  lowest equal-player mean loss, ties to the smaller change. **Challenger**: the same choices plus βs and βu, fitted
  against forward loss with zero allowed.
- **Validation.** Leave each eligible player out in turn; fit both arms on the others; replay each test history in
  order from the same cold start; predict before revealing the answer, then update both arms.
- **Primary gate**, per subject, one comparison each: at least 5 held-out players with at least 100 scorable answers.
  For player i, Lᵢ is their mean of −[y log p + (1 − y) log(1 − p)], natural logs, p clipped to [10⁻⁹, 1 − 10⁻⁹].
  dᵢ = Lᵢ(comparator) − Lᵢ(challenger). Growth would be enabled for a subject only if the mean gain is positive and a
  one-sided paired sign-flip test on the dᵢ gives p ≤ .05: every sign pattern up to 16 players, else 9,999 draws, seed
  474, plus-one. No pooling over subjects or answers. Failure or too few players leaves the current recipe.

### 1.2 How this script implements it

The fit, its estimator and its held-out filter are the offline fit's (`../ree395/rewrite-pr5/levelfit.py`), through
REE-474's `learnfit.py` (its `Run`: the base model, fitted on the training players of each fold). One filter: the
growth is a new input of `levelfit.py` `predict` (`side.grow`), not a second filter.

- **Rows**: the whole Answers tab from row 2, linked by player (`../ree395/rewrite-pr6/prep.js` with column A; a
  player's devices in one fold), the rows the fit reads (every quiz question). Corals, fish and sea slugs apart.
- **Base**: REE-474's base, the model the state is served from: root, the player's level and unit parts, the formats,
  and the pooled levels on in `params.json`, no practice slope. Fitted without the test player (its pooled side, its
  spreads, its root).
- **The fold's fitted root noise q**: the pair the declared `noise` search of REE-474 finds on the fold's training
  players (per answer, as the served recipe's own replay fits it, `../ree395/rewrite-pr6/replay.js` `noises`), its
  unit noise kept. The comparator's choices: root noise q × {1, 2, 4} and unit spread × {1, 2, 4}, 9 recipes. When the
  fold's root q is 0, its three root multipliers are one recipe, and that is reported.
- **The challenger's choices**: the same 9 recipes, each with βs and βu on the grid {0, 0.02, 0.05, 0.1, 0.2, 0.4}
  logits (36 pairs, zero allowed, none negative): 324 recipes.
- **The inner choice**: each recipe replays every training player of the fold from their first answer; the recipe
  with the lowest mean over players of their mean log-loss wins; ties (within 10⁻⁹) go to the smaller change: the
  smaller sum of the two multipliers, then the smaller βs + βu.
- **The counts**: N is the player's earlier answers in the replay of that subject, n their earlier answers on the
  unit, both from 0 at their first row of the extract (from row 2: their whole history). After the update on an answer,
  the root's mean moves by βs × log((N + 2)/(N + 1)) and the unit part's by βu × log((n + 2)/(n + 1)); the variances
  do not move.
- **The outer test**: every player with 100 answers or more in the subject, held out in turn. Both arms are filtered
  on the test player's rows with their fold's chosen recipe. dᵢ as in 1.1, with the clip at 10⁻⁹. The sign-flip test as
  in 1.1. Verdict per subject: "enable" or "leave the current recipe", or "the measure cannot tell" under 5 players.
- **Reported beside the gate** (study B's interpretation, descriptive, never a second gate): each pair (Lᵢ comparator,
  Lᵢ challenger), the count improved, the mean gain; each fold's chosen recipe; the gain split per player into
  first-seen answers (the first answer on a unit) and returns, and into the first and second half of the player's
  answers; the same for the long-playing beginners (a first logged ability of 0 in the subject and 1,000 answers or
  more), named only by their answer count.

### 1.3 Where it differs from study B, and why

- **The inner choice holds the fold's pooled side**: the training players' answers are in the model their recipe is
  chosen on. A pooled side refitted per inner fold would cost one estimator run per training player per fold; REE-474's
  noise search makes the same choice. The outer test is not touched: the test player is out of everything.
- **Spreads and starting level are fitted once per fold without growth**, then the multipliers and slopes chosen on
  top (study B asks to re-estimate them together).
- **Not done**: the frozen basket of unseen specimens, the simulations with flat, rising and uneven skills, and
  independent anchor questions. The bank is the training players' fit, not a dated bank.

## 2. Results

The Answers tab read on 2026-12-11 at about 10:10 Manila, rows 2 to 16225 (newest row 2026-12-10 23:38): 16,224 rows
read through the canonical extract of `tools/sheetdata/`, 87 coral rows of two devices never signed in ("~anon", no
player, as the sheet's `readlog.gs` reads them) and 16 winks dropped: 16,121 answers the fit reads from 17 players;
corals 7,430 (17 players), fish 8,523 (13), sea slugs 168 (2). The run took 117 s (corals) and 89 s (fish) under the
machine slot; the extract was deleted after. The record: `tools/studies/ree474/results-b.json` (`studyb.py --check`:
ok). All [measured]. (A first run kept the two never-signed-in devices as players: corals +0.0005, 9 / 6, p 0.35, the
same verdict.)

### 2.1 The gate, per subject

| Subject | Held-out players | Mean gain dᵢ (nats per answer) | Better / worse | One-sided sign-flip p | Verdict |
| --- | --- | --- | --- | --- | --- |
| Corals | 15 | +0.00130 | 9 / 6 | 0.095 | **leave the current recipe** |
| Fish | 12 | +0.00057 | 8 / 4 | 0.326 | **leave the current recipe** |
| Sea slugs | 1 | – | – | – | **the measure cannot tell** |

Every sign pattern was enumerated (15 and 12 players). Each player's pair (comparator, challenger) is in the record.

### 2.2 What each arm chose

- **The comparator** (no growth) took the root noise × 1, 2 or 4 (corals 5, 4 and 6 folds; fish 4, 7 and 1) and the
  unit spread × 1 in every fold of both subjects: a wider unit spread never predicted the training players better.
  The fold's root noise was 0.0003 to 0.003 per answer for the corals (median 0.001) and 0.0001 to 0.0003 for the fish.
- **The challenger** took the same unit spread (× 1 everywhere), a root noise × 1 to 4 (corals × 1 in 5 folds and × 4
  in 10; fish × 1 to 4), and slopes in every fold: the corals βs 0.02 to 0.05 and βu 0.2 (0.4 in one fold); the fish
  βs 0.02 to 0.05 (0 in one) and βu 0.2 in all 12. So the training players are fitted better with growth, mostly at
  the unit: over a player's first 20 answers on a unit, βu × log 21 is 0.6 logits at 0.2 [arithmetic].
- **Exploratory**, on the first run (the never-signed-in devices still in, the corals' βu then at the grid's top, 0.4,
  in 12 folds of 15): the grid widened to 0.8 and 1.6 chose the same slopes in every fold, so that edge did not bind.

### 2.3 Beside the gate (descriptive, study B's interpretation)

| | Corals: mean, median, better | Fish |
| --- | --- | --- |
| First answer on a unit | +0.0023, +0.0012, 9 of 15 | +0.0023, −0.0037, 5 of 12 |
| Returns to a unit | +0.0012, +0.0013, 10 of 15 | +0.0005, +0.0002, 6 of 12 |
| First half of the player's answers | +0.0019, +0.0026, 10 of 15 | +0.0006, +0.0010, 8 of 12 |
| Second half | +0.0007, +0.0013, 9 of 15 | +0.0006, −0.0007, 5 of 12 |
| Long-playing beginners (first logged ability 0, 1,000 answers or more) | one, 1,072 answers: +0.0015 | one, 1,730 answers: +0.0011 |

## 3. Reading [inferred]

- **Study B's growth model does not pass its own gate on the whole log, in either subject.** Growth predicts held-out
  players better by about one thousandth of a nat per answer (corals +0.0013, fish +0.0006), for 9 of 15 coral and 8
  of 12 fish players: within chance (p 0.095 and 0.33). The current recipe stays, as study B's rule says on failure.
- **The training players ask for growth, the held-out ones do not gain from it.** Every fold chose a positive slope,
  mostly at the unit, and most a larger root noise. The noise already lets the filter follow a player who improves (REE-474
  section 10.3); the unit part follows a unit answer by answer. What the slopes add to the next answer is small.
- **It agrees with REE-474's re-run** (section 10.2: each player's own unit rate leans, 12 of 15 and 8 of 12, without
  passing): two forms of growth, one direction, neither beyond chance.
- **The long-playing beginners** (one a subject) gain a little from growth, not more than the others.
- **Not shown**: whether the band and the curve a growth model draws would read better to Pierre (a reader's question,
  REE-474 section 8, item 3); the frozen basket and the simulations of section 1.3 were not run.
