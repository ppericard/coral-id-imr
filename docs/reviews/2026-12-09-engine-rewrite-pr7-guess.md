# Engine rewrite, PR 7: the computed guess, switched off, and its replay on the real log (2026-12-09)

**Status: built and switched off (Part of REE-395).** The guess is in the core (`core/ability.js` `stateGuess`,
`guessQ`) and is read only from a model that carries the block `gs`. No served model does, and no subject's rules
switch the state on: every score is today's. It is PR 7 of the ordered PR list on REE-395 ("The rewrite as an ordered
PR list", 2026-12-07 20:43 Manila), «The computed guess, if reading 1 supports it», which Pierre approved with PRs 1 to
10 at 20:49, then «let's go» for PRs 3, 7, 8 and 9 on 2026-12-09 08:27. Sources: the synthesis's section 11 row 5 and
its decision E, «The response rule» (branch `claude/ree-395-synthesis`), study S5's section 4.3 (branch
`claude/ree-395-s5-formats`), PR 1's reading 2 (#1826, open: branch `claude/ree-395-rw1-readings`), PR 6 and the T3
replay ([PR 6's note](2026-12-08-engine-rewrite-pr6-state.md), [T3's note](2026-12-08-response-time-t3-replay.md)).
Written against `origin/main` at `f7a371fb`. Scripts and the estimated block:
[tools/studies/ree395/rewrite-pr7/](../../tools/studies/ree395/rewrite-pr7/README.md). The decision:
[2026-12-09-computed-guess-switched-off.md](../decisions/2026-12-09-computed-guess-switched-off.md). No player is named
(rule D2).

**Labels (rule W11).** [measured]: computed on the Answers tab, sheet rows 4268 to 11748 (the rows PR 6's and T3's
models were fitted on), read read-only at about 09:55 Manila on 2026-12-09; columns B to O, R to W and Y, never A, P,
Q, X or the Activity tab. [inferred]: this note's reading of a measure. Players are the unit (rules L11, L12); the
device is their stand-in.

## Summary

1. **Reading 1 supported it, with a condition** [measured there]. PR 1's reading 2: the computed guess beat today's
   prediction for 7 of 9 fish devices at every prior weight; on the corals it tied (6 of 10), because one pooled prior
   kept the far wrong names of the 2-plausible questions too often (k2: 83.9% right, 75.1% predicted). Its section 6:
   «the pair's prior needs the pair's descriptors (a declared look-alike, a shared growth form) ... before PR 7
   replaces `plausibleK` there». This PR builds the guess with that prior.
2. **The guess** g = E[1 / (1 + N)]: a player who does not recognise the photo picks at random among the key and the
   wrong names they could not rule out, each wrong name kept with its pair's rate. The rates are estimated on the
   other players' wrong answers, each pair shrunk toward its class: look (a declared look-alike), form (a form
   shared), far. One code path, the classes and the rates are data (rule S1).
3. **Corals** [measured]: 10 test players, 4,445 answers. Log-loss 0.4766 with the guess against 0.4835 for the
   state without it (gain +0.0069 [+0.0011, +0.0127], better for 8 of 10 players, one-sided p = 0.017): **the declared
   acceptance passes**. Against today's scorer (frozen baseline `v1`): +0.0131 [+0.0049, +0.0212], 9 of 10, p =
   0.010. Calibration gap 0.014 against 0.023. The 2-plausible questions gain most (+0.022, 6 of 7).
4. **Fish** [measured]: 9 test players, 2,569 answers. 0.3735 against 0.3808 (+0.0073 [−0.0040, +0.0186], 8 of 9,
   one-sided p = 0.064): **better for 8 of 9 players but not beyond chance; the acceptance does not pass**. Against
   today's scorer: +0.0362 [+0.0077, +0.0648], 8 of 9, p = 0.012. Calibration unchanged (0.028 against 0.027).
5. **Which wrong name was given** [measured]: on the test players' misses that name a wrong name offered, the guess
   gives the name given a higher share than the uniform one for every coral player (973 misses, 10 of 10 players) and
   6 of 7 fish players (330 misses); it is the guess's likeliest name 71% of the time on the corals (58% expected by
   the uniform share), 61% on the fish (47%).
