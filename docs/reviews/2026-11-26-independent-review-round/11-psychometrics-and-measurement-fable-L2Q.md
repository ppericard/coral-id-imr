# ReefID review: psychometrics and measurement (perspective 11)

- **Perspective:** 11, psychometrics and measurement. Mandate: assess what can reasonably be inferred about learning
  from the evidence ReefID produces.
- **Repository:** commit `7cbd5460db89b42e5d711f56ca8b098a4241440c` (local checkout `/home/user/reefid-review-7cbd546`).
  All `path:line` references are at this commit.
- **Live data observed:** 2026-11-26, about 21:30 Manila, through the local copy of the pinned commit only. I did not
  open the live site. The local copy, by its own design (`README.md` "Run it locally"), makes read-only GET requests
  to the project's backend for the pooled photo statistics and the public leaderboard (sheet script version 236 in the
  reply). I used aggregates only; the leaderboard's names appeared on screen and I deleted them from my scratch
  outputs. I did not call the endpoint myself, sign in, answer or send anything.
- **Date:** 2026-11-26. Author: one reviewer, no helper agents.
- **Not observed or not accessible:** the real answer log, real players' records, the real administration, any real
  person learning, Linear, Drive, `docs/reviews/`. Every statement about real players comes from figures the
  repository documents or from the two public aggregates above. The admin was seen on made-up data only.
- **Tooling limit:** the project's shell guard refused inline scripts, so every script was written to the scratch
  folder and run by name. The machine was shared and slow; runs were kept small (sizes given with each result).

## 1. Summary

ReefID is built by people who take measurement seriously. The answer log, the scoring record, the per-player held-out
exam photos, the "players are the unit of inference" rule and the explicit warning that a success rate is not a level
are careful practice. My reading is about what the numbers can carry, not about care.

What the evidence supports today, and what it does not:

1. **Supported: a conservative statement of what a player has shown, per genus, on the app's own photos and formats.**
   The bar under-claims rather than over-claims in every probe I ran, and in the project's own simulations.
2. **Not supported: reading change in those numbers as learning.** In my probe, a simulated player whose knowledge
   never changes shows "progress" rising from 9% at 50 answers to 67% at 900. The rise is evidence accumulating. The
   project knows the bar is "what their own answers have shown"; the consequence for interpretation is not drawn
   anywhere a trainer or player would meet it.
3. **Not supported: the practice effect the admin reports.** The Learning-curves model has no term for the difficulty
   the engine chose. When I gave the project's own model a synthetic log with adaptive photo choice, it returned 0.16
   to 0.34 for a planted slope of 0.55, and its interval never contained the truth. The model was validated only on
   randomly chosen photos.
4. **Not supported: any inference from ReefID scores to labelling quality in ReefCloud.** Nothing in the repository
   links a score to performance on survey images, and the app tells players its corals are "as on ReefCloud photos".
   This is the missing link in the validity argument, and the one that matters most for IMR.
5. **Thin: the calibration underneath.** 13 ranked players; 1,449 rated coral photos with a median of 3 answers each
   and none with 20; 77 typed answers in all behind the format that defines 100%. Roughly 150 engine constants sit on
   this base. No real player has yet passed a single mastery exam, so "Learned" has never been observed in use.

The largest change I would make is one of framing: keep the adaptive engine as the teaching tool, and add a small,
separate, non-adaptive measurement layer (fixed probe forms before, after and later; one criterion check against
ReefCloud points). The engine is optimised to keep each learner near 80% right, which is close to the worst design for
measuring change from the same data.

## 2. What I did

- Read the learning model, rules, specs and tools: `docs/LEARNING.md`, `docs/rules/learning.md`,
  `docs/spec/analyses-method.md`, `docs/spec/reserve.md`, `docs/archive/learning-notebook.md` (for sample sizes),
  `analysis.js`, `core.js`, `model.js`, `quiz.js`, `tools/learnsim.js`, `tools/learnprof.js`.
- Played the local copy as an anonymous phone player (Playwright, Pixel 5 emulation): 60 answers at a fixed 75% chance
  of being right, then read My progress, the leaderboard and the achievements.
