# The corals' units are spelt subject:rank:Key; their bare names are read by their own names, the device moves its ids once

Date: 2026-12-03. PR: #1737. Rules or docs touched: docs/spec/sync.md "Unit ids in both forms", docs/spec/data.md "Unit ids and the registry", docs/spec/storage.md "Moving data written under older names", docs/spec/subjects.md, docs/spec/answer.md "Record formats", docs/reviews/2026-11-23-one-id-scheme.md §3 row 6c, rule W3.

## Context

The one id scheme plan (REE-256) moves every subject's unit ids to `subject:rank:Key`, one subject at a time. Step 6a switched the sea slugs (#1714, [record](2026-12-01-sea-slugs-id-switch.md)), step 6b the fish (#1722, [record](2026-12-02-fish-id-switch.md)). Step 6c switches the corals, "as 6a" (plan §3): the largest subject, about 5,400 answer rows, whose units have been bare names (`Acropora`) from the start. Nothing in 6c needed a new answer from Pierre: it carries out his earlier ones below. The plan's gate (6b live and its check clean) is the integrator's to confirm before the merge.

## Decision

- The migration through a rules version of no rule change, replayed silently, one subject at a time: Pierre, 2026-11-26 17:18 Manila, «ok pour les 2» (plan §0, §2.2). The corals' is `RVS` 18.
- The sheet translates the old ids it receives, for good: Pierre, 2026-11-27 ~08:43 Manila, «oui» (unchanged).
- The device moves its stored ids once, at start-up, then never reads the old form again: Pierre, 2026-12-01 13:48 Manila, «oui» (docs/ANSWERS.md).
- The addresses keep the bare names under the `coral/` prefix (Pierre, 2026-12-01 13:45: «En alpha on s'en fout de perdre des anciens liens», said of the bare addresses, which are read as no page): `#coral/learn/genus/Acropora`, the page key `g-coral:genus:Acropora`.
- The floor: no new gate. The switch needs the script that reads both forms and answers `idform` (v245, confirmed live: Pierre, 2026-12-02 05:35); `SHEET_FLOOR` is 245.
- Integrator's calls, easy to correct, no effect on a player but the one named below:
  - **A flat subject's alias rule takes a capitalised word only** (`ID_ALIASES` `flat`, `idUp`): a bare name has no prefix to tell it from a word of a mode (`quiz|c|d|h|k2|t|x`), a role, a feat (`_basics`) or the level (`~level`), and every coral genus name starts with a capital (`tests/idswitchcoral.test.js` checks all 66). Without it the queues' modes would have been rewritten.
  - **The content files keep the bare names until the builders move (step 10)** and are read by their own names: `data.json` through `idsFlatData` (a string is a unit when it is exactly one of the keys of `gen` and `x.gen`, not a photo's taxon `t`, nor `spell` and `terms`), the corals' part of `curation.json` (at its top level) through `idsFlatCur` (`genera`, `mont`, the content editor's `nodes`, keyed slots and `pairs`). Each genus record gains its `name`, the key it had, since the id's Key only spells it; `tests/idswitchcoral.test.js` lists every path a name is met at in `data.json`, so a new one fails there. `slateOf` and `gameOf` read `BENTHIC` and `BONUS` in the spelling of the data they are given (`tools/genera.py` still reads them bare); `flatUnits` spells them for the app.
  - **The corals' answers now log their taxon**: `unitName` gives a record's name when it is not the id, so a coral answer carries Taxon shown and Taxon answered (they were blank), which the plan's step 8 fills for the older rows.
  - The sheet's caches of what is made from `data.json` (`gen1`, `slate1`, `scale1`) and the pooled statistics' own (`stats17`, until now the one key not marked with its subject) are keyed apart by the form (`dkey_`, `ckey_`); a snapshot of the pooled statistics written by the script before is not served at the new version, so the corals' replays, which read the statistics, never meet one in the other form.
  - The summary's `genera` and `review` are read as the corals' (`sumSubj_`); the `By genus` tab keeps its genus names as its header (plan §2.10), written with `idIn` and read back through the alias table (`sumUnits_`); the admin's player list reads a copy saved before the switch as the scheme's.
  - The corals' plain `?stats=1` names the subjects the app holds in the scheme (`idformParam`), as every other call; their statistics under `reefid-photo-stats` are among the stores the move covers.
  - `photoCheck_` knows a photo named after its genus by the unit's old name (`idDown`), as before.
  - The Lab's and the Identify key's pages show a unit by its name (`unameT`), and take a genus the Lab names by its bare name (`labU`); `#tools/zoom/Acropora` keeps its address.
  - `calibration-set.json` is rewritten by `tools/calibset.js`, which writes the form kept and reads either (`docIn`); the app reads it by its photos alone.

## Not moved, on purpose

- `reefid-mx-lost` and the told `mx:` tokens, as in steps 6a and 6b: they hold unit ids across subjects, and `MXL.QUIET` keeps the store unwritten.
- The report queue (`reefid-reports`: translated on receipt by the sheet, `idReport`), the events queue, and the Reports, Pages and Events tabs (the sheet's keeping of those stays in the ids of before, step 6a's call). The pages summary keeps the genus sheets by name, as the address spells them (`PAGES.GENUS`): `pvGenus` reads the name from the page key (`idDown`), and the answered-before flag looks the genus up by its id.
- `curation.json` and the content files themselves (bare names until step 10; a PR never writes the curation, rule A1).

## Consequences

- `SUBJECTS` coral `renamed.scheme` is the switch (rule S1: data, no per-subject code); `RVS` 18; record format 2 for the corals' answers.
- The corals' units are `coral:genus:Acropora` in the app, the device's stores and the sheet's keeping and computing; players see no change. Once the three subjects are switched, the waiting window (plan step 7) counts the requests that do not name a switched subject.
- Specified in docs/spec/sync.md, data.md, storage.md, subjects.md, answer.md; tests: `tests/idswitchcoral.test.js` (the closing scan of every coral store, the content, the curation, the engine), `tests/idswitchcoralsheet.test.js` (the script run with the switch off and on, the first path and a blank Subject), and the earlier id tests moved to the three subjects.
