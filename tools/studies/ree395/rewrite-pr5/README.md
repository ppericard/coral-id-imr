# REE-395 rewrite, PR 5: the offline fit, coarse first

The scripts of PR 5 of the engine rewrite (the ordered PR list on REE-395, 2026-12-07). The results and their reading:
[docs/reviews/2026-12-07-engine-rewrite-pr5-fit.md](../../../../docs/reviews/2026-12-07-engine-rewrite-pr5-fit.md).
Offline only: nothing here is served, changes the app, writes the sheet or reaches it from a test (rules D1, L11, L12).
No file the game or the sheet loads reads `params.json` yet (`levelfit.py --check` fails if one names it).

**Inputs, private (rules D1, D2, L12).** The Answers tab of the sync sheet ("IMR Coral ID – RA progress" <!-- rename-app: keep -->),
read read-only through the Google Sheets connector, the replies saved in a folder outside the repository and deleted
after the run: columns C to G (`cg-*.json`), L (`l-*.json`), R to V (`rv-*.json`) and Y (`y-*.json`), in any row chunks.
Never read: column A (Name), B (Time), P (Typed) and X (Rejected tries). Each device id becomes D1, D2... in memory, in
order of first appearance, and never reaches the export; rows without a device (before the Device column) are left out.
**Public inputs**, from the checkout: `data.json` through `core.js` `gameOf` (the slate and the bonus genera),
`curation.json`, `quality.json`, `data/metrics.json`, `fish-game.json`, and `tools/taxonomy.json` `lineage`.

    node tools/studies/ree395/rewrite-pr5/prep.js <raw dir> <export.json>
    python3 tools/studies/ree395/rewrite-pr5/levelfit.py run <export.json> <report.json> [--subject <id>] [--params <params.json>]
    python3 tools/studies/ree395/rewrite-pr5/levelfit.py --check

- `prep.js`: the saved replies as rows (the unit, the species of the photo, its lineage, its tags, the names shown, the
  earlier answers of the device). The export stays outside the repository. The species of a row is its photos' as the
  game and the replays read it (`core.js` `stateTaxon`, every subject): a photo only down to the deepest taxon
  confirmed on its observation, its record's `ct` (docs/decisions/2026-12-09-taxon-counts-when-confirmed.md: Research
  Grade, two people, or the trusted expert, at every rank), so a photo confirmed at its genus alone gives no species.
  The lineage ranks above the unit come from the unit, the floor every photo reaches. The fit of 2026-12-07 read any
  coral photo's taxon, and the fish's and sea slugs' Species shown of the log (column V); a refit reads the new way.
- `levelfit.py run`: the fit and each level's acceptance test, with Q316's estimator (`tools/studies/q316/fit.py`:
  maximum marginal likelihood under the Laplace approximation). One clock, 40 minutes at most (rule L11).
- `params.json`: the fitted parameters, per subject and per level: the spread τ with its 95% interval, on or off with the
  reason and the test's figures, and for a level switched on each node's `[effect, variance, answers]` in logits of
  difficulty (positive: harder than its parent); and each step of the selection with what the decision rests on (below).
  No player label, name or answer. Each subject may also carry a `time` key, the time block (below): it is additive,
  and a reader of the levels reads them as before.
- `levelfit.py --check`: changes nothing; exit 1 when `params.json` disagrees with the repository, its time block
  included.

**The model.** One answer: `P(right) = g + (1 − g) σ(η)`, `g` the guess rate the game logged (`core.js` `guessOf`: 1 over the plausible names, which a `|k2` or `|k3` mode gives
when fewer than the names shown) and 0 for a name typed;
`η = c + b1 log(1 + earlier answers in the subject) + b2 log(1 + earlier answers on the unit) + a_player +
d_(player, unit) + f_format − Σ β_node`, the sum over the pooled levels switched in. `c` is the subject's root. Every
other part is a deviation of mean 0 with one spread per level, estimated from the answers. A node with no answer is 0
relative to its parent, with the level's spread as its uncertainty (Pierre's Q3 (a)).

**The levels, coarse to fine**, each tested on top of those already on: the units; the species of the photo under its
unit; each rank of the WoRMS lineage, broadest first; each photo tag (corals: view, quality, source, one or several
photos; fish: judged ease, phase, framing, whole fish). A level with one node, or with the partition of a level already
in the model or already tested in its family, has nothing to estimate. Within a family (the lineage ranks; the tags),
the selection is forward: every level is tested on the same base, the passing one with the smallest adjusted p switches on, the
others are tested again on top of it, and the selection stops when none passes. Two levels that carry one signal cannot
both switch on by passing on the same base.

