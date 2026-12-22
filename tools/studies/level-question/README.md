# The first-launch level question's removal, simulated

The script of the study [docs/reviews/2026-12-11-level-question-removal.md](../../../docs/reviews/2026-12-11-level-question-removal.md)
(REE-456, after REE-458), whose section 1 was declared and committed before any run (rule L11). Offline only: no player
data, nothing served, nothing written to the sheet or reaching it (rules D1, D2).

    node tests/slot.js --name level-q -- node tools/studies/level-question/sim.js [--json <out.json>]
        [--seeds 10] [--answers 100] [--learners count,item] [--subjects coral,fish] [--budget 40]

- **The world**: `tools/ratedworld.js` `world` and `playerOf`, unchanged; the profiles of `tools/learnprof.js`
  (beginner, lectureRA, expert).
- **The engine is the player state.** The rated world scores with the Elo; `sim.js` wraps `core.js` `scoreAnswer` in its
  own process to hand each question the state's inputs (`q.st`), with a model whose player side is the served one
  (`../ree395/switchon/levels.js` `STM`, selected by the rules in force) and whose pooled side holds the world's true difficulty of the
  question (the `d0` the app passes under `--app truth`). Once a record is scored by the state, the world's `model.js`
  reads the state through `abilityOf`, as the app does.
- **The arms** use the former question's fallback checks from [the study's frozen rules](../ree458/startrules.js)
  where the question is asked. Q (the truthful answer, the first cards' Open all box pressed by the expert), Qa (the lectureRA
  presses it too), N (no level question, no offer), R (no level question, the declared Open all rule), X (exploratory:
  the answer used as the root's prior with an exact mean). The IMR question is kept on its own in every arm.
- **The measures and the reading**: the note's section 1. `results.json` keeps every run's figures (simulated players
  only) and the readings.

Tests: `tests/levelq.test.js` (the rolling margin, the window shares, the rule's test, the world model, a short run
scored by the state).

**Limits**: the note's section 1.8.
