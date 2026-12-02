# Comparison 14: product strategy, economics and adoption

| | |
|---|---|
| Perspective | 14, product strategy, economics and adoption |
| Linear issue | REE-334 |
| Report F4W | <https://docs.google.com/document/d/1ZAecDHnwtQlEVDOKXCDJATc-pUsDHPO6whi8U2eZc6Q/edit> |
| Report Z6G | <https://docs.google.com/document/d/1uZD2tZXG5MvHm6uOjXuMkKduasGo-lzTr9v7-SZ6QuY/edit> (read from its local copy) |
| Commit | `7cbd5460db89b42e5d711f56ca8b098a4241440c` |
| Date | 2026-11-26 |
| Not read or checked | Neither report's external web sources were re-fetched. Prices, user counts and study results they quote (Coral Finder workshop, ReefCloud users, the 2025 kappa study, eBird, H5P, Clavis) are taken as reported. No real usage data and no people were consulted. Linear was searched read-only. Two searches were rate-limited ("can't tell", "professionalise"). |

## 1. What reading them together shows

The two reports reach the same verdict by different routes. **Keep the IMR deployment. Measure whether it changes
identification on unfamiliar material. Do not fund a general platform until outsiders show they will use or maintain
it.** Z6G gets there from numbers: learners, licence shares, quotas and income scenarios. F4W gets there from the task:
what a survey labeller actually has to decide, and who would author and maintain the cases. Their evidence bases barely
overlap; both cite only the repository's own LICENSE and README in common. So the convergence on "evidence of effect
before expansion" counts as two lines of evidence, not one.

They differ on what to expand into and on how to measure effect (§4). Each also holds a discovery the other lacks
(§3): for Z6G, public lecture photos and NC licences; for F4W, the survey task's ends and the missing "can't tell".

## 2. Shared ground

- **The core loop is good and worth keeping.** Z6G §3 praises cue feedback and the confused-pair retry. F4W's walk-through
  singles out the *Pocillopora*–*Stylophora* comparison as the lesson that could "earn repeat use" on its own. Both
  observed it on a local copy, independently. Established for IMR's coral and fish content.
- **No evidence yet links play to better labelling.** Z6G finding 2 and F4W's opening say so in near-identical terms.
  LEARNING.md confirms it: every measure is inside the app's own log. Existing issues: REE-58 and REE-320 (desk
  design only).
- **Rights block an open edition as it stands.** Z6G §7 and F4W ("Two plausible futures") both read LICENSE and README
  lines 99–124 as reserving the code and compiled data. F4W adds that IMR **text** (genus list, tips, lecture notes,
  fish cues) is also "not for reuse", so filtering photos alone would not clear a public edition. The README wording
  supports this.
- **The real buyer is a trainer or editor, not a learner.** Z6G §4 (audience B decides through a programme lead) and F4W
  ("depends on who does the teaching") agree. The two derive different products from this point; see §4a.

## 3. Discoveries in only one report

### Only in Z6G

1. **The audience is tiny and the engine is starved** (§6). I checked the cited lines.
   - `docs/LEARNING.md` reports 15 coral players with 20+ answers (3,920 answers) and 9 fish players (3,513 answers).
   - Sea slugs have 168 answers from 2 players; 165 are one player's, within one hour.
   - An effect would need "about 24 players" to be visible (LEARNING.md, 2026-11-20 measure).
   - The calibration set's median member needs "roughly 7 weeks" to reach 20 answers (decision 2026-11-18,
     Consequences).

   All of these are as cited. Z6G infers that more learners would improve the product more than more engineering
   would. That inference is well supported for the engine. It agrees with Pierre's standing remark in STATUS: "no
   engine change on statistical adjustments alone". F4W has no usage figures at all.
2. **Licence shares** (§7). I re-counted the `lic` fields with my own script and got the same figures. `data.json`
   has 1,459 of 1,950 records under CC BY-NC (75%). `fish-game.json` has 12,459 of 25,287 (49%). `seaslug-game.json`
   has 4,424 of 5,088 (87%). This is reproducible. It makes any fee-charging edition legally doubtful unless the photo
   base is rebuilt. Legal reading still needed (Z6G says so).
3. **IMR lecture photos are publicly served today.** The course-layer decision (2026-11-25, REE-294) moved them in
   tooling only: "`data.json` and `fish.json` byte for byte the same, nothing players see". `data.json` still carries
   the `course` records. One further finding of mine, which neither report notes: the coral calibration set includes
   lecture photos, for example `imrl-p8_g36` for *Acropora* and `imr-p27_i8` for *Galaxea*. Removing lecture photos
   from a public edition would therefore also touch the calibration set and the placement test built on it. Relevant
   issues: REE-294, REE-171, REE-247.