**The acceptance test, declared before the real run** (`levelfit.py` `RULE`). Players are the unit (rule L12). Each
player with enough answers is left out in turn; the model is fitted with and without the level on the others; the
held-out player's answers are predicted one after the other, their own level and unit deviations filtered from their
earlier answers only, the same way on both sides. The gain is the player's mean next-answer log-loss without the level
minus with it. A level switches on only when all three hold:

1. at least 5 players with at least 100 answers in the subject exist (rule L11's default gate; else "the measure cannot
   tell");
2. its spread on the whole log is above 0.02 logits (Q316's boundary: under it the model is the one without the level);
3. the mean gain over the players is positive and the sign-flip test over the players, one-sided 5%, corrected within
   the level's family (a subject's lineage ranks are one family, its tags another) by Westfall and Young's
   **step-down max-T** (Pierre, 2026-12-08 05:17: «ok pour max-T, relance l'ajustement»), rejects chance.

**Step-down max-T** (`levelfit.py` `maxt`; Westfall & Young 1993, in the form of Ge, Dudoit & Speed 2003, equation 15
and Box 2). At one step of a family's selection, each open level has one gain per tested player, the players in one
order, and its statistic is the t of those gains. Every level is flipped by the same sign pattern of the players: a
player's gains move together, so the dependence between the levels (nested ranks split the answers almost the same
way) is kept, where Holm's bound ignores it. Ordered by their observed t, the r-th level's adjusted p is the share of
patterns whose largest t among the levels from the r-th on reaches its observed t, never below the one before it, nor
below the adjusted p of the level switched on at the step before. All 2^n patterns are counted up to 16 players (exact);
past that, 9,999 seeded draws of Python's own generator. A level's own p (over itself alone) is kept for reading.

**What `--check` re-applies (the W27 restart of REE-399).** Before, `params.json` kept the decision's figures rounded,
so `--check` could only check that the record agreed with itself. Design: record what the rule decides on, at full
precision, and nothing more; `--check` runs the same rule on it. Each step of `selection` keeps, for every open level,
`[id, spread, the per-player gains, passes]`, the spread and the gains as Python writes a float (exact on reading
back). `--check` (standard library only, like `maxt`) recomputes each step's t, p and adjusted p, each level's
verdict, the level switched on and the floor of the next step, and fails on any difference with the record; it also
fails when a level's reading (its rounded spread, mean gain, p, adjusted p, players better and worse) is not what its
last recorded figures give. The gains are one unlabeled figure per tested device and test (a difference of two mean
log-losses), no label, no answer. The cost: `params.json` grows from 25,629 to 30,962 bytes (+21%), the recorded steps
2,939 bytes for the corals and 3,754 for the fish.

`levelfit.py run` takes the machine slot (rule W24, `tools/slot.py`); `--check` does not.

What is structural and what is a choice: the note's section 2.

Tests: `tests/ree395rw5.test.js` (the loader on made-up rows; `--check` on the committed file and on changed copies,
the rule applied again to the recorded gains included; the forward selection, `tests/ree395rw5_select.py`; max-T
against Holm on simulated nested levels, `tests/ree395rw5_maxt.py`; with numpy and scipy, `tests/ree395rw5_check.py`:
known spreads recovered, a spread of 0 off, a real level on, a level drawn at random rejected).

## The time block (REE-406, lane T1)

Response time is a dimension of the engine's model (REE-406): an answer is observed twice, right or wrong and its
seconds (or its enlarging mark), each with its own likelihood, and one joint update moves every part of the state. The
model, the study and its verdicts: `docs/reviews/2026-12-08-response-time-dimension.md` on the study's branch (PR
#1836, not merged), sections 2.1, 3 and 4. This block is lane T1 of its section 4: the fit's side of it. The core
reads the block's served form (T2: `core.js` `stateObs`, `stateTime`; its step is this tool's `step`, to the last digit,
in `tests/statetime.test.js`); the served model (T4: `../switchon/served.js` `timeOf`, `tests/statetimesrv.test.js`)
writes that form from this block, with only the parts it judged; the replay (T3) is a later lane.

