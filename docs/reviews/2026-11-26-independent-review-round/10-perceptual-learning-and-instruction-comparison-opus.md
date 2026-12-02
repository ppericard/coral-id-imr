# Comparison 10: perceptual learning and instructional design

- **Perspective:** 10, perceptual learning and instructional design (Linear REE-330). Mandate to both reviewers:
  "Evaluate ReefID as a way for people to learn biological identification. Determine which educational questions
  matter most."
- **Reports:** V6H ([Google Doc](https://docs.google.com/document/d/1LnSt0roGNQGlIQNacV5O3a29uLuB6u65ukRwVEoWKCY/edit));
  F7R ([Google Doc](https://docs.google.com/document/d/1k83NrwHxVFZcznVjlXkrHfER2wMHb-0lVj3nVBVqxAw/edit), read from
  its local Markdown copy).
- **Commit:** `7cbd5460db89b42e5d711f56ca8b098a4241440c`, checked in `/home/user/reefid-review-7cbd546`.
- **Date:** 2026-11-26.
- **Not read or checked:** none of the cited papers (I rely on how each report describes them). I did not reproduce
  F7R's per-genus photo-stock counts, its play sessions or its montage observations. I did not run V6H's Node
  harness. A rate limit cut two Linear searches short, on "Spot the feature" and "after a break", so an issue on
  either may exist that I did not find.

## 1. Short answer

The two reports agree on the central diagnosis. ReefID's practice loop is well matched to the perceptual-learning
evidence. What is missing is any measure outside the app of whether a trained person makes better identification
decisions on the material their job uses. Each reconstructs that conclusion from different evidence, but on shared
literature: both cite Beijbom et al. 2015 and Tanaka et al. 2005. That shared literature is one source, not two.

Read together, they add something neither says alone. **In several places the app's words and answer keys describe
the genus, while the learner is looking at one particular image.** F7R finds this in the quiz feedback, where
corallite-scale tips appear under colony photos. V6H finds it in the "Spot the feature" scoring, which accepts any
trait the genus can show. Both lead to the same remedy: tie what is said and scored to what the photo on screen can
show.

They differ in emphasis, and that has consequences. V6H makes "the finest label the image justifies" its main
teaching target, with abstention scored. F7R ranks that sixth and puts retention, photo depth and freezing the engine
ahead of it. One observation decides between them: what IMR trainers actually correct in new Research Assistants'
labels. Neither reviewer had that observation.

## 2. Where they agree, and how much that is worth

| Point | F7R | V6H | Strength |
|---|---|---|---|
| The core loop fits the evidence: classification on real photos, immediate feedback, interleaving, contrast after a confusion, exam on unseen photos | §4.1, with Jacoby, Massey & Kellman 2024 on adaptively triggered comparison | §3 and §4: keep the side-by-side view, its link to a duel, the reserve exam | Two independent readings of the code. The literature support is F7R's alone. |
| The reserve exam tests transfer within the collection, not to the job | §4.2(a), (b) | §4 | Agreed. Both rest on the rules and the code (L9, `core.js:2125`, `model.js:583-637`). |
| An external work sample is needed: survey points or video, labelled by local experts, given before, after and later | Q2 and Q3: 60 to 100 IMR survey points, trainers agree on the labels, confidence rated, delayed sitting | "A feasible first evaluation", steps 1 to 5 | Convergent. This is the strongest shared recommendation. |
| Feedback should point at the image, not add text | §4.2(d), Q4, citing Miyatsu 2019, Meagher 2022, Kang 2023 | §3: "bind feedback to the image… point out the tip if visible, or show a better angle" | Convergent. Only F7R cites the evidence. |
| Forced choice with the right answer always present trains confident guessing | Q6, citing Austen 2016 | §2, the whole section | Agreed on the fact. Disagreement on priority (§4a below). |
| Expert agreement is high for coral genera and lower for algal and other benthic classes | Q1, citing Beijbom 2015 | §2, citing Beijbom 2015 | **One source.** V6H adds the right caution: do not assume most images cannot be resolved. |

I checked two shared factual premises. Rule L9 (`docs/rules/learning.md:144-154`) gives five unannounced exam
questions, all must be right, any miss on the unit restarts the exam, and no attempt limit appears in the rule. The
typed-question lede (`quiz.js:45`) says "**I don't know** shows the answer (it counts as a miss)". Both reports
describe these correctly.

## 3. Discoveries present in only one report

### Only in F7R

1. **The feedback montage depends on photo stock, not on the learner.** F7R saw it in four of six deliberate misses.
   I read `quiz.js:1025-1036`: the montage is built only if the genus the learner answered has a game-eligible photo
   in the same view as a photo shown (`order.find(p => (V[p.view] || []).length)`). Otherwise the stage stays a
   single photo with one line of text. F7R's explanation holds for the code. The frequency in real play is not
   measured. The fix is reproducible from the code and cheap: fall back to another view of the answered genus. It
   also creates a natural comparison in the answer log: the "Again: A or B?" question that follows a miss, with
   and without a montage (F7R Q4). That comparison is confounded by view.
2. **Players barely look at the feedback.** The decision record (`docs/decisions/2026-11-18-feedback-sheet.md:9-12`,
   checked) gives a median of 0.9 s after a right answer and about 3 s after a miss. The project responded by
   shortening the text. F7R argues, citing the rock-category studies, that the format matters more than the length.
   V6H reaches the same remedy without the dwell-time data.
3. **The coral tips are written at corallite scale, while about 60% of practice photos are colony views.** F7R counts
   861 colony, 334 close-up and 228 corallite views in play. The median genus has 4 corallite photos. I did not
   reproduce these counts. `data.json` alone lists 39 genera with few views each, and the in-app pool also draws
   on candidate lists (`cand`). F7R measured the pool from inside the running app, so its denominator of 45 genera
   differs from V6H's 34 numbered genera. That does not make either count wrong.
4. **The coral stock is thin, and the reserve is missing for most coral genera.** F7R reports 4 / 25 / 33 practice
   colonies per genus (minimum / median / maximum). Three genera have fewer than 15, and 31 of 45 have no reserved
   observation, so their "honest exam" falls back to any colony not yet shown, then to the least seen
   (`docs/spec/reserve.md:19`, as F7R cites it). This ties
   directly to REE-58, which waits for 20 players with 10 clean reserved exam answers each. Most coral genera
   cannot supply such answers.
5. **Retention is excluded by rule L1.** F7R distinguishes habit mechanics, a product choice Pierre has made, from
   forgetting, which is a fact about learners. It quotes decays after training modules, for example d = 2.94 falling
   to 0.89 after one month in [3]. It proposes two things that do not reintroduce spaced days: a re-check tied to
   the work and an honest label such as "last checked 6 weeks ago". V6H only includes a delayed test, at two to
   four weeks.
6. **The model is large for the population it is tuned on.** One term "cannot be told from no term" with 12 players
   (`docs/LEARNING.md:345-355`, checked), and about 24 players would be needed to see it. F7R's advice is to hold the
   engine still until an external measure exists. V6H does not discuss the engine.
7. **Smaller points:** "Instructor" may be read as survey readiness (F7R's labelled guess); the 80% aim is a pacing
   choice, not a learning finding.

### Only in V6H

1. **"Spot the feature" scores against the genus, not the image.** I checked `proto/spot.js:34-48` and
   `proto/lab.js:154-156`. The accepted answers are `trAll(g)`, the genus's traits plus its some-species traits.
   The tool's own text says a photo "may not show every feature clearly". My script on `data.json` reproduces V6H's
   counts: 8 of 34 numbered genera accept more than one size bin and 6 of 34 more than one wall type. So one
   *Acropora* macro photo marks both "< 2 mm" and "2–8 mm" right.
   Scope matters here. Spot is a Lab prototype listed on the Tools page (`proto/lab.js:70`) and has not graduated
   (`GRADUATED`, `proto/lab.js:91`). Its reach is small, and REE-7 (which Lab prototypes graduate) is the natural
   place to decide its future. V6H's remedy keeps the genus-range question as a separate question and adds a few
   expert-marked images with their own key and a "cannot determine from this view" option. That remedy is a
   condition to set before graduating Spot, not an urgent fix.
2. **Three facts should be separated when a hard case is written:** what the organism was independently identified
   as, what its photo shows, and what label the local protocol allows on that evidence. This is the clearest
   statement in either report of what a benchmark item should record. V6H's example is the colour mimicry within
   *Chromodoris* that Layton et al. report. It carefully avoids calling the ReefID records mislabelled. The point
   bears on the sea-slug species sheets and the fish species exams (REE-27).
3. **Measure explanation separately from accuracy** (Louw et al.): a correct name given for a valid, located reason
   is worth more than a correct name given from familiarity. This is what a think-aloud or an "indicated region"
   would capture.
4. **Teach variation within a genus and discrimination between genera together.** V6H proposes trios: two dissimilar
   members of A and one look-alike member of B. It also suggests occasional species comparisons while asking only
   for the family. It frames both as tests against the current progression, not as changes.
5. **Fish basics uses drawings;** the next step is the same fin question on a real oblique photo, and a small video
   work sample before any video in the app (Pfeiffer et al.).
6. **What travels:** "a decision about an organism in an encounter"; task, species pool, label resolution and
   fallback belong to each organisation.

## 4. Disagreements with concrete consequences

### (a) How central is "the finest justified label"?

V6H builds its plan around it: expert-agreed finest labels, scored deferral, and over-deferral counted as an error
too. F7R ranks the same question sixth and would add "cannot tell" items only at the high end, because the formats
study notes that "none" answers cost beginners early (`docs/FORMATS.md`, row 3b).

The project's own record tilts the question without settling it. Rule L15 makes ideal photos the short-term goal and
parks point drills. Under REE-252, Pierre stated on 2026-11-23 the hypothesis that genus identification "dans
beaucoup de cas" works from a wide photo, while species identification needs the corallites. If he is right,
abstention matters less at genus level on IMR material than V6H's framing implies. It would matter more at species
level, for sea slugs and later fish species.

**What would decide it:** F7R's Q1 audit. Count, by type, the corrections IMR trainers make to new Research
Assistants' labels: wrong genus, coral against non-coral, label too fine, label too coarse, wrong thing under the
point. Also read IMR's label set and its fallback for an unresolvable genus. Neither reviewer saw either. REE-252's
planned split of accuracy by view group in the real answer log gives a partial answer for corals without anyone's
time. Until then, F7R's ordering is the safer use of effort for the IMR genus path. V6H's ordering is plausible for
species-level paths and for an open edition, where nobody corrects the learner.

### (b) Collect more coral photos now, or build the case set first?

F7R calls coral photo depth "the main lever for corals", starting with the three genera under 15 colonies. V6H
advises running a small case set "before… commissioning a much larger collection".

The two positions are closer than they look. F7R's first step is narrow: three genera, then corallite views. V6H
argues against a large collection programme. F7R's Q5 gives the deciding observation from the existing log: accuracy
on never-seen colonies as a function of colonies of that genus already met. If that curve still rises at the end of
a genus's stock, the stock is the limit. My recommendation is to do F7R's targeted top-up and the Q5 analysis, and to
hold back any larger collection effort until the case set exists. Both reports' arguments support that.

### (c) Which first evaluation?

F7R proposes a within-person pre/post/delayed test on IMR survey points. It notes this cannot show that ReefID caused
the gain, but it tells a trainer how good labels are and whether "Learned" means anything. V6H proposes an
equal-time comparison with matched confusion sets counterbalanced between learners, a think-aloud and prespecified
outcomes that can disagree, with individual trajectories rather than an efficacy figure.

These are not rivals. F7R's test is the baseline instrument, and V6H's experiment needs one to test a specific
intervention. V6H's design is more careful about leakage (split by observation or transect) and about scoring
deferral. F7R's is cheaper and answers the readiness question a trainer actually has. Order: F7R's instrument, built
with V6H's item rules, then V6H's experiment if an intervention is worth testing.

Neither design is covered by an existing issue. REE-58 is internal to the app and waits on data most coral genera
cannot provide. REE-320 compares ReefID with an outside organisation's flashcards. REE-289 (Red Team 2) asks for
human-validation designs in general but builds none. Using IMR's own survey images
raises the ROADMAP's declined "asking for ReefCloud images" (`docs/ROADMAP.md:222`, checked). F7R reads that line as
being about asking the platform. Whether IMR's own photos are allowed is Pierre's and IMR's decision, and a rights
question.

### (d) Retention and rule L1

Only F7R challenges L1. Measuring forgetting with a delayed sitting or a log analysis does not touch L1 and can
proceed. Changing what "Learned" displays, or adding a re-check before a labelling block, changes a standing rule of
Pierre's (L1, and the declined "exam over two visits", `docs/ROADMAP.md:234`). It needs his decision, ideally after
the measurement. F7R's suggestion to remove the mix-ups term is also a change to the learning logic. Under L11, its
"effect" question is decided by the logic, the real log and Pierre, not by a reviewer's inference.

### (e) A rule tension F7R does not address

F7R recommends writing "a colony-scale cue under a colony photo". Rule L14 (`docs/rules/learning.md`, checked) says
quiz feedback shows "corallite traits and lecture cues, never growth form as the reason". A colony-scale cue that is
not growth form, such as the axial corallite at a branch tip visible at medium range, is compatible with L14.
"Branching versus massive" is not. V6H's version ("point out the tip if visible, or show a better angle") already
fits the rule. Any work on this needs the line drawn explicitly, with Pierre if a growth-form cue is wanted.

## 5. Established, plausible, open

- **Established at the commit (code read):** the montage depends on view availability. Spot accepts any trait the
  genus can show. "I don't know" counts as a miss. The exam restarts after any miss with no stated limit. The
  feedback dwell times are the project's own measurement. A model term cannot be told from no term at 12 players.
- **Plausible, from literature on other domains:** binding feedback to the image works better than captions where
  categories are confusable. Gains decay over weeks without review. Transfer from clean photos to survey images is
  partial. Both reports say they found no controlled study of a coral or reef-fish quiz trainer.
- **Open, for IMR:** what errors new Research Assistants actually make; IMR's label set and fallback; how long
  separates training from labelling; how much is retained over that interval.
- **Open, for other organisations and an open edition:** the target decision itself (a survey label, a ranked
  shortlist, a field name). Whether a return or re-check mechanism matters more when the app is the whole course
  (F7R §6). Regional species pools and taxa outside the list (V6H's last section). Nothing found for IMR carries
  over without a site's own cases and reviewers.

## 6. What needs checking with real people

Trainers' corrections by type (§4a). Five learners watched for 20 minutes on their own phones, as both reports
propose: where they look after a miss, whether they open "More", whether the open genera feel manageable. Labels and
confidence on fixed survey points before, after and weeks later. How learners and trainers read "Learned" and
"Instructor". Whether a structure can be found on an unlabelled real photo (V6H). For fish species, seeing the
difference against recalling the name (F7R).

## For the synthesis

1. **Build one external criterion test before changing the learning logic further.** Use local survey points or
   segments agreed by two trainers, with confidence ratings, given before, after and weeks later. Use V6H's item
   rules: split items by observation or transect, record the finest justified label, score over- and
   under-deferral. *Established need, design plausible; IMR first, each organisation its own; not covered by
   REE-58 or REE-320; the rights question on IMR images is open.*
2. **Tie feedback and scoring to the image on screen.** Make the montage unconditional, mark the telling feature on
   the main look-alike pairs within rule L14, and give Spot an image key before it graduates. *Code facts
   established, benefit plausible; general; REE-61, REE-7.*
3. **Audit what trainers correct before ranking abstention and non-coral classes.** This decides between the two
   reports' priorities. *Open; IMR-specific; REE-252 is a partial proxy.*
4. **Measure forgetting before deciding anything on L1.** Use a delayed sitting plus a gap analysis of the log; any
   change to "Learned" is Pierre's call. *Plausible; matters more for an open edition.*
5. **Coral stock:** top up the three thinnest genera and run the never-seen-colony learning curve, and hold back any
   large collection. *Plausible; IMR coral path; REE-58 depends on it.*
