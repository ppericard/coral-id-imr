# A score tree for the sea slugs, so they get the ultimate exam (REE-27 (e))

Status: study only, docs only, 2026-12-04 (Manila). Nothing is built. Written on `main` at `d70edde5`, after the fish's
ultimate exam went live (#1759, #1763), for Linear REE-27. Each claim says how it is known (rule W11): **measured** (run
on the files or the real log), **from the code** (read in the code), or **inference** (my reasoning).

## Recommendation

**Option A: give the sea slugs the fish's score tree now, in two PRs.** The tree would be the same `treeScore`, with the
same constants. Its trunk would be the sea slugs' genera, the units they play from the start, and its branches their 206
species by their scientific names. On today's log it lowers nobody's %: both players with sea slug answers go up
(**measured**: 0% to 7% and 11% to 44%). The ultimate exam then comes to the sea slugs with no code of its own, since it
is keyed on the tree.

**A future player could drop at the switch, and by more than a first reading suggests** (section 2.2, corrected after
Codex's review of #1766). The tree weighs genera unevenly, so the plain mean of the genera (today's %) and the tree's
weighted mean can disagree a lot.

- A player who knows the light genera but not the heavy ones would lose up to **34 points** (**measured**, the worst
  case of the search).
- Along the game's own opening order, a drop starts only after 61 genera and is at most 21 points. Species learned
  shrink it.

So the switch should happen before such a player exists, and one condition is added to A. **Part 2 replays the real
sea slug log again on the day it merges** (rule L12). If any player would drop, option B (a floor at the switch) becomes
a question for Pierre before part 2 merges.

Waiting (C) gains nothing that content needs (section 1), while it makes such players more likely.

One point is the integrator's to watch, not Pierre's. As built for the fish, the ultimate exam would give the sea slugs
about **84% of its 150 questions on genera** (**from the code**, section 3.4), against 58% families for the fish.

## 1. What the sea slug tree would be, by rule S1

### 1.1 What the sea slugs hold today

**Measured** on `seaslug.json` and `seaslug-game.json` at `d70edde5`, with the fish beside them:

| | Sea slugs | Fish |
| --- | ---: | ---: |
| Families | 33 (structure only, never asked) | 67 (65 in the game, the trunk) |
| Genera | 78, the game's units from the start (circles 1, 2, 3: 24, 22, 32) | 239 (scientific genera, opt-in) |
| Species | 206 (circles 1, 2, 3: 46, 60, 100) | 670 |
| Species units by scientific name | 206 | 662 |
| Species units by common name | none (Q369: English names are information only) | 659 |
| Species with game photos | 206 of 206 | 662 of 670 |
| Photos in play per species: median (quartiles) | 20 (20 to 20); 190 species have 12 to 29, 16 have 30 or more | 37 (33 to 45) |
| Observations in play per species: median | 20 | 36 |
| Species with their own ID marks | 165 (agent drafts, shown as not yet reviewed) | 597 |

The species level is on for both subjects. Their units have the group exam per genus and the box per species, since #1718
and #1726 (**from the code**: `SEASLUG_RVS` 8, `app.js` `treeGenera` `exam: 'group'`).

### 1.2 The fish's tree, read as it stands, gives the sea slugs nothing

`core.js` `treeScoreTree` takes its trunk from the families in the circles: `[...X.c1, ...X.c2, ...X.c3]`, filtered to
`F.families`. The sea slugs' circles hold genera (`SUBJECTS` seaslug `unitRank: 'genus'`). So the function as it is gives
**0 trunk entries and 0 species entries** for them (**measured**).

### 1.3 The tree by S1: two generalisations, no exception

**From the code; the reading is my inference.** The same function, where two lines read the subject instead of assuming
the fish. Neither change names a subject:

1. **The trunk is the units the game plays from the start**, at the subject's unit rank (`unitRankOf`): the fish's
   families, the sea slugs' genera. Each is weighted by the sum of its species' weights, as a fish family is.
2. **The species' weight reads the tree's own area when it names one**, as the game's commonness `cm` already does
   (spec/seaslugs.md: "read over the tree's own area when it names one"). That is `present.area` for the sea slugs, the
   distinct Research Grade observers in the Philippines. For the fish it stays `present.dauinU`, the distinct observers
   within 40 km of Dauin.

Everything else is the fish's, unchanged:

