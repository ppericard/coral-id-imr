# The per-player reserve from the species up, never at the game's expense: design note, round 2 (REE-248)

**Status: design only (docs).** Nothing is built. Written on `origin/main` at `1b21aa5f`, 2026-12-04 (Manila,
morning), for Linear REE-248. It replaces the quota of the first round,
[2026-11-23-reserve-from-species-up.md](2026-11-23-reserve-from-species-up.md) (#1492), whose share (10%) and minimum
(10 observations) were hand-set numbers. The figures are read-only measures on the committed data files, through the
app's own `reserveOf` ([tools/studies/ree248/](../../tools/studies/ree248/README.md)). No sheet, no player data.

**Labels** (rule W11): **[measured]** counted by that script at `1b21aa5f`; **[read]** read in the code, a rule, a
decision or Linear; **[computed]** arithmetic on measured figures; **[inferred]** a reading that no measure checked;
**[guess]** a judgement.

## 1. Answer first

- **The reserve becomes an order, not a cut.** A species' reserved observations stay out of practice only while
  practice has another never-shown observation of that species in the view it draws. Once it has none, practice takes
  them back like any photo. So the reserve never makes practice repeat a photo, by construction [read: section 4.3].
- **Its size comes from the exams' structure, with no constant of its own.** Per species: 2 for each of its species
  units with a box (right on two different days), plus its part of the 5 questions (`EXAM.n`) of each unit exam above
  it, dealt in turn over the unit's species. `RESERVE = {target: 15, keep: 8, floor: 30}` goes.
- **Grouped upward and shared among the exams.** A unit's pool is the union of its species' reserves, as today
  (`reserveSplit`). The exam's draw order is unchanged: reserved and never shown, then never shown, then the least
  seen, the hardest within each.
- **What it changes, measured:** every exam unit of every subject gets a pool (today 25 of 302 fish units, 37 of 111 sea
  slug units and 25 of 39 coral genera have none). The reserved observations are a larger share (fish 16.3%, sea slugs
  19.0%, corals 16.6%, against 10.0%, 13.5% and 10.2% today), but none is withheld from a player whose practice needs
  it [measured, section 5].
- **Its one cost:** while practice still has other new photos of a species, it chooses among fewer of them, a median
  of 18-23% of a species' eligible observations set aside [measured]. The set aside is a random draw (the player's
  hash), so the photos left keep the same spread of difficulty in expectation [inferred].
- **Build:** two PRs. The take-back first (the `model.js` lane), then the size (the `core/tree.js` lane). That order
  matters: the size alone, as a cut, would withhold more than today. No rules version, no gate; the core change carries
  a sheet changes file.
- **For Pierre:** one question (section 9), because his post-2026-11-23 details could not be recovered (REE-307).

## 2. What Pierre asked, and the scope of his words

- **2026-11-23 19:23 Manila** (he wrote first, after hours; [read], docs/ANSWERS.md and the REE-248 description): «la
  réserve elle doit être définie à l'unité la plus petite, donc là en l'occurrence l'espèce, pour celles qui peuvent se
  le permettre, et qu'ensuite progressivement on regroupe ces réserves petites au niveau au-dessus … il faut répartir
  cette réserve entre les différents examens»; «la réserve, elle n'est pas prioritaire … Elle ne doit pas venir
  impacter le reste du jeu. Donc, c'est seulement si elle est possible … Sinon, au moment des examens, on pioche dans
  la réserve ou dans les photos les moins vues. Mais et les plus difficiles techniquement.» On the sea slugs' 14.5%
  reserved: «ça me paraît beaucoup».
- **2026-11-26 13:44-13:48** [read, REE-248 comments]: he had decided «les détails d'implémentations» after 2026-11-23,
  and his 2026-11-18/19 words do not decide the build («Non, ça c'était avant. Les décisions ont été retravaillées
  après le 23»). Those later details were not found (REE-307, closed 2026-12-01: the sessions of 2026-11-23 to 11-26
  are not reachable from this account). The integrator's call on REE-307: the work goes on from what is recorded, and
  a gap goes to Pierre as a fresh question when the work reaches it. This note is that point (section 9).
