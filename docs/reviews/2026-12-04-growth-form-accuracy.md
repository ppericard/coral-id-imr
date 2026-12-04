# Corals: how accurate are the judging pass's growth-form guesses, per form? (REE-306, read-only, 2026-12-04)

Linear REE-306, from Pierre's question of 2026-11-26 12:02 on closing REE-108 («La forme de croissance est toujours
évaluée par la passe de jugement? J'ai souvenir qu'on n'était pas hyper bon sur ça.») and his 13:25 «J'ai très peu noté
à la main des formes». Read-only: no photo was judged (rule P7), `curation.json` was only read (rule A1), the sheet was
not reached (rule D1), and no app code changed. The script is `tools/studies/ree306/formacc.py`; every figure below is
its output at `main` `a791d21e` of 2026-12-04, from committed files and their git history. Labels (rule W11):
**[measured]** by the script, **[read]** in a file or a quoted source, **[inferred]** arithmetic or reasoning from those,
**[guess]** a hunch, not checked. I looked at no photo.

## Summary

1. **There is no reference big enough to give an accuracy per form, and none at all for Encrusting, Massive or
   Foliose/Plating.** Pierre's own forms in the repository number **11** (not the 1,015 the admin counts) **[measured]**. The other 1,004
   entries in `curation.json` `gf` are the pass's own forms, written by the auto-sort. No Check (blind retest) was ever
   answered, no IMR form-slide photo is in the app, and no `gf` entry was ever changed **[measured]**. So the accuracy
   the admin shows, **96.1%** (975 of 1,015), compares the pass with itself. It is not a measure of the guesses.
2. **Against Pierre's 11 forms, the guess agrees on 5 (45%, exact 95% interval 17-77).** Leaving out the photos where
   either side says "form not visible" (`x`): 5 of 7 (71%, 29-96). Per form the counts are 1 to 5 photos and every
   interval spans most of 0-100. They show no form to be good or bad. Three of the six disagreements are one genus and
   one question: Pierre says Mushroom (`U`) on three Lithophyllon photos the pass called `x` **[measured]**.
3. **The one thing that can be measured at scale is how often the pass repeats itself.** The same 1,622 photos were
   judged in two imports of the candidate pass (2026-11-01 and 2026-11-03, the same form instructions). The two give
   the same form for **73%** (71-75) **[measured]**. Where two judgments of one photo differ, at least one is wrong, so
   the mean accuracy of the two runs is at most about **87%** overall **[inferred]**, and at most about 74% for what run
   2 calls Encrusting and 80% for Massive and Submassive. Per form, run 2's guess was repeated by run 1 for:
   Mushroom 90%, Branching 83%, Form not visible 83%, Foliose/Plating 79%, Tabulate 75% (16 photos), Massive 61%,
   Submassive 60%, Encrusting 48% (table 3).
4. **The weakness is systematic, not scatter.** The disagreements sit in a few genera and one change repeats: all 22
   Trachyphyllia photos changed between the runs (21 from Mushroom to Massive) and all 15 Cynarina photos went from
   Mushroom to Massive; 19 of 30 Isopora from Submassive to Branching; 18 of 45 Diploastrea from `x` to Massive
   **[measured]**. The runs read the same definitions
   differently for a genus, so a form can be reproducible and still wrong, and two runs of the same pass can share
   a bias that this study cannot see **[inferred]**.
5. **Which forms can the guesses be trusted for?** I can rank them by reproducibility only (summary 3). Mushroom,
   Branching and Foliose/Plating are repeated most often. No form has an accuracy against Pierre's judgment that the
   data can support, so "trusted" cannot be said of any form on evidence **[inferred]**. I set no threshold: the figures
   and intervals are in the tables for the integrator and Pierre to read.
6. **To know the accuracy, Pierre's forms on a sample are needed.** A proposal is in section 6. Nothing was asked of
   Pierre here, and no pass was run.

## 1. What reference forms there are

