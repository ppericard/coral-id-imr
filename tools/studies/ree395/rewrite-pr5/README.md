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
  earlier answers of the device). The export stays outside the repository.
- `levelfit.py run`: the fit and each level's acceptance test, with Q316's estimator (`tools/studies/q316/fit.py`:
  maximum marginal likelihood under the Laplace approximation). One clock, 40 minutes at most (rule L11).
- `params.json`: the fitted parameters, per subject and per level: the spread τ with its 95% interval, on or off with the
  reason and the test's figures, and for a level switched on each node's `[effect, variance, answers]` in logits of
  difficulty (positive: harder than its parent). Aggregates only, no player data.
- `levelfit.py --check`: changes nothing; exit 1 when `params.json` disagrees with the repository.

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
the selection is forward: every level is tested on the same base, the passing one with the smallest p switches on, the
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
3. the mean gain over the players is positive and the sign-flip test over the players, one-sided 5%, Holm-corrected
   within the level's family (a subject's lineage ranks are one family, its tags another), rejects chance. At each
   step of the forward selection the open levels are corrected together, Holm's step-down: the j-th level switched on
   in a family of m is held to 5% / (m − j), and its Holm p is never below the one before it. `params.json` keeps
   every step (`selection`: each open level's spread, gain, p, Holm p and verdict), rounded, for reading.

The decision is the fit's, made at full precision when it runs. `--check` does not apply RULE again to the rounded
figures, so their rounding does not matter to it: it checks that the record agrees with itself (each step switches on
at most one level, recorded as passing; the steps follow in order; the levels on are exactly those switched on).

`levelfit.py run` takes the machine slot (rule W24, `tools/slot.py`); `--check` does not.

What is structural and what is a choice: the note's section 2.

Tests: `tests/ree395rw5.test.js` (the loader on made-up rows; `--check` on the committed file and on changed copies;
with numpy and scipy, `tests/ree395rw5_check.py`: known spreads recovered, a spread of 0 off, a real level on, a level
drawn at random rejected).

**Limits.** The device is the players' stand-in: one player can use several devices. Rows logged before the Device column
(sheet row 4268) are not read, so the earlier-answers counts start there. The model has no part for the specimen or the
photo: a species' part holds what its photos share, and the stock is the same for the held-out players.