- **No hand-set threshold.** Pierre, 2026-12-04 06:16 Manila, on REE-26's option B: «C'est quoi ces seuils arbitraires
  en dur?????? Pas du tout l'esprit de l'app. On cherche justement à s'en débarasser» [read, REE-393]. His words were
  about another option; the integrator's brief applies them here. They agree with his wider words of 2026-11-24 13:50:
  «Comme partout on veut un moteur dynamique et adaptatif, qui s'adapte au joueur et à la base de donnée» [read,
  ANSWERS]. So every number below comes from the exams' structure or from the photo pool.
- **Still in force** [read]: per player, every subject (2026-11-18, decision record
  [2026-11-19-per-player-reserve.md](../decisions/2026-11-19-per-player-reserve.md)); never his own photos nor the
  reference photos (Q385); the photos it may take read their qualities, never their route or source (rule P1); the
  corals keep a reserve, its measured cost accepted, and only a cost of another kind goes back to him (Q420).

## 3. What exists today

**The code** [read: `core/tree.js`, `model.js`, `core/replay.js`]:

- `reserveOf` fills each unit with an exam (not `noex`), the units with the most observations first, up to 15
  observations, never leaving a species under 8 nor a unit under 30 observations in practice. The species units
  (`noex`, `exam: 'group'`) are not in that list; they hold whatever their family's or genus's fill took from their
  species.
- `reserveSplit` moves the reserved observations out of every unit's views and game lists into `g.held`; only the exam
  reads them (`examPics`, `examSet`). An exam answer on one is logged `|h`.
- `examSet` asks the hardest photo of the first pool that has one: reserved and never shown, then never shown, then the
  least seen of those never answered right, then the least seen. Never shown is by observation, on any unit (rule L3).
- The species' box (REE-27 step 1) ticks on right answers on two different days, each either an exam question or an
  ordinary question on a photo never shown, at Advanced (`BOX.AT`) or above. The group exam's questions go through
  `examSet` (REE-27 step 2).

**The measure** [measured; 5 synthetic ids, the sizes are the same for every id]:

| Subject | Species | Observations (median per species) | Reserved | Species with none | Exam units with none | Units short of one exam (5) | Worst species, share out of practice |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fish | 660 | 25,164 (36) | 2,524 (10.0%) | 91 | 25 of 302 | 60 | 41.2% |
| Sea slugs | 271 | 5,088 (20) | 689 (13.5%) | 63 | 37 of 111 | 37 | 40.0% |
| Corals | 39 genera | 1,140 (28) | 116 (10.2%) | 25 | 25 of 39 | 29 | 32.6% |

The sizes come from three hand-set numbers, and the floor of 30 per unit decides most of it: a unit of 30
observations or fewer reserves nothing. The sea slugs' share fell from 14.5% (2026-11-23) to 13.5% as their pool grew
[computed from the round-1 note and this measure].

## 4. The design

### 4.1 The members of a species, from the exams' structure

The smallest unit is the species for the fish and the sea slugs; a coral genus is its own smallest unit, as
`reserveOf` already keys a photo with no species by its unit. A species' **members** are its first eligible
observations in the player's `resHash` order, as today. Their number is what the exams above the species will ask of
it in one pass:

- **2 for each species unit with a box** on that species: its two right answers on two different days. A fish species
  has two such units, one per tree (common names and scientific names), so 4 [measured: 659 of 660 fish species have
  two boxes, every sea slug species unit one].
