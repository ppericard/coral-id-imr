# Species notes: one optional record per unit for its species, and a sourced line under the instance's ID tips

Date: 2026-12-07. PR: #1823. Rules or docs touched: C1, C2, C3, S1, P1; docs/spec/data.md "Species notes"; docs/DATA.md; REE-397, REE-398.

## Context

*Heliofungia* has had two species since 2011, and players who learned the genus on *H. actiniformis* missed photos of
*H. fralinae*, which looks different (REE-397). The design note
[2026-12-05-heliofungia-two-species.md](../reviews/2026-12-05-heliofungia-two-species.md) proposed where the app says it,
what it says, and three ways to store it (section 4).

## Decision

Pierre, 2026-12-07 14:05 Manila:

- (a) storage B, «ok»: one new optional genus field, plus one "both at Dauin" line in the IMR instance's layer.
- (b) T1, «ok»: IMR's ID tips stay verbatim, with our sourced line under them.
- (c) «oui!»: the warning replaces the decisive line on the feedback, plus a once-per-account card with both species
  side by side; both are PR 2 of REE-397, not this one.
- (d) «oui»: the reading of "Dauin's tips" (the ID tips box) and "general tips" (the plain sentence, `sum`, the box).
- The box: «Oui, et il faut aussi les photos des 2 espèces sur la fiche du coup. Une description en texte c'est pas très
  parlant, des photos c'est mieux».

The integrator's brief (same day) shaped the field for REE-398, which will add the species count and the former names
at each level: one per-unit notes record, `tax`, whose first part is the species box (`spp`), with room for those later
without a second format. The field names are the build's call (the note said "names provisional").

## Consequences

- `data.json` `gen[g].tax.spp` (the sources' layer) and the coral layer's `gen[g].qn` (the instance's), written from
  `tools/species_notes.json` by `tools/apply_species_notes.py` (`--check`); specified in
  [data.md](../spec/data.md#species-notes). `idtips.js` `sppBox` draws the box under the ID tips on the genus sheet, a
  photo of each species above its line; `qnLine` draws the line under the ID tips wherever they are shown. No code
  names a genus (rule S1).
- The species photos are chosen among the genus's own photos whose species is sure, on the reference look (rule P1);
  no photo is fetched for it.
- *Heliofungia*'s plain sentence, `sum` and its *Fungia* tell-apart line name both species.
- Not built here: the feedback warning and the card (PR 2), the species count and former names (REE-398).
