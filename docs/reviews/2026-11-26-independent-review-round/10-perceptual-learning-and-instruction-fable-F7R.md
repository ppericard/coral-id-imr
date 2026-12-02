# ReefID as a way to learn biological identification

**Perspective:** 10, perceptual learning and instructional design.
**Mandate:** evaluate ReefID as a way for people to learn biological identification, and determine which educational
questions matter most.
**Pinned commit:** `7cbd5460db89b42e5d711f56ca8b098a4241440c` (local checkout, served on port 8110).
**Live site:** not used. Everything observed comes from the local copy of the pinned commit.
**Date:** 2026-11-26.
**Author:** one reviewer, no helper agents.

**What I could not observe or access.** No real learner, no real answer log, no real administration, no IMR course
material beyond what the repository holds, no ReefCloud or EventMeasure session, no IMR survey image. I did not open
Linear, Drive or `docs/reviews/`. My play sessions used a scripted responder that is right at a fixed rate; it shows
what the app presents, not how a person learns. Most papers were read as abstracts or search summaries, not in full;
where a claim rests on one I say what the abstract states. Figures about real players are the project's own, quoted
from its documents.

---

## 1. Summary

ReefID's core activity is the right one for this skill. Naming real photos, one after another, with immediate
feedback, mixed categories, contrast after a confusion and a mastery check on unseen photos is the same recipe as the
perceptual and adaptive learning modules that have the best evidence in visual diagnosis [1][2][3][4]. Several details
are better than most comparable tools: the side-by-side photo of the genus wrongly answered, the "Again: A or B?" two
questions later, the false-alarm correction of the progress bar, and the honesty of the project's own rule about what
a simulation can decide.

The weak point is not the engine. It is that the project has no measure of learning outside its own model. Every
number a learner or trainer sees (Elo, progress bar, Learned) is computed by the app from answers given inside the app
on the app's photos. Nothing yet says whether a Research Assistant who reaches "Instructor" labels IMR's survey points
better, or how much is left six weeks later. Meanwhile most of the engineering effort visible in the repository goes
into refining the internal model, on a population the documents put at about a dozen players with 20 or more scored
answers.

The educational questions I would rank highest, in order:

| # | Question | Why it ranks here | Cheapest way to answer |
|---|---|---|---|
| 1 | What must a learner be able to do after training, and where do new Research Assistants' labels actually go wrong? | It decides what to teach. The published variability of benthic point labelling is highest outside coral genera [15]. | An audit of corrected labels with the IMR trainers; one hour of interviews. |
| 2 | Does progress in ReefID predict performance on that task (transfer)? | The training photos, the question and the decision all differ from the job. | A fixed criterion test on IMR's own material, taken before and after. |
| 3 | What is retained after weeks without play? | The app is designed to be finished in hours and never re-checks "Learned"; labelling happens later. | The same criterion test, repeated after a delay; the answer log after breaks. |
| 4 | Do learners use the feedback, and does the contrast shown after a mistake reduce the next mistake on that pair? | Feedback is where a wrong percept is corrected; the project's own log shows it is barely looked at. | A read of the existing log; watching five people play. |
| 5 | Are there enough different colonies per coral genus to learn the genus rather than the photos? | Median 25 colonies per genus in practice, 4 corallite photos. | Accuracy on never-seen colonies as a function of colonies already met, from the log. |
| 6 | Do learners know when they do not know? | Survey labelling allows a coarser label; the quiz forces a genus. | A confidence rating on the criterion test. |
| 7 | Are the pacing constants right (80% aim, opening speed, number of traps)? | Much effort goes here; the evidence that it matters at this precision is thin. | Leave as is until questions 1 to 3 have an answer. |

My main recommendation is to build the small external measure that questions 2 and 3 need before changing anything
else in the learning logic, and to treat it as the outcome every later change is judged by.

## 2. What I did

- Read the README, the learning rules (`docs/rules/learning.md`), the learning model (`docs/LEARNING.md`, selected
  sections), the formats study (`docs/FORMATS.md`), the reserve spec, the roadmap's declined list and the decision
  record on the feedback sheet.
