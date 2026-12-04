# The specimen and the photo: what the engine's model holds below the taxa (REE-395, sub-study S3, 2026-12-04, Fable)

**Status: a study (docs only, Part of REE-395).** It changes no code, no data file, no sheet tab, no rubric and no
rule, and it decides nothing: Pierre settles the differences at the synthesis. It is the Claude side of structural
sub-study S3 of the meta-study plan (`2026-12-04-engine-reference-meta-study-plan.md`, PR #1799, read on its branch
`claude/ree-395-meta-study-plan`; it is not on `main` yet). Written on 2026-12-04, about 21:10 to 23:00 Manila, against
`origin/main` at `443d193c`, and finished on 2026-12-05 about 01:30, when the three surveys had been opened as PRs:
their figures were then taken in (section 2). It is after 17:30 (Rule 0): its questions for Pierre are in section 12
and in the PR, and none is asked in chat.

**Blindness.** Another team writes the same study. No Drive document titled "study B", no comment signed "— ChatGPT"
on REE-395's studies and no file of the other Claude sub-studies was opened. REE-395's comments were not listed: its
description's "Comments, summarised" section was read instead.

**Labels (rule W11).** [Pierre, time]: his dated words, quoted from REE-395 or the issue named. [rule X]: a standing
rule. [code], [doc]: read in the repository at `443d193c`. [measured]: counted today by a read-only script on the
committed game files (no sheet, no player data); the scripts were scratch and are not committed. [source, how read]: an
outside source, with how far it was read. [hypothesis]: this study's own reasoning, to be tested. [arithmetic]: a
figure worked out from published ones, never a fit. No player is named (rule D2).

## 1. The summary (two minutes)

1. **Four levels sit below the taxa, not two** [hypothesis]. Under the finest taxon an identification supports come:
   the **kind** (a life stage, a sex, a colour phase), the **specimen as it was met** (one observation: this individual,
   in the state it was in), and the **photo** (one rendering of that meeting). A species under a genus that is asked is
   already a node of the tree. Each level carries a pooled part and a per-player part, as every node does.
2. **"Atypical" needs no parameter of its own.** It is the pooled difficulty that sits *below the node asked* on the
   specimen's own path: a species unlike its genus, a phase unlike its species, an individual unlike its kind. It has a
   second, directional face: the wrong answers go to one other branch. What separates it from a poor photo is **the
   level at which the residual repeats** (section 5).
3. **The engine has no place for it today, and the 18:35 report follows from that** [code; hypothesis]. A miss on a
   species unlike its genus lowers the player's ability on the whole genus, files a mix-up against the whole genus,
   and brings the same photo back. In the model the surprise goes to the species node, the genus knowledge hardly
   moves, the trap is known for that species only, and what is worth bringing back is another specimen of that
   species with a line that names it (section 6).
