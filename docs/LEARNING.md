# Learning model: research and choices

How the app decides what to ask, how hard, and when a genus counts as learned; and how the shared statistics rate the
photos. Each choice says where it comes from: published work, Pierre's decisions, or our own measurements (the
three-player simulation, `tests/profiles.smoke.js`). Keep this file in step with the code: a constant changed here is
changed there, with the reason.

Code: `model.js` (the player's own model, in the browser; `app.js` before 2026-11-02), `core.js` (shared helpers, also run by the admin), the sync
sheet script `tools/sync/Code.gs` (statistics pooled over every player, `stats_`). ARCHITECTURE.md describes the code;
this file explains why it works that way.

## What each number measures (read this first)

What each figure of the game and of the answer log says, and what it never says. Any analysis of players (rule L12)
starts from here, before it reads a success rate as a level.

- **Success rate** (right %, over any window): **not a level.** The engine holds it near its aim on purpose: each
  question's format and photo are chosen so its expected success hits the aim (the difficulty controller, "One
  difficulty controller" below), and the aim follows the global level, 85% up to a level of 0.5, 75% from 1.5
  (`core.js` `AIM`, `aimOf`; `TARGET_P` 0.8 the reference; "Beginners and experts"). A beginner and an expert both sit
  around 75-85%, the expert slightly **lower** by design. A success rate far from the aim says the questions are not
  as hard as the model thinks for this player right now (new units, a break, a look-alike family), never who is weak
  or strong.
- **Expected success** (`e` per answer, the answer log's Expected): the model's chance that this answer is right,
  from the genus ability, the photo's difficulty, the format and the mix-ups. **Right − expected** (the surprise,
  overall or over a window) is the figure that compares players and moments: below 0, the model is too optimistic.
- **The player's level**: the **global level** `P['~level'].th` (an Elo on the photo-difficulty scale, 0 = an average
  photo; shown as 1000 + 200 × th once `ELO_MIN` = 200 answers are in: "Ability per genus (Elo) and the global level").
  The sheet keeps its own chain `R` (the admin's level, the photo ratings' player term). Read a player's level from
  the global level **at that moment** (the log's answers replayed, as `tools/learnsim.js` and the full replay do),
  and from their **progress**, never from their success rate. **The Elo is not settled before many answers**: the game
  shows it only from `ELO_MIN` = 200 answers, and a level read earlier (or on a player back from a break, or right after
  many new units) is a rough guess: say how many answers it rests on, and lean on progress there. A rule keyed on the
  level (a threshold) must say what it does before the level is settled.
- **Ability per unit** (`P[genus].th`): the same Elo, per genus or family; a unit never answered starts from the
  global level (`playerStart`).
- **Progress**: per unit, the domain-score bar (the share of all its photos the player would name, one photo alone,
  from their own answers on it: "The domain-score bar"); the subject's % and score from the bars; units met and
  opened. With the global level, the only measure of how far a player has come.
- **Difficulty of a photo**: its rating in the sheet's photo Elo (`stats_`, pooled over every player), around its
  genus offset `gd` (**one genus difficulty**: "One genus difficulty"); a question's difficulty adds the photo memory,
  the mix-ups term and the format's offset. The success of one player on a photo says little about its
  difficulty alone: it depends on that player's level.
- **Shaky** (a unit holding new openings): its expected success on a typical photo of it is under `OPEN.P` (0.6),
  moved with the aim ("One opening rule"). It reads the ability and the genus offset, not the success rate. From 200
  answers (`OPEN.STUCK_FROM`), a unit still shaky after 10 of its own answers (`OPEN.STUCK`) stays shaky but holds no
  new opening ("A unit stuck shaky").

## The players we design for

Pierre, 2026-11-02: three typical paths, handled by one dynamic algorithm, **never by coded tracks, tiers or
exceptions**:

1. **A complete beginner** who finds the game and starts from nothing.
2. **An IMR Research Assistant (RA)**, who plays from the first day of their course: light, patchy knowledge after one
   lecture.
3. **An expert** who already knows the corals and wants to see how far they can go, up to the hardest levels.

We are closer to Duolingo (bring people who know nothing to knowledge, bringing items back until they are mastered)
than to an exam on people who already know (Pierre). A new player is a beginner, not an average player.

**The engine's guiding aims** (the integrator's reading of Pierre's words of 2026-11-23 20:40, in docs/ANSWERS.md;
his to correct). Every change to the draw, the opening, the formats or the photos is read against them:

1. **Each player in their own zone, reached at their own speed.** One rule for everyone, inferred from what the player
   does (right answers, response time), never declared: slow enough that a complete beginner is never faced with
   what is too hard, even if they advance very slowly; fast enough that an expert meets real challenges within the
   first answers, not a start where everything is easy and the same photos come round. How fast the engine finds a
   player's zone, in both directions, is a property we measure (REE-191). **Easy questions cannot reveal an expert:**
   a beginner with a good eye answers the first easy families right and fast too (Pierre, 2026-11-23 20:49: «on
   n'arrive pas à savoir rapidement si la personne est un expert ou pas. On arrive juste à savoir que la personne
   elle n'est pas complètement débile»). Only hard photos, look-alikes and lower ranks tell them apart, which is why
   the opt-in placement test (REE-112, #1080) asks such questions; fast right answers on easy ones only say it is
   worth asking.
2. **A good challenge is hard and identifiable.** A hard photo is worth showing when it separates those who know from
   those who do not: strong players get it right more often than weak ones. A photo that strong players miss as often
   as anyone is noise, not challenge. A Research Grade identification says an expert could name the species (Pierre:
   on iNaturalist and identified, so «identifiable. Probablement»), and our questions ask less than the species; the
   doubt left is the one photo we show when the identifier also saw the observation's other photos (REE-252 measures
   it; REE-194 lists photos other players also miss). A small photo is a fair challenge, not a defect: identifying from
   it is a real skill, and a tap enlarges it (Pierre, 21:05). An expert's challenges come from their own weaknesses,
   which the engine finds, and from such photos. The strongest players are not a category apart: the engine looks for
   challenges for them as for everyone, and it is their answers that tell which hard photos are identifiable.
3. **Content is the binding constraint.** Every unit needs a stock at every level: a deep stock of easy photos for the
   beginner, a stock of hard and identifiable photos for the expert. Seeing a photo again is acceptable for a
   beginner; what counts is that what they learn holds on photos they have never seen (the exams and the reserve
   check it). iNaturalist limits what we can find.
4. **Variety multiplies scarce content.** The same photo asked another way (choices that get harder, look-alikes,
   juveniles and phases, typed answers, the species) is a new challenge without a new photo. Formats that can live in
   the main quiz go there; bonus games stay apart.

## Research we rely on

- **Elo rating in education** (Pelánek 2016, *Computers & Education*): a student's answer is a match between student
  and item; both ratings move after each answer, by K × (result − expected). An *uncertainty function* (K shrinking with
  the number of answers, e.g. a / (1 + b·n)) gives fast first estimates and stable later ones; different uncertainty
  for students and items is advised. "If the skill is expected to change quickly, K should stay large." Our photo and
  ability ratings are this model.
- **Prior vs current knowledge** (Papoušek, Pelánek & Stanislav, EDM 2014; Pelánek et al., UMUAI 2017): split into
  prior knowledge (item difficulty and global skill, from each student's first answer per item), current knowledge
  (repeated answers, learning, with asymmetric updates: PFA / "PFAE") and question choice. Designed for geography, where
  people already know some facts.
- **Glicko and Glicko-2** (Glickman 1999, 2012), used in education by Coursera (EDM 2019) and Park (EDM 2021): a rating
  carries its uncertainty (rating deviation); an uncertain rating moves its opponents little; **volatility** grows when
  results keep surprising, so the rating catches up with a real change. The deviation also grows with the time a player
  has not played (Glickman 1999: RD² + c² t): after a break the rating is less certain, not lower, and the first results
  settle it; the comeback's rust works the same way (expected, then settled by the answers; the rating never decays).
- **Duolingo**: *Birdbrain* (2020; IEEE Spectrum) estimates exercise difficulty and learner ability together, an Elo
  generalisation updated after every exercise, every answer counted. *Half-life regression* (Settles & Meeder, ACL 2016)
  fits each word's difficulty beside the learner's own counters with that word (times seen, right, wrong): repeats count,
  against what the learner is expected to remember.
- **Bayesian Knowledge Tracing** (Corbett & Anderson 1994): probability that a skill is known, with guess and slip.
  Used for the progress bar until 2026-11-02, replaced by a moving average (below).
- **Mastery criteria** (Pelánek & Řihák, UMAP 2017; *New Review of Hypermedia and Multimedia* 2018): which answers feed
  the mastery decision and where its threshold sits matter more than the learner model; an exponential moving average of
  the answers is a simple, good criterion. The progress bar since 2026-11-02.
- **FSRS** (Free Spaced Repetition Scheduler; Ye, Su & Cao, KDD 2022, and the open-spaced-repetition FSRS-4.5/5
  releases used by Anki): the power-law forgetting curve R = (1 + 19/81 · t / S)^−0.5 (R 0.9 at t = S), first-review
  stabilities 0.4 / 1.2 / 3.2 / 15.7 days (Again / Hard / Good / Easy), and stability growing at each successful review
  the more the item had been forgotten (spaced reviews count, massed ones hardly). The comeback's recall model.
- **SM-2** (Wozniak 1990, SuperMemo, the algorithm Anki started from): intervals multiplied by an ease factor, 2.5 by
  default, at each successful spaced review.
- **Warm-up decrement** (Adams 1961, *Psychological Bulletin* 58; Irion 1948): after a rest, performance dips at first
  and comes back within a few trials, apart from what was forgotten; why a comeback starts on the genera the player is
  surest of, with photos a little easier.
- **Urnings** (Hofman et al. 2020; Bolsinova et al. 2022): an Elo alternative with explicit standard errors, robust to
  adaptive item selection, used in Math Garden. **Keeping Elo alive** (Bolsinova et al. 2025): with adaptive selection,
  Elo ratings' variance inflates over time; two parallel chains help. Not adopted (see below), kept in mind.

## The player's own model (app)

How the app models one player and chooses each question, as the code runs it today; every value is the code's, and the
code wins where this text and it differ. The studies, measurements and options weighed behind it, with their dates, are
in the notebook: [docs/archive/learning-notebook.md](archive/learning-notebook.md).

Code: `model.js` (the draw, the opening, the cards, the comeback), `core.js` (the scorer, the ability, the bar, shared
with the sync sheet's replay, which embeds it), `quiz.js` (the photo quiz: what a question is, what an answer does),
`app.js` (each subject's units and gates). One engine for every subject (rule S1): a *unit* is what a question asks (a
coral genus, a fish family, genus or species, a sea slug genus); the code says "genus" for any unit.

### Ability per genus (Elo) and the global level

- **The answer model.** `P[genus].th` is the player's ability on a unit, on the photo-difficulty scale (0 = an average
  photo). The chance of a right answer is g + (1 − g) · σ(ability − difficulty), g = 1 / k for k plausible choices (none
  for a typed answer). After each answer the ability moves by K · (result − expected), Pelánek's uncertainty function: K
  = `ELO.kmax` / (1 + answers / `ELO.n`), never below `ELO.kmin` for a unit (so a unit that starts going wrong eases off
  quickly), clamped to [`ELO.lo`, `ELO.hi`]. `core.js` `ELO = {th0: 0, kmax: 0.8, kmin: 0.25, n: 15, lo: -1.5, hi: 3,
  vr: 0.1, vg: 2}`; `core.js` `eloStep`, `abilityOf`.
- **Volatility** (after Glicko-2): `s.vr` is a moving average of the surprise (result − expected, rate `ELO.vr`); the
  step is multiplied by 1 + `ELO.vg` × |vr|, within `ELO.kmax`, so a skill that changes is caught up with.
- **Global level** `P['~level']` (`core.js` `LEVEL`): the same Elo over every answer of the subject, with no `kmin`
  floor (it settles as its answers build up) and kept to 4 decimals. It is made at the first answer from the player's
  history (`core.js` `levelSeed`). The players see one level, this one, as an Elo of 1000 + 200 × th (`progress.js`
  `eloScore`), and only from `ELO_MIN` = 200 answers (`progress.js` `ELO_MIN`): before, it is not settled. The
  leaderboard ranks by the subject's % and then by this level, read from each player's saved progress or from the replay
  their app will adopt (rule D8).
- **The sheet's own chain** (`core.js` `eloReplay`, run by the sync sheet's `stats_`): a separate player rating that
  starts every player at `PLAYER0` = −1 (`core.js` `PLAYER0`) and steps by 0.6 / (1 + n / 40), with no answer time, no
  mix-up term and no first-launch prior. It is the player term of the photo ratings and the admin's level (with
  `core.js` `levelMargin`, its 95% margin); players never see it.
- **A unit never answered** starts from the global level, shrunk towards the first-launch answer's level p
  (`core.js` `playerStart`): `START.W` × (m · level + `START.N` · p) / (m + `START.N`), m the answers so far, clamped to
  [`START.LO`, `START.HI`]; `core.js` `START = {W: 0.8, N: 10, LO: -0.5, HI: 1.5}`. W carries the level over only in
  part (knowing Acropora well says something, not everything, about Porites); with no answer, W × p (p 0, "I'm new",
  gives 0); a record without a global level reads the mean ability of the units answered, weighed by their answers. A
  strong player's first question on a new unit has traps, single views and harder photos; never the hardest; a
  struggling player's starts a little easier. Taken once: the unit's first answer saves its own ability (`s.th`) from
  there. A unit whose record names `from` (a fish
  species: its family) starts from that unit's ability once it has one.

**Global level and genus.** A unit already answered reads its own estimate plus the global level's move since its own
last step (`core.js` `levelMove`): (level now − `s.lt`) / (1 + its answers / `ELO.n`), the share its own Elo step would
give a new answer. A unit with few answers leans on the level, one with many on itself (the global + concept skill of
Pelánek et al. 2017, as a lazy update). The move is taken in at the unit's next own step.

### One surprise, counted once

After an answer the unit shown records `s.lt` = the global level as it stands **after** this answer's step on it
(`core.js` `scoreAnswer`), so `levelMove` carries only the level's moves from the other answers: an answer never moves
its unit once by its own step and again through the level.

### The genus wrongly given in the Elo

A wrong answer counts against both units (rule L2), but differently:

- **The unit shown**: an ordinary miss (ability, bar, recent results).
- **The unit given**: its recent results take a miss (`s.h`), its run resets (`s.streak`), its exam in progress ends,
  and a learned mark it holds is tested as after any miss. Its **ability does not move**: the Elo moves only on
  questions about the unit itself. On the bar it is a **false alarm**, not a miss on its photos (`core.js` `faOf`, in
  "The domain-score bar" below). A record still on the former moving average takes a miss on the photo shown, weighed
  by the chance the player had on it.
- **Not in a Find the X** (REE-26 point 11 a, Pierre, 2026-11-27 ~08:43 Manila, «ok»): there the choices are photos
  and the name asked is the unit shown's, so a photo of B tapped on "Find the A" is no name given. It stays a miss on
  A and a mix-up of the pair (its offers and mix-up in A's `s.off` and `s.conf`, read for the pair's own score, its
  coverage and its traps), and nothing of B's record moves (`core.js` `scoreAnswer` `fx`, `findMode`; the replay reads
  `|f`). Whether A also takes a false alarm there (A's name put on B's photo) waits for the outside view on REE-26.

### One scorer

Every answer is scored by one function, `core.js` `scoreAnswer`, in the game (`quiz.js` `recordAnswer`) and in every
full replay of the answer log (the sheet's, the admin's, a device's: `core.js` `replayProgress`), so a rule is written
once and both give the same state. Its inputs, as the game had them, are built by one function, `core.js` `scoreInputs`
(from the question and the model's reads handed in, rounded as logged by `scoreIn`), which `quiz.js` `recordAnswer` and the
rated world (`tools/ratedworld.js`) both call:

- `t` the unit shown, `c` the unit given, `ok`, `k` the plausible choices (Infinity typed), `chs` the choices offered;
- `fx` a Find the X (the unit given is the photo tapped's, whose record nothing moves: "The genus wrongly given in the
  Elo" above);
- `d0` the photo difficulty (the mean over the photos seen when answering, + `PICKD.SINGLE` for one photo alone: a
  corallites hint left closed or a photo not in is none of them, REE-343, and neither is in the time term), `fam` the photo
  memory, `cf` the known mix-ups term, `look` (a confused unit among the choices), `R` and `Rc` the recall of a comeback
  question, `df` the format's offset, `p` the first-launch prior, `sec` the seconds, `mu` the unit's offset.

The question's difficulty is dm = d0 + fam + cf. The ability steps take dm − df; the logged expectation
e = 1/k + (1 − 1/k) · R · σ(th − dm) leaves the format offset out, so the format fit always reads the same quantity.
`scoreAnswer` also counts the offers and mix-ups (`s.off`, `s.conf`), the typed questions (`s.ty`, the level's `tyk`),
the photos seen and recognised (`s.ps`: [shown, right]), and the last 10 results of the unit (`s.h`) and of the
subject (`P['~level'].h`). Each answer is logged with its **scoring record** (`core.js` `scoreRec`, `scoreLog`; the
Answers column Scoring, index `LOG_SC`): the inputs a replay cannot rebuild from the log, to 3 decimals, so "replayed"
means what the game scored, wherever it is replayed. **A smaller fault** (Q394 A, Pierre, 2026-11-17: a common name
typed where a species' scientific name is asked, or its genus alone) is a miss whose steps are weighed down: the record
says its kind (`z`: `cn`, `g`), `core.js` `PART` its size (half, a quarter: starting values, read on the real answers
later), and `partOf` scales the miss's bar likelihood (a tempered one), its moving average and its two Elo steps (the
unit and the level); its counts and recent results take a miss, so it is never a gain. The kind is logged, not the size,
so a new size is one rules version and the whole log replays with it. The record also keeps the photos' time term a
right answer's time was netted of (`i`, "The player's time net of the photo's"). What only the game knows (the exam, the cards, the
hold) is kept by one recorder, `quiz.js` `recordAnswer`, which every game's answer takes (`quiz.js` `answer`, `live.js`
`liveLog`).

### The player state

**Switched on** for the corals, the fish and the sea slugs (`RVS` 19, `FISH_RVS` 12, `SEASLUG_RVS` 9; the
[decision](decisions/2026-12-08-player-state-switched-on.md)). The state of the engine's reference model (REE-395; built
switched off: the [decision](decisions/2026-12-08-player-state-switched-off.md)) runs where a caller asks for it:
`scoreAnswer` with the state's inputs (`q.st`), `replayProgress` with its `state` option. The game and the sheet pass
them under a rules version that switches the state on (below), with the model the sheet serves; a device that does not
hold that model scores with the Elo and adopts no replay made under the state (`tests/stateon.test.js`,
`tests/statesrv.test.js`).

**Its switch, the served model and the readers** (the [decision](decisions/2026-12-08-player-state-served.md)):

- **The switch is a rules version** (rule D5): a subject scores with the state from the entry of its list that says
  `state: true` (`core.js` `rvState`, `stateOn`: `RVS` 19, `FISH_RVS` 12, `SEASLUG_RVS` 9, each with `sv`, the
  model's version). The sheet then replays every player's log under the state (rules D8, D9). A refit of a model is a
  new such entry, so every player is replayed with the model the sheet serves. The last entry that says `state` either
  way decides: a further entry with `state: false` switches it off again, every player replayed under the Elo.
- **The sheet serves the model** (`Code.gs` `STATE_MODEL_`, generated by `tools/studies/ree395/switchon/served.js`) on
  `?stm=1`, which the app asks only while a subject's rules switch the state on and only from the script of `core.js`
  `STATE_SHEET` (rule D4; `sync.js` `loadStm`, `model.js` `stateM`); no other reply changes. Every replay of a log takes it under such a rules version (`core.js` `stateFor`): the
  sheet's, its leaderboards', the device's answers on top of the sheet's replay (`sync.js`), the admin's; each reads the
  model's units in the id form of the rows it replays (`core.js` `stateModelsAsk`: the sheet's with `idKept`, `Code.gs`
  `stateRpl_`; the admin's with `idIn`, `idin.js` `idStmIn`; the app's as `?stm=1` answers its `idform`), and each row
  carries what the game gives the time block, the enlarging mark and the rank asked (`core.js` `logRow`, `logRank`;
  `Code.gs` `rowOf_`), so a replay keeps the records the device made (REE-395, the T3 replay study). A question's
  inputs (`core.js` `stateQuestion`): its pooled nodes (its format, its unit, its photos' species, the photos shown) and its memories,
  one per observation shown (`core.js` `obsKey`).
- **A photo counts down to the deepest taxon confirmed on it, at every rank**
  ([the decision](decisions/2026-12-09-taxon-counts-when-confirmed.md)). The state reads a photo's taxon only down to
  its record's `ct` (`core.js` `stateTaxon`, the one reading of the game's question, every replay's photo map,
  `statePhotoMap`, and the offline fit's prep), and leaves every level below it unread: a coral photo confirmed at its
  genus alone reads no species. `ct` is the deepest taxon confirmed on its iNaturalist observation along its `t`'s
  line (`tools/fetch_local.py` `confirmed_line`, `ct_of`): Research Grade at it, or two people's current
  identifications at or below it, or the trusted expert's (`EXPERTS`) with no current identification off its line
  (one chosen from iNaturalist's computer-vision suggestion is no disagreement there, yet counts as its person).
  The corals' acceptance reads the same rule (`ph_ok`). Pierre's own identification alone is one person's: his
  observation enters the game at its unit (rule P1), the floor a record without `ct` reads down to. A FishBase photo
  carries its own `t`; an IMR lecture photo names none. The fetch tools set `ct`, `tools/photo_recheck.py` reports
  its drift.
- **The readers' scale.** Every reader of the ability keeps the photo ratings' scale, where today's Elo lives (the draw
  against the photos' difficulty, the aim, typed questions, the fallback card, the boards, the Elo achievements, the
  admin, the sheet's stats). The state's value x reads there as t0 + (x − c) / k (`core.js` `stateLv`, written into
  `th`; the record keeps `sc` = [c, t0, k]): c the model's pooled root, t0 the subject's typical level today (the median
  level of the devices that show one: corals 0.571, fish 1.591, sea slugs 0.633), k the model's logits over the photo
  ratings' (the corals' photo memory: 1.1748; 1 otherwise).
- **The level shown is Elo-type** (Pierre, 2026-12-08 05:28: «est-ce qu'on utilise toujours le format des Elo … je suis
  ouvert à des modifications»; `core.js` `eloShow`): 1000 + 200 t0 + 174 (th − t0), 400 / ln 10 points per logit, the
  Elo's own convention. A typical player shows what a typical player shows today (corals 1114, fish 1318); the corals
  show 148 points per logit of their state. Without the state: 1000 + 200 th, as before.
- **The root's start by first-launch answer** (Pierre, 05:28: «on peut très bien faire démarrer justement à des niveaux
  différents, toujours avec une grande incertitude»; rule L10; `core.js` `stateRoot`): `M.pr`, one mean per answer from
  the devices that gave it, shrunk toward the pooled mean, with the root's spread as its variance. On the log of
  2026-12-08 the answers' means differ less than their noise (5 coral devices, 3 fish): every answer starts at the
  pooled mean for now.
- **The sea slugs** (Pierre, 05:28: «J'ai du mal à voir qu'est-ce qui justifierait de ne pas utiliser le nouveau moteur
  pour les limaces de mer»): nothing of theirs is measured, so their model is the coarser level above, the corals' and
  the fish's pooled (unit spread 0.599, root 1.088 with spread 1.152), until their own answers estimate it.
- **The response time** (rule L1; Pierre, 2026-12-08, REE-406 Q1: «ok»): the state is switched on with the time
  observed and its links to the ability at 0, each link switching on only at a refit where its test passes. So
  `rtWeight` weighs the Elo's steps only, never the state's. A weight on the answer itself can still be handed in as
  `q.st.w` (`core.js` `stateScore`, `stateStep`); 1 without it.
- **The time observed** (the [decision](decisions/2026-12-08-response-time-in-the-state.md); REE-406, lane T2): when a
  subject's served model has a time block (`M.t`), an answer is observed twice, right or wrong and its seconds, and
  its enlarging mark too, each with its own likelihood reading the same η (`core.js` `stateObs`, `stateTime`). The
  seconds, in log tenths as logged: their cell's mean by outcome (`fmtCell`), the player's pace (the global level's
  `tp`), the unit's and the photos' time intensities, minus L times η, Huber's noise of scale σ. The mark: a base, the
  player's habit (`zh`), the photos' propensity, minus γ times η. A typed answer's seconds and an enlarged answer's are
  not read as time. One joint update moves every part (`stateStep`: D A (I − M B) g); with every link at 0 it splits
  into one update per observation and the answer's is the one without time, byte for byte, so no ability moves by the
  seconds. The pooled side's links (κ, κ_e: a slow unit or a photo enlarged more counts as harder) are read as the fit
  switches them on; **a player-side link (L_right, L_wrong, γ) stays exactly 0 until the served model names Pierre's
  decision for it** (`t.decided`, `core.js` `stateLink`). The core's step is the offline fit's
  (`tools/studies/ree395/rewrite-pr5/timefit.py` `step`) to the last digit (`tests/statetime.test.js`).
- **The time block served** (REE-406, lane T4; `tools/studies/ree395/switchon/served.js` `timeOf`): the corals' and the
  fish's models carry `t`, written from the offline fit's block (`tools/studies/ree395/rewrite-pr5/params.json`) with only what the fit judged:
  the seconds' model (σ, the cells' means, the pace), the units' time intensity (on in both), the corals' enlarging side
  (base, habit, the photos' propensity), and each link judged at its size (all off, so all 0). A part off or not judged
  is left out; the sea slugs get none (the measure cannot tell). While γ and κ_e are 0 the photos' propensity is served
  without its nodes (each photo read at 0 with the level's spread): it would move only the mark's prediction, for 67 KB
  a reply; the refit that switches one of them on serves the nodes. The links and η's mean follow the corals' scale k.
  The app reads the block only from the script of `core.js` `STATE_TIME_SHEET` (rule D4; `core.js` `stateServed`). The
  model's version `v` covers it, so the switch-on entries name the model with its block. About 6 KB more per `?stm=1`
  reply (1.4 KB gzipped), and, once the state is on, about 40 characters per answer in the stored progress and in a
  lighter save (`tp`, `zh`).
- **The computed guess, switched off** (the [decision](decisions/2026-12-09-computed-guess-switched-off.md); REE-395,
  the rewrite's PR 7): when a model carries the block `gs`, the guess part g of the state's chance is E[1 / (1 + N)]
  over the wrong alternatives offered (`core.js` `stateGuess`): names, or a Find the X's tiles, each standing for a
  unit (Pierre, 2026-12-09: «On veut apprendre des concepts/unités, et il y a plusieurs manières de le faire, incluant
  des formats avec juste des photos»). Each is kept, not ruled out, with its directed pair's rate (`guessQ`): its own
  estimate, else its class's (look: either unit lists the other as a look-alike; form: a form shared; far; all when
  the model does not describe a unit). A format may depart («C'est pas forcément les mêmes mécanismes»): a format's
  factor (`gs.f`), a pair's own rate on a format (`gs.qf`) and a format read the other way round (`gs.r`) are
  estimated parts, served only when the acceptance switches them on; none did on the log of 2026-12-09. Without the
  block, without a wrong alternative offered, or for a name typed, g is as before (1 / k, 0 typed). The rates are
  estimated offline on the players' wrong answers (`tools/studies/ree395/rewrite-pr7/`); no served model carries the
  block yet, and switching it on is a rules version per subject whose acceptance passes. Pierre decided the corals' at
  the next refit, class rates only (2026-12-10, REE-438): `tools/studies/ree395/switchon/served.js` `GUESS_SERVED`
  serves the class rates and the units' descriptors, no pair of its own, only where that form passes its test. At the
  refit of 2026-12-11, judged on the players with 100 judged answers, it passes for the corals (+0.0061, 10 players
  better and 3 worse, p 0.002) and is in their refitted model, switched on (below); the fish's was read and does not
  pass (p 0.14).
- **The photo node and its descriptor prior, switched off** (REE-494; the
  [study](reviews/2026-12-11-photo-prior-part.md)): a question also names the photos it shows as one pooled node
  (`core.js` `stateKeys` `photo`: a photo alone itself, a set shown together one node) and, under a model that reads
  them, carries their descriptors (`stateDesc`: from each record's own fields, `statePhotoDesc`: the judged ease, one column per value of the seven
  judged tags, a view and a quality where a record names them, the crop). A pooled level that carries a descriptor
  prior (weights `w`, each unit's centre `c`) starts a photo it holds no node for at what its descriptors give,
  centred on the unit asked (`statePrior`); a photo with no descriptor starts at its unit's value, and a node the
  level holds is read as served. It is the Elo engine's judged-ease prior (`model.js` `photoDiff`) in the state's
  form, the weights fitted instead of 0.3 a point. On the whole log (2026-12-11, held-out players): the fish's photo
  part passes with its prior (the prior alone 11 players of 12, the part 11 of 12, both 11 of 12; the ease about 0.06
  logit a point beside the tags); the corals' photo part passes without one (14 of 15; their view, quality and crop
  predict nothing, and they have no judged ease yet); the sea slugs cannot tell. No served model carries the level:
  the refit of 2026-12-11 carries it, switched on (next). A replay under a model that reads descriptors takes its
  photo records from the subject's game file too (`core.js` `statePmFiles`, `statePhotoMapFor`; `Code.gs`
  `statePm_`), so the sheet reads what the game's own question reads; under any other model a replay reads the files
  it read before.
- **The refit of 2026-12-11, switched on** (REE-478; the
  [decision](decisions/2026-12-11-engine-refit.md), the [note](reviews/2026-12-11-engine-refit.md),
  `tools/studies/ree395/refit/`). The models of every subject estimated again on the whole log by player, with the
  recipe Pierre decided: one pair of process noises for every subject, estimated with each answer weighing the same
  (the level's 0.000125 an answer, where the corals served 0.000347 and the fish 0.00158: the band's floor goes from
  ±70 to ±60 and from ±122 to ±65 points); the corals' photo memory kept (spread 0.643); a part per photo for the
  corals and the fish, with the fish's descriptor prior; the corals' computed guess. Each part passed its test on
  players left out, judged on those with 100 judged answers. The sheet holds these models in a second table
  (`Code.gs` `STATE_REFIT_`, `tools/sync/src/staterefit.gs`, built from `tools/studies/ree395/refit/state.json`)
  beside `STATE_MODEL_`. **One constant switches it on**, `core.js` `STATE_REFIT`, true since 2026-12-11 (Pierre,
  21:55, «oui, on met le recalage en jeu à partir du moment où ça marche bien»): each subject's rules end with a
  version that names its refitted model (`STATE_REFIT_RVS`: `RVS` 21, `FISH_RVS` 14, `SEASLUG_RVS` 10), and the sheet
  serves and replays with the model each subject's rules name (`stateServing`, `Code.gs` `stmNow_`). Every player is
  replayed from the first answer of their log, silently (`tests/staterefit.test.js`). Going back is a further
  version that names the models of before, never a version taken away. The first-launch priors are read from the
  model being built (`tools/studies/ree395/switchon/served.js` `prOf`): each answer starts at that model's own
  pooled mean. **The readers' scale of a refitted model is defined from the model, the same way for every subject**
  (Pierre, 21:55, «les niveaux, il faut qu'ils soient définis de manière objective et mathématique»; the note's
  section 17.1): a level is the log-odds of a right answer, luck aside, on the subject's median photo in the
  standard question (one photo, four plausible names). The typical level a model serves is its pooled mean minus
  that photo's difficulty, over k (`served.js` `typicalOf`, `refit.js` `photoRef`, `state.json` `scale`): corals
  0.8375, fish 1.2767, sea slugs 1.1654. No player's level enters it.
- **The record's parts** (`st`, the global level's `sm`, `sc`, `sv`, `tp`, `zh`, `lr`) go with the device that played in a merge of two
  devices, with the account that answered more in a merge of two accounts (`sm`: the union of the observations met),
  are the log's when a replay is adopted (rule D9), and travel with their record in a lighter save: `sm` by the
  observations that changed or went, rebuilt by a script that knows how (`core.js` `DZ_SM_SHEET`), else whole
  (docs/spec/sync.md "Lighter saves on slow lines").
- **Never an Elo replay in place of the state's.** A device adopts a replay made under the state only once it holds the
  model (`sync.js` `replayAdopt`); a record the state made, scored without the model, drops the state's parts and goes on
  with the Elo from its `th`, so every reader follows the steps (`core.js` `stateDrop`), until the next adopted replay;
  the sheet's and the admin's replays are not made, nor kept, while the model or its photo records cannot be read
  (`Code.gs` `stateRpl_`, `admin.js` `stateMissing`).

- **A part is a mean and a variance**, in logits (`[mean, variance]`). The chance of a right answer is
  g + (1 − g) · R · σ(η), η the sum of the question's parts. On the player's side: the root (the global level, which
  starts at the subject's pooled mean), the unit the unit asked starts from when that unit has a part of its own, and
  the unit asked, each a deviation from the one before, kept in the record as `st`. On the pooled side: one node per
  level of the model handed in (`core.js` `stateParts`), a difficulty counted with a minus sign.
- **A part never met is 0 relative to its parent, with its level's spread as its uncertainty** (Pierre's answer on the
  coarser fallback): it predicts its parent's value, and its first answers weigh much.
- **One surprise per answer** (`core.js` `stateStep`): the slope of the log-likelihood in η, and Fisher's information h,
  never negative. Each part moves by its variance times the surprise, damped by 1 + V · h (V the sum of the variances),
  and loses that share of its variance. The more uncertain part takes more of the answer: there is no step size.
- **One recall lapse per question**: R, the recall after a break, multiplies the chance once, whatever the number of
  parts.
- **The answer clock.** Before an answer a part's variance grows by its process noise, so the state keeps listening
  after many answers; nothing moves with the calendar (rule L1).
- **The photo memory** (the [decision](decisions/2026-12-08-photo-memory-part.md); rule L1's second exception): one
  more part on the player's side, what the player holds of each photo or observation a question shows. A model with a
  memory gives it a spread and a rate (`M.p.photo`); the caller names what the memory is of (`st.ph`: the observation,
  as the draw counts a colony seen whatever view was shown; the photos shown without it). A memory never met is 0 with
  the memory's spread; a miss lowers it and a right answer raises it, by the same surprise as every part; between two
  meetings it goes back toward 0 at the rate, per answer of the player (0: it stays). A question takes the mean of its
  memories. They are kept in the global level's record (`sm`), so a memory follows its photo whatever unit asks it. It
  says nothing of a specimen never seen: it is in the chance of a right answer, never in the ability. It replaces, in
  the state, today's four memory offsets by history (`core.js` `MEM`).
- **The learning rate, inert** (REE-474; the [design](reviews/2026-12-14-learning-term-design.md), section 2): one more
  part on the player's side, how much this player gains on a unit by answering it, times the log of 1 + their earlier
  answers on the unit asked. A model with one gives its mean and its spread between players (`M.p.rate`); the player's
  own starts there, takes its share of the same surprise as every part, has no noise, and is kept in the global level's
  record (`lr`). It is knowledge of the unit, so it is in the unit's ability (`stateTh`); the level shown does not read
  it yet (the design's section 2.3, a later PR). At a spread of 0 it is one pooled rate, never moved. Under such a
  model the state's parts are kept to 8 decimals (`r8`), 4 under any other: at 4 the last small steps of a variance
  are lost, which alone would hold a margin near ±50 points with no drift. **No served model carries a rate**, so no
  score, level or replay reads it (`tests/staterate.test.js`: the replay of the engine of before, byte for byte). It is
  there for REE-474's test on the real log; serving it would be a refit and a rules version (rule D5).
- **The model is data** (`stateParts` `M`): the root's pooled mean, the two player spreads, the pooled levels switched
  on with their nodes, the two process noises, the photo memory's spread and rate when it has one, and the practice
  curve when the fit has one. Every number is estimated from the pooled answers by the offline fits
  (`tools/studies/ree395/rewrite-pr5/params.json`, `tools/studies/ree395/rewrite-pr6/state.json`,
  `tools/studies/ree395/photo-memory/state.json`, `tools/studies/ree395/switchon/priors.json`); the sheet serves them
  (above). **A refit** estimates them again and is a rules version per subject naming its model (rule D5). That of
  2026-12-11 ([decision](decisions/2026-12-11-engine-refit.md)) read every row from the first, each answer linked to its
  player (`tools/sheetdata/`). It estimated the two noises and the memory with each player weighing the same
  (`tools/studies/ree395/rewrite-pr6/replay.js` `--weigh players`). The fish's root noise went from 0.00158 to 0.000148 per answer. The
  corals' result, a noise of 0.004 that two players carry and no memory, waits on Pierre (the note's section 6). The time
  block and the readers' scale were kept as fitted on rows 4268 to 11748.
- **What it leaves aside, on purpose**: a smaller fault's size weighs no state step (a step size set by hand; it still
  weighs the bar). Parts keep no covariance between them.

**The replay on the real log** (rule L12; sheet rows 4268 to 11748, read on 2026-12-08;
[the note](reviews/2026-12-08-engine-rewrite-pr6-state.md) has the bands, the formats and the method). Each test player
(100 answers or more) is predicted from the first row of the extract, the pooled side fitted on the other players.
"Today" is today's scorer replayed the same way, "logged" the Expected the app logged then.

| | Players, answers | Log-loss: state, today, logged | Calibration gap | Today − state [95%], better / worse, p | Logged − state, better / worse, p |
| --- | --- | --- | --- | --- | --- |
| Corals | 10, 4,445 | 0.4833, 0.4896, 0.4846 | 0.015, 0.028, 0.030 | +0.0063 [+0.0005, +0.0122], 7 / 3, 0.041 | +0.0013, 6 / 4, 0.71 |
| Fish | 9, 2,569 | 0.3787, 0.4097, 0.3930 | 0.027, 0.063, 0.046 | +0.0310 [+0.0020, +0.0601], 9 / 0, 0.004 | +0.0143, 8 / 1, 0.035 |

The sea slugs have no measured level, so no model. Two readings the state does not get right: the burst after new units
(corals, right minus expected after 2 new units in the last 20 answers: −1.5 points for the state, −0.4 today, −1.3
logged, device means; after 3 or more −3.8, −2.1, −3.6) and the return of a photo the device missed (corals, 287
answers: the state expects 5.0 points too much, today 1.0, logged 1.7), because it has no part for the photo or the
memory of it. A practice curve and a photo-memory level were tried as further estimated parts; neither predicts the
players left out better beyond chance, so both are off.

**The photo memory on the real log** (the same rows; [the note's section 8](reviews/2026-12-08-engine-rewrite-pr6-state.md#8-addendum-the-photo-memory-part)
has the method, the bar declared before the run and the numbers by class). Its spread and its rate are estimated on
the other players' returns, the answers that show an observation the player had met; the spread is then shrunk toward
0 by how far the players' own gains stand from chance. Corals: the spread that predicts the returns best is 0.98 and
the memory does not fade (rate 0), but the players disagree (4 of 7 gain; t 0.03), so nothing is kept: the model has no
memory and the missed return stays 5.0 points too high, against 1.7 for the logged prediction. The bar set for the part
is missed. Without the shrinkage (exploratory) the missed return is 0.5 too high, the log-loss 0.4834 against 0.4833
(5 players better, 5 worse) and the calibration gap 0.021 against 0.015. Fish: 46 returns, no memory either way. The
burst after new units shows on photos never shown, so it is not the memory's to hold. The numbers:
`tools/studies/ree395/photo-memory/state.json`.

### Response time

A right answer given faster than the player's usual is stronger evidence than a slow one (rule L1: time is evidence
about that answer, never a decay). Its two ability steps (the unit and the global level) are multiplied by
w = clamp(1 − K · z, LO, HI), z = log(seconds) − the median log(seconds) of the player's own earlier timed answers
(`core.js` `rtWeight`, `rtMedian`). `core.js` `RTIME = {K: 1.5, LO: 0.5, HI: 1.5, MIN: 10}`. w = 1 for a miss, an
answer without seconds, a typed answer, and before `RTIME.MIN` timed answers. K 1.5 is the value chosen by leaving one
player out on the real answers for 8 of 9 players (`tools/abilityeval.js` `+T*+G`); LO, HI and MIN as measured. The
seconds are those logged (tenths, at most 600: `quiz.js` `qclockRead`, `Code.gs` `secs_`), so the sheet's replay meets
exactly the same ones; the earlier times live in the level's record (`P['~level'].rt`, a count per tenth of a second,
`{"45": 3, …}`, a few hundred keys at most: `core.js` `rtAdd`), so the median is exact, the record compact, two devices'
records add up and a replay rebuilds them. The answer's own time never changes its
expectation, only the step after it. z is taken net of the question's photo time term ("The player's time net of the
photo's", below).

