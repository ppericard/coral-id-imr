# Learning rules

Pierre's standing rules on the learning logic. The model, its research, every constant and its measurements live in
[LEARNING.md](../LEARNING.md): **change a learning constant only with its reason there.** Spec:
[spec/model.md](../spec/model.md). The index of every rule is in [README.md](README.md#the-index).

### L1

**Time between sessions never decays progress, mastery or ability** (no spaced-repetition days, no decay, no
"refresh"). The app is a practical tool, not a retention or daily-habit app (no streaks, lessons, Duolingo-style units):
someone should be able to master everything in a few hours. Progress (the domain-score bar `s.ds`; `s.pg` before rules
version 9), mastery (`s.mx`) and the Elo ability (`s.th`) move only with answers (and how fast a right one came): the
bar's drift, which lets old answers fade, is taken per own answer on the genus, never per day.
- **The seconds taken to answer are another matter**: they are evidence about that answer and may weigh how much it
  moves the ability (a right answer given fast proves more than one given slowly: `core.js` `rtWeight`, LEARNING.md
  "Response time"); never a decay, never a penalty for being slow on its own.
- **First exception, time to plan the comeback after a break**: the time since the last answers decides the questions
  after a break (a new visit after 30 minutes without an answer opens no unit in its first 10 answers; the FSRS
  forgetting curve plans a comeback on units answered right; `model.js` "Comeback after a break", LEARNING.md).
- **Second exception, photo memory**: the time since a photo was last shown may set how much a new answer on that same
  photo is expected to be helped by memory of that exact photo (a photo seen a minute ago proves less than one seen a
  month ago); it never decays progress, mastery or ability, and never delays or gates a question.

*Why:* the app is for learning fast, in hours or days, not for bringing players back every day; time matters only to
plan a comeback and to tell memory of one photo from knowledge of the unit, and the seconds of an answer are evidence,
not time between sessions. *Source:* Pierre, by 2026-11-01; comeback, 2026-11-02; seconds, 2026-11-04; subject-neutral
wording, 2026-11-06; photo memory, 2026-11-09 (Q317).

### L2

**A wrong answer counts against both units, in the progress, not in the ability.** (Unit: see
[README.md](README.md#words-the-rules-use).) Naming B on a photo of A is a miss on A everywhere (ability,
progress). For B it is a false alarm, not a failure to recognise a photo of B: it counts against **B's progress bar**
(and B's recent results and runs, so B cannot be learned on that run), and the A / B confusion is kept **on the pair**
(the player's own mix-ups bring the pair back as traps, duels and "Again: A or B?"; the pooled confusions pick the
traps, rule L7). It does **not** move **B's ability (Elo)**: standard Elo learner models update only the item asked
(Pelánek et al. 2017), and on the real answers a false alarm on B did not make the next B photo harder
(docs/LEARNING.md "The genus wrongly given in the Elo").
A false alarm needs the player to have given B's name: a tap on a photo, a choice between "same" and "different", or
any answer that names nothing is never a false alarm on any unit, in every format, present and future (a clarification
of the rule as written, not a new rule; the [2026-11-27 Find the X decision](../decisions/2026-11-27-find-the-x-wrong-tap.md)
corrected a misapplication of it).
**In the domain-score bar** (rules version 9) the false alarm counts through signal detection theory, not as a miss on
B's own photos: B's bar is its domain score from B's own photos less B's false-alarm rate (the times B was named for
another unit's photo over the questions where B could have been named), the two-high-threshold corrected recognition
Pr = H − FA (Snodgrass & Corwin 1988; Green & Swets 1966; Macmillan & Creelman 2005). The ability is untouched.
*Why:* keeping the false alarm in B's progress keeps the bar from over-claiming a unit the player keeps naming wrongly;
keeping it out of B's ability keeps strong players from being under-rated (one wrong pick used to cost about three
right answers). As a full miss in the domain-score bar it took units a player knows well to 0 ("0 means you know
nothing, and that's not true", Pierre); as a false-alarm rate it keeps the over-claim in check (simulated, +3 points at
most on the path) without that.
*Source:* Pierre, by 2026-11-01; ability, 2026-11-03; wording clarified and made subject-neutral, 2026-11-06; the bar's
signal detection correction, 2026-11-06 (Q163, Q174); the clarification on answers that name nothing, Pierre,
2026-12-01 15:47 Manila: «A ton avis? Est-ce que mon ok doit s'appliquer comme une exception ou comme un
fonctionnement général?» and the integrator's answer: general, by L2's own definition (integrator's call: applying an
existing rule, AGENTS.md "The rules").

### L3

**Difficulty is adaptive and continuous; no manual Easy/Medium/Hard selector.** Per-unit player ability vs photo
difficulty on one Elo scale (Pelánek 2016), ~80% target success, guaranteed variety and new photos, more single-view
questions as the level rises (details in ARCHITECTURE.md). **Photo exposure** (Q187-Q190): a colony (fish: an
observation) counts as seen whatever view or photo of it was shown; 30% of the questions on a unit the player holds
explore, drawing a colony never seen at the difficulty aimed for; a beginner's multi-view question weighs a colony by its
share of the views (corals only: fish have one view); corals: up to 40 colonies per genus in the Colony view (fish: no
cap). **Every account counts everywhere**, Pierre's included: the
admin has no filter on his own answers or "test" accounts; the leaderboard's "hidden" changes only the public
leaderboard. Corals: starred genera are always included in Practice. The normal quiz is never split by a course group
or a book's shape group; only the custom quiz picks groups.
*Why:* Pierre's account is a real player's; players went round a unit's photos fast. *Source:* Pierre, by 2026-11-01;
every account, 2026-11-04; subject-neutral wording, groups for every subject, 2026-11-06 (Q168); photo exposure,
2026-11-06 (Q187-Q190; fish too, 15:36).

### L4

**One progression path for every game**: the photo quiz is the path that opens units (a level opens in a group of at
least 4 close units; no question before; for corals the ★ rule L5, Open all); every other game or mode (the Duel tab, Memory, the custom quiz, any future game) draws only from
the units the player has unlocked, `model.js` `unlocked()`, the one source of truth, and never opens a unit (no card
from a game). **Another mode's answers may count as evidence on a locked unit (live, the placement test), never opening it; the unit keeps
them when the path opens it** (Pierre, 2026-11-18: live answers "count without unlocking", "ok"). A new game uses `unlocked()` too; the Tools' games through `proto/lab.js` `labPlay()` (the reference tools
keep every unit; wrong choices may name any unit, as the quiz's). LEARNING.md "One progression path for every game",
"A level opens in a group".
*Why:* one path for every game and mode, present and future, with no exception; a unit asked among units never opened
is just too easy. *Source:* Pierre, 2026-11-04; subject-neutral wording, 2026-11-06; evidence on a locked unit,
2026-11-18; a level in a group of at least 4, 2026-11-20 (#1331).

### L5

**Corals: starred genera (Duncanopsammia, Alveopora, Merulina, Cyphastrea, Halomitra) are on the slate *because* they look like
surveyed genera: never show them as a separate "not covered" group.** `shownGroup()` places them in the lecture group of
their look-alikes on the card (display only). On the path a starred genus opens only after the surveyed genera its card
compares it to have been met; the references come from the data (`core.js` `starRefs`), never a list in code; Open all
still opens everything at once. Every game follows that one path (rule L4), so this holds in the Duel tab, Memory and
the custom quiz too.
*Why:* a beginner met *Duncanopsammia*, whose card compares it to *Turbinaria*, before *Turbinaria*. *Source:* Pierre, 2026-11-03;
subject-neutral wording, 2026-11-06.

### L6

**No unit-specific code: rule S1** (shared and modular by default; an exception is declared and named in one place).
**Corals: Millepora counts as a slate genus; the other common off-slate genera are opt-in bonus genera, counted in the
global progress on one scale.** *Millepora* is a slate genus for everything in the games and the progress (`BENTHIC`), with a warning on its
first card and its sheet that it is not a hard coral nor on the IMR coral list, but on the IMR benthic slate. The bonus
genera (`BONUS`: Isopora, Leptoseris, Heliopora, Sandalolitha, Pleuractis) are offered once by a card when the player
has met every slate genus (Add them / Not now; never in the first 10 answers of a visit or during a comeback, rule L1),
and ⚙ Bonus genera On / Off any time (`Q.bon`); once on they open one at a time like slate genera (no threshold, no
weight cap of their own); their ID tips come from the book (labelled so), their
game photos (Millepora's too) are Research Grade iNat (or Pierre's) only. **They count in the global progress: one
scale of every game genus** (`gameOf`: the slate, Millepora and the bonus genera, 45 genera today; `app.js` `UNITS`
`scale`) for every coral player, opted in or not: the header, My progress's ring, the achievements, the leaderboard and
the admin's Progress. **Today's % over the slate alone stays as a separate "IMR slate" score** (`UNITS` `slateName`),
under the player's name on My progress. Details: ARCHITECTURE.md "Bonus genera". The
game genera (slate + Millepora + bonus) and the Key-only ones (the other `data.json` `x` genera) are defined once,
`core.js` `BENTHIC`, `BONUS`, `slateOf()`, `gameOf()` (Python: `tools/genera.py`): use them, never
`n === 'Millepora'` or a `!DATA.gen[n].x` filter for "game genus". In the admin the game genera come first (Candidates,
Game coverage); Key-only genera get no Corallites candidates and a cap of `CAP.sheet` (6) colonies per view.
*Why:* Millepora is very common at Dauin and in ReefCloud photos. *Source:* Pierre, 2026-11-01, changed 2026-11-02; no
genus-specific case, 2026-11-03; subject-neutral wording, and no unit-specific code for every subject, 2026-11-06
(Q169); its first line merged into rule S1, 2026-11-19; the bonus genera counted, 2026-11-20 (Reports: «Les genres
bonus dans les coraux devraient définitivement compter dans le progres global») and 2026-11-21 05:40 (Q445 A: «une
seule échelle de 45 genres, oui, et du coup le pourcentage actuel gardé comme score ardoise IMR»), replacing "they never
count in the progress".

### L7

**Answer choices get harder gradually.** In the photo quiz the wrong choices for a unit start easy (corals: genera
sharing no IMR growth form with it; fish: units from another shape group of the book), and its look-alikes come in one
by one, and soon (one after the first right answer, all three after about 5: look-alikes are one of the ways units are
learned), as the player's Elo ability on that unit rises (`FORMAT`, `trapsFor()`, `distractors()` in `app.js`). Duels
stay look-alike pairs by design. Official look-alikes (corals: IMR / the book; fish: Pierre's declared look-alike
groups in `fish.json`: Butterflyfishes ↔ Angelfishes; Snappers ↔ Coral Breams ↔ Emperors; Parrotfishes ↔ some Wrasses;
Soldierfishes ↔ Squirrelfishes ↔ Cardinalfishes; Triggerfishes ↔ Filefishes) only *seed* the confusions: real player
answers then decide which units get confused (confusion scores), pooled over every player first, then each player's own
mix-ups weigh in as their answers on the pair build up (personal path, `pairConf`; performance only, never time). A unit
never answered starts from the player's global level (`playerStart`, `core.js`: an Elo over all their answers, shrunk
while they are few), so a strong player gets traps and harder photos on a new unit from its first question; "Learned" is
still earned unit by unit.
*Why:* the start must be simple; traps come little by little. *Source:* Pierre, 2026-11-01; subject-neutral wording,
and fish's easy choices and seed look-alikes, 2026-11-06 (Q170).

### L8

**Achievements reward learning, never time spent or days played**: unlocked by learning milestones (quarters of the way
to learned, units learned, progress, runs of right answers, duels, corallites for corals, hard photos, Elo), never by
time spent or days played; spread out so the first come within a few dozen questions (`core.js` `ACH`; check a new one's
timing with the real game before adding it).
- **Answer speed is not "time spent."** A speed challenge or a speed game mode is allowed. A speed format is treated
  apart: in the difficulty computation, and in what is concluded from its answers (kept apart from the response-time
  signal of rule L1, REE-16).
*Why:* the rule is there to avoid a Duolingo-style game that rewards people for coming back, not to forbid asking
for quick answers.
*Source:* Pierre, 2026-11-01; subject-neutral wording, 2026-11-06; answer speed, 2026-12-01 19:58 (REE-147): «Cette
règle, elle était là pour éviter […] une situation à la Duolingo où on cherche à faire à valoriser le fait que les gens
reviennent. […] pour l'instant, il faut qu'effectivement, on puisse reformuler la question, la règle, et permettre ce
genre de défi basé sur la vitesse. En sachant que, comme ce sont des défis basés sur la vitesse, et des modes de jeu
basés sur la vitesse, ils doivent forcément être traités de manière un petit peu différente, notamment sur les calculs,
la calcul difficulté, et puis surtout sur ce qu'on en tire comme conclusion derrière.»

### L9

**Learned = the silent mastery exam.** A unit fills up to 95% with its progress, the share of all its possible photos the
player would name alone and typed, from their own answers on that unit only (the posterior expected domain score;
LEARNING.md "The domain-score bar"; a unit never answered is at 0, a miss never raises it); its exam opens at 85%,
once the unit has been asked beside each of its look-alikes (pair coverage, Q129);
learned (100%) takes
5 exam questions slipped unannounced into the photo quiz, several answers apart, each as hard as the game gets (one
photo alone, never seen, look-alike traps), all right, at least 2 of them typed from memory (typed questions come in
progressively as the level on a unit rises (its bar, and its own ability in the trial of REE-381), never as an on/off
mode; `model.js` `TYPED`, `TYPED_TRIAL`). Any miss on the unit, or
giving it as the answer for another one, restarts it. The exam passes only once each variant group of the unit (its
juveniles; its sexes and colour phases), once released, has had a right answer (`model.js` `varLeft`; LEARNING.md
"Juveniles and colour phases on their unit's mastery"). No milestone that a player can pass by luck or in a few
questions.
*Source:* Pierre, 2026-11-01; progress weights, 2026-11-02; typed, 2026-11-03; subject-neutral wording, 2026-11-06;
the domain-score bar, 2026-11-06 (Q127, Q128, Q135; the exam's entry at 85% and the keep rule are open choices); each
variant group right, 2026-11-17 (Q391 b; this wording approved 17:40 Manila); typed from the unit's own ability too, as
an automatic, reversible trial, 2026-12-01 19:58 («je suis d'accord avec un essai automatique réversible», REE-381).

### L10

**The first-launch question is the IMR membership question, never a level question and never a path.** "Are you in
IMR's Research Assistant programme?" (yes or no) is a forced choice on the welcome card, or on a card before the quiz,
asked once per subject with IMR content (`core.js` `MEMBER`, `SUBJECTS` `start` `member`); yes is read as IMR membership (`model.js`
`imrSaid`). Nothing asks how well the player knows the subject: the engine finds the level from the answers, with no
fallback check and no inferred answer, and every player starts at the same place (a yes keeps the `imr` answer's start
prior). What the level answer used to drive is replaced by offers and one rule for everyone: the subject's basics module
offered to every new player before the first cards, with a skip button; one rule for the mystery tiles; the first cards'
Open all box shown to everyone; the fish names step asked when a family first reaches Advanced. An answer to the former
level question stays in its record and is read as before (rule D9). A new variable here is checked like any engine
change (rule L11). **Each subject asks its own** (the record is `startKey`); never a subject named in the code that asks it.
*Source:* Pierre, 2026-11-03; each subject, 2026-11-04; the level question removed with these replacements, 2026-12-11
09:23 Manila («ok», REE-475, to «On retire la question de niveau dès maintenant, avec ces remplacements, sans attendre
REE-474 ?»); the basics offer with a skip button, 2026-12-11 09:11 and 09:23 («parfait!»).

### L11

**The simplest algorithm that works.** Don't add a variable, a special case or a hard-coded ramp to patch a problem:
first rethink the rule or recalibrate the existing settings (example: the opening of units became a slope on `OPEN.K`
instead of new duel/opening knobs, LEARNING.md).

**What a simulation decides, and what it does not.** The simulated learner is our own model, not fitted to real
players. A simulation decides on the mechanics of the rules (what follows from the rules alone), on bugs and extreme
cases, and on the equivalence of two implementations of one rule. It does not decide on a value (a starting value is
the logic's or Pierre's choice, labelled so, until the real log can judge), nor on how real people learn, hesitate,
forget or stay motivated, nor on a signal the simulator does not model, nor on a difference inside its own
uncertainty. Then the logic of the feature, the real
answer log (rule L12) and use by real players, when the change can be reverted, decide.

**Checks follow the question, not the size of the change.** The PR names its question in one line:

- **Regression** (does everything else still work?): every engine change keeps the unit tests and the CI smokes
  (`profiles` and answer cost included); a refactor or a speed-up gives the same output on the same seed; a decided
  change shows no failure (a page error, a freeze, a unit that never opens, a level that never comes). No primary, no
  margins, nothing for Pierre unless a failure shows.
- **Mechanics** (what follows from the rules alone?): a simulation only when all hold, and the PR says so. The question
  follows from the rules, not from how people learn. The simulator models the mechanism (else the PR says "the
  simulator cannot see this" and skips). The answer would change what is built (a choice between designs, a fallback,
  a bug), not confirm a rule already decided. The outcome is failure-sized: a coarse threshold a player would notice
  (twice later, never, stuck, a cliff), declared before running, not a point of score. The conclusion holds with both
  learners (item and count) or both photo distributions. A few seeds and one look are enough.
- **Effect** (does it help real players learn?): no simulation decides it. The logic of the feature and Pierre's
  decision come first; then the real log (rule L12) and use by real players, when the change can be reverted. A
  simulation of an effect may run as exploration, labelled so, never as a gate and never sent to Pierre as a breach.
- **Value** (which constant?): the real log when it holds enough answers; before that, the logic or Pierre's choice,
  labelled a starting value.

**While the real log cannot judge yet** (a new subject, a rare situation, a signal not logged before): build on the
logic and Pierre's decision; keep it reversible (one constant or switch that turns it off, no rules version where rule
D5 allows); say in one line in the PR the expected direction and cost, from the arithmetic; make sure what the later
check needs is logged; open a Data issue with its gate and the reading declared in advance. The integrator proposes the
gate in the issue; when it proposes none, about 1,500 answers from at least 5 players with at least 100 each (REE-304's
form). At the gate, read the real log, and simulate only if that then helps.

**What goes to Pierre**: a failure-sized mechanics result, a real-log reading against the change, or a cost the PR's
own arithmetic says players will feel. A guardrail result at a finer margin is reported in the PR, not asked.

**Every check has a hard cap of 40 minutes of compute; when the agent reaches it, it stops and returns what it has.**
**Level 3 (LEARNING.md's largest run: more than 20 seeds, or more than 10,000 answers in the rated world) never runs
on this machine**: only with Pierre's explicit go, on GitHub runners, with its duration announced first. An unclear
result is reported as "the measure cannot tell", never escalated automatically.

**A mechanics run that needs a measure** is rare, and its statistics stay valid (method, worlds, profiles, margins and
commands: LEARNING.md "Validating a learning change"; [the statistics study](../reviews/2026-11-05-stats-methods-study.md)
§0, §3.2, §4, §6.7). It runs only the worlds the change touches, at least LEARNING.md's level-2 length, with the
fewest seeds first; more only when a result lands near a margin, by the rule declared before running, then "the measure
cannot tell". Before running, declare one primary measure, its world, its checkpoint and its direction, and any cost
the change is expected to bring; the primary is tested pooled over the profiles with a stratified sign-flip test, then
per profile under Holm. A guardrail is held when its one-sided 90% bound stays inside the margin; a breach goes to
Pierre only when it is failure-sized, otherwise it is reported in the PR. Anything else is labelled exploratory,
uncorrected. **Real data** (rule L12): inference per player, never per answer.

**Multifactor analyses** (several factors or interactions at once, e.g. profile × parameter × seed; the admin's
Analyses) get the method suited to the design, found before running (e.g. a factorial design with a mixed-effects
model, seeds or players as random effects, interactions in the model rather than many pairwise tests; study §6); state
the model and its assumptions in the PR and check them. They are rare: taking the time is expected.

*Why:* every added part or variable makes the model harder to calibrate.
*Source:* Pierre, 2026-11-02; seeds, 2026-11-03; tiers and statistics, 2026-11-05; subject-neutral wording, 2026-11-06;
levels by possible effect, the rated world beside the app world, 2026-11-08; the 40-minute cap, level 2's worlds, level 3 off this machine, 2026-11-18, Q405
("6h de calcul ne devrait JAMAIS arriver", 11-17); this rule over LEARNING.md and the tools on level 2's worlds, the cap
and level 3's go, and level 3's tests, LEARNING.md's level-2 length the minimum, 2026-11-19 (Q415).
What a simulation decides: Pierre, 2026-11-21 13:25 («il faut pas non plus l'inverser complètement et le transformer
plus qu'en garde-fou»); 2026-11-23 16:40 Manila («ça me parait raisonnable comme compromis. Ok pour implémenter cette
proposition», REE-71; scope: [reviews/2026-11-21-simulation-scope.md](../reviews/2026-11-21-simulation-scope.md)).
Checks follow the question, not the size of the change: Pierre, 2026-11-26 11:51
([decision](../decisions/2026-11-26-checks-follow-the-question.md), which supersedes the levels of 2026-11-08 and
Q188 for effects and values).

### L12

**Check algorithm changes against the real players.** Any change to the learning algorithm (Elo, progress, draw,
opening, difficulty, typed questions…) is checked on the real answer log where it holds the answers to judge it (players
as the unit); where it does not, the PR says so and a Data issue carries the check to its gate (rule L11). The check is a
read-only replay of the sheet's Answers tab, or a saved extract kept outside the repo: the change must not move the
app's estimates away from what players really do, and should bring them closer (next-answer log-loss and calibration,
Expected against actual, overall and by level band and question format). Where a replay cannot judge a change (a
different draw asks other questions), say what was measured instead. The PR shows the table; LEARNING.md keeps it.
Any agent reads the real log through the Google Sheets connector ("Data access" in AGENTS.md; no GitHub Action needed),
for every change to the estimates and **routinely** while the app moves fast and players play every day. **A player's
level is their global level (Elo) and their progress, never their success rate**, which the engine holds near its aim
for every player (docs/LEARNING.md "What each number measures"); the Elo settles only after many answers (shown from
200), so say what a level rests on. Compare players with right − expected.
*Why:* the real log caught many problems in these last days; two agents read a 75-83% success rate as "mid-level
players" (2026-11-12). *Source:* Pierre, 2026-11-03; connector and routine, 2026-11-05; the level, 2026-11-12; the
subject's default profiles, 2026-11-19 (Q415); without learnsim for every change, 2026-11-26 11:51
([decision](../decisions/2026-11-26-checks-follow-the-question.md)).

### L13

**Compute once, not on every phone**: what can be computed once (in the sync sheet's stats, or in `data.json` at build
time) and served to the app is preferred over recomputing it on each phone or in each admin session.
*Source:* Pierre, 2026-11-02.

### L14

**Visual recognition and fast side-by-side comparison beat theory.** The 5-question observation routine is only for the
very first contact. Corals: in the field people recognise genera by overall look; on photos they use the field-guide
book (in the app, the Coral ID Key, which follows it): growth form first, then a quick visual comparison of the
candidates. Quiz feedback shows corallite traits and lecture cues, never growth form as the reason.
*Source:* Pierre, by 2026-11-01; subject-neutral wording, 2026-11-06.

### L15

**Short-term goal: ID on ideal photos, or on dives with time to look closely.** ReefCloud point drills,
realistic/degraded images, RealityScan and Metashape material are medium term (ROADMAP "Parked").
*Source:* Pierre, by 2026-11-01.
