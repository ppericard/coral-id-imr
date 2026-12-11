# REE-420, study A: one photo intake and sort model for every subject (2026-12-10)

A read-only design study for Linear REE-420 (parent REE-416, project "One engine and one admin for every subject").
It changes no code, no rule, no judgement and no curation. Its questions go to Pierre on REE-420. Study B (Astra) ran
in parallel; this study is blind to it. The REE-420 comments posted after the brief and anything named "study B" were
not read.

Labels (rule W11): **[code]** read at the file and line named, on `origin/main` `fffcff36`; **[measured]** counted by
the scripts in `tools/studies/ree420/`; **[sourced]** read at the public source named, today unless a date is given;
**[repo]** taken from a file of this repository that cites its own source; **[guess]** my reading, which can be wrong.

## Pierre's words (2026-12-10, Manila)

- 06:19 and 06:23, on the two coral-only rules: «Ça, je sens que c'est un vieux truc qui reste et qui n'a jamais été
  corrigé.» «sur les coraux, ça ne fait même pas de sens d'avoir techniquement en fait une vue meilleure qu'une autre,
  puisque pour faire de l'identification sur les coraux, généralement on a besoin de plusieurs niveaux de zoom … la
  règle académique pour l'identification des coraux, c'est d'avoir au minimum une photo large de la colonie plus une
  photo des corallites. Et idéalement aussi une photo intermédiaire.» «ce concept de best … je suis même pas sûr qu'il
  soit pertinent pour les coraux … il serait presque plus pertinent pour les poissons … il faut clairement repenser le
  truc». On Poor: «il faut que ça reste identifiable, mais … ça serait quand même intéressant de voir dans quelle
  mesure on arrive quand même à faire de l'identification sur des photos de pas bonne qualité». «on a le droit de
  faire des exceptions par matière à condition qu'elles soient justifiées. Mais il faut que le moteur derrière soit le
  même».
- 06:35, relayed by the integrator during the study: «Les niveaux de zoom, c'est surtout pour les coraux. Pour les
  poissons, les limaces … il n'y a pas vraiment de question de niveau de zoom … il y a plus de questions d'angle, il y
  a plus de questions de lumière … l'angle par exemple pour les poissons … est beaucoup plus important que pour les
  coraux. Puisque les coraux, généralement, quasiment quel que soit l'angle, on arrive à voir la colonie, les
  corallites. Ce qui n'est pas le cas pour les poissons.»
- 06:36, relayed the same way: «avoir un module de code qui implémente la règle et qui est appelé par tous ces outils,
  plutôt que d'avoir à changer à chaque fois dans chaque outil … c'est à ça que je pense quand je pense homogénéiser,
  modulariser».
- 06:54, relayed the same way, on the fish: «pour les poissons … c'est pas la lumière qui est un critère. C'est la
  lumière, elle est importante parce qu'elle permet de révéler notamment les couleurs et les patterns … Pour les
  poissons, c'est le fait que la lumière révèle les couleurs et révèle les patterns.» So the fish criterion is whether
  the true colours and patterns show, which matters most for the species. Light is what reveals them, and a condition
  of every photo of every subject, not a fish criterion.

What follows from these for this study: the model is built from what each subject's identification needs, not
from one dimension chosen in advance; the engine and the code path are shared, and the axes a photo is described on
may differ by subject, as a parameter of one mechanism or as a declared exception; each rule lives in one module that
every tool calls.

## Summary

- **The differences.** The corals and the tree subjects (fish, sea slugs) share the question draw, the Check draw, the
  duplicate definition and the taxon level a photo is read at. They differ on 18 of the 21 rows from intake to play
  (part 1).
  Five matter most: who decides an `alt`, what happens to a Poor photo, whether a sure photo plays before Publish,
  the scale a photo's quality is judged on, and the auto-sort run itself, which exists twice. Two of the coral-only
  rules rest on no words of Pierre's: `alt` waits (a code comment of #400) and Poor is rejected (an agent's reading of
  85 photos he rejected on 2026-11-03).
- **The model** (part 2). An observation contributes every photo that shows something its other photos do not. `best`
  stops being a gate and becomes an order the engine computes. What "something new" means follows the subject: the
  scale for corals; the angle, the true colours and patterns, and the phase for fish; the angle and the visible
  features for sea slugs. Light is a condition of every photo: it matters by what it reveals. These are
  parameters of two shared mechanisms, the rubric and what a question shows of one observation. Quality is a
  difficulty, never a gate; only what the frame shows keeps a photo out, then the players' answers.
- **Poor on the log** (part 3). Not enough data yet, by the gate declared before the tables: 35 Poor coral photos are
  in play, 16 with 5 answers or more, and 2 devices have 20 answers on them. What exists shows no extra difficulty:
  shown alone, 77.8% right against 80.3% for Fair, and the engine rates them 0.17 logit easier than Fair, an interval
  that holds 0. These 35 are not the photos the auto-sort rejects, which never played.
- **One code path** (part 4). The same photo rule is written up to nine times across JavaScript and Python. Five rule
  modules replace them, called by the admin, the builders, the fetch tools and the tests; the Python tools reach them
  through one Node entry point, batched once per run. Eleven small PRs; the first six remove copies and change nothing
  on screen but the sea slugs' Checks.
- **Four questions for Pierre** (part 5).

## 1. Inventory of differences

"Corals" is the flat subject; "tree" is the fish and the sea slugs. Source: the dated decision the side rests on, or
"none found" when the ledger (`tools/asked.py`), the rules and the decision records hold none and only a code comment
or a tool's header says why. Declared: whether rule S1's tests name the difference
(`tests/subject-neutral.test.js` `FLAGS`, `tests/subjects_parity.test.js`).

### 1.1 Intake

| # | What | Corals | Tree subjects | Source | Declared (S1) |
| --- | --- | --- | --- | --- | --- |
| 1 | Unit and identity accepted | A genus. Research Grade, or in the Philippines the genus confirmed by two people or by the trusted identifier with nobody disagreeing (`tools/fetch_local.py:406` `accepted`, `:52` `EXPERTS`). | A species. Research Grade at the species, or Pierre's own observation identified to the species (`tools/fetch_fish.py:454` `usable_obs`). | Rule P1 (trusted identifier, 2026-11-05); rule S2. | In the rules' text, in no test. Justified: the units are of different ranks. |
| 2 | The level a photo is read at (`ct`) | `tools/fetch_local.py:318` `ct_of`. A photo of an extra genus plays only when Research Grade or his own (`app.js:2200` `gamePhotoOk`, `admin.js:10247` `poolOk`). | The same function (`tools/fetch_fish.py:941` `ct_field`). The player state reads both through `core.js:7558` `stateTaxon`. | Decision record 2026-12-09 "taxon counts when confirmed". | One rule already. |
| 3 | Room at the fetch | Observations waiting per genus and source: 15 near Dauin, 6 Philippines, 6 abroad, 12 photos an observation at most (`tools/fetch_local.py:59`); a Key-only genus only what it lacks (`:468` `key_need`). A candidate set aside for sure frees its room (`:533`, `tools/excluded.py:19`). | Photos per species: 30, plus 10 per phase, 60 at most (`tools/fetch_fish.py:615` `cap_of`); an observation's first photo counts 1, each further one 0.5 (`:475` `obs_cost`); a surprise-only species 5 (`:155`). A sure reject frees its room (`:883` `sure_out`). | Fish: Pierre, 2026-11-05 (Q36), 2026-11-08 (Q226). Corals: the tool's header, none found. | No. |
| 4 | Photos of one observation | All of them, both sides. | All of them. | Fish: Pierre, 2026-11-08; sea slugs: 2026-11-24. | Same. |