### Beginners and experts

The success every question aims for follows the global level (`core.js` `aimOf`): 85% up to a level of 0.5, 75% from
1.5, a straight line between, flat outside; `core.js` `AIM = [[0.5, 0.85], [1.5, 0.75]]`. `TARGET_P` (0.8) stays the
game's reference point. A beginner is not overwhelmed and a strong player is challenged quickly. Three rules read it:
the photo's aim (`model.js` `aimP`, `aimOff`), the miss weight of a record on the former moving average (`core.js`
`pgMissW`), and the **shaky** bar: a unit met and not learned is shaky while its expected success on an average photo
of it, 4 choices, 0.25 + 0.75 · σ(ability − genus offset), is under `OPEN.P` + aim − `TARGET_P`, so a beginner opens a
new unit only once those met are a little more solid (`model.js` `shaky`). A success rate is therefore not a level (see
"What each number measures").

### One difficulty controller

Two levers, one target (after Papoušek, Pelánek & Stanislav 2014):

1. **The format** follows the unit's ability (`model.js` `FORMAT`, `formatAt`, linear between the points
   [ability, look-alike traps, share of single-view questions] `[0, 0, 0]`, `[0.54, 3, 0]`, `[1.8, 3, 0.85]`, flat
   outside): no trap at an ability of 0 or below (a beginner's first question on a unit), then up to all three of the
   wrong choices as look-alike traps by an ability of 0.54 (about 5 right answers from 0), rounded at random between
   (`model.js` `trapsFor`); single-view questions
   from none at 0.54 to 85% at 1.8 (`model.js` `singleP`), so each view is learned on its own (rule L3). Typed questions
   are a third lever with their own rule ("Typed questions").
2. **The photo** makes up the rest: it is aimed `aimOff(k, df)` = logit((aim − 1/k) / (1 − 1/k)) − df below the
   ability (`model.js` `aimOff`), lower still by `PICKD.SINGLE` for one view alone, so that with the format's guess rate
   the question is right with the chance aimed for, whatever its format. `model.js`
   `PICKD = {P: TARGET_P, AIM, SIGMA: 0.7, VARIETY: 3, FLOOR: 0.05, SINGLE: DOM.SINGLE}` (`DOM.SINGLE` = 0.5).

**Plausible choices.** While traps are few (0 or 1), easy wrong choices from other growth forms are not plausible, so
the question counts as a 2- or 3-choice one for the expectation, the bar and the photo's aim (`model.js` `plausibleK`:
the target, the confusable units and those sharing a growth form, at least 2; logged `|kN`). From 2 traps on, every
choice counts. A typed question has no guess rate (`TYPED.k` Infinity).

**Easier questions when a run goes wrong.** While the opening hold is on ("First meeting with a genus"), the ability the
photo and the format aim at is lowered by how far the hold's sum has gone past its threshold, in logits (`model.js`
`holdEase` = min(0, `INTRO.HOLD` − h)): 0 at the threshold, 1 more for each answer's worth of misses beyond it. Never on
an exam question.

### Per-format offsets

The players find some formats easier than their guess rate 1/k explains (two plausible choices among four buttons) and
others harder (typed): on the real answers, 2 plausible choices among 4 shown are right 87% of the time where the app
expected 74%, typed answers 76% where it expected 82%. Each format f gets an offset d_f in logits, added to the app's
log-odds: P(right) = 1/k + (1 − 1/k) σ(ability − difficulty + d_f), positive when easier than the app thought. The sheet
fits it (`core.js` `fmtOffsetsOf`, `fmtFit`; served as `?stats=1` `fmt`, {format: [offset, answers]}) on the trusted
answers and their logged expectation e, the app's log-odds then x = logit((e − 1/k) / (1 − 1/k)) with e clamped to
1-99%: Newton's method on d_f with a normal prior N(0, `FMT.SD`²), so a format with few answers stays near the app's own
value, 0, for a format with `FMT.N` answers or more; `core.js` `FMT = {N: 20, SD: 1}`. The guess rate stays 1/k: fitted
together on the real log, the two are not identifiable (their estimates correlate at −0.9, the 2-choice guess rate runs
off to 0.87 and its offset to minus infinity). The logged e stays the app's expectation before the offset, so the fit
always reads the same quantity. The format
of an answer comes from its mode and choices (`core.js` `fmtOf`: `k4`, `k3`, `k2`, `again`, `qduel`, `find`, `typed`, `exam`,
`ultimate` for an ultimate exam question `|u`…;
a format absent counts 0, `core.js` `fmtOff`). The ability steps expect the question with its format's offset, and the
photo's aim takes it (`aimOff(k, df)`), so a 2-choice question that is right more often than 1 in 2 explains no longer
over-credits the ability. Each subject the sheet does not rate (`SUBJECTS` `offsets` false) scores and aims with every
offset at 0 (`model.js` `pfmt`). The opening hold reads the logged e with the offset the answer was scored with (its
scoring record's `o`: `core.js` `holdE`; "First meeting with a genus", "Held while the player falls behind"), so the hold
and the ability steps expect the same question. **Under the player state the offset is added only where the state has no
format part of its own** (REE-472): a served model with a pooled level on the format (the corals': `fmt` in `M.b`) gives a
chance that already holds the format, while the offsets were fitted on the Elo's e, which held none, so adding them
counted the format twice. The scorer marks such an answer in its scoring record (`b`, `core.js` `stateFmt`), and `holdE`
then reads its e alone: the prediction as scored (`pd`) and the opening hold. A model without a format level (the fish's
and the sea slugs' today) keeps the offset. The record still logs `o`, which the domain-score bar replays with. Read on
the real log on 2026-12-11 (rule L12): since the state was switched on, 60 coral answers were scored under it (one
device, all duels, logged `o` +0.08: +0.009 on e, +0.54 on that device's hold over the 60); the offsets the sheet serves
now (v290: `k2` +1.22, `k3` +1.13, `k4` +0.29, `duel` +0.21, `qduel` +0.15, `again` +0.05, `typed` −0.74) would add +0.09 to
+0.18 to a 2- or 3-plausible question's expectation at e from 0.6 to 0.85, +0.03 to +0.05 to a 4-plausible one and −0.12
to −0.18 to a typed one, each answer's worth added to the hold's sum, on top of the state's own format part (`k2` +0.74,
`k3` +0.24, `k4` +0.01, `typed` −0.51 in model `mcq3aw4`). Too few coral answers to read the calibration of either.

### What a question shows

The photos of a question on unit n come from `model.js` `photoSet`:

- **One observation.** Every photo of a question comes from one colony or observation (rule P4); a colony with more of
  the views needed is favoured by the share of views it has. A colony with a single view gives a single-view question,
  never topped up from another.
- **Targeting.** Each photo weighs exp(−x²/2), x = (its difficulty − the target) / its spread, the target being
  ability + shift − `aimOff(k, df)` − `PICKD.SINGLE` (one view alone) − the start's lean. The spread is
  √(`PICKD.SIGMA`² + u / (1 + answers / `CAL.N`)), wider for a photo few players have answered (`model.js` `calSd`).
- **Photos never seen** get a bonus, bigger when the player is doing well on the unit (× (1 + 1.5 × the share right in
  its last 5 answers)) and a reference-level photo × the subject's `calib.ref`; never for who took the photo (rule
  P1). **Photos already shown** weigh e^min(0, offset) of their photo-memory bucket (`core.js` `MEM`, `memBucket`), so
  the least remembered come first and none weighs more than with no memory; a colony counts as seen whatever view of it
  was shown (`model.js` `colonyMem`).
- **Variety.** The colonies of the last 2 questions on the unit weigh × 0.15 (`s.ro`); the best `PICKD.VARIETY`
  colonies are lifted to at least half the top weight, and every colony keeps a floor of `PICKD.FLOOR` of it, shared
  over the subject's `calib.pool` observations in a big pool (`model.js` `drawFloor`).
- **No photo twice in a few questions.** A colony shown or planned in the session's last `RECENT` (10) questions waits
  while the unit has another to show (`model.js` `SEENQ`, `seenAdd`, `leastRecent`, read by `photoSet` and `examSet`;
  never leaving only colonies the draw holds back). In memory only. How and why: docs/decisions/2026-11-19-no-photo-twice.md.
- **Online calibration.** A photo with few answers from all the players is drawn more often, × (1 + `CAL.B` /
  (1 + answers / `CAL.N`)) (`model.js` `calBonus`), multiplying the targeting, never replacing it. A share `CAL.RATE` of
  the questions on a unit the player holds (met, not shaky), never in a comeback, are calibration questions: one view
  alone, drawn among the colonies the player has never seen, the view the players have answered least.
  `model.js` `CAL = {B: 2, N: 2, RATE: 0.3, U: 1}`; u, the prior's variance, is `CAL.U` for the corals and the subject's
  `calib.u` otherwise. Photo exposure, measured: "Photo exposure" below.
- **Views.** A coral question shows colony and close-up with the corallites as a hint, or one view alone; a two-level
  genus shows colony and close-up; the colony slot takes a colony photo whatever its growth form, "not visible"
  included (Pierre, 2026-12-01, REE-366). A fish or sea slug question shows one photo.

**The wrong choices** (`model.js` `distractors`) come from the target's rank only and never repeat a label
(`model.js` `choiceApart`, `choiceNames`). The look-alike traps the format asks for are the units most confused with the
target (`model.js` `confOf`: this player's own record on the pair over every player's, over a prior; a little shuffle
among close scores), only among units the player has met; a player who confuses nothing still gets the pairs other
players confuse most, then the declared look-alikes, so experts keep hard choices. With few traps, the easy choices come
from units the player has met before any other, spread over other growth forms and other IMR lecture groups first
(three mushroom corals beside a massive target would give it away).

**Confusion scores** (`core.js` `confScore`): a pair's mix-up rate when offered together, from a prior worth `CONF.W`
offers: the declared look-alikes (IMR lecture, Coral Finder) `CONF.LOOK`, the same family `CONF.FAM`, a shared growth
form `CONF.FORM`, else `CONF.BASE`. A pair at `CONF.TRAP` or more is a trap. Pooled over every player first
(`model.js` `pooledConf`), then as the prior of this player's own record, worth `CONF.W` offers (`core.js` `pairConf`).
`core.js` `CONF = {W: 8, LOOK: 0.3, FAM: 0.12, FORM: 0.08, BASE: 0.03, TRAP: 0.2, N: 20}`. Performance only, never time.

### Known mix-ups

A question on t among choices that hold a unit this player mixes up with t more than everyone does is that much harder
for them: `core.js` `confGap`, the logit of the player's own score of the pair (shrunk to the pooled one) less the
logit of the pooled score, when higher; the most over the choices (`model.js` `confTerm`). Only with 3 or more
plausible choices. The expectation, the ability step, the bar and the photo's aim all take it (the `cf` of the scorer).
The pooled score is already in the photos' difficulty, so only the player's excess counts.

**Measured on the real log, 2026-11-20** (read-only; the Answers tab's scored rows since 2026-11-06, every subject; players
P1, P2…; the expectation without the term is the logged one with the term added back; one-step counterfactual). The
term acts on 17-20% of scored answers. Overall it cannot be told from no term: 12 players with 20 or more scored
answers, 4,593 answers (834 where the term acts), mean log-loss with the term less without +0.0022 [−0.0034, +0.0078],
sign-flip p 0.41 (corals +0.0032, 11 players; fish +0.0070 [+0.0004, +0.0137], 9 players, exploratory). Where it acts
(834 answers, 11 players), players are right 0.803 while the app expects 0.696 with the term and 0.805 without it
(corals 316 answers: right 0.756, 0.681, 0.751; fish 486: 0.831, 0.702, 0.835); the declared test, 8 players, gives
+0.046 [+0.002, +0.091] in favour of no term, sign-flip p 0.063, not clear; exploratory, against each player's own
baseline, the term's expectation is under by +0.082 [+0.053, +0.112] with the 8 players all the same way (p 0.008).
Zeroing the term on the corals' scored rows moves a unit's bar by +0.30 points on average (6 of 460 records by 5 points
or more, none across the exam threshold) and the global level by 0 to +0.16. This reverses the 88-answer measure of
2026-11-03 that led to the term; a guess, not measured: the per-format offsets and the Again and duels after a mix-up
now teach the pair faster than the term fades. Seeing an overall effect of this size at 95% would take about 24 players
with 20 or more scored answers. A check of the term off is a progress-rule change (rule D5): ROADMAP "After the fixes
of 2026-11-04".

**Look-alikes from the data** (`core.js` `dataLook`, `model.js` `isDataLook`, `dataLooks`): a pair no source declares,
offered together `CONF.N` times or more, whose pooled score reaches `CONF.TRAP`, joins the declared look-alikes in the
duels, the Again and the sheet's "Don't confuse with". A subject's data may seed such a pair (`model.js` `dataSeed`: the
sea slug genera iNaturalist's identifications show); it starts from the declared prior and, unlike a declared pair,
the players' answers can drop it.

### Typed questions

Now and then the player types the name instead of picking one of four: recall, not recognition. The chance is the
unit's typed share from its bar (`core.js` `typedShare`): none below `TYPED.from`, then linear between the points of
`TYPED.at`, flat after the last (`model.js` `typedP`, `TYPED`: from 0.5; [0.5, 0] → [0.8, 0.3] → [0.95, 0.5]). The
mastery exam needs `TYPED.exam` (2) typed right answers among its `EXAM.n`: an exam question is typed while the typed
answers it still needs fill the questions left, else with the unit's usual share, so the format gives nothing away
(`model.js` `examTyped`). A typed answer has no guess rate (`TYPED.k` Infinity; logged `|t`), so a right one moves the
ability more and a miss less. Never a comeback question, an Again or a duel. A name typed within the tolerance but not
exactly is right; the player retypes it once (the spelling step, `quiz.js`), which changes no grading.

**The trial: typed questions keyed on the unit's own ability** (REE-381; Pierre, 2026-12-01 19:58 Manila, on the studies
of REE-191: «je suis d'accord avec un essai automatique réversible. C'est une bonne idée.»). The bar is the slowest
number a unit has, so a player who is strong on a unit meets typed questions on it late (typed questions were 0-7% of any
real player's answers: study B of REE-191, 2026-11-27). The share therefore also reads the unit's own ability, which moves with every answer: a unit with at
least `TYPED_TRIAL.right` (2) right answers and an own ability `s.th` of `TYPED_TRIAL.ability` (1.5) or more is asked typed
with the chance `TYPED_TRIAL.share` (0.3) where its bar gives less (`model.js` `typedP`: the larger of the two; the bar's
share goes on as before, and the exam's `examTyped` reads `typedP` as it did). Starting values from logic, not fitted
(REE-55): 1.5 is where an average photo is named right 82% of the time, 2 right answers the least a unit's own answers can
claim, 30% the share a unit gets at 80% on the bar. It is **automatic** (nothing to opt into), keyed on one unit's own
answers and on no subject or rank (rule S1), and **reversible**: `TYPED_TRIAL.on` false gives the bar's share alone, the
code of before, with no rules version (rule D5: the replay reads the logged `|t`, never the chance). A beginner's units
are unchanged until they too reach the thresholds: the unit's own estimate takes in the global level at its next own step
(`core.js` `eloStep`, `levelMove`), so a beginner who rises fast reaches them early; the trial is for units, not players.

*What is logged.* Every question whose typed chance came from the trial, typed or not, carries `|e` in its mode (`quiz.js`
`answer`, `q.trial`; `quiz|e`, `quiz|e|t`): the players who entered the trial are those with an `|e` row, and a trial
question is typed with the chance 0.3, so the `|e` rows say how often it typed them. Information only: no score, replay or
rule reads it, and the sheet keeps the mode whole (no sheet change, `docs/spec/sync.md` "Mode"). An exam question is never
flagged `|e` (its chance is `examTyped`'s): exam typed rows, a species' group exam's included (rule L9), rise with the
trial through `typedP`, but are not among the `|e` rows the reading below counts.

*The question the first log reading answers (rule L11, an effect question, so no simulation decides it).* When a player is
strong on a unit and meets typed questions on it sooner, does she stay at her aim (right minus expected on the typed trial
questions near 0), or does the typed format discourage her, above all the players who cross the thresholds early (a unit
right 3 of 3 on a global level that rose fast, which the simulator shows in every beginner run, by answer 14 to 80)?

*The reading (rule L12, declared before running).* A read-only replay of the sheet's Answers tab (the connector, outside the
repo), players as the unit, per subject. (1) The players entered: those with an `|e` row, and their first one's answer
number. (2) For each, right − expected on their `|e|t` rows (the expectation with the format offset, `sc.o`), against their
own other typed rows and their four-choice rows, and their right % on the 50 answers before and after entering (blocks of
20 against the aim, `core.js` `AIM`). (3) The share of `|e` rows typed, which should be 0.3 and is checked first: another
value is a bug. **Gate:** at least 5 players entered, each with 100 answers after entering (the form of rule L11's default,
about 1,500 answers); by 2026-12-31 whatever the log holds is read and said not to judge. **Against the trial** (to Pierre):
the typed trial questions' right − expected under −0.10 for half of the entered players, or a player whose right % falls
under her aim by 10 points or more in the 50 answers after entering; then `on: false` is one constant.

*Expected direction and cost, from the arithmetic and one same-seed run* (3 seeds × 400 coral answers, the four profiles,
the item learner: exploration, not a gate, rule L11; the simulator models no spelling or recall): the typed share of all
answers rises from 0.3 / 0.7 / 1.8 / 4.8% to 2.4 / 6.4 / 9.2 / 17.9% (beginner, lectureRA, strongRA, expert), the right %
moves by −0.1 / −0.4 / −0.3 / −0.4 points, and the `|e` rows are typed 30% of the time. With the switch off the answers are
identical to main's, row for row. A typed question costs the player a few seconds (typing, the retype step) and, when the
name is not remembered, a miss that weighs little (`pgMissW`).

### One draw weight

Which unit a question asks (`model.js` `drawW`, `weight`): drawW = 1 − x · c, x = σ(ability − genus offset) the chance
to recognise an average photo of it, c = m / (m + `ELO.n`) how sure the Elo is after m answers. Never asked: 1; badly
known or barely measured: near 1; known and measured: near 1 − x. A unit ready for its next exam question weighs 1, one
whose exam waits between two questions × 0.05; one asked in the last 4 questions × 0.1, and the same unit never twice
in a row while others exist, short of ten draws in a row falling on it (`model.js` `nextTarget`). Outside the exam the
weight is also multiplied by the unit's reach ("Within reach", below).

**"Review"** (`model.js` `level`, `shownLevel`): a shaky unit is marked Review, with an amber dot, only once it has
`REVIEW_MIN` (5) answers; before, it is still Learning, so a first session's misses do not read as failures. The game
gives a shaky unit more questions either way, as long as it is within reach.

### Within reach

A unit the player cannot answer near the aim yet, whatever photo is picked, is set aside softly, and the questions go
to the units they can answer (REE-373; Pierre, 2026-12-02 ~05:58 Manila: «si on n'a pas de photos faciles pour ces
genres, ben, il faut pas proposer ces genres dans le quiz. Il faut travailler sur les genres qui sont faciles, même si
ces genres-là sont ouverts. Pour moi, le moteur de dynamique de difficulté, il devrait s'adapter à ce cas-là»). Before
it, `drawW` gave a unit known badly the most weight; once a beginner's ability on a unit fell below its easiest photo,
the draw asked it more, the photo was still too hard, each miss lowered the ability again, and the spiral went on
(cohort of 2026-12-01, player P1: 78 of 202 answers on 7 such genera at 59% right).

- **The rule** (`model.js` `reachOf`, read by `weight`): the target a question on the unit aims its photo at, ability −
  `aimOff(k, df)` ("One difficulty controller"), against the difficulty of its easiest question (`drawPhotos` `lo`): per
  observation, as a question showing its views together shows it and the scorer counts it, on the views `photoSet` scores
  and shows it with (`model.js` `shownViews`, one place for both: a coral's colony and closer view, a two-level genus's
  colony and close-up): both, the mean of each one's easiest photo; one (a fish, a colony with the other missing; a
  colony with colony and corallites photos shows its colony photo, the corallites as the hint), that view's easiest
  photo alone, `PICKD.SINGLE` harder; none (corallites only), no such question; the lowest over the observations. Its easiest photo alone, `PICKD.SINGLE`
  harder (`one`), counts too where a single-view question can be drawn: single views at the unit's ability (`FORMAT`), or
  a calibration question on a unit held (met, not shaky); never for a beginner on a shaky unit. When even that
  question sits above the target, no photo brings the chance up to the aim. The factor is the photo draw's own targeting
  weight, exp(−z²/2), z the distance above the target over the photos' width (`calSd`): 1 at the target or below it,
  about half at 0.8 logits above it for well-rated photos, 0.02 at 2 logits.
  The rule borrows the photo draw's width (`PICKD.SIGMA`, `CAL.U`) and adds no value of its own; `REACH` (1) raises the
  factor to its power, and 0 turns the rule off.
- **The format** is the most generous a question on the unit could have at its ability (`FORMAT`): 2 plausible choices
  with the `k2` offset while it gets fewer than 2 traps, else 4 with `k4`. The opening hold's ease and the start's lean
  are left out: they lower a question's target on purpose, and would set more units aside.
- **Soft, and how a unit comes back.** Never 0: a unit set aside is still asked now and then. It comes back as its
  ability rises, which the global level lifts while the player answers the other units (`core.js` `levelMove`), or as
  its photos' ratings move. The opening path is unchanged.
- **Every path checked.** The draw (`weighted`) and the custom quiz (`customDraw`) read `weight`; a comeback draws in its
  half of the units through it too (`comebackOf`, then `nextTarget`). The exam's own weight (1 when ready, × 0.05 while it
  waits) is unchanged: a unit at its exam is within reach. A unit opened on its card and not asked yet (`openDue`) is
  asked once, as before. The rank share (`sharesNow`, `shareRoom`) still reads `drawW`. The opening hold reads the logged e,
  which leaves the format's offset out ("Per-format offsets"; the cohort reading of 2026-12-01, point d): unchanged
  here, a separate question.
- **The contrast questions** ("One contrast queue": an Again after a mix-up, a duel slipped in) follow the same rule
  (`model.js` `reachPick`), each in its own format and offset (`again`, `qduel`): the question is asked with the chance
  of the best reach of its pair's units, on a unit drawn by its reach. Otherwise the Again's pair waits in its place in
  the queue and the next pair due is tried; with none asked, this question may be a duel or a Find the X (a pair waiting
  out of reach holds neither back, where any pair queued did) or goes to the draw, and the waiting pair is tried again
  at the next question. A duel out of reach is not asked this time. Both units within reach: asked as before. A pair of
  the mimicry class (its Again or duel shows the pair's species) goes through the same gate on the photos its question
  may show: one function (`model.js` `mimDrill`) gives both the keep `photoSet` draws under (`mimKeep`) and the unit's
  easiest question over exactly those photos (`reachPick` reads it, one view per unit), so the reach and the question
  cannot read different photos. Those photos are the ones the pair's side allows (`mimSide`) that also weigh something now
  (`varOf`, `weighedOf`: `photoSet` shows no photo its unit holds back), and the easiest question over them is the
  unit's own rule (`easiestOf`, the one `drawPhotosCalc` uses for the whole draw: per observation, the views `shownViews`
  shows). A pair whose side holds no such photo now has no keep and is read on the unit's whole draw, as `photoSet` then
  shows any photo. So a mimicry Again whose photos are all hard waits like any other, whatever easy ordinary photos its
  unit has, and comes back as the ability rises (the REE-378 note, part 2). The same function over the photos that weigh,
  with no keep, is what the ordinary `lo` would read to leave out the photos `varOf` holds back at weight 0 (a juvenile a
  unit under Open Water still holds back counts today as its easiest photo); that stays a separate choice, since the
  ordinary `lo` is the data view, and the weights are the player's. Its question (rule L11, regression): does a
  mimicry Again out of reach wait, and come back? Read by the Again's waiting age once the selection record is logged;
  no simulation, since the simulator models no mimicry pair (`tools/learnsim.js`). Why: the REE-374 study measured the Again as the path that presses
  most (9 to 31% of a player's answers; for P1 24%, at 54% right, against 78% outside them): every mix-up queues an
  Again 2 questions later whatever its chance, and its own offset (`again`) is about a logit smaller than a plain
  2-choice question's (`k2`; the players find an Again harder than other 2-choice questions), so its photo must be
  about a logit easier, which a weak unit's photos often do not offer.
- **What the sheet replays**: nothing here. The draw is the app's; the sheet's replay scores the answers given, so no
  sheet change (rules D3, D4) and no rules version (rule D5).

**The question** (rule L11, mechanics): with a unit, an Again or a duel set aside while its best question is out of
reach, does a struggling beginner's right rate come back near the aim, without leaving units out for good?

**The real log** (rule L12; read-only, the Answers tab read 2026-12-02 about 11:30 Manila, 8,349 rows, with the players'
first-launch histories from the RAs and Progress data tabs and the photo statistics served then; `tools/reachsim.js
--log`, REE-378; one-step and model-based: the gate is read on the state each player was in before each answer, in time
order, not on what they would have answered next). Each player's answers go in time order, each id once, through
`core.js` `replayProgress` one at a time with that player's first-launch history as `starts`, as the sheet replays it,
and the gate of an Again or a duel slipped in (`reachPick`: the best reach of the pair, in the question's own format) is
`model.js`'s own `reachOf` run on that state. Every answer moves the progress; the Duel tab, the live game and the custom
quiz's plain questions choose apart from the draw and have no gate; the answers a deleted account left (`~deleted <id>`)
are no player. The expectation is the logged one with the format's offset added back, the comeback's recall kept outside
the sigmoid. Its limits: the exam and the learned mark are not replayed; the photo ratings are those served now; the
mimicry class's Agains and duels are read on each unit's whole draw, where the app gates them on the photos their question
may show (`model.js` `mimDrill`); the app plans a question a
little ahead, the replay reads the state just before the answer. **The draw's figures** (the share of the draw on units
out of reach before and after the rule, the draw questions asked out of reach) **are not read by this tool**: they need
the pool the draw chose among, its repeat window and its route, which the log never held, and a tool that re-derives
them keeps finding one more case. They come from REE-377's logged selection record
(the W27 design note of REE-378, #1708, step R1). The first reading of REE-373 (a one-off
script, every player replayed as "new to corals", each unit's easiest question taking one view alone) gave the same table
but for P1's gate: 72%; 70% (43) / 29% (14).

| | Answers | Right | Agains and duels: share, right | Their gate (`reachPick`): mean; right at ≥ 0.5 / < 0.5 | Hindsight right |
| --- | ---: | ---: | --- | --- | ---: |
| P1 (cohort of 2026-12-01; first-launch answer: IMR, prior 0.5) | 203 | 72% | 28%, 60% (others 77%) | 73%; 67% (45) / 33% (12) | about 75% |
| P2 (IMR) | 89 | 81% | 22%, 75% | 100% | 80% |
| P3 (new to corals) | 135 | 81% | 19%, 85% | 100% | 83% |
| Every coral player (18 with 20 answers or more; 15 with a first-launch record), the Agains and duels pooled by their gate | | | 885, 79% | 89%; by gate ≥ 0.9: 82% (672), 0.5 to 0.9: 71% (131), < 0.5: 63% (82) | |

Without the first-launch histories the same reading gives, for every player, gate ≥ 0.9: 82% (666), 0.5 to 0.9: 72%
(134), < 0.5: 62% (85): the histories change little, and P3 (new) not at all. At the first reading, by the engine's own
numbers only one of P1's 16 units was out of reach at the end (Millepora 0.39; Pocillopora 0.51 and Montipora 0.57 just
above), while three units P1 got wrong (Galaxea, Alveopora, Pocillopora) were predicted at 0.74 to 0.77 (the REE-374
study, section 4.5). "Hindsight right": each contrast question kept with its gate's chance, the rest taken at the
player's right rate on the other questions; arithmetic, not a replay. Where the change acts on P1: the Again gate (about
+3 points).

**Simulated** (`tools/learnsim.js` with the photo statistics served on 2026-12-02, 300 questions, the app of origin/main
against this one; `tools/reachsim.js --sim`). The default profiles (beginner, lectureRA, strongRA, spotty; 3 seeds) stay
near the aim with almost no unit out of reach (at most 1% of the answers), every arm alike, and a positive control (the
draw pushed towards units out of reach) did not move them: the simulator cannot see the mechanism with them. A
struggling beginner (`slowBeginner`, learning a quarter as fast; 5 seeds), right % over the run and by 50 answers
against the aim of 85%:

| Arm | Right | By 50 answers | Agains and duels: share, right | Answers on units out of reach |
| --- | ---: | --- | --- | ---: |
| origin/main | 73% | 62 73 75 77 76 74 | 29%, 82% | 4% |
| the draw's reach only | 74% | 63 75 74 78 76 75 | 30%, 84% | 2% |
| the contrast gate only | 74% | 65 66 75 82 76 77 | 28%, 87% | 2% |
| both (this change) | 73% | 65 72 71 79 76 75 | 29%, 84% | 2% |
| positive control | 72% | 63 73 73 79 72 75 | 30%, 84% | 5% |

(The two arms with the gate as built: a waiting Again holds back neither a duel nor a Find the X. Before that fix, the
gate cut the Agains and duels to 24 to 25% of the answers, the duels held back behind a waiting Again.) The arms differ
by a point or two, inside the seeds' spread; the control moved the answers out of reach (4% → 5%) and the right rate
(73% → 72%) only slightly. The simulated learner fails every unit alike rather than a few units past their easiest
photos, and its Agains are easier for it than its other questions (82% against 69%), the opposite of P1's (54% against
78%), so it does not reproduce the spiral; no unit was left out for good (an episode out of reach ended back within
reach after a median of 2 to 5 answers). These runs read the easiest question as a pair of views or one view where
the pair is missing, before it took the easier of the two, and before the photos' time terms were served; not run again,
since the simulator cannot see the mechanism. The simulator cannot decide this change (rule L11); the real log
above and real use, the change being one switch (`REACH` 0), decide.

### Selection in shadow

On every ordinary draw the device also computes what two candidate selectors would have chosen among the same offers, and
the chance of the question it serves (REE-377; Pierre, 2026-12-02 07:28 Manila, decisions 3 and 5 of the REE-374
comparison: «3 ok», «5 ok»; the design is [the note](reviews/2026-12-02-selection-record-design.md)). Nothing is served from
it: the game keeps asking what the draw above chose. Every question carries a selection record, which its answer logs
(below, "The record").

- **Where.** The ordinary draw of the photo quiz only: not a unit's cards or its first question, a comeback, an exam
  question, the custom quiz, nor an Again, a duel or a Find the X. `model.js` `shadowDraw`; `SHADOW` 0 turns it off.
- **Pure.** It reads the player's state and the draw's views, writes no seen mark, no `lastQs`, no queue and no key, and draws
  its numbers from a generator of its own (`seededRng`), seeded by the answers count and the unit served, never
  `Math.random`: the served sequence on a seed is the same with it on or off. Both selectors read `lastQs` as it stood before
  the served choice put its own unit there (`planPhoto` takes the copy), so the served unit is held back only if it was
  already among the last four.
- **The offers, the same for both.** Up to `SHADOW_K` (6) units of the list the draw chose among, drawn without
  replacement by their reach (`reachOf`, which the draw just computed: `weighted` keeps it in `DRAWN`) after the rank share
  (`shareW`); the units at their exam are left out; the served unit comes on top. Up to 4 complete questions each: its
  easiest and hardest (`lo` as above, now naming its photos for their memory; `drawPhotos` `sq`: `hi` the same rule the other
  way, and every observation's question) and `SHADOW_OBS` (2) observations at random, each at the mean of its views' photos, in the format the schedule gives the unit at its ability
  (2 plausible choices while it gets fewer than 2 traps, else 4; `reachOf`'s). The served question is one more offer, with
  its real photos and choices. At most 29 offers.
- **The chance of an offer** (`fullP`): the scorer's expectation with the format's offset, `g + (1 − g)·R·σ(θ − d − m + o)`:
  the unit's ability, the question's difficulty and photo memory (`famOf`), the format's guess rate and offset. The offer
  predictor sets the personal mix-up cost to 0 (a candidate has no choices yet). The served question's planned chance `pp` is
  the prediction its answer will be scored with (`planP`, from `SEL_V` 5): the player state's (`offerChance`, `core.js`
  `statePredict`) while the subject's state is on and its model served, else every term of today's scorer (`plannedP`,
  built by `scoreInputs`, so no term is counted twice). The selectors A and B still compare today's offer predictor across
  units. `pd` is the scorer's `e` with its offset as `holdE` reads a logged row, taken when the answer is scored
  (`quiz.js` `answer`): the state's chance itself where the state has a format part of its own ("Per-format offsets").
- **The aim.** T is `aimP`; while the opening hold eases, T' is T moved up on log-odds by the hold's ease, to T + 0.10 at
  most (`ta`). Both selectors read T'.
- **A, the soft reach weight** (`selectA`). An offer weighs `exp(−z²/2)`, z its distance from T' in logits over its photos'
  width (`calSd`), on both sides; a unit weighs its best offer × `1 + 1/√(1 + m)` (m: its answers) × 0.1 if asked in the last
  four; a unit is drawn by that weight, then its offer by its own.
- **B, the bracket** (`selectB`). Among the offers within T ± 0.10 one below T' and one at or above it are drawn, each by the
  same lift and hold-back, and the one above is taken with the chance (T' − pL)/(pH − pL): the expected chance is T'. When it
  cannot bracket, `fb` says why: `one` (one side of the band only: the closest to T' on it), `near` (none in the band, some
  within T ± 0.20: the closest), `hard` (all below: the likeliest), `easy` (all above: the least likely), `gap` (extremes on
  both sides, never paired: the safer). The sample is bounded, so these mean none among the offers sampled, not none legal. The
  `near` case and its 0.20 are this build's reading of the note's "none in the band: the closest" (a band widened once).
- **The record** (`selRec`; keys `v t ta tb r pp pd wa of g bf s0 r0 sa sb fb pl o`, in that order, a key
  with no value left out; `tb`, `of`, `bf`, `s0` and `r0` are the bracket's, "The bracket"; `g` the generator's,
  below; `o` the offers over the whole tree, "Offers over the whole tree"). `v` is `SEL_V`,
  raised by one whenever the served policy or a selector changes; `sa`, `sb`: `[unit, chance]`; `pl`: 8 characters of a hash
  of the sorted units in play (`poolStamp`), which moves only when a setting changes the pool. The ordinary draw's comes
  from the shadow (`r` `draw`). Every other question's is made when it is planned (`quiz.js` `selPlan`: `v`, `t`, `ta`,
  `r`, `pp`, and an Again's waiting age `wa`, the answers since its mix-up was queued), by the route that chose it: `open`
  (on one of the first cards, or due after its card), `again`, `duel` (one slipped into the quiz, and the Duel tab's,
  `planDuel`), `findx`, `exam` (a mastery exam question, and the ultimate exam's, `quizUltimate`: its mode's `|u` tells
  them apart), `comeback`, `custom`; an ordinary draw with a card of its own beside it is `draw` with no shadow. Its `pp`
  is the planned chance (`planP`, above), the format read from the mode the answer will carry, with a comeback's recall. A kept question
  keeps its record (`pendRec`, `pendBuild`). The answer adds `pd` and logs the record as the entry's `sl` (`recordAnswer`;
  `SELQ` holds the record of the question on screen); the sheet keeps it in the Answers' Context as `s` (`core.js`
  `selCheck`; docs/spec/answer.md "Context"), no new column. Like the shadow, `selPlan` writes nothing and draws no random
  number, so the questions and every value logged but `sl` are the same with the record or without it
  (`tests/draw.smoke.js`). Logged only: the replay never reads it, so no rules version (rule D5). Other games (live, a
  surprise card) have no record.
- **The policy versions** (`SEL_V`; rows of two versions are never pooled): 1, the served policy the record started
  with; 2, the photo memory factor in the draw capped at 1 ("Photo memory", "Spread the repeats"); 3, the reserve's
  take-back in the draw ("The reserve in the game"); 4, the bracket served ("The bracket"): from it, `sa` and `sb` read
  a question the bracket chose, and the selectors themselves are unchanged; 5, the bracket picks on the prediction the
  answer is scored with (REE-436; "The bracket", "Its chance"): `pp` and `of` are the state's chance while the subject's
  state is on; 6, the value draw served (`SERVE` 2, built switched off: "The value draw served").
- **The generator's record** `g` (REE-395 step 2, [the decision](decisions/2026-12-07-selection-record-generator.md)):
  a question the bracket builds as several offers also logs, in one text (`core.js` `genPack`, `genRead`), the
  generator's version (`model.js` `GEN_V`, left out while it is 1) and, one entry an offer, its observation tag, its
  share of the weight `photoSet`'s draw still had left when it drew the offer (the factor the chance of the offers drawn
  multiplies, from which the reader computes that chance), its chance to be
  served given them
  (`servedChances`), its photo memory bucket, and a mark on a calibration question, so a reading can weigh each
  first-met answer by both sources of randomness; `tools/studies/ree395/selrecord.js` reads them back from a row. Logged only: nothing served moves, so
  `SEL_V` was not raised for it.
- **The reading** (rule L12) is the note's section 6, its gate included; its "Context `v` ≥ `SL_SHEET`" is the script
  that keeps the record, v267, since no app gate is built ([the decision](decisions/2026-12-04-selection-record-logged.md)).
- **Cost.** About 29 predictions of a few named calls each, two weighted picks and the shortlist over reach values already
  computed; nothing grows with the history or the photos, but the once-a-data-version `drawPhotos` fill now also lists each
  unit's observations. `tools/answercost.js` holds every ceiling of `tools/answercost-budget.json` as it stands; if one fails,
  `SHADOW_K` comes down first. The record logged with each answer (about 100 to 150 characters) adds to the stored queue:
  the storage ceilings of the shortest coral history (coral:50) were raised by what it adds, about 2%.
- **The question and the checks** (rule L11): none of this changes a served question, so there is no mechanics simulation;
  the regression is the same-seed answers of `tools/learnsim.js` before and after, the unit tests (`tests/shadow.test.js`) and
  the answer cost. What the log will show, and how it is read (rule L12), is the note's section 6.

