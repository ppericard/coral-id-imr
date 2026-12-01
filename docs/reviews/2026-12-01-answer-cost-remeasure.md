# Answer cost, measured again on main (REE-265)

Written by an agent (Claude, REE-265 contributor), 2026-12-01. Not Pierre's words.

## What was run

`node tools/answercost.js --seed 1,2,3 --repeat 2` on `origin/main` da53f141 (it holds #1598, #1600, #1601, #1603 and
#1604), all 18 states (fish, corals and sea slugs at 50, 500 and 3,000 answers, each in a session and back after 30
days), signed out, on one machine slot (W24, `SMOKE_SLOTS=1`). The run took 1,319 s. It is repeatable: 54 counts, 2
runs each, the same questions and the same calls. The players and the data are the pinned tree's, as the budget file
says.

## Answers still over 100,000 calls

**None.** The heaviest answer of all 54 counts is fish:3000 seed 3 at 78,977 calls. Before #1598 the same measure had
ten answers over 100,000 (the largest 165,941), and after #1598 and #1600 the last recorded peaks were 116,219 and
156,504, both since cut by #1600 and #1601.

## The heaviest answer per state

Before = the last figures recorded in REE-265's comments (PR #1598, #1600, #1601, seeds 1 to 3) where a comment gives
one for that state, else the budget file's `peakCalls` ceiling before this PR (marked "ceiling"; a ceiling is not a
measure). After = today. All states, seeds 1 to 3.

| State | Before | After (seed) | `peakCalls` ceiling, old → new |
| --- | --- | --- | --- |
| fish:50 | 74,355 (#1600, seed 1, answer 6) | 76,793 (3) | 96,000 → 96,000 |
| fish:50:back | ceiling 74,000 | 61,010 (3) | 74,000 → 74,000 |
| fish:500 | ceiling 70,000 | 55,282 (2) | 70,000 → 70,000 |
| fish:500:back | 85,279 (#1600, seed 3, answer 6) | 53,855 (1) | 110,000 → 68,000 |
| fish:3000 | 80,054 (#1600, seed 3, answer 8) | 78,977 (3) | 110,000 → 99,000 |
| fish:3000:back | 89,030 (#1598, seed 1) | 65,969 (2) | 110,000 → 83,000 |
| coral:50 | ceiling 11,000 | 8,248 (3) | 11,000 → 11,000 |
| coral:50:back | ceiling 9,200 | 7,500 (3) | 9,200 → 9,200 |
| coral:500 | ceiling 18,000 | 14,236 (1) | 18,000 → 18,000 |
| coral:500:back | ceiling 18,000 | 14,099 (1) | 18,000 → 18,000 |
| coral:3000 | ceiling 23,000 | 18,142 (1) | 23,000 → 23,000 |
| coral:3000:back | ceiling 19,000 | 14,527 (2) | 19,000 → 19,000 |
| seaslug:50 | ceiling 33,000 | 25,979 (1) | 33,000 → 33,000 |
| seaslug:50:back | ceiling 19,000 | 17,431 (3) | 19,000 → 19,000 |
| seaslug:500 | ceiling 35,000 | 27,421 (2) | 35,000 → 35,000 |
| seaslug:500:back | ceiling 30,000 | 23,317 (2) | 30,000 → 30,000 |
| seaslug:3000 | ceiling 41,000 | 33,758 (3) | 41,000 → 41,000 |
| seaslug:3000:back | ceiling 40,000 | 31,268 (1) | 40,000 → 40,000 |

The "after" column is the largest `peakCalls` over seeds 1 to 3 (each answer taken alone). Averages per answer are lower
than the peaks everywhere (fish:3000 35,201 to 46,303; the corals 5,000 to 11,300; the sea slugs 9,800 to 21,900).

## Budget changes

`tools/answercost-budget.json`: a ceiling is lowered to measure x 1.25 (the file's step-0 rule: largest over seeds 1 to 3,
margin 1.25, two significant digits up) only where that is lower than the ceiling it replaces; none is raised. Six
ceilings change, all of the three states whose ceilings were still the ones set before #1598 to #1601:

- fish:500:back `namedCalls` 49,000 → 40,000, `peakCalls` 110,000 → 68,000
- fish:3000 `namedCalls` 59,000 → 58,000, `peakCalls` 110,000 → 99,000
- fish:3000:back `namedCalls` 54,000 → 53,000, `peakCalls` 110,000 → 83,000

Every other `namedCalls` and `peakCalls` ceiling already sits at or below measure x 1.25, so it is kept. For about 25
other metrics (storage characters, a few `peakCalls` and `namedCalls`), measure x 1.25 would be above the present
ceiling: the rule would raise them, so they are left as they are.

## One count over its ceiling

fish:50:back `namedCalls` is **43,555** at seed 3 (the average per answer over its three counted answers), above its
ceiling of 38,000, with the heaviest answer within its ceiling (61,010 against 74,000). That ceiling was not raised. A
back state counts only a handful of answers (fish:50:back: 5, 3 and 3), so its average is the noisiest; whether CI's
"answer cost" job reports it on this head I cannot tell from here (I did not run `--budget`). If it does, the figure
belongs to whoever owns that ceiling, not to a raise made here.

## Recommendation

The measure does not call for either option of #1598:

- **(b) keep the draw's views across loads**: not needed. No answer is over 100,000 calls. It stays Pierre's to decide
  if he wants it for another reason; this measure gives none.
- **(c) per-photo constants in the game files** (a data format, so Pierre's call): not needed on this measure either.

The work that remains is outside the answer: the idle fill (fish 0.24 to 0.28 M calls at 50 and 500 answers, 0.51 M at
3,000; corals and sea slugs 12,000 to 41,000), counted apart in a window of its own and in no answer's count. It runs
when the page is idle, and the REE-265 comment of 2026-11-25 notes that a signed-in fish or sea slug player's sync
refills it (suggested separate issue: a visit to another subject should not drop the on-screen subject's data views).
That was not measured here: `answercost` plays signed out.

Pierre's 2026-11-24 rule applies to any follow-up: an optimisation is valid for every subject, not one («On optimise
l'app, pas un sujet en particulier»). All three subjects are measured here and none is over 100,000.

No app file changes.
