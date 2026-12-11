# The value draw on the whole-tree offers, in shadow: the value corrected, study B's fallback, its pick logged as vd

Date: 2026-12-11. PR: #1907. Rules or docs touched: L11, L12, D5; LEARNING.md "The value draw, in shadow"; REE-479,
REE-395.

## Context

The comparison of the two syntheses (docs/reviews/2026-12-07-engine-reference-model-comparison.md, section 4.4 and its
question 8 (a)) recommends three selectors in shadow on the same complete offers: today's rule, study B's bracket, and
study A's value draw with the value corrected and a fallback when no offer is on one side of the aim. PR 8 built the
offers over the whole tree and logs them ([the decision](2026-12-09-whole-tree-offers-shadow.md)); its last line: «PR 9
runs the corrected value draw on these offers in shadow, beside the bracket and today's rule».

## Decision

Pierre approved the rewrite's PRs 1 to 10 on 2026-12-07 20:49 Manila, PRs 3, 7, 8 and 9 again on 2026-12-09 08:27
(«let's go»), and launched this one on 2026-12-11 09:51 («ok» to «Je lance les deux ?», the refit and PR 9 in shadow;
REE-479). Against hand-set numbers, 2026-12-04 06:16: «C'est quoi ces seuils arbitraires en dur?».

`model.js` `valueDraw` gives, for the offers a question's record holds, each one's chance to be served: its value
times e^(y P) over its sampling chance, y solved so that the mean chance is the aim in force. The value is the fall a
rank-one step of the state brings to the variance of every unit's fresh-specimen, unaided prediction, covariance kept:
the comparison's correction of study A's sum of each part's own fall, which changes when a skill is written as two
parts. Chosen while building, the integrator's call (each easy to correct, nothing served depending on it), each with
its source:

- **No number is set.** y is solved at each question; the value's terms are the state's (its parts' variances and
  noise, the answer's information as `core.js` `stateStep` weighs it); the aim is the bracket's (`bracketAim`).
- **The terms with no model yet take their structural value**: the photos' ceiling ι = 1 (the synthesis's section
  6.3), equal weights over the units in play (its section 4, "equally otherwise"), one band. The repeat discount λ =
  min(1, P new / P) is study A's (section 6.7), the specimen taken as new being the state's prediction with its observations read as never seen (1 while the served
  model has no photo memory part; the draw never reads the memory itself).
- **The fallbacks are study B's nearest acceptable offer** (the comparison's section 4.4, objection 6): offers of value
  on one side of the aim only, the draw's own limit (the nearest of them, by value over sampling chance; `one`); no
  offer of value (no state served), the nearest offer by its sampling chance alone (`nv`).
- **The offers the record holds**, so a reading of the log sees the set the draw read.

**The log field `vd`, decided and logged.** The pick and each offer's chance to be served given the set fit no key of
the selection record (core.js `SEL_KEYS`): a new key is a data format. Pierre, 2026-12-11 10:18 Manila: «oui» to
«J'ajoute la clé vd au journal pour que l'ombre puisse être mesurée ?». The key, after `o`, holds the draw's version,
the index of the pick in `o`, each offer's chance to be served and the fallback; the sampling chances are already in
`o`. Built in a PR of its own after this one (`core.js` `vdPack`, `vdRead`; `model.js` `offerTag` calls the draw as the
question is answered). The chances are written to 4 decimals, not 4 significant digits as first proposed, so the
record's length stays bounded (`VD_MAX`, 81 characters; a chance under 0.00005 reads 0): the integrator's call, easy to
correct.

## Consequences

- Players see nothing; the draw writes nothing but its `vd` in the record; the served sequence is untouched (the draw
  reads no number of the game's: `tests/offers.test.js`). No rules version (rule D5).
- The value's state arithmetic lives in the state's home, `core.js` `stateValue` and `stateFall` (the game reaches the
  state only through the core: `tests/state.test.js`); the draw stays in `model.js`. The sheet script's copy of the core
  gains the two functions and never calls them (a changes file, rule D3; nothing the script does changes).
- `tests/offers.test.js` holds the formulas' mechanics (rule L11): the value the same when a part is written as two, the
  mean chance at the aim when offers lie on both sides, the division by the sampling chance, the two fallbacks, the
  information equal to `stateStep`'s, the repeat discount. No effect is claimed.
- `vd` in `SEL_KEYS` and `selCheck` (a sheet changes file, rule D3; an older script drops it, so no gate, rule D4);
  `SEL_MAX` 805, the longest record with it; the answer cost measured (LEARNING.md "The value draw, in shadow", "Cost");
  the reading on the real log (rule L12) beside the bracket's and today's rule's.
- Specified in LEARNING.md "The value draw, in shadow".
