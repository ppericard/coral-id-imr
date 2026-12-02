# ReefID review: algorithms and data structures

| | |
| --- | --- |
| Perspective | 01, algorithms and data structures |
| Pinned commit | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (local checkout `/home/user/reefid-review-7cbd546`, read-only) |
| Live site | Looked at as a visitor only (page source and headers, no interaction): `last-modified: Thu, 26 Nov 2026 10:23:19 GMT`, scripts stamped `app.js?v=76a0b71c98`. Everything below was run on the local copy (`app.js?v=212`). |
| Date | 2026-11-26 |
| Author | One reviewer, no helper agents. |
| Not observed | Real players' answers, the real sheet, the real administration, real phones, real network conditions, the Linear workspace, Google Drive and `docs/reviews/` (left out on purpose). Where the project's documents quote figures from the real answer log, I cite them as the project's own measurement; I could not check them. |

## 1. What deserves attention, in short

ReefID's engine is unusually well reasoned and unusually well verified for its size. The findings below are ordered
by how much they could change a decision.

1. **The device's storage can fail silently, and its cost grows with the player's history.** Every write goes
   through a wrapper that swallows every error; the answer log and the send queue are rewritten whole at each answer
   (the project's own ceilings: 1.7 to 2.3 million characters written per answer at 3,000 answers); a 654,000-character
   copy of the curation sits in the same 5 MiB store, on an origin shared with other apps. (§4.1)
2. **The data cannot support the photo-level layers of the model, now or at any volume the current store can hold.**
   About 31,000 photos are in play; the project reports 6,653 answer rows on 2026-11-20. A photo's own difficulty
   needs about 30 answers for a reliability of one half. On a synthetic log of the real size, the photo's own rating
   carries almost no signal, and the app's shrinkage correctly cancels it. The unit level is where there is signal.
   (§4.2)
3. **The progress bar starts every unit from the same fixed prior, whatever the player has shown elsewhere.** Measured
   on the project's own scorer: a player who never misses needs 20 to 25 answers on a unit before its exam may open.
   In the project's simulator an expert with true knowledge of 0.93 to 0.99 is shown 53% after 300 questions and 93%
   after 1,500. This is a stated rule of the owner; the cost is now a number. (§4.3)
4. **The false-alarm correction is a raw ratio with no prior.** One wrong tap early on can take a unit's bar from
   50% to 17%, and a false-alarm rate of 0.15 makes the exam unreachable by construction. (§4.4)
5. **Two estimators track the same quantity per unit** (an Elo rating and a grid posterior), with priors 2 to 3.5
   logits apart and a noise floor of about 0.45 logits that does not shrink with answers. (§4.5)
6. **The sheet as the answer store has a ceiling of roughly 370,000 answers** (27 columns a row against 10 million
   cells) and every sync reads a whole column or the whole tab. The project knows and measures it; the ceiling is
   lower than what several model layers would need. (§4.6)
7. **The hand-built incremental state machinery** (two version counters, aliases after "visits") exists because the
   player's state, settings and subject are global variables that are swapped in place. (§4.7)

What I would keep without hesitation: the answer log as the only reference, one scorer shared by the game and the
replay, the scoring record logged with each answer, the shrinkage of photo ratings, the differential and shadow
checks (`VIEW_CHECK`, `FA_CHECK`), and the habit of judging a change on real answers with players as the unit. (§5)

## 2. How I worked

- **Reading.** `core/*.js` (the shared engine: `elo.js`, `ability.js`, `score.js`, `rules.js`, `merge.js`,
  `replay.js`, `typing.js`), `model.js` (the draw, the opening, the groups), parts of `app.js`, `sync.js`,
  `tools/sync/Code.gs`, `proto/idkey.js`; `docs/LEARNING.md`, `docs/ARCHITECTURE.md`, `docs/spec/model.md`,
  `docs/spec/sync.md`, `docs/spec/analyses-method.md`.
- **The app as a newcomer.** The local copy on a phone-sized screen (Playwright, Pixel 5 emulation): home, the
  welcome tour, 14 quiz answers as an anonymous new player (12 right, 2 wrong) through the project's own answer
  helper, My progress. Requests to anything but the local server and the photo host were refused by my script
  (the page tried `script.google.com`; nothing reached it). I saw first-meeting cards ("New genus", a plain
  sentence, the IMR tips, "Now, which is which?"), four-choice photo questions, and a two-choice "Again" right
  after a mix-up; an answer took 6 to 45 ms of page time on this machine; no page error.
- **The project's own tools.** `tools/learnsim.js` (the real quiz driven by a simulated learner): corals, the
  lecture-RA profile to 600 questions and the expert profile to 1,500, one seed each, with state dumps;
  `tools/answercost-budget.json` (the project's per-answer work ceilings); `tools/curplay.py` on a copy of
  `curation.json` in my scratch folder.
- **My own experiments**, all on the pinned `core.js` loaded in Node, seeded and repeatable. E1: the bar and the Elo
  on one synthetic unit through `scoreAnswer`. E2: recovery of photo and unit difficulty from a synthetic answer log
  by the project's `eloReplay`, against a batch penalised-likelihood fit of the same answer model. E3: unit names
  within the typed-answer tolerance of one another. E4: what one false alarm does to a bar. Scripts and outputs are
  listed in §8.
- **External sources**: listed in §7, cited where a claim rests on them.

One simulated seed per profile is thin; I use those two runs to illustrate, not to estimate. My synthetic worlds are
mine, not the project's; where they matter I say what they assume.

## 3. The system from this perspective

Three structures carry everything.

- **An append-only answer log** (the sheet's `Answers` tab, 27 columns, `tools/sync/Code.gs:47`). Each answer has an
  id made once on the device (`core/rules.js:274`), so a resend is logged once, and carries a *scoring record*: the
  inputs the scorer had and that a replay could not rebuild (`core/ability.js:313-354`).
- **Two folds over that log.** *Per player*: `replayProgress` (`core/replay.js`) rebuilds a player's progress with
  today's rules by passing every answer through the same `scoreAnswer` the game uses (`core/ability.js:202`). *Pooled*:
  `eloReplay` (`core/elo.js:327`), run a few rows at a time by the sheet, rates photos and units (a hierarchical Elo),
  estimates photo-memory and format offsets, and counts confusions.
- **The device state**: one JSON record per unit in `localStorage` (`P[unit]`: counts, recent results, an Elo ability
  `th`, a 21-point log posterior `dp` and the bar `ds`, the photos seen, the offers and mix-ups), merged three ways
  between devices (`core/merge.js:79`) and replaced by the sheet's replay when the rules change.

On top sit the draw (`model.js`: which unit, which photo, which wrong choices), the opening of new units, the mastery
exam, the comeback after a break. The named constant tables of the engine hold about 160 numbers, without counting
the achievements' tables or constants written inline (my count over `model.js` and `core/`, §8). The engine's
rules have changed 15 times for the corals between 2026-11-03 and 2026-11-23 (`core/rules.js:33-133`), each change a
full replay of every player. Tests are about twice the size of the code they test (336 unit-test files and 10
smokes, about 135,000 lines, against about 68,000 lines of scripts).

## 4. Findings

### 4.1 The device's storage: silent failure, and work that grows with history

**What the code does.** `app.js:372-377`:

```js
set(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
  storeWrote(k);
},
```

A write that the browser refuses (the store is full, private browsing, storage disabled) is dropped without a trace:
the game goes on from memory, and at the next load the progress, the answer log or the queue is the last copy that
did get written. I found no handling of a full store for ordinary writes anywhere in `app.js`, `sync.js`, `quiz.js`
or `core/`; the only mention is for the one-time move of old key names (`core/keys.js:64`, `:88`).

**What is in the store.** Measured on the local copy and on simulated states (`tools/learnsim.js --dump`):

| Key | Size (characters) | Note |
| --- | --- | --- |
| `reefid-curation-last` | 2,185,297 locally; **653,657** as deployed (my run of `tools/curplay.py` on a copy) | A second copy of a file the service worker already caches (`sw.js:56`); kept so excluded photos never come back offline (`app.js:4302-4305`) |
| `reefid-log0` | 190,447 after 600 coral answers, about 317 an answer; capped at 2,000 answers | Every answer played without an account, "kept until sign-in" (`sync.js:1458`) |
| `reefid-anonq` | the same again while offline | The send queue |
| `reefid-sync-coral-progress` | 7,385 after 50 answers; 47,479 after 600 | `ps` (photos seen) is 45% of it, `dp` 12% |
| photo statistics per subject | 99 KB for the corals and about 165 KB for the fish, by `docs/spec/sync.md:730-731` and `:776-779` | Not in my local runs (the sheet is off) |

For a player who never signs in (the open edition's default) and plays offline for a while, the sum approaches
2 to 2.4 million characters with one subject played. MDN gives 5 MiB of local storage per origin and says a write
beyond it throws `QuotaExceededError` [S1]; whether a browser counts characters or UTF-16 bytes is not stated there,
and I could not test real phones. The origin is `ppericard.github.io`, which the code itself calls "the shared
origin" (`core/keys.js:27`): any other app of the same GitHub account draws on the same 5 MiB. **I do not know that
any player has hit the limit**; I know that the app would not notice if one did.

**Work per answer grows with history.** `tools/answercost-budget.json` (the project's own ceilings, each the largest
count measured over three seeds times 1.25) gives, per answer, for a signed-out player:

| State | Characters read | Characters written |
| --- | --- | --- |
| corals, 50 answers | 81,000 | 58,000 |
| corals, 500 answers | 620,000 | 460,000 |
| corals, 3,000 answers | 2,400,000 | 1,700,000 |
| fish, 3,000 answers | 3,100,000 | 2,300,000 |

The log and the queue are JSON arrays rewritten whole when one answer is appended; `sync.js:5-6` says they are
"about 600 KB each at their cap". The project already removed the repeated parsing (the kept values of `sync.js`);
the writes remain. `localStorage` is synchronous: this is main-thread time on the phones the project is built for.
What it costs in milliseconds on a low-end phone needs a real device; the project's tool counts work, not time, on
purpose.

**What I would change.** In rising order of effort:

1. Make a refused write visible: catch it, count it, show the existing "Not saved" state, and log an event. A few
   lines, and it turns an invisible loss into a known one.
2. Stop keeping the curation in `localStorage`: keep the last copy in the Cache API, which a page can read and write
   itself, with or without a service worker in control, and which has its own, much larger quota [S1]. This frees a
   quarter or more of the store.
3. Store the answer log as an append-only structure: IndexedDB (the admin already uses it for its draft,
   `admin-draft.js`), one record per answer, so an answer costs one small write whatever the history. The per-unit
   progress records fit the same store, one record per unit, written when that unit changes.

Uncertainty: IndexedDB is asynchronous and the engine reads its state synchronously everywhere; step 3 means keeping
the state in memory and writing behind, which is a real change to `store` and to the tests' assumptions. Steps 1
and 2 are not.

### 4.2 The information budget: what the answers can and cannot estimate

**The arithmetic.** The code's own figure for the Fisher information of one answer aimed at 80% right with four
choices is 0.135 (`core/elo.js`, the comment on `infoAt`). The standard error of a photo's difficulty from n such
answers is therefore about 1/√(0.135 n): 1.2 logits at 5 answers, 0.5 at 30, 0.25 at 120. That agrees with the
classical rule of thumb for Rasch calibration: 16 to 36 respondents for ±1 logit at 95%, 64 to 144 for ±½ logit
[S2]. Against a photo-to-photo spread of 0.5 logits within a unit (the code's `DOM.TAU`), 30 answers give a
reliability of one half and 120 give 0.8. If the spread is nearer 1 logit, as the project's own refit suggests
while noting that it is "resting on the prior" (`docs/LEARNING.md:1279-1281`), 30 answers give 0.8.

**The supply.** Photos in play at the pinned commit: 25,287 in `fish-game.json`, 5,088 in `seaslug-game.json`, on the
order of a thousand for the corals. Answers: 6,653 rows in all on 2026-11-20 (`docs/LEARNING.md:1683`). Thirty
answers a photo for the fish alone is about 760,000 answers, twice what the sheet can hold (§4.6).

**The experiment (E2).** A synthetic log with the sheet's own answer model (guess rate, one view alone +0.5, photo
memory at the code's prior), 18 players with a small cohort's unequal volumes, 6,500 answers, 40 units of 30
photos, adaptive targeting and per-unit learning; 20 seeds. Truth against estimate, both centred:

| Estimate of a photo's difficulty | Correlation with truth | RMSE (logits) |
| --- | --- | --- |
| The served rating (unit offset + photo residual, `eloReplay`) | 0.55 ± 0.06 | 0.74 ± 0.02 |
| The same after the app's shrinkage (`model.js:2078-2085`, `PDIFF.W` 5) | 0.64 ± 0.07 | 0.63 ± 0.02 |
| The unit's offset alone | 0.67 ± 0.07 | 0.62 ± 0.03 |
| Batch fit, unit + photo | 0.69 ± 0.07 | 0.60 ± 0.02 |
| Batch fit, unit alone | 0.69 ± 0.07 | 0.59 ± 0.02 |

The photo's own residual correlates 0.12 to 0.15 with its true value at 1 to 9 answers a photo, for either
estimator. With six photos a unit (about 26 answers a photo) it reaches 0.22 to 0.28; in an idealised world with no
targeting and no per-unit differences between players it reaches 0.36 at 4 to 9 answers and 0.53 to 0.59 at 20 to 49.

Three readings:

- **The shrinkage works and should stay.** Raw served ratings are worse than ignoring the photo level (0.74 against
  0.62); after `PDIFF.W` they are level with it (0.63). The app is protected from its own noise.
- **The photo level adds nothing measurable at this volume**, and in a world with adaptive targeting it adds little
  even at five times the volume. My experiment does not separate the two causes of the gap to the ideal world
  (targeting, and the pooled model having one level per player while players differ by unit); that separation is a
  cheap follow-up.
- **The unit level is estimated usefully** (correlation 0.84 to 0.86, RMSE 0.34 to 0.38) and is what the difficulty
  controller really steers by, with the judged ease as the within-unit prior for fish and sea slugs.

**What follows.** Several mechanisms exist to feed or use photo-level estimates from answers: the photo residual
itself, the photo's time and enlargement terms (`core/elo.js:194-320`, twelve constants), calibration questions
(`CAL.RATE` 0.3 of the questions on a held unit, `model.js:96`, `:243`), the calibration set. They are carefully
built and, as far as I can tell, harmless to learners. But they are a large share of the pooled code and of the
fold's state, for a quantity the data will not identify for a long time. I would:

- **Tie each layer of the model to the volume at which it becomes estimable**, and write the thresholds down (for
  example: unit offsets from about 100 weighed answers a unit; a photo's own residual from 30 answers on that photo;
  a per-pair confusion score from `CONF.N` offers, as now). Below its threshold a layer serves its prior and its code
  path is not exercised by players. The project already reasons this way in places (`PTIME.MIN_P`, `MIN_N`); making
  it the rule would also stop terms being added on evidence that later reverses. The project's own example: the
  mix-ups term was adopted on an 88-answer measure; on 4,593 answers, where it acts players are right 0.803 while
  the app expects 0.696 with the term and 0.805 without (`docs/LEARNING.md:343-357`), and it is still in the scorer.
- **Predict photo difficulty from what photos share, not from each photo's own answers.** A regression of difficulty
  on photo features (judged ease, the subject's size in the frame, sharpness, phase, single view) pools every answer
  across all photos: a handful of coefficients are estimable from a few thousand answers where 25,000 residuals are
  not. This is the linear logistic test model, or explanatory item response modelling [S5]; combining judgement and
  data for item difficulty when samples are small is an established practice [S6]. The project has the pieces: the
  judged ease with a measured weight (`docs/LEARNING.md:815-835`), measured photo values (`data/measured.json`), and
  an hourly crossed-random-effects fit with the app's guess rates (`docs/spec/analyses-method.md:27-33`).
- **Consider letting that hourly fit supply the unit offsets** the game reads, instead of the sequential fold. In E2
  the batch fit had 10 to 15% lower error on unit offsets than `eloReplay` (RMSE 0.34 against 0.38) and a better
  scale (slope on truth 0.69 against 0.57), in 0.3 s. The gain is modest; the stronger reasons are that it gives
  intervals, and that the fold's rebuild rules (`docs/spec/sync.md:716-722`) could become "fit again". I would not
  call this urgent: the Elo's order sensitivity was negligible in my runs (the same answers in another interleaving
  of the players moved ratings by 0.02 logits).

Human check needed: none of this says whether learners learn better; it says where estimation effort pays.

### 4.3 The bar's fixed prior: what "proven by its own answers" costs

The bar is a grid posterior over the player's ability on one unit, started for every unit and every player at
N(−2, 1.5²) (`core/score.js:168-170`), and the exam may open when the expected domain score reaches 0.85. The
documentation says the prior is broad enough that "an expert's first right answers on hard photos lift it within a
handful" (`docs/LEARNING.md:692-693`), and that the bar reads "never the global level, never another unit" (`:682`).

**Measured on the project's scorer (E1).**

- A player who never misses needs **20 to 25 answers on a unit** before `examOpen` is true. The format (four choices,
  typed, a mix) and the hardest photo the unit has (difficulty 0.5 to 3) change that by at most five answers.
- A noisy player of true domain score 0.87 needs a median of 40 to 42 answers; of 0.92, 29.
- The gate is a repeated look at a noisy quantity: a player of true domain score 0.81, under the bar of 0.85, saw
  the exam open in about 190 of 200 runs of 300 answers (median at answer 81 to 97), and one of 0.72 in 63 of 200. The
  exam itself (five hard questions, all right) is what decides, so this is a cost in exam attempts, not a wrong mark.
- What the prior costs, with nothing else changed: started at mean 0 the never-missing player needs 16 to 17
  answers; at 1.5 (the Elo's own ceiling for a new unit, `START.HI`), 12; at N(2.5, 1²), 5.

**In the project's simulator** (corals, expert profile, one seed, my run): true knowledge 0.93 at question 50 and
0.99 at 1,500, 94 to 99% right throughout; shown progress 10% at 50 questions, 53% at 300, 72% at 600, 81% at 900,
93% at 1,500; no unit learned before question 600, 24 of 45 at 1,500; median exam entry at question 1,074.

**Why it matters.** The documentation's third player is "an expert who already knows the corals and wants to see how
far they can go" and its first aim asks that the engine find a player's zone fast "in both directions"
(`docs/LEARNING.md:59`, `:64-70`). The draw does find it fast: the global level was 2.7 after 50 questions in the
expert run. The bar does not, by rule. Twenty answers a unit is 900 answers for the 45 coral genera before the last
exam can open, and the fish have 67 families, 239 genera and 670 species.

**Options**, for the owner to weigh:

1. Keep the rule and say so to strong players (the bar is "what you have shown here", not "what you know").
2. Keep the rule and shorten the proof with a placement test, which the project already plans (`docs/ROADMAP.md:111`,
   the calibration set in `docs/LEARNING.md:1551-1553`). This stays faithful to "own answers".
3. Centre a new unit's prior on what the player has shown on units already answered (the same shrunk start the Elo
   uses, `core/ability.js:76-81`). In E1 this cuts the proof from about 21 to about 12 answers, and the exam still
   stands between the bar and the mark.

What needs checking with people: whether strong players read a low bar as an insult or as a fair challenge, and
whether shortening the proof lowers what "learned" means in the field.

### 4.4 The false-alarm correction is a raw ratio

`barOf` subtracts a false-alarm rate from the domain score (`core/score.js:367-369`); the rate is false alarms over
offers with no prior (`core/score.js:293`: `fa / op`). Consequences:

- **Early noise.** On the project's scorer (E4): a unit answered right five times stands at 50%; named once for
  another unit's photo, it falls to 17% if it had been offered twice as a wrong choice elsewhere (rate 0.33), to 34%
  after five offers, to 41% after ten. A unit at 81% falls to 48%, 64% and 72% in the same cases. In my 14 answers as
  a new player, Galaxea (two right of three, stored bar 8%) was named once for a Montipora and My progress showed
  "Galaxea 0%".
- **A lock.** The exam needs `ds − FA ≥ 0.85`. The grid's ceiling is 0.995 for a unit of average difficulty and 0.966
  for a unit of offset 2 (E1, part F): at a false-alarm rate of 0.15 the exam cannot open at all, and at 0.10 the
  stored bar must reach 0.95. The rate has no decay: early false alarms are only diluted by later offers.
- **How common.** In the simulated lecture-RA state at 600 answers, 14 of 45 units had a rate of 0.05 or more and 3
  had 0.10 or more (E1, part I). This is a simulated learner; real rates may be lower or higher.

The project's own confusion score already has the fix: a prior worth eight offers (`core/elo.js:530-531`). The same
form here, (false alarms + W × prior rate) / (offers + W), removes the early spikes; a window or a drift, as the
posterior itself has, would let an old habit fade. Both are rule changes that need a replay.

### 4.5 Two estimators for one quantity, and a noise floor

Per unit the engine keeps an Elo rating `th` (it steers the draw, the format, the photo aimed at, "shaky") and a grid
posterior `dp` (it gives the bar). They estimate the same latent ability from the same answers.

- **Different priors.** After one answer on a new unit by a fresh player: `th` 0.12, posterior mean −1.36. They
  meet after about 45 answers (E1, part C). For a strong player the Elo starts up to 1.5 and the grid at −2.
- **A noise floor.** For a player whose true ability on a unit is fixed at 1.5, the spread of `th` over 400 seeds is
  0.53 after 30 answers, 0.43 after 100 and 0.47 after 300; the posterior mean's is 0.53, 0.36 and 0.39 (E1, part
  G). The step never falls under `ELO.kmin` 0.25 and grows with surprise (`core/ability.js:106`), so the rating keeps
  moving by design. The same 12 right and 4 wrong answers give `th` 1.57 with the misses first and 0.62 with the
  misses last.
- **Thresholds finer than the noise.** The format schedule goes from no look-alike trap to three between abilities
  0 and 0.54 (`model.js:70-74`), about one standard deviation of the rating's own noise.

None of this is wrong: Elo with a floor is a deliberate tracker of a moving skill [S3], and published work warns
that Elo ratings under adaptive selection are biased and have context-dependent variance [S4], which the project
cites. But the grid posterior is the better-founded estimator of the two (a proper likelihood, an explicit drift, an
uncertainty that the draw weight and the step size currently approximate with answer counts), and it is already
stored. A single estimator per unit, the posterior, with its mean for aiming and its spread for the draw weight,
would remove a family of constants (`ELO.kmin`, `vr`, `vg`, the `m / (m + n)` certainty) and the gap between what
steers the questions and what the player is shown. It is a rebuild of the ability path with a replay, so it wants
the same paired evidence the project asks of any change (rule L11).

### 4.6 The sheet as the answer store

- **Ceiling.** 27 columns a row; 10 million cells give about 370,000 answer rows, before every other tab. A Google
  announcement of September 2026 reports the limit doubled to 20 million [S8]; `docs/SECURITY.md:16` says the figure
  is still to be confirmed. At the simulator's horizon of 3,000 answers per learner and subject, 370,000 rows is
  about 120 learner-subjects.
- **Cost per request.** A save reads the whole Id column to drop resends (`Code.gs:478-485`), and a request that
  needs the log reads the whole tab, every column (`Code.gs:622-629`), under one script lock of 20 s (`:146-147`).
  The pooled statistics are folded incrementally, with a full rebuild when an old answer arrives, a player's trust
  flips or the log is rewritten (`docs/spec/sync.md:716-722`). Apps Script allows 6 minutes an execution and, on a
  consumer account, 90 minutes of trigger time a day [S7].
- **The project knows.** The Timings tab exists "so the move of the answer log to another store is decided on a
  measured threshold" (`docs/spec/sync.md:882-883`).

What I would add: name the threshold now (a p90 for "read Answer ids", a row count, a share of the cell limit),
because the migration is easier while the log is small, and because the design that removes the O(N) read is known:
the log partitioned by player, with the per-player replay and the pooled fold as stored results updated from new
rows only. The scoring record already makes each row self-contained, which is the hard part. The open edition is
the direction that makes this pressing; IMR alone is far from the ceiling.

### 4.7 The incremental state machinery and its cause

To avoid recomputing what is read across units at every answer, `app.js` keeps two version counters (`STATE_V`,
`DATA_V`, `app.js:125-132`), views computed once per version, and, since the sync "visits" other subjects by
swapping the global records and settings in place and putting them back, aliases that let a version "read as the one
before" when a visit changed nothing (`docs/spec/model.md:64-105`). `model.js` tests 16 times whether the view
functions exist so that it can also run without `app.js`. The invariant the aliases rest on (no state view reads
another subject's records) is checked by a smoke.

It works, and `VIEW_CHECK` (every kept value recomputed and compared in every smoke) is an excellent guard. But the
complexity is a consequence of one data-structure choice: the current subject, its records `P` and its settings `Q`
are global variables. If a subject's data and a player's state for it were values passed to pure functions, a visit
would be a function call on another value, no version would need to "come back", and a memo keyed on the identity of
its inputs would be correct by construction. The scorer is already written this way (`scoreAnswer(P, q)`), which is
why the sheet can run it. I would move the draw the same way before the machinery grows further; the project's own
differential tests ("compare with the code before") make such a move unusually safe.

### 4.8 Smaller observations

- **The draw is a product of about a dozen factors** in `photoSet` (`model.js:228-397`): a Gaussian aim, the
  calibration bonus, the never-seen bonus, memory, variants, the cap on hard photos, coverage, recent colonies, the
  session window, a variety floor, a general floor. Each has a reason and a test; the distribution that results is
  only known by simulation. In the 600-question coral run it behaved well: 656 distinct photos in 697 showings, none
  shown more than twice. I would add property tests on the marginal exposure (share of showings by ease band and by
  memory bucket for stated player states), so that the next factor is judged on the distribution, not only on its
  own case.
- **Typed answers** use optimal string alignment with a length pre-filter and a tie rule (`core/typing.js:6-29`,
  `:57-76`). Among the coral genera, the fish families and genera and the sea slug genera (scientific names; I did
  not check species or common names), no two names are one edit apart and 15 pairs are two apart (Acropora and
  Anacropora, Pomacentrus and Pomacanthus, Chaetodon and Choerodon…; E3). Because the closest name decides and a tie
  asks the player to check, a single slip on one of these cannot be read as the other unit. Keep.
- **The identification key** ranks genera by clues matched and proposes the question that splits the shortlist most
  evenly (`proto/idkey.js:322-336`). That is the classical "best character" rule with equal priors; weighting
  candidates by commonness near the site (`cm` in `data.json`) would make the next question better for the common
  case at no cost in transparency.
- **Trust** is judged on a player's whole log (`core/elo.js:134-153`), so a player crossing the threshold changes
  the weight of all their earlier answers and forces a rebuild of the fold. With under twenty active players, I
  would expect one flip to move the ratings noticeably (an inference, not measured). A continuous weight would
  remove the cliff; a batch fit (§4.2) applies its rule to the whole log at each fit, so nothing needs rebuilding.
- **The three-way merge** of counters (remote + local − base, `core/merge.js:79-159`) is correct for two replicas
  with reliable exchange and double-counts otherwise; the project found this in practice and made the log the
  reference (rules versions 10 and 15). That was the right repair: state merges are now a cache, not the truth.

## 5. What I would keep

| Keep | Why |
| --- | --- |
| The log as the only reference, replayed under versioned rules | It turned every modelling mistake so far into a recomputation instead of a loss; the scoring record makes rows self-contained |
| One scorer for the game and the replay | The property that makes the above true |
| Shrinkage everywhere a pooled number reaches the game (`PDIFF.W`, `CONF.W`, `FMT.SD`, `MEM.N`) | E2 shows it is what protects the game from noise |
| `VIEW_CHECK`, `FA_CHECK`, `KEPT_CHECK`, and the "compare with the code before" tests | Shadow evaluation of every cached value is the right guard for hand-built caches |
| Judging a change on the real log with players as the unit, declared before running | It is why the project knows its effects are small (differences of a few thousandths of a nat) |
| The work counts per answer as a CI budget | It is how I could see §4.1 without a phone |

## 6. Limits and uncertainties

- I saw no real answers. Every statement about real players is either the project's own figure or a simulation.
- E2's world is mine: 40 units of 30 photos, a learning curve I chose, 18 players. The direction of its results
  follows from the information arithmetic, but the exact correlations do not transfer to the real pools, which are
  far sparser for the fish (about 0.1 answers a photo) than my world (about 5).
- The two `learnsim` runs are one seed each.
- I did not measure time on a phone; the storage finding rests on the project's work counts, the code and MDN.
- I did not read `docs/reviews/`, so some of this may repeat or contradict studies the project already holds; the
  documents I could read point to an offline fit that found the photo level "not estimable yet", which agrees with §4.2.
- The bar's prior and the rule that no time passes between sessions are the owner's decisions; I give their cost,
  not a verdict.

## 7. Sources

- [S1] MDN, "Storage quotas and eviction criteria": 5 MiB of local storage per origin; `QuotaExceededError` beyond it; quotas apply to the whole origin. <https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria>
- [S2] Linacre, J. M. (1994). "Sample size and item calibration stability." *Rasch Measurement Transactions* 7(4), 328: ±1 logit at 95% needs 16 to 36, ±½ logit at 95% needs 64 to 144. <https://rasch.org/rmt/rmt74m.htm>
- [S3] Pelánek, R. (2016). "Applications of the Elo rating system in adaptive educational systems." *Computers & Education* 98. doi:10.1016/j.compedu.2016.03.017. Author's copy: <https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf>
- [S4] Bolsinova, M. et al. (2025). "Keeping Elo alive: evaluating and improving measurement properties of learning systems based on Elo ratings." *British Journal of Mathematical and Statistical Psychology*. doi:10.1111/bmsp.12395. <https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12784335/> (I rely on its abstract: Elo ratings are generally not unbiased and their variances depend on context.)
- [S5] Fischer, G. H. (1973). "The linear logistic test model as an instrument in educational research." *Acta Psychologica* 37; De Boeck, P. & Wilson, M. (eds.) (2004). *Explanatory Item Response Models*. Springer. (Cited from memory, not fetched in this session.)
- [S6] Wauters, K., Desmet, P. & Van den Noortgate, W. (2012). "Item difficulty estimation: an auspicious collaboration between data and judgment." *Computers & Education* 58(4), 1183-1193. <https://dblp.uni-trier.de/rec/journals/ce/WautersDN12.html> (Bibliographic record checked; I did not read the full text in this session.)
- [S7] Google, "Quotas for Google Services" (Apps Script): 6 minutes an execution; triggers' total runtime 90 minutes a day on a consumer account. <https://developers.google.com/apps-script/guides/services/quotas>
- [S8] Google Workspace Updates, "Doubled cell limits in Google Sheets now generally available" (2026-09-10), as returned by a web search; I did not open the page. <https://workspaceupdates.googleblog.com/2026/09/doubled-cell-limits-in-google-sheets-now-generally-available.html>

## 8. Evidence files

All under `/tmp/claude-0/-home-user-coral-id-imr/2051dcd0-6436-56fa-ab62-79a52c20cbd3/scratchpad/work/01/`:

- `e1_bar.js`, `e1_bar.out`, `e1b_bar.js`, `e1b_bar.out`: the bar and the Elo on one unit (parts A to I).
- `e2_pooled.js`, `e2_small.out`, `e2_ideal30.out`, `e2_ideal6.out`, `e2_ideal2.out`, `e2_real6.out`, `e2_real2.out`: recovery of difficulties.
- `e3_names.js`, `e3_names.out`: names within the typing tolerance.
- `e4_fa.js`, `e4_fa.out`: one false alarm's effect on the bar.
- `learnsim-coral.log`, `learnsim-expert.log`, `dump/`: the project's simulator, two runs, with state dumps.
- `dumpsizes.py`, `budget.py`, `countphotos.py`, `constants.py`, `datashape.py`: sizes and counts.
- `cur/curation-play.json`: the players' copy built from a copy of `curation.json`.
- `look.js`, `play.js`, `shots/`: the local copy on a phone-sized screen. `shots/question.png` shows a first-meeting
  card (photo, "New genus", *Mycedium*, a plain sentence, two IMR tips, "Now, which is which?", Start) over the quiz,
  with the header's progress at 1%; `shots/feedback-4.png` the same card with the header at 0% after a wrong answer;
  `shots/home.png` the home page under the welcome tour's first step.
