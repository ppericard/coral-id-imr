# Can the engine alone find a player's level within 20 to 50 answers? (the first-launch level question, 2026-12-11)

**Status: a study (read-only; a follow-up to REE-458, for REE-456).** It changes no code of the app, no sheet tab and no
rule. It informs Pierre's decision on the first-launch level question; it does not take it. Written against
`origin/main` at `60c01694`. No player is named (rule D2).

**Pierre's criterion** (2026-12-11 05:55 Manila, REE-456): «je suis plutôt d'avis de retirer la question du niveau. Si tu
arrives à me montrer que après une vingtaine et peut-être au maximum une cinquantaine de questions grâce au nouveau
moteur, on arrive vraiment à identifier rapidement le niveau réel du joueur et on arrive à s'adapter au niveau réel du
joueur. Moi, c'est le seul critère finalement.» He also asks: «est-ce qu'on propose quand même toujours à un expert de
rapidement ouvrir toutes les unités en jeu … Qu'est-ce qu'on garde finalement, qu'est-ce qu'on enlève … C'est quoi
l'impact de retirer la question du niveau?»

**Labels (rule W11).** [code]: read in the repository at `60c01694`. [simulated]: computed by
[tools/studies/level-question/sim.js](../../tools/studies/level-question/README.md) in the rated world. [log]: REE-458's
figures on the real answer log, re-read, not recomputed. [inferred]: this note's reading. [guess]: labelled where used.

## Summary

1. **Removing the question changes nothing in today's level estimate** [code]. The served state gives the three answers
   one root (REE-458), so the answer only moves the very first question's draw. What it still drives is the rest:
   the basics offer, the first cards' Open all box, the coral mystery tiles, the coral fallback card, the inferred
   answer, IMR membership and the fish names step (section 2).
2. **Pierre's criterion, as simulated, is met for the coral expert only** [simulated]. With no question, the engine's
   error on the expert's level falls within 0.5 logits and stays there from a median of answer 27 on the corals (44
   with the other learner) and 63 on the fish (68.5): the fish expert is just past 50. For the beginner and the
   IMR-course RA it never stays within 0.5 logits in 100 answers, on either subject.
3. **The question would not fix that** [simulated]. Today's arm (the truthful answer) and the arm that uses the answer
   at its best (an exact prior) miss the same gate for the same players. The exact prior is worse for the beginners
   (mean error 2.5 instead of 1.4 logits on answers 1–20, corals). What keeps the engine off a beginner's or an RA's
   level here is how fast the simulated learner improves and the spread between the units an RA knows and the others,
   not the start [inferred].
4. **The adaptation is the same with or without the question after answer 20** [simulated]. Used at its best, the
   answer adds at most 0.05 to the share of questions in the aim's band after answer 20 for every player and subject
   but the fish beginner, where it adds 0.07 to 0.08 over answers 21–50 and nothing after 50. Within the first 20
   answers it adds up to 0.075 to 0.125 for the coral RA.
5. **"Open all" for an expert needs an offer, not an estimate** [code, simulated]. The opening's pace caps the
   progressive path at about 7 units by answer 20 and 14 by answer 50. The declared engine rule (R) offered Open all
   to every simulated expert at answer 10 (10 of 10 seeds, both subjects, both learners). It never fired for the coral
   beginner but once for a fish beginner (1 of 10, item learner), and it fired for the coral RA in 8 to 9 seeds of 10,
   which cost that RA 0.2 to 0.3 of its questions in the aim's band. As declared, R is not selective enough.
6. **Recommendation** [inferred; Pierre decides]: remove the level question; keep the IMR question on its own (REE-456
   a); replace the box on the first cards with an engine offer whose rule is tightened and checked before it is
   built; offer the basics once to every new player; one mystery-tile rule for all; the fallback check and the
   inferred answer go (section 6). Pierre's criterion is not demonstrated for beginners and RAs, but the question
   does not meet it for them either: that is a matter for the engine (section 6, last point).

## 1. The declared plan (committed before anything was run; rule L11)

### 1.1 The questions

- **Q1, the level.** With no level question, after how many answers does the engine's estimate of the player's level
  sit within a declared margin of the simulated player's true level, and stay there?
