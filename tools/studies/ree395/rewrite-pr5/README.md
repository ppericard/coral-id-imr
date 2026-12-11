# REE-395 rewrite, PR 5: the offline fit, coarse first

The scripts of PR 5 of the engine rewrite (the ordered PR list on REE-395, 2026-12-07). The results and their reading:
[docs/reviews/2026-12-07-engine-rewrite-pr5-fit.md](../../../../docs/reviews/2026-12-07-engine-rewrite-pr5-fit.md).
Offline only: nothing here is served, changes the app, writes the sheet or reaches it from a test (rules D1, L11, L12).
No file the game or the sheet loads reads `params.json` yet (`levelfit.py --check` fails if one names it).

**Inputs, private (rules D1, D2, L12).** The canonical extract of the sync sheet's Answers tab
("IMR Coral ID – RA progress" <!-- rename-app: keep -->), made by [tools/sheetdata/](../../../sheetdata/README.md) from
its fixed fetch plan through the Google Sheets connector, outside the repository and deleted after the run: every row from the first answer,
those before the Device column included, never P (Typed), Q (Retyped right) or X (Rejected tries). **The player is the
unit** (REE-481, REE-482; rule D2 lets agents read the names, only what is committed is anonymous): each answer is
linked to its player as P1, P2..., a player's devices joined (`prep.js` `playerKey`); no name reaches the export. Of the
extract `prep.js` reads columns C to G, L and R to V. The export records the rows read, kept and dropped by reason
(`read`, the extract's own beside it), printed at each run; `prep.js --check <export.json>` fails when that record is
missing or does not add up.
**Public inputs**, from the checkout: `data.json` through `core.js` `gameOf` (the slate and the bonus genera),
`curation.json`, `quality.json`, `data/metrics.json`, `fish-game.json`, and `tools/taxonomy.json` `lineage`.

    node tools/studies/ree395/rewrite-pr5/prep.js <extract.json> <export.json>
    python3 tools/studies/ree395/rewrite-pr5/levelfit.py run <export.json> <report.json> [--subject <id>] [--params <params.json>]
    python3 tools/studies/ree395/rewrite-pr5/levelfit.py --check

- `prep.js`: the saved replies as rows (the unit, the species of the photo, its lineage, its tags, the names shown, the
  earlier answers of the device). Every quiz question is a row, a Find the X included (its own format, `find`); a wink
  and a live answer are not. The photo-side keys read the photos of the unit asked (`keyPhotos`: a Find the X's tile,
  below). The export stays outside the repository. The species of a row is its photos' as the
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
  No player label, name or answer. Each subject may also carry a `time` key, the time block (below), and an `inert`
  key, the inert levels (below): both are additive, and a reader of the levels reads them as before.
- `levelfit.py --check`: changes nothing; exit 1 when `params.json` disagrees with the repository, its time block and
  its inert levels included.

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

Tests: `node --test tools/studies/ree395/rewrite-pr5/levelfit.test.js` (the loader on made-up rows; `--check` on the committed file and on changed copies,
the rule applied again to the recorded gains included; the forward selection, `test_select.py`; max-T
against Holm on simulated nested levels, `test_maxt.py`; with numpy and scipy, `test_check.py`:
known spreads recovered, a spread of 0 off, a real level on, a level drawn at random rejected). It lives here, not in `tests/`: the unit suite does not run it (REE-471), so run it with the study. The helpers `test_*.py` sit beside it.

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

    node tools/studies/ree395/rewrite-pr6/prep.js <extract.json> <pr6 export.json>
    python3 tools/studies/ree395/rewrite-pr6/folds.py <pr6 export.json> <folds.json>
    node tools/studies/ree395/rewrite-pr5/timeprep.js <extract.json> <folds.json> <time export.json>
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

Tests: `levelfit.test.js` (the file read and written again byte for byte, and without the block what today's
readers read; `--check` on the committed block and on changed copies), `timefit.test.js`, tagged slow
(`timefit.py --selftest`: the joint update with the answer alone is `stateStep`'s; on made-up players, a planted link
and a planted unit intensity switch on, every fold finding the link with its sign, and with nothing planted nothing
switches on; `check_block` accepts both records; a test player who types every answer is left out of the time side's
steps and kept in the links'; with the link on, the unit's spread written is the refitted time side's; `write_params`
refuses NaN and Infinity). A link's size is the value that predicts the others' next answers
best, not an estimate of a planted value: on the made-up players it lands at or above it.

## The inert levels (REE-395, REE-412)

Two levels the fit judges with its acceptance test, beside the served ones, as the time block does: each recorded on
or off with its figures in a subject's `inert` key. Nothing here switches a level on in what is served: that goes
through a refit of the levels (`levelfit.py run`) and a rules version, later.

- **The Find the X's own format node** (`fmt:find`, family "formats"). Pierre, 2026-12-09 13:09 Manila: «le moteur ne
  devrait pas partir du principe qu'on cherche à trouver des noms à partir de photos. On veut apprendre des
  concepts/unités, et il y a plusieurs manières de le faire, incluant des formats avec juste des photos»; 13:11: «C'est
  pas forcément les mêmes mécanismes d'apprentissages et de reconnaissances». So a Find the X is a row of the fit
  (`prep.js` `LEFT_OUT` no longer holds it) with a node of its own in the formats' part (`factor('fmt')`, the formats'
  estimated spread), tested against a Find the X taken as a name chosen among four (`FMT_AS`: the same guess rate and
  number of alternatives; with the root in the model, a format with no node would only become the reference).
  **The guess** is the one the game logged (`core.js` `guessOf`: 1 / 4 for four tiles): PR 7's computed guess (#1851)
  is on `main` switched off (its test did not pass), so the node absorbs what the logged guess misses (`levelfit.py`
  `GUESS`). Reading the computed guess here waits for the refit at which it switches on: it needs `guess.json`'s table
  and each row's units offered, not one line.
  **The photo-side keys** of a Find the X read the asked unit's tile, not the first photo shown: the game logs that tile
  alone in Photos (`quiz.js` `answer`, since #885), and `prep.js` `keyPhotos` gives no photo-side key to a Find the X
  row that logs anything else. The species, the tags, the photo memory (`../rewrite-pr6/prep.js`) and the time block's
  photo intensity (`timeprep.js`) read it. On the levels' rows, each of the 35 Find the X logs one photo, of the unit
  asked [measured].
- **The observer** (`observer`, family "photos", beside the tags). Pierre, 2026-12-09 08:51, on the observer as a photo
  grouping level: «Oui, ça ça peut être une bonne idée»; 08:50: «je veux justement que le moteur soit entièrement
  automatique et mathématique, en éliminant le maximum d'exceptions et de paramètres en durs». So it is a level like the
  tags, never an exception in the draw, and it switches on only through the test. A photo's observer is its
  iNaturalist observation's observer, else its source as its record credits it (`observers.py`; the logins are not in
  the photo records, so it asks iNaturalist's API v2, 200 observations a request, rule C7). Pierre's own photos are one
  observer like any other. A question's observer is the one its photos share; photos of several, or one without a
  record, give none. Each observer is an anonymous id (`o:` and 12 hex digits of a hash): the map from photos to ids
  stays private like the export, and a node is written only for a level switched on.

    node tools/studies/ree395/rewrite-pr5/prep.js <extract.json> <export.json>
    python3 tools/studies/ree395/rewrite-pr5/observers.py <export.json> <observers.json>
    python3 tools/studies/ree395/rewrite-pr5/levelfit.py inert <export.json> <report.json> --observers <observers.json> [--subject <id>] [--params <params.json>]

`levelfit.py inert` reads the levels' rows (it refuses an export of other rows) with the Find the X's rows in, and
fits on top of the levels on in `params.json`, which it does not select again. The formats' family first; then the
photos' family (the tags and the observer: the tags are tested again beside it so that step-down max-T runs over the
whole family; their served verdicts stay as they are), on top of the formats' verdict. Same `RULE`, same forward
selection. It takes the machine slot and one 40-minute clock. A refit of the levels drops the block: run it again.
`prep.js` `LEFT_OUT` is also what PR 6's rows call `fit` (`../rewrite-pr6/prep.js`): its next run fits the Find the X
rows too, so the state's pooled side and the levels keep reading the same rows. Nothing was run again here.

