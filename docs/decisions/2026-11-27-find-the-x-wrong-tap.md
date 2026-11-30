# Find the X: a wrong tap is a miss on the unit asked and a mix-up of the pair, never the tapped unit given

Date: 2026-11-27. PR: #1663. Rules or docs touched: L2 (its scope), L11, L12, D3, D5; docs/LEARNING.md "The genus
wrongly given in the Elo", "One scorer", "The domain-score bar", "Find the X slipped into the fish quiz", "Full replay";
docs/spec/quiz.md "What each mode counts"; docs/spec/model.md.

It changes [2026-11-20-find-the-x-own-offset.md](2026-11-20-find-the-x-own-offset.md), whose context read the photo
tapped as the unit given (rule L2).

## Context

Two blind studies of REE-26 ("what each wrong answer should change") found the same logic bug: in Find the X (one
name, four photos), tapping B's photo on "Find the A" was scored as a naming question, so B took rule L2's false alarm
(its recent results, its run, the end of its exam, a test of its learned mark, its false-alarm rate) although the
player never gave B's name. They also confirmed REE-343 (a corallites hint left closed entered the scored difficulty)
and named REE-338 (an answer could be scored before its photo was in).

## Decision

Pierre, 2026-11-27 ~08:43 Manila, to point 11 of the arbitration point: «ok» to "(a) fixing the Find the X
misattribution (a tapped decoy counted against the decoy's unit) together with REE-338 and REE-343 in one rules
version" (docs/ANSWERS.md). The integrator's reading, recorded there: only the part common to both studies goes ahead.
So a wrong tap stays a miss on A and a mix-up of the pair, and nothing of B's record moves. Whether A also takes a false
alarm (study A's option A1) is one of the points where the studies differ, and waits for the outside view on REE-26.
How the false alarm is kept out is a choice made while building, an implementation detail for the integrator to
confirm: the pair's counts stay where every
reader of the player's mix-ups finds them (`off`, `conf`), and the Find the X share is counted again in two maps (`fo`,
`fc`) that `faOf` takes off.

## Consequences

- `core.js` `scoreAnswer` `fx` (the game's `recordAnswer` from the tiles, the replay from `|f`, `findMode`); `faOf`,
  `faTable`, `mergeProgress`, `renameUnits` and `replayedOf` carry `fo` and `fc`.
- `quiz.js` `qGate`: a scored question opens its answers and its clock only once its photos are in (a Find the X its
  four tiles; a photo-to-name question each photo in or failed for good, at least one in). The photos not in, and a
  hint left closed, are out of the difficulty, the one-view term and the time term (`recordAnswer` `seenPh`).
- Rules versions: corals 17 (no replay change; it marks the answers scored the new way), fish 9, sea slugs 6. On the
  real log of 2026-11-30, the 19 Find the X answers were all right, so no record of a tapped unit changes; taking their
  tiles out of the false-alarm denominators moves 19 bars of 3 players' fish and sea slug units down by 0.39 points at
  most, none across the exam's entry or the keep rule (the PR's L12 table). The change is undone by a later rules version.