- Ran the pinned commit locally and drove it with Playwright on an emulated Pixel 5: the 8-step welcome tour as a coral
  beginner; 120 coral quiz answers with a scripted responder right 75% of the time; 90 fish answers at 80%; six
  deliberately wrong coral answers to see the screen after a miss; the Learn pages, a genus sheet, the look-alike
  comparison, the Coral ID Key, My progress, the Tools list; the administration on made-up data (Players, a player's
  journey, Analyses).
- Measured the photo stock from inside the app (the lists the game really draws from, after the player's reserve is
  taken out), per genus and per view.
- Searched the research on perceptual category learning, natural-science categories, adaptive sequencing, retention,
  and observer variability in benthic image annotation, and compared it with what I saw.

Scripts, logs and screenshots are in the scratch folder
`/tmp/claude-0/-home-user-coral-id-imr/2051dcd0-6436-56fa-ab62-79a52c20cbd3/scratchpad/work/10/`.

## 3. What a learner meets

A coral beginner picks a subject and a starting level, then sees four first-meeting cards (a photo, a plain sentence,
one or two IMR tips) and starts naming photos among those four genera. In my 120-answer session:

- 88 questions had four choices and 32 had two (27%): the two-choice ones are "Again: A or B?" after a confusion and
  look-alike duels (`quiz.js:2155`, `CONTRAST = {P: 0.1, GAP: 2, Q: 3}`).
- 93 questions showed one photo and 27 showed two views of one colony. 141 different photos were shown in 147
  displays, so early play has almost no repeats.
- A new genus opened about every six answers after the first sixteen; 20 genera were open at answer 120. No
  typed question and no exam question appeared (both come later, from a bar of 50% and 85%).
- After a miss the stage usually becomes a two-photo montage: the photo asked, marked ✓, beside a photo of the genus
  answered, marked ✗ (`quiz.js:1022`). Under it, one line of text: the name, the species, and either a tell-apart line
  for the pair or the genus's first ID tip. "More" opens the tips, why the answer was another genus, and a link to
  compare the two.
- My progress showed 5% and a grid of genera, each with a ring "how close each genus is to Instructor", on a scale
  named Snorkeler, Open Water, Advanced, Divemaster, Instructor, plus "Your tricky pairs".

