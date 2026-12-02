# ReefID review 13: independent learners and organisational practice

- **Perspective:** 13, independent learners and organisational practice. Mandate: how ReefID fits the circumstances of
  people learning independently and of organisations using it in their own ways.
- **Pinned commit:** `7cbd5460db89b42e5d711f56ca8b098a4241440c` (local checkout, served on port 8113). All `path:line`
  references are at this commit.
- **Live build observed:** none. I did not open the live site; everything was observed on the local copy.
- **Date:** 2026-11-26 (Manila evening).
- **Author:** one reviewer (Claude, model Fable 5.2). No helper agents.
- **Not observed or accessed:** real players, real administration, the sheet, Linear (so the issues REE-31, REE-37,
  REE-173 and REE-174, which carry the roles, instances and licensing plans, were not read), Google Drive,
  `docs/reviews/`. No person was watched learning; every statement about how people behave is an inference to check.
- **One access incident to disclose:** my first scripted load of the local copy let the app make its own three read-only
  requests to the sheet script (`?stats=1`, `?board=1`, `?achs=1`). I did not read the replies, and I blocked the
  script's hosts in every later run. Nothing was written. The brief describes the local copy as sending nothing; it does
  read (see 4.1, last point).

## 1. Short answer

ReefID is, at this commit, IMR's training tool that the public may also use. That is an honest description in its own
words ("for IMR's Research Assistants … and for anyone learning reef identification", `LICENSE:12-13`,
`README.md:3-4`), and the project has started to prepare both of the other audiences: the tour speaks to someone
"learning on your own" (`sync.js:2105`), the fish start question names "a diver or a guide"
(`core/subjects.js:470-472`), and three recent decision records move IMR's content and words into an instance layer.

Three things do not yet fit the two audiences in my mandate:

1. **An independent learner is a guest inside IMR's training record.** Their answers are logged in IMR's sheet from the
   first tap, they are asked for a first name and initial, their name goes on a public board by default, and the
   product's words, goals and shortcuts are IMR's course. None of this is hidden, but none of it was designed for them.
2. **An organisation other than IMR cannot run its own practice today, and the planned route (a fork per organisation)
   is expensive for both sides.** Every privileged action still needs the owner's GitHub token
   (`docs/spec/sync.md:927`), rights exist only at `instance:imr` (`docs/spec/sync.md:917`), and the deployment's
   addresses are constants in the code.
3. **Neither audience gets a statement of competence they can use.** The app measures learning continuously and
   carefully, but it does not issue anything an organisation can adopt as its rule for "ready to label" or a learner can
   show.

I would keep the engine, the no-account entry and the instance-layer work. I would change the order of what is built
for other organisations: a curriculum, a roster and a pass rule as data on the hosted app first; forks only where an
organisation must hold its own data. Section 6 develops this. The evidence does not tell me whether real demand from a
second organisation or from independent learners exists; the documentation reports 9 to 15 real players in the
analyses (`docs/LEARNING.md:1329`, `:1406`), so every recommendation here is ahead of the data.

## 2. What I did

- Read the README, LICENSE, privacy notice, SECURITY, HANDOVER, the answers ledger and decision records on instances,
  roles and groups, and the sync, admin and data specifications where they touch accounts, groups and rights.
- Ran the local copy in a Pixel 7 emulation (Chromium, Playwright), as a first-time anonymous visitor: the full 8-step
  tour; 40 coral answers as "new to corals" at a scripted 70% accuracy; 36 coral answers as "I know corals well" at 95%;
  30 fish answers as "new" at 65%; then Progress, Achievements, Leaderboard, About. Scripted answers are not a person:
  they show what the app says and counts, not what a learner feels.
- Opened `admin.html?demo` (Players: Activity, List, Groups; Analyses) at desktop width.
- Searched public literature and comparable programmes (section 5). I read abstracts and programme pages, not full
  papers; where I rely on a snippet I say so.

Scripts, logs and screenshots are in the scratch folder
`/tmp/claude-0/-home-user-coral-id-imr/2051dcd0-6436-56fa-ab62-79a52c20cbd3/scratchpad/work/13/`.

## 3. Observations: the independent learner

By independent learner I mean someone with no trainer and no cohort: a diver preparing a trip, a dive guide, a student,
or a staff member of another organisation trying the app alone.

