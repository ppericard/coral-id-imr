# ReefID review 14: product strategy, economics and adoption

| | |
|---|---|
| Perspective | 14, product strategy, economics and adoption |
| Mandate | Assess ReefID's proposition, its alternatives and its prospects for adoption and long-term viability |
| Pinned commit | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (2026-11-26 18:22 +0800), local checkout `/home/user/reefid-review-7cbd546` |
| Live site | Only the HTML of <https://ppericard.github.io/coral-id-imr/> was read, with no script run: `last-modified` 2026-11-26 10:23 GMT, `app.js?v=76a0b71c98`. Nothing was played or sent there. |
| Date | 2026-11-26 (Manila) |
| Author | One reviewer (Claude, model Fable 5.2). No helper agents. |
| Not observed | Real players, real usage data, the real administration, the Linear workspace, the Google Drive, `docs/reviews/` (excluded by the brief). No learner, trainer or organisation was interviewed. Four external pages refused the fetch (listed in section 12), so those figures rest on search-result excerpts. |

## 1. Summary

The app is a well-made training tool with one real customer, a very small number of learners, and a build effort far
larger than its audience. The numbers in the repository are: about 15 learners with 20 or more coral answers, 9 on
fish and 2 on sea slugs, against pull-request numbers that went from about #244 to #1619 in the 26 days to
2026-11-26.

The main findings, in the order I would act on them:

1. **The proposition is clear for one job and vague for the others.** "Get a short-stay Research Assistant to reliable
   genus and family identification before they label survey imagery, on a phone, on a slow line" is specific and
   poorly served by alternatives. "A platform for learning biological identification" and "an open edition for
   independent learners" are not yet propositions: they name no user, no competing habit and no reason to switch.
2. **Nothing yet shows that the app improves labelling.** The project measures its own engine in detail, but no
   measurement links play in the app to accuracy on ReefCloud images. That evidence is what a second organisation,
   a funder or AIMS would ask for first, and it is cheap to get at IMR.
3. **Learners are the scarce resource, not features.** The adaptive machinery needs answers to tune itself, and the
   project's own studies keep concluding that there are too few players to tell. More users would improve the product
   more than more engineering would.
4. **Revenue is constrained by the photos.** Between 49% and 87% of the photo records are CC BY-NC, the IMR lecture
   photos are for internal training only, and the code is all rights reserved. A paid product would need a different
   photo base or a model that stays non-commercial. Realistic income is small in every scenario I can construct.
5. **The cheapest route to adoption is one shared public edition with groups, not one fork per organisation.** A fork
   per organisation multiplies upkeep and splits the answer data that rates photo difficulty. The portable core is
   Indo-Pacific coral genera and reef fish families, which transfer across the Coral Triangle.
6. **Several current choices block any organisation other than IMR**: the name and address, a sign-in of a name and a
   4-digit code, a trainer view that needs the owner's GitHub token, personal data in the owner's own Google account,
   and no written agreement with IMR.

I would keep the engine, the curated photo sets, the cue content and the phone-first delivery. I would pause content
depth and new game modes until an outcome study and three outside trial cohorts exist. Section 9 gives the staged plan.

## 2. What I examined and how

- **The app as a newcomer**, on the local copy (port 8114), Chromium with a Pixel 5 profile, scripts in the scratch
  folder `work/14/` (`walk.js`, `tour.js`, `quiz.js`, `admin.js`). I went through the first-visit tour for corals and
  fish, answered eight fish quiz questions, looked at the coral quiz without answering (my script's clicks missed
  there), and opened Progress, Genera, the Coral ID Key, About and the admin demo.
- **The repository** for product decisions: `README.md`, `LICENSE`, `docs/ROADMAP.md`, `docs/STATUS.md`,
  `docs/ANSWERS.md`, `docs/HANDOVER.md`, `docs/SECURITY.md`, `docs/PAGES.md`, `docs/INTEGRATOR.md`, `docs/LEARNING.md`,
  the decision records on the course layer, the organisation's words and the roles, `core/keys.js`, `app.js`,
  `tools/instance.json` and the data files. Two small scripts (`sizes.py`, `counts.py`) counted taxa, photos and
  licences in the data files.