- **The species entries** are `[weight, its genus, its scientific-name unit, null, circle]`. `null` is the path
  `treeScore` already has for a species with no common name at all: its credit is its scientific value alone. That is
  Q258's "credit = S", the fish's own rule for such a species. So credit = S = max(the species' bar, ½ × its genus's bar).
- **The constants** are the fish's (`SUBJECTS` fish `score`: entries 0.25, half 0.5, pow 0.5). The % is
  100 × (0.25 × the genera's weighted mean + 0.75 × the species' mean credit)^0.5, capped at 99 until the ultimate exam
  (`ULT.cap`).
- **A genus weighs the sum of its species' weights**, as a fish family does. With the sea slugs' genera that makes a
  steep trunk (**measured**, area weights). The 5 heaviest genera carry **41%** of the Genera component: Chromodoris,
  Hypselodoris, Nembrotha, Goniobranchus and Phyllidia, with 11, 19, 7, 13 and 7 species. The median genus has 2
  species. Inference: this is the fish's rule doing what it says, since the big genera are where the species to learn
  are. It is still the main way the tree differs from today's plain mean, which gives every genus 1/78.
- **The genus counts twice**: on the trunk, and as the half credit of its species. Inference: this mirrors the fish,
  where a family counts on the trunk and a genus gives the half credit, because in the sea slugs one rank does both jobs.
  The `genera` component of `treeScore` then equals `entries` for the sea slugs, so My progress should show one bar for
  them, not two.
- **Q257's guarantee holds** (**measured** with `core.js`). Genera alone cannot pass a set level: a player with every
  genus learned and no species shows **79%** (the fish's anchor, families and every genus, is 74%).
- **100% is reachable** (**measured**): with every genus and every species learned, the % before the cap is 100. Every
  species has photos in play, so no species is out of reach.

`tests/subjects_parity.test.js` would then list `score` for the fish and the sea slugs, with the corals' reason only
(a flat list that stops at the genus). The sea slugs leave the exception; the entry stays for the corals.

### 1.4 Is the species credit meaningful for the sea slugs?

**Yes, by the content (measured), with one caveat (inference).**

- Every one of the 206 species is a unit with photos in play. The median is 20 photos from 20 different observations,
  and no species has fewer than 12.
- The fish have about twice as many photos per species (median 37). For the ultimate exam this matters little, because
  it asks about 24 species questions out of 150 (section 3.4), one or two per species met.
- The caveat: 165 species carry ID marks that are agent drafts, not yet reviewed. The quiz does not read them
  (spec/seaslugs.md), so they do not change what the score measures.
- The reserve figure posted on REE-27 on 2026-11-23 (at most 4 observations reserved per species, a third with none)
  predates "every photo in play" (2026-11-24). Species units are `noex` and `reserveOf` skips them, so the exams draw
  "never shown, then least seen", as the fish's do.

Pierre's exception for (e) was a subject «où éventuellement on n'a pas assez de contenu» (2026-11-23 19:14). By these
counts the sea slugs are not such a subject.

## 2. What it would do to the % players see today

### 2.1 The real log, replayed

**Measured.** I read the sheet's own replay of each player's sea slug log, the "Replayed Sea slugs" tab (rules version
8, updated 2026-12-02). I read it with `get_values` only, without the names column for the records used, and
pseudonymised the two players at once (P1, P2). Two players have sea slug answers: 168 in all, the last on 2026-11-20
(Manila). The Answers tab's 1,047 rows since 2026-12-02 22:58 hold no sea slug answer, so the replay holds the whole log.

The % today is what the app and the board show: the mean of the 78 genera's bars (`model.js` `progPct`, `Code.gs`
`pctOf_` through `core.js` `pctOf`). The % with a tree is `core.js` `treeScore` over the tree of section 1.3, on the same
records.

| Player | Answers | Genera met | % today | Tree, area weights | Tree, near-Dauin weights | Tree, equal weights |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| P1 | 3 | 4 | 0% | **7%** | 8% | 5% |
| P2 | 165 | 26 | 11% | **44%** | 43% | 35% |

**Nobody drops.** P2's 44% is made of two parts:

- Genera weighted by their species' commonness, 30.4%. The plain mean is 11%: P2's best genera include three of the
  five that weigh most (Chromodoris 1st, Nembrotha 3rd, Phyllidia 5th of 78).
- Scientific names, 15.2%, which is almost all the genus half credit; P2 answered one species once.

