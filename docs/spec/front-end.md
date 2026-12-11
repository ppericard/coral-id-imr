# Front end: pages, routing, settings

The player's app (`index.html` and its scripts): its addresses and pages, the helpers every page shares, the ⚙
Settings and the install card. This is the specification of what the code does now; why each part was decided is in
the PRs and [docs/decisions/](../decisions/README.md). The other parts of the front end each have their spec:
[model.md](model.md) (the learning model), [quiz.md](quiz.md) (the quiz's questions, feedback and games),
[achievements.md](achievements.md) (achievements and the leaderboard), [basics.md](basics.md) (the Lab and the basics
modules), [service-worker.md](service-worker.md), [cards.md](cards.md) (the cards and prompts around a game). The load
order, the photo sizes and the start-up are in [ARCHITECTURE.md](../ARCHITECTURE.md) "Overview"; the subjects in
"Subjects"; the look in [DESIGN.md](../DESIGN.md).

## Addresses and routing (`app.js`, `core.js`)

Hash routing in `app.js` `route()`. Sections and their tabs are declared once in `MODES`.

**Addresses**: `#<section>/<page>[/<thing>…][?<filters>]`, in the words on screen, lower case, joined by `-`
(`#coral/learn/genus/Acropora`, `#coral/learn/look-alikes/A/B`, `#coral/learn/compare/A/B`,
`#coral/practice/duels/A/B`, `#coral/identify/key?form=B&box=B1`, `#tools/anatomy`, `#leaderboard/achievements`). Home is
the clean URL (the logo's `href="./"`). The scheme comes from [the URL scheme study](../reviews/2026-11-05-url-scheme-study.md)
3.2, with the corals' prefix added on 2026-12-01 (REE-256).

**Every subject puts its prefix first** (`core.js` `SUBJECTS` `hash`: `coral/`, `fish/`, `seaslug/`: `#coral/practice/quiz`,
`#fish/learn/families`, `#fish/progress`, `#seaslug/identify/key`), on the pages of the sections that follow the subject
(`ROUTE_SUBJ`: Learn, Practice, Identify, My progress; the leaderboard, the Tools and About carry none); its units'
words come from `SUBJECTS` `one` / `many`. Opening a prefixed address brings that subject on screen (`setSubject`), or
the corals' page for a player who may not open it (`subjOpen`); switching the subject rewrites the address
(`setSubject`). A page of those sections has no address without its prefix (`#practice/quiz` opens no page: an old
address, below). The corals took theirs on 2026-12-01 (Pierre, 13:45: «En alpha on s'en fout de perdre des anciens
liens»); the admin's addresses carry the same prefix (`#coral/inbox/todo/reports`).

**Page keys.** Inside, the code names a page by its page key (`units`, `sheet-coral:genus:Acropora`, `cmp|A|B`,
`cmp-A|B`, `quiz-duel|A|B`, `idkey|form=B;box=B1`, `lab-anatomy|arr|x`): the vocabulary of `MODES`, `SUBJECTS` `pages`
and the answer modes, which the sheet parses and which do not change. A page every subject has is named for the
concept, never for one subject's rank (rules S1 and W3; Pierre, 2026-12-03 06:10 Manila, «Est-ce que ce sont bien des
noms adaptés au niveau de généricité du concept qu'ils manipulent?»): `units` is the list of units (the corals'
genera, the fish's families, the sea slugs' genera) and `sheet-<unit id>` a unit's sheet. The address keeps the
subject's own words (`#coral/learn/genera`, `#fish/learn/families`, `SUBJECTS` `one` and `many`), as the screen does. `core.js` `routeOut` (key → address) and `routeIn`
(address → key; the filters split off the raw hash before each segment is decoded, so a separator inside a thing stays
in it) translate, and nothing else does: `app.js` `hashNow()` (the key on screen), `hr(k)` (a link; the first subject
that has the page when the one on screen does not), `hrFull`, `go(k)`. `tests/routes.test.js` checks every key both
ways and that no address is typed in the app's code.

**Old and unknown addresses** are not translated (rule W3): an address whose first segment is a section opens that
section's own page (`ROUTE_FIRST`: `#learn/…` the Genera list, `#practice/…` the Quiz, `#tools/<no tool>` the Tools
page), any other opens Home, and the address is replaced. The former forms (`#g-…`, `#quiz`, `#key`, `#k-…`, `#l-…`,
`#key-imr`, `#tips`, `#quiz-course`, `#credits`, `#lab-<graduated tool>`…) all open Home. So do the corals' addresses
of before 2026-12-01, which had no prefix: `#learn/genus/Acropora` opens the Genera list (at `#coral/learn/genera`),
`#practice/quiz` the Quiz, `#progress` My progress, with no error and no redirect to the page they named.

