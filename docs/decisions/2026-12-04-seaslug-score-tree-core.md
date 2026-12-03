# The sea slugs' score tree in the shared core: the fish's tree, its trunk at the unit rank

Date: 2026-12-04. PR: #1768. Rules or docs touched: S1, D3, D4, D5; docs/LEARNING.md "Fish: the global score, built"; docs/spec/seaslugs.md; docs/spec/sync.md "Other subjects' replays"; REE-27.

## Context

The ultimate exam is keyed on a subject's score tree, and the sea slugs had none: `core.js` `treeScoreTree` took its
trunk from the families of the circles, and the sea slugs' circles hold genera, so it gave them nothing. The study of
PR #1766 (the sea slug score tree study, `docs/reviews/`) measured the options on the real log and recommended the
fish's tree now, in two PRs: the core and the sheet first (this one, players see nothing), then the app's switch.

## Decision

Pierre's words, which settle that the sea slugs get it:

- (e), 2026-11-26 13:38 Manila: the ultimate exam on by default for every subject that reaches species: «Same thing.
  Sauf exception justifiée». The exception was for a subject «où éventuellement on n'a pas assez de contenu»
  (2026-11-23 19:14); the study measured every one of the 206 species in play, with 12 photos or more.
- Q155: a % that moves too slowly rather than one that drops. On the real log nobody drops (two players, 0% to 7% and
  11% to 44%), and a drop could only come at the switch, for a player above a 62.5% genera mean with few species.

The integrator's calls, under rule S1 and (e) (option A of the study, easy to correct):

- One tree, two generalisations that name no subject: the trunk is the units the game plays from the start, at the
  subject's unit rank (`treeGen` `unit`: the fish's families, the sea slugs' 78 genera); a species weighs by its
  observers over the tree's own area when it names one (`present.area`), as the commonness `cm` reads it, else near Dauin
  (`present.dauinU`). A trunk unit's species are those it plays when it lists them (a genus unit: its species in a
  circle).
- The fish's constants for both, one set (`core.js` `TREE_SCORE`). The sea slugs' species have no common name (Q369), so
  each is credited S alone, Q258's rule for such a species.
- `tests/subjects_parity.test.js` declares `score` for the fish and the sea slugs:
  the corals stay the exception, a flat list of genera, with no species unit.

## Consequences

- The fish's trees are unchanged, entry by entry and weight by weight, in the app's three and the board's
  (`tests/treescore.test.js`, against the function as it was).
- The sea slugs' tree: 78 genera on the trunk (circles 24, 22, 32), 206 species entries credited S, weights over the
  Philippines; every genus and no species 79% (Q257), everything 100% before the cap; the crossover with the genera's
  mean at 62.5% (`tests/treescore.test.js`).
- The sheet script embeds `core.js` (rule D3: a changes file). It makes the sea slugs' tree with their replay's units
  (`Code.gs` `subjRpl_`), but their board ranks by the genera their apps send, as before, until an app sends a tree
  (`tests/board.test.js`). No rules version (rule D5): the replay reads its units (`treeReplayGen`), never the score, so
  no replayed record moves. No gate (rule D4): the app sends no sea slug tree in this part.
- The admin's Players page reads the board's tree for a subject with a score (`admin.js` `unitRpl`, `unitPct`), so it
  shows the sea slugs' % on the tree while their app still shows the genera's mean, until the app's switch.
- Still to come, part 2, the switch: `app.js` `UNITS.seaslug` `tree`, My progress's bars in the sea slugs' words, once
  this script is live, so the board never shows the genera's mean against a tree %.