The fish quiz has the same shape with families first; its feedback more often carries a real contrast ("Angelfish:
spine on the gill cover, iridescent blue · Butterflyfish: no opercular spine, no iridescent blue"). The Learn section
holds a 7-step basics lesson with a self-check per step, a sheet per genus with photos at three scales, and a
look-alike comparison page (two photos stacked, the two genera's tips under them, 19 coral pairs).

The administration on made-up data gives a trainer, per player: answers, right against expected, genera met and
learned, the genera hardest for them, their mix-ups, a "to review" list, and analyses of learning with practice and
after a break.

## 4. How the design compares with the evidence

### 4.1 What matches well, and should be kept

**Classification trials on many real examples, with feedback.** This is the method with the strongest record for
teaching people to see categories. Perceptual and adaptive learning modules built this way produced large gains in
histopathology, optic nerve findings and ECG reading, with effects still present weeks to a year later [2][3][23].
ReefID's first-meeting card followed at once by questions is the same idea, and interim testing itself helps learning
of natural categories [9].

**Mixing categories, and contrast when two are confused.** Interleaving helps most when categories look alike and
their members vary, which describes coral genera; a meta-analysis puts the average benefit at g = 0.42, larger for
visual material [13], and the benefit comes from comparison across categories rather than from the time between
repetitions [14]. ReefID goes further: a confusion triggers a side-by-side view and a two-choice question on that pair
soon after. That is the "adaptively triggered comparison" that Jacoby, Massey and Kellman tested in 2024 and found to
make learning more efficient than plain classification trials [4]. I did not find that paper cited in the
learning documents; the design matches it.

**Easy first, look-alikes in gradually.** Rule L7 (`docs/rules/learning.md:117`) starts with choices from other
growth forms and brings in look-alike traps as the genus is answered right. An easy-to-hard order gave a modest
advantage in learning and retaining melanoma recognition [20]. The effect in the literature is small, so this is a
reasonable default rather than something to tune further.

**Mastery tested on unseen examples, with recall.** Rule L9 (`docs/rules/learning.md:142`) asks five questions on
photos never shown, with look-alike choices, two of them typed. Testing on new examples is the criterion the perceptual
learning literature uses [1][2], and the project is right to treat memory of a photo as different from knowledge of a
genus ("Photo memory", `docs/LEARNING.md:1450`). Counting a wrongly given genus against that genus's bar as a false
alarm (rule L2, `docs/rules/learning.md:29`) is sound signal-detection practice that most quiz tools lack.

**Local, real, single-colony photos.** 96% of the coral photos in play are from Dauin or the Philippines (measured:
680 Dauin, 693 Philippines, 50 elsewhere), and a question never mixes two colonies (rule P4,
`docs/rules/photos.md:93`). Training at the level
the learner must report (genus, later species) rather than a coarser one also transfers better to new examples [5].

**Epistemic discipline.** Rule L11 states that the simulated learner "is our own model, not fitted to real players"
and that no simulation decides whether a change helps people learn (`docs/rules/learning.md:178`). That is correct,
and rare.

### 4.2 Where the design leaves the evidence, or has none

**(a) No outcome outside the model.** The app's estimates are checked against the next answer inside the app (rule
L12). That tests whether the model predicts play. It does not test learning in the sense that matters to IMR, which is
better labels. The studies above all report a pre-test, a post-test and a delayed test on held-out cases [2][3][23];
ReefID has none of the three. Its exam is the nearest thing, but it is drawn from the same photo source, scored by the
same engine, and restarts after a miss with no limit on attempts that I could find.

**(b) The task trained is not the task done.** The first tour screen says corals are taught "as on ReefCloud photos".
The photos in play are chosen to show one colony clearly (iNaturalist observations and the owner's own): by my count
861 colony views, 334 close-ups and 228 corallite views. ReefCloud presents a survey image with sampling points and crops patches
around them [27]. Three gaps follow, each a known source of error in image annotation:

- *The stimulus.* Image quality affected annotation performance more than whether the annotator was a person or a
  machine in a recent comparison [18]. Rule L15 (`docs/rules/learning.md:279`) accepts this for now ("ideal photos"
  first), and there is a principled argument for that order: in basic perceptual learning, training on clear displays
  transferred to noisy ones but not the reverse [25]. That result is from a simple orientation task, so it supports
  the order, not the assumption that the transfer to survey images will happen without practice on them.
- *The question.* The quiz asks "which genus?" of something already isolated. Annotation also requires deciding what
  is under the point and whether it is a hard coral at all. In one multi-annotator study, classification of a
  detected specimen succeeded 95% of the time but detection only 77% [17]. Among experts labelling reef survey points,
  agreement was high for coral genera and lower for algal groups, turf against crustose coralline algae in particular
  [15]. If IMR's label set includes such classes, the part of the job with the most disagreement is the part ReefID
  does not teach. I could not see IMR's label set; this needs the trainers.
- *The decision.* A survey label can be coarse when the image does not allow a genus. The quiz always offers the right
  genus among the choices; only typed questions have "I don't know".

**(c) Retention is excluded by rule.** Rule L1 (`docs/rules/learning.md:7`): time never decays progress, no spaced
days, "someone should be able to master everything in a few hours". The roadmap declines "a daily-habit /
Duolingo-style app (units, streaks, spaced days, decay)" and "an exam over two visits" (`docs/ROADMAP.md:216`, `:234`).
I understand the reason: a practical tool, not a habit product. But two different things are being refused together.
Habit mechanics are a product choice. Forgetting is a fact about learners, and it is what the published modules show
even when they work: after a histopathology module, first-year students' accuracy on unseen cases had declined six to
seven weeks later, though it stayed well above the pre-test [2]; after an optic-nerve module the gain over the
pre-test shrank from d = 2.94 immediately to d = 0.89 at one month [3]. In a classroom trial, review scheduled per
student over a semester improved end-of-course retention by 16.5% over massed study [22]. Adaptive spacing of
categories also improved learning of butterfly genera measured a week later [1].

The app already contains a forgetting model: the comeback after a break uses an FSRS curve (`model.js:1628`) and the
administration has an "After a break" analysis. But it acts only if the learner returns, and a genus marked Learned
stays Learned. For the fish path this matters more: common and scientific species names are verbal associations, the
kind of material where spaced retrieval has its strongest evidence, and Research Assistants tag fish in EventMeasure
with the Latin species name (`docs/FORMATS.md`, section 1).

**(d) Feedback is mostly unread text placed under the photo.** The project measured it: players stay "a median 0.9 s
after a right answer and about 3 s after a miss" and the owner says he never reads the sheet
(`docs/decisions/2026-11-18-feedback-sheet.md:11`). The response was to shorten it to one line. The research on rock
categories suggests the format, not the length, is the issue: a feature description as a caption under the image did
not improve learning, while the same description tied to the relevant part of the image improved generalisation to new
rocks, immediately and after two days [7]. Later work narrows this: highlighting helps when the categories are
confusable and the feature is highly valid [8], does not always add to testing [9], and written descriptions raise
learners' confidence even when they do not raise accuracy [10].

Two observations of mine fit this picture. First, coral tips are written at the corallite scale ("Septa alternate in
size or position", "Polygonal, thick-walled corallites"): they come from the IMR lecture, whose groups are defined by
corallite features, while about 60% of the practice photos are colony views in which septa cannot be seen; the genus with the
median stock has 4 corallite photos, and 17 of 45 genera have 3 or fewer. The words and the image often do not meet.
Second, the montage, which is the visual feedback, did not always appear: in my six deliberate misses it showed four
times, and both exceptions were questions on a single "Close-up" photo. The code builds it only when the genus
answered has a photo in the same view (`quiz.js:1032`), which I take to be the cause but did not verify photo by
photo.

**(e) Thin sets of examples for corals.** Generalisation depends on the number and spread of training examples
[6][11]. Measured in the app at this commit, for an anonymous player:

| Subject | Units | Practice observations per unit (min / median / max) | Units with any reserved observation |
|---|---|---|---|
| Corals | 45 genera | 4 / 25 / 33 | 14 |
| Fish | 65 families | 45 / 142 / 3,042 | 65 |
| Sea slugs | 78 genera | 16 / 30 / 387 | 50 |

(An observation is one colony or one animal; the reserve is the set held back for the exam, `core.js:2125`,
`RESERVE = {target: 15, keep: 8, floor: 30}`.) Three coral genera have fewer than 15 colonies in practice
(*Anacropora* 4, *Astrea* 5, *Heliopora* 9), and for 31 of 45 the "honest exam" on reserved photos does not exist;
the exam falls back to any colony not yet shown, then to the least seen (`docs/spec/reserve.md:19`). The published
modules used several hundred images for a handful of categories (261 for four in [2], 415 ECGs in [23]). The project
knows this: "Content is the binding constraint" (`docs/LEARNING.md:84`). I would go further: for corals, more colonies
per genus is probably worth more learning than any remaining change to the engine.

**(f) A large model for a small population.** The learning model has an Elo per unit, a global level, a
domain-score bar, per-format offsets, photo-memory buckets, a mix-ups term, an opening rule, an opening hold, a
comeback with a forgetting curve, a calibration share and a calibration set, each with constants. The documents give
the scale it is tuned on: 12 players with 20 or more scored answers and 4,593 answers in one analysis
(`docs/LEARNING.md:345`), about 3,500 coral answers in 17 days (`docs/LEARNING.md:1612`). The same passage reports
that one term of the model, re-measured on the real log, "cannot be told from no term" and that seeing an effect of
that size would take about 24 players. This is not evidence that the model harms learning, and I have none. It is
evidence that further precision cannot be validated at this scale, while the modules with the strongest outcomes use
simpler sequencing: each category is spaced by the learner's accuracy and response time on it [1][3] and, as the
project's own literature note records, retired on a criterion (`docs/reference/lit-photo-memory.md:76`). The project's
own rule L11 ("the simplest algorithm that works") points the same way.

**(g) The 80% aim.** The target success rate cites the 85% rule (`docs/FORMATS.md`, section 2). That result is
derived for binary classification learned by gradient descent, and its authors do not extend it to education in
general [24]. As a way to keep practice neither discouraging nor trivial, 75 to 85% is sensible. It is not a finding
about how fast people learn coral genera, and I would not spend effort moving it.

## 5. The questions, in detail

### Q1. What is the target performance, and where do labels go wrong?

*Why first.* Instructional design starts from the performance to be produced. ReefID starts from a list of genera.
The two coincide only if genus confusions are what limits the quality of a new Research Assistant's labels. The
literature gives reason to doubt that as a default: expert agreement on survey points was lower for algal groups than
for coral genera [15], life forms were less reliably identified from video than families or many genera [16], and detection errors can
outweigh classification errors [17].

*How to answer.* Ask the trainers which corrections they make most often when they review a new assistant's
ReefCloud labels, and count them on one or two real batches by type: wrong genus, coral against non-coral, live
against dead, wrong thing under the point, too fine or too coarse a label. For fish, the same on EventMeasure. This
is a day of work with people, no code.

*What it would change.* The scope of the corals subject (whether other benthic classes belong in it), the priority of
the parked "ReefCloud point drills" (rule L15), and which look-alike pairs deserve authored content.

### Q2. Does progress in ReefID transfer to the job?

*How to answer.* Build one fixed criterion test outside the game: 60 to 100 points on IMR's own survey images,
labelled by agreement between two trainers, answered with IMR's real label set, with a confidence rating per point.
Give it to each new assistant before they use ReefID, after, and once more some weeks later. Record alongside it what
ReefID says of the same person (genera learned, global level, per-genus bars). The roadmap declines "asking for
ReefCloud images" (`docs/ROADMAP.md:222`); I read that as asking the platform or third parties, and IMR's own survey
photos may be a different matter. That is the owner's and IMR's call, and the rights question is theirs.

*Why this design.* With a handful of learners per intake, a comparison between two versions of the app cannot detect
anything subtle. A within-person before-and-after can, because the expected effect is large (d between 1 and 3 in
[2][3]). It will not prove ReefID caused the gain, since the lecture and supervised labelling happen too, but it
answers the practical questions: how good are labels after training, which categories remain weak, and does the app's
"Learned" mean anything on survey images.

*What it would change.* Whether "Instructor" can be used by a trainer as a sign of readiness; whether effort goes to
survey-like material; and it gives every later change a yardstick that is not the model judging itself.

### Q3. What is retained?

*How to answer.* The delayed sitting of the criterion test. In parallel, from the existing log: for each player, right
minus expected on the first ten answers after a gap, by length of gap, on genera that were Learned before the gap.
The admin's "After a break" analysis may already hold most of this; I saw the tab but could not judge its content on
made-up data.

*What it would change.* If forgetting is small over the interval that matters to IMR, rule L1 stands as it is. If it
is not, the remedy need not be a habit product. A re-check tied to the work, for example ten minutes before a
labelling block, on the genera or species the person learned longest ago, would respect the intent of L1 and the
evidence. Showing "learned, last checked 6 weeks ago" instead of a permanent mark would be honest at no cost to the
learner.

### Q4. Does the feedback teach?

*How to answer from the log.* Whether the montage appears depends on photo availability, not on the learner, which
gives a natural comparison: the success of the "Again: A or B?" that follows a miss, with and without a montage
shown. It is confounded with the view asked, so treat it as a first look. The "More" counter the project added tells
how often the text is opened.

*How to answer with people.* Watch five learners play for twenty minutes each and note where they look after a miss.
This is the cheapest study on the list and likely the most informative for design.

*What I would try, in order.* Make the montage unconditional, falling back to another view of the answered genus.
For the declared look-alike pairs (the feedback decision record counts 40 coral slate pairs; the comparison page
showed 19), mark the telling feature on both photos, as the Tools' "Corallite anatomy" is described as doing on
macro photos (I read its description, not the tool); the evidence favours this exactly where categories
are confusable and the feature is valid [7][8]. Write the one line for what the photo on screen can show: a
colony-scale cue under a colony photo. Do not add more text [9][10].

### Q5. Enough examples?

*How to answer.* A learning curve that needs no model: accuracy on colonies never shown before, per genus, against the
number of different colonies of that genus already met. If it is still rising at the end of a genus's stock, the stock
is the limit. I could not find such a split in the analyses (a search of `analysis.js` for first-seen photos found
none), so it may be new.

*What it would change.* Photo collection priorities per genus, and how much weight "Learned" can bear on the 31 coral
genera without a reserve.

### Q6. Do learners know when they do not know?

In a matching task on bumblebee images, experts answered "don't know" on 11% of trials and non-experts on under 5%,
with similar accuracy [21]: knowing the limit of an image is part of expertise. A forced choice among four names,
with the right one always present, trains the opposite habit, and written cues can inflate confidence [10]. The
criterion test's confidence rating would measure this. If it shows overconfidence, a small share of questions whose
right answer is "cannot tell at this scale" or a coarser label would address it; the formats study already notes the
cost of "none" answers early (`docs/FORMATS.md`, row 3b), so this belongs at the high end only.

### Q7. Pacing constants

In my session a new genus arrived about every six answers, so at answer 100 sixteen genera were open with about six
answers each. Whether that is too broad for a real beginner cannot be read from a scripted responder; the project's
own pacing test allows up to 17 genera by question 100 (`docs/LEARNING.md:2147`). It is worth watching in the
five-learner observation. I would not open it as an engineering question now.

## 6. What I would keep, change or drop

**Keep** the photo quiz as the one path; the group-of-four start with cards; contrast after a confusion; duels; the
exam on unseen photos with typed answers; false alarms in the bar; local photos; the trainer's view of mix-ups; rules
L11 and L12.

**Change**

1. Add the external criterion test (Q2) and the label audit (Q1) before any further change to the learning logic.
2. Hold the engine still meanwhile. Where the real log cannot tell a term from zero, as the project found for the
   mix-ups term, removing it is in the spirit of rule L11.
3. Put the feedback effort into the image, not the sentence (Q4).
4. Treat coral photo depth as the main lever for corals: the three genera under 15 colonies first, then corallite
   views, then colonies as they look at survey distance.
5. Separate "no habit mechanics" from "no check of retention", and decide the second on the measurement in Q3.
6. Reconsider the top level's name once Q2 is known. "Instructor" for five right answers on favourable photos may be
   read, by a learner or a trainer, as a statement about survey labelling. Wording that says what was tested would be
   safer. This is a guess about how people read it and needs asking.

**Drop or leave parked.** Timed drills (already parked; the published modules train to speed as well as accuracy
[3][4], but IMR's work pauses on frames, and I have no evidence it is needed here). Further tuning of the success aim.

**A different framing, if one were starting again.** Begin from the labelling task: a drill on survey-like points
with IMR's label set and feedback, with the genus quiz as the component trainer that feeds it. I do not recommend
rebuilding. The genus quiz is sound, and the roadmap already holds the point drill as a medium-term idea. The
recommendation is to let the criterion task define success now, even while the training stays on ideal photos.

**For the open edition.** Independent learners have a different target (naming what they see on a dive or in their
own photos) and no trainer or lecture around the app. The criterion and retention questions are the same, but the
decision to exclude any return mechanism weighs differently when the app is the whole course. I would make that a
property of the deployment rather than of the engine.

## 7. What needs checking with people

- Where trainers correct new assistants' labels, by type of error (Q1).
- Labels on a fixed set of IMR survey points before, after and some weeks after using ReefID, with confidence (Q2,
  Q3, Q6).
- Where learners look and what they do in the three seconds after a miss; whether they read the cards; whether they
  open "More" (Q4).
- Whether the number of genera in play feels manageable to a true beginner (Q7).
- How learners and trainers interpret "Learned" and "Instructor".
- For fish: whether the difficulty at species level is seeing the difference or remembering the name. A learner who
  picks the right fish in "Find the X" but cannot type its name has a memory problem, not a perceptual one, and the
  remedies differ.

## 8. Limits and uncertainties

- I never saw a person use the app. Every statement about how learners behave is from the project's documents or from
  research on other domains.
- The research base is mostly undergraduates and medical trainees learning rocks, birds, butterflies, faces, skin
  lesions and ECGs. Coral genera on photos are a plausible extension, not a tested one. I found no controlled study of
  a quiz-based trainer for coral or reef fish identification.
- I read abstracts and search summaries for most sources. Effect sizes quoted are those the abstracts give.
- I do not know IMR's label set, cohort size, course sequence, or the interval between training and labelling. Q1 and
  Q3 depend on them.
- The photo counts are for one anonymous player at this commit; the reserve differs per player, so totals move by a
  few photos between runs (1,423 and 1,426 practice photos in two runs).
- The montage finding rests on six misses plus one earlier case, and my explanation of it on reading the code.
- The claim that engine refinement has low marginal value is a judgement from the literature and the population
  size, not a measurement.
- The bumblebee and ivy-insect studies [21][26] concern other taxa; I use them only for the general points that
  experts abstain more and that training method changes accuracy (79% with a pamphlet, 94% with direct training in
  [26]).

## 9. Sources

Research (links as returned by the search tools):

1. Mettler & Kellman (2014). [Adaptive response-time-based category sequencing in perceptual learning](https://consensus.app/papers/details/w:9f66ea68-918a-4597-a246-f6e1f36bae52/?utm_source=claude_desktop). *Vision Research*.
2. Krasne et al. (2013). [Applying perceptual and adaptive learning techniques for teaching introductory histopathology](https://consensus.app/papers/details/w:930c0482-6a39-4190-8953-3ca25008e4c4/?utm_source=claude_desktop). *Journal of Pathology Informatics*.
3. Ahmad et al. (2023). [Training visual pattern recognition in ophthalmology using a perceptual and adaptive learning module](https://consensus.app/papers/details/w:65adc5dd-2965-4225-8158-d88eb3b61f04/?utm_source=claude_desktop). *Canadian Journal of Ophthalmology*.
4. Jacoby, Massey & Kellman (2024). [Adaptively triggered comparisons enhance perceptual category learning: evidence from face learning](https://consensus.app/papers/details/w:1151cced-c2b4-4c07-91ec-1be6a9ded6a2/?utm_source=claude_desktop). *Scientific Reports*.
5. Tanaka, Curran & Sheinberg (2005). [The Training and Transfer of Real-World Perceptual Expertise](https://consensus.app/papers/details/w:35b51a2b-800e-4850-8748-13647c17dd33/?utm_source=claude_desktop). *Psychological Science*.
6. Baeck et al. (2016). [The Transfer of Object Learning after Training with Multiple Exemplars](https://consensus.app/papers/details/w:538c8943-9ccd-48e8-ba76-278834a7d15f/?utm_source=claude_desktop). *Frontiers in Psychology*.
7. Miyatsu et al. (2019). [Feature highlighting enhances learning of a complex natural-science category](https://consensus.app/papers/details/w:25df30b8-22ad-4204-b5b6-cd86dc499987/?utm_source=claude_desktop). *JEP: Learning, Memory, and Cognition*.
8. Meagher et al. (2022). [Effects of feature highlighting and causal explanations on category learning in a natural-science domain](https://consensus.app/papers/details/w:19beb66f-ec85-4c7f-aa9a-aa459cdf796b/?utm_source=claude_desktop). *JEP: Applied*.
9. Kang et al. (2023). [When More Is Not Better: Effects of Interim Testing and Feature Highlighting in Natural Category Learning](https://consensus.app/papers/details/w:9b1331af-5232-4bbb-bf19-00652323570c/?utm_source=claude_desktop). *Educational Psychology Review*.
10. Do et al. (2023). [The Underappreciated Benefits of Interleaving for Category Learning](https://consensus.app/papers/details/w:470e98ab-9433-45df-b6e4-76d861fa9273/?utm_source=claude_desktop). *Journal of Intelligence*.
11. Nosofsky et al. (2018). [Tests of an exemplar-memory model of classification learning in a high-dimensional natural-science category domain](https://consensus.app/papers/details/w:57c8c162-90b0-4859-9f00-770ef71cf5d9/?utm_source=claude_desktop). *JEP: General*.
12. Nosofsky & McDaniel (2019). [Recommendations From Cognitive Psychology for Enhancing the Teaching of Natural-Science Categories](https://consensus.app/papers/details/w:bf1357b2-69bb-4b5b-ac90-dbed592fa36f/?utm_source=claude_desktop). *Policy Insights from the Behavioral and Brain Sciences*. (Background; not cited for a specific claim.)
13. Brunmair & Richter (2019). [Similarity matters: A meta-analysis of interleaved learning and its moderators](https://consensus.app/papers/details/w:26bb7cec-0325-46d2-b3e6-7bd28b340c65/?utm_source=claude_desktop). *Psychological Bulletin*.
14. Carvalho & Goldstone (2014). [Effects of interleaved and blocked study on delayed test of category learning generalization](https://consensus.app/papers/details/w:09c1cb24-7ef7-49cc-9851-dc760f327c26/?utm_source=claude_desktop). *Frontiers in Psychology*.
15. Beijbom et al. (2015). [Towards Automated Annotation of Benthic Survey Images: Variability of Human Experts and Operational Modes of Automation](https://consensus.app/papers/details/w:7f10b761-811f-44a2-adec-fb628fc9581f/?utm_source=claude_desktop). *PLoS ONE*.
16. Ninio et al. (2003). [Estimating cover of benthic organisms from underwater video images: variability associated with multiple observers](https://consensus.app/papers/details/w:40f49859-47c1-4eef-bc4c-40b9a70c81ca/?utm_source=claude_desktop). *Marine Ecology Progress Series*.
17. Durden et al. (2016). [Comparison of image annotation data generated by multiple investigators for benthic ecology](https://consensus.app/papers/details/w:86920d62-58b3-434a-9934-af00a3136732/?utm_source=claude_desktop). *Marine Ecology Progress Series*.
18. Mega et al. (2026). [Humans versus machines: artificial intelligence performs similarly to manual analysis in benthic reef monitoring](https://consensus.app/papers/details/w:0ab4eb4e-a8d2-468c-8173-195d690b54f9/?utm_source=claude_desktop). *Marine Biology*.
19. Schoening et al. (2016). [RecoMIA: Recommendations for Marine Image Annotation](https://consensus.app/papers/details/w:29a839e0-ca2e-4de7-bf8a-feba1878825a/?utm_source=claude_desktop). *Frontiers in Marine Science*. (Background on annotation protocols.)
20. Roads, Xu, Robinson & Tanaka (2018). [The easy-to-hard training advantage with real-world medical images](https://pmc.ncbi.nlm.nih.gov/articles/PMC6168445). *Cognitive Research: Principles and Implications*.
21. Austen, Bindemann, Griffiths & Roberts (2016). [Species identification by experts and non-experts: comparing images from field guides](https://www.nature.com/articles/srep33634). *Scientific Reports*.
22. Lindsey, Shroyer, Pashler & Mozer (2014). [Improving students' long-term knowledge retention through personalized review](https://journals.sagepub.com/doi/abs/10.1177/0956797613504302). *Psychological Science*.
23. Krasne, Stevens, Kellman & Niemann (2020). [Mastering electrocardiogram interpretation skills through a perceptual and adaptive learning module](https://pmc.ncbi.nlm.nih.gov/articles/PMC7995930). *AEM Education and Training*.
24. Wilson, Shenhav, Straccia & Cohen (2019). [The Eighty Five Percent Rule for optimal learning](https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579). *Nature Communications*.
25. Dosher & Lu (2005). [Perceptual learning in clear displays optimizes perceptual expertise: learning the limiting process](https://pmc.ncbi.nlm.nih.gov/articles/PMC555685). *PNAS*.
26. Ratnieks et al. (2016). [Data reliability in citizen science: learning curve and the effects of training method, volunteer background and experience on identification accuracy of insects visiting ivy flowers](https://sro.sussex.ac.uk/id/eprint/60625/). *Methods in Ecology and Evolution*.
27. ReefCloud, as described in the [Australian government data catalogue entry](https://data.gov.au/data/dataset/reefcloud) and related search summaries: images are cropped into patches around user-set sampling points and labelled against a label set. I did not use ReefCloud itself.

Project evidence cited (pinned commit): `docs/rules/learning.md:7` (L1), `:117` (L7), `:142` (L9), `:172-178` (L11),
`:29` (L2), `:279` (L15); `docs/LEARNING.md:84`, `:345`, `:1450`, `:1612`, `:2147`; `docs/FORMATS.md` sections 1 and 2;
`docs/decisions/2026-11-18-feedback-sheet.md:11`; `docs/spec/reserve.md:19`; `docs/ROADMAP.md:216`, `:222`, `:234`;
`quiz.js:1022`, `:1032`, `:2155`; `model.js:1628`, `:2106`; `core.js:2125`.

Measurements of mine: `cnew-log.json` and `fnew-log.json` (play logs), `pool.js` and `reserve.js` (photo stock),
`wrong.js` (screen after a miss), screenshots `cnew-*.png`, `coral-miss-*.png`, `page-*.png`, `an-*.png`, all in the
scratch folder named in section 2.

Search tool notice. Papers 1 to 19 were found with the Consensus search tool, whose last result carried this notice:
"You've used 90% of this month's included usage; it resets on December 1st. Upgrade to Consensus Pro to get 5x the API
and MCP usage and include more data like study design and key takeaways for every result.:
https://consensus.app/pricing/?utm_source=claude_desktop"
