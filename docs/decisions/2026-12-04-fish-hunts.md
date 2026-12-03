# The hunts: harder look-alike, young, phase and rare-species achievements in a section of their own, and Usual suspects

Date: 2026-12-04. PR: #1769. Rules or docs touched: L8, S1, D3; `core.js` `huntDef`, `huntSnap`, `huntBuild`, `huntFor`, `FISH_ACH` `fusual`, spec/achievements.md "Hunts", LEARNING.md "Fish achievements", `tools/fish_lookalikes.json` `hunt`; Linear REE-56.

## Context

Pierre asked on 2026-11-04 for "a separate set of harder, specific hunt achievements" for the fish (his example, the
juvenile mimic surgeonfish against the pearlscale angelfish), and on 2026-11-08 (Q261) for the frequency-based pair, "the X
most frequent fish" and, for fun, "the X least frequent at Dauin". [The design note](../reviews/2026-11-23-fish-hunt-achievements-design.md)
(#1498) proposed the set and asked him six questions, (a) to (f).

## Decision

Pierre, 2026-11-26 17:46 Manila: «ok» to (a) to (f) as recommended:

- (a) a pair is mastered when both species are named at Advanced, 3 photos of the class right on each side, and the pair is
  not a known mix-up for the player;
- (b) the first list: the 7 pairs, Look-alike hunter, Fool me once, Baby faces 10 and 30, Two-tone 10, Rare finds;
- (c) a section of their own, outside the badge, every hunt visible from the start;
- (d) Usual suspects: each circle's top 20 by common names at Advanced, in the general list;
- (e) Rare finds: the 10 least seen near Dauin among those seen there, in the hunt section;
- (f) every declared species look-alike pair becomes a hunt, whatever the subject (rule S1).

Built as that: the hunts are one rule over what a subject's data declares, so the sea slugs' three declared pairs get
their hunts at the same build and no subject is named in the code.

The integrator's calls, easy to correct (the design note's section 9 left them to the integrator):

- The ids (`fhm1` to `fhm7`, `fhunt5`, `fhfool`, `fhjuv10`, `fhjuv30`, `fhph10`, `fhrare`, `fusual`), the names and
  descriptions of the seven pairs (`tools/fish_lookalikes.json` `hunt`: Angel in disguise, Toby or not toby, Spot the fake,
  Fangs for nothing, Blenny for your thoughts, Monocle on, Jailbreak), and of the others (Look-alike hunter, Fool me once,
  Baby faces, Growing pains, Two-tone, Rare finds, Usual suspects); the tiers (a pair in the first circle only is silver,
  else gold; Look-alike hunter, Growing pains, Rare finds and Usual suspects gold) and the icons (🎯 🐣 🎭 🔭; 🗺️ for Usual
  suspects beside Local legend).
- (d) "each circle's top 20" is read as the design note's section 5 computes it: the 20 species most seen near Dauin across
  every circle together (today 10 of circle 1 and 10 of circle 3), not 20 per circle.
- The counts: 2 juvenile photos for the young, 2 photos of each of two phases, "named" by either the common or the
  scientific name; ties for Rare finds by the commonness index, the least common first.
- The sea slugs' three pairs carry no words in their data yet, so their hunts are named from the two species ("X or Y"); a
  `hunt` on their pairs' source would give them fun names. Look-alike hunter and Fool me once need a subject declaring at
  least 5 pairs, so the sea slugs get only their three pair hunts; the sea slugs have no young flags and no Dauin rank, so none
  of the others.
- "Known mix-up" is read on the player's own record with the declared look-alike prior (`CONF.LOOK`), never the pooled score,
  so a recount gives what play gave (the design note, section 4.1).

## Consequences

- A new `hunt` kind, a section on `#leaderboard/achievements`, not in the badge. `fusual` is a learning achievement in the
  fish's list (33 built, fpct100 still waiting).
- No synced field, no rules version, no `ACH_V` raise: every condition reads the progress the app already holds. The sheet's
  `core.js` copy carries the code (a changes file, rule D3); it only counts the new ids.
- `fish.json` `lookalikes` gains the optional `hunt` of each pair, written by `tools/build_fish.py` from
  `tools/fish_lookalikes.json`.
- The hunts' data is built in idle time, not in an answer (answer cost: building it from every species' photos took about
  100,000 calls, which the first answer paid), and the hunts are tested on `achNow`, not on `achSnap`, whose counts the
  rated-world tests compare with the code before.
- `tests/fishjuvdiff.test.js` lets `huntDef` read `jd` (Baby faces), the one reader besides the juvenile card; the draw, the
  ease and the judging still never read it.
- Timing (rule L8): see the PR; the hard combinations from the players' confusions (design note 4.4) stay for later.