**Page names.** The page name logged and used for the photo sizes is the address's section and page (`core.js`
`pageName`: `learn.units`, `learn.sheet`, `practice.duels`, `identify.key`, `tools.anatomy`, `fish.practice.quiz`; the
page of a rank is named for the concept, the same for every subject: `fish.learn.sheet` is a fish family, genus or
species sheet alike). The rows already in the sheet's Pages tab under the former names, `learn.genera` and
`learn.genus`, were renamed once by the sheet script (`ONCE_` `pagenames`, the subject's prefix kept); nothing reads the
former names.

## The pages

- **Home** (the clean URL; `home.js`, `home.css`): the quiz first and central (REE-488 step 2, [decision](../decisions/2026-12-11-home-quiz-first.md)),
  the same for every player: one Play door, three support tiles under it, all in one screen, and one credit line
  (`.hcred`: "By Pierre Pericard · for IMR · Credits", linking `#about`). The Play door (`.hdoor.play`) holds a band of
  photos marked with the quiz's question ("Which genus?", `.hdask`), the title ("Name the corals"; `UNITS[id].door.play`),
  one line and **Play the quiz** (`.next.hdplay`, the page's one filled button, the whole width of the door), which opens
  the quiz. The support tiles (`.hsup`) are Learn, Identify and My progress (Identify shows the current subject's tool;
  a subject with no key built, the sea slugs, has no Identify tile and two tiles across the row, `.hsup.two`). The door
  hugs its content: its photo band takes the height the screen leaves above the phone tab bar (at most 28% of the screen on
  phones), and the credit line stays at the foot. Under the Play button, a quiet centred line leads to the subject's basics module ("New to corals? Basics first,
  5 min ›" to `#coral/learn/basics`; "New to reef fish?" on the fish: `UNITS` `basics` `ask`), only while the module is not
  done (`app.js` `basicsDone`, `basicsDue`), the player has fewer than 50 answers (`home.js` `FEW`), and their record does
  not say "I had the IMR coral course" or "I know corals well" (the former level question; an IMR yes counts). The quiz
  offers the basics first to every new player all the same (`quiz.js` `basicsOfferShow`). The phone tab bar and the
  header's tabs put Quiz first (Quiz, Learn, Identify, Progress). A first visit opens the welcome card over Home
  ([cards.md](cards.md#the-welcome-card)). Home's door is drawn
  before the data is in ("Load order in tiers" in ARCHITECTURE.md "Overview").
- **About and credits** (`#about`; `home.js` `viewAbout`, tier 1): who made it, the IMR course content, the photos and
  their licences (each photo keeps its own credit), References (works cited by page or link: the Coral Finder book is
  cited there, never credited as a source of the content), privacy (links `privacy.html`) and Send feedback. The page
  bar names it with a Back button (`ctxBar`). Reached from the Home credit line and from the last line of the ? help on
  every page (`helpEnd()`: About & credits · Privacy · Send feedback). There is no page footer.
- **Delete my account** (`#about/delete-account`, then `/done`, page keys `delete-account` and `delete-account|done`;
  `sync.js` `viewDeleteAccount`, tier 1): a discreet page where a player deletes their own account and all their data,
  linked from About › Privacy and `privacy.html` only. Signed in: what is deleted in plain words, the account's code
  (checked on the device first, so a wrong one never reaches the sheet), then a second step ("Yes, delete everything" /
  Cancel); POST `{selfDelete, dname, dpin}` (`Code.gs` `selfDelete_`: everything deleted, the Removed tombstone only; 3
  tries per name and 30 in all per 6 hours); then `signOutClear(true)` (the device signed out and cleared, with every
  report this account queued and the name typed for reports) and the `/done` page. Signed out: how to delete an account.
- **Learn › Basics** (`#coral/learn/basics`, `#fish/learn/basics`, `#seaslug/learn/basics`): Coral basics, Fish basics and
  Sea slug basics, step 0 of the Learn path,
  the first Learn tab ("Basics" on phones): [basics.md](basics.md).
- **Learn › Genera** (`#coral/learn/genera`): the genera grid (lecture-group order by default, a slate order toggle), Photos
  or ID tips view; its first block is the basics card ([basics.md](basics.md#one-engine-one-content-per-subject)). Lecture group
  titles are `.gtitle`. **One list page for every subject** (`learn.js` `viewList`, rule S1; the one-engine study §5 step 9):
  the frame (the lead, the grid, the foot, the redraw, the packing of the groups) is shared, and what differs is the
  builder `LIST_BUILD` picks by the data shape the subject declares (`SUBJECTS` `flat`): `flat` (the corals: the IMR slate in
  the lecture's groups or the slate's order, the search, the family filter, Photos | ID tips, the Coral Finder's other
  genera folded under the list) and `tree` (the fish and the sea slugs: the key's groups, or a block per unit of the rank
  `UNITS listBy` names, or one block; the opt-in sets; no filter), each with the same six members (`lead`, `grid`, `blocks`,
  `foot`, `bind`, `after`); `tests/listbuild.test.js`. **Every sheet** (the corals' genus sheet; a tree's family, genus and
  species sheets) is drawn through one frame, `sheetPage`, and shares its report line, its "More details" fold, its first
  photo's button, its IMR cues box and its look-alikes section (`sheetRep`, `moreDetails`, `heroBtn`, `cuesBox`,
  `looksSection`; step 10, `tests/sheetparts.test.js`). Its sections are the parts its subject declares, in their order
  (`app.js` `UNITS` `sheetParts`: the corals' `genus`, the tree subjects' `family`, `genus` and `species`), which
  `sheetBody` draws from the sheet's builders of those names; a declared part with no builder throws, and a builder
  that returns `null` (a part this sheet does not have, such as a species' `phases` with no cited phase) gets no line. **A unit's card on a Learn list** (the ID tips view here, the fish families and the sea slug
  genera, `learn.js` `viewList`): one shared builder, `idtips.js` `listCard` (rule S1; the subject's own line under the
  name and its notes are its arguments), on the `.lcard` surface (DESIGN.md "Components"). The whole card opens the
  unit's sheet (Pierre, 2026-11-20): one link, the unit's name (`a.tipsheet`), stretched over the card, a chevron, no
  "Open the sheet" line; its cues without their heading or source (`tipsList` `bare`), which the sheet shows (rule C2);
  its photo opens the sheet, never the photo viewer (the sheet's photos enlarge, with their credits: rule P5). Links in
  the notes (the corals' Compare pairs) and glossary terms sit above the stretched link. The Photos view's cards
  (`card()`) were whole-card links already. `#coral/learn/genus/<Genus>` is the genus sheet: right under its photo, before the ID tips, the plain
  sentence (`plainLine()`); once the player has seen the genus, a line at the top gives their level on it and what it
  still needs (`myProg()`, the same text as the My progress tooltip).
- **Learn › Look-alikes** (`#coral/learn/look-alikes`, every subject): a deck of pair montages (`classics()`, `montage()`) over
  the pairs the subject's `UNITS` `deck` gives: the corals' classic pairs (about 20: `isClassic`), the fish's and the sea
  slugs' declared pairs (each carries its source line, `lsrc`: the IMR presentation's slide, the Sea Slug Forum, Nudi
  Pixel, a paper; `srcTag` names it as the data gives it). `#coral/learn/compare/A/B` is the pair comparison, which accepts
  Millepora and the bonus genera for the corals (`UNITS` `inGame`). The corals' two photos come from `model.js`
  `photoPair`, which the quiz's mix-up montage ("Your answer, same view", `quiz.js` `answer`) also uses: the same growth
  form first (searched in every photo of both lists; `x` matches nothing), then nearest the front, then the nearest zoom
  level; with no same-form pair, the best pair among the first 6 of each list. A subject with one view (`SUBJECTS`
  `views`: the fish, the sea slugs) shows one photo a side: the admin's pick (`curation.json` `<subject>.mont`: `a`, `b`,
  its `v` a phase, adult by default; `hide` keeps the pair off the deck) else the first adult photo. Compare's columns
  read each unit's own tips under their label (the IMR cues, the sea slugs' marks, each naming its source: `tipsLabel`);
  a unit with none says so and shows no summary as tips. What a subject adds (`UNITS` `cmp`: the corals' tag, group line and
  Coral ID Key criteria box; the tree subjects' own line) is declared there. Above the columns, the tell-apart line of the
  pair with its source where a record has one (`quiz.js` `pairText`: a fish pair's IMR lines, a sea slug pair's lines,
  the corals' lecture lines). The answer's "Compare them" link follows `SUBJECTS` `pages`.
- **Practice › Quiz** (`#coral/practice/quiz`, tab "Quiz"): the adaptive photo quiz, with typed answers and duels slipped
  in. Its page key and answer modes keep the name `quiz` (answer modes `quiz|…`, which the sheet parses):
  [model.md](model.md), [quiz.md](quiz.md).
- **Practice › Custom quiz** (`#coral/practice/custom`, `#coral/practice/custom/play`; tab "Custom quiz" at every width):
  [quiz.md › Custom quiz](quiz.md#custom-quiz).
- **Practice › Look-alike duels** (`#coral/practice/duels`; "Duels" on phones; every subject): its answers neither extend nor
  break the run of right answers and never earn Sharp eye (`progress.js` `achRunIn`).
- **Practice › Memory** (`#coral/practice/memory`, every subject, from `proto/pairs.js`; [decision](../decisions/2026-11-19-memory-every-subject.md)):
  flip two cards, a pair is two photos of one unit. Its units (`memoryGenera`) are only those the player has unlocked
  (`unlocked()`, rule L4), fewer than the grid holds when fewer are, never two of one label (`choiceNames`); "Look-alikes"
  seeds the set with a unit and the units that look like it (the corals' data look-alikes, the other subjects' declared
  pairs, `UNITS` `pairs`). How a pair is made is declared by the subject (`UNITS` `memory`, a kind `MEMORY` holds in
  `proto/pairs.js`): the corals' `views` (a colony photo and a corallite photo of the genus, the bonus genera not used),
  the fish's and the sea slugs' `photos` (one view per unit: `memoryPhotos`, two different observations, rule P4, the
  second photo showing the unit differently from the first, by this order: another species, a juvenile beside an adult,
  any other observation; the photos the draw's own, `labShots`). A unit with fewer than two observations in play is left
  out. Nothing is named before the pair is found; then its name, the photo's species, one ID tip with its source and the
  report button. Memory records nothing for any subject: no answer, no progress, no log row, no rules version
  (`tests/pairs.test.js`, `tests/memory.check.js`).
- **Identify › Coral ID Key** (`#coral/identify/key`; `proto/idkey.js`): a tolerant ranking by clues, its state in the
  address (`#coral/identify/key?form=…&box=…&not=wall.plo`). The results page shows one suggested question (two on tablets
  and desktops, `nextChecks()`) with big Yes / No buttons showing the count and photos of the genera on each side: Yes
  adds the clue, No adds a `not` clue (genera WITH the feature count one clue off, never hidden; a removable chip
  "No: …"), Can't tell shows the next best question (not saved). Its photos are in "Photos per context" in
  ARCHITECTURE.md.
- **My progress** (`#coral/progress`): first the player's card (`badge()`, [achievements.md](achievements.md#the-badge)),
  above the board on phones and tablets, at the top of the side column on desktops; then the board (Slate by default,
  `reefid-sync-pview`), the level counts, Review first, Your tricky pairs, and the Slate / Photos / Groups switch at the
  very bottom. **Your tricky pairs** (`progress.js` `trickyPairs`, `trickyHTML`; the name study's (f),
  [decision](../decisions/2026-11-19-tricky-pairs.md)): the pairs of units the player mixes up most, from their own
  record only (`core.js` `pairConf`, both directions): a pair counts once mixed up `TRICKY.MIN` (2) times, ranked by its
  own mix-up rate shrunk toward 0 by `CONF.W` offers (mixed up / (offered + 8)), so a pair the player now tells apart
  sinks; ties, more mix-ups first; `TRICKY.N` (3) at most; never a pair with a mystery tile. Each chip reads "A ↔ B · 3
  of 5" (mixed up, offered together) and links to the pair's comparison where the subject has that page (`cmp`: the
  corals), a plain chip elsewhere; no section without a pair. Read only: the draw, the model and the score never see
  it. A unit never met (no card, no answer, not opened by Open all) is a **"mystery" tile** for every player of every
  subject, whatever they said at the first launch: `progress.js` `mysteryOf`, a "?" in place of its name, with no cover, no link and no tooltip
  naming it, on every view; the slate keeps its number, its tooltip naming the unit's own rank (`mystT`); display only.
  The grid holds the slate's units only; each opt-in set at another rank (the fish scientific genera and species) is
  its own section under the view (`boardParts`): its units met always, its "?" tiles only while the set is on. The
  tiles show a mini ring and % ([model.md › Progress scale](model.md#progress-scale-and-mastery-levels)); Millepora and
  the bonus genera have their own places ([quiz.md › Bonus genera](quiz.md#bonus-genera)).
- **Leaderboard** (`#leaderboard`) and **Achievements** (`#leaderboard/achievements`):
  [achievements.md](achievements.md).
- **Tools (Lab)** (`#tools`, `#tools/<id>`): the prototypes, `proto/lab.js` hub: [basics.md](basics.md#the-lab-protolabjs).
- **Live** (`#live`, `#live/host`; `live.js`): a live game's join page and the trainer's page:
  [sync.md › Live games](sync.md#live-games).

Phone tab labels (`.wide` / `.narrow` in `MODES`): "Basics" for the basics tab and "Duels" for Look-alike duels, so
the four Practice tabs (Quiz, Custom quiz, Duels, Memory) fit 360 px without scrolling.

## Shared helpers (`app.js`)

- `build()`: `structuredClone(RAW)`, then `applyCuration()`, `applyForms()`, `applySlots()` into `DATA` (also for the
  extra genera `x`).
- `applyCuration()` (`core.js`) applies `curation.json` on top of `data.json` (cover, featured order, hide, move, add
  candidates, not-this-genus, exclude, crop, 2-level genera, book switch, `single`) and drops the coral skeleton photos
  (`data.json` `skel`, rule P6): [data.md](data.md#curationjson-pierres-choices).
- `applySlots(d, c, {picks, autoq})` (`core.js`): the photos per context into `g.sl[view]`, the first 3 featured
  ("Photos per context" in ARCHITECTURE.md). The admin mirrors it (`autoOrder`).
- `curRefresh()`: a tab left open re-reads `curation.json` when it comes back into view (if the last check is over 5
  minutes old) and every 30 minutes while visible; a change applies at the next screen (`route()`), never mid-game.
  Skipped with `?draft`. Start-up never waits for `curation.json` when a kept copy exists (`CUR_KEPT`).
- `pageHelp()`: moves the intros into the "?" help box on every render (a MutationObserver on `#view`). The help box
  always ends with `helpEnd()` (About & credits · Privacy · Send feedback), so the ? shows on every page, even one
  without explanations (`resetHelp()`).
- `shownGroup()`: places a starred genus in the lecture group of its look-alikes (display only; `core.js`
  `lectureGroup`). `starNote()` names a starred genus's references on its card ("★ look-alike of …": `core.js`
  `starRefs`, the surveyed look-alikes in that group); the opening of genera reads the same references, which `build()`
  writes on the genus's record as `after` (`core.js` `starAfter`; `model.js` `openPick`, `core.js` `afterWaits`: a ★
  genus opens only once they are met; LEARNING.md "Starred genera after their reference").
- `GX(n)`: a genus looked up in both the IMR genera (`DATA.gen`) and the extra Dauin genera (`DATA.x.gen`: the Coral ID
  Key, their sheets, Millepora and the bonus genera in games).
- **Game genera, defined once** (`core.js`; no genus-specific case in code): `BENTHIC` = `['Millepora']`, `BONUS` (the
  bonus genera), `slateOf(d)` (the slate) and `gameOf(d)` (the slate and the bonus genera: every genus a game can ask),
  for the app, the admin (whose `DATA.gen` also holds the `x` genera: a genus of `d.x.gen` is never a slate genus by its
  key in `d.gen`) and the tools (`tools/genera.py` reads the two lists and `CAP.sheet` from `core.js`: `game_genera`,
  `key_only`, `cap_sheet`). The other genera of `data.json` `x` are **Key-only**: Identify › Coral ID Key and their
  sheet, never a game. `tests/genera.test.js` checks that the JS and Python sides agree.
- `slateGenera()` (`app.js`, the subject's `UNITS` `slate()`; for the corals `slateOf(DATA)`): the units the games teach
  and the progress counts, "the slate" in the code. For the corals, the IMR coral slate's genera (`DATA.gen`, in
  data.json order) and `BENTHIC` (Millepora: a hydrozoan, so not on the IMR coral list, but on the IMR benthic slate,
  taught in the benthos lecture, and common at Dauin and in ReefCloud photos). Used by the draw (`pool()`), the opening
  of genera (`introLeft`, the open-all offer), My progress's tiles and counts, the IMR slate score, the sync summary's
  Learned and total, and `slateIdx`. The global % (the header pill, My progress's ring, the achievements, the sync
  summary's genera and %: the sheet's "By genus" columns and the leaderboard) counts `scaleUnits()` instead (`UNITS`
  `scale`; the corals: `gameOf(DATA)`, the slate and the bonus genera, rule L6), the slate for a subject without a
  scale. Millepora's data stays in `DATA.x.gen`
  (Coral Finder ID tips with pages, Research Grade game photos); `isBenthic(n)`. Its first-meeting card and its genus
  sheet carry `BENTHIC_NOTE` ("Not a hard coral and not on the IMR coral list, but it's on the IMR benthic slate…");
  the Slate view of My progress marks it **F** (after the starred genera), the Groups view gives it its own **F** row.
  The Genera page and the Lab tools list `DATA.gen` only (Millepora stays in the folded extra-genera line there).
- `MQ`, `isPhone()`, `isStacked()`, `tabH()`: the 3 size classes and the phone tab bar's height.
- `fitStage()`, `fitTiles()`: size the games to one screen. On phones and tablets, with one row of photos, `fitStage`
  gives the quiz stage all the height the question and answers leave, sized before the photos load (no layout shift); a
  photo close to the box's shape fills it (class `.cov`, object-fit cover), the others show whole. On desktops it picks
  the grid of views from the photos' shapes (`data-r` from data.json `ar`, written by `tools/apply_ratios.py`, also run
  by the approved-photos Action; 4:3 when missing). `flag.js` (admin ⚑) hides its button when its photo leaves the page
  and follows it on resize. `fitTiles` honours `data-minw` (the phone progress wall: the names stay readable, the wall
  may scroll).
- `IS_ADMIN`: true in Pierre's admin browser (the token vault present); gates Pierre-only controls.
- The full-size photo viewer (`zoom.js`, tier 1, right after `app.js`): `lb` (the `#lightbox` element), `lbClose` (the
  open viewer's close), `VIEW_LABEL`, `ZOOMI` (the enlarge mark), `ZHINT_KEY` and `zoom(list, i, opts)`. At load it
  registers one listener, `popstate` (Back closes the open viewer); the viewer's own `keydown` listener is added each
  time one opens. No other script listens to `popstate` (`tests/tiers.test.js` checks it).
- The ID tips and their sources (`idtips.js`, tier 1, after `gloss.js`): `tipsList` (the short ID tips, or the
  summary), `notesList` (the lecture notes of the genus sheet), `tipsText`, the content editor's sources (`esrcHtml`,
  `esrcTag`, `critRef`; rule C2), `altName` (a name's other spelling), and the Learn list's `listCard`, `tipsHead` and
  `tipCard`. Declarations only: nothing runs at load.

## Settings (⚙, `index.html` and `app.js`)

No Subject row (the subject is switched on Home and in the header: "Subjects" in ARCHITECTURE.md). A row of one
subject only carries `data-for`; every opt-in row is `[data-optin=<k>]` with `data-on` buttons (`showBon`): Bonus
genera for the corals, Scientific names for the fish. The rows:

- **Photo size** S / M / L (`#sizerow`), shown only on the pages where it means something (`SIZE_PAGES`: Genera, the
  genus sheet, Compare, the Coral ID Key and two Lab tools), remembered per page (`reefid-sync-size`, by page name;
  default M, S on Genera); each page reads `:root[data-size]`.
- **Photo quality** Auto / Saver / Full (`reefid-photo-q`): "Photo quality setting" in ARCHITECTURE.md "Overview".
- **Non-IMR genera** On / Off (`#xrow`, on the Coral ID Key only): the Key's switch for the extra Dauin genera
  (`reefid-idkey-x`, on by default).
- **View** Admin | User and an **Admin page** link: only in the browser holding the admin token.
- **Leaderboard** On / Off (`reefid-sync-board`, synced with the progress, default On: name, progress and Elo on
  `#leaderboard`; Off is sent with the next sync): [achievements.md](achievements.md#the-leaderboard).
- **Bonus genera** On / Off (`#bonset`, `Q.bon` in `reefid-sync-coral-quiz`; off until the player accepts the offer):
  [quiz.md › Bonus genera](quiz.md#bonus-genera). On the fish, **Scientific names** (`data-optin="sci"`).
- **Theme** Light | Dark (`reefid-sync-theme`, light by default).
- **Colour-blind** On / Off (`reefid-sync-cvd` → `:root[data-cvd]`: blue and orange instead of green and red; the right
  answer is also filled and the wrong one dashed, since dark blue is close to the accent).
- **Colours**: Lagoon / Ocean / Seagrass / Twilight / Depth, swatches named under each (`reefid-sync-palette` →
  `:root[data-palette]`, **Depth by default**; the old `reef` value falls back to Depth).
- **Install the app** (`#instrow`, hidden in the installed app): below.

A small inline script in `index.html` applies the theme, palette and colour-blind mode before the first paint. There is
no "Photos from Dauin / PH / All" setting, and none is to come back.

## Install the app (`install.js`)

Phone players are nudged to install the app (an icon on the home screen) instead of opening a link in the browser.
`installNudge` offers one card (`installCard`, `cardShow` kind `feature`, `.unlock.install`, the app's icon in the
medallion) on a touch screen (`pointer: coarse`), from the 3rd visit (`INSTALL.VISITS`; a visit is a load 30 minutes or
more after the last, `installVisit`) or once 10 answers are played in any subject (`INSTALL.ANSWERS`, `answersAll`: a
full session trail), whichever comes first. It comes on Home at a calm moment, like `progress.js` `subjHello`: never
over a quiz question; signed in, after the visit's first sync (`noticeLater`); spaced from the other prompts and never
with another card (`quiz.js` `promptOk` / `promptMark`).

- Android Chrome and its family: the `beforeinstallprompt` event is held (`preventDefault`, no bar of the browser's
  own) and the card's **Install the app** calls its `prompt()`.
- iPhone and iPad Safari (`installIos`: no prompt API): the steps (Share, or ••• first on a recent iPhone, then Add to
  Home Screen, then Add) with Safari's icons inline (`INSTALL_ICONS`).
- Any other browser: no card.

The card closes for good however it closes (but by leaving the page), and never shows once installed (`appinstalled`,
an accepted prompt, or the app opened standalone: `display-mode: standalone` or `navigator.standalone`) or in the
installed app. The device record `reefid-install` (`{n: visits, t: last load, x: closed, in: installed}`) stays on the
device and is never cleared at sign-out: it is about the device, not the player. An iPhone's home-screen app has its own
storage apart from Safari's, so Safari cannot know it was installed: its card is closed for good by its button.

⚙ Settings keeps an **Install the app** row (`#instrow`, hidden in the installed app): the browser's prompt at once where
there is one, else the card (the steps, or the browser menu's Install app / Add to Home screen) without marking
anything. Nothing new is logged: the `load` event's `st` already says whether the app is installed.

Tests: `tests/install.test.js` (the decision), `tests/pages.smoke.js` part `install` (390 px: an Android-like prompt
event, iPhone Safari, the installed app, the 2nd visit, a quiz question, the ⚙ row).
