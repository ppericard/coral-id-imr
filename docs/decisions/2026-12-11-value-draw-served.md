# The value draw serves the photo quiz, built switched off: no Again, the duel the one 2-choice format

Date: 2026-12-11. PR: #1920. Rules or docs touched: L11, L12, D5; LEARNING.md "The value draw served", "One contrast
queue", "Selection in shadow"; docs/spec/answer.md "Context"; REE-492, REE-395.

## Context

The rewrite's ordered list (REE-395) ends with step 10: the value draw (PR 9, #1907, `model.js` `valueDraw`) on the
offers over the whole tree (PR 8, #1857) serves the question in place of the bracket. Its pick is logged in shadow as
`vd` (#1913). The Again is still a route of its own: a miss queues its pair, served two questions later (`quiz.js`
`rematchAdd`, `CONTRAST`), outside any draw.

## Decision

Pierre approved the rewrite's PRs 1 to 10 on 2026-12-07 20:49 Manila. On 2026-12-11 14:49, choosing to keep the Again
as it is until the value draw serves: «ok. Mais faut avancer sur la refonte du coup» (REE-492). On the Again, 2026-12-10
16:40 (REE-395): «faire un seul format de choix, oui. Le fait que ce soit après une confusion récente, c'est une raison,
mais c'est une raison qui ne doit pas être explicite, qui doit être juste le moteur a accès à toutes les données et donc
il choisit de remonter ça et de proposer cette question parce que ça maximise l'apprentissage du joueur». And 2026-12-11
14:51: «Si c'est le cas, il ne faut plus les séparer. Le Again disparaît et le seul format qui reste c'est le duel». On
the duel, 14:52: «le duel peut servir à cibler des faiblesses, mais sans trop appuyer dessus jusqu'à ce que ça fasse
mal».

So `model.js` `SERVE` 2 serves the value draw (`quiz.js` `planValue`): the question asked is the offer drawn, a comeback's
too; the pairs mixed up are duel offers (`OFFER_V` 3); a miss queues nothing and the queue is never read. `SERVE` stays 1.
Chosen while building, the integrator's call (each easy to correct, nothing served while off):

- **The switch is `SERVE` 2 with `SEL_V` 6, not a rules version** (rule D5): which question is asked moves no progress
  rule; the replay reads the answers, whatever chose them. `SEL_V` is the selection policy's version, raised when the
  served policy changes; it moves only with the switch, so the bracket's records and seeded numbers stay as they are.
- **What stays outside the draw**: a unit's first cards and a unit due after its card (the path's: no offer is a card),
  the custom quiz, the Duel tab, the ultimate exam; a unit at its mastery exam when the draw asks it gets the exam's
  question, as under the bracket; with no offer, the bracket's rule.
- **What the Again did, carried or dropped**: its prompt becomes the duel's ("Look-alikes: A or B?"), its mode the duel's
  (`quiz|d|k2`); the line "This pair comes back as a duel in a moment" is not shown (nothing brings it back); a mimicry
  pair's Again on the pair's species becomes a duel on the units' own photos (the offers leave the mimicry class out, as
  PR 8 decided); its spacing, reach coin, waiting age `wa` and pending kind go. No stored format changes: the modes, the
  record's keys and the pending question's kinds are the existing ones.
- **The record is made as the question is planned**: `o` and `vd` the offers it was drawn from and the pick, which the
  answer keeps.

## Consequences

- Players see nothing: `SERVE` is 1. `tests/valueserve.test.js` pins, on `main`, the questions and records of a seeded
  run with the switch off; with it on, it holds that each question is the offer `vd` names and that a pair mixed up is
  served as a duel with no miss.
- Switching it on is a separate step (REE-492): after the drift study and its refit (REE-485) and the reading of `vd` on
  real players (REE-483's method). It is one line, `SERVE = 2`, and moves `SEL_V` to 6 and `OFFER_V` to 3.
- Specified in LEARNING.md "The value draw served", with the switched-on run's figures in the PR.
