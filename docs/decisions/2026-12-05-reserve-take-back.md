# The per-player reserve's take-back: practice takes a species' reserved photos back once it has no other new one

Date: 2026-12-05. PR: #1821. Rules or docs touched: L3, L11, L12, D5; docs/spec/reserve.md; docs/LEARNING.md "The reserve in the game", "Selection in shadow"; REE-248.

## Context

Each player's reserve (`core.js` `reserveOf`, `reserveSplit`) kept a few observations per unit with an exam out of
practice for good, so their exam could ask photos never shown. In a thin species a player who had seen every other
photo met repeats while the reserved ones waited. The design note
[2026-12-04-reserve-from-the-exams.md](../reviews/2026-12-04-reserve-from-the-exams.md) (option A, chosen by the
integrator on 2026-12-04 12:43) makes the reserve an order, not a cut, in two PRs: this take-back, then the size.

## Decision

In the practice draw (`model.js` `photoSet`, through `takeBack`), a species' reserved photos join the draw like any
photo once this player has no never-shown observation of that species left among the draw's practice photos, every view
it needs together. The note's "view drawn" is read as the draw's views together (an implementation call, easy to
correct): a question draws one observation across its views, and a view-by-view rule brought back a coral member's
close-up alone while another new colony of the genus was still there to show. Never shown as the exam reads it: on no unit and by observation (`shownAll`, rule L3). The exam's order
is unchanged: the reserved never shown, then any never shown, then the least seen. Pierre, 2026-12-05 19:12 Manila:
«la réserve elle était calculée pour chaque joueur. C'est pas une réserve commune … La réserve ne doit jamais impacter
le jeu. Si on n'a pas assez de photos, au moment de l'examen, on prendra des photos qui ont été peu vues.»

## Consequences

- The reserve never makes practice repeat a photo. Its one cost: while a species still has other new photos, practice
  explores among fewer of them (the reserved ones are a random draw by the player's hash).
- A photo taken back is a practice copy with no `ho` mark, so its answer is not logged `|h`. `|h` keeps its meaning
  (membership: the exam's answer on one of the player's reserved photos), so the log's format is unchanged.
- It applies to every question `photoSet` draws (the ordinary draw, an Again, a duel, a Find the X, the Duel tab) and
  to the Lab's photo games and Memory, which draw through it (`proto/lab.js` `labShots`); the cards and the sheets read
  the views, as before.
- Rule D5: no rules version (no replay reads the reserve or which photos practice draws). Rule D4: no gate. Rule D3: no
  sheet change (`model.js` only). The served draw moves, so the selection policy version `SEL_V` rises to 3.
- Rule L11: its mechanics question, "does the reserve ever force a repeat?", is answered by the unit tests
  (`tests/reserve.test.js`); otherwise regression. Rule L12: a replay cannot judge a change of the draw; the note's
  section 7 readings, in a Data issue, do.
- The reserve's size from the exams' structure (`core/tree.js`) is PR 2.