### 3.1 Entry: welcoming, but in IMR's vocabulary

- The first screen works without an account and the tour's first question is useful: pick a subject, then say how well
  you know it. For corals the middle option is "I had the IMR coral course" and the expert option "At IMR or elsewhere"
  (`core/subjects.js:317`). The app's name on every page is "IMR Reef ID"; the home footer says "By Pierre Pericard ·
  for IMR".
- The subject descriptions define the content by IMR's work: "The coral genera of the IMR slate, as on ReefCloud
  photos", "The reef fish families, as on the IMR survey videos" (tour step 1, observed). A visitor is not told in plain
  words what region and taxonomic level this is: Indo-Pacific coral genera recorded at Dauin, with photos from the
  Philippines. The About page says who it was made for, not whom the content suits.
- The expert's shortcut is worded as course attendance. With "I know corals well", the first cards offer "**Had the IMR
  coral lecture?** Skip the cards and play with all 40 genera" (`quiz.js:2873`); My progress repeats it
  (`progress.js:282`). An outside expert has not had the lecture and may not recognise the offer as theirs. In my run
  at 95% right, without taking it, the app had opened 8 of 40 genera after 36 answers and shown 9 cards.
- The measured start is slow on the headline number. After 40 answers at 70% right as a beginner: "Progress 1%", 6 of 40
  genera open, one achievement, a "Review first" list of four genera. After 30 fish answers at 65%: 0%, 6 of 65
  families. The project's own guardrails look at 300 to 3,000 answers (`docs/LEARNING.md:2034-2042`), so the whole
  course is thousands of answers. For a trainee with a trainer and a deadline that is a course; for someone alone it is
  a first session that ends at 1%. Whether that discourages is a question for people, not for me (section 7).

### 3.2 Identity: light, with two side effects

- Name plus 4-digit code, no e-mail, is a good fit for a low-commitment visitor and keeps personal data minimal
  (`docs/SECURITY.md`, "No personal data beyond a chosen name"). Self-service deletion exists and is explained.
- Side effect one: the form's placeholder and hint ask for "First name + initial" (observed, tour step 5), which is
  IMR's roster convention. A signed-in player's name, progress and level then appear on a board anyone can fetch,
  unless they switch it off (`docs/SECURITY.md`, Leaderboard row; `progress.js:1374`). For a trainee this was a choice
  made with the owner; for a member of the public, a real-looking name on a public board by default is a different
  proposition. A nickname is allowed, but it is the second suggestion.
- Side effect two: there is no recovery. The code is the only key; a forgotten code is handled by "your trainer"
  (`sync.js:2052`, `:2302`). An independent learner has no trainer; in practice the owner is everyone's help desk.

### 3.3 Data: logged from the first tap, said later

- A device that never signs in sends each answer to IMR's sheet about 3 seconds after it, under a random id
  (`sync.js:1466-1478`, `docs/SECURITY.md` caps). The privacy notice says so plainly. But the notice is reached from
  the "?" help (`app.js:4099-4100`); the tour does not mention it, and the settings line reads "Not signed in: your
  progress stays on this device" (`sync.js:2093`), which is true of progress and easy to read as "nothing leaves".
