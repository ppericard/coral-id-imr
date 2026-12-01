# My progress gets a "Next step" line and the phone quiz a Colony / Close-up switch (REE-70)

Date: 2026-11-26. PR: #1688. Rules or docs touched: U6, S1, W17; docs/DESIGN.md "My progress's next step", "The phone's views switch"; REE-70.

## Context

The new-RA phone review of 2026-11-20 left two findings that followed designs Pierre had decided, so nothing was built without him (ROADMAP, #1332). (4) After about 30 answers My progress shows a small ring and a slate mostly of "?" tiles, with Review first below it on a phone. (5) On a phone the quiz photo fills about half its stage and the coral Close-up peeks in as a thin strip until swiped (wanted, rule U6). Options were put to him with a recommendation: (4) keep, (b) one "next step" line above the slate, or (c) also fold the "?" tiles into one line; (5) keep, or (b) a visible "Colony / Close-up" switch.

## Decision

Pierre, 2026-11-26 17:46: «ok» to (4) a "next step" line at the top of My progress, and (5) a "Colony / Close-up" switch on the quiz photo (REE-70; `docs/ANSWERS.md`, "17:40-17:46"). He also asked «T'as vérifié que c'était toujours valable encore maintenant?»: the build started from screenshots of the app as it was, at 390 px (a new coral player after 30 answers; a quiz question with a close-up). Both findings still held.

- **Next step**: one line between the player's card and the board on phones and tablets: Review the first genus of Review first (with "+N more"), else Practice; one link. Not drawn at 1024 px and up, where Review first already heads the side column beside the slate.
- **Views switch**: a segmented control under the phone's photo strip, a button per view named by the photo's own caption; a tap brings that photo to the middle, a swipe moves the pressed button. Phones only.

Integrator's calls, each easy to correct: the line's wording and look (the player card's, 44 px), hiding it on desktop, the switch's look (the shared `.seg`) and place (its own row under the strip, the stage giving up that height).

**Not decided, not built**: folding the "?" tiles into one line ("N genera still to meet", option (c) of (4)). It was put to him as a second step, "if RAs still scroll past"; whether they do is for after this line ships.

## Consequences

- One engine (rule S1): no per-subject declaration. A subject whose questions show one view (fish, sea slugs) has no caption, so no switch; the next-step line is the same for every subject.
- The strip, its peek (rule U6) and the biggest-photo layout are unchanged; a corallites hint, once opened, is a third button.
- Specified in [DESIGN.md](../DESIGN.md); code in `progress.js` `nextStepHtml`, `quiz.js` `viewSwitch`, `app.css` `.pnext`, `.qviews`; tests in `tests/nextstep.test.js` and `tests/pages.smoke.js`.
