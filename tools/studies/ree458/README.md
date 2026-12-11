# REE-458: how fast the player state finds a player's level from the first answers

The script of the study [docs/reviews/2026-12-10-level-from-first-answers.md](../../../docs/reviews/2026-12-10-level-from-first-answers.md),
whose section 1 was declared and committed before any row was read (rule L11). It informs Pierre's decision on the
first-launch level question (REE-456); nothing here changes the app, writes the sheet or reaches it from a test (rules
D1, L11, L12).

**Inputs, private (rules D1, D2, L12).** The sync sheet's Answers tab, read-only through the Google Sheets connector by
the fixed plan of [../../sheetdata/](../../sheetdata/README.md), turned into its canonical extract outside the
repository and deleted after the run: **the player is the unit** (REE-481, REE-482), each name a pseudonym P1, P2...,
a player's devices joined, every row from the tab's first answer, never P, Q or X. The rows are built from it by
[../ree395/rewrite-pr6/prep.js](../ree395/rewrite-pr6/README.md); its export stays outside the repository.

    node tools/sheetdata/extract.js <raw dir> <extract.json> --names <private names.json>
    node tools/studies/ree395/rewrite-pr6/prep.js <extract.json> <export.json>
    node tools/studies/ree458/read.js <export.json> [--json <out.json>]

`read.js` takes the machine slot (rule W24). Except for the removed level question's rules (`startrules.js`, kept as the study's historical record from REE-475:
`startCheck`, `startBand`, `CHOICE`), it copies no engine code: each device's rows are replayed through
`core.js` `replayProgress` with the state option the sheet's replay uses
(`../ree395/switchon/levels.js` `stateSetup` and `liveRow`, shared with that study), and the rules it reads are the
engine's (`stateRoot`, `stateLv`, `stateSc`, `startCheck`, `startBand`, `CHOICE`, `START`). Only the served model's
root prior (`pr`) changes between the arms:

- **neutral**: the model as served (today the three answers share one root: the engine in force);
- **declared**: each answer's prior at c + k (0.8 p − t0) on the state's scale, the root's variance; the device's answer;
- **extremes**: `new` and `know` for every device that started fresh, answer known or not;
- **oracle**: the root's mean on a grid of 17 values around c, the one with the lowest log-loss over answers 1–20;
- **narrow** (exploratory): the declared arm with a variance of 0.25.

The declared answer is read from a device's first logged Ability in a subject (0.8 × p while the Elo scored it: 0,
0.32 or 0.4, 0.8 or 1.0); a first row that logged the state's fresh start reads `fresh` (answer unknown); any other
value, `unread` (an incomplete history, left out). Per device: Q1 the answers after which two arms' chances stay within
0.05 (and 0.02); Q2 the next-answer log-loss over answers 1–20, 21–40, 41–60 and the gains over neutral; Q3
`startCheck` at 40 and 60 answers on the neutral level (the opening hold unknown, so `lo` is a lower bound). Per
subject: the devices' medians and ranges, sign counts, and the reading declared in the note's section 1.7.

`results.json` holds the run the note reads (aggregates and local device labels only). Tests: `node --test tools/studies/ree458/read.test.js`. It lives here, not in `tests/`: the unit suite does not run it (REE-471), so run it with the study.