- **Its part of each unit exam above it**: each family's and genus's (a coral genus's) `EXAM.n` questions, 5, dealt in
  turn over the unit's species, the species with the most eligible observations first.
- **At most its eligible observations.** A species with fewer simply has all of them as members.

Every number here is the structure's: `EXAM.n` (`core.js` `MX_EXAM.n`, rule L9) and the box's two days (Q395 (g) B).
The dealing order is a deterministic tie-break, the same as today's fill order.

**One pass, not several.** Pierre's 2026-11-18 words asked for enough to retake the exam several times «si et
seulement si on a assez de photos par ailleurs». Those words are superseded for the build (2026-11-26), and the
structure gives no number of retakes. A retake falls back on never shown, then least seen photos, as his 2026-11-23
words say. How many exam questions a pass really takes is a value the real log can give (section 7, reading 3; rule
L11: until then, the structure's minimum, labelled a starting value).

### 4.2 Grouped upward, shared among the exams

A unit's pool is the union of its species' members: `reserveSplit` already holds a reserved observation on every unit
that has it. Each exam draws on its pool with `examSet`; the first exam a player meets takes what it asks, the hardest
first, and a later exam takes what is left. «Répartir cette réserve entre les différents examens» is met by the size
itself: each exam's part is counted in its species' members. The round-1 note measured separate shares per exam: they
shrink every exam's pool to a median of 1 or 2 once the species exams exist, and need a mark on each held copy
[read, round-1 note §3.3]. Not proposed.

### 4.3 Never at the game's expense: practice takes them back

Today a reserved observation never comes back to practice, even when practice has nothing new left to show: in a thin
species the player then meets repeats sooner. The change:

- In the photo quiz's practice draw (`model.js` `photoSet`), for each species of the unit drawn and the view drawn: if
  that species has no eligible never-shown observation left outside its members, its members join the draw like any
  photo. Never shown reads as the exam reads it: by observation, on any unit (`shownAll`, rule L3).
- So the reserve takes a photo from a player only while that player's practice has another new photo of that species to
  show instead. «Seulement si elle est possible» is decided per player, per species and per view, by the player's own
  play, with no threshold.
- A member taken back is practice: its answer is not logged `|h` (the practice copy has no `ho` mark). `|h` keeps
  today's meaning, which is membership, not freshness: an answer whose photo is one of the player's members, logged by
  `quiz.js` from the held copy's `ho` mark [read]. Even today an exam answer can carry `|h` on a member already shown:
  `examSet`'s third and fourth pools (the least seen) draw from the held copies too, so a member answered wrong at an
  earlier exam can be asked again [read, `model.js` `examSet`]. With the take-back this also happens to a member
  practice took back, once an exam has no never-shown photo left. So `|h` alone is not a clean held-out answer: the
  analysis that needs one (REE-58, section 7 reading 2) keeps only the `|h` answers whose observation appears in none of
  that player's earlier answers in the log. The tag's meaning, and so the log's format, stay as they are [read: Codex on
  #1790].
- The other formats that read the views (Memory, the multi-photo formats, the cards and sheets) keep reading the views,
  unchanged. The take-back is for the photo quiz's practice draw, the one that prefers photos the player has not seen
  (`colonyMem`, "Photo memory"); extending it to another format is the build's call.

The cost that remains: while practice still has other new photos of a species, it explores among fewer of them. The
members are a random draw by the player's hash, so the new photos left keep the same spread of difficulty in
expectation [inferred]; the narrowing matters only where few new photos are left, and there the members come back.

### 4.4 The exam's draw order

Unchanged [read, `model.js` `examSet`]: the hardest photo (`photoDiff`, with the judged ease as its prior) of the first
pool that has one: the player's members never shown to them, then any observation never shown to them, then the least
seen of those never answered right, then the least seen. This is Pierre's «on pioche dans la réserve ou dans les photos
les moins vues. Mais et les plus difficiles». Reading «les plus difficiles techniquement» as `photoDiff` is an inference
[inferred]. Once practice has taken the members back, the exam's second and third pools serve it, as his words say.

### 4.5 What stays out of the reserve

Unchanged (`resOut`, `resCards`) [read]: Pierre's own photos (Q385, rule P1's exception), photos of reference level
(`refLevel`, by their judged qualities, never their source: rule P1), and photos on a card (a unit's cover and ★ pick,
its featured photos). They leave 85.3% of the fish observations eligible, 82.8% of the sea slugs' and 78.2% of the
corals' [measured].

### 4.6 One rule for every subject; the sheet rules

- **Rule S1:** one rule. The subjects differ only through their structure: the corals have no species units, so no
  boxes; the sea slugs have one tree, so one box per species unit. No declared exception, nothing for
  `tests/subjects_parity.test.js`.
- **Rule D5: no rules version.** No replay reads the reserve: the box's replay reads "never shown" from the answer log
  (`core/replay.js` `bxQualifies`), whatever the reserve was. Which photos practice draws is not replayed.
- **Rule D4: no gate.** The sheet never computes a reserve.
- **Rule D3:** the size changes `core/tree.js`, which `Code.gs` embeds, so that PR carries a changes file and takes its
  version at merge. The take-back is in `model.js` only, which the sheet does not embed.
- **Rules D8, D9:** `genusDiff` and the variant tables read the views and the held lists together, as today, so they
  stay the sheet's.

## 5. Measured: today against the size from the structure

Read-only on `1b21aa5f`; `node tools/studies/ree248/reserve.js --detail`. **A** is the proposal (boxes and unit
exams). **A'** counts the unit exams only, leaving the boxes to never shown and least seen photos. "Units short of the
pass": a unit whose pool is smaller than its own exam plus the boxes of its species. "Set aside" is a species'
members over its eligible observations: under the take-back, the share of practice's new photos it explores last.
"Practice keeps" counts a species' observations outside its members (its ineligible ones included), the new photos
practice has before any take-back.

| Subject | Rule | Members | Species with none | Exam units with none | Units short of one exam / of the pass | Per species, median / max | Set aside, median | Practice keeps, median / min |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fish | Today (a cut) | 2,524 (10.0%) | 91 | 25 | 60 / 175 | 3 / 15 | 8.8% | 32 / 1 |
| Fish | **A** | 4,109 (16.3%) | 3 | 0 | 2 / 6 | 6 / 14 | 18.2% | 30 / 1 |
| Fish | A' | 1,507 (6.0%) | 157 | 0 | 2 / 266 | 2 / 10 | 5.3% | 34 / 1 |
| Sea slugs | Today (a cut) | 689 (13.5%) | 63 | 37 | 37 / 46 | 2 / 8 | 15.8% | 17 / 1 |
| Sea slugs | **A** | 967 (19.0%) | 6 | 0 | 0 / 0 | 3 / 12 | 21.1% | 16 / 0 |
| Sea slugs | A' | 555 (10.9%) | 47 | 0 | 0 / 69 | 2 / 10 | 11.1% | 18 / 0 |
| Corals | Today (a cut) | 116 (10.2%) | 25 | 25 | 29 / 29 | 0 / 15 | 0% | 28 / 8 |
| Corals | **A** (= A') | 189 (16.6%) | 0 | 0 | 2 / 2 | 5 / 5 | 22.7% | 23 / 6 |

[measured] The thin cases under A:

- **Fish**: 3 species have no eligible observation (Green-headed wrasse, Bluespot cardinalfish, Bloch's bigeye); 11
  have every eligible observation as members (1 to 6 each). Two genera cannot fill one exam (*Wetmorella* and
  *Amblycirrhitus*, 4 each); four more fall short of the whole pass by 1 to 4 (*Pomacentrus*, *Halichoeres*,
  *Ostorhinchus*, *Thunnus*).
- **Sea slugs**: 2 have no eligible observation, 13 have every eligible observation as members (1 to 3 each); every
  unit can fill its exam and its boxes.
- **Corals**: *Anacropora* (8 colonies, 2 eligible) and *Astrea* (9, 2 eligible) have both their eligible colonies as
  members and cannot fill one exam.

**What the table says** [computed, inferred where marked]:

- A gives every exam unit of every subject a pool, and nearly every species members, where today 91 fish species
  (14%) and 63 sea slug species (23%) have no reserved photo for their boxes to ask.
- Under A, the members are a larger share than today's reserve. As a cut, that would withhold more than today, and the
  sea slugs' 19.0% more than the 14.5% Pierre found «beaucoup». With the take-back it withholds nothing a player's
  practice needs: the share only says which new photos practice explores last.
- A' sets aside less (fish 5.3%, sea slugs 11.1% of the eligible) but leaves 157 fish and 47 sea slug species with no
  member, so their boxes' exam questions rely on never shown, then least seen photos. For the corals A and A' are the
  same (no boxes).
- Practice keeps a median of 30 new fish observations per species, 16 sea slug and 23 coral ones before any take-back.
  Whether players reach that before their exams is what the real log can tell (section 7, reading 1).

## 6. What the reserve needs from the photo pool, per subject

| Need | Corals | Fish | Sea slugs |
| --- | --- | --- | --- |
| A specimen key on every photo (`o`), so a member's sibling photo is not in practice | **Missing on 116 IMR lecture files**, keyed by file name; 8 of today's reserve per id, 2 near-duplicate pairs crossing (REE-319 [read]). The specimen key, or a grouping by slide, is REE-319's decision | Every file has `o`; 425 are FishBase pages, not specimens (REE-319 [read]) | Every file has an iNaturalist `o` (REE-319 [read]) |
| Eligible observations at least the members, plus what practice reaches | 2 genera short (*Anacropora*, *Astrea*): supply, REE-272 [read] | 3 species with none, 11 at their members | 2 with none, 13 at their members |
| A difficulty for "the hardest" | Players' ratings; the judged ease grid of REE-386 is to come [read] | Players' ratings, the judged ease as prior | The same as the fish |
| The eligibility marks (own, `refLevel`, the cards) | Present [read] | Present | Present |
| Views | Three views: the take-back reads the view drawn | One | One |

Nothing in this design asks for a new data field. The corals' specimen key is the one gap that changes what the reserve
guarantees, and REE-319 owns it.

## 7. The real-log reading that would judge it (rule L12)

A replay of the real log cannot judge this change: it changes which photos are drawn, and a replay asks the logged
questions (rule L12, "where a replay cannot judge a change"). Four readings judge it instead. Each is read-only on the
sheet's Answers tab (player id, time, unit, photos, the `|x` and `|h` marks, subject; no names), players as the unit,
inference per player. Reading 1 and 2 can be read today as a baseline; all four again after the build.

1. **Practice's reach** (does the reserve get spent before its exam?): per player and species, the number of distinct
   observations shown in practice before the first exam question on that species (or by the end of the log), against
   the species' "practice keeps" under A. The share of player-species pairs where practice would have taken the members
   back before the exam. Expected direction: small for the fish, larger for the sea slugs [guess].
2. **What the exam asks** (is the exam honest?): per exam answer, whether its photo was a member never shown (`|h`, its
   observation in none of that player's earlier answers: `|h` marks membership, not freshness, section 4.3),
   any other never-shown photo, or one already shown; per subject and per kind of exam (unit exam, group exam). Today's baseline,
   then after: more `|h` and fewer repeats for the corals and the sea slugs, whose units mostly have no pool today
   [inferred].
3. **How many exam questions a pass takes** (the value of section 4.1): per player and exam, the exam questions asked
   until the pass, a miss's restart included; per box, the exam answers until it ticks. Their mean against the one-pass
   size. If passes take markedly more, the members become the log's mean instead of the structure's minimum: a value
   the data gives (rule L11, "Value").
4. **Practice's repeats** (the guardrail, the game's expense): per player and species, the share of practice answers on
   an observation already shown, before and after. By construction it should not rise; the reading checks it.

**Its gate**: the default of rule L11, about 1,500 answers from at least 5 players with at least 100 each, counted from
the take-back's merge, per subject; the integrator proposes it in a Data issue opened with PR 1. Where a subject does
not reach it (the sea slugs have 2 players today [read, REE-27 comment of 2026-12-04]), the reading says what it rests
on.

## 8. Other designs, and why not

- **B, a cut at A's size**: members never come back. It withholds more than today in every subject (fish 16.3%, sea
  slugs 19.0%, corals 16.6%) and makes thin species repeat sooner: against «Elle ne doit pas venir impacter le reste du
  jeu».
- **The round-1 quota** (10% of each species, none under 10): two hand-set numbers.
- **A cut sized from the players' reach**, read on the log (reading 1): members = a species' eligible observations
  minus what practice reaches. It needs a statistic of the players' reach (a median, a quantile) and costs the players
  slower than that statistic. The take-back does the same per player, with no statistic.
- **No reserve (Z)**: the exam takes never shown, then least seen photos. It loses the guarantee of a fresh photo for a
  player whose practice has shown most of a species, and the random held-out sample (`|h`) the transfer analysis reads
  (REE-58): a never-shown photo at the exam is one the draw passed over, not a random one [inferred].
- **Several retakes in the size**: no number from the structure; reading 3 gives it from the log.
- **Sizing only by the trees a player has on** (a fish player who never opens the scientific names needs no boxes
  there): a refinement for later, the integrator's call, easy to correct; under the take-back an unused member costs
  only the narrowing.

## 9. What needs Pierre

Asked through the integrator, under Rule 0.

**The reserve as an order rather than a cut** (REE-248). Context: his 2026-11-23 words; the details he gave after
that date could not be recovered (REE-307). Not costly to undo: the reserve is recomputed at every build and nothing
stored depends on it.

- **A (recommended)**: the members are what the exams ask in one pass, species boxes included; practice takes them back
  as soon as it has no other new photo of the species. Members: fish 16.3% of the observations, sea slugs 19.0%,
  corals 16.6%, none withheld from a player whose practice needs it. Every exam unit has a pool.
- **A'**: the same without the boxes: 6.0%, 10.9% and 16.6%; 157 fish and 47 sea slug species have no member, so their
  boxes rely on never shown, then least seen photos.
- **B**: a cut at A's size, never given back: more withheld than today.
- **Z**: no reserve: the exam takes never shown, then least seen photos.

Recommended A: it follows his words point by point (the species first, grouped upward, every exam's part counted,
never at the game's expense, the fallback he named) and adds no number. PR 1 (the take-back) improves today's reserve
under any answer but B and Z, so it does not wait; PR 2 (the size) is built on his answer.

The integrator's calls, easy to correct, recorded in the PRs: the dealing order of a unit exam's 5 questions, the hash
order kept, `|h` kept for the exam alone with its meaning (membership) unchanged, the other formats left on the views, the exclusions kept.

## 10. Build plan, by lane (rule W27)

Today's lanes [read, open PRs at 12:00 Manila]: `model.js` is held by #1789 (REE-377) and #1781 (REE-27, the sea slug
switch); `core/tree.js` is free.

1. **The take-back** (engine M; the `model.js` lane, after #1789 and #1781). `model.js`: the practice draw takes a
   species' held photos of the view drawn when it has no other eligible never-shown observation there (`drawPhotos`
   computes the held photos' values too; `photoSet` adds them under that condition, without their `ho` mark, so no
   `|h` in practice). `tools/ratedworld.js` and `tools/learnsim.js` follow where they draw. Tests: a unit test per
   subject (one never-shown non-member left: the members stay out; none left: they come back; an exam answer on a
   member still `|h`, a practice answer not). Checks (rule L11): regression, the draw smoke (rule W14) and the answer
   cost; the same seed gives the same questions on main and the branch until a species' non-members run out. Its
   mechanics question, "does the reserve ever force a repeat?", is answered by the unit test. No rules version, no
   gate, no changes file. Docs: [spec/reserve.md](../spec/reserve.md), LEARNING.md "The reserve in the game", a
   decision record. Opens the Data issue of section 7. Comparable to #1513, #1521, #1581, #1591, #1707: median 1.7 h
   (range 1.6 h-1.8 h).
2. **The size from the structure** (engine M; the `core/tree.js` lane, after PR 1, on Pierre's answer). `core/tree.js`:
   `RESERVE` goes; `reserveOf` sizes each species' members as section 4.1, the species units' boxes included (A) or not
   (A'); `reserveSplit`, `heldOf`, `resOut`, `resCards`, `resHash` unchanged. `core.js` and `Code.gs` regenerated
   (`python3 tools/sync_core.py --fix`, `python3 tools/sync_gs.py --fix`), a changes file `tools/sync/changes/<branch>.md`
   (rule D3). Tests: `tests/reserve.test.js` (each species' members, the dealing order, at most its eligible, a photo
   added moving only its species and its units' deal, the corals' genus at 5); the other tests that read the reserve
   (`tests/phasepath.test.js`, `tests/fishcovers.test.js`, `tests/curplay.test.js`) brought to the new size. Checks (rule L11): regression; no simulation decides the size (a value from the
   structure). Docs as PR 1, and the decision record with Pierre's answer. Comparable to #1513, #1521, #1581, #1591,
   #1707: median 1.7 h (range 1.6 h-1.8 h).
3. **The reading of section 7** at its gate: no code, the Data issue.

Not in these lanes: the corals' specimen key (REE-319) and the thin coral genera's supply (REE-272).