6. **Without the descriptors** (PR 1's pooled prior, exploratory) the corals lose again on the 2-plausible questions
   (−0.011, 1 of 7 better): the descriptors are what makes the corals' gain.
7. **Sea slugs**: no test player. The measure cannot tell.
8. **Switched off.** Turning it on is the fit's acceptance and a rules version (rule D5), not this PR.

## 1. What was built

- **The guess part** of the state's chance g + (1 − g) R σ(η) (`core/ability.js` `stateScore`): g = E[1 / (1 + N)]
  over the wrong names offered (`q.chs` without the key), N the number kept, each kept with its own rate (a Poisson
  binomial; `stateGuess`). A name typed has no guess (g = 0), as before. Without the block, without a wrong name
  offered, or with a pair that has no rate, g stays 1 / k (`model.js` `plausibleK`, logged in the mode).
- **A pair's rate** (`guessQ`): its own estimate when the model holds one (the directed pair: key shown, wrong name
  offered), else its class's: look when either unit lists the other as a look-alike, form when they share a form,
  far otherwise, all when the model does not describe one of the units.
- **The block** `M.gs` = {q: {t: {b: q}}, q0: {look, form, far, all}, u: {unit: [its look-alikes, its forms]}}: every
  number estimated offline, the descriptors read from the content as the game reads them (the look-alikes of the
  replay's units, `core.js` `genLooks`; the forms, `app.js` `imrFormsOf` for the corals, a unit's IMR shape group for
  the fish; the sea slugs have none). `stateModelsAsk` renames its units as it renames the unit level's.
- **It replaces `plausibleK`'s floor and its 0-or-1 plausibility in the state**: `plausibleK` counts a wrong name as
  plausible (1) or not (0), with at least 2; the guess gives each one its estimated chance. **`confTerm`** (a player's
  own mix-ups taken into the difficulty) was never read by the state (PR 6), so there is nothing of it to replace
  there; the Elo keeps both while the state is off.
- **Not built**: a player's own rule-out record (PR 1's "computed, personal": a hair better there, 8 of 10 and 8 of 9
  devices). It needs a new field in the records, their merges and the lighter saves: left for a later part, tested as
  a part.

## 2. How the rates are estimated

