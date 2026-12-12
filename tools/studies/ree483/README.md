# REE-483: PR 9's value draw on the players' histories

The script of [docs/reviews/2026-12-11-value-draw-on-history.md](../../../docs/reviews/2026-12-11-value-draw-on-history.md),
whose section 1 was declared and committed before any row was read (rule L11). It answers Pierre's question of
2026-12-11 10:20 (REE-483): what the value draw (`model.js` `valueDraw`, #1907) would have picked on the offers the
device logged, and how near the aim and how informative, against the bracket and today's baseline rule. Nothing here
changes the app, writes the sheet or reaches it from a test (rules D1, L11, L12).

**Inputs, private (rules D1, D2, L12).** Only the canonical extract of [../../sheetdata/](../../sheetdata/README.md),
outside the repository: every row from the first, linked by player (P1, P2...), with the Context column (AB) that
holds the selection record and its offers `o`. Its export and the name map stay outside the repository.

    node tools/sheetdata/extract.js <raw dir> <extract.json> --names <names.json>
    node tools/studies/ree483/value.js <extract.json> [--json <results.json>]
    node tools/studies/ree483/value.js --check <results.json>

`value.js` takes the machine slot (rule W24). It copies no engine code:

- the rows: `../ree395/rewrite-pr6/prep.js` `rowsOf` on the extract's blocks;
- the state before each answer: `core.js` `replayProgress` with the sheet's state option
  (`../ree395/switchon/levels.js` `stateSetup`, `liveRow`), each player's subject replayed from their first row;
- the offers: the record's `o` read back (`core.js` `offRead`), each unit and observation found by its tag
  (`model.js` `obsTag`), k of a names offer with 0 or 1 trap read from its logged chance (the served models carry no
  computed guess); the draw reads the rebuilt chance, the device's own unrounded one;
- the arms: `model.js` `valueDraw`, `bracketPick` and `servedChances` on the same offers; the question served and the
  baseline (the record's `s0`, else the served question on the photo draw's own photo) on the state; the information
  `core.js` `stateValue`'s.

`results.json` holds the run the note reads: per subject the counts (window rows, left out by reason, the pool's
check), per player (pseudonyms only) the fidelity and the means of each arm, and the declared reading. `--check` fails
when the window's rows do not add up or a player is not a pseudonym. Tests: `node --test tools/studies/ree483/value.test.js`
(the offers rebuilt from a record made by `wholeOffers` on the committed fish units, the root's information, `--check`).
It lives here, not in `tests/`: the unit suite does not run it (REE-471), so run it with the study.
