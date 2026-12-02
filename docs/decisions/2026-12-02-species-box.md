# The species' hidden checklist: a box per species, ticked on right answers on two different days, kept by the replay

Date: 2026-12-02. PR: #1718. Rules or docs touched: L11, D5, S1; docs/LEARNING.md "Full replay"; docs/reviews/2026-11-23-fish-species-exams-design.md §3, §6 (step 1); REE-27.

## Context

The species exams (Q395, REE-27) keep a hidden checklist at species level: a box per species, ticked in ordinary play,
which the family's or genus's exam then reads. Step 1 of the design builds the boxes in the replay alone, before any exam
reads them, so every device and the sheet derive the same boxes from the answer log (rule D9). Pierre had found one right
answer per box too little, and the design note asked what ticks a box.

## Decision

A box ticks on right answers on two different days, each on a photo this player was never shown, with the species' bar at
Advanced or above before the answer (option B of REE-27 (g)). Pierre, 2026-11-26 13:38 Manila: «ok. A ce stade c'est moins
grave qu'on ralentisse un peu. On est déjà à la fin.» The minimum of 3 questions of Q395 is dropped (Pierre, 2026-11-26
17:29 Manila, (b): «ok»), a box needing right answers on two days already proving memory. The stored shapes are the
integrator's call (Pierre, same day, (f): «C'est du détail d'implémentation»).

The integrator's calls, easy to correct, made while building:

- A miss on the species, shown or given as the answer for another, unticks the box and drops a first day still waiting.
  Q395's "then 2 right in a row" after a miss is already contained in the rule: two qualifying answers on two days with no
  miss between. A Find the X's wrong tap names nothing, so it never gives a species (rule L2).
- An exam question (`|x`) qualifies whatever its photo and bar, since Q395 lets the exam reuse seen photos; without it
  the checklist could never complete.
- A day is the calendar day at UTC+8, Dauin's, a constant (`BOX.TZ`): the sheet runs the same replay as the devices, and a
  device's own time zone would make them disagree. A player abroad keeps Dauin's day boundary.
- A photo is never shown when no earlier answer of the log, on any unit, shows its file (the design note's `shownAll`, by
  photo, not by observation).
- Stored as `bx`: 1 ticked, -(day + 2) one qualifying answer waiting, absent otherwise. It is subject-neutral (rule S1):
  every unit whose level's rank is the species has one, so the fish's and the sea slugs' species do, and the corals,
  with no species level, do not. A species unit is read through `levelOf`, which knows both spellings (the sea slugs'
  `seaslug:sciname:Key` since REE-256 step 6a, the fish's `s:` and `sci:` until their step), so the box follows the id
  move: it is a field of the unit's record, which the move carries whole (a collision of two spellings keeps the record
  with more answers, and the next replay rebuilds the box from the log).

## Consequences

- `core/replay.js` computes `bx` at each answer (`bxStep`, `bxQualifies`), `REPLAYED` and `mergeProgress` carry it, and
  `FISH_RVS` 10 and `SEASLUG_RVS` 8 are the rules versions (rule D5), silent (rule D6), the leaderboards following (rule D8).
  No bar moves and nothing reads `bx` yet (level 0 checked against `main`'s replay on a made-up log: the records equal
  once `bx` is taken out). The device does not mirror the step yet, nor does the app wait on a sheet script version
  (rule D4: an older script's replay drops `bx` at the next adoption, and nothing reads it); step 2 adds the mirror in
  `quiz.js` and its gate.
- `tests/speciesbox.test.js` holds each transition, the day boundary, the continued replay and the merge.
- What reads the box (the group exam, its pass, the toast) and the ultimate exam are the design note's later steps.
