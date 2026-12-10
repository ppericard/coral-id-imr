# Admin: a bare cross that only closes or hides is normal; one that decides says so in a word

Date: 2026-12-10. PR: #1880. Rules or docs touched: docs/rules/admin.md A2, docs/spec/admin-photos.md, docs/ANSWERS.md. Changes [2026-12-10-admin-explicit-buttons.md](2026-12-10-admin-explicit-buttons.md).

## Context

#1868 replaced every × of the admin with a labelled button, including the help panel's close and the Groups note's
dismiss. Pierre saw the result.

## Decision

The ×es that only close a panel or hide a note come back: the help's (`aria-label` "Close help") and the Groups note's
(`aria-label` "Dismiss"). The labelled buttons stay where the cross took a decision or stored information: Remove on the
Candidates card, Remove from a group (a player's bar chip and a member chip) and Remove a right. (Pierre, 2026-12-10 07:59:
«tu es allé un peu trop loin … les croix sans texte, pour ce qui est de fermer des panneaux, bah, c'est juste normal.
Masquer des notes, c'est juste normal … c'est la croix qui est utilisée pour prendre une décision, pour déclencher une
décision, pour stocker une information, ça c'est un problème».)

## Consequences

Rule A2 and the smoke's `crossOnly` check cover only crosses that take a decision or store information; a bare × named
Close, Dismiss or Hide passes. The player app is still not covered.