### 1.2 The judging fields

| # | What | Corals | Tree subjects | Source | Declared (S1) |
| --- | --- | --- | --- | --- | --- |
| 5 | The record | `data/suggest.json` `cand`: `{v, q, k, fm, m, g, c, u, n}` (`tools/judging_cand.py`). | `fish`, `seaslug`: `{jt, e, k, ph, c, bb, u, n}`, or `{egg}` (`tools/judging_fish.py`). | judging/BRIEF.md; judging/FISH.md "Candidates". | Two shapes behind the `flat` flag. |
| 6 | `best`, `alt`, `dup` | Exactly one `best` per observation **and view** (`tools/judging_cand.py:205`). A `dup` also holds against a photo already live. | Exactly one `best` per observation (`tools/judging_fish.py:382`). A sea slug judgement without `keep` reads `best`. | One definition, Pierre, 2026-11-24 («ok»); its record declares the coral scope, reason rule P2. | In the decision record, in no test. |
| 7 | Views | `v`: colony, close-up, corallites (`autosort.js:52`); a genus may have two levels (`core.js:5255`, `admin.js:7411` `cellView`). A photo sits in its view's list. | No view field. Position 1 of the code is the angle (`p o h t d v`). Every photo sits in one list (`core.js:1606` `views: {wide}`). | Rule P2; judging/GRID.md. | `SUBJECTS` `views` (`core.js:706`) and `flat`. |
| 8 | Quality or ease | Quality 1 to 3. It orders each list, Poor last (`core.js:5291`, `:5329`). It gives no difficulty prior. | Ease 1 to 5 with caps the tool applies (`tools/fish_judge.py` `cap`). It is the photo's prior difficulty within its unit (`model.js:3185`) and sets the reference level (`core.js:1404`). | Corals get the same grid: Pierre, 2026-12-03 (REE-386); not in use yet. | `tests/subjects_parity.test.js:40-43`, with a reason that restates the fact. |
| 9 | Growth form | `fm`, required for a sure add (`autosort.js:109`). It ranks, never filters. | None. | Rule C4. | A coral field, justified by C4. |
| 10 | Several organisms | A boolean `m`: out of the games (`autosort.js:108`, `core.js:5322`); Pierre clears it with `single`. | The count, position 7: `1 s o k x`. `k` and `x` stay out, `o` plays (`autosort.js:201-204`, `core.js:2112` `TREE_COUNT`). | Rule P3; the split, Pierre, 2026-11-09 (Q323). | No. The coral ease code already has the same count (judging/BRIEF.md "The code"); it is not imported. |
| 11 | Set aside for what the frame shows | `g: exclude` is excluded for good; `g: cmp` (a comparison plate) is his (`autosort.js:106-107`). | Flag `a` (out of the water, a screen) and an egg mass are rejected, never excluded (`autosort.js:198`, `:203`). | BRIEF "aside"; FISH.md; SEASLUG.md "Egg masses". | No. |

### 1.3 The sure rule, the run and the caps

