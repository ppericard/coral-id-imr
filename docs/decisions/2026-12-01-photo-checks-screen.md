# Photo checks: one admin screen to exclude or move the photos an agent proposes, applied at once

Date: 2026-12-01. PR: #1692. Rules or docs touched: docs/spec/photo-checks.md, docs/spec/admin.md, docs/spec/admin-players.md,
docs/DATA.md, docs/ARCHITECTURE.md "Admin back-office".

## Context

The re-check of every game photo's observation (REE-195) found 9 fish photos that no longer meet the fish identity rule,
and the review of a coral expert's session listed 11 photos other players also miss (REE-194). Excluding or relabelling a
photo is Pierre's curation (rule A1), and he does not want to do it photo by photo.

## Decision

- A one-screen batch review in the admin, the photos grouped where they can be, each with its proposed change, applied at
  once after a glance, with per-item opt-out; curation stays in his hands (Pierre, 2026-11-26 16:55: «il faut probablement
  une manière de mettre à jour tout d'un coup après un coup d'oeil de 30 seconde de ma part. Donc trouver une manière
  facile pour moi de valider (éventuellement en regroupant les observations qui peuvent l'être?)»; 16:59: «ok»).
- The proposals are REE-194's recommendations: exclude the photos that lost their identification, move the relabelled
  ones to the species iNaturalist now gives where we teach it, else exclude; look at the 11 and at both Dipsastraea.
- The integrator's calls, easy to correct: a view of To do named Photo checks, every subject's (rule A3); Apply behind one
  confirmation, in one Undo step (rule A2); the move is the admin's Not this and the exclusion its Remove, written on his
  Apply click only; a Keep is not remembered, since a place for it would be a new part of `curation.json` (his call).

## Consequences

`checks.js`, `admin-checks.js` and `data/photo-checks.json` make Inbox › To do › Photo checks. Agents add a set by pull
request; nothing writes `curation.json` but his Publish. Players see nothing. Specified in
[docs/spec/photo-checks.md](../spec/photo-checks.md).
