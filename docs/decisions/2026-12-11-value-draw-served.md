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

**2026-12-22 18:55 Manila (REE-492): merge it switched off, with two behaviours.** «Oui aux deux», to two questions put
together; the first was to merge #1920 switched off with these two (the second, REE-537, is another subject):

1. When every offer seems too hard, the draw picks among all of them by value, not always the easiest duel (the PR's
   question 2, option (a); "The fallback reads the value" below).
2. In the custom quiz, the wrong choices come from every unlocked unit (the PR's question 3, option (a); "The custom
   quiz" below).

He did not decide to switch it on: `SERVE` stays 1, and that stays a separate step ("Consequences").

So `model.js` `SERVE` 2 serves the value draw (`quiz.js` `planValue`): the question asked is the offer drawn, a comeback's
too; the pairs mixed up are duel offers (`OFFER_V` 3); a miss queues nothing and the queue is never read. `SERVE` stays 1.
Chosen while building, the integrator's call (each easy to correct, nothing served while off):

- **The switch is `SERVE` 2 with `SEL_V` 6, not a rules version** (rule D5): which question is asked moves no progress
  rule; the replay reads the answers, whatever chose them. `SEL_V` is the selection policy's version, raised when the
  served policy changes; it moves only with the switch, so the bracket's records and seeded numbers stay as they are.
- **What stays outside the draw**: a unit's first cards and a unit due after its card (the path's: no offer is a card),
  the Duel tab, the ultimate exam; a unit at its mastery exam when the draw asks it gets the exam's question, as under
  the bracket; with no offer, the bracket's rule.
- **The custom quiz runs on the same engine, on the units the player chose.** Pierre, 2026-12-12 06:18 Manila: «le
  quiz personnalisé il doit aussi tourner sur le nouveau moteur avec les mêmes règles que le quiz normal. C'est juste
  qu'on réduit les genres, on réduit les unités avec lesquelles on travaille. Le moteur il est le même. Là, tu es en
  train de créer des exceptions ou de garder plutôt des exceptions qui n'ont pas lieu d'être. Donc, le quiz
  personnalisé, il doit tourner sur le même moteur, et la seule différence, c'est les unités qu'on choisit de jouer.»
  Under the switch its questions go through the same value draw (`quiz.js` `planValue`), the offers holding only the
  cells that ask a chosen unit (`model.js` `offerCells` `ask`), and the value counting those units (`valueDraw`): no
  Again, the same formats, aim, fallback and brake, one code path. Its choices and a duel's other side are drawn as the
  photo quiz draws them, among the units unlocked, never a locked one (rule L4). Today its choices come from the
  chosen units first, topped up from the units unlocked (`customChoices`), and still do while the switch is off;
  under it they come from every unit unlocked (Pierre, 2026-12-22 18:55, above).
- **What the Again did, carried or dropped**: its prompt becomes the duel's ("Look-alikes: A or B?"), its mode the duel's
  (`quiz|d|k2`); the line "This pair comes back as a duel in a moment" is not shown (nothing brings it back); a mimicry
  pair's Again on the pair's species becomes a duel on the units' own photos (the offers leave the mimicry class out, as
  PR 8 decided); its spacing, reach coin, waiting age `wa` and pending kind go. No stored format changes: the modes, the
  record's keys and the pending question's kinds are the existing ones.
- **The record is made as the question is planned**: `o` and `vd` the offers it was drawn from and the pick, which the
  answer keeps.

**The brake and the fallback, after the first switched-on run.** That run showed no Again and a better aim, but no
natural brake: for a new player every offer sat under the aim in most questions, and the draw then took the offer
nearest the aim, the 2-choice question (62% duels on the sea slugs, a pair back within 10 questions in 42% of them).
Pierre, 2026-12-11 18:17 Manila, on that reading: «Le moteur se trompe. J'affirme qu'il y a clairement des
photos/questions faciles-ish pour un joueur débutant». Against hand-set numbers, 2026-12-04 06:16: «C'est quoi ces
seuils arbitraires en dur?». The integrator's brief for this step (2026-12-11, the night's work on REE-492): a brake
that comes from the model, never a hand-set cap; with every offer under the aim, draw by the value read from the model,
not a fixed easiest format.

- **The fallback reads the value** (`VALUE_V` 2). With offers of value on one side of the aim only, each is drawn by its
  value over its sampling chance times its reach of the aim: exp(−z² / 2), z the distance of its chance from the aim
  over the spread of its own logit. This is the weight "Within reach" gives a unit under the aim (Pierre, 2026-12-02
  ~05:58: «le moteur de dynamique de difficulté, il devrait s'adapter à ce cas-là»; its
  [record](2026-12-02-within-reach.md)), with the state's own spread as its width. No number is set. With no spread
  left, it is the nearest offer, as before. Drawing among all the offers by value, less the further
  they sit from the aim, is Pierre's answer of 2026-12-22 18:55 (above); the weight's formula is the integrator's call.
- **No brake is added: the model has one.** A miss lowers the chance the state gives a pair, and the draw serves a
  question under the aim less the further under it sits. A pair's share of the draw peaks where its chance meets the
  aim and falls with every miss after (`tests/valueserve.test.js`). The first run's repeats came from the fallback
  taking the nearest offer, which pressed the pairs answered right, not the pairs missed.
- **What stays open for the switch-on**: how many 2-choice questions a new player gets (corals 38%, and 32% on the
  refit's models, against the bracket's 22% to 23%; sea slugs 15% to 51% by run) and how many typed questions (a new
  fish player: 20%, and 30% on the refit's models, up to 53% in a run). The refit (#1911, its head `39ae5403`) does
  not settle either. On Pierre's point of 18:17 it does change the corals: a new coral player's offers hold a question
  other than a duel at or above the aim in 88% of the first 50 questions, against 41% before. The fish's already did
  (86%, then 97%). The sea slugs' model still has no part for a unit, a format or a photo, and nothing can be told
  there (50%, then 54%, from 2% to 88% by run).
- **The typed questions rest on a part of the model the log has not checked** (LEARNING.md "The value draw served"):
  the log holds 11 typed answers on a unit the player had answered fewer than 3 times. The fix is a part of the
  model, the typed format's difficulty read against what the player holds of the unit; it is described for #1911 or a
  follow-up issue, and no served model is changed here.

## Consequences

- Players see nothing: `SERVE` is 1. `tests/valueserve.test.js` pins, on `main`, the questions and records of a seeded
  run with the switch off, the photo quiz's and the custom quiz's; with it on, it holds that each question is the offer
  `vd` names, that a pair mixed up is served as a duel with no miss, that a pair missed again and again is let go, and
  that the custom quiz asks only the units chosen, with no Again, and that a question the value draw chose never takes
  the bracket's slot for a duel or a Find the X.
- The pick logged in shadow (`vd`) is the new fallback's from this PR on: its first field, the draw's version, reads 2.
  Nothing served moves, so no rules version and no `SEL_V` (rule D5).
- Switching it on is a separate step (REE-492): after the drift study and its refit (REE-485) and the reading of `vd` on
  real players (REE-483's method). It is one line, `SERVE = 2`, and moves `SEL_V` to 6 and `OFFER_V` to 3.
- Specified in LEARNING.md "The value draw served", with the switched-on run's figures in the PR.
