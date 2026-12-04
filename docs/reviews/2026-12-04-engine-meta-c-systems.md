# Survey C of the engine meta-study: what comparable systems do (2026-12-04)

**Status: a survey (docs only, Part of REE-395).** It changes no code and decides nothing. It answers survey C of the
plan, `docs/reviews/2026-12-04-engine-reference-meta-study-plan.md` (PR #1799, section 6 "C"), which Pierre chose on
2026-12-04 at 21:04 Manila. Written on 2026-12-04, about 21:10 to 22:00 Manila, against `origin/main` at `443d193c`. It
read REE-395's description and comments in Linear and the plan from its branch. It feeds every structural sub-study
(S1 to S7). It names no player and reads no project data. Every outside search used public query terms only (rules C2,
C7).

**How far each source was read (rule W11).** Every claim carries one of these labels:

- **[source]**: the text was read at the source today, at least the sections cited (full text extracted from the
  PDF).
- **[page]**: the full page or paper was fetched today and read through a tool's summary of it, not line by line.
  Numbers so labelled were reported by that summary and should be checked at the source before a study relies on them.
- **[summary]**: a search summary, an abstract or another paper's account of it.
- **[memory]**: from memory, not checked today.
- **[repo]**: already described in a repository note, with that note's own status.
- **[hypothesis]**: this survey's own reading, to be tested by the structural studies.

## 1. The summary (two minutes)

1. **Sixteen systems in one table** (section 2), a row each: geography and maths adaptive practice, Duolingo's three
   models, Anki with FSRS, Kellman's two perceptual learning systems, three machine-teaching systems for image
   categories, a birdsong quiz, a bumblebee recorder's feedback, ALEKS, rated chess puzzles and operational adaptive
   testing. Six laboratory findings that these systems build on sit in a short second table.
2. **No surveyed system models what a learner knows on a taxonomic tree of any depth.** The closest are a two-level
   "global skill plus concept" Elo (Masaryk, small gains: RMSE 0.4142 to 0.4115 [source]) and ALEKS's prerequisite
   structure, which is not a taxonomy. Two laboratory results point at the tree all the same: for a category whose
   members do not look alike, training at the sub-type level beat training at the category level (Nosofsky et al.
   2017, rocks [page]); and learners shown a genus of dissimilar species assumed one look per class and failed on the
   others (Johns et al. 2015, leaves [page]). This is the *Heliofungia* report of 18:35 in another domain
   [hypothesis].
3. **After a miss, the perceptual-learning systems bring back the category, not the image.** ARTS (butterfly genera)
   gives a missed category a large priority, enforces two other trials first, then shows a random exemplar of it, so
   usually a new one; its advantage over random order was largest on novel exemplars [source]. The dermatology
   modules were built so that the same image was rarely seen twice [source]. The fact systems (Anki, Duolingo,
   Masaryk) repeat the same item, because the item is what is learned. Our photos sit between the two: the item
   repeated is a photo, but what must be learned is the taxon (F3, F4) [hypothesis].
4. **An adaptive quiz that leans on the missed items can do worse than a random one.** The 2023 birdsong quiz
   (TORI-TORE, 26 species, 66 students) made the adaptive version ask the weak species more often and at shorter
   intervals; it scored lower than the random version at every test (posttest 12.7 against 15.9 out of 26) and
   satisfied less [page]. Its authors blame questions "too biased toward species with low learning efficiency" and
   intervals that were too short. Anki's manual handles the extreme case by suspending a card missed 8 times and
   advises learning two confusable items one at a time [page].
5. **The alternatives mattered more than the target item in the one experiment that separated them.** On the
   Masaryk geography system (about 20,000 learners), choosing the number of options and the distractors adaptively
   improved learning and long-term engagement; choosing the target item adaptively mattered mostly for short-term
   engagement, and "item selection does not seem to have a great impact on learning" [source]. This bears on F5 and
   on the weight S5 and S7 give the alternatives.
6. **Difficulty and engagement pull apart by horizon.** In two randomised experiments on about 37,000 learners each,
   easier targets kept more learners for the first 10 answers, harder targets brought more of them back on another
   day and learned more (Masaryk [source]). In Math Garden, a higher target success led to more problems attempted and
   so more learning (Jansen et al. 2013 [summary]). Duolingo measures daily return and shipped HLR on it [source].
   None of the surveyed systems puts fun into its selection rule as a term; they measure it as an outcome
   [hypothesis, from the rows read].
7. **Almost every selection rule here rests on hand-set numbers**: Masaryk's weights 10, 10 and 120 "set manually
   based on our experiences" [source]; ARTS's constants fixed from earlier work [source]; ALEKS's target score 5
   [source]; the dermatology modules' 6 s [source]; Math Garden's 0.75 with a spread of 0.10 [source]; Anki's 8
   lapses [page]. What is fitted from data is the learner and item model (Elo, HLR, FSRS's 34 parameters [page]), not
   the policy. A system that fits its policy is the exception (Duolingo's notification bandit [source], the machine
   teachers' model-based choice [page]). For section 4 of the plan, this means the outside world gives no fitted value
   for most of the "declared" class.

## 2. The table: a row per system

Columns as the plan asks. "Repeats and misses" is what happens to an item or category the learner got wrong, and how
soon anything returns. Labels apply to the whole cell unless a cell says otherwise; the notes in section 3 give the
sources.

| # | System | Objective | Learner and item model | Hierarchy | Repeats and misses | Formats | Selection rule | Engagement and learning measured | What it found |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Masaryk adaptive practice of geography** (slepemapy.cz; Pelánek et al. 2017; Papoušek et al. 2016) [source] | Learn facts (places on maps) in an open online system, with engagement as a goal of its own | Elo: global skill and item difficulty for prior knowledge; PFAE for current knowledge, one value per learner and item, asymmetric steps after right and wrong, guess 1/n; a time effect for short lags | Optional: global skill + concept skill (continent, type of place), small gain | Score term −1/t on seconds since the item was last asked; count term 1/√(1+n) pushes new items; no special rule for a miss | Open or 2 to 6 options; "Where is X?" or "What is this place?" at random | Target item = highest weighted sum of three scores (distance to target success, recency, count); then options chosen to bring P near the target; distractors drawn from past confusions, weighted by frequency | Every 10th question a "reference question" on a random item (unaffected by the condition) for learning curves; survival after k answers; return after ten hours; a "too easy / appropriate / too difficult" prompt after 30 answers | Adaptive options beat random options for learning and return; adaptive target item mattered for short-term survival; easier targets keep learners early, harder ones bring them back and teach more; learners call ~30% error "appropriate"; small pools cannot reach a 50% target |
| 2 | **Math Garden** (Rekentuin; Klinkenberg et al. 2011; van der Ven et al. 2015) [source for the selection and scoring; summary for Jansen et al. 2013] | Practise and monitor arithmetic of primary-school children | Elo on a speed-accuracy score: answer score = ± the share of time left (High Speed High Stakes); one rating per child and per item; new items start from a feature (problem size), children from age | Separate ratings per task (plant); none inside a task | No special rule found for a miss; a "?" button (don't know) wins and loses nothing | Typed answer in 20 s; speed task 6 choices in 8 s; 15 items per session | Next item sampled around the difficulty where P = 0.75 (spread 0.10); the child may choose easier (0.90) or harder (0.60) | Ratings correlate r = .78-.84 with norm-referenced tests; Jansen et al.: 60/75/90% conditions | Higher success → more problems attempted → more learning; anxiety fell equally in all; a minor change in selection left five items unplayed for eighty-one weeks unnoticed |
| 3 | **Duolingo half-life regression** (Settles & Meeder 2016) [source] | Schedule practice of words so that the "strength meter" is true, and keep learners coming back | Recall p = 2^(−Δ/h), half-life h = 2^(θ·x): features are the learner's counts with the word (seen, right, wrong) and a weight per word tag (difficulty of the word) | Word tags (lexeme, part of speech) share weights | Practice sessions draw the words due, weakest first; repeats are the point | Lessons of mixed exercises | Rank words by predicted recall; meters decay with time | Daily retention (any activity, lessons, practice) in a 6-week A/B on just under 1 million learners; MAE and AUC on 12.9 million traces | HLR cut MAE by 45% against Leitner; daily retention +0.3% (any), +0.3% (lessons), −7.3% (practice): fewer "practice to keep the tree gold"; a second test, HLR without word tags against HLR: +12.0% (any), +1.7% (lessons), +9.5% (practice) |
| 4 | **Duolingo Birdbrain** (2020) [page] | Lessons at "just the right difficulty" | Joint estimate of learner knowledge and exercise difficulty, predicting each exercise's success | Not described | Not described | All exercise types | The session generator chooses exercises by predicted success; no target value published | A/B tests: learning and return | "Consistently helped our learners learn more" and return; no effect sizes published |
| 5 | **Duolingo notification bandit** (Yancey & Settles 2020) [source, abstract and sections 1-2] | Choose the reminder text each day to bring learners back | Bandit over templates; an arm's value is discounted when it was used recently (novelty wears off) and ineligible arms "sleep" | None | Recency penalty: the same template soon after loses value | Push notifications | Recovering Difference Softmax | Reward: a lesson soon after the notification | +0.5% daily active users, +2% new-user retention |
| 6 | **Anki with FSRS** (FSRS-7; Anki manual) [page] | Remember each card at a chosen probability (desired retention, default 90%) | Per card: difficulty D, stability S (FSRS-7: long and short), recall R(t) a weighted sum of two power curves; 34 parameters fitted per user from review logs | None (decks are lists) | "Again": relearning steps, then post-lapse stability min(S, S_fail) and difficulty up; the next interval follows from that state (the "new interval after lapse" setting, default 0, belongs to the legacy SM-2 scheduler and does not apply under FSRS); a card missed 8 times is tagged a leech and suspended; manual: learn two confusable items one at a time | Self-graded recall, 4 buttons | Review when R falls to the desired retention; new cards mixed by user settings; siblings of one note can be buried until the next day | Log loss of recall predictions; workload | FSRS fits better than SM-2 in the project's own benchmark [memory]; the retention target is the user's choice |
| 7 | **ARTS, perceptual category learning** (Mettler & Kellman 2014, 12 butterfly genera) [source] | Learn to classify new exemplars of visual categories fast and lastingly | No latent model: per category, the last answer's accuracy and response time | Categories only | A miss gives a large priority increment W, so the category returns after the enforced delay of 2 trials; each return shows a random exemplar (1 in 8 of its training images); a category retires at 5 of the last 6 right, each under 3 s | Two images side by side, one of the named genus (2AFC); feedback 3.5-15 s | Highest priority P_i = a(N_i − D)[b(1 − α_i)·log(RT_i/r) + α_i·W] | Efficiency (posttest correct per training trial), immediately and after one week, on seen and novel exemplars; 54 participants | Adaptive sequencing beat random in efficiency (d = 0.72 over both posttests); reliable for novel exemplars, marginal for familiar ones; mini-blocks no better; a larger adaptive effect for low-variability categories (Exp. 2) |
| 8 | **Perceptual and adaptive learning modules in dermatology** (Rimoin et al. 2015) [source] | Recognise skin-lesion morphology, configuration, distribution | As ARTS: accuracy and response time per category | Three modules by aspect | Missed or slow categories come back sooner; a category retires at 3 right in a row, each within 6 s; image sets large enough that the same image rarely recurs | Multiple choice on an image; time-out at 12 s | ARTS-like priority | Pre- and posttests on unused images; accuracy and "score" (right within 6 s); retest after 12 months | Large gains (effect sizes 1.1-2.2); still above the year-1 pretest a year later (ES 1.05 accuracy). One author holds patents on the method (plan, section 10) |
| 9 | **STRICT, teaching the crowd to classify** (Singla et al. 2014) [page] | Teach a binary image classification with as few examples as possible | Learner = a random walk over hypotheses, switching after an inconsistent example (parameter α) | None | None: a fixed sequence | Label an image, then see the true label | Offline greedy maximisation of a submodular surrogate, the same sequence for every learner | Test accuracy on Mechanical Turk (butterflies vs moths, woodpeckers, a synthetic task) | Better than no teaching; better than random on two tasks out of three; tends to pick outliers (shown by later work, row 10) |
| 10 | **EXPLAIN, teaching with visual explanations** (Mac Aodha et al. 2018) [page] | As row 9, multi-class, with a heat map that shows where to look | STRICT's learner, plus an "ease of the explanation" term and a representativeness term | None | None: fixed offline sequence | 20 teaching images with label and heat map, then 20 test images | Greedy expected error reduction, preferring representative, easy-to-explain images | Test accuracy, about 40 workers per arm | Butterflies (5 species): 68.3% against 65.0% (STRICT) and 65.2% (random); OCT eyes 72.4% against 64.6%; one hard early image sank the Chinese-characters arm |
| 11 | **Interactive multi-class machine teaching** (Johns, Mac Aodha & Brostow 2015) [page] | Teach several visual classes, adapting to each learner | Learner's knowledge propagated from their own answers to unseen images by similarity (a Gaussian random field) | None; one dataset is plant genera of dissimilar species | Each answer reshapes the estimate; "worst predicted" selection picks outliers | Label an image, then see the true label | Online expected error reduction | Test score; 25-35 workers per arm; datasets include underwater species photographed in the wild | EER 0.73 against random 0.67, worst-predicted 0.66, batch 0.64; on the leaves (genera), learners assumed one look per class |
| 12 | **TORI-TORE birdsong quiz** (Ogawa et al. 2023, *PeerJ*) [page] | Train volunteers to identify 26 common bird species by song | Per species a proficiency count: +1 right, −1 to the key and to the species wrongly chosen, floor 0; "mastered" above 2 | None | Adaptive arm: mastered species asked less often but reviewed; weak species more | Audio, 5 choices; while the key's proficiency is low, distractors are species the learner already knows well (easier alternatives); as it rises, weak or expert-listed similar species | Baseline: random; adaptive: by proficiency | RCT, 66 students, 200 training questions over a week, tests on days 1, 4, 7 and 21; satisfaction | Adaptive scored lower at every test (12.7 vs 15.9 at posttest; delayed 10.9 vs 13.6, p = 0.073) and satisfied less |
| 13 | **BeeWatch automated feedback** (van der Wal et al. 2016) [summary] | Train and keep volunteer bumblebee recorders | None described | None | Feedback after each submitted identification | Photo identification | Not adaptive | Accuracy and retention of novices, single-session and 5-session experiments, then live | Explanatory feedback (why the pick was wrong, which features tell them apart) beat the correct answer alone, on accuracy and on retention |
| 14 | **ALEKS** (knowledge space theory; Cosyn et al. 2021) [source] | Mastery of a course's items, in prerequisite order | A knowledge state = the set of items mastered, within a structure of allowed states; careless-error and lucky-guess rates per item | A prerequisite structure (not a taxonomy); the "outer fringe" = items ready to learn | Learning mode: +1 right (+2 on a second in a row), −1 wrong; learned at a score of 5 (3 when relearning something forgotten); 5 misses in a row end the attempt and the student is "gently prompted to try another item" | Open-ended answers | Assessment: the most informative question; learning: the student picks from the outer fringe | Success rate of learning attempts (median 0.863 per item, Algebra I, about 196,000 students); retention on later "extra problems", by layer | Items deeper inside the learner's state are retained better |
| 15 | **Rated puzzle trainers** (Lichess puzzles) [page for the difficulty levels; summary for the rest] | Practise chess tactics | Glicko-2: each attempt a game between the player and the puzzle | Puzzle themes | Failed puzzles can be replayed on request, at no rating change [summary] | Find the move sequence | Puzzles near the player's rating, shifted by the chosen difficulty: −600, −300, 0, +300, +600 [page: the code] | Ratings; a dashboard of strengths by theme | No published experiment found |
| 16 | **Operational computerized adaptive testing** (review: Han 2018) [page] | Measure ability with few items | IRT (one to three parameters per item) | Content areas balanced by a script or a constraint | Each item at most once per test | Items of the bank | Maximum information or difficulty matching, under content balancing and exposure control (randomesque, Sympson-Hetter) | Measurement error; exposure rates and pool use | Pure maximum information overuses a few items and leaves many unused; stricter exposure control costs precision |

**Findings without a system** (the laboratory results the systems above cite or build on):

| Finding | Source | What it says for us |
| --- | --- | --- |
| Categories whose members do not look alike (rocks) were learned better with training at the sub-type level than at the category level; for compact categories, the reverse | Nosofsky et al. 2017, *Psychological Science* [page: abstract] | A genus with an atypical species may need its species asked, or shown, as their own units (S2, S3) [hypothesis] |
| Training on a broad range of exemplars per category transferred better to new items than training on small focused sets | Nosofsky et al. 2019, *Psychonomic Bulletin & Review* [page: abstract] | Variety of specimens, not of photos of one specimen, carries transfer (S3, S4) [hypothesis] |
| Interleaving helps when categories are alike, blocking when they are not; the benefit comes from between-category comparison, not from spacing | Carvalho & Goldstone 2014 (*Memory & Cognition*; *Frontiers*) [summary] | Contrast questions on look-alikes are the interleaving case (S5, S7) |
| Engagement in an educational game was higher for easier settings, at odds with learning | Lomas et al. 2013, as summarised by Papoušek et al. 2016 [summary] | The horizon of the engagement measure decides the answer (S1) |
| About half of the published comparisons found policies from reinforcement learning better than baselines | Doroudi, Aleven & Brunskill 2019 [summary] | A learned policy is not a sure gain over a simple rule (S7) |
| With adaptive selection, Elo ratings' variance inflates over time; two rating chains, each choosing for the other, remove it | Bolsinova et al. 2025 [page; repo: docs/LEARNING.md] | Our shadow selectors estimate under their own selection (S7, REE-377) |

## 3. Notes per system

Only what the table cannot hold. Section 5 gives the full references.

**1. Masaryk geography.** Read: Pelánek et al. 2017 sections 4.3, 5.1-5.2 and 6 in full; Papoušek, Stanislav &
Pelánek 2016 (FIMU-RS-2016-02) in full [source].

- The target item's score uses S_prob = P/P_target below the target and (1 − P)/(1 − P_target) above it, so the
  distance is normalised on each side. Recency: S_time = −1/t, t in seconds. Novelty: S_count = 1/√(1 + n). The weights,
  10, 10 and 120, were "set manually based on our experiences with the prototype"; the authors say they should ideally
  be optimised by experiments, bandits or Bayesian optimisation.
- Options: the guess share needed is G = (P_target − P_est)/(1 − P_est); G ≤ 0 gives an open question, otherwise the
  number of options n nearest 1/G, between 2 and 6. Distractors are drawn from the items most often given instead of
  the target in open questions, weighted by that frequency (Kenya: Tanzania 24%, Ethiopia 21%…).
- Experiment 1 (Aug.-Oct. 2015, more than 1.3 million answers, about 20,000 learners): target item adaptive or random
  × options adaptive or random. Adaptive options gave a success rate near the 75% target (78%) against 82% with random
  options, more return (A-A against R-R: +15% relative), and better learning curves. The target item's adaptivity
  showed in survival after 10 answers; on learning, R-A was even slightly better than A-A.
- Experiment 2 (Nov. 2015-Jan. 2016, about 3.3 million answers, 37,000 learners): targets of 50, 65, 80 and 95%
  success (reported as 5 to 50% error in the FIMU report). Survival after 10 answers: 89.2% at 95% success down to
  81.2% at 50%; return after ten hours: 15.2% up to 16.8%; survival after 100 answers equal (26.0-26.5%). Learning: C95 clearly
  worst, the others close. Learners' ratings were most often "appropriate" around 30% error, whatever their condition.
  The authors warn that short-term engagement, the easy metric, is a misleading proxy, and that attrition biases
  learning curves.
- The reference question (every 10th, random item, open format) is a measure of learning that the selection does not
  touch. It costs one question in ten.

**2. Math Garden.** Read: van der Ven et al. 2015 section 2.2 in full [source]; Jansen et al. 2013 abstract
[summary]; Bolsinova et al. 2025 [page].

- Selection: "the next item is sampled around this difficulty level (M = .75, SD = .10)", about one logit below the
  child's ability; children may choose easier (.90) or harder (.60) items.
- Scoring: a correct answer after 8 s of 20 scores 0.6, an error −0.6; the "?" scores 0. The coins shown are the
  same score, so the game's reward and the model's evidence are one number.
- A selection side effect left five items unplayed for eighty-one weeks, unnoticed: a pool-coverage failure of the kind CAT's
  exposure control watches for (row 16).
- Jansen et al. (207 children, six weeks): the higher the preset success rate, the more problems attempted and the
  larger the gain; the authors read it as success leading to more practice [summary].

**3. Duolingo HLR.** Read: Settles & Meeder 2016 sections 2-4 [source]. The lexeme-tag weights are item difficulty
learned from features shared by many items (cognates easy, irregular forms hard), the analogue of a pooled parameter at
a node or a descriptor. The practice-retention drop is read by the authors as good news: learners stopped practising
"just to keep the tree gold". The model counts repeats as evidence (seen, right, wrong); it has no notion of a
confusable pair.

**5. Duolingo notification bandit.** Read: abstract and sections 1-2 of the KDD paper [source]. Its point for us is the
form: a recovering arm, whose value drops when used and recovers with time, is a model of novelty, and Duolingo found a
plain bandit "will converge to using the same template". The plan lists it for S1 and S4 as a model of the value of
showing the same thing again.

**6. Anki and FSRS.** Read: the FSRS algorithm page (FSRS-7) and the Anki manual's deck options and leeches pages
[page]. The FSRS lapse rule caps the new stability at the old one and raises difficulty; it has no term for what the
learner answered instead. Anki's advice on leeches is to rewrite the card, add a mnemonic, add related cards, or, when
two similar cards keep being confused, "learn them one at a time".

**7. ARTS.** Read: Mettler & Kellman 2014, sections 1-3 [source]. Stimuli: 12 butterfly genera, 9 images each, one
held out as the novel test item. D = 2 is a constant; a, b, r and W were fixed from earlier item-learning work, not
fitted. The authors state the design principles: missed items recur fast, but never at once (working memory), and the
interval stretches as accuracy and speed grow. They add: "categories, not items, are spaced, and presentation of a
category typically involves a novel instance". Mini-blocks (3 exemplars of one genus in a row, twice per genus) did
not help. 58 students, 54 analysed: a small study.

**8. Dermatology modules.** Read: Rimoin et al. 2015, methods and results [source]. Students reported confidence and
usefulness at a median of 5 out of 5. The "score" (right within 6 s) is meant to separate recognition from deliberate
analysis; it fell more over the year than accuracy.

**9-11. Machine teaching.** Read: the three papers through fetched summaries of their full texts [page]. All three
teach novices on Mechanical Turk in one short sitting, with test sets of known images, and measure no retention.
STRICT and EXPLAIN choose one sequence for everyone; only Johns et al. adapt to the learner, and they report that the
model "cannot recover from earlier wrong answers". These are the only surveyed systems whose selection rule follows
from a model of the learner with no hand-set target.

**12. TORI-TORE.** Read: the PeerJ article through a fetched summary of its full text (the last 5% unread) [page]. One
recording per species, so a miss always brought back the same sound: the case where photo and taxon coincide. The
authors list the adaptive arm's faults: mastery judged too early, questions biased to the slow species, intervals
narrower than in the random arm ("low interval hell"). A 2025 follow-up in *Ecological Informatics* tunes how often
each species is asked [summary: title only; not read].

**14. ALEKS.** Read: Cosyn, Uzun, Doble and Matayoshi (2021 preprint) sections 1 and 3 [source]. The student chooses what to
learn among the items ready; the system decides only what counts as learned and when to reassess. Five misses in a row
stop the attempt rather than insist. Items forgotten and relearned need a lower score (3) than first learning (5).

**15. Lichess.** Read: the difficulty enumeration in the public source code [page]; the rest from search summaries of
forum and blog posts [summary]. The site's blog posts could not be fetched (403).

**16. Computerized adaptive testing.** Read: Han 2018 [page]. Kept as a contrast: a testing system maximises
information per item and needs exposure control to stop the best items from being overused, which is the mirror of
our photos that come back.

## 4. What the systems say, part by part

Each point names the part of the plan's skeleton (section 5.2) and the forks (section 5.3) it informs. These are
readings of the table for the structural studies, not conclusions [hypothesis throughout, unless a source is cited].

**The objective and its measures (S1, F7).**

- Every system that ran experiments measured engagement as an outcome: survival after k answers, return after a
  delay, daily retention, a difficulty prompt (rows 1, 3, 5). None put a fun term in the selection rule.
- The horizon decides the sign: easier keeps learners in the first minutes, harder brings them back and teaches more
  (row 1); Math Garden reads the opposite way through the volume of practice (row 2). A study of our objective needs
  both horizons.
- Two ways to measure learning that the selection cannot bias: Masaryk's random reference question (row 1) and
  pre-, post- and delayed tests on held-out exemplars (rows 7, 8). TORI-TORE's fixed tests (row 12) are also untouched
  by the selection, but used the same recordings as training, so they cannot separate memory of a recording from
  recognition of the species. Our exams are the nearest thing; whether they are free of the selection is for S1.
- Attrition biases learning curves in open systems (row 1): players who stay differ from those who leave, by
  condition.

**The tree: knowledge and difficulty at any depth (S2, F1, F2).**

- No surveyed system models learner knowledge on a taxonomy of any depth. Masaryk's concept layer is one level, with
  a small gain (row 1); ALEKS's structure is prerequisites (row 14); Duolingo shares difficulty through word tags
  (row 3), which is pooling by node on the item side only.
- Two laboratory results bear on the depth asked: sub-type training for categories whose members differ (Nosofsky
  2017), and learners assuming one look per genus (Johns 2015, leaves). Both suggest the species may have to be asked
  or shown under an atypical genus, even when the genus is the unit asked.

**The specimen and the photo (S3, F3, F6, F9, F10).**

- The perceptual-learning systems treat the category as what is learned and the exemplar as a random draw from it;
  they test transfer on held-out exemplars and found the adaptive gain largest there (rows 7, 8).
- Breadth of exemplars carries transfer (Nosofsky 2019). Representative images teach better than outliers, and a
  teacher that seeks the hardest-predicted images picks outliers and stalls learning (rows 10, 11).
- Starting difficulty from item features is common: Math Garden from problem size (row 2), HLR from word tags (row 3),
  EXPLAIN from an explanation's ease (row 10). This is the role the plan gives the descriptors.
- Coverage of the pool needs watching: Math Garden lost five items for eighty-one weeks unnoticed; CAT's maximum-information
  rule overuses a few items (rows 2, 16).

**Memory and what comes back after a miss (S4, F3, F4).**

- Two families. Item learners (Anki, Duolingo, Masaryk, ALEKS) bring back the same item, after a short step (Anki's
  relearning steps), a recency penalty (Masaryk's −1/t) or a decayed meter (HLR). Category learners (ARTS, the
  dermatology modules) bring back the category with another exemplar, after at least two other trials.
- Every system caps insistence somewhere: Anki suspends at 8 lapses and advises separating confusable items; ALEKS
  stops after 5 misses in a row and suggests another item; ARTS retires a learned category; Masaryk's count term
  favours new items. The one system that leaned hardest on the weak species (TORI-TORE) did worse than random and
  pleased less.
- None of the systems surveyed distinguishes a confident error from a hesitant one. Math Garden's "?" button and
  response time come closest (row 2). The hypercorrection effect is a laboratory finding the plan lists for S4.

**Formats, alternatives and what an answer proves (S5, F5).**

- The one experiment that separated them found the alternatives (how many, which) mattered more for learning than the
  target item (row 1). Distractors there come from the pooled confusions, weighted by frequency.
- The guess rate enters Masaryk's model as 1/n (row 1); ALEKS uses open answers so that lucky guesses are rare, and
  estimates a careless-error and a lucky-guess rate per item (row 14).
- Feedback content is a lever of its own: an explanation of why the pick was wrong beat the bare answer (row 13), and
  a heat map of where to look helped (row 10).
- Response time is evidence in rows 2, 7 and 8; the dermatology modules call a slow right answer not yet recognition.

**The path (S6).**

- Who chooses: the system (rows 1, 2, 7), the learner among items ready (ALEKS), or the learner choosing a difficulty
  (Math Garden's three levels, Lichess's five shifts).
- Retirement or mastery is a hand-set streak everywhere it is used: 5 of 6 under 3 s (ARTS), 3 in a row within 6 s
  (dermatology), a score of 5 (ALEKS), "more than 2" (TORI-TORE).

**The selection policy (S7, F7, F8).**

- Forms found: a weighted sum of hand-set scores (row 1); sampling around a target success (row 2); a priority
  maximum (rows 7, 8); expected error reduction on a learner model (row 11); an offline greedy sequence (rows 9, 10);
  maximum information under exposure control (row 16); a bandit with recovering arms (row 5); the learner's own
  choice (rows 14, 15).
- Only the machine teachers choose by a value computed from the learner model rather than by distance to a target
  (F7); they teach one short sitting and measure no retention. A series (F8) appears only as a fixed teaching
  sequence (rows 9, 10) and as Math Garden's 15-item session; no system found plans a series adaptively.
- Selection biases the estimates it feeds (Bolsinova 2025). Our shadow measurement (REE-377) runs under the served
  selector.

## 5. What this survey assumes, what it leaves open

- **Assumes** the plan's skeleton and vocabulary (section 5) and nothing of the other surveys.
- **Numbers by class (plan, section 4).** The surveyed systems fit their learner and item parameters (estimated
  class) and hand-set their policy numbers (targets, weights, streaks, delays). None offers a fitted value for a
  number of the "declared" class; the experiments on target success (rows 1, 2) are the nearest, and they give a
  direction by horizon, not a value.
- **What the real log could judge.** Rows 1, 7 and 8 give the designs: a measure the selection does not touch
  (a random reference question, or held-out exemplars), with players as the unit; row 12's fixed tests on the
  training recordings show the trap to avoid. Whether our log holds such answers
  is for survey B.
- **Not covered.** Commercial species-ID trainers without published methods (bird-song apps, plant-ID quizzes) were
  not searched beyond the published ones above. Kellman's histopathology modules, SuperMemo's later algorithms,
  Knewton, Cognitive Tutor's knowledge tracing and the Duolingo Birdbrain paper itself were not read. The Lichess
  blog and two PDFs (BeeWatch, the 2025 TORI-TORE follow-up) refused the fetch.
- **Stays a hypothesis.** Every mapping in section 4 to our engine; the reading of Nosofsky 2017 and Johns 2015 as
  the *Heliofungia* case; that a category-level return after a miss would suit our photos better than a photo-level
  one. S2, S3 and S4 settle them.

## 6. References

Read at the source today [source]:

- Cosyn, E., Uzun, H., Doble, C., Matayoshi, J. (2021). A practical perspective on knowledge space theory: ALEKS and
  its data. Preprint, DOI 10.13140/RG.2.2.20082.53448.
  https://www.mheducation.com/content/dam/mhe/research/prek-12/essa-tier-4/aleks-practical-perspective-knowledge-space-theory.pdf
- Mettler, E., Kellman, P. J. (2014). Adaptive response-time-based category sequencing in perceptual learning. *Vision
  Research* 99, 111-123. https://doi.org/10.1016/j.visres.2013.12.009
  (https://kellmanlab.psych.ucla.edu/files/mettler_kellman_2014.pdf)
- Papoušek, J., Stanislav, V., Pelánek, R. (2016). Evaluation of the impact of question difficulty on engagement and
  learning. FI MU Report Series FIMU-RS-2016-02. https://www.fi.muni.cz/reports/files/2016/FIMU-RS-2016-02.pdf
- Pelánek, R., Papoušek, J., Řihák, J., Stanislav, V., Nižnan, J. (2017). Elo-based learner modeling for the adaptive
  practice of facts. *User Modeling and User-Adapted Interaction* 27.
  https://www.fi.muni.cz/~xpelanek/publications/umuai-adaptive-practice.pdf
- Rimoin, L., Altieri, L., Craft, N., Krasne, S., Kellman, P. J. (2015). Training pattern recognition of skin lesion
  morphology, configuration, and distribution. *Journal of the American Academy of Dermatology* 72, 489-495.
  https://doi.org/10.1016/j.jaad.2014.11.016
- Settles, B., Meeder, B. (2016). A trainable spaced repetition model for language learning. *ACL 2016*.
  https://aclanthology.org/P16-1174.pdf
- van der Ven, S. H. G., Straatemeier, M., Jansen, B. R. J., Klinkenberg, S., van der Maas, H. L. J. (2015). Learning
  multiplication. *Learning and Individual Differences* 43, 48-62. https://doi.org/10.1016/j.lindif.2015.08.013
- Yancey, K. P., Settles, B. (2020). A sleeping, recovering bandit algorithm for optimizing recurring notifications.
  *KDD 2020*. https://research.duolingo.com/papers/yancey.kdd20.pdf (abstract and sections 1-2)

Read through a fetched summary of the full page [page]:

- Anki manual: deck options and leeches. https://docs.ankiweb.net/deck-options.html, https://docs.ankiweb.net/leeches.html
- Bolsinova, M. et al. (2025). Keeping Elo alive. *British Journal of Mathematical and Statistical Psychology*.
  https://pmc.ncbi.nlm.nih.gov/articles/PMC12784335/
- Duolingo (2020). Learning how to help you learn: introducing Birdbrain.
  https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain/
- Han, K. T. (2018). Components of the item selection algorithm in computerized adaptive testing. *Journal of
  Educational Evaluation for Health Professions* 15. https://pmc.ncbi.nlm.nih.gov/articles/PMC5968224/
- Johns, E., Mac Aodha, O., Brostow, G. J. (2015). Becoming the expert: interactive multi-class machine teaching.
  *CVPR 2015*. https://arxiv.org/abs/1504.07575
- Lichess source code, `modules/puzzle/src/main/PuzzleDifficulty.scala` (master branch, read 2026-12-04).
  https://github.com/lichess-org/lila
- Mac Aodha, O., Su, S., Chen, Y., Perona, P., Yue, Y. (2018). Teaching categories to human learners with visual
  explanations. *CVPR 2018*. https://arxiv.org/abs/1802.06924
- Nosofsky, R. M., Sanders, C. A., Gerdom, A., Douglas, B. J., McDaniel, M. A. (2017). On learning natural-science
  categories that violate the family-resemblance principle. *Psychological Science* 28(1), 104-114.
  https://doi.org/10.1177/0956797616675636 (abstract)
- Nosofsky, R. M., Sanders, C. A., Zhu, X., McDaniel, M. A. (2019). Model-guided search for optimal
  natural-science-category training exemplars: a work in progress. *Psychonomic Bulletin & Review* 26(1), 48-76.
  https://doi.org/10.3758/s13423-018-1508-8 (abstract)
- Ogawa, R. et al. (2023). Quiz-style online training tool helps to learn birdsong identification and support citizen
  science. *PeerJ* 11, e15387. https://peerj.com/articles/15387
- Open Spaced Repetition. The algorithm (FSRS-7). https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm
- Singla, A., Bogunovic, I., Bartók, G., Karbasi, A., Krause, A. (2014). Near-optimally teaching the crowd to
  classify. *ICML 2014*. https://arxiv.org/abs/1402.2092

From search summaries or another paper's account [summary]:

- Carvalho, P. F., Goldstone, R. L. (2014; titles, volume and pages from memory). Putting category learning in order: category structure and temporal
  arrangement affect the benefit of interleaved over blocked study. *Memory & Cognition* 42, 481-495; and Effects of
  interleaved and blocked study on delayed test of category learning generalization. *Frontiers in Psychology* 5, 936.
- Doroudi, S., Aleven, V., Brunskill, E. (2019). Where's the reward? *International Journal of Artificial Intelligence
  in Education* 29(4), 568-620. https://doi.org/10.1007/s40593-019-00187-x
- Jansen, B. R. J., Louwerse, J., Straatemeier, M., Van der Ven, S. H. G., Klinkenberg, S., Van der Maas, H. L. J.
  (2013). The influence of experiencing success in math on math anxiety, perceived math competence, and math
  performance. *Learning and Individual Differences* 24, 190-197.
- Lomas, D., Patel, K., Forlizzi, J., Koedinger, K. (2013). Optimizing challenge in an educational game using
  large-scale design experiments. *CHI 2013*. https://doi.org/10.1145/2470654.2470668 (as summarised by Papoušek et
  al. 2016)
- Lichess puzzle dashboard and replay of failed puzzles: the Lichess blog and forum, through search summaries.
- van der Wal, R., Sharma, N., Mellish, C., Robinson, A. (2016). The role of automated feedback in training and
  retaining biological recorders for citizen science. *Conservation Biology* 30(3), 550-561.
  https://doi.org/10.1111/cobi.12705
- Klinkenberg, S., Straatemeier, M., van der Maas, H. L. J. (2011). Computer adaptive practice of Maths ability using a
  new item response model for on the fly ability and difficulty estimation. *Computers & Education* 57(2), 1813-1824
  [repo: docs/LEARNING.md; its content here comes from van der Ven et al. 2015, which describes it].
