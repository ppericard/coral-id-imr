# Matrix: four links, then the verdict; the per-pair feedback of the Lab prototype is gone

Date: 2026-11-30. PR: #1674. Rules or docs touched: U2, U3, U13, P5; docs/spec/basics.md "The Lab"; amends
[Matrix: a Lab prototype](2026-11-19-matrix-lab.md) ("The pair's feedback", "The end of a round").

## Context

The Matrix prototype checked each pair as soon as it was made (Q321, built in 2026-11-19-matrix-lab.md): a right pair
was kept and named, a wrong one crossed, with a free retry. Pierre tried it and objected to that feedback.

## Decision

Pierre, 2026-11-30, 11:16-11:18, after trying it: «ce qui me gêne, c'est qu'on donne la réponse dès le premier clic.
Pour moi il faut attendre que la personne ait fait les 4 clics. Donc potentiellement avec 4 couleurs différentes
d'ailleurs pour montrer les liens avant de dire si c'est bon ou si c'est pas bon, parce que sinon en fait la difficulté
diminue au fur et à mesure qu'on répond». Launched on 2026-12-01, 13:36: «ok».

So, in the Lab prototype only (`proto/matrixgame.js`, its page and CSS), the per-pair feedback and the free retry of the
2026-11-19 record no longer hold. Its draw, its five names, its photos and its subjects are unchanged. The round is:

- Each link (a photo and a name, tapped in either order) shows at once on both, in its own colour and its own shape (a
  circle, a square, a triangle, a diamond), and says nothing of right or wrong.
- A link can be undone or changed until the fourth: a tap on a linked photo or name frees it and takes it again, a tap
  on a name or photo that is linked elsewhere moves the link, and Undo (or Backspace) takes the last link made back.
- The fourth link judges the round: each photo gets a tick or a cross, a wrongly linked photo says the name it was given
  and the unit it is, every photo opens whole, named and credited (rule P5: only now), the names used are ticked or
  crossed, and the quiz's own short sheet says how many links were right (all four, some, none), with the decisive line
  of the first wrong link.
- The Lab still logs, counts and saves nothing; the main quiz is untouched.

Choices made while building, none decided with Pierre, each easy to change (integrator's calls): the four colours
(`--mx1` to `--mx4`, picked to stay apart for protan, deutan and tritan sight, light and dark, with the shapes covering
greyscale), the shapes, the colours going neutral at the verdict, the count and Undo line under the names, the
verdict and the correct names shown together rather than one after the other, and the sheet's wording.

## Consequences

- Rule U3's "colour never alone" holds for the links: the shape is the second cue, the verdict's tick and cross the third.
  The link colours are not `--good` and `--bad`, so no hue means two things on a screen.
- Tests: `tests/matrixgame.test.js` (`mxLinks`: nothing judged before the fourth link, any order of taps, the places of
  the links, change and undo; `paint` says no verdict) and `tests/matrixgame.check.js`, played by the corals', fish and
  sea slug smokes (no verdict before the fourth link whatever the first three are, change and Undo, a round all right,
  two wrong and none right, one screen in every state).
- Left as before (2026-11-19-matrix-lab.md): scoring and the `mx` format, for when Pierre has judged it by taps; Matrix
  graduates only with his word (rule U13).
