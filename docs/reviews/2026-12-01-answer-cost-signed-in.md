# Answer cost, signed in (REE-265)

Written by an agent (Claude, REE-265 contributor), 2026-12-01. Not Pierre's words.

## What was run

`node tools/answercost.js --seed 1,2,3 --syncs 3 --repeat 2 --par 1` on `origin/main` 63a68fd2 (after #1680), all 18
states (fish, corals and sea slugs at 50, 500 and 3,000 answers, each in a session and back after a month away), on one
machine slot (W24, `SMOKE_SLOTS=1`; 1,237 s once the slot was free). `--syncs 3` signs the page in to a made-up account
whose sheet is the in-memory one of `tests/gas.js` (no request leaves the process, rule D1), then, after the idle fill,
runs three `syncPush` calls, each counted in a window of its own with the idle work it leaves. #1680 played signed out;
this is the path it did not cover. `--syncs` holds no budget, so nothing here is checked by CI.

**Repeatability: 52 of 54 counts repeat, 2 do not.** fish:50:back seed 2 counted 41,822 then 35,154 calls an answer, and
seaslug:3000 seed 3 asked different questions in its two runs (g:Melibe against g:Dendrodoris first). Signed out, #1680
found all 54 repeatable, so the sign-in and its sync at boot add a source of order variation the signed-out path does not
have (the counts below are a run's largest). Neither state's heaviest answer is near 100,000.

*Cause found afterwards (REE-265, an agent's trace of the draws, not Pierre's words):* the tool's harness, not the app.
The tip outside the games (`quiz.js` `tipOut`) waits `TIP.OUT` (2 s) of the machine's clock, which the virtual clock does
not move, and every page drawn starts it over. Signed out nothing redraws the page after the quiz opens, so it fires long
before the first tick; signed in, the last sync's merge redraws the page and the timer fires inside the first answer's
window. Its card logs an event (`sync.js` `ev`), whose id takes one number from `Math.random`, the stream the draw is
seeded from: a card landing before the first question's planning moved the numbers by one (g:Melibe or g:Dendrodoris), a
card landing after it did not move the questions but put the card's own work in a window or not (the 41,822 against
35,154). The tool now waits for the timer to have fired before the first answer; the two states at seeds 1 to 3, three
runs each, repeat. The counts above are of the old run: signed in, the card's number now falls before the first question,
so the questions of a seed can differ from the old run's and from the signed-out run's (fish:50:back seed 3: 50,225
calls an answer now, 43,556 above, 43,555 signed out), which is another draw of the same player, not the sign-in's cost.

## Answers over 100,000 calls

**None.** Signed in, the heaviest answer of the 54 counts is fish:3000 at 79,005 calls (signed out: 78,977). The answers
are the same work as signed out to within a few calls: the sign-in adds nothing to an answer's cost.

## Syncs over 100,000 calls

**None.** The heaviest sync of the 162 counted (54 counts, 3 syncs) is 50,452 named calls (fish at 3,000 answers, the
first sync after the boot's). Every sync of every state: data version unmoved, no unit filled again, `drawPhotosCalc` 0,
one request to the sheet, the state version moved (one pass of the state views: 96 computations on fish, 48 on corals,
330 on sea slugs). So the idle refill the 2026-11-25 comment feared after a sync does not happen on this path: the sync
leaves the draw's data in place. The cost of a sync is the state-view rebuild and the merge, and it does not grow with
the number of syncs.

## Per state

Largest over seeds 1 to 3. Heaviest answer = `peakCalls`. Sync = the named calls of one `syncPush` window (first sync,
which also loads the saved copy; later syncs).

| State | Heaviest answer | First sync | Later syncs | State views rebuilt per sync | Idle refill |
| --- | --- | --- | --- | --- | --- |
| fish:50 | 76,666 | 23,402 | 18,490 | 96 | 0 |
| fish:50:back | 70,014 | 23,406 | 18,490 | 96 | 0 |
| fish:500 | 55,274 | 33,044 | 28,147 | 96 | 0 |
| fish:500:back | 53,911 | 33,044 | 28,147 | 96 | 0 |
| fish:3000 | 79,005 | 50,452 | 45,655 | 96 | 0 |
| fish:3000:back | 65,980 | 50,452 | 45,559 | 96 | 0 |
| coral:50 | 8,117 | 4,213 | 4,222 | 48 | 0 |
| coral:50:back | 7,378 | 4,198 | 4,222 | 48 | 0 |
| coral:500 | 13,220 | 10,155 | 10,142 | 48 | 0 |
| coral:500:back | 13,087 | 10,155 | 10,157 | 48 | 0 |
| coral:3000 | 13,675 | 14,813 | 14,800 | 48 | 0 |
| coral:3000:back | 10,440 | 14,813 | 14,800 | 48 | 0 |
| seaslug:50 | 26,037 | 5,956 | 5,961 | 330 | 0 |
| seaslug:50:back | 17,445 | 5,950 | 5,941 | 330 | 0 |
| seaslug:500 | 27,448 | 14,689 | 14,677 | 330 | 0 |
| seaslug:500:back | 23,329 | 14,689 | 14,677 | 330 | 0 |
| seaslug:3000 | 33,791 | 24,677 | 24,665 | 330 | 0 |
| seaslug:3000:back | 30,376 | 24,677 | 24,665 | 330 | 0 |

A sync costs about as much as one answer (0.3 to 0.8 times the heaviest answer on fish; 1.1 times on corals at 3,000
answers, 14,813 against 13,675, both small). The fish sync grows with the history (18,490 at 50 answers to 45,655 at
3,000). How often a player syncs (the app's `syncSoon`) was not measured here, so what a session's syncs add up to is
not claimed.

## The watch item: fish:50:back `namedCalls`

Signed in, the average per answer is 43,556 at seed 3 (3 answers counted; 30,759 at seed 1 with 5 answers, 35,154 at
seed 2), against a ceiling of 38,000; signed out it was 43,555. So the figure is the same on both paths and does not come
from the sign-in. Seed 3's three answers include one at 60,902, a heavy draw; the back state counts only the comeback's
few answers, so its average moves with which answers they are.

**CI does not see it.** CI runs `node tools/answercost.js --budget tools/answercost-budget.json` with the default seed
(`--seed 1`, answercost.js `arg('seed', '1')`), where fish:50:back is 30,759, inside 38,000. The ceiling was written
from "the largest over seeds 1 to 3 times 1.25", but only seed 1 is ever held to it.

**Does the budget file's rule ask for a change? No.** Its rule (the file's `about`: largest over seeds 1 to 3, margin
1.25, two significant digits up) gives 43,556 x 1.25 = 54,445, so 55,000, above the present 38,000. The step-0 rule lowers
a ceiling where the measure allows and never raises one without a reason; a state's own noise across seeds is not one.
**`tools/answercost-budget.json` is unchanged.** No other ceiling is lowered either: the answers are the same as the
signed-out run of #1680 to within a few calls, and its lowering applied.

The inconsistency is the finding: either the ceiling is meant to cover seeds 1 to 3 (then fish:50:back and the other
metrics #1680 listed as "measure x 1.25 above the ceiling" are tighter than their rule), or CI's seed 1 is the contract
(then the `about` text should say so). Changing CI's seeds or the rule is a process choice, left to the integrator.

## What this says about the plan's steps 6, 6a and 7

- **Step 6 (the signed-in path measured):** done by this note: no answer and no sync over 100,000, no idle refill on a
  sync, one request a sync.
- **6a (the device's answer queue in blocks, which touches unsent answers):** the measure gives no reason for it. A sync's
  cost is state views and merge (above); the queue was not isolated in the count, so this says only that nothing in the
  syncs calls for it. It stays conditional on Pierre's agreement, as the plan says.
- **7 (the sheet's hold and ids by fold):** not measured here. The in-memory sheet is not the real Apps Script, so the
  server-side cost of a request is outside this count, as it is outside every `answercost` count.

## Limits

Work counts (calls of the app's named functions), not timings. Anonymous callbacks are left out, so the totals are
higher in truth. The sheet is `tests/gas.js`'s, in memory. Three syncs a state, one account. The two non-repeating
counts above are a limit of the signed-in numbers (an order difference of at most a few thousand calls here).

No app file, no budget change.
