# Home, quiz first: inventory and three mockups (REE-488, step 1)

Study, design only (REE-488 step 1; no app change). Pierre, 2026-12-11 14:05 Manila: «il faut pas que la première étape
ça soit learn … j'ai envoyé le jeu à un dive master qui n'a pas fait IMR … il est jamais rentré dans le quiz parce qu'il
est rentré dans learn et il est rentré dans les fish basics … il faut mettre en avant le quiz, parce que c'est ça
l'élément central de l'app. Et la partie learn … elle est là en support». 14:07: «En fait c'est vrai pour tous les
joueurs, incluant IMR. On ne va pas faire de page d'accueil spécifique pour les RAs de IMR (du moins pas encore)». So
there is one Home for every player, IMR RAs included. The mockups are in
[`proto/home-quiz-first.html`](../../proto/home-quiz-first.html) (`?m=a`, `?m=b`, `?m=c`; `&theme=dark`).

**Status: waiting for Pierre's pick (A, B or C).** Step 2, the build, follows his choice. It uses one code path for
every subject (rule S1).

## 1. What a new player meets today

How this was checked: Playwright Chromium on a 390 × 844 phone, an empty browser, light theme (fish also in dark),
photos from the site's photo host, every other host blocked (the sheet included, rule D1). I played `main` at
`0f9b7d6e` and PR #1909's head at `4ecae4e9` (REE-475, open: it removes the level question and adds the basics offer).
I tapped through as a new player who is not from IMR: "I'm new" on `main`, "No" to the IMR question on #1909.

### Home and the navigation, in screen order

| Place | Corals | Fish | Sea slugs |
| --- | --- | --- | --- |
| Header | Logo, 🏆, Tools (hammer), Sign in, ?, ⚙ (the subject chip steps aside on Home) | same | same |
| Home row 1 | Subject switch: Corals · Fish · Sea slugs (all three are open to everyone) | same | same |
| Home door 1, the primary door (rule U12, DESIGN.md "Home hierarchy") | Photo band, then the link "New to corals? Basics in 5 min ›", the title **Learn & practise**, then two buttons: **1 Learn** (outlined) and **2 Practice** (filled) | same, with fish words | same, with sea slug words <!-- effort-ok: the app's words, not an estimate --> |
| Home door 2 | Identify a coral: Coral ID Key | Identify a fish: Fish ID Key, *soon* | none (no key: the Learn door spans the whole row) |
| Home foot | Credit line | same | same |
| Tab bar | **Learn** · Practice · Identify · Progress | same | Learn · Practice · Progress |
| Learn tab | Opens on Genera, with the sub-tabs Basics · Genera · Look-alikes and a basics banner at the top | Families, same layout | Genera, same layout |

Home numbers the steps "1 Learn, 2 Practice", and Learn comes first in the tab bar. Both tell a new player to learn
before playing.

### Their first minute

- **`main` (what the dive master met).** The tour runs eight steps (nine on the fish, with its names step): which
  subject, how well you know it, where to switch subjects, "Two ways in", sign in, the games, your progress, help.
  For a player who answered "I'm new", the tour's last step has **"Fish basics (5 min)" as its main button**, with "Start
  playing" as a quiet link beside it. The main button opens Learn › Basics (`#fish/learn/basics`). This reproduces
  Pierre's account: the tour itself sends the new player into Learn. Home then says "1 Learn" too.
  <!-- effort-ok: the app's words, not an estimate -->
- **PR #1909.** The tour is still eight steps. The IMR question replaces the level question. Its last button is now
  "Start playing", which opens the quiz. There the basics offer comes first: «Start with Fish basics?», with "Fish basics
  (5 min)" as its main button and «Nah, I know it all already 😎» as the second. Then come the four first family cards,
  one Next each, then the first photo. That is about 13 taps before the first question: 8 in the tour, 1 on the offer
  and 4 on the cards.

## 2. Three mockups

### What all three share

- **The tab bar puts the quiz first:** Quiz · Learn · Identify · Progress. "Quiz" names the games' section, which
  is called Practice today. Its sub-tabs stay as they are (Quiz, Custom quiz, Duels, Memory).