- Opened the admin on made-up data (`admin.html?demo`): Players list and Analyses, Learning, Practice.
- **Probe A, learners who do not learn.** On a scratch copy of the checkout I added three profiles with learning rate
  0 to `tools/learnprof.js` (knowledge of every genus fixed at 0.30, 0.60 or 0.85) and ran the project's own
  `tools/learnsim.js`: 3 seeds, 900 questions, coral, photo memory off, 84 s of compute. The app runs untouched.
- **Probe B, the admin's learning slope under adaptive choice.** On a scratch copy of `analysis.js` I changed one line
  of the synthetic generator so the photo is aimed at 80% right instead of drawn at random, left the fitted model
  untouched, and ran `learning()` on 12 players, 600 answers each, 6 seeds, two photo spreads.
- Read the pooled photo statistics the local copy stores, in aggregate.
- External sources: listed in section 9, each with how I reached it.

Scripts and outputs are in `/tmp/claude-0/-home-user-coral-id-imr/2051dcd0-6436-56fa-ab62-79a52c20cbd3/scratchpad/work/11/`
(`exp/run_adapt.js`, `exp/patch_synth.py`, `exp/adapt_result.txt`, `static_run.txt`, `walk.js`, `walk_out.txt`,
`stats_summary.py`, `shots/`).

## 3. The evidence ReefID produces

| Evidence | Where | What it is, as a measurement |
| --- | --- | --- |
| Answer log with a scoring record per answer | `docs/LEARNING.md:193-218` | The raw record. Every other number can be rebuilt from it. This is the project's strongest asset. |
| Success rate | `docs/LEARNING.md:16-23` | Held near 75-85% by design. The project says it is not a level, correctly. |
| Global level (Elo), per-genus ability | `docs/LEARNING.md:141-174`; `core.js:6138` | A state estimate on a scale set by the photo ratings. Shown from 200 answers (`progress.js:536`). |
| Domain-score bar, progress % | `docs/LEARNING.md:679-716`; `core.js:5308` | A posterior expectation from a deliberately low prior (mean -2 logits). A demonstrated-competence floor. |
| Mastery exam, "Learned" | `docs/LEARNING.md:724-742`; `model.js:2106` | 5 consecutive right answers, 2 typed, on photos held out for that player (`docs/spec/reserve.md:1-40`). |
| Pooled photo and genus difficulty, confusions, format and memory offsets | `docs/LEARNING.md:1216-1283` | Item statistics from the same few players. |
| Admin Analyses | `docs/spec/analyses-method.md` | Mixed models of the log with verdicts and multiple-testing control. |
| Simulations | `docs/LEARNING.md:2120-2131` | The project's own learner, "neither the app's model nor fitted to real answers". |

## 4. Findings

### 4.1 The validity argument has two strong links and two missing ones

Current standards do not validate a test. They validate a stated interpretation and use, through a chain of
inferences: scoring, generalisation, extrapolation, decision (Kane 2013; AERA, APA and NCME 2014). ReefID's chain:

| Inference | Claim | Evidence in the repository | State |
| --- | --- | --- | --- |
| Scoring | Each answer is scored as the rules say | One scorer for the game and every replay; scoring record logged; tests compare sheet and browser | Strong |
| Generalisation | A score reflects performance over a genus's photos, not the photos practised | Per-player held-out exam observations; photo-memory term; exploration share | Good in design; precision low (4.4) |
| Extrapolation | The score predicts naming a genus on survey images | None. Rule L15 limits the goal to "ideal photos" (`docs/rules/learning.md:279-283`); asking ReefCloud for images is on the declined list (`docs/ROADMAP.md:210`, `:222`) | Missing |
| Decision | A trainer can act on the score | No stated use, threshold or error rate | Undefined |

The words "reliability", "validity" and "criterion" in the measurement sense do not appear in `docs/LEARNING.md`,
`docs/ROADMAP.md` or `docs/spec/model.md` (my search). All validation is internal: does the model predict the next
answer in the same app, and does the app recover the truth of a simulated learner that the project wrote.