| Source | Photos | Why it counts or not |
|---|---|---|
| `curation.json` `gf`, written by Pierre's clicks | **11** | Entries with no line in the auto-sort's log. Set 2026-10-31 and 2026-11-01. 4 of them are in the 40-photo test batch of 2026-10-31 (`forms.json` `batch`) **[measured]**. |
| `curation.json` `gf`, written by the auto-sort | 1,004 | The letter equals the form in the auto-sort's log code, and all 1,004 were added by the commits that logged them (the auto-sort writes `gf` for the photos it adds, `autosort.js`; rule A1 calls these proposals) **[measured]**. A form of the pass's own, no reference. |
| Entries of `gf` that ever changed, over 112 commits of `curation.json` | 0 | Nobody corrected an applied form **[measured]**. Pierre's «J'ai très peu noté à la main» fits: not corrected is not confirmed **[read]**. |
| Checks (a sure add held back and shown blind, `autosort.js`) | 96 logged, 0 answered | The auto-sort's own blind comparison of Pierre with the pass has had no answer, so its form gate (0.80 after 10 comparisons) has never had a comparison **[measured]**. 65 of the 96 are adds that carry a form. |
| IMR lecture photos from the form slides (slides 3-10) | 0 | The 119 lecture photos with a slide start at slide 16. The IMR forms exist as definitions only, with no photo labelled by IMR **[measured]**. |
| `forms.json` `form` (old Coral Finder letters) | not used | A hint by its own note, converted one-to-one for a few letters; not an independent label **[read]**. |

**The admin's line.** `formAgree()` counts the draft's `gf` as "your forms" (`admin.js`). Read from the files it gives
975 of 1,015 (96.1%). Of its 40 disagreements, **34 are on forms the auto-sort wrote** and 6 on Pierre's own. The 34
are photos whose written form is run 1's, where the later import says otherwise (first logged 2026-11-08; why that
stale value was applied is not established) **[measured]**. So the line compares the pass with an earlier run of itself
for almost every photo it counts. I replicated the line from the data files, not by running the admin **[inferred]**.

## 2. The guess against Pierre's own 11 forms

Guess = the dashed guess in `forms.json` at the commit where Pierre's entry first appears. The guess now (candidate
pass `fm`, else `forms.json` `gf`) is the same for all 11, so one table serves both.

| photo | set on | Pierre | guess |
|---|---|---|---|
| acropora-cand-269293624 | 2026-10-31 | T | T |
| acropora-cand-339004335 | 2026-10-31 | B | B |
| acropora-wide-580859207 | 2026-10-31 | T | B |
| acropora-wide-745206089 | 2026-10-31 | B | B |
| imr-p12_i8 | 2026-10-31 | S | B |
| imr-p12_i9 | 2026-10-31 | S | S |
| imr-p16_i6 | 2026-10-31 | S | S |
| imrl-p8_i9 | 2026-10-31 | x | B |
| lithophyllon-macro-746236865 | 2026-11-01 | U | x |
| lithophyllon-macro-746237703 | 2026-11-01 | U | x |
| lithophyllon-medium-746236878 | 2026-11-01 | U | x |

Confusion counts (rows = guess, columns = Pierre): B: B 2, S 1, T 1, x 1; T: T 1; S: S 2; x: U 3. **[measured]**

| form | the guess says it | and Pierre agrees (exact 95%) | Pierre says it | and the guess agrees (exact 95%) |
|---|---|---|---|---|
| B Branching | 5 | 2 (40%, 5-85) | 2 | 2 (100%, 16-100) |
| T Tabulate | 1 | 1 (100%, 2-100) | 2 | 1 (50%, 1-99) |
| U Mushroom | 0 | n/a | 3 | 0 (0%, 0-71) |
| S Submassive | 2 | 2 (100%, 16-100) | 3 | 2 (67%, 9-99) |
| x Form not visible | 3 | 0 (0%, 0-71) | 1 | 0 (0%, 0-98) |
| E, M, F | 0 | n/a | 0 | n/a |
| all | 11 | 5 (45%, 17-77) | 11 | 5 |

What this can and cannot say:
- Encrusting, Massive and Foliose/Plating have **no** reference photo, and Mushroom has three from one genus. The
  figures are descriptive. An interval of 5-85 or 0-71 excludes nothing **[inferred]**.
- The 11 are not a sample of the guesses: they are 4 Acropora photos, 4 IMR lecture photos and 3 Lithophyllon photos
  (4 of the 11 were in the test batch of 2026-10-31), chosen by Pierre's clicks, not drawn. Whether he clicked mostly where he disagreed or where he
  was sure is unknown, so the 45% may be too low or too high **[guess]**.
- The three Lithophyllon photos are one genus and probably few colonies, so they count as less than three. They are a
  question about `x` ("form not visible", `judging/BRIEF.md`: only when the shape really cannot be read) more than about
  shape recognition: Pierre gives the genus's form on a macro and a close-up photo, the brief says `x`. This is
  consistent with his 2026-11-26 words on REE-366 that growth form is a poor indicator for a genus and that the
  agents' judgment must not keep a photo out **[read]**. The reason for these three clicks is not recorded **[inferred]**.