| # | What | Corals | Tree subjects | Source | Declared (S1) |
| --- | --- | --- | --- | --- | --- |
| 12 | A sure judgement | `autosort.js:104` `autoSure`. Added: `best` only, Fair or Good, with a view and a form. Rejected: `dup`, several corals, **Poor**. Excluded: `exclude`. **`alt`: his.** | `autosort.js:194` `treeSure`. Added: `best` **and `alt`**, **whatever the ease**. Rejected: `dup`, `x`, `k`, flag `a`, an egg mass. | Tree: Pierre, 2026-11-06 (Q180, Q199). Corals, `alt`: the comment at `autosort.js:70` from #400 (2026-11-03), none found. Corals, Poor: judging/BRIEF.md "Rules learnt from Pierre's rejections", an agent's reading of 85 photos he rejected on 2026-11-03, not his words; rule P3 says Poor photos are in the games. | No. Hidden behind two functions. |
| 13 | A guard on a sure judgement | The photo metrics stop one they contradict (`autosort.js:1862` `metFlag`). | None. | BRIEF "Objective metrics" (#400). | No. |
| 14 | The run | `admin.js:7524` `autoRun`, in the page's own file. Adds in the order nearest first, Good before Fair, the sharper, the licence (`admin.js:7537`). No route back. Writes the top-level keys of `curation.json`; log codes like `aw2B#` (`autosort.js:1607`). | `autosort.js:345` `treeRun`, a pure function. Adds in the order easiest first, the most reference-like, the licence (`:366`). A newer judgement brings a photo back or takes it out (`:311` `sortBack`, `:329` `sortOut`). Writes the subject's part; log codes like `atepc` (`:228`). **The sea slugs have no auto-sort** (`core.js:962`: the fish alone). | Auto-sort: Pierre, 2026-11-03. Routes: 2026-11-19 (Q438). The corals' order: none found. | `admin.autosort` and `flat` (`tests/subject-neutral.test.js:78`, `:54`). |
| 15 | Caps and cells | Game genus × view: 40 colonies (`admin.js:26`). Key-only genus: 6, and no Corallites candidate (`admin.js:34`, `:10296`). Room by `autosort.js:138` `cellRoom`. A full cell asks which colony the new one replaces (`admin.js:7406`, `:8042`). | The draft's adds: 8 observations a species, 12 for the cheatsheet's, 20 at most, 5 for a surprise-only species (`autosort.js:224`), counted inline (`:376-420`). The sea slugs' queue: 12 (`core.js:1183`). **The game has no cap** (`tools/fish_game.py:481`); a surprise-only species keeps 5 (`:618`). | Cap 40 and "no fish cap": Pierre, 2026-11-06 (Q187, Q189). Sea slugs: 2026-11-24. Surprise-only 5: 2026-11-15 (Q372). Key-only 6 and the 8, 12, 20: none found. | `admin.target` (`:84`); the comment at `admin.js:25`. |
| 16 | Checks | 1 sure candidate in 20, blind (`autosort.js:60`), one draw for every subject. A sure add drawn as a Check is applied with its add alone, logged `!` (`admin.js:7575`, #1865). Agreement on four fields: keep, view, quality, form (`autosort.js:33`, `:1681`). A blind Retest of his own ratings (`admin.js:7917`). | The same draw. A Check is logged `?a` and not written to the draft (`autosort.js:393-394`); the photo plays all the same, by the build (row 19). Agreement on keep only (`autosort.js:268`). No Retest. The sea slugs have no Checks. | Pierre, 2026-11-03; flag only, 2026-11-30 (REE-357); a Check into play, 2026-12-09 20:46 (decision record 2026-12-10). | No. Two mechanisms reach the same result. |

### 1.4 The admin's lists and the game

| # | What | Corals | Tree subjects | Source | Declared (S1) |
| --- | --- | --- | --- | --- | --- |
| 17 | The Candidates queue | `admin.js:7982` `candQueue`: a weighted random draw, the emptiest genus × view far more often, `best` 1, `alt` 0.3, Poor 0.15 (`:7435`). Set aside, Poor included, is hidden (`:7453`). | `autosort.js:662` `treeQueue`: the thinnest species first, then a missing phase, `best`, `alt`, not judged, `dup`, the easiest. | Comments; none found. | Two builders (`admin.js:8201`, `admin-fish.js:264`). |
| 18 | Coverage and work lists | Genus × view cells, levels at 1, 3, 5 and 8 colonies (`admin.js:10243`); Gap by `admin.js:10367` `covAfter`. To do: `rule`, `sa`, `poor`, `sug` (`core.js:802`). | Observations against each species' target, 5 easy photos an entry, phases (`autosort.js:1161`, `:1276`, `:1373`); Gap by `:446` `treeAfter`. To do: `photos` (`core.js:990`). | Shared columns: `autosort.js:164` `covObs`. | Two builders (`admin.js:3625`). |
| 19 | In play before Publish | No. A photo plays once `curation.json` names it: his add, or the auto-sort's add that his Publish sent. | Yes. A sure candidate and a sure reference photo play at the next build; his curation only removes or corrects (`tools/fish_game.py:481`, `tools/seaslug_game.py:204`). | Fish: Pierre, 2026-11-06 (Q180, Q199). Corals: rule A1's auto-sort line, 2026-11-03. | No. |
| 20 | The game builder | At page load: `core.js:5146` `applyCuration`, `:5285` `applySlots`, per view: featured, sheet, game, key. Order: quality, then a fixed hash. | A built file: `tools/fish_game.py`, `tools/seaslug_game.py`; read by `core.js:2185` `treePhotos`. Order: `core.js:1564` `easyRank`. | REE-416. | `flat`. |
| 21 | What a question shows | One function for every subject: `model.js:389` `photoSet`, one observation a question, the views the unit has (`:392`, `:345`). | The same function; a tree unit has one list. | Rule P4. | Shared. The difference is data. |

**The five biggest differences:** `alt` waits for him on corals and plays elsewhere (row 12); Poor is rejected on
corals and plays elsewhere (row 12); a sure photo plays before Publish on the tree subjects only (row 19); quality 1
to 3 against ease 1 to 5 (row 8); two auto-sort runs, and none for the sea slugs (row 14). Next comes row 15: a cap
on the corals' game against a target on the tree subjects' draft only.

### 1.5 What the differences weigh today [measured]

`node tools/studies/ree420/counts.js`; its output is `tools/studies/ree420/out/counts.txt`.

- **Corals in play:** 1,721 game photos of 1,284 colonies. Quality: 549 Good, 1,137 Fair, **35 Poor** (2%). Of the 35,
  26 are Poor by the automatic rating (`quality.json`, a measure of sharpness, contrast, cast and size) and 9 by
  Pierre's own rating. None comes from the candidate pass.
- **Coral candidates:** 1,573 listed, 1,419 judged. `autoSure` adds 412, rejects 299 `dup`, 63 several corals and
  **111 Poor** (102 already rejected, 9 waiting), and leaves **158 `alt`** to him (155 waiting; 162 sure `alt` with one
  coral, 158 of them Fair or Good, 90 his own, spread evenly: 53 colony, 54 close-up, 55 corallites).
- **Colonies and scales.** Of the 898 colonies of three-level genera that are not lecture photos, 504 hold a colony
  photo only, 160 a close-up only, 40 corallites only, 105 colony and close-up, 23 colony and corallites, 19 close-up
  and corallites, and **47 all three**. Among the judged candidate observations, 483 of 717 hold a colony photo only
  and 77 hold all three scales.
- **Fish in play:** 26,655 photos of 25,260 observations; ease 1: 2,951, ease 2: 6,654, ease 3: 8,876, ease 4: 6,479,
  ease 5: 1,695; 1,878 are tagged blurred or murky. 1,206 observations play more than one photo.
- **Sea slugs in play:** 5,121 photos of 5,099 observations, all by the sure route; 2,540 candidates are not judged.

## 2. One concept model

### 2.1 What each subject's identification needs

Public sources, public query terms only (rules C2 and C7). Sources read by an earlier study of this repository are
marked [repo] with its date; they were not read again unless said.

**Corals: the scale.**

- The characters sit at two scales at least, the colony and the corallites. NOAA's Pacific field guides: "There are
  valuable identification clues in both the colony shapes and in the features of the coral polyp" and "The guides
  attempt to understand the whole colony shape and close-ups of the corals" ([NCEI, Field Identification Guides for
  Pacific Coral Species, 2023](https://www.ncei.noaa.gov/node/4291)) [sourced]. Henry et al. (2018), UF/IFAS FA210:
  "Two images accompanying each species profile provide a full-colony perspective and close-up of polyp and corallite
  structure"; Corals of the World describes the colony, then the corallites [repo,
  [reference poses](2026-11-24-reference-poses.md) §1.3, 2026-11-24].
- One corallite photo does not stand for the colony. Veron (2013), on massive *Porites*: "different corallites of the
  same colony have few if any structural elements in common", with a figure of "Corallite variation within a single
  colony of Porites lutea. The corallites occur within 300 mm of each other" (Overview of the taxonomy of
  zooxanthellate Scleractinia, *Zoological Journal of the Linnean Society* 169: 485-508, p. 492, doi:10.1111/zoj.12076)
  [sourced]. So a second photo of one colony at the same scale can show something new.
- **The intermediate level.** No public source read states a rule of three photos. The pair, colony and corallites, is
  sourced. The third level is Pierre's statement of practice and rule P2 (a part of the colony, 10 to 30 cm). The Coral
  Finder book was not read. [guess] It is where the arrangement of the corallites reads, between the form and the
  single corallite.
- **The angle matters little.** Pierre, 06:35. No source read speaks of an angle for corals; the coral ease grid has
  two poses only, the reference and off it (judging/GRID.md).
- **Exceptions inside the subject.** A mushroom coral is one polyp: it has no corallite view, only zoom levels on its
  septa (Hoeksema 1989) [repo, [mushroom corals](2026-12-04-fungiidae-zoom-levels.md), 2026-12-04]. A genus may have
  two levels (rule P2). A bare skeleton is out (rule P6).

**Fish: the angle, the true colours and patterns, the phase.**