4. **Operational blockers for a second organisation** (§8).
   - The sync address is a single constant (`app.js` `SYNC_URL`, checked).
   - The Apps Script runs as one account. Google publishes a cap of 30 simultaneous executions per user; this is a
     published quota, not a measurement of this system.
   - Personal data sits in Pierre's own spreadsheet, with weekly backups in his private cloud storage (`privacy.html`,
     checked).
   - The trainer view needs his repository token.
   - The name and address are IMR's, and an App Store app named "Reef ID: Fish & Coral ID" already exists.
   - These matter only beyond IMR. Pierre has put several of them on hold: ANSWERS Q343, Q349 and "Not now" (domain,
     accounts, the IMR agreement, a second person). Existing issues: REE-110 (domain), REE-31 (rights), REE-229 and
     REE-292 (continuity).
5. **A pause list and three weekly adoption numbers** (§9). Pause sea slug depth, species expansion, new game modes and
   engine refinements the sample cannot judge. Track learners reaching 20 answers, week-4 retention and cohorts with
   an active trainer. This is concrete and cheap. It also stands in tension with the project's recent pace: the
   checkout holds 104 decision records dated 2026-11-20 to 2026-11-26 (counted by file name). Judging by their
   titles, most concern content depth and game detail.

### Only in F4W

1. **The task the quiz trains is narrower than the survey task.** F4W splits identification into three acts. The
   labeller (a) finds the organism or feature at a point, (b) chooses between plausible taxa and (c) chooses the
   resolution to report under local rules. ReefID trains (b) well. In surveys, the costly error may be (a): a label
   given to the conspicuous neighbour colony when the point fell on rubble. F4W cites ReefCloud's documentation that
   label sets range from 10 to over 120 codes. A genus may be the wrong unit for some projects. Z6G treats "genus
   agreement" as the outcome and misses this. It changes what an outcome test should score.
2. **Uncertainty is not teachable in the app.** I checked `quiz.js`: "**I don't know** shows the answer (it counts as a
   miss)". I found no "can't tell" or referral option. F4W cites a 2025 benthic-imagery study: median kappa after
   calibration was 0.48, and observers differed on whether to label or skip blurred patches. The study used other
   taxa and imagery, so it shows a mechanism, not an effect size for ReefID. The design point stands: rewarding
   certainty on every photo can teach overconfidence on survey images that lack the evidence.
3. **The calibration set is not external validation.** I verified the 50 photos across 40 genera and the stated
   purpose ("for a placement test built on measured difficulties"). Z6G proposes a trainer-facing statement such as
   "ready on the 34 slate genera", "with a fixed test behind it", and points to the planned test after the
   calibration set. F4W's warning applies to that proposal. A placement test on the app's own photo pool can place
   learners, but it cannot certify readiness for survey work. The existing per-learner reserve (`model.js`, exam draws
   reserved photos first) makes a held-out test cheap, but it is still drawn from the same photo sources.
4. **Editorial cost is the real cost of adoption.** The demo shows a large curation workshop. F4W asks whether a
   partner can replace a photo, revise a label and teach without developer rescue. Z6G prices the running cost
   (close to zero) and Pierre's attention. It never prices a partner's maintenance. F4W's break-even formula is a
   usable frame for an institutional buyer: cohorts × learners × verified expert-rework minutes avoided, against
   editorial and support cost.
