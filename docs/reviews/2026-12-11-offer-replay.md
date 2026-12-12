# The offers rebuilt from the log on the app's own code: the replay tool, its check on the logged offers, the history rebuilt (REE-462, 2026-12-11)

**Status: a tool and its measurement (read-only, REE-462).** It changes no code of the app, no sheet tab and no rule.
Written against `origin/main` at `11cc3741` (Deploy Pages run 1911), with the extraction tool of #1908. No player is
named (rule D2): players appear as the extract's pseudonyms P1, P2... (`tools/sheetdata/`). It replaces the design note
`docs/design/offer-replay.md` that the branch `claude/offer-replay-cli` held after #1875 cut the first CLI under rule
W27.

**The question** (REE-462; REE-483, Pierre, 2026-12-11 10:27, «oui» to running the value draw on whole player
histories): can a device's offers over the whole tree be rebuilt from the answer log and the marks #1875 logs beside
them, on the app's own code, so that the value draw (#1914) can be read on the whole history and not only on the rows
that logged their offers?

**Labels (rule W11).** [code]: read in the repository. [measured]: computed on the log by
`tools/studies/ree395/offerreplay.js`. [model]: a measure that rests on the player state's own predictions (REE-474).
[inferred]: this note's reading of a measure.

## Summary

1. **The engine is the app** [code]. The tool starts the app of a deploy as its page starts (the scripts `index.html`
   serves, by the shared loader `tests/load.js`, on the deploy's own files) and gives it the storage the device held,
   rebuilt from the log. No draw, universe or photo rule is copied (rule S1). The sheet is never asked (rule D1).
2. **On the rows that logged every mark, every input but one is found** [measured]. 80 answers of build 1908 (P6, fish,
   2026-12-11; 38 comebacks of build 1907 left out): `pl`, `mt`, `md`, `fl` and `im` match in 80 of 80. `ps`, the pooled
   statistics, matches in none: no copy of a reply the sheet served is kept. With those inputs the universe's sizes match
   in every stratum but the duels (n, a, f, t: 80 of 80; d: 0 of 80), 415 of 640 offers are the same cell (format, unit,
   other unit), and on those the chance, its spread, the observation count and the photo memory bucket are the
   device's to the logged digit (chance difference: median 0). The observation drawn is the device's in 74 of the 415.
   **No record is the same byte for byte (0 of 80)**: the pooled statistics move the duels taken from the data's
   look-alikes and the order of each unit's photos, and so which observation is drawn.
3. **On the rows logged before the marks** (builds 1860 to 1882, P14 and P17, 290 rows) [measured]: only `pl` on the
   draw's rows names an input. The universe's units and Again sides match in 288 and 289 of 290, the same cell in 926 of
   2,320 offers, with the chance the device's on every one of them; the observation in 87. The pool matches `pl` in 141
   of P14's draw rows and in none of P17's.
4. **The history rebuilt** [measured], on build 1911 (today's engine and content): 13,874 of the 14,391 photo-quiz
   answers (corals 5,359, fish 8,349, sea slugs 166; 17 players). Left out: 487 comebacks (no mark holds the recall the
   offers read) and 30 answers with no unit met. No answer is left out for a unit gone from the content (every old id
   maps to today's). What is not the device's: the engine and the content (today's), the pooled statistics (none), the
   settings (the defaults, but where a record's `pl` picks another), the units met (those answered; the record picks a
   card where it logs `mt`).
5. **#1914's reading on the rebuilt history** [model]: on the 5,669 answers that hold a selection record (the aim and
   the served chances, logged from 2026-12-04), its offers rebuilt. Fish: 4,873 answers, 8 players, 6 with 100 or more:
   **rule L11's gate is reached** (1,500 answers, 5 players with 100). The declared reading says **"VD better" on the
   distance to the aim** (7 players of 7, sign test p = 0.016) and "the measure cannot tell" on the information per
   answer (h 4 of 7, U 5 of 7, j 4 of 7). Corals: 796 answers, 3 players: "the measure cannot tell". Both rest on
   rebuilt offers (point 4) and on the state's own predictions; the aim is what the value draw solves for (#1914).

## 1. The engine: the app itself, as its page starts

The first CLI (#1875, cut under W27) imitated the app on `tools/ratedworld.js`'s engine; its four Codex findings (the
reserved photos' ease, the fish's Find the X, the sea slugs' units, the intro snapshot under `mt`) all came from hooks
the imitation lacked. The design note's direction was to rebuild in the app's own code, as the page loads it. That is
what the tool does [code]:

- **One deploy's files.** A record's build `b` is a Deploy Pages run number; `--builds` maps it to the run's commit
  (`gh api repos/<owner>/<repo>/actions/workflows/pages.yml/runs`). The commit's served tree is its `git archive` (the
  export-ignore entries of `.gitattributes` leave docs, tests and tools out), kept outside the repository, with today's
  shared loader beside it.
- **The page, started as it starts.** The scripts `index.html` serves, run whole and in its order by `tests/load.js` on
  its fake page: `data.json`, the subject's files, tier 2 (`app.js` `need(2)`). Its fetch answers the tree's files and
  nothing else. Left out: the welcome tour and the pages of tiers 3 and 5; stubbed: the page's drawing (`route`, `prog`,
  `showSubj`, `homeAgain`, `bindSync`). None sets anything the offers read.
- **The device's storage, from the log**, read by the page as on the phone:
  - the records: `core.js` `replayProgress` under the state the sheet replays with (`switchon/levels.js` `stateSetup`,
    `liveRow`, as #1914), in the deploy's spelling (`core.js` `idReplay`, `unitIn`), as a device adopts the sheet's
    replay;
  - the units met: every unit answered; the answer's own unit, with no answer before, met on its card;
  - the first-launch and IMR answers: the record's `fl` and `im`;
  - the served state model: the sheet's (`tools/sync/src/statemodel.gs`) in the deploy's spelling;
  - the account, whose name seeds the photos kept for the player's exam (`app.js` `resId`, `core.js` `reserveOf`): read
    from the extract's private name map at run time, held in the page's storage only, never written out (rule D2);
  - the settings: the defaults; the pooled statistics: none.
- **The offers** as `quiz.js` `answer` makes them: `model.js` `wholeOffers` on the answers count and the units in play.
- **The record picks what the log leaves open** (`inputsFor`): the settings (each opt-in set on), the first-launch
  answer where the record predates `fl`, "Open all", up to two units met more, the units in play as the page gives them,
  the slate alone, or one unit more or less. It keeps the first choice whose units met and ready give the record's `mt`
  (from #1875) or, before it, the universe's sizes `o` logs, and whose pool gives `pl`.

Two starts of the page from the same storage give the same record byte for byte; a unit in play or a card added on one
side is found by its mark (`tests/offerreplay.test.js`). One thing found while building: without an account, the
observations drawn change from one start to the next, because the reserve is then seeded by a random device id
(`sync.js` `anonId`). The tool fixes that id, and uses the account where the name map gives it.

A rebuild of many answers starts one page per player and gives it each answer's storage in turn (`deviceSet`: the
app's own `subjectLoad`). The check runs both ways on every row: the second page gave the fresh page's record in all
370 rows checked.

How it was run: the rebuild and #1914's reading in the machine slot (rule W24). The check in one process over the three
players stopped without a word after its wait for the slot (its memory grows with each page started: about 1.4 GB after
90 s on P14), so it was run again per player (its `players` option: P6, P14, P17), one process at a time, outside the
slot after two long waits for it. After Codex's four findings on #1942 (the pool required before a candidate is taken, the
IMR answer kept beside a later first-launch answer, a card for a unit only held for a wrong answer, each answer id
replayed once), P6 and P17 were checked again and give the same figures; the extract holds no repeated answer id. So
they did after the second round (the answer's own unit ready on its card, the default settings written for each answer
on a reused page, each player's answers in the order of their time, the met search on the pool poolFor reconciles).
P14's check, the rebuild and #1914's reading (sections 3 and 4) were not run again after either round: their figures
predate them. The rows those fixes can move there: first answers on a unit (its card now ready), answers after a row
whose settings were inferred, and 7 coral rows logged after a later answer of the same player.

## 2. The check: the rows that logged their offers

The fresh extract (rows 2 to 16,343, read 2026-12-11 evening Manila): 16,342 rows read, 16,255 kept (87 of devices
never signed in), 17 players. 417 rows carry `o`, all fish [measured]:

| Builds | OFFER_V | Marks | Player: rows | Comebacks left out | Checked |
| --- | --- | --- | --- | --- | --- |
| 1860, 1872, 1882 (2026-12-10) | 1 | `pl` on the draw only | P14: 277, P17: 22 | 9 | 290 |
| 1907, 1908 (2026-12-11) | 2 | all six | P6: 118 | 38 (all of build 1907) | 80 |

**Build 1908, every mark logged (P6, 80 rows)** [measured]:

| Part | Same as logged |
| --- | --- |
| `pl` the units in play | 80 of 80 (the slate alone: the device's pool held the 65 families only) |
| `mt` the units met and ready | 80 of 80 (as rebuilt from the log) |
| `md`, `fl`, `im` | 80 of 80 each |
| `ps` the pooled statistics | 0 of 80 (none kept) |
| universe sizes n, a, f, t | 80 of 80 each |
| universe size d (duels) | 0 of 80 (the data's look-alikes read the pooled pairs) |
| offers, the same cell (format, unit, other unit) | 415 of 640 |
| of those, the same observation | 74 |
| of those cells, chance, spread, observation count | 415, 415, 415 (chance difference: median 0) |
| of those cells, photo memory bucket | 369 |
| records the same byte for byte | 0 of 80 |
| the reused page's record = the fresh page's | 80 of 80 |

Every kind of difference left [inferred from the parts]: (a) the duel stratum's size, then every offer drawn after the
first one it moves; (b) the observation drawn inside a cell (each unit's photos ordered by `model.js` `photoDiff`,
which reads the pooled statistics); (c) a photo memory bucket, from (b). All three read `ps`, and only `ps` is missing.

**Builds 1860 to 1882, before the marks (P14 272 rows, P17 18)** [measured]. These records log `pl` on the draw's
rows only, so the tool picks the settings, the first-launch answer and the units met by the universe's sizes `o` logs
(n, a, t), which say how many units, not which:

| Part | P14 | P17 |
| --- | --- | --- |
| units met found | as rebuilt 239, one more ready 30, two more 1, not found 2 | two more ready 18 (which two: not said by the log) |
| settings found | the "sci" set on in 235 rows | the "sci" set on in 18 |
| `pl` matched (draw rows, at most 175 and 18) | 141 | 0 |
| universe sizes n, a, t | 270, 271, 270 of 272 | 18 of 18 each |
| universe sizes f, d | 265, 0 | 0, 0 |
| offers, the same cell | 861 of 2,176 | 65 of 144 |
| of those, the same observation | 75 | 12 |
| of those cells, the chance, its spread, the count | 861 each | 65 each |
| of those cells, the photo memory bucket | 670 | 63 |
| records the same byte for byte | 0 | 0 |
| the reused page's record = the fresh page's | 272 | 18 |

The same three kinds of difference as on build 1908, and two more: which units were met on a card (two more for P17),
and the pool where `pl` is not found (P17's Find the X stratum, 0 of 18, comes with it).

## 3. The history rebuilt

`offerreplay.js rebuild` on build 1911 (`11cc3741`), 412 s in the machine slot [measured]:

| Subject | Photo-quiz answers | Rebuilt | Comebacks | No unit met | Players | From, to |
| --- | --- | --- | --- | --- | --- | --- |
| Corals | 5,619 | 5,359 | 244 | 16 | 17 | 2026-11-01 to 2026-12-06 |
| Fish | 8,604 | 8,349 | 243 | 12 | 13 | 2026-11-06 to 2026-12-11 |
| Sea slugs | 168 | 166 | 0 | 2 | 2 | 2026-11-20 |

What cannot be rebuilt as it was [inferred]:

- **The comebacks** (487): their offers read each unit's recall at the device's clock, which no mark holds.
- **The engine and the content**: every answer is rebuilt on build 1911. Before 2026-12-09 no deploy made offers at all,
  and OFFER_V 1 (before 2026-12-11) drew from the pool in its own order; the content (photos, units, the fish species)
  changed through November. So the rebuilt offers are what today's app would have offered that device, not what an
  older app would have.
- **The pooled statistics**: none, on every row (section 2: the duels and the observations drawn).
- **The settings and the units met by card**: the defaults and the units answered, except where a record's marks pick
  otherwise. Of the 3,739 rebuilt rows that log a `pl` (corals 540, fish 3,199), the rebuilt pool matches 2,002 (326
  corals; 1,676 fish, of which one unit more on 78 and the slate alone on 80); 1,737 do not (214 corals, 1,523 fish):
  their settings or their units in play on that day are not in the log.
- **The 370 rows that logged `o`**, rebuilt on today's engine rather than their own: the universe's n, a and t match in
  368, the same cell in 461 of 2,960 offers. That is the distance between a rebuild on today's engine and the device's.

## 4. #1914's reading on the rebuilt history

#1914's script (`tools/studies/ree483/value.js`, run unchanged from a read-only checkout of its branch; its own engine,
replay and reading rule) on two windows [model]. Its declared reading rule (its section 1.5): a player counts with 20
faithful rows or more; "VD better" needs 5 players, two thirds of them, and a sign test under 0.05.

**(a) The logged offers of the fresh extract** (417 rows, 39 comebacks out, 378 read): P14 and P17 as in #1914 to the
fourth decimal; P6 added (81 faithful rows of 87). The gate is not reached (3 players); every verdict "the measure
cannot tell".

**(b) The rebuilt offers of every answer with a selection record** (corals 796, fish 4,873; no comeback):

| Fish, per player | Rows | Aim | VD − aim | Bracket rule on the same offers | Served (bracket) | Baseline | h: VD / served | U: VD / served |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P16 | 1,735 | 0.81 | −0.005 | −0.006 | −0.041 | −0.044 | 0.100 / 0.109 | 0.117 / 0.132 |
| P14 | 1,704 | 0.84 | −0.017 | −0.017 | −0.078 | −0.083 | 0.091 / 0.105 | 0.086 / 0.093 |
| P3 | 553 | 0.76 | +0.014 | +0.017 | +0.059 | +0.059 | 0.113 / 0.101 | 0.160 / 0.146 |
| P17 | 462 | 0.75 | +0.119 | +0.119 | +0.160 | +0.160 | 0.082 / 0.054 | 0.215 / 0.147 |
| P15 | 186 | 0.86 | −0.060 | −0.060 | −0.120 | −0.120 | 0.088 / 0.090 | 0.336 / 0.301 |
| P2 | 152 | 0.76 | +0.012 | +0.015 | +0.081 | +0.081 | 0.121 / 0.090 | 0.124 / 0.093 |
| P6 | 80 | 0.75 | +0.061 | +0.059 | +0.145 | +0.145 | 0.111 / 0.066 | 0.249 / 0.155 |

The fish reading: aim "VD better" (7 of 7 players, p = 0.016); h, U and j "the measure cannot tell" (4, 5 and 4 of 7).
Gate: 4,873 answers, 8 players, 6 with 100 or more: reached. The value draw would pick an Again in 16% to 39% of the
rows and a duel in 15% to 33%, the served unit in 1% to 12% (P7's one row aside). Corals (P14 562, P15 187, P17 47
rows): the value draw −0.034, −0.034 and +0.001 from the aim against −0.102, −0.102 and +0.029 served; its h below the
served questions' for P14 and P15 (0.078 and 0.081 against 0.084 and 0.087), above for P17 (0.107 against 0.089); gate
not reached (3 players), "the measure cannot tell".

What this adds to #1914 and what it does not [inferred]: about twenty times #1914's 291 rows, eight fish players and the corals, on
whole histories since the selection record (2026-12-04). It does not make the offers the device's: they are today's
engine's on today's content without the pooled statistics (section 3), labelled approximate as REE-483 asked. The
aim's verdict is close to built in: the value draw solves for the aim on the offers it is given, so its distance to the
aim is small by construction; the served questions' distance is the real finding, and it was already #1914's. Whether
players would learn more still needs serving (PR 10).

## 5. What stays open

- **The pooled statistics are the one input the log cannot give** (the decision's open point (a)): keeping each reply
  the sheet serves, by its stamp, would make the rows from 2026-12-11 rebuildable byte for byte. Its place and size are
  Pierre's call (in the PR's questions).
- **A comeback's recall**: no mark (the decision's follow-up, Pierre's).
- **The rows before the marks**: their settings and units met by card are picked by the universe's sizes, which do not
  say which unit; a pool not found stays not found.
- **The check's memory**: a page started per row is not freed fast enough for one process over every player; run it
  per player until a page is released after its row.
- **#1914's reading** runs here from a scratch adapter on its branch's script; once #1914 merges, its script can read the
  rebuilt lines directly (a follow-up, not built here).
