# The Lab's look-alike games draw their pair through the quiz's duel draw, so they favour what players confuse

Date: 2026-12-01. PR: #1676. Rules or docs touched: S1, L4, U13; docs/spec/basics.md "The Lab"; REE-7, REE-362.

It changes the draws of [Same or different?](2026-11-19-same-or-different-lab.md), [Odd one out](2026-11-19-odd-one-out-lab.md)
and [Life stages matched](2026-11-21-life-stages-lab.md), each of which drew uniformly among declared look-alike pairs (or
among the family's species).

## Context

The three Lab games set look-alikes against each other, but drew the pair uniformly, so a pair nobody confuses came up as
often as the pair a player keeps mixing up. Two blind studies of REE-362 and their comparison (2026-12-01) agree that the
games should favour the look-alikes players confuse. The quiz already has that draw: `quiz.js` `duelPick`.

## Decision

Pierre, 2026-11-30 11:16 Manila, on Same or different?: «À condition que ça favorise les choses que les gens ont tendance à
confondre, parce que si c'est pour montrer des trucs vraiment différents, il n'y a pas trop d'intérêt». Odd one out,
11:18: «pareil […] il faut que ça ait tendance à favoriser des choses que les gens peuvent avoir tendance à confondre».

The order as carried out (REE-7, REE-362; both studies and their blind comparison agree): each game draws its pair through the quiz's own
`duelPick` over the units the player has unlocked, the same function and no copy (rule S1): this player's own mix-ups
x3, the pairs players often confuse and the classic look-alikes x2, the rest x1, the data's look-alikes and the mimicry
class's pairs included. There is no fallback to unrelated units: with no look-alike pair unlocked (a new player) there
is nothing to ask, as in the duels. Life stages matched, which sets species and not units against each other, draws the
pair of families the same way and takes its wrong choices from that pair's two families.

## Consequences

- `proto/samediff.js` `sdPlan`, `proto/oddone.js` `ooPlan` and `proto/lifestages.js` `lsPlan` take the page's pair draw
  (`keep => duelPick(units, keep)`) and ask `keep` to leave out a pair with nothing to ask. Odd one out no longer falls back
  to any unlocked unit when the shown unit has no look-alike, and Life stages matched no longer takes a wrong choice from
  a family outside the pair. `duelPick` is a global of `quiz.js`, already read by the Lab pages: it is not changed, so the
  quiz's draws are not either.
- The games stay untimed and record nothing: `tests/samediff.test.js`, `tests/oddone.test.js` and
  `tests/lifestages.test.js` still grep the games and the shared helpers for the recorders, and now for any copy of the
  duel draw's pieces.
- Tests: each game picks a fixture player's own mixed-up pair more often than an unrelated one (`tests/labduel.js` runs the
  real `duelPick`), and `tests/choicelabels.test.js` holds the quiz's draws for a fixed seed.