- **A welcome card replaces the eight-step tour.** It shows the subject, then PR #1909's IMR question in its own words,
  then **Start the quiz**, with a "Sign in" link for a player who already has an account. The sea slugs do not ask the
  IMR question (as in #1909). The removed steps were where to switch, "Two ways in", sign in, the games, progress and
  help. Their content stays in each page's ? help, and the sign-in card at 20 answers stays. The welcome card's first
  question is a forced choice, like the tour's.
- **The basics offer of #1909 stays as it is.** It comes at the quiz's start, before the first cards, with the same
  words and the same buttons, and «Nah, I know it all already 😎» goes straight to the first cards. Learn › Basics
  stays, and the offer's footnote ("Learn › Fish basics, any time") still holds. None of the mockups adds a second way
  to the basics.
- **Learn always leads back to the quiz.** Learn's pages get a button above the tab bar ("Quiz on these families").
  The comparison page already has a button like it (`.cmpfab`, DESIGN.md).
- **There is one Home for every player.** An IMR RA meets the same Home and the same welcome card. Answering "Yes" to
  the IMR question changes what the quiz brings first (the IMR course's units and names, the first cards' "Open all"
  box), exactly as today. Nothing else differs.
- **Taps to the first question:** about 8 in each mockup (3 on the welcome card, 1 on the offer, 4 on the cards),
  against about 13 with #1909. On `main`, the dive master never got there.

### A · One big Play door

Home (`?m=a`): the subject switch, then one large card with the photo band (marked "Which family?"), **Name the reef
fish**, one line and a full-width **▶ Play the quiz**. Under it are the quiet link "New to reef fish? Basics first, 5 min <!-- effort-ok: the app's words, not an estimate -->
›" and three small support tiles: Learn, Identify and My progress. The credit line comes last. Everything fits on one
screen at 390 × 844. On the sea slugs there are two tiles (no Identify).

First minute: the welcome card over Home, then the quiz (the offer, the cards, the first photo). If the welcome card is
closed without an answer (Escape), Home shows one bubble on Play, "Start here", placed under the button, never over it
(rule U9).

- **For:** it is the closest to today's code. `home.js` keeps its band and its subject row, and the two doors become
  one Play card and three tiles. Home stays in load tier 1, so it is still the fast first screen on the field station's
  slow line (ARCHITECTURE.md, load order in tiers). One obvious action, with Learn, Identify and My progress in view.
- **Against:** on every visit, Home is still one tap before the quiz. The support tiles are small, but Identify is still
  one tap away (the tile or the tab), as today.

### B · The app opens on the quiz

There is no Home page (`?m=b`). The clean address opens the current subject's quiz. The subject is switched with the
header's chip on every page. The credits move to the ? help's last line, which already links About and credits.

First minute: the welcome card over the blurred first photo, then the offer, the cards and the question. On later
visits the player lands on a question, with no tap.

- **For:** it makes the strongest statement that the quiz is the app, with no tap to it on any visit.
- **Against:** the first screen becomes the quiz, which loads in tier 2 with its photos. On the field line, Home's
  tier-1 screen is why the app shows something fast today, so the first visit would wait longer for its first screen.
  The subject switch is no longer in view: three subjects open to all hide behind a chip after the first visit. An RA
  who opens the app to identify a coral on ReefCloud lands on a quiz question every time. Rule U12 (Home = doors) and
  the Home sections of DESIGN.md and the front-end spec go entirely.

### C · A session Home

Home (`?m=c`): the subject switch, then a session card. Its kicker reads "Your first quiz" and its title "10 photos, 4
families". It shows the four families in play with their photos (today's first cards' photos), a 10-cell trail and a
full-width **▶ Play**. Under it are the other games as chips (Custom quiz, Look-alike duels, Memory), then a list,
"Help while you play": Fish basics (5 min), the families, Identify a fish. The credit line comes last. <!-- effort-ok: the app's words, not an estimate -->

First minute: as in A. A returning player sees where they are on the session card: the families in play and their
last answers.

- **For:** it gives the quiz its context (what is in play, what comes next) and shows the other games. Learn reads
  plainly as support ("Help while you play").
- **Against:** it is the most new UI. The session card reads the model's state (the units in play, the trail), and
  "10 photos" brings in a session with an end, which the quiz does not have today: that is a change to how the game
  behaves, so it is Pierre's choice. There is more on one screen, against rule U1 (declutter). It is the slowest to
  build and to test at every size.

## 3. Recommendation

**A.** It is the smallest change for the effect Pierre asked for: the quiz is the one big action on Home and first in
the tab bar, the welcome card takes a new player to a photo in about 8 taps, and Learn becomes support. It keeps
today's fast first screen and the visible subject switch. B's open-on-the-quiz could come later as a ⚙ option for
players who never use Home. C's session card is worth a study of its own if Pierre wants quiz sessions with an end.

What the build changes (step 2, after Pierre's pick):

- **Rules and docs:** rule U12 and DESIGN.md "Home hierarchy", where the Learn door is primary today (Pierre's 14:05
  words are the change; record it in a decision and in the ledger). Also the Home and tour parts of
  `docs/spec/front-end.md`.
- **Code:** `home.js` and `home.css`, the order of `index.html`'s tab bar and `MODES`, and `tour.js`, which becomes
  the welcome card. The basics offer and the IMR question are reused from #1909, which is to merge first.
- **Tests:** `pages.smoke.js` (Home fits one screen at 360 × 640, the tour, `newPlayer`), the fish and sea slug smokes,
  and a check that the basics offer and its skip still lead to the first cards.
- **Words:** Home's words per subject come from `UNITS`. Counts like "0 of 28" come from `slateGenera().length`, never
  typed in (rule U8).

## 4. Not proposed here (observations)

- **The four first cards.** The four family cards between the offer and the first photo are the longest part of the
  first minute left. How many to show is a learning question (`docs/rules/learning.md`), not a Home question, so it is
  out of scope here.
- **The mockup's photos.** They are real photos from the site, drawn without their credit lines. The app keeps each
  photo's credit (rule P5).
