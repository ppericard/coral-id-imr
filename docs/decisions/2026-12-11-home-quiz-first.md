# Home puts the quiz first: one Play door for every player, the tour replaced by one welcome card

Date: 2026-12-11. PR: #1931. Rules or docs touched: U12 (and the U9 clause on the tour bubble); DESIGN.md "Home hierarchy", "The welcome card"; docs/spec/cards.md "The welcome card"; docs/spec/front-end.md; REE-488.

## Context

A dive master who had not done the IMR course opened the app, went into Learn and Fish basics, and never reached the
quiz. On `main` the welcome tour's last step even made "Fish basics (5 min)" its main button for a new player, and Home
numbered the steps "1 Learn, 2 Practice", with Learn first in the tab bar. The quiz is what the app is for. Step 1 of
REE-488 (PR #1917) took the inventory of Home, the tab bar and the tour, and drew three mockups; the integrator
recommended A.

## Decision

Pierre, 2026-12-11 14:05 Manila (voice): «il faut pas que la première étape ça soit learn … il faut mettre en avant le
quiz, parce que c'est ça l'élément central de l'app. Et la partie learn … elle est là en support». At 14:07 he added that
it holds for everyone: «En fait c'est vrai pour tous les joueurs, incluant IMR. On ne va pas faire de page d'accueil
spécifique pour les RAs de IMR (du moins pas encore)». At 14:49, to the integrator's recommendation of mockup A: «Je suis
d'accord avec toi». Mockup A is:

- one big "Play the quiz" door on Home, with Learn, Identify and My progress as small tiles under it, one tap away;
- Quiz first in the tab bar (Quiz, Learn, Identify, Progress);
- the eight-step tour replaced by one welcome card that leads into the quiz;
- the basics offer of #1909 kept (it comes first in the quiz, to every new player);
- one Home for every player, IMR's Research Assistants included.

Built as the integrator's easy-to-correct choices (the mockup shows them; nothing here is costly to undo): the welcome card
shows the subject on screen as pressed and does not force a subject pick; the first-launch question is a Yes | No switch,
neither pressed until tapped, and Start the quiz waits for it; Escape closes the card with nothing answered and the quiz
asks the question later (the quiz already did for a player who skipped the tour); the card's one line of sign-in, "Already
playing on another device? Sign in", replaces the tour's sign-in step; the Home band carries the quiz's question
("Which genus?"); the "What I learn ›" link moved from the Learn door's kicker row to the Play door's.

## Consequences

- Rule U12 now says Home is the quiz first (the two doors of 2026-11-03 are replaced; the subject-switch relaxation of
  2026-11-04 stands), and DESIGN.md "Home hierarchy" says how. The clause of U9 about the tour bubble no longer has a bubble
  to apply to.
- `tour.js` is gone; `welcome.js` takes its place (`welcomeShow`, `welcomeFirst`). The device key `reefid-tour` keeps its name,
  so no player who saw the tour is welcomed again. The tour's steps (where to switch, the games, My progress, help) live on
  each page's ? help. The sign-in card is offered at 20 answers, from the header, and from the welcome card's link; closing
  the welcome card with Escape no longer offers it (the tour offered it once on an early skip).
- The first-launch question, the subject pick and the basics offer are unchanged in what they store. The fish names step
  was never on the tour since #1909.
- `UNITS[id].pick` and `UNITS[id].tour` are gone (the welcome card has no line per subject); `door` now holds `play`, the
  quiz door's title, and the Identify tile's words for a subject whose key is coming.
- Not built, the integrator's call: a "Quiz on these families" button on Learn pages (the mockups show it for all three
  variants) and mockup A's one "Start here" bubble on Play after a welcome card closed with Escape. Both are left out of A as
  Pierre defined it (14:49); easy to add; follow-up noted on REE-488.
- Closing the welcome card with Escape no longer offers the sign-in card once, the integrator's call: the guest card (#1924,
  REE-487) replaces the nudges, so the sign-in behaviour is settled there.
