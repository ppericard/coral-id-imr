# Complete offers over the whole tree, in shadow: no unit drawn first, the Again and the duel offers like any other

Date: 2026-12-09. PR: #1857. Rules or docs touched: L11, L12, S1, D3, D4, D5; LEARNING.md "Offers over the whole tree", "Selection in shadow"; docs/spec/answer.md "Context"; REE-395.

## Context

Today's engine draws a unit first (`model.js` `weight`, `nextTarget`), then a photo near a target (`photoSet`), and the
Again and the duel come from routes of their own (the contrast queue, its spacing and chances). The reference model
(the synthesis of 2026-12-05, sections 6.7 and 10.1, on the branch claude/ree-395-synthesis) chooses among complete
questions sampled over the whole universe, each with the chance it was sampled with; the routes dissolve into offers of
the one draw. The rewrite's ordered list (REE-395, 2026-12-07) has it as step 8: «Complete offers over the whole tree,
with no unit drawn first; Again, duels and formats are all offers», then step 9, the corrected value draw in shadow on
the same offers, and step 10, served.

## Decision

Pierre approved the rewrite's PRs 1 to 10 on 2026-12-07 20:49 Manila, then for PRs 3, 7, 8 and 9 on 2026-12-09 08:27:
«let's go». On the Again and the duels, 2026-12-07: «les "Again" et les duels doivent être aussi tirés avec le même
moteur global». On formats, 2026-12-09 13:09 and 13:11: «le moteur ne devrait pas partir du principe qu'on cherche à
trouver des noms à partir de photos. On veut apprendre des concepts/unités, et il y a plusieurs manières de le faire,
incluant des formats avec juste des photos» and «C'est pas forcément les mêmes mécanismes d'apprentissages et de
reconnaissances»: every format, the Find the X included, is an offer with its own prediction. On 2026-12-09 08:50: «je
veux justement que le moteur soit entièrement automatique et mathématique, en éliminant le maximum d'exceptions et de
paramètres en durs».

So on every photo-quiz question the device builds O in shadow and logs it in the selection record (`o`); nothing is
served from it (`model.js` `wholeOffers`, `offerTag`; `core.js` `offPack`, `offRead`). The universe is every unit met
and in play in every format today's builders make: four names with 0 to 3 traps, an Again for each side met of a pair
the player has mixed up, a duel for each side of a look-alike pair both met, a Find the X, typed. An Again or a duel is
an offer like any other: there from the mix-up on, its chance the state's on the photos it would show, so when it is
worth asking follows from the prediction and the photo memory, not from the queue's spacing or chances, which it does
not read. No unit is drawn first: the sample is seeded by the subject and the answers count, never by the unit served.

Chosen while building, the integrator's call (each easy to correct, nothing served depending on it):

- **Five strata, sampled uniformly.** `OFFER_M` 8 offers a question, shared out one each in turn over the strata that
  have cells (names, Again, duels, Find the X, typed); each stratum's cells drawn without replacement, its observation
  uniformly: each offer's sampling chance is then exact and short to log (m / N, 1 / count), which the value draw
  divides by.
- **On the device, 8 offers: Pierre's decision.** The integrator weighed 5 offers on the device against building them
  offline in the replay tools. Pierre, 2026-12-09 20:38 Manila: «je suis d'accord avec ta recommandation, c'est-à-dire 3
  petits i, si la vérification confirme que c'est reproductible, sinon revenir à 8 propositions et pas à 5. Je suis pas
  d'accord pour perdre en précision». The check says it is not reproducible: the offers read inputs the answer log does
  not hold (the units in play by the player's settings, the cards shown, the pooled pairs and photo statistics the
  device last fetched, the first-launch answer; LEARNING.md "Offers over the whole tree", "Why on the device";
  `tests/offers.test.js` shows the same records giving other offers). So they stay on the device, 8 of them.
- **The trap count is part of the offer**: four name cells a unit, so the alternatives are chosen as a question's
  dimension rather than by today's ability schedule. Typed is offered on every unit met, whatever its typed share.
- **Today's builders, read, not rewritten**: `distractors`, `plausibleK`, the modes as `planPhoto` logs them, the
  observations as a question shows them (one photo per shown view). Their `Math.random` is set aside while they run.
  For the cost, `distractors` reads each pair's score once and can take a question's scores kept by the offers (the
  same choices and the same random numbers as the frozen baseline's, `tests/offers.test.js`). A names offer's
  alternatives come from the units in play, as the planner gives them.
- **The chance**: the player state's when its model is served (the scorer's own inputs, with the spread of its logit),
  else today's full prediction (`plannedP`); to 0.01 in the record, the spread too.
- **Left out for now**: the mimicry class's pairs (their questions show only the pair's species), a unit's card (the
  second kind of action), the exams (drawn by design), the custom quiz (the player's limit), the reserve's take-back and
  the session's photo window. Each can join as a stratum or a filter later.
- **The record's cap** `SEL_MAX` goes from 400 to 720 characters: the record before `o` plus `o` at its longest (300).
  `o` is left out of a record it would push past the cap.

## Consequences

- Players see nothing: the served sequence on a seed is the same with the offers made or not (`tests/offers.test.js`,
  `tests/draw.smoke.js`); the baseline pins (`tools/baseline/pin.js v1 --live`) give this branch's scorer and selectors
  the same hashes as `main`'s before it. `SEL_V` stays 4; no rules version (rule D5).
- The sheet keeps `o` through `selCheck` (a changes file, rule D3); an older script drops the key and the app needs
  nothing back, so no gate (rule D4).
- **Answer cost** (`tools/answercost.js`, seed 1). A first build, 8 offers made at each plan, cost +27% to +38% calls an
  answer (+50% on the heaviest). The cuts that change no output stay: the offers made once an answer, as the question is
  answered (`quiz.js` `answer`), each pair scored once, the data's part read once per data version. With 8 offers,
  `main` against this, calls an answer: corals +8.1% to +17.3% (coral:50 5,906 to 6,882), fish +7.0% to +19.8%
  (fish:500 25,925 to 31,052), sea slugs +7.4% to +18.1%; the heaviest answer of fish:500:back grows most (39,883 to
  73,864 at seed 3), the first after its data version moved, where the data's part is read. The 14 counts this passed
  were raised as #1839 raised one, the largest count plus the largest addition (`tools/answercost-budget.json`).
- PR 9 runs the corrected value draw on these offers in shadow, beside the bracket and today's rule.
