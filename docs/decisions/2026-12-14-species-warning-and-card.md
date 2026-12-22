# Species that look different: a warning on a miss, and a card once per account

Date: 2026-12-14. PR: #1957. Rules or docs touched: C2, C3, D6, D7, S1; docs/spec/data.md "Species notes", docs/spec/cards.md; REE-529, REE-397.

## Context

PR 1 of REE-397 gave a unit its species notes (`tax.spp`, [the record](2026-12-07-species-notes.md)): *Heliofungia*'s two
species, on its genus sheet and under its ID tips. Players who learned the genus on *H. actiniformis* still miss *H.
fralinae* photos, and after the miss the feedback's decisive line (rule C3) says the cue of the species the photo was
not. This is PR 2: the feedback and the card.

## Decision

Pierre, 2026-12-07 14:05 Manila, on the design note's question (c):

- the warning replaces the decisive line («ok»), on a miss on an *H. fralinae* photo;
- **and** a once-per-account card shows both species side by side («oui!»).

Built on the shared paths, read from `tax.spp` (rule S1). The wording is the integrator's call (easy to correct).
One choice made while building and not decided with Pierre: which species warns is a flag on the species row (`w: 1`),
not a rule in the code ("the second species", "any species but the first"), so that a genus that gets the field later
says in its own data which of its species its ID tips do not describe.

## Consequences

- `tax.spp` species rows may carry `w: 1`; `tools/apply_species_notes.py` writes it (`tools/species_notes.json`),
  *Heliofungia*'s *H. fralinae* is the first.
- Feedback (`quiz.js` `fbLine`, `idtips.js` `sppWarnRow`, `sppWarnLine`): a miss, or "I don't know", on a photo whose sure
  species is a row marked `w` shows "Careful: X has two species that look different. This is H. y. Its line. See both on
  its sheet ›", its sources after it, in place of the decisive line. A right answer keeps its line.
- Card (`quiz.js` `sppArm`, `sppShow`, `sppCardFor`, `sppPics`): the first such miss brings, at the next
  break, the unit's species side by side, each with its photo and line and the sources, once per subject and account
  (`TOLD` `spp:<subject>`, device key `spp`, a time, cleared at sign-out), marked by its button (rule D6). The photo quiz and
  the custom quiz only, as the other photo cards; the Lab games' feedback does not take the warning. «Once per account»
  is read literally: a second genus given the field later brings no card of its own, only the warning (a question for
  Pierre, in the PR). Signed in, the card waits for the visit's first sync (`sync.js` `noticesReady`), checked again at
  Next, so that a mark made on another device is there.
- The card's photos compare (rule P8, `core.js` `comparePair`), chosen among the unit's photos in play, one subject each
  and no watermark (rule P3), not the box's fixed photo (`row.p`, the sheet's): the photo missed is kept when it is as
  good as another. A coral photo carries no judged tags, so its view is the list it is in: each species' photos in the
  missed photo's view come first (the integrator's call, easy to correct).
- Specified in [data.md › Species notes](../spec/data.md#species-notes) and [cards.md](../spec/cards.md).
