# Engine meta-study S4: memory, spacing, and what comes back after a miss (2026-12-04, Fable)

**Status: a study (docs only, part of REE-395).** It changes no code, no sheet tab and no rule, and it decides nothing.
It is sub-study S4 of the plan `2026-12-04-engine-reference-meta-study-plan.md` (PR #1799, not on `main` yet), written
blind to the other team's S4 and to the other Claude sub-studies. Written on 2026-12-04, about 21:10 to 22:00 Manila,
against `origin/main` at `443d193c`, before any survey existed; taken up again on 2026-12-05 about 01:30 Manila to
take in the three surveys, which were on their branches by then (A, the inventory; B, the log, PR #1803; C, comparable
systems, PR #1802). Its first section is the interim note Pierre asked to wait for before deciding on the missed-photo
weight (2026-12-04 21:04, REE-395); it can be read alone.

**Labels (rule W11).** [Pierre, time]: his words of 2026-12-04, quoted from REE-395's description or REE-374's comments.
[rule X]: a standing rule. [code]: read at `443d193c`. [doc]: a document of the repository, whose own figures were not
re-measured here. [survey B], [survey C]: the figures and readings of those two surveys, taken as they give them.
[read: full text / part / abstract / search]: an outside source and how far it was read today.
[memory]: cited from memory, to verify. [inference]: this study's reasoning from the above. [hypothesis]: to be tested.
No player is named (rule D2); P1 and E13 are the labels of the study they come from.

## 0. Interim note: what should come back after a miss, and the × 1.42 weight

**What the weight is.** In a unit's photo draw, a colony (fish: an observation) already shown weighs e^offset of its
photo-memory bucket (`model.js` `photoSet`; `core/elo.js` `MEM`, `memBucket`) [code]. The offset of the bucket "shown,
never answered right" is fitted for the corals, and the fit moved it from easier than a new photo to harder:

| Read on | Offset of "shown, never right" (corals) | Its weight in the draw |
| --- | ---: | ---: |
| 2026-11-03 | −0.44 | × 0.64 |
| 2026-11-08 | +0.43 | × 1.54 |
| 2026-11-15 | +0.35 | × 1.42 |
| 2026-11-25 | +0.38 | × 1.46 |

[doc: docs/reference/lit-photo-memory.md §1 and §4; docs/reviews/2026-11-25-photo-memory-lag-table-2.md "Checks"; today's
served value not re-read.] So × 1.42 is not a number typed in the code. It is a fitted prediction term ("this photo is
harder for a player who has missed it") that the draw reuses as a weight, by a link written when every offset was
negative. When the fit crossed zero, the draw turned from holding a missed photo back to pushing it, and nobody decided
that. The fish and the sea slugs still read the prior, so there the same photo weighs × 0.61 [code: `model.js` `pmem`,
`MEM.PRIOR`]. A photo never seen weighs × 1 to × 2.5, the more the better the player's last 5 answers on the unit [code].
So a missed coral colony outweighs a new one exactly when the player is doing badly on the unit.

**What the log shows** [survey B §7: 6,090 answers of 17 devices, every subject, up to 2026-12-04 20:56]. After a miss,
the same photo came back to the same device 217 times in 1,141 (19.0%); after a right answer, 423 times in 4,949
(8.5%). On its return a missed photo was answered right 58 to 68% of the time, against 81 to 83% for a photo that had
been answered right: well under the aim, so these returns are questions the engine would not choose on purpose. Almost
all came 11 answers or more later (the 10-question window holds), and 54 of the 217 came through the Duel tab by the
survey's text (its table adds 16 in the lag band before), whose photos come from the same draw [code: `quiz.js`
`planDuel` calls `photoSet`]. Another specimen of the same species came
back no more often after a miss than after a right answer (40.2% against 37.9%).

**Recommendation on the weight: cap it now.** In the draw, a colony already shown never weighs more than the weight it
would have with no memory: the factor becomes e^min(0, offset). One line in `photoSet`; no new number (the bound is 1,
"memory changes nothing"); every subject under one rule (nothing changes where the offsets are negative), in the quiz
and the Duel tab alike; the expectation, the scoring, the sheet and the progress are untouched, since they keep the
fitted offset [inference; the builder confirms]. It is the plan's option (a). Three things to know before deciding:

1. **It will be felt, but it will not end the reports.** It removes a push; it adds no hold. In a made-up unit with 10
   new colonies and 5 missed ones equally near the target, for a player with 2 right in the last 5, the missed ones take
   31% of the draws today, 24% with the cap and 16% with the fish's prior [inference: arithmetic on the code's weights,
   not a measure]. And the weight is one of several reasons a missed photo returns more: its unit is also asked more,
   and the Duel tab favours the pair. Survey B's 19.0% is not split by subject, so the weight's own share is unknown;
   the corals (× 1.42) against the fish (× 0.61) is the split that would show it.
2. **It is the smallest of the three channels the players describe.** After a miss the unit comes back (its ability
   falls, so its draw weight rises), the pair comes back (an Again 2 questions later; duels × 3), and the photo comes
   back (this weight). Of 1,141 misses the pair came back after 1,085, 695 of them within 2 answers; the unit after
   1,043; the same photo after 217 [survey B §7]. A photo a device missed twice or more: 86 of 1,212; three times or
   more: 17. So the photo loop is few photos per player, each one memorable; most of what "comes back" is the pair.
3. **It moves the served draw**, so it starts a new policy version in the shadow record (REE-377) and needs the check
   rule L11 asks for a draw change (the 2026-11-19 no-photo-twice fix ran a level-2 check).

Not recommended as an interim: giving every subject the prior (× 0.61) or the "right once" factor (× 0.50), which hold
the photo back more but put a hand-set or a borrowed number where a side effect was; removing missed photos from the
draw, a filter where the draw has only soft factors. Waiting for the synthesis is defensible given point 2; the cap is
recommended because it is safe in direction, costs one line, and ends a behaviour nobody chose, whose returns are
missed again a third of the time or more.

**What should come back after a miss** (the rule this study proposes for the reference document, sections 4 to 9):

1. **The unit, on another specimen.** The published setting nearest to ours brings the missed category back after two
   other trials, with an exemplar drawn at random, not the image that was missed (Mettler & Kellman 2014). The one
   surveyed quiz that leaned hardest on what its learners missed, with one recording per species, did worse than a
   random order [survey C].
2. **Where the specimen's finer taxon is known (its species), another specimen of that taxon first.** This is the level
   the engine lacks, and where the *Heliofungia* case sits: a species that looks unlike most of its genus. Today a miss
   changes nothing at that level (40.2% against 37.9% above).
3. **The pair, once the confusion is confirmed, on fresh specimens, best shown side by side.** Today every mix-up queues
   an Again, and a missed Again queues another.
4. **The same photo last, never pushed.** A repeat of the same photo teaches and proves the least about specimens never
   seen, and a photo the player missed while sure is the most likely to be an exception they will now remember as that
   photo. It stays possible when the unit has nothing else within reach, scored as memory, as today.
5. **Not at all:** a photo this player has reported, until it is reviewed; and a photo that many players miss with the
   same wrong answer goes to the admin's review (REE-194), not back into the player's loop.

Nothing in this list is built or decided. Only the cap is offered as an interim.

## 1. The summary (two minutes)

1. **Today a miss sets off three returns that nothing coordinates and nothing dampens** (section 3): the unit, the pair
   and the photo. None reads why the player missed. All three press hardest on the player who is missing most.
2. **Under a transfer objective, a repeat's worth depends on where it sits in the tree** (section 4). What a player
   holds about a taxon carries to specimens never seen; what they hold about one specimen or one photo carries to
   nothing unseen. The prediction should read both; the value of a question should count only the first.
3. **F3, one memory along the tree: yes for the prediction, no for the value.** The player's side gets one term per
   level of the photo's path, down to the photo, mirroring the pooled difficulty. The levels above the specimen are
   knowledge; the specimen and the photo are memory. This breaks the plan's guess F2, where the knowledge sum stops at
   the node asked: it must run down to the specimen's finest taxon, or an atypical species has nowhere to live.
4. **F4, what comes back: another specimen of the same finest taxon, then the unit, the pair as a contrast, and the same
   photo last** (section 5 for the evidence, section 6 for the rule). With the terms of point 3 and one structural
   discount (a repeat is worth what memory does not explain of its success), the return needs no rule of its own: it
   follows from the value. Two stated exceptions remain (a reported photo; an exam's photos).
5. **A miss by a player who is sure has four possible causes** (section 7): a subtype not learned yet, an odd specimen
   or a poor photo, a wrong label, a slip. Only the first calls for a return. The engine can tell them apart, roughly,
   from what it already logs, without asking for confidence.
6. **Spacing counted in answers follows from the memory term** once it has a short-lived part (section 8). The gaps
   and windows set by hand today (2, 4, 10) become one estimated curve.
7. **The Again should become rarer, easier and comparative** (section 9): triggered by a confirmed confusion, asked on
   two photos side by side, and never chained on a miss. Its evidence is one recent pair of experiments; it is a fork
   for Pierre.
8. **The literature is solid on variety and contrast, thin on confident errors in visual categories** (section 5). No
   source found today tests the hypercorrection effect on perceptual exemplars; what this study says about sure misses
   is inference.
9. **The log can judge most of it** (section 11): survey B's count of what returns after a miss, split further; three
   observational comparisons with players as the unit; and one randomised design that needs a build.
10. **The surveys agree with it where they overlap.** Survey B measured the push on the missed photo (19.0% against
    8.5%), that nothing answers a miss at the species (40.2% against 37.9%), and that the level between the photo and
    the species is empty in the log (3 returns). Survey C found the same two families of systems, and a quiz that did
    worse than random by leaning on what was missed. The loop measure as a document of its own was not found.

## 2. What was read, and how

- **Linear** (2026-12-04, about 21:10 Manila): REE-395's description in full, with its "Comments, summarised" section
  (Pierre's words of 20:54 and 21:04); REE-374's comments of 2026-12-02 to 12-04; the descriptions of REE-83, REE-101,
  REE-136 and REE-194. REE-395's comments were not listed, to stay blind to the other team; no Drive document was
  opened.
- **The plan** on its branch (`claude/ree-395-meta-study-plan`, PR #1799): all of it; sections 3 to 5 are this study's
  frame, and its section 6 entry for S4 the mandate.
- **Docs**: docs/reference/lit-photo-memory.md; docs/reviews/2026-11-25-photo-memory-lag-table-2.md;
  docs/reviews/2026-12-02-question-selection-study-fable.md (§4.4, §6.4 to §6.6, §8.3, §8.5); docs/LEARNING.md "The
  players we design for", "What a question shows", "Known mix-ups", "Comeback after a break", "One contrast queue",
  "Photo memory"; rules L1 to L7; docs/decisions/2026-11-19-no-photo-twice.md and 2026-11-18-feedback-sheet.md.
- **Code** at `443d193c`: `model.js` (`photoSet`, `colonyMem`, `SEENQ`, `drawW`, `reachOf`, `nextTarget`),
  `core/elo.js` (`MEM`, `memBucket`), `quiz.js` (`CONTRAST`, `rematchAdd`, `duelPick`, the Again in `planPhoto`, the
  mix-up montage in `answer`).
- **Outside sources**, public query terms only (rules C2, C7): fifteen searches and five page reads today; section 13
  says how far each source was read.
- **The surveys**, none of which existed at 21:18 Manila when the body was written, read on 2026-12-05 about 01:30 on
  their branches: B (`2026-12-04-engine-meta-b-log.md`, PR #1803) in full; C (`2026-12-04-engine-meta-c-systems.md`,
  PR #1802), its summary and its lines on repeats and misses; A (`2026-12-04-engine-meta-a-inventory.md`, a branch with
  no PR found), its rows on the memory and contrast numbers, which agree with section 3's table. Their figures are
  cited as theirs; sections 0, 3, 5, 6 and 11 were revised with them, and nothing in the argument had to change.
- **Not read**: `2026-12-04-missed-question-loop-measure.md` (not on `main` nor on a pushed branch at 01:25 Manila;
  survey B's section 7 holds that count); the real answer log (this study fits and counts nothing); the other
  sub-studies' files.

## 3. What happens today after a miss

Three channels, each built at a different time for a different reason [code, and REE-374's inventory of 2026-12-04].

| Channel | What a miss does | What limits it | Numbers, and their class today (plan §4) |
| --- | --- | --- | --- |
| **The unit** | Its ability falls, so its draw weight rises (`drawW`), times its reach (`reachOf`) | Asked in the last 4 questions: × 0.1; never twice in a row | 4 and 0.1: legacy |
| **The pair** | Every mix-up queues "Again: A or B?", a missed Again included (`rematchAdd`); the Duel tab and slipped duels weigh the player's own mix-ups × 3 (`duelPick`); the unit wrongly given returns as a trap | The Again comes 2 questions later, up to 3 pairs wait, and only within reach (`reachPick`) | 2, 3, 0.1, × 3, × 2: legacy |
| **The specimen** | Its colony moves to "shown, never right" and weighs e^offset, whatever view was shown (`colonyMem`) | A colony shown in the session's last 10 questions waits while the unit has another (`SEENQ`, in memory only); the unit's last 2 colonies weigh × 0.15 | The offset: estimated, but used as a weight by a legacy link; 10, 2, 0.15: legacy; the never-seen bonus 1 + 1.5 × (share right in the last 5): legacy |

Four observations.

- **The Again already shows another specimen.** Its photo comes from the ordinary draw on one unit of the pair, and the
  colony just missed is inside the 10-question window [code]. So the "same photo" of the players' reports comes later,
  through the specimen channel, or after the page is reloaded, since the window is not kept.
- **The specimen channel prices the photo as new.** The targeting reads a photo's difficulty without the player's
  memory of it (the `memT` arm is off) [code]. A specimen this player has missed twice is aimed at as if they had
  never met it, and its weight says "more".
- **No channel reads the cause.** REE-374's inventory: no species term in the coral difficulty, no memory per species,
  no confidence, and a report changes nothing in the draw.
- **The three add up on the same player.** For two players who were missing often, the Again was 24% and 30% of
  answers, predicted 0.72 and 0.68, right 0.54 and 0.58, on a 2-choice question [doc: the selection study §4.4]. That
  is close to chance: for them the Again re-tests a difference the 3 seconds of feedback did not teach (the median
  stay on the sheet after a miss: docs/decisions/2026-11-18-feedback-sheet.md) [inference].

**What returns after a miss, measured** [survey B §7; per device, every subject, 1,141 misses and 4,949 right answers]:

| What came back | After a miss | After a right answer | Right on return, after a miss |
| --- | ---: | ---: | --- |
| The same photo | 19.0% | 8.5% | 58 to 68% (81 to 83% after a right answer) |
| Another photo of the same specimen | 3 times | 13 times | too few |
| Another specimen of the same species | 40.2% | 37.9% | 69 to 78% |
| The unit | 91.4% | 85.1% | 64 to 80% |
| The pair of the mix-up | 95.1% | not applicable | 77% within 2 answers (695 returns), 56% at 6 to 10 (50 returns) |

- **The push sits at the photo and the pair, and is absent at the species.** A miss more than doubles the return of
  the same photo, and changes nothing one level up, where the other specimens of the same species are. This is the
  reverse of what section 6 argues for.
- **The returned photo is answered under the aim.** 58 to 68% is well under the aim of 75 to 85%, and the engine's own
  expectation on such a photo says so (62.8% in the lag table below). It serves the photo all the same, because the
  targeting reads it as new and the weight favours it.
- **The level between the photo and the species has no data**: another photo of a missed specimen came back 3 times.
  Whatever the model holds for an observation apart from its photo cannot be estimated from this log.
- **The Again is 15% of coral answers and 11% of fish answers** (1,002 of 6,576; 384 of 3,621) [survey B §6], and on
  average it is answered as predicted (+1.6 and −0.4 points). The chain is a matter of the players under the aim, not
  of the average.

What the earlier measures add [doc: the lag table of 2026-11-25, corals, 12 players, read-only]:

- A photo shown and never answered right, met again: 75.9% right against 62.8% expected (65.7 answers, 9 players). New
  photos: 81.4% against 74.9%. So such a photo is harder than a new one for that player, but less than the offset says.
- Met again within ten minutes: 93.1% right (14.5 answers, 8 players, too few to read). <!-- effort-ok: a lag band -->
- After two or more misses on it: at expectation (8.2 answers).
- A recent answer on the same unit brings no measurable boost on a new photo (+0.5 points, −4.0 to +5.1, 9 players).
  What a recent exposure leaves is bound to the photo, not to the unit, at the size that test can see.

## 4. The frame: knowledge above the specimen, memory at and below it

**Notation** (plan §5.2). A photo x hangs from its observation o, which hangs from τ(o), the finest taxon its
identification supports; path⁺(x) is path(τ(o)), then o, then x. A question asks node a, an ancestor of o.

**Where this study breaks the notation.** The plan writes the player's side as Σ over path(a) of δ_p(n), plus one
memory term m_p(x), and guesses (F2) that the knowledge sum stops at the node asked. This study needs the player's
side to run along the whole of path⁺(x), as the pooled difficulty does:

    η = Σ_{n ∈ path(a)} δ_p(n)                 what p knows down to the node asked            [S2]
      + Σ_{n ∈ path(τ(o)) below a} δ_p(n)      what p knows of this finer taxon, as an a      [S2, S3; new here]
      + μ_p(o) + μ_p(x)                        what p remembers of this specimen, this photo  [this study]
      − Σ_{n ∈ path⁺(x)} β_n − κ_p + φ_f       as in the plan

The plan's m_p(x) is the second and third lines together. They are split because they differ in the one way that
matters for the objective:

- **δ_p(n), for a taxon n, is knowledge.** Specimens never seen sit under n, so a gain there is a gain in V_p (plan
  §3.1). This holds for a species under the genus asked: knowing that this species is a member of the genus, although
  it looks unlike the others, carries to every other individual of the species.
- **μ_p(o) and μ_p(x) are memory.** No unseen specimen sits under an observation already shown. A gain there raises
  the chance of a right answer on that specimen and is worth nothing in V_p. The plan says it in one sentence:
  "recognising a photo already shown is no part of it."

**The memory terms' form** (the form docs/reference/lit-photo-memory.md §4 recommended and Pierre chose for later,
Q317, 2026-11-09, moved to the observation and stated in two clocks):

    μ_p(o) = s(history of p with o)  +  h · D(answers since o was last shown, time since)

- s is lasting and depends on the outcomes: a miss is evidence that this specimen is hard for this player (negative
  here, since positive η helps), a right answer the reverse. This is today's bucket, at the level `colonyMem` already
  uses in the draw.
- h · D is short-lived and does not depend on the outcome: the answer was shown after a miss too. D falls with what
  came since.
- Whether the photo needs a term of its own beside its observation is S3's (F6, REE-257). The log cannot tell the two
  apart (3 returns of another photo of a missed specimen; most coral observations have one or two photos in play
  [survey B §4, §7]), so one term at the observation is the form it can carry, which is today's draw.
- The species term has more to stand on: the species of the photos shown is known for 58% of coral answers and every
  fish answer, 44 coral species have 30 answers or more, and another specimen of the same species returned 459 times
  after a miss [survey B §3, §7]. That is enough to pool a species' difficulty for those corals; a player's own term at
  a species will stay near 0 for most players and species, which is the two-level fallback.

**The surprise does the routing** (plan §5.2, "one answer, one surprise", shared by how uncertain each part is). A
player with a settled ability on the genus misses a specimen of an unusual species. The genus term is well known and
takes little; the species term and the specimen term are unknown and take most. So the genus bar does not collapse
for one odd species, and the model now holds "this player misses this species" at a node that has other specimens
[hypothesis; it needs S2's update rule on the player's side].

**The value counts taxa only, less what memory explains** [hypothesis]. For a candidate question q on photo x:

    U_p(q) = λ(q) · Σ_{n ∈ path(τ(o))} (expected gain at δ_p(n)) · (weight of the unseen specimens under n)   [S1, S7]
    λ(q)   = min(1, P(q right, x taken as new) / P(q right, with μ_p))

- λ is the discount the progress already applies to a right answer on a remembered photo (`core/ability.js`
  `pgMemW`: "the chance the player had on the same photos new over the chance they had with their memory, at most
  1") [code; docs/LEARNING.md "Photo memory"]. This study proposes the same ratio for what a repeat teaches, on the
  retrieval-effort argument: an answer produced from the memory of the photo does not exercise what the player knows of
  the taxon (Pyc & Rawson 2009 [memory]). It is structural: no number of its own.
- The cap at 1 is the interim's cap. A specimen the player has missed is never worth more than a new one because it
  was missed.
- Right after a specimen is shown, h · D is large, λ is small, and the repeat is worth little. As answers pass, D
  falls and λ returns toward 1. Spacing follows (section 8).

**The plan's fork F3** (one memory along the tree): agreed as one additive form for the prediction, with the caution
above. The two ends are not two amounts of the same thing for the objective. Treating them as one scale in the value
would pay the engine for making players memorise photos.

## 5. What the literature says, form by form

Read depth is in section 13. "Supports" means the direction, not the size in our setting.

**The same photo again.**

- For facts, the missed item returns soon, after a short enforced delay, and this beats fixed schedules (Mettler,
  Massey & Kellman 2016: country names on a map; the delay exists "to make sure the answer given in feedback does not
  still reside in working memory") [read: part]. Leitner boxes and FSRS's lapse do the same [doc: lit-photo-memory].
  The item is there the thing to learn. Our thing to learn is the taxon.
- For visual categories, the same group's study brings back the missed **category** after two other trials, with one
  of its eight training images drawn at random (Mettler & Kellman 2014, butterfly genera) [read: part, through a page
  summary]. Familiar images had no reliable advantage over new ones at the post-test.
- Survey C sorts the systems it read the same way: those that teach items (Anki, Duolingo, the Masaryk geography
  practice) bring back the item; those that teach visual categories (Kellman's butterfly and dermatology modules)
  bring back the category with another image, and the dermatology modules were built so that an image was rarely seen
  twice [survey C].
- **Leaning on the missed items can lose to a random order.** A birdsong quiz with one recording per species asked the
  weak species more often and sooner; its learners scored lower than with a random order at every test and liked it
  less (Ogawa et al. 2023, 66 students) [survey C]. One recording per species is the case where the item and the taxon
  are the same thing, and the nearest published picture of a quiz that keeps returning the same missed stimulus.
- Old-item advantage fades faster than category knowledge (Homa et al. 1981; Hintzman & Ludlam 1980) [doc].
- **Exceptions are what people remember as items.** Items that break a category's rule are recognised better than
  items that follow it (Palmeri & Nosofsky 1995; Sakamoto & Love 2004), though later work disputes how special they
  are [read: search]. So the specimen a sure player missed is the one a second showing is most likely to find
  remembered as "the trick one", which proves and teaches least about its species [inference].

**Another specimen.**

- A broad range of training examples beat focused training on small sets for classifying new rocks (Nosofsky,
  Sanders, Zhu & McDaniel 2019) [read: abstract]. Variety and repetition both helped learning bird families, and
  learners' own judgements noticed the repetition, not the variety (Wahlheim, Finn & Jacoby 2012) [read: search, through
  a citing paper]. The players' sense of what helps them is not a guide here.
- More variable input slows early learning and gives performance that generalises better (Raviv, Lupyan & Green 2022,
  a review) [read: search]. The caution for beginners: training only on unambiguous cases gave better mammogram
  classification than a representative range, except on test cases far from the training ones (Hornsby & Love 2014)
  [read: abstract]. So "another specimen" for a beginner means another **typical** one first. A missed specimen is,
  by how it was selected, less likely to be typical.
- docs/LEARNING.md "The players we design for", aim 3, already says it: "Seeing a photo again is acceptable for a
  beginner; what counts is that what they learn holds on photos they have never seen."

**A specimen of the same subtype.**

- When categories are dispersed (rock classes made of unlike subtypes), learning the subtypes with the class beat
  learning the class alone; when categories are compact, the reverse (Nosofsky et al. 2017) [read: abstract]. A later
  study found subtype training worse or equal for answering at the broad level, depending on whether look-alike
  subtypes fall in the same class (Miyatsu, Nosofsky & McDaniel 2020) [read: abstract]. Mixed, and it turns on the
  very case of the report: a species that looks like another genus.

**The pair, side by side.**

- Mixing categories beats blocking them for telling visual categories apart, more when they look alike (Brunmair &
  Richter 2019) [doc]; the gain comes from the contrast between categories, not from the time between them, and showing
  two categories together does as well as alternating them (Kang & Pashler 2012) [read: search]. Contrast between
  categories helps look-alikes; comparison within a category helps unlike ones (Carvalho & Goldstone 2014) [read:
  abstract].
- **Comparisons triggered by the learner's own confusions** (Jacoby, Massey & Kellman 2024, faces, two experiments of
  38 and 30 per group) [read: part, through a page summary]: when the same two categories had been confused twice,
  the next trial on either showed one image of each, side by side, with "Which is X?". Learners reached mastery in 15%
  and 22% fewer trials than without comparisons or with comparisons not tied to their errors; accuracy on new images
  was higher at the immediate test of one experiment, and no different after a delay. This is the Again's nearest
  published relative, with three differences: it waits for a second confusion, it shows both images, and it adds to a
  schedule that already spaces by category.

**Errors made with confidence.**

- Errors held with high confidence are corrected more often after feedback (Butterfield & Metcalfe 2001) [plan's lead,
  not re-read]. The effect holds a week later, but fewer errors stay corrected, and when the right answer is forgotten
  the high-confidence errors are the ones that come back (Butler, Fazio & Marsh 2011) [read: abstract]. The authors'
  reading: one round of feedback does not fix a firm belief for long. Wrong answers help learning when feedback
  follows (Metcalfe 2017, a review) [read: search].
- **No source found today tests this on perceptual categories or on exceptions.** The studies use general-knowledge
  facts, where the confident error is simply false. Our sure player holds a belief that is true of most specimens
  ("this look is genus B") and meets an exception. What must be learned is a boundary, and the test of it is another
  specimen of that subtype. This is this study's inference, and the weakest part of its footing.

**The feedback.**

- Feature descriptions under a rock image did not improve learning over the image and its name; the same descriptions
  tied to the parts of the image did (Miyatsu et al. 2019), and later studies did not always find it again (Meagher et
  al. 2022; Kang, Ha & Lee 2023) [read: search]. Explanations shown on the image helped in machine-teaching studies
  (Mac Aodha et al. 2018) [plan's lead, not re-read].

**When more of the same stops helping.**

- A learner who has not got three right in a row within ten tries on a skill is "wheel-spinning", and more of the
  same practice is not what they need (Beck & Gong 2013) [read: search]. In a queueing model of the Leitner system,
  outcomes fall sharply once new items arrive faster than reviews can absorb them (Reddy et al. 2016) [read:
  abstract]: a backlog of missed items crowds out the rest. Both thresholds are their authors'; the idea is what is
  kept.
- Every system survey C read caps its insistence somewhere, each with a number its authors set: Anki suspends a card
  missed 8 times, ALEKS stops after 5 misses in a row and offers another item [survey C]. Ours has no such cap on a
  photo or a pair.

## 6. The rule for a return (the plan's fork F4)

**F4's guess is right in direction and incomplete.** "Another specimen of the same finest node teaches and tests more
than the same photo": yes, on section 5's evidence. Two additions. The finest node matters only if the player's side
has a term there (section 4). And the pair is not a fifth option beside the other four: it is a choice of alternatives
and of format laid over any of them (S5).

**The return as a consequence, not a mechanism.** With section 4's terms, after a miss on specimen o asked at node a:

1. The surprise lowers δ_p at the finer taxa of o and μ_p(o), and little at a if a was well known.
2. Other specimens under the same finest taxon now have a low and uncertain prediction: where a gain is likely, their
   value is high. They come back first, **if they are within reach of the aim**, as every question must be (REE-374,
   decided; docs/decisions/2026-12-02-within-reach.md).
3. If that taxon has no other specimen, or none within reach, the value moves up one node: other specimens of the unit.
   This is today's unit return, without the push on the photo.
4. The alternatives that contain the unit wrongly given gain value through κ_p (S5): the contrast.
5. The specimen itself keeps only its discounted value λ, and is priced with μ_p(o), so the selection sees it as hard
   for this player and leaves it out of the band until the player's level has risen.

Nothing in 1 to 5 is a rule about misses. Today's three channels become one value, which is what lets them stop adding
up. Against survey B's table (section 3), the change is plain: the return moves from the photo (19.0% against 8.5%
today) to the species (40.2% against 37.9% today), and the photo's own return is no longer pushed. Rule S1 holds by
construction: the same sum on any tree, and an observation identified no finer than its unit (42% of coral answers
[survey B §3]) falls back to steps 3 to 5.

**Two stated exceptions** (declared, plan §4, Pierre's to make):

- **A photo the player has reported does not come back to them until the report is handled.** Today a report changes
  nothing in the draw [REE-374's inventory]. The player may be right (REE-194 lists photos resting on one identifier),
  and being marked wrong again on a photo one has just contested costs more trust than any question is worth
  [hypothesis].
- **The exam shows photos never shown** (rule L9), whatever the value says: S6's.

**What F4 does not settle.** Which other specimen: the nearest in look to the one missed, or a typical one of the
subtype? Section 5 points to typical first for a beginner. It needs a notion of typical, which is S3's.

## 7. A miss by a player who is sure

[Pierre, 2026-12-04 18:35]: «c'est d'autant plus embêtant quand les gens sont persuadés d'avoir raison […] une espèce
peut avoir des caractéristiques qui sont un peu différentes du reste du genre».

A sure miss has four possible causes, and the right response differs for each [hypothesis].

| Cause | What is true | What should follow |
| --- | --- | --- |
| **A subtype not learned** | The player's idea of the unit leaves out this species or form; other specimens of it exist | Section 6, steps 2 to 4; a feedback that shows it beside a typical specimen of the same unit |
| **An odd specimen, or a poor photo** | Nothing general to learn; only this photo | No return. The pooled difficulty of the specimen takes it (β_o); S3's F9 |
| **A wrong label, or a photo nobody can identify** | The player is right, or no one can be | No return; the admin's review (REE-194). Aim 2 of docs/LEARNING.md "The players we design for" already calls a photo "that strong players miss as often as anyone" noise |
| **A slip** | The player was not sure | Nothing special |

**What the engine can compute to tell them apart**, all from fields it logs already (the seconds are on 9,740 of the
10,365 rows; confidence is not logged, and no surveyed system tells a confident error from a hesitant one [survey B
§5, §9; survey C]), none asking the player anything:

- **The model was sure too**: the prediction before the answer was high. This is the surprise, already computed.
- **The answer was fast** for this player and this photo (docs/LEARNING.md "Response time"). Faster decisions go with
  higher confidence in perceptual tasks (Kiani, Corthell & Shadlen 2014) [read: search]; that a fast wrong answer is a
  confident one is a hypothesis.
- **The same wrong answer comes again** on that specimen or that species: not a slip.
- **Other players give the same wrong answer on that specimen**, strong ones included: the specimen or its label, not
  this player (REE-194's eleven photos are the first list of this kind).
- **The player misses several specimens of one species and not the unit's others**: the subtype.
- **The player reported the photo.**

These are evidence for a mixture, not a classifier with thresholds: each shifts how the surprise is shared between the
species term, the specimen term and the pooled difficulty, which already follows from "shared by how uncertain each
is" once those terms exist [hypothesis; S2, S3].

**Asking for confidence** is the alternative: a tap ("sure / not sure") on some answers, as the one-tap questions of
`core/pulse.js` do. It is the direct measure, and it would let the hypercorrection question be tested on our own log.
It costs a tap, changes what answering feels like, and is a player-facing choice: a fork for Pierre (section 12).

## 8. Spacing, the memory term's clock, and mixing

- **Count the short gap in answers.** The sources that enforce a delay after a miss count it in trials (one in Mettler
  et al. 2016, two in Mettler & Kellman 2014 and in Pavlik & Anderson 2008 as they cite it) [read: part]. Rule L1's
  aim (learn in hours, no daily schedule) is untouched by a gap of a few questions, and the session window of
  2026-11-19 already is one (Q426).
- **Time stays in the expectation only**, as rule L1's second exception allows: "it never decays progress, mastery or
  ability, and never delays or gates a question." A selection that reads the full prediction would let the time since a
  photo was shown move which question is served. This study reads that as within the rule's aim when the effect is to
  space a repeat inside a session, and outside it if it ever scheduled anything by days. Pierre's words of 21:04 allow
  the rule to be reopened; this study does not need it to be.
- **The gaps set by hand become one curve.** The Again's 2, the unit's last 4, the window's 10 and the last 2 colonies
  are four guesses at D. With the short-lived term h · D in the prediction and λ in the value, a just-shown specimen is
  worth little and returns when D has fallen. D is estimated on pooled answers; until they can carry it (the lag table
  could not, twice), its shape is borrowed from the published fit nearest to ours (docs/reference/lit-photo-memory.md
  §2.1, Pelánek 2015) with one fitted weight, as Q317 decided.
- **A borrowed shape is not in the plan's three classes.** It is neither structural, nor estimated on our answers, nor
  a choice about the game. This study files it as the prior of an estimated quantity, named with its source, and asks
  the synthesis to say whether section 4 of the plan admits that (the comeback's FSRS constants are the same kind).
- **At the unit, no short-lived term until the log shows one.** The lag table's control found none on new photos
  (section 3). Holding a unit back after it was asked is then a matter of variety, which is S1's and S7's, not of
  memory.
- **Keeping the gap across a reload** needs a "last shown at answer n" per observation in the synced progress. That is
  a data format other code will follow, so Pierre's at build time (AGENTS.md "Working mode"); not asked now.
- **Mixing, not grouping.** Nothing read argues for blocks of one unit (section 5). The one place where grouping has
  support is within a dispersed unit: its typical and its unusual specimens seen together.

## 9. The feedback, the Again and its queue

**What the feedback after a miss must show**, in the order of the evidence:

1. The right answer, at once. Without it an error teaches nothing (section 5). Built.
2. The photo missed beside a photo of the unit wrongly given, in the same view. Built (the montage in `quiz.js`
   `answer`), and it is the between-category contrast the literature supports for look-alikes.
3. **For an unusual specimen, the photo missed beside a typical specimen of its own unit**, with the species named.
   Not built. The first montage says "these two differ"; the second says "these two are the same genus", which is the
   thing the sure player does not believe [hypothesis; it needs S3's typical specimen and the species on the
   observation].
4. One line on the part of the image that decides, placed on the image where that is possible. A caption under the
   image is the form the first rock study found no gain from (section 5). The sheet's one decisive line (rule C3) is
   such a caption; this study has no measure of whether ours is read.
5. A report within one tap, since the player may be right. Built (docs/decisions/2026-11-20-report-link-in-view.md).

Players stay about 3 seconds on the sheet after a miss. Whatever must be learned beyond a glance has to come as the
next question on it, which is the argument for the return being a comparison.

**The Again.** Its principle stands on evidence: a confusion calls for a contrast of the pair, soon, on fresh
specimens. Three of its properties do not:

- **It fires at every mix-up.** The published version waits for the same pair to be confused twice. The engine has a
  better trigger than a count: the player's own score on the pair above everyone's (`core.js` `confGap`), which is S5's
  κ_p. The measure of 2026-11-20 found that this term over-predicts the difficulty where it acts (players right 0.803
  against 0.696 expected, 834 answers, 11 players: docs/LEARNING.md "Known mix-ups"): on average a mix-up is repaired
  faster than the engine assumes, so a single one is weak evidence of a confusion.
- **It names two units over one photo.** The player must recall the unit that is not shown. The published version
  shows one photo of each and asks "Which is A?", which the fish already have with four tiles (Find the X). A
  two-photo Again is a format, so S5's to write and Pierre's to choose.
- **A missed Again queues another.** For the players who miss most, this makes a chain at near-chance success
  (section 3). Under section 6 the pair's value falls with each exposure that did not help and it leaves the band; it
  returns when the level has risen or in an easier format. Section 8.3 of the selection study offered the ungraded
  side-by-side for a pair that has waited; this study agrees and would make the comparison the Again itself.

The queue (3 pairs, oldest first, 2 questions apart) and the duel's chance and weights (0.1, × 3, × 2) are legacy
numbers. In a selection by value they are candidates priced at each question, and the numbers go (S7).

**When more of the same stops helping.** No counter of failures is proposed. The stop is the selection's own: a
question predicted well under the aim with the player's own terms is not served (REE-374), whether the node is a unit,
a species or a pair. What changes is that the species and the specimen have terms to be predicted with. What brings the
node back is the player's level rising, or a more generous format: the format lever of the selection study's piece E.

## 10. Pierre's precisions and the standing rules, where this part touches them

- **«la variable […] c'est la photo»** [Pierre, 19:37] and **«l'observation est un niveau à part entière, tout comme
  la photo»** [Pierre, 20:54]. Agreed, and this study leans on the second: memory lives at the observation first. It
  adds that the level just above (the species or subtype) is the one a return needs most.
- **Fun and engagement in the objective** [Pierre, 19:37]. The two reports of 18:35 are an engagement signal about
  repeats. This study assumes S1 supplies a session term; it adds only that the costliest question for that term is one
  built to be missed again, since sessions end on a miss about twice as often as an answer is a miss (37% of 54
  sessions against a miss rate of about 19%: a lead, not an estimate) [survey B §8].
- **«moi j'ai jamais été fan d'un poids en dur comme ça»** [Pierre, 21:04]. The weight is fitted, not typed (section
  0). What is hand-made is the link that turns a prediction term into a draw weight. Section 4 replaces the link, which
  is closer to his point than replacing the number.
- **Rule L1**: kept as written (section 8). **Rule L2** (a wrong answer counts against both units): untouched; the
  false alarm is S5's. **Rule L3** (30% of a held unit's questions explore a colony never seen): a hand-set share that
  the value of a new specimen replaces; S7's to carry.
- **The Again within reach, decided 2026-12-02** (REE-374's comment of that day, item 4): kept. Section 9 goes further
  on when and how it is asked, which is not decided.
- **Aim 3 of the guiding aims** ("Seeing a photo again is acceptable for a beginner"): kept. This study narrows it:
  acceptable for a photo the beginner got right or met once, least useful for one they have missed.

## 11. What it assumes, its numbers, the open issues, the log, and what stays a hypothesis

### What it assumes of the other sub-studies

- **S1**: the value of a question is its expected gain on specimens never seen, with a session term for what a
  question does to the rest of the session. If S1 gives fun a term of its own, a repeat needs a measured cost there.
- **S2**: the player's side has a term at every taxon of the photo's path, below the node asked included, with its
  uncertainty, and the surprise is shared by uncertainty on the player's side too. If S2 chooses the sequential tree
  (F1), the split "knowledge above the specimen, memory below" still holds; the sum becomes a product of steps.
- **S3**: an observation carries its finest taxon; what "the same specimen" is (REE-257) and whether a photo needs a
  term beside its observation (F6); a computable "typical" and "atypical"; a poor photo told from an odd specimen (F9).
- **S5**: the two-photo comparison as a format with its own offset; κ_p as the trigger of a contrast.
- **S6**: the exam's photos; reach at any node.
- **S7**: the selection reads the full prediction, memory included, and can select by value (F7). Under a pure target
  on the chance of success, section 6's steps 2 to 5 still hold through the pricing, but λ has nowhere to act and the
  repeat needs a discount stated as a rule.

### The numbers of this part, by class (plan §4)

| Number today | Where | Class today | Becomes |
| --- | --- | --- | --- |
| The bucket offsets | `core/elo.js` `MEM`; the sheet's fit | Estimated (corals); the prior elsewhere | Estimated: s in μ_p(o), shrunk toward 0 (REE-393) |
| The prior 0 / −0.5 / −0.5 / −1.5 and its weight 10 | `MEM.PRIOR`, `MEM.N` | Legacy | Gone: REE-393's shrinkage toward the structural 0 |
| Weight of a seen colony = e^offset | `model.js` `photoSet` | Legacy link | Gone: λ, structural. Interim: e^min(0, offset) |
| Never-seen bonus 1 + 1.5 × share right in the last 5 | `photoSet` | Legacy | Gone: the value of a new specimen |
| Window of 10 questions; last 2 colonies × 0.15 | `SEENQ`; `s.ro` | Legacy | Gone: h · D. Until D is estimated, a declared floor (Q426) |
| Again 2 questions later; 3 pairs; duel chance 0.1; × 3, × 2 | `quiz.js` `CONTRAST`, `duelPick` | Legacy | Gone: candidates priced by value (S7) |
| Unit asked in the last 4: × 0.1 | `model.js` `weight` | Legacy | Not a memory number: variety (S1, S7) |
| h and the shape D | none | none | Estimated, with a borrowed prior shape (section 8; the class to be ruled on) |
| The comeback's curve and stabilities | `model.js` `FSRS` | Borrowed | The same question as D; S2 and S6 |
| A reported photo is held for its reporter | none | none | Declared (Pierre) |

### What each open issue of this part becomes

- **REE-101** (the lag table): the estimation of D. Its own finding is that today's draw makes few short repeats, and
  section 6 makes fewer. So the same-photo lag matters less than it did, and the table is worth running again only
  after a draw change that produces short repeats, which was its recommendation (b). The lag question that gains
  weight is at the species and the pair.
- **REE-83** (does the quiz press one pair too long): no longer a question about one mechanism. Survey B's count is
  its first answer (the pair came back after 95.1% of misses, 695 times within 2 answers); what is left is the
  per-player split and the Again's learning curve, below.
- **REE-136** (more duels when several units are shaky): moot as a rate. How often a contrast is asked follows from its
  value; the issue's own note is that the rate tied to shaky genera was tried with no gain.
- **REE-374, REE-377**: section 6 is an argument for selector B's property of pricing offers with photo memory, and for
  the shadow record to keep, per offer, whether its specimen was new, shown, or missed.
- **REE-194** (photos other players also miss): from a one-off list to a standing output of the pooled model, the
  "wrong label or nobody can tell" row of section 7.
- **REE-257, REE-252**: they define the specimen that memory attaches to and its other photos; S3's.
- **REE-55, REE-393** (the memory offsets per subject, without hand-set numbers): unchanged in substance. One note
  for them: once fitted per subject, the fish's and sea slugs' "shown, never right" offset can cross zero as the
  corals' did; the interim cap makes that harmless in the draw.

### How the real log could judge it (rules L11, L12; players as the unit)

Every reading below is read-only and declared before it is run. A paired sign-flip test needs 6 players with both sides
(2 / 2⁶ is the first two-sided level under 5%); that count is the gate named below, as in the lag-table study.

1. **The loop measure, split further** (counts, no gate). Survey B's section 7 has the first cut: what came back after
   a miss, by lag, over every subject and device. Three splits it does not give are the ones this study needs: by
   subject (the corals at × 1.42 against the fish at × 0.61 is the nearest thing to a measure of the weight's own
   effect, with the fish's larger pools as the caveat); by device (is the 19.0% a few players' or everyone's?); and by
   the section 7 signs (prediction high, answer fast, same wrong answer). Its script is in
   `tools/studies/ree395/survey-b/` on that PR.
2. **Does the specimen that returned matter?** After a miss on a unit, take the player's next answer on a specimen of
   it never seen. Compare by whether the unit's question in between showed the missed specimen again or a new one.
   Observational: the draw chose, so it is read with the prediction as the baseline (right minus expected). Gate: 6
   players with both kinds. Survey B says the two sides exist in number (217 returns of the same photo, 459 of another
   specimen of the same species), and that the third side, another photo of the same specimen, does not (3).
3. **The Again's learning curve.** Success on an Again by how many Agains the player has already had on that pair; and
   success on the next ordinary question that offers both units, after a right Again against after a missed one. If
   the curve is flat for the players under the aim, the chain teaches nothing. Gate: 6 players with three or more
   Agains on one pair.
4. **The sure miss.** Among misses predicted above the aim and answered fast, how often the same wrong answer is given
   at the next meeting with that specimen or species, against the other misses. Gate: 6 players with both.
5. **The interim cap, if taken**: the share of answers on "shown, never right" colonies and their right minus
   expected, per player, before and after, under the new policy version of the shadow record. Descriptive.
6. **The randomised design** (a build, so not now; rule L11's level is the integrator's to set): for each player and
   unit, the form of the return after a miss drawn at random among the same specimen, a new one, and the two-photo
   comparison; the outcome is the next answer on a specimen never seen. It is the only reading that separates the forms
   from the draw's choices.

### What stays a hypothesis

- That the hypercorrection findings carry from facts to visual categories and to exceptions (section 5).
- That a fast wrong answer is a confident one, and that the section 7 signs separate the four causes well enough.
- That λ, the progress's memory discount, is the right discount for what a repeat teaches.
- That sharing the surprise by uncertainty routes an unusual species' miss to its own term in practice, with the few
  answers a species gets.
- That a two-photo comparison helps our beginners as it helped students on faces, and that a second montage (the
  missed specimen beside a typical one of its unit) is read in 3 seconds.
- That subtype-level returns help in a domain where the look-alike subtype belongs to another genus: the two rock
  studies disagree on exactly that.
- Every share in section 0's illustration, and how much of the measured 19.0% the weight itself explains.

## 12. Questions and forks for Pierre

None blocks the other sub-studies. The first is the one he asked to wait for; the others are for the synthesis.

1. **The missed-photo weight, now.**
   - (a) Cap it: a colony already shown never weighs more than with no memory (section 0).
   - (b) Go further at once: the prior for every subject (× 0.61), or the "right once" factor (× 0.50).
   - (c) Leave it until the synthesis.
   - **Recommended: (a).** It ends an undecided push with no new number. Expect a small effect.
2. **What comes back after a miss (F4).**
   - (a) Another specimen of the same finest taxon, then the unit, the pair as a contrast, the same photo last and
     never pushed (section 6).
   - (b) The same photo sooner, as a decision: the item is drilled until it is right, as fact-learning systems do.
   - (c) No targeted return: a miss only updates the estimates.
   - **Recommended: (a).** (b) is what the corals do today by accident; the evidence for it is from facts.
3. **A reported photo is held for the player who reported it, until the report is handled.** Yes or no.
   **Recommended: yes.** It is the one return that can be wrong for the player whatever the cause.
4. **Telling a sure miss from the others.**
   - (a) Infer it from what is logged (section 7).
   - (b) Ask, with a tap, on some answers.
   - (c) Both: (a) as the rule, (b) for a limited time to test (a).
   - **Recommended: (a) for the reference document; (c) only if the split of section 11, point 1 shows the signs
     disagree.**
5. **The Again** (for S5 and S7 to carry, then the synthesis).
   - (a) As today, within reach.
   - (b) Asked on a confirmed confusion, as two photos side by side, and a missed one does not queue another
     (section 9).
   - **Recommended: (b), behind the measure of section 11, point 3.**
6. **The feedback for an unusual specimen**: its photo beside a typical specimen of its own unit, with the species
   named (section 9). It needs content (a typical specimen per unit, the species on the observation) and is S3's to
   size. **Recommended: yes in principle; cost to come from S3.**

## 13. References, and how far each was read today

"Part" means the relevant sections of the full text; "page summary" means the full text was reached and read through
a summarising tool, so quoted figures should be checked at the source before they are relied on.

- Beck, J. E., & Gong, Y. (2013). Wheel-spinning: students who fail to master a skill. *AIED 2013*, LNCS 7926,
  431-440. [search; the definition through later papers]
- Butler, A. C., Fazio, L. K., & Marsh, E. J. (2011). The hypercorrection effect persists over a week, but
  high-confidence errors return. *Psychonomic Bulletin & Review* 18(6), 1238-1244.
  https://pubmed.ncbi.nlm.nih.gov/21989771/ [abstract]
- Carvalho, P. F., & Goldstone, R. L. (2014). Putting category learning in order: category structure and temporal
  arrangement affect the benefit of interleaved over blocked study. *Memory & Cognition* 42, 481-495. [abstract]
- Hornsby, A. N., & Love, B. C. (2014). Improved classification of mammograms following idealized training. *Journal
  of Applied Research in Memory and Cognition* 3(2), 72-76. [abstract, on a mirror]
- Jacoby, V. L., Massey, C. M., & Kellman, P. J. (2024). Adaptively triggered comparisons enhance perceptual category
  learning: evidence from face learning. *Scientific Reports* 14, 19814.
  https://pmc.ncbi.nlm.nih.gov/articles/PMC11350146/ [part, page summary]
- Kang, S. H. K., & Pashler, H. (2012). Learning painting styles: spacing is advantageous when it promotes
  discriminative contrast. *Applied Cognitive Psychology* 26(1), 97-103. [search, through citing papers]
- Kiani, R., Corthell, L., & Shadlen, M. N. (2014). Choice certainty is informed by both evidence and decision time.
  *Neuron* 84(6), 1329-1342. https://pmc.ncbi.nlm.nih.gov/articles/PMC4271191 [search]
- Metcalfe, J. (2017). Learning from errors. *Annual Review of Psychology* 68, 465-489. [search]
- Mettler, E., & Kellman, P. J. (2014). Adaptive response-time-based category sequencing in perceptual learning.
  *Vision Research* 99, 111-123. https://pmc.ncbi.nlm.nih.gov/articles/PMC6124487/ [part, page summary; one of its
  authors holds patents on the method, as the plan notes of the same group]
- Mettler, E., Massey, C. M., & Kellman, P. J. (2016). A comparison of adaptive and fixed schedules of practice.
  *Journal of Experimental Psychology: General*. https://doi.org/10.1037/xge0000170 [part: the method and the
  discussion of initial intervals, from the authors' copy; volume and pages not checked]
- Miyatsu, T., Gouravajhala, R., Nosofsky, R. M., & McDaniel, M. A. (2019). Feature highlighting enhances learning of a
  complex natural-science category. *JEP: Learning, Memory, and Cognition* 45(1). [abstract; the later studies that
  did not find it again (Meagher, McDaniel & Nosofsky 2022; Kang, Ha & Lee 2023) through a search summary only]
- Miyatsu, T., Nosofsky, R. M., & McDaniel, M. A. (2020). Effects of specific-level versus broad-level training for
  broad-level category learning in a complex natural science domain. *JEP: Applied* 26(1), 40-60.
  https://doi.org/10.1037/xap0000240 [abstract]
- Nosofsky, R. M., Sanders, C. A., Gerdom, A., Douglas, B. J., & McDaniel, M. A. (2017). On learning natural-science
  categories that violate the family-resemblance principle. *Psychological Science* 28(1), 104-114.
  https://doi.org/10.1177/0956797616675636 [abstract]
- Nosofsky, R. M., Sanders, C. A., Zhu, X., & McDaniel, M. A. (2019). Model-guided search for optimal
  natural-science-category training exemplars: a work in progress. *Psychonomic Bulletin & Review* 26(1), 48-76.
  [abstract]
- Palmeri, T. J., & Nosofsky, R. M. (1995), and Sakamoto, Y., & Love, B. C. (2004). Schematic influences on category
  learning and recognition memory. *JEP: General* 133(4). [search; the dispute through "Peculiarity doesn't trump
  ordinarity", https://escholarship.org/uc/item/0zx4b05m, title and summary only]
- Raviv, L., Lupyan, G., & Green, S. C. (2022). How variability shapes learning and generalization. *Trends in
  Cognitive Sciences* 26(6), 462-483. https://doi.org/10.1016/j.tics.2022.03.007 [search, press summaries]
- Reddy, S., Labutov, I., Banerjee, S., & Joachims, T. (2016). Unbounded human learning: optimal scheduling for spaced
  repetition. *KDD 2016*. https://arxiv.org/abs/1602.07032 [abstract]
- Wahlheim, C. N., Finn, B., & Jacoby, L. L. (2012). Metacognitive judgments of repetition and variability effects in
  natural concept learning: evidence for variability neglect. *Memory & Cognition* 40, 703-716. [search, through a
  citing paper]
- From memory or from the plan's leads, not read today: Butterfield & Metcalfe 2001; Mac Aodha et al. 2018; Pavlik &
  Anderson 2008 (its delay as cited by Mettler et al. 2016); Pyc & Rawson 2009.
- Through survey C (`2026-12-04-engine-meta-c-systems.md`, PR #1802), with the read depth it gives there and not read
  here: Ogawa et al. 2023 (the birdsong quiz, *PeerJ*); the Anki manual on leeches; ALEKS (Cosyn et al. 2021); Rimoin
  et al. 2015 (the dermatology modules).
- Survey B (`2026-12-04-engine-meta-b-log.md`, PR #1803): every figure labelled [survey B].
- In the repository's notes, with their own status there: Brunmair & Richter 2019; Homa, Sterling & Trepel 1981;
  Hintzman & Ludlam 1980; Pelánek 2015 (docs/reference/lit-photo-memory.md;
  docs/reviews/2026-12-02-question-selection-study-fable.md §6).
