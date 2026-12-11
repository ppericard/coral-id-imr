# REE-406: response time, and enlarging a photo, as a dimension of the state

The scripts of the response-time study (REE-406, part of REE-395). The results and their reading:
[docs/reviews/2026-12-08-response-time-dimension.md](../../../../docs/reviews/2026-12-08-response-time-dimension.md).
Offline only: nothing here is served, changes the app, writes the sheet or reaches it from a test (rules D1, L11, L12).
Nothing the game or the sheet loads reads `results.json`.

**Inputs, private (rules D1, D2, L12).** The Answers tab of the sync sheet ("IMR Coral ID – RA progress" <!-- rename-app: keep -->),
read read-only through the Google Sheets connector, the replies saved in a folder outside the repository and deleted
after the run: the same files as PR 6's replay ([rewrite-pr6](../rewrite-pr6/README.md): `bo-*.json`, `rw-*.json`,
`y-*.json`), and PR 6's folds (`rewrite-pr6/folds.py`). Never read: column A (Name), P (Typed), Q (Retyped right) and
X (Rejected tries). Each device id becomes D1, D2... in memory and never reaches a committed file.

    python3 tools/studies/ree395/rewrite-pr6/folds.py <rewrite-pr6 export.json> <folds.json>
    node tools/studies/ree395/rt-dimension/prep.js <extract.json> <folds.json> <export.json>
    python3 tools/studies/ree395/rt-dimension/rtfit.py <export.json> [--results <results.json>] [--subject <id>] [--jobs N]
    python3 tools/studies/ree395/rt-dimension/rtfit.py --selftest

- `prep.js`: PR 6's rows with the seconds, the enlarging mark, the format cell of the time, and the predictions made
  before each answer: the state's (PR 6's build, the pooled side and the noises from the other players), the logged
  Expected, and today's scorer replayed with and without its response-time weight. It runs PR 6's own functions, so it
  reproduces PR 6's figures. Run it under the machine slot (`node tests/slot.js --name … -- node …/prep.js …`).
- `rtfit.py`: the joint filter (the answer and a second observed variable in one update), each part's acceptance test
  and the descriptive readings. Its header holds the rules, declared before the real run. Standard library only. It
  takes the machine slot (rule W24). At each run it checks that its own state, with the answer alone, gives PR 6's
  chances (the largest difference allowed: 0.0002).
  `--explore-kappa N` is an exploratory run, labelled so in its output: the size of "a time intensity counts as
  difficulty" searched up to 10^N instead of the declared bound.
- `results.json`: the aggregates the note quotes, per subject: each family's steps (the gain, its interval, the
  players better and worse, the adjusted p, on or off), the estimated sizes (the median over the folds) and the
  readings. No player data and no device label.

**The acceptance test** is the fit's ([rewrite-pr5](../rewrite-pr5/README.md): Westfall and Young's step-down max-T
within a family, forward selection): `rtfit.py` calls `levelfit.py`'s own `maxt`.

**Tests:** `node --test tools/studies/ree395/rt-dimension/rtfit.test.js` runs `rtfit.py --selftest` on made-up players: the joint update with the answer
alone is `stateStep`'s, a planted link is found on the other players and passes, and no link is switched on where
none was planted. It lives here, not in `tests/`: the unit suite does not run it (REE-471), so run it with the study.

**Limits.** The device is the players' stand-in. Rows logged before the Device column (sheet row 4268) are not read.
The state judged is PR 6's, without the photo-memory part being built. The links are estimated with the pooled side
held, on players whose answers are already in it (as PR 6 estimates its noises).
