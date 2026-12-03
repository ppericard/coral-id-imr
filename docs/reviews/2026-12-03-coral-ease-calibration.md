# Corals: the calibration batch of the 1-5 ease grid against Pierre's quality 1-3 (REE-386)

Status: done on 2026-12-03, blind judging then comparison; nothing imported. Pierre decides from the verdict below
whether the remaining batches of the pass run. The grid: [judging/GRID.md](../../judging/GRID.md), the coral lines in
[judging/BRIEF.md](../../judging/BRIEF.md) "Ease: 1 to 5", `tools/fish_judge.py` `RUBRICS["coral"]` (#1749).

**Approval (rule P7).** Pierre, 2026-12-03 10:43 Manila, «Oui, plutôt», to a calibration batch of about 150 photos first,
then the rest in 3 or 4 batches of at most 400 if it fits. This batch judged 142 photos and no more.

## Verdict

**Yes, except the mushroom pose in the Corallites view.** The grid orders the coral photos the way his quality does,
at the strength two different measures can share; the one place where it fails by construction is a Corallites photo
of a mushroom coral, which the pose line "one whole polyp from above" cannot fit. Fix that line before the next batch
(below, "What to change"). The rest can run as planned.

- Measured: the mean ease rises with his quality, 2.11 (Poor), 3.31 (Fair), 3.94 (Good); Spearman's rho is 0.42 (95%
  bootstrap interval 0.27 to 0.56) on the 142 photos. All 9 Poor photos are at ease 3 or lower, 8 of them at 2.
- Inference: a rho near 0.4 is what two measures that share one criterion out of nine should give. His quality reads
  the fine detail at 100% only; the ease adds the pose, the frame, the light, the colour, the size, the background and
  the count, and those are what move most Good photos below 5 here (below, "Where they disagree"). A much higher rho
  would mean the ease only restates the quality.

## The sample

`tools/studies/ree386/sample.js`, seed **20261203** (mulberry32), drawn from the files alone: nobody looked at a photo to
choose it.

- The pool: the coral photos in play (`core.js` `applyCuration`, `applySlots`, the game list of every game genus, as
  `POOLS.slots` builds it), 1,663 photos; 981 carry his quality 1-3 (`curation.json` `quality`), the count of the P7
  request. Their spread: Colony 7 Poor, 493 Fair, 157 Good; Close-up 2 Poor, 175 Fair, 56 Good; Corallites 0 Poor, 71
  Fair, 20 Good.
- The draw: 9 cells, view x quality, 22 photos each, or all of a smaller cell; inside a cell a round robin over the
  genera in a seeded order, one photo per genus per round; then the Fungiidae topped up to 24 from the leftovers
  (3 added). Result: 142 photos, 43 genera, 24 Fungiidae (16 Colony, 8 Corallites).

| View | Poor (1) | Fair (2) | Good (3) |
| --- | ---: | ---: | ---: |
| Colony | 7 (all) | 23 | 23 |
| Close-up | 2 (all) | 22 | 22 |
| Corallites | none in play | 23 | 20 |

The sample over-weights Good and Poor against the pool, on purpose (each level gets a fair test), so the figures below
are the sample's, not the pool's.

## How it was judged

- Blind: the judge read `sample.js --blind` (photo, genus, family, view, growth form), never his quality; the key
  (`--key`) was written only once all 142 codes were in the judging file.
- Each photo from the project's R2 store at 1600 px (`core.js` `PHOTO_BASE`), on a sheet of two by
  `tools/studies/ree386/sheets.py`: the whole frame with a 10% grid, and two 100% crops of the 1600 px file (the
  sharpest area and the centre), to read the clarity tag as the quality's Good tests read the detail. Downloads stayed
  in the scratchpad.
- The coral rubric as written: the code's seven tags, flag `w`, the ease 1-5; visual criteria only, the identification
  taken as given; 5 codes marked `unsure` with the doubtful tag in the note.
