# Fish and sea slug photo memory and format offsets: the build design brought up to date (REE-55, 2026-12-04)

**Status: a design note (docs only).** It changes no code, no sheet tab and no rule. It brings the
[2026-11-21 design note](2026-11-21-fish-offsets-design.md) (#1392) up to date with what was decided and built since:
Pierre's decision of 2026-11-26, the split of `core.js` and `Code.gs` into lanes, the hold, reach and shadow selection
that now read the format offsets (REE-376, REE-373, REE-377), the fish answers that started again on 2026-12-03, and
Pierre's words of 2026-12-04 on hard-coded numbers. Written against `origin/main` at `de6fea60`.

**Labels (rule W11).** [decided]: Pierre's words or a decision record, quoted. [code]: read in the code at `de6fea60`.
[measured]: read for this note in the sync sheet, read-only, on 2026-12-04 (Manila morning); nothing kept, no name
written. [measured earlier]: a figure measured and recorded where cited. [research]: an outside source, with the
public terms it was found by. [inference]: this note's own reasoning. Nothing here names a player (rule D2).

**Words.** "Memory" is **photo memory** (`MEM`: how much easier a photo is for a player already shown it), not a memory
of confusions. The fish's pooled confusions (`conf`, the pair counts) are already read by the app for the fish
(`sync.js` `loadOwnStats` keeps `conf`) [code]; they are not part of this build.

## 1. What is decided, and the constraints

- **The switch is decided** [decided: Pierre, 2026-11-26 13:44 Manila, «Exactement», recorded on REE-55 and in
  docs/ANSWERS.md under that session]: remove the declared one-engine exception `offsets`
  (`tests/subject-neutral.test.js`), so the fish and the sea slugs take their own photo memory and format offsets, as
  rule S1 and Q123 (2026-11-14) decided. This settles the 2026-11-21 note's question (its section 7, option A).
- **It is not a statistical tuning** [decided, same session]: «Ya des fois où il faut accepter que le moteur ne soit pas
  encore parfait. Sauf si effectivement on a des bugs, ou que t'as de vrais propositions d'améliorations fondamentales
  basées sur la logique ou de bonnes pratiques externes, et pas juste sur des ajustements statistiques.» The 88% against
  82% figure is no argument for it. The reason is rule S1: one engine, the same fit for every subject.
- **Checks: regression only** [decided: REE-55's description, 2026-11-26, applying rule L11 as of #1616]. This
  replaces the level-2 simulation the 2026-11-21 note planned (its section 5). A rules version per subject (rule D5).
- **No hard-coded arbitrary thresholds** [decided, scope noted]: Pierre, 2026-12-04 06:16 Manila, on REE-26 option B's
  "as if each genus had already been offered 8 times with no error": «C'est quoi ces seuils arbitraires en dur??????
  Pas du tout l'esprit de l'app. On cherche justement à s'en débarasser». He said it of a number proposed on REE-26;
  his last sentence states the app's aim. Read here within that scope: this build must add no hand-set number, and the
  hand-set numbers it carries over are listed (section 4) with how each could be derived instead. Removing them from
  the corals' fit too is a change of its own (section 5).
- **Q317** [decided: Pierre, 2026-11-09, ledger paraphrase]: keep #790's conservative memory prior for the fish until a
  per-subject fit exists. The literature note it rests on says what comes next: «When a per-subject `?stats=1` exists:
  fit fish with the same form, shrunk to the prior (as `MEM.N` does)» ([lit-photo-memory.md](../reference/lit-photo-memory.md)
  §6). That fit now exists (section 2), so the switch follows Q317 rather than reversing it [inference].

## 2. What exists today

| Piece | Where [code] | The corals | The fish and the sea slugs |
| --- | --- | --- | --- |
| The fit | `core/elo.js` `fmtOffsetsOf`, `fmtFit`, `FMT`; `MEM`, `memOf`, `eloReplay` | fitted | the same code |
| Served by the sheet | `tools/sync/src/stats.gs` `stats_(read, sid)`, `statsOut_`: `mem`, `memn`, `fmt` per subject | `?stats=1` | `?stats=1&s=fish`, `&s=seaslug`, from their own Stats tabs |
| The switch | `core/subjects.js` `SUBJECTS` `offsets` | `true` | absent |
| Kept by the app | `sync.js` `loadOwnStats` | `PBASE` (the plain reply, whole) | `photos`, `conf`, `gd` only: `mem` and `fmt` dropped |
| Read by the app | `model.js` `pmem`, `pfmt` | `PMEM`, `PFMT` | `PMEM0` (the prior `MEM.PRIOR`), `PFMT0` (`{}`: every format at 0) |
| Replayed by the sheet | `tools/sync/src/replay.gs` `rplMake_`: `S.offsets ? statsServed_(sid) ...` | served `mem`, `fmt`, `gd` | none |
| Replayed by the admin | `admin.js` `statsFor` (keys on `S.replay`), `ownRead`; `admin-journey.js` | the corals' | `{}` |
| The declared exception | `tests/subject-neutral.test.js` `offsets`, and the step-2 test that keeps it on the replay subject | | |

- **Served since before the sheet floor** [code]: `statsOut_` serves `mem`, `memn` and `fmt` for whichever subject it
  folds, and every subject with game photos has had its own fold, snapshot and reply since v137 (`tools/sync/HISTORY.md`,
  the entry on Q123 j); the app has read the fish's reply since v189 (same file), a gate since removed as below
  `SHEET_FLOOR` (245, `core/rules.js`). The `Stats Fish` tab's served part is v261 [measured]. So the app needs **no new
  gate** (rule D4) to read them.
- **The fish's scoring records carry no format offset** [measured]: of 37 rows read at the end of the Answers tab
  (rows 10,010-10,046, logged 2026-12-03 evening), every fish row's Scoring has no `o` (scored with every format at 0),
  while the coral duel rows carry `"o":0.25`. Every fish row read has a record.
- **Fish answers started again** [measured]: none between 2026-11-22 and 2026-12-03 21:12 Manila (the REE-26 count of
  2026-12-03 also found the fish log ending on 11-22), then about 75 fish rows among rows 9,200-10,046 (Subject column,
  counted by eye: an approximation), the new cohort's first.

### What now reads the format offsets, beyond the 2026-11-21 note

The format offset was read by the photo's aim and the scoring when the first note was written. Since then three more
readers take `pfmt()` or the record's `o` [code], and for the fish all of them read 0 today:

- **The opening hold** (REE-376, #1706): `core/elo.js` `holdE` adds the answer's own `o` to its logged `e`, in
  `model.js` `holdRead` and the sheet's `hold_`. A fish row has no `o`, so the fish's hold reads `e` alone.
- **Within reach** (REE-373, #1701): `model.js` `reachOf` sets a unit aside by `z = (lo.d − th + aimOff(k, df)) / sd`,
  with `df = fmtOff(pfmt(), ...)`. With a positive offset `aimOff` is smaller, so `z` is smaller and the unit is more
  often within reach [code]. The fish's offsets at 0 set aside more fish units than their fitted offsets would
  [inference].
- **The shadow selectors** (REE-377 step 1, #1720): `model.js` `shadowOffers` and `plannedP` predict each offer with
  `fullP(th, dm, df, k)`, `df` from `pfmt()`, and the record's served chance `pd` reads `holdE`. For the fish both read
  `df = 0`.

## 3. What the app lacks, and what the switch would change

- **The app lacks** [code]: keeping each subject's own `mem` and `fmt` (`loadOwnStats`), reading them for the subject in
  play (`pmem`, `pfmt`), the sheet's replay and the admin's replay reading them for every subject that has them, and
  the switch itself in `SUBJECTS`. Flipping `offsets` alone would be wrong: `pmem` and `pfmt` would then hand the fish
  the corals' `PMEM` and `PFMT` [code: they return those maps for any subject with the switch].
- **Scoring of answers to come**: each fish and sea slug answer is expected with its format's own offset and its photo
  memory as fitted, its record logs `o`, and the ability steps take them (`quiz.js` `answer`, `core/ability.js`) [code].
- **The draw**: the photo's aim (`aimOff`), the reach and the shadow offers take the subject's own offsets [code].
- **The hold and the selection record follow without any change of theirs**: once a fish row carries `o`, `holdE`
  reads it on the device and in the sheet, and `pd` with it [code].
- **Progress already reached**: a row with a scoring record replays as it was scored (`core/replay.js`: `df: sc.o || 0`,
  `fam: sc.f`); a row without one is re-scored with today's offsets. On 2026-11-21 every fish row the replay reads had
  a record (the nine without one were surprise-card answers, which no replay reads) and all 168 sea slug rows had one
  [measured earlier: the 2026-11-21 note, section 1]. The rows logged since carry one [measured, on the rows read]. So
  the switch is expected to move no progress already reached; the build's replay checks it (section 7).
- **How big** [measured earlier, 2026-11-21, read-only, leave one player out, 9 fish players]: the fish's fitted k4
  offset was about +0.7 logit; calibration went from 82.1% predicted to 87.9% against 88.4% observed; 6 of 9 players
  better, p = 0.18 (the measure could not tell per player). This is the size of the effect, not the reason for it
  (section 1).

## 4. The hand-set numbers the switch carries over (Pierre's words of 2026-12-04)

The switch **adds no number**: it turns on, for two more subjects, a fit the corals already use. What it carries over
[code: `core/elo.js` at `de6fea60`]:

| Number | Value | What it does | Kind [inference] | For the fish today | After the switch | Could be derived from |
| --- | --- | --- | --- | --- | --- | --- |
| `MEM.PRIOR` (from `PHOTO_W.NEW`, `PHOTO_W.KNOWN`) | [0, −0.5, −0.5, −1.5] | the memory offsets before any data | hand-set prior | **used whole** | the start the fit shrinks toward | a prior shared across subjects (Q317's note, §6): the corals' fitted buckets as the fish's prior |
| `MEM.N` | 10 answers | how much the memory prior weighs | hand-set prior weight | (no fit) | weighs against the fish's own repeats | the spread of the buckets across subjects (empirical Bayes) |
| `FMT.SD` | 1 logit | the prior on a format offset, N(0, 1) | hand-set prior scale | (no fit) | shrinks each format toward 0 | the spread of the format offsets across formats and subjects (empirical Bayes) |
| `FMT.N` | 20 answers | below it a format gets 0, not its shrunk estimate | **hand-set threshold** | (all 0) | a format under 20 answers stays at 0 | nothing: the prior already holds a format with few answers near 0, so the cut can go |
| 0 for a format absent, guess rate 1/k | | the model's own assumption before any data | structural | used | used | |
| 1-99% clamp, Newton steps clamped to ±1, 50 iterations, rounding to 0.01 | | keep the fit finite and stable | numerical | | | |

- **On balance the switch moves the fish away from hand-set values** [inference]: today their memory is the
  hand-set prior alone, and their format offsets the structural 0. After it, both come from their own answers, shrunk
  by two hand-set prior scales and cut by one hand-set threshold, as the corals' are now.
- **Numbers this note proposes: none.** No gate, threshold or count is added for the build or after it: the checks are
  regression only, and a later calibration reading reports the model's own uncertainty (section 7). An earlier draft
  proposed a Data issue gate of about 1,500 fish answers from at least 5 players with at least 100 each; it was a set of
  hand-set thresholds and is withdrawn (integrator's review of #1773, on Pierre's words of 2026-12-04).
- **Not counted above**: which players' answers enter the fit (`trustOf`, `TRUST`) is hand-set too, but it already
  decides the fish's photo ratings today and the switch does not change it [code].
- **`FMT.N` is the clearest "seuil en dur"** [inference]: a format with 19 answers counts 0 and with 20 its estimate; the
  prior N(0, `FMT.SD`²) already makes that estimate small when the answers are few, so the threshold adds a jump and no
  protection. Partial pooling replaces such cut-offs in the literature [research: Gelman and Hill, *Data Analysis Using
  Regression and Multilevel/Hierarchical Models*, 2007, ch. 12, "complete pooling, no pooling, partial pooling"; cited
  from memory, not read at the source for this note].
- **The prior scales can come from the data** [research]: estimating a prior's spread from the groups themselves is
  empirical Bayes (Efron and Morris, "Data analysis using Stein's estimator and its generalizations", JASA 1975, cited
  from memory; Efron, "Machine learning and the James–Stein estimator", Japanese Journal of Statistics and Data
  Science, 2023, abstract read; query "empirical Bayes shrinkage estimating the prior variance from the data Stein estimator").
  With few groups the estimated spread can collapse to 0 [research: Gelman, "Prior distributions for variance
  parameters in hierarchical models", Bayesian Analysis 2006, cited from memory]: about 7 formats a subject is few, so
  the groups would be the formats of every subject together, a format's effect shared and each subject's deviation
  around it. Format as a property that shifts an item's difficulty is the linear logistic test model's form
  [research: Fischer, [The Linear Logistic Test Model](https://consensus.app/papers/details/w:673d6d88-79e1-4ad7-bb42-d339694850fb/),
  1995; Toutkoushian et al., [Utilizing Linear Logistic Test Models to Explore Item Characteristics of Medical
  Subspecialty Certification Examinations](https://consensus.app/papers/details/w:7134beed-4774-4b23-8810-1b03259c24bc/),
  2024, where the number of options predicts difficulty; abstracts read; query "linear logistic test model item
  features difficulty decomposition explanatory item response"]. Taken from those sources and adapted [inference].
- **None of this is a tuning on today's players** [inference]: removing `FMT.N` is structural, and a prior spread
  estimated by the model from the formats is the data's number, not one set by hand. It still changes the corals'
  scoring (a coral format with fewer than 20 answers would take its shrunk estimate), so it is a rules version for every
  subject and a change of its own (section 5, option C).

## 5. Options

| | What | Benefits | Risks | Cost to undo | Depends on |
| --- | --- | --- | --- | --- | --- |
| **A** | The decided switch as designed (2026-11-21 note §3), refreshed to today's lanes (section 6) | Decided; one engine (S1); no new number; the fish's hold, reach and shadow predictions read their own offsets; the fish leave the hand-set memory prior as their data grow | Carries `FMT.N`, `FMT.SD`, `MEM.N` over to two more subjects | A rules version per subject (the replay applies any later one to the whole log, rule D5), and the switch off in `SUBJECTS` | `sync.js` free (#1765 holds it today) |
| **B** | A, with `FMT.N` removed in the same build | One hand-set threshold fewer | Widens a decided build into the corals' scoring (a rules version for the corals too); the `core/elo.js` lane joins (the sheet's `stats.gs` calls the same `fmtFit`); review rounds on a larger PR (rule W27) | As A, plus the corals' rules version | As A, plus the `core/elo.js` lane |
| **C** | A now; then its own issue, design first: the offsets' fit without hand-set numbers, for every subject at once (`FMT.N` removed, `FMT.SD` and `MEM.N` estimated across subjects and formats, the corals' memory as the shared prior) | Answers Pierre's aim for the whole fit, not for the fish alone (S1); each step small; the fish are not held back | Two rules versions for the fish instead of one; the second needs its own design and Pierre's yes, since it changes the corals' scoring | Each a rules version | The new issue's design |
| **D** | Wait: keep the fish on the prior and 0 until C is built | One rules version for the fish | Goes against the 2026-11-26 decision; keeps the fish on more hand-set values meanwhile (the whole memory prior); the new cohort's fish answers keep a 6-point miscalibration in the hold, reach and shadow readings (section 8) | None | C |

## 6. The build (option A), in today's lanes

Rule W27's lanes: each `core/*.js` part, `sync.js` and `model.js` one PR at a time; `Code.gs` and `core.js` are
generated and hold no lane. Open PRs at writing: #1765 only, which holds `sync.js` and several `tools/sync/src` parts
(not `replay.gs` or `stats.gs`) [measured: `gh api .../pulls?state=open`, 2026-12-04].

1. **PR 1, the plumbing, no behaviour change** (lanes `sync.js`, `model.js`; with `admin.js`, `admin-journey.js`):
   `loadOwnStats` also keeps `mem`, `memn` and `fmt`; `pmem` and `pfmt` read the subject's own (`OWN_STATS` + its id,
   through `memOf` and `fmtsOf`) for a subject with `offsets` that has its own statistics (`stats`), and the corals'
   `PMEM`, `PFMT` as today; the prior and `{}` before a reply or offline. The admin's `statsFor` gives a subject with
   `offsets` exactly what `rplMake_` gives it, and its Players and Journey load that subject's statistics before they
   replay (the 2026-11-21 note §3 item 6). Since `offsets` stays on the corals alone, nothing moves: regression only,
   one test that a subject with its own reply and `offsets` reads its own and never the corals'. Waits for #1765.
   Comparable PRs: #1513, #1521, #1581, #1591, #1707: median 1.7 h (range 1.6 h-1.8 h) [measured: `tools/effort.py`].
2. **PR 2, the switch** (lanes `core/subjects.js`, `core/rules.js`; `core.js` and `Code.gs` regenerated; a changes file,
   rule D3): `offsets: true` on the fish and the sea slugs; one entry appended to `FISH_RVS` and one to `SEASLUG_RVS`,
   the next number each, `msg: null` (rules D5, D6); the `offsets` exception and its step-2 assertion leave
   `tests/subject-neutral.test.js` (REE-28 steps 3 and 8). `rplMake_` already reads `S.offsets` and `statsServed_(sid)`,
   so `replay.gs` needs no edit [code]. Tests: a fish row without a record replays with the fish's own offsets, one with
   a record unchanged (`tests/replay.test.js`); the admin's and the sheet's replay agree on such a row (the parity test
   of the 2026-11-21 note); the hold of a fish row with `o` sums `holdE`'s value on the device and in the sheet.
   Comparable PRs: #1511, #1584, #1675, #1707, #1746: median 58 min (range 32 min-3.0 h) [measured: `tools/effort.py`],
   plus the real-log replay of section 7.

**Rules version and sheet** [inference from rules D3-D5 and section 2]: a rules version per subject (PR 2); a sheet
script version for PR 2 only (the embedded `core.js` changes), assigned at merge; no new column; no new gate, since every
live script serves the per-subject `mem` and `fmt`.

## 7. How each step is checked against the real log (rules L11, L12)

- **The question is regression** (section 1). PR 1: the same output on the same seeds, the unit tests, the smoke part it
  touches. PR 2: the same, plus the real-log checks below.
- **Before/after replay (L12), PR 2**: every fish and sea slug player's answers replayed as `rplMake_` does, with the
  offsets off (today) and on; each player's %, learned units and level Elo compared. Expected: identical (section 3).
  Any player who moves is listed by pseudonym in the report to the integrator, never in the repo.
- **Calibration, descriptive, PR 2**: the 2026-11-21 note's leave-one-player-out table re-run with the rows logged
  since, by format and level band. Reported, not a gate and not a reason (section 1).
- **After the switch: no Data issue and no gate.** The build's question is regression (decided 2026-11-26, section 1),
  so no later reading decides anything about it, and nothing waits for a count of answers. A calibration reading made
  later (fish answers scored with their own offsets, `o` in the record, right against `holdE`'s expectation, by format,
  players as the unit) reports each fitted offset with the model's own uncertainty, not against a count: the
  curvature `fmtFit` already sums (`h`, prior included) gives each offset's standard error 1/√h, and the share of `h`
  that comes from the prior (1/`FMT.SD`² over `h`) says how far the prior still holds the offset [inference from the
  code of `fmtFit`].
- **How the log is read**: through the Sheets connector `get_values`, read-only, the Answers columns the check needs
  (Time, Right, Mode, Expected, Choices, Subject, Scoring; the player column only to separate players), in row windows:
  the tab holds about 10,000 rows, too many to read whole in one agent's context [measured: rows to 10,046 on
  2026-12-04]. Pseudonymised at once, kept in the session's scratchpad, deleted after; nothing committed (rule D2).

## 8. Overlaps with the linked issues

- **REE-28** (one engine): this build is its steps 3 and 8, the `offsets` exception removed [decided, REE-55].
- **REE-376** (the hold reads the full prediction, done): no shared file left. Once fish rows carry `o`, the fish's hold
  reads it with no further change (section 3). Overlap of logic, not of work.
- **REE-374 / REE-377** (how each question is chosen; shadow selectors, step 1 merged): their predictions for the fish
  read `df = 0` today, about 6 points under what fish players answer [measured earlier: 82.1% against 88.4%]. Study
  B's bracket keeps a question within the target ± 0.10, so a 6-point bias uses most of its half-width on the fish
  [inference]. REE-377's L12 reading (the share outside T ± 0.10, per player) should split the fish answers at the
  fish's new rules version, which the records allow (`o` present or not), or count fish answers after it only
  [inference; a point for that reading's issue, not for this build]. Lanes: REE-377 step 2 is on `model.js`, `quiz.js`,
  `sync.js`, `Code.gs`: one at a time with PR 1.
- **REE-373** (within reach, done): reads `pfmt()`; the fish's reach widens a little after the switch (section 2). No
  shared file.
- **REE-26** (what a wrong answer changes): its estimator options would be fish rules versions too, on `core/score.js`
  or `core/replay.js` and `core/rules.js`: one at a time on `core/rules.js` [inference]. Its option A weighs by
  (e − g)/(1 − g) from the logged `e`, which leaves `o` out; whether it should read `holdE` as the hold does is a point
  for REE-26's design [inference]. Pierre's 2026-12-04 words come from there (section 1).
- **REE-191** (pace for fast learners): its fish readings of players "ahead" (18 of 20 right in half their blocks) read
  answers expected without the fish's format offsets [measured earlier, REE-191 study B]. After the switch the fish's
  expectations rise toward what they answer, so fewer fish blocks would read as "ahead" [inference]. Its input (b)
  waits for REE-26, not for this build.
- **REE-381** (typed trial, done): no shared logic beyond the typed format's own offset (the fish's +0.47 on
  2026-11-21 [measured earlier]).

## 9. Recommendation

**Option C: build A now in its two PRs, and open one issue, design first, to take the hand-set numbers out of the
offsets' fit for every subject at once.** A is decided and adds no number; it takes the fish off a fully hand-set memory
prior and gives the hold, reach and shadow selection calibrated fish predictions while the new cohort starts on the
fish. Removing `FMT.N` and deriving `FMT.SD` and `MEM.N` belongs to the whole fit (rule S1), not to the fish's switch,
and changes the corals' scoring, so it carries its own design, rules version and Pierre's yes (section 4).

## 10. Questions for Pierre

None in this note. Whether the switch waits for the hand-set numbers to leave the fit is settled as the integrator's
call (below). The follow-up issue's design goes to Pierre when it is ready, since it changes the corals' scoring.

## Integrator's calls (easy to correct, stated, not asked)

- **The order: the switch first, the hand-set numbers removed in their own change, for every subject (option C)**
  (integrator's call, 2026-12-04, on #1773's review). The switch is decided (2026-11-26) and adds no number; removing
  the hand-set numbers already in the fit is a separate change that applies to every subject.
- The two-PR order (plumbing first, then the switch), the sea slugs carried along, no card for the rules versions, no
  Data issue or gate after the switch (section 7), and this note's reading of the 2026-12-04 words' scope (section 1).
- Opening the follow-up issue (option C's second step); its build changes the corals' scoring, so its design goes to
  Pierre before it is built.