The extrapolation gap is wider than image quality. The target task is labelling points on survey photos in ReefCloud.
As I understand that work (my assumption, to confirm with IMR), it is untimed, done at a desk with references to
hand, on images that are often small, oblique or partly shaded.
ReefID's 100% is defined as naming a curated photo alone, typed (`docs/LEARNING.md:2312-2314`), and fast right answers
count for more (`docs/LEARNING.md:220-233`). These are different performances. Typed recall and speed are harder than
the target in one way; clean photos are easier in another. Which way the net difference runs is an empirical question.

Meanwhile the app asserts the link to players: the first tour card says "The coral genera of the IMR slate, as on
ReefCloud photos" (`app.js:2536`; seen in my session).

### 4.2 The scores describe a state. Their change over time is mostly not learning.

**Probe A.** Three simulated players whose knowledge of every genus is fixed. Mean of 3 seeds; the app is unmodified.

| Fixed true knowledge | Measure | 50 answers | 100 | 300 | 600 | 900 |
| --- | --- | --- | --- | --- | --- | --- |
| 0.85 | Progress % shown | 9 | 16 | 42 | 59 | 67 |
| 0.85 | Global level (logits) | 2.18 | 2.25 | 2.02 | 1.90 | 1.98 |
| 0.60 | Progress % shown | 5 | 8 | 17 | 23 | 29 |
| 0.60 | Global level | 1.26 | 0.79 | 0.77 | 0.62 | 0.76 |
| 0.30 | Progress % shown | 2 | 2 | 5 | 7 | 6 |
| 0.30 | Global level | 0.22 | 0.02 | -0.01 | -0.22 | -0.39 |

Genera "Learned" at 900 answers: 0, 0 and 0.3 (one genus in one of three runs for the 0.85 player). The bar stayed
below the simulated truth throughout (bar minus true whole-slate success: -0.53 falling to -0.19 for the 0.85 player).

What this shows, with its limits (the project's item learner, 3 seeds, photo difficulties all zero in this world
because no statistics file was loaded, no photo memory):

- **Progress % is a monotone function of answers given, for a player who learns nothing.** A trainer comparing two RAs
  at 40% and 20%, or one RA across two weeks, cannot tell knowledge from volume of play. The live leaderboard ranks
  "by progress, then by Elo" (`progress.js:643`), so its first key mixes knowledge with volume of play.
- **The bar is conservative.** It never over-claimed here. As a floor for "has shown at least this", it behaves well.
- **The global level is the better state indicator.** It is near its final value by 50 to 100 answers for the two
  stronger players. For the weak one it drifts down 0.6 logit over 900 answers with no change in knowledge (0.3
  logit, about 55 displayed Elo points, after the 200 answers from which the Elo is shown), so a slow fall is not
  evidence of forgetting.
- **"Learned" is hard to get by accident** in this world. Good for specificity; see 4.5 for sensitivity.

My own 60 answers at 75% right produced: progress 2%, 11 of 40 genera opened, 10 at the lowest level, none above.
A real RA fresh from the course would see something similar after a first session, and would reasonably read 2% as
"I know nothing", which the project's owner has already rejected for the bar's zero (`docs/rules/learning.md:45-46`).

The research distinction is old and robust: performance during practice is a poor index of learning, which is shown
only by later, unassisted performance (Soderstrom and Bjork 2015). Rule L1 removes time from progress on purpose
(`docs/rules/learning.md:7-27`), and a two-visit exam was declined (`docs/ROADMAP.md:234`). Those are legitimate
product choices. Their measurement consequence is that "Learned" means "performed at the end of a practice run, at
least 8 answers after the previous exam question" (`model.js:2106`). It says nothing about next month.

### 4.3 The admin's practice effect is biased towards zero by the engine's own adaptivity

The Learning-curves model is right ~ log(1 + answers on the unit) + after a miss + Again + typed + exam + comeback +
player and unit effects and slopes (`analysis.js:2269-2300`; `docs/spec/analyses-method.md:149-159`). Its only
allowance for the question is each question's guess rate and the typed and exam flags. It has no term for photo
difficulty, for how close the wrong choices are, or for single views. The engine raises all three as ability rises,
to hold success near its aim (`docs/LEARNING.md:246-258`). A learner who improves is therefore handed harder questions, and the curve
of right answers against practice flattens for reasons unrelated to learning. This is the "adaptive choice of items"
bias described for exactly this kind of data by the author the project cites most (Pelánek, Řihák and Papoušek 2016;
Pelánek 2018). Estimates of learning rate from observational practice logs are known to be fragile in other ways too
(Lee and colleagues 2026, re-examining Koedinger and colleagues 2023).

