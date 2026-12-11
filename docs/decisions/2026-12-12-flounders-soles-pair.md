# The Flounders and the Soles: a declared look-alike pair, sourced, with a replay of every player

Date: 2026-12-12. PR: #PRNUM. Rules or docs touched: C2, D5 (the look-alike pairs line), D6, D8; REE-514, REE-493.

## Context

The Flounders joined circle 3 beside the Soles (REE-493). The two families shared only the key's group 16: no
declared pair, so the draw paired them only once players mixed them up. A pair of the instance's layer needs a source
(rule C2: the content editor's own words carry a source when they give one), and a change to an instance's look-alike
pairs replays every player's progress (docs/rules/sheet.md D5).

## Decision

Pierre, the instance's content editor, 2026-12-11 21:55 Manila: «les Flanders, la difficulté ça va surtout être de faire la différence
entre un Flanders et une sole». 2026-12-12 06:18: «c'est très facile, les sources citées tu peux en trouver … C'est deux
poissons plats qui se camouflent pas de la même manière, qui sont au sol, ils sont extrêmement proches et du coup
extrêmement faciles à confondre.»

The public source, checked against the page: FAO species identification guide for fishery purposes, *The living marine
resources of the Western Central Pacific*, vol. 6, family Soleidae by T.A. Munroe (2001), p. 3879, "Similar families
occurring in the area" (<https://www.fao.org/4/y0870e/y0870e51.pdf>): «Pleuronectidae, Bothidae, Paralichthyidae: also
with dorsal-fin orgin far forward on head and no spines in fins, but margin of preopercle free and distinct, not
embedded in skin.» (the guide's own spelling). The three families it names are the Flounders' (the key's label).

The pair is one group, `["f:Flounders", "f:Soles"]`, in the layer's `look`, with both sources in its `src`. Chosen
while building, the integrator's call: the FAO passage, rather than one on the eye side, since the book and the FAO
disagree on the soles' eye side (REE-493: no player text states a side). The rules version that replays every player
is `FISH_RVS` 13, since the structure stamp moves only with the content editor's own edits in `curation.json`, not
with a change of the base file; the sheet's units cache key moves with it (`sgen6`), so that replay reads the new
`fish.json`.

## Consequences

`fish.json` gives each family the other as a look-alike (`look`, `lsrc`): the draw offers them against each other as
declared look-alikes, the confusion groups hold them together, and a wrong pick of one for the other counts as a
look-alike mix-up in the game and in the sheet's replay. Every fish player is replayed once, silently (rules D6, D8).
`tests/instancelook.test.js` checks the pair in the app's look-alike code and the replay's units, and the rules version.
