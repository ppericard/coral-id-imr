# The engine's reference model, sub-study S1: the objective, and how learning and engagement are measured (2026-12-04, Fable)

**Status: a study (docs only, part of REE-395).** It changes no code, no sheet tab and no rule, fits no value and
decides nothing. It is the Claude side's pass of sub-study S1 of
[the meta-study's plan](2026-12-04-engine-reference-meta-study-plan.md) (PR #1799, read on its branch at `3df3b751`),
written alone in two sittings: on 2026-12-04, about 21:10 to 21:35 Manila, against `origin/main` at `443d193c` and
without the surveys, which did not exist yet; then on 2026-12-05 from 01:25, with surveys A (PR #1804, at `b15b8c8c`),
B (#1803, at `40a623e4`) and C (#1802, at `828b3847`) read on their branches and taken in. The other team's pass and
the other sub-studies were not opened. Section 7.1 was corrected on 2026-12-05, about 07:10, after two review
findings on #1806: a calibration question is not always a first meeting, and a weighted estimate reaches only the
specimens the draw can show.

**Labels (rule W11).** [Pierre, time]: his dated words, quoted from REE-395, REE-191 or docs/ANSWERS.md. [rule X]: a
standing rule. [code], [doc]: read in the repository at `443d193c`. [source: …]: an outside source, with how far it
was read ("abstract": the abstract or a search summary of it, today; "repo": as a repository note describes it, not
re-read; "memory": cited from memory, to verify). [logic]: follows from definitions written here. [hypothesis]: this
study's reasoning, to be tested. [A], [B], [C]: a figure or a row of that survey, with the survey's own label for how
it was measured or read. No player is named (rule D2).

## 1. The summary (two minutes)

1. **What the engine is for.** V: the chance that the player names right a specimen they have never seen, with no
   choices offered, at any node of the tree, over the conditions in which it can still be identified, and after a
   break rather than in the minute that follows. The engine's objective is the V the player leaves with. Time played
   earns nothing by itself, which is what rules L1 and L8 already say.
2. **V is a table, not a number.** One cell per depth of the tree and per band of observation conditions. Any single
   figure (a bar, a headline %) is a summary of it whose weights someone declares. This is how poor conditions enter
   the objective without a hand-set weight, and how rule L15 fits: L15 is the order in which the cells are filled,
   not the list of cells (section 4.4, a question for Pierre).
3. **A question is worth three things**, and today's engine models none of them as such: what it teaches (a change
   in the player), what it tells the engine (a change in the estimate), and what it does to the rest of the play
   (whether the player goes on). Today the ability moves with an answer's surprise: that is the second, read as
   the first. The engine has no model of what a question teaches; only the simulator has one (section 5).
4. **The form of engagement: learning through the horizon, inside a few declared requirements, and no exchange
   rate.** Engagement is what the remaining learning depends on, so it is counted in the same currency. Until the log
   can estimate how a question changes the chance of stopping, a short list of requirements that Pierre declares
   (a tenable success rate, no item again and again, coverage, honest exams) stands in for it. Fun is measured as an
   outcome and watched, never maximised: the sources read agree that what players report as pleasant, or stay
   longest with, leans to the easy once it is taken as the target, and none of the sixteen systems of survey C puts
   fun in its selection rule (section 6).
5. **The aim (85% to 75%) is a hand-set number today, a declared one until its gates, and a result in the reference
   model.** A target rate is the peak of a value that nobody has written; three curves make that peak (what is
   learned, what is revealed, who stays) and each published "best rate" is one of them alone. F7 is then less a fork
   than an order: the value is the form, the target its first, declared, approximation (section 6.3).
6. **Transfer is measurable inside the game, with three cautions.** The success rate on first-met specimens says
   nothing, since the engine holds it at the aim; the reading is the answer against its expectation, a weighted
   estimate once the draw logs the probability of what it served, or a reference question drawn at random, which is
   what the published systems use [C]. The last two measure V only over the specimens the draw can show a player:
   not the reserve, not what is not open yet. The exam certifies the hard end for players
   already strong, and the log holds 29 exam answers [B]. And nothing inside the game shows the field, the cause of
   the learning, or the players who left (section 7.1).
7. **Engagement has four signals, all weak alone**: how play stops, whether it resumes, the one-tap answers, and
   what the player does in play. Today's log gives a lead on the first and little on the third: 37% of 54 sessions
   end on a miss against a miss rate of about 19%; of 332 one-tap questions shown, 70 were answered, one of them
   "too hard" [B]. The engine may read per player what the player does or says in play, as evidence; it may learn
   from all four pooled; it never optimises time or return visits (section 7.4).
8. **No number is proposed.** Section 10 sorts the numbers of this part into the plan's three classes; section 12
   says how the log could judge each choice and at which gate.
9. **Six questions for Pierre** (section 14). The first is the fork the second wave waits for: the form of the
   objective.

The first sitting had no survey to read; the second took the three in. This study reads no answer log itself: every
figure about the players is survey B's or a repository document's, named where used. The surveys reversed no
recommendation of the first sitting. They gave the counts, two published designs for a measure the selection cannot
bias, which added an option to question E (section 7.1), and one correction: `TARGET_P` stands in rule L3, so only
the aim's two points are without a source [A] (section 6.3).

## 2. What was read, and how

- **Linear**, 2026-12-04 about 21:10 Manila: REE-395's description in full (its "Comments, summarised" holds Pierre's
  words of 20:54 and 21:04); the descriptions of REE-191 and REE-96. No comment thread was listed, so that no outside
  pass could be met.
- **The plan**, sections 1 to 10 and appendix A, on its branch.
- **Docs**: AGENTS.md; rules L1 to L15; docs/LEARNING.md ("What each number measures", "The players we design for",
  "Research we rely on", "Beginners and experts", "One difficulty controller", "Selection in shadow", "What the players
  say about the difficulty", "The domain-score bar", "Progress and mastery", "The reserve in the game", "The judge: the
  domain score D\*", the judged ease); docs/spec/answer.md and docs/spec/reserve.md; the REE-374 study
  (docs/reviews/2026-12-02-question-selection-study-fable.md, sections 6 and 7); docs/ANSWERS.md for 2026-11-21 and
  2026-11-23; the offsets note of REE-393 for the log's size.
- **Code**: `core/pulse.js` (`PULSEQ`), `quiz.js` `PULSE`, `core/ability.js` (`TARGET_P`, `AIM`, `aimOf`, `eloStep`,
  `scoreStep`), `model.js` `CAL`, `SESSION`, `examSet`.
- **Outside sources**, public query terms only (rules C2, C7): seventeen searches today, each source labelled in the
  text and in the references with how far it was read. One full text was fetched and could not be read (Lomas et al.
  2013); it is cited from its abstract.
- **The surveys**, in the second sitting: B in full (docs/reviews/2026-12-04-engine-meta-b-log.md on its branch); C in
  full (2026-12-04-engine-meta-c-systems.md), its corrected row 12 included; A's summary and its rows on the aim, the
  exam, the calibration questions, the one-tap schedule and the routes (2026-12-04-engine-meta-a-inventory.md).
- **Not read**: the answer log and the Events tab; the Drive documents; the other sub-studies; the comments of
  REE-395.

## 3. Pierre's precisions that touch the objective, weighed

| His words | This study's reading | Where it differs, and why |
| --- | --- | --- |
| «identifier les spécimens qu'il n'a jamais vus» (19:37) | Agreed, and taken literally: V is defined on specimens never shown to this player, so an answer on a photo already seen measures something else | Two things must be added to make it a definition: without choices offered (else V depends on which choices), and over which specimens (section 4.2) |
| The level «c'est un proxy de l'apprentissage» (19:27) | Agreed. The level, the bar and the exam are three proxies of V, each with a known gap (section 4.1) | None |
| «il faut que ça reste fun […] un élément de plaisir et d'engagement»; the local optimum «juste pénible» (19:37) | Agreed that the reference model must hold it, and that a selection maximising learning question by question can end there | Not as a term added to learning. Fun as a target, measured by what players say or by how long they stay, pulls toward easy questions in every source read (section 6.1). It enters through the horizon and through declared requirements, and is watched as an outcome |
| Variety of formats and units, easier and harder questions in turn (19:37) | Agreed as a requirement. Part of it follows from the objective itself: a new specimen is worth more than a repeat by V's definition, and mixing look-alikes is what the category literature finds best | "Easier and harder in turn" does not follow from anything read here; it stays a hypothesis for S7, and the log could judge it (section 12) |
| Poor observation conditions: «L'apprentissage pour moi il doit se valider sur ça aussi» (20:54) | Agreed. V has a conditions axis, and "learned" should say on which conditions it was checked | A photo stands for some conditions and not for others (section 4.3): size, light, angle and a partly hidden subject, yes; a brief look, movement and the search for the animal, no. The claim "identifies in poor conditions" is bounded by that |
| No outside measure, ever: «ça n'arrivera jamais» (20:54) | Taken as given. Every claim about learning is then a claim inside the game's own photos | It has a cost that should be said once: the game can show that a player grew, never that the game is why (section 7.1) |

**Against the plan.** Three points, each argued below. The plan writes V as an average "over the specimens a player
meets": it must say where they are met, and this study says a declared population per edition. The plan says of the
first form that "the chance of stopping is measured on the log, not set": on today's log it cannot be, and until it
can, that form alone leaves the «juste pénible» corner open. And the plan counts what a question does "to the rest of
the session": under rule L1 the unit is the rest of the play, since a short session is not a loss.

## 4. What the engine is for: V

### 4.1 The definition

For a player p, a node n of the subject's tree (any depth) and a band of conditions c [hypothesis]:

    V_p(n, c) = the mean, over the specimens o of the reference population Ω_n that p has never been shown,
                and over the photos x of o that fall in band c and can be identified at n,
                of the chance that p names n right on x, with no choices offered.

In the plan's notation it is the predicted outcome of section 5.2 with G_q = 0 (nothing to guess among), m_p = 0
(no history with this photo or specimen), φ_f = 0 (no format effect) and one judgement. What "no choices" means for
the closeness term κ is S5's.

**Today's proxies against it** [doc: docs/LEARNING.md "What each number measures", "The domain-score bar"; code]:

| Proxy | What it is | Its gap to V |
| --- | --- | --- |
| The success rate | Held near the aim by the engine | No proxy at all (rule L12) |
| The level, the abilities | A running estimate, moved by each answer's surprise (`eloStep`) | It mixes what the player learned with what the engine found out; answers on photos already seen count, corrected by the memory term |
| The bar | "The share of all its possible photos the player would name right, one photo alone and typed" | The nearest by its wording. But its photo population is one spread around the unit's offset, with no specimens, no species and no conditions inside; and it is built one unit at a time, from that unit's own answers only |
| The exam, "learned" | Five questions, never-seen observations first, the hardest photo of each view, look-alike traps | A certificate at the hard end, for a unit already at 85%. It says "at least", for those who reach it |

### 4.2 Which specimens

Ω_n must be declared, because the pool is not it [hypothesis]. The game's photos are what observers chose to
photograph and what curation kept: a unit's pool can be mostly one common species, and a species that looks unlike
its genus can be a handful of photos among hundreds. A V averaged over the pool as it stands would count that species
for almost nothing: a player could be "learned" on the unit and still miss its unusual species whenever it shows
up. The report of 18:35 that opened this work is about such a species, one that differs from the rest of its genus.

- **The proposal.** For each edition (an organisation, or the public version), V is averaged over the finest taxa
  under n, then over their observations. The weights of the taxa are the edition's commonness where it declares one
  (the fish already carry a commonness index: docs/LEARNING.md "Fish: species order, the commonness index"), and equal
  where it declares none. Both are free of hand-set numbers: one is data, the other is the structural value.
- **Why per edition.** An RA at Dauin and a member of the public elsewhere do not meet the same animals. The app is
  meant for both [Pierre, 20:54], so "the specimens a player meets" cannot be one list in the engine.
- **What it asks of the others.** S2 and S3 must let a weight hang from a node below the unit (a species under its
  genus), and S3 must say where a specimen that looks unlike its taxon sits. S6 says whether the bar and the exam
  follow these weights.

### 4.3 Which conditions, and what a photo stands for

[Pierre, 20:54]: «les photos doivent pouvoir servir de proxy pour la difficulté de l'observation». What a still
photo can and cannot stand for [logic, from what a photo is; the photo criteria are rule P1's: docs/rules/photos.md]:

| In the field | In a photo | Covered |
| --- | --- | --- |
| A small or distant subject | Its size in the frame (the zoom, the box) | Yes |
| Bad light, lost colours, turbid water | The photo's light, colour and sharpness (parts of the judged ease) | Yes |
| A bad angle, a subject partly hidden | The view; a partial subject | Yes |
| A brief look, a moving animal | Nothing: a photo waits. The seconds taken are logged, but the player sets the pace | No |
| Moving around the subject, its behaviour, its habitat | Several photos of one observation, in part | Partly |
| Finding the animal at all | A wide photo, a Find the X, in part | Partly |

Three consequences.

- **Bands, not a weight.** The conditions axis of V is a set of bands of a descriptor that S3 defines (today the
  judged ease is the only one, for the fish and the sea slugs; the corals' photos carry none in the game yet:
  docs/LEARNING.md "Fish: the starter core and judged photos"). Reporting V band by band needs no weight between
  "good" and "poor". A single figure needs one, and that weight is declared (section 10).
- **Identifiable is part of the definition.** A photo nobody can identify at n is outside V at n, by Pierre's aim 2
  of 2026-11-23 («objectivement très difficiles mais identifiables»: docs/LEARNING.md "The players we design for").
  S3 owns the test that tells the two apart.
- **The stock limits the claim.** Observers post photos they expect others to identify, so the poor bands are thin
  by selection [hypothesis]. Where a node has no photo in a band, V has no value there: the cell is empty, and
  "learned" was not checked on it.
- **What the log holds of it** [B, measured, its section 5]. No field describes light, the subject's size in the
  frame or its position. The nearest are the corals' quality and sharpness and the fish's judged ease and framing.
  The poor levels are thin in answers: 160 coral answers on photos of "poor" quality against 3,980 on "fair" and
  1,974 on "good"; 493 fish answers at ease 1 or 2 out of 3,003 with a judged ease. These are answers, and the draw
  holds the hard photos back before Open Water, so they do not count the stock. And the players did better than the
  app expected on the photos judged hardest (right − expected +13.9 points at ease 1, +3.0 at ease 5; "poor" coral
  photos +9.5 against +4.6 for "fair"), on an expectation that changed with the app's versions. So the descriptors
  at hand are not yet shown to mark what is hard for players, which S3 must weigh before any of them carries the
  bands.

**On F9** (one difficulty per photo, or two parts), from the objective's side only: an unusual specimen belongs to
the "which specimens" axis and a poor view to the "which conditions" axis. The definition averages over them
separately, so the objective needs the two told apart at least for reporting. Whether the log can estimate both is
S3's and B's.

**On F10** (descriptors as dimensions), from the measures' side only: to check a player across the bands, an exam or
a probe must be able to draw by band. So the conditions descriptor is a dimension for measuring, whatever S3 and S7
decide for teaching.

### 4.4 Rule L15 and the words of 20:54

Rule L15: "Short-term goal: ID on ideal photos, or on dives with time to look closely"; degraded images are "medium
term". [Pierre, 20:54]: learning must be validated on degraded conditions too. Three readings:

1. **L15 limits the objective for now**: V is the "good" band only, until the medium term.
2. **L15 is the order, the words of 20:54 are the domain** [recommended]. V covers every band; the path fills them
   from the clear ones to the poor ones. The order has support of its own: starting on clear cases and fading to
   hard ones improved final learning of a visual category when the stimuli carried much irrelevant variation, which
   is the natural case, and not otherwise [source: Pashler & Mozer 2013, abstract]. And what is practised should
   resemble what is tested [source: transfer-appropriate processing, Morris, Bransford & Franks 1977, memory]: a
   player validated on poor photos must have practised on some.
3. **The words of 20:54 replace L15**: poor photos for everyone from the start.

Under reading 2 nothing in L15's first clause changes, and its "dives with time to look closely" matches the table
above exactly: a photo stands for unhurried looking. What reading 2 adds is new, so it is Pierre's: "learned" would
say on which bands it was checked (question D).

### 4.5 When: learning, or performance while practising

What a learner does during practice and what they keep are different things, and some conditions move them in
opposite directions [source: Soderstrom & Bjork 2015, abstract]. V measured in the minute after the feedback is
performance. V after a break is nearer to what an RA will use weeks later in ReefCloud.

Rule L1 forbids decaying progress with time and making the app a habit tool. It does not forbid defining the goal as
what is kept, nor reading, pooled over the players, the first answers after a break on specimens never seen (the
comeback already exists as the rule's first exception). This study proposes that reading as the reference measure of
V when the log holds enough of it, with nothing shown to the player and no decay [hypothesis; question F].

## 5. What a question is worth

### 5.1 Three parts

For a candidate question q, given the player's history h [hypothesis]:

    U_p(q | h) = L_p(q)              what q teaches: the change it causes in V_p
               + I_p(q)              what q reveals: the gain in later choices from a better estimate
               − S_p(q | h) · W_p(h) what q does to the rest of the play

S is how much q raises the chance that the player stops for good, W the learning still expected from the rest of
their play. The three parts are in one currency, V. Summed over a player's whole play they give the objective:

    J = the mean of V_p at the end of p's play − V_p at its start,    inside the declared requirements (section 6.2)

J rewards no time. A player who learns everything quickly and leaves is the best case, which is rules L1 and L8.

**Against the plan's notation** (its section 5.2). This study adds V_p(n, c), Ω_n and the parts L, I, S and W of U.
It breaks two lines. U counts what q does to the rest of the play, not of the session. And "one answer, one
surprise" is kept for what an answer reveals, with a second equation beside it for what a question teaches
(section 5.2); the plan's skeleton has only the first.

### 5.2 What a question causes, as opposed to what it reveals

**Today.** An answer moves the ability by K × (result − expected) [code: `eloStep`] and multiplies a likelihood into
the bar's posterior, which only widens between answers [doc: "The domain-score bar", `DOM.Q`]. Both are estimates
catching up with a player. Neither says that the question changed the player, nor by how much, nor that another
question would have changed them more. The only learning model in the repository is the simulator's (the item, field
and exemplar learners of `tools/learnsim.js`), which rule L11 calls "our own model, not fitted to real players".

**What the sources say changes a learner of visual categories**, each judged on new exemplars or at a delay:

- **Answering, then being told, beats being shown.** Classifying birds with feedback improved the classification of
  new birds of the same families more than studying them, by an amount that depended on the mix of study and test
  [source: Jacoby, Wahlheim & Coane 2010, abstract].
- **The right answer after an error is where the gain is.** On word pairs, giving the answer after a miss raised
  what was kept a week later several times over; saying only "wrong" did nothing [source: Pashler et al. 2005,
  abstract; another material than ours].
- **New exemplars.** More varied examples make the first learning slower and what is learned more general
  [source: Raviv, Lupyan & Green 2022, abstract]. The system nearest to ours in its task, twelve butterfly genera,
  spaces categories and not items, shows a new image at each return, and found its gain over a random order largest
  on images never seen [C, row 7: Mettler & Kellman 2014, read at the source there].
- **Look-alikes mixed.** Mixing categories beats grouping them for telling them apart, most for visual material
  [source: Brunmair & Richter 2019, repo; Kornell & Bjork 2008, abstract].
- **What the feedback says.** For volunteer recorders of bumblebees, a feedback that explained why the pick was
  wrong beat the right answer alone, on accuracy and on staying [C, row 13: van der Wal et al. 2016, a summary
  there].

**What follows without any estimate** [logic]:

- A photo already seen is, by V's definition, a question about that photo. Its answer carries the memory of the
  photo, so it also tells the engine less about V. A new specimen of the same finest taxon is worth more on both
  counts. This is the objective's side of F4; S4 owns the rule and its exceptions.
- A question whose answer is sure, right or wrong, reveals nothing. Whether a sure miss followed by a good feedback
  teaches is exactly what is not known here.

**What needs an estimate** [hypothesis]. L_p(q) is a transition: the player's knowledge at the nodes of q moves by
an amount that depends on the kind of exposure (new specimen or repeat, right or missed, with or without the
look-alike beside it, what the feedback showed). The family of models that count successes and failures as
separate learning rates is the standard starting form [source: Pavlik, Cen & Koedinger 2009, abstract; the form from
memory]. Each such rate is in the plan's "estimated" class, and its structural value is 0: no effect before any data.
So on today's log L is flat, the engine cannot prefer one question to another for what it teaches, and the
directions above enter as declared design choices citing their sources, not as numbers. S2 owns where the transition
is written on the tree, S4 what a repeat is worth.

### 5.3 The rest of the play

The term S · W has two factors, and each says something before anything is estimated.

- **W, what is left to learn** [logic]. The same risk of stopping costs less for a player who has little left to
  learn, so the engine may ask harder questions of them. The aim's fall from 85% to 75% with the level has that
  sign, as far as a high level means little left.
- **S, how much a hard question risks the stop.** The one large trial read says it is highest at the very start:
  with target error rates from 5% to 50%, the share of learners still there after 10 answers fell from 89.2% to
  81.2% as questions got harder; after 100 answers it was the same in every condition (26.0% to 26.5%); the return
  after ten hours rose from 15.2% to 16.8% with harder questions, and the easiest condition taught clearly least
  [C, row 1 and its note: Papoušek, Stanislav & Pelánek 2016, read at the source there]. In a children's arithmetic
  system the sign went the other way through the same channel: a higher success rate led to more problems tried,
  and so to more learning [C, row 2: Jansen et al. 2013, a summary there]. Both are the horizon at work: what a
  difficulty is worth depends on how much practice it leaves the learner willing to do.

Today's rule reads the level alone, which mixes the two [hypothesis]. A strong newcomer and a weak regular differ
by the second factor, newness, and the level cannot tell them apart in that respect. The log could say whether
newness matters by itself (section 12).

## 6. The form of engagement

### 6.1 The three forms, compared

| Form | What it needs | Its numbers | Where it fails |
| --- | --- | --- | --- |
| 1. Through the horizon | A model of how a question changes the chance of stopping for good | All estimated, none declared | Before that model has data its effect is 0, and the engine is the learning-only one: the «juste pénible» corner is open exactly while the app is young. It also gives fun no worth once nothing is left to learn |
| 2. A term of its own, learning + λ × fun | A measure of fun per question, and λ | λ declared; the measure sparse | Every measure of fun at hand leans to the easy (below). The larger λ, the nearer the corner where every question is pleasant and nothing is taught |
| 3. Limits only | A threshold per limit | Each threshold declared, or legacy | The thresholds multiply (rule L11), and inside them nothing says which of two allowed questions is better for the player |

**Why not fun as a target.** Four findings, of four kinds:

- In an educational game played at scale, the conditions that engaged most were those that taught slowest
  [source: Lomas et al. 2013, abstract]; the same team later found that when the difficulty was assigned, the easiest
  version motivated most, and that a moderate difficulty motivated most only when players chose it themselves
  [source: Lomas et al. 2017, abstract].
- Learners judge by ease. Across the experiments of one study on learning painters' styles, more than 80% of
  participants rated the grouped presentation as good as or better than the mixed one, when 15% did better with it
  [source: Kornell & Bjork 2008, through the authors' later summary]. Students taught actively learned more and felt
  they had learned less [source: Deslauriers et al. 2019, abstract].
- A practice system that counted sessions found the count favoured short, easy sessions, and replaced it with time
  spent on the activities that teach [source: Duolingo, "Time spent learning well", search summary; a company's
  own account].
- Where two objectives were kept apart and learned jointly, the result was a family of policies, one per exchange
  rate; choosing the rate stayed a person's choice [source: Sawyer, Rowe & Lester 2017, abstract].

**What comparable systems do** [C, its summary point 6 and section 4; the survey's own reading of its sixteen rows].
Every system that ran experiments measured engagement as an outcome (who is still there after some answers, who
returns, a prompt on the difficulty). None put a fun term in its selection rule. And the authors of the largest
trial warn that short-term engagement, the easy thing to measure, is a misleading proxy.

None of this says players should not enjoy the game. It says that the one-tap answers and the session lengths,
taken as what to maximise, would teach the engine to serve what feels good, and that this is measurably not what
teaches. Self-determination theory locates the pull of games in felt competence, autonomy and relatedness
[source: Ryan, Rigby & Przybylski 2006, abstract]: in this app those live mostly outside the selection (progress
that is seen to move, a choice of games, the leaderboard). The selection should not be asked to carry all of the fun.

### 6.2 The form recommended: 1 inside 3, never 2

1. **The currency is learning through the horizon** (section 5.1). It needs no exchange rate, and it rules out the
   pleasant game that teaches nothing by construction: a question that teaches nothing is worth only the learning
   it keeps possible.
2. **A short list of requirements that Pierre declares** closes the other corner while the stopping model has no
   data. They exist already, as his rules and decisions:
   - a tenable success rate (the aim; REE-374's loop on the realised rate; «il ne faut jamais que ça fasse chuter
     notre taux de réussite local à un stade où en fait on finit par nous décourager» [Pierre, 2026-11-23 21:05]);
   - no item again and again (the reports of 2026-12-04 18:35);
   - coverage and progress along the path (rule L4);
   - honest exams (rule L9).
   Each is written as an outcome that is measured, with the measure that could later move it (section 12). They are
   priors for the value where they can be (the aim, below) rather than walls.
3. **Fun and frustration are outcomes that are watched** (section 7.5). They guard; they are not summed with
   learning.
4. **At each gate**, the estimated effect confronts the declared requirement: Pierre keeps it, moves it or drops it.

**Where this leaves the integrator's caution of 19:45** ("engagement needs its own measured signals"): agreed, and
kept. The signals are measured in every form; the choice here is only that none of them is the target.

**What this form gives up.** Fun has no worth of its own in it. For a player with nothing left to learn, W is 0 and
the engine is indifferent between questions; the requirements and the variety then decide alone. If Pierre holds
that the game should also please for its own sake, that is form 2, and λ is his to declare (question A).

### 6.3 The aim: declared, or produced (F7)

**A target is the peak of a value nobody wrote** [logic]. The draw and both shadow selectors choose a question by
its distance to a target chance T [doc: docs/LEARNING.md "One difficulty controller", "Selection in shadow"]. A
weight that falls smoothly on both sides of T is the shape of any value with one peak, seen from close: T is where
the value peaks and the width is how sharp the peak is. So "target or value" is not two families. The value is the
general form; the target is its local reading, with the peak's place set by hand.

**What the value says that a target cannot.** Two questions with the same chance of success are not worth the
same: a new specimen against a photo known by heart; look-alikes against far choices; a node where the player has
much to learn against one they hold; the first answers of a newcomer against the thousandth of a regular. The bored
expert of REE-191, right on 94% of 534 fish answers in one day and tapping "Too easy" and "Getting boring? Yes"
[doc: docs/reviews/2026-11-21-ra-session-review.md], is a case a target rate reads as "somewhat too easy" and a value
reads as "worth almost nothing".

**What produces the peak.** Three curves: what is learned needs something to learn, so it falls as success
becomes sure; what is revealed is zero at both ends; who stays falls as failures rise. Each published "best rate" is
one of them under one model:

- the 15.87% error of Wilson et al. 2019 is the learning curve alone, for one class of learners at one fixed
  difficulty [source: repo];
- the most informative rate, 0.81 with 2 choices and 0.68 with 4, is the revealing curve alone [doc: the REE-374
  study, section 6.3];
- "the easiest engages most" is the staying curve alone [source: Lomas et al. 2017, abstract, for an assigned
  difficulty; Lomas et al. 2013 as Papoušek et al. 2016 report it, repo];
- the geography trial is the only one read that measured two of them at once, and its answer is a trade: easy keeps
  early, hard teaches and brings back [C, row 1]. Its learners called a difficulty "appropriate" most often around
  30% of errors, whatever condition they were in [C, the note on row 1].

None is a constant to copy. Published targets run from 65% to 90% and move with the learners and the subject
[doc: the REE-374 study, section 6.2]. And the systems that hold a target set it by hand: 0.75 with a spread of 0.10
in the arithmetic system, weights "set manually" in the geography one; the outside world gives no fitted value for
a number of this kind [C, its summary point 7].

**The answer to F7** [hypothesis]. In the reference model the aim is produced: it is where the three curves, once
estimated, put the peak, and it moves with the player and the moment. Until their gates it is declared, Pierre's,
with the three measures that could move it (section 12). Its two parts do not stand alike today [A, Table 1].
`TARGET_P`, 0.8, is in rule L3 ("~80% target success"), so it has his rule behind it. `AIM`'s two points, 85% up to a
level of 0.5 and 75% from 1.5, were set by hand and "noted, not decided" (REE-374, comment of 2026-12-04 06:31
Manila, as the plan reports it): their status needs his word (question B). REE-96's level bands from the one-tap
answers become one of those three measures, with the caution of section 6.1 on what players say.

## 7. The measures

### 7.1 Transfer, inside the game

| Measure | What it is | Its bias | In the log today |
| --- | --- | --- | --- |
| T1. First-met answers in ordinary play | Answers on an observation none of whose photos this player had been shown | The engine chose the question to hit the aim, so the raw rate is the aim. The choices offered are not "no choices"; a typed first-met answer is the nearest to V | Derivable: each answer logs its photos (`ph`) and how many were new to the unit's record (`nw`). Not counted per player yet. Most fish answers must be first-met (2,471 observations for 3,003 answers over all players); a coral observation has 4 answers at the median over all players [B] |
| T2. Exam questions | Never-seen observations first, one photo alone, the hardest of its view, traps, two typed | The hard end only; only units at 85%; five questions. A certificate, not an estimate | 29 answers in all [B] |
| T3. The reserve | Up to 15 observations per unit that the player never practises on | Asked by the exam only [Pierre, 2026-11-18, Q385: «Je pensais qu'on gardait des photos pour la fin»] | 13 answers on a reserved observation [B] |
| T4. First-met answers after a break | T1 restricted to the first answers of a visit | Few; who comes back is not random | 413 comeback answers from 16 devices [B]; how many are first-met is not counted |

One source of T1 exists by rule, and it is not a proof of first exposure. On a unit the player holds, 30% of the
questions draw among the observations this player has never seen, one view alone, at the difficulty aimed for
(rule L3; `CAL.RATE`) [A, Table 3, row 8]. Two fallbacks let a seen observation through [code: `model.js` `photoSet`,
the calibration branch]: when the unit has no unseen observation the draw can show, the seen ones stay; and before
Open Water, when every unseen observation left is a hard one, the seen easy ones stay too, so that the exploration
never passes the cap on hard photos. So neither every such question nor 30% of the questions is first-met. An
answer belongs to T1 by its own history, checked on the log (no photo of that observation shown to that player
before), never by the route that chose its question; otherwise the memory of a photo enters the measure meant to
leave it out. And these questions are aimed, so the first bias of T1 applies to them.

**How T1 must be read.** Three readings, in rising order of what they need:

1. **The answer against its expectation** (right − expected, rule L12), on first-met answers only, by depth and by
   band. It says whether the proxy is honest on unseen specimens: an engine that overrates what players transfer
   shows a deficit there and none on repeats.
2. **The bar recomputed from first-met answers only**, beside the bar as built. The gap is how much of a bar rests
   on photos seen again.
3. **A weighted estimate of V, over the specimens the draw can show.** If the draw logs the probability with which
   it served each question, the first-met answers can be reweighted toward the reference population of section 4.2:
   the standard correction for a sample drawn with unequal known probabilities [source: Horvitz & Thompson 1952,
   memory], used to judge teaching policies offline in an educational game [source: Mandel et al. 2014, abstract].
   Today the selection record logs the planned chance of success (`pp`), not the chance of being drawn [doc:
   docs/spec/answer.md "Context"]; it began on 2026-12-04 at 20:18 and holds 193 rows [B]. Logging the probability
   changes no question. It needs a draw whose probabilities can be computed, which is one more requirement for S7.

   **Its limit: a weight cannot stand for an answer that had no chance to exist** [logic]. The correction holds
   only where every specimen of the population claimed had a positive chance of being served to that player. Today
   the draw gives none to several parts of the reference population [code: `model.js`; doc: docs/spec/reserve.md]:
   the player's reserved observations, which only the exam asks; the units not opened yet; the variant groups not
   released. And before Open Water it gives the hard photos a small one (the cap), so their weights would be large
   and their estimate unsteady. Logging alone therefore measures V over the eligible population, the specimens the
   draw could have shown that player, and the claim must be worded so. The cells of V's table outside it stay empty,
   or rest on the exam. To claim V over the whole reference population, the draw itself must give each of its
   specimens a known, positive chance: a requirement on the path (S6) and on the policy (S7), which no log can meet
   after the fact.

**Two published designs for a measure the selection cannot bias** [C, its section 4, "The objective and its
measures"]:

- **A reference question.** The geography system asks every tenth question on an item drawn at random, in the open
  format, whatever the condition, and builds its learning curves from those answers alone. It costs one question in
  ten [C, the note on row 1, read at the source there].
- **Held-out exemplars.** The butterfly and dermatology studies test before, after and at a delay on images never
  used in training [C, rows 7 and 8].

And one trap. The birdsong quiz that found its adaptive version worse than a random one tested with the recordings
it had trained on, one per species, so its tests cannot tell memory of a recording from recognition of the species
[C, row 12 as corrected, and its section 4]. It shows nothing about new examples, in either direction. This is the
reason V is defined on specimens never shown, and the reason a bar that rests on repeats (reading 2) says less than
it seems to.

For this game, the reference question would be a small share of the questions drawn at random from the reference
population, counted like the others; the explore questions above are the place where it could be taken, without a
new share. The same limit applies to it as to reading 3: it measures V over what it can draw from. The reserve
stays the exam's (Q385), so a reference question covers what practice may show, and it reaches the hard photos
before Open Water only if it is let past the cap, which is a choice about the path. It costs questions off the aim,
and Pierre's condition of 2026-11-23 on the local success rate applies to it. The logged probability (reading 3)
costs the player nothing, and needs more answers to say as much (question E).

**What none of them can show.**

- **The field.** Section 4.3: no brief look, no movement, no search.
- **The cause.** RAs follow lectures and dive while they play. The log shows that a player improved, not that the
  game did it. Only a randomised difference between two ways of asking separates the game's part (section 7.2).
- **Those who left.** Whoever stops is measured no more, so any average over time is an average of those who stay
  [source: Papoušek et al. 2016, abstract, which names this attrition bias].
- **What the stock lacks.** A specimen unlike any photo in the pool, a band with no photo.
- **A wrong key.** A Research Grade identification that is wrong caps what the best player can score.
- **Other places.** V is per edition; nothing says a player trained on Dauin's fish names another region's.

### 7.2 What a question teaches: how it could be measured

- **Learning curves on first-met answers** [hypothesis]. Per node, the answer against a frozen expectation, by the
  number and kind of earlier exposures (new specimen or repeat, right or missed, with the look-alike or without),
  players as the unit. The slope per kind is the estimate of section 5.2's rates. It is observational: the engine
  chose the exposures.
- **Coin flips where the engine is indifferent** [hypothesis]. Whenever two candidates are worth the same to the
  policy, drawing between them at random and logging the draw makes a small experiment at no cost to the player:
  the same photo or a new specimen after a miss, the pair side by side or not. This is the only reading that
  answers "what teaches", and the large published trials are built the same way. With today's number of players it
  can only show failure-sized differences (rule L11).

### 7.3 Engagement

| Signal | What it says | Its limits |
| --- | --- | --- |
| E1. How play stops | The chance that an answer is the last of a visit, by what came before it | The cause is unknown: fatigue also brings misses, and the last 5 answers of a session are right 77% of the time against 81% over the whole session [B]. What the log holds: 54 sessions from 17 devices, 37% ending on a miss against a miss rate of about 19% [B, measured; "a lead, not an estimate" in its words]. An earlier count agrees (29 of 72 sessions: REE-191's study B, as the REE-374 study reports it). Sessions are counted, not players |
| E2. Whether play resumes | A next visit | For an RA the course calendar decides it. Rules L1 and L8: never a goal |
| E3. The one-tap answers | Too easy or too hard, in the zone, fun, frustration, boredom (`PULSEQ`) | Asked first after 35 answers, then every 40, never early in a visit (`PULSE`), at a median of 40 answers into the visit [B]: those who leave early are never asked. Mostly dismissed: 332 shown on 23 devices, 70 answered. Of those 70, in B's coding, 57 "ok", 12 "easy", 1 "hard"; under a recent success of 60%, 15 shown gave 5 "ok" and 1 "hard" [B, which gives these three codes only, not the items nor how the play feels]. And section 6.1's lean to the easy |
| E4. What the player does in play | Seconds per answer, enlarging a photo, "Not now", reports, the custom quiz | Each means several things. Seconds are on 9,740 of 10,365 rows; 638 answers had the photo enlarged [B] |

**What B's counts say for this part** [hypothesis, on counts too small to estimate anything]. The one-tap answers
hardly ever say "hard": once in 70. Either the questions are almost never too hard, or the players for whom
they are do not answer the prompt, or are gone before it comes. The sessions that end on a miss twice as often as
chance point to the second and third. So the signal built to watch the «juste pénible» corner is, as it stands, the
one least able to see it; how play stops is the better lead, and it is the one that needs the most players.

Two more leads, weaker. People remember an effortful session by its worst moment and its end, and chose to repeat a
hard study session that ended on easier items over a shorter one without them [source: Finn 2010, abstract, after
Kahneman et al. 1993, memory]. The engine does not know which answer is the last, so this is a property to measure
in E1, not a rule. And the "zone" item of the one-tap bank is the flow model's balance of challenge and skill
[code: `core/pulse.js`]; Lomas et al. 2017 tested that balance at scale and, by their abstract, found a moderate
difficulty best only when players chose it.

### 7.4 Which signals the engine may read

A proposal in three lines [hypothesis; the third is rules L1 and L8 as they stand]:

1. **Per player, while they play: what the player does or says in play, as evidence about that player.** Answers
   and seconds are read already. A one-tap answer is the player telling the engine something, and Pierre has
   already imagined the engine acting on it (2026-11-23 21:22: offering the placement test after «je m'ennuie»,
   «pas assez dur» or «c'est trop dur»). It is evidence of the same kind as an answer, weighed by what it has
   been found to predict, not an order.
2. **Pooled over the players, offline: everything**, to estimate how questions change stopping, how repetition
   wears, and whether the requirements of section 6.2 hold.
3. **Never as what is maximised: time played, sessions, return visits.**

**A standing rule this touches.** Rule L3 forbids a manual Easy/Medium/Hard selector. The one condition under which
a moderate challenge was found most motivating is when players chose it themselves [source: Lomas et al. 2017,
abstract], and felt autonomy is one of the three needs of section 6.1. Two of the surveyed systems give the learner
such a choice beside the adaptive level: the arithmetic system's easier and harder settings (success near 0.90 or
0.60 instead of 0.75) and the chess puzzles' five shifts around the player's rating [C, rows 2 and 15]. This study
does not propose a selector. It notes that reading a "too easy" tap as evidence (line 1) is a mild form of the
player's choice that L3's wording allows, and that the stronger form is a question the evidence would support
asking.

### 7.5 The two bad corners, watched

| Corner | What would show it |
| --- | --- |
| Instructive and «juste pénible» | Stops rising after misses or repeats (E1); "too hard", "frustrating" (E3); the realised rate under the aim; the share of questions predicted under 0.65 (13% when the REE-374 study measured it, its section 7) |
| Pleasant, and teaching nothing | Flat learning curves on first-met answers while the success rate is high (7.2); "too easy", "boring" (E3); the share predicted over 0.93 (5%, same source); bars that rest on repeats (7.1, reading 2) |

## 8. The objective, for decisions

**In one formula** (sections 4.1 and 5.1):

    choose the policy that maximises   J = mean over players of [ V_p at the end of their play − V_p at its start ]
    inside the declared requirements,  each question being worth   U = L + I − S · W

**In one paragraph.** The engine chooses, among every question that exists for the player now, the one most likely
to raise what they will be able to name on specimens they have never seen, without help, at whatever depth the
subject has, on good photos and on poor ones that can still be identified, and to raise it for good rather than for
the minute. A question earns its place by what it teaches, by what it tells the engine about the player, and by
keeping the player in a game they still have something to learn from. Nothing is earned by time spent. While the
game is too young to know what makes a player stop, a few requirements that Pierre declares hold the place of that
knowledge: a success rate players can bear, no item again and again, progress along the path, honest exams. Fun is
watched as a result. It is never the quantity the engine pushes up, because what players report as pleasant, pushed
up, is the easy game that teaches nothing.

## 9. What this study assumes of the others

- **S2**: knowledge and difficulty are written at every node, so V exists at every depth; a weight can hang from a
  node below the unit; the model has a transition (what a question teaches) apart from its update (what an answer
  reveals), or says why one equation can serve for both.
- **S3**: a test for "identifiable at node n"; a conditions descriptor in bands, for every subject; where an unusual
  specimen sits, so that Ω_n can weigh it.
- **S4**: what a repeat is worth follows from section 5.2 (a seen photo is outside V and reveals less), with its
  own exceptions argued there.
- **S5**: what "no choices offered" means for the closeness term; how a question with choices maps to V.
- **S6**: whether the bar, the exam and "learned" are restated on V's table (per band, per depth) and on the
  edition's weights; the exam's strictness as declared numbers.
- **S7**: a draw whose probability for each served question can be computed and logged, and which says which
  specimens it could have served (with S6: a known, positive chance for every specimen a claim about V covers); the
  value of information written or approximated; coin flips between equal candidates; the requirements of section
  6.2 as soft limits.
- **B**: its counts as they stand (17 devices since the device column began, 12 with 100 answers or more; 54
  sessions; 70 one-tap answers). Three counts this part needs are not in it: first-met answers per device, by depth
  and by descriptor level; how a session ends by what preceded it, per device; the one-tap answers per item and on
  the scale of how the play feels.
- **C**: its rows as read there. This study relies on rows 1, 2, 7, 8, 12, 13 and 15, with the survey's own labels.
- **A**: the class each number has today (its Table 1), for section 10.

## 10. The numbers of this part, by class

| Class | Numbers |
| --- | --- |
| **Structural** | In V: no guess rate, no memory term, no format effect. 0 for every effect not yet estimated (what an exposure teaches, how a question changes stopping, how repetition wears). Equal weights among taxa where an edition declares none. The price of stopping is the learning left (W): no rate to set |
| **Estimated** | Pooled, shrunk toward their structural value, each with its spread: the learning per kind of exposure; the change in the chance of stopping per kind of question and moment; the wear of repetition; the gap between expectation and result on first-met answers; an edition's commonness where it comes from counts |
| **Declared** | Pierre's: the aim while it is not produced (`TARGET_P`, in rule L3; `AIM`'s two points once he has said so); the weights of any single figure summarising V's table (between depths, between bands); which bands "learned" must have been checked on; the delay at which learning is claimed; an exam's strictness (S6); the share of reference questions, if that design is chosen (rule L3's 30% of explore questions is the number it would be taken from); λ, only if form 2 is chosen |
| **Legacy** | `AIM`'s two points as they stand, hand-set [A], and the aim's dependence on the level as such (section 5.3 says newness and what is left to learn). Outside the model and kept as it is: the one-tap bank's schedule (`PULSE`), a measuring schedule, hand-set [A] |

This study sets none and fits none.

## 11. What each open issue of this part becomes

| Issue | What it becomes |
| --- | --- |
| REE-374 (hold the target rate) | Kept. The target is the declared prior of the value's peak; the loop on the realised rate is the "tenable success rate" requirement, and a correction of the model's bias. What changes later is the criterion beside the target (what a question is worth) |
| REE-377 (selection in shadow) | Kept. Its record gains one field in this frame: the probability with which the served question was drawn (reading 3 of section 7.1, with its limit: the estimate reaches only what the draw could show). Its reading gains a question: of two offers at the same chance, which was the new specimen |
| REE-191 (pace for fast learners) | The bored expert is the "pleasant, teaching nothing" corner seen by one player. A value sees it where a target does not (section 6.3). Its levers (typed questions, finer ranks) are ways to find questions that still teach her; S6 owns them |
| REE-96 (the aim by level, from the one-tap answers) | One of the three measures that inform the declared aim, not a mechanism that sets it; read with section 6.1's caution, and with what section 7.3 says of who answers. Its bands by level may need newness beside the level (section 5.3). The log holds 70 such answers in all [B] |
| REE-248 (the reserve) | Unchanged as the exam's stock. As a measure it is T3: honest, small, and at the hard end. It is outside every estimate taken from practice, by design, so what is known of V on it comes from the exam alone |
| REE-253 (questions that do not count) | Not needed for measuring transfer: a logged draw probability, or a counted probe, gives the estimate without a new kind of question |
| REE-245 (the draw by ease) | The judged ease is the first conditions descriptor. Its cap before Open Water is an order on the bands (section 4.4), whose number is S3's and S7's to class |
| REE-147 (a timed format) | The only proxy at hand for a brief look (section 4.3). Rule L8 already says it is treated apart |

## 12. How the real log could judge each choice

Players are the unit in every line (rules L11, L12). The gates are forms, for the integrator to set; where none is
proposed, rule L11's default applies (about 1,500 answers from at least 5 players with at least 100 each). Nothing
here is read on today's log by this study. Where the log stands [B]: 17 devices, 12 of them with 100 answers or
more; 54 sessions; 70 one-tap answers; 413 comeback answers; a selection record one evening old. The first two lines
below are within reach of a count per player; every line that needs a rate per player of a rare event (a stop, a
break, a tap) is not.

| Choice | The reading | Its gate, as a form |
| --- | --- | --- |
| The proxies are honest on unseen specimens (7.1) | Right − expected on first-met answers against the same on repeats, per player, then the sign across players | L11's default, counted in first-met answers |
| A bar rests on repeats, or not | The bar from first-met answers only, beside the bar as built, per player | The same |
| How far a weighted estimate or a reference question reaches (7.1) | Per player, the share of the reference population the draw could have served: all of it less the reserve, the units not open, the variants not released; and the share it serves only rarely (the hard photos before Open Water) | None: a count on the content files and the player's state |
| The stock covers the poor bands (4.3) | Photos in play per node and per level of each descriptor; B counted the answers, not the stock | None: a count on the content files |
| A descriptor marks what is hard for players (4.3) | Right − expected by level of the descriptor, per player, under one version of the expectation; today it runs the other way on the fish's judged ease [B] | L11's default per level |
| Stopping depends on the question (form 1 can be estimated) | Per player, the chance that an answer is the last of a visit after a miss against after a right answer; then by run of misses, by repeat, by predicted chance | Visits per player: enough players each with enough visits to give a rate |
| Newness beside the level, for the easier start (5.3) | The same chance of stopping, by answers given so far and by level, the two crossed | Players who started under the logged selection record, on both sides of the level |
| What teaches (5.2, 7.2) | Learning curves on first-met answers by kind of exposure; then the coin flips | Far: flips per kind, per player. Before it, failure-sized differences only |
| What the one-tap answers are worth | Whether a "too hard" or a "boring" predicts the stop of the visit or the next answers' surprise, per player; the response rate per item | REE-96's form: answers per band, from enough devices |
| Learning or performance (4.5) | Right − expected on first-met answers in the first answers after a break against the same before it | Breaks per player |
| The declared aim | The three curves at once: stopping, learning slope and one-tap answers, by predicted chance of the questions served | The last to be reached; until then the aim stays declared |

## 13. What stays a hypothesis

- That a declared population per edition is the right reading of "the specimens a player meets".
- That bands of one conditions descriptor are enough to carry "poor conditions", and that the poor bands are thin.
- That what a question teaches can be separated from what it reveals on a log of this kind at all.
- That stopping depends on the last questions enough to be worth modelling, in a game played by course students;
  and that B's two counts (sessions ending on a miss, one "hard" in 70 one-tap answers) mean what section 7.3 reads
  into them.
- That newness matters by itself for the easier start, beside the level.
- That declared requirements, softly enforced, are enough to keep the first corner closed meanwhile.
- That reading L15 as an order is what Pierre means.
- Every direction taken from a source on another material (word pairs, geography facts, a fractions game) or
  another population (students in one sitting, children, many thousands of anonymous learners).

## 14. Questions for Pierre

Rule 0: none of these is asked tonight. A is the fork the plan puts before the second wave.

- **A. The form of the objective.**
  - (a) Learning through the horizon, inside a short list of requirements you declare; fun measured and watched
    (section 6.2).
  - (b) Learning plus λ × fun, λ yours, with a measure of fun to choose.
  - (c) Limits only: today's shape, written down.
  - **Recommended: (a).** It needs no exchange rate, and it is the one form that says by itself why a boring easy
    game and a punishing instructive one are both bad.
- **B. The aim.** "About 80%" is in rule L3. Its two points by level (85% up to a level of 0.5, 75% from 1.5) were
  set by hand and noted, not decided, by the plan's account of REE-374.
  - (a) You declare the two points as they stand, as a starting value; the reference model produces the aim later,
    at its gates.
  - (b) You declare others now.
  - (c) They are taken from the literature (the "85% rule").
  - **Recommended: (a).** No source read gives a number that carries over, and the comparable systems set theirs by
    hand too (section 6.3).
- **C. What V is averaged over.**
  - (a) Per edition: the finest taxa by the edition's commonness where it has one, equally otherwise; reported as a
    table by depth and by band, the headline being a summary whose weights you declare.
  - (b) The pool as it stands (today).
  - **Recommended: (a).** With (b) an unusual species counts for the few photos it has.
- **D. Rule L15 after your words of 20:54.**
  - (a) L15 is the order of the path; "learned" says on which bands of conditions it was checked.
  - (b) L15 stays a limit: ideal photos only, for now.
  - (c) Poor photos for everyone from the start.
  - **Recommended: (a).** It needs your eye because it adds something to what "learned" says.
- **E. A measure of transfer that the selection does not bias.** Both ways below measure V over the specimens the
  draw can show a player, no further: the reserve and what is not open yet stay outside, and the claim says so
  (section 7.1).
  - (a) The draw logs the probability of each question it serves; nothing changes for the player.
  - (b) A reference question, as the geography system has one in ten: a share of the explore questions of rule L3
    drawn at random from what practice may show instead of at the aim, counted like the others.
  - (c) Both.
  - (d) Neither: the model's own readings only.
  - **Recommended: (a) now, (b) put to you with its cost once S7 has a draw to take it from.** (a) is free; (b) is
    the design the published systems trust, and it changes what some questions are, which is yours to allow.
- **F. When learning is claimed.** At the end of a session, or after a break? **Recommended:** measure both, pooled,
  and claim the second once the log holds enough breaks; rule L1 unchanged, nothing decays and nothing is shown.

## 15. Where this study is unsure

- **Its figures are another study's, and small.** Every statement about the players rests on survey B's counts (17
  devices, 54 sessions, 70 one-tap answers) and one player's day. They are leads. Three counts this part needs were
  not made (section 9).
- **Its own sources are read at the abstract.** Seventeen searches gave abstracts and summaries; one full text could
  not be opened. Survey C read several of the same sources in full, and where it did its account is used. The
  directions agree across them; no size should be taken from this study.
- **Form 1 may never be estimable here.** If the course calendar decides who plays and when, the stopping model
  stays at 0 and the recommended form is, in practice, form 3 with a clearer reason behind each limit. That would
  still be worth having, but it is less than the summary promises.
- **The separation of teaching from revealing is clean on paper.** On a log where the engine chose every question,
  it may only be reachable through the coin flips, which are far.
- **The definition of V takes "no choices offered" as the reference.** A labeller in ReefCloud does choose from a
  list. If recognition among choices is what matters for some editions, the reference format is a declared choice
  too, and S5 should say so.

## References

Read at the abstract or through a search summary today, unless the entry says otherwise.

- Deslauriers, L., McCarty, L. S., Miller, K., Callaghan, K., & Kestin, G. (2019). Measuring actual learning versus
  feeling of learning in response to being actively engaged in the classroom. *PNAS* 116(39).
  https://pubmed.ncbi.nlm.nih.gov/31484770/
- Doroudi, S., Aleven, V., & Brunskill, E. (2019). Where's the reward? A review of reinforcement learning for
  instructional sequencing. *International Journal of Artificial Intelligence in Education* 29(4), 568-620.
  https://doi.org/10.1007/s40593-019-00187-x (Background: its abstract says such policies did best where they were
  constrained by theories of learning; not used for a claim above.)
- Duolingo (blog). Time spent learning well. https://blog.duolingo.com/time-spent-learning-well (a company's account,
  through a search summary).
- Finn, B. (2010). Ending on a high note: adding a better end to effortful study. *Journal of Experimental
  Psychology: Learning, Memory, and Cognition* 36(6), 1548-1553. https://pmc.ncbi.nlm.nih.gov/articles/PMC2970645
- Jacoby, L. L., Wahlheim, C. N., & Coane, J. H. (2010). Test-enhanced learning of natural concepts: effects on
  recognition memory, classification, and metacognition. *Journal of Experimental Psychology: Learning, Memory, and
  Cognition* 36(6). https://pmc.ncbi.nlm.nih.gov/articles/PMC3085105
- Kornell, N., & Bjork, R. A. (2008). Learning concepts and categories: is spacing the "enemy of induction"?
  *Psychological Science* 19(6). https://pubmed.ncbi.nlm.nih.gov/18578849/ (The 80% and 15% figures are from the
  authors' later summary of these experiments, as a search result quotes it.)
- Lomas, D., Patel, K., Forlizzi, J., & Koedinger, K. (2013). Optimizing challenge in an educational game using
  large-scale design experiments. *CHI 2013*, 89-98. https://doi.org/10.1145/2470654.2470668 (Abstract; the full text
  could not be read today.)
- Lomas, D., Koedinger, K., Patel, N., Shodhan, S., Poonwala, N., & Forlizzi, J. (2017). Is difficulty overrated? The
  effects of choice, novelty and suspense on intrinsic motivation in educational games. *CHI 2017*, 1028-1039.
  https://doi.org/10.1145/3025453.3025638
- Mandel, T., Liu, Y.-E., Levine, S., Brunskill, E., & Popović, Z. (2014). Offline policy evaluation across
  representations with applications to educational games. *AAMAS 2014*, 1077-1084.
  https://grail.cs.washington.edu/projects/ordering
- Papoušek, J., Stanislav, V., & Pelánek, R. (2016). Impact of question difficulty on engagement and learning. *ITS
  2016*, LNCS 9684, 267-272. https://www.fi.muni.cz/~xpelanek/publications/its-target-difficulty.pdf (Read for the
  REE-374 study; its abstract and survival figures seen again today.)
- Pashler, H., Cepeda, N. J., Wixted, J. T., & Rohrer, D. (2005). When does feedback facilitate learning of words?
  *Journal of Experimental Psychology: Learning, Memory, and Cognition* 31(1).
  https://www.yorku.ca/ncepeda/publications/PCWR2005.pdf
- Pashler, H., & Mozer, M. C. (2013). When does fading enhance perceptual category learning? *Journal of Experimental
  Psychology: Learning, Memory, and Cognition* 39. https://doi.org/10.1037/a0031679 (Abstract, from fragments.)
- Pavlik, P. I., Cen, H., & Koedinger, K. R. (2009). Performance factors analysis: a new alternative to knowledge
  tracing. *AIED 2009*. (Abstract; the form of the model from memory.)
- Raviv, L., Lupyan, G., & Green, S. C. (2022). How variability shapes learning and generalization. *Trends in
  Cognitive Sciences* 26(6), 462-483. https://doi.org/10.1016/j.tics.2022.03.007
- Ryan, R. M., Rigby, C. S., & Przybylski, A. (2006). The motivational pull of video games: a self-determination
  theory approach. *Motivation and Emotion* 30(4). https://doi.org/10.1007/s11031-006-9051-8
- Sawyer, R., Rowe, J., & Lester, J. (2017). Balancing learning and engagement in game-based learning environments
  with multi-objective reinforcement learning. *AIED 2017*, LNCS 10331, 323-334.
  https://doi.org/10.1007/978-3-319-61425-0_27
- Soderstrom, N. C., & Bjork, R. A. (2015). Learning versus performance: an integrative review. *Perspectives on
  Psychological Science* 10(2), 176-199. https://pubmed.ncbi.nlm.nih.gov/25910388/
- From memory, to verify at the source: Horvitz, D. G., & Thompson, D. J. (1952), on sampling with unequal
  probabilities; Kahneman, D., Fredrickson, B. L., Schreiber, C. A., & Redelmeier, D. A. (1993), "When more pain is
  preferred to less"; Morris, C. D., Bransford, J. D., & Franks, J. J. (1977), on transfer-appropriate processing.
- In the repository's notes, with their own status there:
  docs/reviews/2026-12-02-question-selection-study-fable.md, section 6 and its references (Brunmair & Richter 2019;
  Wilson et al. 2019; the published targets and the most informative rate).
- The meta-study's surveys, on their branches until they merge: A, docs/reviews/2026-12-04-engine-meta-a-inventory.md
  (PR #1804); B, docs/reviews/2026-12-04-engine-meta-b-log.md (PR #1803); C,
  docs/reviews/2026-12-04-engine-meta-c-systems.md (PR #1802), whose section 6 gives the references of the rows
  cited here from it (Papoušek, Stanislav & Pelánek 2016 in its report form; Pelánek et al. 2017; Mettler & Kellman
  2014; Rimoin et al. 2015; Jansen et al. 2013; Ogawa et al. 2023; van der Wal et al. 2016).