The model's recovery test passes because the synthetic generator draws the unit and the photo at random
(`analysis.js:4103`, `analysis.js:4107`).

**Probe B.** Same generator, same fitted model, one change: the photo is aimed at 80% right. Planted slope 0.55.

| Photo difficulty SD | Photo choice | Slope returned (mean of 6 seeds, range) | Model's 95% interval contains 0.55 |
| --- | --- | --- | --- |
| 0.5 | random (as shipped) | 0.49 (0.43 to 0.55) | 5 of 6 |
| 0.5 | adaptive | 0.34 (0.33 to 0.38) | 0 of 6 |
| 0.5 | adaptive, ability known with error | 0.33 (0.28 to 0.40) | 0 of 6 |
| 1.0 | random (as shipped) | 0.47 (0.45 to 0.51) | 4 of 6 |
| 1.0 | adaptive | 0.16 (0.10 to 0.22) | 0 of 6 |
| 1.0 | adaptive, ability known with error | 0.16 (0.10 to 0.21) | 0 of 6 |

Every fit still read "clear", so the verdict "practice helps" survives. The size does not, and three displays depend
on the size: "More practice on a genus: twice as many answers on it: +5 pts" (seen on the demo), "Answers needed to
reach 80%", and the per-genus "flat" flag, which the help text reads as "two forms to teach apart, or photos that
mislead?" (`admin-analyses.js:2802`). A genus with a wide range of photos and a well-working controller will look
flat.

Limits of the probe: my controller knows photo difficulty exactly, which the live app does not (4.4), so the real
attenuation from photo choice is probably smaller than my adaptive rows. The live app also escalates traps and single
views, which my probe leaves out, so it could be larger. The direction is certain; the size on real data is not.
I ran the model's own interval only (no bootstrap).

The data to fix this are already logged. The scoring record keeps the photo difficulty, memory, mix-up and format
terms of each answer (`docs/LEARNING.md:199-204`). They can enter the model as covariates, without the ability.

### 4.4 Precision: a large model on a small calibration sample

Counted from the repository and the two public aggregates:

- **Players.** 13 ranked on the coral leaderboard, 7 with the 200 answers needed to show an Elo. The notebook's
  analyses rest on 9 to 12 players (`docs/archive/learning-notebook.md:100`, `:412-415`, `:2472`). The response-time
  weight in production was chosen from 662 timed answers of 5 players (`docs/archive/learning-notebook.md:5074-5078`,
  `:5206`).
- **Photos.** 1,449 rated coral photos. Answers per photo: median 3, upper quartile 5, 90th percentile 7, maximum 19.
  4% have 10 or more; none has 20. A common rule of thumb for a dichotomous item is about 30 well-targeted responses
  for a difficulty stable within 1 logit at 95% (Linacre 1994). By that yardstick no photo is calibrated. The app
  shrinks each photo towards its genus (`docs/LEARNING.md:1267-1270`), which is the right response, and it means the
  "photo" lever of the difficulty controller is, for now, mostly the genus offset plus noise. The project's own refit
  found the photo spread "resting on the prior" (`docs/LEARNING.md:1277-1281`).
- **Genera.** 45 offsets, median 81 weighted answers each. Usable.
- **Typed answers.** 77 in the pooled format fit, against 1,942 four-choice answers. The scale's top is defined by
  typed naming, and the exam requires two typed answers, on 77 observations across all players.
- **Guessing model.** Questions scored as having 2 or 3 "plausible" choices carry fitted offsets of +1.16 and +1.25
  logits, so players are far more often right than the 1/k model says. The project documents this
  (`docs/LEARNING.md:272-289`). An offset that large means the guess model for those formats is a patch.
- **Constants.** I count roughly 150 numeric constants in about 40 named tables in `core.js` and `model.js` (for
  example `core.js:6138`, `core.js:5308`, `core.js:3726`, `model.js:675`). Many are structural, and the project labels
  several as starting values. Still, most cannot be estimated from 13 people, and rule L11 already says so
  (`docs/rules/learning.md:172-190`).

