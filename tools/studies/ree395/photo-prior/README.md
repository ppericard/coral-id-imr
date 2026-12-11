# REE-494: the photo's prior difficulty as the prior of a photo part of the offline fit

Pierre, 2026-12-11 15:06 Manila, on a photo's difficulty estimated from its judged ease, its view, its zoom and its
quality: «ça c'est l'a priori. Je croyais qu'on avait gardé notre a priori dans notre nouveau moteur bayesien????» The
Elo engine gave a judged photo a prior from its ease (`model.js` `photoDiff`); the player state has no photo part. This
folder judges one, with the photo's descriptors as its prior mean, on held-out players. The questions, the gate and the
reading: [docs/reviews/2026-12-11-photo-prior-part.md](../../../../docs/reviews/2026-12-11-photo-prior-part.md), whose
section 1 was committed before any fit was run (rule L11). Offline only: nothing here is served, changes the app,
writes the sheet or reaches it from a test (rules D1, L11, L12). **No level is switched on anywhere.**

**One fit, not a second one.** Every figure is computed by the offline fit's own code
(`../rewrite-pr5/levelfit.py`, loaded through step 3's tool `../photo-part/photofit.py`, whose readings and record
writer this one calls). This folder adds the descriptors on each row (`prep.js`), the family and its readings
(`priorfit.py`) and the record (`prior.json`). `levelfit.py` gained one thing, on the item side: a **regression part**
(`regression`, `reg_mean`, `Study.test_reg`), whose columns take fitted weights drawn around 0 with one fitted spread,
and which the held-out filter adds to a question's pooled difficulty. Its own figures and `params.json` are unchanged
(`levelfit.py --check`).

    node tools/studies/ree395/photo-prior/prep.js --coverage
    node tools/studies/ree395/photo-prior/prep.js <extract.json> <export.json>
    python3 tools/studies/ree395/photo-prior/priorfit.py run <export.json> <report.json> [--subject <id>] [--out <prior.json>]
    python3 tools/studies/ree395/photo-prior/priorfit.py --check

**Inputs, private (rules D1, D2, L12).** The fit's own: the canonical extract of the sync sheet's Answers tab
([tools/sheetdata/](../../../sheetdata/README.md)), every row from the first, players as P1, P2..., outside the
repository and deleted after the run.

## The model

A question's photo part is one more difficulty: `w · z + b`, with `b ~ N(0, τ²)` the part of the photos shown (step 3's
`photo` level) and `w · z` its prior mean, the reference model's `β_x = ωᵀ (z(x) − z̄) + ε_x`
(`docs/reviews/2026-12-05-engine-reference-model-synthesis.md` section 6.3).

- **The descriptors `z`** (`prep.js`), read from today's content files through the core's one reader (`core.js`
  `statePhotoDesc`, which the game and the replays use): the judged ease (one column, counted against);
  each of the seven judged tags of a fish or a sea slug (`judging/GRID.md`: pose, whole, light, colour loss, clarity,
  size in the frame, count), a coral's view (its zoom level) and its quality 1 to 3 when rated, one column per value;
  and whether the photo in play is a crop. Every column is centred on the mean of the photos of its list (a fish's or
  a sea slug's list in `<subject>-game.json`; a coral's genus), as the Elo engine centred the ease on the unit: the
  prior places a photo among its unit's photos and never moves the unit. A photo without a descriptor counts 0, its
  list's mean. A question that shows several photos takes their mean.
- **The weights `w`** are drawn around 0 with one fitted spread per subject, so a descriptor the answers do not
  support keeps a weight near 0; none is set by hand.

## The family and the three forms

One family, `photo part`, under the fit's forward selection and `RULE`:

| Level | What it is | The spread the rule reads |
| --- | --- | --- |
| `desc` | the descriptor prior alone, no part per photo | the standard deviation of `w · z` over the answers with a descriptor |
| `photo` | step 3's form: a part per photo shown, around 0 | τ |

The prior alone is `desc` on the base; the form without descriptors is `photo` on the base; the photo part with its
prior is both on, the second passing on top of the first.

## The record (`prior.json`)

Aggregates only, no player label, no answer. Per subject: `log` (the rows read), `base`, `answers`, `players`,
`tested_players`, `verdict`, `described` (answers with a photo logged, with every photo described, with none, with
several photos), `both` (both levels against the base, descriptive: gain, players better and worse, its own
uncorrected p), `levels` (the fit's form: `on`, `why`, `tau`, `test`; for `desc` its `weights` as `{column: [weight,
standard error]}`, their spread `weights_sd` and, when it is on, `weights_joint` at the fit with every level on; for
`photo` its `ci95`, its `volume` and, when it is on, `tau_joint` and `nodes_summary`: how many nodes, the range of
their effects, how many stand 0.1 and 0.3 logit from their prior, how many rest on 5 answers or more; the nodes
themselves stay in the run's private report, a refit estimates them again) and `selection` (each step's `[id,
spread, the per-player gains at full precision, passes]`). Two readings beside the gate on each level: `hard` (step
3's: right minus expected on the quarter of a player's answers the level lowers most, without and with it) and, for
`desc`, `ease` (the same by band of the judged ease).

`priorfit.py --check` (standard library only) fails on: a rule that is not `levelfit.py` `RULE`; a base that is not the
levels on in `params.json`; levels that are not this family's; a recorded step whose verdict the rule, applied again to
its gains, does not give; a test without one gain per test player; a level on under the gate; nodes in the record, or
the summary of a level that is off; a file the game or the sheet loads that names this folder.

## The runs of 2026-12-11

Sheet rows 2 to 16343, every quiz answer (16,239 from 17 players) [measured]. Nothing is switched on.

| Subject | `desc` on the base | `photo` on the base | The second on top of the first | The rule |
| --- | --- | --- | --- | --- |
| Fish (8,641 answers, 12 test players) | +0.00058 nats, 11 better and 1 worse, max-T 0.002 | +0.00054, 11 and 1, 0.001; spread 0.32 [0.14, 0.72] over 5,954 nodes | `desc` on `photo`: +0.00050, 9 and 3, 0.010 | both on: the photo part with its prior |
| Corals (7,430, 15) | −0.00017, 7 and 8, 0.70 | +0.00337, 14 and 1, 0.024; spread 0.55 [0.41, 0.73] over 1,772 nodes | `desc` on `photo`: −0.00021, 6 and 9, 0.76 | `photo` on, `desc` off |
| Sea slugs (168, 1) | | | | the measure cannot tell |

The fish's ease weighs +0.064 ± 0.053 logit a point beside the tags; no weight stands apart from 0 on its own. Not an
independent look: these rows were examined before (#1828, #1891, REE-85).

## Tests

`node --test tools/studies/ree395/photo-prior/prior.test.js` (the descriptors on made-up records: the columns, the
centring, a question's mean, the fallback; the real files' coverage; `--check` on the committed record and on changed
copies) and `priorfit.test.js`, tagged slow (`test_prior.py`, with numpy and scipy: on made-up players, descriptors
that carry difficulty switch the prior on, with a part per photo on photos met often both switch on, and with nothing
planted nothing does). They live here, not in `tests/`: the unit suite does not run them, so run them with the study.