- The file: [judging/coral-ease-calibration.json](../../judging/coral-ease-calibration.json), the codes as typed. The
  caps (`cap`, subject `coral`) changed none of them. `tools/studies/ree386/compare.py` computed every figure below.

## The figures (all measured)

### Ease against quality, all views (n = 142)

| Ease \ Quality | 1 Poor | 2 Fair | 3 Good | All |
| --- | ---: | ---: | ---: | ---: |
| 5 | 0 | 7 | 22 | 29 |
| 4 | 0 | 23 | 21 | 44 |
| 3 | 1 | 22 | 18 | 41 |
| 2 | 8 | 16 | 4 | 28 |
| 1 | 0 | 0 | 0 | 0 |
| All | 9 | 68 | 65 | 142 |
| Mean ease | 2.11 | 3.31 | 3.94 | |

Read as bands (Good with 5, Fair with 3-4, Poor with 1-2): 75 of 142 in band (53%), 45 one level out, 22 two or more.
No photo was typed 1: none in play hides its coral.

### Spearman's rho, with a 95% bootstrap interval (4,000 resamples, seeded)

| Subset | n | rho | Interval |
| --- | ---: | ---: | --- |
| All | 142 | 0.42 | 0.27 to 0.56 |
| Colony | 53 | 0.49 | 0.26 to 0.68 |
| Close-up | 46 | 0.47 | 0.21 to 0.69 |
| Corallites | 43 | 0.27 | -0.05 to 0.54 |
| Fungiidae | 24 | 0.47 | 0.05 to 0.79 |
| Not Fungiidae | 118 | 0.43 | 0.27 to 0.58 |

### Per view

| Ease \ Quality | Colony 1 | Colony 2 | Colony 3 | Close-up 1 | Close-up 2 | Close-up 3 | Corallites 2 | Corallites 3 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 0 | 0 | 4 | 0 | 2 | 8 | 5 | 10 |
| 4 | 0 | 7 | 9 | 0 | 7 | 8 | 9 | 4 |
| 3 | 1 | 9 | 7 | 0 | 8 | 5 | 5 | 6 |
| 2 | 6 | 7 | 3 | 2 | 5 | 1 | 4 | 0 |
| Mean | 2.14 | 3.00 | 3.61 | 2.00 | 3.27 | 4.05 | 3.65 | 4.20 |

### The Fungiidae (n = 24)

| Ease \ Quality | 1 Poor | 2 Fair | 3 Good |
| --- | ---: | ---: | ---: |
| 5 | 0 | 1 | 1 |
| 4 | 0 | 2 | 6 |
| 3 | 0 | 3 | 6 |
| 2 | 2 | 3 | 0 |
| Mean | 2.00 | 3.11 | 3.62 |

7 of their 8 Corallites photos were coded off the pose (`o`) or partial (`0`); the one that was not (photo 122) got a 5.

### The clarity tag against his quality

The clarity tag is the grid's fine-detail read (`s` = the quality's Good tests 1 and 2).

| Clarity \ Quality | 1 | 2 | 3 |
| --- | ---: | ---: | ---: |
| `s` sharp | 0 | 29 | 45 |
| `m` soft | 8 | 37 | 20 |
| `b` blurred | 1 | 2 | 0 |

Read as `s` = Good, `m` = Fair, `b` = Poor: 83 of 142 (58%). The quality pass measured 73% exact in 2026-11 on 44
other photos (BRIEF.md "quality").

## Where they disagree

The 22 Good photos judged 3 or lower carry, as measured on their codes: clarity `m` or `b` 15, dim light 8, partial 6,
another coral in view 5, off the pose 4, colour loss 4 (a photo can carry several). The reading of each photo below is
mine, from what it shows (inference). Photos are numbered as in the sample (`sample.js --key`, `n`).

**Good photos judged 2**
- Photo 31, `montipora-cand-269472740`, Close-up, `o1d1ml12`: the colony seen from the side, the corallites do not face the
  camera, dim blue water. His Good fits sharp detail; the grid's Close-up pose wants the surface facing the camera.
  A real difference of measure.