Two consequences. First, a player's level is measured against items calibrated by the same dozen players, so the
scale's unit and zero are soft; comparisons between two players are ordinal at best, and the published work the
project cites warns that Elo ratings under adaptive selection inflate in variance over time (Bolsinova and colleagues
2025, as cited at `docs/LEARNING.md:126-128`; not re-read by me). Second, the admin's cluster bootstrap starts at 6
players (`docs/spec/analyses-method.md:35-39`), while the project's own replay tool rejects a bootstrap over about ten
players as under-covering (`docs/LEARNING.md:1784-1786`). The admin takes the wider of the bootstrap and the model's
own interval, which softens this, but with a dozen players neither is trustworthy for a variance component, and the
two tools should state one rule.

One sampling issue deserves the owner's attention. Rule L3 counts every account everywhere, the owner's included
(`docs/rules/learning.md:59-61`). For teaching, that is his call. For calibration it is a contaminant: the person who
selected and curated the photos has seen them outside the game, so his answers are not first exposures, and the
photo-memory buckets cannot know it. With about a dozen contributors and answer weights that grow with experience
(`docs/LEARNING.md:1239-1241`), one expert curator can move the item ratings. I could not measure his share. The
owner has declined statistics without his answers and asked not to be proposed it again (`docs/ROADMAP.md:210-212`).
I raise it once, as an outside reviewer and in a narrower form: a single offline comparison of the ratings with and
without that account, changing nothing in the app, would show whether the question is moot.

### 4.5 "Learned": specific in simulation, unobserved in reality, silent about retention

The exam is well designed for what it is. It is unannounced, spaced by at least 8 other answers, asks one photo alone
with three look-alike choices or a typed name, and takes its photos first from up to 15 observations that this player
has never been shown (`docs/spec/reserve.md:19-25`, `:34-40`). Holding out items per person is the correct defence
against photo memory.

Three limits on what a pass certifies:

- **Five items are few.** Five right out of five gives a one-sided 95% lower bound of 0.55 on the chance of answering
  such a question right (0.05^(1/5)); certifying 0.80 by an unbroken run would take 14 answers, and 0.90 would take 29.
  A player whose true chance is 0.70 passes one attempt in six (0.7^5 = 0.17), and attempts repeat. The bar's entry
  threshold at 85% is doing most of the work, and it rests on the practice answers, with the calibration of 4.4.
  The reserve covers three attempts; after that the exam falls back to photos not yet shown, then to the least seen.
- **It has not happened yet.** The achievements page shows "First Instructor: 0% of players" and no player at
  Divemaster on five genera. The highest progress on the board is 42%. After about four weeks of use, the top of the
  scale and the only categorical claim the app makes are empirically untested. Rule L1 says "someone should be able to
  master everything in a few hours" (`docs/rules/learning.md:11`). The data so far do not show that this is possible,
  and Probe A is consistent with that: the player fixed at 0.85 entered about one exam per 900 answers and passed one
  in 2,700.
- **It is a statement about the day it was passed.** No decay, no delayed check, and a well-known unit is drawn less
  often (`docs/LEARNING.md:378-380`), so the mark is rarely retested.

The comparison system I find most instructive is the perceptual and adaptive learning modules used in medical image
training. They also sequence adaptively on accuracy and speed and retire categories on a mastery criterion. Their
evidence of learning does not come from the module's own counters. It comes from a pretest, a post-test and a delayed
test on images not used in training: histopathology gains held above pretest at 6 to 7 weeks (Krasne and colleagues
2013), and dermatology gains were reported at one year (Rimoin and colleagues 2015; I read summaries of these, see
section 9).

### 4.6 What "right" means has a ceiling that nobody has measured here

Two facts bound any accuracy figure.

