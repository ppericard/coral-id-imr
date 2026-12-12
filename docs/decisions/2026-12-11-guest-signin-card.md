# A sign-in card for guests at the 5th answer of each session, with one argument for everyone

Date: 2026-12-11. PR: #1924. Rules or docs touched: U9, U11; docs/spec/sync.md "Accounts and signing in"; docs/spec/cards.md "Out-of-game prompts"; REE-487.

## Context

Players who stay guests are hard to follow: their progress lives on one device and nobody can tell who they are. The
one-time sign-in card of the 20th answer reached few of them and never came back.

## Decision

Pierre, 2026-12-11 14:05 (voice): at every new session, after a few quiz questions, a real card, a little hard to skip,
that offers to sign in, with a "Continue as guest" button («une vraie carte qui soit un peu difficile à skipper, qui
propose de se loguer … avec toujours un bouton qui permet de skipper en mettant un truc continue as guest»). At 14:07,
on the main button: «Idéalement, même les champs à remplir directement». So the card holds the sign-in fields itself and
submits through the existing sign-in (the name and 4-digit code of Q349 and Q423): one sign-in code path. At 18:17: «Oui»
to replacing the old one-time card of the 20th answer, and on the copy: «Un seul argument pour tous! Je vois ça je
zappe». The card says one thing to every guest, that their progress is kept, here and on any other device, and nothing
about IMR.

The integrator's calls, each easy to correct: the card comes at the 5th answer of the session, at the break at Next,
once per session, the session being the app's own (the one-tap question's); its buttons take no tap for 700 ms, Escape
is "Continue as guest". Its place among the other cards: it waits behind the cards that start the game, so a new player
meets the IMR question (REE-475), the basics offer, the first cards of the path, and only then this card, never two at
once. It is a nudge, and a player who has just met three cards is better placed to read it.

## Consequences

`quiz.js` `guestCardDue`, `guestCardNow`, `guestCardArm`; `sync.js` `GUEST_CARD`, `signinNudge(false, true)`. The
one-time card (`NUDGE_AT`, `nudgeDue`) is gone; `reefid-nudge` now holds the time the card last showed, and the old value 1
reads as long ago. Specified in [sync.md](../spec/sync.md#accounts-and-signing-in). The count and the wait are one line
each in `sync.js` if Pierre wants other numbers.
