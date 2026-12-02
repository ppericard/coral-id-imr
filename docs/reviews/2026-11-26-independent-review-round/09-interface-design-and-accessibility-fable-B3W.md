# ReefID review 09: user interface design, interaction and accessibility

- **Perspective:** 09, user interface design, interaction and accessibility.
- **Pinned commit:** `7cbd5460db89b42e5d711f56ca8b098a4241440c` (local checkout, served on `localhost:8109`).
- **Live build observed:** none. I did not open the live site, because the administration counts visits and the app
  logs anonymous activity. Everything below comes from the local copy of the pinned commit.
- **Date:** 2026-11-26.
- **Author:** one reviewer, no helper agents.
- **What I could not observe:** real people using the app; a real phone (touch accuracy, glare, a slow line, the
  on-screen keyboard, iOS Safari, a screen reader's speech); a signed-in player; the real administration (only
  `admin.html?demo`). All screens were rendered in headless Chromium with phone emulation. Photos were fetched from
  the project's public photo host; every other outside request was blocked. I did not read `docs/reviews/`, Linear or
  Drive.

## 1. Summary

The learner app is a careful, consistent piece of interface work. Its automated accessibility results are better than
most production apps: axe-core found no contrast failure on seven learner pages in any of the 20 combinations of
theme, palette and colour-blind mode, and almost nothing else. The quiz screen is well built for a phone held in one
hand, and the feedback after a wrong answer (the two genera side by side, one decisive line) is the best screen in
the app.

The problems I found are of three kinds.

1. **Two defects that tests on standard portrait sizes miss.** On a short, wide screen (a phone in landscape, or a
   laptop zoomed to 200%) the welcome tour's sign-in step cannot be left by touch or mouse. And a double tap on a
   bottom-row answer dismisses the feedback before it can be read.
2. **Rules that serve tidiness more than the learner.** A newcomer taps 12 times before the first question. Most
   reading text is 12 or 14 px. On a small phone the photo gets under half the screen while about a fifth goes to
   three layers of navigation. Explanations are hidden behind "?" (779 words on My progress) or in hover tooltips that a
   phone cannot show.
3. **Gaps for assistive technology** that automated checks do not see: no page titles, no focus move or
   announcement when the page changes, the quiz verdict is not announced, and two overlays let keyboard focus escape.

The administration is denser and has real contrast and target-size failures, which matter if other organisations'
trainers are to use it.

I would keep the design system, the quiz and feedback layouts, the visual ID key and the colour work. I would change
the first-run sequence, the text scale, the quiz chrome on phones and the "everything behind ?" rule, and fix the two
defects first.

## 2. Method

- Read the UI rules and design system: `docs/rules/ui.md`, `docs/DESIGN.md`, `index.html`, and the relevant parts of
  `app.css`, `app.js`, `quiz.js`, `tour.js`, `zoom.js`.
- Drove the local copy with Playwright as a newcomer, using real touch events at the element's centre (not DOM
  clicks), at 390 × 844, 360 × 640, 320 × 568, 844 × 390 (landscape), 640 × 360 (a 1280 × 720 laptop at 200%), 260 × 563
  and 1280 × 800. I walked the tour, played the coral quiz, opened every page reachable from the navigation (15
  routes for corals, 15 for fish), the genus sheet, the Coral ID Key, the settings, the help, the enlarged photo, the
  glossary pop-up and the report form.
- On every route I measured horizontal overflow, page height, each control's size, the size of every visible text
  node, and ran axe-core 4.10.2 (WCAG 2.0 to 2.2 A and AA, plus best practices). axe needed the page's content security
  policy bypassed in the test browser only.
- Swept contrast over 2 themes × 5 palettes × 2 colour-blind settings on seven pages, and computed token contrast
  ratios directly.
- Audited keyboard use on desktop: tab order, focus rings, focus after a page change, the quiz by keys, overlays.
- Tested larger text by raising the root font size to 150% and 200%.
- Surveyed `admin.html?demo` at 1280 × 800 (nine views) and its first views at 390 × 844.

Scripts, outputs and about 150 screenshots are in the scratch folder `work/09/` (`s01` to `s13`, `out*.txt`,
`shots/`). Screenshots are described in words below.

