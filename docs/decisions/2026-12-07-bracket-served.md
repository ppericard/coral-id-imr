# The bracket served: a question's offers scored with the full prediction, the one served chosen to hold the aim

Date: 2026-12-07. PR: #1825. Rules or docs touched: L3, L11, L12, S1, D3; docs/LEARNING.md "The bracket", "Selection in shadow", "One contrast queue"; docs/spec/answer.md; REE-395, REE-374, REE-377.

## Context

Research Assistants play every day, and their success rates sit under what the engine aims for. A read-only diagnosis
of the Answers tab (REE-374, 2026-12-07; 7 coral players with 100 scored answers or more) found the engine well
calibrated on its full prediction (`pd`), the aim logged at 0.85 for beginners, and the players 6 to 10 points under
it. After a miss, 39% of the next questions were an Again and 20% a duel, served at a `pd` of about 0.75 to 0.77: those
routes were served as proposed, whatever their chance. The comparison of the engine meta-study's two syntheses
(PR #1822, sections 4.4, 6 question 8 and 7) recommends study B's bracket as the interim rule: among the offers, the
nearest on each side of the aim mixed so that the expected chance is the aim, a running balance, and a fallback when no
offer lies on one side. The running balance was built, then cut before the bracket was served (below).

## Decision

Pierre, 2026-12-07 14:09 Manila (chat): «Cette refonte du moteur devrait être une priorité maintenant, parce que j'ai
des RAs qui jouent tout les jours en ce moment, et leurs taux de réussite moyen ne sont pas ceux qu'on attend du
moteur». 14:16, on the comparison's question 8, «ok» to: test both rules in shadow; given the urgency, serve the bracket
as soon as the diagnosis supports it. On the Again and the duels he asked: «Pour moi, les "Again" et les duels doivent
être aussi tirés avec le même moteur global in fine non?». That is a question, built here in the reading that is easy
to correct (one switch, `SERVE`): the same rule serves them. On the numbers (question 3), in the integrator's words, not
his: a start comes from what is known, is zero relative to the coarser level without information, and is refined as
data come in; no number set by hand. His words above are as the integrator relayed them to the build. Asked "On sert #1825 maintenant ?" (recommended yes,
reversible by `SERVE` 0, then measured on the RAs), Pierre answered on 2026-12-07 at 20:41 Manila: «Ok pour les deux»,
and said it is temporary: «c'est une solution temporaire … en attendant que le moteur soit complètement réécrit». He
confirmed the bracket for the Again and the duels: «ok».

The photo quiz's ordinary draw, an Again and a duel slipped in are served by the bracket (`model.js` `SERVE`,
`bracketPick`; `quiz.js` `brkServe`): each is built as several complete offers, scored with the full prediction, and the
one served has an expected chance equal to the aim in force, question by question. An Again or a duel whose built
offers are all under the band around the aim is not served. The aim itself (`aimOf`) is unchanged.

## Consequences

- No number is new. The band is `SHADOW_BAND` and the offers per question `SHADOW_OBS`, the shadow's declared starting
  values; an Again's and a duel's proposal rules (`CONTRAST`: the spacing, the queue, one duel in ten) are kept as
  temporary declared values, since the model has no estimate of what a contrast question teaches (both syntheses). The
  duel's pair is drawn by the model's confusion score of the pair (`pairWorthFn`) in place of the steps × 3 and × 2.
- The baseline rule is one switch away (`SERVE` 0) and is logged beside the bracket: the record says what it would have
  served on the same proposals (the first of the offers' chances `of`, or `r0` and `s0` for an Again or a duel proposed
  before and not served). The selection policy version `SEL_V` rises to 4; the sheet's
  `selCheck` keeps the bracket's keys (a changes file, rule D3; no gate, rule D4; no rules version, rule D5: the
  scoring is untouched).
- One engine (rule S1): the corals, the fish and the sea slugs go through the same code. The exceptions are routes, not
  subjects, and are declared in docs/LEARNING.md "The bracket": the custom quiz, a comeback and the Duel tab keep the
  baseline rule (their unit draw is their own); a card's question, an exam question and a Find the X are set by their
  route.
- What it does not hold: the unit of the ordinary draw is still chosen first, with its soft reach, so a unit out of
  reach is still asked now and then under the aim (`bf` `hard`). Accepted as temporary: the rewrite removes the
  unit-first draw. Leaving such units out until they are within reach holds the aim in a simulation and leaves some
  units unasked for hundreds of questions; that choice is not made here.
- Cut under rule W27 before it was served (Codex's review of #1825): the running balance (the sum of aim − chance
  served, moving the next target), after three findings in three rounds, each a planned question dropped or redrawn
  that left its count behind; and the preflight that refused an Again or a duel before it was built, after its second
  finding (it read neither the photo memory nor the reserved photos taken back). The target is the aim, question by
  question; an Again or a duel is built through `photoSet` and judged on its built offers. `tb` is no longer sent.
- Rule L11: a mechanics question (after a miss, is the chance served at the aim?), simulated in
  `tests/bracket.test.js` with its failure declared before running. Rule L12: the reading and its gate are in
  docs/LEARNING.md "The bracket".
- Players see: after a mistake, the "Again" on the same pair comes less often when it would be too hard for them, and
  the questions sit closer to the success rate the game aims for.