- The stated purposes are IMR's: "to let IMR's trainers follow the training" (`privacy.html`, Why). The notice names
  the people who see the data as "Pierre Pericard and the app's administrators at IMR", stores it in a spreadsheet
  "owned by Pierre Pericard", gives no retention period for answers without an account, and does not mention age.
  For an internal training tool this is proportionate. For a product offered to "anyone", a learner in the EU or a
  minor raises questions the notice does not answer: who the controller is (a person or IMR), on what basis anonymous
  behavioural logs are kept, for how long. I am not a lawyer; I flag it as a question for someone qualified, with the
  texts to check: [GDPR Art. 13](https://gdpr-info.eu/art-13-gdpr/) and the Philippine
  [Data Privacy Act (RA 10173)](https://privacy.gov.ph/data-privacy-act/).

### 3.4 Self-direction: strong engine, few handles

What a learner without a trainer needs, from the self-regulated learning literature, is help with planning, monitoring
and persistence: time management, metacognition and effort regulation are the strategies that correlate with achievement
online [15]. Drop-off is the norm in open self-paced learning: a median completion of 12.6% across MOOCs [16], and about
half of registrants never start [17].

- **What fits already.** The quiz chooses what to do next, so no planning skill is required. Time never erodes progress
  and a break is met with a "comeback" (`docs/LEARNING.md:550-570`), which suits irregular learners far better than
  streaks (declined, `docs/ROADMAP.md:216`, and I would not reopen it). The custom quiz lets a learner pick units. My
  progress shows tricky pairs and a review list: real monitoring information.
- **What is missing.** There is one goal, 100% of IMR's slate, set by someone else. The learner cannot choose a smaller
  aim ("the fish families I will see next month", "the ten commonest genera"), see an honest estimate of the effort
  left, or finish something. There is no offline preparation: the service worker keeps only photos already viewed
  (`README.md`, Offline), which matters on a boat or at a field station. And there is nowhere to go afterwards: an IMR
  trainee graduates to labelling; an independent learner's skill has no stated use.

### 3.5 Rights

The public app shows IMR lecture photos whose rights are "uncertain" and "serve IMR's internal training" (About page,
observed; `README.md` Content and rights). The course-layer decision already makes an edition without them possible
(`docs/decisions/2026-11-25-course-layer.md`, Consequences). An open edition should be that edition.

## 4. Observations: organisations

### 4.1 Deployment: an instance is a fork

- The model in the documents is one instance per organisation, made by forking: "A fork's edition sets the fields in
  `core/keys.js` and runs `python3 tools/sync_core.py --fix`" (`docs/decisions/2026-11-25-org-course-words.md`,
  Consequences); "one shared sheet now, one per organisation in the medium term" (`docs/ANSWERS.md:721`).
  `tools/instance.json` holds the organisation, its centre and its content layer.
- What standing up an instance takes today (`docs/HANDOVER.md:15-37`): a GitHub repository with Pages and Actions, a
  fine-grained GitHub token for whoever administers, a Google Sheet with an Apps Script web app deployed by hand, an R2
  bucket with secrets, and edits to constants. Most reef monitoring NGOs and field stations do not have a person for
  this; the owner or his agents would do it and then maintain each fork.
- The licence does not allow it yet: "No licence is granted… You may not copy, modify, host" (`LICENSE:4-8`). The
  roadmap lists "The app as a generic product licensed to organisations" as long term (`docs/ROADMAP.md:193`).
- The deployment's addresses are constants, not instance settings: the sheet script (`app.js:3407`), the photo host
  (`core/photos.js:181`, `sw.js:23`), the repository (`admin.js:11`). The guard that keeps a copy from writing to the
  sheet is the hostname being local (`app.js:3414-3415`). A copy served from any other address without editing
  `SYNC_URL` would send its players' answers to IMR's sheet. For a fork-based model that default should fail closed.

### 4.2 Roles and daily practice: decided, mostly not built

- The design work is serious: roles, groups and assignments scoped to the instance or a list of subjects, with a
  handover rule so no instance is left without an admin (`docs/decisions/2026-11-26-roles-groups-assignments.md`).
- At this commit, a trainer's only in-app capacity is hosting a live game; the admin token is "the only caller today"
  for everything else (`docs/spec/sync.md:927`), and the `cohorts` right has no page behind it (no cohort view in
  `app.js`; `tools/sync/Code.gs:1756`). The admin demo shows what one owner sees: activity, a per-player list with
  answers, per cent right, progress per subject, sessions. It is rich and it is single-seat.
- So an organisation's own way of working (a coordinator who enrols volunteers, a trainer who looks at their cohort on
  Monday, a manager who decides who may survey) has no seat yet. This matters more than it may seem: the training
  transfer literature finds that what happens around training (peer and supervisor support, feedback and coaching,
  the chance to use the skill) explains much of whether training is used and kept [1][2][3][4]. A trainer's cohort view
  is the product's link to that; I would build it before further owner-side analyses.
- The admin demo itself is an asset for organisations: a prospective partner can see the back-office on made-up data
  without an account.

### 4.3 Protocol fit: what is taught, and at what resolution

- Organisations differ first in their label list. ReefCloud itself publishes tiered benthic label sets, from broad
  groups (tier 1) to genus-level labels for common corals (tier 3) [13]. Reef Check trains a short list of indicator
  fish, invertebrates and substrate categories chosen per region [12]. REEF's levels are per region [11]. IMR's choice
  (34 survey genera plus a few, fish families from one presentation) is one point in that space.
