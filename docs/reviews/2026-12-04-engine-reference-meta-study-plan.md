# The engine's reference model: the meta-study's framework and plan (2026-12-04, Fable)

**Status: a plan (docs only, REE-395).** It changes no code, no sheet tab and no rule, and it decides nothing. Pierre
chooses the plan (section 8); each sub-study then becomes a sub-issue of REE-395. Written on 2026-12-04, about 20:30
Manila, against `origin/main` at `2cf494bd`. It was first launched as the full reference model, and redirected at
19:39 to the framework and plan of a meta-study.

**What is decided, and what is not.** Pierre decided the method (2026-12-04 19:37 and 19:39 Manila): a reference
document for the engine, built as a meta-study of sub-studies, Fable and Astra in parallel. His four points of 19:37
are, in his words of 19:40, «des précisions que j'apporte, mais qui sont pas forcément valables, qui nécessitaient
d'être digérées et évaluées». This plan treats each as a hypothesis, says where it agrees and differs (section 3), and
names the sub-study that settles it.

**Labels (rule W11).** [Pierre, time]: his dated words, quoted from REE-395 or REE-374. [rule X]: a standing rule.
[code]: read at `2cf494bd`. [doc]: a document of the repository. [lead]: an outside source named as a lead for a
sub-study, with how far it was checked: "repo" (already cited in a repository note, which says how far it was read
there), "search" (a search summary or abstract read today), "memory" (cited from memory, to verify at the source by
the sub-study). [hypothesis]:
this plan's own reasoning, to be tested. No player is named (rule D2).

## 1. The summary (two minutes)

1. **The framework** (sections 3 to 5) is short on purpose. It gives the sub-studies one vocabulary and one skeleton,
   and marks every symbol with the sub-study that must settle it.
   - **The objective**: the player's success on specimens never seen, over the whole time they keep playing. Fun and
     engagement decide how long and how well they keep playing. How the two combine is open (three forms, section 3.1).
   - **The universe**: a question is a set of photos, a set of alternatives, a key and a response procedure. The
     taxonomic unit, the observation, the photo, the alternatives and the format are choices. View, zoom, judged ease
     and phase describe a photo. The route is a reason for a question, not a dimension of it [hypothesis].
   - **The skeleton**: one tree per subject, of any depth, extended below its taxa by the observation and then the
     photo. Every node carries a pooled difficulty part and a per-player part. One prediction for every format, one
     rule to share an answer's surprise, one value for a candidate question. Today's scorer is its two-level case.
2. **Ten sub-studies** (section 6): three surveys that gather facts (the engine's inventory, what the log holds, what
   comparable systems do) and seven structural studies (the objective and its measures; the tree; the specimen and the
   photo; memory and re-exposure; formats, alternatives and evidence; the path; the selection policy).
3. **The order** (section 7): the surveys first, in parallel, then five structural studies in
   parallel, then two forks put to Pierre, then the path and the policy, then the synthesis. The shadow measurement of
   REE-377 keeps running throughout.
4. **Five questions for Pierre** (section 8): the size of the decomposition; when he settles the forks; which standing
   rules the studies may challenge; an interim fix for the missed photos that come back; an outside measure of
   learning.

## 2. What was read, and how

- **Linear** (2026-12-04, 19:40 to 20:10 Manila): REE-395 twice (before and after the scope change) with its three
  comments, the integrator's view of 19:45 included; REE-374's comments of 2026-12-02 to 12-04; the descriptions of
  REE-26, REE-28, REE-55, REE-83, REE-101, REE-105, REE-136, REE-191, REE-245, REE-248, REE-252, REE-257, REE-362,
  REE-377 and REE-393. Other issues named below (REE-27, REE-78, REE-112, REE-194, REE-253, REE-255, REE-373, REE-386)
  are cited from those texts and were not opened.
- **Docs**: AGENTS.md, docs/INTEGRATOR.md "Which models carry a study", rules L1 to L15 and S1 to S3, docs/LEARNING.md
  ("What each number measures" to "Selection in shadow", "Comeback after a break", "One contrast queue", the species
  level, "The rank share", "A level opens in a group", "Pooled statistics" to "Photo memory"), the REE-374 study
  (docs/reviews/2026-12-02-question-selection-study-fable.md), the compound formats plan, the offsets design note of
  REE-393, docs/reference/lit-photo-memory.md and lit-componential-difficulty.md.
- **Code** at `2cf494bd`: `core/ability.js` (`scoreStep`, `eloStep`, `levelMove`, `aimOf`), `core/elo.js` (the
  constants, `infoAt`), `core/tree.js` (`LEVELS`), `core/score.js` (`treeScoreTree`), `core/pulse.js`, `model.js`
  (`FORMAT`, `photoSet`, `drawW`, `reachOf`, `weight`, `nextTarget`, the shadow selectors).
- **Outside sources**, public query terms only (rules C2, C7): ten searches today, on machine teaching of visual
  categories, reinforcement learning for instructional sequencing, the hypercorrection effect, variability and
  generalisation, recharging and recovering bandits, natural-science category learning, challenge and engagement in
  educational games, feedback in species-identification training, and tree-based item response models. They are leads
  for the sub-studies, not a review.
- **Not read**: the real answer log (a plan needs none; sub-study B reads it); the Drive documents of earlier outside
  studies; any other pass on this issue.

## 3. Pierre's four precisions, weighed

