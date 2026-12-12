# The two photos of a card compare, enlarge on a tap and are large on a computer

Date: 2026-12-11. PR: #1918. Rules or docs touched: P8; LEARNING.md "The mimicry class"; spec/model.md; REE-489.

## Context

The juveniles and phases card showed a Parapercis clathrata male in blue beside a female in normal light, in two 132 px
thumbnails that did not enlarge. The look-alikes card is built the same way (`quiz.js` `phaseShow`, `mimShow`, the
`.phvis` row).

## Decision

Pierre, 2026-12-11 14:15 Manila: «Pas super exemple pour comparer, avec une photo bleue et une photo plus "normale". Et
en plus je ne peux même pas cliquer sur les photos pour les agrandir. Elles sont minuscules sur mon écran d'ordi»; 14:37,
on the look-alikes card (Mimic filefish and Black-saddled toby): «Même remarque que tout à l'heure».

One rule in one place (rule P8): `core.js` `comparePair` chooses the pair from the photo records' judged ease and tags,
with no threshold of our own; the two cards share the figure (`cardFig`) and its enlarge buttons (`cardZoom`), which open
the one viewer above the card; the card is wider from tablets up. Chosen while building, the integrator's call, easy to
correct:

- The measured colour cast (`data/metrics.json`) is the admin's and never reaches a player, so the colour is the judged
  colour loss.
- The photo that brought the card is replaced when another of its phase compares better; it stays when nothing does.
- The species sheet's "Males and females" strip is not changed: it shows up to two photos of each phase, not a pair.

## Consequences

A card's photos may differ from the photo just answered. The photo records need no new field.