- The engine is ready for this in principle: units at any rank, one engine for three subjects, circles and look-alike
  pairs "per-instance content, set by the organisation's content editor" (`docs/ANSWERS.md:806`). What remains in code
  is listed honestly: "the slate as data the core reads", the fish tree in the layer
  (`docs/decisions/2026-11-25-course-layer.md`, Consequences).
- Not covered by the unit model: an organisation that labels growth forms or functional groups rather than taxa, and
  one that needs its own label codes shown beside names. I could not check how IMR's ReefCloud label set maps to the
  app's genera.

### 4.4 Readiness: learning is measured, qualification is not offered

- Comparable programmes make qualification explicit, simple and regional. REEF: level 2 needs a 20 to 25 question quiz
  at 80% and 2 surveys; level 3 a 100-question test at 80% and 25 surveys; levels 4 and 5, 90% and 95% with 35 and 50
  surveys; data are split into novice and expert by level [11]. Reef Check certifies per category (substrate,
  invertebrates, fish) by a test, per region [12]. AIMS's benthic photo procedure has sections on initial and annual
  observer training [18] (I could not open the document; thresholds unverified).
- ReefID has the ingredients: a per-unit mastery exam, a per-player reserve of exam photos (`docs/ANSWERS.md:961`), a
  calibration set being measured for a placement test (`calibration-set.json`), and five named levels. But the levels
  are a continuous, adaptive estimate; nothing says "this person passed this fixed test at this mark on this date",
  and an organisation cannot set the mark. The level names (Open Water, Advanced, Divemaster, Instructor) are also the
  names of real diving certifications, which an organisation issuing a qualification would want to avoid confusing.
- Research on observers supports both halves: training measurably improves volunteers' identification [6][7], and
  bias remains for some taxa even after thorough training, so calibration has to be documented and repeated [8][5].

### 4.5 Custody and continuity

All players' data sit in a spreadsheet in the owner's personal Drive with backups in his personal cloud storage
(`privacy.html`; `docs/HANDOVER.md:47`). The store has hard ceilings the documents already watch (10 million cells,
script run quotas: `docs/SECURITY.md`; `docs/spec/sync.md:907`). An organisation adopting the tool for its staff will
ask who holds the records, how to export them (I found no export in the admin specifications), and what happens if the
owner is unavailable. The handover documents are unusually good; they hand over to another agent, not to an
organisation.

## 5. External comparators, briefly

| Comparator | What it does for the independent learner | What it does for the organisation |
|---|---|---|
| REEF Volunteer Fish Survey Project [11] | A ladder with a destination: pass a quiz, submit surveys, become a contributor whose data count | Pass marks per level and region; data tagged novice or expert [9] |
| Reef Check EcoDiver [12] | A certification per category, per region | Only people who passed a category record it (third-party description; official pass mark not found) |
| eBird Photo + Sound Quiz [14] | The learner sets the scope: a region and a date, 20 questions | Learners rate each photo: practice feeds the media library |
| ReefCloud label sets [13] | — | The organisation chooses its resolution (tier 1 to tier 3) |

Two patterns recur: the learner chooses a bounded scope, and competence is turned into a named, dated status that opens
a role.

## 6. What I would change, and an alternative framing

The present framing is: one IMR instance, open to the public; later, more instances by fork; independent learners use
whichever instance they find. I would reframe it as **one engine, three relationships**: a learner alone, a member of an
organisation's programme, and the organisation itself. Each needs a small, explicit home.

