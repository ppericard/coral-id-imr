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

Filled in after the run.