- **External comparison** by web search with public terms only: coral and fish identification training, reef
  monitoring platforms, quiz tools built on iNaturalist, consumer identification apps, evidence on online
  identification training, Creative Commons non-commercial terms and Google Apps Script quotas.

## 3. What the product is today

**Observed.** The first screen is a guided tour of eight steps: choose a subject, say how much you know, where to
switch subject, the two doors (learn and practise, identify), sign in, the four games, progress, help. The tour's
first step appeared 0.5 to 3.3 seconds after navigation on the local copy. The quiz then shows one photo and four
names, with a ten-step progress strip. After a fish answer it names the family, the species on this photo, and
one diagnostic cue (for example "Surgeonfishes: Scalpel on the tail base"). A miss is followed a few questions later
by "Again: Angelfishes or Damselfishes?", a two-choice retry on the confused pair. A newcomer starts with 4 of 40
coral genera or 4 of 65 fish families open. Every photo I met loaded from the Cloudflare R2 host.

The content is large for a tool of this age: 39 coral genera with 1,950 licensed photo records, 67 fish families,
239 genera and 670 species with 25,287 game photo records, and 33 sea slug families, 78 genera and 206 species with
5,088 (counts from `data.json`, `fish.json`, `seaslug.json`, `fish-game.json`, `seaslug-game.json`).

The administration demo shows what a trainer could have: players and sessions, activity over time, groups, a journey
per player, analyses and a photo curation workshop. On the real system this is the owner's alone (`README.md:25`,
"Admin (`admin.html`, Pierre only)"), behind a GitHub token with write access to the repository
(`docs/SECURITY.md:15`).

**My reading.** The quality of the core loop is high. The feedback teaches a feature instead of only marking right
or wrong, the retry on the confused pair is the right move for look-alikes, and the delivery fits the stated field
condition (a line measured at about 86 kbit/s at the field station, `index.html:31`). This is better crafted than
every free alternative I found in section 5. Craft is not the weak point.

## 4. Three audiences, three different products

The brief describes one deployment (IMR), other organisations, and an open edition for independent learners. These
are three different jobs with different buyers.

| | A. IMR Research Assistants | B. Other field organisations and annotation teams | C. Independent learners |
|---|---|---|---|
| Who decides to use it | The trainer (also the owner) | A programme director or science lead | The learner |
| The job | Be ready to label ReefCloud photos and survey video within days of arrival | Train short-stay people to a protocol's label set, and know who is ready | Curiosity, a dive trip, a course, contributing to a citizen-science scheme |
| Why they come back | They must: it is part of the programme | The organisation requires it | Only if the product itself pulls them back |
| What they compare it with | The lecture, the Coral Finder book, a colleague | Their own slides and tests, a paid workshop, doing nothing | Free quizzes, identification apps, books, nothing |
| What ReefID has for them now | Nearly everything | The engine and content, but no trainer access, no own label set, IMR's name on it | A good free trainer for one region, with no habit loop |
| What is missing | Proof that it changes labelling quality | Accounts, privacy terms, a trainer view, their species list, continuity | A reason to return, a neutral identity, discovery |

Two consequences follow.

First, the product's own words still describe audience A only. The page title is "IMR Reef ID", the footer reads "By
Pierre Pericard · for IMR", the subject cards say "The coral genera of the IMR slate" and "as on the IMR survey
videos", and fish feedback carries "IMR: Damselfish". The move of these words into one place has started
(`docs/decisions/2026-11-25-org-course-words.md`), which is the right groundwork.

Second, audience C conflicts with a standing decision. The roadmap declines "A daily-habit / Duolingo-style app
(units, streaks, spaced days, decay)" (`docs/ROADMAP.md:216`). That is sound for audience A, who are obliged to
train for a few weeks. For a voluntary learner, something has to bring them back, and the app currently has
achievements and a leaderboard but no reason tied to time. Whether serious learners return without it is unknown and
needs checking with people. The separate consumer game (Reef Recall) covers the playful end, so the open edition
needs its own definition. The one I would use is purpose: **people who are going to record data**, such as survey
volunteers, image annotators, students on a field course, dive guides and citizen-science contributors. That keeps
it "serious", gives it a reason to exist beside the game, and makes audience C a larger version of audience B.

## 5. Alternatives

