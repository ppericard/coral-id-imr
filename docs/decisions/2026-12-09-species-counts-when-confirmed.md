# Species counts when confirmed: the player state reads a photo's species only when its identification is confirmed

Date: 2026-12-09. PR: #1850. Rules or docs touched: P1, S1, D3, D5, D8; LEARNING.md "The player state", DATA.md; REE-395.

## Context

The player state's species level (the corals' served model: 131 species nodes) read the species of the first photo
whose `t` named one, whatever its iNaturalist grade (`core.js` `stateKeys`). The integrator found it on Pierre's own
observation 419197388: his *Acropora*, Needs ID, with thamnasteroid's identification *Acropora florida*; its
candidates carry `t: "Acropora florida"` and `gid: 1`, and the state read that species. The genus acceptance already
had its rule (Research Grade, a genus-level community ID, or the trusted expert's); the species had none.

## Decision

Pierre, 2026-12-09 08:27 Manila (REE-395): «La règle devrait être la même. Soit c'est validé par au moins 2
personnes, soit si c'est l'expert alors on lui fait confiance». To option (a), the species level reads a species only
for an observation that is Research Grade or identified by the trusted expert, and otherwise reads only the genus:
«oui».

As built (`tools/fetch_local.py` `species_ok`): a photo's species is confirmed when its observation is Research Grade
at that species, or at least two people's current identifications are at it, or the trusted expert's (`EXPERTS`)
current identification is at it with no current identification off its line of descent (as `expert_ok` reads a
disagreement). Pierre's own identification alone is one person's: his observation still enters the game at any grade,
at the genus (rule P1). Missing data confirms nothing. The integrator's calls, implementation details: the flag
`cs: 1` on a confirmed record (absent: not confirmed), FishBase photos keeping their species by their route, a photo
Pierre moved to another species losing it (his correction alone is one person's).

## Consequences

- One reading everywhere (rule S1): `core.js` `stateTaxon` in the game's question, every replay's photo map
  (`statePhotoMap`; the sheet's cache key `spm2`) and the offline fit's prep (PR 5's and PR 6's `prep.js`, every
  subject's species from its photos). The fetch tools set `cs`; `tools/photo_recheck.py` reports its drift.
- The content files got `cs` in one pass through iNaturalist's public API (32,941 observations). Photos in play that
  lose their species: corals 13 of 1,289 naming one, 10 of them under 6 served species nodes; fish 79 of 26,490 (66
  Pierre's own Needs ID); sea slugs 5 of 4,294. Only the corals' served model has a species level, so only coral
  questions and replays change: a coral question showing one of the 13 reads its genus alone, and players who
  answered on them see their level move by a little.
- No refit now: about 1% of the coral photos that name a species leave the species level, and each node keeps its
  estimate, read on its confirmed photos only. The next refit of the levels reads the new way (the prep), with its own
  model version and rules version.
- The corals' rules version 20 (`core.js` `RVS`, `msg: null`, the same served model `sv`): the switch-on (#1846)
  merged first, so the corals' replays under the state change and every coral player is replayed, silently, the
  leaderboard included (rules D5, D6, D8). The fish and the sea slugs get none: their served models have no species
  level, so their replays do not change.
- Found on the way, REE-413: the sheet builds the fish and sea slug photo map from files with no photo records, so
  its replays there read no species; no impact until one of those subjects is served a species level or a photo memory.
- Where it is specified now: [LEARNING.md › The player state](../LEARNING.md#the-player-state), [DATA.md](../DATA.md)
  (`cs`).
