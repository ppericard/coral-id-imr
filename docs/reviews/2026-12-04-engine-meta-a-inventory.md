# The engine as it is: an inventory (survey A of the REE-395 meta-study, 2026-12-04, Opus)

**Status: a survey (docs only, Part of REE-395).** It changes no code, no sheet tab and no rule, and it decides nothing.
It is survey A of the meta-study plan (`docs/reviews/2026-12-04-engine-reference-meta-study-plan.md`, PR #1799, read at
`3df3b751`): "What does the engine hold today, part by part?", read from the code and docs/LEARNING.md at one commit,
with no log. Written on 2026-12-04, about 21:10 to 22:30 Manila, against `origin/main` at `443d193c`.

**What it does and does not do.** Pierre, 2026-12-04 21:04 Manila, on the standing rules: «il faut pouvoir tout casser
en fait. […] s'il faut élargir, on élargit. Il faut pas que les règles en place contraignent la réflexion. […] les
agents ont le droit de tout remettre en jeu.» So this inventory describes what is, and names each rule and each number
as it stands, without defending it. Where a source gives a reason for a number, the reason is quoted as the source's,
not as this survey's. Nothing here is a recommendation.

**Labels (rule W11).** [code]: read in the file named at `443d193c`. [doc]: read in docs/LEARNING.md, docs/spec/ or
docs/rules/ at the same commit. [plan]: the plan of PR #1799. [title]: an issue known here by its title and the plan's
table only, its description not opened by this survey. No player is named, and no log was read (rule D2).

## 1. The summary

1. **The engine is six mechanisms on one answer model, read in four variants.** One scorer (`core/ability.js`
   `scoreAnswer`) uses the form P = g + (1 − g)·R·σ(S·(θ − d_m) + o) and moves the unit's ability and the global level
   (an Elo), the unit's bar (a grid posterior, the "domain score") and the counts that feed the pooled statistics. Its
   readers do not all take the same terms: the Elo steps leave the recall R out, the logged `e` leaves the format offset
   o out, and the bar, the hold and the shadow take both (section 3, "Four expectations"). The selection is a two-stage weighted draw, a unit first (`model.js` `weighted`, `drawW` × reach), then an
   observation and its photo near a target (`photoSet`), inside the routes of Table 3 that pre-empt or replace it
   (section 6).
2. **Today's scorer is the plan's skeleton at depth two** (section 3): one ability per unit plus a global level, one
   offset per unit plus a residual per photo, one memory bucket per photo, one personal mix-up term, one format offset,
   one judgement per question. The observation is no level of the prediction; it is a level of the draw only.
3. **Table 1 holds 114 rows of numbers** (section 4, grouped by part; a row may hold a set, such as `ELO`'s eight). By
   the plan's section 4 classes as they stand today: 16 rows structural; 5 estimated families (photo and unit
   difficulty, memory offsets, format offsets, pooled confusion, time terms), each with hand-set priors, weights or gates
   of its own, plus one estimate reused as a draw weight; 7 rows written in a rule that quotes Pierre (candidates for
   "declared"; 2 of them marked open by the rule itself); 84 rows set by hand by an agent or the integrator, from logic,
   literature, a simulation or a reading of the log, most with no source named next to the value. Under the plan's
   section 4, those 84 are legacy until a sub-study moves them.
4. **Player state** (Table 2): about 30 fields per unit record (3 of them legacy), 10 on the global level record, 9
   other stores (2 synced, 7 on the device or in memory only, never logged), and 8 pooled statistics the sheet serves.
5. **Routes** (Table 3): the photo quiz plans in a fixed order: a queued Again, then the cards and the comeback, then the
   draw, then a duel or a Find the X slipped in, then an exam question, then typed or not, then the photo. Five other
   games or modes draw from the same state.
6. **Logged fields** (Table 4): 28 keys per answer, 13 of them read by the replay; a 14-key scoring record; an 11-key
   selection record that no reader takes yet; the Offered list; the one-tap answers in the Events tab.
7. **The open issues** (section 8): each named against the rows it touches.

## 2. What was read, and how