| His precision (19:37) | This plan's reading | Where it differs, and why | Settled by |
| --- | --- | --- | --- |
| Fun and engagement belong in the objective; variety of formats and units, alternating easier and harder questions | Agreed that the engine must model it. A selection that maximises learning question by question can end in his «juste pénible» | The form matters. A weighted sum "learning + λ × fun" needs an exchange rate λ, which is a hand-set constant. Two other forms need none (section 3.1). The integrator's view of 19:45 fears that fun treated as a means hides its signals; this plan holds that the signals are kept when they are measured as outcomes, whatever the form [hypothesis] | S1 |
| The photo is the variable; view and zoom are its descriptors | Agreed that the engine chooses a photo, never a view | Three additions. The descriptors still enter the model, as what predicts a photo nobody has answered and what a view can identify at a given depth (REE-252). The observation is a level of its own between the taxon and the photo: two photos of one specimen are not two specimens. And a photo alone has no chance of success: the alternatives shown beside it carry as much (the corals' offset for 2 plausible choices is about +1.2 logits, REE-393's table) [hypothesis] | S3, S5 |
| Any number of taxonomic levels, never named ranks | Agreed. The general form is a sum over the nodes of a path, whatever its length (section 5) | Three cautions. A constant per depth is a named rank in disguise, since depth 2 is not the same rank in two subjects: parameters must hang from nodes and be pooled between siblings [hypothesis]. Some groupings are not taxonomic (life stages, sexes, mimicry classes, look-alike groups, growth forms). And today's log can estimate very few levels (the refit of 2026-11-25 measured the coral genus level and nothing for the fish: docs/LEARNING.md "Hierarchical photo Elo"), so the general model must fall back on its two-level case by itself | S2, S3, B |
| "The engine chooses the genus first" is legacy | Agreed for the selection: REE-374 already says the unit should emerge | The unit stays the grain of what players see and earn (bars, exams, the path: rules L4 and L9). A selection with no unit term can also leave a node unasked for long; coverage must then be a stated requirement, not a side effect | S6, S7 |

Two more points of the issue are weighed the same way.