5. **The cheapest alternatives a course director already holds.** These are an instructor with the production
   annotation tool (FathomNet's lab exercise), H5P cases inside an existing LMS, and portable key formats (Clavis).
   F4W's test: if an outside course uses only the cases and the adaptive player adds nothing measurable, then
   publishing the curriculum is the right form of adoption.

## 4. Disagreements with concrete consequences

### a. What to build if the evidence comes in

- **Z6G (option 3):** one neutral public edition with organisation groups. Pooled answers would feed the photo
  difficulty ratings. AIMS/ReefCloud would be the distribution channel, and forks are rejected.
- **F4W:** treat the authored case as the durable product. Pilot one bounded lesson by an outside editor in a
  deliberately different domain. Invest in a shared player only if instructors repeatedly use the adaptive part.

These lead to different next pilots. Z6G offers the existing app to three coral-adjacent groups, which tests demand.
F4W has an outsider author and maintain content, which tests sustainability.

Neither fits the owner's recorded direction exactly. REE-173 says "each organisation gets its own instance with trainer
pages". Q343 says "one shared sheet now, one per organisation in the medium term". ANSWERS (2026-11-08) records that
Pierre wants to keep all rights and possibly license an IMR edition to IMR. Z6G's argument against per-organisation
instances is sound: split data, more upkeep, one account's quotas. But the argument is engineering, while the choice
is a costly-to-undo product decision that belongs to Pierre.

My reading: the two pilots answer different questions, and both are cheap. If no outsider will maintain content,
pooled data has little value (F4W's risk). If no outsider brings learners, editorial portability is moot (Z6G's
risk). The decision should wait for whichever fails first. What remains open: whether an outside organisation will
maintain a course. The observation that would settle it: a partner replacing a photo and revising a label unaided,
and teaching a second cohort. No report observed anything like that.

### b. How to measure effect

- **Z6G stage 1:** a pre/post test on about 100 points the trainers have already labelled. Score agreement at genus
  level and compare with a past cohort if one exists.
- **F4W:** compare against equal-time conventional practice. Use fresh cases from a withheld survey event, a delayed
  retest and reviewers blind to the condition. Score per-label errors, inappropriate certainty, unnecessary referrals
  and trainer correction minutes.

Z6G's design is cheaper, but a pre/post gain measures the whole induction, lectures included, not the app. A past
cohort differs in season, people and trainers. F4W's design isolates the app, but it is costly for a site with tens
of learners a year. LEARNING.md's own power estimates suggest that a small effect will not separate from noise across
one or two cohorts. Either study should report effect sizes descriptively, not as a pass/fail gate.

REE-320 already holds an equal-time comparison design with an outside flashcard comparator, delayed recognition on
unseen images and trainer minutes. That is F4W's design. Z6G's contribution is to put the test on IMR's own survey
points rather than portrait photos, which also addresses F4W's task point.

Recommended merge: take Z6G's on-task material (IMR survey points from an event withheld from play). Add F4W's controls:
a delay, blind scoring, an equal-time comparator where feasible, and a "can't tell / refer" answer scored against the
trainers' own uncertain points. One note: the ROADMAP declines "Asking for ReefCloud images". The test should use
IMR's own survey images, with Pierre's agreement, not ReefCloud's.

### c. Income

- **Z6G:** "no path to an income that pays for a person". Identification learning is funded as a public good or as a
  side feature, with Larkwire and Merlin as examples.
- **F4W:** gives no estimate, only the break-even frame, and notes that efficiency may be marginal where an attentive
  expert already teaches.

Project evidence that neither report uses: REE-173 records Cornell BirdWise selling classroom licences, with USD 380 for
25 seats a year checked on 2026-11-25. Paid group licences for identification learning therefore exist. This weakens
Z6G's generalisation, not its conclusion for ReefID, because the NC photo base still blocks the commercial route.
Z6G's income table rests on its own assumptions, as it says. REE-285 (market study, Done) owns the question. It stays
open until a programme director says what they would pay for: the tool, their own course, or a certificate.

### d. Habit mechanics for independent learners

Z6G: the ROADMAP's decline of a "daily-habit / Duolingo-style app" is sound for IMR, but it leaves voluntary learners
with no reason to return. F4W: Reef Recall can carry play, and gamification should not be a condition of access to serious learning.
The decline is Pierre's, so it should not be reopened on a hypothesis. The observation that would matter is week-2
and week-4 return of voluntary learners in an open cohort, which nobody has. Open, and only for the open edition.

## 5. Established for IMR, open elsewhere

**Established for IMR:** the craft of the feedback loop, the near-zero running cost, the small learner numbers, the NC
licence shares, lecture photos publicly served, no "can't tell" answer, and the calibration set's purpose and lecture
photos.

**Plausible but not checked with people:** that IMR trainers would value a readiness statement, and that genus
agreement on survey points improves after play.

**Open for other organisations and the open edition:** willingness to pay, whether a partner maintains content,
whether IMR's name deters adopters, whether English suffices (Z6G only), week-4 return without streaks, and whether
label sets map to genus.

**Human behaviour to observe:** what trainers stop doing because of the app; learners' errors on unfamiliar survey
points after a delay, detection errors included; whether learners withhold a label when the evidence is absent; a
partner editing and teaching unaided; and whether the Coral ID Key is used during labelling (Z6G §10).

## 6. What I checked

I re-counted the licences in three data files with a script (they match Z6G). I read `calibration-set.json` (lecture
photos found), `quiz.js` on "I don't know", the README rights section, the course-layer decision, and the cited lines
of LEARNING.md, the calibration decision, ANSWERS (Q343, Q349, "Not now", the 2026-11-08 rights quote), STATUS,
`privacy.html`, SECURITY.md, the ROADMAP declines and the `app.js` sync constant. In Linear I read REE-320 and REE-173
and listed related issues.

## For the synthesis

1. **Measure transfer before any expansion.** Score unfamiliar IMR survey points from an event withheld from play,
   with a delayed, blind retest and an equal-time comparator where feasible. Report effect sizes descriptively.
   - The gap: established. The design: plausible.
   - IMR first, then any outside claim.
   - REE-320, REE-58.
2. **Teach and score uncertainty.** Add a "can't tell / refer" answer, scored against the trainers' uncertain points.
   The calibration set is not proof of readiness.
   - The gap: established (code checked). The benefit: plausible.
   - Holds widely.
   - REE-58, or a new issue.
3. **Close the rights exposure before any announcement.** Lecture photos are still served publicly and sit in the
   calibration set. IMR text needs the same decision. 49–87% of game photos are NC, so no fees on this photo base
   without legal advice.
   - Established.
   - Holds beyond IMR.
   - REE-294, REE-171, REE-247.
4. **Choose the next outside pilot by its question.** Z6G's pilot tests whether outside groups bring learners. F4W's
   tests whether an outside editor maintains a course. Shared platform versus per-organisation instances stays
   Pierre's call.
   - Open.
   - Beyond IMR.
   - REE-173, REE-174, REE-283, REE-285.
5. **Match effort to the audience.** About 15 coral learners cannot evaluate engine changes. Pause depth work the
   sample cannot judge, and track three weekly adoption numbers.
   - Established for IMR.
   - REE-287, REE-292.