The square root (`pow` 0.5) then lifts 0.19 to 0.44.

What else moves for these two, **measured** or **from the code**:

- **The circle-3 gate** (`app.js` `treeC3`) would read circle 1's weighted genera, at 55%, instead of their plain mean at
  50%. P2 is at 44.7% against 55% with the tree, and 36% against 50% today, so it stays closed either way. P1 is at 1%.
- **The board's order** is unchanged: P2 above P1.
- **The cap at 99** reaches nobody.
- **The achievements**: P2 would earn `sspct20`, `sspct30` and `sspct40` at their next sea slug answer (`achCheck` tests
  the whole list). Nothing is taken back: only `sspct100` rests on learned marks.

### 2.2 Who would drop, and when

**Two averages of the genera.** Today's % is their **plain mean**: each of the 78 genera counts 1/78. The tree's Genera
component is their **weighted mean**: each genus weighs the sum of its species' weights (section 1.3), and 5 genera
carry 41% of it.

With no species learned, the % with the tree is 100 × (0.625 × the weighted mean)^0.5, since the Scientific names
component is then half the weighted mean (**from the code**). So whether a player drops depends on which genera they
know, not only on how many.

**Even bars**, every genus at the same bar, no species (**measured with `core.js`**). The two means are then equal.

| Every genus's bar | 10% | 30% | 50% | 60% | 62.5% | 70% | 80% | 90% | 95% | 100% |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| % today | 10 | 30 | 50 | 60 | 62 | 70 | 80 | 90 | 95 | 100 |
| % with the tree | 25 | 43 | 56 | 61 | 62 | 66 | 71 | 75 | 77 | 79 |

The crossover at **62.5%** and the 21-point drop at 100% hold **for even bars only**.

**Uneven bars.** I searched synthetic players with `core.js` `treeScore` and `pctOf` on the tree of section 1.3. Each
genus or species was learned (`mx`) or not, unless the line says otherwise. All figures are **measured**.

