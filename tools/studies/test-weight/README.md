# The test-suite weight measurement (REE-425)

The scripts behind [docs/reviews/2026-12-10-test-suite-weight.md](../../../docs/reviews/2026-12-10-test-suite-weight.md).
They are read-only on the tests and never reach the sheet.

- `measure.sh OUT`, run once in a slot (`node tests/slot.js --name test-weight -- bash tools/studies/test-weight/measure.sh OUT`):
  every test file timed alone (`time_files.js`, with the counters of `count_vm.js` preloaded), then the fast tier as
  `node tests/run.js` runs it.
- `static.js ST`: counts in the test files' text. `pins.js ST`: pins, contexts, what the files test.
- `analyse.js OUT ST`: the timing tables. `plan.js OUT ST`: the sums behind the plan.

Each run of `time_files.js` empties `OUT/vm` and `OUT/tap` first, so a rerun into the same folder never adds an
earlier run's counters to its own.