Pierre's answer to the study's Q1, 2026-12-08: «ok». The state is switched on with the time observed from day one, and
its links to the ability start at 0. Each link switches on, subject by subject, at the refit where its acceptance test
passes. His view on Q2 (whether a right but slow answer may lower the level), **not a decision**: «Je suis pas sûr. Pour
moi, le temps des réponses informe surtout sur la difficulté (générale ou pour le joueur), mais une question juste reste
une question juste, sauf si on est dans un mode time attack». **A player-side link (L_right, L_wrong, gamma) whose test
passes here is recorded "on", and goes back to Pierre (Q2) before anything switches it on in the engine.**

    node tools/studies/ree395/rewrite-pr6/prep.js <raw dir> <pr6 export.json>
    python3 tools/studies/ree395/rewrite-pr6/folds.py <pr6 export.json> <folds.json>
    node tools/studies/ree395/rewrite-pr5/timeprep.js <raw dir> <folds.json> <time export.json>
    python3 tools/studies/ree395/rewrite-pr5/timefit.py run <time export.json> [--params <params.json>] [--subject <id>] [--jobs N]
    python3 tools/studies/ree395/rewrite-pr5/timefit.py --selftest

- **Inputs**: PR 6's private replies (columns B to O, R to W and Y; never A, P, Q or X), on the rows the levels were
  fitted on, and PR 6's folds. All three files stay outside the repository.
- `timeprep.js`: PR 6's rows with the seconds, the enlarging mark, the format cell of the time, and the state's chance
  before each answer (PR 6's own functions); per subject, each test player's fold with its two process noises, and the
  fit on every player with the noises estimated on every player. It takes the machine slot.
- `timefit.py run`: the four families of the study, each with the fit's acceptance test, then the block's numbers. It
  writes each subject's block into `params.json` as its `time` key and leaves the rest of the file as it is. It
  refuses an export of other rows than the levels'. At each run it checks that its own state, with the answer alone,
  gives PR 6's chances (0.0002 at most). It takes the machine slot and one 40-minute clock (rule L11). A refit of the
  levels (`levelfit.py run --params`) drops a subject's time block: run the four commands again after it.

**The acceptance rule** (`timefit.py` `RULE`, `time_rule` in `params.json`), the study's section 2.1 as declared before
its run. Players are the unit (rule L12), the device their stand-in. A test player has at least 100 answers the fit reads.
Every estimated number of a test player's model comes from the other players: the pooled side (PR 6's fold), the
process noises, the time side and each link's size (the value that predicts the others' next answers best, 0 tried
too). The gain is a test player's mean loss without the part minus with it. A part switches on when the mean gain is
positive and the one-sided sign-flip test over the players, corrected within its family by step-down max-T
(`levelfit.py` `maxt`), is at 5%; forward selection within a family. A test player with no observation a family is
judged on (no timed answer, as when every answer is typed; no mark; no judged answer) is left out of that family's
steps, for every part at once, and the gate applies to the players left. Under 5 test players, or for the two enlarging
families under 5 test players with 10 enlarged answers, the measure cannot tell and the parts are off.

| Family | Part | What it is | Judged on |
| --- | --- | --- | --- |
| time side | `U` | the unit's own time intensity | the test players' seconds: one-step-ahead negative log-likelihood per timed answer |
| | `P` | each photo's own time intensity, on top | the same |
| time links | `R` | L_right: a right answer's seconds move the ability (≥ 0) | the test players' next answers: log-loss per answer |
| | `W` | L_wrong: a wrong answer's seconds move it (either sign) | the same |
| | `X` | kappa: a time intensity counts as difficulty (≥ 0; testable with `U` or `P` on) | the same |
| enlarging side | `EP` | each photo's propensity to be enlarged | the test players' marks, per marked answer |
| enlarging links | `E` | gamma: enlarging moves the ability, against the player's habit (≥ 0) | next answers |
| | `EX` | kappa_e: a photo's propensity counts as difficulty (≥ 0; testable with `EP` on) | next answers |

The time channel reads an answer with seconds, a name chosen (not typed) and no photo enlarged. Conventions, one
constant each: Huber's 1.345 for the tails of the time's noise, 20 answers for a format cell's own mean, the links'
search range 0.003 to 1, 10 enlarged answers for a test player to inform the enlarging families.

**The block's fields** (`subjects.<id>.time`; aggregates only, no player label, no answer):

- `log`: the rows it was fitted on (`--check`: those of the levels). `levels`: the pooled levels the state read (`--check`:
  those switched on).
