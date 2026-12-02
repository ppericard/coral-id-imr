# Comparison 13: independent learners and organisational practice

- **Perspective:** 13, independent learners and organisational practice. Mandate: "Evaluate how ReefID fits the
  circumstances of people learning independently and of organisations using it in their own ways."
- **Linear issue:** REE-333
- **Reports:** N7J ([Google Doc](https://docs.google.com/document/d/1JdxA7RnrF8KUlackpWxjA4czg27LHH8Vx993wLNhuNs/edit));
  V4N ([Google Doc](https://docs.google.com/document/d/1E25CkO-huVLwFvfVQY-lqLmvkDcFgDkA4VepPRJdHGs/edit), read from
  the local copy given in my brief)
- **Commit:** `7cbd5460db89b42e5d711f56ca8b098a4241440c` (checked in `/home/user/reefid-review-7cbd546`, whose HEAD is
  that commit)
- **Date:** 2026-11-26
- **Not read or not checked:** I did not run the app; every check below is a reading of the code and documents at the
  commit. I did not open the external sources either report cites (the Zamboanguita survey report, the ReefCloud
  documentation, REEF and Reef Check pages, the papers). For Linear I read issue titles and states only, not
  descriptions or comments. No earlier project review was used.

## 1. What the two reports say together

Both reports reach the same diagnosis by different routes: ReefID is today IMR's course, open to the public, and
neither an independent learner nor a second organisation has a home in it yet. They agree that the open edition must
be the one without IMR's lecture photos, that the onboarding words are IMR's, that offline use only covers photos
already seen, that the privacy and leaderboard defaults were set for trainees, and that nothing should be built for
other organisations before one real partner shows what it needs (V4N §6C; N7J "Organisational pilot").

They differ on the next step. V4N reads the gap as missing **product structure** (a curriculum, a roster, a pass rule
and data custody, built as data on the hosted app) and would start with a trainer's cohort view and a fixed-form
assessment. N7J reads it as a missing **task fit**: a learner cannot follow the question that brought them, and an
organisation cannot say which answer its own work requires. It would start with two cheap trials, a direct-link
experiment and one exercise written by a partner, and defer administrative machinery until a teacher shows the need.

Read together, they stop each other from going wrong. V4N's structure is what an organisation would eventually
adopt, but its pass rule would certify the wrong task unless N7J's transfer question is answered first. N7J's pilots
are cheap, but they leave out several concrete defects V4N found in code, some of which matter for IMR today.

## 2. Discoveries in only one report, and what I checked

### From N7J

**A shared link is lost on a first visit (established in code).** N7J opened `#identify/key` with empty storage and
ended on Home. I checked the mechanism. `tourFirst` (`tour.js:558-569`) starts the tour on any first visit, whatever
the address, and the tour's first steps (`pick`, `ask`, `doors`, `signin`) all have `h: ''`, so `nav('')` moves to
Home (`tour.js:128-134`). `close(null, true)` on Skip goes nowhere (`tour.js:487-514`), and no code keeps the address
the visitor arrived with. Every link a trainer, a colleague or a forum post sends to a newcomer therefore lands on
Home. This affects IMR too: a trainer who sends a new RA a link to the Key or a sheet gets the same result. The nearest
issue is REE-236 ("The Key as a reference tool: what a player who never plays uses").

**Custom practice and duels only draw from units already opened (established, and a decided rule).** N7J found the
custom quiz empty right after onboarding. `viewCustom` reads `unlocked()` ("picking opens none", `quiz.js:3483-3484`).
N7J calls this "coherent sequencing for a course", but neither report says that it is a standing rule: L4, "One
progression path for every game" (`docs/LEARNING.md:497-503`), confirmed by Pierre on 2026-11-18 when he decided that
live answers on units not yet opened "count without unlocking"
(`docs/decisions/2026-11-19-live-locked-units.md`). N7J's proposal ("let the learner try a named pair as practice even
when those taxa have yet to open") therefore changes a rule and needs Pierre's agreement. The live-mode exception is
the precedent that makes it possible: answers on closed units count and open nothing. A "practice this pair" link could
follow that pattern.

**Organisations differ in the answer they require, not only in the list they teach (plausible; source not opened by
me).** The *Kadlo* example, a local name that covers the angelfish family and several species, shows that one
response can be right at one rank and too vague at another. I confirmed the two ReefID records N7J cites:
`Centropyge bicolor` with the English name "Bicolor angelfish" (`fish.json:451`), and Soapfishes with
`"imrWith":"Groupers"` (`fish.json:107`), a precedent for keeping "what is in the photo" apart from "the group the
course teaches". V4N's version of this axis is resolution (ReefCloud tiers 1 to 3, growth forms). N7J's point goes
further: a task should declare which answer it accepts (family, a two-species distinction, a survey code), and a
coarse correct answer should be told apart from a wrong one. No issue covers accepted answer levels per exercise.

**The quiz task is not the annotation task (established as a description; its consequences are open).** ReefCloud asks
an annotator to label what lies under a point, with the project's label set, organisms and substrate included. ReefID
asks which genus a clear, curated colony shows, among four choices, and removes photos whose subject is unclear
(`core/subjects.js:205-208`, the `x` flag "Unclear… out of play"). Excluding those photos is right for first
recognition. It also means that no score in the app measures readiness to annotate. This is the most important
discovery in N7J, because it bears directly on V4N's pass rule (§3b).

**Live mode is already an organisational tool.** N7J lists what Live supplies: shared stimuli, a timer, a choice among
sets. V4N describes a trainer's only in-app role as "hosting a live game" but does not treat it as a seat to build on.
REE-152 ("Game mode: Trainer's set") is the nearest issue.

A minor point: N7J's demo Groups view reported "needs sheet version 179, simulating 131". The demo answers by default as
the oldest supported script (`admin-demo.js:18-20`; `GROUPADM_SHEET = 179`, `admin.js:11262`). A partner shown the demo,
which V4N praises, would not see the groups design.

### From V4N

**A copy served from another address writes to IMR's sheet (established in code).** `SYNC_URL` is a constant
(`app.js:3407`). The only guard is `LOCAL`: localhost, `file:` or `navigator.webdriver` (`app.js:3414-3415`).
`docs/HANDOVER.md:34` makes editing `SYNC_URL` a manual step. A fork published on its own Pages address that skips
that step sends its players' anonymous answers to IMR's sheet, which accepts anyone (`docs/SECURITY.md:16`), and so
skews IMR's photo ratings. The fork-per-organisation model (`docs/decisions/2026-11-25-org-course-words.md`) makes
this an expected path, not a hostile one. V4N's remedy is one settings file and no sheet traffic when it is missing.
It is small and protects IMR's own data. V4N also disclosed that the read requests are not gated: I confirmed
`?board=1`, `?achs=1` and `?stats=1` use a plain `fetch(SYNC_URL…)` (`progress.js:576`, `:1267`; `sync.js:106`, `:139`),
so a local copy, or a test without mocks, reads the real sheet, including the board's names. Rule D1 says tests never
reach the real sheet. This belongs to the integrator and perspective 06 (REE-326).

**The settings line says progress stays on the device while answers leave it (established).** A device that never signs
in sends each answer about 3 seconds later (`sync.js:1473-1480`), yet ⚙ says "Not signed in: your progress stays on this
device" (`sync.js:2093`). The privacy notice gives "as long as your account exists" as the only retention period
(`privacy.html:49-50`), which says nothing about answers without an account. The fix is wording for IMR now. The
questions of who is the controller, on what legal basis and with what limits for minors (V4N §3.3) concern any public
edition and need a qualified opinion.

**Single-seat administration, no export, no recovery (established for the first two).** Every privileged call still
passes through the admin token, "the only caller today but a live game's start" (`docs/spec/sync.md:927`). Rights
exist only at `instance:imr` (`:917`). I found no export in `docs/spec/admin*.md`. A forgotten code is handled by
"your trainer", whom an independent learner does not have (V4N §3.2; not rechecked). Custody and export are what an
organisation will ask about first. The roles work is REE-31, REE-37, REE-65 and REE-172; I found no issue for export.

**The expert shortcut is worded as course attendance (established).** "Had ${SUBJ.lecture}? Skip the cards…"
(`quiz.js:2873`). The coral start question's middle answer is "I had the IMR coral course" (`core/subjects.js:316`),
and the fish one is "I'm at IMR (Research Assistant programme)" (`:471`). N7J makes the same point about the fish
middle answer from a different angle: a local observer who knows fish but not their English family names has no
answer that fits. Two independent observations of the same code, so this is well corroborated. REE-191 (pace for fast
learners, In Review) and REE-112 (placement test step 3) are the nearest issues.

**Smaller V4N points worth keeping:** a goal smaller than the whole slate, with an estimate of what is left (goal
setting, kept apart from the streaks Pierre declined); a dated summary the learner can keep; the level names (Open
Water, Advanced, Divemaster, Instructor) borrowing real diving certification names, which an organisation issuing a
status would want to avoid; and a demand caveat (the analyses count 12 coral and 9 fish players,
`docs/LEARNING.md:1329`), which applies to both reports' recommendations.

## 3. Disagreements with concrete consequences

### a. What to build first for organisations

V4N: cohort view, then fixed-form assessment, curriculum as data, instance settings, export; items 1, 2 and 4 are
worth doing for IMR alone. N7J: if an ordinary link meets teachers' needs, defer new administrative machinery; build
scoped assignment records only once teachers repeatedly need to assign a version and see who completed it.

V4N backs the cohort view with meta-analyses of training transfer (supervisor and peer support explain much of whether
training is used). Those studies concern workplace support in general. That a dashboard delivers such support is an
inference, and V4N does not label it as one. N7J's evidence is its own run plus the observation that the demo cannot
show whether a teacher can prepare and revisit material. Neither watched a trainer.

My reading: the instance settings file (V4N B4) is justified now by §2's fail-open finding, without waiting for any
partner. The cohort view is already decided design (REE-37, REE-172). Whether to bring it forward should depend on one
observation: does an IMR trainer, followed through one week, look up specific trainees' progress, or only run sessions
and talk? N7J's "follow a teacher through preparation and debrief" is that test, and it costs little at IMR.

### b. A pass mark, or a measured transfer first

V4N proposes a fixed-form test per subject, drawn from held-out photos, with a mark and validity period set by the
organisation, and adaptive levels no longer presented as qualifications. N7J: a quiz level cannot settle competence at
annotation or at a visual census. Measure transfer on double-scored point annotations, with practice and test separated
by observation, before setting any mark. REEF's and Reef Life Survey's thresholds "do not establish a suitable ReefID
pass mark".

They agree that the adaptive levels are not a qualification. They differ on whether a fixed test in the quiz's own
format can serve as one. N7J's task-mismatch argument holds against V4N's design as written: a fixed four-choice test on
clear, curated photos measures recognition, and an organisation adopting it as "ready to label" would certify something
untested. If the fixed test is built first, it should be called a recognition test and carry no "ready to label"
meaning until a transfer study supports it. REE-320 (compare ReefID with flashcards on unfamiliar specimens and trainer
time) and REE-319 (specimen overlap between practice and the reserve) are the nearest issues. Neither covers
point-level annotation. Both reports cite REEF's experience levels. That is one source, not two, and both use it only
as an example of practice.

### c. Asking about affiliation at entry

V4N would add a first question ("Training with an organisation, or learning on your own?") to set the words and
defaults. N7J would ask about affiliation only when someone joins a course, ask about the skill when it matters, and
otherwise take the visitor straight to what they asked for. The code already opens with one or two forced choices
(`tour.js:14-21`). Another question at entry adds friction where N7J saw the visitor's purpose being lost. The two can
be combined: keep the arrival address, and decide the words and defaults (nickname first, board off) when the visitor
signs in, joins a group, or goes without a course. Which order helps more is a question for real arrivals (§5).

### d. Freedom to practise a chosen pair vs one progression path

V4N defends the quiz choosing what comes next, so that learners need no planning skill. N7J wants a learner to open
the comparison that brought them. Rule L4 (§2) is the constraint. The live exception shows a way: practice that counts
and opens nothing. Pierre has to decide whether this extends to a shared pair link.

## 4. Existing choices the reports defend

Both or one, with reasons that hold up: play without an account, and name plus 4-digit code with no e-mail (V4N; the
right weight for a casual visitor); self-service deletion (V4N; confirmed at `privacy.html:53`); no decay of progress
and a "comeback" after a break, rather than streaks (V4N; suits irregular learners, and Pierre declined streaks); the
custom quiz and the tricky-pairs list as monitoring tools (V4N); the Key and Coral basics as distinct entry points
(N7J); feedback that offers a comparison and brings a confused pair back (N7J, citing laboratory work on contrast and
spacing for bird families, which it rightly says gives no effect size for corals on a phone); the separation of
course grouping from biological identity (N7J); per-photo credits and the instance layer with its `ORG` words (both);
Live's shared stimuli (N7J); the admin demo on made-up data (V4N).

## 5. IMR now, other organisations later, and what to check with people

**Established for IMR now:** the lost deep link; the misleading "stays on this device" line; the fork-safety default;
unguarded reads by local copies; course-attendance wording for experts.

**Plausible elsewhere, to check:** accepted answer levels per task; recognition vs annotation transfer; a pass rule;
custody and export; offline preparation of a named set (N7J points to Merlin's regional downloads as a pattern to
test, not to copy).

**Open, with the observation that would decide it:**
- Do first-time visitors reach their own goal faster with the preserved link than with the tour? N7J's protocol: a
  clean phone, the learner's own question or photo, record the first useful action and any forced guess.
- Do visitors with no trainer read "IMR" as "not for me", and do they come back after a first session at 0 to 1%
  progress (V4N)? The answer log can give return rates for unsigned devices, but with so few players the signal will be
  weak.
- Does an IMR trainer use per-trainee information weekly? This decides the cohort view's priority.
- Does recognition score predict point-annotation agreement with a double-scored reference set? This decides whether
  any pass rule may say "ready to label".
- What does one second organisation need on day one: a link and a card, or a roster and records? Both reports name
  this, and both would give it priority over building anything for organisations in general.

## 6. On the evidence

Neither report observed people, and both say so. Every code citation I checked in either report held, give or take a
line. V4N's external evidence is mostly abstracts and summaries, and it says so. N7J's strongest is a field report I did
not open. My guess, labelled as such: N7J's partner pilot will teach more, for less, than any of V4N's items for
organisations except the settings file. V4N's list is still the better map of what that pilot will end up asking for.

## For the synthesis

1. **Keep the arrival address through the first-visit tour.** Established in code (`tour.js:558-569`, steps
   `h: ''`). Affects IMR's trainers' links now and any open edition. Near REE-236.
2. **Make forks fail closed and tell the truth about anonymous logging.** Established: `SYNC_URL` is constant, the
   `LOCAL` guard only covers localhost, reads are unguarded (`app.js:3407-3415`, `progress.js:576`), and ⚙ says
   "progress stays on this device" while answers are sent (`sync.js:2093`, `:1473-1480`). It protects IMR's data
   today. No issue found for the guard. Privacy is in REE-326's scope.
3. **No pass rule labelled "ready to label" until transfer to annotation is measured.** The task mismatch is
   established; the size of the transfer is open. Holds wherever ReefCloud or a survey is the target. Near REE-320 and
   REE-319.
4. **Opening a named pair outside the progression is a rule change (L4) for Pierre**, with live mode as the precedent.
   Plausible value for independent learners and trainers' links; open until tested with real arrivals.
5. **Let one partner's exercise and one IMR trainer's week decide what to build for organisations.** Order the
   decided roles work (REE-37, REE-172, REE-31), export (no issue found) and licensing (REE-173) by what they show.
   Plausible; demand from a second organisation is unknown.