**The block** (`subjects.<id>.inert`; aggregates only): `log`, `base` (the levels on it was fitted on; `--check`: those
beside it), `guess`, `answers` (`all`, `find`, `find_right`, `observed`: rows with an observer, `observers`),
`players`, `tested_players`, `verdict`, `levels` (each level of the two families, in the form of the served levels:
`on`, `why`, `tau`, `ci95`, `test`; for `fmt:find`, `tau` is the formats' spread), `find` (the Find the X's node
`[effect, variance, answers]` at the fit where it has one, whatever its verdict; `null` without an answer) and
`selection` (per family, each step's `[id, spread, the per-player gains at full precision, passes]`). `--check`
(`check_inert`) applies `RULE` to the recorded gains again, and fails on another base, other rows, another guess, a
node of a level off, or a node that is not a format or an anonymous observer id.

**The first run** (rows 4268 to 11748, the levels' extract; 7,472 rows, 35 of them Find the X) [measured]:

| Subject | The Find the X's node | The observer |
| --- | --- | --- |
| Corals (10 test players) | no Find the X answer: nothing to estimate | **off**: τ 0.27 [0.12, 0.60] over 177 observers; gain +0.0010 nats, 8 better, 2 worse, p 0.16, max-T 0.43 (within its family of five) |
| Fish (9) | **off**, spread at 0: the formats' τ 0.005 [0, 0.51]; node +0.0001 (30 answers, 29 right); gain 0.0000, p 0.42 | **off**, spread at 0: τ 0.005 [0, 0.30] over 390 observers; gain 0.0000, p 0.23, max-T 0.65 |
| Sea slugs (1) | the measure cannot tell (5 answers, all right; node +0.28, variance 0.43) | the measure cannot tell (τ 0.006 over 81 observers) |

Every tag stays off beside the observer. The corals' tags have the same own p as the served record (the same rows): the
source 0.050, now 0.19 after max-T over five levels (0.157 over four). About 270 s under the machine slot.

Tests: `levelfit.test.js` (`prep.js` on made-up rows: a Find the X is a row with its tile's keys, one with
another photo logged has none; `observers.py` on made-up records and a made-up client: one batched request, an
observation's URL and its bare id one observer, the admin's own photo an observer like any other, ids only; `--check`
on the committed blocks and on changed copies; with numpy and scipy, `test_inert.py`: on made-up players, a
planted observer spread and a planted Find the X offset switch on, the node finding the offset, and with nothing
planted both stay off).

**The held-out filter's other inputs (REE-474).** `predict(rows, M, facs, side)`: with no `side` it is the filter
above, to the last digit. `side.q` is the two process noises (root, unit) a part's variance grows by before each answer
that reads it; `side.trace` receives the filter's state after each answer. A factor `slope:<count>` is a player's own
slope on the log of 1 + a count of their practice (`weight`), a part of the player's side (`player_side`) the filter
moves like the level. [`../../ree474`](../../ree474/README.md) judges them; no level of `params.json` reads them. A factor `own:<key>` is a
player's own part at each node a row's `own[<key>]` names (a pair offered, a species below the unit), on the player's
side like the unit deviations; `pair` and `kind` are pooled levels (the pooled closeness of a pair offered; a kind under
its unit). [`../../ree495`](../../ree495/README.md) judges them (REE-496 to REE-500); no level of `params.json` reads them.

**Limits.** The device is the players' stand-in: one player can use several devices. Rows logged before the Device column
(sheet row 4268) are not read, so the earlier-answers counts start there. The served levels hold no part for the specimen or the
photo: a species' part holds what its photos share, and the stock is the same for the held-out players. `factor` knows
the specimen (`obs`), the photos shown (`photo`) and the hand-made Key groups (`key:<rank>`) as levels; they are judged
beside the served ones by [`../photo-part`](../photo-part/README.md) (REE-437: the corals' specimen passes on rows 4268
to 11748, nothing on rows 11748 to 15974; none is switched on). `regression` knows one regression part, `desc`: the
photos' descriptors (judged ease, tags, view, quality, crop) times fitted weights drawn around 0 with one fitted
spread, the prior mean of a photo part, judged by [`../photo-prior`](../photo-prior/README.md) (REE-494).

**A node's variance in `--check`** (`node_bad`, REE-437). A recorded node `[effect, variance, answers]` must be a
variance the fit can give. The estimator takes the observed curvature, and under a guess a right answer can take some
away (at most 1/4, the supremum over the guess and the chance), so a node of n answers may stand above its level's
spread squared, up to tau² / (1 − n tau² / 4) while that is positive. The bound was tau² plus 1% before; a specimen node
of one or two answers stood 1 to 3% above it. Never stricter than before, so `params.json` passes as it did.