- **The answer key.** Game photos are identified by the lecture, the owner, or iNaturalist Research Grade. iNaturalist's
  own experiments put Research Grade accuracy at about 95 to 97% overall (iNaturalist 2024; I could not open the
  posts and rely on a search summary). That figure is for species across all taxa. Coral genera from single photos are
  a hard case, and a genus-level question is more forgiving than a species one. The net error rate of ReefID's key is
  unknown. The admin's "Photos everyone misses" rule (`docs/spec/admin-players.md:440-449`) is a sensible mis-key
  detector. A stronger one is cheap once data allow: flag photos where the players with the highest levels agree
  on the same wrong genus.
- **The criterion task.** On real survey points, six experts labelling the same points agreed on common coral genera
  with a mean kappa of 0.59 between annotators and 0.79 for the same annotator repeating the task (Beijbom and
  colleagues 2015, four Pacific sites). "Correct" on a ReefCloud point is therefore itself a fuzzy standard, and any
  criterion study must use a consensus of several experts, not one person's labels. It also sets expectations:
  a new RA cannot agree with a reference more than experts agree with each other.

A related finding from another taxon is a useful caution: on field-guide images of bumblebees, experts and
non-experts did not differ in overall accuracy; experts differed in consistency and in willingness to say "don't know"
(Austen and colleagues 2016). ReefID's typed questions offer "I don't know", and the log records it. That response is
evidence about calibration of confidence, which matters for a labeller, and is currently scored as a plain miss.

### 4.7 Conditions under which the evidence is produced

- **Identity.** An account is a name and a 4-digit code, simple codes allowed by decision (`docs/ROADMAP.md:228`).
  Devices that never signed in count as players (`docs/LEARNING.md:1232-1234`). That is fine for practice and cannot support a claim about a named person.
- **Assistance.** Nothing prevents answering beside a colleague, a book or the app's own key. For learning this is
  good. For measurement it means a score is "what was produced on this account", which again suits low stakes only.
  Note that the target task is also open-book, so open-book evidence is not irrelevant to it.
- **Response time.** The clock is carefully built: it starts when the first photo has loaded and stops while the page
  is hidden (`quiz.js:333-343`). Time then weights ability steps by 0.5 to 1.5 (`core.js:6192`). On phones over slow
  connections, with enlarging and interruptions, I would keep that weight out of anything reported about a person
  until it has been checked on more than five players. It also has no counterpart in the untimed target task.
- **Live mode and other games** feed the same record (`docs/rules/learning.md:71-73`), under group conditions.

### 4.8 What players and the trainer are shown

- Players see a ring with a percentage, a level name per genus, and an Elo from 200 answers. None carries an
  uncertainty, and the percentage is the number Probe A shows to be driven by volume. The bar holds a full posterior
  per genus (`docs/LEARNING.md:686-703`), so an honest range is available at no cost.
- The admin's player list leads with Answers, Right % and Progress (seen on the demo). Right % is the figure the
  project's own first page says must never be read as a level (`docs/LEARNING.md:16-23`). The level with its margin
  exists (`docs/LEARNING.md:156-160`) and sits one click deeper.
- The Analyses do report intervals, verdicts including "not enough data yet", a Holm and Benjamini-Hochberg split
  declared in advance, and the rule that milestones are looks, not new studies
  (`docs/spec/analyses-method.md:48-92`). That is exemplary. The demo's Wright map lists each player's "typical genus
  recognised" with a range, which is the right kind of display.

## 5. What I would keep

- The answer log as the single reference, with the scoring record, full replay and rules versions.
- Players as the unit of inference, sign-flip tests, and the stated rule that a simulation cannot decide an effect on
  real people (`docs/rules/learning.md:176-183`).
- The per-player reserve and the exam on never-shown observations.
- The conservative bar as a floor, and the refusal to read success rate as level.
- Pre-declared primary effects and verdicts that can say "cannot tell".
- The calibration set of about 50 photos (`docs/LEARNING.md:1551-1566`). It is the seed of the measurement layer below.

## 6. What I would change

In order of value for the mandate. Items 1 and 2 are new work; 3 to 7 are small. Three of these touch entries on the
owner's "Declined (don't propose again)" list (`docs/ROADMAP.md:210-234`): a two-visit exam, ReefCloud images, and
statistics without his answers. The brief invites reviewers to question existing choices, so I state each in a form
that differs from what was declined, and say how. They remain his decisions.

