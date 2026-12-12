# REE-395, the state's photo memory: estimated and judged by a replay of the real log

The scripts behind the photo-memory part of the player state (Pierre, 2026-12-08 05:21 Manila; the
[decision](../../../../docs/decisions/2026-12-08-photo-memory-part.md)). The results and their reading are the addendum
of [the PR 6 note](../../../../docs/reviews/2026-12-08-engine-rewrite-pr6-state.md#8-addendum-the-photo-memory-part).
Offline only: nothing here is served, changes the app, writes the sheet or reaches it from a test (rules D1, L11, L12).
The part itself is in `core/ability.js` (`stateParts`, `stateMem`), switched off with the state.

**Inputs, private (rules D1, D2, L12).** The export of [PR 6's prep](../rewrite-pr6/README.md) (the Answers tab read
read-only through the Google Sheets connector, players as P1, P2... from column A, never P, Q or X) and the folds of PR 6's `folds.py`, both kept outside
the repository and deleted after the run. **Public inputs**, from the checkout: the photo records (`data.json`,
`data/cand.json`, `fish-game.json`, `fish-photos.json`, `data/fish-cand.json`, the sea slugs' two), `core.js`, PR 5's
and PR 6's tools.

    node tools/studies/ree395/rewrite-pr6/prep.js <extract.json> <export.json>
    node tools/studies/ree395/photo-memory/prep.js <export.json> <export-ob.json>
    python3 tools/studies/ree395/rewrite-pr6/folds.py <export-ob.json> <folds.json>
    node tools/studies/ree395/photo-memory/replay.js <export-ob.json> <folds.json> [--json <report.json>] [--state <state.json>]
         [--baseline v1|live] [--weigh answers|players]

`--weigh` (PR 6's `meanLoss`): how the search weighs the others' answers, pooled (`answers`, the default) or each
player's mean then the mean over the players (`players`, the first run of REE-478's refit, never served). `state.json`'s `unshrunk`
records the weighting (`weigh`) and the other weighting's four numbers on every player (`other`).

- `prep.js`: what each answer's memory is of. A photo's record names its observation (a colony, an iNaturalist
  observation); a question shows one observation, in one to three photos, and a memory is of it, as the draw counts a
  colony seen whatever view was shown.
- `replay.js`: the estimate and the judge. Its header holds the rules, declared before the real run: the four
  predictions, how the memory's spread and rate are estimated, the shrinkage, and the bar. It reads the `pure` fit of
  PR 6's folds (the model PR 6's state starts from). Its today arm runs the frozen baseline `--baseline` names (`v1` by
  default; `live`: the checkout's `core.js`; [tools/baseline/](../../../baseline/README.md)). It takes the machine slot
  (rule W24).
- `state.json`: per subject, the part the answers keep (`part`, null for none), the bar as measured, the same reading
  of the arm without the shrinkage (`unshrunk`, exploratory), and the model the state starts from. Aggregates only.

**How the memory's numbers are estimated.** PR 5's marginal-likelihood fit cannot give the spread: on simulated
answers shaped like the log (one answer in five a return, a true spread of 1.0) it returns 0.10, and its objective
falls as the spread grows. So the spread and the rate are estimated as PR 6 estimates the process noises, by what
predicts the other players' answers, read on their returns. A model with a memory of spread s is PR 6's fit times
k = sqrt(1 + (pi / 8) s^2): the chance on a photo never shown stays the fit's own. The spread is then shrunk toward 0
by the players' own gains on their returns (the empirical-Bayes factor 1 - 1 / t^2, t the mean gain over its standard
error, players as the unit): few returns, or gains no clearer than their noise, keep nothing.

**To take the arm without the shrinkage instead** (a decision, not this tool's): `unshrunk.estimate` is its
`[root noise, unit noise, spread, rate]` on every player; its model is PR 6's `state.json` with every mean and spread
times `unshrunk.k`, every node's variance times its square, the two noises as given, and `p.photo = [spread, rate]`
(`replay.js` `modelOf`).

Tests: `tests/statemem.test.js` (the part's arithmetic and clock, the replay with and without it, the switch off, a
simulated memory effect recovered and none where there is none, the bar, `state.json`).

**Limits.** PR 6's (the device is the players' stand-in; rows before sheet row 4268 are not read; the pooled side is
fitted on the whole period). The memory's numbers are estimated with the pooled side held, on players whose answers
are already in it. The shrinkage reads the players with 10 returns or more: seven for the corals, two for the fish.