- **Code** at `443d193c`: `core/ability.js` (whole), `core/elo.js` (the constants, `fmtOf`, `holdE`, `trustOf`, the
  memory, `eloReplay`, `CONF`, `pairConf`), `core/score.js` (`PROG`, `DOM`, `barOf`, `examOpen`, `keepsMark`, the
  false-alarm table), `core/start.js` (`START`, `CHOICE`, `playerStart`), `core/tree.js` (`VAR_*`, `MX_EXAM`, `LEVELS`,
  `RESERVE`), `core/subjects.js` (`CALIB`, the two subjects' `calib`, `TREE_GATE`, `TREE_SCORE`, the log indexes),
  `core/replay.js` (`BOX`, `REPLAYED`, `LEVEL_LOG`), `core/pulse.js`; in `model.js`, every named constant and the
  functions that read them (`photoSet`, `drawPhotosCalc`, `easiestOf`, `drawW`, `reachOf`, `weight`, `shaky`,
  `openChance`, `sharesNow`, `openPick`'s comments, `INTRO`, the hold, the comeback, `weighted`, `nextTarget`, the shadow,
  `photoDiff`, `famOf`, `pgLook`, `TYPED`, `examSet`, `examReady`, `ULTX`, `MASTERY`, `level`, `trapsFor`, `confPrior`,
  `pooledConf`, `confTerm`, `distractors`' comments, `plausibleK`); in `quiz.js`, `planPhoto` (whole), `CONTRAST`,
  `FIND`, `AHEAD`, `PULSE`, `rematchAdd`, the comments of `planFind` and `duelPick`; `tools/sync/Code.gs`, its top-level
  constants only.
- **Docs**: docs/LEARNING.md ("Ability per genus", "Selection in shadow"; the section list), docs/spec/model.md "Per-unit
  state", docs/spec/answer.md "The fields" to "Record formats", docs/spec/sync.md "The Answers tab" (Mode),
  docs/rules/learning.md L1 to L15 (first lines; L3, L4 and L9 whole), docs/rules/subjects.md S1 to S3 (first lines),
  docs/reference/lit-photo-memory.md §4 (the missed-photo weight).
- **Linear**: REE-395, its description and its six comments (to 21:05 Manila).
- **Method.** Every `const`/`let` in upper case in `core/*.js`, `model.js`, `quiz.js` and `progress.js` was listed by a
  search, then kept when an answer, a draw or a bar reads it; the inline decimal literals of `model.js` were listed by a
  second search. Inline literals in `quiz.js`, `app.js`, `live.js` and `Code.gs` were not searched one by one.
- **Not read**: the answer log (survey B reads it); `live.js`, `app.js` (`pool`, `rankUnits`), `learn.js`; the bodies of
  `distractors`, `openPick`, `customChoices`, `duelPick`, `planFind`, `examSet` beyond their comments; the sheet's own
  copies of the rules beyond their constants. Two open PRs touch parts listed here and are not reflected: #1797 (the
  ultimate exam's weights) and #1790 (the reserve, a design note).

## 3. The skeleton, read against today's code

The plan's section 5.2 writes η = Σ δ_p(n) − Σ β_n − κ_p + m_p + φ_f inside P = G + (1 − G)·R·∏σ(η). Today:

| Skeleton term | What the code holds | Where [code] |
| --- | --- | --- |
| path(a), δ_p(n) | Two levels: the global level `P['~level'].th` and the unit's `s.th`, read as `s.th` + `levelMove` (the level's move since the unit's last step, weighed 1 / (1 + answers / 15)). A fish species never answered starts from its `from` unit (its family or genus). No other node of the tree carries an ability | `core/ability.js` `abilityOf`, `levelMove`, `eloStep` |
| path⁺(x), β_n | The unit's offset `gd` (hierarchical photo Elo) + the photo's residual, shrunk to the offset with weight 5 answers; for a judged photo, a prior (unit's mean ease − ease) × 0.3; + the photo's time term; + 0.5 when one photo is shown alone; a question with several photos takes their mean | `model.js` `photoDiff`, `scoreInputs` `d0`; `core/elo.js` `GENUS_K`, `ptimeOff` |
| Observation level | None in the prediction. In the draw: photos are grouped by observation (`p.o`), an observation takes the memory of its most remembered photo (`colonyMem`), the last 2 observations of the unit and those in the last 10 questions are held back | `model.js` `photoSet`, `seenAges` |
| κ_p | The player's own excess mix-up score over the pooled one, in logits, the largest over the choices, only with 3 or more plausible choices (`confTerm`). The pooled confusion itself enters only through which choices are drawn and how many count as plausible (k) | `model.js` `confTerm`, `plausibleK`; `core/elo.js` `confGap` |
| m_p | One offset per memory bucket of the photo (0 new, 1 shown never right, 2 right once, 3 right twice or more), estimated by the sheet, prior [0, −0.5, −0.5, −1.5]; a question takes the mean over its photos. Per photo, not per observation | `core/elo.js` `MEM`, `memBucket`, `memFam`; `model.js` `famOf` |
| φ_f | One offset per format key (`typed`, `duel`, `qduel`, `find`, `ultimate`, `exam`, `again`, `k3`, `k2`, `k4`), fitted by the sheet | `core/elo.js` `fmtOf`, `FMT`, `fmtFit` |
| G | 1/k, k the plausible choices (`plausibleK` while traps are fewer than 2, else the buttons shown); 0 typed | `core/ability.js` `kOf`; `core/elo.js` `guessOf` |
| R | The FSRS recall after a break, on a comeback question only (and Rc for the unit given); read by the logged `e`, the bar, the hold and the photo target, not by the Elo steps (below) | `model.js` `recallAt`, `comebackOf` |
| J(q) | One judgement. A Find the X is scored as a 4-choice answer on the unit asked; no compound format exists | `core/ability.js` `scoreStep` (`fx`) |
| Slope | S = 1: `slopeOf` reads `q.S`, which no caller passes (`scoreInputs` does not set it) | `core/ability.js` `slopeOf` |

**Four expectations, not one** [code, `core/ability.js` `scoreStep` and `eloStep`, `core/score.js` `domStep`,
`core/elo.js` `holdE`, `model.js` `fullP`]. With g = 1/k and d_m = d0 + fam + cf:

| Reader | Its expectation | Recall R | Format offset o |
| --- | --- | --- | --- |
| The Elo steps of the unit and the global level (`eloStep`, given `dm − df`) | g + (1 − g)·σ(S·(θ − d_m + o)) | no | yes |
| The logged `e` (Expected; the scorer's `out.e`) | g + (1 − g)·R·σ(S·(θ − d_m)) | yes | no |
| The bar (`domStep`, given `dm`, R and `domF`: the format's and the typed format's offsets) | the grid posterior's likelihood with R and o | yes | yes |
| The hold (`holdE` on the logged `e` and the scoring record's `o`), the shadow's `fullP`, the selection record's `pp` and `pd` | g + (1 − g)·R·σ(θ − d_m + o) | yes | yes |

So after a break (R < 1) a comeback answer moves the ability against an expectation with no recall, while its logged
`e` and its bar read the recall; and where the subject serves format offsets (the corals), the logged `e` differs from
the expectation the Elo used by the offset.

Two further player models sit beside this one and are not the skeleton's: **the bar** (`core/score.js` `DOM`), a grid
posterior over ability with its own prior N(−2, 1.5²), a drift before each answer, read as the share of the unit's photos
named alone and typed; and **the sheet's player chain** (`core/elo.js` `eloReplay`, `PLAYER0` −1, step 0.6 / (1 + n / 40),
no time, no mix-up term, no first-launch prior), which is the player term of the photo ratings and never the player's
own level.

## 4. Table 1: every number, its value, its place, what reads it, its class today

**Class today**, by the plan's section 4 as things stand, not as they should be:

- **S**, structural: follows from the model's form (a guess rate, a neutral 0 or 1, a unit conversion).
- **E**, estimated: read from pooled answers by a fit; its prior, weight or gate are rows of their own.
- **D?**, a candidate for declared: the value is written in a standing rule or a decision record that quotes Pierre;
  "open" when the rule itself says the value is an open choice.
- **H**, set by hand by an agent or the integrator; the "Source" column says what the code comment or LEARNING.md gives
  as its basis ("none named" when none). Under the plan's section 4, an H number is legacy until a sub-study moves it.

Values are as at `443d193c`. "Reads it" names the main readers, not every one.

### 4.1 The prediction and the answer's scoring

| Number | Value | Where | Reads it / what it does | Source | Class |
| --- | --- | --- | --- | --- | --- |
| Guess rate | 1/k; 0 typed; 0.5 a duel; 0.25 by default | `core/elo.js` `guessOf`, `core/ability.js` `kOf` | Every expectation | Model form | S |
| `TARGET_P` | 0.8 | `core/ability.js` | The aim's reference (`PICKD.P`), the default of `pgMissW` | Rule L3 "~80% target success" | D? |
| `AIM` | [[0.5, 0.85], [1.5, 0.75]] | `core/ability.js` `aimOf` | The success aimed for by global level: photo target, shaky bar, miss weight, shadow aim | "Noted, not decided" (REE-374 comment 2026-12-04 06:31, per [plan] §3) | H |
| `ELO.th0` | 0 | `core/ability.js` | Start of an old Easy/Medium/Hard record | Legacy record format | S |
| `ELO.kmax`, `kmin`, `n` | 0.8, 0.25, 15 | `core/ability.js` `eloStep` | Step K = kmax / (1 + m / n), floor kmin for a unit (none for the level); n also weighs `levelMove`, `drawW`'s certainty and `OPEN`'s uncertainty | Pelánek's uncertainty function [doc "Ability per genus"]; values none named | H |
| `ELO.lo`, `hi` | −1.5, 3 | `core/ability.js` | Clamp of every ability | None named | H |
| `ELO.vr`, `vg` | 0.1, 2 | `core/ability.js` | Volatility average rate, and its lift of K (Glicko-2 idea) | None named | H |
| Level rounding | 4 decimals level, 2 a unit | `core/ability.js` `eloStep` | Keeps small level steps | Implementation | S |
| `START.W`, `N`, `LO`, `HI` | 0.8, 10, −0.5, 1.5 | `core/start.js` `playerStart` | A unit never answered: W × (m·level + N·p) / (m + N), clamped | Reason given ("knowing Acropora … says something, not everything"), values none named | H |
| `CHOICE.opts` p | new 0, imr 0.5, know 1.25 | `core/start.js` | The first-launch prior p | Rule L10 (the question initialises variables); values none named | H |
| `CHOICE.ASK`, `AT`, `Z`, `ZL`, `MET` | 50, [40, 60], 1.96, 0.84, 10 | `core/start.js` | Inferring the answer silently; its fallback check | None named | H |
| `RTIME.K`, `LO`, `HI`, `MIN` | 1.5, 0.5, 1.5, 10 | `core/ability.js` `rtWeight` | A right answer's step × clamp(1 − K·z, LO, HI), z its log seconds against the player's median | Rule L1 (time as evidence); values none named | H |
| Seconds cap | 600 s | `core/ability.js` `rtTenths` | Clamp of a timed answer | Implementation | H |
| `PART.cn`, `g` | 0.5, 0.25 | `core/ability.js` `partOf` | A smaller fault's share of a miss (common name typed, genus alone) | Q394 A (Pierre, 2026-11-17: «A») chose the rule; the code calls the sizes "starting values" | H |
| `SC_MAX` | 50 | `core/ability.js` | Bound of a logged scoring number | Implementation | S |
| Slope S | 1 | `core/ability.js` `slopeOf` | The answer model's slope; no caller passes another | Elo's own | S |
| `PICKD.SINGLE` (= `DOM.SINGLE`) | 0.5 logits | `model.js`, `core/score.js` | One photo shown alone counts this much harder: the scorer's `d0`, the photo target, the bar's domain | None named | H |
| Photo-memory weight in progress | ratio of chances | `core/ability.js` `pgMemW`, `pgMissW` | What a right answer on a known photo and a miss on a hard one prove | "No new constant" (the code) | S |
| `PROG.A`, `M`, `LOOK`, `OLD` | 0.15, 0.8, 0.5, 0.67 | `core/score.js` | The former moving average (records not rebuilt), its exam entry, a right answer's weight with no look-alike among the choices, an old record's | Rule L9 history; values none named | H |

### 4.2 The bar, the exams and what a unit's level shows

| Number | Value | Where | Reads it / what it does | Source | Class |
| --- | --- | --- | --- | --- | --- |
| `DOM.LO`, `STEP`, `N` | −4, 0.5, 21 | `core/score.js` | The ability grid of the bar's posterior | Implementation | H |
| `DOM.M0`, `SD0` | −2, 1.5 | `core/score.js` `DOM_PRIOR` | The bar's population prior | None named in the code | H |
| `DOM.TAU` | 0.5 | `core/score.js` `domScore` | Spread of the unit's photo difficulties in the domain score | None named | H |
| `DOM.Q` | 0.1 | `core/score.js` `domUpdate` | Drift before each answer | None named | H |
| `DOM.EX` | 0.85 | `core/score.js` `examOpen` | The mastery exam's entry; Divemaster | Rule L9: «its exam opens at 85%»; the rule's source line says the entry and the keep rule «are open choices» | D? open |
| `DOM.KEEP` | 0.8 | `core/score.js` `keepsMark` | A learned unit keeps its mark at or above it | Rule L9, the keep rule an open choice | D? open |
| `DOM.CLIP`, `KNEE` | 30, 2 | `core/score.js` | Storage clip; the bar's ramp from 0 under 2 × the prior's score | Implementation; the knee none named | H |
| Bar cap | 0.95 | `core/score.js` `barOf` | The bar's top before the exam | Rule L9 «fills up to 95%» | D? |
| `EXAM.n`, `TYPED.exam` (= `MX_EXAM`) | 5, 2 | `model.js`, `core/tree.js` | Exam questions, of which typed | Rule L9 «5 exam questions … at least 2 of them typed» | D? |
| `EXAM.gap` | 8 answers | `model.js` `examReady` | Spacing of exam questions ("several answers apart") | L9 says "several"; 8 none named | H |
| Exam unit weight | 1 when ready, × 0.05 between | `model.js` `weight` | The unit at its exam in the unit draw | None named | H |
| `LV_AT` | [0.5, 0.8, `DOM.EX`] | `model.js` | Open Water, Advanced, Divemaster; also read by `RARE`, `SHARE.AT`, `VAR_AT` | "After Khan Academy's Familiar 50 / Proficient 80" [code] | H |
| `REVIEW_MIN` | 5 | `model.js` `shownLevel` | "Review" shown only from 5 answers (display) | None named | H |
| `ULT.cap` | 99 | `core/score.js` | A score-tree subject's % before its ultimate exam | docs/decisions/2026-12-03-ultimate-exam-core.md (not opened) | H |
| `ULTX.n`, `miss`, `wait`, `band` | 150, 7, 100, [0.5, 0.9] | `model.js` | The ultimate exam's length, misses allowed, wait after failing, the photos' difficulty quantiles | "Starting values, the integrator's calls" [code] | H |
| `BOX.AT`, `TZ` | 0.8, UTC+8 | `core/replay.js` | A species' box: right answers on two days at Advanced or more; the day's time zone (Dauin's) | None named | H |
| `RESERVE.target`, `keep`, `floor` | 15, 8, 30 | `core/tree.js` | The per-player reserve's size | docs/spec/reserve.md (not opened) | H |
| `TREE_SCORE` | entries 0.25, a 11/15, b 0.8, half 0.5, pow 0.5 | `core/subjects.js` | A tree subject's global score | None named in the code | H |
| `TREE_GATE.c3` | entries 0.55, mean 0.5 | `core/subjects.js` | Circle 3's gate | "Simulated players reach [it] at a 50% plain mean" | H |

### 4.3 Pooled statistics (served by the sheet, the same in `core/elo.js` and `Code.gs`)

| Number | Value | Where | Reads it / what it does | Source | Class |
| --- | --- | --- | --- | --- | --- |
| Photo residual, unit offset `gd` | fitted | `eloReplay`; served `photos`, `gd` | Photo difficulty | The log | E |
| `TRUST.N`, `Z` | 10 answers, 1.645 | `core/elo.js`, `Code.gs` | Who rates photos and confusions | None named | H |
| `PHOTO_W.N` | 10 | both | A player's n-th answer moves photos by n / (n + 10) | "Glicko's idea" | H |
| Photo step | 0.8 / (1 + answers / 10) / photos shown | `core/elo.js` `eloReplay` (inline) | The photo rating's step | None named | H |
| `GENUS_K`, its damping | 0.4, / (1 + weighed answers / 10) | both | The unit offset's step | "0.2 and 0.4 both beat a photo-only Elo … on the real answer log" | H |
| `PLAYER0` | −1 | both | The sheet's player chain starts every player here | "about 45% right … a beginner" | H |
| Sheet player step | 0.6 / (1 + n / 40) | `eloReplay` (inline) | The sheet's player chain | None named | H |
| Memory offsets `mem` | fitted, 4 buckets | `eloReplay`; served `mem`, `memn` | m_p of every answer; the draw weight e^offset | The log | E |
| `PHOTO_W.NEW`, `KNOWN` → `MEM.PRIOR` | 0.5, −1 → [0, −0.5, −0.5, −1.5] | both | The memory's prior | "A fixed memory rule" kept as the prior | H |
| `MEM.N` | 10 | both | The memory prior's weight (answers at 80%, 4 choices) | REE-393 is to derive it [title] | H |
| Format offsets `fmt` | fitted | `fmtFit`; served `fmt` | φ_f in the photo target, the bar, the hold | The log | E |
| `FMT.N`, `SD` | 20 answers, 1 | `core/elo.js` | A format's gate, and its prior N(0, 1) | REE-393 is to derive them [title] | H |
| Pooled confusion `conf` | fitted rate | `confusionOf`; served `conf` | Traps, groups, data look-alikes, κ_p's reference | The log | E |
| `CONF.W` | 8 offers | `core/elo.js` `confScore` | The pair prior's weight; also the personal record's | None named | H |
| `CONF.LOOK`, `FAM`, `FORM`, `BASE` | 0.3, 0.12, 0.08, 0.03 | `core/elo.js`, `model.js` `confPrior` | A pair's prior rate: declared look-alike, same family, shared growth form, else | None named | H |
| `CONF.TRAP` | 0.2 | `model.js` `confusable`, groups | A pair at or above is a trap, a group edge, a data look-alike | None named | H |
| `CONF.N` | 20 offers | `core/elo.js` | Offers a pair needs to become a data look-alike | None named | H |
| `PTIME` | CLIP 1, FN 5, V0 0.3, VN 20, MIN_P 5, MIN_N 500, BMAX ln 3, TAU2 0.06, E0 0.1, EM 10, NE 10, C 0.5 | `core/elo.js` | The photo's time term (slower, enlarged), its fade and gates | docs/decisions/2026-11-21-photo-time-term.md (not opened); LEARNING.md "The photo's time term" | H |
| Time terms `tm` | fitted | served in `photos` | Added to photo difficulty; netted off the player's time | The log | E |
| `PDIFF.W` | 5 answers | `model.js` `photoDiff` | A photo keeps n / (n + 5) of its residual | None named | H |
| `PDIFF.MID` | 3 | `model.js` `easeMid` | A unit's mean ease when none of its photos is judged | Scale midpoint | S |
| `CALIB.ease` | 0.3 logits per ease point | `core/subjects.js` | A judged photo's prior | docs/decisions/2026-11-23-judged-ease-weight.md (not opened) | H |
| Sheet `HOLD.SLACK` | 0.1 | `Code.gs` | The sheet's copy of `INTRO.SLACK` | In step | H |

### 4.4 The unit draw, the opening and the path

| Number | Value | Where | Reads it / what it does | Source | Class |
| --- | --- | --- | --- | --- | --- |
| `drawW` | 1 − σ(θ − gd) · m / (m + 15) | `model.js` | A unit's weight: what the model does not yet know the player holds | "No new constant" (uses `ELO.n`) | S |
| `REACH` | 1 | `model.js` `reachOf` | Exponent of the reach factor (0 off) | docs/decisions/2026-12-02-within-reach.md (not opened) | H |
| Reach format | k2 while traps < 2, else k4 | `model.js` `reachOf` | The format the easiest question is read in | Follows `FORMAT` | S |
| Recent hold-back | × 0.1 in the last 4 questions | `model.js` `weight`, `lastQs` | Spreads the work | None named | H |
| `nextTarget` retries | 10 | `model.js` | Redraw while the same unit comes twice | Implementation | H |
| `OPEN.K` | 8 | `model.js` `openChance` | Places for shaky units: chance to open = 1 − shaky / 8 | Rule L11 cites the slope on `OPEN.K` as its example; value none named | H |
| `OPEN.P` | 0.6 (moves with `AIM`) | `model.js` `shaky` | A unit is shaky under 0.25 + 0.75·σ(θ − gd) < 0.6 + aim − 0.8 | None named | H |
| `OPEN.T`, `DATA` | 3, 300 | `model.js` `easyWeights`, `easyTrust` | Softness of easy-first; answers before the order is trusted | None named | H |
| `OPEN.MAX`, `WIN` | 3, 15 answers | `model.js` `openPace` | At most 3 cards per 15 answers | None named | H |
| `OPEN.STUCK`, `STUCK_FROM` | 10, 200 | `model.js` `openChance` | A unit shaky after 10 own answers stops holding a place, from 200 answers | None named | H |
| `INTRO.START` | 4 | `model.js`, `quiz.js` `introStart` | First cards; a level opens in a group of 4 | Rule L4 «a group of at least 4 close units» (Pierre, 2026-11-20) | D? |
| `INTRO.GAP` | 2 answers | `model.js` | A unit met on a card is asked from 2 answers on | None named | H |
| `INTRO.HOLD`, `SLACK` | 1.5, 0.1 | `model.js` `introHold`, `holdNext` | The opening hold's CUSUM threshold and allowance per answer; `holdEase` lowers the target by the excess | Page's CUSUM; values none named | H |
| `GROUP.MAX` | 3 | `model.js` `groupsOfRank` | Confusion group size | "the size of the interleaving studies" | H |
| `SHARE.AT`, `POW` | index 1 of `LV_AT` (0.8), 2 | `model.js` `sharesNow` | A level's cap = (share of its parents at Advanced)² | None named | H |
| Common first | data `cm`, relative to the median | `model.js` `openPick` | Commonness near Dauin weighs the opening | Data | S |

### 4.5 The photo draw (`photoSet`) and the format

| Number | Value | Where | Reads it / what it does | Source | Class |
| --- | --- | --- | --- | --- | --- |
| Photo target | θ + shift − aimOff(k, df) − single − lean | `model.js` `photoSet` | Where the photo is aimed: logit of the aim in the question's format, the format offset taken | Model form | S |
| `PICKD.SIGMA` | 0.7 | `model.js` `calSd` | Targeting width (Gaussian on difficulty) | None named | H |
| `CAL.U` | 1 | `model.js` | Extra variance of a photo nobody answered | None named | H |
| `CAL.B`, `CAL.N` | 2, 2 | `model.js` `calBonus` | Weight × (1 + 2 / (1 + answers / 2)) for photos few answered | None named | H |
| `CAL.RATE` | 0.3 | `model.js` | Share of calibration questions on a unit held | Rule L3 «30% of the questions on a unit the player holds explore» (Q187-Q190) | D? |
| `CSET.B`, `N` | 2, 20 | `model.js` `setBonus` | The calibration set's weight until 20 answers | None named | H |
| Never-seen bonus | × (1 + 1.5 × hot), hot the right share of the unit's last 5 (0.5 with none) | `model.js` `photoSet` (inline) | A colony never shown weighs more, more so for a player doing well | Rule L3 «guaranteed … new photos»; values none named | H |
| Memory factor | × e^mem[bucket] | `model.js` `photoSet` | A photo already shown weighs e to its bucket's offset. With the coral bucket-1 estimate positive, a photo shown and never answered right weighs more than a new one before the bonus: × 1.54 at +0.43 [doc lit-photo-memory.md §4], × 1.42 in REE-395's description; the note calls it «a side effect, not a decision» | The fitted offset reused as a weight | E reused |
| Recent colonies `ro` | last 2, × 0.15 | `quiz.js` `answer`, `model.js` `score` | The unit's last two observations held back | None named | H |
| `RECENT` | 10 questions | `model.js` `seenAges` | Observations shown or planned in the last 10 wait while another can be drawn | "the game's own recent" | H |
| `PICKD.VARIETY` (= `VAR_FULL`) | 3 | `model.js` | The 3 best observations lifted to half the top; variants held back only with 3 at full weight | None named | H |
| Variety lift | 0.5 × top | `model.js` (inline) | As above | None named | H |
| `PICKD.FLOOR` | 0.05 | `model.js` `drawFloor` | Every observation ≥ 5% of the top (shared over `calib.pool`) | None named | H |
| Coverage | views present / views needed | `model.js` `score` | A coral colony with more views weighs more | Rule L3 (a beginner's multi-view question) | S |
| `RARE.E`, `FEW`, `SHARE` | ease 4, 12 observations, 0.1 | `model.js` `rareHard`, `rareCap` | Before Open Water, photos under ease 4 make at most 10% of the draw | None named in the code; REE-245 would replace it [title] | H |
| `ONE` switches | all off but `ref` | `model.js` | One draw at every level (REE-245), not served | Off | — |
| `CALIB.ref`, `early`, `u`, `pool` | corals 1, 0, unset, ∞; fish and sea slugs 3, 1.5, 0.25, 30 / 20 | `core/subjects.js` | Draw bonus of a reference-look photo never seen; the start's lean (fades as 5 / (5 + answers)); prior variance; floor pool | Declared per subject (rule S1 exception) with reasons in LEARNING.md "The fish draw in big pools" | H |
| `FORMAT` | [[0, 0, 0], [0.54, 3, 0], [1.8, 3, 0.85]] | `model.js` `formatAt` | By ability: traps 0 → 3, single-view share 0 → 85% | Rule L7 (choices harder gradually), rule L3 (more single views); points none named | H |
| Trap rounding | random on the fraction | `model.js` `trapsFor` | Integer traps | Implementation | S |
| Choice shuffle | score × (0.8 + 0.4·rand) | `model.js` `distractors` | Every likely pair gets tried | None named | H |
| `MIM_AT.met`, `alone` | [0.5, 0.8], [0.8, 0.8] | `model.js` | The mimicry class's ramp on the unit's bar | None named | H |
| `VAR_AT` | jE [0, 0], j [0.5, 0.8], jL [0.8, 0.8], ph [0.5, 0.8] | `core/tree.js` | Variant photos' ramps on the bar | Rule L9 (variant groups); points none named | H |
| `TYPED.from`, `at` | 0.5; [[0.5, 0], [0.8, 0.3], [0.95, 0.5]] | `model.js` | Typed share by bar | Rule L9 (progressive typed); points none named | H |
| `TYPED_TRIAL` | ability 1.5, right 2, share 0.3 | `model.js` | Typed share from the unit's own ability | Pierre agreed the trial (2026-12-01 19:58); values "starting values from logic, not fitted" | H |
| `CONTRAST.P`, `GAP`, `Q` | 0.1, 2, 3 | `quiz.js` | Duel chance, spacing of contrast questions, the Again queue's length | None named | H |
| `FIND.P` | 0.05 | `quiz.js` | Find the X chance | None named | H |
| `AHEAD` | 3 | `quiz.js` | Questions planned ahead | Implementation (slow lines) | H |
| `PULSE` | FIRST 35, EVERY 40, AFTERX 2, SESS_N 15, SESS_MS 5 × 60000 ms | `quiz.js` | When a one-tap question is asked (no effect on the game) | None named | H |

### 4.6 The comeback, the hold and the shadow

| Number | Value | Where | Reads it / what it does | Source | Class |
| --- | --- | --- | --- | --- | --- |
| `FSRS.F`, `C` | 19/81, −0.5 | `model.js` `recallOf` | FSRS-4.5's curve form (R = 0.9 at t = S) | Published model | S |
| `FSRS.S0`, `S1`, `G` | 0.4, 15.7, 2.5 | `model.js` `stability` | Stability in days, from S0 to S1 by σ(θ − gd), × 2.5 per extra day right | None named in the code read | H |
| `SESSION.GAP` | 30 × 60000 ms | `model.js` | A new visit | "the web-analytics session timeout" | H |
| `COMEBACK.FLOOR` | 10 answers | `model.js` | No card in the first 10 answers of a visit or comeback | None named | H |
| Comeback halves | the surest half, then the most rusted half | `model.js` `comebackOf` | Which units a comeback asks | None named | H |
| Rust | (1 − 1/4)(1 − R)σ(aimOff(4) − ln R) | `model.js` `rustOf` | Right answers the break cost; 4 choices assumed | Model form | S |
| `SHADOW`, `SEL_V` | 1, 1 | `model.js` | Shadow on; policy version | Implementation | S |
| `SHADOW_K`, `OBS`, `BAND`, `WIDE` | 6, 2, 0.1, 0.2 | `model.js` | Shortlist size, random observations per unit, selector B's band and its fallback | "Starting values, changed only on the real log" | H |
| Shadow unit lift | 1 + 1 / √(1 + m); × 0.1 recent | `model.js` `shadowUnitW` | Both selectors | None named | H |

**Not in the table**: storage and transport limits (`OF_MAX`, `CAP_`, `TOLD`), achievements (`ACH`, `HUNT`), display
(`TRICKY`, `ELO_MIN` 200 for showing the Elo), sheet versions and gates (`HOLD_SHEET` 251, `EXAMS_SHEET` 255,
`SHEET_FLOOR`), and the Colony view's cap of 40 colonies per coral genus that rule L3 names (its place in the code was
not traced). None of them enters a prediction or a choice of question, except the version gates, which switch a rule on.

**Counted** (rows as above, so a row with several values counts once): 114 rows; S 16, E 5 and 1 reused, D? 7 (2 of
them open), H 84, and the `ONE` switches (off).

## 5. Table 2: the player's state and the pooled statistics

### 5.1 Per unit, `P[unit]` (synced; `reefid-sync-<subject>-progress`)

| Field | What it is | Written by | Read by | Replayed from the log |
| --- | --- | --- | --- | --- |
| `ok`, `ko` | Right and wrong answers | `scoreStep` | `drawW`, `levelMove`, Elo K, `shaky`, `lean`, `OPEN.STUCK` | yes |
| `h` | Last 10 results | `scoreStep` (and as the unit given, rule L2) | never-seen bonus (last 5), `level`, old-record bar | yes |
| `streak` | Run of right answers | `scoreStep` | achievements | yes |
| `th`, `lt`, `vr` | Ability, the level at its last step, volatility | `eloStep` | every prediction, `FORMAT`, `TYPED_TRIAL` | yes |
| `dp`, `ds` | Bar's log posterior on the grid; the bar | `domStep` | `barOf`, `genScore`, exams, `RARE`, `VAR_AT`, `SHARE`, typed share | yes |
| `pg` | Former moving average | `pgStep` | records not rebuilt | yes |
| `ps` | Per photo `[shown, right]` | `scoreStep` | memory bucket (`famOf`, `colonyMem`), exam photo choice, seen counts, box qualification | yes |
| `ro` | The unit's last 2 observations shown | `quiz.js` `answer` | `photoSet` hold-back | no (kept from the saved copy) |
| `off`, `conf` | Units offered beside it; units given for it | `scoreStep` | personal confusion (`pairConf`), false alarms, pair coverage, duels | yes |
| `fo`, `fc` | The Find the X part of them | `scoreStep` | false alarms leave them out | yes |
| `ty` | Typed answers on it | `scoreStep` | false-alarm denominator | yes |
| `u` | Scored answers | `scoreStep` | counts | no |
| `at`, `dd`, `dl` | Last answer time; days answered right; last such day | `answeredAt` | recall and stability (comeback) | no (saved copy) |
| `ex` | Exam under way `{k, t, v, at}` | `quiz.js` | `examReady`, `examTyped` | no |
| `mx` | Mastered | `quiz.js` | `shaky`, stability, level | no (kept, dropped by a later miss) |
| `bx` | Species box | `bxStep` | group exam | yes |
| `vl` | Variant groups with no right answer in the log | replay | `varLeft` | yes |
| `pm`, `rv` | Recalculated marks | memory recalculation, replay | migration | — |
| `cor`, `du` | Milestones | `quiz.js` | achievements | no |
| `lv`, `L`, `run` | Legacy records (Easy/Medium/Hard, BKT) | — | `abilityOf` start, deleted at next step | — |

### 5.2 The global level `P['~level']` and device-only state

| Field or store | What it is | Synced | Read by |
| --- | --- | --- | --- |
| `~level` `ok`, `ko`, `th`, `vr` | The global level (Elo, no floor) | yes, replayed | `abilityOf` (start, `levelMove`), `AIM`, the hold's aim |
| `~level` `h` | Last 10 results over every game | yes | `openRight` (no card after a miss) |
| `~level` `rt` | Histogram of answer tenths | yes, replayed | `rtWeight`'s median |
| `~level` `tyk` | Typed questions per rank | yes, replayed | false-alarm denominator |
| `~level` `at` | Last answer time | yes | recall |
| `~level` `ux`, `um` | Ultimate exam state; time passed | yes | `ultState`, `ultPct` |
| Intro map `reefid-sync-<subject>-intro` | Per unit: answers when shown, ready, time, kind, answer clock | yes (merged) | met, ready, `openPace`, `openDue` |
| First-launch record `…-start` | Choice, inferred answer, fallback | yes | `startP` (p) |
| `reefid-hold` (`HOLDS`) | The opening hold's CUSUM | device; rebuilt by the sheet for a signed-in player | `introHold`, `holdEase` |
| `reefid-comeback` (`CB`) | Rust, time, rights in it, floor, answer clock | device | `noOpen`, `comebackOf`, `tally` |
| `lastQs`, `last` | Last 4 units; last unit | memory | `weight`, `nextTarget`, shadow |
| `SEENQ`, `NEXTQ` | Photos of the last 10 questions; the planned queue | memory | `seenAges` |
| `rematch`, `twoAt`, `twoPair` | The Again queue (3); last contrast question | memory | `planPhoto` |
| `DUELRUN`, the Duel tab | Duel tab state | memory | `planDuel` |
| Pulse state `reefid-pulse` | One-tap question pacing | device | `pulseAsk` |

### 5.3 Pooled statistics (sheet `?stats=1`, cached in `reefid-photo-stats`)

| Served | What it holds | Read by |
| --- | --- | --- |
| `photos` | Per photo [difficulty, weighed answers, weighed right, answers, unit rated under, time term, enlargement term, information] | `photoDiff`, `nAnswers` (calibration bonus, width), `ptimeQ` |
| `gd` | Per unit [offset, weighed answers] | `genusDiff` (draw weight, shaky, stability, opening, reach), photo prior, bar's mu |
| `mem`, `memn` | Memory offsets per bucket and their answers | `famOf`, `photoSet` memory factor; read only where the subject says `offsets` (the corals today): the fish and the sea slugs use the prior `MEM.PRIOR` |
| `fmt` | Per format [offset, answers] | `aimOff`, `scoreInputs` df, dt, the hold (`holdE`); the corals only, as `mem`: the fish and the sea slugs use 0 |
| `conf` | Per pair [offered together, mixed up] | `pooledConf`, traps, groups, data look-alikes |
| Player levels `R` | The sheet's player chain [level, answers, information] | admin only (`levelMargin`) |
| `h` (hold) | The hold rebuilt from the log | `holdSync` |
| The replay | Every replayed field of 5.1 and 5.2 | `replayAdopt` (rule D9) |

### 5.4 What the content gives the engine (descriptors)

Per photo: its unit, observation `o`, view (`wide`, `medium`, `macro`; a 2-level coral genus shows wide and close), judged
ease `e` (1 to 5; fish and sea slugs only), the reference look (`refLevel`: ease 4 or 5 with the reference tags), phase
(juvenile, male, female, intermediate) and its variant kind, the 7 judging tags and flags, the mimicry entry, its
source. Per unit: `look`, `decl`, `dl` (declared and data look-alikes), `fam`, IMR growth forms, `cm` (commonness),
`first` (starter core), `imr`, `after` (★ genera), `parent`, `from`, `levels`, `noex`, `exam: 'group'`, `sibs`,
`shareAt`, `juv`, `varAt`, `mim`, `held` (reserve). Per subject: `rank`, `unitRank`, `calib`, `offsets`, `score`,
`start`, the `LEVELS` table (family, genus, species by common name, species by scientific name).

## 6. Table 3: every route, and what decides it

`quiz.js` `planPhoto`, in its order; the first that applies serves the question.

| Order | Route (selection record `r`) | What decides it | Its unit | Its photo and format |
| --- | --- | --- | --- | --- |
| 1 | `again` | A pair queued by a mix-up (`rematchAdd`, 3 at most), `CONTRAST.GAP` (2) answers after it and after the last contrast question, both units ready and in play; then asked with the chance of the best reach of its units (`reachPick`), else it waits | Drawn between the pair by reach | 2 choices, `photoSet(…, 2, 'again')`; in a comeback, recall-adjusted |
| 2 (i) | `open` (first cards) | Fewer than `INTRO.START` (4) units met (`introStart`); not in a visit's floor | One of the cards | Ordinary draw on the card units |
| 2 (ii) | `comeback` | Rust from a break of `SESSION.GAP` or more, 2 or more units answered right (`rustNow`, `comebackOf`) | The surest half, then the most rusted half | Ordinary, photo aimed at θ + ln R; no card, duel, Find the X, typed or exam |
| 2 (iii) | `open` (a card) | No floor, no hold (`introHold`), pace (`openPace`: < 3 cards per 15 answers, each asked), last answer right (`openRight`), a unit may open (`mayOpen`, rank share `shareRoom`, `laterWaits`); then with the chance `openChance` (1 − shaky / 8) | Opened by `openPick` (starter core, IMR, group partners, easy and common first); the question goes on another unit, or on the group's (a level) | — |
| 2 (iv) | `open` (due) | A unit carded in the last 15 answers, ready, not asked yet (`openDue`) | That unit | Ordinary |
| 3 | `draw` | Otherwise: `nextTarget(from)`, from = cards, comeback half, due, met or the whole list; weights `drawW` × reach × 0.1 if in the last 4 (× 0.05 or 1 at the exam), scaled by the rank share | The weighted unit | `photoSet`: observation by targeting × bonuses × memory × hold-backs × floors × caps; format by `FORMAT` (traps, single view) and typed share |
| 4 | `duel` | No card, no comeback, no Again held, the contrast gap, then chance `CONTRAST.P` (0.1); a look-alike pair (`duelPick`: own mix-ups first, then pooled and declared) and its reach | Drawn by reach | 2 choices, `'qduel'` |
| 5 | `findx` | As the duel, chance `FIND.P` (0.05), on a unit with tiles (fish, sea slugs) and 3 more of its class met | The unit drawn in 3 | One name, 4 photos |
| 6 | `exam` | `examReady`: the bar at `DOM.EX`, pair coverage, the confusion group met, `EXAM.gap` answers since the last; not in a comeback or the custom quiz | The unit drawn in 3 (it weighs 1 when ready) | `examSet`: one photo alone, the hardest of a pool (reserve, never shown, …), 3 traps; typed as `examTyped` |
| 7 | (inside 3) typed | `typedP` (bar or trial), never in a comeback, an Again or a duel | — | Typed: no choices, offset `typed` |
| 8 | (inside 3) calibration | 30% (`CAL.RATE`) on a unit held (met, not shaky), and only when the photo target is not shifted: `photoSet`'s `shift` is ln R + the hold's ease − `confTerm`, so a comeback, the hold or a personal mix-up term among the choices turns it off | — | An observation never seen, one view alone |

**Other games and modes** (each reads the same state; none opens a unit, rule L4): `custom` (the custom quiz:
`customDraw` = `weight` over the player's selection, its own choices, no exam); the Duel tab (`planDuel`, record
`duel`); the ultimate exam (`quizUltimate`, record `exam` with `|u`: 150 questions, units by the score's weights, photos
in the band of quantiles); live games (`live.js`, no record; answers count as evidence on locked units, rule L4); the
surprise card (`wink`, counted by no reader).

**Modifiers that move every route's target**: `holdEase` (the hold's excess, lowering the aim's ability in logits),
the comeback's ln R, the start's `lean` (fish and sea slugs), `confTerm` (the player's own mix-ups among the choices),
`PICKD.SINGLE` for a lone view.

## 7. Table 4: what an answer logs

### 7.1 The answer entry (Answers tab; docs/spec/answer.md "The fields")

| Key | Column | What | Replay reads it |
| --- | --- | --- | --- |
| `id` | Id | Attempt id, dedup key | yes |
| `t` | Time | Moment of the answer | yes |
| `g` | Genus shown | The unit asked | yes |
| `a` | Answered | The unit given ('' for "I don't know") | yes |
| `ok` | Right | 1 or 0 | yes |
| `m` | Mode | Game and suffixes: `\|s` custom, `\|d` duel slipped in, `\|f` Find the X, `\|c` comeback, `\|w` gentle restart (old), `\|h` reserve photo, `\|e` typed trial, `\|kN` plausible choices, `\|t` typed, `\|x` exam, `\|u` ultimate | yes |
| `ph` | Photos | Photos seen | yes |
| `ch` | Choices | Units offered | yes |
| `e` | Expected | `scoreAnswer` e (without the format offset) | yes |
| `th` | Ability | The ability before the answer | yes |
| `sc` | Scoring | The scoring record (7.2) | yes |
| `nw` | New photos | Photos new to the unit's record | yes |
| `rt` | Seconds | Answer time | yes |
| `zm` | Enlarged | 1 or 0 | no (the photo time term reads it in the stats) |
| `tz` | UTC offset | Device clock | no |
| `ty`, `tr`, `rj` | Typed, Retyped right, Rejected tries | Typed text and spelling steps | no |
| `s` | Subject | `coral`, `fish`, `seaslug` | no (it selects the rows) |
| `rk` | Rank | The rank asked | no |
| `tn`, `ta`, `sp` | Taxon shown, answered, Species shown | Names | no |
| `pa` | Photo answered | A Find the X's tile tapped | no |
| `cv` | Content version | The content in force | no |
| `cx` | Context | Build `b`, rules version `r`, record format `f`, script `v`, selection record `s` | no |
| `sl` | (in Context `s`) | The selection record (7.3) | no |
| `of` | Offered | Every stimulus with its role (`t`, `d`, `a`, `c`, `r`) and name form | no |

### 7.2 The scoring record `sc` (`core/ability.js` `scoreRec`)

`d` the seen photos' difficulty (with the lone-view term), `f` memory, `c` personal mix-up term, `l` the look-alike test,
`r` recall, `g` the recall of the unit given, `h` a hint revealed after the answer, `m` and `n` the unit offsets of the
units shown and given, `o` the format offset, `t` the typed format's, `s` the slope, `z` a smaller fault's kind, `i` the
photos' time term. Everything a replay needs that the log cannot rebuild.

### 7.3 The selection record (Context `s`; docs/LEARNING.md "Selection in shadow")

`v` policy version, `t` aim, `ta` temporary aim, `r` route, `pp` planned prediction, `pd` prediction as scored, `wa` an
Again's waiting age, `sa` and `sb` the shadow selectors' choices, `fb` selector B's fallback, `pl` the pool's stamp.
Logged only, no reader.

### 7.4 Other logged signals

The Events tab (`Code.gs` `EVK`): `pulse` (the one-tap answers: felt difficulty −1/0/+1 and how the play feels −1/0/+1,
plus shown, "Not now" and no-tap events), `card`, `cmp`, `pages`, `fromhome`, `load`, `photo`, `sync`, `err`. The
Reports tab (player reports with a reason and a suggested unit). No engine rule reads any of them.

## 8. The open engine issues against the parts they touch

The issues listed in REE-395's mandate. The parts are this survey's tables; what each issue asks is from its title and
the plan's table [title], not from its description.

| Issue | What it is about [title] | Parts it touches (this survey) |
| --- | --- | --- |
| REE-374, REE-377 | How the engine chooses each question; selection in shadow | 4.4 the unit draw (`drawW`, `REACH`, hold-back), 4.5 the photo target, 4.6 `SHADOW_*`; Table 3 route 3; 7.3. The unit-first two-stage draw is the part named as legacy in REE-395 |
| REE-26 | A wrong pick against both families (fish path) | 4.1 rule L2 in `scoreStep` (the unit given), `PART`; the false-alarm table; `fo`, `fc` |
| REE-55, REE-393 | Fish confusion, memory and format offsets in the app; offsets fit without hand-set numbers | 4.3 `FMT.N`, `FMT.SD`, `MEM.N`, `MEM.PRIOR`; the subject's `offsets` (the corals only today); 5.3 `fmt`, `mem` |
| REE-101 | Photo memory, the lag table | 4.3 the memory buckets (no lag term today), 4.5 the memory factor, `RECENT`, `ro`; the ×1.42 row |
| REE-245 | The draw before Open Water, a continuous weight by ease | 4.5 `RARE`, `ONE`, `calib.ref`, `early`, the floor and variety lift |
| REE-248 | The per-player reserve | 4.2 `RESERVE`; `examSet`; mode `\|h` |
| REE-362 | Compound game formats | 3 J(q) (one judgement), 4.3 format offsets, `fmtOf`'s keys |
| REE-252, REE-257 | Every photo of an observation; what a duplicate photo is | 3 the observation level (draw only), `colonyMem`, coverage, `shownViews`, `PICKD.SINGLE`, the mean of several photos |
| REE-105 | Photo-level features in the photo difficulty | 4.3 `PDIFF.W`, `CALIB.ease`, `PTIME`; 5.4 descriptors (only ease and time enter today) |
| REE-191 | Pace for fast learners | 4.4 `OPEN`, `INTRO`, `SHARE`; 4.5 `TYPED_TRIAL`, `FORMAT`; `AIM` |
| REE-136, REE-83 | More duels when several genera are shaky; whether the quiz presses one pair too long | 4.5 `CONTRAST`; route 1 and 4; personal confusion `CONF.W` |
| REE-28 | One engine for every subject | Every row marked as per-subject: `calib`, `offsets`, `LEVELS`, `rareOn` (the subject's unit rank), the coral views (`wide`/`medium`/`macro`, 2-level genera), `TREE_SCORE`, `BOX.TZ` |

## 9. What a structural sub-study may want from this inventory

Facts only, each with its row; none is a finding against the code.

- **Places where a rank or subject is named** (the plan's "named rank in disguise"): the `LEVELS` table; `rareOn` (the
  cap holds on the subject's unit rank only); `CALIB` overrides per subject; `SUBJ.offsets` (which subjects read the
  served memory and format offsets); the coral views and 2-level genera; the typed false-alarm count per rank
  (`rankKey`); a fish species' `from`.
- **A number used in two roles**: the memory offset is both the expectation's term and the draw's weight (e^offset);
  `ELO.n` is both the Elo's uncertainty and `drawW`'s certainty and `levelMove`'s share; `LV_AT` names display steps and
  gates the rare cap, the rank share and the variant ramps; `aimOff` with k 4 sets the rust.
- **Three player models**: the app's Elo (θ, level), the bar's posterior (`DOM`), the sheet's player chain
  (`PLAYER0`); they share the answer model's form but not their priors or steps.
- **Rules in the code that bind values**: L1 (time as evidence only, and the recall in a comeback), L2 (the unit given),
  L3 (80%, 30% exploration, single views), L4 (groups of 4, one path), L7 (choices harder gradually), L9 (95%, 85%, 5
  and 2), S1 (one engine, declared exceptions). Pierre's 21:04 answer puts each of them in play for the sub-studies.

## 10. What this survey could not verify

- The values' provenance beyond the code comments, LEARNING.md and the rules: decision records cited as "(not opened)"
  were not read; a value marked "none named" may have a source elsewhere.
- Inline literals outside `model.js` and the functions read: `quiz.js`, `app.js`, `live.js` and `Code.gs` may hold more.
- The current served values of the estimated parameters (the memory offsets, the format offsets): they live in the
  sheet's `?stats=1` reply, not in the repository; the ×1.42 figure is REE-395's.
- That the sheet's copies (`Code.gs`) still match `core/` in every rule listed: the repository's tests check the shared
  ones (`tests/core.test.js`); this survey compared constants only.
- The open PRs #1797 and #1790 (section 2).
