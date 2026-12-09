# The frozen engine baselines

Today's scorer and selectors, kept runnable after the live engine moves on (REE-395, the engine rewrite's PR 3: the
comparison's build path 7.1, step 3; the synthesis's section 11). Every later step of the rewrite is judged against
today's engine: the replays of the real log (`tools/studies/ree395/`) and the selectors run in shadow on the offers of
the selection record. Offline only: nothing here is served to players, loaded by the app or run by the sheet, and no
test reaches the real sheet (rule D1).

## What is frozen

A version is a byte-for-byte copy of the engine's two files on one commit of `main`:

| Version | Commit | What it is |
| --- | --- | --- |
| `v1` | `4dde8d58` (2026-12-08) | Today's engine before the player state's switch-on (#1846) |

- `v1/core.js`: `main`'s generated `core.js`, the whole shared core. The scorer: `scoreAnswer` with the Elo's step
  sizes (`ELO`, `eloStep`, `abilityOf`), the response time's weight (`rtWeight`, `RTIME`), the opening hold's
  expectation (`holdE`), the full replay (`replayProgress`), the rules versions as they stood (corals 18, fish 11,
  sea slugs 8; the player state switched off).
- `v1/model.js`: `main`'s `model.js`, the selection. Today's draw (`drawW`, `weight`, `nextTarget`, `photoSet`), the
  opening hold (`holdNext`, `INTRO`), the selection in shadow (`selectA`, `selectB`) and the bracket served
  (`bracketPick`, `servedChances`, `bracketServes`), `SEL_V` 4, `SERVE` 1.

A copy is the same git blob as the file on its commit, so it adds nothing to the repository's size. A check that
scans the repository for names the live code retired skips `tools/baseline/v*/`, which keeps the old ones
(`tests/treenames.test.js`); a rename across the repository leaves those folders alone.
`versions.json` records, per version, the commit, each file's SHA-256 and blob id, the cuts of `model.js` that make
its selectors callable outside the app, and the hashes of its outputs (the pins).

## How to call it

    const BL = require('./tools/baseline/load.js');
    const B = BL.core('v1');        // v1's core.js as a module of its own
    B.replayProgress(rows, {gen});  // today's scorer on a log
    const S = BL.selectors('v1');   // v1's selectors, on v1's own core
    S.bracketPick(ps, T, Ts, rnd);  // the bracket's pick among offers' chances
    S.setP(P); S.selectB(offers, T, Tp, last4, rng);  // selector B on a player's records
    BL.modelSource('v1');           // the whole model.js, for a tool that runs it in a vm (tools/ratedworld.js's way)

Every load checks the file's bytes against `versions.json` first and refuses a file that changed. The core is
compiled from those bytes as a module of its own, never the live `core.js`'s, and the selectors run in a vm whose
globals are that core's: no edit of the live engine reaches a baseline.

The replays name the baseline their today arm runs with `--baseline` (`v1` by default; `live`: the checkout's own
`core.js`): `tools/studies/ree395/rewrite-pr6/replay.js`, `rewrite-pr6/timereplay.js` and `photo-memory/replay.js`.
The today arm's units are built by the baseline's own code (`subjectOf(s).replayed.gen`) from the checkout's data
file, and the logged Expected is read by the baseline's `holdE`. The outputs on the real log depend on the code, which
is frozen, and on the inputs: the export of the log and the data file. Run with the same inputs to reproduce a report.

## The pins

`pin.js` holds a made-up log (three players, 450 answers: four choices, two and typed, with seconds, scoring records,
rows logged before the scorer, a comeback's recall) and made-up offers, and hashes a version's outputs on them: the
full replay in four arms (as served, the response time off, the moving average, the photo memory off), `holdE` on every
row, `rtWeight` on a grid, the settings and rules versions; then `fullP`, `aimLogit`, the seeded numbers, the bracket's
pick on 300 offer sets, selectors A and B on 200, the hold's step. Numbers are hashed to 12 significant digits.

    node tools/baseline/pin.js v1 [--live <checkout>]

prints the version's hashes as frozen, those recorded, and with `--live` those of a checkout's own `core.js` and
`model.js` through the same cuts. `tests/baseline.test.js` holds:

- each version's folder holds its files and no other, each with its recorded SHA-256 and blob id, and the blob is the
  commit's own file where the checkout has the commit (CI's is 2 commits deep: the recorded blob id then answers);
- each version's outputs equal the pins recorded on its commit's own files before the copy (v1's are also written in
  the test, so a pin changed in one place fails);
- an edit of the live engine (its Elo step, its time weight) moves the live outputs and not the baseline's;
- a changed file is refused, never run;
- the replays take `--baseline` and run their today arm by it.

## How a new version is cut

A version is never edited. When the served engine changes in a way a later judgement must compare against (the next
switch-on, a draw served), cut the next one in a PR of its own:

1. On a fresh `main`, before the change it freezes against lands, copy the two files from the commit:
   `git show <commit>:core.js > tools/baseline/v2/core.js`, the same for `model.js`.
2. Add `v2` to `versions.json`: the commit, each file's `sha256` (`sha256sum`) and `blob` (`git hash-object`), and the
   selector cuts and names (`v1`'s, or new markers if `model.js` moved them: each start marker must be in the file
   once).
3. Record its pins on the commit's own files: `node tools/baseline/pin.js v2 --live <a checkout of the commit>` must
   give `frozen` equal to `live`; write them as `v2`'s `pins`, and in `tests/baseline.test.js` beside `V1`.
4. Say in the replays' README which version a report used (the report's `baseline`).

`pin.js`'s made-up log and offers are frozen with the pins: a change to them changes every version's hashes, so a new
reading goes in a new function beside them, never in place.