**A. A home for the independent learner (words and defaults first; small).**
1. At first launch, ask "Training with an organisation, or learning on your own?" and let the answer set the words: no
   "saved for your trainer", a nickname suggested first, the board off until chosen (or a public board apart from
   IMR's cohorts), and one line at first play that answers are logged without a name to rate photos, with the link.
2. Say the scope on the first screen and in About: region, level of naming, where the photos come from.
3. Word the expert shortcut by knowledge ("Already know most of these? Open them all"), and bring the planned placement
   test to this path first: outside experts are the people it serves best.
4. Let the learner choose a goal smaller than the slate, show what is left in answers or sessions, and mark it done.
   This is goal-setting, not the streak mechanics the owner declined.
5. Give the skill a use: a dated summary the learner can keep, and a pointer to where genus-level identifications are
   needed (the app's photos come from iNaturalist observers; the same community needs identifiers).
6. Make the open edition the one without the IMR lecture layer.

**B. For organisations: a programme as data before an instance as a fork.**
An organisation's "own way" reduces to four things: a curriculum (which units, in which order, with which names and
cues), a roster (who is in which cohort, who trains whom), a pass rule (which test at which mark opens which task), and
custody (who holds and can export the records). The first three can be data on the hosted app; only the fourth needs a
separate deployment. Building them as data first costs less than maintaining forks, and it is the same work a fork
would need anyway. Concretely, in this order:
1. The trainer's cohort view (the decided roles design, step 2), because supervision is where transfer happens [2][3].
2. A fixed-form assessment per subject drawn from held-out photos, with a mark and validity period the organisation
   sets, recorded with its date. Keep the adaptive levels for learning; do not present them as qualifications.
3. The curriculum read from data (the slate, the fish tree), finishing the layer work already listed.
4. One instance settings file holding every address, and no sheet traffic when it is absent.
5. An export of a cohort's records for the organisation.
Then, when an organisation needs custody, a fork is a deployment of settings, not of edits.

**C. Do not build B speculatively.** With about a dozen real players and no second organisation in the documents I
could read, generic multi-organisation machinery risks being designed against imagined needs. I would look for one
design partner whose practice differs from IMR's on at least two of the four axes (for example a volunteer programme
with a short indicator list and a pass mark) and let its needs order the list above. Items 1, 2 and 4 are worth doing
for IMR alone.

**What I would keep as it is:** play without an account; name and code with no e-mail; self-service deletion; no decay
and the comeback; the custom quiz; the instance layer and the `ORG` words; the admin demo; per-photo credits; the
written rights and audit design.

## 7. To check with people

- Do first-time visitors with no trainer understand who the app is for and what region it covers? Do they read "IMR"
  as "not for me"?
- After a first session ending at 0 to 1%, do independent learners return? The answer log can show return rates for
  devices that never sign in, against signed-in trainees; with so few players it will be weak evidence for a while.
- Do outside experts find "Open all genera" under its lecture wording?
- Do people give a real name or a nickname, and do they know their name is on a public board?
- What would a second organisation's coordinator need on day one? A structured interview with two or three (a Reef
  Check coordinator, a dive-shop training lead, a university course lead) would test section 6B's four axes.
- Does IMR itself want a pass rule before an RA labels in ReefCloud, and what mark would the trainers set?
- Would IMR's trainers use a cohort view weekly, and what would they do with it?

## 8. Uncertainties and limits

- I observed software and documents, not people. The claims about discouragement, naming behaviour and trainers' habits
  are hypotheses.
- I did not read Linear, so designs for roles step 2, instances and licensing may already answer parts of 4.1 to 4.4.
- The legal points in 3.3 are questions, not conclusions.
- The comparators' figures come from programme pages and search summaries; Reef Check's pass mark and the AIMS
  thresholds are unverified. The papers were read as abstracts.
- My scripted accuracy rates were arbitrary; the progress figures show orders of magnitude only.
- The local copy differs from production in that it never signs in; I did not see the signed-in experience, group
  boards or live mode.

## 9. Sources

Project evidence is cited inline as `path:line`. External sources:

