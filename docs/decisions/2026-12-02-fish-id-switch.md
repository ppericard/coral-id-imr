# The fish's units are spelt subject:rank:Key; the old IMR entries stay chained in front, the device moves its ids once

Date: 2026-12-02. PR: #1720. Rules or docs touched: docs/spec/sync.md "Unit ids in both forms", docs/spec/data.md "Unit ids and the registry", docs/spec/storage.md "Moving data written under older names", docs/spec/subjects.md, docs/spec/answer.md "Record formats", docs/reviews/2026-11-23-one-id-scheme.md §3 row 6b, rule W3.

## Context

The one id scheme plan (REE-256) moves every subject's unit ids to `subject:rank:Key`, one subject at a time. Step 6a switched the sea slugs (#1714, decision record [2026-12-01-sea-slugs-id-switch.md](2026-12-01-sea-slugs-id-switch.md)). Step 6b switches the fish, "as 6a (`FISH_RENAMED` chained in front of its table; `FISH_RVS`)" (plan §3). Nothing in 6b needed a new answer from Pierre: it carries out his earlier ones below, and the plan's §5 question is settled.

## Decision

- The migration through a rules version of no rule change, replayed silently, one subject at a time: Pierre, 2026-11-26 17:18 Manila, «ok pour les 2» (plan §0, §2.2). The fish's is `FISH_RVS` 11.
- The sheet translates the old ids it receives, for good: Pierre, 2026-11-27 ~08:43, «oui» (unchanged).
- The device moves its stored ids once, at start-up, then never reads the old form again: Pierre, 2026-12-01 13:48, «oui» (the 13:15 answer is replaced; docs/ANSWERS.md). No redirect and no permanent dual read: «En alpha on s'en fout de perdre des anciens liens» (2026-12-01 13:45, said of the addresses; the addresses keep their prefixes and `routeIn` takes an old id for the unit it names, as for the sea slugs).
- The floor: no new gate. The switch needs the script that reads both forms and answers `idform` (v245), confirmed live (Pierre, 2026-12-02 05:35: the floor is a script version confirmed live); `SHEET_FLOOR` is 245.
- Integrator's calls, easy to correct, no effect on a player:
  - The IMR entries (`t01`…, `SUBJECTS` fish `renamed` `ids` and `split`) stay in front of the scheme's table (`unitIn`: `renamedId`, then `idUp`), as the plan says (§2.1: "`FISH_RENAMED` stays where it is, a context-aware step in front"). `FISH_RENAMED` itself is unchanged; `renamed` is `{...FISH_RENAMED, scheme: true}`.
  - Once a device has moved its ids, **nothing** of an old form is read from it for a switched subject, the entry table included: its answer (`f:Damselfishes`) is an old id too. This amends 6a's wording "reads the entry table alone" (`unitIn(S, id, sp, false)` returns the id as it is for a switched subject; a subject not switched reads its entry table as it did). The sea slugs have no entries, so 6a's behaviour is unchanged.
  - The surprise cards met (`reefid-sync-<subject>-wink`, keyed by unit) are a store of unit ids like the progress: moved with the device's stores (`unitJobs`) and translated in the saved copy on the sheet (`idCopy`, the earlier count kept when two keys reach one unit). The sea slugs have none.
  - The sheet's leaderboard tree cap, `BOARD_TREE_MAX_`, goes from 50,000 to 100,000 characters: the fish's own tree (the one the sheet makes under the structure in force) is 33,553 characters in the ids before the scheme and 53,368 in the scheme's, and the sheet checks it in the form it keeps; without the raise it would be refused and the fish board would lose its tree. The sea slugs' tree is 1,437 characters, so 6a never met it.
  - A Taxon shown or Taxon answered of an old entry's answer keeps the name the entry table gives (`renameLogEntry` reads `names` by the family the entry went to, in the entry table's own spelling).
  - The fish's content files (`fish.json`, `fish-game.json`, `fish-photos.json`) and the fish part of `curation.json` keep their ids until the builders move (step 10) and are read as the scheme's (`idsOfFile`), as the sea slugs'. The keyed slots' names (`look/f:Angelfishes`) move with their unit.

## Not moved, on purpose

- `reefid-mx-lost` and the told `mx:` tokens, as in step 6a: they hold unit ids across subjects, which the old prefixes cannot attribute, and `MXL.QUIET` keeps the store unwritten.
- The mimicry pairs shown (`reefid-fish-mim`, by the pair's id `M1`…) and the cards' marks (`allmet-*`, `phase-*`: times): no unit id in them.
- The Reports tab, the live game's question and the admin's reads keep the old ids (step 6a's call).

## Consequences

- `SUBJECTS` fish `renamed.scheme` is the switch (rule S1: data, no per-subject code); `FISH_RVS` 11; record format 2 for the fish's answers.
- The fish's units are `fish:family:Damselfishes`, `fish:genus:Naso`, `fish:species:s091` and `fish:sciname:s091` in the app, the device's stores and the sheet's keeping and computing; players see no change.
- Specified in docs/spec/sync.md, data.md, storage.md, subjects.md, answer.md; tests: `tests/idswitchfish.test.js` (the closing scan of every fish store, the content, the copies), `tests/idswitchfishsheet.test.js` (the script run with the switch off and on).
