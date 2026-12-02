# Within reach: a unit, an Again or a duel the player cannot answer near the aim is set aside, softly

Date: 2026-12-02. PR: #1701. Rules or docs touched: L11, L12, S1; docs/LEARNING.md "One draw weight", "Within reach", "One contrast queue"; REE-373, REE-374.

## Context

On the coral cohort of 2026-12-01, a beginner's abilities sank under the easiest photos of several genera, and the
engine kept asking them: the draw gave a badly known unit the most weight (`drawW = 1 − x·c`), and every mix-up queued
an Again two questions later whatever its chance. The first reading proposed easier photos; Pierre answered that the
photos are what they are and the engine must adapt. The REE-374 study then measured the Again as the path that presses
most, and the question became whether to build this as a stopgap now or wait for the study's wider selection by reach.

## Decision

The engine sets aside, softly, a unit whose easiest question is out of reach of the target, and the questions go to the
units the player can answer, even when the others are open. Pierre, 2026-12-02 ~05:58 Manila: «si on n'a pas de photos
faciles pour ces genres, ben, il faut pas proposer ces genres dans le quiz. Il faut travailler sur les genres qui sont
faciles, même si ces genres-là sont ouverts. Pour moi, le moteur de dynamique de difficulté, il devrait s'adapter à ce
cas-là.»

Built now as a stopgap, continuous and behind one switch: Pierre, 2026-12-02 07:28 Manila, «1 oui». An Again out of
reach waits, and holds back no other contrast question: Pierre, 2026-12-02 07:28 Manila, «4 oui». The switch's starting
value (`REACH = 1`, the photo draw's own width) is the integrator's call, easy to correct.

## Consequences

- `model.js` `reachOf` multiplies the draw weight outside the exam; `reachPick` gates the Again and the slipped duel in
  their own formats; `quiz.js` `planPhoto` keeps a waiting pair in its place and lets the duels, Find the X and the next
  pair through. `REACH = 0` turns all of it off. Every subject (rule S1); no sheet change and no rules version.
- The mimicry class's Agains and duels went through the gate after it (REE-378, part 2: the design note
  docs/reviews/2026-12-02-replay-and-mimicry-design.md): `model.js` `mimDrill` gives both the photos the question may
  show and its easiest question, so the same «4 oui» holds for them, and a mimicry Again out of reach waits.
- The real log decides its value (rule L12; the replay and the tables in docs/LEARNING.md "Within reach"); the simulator
  could not see the mechanism (rule L11).
- It leaves the REE-374 study's other pieces open: the loop on the realised rate, the too-easy side, the hold reading the
  logged expectation without the format offset.
