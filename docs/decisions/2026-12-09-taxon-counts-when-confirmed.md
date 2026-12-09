# Taxon counts when confirmed: each observation is read down to the deepest taxon confirmed on it, at every rank

Date: 2026-12-09. PR: #1850. Rules or docs touched: P1, S1, D3, D5, D8; LEARNING.md "The player state", DATA.md, spec/photos.md; REE-395.

## Context

The player state's species level (the corals' served model: 131 species nodes) read the species of the first photo
whose `t` named one, whatever its iNaturalist grade (`core.js` `stateKeys`). The integrator found it on Pierre's own
observation 419197388: his *Acropora*, Needs ID, with thamnasteroid's identification *Acropora florida*; its
candidates carry `t: "Acropora florida"` and `gid: 1`, and the state read that species. The genus acceptance of the
corals had its own rules (Research Grade, a genus-level community taxon, the trusted expert's); nothing confirmed the
species. A first version of this PR confirmed the species alone (a `cs` flag).

## Decision

Pierre, 2026-12-09 08:27 Manila (REE-395): «La règle devrait être la même. Soit c'est validé par au moins 2
personnes, soit si c'est l'expert alors on lui fait confiance». To option (a), the species level reads a species only
for an observation that is Research Grade or identified by the trusted expert, and otherwise reads only the genus:
«oui».

Pierre, 2026-12-09 12:52 Manila, widening it: «Tu es en train de faire une exception pour l'espèce. Ca devrait être la
règle pour n'importe quel niveau taxonomique. Chaque observation devrait être évaluée pour savoir jusqu'à quel niveau
taxonomique on l'intègre».

Pierre, 2026-12-09 13:18 Manila, on identifications chosen from iNaturalist's computer-vision suggestion (the API's
`vision`): they count as a person, «Je ne suis pas forcément d'accord. Je clique souvent sur la proposition de l'IA
parce que je suis d'accord avec elle»; such a disagreeing identification does not block the trusted expert, «ça oui»;
a disagreement made without it still blocks, «ok».

As built (`tools/fetch_local.py` `confirmed_line`, the one rule of every subject and rank): a taxon is confirmed on an
observation when it is Research Grade at it, or at least two people's current identifications are at it or below it,
or the trusted expert's (`EXPERTS`) current identification is at it or below it with no current identification off
its line, an identification chosen from the vision suggestion aside (one that does not say how it was made blocks:
the rule stays strict); nor does a line that two people confirm by the vision suggestion alone override his, whatever
their number. Each photo record carries `ct`, the deepest confirmed taxon along its `t`'s line (`ct_of`); the player
state reads the photo down to `ct` and leaves every level below it unread. Pierre's own identification alone is one
person's; his observation still enters the game at its unit (rule P1): that is the floor the game's acceptance
guarantees, and a record without `ct` reads nothing beyond it. Missing data confirms nothing. The integrator's calls,
implementation details: the field `ct` holding the taxon's name, right after `t`; FishBase photos carrying their own
`t`; a photo Pierre moved keeping `ct` only when its new name is on that line; the corals' acceptance reading the
same rule, so two people agreeing at the genus now accept a candidate the community taxon refused.

## Consequences

- One reading everywhere (rule S1): `core.js` `stateTaxon` in the game's question, every replay's photo map
  (`statePhotoMap`; the sheet's cache key `spm2`) and the offline fit's prep (PR 5's and PR 6's `prep.js`, every
  subject from its photos). One evaluation per observation: the corals' acceptance (`ph_ok`, `confirmed_in`) and `ct`
  come from `confirmed_line`; the fish's and the sea slugs' searches take Research Grade (its `ct` is the photo's whole
  taxon) or, for the sea slugs' genus-level photos, two identifications at the genus with none off its line (Q389, a
  stricter case of the rule). The fetch tools set `ct`, `tools/photo_recheck.py` reports its drift.
- The floor per subject, what the acceptance guarantees without `ct`: the corals' genus, the fish's unit, the sea
  slugs' species or genus, each also for Pierre's own observations (rules P1, S2).
- The content files got `ct` in one pass through iNaturalist's public API. In play, the photos read less deep than
  before (their `t` names a species, `ct` stops above it): corals 13 of 1,289 (12 confirmed at the genus, 1 of
  Pierre's own at nothing); fish 80 of 26,490 (21 at the genus, 9 of them Pierre's; 57 at nothing, 54 Pierre's; 2 at
  the order or superorder); sea slugs 5 of 4,294, all Pierre's (2 at the genus, 1 at the family, 2 at nothing).
  Confirmed only above the genus: 6 coral photos, all Pierre's own (rule P1 keeps them). Not confirmed at the species
  they play for, by someone else: 16 fish photos (their observation now names another species, or is gone); 2 sea slug
  genus-level photos are no longer agreed at their genus. `photo_recheck.py` reports them (other taxon, ID lost,
  deleted), and removing them is Pierre's (rule A1). Only the corals' served model reads a
  level below the unit (the species), so only coral questions and replays change.
- No refit now: about 1% of the coral photos naming a species leave the species level, and each node keeps its
  estimate, read on its confirmed photos only. The next refit of the levels reads the new way (the prep), with its own
  model version and rules version.
- The corals' rules version 20 (`core.js` `RVS`, `msg: null`; the state and the served model `sv` are RVS 19's): the
  switch-on (#1846) merged first, so every coral player is replayed, silently, the leaderboard included (rules D5,
  D6, D8). The fish and the sea slugs get none: their served models read no level below the unit.
- Found on the way, REE-413: the sheet builds the fish and sea slug photo map from files with no photo records; no
  impact until one of those subjects is served a level below its unit or a photo memory.
- Where it is specified now: [LEARNING.md › The player state](../LEARNING.md#the-player-state), [DATA.md](../DATA.md)
  (`ct`).