### The bracket

The rule that serves the photo quiz's questions (REE-395; [the decision](decisions/2026-12-07-bracket-served.md), with
Pierre's words; the design is study B's bracket as the comparison of the two syntheses describes it, PR #1822, sections
4.4 and 7). The engine is calibrated on its full prediction and was serving under its aim: an Again and a duel at about
0.75 for an aim of 0.85 (REE-374). The bracket aims each question's expected chance at the aim. It is a temporary
rule until the engine is rewritten (Pierre, 2026-12-07 20:41).

- **Where.** The photo quiz outside a comeback: the ordinary draw (as the shadow: no card, exam or unit due after its
  card), an Again and a duel slipped in. `model.js` `SERVE`: 0 serves the baseline rule again (one draw a question, an
  Again and a duel served as proposed), which stays the rule of the custom quiz, a comeback and the Duel tab: their unit
  draw is their own.
- **The offers.** A question is built as up to 1 + `SHADOW_OBS` complete offers: the same unit, format and choices, each
  on another observation drawn by the photo draw's own weights (`photoSet` `alt`; the first is the one draw's own, so the
  baseline's question is always among them).
- **Its chance** (`SEL_V` 5, REE-436; the status review's drift D1). Each offer's chance is the prediction its answer
  will be scored with (`quiz.js` `selPP`, `model.js` `planP`): the player state's (`offerChance`, `core.js`
  `statePredict`) while the subject's state is on and its model served, else today's full prediction (`plannedP`'s `pp`).
  Under `SEL_V` 4 the bracket read `plannedP` while the state scored, a gap measured on the real log
  (docs/reviews/2026-12-10-bracket-real-log.md section 4): `pd` − `pp` +0.015 on average, 0.059 in size, its sign the
  format's (4 names +0.038, an Again −0.024, a duel −0.023, an exam +0.078). Offers of equal chance leave nothing to pick
  and the first, the photo draw's own, is served: so it is for every offer of a fish or sea slug question while their
  served models have no part for the photo or the specimen (the fit's test has not passed one for them: #1891), and the
  bracket then decides only whether an Again or a duel is served. The corals' model reads the species and the photo
  memory, so their offers differ. The photo draw itself still aims with the photo ratings (`photoSet`), as before.
- **The target.** Ts is the aim in force (T', the opening hold's ease in it), question by question (`bracketAim`):
  nothing is carried from one question to the next, and the photo draw is aimed as ever. A running balance (the sum of
  aim − chance served, moving the next target) was built first and cut under rule W27: Codex found three faults in it
  in three rounds, each a planned question dropped or redrawn that left its count behind.
- **The pick** (`bracketPick`). Among the offers within T ± `SHADOW_BAND`, the nearest below Ts and the nearest at or
  above it are mixed, the higher with the chance (Ts − pL)/(pH − pL): the expected chance is Ts, with no coefficient. An
  exact match is taken. With one side only, the nearest to Ts on it (`bf` `one`). With none in the band: the likeliest
  when all are too hard (`hard`) or the offers lie on both sides (`gap`: never a mix of an untenable and a trivial
  question), the least likely when all are too easy (`easy`).
- **An Again or a duel** is proposed as "One contrast queue" says and is not served when all its offers are under the
  band (`bracketServes`): the Again waits in its queue, the duel gives way to the ordinary draw. It is built through
  `photoSet` as any question, so the gate sees what would be served, a reserved photo taken back included. A
  preflight that refused one before it was built (from the unit's easiest practice question) was cut under rule W27,
  after its second finding. One too easy for the band is served (the least likely offer): it
  is no question under the aim.
- **What it does not hold.** The unit of the ordinary draw is still chosen first, by `weight` with its soft reach ("Within
  reach"): a unit out of reach is asked now and then, and its question is served under the aim (`bf` `hard`).
- **The numbers.** None is new: the band is `SHADOW_BAND` and the offers `SHADOW_OBS`, the shadow's starting values,
  changed only on the real log; an Again's and a duel's proposal rules are `CONTRAST`'s.
- **The record.** `of`: the offers' chances, the first the one draw's own, which is what the baseline rule would have
  served of this question (the same photo draw on the same state); `bf`: why no offer was in the band (`hard`, `easy`,
  `gap`; none when one was). When the baseline rule would have served an Again or a duel proposed before and not
  served, `r0` is its route and `s0` its `[unit, chance]`. `tb` (the target off the aim) is no longer sent since the
  balance was cut; the sheet still keeps it. `SEL_V` 4, then 5 from REE-436 (`pp` and `of` the state's chance).
- **The question and the checks** (rule L11). Mechanics: after a miss, is the chance served at the aim?
  `tests/bracket.test.js` plays a simulated beginner under both rules, with the failure declared before running (a mean
  gap of 0.05, half the gap the diagnosis measured): the bracket serves no Again under the band and within 0.04 of the
  aim on average on the seed the test reads, for the corals, the fish and the sea slugs' settings (0.01 to 0.05 under it
  over seeds 1-8: the sea slugs' 0.053 on seed 7); the baseline serves some under the band and the
  Again 0.02 to 0.11 under the aim (seeds 1-8). After a miss, the offer served sits nearer the aim than the first offer of
  the same question, which the baseline would have served. The test plays frozen data only (`tests/fixtures/bracket/`,
  written by `tools/bracket_fixture.js`, its files respelt in the id scheme on 2026-12-11 and checked one to one against
  what they were by `tests/bracketfixture.test.js`), so no Publish and no refill of the candidate photos moves its one seed. The
  simulated player is the model's own: this says what follows from the rule, not what players learn. Regression: the unit
  tests, the draw and fish smokes and the answer cost. `SEL_V` 5 (regression, one seed, the state scoring every answer):
  every question is planned and served, the chance the bracket picks on is the scorer's `e` to 1e-9 (reading
  `plannedP` misses it by more than 0.02), no Again under the band (`tests/bracket.test.js`, a made-up model); the
  draw smoke plays 160 answers with the served models held and checks each record's `pp` against its `pd`.
- **The reading** (rule L12; players as the unit, `SEL_V` 3 against 4, never pooled): per player, the mean `pd` against
  `t`, the right rate against `t`, and the share of the questions within two answers of a miss that are an Again or a
  duel; beside them the share of `bf` `hard` and what the baseline would have served (`of`'s first chance against `pp`,
  and the questions with an `r0`). Gate, rule
  L11's default: about 1,500 answers under `SEL_V` 4 from at least 5 players with at least 100 each. What it should
  show: `pd` within 0.03 of `t` where `bf` is not `hard`, and the right rate moving with it; a claim that the rule
  teaches more is not read from this (the comparison, PR #1822, section 4.5). Read on 2026-12-10
  (docs/reviews/2026-12-10-bracket-real-log.md): fish only, one day; 1 device of the 4 read hits.
- **The reading of `SEL_V` 5** (rule L12; declared on 2026-12-11, before any row under it; step 1's reading again, on
  its columns and rules, `SEL_V` 4 rows scored by the state read beside, never pooled; per device, per subject). Gate:
  about 1,500 answers under `SEL_V` 5 from at least 5 players with at least 100 each, a subject read alone once it
  reaches it. (1) The gap: per device and per format, the mean `pd` − `pp` and its mean size; expected 0 to the
  record's rounding (0.005) wherever no format offset is served or the state has its own format part (the corals', from
  REE-472: their `pd` is the state's chance). (2) Step 1's question 1: per device, the mean `pd` − target where an
  offer was in the band, a hit within ±0.03; the count of devices that hit, beside step 1's 1 of 4. (3) What players
  meet: per device, the share of questions served in the band, and the share of the Agains and duels proposed and not
  served (`r0` on the question served in their place), against `SEL_V` 4. (4) Calibration: right − `pd` per device
  and format. The unit drawn first and the one-sided picks are PR 9's and PR 10's: not read as this rule's.
- **Cost.** One photo draw a question as before; each other offer adds one weighted pick and the read of its photos'
  terms (`offerP`: the first offer's prediction with the other photos; under the state, one `statePredict` an offer,
  about a quarter to a half of a `plannedP`'s time in Node), the offers' choices are made once, and the shadow
  reads the prediction the bracket read (under the state, its selectors read `plannedP` once more for the served offer). An Again or a duel drawn and not served costs its own photo draw before the
  ordinary one. An Again not served holds no Find the X back, so under the bracket a Find the X draws its chance before
  it reads every unit in play (`planFind` `early`). `tools/answercost.js`: every count of the eighteen states under its
  ceiling at seed 1 but the heaviest answer of the sea slugs' longest history, where a miss's questions planned again, a
  duel and its tip fall in one answer; that one ceiling was set again by the budget's rule
  (`tools/answercost-budget.json`).

### Offers over the whole tree

The engine rewrite's selection (REE-395, its PR 8; [the decision](decisions/2026-12-09-whole-tree-offers-shadow.md), with
Pierre's words; the reference model's section 6.7, in the synthesis of 2026-12-05 on the branch claude/ree-395-synthesis)
chooses among complete questions, with no unit drawn first: O, a bounded set of complete offers sampled over
the whole universe, each with the chance it was sampled with. This builds O in shadow on every photo-quiz question and logs
it; nothing is served from it, and the bracket above still serves. The value draw ("The value draw, in shadow", below) is
computed on these offers.

- **Where.** Every photo-quiz question, whatever route chose it, as it is answered (`quiz.js` `answer`, `model.js`
  `offerTag`), on the state it was answered on and before the answer moves anything: once an answer, whatever the
  planner made and dropped. Not the custom quiz, whose units are the player's limit, nor the ultimate exam. `OFFERS` 0
  turns it off.
- **The universe** (`offerCells`). Every unit met and in play, at any rank (the units in play that are ready,
  `introReadyFn`), in every format today's builders make, in five strata (`core.js` `OFF_S`): **names**, four names with
  0, 1, 2 or 3 look-alike traps (`distractors` among the units in play, as `planPhoto` gives them, and the plausible
  choices as it counts them), four cells a unit;
  **Again**, two names, for each side met of a pair the player has mixed up (the records' `conf`), the other in play and
  open, from the mix-up on and whenever it was: no queue, no spacing, no reach coin; **duels**, two names, for each side
  of a look-alike pair both met (the subject's pairs and the look-alikes from the data, as `duelPick` reads them);
  **Find the X**, for each unit met with tiles whose class has three more (`planFind`'s rule); **typed**, every unit met.
  The schedule's gates (traps by ability, the typed share and its trial, the contrast queue's spacing and chances, the
  Find the X's chance) are not read: whether an offer is worth asking is the prediction's and the value's. Left out:
  the mimicry class's pairs (their questions show only the pair's species), a unit's card (the second kind of action),
  the exams (drawn by design), the reserve's take-back and the session's photo window.
- **The sample.** `OFFER_M` (8) offers, shared out over the strata that have cells, one each in turn (`OFFER_S`'s order:
  names, Again, duels, Find the X, typed); each stratum's cells drawn uniformly without replacement, so an offer of a
  stratum of N cells that gives m is sampled with the chance m / N; its observation uniformly among its unit's that a
  question can show (one photo of each shown view uniformly; a Find the X, one of its tiles), with the chance 1 / their
  count. The numbers come from a generator of their own (`seededRng`), seeded by the subject and the answers count,
  never by the unit served: nothing is drawn first, and the offers do not move with what was served. The builders read
  `Math.random` (`distractors`), so the game's own generator is set aside while they run and given back as it was: the
  served sequence on a seed is the same with the offers made or not. The units in play are read sorted (`offerPlay`,
  `OFFER_V` 2, Codex on #1875): the offers do not move with the pool's order, so `pl` names the pool they read.
- **The chance.** The player state's when the subject's model is served (`stateM`): the same inputs as the scorer's
  (`stateQuestion`, the photos' files), the parts read without moving them (`core.js` `statePredict`, the chance
  `stateScore` gives before the answer), the computed guess when the model carries
  one, a name typed with none; with the spread of its logit (the square root of the parts' variance). With no model
  served, today's full prediction (`plannedP`'s `pp`) and no spread. A comeback's recall when the question is one.
- **The record** `o` (`core.js` `offPack`, `offRead`; [docs/spec/answer.md "Context"](spec/answer.md#context)): the
  generator's version (`OFFER_V`) and the chances' source, the universe's size per stratum, and per offer its format, its
  unit's and observation's tags (and the other unit's for an Again or a duel), its chance, its spread, the observations
  it was drawn among and its photo memory bucket. At most `OFF_MAX` (300) characters; the record's cap `SEL_MAX` is 805,
  the record before `o` plus `o` and the value draw's `vd` at their longest, and `vd`, then `o`, is left out of a record
  it would push past it. `SEL_V` was not
  raised for it: nothing served moves.
- **The question and the checks** (rule L11). Regression and mechanics, what follows from the rules alone:
  `tests/offers.test.js` holds, for the corals, the fish and the sea slugs' settings, that the universe is every unit met
  and in play in every format, that every cell is sampled and each stratum gives its share uniformly, that the offers do
  not move with what was served, that the generator writes nothing and reads no number of the game's, that the served
  sequence on a seed is the same with it or without it, and that an offer's chance is the scorer's own on that question;
  `tests/draw.smoke.js` the same in the real page, every answer's record carrying `o`. No effect is claimed.
- **Why on the device.** The offers are not a function of the answer log: the same player records (which a replay of
  the log rebuilds) give other offers when an input the log does not hold differs, which `tests/offers.test.js` shows
  for three of them. Not in the log: the units in play (the player's settings: opt-in sets, the species level), the units
  met and ready (cards shown, closed again, opened all at once; the answer clock's marks from other devices), the pooled
  pairs and the photo statistics the device last fetched (when is not logged), the first-launch answer, the IMR answer
  that labels the fish's names. In the log or rebuilt by its replay: the records (answers, mix-ups, photo memory, the
  state's parts), the answers count that seeds the draw, the times a comeback's recall reads; the content only by its
  version's hash. So an offline replay cannot rebuild them byte for byte (Pierre, 2026-12-09 20:38 Manila: offline only
  if reproducible, else 8 offers on the device).
- **The inputs' marks** ([the decision](decisions/2026-12-10-offer-inputs-logged.md); Pierre, 2026-12-10 06:05: «s'il
  suffit de rajouter les versions au journal pour pouvoir recalculer, ben oui, … si ça prend pas beaucoup de place»).
  Beside `o` the record logs the marks of those inputs (`model.js` `offerMarks`): `pl` the units in play, `ps` the pooled
  statistics held, `mt` the effective sets of the units met and ready, `md` the served model, `fl` the first-launch
  answer, `im` the IMR answer (docs/spec/answer.md "Context"), about 55 characters an answer; each such input moves its
  own mark (`tests/offers.test.js`). The tool that rebuilds the offers from the log is
  `tools/studies/ree395/offerreplay.js` (REE-462; [its note](reviews/2026-12-11-offer-replay.md)): the app of a deploy
  started as its page starts, by the shared loader, on the device's storage rebuilt from the log, the marks picking the
  units in play and met; a comeback's recall has no mark yet, and the pooled statistics are not kept. The model,
  the first-launch and IMR answers, the content and the code are then named by the log; the units met and ready stay on
  the phone, and the units in play and the pooled statistics have no version: their marks say which was read, and a
  rebuild of real rows needs them kept (the decision's open points).
- **Cost.** Made once an answer, as it is answered; the universe and its pair scores once per state (`offerUniverse`);
  the duels' pairs, the Find the X's units, each pair's label check and its pooled score once per
  data version (`offerData`), read ahead in idle time as the draw's data is filled (`app.js` `drawFillStep`, `model.js`
  `offerWarm`), so the first answer after the data version moved does not read them; a pair's score for the player once per state (`offerScores`, handed to `distractors`, which
  reads each pair once). Then for each of the 8 offers its alternatives (`distractors` for a names or a Find the X
  offer), one observation and its prediction. About 250 characters a record. `tools/answercost.js`: the figures and the
  ceilings are in `tools/answercost-budget.json`'s `about`.

### The value draw, in shadow

The engine rewrite's PR 9 (REE-479; [the decision](decisions/2026-12-11-value-draw-shadow.md), with Pierre's words): study
A's draw with its value corrected and a fallback, the third selector the comparison of the two syntheses recommends
(docs/reviews/2026-12-07-engine-reference-model-comparison.md section 4.4 and its question 8 (a); the synthesis's section
6.7), on the offers over the whole tree above. It serves nothing and writes nothing (`model.js` `valueDraw`), until
`SERVE` 2 serves it ("The value draw served", below).

- **The draw.** Among the offers a question's record holds (`o`), each is served with the chance
  U_a · e^(y · P_a) / prop(a), normalised: P_a its chance, the state's as its answer would be scored (`offerChance`);
  prop(a) the chance it was sampled with, m / N of its stratum times 1 / c of its observations (the generator's design);
  y solved at each question so that the mean chance over the draw is the aim in force, the bracket's Ts (`bracketAim`),
  by halving an interval that holds it until it stops shrinking (`valueChances`): no number is set.
- **The value** (stage 0, the state served). How much the offer's answer would narrow the predictions the objective is
  made of, the player naming a fresh specimen of each unit in play unaided (typed, no photo memory), covariance kept:
  U_a = λ_a · ι_a · h_a / (1 + h_a · V_a) · Σ_n w_n · (Σ_k s_k(a) · s_k(n) · v_k)², the fall a rank-one step of the
  state (`core.js` `stateStep`) brings to the variance of each target's logit: the state's own arithmetic, in its home
  (`core.js` `stateValue`, `stateFall`; the game reaches the state through it, never by its parts). k runs over the
  parts both questions read that an answer moves (the player's root, unit and the unit it starts from; the pooled parts
  are fixed on the device; the photo memory is left out), s their loadings, v their variances with the step's noise; h_a
  the information of the answer and V_a the variance of its logit, as `stateStep` weighs them (held to it by the
  tests). This is the comparison's correction (section 4.4, objection 1): a sum of each part's own fall changes when
  a skill is written as two parts; this does not, and it counts a pair's part only as far as it changes the naming.
- **Each term's source.** λ_a = min(1, P_a with the specimen taken as new / P_a), the discount of a repeat (the
  synthesis's section 6.7, from S4): the state's prediction with the specimen's observations read as never seen, so 1
  while the served model has no photo memory part (today's: "The player state"), and the value draw never reads the
  memory itself; ι_a = 1, the photos' ceiling, which nothing builds yet (section 6.3: 1 structurally); w_n equal over
  the units in play, no edition weights being declared (section 4: "equally otherwise"; a common factor, which the draw
  does not read); one band, no condition descriptor being built. Each question's parts are read on fresh copies of the
  records, so it reads the parts its own prediction reads and nothing is written; two questions share a part by the
  record and field that hold it.
- **The fallbacks** (the comparison's section 4.4, objection 6: study B's nearest acceptable offer).
  - `one`: offers of value on one side of the aim only, so no y exists. Each offer of value is drawn by U / prop times
    its **reach of the aim** (`model.js` `offerReach`): exp(−z² / 2), z the distance of its chance from the aim, both
    read as the logit of knowing its format asks (the guess part and a comeback's recall taken out: `offerLogit`), over
    the spread of its own logit (the state's `sd`). It is the weight "Within reach" already gives a unit under the aim
    (`reachOf`), with the state's own spread as its width: no number is set. An offer the state is unsure of keeps its
    value's weight; one it places surely far from the aim loses it. With no spread left the draw is its own limit, the
    offers of value nearest the aim, each by U / prop. That limit alone would serve the 2-choice question whenever every
    offer is under the aim, since half of its chance is the guess; with the reach the value still chooses.
  - `nv`: no offer of value (no state served, so no variance; or nothing left to narrow). The offers nearest the aim,
    each by 1 / prop.
- **Its number.** One, from a generator of its own seeded by the subject and the answers count (`VALUE_V` in the seed):
  the game's numbers and the offers' are untouched.
- **The record** `vd` (Pierre, 2026-12-11 10:18 Manila: «oui»; [the decision](decisions/2026-12-11-value-draw-shadow.md);
  `core.js` `vdPack`, `vdRead`; [docs/spec/answer.md "Context"](spec/answer.md#context)). On every record with `o`, as the
  question is answered (`offerTag`, `valueTag`): the draw's version, the index in `o` of the offer it would have served,
  each of `o`'s offers' chance to be served given them (to 0.0001) and its fallback. With `o`'s offers, their chances and
  their sampling chances, a reading can weigh each answer by the chance any of the three rules would have served it. At
  most 81 characters (`VD_MAX`), about 50 with 8 offers; `SEL_MAX` holds the longest record with it (805), and it is left
  out, before `o`, of a record it would push past. Logged only: no rules version (rule D5); an older sheet script drops the
  key and the app needs nothing back (rule D4). `SEL_V` is not raised: nothing served moves.
- **Cost.** `tools/answercost.js` (no state model served there, so the draw takes its fallback with no value): about 25
  calls an answer more, every count within its ceiling. Under a served model it reads the parts of one question per unit
  in play once an answer (`core.js` `stateValue`): about 0.4 ms a question in Node on the rated world, 40 to 65 units in
  play.
- **The question and the checks** (rule L11). Regression and mechanics, on the formulas alone: `tests/offers.test.js`
  holds that the value is the same when a part is written as two, that the draw's mean chance is the aim whenever offers
  of value lie on both sides, that it divides by the sampling chance, the two fallbacks, that the information is
  `stateStep`'s, that a photo remembered right discounts the offer and a missed one does not, and that it reads no number
  of the game's and writes nothing, for the three subjects. No effect is claimed. The reading on the real log (rule L12),
  on `vd` beside `o`, `of` and `pp`: per player, the expected chance the value draw would have served against the aim,
  beside the bracket's and today's rule's; its gate is rule L11's default.

### The value draw served

The engine rewrite's PR 10 (REE-492; [the decision](decisions/2026-12-11-value-draw-served.md), with Pierre's words):
the value draw above serves the photo quiz's questions in place of the bracket. **Built switched off**: `model.js`
`SERVE` 2 serves it (`valueOn`); `SERVE` stays 1, the bracket, so nothing changes for any player until a later step
switches it on (REE-492: after the drift study REE-485 and its refit, and the reading of `vd` on real players, REE-483's
method).

- **Where.** The photo quiz (`quiz.js` `planPhoto`, `planValue`): every question but a unit's first cards and a unit due
  after its card (the path's: a card is no offer). A comeback's question goes through the same draw, each offer's chance
  with its unit's recall. A question beside a card of its own is the draw's. A unit at its mastery exam when the draw
  asks it gets the exam's question, as when the bracket's draw asks it. With no offer (none met) the bracket's rule plans
  the question.
- **The custom quiz is the same engine on fewer units** (Pierre, 2026-12-12 06:18 Manila: «le quiz personnalisé il doit
  aussi tourner sur le nouveau moteur avec les mêmes règles que le quiz normal … la seule différence, c'est les unités
  qu'on choisit de jouer»). Its questions go through the same draw: the offers hold only the cells that ask a unit the
  player chose (`model.js` `offerCells` `ask`), and the value counts those units; the formats, the aim, the fallback,
  the brake and the record are the same. The choices and a duel's other side come from the units the player has
  unlocked, never a locked one (rule L4). No Again there either, and no mastery exam, as today.
- **The question asked is the offer drawn**: its unit, its observation's photos (the corallites as the hint where
  `photoSet` gives one), its format and its choices, from the offers over the whole tree made for this question
  (`model.js` `wholeOffers`, at the answers count it shows at). Four names with 0 to 3 traps, a duel, a Find the X (the
  other three tiles drawn as `planFind` draws them) or typed: whatever the value and the aim make worth asking. No unit is
  drawn first, no route proposes a question, no schedule gate (traps by ability, the typed share, the Find the X's
  chance) is read.
- **No Again: one 2-choice format, the duel** (Pierre, 2026-12-10 16:40 and 2026-12-11 14:51). A pair the player mixed up
  is a duel offer from the mix-up on, beside the look-alike pairs (`model.js` `offerCells`, `OFFER_V` 3): no post-miss
  trigger, no fixed delay, no queue. A miss queues nothing (`quiz.js` `answer`: `rematchAdd` is not called, so the
  feedback no longer says the pair comes back) and the queue is never read; the custom quiz has no Again either. What
  the Again did and where it goes: its trigger after a miss and its spacing (`CONTRAST.GAP`, `Q`), its reach coin, its
  waiting age `wa`, its pending kind: gone; its prompt "Again: A or B?": the duel's "Look-alikes: A or B?"; its mode
  `quiz|k2` (the state's `again` format part): the duel's `quiz|d|k2` (`qduel`); a mimicry pair's Again on the pair's
  species: a duel on the units' own photos (the offers leave the mimicry class out); the line "This pair comes back as a
  duel in a moment" and its counter (`reefid-again-told`): not shown. The Duel tab is unchanged.
- **The record** (`SEL_V` 6, read only where it serves). Made as the question is planned: `r` by its format (`draw`,
  `duel`, `findx`; `comeback`), `pp` the chance the draw read, and the offers it was drawn from with its pick (`o`, `vd`:
  `model.js` `offerSel`), which `offerTag` then keeps at the answer. The sheet's keys are unchanged.
- **Its numbers.** None new: the value, the aim and the fallbacks are the value draw's; the offers' `OFFER_M` is PR 8's.
- **Pressing a weak pair** (Pierre, 2026-12-11 14:52: «le duel peut servir à cibler des faiblesses, mais sans trop appuyer
  dessus jusqu'à ce que ça fasse mal»). The brake is the model's own. No cap is set.
  - **What brakes.** Each miss on a pair lowers the chance the state gives its questions. The draw holds the mean chance
    at the aim, so it serves a question under the aim less the further under it sits: through the tilt when the offers
    lie on both sides of the aim, through the reach of the aim when they all lie on one side ("The value draw, in
    shadow", the fallbacks). A 2-choice answer also tells the least of all formats, half of its chance being the guess,
    so its value is the lowest; and each answer narrows what the next one can tell.
  - **What it does with a weak pair.** The draw targets the pair only while its chance still sits over the aim: a strong
    player, whose other questions are too easy. Its share of the draw grows up to the point where its chance meets the
    aim, and falls with every miss after that. For a player near the aim or under it, the share falls from the first
    misses on. `tests/valueserve.test.js` holds the three cases on a made-up game.
  - **What the runs show** (`tools/value_serve_run.js`: a new player of each subject, 300 answers, three seeds, on the
    models served before the refit of 2026-12-11 and on the refit's, #1911; the tables are in #1920). After a missed
    2-choice question its pair is back within 10 questions in 6% to 27% of cases by subject: about as often as after
    one answered right (9% to 24%). Under the bracket it is 81% to 100%, which is the Again. A player who cannot tell
    one pair apart meets it as a duel 3 to 12 times in 300 answers, at most 4 times in 20 questions; the state lowers
    the chance it gives the pair, and it comes back 14 to 115 questions after a miss (the bracket: 2 to 8).
  - **What it does not brake: how many 2-choice questions are served.** Corals: 38% before the refit and 32% on it,
    against the bracket's Again and duel together at 22% to 23%. Fish: 24% and 22%, against 23% and 20%. Sea slugs:
    33% and 26% on average, from 15% to 51% by run, against 20%. The share is highest in the runs where the engine
    places the player under the aim from start to end. One pair came 8 times in 20 questions in one sea-slug run (5 at
    most elsewhere; the bracket: 2 to 6). The share comes from the offers, which hold two duels for every look-alike
    pair and for every pair ever mixed up, and from the aim.
  - **Typed questions reach a new player.** No schedule keeps them for later: the draw serves them once the engine
    thinks the 4-name questions are too easy. Corals: 6% of a new player's answers before the refit, 15% on it. Fish:
    20%, and 30% on it (8% to 53% over nine runs on its fish model). Sea slugs: 13% and 16%, up to 42% in a run. The
    bracket: 6% at most on average. With the share of 2-choice questions, it is what Pierre sees before the switch-on
    (REE-492).
  - **The model's typed chance on a unit just met rests on almost no answer** (the real log to 2026-12-11, 16,239
    answers, 17 players; the refit's model replayed on each player's history, rule L12). Today's schedule asks a typed
    question only on a unit at half progress, so the log's 696 typed answers sit on units already known: 16 earlier
    answers on the unit at the median, against 7 for a 4-name answer. Only 11 are on a unit the player had answered
    fewer than 3 times (fish, 2 players): 6 right, where the model expects 9.7. With 3 to 5 earlier answers on the
    fish (52 answers, 5 players) it expects 0.04 too much; from 6 on it is within 0.04. The 4-name answers on a unit answered
    fewer than 3 times (2,849) are predicted well (fish: 0.86 right, 0.86 expected). Too few answers and players to
    conclude; the direction is that typing a name just met is harder than the model says. The cause is in the model's
    shape: one difficulty for the typed format (the fish's, new in the refit: −0.19), estimated where typed answers
    exist, and applied unchanged to a unit just met. The draw then reads a typed question there as a little harder
    than a 4-name one, and the most informative, since it has no guess. What would fix it is a part of the model, not
    a cap: the typed format's difficulty read against what the player holds of the unit (its earlier answers on it),
    estimated by the fit and switched on by its test. That needs typed answers on units barely met, which today's
    schedule never asks.
- **The question and the checks** (rule L11). Regression: with `SERVE` 1, the questions planned and their records are
  `main`'s on a seeded run (`tests/valueserve.test.js`, pinned on `main`). Mechanics: with `SERVE` 2, every question is
  the offer `vd` names (its unit, observation, format, the duel's other unit), its chance the offer's, the record kept
  whole by the sheet; a pair mixed up before is served as a duel with no miss in the session; a pair queued as a miss
  would queue it changes nothing; a pair missed again and again is let go (above). The switched-on run
  (`tools/value_serve_run.js`: the real app on its own files, the served state models held, a new player of each subject
  answering right with the planned chance, and one who cannot tell one pair apart; the offers the draw read at each
  question against its aim) is in the PR. Its player is the model's own, so it says what follows from the rules, not what
  players learn; a run follows its first answers, and two runs of one seed still differ, so a figure is read over
  several seeds as a range. No effect is claimed.

### Which genus comes next: the progressive path

New units open by the player's results, never by a coded track (rule L3). A photo-quiz question may open a unit (its
card) only when the path allows one (`quiz.js` `planPhoto`): no opening hold, not in the floor of a visit or a comeback
(`model.js` `noOpen`), the pace allows it (`model.js` `openPace`), the last graded answer was right
(`model.js` `openRight`), the unit's gates and the rank share allow it (`model.js` `mayOpen`, `shareRoom`). It then
opens one with the chance `openChance` ("One opening rule"), drawn by `model.js` `openPick` among those not met yet:

1. a unit of a set that opens after the slate (the fish scientific genera) waits while a slate unit may still open
   (`model.js` `laterWaits`), unless the player opened everything at once;
2. the starter core first (units whose record says `first`: the fish starter families), then, for a player who ever
   answered "I'm at IMR", the units the IMR course teaches (`imrName`; `model.js` `imrSaid`);
3. a ★ unit waits for its references ("Starred genera after their reference");
4. a group partner of a unit already met comes next ("Confusion groups"); otherwise a new group or lone unit is drawn,
   then its member, each with the weight exp(−`OPEN.T` × trust × (genus offset − the lowest)) × the commonness factor
   (`model.js` `easyWeights`): the easiest first, softly, and the most common first ("Common first").

**Trusted only as far as the data goes.** `model.js` `easyTrust`: the weighed answers behind the photo ratings over
`OPEN.DATA`, at most 1 (the judged ease adds nothing: it never ranks units). Without data every genus offset is 0 and
the order is random.

### One opening rule

`model.js` `openChance` = max(0, 1 − shaky units open / `OPEN.K`): a slope, and a work-in-progress limit (nothing opens
while `OPEN.K` units met are shaky). Only units open now take a place: one closed again by "One at a time" does not.
`model.js` `OPEN = {K: 8, P: 0.6, T: 3, DATA: 300, MAX: 3, WIN: 15, STUCK: 10, STUCK_FROM: 200}`.

**Opening pace** (`model.js` `openRecent`, `openPace`): no new unit while one opened on a card in the last `OPEN.WIN`
answers has not been asked since its card, nor once `OPEN.MAX` have opened in that window: about 3 new units per 15
answers at most, whatever `openChance` says. A unit opened on its card and not asked since is asked as soon as it is
ready (`openDue`). A level's group of `INTRO.START` (4, "A level opens in a group") counts as four cards: it fills the
window, so no other card comes until its four are asked and it is out of the window (15 answers), as wanted. "Asked since its card" (`askedOpen`: an answer at or after the card's time) is what every reader
waiting for a card's question reads (the pace, readiness, the fish circle 2, the bonus offer, the all-met card): answers
given before the card (a live game's, those before a card that reopens a unit) are evidence, never its question.

### A unit stuck shaky

Once the player has `OPEN.STUCK_FROM` answers in the subject, a unit still shaky after `OPEN.STUCK` answers of its own
stays shaky (marked Review, given more questions) but no longer takes a place among the `OPEN.K`: one hard unit does not
hold the rest of the path back. Every subject.

### One genus difficulty

One estimate of a unit's difficulty everywhere (`model.js` `genusDiff`: the draw weight, shaky, the comeback's
stability, the opening's order, the bar's population): the sheet's genus offset (`?stats=1` `gd`, the hierarchical photo
Elo's shared part of its photos' difficulty: "Hierarchical photo Elo" below), alone, for every subject: the judged ease
places a photo among its own unit's photos and never ranks units ("The judged ease, within its unit"). Adding or
curating out a photo never moves it; kept for the data version. 0 before the sheet's first reply.

### Common first

The opening weight of each unit not met yet is multiplied by √((1 + cm) / (1 + the median cm of those units))
(`core.js` `commonFactor`), cm how common it is near Dauin (data.json `cm`, `tools/commonness.py` from iNaturalist;
for the fish, fish.json). No constant: the square root damps it, the median makes it relative to what is left; a unit
without cm counts as the median.

### Starred genera after their reference

A ★ genus (a look-alike on the slate that the IMR surveys do not track: rule L5) opens only once the surveyed genera its
card compares it to are met (`core.js` `starRefs`, from data.json `look`); its card names them ("★
look-alike of …", `model.js` `starNote`). The corals' build writes them on the genus's record as data (`after`:
`core.js` `starAfter`, in `app.js` `build`), and the opening reads that field on any subject's unit (`core.js`
`afterWaits`, `model.js` `openPick`): a fish or sea slug unit has none, so the rule names no subject (rule S1). Should
every unit left wait, they all open, so nothing is blocked for good.

### Confusion groups

Look-alike units open close together (`model.js` `groupsOfRank`, `groupsNow`). The units of one rank in play are
grouped the same way for every player, recomputed with the pooled statistics: first the declared look-alike pairs
merge, the most confused first, while a group stays at `GROUP.MAX` (3) units or fewer; then average linkage on the
pooled confusion score, while the two groups' mean is `CONF.TRAP` or more and the group stays at `GROUP.MAX`. Once a
group has a member open, its other members are the next openings, one at a time. A unit's mastery exam waits until its
group partners that can open are met (`model.js` `matesLeft`, `examOn`). A species unit's declared pairs are the species
its record's `look` names (`core.js` `treeSpUnits` `decl`: the sea slugs' decided species pairs, `tools/seaslug_source.json`
`lookalikes`; none for the fish), so the two species of a pair open close together; its `look`, which the confusion prior
and the sheet's replay read, already holds them (the other species of its family).

### An opening only after a right answer

A new unit must not feel like a reward for a miss: the path opens one only when the last graded answer of the subject,
in any game, was right, or there was none (`model.js` `openRight`, reading `P['~level'].h`). The opening is deferred,
not lost. A miss drops the questions planned ahead (`quiz.js` `dropPlans`), and a planned question is checked again when
it shows.

### First meeting with a genus

- **Cards.** A player starting from zero first meets `INTRO.START` units on cards (name, cover photo, ID tips) and is
  asked about those (`quiz.js` `introStart`); then new units come one at a time, each on its card, never as the answer of
  the question right after it: a unit met on a single card can be asked from `INTRO.GAP` answers on (`model.js`
  `introReady`). A level below the subject's own (species, scientific genera) starts the same way, with `INTRO.START`
  close units on cards together ("A level opens in a group"). Its record: `reefid-sync-<subject>-intro`, synced, {unit: [answers then, ready at once, time, kind]}.
  `model.js` `INTRO`: START 4, GAP 2, HOLD 1.5, SLACK 0.1.
- **Held while the player falls behind** (`model.js` `holdStep`, `introHold`): no new card while a CUSUM of how far the
  answers fall below the success the game expected (each answer's full prediction, below), less `INTRO.SLACK` an answer
  and never below 0, is `INTRO.HOLD` or more. A run of misses adds up however long it lasts; right answers pay it back by
  what they beat the expectation by; the slack keeps a player the game slightly overrates from being held for good. One
  per subject, kept on the device (`reefid-hold`, `reefid-fish-hold`…) and, signed in, rebuilt by the sheet from every
  answer of that subject since its last reset (`model.js` `holdSync`, the sheet's `hold_`; every subject, from v211,
  the real-log check in [its record](decisions/2026-11-20-one-hold-path-app.md)). While it is on the questions are easier ("Easier questions when a run goes wrong").
  **The expectation it reads is the full prediction: the logged e with the answer's format offset o** (Pierre,
  2026-12-02 07:28, «2 oui», the decision of REE-374; `core.js` `holdE`): g + (1 − g) R sig(logit((e − g) / ((1 − g) R)) + o),
  g the guess rate (`guessOf`: the mode and the choices), the share clamped to 1-99%, o the offset in the answer's scoring
  record (× its shared slope s when it says one), the way the fit reads e ("Per-format offsets"), R the recall of a
  comeback question (the record's r, 1 without one), kept outside the sigmoid as the scorer logs e, so the offset never
  lifts e past g + (1 − g) R. An answer with no offset reads its e as before, and so does one the player state scored
  with a format part of its own (its record's `b`; REE-472, "Per-format offsets"), from the script of `core.js`
  `HOLD_STATE_SHEET` on (rule D4). Since #638 (2026-11-06) the logged e leaves the offset out, so a format the players find easier
  than the app thought (2 plausible choices among 4 shown: about +1.2 logits) was expected to be answered less well than
  it was, and the hold ran short: on the first evening of the 2026-12-01 cohort, P1's hold was on for 44 of 203
  answers on the logged e and 98 on the full prediction (REE-376, rule L12: the real log read through the connector and
  replayed with the app's own code, the sheet's `hold_` giving the same final hold as the device; REE-191's reading found
  the same 44 and 98). The device (`model.js` `holdRead`, in `holdStep` and `holdSync`) and the sheet (`Code.gs` `hold_`)
  sum the same function over the same entries, so every device and the sheet give the same hold. The app reads the full
  prediction from the script version `core.js` `HOLD_SHEET` on (rule D4: `holdSync` takes the reply's own `v`, `holdStep`
  the last version seen); before it, and for an older script, the logged e. No progress moves (rule D5): the hold decides
  only when a card opens and how far the photos aim lower, so there is no rules version. The Open all offer's own sum
  (`o.h`, the same `holdStep`) reads the same expectation; the comeback's sum (`comebackStep`) is its own and unchanged.
- **"I've had the IMR lecture": Open all** (`model.js` `introAll`): on the first cards and in My progress, one tap
  opens every unit the lecture teaches (`UNITS` core: the corals' slate, the fish circle 1) without cards; the bonus
  genera and the later fish circles still open one at a time.
- **Back to one at a time** (`model.js` `backDue`, `introBack`): after Open all the same CUSUM runs from 0; once it
  reaches 2 × `INTRO.HOLD`, a card offers "Keep them all" or "One at a time", which closes every unit Open all opened
  until the path opens it again on its card, its progress kept. Offered once.
- **After a break**: no unit opens during the floor of a new visit or a comeback ("Comeback after a break").
- **Choices among the units met**: the wrong choices come from units met first ("What a question shows"). The Duel tab
  and the other games open nothing ("One progression path for every game").

### One progression path for every game

Only the photo quiz opens units (its cards, the ★ rule). Every other game (the Duel tab, the custom quiz, Learn's
drills and lab games) draws from the units the player has unlocked, met on the path and ready (`model.js` `unlocked`),
and opens none (rule L4); wrong choices may name any unit, as the quiz's do. A live game asks the trainer's set; its
answers on units not unlocked count and open nothing (rule L4): the unit is marked closed (`model.js` `introLive`: the
mark of One at a time with no time) until the path opens it on its card, with its answers.

### The first-launch question

One forced choice per subject with IMR content (`SUBJECTS` `start` `member`: the corals and the fish), on the welcome card before the first question, or on a
card before the next quiz question for a player who skipped the welcome: "Are you in IMR's Research Assistant programme?"
(rule L10; the words, `app.js` `MEMBER_Q`). It is not a level question: the level is the engine's to find from the
answers (study PR #1902, REE-456: the engine alone follows the player as well as the question did after answer 20). Its two answers are kept as the record's existing ones, in
`reefid-sync-<subject>-start` (`core.js` `startKey`), synced, with their history, so a replay uses the answer in force at
each answer (`model.js` `startSet`, `startMerge`; `core.js` `startUnion`, `MEMBER`): yes is `imr` (read by `model.js`
`imrSaid`: the IMR units first, the IMR names, the IMR fish genera from Open Water), no is `new`, the default player's
start (p 0). A yes keeps the `imr` answer's prior, `core.js` `CHOICE.opts` p 0.5, the level `playerStart` shrinks a unit
never answered towards, as every IMR answer had.

**What the former level answer drove, and what does it now.** The start level (p 0, 0.5, 1.25) stays only as the prior of
a stored answer, so every old record replays as before (rule D9). The basics module offered first to "new" is now offered
to every new player of a subject that has one, before the first cards, with the skip button «Nah, I know it all already
😎» (`quiz.js` `basicsOfferShow`). The first cards' "Had the IMR lecture? Open all" box is shown to every player (its own
rule, `introCard` `all`). The mystery tiles follow one rule for every subject and player (`progress.js` `mysteryOf`). The
fallback check at 40 and 60 answers (its cards "lower" and "higher", the silent ease) and the answer inferred
at 50 answers are gone; a record that holds their fields (`w`, `v`, `hd`, `wt`, `fb`, `ease`, `via` inferred) keeps them,
unread except `ease` (the variables in force, `startEff`) and `fb` (`imrOf`). The fish names step is asked, for every
player, in the place of the Scientific names offer card, when the player's first family reaches Advanced
([cards.md](spec/cards.md#the-names-step)). The opening's
pace (`openPace`, `OPEN.MAX`) is unchanged: it waits for the engine's certainty (REE-474).

### Comeback after a break

Time is used here and only here (rule L1): progress, mastery and ability never decay. A break is expected to have cost
some recall, and the first answers after it measure how much.

- **Recall** t days after a unit's last answer (`s.at`), FSRS's power curve: R = (1 + F · t / S)^C (`model.js`
  `recallOf`). **Stability** S, in days: from `FSRS.S0` to `FSRS.S1`, log-linear in x = σ(ability − genus offset) (1
  once learned), times `FSRS.G` for each further day the unit was answered right (`s.dd`: spaced days count, not answers
  in one sitting; `model.js` `stability`). `model.js` `FSRS = {F: 19 / 81, C: -0.5, S0: 0.4, S1: 15.7, G: 2.5}`.
- **Rust**: the right answers the break is expected to have cost, summed over the units answered and not closed
  (`model.js` `rustOf`, `rustNow`, `cbPlay`: a live game's units before their card start no comeback). A comeback starts at a new visit (an answer `SESSION.GAP`, 30 minutes, after the last) whose gap
  left rust.
- **Its questions** (`model.js` `comebackOf`): units answered right, the surest half until one is right in this
  comeback, then the most rusted half; the player's usual choices; photos aimed at ability + ln R; no card, duel, exam
  or calibration question; logged `|c`. The answer's expectation and miss weight take the recall.
- **It ends by the answers** (`model.js` `comebackStep`): a CUSUM like the opening hold's, each answer allowed the rust
  it repairs plus `INTRO.SLACK`. **The comeback's tolerance**: that slack keeps a player slightly below expectation
  from staying in it for good.
- **A new visit opens nothing at first**: during the first `COMEBACK.FLOOR` (10) answers of a new visit, and during a
  comeback, no unit opens (`model.js` `noOpen`). Neither applies with fewer than 2 units answered right. The opening hold
  counts every comeback answer with the expectation it really had.

Kept on the device (`reefid-comeback`); the times per unit (`s.at`, `s.dd`, `s.dl`) are in the synced progress.

### One contrast queue

The "Again: A or B?" after a mix-up and the look-alike duels slipped into the photo quiz are one kind of question, a
2-choice contrast of a look-alike pair, under one rule (`quiz.js` `CONTRAST = {P: 0.1, GAP: 2, Q: 3}`):

- A mix-up in the photo quiz queues its pair (`quiz.js` `rematchAdd`: up to `CONTRAST.Q` pairs, the oldest first; a pair
  already waiting is not queued twice; with the queue full the oldest pair waiting out of reach gives its place, and with
  none waiting a new mix-up waits for its next miss). Its **Again** comes
  `CONTRAST.GAP` questions after the mix-up, on a unit of the pair met and ready, when it is within reach ("Within
  reach": `model.js` `reachPick`); else the pair waits in its place, the next pair due is tried, and it is tried again at
  the next question.
- With nothing queued (or only pairs waiting out of reach), a question becomes a **duel** with the chance `CONTRAST.P`, on a pair picked as the Duel tab picks
  (`quiz.js` `duelPick`: the player's own mix-ups still made weigh × 3, pairs players often confuse and the classic
  look-alikes × 2), both units met and ready, never the pair of the previous contrast question. Not when the question
  opens a unit, not in a comeback, and only when within reach (`reachPick`, as the Again; else no duel this time).
  Logged `quiz|d|k2`.
- Two contrast questions are at least `CONTRAST.GAP` questions apart. Duels come from the first answers on.

**"Again: A or B?" rated as 2 choices**: an Again or a duel is scored with k = 2 (logged `|k2`), its photo aimed for the
target with 2 choices, in its own format (`again`, `qduel`).

**Under the bracket** ("The bracket"; the photo quiz outside a comeback) the rule above says when an Again or a duel is
proposed, and the bracket decides: the question is built as several offers and is not served when all of them are under
the band around the aim. An Again not served waits in its place, as a pair out of reach does. The duel's pair is drawn by
`model.js` `pairWorthFn`, its two units' draw weights times the pair's confusion score for this player (`confOf`), in
place of the steps × 3 and × 2. The custom quiz and a comeback keep the rule above as it is.

**Where the value draw serves** (`SERVE` 2, built switched off: "The value draw served") there is no Again and no
queue: a pair mixed up is a duel offer the draw weighs, and nothing of this section is read, in the custom quiz as in
the photo quiz.

### Look-alike duels slipped into the photo quiz

The duel of "One contrast queue": a pair from the subject's look-alike pairs (`UNITS` pairs: for the corals the
declared look-alikes, Millepora's and the bonus genera's with the slate look-alike the Coral Finder names) and the
look-alikes from the data, never two units of one label (`model.js` `choiceNames`). A right answer counts for the duel
achievement as one in the Duel tab or a right Again does (`core.js` `contrastQ`).

### Find the X slipped into the fish quiz

One name, four photos: the player taps the one that shows it. Only for a subject whose units have tiles (the fish's
square crops around the fish, `UNITS` tiles; none for the corals; the sea slugs declare the same `tiles`, and play it
since their photos carry the animal's box and its tile, Q437: 2,037 tiles in 79 genera on 2026-11-21) and only on units of the subject's own rank
(`quiz.js` `planFind`). It takes the contrast slot: the chance `FIND.P` (0.05), spaced as the contrast questions,
never with a card, in a comeback or with a mix-up queued. The unit and its three others are met and ready, the
look-alikes first (`model.js` `distractors` with every trap); each photo drawn as the quiz draws a unit's, among its
tiles, answered only once the four are in (`quiz.js` `qGate`). Scored as a quiz answer with 4 choices: the photo of
another unit tapped is a miss on the unit asked and a mix-up of the pair, never that unit given (REE-26 point 11 a;
"The genus wrongly given in the Elo"); logged `|f` with the photo tapped (`pa`). A subject or player with no tile draws exactly as without it.
The prompt names one fish, so a family says its singular: "Find the Puffer", never "Find the Puffers" (the key's labels are
plurals; `fish.json` families `sing`, REE-490, Pierre, 2026-12-11 14:36: «Find the *Puffer* ?»); a label that names two groups
has none and the prompt is worded around it ("Find one of the Tunas & Mackerels"). `quiz.js` `findAsk` says it for the
planner and the kept question, `app.js` `unameOne` / `unameArt` (`core.js` `unitSay`) for every unit of every subject; the
verdict reads "it's a Puffer" the same way.
It is a format of its own, `find` (`core.js` `fmtOf`, `analysis.js` `FORMATS`): its photo is aimed with the `find`
offset and the answer scored with it, and the sheet fits that offset on Find the X answers alone, never in `k4`. Today
it counts 0 wherever it is played, as every format offset does for a subject the sheet does not rate (`model.js`
`pfmt`); it applies once that subject's format offsets are read.

**On the species** (`quiz.js` `planFind`, `findRank`): Find the X is also asked on a species (rank `species`), by its
common name or by its scientific name, once it is a unit in play, met and with a tile. The unit and its three others
are of its own kind of name (`model.js` `rankKind`: never a species by its common name beside one by its scientific
name, nor a family or a genus), each from the units in play (`distractors` with `wide` false, so no unit of the rank
outside the pool or the custom selection takes a place). The scientific genera keep their usual questions. The prompt
is the one name; a scientific name's question shows no common name (the quiz's `sc` display is a choice's label, and
this format has none). The share stays `FIND.P` of the questions that could be one; the draw, the scoring, the log
(`quiz|f` at the rank `species`) and the exam are unchanged. The format offset `find` is the subject's one, fitted on
the families' and the species' Find the X answers together.

### The Duel tab when the hold sets in

The photo quiz eases its questions while the opening hold is on; the Duel tab keeps drilling the same pair, but eases
its photos the same way (`model.js` `holdEase`). The first time in a duel run that an answer takes the hold's sum from
below `INTRO.HOLD` to `INTRO.HOLD` or more (`quiz.js` `reliefNote`, `reliefDue`), the next break at Next offers a step
back: compare the two side by side, mix in other units (the photo quiz), or keep drilling. At most once a run (from the
page's opening until it is left), no numbers on it, an out-of-game prompt like the others (`quiz.js` `reliefArm`).

### Custom quiz: the photo quiz on the genera the player picks

The photo quiz limited to the units the player picks among those unlocked (`model.js` `customOf`, `CUSTOM`; at least
`CUSTOM.MIN` (2); `quiz.js` `quizCustom`), with every rule of the photo quiz but these:

- **The unit asked** (`model.js` `customDraw`): any selected unit, weighed as the quiz weighs the units met; no opening.
- **The wrong choices** (`model.js` `customChoices`): from the selection first, with the quiz's rules, so a selected
  look-alike group drills itself; under 4 units, topped up from the other unlocked units. Scored with the choices really
  shown: the look-alikes among them decide the plausible k.
- **No mastery exam** (rule L9): the selection may hold none of a unit's look-alikes, so passing there would prove
  nothing; the exam comes in the photo quiz.
- **A comeback** runs there only when at least 2 of its units were answered right.
- **A reminder of the path, once**: after `LEFTN.AT` (100) custom answers since the last photo-quiz answer, while units
  may still open and the hold is off, a card says how many new units wait in the Quiz (`quiz.js` `LEFTN`).
- **Picking**: by IMR group, or **My mix-ups** (`model.js` `mixClusters`: the player's own confusions clustered, the
  heaviest pair first, at most `CUSTOM.CLUSTER` (6) units a cluster; the declared look-alikes weighed by the pooled
  score for a player with no mix-up yet). Logged `quiz|s`, rated as any photo-quiz answer.

### What the players say about the difficulty

Now and then, at a natural break between an answer and the next question, a one-tap question (`quiz.js` `pulseAsk`,
`PULSE`; its bank `core.js` `PULSEQ`: too easy or too hard, the flow channels, harder photos, fun, frustration,
boredom; asked in rounds, never the same wording twice in a row). First after `PULSE.FIRST` (35) answers, then every
`PULSE.EVERY` (40), twice that after a "Not now"; never early in a session (at least `PULSE.SESS_N`, 15 answers,
and `PULSE.SESS_MS`, 5 minutes, into it). In every subject (an engine feature, Pierre, 2026-11-19), in the photo quiz or the Duel tab;
the admin reads each subject's answers apart, by the page each was given on. The out-of-game prompts (the sign-in card, this question, the cards about which units are in play) are at least
`PROMPT.GAP` (10) answers apart and never shown over a card (`quiz.js` `PROMPT`, `promptOk`). The answer goes to the sheet as an event with what the game knew then (mode, answers this visit, recent right
%, level, units met); the showing and "Not now" are logged too, for the response rate. Nothing in the game changes with
it.

### Logged for the admin's player journey

The mode of each answer says what the question was ([spec/sync.md](spec/sync.md) "Mode"; what each counts:
[spec/quiz.md](spec/quiz.md#what-each-mode-counts)); the cards keep their kind and time; Open all and the back card
keep their choice. The admin's player journey reads them.

### Millepora and the bonus genera

Millepora (fire coral, not a hard coral but on the IMR benthic slate: `core.js` `BENTHIC`) counts like a slate genus in
the games and the progress. The bonus genera (`core.js` `BONUS`: Coral Finder genera common at Dauin with a look-alike
on the slate) are opt-in: offered once, by a card, when every slate genus has been asked; ⚙ Bonus genera turns them on
or off any time (off keeps their progress). Once on they open like the others, one at a time. They count in the global
progress (rule L6, Q445 A): the headline % is the mean of the bars of every game genus (`core.js` `gameOf`, `app.js`
`UNITS` `scale`, `scaleUnits`), the slate's and the bonus genera's, for every player, opted in or not, so a player who
leaves them off tops out below 100%; the mean over the slate alone stays as the IMR slate score (`UNITS` `slateName`,
`progress.js` `slatePct`). No genus's bar moves with it: rules version 14 only makes every device take the replay once.
The simulations' shown % (`tools/learnsim.js` `shownPct`, `tools/ratedworld.js`) stays over the slate.

### The domain-score bar

A unit's bar is the share of all its possible photos, easy to hard, the player would name right, one photo alone and
typed, as far as **their own answers on that unit** have shown: never the global level, never another unit. It is the
IRT domain score (Bock, Thissen & Zimowski 1997) over the unit's photo population (random-item IRT, De Boeck 2008: a
photo's difficulty d ~ N(the sheet's genus offset `gd`, `DOM.TAU`²), so adding photos moves no bar), estimated as the
posterior expectation on a grid of abilities ([engine algorithms review](reviews/2026-11-06-engine-algorithms-review.md)
§14; `core.js` `domStep`, `domUpdate`, `domScore`, `domBar`):

- **The grid**: `DOM.LO` + i × `DOM.STEP`, `DOM.N` points (−4 to 6: the abilities and photo difficulties the game meets,
  with room for the prior).
- **The prior**: N(`DOM.M0`, `DOM.SD0`²) for a unit never answered: most players start a unit not knowing it (the
  game's ability floor `ELO.lo` is −1.5), and a broad 1.5 lets an expert's first right answers on hard photos lift it
  within a handful. `DOM.TAU`, the spread of a photo's own difficulty around its unit, comes from the hierarchical photo
  Elo study (`model.js` `PDIFF.EASE`); `DOM.SINGLE`, one view alone being harder (`model.js` `PICKD.SINGLE`).
- **Each own answer** multiplies in its likelihood, format-aware (guess rate 1/k, none typed; the format's offset and
  the shared slope as inputs), with the photo's difficulty, memory and mix-ups as the game scored them, and the recall
  after a break. With a logistic likelihood a miss can only move the posterior down (monotone likelihood ratio): the
  caution comes from the prior, not from a lower bound (θ − z SE rose after a miss). Before each own answer the
  posterior drifts by `DOM.Q` (in ability standard deviations: the process noise of a Kalman filter, Glicko's growing
  deviation), so old answers fade and a unit learned late is credited.
- **Stored** at each own answer: the log posterior on the grid (`s.dp`, relative to its top, 2 decimals, clipped at
  −`DOM.CLIP`) and the bar (`s.ds`). The bar moves only when the player answers or a replay rebuilds it, never when the
  photo statistics change, and only the answer's way: a right answer never lowers it, a miss never raises it.
- **Zero for a unit never answered**: below a knee at `DOM.KNEE` × the prior's own domain score (or halfway to 1 for a
  very easy unit) the bar is a straight ramp from 0 at the prior's score, so it reaches every value up to 1.
- **The unit given in a mix-up is a false alarm** (`core.js` `faOf`): naming n for another unit's photo says the player
  answers n too readily, not that they fail on n's photos. The bar reads Pr = H − FA (two-high-threshold corrected
  recognition; signal detection theory separates the two): H the domain score, FA the times n was given for another
  unit's photo (the other records' `s.conf[n]`) over the questions where n was a possible answer (offered, the other
  records' `s.off[n]`, or any typed question on another unit of its rank, `P['~level'].tyk[rank]` − `s.ty`), 0 with no
  such question. A Find the X names no unit for another unit's photo: its share of `s.conf` and `s.off`, counted again
  in `s.fc` and `s.fo`, is taken off both (REE-26 point 11 a). `core.js` `barOf` = min(0.95, max(0, `s.ds` − FA)).

`core.js` `DOM = {LO: -4, STEP: 0.5, N: 21, M0: -2, SD0: 1.5, TAU: 0.5, SINGLE: 0.5, Q: 0.1, EX: 0.85, KEEP: 0.8, CLIP: 30, KNEE: 2}`.
The dynamic bar runs from 0 to 95%; every consumer reads it through `core.js` `barOf`, `examOpen` and `keepsMark`. The
exam opens at `DOM.EX` and only the exam takes the unit to 100%; a learned unit keeps its mark while its bar stays at
`DOM.KEEP` (about one miss below `DOM.EX`) or above. A record these rules have not rebuilt (no `s.dp`, until the
sheet's full replay reaches the device) keeps its moving average `s.pg` (`pgOf`, `PROG`; rule D4).

**The levels** (`model.js` `MASTERY`, `LV_AT`, `lvStep`): named points on the bar, a diver's ladder: Snorkeler under
50%, Open Water from 50%, Advanced from 80%, Divemaster from the exam's entry (`DOM.EX`, 85%, with pair coverage),
Instructor once the exam is passed (learned, `s.mx`). `model.js` `LV_AT = [0.5, 0.8, DOM.EX]`.

### Progress (moving average) and mastery

**The mastery exam** (rule L9; `model.js` `EXAM = {n: 5, gap: 8}`, `examOn`, `examReady`, `examSet`). It opens on a
unit once its bar (H − FA) reaches `DOM.EX`, it has been compared with each of its declared look-alikes the player can be
asked, either way, offered together or mixed up (pair coverage: `core.js` `looksLeft`, `model.js` `examLooks`), and its
confusion-group partners that can open are met; a unit whose record says `noex` has none of its own (a species has its
group's: "The species' group exam"). Then
`EXAM.n` questions on it are slipped into the photo quiz, unannounced and counted nowhere on screen, at least
`EXAM.gap` other answers apart (recognition, not short-term memory). Each is as hard as the game gets: one photo alone,
the hardest of its view, the views taking turns, 3 look-alike traps; an observation of the player's reserve never shown
to them first, else an observation never shown, else the least seen of those never answered right (`model.js`
`examSet`; "The reserve in the game"). `TYPED.exam` of them are typed
("Typed questions"). All right, with a right answer on each variant group the unit has (`model.js` `examPassed`,
`varLeft`): the unit is learned, 100%. Any miss on the unit, or the unit given for another, ends the exam; it starts
again from the entry. On the bar, each exam question passed fills a fifth of what is left to 100%, at most four of them
before the exam is passed (`core.js` `scoreOf`). Never in the custom quiz. The sheet's replay keeps the same counts
(`core.js` `MX_EXAM = {n: 5, typed: 2}`, checked against `EXAM` and `TYPED` by the tests).

**Keeping the mark** (`core.js` `keepsMark`, `model.js` `mxKept`): a learned unit stays learned while its bar stays at
`DOM.KEEP` or above after a miss (about one miss below the entry): a single slip does not take it away, a second one
before right answers bring it back up does, and the exam comes back. Tested only at a miss, in the game and in the
replay alike.

**The former moving average** (`core.js` `PROG = {A: 0.15, M: 0.8, LOOK: 0.5, OLD: 0.67}`, `pgStep`, `pgOf`): a record
not yet rebuilt under the domain-score rules (no `s.dp`) keeps `s.pg`, an exponential moving average of its answers
weighed by what each proves (`core.js` `pgRightW`, `pgMissW`, `pgMemW`; Pelánek & Řihák 2017; the simulation behind A
0.15 and M 0.8: the [notebook](archive/learning-notebook.md)): a right answer s.pg += A · w · (1 − s.pg), w from the
choices (`model.js` `pgWeight`); a miss s.pg −= A · w · s.pg, w in full on a photo at the player's level and less on a
harder one (a miss on a very hard photo does not mean the unit is badly known, and a miss must not cost more than it
proves). Each point is harder to earn than the last, a run of right answers on easy choices tops out lower than one
against look-alikes, and the bar follows the recent answers. A record without `s.pg` (BKT's estimate) is recomputed from
its last 10 results in order (`s.h`), from 0, a right answer weighed `PROG.OLD` (2/3, the middle weight: what it proved
is not known); simulated, that is close for a beginner and below the live value for a strong player (10 right answers in
a row give 0.65, 77% on the bar), so no unit enters the exam on old answers alone. Its bar is 95% × s.pg / `PROG.M`, its
exam opens at `PROG.M` and its mark keeps while s.pg ≥ `PROG.M` × (1 − `PROG.A`). A replay under the current rules
rebuilds such a record; for a subject the sheet does not replay on the device, the record is rebuilt from its own
counts, silently, once (`model.js` `domRecalcAll`, `core.js` `domFromCounts`): signed-in devices keep no log of the
answers the sheet has confirmed, and players cannot read the sheet's log, so the rebuild works from what every copy of
the record holds, its right and wrong answers (`ok`, `ko`) and the order of its last 10 (`h`). The earlier answers are
spread evenly, rights among misses, then the last 10 in their order, each on a photo of the unit's average difficulty
(its genus offset, one view alone) among k choices: approximate (each answer's photos, format and memory are not kept),
deterministic, the same on every device. A false alarm (this unit named on another unit's photo) adds a 0 to `h` and no
`ko`, so `h` keeps at most `ko` of its zeros, the latest (an own miss invented on an earlier zero would count a false
alarm twice). A learned mark passed under the model before the moving average (Bayesian Knowledge Tracing, a record with
neither `s.pg` nor `s.ds`) is dropped (`core.js` `afterBkt`).

### The log, the only reference for progress

The answer log is the reference (rule D9). The sheet replays each player's whole log under the rules in force
(`core.js` `replayProgress`, `replayedOf`; "Full replay" below), whenever a rules version is added (`core.js` `RVS`, the
fish's `FISH_RVS`, the sea slugs' `SEASLUG_RVS`; rule D5), and every device adopts the replay once (`sync.js`
`replayAdopt`). The replay's record of a unit and its answer count win over the saved copy, also when the copy holds
more answers; a unit the log has no answer on loses the answers the copy counts. The level's answer count follows the
log the same way (rules version 15, fish 7, sea slugs 4); the app's checkpoints count on an answer clock of their own
(`model.js` `tally`; [the design note](reviews/2026-11-09-level-count-checkpoints.md)). The replay counts each answer
id once, also when the log holds one twice (rules version 16, fish 8, sea slugs 5; REE-351). A wrong Find the X tap
replays as a miss on the unit asked and a mix-up of the pair, never as the unit tapped given (fish 9, sea slugs 6; the
corals' 17 marks the answers scored once their photos are in; REE-26 point 11 a, REE-338, REE-343). There is no floor:
a bar may go down.
A recalculation is silent, a learned mark taken away included (rule D6), and every leaderboard follows at once (rule D8).

### Fish on the same model

The fish run on the same engine, with no fish-specific code (rules L6, S1); what differs is data and `SUBJECTS` and
`UNITS` settings.

- **Unit**: a family of the reef fish identification book (`f:Damselfishes`), IMR's name shown beside its own; later the
  scientific genera and the species. The wrong choices start in other groups of the identification key (as coral growth
  forms) and the look-alikes come in as a family is learned. One photo per question.
- **Circles** (fish.json, a family's best species' circle; `app.js` `treeGate`): 1, the families the IMR course teaches;
  2, open once every circle-1 family has been asked; 3, the families beyond the course, offered by a card once circle 1
  reaches its gate (its Entries component at 55%, or, without the global score, the plain mean at 50%:
  `core.js` `SUBJECTS` `gate`, `TREE_GATE = {c3: {entries: 0.55, mean: 0.5}}`; `app.js` `treeC3`), open on the player's yes (or in My progress any time), offered again
  `OPEN_AGAIN` (200) answers after a "Not now" (on the answer clock, `model.js` `tally`), then never. Every circle counts in the progress, open or not.
- **Winks**: an unmistakable fish (a whale shark) as a rare surprise card in the photo quiz, its name among 3 absurd
  choices: never counted anywhere (logged with the mode `WINK_MODE`, which every reader of the log leaves out). Wink i is
  due from `WINK.AT[i]` answers and at least the gap between the first two after the last one (`quiz.js`
  `WINK = {AT: [200, 400]}`, `winkDue`), once per player across devices.
- **No level-change card** at 40 and 60 answers (`startFb` false), and no one-tap difficulty question.

### Fish: the starter core and judged photos

- **The starter core**: the families whose record says `first` (fish.json `start`: the Butterflyfishes, Angelfishes,
  Damselfishes and Surgeonfishes) open before any other (`model.js` `openPick`).
- **Fish photos judged**: every fish photo carries a judged ease from 1 (hard) to 5 (very easy) (judging/FISH.md). It is
  the photo's prior before any answer: its unit's offset + (its unit's mean ease − ease) × the subject's `calib.ease`,
  fading as answers come, weighing `PDIFF.W` answers (`model.js` `photoDiff`, `easeMid`, `PDIFF = {W: 5, MID: 3}`;
  "The judged ease, within its unit" below). The weight is **one
  shared value, 0.3 logit an ease point** (`core.js` `CALIB.ease`; "The judged ease weight, measured" below), read by
  every subject whose photos carry a judged ease: today the fish and the sea slugs. A subject may set its own in its
  `SUBJECTS` `calib` only with a declared reason (rule S1); none does. The corals' photos carry no judged ease, so their
  prior has no ease term. Its mean over a unit is 0, so every unit opens by its offset and commonness, never by its
  photos' ease; within a unit the easy photos come first; no photo is ever walled off.
- **The first questions on a unit** lean towards its easy photos: the target sits `calib.early` logits lower, fading as
  `PDIFF.W` / (`PDIFF.W` + the answers on it) (`model.js` `photoSet`). The fish's `calib` = {ref: 3, early: 1.5, u:
  0.25, pool: 30}; the sea slugs' the same with pool 20; the corals keep the shared `core.js`
  `CALIB = {ease: 0.3, ref: 1, early: 0, pool: Infinity}`.

### The judged ease weight, measured

The weight 0.3 is the centre of the range the fish answers support (0.2–0.4; the REE-85 study,
`docs/reviews/2026-11-23-fish-ease-vs-answers.md`, "Experts and response time"; the decision:
`docs/decisions/2026-11-23-judged-ease-weight.md`). It is shared by every subject with a judged ease: the sea slugs'
answers have not measured it (below), and nothing gives them a reason to differ. On held-out players (the study's model with the format offsets and
the ability's scale refitted, 9 players), the next-answer log-loss against no photo prior was +0.0007 a nat at 0.5 (4
players of 9 better) and −0.0008 at 0.3 (6 of 9).

**The real log replayed** (rule L12; the Answers tab read-only, 3,513 fish quiz answers of 9 players, 2026-11-06 to
2026-11-22): each answer's logged expectation re-scored with the ease's part of its difficulty at 0.3 instead of 0.5
(the part as the game used it then, fading with the photo's answers after the served ratings). Paired log-loss
0.3 − 0.5, players the unit (mean of the players' means, 95% t interval, exact sign-flip p). The first row was the
declared replay; the two below it were added after seeing it (exploratory). The sea slugs: 168 answers from 2
players (165 of them one player's, within one hour of 2026-11-20), too few to judge with players as the unit: not
measured.

| Replay | All answers | Players better | p | Ease 1-2 | Ease 4-5 |
| --- | --- | --- | --- | --- | --- |
| Ability as logged | +0.0049 [+0.0017, +0.0081] | 1 of 9 | 0.01 | −0.0266 (9 of 9) | +0.0111 (0 of 9) |
| Ability following the difficulties it met | −0.0043 [−0.0066, −0.0020] | 8 of 9 | 0.01 | −0.0426 (9 of 9) | +0.0021 (1 of 9) |
| Each arm's level per player refitted | −0.0018 [−0.0032, −0.0004] | 8 of 9 | 0.01 | −0.0229 (7 of 9) | −0.0006 (7 of 9) |

Calibration, observed right against expected (z per answer), each arm's level per player refitted:

| Ease | Answers | Observed | Expected 0.5 | z | Expected 0.3 | z |
| --- | --- | --- | --- | --- | --- | --- |
| 1-2 | 588 | 0.920 | 0.876 | +3.39 | 0.904 | +1.34 |
| 3 | 575 | 0.894 | 0.889 | +0.41 | 0.898 | −0.32 |
| 4-5 | 2,350 | 0.865 | 0.874 | −1.30 | 0.865 | +0.05 |

- **As logged, the app under-predicts every fish answer** (expected 0.819, right 0.879): a level error, the same at
  every ease. Holding that ability fixed, 0.3 lowers the expected success of the ease 4-5 photos (two answers in three)
  and so scores worse; 0.5's steeper slope partly hid the level error there. As logged, the gap observed − expected
  runs from +0.13 at ease 1 to +0.02 at ease 5 with 0.5, and stays at +0.07 to +0.11 at every ease with 0.3: the ease
  part of the error is gone, the level part remains.
- **Once the ability follows the scale it is stepped against** (its shift the mean change of the difficulties the
  player met before on the unit: a first-order stand-in for replaying the Elo) or each arm's level is refitted, 0.3
  predicts better for 8 players of 9, and the hard photos' excess (ease 1-2) shrinks. Both are approximations of what
  the app would have done; neither replays the draw, which would have asked other photos.

**The simulation** (rule L11, level 2, on GitHub runners; 0.5 against 0.3 on the same seeds; the fish only:
`tools/learnsim.js` has no sea slug subject in either world). The rated world with
`--app own` (the judged-ease prior alone; under `--app truth` the weight has no effect), normal photos, 10 seeds per
profile × 3,000 answers, one profile per check (the five-profile check was cut at 16 pairs):

- **Primary, declared before running: answers on photos under ease 4 in answers 1-1,000, up**: clear in the cut
  five-profile check (16 pairs, 13 up, stratified sign-flip p 0.002): beginner 111 → 156, lecture RA 271 → 301.
- **Held**: true knowledge (up early: beginner +0.025 at 300), the global score (+0.9 to +1.8 points at 1,000 for the
  beginner, the casual diver and the lecture RA), units met, units at Open Water and families at Advanced (up to +3 at
  1,000), the share under ease 4 before Open Water (+0.03 at most, the margin +0.05), and the expert in every
  guardrail.
- **Breached: the bar's under-claim shrinks early** (E = bar − D\*, margin +0.03): beginner −0.53 → −0.48 at 300 and
  −0.46 → −0.39 at 1,000, casual diver +0.05 at both, lecture RA −0.29 → −0.23 at 1,000; E stays well below 0 and
  is the same by 3,000. Likely (not measured): a miss weighs less on a photo rated above the player's level
  (`core.js` `pgMissW`), and the very easy photos, where a beginner's misses fall, are now rated less easy.
  **Unclear**: the longest plateau (casual diver, strong RA), the first unit at Open Water (lecture RA +2, strong RA
  +6.5 answers), the strong RA's score at 3,000 (−0.6).
- **The heavy-tailed photos** (`--dist tail`, cut at 15 pairs: "the measure cannot tell"): the same pattern, E up at
  1,000 for the three weaker profiles, nothing else breached.
- **The app world** (5 seeds × 300 questions): its learner reads a photo's true difficulty from the app's own estimate,
  so the change changes that world too. As run, breached: the beginner and the casual diver reach their first unit
  at Open Water 28 and 20 answers later, the lecture RA has 3.8 units fewer at Open Water at 300 and a plateau 9
  answers longer. With the true difficulty held fixed for both arms (exploratory, run after seeing that): in a world
  where an ease point is worth 0.5, 0.3 is slower to the first Open Water (beginner +16, casual diver +10), E rises
  for the casual diver and the strong RA and the beginner's plateau is 16 answers longer; in a world where it is worth
  0.3, 0.3 is faster (−16, −63) and only E rises (casual diver). The direction follows whichever world is true; the
  real log points to about 0.3 within a family.

### The judged ease, within its unit

A judged photo's prior is centred on the mean judged ease of the unit asked, not on the scale's middle (`model.js`
`easeMid`, `photoDiff`; the decision: `docs/decisions/2026-11-26-judged-ease-within-unit.md`): the unit's offset +
(the unit's mean ease − the photo's ease) × 0.3. One rule for every subject and every rank (rule S1): a fish family, a
fish genus or species, a sea slug genus or species each centre on their own photos (the reserve included); a photo
shared by a family and its genus is centred on the unit asked. The corals' photos carry no judged ease. Its mean over a
unit is 0, so a unit's difficulty is its offset alone (`genusDiff`), learned from answers as every coral genus's
already is, and the units open by their offsets and commonness, never by their photos' ease.

- **Why.** The rubric judges a photo against its own taxon's reference look ("Judge what the photo shows, not the
  species": judging/FISH.md, judging/SEASLUG.md), so a clear photo of a hard family is a 5 as is one of an easy family.
  On the fish answers (the REE-85 study, 3,349 family questions, 9 players), the ease ranks photos within a family
  (−0.22 logit a point [−0.39, −0.18]) and predicts nothing between families (−0.03 [−0.15, +0.04]). Below the family,
  nothing measured: there the rule rests on the rubric.
- **The level is the sheet's.** A unit's mean prior was (3 − its mean ease) × 0.3; it is now its offset. The sea slug
  photos average ease 3.58, so their units start about 0.17 logit harder than before; the fish (2.89) 0.03 easier.
- **The real log** (rule L12; the fish answers of 2026-11-06 to 2026-11-22 as REE-240 prepared them, 3,349 family
  questions of 9 players; `tools/studies/ree241/replay.py`): each answer's logged expectation with the ease's part at
  0.3, centred on the scale's middle (unc) or on the family's mean ease (cen). A fish family is its own unit, so this
  holds for this rule's family questions. These are the answers REE-85 found the between-family null on: a
  consistency check, not an independent test. Genus, species and sea slug answers are too few: not measured.

| Replay | cen − unc, all answers | Players better | p |
| --- | --- | --- | --- |
| Ability as logged | −0.0022 [−0.0034, −0.0009] | 7 of 9 | 0.02 |
| Ability following the difficulties it met | −0.0007 [−0.0011, −0.0002] | 8 of 9 | 0.01 |
| Each arm's level per player refitted | −0.0012 [−0.0022, −0.0002] | 7 of 9 | 0.04 |

- **No effect simulation** (rules L11 and L12, set aside by Pierre, 2026-11-26 09:16: «on a tellement peu de données
  réelles sur les nudibranches que toutes les simulations du monde ne pourront pas savoir si c'est ok ou pas. Je
  propose de juste implémenter sans simuler. Et de revenir simuler une fois qu'on aura un nombre suffisant de
  réponses»). Regression checks only: the prior's unit tests (`tests/priordiff.test.js`), same-seed `learnsim` runs on
  the corals and the fish against main (PR #1571), the smokes and the answer cost. A first build centred each photo on
  its family's mean (the same level); its app-world runs (`tools/studies/ree241/out`) found the level alone delayed the
  sea slug beginner's and casual diver's first unit at Open Water by about 26 answers and lengthened the lectureRA's
  plateau by 14. That is the cost to expect until real sea slug answers move their offsets; it is measured again once
  they exist.

### Fish: easy, reference-like photos first, whoever took them

The order a unit's photos are met in, where an order matters (the card's photo, the lists, the sheets: `core.js`
`easyRank`): reference-level photos first (`core.js` `refLevel`: judged 4-5 with the reference look: profile, whole,
good light, true colours, sharp, one kind of fish; never its route in), then by ease, then the most reference-like
(`core.js` `refScore`), then a fixed hash of the file name, never by who took it (rule P1). In the draw a
reference-level photo never seen weighs `calib.ref` (3) times more.

### The fish draw in big pools

A fish family may have hundreds of photos. A photo nobody has answered is trusted to 0.5 logit, the photos' own spread
around their unit (`calib.u` 0.25 instead of `CAL.U`), so the judged ease leads the targeting while answers are few, and the draw's floor is
shared over `calib.pool` (30) observations (`model.js` `drawFloor`), so a pool of 1,000 photos favours its easy ones as a
pool of 30 does.

### Rarely under ease 4 before Open Water

Until a unit reaches Open Water (`LV_AT[0]`), its photos judged under `RARE.E` make at most `RARE.SHARE` of the photos
drawn, whatever their number (`model.js` `rareCap`, applied last, to the choice of the observation and of its photo):
no wall, they still come, rarely. `model.js` `RARE = {E: 4, FEW: 12, SHARE: 0.1}`. Only on units of the subject's own
rank (the fish families, the sea slug genera: `model.js` `rareOn`); photos with no judged ease (every coral photo) are
never capped.

- **The floor of the rotation** (`model.js` `rareHard`). A unit with fewer than `RARE.FEW` observations at ease 4 or
  more rotates its `RARE.FEW` easiest observations' worth instead. The observations at the last ease this reaches share
  what is left of the `RARE.FEW` equally: each counts easy for that share and hard for the rest; under that ease, hard.
  - So the rotation holds max(`RARE.FEW`, the easy observations) observations' worth of weight, or the whole unit
    when it is smaller. An easy photo added takes one share from those at the last ease, never all of them.
  - Example: 2 easy adults and 20 observations at ease 3: the 20 share the 10 places left, each half easy.
  - Why (REE-197: docs/decisions/2026-11-21-rare-few-floor.md): the former fallback, a bar on the 3rd easiest that
    rotated every observation at its ease, took a family from its 12 observations at ease 3 or more to its 3 easy
    adults when a third was judged.
- **Observations, not photos** (REE-189: docs/decisions/2026-11-21-rare-few-by-observation.md). The easiest are
  observations the draw can show at full weight, each by its easiest such photo. A variant its unit still holds back
  and a second photo of one observation do not count.

### Juveniles and colour phases on their unit's mastery

A variant is a slice of a unit's photos that asks the same name: its juveniles, its sexes and colour phases. It has no
progress of its own: it comes as the unit asked is mastered.

- **The kinds** (`core.js` `varKindOf`, `VAR_KINDS`): `jE` an early-class juvenile (its family's class A, or named in its
  early list), `j` any other juvenile, `jL` a late-class one (class B, or named late), `ph` a sex or colour phase.
- **The ramp** (`core.js` `varRamp`, `VAR_AT`): a variant photo weighs 0 in the draw below its kind's `from` on the
  unit's bar, then rises in a straight line to full weight at `full`. `core.js`
  `VAR_AT = {jE: [0, 0], j: [0.5, 0.8], jL: [0.8, 0.8], ph: [0.5, 0.8]}`; a family may override a kind on its record
  (fish.json `varAt`). Weights only: the prior and the scoring are untouched.
- **Never a wall**: nothing is held back on a unit with fewer than `PICKD.VARIETY` (3) observations at full weight
  (`model.js` `varOf`; `core.js` `VAR_FULL`).
- **"Learned" asks each variant group** (`core.js` `VAR_GROUPS`: juveniles, sexes and colour phases): the exam is passed
  only once each group the unit has, released by its mastery, has a right answer; while one is left the exam draws that
  group's photo (`model.js` `varLeft`, `examSet`). The sheet's replay applies the same rule from the log (`core.js`
  `varLeftOf`, `treeVarTable`), so a learned mark whose unit has a group with no right answer is taken away for every
  player at once (rules D8, D9), silently.

**Juveniles and colour phases in stages** was the first build of this path, replaced by the ramp above; its measured
record is in the [notebook](archive/learning-notebook.md).

### The mimicry class

A photo of a species a source says resembles another one comes in once the player has met the species it resembles,
so the trap arrives with its explanation. Why and who decided: the
[decision record](decisions/2026-11-18-variant-classes.md).

- **The pairs** (`tools/fish_lookalikes.json`, hand-kept; `tools/build_fish.py` `lookalikes` checks it and writes
  `fish.json` `lookalikes`): two species of the game, the kind (`resembles` where a source says one resembles the other;
  `confused` for a plain confusion), the stage of each side that resembles (`juvenile` or `all`), the sources that state
  the resemblance (their quotes kept in the hand-kept file) and the marks that tell them apart on a photo: our words, at
  most 80 characters, no digit, never the word "mimic" (a resemblance is a source's claim, FISH_PATH.md), each with its
  sources. The build stops on a mark with no source or quote, a digit, the word mimic, a species out of the game or a
  source never used.
- **In the draw** (`app.js` `mimLay`; `model.js` `MIM_AT`, `mimIn`, `mimOf`, `mimAt`, in `varOf`): the family of each
  resembling species carries its entries (`mim`); a photo of that species at the stage that resembles weighs a ramp on
  the bar of the unit asked: `MIM_AT.met` [0.5, 0.8] once a unit of the species it resembles (its species unit
  `s:<id>`, its genus or its family) is met (`introduced`), `MIM_AT.alone` [0.8, 0.8] while none is, so the photo never
  waits on a unit the player may never open. It replaces the photo's class timing. A pair inside the unit asked holds
  nothing back (two blennies asked as their family: the photo asks the same name as its model), and the unit asked and
  its home never count as the model met. The variety fallback holds as for every variant.
- **The draw only**: the photo's kind and its group for "Learned" stay its phase's (`core.js` `varKindOf`, `varUnit`,
  `varLeftOf`): a resembling juvenile is in the juveniles' group, a resembling adult in none. The sheet's replay and the
  learned marks do not read the class; at the exam's bar every photo of the class is in.
- **The card** (`quiz.js` `mimArm`, `mimShow`, `mimPics`, `mimCardOf`): the first question that shows a photo of the
  class brings its pair's card at the break at Next, before the juvenile card, on the same conditions: the two species
  side by side (named as the player sees them first, `cnFirst`), the marks with their sources, "Resembles" with the
  sources that state it, the credits. Once per pair and subject (`subjDev` `mim`, `TOLD` `mim:<subject>-<pair>`),
  cleared at sign-out (rule D7).
- **The out-of-region warning** (`fish.json` species `region`: why and its sources; `tools/fish_lookalikes.json`
  `regional`): a photo of a species whose look varies by region, taken outside the Philippines (`loc` `world`), never
  shows on the card; the card takes the form met here first (near Dauin, then the Philippines), or waits, and shows the
  two photos that compare best (`core.js` `comparePair`, rule P8), each enlarging on a tap in the one viewer. Every card
  photo shows one subject and no watermark (the judged flag `w`). The photo stays in play.
- **The pair drilled** (FISH_PATH.md "Look-alikes at any rank", view 2; the build's choices:
  [decision](decisions/2026-11-19-mimicry-pairs-drilled.md)), per photo, never a declared pair of the two whole units
  (no `look`, no confusion prior, no opening group); a mix-up there counts in the player's own record of the two units,
  as any mix-up does:
  - **A trap** (`model.js` `mimUnit`, `mimTrap`; `quiz.js` `planPhoto`): a question whose photo is of the class puts the
    unit of the species it resembles at the rank asked (its family, genus or species unit) among the choices, met and in
    play (in the custom quiz, selected), in the place of its weakest trap, so the question keeps the traps `trapsFor`
    gave; only on a question with a trap at all (the exam's included), never typed or with its unit's own card. It
    counts as plausible there (`plausibleK`, the logged `|kN`) and as a look-alike among the choices (`pgLook`).
  - **Its duel** (`model.js` `mimPairs`; `quiz.js` `duelPick`): the two families, once the pair's card was shown, with
    the classic look-alikes' weight (× 2), in the duels slipped into the photo quiz and the Duel tab.
  - **Its Again**: a mix-up of a photo of the class with the unit it resembles queues the pair's id with its Again
    (`quiz.js` `rematchAdd` `mim`).
  - **The pair's species**: a duel of the pair or that Again shows, on the resembling side, a photo of the class, on the
    other the species resembled at its stage (`model.js` `mimSide`, `mimDrill`'s keep), never, as on the card, a photo
    taken outside the region of a species flagged regional; only while that side's draw holds one now (`drawHas`), else
    any photo of the unit. The same function gives the reach's view of that question, so a pair whose photos are all
    hard waits out of reach like any Again ("Within reach"; a mimicry Again may wait).
  - **Its Find the X** (Q416 c; `quiz.js` `mimDecoys`, `planFind`): on the unit of the species a pair resembles (the
    model's: Angelfishes, or its species unit), one of the three others is the unit of the species that resembles it, its
    tile a photo of the class, in the place of the weakest trap (`model.js` `mimTrap`); the model's own tile is the species
    resembled at its stage while its draw holds one now (`mimSide`, `drawHas`), else any tile. Only with the resembling unit
    in the list, met and ready, with a tile of the class its draw holds now, and no pair inside the unit asked; the
    pair's card is not waited for (as the trap's: the first question that shows a photo of the class brings it). The
    decoy counts as a look-alike among the four (`pgLook`, logged in `sc`: no rules version), and a decoy tapped queues
    the pair's id with its Again (`quiz.js` `answer`, `mimUnit` on the four tiles). Dormant until photos of the class
    carry a tile (`fish-game.json` on 2026-11-21: the resembling species of M1-M5 and M7 have none, M6's two).
- **Its marks after a mix-up** ([decision](decisions/2026-11-19-mimicry-marks-feedback.md)): a miss that takes a photo
  of one species of the pair, at the stage that resembles, for the other species' unit at the rank asked, either way
  (`model.js` `mimMix`; in Find the X, the photo tapped taken for the name asked), makes the feedback sheet's one line
  ([spec/quiz.md](spec/quiz.md) "The feedback sheet") from the pair's marks (`quiz.js` `mimMarks`, `fbLine`): the first
  mark of each side, the photo's species first, each species by the name the player sees first, as on the card, "(juvenile)"
  after it when the pair names that side's juveniles (its `st`, never the mark's words): "Pacific mimic surgeon
  (juvenile): A scalpel on the tail base, as every surgeonfish · Pearl-scaled angelfish: A large spine at the lower edge
  of the cheek", their sources small after it (`mimSrc`); a side with no mark left out, a pair with no marks keeps
  the usual line. More opens on the pair's other marks, then the units' own pair line. The feedback only: the draw, the
  scoring, the Again and the log stay as above (no rules version). Any tree subject's pairs take this path (`mimLay`).
- **Not built yet** (ROADMAP "Look-alike pairs between species"): the reverse trap, family
  pairs, the Look-alikes deck for every subject, the admin's ⚠ badge and its lift, the feature frames' default.

Its level-1 checks are in the [notebook](archive/learning-notebook.md) ("The mimicry class: the level-1 check", "The
mimicry pairs drilled: the level-1 check").

### The reserve in the game

Each player has a reserve of their own, in every subject, for an honest mastery exam (rule L9): per unit with an exam,
up to 15 observations asked by their exam first, counted like any answer, logged `|h`; others practise on them
([spec/reserve.md](spec/reserve.md)). Only from a real surplus (at least 8 per species and 30 per unit left in
practice), never Pierre's own photos, a reference-level one or a card's, never by route or source (rule P1). The unit's
difficulty counts them. **Never at the game's expense**: practice takes a species' reserved observations back as
soon as this player has no other never-shown observation of that species in the draw's photos (`model.js` `takeBack`), so the
reserve only orders a species' new photos and never makes practice repeat one; an answer on one taken back is practice,
not logged `|h` ([the decision](decisions/2026-12-05-reserve-take-back.md)). Checks: the
[notebook](archive/learning-notebook.md).

### Fish: scientific genera, the first step of branch B

The scientific genera of every circle's families are units too (`core.js` `treeGenSets`, `app.js` `treeGenera`): a
photo, then genus names, the sibling genera as look-alikes. Offered to every player as an opt-in set; once on, each
genus opens once its family is at Advanced (`app.js` `sciOpen`). A player who ever answered "I'm at IMR" gets the IMR
genera without the offer, each once its family is at Open Water, whatever the names rows say (a declared exception: the
course teaches them; the row's Off keeps them, `app.js` `autoOf` and the set's `keep`). **Families met first**: while a slate family may
still open, the genera wait (`model.js` `laterWaits`). Their share of the questions follows "The rank share".

**Do the genera delay the families?** Measured read-only on 2026-11-20 (rated world, fish, `--app truth`, learner
`count`, 5,000 answers; the offer accepted against declined, paired by seed; docs/reviews/2026-11-20-fish-remeasures.md
"The family levels and the genera"). The old delay of about 900 answers is excluded: from the 5th family at Advanced to the
25th, the mean paired differences run from −67 to +89 answers, and no row's 95% interval (5 paired seeds, about ±1.24 sd, so ±55
to ±170) reaches past +240. A smaller delay, up to about 250 answers, is not excluded: an interval's half-width is not a bound on
the delay. The paired differences, in answers, mean (sd):

| nth family at Advanced | beginner | lecture RA |
| --- | --- | --- |
| 5th (fq80a) | +19 (98) | −67 (137) |
| 10th | −17 (87) | −62 (134) |
| 15th (fq80b) | +17 (60) | +5 (94) |
| 20th | +22 (45) | +55 (135) |
| 25th | +89 (119) | +13 (102) |

The 30th family is too noisy to read (sd about 700). Accepting changes what fills the share below the families (genera
in place of species by common name), not the families' own share (64% against 64% at answers 1,001-2,000, beginner).
Beyond reach of these runs: whether a real player's genus answers also teach the family (each simulated unit has its own
knowledge, so any delay seen is dilution) and the app world (the run was cut at its budget). An IMR player's genera
without the offer sit outside the rank share (`app.js` `shareFree`); they take 15% of the lecture RA's answers 301-1,000
and 9% of 1,001-2,000, mostly before the 5th family is at Advanced. Against an arm with `shareFree` empty (10 paired
seeds x 3,000 answers), they delay the lecture RA's 10th family at Advanced by 99 answers [59, 139], the 15th-25th by
about 150-200, consistent with their taking those answers (other effects not ruled out), the shown score unchanged;
where both arms got there by 3,000 answers, the IMR genera reach Open Water 500-850 answers earlier
(docs/reviews/2026-11-21-sharefree-arm.md).

### Fish: the species level, step 1, by common name

One unit per species (`core.js` `treeSpUnits`), named by its common names: the main name shown (the IMR name for a
player at IMR), any listed or regional name right when typed. For each family at Advanced, its species met and the next
one in the family's commonness order open (`app.js` `spPlay`; fish.json `cmi`; the next four while the level opens its
group: "A level opens in a group"), at the opening's usual pace and within the rank share. A species never answered starts from its family's ability; it has no mastery exam of its own (`noex`): it is learned
through its family's group exam ("The species' group exam"), and its bar tops out at 95% until then. On (the sheet replays
the species units; no gate left).

### The species' group exam

A species unit (`app.js` `treeGenera`: `exam: 'group'`, with `noex` kept for the reserve's unit list, and `sibs`) has no
exam of its own: it is learned with the other species under its parent, the family for the common names, the genus for the
scientific ones, the fish's and the sea slugs' alike (rule S1: one engine; the corals have no species). Q395; the design:
[the species exams](reviews/2026-11-23-fish-species-exams-design.md) §3; the decision:
[the species group exam](decisions/2026-12-02-species-group-exam.md). `model.js` `grpSet`, `grpNext`, `grpNeeds`,
`grpPassed`, `examOn`, `examReady`, `examTyped`; `quiz.js` `recordAnswer`.

- **The set** is the group's species at their entry (`examOn`: the bar at `DOM.EX`, pair coverage, the confusion group
  met, not learned): a species that reaches its entry joins it, one learned leaves it (the rolling set, Pierre, 2026-11-26).
- **The questions**: the exam asks the species of the set that still need it, one at a time, the least recently asked
  first (`s.ex.at`), at least `EXAM.gap` answers apart for the whole group, on the answer clock. A species needs it while
  its box is not ticked and no qualifying answer waits on today (a second right answer the same day would tick nothing), or
  while a variant group has no right answer (`varLeft`, Q391 b). Each question is the mastery exam's: one photo alone,
  reserve first, then never shown, then least seen (`examSet`), asked unannounced and logged `|x`; it is typed at the unit's
  usual share (`typedP`). Such a question ticks the box whatever its photo (the box's rule above). Once every box is
  ticked and no variant group is left, but the group lacks its typed answers (below), the exam goes on with typed questions
  (`grpNext` asks the species asked least recently, `examTyped` types the question), the gap as for any.
- **The pass**: every species of the set has its box ticked, no variant group is left, and at least `TYPED.exam` (2) of
  the group's exam answers were typed and right (rule L9 kept for the group exam, Pierre, 2026-12-03 07:49 Manila: «ok»;
  `grpPassed`, `grpTyped`: the typed answers kept on the set's `s.ex.t`, checked after each right answer on a species of
  the group). The whole set is then learned together (`s.mx`, 100%, Instructor), with one toast for the group. There is
  no minimum number of questions beyond that (Pierre, 2026-11-26: «ok»): a box needs right answers on two different days,
  which already proves memory. A miss on a species unticks its box and ends its `s.ex`, its typed answers with it; the
  rest of the exam goes on, and a learned species keeps or loses its mark as any unit's (`keepsMark`).
- **The bar** moves as a unit's does: each right exam question fills a fifth of what is left (`s.ex.k`), learned makes
  it 100%.
- **The gate** (rule D4): the exam waits for the sheet script that replays the boxes (`model.js` `EXAMS_SHEET`, v255,
  `examsOn`); before it a species has no exam, as before. The reserve is unchanged (`core.js` `reserveOf` still skips
  `noex` units).
- **The simulation**: the rated world moves a day every `--per-day N` answers (`tools/ratedworld.js`; none by default),
  for the boxes need days; it keeps the box and the group's pass as `quiz.js` does.

### Species by their scientific names (step 2)

The fish and the sea slugs (`core.js` `SUBJECTS` `names`; docs/reviews/2026-11-18-species-step2-plan.md): one unit per
species by its scientific name (`sci:s091`), a tree of its own beside the common names' (Pierre, 2026-11-18: "2 arbres
pédagogiques indépendants"). It hangs from its genus (Q397): for each genus in play at Advanced, its species met and the
next one in the genus's order open (`app.js` `sciPlay`; the next four while the level opens its group), within the rank
share at the genus level; a genus out of play
brings none, their bars kept (Q402 A). A species never answered starts from its genus's ability; no exam of its own (`noex`): its genus's group exam
("The species' group exam", Q395). A question's choices and typed names stay among the scientific names (`app.js` `kindRank`). The display
schedule on the unit's own bar: the common name under each scientific name below Open Water, the share of scientific
names alone rising from 0 to 1 up to Advanced, then alone; typed, the usual typed share (`app.js` `sciShow`; starting
values). Typed, the species' own common name or its genus alone is a smaller fault (Q394 A: `app.js` `sciPart`, `core.js`
`PART`), never a gain. On (the sheet replays them; no gate left), both subjects.

### The rank share

A unit that hangs from another (its record's `parent`: a fish genus or species from its family) may open and be asked,
but the units hanging from one level together take a share of the questions set by how much of that level the player
masters (`model.js` `sharesNow`, `shareW`, `shareRoom`): m, the share of the parent level's units in play at their
threshold (`shareAt`, else `LV_AT[SHARE.AT]`, Advanced), and cap = m^`SHARE.POW`. At most that share of the draw goes
to the units hanging from the level, and one more of them opens only while their share is under it. `model.js`
`SHARE = {AT: 1, POW: 2}`. Never capped: the slate, the coral bonus genera, a unit the subject frees (`app.js`
`shareFree`), a unit whose parent is no unit of the game.

### A level opens in a group

Pierre, 2026-11-20 (sea slugs: «aucun intérêt de n'ouvrir qu'une seule espèce et puis demander de l'identifier parmis
d'autres espèces pas ouvertes. Au minimum 4 espèces proches ouvertes»; fish: «il faut au moins 4 items ouverts avant de
commencer à poser des questions. Sinon c'est juste trop facile»; rule L4). A level below the subject's own (its class,
`model.js` `rankKind`: a fish scientific genus, a species by its common or by its scientific name, a sea slug species)
starts as the subject does: `INTRO.START` (4) units on cards together, the question right after on one of them, the
others asked next (`openDue`), so its first questions stand among units opened, never one unit among three never seen.
One engine, no subject named (rule S1); the base (the families, the coral and sea slug genera, the coral bonus genera)
is unchanged.

- **Close units in play** (`app.js` `lvlNext`, in `spPlay` and `sciPlay`): while the level holds fewer than
  `INTRO.START` units met, a parent at its threshold brings its next `INTRO.START` units in its order, not the next one
  alone (a family's scientific genera all come at its Advanced already: `sciOpen`).
- **None before the group can open** (`model.js` `lvlNeed`, `openFresh`): the level needs `INTRO.START` less those met,
  never more than it has with a photo (a level of fewer opens them all: none waits for good). While fewer than that are
  ready to open, each within the rank share as before (`shareRoom`), none of it opens. **The bound on the delay**
  (integrator's call, declared before measuring): the first unit of a level asked no more than 2x later, in answers,
  than before. Waiting also for the share's room for all four at once breached it (rated world, fish, one seed per
  profile, 3,000 answers: the first species 1.2x to 6.9x later, the strong RA's 215 → 1,473 answers), so the declared
  fallback holds: the four open together as soon as each would have had room alone.
- **The group** (`openGroup`): the unit the opening draws (`openPick`), then the units of its class nearest to it, its
  parent's first, then its grandparent's, then any, each drawn as the first cards are (easiest and most common first).
  Shown as first cards (`quiz.js` `introShow`: "The next questions are about these 4", no Open all), recorded as first
  cards (kind `s`, ready at once: no new stored value), and held as a card of the path (`q.lvl`: the opening hold, a right
  answer first, the visit's floor). It fills the opening's window ("Opening pace"); the milestone card (the first species)
  shows on its first card. Every other game sees the four at once through `unlocked()` (rule L4).
- **The rest at once** (`model.js` `levelTop`, from `quiz.js` `introStart`): a level holding units met but fewer than it
  needs (a group left half-way by a reload, a record from before the groups) gets the rest at once, as the subject's
  first cards are completed, from what is ready to open.
- Then the level goes on as before: one unit at a time, at the rank share; the wrong choices of its questions come from
  the units met first (`distractors`), so from the group's.
- Read per level, not per parent: a later parent's first unit is asked among units met of other parents. The other
  reading (each parent opening four of its own) is in ROADMAP.

### Fish: species order, the commonness index

Within a family the species come most-met-first: fish.json `cmi`, a weighted mean of field counts near Dauin, the IMR
cheatsheet's most sighted and iNaturalist's distinct observers around Dauin, shrunk ring by ring
(`tools/fish_commonness.py`; method and sources: docs/FISH_PATH.md "Species order: the commonness index").

### Fish: the global score, built

The fish headline % is one score over the whole path (`core.js` `treeScore`, `treeScoreTree`; `SUBJECTS` fish `score`):
the families on the trunk, every species of those families on the branches, each species weighted by how common it is
near Dauin (`core.js` `rankWeights`: 1/√ of its rank by distinct Research Grade observers within 40 km,
`present.dauinU`: observers, not observations, so a few keen photographers of one species do not weigh), a family by the
sum of its species'. The species with no unit of their own are packed by genus and circle (their weights summed: the
same score, a shorter tree for the sheet); with the scientific species level on, those that leave a pack round their
weights apart by about 1e-6 of the raw score. Per species: C = the mean of its common names' bars, S = max(its
scientific name's bar, `half` × its genus's bar), credit = a C + b S + (1 − a − b) C S; raw = `entries` × the families'
weighted mean + (1 − `entries`) × the mean credit; shown as 100 × raw^`pow`. `core.js` `TREE_SCORE`: `{entries: 0.25, a:
11 / 15, b: 0.8, half: 0.5, pow: 0.5}`. A species with no common name at all counts its scientific value alone. Every unit
keeps its own bar; this only adds them up. The leaderboard ranks by it, and the circle-3 gate reads its circle-1 Entries
component. **The same tree for every subject with species units** (rule S1;
[the sea slugs'](decisions/2026-12-04-seaslug-score-tree-core.md)): the trunk is the units the game plays from the start,
at the subject's unit rank (the fish's families, the sea slugs' 78 genera), and the weights read the tree's own area when
it names one (`present.area`, the sea slugs' observers over the Philippines), as the commonness `cm` does. The sea slugs'
206 species have no common name (Q369), so each is credited S alone; their genus counts on the trunk and as the half
credit of its species, so their Genera component equals their Entries one. Every genus and no species gives 79%
(√0.625, Q257), every genus and species 100% before the cap. It is their headline %, their board's and the admin's
([the switch](decisions/2026-12-04-seaslug-score-switch.md): `app.js` `TREE_UNITS` `tree` for every tree subject), with
two bars on My progress, Genera and Scientific names. **The ultimate exam's cap** (Q395; [the decision](decisions/2026-12-03-ultimate-exam-core.md)): the % shown
stops at 99 (`core.js` `ULT.cap`, `ultPct`) until the ultimate exam is passed (the level record's `um`); once passed it is
100 while the rounded score stays at 99 or more, and the score itself below that. `treeScore` `pre` keeps the % before
the cap. The merges of two devices and two accounts keep the larger `um` and the `ux` (the exam under way) with the later
`ts` (`core.js` `ultKeep`).

**The ultimate exam** ([the decision](decisions/2026-12-03-ultimate-exam-app.md); `model.js` `ultState`, `ultQuestion`,
`ultAnswer`; `quiz.js` `quizUltimate`; `progress.js` `ultCard`). Every subject with a score tree has one (rule S1: keyed on
the tree, never on a name: the fish and the sea slugs). It is announced: once the % before the cap (`pre`) is 99 or more,
My progress shows its card, and the player starts it there. Its questions come one after the other on the Quiz page,
with nothing between them (no card, duel, Again, wink, tip or prompt); any other page, or a reload, stops it, and the card
resumes it, the question left unanswered coming back within the visit. `ULTX.n` (150) questions, at most `ULTX.miss` (7)
misses: it fails at the 8th miss, when failing is certain, and passes at the 150th answer. A failure waits `ULTX.wait`
(100) answers on the answer clock (`tally`; `ux.at` is one of `clockMarks`), then opens again while `pre` is still 99 or
more. What it asks: every unit of the tree the player has met and has in play (its trunk units: the fish's families, the
sea slugs' genera; scientific genera; species by each name they learn); each trunk unit once, in slots spread evenly over
the 150 in an order of the exam's own (`core.js` `hash53` of its start, so a resumed exam keeps it); every other question
drawn by the score's weights (`ultUnits`: `rankWeights` over the species' observers, a trunk unit or a genus by its
species, a genus on the trunk once, never again from its species' genus place: with every unit met, 86 of 150 questions on
the fish's families, 114 on the sea slugs' genera), never one of the last 4 asked nor a trunk unit whose slot comes in the
next 4. Its photo: one alone (`examPics`, the reserve among them), its rated difficulty
between the unit's median and 90th percentile (`ULTX.band`), none of the session's window (`leastRecent`, as `examSet`),
then the reserve never shown, else never shown (an observation with any photo shown is seen), else the least seen
(`ultPics`). Choices with every trap,
as the mastery exam's; typed at the unit's usual share (`typedP`). Each answer counts like any answer, logged `|u` (its
own format, `ultimate`), and a miss takes a box or a mark as any miss does. State on the level record: `ux = {t0, k, ok,
ts, at, e}` (`e` `'f'` failed, `'p'` passed; never deleted, a new try is a newer `ux`) and `um`, the time it was passed.
The rated world plays it as soon as it opens (`tools/ratedworld.js` `ult`: the answers at which it opened, passed and
failed). The wait, the band, the draw and the typed share are starting values (design note §8).

**Fish: the global score, simulated**: the simulations that set its entries' share and its pace are in the
[notebook](archive/learning-notebook.md).

### Fish: the progress replayed from the answer log

The sheet replays each fish player's progress from their fish answers with the same engine (`SUBJECTS` fish
`replayed`: `core.js` `treeReplayGen`, the units and look-alikes from fish.json, and `treeVarTable`), under the fish's
own rules versions (`core.js` `FISH_RVS`), so a fish change never replays the corals; the sea slugs the same way
(`SEASLUG_RVS`). The log is the only reference ("The log, the only reference for progress"). A device that never
signed in gets these replays too, from its anonymous answers since each subject's reset (`sync.js` `sendAnon`).

### Fish achievements, around the global score

Learning milestones only, never time (rule L8), in each subject's own list (`core.js` `FISH_ACH`, `SEASLUG_ACH`; the
corals' `ACH`): families met, families at each level, exams passed, the circles, the fish % every 10 points up to 70%,
the scientific genera, the species named by their common names, and by their scientific names (fspsci1 "Binomial";
fboth25 "Bilingual", 25 species by both names; fdauin20 "Local legend", Dauin's top 20 of circle 1, Q261; at Advanced,
Q262), and fbasics "Fin to tail" (Fish basics done, one 📖 bronze like the corals' Coral basics; earned when the last of the
module's six steps is seen (27 screens, 21 taps on Next, measured on the real page at 390 and 1280 px), never after a
number of answers or an amount of time; its name, tier and words are the
integrator's call, easy to correct); fusual "Usual suspects" (Q261: the 20 species most seen near Dauin across every circle,
by their common names at Advanced); fpct100 "Fish god" (REE-30; Q395, «oui»), earned exactly when the ultimate exam is
passed (the snapshot's `ult`, from the level record's `um`: `progress.js` `achSnap`), never by the % alone, and shown as a
hidden achievement with a mysterious hint until then (Pierre, 2026-11-26 13:38 Manila, «un succès caché mais avec un hover
text un peu mystérieux»; `core.js` `ACH` `hint`, `progress.js` `viewAch`). Every subject's 100% achievement follows that one
rule (`core.js` `achTop`, rule S1): the ultimate exam where the subject has one, else its own terms (the corals' `pct100`,
a flat list with no species); the sea slugs' `sspct100` "Every last slug" is their ultimate exam's, hidden with a hint of
its own, since their app plays their score tree. Its timing is the exam's
(rule L8): checked in the real app by the fish smoke's "ultimate exam" (not at 99% with every unit learned, not after a
failed exam, not before the 150th answer, at the answer that passes it). **The hunts**
([spec/achievements.md](spec/achievements.md#hunts), [the decision](decisions/2026-12-04-fish-hunts.md)): a separate,
harder set outside the badge's count, one rule for every tree subject over what its data declares: a hunt for each declared
species look-alike pair (the fish's seven, the sea slugs' three), Look-alike hunter, Fool me once, Baby faces and Growing pains
(the young that look nothing like the adult), Two-tone (the sexes and colour phases) and Rare finds (the ten species seen by the
fewest observers near Dauin). Only those that rest on learned marks (`core.js`
`ACH_LEARN`) are ever taken back, and only when a recalculation takes the mark away. **Fish achievements, simulated**:
their timing was simulated with the real game; the runs are in the [notebook](archive/learning-notebook.md). Those runs
predate the fix of REE-249 (no right typed answer recorded, so no fish exam could pass); the timings up to 1,500 answers
re-run on 2026-11-23 are in [the review](reviews/2026-11-23-fish-sim-typed-bug-inventory.md).

**Sea slug achievements**: the same kinds over the sea slugs' genera, families, taxonomic groups and first circle, and
their % every 10 points up to 100% (`core.js` `SEASLUG_ACH`); ssbasics "Horns to gills" (Sea slug basics done, one 📖 bronze
by the rule of fbasics: earned when the module's four steps are seen, never after a number of answers or an amount of
time; [decision record](decisions/2026-12-03-seaslug-basics-achievement.md)); their species by their scientific names at Advanced (1, 5,
10, 25 and 50), and every star at Advanced (Q369 (c)). Their timing was measured in the real game with the simulated learners
(`tools/learnsim.js --subject seaslug --ach`), a model of a learner, not real players
([decision record](decisions/2026-12-02-seaslug-species-ladder.md), first list:
[2026-11-24](decisions/2026-11-24-seaslug-species-achievements.md)).

## Pooled statistics: photo difficulty and confusions

What the sync sheet learns from every player's answers together, and how the app reads it, as the code runs it today;
every value is the code's, and the code wins where this text and it differ. The studies and measurements behind it,
with their dates, are in the notebook: [docs/archive/learning-notebook.md](archive/learning-notebook.md).

Code: `Code.gs` `stats_` (one pass over a subject's answers, oldest first) and `statsStep_` (one answer), run whole or
a few rows at a time by `statsFold_`. The photo Elo of one answer is `core.js` `photoEloStep`, the one step of the sheet
and of the admin's and the tools' replay, `core.js` `eloReplay` (`trustOf`, `eloOf`, `genusOffsetsOf`, `photoMemOf`;
`confusionOf` shares `confAdd`), given the ids the admin left out and, where the games' pools are read, the photo check
(`tests/core.test.js` compares them with the sheet).
How the statistics are built, cached and served (the fold, the snapshot, one fold per subject): docs/spec/sync.md
"Pooled photo statistics". `?stats=1` serves `photos` (with each photo's time term: "The photo's time term"), `gd`,
`mem`, `memn`, `conf` and `fmt`. They set how hard each
photo is in every player's game and which choices are traps, so they count only players who really play.

### Who counts and how much an answer weighs

- **Who counts** (`Code.gs` `trusted_`, `TRUST = {N: 10, Z: 1.645}`; `core.js` `trustOf`): a player, signed in or a
  device that never signed in, with `TRUST.N` answers or more whose right answers beat chance with a one-sided z of at
  least `TRUST.Z`, against each question's guess rate (`core.js` `guessOf`: 1/k, ½ in a duel, 0 typed). Trust is judged
  on the player's whole log at each build, and a trusted player's every answer counts. The players and devices the admin
  leaves out of the statistics (`Code.gs` `sxSet_`) count as untrusted, and an answer whose photos belong to another unit
  (`Code.gs` `photoCheck_`) rates no photo. Only trusted answers move the photos, the unit offsets, the memory offsets,
  the confusions and the format offsets.
- **How much an answer weighs**: n / (n + `PHOTO_W.N`) after n answers of the player (`PHOTO_W.N` 10), so a player whose
  level is still uncertain moves the items little (Glicko's idea). The counts the sheet keeps are weighed the same way;
  each photo also carries its plain answer count, for the admin's filters.
- **Everyone starts as a beginner**: the sheet's own player rating starts at `PLAYER0` = −1 (about 45% right on an
  average photo with 4 choices) and moves after every answer, trusted or not, by 0.6 / (1 + n / 40) × the surprise; it
  is the player term of the ratings below, never the app's ability ("Ability per genus (Elo) and the global level").
- **One expectation for everything**: e = g + (1 − g) σ(player − difficulty − memory), the difficulty being the unit's
  offset plus the mean of the question's photo residuals, + 0.5 for a photo shown alone, and the memory the mean offset
  of the question's photos for this player. The photos, the unit offset and the memory offsets all move by the same
  surprise d = right − e.
- **What an answer is**: the photos seen when answering (a corallites hint left closed is not logged with the answer),
  the unit shown, the unit given and the choices offered. Names are matched case-blind.

### Hierarchical photo Elo

A photo's difficulty is its unit's offset G, shared by every photo of the unit, plus its own residual P (the player rule
"global level + genus" of Pelánek et al. 2017, applied to the photos). Each trusted answer, of weight w, moves both:

- P down by 0.8 / (1 + n_photo / 10) / (photos shown) × d × w;
- G down by `GENUS_K` / (1 + n_unit / 10) × d × w, `GENUS_K` 0.4 (`Code.gs` and `core.js` in step);

n being the weighed answers so far (a right answer beyond expectation makes the photo and its unit easier). Both start
at 0, so a photo nobody has answered sits at its unit's offset. A photo's unit is the unit shown (every photo of a
question is of one colony, rule P4), so no data file or per-unit code is needed. `?stats=1` serves each photo's total G + P in `photos` (`{file: [difficulty, weighed answers, weighed right,
answers, unit]}`, the unit whose offset G is in that total, from v189) and the offsets in `gd` (`{unit: [offset,
weighed answers]}`); 0 is an average photo met for the first time. When the unit asked is not the one that last rated
the photo (a fish photo shown at several ranks; a coral genus moved or renamed), the app swaps in the asked unit's
offset and keeps the photo's own P (`model.js` `photoDiff`).

**In the app** (`model.js` `photoDiff`): a photo's difficulty is (n × rating + `PDIFF.W` × prior) / (n + `PDIFF.W`), n
its weighed answers, the prior its unit's `gd` offset plus, for a judged photo, its judged-ease prior centred on its
unit's mean ease ("Fish photos judged", "The judged ease, within its unit"); a photo nobody has answered is its prior, and every prior is 0 before the sheet's first reply. The photo's
time term is added on top of that blend ("The photo's time term", below). A unit's difficulty is read from the same
offsets ("One genus difficulty"). The real-log replay that dropped the former Easy /
Medium / Hard photo sets and set `GENUS_K`, and its simulation, are in the notebook. The planned next step, one
difficulty split into rank, family, genus, species and photo components, is in ROADMAP "Engine coherence review"; its
offline fit on the real log and the replay of the step-2 candidates (2026-11-21) are in
[reviews/2026-11-21-q316-offline-fit.md](reviews/2026-11-21-q316-offline-fit.md): the coral genus SD and the fish family
SD measured (about 0.8 logits each), the photo, the fish genus and species and Q136's τ not estimable yet; whether the
shared chain predicts the fish answers better or worse than today: the measure cannot tell. Its refit on 1,042 more
answers with a Gibbs sampler for the small clusters (2026-11-25,
[reviews/2026-11-25-q316-refit.md](reviews/2026-11-25-q316-refit.md)): on the corals, Q136's τ (about 0.9) and the genus
SD (about 0.9) measured, the photo SD large (about 1.1-1.2) but resting on the prior; nothing measurable for the fish.

### The photo's time term

Pierre, 2026-11-20: the time of an answer carries difficulty, experts included, even when the answer is right; 2026-11-21
(Q449-Q451): a separate time term per photo that fades by the information of its answers, not by their number, checked
without wrong answers, the enlargement its own term; 06:20, option A: each answer weighs by how steady the times of
players of its level are. Decision record: docs/decisions/2026-11-21-photo-time-term.md. Code: `core.js` `PTIME`,
`ptimeStep`, `ptimeOut`, `ptimeInto`, `ptimeOff` (one implementation, called by `core.js` `photoEloStep`, the step of `Code.gs` `statsStep_` and of `eloReplay`).

- **z** of a right answer: its log seconds against the player's own median as `rtWeight` takes it ("Response time"), but
  over their earlier timed right answers only (a player who misses often has slow misses in an all-answer median, which
  would make every right answer of theirs look fast: a bias that follows the level), less the mean z of the earlier
  right answers of the same format (`core.js` `fmtCell`: the game, `fmtOf`, the photos shown,
  the rank asked; a fish genus question is slower than a family one), clipped at ±1 (`PTIME.CLIP`). Only right, timed,
  not typed, not enlarged answers of a player who rates the photos ("Who counts and how much an answer weighs").
- **Each answer's weight** is its trust weight over V(L), the variance of z at the player's level L (the sheet's own
  rating before the answer), fitted on the subject's answers so far: V(L) = V̄ exp(β (L − L̄)), β the slope of z² on L
  over its mean, shrunk by its own uncertainty with the players as clusters (max(0, 1 − se² / b²)); β is 0 with fewer
  than 5 players or 500 answers (`PTIME.MIN_P`, `MIN_N`: an early fit swings, and its weights stay in the photos'
  sums), and the weights' spread is capped at 3 either way (`BMAX`). So
  a steadier player's hesitation weighs more, continuously, with no categories; where the data show no slope the weights
  are equal. One code path for every subject.
- **The time term** = Σ w z / V(L) over (Σ w / V(L) + 1 / `TAU2`), `TAU2` 0.06: the photo's share of the variance, set so
  that a player's own z regresses on the other players' term with a slope near 1 (below).
- **The enlargement term**: enlarged (0/1) less the player's own rate so far ((enlarged + 0.1 × 10) / (answers + 10)), any
  rating answer that logged the mark, right or wrong, weighed by trust, shrunk by 10 answers (`PTIME.E0`, `EM`, `NE`): a
  player who enlarges every photo says little about one, one who never does says more (Bolsinova et al. 2022: a personal
  propensity to take a hint).
- **The fade** (`ptimeOff`): the app adds `PTIME.C` (0.5 logit) × (time term + enlargement term) × I₀ / (I + I₀) to the
  photo's difficulty (`model.js` `photoDiff`, after the blend), I the Fisher information the photo's rating has gathered
  (every rating answer, on the photo Elo's own expectation), I₀ = `PDIFF.W` answers at the game's target. An expert's
  right answer brings almost no information, so a photo answered only by players who never miss keeps its term; a photo
  whose rating has learned from misses lets it go.
- **Served** as the 6th to 8th numbers of the photo's `?stats=1` entry, from sheet v213 (docs/spec/sync.md
  "Pooled photo statistics"). The draw's targeting, the scoring's d0 (logged in each answer's scoring record), the mastery
  exam's hardest photo and the fish cards' photo order read it through `photoDiff`; the counts (`nAnswers`, the hard-photo
  achievement) do not. The time term alone (not the enlargement term) also nets a right answer's time weight, which
  the progress replay reads ("The player's time net of the photo's", below; rules version 13).

**The checks** (declared before running; the real log read-only, the Answers tab to 2026-11-20 15:50, no row after it on
2026-11-21 06:45; the branch's own `core.js` run in Node on it; players as the unit, per-player means, 95% t, sign-flip
p). W: as built; EQ: the slope forced to 0 (equal weights); NONE: no term. The third run is the one reported; between
the first two, diagnostics changed `TAU2` (0.03 over-shrank: slope 1.95 corals, 1.45 fish; 0.06 gives 1.15 and 0.94),
the fit's support (5 players, 500 answers: the corals' slope swung to −0.41 at 300 answers, then to 0), the rank in the
format cell, and served only the photos with a term; before the third, the rated world (below) led to the habit over
right answers only (`TAU2` 0.06 still gives 1.10 and 0.96). `PTIME.C` stayed at 0.5 (below).

| Check | Corals (12 players) | Fish (9 players) |
| --- | --- | --- |
| The fit: β at the end (weights at L's 10th / 50th / 90th percentile) | 0 after shrinking (raw −0.042): equal weights, the fallback | −0.239 (0.76 / 1 / 1.21) |
| Guardrail G, the app's logged Expected with the term, online, W − NONE (log-loss) | −0.00034 [−0.00071, +0.00004], 11 of 12 better, p 0.076: held | −0.00016 [−0.00041, +0.00008], 5 of 8 better: held |
| C1 agreement: r of a player's own z with the other players' term, W | +0.162 [+0.097, +0.228], 10 of 10 | +0.142 [+0.063, +0.222], 7 of 7 |
| C1, W − EQ | at its fallback (β 0) | +0.0006 [−0.0148, +0.0161]: no worse, the measure cannot tell better |
| C2 the others' term on a player's misses beyond Expected, W − NONE (log-loss) | −0.00093 [−0.00128, −0.00057], 12 of 12 | −0.00023 [−0.00052, +0.00005], 6 of 8 |
| C2, W − EQ | at its fallback (β 0) | +0.00004 [−0.00002, +0.00009]: no worse (bound +0.00007 under +0.002), the measure cannot tell |
| C3 stability, first half of a photo's answers against the second (photos with 4+) | +0.19 [+0.04, +0.31], 201 photos | +0.31 [−0.17, +0.69], 13 photos |

- **What it can conclude.** A photo's time is shared by the players (C1) and carries the misses the other players make
  beyond today's Expected (C2, corals clearly: the others' term, from their right answers only, predicts a player's
  misses in all 12 players), and adding it to what the app predicted does not make the next answer worse (G). This is
  Pierre's fact measured the way Q450 asked, without counting the experts' own misses. Exploratory: fed only by the
  answers at or above the median level, the term still predicts the corals' misses (−0.00068, 11 of 12).
- **What it cannot.** Whether weighing by the level helps: the corals' slope shrinks to 0 (their variance does not fall
  clearly with the level, as in the multifactor study), and the fish's weights move 0.8 to 1.2, too little to show in 9
  players; both "the measure cannot tell", no worse. Sea slugs: one player, "Not enough data yet" (their term is served,
  from that player's answers, shrunk).
- **The size.** At C 0.5 the term moves a question's difficulty by about 0.03 logits (sd over the answers): players will
  hardly meet it yet. Exploratory, after the first run: G keeps improving up to C 6-8 in the mean, but less consistently
  over the players, and a C chosen by leaving one player out is not clear (corals p 0.28, fish p 0.77): C stays 0.5, its
  re-fit in ROADMAP "Time in the photo rating".
- The term's mean over the answers is about 0 (corals −0.0009, fish −0.0004 logits), so no Expected shifts as a whole.

**The rated world** (rule L11 level 2: the draw changes; `--app sheet`, the corals, the four profiles as one population,
3,000 answers; before = `main`, after = the term; declared before running). The world's time noise is the same for every
player, so the weighting sits at its fallback there: these runs test the term and its fade, not option A's weighting. A
first run (A) had the habit over all answers; its guardrails led to the habit over right answers (above), and run B is
the one reported, against the same `main` files.

| Case | Primary: rating error with the term, at 3,000 (down) | Guardrails not held |
| --- | --- | --- |
| `--times rho25` (time intensity correlated 0.25 with difficulty), normal photos, 20 seeds, two looks | 0.6670 → 0.6673, p 0.96: no clear difference | the strong RA's shown score at 1,000: −1.1 points [bound −1.8], breached; held at 3,000 (+0.1) |
| `--times rho0 --gap -0.22` (the time says only the knowledge gap), 20 seeds, two looks; declared cost: rating error +0.02 at most | +0.0064 [+0.0153]: within the declared cost | the strong RA's score at 1,000: −1.4 [−2.6], breached; three other profiles there unclear; all held at 3,000 |
| `--times rho25`, heavy-tailed photos, 10 seeds (declared: guardrails only) | 0.8003 → 0.7832, 9 of 10 seeds down, p 0.033 (exploratory, uncorrected; run A 0.066) | the beginner's score at 1,000: −2.4 [−3.5] and first Open Water, breached; held at 3,000 |

- **What it can conclude.** With normal photos the term neither helps nor harms the ratings, and when the time says only
  the player's knowledge gap, the cost stays inside the bound declared. Exploratory: with heavy-tailed photos the rating
  error went down in 9 of 10 seeds.
- **What it costs.** The strong RA's shown score at 1,000 answers is 1.1 to 1.4 points lower (cases 1 and 2, which share
  one `main` arm: one finding seen twice), and the beginner's 2.4 points lower with heavy-tailed photos; back by 3,000
  answers; every other guardrail holds. The cause is not known. A breach goes to Pierre (rule L11). Run A, with the
  habit over all answers, had the strong RA's breach at −1.8.
- C1 and C2 (above) use the other players' whole log, before and after the answer (a lasting difficulty); only G is
  online, as the app would have read it.

**The app world** (level 1's leg; `node tools/learnsim.js --stats` (the corals' statistics rebuilt from the real log with
the terms, at v213) `--truth gen`, the four profiles, 300 questions; before = `main`). 5 seeds: nothing
breached, 7 cells unclear; one step up to 20 seeds (two looks): nothing breached, 4 cells unclear (the beginner's true
knowledge at 300, −0.011 [−0.024]; the beginner's first Open Water, +15 answers [+49]; the lecture and strong RAs'
longest plateau, +3 and +1 answers): "the measure cannot tell". The fish cannot run there: learnsim feeds only the
corals' statistics, so the fish rest on the real log's guardrail G and the unit tests.
- Compute: about 5 minutes a run of 10 seeds; within the 40-minute cap per case.

### The player's time net of the photo's

Pierre, 2026-11-21 (Q452): «si la lenteur vient d'une photo dure pour tout le monde, c'est injuste pour lui. […] il
faut recalculer la progression de tous. On peut le faire en silence, c'est pas grave.» Decision record:
docs/decisions/2026-11-21-rt-net-photo.md. Code: `core.js` `rtWeight` (its `ti`), `ptimeQ`, `ptimeAt`; `quiz.js`
`photoTimeQ`; rules version 13 (fish 6, sea slugs 3).

- **The rule.** A right answer's time weight ("Response time") takes its z net of the question's photo time term:
  w = clamp(1 − K (z − ti), LO, HI), ti the mean over its photos of their time term ("The photo's time term": the
  first of the three served numbers; a photo without one counts 0). Both are in log seconds against a player's own
  habit, and the term is already a shrunk estimate of the photo's part of z, so it is taken off once: no `PTIME.C`, no
  fade, no V(L) (they turn the terms into a difficulty), no enlargement term (a rate, not seconds). Symmetric: a fast
  answer on a photo fast for everyone earns less. A miss, a typed answer, an answer without seconds: w 1 as before.
- **Logged and replayed.** The game nets by the terms it holds (`PTM`) and logs the term in the scoring record (`i`,
  kept even at 0), from sheet v217 (no gate left). The full replay takes the logged term, else the photos'
  terms served when it replays (`replayProgress` photos: the corals' replays in `Code.gs` `rplMake_`, `replayedAll_`,
  the admin), so every coral answer of the log is netted, silently (rule D6). The device's own answers replayed on top
  of the sheet's replay (`sync.js`) are passed no photos yet: a pending answer logged before the gate replays there at 0,
  as the game scored it. The fish and sea slug replays
  read no pooled photo numbers, so there only the answers logged with the term are netted; their earlier answers keep
  their weight. A re-fit of the term (`PTIME`) now moves the corals' replayed progress, so it takes a rules version.
- **What moves.** The bars (the domain score) do not read the time weight, only the ability steps do. On the real log
  to 2026-11-21 17:17 (corals, 15 players, the branch's replay with the terms served from the whole log against
  without): no player's slate % moves; the global level moves by −0.03 to +0.001 (11 of 15 down, the largest −0.027).
  1,200 of 1,439 rated photos have a term; over the 2,566 right timed answers with one, its mean is −0.024 log seconds
  (sd 0.104, −0.31 to +0.28), so on average the net weights are slightly smaller; why the mean is below 0 is not
  established (the term is measured against the habit over right answers in the same format, `rtWeight`'s z against
  the habit over all timed answers).
- **The real log** (rule L12; declared before running; declared level 1: the rule changes only a right answer's step
  size, though the paths that follow can differ, below; within
  [0.5, 1.5]). `tools/abilityeval.js` on the corals (15 players with 20+ answers, 3,920 answers), the app as it is
  (`e+X+M+A`) against the time netted (`+P`: the terms before each answer, as the live game reads them, from
  `core.js` `eloReplay`'s own pass; `+Q`: the whole log's terms, as the replay nets a past answer, the answer's own time
  in them; `+R`: the whole log's without the player's own answers). Next-answer log-loss, players as the unit:

  | Arm against the app as it is | Mean of the players' differences [95%] | Sign-flip p | Verdict (declared) |
  | --- | --- | --- | --- |
  | `+P` (online) | +0.000 [−0.000, +0.000] (per answer +0.0001) | 0.84 | guardrail held (bound under +0.002); better: the measure cannot tell |
  | `+Q` (whole log) | +0.000 [−0.000, +0.000] (per answer +0.0002) | 0.83 | guardrail held; better: the measure cannot tell |
  | `+R` (whole log, own answers out; exploratory) | +0.000 [−0.000, +0.000] (per answer +0.0002) | 0.99 | no difference |

  Calibration by level band and format: unchanged to two decimals in every group. Exploratory, uncorrected (14 group
  rows): after a fast right answer, `+P` +0.000 [+0.000, +0.001], p 0.02. The change is too small to show on 15
  players either way; it is built because the direction is decided (Q452) and its logic holds, not because the log
  shows a gain (docs/reviews/2026-11-21-simulation-scope.md). Fish and sea slugs: not measured (`abilityeval` replays
  the corals).
- **Equivalence.** With no terms passed and none logged, the replay of every player of the log (corals, fish, sea
  slugs; the corals also with the sheet's other numbers) is identical to `main`'s.
- **The app world** (level 1; `node tools/learnsim.js --stats` (the corals' statistics rebuilt from the real log with
  the terms, at v217) `--truth gen`, the default profiles, 5 seeds, 300 questions; before = `main`): its
  simulated seconds do not depend on the photo, so it can show only that no learning path breaks, never a gain. One
  look, guardrails only (declared): no path breaks; held everywhere but the beginner's E = bar − D* at 300 answers,
  −0.508 → −0.461 (+0.047, bound +0.082 against a margin of +0.030): breached on the side the margin guards, though the
  bar moved toward the true knowledge (it stays 0.46 under it), with the beginner meeting 3.4 more units and true
  knowledge +0.027; the lecture RA's and the expert's longest plateau unclear (the measure cannot tell). The paths
  moved (no margin: the expert's right % since the previous checkpoint at 300 −2.0 [−2.5, −1.5], the beginner's
  −2.2), the cause not established. The arms differ only by this change on the same seeds, so the netting ran.
- **Level 2** (GitHub runners, `learncheck.yml`, declared before dispatching; before = the merge base). The step up in
  the app world (corals, 20 seeds, two looks, the live sheet's statistics `--stats live`): nothing breached. The
  beginner's E at 300 is −0.011 [+0.007], held. Four cells are unclear (the beginner's true knowledge at 300
  −0.009 [−0.027], their first Open Water, their units met at 300 −0.7 [−2.4], the strong RA's longest plateau): the
  measure cannot tell. The 5-seed signals do not repeat: the expert's right % is −0.3 [−1.2, +0.6]. The rated world
  scores its answers untimed (`tools/ratedworld.js` `timed: false`), so it cannot see this change. Its runs confirm
  that nothing else moves: the corals with the sheet's terms (`--app sheet --times rho25`, 10 seeds × 3,000) and the
  fish (10 seeds × 3,000, cut at the budget, 22 pairs) both give identical arms.

### Photo memory

A photo a player has already been shown is easier for them than for a player meeting it the first time: in a unit with
few photos the same ones come back, and players learn the photos rather than the unit. One rule, in the
sheet, the admin and the app (`core.js` `MEM`, `memBucket`, `memFam`, `photoEloStep`, run by `Code.gs` `stats_` and by
`eloReplay`):

- **Buckets** of the player's history with a photo, [shown, right] (the sheet's `H`, the app's `s.ps`): new, shown never
  right, right once, right twice or more. A question's memory is the mean offset of its photos seen when answering.
- **New is the reference** (offset 0): a photo's rating is its difficulty for a player meeting it the first time, which
  is what the game targets and what the mastery exam shows.
- **Estimated in the same pass** as the photos, on the trusted answers weighed as for the photos: after each answer,
  each bucket its photos fall in moves by the surprise over the information gathered so far plus the prior's (a Newton
  step on the log-likelihood, as Glicko moves a rating). The prior, `MEM.PRIOR` = [0, −0.5, −0.5, −1.5] (from
  `PHOTO_W.NEW` 0.5 and `PHOTO_W.KNOWN` −1), weighs `MEM.N` = 10 answers at the game's usual chance (80%, 4 choices):
  answers on a remembered photo are 90% right or more and each tells little, so a few dozen move a bucket about two
  thirds of the way to what they show. Served as `mem`, with `memn`, the trusted answers behind each bucket.
- **Per subject** (`model.js` `pmem`): the app reads the sheet's offsets (`PMEM`) for the subject the sheet replays
  with them (`SUBJECTS` `offsets`: the corals), and the prior `MEM.PRIOR` for every other subject; the prior too with an
  older sheet or offline (`core.js` `memOf`).
- **The offsets do not depend on time.** Rule L1's second exception (photo memory) would allow a lag term; none is in
  until the lag table shows enough answers per lag band (ROADMAP "Photo memory that fades with time").

The measurements behind the buckets, the offsets fitted on the real log, and the simulations that chose the weights
below (the corals and the fish) are in the notebook.

**In the app** (`quiz.js` `answer`, `model.js` `famOf`):

- **The expectation** of a question includes the memory of its photos as the player knew them before answering: the
  ability steps and the global level's, the logged `e`, the opening hold and the comeback's CUSUM, and the domain-score
  bar's likelihood (the question's difficulty d0 + memory + mix-ups, "One scorer"). A right answer on a remembered
  photo therefore raises the ability less, and a miss on one lowers it more: the player had been shown that very photo
  and its answer.
- **A record on the former moving average** weighs a right answer on a remembered photo by what memory does not explain
  (`core.js` `pgMemW`): the chance the player had on the same photos new over the chance they had with their memory, at
  most 1 (× 0.93, 0.87 and 0.84 for the three buckets at the game's target with the offsets first fitted). The unit
  wrongly given takes no memory term: the memory is of the unit shown.
- **Spread the repeats** (`model.js` `photoSet`): in the draw a photo already shown weighs × e^min(0, offset) of its
  colony's bucket (`model.js` `colonyMem`), so the least remembered come first; a soft factor, never a filter ("What a
  question shows"). The factor is capped at 1: a bucket fitted harder than new (the corals' "shown, never right",
  about +0.4 on the real log) weighs a missed photo as a photo with no memory, never more, so a missed photo does not
  come back more often than an unseen one; the expectation, the scoring, the progress and the sheet keep the offset
  itself ([the decision](decisions/2026-12-05-missed-photo-weight-cap.md)). Every question whose photo `photoSet`
  draws takes it: the ordinary draw, an Again, a duel, a Find the X, and the Duel tab (`quiz.js` `planDuel`). The targeting reads the photo's difficulty as new. The mastery exam keeps its own rule (a photo never shown
  first).
- **Saved progress recalculated once, silently** (`core.js` `memRecalc`, `model.js` `memRecalcAll`): a record of the
  former moving average not yet under this rule (no `s.pm`) is corrected from its photos [shown, right]: its `pg` takes
  f · pg / (f · pg + 1 − pg), f the mean memory weight of its right answers at the game's target (ability 1 above the
  photo, 4 choices; of a photo's r right answers in n shows, r / n count as its first show, at weight 1, as if right
  answers fell evenly on its shows, the rest as repeats in the photo's bucket now): a uniform factor f on the right
  answers' weights multiplies the moving average's balance odds by f (pg = p w / (p w + (1 − p) m) for a success rate
  p, right weight w, miss weight m). Approximate (no order is kept, misses on known photos are not redone):
  `tools/memreplay.js` prints it beside the full replay of the sheet's log, where the real log's bars moved down 1-3
  points, so no pop-up. It never raises a
  bar and leaves a learned unit alone; `s.pm` marks the record (also one that needed no change), which travels with it
  between devices and accounts (`mergeProgress`, `mergeUsers`), so no record is corrected twice; a record made after
  the rule is marked at its first answer and never corrected. It runs at load, after each pull of the synced
  progress and before a record's first answer (`quiz.js` `answer`). A record adopted from the sheet's replay carries
  `pm` 1 and is never corrected here: this is the fallback for a device that never reached the sheet.
- **Learned under the former model**: a learned mark on a record with neither `s.pg` nor `s.ds` was passed under
  Bayesian Knowledge Tracing (`core.js` `afterBkt`), whose exam came too early: its estimate reached 95% after about 4
  right answers, and those units replayed with today's rules (`tools/memreplay.js`) stand at 78-83%, under the exam's
  entry. `memRecalc` drops its `s.mx` and any `s.ex` at every call (load, pull, answer: a copy from another device that
  still has it loses it too), and the replay never keeps it (`core.js` `replayedOf`); the unit keeps its bar (`pgOf`,
  `s.h`) and takes the exam again; an exam passed since (`s.pg` beside `s.mx`) is left alone. Silent: `model.js`
  `mxRecalc` tells nothing and the achievements stay (`MXL.QUIET`, rule D6).

### Confusions

`conf` holds per pair of units (A before B) [offered together, mixed up], counted on the trusted answers (`core.js`
`confAdd`): each wrong choice offered beside the unit shown is one offer, and a mix-up when it was the answer given; a
typed answer naming another unit is one offer and one mix-up. `core.js` `confusionOf` counts the same, and by
direction (choices only) for the admin. The app turns them into
confusion scores for the traps, the look-alikes from the data and the known mix-ups term (`model.js` `pooledConf`,
`core.js` `confScore`: "What a question shows", "Known mix-ups").

**Format offsets**: `fmt` is fitted in the same pass on the trusted answers (`core.js` `fmtPoint`, `fmtFit`;
"Per-format offsets").

### Each subject's own statistics

Every subject with a game photo pool (`SUBJECTS` `pool`: the corals, the fish, the sea slugs) has its own pass over its
own answers under the same rules, served by `?stats=1&s=<subject>` with the subject named in the reply (the corals
without `s`). The app reads:

- **The corals'** (`sync.js` `loadStats`): photos, unit offsets, pairs, memory and format offsets.
- **The sea slugs' own pooled statistics** (`SUBJECTS` `stats`; `sync.js` `loadOwnStats`, kept only from a script that
  serves them and a reply naming the subject; `model.js` `statsJoin` joins their photo ratings, unit offsets and pairs to
  the corals' in `PSTAT`, `PGD`, `PCONF`, keyed by the subjects' own ids). Their draw, traps and data look-alikes
  follow their players' answers: a pair seeded from iNaturalist's identifications (`model.js` `dataSeed`) that is offered
  together often and seldom mixed up falls under `CONF.TRAP` and stops being a look-alike. Their memory and format
  offsets stay the prior and none (`pmem`, `pfmt`), as the sheet's replay of them reads none.
- **The fish's** (`SUBJECTS` `fish` `stats`, from sheet v189), the same way. Rows are rated
  at the rank each question asked, so `PGD` holds one offset per unit id (`f:`, `g:`, `s:`). Their memory and format
  offsets stay the prior and none (`pmem`, `pfmt`): using them would move the replayed progress (rule D5). The sheet
  replays a fish answer from its logged scoring record (`core.js` `scoreRec`), whatever the statistics
  (`tests/fishstats.test.js`). Measures: the notebook, "The fish's own pooled statistics".

### Photo exposure

How a player's questions spread over a unit's colonies (the fish's observations), so they learn the unit and not a few
photos: the calibration share `CAL.RATE` drawn among the colonies never seen, a colony weighed by its share of the views
in a multi-view question, and a colony counting as seen whatever view of it was shown (`model.js` `colonyMem`), all in
"What a question shows". The admin's Colony view puts up to `admin.js` `CELL_MAX` (40) colonies of a coral genus in the
games, per view; the fish have no cap. The study and its simulations are in the notebook.

### The calibration set (corals, 2026-11-18)

The first step before an explicit placement test: a fixed set of about 50 coral photos, each drawn a little more often
in normal play until it has 20 or more answers, never as a hidden probe; a test of 20-25 adaptive questions needs about
40-60 photos of measured difficulty. Decision record: docs/decisions/2026-11-18-coral-calibration-set.md.

- **Which photos** (`tools/calibset.js`, `calibration-set.json`): game photos of the slate genera (the bonus genera are
  opt-in: few players meet them), in the views every question shows (colony and close-up; a two-level genus's colony
  and close-up), never several corals, a photo rated Poor or a Colony photo whose growth form is not visible. One each
  for every slate genus, the rest of the 50 to the genera with the most eligible colonies; within a genus, the views
  alternate and the photo is the first of a fixed hash order, one per colony. Never by source, licence, observer or the
  answers a photo already has (rule P1). The genera span the slate's difficulty, so the set does: on the sheet's ratings
  of 2026-11-18, the 48 members already rated sit from −1.14 (10%) to 0.67 (90%), median −0.03, and 4 answers each
  (median; 0 to 11, 212 in all). The hard end of a test comes from its formats (a single view, look-alike choices, a
  typed name: the format offsets), not from a set of hard photos.
- **Sticky**: a member stays while it is in play, even when its genus's share of the 50 falls (the set may then hold a
  few more); a genus whose member left play (Pierre removed it, rated it Poor,
  excluded it) takes the next photo of the same order when the tool runs again (`node tools/calibset.js`; `--check`
  says when it would); until then it is never drawn. No redraw: it would waste the members' answers.
- **The draw** (`model.js` `CSET`, `setBonus`): a member weighs `CSET.B` = 2 times as much in `photoSet` while the
  sheet's plain count of its answers (`nAnswers`, every player, repeats included) is under `CSET.N` = 20, on top of the
  online calibration's bonus (`calBonus`); then 1. Only on a unit the player holds (met, not shaky: the calibration
  questions' condition) and for a photo within one width of the question's target (|x| ≤ 1 in the targeting's
  Gaussian): the set never pulls a photo that does not suit the player. It multiplies the photo's weight and nothing
  else: targeting, photo memory, variety, format and scoring are any photo's, so the question is a normal one. A subject with no set, or a device where the
  file did not come, draws as before.
- **Reserves**: a member may fall in a player's reserve ("The reserve in the game"; about 4 of the 50 per player), out
  of that player's practice only.
- **Progress**: `node tools/calibset.js --progress STATS`, on a saved `?stats=1` reply (`curl "<SYNC_URL>?stats=1&av=tool"`),
  lists each member's answers, the members at 20, the least answered, and the difficulty spread of the rated ones.

**The check, declared before running** (rule L11 level 1, the app world: `tools/learnsim.js --stats` (the sheet's
reply of 2026-11-18) `--truth gen`, the four profiles × 5 seeds × 600 questions, item learner; `--set none` (no set, the
draw of `main`) against the set, on the same seeds):
- primary: the share of questions 1-600 showing a member, pooled over the 20 pairs, up;
- guardrails: `tools/learncmp.js`'s (true knowledge at 300 and 600, units met at 100 and 300, E = bar − D\* at 300 and
  600), with their margins; and the colony repeat rate over questions 1-600 (a question showing a colony shown before in
  the run), margin +1 point;
- reported: the questions that showed each member, pooled over the 20 runs as one cohort (minimum, quartiles, members
  never shown), before and after.

**What the check found.**
- **The run as declared** (`--truth gen`) and **two earlier variants** are in the notebook: "The calibration set: the
  declared run and the dropped variants". The built version is below.
- **Built version, the four profiles × 5 seeds** (seeds 1-5, 600 questions): members' share 4.17% → 5.35% (19 of 20
  up; beginner +1.5 points, strong RA +1.4, lecture RA +1.1, expert +0.7); questions showing each member, pooled over
  the 20 runs: minimum 1 → 3, quartiles 7 / 9 / 12 → 8 / 11 / 17, total 500 → 642, none never shown either way. Colony
  repeats 10.2% → 10.5% (+0.36 points; margin 1 point). `learncmp`'s guardrails on 5 seeds: true knowledge and units
  met held for every profile; the run-level ones swung both ways, as they did between the variants, so they were run
  again on fresh seeds.
- **Fresh seeds** (rule L11, one step up on the unclear and breached cells): the beginner on 45 (seeds 6-50; 6-20 to
  600 questions, 21-50 to 300), the lecture and strong RAs on 15 (6-20, 600). Every guardrail held but one: first Open
  Water −0.5 answers [bound +5.3], units met at 300 −1.2 [−1.8]; the lecture and strong RAs held on all.
  **The one left: the beginner's true knowledge at 300 questions.** The within-one-width condition was chosen
  after the held-only result on seeds 6-20, so only seeds 21-50 confirm it: there −0.013 [bound −0.023], past the
  margin's bound though the mean is inside it (unclear); on seeds 6-20 −0.012 [−0.023]; pooled over the 45, −0.012
  [−0.020]. At 600 questions +0.003 (seeds 1-5 and 6-20; seeds 21-50 stopped at 300). The simulated beginner meets about
  one genus fewer by question 300 and has caught up by 600. A cost Pierre accepted (Q412, 2026-11-19: merge as is).
- Compute: about 30 minutes (rule L11's cap 40), level 1 only. The real log cannot judge it (rule L12): its answers
  were played under the draw before.
- **Pace** [guess, from the sheet's counts of 2026-11-18]: the members hold 212 answers (median 4); at the study's
  traffic (about 3,500 coral answers in 17 days) and the share above (+28%), the median member reaches 20 in roughly 7
  weeks, the least shown quarter in 10 weeks or more, the slowest in several months (the starred genera among them: they
  open after their look-alikes, rule L5). The factor buys about two weeks on the median (simulated 9 → 11 showings).
  The check measures the share, not real players' pace: `--progress` tells.

### Full replay

The reference for a player's progress is the replay of their whole answer log, in time order, under today's rules
(`core.js` `replayProgress`; rule D9, "The log, the only reference for progress"), done by the sync sheet itself and
adopted by every device: how it is asked for, kept in the Replayed tabs, adopted and merged is docs/spec/sync.md "Full
replay".

- **One engine.** The sheet embeds `core.js` (`tools/sync_core.py`), and every answer is scored by `core.js`
  `scoreAnswer`, the game's own scorer ("One scorer"), with the sheet's photo memory offsets, pooled pairs and photos'
  time terms for the corals and none for the other subjects. An answer logged with its scoring record replays exactly as the game scored
  it, but for a coral right answer logged before its time term was (no `i`): its time weight is netted by the terms
  served at each replay, so it follows them ("The player's time net of the photo's"). An older row has its question's difficulty recovered from what the app logged (`e`, `th`, the choices; the
  memory and the mix-ups term taken out of the logged `e` from `MEM_LOGGED` and `CF_LOGGED`, the replay's own put
  back: d from e = 1/k + (1 − 1/k) σ(th − d), th the ability then, a typed answer's k infinite, + 0.5 for a photo shown
  alone); such a row keeps the ability and photos the app logged, a comeback answer's recall counts as 1, the look-alike
  test and the mix-ups term take a prior from the look-alikes and the family only (the sheet does not know the growth
  forms behind `CONF.FORM`), a miss on the unit wrongly given weighs its ability as replayed, and every photo of a
  right answer counts as recognised; a row with no `e` and `th` counts in the counts only and moves no ability.
- **What the replay gives and what the device keeps** (`core.js` `replayedOf`): per unit the log has answers on, the
  replay's record (the bar, counts, recent results, typed questions, photos seen, offers and mix-ups, ability, its level
  move and volatility, run, the later last answer `at`, a duel won on either side, variant groups left `vl`, a
  species' box `bx` (below); the photos
  seen per photo the larger of the two sides, since the device also counts as shown a corallites hint revealed after the
  answer, which the log leaves out and the exam must not meet as new), `pm` 1 and the rules version (so `mergeProgress`
  keeps it over an older copy of the same answers); for the global level, the replay's ability, typed opportunities,
  answer times `rt` and answer count (rules version 15: the exam's gaps, the cards met and the prompts count on the
  device's answer clock, `model.js` `tally`, which never goes back), and, when the log has no answer at all, no level
  if the copy's counts answers (as a unit). A unit the log has answers on takes the
  replay's record and counts even when the saved copy holds more there (counted twice: a reply lost, then another
  device's save); the copy's counts and recent results only when none of its answers is replayable. From the device,
  what the log cannot give: the mastery exam passed or in course (the exam is not replayed), dropped when a miss logged
  after it takes it away as the game would (`core.js` `keepsMark`: misses logged but never in the saved copy, a save
  refused, count as the game counts them, and a recalculation alone keeps the mark; an exam in course ends at any miss
  on the unit, shown or given, after its start, or after the unit's last answer for an exam saved without one), a passed
  exam turned back into one in course while a variant group has no right answer in the log; and the days answered right
  (`dd`, `dl`: the device's calendar days, for the comeback after a break), the last colonies shown (`ro`: the log keeps
  photo files, not observations) and the right answers with the corallites in view (`cor`: the log does not say which
  view a photo was shown in). A unit the log has no answer on keeps the device's record only if it counts no answer
  either (its answers are in no log). The opening hold is not here: the sheet replays it from the same log (`Code.gs`
  `hold_`).
- **The species' hidden checklist** (`core.js` `replayProgress`, `bxStep`, `bxQualifies`, `BOX`; the design:
  [the species exams](reviews/2026-11-23-fish-species-exams-design.md) §3; the decision:
  [the species box](decisions/2026-12-02-species-box.md)): every species unit (a unit whose level's rank is the species,
  `LEVELS`: the fish's common-name and scientific species, the sea slugs' scientific species; none for the corals) has
  a box `bx` on its record, derived from the log. It ticks on right answers on two different days, each a qualifying
  one: an ordinary question on a photo this player was never shown, on any unit of the subject, with the unit's bar at
  Advanced (`BOX.AT`, 0.8) or above before the answer; or an exam question (`|x`), whatever its photo. A miss on the
  species, shown or given as the answer for another, unticks it and drops a first day waiting. Stored as 1 (ticked) or
  -(day + 2) (one qualifying answer on that day), absent otherwise. A day is the calendar day at UTC+8 (`BOX.TZ`, Dauin's),
  never the device's, so the sheet and every device read the same one. The device keeps the same box at each answer
  (`quiz.js` `recordAnswer`, with the replay's own `bxStep`; the replay is the reference); the group exam reads it ("The
  species' group exam").
- **Rules versions** (`core.js` `RVS` for the corals, `FISH_RVS`, `SEASLUG_RVS`; rule D5): every change to a progress
  rule appends `{v, at, why, msg}`; a change to how `Code.gs` `stats_` computes what the corals' replay reads from it
  (`mem`, `conf`, `fmt`, `gd`, the photos' time terms) is one. A version is not a frozen engine: the sheet always replays with the code's
  current rules, and a new version only makes every device take the replay once. The latest version of each list has no card (`msg` null; the cards of
  the earlier versions stay for the record, and `core.js` `rvMsgs` shows none for a jump that ends on a version without
  one), and a learned mark the replay takes away is not told (rule D6).
- **The device's own recalculations** (`memRecalc`, above; `model.js` `domRecalcAll`, a unit record of a subject other
  than the corals still on the former moving average) only approximate the replay from what a device keeps, for a
  device that never reached the sheet; a record adopted from the replay is never corrected by them.
- **The admin** shows the replayed numbers: Players from the sheet's own replay (`Code.gs` `replayedAll_`), the Journey
  replayed in the browser (`core.js` `replayProgress`), and "↻ saved" beside a value the saved copy still says
  otherwise.

### What the photo ratings do not use

**Response time: genus and photo** and **Response time as information on difficulty**: the photo Elo's ratings, the
unit offsets and the opening order take no answer time; a right answer's ability steps do ("Response time"), and a
photo's difficulty in the app takes its time term beside its rating ("The photo's time term"). Two studies measured what
the time could add on the unit and the photo side, and one option (time inside the photo Elo's step) was tried in three
simulated rounds and not adopted; their records are in the notebook, and the next step is ROADMAP "Time in the photo
rating".

### Response time, re-measured over every subject

Pierre, 2026-11-20: response time carries difficulty, experts included, even when the answer is right (either the
photo's or the question's difficulty for that player); a fact to integrate, not a hypothesis. How the engine takes it:
"The photo's time term" (step 1) and ROADMAP "Time in the photo rating" (step 2). This is the read-only re-measure of the same day, on the
sheet's Answers tab (6,653 rows, 2026-11-01 to 2026-11-20; players P1, P2…; the subject from `core.js` `rowSubject`; z
exactly as `rtWeight`; players are the statistical unit; the plan was declared before the runs). Nothing in the game
changed. Timed answers are those with seconds, not typed:

| Subject | Rows | Timed | Enlarged (players) | Timed players with 20+ | Photos timed by 2+ players | Photos with 5+ timed answers from 2+ players |
| --- | --- | --- | --- | --- | --- | --- |
| Corals | 3,662 | 3,020 | 284 (10) | 12 | 747 | 134 (107 by `tools/rtdecomp.py`'s definition) |
| Fish | 2,816 | 2,694 | 27 (4) | 9 | 361 | 5 |
| Sea slugs | 168 | 164 | 0 | 1 | 0 | 0 |

The ROADMAP thresholds (photo term about 120 photos, genus term 15-20 players, the player rule and enlargement about
5,000 timed answers and 10+ players): none met; the photo term is the closest, 107 of about 120 for corals.

- **A right answer's time and the next miss on the same unit, beyond today's Expected: no residual signal.** Mean z
  slope per player on the next answer's miss residual (the next format and the time since as covariates): corals
  +0.001 [−0.020, +0.022] (4 of 10 players positive, sign-flip p 0.91), fish −0.006 [−0.055, +0.043] (3 of 7, p 0.80);
  sea slugs "Not enough data yet". For corals this rules out an effect above about 1.5 points of next-miss probability for
  an answer twice as slow as the player's usual. It cannot tell an absent signal from one `rtWeight` already absorbs; the
  corals' dates hint at the second (to 2026-11-04, before the weight: +0.051 [−0.015, +0.116], 5 of 6 positive; from
  2026-11-05: −0.020 [−0.042, +0.001], 1 of 9; exploratory, neither half clear). On wrong answers: corals −0.010
  [−0.128, +0.108], fish −0.098 [−0.193, −0.004] (0 of 6, uncorrected: a slow miss is followed by fewer misses than
  predicted).
- **The answer's own time and its own miss** (descriptive: the time is known only after the answer). A slower answer is
  more often wrong beyond its Expected: corals +0.073 [+0.045, +0.101], 9 of 10 players, p 0.004; fish +0.102
  [+0.055, +0.150], 8 of 8, p 0.008.
- **Who carries the time** (shares of the variance of log seconds, after the number of choices, views, right or wrong
  and practice):

  | Subject | Player | Unit | Photo | Player × unit | Residual |
  | --- | --- | --- | --- | --- | --- |
  | Corals (12 players, 1,150 photos) | 4.7% [0.4, 11.9] | 3.2% [−0.7, 8.4] | 3.9% [0.1, 9.7] | 11.9% [−0.8, 22.2] | 76% |
  | Fish (9 players, 2,151 photos) | 12.7% [0.5, 24.2] | −0.5% [−10.8, 1.9] | 13.6% [−3.6, 24.3] | 11.0% [5.5, 22.3] | 63% |

  Most of the time is noise within an answer; the player's knowledge of the unit is the largest stable part in both. The
  corals' photo share is below the 15-18% of 2026-11-04 (a different method: REML and other fixed effects).
- **The photo's time from the other players predicts a miss, for corals** (exploratory; leave-player-out; Expected, the
  format and the others' time on the unit's other photos as covariates). From the others' right answers only,
  +0.086 [+0.039, +0.133], 10 of 12 players, p 0.002 (without the unit control +0.101 [+0.062, +0.140], 12 of 12); from
  all their answers +0.065 [+0.008, +0.122], p 0.031. A photo others answer right 1.6 times slower than their usual
  (z = 0.5) carries about 4 points more miss than its rating predicts. It uses the photo's answers from before and
  after: a lasting difficulty, where ROADMAP "Response time, photo term"'s replay is the online test. Fish +0.125
  [−0.230, +0.480], 5 players, 185 answers: "Not enough data yet". The others' enlargement rate of the photo (corals)
  +0.163 [−0.049, +0.375], p 0.093: not clear.
- **`rtWeight` (K 1.5, LO 0.5, HI 1.5) against no weight and a per-player K** (`tools/abilityeval.js`, a subject switch
  in a scratchpad copy identical to the repo tool on corals; the per-player K by leaving one player out over 0-3):
  corals 15 players, no time against today's `e` − `e+A` +0.000 [−0.001, +0.002], p 0.66, a per-player K +0.001
  [−0.000, +0.002] (worse, p 0.016); fish 9 players −0.000 [−0.003, +0.002], p 0.77 and +0.000 [−0.002, +0.003], p 0.99,
  K 0 for 8 of 9. By the declared test no K is clearly better than 1.5, and today's weight is not clearly better than
  none. Fish, exploratory: the weight helps after a fast right answer (removing it costs +0.007 [+0.003, +0.011]) and
  hurts after a slow one (removing it gains −0.010 [−0.018, −0.001]); after a slow right answer `e+A` predicts 0.81
  where players get 0.89, which hints that the slow side (`RTIME.LO`) is too harsh, to re-measure and not build until it
  holds in corals and fish together.
- Expected is under-confident in both subjects (the next answer predicted 0.79, actual 0.82 for corals; 0.81 and 0.87
  for fish); each player's own intercept takes it out of the slopes. The fish replay runs a tool built for corals (no
  false-alarm or mix-up rows, no format offsets), so its group rows are rougher.

## Multifactor analyses (`analysis.js`, admin Analyses)

The methods of the admin's Analyses (the models, the multiple-testing correction, the validation, the visualisation
study) are in [spec/analyses-method.md](spec/analyses-method.md); the stored report, in
[spec/analyses.md](spec/analyses.md).

## Considered and not adopted

What the code does instead of what was weighed and left out; the options, their figures and their dates are in the
notebook: [docs/archive/learning-notebook.md](archive/learning-notebook.md) (the section of the same name).

- **First answer per photo only**: not used. Every trusted answer of a player counts, weighted by the player's
  experience (`PHOTO_W`; "Photo memory" for what a repeat owes to memory).
- **Urnings**: not used. The photo ratings are Elo, with the drift the references describe ("Keeping Elo alive").
- **Coded tracks or tiers**: none. Every threshold is continuous or performance-driven; nothing is coded per kind of
  player.
- **Time between sessions** never changes progress, mastery or ability (rule L1). The exceptions are told where they
  act: the comeback after a break, photo memory ("Photo memory"), and the seconds an answer takes ("Response time"),
  which are evidence about that answer, never a decay.
- **Answer time compared within the same question format**: not used. One pooled median of the player's own timed
  answers (`RTIME`, `rtWeight`).
- **A narrower targeting for the corals' unanswered photos** (`CAL.U` 0.25, the photo spread around the genus offset):
  not adopted. `CAL.U` stays 1: in the rated world the shown score lagged about a point at 1,000 answers (a guardrail
  breached) and the sheet's photo ratings came out a little worse, true knowledge unchanged (notebook, "`CAL.U` 1 → 0.25
  for the corals").

## Real-answer replay (`tools/abilityeval.js`): judging a paired difference

The replay's last table compares each rule with the first one on the same answers: the paired difference of next-answer
log-loss (negative: the rule predicts better). The answers cluster in a few players, and a player's answers are
correlated (same person, same habits, a learning path over time), so a standard error that treats the answers as
independent is too narrow: the stats study (`docs/reviews/2026-11-05-stats-methods-study.md`, §0 point 4 and §5.2)
estimates about 1.6 times too narrow with even a tiny correlation within a player (its estimate; the correlation is
unknown). **Players are the unit of inference** (`paired`, `signFlip` and `SIGN` in `tools/abilityeval.js`):

- each player's own mean difference d_p over their answers in the row, then the plain mean of the d_p (each player one
  vote: a player with 400 answers weighs as much as one with 20);
- a 95% t interval on players − 1 degrees of freedom (the standard error of the d_p over the players);
- the two-sided p of a sign-flip test over the players (each d_p's sign flipped at random; exact, every pattern, up to 16
  players, else 9999 draws from a fixed seed, so a run gives the same p every time). With 10 players the smallest
  possible p is 2/1024 ≈ 0.002; with 5 it is 2/32 = 0.0625, so 5 players can never give p < 0.05.

The 'all' row is the primary measure; the group rows (number of choices, level bands, response time, after a false
alarm) are exploratory: many rows, no correction for their number. The figure per answer (the mean over the answers,
which is the answer-weighted mean of the d_p, ± a standard error that treats the answers as independent) is a second,
descriptive table, so the two can be compared; it is not a test. A percentile bootstrap over players is not used for the
interval: with about ten players it under-covers (Cameron, Gelbach & Miller 2008), and the wild cluster bootstrap of a
mean with Rademacher weights is the sign-flip test above. `tests/ability.test.js` checks it on a made-up log with one
dominant player (400 answers better with the second rule, five small players worse): per answer the interval is narrow
and clear, with the players as the unit it is wide, reaches both sides of 0, and the sign-flip p is well above 0.05.

## The frozen baselines (`tools/baseline/README.md`)

A change to the engine is judged against today's engine, which must stay runnable after the code moves on. A baseline
is a byte-for-byte copy of `core.js` and `model.js` on one commit of `main`, checked against its recorded hashes at
every load and loaded apart from the live engine (`tools/baseline/load.js` `core` and `selectors`), never served. `v1` is
the engine before the player state's switch-on: the Elo with its step sizes, `rtWeight`, the opening hold, the full
replay, today's draw, the selection in shadow and the bracket at `SEL_V` 4. The replays of the real log run their today
arm on the baseline they name (`--baseline`, `v1` by default), and `tests/baseline.test.js` pins each version's outputs
on a made-up log to those of the commit it was cut from. A version is never edited; the next one is cut in a PR of its
own (the README's steps).

## Validating a learning change (rule L11)

A change to what players see or learn is checked by the question it asks (rule L11, `docs/rules/learning.md`): the unit
tests and the CI smokes always; a simulation only for a mechanics question; effects and values by the real answer log
(rule L12, "Real-answer replay"). This section is the method for the rare mechanics run that needs a measure, in
simulated worlds where the truth is known: the run sizes, the two worlds, the profiles, the measures, the margins and
the commands.

**Run sizes (the levels).** A run is sized by what its question touches; the PR says why. A run that rule L11 allows
reads the table below, and its figures stay the minimum; a change the table's level 0 describes needs no simulation.

| Level | The change | App world | Rated world |
| --- | --- | --- | --- |
| 0 | no effect on learning: a wording, the UI, a test, code that gives the same answers | - | - |
| 1 | small and local: one kind of unit, a rare situation, a constant nudged | the subject touched, its profiles × 5 seeds × 300 questions | - |
| 2 | changes what players see or learn broadly: the draw, the bar, the opening, the levels, the score | as level 1 | 10 seeds per profile (20 if a result is near a margin) × 3,000 answers (10,000 when the change reaches genera, species or the score's shape), normal photos and one heavy-tailed variant |
| 3 | choosing a value | 30-40 seeds, sized from the spread seen | 40 seeds × 30,000 answers, both distributions |

At level 3, each setting is compared with the current value (or a fitted curve) with Dunnett or Holm, TOST judges "no
worse", and the value chosen is confirmed on fresh seeds (`--seed0`); a close level 1 or 2 result is "the measure
cannot tell", never a level 3 by itself.

**The cap.** Every check has a hard cap of 40 minutes of compute, at every level; when an agent reaches it, it stops
and returns what it has. Level 3 never runs on this machine: only with Pierre's explicit go, on GitHub runners ("On a
GitHub runner" below), with its duration announced first. An unclear result is reported as "the measure cannot tell",
never escalated automatically. A breach goes to Pierre only when it is failure-sized (rule L11), otherwise it is
reported in the PR.

The tools enforce it (`tools/checkbudget.js`, built into `node tools/learnsim.js` in both worlds; Pierre, Q405 and Q415):

- **One wall-clock budget, 40 minutes at every level and on every machine.** `--budget MIN` asks for less and never more.
  The clock starts when the compute does (the machine slot held), calibration included.
- **Plan, then run.** The run counts its jobs (profiles × seeds) and estimates their time on the workers: from a
  calibration, or from `--per-job SEC`, a job's time at the full length measured before (its `seconds` in an earlier
  `--out`, divided by the waves). Over the budget it **refuses to start** (exit 2) and says which options would fit: fewer
  seeds, a shorter run, fewer profiles. The rated world calibrates on its first job (at most 1,000 answers), its time
  scaled in a straight line, so it can under-estimate a long run (measured on a loaded 4-core machine, rated fish: 1,000
  answers 11 s, 3,000 answers 56 s; corals 4 s and 13 s). The app world calibrates on the run's own subject and
  profiles: its first wave of jobs side by side, as the run plays them, for a fifth of the run's length (300 to 1,000
  questions, a run of 300 or less being its own calibration; `tools/checkbudget.js` `calibLength`); past the
  calibration, the time of a job's questions grows as the square of their number, a time per answer in proportion to
  the answers so far (`grown`; the job's setup, preparation and end once); the slowest job of the wave sets the pace. A
  fish job's time per answer grows as units come into play (one lecture RA job alone: 4 s per 100 answers up to 300,
  8 s at 600, 15 s at 1,200, 30 to 55 s from 1,500; 2.8 minutes for 1,500 answers, 9.9 for 2,500, 13.7 for 3,000),
  where a straight line from 100 questions gives a seventh of a fish job past 2,500 answers. Grown from the calibration
  it gives 0.98 of that job's 3,000 answers and 1.02 of its 2,500; side by side, 4 jobs of 4,000 answers (26.5 minutes
  run) and 6 jobs of 2,500 on 6 workers (16.7) were estimated within a fifth of their time once the machine's load is
  counted (a calibration that ran 1.3 and 1.5 times slower on a busier machine gave 36 and 28 minutes). It
  over-estimates where the time per answer grows more slowly: fish at 1,500 answers 1.7 times, the corals 2 to 3 times
  past 1,000 questions (1 to 2.6 s per 100 answers over 1,500); `--per-job` from a measured run is then the honest
  estimate. The stop below is the cap; the estimate only spares a run that would be cut.
- **The calibration cannot be stopped once begun**, so a budget under 1 minute needs `--per-job`; if the calibration
  still ends past the budget, nothing more runs and the result is marked cut.
- **Stop cleanly.** At the budget the run stops sending jobs, ends the ones in flight (closes the browser, ends the
  threads) and prints and writes what it has, **marked cut**: a banner in the printout, `cut` and `budgetMin` in `--out`
  (`planned`, `done`, `elapsedMin`). Jobs go seed by seed, so a cut leaves whole seeds first. `tools/learncmp.js` repeats
  the mark in its report and compares the complete pairs only. A cut result that is clear stands; one short of the level's
  seeds is "the measure cannot tell", never read as no effect. A run cut before any job finished still writes its
  `--out`, with the cut and no runs, and exits 3.
- **Level 2's figures stay the minimum** for a run rule L11 allows: the defaults are not lowered to fit. When they do not fit in 40
  minutes, the check is split or its worlds narrowed to the ones the change touches, never shortened below them.
- **Level 3** (more than 20 seeds, or more than 10,000 answers in the rated world: level 2's ceilings above) **refuses to
  run** unless `--pierre-go "Q number or message, date"` (the reference of his go) is given **and**
  `GITHUB_ACTIONS=true`. Anywhere else it prints the `gh workflow run learncheck.yml …` command that dispatches it, and
  exits 2 before the slot or a browser. The 40-minute budget holds on
  the runner too, so a level-3 design at the table's sizes (40 seeds of 30,000 answers) does not fit one run: it is
  split into several checks, or Pierre decides otherwise (a constant, `MAX_MIN`).
- **A budget is per run; a paired check is two runs.** Before and after each get their own 40 minutes: on this machine
  an agent running both arms for one check gives each `--budget 20` so that the check's total stays within the cap. The
  workflow does it itself: one deadline for the whole check ("On a GitHub runner").

**Progressive, with valid statistics.** A large expected effect needs no high sensitivity: a check starts with the
level's fewest seeds and adds seeds only when a result lands near a margin (unclear), by the rule declared before
running (at level 2, the rated world 10 seeds, then 20; then "the measure cannot tell"). The error is split over the
looks declared, k of them: each look reads the one-sided bound at 1 − 0.10/k (two looks: 95%) and the primary at 0.05/k
(Bonferroni), so stopping on a result keeps the 90%.

- Before running, the PR declares one primary measure, its world, its checkpoint and its direction, and any cost the
  change is expected to bring (a guardrail it will move, with the bound accepted).
- The primary is tested pooled over the profiles with a stratified sign-flip test on the (profile, seed) pairs (exact
  up to 20 pairs, else 100,000 draws from a fixed seed); only if that passes, per profile under Holm.
- A guardrail ("Guardrails and margins" below) is held when the one-sided 90% bound of the paired difference stays
  inside its margin; unclear goes one step up within the cap, then is reported "the measure cannot tell"; a breach
  goes to Pierre only when it is failure-sized (rule L11), otherwise it is reported in the PR.
- Anything else is labelled exploratory, uncorrected. A mean larger than its spread is never a verdict (it passes about
  9% of cells with no effect).
- On real data (rule L12) the inference is per player, never per answer. A multifactor design (profile × parameter ×
  seed) gets the method suited to it, found before running (a mixed-effects model with seeds as random effects and the
  interactions in the model rather than many pairwise tests); the PR states the model and its assumptions and checks
  them. The statistics study behind all of this: `docs/reviews/2026-11-05-stats-methods-study.md` §0, §3.2, §4, §6.

**Limits.** What the worlds do not cover, so the PR says what it measured instead:

- **One world, the real data's.** The app world's learner reads each photo's difficulty from the app's own estimate
  (`photoDiff`; for the fish, the judged-ease prior) unless `--truth` gives a true one (`gen[:SD[:NOISE]]`: a normal
  spread around the genus's offset; or a file), so a change to the estimate changes the world too. A unit has a
  difficulty only when `--stats` carries the sheet's offsets. Each profile is one fixed player; the spread between
  players is the draws'.
- **Learners whose teaching ignores the photo.** The item learner: a right answer gains `rate × (1 − know)`, a miss 1.5 times that
  (`LEARNER.MISS`), the genus wrongly picked 0.5 times (`LEARNER.PICKED`), whatever the photo. A photo diet changes what
  it learns only through which units are asked and how often it misses; easier photos, fewer misses, teach it a
  little less, never because the photo itself was clearer. The rated world's count learner learns by the number of
  answers alone, so there only which units are asked counts. Whether easier photos teach less is for the real log.
- The app world's horizon is 300 questions (600 when the change acts later), so what comes later (genera from a
  family's Open Water or Advanced, species, circle 3, the score's shape at 10,000 answers and beyond) is judged in
  the rated world.
- Not in the rated world: the Again after a miss, the duels slipped into the quiz, the comeback and breaks, the
  surprise cards.
- `tools/learncmp.js` has the primary's sign-flip test, the guardrails' paired bounds and Holm over the profiles; the
  level 3 tests (Dunnett, TOST) are not in it. It reads a file cut by the budget and says so ("The cap" above); for an arm cut before any run finished (no run, only `cut`: the file the tool writes, or the workflow's stub) it reads no primary, whatever its kind (population ones included), and says it was not read.

**The two worlds.**

| | The app world | The rated world |
| --- | --- | --- |
| Tool | `node tools/learnsim.js [--subject fish]`, the real app in Chromium | `node tools/learnsim.js --world rated [--subject fish]` (`tools/ratedworld.js`) |
| Photos | the real pools, the app's estimate or `--truth` | d = μ(unit) + ε, ε ~ N(0, 0.46²) (the coral photo spread of the Analyses tab); heavy tails: 15% of the photos +1.5, or a scaled t with 3 degrees of freedom; judged ease e = round(3 − (ε + N(0, 0.35²)) / 0.5) on 1-5 |
| Units | the sheet's offsets with `--stats`, else 0 | fish: family μ ~ N(0, 0.37²), +0.5 in a declared look-alike group; genus and species μ ~ parent + N(0, 0.3²), +0.3 with siblings; corals: genus μ ~ N(0, σ²), σ `RATED.CORAL_GD`, the spread of the sheet's genus offsets `gd` |
| Players | one fixed player per profile | an ability offset π ~ N(0, 0.5²) per run |
| The app's estimates | its own | `--app truth`: told the truth ("fully rated"); `own`: its judged-ease prior alone; `sheet` (the corals): the sheet's photo Elo simulated on the players' own answers |
| Learner | item (default), field, exemplar | by the number of answers, and one whose gain depends on the answer and its feedback (as the item learner's) |
| Horizon | 300 questions (600 when the change acts later) | 3,000 answers at level 2 (10,000 when it touches genera, species or the score's shape), 30,000 at level 3 |

The rated world runs the app's own engine (`model.js` whole and the real `core.js`, below). **The anchor.** It was
checked against the app world on the fish: the shown score agreed, while the rated world's levels and right rates ran
lower (its learner has no photo memory, the world adds the units' μ and the player's π, and a guess is uniform among
the choices). So the rated world compares two arms within itself, as the protocol pairs them; its levels and right
rates are never read against the app world's. The figures are in the notebook.

**Long runs: the false-alarm counters.** Every unit's bar reads its false-alarm rate (`core.js` `faOf`): the times the
unit was given for another unit's photo (the other records' `conf` for it) over its chances (their `off` for it, plus
the typed questions of its rank). Scanning every record for each read made the cost of an answer grow with the units
met times the units read (the scan took most of a 10,000-answer fish run's time, and two thirds of a fish answer's in
the app). So the two sums are kept per unit, as integers, beside each progress object in memory, never on it: made in
one pass over the records at the object's first read (`faTable`), then kept by `scoreAnswer`, which adds 1 to a count
where it adds 1 to a record's `conf` or `off` (`faAdd`). A read is O(1) and an answer O(k), whatever the history, in
the app, the simulations and the sheet's replays and leaderboard alike. The typed chances are read at each read. Each
value is the scan's to the last bit: integer sums do not depend on their order, and a progress whose counts are not
plain maps of safe integers is scanned. Nothing is saved, sent or merged (rule D9): a progress loaded, reset or replaced
is another object, counted at its first read, and whatever writes the records in place other than the scorer drops its
counters (`core.js` `faDrop`): in the app, `sync.js` after an adopted replay or a merge; in the tests, every record a
smoke seeds or restores by hand. `FA_CHECK` checks every read against the scan, and
a difference throws: in every smoke's pages (`tests/facheck.js`), in `tools/learnsim.js --facheck`, and in
`tests/faof.test.js` (after every answer of made-up logs cut by loads, refills and resets, and of rated-world runs of
the fish, the corals and the sea slugs) and `tests/falife.test.js` (when the counters are made, kept and dropped). The
same simulator seed gives byte-identical `--out` files with the counters as with the scan (the date, commit and run time
aside).

**The rated world, built** (`tools/ratedworld.js`, `--world rated`; the distributions in its `RATED`, the one place they
are stated). The fish units are built as the app builds them (`core.js` `treeGen`, `treePhotos`, `app.js` `treeGenera`
cut out as `tests/rareease.js` cuts `model.js`): the families in three circles, their scientific genera, every game
photo. A seed draws its world: each unit's μ and each photo file's ε (above), the photo's judged ease from ε, the
player's π (each genus's and species' μ on a stream of its own, keyed by its id: a version with more or fewer units
plays the same photos and the same other units, so the arms stay paired; each photo file's ε, judged ease and time
intensity likewise, keyed by its file id, since 2026-11-27, REE-281: a refill of the candidate photos moves no other
photo's draw, where one stream over the sorted files moved them all); the same seed gives the same world, so two
versions of the app compare on it. Since 2026-12-11 (REE-256, Pierre: the new ids everywhere, the tools that read the old
ones included) the tool reads each data file as the app reads it (`core.js` `idsOfFile`), so its units are the ids of the
scheme (`fish:genus:Chromis`, `coral:genus:Acropora`) and the stream of a genus or a species is keyed by that id: **the
world was drawn again once**, each fish genus's and species' μ another draw of the same distribution (1,558 of them),
where the families', the corals', each photo's ε and judged ease and the player's π are the same as before. A run made
before that day does not pair with one made after it on the fish's genera and species. `tests/bracket.test.js` plays
families and corals only, and prints the same runs as before the change. `model.js` runs whole in a Node vm, with
the app's globals it reads written around it (the units, the photos, `pool`, the circles' gates, the scientific
genera's set, an in-memory store), and `core.js` `scoreAnswer` scores each answer as the game does (the Elo, the
domain-score bar, the global level, rule L2), so the aim, the start's lean, `photoSet` (Gaussian choice, `RARE`, the
floor), typed questions, `drawW`, `shaky`, `openChance`, `openPace`, `openRight`, `openPick`, the opening hold and the
exam are the app's own. Only the planner is written there, as `quiz.js` `planPhoto` reads: the first cards, a card when
the path allows one, a unit opened on a card asked once ready, the target by `nextTarget`, the choices by
`distractors` with the traps `trapsFor` asks (the plausible choices `plausibleK` count while the traps are fewer than 2,
every choice after), the photo aimed lower by the opening hold's ease and the player's own mix-ups (`holdEase`,
`confTerm`), the last two observations held back (`s.ro`), the session's window (`seenAdd`), the exam questions by `examSet` and `examTyped`. Not in it: the Again after a miss, the
duels slipped into the quiz, the comeback and breaks, the surprise cards. `--app truth`: `photoDiff` gives each photo's
true difficulty and the unit offsets make `genusDiff` give each unit's μ; `--app own`: the judged-ease prior alone (no
photo statistics, as the fish today); `--app sheet` (`runPop`; the corals only: a fish photo is shared by a family's and a genus's questions,
with two true difficulties): the sheet's photo Elo simulated. The profiles' players, one each, play the seed's world in turn; their answers are logged with simulated seconds (`RT`:
log t = log 6.5 + the photos' time intensity β − the player's speed τ − 0.4 if right + log 1.5 if typed + `--gap` × the
learner's true logit + noise; `--times` sets β: `rho25`, `rho0`, `views`, `fast`); every `--every` rounds `core.js` `eloOf`, `genusOffsetsOf` and `photoMemOf` are replayed on the log
and served to every player's app (`PSTAT`, `PTM`, `PGD`, `PMEM`), and the file's `pop` holds, per seed, the served ratings
(each with its photo's time term as the app adds it, `core.js` `ptimeOff`) against the truth at each checkpoint
(`rateErr`, the centred root mean square error; weighed by answers; the
correlation; the genus offsets' `gdErr`), which learncmp reads as population measures, one value per seed (an exact
sign-flip over the seeds). `--dist normal|tail|t3`. Circle 3 stays
closed unless `--beyond yes`, as in the app world (its offer left unanswered). The scientific names' offer, once a family
is at Advanced, is accepted, except by the casual diver. The learner: the profile's know per unit (`tools/learnprof.js`,
as the app world), the run's π, recognition sig(logit know + π − d − 0.5) on the true difficulty d of the photo shown,
else a guess among the choices (typed: "I don't know" half the time); it learns by the number of answers (rate × (1 −
know) per answer on the unit and per card). D\*: its mean chance on each of the unit's game photos alone. Rows hold what
learncmp reads (`dStar`, `knowSlate`, `met`, `right`, `prog`, `f`, `kinds`, `score`, `plateau`; per run `owAt`, `advAt`,
`c3`, `expo`, `preOW`), at the guardrails' checkpoints (100, 300, 1,000, 3,000, 10,000, 30,000) up to the horizon.

**The corals**: the coral units as the app builds them (`core.js` `applyCuration` and `applySlots`,
`app.js` `applyForms` and `imrFormsOf` cut out the same way; the extra genera, Millepora and the bonus genera, too): the
40 genera of the slate and the bonus genera, their game photos in their three views (a question shows those
`photoSet` picks; one view alone is the single-view case). Each genus's μ ~ N(0, `RATED.CORAL_GD`²), **0.286: the SD of the
sheet's genus offsets `gd` measured with the photos rated against the genus ability; 0.370 with the rating against the
level, the sensitivity variant (`--coralsd 0.37`)**; no photo has a
judged ease, so the share under ease 4 is not measured there. The bonus genera come into play once their offer is on,
as in the app world; there is no global score, so the shown score is the units' mean (`progPct`).
**The learners**: `--learner count` (the default), by the number of answers, as above; `--learner item`, whose gain
depends on the answer and its feedback, as learnsim's item learner: a right answer teaches rate × (1 − know), a miss
1.5 times that (`ITEM.MISS`), the unit wrongly given 0.5 times (`ITEM.PICKED`), a card as one right answer.

**Profiles** (the same list for both subjects where it applies; in the rated world each run also draws π). The two IMR
levels are learnsim's `lectureRA` and `strongRA` (the first-launch answer "IMR course"):

| Profile | Who | Corals | Fish |
| --- | --- | --- | --- |
| Beginner | knows nothing of the subject | every genus at 2% | every family at the floor; both names |
| Casual diver | a diver who knows the common fish by sight, wants their common names | - | the common families a little, and the commonest species of each; common names only |
| Lecture RA | an RA who has just had the IMR lecture: knows the course's names and groups, has practised little | the lecture's genera at 55%, the others 10% | the IMR families half known; the cheatsheet's 24 species a little less; both names; the IMR genera from Open Water |
| Strong RA | an RA with practice behind the lecture | the IMR lecture groups, in the course's order, until 60% of the slate is covered, at 85%; the others 10% | the IMR families and their genera well known; the cheatsheet's species and the 3 commonest of each IMR family a little less; both names |
| Expert | knows nearly everything | every genus at 93% | every family, genus and species at 93%; both names |

Built in `tools/learnprof.js` (one list, loaded by learnsim in Node and in the page; the rated world reads the same list),
never by data order. The default list of a subject is every profile with a part for it (`--profiles` picks others;
`strongBack` and `spotty` stay by name). Corals: the lecture RA knows the 34 genera numbered on the IMR slate at 0.55;
the strong RA the IMR lecture groups in the course's order (a starred genus in the group of its look-alikes) until 60%
of the slate is covered, at 0.85; the others 0.1. Fish: the lecture RA knows the circle-1 families at 0.5 and their IMR
genera too (`imrg`); the strong RA the circle-1 families and every genus of theirs at 0.85; the others 0.1; the expert
every family, genus and species at 0.93; the beginner everything at 0.02; the casual diver, at 0.3, the most common
families near Dauin (their weights in the global score's tree) until they carry half of the weight, the rest at 0.02,
and declines the scientific names (Not now on the set's offer). The species units (by common name), in both worlds
(`sp`, `knownSpecies`): the lecture RA knows the 24 most sighted of the IMR course PDF's cheatsheet (`fish.json` `cs`)
at 0.4; the strong RA those and the first 3 of each circle-1 family in its order (the commonness order they open in)
at 0.7; the casual diver the first of each family it knows at 0.3; the expert all at 0.93; the others start at the
profile's low value, so a species starting from its family's ability is still met. `--spknow off`: every species at
the low value, as before (a paired run against a version without them passes it to both arms). These fish values are
assumptions, not fits: on 2026-11-19 the real log had no species answer, 5 players with 200 fish answers or more, and
right rates set by the draw's target (ROADMAP "Simulated profiles fitted to real players"). First-launch answer
(`learnprof.js` `choice`, with `--choice auto` and in the rated world): the beginner and the casual diver "new", the
lecture RA "imr", the others "know". Learning rate 0.12; the expert 0.05. Two more profiles, run by name only (`--profiles`): `strongBack`
(knows 4 genera in 5 well, the rest hardly) and `spotty` (knows the genera of some IMR lecture groups as an expert does,
the others hardly).

**Measures** every run reports (the guardrails among them in the table below):

- per-unit knowledge: the judge's D\* (one photo alone, no choices, over the unit's photo distribution), by kind of unit
  (families, genera, species by common and by scientific name), and the bar against it, E = bar − D\*;
- the global score as shown and its components (`core.js` `treeScore`: Entries, Genera, Common names, Scientific
  names, credit; by circle), at each checkpoint;
- the levels: the answers to the first unit at Open Water, units at Open Water and at Advanced by kind at each
  checkpoint, the answer at which circle 3 opens;
- plateaus: the longest stretch of answers without one more point of the shown score;
- the photos: the share under ease 4 among the questions on units under Open Water, and the photo exposure that rates
  them (answers per photo, answers on photos under ease 4);
- right %, the Elo error against D\*, units met, `open/15`.

**Guardrails and margins** (the smallest change that matters, in each measure's units; one-sided 90% bound of the
paired difference on the side of harm; `GUARDRAILS` in `tools/learncmp.js`):

| Guardrail | Checkpoints | Margin | Why this margin |
| --- | --- | --- | --- |
| True knowledge (`know`: D\*, or `knowSlate` in the app world) | 300 and 600 questions; 1,000 and 3,000 answers | −0.02 | 2 photos in 100 named less well: the statistics study's scale, and below what a player can feel |
| E = bar − D\*, the over-claim side (`over`) | the same | +0.03 | the bar must not promise more than the player can do; 3 points of a bar is about the smallest step a player reads |
| The global score as shown (`score`) | 1,000 and 3,000 answers (rated world) | −1 point | the % is shown rounded to the point: one point is the smallest change a player sees |
| Answers to the first unit at Open Water (`firstOW`) | the run | +20% or +10 answers, the larger | the first level is the hook; a wait a fifth longer is felt, 10 answers is a short session's worth |
| Units at Open Water (`unitsOW`) | 300 questions; 1,000 answers | −2 units or −5%, the larger | two families or genera fewer is what a player sees on My progress; 5% scales it to a large set |
| Longest plateau of the shown score (`plateau`) | the run | +20% | fast at the start, slow after: no flat stretch a fifth longer |
| Share under ease 4 before Open Water (`hard`) | questions 1-300; answers 1-1,000 | +0.05 | half of the 0.1 share the cap sets (`RARE.SHARE`): a change must not undo half of it unnoticed |
| Questions a player more likely misses than gets right (`tooHard`: true success under 0.5; rated world) | questions 1-300 | +0.02 | two questions in 100, the scale of `know`'s margin; at every level, where `hard` reads only before Open Water (Pierre, 2026-11-24 14:47, «oui») |
| Recent colony shown again (`near`: the share of questions showing a colony shown in the 9 before) | questions 1-300; 1-1,000 | +0.03 | three questions in 100, a little over one a session (same «oui») |
| Answers per photo shown (`perPhoto`: exposure) | questions 1-300, 1-1,000; answers 1-3,000 | +5% | a twentieth more answers on the photos already shown (same «oui») |
| Photos rated per 1,000 answers (`rated`: the seed's profiles pooled, one value per seed; rated world) | answers 1-300, 1-1,000, 1-3,000 | −5% | the draw must keep favouring the rating of photos, at a cost to players now: «il faut qu'on maintienne un mécanisme qui favorise la notation des photos, même si c'est au dépend des joueurs actuels» (Pierre, 2026-11-24 14:47). A photo's worth of rating is its pooled answers up to `RATE.N` (5, `PDIFF.W`: where answers weigh as much as the judged-ease prior); the margin is a twentieth, as `perPhoto`'s |
| Units met (`met`) | 100 and 300 questions | −2 units or −5%, the larger (corals: −2 genera) | the pace of new units, as the CI test reads it; two units is a card or two a session |
| Fish families at Advanced (`famAdv`) | 300 and 600 questions; 1,000, 3,000 and 10,000 answers | −2 families or −5%, the larger | the families' pace while genera and species share the draw; the margin of the units at Open Water |

None comes from the seeds' spread, which only sizes the seeds. A change meant to move one of them declares that cost
and its accepted bound before running (rule L11). Neither world belongs in the hourly analyses Action (its 2 hours serve
the real log).

**Commands.** Each arm runs on the same seeds, then `tools/learncmp.js` pairs the two files and judges them (offline,
under a second; `--list` prints its measures and guardrails):

```
node tools/learnsim.js --subject fish --out before.json          # on main; the change's branch: --out after.json
node tools/learncmp.js before.json after.json --primary hard@300:down [--cost met@100:-3] [--looks 2] [--json r.json]
# the rated world (level 2 and 3): the same, with
node tools/learnsim.js --world rated --subject fish --seeds 10 --questions 3000 --out before.json [--dist tail] [--app own]
node tools/learncmp.js before.json after.json --primary score@3000:up
# an arm of the one draw (REE-245, model.js ONE, off in the app): --draw one[,floor][,memt][,noref] | none (the positive control),
# --easenoise 0.6 the weak-ease world; the rated world only
node tools/learnsim.js --world rated --subject fish --app own --seeds 10 --questions 3000 --draw one --out after.json
node tools/learncmp.js before.json after.json --primary zone@1000:down --looks 2
```

It pairs the runs by (profile, seed) and prints, ready for the PR: the primary (`MEASURE@CHECKPOINT:up|down`, declared
before running), the stratified sign-flip pooled over the profiles (each pair's difference over its profile's root mean
square difference, a scale a sign flip leaves unchanged so the test stays exact; T the sum; two-sided p, exact up to 20
pairs, else 100,000 draws from seed 1), clear when p ≤ 0.05 / looks and T goes the declared way, and
only then each profile's paired t under Holm; then every guardrail of the table above at the checkpoints both files
reach, per profile: before → after, the paired difference and its one-sided bound at 1 − 0.10 / looks on the side of
harm (paired t), held, unclear or breached, and the before/after correlation r in `--json`. A guardrail is judged against
its margin ("the larger" against the before mean of that profile; the corals' units met against 2 genera), or against
the bound a `--cost` declares. Settings that differ between the files are printed, runs in one file only are left out.
A guardrail with no valid pair (the share under ease 4 on the corals, whose photos have no judged ease) is listed as not
measured, never held.

What learnsim measures for it (each run's rows at the checkpoints, `tools/learnsim.js` header): `kinds`, per kind of
unit (the subject's rank for its slate, `rankOf` for a set's units such as the fish scientific genera, the corals' bonus
genera apart) the units, those met, at Open Water and at Advanced, D\* and E = bar − D\* over those met; `score`, the
shown score (`headPct`) and, for the fish, its components (`treeScore`: entries, genera, common, scientific, S, credit,
raw, by circle); `plateau`, the longest stretch so far without a new high of the shown score; per run `owAt` and `advAt`
(the answer at which each unit first reached each level) and `c3` (circle 3 offered, met); with `expo` and `preOW`, the
photo exposure. The measures learncmp reads (`--list` prints them; any may be the primary): the ones above (`know`,
`over`, `met`, `hard`, `score`, `entries`, `credit`, `firstOW`, `unitsOW`, `unitsAdv`, `plateau`, `c3`, `hardAns`,
`perPhoto`, `right`, `prog`, `thErr`), `near` (repeats within 9 questions), `zone` and `tooHard` (the rated world's per-question
true success q of the simulated learner, 1 / n + (1 − 1 / n) σ(gap) with n the choices shown (it guesses among all of them), typed
σ(gap), against the aim a then: `zone` is the mean of |q − a| over questions 1 to N, either side of the aim; `tooHard` the share
with q under 0.5; both need a file with this tool's `zq` and `za`; `zoneK` and `tooHardK` read the same questions with the
engine's guess rate, 1 / k with k the plausible choices, as the design's section 7.1 worded it: a sensitivity, listed under "Also
measured". They differ only where fewer choices are plausible than shown, and the learner does not guess among the plausible ones
alone: the design's wording was changed to the learner's own, after Codex's review of #1690, before any run was read), `rated` (the seed's profiles' runs pooled; the guardrails table), `learned` (units whose exam was passed), the fish's `genShare`, `famAdv` and
`spShare` (the shares of answers on the scientific genera and on the species, the families at Advanced), `unopen`
(the rated world's `uo`: the share of the questions below the base level, among choices, naming a unit never opened),
`firstGen` and `firstSp` (the question that first asked a scientific genus, a species), the phase
photos' shares (`phEarly`, `phLate`, `phEasy`, `phOther`, `phAns`), the measures after a break (`learnsim --breaks`:
`cbLen`, `cbLong`, `cbRight`, `afterRight`, `held`, `holdAfter`, `open15`, read per break and per profile with their
one-sided bounds, no margin) and the population measures of `--app sheet` (`rateErr`, `rateErrW`, `rateCorr`, `gdErr`:
one value per seed, an exact sign-flip over the seeds). `firstOW` and `unitsAdv` leave the corals' bonus genera out, and
a run where no unit reached Open Water drops its pair. After the guardrails, learncmp also prints, with no margin, the
right %, `genShare` and `spShare` at each checkpoint (its `WATCH`), with the one-sided bounds either side.

**On a GitHub runner** (the checks too long for the shared machine, level 3 among them, which also needs Pierre's go):
Actions › "Learning check (tier 2)" › Run workflow (`.github/workflows/learncheck.yml`, manual dispatch only; the job's
limit is 90 minutes: the setup, the 40 of compute, the report). **The workflow carries the cap and the go itself**, not
left to the compared checkouts (rule L11; Pierre, Q405 and Q415): a check is 40 minutes of compute **in total**, however
many runs (two arms, one or both worlds: two or four runs). One deadline is set before the first run; each run gets
the equal share of it (10 minutes a run with both worlds, 20 with one) or the `budget` input (minutes per run, `runs x
budget` at most 40, refused otherwise), less where the deadline is nearer; learnsim's `--budget` stops a minute before
the hard limit, and `timeout` ends the run at that limit whatever its checkout does (an older `before` ignores
`--budget`), never past the deadline. A run that leaves no file (killed, or cut before its first job) gets a stub marked
cut with no runs, which `tools/learncmp.js` reads: it compares what exists and says the primary was not read, never
reading the cut as no effect. A run that overruns takes the next one's time, never the cap. Under 2 minutes left, the
run is not started. A check that does not fit (the defaults, fish in both worlds, are an hour) is split, one world at a
time, or narrowed, never lowered below the figures above. **Level 3** (over 20 seeds, or over 10,000 answers when the
rated world runs) needs `pierre_go`, the reference of Pierre's go (a Q number or message, and the date): the first step
refuses without it, before either checkout is read, and `args` cannot carry `--seeds`, `--questions`, `--budget`,
`--per-job`, `--pierre-go`, `--world`, `--subject` or `--out`. With the version with the change (`after`: its branch),
the one to compare it with (`before`, `main` by default), the subject, the world (`both`, `app` or `rated`), the seeds,
the questions (app world) and answers (rated world), the primary declared before running (`hard@300:down`, empty for
guardrails only) and the world it is read in when both run (`primary_world`; the other world reports its guardrails),
the looks, the budget, the go and any other learnsim option (`--profiles beginner,expert --dist tail`). It runs learnsim
on both versions with the same seeds (4 workers), then `tools/learncmp.js` of the version with the change, and puts its
report in the run's summary; it commits nothing and keeps no artifact. With `gh`: `gh workflow run learncheck.yml -f after=<branch> -f subject=fish
-f primary=hard@300:down`. Inputs are checked against narrow patterns before any command reads them.

**Figures.** The anchor's figures and the speeds measured, **The score's shape** (the fish global score in the rated
world: fast at the start, slower after) and the **First run: the cap under ease 4 before Open Water** (`RARE.SHARE`, the
first change checked with this protocol) are in the notebook (`docs/archive/learning-notebook.md`, "Validating a
learning change").

### One draw at every level: the level-2 simulation (REE-245)

**Question (rule L11, mechanics).** With `model.js` `ONE.on` (no `RARE`, no floor, no variety lift, each observation's weight
divided by the pool's density at its difficulty: [the design](reviews/2026-11-24-one-draw-at-every-level.md), sections 3 and 7),
does a question's true chance of a right answer sit as near the aim as today, at every level, without sending a player questions
they more likely miss, repeating photos, or slowing the rating of photos? It follows from the rules in this simulator's worlds. It
does not say how people learn: the real log judges that after a build (rule L12, design section 7.4). Decided (Pierre, 2026-11-24
13:50): one continuous draw at every level, built only after this simulation, never on by default before it. The switch stays off
here.

**Declared before any run** (2026-12-01, Manila; `origin/main` at `cd2c99bc`, tools and switch in this PR). Level 2 (the draw
changes what every player sees), the rated world, 10 seeds per profile, 3,000 answers (a second look at 20 seeds only where a
result lands near a threshold), `--budget 20` per run (a paired check is two runs, rule L11's cap).

| Check | World | Pair | Seeds |
| --- | --- | --- | --- |
| **Primary** | fish, normal photos, `--app own` (the judged-ease prior alone, as the fish today: the only mode where the draw reads the ease a weak-ease world weakens) | main → `--draw one` | 10 × 5 profiles |
| Positive control | the same | main → `--draw none` (`RARE` taken out, nothing in its place) | 3 × 5 profiles |
| Weak-ease world | the same, `--easenoise 0.6` (about REE-85's −0.19 logit a point within a family, against −0.32 at 0.35) | main → one, both in it | 10 × 5 |
| Corals | `--subject coral`, normal photos, `--app truth` (no judged ease, no `hard`) | main → one | 10 × 4 profiles |
| Arms | the primary's world | main → `one,floor`; main → `one,memt`; main → `one,noref` (and each against the plain one draw, descriptive) | 10 × 5 each |
| If the cap allows | fish `--app truth`; fish `--dist tail` | main → one | 10 × 5 |

**Primary:** `zone@1000`, **down**: the mean |q − a| over answers 1 to 1,000 (q the question's true success, a the aim then),
pooled over the five fish profiles with the stratified sign-flip on the (profile, seed) pairs, then per profile under Holm;
clear when p ≤ 0.025 (two looks) and the pooled difference goes down. Why this measure: it has no phase, it counts too hard and too
easy alike, and it reads the success the engine aims for. Its limit, as the design says: the rated world's beginner starts every
unit near the guess rate, so the other profiles carry the start.

**Failure-sized thresholds** (what a player would notice; nothing finer is read as a verdict):

- **The draw fails the mechanics** when, in the primary or the weak-ease world, any of: the pooled mean `zone@1000` difference is
  +0.02 or more (two points of success further from the aim on average, a clear rise at any size being reported as a regression);
  `tooHard@300` is breached (the paired mean beyond +0.02) for any profile; `near` or `perPhoto` is breached. A breach goes to
  Pierre; an unclear cell takes the second look, then "the measure cannot tell".
- **The photo ratings** (`rated`): a breach (the mean fall beyond 5%) is not a failure of the draw but chooses the arm: if the
  plain one draw breaches it and the arm with the floor holds it, the floor is what a build proposes. The simplest arm that holds
  the primary and every guardrail is the one a build proposes.
- **The positive control is seen** when main → none rises on `zone@1000` pooled, clear (p ≤ 0.05, 3 seeds, exact), against the
  declared direction of the primary; else `zone` and `tooHard` cannot judge a beginner's draw and the primary is reported as "the
  measure cannot tell".
- **Passes** when the primary is clear and nothing above fails.

**Guardrails** are the table above, each profile at its margin, the one-sided 90% bound (95% at two looks), with `tooHard`,
`near`, `perPhoto` and `rated` from Pierre's «oui» and 14:47 words. **Costs declared:** `hard` (the share under ease 4 before Open
Water) breaches for the strong profiles and the expert: it is the intended effect (the design's aim 2, an expert meets real
challenges from a unit's first questions), reported, not judged. `perPhoto` may rise for a beginner on thin families; its margin is the
bound accepted. Not run: the fish app world (5 × 5 × 300) of the design's section 7.3, whose Chromium cost the brief did not
ask for; the mechanics study on the harness (section 7.2). The simulator's count learner has no memory of a photo and no
teaching by the photo (above): what a beginner learns on ease 3 against the same easy photo again is for the real log.

**Amendments, before the runs they concern were read** (the PR's comments carry the dates). The planner estimated 10 minutes for 50
fish jobs of 3,000 answers; they took about 31 minutes on the shared machine, so each 10-seed fish arm was run in two halves
(seeds 1-5, 6-10, each within `--budget 20`) and merged by seed, the seeds being independent and deterministic. The weak-ease pair
and the three arms ran at 5 seeds (seeds 1-5), the arms exploratory as declared. Fish `--app truth` and `--dist tail` were not run.
The true success `zq` was changed from the design's 1 / k to the learner's own 1 / n (n the choices shown) after Codex's review,
before any run was read; the design's reading is kept as `zoneK` and `tooHardK`.

**Results** (2026-12-01, `origin/main` at `cd2c99bc`, this PR's tools; the files are not kept in the repository: the commands above
make them again). Seeds paired by (profile, seed); the primary is `zone@1000`, two looks declared so one-sided bounds are at 95% and
the primary at 0.025.

*zone@1000, mean |q − a| over answers 1-1,000: the paired difference arm − main (arm − one for the last three rows), pooled over
the profiles by the stratified sign-flip.* A value near 0.16-0.20 is where main sits.

| Pair | Pairs | Pooled mean | Sign-flip p | Beginner | Casual | Lecture RA | Strong RA | Expert |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Primary:** fish own, main → one | 50 | −0.0009 | 0.205 | +0.0005 | −0.0019 | +0.0004 | −0.0018 | −0.0017 |
| Positive control: main → none (seeds 1-3) | 15 | +0.0007 | 0.420 | +0.0024 | +0.0002 | +0.0030 | −0.0002 | −0.0017 |
| Weak ease (0.6), main → one (seeds 1-5) | 25 | +0.0005 | 0.504 | +0.0008 | +0.0004 | +0.0014 | +0.0017 | −0.0018 |
| Corals, main → one | 40 | −0.0015 | 0.002 | −0.0032 | - | −0.0011 | −0.0015 | −0.0003 |
| Arm floor, main → arm (seeds 1-5) | 25 | −0.0012 | 0.148 | −0.0006 | +0.0003 | −0.0020 | −0.0025 | −0.0014 |
| Arm memory, main → arm | 25 | −0.0027 | 0.009 | −0.0032 | −0.0045 | −0.0015 | −0.0017 | −0.0027 |
| Arm without `refLevel`, main → arm | 25 | −0.0017 | 0.051 | +0.0009 | −0.0001 | −0.0014 | −0.0038 | −0.0040 |
| Floor, one → arm | 25 | −0.0006 | 0.413 | −0.0009 | +0.0004 | −0.0012 | −0.0010 | −0.0003 |
| Memory, one → arm | 25 | −0.0021 | 0.024 | −0.0035 | −0.0044 | −0.0006 | −0.0002 | −0.0015 |
| Without `refLevel`, one → arm | 25 | −0.0010 | 0.207 | +0.0006 | −0.0000 | −0.0005 | −0.0023 | −0.0028 |

*tooHard@300 (the share of questions with true success under 0.5), before → after [one-sided 95% bound]; margin +0.02.* The
beginner, then the casual diver (the others sit near 0 to 0.15 and held, the expert at 0).

| Pair | Beginner | Casual diver |
| --- | --- | --- |
| Primary, main → one | 0.279 → 0.305, +0.026 [+0.035] **breached** | 0.258 → 0.263, +0.005 [+0.016] held |
| Control, main → none | 0.299 → 0.314, +0.016 [+0.055] unclear | 0.294 → 0.283, −0.011 [+0.015] held |
| Weak ease, main → one | 0.327 → 0.346, +0.019 [+0.063] unclear | 0.315 → 0.319, +0.003 [+0.032] unclear |
| Corals, main → one | 0.271 → 0.267, −0.004 [+0.018] held | - |
| Floor, main → arm | 0.308 → 0.333, +0.025 [+0.040] **breached** | 0.286 → 0.309, +0.023 [+0.068] **breached** |
| Memory, main → arm | 0.308 → 0.341, +0.033 [+0.081] **breached** | 0.286 → 0.281, −0.005 [+0.040] unclear |
| Without `refLevel`, main → arm | 0.308 → 0.327, +0.019 [+0.051] unclear | 0.286 → 0.290, +0.004 [+0.027] unclear |

*Exposure and the photo ratings, at 3,000 answers.* `perPhoto` (answers per photo shown) before → after, beginner and casual diver;
`rated` (photos rated per 1,000 answers, the seed's profiles pooled; 200 is its ceiling) before → after, with the one-sided bound of
the difference and the verdict. `near` is 0.000 in every cell of every arm (the window and the last two observations already hold
a colony back for ten questions), so it judges nothing here.

| Pair | `perPhoto` beginner | `perPhoto` casual diver | `rated`@1000 | `rated`@3000 |
| --- | --- | --- | --- | --- |
| Primary, main → one | 1.225 → 1.211, held | 1.269 → 1.288, held | 198.7 → 199.5, held | 191.6 → 192.1, held |
| Corals, main → one | 2.288 → 2.290, held | - | 211.2 → 211.7, held | 125.0 → 125.0, held |
| Floor, main → arm | 1.233 → 1.202, held | 1.276 → 1.280, held | 198.2 → 199.3, held | 190.6 → 191.9, held |
| Memory, main → arm | 1.233 → 1.518, +0.284 [+0.367] **breached** | 1.276 → 1.621, +0.344 [+0.442] **breached** | 198.2 → 191.8, −6.4 [−12.6] unclear | 190.6 → 176.4, −14.2 [−19.3] **breached** |
| Without `refLevel`, main → arm | 1.233 → 1.181, held | 1.276 → 1.271, held | 198.2 → 199.4, held | 190.6 → 192.9, held |

*Guardrails not held, primary world (main → one, 10 seeds):* `hard` breaches for all five profiles at 300 and 1,000 questions
(+0.10 to +0.37, the declared cost: the strong RA 0.104 → 0.391 and the expert 0.103 → 0.470 at 300, aim 2); `tooHard@300` for the
beginner (above); `firstOW` for the lecture RA (78.7 → 96.6 answers, +17.9 against a margin of 15.7); `unitsOW@1000` for the casual
diver (23.0 → 20.7, −2.3 against −2.0). Fifteen cells are unclear (`over@300` for the beginner, `score@1000` for three profiles, `firstOW`,
`unitsOW`, the plateau, `met` and `famAdv` for some); every other cell is held, among them `know` everywhere, `perPhoto`, `near` and `rated`. **Corals (main → one, 10 seeds):** `tooHard`, `near`, `perPhoto`
and `rated` held; `score@1000` for the lecture RA (59.5 → 57.4, −2.1 against −1), `firstOW` for the beginner (187.3 → 234.4
answers, +47.1), `unitsOW@1000` for the lecture RA (30.6 → 28.4, −2.2) and the strong RA's longest plateau (250 → 315, +65 against
+50) breached; eight cells unclear. **Weak ease (5 seeds):** `hard` as above, nothing else breached, 34 cells unclear.

**What this says, within the declared limits.**

- **The primary cannot tell, and the control is why.** In the fish with the judged-ease prior alone, `zone@1000` does not move:
  pooled −0.0009 (p 0.205), no profile beyond ±0.002, nowhere near the failure size of +0.02. But the positive control is not seen:
  taking `RARE` out and putting nothing in its place moves `zone` by +0.0007 (p 0.42) and `tooHard@300` for the beginner by
  +0.016 (unclear), where `hard` sees it plainly (+0.08 to +0.35 at 300). So by the declared rule, `zone` and `tooHard` cannot
  judge a beginner's draw in this world: the beginner starts every unit near the guess rate (the design's own limit), and a
  photo's difficulty moves the true success little there. A flat `zone` is therefore no evidence that the one draw is as good as today's.
- **One declared failure size is met: `tooHard@300` for the beginner, main → one** (+0.026, bound +0.035, margin +0.02). The same
  guardrail does not breach in the weak-ease world (+0.019, unclear at 5 seeds) or the corals, and cannot see the control (previous
  point), so the breach is a reading to weigh, not a measured harm; it goes to the integrator under rule L11.
- **The corals** show the one draw moving `zone` down by 0.0015, clear pooled, none of it clear per profile under Holm, with four
  breaches of the older guardrails (the first unit's Open Water 47 answers later for the beginner, the lecture RA's score at 1,000
  answers 2.1 points lower). They were not in the declared failure list; they are reported for the integrator's reading.
- **The photo ratings and exposure** are held by the one draw in both subjects, but `rated` sits at 199 of 200 at 1,000 answers: five profiles
  pooled over thousands of photos rarely meet a photo twice, so it judges little before 3,000 answers (where the fish give 191.6 →
  192.1) and cannot see the floor's effect (floor, main → arm: 198.2 → 199.3). `perPhoto` is the sharper exposure measure, and it
  is held for the plain one draw. Taking the floor and the lift out costs the ratings nothing measurable here; the floor arm adds
  nothing to the plain one draw (every difference within noise: zone −0.0006, p 0.41) and carries the same `tooHard` breach.
- **The memory-reading targeting** lowers `zone` clearly against main (−0.0027, p 0.009) and, only just, against the plain one draw
  (−0.0021, p 0.024 against the declared 0.025), at the price of the repeats Pierre accepted for the beginner: `perPhoto@3000`
  breaches for the beginner (+0.28 answers per photo), the casual diver (+0.34) and the lecture RA (+0.22), and `rated@3000` falls
  by 14.2 (7%), a breach. It is the arm that gets closest to the aim and the one that costs the ratings; it holds the primary and
  breaks two guardrails. Pierre's «il faut qu'on maintienne un mécanisme qui favorise la notation des photos» decides between them,
  not this table.
- **Without the `refLevel` bonus** is indistinguishable from the plain one draw on `zone` (−0.0010, p 0.207), `tooHard` (beginner −0.001,
  unclear) and the exposure (`perPhoto` and `rated` held, a little better). `hard` differs only where the bonus pulled easy photos into
  the strong profiles' and the expert's draws (lecture RA, strong RA and expert breach `hard@300` against the plain one draw, the intended
  direction of aim 2). Pierre's rule on Q5, «if it matches, the bonus goes», is met on these measures; the real log reads the beginner's first photos.
- **What these tables do not say:** nothing about how people learn (rule L11); the weak-ease and arm results are 5 seeds, the arms
  exploratory; no second look at 20 seeds was run, because the declared failure (`tooHard`) already breached and the rest is within
  the cap's reach only by hours of machine slot; the fish `--app truth`, heavy-tailed and app-world checks were not run.
  **The switch stays off. Turning it on is a separate PR after the integrator reads this.**

## Simulation (`tests/profiles.smoke.js`, `tools/learnsim.js`)

Simulated players driven through the real app, as the code runs them today: a pacing test in CI and a learning-outcome
simulation for reading. Every value is the code's, and the code wins where this text and it differ. The calibrations,
baselines and studies made with them, with their dates, are in the notebook:
[docs/archive/learning-notebook.md](archive/learning-notebook.md). How a learning change is validated with them (the
app world and the rated world, the profiles, the measures and their guardrails, `tools/learncmp.js`, the workflow):
"Validating a learning change" above.

In both, the app runs untouched and only the player is simulated, by a learner of ours: a few round numbers, neither
the app's model nor fitted to real answers. Their numbers show trends and compare two versions of the app on the same
seeds; they say nothing of a real player's level.

### The pacing test (CI)

`tests/profiles.smoke.js`, run by the smokes workflow (`.github/workflows/smokes.yml`, job `profiles`; locally
`node tests/profiles.smoke.js`).

- **Three players** through the real photo quiz, 300 questions each, from a fresh start (no opening hold, no comeback,
  no Open all), the first-meeting cards read through: a beginner (every slate genus known at 0.02), an RA after one
  lecture (0.55 on 2 slate genera in 5, in data order, and 0.1 on the others) and an expert (0.93). Nothing in the app
  is set per profile. The app's `Math.random` and the player's own generator are seeded, so a run repeats.
- **The player** (the test's own): it recognises the genus shown with σ(logit know − d − 0.5 for a photo shown alone),
  d the mean `photoDiff` of the photos shown. Not recognised, it is still right 1 time in k on a question with k
  plausible choices, and never on a typed one, where it answers "I don't know" half the time and else one of the
  draw's wrong choices. Each answer teaches rate × (1 − know), rate 0.12 (the expert 0.05).
- **What it checks** (any failure fails the run):
  - a focused beginner: over 8 seeds (the run's and 7 more), at most 17 genera met on average by question 100;
  - the beginner and the RA still open genera between questions 100 and 300; the expert meets more genera than the
    beginner at 100 and at 300, gets look-alike traps (on the 4-choice questions: more than the beginner at 100, at
    least 1 a question at 300), has 10 genera or more at 50% after 300 questions and a % more than 10 points above the
    beginner's;
  - no genus at its exam's entry before it was offered beside a look-alike (or answered right typed);
  - every genus answered is under the domain-score bar;
  - easiest first: with made-up ratings (one genus easy, one hard), `openPick` draws the easy one more than 3 times as
    often as the hard one; with no ratings and their commonness made equal, no order (neither drawn more than twice as
    often as the other);
  - the bonus genera: with every slate genus half way and nothing shaky, the opening chance is 1 and the opening picks a
    bonus genus; switched off, none is in the pool;
  - online calibration: on a genus the player holds, a photo nobody has answered comes up more than 1.3 times as often
    as with the calibration off (and more than 13 times in 3,000 draws);
  - no page error.

### Learning-outcome simulation (`tools/learnsim.js`)

What the simulated players really learn in the real quiz, and how far the app's estimates are from that truth, as a
mean ± sd over many seeds; not in CI (minutes to hours). The app's draw, photos, traps, duels, Again, exam, Elo,
progress and cards run untouched. How a comparison is read (a primary measure declared in advance, an exact stratified
sign-flip test pooled over the profiles, Holm, the guardrails): rule L11 and
docs/reviews/2026-11-05-stats-methods-study.md. The same tool runs the rated world (`--world rated`): "Validating a
learning change".

- **Run**: `node tools/learnsim.js` with the options its header lists: `--seeds` (5), `--questions` (300), `--profiles`
  (the subject's default list), `--workers` (up to 4), `--subject coral|fish|seaslug` (the sea slugs play the app world
  through the fish engine, with each profile's fish part; not the rated world), `--out` (every run and the summary as
  JSON) and those below. Each run (profile × seed) gets a fresh browser context; seeds are 1..N (`--seed0` shifts them,
  for fresh seeds), and the app's `Math.random` and the learner's own generator are both seeded from the seed, so a run
  repeats and two versions of the app compare on paired seeds. The fish's surprise questions are left out of the path.
  The learner's answer goes in through `tests/answer.js` (`smokeAnswer`), as in the smokes: a typed answer is the
  unit's name, and an answer the app does not take stops the run with what is on screen. Fish runs before this
  (REE-249) typed a family's id (`f:Damselfishes`): the form read it as "So close!" and never took it, so a typed
  question the learner got right came back unanswered for up to about a thousand answers, counted right by the learner
  and by nothing in the app.
- **Photo ratings**: `--stats` loads a `?stats=1` reply of the sync sheet, a file (fetched with an `av`, or the sheet
  logs the read as an old app) or `live` (read at start with `av=learnsim`); without it every photo's difficulty is 0,
  as in CI. The learner meets the app's own `photoDiff` unless `--truth` fixes its world: a file
  (`{photos: {file: d}, gd: {genus: d}}`), or `gen[:SD[:NOISE]]`, each photo's true difficulty drawn from N(μ_g, SD²) by
  a hash of its file name (μ_g the sheet's genus offset, SD by default `JUDGE.SD` 0.8), the app told the truth plus
  N(0, NOISE²) (by default `JUDGE.NOISE` 0.3), as if 20 trusted answers had rated each photo. `--set FILE` serves FILE
  as `calibration-set.json`, `--set none` an empty set (the draw without the calibration set), for a paired comparison
  on one tree ("The calibration set"); `--truth gen` tells the app every photo has 20 answers, so the set's factor is off
  in that world.
- **Long runs**: a run is one synchronous `page.evaluate`, so the page's `localStorage` lives in its own memory
  (`tools/memstorage.js`, installed before anything writes: the browser's behaviour and its quota of 5,242,880
  characters, checked by `tests/memstorage.test.js`); the browser's storage traffic would otherwise queue in the
  renderer until it crashed. Each run reports the most characters its storage held.
- **Profiles**: `tools/learnprof.js`, one list for both subjects and both worlds ("Profiles" in "Validating a learning
  change"); `strongBack` and `spotty` run by name only.
- **Learner** (the item learner, the default; its constants in `LEARNER`): `know[g]` is its chance to recognise genus g
  on an average photo with all its views. It recognises the genus shown with σ(logit know − d − 0.5 if one photo
  alone, plus its photo memory), d the photos' mean difficulty. Not recognised, it picks a choice with weight (1 + 3 s),
  times (1 − 0.5 × its know) for a wrong one (`LEARNER.LOOK`, `ELIM`), s = 1 for the genus shown and
  min(1, `pooledConf` / `CONF.LOOK`) for another: about 1 for a declared look-alike, 0.4 within a family, 0.1
  otherwise. A typed question has no guess: "I don't know" half the time, else a genus by the same weights. After each
  answer the genus shown gains rate × (1 − know), `LEARNER.MISS` 1.5 times that after a miss (the side-by-side
  montage), the genus wrongly picked `LEARNER.PICKED` 0.5 times that; a first-meeting card teaches like one right
  answer. No forgetting, but across `--breaks`.
- **Photo memory** (`LEARNER.MEM` [0, 0.4, 1.5, 2], `--mem`; `--mem 0` turns it off): each photo the learner was shown
  when answering keeps [shown, right], and recognising gains the mean, over the photos shown, of their bucket's logits:
  new, shown never right, right once, right twice or more. It helps on that photo only: it teaches nothing more about
  the genus, and the hard reference question ignores it, so what memory adds to the answers is what the app must not
  count as knowledge.
- **Response time**: the learner takes log t = log 7 − 0.15 × right − 0.3 × logit(its true chance) + 0.6 × N(0, 1)
  seconds (`LEARNER.RT`), from a generator of its own, between 0.1 and 600 s, handed to the app's question clock; the
  app weighs its steps by it ("Response time"). `--rt off`: no seconds; `--rtlog`: the app's answer log of every run,
  with the learner's chance and time noise, for `tools/abilityeval.js`.
- **Breaks** (`--breaks 10m,30m,1h,3h,8h,3d,1w,1mo`, `--after` 20): the app runs on a virtual clock, 10 s an answer.
  After the first session the player leaves for each break in turn, each from the same state with the generators
  seeded again, forgets, and comes back: it plays until the comeback is over (the questions flagged warm), then
  `--after` questions more (200 at most a break). It forgets on the FSRS curve towards its starting knowledge:
  know′ = k0 + (know − k0)(1 + 19/81 · t / S)^−0.5, S = `LEARNER.S0` 2 days × `LEARNER.G` 2.5 for each further day
  the genus was answered right (the learner's own stability, not the app's). Its photo memory and pair skills do not
  fade. Per break: the comeback's length and success, the questions that held the openings on coming back, the success
  and the hold in the `--after` questions and the genera opened there, the app's rust at the first question back and
  the learner's true loss.
- **Openings**: per run, the questions that opened a genus on its own card (`opens`; `open/15`, the most in any 15
  consecutive questions), those right after a miss (`afterMiss`), and the questions where the rule "an opening only
  after a right answer" (`model.js` `openRight`) alone held it, with the opening chance it held back (`blocked`).
- **The first-launch answer** (`--choice new|imr|know|auto`, default `new`; `auto`: the beginner and the casual diver
  new, the lecture RA imr, the strong RA and the expert know; `--vars`, for calibration only, other values of its variables):
  per run the first 20 answers' mean surprise (right − e), their right % and the global level then.
- **Open all** (`--openall N`): every genus opens at question N, as My progress's button; the back card that may follow
  is answered `--back keep|one` (default `keep`). Per run: when all opened, when the back card showed, and after it each
  answer's expected success e against the learner's true chance and its answer, for the genera opened at once and
  those met before.
- **Measures** at questions 50, 100, 200 and 300, then every 300 and at the last: true mean know over the slate
  (`knowSlate`) and over the genera met; the Elo against the truth over the genera met, |θ − logit know| and θ − logit
  know; the bar against the truth, `genScore` − know over the genera met (below 0: it under-claims), and the subject's
  %; genera met and learned; right % since the previous checkpoint; the most openings in 15 questions; the true chance
  to tell each declared look-alike pair apart (2 choices, average photo, both ways); the genera whose true success on a
  **hard reference question** (one photo alone, difficulty + 1 plus the single view's 0.5, 4 choices: the genus and its
  3 most confusable slate genera; `LEARNER.REF_D`) is `LEARNER.REF_OK` 0.9 or more; the genera that entered the exam,
  and their true reference success then and when learned; the exam, reserved-photo, duel, Find the X and Again questions and
  the cards so far; the field row ("Field learner and the Custom-8 scenario") and rule L11's levels, score and plateau
  ("Validating a learning change"). Per run: the question at which each genus was first met (`metAt`, printed as the
  median per profile for the genera of `--met`, by default Acropora, Porites, Pocillopora, Montipora and Millepora; a
  run where one was not met counts as later than the last question), the time to credit, and with `--ach` the answer at
  which each achievement first came.
- **By photo count**: the slate genera with at most `LEARNER.FEW` 14 game photos against those with at least
  `LEARNER.MANY` 20, at each checkpoint: the share of questions showing a photo the learner had already been shown, the
  right % on all and on those repeats, bar − know and θ − logit know over the genera met, genera learned; and, pooled
  over the runs, the genera that entered the exam or were learned, their true reference success then and the median
  question.
- **Photo exposure** (in `--out` only): each question's unit, colony and photos (`expo`), each unit's game photos with
  their colony (`pool`, in seed 1's run) and, for each question, whether its unit was under Open Water, the lowest
  judged ease, a phase and the variant kind shown (`preOW`): the repeat rates, the photos never shown and the answers
  per photo ("Photo exposure").
- **Limits**: the learner is ours (above); the photo difficulty it meets is the app's own estimate, so photo
  calibration cannot be judged, unless `--truth` fixes the world; the item learner learns per genus only (a duel or a
  montage teaches the two genera, not the pair as such; the field learner below adds pairs and the size of the set); no
  forgetting but across `--breaks`, no fatigue, and a learner that never quits; each profile is one fixed player, so the
  spread over the seeds is the draws', not who knows what. θ is clamped to `ELO.lo`..`hi` (−1.5..3), so a genus known
  at 2% always shows an error of about 2.4 there. Since the learner's guesses beat 1 in k (it rules out the choices it
  knows), a θ that fits its answers sits a little above logit know: a negative θ − logit know is an under-estimate, not
  an artefact.

### Field learner and the Custom-8 scenario

A second learner and a scenario, for what a bar at 100% asks: telling a photo of the genus from any slate genus,
whatever the player has unlocked. The item learner recognises a genus whatever the competitors, so drilling 8 genera
raises its knowledge exactly as drilling 40 would.

- **Field learner** (`--learner field --tau T`, τ 0.5 by default; `LEARNER.FIELD`): it keeps `know[g]` and its
  teaching, and adds a contrast skill x per pair of genera, starting at the lower starting know of the two and learned
  only when the pair is contrasted: each other wrong choice shown beside the genus asked gains rate ×
  `LEARNER.FIELD.PAIR` 1, the genus wrongly given rate × 1.5 (the montage). A question on t among the set V (its
  choices; on a typed question the genera met, the names it holds in mind) is right with the Luce choice
  P = 1 / (1 + e^(d + 0.5·single − memory) · Σ_{c∈V, c≠t} r(t, c)),
  r(t, c) = (1 + 3 s(t, c))(1 − 0.5 know[c] g)/4 · (1 − know[t])^(A g), g = τ + (1 − τ) x(t, c), s as for the item
  learner, A = `LEARNER.FIELD.A` 1.6. Every genus held in mind adds its own odds of a mix-up,
  look-alikes most (set size, and pooled confusion); τ (transfer) is the share of what the learner knows of t, in log
  odds, that works against a genus it was never contrasted with. A is set so that, with every pair contrasted at know
  0.5 and 4 easy choices, it answers 0.75 as the item learner. Wrong, it names c in proportion to r(t, c) (typed: "I
  don't know" half the time). The item learner stays the default and its runs are unchanged.
- **Custom-N scenario** (`--custom N --drill D`, D 200 by default): the player plays the Quiz until N genera are
  unlocked, picks the first N it met in the custom quiz, plays D questions there (the real custom quiz: its draw,
  choices, typed questions, Again, duels; no exam), then goes back to the Quiz. A row at the end of the drill gives the
  selection's own bar, truth and overclaim.
- **Measures** (`tools/fieldeval.js`, declared before the runs; rule L11 tier 2; checkpoints `--at` 300, 600 and 1000
  by default). The truth is pOpen(t), each learner's own success on an average photo of t with every slate genus a
  possible answer.
  - **Primary 1, overclaim** (`over`): per run, the mean over the genera met of (bar shown, `genScore`) − pOpen, at
    question 600. Above 0: the bar claims more than the player can do against the whole slate.
  - **Primary 2, precision of Learned** (`precL`): per run, the share of Learned genera with pOpen ≥ `LEARNER.PREC`
    0.8, at question 1000 (a run with no Learned genus has none: their number is given).
  - Secondary, descriptive: over+ = mean of max(0, bar − pOpen), pOpen over the genera met, the bar, the genera
    learned, and with `--custom` the selection's own bar, pOpen and overclaim at the end of the drill.
  - Inference: mean and 95% t interval over the seeds; each file against the first on the same seeds (paired), the
    sign-flip p over the seeds and Holm over the profiles for each primary. Everything else is exploratory.
- **Real answer log** (`node tools/fieldeval.js --log answers.json`; tier 3, rule L12, read-only): does the number of
  genera a player had been asked so far (x = log2 of it, this one included; the log records no cards, so a genus opened
  but not yet asked is left out) predict right or wrong beyond the app's logged expectation e? M1 = logit e + a + b x
  against M0 = logit e + a, each fitted on the other players and scored on the player left out; players are the unit
  (each one vote), sign-flip over players, declared direction M1 lower with b < 0. Descriptive: b on every player, the
  players' own b (those with `--min` 30 answers or more), typed answers apart.

### The judge: the domain score D\*

The yardstick a progress bar is judged by (docs/reviews/2026-11-06-progress-metric-research.md): 100% means naming
right every photo of the unit, alone, without choices, over the unit's photo distribution, easy to hard. Every candidate
bar is judged by it in several learner worlds.

- **D\*(g)** (`tools/learnsim.js` `JUDGE`): the learner's true success naming a photo of g alone (one view, so the
  single-view offset), with no choices, averaged over N(μ_g, SD²) by Gauss-Hermite with 7 points. Item learner: its
  recognition, no guess. Field and exemplar learners: every slate genus is a possible answer (for a unit outside the
  slate, the units of its own kind). μ_g and SD: with `--truth gen`, the sheet's genus offset and `JUDGE.SD` 0.8 (an
  assumption); with a truth file, its `gd` and its `sd` (else 0.8); otherwise the mean and the spread of the app's own
  difficulties of g's photos, the player's reserved ones included. learnsim keeps D\* and the bar shown per genus met.
- **The exemplar learner** (`--learner exemplar`, `LEARNER.EX`: K 8, R 0.6, D 8, B 0.03): a summed-similarity model
  after the GCM (Nosofsky 1986), with a background (guessing) term. Every photo shown is stored as an exemplar of the
  genus shown, a miss's montage stores a typical photo of the genus given, and prior know counts as know / (1 − know)
  typical exemplars (50 at most). A photo of difficulty d sits at atypicality r = R σ(d + 0.5 if shown alone), a
  typical one at R σ(0); its similarity to an exemplar of c (atypicality r_e) is exp(−K √(D_tc² + r² + r_e²)), with
  D_tc = 0 for c the genus shown and D (1.1 − s(t, c)) for another genus; the very same photo, stored as an exemplar
  of the genus shown, has similarity 1. P(t) = (S_t + B / |V|) / (Σ_V S_c + B), S_c the summed similarity to c's
  exemplars and the background B spread evenly over the possible answers (a wrong answer goes the same way). It is the
  third world, beside item and field: a genus never stored does not compete, so a drilled genus is truly named right.
- **The spotty profile** (`spotty`): knows the genera of IMR lecture groups 1-5 as an expert (0.93) and the rest
  hardly (0.05), learning rate 0.08: a rule that borrows from the global level is checked on the genera it does not
  know.
- **`tools/barjudge.js`** (offline, reads learnsim's `--out` files) reports:
  - the error E(g) = bar − D\*(g), signed, per profile at questions 100, 300, 600 and 1000, over the genera met, and
    mean |E|;
  - E split into the genera the profile knows and the others, and at the end of a Custom-N drill into the drilled
    genera and the others;
  - the time to credit (the questions from a genus's first answer until its bar reaches 50% and 80%, median over the
    genera the profile knows, and the question at which their mean bar does);
  - with `--bar field|scoreOf --core <core.js>`, another rule's bar replayed on the same answers (an approximation: the
    run's own answers, its own learned marks);
  - with `--log`, the real log's calibration of the app's predicted success by tercile of ability − photo difficulty
    (players as the unit, leaving one player out).

### What was measured with them

In the notebook, with their dates: the calibration of the opening's pace (`OPEN.K` and `OPEN.P`, the slope that
replaced the switch, the first-meeting cards) and its first exploration; the first learning-outcome baseline; the long
runs' memory; **Open all: the app's expectation against the truth** (the starting ability of the genera opened at once,
measured, not changed); the field learner's results and Pierre's Custom-8 scenario; the real-log test of the set size;
and the judge's first design.

## Decision log

This file says what the code does now, so it holds no log. Each decision, with its context and Pierre's
words, is a record in [docs/decisions/README.md](decisions/README.md); the ones taken before the records began, with
their dates and question numbers, are in the notebook's section of the same name:
[docs/archive/learning-notebook.md](archive/learning-notebook.md). The rules in force are in
[docs/rules/learning.md](rules/learning.md), the algorithms in the sections above.

## References

- Literature reviews with their own reference lists, each reference marked with how it was checked (2026-11-09):
  [response time and difficulty](reference/lit-response-time.md) (Q315), [componential
  difficulty](reference/lit-componential-difficulty.md) (Q316, Q136), [photo memory](reference/lit-photo-memory.md)
  (Q317).
- Pelánek, R. (2016). Applications of the Elo rating system in adaptive educational systems. *Computers & Education*
  98. <https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf>
- Papoušek, J., Pelánek, R., Stanislav, V. (2014). Adaptive practice of facts in domains with varied prior knowledge.
  *EDM 2014*. <https://www.fi.muni.cz/~xpelanek/publications/EDM14-adaptive-facts.pdf>
- Pelánek, R., Papoušek, J., Řihák, J., Stanislav, V., Nižnan, J. (2017). Elo-based learner modeling for the adaptive
  practice of facts. *UMUAI* 27. <https://www.fi.muni.cz/~xpelanek/publications/umuai-adaptive-practice.pdf>
- Glickman, M. (1999). Parameter estimation in large dynamic paired comparison experiments. *Applied Statistics* 48;
  Glickman, M. (2012). Example of the Glicko-2 system.
- Park, Y. (2021). Glicko-2 for student ability and problem difficulty. *EDM 2021*.
  <https://educationaldatamining.org/EDM2021/virtual/static/pdf/EDM21_paper_8.pdf>
- Settles, B., Meeder, B. (2016). A trainable spaced repetition model for language learning. *ACL 2016*.
  <https://aclanthology.org/P16-1174> · code and data: <https://github.com/duolingo/halflife-regression>
- Duolingo, Birdbrain: <https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain>;
  IEEE Spectrum, How Duolingo's AI learns what you need to learn: <https://spectrum.ieee.org/duolingo>
- Corbett, A., Anderson, J. (1994). Knowledge tracing. *UMUAI* 4.
- Pelánek, R., Řihák, J. (2017). Experimental analysis of mastery learning criteria. *UMAP 2017*; Pelánek, R., Řihák, J.
  (2018). Analysis and design of mastery learning criteria. *New Review of Hypermedia and Multimedia* 24.
- Hofman, A. et al. (2020). Tracking with (un)certainty. *Journal of Intelligence* 8.
  <https://dspace.library.uu.nl/bitstream/1874/396191/1/jintelligence_08_00010_v2.pdf>; Bolsinova, M. et al. (2022).
  Urnings: a new method for tracking dynamically changing parameters in paired comparison systems.
- Doebler, P., Alavash, M., Giessing, C. (2014). Adaptive experiments with a multivariate Elo-type algorithm. *Behavior
  Research Methods* 47.
- van der Linden, W. J. (2006). A lognormal model for response times on test items. *Journal of Educational and
  Behavioral Statistics* 31, 181-204; van der Linden, W. J. (2007). A hierarchical framework for modeling speed and
  accuracy on test items. *Psychometrika* 72, 287-308.
- Bock, R. D. (1972). Estimating item parameters and latent ability when responses are scored in two or more nominal
  categories. *Psychometrika* 37, 29-51. Thissen, D., Steinberg, L. (1984). A response model for multiple choice items.
  *Psychometrika* 49.
- Bock, R. D., Thissen, D., Zimowski, M. F. (1997). IRT estimation of domain scores. *Journal of Educational
  Measurement* 34(3), 197-211 (the domain-score bar). De Boeck, P. (2008). Random item IRT models. *Psychometrika*
  73(4), 533-559 (the photo population).
- Green, D. M., Swets, J. A. (1966). *Signal detection theory and psychophysics*. Wiley; Macmillan, N. A., Creelman,
  C. D. (2005). *Detection theory: a user's guide* (2nd ed.). Erlbaum; Snodgrass, J. G., Corwin, J. (1988). Pragmatics
  of measuring recognition memory. *Journal of Experimental Psychology: General* 117(1), 34-50 (the false-alarm
  correction, Pr = H − FA).
- Ghosh, A., Raspat, J., Lan, A. (2021). Option tracing: beyond correctness analysis in knowledge tracing. *AIED 2021*.
  <https://arxiv.org/abs/2104.09043>
- Papoušek, J., Stanislav, V., Pelánek, R. (2016). Impact of question difficulty on engagement and learning. In
  *Intelligent Tutoring Systems (ITS 2016)*, LNCS 9684, pp. 267-272. Springer. <https://doi.org/10.1007/978-3-319-39583-8_28>;
  extended version: Evaluation of the impact of question difficulty on engagement and learning, FI MU Report Series
  FIMU-RS-2016-02, Masaryk University, March 2016 (the difficulty question and its results).
  <https://www.fi.muni.cz/reports/files/2016/FIMU-RS-2016-02.pdf>
- Rheinberg, F., Vollmeyer, R., Engeser, S. (2003). Die Erfassung des Flow-Erlebens [The flow short scale, FKS]. In
  Stiensmeier-Pelster, J., Rheinberg, F. (eds.), *Diagnostik von Motivation und Selbstkonzept* (pp. 261-279).
  Göttingen: Hogrefe. Items in Rheinberg, Vollmeyer & Engeser (2019), FKS. Flow-Kurzskala [Verfahrensdokumentation],
  Open Test Archive, ZPID. <https://doi.org/10.23668/psycharchives.4488>
- IJsselsteijn, W. A., de Kort, Y. A. W., Poels, K. (2013). *The Game Experience Questionnaire*. Technische Universiteit
  Eindhoven (FUGA project; section 3, In-game GEQ, and its scoring guidelines).
  <https://pure.tue.nl/ws/files/21666907/Game_Experience_Questionnaire_English.pdf>
- Ryan, R. M., Rigby, C. S., Przybylski, A. (2006). The motivational pull of video games: a self-determination theory
  approach (PENS). *Motivation and Emotion* 30.
- Csikszentmihalyi, M. (1975). *Beyond boredom and anxiety*. Jossey-Bass (the flow channel between boredom and
  anxiety; 25th anniversary edition 2000, *Beyond boredom and anxiety: experiencing flow in work and play*).
- Csikszentmihalyi, M. (1990). *Flow: the psychology of optimal experience*. Harper & Row; Csikszentmihalyi, M., Larson,
  R. (1987). Validity and reliability of the experience-sampling method. *Journal of Nervous and Mental Disease* 175.
- Sauro, J., Dumas, J. S. (2009). Comparison of three one-question, post-task usability questionnaires. *CHI 2009*,
  pp. 1599-1608. ACM. <https://doi.org/10.1145/1518701.1518946>
- Bolsinova, M. et al. (2025). Keeping Elo alive. *British Journal of Mathematical and Statistical Psychology*.
  <https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12784335/>
- Klinkenberg, S., Straatemeier, M., van der Maas, H. L. J. (2011). Computer adaptive practice of Maths ability using a
  new item response model for on the fly ability and difficulty estimation. *Computers & Education* 57(2), 1813-1824.
  <https://doi.org/10.1016/j.compedu.2011.02.003>
- Maris, G., van der Maas, H. (2012). Speed-accuracy response models: scoring rules based on response time and
  accuracy. *Psychometrika* 77(4), 615-633. <https://doi.org/10.1007/s11336-012-9288-y>
- Cameron, A. C., Gelbach, J. B., Miller, D. L. (2008). Bootstrap-based improvements for inference with clustered
  errors. *Rev. Econ. Stat.* 90(3), 414-427. <https://www.nber.org/papers/t0344>
