# What the player state dropped: every piece of knowledge the Elo engine used, and how each comes back (REE-495, 2026-12-11)

**Status: a read-only audit.** Nothing is changed in the app, the sheet or the served models. It answers Pierre's
question of 2026-12-11 15:07 Manila on REE-495 («on jette toutes les infos qu'on a sur les observations et photos???»)
and his comment of 15:08 («Mais je croyais que c'est ce sur quoi on s'était mis d'accord...»), with the addition asked
on REE-495: for every element the reference model's synthesis agreed, whether it was built, which PR should have built
it, and why it was not.

**Sources** (written against `origin/main` at `11cc3741`; no answer row read). Code: `core/ability.js` (`scoreAnswer`,
`scoreInputs`, `stateKeys`, `stateQuestion`, `stateParts`, `stateStep`, `stateScore`, `statePredict`, `stateGuess`),
`model.js` (`photoDiff`, `plausibleK`, `confTerm`, `pgLook`, `stateQ`), `tools/sync/src/statemodel.gs` (the served
models, read part by part: corals `mcq3aw4`, fish `m13pdeql`, sea slugs `m1f46p06`). Notes: docs/LEARNING.md ("One
scorer", "The player state", "Per-format offsets", "Photo memory", "Hierarchical photo Elo", the judged ease sections,
"Comeback after a break"); the synthesis ([2026-12-05-engine-reference-model-synthesis.md](2026-12-05-engine-reference-model-synthesis.md))
and study S3 ([2026-12-04-engine-meta-s3-specimen-photo.md](2026-12-04-engine-meta-s3-specimen-photo.md)); the
comparison ([2026-12-07-engine-reference-model-comparison.md](2026-12-07-engine-reference-model-comparison.md)); the
rewrite's notes for PR 5 ([fit](2026-12-07-engine-rewrite-pr5-fit.md), #1828), PR 6
([state](2026-12-08-engine-rewrite-pr6-state.md), #1831, #1834) and PR 7 ([guess](2026-12-09-engine-rewrite-pr7-guess.md),
#1851); step 3 ([photo and specimen](2026-12-10-engine-step3-photo-specimen-part.md), #1891); the decision records of
2026-12-08 ([switched on](../decisions/2026-12-08-player-state-switched-on.md), #1846;
[photo memory](../decisions/2026-12-08-photo-memory-part.md), #1834; [served](../decisions/2026-12-08-player-state-served.md)).

**Labels (rule W11).** [code]: read in the code on main. [doc]: read in a committed note or record. [inferred]: this
audit's reading; the integrator checks it.

## 1. For Pierre, in plain words

**Is everything we know about observations and photos thrown away?** Not from the game, but from the player's level
and from the chance the engine predicts for an answer: yes, almost all of it.

- **What still uses it.** The photo ratings, the judged ease, the memory of a photo and the mix-ups still choose which
  photo is shown (the draw) and still move the progress bar (the proof). [code]
- **What the new player state reads** when it predicts an answer and moves a level: the player's level, the unit asked
  (and for a fish species, its family), for the corals the format and the photo's species, the memory of an observation
  the player has met (corals only), the number of plausible names (from the declared look-alikes and growth forms), and
  the recall after a break. **It reads nothing about the photo itself**: not its judged ease, not its view, zoom or
  quality, not how hard other players found it, not how slow they were on it. Nor does it read the player's own mix-ups
  of a pair, or a small mistake's half weight. The sea slugs' state reads only a level and a unit, both at the pooled
  values. [code]

**Why it happened.** The integrator's reading is right in substance, with four corrections:

1. **Coarse first, a level only if it passes.** The new model was fitted from the coarse levels down. A level entered
   the served model only if it predicted held-out players better, beyond chance (PR 5, #1828). True. [doc]
2. **The photo's descriptors were tested, but the wrong way round.** PR 5 tested the judged ease, the view, the quality,
   the framing and the number of photos as groupings of their own, each starting at zero. None passed. They were never
   tested as what the synthesis agreed: **the starting value of each photo's own difficulty**. And five of the seven
   fish tags (light, colour loss, sharpness, size in the frame, count) were never read at all. [doc]
3. **The photo and the specimen came later, and without the descriptors.** Their own parts were tested only on
   2026-12-10 (step 3, #1891), two days after the switch-on, each starting at zero for every photo. The coral specimen
   passed (all 10 test players better) and is not switched on yet. The fish could not tell, with about one answer per
   photo. That is exactly where a prior from the descriptors matters most, and it was not there. [doc]
4. **The switch-on did not wait for the photo part.** PR 6's note listed "the photo part for the corals, tested as
   PR 5 tests a level" among what must exist first. The switch-on built the photo memory instead and went ahead; its
   decision record does not mention the photo part. [doc; that the memory was read as meeting that item is inferred]

**Did the reference model plan them as priors? Yes.** The synthesis took the photo's descriptors (view, framing, the
seven judged tags, the ease index, crop) as predictors of the photo's parameters (its sections 3, 5 and 6.3: "Taken",
after Mislevy 1988; fork G resolved as (a)). It also planned the specimen's part, the player's own part of each
look-alike pair, the computed guess, the recall estimated from the answers, and a format's residual. Section 3 of this
note says what of each was built.

**One caution, so the fix is judged fairly.** The Elo's photo prior was mainly the judged ease, and only for the fish
and the sea slugs. For the corals, view, zoom and quality never entered the Elo's difficulty: only "one photo alone is
harder" did. And the judged ease's weight (0.3) was kept by decision, not because it beat "no prior" on held-out
players (REE-85: within chance, 6 of 9 players). As the starting value of a photo part whose weight the fit estimates,
a useless descriptor costs little (its weight goes to zero); a useful one is the only thing known about a fish photo
nobody has answered. [doc; the last sentence inferred]

**What brings each back** is in the table: REE-494 (the photo, with its descriptors as prior), REE-437 and REE-478 (the
specimen), REE-438 (the guess), REE-472 (the format), REE-485 and REE-474 (learning and drift), REE-460 (the smaller
fault), REE-409 (time). **Five rows have no issue** (section 4).

## 2. What the state reads today, per subject [code]

| Part | Corals (`mcq3aw4`) | Fish (`m13pdeql`) | Sea slugs (`m1f46p06`) |
| --- | --- | --- | --- |
| Player: root (level), unit, family a species starts from | yes | yes | yes |
| Pooled: format (`fmt` level) | yes, 8 nodes | no (its spread 0.006, under the 0.02 boundary) | no |
| Pooled: unit difficulty | yes, 45 nodes | yes, 76 nodes | no nodes: the pooled spread only |
| Pooled: species under the unit | yes, 131 nodes | no (PR 5: p 0.16) | no |
| Pooled: specimen, photo | no | no | no |
| Player: memory of an observation | yes (spread 0.984, no fading) | no | no |
| First-launch prior by answer (`pr`) | 3 answers, all at the pooled mean | the same | the same |
| Computed guess (`gs`) | no block served | no | no |
| Time block (`t`) | seconds; unit time intensity; enlarging base and habit, the photos' propensity without nodes; every link 0 | seconds; unit time intensity; every link 0 | none |
| Recall after a break R | read, one lapse per question | read | read |
| Guess part g | 1 / `plausibleK` (0 typed) | the same | the same |

`stateKeys` gives a question three keys: its format, its unit, its photos' confirmed species. No key reads a photo
(`stateQuestion` passes the photo files only to the memory and the time block).

## 3. The table: one row per piece of knowledge

"Read today" is per subject: C corals, F fish, S sea slugs. "Agreed / built / why" quotes the synthesis's section, then
the PR, then the reason given in the notes. "Prior" is how the piece comes back in the Bayesian model.

| # | Knowledge | Where it lived (Elo era) | Read by the state today | Agreed in the synthesis (where) / built (which PR) / if not, why | How it comes back as a prior | Issue |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **A photo's own difficulty, learned from answers** | The photo Elo's residual P (`photoEloStep`, `Code.gs` `stats_`), read through `model.js` `photoDiff` into `d0` | No (C, F, S) | Agreed: β_x, a photo part under its specimen (§5 "Pooled", §6.1, §6.3). Built: not in PR 5 (its limits: "no part for the specimen or the photo"); tested in step 3 (#1891) with every photo at 0, no descriptor: corals, the photo holds nothing beyond its specimen; fish, within chance at about one answer a photo. Not served | A photo node under its specimen, its mean from the descriptors (rows 3 to 6), moved by answers; the fit learns from the log what the Elo learned, so the Elo's own ratings are not imported (they would count the same answers twice) [inferred] | REE-494 |
| 2 | **The specimen (the observation)** as a difficulty | None as a difficulty; the draw counts a colony seen (`colonyMem`) | No as a difficulty; C only as the memory's key (`obsKey`) | Agreed: β_o (§6.3). Built: step 3 (#1891): corals pass (spread 0.52, 10 of 10 players, adjusted p 0.002); fish cannot tell (median 1 answer a specimen). Not switched on: a refit is queued | The specimen node, 0 with its spread, its mean from its photos' descriptors where it has few answers | REE-437, REE-478 |
| 3 | **The judged ease (1 to 5)**, fish and sea slugs | `photoDiff`: unit offset + (unit's mean ease − ease) × `CALIB.ease` 0.3, worth `PDIFF.W` 5 answers | No (F, S); the corals have no judged ease | Agreed: the ease index as ω's starting direction (§5, §6.3; S3 §4.3). Built: PR 5 (#1828) tested "ease" as a level of its own on top of the units (fish p 0.66: off); never as the mean of a photo part. Note: 0.3 itself was within chance against no prior on held-out players (REE-85, decision of 2026-11-23) | The mean of the photo node: ω × (unit's mean ease − ease), ω fitted per subject, hung from the tree | REE-494 |
| 4 | **The seven judged tags** (pose, whole, light, colour loss, sharpness, size in the frame, count) | Only through the ease, an index of them with hand-set caps | No | Agreed: z(x), the tags (§5, §6.3; REE-105). Built: PR 5 read pose and whole (as "framing", "whole fish") and the phase: off. Light, colour loss, sharpness, size and count were never read on the log (S3 §4.3) | Covariates of the photo node, centred within the taxon (z − z̄(τ)), each weight shrunk to 0 | REE-494, REE-105 |
| 5 | **Coral view and the number of views** (colony, close-up, corallites; one view alone) | `PICKD.SINGLE` added to `d0` for one photo alone; the view itself only in the draw | No | Agreed: the view a descriptor; several photos read through the most legible one, `PICKD.SINGLE` to go, "the mean plus a constant that the sheet fits" as fallback (§6.6). Built: PR 5 tested view (p 0.74) and one or several photos (own p 0.041, max-T 0.157): off. Step 3 gives a set of photos one node of its own | Covariates of the photo node; a set shown, one node whose prior is its photos' | REE-494 |
| 6 | **Coral quality (1 to 3) and the corals' seven tags** (981 and 142 photos) | Not in `d0` (curation and draw only) | No | Agreed: descriptors (§5). Built: PR 5 tested quality (p 0.39): off; the corals' tags are not on enough photos (REE-386) | Covariates of the photo node, as rows 4 and 5 | REE-494, REE-386 |
| 7 | **Source and observer** | Not in `d0` | No | Not in the synthesis's descriptor list. PR 5 tested the source (p 0.050, max-T 0.157): off; the observer an inert level (#1855) | A candidate covariate only if REE-494 keeps it | REE-494 |
| 8 | **The photo's time term** (everyone slower on it) | Added to `photoDiff` (`tm`), and netted from the time weight (`ti`) | No: the photos' time intensity is not served; κ is 0 | Not in the synthesis (response time is REE-406's complementary study). Built: #1842, #1843 with every link at 0, by Pierre's REE-406 Q1 | The photos' time intensity, and κ once its test passes | REE-409 |
| 9 | **Photo memory** (`MEM` buckets: new, shown never right, right once, right twice or more; `fam`) | `d0` + `fam`; prior [0, −0.5, −0.5, −1.5] worth 10 answers | C yes (one mean per observation, spread 0.984, no fading); F, S no | Agreed: μ_p(o) at the specimen, a lasting and a short-lived part (§6.3, §6.6). Built: #1834, the lasting part; switched on unshrunk (Pierre, 2026-12-08 07:39, «Ok pour b»). The short-lived part dropped: 5 of 871 coral returns within 10 answers. Fish: 46 returns | The memory starts at 0 with its estimated spread (the Elo's set prior is replaced, by design) | REE-485 |
| 10 | **The player's own mix-ups of a pair** (`cf`: `confTerm`, the player's pair score against the pooled one) | `dm` = `d0` + `fam` + `cf` | No | Agreed: ς_p(a, b), "the own part of each pair" in the player's state (§5, §6.4). Built: no. PR 7 (#1851) built the pooled pair rates only; no PR of the build path (§11) scheduled the player's own part | A player part per pair, 0 with a spread estimated on the pooled answers, read in the rule-out chance | **None: new issue needed** |
| 11 | **Look-alike pairs and growth forms** (declared, from the data, seeded from iNaturalist) | `plausibleK` (the guess 1 / k), `pgLook` (the progress weight), traps | Partly (C, F, S): g = 1 / `plausibleK`, which reads the declared look-alikes and shared IMR forms | Agreed: the guess computed from what the player cannot rule out (§6.4, fork E (b)); the pair's descriptors set the start of ς(a, b). Built: PR 7 (#1851), classes look / form / far; no served model carries the block. Corals pass (8 of 10, p 0.017), fish not yet | The pair's rate, its start from its class | REE-438, REE-478 |
| 12 | **The format** (`df`, `dt`: the sheet's offsets per format) | The ability steps take `dm − df`; the bar takes `df` | C yes (the `fmt` level); F, S no: the fish's format spread was measured at 0.006 beyond the guess 1 / k; the offsets are added only to the hold's prediction (`holdE`) | Agreed: φ_f, a procedure's residual (§6.3); REE-393's cells. Built: PR 5 / PR 6 as a pooled level. Open: the corals' hold may count the format twice | The `fmt` node, 0 with the level's spread | REE-472 |
| 13 | **A unit's difficulty** (`gd`, `genusDiff`, `mu`) | The photo Elo's unit offsets G, per subject | C, F yes (unit nodes); S no nodes (the pooled spread only) | Agreed: β_n (§6.3). Built: PR 5, PR 6. Sea slugs: "the measure cannot tell" (163 answers, one test player), so no node | Sea slugs: unit nodes starting from their photos' mean ease or a borrowed spread, until their answers can estimate them [inferred] | **None: new issue needed** (sea slugs) |
| 14 | **The species under the unit** | None (a fish species is its own unit) | C yes (131 nodes); F no (PR 5 p 0.16; step 3 adjusted p 0.22); S no | Agreed: the lineage below the node asked (§6.1). Built: PR 5 | The species node, read at each refit | REE-437 (refits) |
| 15 | **Ranks above the unit and the hand-made groups** (WoRMS lineage; the IMR lecture groups, the fish's regional key) | None in the prediction | No | Agreed: nodes are data, a node inert until measured (§6.1; Pierre, 2026-12-07). Built: PR 5 (every rank off), step 3 (the groups: corals −0.0002, fish −0.0009) | Read again at each refit | None needed |
| 16 | **A unit's start from the level** (`START`, `levelMove`), a fish species from its family (`from`) | `abilityOf`, `playerStart` | Yes (C, F, S): root, then `from`, then the unit | Agreed: a node leans on its parent by itself (§6.5). Built: PR 6 (#1831) | Kept | None needed |
| 17 | **The player's own part below the node asked** (a species unlike its genus, for this player) | None | No | Agreed in form (fork C (a), §6.3); the comparison's question 3 (a): kept at 0 until the fit shows it. Built: no test yet ("A player's own term below the node asked: question 3, and step 4's test", comparison §7.2) | A player part at the species, 0 with its spread | **None: new issue needed** |
| 18 | **First-launch answer** (new, IMR course, know well: 0, 0.4, 1.0 × 0.8) | `CHOICE`, `playerStart` | Partly: `M.pr`, estimated per answer; all three at the pooled mean (the devices' means differ less than their noise) | Agreed: the root's start by answer, estimated (§8). Built: #1837, #1846 | Kept as an estimated prior | REE-475, REE-458 |
| 19 | **Recall after a break** (R, Rc) | `model.js` `recallOf`: FSRS's curve with set constants, stability from σ(ability − unit offset) | Yes, R (C, F, S), still computed with the set constants and the Elo-era unit offset; Rc the bar only | Agreed: "the recall of a name form" estimated; the FSRS constants borrowed until then (§8). Built: not estimated | The recall's parameters estimated on the comebacks; the stability read from the state's own unit part | **None: new issue needed** |
| 20 | **Response-time weight** (`RTIME`, `rtWeight`) | A right answer's two steps × w | No: the seconds are observed beside the answer with every link at 0 (C, F) | Not in the synthesis. Pierre, REE-406 Q1 («ok»): links switch on only where their test passes | The links L_right, L_wrong, once decided | REE-409 |
| 21 | **The enlarging mark** | None | C observed (base, habit), link 0 | Not in the synthesis. Built: #1843 | γ, once decided | REE-409 |
| 22 | **A smaller fault's size** (`PART`: half, a quarter) | The miss's two steps × the size | No (the bar only) | Agreed: replaced by the steps (§8 "Legacy that goes"). The steps are not built | Its size on the state's step until the steps exist | REE-460 |
| 23 | **Learning with practice; the burst after new units** | None explicit (the Elo's steps and volatility `vr`) | No: the practice curve failed its test (PR 6) | Agreed only as "Later": what each exposure teaches (§11) | A growth term at the root and the unit, if its test passes | REE-474, REE-480, REE-485 |
| 24 | **A ceiling** (a photo nobody can identify) and **the taken-in chance** | None | No | A hypothesis, "the weakest of S3"; the synthesis says it must earn its place before it is built (§6.9, §11). Step 3: no answer separates a ceiling from a difficulty yet | The ceiling at 1 by structure; a prior from the descriptors when tested | None yet: a reading first |
| 25 | **Steps along the tree** (a question's forks multiplied) | None | No | Agreed: sums first, steps with the first format that has several (fork B (a); comparison question 2 (a)). Not built, by that decision | The step form, tested with that format | REE-362 |
| 26 | **A kind** (life stage, sex, phase) as a node | Juveniles and phases on their unit's mastery (draw and bar) | No | Agreed: a kind is a node (§5, §6.1). Built: PR 5 tested the fish's phase as a tag (spread 0: off); never as a node | A node under the taxon, 0 with its spread | REE-52 for the flags; **a node: new issue needed** |
| 27 | **The slate, the bonus genera, commonness** | Not in the prediction (the draw and the path) | No | Agreed: commonness read by the objective, not the prediction (§5) | Not a prior | None needed |
| 28 | **The bar's inputs** (`dm` with the photo, memory and mix-ups; `mu`; `df`; `Rc`; the look-alike test) | `domStep`, the progress weights | Kept on the proof side, with the Elo-era values | Agreed: one state read two ways, prediction and proof (§6.5, §10.1). Built: the prediction only; the proof still reads the Elo era's inputs [code] | The proof read from the state once the parts above exist | Outside this audit |

## 4. Rows that need a new issue

1. **Row 10, the player's own mix-ups of a pair.** The Elo read them (`cf`); the synthesis agreed them (ς_p, §6.4); no
   PR scheduled them, and PR 7's guess holds the pooled rates only.
2. **Row 13, the sea slugs' unit difficulty** (and, with REE-494, their photos). Their state has no node at all; their
   photos carry a judged ease and their units had Elo offsets. A prior from the ease, or a borrowed spread (the
   synthesis's question 8), until their answers can estimate their own.
3. **Row 17, the player's own part below the node asked.** Agreed in form, deferred by question 3 (a) until a test
   shows it; the test (a player's record on a species predicts their next answer on another specimen of it, beyond the
   genus) has no issue.
4. **Row 19, the recall after a break.** Still FSRS's set constants and the Elo-era unit offset; the synthesis lists it
   as estimated.
5. **Row 26, a kind as a node** (REE-52 covers the judging flags, not the node in the fit).

Row 24 (the ceiling) needs a reading before an issue; row 28 (the proof) is outside this audit's question.

## 5. What was checked, and how

- The served models were read part by part from `tools/sync/src/statemodel.gs` with a throwaway script (the levels of
  `b`, the keys of `p`, `pr`, `gs`, `t`). [code]
- `scoreAnswer`'s inputs were traced from `scoreInputs` to `stateScore`: under the state, `d0`, `fam`, `cf`, `df`, `dt`,
  `mu`, `ti` and `z` reach the bar (or nothing) and never `stateStep`; `R`, `k`, `chs`, `from`, `c` and the photo
  files do. [code]
- Not verified: the answer log (no row read); whether the switch-on read the photo memory as PR 6's item 4 (the record
  does not say); the PR numbers of the rewrite are those the notes cite.
