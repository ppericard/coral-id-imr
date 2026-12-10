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
