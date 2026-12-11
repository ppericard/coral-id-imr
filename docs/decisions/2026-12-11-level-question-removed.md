# The first-launch level question is removed, with its replacements

Date: 2026-12-11. PR: #1909. Rules or docs touched: L10, S1, W19; LEARNING.md "The first-launch question"; docs/spec/cards.md; docs/spec/fish-game.md; docs/FISH_PATH.md; REE-475, REE-456.

## Context

The first-launch question asked how well the player knows the subject (new, had the IMR course, know well). Study #1902
(PR #1902, REE-456) found it moves only the very first question's draw, and
that the question at its best adds at most 0.05 of questions in band after answer 20 (0.07 to 0.08 for a fish beginner
until 50). Pierre set the criterion on 2026-12-11 05:55 (the engine finds the level within 20 to 50 answers) and, at
09:23, to «On retire la question de niveau dès maintenant, avec ces remplacements, sans attendre REE-474 ?»: «ok».

## Decision

The level question goes, with the fallback check at 40 and 60 answers («ca on n'a plus besoin du coup») and the answer
inferred at 50. The first-launch question is now "Are you in IMR's Research Assistant programme?", read by the same
`imrSaid`. What the old answer drove is replaced:

- IMR membership: its own question. Yes is stored as the record's existing `imr` answer, no as `new`, both with the via
  `member` (`core.js` `MEMBER`): no new field, no sheet column, so an old record and a new one read alike, and the replay
  and the sheet script read the same fields as before.
- The basics module: an offer to every new player of a subject that has one, before the first cards, with the skip button
  «Nah, I know it all already 😎» (Pierre, 09:11: «ca peut juste devenir une offre pour tout le monde a la place avec un
  bouton rigolo»; the words approved 09:23: «parfait!»).
- The first cards' Open all box: independent of any answer (09:11: «ca c'est independant»), shown to every player as its
  own rule allows.
- The mystery tiles: one rule for every subject and player (09:11: «C'est quoi cette exception a la noix?»); the coral
  exception for "new" goes.
- The fish names step: no longer at the welcome (09:23: «ca me parait un peu tot non?»). Integrator's proposal, sent to
  Pierre at 09:27 and not yet confirmed: ask it on a card when the player's first family reaches Advanced (where the
  names rows start to act). Pierre, 09:43: shown to IMR RAs too, at the same moment as everyone («il faut homogeneiser le
  code, pas rajouter une nouvelle voie dans le code»). So the step has no trigger of its own: it is reached where the
  Scientific names offer card is (the set's `due`, `quiz.js` `bonusOfferDue`), and `bonusOfferShow` shows the names card in
  the offer's place, one card. No exception for an IMR player, and no preset of the names rows for one is written by it; a
  record that already holds names rows keeps them and is not asked.
- The names card asks which names to add, and turns nothing off. It first offered three exclusive answers (Common names,
  Scientific names, Both), two of which turned a row off. Pierre, 10:46: «On n'a jamais, jamais, dit que c'etait l'un ou
  l'autre...»; to «On pourrait plutôt demander « Lesquels veux-tu ajouter ? », en cochant l'un, l'autre ou les deux, sans
  rien éteindre», 10:48: «plutot oui». So the card is a tick for Common names and one for Scientific names, either, both
  or none, then Done: a row already on is shown ticked and stays on, a ticked row is turned on, and a row not ticked is
  left as it plays (an offer answered "Not now"). Common names are on by default, so they are always shown already on when
  the card is asked. The card keeps no mark of its own: closing it writes the rows (`app.js` `namesAnswer`).
- The six IMR-course genera (Chromis, Dascyllus, Pomacentrus, Amphiprion, Heniochus, Naso) open from their family's Open
  Water for an IMR RA whatever the names rows say. Until this PR an IMR RA skipped the names step, so their Scientific
  names row always stayed on; showing them the step exposed that the row's Off took the course's genera away. Pierre,
  10:48: «Oui, c'est une exception justifie par le parcours pedagogique», and «c'etait toujours ce qui etait prevu non?»:
  yes. It is a declared subject-path exception (rule S1): the Scientific names set declares `keep: true` (`app.js`
  `UNITS` fish `sets`), read by `autoOf`, and `tests/scigenera.test.js` lists the sets that keep their auto units under an
  Off (this one only). Only the genera stay: the species by their scientific names that hang from them follow the row
  (`sciUp`), and the What I learn row says so when it is Off (`rowOffLine`).

Players who already answered keep what they have: nothing in a record is rewritten; the former level answers, their
history, their prior and `ease` are read as before.

## Consequences

- The "Did you know?" basics tip had one audience, the answer "new"; it goes (a player who skipped the offer said they
  know the module). Home's line under 50 answers stays.
- A player with no record, whatever their answers so far, is asked the IMR question on a card (an existing player past 50
  answers was never asked before, the answer being inferred).
- A yes keeps the `imr` answer's start prior (p 0.5), as every IMR answer had; a no is the default player's (p 0).
- The names card turns nothing off, so it cannot take the course's genera from an RA, and no question on screen is left
  about a unit the answer took out of play (the pool only grows: `tests/namesrows.test.js`). The What I learn row's Off
  still stops every other genus of the set and the species, and for an IMR RA keeps the six course genera.
- The names card is asked once with no mark of its own: every way out of it writes the rows it offers (`app.js`
  `namesAnswer`, as the offer's buttons do), so the rows are no longer fresh.
- The basics offer is marked offered by its buttons, not by being shown: a card closed unanswered (the tour's Back closes
  the one the quiz made under it) comes back when the quiz does.
- `core.js` loses `startCheck`, `startBand`, `levelFit`, `startNext`, `startInfer` and the `CHOICE` thresholds; the sheet
  script's embedded core follows (changes file).
- The opening's pace (`openPace`, `OPEN.MAX`) is unchanged; following the state's certainty waits for REE-474.
