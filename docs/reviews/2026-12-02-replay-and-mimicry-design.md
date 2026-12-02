# The real-log replay's pooling, and mimicry contrasts' reach (design note, REE-378, 2026-12-02)

**Status: a design note (docs only).** It changes no code, no sheet tab and no rule. Rule W27 says that a part whose
findings keep coming back restarts from a short design note: the need, and the model that removes the whole class of
cases, not a fix of the latest case. This note does that for the two parts cut from REE-373's work (#1701, #1704). It
keeps the decided designs as they are: REE-373's reach rule (docs/decisions/2026-12-02-within-reach.md) and REE-377's
selection record and reading (docs/reviews/2026-12-02-selection-record-design.md, "REE-377's note" below). Written
against `origin/main` at `67521e8d`, with #1704's branch `claude/ree-378-replay` and the cut branch
`claude/ree-378-pooled` (`4343f41c`).

**Labels (rule W11).** [decided]: Pierre's words or a decision record, quoted or cited. [code]: read in the code at those
commits. [cited]: REE-377's merged design note, by section. [codex]: a Codex review thread, by its id. [inference]: this
note's own reasoning. [not checked]: named, not verified. No log was read for this note, and it names no player (rules D1, D2).

## 1. The two parts, in short

| Part | The class of cases | The recommended model |
| --- | --- | --- |
| **1. Pooling across players in the real-log replay** | The tool re-derives choices the app made on the device (route, pool, repeat window, expectation), and copies how the sheet assembles a player's history. Each finding was one more piece of device or sheet logic that the copy lacked. | **Split by kind.** For what the app chose, the reading consumes the app's own logged decision record (REE-377's `sl`) and re-derives nothing. For whose answers, in what order and from what start, the tool runs the sheet's own functions, not copies. Rows older than the record get no pooled draw figure. |
| **2. Mimicry contrasts' reach** | The reach and the question read a unit's photos by two paths: the reach from `drawPhotos` over every photo, the question from `photoSet` over the photos `keep` allows. Three of #1701's findings and the mimicry finding are the same mismatch. | **One object for "the photos this question may show" and "its easiest question".** The mimicry keep and its reach view come from one function. The view goes through the same per-observation rule as `drawPhotos` `lo`, and `reachPick` reads it. |

## 2. Part 1: pooling across players in the real-log replay

### 2.1 The need

REE-373's rule rests on a premise the real log should confirm. A draw question on a unit out of reach is answered below
the aim, as predicted, and the rule lowers the share of such questions [decided: REE-373 "Next action", rule L12]. One
player's figures (P1) answer it for that player. The pooled draw bands (`claude/ree-378-pooled`, `readLog`
`out.pooled.bands`) were meant to answer it across players: right %, expectation and aim of draw questions, by the reach
of the unit asked [code]. REE-377's reading needs the same faithful reading of the draw across players, for its own
measures [decided: REE-378 description, "REE-377's L12 reading will need the same faithful replay"].

### 2.2 The cases so far, and what they have in common

| Case | Where | What the tool had to know that the log does not say directly |
| --- | --- | --- |
| Offline batches out of order | [codex] #1701 4763505881 | the order of a player's answers (the sheet appends a late batch after newer rows) |
| First-launch history | [codex] #1701 4763777422 | the prior at each answer (the sheet passes `starts`, `Code.gs` `startOf_`) |
| Non-draw routes (Duel tab, live, custom) | [codex] #1704 4764598402 | which route chose the question |
| Recall in comeback expectations | [codex] #1704 4764598411 | the full expectation, recall outside the sigmoid |
| The Again in the repeat window | [codex] #1704 4764598418 | which answers moved `lastQs` (the Again returns before `nextTarget`) |
| Live-only locked units | [codex] #1704 4765282230 | which units the draw could choose (a live answer keeps a unit closed) |
| Deleted-account remnants | [codex] #1704 4765282235 | whose rows make a player (`~deleted <id>` is no player) |
| Opened but unanswered units | [codex] #1704 4765471528, open on #1704's per-player draw share | which units the draw could choose (first cards, Open all) |
| Archived players | not yet found: `Code.gs` `anonFlag_` flags an archived player 2 as it does a deleted one; the tool filters names starting `~deleted ` only | whose rows make a player |