- One whole side view, the body square to the camera, every fin showing. Florida FWC: "Be sure to clearly show as much
  of the fish as possible, including all fins" and "Keep the body of the fish perpendicular to the camera"
  ([Photo Tips](https://myfwc.com/fishing/saltwater/outreach/photo-tips/)) [sourced, read again today]. FishTrace
  (Kullander & Norén 2003) and Redmap say the same [repo, reference poses §1.1].
- The angle changes with the body: "one full side view of the entire shark and one top-down view of the head";
  flounder "one top-down view of the entire fish"; groupers and snappers a side view of the whole fish and one of the
  head (FWC) [sourced]. These are other angles and parts of one animal, not steps of one zoom.
- **The criterion is whether the true colours and patterns show** (Pierre, 06:54), most of all for the species. FWC
  asks a side view of a grouper or a snapper to show "Any coloration or patterns on the entire fish, including scale
  row patterns" [sourced]. Redmap: "Fish can change colour within seconds, appear different when out of the water, with
  age, with gender, or with time of day" [repo]; the night livery is one such change (Marshall et al. 2019, cited in
  judging/FISH.md).
- **Light is not a fish criterion.** It is what reveals the colours and patterns, and every photo of every subject
  needs it: FWC's general tip is "Use good lighting limit glare and shadows", and the sea slug guide below asks for an
  external light too [sourced]. Little light, or natural light at depth (all blue or all green), hides them. The
  shared grid already has it so: light and natural colours are two of the seven criteria every subject shares
  (judging/GRID.md), and the fish code reads the loss in its own tag, colour loss, "not a cast" (Pierre, 2026-11-04,
  judging/FISH.md). What is the fish's own is how much that loss costs, since the colours and patterns carry the
  species.
- No source read gives fish a hierarchy of scales.

**Sea slugs: the angle and the features shown.**

- "Where possible, take images from above showing the entire animal. Additional images (which we recommend) can be
  taken from the side, and should also include close-ups of any key features"; "Many have body parts that they retract
  when disturbed"; "use an external light source if you have one … more of the subject will be in good focus"
  ([Great Southern Bioblitz, Great Sea Slug Sunday](https://greatsouthernbioblitz.org/post/sea-slug-sunday)) [sourced,
  read again today]. The Victorian National Parks Association asks for the side "and/or … as many creature features
  (rhinophores, gills/cerata, oral tentacles) as possible" [repo, reference poses §1.2].
- The good angle follows the group: headshield slugs and phyllidiids from above, sacoglossans with the parapodia open
  [repo, reference poses §1.2].
- A close-up of a feature is a part of the animal, not a level every observation should have.

**One finding across the three:** every source asks for **several photos of one individual that show different
things**. What differs is what "different" means: the scale for corals, the angle and the part for fish and sea slugs.
Light is asked of every photo, whatever the subject.

### 2.2 The shared notions

| Notion | The one mechanism | Corals | Fish | Sea slugs | Parameter or exception |
| --- | --- | --- | --- | --- | --- |
| **Observation** | One individual at one time: a colony, an animal. The unit of a question (rule P4), of the photo memory, of a cap. | An iNaturalist observation; a lecture photo is its own. | An observation, or a FishBase page. | An observation. | None. Shared today. |
| **What it contributes** | Every photo that shows something its other photos do not, shows one subject, and is not set aside for what the frame shows. | Another scale, or another part of the colony at one scale. | Another angle, side, part or phase, or its colours and patterns better shown. | Another angle, or a feature shown. | None in code: one rule. The examples are each rubric's. |
| **Duplicate** | A burst or the same framing, nothing new to see (Pierre, 2026-11-24). | Also against a photo already in play. | The same. | The same. | None. |
| **Description** | One code of seven positions and an ease 1 to 5 (judging/GRID.md), one rubric table per subject. | Scale, growth form, polyps out. | Angle; the true colours and patterns (the colour loss, the night livery); phase. | Angle with the ventral view, features hidden. | A **parameter**: the subject's rubric (`tools/fish_judge.py` `RUBRICS`, `SUBJECTS` `admin.tags`). Light, clarity, size and the count are shared positions of the code, not a subject's. |
| **What a question shows of one observation** | `model.js` `photoSet`: the lists the unit has, one observation a question. | Three lists by scale, two for a two-level genus: colony and close-up, the corallites as a hint, or one alone. | One list: one photo. | One list: one photo. | A **parameter**: the unit's lists, which are data. The scale is the corals' key of that list; the tree subjects have none. |
| **Quality** | The ease: a prior difficulty inside its unit, never a gate. A low ease plays. | Quality 1 to 3 until REE-386's ease is imported. | Ease 1 to 5. | Ease 1 to 5. | Today an undeclared difference (row 12); proposed: none. |
| **Identifiable** | Two gates, the same for all. Before play, what the frame shows: no subject in view, an unclear subject, another one that could be named instead, out of the water. In play, the answers: a photo strong players cannot name alone is never shown alone (rule P1). | `exclude`, several corals. | Count `x`, `k`, flag `a`. | The same, and an egg mass. | The list of frame reasons is the rubric's: a parameter. |
| **Order** | `core.js` `easyRank`: the easiest, the most reference-like, the licence, a fixed hash. | By quality today. | In use. | In use. | None once the corals have an ease. |
| **Cap** | Observations per cell. A cell is a unit, and for a subject with several lists a unit and a list. | Genus × scale: 40; a Key-only genus 6. | No game cap; 5 for a surprise-only species. | No game cap. | A **parameter** with its reason, in one table. |
| **In play** | A sure judgement plays; his curation removes or corrects. | After his Publish only (row 19). | At the next build. | At the next build. | Today a difference with no stated reason; question 3. |

### 2.3 What replaces `best` and `alt`

`best` does two jobs today. On corals it is a **gate**: only the `best` of an observation in a view enters by itself.
On every subject it is an **order**: which photo of an observation comes first.

- **The gate goes.** Entry reads one thing: a duplicate or not. `alt` and `best` both mean "not a duplicate". This is
  the fish's rule since 2026-11-06, and it is what the sources ask for (several photos that show different things).
  Pierre's point on corals fits it: at one scale no photo of a colony is "the" best, and Veron's figure says a second
  one can add something.
- **The order is computed.** The lead photo of an observation, where one is needed (a cover, a sheet's first photos, a
  surprise-only species' 5, the queue), is the first by `easyRank`. For fish this is where "best" keeps its meaning:
  the angle and how well the colours and patterns show are in the fish's ease, so the well-shown profile leads by
  itself. For corals the angle is not in the ease and the order falls on clarity and size. No code tests the subject.
- **The judges stop typing `best`.** They type `dup` or nothing. The two checks "exactly one `best`" go
  (`tools/judging_cand.py:205`, `tools/judging_fish.py:382`). The recorded `best` and `alt` are read as "not a
  duplicate"; nothing is judged again (rule P7).
- **The corals' scale stays where it belongs:** it says which list a photo joins and what a question shows. It is not
  a rank between photos.

### 2.4 Exceptions that stay, each with its reason

- **Corals:** the scale lists and two-level genera (rule P2; the sources above); the growth form field (rule C4); the
  polyps flag; comparison plates; skeletons (rule P6); mushroom corals read on their septa; the trusted identifier at
  the genus (rule P1); the cap of 40 (Q187) and the Key-only genus's 6.
- **Fish:** the night livery; the phase; the reference route and FishBase; the typical-look families (Q456); the
  surprise-only species' 5 (Q372).
- **Sea slugs:** the ventral view; the features flag; egg masses; the genus-level lists (Q389).

**Differences with no reason found, proposed to go:** `alt` waits (corals); Poor is rejected (corals); a sure photo
waits for Publish (corals); the sea slugs have no auto-sort and no Checks; two queue orders. The order of adds
(nearest first for the corals, easiest first for the tree subjects) stays a parameter of the run until the corals
have an ease; the source of "nearest first" was not found. The metrics guard and the Retest are coral-only tools,
not rules on photos: they become options of the shared run that a subject switches on (`data/metrics.json` holds
coral photos only).

**The model in five lines.**

1. A photo belongs to one observation and one unit, and is described on its subject's rubric: one code, one ease.
2. An observation contributes every photo that is not a duplicate, shows one subject and passes the frame gate.
3. `best` is no gate: the lead photo is the first by ease, computed, the same way for every subject.
4. Scale is the corals' key of what a question shows. Fish are read on the angle and on whether the true colours and
   patterns show; sea slugs on the angle and the features shown. Light is every photo's condition. All are parameters
   of shared mechanisms.
5. Quality is a difficulty, never a gate: a low ease plays and the answers decide; caps count observations per cell.

## 3. Poor photos on the real log

### 3.1 Declared first (rule L11)

`tools/studies/ree420/out/declared.txt`, written before any table. **The question:** on photos already in play, how
much harder is a photo rated Poor than a Fair or Good photo of the same unit, and do players still identify it? It is a
value and an effect, read on the real log; no simulation. The gate for "Clear": 30 Poor photos with 5 rating answers or
more, 5 devices with 20 answers or more on Poor photos, and an interval that leaves 0 out. A Poor photo counts as
still identified when, shown alone, its right rate is within 10 points of the Fair photos' and well above the guess
rate.

### 3.2 Data and method (rule L12)

- **The answers.** The sync sheet's Answers tab, columns Time to Device (`Answers!B1:Y15912`), read once through the
  Sheets connector on 2026-12-10, read only. The Name column, the Activity tab and every name column were never read.
  15,911 rows: 7,517 coral, 8,226 fish, 168 sea slug. **A device stands in for a player:** 18 devices; 4,266 rows
  carry no device (logged before that column) and cannot be given to one. The extract and the working file stay
  outside the repository; `tools/studies/ree420/pseudo.py` replaces each device by a label and the outputs print none.
- **The engine's numbers.** The public `?stats=1` replies for the corals and the fish, the ratings the app itself
  downloads: per photo its difficulty, its answers and its unit; per unit its offset. A photo's **residual** is its
  difficulty less its unit's offset: how much harder than its unit the answers found it. The sheet's rating holds no
  judged ease.
- **A photo's quality** is today's: Pierre's rating, else the automatic one, as `core.js` `applySlots` reads it. The
  log does not hold the quality of the time.
- `node tools/studies/ree420/poor.js`; its output is `tools/studies/ree420/out/poor.txt`.

### 3.3 Corals

**R1, the engine's rating.** Photos with 5 rating answers or more.

| Quality | In play | 5+ answers | Rating answers | Weighed right rate | Mean residual (logit) |
| --- | --- | --- | --- | --- | --- |
| Poor | 35 | 16 | 216 | 81.9% | −0.20 |
| Fair | 1,137 | 582 | 5,743 | 77.9% | −0.03 |
| Good | 549 | 331 | 3,373 | 81.0% | −0.04 |

Poor less Fair: −0.17 [−0.39, +0.04]. Poor less Good: −0.16 [−0.36, +0.06]. Fair less Good: +0.02 [−0.05, +0.08]
(bootstrap over photos). Within its genus and view, a Poor photo sits −0.24 [−0.46, −0.02] from the others (16
photos).

**R2, the answers.** The photo quiz without the duels, 6,570 answers on photos still in play.

| Photos shown | Answers | Right | Expected | Right − expected | Devices with 20+ |
| --- | --- | --- | --- | --- | --- |
| Any Poor | 182 | 79.7% | 71.2% | +8.4 points | 2 |
| Fair or mixed | 4,417 | 79.5% | 73.1% | +6.4 points | 13 |
| All Good | 1,971 | 81.0% | 73.8% | +7.2 points | 10 |

**Known limit of the Expected column [read, REE-472]:** the tables of R2 and part 3.4, and the paired-device figures
below them, used the logged Expected as it is, without the answer's format offset (`core.js` `holdE`). `poor.js` now
applies `holdE` with the row's Scoring record, but these figures were computed before and are not regenerated here: the
private answers file they read is outside the repository. Read their "Right − expected" columns as biased toward
positive values, and the Poor-against-other differences as unsettled until the script is rerun on a fresh extract. The
conclusion ("not enough data yet") does not rest on them.

12 devices answered a Poor photo; their answers on Poor: 24, 22, 15, 14, 12, 9, 6, 6, 4, 3, 2, 1. Paired by device,
Poor less Fair, with 10 answers or more on each side: 5 devices, −2.2 points [−18.0, +13.5].

**R3, shown alone.**

| Quality | Answers | Right | Guess rate | Photos with 8+ answers | Of them near the guess rate |
| --- | --- | --- | --- | --- | --- |
| Poor | 153 | 77.8% | 36.0% | 3 | 0 |
| Fair | 3,526 | 80.3% | 36.8% | 63 | 2 |
| Good | 1,480 | 81.0% | 37.0% | 21 | 2 |

In the two commonest formats: four plausible choices, Poor 83.9% (56 answers), Fair 79.3%, Good 82.2%; two plausible
choices, Poor 78.2% (55), Fair 81.6%, Good 80.5%.

**What this can conclude (rule A5): not enough data yet.** The gate is missed twice: 16 Poor photos with 5 answers or
more where 30 are needed, 2 devices where 5 are needed. Inside that limit:

- Nothing shows a Poor photo in play to be harder. Every interval holds 0 or leans to "easier". Shown alone, Poor is
  2.5 points under Fair, inside the 10 points declared, and 42 points above the guess rate.
- **These 35 are not the photos the question is about.** 26 are Poor by a machine measure; 9 he rated Poor himself
  and kept in play. The 111 candidates the judging pass called Poor were judged on another definition
  ("the whole frame is damaged and the genus is hard to read even at screen size", judging/BRIEF.md) and never
  played. The log says nothing about them. Rule P3's Poor is "identifiable but low visual quality": the two
  definitions differ, and the BRIEF's reads the genus, which the judge no longer does (Pierre, 2026-12-09).
- The quality in force does not separate Fair from Good in difficulty either (+0.02).

**What an included sample would need.**

- **Which photos:** the 111 sure Poor candidates with one coral, a `best` or an `alt` (85 colony, 18 close-up, 8
  corallites). They would make 146 Poor photos in about 1,830, 8%. Corallites cannot be read apart with 8.
- **How long** [guess, from the log's pace of 193 coral answers a day since 2026-11-01]: about 19 answers a day on Poor
  photos. 30 photos reach 5 answers in about 4 weeks; 5 devices reach 20 answers on Poor in 4 to 5 weeks if the five
  most active keep their pace. An interval of ±4 points on the right rate needs about 400 answers on Poor: 3 weeks.
  <!-- effort-ok: the time players' answers take to gather at the log's pace, not agent time -->
- **What must be recorded:** the judged quality of each sample photo at its entry, in a file with the PR; the log has
  every other column. The reading is R1 to R3 above with the same gate, declared in a Data issue (rule L11).
- **What it costs players:** a coral photo has no ease prior, so a Poor photo starts at its genus's offset and a
  beginner can meet it. REE-386's ease would start it harder. The calibration set and the featured photos already
  leave Poor out.
- **How it is undone:** the auto-sort's log names each photo it brought in; one switch in the sure rule and its Undo
  take them out.

### 3.4 Fish, where low-quality photos play by decision

7,590 quiz answers on 26,655 photos in play; 5,289 photos are rated and 524 of them have 3 answers or more, so only
classes can be read, not photos.

| Group | Answers | Right | Expected | Right − expected | Devices with 20+ | Mean of device means |
| --- | --- | --- | --- | --- | --- | --- |
| Ease 1 | 475 | 89.7% | 85.3% | +4.4 points | 7 | +4.8 |
| Ease 2 | 821 | 87.1% | 84.1% | +3.0 | 7 | +3.1 |
| Ease 3 | 1,236 | 87.8% | 82.7% | +5.1 | 8 | +5.4 |
| Ease 4 | 3,142 | 82.4% | 79.4% | +3.0 | 11 | +1.7 |
| Ease 5 | 1,916 | 78.4% | 75.5% | +2.9 | 10 | +3.8 |
| Blurred or murky (`b`) | 298 | 90.6% | 85.0% | +5.6 | 6 | +5.2 |
| Sharp (`s`) | 6,871 | 82.9% | 79.3% | +3.6 | 12 | +3.2 |

- The raw rates rise as the ease falls because the draw gives the hard photos to the stronger devices: read the
  right − expected column. The app's expectation holds the ease prior (0.3 logit a point).
- Paired by device, ease 1-2 less ease 4-5: +0.3 points [−6.7, +7.3], 7 devices. Blurred less sharp: +1.4 points
  [−4.7, +7.6], 6 devices. **Within the margin:** players name the family on low-ease and blurred photos about as often
  as the engine expects once it counts them harder.
- REE-85's study (2026-11-23, 3,349 answers) found each ease point worth −0.19 logit inside a family and the photos
  judged 1-2 right 92% of the time. This reading agrees with it.
- This is the family level. It does not say a coral genus reads as well on a damaged photo.

**An outside mark** [sourced]. Beijbom et al. (2015) had experts label points on reef survey photos, the kind
ReefCloud holds. Against their own earlier labels they reached κ = 79.4% on coral genera; visiting experts reached
58.6% (*PLoS ONE* 10(7): e0130312, doi:10.1371/journal.pone.0130312). Even experts do not name every coral on such
images.

## 4. One code path

### 4.1 Where one photo rule is written several times [code]

| Rule | JavaScript | Python | Held together by |
| --- | --- | --- | --- |
| **A sure judgement** (in, out, his) | `autosort.js:104` `autoSure`; `autosort.js:194` `treeSure`; `admin.js:7453` `aside` | `tools/excluded.py:19` `set_aside`; `tools/fetch_fish.py:883` `sure_out`, `:896` `sure_add`; `tools/fish_game.py:327` `judged_sure`, `:343` `cand_sure`, `:337` `unsure`; `tools/seaslug_game.py:204` `sure` | Comments ("keep both identical"); `tests/fishphotos.test.js:226`, `tests/fishgame.test.js:737`, `tests/admin.smoke.js:11260` |
| The tags a code may hold | `autosort.js:190` `TREE_TAGS` | `tools/fetch_fish.py:893`, `tools/fish_game.py:439`, `tools/seaslug_game.py:141` | Comments |
| The counts that may play | `core.js:2112` `TREE_COUNT` | `tools/fish_game.py:276`; `"xk"` and `"1so"` inline in `tools/fetch_fish.py:890`, `:902` | `tests/otherspecies.test.js` |
| **In play** (a photo plays, by which route) | `core.js:2102` `treePhotoOn`, `:2122` `treeOther`, `:2133` `treeGone`, `:2142` `treePhotoIn`, `:2148` `treePid`; corals: `core.js:5285` `applySlots`, `admin.js:10247` `poolOk`, `app.js:2200` `gamePhotoOk` | `tools/fish_game.py:120` `fish_on`, `:129` `gone_ids`, `:140` `fish_in`, `:147` `pid`, `:279` `count_of`, `:286` `other_out`, `:473` `add_ok`, `:481` `in_play`; `tools/fetch_fish.py:877` `pid`; corals: `tools/fetch_local.py:428` `colonies` ("one rule, mirrored here"), `:421` `kept_views` | `tests/fishgame.test.js`, `tests/genera.test.js:91` |
| The game genera | `core.js:6765` `gameOf` | `tools/genera.py:33` `game_genera`, which reads `core.js` by a regular expression (`:14`) | `tests/genera.test.js` |
| **Caps and targets** | `admin.js:26` and `:34`; `core.js:5278` `CAP`; `autosort.js:224` `TREET`, `:227` `treeTarget`; `autosort.js:138` `cellRoom` and the room inline in `treeRun` (`:376-420`); `core.js:1183` | `tools/genera.py:26` `cap_sheet` (a regular expression on `core.js`); `tools/fetch_fish.py:155` `WINK_CAP`; `tools/fish_game.py:618` `WINK_KEEP`; `tools/fetch_local.py:468` `key_need`, `:475` `room` | `tests/seaslugadmin.test.js`; comments |
| **Order and reference level** | `core.js:1377` `refScore`, `:1401` `REF_LOOK`, `:1404` `refLevel`, `:1564` `easyRank`, `:1370` `rightsRank`, `:1354` `licOf` | `tools/fish_game.py:933` `REF_LOOK`, `:937` `ref_level`, `:945` `ref_score`, `:955` `first_photos`; `tools/rights.py:18` `licence`, `:43` `rights_rank` | `tests/rights.test.js`, `tests/fishgame.test.js` |
| **The judgement in force** (his value, the run's copy, the pass's) | `autosort.js:228` `treeParse`, `:530` `sortReads`, `:637` `treeCopy`, `:743` `FFLAGORD`, `:756` `treeMarked`, `:827` `FPHW`, `:846` `treePhase`; corals: `core.js:5287` `autoQ`, `:5291` `qualOf` | `tools/fish_game.py:301` `LOG`, `:367` `WROTE`, `:370` `read_cur`, `:353` `copy_of`, `:302` `FLAGORD`, `:317` `marked`, `:305` `tags_auto`, `:158` `phase`; `tools/fetch_fish.py:165` `PHASE_WORD`; corals: `tools/autoq.py:18` `cap`; and `tools/calibset.js:66` in JavaScript again | `tests/onejudgement.test.js`, `tests/fishgame.test.js` |
| A surprise-only species' photos | `autosort.js:1238` `fishWinkFold` | `tools/fish_game.py:642` `wink_trim` | Comments |
| The tile rule | none | `tools/fish_game.py:178` `tile_tags`, `tools/seaslug_game.py:224` `tile_tags` | Two Python copies |
| The check of a judging file's `keep` | none | `tools/judging_cand.py:186-205`, `tools/judging_fish.py:382` | Two Python tools |
| The views a question shows | `model.js:345` `shownViews`; `tools/calibset.js:58` `shownOf` | none | Comments |

`tools/sync/Code.gs` holds a copy of `core.js`, but a generated one (`tools/sync_core.py`): it is not counted.

The sure rule alone is written nine times in two languages. Taking Poor out of the corals' rejects today means
editing `autosort.js:108`, `admin.js:7454`, `tools/excluded.py:21`, the help at `admin.js:4903`, the smoke at
`tests/admin.smoke.js:11260` and judging/BRIEF.md.

### 4.2 One module per rule

The admin runs in a browser with no build step, so the one implementation is JavaScript. Each module is pure (no
page, no network). Three are new files under `photo/`, loaded by `admin.html` and required by Node: `sure`, `room`
and `record`. They are not parts of `core.js`: a change to `core.js` changes the sheet script and needs a sheet version
(rule D3), and the sheet needs none of them. The other two, `play` and `order`, are rules the app itself applies, and
`core.js` already holds their one JavaScript copy: they stay there, under one name each, and the Python tools call them
there.

| Module | The one function | Its parameters per subject, in one table | Callers after the migration |
| --- | --- | --- | --- |
| `photo/sure.js` | `sure(S, j)` → `{keep: 'add' or 'reject' or 'exclude', why, fields}` or `null` (his) | The fields a sure add needs; the frame reasons that reject; the named exceptions, each with its reason and a test: today `altHis` and `poorOut` for the corals, to be removed by questions 1 and 2 | The admin's run, queues and cards; `tools/fish_game.py`, `tools/seaslug_game.py`; `tools/fetch_local.py`, `tools/fetch_fish.py`, `tools/fetch_seaslugs.py` (room); the tests |
| play, in `core.js` | `inPlay(S, cur, cand, sug, refs)` → the photos in play with their route, over today's `treePhotoOn`, `treeGone`, `treeOther`, `treePhotoIn`, `treePid` | The curation's keys of the subject; the routes it has | The app; the admin's counts; the two builders; the corals' `colonies` |
| `photo/room.js` | `capOf(S, unit, list)`, `room(have, cap)` (today's `cellRoom`), `target(S, unit)` | The cap table: 40, 6, none, 5, and the targets 8, 12, 20, 12, each with its source | The run, the queues, the Gap columns; the fetch tools' Key-only need and surprise-only cap; the builders' trim |
| order, in `core.js` | Today's `easyRank`, `refLevel`, `refScore`, `rightsRank`, and `lead(obs)`, the first of an observation | The reference look of the subject | The app; the admin; the builders' lists and first photos; the fetch tools' tie-break |
| `photo/record.js` | `inForce(S, cur, f, j)` → the tags, ease, phase, crop and quality that count, and whose they are; the log's `parse` and `code` | The log's letters; the phase words; the lecture photos never Poor by a machine | The admin's pages; the builders' records; `tools/calibset.js` |

`photo/run.js` then holds the auto-sort itself, built on the five: `run(S, cands, sug, units, part, day, at)`,
`queue(S, …)`, `after(S, …)` (the Gap), `compare(S, part)` (the Checks' agreement). It replaces `autoRun`,
`treeRun`, `candQueue`, `treeQueue`, `covAfter`, `treeAfter`, `autoCompare` and `treeCompare`. It reaches the two
shapes of `curation.json` through one small reader and writer per shape until REE-160 moves the corals' choices to a
part of their own.

### 4.3 How the Python tools call them

**One Node entry point, batched once per run.** `tools/photo_rules.js` reads one JSON request on its standard input
(`{rule, subject, items}` or a list of them) and prints one JSON reply. `tools/photorules.py` is the only Python that
starts it: `photorules.call('sure', 'fish', judgements)` returns the decisions for the whole list, and keeps them for
the run. `tools/fish_game.py` asks once for its 36,000 judgements, not once a photo.

- **Why not port the tools.** `tools/fish_game.py` (1,085 lines), `tools/seaslug_game.py` and `tools/fetch_approved.py`
  download, crop and write images with Pillow, and the fetch tools share the paced iNaturalist client. Porting them
  moves no rule and risks the builds. Only the rule functions leave Python.
- **Why not a rule file both languages read.** A table of constants read by two interpreters is still two
  implementations of what the table means. Constants come through the same entry (`photorules.call('consts')`), which
  also ends the two regular expressions that read `core.js` from Python (`tools/genera.py:14`, `:26`).
- **Precedent and cost.** `tools/slot.py:25` already starts Node from Python. The Candidate photos workflow sets up
  Python only (`.github/workflows/approved-photos.yml:61`); it gets a pinned Node step in the PR that adds the bridge.
  A missing Node stops the tool with its name; it never falls back to a Python copy.
- **Tests.** `tests/photorules.test.js` tests each module directly, and one test runs the bridge. The tests that today
  compare a Python copy with its JavaScript twin go with the copies.

### 4.4 The order: each PR removes copies

One PR at a time on `autosort.js` and `admin.js` (rule W27). "Pierre sees" is the admin; "players see" is the app.

| PR | What it does | Copies removed | Pierre sees | Players see | Undone by |
| --- | --- | --- | --- | --- | --- |
| 1 | `photo/sure.js`: `autoSure` and `treeSure` become one `sure(S, j)` with the subjects' table; the corals' two exceptions named there and in rule S1's test; `admin.js` `aside` calls it. Equivalence test: the same decision on every judgement of `data/suggest.json`. | 3 JavaScript implementations → 1 | Nothing | Nothing | Reverting it |
| 2 | The bridge (`tools/photo_rules.js`, `tools/photorules.py`); the Python sure rules call it; the Node step in the workflow. The builds give the same `fish-game.json` and `seaslug-game.json`, byte for byte. | 6 Python implementations, 3 copies of the tags, 2 of the counts | Nothing | Nothing | Reverting it |
| 3 | Play: the Python "in play" functions call `core.js`'s; the corals' `colonies` calls the admin's pool rule, moved out of `admin.js`. Same built files, same `--plan`. | About 9 Python functions | Nothing | Nothing | Reverting it |
| 4 | Order and `photo/record.js`: the reference level, the order, the licence rank, the judgement in force and the log's reading leave Python and `tools/calibset.js`. Same built files. | About 15 Python functions and constants, 1 JavaScript | Nothing | Nothing | Reverting it |
| 5 | `photo/room.js`: one cap and target table; `treeRun` counts with `cellRoom`; the fetch tools and the builders read the table through the bridge. | 2 regular expressions on `core.js`, 3 Python constants, 1 inline room | Nothing | Nothing | Reverting it |
| 6 | `photo/run.js`: one run, one queue order key list, one Gap, one agreement, for the three subjects; `autoRun` leaves `admin.js`. Equivalence test: the same draft from a frozen curation, per subject. The corals gain the routes back and out, which need a re-judge to act. | `autoRun`, `treeRun`, `covAfter`, `treeAfter`, `autoCompare`, `treeCompare` → 4 functions | The sea slugs' Candidates gets the Auto chip and Checks | Nothing | Reverting it; the sea slugs' switch is `admin.autosort` |
| 7 | Question 1: `altHis` leaves the table. | 1 named exception | At the next load the auto-sort adds up to 155 coral photos with an "auto" tag (90 his own), about 8 as Checks; as many leave Candidates. Undo takes the run back in one step | After his Publish: more photos of colonies already in play, about a third at each scale; a multi-view question still shows one photo a scale | Putting the line back; his Undo |
| 8 | Question 2: `poorOut` leaves the table; the 102 Poor photos the run had rejected come back by the route back; the sample's file and its Data issue. | 1 named exception | 111 coral photos proposed in, tagged "auto"; about 6 of them as Checks | After his Publish: about 8% of coral photos are Poor; they come last on sheets and never lead | The line back; the run's log names every photo |
| 9 | Question 3: the corals' sure candidates play at the next build, as the fish's; `tools/fetch_approved.py` asks `inPlay`. Rule A1's auto-sort line is reworded with his words. | The corals' own route to play | A sure coral photo shows as in play before he publishes, marked "auto"; he removes or corrects | New coral photos without waiting for his Publish | One switch in the subjects' table |
| 10 | REE-386's import: the corals' judgements carry the code and the ease; quality 1 to 3 is read from the ease; the coral record takes the tree's shape. Needs the judging pass he approves (rule P7). | The `cand` record shape; the parity test's four lines | Quality and its Retest become the ease; the Checks compare the ease | A coral photo starts easier or harder by its ease | The old fields are still read for one cycle |
| 11 | REE-160: the corals' choices in a part of their own and `data/cand.json` in the tree shape. The admin reads both shapes and writes the new one at his next Publish; no PR writes `curation.json` (rule A1). Then `CAND_BUILD.flat`, the corals' log format and the two readers go. | The corals' Candidates builder and log format | One Candidates page; the corals' cell and "replace a colony" are options of it | Nothing | While both shapes are read: his next Publish in the old shape |

PRs 1 to 6 change nothing on screen but the sea slugs' Checks. PRs 7 to 9 are each one line of the table once 1 and 2
are in, which is the point of the module. PRs 10 and 11 change formats: they wait for his answer in the PR.

Regression is the only check PRs 1 to 6 need (rule L11): the same output on the same input. PRs 7 to 9 change what
players meet and no estimate: the expected direction is more photos per colony and, for 8, the reading of part 3.

## 5. Options for Pierre

The integrator gives each question its ledger number.

**Question 1. What replaces `best` and `alt`?**

- (a) Every photo of an observation that is not a duplicate enters, on every subject. The lead photo is computed from
  the ease. The judges type `dup` or nothing. **Recommended.**
  - For: one rule; what the sources ask for; 155 coral photos waiting come in, 90 of them yours; less to judge.
  - Risk: a weak second photo of a colony plays. The Checks, your Undo and the answers catch it; a cap counts
    colonies, so a second photo of a colony already in its cell takes no room.
- (b) Both enter, and the judge still names a `best` that only orders.
  - For: a human choice of the lead photo. Risk: a field kept for an order the ease already gives; the "exactly one"
    checks stay.
- (c) The corals keep "`alt` waits for you", as a declared exception.
  - For: nothing changes. Risk: the exception has no reason on record.

**Question 2. Do Poor coral photos play, and on which definition?**

- (a) Yes, as on the fish: the 111 sure Poor candidates come in as a measured sample, with the gate of part 3 read in
  about 5 weeks of play. Poor means rule P3's "identifiable but low visual quality"; the BRIEF's wording that reads
  the genus goes. **Recommended.** <!-- effort-ok: the time players' answers take to gather, not agent time -->
  - For: it answers your question with data; reversible photo by photo; one rule with the fish.
  - Risk: until the corals have an ease, a Poor photo starts no harder than its genus, so a beginner can meet one. 8%
    of the pool.
- (b) A smaller sample: 40 of them, spread over genera and scales.
  - For: less exposure. Risk: the gate of 30 photos with 5 answers takes about twice as long.
- (c) Not before REE-386's ease gives them a harder start.
  - For: beginners are protected. Risk: the answer waits for a judging pass you have yet to approve.

**Question 3. Does a sure coral photo play before your Publish, as a fish photo does?**

- (a) Yes: one notion of "in play" for every subject (your Q180 for the fish). **Recommended, after questions 1 and 2
  are in.**
  - For: one builder rule; new photos reach players without waiting for an admin load.
  - Risk: a wrong sure judgement plays until you remove it, as on the fish. Rule A1's auto-sort line changes.
- (b) No: the corals keep the draft and your Publish, declared as an exception with its reason, to be written.

**Question 4. The colony and corallites pair: a preference or a requirement?**

Only 47 of 898 colonies hold the three scales, and 70 hold colony and corallites. Most observers take one photo.

- (a) A preference, as today: the draw and the queue already favour a colony with more scales. Add to Coverage a count
  of complete colonies per genus (colony and corallites; and all three), and let the fetch prefer observations with
  several photos. **Recommended.**
  - For: nothing leaves the game; the gap becomes visible and fillable.
- (b) A requirement for a named use, such as a "reference colony" shown first as a pair
  ([reference poses](2026-11-24-reference-poses.md), proposal 3).
  - For: closer to the academic rule. Risk: few genera have one today.

**The integrator's calls, with no question** (easy to correct, recorded in each PR): the sea slugs get the auto-sort
and the Checks through the shared run; one queue order (the thinnest cell first); the order of adds kept as each
subject's parameter; the metrics guard and the Retest as options a subject switches on; the modules' layout and the
Node entry point.

## 6. What was checked, and what was not

- **Checked:** every file and line in parts 1 and 4 was read on `e73f1791`, then placed again by its text on
  `fffcff36` after #1865 merged during the study (it moved lines in `admin.js` and `autosort.js` and changed row 16).
  The counts and tables come from the two scripts, run again on `fffcff36` with the same output. The quotes marked [sourced] were read at their pages today.
- **Not verified:** the Coral Finder book and Veron's printed volumes were not read. NOAA's CoRIS field guides
  (Fenner) and the AIMS record of Corals of the World online did not answer or are outside this session's network.
  "None found" means none in the ledger, the rules and the decision records; chat sessions before the ledger may hold
  more. The quality of a photo at the time of an answer is not logged. The device is not the player: one person on
  two devices counts twice, and 27% of the rows carry no device.
- **Not read, by design:** study B; the REE-420 comments after the brief; the Name column and the Activity tab.