1. Blume, Ford, Baldwin & Huang (2010). [Transfer of Training: A Meta-Analytic Review](https://consensus.app/papers/details/w:3026b864-af86-4ccc-9b5d-39b085a8307c/?utm_source=claude_desktop). Journal of Management.
2. Hughes et al. (2019). [The Role of Work Environment in Training Sustainment: A Meta-Analysis](https://consensus.app/papers/details/w:675a2164-fcdf-408e-851d-7319c5c0d72e/?utm_source=claude_desktop). Human Factors.
3. Reinhold, Gegenfurtner & Lewalter (2018). [Social support and motivation to transfer as predictors of training transfer](https://consensus.app/papers/details/w:6404e226-8d85-4009-952a-f49f1f7d7206/?utm_source=claude_desktop). Int. J. Training and Development.
4. Grossman & Salas (2011). [The transfer of training: what really matters](https://consensus.app/papers/details/w:7e72637d-67f5-4ffd-a21d-050e7b2f15c0/?utm_source=claude_desktop). Int. J. Training and Development.
5. Dimitriadis et al. (2026). [Assessing the limits: citizen science data accuracy in underwater monitoring](https://consensus.app/papers/details/w:deab1b89-e476-471f-9b54-8cde7dcfb766/?utm_source=claude_desktop). Biodiversity and Conservation.
6. Darwall & Dulvy (1996). [An evaluation of the suitability of non-specialist volunteer researchers for coral reef fish surveys. Mafia Island, Tanzania](https://consensus.app/papers/details/w:134dbb0b-8f86-4a55-b658-ea909c359e66/?utm_source=claude_desktop). Biological Conservation.
7. Figuerola-Ferrando et al. (2023). [Marine Citizen Science and the Conservation of Mediterranean Corals: The Relevance of Training, Expert Validation, and Robust Sampling Protocols](https://consensus.app/papers/details/w:6e674c88-700b-4580-8c93-487ecc584824/?utm_source=claude_desktop). Environmental Management.
8. Thompson & Mapstone (1997). [Observer effects and training in underwater visual surveys of reef fishes](https://consensus.app/papers/details/w:d6480904-8154-4a9b-8525-2223bf61a78a/?utm_source=claude_desktop). Marine Ecology Progress Series.
9. Pattengill-Semmens & Semmens (1998). [An Analysis of Fish Survey Data Generated by Nonexpert Volunteers in the Flower Garden Banks National Marine Sanctuary](https://consensus.app/papers/details/w:6adc81c8-c4f4-457e-a608-4ae58c13d2ab/?utm_source=claude_desktop). Gulf of Mexico Science.
10. Meschini et al. (2021). [Reliability of Data Collected by Volunteers: A Nine-Year Citizen Science Study in the Red Sea](https://consensus.app/papers/details/w:5ca41953-a314-45ff-b099-64d16a2f2b83/?utm_source=claude_desktop). Frontiers in Ecology and Evolution. (Background; not cited above.)
11. REEF, [Experience levels](https://www.reef.org/REEFs-experience-levels) (page read 2026-11-26).
12. Reef Check, [EcoDiver](https://reefcheck.org/ecodiver) and [courses](https://www.reefcheck.org/tropical-program/courses-products/); a third-party course page gives a 90% pass mark that I could not confirm on Reef Check's own pages.
13. ReefCloud, [basic label set, tier 1](https://reefcloud.github.io/resources/pdfs/2025_Benthic_Taxonomy_Basic_labelset_tier1_compressed.pdf) and [advanced label set, tier 3](https://reefcloud.github.io/resources/pdfs/2025_Benthic_Taxonomy_Advance_labelset_tier3_compressed.pdf) (titles and search summaries; PDFs not read in full).
14. eBird, [Photo + Sound Quiz](https://ebird.org/quiz).
15. Broadbent & Poon (2015). [Self-regulated learning strategies & academic achievement in online higher education learning environments: a systematic review](https://dro.deakin.edu.au/articles/journal_contribution/Self-regulated_learning_strategies_academic_achievement_in_online_higher_education_learning_environments_a_systematic_review/20907691). The Internet and Higher Education 27 (finding taken from secondary summaries).
16. Jordan (2015). [Massive open online course completion rates revisited](https://www.irrodl.org/index.php/irrodl/article/download/2112/3340). IRRODL 16(3).
17. Reich & Ruipérez-Valiente (2019). [The MOOC pivot](https://webs.um.es/jruiperez/papers/journals/2019_Science_MOOCPivot_postprint.pdf). Science 363.
18. Jonker, Bray, Johns & Osborne (2020). [AIMS Long-term Monitoring Program SOP 10, edition 2](https://www.aims.gov.au/sites/default/files/2020-11/AIMS_LTMP_SOP10v2_Benthic-surveys-photography_2020_DOI.pdf) (server returned an error; table of contents seen in search results only).

Papers 1 to 10 were found through Consensus, whose results carried this notice, repeated as the tool asks: "Upgrade to
Consensus Pro to include more data like study design and key takeaways for every result.:
https://consensus.app/pricing/?utm_source=claude_desktop"
