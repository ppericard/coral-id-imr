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
Context's `s`, one text `g` (`core.js` `genPack`, read back by `genRead`): the generator's version (`GEN_V` 1), then one
entry an offer, a 5-character tag of its observation, its share of the weights the draw chose among (`photoSet`'s, given
the question's single-view and calibration coins), from which the reader computes offline the exact chance of the
offers drawn (each draw takes an offer by its weight among those left, so no other weight enters), its chance to be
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
logged: it needs the other observations' weights, which the device does not keep.

## Consequences

- `model.js` `GEN_V`, `obsTag`, `genRec`, `servedChances`; `bracketPick` also returns the two offers it
  mixes (`L`, `H`); `quiz.js` `brkServe` takes `photoSet`'s `gen`; `core.js` `genPack`, `genRead`, and `SEL_KEYS` and
  `selCheck` keep `g` (as many offers as in `of`). The reader: `tools/studies/ree395/selrecord.js` (`setChance`; the logged `subject:rank:Key` ids read through `core.js` `idDown`).
- About 55 characters per record for three offers, inside `SEL_MAX` (400), which is unchanged
  (`tests/selrecord.test.js`: the longest record the bracket sends today fits).
- Nothing served changes, and no random number is drawn: `SEL_V` stays 4 and no mechanics simulation (rule L11). No
  score, replay or rule reads the key: no rules version (rule D5). The sheet keeps it through `selCheck`, a changes
  file (rule D3); an older script drops it and the app needs nothing back, so no gate (rule D4).
- Not covered: questions not built by the bracket (the custom quiz, a comeback, an exam, a card's question, `SERVE` 0)
  carry no generator's record; the unit's own draw (which unit is asked) is not in the generator's record. A reserved photo the draw took back
  is not in the game views the reader matches tags against, so its offer reads with no key.
- Players see: nothing.