- Photo 51, `favites-cand-616646748`, Colony, `p1g1ml12`: three mild shortfalls (slight grey-green cast, soft at 100%, busy
  rubble). The grid says two mild shortfalls are 3 and "several strong" are 2; three mild fall between, and I took the
  lower (GRID.md "Between two levels, take the lower"). Possibly a level too low.
- Photo 52, `hydnophora-cand-261938914`, Colony, `p0d0ml12`, and photo 92, `plerogyra-cand-576329901`, Colony, `p0d0ml12`: a night or
  dark-water colony, cut by the frame, the colony itself unevenly lit. His Good says the detail is there; my `m` may be
  one level harsh on both (the 100% crop was on the darker part).

**Good mushroom corals in the Corallites view judged 3**
- Photos 4 (`lithophyllon-macro-746237703`), 30 (`lithophyllon-macro-746236865`) and 136 (Lithophyllon), all `o0g0sl13`: crisp
  septa filling the frame, the photo a part of the polyp at a grazing angle. The BRIEF's line "a mushroom coral, in any
  view: the one whole polyp from above" makes every such photo partial (at most 4) and off the pose by construction, so a
  sharp, textbook septa photo cannot reach 5. Photo 122 (Danafungia, the centre and mouth from above, `p1g0sl15`) shows I did
  not apply the line evenly either: it is hard to apply in that view.

**Fair photos judged 5**
- Photos 6 (Goniastrea), 43 (Echinopora), 97 (Leptoria), 122 (Danafungia) and 124 (Dipsastraea), all Corallites, and
  photos 90 (Leptoria) and 134 (Leptoseris), Close-up: every one sharp and plain on the 1600 px file and its 100% crops. His Fair
  likely comes from softness or noise reduction at 100% on a larger original that the 1600 px file no longer shows
  (inference: BRIEF.md "quality" names exactly that, "softness that shows only at 100%"). Five of the seven are
  Corallites photos, where the ease rests almost only on the clarity tag: this is why that view's rho is the weakest.

**The Poor photo judged 3**
- Photo 78, `porites-cand-461415421`, Colony, `p1g1ml13`: a whole colony from above, but a 448 px file. The grid has no line
  on a small file; the fish's `b` includes "low resolution", and I typed `m`. On the fish's reading it is `b`, at most 2.

## What to change before the next batch (proposals: the integrator decides which are its call)

1. **The mushroom pose, by view.** Keep "one whole polyp from above" for the Colony view (and a Close-up that shows the
   whole polyp); in the Corallites view a mushroom coral's pose is the septa facing the camera, as for any corallite, and
   the whole polyp is not asked. This is the one exception in the verdict.
2. **A small file.** Say that a photo under 1000 px on its long side whose detail is mush is clarity `b`, as the fish's
   `b` reads "low resolution" and as BRIEF.md's quality Poor names "under 1000 px with noise or oversharpening mush".
3. **Three mild shortfalls.** GRID.md does not say whether three mild shortfalls are 3 or 2; I took 2. A one-line
   answer in GRID.md would apply to every subject.

## Limits

- One judge, one pass, no repeat: the judge's own consistency is not measured (photo 122 against photo 4 above is one slip).
- The sample over-weights Good and Poor; rho on the pool, where 75% of the rated photos are Fair, would differ.
- His quality is the reference here, but it measures a different thing; only the players' answers can tell whether
  the ease predicts difficulty (as the fish's did in [the REE-85 study](2026-11-23-fish-ease-vs-answers.md)).
- The images were the 1600 px files on R2, not the iNaturalist originals.

## Reproduce

```
node tools/studies/ree386/sample.js --counts
node tools/studies/ree386/sample.js --blind DIR/blind.json
python3 -I tools/studies/ree386/sheets.py DIR/blind.json DIR/work     # the judge's sheets, DIR outside the repository
node tools/studies/ree386/sample.js --key DIR/key.json                 # only after the judging
python3 -I tools/studies/ree386/compare.py judging/coral-ease-calibration.json DIR/key.json
```