1. **Add a non-adaptive probe, separate from the engine.** Two parallel fixed forms of about 25 photos each, built
   from the calibration set and balanced by genus and view: one photo alone, typed or with a fixed choice format, no
   feedback, about five minutes. Give one form at first launch (this is the placement test the roadmap already plans,
   `docs/ROADMAP.md:111`), the other after a set amount of practice, and the first again some weeks later, with form
   order alternated between players. This yields a pretest, a gain and a retention figure that owe nothing to the
   Elo, the bar or the draw, with a reliability that can be computed directly. It gates nothing and changes no rule:
   it is not the two-visit exam that was declined, and it does not touch rule L1. With 25 items a single score has a
   standard error near 9 points at 75% right, so it reads cohorts and large individual gains, not small ones.
2. **Run one criterion check against ReefCloud.** Take a few hundred survey points from IMR's own surveys whose genus
   has been agreed by two or three experienced labellers. Have each RA label them as they normally would. Model
   right or wrong per RA and point with the RA's ReefID bar or ability *for that genus* as the predictor, RA and
   genus as random effects. Because the test is within person across genera, it has power even with ten RAs, where a
   plain correlation of totals would not (at n = 12, an observed r of 0.6 has a 95% interval of roughly 0.04 to
   0.87). This uses IMR's own images internally, so it does not need the external request the roadmap declined.
   Until it is done, I would soften "as on ReefCloud photos" in the tour.
3. **Repair the Learning-curves model.** Add the logged photo difficulty, memory, mix-up and format terms as
   covariates and a photo effect; add an adaptive-choice arm to the generator and to `tests/analysis.test.js`, so the
   recovery test would have caught Probe B. Until then, label the slope and "answers to 80%" as lower bounds.
4. **Report learning from first exposures.** Restrict to answers on observations the player had never been shown,
   and compare each player's first answers on a genus with their later ones, same format. This is the cleanest
   within-log estimate of learning, free of photo memory, and it needs no new data.
5. **State the intended uses and their limits in one place** (`docs/LEARNING.md`, beside "What each number measures"):
   formative feedback, supported; trainer monitoring, supported with the level and its margin; readiness to label,
   not supported until item 2; ranking people, not supported.
6. **Show uncertainty and effort beside progress.** A range on the level; answers given beside progress % wherever
   two players are compared; consider ranking boards by level among those past 200 answers. Move Right % out of the
   first columns of the player list.
7. **Calibration hygiene.** Compare the photo ratings with and without the curator's account, once, offline (4.4;
   a diagnostic, not the filter that was declined). Record "I don't know"
   as its own outcome. Add the high-level-players-agree-on-a-wrong-genus flag. Report how many typed answers stand
   behind any claim about typed naming.

A more radical option, which I raise without recommending yet: freeze the scoring rules for a season. The coral
progress rules went through 15 versions between 2026-11-03 and 2026-11-23 (`core.js:6489-6588`), and each one replays
every record, so the meaning of a percentage shifts under the players. A measure whose definition changes every few
days cannot be compared across weeks, whatever its quality on a given day. The fixed probe of item 1 is the cheaper
way to get a stable yardstick while the engine keeps moving.

## 7. What must be checked with people

- Whether ReefID scores predict labelling agreement on survey points (item 2). This is the central unknown.
- Whether gains survive a delay of weeks without practice (item 1).
- How RAs read "2%", a level name and an Elo: as knowledge, as effort, or as a verdict. A few short interviews.
- Whether anyone can reach "Learned" in a reasonable number of answers, and what such a person can do on new photos.
- How often answers are given with help, and whether accounts are shared.
- The error rate of the answer key on a sample of game photos re-identified blind by a second expert.

## 8. Uncertainties and limits of this review

- I saw no real answer. Claims about real players rest on the repository's own figures and two public aggregates.
- Probe A uses the project's simulated learner, three seeds, and a world where every photo has difficulty zero.
  It shows what the rules do with a non-learner. It does not show how fast real people learn.
- Probe B uses an idealised controller and the model's own interval. It establishes the direction of the bias and
  that the current test cannot detect it. Its size on the real log is unknown.
