# REE-437, step 3 of the engine rewrite: the photo's and the specimen's own part in the fit, with the hand-made groupings

The tools of step 3 of the status review's section 5 (`docs/reviews/2026-12-09-engine-rewrite-status.md`, branch
`claude/rewrite-status`), placed before PR 9 by Pierre on 2026-12-10 06:46. The questions, the gate and the reading:
[docs/reviews/2026-12-10-engine-step3-photo-specimen-part.md](../../../../docs/reviews/2026-12-10-engine-step3-photo-specimen-part.md),
whose section 1 was committed before any row was read (rule L11). Offline only: nothing here is served, changes the
app, writes the sheet or reaches it from a test (rules D1, L11, L12). **No level is switched on anywhere**: a level
that passes is recorded as passing, and its switch-on goes through a refit of the levels and a rules version, later.

**One fit, not a second one.** Every figure is computed by the offline fit's own code, loaded by path
(`../rewrite-pr5/levelfit.py`: the model, Q316's estimator, the held-out filter, `RULE`, the forward selection,
step-down max-T, the record's form and the rule applied again by `--check`). This folder adds three things: the keys
of three levels on each row (`prep.js`), the two families and their order (`photofit.py`), and the record
(`parts.json`). `levelfit.py` gained the three levels in its `factor`, and two helpers this tool calls instead of
copying (`ranks_of`, `served_by`); its own figures and `params.json` are unchanged (`levelfit.py --check`).

    node tools/studies/ree395/photo-part/prep.js <raw dir> <export.json>
    python3 tools/studies/ree395/photo-part/photofit.py run <export.json> <report.json> [--subject <id>] [--out <parts.json>]
    python3 tools/studies/ree395/photo-part/photofit.py --check

**Inputs, private (rules D1, D2, L12).** The fit's own: the Answers tab of the sync sheet, read-only through the Google
Sheets connector, columns C to G (`cg-*.json`), L (`l-*.json`), R to V (`rv-*.json`) and Y (`y-*.json`), saved in a
folder outside the repository and deleted after the run, with column A (`a-*.json`) for the player. Never read: B, P,
Q, X, the Activity tab. Players are P1, P2... in memory only (`../rewrite-pr5/prep.js` `playerKey`, REE-481); without
column A, devices stand in as D1, D2...

## The levels

| Family | Level | A node | Read from |
| --- | --- | --- | --- |
| groupings | `key:<rank>` | The hand-made group a unit sits in, at each rank of the subject's Key view above the unit asked (the corals' IMR lecture groups; the fish's regional-key groups, and the family above a genus unit; the sea slugs' groups), broadest first. A unit in no group takes nothing from the level | `data/<subject>-tree.json` `views.key` through `taxtree.js` (`ttSection`, `ttBuild`, `ttPath`), the unit by the id the content files hold (`core.js` `idDown`) |
| below | `species` | The species of the photo, where the subject's base does not hold it already | the fit's loader (`core.js` `stateTaxon`) |
| below | `obs` | The specimen: the observation the photos shown come from; a photo without one is its own | `core.js` `statePhotoMap` and `obsKey`, the key of the state's photo memory |
| below | `photo` | The photos shown: a photo alone, or the set of photos a question shows together | the Photos logged (`../rewrite-pr5/prep.js` `keyPhotos`: a Find the X's tile of the unit asked) |

- **The base** of a subject is the player side, the formats and the pooled levels on in `../rewrite-pr5/params.json`.
  Which levels are in is not decided again; their values are estimated on the rows read.
- **Order.** The groupings, then the levels below the unit on top of the groupings that passed. Within a family the
  fit's forward selection, so the specimen is tested against the photo and both against the species on the same
  answers. A level that splits the answers as another does is tested once (`levelfit.py` `same_partition`).
- **One photo, one set of parameters** (the Codex finding on #1820 carried on REE-395, 2026-12-09). The estimator is
  linear and cannot take the minimum over a question's photos, so a question that shows several photos has **one node,
  the set shown**: its parameters are one set by construction, and two photos' favourable values are never combined.
  A new set has no value of its own (it falls back on its specimen), and the fit cannot name the most legible photo
  of a set. The reference's minimum over the photos needs another estimator, or photos shown both alone and together.

## The record (`parts.json`)

Aggregates only, no player label, no answer. `levels_log`: the rows `params.json` was fitted on. `rule`: `levelfit.py`
`RULE`. Per subject: `log` (the rows its block was fitted on: two subjects may be judged on other rows), `base`, `answers`, `players`, `tested_players`, `verdict` (`null`, or "the
measure cannot tell" under the gate), `levels` (each in the form of the fit's levels: `on`, `why`, `tau`, `ci95`, `test`;
with `tau_joint` and `nodes` `[effect, variance, answers]` for a level that passes) and `selection` (per family, each
step's `[id, spread, the per-player gains at full precision, passes]`). Two readings beside the gate, descriptive:

- `volume`: the level's `nodes`, its `answers`, the `median` answers per node, `share_few` (the share of nodes with 5
  answers or more) and `share_two_players` (the share of its answers on a node two test players or more answered).
- `hard`: per test player, on the quarter of their answers whose held-out chance the level lowers most, right minus
  expected `without` the level and `with` it (means over the players), `nearer` (players nearer 0 with it) and
  `under_without` (players under their estimate without it).

`photofit.py --check` (standard library only) fails on: a rule that is not `levelfit.py` `RULE`; a base that is not the
levels on in `params.json` (so a refit of the levels asks for this run again); a level the Key view or this tool does
not name; a recorded step whose verdict the rule, applied again to its gains, does not give (`levelfit.py`
`check_selection`); a test without one gain per test player; a level on under the gate; nodes of a level that is off;
a block that does not name its rows; a node whose variance the fit cannot give (`levelfit.py` `node_bad`: negative, or
above what its level's spread and its answers allow); a player label; a file the game or the sheet loads that names
this folder.

## The runs of 2026-12-10

**Corals, sheet rows 4268 to 11748** (the note's amendment, section 1.8; results, section 9): 4,660 answers, 16
devices, 10 test players [measured]. Nothing is switched on.

| Level | Step | Nodes | Spread | Gain | Better, worse | max-T | The rule |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMR lecture groups (`key:group`) | 0 | 11 | 0.18 [0.01, 2.30] | −0.0002 | 4, 6 | 0.91 | off |
| Specimen (`obs`) | 0 | 1,200 | 0.52 [0.34, 0.79] | +0.0033 [+0.0013, +0.0052] | 10, 0 | 0.002 | passes |
| Photos shown (`photo`) | 0 | 1,486 | 0.44 [0.26, 0.74] | +0.0022 [+0.0011, +0.0032] | 9, 1 | 0.002 | passes, on first (the larger t) |
| Specimen on top of the photos | 1 | 1,200 | 0.52 | +0.0011 [+0.0001, +0.0021] | 7, 3 | 0.016 | passes |

With both in, the photos' spread is at the estimator's floor (0.005) and the held-out log-loss is the specimen's
alone (0.4806; the base 0.4838): one part, the specimen's. Not an independent look: the shortfall was first seen on
these rows. About 470 s under the machine slot.

**Every subject, sheet rows 11748 to 15974**: 4,221 quiz answers from 6 devices [measured]. No level passes. (The
record's coral block is the run above; the corals' 128 answers of these rows read "the measure cannot tell".)

| Subject | Test players | Hand-made groups | Species | Specimen | Photos shown |
| --- | --- | --- | --- | --- | --- |
| Fish (4,093 answers) | 5 | off: gain −0.0009, 2 better and 3 worse, max-T 0.91 (the family above a genus unit: −0.0013, 0.91) | off: τ 0.71 [0.55, 0.91], +0.0018, 4 and 1, p 0.094, max-T 0.22 | off: τ 0.26 [0.06, 1.25] over 3,168 specimens, +0.0001, 3 and 2, max-T 0.22 | off: τ 0.26 [0.05, 1.27] over 3,187 nodes, +0.0001, 4 and 1, max-T 0.22 |
| Corals (128, the Duel tab, one device) | 1 | the measure cannot tell | in the base | the measure cannot tell | the measure cannot tell |
| Sea slugs (0) | 0 | no row | no row | no row | no row |

The fish met 3,168 specimens in 4,093 answers (a median of one answer a specimen), and 19 specimens through two
photos. About 100 s under the machine slot. The reading, and what would tell: the note's sections 3 to 6.

## Tests

- `tools/studies/ree395/photo-part/photo.test.js`: the loader on made-up rows (the specimen, the set, the Key groups; a Find the X with
  two tiles logged has none); the real Key views place every fish and sea slug unit; `--check` on the committed record
  and on changed copies.
- `photofit.test.js` (slow; with numpy and scipy): on made-up players (`test_photofit.py`), a
  planted specimen spread switches the specimen on and leaves the photo off on top of it; a spread planted on each
  thing shown switches the photo on; nothing planted switches nothing on; the record passes the check and changed
  copies fail it.

Run them with `node --test tools/studies/ree395/photo-part/photo.test.js` and `.../photofit.test.js`. It lives here, not in `tests/`: the unit suite does not run it (REE-471), so run it with the study.

## Limits

Those of the fit (its README) and of the note's section 1.7: the rows are a few days of play of mostly one subject; a
device's earlier answers before the first row read are not counted; the fit has no memory part; the draw chose which
photos each player met; a set of photos is one node; the device is not the player.