| Alternative | What it offers | Cost | Where it is stronger than ReefID | Where ReefID is stronger |
|---|---|---|---|---|
| Lecture, slides and supervised practice (IMR's own baseline) | Expert explanation, questions answered in person | Trainer time | Depth, trust, the field context | Practice volume, repetition on look-alikes, available at any hour |
| Coral Finder book (R. Kelley, BYOGUIDES) | Genus-level visual key, usable underwater | About US$56 to $65 [S1] | The recognised standard in the field; works on a dive | Practice and testing; free; on a phone |
| Coral Finder online workshop | Four live sessions of four hours with the author | AU$685 in a January 2023 report [S2] | Authority, live teaching, a reported pre and post quiz gain (5.9 to 13.3 out of 15, 25 people from 11 countries) [S2] | Price, practice after the course ends, a trainer's view of a cohort |
| NOAA coral species identification training (Pacific Islands) | Free virtual workshops and resources [S3] | Free | Species level, agency standing | Self-paced practice; Coral Triangle focus |
| REEF fish quizzes and study decks | Nine regional online quizzes; Quizlet decks including the Central Indo-Pacific; tests at 80%, 90% and 95% for surveyor levels [S4][S5] | Free | A recognised surveyor ladder with pass marks | No Central Indo-Pacific quiz is listed on REEF's quiz page [S4]; ReefID adapts and teaches cues |
| Reef Check EcoDiver | Five self-paced modules, a US$65 kit, written identification tests for trainers [S6] | Course fees | A certificate tied to a global protocol | Depth of identification practice |
| AGRRA quick quizzes (Caribbean) | 20-question quizzes, no login [S7] | Free | Tied to the AGRRA protocol | Everything else, but for another ocean |
| Quiz tools built on iNaturalist (SpeciesGuessr, iNat Quiz, Taxonia) | Any taxon, any place, generated from observations [S8] | Free | Coverage of all life everywhere at no content cost | Curated and judged photos, cues, look-alike drills. Forum feedback on these tools names repeated species and poor photos [S8] |
| Flashcard decks (Anki, Quizlet) | Spaced repetition on any list | Free, a day or two to build | Nearly free to make and maintain | Photo variety and difficulty, the pair retry, the trainer's view |
| Photo identification apps ("Reef ID: Fish & Coral ID", ReefIQ, Seabook, Fins) | Point a camera, get a name; some add courses [S9] | Free with purchases | Instant answer with no learning | They do not train a person to label to a protocol |
| The annotation platform's own model (ReefCloud, CoralNet) | Automatic labelling after people label a part; ReefCloud coverage reports 80% to 90% accuracy [S10] | Free to users | Removes most of the labelling work | People still seed and check the labels, so their errors are learned by the model |

What this shows:

- **For audience A there is no direct substitute.** Nothing else gives adaptive practice on Indo-Pacific coral genera
  aligned with a survey's label set. The honest low-cost rival is a flashcard deck, which the project has declined
  (`docs/ROADMAP.md:213`). I found no evidence in the repository that the app beats a deck on the outcome that
  matters. It may well do so, but it has not been shown.
- **Paid coral identification training exists and people pay for it.** AU$685 for sixteen hours is a real price
  point. ReefID is a natural practice companion to such a course, and the Coral ID Key already "follows" the book's
  method. The book's publisher is therefore either a partner or a rights holder with an interest. The project has
  already removed the book's photo crops for copyright reasons (`docs/ROADMAP.md:227`).
- **Online quiz training is known to work for identification in other fields.** A randomised trial of a quiz tool
  for birdsong, and an online wasp identification course with 559 participants that came close to face-to-face
  workshops, both support the general approach (last entry of section 12). They do not show that this app works for
  coral genera, which is why stage 1 of section 9 matters.
- **The free generated quizzes set the price for audience C at zero.** ReefID's advantage there is curation, which is
  also its largest cost.
- **Automation is a slow threat and a present argument.** As models label more points, fewer person-hours of
  labelling are needed. But the people who seed and verify the model need to be right, and one study of expert
  annotators found agreement high on coral genera and lower on algal groups, and recommended careful training [S11].
  "Trained annotators give you a better model" is a stronger message than "learn coral genera".

## 6. Evidence of demand so far

All figures below are from the repository. I could not see the real data.

| Fact | Source |
|---|---|
| 15 players with 20 or more coral answers, 3,920 answers | `docs/LEARNING.md:1414` |
| 3,513 fish quiz answers from 9 players (2026-11-06 onward) | `docs/LEARNING.md:824` |
| Sea slugs: 168 answers from 2 players | `docs/LEARNING.md:828` |
| An admin speed measurement names "40 players and 11,083 answers" (I could not tell whether anonymous devices are counted) | `docs/archive/DONE-until-2026-11-04.md:19` |
| Every player up to 2026-11-04 was on Philippine time | `docs/archive/DONE-until-2026-11-04.md:13` |
| A 50-photo calibration set needs "roughly 7 weeks at today's traffic" for the median photo to collect 20 answers | `docs/decisions/2026-11-18-coral-calibration-set.md:35` |
| A learning term "cannot be told from no term" with 12 players; about 24 would be needed | `docs/LEARNING.md:345-355` |
| Pull requests numbered up to #1619 on 2026-11-26 (#244 on 2026-11-01), sheet script at version 236, owner questions numbered up to Q458 | `docs/STATUS.md:18`, `:47`; `docs/archive/DONE-until-2026-11-04.md:185` |
| "About 125 PRs in two days, about 60% of an Ultra quota" | `docs/INTEGRATOR.md:399` |

Three readings.

**The audience is one site.** All recorded use is in the Philippines, and the scale matches one organisation's intake.
There is no sign yet of use by an independent learner or a second organisation. That is expected for a tool that has
not been announced, so it is not evidence against demand. It is an absence of evidence for it.

**The engine is starved of data.** An adaptive trainer improves with answers. The project's own studies repeatedly
find that the sample cannot separate one design from another. More engineering on the engine has low expected return
until the number of learners grows several-fold. The owner's standing remark, recorded in `docs/STATUS.md:44-45`,
points the same way: "no engine change on statistical adjustments alone".

**Breadth has outrun use.** The third subject has two players. Species-level fish and sea slug content, more game
modes and a live classroom mode all exist or are queued, for an audience that has not yet shown what it uses. The
sea slugs do prove something useful, that a new subject can be added to one engine, and that proof is now banked.

## 7. Economics

### Costs

- **Running cost is close to zero**, and stays so at many times today's use: GitHub Pages, a Google Apps Script on a
  consumer account, and 7.5 GB of photos on Cloudflare R2, under the free 10 GB, at US$0.015 per GB-month beyond it
  (`docs/PAGES.md:244`). This is a real strength. If development stopped tomorrow, the app would keep serving IMR for
  the cost of renewing two tokens.
- **Development cost is the owner's attention and AI subscriptions.** I cannot price the subscriptions from the
  repository. The owner's time is the binding constraint: questions to him are numbered up to Q458, about 1,375
  pull requests were opened in 26 days, and a rule protects his evenings (`AGENTS.md:22`, Rule 0). Agents make features cheap to write,
  but each feature still costs owner decisions and adds surface to maintain.
- **Cost per active learner is therefore very high today.** That is normal for a first build. It becomes a problem
  only if the next quarter looks like the last one.

### What limits income

1. **Photo licences.** My count of the `lic` fields: corals 1,459 of 1,950 records are CC BY-NC (75%), fish game
   photos 12,459 of 25,287 (49%), sea slug game photos 4,424 of 5,088 (87%). FishBase photos are CC BY-NC
   (`README.md:110`). The licence defines non-commercial as "not primarily intended for or directed towards
   commercial advantage or monetary compensation", and Creative Commons' own study found that people rate
   cost-recovery and subscription uses as less clearly non-commercial [S12]. Charging learners or organisations for
   an edition built on these photos is at least a grey area. This is not legal advice, and the owner should take some
   before any fee.
2. **IMR material.** The lecture photos are "used for IMR's internal training; their rights are uncertain"
   (`README.md:111`), and most trace to Corals of the World, whose terms allow personal, non-commercial or academic
   use. Today they are served to anyone on a public address. That exposure grows with every step of promotion, so it
   should be closed before the app is announced anywhere. The work to separate them is under way
   (`docs/decisions/2026-11-25-course-layer.md`).
3. **Code terms.** "All rights reserved for now", with no licence granted (`README.md:101`, `LICENSE`). This keeps
   every option open for the owner, which he has said he wants (`docs/ANSWERS.md:1511`). It also means an institution
   cannot rely on the software continuing if he stops, and nobody outside can contribute.

### What income is plausible

These are illustrative sums with assumptions I chose, not forecasts.

| Route | Assumption | Yearly income | Main obstacle |
|---|---|---|---|
| Licence to field organisations | 10 organisations at US$500 to $2,000 | $5,000 to $20,000 | Selling and supporting ten small, poor customers; photo licences |
| Fee per trainee | 500 trainees at US$10 to $20 | $5,000 to $10,000 | Same; needs payments and accounts |
| Companion to a paid course | A share of a course fee, a few hundred learners | A few thousand dollars | Depends on one partner |
| Grant or institutional support | One small conservation-technology grant | One-off, size unknown to me | Needs an outcome study and usually a host institution |
| Consumer subscription | Not assessed: this is Reef Recall's ground | | |

Comparable products point the same way. Larkwire sells bird-sound courses at US$9.99 to $24.99 and says on its own
site that it is still working out its model [S13]. Merlin is free, was started on a research grant, and its team
argued it was worth more free than paid [S14]. Identification learning tends to be funded as a public good or as a
side feature of something else.

**Conclusion on economics.** I see no path to an income that pays for a person. I see three footings that work: a
low-cost personal and institutional tool (today), a grant-funded public good, or a modest side income from services
such as setting up a course for an organisation. The strategy should be chosen for reach and usefulness, and the
owner's wish to keep all rights is compatible with all three.

### Size of the audiences

- **A.** IMR's programme starts monthly and ran from four weeks to three months in public listings [S15]. The
  repository suggests some tens of learners a year.
- **B, annotation teams.** ReefCloud is reported to have more than 2,900 users in 100 countries and territories
  [S10]; CoralNet lists several thousand sources [S16]. Not all label at genus level, and label sets differ by
  region. This is the audience whose job matches the coral subject exactly.
- **B, field organisations.** Volunteer survey programmes commonly train and test identification before surveys: an
  eight-day course in one long-running programme, an exam with an 80% pass mark in another [S17]. I could not count
  such organisations. My guess is some dozens in the Indo-Pacific, each training tens to a few hundred people a year.
- **C.** Large in principle, with low intent and free alternatives.

The total for audiences A and B is thousands of people, not hundreds of thousands. That is enough to matter for reef
monitoring and enough to feed the engine. It is not a market.

## 8. Barriers to adoption beyond IMR

Ordered by how early each one stops a second organisation.

1. **No proof of effect.** Section 9, stage 1.
2. **Identity.** The name is IMR's, the address is a personal GitHub page under a repository called `coral-id-imr`,
   and the owner has set the domain aside as "too complicated for now", with no name found
   (`docs/ANSWERS.md:779`). An App Store app called "Reef ID: Fish & Coral ID" already exists, with courses [S9].
   The name should be checked before any money is spent on it.
3. **The trainer has no seat.** The buyer in audience B is a trainer, and the trainer view needs the owner's
   repository token. The roles work decided on 2026-11-26
   (`docs/decisions/2026-11-26-roles-groups-assignments.md`) is the right investment, and it is the first piece of
   platform work I would keep going.
4. **Accounts and privacy.** Sign-in is a name and a 4-digit code, simple codes are allowed on purpose
   (`docs/ROADMAP.md:228`), and signed-in names appear on public leaderboards unless the player opts out
   (`docs/SECURITY.md:17`). Personal data sits in a spreadsheet in the owner's own Google account, with a weekly copy
   in his private cloud storage (`privacy.html:50`). This suits a pilot among colleagues. A university, or an
   organisation with European volunteers, will ask who the data controller is and will not accept an individual's
   personal account as the answer.
5. **One deployment per organisation is planned as a fork.** A fork "sets the fields in `core/keys.js`" and runs a
   rename tool (`docs/decisions/2026-11-25-org-course-words.md:41`); the sync address is a constant
   (`app.js:3407`); the plan is "one shared sheet now, one per organisation in the medium term"
   (`docs/ANSWERS.md:721`). Each fork needs its own script, sheet and upkeep, and its answers stop improving the
   shared photo ratings. The Apps Script runs as the owner, and Google caps simultaneous executions at 30 per user
   [S18], so one account cannot serve many classes at once.
6. **Region.** Photos and species are chosen for Dauin and the Philippines, and widening is declined for now
   (`docs/ANSWERS.md:1514`, `docs/ROADMAP.md:208`). Coral genera and fish families are shared across the Indo-Pacific, so the two
   beginner levels travel. Species levels do not.
7. **Language.** English only. I found no translation plan in the roadmap or the interface rules. For local staff and
   students in the Philippines, Indonesia or Malaysia this may matter. It needs asking.
8. **Continuity.** One owner, no second person ("not now", `docs/ANSWERS.md:779`), no agreement with IMR (same
   line). The process is unusually well documented, which lowers the risk of loss, but an adopting organisation will
   still see one person.

## 9. Options, and the one I would develop

| Option | What it means | For | Against |
|---|---|---|---|
| 1. IMR's own tool | Finish what IMR's trainers ask for, then maintain | Lowest cost and risk; already delivers | Reach stays at tens of people a year; the engine never gets enough data |
| 2. An edition per organisation, licensed | Forks, each with its own content and store | Fits the owner's stated idea of licensing an edition (`docs/ROADMAP.md:193`) | Upkeep grows with each fork; photo licences; a small, poor market; splits the data |
| 3. One public edition with groups | One neutral site for the portable core; organisations run cohorts inside it; IMR's material stays in IMR's layer | Reach, pooled data, non-commercial footing, one thing to maintain | Needs a real account system and a named data controller; less control per organisation |
| 4. Training layer for annotation platforms | Courses matched to the label sets of ReefCloud or CoralNet, distributed through them | The best-matched audience; one channel reaches thousands | Depends on one partner's goodwill; they may want open source |

**I would develop option 3, with option 4 as its distribution channel and option 1 as the fallback at every gate.**
Option 2 can be added later as a paid service on top (setting up an organisation's own course), without forks.

The reasons: the engine needs pooled answers; the portable content is the same for everyone in the region; a
non-commercial public edition is the footing the photo licences allow; and the "course" idea already in the code (a
label set with its cues and photo selection, `docs/decisions/2026-11-25-course-layer.md`) is the right unit. An
organisation should choose or define a course inside one deployment, and not receive a copy of the application.

### A staged plan with gates

**Stage 1, proof at IMR (one or two cohorts, little or no engineering).**
- Before training, and again after two weeks, each new Research Assistant labels the same fixed set of about 100
  points on images the trainers have already labelled. Record agreement with the trainers at genus level.
- Compare with in-app progress, and if possible with a past cohort trained without the app.
- Ask the trainers what they stopped doing or started doing because of the app. A feedback document for the trainers
  is already waiting to be sent (`docs/STATUS.md`, "Pierre's hands").
- Sign a one-page agreement with IMR: who owns what content, who holds the learners' data, what happens if the owner
  leaves.
- **Gate:** a visible gain in agreement, and trainers who say they would not go back. Without it, stay at option 1
  and reduce the build effort to maintenance.

**Stage 2, pull from outside (one quarter, using what exists).**
- Close the rights exposure first: no IMR lecture photo on the public edition.
- Offer the app as it is to three outside groups, such as a field station, a university field course and a
  ReefCloud user group, each as a cohort group. Groups and group boards already exist.
- Write up stage 1 as a short public note and post it where reef monitoring people read, such as the Coral-List
  mailing list, where the Coral Finder and its workshops are announced [S1][S2].
- **Gate:** at least two of the three groups bring ten or more learners who each pass 200 answers, and ask to
  continue. Without it, the wider audience is not there yet, and platform work would be premature.

**Stage 3, platform (only after stage 2).**
- A neutral name and domain. Trainer seats (the roles work). Accounts an institution can accept, with a named data
  controller. A store that is not one person's spreadsheet.
- A decision on the code's terms. Keeping all rights and publishing the engine under an open licence are compatible,
  because the author can license his own work both ways. The asset worth protecting is the curated data (photo
  judgements, difficulty ratings, cues), not the code.
- An approach to AIMS about listing courses in ReefCloud's learning resources [S19].

### What I would keep, change and pause

**Keep.** The adaptive quiz with cue feedback and pair retries. The curated, judged photo sets with their credits.
Phone-first, slow-line delivery. Free access with no account. The near-zero running cost. The course layer and the
organisation's words in one place. The roles work.

**Change.**
- Measure one outcome outside the app (stage 1) and make it the headline number.
- Give trainers a result they can use: a plain statement per learner, such as "ready on the 34 slate genera", with a
  fixed test behind it. Survey programmes run on pass marks (REEF's 80%, 90% and 95% [S5]). An explicit test is
  already planned after the calibration set (`docs/decisions/2026-11-18-coral-calibration-set.md`).
- Define the open edition by purpose (people who will record data) and name its two base courses: Indo-Pacific hard
  coral genera, and Indo-Pacific reef fish families.
- Plan for one deployment with many groups, and revisit "one sheet per organisation".
- Track three adoption numbers every week: new learners who reach 20 answers, learners active in their fourth week,
  and cohorts with an active trainer.

**Pause until the stage 2 gate.** More sea slug depth. Species-level expansion beyond what IMR's surveys need. New
game modes. Engine refinements that the present sample cannot evaluate. A second edition built as a fork.

## 10. What needs checking with people

| Question | Who to ask or observe | Why it changes a decision |
|---|---|---|
| Does two weeks with the app raise agreement with expert labels? | IMR cohorts, stage 1 | It is the proposition |
| What do IMR's trainers do differently because of it? | IMR trainers | Shows the buyer's value, or its absence |
| Would another organisation use it under IMR's name, or only under a neutral one? | Three outside leads | Sets the urgency of the name |
| Do voluntary learners come back in week two and week four without streaks? | An open cohort, by measurement | Tests the declined habit mechanics for audience C only |
| Is English enough for local staff and students? | Local trainers and students | Translation is costly, so ask before building |
| Would an organisation pay, and for what: the tool, their own course, or a certificate? | Programme directors | Chooses between the income routes of section 7 |
| Would AIMS list or endorse a course? What terms would it need? | ReefCloud team | Opens or closes option 4 |
| Is the Coral ID Key used while labelling? | IMR Research Assistants, and page counts | A job aid used at work may be worth more than another game |

## 11. Uncertainties

- **Usage figures are second-hand.** They come from study notes in the repository, at different dates and with
  different filters. The order of magnitude (tens of learners) is safe. The exact counts are not.
- **I could not verify IMR's cohort sizes or fees.** Public listings are several years old, and one result may
  describe another operator.
- **The count of comparable organisations is my guess.**
- **Licence shares count records that carry a `lic` field.** IMR lecture photos carry none and are additional. The
  shares are of photo records in the data files, which may differ from what the game actually draws.
- **Legal points are a product reviewer's reading**, on non-commercial terms, on the Corals of the World terms and on
  a key that follows a published book. They need a qualified opinion.
- **The automation trend is uncertain in both speed and effect** on the need for trained annotators.
- **I did not test the live site, sign-in, sync or a class of real size.** The 30-execution cap is Google's published
  figure, not a measurement of this system.
- **Income figures in section 7 are illustrative.**

## 12. Sources

External (accessed 2026-11-26). Pages marked † refused a direct fetch (HTTP 403 or 503); for those I relied on the
search engine's excerpt.

- [S1] Coral Finder prices and editions: <https://www.nhbs.com/coral-finder-book>,
  <https://reach.dog/shop/aqua-and-beyond/products/coral-finder-2022>; Coral-List announcements, for example
  <https://coral.aoml.noaa.gov/pipermail/coral-list/2016-October/017499.html>.
- [S2] Reef Builders, "We've been on a coral ID course", 2023-01-27 (AU$685, 16 hours, 25 people from 11 countries,
  quiz 5.9 to 13.3 out of 15): <https://reefbuilders.com/2023/01/27/weve-been-on-a-coral-id-course-heres-why-you-should-too>;
  2026 workshop announcement: <https://reefbuilders.com/2026/02/16/byoguides-announces-new-workshops>.
- [S3] † NOAA Fisheries, Coral Species Identification Training Program:
  <https://www.fisheries.noaa.gov/feature-story/training-program-teaches-how-identify-indo-pacific-corals>.
- [S4] REEF online quizzes (nine regional quizzes, none for the Central Indo-Pacific): <https://www.reef.org/quizzes>;
  Quizlet decks: <https://www.reef.org/quizlet-study-decks>.
- [S5] REEF experience levels and pass marks, from search excerpts of <https://www.reef.org/node/351> and
  <https://www.reef.org/sites/default/files/vfspsurveyorinfosheet.pdf>.
- [S6] Reef Check EcoDiver: <https://reefcheck.org/ecodiver>, <https://reefcheck.org/tropical-program/courses-products>.
- [S7] AGRRA training tools and quizzes: <https://agrra.org/?p=118>, <https://agrra.org/fish-quiz-1>.
- [S8] Quizzes built on iNaturalist: SpeciesGuessr <https://speciesguessr.univ-lyon1.fr/>; iNat Quiz
  <https://forum.inaturalist.org/t/inat-quiz-website-to-train-on-species-identification/76794>; Taxonia
  <https://forum.inaturalist.org/t/taxonia-an-inaturalist-based-taxonomy-quiz/62710>.
- [S9] "Reef ID: Fish & Coral ID" on the App Store: <https://apps.apple.com/us/app/-/id6746783057>; ReefIQ:
  <https://apps.apple.com/us/app/-/id6760043545>.
- [S10] † ReefCloud users and countries: <https://www.apsc.gov.au/node/3168>; accuracy claims:
  <https://www.accenture.com/us-en/case-studies/song/reefcloud-marine-monitoring>,
  <https://ecomagazine.com/in-depth/ai-tool-makes-coral-reef-monitoring-fast-easy-and-collaborative/>.
- [S11] Beijbom et al. 2015, "Towards automated annotation of benthic survey images: variability of human experts and
  operational modes of automation", PLoS ONE: <https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4496057/>.
- [S12] Creative Commons, NonCommercial interpretation: <https://wiki.creativecommons.org/NonCommercial_interpretation>;
  "Defining Noncommercial" study: <https://creativecommons.org/2009/09/14/defining-noncommercial-report-published/>.
- [S13] Larkwire: <https://larkwire.com/company/about>, <https://apps.apple.com/app/id544499991>.
- [S14] Cornell Lab, "The Magic of Merlin": <https://www.birds.cornell.edu/home/the-magic-of-merlin>.
- [S15] IMR's programme, public listings: <https://coral.aoml.noaa.gov/pipermail/coral-list/2019-January/020079.html>;
  † <https://www.conservation-careers.com/job/institute-for-marine-research-imr-dauin-negros-oriental-philippines-1679-research-assistant-coral-triangle-project/>.
- [S16] CoralNet site statistics (undated snapshots): <https://coralnet.ucsd.edu/>.
- [S17] Volunteer training and testing: Mumby et al. 1995 (eight-day training), <https://core.ac.uk/download/357548296.pdf>;
  Darwall and Dulvy 1996, Biological Conservation, doi:10.1016/0006-3207(95)00147-6; a volunteer methods manual with
  an 80% pass mark, <https://epic2-clone.awi.de/37407/1/Unidive_PLEA_methods_manual.pdf>.
- [S18] Google Apps Script quotas (30 simultaneous executions per user, 6 minutes per execution, 90 minutes of
  triggers a day and 20,000 URL fetches a day on consumer accounts): <https://developers.google.com/apps-script/guides/services/quotas>.
- [S19] ReefCloud learning resources: <https://reefcloud.github.io/resources/ReefCloud_Overview.html>.
- Evidence that online quiz training improves identification, from search excerpts: † Quiz-style birdsong training,
  randomised trial, PeerJ 2023, <https://peerj.com/articles/15387>; online wasp identification training, 559
  participants, <https://discovery-pp.ucl.ac.uk/10135774/3/Sumner_Perry%20et%20al%20Resubmitted.pdf>; just-in-time
  training, Citizen Science: Theory and Practice 2020, <https://theoryandpractice.citizenscienceassociation.org/articles/10.5334/cstp.219/>.

Project evidence is cited in the text as `path:line` at the pinned commit. Screenshots, described in words: the
first-visit tour over the coral home page (subject choice with three cards); the coral quiz (one colony photo, the
question "Which genus?", four italic genus names, a ten-step strip, a bottom bar with Learn, Practice, Identify and
Progress); and the admin demo's Players page (17 players, 3,226 answers, a table of recent sessions), all on made-up
or local data. They are in the scratch folder `work/14/shots/`.