`tools/studies/ree395/rewrite-pr7/guess.js` `fitGuess`. On answers whose recognition s is known, a wrong answer that
names b is a pick of b; under the rule the expected picks of b are q(t, b) times its exposure, the sum over the
questions that offered it of (1 − s) E[1 / (2 + N₋b)]. Iterated to a fixed point (10 to 13 iterations): each class's
rate is its picks over its exposure, each pair's rate its picks plus α times its class's rate over its exposure plus α,
within [0.01, 1]. α = 2 expected picks and the floor 0.01 are PR 1's, declared there before its run. s is the state's
own: its chance before the answer without the guess, read back as s = (e − 1/k) / (1 − 1/k), one pass (the guess then
changes the state's steps, and so s, a little; not iterated). On simulated players with known rates the estimate
recovers them (`tests/guess.test.js`).

**The pooled estimate** (every device, the served models; `guess.json`) [measured]: corals 4,627 naming answers, 1,029
picks; look 1.00, form 0.62, far 0.23. Fish 2,549 answers, 340 picks; look 1.00, form 0.74, far 0.32. A declared
look-alike is never ruled out by a player who does not recognise the photo; a far name about a quarter of the time on
the corals. The folds' class rates stay within ±0.05 of these on the corals, ±0.09 on the fish.

## 3. The replay

`tools/studies/ree395/rewrite-pr7/replay.js`, declared in its header before the real run. The models are T3's: for
each test player (100 answers or more PR 5's fit reads), the served model built from PR 6's fold without them, replayed
as the switch-on replays it. Arms: **state** (that model, g = 1 / k), **guess** (the same model with the block estimated
on every other device; the declared arm), **pooled** and **classes** (exploratory: one pooled prior, no descriptor, as
PR 1; each pair at its class's rate, no pair of its own), **today** (the frozen baseline `v1`, read with the format's
logged offset, `holdE`) and the **logged** Expected. The primary: each test player's mean next-answer log-loss, state
minus guess, the exact sign-flip test over the players; the acceptance a switch-on reads is PR 5's rule for a part
(a positive mean, one-sided p at most 5%). The rest is exploratory. The state arm reproduces T3's figures to the last
digit (0.4835, 0.3808).

| | Answers, players | Right % | Log-loss: guess, state, today, logged | Expected %: guess, state | Gap: guess, state, today | State − guess [95%], better / worse, p (one-sided) | Today − guess, better / worse, p |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Corals, all** | 4,445, 10 | 77.9 | 0.4766, 0.4835, 0.4896, 0.4846 | 77.1, 75.7 | 0.014, 0.023, 0.028 | **+0.0069 [+0.0011, +0.0127], 8 / 2, 0.017: passes** | +0.0131 [+0.0049, +0.0212], 9 / 1, 0.010 |
| 4 plausible (k4) | 1,643, 10 | 77.5 | 0.4996, 0.5013, 0.5054, 0.4924 | 75.2, 75.0 | 0.036, 0.029, 0.041 | +0.0017, 7 / 3, 0.21 | +0.0058, 8 / 2, 0.14 |
| 2 plausible (k2) | 1,158, 7 | 83.9 | 0.3992, 0.4210, 0.4322, 0.4326 | 81.8, 80.3 | 0.039, 0.043, 0.048 | +0.0218, 6 / 1, 0.031 | +0.0331, 6 / 1, 0.11 |
| 3 plausible (k3) | 192, 3 | 73.4 | 0.6293, 0.6409, 0.6768, 0.6773 | 69.4, 67.1 | | +0.0116, 2 / 1 | 3 / 0 |
| Again | 748, 9 | 74.5 | 0.5307, 0.5305, 0.5457, 0.5451 | 78.8, 74.2 | 0.061, 0.021, 0.052 | −0.0002, 6 / 3, 0.51 | +0.0150, 8 / 1, 0.29 |
| Duel in the quiz | 153, 4 | 80.4 | 0.4727, 0.4735, 0.5123, 0.5000 | 80.2, 79.7 | | +0.0008, 2 / 2 | 4 / 0 |
| **Fish, all** | 2,569, 9 | 86.8 | 0.3735, 0.3808, 0.4097, 0.3930 | 85.0, 84.3 | 0.028, 0.027, 0.063 | **+0.0073 [−0.0040, +0.0186], 8 / 1, 0.064: does not pass** | +0.0362 [+0.0077, +0.0648], 8 / 1, 0.012 |
| 4 plausible (k4) | 1,614, 9 | 89.2 | 0.3628, 0.3670, 0.3993, 0.3798 | 86.9, 86.1 | 0.026, 0.032, 0.087 | +0.0042, 6 / 3, 0.23 | +0.0364, 8 / 1, 0.012 |
| 2 plausible (k2) | 379, 5 | 78.1 | 0.4973, 0.5066, 0.4977, 0.5021 | 78.0, 78.1 | 0.060, 0.068, 0.058 | +0.0093, 4 / 1, 0.063 | +0.0004, 3 / 2 |
| Again | 296, 7 | 83.1 | 0.4258, 0.4416, 0.4426, 0.4434 | 84.1, 80.3 | 0.057, 0.047, 0.067 | +0.0158, 3 / 4, 0.27 | +0.0168, 4 / 3 |

The format rows are exploratory (no correction for their number); a player informs a row from 20 answers in it. The
corals' Duel tab (515 answers) has one player; typed answers and exam questions are too few to read.

**Per player** (log-loss, guess against state) [measured]. Corals: D1 0.452 / 0.464, D2 0.493 / 0.488, D6 0.462 /
0.470, D8 0.344 / 0.352, D9 0.531 / 0.550, D11 0.565 / 0.558, D12 0.548 / 0.555, D13 0.474 / 0.485, D15 0.533 /
0.537, D17 0.363 / 0.376. Fish: D1 0.486 / 0.499, D2 0.202 / 0.202, D6 0.359 / 0.364, D8 0.218 / 0.219, D9 0.407 /
0.415, D10 0.511 / 0.499, D12 0.504 / 0.505, D15 0.504 / 0.546, D17 0.172 / 0.178.

**Check C8** (S5: do the 2- and 3-plausible formats' residuals fall to the 4's?), right minus expected, the mean of the
players' means [measured]: corals, the state k4 +2.6, k2 +4.3, k3 +1.2; the guess k4 +2.4, k2 +2.4, k3 −0.3: the
2-plausible residual falls to the 4's. Fish, the state k4 +2.7, k2 +2.5; the guess +1.8, +2.6.

**The exploratory arms** [measured]. Corals: pooled (PR 1's prior) −0.0010, 5 / 5 overall and −0.0109 on k2 (1 / 6;
75.8% expected against 83.9% right, PR 1's finding again); classes only +0.0058 [+0.0019, +0.0096], 7 / 3, one-sided
p = 0.008. Fish: pooled +0.0042, 6 / 3; classes only +0.0068, 7 / 2, one-sided p = 0.045.

**Which wrong name was given** (the test players' misses naming a wrong name offered, under their own fold's block)
[measured].

| Subject | Misses | Mean log share: uniform, guess | The guess's likeliest: guess, uniform expectation | Players better (10 misses or more) | Given: look, form, far | Offered: look, form, far |
| --- | --- | --- | --- | --- | --- | --- |
| Corals | 973 | −0.685, −0.593 | 71.2%, 58.4% | 10 of 10 | 592, 278, 103 | 3,457, 3,498, 3,449 |
| Fish | 330 | −0.869, −0.771 | 61.3%, 47.3% | 6 of 7 | 150, 67, 113 | 1,100, 1,788, 3,620 |

(The uniform figures count the Again and the duels, where one wrong name is offered.) On the corals a declared
look-alike, offered as often as a far name, is given six times as often.

**Reading** [inferred].

- **Corals**: with the pair's class the guess does what reading 1 said it would. The 2-plausible questions, which one
  pooled prior got wrong, gain most, and their residual falls to the 4-plausible one's (C8). The gain over the state
  (+0.007) is as large as the state's own gain over today's scorer (+0.006), and it adds to it.
- **Fish**: the direction holds (8 of 9) and the size is the corals' (+0.007), but the spread over the players is wider
  (one player gains 0.042, one loses 0.012), so the measure cannot tell it from chance at 9 players. Reading 1's fish
  gain over today's prediction was largely the state's (PR 6: the fish's under-prediction); what is left for the guess
  is smaller.
- **Where it is worse**: the Again questions on the corals. The guess expects 78.8% against 74.5% right (the state
  74.2%): an Again shows the pair just missed, and a player who just named the wrong one keeps it more than the pooled
  rate says. A player's own rule-out record (section 1, not built) is the part that would hold it [hypothesis].
- **The descriptors carry most of it**: on the corals the classes alone give most of the gain (+0.0058 of +0.0069); the
  pairs' own estimates add the rest.

## 4. The numbers, by class

| Class | Numbers |
| --- | --- |
| **Follow from the model** | g = E[1 / (1 + N)], N a Poisson binomial over the wrong names offered. 0 for a name typed. 1 / k without a block |
| **Estimated from the pooled answers** (`guess.json`) | The three class rates and all, per subject (corals 4, fish 4); each directed pair's rate (corals 1,459 pairs, fish 1,760) |
| **Read from the content** | A unit's look-alikes (the replay's units, `genLooks`) and its forms (`imrFormsOf`; a fish unit's IMR shape group) |
| **Rules already decided** | Players as the unit (rule L12). A part enters only beyond chance, one-sided 5% (PR 5's rule, Pierre 2026-12-07). A test player has 100 answers (PR 6) |
| **Borrowed, declared before** | α = 2 expected picks and the floor 0.01 (PR 1's reading 2, declared before its run) |
| **Set by hand** | None |

## 5. Switching it on: what it takes

Not done here; costly to undo, so it waits for the fit's acceptance and for Pierre's OK (rule D5).

1. **The block served** with the state's model: `switchon/served.js` writes `gs` from `guess.json`, the model's version
   `v` covers it, and a gate on the script that serves it (rule D4: `core.js` `stateServed` reads `gs` only from that
   version, as it reads the time block from `STATE_TIME_SHEET`).
2. **A rules version per subject whose acceptance passes** (rule D5; `msg: null`): by the declared rule today, the
   corals; the fish not yet (8 of 9, p = 0.064). The sea slugs cannot be judged.
3. **The size** [measured]: the corals' block is 50 KB as JSON (7.8 KB gzipped), the fish's 74 KB (10 KB), mostly
   the pairs' own rates and the scheme's long ids. The classes alone (the rates and the descriptors, a few KB) give
   most of the corals' gain (section 3): a choice for the switch-on step.
4. **What a question's guess becomes** (the corals' pooled rates, arithmetic): three declared look-alikes, 0.25 as
   today; one look-alike and two far names (a k2 question), 0.43 rather than 0.5; three far names, 0.70 rather than
   1 / 2. The draw and the aim read the Elo's chance while the state is off; once on, they read the state's, and the
   replay cannot judge a different draw (rule L12).

## 6. Limits, and what was not verified

- **The device is not the player**; the rows before the Device column are not read. With 10 and 9 test players, one
  test is the whole of the evidence for each subject.
- **One pass**: the rates are estimated on the recognition of the state without the guess.
- **The descriptors are today's content** (the look-alike lists and the forms as the game reads them now); a pair
  declared since an answer was given is read as declared.
- **The pooled side of the guess is fitted on the whole period**, the test player left out.
- **Checked once on the real extract, not kept as a test**: with no block, this branch's `core.js` and `origin/main`'s
  (`f7a371fb`) replay every device of every subject to the same bytes, without the state and under the served models
  (60 replays, 7,472 rows). `tests/guess.test.js` keeps the structural half.
- Compute: PR 6's folds (`folds.py`, #1831) once, and the judge once, both within rule L11's cap and the machine
  slot (rule W24).

Reproduce: `tools/studies/ree395/rewrite-pr7/README.md`.