## 3. The guess against itself: two imports of the candidate pass

`data/suggest.json` at `7f2a9d29` (2026-11-01, 1,803 photos judged) and `b3302efe` (2026-11-03, "the calibrated pass",
1,622 judged, all of them in the first). The `form` section of `judging/AGENTS.md` (today `BRIEF.md`) is the same at
both commits (the file's diff starts below it), and both runs worked from 500 px contact sheets for view, genus and
form: only quality and crop moved to full size on 2026-11-03 **[read]**. Whether the second run saw the first run's
guesses is not recorded **[not verified]**; if it did, the agreement is too high. 1,622 photos, polyps flag ignored.

| form of run 2 | photos | run 1 gave the same (exact 95%) | ceiling on the two runs' mean accuracy | run 1 gave instead |
|---|---|---|---|---|
| B Branching | 306 | 83% (79-87) | 92% | S 31, F 14, T 3, x 3 |
| E Encrusting | 107 | 48% (38-58) | 74% | x 26, S 9, F 8, M 7, B 6 |
| T Tabulate | 16 | 75% (48-93) | 88% | B 4 |
| U Mushroom | 236 | 90% (86-94) | 95% | x 19, F 4 |
| M Massive | 528 | 61% (56-65) | 80% | x 99, E 37, U 36, S 33, F 3 |
| S Submassive | 43 | 60% (44-75) | 80% | M 7, x 6, B 2, F 1, E 1 |
| F Foliose/Plating | 268 | 79% (74-84) | 90% | E 26, x 13, B 11, S 4, M 2 |
| x Form not visible | 118 | 83% (75-89) | 92% | M 7, S 6, E 4, B 2, U 1 |
| all | 1,622 | 73% (71-75) | 87% | Cohen's kappa 0.68 |

**[measured]**, the ceiling **[inferred]**: where the runs differ at least one is wrong, so the mean of the two accuracies
on a set is at most (1 + share that agree) / 2. It is a point estimate before sampling error, and it holds only if each
photo has one true form. It bounds the mean of the two runs, not run 2 alone: one run may be better than the other, and
nothing here says which. Where the categories overlap (Massive and Submassive, Encrusting and Foliose) a photo may have
no single true form, and the disagreement then measures the categories, not the pass **[guess]**.

- Leaving out the photos either run called `x`: 1,089 of 1,338 (81%, 79-83) **[measured]**. 186 of the 435
  disagreements involve `x` (run 1 gave `x` where run 2 gave Massive 99 times).
- The runs flagged the form unsure for 8 of the 1,622 photos in run 2, so the flag cannot be assessed **[measured]**.
- Where it sits: Turbinaria 31 of 62 differ, Tubastraea 24 of 37, Diploastrea 22 of 45, Trachyphyllia 22 of 22,
  Dipsastraea 19 of 48, Isopora 19 of 30, Echinophyllia 18 of 24, Pectinia 16 of 25, Cynarina 15 of 15. The largest
  single changes: Trachyphyllia Mushroom to Massive 21, Isopora Submassive to Branching 19, Diploastrea `x` to Massive
  18, Cynarina Mushroom to Massive 15, Dipsastraea `x` to Massive 15, Turbinaria Encrusting to Massive 14 **[measured]**.
  The IMR Mushroom is "solitary and free-living", which Trachyphyllia and Cynarina arguably are, so the two runs answered
  one definition question two ways. Which is right is Pierre's, not this study's **[inferred]**.
- Which run's form the game holds: of the 435 photos the runs disagree on, `gf` holds run 1's form for 34, run 2's for
  186, and none is written yet for 215 **[measured]**.
- Intervals treat photos as independent. Several photos of one genus or one colony are not, so the true intervals are
  wider **[inferred]**. The 415 photos of the 2026-11-24 pass have one run only and are not in this table.

## 4. Reading it, form by form

No hand-set "good enough" level is used. In the order of how often run 1 repeated run 2 (a ceiling, never an accuracy):

- **Mushroom (U)**: repeated 90% (86-94); the misses are `x` (19) and Foliose (4). Against Pierre: no U guess among the
  11 and three of his U were called `x`. Reproducible, and its one known boundary is `x` for a free-living genus.
- **Branching (B)**: 83% (79-87); the misses are Submassive (31, 19 of them Isopora). Against Pierre: 2 of 5.
- **Form not visible (x)**: 83% (75-89), but run 1 gave Massive for 7 and Submassive for 6 of what run 2 calls `x`; and
  Pierre's three U against the pass's `x` are the one clear disagreement with him.
- **Foliose/Plating (F)**: 79% (74-84); misses are Encrusting (26, 16 of them Echinophyllia and Mycedium).
- **Tabulate (T)**: 75% (48-93) on 16 photos. Against Pierre: the one T guess was right, and 1 of his 2 T was found.
  Too few to read.
- **Massive (M)**: 61% (56-65) on 528, the biggest form; run 1 gave `x` (99), Encrusting (37), Mushroom (36) or
  Submassive (33) for most of the rest. No reference photo of Pierre's.
- **Submassive (S)**: 60% (44-75) on 43; run 1 gave Massive for 7 and `x` for 6. Against Pierre: both S guesses were
  right, and 2 of his 3 S were found.
- **Encrusting (E)**: 48% (38-58) on 107, the least repeated; run 1 gave `x` for 26 of them. No reference photo of
  Pierre's.

## 5. What the study cannot tell

- The accuracy of any form against a trusted label: the reference is 11 photos, mostly Acropora and Lithophyllon (the
  lecture photos' genus was not looked up), not drawn **[measured]**.
- Whether the pass's bias is shared by both runs. Reproducibility is necessary for accuracy, not sufficient.
- Whether Pierre would agree with himself: there is no retest of his own forms (the admin's `retest` log is empty),
  and the forms' boundaries (Massive/Submassive, Encrusting/Foliose, `x`) may be ambiguous to him too **[measured]**.
- What a wrong form costs in play. A form ranks the pairing of the quiz's mix-up photos and fills the Coral ID Key
  tiles, never filters (rule C4, `autosort.js` comment); no player data was looked at here **[read]**.
- The 2026-11-24 pass (415 photos) and the forms-only pass (`judging/game-forms.json`, 222 photos): no second run of
  either exists to compare.

## 6. A reference sample to propose (nothing was run, nothing asked)

The issue's next action: if the reference is too thin per form, propose a small sample before measuring. It is thin
(11, none for three forms), so:

- **Sample**: photos with a guess in force (2,886 by form of the guess: B 515, E 154, T 27, U 456, M 720, S 125,
  F 433, x 456), drawn at random within each guess form, Pierre labelling **blind** to the guess (no dashed guess shown).
  The admin's Check mechanism already does this blind for one photo in 20; a draw by guess form needs the same screen
  with a different draw, or a list of ids in `tools/studies/ree306/`.
- **Size**: at an expected 80% accuracy, 32 photos per form give an exact 95% interval of at most +-15 points and 70 give
  +-10 **[inferred]** (the 80% is an assumption). For 8 labels (7 forms and `x`): about 256 photos for +-15, about 560 for
  +-10. Tabulate has 27 photos with a guess, so all of them. A smaller first step: **the 65 Checks already waiting** in
  Pierre's swiper (a blind answer on each, Massive 18, Foliose 11, Mushroom 9, Branching 7, Encrusting 7, `x` 7, Tabulate
  3, Submassive 3) would give about 8 per form for no new tooling, so intervals of +-25 points or more.
- **Who labels**: Pierre, or a second IMR labeller for a part; the choice of Pierre as the reference is his, and so is
  the question of a second labeller or his own retest on 20-30 photos, which would show how far his forms repeat.
- **What to decide first**: how `x` is used (Pierre's U on Lithophyllon macro against the brief's `x`), and Mushroom for
  Trachyphyllia and Cynarina: one rule each would remove most of the disagreements in section 3. These are Pierre's,
  not the integrator's (rule W27; they change what a photo's form means).
- **Not proposed**: another judging pass (rule P7: a pass over more than 100 photos needs his OK, with its cost, and
  a pass by the same agent would add a run, not a reference).

## Reproduce

    python3 tools/studies/ree306/formacc.py

Needs the full git history. Inputs: `curation.json`, `forms.json`, `data/suggest.json`, `data.json` and their
history. Choices I made: Pierre's clicks are the `gf` entries with no auto-sort log line; run 1 and run 2 are the two
imports named above; intervals are exact (Clopper-Pearson), no correction for the number of forms; the sample sizes
assume 80% accuracy. Nothing else was decided.
