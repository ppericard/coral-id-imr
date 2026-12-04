# The sea slugs' % is their score tree: the app's switch, the fish's tree for every tree subject

Date: 2026-12-04. PR: #1781. Rules or docs touched: S1, D3, D4, D5, L12; docs/LEARNING.md "Fish: the global score, built"; docs/spec/seaslugs.md; docs/spec/achievements.md; tools/answercost-budget.json; REE-27.

## Context

Part 1 (#1768, [its record](2026-12-04-seaslug-score-tree-core.md)) gave the sea slugs the fish's score tree in the
shared core and the sheet, while their app still showed the plain mean of their 78 genera. This is part 2, the switch:
the app reads the tree, so the sea slug % shown to the player, sent to the board and ranked by the admin is the tree's.
The study of #1766 (`docs/reviews/2026-12-04-seaslug-score-tree-study.md`) recommended it on one condition: the real sea
slug log is replayed when the switch merges, and if any player would drop, a floor at the switch (option B) becomes
Pierre's question.

## Decision

Pierre's words, which settle that the sea slugs get it: (e), 2026-11-26 13:38 Manila, the ultimate exam on by default for
every subject that reaches species, «Same thing. Sauf exception justifiée»; Q155, a % that moves too slowly rather than
one that drops. The condition, measured on this PR (rule L12): the "Replayed Sea slugs" tab read with `get_values`
only, without names, pseudonymised; no sea slug answer since the tab's last update. Both players with sea slug answers
go up (P1, 3 answers: 0% to 7%; P2, 165 answers: 11% to 44%). Nobody drops, so option B is not asked.

The integrator's calls (easy to correct), under rule S1:

- `tree` moves from the fish's `UNITS` entry to `TREE_UNITS`, which both tree subjects spread: one declaration, read
  only where `SUBJECTS` gives a `score`. No sea slug exception.
- My progress's bars are named from the subject's declaration, not in fish words: the trunk by `SUBJECTS` `many`
  (Families, Genera), a Common names bar only where `names` has `cn`. The sea slugs get two bars, Genera and
  Scientific names.
- Their My progress ? text gets the fish's paragraph on the %, in their words; the share genera alone give (79%) is
  computed from the tree (`app.js` `treeGenOnly`).

## Consequences

- Their headline, ring, bars, achievements' %, circle-3 gate (circle 1's Entries component, 55%) and ultimate exam read
  the tree (`model.js` `headScore`, `ultState`; `app.js` `treeC3`). The fish's tree and values are unchanged: the same
  `treeSci`, now from `TREE_UNITS` (`tests/fish.smoke.js`, `tests/treescore.test.js`).
- Their app sends the board its tree (`sync.js` `boardUnits`), so the board ranks by the tree the sheet makes, which the
  admin's Players page already reads (`admin.js` `unitPct`). The three agree (`tests/structure.test.js`,
  `tests/seaslug.smoke.js`).
- P2 earns `sspct20`, `sspct30` and `sspct40` at their next sea slug answer; nothing is taken back. Their 100%,
  `sspct100` "Every last slug", is now their ultimate exam's pass (`core.js` `achTop`, as the fish's `fpct100`), reworded
  and hidden behind a hint until earned, as `fpct100` (Pierre, 2026-11-26 13:38 Manila: «un succès caché mais avec un
  hover text un peu mystérieux»).
- Its cost (`tools/answercost.js`): each answer recomputes the score, and `treeScore` called `scoreOf` for every unit of
  the tree, met or not, apart from the bars the app had already computed. It now gives a unit with no record 0 with no
  call and reads the met units' bars through `model.js` `genScore`, the state version's view the draw and the levels
  share (`treeScore` `bar`). The score is the same (`tests/treescore.test.js`). The sea slugs' counts stay within their
  ceilings, and the fish's `scoreOf` and `faOf` fall (about 1,700 calls an answer to 70 to 292), so their ceilings are
  tightened.
- No rules version (rule D5): the replay never reads the score, so no replayed record moves. No gate (rule D4): the
  script carrying part 1 (v261) is live. The embedded core changes (`sspct100`'s words, `treeScore`'s fewer calls), so
  the script takes a new version at merge, with its changes file; the board's % is the same.
- Left to the integrator: the ultimate exam's mix for the sea slugs (about 84% genera as built; the study's section 3.4
  gives a subject-neutral fix in `model.js` `ultUnits`).