The last row shows that the list is not closed [code: `Code.gs` `anonFlag_`; `claude/ree-378-replay` `logPlayers`].
The cases fall into two kinds [inference]:

- **The app's choices** (route, pool, repeat window, expectation). They depend on device state that the log never held:
  the player's settings, the intro map at that time (only the last one is saved), the custom selection, the contrast
  queue. No amount of shared code brings back an input that was never logged. Each fix adds one more approximation.
- **The history's assembly** (which rows, which players, in what order, after which reset, from which first-launch
  record). The sheet already does this for its own replay (`Code.gs` `rplMine_`, `onceById_`, `rowOf_`, `startOf_`,
  `resetOf_`, `anonFlag_`). The tool copied it, and each finding was a part of it that the copy lacked.

### 2.3 The models

| Model | What it is | Benefits | Risks and limits |
| --- | --- | --- | --- |
| **A. The app's own decision record** | The reading reads what the app logged at the moment it chose: REE-377's `sl` (route `r`, aim `t` and `ta`, planning and served chance `pp` and `pd`, pool stamp `pl`, the shadows). | Exact by construction for every row that has it. No device state is rebuilt. These are the rows and fields REE-377's reading reads anyway. A new route or a new eligibility rule changes nothing in the reading. | Only rows after the record's gate (`SL_SHEET`). Only what is logged: the served unit's reach is not a key, and the alternatives are visible only through `pl`, `sa` and `sb`. A further key would be a sheet content change for Pierre (AGENTS.md "Always ask first"). |
| **B. One shared function** | The tool calls the app's or the sheet's own function instead of a copy. `tools/reachsim.js` already runs `model.js`'s `reachOf` in a vm. | Works on old rows for anything that is a function of logged facts: abilities (`core.js` `replayProgress`), the served unit's reach, the player set, the order. A change in the app or sheet is read with no change to the tool, and a test that mutates the source proves it. | Cannot rebuild an input that was never logged, so it cannot make the draw's alternatives (pool, window, weights) faithful on old rows. It ties the tool to function names, but a rename fails a test loudly. |
| **C. Re-derive, case by case** (what #1701 and #1704 did) | The tool's own copy of each rule, fixed per finding. | Gives figures on old rows now. | The class stays open (section 2.2). This is what rule W27 tells us to stop. |

### 2.4 The recommendation

- **Choices come from the record (A).** A pooled draw figure reads only rows that carry `sl`. "A draw question" means
  `r = draw`. The expectation is `pd` or `pp`, the aim `t` or `ta`, and a stretch of one pool shares one `pl`. Nothing
  re-derives a route, a pool, a window or an expectation [inference].
- **The history's assembly comes from the sheet's own functions (B).** The tool loads `Code.gs` through the in-memory
  stand-in `tests/gas.js` (no network, rule D1), or cuts its functions with `tests/block.js` as `reachsim.js` does for
  `model.js`. It calls `rplMine_`, `onceById_`, `rowOf_`, `startOf_`, `resetOf_` and `anonFlag_` on the
  exported tabs, so an archived or deleted player is no player because the sheet says so. Moving these functions into
  `core.js` would share them too, but it costs a sheet change (`Code.gs`, `VERSION`, rule D3) for no gain over loading
  them [inference].
- **Rows older than the record get no pooled draw figure.** The reading says "the log cannot tell" for them, as REE-377's
  note does for unlogged quantities. Per player, the old rows still give what is a function of logged facts: the
  served question's route by Mode (`core.js` `fmtOf` and the Mode suffixes, which are logged), its unit's reach on the
  replayed abilities (B), and right %. The draw's share before and after the rule needs the pool, so it is not read on
  old rows [inference].
- **Pooling is per player, then the median** (rules L11, L12; REE-377's note, section 6). The cut code pooled answers
  across players, so the players with the most answers weighed the most [code: `claude/ree-378-pooled` `readLog`].
- **What waiting costs** [inference]. The pooled draw bands were supporting evidence. REE-373's decision rests on P1's
  replay and the pooled Again and duel gate bands, which #1704 keeps [code: #1704 description]. Until the record reaches
  REE-377's gate, no pooled draw figure exists.

### 2.5 How it fits REE-377's selection record

Each case of section 2.2 maps to a key of the record or to model B. No key is added.

| Case | Read from |
| --- | --- |
| Non-draw routes | `r` |
| Live-only locked units, opened but unanswered units | not needed: no reading rebuilds the pool; `pl` marks the stretches of one pool (REE-377's G2) |
| The Again in the repeat window | not needed: the shadows read a copy of `lastQs` on the device (REE-377's note, section 3.3) |
| Recall, the format offset in the expectation | `pp` and `pd`, the full prediction with recall and offset (REE-377's note, section 3.5) |
| First-launch history | not needed for the record: the device scored with its own prior. Needed only by a replay of abilities (B, `startOf_`) |
| Offline order | only G2's stretches need order: the sheet's `onceById_` and a stable sort by time (B) |
| Deleted and archived players | `anonFlag_` (B) |

Two points for REE-377's step 1. Both are the integrator's call, easy to correct, and neither adds a key:

1. **Every recorded answer carries `r`.** The Duel tab and the live game record through `quiz.js` `recordAnswer` (also
   called from `live.js`), not through `planPhoto`, which makes `r` [code]. REE-377's note says that after `SL_SHEET` a
   row without `sl` means an older app [cited: REE-377's note, section 4.3]. That holds only if these answers carry
   a record too. So `r` takes two more values, the Duel tab and live, named apart from `duel`, which is the duel slipped
   into the photo quiz [inference].
2. **The draw is banded by `pp` against `t`, not by the unit's reach.** The reach rule's premise is that the prediction
   holds where the unit sits below the aim. A served question on a unit out of reach has `pp` under the aim, since no
   photo of that unit is easier, unless the photo memory lifts it, and `pp` counts that too. So REE-377's M0 (calibration by band) and M1 (the tail share of the served question)
   test that premise [inference]. A reach key would join the exact list put to Pierre (REE-377's note, section 7). It
   is not recommended.

### 2.6 Build steps and lanes (rule W27)

None of these steps touches a sensitive file except where REE-377's step 1 already does.

| Step | What | Files | Waits for |
| --- | --- | --- | --- |
| R1 | #1704: the per-player draw share before and after the rule needs the pool, the class of its open finding (4765471528). It is dropped from the PR, or printed as a labelled limit, rather than fixed case by case [inference; integrator's call]. | `tools/reachsim.js`, `tests/reachsim.test.js`, docs/LEARNING.md | the integrator |
| R2 | The log loader: the history's assembly by the sheet's own functions (2.4), used by `reachsim.js --log` and by REE-377's reading. Tests: a mutated `Code.gs` `onceById_` or `anonFlag_` changes the tool's reading; an archived player is no player; the tool's own copies (`logPlayers`, `onceById`, `rowOf`, `startsFrom`) go. | `tools/`, `tests/` | #1704 merged (the same files) |
| R3 | REE-377 step 1 gives every recorded answer its route (2.5, point 1). | inside REE-377 step 1 (`model.js`, `quiz.js`, `live.js`) | REE-377 step 1 |
| R4 | REE-377's reading reads the record through R2. The pooled draw figure is a described measure of that reading, per player then the median: right % and `pd` by band of `pp` on `r = draw`. | `tools/` | REE-377 step 3's gate |

The branch `claude/ree-378-pooled` is not rebuilt. Its pooled draw bands are replaced by R4 [inference].

## 3. Part 2: mimicry contrasts' reach

### 3.1 The need

Pierre decided that an Again out of reach waits («4 oui», 2026-12-02 07:28 Manila) and that the engine sets aside what
the player cannot answer near the aim [decided: docs/decisions/2026-12-02-within-reach.md]. Today a pair of the mimicry
class bypasses the gate. `quiz.js` `planPhoto` asks `mim ? pick(ask) : reachPick(ask, 'again')`, and the slipped duel
`pair.mim ? pick(pair) : reachPick(pair, 'qduel')`, because "its photos are mimKeep's, which the reach does not read yet"
[code]. Codex's case: easy ordinary photos and only hard photos of the mimicking species or stage. The gate reads the
easy ones, and the question shows the hard ones [codex: #1701 4763825692]. The mimicry class exists in the fish data
(`tools/fish_lookalikes.json`) [code].

### 3.2 The class

`reachOf` reads the unit's easiest question from `drawPhotos` `lo`, built over every game photo of the unit. `photoSet`
draws over `base[v].filter(keep)`, then groups by observation [code: `model.js`]. Whenever a question limits its photos,
the two paths differ. #1701's three findings on `lo` were the same split along another line, the views shown: single
views (4763505874, 4763777415) and incomplete colonies (4764003272). #1701's last round (commit `66b528bd`) ended that
split with one rule for both, `shownViews` [code]. The mimicry keep is the remaining split [inference].

### 3.3 The model: one object for the photos a question may show and its easiest question

- **One reducer.** The per-observation rule that builds `lo` and `one` in `drawPhotosCalc` (each observation's easiest
  photo per view, the views `shownViews` shows, `PICKD.SINGLE` for a view alone) becomes one function of a photo
  filter. `drawPhotosCalc` calls it with no filter, so `lo` and `one` are unchanged. It reads the difficulties already in
  `drawPhotos` `d`, so no photo is rated again [inference].
- **One source for the keep and its view.** The function that today gives `mimKeep` (the pair's side `mimSide`, applied
  when `drawHas` finds a photo of it with a weight) returns both the keep and the reach view. The view is the reducer
  over the photos the keep allows that also have a weight (`varOf` `f` > 0, the set `drawHas` already walks, since
  `photoSet` draws a zero-weight photo only when every photo weighs 0). When the keep does not apply, it returns no keep
  and the unit's own `drawPhotos`, as `photoSet` then shows any photo. So the question and its reach can no longer read
  different photos [inference].
- **`reachPick` takes a view per unit.** `reachOf` already takes the view as `dp` [code]. `reachPick(L, f)` gains an
  optional view per unit. The Again and the slipped duel pass the pair's views, then call `photoSet` with the same
  object's keep for the unit drawn. The two `mim ?` branches go.
- **Cost** [inference]: the view walks the unit's photos once per try, as `drawHas` already does for every mimicry try.
  It runs only on a mimicry pair's Again or slipped duel, not on the draw.
- **One engine (rule S1).** The code path names no subject. A unit with no mimicry entry gets no keep and its own
  `drawPhotos`, so corals and sea slugs are unchanged. Declared difference: none.

Alternatives, not recommended:

- **A dry run of `photoSet`** to read the question it would draw. `photoSet` is random and weighted by the player's
  memory, so it gives a drawn question, not the easiest, and it costs a full draw per try [inference].
- **Keep the bypass and declare it.** This leaves a mimicry Again asked whatever its chance, against «4 oui» [decided].
- **Take the lower of the pool's reach and the keep's.** That fixes this case only, and a future keep would reopen the
  class [inference].

### 3.4 How it fits REE-377's selection record

- The shadows run on `r = draw` only, so they do not move [cited: REE-377's note, section 3.1].
- A mimicry Again or slipped duel logs `r` (`again` or `duel`) and `pp`, the full prediction of the photos `photoSet`
  served under the keep. The reading's described measure `wa` (an Again's waiting age) then shows whether a mimicry
  pair waits and comes back [inference].
- The served policy changes for these contrasts. If part 2 merges after REE-377's step 1, `SEL_V` rises by one, with
  its line in docs/LEARNING.md [cited: REE-377's note, section 2.1]. If it merges before, there is no `SEL_V` yet.

### 3.5 Build steps and lanes (rule W27)

| Step | What | Files | Waits for |
| --- | --- | --- | --- |
| X1 | The reducer, the keep and its view from one function, `reachPick`'s view per unit, the Again's and slipped duel's calls. docs/LEARNING.md "Within reach" (the line on the mimicry class), "The mimicry class". Tests: the view's easiest question equals the easiest question `photoSet` can build under that keep, by brute force over the observations (fish units with a mimicry class, as `tests/mimdrill.test.js`); easy ordinary photos with only hard class photos keep the Again waiting and slip no duel (with `Math.random` stubbed); a keep that does not apply gives the unit's own reach; `REACH = 0` asks as before; all three subjects. Checks: regression, the answer cost in CI. Rule L11: its question is "does a mimicry Again out of reach wait, and come back?", read by `wa` once REE-377's record is logged. A simulation only if a fish profile of `tools/learnsim.js` reaches mimicry pairs [not checked]. | `model.js`, `quiz.js` | #1706 (on `model.js` and `quiz.js`) merged; not open together with REE-377's step 1 |
| X2 | Pierre is told in one line after the merge: a fish Again on a mimicry pair may now wait, as every other Again does. | none | X1 |

**Players see:** yes. Applying «1 oui» and «4 oui» to the mimicry class is the decided rule, not a new choice
[decided: docs/decisions/2026-12-02-within-reach.md].

## 4. Order with the work around them (rule W27)

- **#1706 (REE-376) → part 2 → REE-377 step 1**, on the `model.js`/`quiz.js` lane, one at a time. Part 2 first is
  recommended: it is small, and the shadow and `SEL_V` then start on the final served policy [inference]. The other
  order works, with `SEL_V` + 1 (3.4).
- **Part 1's steps R1, R2 and R4** touch no sensitive file and go when their "waits for" holds. Step R3 is inside REE-377's
  step 1.

## 5. What was read, and what was not checked

- **Read**: Linear REE-378 (description and its comment of 2026-12-02 05:54), REE-373, REE-377 (description and
  comment); rule W27 (docs/rules/ship.md); REE-377's note; docs/decisions/2026-12-02-within-reach.md; every Codex thread
  on #1701 and #1704 (`gh api repos/ppericard/coral-id-imr/pulls/N/comments`) and #1704's description and comments.
- **Code**: `model.js` (`drawPhotosCalc`, `shownViews`, `photoSet`'s keep, `drawHas`, `mimSide`, `mimKeep`, `reachOf`,
  `reachPick`, `weight`), `quiz.js` (`planPhoto`'s Again and slipped duel, `rematchAdd`, the Mode suffixes,
  `recordAnswer`'s callers), `tools/sync/Code.gs` (`replay_`, `rplMine_`, `rplMake_`, `onceById_`, `rowOf_`,
  `anonFlag_`), `tools/reachsim.js` on both REE-378 branches, `tests/block.js`, `tests/gas.js`'s header.
- **Not checked**: whether `tests/gas.js` loads `Code.gs` cheaply enough for a tool, or cutting is simpler (step R2
  chooses). Whether an export of the Archive tab is at hand for `anonFlag_`'s archived set. Whether a learnsim fish
  profile meets mimicry pairs. Whether the ordinary `drawPhotos` `lo` has a similar gap: it reads photos that `varOf`
  holds back at weight 0, which `photoSet` does not draw. If so, the same reducer with a filter closes it, not a case
  fix.