- **Q2, the adaptation.** How much would a truthful answer add, at its best, to the share of questions served in the
  aim's band over answers 1–20, 21–50 and 51–100?
- **Q3, the opening.** With no level question, when are the units open to the player's level? Does a declared rule that
  offers "Open all" from the engine's level reach the expert within 20 or 50 answers, and stay silent for the beginner?
- **Q4, today's check.** How often does today's fallback check (`core/start.js` `startCheck`, at 40 and 60 answers) fire
  for players who answered truthfully?

This is a **mechanics** question in rule L11's sense: what follows from the rules alone (the state, the opening, the
draw) for a learner the simulator models. The outcome is failure-sized (20 and 50 answers, Pierre's own numbers), the
answer changes what is built (the question goes or stays; a rule replaces the "Open all" box or not), and the
simulator models the mechanism. It does not model the basics module, the mystery tiles, the names step, the back card
after Open all, how real people learn or what being asked feels like: those parts of the inventory are judged from the
code and the logic only.

### 1.2 The world and the engine

- **The world**: `tools/ratedworld.js` `world` and `playerOf`, unchanged, seeds 1 to 10, photos `normal`, 100 answers
  per run, corals and fish (the rated world has no sea slugs). Learner `count` is the primary; learner `item` is run too,
  and a reading holds only when both agree (rule L11). 10 seeds of 100 answers is far under level 3.
- **The engine is the player state** (`core/ability.js` `stateScore`), the engine live on the corals and the fish since
  #1846. The rated world scores with the Elo; the study passes the state's inputs (`q.st`) by wrapping `core.js`
  `scoreAnswer` in its own process. No file of the app or of the shared tools changes. Once a record is scored by the
  state, every reader in the world's `model.js` (the draw, the aim, `shaky`, the opening) reads the state through
  `abilityOf`, as in the app.
- **The model**: the served model's player side for the subject (`tools/sync/src/statemodel.gs`: the root's process
  noise, the unit's spread and noise); the pooled side **told the world's truth**, as the rated world's `--app truth`
  tells the Elo: one fixed node per question holding its true difficulty, the `d0` the app already passes (the photos'
  mean true difficulty, plus the single-photo offset), sign −1; no photo memory, no time block, no computed guess; the
  readers' scale the identity (`sc` t0 = c, k = 1), so the state's logits are the world's.
- **The root's neutral start**: c_w, the mean over the three profiles of their true mean slate level at the start (the
  mean over the slate of logit(know), the player offset's mean being 0), and the variance s_w², the variance of those
  three plus the world's player spread PI² (0.25). This is the world's population, read the way the served fit reads
  the real one (the pooled mean and the players' spread); it is the study's choice.

### 1.3 The simulated players

`tools/learnprof.js`, as is: **beginner** (answers `new`), **lectureRA** (the IMR-course RA, answers `imr`: knows the
lecture's genera or the circle-1 families a little), **expert** (answers `know`).

### 1.4 The arms

- **Q, today**: the profile's truthful answer. The served priors are equal for the three answers, so the state's root
  starts neutral whatever the answer [code]. The first cards' box "Had the IMR lecture? Open all" shows for `imr` and
  `know` (`quiz.js`: not for `new`): the expert presses it; the lectureRA declines it (**Q**) or presses it (**Qa**, a
  variant). Pressed, it opens what `model.js` `introAll` opens, before the first question.
- **N, no level question**: no answer, no box, no offer: the state and the progressive opening alone. The IMR question
  is kept on its own (REE-456 option a), so the lectureRA has said "IMR" (`imrSaid`) in every arm.
- **R, no level question and a replacement rule**: N plus the rule below; an offered player accepts it (the worst case
  for the rule: a wrong offer is taken).
- **X, exploratory: the question at its best**: Q's answer read as the root's prior with an exact mean, `pr[c]` = [the
  profile's true mean slate level at the start, s_w²], and no box. Today's engine does not do this; X bounds what a
  truthful answer could add to the level if it did.

**The rule of R** (declared now; its numbers are starting values, rule L11): "Open all" is offered once, after a right
answer, from the 10th answer on, when the units it would open (`model.js` `introLeft`) clear the opening's own bar on
average: the mean over them of `model.js` `shaky`'s expected success, 0.25 + 0.75 sig(L − genusDiff(unit)), is at least
`shaky`'s bar, OPEN.P + aimP − PICKD.P, with L the lower one-sided 90% bound of the state's global level (the root's
mean − 1.28 × its standard deviation, on the readers' scale).

### 1.5 The measures, per run

- **The error on the unit asked**, before each answer: err = the state's value for that unit (`scoreAnswer`'s th0) −
  the learner's true logit for an average photo of it (the world's `step` `gap` + the question's `d0`). The truth moves
  with learning, so the error is read answer by answer, never against a final level.
- **n_found**: the smallest answer i ≥ 10 such that the 10-answer rolling mean of |err| is at most **0.5 logits** at every
  answer from i to 100; "> 100" otherwise. 0.5 logits is about 7 to 10 points of chance near the aim [arithmetic], and
  about the gap between two neighbouring answers of the question on the readers' scale (0.5, 0.75).
- **cover**: per window, the share of answers whose true logit lies inside the state's own 90% interval (its value ±
  1.645 × the square root of the root's plus the unit's variance): the estimate "within its own margin".
- **bias**: the mean err per window.
- **band**: per window (1–20, 21–50, 51–100), the share of questions whose true chance of a right answer q lies within
  **0.10** of the aim then (`ratedworld` `zq`, `za`); **tooHard**: the share with q under 0.5.
- **n_open**: expert, the first answer at which 90% or more of the units `introAll` would open at the start are open
  (`introduced`); lectureRA, the first answer at which every slate unit the profile knows (`result().knows`) is open;
  beginner, the units open at answers 20, 50 and 100.
- **offer**: the answer at which R's rule fired, or none.
- **fallback** (Q, Qa): `startCheck` at 40 and 60 answers on the window built as `model.js` `startStep` builds it (dm =
  d0 + fam + cf, 1/k, right, the unit's first answer; the global level after the answer; the slate units open; held when
  the opening hold was on at any answer of the window).

### 1.6 The reading, declared now

Per profile and subject: medians and ranges over the 10 seeds, learner `count`; the `item` learner must give the same
reading, else "the measure cannot tell".

- **Level (arm N)**: n_found ≤ 20 "found within 20"; ≤ 50 "found within 50"; otherwise "not within 50".
- **What the question adds (X − N, paired by seed, band)**: "nothing after 20" when the median difference is at least
  −0.05 on 21–50 and on 51–100; "until 50" when it holds on 51–100 only; "beyond 50" otherwise. Answers 1–20 are
  reported as the cost of the first answers.
- **Opening, expert**: R's n_open ≤ 20 or ≤ 50, beside N's and Q's. **The rule's selectivity**: it fires for the expert
  by answer 20 in at least 9 of the 10 seeds, and for the beginner in none; for the lectureRA it is reported, with its
  band against N's.
- **Pierre's criterion is met** for a profile and a subject when the level is found within 50 (within 20: quickly), the
  question adds nothing after 20 (or after 50), and, for the expert, the units open within 50 with no question asked.
- Q4 is reported as counts.

### 1.7 The real log

No new read. REE-458's figures (#1883, rows 2–15953) are re-read where they bear on Q1 and Q2: how fast the answer's
prior stops mattering on real devices, and how often the fallback fired.

### 1.8 Limits stated in advance

The pooled side is told the truth (no difficulty error, as `--app truth`); the root's start is the world's population,
not the real one; the `count` learner learns from one card, so a beginner's true level on a unit jumps when it opens;
the profiles are assumptions (rule W11); "accepts when offered" and "the lectureRA declines the box" are assumptions;
no sea slugs. The run takes the machine slot (rule W24), once, under rule L11's 40-minute cap.

## 2. What the first-launch answer drives today, and without it [code]

Read at `60c01694`. "The answer" is the record `reefid-sync-<subject>-start` (`core/subjects.js` `startKey`), asked in the
welcome tour (`tour.js`) or on a card before the first quiz question (`quiz.js` `startAskShow`); the corals and the fish
ask it, the sea slugs do not (`SUBJECTS` `start`): **the sea slugs already play with no level question.**

| # | What the answer drives | Where | Without the question, as the code stands | Proposed when the engine alone decides |
| --- | --- | --- | --- | --- |
| 1 | **The starting level.** `CHOICE` p (0, 0.5, 1.25) for the Elo's start (`playerStart`), and the state's root prior `pr[c]` | `core/start.js`, `core/ability.js` `stateRoot`, `statemodel.gs` | The served `pr` already gives the three answers one root (τ² = 0, REE-458). The answer moves only the very first question's draw, before any answer is scored (`playerStart` with p) | Nothing to replace: every player starts at the pooled root, as the default player does (p 0). Old records keep replaying with the prior they had (`core/replay.js` `startPriorAt`, rule D9) |
| 2 | **The basics offered first** (`basics: 1` for `new`) | `quiz.js` `startBasicsOffer` (right after the answer), `tipBasics` (the basics tip's audience) | No first offer; `tipBasics` stays silent (no record). The module stays on Learn | Offer the subject's basics once to every new player, before the first cards, skippable (today's card "Start with Coral basics?", or "Start the quiz"): an offer, not a question; whoever knows the basics skips it. Pierre's choice (player-facing) |
| 3a | **The first cards' "Had the IMR lecture? Open all" box**, shown unless the answer is `new` | `quiz.js` `introShow(…, q.start && (startOf() \|\| {}).c !== 'new')` | With no record the test is true: **the box would show to everyone**, beginners included | The declared rule R (section 1.4): Open all offered once the state is 90% sure the units not yet open would clear the opening's own bar; or keep the box for everyone (it is itself a self-declared question). Section 3 measures R |
| 3b | **My progress's "Open all" button** | `progress.js` (`#openall`, "Had the IMR lecture?") | Unchanged: shown to every player while units are left | Kept |
| 3c | **Which units open first, how fast** | `model.js` `openPick`, `openChance`, `openPace`, `shaky` | Not the answer: the opening reads the ability (the state). The IMR families first, from the IMR answer (`imrSaid`) | Kept; the IMR part moves to the IMR question (row 7) |
| 4 | **The mystery tiles** (E9) | `app.js` `UNITS.coral.mystery: c => c === 'new'`; tree subjects `() => true` | Corals: no record, so **no mystery tiles for anyone** on the corals; fish and sea slugs: for everyone | One rule for every subject, from nothing the player said: the tree subjects' `() => true`. The brief says E9 was decided on 2026-12-10; this study found no record of it in the repository or `docs/ANSWERS.md` (REE-448's study lists E9 as waiting), so the decision's words are not verified here |
| 5 | **The fallback check at 40 and 60 answers and its cards** (corals only: `startFb` false for the fish) | `core/start.js` `startCheck`, `model.js` `startStep`, `startDue`, `quiz.js` `startFbShow` | Goes: no answer to check (`startDue` needs a record). Its "lower" card offered the basics with a silent ease; its "higher" card offered a higher answer | Goes. The state adapts the questions without it (section 3). The "higher" card's purpose ("move faster") becomes rule R; the "lower" card's (the basics) becomes row 2's offer |
| 6 | **The inferred answer at 50** (`CHOICE.ASK`, `startInfer`) | `quiz.js` `startGate` | Goes | Goes. It fed only row 4 (corals: an inferred `new` sees the tiles) and the basics tip |
| 7 | **IMR membership** ("I'm at IMR": the `imr` answer, ever given) | `model.js` `imrOf`, `imrSaid`; `openPick` (IMR-tagged units first), `app.js` `sciOpen` (IMR fish genera from Open Water without the offer), `cnFirst` (IMR names first), `namesAsk` (the names step skipped) | Lost with the level question | **Kept as its own question**, "Are you in IMR's Research Assistant programme?" (REE-456 option a), read by the same `imrSaid` |
| 8 | **The names step** (fish: common, scientific or both) | `app.js` `namesAsk(c)`, `quiz.js` `namesAskShow`, `tour.js` | Asked right after the level answer; without it, no trigger | Asked after the IMR question (or at the first quiz), skipped for an IMR RA as today |
| 9 | **Logs and the admin** | `core/rules.js` selection record `fl`; `model.js` `wholeOffers` `c`; `admin-journey.js` (how the answer was given, the fallback cards); Pierre edits the answer in the admin (REE-456, 2026-12-10) | `fl` empty; the journey shows no answer | `fl` stays empty (logged only, no rules version: rule D5); the admin keeps the IMR answer and the history of old answers |
| 10 | **Rule L10 and the docs** | `docs/rules/learning.md` L10, LEARNING.md "The first-launch question", ARCHITECTURE.md, `docs/spec/cards.md` | — | L10 rewritten (a rule change: Pierre's OK) |

**The opening's pace is a hard ceiling** [code]: `model.js` `openPace` opens at most `OPEN.MAX` = 3 units in any
`OPEN.WIN` = 15 answers, after the `INTRO.START` = 4 first cards. So, whatever the engine knows, the progressive opening
alone has at most about 4 + 3 = 7 units open by answer 20 and 4 + 10 = 14 by answer 50. **No engine, however quick to
find the level, opens an expert's 40 coral genera within 50 answers without an "Open all"** [arithmetic]. Pierre's
question on the expert is therefore a question about the offer, not about the estimate.

## 3. The simulation [simulated]

One run, through the machine slot, on 2026-12-11: 10 seeds × 100 answers for each subject, learner, profile and arm,
within rule L11's cap (27.2 of its 40), not cut. Every figure is in
[results.json](../../tools/studies/level-question/results.json). The world's population: corals, root c −0.49 and
s² 7.30 (sd 2.70), the profiles' true starts −3.89 (beginner), −0.16 (lectureRA), +2.59 (expert); fish, c −0.85 and
s² 7.33, the lectureRA at −1.25. Medians over the 10 seeds; learner `count` first, `item` in brackets where it differs.

### 3.1 The level (Q1)

n_found is the answer from which the engine's error on the unit asked stays within 0.5 logits (section 1.5); "mean
|err|" is that error's mean in each window, in logits.

| Subject | Player | Arm N (no question): n_found [range]; ≤ 20, ≤ 50 of 10 | N: mean \|err\| 1–20 / 21–50 / 51–100 | Q (today): n_found | X (the answer at its best): n_found; mean \|err\| |
| --- | --- | --- | --- | --- | --- |
| Corals | beginner | > 100 [all > 100]; 0, 0 | 1.40 / 1.20 / 1.39 (1.33 / 1.24 / 1.54) | > 100 | > 100; 2.53 / 1.91 / 1.46 |
| Corals | lectureRA | > 100 [all > 100]; 0, 0 | 0.78 / 0.55 / 0.69 (0.79 / 0.65 / 0.66) | > 100 | > 100; 1.27 / 1.16 / 0.69 |
| Corals | expert | **27** [12, > 100]; 4, 6 (**44**; 3, 5) | 0.80 / 0.29 / 0.22 | 38 | 73; 0.75 / 0.31 / 0.35 |
| Fish | beginner | > 100 [all > 100]; 0, 0 | 2.26 / 2.35 / 1.74 (2.11 / 1.60 / 1.62) | > 100 | > 100; 2.88 / 3.17 / 1.64 |
| Fish | lectureRA | > 100 [93, > 100]; 0, 0 | 1.90 / 1.05 / 0.64 (2.01 / 1.02 / 0.81) | > 100 | > 100; 1.49 / 0.77 / 1.18 |
| Fish | expert | **63** [22, > 100]; 0, 3 (**68.5**; 0, 2) | 1.24 / 0.44 / 0.34 | 29 | 72; 0.81 / 0.43 / 0.39 |

- **The expert**: the engine's mean error is under the margin from answers 21–50 on (corals 0.29, fish 0.44), and the
  rolling window stays under it from about answer 27 (corals) or 63 (fish). Between arms the expert's n_found moves a lot
  (Q 38 and 29, R 21.5 and 61, X 73 and 72): its error hovers near the margin, so the arms' differences are within the
  measure's noise [inferred].
- **The beginner**: the engine falls behind a learner who improves: its mean signed error on the unit asked goes from
  −0.32 to −1.03 and −1.27 logits over the three windows (corals, N: it rates the beginner lower and lower than they are). The simulated beginner gains a share of its gap on every answer
  (`count`: 0.12), several logits over a unit's first answers; the state treats the level as nearly fixed (the root's
  process noise 0.000347 per answer, the unit's 0) [inferred]. An exact `new` prior makes it worse (X), because it
  starts the engine at the beginner's level before learning [inferred].
- **The lectureRA**: the error stays around 0.6 to 0.8 logits. The RA knows the lecture's genera (logit +0.2) and not the
  others (−2.2); the unit spread the model allows (0.53 on the corals) shrinks that 2.4-logit difference [inferred].
- **Q against N**: where the player never presses Open all (the beginner and the lectureRA), the two arms' level
  estimates are the same model with the same prior; they differ only by the very first question's draw (p 0.5 or 1.25
  against 0). With the world's wide root (sd 2.7) one early miss can move the root by 2 logits (seed 2, corals
  lectureRA: −2.25 on its second answer under Q), so the seeds' paths part early; X shares Q's first draw and moves with
  it. For those players the gaps between Q and N in the table are that volatility, not the answer [inferred, from the
  traces]. The expert is another case: under Q it calls `introAll('card')` before its first answer, so Q and N also
  differ in the units open for every later question, and so in the evidence the estimate gets. The expert's gaps
  between Q and N (fish: median 29 against 63) mix that opening with the first draw, and this study does not separate
  them [inferred: no arm isolates the opening].

### 3.2 The adaptation (Q2)

The share of questions whose true chance of a right answer is within 0.10 of the aim, per window.

| Subject | Player | N: 1–20 / 21–50 / 51–100 | X − N, paired by seed (count; item) | Q | Qa (the RA presses Open all) |
| --- | --- | --- | --- | --- | --- |
| Corals | beginner | 0.00 / 0.30 / 0.48 | 0.00 / +0.02 / −0.07; 0.00 / 0.00 / −0.05 | as N | – |
| Corals | lectureRA | 0.53 / 0.58 / 0.52 | +0.08 / +0.02 / +0.01; +0.13 / +0.03 / −0.02 | 0.50 / 0.70 / 0.52 | 0.08 / 0.25 / 0.26 |
| Corals | expert | 0.15 / 0.07 / 0.07 | +0.05 / 0.00 / +0.02; +0.05 / 0.00 / +0.04 | 0.23 / 0.12 / 0.12 | – |
| Fish | beginner | 0.15 / 0.37 / 0.49 | 0.00 / +0.07 / −0.04; +0.03 / +0.08 / −0.10 | as N | – |
| Fish | lectureRA | 0.50 / 0.53 / 0.56 | +0.03 / +0.02 / +0.04; +0.03 / +0.03 / +0.02 | 0.50 / 0.62 / 0.51 | 0.20 / 0.35 / 0.42 |
| Fish | expert | 0.18 / 0.03 / 0.04 | 0.00 / +0.02 / +0.01; 0.00 / +0.02 / +0.01 | 0.15 / 0.05 / 0.06 | – |

- Only the lectureRA's band can judge the engine: **the world cannot serve the extremes**. The beginner's questions are
  more likely wrong than right in 60% of answers 1–20 (corals; fish 43%) in every arm, the photos not easy enough for a
  learner who starts at 2% recognition; the expert's are too easy in every arm (none too hard, 3 to 23% in band), the
  world's hardest photos below its level [inferred].
- For the lectureRA, the band is the same with no question as with the answer at its best after answer 20 (within
  0.04), and today's arm Q is no better than N.
- **Pressing "Had the IMR lecture? Open all"** (Qa) costs the simulated IMR-course RA most of its questions in band
  (corals 0.08 / 0.25 / 0.26 against 0.50 / 0.70 / 0.52). The box's words invite exactly that player [inferred; that the
  RA presses it is an assumption].

### 3.3 The opening (Q3)

| Subject | Player | N: units open at 20 / 50 / 100 | R: offer fired (by 20), median answer | R: n_open | Q: n_open |
| --- | --- | --- | --- | --- | --- |
| Corals (40) | expert | 6 / 12 / 22 | 10 of 10 (10), at 10 | **10** | 0 (the box) |
| Corals | lectureRA | 6 / 10.5 / 19.5 | 8 of 10 (5), at 16 (item 9, 6, at 12) | 21 (item 13.5) | > 100 |
| Corals | beginner | 5 / 8 / 9.5 | 0 of 10 (both learners) | – | – |
| Fish (28 open with Open all) | expert | 6 / 12 / 22 | 10 of 10 (10), at 10 | **10** | 0 (the box) |
| Fish | lectureRA | 5 / 9.5 / 16.5 | 5 of 10 (0), at 45 (item 7, 0, at 67) | 88.5 (item 76.5) | > 100 |
| Fish | beginner | 5 / 8 / 9.5 | 0 of 10 (item: **1 of 10**, at 16) | – | – |

- With no offer (N) the expert has 6 units open at answer 20 and 12 at 50, the opening's ceiling (section 2).
- R reaches every expert at answer 10. Its band after the offer is the expert's of the other arms (section 3.2).
- R's false offers: one fish beginner (item learner), and the coral RA in most seeds, at a cost of 0.2 to 0.3 of its
  questions in band (R 0.25 / 0.32 / 0.39 against N 0.53 / 0.58 / 0.52). The fish RA's late offers cost nothing
  measurable (0.50 / 0.50 / 0.54).

### 3.4 Today's fallback check (Q4)

`startCheck` at 40 and 60 answers, arm Q: the coral lectureRA `lo` in 8 and 7 seeds of 10 (item 7, 7), the coral
expert `lo` in 2 of 10, the beginner never; `hi` never. Fish (no card): the RA `lo` in 5 of 10, the expert in 3. The
check's bands are on the app's readers' scale, which this world does not share, so these counts say little about real
players [inferred]; on the real log the coral check never said `lo` (REE-458, section 4).

### 3.5 The declared reading (section 1.6)

| Subject | Player | Level (N) | What the question adds (intended reading; section 7) | Opening | Criterion |
| --- | --- | --- | --- | --- | --- |
| Corals | beginner | not within 50 | nothing after 20 | – | not met |
| Corals | lectureRA | not within 50 | nothing after 20 | R fires in 8–9 of 10 | not met |
| Corals | expert | **within 50** (both learners) | nothing after 20 | R at 10 | **met** |
| Fish | beginner | not within 50 | until 50 (+0.07, +0.08 on 21–50) | R fires once (item) | not met |
| Fish | lectureRA | not within 50 | nothing after 20 | R fires late in 5–7 of 10 | not met |
| Fish | expert | not within 50 (63, 68.5) | nothing after 20 | R at 10 | not met (level just past 50) |

Both learners agree on every class. R's selectivity misses its declared target (the beginner "in none": one fish
beginner of 10 with the item learner).

## 4. The real log [log]

REE-458 (#1883; Answers rows 2–15953) bears on Q1 and Q2 from the other side: it cannot see a true level, but it shows
how long the start matters on real devices. Started from the answer's prior instead of the neutral one, the state's
predictions differ by more than 5 points for a median of 0 answers on the corals (7 devices, at most 11) and 13 on the
fish (3 devices, 5 to 19); even `new` against `know` settle within 5 points after a median of 21 coral answers (14 to
53) and 11 fish answers (2 to 14). After answer 20 the declared prior brings little (corals +0.009 nats per answer, 5 of
6 devices; fish 0.000). Within answers 1–20 it helped the two fish beginners (+0.067, +0.068) and cost a strong fish
player who answered "IMR course" (−0.053). The coral fallback check never said `lo`; its two `hi` came on subjects with
no card. **Both sources point the same way** [inferred]: the start stops mattering within about 20 answers, and its one
visible gain is a fish beginner's first questions, which the simulation also shows (+0.07 to +0.08 in band on 21–50).

## 5. What it cannot tell

- How real people learn, hesitate or feel being asked (rule L11): the beginner's and the RA's misses in section 3.1
  rest on the simulator's learning speed and on the profiles, both assumptions (rule W11).
- The difficulty estimates: the pooled side was told the truth. With real estimates the errors would be larger.
- The world's population and its wide root (sd 2.7, the served one 1.1 to 1.2) are the study's choices; a narrower
  root would make the first answers move the estimate less.
- The extremes' band (section 3.2): the world has no photo easy enough for its beginner nor hard enough for its expert.
- The sea slugs (no rated world); they already play with no level question.
- Whether a player presses an offer.

## 6. What to keep, remove and replace [inferred; Pierre decides]

**Remove**
- The level question, on the corals and the fish (`CHOICE`, the tour's step, `startAskShow`): today it moves only the
  first question's draw (section 2, row 1), and used at its best it would add at most 0.05 of questions in band after
  answer 20, 0.07 to 0.08 for a fish beginner until answer 50 (sections 3.2, 4).
- The fallback check and its cards at 40 and 60 answers (corals): there is no answer to check; the state adapts the
  questions without it.
- The inferred answer at 50 (`startInfer`).
- The first-launch priors (`pr`, `playerStart`'s p): every player starts at the pooled root.

**Keep**
- The IMR question on its own, "Are you in IMR's Research Assistant programme?" (REE-456 option a): IMR-tagged units
  first, the IMR fish genera, the IMR names, the names step skipped.
- My progress's "Open all" button; the progressive opening; the state.
- Old records replay with the prior they had (rule D9).

**Replace**
- **The first cards' box** (shown today unless `new`; with no record it would show to everyone): with an engine offer of
  Open all. The declared rule R reaches every simulated expert at answer 10, but fires for most coral IMR-course RAs at a
  real cost, so it must be tightened and checked before it is built. Candidates, untested [guess]: the bound on each
  unit left rather than their mean; a 95% bound; a lower bound on the unit's own expected success above the aim rather
  than above `shaky`'s bar. Until then, My progress's button stays the expert's way. The box's own words ("Had the IMR
  lecture?") invite the player for whom opening everything costs most (section 3.2, Qa).
- **The basics offered first** (today for `new`): offered once to every new player of a subject that has them, before
  the first cards, skippable. An offer, not a question: whoever knows the basics skips it.
- **The mystery tiles** (corals: `new` only): one rule for every subject, the fish's (everyone), as E9 asks to settle.
- **The names step** (fish): after the IMR question, skipped for an IMR RA as today.
- **Rule L10** rewritten, and LEARNING.md's "The first-launch question".

**Pierre's criterion, and what to do about it.** The simulation shows the engine finds a coral expert's level within
about 30 to 45 answers and a fish expert's within about 60 to 70; it never finds the simulated beginner's or IMR-course
RA's within 0.5 logits in 100 answers, and the question would not change that (section 3.1). So the criterion is not
demonstrated for beginners and RAs, but keeping the question does not meet it either: the question's removal costs
nothing the measures can see after answer 20. Whether the engine follows a player who learns fast, and a player whose
units differ widely, is a question about the state (its root's process noise, the unit spread), to be judged on the
real log (rule L12) before any simulation (rule L11) [inferred].

## 7. Deviations from the plan

- **The sign of "what the question adds" was declared the wrong way round** (section 1.6). The plan reads "nothing after
  20 when the median difference X − N is at least −0.05"; the intent, as the measure's name says, was "at most +0.05"
  (the question at its best adds no more than 5 points). Section 3.5 uses the intended reading. Read literally, the
  plan's rule classes the coral beginner (`count`) and the fish beginner (`item`) "beyond 50", because there the answer
  at its best does worse than no answer after answer 50 (−0.07, −0.10); `results.json` keeps the literal readings.
- **Before the run**, after the plan's commit: a debug pass (1 seed, 30 answers, corals) and one traced run, to check
  the plumbing; the script gained an optional per-answer trace. After the run, two traces (seed 2, coral lectureRA,
  arms Q and N) to explain section 3.1's last point. Nothing in the plan changed.
- `results.json` is a compact copy of the run's output: each cell's summary, the readings and each run's key figures.
