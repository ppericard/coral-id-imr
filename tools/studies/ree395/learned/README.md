# REE-407: what a bar for "learned" on the engine's estimate would mean on the real log

The script behind [docs/reviews/2026-12-08-learned-level.md](../../../../docs/reviews/2026-12-08-learned-level.md)
(REE-407, part of REE-395). Offline only: nothing here is served, changes the app, writes the sheet or reaches it from
a test (rules D1, L11, L12). It builds nothing in the engine: it reads the player state of `core/ability.js`
(`stateParts`, `stateStep`), switched off.

**Inputs, private (rules D1, D2, L12).** The export of [PR 6's prep](../rewrite-pr6/README.md) with the observations
of [the photo memory's prep](../photo-memory/README.md) (the Answers tab read read-only through the Google Sheets
connector: columns B to O, R to W and Y; never column A, P, Q or X), and the folds of PR 6's `folds.py`. Both stay
outside the repository and are deleted after the run. **Public inputs**, from the checkout: `core.js`, the photo
records, `tools/studies/ree395/photo-memory/state.json` and the two tools it builds on.

    node tools/studies/ree395/rewrite-pr6/prep.js <extract.json> <export.json>
    node tools/studies/ree395/photo-memory/prep.js <export.json> <export-ob.json>
    python3 tools/studies/ree395/rewrite-pr6/folds.py <export.json> <folds.json>
    node tools/studies/ree395/learned/learned.js <export-ob.json> <folds.json> [--json <report.json>]
    node tools/studies/ree395/learned/learned.js --check

- `learned.js`: replays each test player (100 answers or more) with the pooled side fitted on the other players and
  the model Pierre chose for the switch-on (PR 6's fit; for the corals the photo memory without its shrinkage), reads
  the state's parts before every answer, and stops if its own step and the core's replay differ on any answer. Its
  header holds the estimate, the rules and the readings, declared before the run. It takes the machine slot (rule
  W24).
- `results.json`: the run's aggregates. Players are P1, P2… by their number of answers, per subject; no device label,
  no answer. `--check` reads it against the script's own rules and constants (no data needed).

**The estimate.** For a player and a unit: the chance the state gives a question on that unit with a photo never met,
no guess, no lapse, no format part, the species at its unit's mean; the same with the species level's spread folded
in, for the hardest tenth of the species, and from the player's answers on that unit alone. **The rules compared**: the
estimate at or above 0.80, 0.90 or 0.95 (P), the same from the unit's own answers (O), a bar with a stated certainty
(C90@90: 90% sure the chance is at least 0.90), and the hardest tenth at 0.90.

**The readings**: what players reach on observations never met, by player, by band of the estimate and on the harder
quarter of photos; right minus expected after a break; what each rule awards in the extract and at its end, and what
later first-sight answers show; and each rule in the model's own world (a settled level that gives a known chance, a
unit of average difficulty, the question mix of the log), a mechanics reading in the sense of rule L11.

Tests: `node --test tools/studies/ree395/learned/learned.test.js` (the estimate by hand, the rules' nesting, the own-answers part, the world on a
made-up model, the cells' statistics, `results.json`). It lives here, not in `tests/`: the unit suite does not run it (REE-471), so run it with the study.

**Limits.** PR 6's (the device is the players' stand-in; rows before sheet row 4268 are not read; the pooled side is
fitted on the whole period and moves with the test player's answers in the replay). The two noises and the memory's
two numbers are those of the photo memory's `state.json`, estimated on every player. The model's world is one
scenario and has no learning in it.