- **«No hand-set constant»** [Pierre, 2026-12-04 06:16, said of one threshold on REE-26; REE-393 and REE-395 widen it
  to their scopes as the integrator's reading]. Taken literally it meets "no statistical tuning on today's few
  players" (REE-55) head on: a number is either set or fitted. Section 4 proposes the way out as three classes of
  numbers, for every sub-study to use [hypothesis].
- **"Hold the target success rate"** (REE-374, decided). The target itself (`core.js` `AIM`, 85% to 75% by level) is a
  hand-set pair of points [code; REE-374 comment of 2026-12-04 06:31 Manila, "Noted, not decided"]. Whether it is a product choice
  Pierre owns, or a value the objective should produce, is S1's first question.

### 3.1 The objective, as far as the plan needs it

- **Learning is transfer** [Pierre, 19:37: «identifier les spécimens qu'il n'a jamais vus»]. Written out
  [hypothesis]: V_p = the chance that player p names a specimen never seen, at the node the field asks for, unaided,
  averaged over the specimens the field brings. The level is a proxy of it [Pierre, 19:27], and so are the
  domain-score bar and the exam [docs/LEARNING.md "The domain-score bar"]. V_p is defined on unseen specimens, so
  recognising a photo already shown is no part of it.
- **The engine's objective** [hypothesis, for S1]: maximise the expected sum of the gains in V_p over the questions the
  player will still answer. The number of questions is not given: it depends on what the game feels like.
- **Three forms for engagement**, which S1 compares:
  1. **Through the horizon.** Engagement is what keeps the player answering, and answering with attention. The value of
     a question is its expected gain, less the chance that it ends the session times what the player would still have
     learned. One currency, no exchange rate; the chance of stopping is measured on the log, not set.
  2. **A term of its own.** Fun is worth something even when it teaches nothing. It needs an exchange rate, and a
     measure of fun to apply it to.
  3. **Constraints.** Learning is maximised inside limits (a tenable success rate, variety, no item again and again).
     Each limit is a threshold someone sets.
- **The two bad corners** the reference document must rule out by construction: every question the most instructive
  one, in a game nobody wants to play; and every question pleasant, in a game that teaches nothing.
- **The constraints the issue lists** are requirements whatever the form: a tenable success rate, progress along the
  path, honest exams (rule L9), no decay with time (rule L1), no manual difficulty selector (rule L3), one path for
  every game (rule L4), one engine (rule S1).
- **What exists to measure engagement** [code; docs/LEARNING.md "What the players say about the difficulty"]: the
  one-tap questions (too easy or too hard, fun, frustration, boredom: `core/pulse.js`), the session's end and what
  preceded it, the return visits, the reports. None enters the engine today.

## 4. Numbers: three classes, for every sub-study

A proposal for what "no hand-set constant" means in practice [hypothesis; it extends REE-393's brief, which allowed
structural constants and replaced thresholds by shrinkage].

| Class | What it is | Examples today | Who sets it |
| --- | --- | --- | --- |
| **Structural** | Follows from the model's own form | The guess rate 1/k; 0 as "no effect before any data" | Nobody |
| **Estimated** | A scale or an effect read from the pooled answers, shrunk toward its structural value while the answers are few, its own spread estimated too | Photo and unit difficulty; after REE-393, the format and memory offsets | The data. With few players it stays at its structural value, so nothing is tuned on them |
| **Declared** | A choice about what the game should be, which no data can make | Candidates: the aim, how strict an exam is, what counts as learned | Pierre. Few, named in one list, each with the measure that could later inform it |

Every other number is legacy. Sub-study A lists all of them and each structural sub-study says, for those in its part,
which class they move to or why they disappear.

## 5. The universe of questions and the skeleton

### 5.1 The dimensions, sorted

| Kind | Dimension | Note |
| --- | --- | --- |
| **Choice** | The observation and its photo or photos | One specimen. Several photos shown together are one stimulus (rule P4) |
| | The node asked | Any node above the observation, at any depth: the "taxonomic unit" |
| | The alternatives | Names, photos or relation values offered beside the key. They carry the depth asked, the traps and the number of plausible choices |
| | The format | The response procedure: choose a name, type it, choose a photo, judge a relation, match several, walk down the tree; and the name form (common, scientific) |
| **Descriptor** | Of a photo: view, zoom or framing, judged ease, life stage, sex or colour phase, tags, crop | They predict its difficulty and what it can identify. Never chosen for themselves |
| | Of a node: its commonness, its declared look-alikes, its key group or growth form | Non-taxonomic groupings enter here, or as levels: S2 decides |
| | Of a format: the number of choices, the number of stimuli, the steps | |
| **The player's state** | What the player knows at each node; the global level; the history with each photo, specimen and pair; false alarms; the session (recent results, what was just asked, time since the last visit) | With its uncertainty |
| **Pooled** | Difficulty at each node, specimen and photo; closeness of each pair; the effect of each format and descriptor; the spreads of all these | Shared by every player, estimated with shrinkage |
| **Context** | The route (ordinary, after a mix-up, opening, comeback, exam, custom, live) | A reason and a set of limits on the candidates [hypothesis]. The issue lists it as a choice variable; S7 settles it |

### 5.2 The skeleton of the formulation

Notation only, so that the sub-studies write in one language. Every line is a hypothesis with an owner.

- **The tree.** A subject is a rooted tree of taxa of any depth. π(n) is the parent of node n, path(n) the nodes from
  the root to n. An observation o hangs from τ(o), the finest node its identification supports. A photo x hangs from
  its observation. path⁺(x) is path(τ(o)) followed by o and x: the photo is the leaf [S2, S3].
- **A question** q = (S, A, a\*, f): stimuli, alternatives, key, format. Any format is a set J(q) of elementary
  judgements, each "on photo x, prefer the true branch a to the alternatives A⁻" [S5].
- **The predicted outcome.**

      P(q right) = G_q + (1 − G_q) · R · ∏_{j ∈ J(q)} σ(η_j)

      η_j = Σ_{n ∈ path(a_j)} δ_p(n)       what the player knows, down to the node asked        [S2]
          − Σ_{n ∈ path⁺(x_j)} β_n         how hard this photo is, from the root down to itself  [S2, S3]
          − κ_p(a_j, A⁻_j)                 how close the alternatives are, pooled and for p      [S5]
          + m_p(x_j)                        what p's history with this photo and specimen adds    [S4]
          + φ_f                             the response procedure                                [S5]

  G_q is the guess rate the alternatives leave, R the recall after a break (rule L1's first exception). The photo's own
  part β_x has a prior mean set by its descriptors, ωᵀz(x) [S3].
- **Today's scorer is the two-level case** [code: `core/ability.js` `scoreStep`; docs/LEARNING.md "One scorer"]:
  path(a) is the global level and the unit asked; path⁺(x) is the unit's offset and the photo; κ_p is the known mix-ups
  term; m_p the photo memory bucket; φ_f the format offset; J(q) has one judgement. The product over judgements is the
  prior Pierre chose for the compound formats as a starting form (REE-362, decision 11 of the build plan).
- **One answer, one surprise.** The difference between the result and P is shared among the parts of η by how
  uncertain each is, on the player's side and on the pooled side alike. This is the rule Pierre decided for the pooled
  side on 2026-11-09 (Q316; docs/reference/lit-componential-difficulty.md §5); extending it to the player's side would
  replace the step sizes of `ELO`, `START` and `levelMove` [hypothesis; S2].
- **The value of a candidate.** U_p(q | session) = the expected gain in V_p from q, plus or less what q does to the
  rest of the session [S1 for the form, S4 for what a repeat is worth, S7 for the rule].
- **The policy.** A rule that draws the next question, or the next few, from candidates sampled over the whole
  universe, inside the limits of the route and the path [S6, S7].

### 5.3 The forks the skeleton leaves open

Each is this plan's guess at where the sub-studies will have to choose; none is a conclusion.

| # | Fork | Owner |
| --- | --- | --- |
| F1 | **Additive or sequential tree.** One sum along the path (above), or one success per step down the tree, multiplied (the walk-down format logs exactly such steps) | S2 |
| F2 | **Where the depth asked acts.** Guess: the difficulty sum always runs down to the photo, so a species that looks unlike its genus is hard at every depth asked; the knowledge sum stops at the node asked; the depth asked acts only through the alternatives | S2, S5 |
| F3 | **One memory along the tree.** Guess: what an answer teaches reaches other photos by their distance in the extended tree (same photo, same specimen, same finest taxon, same node asked). Unit learning and photo memory would be the two ends of one scale, and the middle, which is missing today, is where an atypical species sits | S3, S4 |
| F4 | **What comes back after a miss.** Guess: under a transfer objective, another specimen of the same finest node teaches and tests more than the same photo | S4 |
| F5 | **Formats or alternatives.** Guess: the offsets of "2 or 3 plausible choices" (about +1.2 logits on the corals, REE-393's table) measure how far the wrong choices are, not a format | S5 |
| F6 | **Several photos of one specimen shown together**: the mean of their difficulties plus a fixed penalty for one alone (today, `PICKD.SINGLE`), or a rule that follows from combining evidence | S3 |
| F7 | **A target or a value.** Select by distance to a target chance (today; both shadow selectors), or by an expected gain that is small at both ends by itself | S1, S7 |
| F8 | **The next question or a series** [Pierre, 19:27: «les questions, la série de questions, ou la question suivante»] | S7 |

## 6. The sub-studies

**Why this cut.** A surveys/structural split first, because INTEGRATOR "Which models carry a study" gives them
different models. The structural studies are then cut where the literatures and the interfaces separate:

- The model of prediction is cut by region of the tree (the taxa, S2; the specimen and the photo, S3), not by side
  (player, item). The two sides must share one algebra of the tree, so a study per side would risk two formalisms that
  do not fit. The two regions meet at one clean point: where a specimen hangs from a node.
- Memory and re-exposure (S4) is apart because it is the part the players' reports of 18:35 name, with a literature of
  its own, and because an interim fix may come from it before the reference document.
- Formats, alternatives and evidence (S5) is apart because it holds what an answer proves, for which REE-26 and
  REE-362 already wait.
- The path (S6) is apart from the policy (S7) because the path says which questions exist for a player now, under
  rules Pierre has decided one by one, while the policy chooses among them. Section 8 offers a leaner cut.

**Common to every structural sub-study** (the brief gives the goal, the context, the constraints and the output, never
the steps: INTEGRATOR "Fable 5.2, the second view"):

- It uses section 5's notation and says where it breaks it, and why.
- It weighs Pierre's precisions that touch its part as hypotheses, and may disagree with them and with this plan.
- It ends with: what it assumes of the other sub-studies; the numbers of its part by class (section 4); what each
  open issue of its part becomes; how the real log would judge each choice, with its gate (rules L11, L12, players as
  the unit); what stays a hypothesis.
- It fits no value on today's players, builds nothing, and names no player.
- Its Fable pass is a docs-only PR in docs/reviews/, "Part of" its sub-issue. Its Astra pass is a Drive document, with
  the two phases of INTEGRATOR "Astra". The passes are blind to each other.

Models: **Opus** for a survey (a mechanical study); **Fable and Astra in parallel** for a structural one.

Effort, from the project's merged study PRs (`tools/effort.py`: agent time from the first commit to green checks, so the
reading before the first commit is left out, and it is the longer part of a study):

- a survey: comparable to #1506, #1541, #1570, #1708, #1710: median 14 min (range 10 min-31 min);
- a structural study's Claude pass: comparable to #1537, #1623, #1666, #1694, #1713: median 14 min (range 9 min-15 min);
- an Astra run is launched by Pierre himself; INTEGRATOR "Astra" gives his own measure of what one costs him.

### A. The engine as it is: inventory (survey, Opus)

- **Question.** What does the engine hold today, part by part?
- **Method.** Read the code and docs/LEARNING.md at one commit. No log.
- **Deliverable.** Four tables: every number with its value, its place, what reads it and its class today (section
  4); every state variable of a player and every pooled statistic; every route with what decides it; every field an
  answer logs. Then each open engine issue of REE-395's list against the part it touches.
- **Depends on** nothing. **Feeds** every other sub-study.

### B. What the log can and cannot estimate (survey, Opus)

- **Question.** For each part of the skeleton, how many answers and players does the log hold?
- **Method.** A read-only reading of the Answers and Events tabs through the connector (rule L12; "Privacy" of the
  agent brief), pseudonymised and deleted after. Counts only, no fit.
- **Deliverable.** Counts per node at each depth, per observation and per photo; per format and per kind of
  alternatives; repeats of a photo, a specimen and a pair after a miss, by lag and by what followed; sessions, their
  ends and what preceded them; the one-tap answers; players by number of answers. One line per part of the skeleton:
  estimable now, at a named gate, or not logged.
- **Depends on** nothing. **Feeds** every structural sub-study, and gives Astra the figures it cannot read itself.

### C. What comparable systems do (survey, Opus)

- **Question.** For each part of the engine, what do systems close to ours do, and what did they measure?
- **Leads.** Adaptive practice with an Elo and a target rate: the Masaryk geography system and Math Garden [lead,
  repo]. Memory schedulers: Duolingo's half-life regression and Birdbrain, Anki's FSRS [lead, repo]. Perceptual
  learning modules for visual categories (Kellman's adaptive sequencing, used for dermatology and histopathology)
  [lead, search]. Machine teaching of visual categories to people: Singla et al. 2014 [lead, memory]; Johns, Mac Aodha
  and Brostow 2015; Mac Aodha et al. 2018, which adds an explanation to the feedback [lead, search]. Species
  identification trainers and quizzes (the birdsong quiz study of 2023 in *PeerJ*; feedback studies in citizen
  science) [lead, search]; knowledge-space systems such as ALEKS and rated-puzzle trainers [lead, memory].
- **Method.** Published descriptions only, public query terms, each row labelled with how far its source was read.
- **Deliverable.** One table, a row per system: its objective, its learner and item model, any hierarchy of skills,
  how it treats repeats and missed items, its formats, its selection rule, how it measures engagement and learning,
  and what it found.
- **Depends on** nothing. **Feeds** every structural sub-study.

### S1. The objective, and how learning and engagement are measured (Fable and Astra)

- **Question.** What exactly does the engine maximise, in which form do fun and engagement enter (section 3.1), and
  what does it measure each with?
- **Must settle.** V_p and the field's distribution of specimens; the proxies of transfer and their honesty (answers
  on first-met specimens, exams, the reserve); the form of engagement and, if any, its exchange rate; which engagement
  signals the engine may read; whether the aim is declared or produced (F7); what learning a question causes, as
  opposed to what it reveals.
- **Leads.** Desirable difficulties and the gap between performance during practice and learning (Bjork) [lead,
  memory]. Variability and generalisation: Raviv, Lupyan and Green 2022 [lead, search]. Category learning judged on
  new exemplars: Mettler and Kellman 2014; Kornell and Bjork 2008 [lead, repo]. The target rate and its effect on
  staying and on learning: Papoušek and Pelánek 2015; Papoušek, Stanislav and Pelánek 2016; Pelánek et al. 2017;
  Wilson et al. 2019 [lead, repo]. Challenge and engagement in a game at scale: Lomas et al. 2013 [lead, search].
  Motivation in games: self-determination theory (Ryan, Rigby and Przybylski 2006), flow, the peak-end rule [lead,
  memory]. What the reward is in sequencing studies: Doroudi, Aleven and Brunskill 2019 [lead, search].
- **Method.** Literature and logic; B's figures on sessions and one-tap answers; no fit.
- **Deliverable.** The objective in one formula and in one paragraph for decisions; the measures of each term with
  what they cannot say; the options for Pierre on the form and on the aim.
- **Depends on** A, B, C. **Feeds** S4 (what a repeat is for), S6, S7.

### S2. The tree: what the player knows and how hard things are, at any depth (Fable and Astra)

- **Question.** How are a player's knowledge and the pooled difficulty written on a tree of any depth, so that an
  answer at one node informs the others, with no named rank?
- **Must settle.** F1 and F2; how parameters are pooled between siblings and across depths without a constant per
  depth; non-taxonomic groupings as levels or as descriptors; the global level as the root; a node never asked; how
  knowledge moves with answers under rule L1 (no time decay), with its uncertainty; the false alarm of rule L2 at any
  depth; how the model falls back to today's two levels when the data are thin.
- **Leads.** Random-item and nested item-family models, cross-classified models, the hierarchical Elo, testlets, the
  split of one result among additive parts (all in docs/reference/lit-componential-difficulty.md) [lead, repo].
  Tree-based item response models: De Boeck and Partchev 2012, after Tutz's sequential model [lead, search].
  Expertise and the level of naming: Tanaka and Taylor 1991 [lead, repo]. Ratings under adaptive selection:
  Bolsinova et al. 2025 [lead, repo]. Shrinkage with its spread estimated: Efron and Morris 1975; Gelman 2006 [lead,
  repo, in REE-393's note].
- **Method.** Literature and logic; the formulation checked by hand on three trees of different depth (the corals,
  the fish, the sea slugs) and on today's scorer as its special case; B's counts for what is estimable.
- **Deliverable.** The formulation of δ and β on the tree, with its update rule; its special cases; what `LEVELS`,
  `from`, `levelMove` and Q316's components become.
- **Depends on** A, B, C. **Feeds** S3, S5, S6, S7. Its fork F1 is put to Pierre before the second wave.

### S3. The specimen and the photo, atypical ones included (Fable and Astra)

- **Question.** What does the model hold below the taxa: for an observation, for each of its photos, and for a
  specimen that looks unlike its taxon?
- **Must settle.** The observation as a level; what "atypical" means and at which node it sits (a species within its
  genus, a specimen within its species), pooled and for one player; the descriptors as predictors and what each view
  can identify at each depth asked (REE-252); what a duplicate photo is (REE-257); F6; a photo nobody has answered;
  the judged ease (REE-245) and photo features (REE-105) in this frame.
- **Leads.** Item covariates and collateral information (Mislevy 1988; the LLTM with an error term) [lead, repo].
  Typicality (Rosch and Mervis 1975) [lead, memory]. Natural-science categories whose members are dispersed, and
  training by subtype: Nosofsky, Sanders and McDaniel 2017 to 2019, on rock categories [lead, search]. Combining
  several cues (Ernst and Banks 2002) [lead, memory]. Species and site difficulty in citizen-science identification
  (Santos-Fernandez and Mengersen) [lead, repo]. The project's own notes: the coral view offset, the Fungiidae zoom
  levels, the judged-ease scale [doc].
- **Method.** Literature and logic; B's counts per observation and per view; the *Heliofungia* report of 18:35 as the
  worked case, from what the issue says of it.
- **Deliverable.** The formulation below τ(o); a definition of atypical the engine can compute; what the content side
  would need (a species or a subtype named on an observation, a feedback line).
- **Depends on** A, B, C; S2 softly (where a specimen hangs). **Feeds** S4, S5, S7.

### S4. Memory, spacing and what comes back after a miss (Fable and Astra)

- **Question.** After an answer, right or wrong, what should come back, when, and in which form: the same photo,
  another photo of the same specimen, another specimen of the same taxon, or the pair side by side?
- **Must settle.** F3 and F4; what a miss means when the player is sure of the answer; the memory term m_p with its
  lag (rule L1's second exception; REE-101); spacing counted in answers; mixing or grouping look-alikes; what the
  feedback after a miss must show; when more of the same practice stops helping; the Again and its queue.
- **Leads.** The memory models of docs/reference/lit-photo-memory.md, which already calls today's weight on a missed
  photo "a side effect, not a decision" [lead, repo]. Missed items returning after an enforced delay: Mettler, Massey
  and Kellman 2016 [lead, repo]. Errors made with high confidence are corrected more often after feedback: Butterfield
  and Metcalfe 2001 [lead, search]; whether this holds for visual categories with exceptions is the question to check.
  A broad range of examples against focused sets: Nosofsky et al. 2019 [lead, search]. Interleaving by similarity:
  Brunmair and Richter 2019 [lead, repo]; Carvalho and Goldstone 2014 [lead, memory]. Retrieval practice and its
  effort: Roediger and Karpicke 2006; Pyc and Rawson 2009 [lead, memory]. Wheel-spinning: Beck and Gong 2013 [lead,
  repo]. An explanation in the feedback: Mac Aodha et al. 2018 [lead, search].
- **Method.** Literature and logic; B's table of repeats after a miss.
- **Deliverable.** The rule for a return, as a consequence of the objective or as a stated exception to it; the
  memory term's form; a short separate note on an interim fix for the missed-photo weight (section 8, question 4).
- **Depends on** A, B, C; S1 softly (what a repeat is for); S3 softly (the specimen level). **Feeds** S7.

### S5. Formats, alternatives, and what an answer proves (Fable and Astra)

- **Question.** For any format, what is the chance of a right answer, and what does each possible answer say about
  each thing shown and each thing offered?
- **Must settle.** The elementary judgement; the guess rate from the alternatives; κ and how far apart two nodes are
  (the tree, the declared look-alikes, the players' mix-ups); F5; choosing a name, typing it, choosing a photo, judging
  a relation; the name form; the compound formats as products, and how a miss is shared among their parts without set
  weights; the wrong answer across ranks (REE-26); the false alarm (rule L2); what the offsets of REE-55 and REE-393
  measure.
- **Leads.** Response models that keep the wrong choices: Bock 1972; Thissen and Steinberg 1984; the similarity-choice
  model (Luce 1959; Nosofsky 1986) [lead, memory]. Signal detection for false alarms (Snodgrass and Corwin 1988)
  [lead, repo, rule L2]. Conjunctive models: Whitely 1980 [lead, repo]. The number of options set from the target:
  Papoušek, Pelánek and Stanislav 2014 §5.3, and its measured effect in Pelánek et al. 2017 [lead, repo]. Wrong
  choices that compete teach more: Little and Bjork 2015 [lead, memory]. The project's two studies of REE-362 and
  their comparison [doc; Drive].
- **Method.** Literature and logic; each format of the game and of the Lab written as a set of judgements and checked
  against the decisions of the compound formats plan, which stay as starting values.
- **Deliverable.** The response model for every format in one form; the table of what each answer moves; what the
  numbers of REE-362 (the link weight, the step weights, the forced miss) become.
- **Depends on** A, B, C; S2 softly (what a node carries). **Feeds** S6, S7.

### S6. The path: which questions exist for a player now (Fable and Astra, second wave)

- **Question.** When the unit is no longer chosen first, what do opening a unit, opening a level, the exam, the
  reserve and "learned" become: mechanisms of their own, or consequences of the selection under stated requirements?
- **Must settle.** The set of candidates at a given moment; progress along the path as a requirement; the exam's
  honesty and its photos (rule L9; REE-248); a level below another and its share (REE-191's finer ranks); the first
  questions of a new player; how each decided rule (L4, L5, L7, L9, "a level opens in a group") is kept, restated or
  put back to Pierre.
- **Leads.** Mastery criteria: Pelánek and Řihák 2017 [lead, repo]. What is ready to be learned next: knowledge space
  theory (Doignon and Falmagne) [lead, memory]. Progress-driven choice among activities: Clement et al. 2015 [lead,
  repo]. Mastery learning (Bloom 1968) [lead, repo].
- **Method.** Logic on the decided rules; the outcomes of S1 and S2.
- **Deliverable.** The path as limits on the universe, rule by rule, with what stays, what is restated and what needs
  Pierre.
- **Depends on** S1, S2, S5. **Feeds** S7 and the synthesis.

### S7. The selection policy: the next question or series (Fable and Astra, second wave)

- **Question.** Given the prediction, the objective and the path, by what rule is the next question, or the next few,
  drawn?
- **Must settle.** F7 and F8; how candidates are sampled over the whole universe within a phone's answer cost
  (`tools/answercost.js`); how variety arises (from the value itself, from the engine's uncertainty, or from a
  measured wear of repetition); coverage of every node; the closed loop on the realised rate; what a route is; how
  the pooled ratings stay sound under the selection; the reading of the shadow selectors (REE-377) as an input.
- **Leads.** Selection by predicted success and the closed loop: Papoušek et al. 2014; Papoušek and Pelánek 2015;
  Klinkenberg et al. 2011 [lead, repo]. Selection under several requirements and exposure control in adaptive tests:
  van der Linden 2005; Stocking and Swanson 1993; Sympson and Hetter 1985 [lead, repo]. Planning a sequence, and how
  often it beat a simple rule: Rafferty et al. 2016 [lead, memory]; Doroudi, Aleven and Brunskill 2019 [lead,
  search]. Choices whose worth comes back with rest, and repetition that wears: Immorlica and Kleinberg 2018; Yancey
  and Settles 2020, on Duolingo's reminders [lead, search]. Drawing by the chance of being best (Thompson sampling)
  [lead, memory]. Choosing teaching images for people: the machine-teaching papers of C [lead, search].
- **Method.** Literature and logic; the candidate rules written on the skeleton and compared on what each needs to
  know, what it costs per answer, and how the log could judge it without serving it (the shadow record).
- **Deliverable.** The selection rule, its limits, its fallbacks; what the two shadow selectors are within it; the
  measurement that would choose between rules.
- **Depends on** S1 and S2 (their forks settled), S3, S4, S5, S6. **Feeds** the synthesis.

### What each open issue waits for

| Issue | Sub-study | Issue | Sub-study |
| --- | --- | --- | --- |
| REE-374, REE-377 (selection) | S7 | REE-252, REE-257 (photos of one observation) | S3 |
| REE-26 (a wrong pick across ranks) | S5, S2 | REE-105 (photo features) | S3 |
| REE-55, REE-393 (offsets) | S5, section 4 | REE-245 (the draw by ease) | S3, S7 |
| REE-362 (compound formats) | S5 | REE-248 (the reserve) | S6 |
| REE-101 (memory lag) | S4 | REE-191 (pace, finer ranks) | S1, S6 |
| REE-83, REE-136 (pressing a pair, duels) | S4, S7 | REE-28 (one engine) | S2, A |

No issue is stopped by this plan. Work already decided (REE-55's switch, REE-377's reading) goes on; the reference
document says later what each becomes.

## 7. The order, and the synthesis

1. **Wave 0, at once, in parallel:** A, B and C.
2. **Wave 1, in parallel:** S1 to S5, each by Fable and by Astra, each given this plan and the three surveys. The
   soft dependencies between them are carried by section 5's notation and by each study's list of what it assumes of
   the others. Five Astra runs of Pierre's.
3. **Five comparisons**, one per sub-study, authors hidden from the comparer (INTEGRATOR "Astra"). Each lists where
   the two passes agree, where they differ, and whether a difference blocks the second wave.
4. **Two forks to Pierre** before the second wave (section 8, question 2): the form of the objective (S1) and the form
   of the tree (S2, F1). Everything else waits for the synthesis.
5. **Wave 2, in parallel:** S6 and S7, by Fable and by Astra, given the first wave and Pierre's two answers.
6. **The synthesis**: the reference document, with the six points of REE-395's mandate, by Fable and by Astra, blind
   to each other, from the sub-studies, their comparisons and Pierre's answers. Its rule for what enters:
   - a conclusion both passes of a sub-study reached, which holds against the code and the sources, enters as it is;
   - a difference that matters is checked against the code and the sources, then put to Pierre with both positions;
   - a point the log cannot judge yet enters as a labelled hypothesis, with its measure and its gate;
   - every number of the model is in one of section 4's three classes.
7. **The integrator compares the two syntheses**, authors hidden, names them to Pierre, and he settles the differences.
   The merged document becomes the redesign's reference; docs/LEARNING.md and the rules follow in their own PRs.

**Bounds** [the integrator's caution of 19:45, kept]. Seven structural sub-studies and the synthesis are eight Astra
runs of Pierre's. The plan needs his answer three times: on this plan, on the two forks, and on the synthesis; the
agents' passes between them run in parallel. Each sub-study is capped at what one sitting can read (a short summary
first, then the body). The shadow measurement of REE-377 runs the whole time, so the policy study starts
with real offers to read.

## 8. Questions for Pierre

1. **The size of the decomposition.**
   - (a) As above: three surveys, seven structural sub-studies in two waves.
   - (b) Leaner: S2 and S3 as one study of the model, S6 and S7 as one study of the policy: five structural
     sub-studies, six Astra runs instead of eight. The cost: a larger S2+S3 gives the atypical specimen, which is the
     report that opened this work, less room; and the path's decided rules are argued inside the policy.
   - (c) One pair of full studies, as first launched.
   - **Recommended: (a).** Most of the cost is agent time in parallel; the difference with (b) is two Astra runs.
2. **When you settle the forks.**
   - (a) Two forks after the first wave (the form of the objective; the form of the tree), the rest at the synthesis.
   - (b) Everything at the synthesis; the second wave then writes its conclusions under each branch.
   - (c) Every difference of every sub-study as it comes.
   - **Recommended: (a).** The policy cannot be written without the objective's form, and two questions are few.
3. **Which standing rules the sub-studies may challenge.** The aims of rules L1, L2, L3, L4, L9 and S1 are taken as
   requirements. Their mechanisms and numbers are older than this work (the aim's 85% and 75%, how a unit opens, the
   rank share, the exam's five questions).
   - (a) The aims are fixed; a sub-study may propose another mechanism or number for a rule, with its reason, and you
     decide at the synthesis.
   - (b) The rules are fixed as written; the model is built around them.
   - **Recommended: (a).** Your words of 19:37, «il faut qu'on repense complètement la chose», were said of choosing
     the genus first; (a) would extend that reading to the other mechanisms, which is yours to allow.
4. **The missed photos that come back, before the reference document.** Today a photo shown and never answered right
   weighs about × 1.42 in its unit's photo draw, more than one answered right once (× 0.51), by a side effect of the
   memory offsets [REE-374 comment of 2026-12-04 18:50; docs/reference/lit-photo-memory.md §4].
   - (a) Now, as a small change of its own behind one switch: such a photo never weighs more than a new one. S4 then
     decides the real rule.
   - (b) Wait for S4's interim note (first wave), then decide.
   - (c) Wait for the reference document.
   - **Recommended: (b).** It waits for the first wave. The players' reports also name questions and observations
     coming back, which the pair's Again and the unit draw cause too and (a) does not touch. And each change to the
     served draw starts a new policy version in the shadow record (REE-377), so one considered change is better than
     two.
5. **An outside measure of learning.** You said «on ne sait pas mesurer réellement l'apprentissage du joueur». Could
   IMR's own checks of an RA's labelling (ReefCloud, a supervised dive, a course test) be compared with the game's
   level one day, inside the project's data rules?
   - (a) Yes, S1 may design for it. (b) Not available; S1 works with the game's own measures only. (c) Later.
   - **Recommended: say which is true.** It is the only measure of transfer that does not come from the game itself.

## 9. Where this plan is unsure

- **The skeleton may already lean too far.** Section 5.2 writes one additive sum because today's scorer is one. If S2
  prefers the sequential form (F1), the notation changes for S3 and S5. Each sub-study is therefore asked to say where
  it breaks the notation.
- **The cut may hide interactions.** What comes back after a miss (S4) depends on what a specimen is (S3) and on the
  objective (S1). The plan runs them together and reconciles at the comparison; if their assumptions clash, one short
  extra pass on that point is the remedy INTEGRATOR already names.
- **The log is small.** Most of the general model cannot be estimated on about 10,000 answers and 18 players (the
  figures of REE-393's note, not re-read here). The reference document will mostly be a structure with priors, and a
  list of gates.
- **The leads are leads.** Sources marked "memory" or "search" were not read at the source for this plan.

## 10. References named as leads

Checked today by a search summary or an abstract only, unless the entry says otherwise; "repo" means the source is
cited and described in a repository note, where its own status is given.

- Butterfield, B., & Metcalfe, J. (2001). Errors committed with high confidence are hypercorrected. *Journal of
  Experimental Psychology: Learning, Memory, and Cognition* 27(6), 1491-1494.
- De Boeck, P., & Partchev, I. (2012). IRTrees: tree-based item response models of the GLMM family. *Journal of
  Statistical Software* 48, code snippet 1. https://www.jstatsoft.org/v48/c01
- Doroudi, S., Aleven, V., & Brunskill, E. (2019). Where's the reward? A review of reinforcement learning for
  instructional sequencing. *International Journal of Artificial Intelligence in Education* 29(4), 568-620.
  https://doi.org/10.1007/s40593-019-00187-x
- Immorlica, N., & Kleinberg, R. (2018). Recharging bandits. (The venue, FOCS 2018, is from memory.)
- Johns, E., Mac Aodha, O., & Brostow, G. J. (2015). Becoming the expert: interactive multi-class machine teaching.
  *CVPR 2015*. https://arxiv.org/abs/1504.07575
- Lomas, D., Patel, K., Forlizzi, J., & Koedinger, K. (2013). Optimizing challenge in an educational game using
  large-scale design experiments. *CHI 2013*. https://doi.org/10.1145/2470654.2470668
- Mac Aodha, O., Su, S., Chen, Y., Perona, P., & Yue, Y. (2018). Teaching categories to human learners with visual
  explanations. *CVPR 2018*. https://arxiv.org/abs/1802.06924
- Nosofsky, R. M., Sanders, C. A., & McDaniel, M. A. (2018). Tests of an exemplar-memory model of classification
  learning in a high-dimensional natural-science category domain. *Journal of Experimental Psychology: General*
  147(3); and the same group's "Model-guided search for optimal natural-science-category training exemplars"
  (*Psychonomic Bulletin & Review* 26, 2019) and "On learning natural-science categories that violate the
  family-resemblance principle" (*Psychological Science*, 2017).
- Raviv, L., Lupyan, G., & Green, S. C. (2022). How variability shapes learning and generalization. *Trends in
  Cognitive Sciences* 26(6), 462-483. https://doi.org/10.1016/j.tics.2022.03.007
- Rimoin, L., Altieri, L., Craft, N., Krasne, S., & Kellman, P. J. (2015). Training pattern recognition of skin lesion
  morphology, configuration, and distribution. *Journal of the American Academy of Dermatology*. One author holds
  patents on the method, which the sub-study should weigh.
- Yancey, K. P., & Settles, B. (2020). A sleeping, recovering bandit algorithm for optimizing recurring notifications.
  *KDD 2020*. https://research.duolingo.com/papers/yancey.kdd20.pdf
- From memory, to verify at the source by the sub-study that uses them: Bjork and Bjork on desirable difficulties;
  Bock 1972; Carvalho and Goldstone 2014; Doignon and Falmagne on knowledge spaces; Ernst and Banks 2002; Little and
  Bjork 2015; Luce 1959; Nosofsky 1986; Pyc and Rawson 2009; Rafferty, Brunskill, Griffiths and Shafto 2016;
  Roediger and Karpicke 2006; Rosch and Mervis 1975; Ryan, Rigby and Przybylski 2006; Singla et al. 2014; Thissen and
  Steinberg 1984; Thompson sampling.
- In the repository's notes, with their own status there: docs/LEARNING.md "Research we rely on";
  docs/reference/lit-photo-memory.md; docs/reference/lit-componential-difficulty.md;
  docs/reviews/2026-12-02-question-selection-study-fable.md (section 6 and its references);
  docs/reviews/2026-12-04-offsets-fit-no-hand-set-numbers.md (section 3).