| Profile | % today (plain mean) | % with the tree | Change |
| --- | ---: | ---: | ---: |
| The worst case: the lightest genera learned first, 70 of 78 learned, no species | 90 | 56 | **−34** |
| Every genus but the 5 heaviest, no species (Codex's example) | 94 | 61 | −33 |
| Every genus but the 10 heaviest, no species | 87 | 54 | −33 |
| Circle 3 only, no species (not reachable in play: circle 3 opens after circle 1) | 41 | 29 | −12 |
| Every genus, no species | 100 | 79 | −21 |
| Circles 1 and 2, no species | 59 | 74 | +15 |
| Circle 1 only, no species | 31 | 65 | +34 |
| The heaviest 7 genera only | 9 | 55 | +46 |

How I searched (the script stays outside the repo, as for the rest):

- **The bound.** I learned the genera from the lightest up, k = 0 to 78. For a given number of genera learned, this
  gives the lowest weighted mean, so the largest drop of any player who learns whole genera and no species. On that path
  a drop starts at **12 genera** (15% today, 14% with the tree) and peaks at **34 points** at 70 genera.
- **The game's own order.** Circle by circle, the commonest genus first within a circle, as the game opens them, with
  each learned genus's first species learned at a share of 0, 25% or 50%:

  | Share of species learned | First drop | Largest drop |
  | --- | --- | --- |
  | 0 | at 61 genera (78% to 77%) | 21 points, at all 78 |
  | 25% | at 69 genera | 12 points |
  | 50% | at 74 genera | 5 points |

- **Random orders.** 2,000 players per line (seeded), each learning a random set of k genera, k uniform from 1 to 78:

  | Species learned | Players who drop | Their drop: median | 90th percentile | Most |
  | --- | ---: | ---: | ---: | ---: |
  | None | 39% | 10 | 19 | 25 |
  | Each with chance 25% | 29% | 8 | 15 | 18 |
  | Each with chance 50% | 21% | 5 | 10 | 15 |

  With partial bars (0.3 to 1 on a random set) and no species, 7% drop, by at most 6 points.

**What it means** (inference):

- The drop can only happen at the switch: once on the tree, the % follows the tree.
- Today's two players go up (section 2.1, **measured**).
- A future player whose progress is uneven, strong on the many light genera and weak on the few heavy ones, with few
  species, could drop by up to 34 points.
- A player who follows the game's order would drop late, and by less. The game opens the commonest genera first, and
  they are the heavy ones.
- So every month spent waiting adds a chance of such a player (Q155: Pierre prefers progress that moves too slowly over
  progress that drops). Hence the check at merge in the recommendation.

### 2.3 The other side of Q155

**Inference.** P2's jump from 11% to 44% is the fish's scale applied to the sea slugs. A fish player with the same
weighted progress shows the same. Q155 was about lowering a %, which this does not do. The risk is for later: once on the
tree, a change to the shared constants that lowers them would lower both subjects. That is a reason to keep the fish's
constants as they are, not to give the sea slugs others (S1).

## 3. What it would take

### 3.1 The parts (from the code)

- **Core** (`core/tree.js`, `core/subjects.js`; `core.js` rebuilt from its parts):
  - `treeScoreTree`: the trunk at the unit rank, and the weights over the tree's area.
  - `treeBoardTree`: build at the subject's unit rank.
  - `SUBJECTS` seaslug: `score` (the fish's constants) and `replayed.tree` (the board's tree under the structure in
    force, as the fish's).
  - Tests: `tests/treescore.test.js` (a genus trunk, Q257's anchor, 100% reachable), `tests/structure.test.js` (the
    board's tree is the app's), `tests/subjects_parity.test.js` (`score` for fish and sea slugs, its reason and `says`;
    the decision record it cites, `2026-11-18-seaslug-achievements-high.md`, gets a dated line).
- **The sheet**: `Code.gs` is generated from `tools/sync/src/*.gs` and carries `core.js`. `board.gs` and `replay.gs`
  are already generic on `S.score` and `replayed.tree` (`boardUnitsSave_`, `board_`, `subjTreeKept_`). So the change is
  the embedded core only (`python3 tools/sync_core.py --fix`), with a changes file (rule D3) and `VERSION` assigned by
  the integrator.
- **The app**:
  - `app.js` `UNITS.seaslug` gains `tree: () => TREEU.treeSci`. `treeGen` already builds `treeSci` for every tree
    subject; with section 1.3 it is no longer empty. Better: move the fish's `tree` into `TREE_UNITS`.
  - `model.js` `headScore`, `headPct`, `ultTree` and `ultState` need no change: they key on `SUBJ.score` and the tree.
  - `progress.js` names My progress's three bars in fish words (`'Families'`, `'Common names'`, `'Scientific names'`).
    For the sea slugs they become Genera and Scientific names, with no Common names bar (its weight is 0). The bars' ?
    text needs the same.
- **The board** follows on its own (rule D8): an app that sends a sea slug tree makes the sheet rank by `treeScore`.

### 3.2 A rules version (D5)?

**None, from the code.** D5 asks for one when the replayed records change, and none does: the % is computed from the same
records. The fish's cap (#1759) took none for the same reason. No `ACH_V` either: the % rises, and no achievement leaves
a list. A gate (D4) is the integrator's call. If the app's part merged before the sheet script carrying the core part is
live, an older script would ignore the sea slug tree (its `SUBJECTS` has no sea slug `score`). The board would then show
the genera's mean until the live script updates itself (HANDOVER "Self-update"). Merging the core part first, and the app part once that script is live,
avoids it without a gate (inference).

### 3.3 How many PRs, in what order (inference; agent time includes checks and reviews)

1. **Core and sheet** (the `core/*` lane, W27): the generalised tree, `SUBJECTS` seaslug `score` and `replayed.tree`,
   the tests, the embedded core and its changes file, LEARNING.md "the global score" for both subjects, spec/seaslugs.md.
   **Players see nothing yet:** the app sends no sea slug tree until part 2. About 2.5 h of agent time, as the
   fish's cap in the same lanes took (#1759, measured 2.4 h by `tools/effort.py`).
2. **The app** (the `app.js` and `progress.js` lane), after part 1's script is live: `UNITS.seaslug` `tree`, My
   progress's bars and their ? text, the smoke (`tests/seaslug.smoke.js` My progress), the decision record, and the real
   log replayed on its merge day, with every sea slug player's % today against the tree's (section 2.2). **This is
   the switch:** the % above, the ultimate exam card at 99%, the board. At most about 2.5 h, smaller than the fish's
   exam in the app (#1763, measured 2.5 h).
3. **Optional, the `model.js` lane**: the exam's mix below, a one-line rule and its test. Under 2 h, as a comparable
   PR measured (#1591, 1.8 h).

### 3.4 The ultimate exam's mix

**From the code** (`model.js` `ultUnits`, `ULTX`), with every unit met and in play: each trunk unit gets one slot, and
the rest are drawn by the score's weights. A sea slug genus then takes its species' weight twice, once from the trunk and
once from the `g` slot of its species, so genera get 2/3 of the drawn questions. That is 78 + 72 × 2/3 = **126 of 150
on genera (84%)**, and about **24 on species**.

For the fish the same arithmetic gives 86 of 150 on families (58%), which matches the integrator's own count on #1763.

A subject-neutral fix would have `ultUnits` add the `g` weight only for a genus that is not a trunk unit. The fish never
meet that case. It brings the sea slugs to 114 of 150 on genera (76%) and 36 on species.

Going further, the slot per trunk unit (78 of 150) is the design note's rule. Changing it is the integrator's call, easy
to correct, as with the fish's 57%.

## 4. Options

| Option | What players see | For | Against |
| --- | --- | --- | --- |
| **A. The tree now (recommended), with the check at merge** | P1 0 → 7%, P2 11 → 44% (**measured**); later, the % as the fish's; the ultimate exam at 99% | S1 with no exception; carries out (e) as decided; nobody drops today; the exam needs no code of its own | A big one-time rise for P2 (section 2.3); a future uneven player could drop up to 34 points at the switch (section 2.2), hence the replay on merge day; the exam's mix is genus-heavy until 3.4's fix |
| **B. The tree with a floor at the switch** | Today, the same as A: the floor binds nobody (**measured**) | The only protection for a player who would drop at the switch. The search shows such a player is possible with uneven progress (up to 34 points), so B is a real fallback, not an empty one | A stored per-player value (the % at the switch, kept until the tree passes it): a data format, costly to undo, Pierre's call. Not worth building for no player, so it is A's fallback: the replay on merge day decides. A permanent max(tree, plain mean) stays rejected: two formulas (L11), and genera alone would reach 99 and open a species exam, against Q257's condition |
| **C. Wait for more species content** | Nothing changes; no ultimate exam for the sea slugs | None found: every species already has 12+ photos in play and its unit | Each month adds a chance of an uneven, genus-strong player who would drop at the switch, by up to 34 points (Q155) |
| **D. The cap and the exam on today's headline, no tree** | No % change; the exam opens at 99% of the genera's mean | No drop, ever | An exception in the exam's keying (S1); the % would reach 99 with no species at all, against (e)'s «toutes les matières où on va jusqu'à l'espèce»; the genera's own exams already give 100% |

**Recommended: A**, as the two PRs of section 3.3, with 3.4's fix as the integrator's call, on one condition: **part 2
replays the real sea slug log on the day it merges** (section 2.2).

- If nobody would drop, nothing here is a question for Pierre: (e) is his decision, S1 and Q257/Q258 decide the shape,
  and the % rises for every player measured. After the switch merges, Pierre is told in one line (the fish's switch was
  silent, Q253).
- If anyone would drop, part 2 waits. The question to Pierre is then B: a floor at the switch, or the drop accepted,
  with the players and their points.

## How this was measured

- The sheet was read with the Google Sheets connector, `get_values` only: the "Replayed Sea slugs" tab's columns B to F,
  and the Answers tab's Subject and Time columns for the rows since 2026-12-02 22:58. Nothing was written (rule D1).
- The two records were pseudonymised at once (P1, P2, by their order in the tab). Only the fields `scoreOf` reads were
  kept (ds, ok, ko, off, conf, fo, ty, tyk), in a scratch file outside the repo, deleted at the end of the study (rule
  D2). The mapping to names is the integrator's, never committed.
- The script loaded `core.js` and the content files at `d70edde5`:
  - the content counts;
  - the tree of section 1.3, built from `treeGen`, `treeSpUnits` and `rankWeights`;
  - `pctOf` and `treeScore` per player;
  - the synthetic grid, even bars;
  - the search over uneven synthetic players of section 2.2 (a second script, seed 20261204, no player data);
  - the ceilings, with every unit that has a photo in play learned;
  - the exam's mix by `ultUnits`'s arithmetic.

  It stays outside the repo because the PR is docs only. Its outputs are the figures above.
- No simulation was run: the questions here are what a formula gives on given bars, not how players learn (rule L11).
  The real-log check is the replay of section 2.1 (rule L12). Two players is a small log: the figures show the shape of
  the change and who it touches today, not a calibration.