## 3. What works and should be kept

**A real design system, applied.** Tokens for colour, type, radius and shadow; one button family; one segmented
control; one card component (`docs/DESIGN.md:5-50`). Among the pages I looked at (all 15 coral routes, the fish quiz
and the fish family list) none looked foreign to the others. Font sizes are in `rem` (`app.css:117-120`), so they follow the reader's browser font setting.

**The quiz screen on a phone.** At 390 × 844 the photo stage is 358 × 513 px, the four answers are 174 × 49 px in the
lower third of the screen, and nothing scrolls (page height equals viewport height at 390, 360 and 320 px wide). The
stage is sized before the photo loads, so nothing jumps. The bottom tab bar's targets are 91 × 50 px. Research on
one-handed use supports putting frequent actions low on the screen and making them about 9 mm or more
([Parhi, Karlson and Bederson 2006](https://dx.doi.org/10.1145/1152215.1152260);
[Hoober 2013](https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php)).

**Feedback after a wrong answer.** The stage becomes the right genus and the chosen genus, one above the other, each
tagged "✓ *Montipora*" and "✗ *Favites*"; under them "✗ No, it's *Montipora*", the species, one line of the
distinguishing cue, then More and a wide Next. Right and wrong are carried by a symbol and a word as well as colour
(`docs/DESIGN.md:21`). This is contrastive feedback delivered at the moment of error, in one screen.

**Colour and contrast.** Text contrast holds everywhere I measured: muted text on the page background is 4.92 to
4.96:1 in the five light palettes and 7.3 to 7.6:1 in the dark ones; axe reported zero contrast failures on Home,
Genera, My progress, a genus sheet, quiz feedback, Coral basics and the ID key in all 20 combinations. The learning
levels run from pale yellow to dark blue with steadily falling lightness (`--lv1 #f4ed8b` to `--lv5 #2e4d99`), so
they stay ordered for colour-blind readers without needing the colour-blind switch.

**Keyboard basics.** A 3 px accent focus ring on everything (`app.css:241-244`); keys 1 to 4 answer and Enter goes
on, shown on the buttons on desktop; Escape closes the tour, cards, settings and the enlarged photo; focus returns to
the control that opened them; glossary terms are focusable buttons.

**The Coral ID Key.** Big photo tiles for growth form, then drawn criteria with a 1 cm bar, then a Yes/No question
with photo thumbnails of what lies on each side. It is visual where it could have been a text key.

**Small and narrow screens.** No horizontal overflow at 320 px on any route, so WCAG 1.4.10 Reflow holds for width.
At 150% text the quiz still fits one screen.

**Restraint in the first session.** I expected many interruptions, because the code has 12 card kinds and about 26
places that open one (`app.js:3725-3739`). A scripted newcomer session of 25 answers showed four "new genus" cards
(teaching content), one achievement toast and one sign-in card at 20 answers. The spacing rules work.

## 4. Findings

Each finding gives what I observed, why it matters, what I would do, and what is uncertain.

### A. Defects

**A1. The tour's sign-in step traps touch and mouse users on short screens.**
At 844 × 390 and at 640 × 360, step 5 of 8 ("Sign in to save your progress") is a bubble 425 px tall, placed at y = 14.
Its row "Skip tour / Back / Later" sits at y = 388 to 427: two pixels of it are on screen. The bubble has no maximum
height and does not scroll (`app.css:5498-5508`: `position: absolute`, no `max-height`, no `overflow`). I tried a tap
outside the bubble (nothing), a swipe up (the page behind scrolled by 412 px, the bubble stayed) and the browser's
Back (it left the site). What remains is Escape on a keyboard, rotating the phone, or signing in. Steps 1 and 2 also
overflow (437 and 428 px), with the third choice cut. Other cards are fine because they have `max-height: calc(100dvh - 32px)`
(`app.css:6142`).
*Why it matters:* a first-time visitor is stuck before reaching anything. The landscape case is plausible for fish,
whose photos are landscape; the zoom case affects low-vision users on laptops, which is what WCAG 1.3.4 Orientation
and 1.4.10 Reflow exist for ([WCAG 2.2](https://www.w3.org/TR/WCAG22/)).
*Change:* give the bubble the cards' maximum height and inner scrolling, and keep its button row pinned. Add 844 × 390
to the smoke sizes (rule U4 lists only widths).
*Related:* in landscape a phone gets the tablet layout: the header takes 97 px, the quiz stage is 180 px tall and the
answers start at y = 384 of 390, below the fold.

**A2. A double tap on a bottom-row answer dismisses the feedback.**
On a phone, Next appears where the lower answers were (answers at y ≈ 710 to 759, Next at 736 to 780). With two taps
120 ms apart on the last answer, the feedback was gone in 3 of 4 questions; in the fourth the button sat higher
(y = 682), clear of Next. The same happened at 300 ms. Next takes taps as soon as it is drawn (the button is made at
`quiz.js:1202`; I found no delay on it), although the project already protects its cards from exactly this reflex
with a 600 ms deaf period (rule U11, `docs/DESIGN.md:37`).
*Why it matters:* the feedback after a wrong answer is where the learning happens. A slow phone invites a second tap.
*Change:* ignore taps on Next for the first 400 to 600 ms after an answer, as the cards do, or keep Next out of the
answers' area.
*Uncertain:* how often people double-tap. The answer log records feedback time; the share of feedbacks closed in
under about 400 ms would settle it.

### B. The first minutes

**B1. Twelve taps before the first question.**
A newcomer who follows the tour makes 8 taps (subject, level, five Next or Later, Start playing), then 4 more through
the "new genus" cards, and answers on the 13th. Skipping the tour as soon as allowed still costs 8 taps, because the
first two steps are forced, a sign-in card follows the skip, and the four cards remain. Steps 3 to 8 describe the
interface (the subject switch, the two doors, the four games, the progress pill, the help button).
*Why it matters:* NN/g's test of deck-of-cards tutorials (70 participants, four apps) found no gain in task success
(91% with the tutorial, 94% without), and those who read the tutorial rated the tasks harder
([Kendrick 2020](https://www.nngroup.com/articles/mobile-tutorials/)); its advice is to skip onboarding where
possible ([NN/g](https://www.nngroup.com/articles/mobile-app-onboarding/)). The app also already has the better
mechanism: nine contextual tips that appear only for a player who has not used a feature (`tips.js`).
*Change:* keep the two questions that set up the game (subject, level). Drop steps 3, 4, 6, 7 and 8 and let the
contextual tips do that work. Move the sign-in request to the end of the first session, when there is progress worth
saving; the card at 20 answers already does this. For the "new genus" cards, show the first one and offer "show me
the other three" beside "start".
*Uncertain:* IMR's Research Assistants are sent by their trainer and will finish any tour. The cost falls mostly on
the open edition's visitors. It needs a comparison with people, or with the log: how many first visits end inside
the tour.
*Small inconsistency:* after answering "I had the IMR coral course" in the tour, each genus card still asks "Had the
IMR coral lecture? Skip the cards and play with all 40 genera."

### C. Reading and seeing

**C1. Most reading text is 12 or 14 px.**
Measured by characters of visible text at 390 px: on a genus sheet 62% is 12 px and 31% is 14 px, with 5% at 16 px;
on Genera 23% is 12 px and 64% is 14 px; on Achievements 65% is 12 px; My progress is mostly 14 px; the help text is
14 px everywhere. The design system makes 12 px "the floor for any readable text" (`docs/DESIGN.md:8`), and the
floor has become the norm for secondary content, which on a sheet is most of the content. The newer fish family
list already does otherwise: 77% of its characters are 16 px.
*Why it matters:* platform defaults for body text are 16 to 17 units, and a controlled study of on-screen reading
found readability and comprehension improving up to 18 pt, with the lowest comprehension at 10 and 12
([Rello, Pielot and Marcos 2016](https://doi.org/10.1145/2858036.2858204); I read the abstract and the authors'
summary, not the full paper, and it was a desktop study). Players read ID tips on a phone, sometimes outdoors.
*Change:* 16 px for anything meant to be read as a sentence (tips, lecture notes, look-alike notes, help); 14 px for
labels; 12 px only for credits and captions. The sheets scroll anyway, so the cost is length, not layout.
*Uncertain:* the right size for this audience is an empirical question. A quick check is to hand the sheet to five
RAs on their own phones and watch for squinting or pinching.

**C2. On small phones the photo gets less than half the screen.**
At 360 × 640 the stage is 328 × 309 px; at 320 × 568 it is 288 × 237 px. The header (44 px), the game tabs (about
36 px) and the tab bar (59 px) take about 140 px, 22% of a 640 px screen, during a question. The photo is the thing
being learned; recognising a coral genus often depends on corallite detail.
*Change:* during a question, hide the header and the game tabs on phones (a slim bar with a back arrow is enough),
and bring them back with the feedback. That returns about 80 px, a quarter more photo height at 360 × 640. This
breaks the rule "the header never changes size" (U3); I think the rule should yield here.
*Also:* the enlarged view adds little on a portrait phone (a landscape photo is the same width as on the quiz). A
hint to rotate, with a landscape layout that works (see A1), would give a real enlargement.

**C3. Boundaries are very faint.**
`--line` against the surface or the page background is 1.23 to 1.39:1 in light themes and 1.38 to 1.59:1 in dark.
It draws the edges of text
fields, cards, answer buttons and the track of segmented controls. In a segmented control the selected option is a
white pill on a pale grey track, told apart mainly by bolder, darker text.
*Why it matters:* WCAG 1.4.11 asks 3:1 for the visual information needed to identify a control and its state; text
fields are the clearest case (buttons with a text label are arguably exempt). Low-contrast edges are also what
disappears first in sunlight.
*Change:* a second, darker edge token (3:1 or more) for inputs, answer buttons and the selected segment.
*Uncertain:* glare is my inference; I could not test outdoors.

**C4. At 200% text the quiz breaks.**
With the root font at 200% the second row of answers slides under the fixed tab bar, the More/Next row is half
hidden, the page becomes wider than the screen (414 to 433 px in a 390 px viewport), and the game tabs are cut.
WCAG 1.4.4 asks for 200% without loss of content. 150% works. Below 320 px wide (a 390 px phone at 150% page zoom)
the page is clipped on both sides. These are rare settings; I rank this below C1 to C3.

**C5. Small targets around the main ones.**
The big actions are generous, but: the game tabs (Quiz, Custom quiz, Duels, Memory) are 30 px tall and sit right
under the header; the settings switches are 28 px tall; the tour's "Skip tour" is 53 × 20 px and its Next 67 × 39 px;
the enlarged photo's Close is 67 × 37 px; "Report a problem" is 101 × 32 px. Header icons are 36 px with a hit area I
measured at 40 to 43 px, not the 44 px the design system states (`docs/DESIGN.md:31`). axe flagged none of them
under WCAG 2.5.8 (24 px, with its spacing exception; I did not run axe with the tour open). None reaches the 44 to
48 units that Apple, Google and WCAG 2.5.5 recommend
([WCAG 2.5.8 and 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html);
[Google](https://support.google.com/accessibility/android/answer/7101858)). The game tabs matter most, because they
are primary navigation next to other targets.

### D. Finding one's way

**D1. Three layers of navigation, and a crowded header.**
On a phone the 44 px header holds seven controls: the logo, the subject chip, a trophy, a hammer, Sign in, "?" and a
gear. Under it are three or four text tabs, and at the bottom four tabs. The hammer opens Tools, a lab of
prototypes; under corals its first card is the Fish ID Key. The trophy is an emoji while the rest are line icons,
against the design system's own icon rule (`docs/DESIGN.md:68`).
*Change:* keep the logo, subject, Sign in and one menu button in the header. Move Tools, the leaderboard, help and
settings into that menu, or put the leaderboard and achievements inside Progress, where a player would look for
them. Tools is for the owner and curious players; it does not need a permanent slot on every screen.
*Uncertain:* whether players find the hammer and trophy, and whether they miss them, needs watching or the visit
log (the administration's Visits view counts pages opened).

**D2. Explanations are hidden twice.**
Rule U1 moves every explanation behind "?". The result: the help for My progress is 779 words at 14 px in a 422 px
box that scrolls for 1,675 px; the quiz's is 424 words. It explains the percentage, the mastery exam and typed
answers, which is the logic a player most needs when a tile's number drops. Separately, five of the seven settings
rows on a phone explain themselves only in a `title` tooltip (`index.html:91-98`), which touch screens never show.
One of them is the leaderboard switch, on by default, whose tooltip is the only place that says "Show your name,
progress and Elo on the public leaderboard".
*Change:* put a one-line description under each setting's label. On My progress, explain at the point of need: a tap
on a genus tile says in one sentence what its number means and what would raise it. Keep "?" for the long version.
The declutter rule is right for titles and intro paragraphs; it should not cover the meaning of a control or a score.

### E. Assistive technology

A photo quiz cannot serve a blind player, and I do not suggest it should. But low-vision players with a screen
magnifier or reader, keyboard and switch users, and trainers all benefit from the following, and none is costly.

- **Every page is titled "IMR Reef ID"** (no `document.title` assignment exists in the code). WCAG 2.4.2 asks for
  titles that describe the page; it also makes browser history and tabs usable.
- **Nothing happens for a screen reader when the page changes.** Focus stays on the link that was activated and no
  live region announces the new page; on the pages I checked, the only live region present was the backup message's. User testing of
  single-page routing by Gatsby with Fable Tech Labs led to moving focus or announcing the new page on each route
  change ([Gatsby 2019](https://www.gatsbyjs.com/blog/2019-07-11-user-testing-accessible-client-routing)).
- **No skip link.** On desktop there are ten header stops before the content on every page (WCAG 2.4.1).
- **The quiz verdict is not announced.** After an answer, focus moves to Next; the verdict heading has no live role,
  and the answer buttons show right and wrong by class only (`quiz.js:1197-1202`). A `role="status"` on the verdict
  would fix it (WCAG 4.1.3).
- **Two overlays leak focus.** The tour is `role="dialog"` without `aria-modal`, and Tab leaves it for the page
  behind after its last button (`tour.js:545`). The enlarged photo is `aria-modal="true"` (`index.html:111`) but Tab
  also escapes to the header behind it. The cards do trap focus correctly. The first-launch level card opened from
  the Practice tab did not take focus until Tab was pressed. The modal pattern expects Tab to stay inside
  ([WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/patterns/dialogmodal/)).
- **Minor:** axe reported skipped heading levels on four pages, and on fish My progress 61 "?" tiles carry an
  `aria-label` on an element with no role. The app ignores the system's dark-mode preference (no
  `prefers-color-scheme`) and has no `forced-colors` styles. Latin names carry no language mark.

### F. The administration (demo data)

The administration is a dense desktop tool, coherent with the learner app. For a single expert owner that is a fair
trade. It is not yet in the state of the learner app:

- **Contrast failures:** 22 on the Inbox and 96 on Photos, among them grey identifiers `#7b8a90` at 3.57:1 and
  green `#2f7d3a` at 4.22:1.
- **Targets:** 553 under 24 px on the Photos view (WCAG 2.5.8 failures), on a page with 2,437 interactive elements.
- **Text:** 11 px is common (4,960 characters on Photos) though the design system reserves it for badge glyphs.
- **ARIA:** invalid attributes on the subject switch and on expandable table rows, on every view.

If trainers at other organisations will use it, it needs the same pass the learner app had. I could not judge its
workflows without real tasks.

## 5. Questioning some foundations

**Rules as the design method.** The interface is governed by dated rules in the owner's words (U1 to U14) and a long
prose design document, and agents implement them faithfully. The strengths in section 3 come from that. So do several
findings: "only essentials on a page" produced 779 words behind a button; "the header never changes size" costs
photo height; "12 px floor" became the common size. A rule records a decision made on one screen on one day. What is
missing is the other half of design practice: watching five people use it. Every uncertain item in this report could
be settled in an afternoon with RAs and their own phones.

**One screen for every game (U2).** I would keep it for the question. It is achieved at standard sizes, and it is
why the quiz feels stable. It should not be read as "one portrait screen": landscape and enlarged text are where it
breaks.

**Five palettes, two themes, a colour-blind switch.** Twenty combinations are tested and pass, so the cost is paid.
I see no evidence that players need five palettes, and the levels are already colour-blind safe. I would add nothing
here, follow the system's dark-mode setting by default, and consider making the colour-blind right/wrong style (shape
and border) the only style, removing a setting.

**"IMR" in the interface text.** Labels such as "ID tips (IMR)", "IMR slate" and "Had the IMR coral lecture?" are
right for this deployment. For other organisations and the open edition, organisation words need to come from one
configuration, as subject words already do (rule S1). That is a design-system matter as much as a code one.

**Automated checks are passed; that is not the same as accessible.** The clean axe results show discipline. The
findings in A, D2 and E are all things axe cannot see. A short manual script (keyboard only, landscape, 200%, one
screen reader pass) run before a release would have caught most of them.

## 6. What needs checking with people

1. Do first-time players read the tour, and how many leave during it? (Log: first visits ending before a first answer.)
2. How often is feedback closed within half a second of the answer? (Log: feedback time.)
3. Can RAs read the genus sheet's 12 px text on their own phones, indoors and in daylight?
4. Do players find the second photo of a question (the strip shows only a sliver of it) and the enlarge button?
5. Do players know what the hammer and trophy open? Do they use them?
6. Does anyone play in landscape? (Log: screen sizes in the Visits view.)
7. Does hiding the header during a question disorient anyone?
8. One session with a screen-reader user and one with a keyboard-only user on the quiz and a sheet.

## 7. Priorities

| # | Change | Effort | Confidence |
|---|---|---|---|
| A1 | Make the tour bubble scroll; test at 844 × 390 | Small | Measured |
| A2 | Guard Next for about 500 ms after an answer | Small | Measured; frequency unknown |
| D2 | One-line descriptions under settings; explain a score where it is shown | Small to medium | Measured; benefit inferred |
| E | Page titles, focus and announcement on page change, verdict as status, trap focus in tour and photo view, skip link | Small each | Measured |
| C1 | 16 px for sentences, 14 px labels, 12 px captions only | Medium | Measured sizes; benefit from literature |
| B1 | Tour reduced to the two set-up questions; sign-in after the first session | Medium | Evidence from other apps; check with log |
| C2 | Hide header and game tabs during a question on phones | Medium | Measured space; needs a trial |
| C3 | Darker edge token for inputs, answers, selected segment | Small | Measured ratios; glare inferred |
| D1 | Header reduced to four controls; Tools and leaderboard moved | Medium | Judgement; check with people |
| C5 | Game tabs and settings switches to 44 px | Small | Measured |
| C4 | Quiz at 200% text | Medium | Measured; rare |
| F | Administration contrast, targets, ARIA | Medium to large | Measured on demo data |

## 8. Sources

External:

- W3C, *Web Content Accessibility Guidelines 2.2*: <https://www.w3.org/TR/WCAG22/> (1.3.4, 1.4.4, 1.4.10, 1.4.11,
  2.4.1, 2.4.2, 4.1.3).
- W3C, *Understanding SC 2.5.8 Target Size (Minimum)*:
  <https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html>.
- W3C, *ARIA Authoring Practices Guide, Dialog (Modal) Pattern*: <https://www.w3.org/WAI/ARIA/apg/patterns/dialogmodal/>.
- A. Kendrick, "Mobile Tutorials: Wasted Effort or Efficiency Boost?", NN/g, 2020:
  <https://www.nngroup.com/articles/mobile-tutorials/>.
- NN/g, "Mobile-App Onboarding": <https://www.nngroup.com/articles/mobile-app-onboarding/>.
- P. Parhi, A. Karlson, B. Bederson, "Target size study for one-handed thumb use on small touchscreen devices",
  MobileHCI 2006: <https://dx.doi.org/10.1145/1152215.1152260> (abstract read).
- S. Hoober, "How Do Users Really Hold Mobile Devices?", UXmatters, 2013:
  <https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php>.
- L. Rello, M. Pielot, M.-C. Marcos, "Make It Big! The Effect of Font Size and Line Spacing on Online Readability",
  CHI 2016: <https://doi.org/10.1145/2858036.2858204> (abstract and authors' summary read).
- Google, "Touch target size", Android Accessibility Help: <https://support.google.com/accessibility/android/answer/7101858>.
- M. Sutton, "What we learned from user testing of accessible client-side routing techniques with Fable Tech Labs",
  Gatsby, 2019: <https://www.gatsbyjs.com/blog/2019-07-11-user-testing-accessible-client-routing> (summary read).

Project evidence at the pinned commit: `docs/rules/ui.md` (U1 to U14), `docs/DESIGN.md:5-106`, `index.html:8`,
`index.html:91-98`, `index.html:111`, `app.css:66-67`, `app.css:117-120`, `app.css:241-244`, `app.css:5498-5508`,
`app.css:6142`, `app.js:3725-3739`, `app.js:3766-3767`, `quiz.js:375`, `quiz.js:1197-1202`, `tour.js:235`,
`tour.js:545`, `tips.js`.

## 9. Appendix: measurements

**First session, newcomer, 390 × 844, real taps.** Tour finished after 8 taps; four genus cards; first answer on tap
13; an achievement toast after the first right answer, covering the header; a sign-in card after 20 answers; 62 taps
for 25 answers.

**Quiz geometry (stage as x, y, width, height).**

| Viewport | Question stage | Answers | After a wrong answer |
|---|---|---|---|
| 390 × 844 | 16, 85, 358, 513 | 174 × 49 from y = 653 | stage 358 × 500; sheet at y = 600; More 92 × 44, Next 270 × 44 at y = 736 |
| 360 × 640 | 16, 85, 328, 309 | fit, no scroll | stage 328 × 296 |
| 320 × 568 | 16, 85, 288, 237 | fit, no scroll | stage 288 × 225 |
| 844 × 390 | 16, 149, 812, 180 | from y = 384, page 500 px tall | not reached by touch (A1) |
| 390 × 844, text 200% | 358 × 296 | second row under the tab bar | page 414 to 433 px wide |

**Double tap (A2).** Two taps on the last answer button: at 120 ms and at 300 ms apart, feedback skipped on 3 of 4
questions each (in the fourth the button sat higher on the screen, clear of Next).

**Text sizes, share of visible characters at 390 px.** Genus sheet: 12 px 62%, 14 px 31%, 16 px 5%. Genera: 12 px
23%, 14 px 64%, 16 px 12%. Achievements: 12 px 65%. About: 16 px 96%.

**Help length (words; box height / scroll height in px).** Home 43; Genera 98; Quiz 424 (422 / 921); Custom quiz 239;
My progress 779 (422 / 1,675); Leaderboard 79.

**Token contrast (light Depth / dark Depth).** Ink on background 14.3 / 15.6; muted on background 4.96 / 7.52; muted
on surface-2 4.55 / 5.93; accent on surface 5.84 / 8.48; good on surface 5.1 / 9.5; bad on surface 5.95 / 7.7; line
on surface 1.39 / 1.43.

**axe-core on learner pages.** Corals at 390 px light, 360 px dark and 1280 px: only `heading-order` on Look-alikes,
and at 1280 px two 22 px-tall citation links on About. Fish at 390 px: `heading-order` on three pages and
`aria-prohibited-attr` on 61 tiles of My progress.

**Start-up weight, for context.** The files Home needs before it draws are about 500 kB gzipped in the unminified
checkout (the deploy minifies scripts, so the live figure is lower; I did not measure it). The loading bar and the
"only the first visit is this slow" line after 6 s are good practice for that wait.

**Screenshots referred to (in `work/09/shots/`).** `m-tour-a`, `m-tour-b`: the eight tour steps, a white bubble over
a dimmed Home with the target outlined. `m-quiz-a`: question, wrong-answer feedback with the two photos stacked,
More open, right-answer feedback under an achievement toast. `l08-tour5`, `z08-tour5`: the sign-in step in landscape
with its button row cut off at the bottom edge. `m-small`: the quiz at 360 × 640 and 320 × 568. `m-r`: the quiz at
150% and 200% text. `m-p07`: enlarged photo, glossary pop-up, report form, settings, the long help on My progress.
`m-ad-a`, `m-ad-b`: four administration views.
