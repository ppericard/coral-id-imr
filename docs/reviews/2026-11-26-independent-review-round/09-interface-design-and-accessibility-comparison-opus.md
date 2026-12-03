# Comparison 09: user interface design, interaction and accessibility

- **Perspective:** 09, user interface design, interaction and accessibility.
- **Linear issue:** REE-329.
- **Reports compared:** K2Z (<https://docs.google.com/document/d/1i2Jkh9jXxj-MqJiBfzZuquhqxr8ky9KBKtxEviMLJTI/edit>) and
  B3W (<https://docs.google.com/document/d/1tYG2vLHtZteCZ6qO2hI7eQFqH2dy7SN4J-OMViJ48_A/edit>, read from its local
  Markdown copy).
- **Commit:** `7cbd5460db89b42e5d711f56ca8b098a4241440c` (checkout `/home/user/reefid-review-7cbd546`).
- **Date:** 2026-11-26.
- **What I checked myself:** the code behind every point where the two reports differ or where a single report's
  finding drives a recommendation (cited below). I served the checkout on `localhost:8209` with every request outside
  that origin blocked (script.google.com included) and service workers off, and drove it with Playwright in headless
  Chrome to repeat two findings: the Escape reset in the Coral ID Key (K2Z) and the tour's sign-in step in landscape
  (B3W).
- **Not read or not checked:** I did not repeat B3W's double-tap timing, axe sweeps, text-size census or
  administration contrast counts. I did not repeat K2Z's administration measurement at 320 px or its Basics step-link
  names. I used no screen reader and no real phone. Linear's search is fuzzy, and it rate-limited me part-way, so
  "no existing issue" means none found, not none exists.

## 1. Two reports, two different coverages

The reports agree on the overall judgement. The learner interface is careful and coherent and worth keeping. Its
weaknesses are in what happens around the main screens: overlays, focus, first-run friction and the administration.
They reach that judgement by almost disjoint routes, so reading them together mostly adds coverage rather than
resolving conflict.

- **B3W** is a broad, instrumented audit. It covers seven viewports including landscape and 200% zoom, real touch
  events, axe-core on every learner route, a sweep over 20 theme, palette and colour-blind combinations, text-size
  census, a keyboard pass and nine administration demo views. It covers corals and fish, and centres on the quiz.
- **K2Z** is a deep walk through two flows at one phone size: the Basics lesson and the Coral ID Key, plus the
  Inbox of the administration. It inspects accessible names, focus and pointer behaviour closely and explicitly
  disclaims being a conformance audit. It covers corals only.

As a result, the most consequential discoveries appear in one report only. Two observations appear in both: focus
escaping the enlarged-photo viewer, and first-run friction including the redundant "Had the IMR lecture?" offer.
Both rest on the same code. They count as two independent reproductions of one behaviour, not two pieces of evidence
for two problems.

## 2. Findings in one report only that hold up

### 2.1 Escape wipes the learner's work in the Coral ID Key (K2Z only)

K2Z found that closing Settings with Escape also reset the key from a two-clue result to the first question with
all 66 genera. B3W lists "Escape closes the tour, cards, settings and the enlarged photo" among the keyboard
strengths (B3W §3). Both statements are true. B3W's keyboard pass did not look at what else Escape did.

I reproduced it at 1280 × 800. I selected Branching, which gave 19 genera, then opened ⚙ and pressed Escape. The key
returned to "What growth form do you see? Show all 66 genera". The same happened with the "?" help box. The code
explains why. `proto/idkey.js:1135-1140` resets on any Escape unless the photo viewer is open. The handlers for
Settings and help (`app.js:4215-4228`), the glossary pop-up (`gloss.js:151-152`) and the subject menu
(`app.js:2051-2056`) close their layer without stopping the event. So at least four overlays, not one, destroy the
learner's reasoning. Only the cards are safe, because their handler runs in capture and stops the event
(`app.js:3833-3836`). This contradicts the design system's own statement "One overlay at a time … Every overlay closes
with Escape" (`docs/DESIGN.md:103`). On a phone with no keyboard the bug does not fire. It matters for desktop users,
trainers and an open edition. The fix is small: Escape acts on the topmost layer only. Whether a bare Escape should
reset the key at all is a question for the owner; K2Z suggests the visible Start over is enough.
**Established** (reproduced and explained in code). It holds on every deployment.

### 2.2 The tour's sign-in step cannot be left on a short screen (B3W only)

K2Z did not test landscape or zoom. B3W found that at 844 × 390 the sign-in bubble is 425 px tall at y = 14, with
its button row at y = 388 to 427. I measured exactly the same figures: step 5 of 8, bubble height 425, navigation
row 388 to 427 in a 390 px viewport. Steps 1 and 2 also overflow (437 and 428 px). The CSS confirms there is no
`max-height` or `overflow` on `#tour .tbub` (`app.css:5498-5508`, `5607-5617`), unlike the cards (`app.css:6142`).
A visitor who rotates the phone, or a laptop user at 200% zoom, can be stuck before reaching anything.
**Established.** It holds widely. How often IMR players use landscape is open; the Visits view's screen sizes would
show it.

### 2.3 A double tap can skip the feedback after a wrong answer (B3W only)

B3W measured feedback skipped in 3 of 4 trials by two taps 120 or 300 ms apart on a bottom-row answer, because Next
appears where those answers were. I checked the code rather than the timing. Next gets `onclick = route` and focus
at once (`quiz.js:1118-1120`), with no delay. Yet the project already protects its question and tip cards from this
reflex with a 600 ms deaf period (rule U11; `docs/DESIGN.md` pulse card and tips). The feedback screen is the one both
reports value most. B3W calls it "the best screen in the app"; K2Z wants to build its comparison proposal on it.
**Established** for the mechanism. How often it happens is **open**; the answer log's feedback time, as B3W
suggests, would show the share of feedbacks closed in under about 400 ms.

### 2.4 The photo viewer is not keyboard-complete (K2Z in depth, B3W partly)

Both reports saw Tab escape the viewer to the header behind it. K2Z adds two points that I confirmed in `zoom.js`.
First, the fit/actual-size toggle exists only as a click handler on the image (`zoom.js:68-84`); the image is not
focusable and there is no button. Second, Left and Right always change the photo (`zoom.js:113-116`), even at actual
size, where a keyboard user might expect them to pan.

B3W judges the enlarged view weak on a portrait phone, because a landscape photo is the same width as on the quiz.
K2Z treats moving to actual size as "a substantive learning action". These views do not conflict; they are about
different inputs. On a phone, tap-to-actual-size and native panning work, so the IMR case is mostly served. The
keyboard gap matters for desktop learners, trainers and the open edition.
**Established** for the code. The value for learning is **plausible** and would need watching people look for a
corallite.

### 2.5 Other single-report points worth carrying

- **Accessible names.** K2Z found a key thumbnail named "Acropora, undefined". The cause is
  `alt="${n}, ${VIEW_LABEL[v] || v}"` with no view (`proto/idkey.js:364-366`). K2Z also found Basics steps named only
  "1" to "7". Small fixes; established for the first, which I traced in code.
- **Page and state changes.** B3W found no `document.title` changes (none in the code; I confirmed by search), no
  focus move or announcement on route change, and a quiz verdict that is not announced. K2Z found focus dropped to
  `body` after each key selection. These are one root cause: views re-rendered with `innerHTML` without focus
  management. A single shared helper ("after a redraw, focus the heading or the equivalent control, announce the
  count") would serve the router, the quiz and the key. That is rule S1's spirit applied to the interface.
- **Reading size and faint edges (B3W C1, C3).** About 62% of a genus sheet's characters are 12 px, and `--line`
  contrast is 1.2 to 1.6:1. These are measured. The benefit is inferred from a desktop reading study and from glare
  that B3W could not test. K2Z found the type ordinary and the annotations legible at 390 px, so the two do not
  contradict each other. Text size is the B3W point most worth checking with RAs on their own phones outdoors.
- **Settings explained only in tooltips (B3W D2).** On touch screens the only description of the leaderboard switch
  is a `title` (`index.html:95`). It reads "Show your name, progress and Elo on the public leaderboard". The switch is
  on unless the player turns it off: `boardOn()` returns true when nothing is stored (`progress.js:526-529`). This
  is a UI finding with a privacy edge. Whether "on" is right is outside this perspective, but a visible one-line
  description is a cheap fix either way.
- **Recovery after a missing photo (K2Z).** K2Z praises disabling the answers and offering "Another question" when a
  photo fails. B3W has no observation on this. It suits slow connections and should be kept.

## 3. Disagreements with consequences

### 3.1 The first run: cut the tour and sign in late, or keep a trainee path?

Both reports count the same friction: forced steps, a sign-in card after skipping, and four genus cards whose first
one asks "Had the IMR lecture?" after the player has already said so. Their remedies differ.

- B3W §B1 keeps only subject and level. It moves sign-in to the end of the first session and lets contextual tips
  replace the interface steps. Its evidence is the NN/g tutorial test, an external study on other apps.
- K2Z gives the Identify door a direct route and keeps "optional orientation and cohort sign-in for trainees". It
  ties the later choice to what the learner said and lets organisations supply their own training choices.

The code settles part of this. Sign-in during the tour has a function beyond saving progress. A group member who
signs in on the tour's step can have new subjects opened by the sheet's reply. The tour then reloads and adds those
subjects' steps (`docs/spec/cards.md:78-82`). Skipping the tour before that step deliberately shows the sign-in card
at once (`docs/spec/sync.md:308-310`). The tour with a sign-in form dates from 2026-11-01
(`docs/archive/DONE-until-2026-11-04.md:174`). I did not find Pierre's dated words on it, so whether it is his
decision or the integrator's is unverified. For IMR, where a trainer sends RAs in groups, moving sign-in to the end
of the session would delay group-based access and the trainer's view of progress. B3W's remedy fits the open
edition better than IMR. Both reports agree, and I agree, on two changes that carry no such cost. Do not ask again
about the IMR lecture once the tour answer has been given. Let someone who arrives to identify a coral reach the key
without the quiz path's cards.

What would settle the rest: B3W's log question (how many first visits end inside the tour) and K2Z's observation
of a guided first morning. **Open** for IMR. **Plausible** for an open edition, where nobody is sent by a trainer.
REE-49 (tour leftovers, Done) is the nearest issue. REE-191 (pace for fast learners) touches the "skip the cards"
choice.

### 3.2 Quiz chrome on small phones

B3W §C2 would hide the header and game tabs during a question. That returns about 80 px of photo height at
360 × 640, but it breaks the "header never changes size" part of rule U3, which is Pierre's. K2Z praises the stable
framing and the separate bottom navigation. This is a player-facing change against a standing rule, so it needs
Pierre's OK and a trial. The measured gain is real (photo 328 × 309 at 360 × 640). Whether it helps recognition is
**open**.

### 3.3 What the interface should take as its reference

B3W names the wrong-answer feedback as the best screen. K2Z names the Basics lesson and the key: show where to
look, keep the evidence visible, support revising a clue. K2Z proposes a pilot of annotated, matched-scale
comparisons after an error on confusable pairs. It cites Kang and Pashler, a painting-style task, and explicitly says
this does not prove it works for corals. This is complementary, not contrary. The proposal belongs to perspective 10
(REE-330) and to a small trainer-approved pilot. It should not be read as a call to annotate the catalogue.

## 4. The administration

The two reports looked at different things and both found it less finished than the learner app. B3W found contrast
failures (`#7b8a90` at 3.57:1), 553 targets under 24 px on Photos, 11 px text and invalid ARIA. K2Z found 29
controls in one Inbox card, growth-form buttons named "Br", "Mu", "∅" and "✿", and a page selector shrunk to 14 px at
320 px. For IMR with one expert owner these are low priority, and both reports say so. They become a prerequisite if
trainers at other organisations use it (REE-173, the app as a generic product). K2Z's "Edit photo" disclosure is a
design hypothesis to test on triage time, not a measured defect.

## 5. Choices the reports defend

Both support keeping the design system and its tokens, the one-screen quiz at standard sizes, colour carried with a
symbol and a word, the focus ring, Escape and focus return on cards, and the visual Coral ID Key. They also support
the key's visible clue chips and its "one clue off" list. B3W adds that the levels' lightness ramp already serves
colour-blind readers, which suggests the five palettes need no extension. B3W also shows that the spacing rules keep
a first session's interruptions low (four genus cards, one toast and one sign-in card in 25 answers). K2Z defends the
blind-question / named-lesson split in alt text. Its point: describing every image with its answer would spoil the
quiz.

## 6. What needs real people

- RAs on their own phones, indoors and in daylight: can they read 12 px sheet text, and do they find the enlarge
  control and the second photo? (Both reports.)
- The answer log: share of feedbacks closed within about 400 ms (double tap); first visits that end before a first
  answer (tour cost); screen sizes in landscape.
- A guided first morning with a trainer: does early sign-in help the cohort, or only cost the newcomer?
- One keyboard-only user and one screen-reader user on a sheet, the quiz and the key, with the actual speech heard.
  K2Z rightly warns that adding a live region is not proof it works.
- Learning outcome (K2Z): does a marked comparison after an error transfer to unmarked new colonies? This is a
  learning question, not a UI one.

## For the synthesis

1. **Escape in the Coral ID Key wipes the learner's clues** whenever Settings, help, the glossary pop-up or the
   subject menu is closed with Escape. It is a one-line class of fix: the topmost layer only. Established (reproduced;
   `proto/idkey.js:1135-1140` against `app.js:4215-4228`, `gloss.js:151`). Holds everywhere; mainly desktop. No
   issue found.
2. **Two touch defects that standard portrait tests miss:** the tour's sign-in bubble does not scroll on short
   screens (reproduced: row at 388 to 427 px in 390), and Next takes a double tap with no guard, unlike the cards'
   600 ms. Established mechanism; frequency open (log). Holds widely.
3. **Focus and announcement after redraws** (route change, quiz verdict, key selection, viewer Tab escape, keyboard
   actual-size): one shared helper rather than per-page patches. Established in code; benefit to be checked with a
   keyboard and a screen-reader user. Mostly beyond IMR's phone users.
4. **First run:** remove the duplicate IMR-lecture offer and give Identify a direct path (established, both
   reports). Do not move sign-in late for IMR without checking group access and a trainer's first morning (open).
   REE-49, REE-191.
5. **Reading size and quiz chrome** (12 px majority, faint edges, header hiding against rule U3): measured but of
   inferred benefit. Check with RAs on their own phones before changing a standing rule. Plausible.