- My count of constants is approximate and includes structural ones.
- I did not review the fish or sea slug measures separately; they share the engine, with less data.
- Sources marked "summary only" below were not read in full.

## 9. Sources

Project evidence is cited inline as `path:line`. External sources:

- Kane, M. T. (2013). Validating the interpretations and uses of test scores. *Journal of Educational Measurement*
  50(1), 1-73. <https://doi.org/10.1111/jedm.12000> (citation and abstract confirmed by search; argument known from
  prior reading).
- AERA, APA, NCME (2014). *Standards for Educational and Psychological Testing*.
  <https://www.testingstandards.net/open-access-files.html> (not fetched in this session).
- Soderstrom, N. C., Bjork, R. A. (2015). Learning versus performance: an integrative review. *Perspectives on
  Psychological Science* 10(2), 176-199. <https://pubmed.ncbi.nlm.nih.gov/25910388/> (abstract confirmed by search).
- Pelánek, R., Řihák, J., Papoušek, J. (2016). Impact of data collection on interpretation and evaluation of student
  models. *LAK 2016*.
  <https://consensus.app/papers/details/w:4a718755-076d-489b-a343-72fdf80437f0/?utm_source=claude_desktop> (abstract).
- Pelánek, R. (2018). The details matter: methodological nuances in the evaluation of student models. *User Modeling
  and User-Adapted Interaction*.
  <https://consensus.app/papers/details/w:1d48b921-e1c9-4926-a89f-ea61cdd8d55f/?utm_source=claude_desktop> (abstract).
- Lee, H. and colleagues (2026). Revisiting the regularity of student learning rate: sensitivity to which
  observations are included. *Learning @ Scale*.
  <https://consensus.app/papers/details/w:fc249e7f-466d-40f8-8f48-5cacd5202e6e/?utm_source=claude_desktop> (abstract).
- Koedinger, K. R. and colleagues (2023). An astonishing regularity in student learning rate. *PNAS*.
  <https://consensus.app/papers/details/w:162e964f-f904-4e3c-9688-a4941ecff03d/?utm_source=claude_desktop> (abstract).
- Linacre, J. M. (1994). Sample size and item calibration stability. *Rasch Measurement Transactions* 7(4), 328.
  <https://www.rasch.org/rmt/rmt74m.htm> (table read: 16 to 36 persons, 30 for most purposes, for 1 logit at 95%).
- Beijbom, O. and colleagues (2015). Towards automated annotation of benthic survey images: variability of human
  experts and operational modes of automation. *PLOS ONE* 10(7), e0130312.
  <https://pmc.ncbi.nlm.nih.gov/articles/PMC4496057> (full text read through a fetch summary: common coral genera,
  inter-annotator kappa 58.6 ± 2.9%, intra-annotator 79.4 ± 4.2%).
- Krasne, S., Hillman, J. D., Kellman, P. J., Drake, T. A. (2013). Applying perceptual and adaptive learning
  techniques for teaching introductory histopathology. *Journal of Pathology Informatics*.
  <https://pmc.ncbi.nlm.nih.gov/articles/PMC3908489> (summary only).
- Rimoin, L., Altieri, L., Craft, N., Krasne, S., Kellman, P. J. (2015). Training pattern recognition of skin lesion
  morphology, configuration and distribution. <https://kellmanlab.psych.ucla.edu/files/rimoin_altieri_craft_krasne_kellman_2015.pdf>
  (summary only).
- Austen, G. E., Bindemann, M., Griffiths, R. A., Roberts, D. L. (2016). Species identification by experts and
  non-experts: comparing images from field guides. *Scientific Reports* 6, 33634.
  <https://www.nature.com/articles/srep33634> (summary only).
- iNaturalist (2024). Experiments on the accuracy of iNaturalist observations.
  <https://www.inaturalist.org/blog/90263> (the page refused my fetch; figures from a search summary).
- Bolsinova, M. and colleagues (2025). Keeping Elo alive. *British Journal of Mathematical and Statistical
  Psychology*. <https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12784335/> (as cited by the project; not re-read).

Consensus search results carried this notice, repeated as required: "Upgrade to Consensus Pro to include more data
like study design and key takeaways for every result.: https://consensus.app/pricing/?utm_source=claude_desktop"