4. **The knowledge sum must go on below the node asked** [hypothesis; it differs from the plan's guess under F2]. What
   a player knows of *this species* counts when the genus is asked. That term is the missing middle of the plan's F3:
   knowledge of a unit and memory of a photo are the two ends of one scale, and only the middle transfers to specimens
   never seen at the grain where the Heliofungia players failed.
5. **Poor conditions are a part of the photo's difficulty that crosses the tree, and they already have descriptors**
   [measured]. Every fish and sea slug photo in play carries seven judged tags (pose, whole, light, colour loss,
   sharpness, size in the frame, count): 26,534 and 5,088 photos. The judged ease is a hand-built index of them. The
   corals have none yet beyond the view and a quality mark. No reading of the log has used the light and size tags:
   the admin's analysis does not read them, which is why survey B found the conditions "not described".
6. **A descriptor's effect hangs from the tree like everything else** [hypothesis]. One effect per descriptor for the
   subject, plus deviations at nodes, shrunk toward the parent. That one mechanism holds Pierre's remark of
   2026-11-23 that a coral genus can often be named from a wide photo while a species needs a zoom on the corallites
   (quoted in section 4.3), the mushroom corals' zoom on the septa, and the fish's typical look, with no constant per
   rank and no threshold.
7. **Poor but identifiable is told from unidentifiable by a ceiling, not by more difficulty** [hypothesis]. One more
   factor beside the recall R: ι, the chance that the photos shown hold what naming the node needs. Its structural
   value is 1. Without it, a photo nobody can identify drifts to "very hard" and is served to the strongest players as
   their challenge, which is the failure the engine's second aim names.
8. **Several photos of one specimen: the most legible one for the node asked, not a mean plus 0.5** [hypothesis].
   The specimen's part counts once. `PICKD.SINGLE` then disappears instead of being refitted.
9. **Are descriptors dimensions?** They are predictors (agreed), and coordinates of the *measure*: the objective
   averages over conditions, and an exam must cover them. They are not a thing the engine chooses on, unless the log
   one day shows that players differ in how they read poor photos beyond their level (section 9).
10. **Little of this can be estimated on today's log** [doc: survey B]. A fish photo has one answer at the median, a
    coral photo four; the specimen and the photo are nearly one level; another photo of a specimen already met came
    back 16 times in the 6,090 answers that carry a device. What can be read now is the spread between species
    inside the coral genera (44 species with 30 answers or more). Each new part has a structural value (0, or 1 for
    ι) that gives back today's scorer, and a gate. The first reading worth making is descriptive and needs no model:
    the answers on the photos of the species named under Heliofungia, against those of its other species (section
    11.4).

## 2. What was read, and how

- **Linear** (2026-12-04, about 21:10 Manila): REE-395's description in full, with Pierre's words of 18:35 to 21:04;
  the descriptions of REE-105, REE-245, REE-252 and REE-257. REE-58, REE-194, REE-319, REE-320 and REE-386 are cited
  from repository texts and were not opened.
- **The plan** (PR #1799's branch): all of it; sections 3 to 5 are the framework used here, section 6's S3 entry the
  mandate.
- **The surveys A, B and C**: none existed when the body was written; all three were read on their PR branches before
  this study was filed (`2026-12-04-engine-meta-a-inventory.md`, PR #1804: its summary and the rows of this part;
  `2026-12-04-engine-meta-b-log.md`, PR #1803: all of it; `2026-12-04-engine-meta-c-systems.md`, PR #1802: its summary,
  rows 7 to 11 and its section on the specimen and the photo). None is on `main` yet. What they changed here: B's
  counts replace the older published figures in sections 4, 5, 6 and 11.4; C adds two sources to sections 5 and 7; A
  confirms section 4.2's reading of today's scorer ("the observation is no level of the prediction; it is a level of
  the draw only"). No conclusion changed; one estimate did (the corals' species are better covered than the committed
  lists suggested, section 5). This study read no answer log itself.
- **Docs**: AGENTS.md; rules L11, L12, L15, P1 to P7, S1; docs/LEARNING.md ("What each number measures", "The players
  we design for", "One scorer", "What a question shows", "Fish: the starter core and judged photos" to "The mimicry
  class", "Pooled statistics" to "Photo memory", "Confusions"); docs/reference/lit-componential-difficulty.md;
  docs/reference/lit-photo-memory.md §2.2; the studies of the coral view offset (REE-255), the photos per observation
  (REE-252), what a duplicate is (REE-257), the fish ease against the answers (REE-85, "Criterion by criterion", "The
  typical look"), the judged-ease scale (REE-241), the specimen overlap (REE-319), the coral ease calibration and the
  Fungiidae zoom levels (REE-386); judging/GRID.md and judging/FISH.md "Ease".
- **Data** [measured]: `fish-game.json`, `seaslug-game.json` and `data.json` at `443d193c`, for the shape of a photo
  record and the counts of sections 5, 7 and 10. The corals' counts are on `data.json`'s `views` and `cand` lists as
  committed; `curation.json` was not replayed, so they do not say which coral photos are in play.
- **Outside sources**, public query terms only (rules C2, C7): sixteen searches and two pages fetched on 2026-12-04.
  Section 14 says how far each was read; most are abstracts.

## 3. Pierre's words that touch this part, weighed

| His words | This study's reading | Where it differs, and why |
| --- | --- | --- |
| «la variable […] c'est la photo. C'est pas les caractéristiques de cette photo, sauf si je me trompe» [19:37] | Agreed: the engine draws a photo, never a view | The unit of *novelty and of transfer* is the specimen, not the photo: a second photo of a colony already met is not a specimen never seen. So two things are chosen, the specimen and its rendering (at 20:54 he agreed that both are levels) |
| «l'observation est un niveau à part entière, tout comme la photo» [20:54] | Agreed, and extended: an observation is one individual *in one state* (tentacles out or in, buried, a night livery). Some poor conditions belong to it, some to the photo | Today the two levels cannot be told apart for most specimens: one photo in play per observation for all sea slugs and for 23,993 of 25,174 fish observations [measured]; on the corals, 1,655 photos answered for 1,111 observations, and another photo of a specimen already met came back 16 times in 6,090 answers [doc: survey B §4, §7]. The model must collapse them by itself |
| «on prédit la difficulté de la photo […] sur la base des descripteurs» [20:54, as the plan's section 3 quotes it] | Agreed. The tags exist; the judged ease is their index | The index's caps are hand-set, and the answers measured them weaker than they claim (REE-85). The tags, not the ease, are the descriptors |
| «est-ce que c'est une variable au sens où moi je l'entends? Je ne sais pas» [20:54] | Section 9: a coordinate of the measure, not a choice | His to confirm |
| «dans des conditions d'observation compliquées […] un proxy pour ça, ce sont des photos» [20:54] | Agreed. Section 7 says what a still photo stands for and what it cannot | A photo set is the *best* of what photographers kept, often lit by a strobe: it is easier than a dive at equal subject [hypothesis] |
| «une espèce peut avoir des caractéristiques qui sont un peu différentes du reste du genre […] les gens sont persuadés d'avoir raison» [18:35] | The test case of section 6 | Being sure and wrong has three possible causes, and the model should tell them apart: an atypical kind, a wrong label, sources that disagree on the node itself |
| «un nombre arbitraire de niveaux taxonomiques» [19:37] | Kept below the taxa too: every formula here is written on path⁺, with no named rank and no named view | A parameter per *view* would be a named rank in disguise; descriptor effects hang from nodes instead (section 4.3) |

**Standing rules this study puts in play** [Pierre, 21:04: «les agents ont le droit de tout remettre en jeu»]: the
mean-plus-constant rule for a view shown alone; the rare-before-Open-Water cap and the variant ramps as mechanisms
(sections 4.3 and 10); the typical-look rule's one-half share; the reading of rule P1's "never used alone" as a
continuous value rather than a list. Rule P4 (one question, one observation) and "an observation counts once" are
kept, and section 4.1 says why they are structural.

## 4. The model below the taxa

### 4.1 The levels

| Level | What it is | What varies there | Its key today | Where its residual repeats |
| --- | --- | --- | --- | --- |
| Finer taxa below the node asked | A species when the genus is asked | The look of that species within its genus | `t` on every fish and sea slug photo; on 189 of the 269 coral `views` photos [measured] | Every specimen of the species |
| **Kind** k | A look-defined group below the finest taxon: life stage, sex, colour phase, morph | A look shared by many specimens | The fish's variant kinds (`core.js` `varKindOf`); none for corals or sea slugs | Every specimen of the kind |
| **Specimen** o | One individual at one meeting: an observation | The individual (size, colour, damage) and its state when seen (tentacles in, buried, at night) | `treeObs`: the iNaturalist observation, else the file | Every photo of that observation, and nothing else |
| **Photo** x | One rendering of that meeting | Distance, angle, light, focus, framing: the descriptors z(x) | The file | Photos with the same descriptors, across taxa; the rest repeats nowhere |

- **The path.** path⁺(x) = path(τ(o)) · K(o) · o · x, with K(o) the kinds of the specimen (possibly none). This adds
  K(o) to the plan's section 5.2. Whether a kind is a node or a descriptor of a node is S2's call; the two are the same
  algebra here (a part per species × kind), so nothing below depends on it.
- **A specimen is more than an observation.** One individual can sit under several observations (an observer's
  consecutive records, the crops of one lecture slide: REE-319 found such partners for about 5% of reserved fish and
  sea slug items and 14% of the corals' [doc]). The model's level is the specimen; its key is the observation until a
  verified specimen key exists.
- **Why rule P4 and "an observation counts once" are structural.** Photos of one specimen share its part β_o and the
  player's history with it. A question built from two specimens would mix two β_o; a second photo of a specimen
  already met carries almost no evidence about specimens never seen.

### 4.2 The formulation

In the plan's notation. Each line is a hypothesis; the breaks from section 5.2 of the plan are listed under the block.

    Pooled, for a judgement at node a on a set S of photos of one specimen o:

      D(a, o, S) = Σ_{n ∈ path(τ(o))} β_n  +  Σ_{k ∈ K(o)} β_k  +  β_o  +  β_S(a)
      β_o     ~ N(0, σ_o²)                               the specimen: how unlike its kind it looks
      β_x(a)  = ω(a)ᵀ z̃(x) + ε_x,   ε_x ~ N(0, σ_x²)     the photo, read for a judgement at a
      ω(a)    = ω₀ + Σ_{m ∈ path(a)} Δω_m                each descriptor's effect, hung from the tree
      z̃(x)   = z(x) − z̄(τ(o))                           descriptors against what is usual for the taxon
      β_S(a)  = min_{x ∈ S} β_x(a)                        the most legible photo shown, for that node

    The player, for the same judgement:

      K_p(a, o) = Σ_{n ∈ path(a)} δ_p(n)                  down to the node asked                         [S2]
                + Σ_{n ∈ sub(a, o)} δ_p(n)                 this specimen's own finer taxa and kinds
      sub(a, o) = the nodes of path⁺(o) strictly below a, down to the last kind

      η = K_p(a, o) − D(a, o, S) − κ_p + m_p(o, S) + φ_f                                       [S4, S5]
      P(q right) = G_q + (1 − G_q) · R · ∏_{j ∈ J(q)} ι_{S_j}(a_j) · σ(η_j)
      ι_S(a) = 1 − ∏_{x ∈ S} (1 − ι_x(a)),     ι_x(a) ≤ ι_x(π(a))

**Where this breaks the plan's notation, and why.**

1. **The photo's leaf term takes the node asked as an index**, β_x(a). The plan writes one β per photo. The evidence
   that a photo's cost depends on what is asked of it is in section 4.3.
2. **The knowledge sum goes on below the node asked**, over sub(a, o). The plan's F2 guesses that it stops at a.
   Section 4.4.
3. **A factor ι beside R.** Section 4.5.
4. **The kinds K(o)** between τ(o) and o, and a specimen that may span observations. Section 4.1.
5. **A rule for a set of photos** in place of a mean and a constant. Section 4.6.

**Today's scorer is the collapsed case** [code: `model.js` `photoDiff`, `photoSet`; `core.js` `scoreAnswer`;
docs/LEARNING.md "Hierarchical photo Elo", "One scorer"]: no kind and no finer taxon below the unit (sub is empty);
σ_o = 0, so the photo's residual P holds the specimen and the photo together; ω is the judged ease's one slope for the
fish and the sea slugs, 0 for the corals; ι = 1; β_S is the mean of the photos' difficulties plus `PICKD.SINGLE` for
one alone. Every new part above has a structural value (a variance of 0, an effect of 0, ι = 1) at which the model is
today's, except the set rule, which predicts differently from the first answer (section 4.6).

### 4.3 The descriptors as predictors

- **What exists** [measured; judging/GRID.md]. Each fish and sea slug photo in play carries a seven-character code,
  one tag per criterion, then flags, then the ease digit: pose, whole, light, colour loss, clarity, size in the frame,
  count. Pierre's three examples of 20:54 are three of its positions:

  | His example | Tag | Fish, of 26,534 | Sea slugs, of 5,088 |
  | --- | --- | ---: | ---: |
  | «mauvaise lumière» | light `d` (dim) | 1,687 | 190 |
  | «la bestiole […] petite» | size `s` (under a sixth of the frame) | 4,022 | 260 |
  | «dans une mauvaise position» | pose head-on, tail, top (fish) or ventral (sea slugs); whole `0` (cut or hidden) | 2,090; 2,454 | 426; 634 |
  | (beside them) | clarity `b` (strong blur); colour loss `2` or `3` | 1,878; 5,093 | 104; 54 |

  Ease, from 1 to 5: fish 2,951 / 6,638 / 8,846 / 6,432 / 1,667; sea slugs 427 / 632 / 1,079 / 1,463 / 1,487. The
  corals' photos carry a view (colony, close-up, corallites: rule P2) and, for 981 of them, Pierre's quality 1 to 3;
  142 have the seven tags from the calibration batch, the rest of that pass waits for his word [doc: REE-386's report].
  **Survey B says the conditions have no descriptor** (its §5 lists light, the subject's size in the frame and its
  position under "Conditions not described"). That holds for the corals, and for what the admin's analysis reads:
  `analysis.js` `photoMetaFish` takes the ease, the phase and the first two tags (pose, whole) and leaves light,
  colour loss, clarity, size and count unread [code]. The tags are in the game files; no log reading has used them
  yet.
- **Where the photo's own answers cannot speak, the descriptors must** [doc: survey B §4]: a fish photo has one answer
  at the median and none has ten; a coral photo four, from two devices. For the fish, everything known about one photo
  comes from its family, its species and its tags.
- **The ease is an index of the tags, with hand-set caps** (a strong blur at most 2, a partial subject at most 4…).
  The fish answers measured the index's slope within a family (about −0.22 logit a point; 0.3 is the value in force:
  docs/LEARNING.md "The judged ease weight, measured") and found most single tags *less* costly than their caps imply
  at family rank: partial, head-on, blur and oblique "not harder", dim light and a small subject "possibly a little"
  [doc: REE-85, "Criterion by criterion"; wide intervals]. On today's log the gap between right and expected still
  runs from +13.9 points at ease 1 to +3.0 at ease 5, and a fish seen in part is at +12.6 [doc: survey B §5]: at family
  rank the app expects poor photos to be harder than players find them. So z(x) should be the tags; the ease is ω's
  starting direction, kept until the answers can weigh the tags one by one (REE-105).
- **Centred on the taxon's usual look.** z̃ = z − z̄(τ). The ease is already centred within its unit (decision of
  2026-11-26, after REE-241). The same centring, applied tag by tag, gives the typical look without its threshold: in
  a family where most photos show a buried fish, a buried fish is near the family's mean and costs little. Today's
  rule switches at one half of a family's photos (`tools/fish_judge.py` `typical_look`); the centred form is continuous
  and needs no number [hypothesis; it matches the measured interaction of REE-85 section 3 in direction only].
- **An effect that hangs from the tree.** ω(a) = ω₀ + Σ Δω_m over the nodes down to the one asked, each Δω_m shrunk
  to 0, so a node with no evidence reads its parent's. This is the random-item model with item covariates (the LLTM
  with an error term; Mislevy 1988's collateral information [doc: lit-componential-difficulty.md §3]) with random
  slopes on the item side. Three observations point to it, none a proof:
  - Pierre, 2026-11-23, on corals: the genus «de loin, avec une photo en wide», the species «quasiment impossible si on
    n'a pas un vrai zoom sur les corallites» [REE-252]. One view, two depths, two costs.
  - The log, on corals at genus rank: a colony view alone fits an offset of 0.16, a close-up 0.17, the corallites 0.52,
    with intervals that overlap [doc: REE-255 §3]. In direction: at this depth the wide view carries most.
  - Bird experts lose more than novices when colour is removed, at the species level [source: Hagen et al. 2014, and
    the summary line of Hagen et al. 2023; search summaries]. The cost of a condition depends on who looks and at
    what depth.
  The mushroom corals' note says the same of one family: the round discs are told by teeth that only a zoom on the
  septa shows [doc: 2026-12-04-fungiidae-zoom-levels.md §2.3]. That is a Δω at the family's node, not a rule for it.
- **No effect per named view or rank.** "Corallites" is a value of a descriptor; its effect at a node is estimated
  there or inherited. A subject with no views has no such term (rule S1 holds without an exception).
- **What a view can separate also depends on what it is separated from.** A wide view tells a mushroom coral from a
  branching one and not *Fungia* from *Lithophyllon*. That is closeness between alternatives given the photo shown, so
  it belongs with κ: section 11.1 hands it to S5.

### 4.4 The player's side below the node asked

- **The claim** [hypothesis]. A player has a term δ_p(n) at every node of the specimen's own path below the node asked,
  centred on 0 across players, with its uncertainty, moved by the same shared surprise as every other part (the plan's
  "one answer, one surprise"; the testlet form of lit-componential-difficulty.md §6). At the specimen and the photo
  the same term is the memory m_p (S4 owns its lag).
- **Why the sum cannot stop at the node asked.** Two players know *Heliofungia* equally from its common species. One
  has learned the other species, one has not. Asked the genus on a photo of that other species, they differ, and a sum
  that stops at the genus predicts the same chance for both. The item side already counts the parts below the rank
  asked [doc: the header of lit-componential-difficulty.md records Pierre's decision of 2026-11-09 (Q316) as "the
  genus and species parts count at family rank too"; the header's wording, his words were not read]; this is the same
  answer on the player's side.
- **F3: one scale, and what each point of it transfers to.**

  | The player's term at | Is today | Helps on | Counts in V_p |
  | --- | --- | --- | --- |
  | the node asked and above | the unit's ability, the global level | every specimen under the node | yes |
  | a finer taxon or a kind below it | **nothing** | every specimen of that species or kind | **yes** |
  | the specimen | the colony's "seen" (`model.js` `colonyMem`) | other photos of the same individual | no |
  | the photo | the photo memory bucket | that photo | no |

  So transfer has a definition the model can compute: predict with the player's terms at the specimen and the photo
  set to nothing, and the pooled parts of an unseen specimen and photo drawn from their spreads:

      V_p(a) = E_{o ∼ W(a)} E_{z ∼ C} [ ι · σ( K_p(a, o) − Σ β_n − Σ β_k − β_o − ω(a)ᵀ z̃ − ε ) ],   m_p ≡ 0

  W(a) is which specimens are met under a (the shares of its species and kinds), C the conditions they are met in. Both
  are S1's to define; section 11.1 says what this study assumes of them. The domain-score bar is already an estimate
  of this kind, over the unit's stock of photos as it happens to be, each alone (LEARNING.md, the domain-score bar).
- **What the log holds of that scale** [doc: survey B §7, 17 devices]. After a miss the same photo came back 217
  times, another specimen of the same species 459 times, another photo of the same specimen 3 times. So the two rows
  that matter most can be compared (the photo against another specimen of the species), and the specimen's own row is
  empty: the player's term at the specimen stays merged with the photo's until other renderings are in play.
- **Under F1's other branch** (one success per step down the tree), the same content reads: the step from the node
  asked down to the specimen's species is a step the player must *not* get wrong to name the node, when that species
  looks like another branch. The claim survives; its algebra is S2's.

### 4.5 Identifiable or not: a ceiling

- **The problem.** With one difficulty per photo, a photo that holds no usable evidence looks like a very hard one.
  A selection that looks for hard questions for strong players then finds exactly those. The engine's second aim
  rules it out in words [docs/LEARNING.md "The players we design for": "A photo that strong players miss as often as
  anyone is noise, not challenge"], and rule P1 says the answers decide it. Nothing in the scorer lets them.
- **The form** [hypothesis]. ι_S(a) is the chance that the photos shown hold what naming a requires. With that chance
  the knowledge model applies; otherwise the player is left with the guess the alternatives allow. It is the upper
  asymptote of the four-parameter logistic model [source: Barton and Lord 1981; Loken and Rulison 2010; records and
  abstracts], placed where the plan's skeleton already has a factor of the same kind, R. The image-labelling
  literature has the neighbouring form, a difficulty that pulls every labeller toward chance whatever their skill
  [source: Whitehill et al. 2009, abstract].
- **Its anchors, with no number set.** ι falls as the node asked gets deeper along the photo's path, never rises
  (a photo that cannot show the family cannot show the genus). For the *whole* photo set of an observation it is near
  1 down to τ(o) by the definition of τ(o), the finest node its identification supports: iNaturalist's own
  experiments put Research Grade identifications at about 95% correct [source: iNaturalist blog, 2024; not peer
  reviewed; one study of lichens found far less for hard taxa]. One photo of a multi-photo observation may hold less
  than the set the identifier saw: the doubt REE-252 names. Its prior mean comes from the descriptors, its value from
  the answers of players whose knowledge part is high.
- **What rule P1's "never used alone" becomes.** No list and no threshold: a question whose ι is low is worth little
  under any value that counts what an answer teaches or reveals, so it is rarely drawn alone; with a sibling photo that
  shows the character, the set's ι is high and it comes back in. The wording of the rule would change, which is
  Pierre's to allow.
- **The alternative** is to keep one difficulty and exclude by hand the photos the admin lists (REE-194). It needs no
  new part, and it leaves the drift above in place until someone looks.

### 4.6 Several photos of one specimen (F6)

- **Today**: the mean of the photos' difficulties, plus `PICKD.SINGLE` = 0.5 when one is shown alone [code]. Two
  defects by logic: adding a hard photo beside an easy one makes the question harder than the easy one alone; and one
  constant serves every view. Only the corals show several photos: 1,167 answers on two and 279 on three, of 6,576
  [doc: survey B §4].
- **Two rules that "follow from combining evidence" fail on our own figures** [arithmetic, from REE-255]. If each
  photo were an independent chance to succeed, two views at 0.75 each would give 0.94, about +1.6 logits; an ideal
  observer averaging independent noise gains about +0.5 logit for two views at that level [after Ernst and Banks
  2002; memory]. The log shows a view alone about 0.2 logit harder than several (one shared value; 0.16 to 0.52 by
  view, with wide intervals). Photos of one specimen are mostly *redundant*: what makes the question hard (the
  player's knowledge, the specimen's look) is shared.
- **The proposed rule** [hypothesis]: the shared parts count once, and the photos' own part is that of the most
  legible photo for the node asked, β_S(a) = min β_x(a); the ceiling combines as "one of them shows it". No constant.
  - It predicts a gap between a view alone and a set that depends on the view: small when the view alone already
    carries the node's characters, larger when it does not. The mean-plus-constant rule cannot produce that
    asymmetry; REE-255's per-view offsets lean that way and cannot confirm it.
  - Its size is of the right order [arithmetic]: for two photos whose own parts differ with a spread s, the expected
    gap is about 0.56 s (more for a set of three), so the measured 0.19 asks for s near 0.3 or less, under the 0.46
    the rated world gives a photo within its unit (`tools/ratedworld.js` `RATED`), as it should be for photos of one
    specimen.
  - It is the one new part that changes a prediction at once, for the corals' multi-view questions.
- **The alternative**: keep the mean and let the sheet fit the constant (REE-255's option D). It stays a number, now
  estimated.

### 4.7 A photo nobody has answered

Its prediction is the path's sum plus ω(a)ᵀ z̃(x), with the spread σ_o² + σ_x²: the cold start by item features
[doc: lit-componential-difficulty.md §3, Mislevy 1988; Pliakos et al. 2019]. Today's `PDIFF.W` (a prior worth 5
answers), `CAL.U` and the subjects' `calib.u` are hand-set stand-ins for those spreads.

## 5. What "atypical" means, in a form the engine can compute

- **The literature's definition.** A member is typical of its category the more attributes it shares with the other
  members and the fewer with contrasting categories; typical members are learned faster and named faster [source:
  Rosch and Mervis 1975, abstract]. Natural-science categories can be dispersed: rock types whose members do not
  resemble each other; they are then taught better by subtype than as a whole, and the reverse holds for compact
  categories [source: Nosofsky et al. 2017, abstract]. Exceptions to a category's rule are remembered as items
  [source: Palmeri and Nosofsky 1995; Sakamoto and Love 2004; secondary descriptions]. Nearest to our case: learners
  taught plant genera made of dissimilar species assumed one look per class and failed on the others [doc: survey C,
  row 11 and section 4, on Johns et al. 2015, read there through a summary of the paper].
- **The definition proposed** [hypothesis]. For a judgement at node a, the atypicality of a node n on the specimen's
  path below a is

      T_a(n) = Σ_{m on path⁺, strictly below a, down to n} β_m          (the photo's conditions part left out)

  with its uncertainty: how much harder this species, kind or individual is than a typical member of a. It is a
  *reading* of parts the model already holds, so it needs no parameter and no threshold. Its second face is
  directional: the pull of n toward one other branch a′, a closeness term hung from n rather than from a (section
  11.1, for S5). When a′ is not among the alternatives, an atypical specimen is merely hard.
- **For one player**: n is atypical *for p* while T_a(n) is above 0 and p's own term δ_p(n) is still at its prior.
  Once p has learned the kind, δ_p(n) offsets it. No extra state.
- **Telling the cases apart: where the residual repeats, and what strong players do.**

  | Case | Where it sits | Repeats over | Players strong on the node asked | Wrong answers |
  | --- | --- | --- | --- | --- |
  | An atypical species or kind | a node below a | every specimen of it | miss it until they have learned *that* kind | go to one other branch |
  | An atypical individual or state | β_o | the photos of that observation | partly | may go to one branch |
  | Poor conditions, identifiable | ω(a)ᵀ z̃(x) | photos with those descriptors, across taxa | do better than weak ones | spread |
  | Not identifiable at a | ι below 1 | the photo | do no better than weak ones | spread, at the guess rate |
  | A wrong label, or sources that disagree | β_o, extreme | the photos of that observation | are "wrong" *more* often than weak ones | go to the true taxon |

  The last row is the one case where being sure and wrong is being right. Its signature is its own: the stronger the
  player, the more often the "error". Such observations go to a curator's list, not to the player's ability.
- **How soon it can be seen.** A species node weighs as much from its own answers as from its prior after about 75
  answers [doc: lit-componential-difficulty.md §4, with the rated world's spreads]. On the corals the log names a
  species on 3,785 answers: 131 species, 44 with 30 answers or more, 8 with 100 or more; on the fish 550 species with a
  median of 5 answers [doc: survey B §3]. So a spread between species inside the coral genera can be estimated with
  shrinkage now; one given species, pooled, only for the few best covered; and nothing per player. For most kinds an
  atypical look is known from the *content side* or not at all for a long time: a mark on the node ("its cues differ
  from its parent's"), whose one effect is estimated over every marked node, is the way to bring that knowledge in
  without setting a number per kind [hypothesis; section 10].

## 6. The worked case: Heliofungia

What REE-395 says: the last coral player struggled with *Heliofungia* and one of its species; players are sure of
their answer, miss, and the same observations come back [Pierre, 18:35, 19:22]. What follows is this study's reading
of the repository, not his words.

- **The content** [measured; source]. `data.json` names two species under the genus: *H. actiniformis* (5 of the 7
  photos in its `views`, 23 of 32 candidates) and *H. fralinae* (2 and 8). The genus's three cues in the game are "long
  tentacles extended by day, hiding the disc", "large septal teeth", "looks like an anemone" [code: `data.json`
  `crit`]. They describe the first species. Of the second, Corals of the World says "All septa have fine teeth" and
  "The exsert alternating septa with fine teeth are distinctive", with "tiny but conspicuous violet tentacle tips"
  [source: its factsheet, read at the page], and files it under *Fungia*; WoRMS-based records place it in *Heliofungia*
  [source: GBIF and the Australian Faunal Directory; search summary], after the molecular revision of 2011 [source:
  Gittenberger et al. 2011; its abstract only says that a few species changed genus]. Its two `views` photos are a
  close-up and a zoom on the septa; it has no colony view. **Which species the players missed is not in the issue; that
  it is this one is a guess** [hypothesis].
- **Today, step by step** [code; docs/LEARNING.md "One scorer", "Known mix-ups", "What a question shows"; the order of
  events is this study's inference].
  1. A player who names the long-tentacled species every time has a high ability on the genus. The other species'
     photo has few answers, so it sits near the genus's offset: the expected chance is high.
  2. They read fine teeth on a disc, apply what the game taught, and answer another mushroom coral. The surprise is
     large. The genus ability and the global level drop; a mix-up is filed for the pair of *genera*; an Again and the
     contrast queue follow, keyed to that pair of genera and not to the species, so they may well show the common
     species, which teaches nothing here.
  3. The photo is now "shown, never right": after its hold it weighs more than an unseen one (the ×1.42 of REE-395's
     description). It returns. The player has learned nothing about the kind, so they miss again or learn the *photo*.
  4. Pooled, the genus's offset rises a little, so the common species' photos are rated harder than they are.

  The size of that loop on the whole log, every unit together [doc: survey B §7, 17 devices]: a missed photo came back
  to the same device about 2.2 times as often as one answered right; 86 photos were missed twice or more by one device
  and 17 three times or more, of 1,212 missed. How many of those are a species unlike its genus, nobody has counted.
- **In the model.**
  1. The species node has few answers and wide spreads on both sides, so it takes most of the surprise; the genus
     knowledge, well established, hardly moves, and neither does the genus's offset.
  2. As several players miss it, β at that node grows: the predicted chance on its specimens is low for anyone whose
     own term there is still at its prior. A selection that holds a tenable chance stops serving it as an ordinary
     question; a selection by value serves it when a first meeting is worth it.
  3. The pull toward the other genus is filed at the species node: the trap is known for that species, and the common
     species' questions are left alone.
  4. What is worth bringing back is another specimen of that species, with feedback that names the kind and its cue.
     The perceptual-learning systems do the first half: after a miss they bring back the category with another
     exemplar, never the image [doc: survey C, rows 7 and 8]; none of them holds a level between the category and the
     image. S4 owns the rule; this study supplies the level it needs.
  5. With the 2 to 8 photos the committed lists name, the stock cannot carry that practice for long, and the kind's
     weight in V_p is the share of such specimens a player will meet, which may be small. Both are content facts the
     engine must be given.
  6. When it should first come is not settled by the model. Teaching sequences that seek the images a learner is
     predicted to miss pick outliers and stall [doc: survey C, rows 10 and 11, through summaries]; an atypical kind is
     such an outlier until its genus is known. That argues for S1's value to rate a first meeting low early, not for a
     ramp.
- **What the case shows about the model.** It needs the species node under a genus that is the finest unit asked
  (sections 4.2, 4.4); the directional closeness hung below the node asked (section 5); and a way to hear the content
  side before the answers can speak (section 10). It also shows the fifth row of section 5's table is not academic:
  a player trained on a source that keeps this species in *Fungia* is sure, and by that source right.

## 7. Poor conditions: what a photo stands for

- **Two sources of difficulty, on the pooled side** (F9) [hypothesis]. An unusual specimen sits on nodes of the tree
  (section 5). Poor conditions sit in the photo's own part, ω(a)ᵀ z̃(x), with ω₀ shared across the subject's taxa:
  they *cross* the tree instead of hanging from one branch. The species-identification literature models both, a
  species difficulty and a site difficulty [source: Santos-Fernandez and Mengersen 2021, abstract]. The split is what
  lets the objective average over conditions at all (section 4.4's C).
- **On the player's side, one skill until the log says two** [hypothesis]. A stronger player already does better on a
  poor photo in an additive model. A separate skill at reading poor photos, crossing the taxa, is a second dimension
  the log cannot support today; section 11.4 gives the test that would add it. Expertise in a taxon and robustness to
  degradation of that taxon seem tied rather than general [source: Hagen et al., as above; Geirhos et al. 2018,
  abstract: for networks, training on one distortion does not carry to another].
- **Which conditions belong to which level.** To the photo: distance, framing, angle, focus, the light the camera
  caught. To the specimen as met: the animal's state and position, the depth, the water. With one photo per
  observation the two cannot be separated; they can once other framings of one observation are in play (REE-257).
- **What a still photo cannot stand for** [hypothesis]: the time a diver has (a fish that leaves), motion, the choice
  to come closer or turn around the subject, colour at depth without a strobe. It also errs on the easy side: posted
  photos are the best of what was shot. The fish's stock is nonetheless broad: 36% of its photos in play are judged
  hard or very hard, the sea slugs' 21% [measured].
- **Three ways to bring poorer conditions, in rising order of invention.**
  1. **Natural poor photos**, by their tags. The stock exists for the fish (2 of 64 families lack a photo in poor
     light, 3 a small subject) and less for the sea slugs (21 and 17 of 78 genera) [measured]; the corals wait for
     their tags.
  2. **The presentation**: the photo shown small with no enlargement, or briefly. It is a property of the format
     (S5's), with an unlimited stock; whether "shown small" costs what "small in the frame" costs is a question for
     the log [hypothesis].
  3. **Generated degradations** of a good photo: the "degraded images" rule L15 parks. It is the only source that
     gives one specimen at several doses, which is what separates the specimen's part from the conditions'.
- **Should poor photos teach, or only test?** The literature pulls both ways, and S1 and S4 own the answer. Training
  on idealised cases can beat training on a representative mix, yet fails on test items far from the training set
  [source: Hornsby and Love 2014, abstract]; starting easy and fading helped when the stimuli had many irrelevant
  dimensions, as natural ones do [source: Pashler and Mozer 2013, abstract]; broad coverage of a category's examples
  transferred better than focused sets [source: Nosofsky et al. 2019, abstract of the working version]. What this
  study supplies either way is the coordinate: a photo's conditions part, on the difficulty scale.

## 8. What a duplicate is, in the model (REE-257)

Two photos of one specimen share β_o and the player's history with it. If their descriptors are the same, their own
parts are nearly the same too: the second adds nothing to a prediction, to a set shown together (the minimum and the
ceiling do not move) or to the stock (one specimen, one condition). That is a `dup`. A photo of the same specimen with
other descriptors (another distance, side, light) is another rendering: it can raise a set's ceiling at a deeper node,
it fills another cell of conditions, and it is what makes σ_o and σ_x separable. That is an `alt`. So the model backs
the definition REE-257 proposes (judge on what the photo shows, never on how good it is), and it says why an
observation keeps one share of the draw whatever its photo count.

## 9. Are the descriptors dimensions? (F10)

Three roles, to be kept apart.

1. **Predictors**: yes [Pierre, 20:54, agreed]. Section 4.3.
2. **Coordinates of the measure**: yes [hypothesis]. The objective averages over conditions [Pierre, 20:54:
   «L'apprentissage pour moi il doit se valider sur ça aussi»], and an average needs the coordinate it runs over. An
   exam or a reserve that validates learning must *cover* the range of conditions and the kinds of a node, by design,
   rather than draw near a target chance. Here the engine reads descriptors directly.
3. **A thing the engine chooses on**: no, as a default [hypothesis]. The engine chooses a specimen and a rendering of
   it. Poorer conditions come to a player as their knowledge rises, because such photos are harder: through the
   difficulty, with no ramp. The fish's rare-before-Open-Water cap and the first questions' lean to easy photos
   (`model.js` `RARE`, `calib.early`) are today's hand-set versions of that sentence.

**When 3 would become yes**: if the log shows that players differ in how they handle a condition beyond what their
level predicts (a spread of per-player slopes on the conditions part, section 11.4). The player's state would then hold
that slope, and choosing on conditions would follow from the value of a question, not from a rule.

So, to his question of 20:54: a descriptor is not a variable in the sense of "what the engine draws", which is the
photo; it is a variable in the sense of "what the engine must read to say how hard a photo is, and what the measure of
learning must cover".

## 10. What the content side would need

1. **The finest taxon on every specimen**, with how far it can be trusted. The corals' `views` photos name a species on
   189 of 269; 13 of 39 genera hold two species or more there, 27 of the 47 named species have fewer than 5 photos
   and none has 10 [measured, on `data.json` as committed]. In play it is wider: the coral answers name 131 species,
   on 58% of the rows; the rest are photos identified to the genus only [doc: survey B §3, §9].
2. **The kinds**: the fish have theirs (juveniles, sexes, phases). The corals and the sea slugs have none declared.
3. **A mark and a cue line for a node whose look differs from its parent's**: the mark lets the model expect the
   difficulty before the answers show it (section 5); the line is what the feedback says after an answer. Today a
   genus's cues describe its typical species only. Naming a coral species in the feedback is new content, and the IMR
   material is its reference (rule C1): Pierre's.
4. **Tags for the coral photos** (the pass REE-386 calibrated; rule P7 governs it), without which the corals have no
   conditions part.
5. **The stock per node, kind and band of conditions**, as a figure the admin shows, since "poor but identifiable"
   must exist at every node an exam covers [docs/LEARNING.md "The players we design for", aim 3].
6. **A specimen key above the observation** where one individual spans several (REE-319's proxies, checked by a
   curator).
7. **The shares W(a)**: how often each species and kind is met under a node, around the instance. The fish have a
   commonness index; it is field data, like the tree itself, and not a number of the model.
8. **A route from "I think this label is wrong" to the specimen**: the players' reports exist; the model can rank the
   observations whose signature is the fifth row of section 5's table for the curator.

## 11. Closing sections asked of every sub-study

### 11.1 What this study assumes of the others

| Of | It assumes | If not |
| --- | --- | --- |
| S1 | V_p is defined on specimens never seen, averaged over a distribution of specimens W and of conditions C that S1 states (the stock as it is, the field, or a declared mix) | Section 4.4's formula keeps its form; only W and C change |
| S1 | A question's value counts what its answer can teach or reveal, so a low ι makes a question worth little | ι then needs an explicit use in the selection (S7) |
| S2 | The tree admits nodes below the node asked on both sides, and non-taxonomic kinds, as nodes or as node descriptors | Section 4.4's claim is lost and the Heliofungia case has no representation on the player's side |
| S2 | One rule shares an answer's surprise by uncertainty, on the pooled and the player's side | The sharing in section 6 ("the species node takes most of it") does not hold |
| S4 | m_p lives at the specimen and at the photo, with its own lag; S4 says what returns after a miss | This study only supplies the levels: same photo, same specimen, another specimen of the same kind |
| S5 | κ can hang from a node below the node asked on the shown side (the kind's own pull toward a′), and may depend on the photo shown (what a view separates) | The directional face of atypical stays pooled at the unit pair, as today |
| S5 | The presentation (size on screen, time) is a descriptor of the format, on the same scale as the photo's conditions part | Section 7's second source is dropped |
| S6 | An exam covers the kinds and the range of conditions of its node | Role 2 of section 9 has no user |
| S7 | Coverage of kinds and conditions comes from the value or from the engine's uncertainty, not from ramps | The ramps of section 11.2 stay as declared numbers |

### 11.2 The numbers of this part, by class (the plan's section 4)

| Number today | Where | Becomes |
| --- | --- | --- |
| 0.5 for a view alone | `core.js` `DOM.SINGLE`, `model.js` `PICKD.SINGLE`, the sheet's literal | **Disappears** under the set rule; **estimated** (fitted by the sheet) if the mean is kept |
| 0.3 logit an ease point; the scale's middle 3 | `core.js` `CALIB.ease`; `model.js` `PDIFF.MID` | **Estimated**: ω₀ for the ease index, then one effect per tag as answers allow, each shrunk to 0, with node deviations Δω |
| A prior worth 5 answers; variances 1 and 0.25 | `model.js` `PDIFF.W`, `CAL.U`; `calib.u` | **Estimated**: σ_o² and σ_x², structural value 0 (the level merges with its parent) |
| Steps 0.8 and 0.4 with dampings of 10 | the photo Elo, `GENUS_K` | S2's shared-surprise rule; the spreads **estimated** (Q316 already says so) |
| One half of a family's photos | `tools/fish_judge.py` `typical_look` | **Disappears**: centring, and Δω at the node |
| The caps of the ease (blur at most 2…) | judging/GRID.md and the subject files | Stay a judging convention for the index; stop being claims about difficulty once ω is per tag |
| Ease 4, 12 observations, a share of 0.1; a lean of 1.5 logits on first questions; ×3 for a reference photo | `model.js` `RARE`; `calib.early`, `calib.ref` | **Disappear** into the difficulty and the selection (S7). What may stay **declared**: how much poor conditions weigh in V_p and in an exam (S1, S6) |
| The variant ramps (from 0.5 to 0.8 of the bar…) | `core.js` `VAR_AT` | Kinds as nodes: their difficulty **estimated**, the player's term at the kind **estimated**; the ramp becomes a consequence. A decided mechanism (the record of 2026-11-18), so Pierre's at the synthesis |
| ×2 while under 20 answers; the online calibration's 2, 2 and 0.3 | `model.js` `CSET`, `CAL` | S7 (a draw that reads the spreads) |
| ι | new | **Structural** 1; then **estimated** from strong players' answers |
| W(a), C | new | Field data and a **declared** choice (S1) |

No number is proposed anywhere in this study.

### 11.3 What each open issue of this part becomes

| Issue | Becomes |
| --- | --- |
| REE-252 (every photo of an observation; which views identify at which rank) | "Which views identify at which rank" is ω(a) and ι(a) hung from nodes (sections 4.3, 4.5). Its two open questions stand: (a) is REE-257's; (b), the sea slugs' one photo per observation, the model answers "every usable rendering", since without a second photo their specimen and photo parts can never be separated |
| REE-257 (what a duplicate is) | Backed as proposed (section 8); the pass stays under rule P7 |
| REE-105 (photo features in the difficulty) | ω per tag instead of per ease point, with the ease as the starting direction. Its gate is met overall (7,713 trusted answers on 2026-11-26) and not for the corals; REE-85's per-criterion table says one tag at a time is still not estimable. An image embedding as a further descriptor is a lead, not a recommendation [source: Battleday et al. 2020, abstract] |
| REE-245 (the draw by ease before Open Water) | Moot as a mechanism if poor conditions come through the difficulty (section 9); what is left of it is S7's and a declared weight |
| REE-255 (the single-view offset; not in the plan's list) | Its recommendation A stands (keep 0.5, measure again). Its gate now also judges the set rule against the mean (section 11.4) |
| REE-194 (photos other players also miss; cited, not opened) | The admin's list sorted by ι and by the fifth row of section 5's table |
| REE-386 (the corals' ease pass) | The source of the corals' z(x): worth more than an ease for the draw, since the objective needs the conditions |
| REE-319, REE-58, REE-320 (specimen overlap; transfer; cited) | The specimen key of section 4.1; V_p's reading of section 4.4 is what REE-58 measures |
| REE-362, REE-26 | Not this part's. One input: a compound format whose photos come from several specimens has one D per specimen, never a pooled one (rule P4 says the same) |

### 11.4 How the real log could judge each choice

Players as the unit, a held-out player's next-answer log-loss as the default measure, nothing fitted on today's
players (rules L11, L12). "Now" is from survey B's counts of 2026-12-04, 21:06 Manila: 10,365 answers; corals 6,576
(16 devices), fish 3,621 (9), sea slugs 168 (2); a device has been logged for 6,090 of them, so anything per player
rests on 17 devices, 12 of them with 100 answers or more.

| Choice | The reading | Can the log tell now? | Gate |
| --- | --- | --- | --- |
| **0. The Heliofungia case, described** | Answers on the photos of each species named under the genus: right against expected, the genus answered, by how many distinct players, and their ability on the genus at the time. No model | Yes, as a description of one case; it proves nothing general | None: a read-only reading of the Answers tab, joined to `data.json` by photo |
| A species part under a genus asked (pooled) | The shared chain with and without the species component, on answers joined to the species by photo | Corals: partly. A species is named on 3,785 answers, 44 species have 30 or more and 8 have 100 or more, so the spread between species inside a genus can be read with shrinkage; one species at a time, hardly. Fish: no (550 species, a median of 5 answers; Q316's fits of 2026-11-21 and 11-25 found the species not estimable) | For one species: about the 75 answers lit-componential-difficulty.md §4 names for a node, from at least 5 players |
| The player's term below the node asked | Does a player's own record on a species predict their next answer on another specimen of it, beyond their genus ability? | A first look on the corals: another specimen of the same species came back 459 times after a miss and 1,877 after a right answer (survey B §7). Not as a test per player | Enough devices with repeated meetings of one species: the form of rule L11's default (about 1,500 such answers from at least 5 players with 100 each) |
| The directional pull at a species | Do the wrong answers on one species go to another branch more than its genus's do? Counted by distinct players | Descriptively for a few species (reading 0); not as a test | With the pooled species part |
| ω per tag, and Δω at nodes | REE-85's design run again, with the five tags the admin's analysis does not read yet; then tag × the depth asked | The ease's one slope, yes (done); the corals' view, quality and sharpness, each level with 160 answers or more from 12 devices or more (survey B §5). One fish tag at a time, no. Tag × depth, no: 168 fish answers at genus rank, 4 at species rank, and no question asks one photo at two depths | REE-105's, per subject; for tag × depth, answers below the family or the genus must first exist |
| ι | The same model with and without a ceiling per photo, shrunk to 1; described first as the success of strong players by band of ease | For the fish at family rank, REE-85's follow-up already found experts answering the hard photos well: no sign of a ceiling there. Deeper ranks and corals: no | Enough answers by players with a high knowledge part on photos of low ease, per subject |
| The set rule (minimum against mean plus a constant) | REE-255's scripts with one more arm | Not yet: 1,446 coral answers on two or three photos exist, but the photos' own parts rest on 4 answers each at the median, and REE-255 could not tell one offset from three | REE-255's own: 2,000 coral answers of at least 10 players after the REE-254 fix |
| σ_o against σ_x, and the player's term at the specimen | Observations with two photos or more, each answered alone; another photo of a specimen already met | No: 7 fish observations and 5 coral colonies qualify [doc: REE-252 §4]; 16 such returns in the log (survey B §7) | After other framings of one observation enter play (REE-257) |
| A per-player slope on conditions (section 9, role 3) | A random slope per player on the conditions part, held-out | No | REE-105's, with at least 10 players of 100 answers or more each |
| Transfer by band of conditions | First meetings of a specimen, right against expected, by band of the conditions part | Partly for the fish (the ease bands of "The judged ease weight, measured"); it was not split by first meeting | REE-58's |

### 11.5 What stays a hypothesis

- Every line of section 4.2. The strongest claims by the evidence: the levels (4.1) and that the photo's cost depends
  on the node asked (4.3). The weakest: the minimum rule for a set (4.6) and the ceiling's form (4.5).
- **Additive or a slope.** This study shifts the evidence by the conditions part. The image-labelling models scale it
  instead [source: Whitehill et al. 2009; Welinder et al. 2010, abstracts]: poor conditions would then cost more the
  closer the alternatives are, which is also what Pierre's wide view and the mushroom corals' teeth suggest. The log
  could tell by whether a condition's cost grows with the closeness of the alternatives. It is left to S5 and the
  synthesis.
- That one skill is enough on the player's side for poor conditions (section 7).
- That centring a tag on its taxon's usual value reproduces the typical look (4.3): shown in direction only.
- That the species the players missed is *H. fralinae*, and that its cues differ as section 6 reads them from one
  factsheet: nobody looked at the photos for this study.
- That a still photo errs on the easy side of a dive (section 7).
- The order of events of "today, step by step" (section 6): read from the code and the docs, not replayed.

### 11.6 Where this study is unsure

- **It may hold too many parts for the data.** Four levels, effects hung from nodes, a ceiling. Each has a value at
  which it vanishes, so the cost is in the reference document's length and in the estimation's design, not in what
  players meet. Rule L11's "simplest algorithm that works" still asks whether the ceiling and the set rule earn their
  place before the log can show it; section 4.5 and 4.6 each give the leaner alternative.
- **The surveys came after the body.** Their figures were added where they bear; the argument was built without them
  and was not rebuilt. Survey B counts devices, not players, and only since 2026-11-08.
- **No source read for this study is about our case**: genus-level naming of reef organisms from photos by trainees.
  The nearest are plant genera of dissimilar species (through survey C), rock types, bird experts, crowd labelling of
  images and citizen-science camera traps.

## 12. Forks and questions for Pierre

Not asked in chat (Rule 0). None blocks another sub-study tonight.

**Forks for the synthesis** (between the passes, his to settle only if they differ):

1. The knowledge sum goes on below the node asked (this study), or stops at it (the plan's guess under F2).
2. A ceiling ι in the prediction (this study), or one difficulty and a hand-kept list.
3. The most legible photo of a set (this study), or the mean and a constant the sheet fits.
4. Conditions shift the evidence (this study), or scale it.
5. Descriptor effects hung from nodes (this study), or one effect per descriptor for the whole subject.

**Questions that would be numbered:**

1. **A species or a kind inside the unit asked: does the player get to see it?**
   - (a) It is in the model *and* named in the feedback after an answer ("this is the other Heliofungia, the one with
     fine teeth that is taken for a Fungia"), with a cue line per marked node.
   - (b) In the model only: the engine knows the species is unlike its genus, the player is told nothing new.
   - (c) No: the unit asked stays the finest grain; such species are handled by curation.
   - **Recommended: (a).** The 18:35 loop is players applying what the game taught them; without the line they can
     only learn the photo. It adds coral content below the genus, which is IMR-owned (rule C1), so it is yours.
2. **What counts as poor observation conditions in the game?**
   - (a) Natural poor photos only, by their judged tags.
   - (b) Those, and the presentation (a photo shown small or briefly), studied as formats.
   - (c) Those, and generated degradations of good photos (rule L15 parks them).
   - **Recommended: (a) for the reference model, (b) as a question S5 keeps, (c) parked** but named, because it is the
     only source that shows one specimen at several doses.
3. **Is "a coordinate of the measure, not a thing the engine chooses" what you mean by a descriptor not being the
   variable?** (section 9)
   - (a) Yes: predictors, and what exams and the objective must cover.
   - (b) Predictors only: the exam draws as the game does.
   - (c) More: the engine should target conditions on purpose as a player progresses.
   - **Recommended: (a)**, and (c) only if the log shows players differ on conditions beyond their level.
4. **The second Heliofungia species itself** (content, yours and IMR's). Three readings: it is a true member that looks
   unlike its genus (keep it, with its line: question 1); the label of some observations is wrong; or the sources
   disagree (Corals of the World keeps it in *Fungia*) and the IMR lecture's side decides. This study cannot tell which.
   **Recommended: the reading 0 of section 11.4 first**, a read-only description, before any change; and no curation
   by an agent (rule A1).
5. **The shares of species and kinds in what "learned" means** (W, section 4.4): the stock as it is, the field around
   the instance, or equal shares. It is S1's question; this study only shows that it changes how much a rare, atypical
   species should weigh, and so how often it should come.

## 13. What was not done

- No answer log was read, nothing was fitted, nothing was simulated, no photo was looked at or judged (rule P7).
- The coral curation was not replayed, so the coral counts are on the committed lists, not on what is in play.
- The other sub-studies, the other team's documents and REE-395's comment thread were not opened.

## 14. References

Outside sources, with how far each was read tonight. "Abstract" means the abstract or a record of it, through a search
summary; nothing below was read in full unless it says so.

- Barton, M. A., & Lord, F. M. (1981). An upper asymptote for the three-parameter logistic item-response model. ETS
  research report (RR-81-20; another record says 80-20). Record only.
- Battleday, R. M., Peterson, J. C., & Griffiths, T. L. (2020). Capturing human categorization of natural images by
  combining deep networks and cognitive models. *Nature Communications* 11, 5418.
  https://doi.org/10.1038/s41467-020-18946-z Abstract.
- Corals of the World (Veron, Stafford-Smith, Turak & DeVantier), factsheet *Fungia fralinae*.
  https://www.coralsoftheworld.org/species_factsheets/species_factsheet_summary/fungia-fralinae/ The "Characters",
  "Colour" and "Similar species" lines, at the page.
- Ernst, M. O., & Banks, M. S. (2002). Humans integrate visual and haptic information in a statistically optimal
  fashion. *Nature* 415, 429-433. From memory.
- GBIF and the Australian Faunal Directory, records of *Heliofungia fralinae* (Nemenzo, 1955).
  https://www.gbif.org/species/7742961 Search summary.
- Geirhos, R., Medina Temme, C. R., Rauber, J., Schütt, H. H., Bethge, M., & Wichmann, F. A. (2018). Generalisation in
  humans and deep neural networks. *NeurIPS 2018*. https://arxiv.org/abs/1808.08750 Abstract.
- Gittenberger, A., Reijnen, B. T., & Hoeksema, B. W. (2011). A molecularly based phylogeny reconstruction of mushroom
  corals (Scleractinia: Fungiidae) with taxonomic consequences and evolutionary implications for life history traits.
  *Contributions to Zoology* 80(2), 107-132. https://repository.naturalis.nl/pub/376596/ Abstract page; the repository's
  Fungiidae note read more of it.
- Hagen, S., Vuong, Q. C., Scott, L. S., Curran, T., & Tanaka, J. W. (2014). The role of color in expert object
  recognition. *Journal of Vision*; the same group's "The role of spatial frequency in expert object
  recognition" (*Journal of Experimental Psychology: Human Perception and Performance*, 2016) and a summary line in
  their 2023 *Scientific Reports* paper. Search summaries.
- Hornsby, A. N., & Love, B. C. (2014). Improved classification of mammograms following idealized training. *Journal of
  Applied Research in Memory and Cognition*. Abstract, on a mirror; the volume was not checked.
- iNaturalist (2024). Observation accuracy experiments (v0.1 to v0.3), its own blog.
  https://www.inaturalist.org/blog/90263 Search summary; not peer reviewed.
- Loken, E., & Rulison, K. L. (2010). Estimation of a four-parameter item response theory model. *British Journal of
  Mathematical and Statistical Psychology* 63(3), 509-525. Abstract.
- Nosofsky, R. M., Sanders, C. A., Gerdom, A., Douglas, B. J., & McDaniel, M. A. (2017). On learning natural-science
  categories that violate the family-resemblance principle. *Psychological Science* 28(1), 104-114. Abstract.
- Nosofsky, R. M., Sanders, C. A., Zhu, X., & McDaniel, M. A. (2019). Model-guided search for optimal
  natural-science-category training exemplars: a work in progress. *Psychonomic Bulletin & Review* 26, 48-76.
  https://doi.org/10.3758/s13423-018-1508-8 Abstract of the working version; the published title differs between
  records.
- Palmeri, T. J., & Nosofsky, R. M. (1995). Recognition memory for exceptions to the category rule. *Journal of
  Experimental Psychology: Learning, Memory, and Cognition* 21, 548-568; Sakamoto, Y., & Love, B. C. (2004). Schematic
  influences on category learning and recognition memory. *Journal of Experimental Psychology: General* 133(4),
  534-553. Secondary descriptions.
- Pashler, H., & Mozer, M. C. (2013). When does fading enhance perceptual category learning? *Journal of Experimental
  Psychology: Learning, Memory, and Cognition* 39. https://doi.org/10.1037/a0031679 Abstract.
- Rosch, E., & Mervis, C. B. (1975). Family resemblances: studies in the internal structure of categories. *Cognitive
  Psychology* 7, 573-605. https://doi.org/10.1016/0010-0285(75)90024-9 Abstract.
- Santos-Fernandez, E., & Mengersen, K. (2021). Understanding the reliability of citizen science observational data
  using item response models. *Methods in Ecology and Evolution*. https://doi.org/10.1111/2041-210X.13623 Abstract (the
  repository cites its arXiv version, 2003.06966).
- Welinder, P., Branson, S., Belongie, S., & Perona, P. (2010). The multidimensional wisdom of crowds. *NIPS 2010*.
  https://papers.nips.cc/paper/4074-the-multidimensional-wisdom-of-crowds Abstract.
- Whitehill, J., Ruvolo, P., Wu, T., Bergsma, J., & Movellan, J. (2009). Whose vote should count more: optimal
  integration of labels from labelers of unknown expertise. *NIPS 2009*.
  https://proceedings.neurips.cc/paper/2009/hash/f899139df5e1059396431415e770c6dd-Abstract.html Abstract.
- The meta-study's surveys, on their PR branches (not on `main` when this was filed): survey A, the engine's inventory
  (PR #1804); survey B, what the answer log holds (PR #1803: every figure marked "survey B" here is its count, read by
  it on 2026-12-04 at 21:06 Manila, not re-read); survey C, comparable systems (PR #1802: Johns, Mac Aodha and Brostow
  2015, Mettler and Kellman 2014, Rimoin et al. 2015 and Mac Aodha et al. 2018 are cited here from its rows, with the
  reading status it gives each).
- In the repository's notes, with their own status there: docs/reference/lit-componential-difficulty.md (the random
  item models, Mislevy 1988, Pliakos et al. 2019, the testlet form, the shared-surprise rule);
  docs/reference/lit-photo-memory.md §2.2 (old against new exemplars); the plan's section 10 (Raviv, Lupyan and Green
  2022; Mac Aodha et al. 2018), not read again here.
