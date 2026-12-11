# Admin: explicit buttons in place of the cross

Date: 2026-12-10. PR: #1868. Rules or docs touched: docs/rules/admin.md A2, docs/spec/admin-photos.md, docs/spec/admin-players.md, docs/ANSWERS.md.
Changed by: [2026-12-10-admin-close-cross.md](2026-12-10-admin-close-cross.md) (the help's and the Groups note's × come back).

## Context

The admin had six icon-only × controls: the Candidates card's corner × (Remove, for good), the ? help's ×, the note's × on
Players › Groups, and the × of each chip of a group's members, a group's rights and a player's groups. Pierre never knew
what the card's × did, and on a Check card it now answers the Check.

## Decision

Each × becomes a labelled button in the existing styles, with the same handler and keys: Remove (card corner, chips),
Close (help), Dismiss (note). A final action (Remove) is in the `--bad` fill; a non-final one (Close, Dismiss) is plain.
The player app is left alone. (Pierre, 2026-12-10 05:55: «cette croix, elle me pose toujours des questions … je
préférerais pas avoir, plutôt que cette croix, avoir des boutons explicites. Typiquement, des boutons qui disent soit
remove, soit skip … Et ça, c'est vrai partout où cette croix est employée»; 06:05, on the proposal for the admin: «moi ça
me va … tu m'envoies une capture, mais tu peux fusionner directement. Je valide déjà».) The wording of each label is the
integrator's call.

## Consequences

`tests/admin.smoke.js` fails on any bare cross control on the pages it opens (`crossOnly`). Rule A2 holds the rule. Whether
the player app's crosses follow is not decided.
