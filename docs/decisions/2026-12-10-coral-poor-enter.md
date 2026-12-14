# The Poor coral photos enter like the Fair ones, and the Poor photos the auto-sort had rejected come back

Date: 2026-12-10. PR: #1960. Rules or docs touched: judging/BRIEF.md; docs/spec/admin-photos.md "Sure rule"; the
admin's Candidates help; tools/excluded.py (applies P3, A1, S1); REE-422 (3), REE-420.

## Context

The coral sure rule rejected every Poor photo (quality 1) by itself: the named exception `poorOut` of `autosort.js`
`SURE_EXCEPT`. It came from judging/BRIEF.md's reading of the 85 photos Pierre rejected on 2026-11-03, which defined
Poor as "the genus is hard to read even at screen size". That contradicts rule P3 ("Poor" means identifiable but low
visual quality: Poor photos are in games), and it is an identity judgement, barred from the judging pass since
2026-12-09. The fish's and the sea slugs' low-ease photos play. On 2026-12-14, 111 sure Poor coral candidates were
waiting or set aside: the run had rejected 102 of them (log code `r`), 8 waited as Checks of a rejection (`?r`), and 1
was undecided. REE-420 study A (docs/reviews/2026-12-10-ree420-photo-model.md, part 3) found the Poor photos already
in play no harder than the Fair ones, without enough data to conclude, and said what a sample of the rejected ones
would need.

## Decision

Pierre, 2026-12-10 07:59 (REE-422): «non, moi je propose qu'on les fasse rentrer. On les fait rentrer et on voit ce
que ça donne … je ne veux pas parcourir vite 111 photos … c'est du temps perdu pour moi».

- The exception `poorOut` leaves `SURE_EXCEPT`: a sure Poor coral photo is added like a Fair one, its quality written.
  The corals have no named exception left. The admin's set-aside (`aside`) and `tools/excluded.py` `set_aside` no
  longer set a Poor photo aside, so the candidate search counts it as waiting. The metrics' "sharp for Poor" flag goes
  with the reject it checked.
- judging/BRIEF.md: Poor is low visual quality with the coral still in view, never a judgement of the genus; the rule
  "Poor quality, set aside" goes.
- **The route back** (`autosort.js` `poorBack`, through `autoTake`, applied by the admin's `autoRun`): a Poor photo the
  run had rejected (its log code exactly `r`: a reject Pierre only let through, a proposal under rule A1) comes back as
  a sure add in his draft at his next admin load, logged as the run's add, undoable one by one. A Check, an Undo, an
  answer or his own reject keeps it his. A full cell keeps it set aside until a later load finds room. Only the rule that
  changed is taken back: no other photo the run rejected returns this way. Implementation choices (the route's
  conditions, its log on the day it comes back, no Check drawn for it) are the integrator's call, easy to correct.

## Consequences

- At his next admin load, the auto-sort puts up to 111 Poor coral photos into his draft: 102 brought back, 8 Checks
  applied as adds (still shown blind until he answers them), 1 new; 85 Colony, 18 Close-up, 8 Corallites; none his own.
  Each fills its cell up to the cap, Poor after Good and Fair. They play after his Publish, last in each view's list,
  the players' answers rating how hard each one is (rule P3). Nothing writes `curation.json` but his Publish (rule A1).
- **The measurement** is study A's part 3, as declared: readings R1 to R3 (`tools/studies/ree420/poor.js`) with the same
  gate (30 Poor photos with 5 rating answers or more, 5 devices with 20 answers or more on Poor photos), read on the
  sample `tools/studies/ree420/out/poor-sample.json` (the 111 photos and their judged quality at entry, written by
  `poor_sample.js`) once they are in play; about 4 to 5 weeks of play at the log's pace (study A's guess). Its Data issue
  is the integrator's.
- Until the corals have a judged ease (REE-386), a Poor photo starts at its genus's offset, so a beginner can meet one;
  the calibration set and the featured photos already leave Poor out.
- Undone by putting the exception back; each photo by its Undo in Auto.
