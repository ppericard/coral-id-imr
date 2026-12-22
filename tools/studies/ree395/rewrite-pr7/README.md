# REE-395 rewrite, PR 7: the computed guess, judged by a replay of the real log

The scripts of PR 7 of the engine rewrite (the ordered PR list on REE-395, 2026-12-07): the guess part of the player
state's chance computed from what the player could not rule out among the names offered, in place of 1 / the
plausible choices (`model.js` `plausibleK`). The results and their reading:
[docs/reviews/2026-12-09-engine-rewrite-pr7-guess.md](../../../../docs/reviews/2026-12-09-engine-rewrite-pr7-guess.md).
Offline only: nothing here is served, changes the app, writes the sheet or reaches it from a test (rules D1, L11,
L12). The guess itself is in `core/ability.js` (`stateGuess`, `guessQ`), read only from a model that carries the block
`gs`. The refitted coral model carries it.

**Inputs, private (rules D1, D2, L12)**: PR 6's export and folds, made as
[../rewrite-pr6/README.md](../rewrite-pr6/README.md) says (the Answers tab read read-only, columns B to O, R to W and
Y, and A for the player; never P, Q or X; players as P1, P2..., in memory only), kept outside the repository and deleted after the run.
**Public inputs**, from the checkout: `../rewrite-pr6/timereplay.js` `replayInputs` (the models selected by the
subject's current rules, including their photo memory), `../rewrite-pr5/params.json`, the content files and
`tools/ratedworld.js` (the units' forms as the game reads them).

    node tools/studies/ree395/rewrite-pr6/prep.js <extract.json> <export.json>
    python3 tools/studies/ree395/rewrite-pr6/folds.py <export.json> <folds.json>
    node tools/studies/ree395/rewrite-pr7/replay.js <export.json> <folds.json> [--json <report.json>]
         [--guess <guess.json>] [--baseline v1|live]

- `guess.js`: the estimate, pure functions. A wrong alternative of unit b (a name, or a Find the X's tile) offered on a
  question about t is kept with the chance q(t, b); the rates are fitted to a fixed point on the wrong answers, each
  pair shrunk toward its class (look: a declared look-alike either way; form: a form shared; far: neither) with the
  weight PR 1 declared (2 expected picks). Every format in one table; the format parts (a format's factor, a deviation
  per pair and format with its spread estimated by the negative binomial's marginal likelihood, a format read the
  other way round) are options the judge tests.
- `replay.js`: the judge. T3's held-out models (`../rewrite-pr6/timereplay.js` `foldModel`), each test player's
  guess estimated on every other device; the arms state, guess (declared), level, dev and rev (the format parts, each
  against guess, Holm), pooled (exploratory) and classes (each pair at its class's rate: since REE-478's refit the
  declared arm of the corals' switch-on, judged against state by the same rule, `out.classes`), today (the frozen
  baseline, `--baseline v1` by default: [tools/baseline/](../../../baseline/README.md)) and the logged Expected; it
  judges the answers PR 5's fit reads and the Find the X. A served model's own `gs` is set aside, so every arm adds its
  own. Its header holds the rules, declared before the real run. It takes the machine slot (rule W24).
- `guess.json` (`--guess`): the shared block estimated on every device under the served models, per subject, in the
  scheme's ids, with the acceptance figures (the guess's, the class rates' with their rates on every device, `classes`,
  and each format part's). Aggregates only, no player data. `../switchon/served.js` serves the corals' class rates from
  it only while `classes` passes (`GUESS_SERVED`). The committed record is the run of 2026-12-09, which holds no
  `classes`. The refit of REE-478 judges the class rates in its own tool
  (`../refit/refit.js`) and keeps them in `../refit/state.json`.

Tests: `tests/guess.test.js` (the core's arithmetic, a pair's class, the switch off, the served ids, the estimate on
simulated answers, the judge's helpers).

**Limits.** PR 6's and T3's: the device is the player's stand-in; the rows before the Device column are not read. The
recognition the guess is estimated on comes from the state without the guess, in one pass.
