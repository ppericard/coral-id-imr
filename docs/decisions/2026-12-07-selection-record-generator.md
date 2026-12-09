# The full selection record: the offer generator's version, offers, sampling and serving chances and memory logged per question, in one text

Date: 2026-12-07. PR: #1830. Rules or docs touched: L3, L11, L12, D3, D4, D5; docs/spec/answer.md "Context"; docs/LEARNING.md "Selection in shadow"; REE-395.

## Context

The engine rewrite's comparison of the two syntheses (REE-395, branch `claude/ree-395-comparison`,
docs/reviews/2026-12-07-engine-reference-model-comparison.md, section 7.1 step 2) found that every later step (the
baselines, the selectors in shadow, a served change) is judged by weighted readings of first-met answers per player.
Those need, per question, the offers that were considered and each offer's chance from both sources of randomness: the
offer generator's sampling and the pick. The record (#1789, #1825) logged the offers' predicted chances (`of`) only.

## Decision

Pierre approved PRs 1 to 10 of the rewrite on 2026-12-07 at 20:49 Manila (as relayed by the integrator); this is PR 2.
A question the bracket builds as several offers (`model.js` `photoSet` with `alt`, `quiz.js` `brkServe`) logs, in the
Context's `s`, one text `g` (`core.js` `genPack`, read back by `genRead`): the generator's version (`GEN_V`, left out
while it is 1), then one entry an offer, a 5-character tag of its observation, its share of the weight still left when
it was drawn (its weight in `photoSet`'s draw, given the question's single-view and calibration coins, over the weights
of the observations not yet drawn), from which the reader computes offline the exact chance of the offers drawn (each
draw takes an offer by its weight among those left, so the chance in their order is the product of these shares, and
no other weight enters), its chance to be
served given the offers (`servedChances`: the bracket's `ph` and `1 - ph`, or 1), its colony's photo memory bucket for
the player (0 new, 1 missed, 2 and 3 shown and right), and `c` on a calibration question (rule L3's exploring share).
Choices made while building, the integrator's call: the offer set is logged as tags rather than a seed, since
rebuilding it from a seed would need the device's whole state (photo memory, abilities) while the tags are 15
characters for three offers; chances to 3 significant digits, so a small chance keeps its size for an inverse weight;
one text rather than six keys, because six keys (about 100 characters) put the shortest coral history over its
storage ceilings (coral:50: 83,230 characters read and 60,341 written per answer against 83,000 and 60,000), and the
budget is held by making the record cheaper, not by raising them; shares rather than each offer's chance to be among
the offers, because that chance needs every pair of the pool's observations (about 200 ms a question on the Wrasses'
3,800 photos, Codex on #1830), while a share is one pass. Each offer's own chance to be among the offers is then not
logged: it needs the other observations' weights, which the device does not keep. Each share is of the weight left
when the offer was drawn, not of the whole (Codex on #1830, comment 4831461931): shares of the whole, rounded one by one,
left the reader dividing by a remainder their rounding swamped near the pool's end (0.7504, 0.2404, 0.0092 logged as
.75, .24, .0092 read the third offer's chance as 0.92 for 1); a share of the weight left is the factor the chance
multiplies, so each factor keeps its 3 digits, and the other orders' factors come from products of them, never a
difference. The chance of the offers in their order is then within 0.5 % a factor; a set's chance in any order also
reads the weight no offer took, a product of 1 minus each share, which a share near 1 but under it (say 0.982) keeps
less closely (to 0.05 % of the share over 1 minus it, about 3 % there); at the pool's end (a share of 1) it is exact.
The digits are the same 3; without the version while it is 1, the record is shorter by 2 characters, and the shares of the
weight left, larger than those of the whole, take fewer leading zeros: coral:50 writes 59,962 to 59,976 characters per
answer in two local runs (60,003 before on CI, ceiling 60,000, unchanged).

## Consequences

- `model.js` `GEN_V`, `obsTag`, `genRec`, `servedChances`; `bracketPick` also returns the two offers it
  mixes (`L`, `H`); `quiz.js` `brkServe` takes `photoSet`'s `gen`; `core.js` `genPack`, `genRead`, and `SEL_KEYS` and
  `selCheck` keep `g` (as many offers as in `of`). The reader: `tools/studies/ree395/selrecord.js` (`setChance`; the logged `subject:rank:Key` ids read through `core.js` `idDown`).
- About 50 characters per record for three offers, inside `SEL_MAX` (400), which is unchanged
  (`tests/selrecord.test.js`: the longest record the bracket sends today fits).
- Nothing served changes, and no random number is drawn: `SEL_V` stays 4 and no mechanics simulation (rule L11). No
  score, replay or rule reads the key: no rules version (rule D5). The sheet keeps it through `selCheck`, a changes
  file (rule D3); an older script drops it and the app needs nothing back, so no gate (rule D4).
- Not covered: questions not built by the bracket (the custom quiz, a comeback, an exam, a card's question, `SERVE` 0)
  carry no generator's record; the unit's own draw (which unit is asked) is not in the generator's record. A reserved photo the draw took back
  is not in the game views the reader matches tags against, so its offer reads with no key.
- Players see: nothing.

## Amendment: 4 digits (2026-12-08)

4 digits: Pierre, 2026-12-08 05:28: «Pour la précision de l'enregistrement de la sélection, oui, on peut passer à 4
chiffres, oui. Je suis d'accord. … je suis pour qu'on enregistre autant d'informations que nécessaire à partir du
moment où ça reste des chiffres significatifs». Each chance in `g` (the shares of the weight left and the chances to be served) is
now written to 4 significant digits (`core.js` `genPack`, `model.js` `genRec`), so the chance of the offers in their
order is within 0.05 % a factor drawn instead of 0.5 %. The rows logged with 3 digits still read: `genRead` takes a
chance of any number of digits up to 10 characters (`tests/selrecord.test.js`: an old row through the sheet's check and
the reader). Pierre also said a ceiling may be raised when it is justified, the budget being arbitrary. The size of
the raise below is the integrator's call under that answer. Measured on
coral:50 (seeds 1 to 3), the 4th digit adds 30 to 36 characters written and 40 to 49 read per answer: 60,005 / 59,255 /
59,533 written and 82,782 / 81,948 / 82,327 read. Only the written count passed its ceiling, so coral:50's `setChars`
goes from 60,000 to 60,100 (the old ceiling plus about twice the largest addition); its `getChars` stays 83,000 and no
other ceiling moves (`tools/answercost-budget.json`). `g` is still read by no score or replay: no rules version (rule
D5); the sheet's copy of `core.js` changes, so a sheet version at merge (rule D3); the previous script keeps the 4-digit
records too, so no gate (rule D4).