- `answers`: counts of the subject's rows (`all`, `seconds`, `timed` for the time channel, `typed`, `marked`, `enlarged`).
  `players`, `tested_players`, `enlarging_players` (test players with 10 enlarged answers), `verdict` (`null`, or "the
  measure cannot tell" with nothing tested). `state_check`: the largest difference with PR 6's chances.
- `cells`: per format cell (`core.js` `fmtCell`), `[mean log seconds of a right answer, of a wrong answer, right answers,
  wrong answers]`; a mean is `null` under 20 answers, and the subject's own (`cell_default`, right then wrong) stands in.
  The means are net of the links on.
- `sigma`: σ_t, the scale of an answer's log seconds around its prediction. `pace`: the players' pace, its spread `sd`
  and its process noise `noise` per timed answer (the answer clock, rule L1).
- `enlarging` (when the enlarging families can tell, else `null`): `base` (the logit of enlarging), `eta_mean` (the
  ability's mean the link is centred on), `habit` (`sd`, `noise`).
- `parts`: one per part above, `{id, family, name, on, why}` and
  - `sd` (`U`, `P`, `EP`): the level's spread; `size` (the links): the link's size. Both are fitted on every player, the
    pooled side and the noises held at the fit on every player, on top of the parts on, so a part that is off keeps
    its estimate. When a time link is on, the time side is fitted again with it, and the spreads of the intensities
    on, σ_t, the pace and the nodes all come from that fit;
  - `test`: the figures of the last step it was tested at: `players`, `gain` (nats; per timed answer, marked answer or
    next answer), `gain_ci95`, `p` (its own one-sided sign-flip p), `p_maxt` (adjusted), `better`, `worse`; for a link
    also `size_folds` (the median, least and largest of the sizes found on the other players), `zero_folds` and
    `train_gain` (the median gain where each size was chosen). A part whose step kept fewer than 5 players ("the
    measure cannot tell") has `players` only, beside a link's sizes;
  - `nodes` (`U`, `P`, `EP` when on): `{node: [mean, variance, answers]}`, the unit (`U`) or the photo file (`P`, `EP`); a
    node with no answer is 0 with the level's spread.
  - `why`: "held-out gain beyond chance", "held-out gain within chance", "not testable on this base" or "the measure
    cannot tell".
- `selection`: per family, each step `{on, tested: [[part, the per-player gains at full precision, passes]],
  not_testable}`. `levelfit.py --check` applies `RULE` to these gains again (`timefit.py` `check_block`): each verdict,
  the part switched on at each step, the open parts and those not testable, the parts on, each reading, the gates, and
  the nodes (only for parts on, units in `data/units.json`, no player label, a variance within the level's spread).
  It also fails when `time_rule` is not `RULE`.

**The first run** (rows 4268 to 11748, the levels' extract) [measured]. Its verdicts are the study's: corals, the
unit's time intensity on (gain +0.0264 nats per timed answer, 10 of 10 players, adjusted p 0.001), each photo's off,
every time link off (L_right 0.65 and 0.85 before and after max-T, L_wrong 0.73 and 0.85, kappa 0.045 and 0.13), the
photos' enlarging propensity on (+0.0035 per marked answer, 7 of 10, 0.008), gamma and kappa_e off; fish, the unit's
time intensity on (+0.0383, 9 of 9, 0.004), the rest of the time side and every time link off, the enlarging families
"the measure cannot tell" (one test player with 10 enlarged answers); sea slugs, "the measure cannot tell". The state
gave PR 6's chances to the last digit in both subjects. About 40 s on three processes.

Tests: `tests/ree395rw5.test.js` (the file read and written again byte for byte, and without the block what today's
readers read; `--check` on the committed block and on changed copies), `tests/ree395rw5time.test.js`, tagged slow
(`timefit.py --selftest`: the joint update with the answer alone is `stateStep`'s; on made-up players, a planted link
and a planted unit intensity switch on, every fold finding the link with its sign, and with nothing planted nothing
switches on; `check_block` accepts both records; a test player who types every answer is left out of the time side's
steps and kept in the links'; with the link on, the unit's spread written is the refitted time side's; `write_params`
refuses NaN and Infinity). A link's size is the value that predicts the others' next answers
best, not an estimate of a planted value: on the made-up players it lands at or above it.

**Limits.** The device is the players' stand-in: one player can use several devices. Rows logged before the Device column
(sheet row 4268) are not read, so the earlier-answers counts start there. The model has no part for the specimen or the
photo: a species' part holds what its photos share, and the stock is the same for the held-out players.
