# Progress sync and the sheet script

How a player's progress and answers reach the Google Sheet and come back, and what the sheet script does with them. This
is the specification of what the code does now; why each part was decided is in [docs/decisions/](../decisions/README.md)
and the PRs, the script's version history in [tools/sync/HISTORY.md](../../tools/sync/HISTORY.md). The rules that govern
it are D1-D9 in [rules/sheet.md](../rules/sheet.md); what is exposed and what protects it is in
[SECURITY.md](../SECURITY.md); the learning engine the replay runs is in [LEARNING.md](../LEARNING.md). The cards and
prompts the app shows around a game, some of them kept with the progress, are in [cards.md](cards.md).

## The parts

- **The app's side**: `sync.js` (signing in, saving, loading, merging, adopting a replay, sending events), the shared
  engine `core.js` (merges, the replay, the formats of what is stored), `model.js` (the player's model the progress
  feeds) and `progress.js` (the cards that tell a player about a change). `app.js` `SYNC_URL` is the address of the
  sheet script.
- **The sheet script**: an Apps Script web app, [`tools/sync/Code.gs`](../../tools/sync/Code.gs), in the Google Sheet
  "IMR Coral ID – RA progress" on Pierre's Drive. It answers the app's requests, keeps the answer log, replays progress
  from it, serves the photo statistics, the leaderboard and the admin's reads, and updates itself from GitHub.
  `Code.gs` is one file, generated and committed (REE-380): its own code is written in the parts `tools/sync/src/*.gs`
  (in the order of `tools/sync/src/parts.txt`), and `tools/sync_gs.py --fix` joins them, then the core block below
  ("The engine is the app's"), byte for byte; CI runs `--check`. The self-update installs that one file, as before.
- **Accounts**: a name and a 4-digit code, no Google account. The code only prevents accidental overwrites: it is not a
  password (SECURITY.md).
- **A local copy never talks to the sheet**: only the deployed site does (`app.js` `SHEET_SITE`); on any other address,
  `file:` or a webdriver browser the app asks it nothing, the photo statistics, leaderboards and achievements' shares
  included (`app.js` `LOCAL`; every request through `sheetFetch`, unless a test sets `window.SHEET_STUB`), so tests
  never reach the real sheet (rule D1, `tests/sheetoff.test.js`).

### Version gates and the floor

A feature that needs sheet script version N turns on only when the script's replies say `v` ≥ N (rule D4): a gate is a
`const X_SHEET = N` in the app's code. Gates stop at `core.js` `SHEET_FLOOR`, a script version already confirmed live:
it is set only to a version confirmed live (the sheet's Deploy log shows its deploy and a serving check OK; Pierre,
2026-12-02), never to the build's `VERSION`, because Pages deploys before the script updates itself. `sync.js` `sheetV` reads the script's version as at least the floor, also before any
reply, so a new device or an offline first launch plays today's rules. Answers are never sent trimmed for want of a
version ([answer.md](answer.md)). Every gate at or below the floor is deleted with
its old branch: `tests/gates.test.js` lists the gates and fails on one at or below the floor, or on a floor above
`VERSION`; `tools/sheet_version.py` never moves the floor. The floor is 245 (REE-256, the version that reads both forms of a
unit id): every gate that stood between 131 and 245 is gone, and with them the old-sheet fallbacks (rule W3), so this
file names none; a script older than 245 no longer works with the app.

### The code is never in a URL

A learner's name and 4-digit code are the whole login, so no request the app sends carries them in an address, where a
browser history, a proxy or the script's execution log can keep them (REE-371; [SECURITY.md](../SECURITY.md)). Every
other request that names an account already carries them in a POST body (`rname` / `rpin`, `ename` / `epin`, `dname` /
`dpin`, `lname` / `lpin`, `aname` / `apin`). The load was the last, a `GET ?name=&pin=` (`light`, the replay and the
held copy as further parameters): from `LOADPOST_SHEET` it is `POST {ld: 1, gname, gpin, …}` with the same parameters
as strings (`Code.gs` `loadPost_`, then `loadReq_`, which a GET's query reaches as well, so the two forms cannot
differ). `gname` and `gpin` are not `name` and `pin`: a script from before the form finds no `name`, answers `input` and
writes nothing (`tests/loadpost.test.js`).
- **The gate (rule D4).** `sync.js` `syncGet` sends the POST once `sheetV()` ≥ `LOADPOST_SHEET`, the GET below it. The
  version stored by an earlier visit is not proof either way (the script may have been replaced since, every device
  holds the old version at the moment of the deploy, and a script restored from a backup to an older version answers
  the POST `input`): a visit that has had no reply yet first asks `GET ?av=` with no name or code (`loadProbe`: the
  reply is `input` with `v`), once, and a probe that fails fails the load as any network failure, so a script that
  reads the body is never sent the code in a URL (rule W3) and one that does not never meets the POST. Only a script
  below the gate, or one that answers no version, is sent the GET.
- **When the floor passes `LOADPOST_SHEET`** (`SHEET_FLOOR` set to it or above, at least three days after the merge,
  above): the gate goes with its old branch, as every gate at or below the floor does. `syncGet` is the POST alone and
  `loadProbe`, `loadPairs`' GET and `loadPostOn` are deleted; in `Code.gs`, `doGet_` stops loading by name (a `GET
  ?name=&pin=` answers `input` like any GET with no known parameter) and `loadReq_` is `loadPost_`'s alone. That
  deletion is the PR's of whoever raises the floor, with its changes file; `tests/loadpost.test.js` then loses its
  GET cases, and its source scan (no `pin=` in a URL of the app) loses its one allowed line.
- **Nothing else keeps a URL with a code.** The admin page's old fallback GET (`?answers=1&name=&pin=`, for a script
  that answers `input` to the POST) sent the caller's code in a query the script never read (`GET ?answers=1` answers
  `token`): it goes without the name and code. History entries the app makes are its own routes (`app.js`
  `hrFull`, `pushState` / `replaceState`: hash, path and search of the page, never the sheet's address); the service
  worker answers its own origin only (`sw.js` leaves another origin's requests to the browser, so the script's
  addresses are never in its caches); the page URL carries no code (`location` holds only routes). The browser's
  own HTTP cache may keep a GET it made before this change; the POST form leaves none.

### Where the player meets it

The header's "Sign in" button (`#signb`, shown by `showProg()` while signed out, or as "Not saved" when `syncTrouble()`,
which then opens ⚙) opens the sign-in card (`signinNudge(false, false)`). The account line (`#sync`, filled by
`bindSync()`) and "Backup or reset progress" (`bindProgFile()`, `#reset`) live in ⚙ (`#settings`), never on My progress
(rule U9).

## The sheet

### Tabs

The column layout of a tab is positional: never move or change a column; a new column goes at the end, a new kind of
record in a new tab.

| Tab | Holds |
|---|---|
| `RAs` | One row per player: name, the hidden code hash and the saved data as JSON (column H) |
| `Progress data` | Name, revision, the saved data in 45,000-character chunks (a cell holds at most 50,000); `RAs` column H keeps the JSON when it fits, else `@Progress data` |
| `By genus` | The corals' progress per player and genus, written at each save that carries a summary's `genera`: its columns are the script's own, never the client's (`Code.gs` `scale_`, `core.js` `gameOf` over data.json: the global scale, the slate then the bonus genera, rule L6), each filled from the summary's status for it, any other key ignored, the grid widened to that scale at most, nothing written while data.json cannot be read (the app sends the scale's genera); its header row is the list of genera the corals' leaderboard counts |
| `Answers` | One row per answer (below) |
| `Activity` | A QUERY per player over the Answers tab; it counts every subject's answers |
| `Reports` | One row per report or feedback: time, reporter, verified, reason, expected, answered, suggested genus, note, mode (game, photo, sheet or page), photos, where, id, image (the report's id when a picture is attached, else empty; from v212) |
| `Report images` | One row per picture a player attached to a report (below): id, time, player, type, bytes, the image in base64 chunks |
| `Events` | The app's events (below) |
| `Pages` | The pages-opened summaries, same columns as Events (below) |
| `Cards` | The cards seen and comparisons opened, same columns as Events (below, "Cards seen") |
| `Replayed`, `Replayed Fish`, one per replayed subject | The full replays kept per player (below) |
| `Stats`, `Stats Fish`, `Stats Sea slugs` | The pooled photo statistics' snapshot, one tab per subject with game photos (below) |
| `Timings` | How long the script's operations take; no player data (below) |
| `Roles`, `Audit` | The admin list (and the record of the roles before the groups carried them), and the log of privileged changes (below) |
| `Role defs`, `Assignments` | The roles (their rights) and who holds each, a group or an account, at which scope (below, from `vNEXT`) |
| `Group settings`, `Groups` | The player groups, their settings (and their rights before the roles: read by nothing since), and their members (below) |
| `Alerts` | The script's alerts, read by the admin (SECURITY.md "The Alerts tab in the admin") |
| `Deploy log` | Each self-update install or error, the one-shot migrations, the leaderboard's replays made ahead, the backup's lines |
| `Ids rewritten` | The journal of the one rewrite of the stored ids (below, "The stored ids rewritten once"; from `vNEXT`, made by its first run): unit ids, tab and column names, row numbers and counts, no player data |

### The Answers tab

Columns, in order: Name, Time, Genus shown, Answered, Right, Mode, Photos (space-separated file stems), Id, Expected,
Ability, New photos, Choices (the units offered, space-separated), Seconds, Enlarged, UTC offset, Typed, Retyped right,
Subject, Rank, Taxon shown, Taxon answered, Species shown, Scoring, Rejected tries, Device, Photo answered, Content
version, Context, Offered (`Code.gs` `LOG`). Every reader takes them by position (`answers_`, `stats_`, `users_`,
`hold_`, the Activity QUERY on A:E): new columns only ever go at the end. The readers take the columns up to Content
version only (`Code.gs` `READ_W`: the replay, the statistics' fold, `readAnswers`, `readLive`, the one-shot renames), so
the logged-only columns after it never add to a request's read. A tab with fewer columns reads the missing ones blank (`logRows_`)
until the next answer adds them (`logAnswers_` inserts the columns before its header check). A row logged before a
column existed has it blank, and an app that sends no value for a field leaves it blank: the script ignores the fields
it does not know, so a field that an older script would drop needs no gate (no `*_SHEET`) unless the app must know it
was kept. One answer's whole path, as one contract with its field table: [answer.md](answer.md).

- **Seconds** and **Enlarged**: the answer's time and whether a photo was enlarged (below, "Answer time and
  enlargement"). `readAnswers` rows carry them at indexes 12 and 13 (null when blank), after the anonymous flag (11).
- **UTC offset**: the device's offset when the answer was given, minutes east of UTC (`tz`), so the admin can read the
  time of day at home (the Journey's Cards and steps, `admin-journey.js` `jOffAt`; `readAnswers` index 14). The rows
  logged before the column existed were given +480 once (every player then was on Philippine time).
- **Typed** and **Retyped right**: a typed answer's raw text as first typed (`ty`, up to 40 characters, control
  characters out, never a formula) and its spelling step (`tr`: 1 a close typo of the right name retyped exactly, 0
  retyped wrong or skipped, blank when none was asked). Logged only; `readAnswers` indexes 15-16.
- **Subject**, **Rank**, **Taxon shown**, **Taxon answered**, **Species shown**: below, "Every subject's answers".
  `readAnswers` indexes 17-21 (`core.js` `LOG_SUBJ` 17).
- **Scoring**: what the app scored the answer with, `core.js` `scoreRec` as JSON (photo difficulty, memory, mix-ups
  term, look-alike test, recalls, the corallites hint revealed after the answer, the format's offset `o`, the kind of a
  smaller fault `z`: `cn` a common name typed for a species' scientific name, `g` its genus alone, `core.js` `PART`,
  Q394 A; a miss weighed half or a quarter, never a gain; the photos' time term `i` a right answer's time was netted of,
  `core.js` `rtWeight` ti, kept even at 0: a row without it is netted by the terms served
  when it is replayed, LEARNING.md "The player's time net of the photo's"; `b` 1 when the player state scored it with a
  format part of its own, so the hold reads its Expected without `o`: `core.js` `stateFmt`, `holdE`, REE-472); read by its
  name (`SC_COL`, column W); `readAnswers` index 22, an object, and the same index in the replay's rows (`rowOf_`,
  `logRow`, `core.js` `LOG_SC`); blank when the app sent none (LEARNING.md "One scorer").
- **Rejected tries**: the texts a typed answer refused before it, a JSON list (at most 10, each cut to 40 characters).
  Served by `readAnswers` (and the admin's light read) as index 23: a list of strings, null when none, absent from a
  script before v228, which the admin reads as none (`admin.js` `typedText`; no gate, rule D4). Nothing else reads it.
- **Device**: the anonymous id of the device that sent the answer (`sync.js` `devId`, the Device of its Events and Pages
  rows): one `dev` per save or anonymous send, written in each of its rows by `logAnswers_` (`dev_`: 8 to 16 lower-case
  letters and digits, else blank), signed in or not. Served only to a request with `devs: 1` (`readAnswers`, from
  `vNEXT`), at index 25 (index 24 stays null: it is the replay rows' answer id, `core.js` `LOG_RID`); every other
  reader stops at index 23, and the rows of a request without `devs` are as before. It joins an answer to the Cards
  tab's events ("Cards seen" below). Kept
  through a claim at sign-in, a rename and a merge; blanked when a delete keeps the answers as `~deleted <id>`
  (`devBlank_`, rule D7); gone with them on a delete of everything. `tests/devanswers.test.js`, `tests/adopt.test.js`.
- **Photo answered**: the file stem of the photo a Find the X answer tapped (`pa`, right answers included), so a view
  of the fish species taken for another family can read it through `fish-game.json`; checked as Photos are (`PH`, 400
  characters), else blank; blank for every other answer. Sent with the answer, as queued (no gate: `core.js`
  `SHEET_FLOOR`). Logged only; it names no one, so it travels with its row. `tests/findxlog.test.js`.
- **Content version**: a short id of the content the answer's subject was built from on the device, the entry's `cv`
  (`core.js` `contentVersion`): the versions of the data files its units were built from, as fetched (the deploy's
  `?v=` hash from `tools/stamp_versions.py`, kept by `app.js` `okJson` on what it read under a symbol; a hash of the
  content for a file fetched without one, the sea slugs', and for what the app makes from one, `FORMS`, `AUTOQ`; the
  corals' `data.json` with the instance's course file laid on, where `data.json` lacks the lecture's records, has both
  versions, `data.json`'s and the course file's, `app.js` `courseIn`, so `data.json` alone keeps today's:
  `fileVer`), its part of the curation the units were built under (`curPart`: a tree subject's own key and the shared
  `exclude`; the corals' the root without the other subjects' keys, so another subject's Publish leaves it as it is)
  and the structure stamp in force (`''` on the base's circles and pairs). So it changes whenever the photos in play, the units, the
  structure or the curation do, and a text edit in a data file changes it too; it starts with a letter so the sheet
  never reads it as a number. Made once per build at the subject's first answer (`app.js` `contentVer`, from the
  inputs `build` and `treeBuild` keep on the units they make, `DATA` and a tree subject's `TREEU`, as a property no copy
  or key list meets: `cvIn`), on the device, because the copy in force is the device's (a kept curation, a draft
  preview). 'c' and up to 15 lower-case letters and digits, else blank. Sent with the answer, as queued. Logged only; a reader takes it by name and accepts a blank. `tests/contentver.test.js`.
- **Context** (from v239; REE-311 point 8, Pierre, 2026-11-27): what produced the answer, a JSON object, the entry's
  `cx` (`quiz.js` `cxField`, `core.js` `ctxOf`) with each field that checks (`core.js` `ctxRec`): `b` the app build that
  recorded it (`sync.js` `appVer`), `r` the rules version of its subject the device scored it under (`rvOf`), `f` the
  record format (`core.js` `ANS_FMT`), then `v`, the script's own `VERSION`, added by `context_` for every answer it
  logs (one sent without `cx` included): `{"b":"1234-ab12cd3","r":16,"f":1,"v":238}`. From v267 (REE-377 step 2), then
  `s`, the answer's selection record (the entry's `sl`: how its question was chosen, `core.js` `selCheck`), when the app
  sent one that checks; no new column. Rows logged before the column
  stay blank, never filled in. Sent with the answer, as queued. Logged only. The keys, the record formats and their history: [answer.md](answer.md#context).
- **Offered** (from v239; REE-26 point 11(b), Pierre, 2026-11-27): every stimulus the question showed, with its role,
  one rule for every format (4 choices, duel, Again, Find the X, live, surprise card, typed): a JSON list in the order
  shown, each item `[role, unit, what]`, the entry's `of` (`core.js` `offerOf`): `t` a photo of the unit asked, `d` a
  photo of another unit offered as a choice (a Find the X's decoy tile), each with its file stem; `a` the name asked (a
  Find the X's prompt) and `c` a name offered, each with the form it showed in (`c` common, `s` scientific, `cs`, `sc`
  with the other under it: `quiz.js` `nameForm`); `r` a typed answer's option set as a rule (`[r, class, names]`).
  Checked by `core.js` `offerRec`, sized for the long readable ids to come (REE-311 point 9): at most 12 items, a unit or
  a photo at most 80 characters, the cell at most 2,000; blank when one item fails, never a part of what was shown.
  Sent with the answer, as queued. Logged only; no reader takes it yet.
  Per format, with examples: [answer.md](answer.md#offered). `tests/answercontract.test.js`.

**Id** is the answer's attempt id (`core.js` `answerId`: the time in base 36 and 8 characters of the device's crypto, 16
in all; a live answer's is `live.js` `liveAid`, one per player and question, so a page reloaded before it left the queue
logs the same id). It is made once per answer and sent as it is at every try. `freshAnswers_` and `logAnswers_` skip an
id the tab already has (the Id column read once per send, under the script lock; none for a send with no answer) or one
met earlier in the same send (`newIds_`, which also counts it once against the caps), compared as the tab keeps it (its
first 20 characters).

**Mode** is the game: `quiz` the photo quiz, `quiz-duel` the Duel tab, `live` a live game's answer and `wink` a
surprise card's (below); then the suffixes, each after a `|`, in this order (`quiz.js` `answer`), read wherever they
stand by one reader, `core.js` `modeFlags` (`core/mode.js`: `kOf`, `guessOf`, `fmtOf`; the app, the admin, the
Analyses Worker, the sheet through `CORE_` and the tools; `tests/modeflags.test.js` fails on a pattern on them anywhere
else): `|s` the custom quiz (right after
`quiz`, rated as the photo quiz); `|d` a duel slipped into the photo quiz; `|f` a Find the X (the photo tapped in
`pa`; its format offset `find`, `core.js` `fmtOf`); `|c` a comeback question after a break (its `e` recall-adjusted, counted in the hold); `|w` a question of the
gentle restart (logged on one day only, left out of the hold); `|h` a photo of the player's reserve (asked by the exam only); `|e` a question whose typed chance came from the typed
trial (`model.js` `TYPED_TRIAL`; information only, no score or replay reads it); `|kN` the
number of plausible choices (always last but `|t` and `|x`; the scorer's k and the guess rate 1/k of the sheet's photo Elo, trust test, format fit and hold alike); `|t` a typed question (the player typed the unit: rated
with no guess rate, `guessOf` 0; Answered is the unit read, empty for "I don't know", the raw text in Typed; Choices
empty); `|x` a mastery exam question. `|u`, an ultimate exam question (`quiz.js` `quizUltimate`; before `|kN`),
is read by `core.js` `fmtOf` as its own format `ultimate` (a typed one reads `typed`). What each mode counts: [quiz.md](quiz.md#what-each-mode-counts).

### Every subject's answers

Every subject's answers are logged from the first one, at any rank, and sent as they come (`sync.js` `syncOnce`,
`sendAnon`).

- **Subject** is the `core.js` `SUBJECTS` id (`coral`, `fish`, `seaslug`); blank in the oldest rows, all coral; an app
  that sends no `s` is coral.
- **Rank** is the rank asked: the subject's `SUBJECTS` `rank` (coral `genus`, fish `family`: an IMR entry, which two
  entries may share as a scientific family), unless the unit has its own (`app.js` `rankOf`: `genus` for a fish
  scientific genus, `species` for a species unit).
- **Taxon shown** and **Taxon answered** are the names at that rank when a unit's id is not its name (`app.js`
  `unitName`: `Damselfish` for `t01`, `Chromis` for `g:Chromis`); blank for a coral genus, its own name, and for "I
  don't know".
- **Species shown** is the species of the photo (`app.js` `speciesShown` through `UNITS` `species`: a fish photo's
  `fish-photos.json` `sp` read in `fish.json` species, several joined by `, `); a species with no name yet by its label
  (`Goniobranchus sp. 5`: a digit is kept only in the 1 to 3 digit number after `sp. ` that ends a name); blank for the
  corals' genus photos.
- Genus shown, Answered, Choices and a duel's Mode keep the units as the app asks them, the machine's ids (`t01`,
  `g:Chromis`: `logAnswers_` accepts digits and `:` after a first letter). A unit is kept up to 64 characters, the Choices
  up to 800 and a Mode up to 200 (`Code.gs` `CAP_`: sized for `subject:rank:Key` ids); a value longer than its cap is
  written blank, never cut (`whole_`), so a cut id is never stored as a wrong one. The app's log entry carries `s`, `rk`, `tn`,
  `ta`, `sp` (`quiz.js` `answer`). `readAnswers` fills the subject with `coral` and the rank with the subject's in the
  rows that have none.
- **What is computed reads one subject at a time.** The corals are the subject the sheet's photo statistics, hold and
  admin player list read (`SUBJECTS` `replay`): `Code.gs` `answerRows_` keeps its rows only, so `stats_` (photo Elo,
  genus offsets `gd`, photo memory `mem`, confusions, trusted players), `hold_`, `replay_`, `replayedAll_` and `users_`
  never see another subject's row; the other subjects' replays and statistics take their own rows (below). Every reader
  of one subject's answers keeps its rows with `core.js` `subjRows` (`admin.js` `ANS.rows`, every subject's in
  `ANS.all`; `tools/analyses.js`, `abilityeval.js` and the tools that read its `normalise`, `memreplay.js`,
  `realcheck.js`, `rtprep.js`); the app's own readers of its queue use `subjEntries` (`holdAdopt`,
  `replayAdopt`, the reset check in `mergeSaved`, `signIn`'s anonymous base, `quiz.js` `ANONB`, `model.js` `lastAt`,
  `progress.js` `sorryNotice`).

### Surprise cards' answers

The answer to a fish wink (`quiz.js` `winkShow`, `winkAnswer`) goes the normal answer path (`logAnswer`: the account's
queue, or `LOG0` and the anonymous queue) as one `Answers` row: Genus shown the wink unit (`f:WhaleSharks`), Answered the
choice (an old entry id renamed, `core.js` `renamedId`: `t01` is `f:Damselfishes`), Right, Mode `wink` (`core.js`
`WINK_MODE`), Photos the wink's photo, Id, Choices the four ids, Seconds and Enlarged (`QCLOCK`, `qclockArm`), UTC
offset, Subject `fish`, Rank, Taxon shown and answered, Species shown; Expected, Ability, New photos and Scoring blank
(nothing is scored). No reader counts it: `core.js` `subjRows` and `subjEntries` leave it out (`winkRow`, `winkEntry`:
every admin page, analysis and evaluation tool, the app's hold, replay, last answer and sorry card), and so do `Code.gs`
`replayed_` and `answers_`, the Analyses head's count of each subject's answers (`analyses_`, `CORE_.subjCounts`, the
refit trigger), the Activity tab, the admin's `ANS.all` and the app's counts of its queue (the "answers waiting" line,
the sign-in note, the tips' seed). `tests/winklog.test.js`.

### Answer time and enlargement

Each answer of the photo quiz and the duels carries `rt`, the seconds from the moment the question's first photo is in
(its load event, or at once when already loaded) to the click on a choice, to 0.1 s, at most 600; the clock starts again
when a first-meeting card over the question closes and stops while the app is hidden (`QCLOCK` in `quiz.js`); none when
the photo never loaded. And `zm`, 1 when a photo of the question was enlarged before answering. Both are sent with every
answer, signed in or not, and logged in Seconds (clamped 0-600, rounded to 0.1) and Enlarged (0/1). The admin's player
journey shows the player's median time and share of answers with a photo enlarged.

The seconds weigh a right answer's ability steps (unit and global level) by clamp(1 − 1.5 z, 0.5, 1.5), z its log
seconds against the player's own median over their earlier timed answers (`core.js` `RTIME`, `rtWeight`, `rtAdd`;
typed answers, answers without seconds and the first 10 timed answers weigh 1; misses are unchanged), in the app as in
the sheet's replay (the device's own answers replayed on top of an adopted replay too, `replayAdopt`), which reads them
from the Seconds column (`rowOf_` index 12; LEARNING.md "Response time"). The player's times are kept in the global
level's record, `P['~level'].rt` = {tenths of a second: answers} (an exact median, a few hundred keys at most), added up
by `mergeProgress` and `mergeUsers`, rebuilt by the replay (`replayedOf` and `replayBase` take it with the level's
answer count). The seconds and the enlarged mark also make each photo's time term in the pooled statistics ("Pooled
photo statistics"; LEARNING.md "The photo's time term"). The enlarge rates from before the enlarge mark and its one-time hint
([cards.md](cards.md#the-enlarge-hint)) are not comparable with those after.

## Requests

Every reply is JSON and carries `v`, the script's `VERSION` (`json_`). An exception thrown in `doGet` / `doPost` (above
all `lock.waitLock(10000)` timing out while other players' saves, anonymous sends and event batches hold the script lock) answers `lock` or `server`, never Apps Script's HTML error page, which has no CORS
header and would reach the app as a network failure. A save's hold, groups and replay are computed after the lock is
released.

- `POST` the progress and the answer log (a save; below).
- `POST {ld: 1, gname, gpin, av, rv, …}` a load (since `LOADPOST_SHEET`; below, "The code is never in a URL"): the
  saved data, `hold` and `holdIds` (below; with `light`, every replayed subject's in
  `holds` too), and, when the request's `rv` is below the
  script's rules version, `replay` (below).
- `GET ?name=&pin=&…` the same load, the form of an app from before `LOADPOST_SHEET`: both forms are read by one
  function (`Code.gs` `loadReq_`) and answer alike. The app sends it only to a script below the gate.
- `GET ?stats=1` the photo statistics: `photos`, `conf`, the photo memory offsets `mem` with their answers `memn`, the
  genus offsets `gd` of the hierarchical photo Elo (`{genus: [offset, weighed answers]}`, `photos` carrying each photo's
  total), the per-format offsets `fmt` (`{format: [offset, answers]}`, `core.js` `fmtOffsetsOf`); typed answers `|t`
  rated with no guess rate. Served from the pooled statistics' snapshot (below); `&s=<subject>` asks another subject's.
- `GET ?stm=1` the player state's model of every subject, `{ok, stm: {subject: model}}` (`Code.gs` `stmNow_`:
  a subject's refitted model of `STATE_REFIT_` while its rules in force name it, as they do since 2026-12-11, else `STATE_MODEL_`'s; `core.js`
  `stateServing`; LEARNING.md "The player state"), its unit ids in the form `idform` asks. The app and the admin ask it only while a
  subject's rules switch the state on, and only from the script of `core.js` `STATE_SHEET` (`sync.js` `loadStm`). From
  v278 a model may carry its time block `t` (REE-406; its unit nodes in the same form), which the app and the admin
  read only from the script of `core.js` `STATE_TIME_SHEET` (`core.js` `stateServed`): an older reply's models are read
  without it.
- `POST {readAnswers, token, aname, apin}` the anonymous answers for the admin (admin-only); with the caller's own name
  and code, the reply's `me` is the caller's own anonymous id. The salt is secret, in Script Properties `ANON_SALT`.
  With `lean`, the same rows in their lean form (below, "The lean answer log"). With `short` (from v307, REE-411 e), the
  short form (below, "The short answer log").
- `POST {readStats, token, s}` the admin's statistics with the per-player `ras` (below, "The other readers"). The
  public `?stats=1` keeps only the pooled numbers, so a leaderboard name cannot be matched to an answer history.
- `POST {reports, rname, rpin}` the players' reports, logged once per id. The reporter goes in `rname` / `rpin`, never
  `name` / `pin`, so a script that does not know reports refuses it (`input`) instead of taking it for an empty progress
  write; `Verified` = 1 when the code matches the sync account. The app sends `rpin` only for the account signed in
  when the batch goes, and sends it empty for a report whose sender is gone (the queue never holds a code:
  [player-reports.md](player-reports.md), REE-336). A report may carry `img` (`{t: 'image/jpeg', d: base64}`),
  kept in the `Report images` tab (below); the reply then holds `img: {id: 1 | 0}` (kept or refused), the report logged
  either way.
- `POST {readReports: 1, token}` the reports with names, newest first, admins only. The script checks the admin page's
  GitHub token with GitHub (`UrlFetchApp`, write access to the repository), remembers a valid one 10 minutes by its
  hash and never stores it. That permission (`script.external_request`) is not asked by a redeploy nor by running
  `doGet`: it is granted once by running, in the editor, a function that calls `UrlFetchApp` (such as one holding
  `UrlFetchApp.fetch('https://api.github.com')`) and accepting the prompt.
- `POST {readEvents: 1, token}` the Events tab; with `pages: 1` the Pages tab, with `cards: 1` the Cards tab (below).
- `POST {readAlerts: 1, token}` the Alerts tab for admins only, as `readEvents`: `[time ms, text]`, newest first, the
  last 3000; the per-name cap's `n:<name>` served as the name's admin id; a line that names an account or a device
  served only while its admin id is a live account's or a device's still not signed in (rule D7: a deleted, merged or
  archived account's left out; `alertId_`, `alertIds_`, `readAlerts_`).
- The rights, live games and groups requests: below.

**Hardening**: user strings never become formulas (`safe_`), answer fields are pattern-checked, and answers are logged
before the progress is written.

**The stored code** (from v263; REE-31 step 2, Pierre 2026-12-03 08:27 Manila, REE-284 point 1, «ok» to A). The `RAs`
tab's Code hash is `k1$<N>$<salt>$<key>`: PBKDF2-HMAC-SHA256 (RFC 8018) of the code's fast hash (`hash_`, SHA-256 of
`SALT|name|code`), with a random salt of the account's own (32 hex digits) and N iterations (`KDF.N`, 20,000), the
32-byte key in hex (`codeWrap_`, `pbkdf2_` in plain JavaScript, two SHA-256 blocks an iteration). The cell is still the
account's code-bound identity: the Groups and Roles tabs' Code hash, the Removed tab and `ADMIN_ACCT` hold a copy of it,
compared as it is. Every check of a typed code goes through `codeOk_`, which reads N and the salt from the cell; a
right code is remembered in the script cache for 6 hours under a digest of the cell and the fast hash (never the code
or the name), so a device's saves after its load do not pay the slow hash again. **Old cells**: an account's cell of
the old form (the fast hash itself) still signs in, and the 15-minute trigger upgrades every one in place (`codesRun_`:
the slow form of that same hash, so the same code signs in and nobody is locked out), every copy to the same new cell
(its salt a keyed digest of the old value, the key the script's secret `ANON_SALT`: the same cell at every run, so a
run stopped between two writes is finished by the next and no copy is split from its account; `codeSaltOf_`),
the hashes made outside the script lock (at most 30 s a run) and written under a short one. The Deploy log says how many
were upgraded and what one hash cost on Apps Script, then once "codes: every stored code is in the slow form".

**Wrong codes** (from v263): counted per name and per source, each apart (`failKey_`, `srcOf_`). A request that carries
the account's generation (`acct` on a save or a load's body, `dacct`, `eacct`, `racct`: known only to a device that
signed in with the right code) is source `g`; any other is source `x`. After 5 wrong codes from one source within 10
minutes, that source waits 10 minutes for that name (`wait`); the other goes on, so wrong codes typed anywhere else never
stop the devices signed in to the account. The app sends it on its saves, deletes, events and reports, and on a load's
POST body (`sync.js` `syncGet`, since REE-31 step 2; no gate: a script that does not read it ignores it). A load without
it (a first sign-in, an older app, the GET form) is source `x`. A name with no account is checked against its Removed
rows only (`gone_`, a slow hash a row): its tries are source `x` too, a code that matches none of its rows a wrong one,
and while that source waits nothing is hashed (load, save, self-delete; a report then has no reporter). A name with no
Removed row counts nothing.

### Unit ids in both forms

The plan is [one id scheme](../reviews/2026-11-23-one-id-scheme.md) §2.2. The ids of the scheme (`fish:family:Damselfishes`,
see [data.md](data.md#unit-ids-and-the-registry)) are read beside the ids in use before it (`f:Damselfishes`). A subject
is **switched** to the scheme by its `SUBJECTS` entry's `renamed.scheme` (`core.js` `idSwitched`; the sea slugs, step 6a, the
fish, step 6b, and the corals, step 6c: every subject is switched now);
the sheet keeps and computes in the scheme's ids for a switched subject and in the old ones for every other
(`idKept`), so a subject's storage, replays, statistics and log are in the form it is switched to.

- **What it receives is brought to the form it keeps** (`core.js` `idKept(id, subject)`: an id of the scheme says its
  subject, an old one is read with the subject it comes from, the corals' when blank; `idDown` and `idUp` underneath),
  whoever sent it, in any mix: an answer's units (`g`, `a`, `ch`, a duel's `m`, the units of `of`: `idEntry`),
  a save's saved copy (each subject's progress with the maps inside its records, first-meeting cards, custom list and
  surprise cards met (`wink`, keyed by unit, the earlier count kept), under the key's name and the one from before the
  rename: `idCopy`), its summary (`genera`, `review`, the leaderboard units or
  tree of each subject: `idSummary`, `idBoard`; the summary's own units, `genera` and `review`, are the summary subject's,
  `sumSubj_`, the corals', whose old ids are bare names: read with that subject), an
  admin merge's copy, an answer on an old IMR entry of the fish (`t01`, which an old app may still send: `renameLogEntry`
  takes it to its family, the species shown picking it for `t13` and `t46`, in the scheme), and every content file read
  from `main` (`mainJson_`: `data.json`, `fish.json`, `seaslug.json`,
  the game files, `curation.json`; `idsOfFile` maps each whole string that is an id, in keys, values and the halves of a
  pair `A|B`, a switched subject's own files and its part of `curation.json` to the scheme's spelling and the others to the
  old one, and returns the file itself when no id moves). A save's delta (`dz`) is applied to the saved copy as the app
  holds it, the checksum is checked there, and the result goes back to the form kept. A copy that holds one unit under
  both forms keeps the record with more answers and adds the count maps. The Pages tab holds page names and genus names,
  never a unit id. The Reports tab, the Cards tab and the live game's question (kept for the length of a game) keep each
  unit as it is sent, in the scheme, never respelt (the gate, below); the admin's and the tools' readers stay in the old
  form (`idIn`).
- **The gate** ([REE-256](https://linear.app/reef-id/issue/REE-256) S2; [the plan](../reviews/2026-12-11-id-scheme-plan.md)
  §3): a request from an app shell that still holds the ids of before the scheme is refused whole with
  `{ok: false, error: 'update'}` only (never `input` or `busy`, no `log`, `rep` or `ev`: the device keeps every queue),
  before anything is counted, logged or written, and logged once a sender in 6 hours in Events (kind `gate`). Refused: a
  request of a kind that always carries `idform` (below) whose `idform` lacks a switched subject, by the count's rule
  (`events.gs` `idfOld_`: an app build's `av` only, so the admin, the monitors and the tools are outside); a save or an
  anonymous send of an app build whose answers, saved copy or summary hold a unit spelt as before the scheme
  (`idAnswerOld_`, `idOld_`: one subject's own reading, `core.js` `unitIn`, would respell it); a live question whose
  choices are no units of the scheme (`lvOld_`). Reports and card events are taken item by item, never their batch
  refused: a report's Expected, Answered or Mode cell spelt as before the scheme is written blank and set aside in Events
  (kind `aside`, Id the report's); a card or comparison whose message is no unit of the scheme goes to Events as kind
  `aside`; the reply carries `rep` or `ev`, and `aside` with how many. A report's suggested genus (`fix`) is the name the
  player typed, never checked as a unit; a species sheet's report keeps the Key today's app sends (`s091`) until its
  sheets spell their unit (A2). Tests: `tests/idgate.test.js`; the old shells' proof:
  `tools/studies/ree256-gate/oldshells.js`.
- **What it computes with** is one form per subject whatever the log holds: every Answers row of a switched subject is
  read in the scheme (`idRowKept`: the tab keeps the rows as they were logged, an old row is read as the scheme's, so the
  replays, the pooled statistics and their fold, the hold's ids and the exposure see one form), and what it caches for the
  subject (its units, tree, variant table, pools, pooled statistics: for the corals also what is made from `data.json`,
  `gen1`, `slate1` and `scale1` through `dkey_`, and the pooled statistics' own cache, `stats17:<subject>`) is keyed with the form (`ckey_`), so nothing cached
  before a switch is read after it. Its rules version moves with the switch (`SEASLUG_RVS` 7, `FISH_RVS` 11, `RVS` 18: no rule change), so the
  replays kept are made again under the scheme and each device adopts its replay once, silently (rules D5, D6, D8). The
  corals' "By genus" tab keeps its genus names as its header until the one replay path (step 11): the sheet writes them
  with `idIn` and reads them back as the scheme's (`sumUnits_`). The pooled statistics' snapshot (the `Stats` tab) written by
  the script before is not served and the fold starts again at the new version (`statsOk_`, `statsFold_`), so the corals' replays,
  which read the statistics, never meet a snapshot in the other form.
- **What it answers is given in the form of its asker** (`idAsk`). An app that names a subject in the request's `idform`
  (`POST {…, idform: ['seaslug']}`, `GET ?…&idform=seaslug`; `core.js` `idForm`: the subjects `SUBJECTS` knows) is answered
  in the new form for that subject (`formOut_`): the saved copy, the replay and the other subjects' replays (record keys and
  the mix-up and offer maps inside: `idReplay`), the pooled statistics (a photo's unit, the genus offsets and the pairs of
  `conf`, a pair spelt with its smaller unit first as the replay looks it up: `idStats`), the checksum of its copy (`sum`),
  `bt` (the checksum of the leaderboard tree it sent, as it sent it) and the live game's choices (`liveAs_`). An app that
  names none (every app before the switch) is answered in the ids of before the scheme for a switched subject, byte for
  byte as before (`idDown` of a reply in the scheme is that reply). The app names the subjects it holds in the scheme
  (`sync.js` `idformParam`, `idformField`: `idSwitchedList`). A hold carries no unit id (`h`, and the ids of the answers),
  so it has one form.
- **It counts the old app shells** (the waiting window of the switches; `events.gs` `idformSeen_`, the one place every
  reader of `idform` goes through). A request of the kinds that always carry `idform` (a load by GET or POST, a save, an
  anonymous send, a subject's statistics, the player-state models, a live game's start, host and join) is counted **old**
  when its `idform` lacks any subject switched today (`idSwitchedList`: none, or only some, as a build from between two
  switches sends) and **new** when it names them all. Only a request whose `av` is an app build is counted (`IDF.APP`:
  `<build>-<hash>`, as `sync.js` `appVer` sends it); every other caller is left out, whatever it sends: the admin's reads
  (`av=admin`), the monitors and tools that read the public statistics (`health`, `brief`, `learnsim`…) and a request with
  no `av`. Events, reports, the board and the achievements are not counted either. The player-state models and a live
  game's requests carry no `av` today, so they add nothing; the same shell's statistics, load and save do. The counts are kept per 4-hour window (the
  Manila day is six) in the script cache, copied by the 15-minute trigger into the Script Property `IDFORM_COUNT`
  (`{window: [old, new]}`, the newest 180 windows, the copy never lowers a number), and served by `readInfra` as `idform`
  (`days`: per Manila day, newest first; `since`) to the admin's infrastructure card ("Old apps"). It is a gauge: two
  requests landing together may count one, and a cache that restarts counts again from zero under the larger stored number.
- **No gate** (rule D4): the switch waits for this script's predecessor, the version that reads both forms and answers
  `idform` (v245, live when the switch merged: the order is the gate), and a script from before it ignores the field as
  any it does not know. The fish's switch (step 6b) adds no field and no call: it is the same script, the fish's entry in
  `SUBJECTS` now saying `scheme`. An app of 6b that meets the script of 6a in a deploy window is answered in the scheme
  for the fish it names (step 4's `idform`), a replay under the older rules version is not adopted (`replayAdoptS`: only a
  version newer than the one applied) and the player's progress follows at the script's next update, as for every rules
  version. The corals' switch (step 6c) is the same again, one field of `SUBJECTS`; the corals' own are the first path (the
  unprefixed `rv` and `replay`, the plain `?stats=1`, which now names the subjects the app holds in the scheme too) and a
  blank Subject cell, which is theirs.
  The device's side is in [storage.md](storage.md).
- Tests: `tests/idboth.test.js` (the receive side, any subject), `tests/idswitchsheet.test.js`
  (the sea slugs', the fish's and the corals' switch, one suite run for each subject: the script with the switch off and on),
  `tests/idswitch.test.js` (the engine, the routes), `tests/idswitchfish.test.js` and `tests/idswitchcoral.test.js` (the
  closing scan of the device's stores, the content and the copies).

### The stored ids rewritten once

The records stored before each subject's switch still hold the ids of before the scheme, and the script translates
them at every read. One rewrite stores what those readers compute, so that the readers can go
([decision](../decisions/2026-11-26-stored-ids-rewritten-once.md); the design:
[one id scheme](../reviews/2026-11-23-one-id-scheme.md) §2.2 and its step 8, carried by
[REE-256](https://linear.app/reef-id/issue/REE-256)). The code is `Code.gs` between its
`unitids-rewrite` markers (`tools/sync/src/once.gs`); the steps of a run are in [BACKUP.md](../BACKUP.md#the-id-rewrite).

**It is held.** It is not one of the `ONCE_` one-shots and nothing in the script calls it: the 15-minute trigger never
reaches it. The sheet's owner runs one of two functions by hand in the Apps Script editor:

- `unitIdsCheck`, the **dry run**: the same pass, nothing written but its `Deploy log` lines
  (`ids rewrite (dry run, v…): …`), which count per tab the cells a run would rewrite, the rows left as they are, and
  say whether a run would be accepted now. It needs no key.
- `unitIdsRewrite`, the **run**. It is refused, with nothing written, unless
  - the script keeps every subject in the scheme (`idSwitched`);
  - the script writes its new rows in the scheme (`unitIdsGate_`: the Cards writer, `cardClean_`, keeps an id of the
    scheme as it is given: the version with the gate that refuses old apps). Before that version a rewrite would be
    undone row by row;
  - the script property `UNITIDS_GO` reads `<VERSION> <backup file>` (`297 reef-id-sheet-2026-12-13.xlsx`), and the
    `Deploy log` says that file was saved in the last 6 hours (`unitIdsArmed_`, `UNITIDS.BACKUP_MS`). The key names
    the backup the owner checked, and dies with the script version it names.

**What it rewrites**, each tab its own stage (`UNITIDS_STAGES_`):

| Tab | Cells | How each unit is read |
|---|---|---|
| `Answers` | Genus shown, Answered, a duel's Mode, Choices, the units of Offered | `core.js` `idRowKept`, the reader of every row today, with the row's Subject (blank: the corals) |
| `Answers`, the oldest coral rows | A blank Subject (`coral`), a blank Rank (`genus`), a blank Taxon shown or Taxon answered (the genus name its unit cell held, as a row logged today carries it) | The row itself |
| `Reports` | Expected, Answered, each id of Mode, a Suggested genus that is exactly a unit's old id; Where gets `coral/` when it is a page of a section that follows the subject and has no prefix | The tab has no Subject column. The row's subject is the first of these under which Expected and Answered both name units of the registry (`data/units.json`, read from GitHub main): the subject an id of the scheme in them names, the page's (Where), the photos' (`photoIdx_`), the subject whose unit held one of the row's old ids (the registry). A text that names no unit of the registry is never made an id. A row no subject explains is left whole and counted |
| `Events`, `Cards`, `Pages` | Page, the address a row was sent from: `coral/` added when it is a page of a section that follows the subject and has no prefix (`unitIdsAddr_`), as for Reports' Where. The Events tab holds no unit: nothing else of it moves | The page was the corals' before their addresses took a prefix, and no address without one is read since |
| `Cards` | Message: a card's unit, a comparison's two, sorted again | The subject its Detail names (`s`) |
| `Pages` | The keys of `g` in a summary's Detail (the genus sheets opened) | The first subject's. Left while `core.js` `pagesClean` itself keeps genus names there |
| `RAs` | Data (the saved copy, when the cell holds it), Review first | `core.js` `idCopy`, as a save stores a copy, an old fish entry taken to its family first (`unitIn`); the summary subject's units |
| `Progress data` | The saved copy, joined from its chunks and cut again as a save cuts it | The same. The name and the revision are not touched: no device sees a newer copy to merge |
| `By genus` | The header row | The summary subject's units |
| Script properties | `BOARD_UNITS_<subject>`: the units or the tree a leaderboard counts | The subject's |
| `Replayed` tabs | A row whose record still holds an old spelling is dropped; the others stay | A cache: the script makes a replay again when it finds none |

The pooled statistics' fold starts again when the Answers tab was written (`statsDirty_`). Not rewritten: the page names
of a summary (`r`: names of pages, not unit ids) and the words of an address after its prefix, the `Analyses` tabs (a
report the admin stores again whole), the live game's question (kept for the length of a game), and the `Alerts`,
`Audit` and `Deploy log` lines (text for people).

**No reply moves.** An Answers row is stored as every reader already read it, and a saved copy as a save already
stored it, so every replay, hold, pooled statistic and board is the same before and after, and stays the same once
`idRowKept` and `renameUnits` are given the identity (`tests/idrewrite.test.js` asks every reply before, after, and
with those readers off; `tools/studies/ree256/rewrite.js` does it for every player of a pseudonymised extract).

**Idempotent and resumable.** Every map leaves an id of the scheme as it is, so a second run changes nothing. Nothing
is kept between runs but the sheet itself: a run stopped anywhere (out of time: `UNITIDS.MS`, under Apps Script's 6
minutes; the script lock busy; an error in a tab) is finished by the next, which reads past the rows already done. A
run is **complete** when a second, read-only pass finds nothing left; it then removes `UNITIDS_GO`. Otherwise it says
`not finished (…): run unitIdsRewrite again` and the key stays.

**The lock.** Each slice of rows (`UNITIDS.SLICE`, `UNITIDS.DATA` for the saved copies) is read, journaled and written
under the script lock, let go between two slices, so a player's save never waits for the whole run. A row moved by a
delete between two slices is found by the closing pass.

**Only changed cells are written**, each column apart: cells that follow each other go in one write, and a gap of
unchanged cells is bridged only when each reads back as itself (a blank, a word, an id; `unitIdsPlain_`). So no other
cell is touched, no Id, Time, Scoring or Context, and no cell turns into a formula.

**The journal** is the `Ids rewritten` tab, written before each slice (`UNITIDS.HEAD`: Time, Version, Kind, Tab, Column,
Old, New, Cells, Rows). It is the inverse map, and every backup made after the run holds it:

| Kind | Says | To undo |
|---|---|---|
| `id` | Old and New: an old id and its id of the scheme (one to one, `idDown`) | The table the `cells` rows use |
| `cells` | Rows (runs: `2-2001 2005`) of a column whose cells were rewritten id by id | Put each id of the scheme in the cell back to its old id. The script checks this cell by cell before it writes (`unitIdsKind_`) |
| `fill` | Rows of a column whose cells were blank | Blank them |
| `prefix` | Rows of an address column (Reports' Where; the Page of Events, Cards and Pages) that got the prefix in New | Take it off |
| `backup` | Rows of a column whose cells the `id` rows do not give back: two spellings of one unit met in a saved copy, an old fish entry was taken to its family, a pair's order differs in the two spellings | The backup made before the run holds them |
| `prop` | A script property rewritten (Column: its name) | Not in a backup: the apps send it again at their next save |
| `dropped` | Rows of a Replayed tab dropped | Nothing: the script makes them again |

For the By genus tab the Rows are column numbers of row 1. `tools/studies/ree256/rewrite.js` `invert` applies a journal
to the tabs of a backup or an extract. The tab holds no name, device or answer, so nothing in it follows an account's
delete, merge or archive (rule D7).

Tests: `tests/idrewrite.test.js` (the key, the gate, the dry run, every tab, the replies, a second run, a run cut
short, the journal applied back, the attribution of a report), `tools/studies/ree256/rewrite.test.js` (the extract check).

### The lean answer log

The answer log is the largest wait of the admin's opening on a phone (Pierre, 2026-11-19; REE-39;
[record](../decisions/2026-11-25-lean-answer-log.md)). The admin's read asks for it lean (`admin.js` `loadStats`:
`readAnswers` with `lean: 1`), and from v232 the script sends `lean` in place of `rows` (`Code.gs` `answers_`, `core.js`
`rowsPack`): the same rows, column by column, each column in the shortest of a few spellings, chosen from its values
alone (no column is named, so a column added to the rows needs nothing): mostly null as the gaps between its values; whole
numbers as differences when that is shorter (the times); numbers that are whole once times 10, 100 or 1000 scaled (seconds,
expectations, abilities); few distinct values as a dictionary, the most frequent first (the ids, units, modes, subjects);
texts of space-separated words, when there are too many to list whole, word by word (the photos, the choices); objects of
plain values one column per key, in an order that keeps each object's own (the scoring record); anything else as it is.
`{f: 1, n, w, c: [column], l?}` (`l`: the rows' lengths, when they differ). The admin reads it back (`admin.js` `leanIn`,
`core.js` `rowsUnpack`) into exactly the rows the plain reply holds, the same values and the same JSON, key order
included, so no page reads anything else; a reply it cannot read leaves no rows (error `lean`: the pages show no log, as
for any unreadable reply, never a part of it).
- **No gate left**: the request always asks, and a reply that holds `lean` is read as lean (`admin.js` `leanIn`). A request without `lean` (`tools/analyses.js`, an older admin,
  the tools that read a saved reply) gets `rows` as before. Nothing stored changes, nor any other reply; `readLive` sends
  its 50 rows as they are.
- **Measured** (`tools/ansize.js`, made-up logs of `tests/anslog.js` through the script on the tests' stub): at 7,700
  answers the reply goes from 1.93 MB (0.40 MB gzipped) to 0.81 MB (0.22 MB gzipped), at 23,100 from 5.77 MB (1.20 MB) to
  2.36 MB (0.61 MB). The admin's read goes from about 7 ms to 23 ms at 7,700 (JSON.parse, then `rowsUnpack`; Node on a
  desktop), the script's packing adds about 50 ms (126 ms at 23,100) and writes 6 ms less: bytes are the gain, on a slow
  line about 0.9 s today if the reply is gzipped on the wire, 5.6 s if not. The script's real time is in the Timings tab
  (`admin answers`); `node tools/ansize.js --in answers.json` measures a saved reply. `tests/ansrows.test.js`.

### The short answer log

Players › Activity draws from six of the log's columns, and the full read (24 columns, the players' progress cells, 5.9 s at
its Timings median in December 2026) is the largest wait of its first load on a phone (REE-411 e; Pierre, 2026-12-08, answered
2026-12-09: «ok» to the plan, the lean Activity read in it). From v307 `readAnswers` takes `short: 1` (`Code.gs`
`answers_`, `shortRows_`) and answers with the rows Activity needs at their usual indexes, each row ending at the subject:
the player's anonymous id (0), the time (1), right (4), the mode (5), the anonymous flag (11) and the subject (17); every
other index is null, so a page reading another column would see no value, never a wrong one. `players` is `{}`, and the reply
carries `short: 1`; `me`, `roster` and `excluded` are the full reply's. The script reads the tab's first six columns and its
Subject column, not its width up to Context, and none of the progress cells. With `lean`, the rows are packed as the full
ones are (all-null columns cost a few bytes).
- **Gate (rule D4), by the reply**: the admin reads `short` in the reply, not the script's version. A script before v307
  ignores the flag and sends the whole log, which the admin reads as it always has: its first answer is then the whole log
  and no second read follows. A request without `short`, one with `devs`, and every other reader (`tools/analyses.js`, an
  older admin) get the full log as before.
- **Timings**: the short read is its own operation in the Timings tab (`admin answers short`, its tab read `read Answers
  short`), so its real time reads apart from the whole log's.
- **Names** (from v309, REE-411; Pierre, 2026-12-15 11:05, «J'ai plus les noms»: Activity named nobody until the player
  list came in). The short reply adds `names`, each live account as the player list serves it, `{name, id, board}` (the
  board 1 when blank, -1 hidden from the leaderboard), archives left out, in the RAs tab's order (`shortNames_`: the tab's
  Name and Board columns read). The admin names its sessions from it without waiting for the player list, whose `users_`
  reads the whole Answers tab and replays every player. The same `players` right reads both. Gate by the reply: a short
  reply without `names` makes the admin wait for the player list before drawing.
- Tests: `tests/ansrows.test.js` (the sheet's reply, its columns, the cells read, the narrow tab, the surprise card, `devs`,
  the names),
  `tests/timings.test.js`.

## Report images

A screenshot or photo attached to a report (Pierre, 2026-11-21, Q446; [decision](../decisions/2026-11-21-report-image.md)).
No gate left: the app always offers it (the script kept it from v212).

- **The app** (`sync.js` `repImgReduce`): the player picks a file in the report dialog; a canvas re-encodes it to a JPEG
  of at most 800 px on the long side, quality 0.6 (smaller steps if it is still over 180 kB), which drops the EXIF and
  the GPS. One image a report. It waits in memory (`repImgPend`) for its report, never in the queue
  (`reefid-reports`, `localStorage`); its report goes alone in its request (`repBatch`). Offline when the report is
  sent, or when the page closes before the send, the report goes without the image, and the dialog says so.
- **The tab** (`Code.gs` `REPIMG`): one row per image, `Id` (the report's), `Time`, `Player` (the reporter's anonymous
  id, as the Audit tab's; empty without a name), `Type` (`image/jpeg`), `Bytes` (decoded), then the base64 text in
  chunks of 45,000 characters, one per cell from column F (a cell holds at most 50,000). The report's row holds the same
  id in its `Image` cell. The script checks the size (200,000 decoded bytes at most), the JPEG header and the base64, and
  the caps (6 images a player and 120 in all, per 6 hours, `over_`); an image it refuses is simply not kept, the report
  still is. No new scope: the script already writes the sheet.
- **Reading it** (the integrator, when a report is handled): read the tab with the Sheets connector (`get_values` on
  `'Report images'`, read-only), save the rows as JSON, then `node tools/report_image.js list rows.json` and
  `node tools/report_image.js decode rows.json <report id> out.jpg` (it checks the size and the JPEG header against the
  row). A picture never enters play by itself (rule A1).
- **Deleting it**: once the report is handled, the integrator clears the image's row, with the connector's
  `batch_clear_values` on the range `node tools/report_image.js clear rows.json <report id>` prints (a decided process,
  Pierre, 2026-11-21: «je la lis quand il traite le rapport, puis on l'efface»); never another row, never automatic. The
  Reports row keeps the id in `Image`, the record that the report had a picture.
- **Rule D7**: an image never outlives its report. A deleted account's reports go, and `repImgSweep_` removes the
  images of the reports that went; "delete, keep answers" keeps the reports anonymised but deletes their images
  (`anonReports_`); a merge or an archive renames the `Player` column (`repImgRelabel_`). The twice-weekly pCloud backup holds
  the tab like any other (privacy.html: the backup copies made before a deletion).

## Accounts and signing in

**Signing in** (`signIn()` in `sync.js`). The header's Sign in opens the sign-in card at any time (`signinNudge()`, a
`.tsync` box filled by `bindSync()`). The welcome card (`welcome.js`, since REE-488 step 2; the guided tour and its sign-in
step are gone) has one line, "Already playing on another device? Sign in", which opens the same card at once
(`signinNudge(true)`); once signed in there, its button reads "Start playing" and opens the photo quiz. Closing the welcome
card with Escape offers nothing. **The guest card** (REE-487; Pierre, 2026-12-11 14:05 and 14:07) offers it again, to a player
not signed in, once per session, at the break at Next after the `GUEST_CARD.AT`-th answer of the session (5; the integrator's
call, easy to correct; a later one when the next question brings a genus card): the same form in a card (`signinNudge(false,
true)`, name and 4-digit code) with ONE argument for every guest, most of whom are not at IMR (Pierre, 2026-12-11 18:17: «Un
seul argument pour tous! Je vois ça je zappe»): "Keep your progress. Sign in with a name and a 4-digit code: your progress is
kept, here and on any other device." Nothing about IMR or a trainer, short enough to read in a second (`bindSync`, box class
`guest`). A smaller "Continue as guest" under it. It is hard to skip: a tap beside it and Enter do
nothing, its buttons take no tap for `GUEST_CARD.WAIT` ms, Escape is "Continue as guest"; whichever way it closes, the next
question follows. The session is the app's own, the one-tap question's (`quiz.js` `pulseVisit`, `guestCardDue`: answers
less than `SESSION.GAP` apart, counted in every game); `reefid-nudge` keeps when the card last showed (a time; `1` from the
one-time 20-answer card it replaced), so it is due again in the next session and not twice within a session gap (a change
of subject starts a pulse session in the same visit). Never to a signed-in player, in the admin-token browser, with no
sheet, before the subject's IMR question is answered (`quiz.js` `startGate`: its card comes first, even when the answers
so far were given in another game), or with another card, the welcome card or an achievement toast up (`promptOk`). The order of a
new player's cards is therefore the IMR question, the basics offer (asked before the first answer of a subject), the first
cards of the path, then this card from the 5th answer of the session (REE-487; the integrator's call, easy to correct: the
guest card is a nudge, so it waits behind the cards that start the game). The account is the app's, not a subject's: the
session counts answers in every subject.

Answers played before signing in wait in `reefid-log0` (outside the `reefid-sync-*` keys, so never in the progress data)
and join `SYNC.log` at sign-in, so the `Answers` tab gets them too. A new name keeps the device's progress and sends it.

**The anonymous send queue is stored once** (REE-453, under REE-335). `reefid-anon-queue` (`sync.js` `ANONQ`) names
the answers of `reefid-log0` still to send by their ids; an answer `reefid-log0` could not store is queued whole
(`anonLog`, `anonPut`, read back by `anonQueue`). Until 2026-12-10 the queue, `reefid-anonq`, kept a second copy of
every answer, so a long offline queue was stored twice. That key is moved in at start-up, and again whenever another tab
still on the old app writes it, then removed (`anonQIn`). Every write of the queue and of `reefid-log0` is checked: a
write the storage refuses (full) adds an Events line (`anonFail`), and the queue stays in the tab's memory, sent from
there until a write succeeds. Sign-in adopts the answers of `reefid-log0` and those the queue holds whole (`anonJoin`).
`tests/anonqueue.test.js`.

**A known name asks first.** Players type only their first name, so two of them can pick the same name and code. When
the sheet answers `found`, on every device (a fresh one too: everyone confirms the account once per device), the
sign-in box (the card, the tour's step, the header button: all `bindSync()`) shows "Is it you? An account named X
already exists: N answers, last played D.", and how many answers of this device would join it. `core.js` `accountOf`
reads the numbers from the reply (answers: `~level` ok + ko, else the units answered; last play: `~level` `at`, else
the latest unit's `at`, else the sheet's `updated`, said "last saved"; a missing field is left out of the sentence).
*Yes, it's me* signs in; *No, it's someone else* merges, saves and sends nothing and returns to the form, the name
focused, with a hint to add the surname's initial. The name field asks for "First name + initial" from the start, and a
name taken with another code (`error: 'pin'`) says "Someone already uses the name X. If it isn't you, add your surname's
initial (X B.). If it is you, check your code." Simple codes stay allowed: people must remember them.

Once a known name is confirmed, the sheet's settings and quiz state win. When `reefid-log0` held answers, what was
played since the first anonymous answer is added to the sheet's progress
(`mergeProgress(reefid-anon-base, local, sheet)`, `reefid-anon-base` being the progress just before that answer, so leftovers of an older sign-out are never
counted twice or credited to another account); else the sheet's replaces it. Then the page reloads and the start-up
sync sends the result.

**Reserved names.** A new account whose name holds, as one of its words in any capitalisation, a member name of
`Object.prototype` (`constructor`, `__proto__`, `toString`, `valueOf`, `hasOwnProperty`…) or `prototype` (`core.js`
`RESERVED_NAMES`, `reservedName`) is not made: when the sheet answers `found: false` the form says "This name is
reserved, please choose another." and sends nothing more. The sheet refuses it too: a save that would create it answers
`error: 'reserved'` before anything is logged, and the app then stops and says "Not saved: this name is reserved,
please choose another"; an admin archive name holding one is refused as well (`users_` `userArchive`). The same refusal
covers a name holding anywhere the seedling or one of its look-alikes (`core.js` `SEED_LOOKALIKES`: 🌱 🌿 🪴 ☘ 🍀 🍃):
the seedling is the admin's own mark, shown after the admin's account name on the leaderboard, so no player can show
it. Otherwise a name is any text: trimmed, at most 40 UTF-16 code units (the form's `maxlength`, `Code.gs` `clean_`),
cut at its last whole character (`core.js` `nameCut`: a grapheme where the engine segments them, else a code point;
never inside an emoji), matched case-blind (`toLowerCase`). An account that already has a reserved name signs in,
loads and saves as any other; the sheet's maps by player have no prototype (`Object.create(null)`).

**Look-alike names** (REE-35, the integrator's call; sheet v224). Two names that look the same can no longer be two
accounts. A new name is NFC (`core.js` `nameClean`): the form makes it so before it is sent, and the script makes the
admin's archive name so. A save that makes an account keeps the spelling it sent (`Code.gs` `doPost_`), so an app from
before this change, which keeps the name as typed, names its account exactly in every later request (self-delete,
reports) and in the Removed tombstones; only the look-alike check compares by skeleton, so another Unicode form of a
taken name is never a new account. A new name is refused when it holds an invisible
character (`nameHidden`: Unicode category Cf, such as the zero-width space, joiner and non-joiner and the bidi controls,
plus control characters and the characters that draw nothing, such as the Hangul fillers, a variation selector but
right after a symbol, a punctuation mark, a digit or an ideograph, and a name with nothing visible left; a zero-width joiner between two
pictographs and a flag's tags draw one emoji and are allowed), and refused as taken when it looks like an existing
account's name (the RAs tab, archives included: `Code.gs` `nameIssue_`). Two names look alike when they share a key
(`nameKeys`): the skeletons of the name as it is, in lower case and in upper case, since an account is its name in any
case and a look-alike letter may be one in one case only (a Greek small beta is no b, its capital is B). An account
keeps the spelling it was made with: a save in another case (the same account, `find_`) never changes how its name
shows (the RAs row, the progress copy, the grid, the answers), so a mix of cases that no whole-name case covers never
shows either. Before this change a save rewrote the name in the case it was typed in. A skeleton
(`nameSkeleton`, after Unicode's UTS #39 skeleton): decomposed, invisible characters dropped, each Greek or Cyrillic
letter that Unicode's confusables data maps to one Latin letter mapped to it, NFKC, lower case, runs of spaces as one. The load of a name with no account says so beside
`found: false` (`taken: 'invisible'|'lookalike'`), and the form says "This name holds an invisible character …" or
"A name that looks the same is already taken. If it is yours, type it as you did the first time; if not, add your
surname's initial …", focused on the name, nothing signed in or sent; the form checks the invisible characters itself
too, whatever the script's version. A save that would make such an account answers `error: 'reserved'` with
`why: 'invisible'|'lookalike'`, before anything is logged or written: every app stops on it and says "Not saved: this
name is reserved, please choose another". An archive name with an invisible character is refused as `reserved`, one
that looks like a taken name as `exists` (`why: 'lookalike'`). An account opens only under its own spelling, case
aside (`find_`): another Unicode form of its name (an é typed as e and its accent) is a look-alike, so its owner types
the name as they first did, as the form's message says. The form asks the sheet about the name as typed first, then,
when its NFC form differs and no account was found, about the NFC form, and a new account takes the NFC form.
Existing accounts are never renamed, merged or changed; the admin's Players page lists, above
the players, the existing accounts (archives included) whose names look alike, every character outside Latin's letters
shown as its code point (`admin.js` `alikeLine`, `core.js` `nameAlikePairs`).

**Sign out clears the device's progress** (`reefid-sync-coral-progress`, `-quiz`, `-reset`, `reefid-log0`,
`reefid-nudge`, `reefid-anon-base`, and the other subjects' and per-device records, `sync.js` `signOutClear`; a second
click confirms when answers are unsent), so the next player starts empty and leftovers never get merged into someone
else's account.

## Saving and loading

**One merge table.** How each saved key merges when two records of one person meet is one table, `core.js`
`SAVED_MERGE` (`savedRule`, `savedJoin`), read by the devices' merge at a sync (`sync.js` `mergeSavedIn`), a sign-in
to a known account (`signIn`) and the admin's merge of two accounts (`mergeUsers`): the achievements (both records:
every achievement with its earliest date, the best run, the feats), the leaderboard choice (the newer by its time), the
notices told, the first-launch records and the surprise cards met give one result on every path; where accounts and
devices differ (the progress: different answers added up, or one history merged three ways; the quiz settings; the
rules version) the table names each path's rule and why. `tests/savedmerge.test.js` fails when a key the app saves has
no rule (REE-426; Pierre, 2026-12-10). The achievements merge on every path as the devices always have (`mergeAch`
with `ACH_V`); how a merge treats records of other versions is a separate part (branch `claude/ach-versions-in-merge`).

**Devices on one account.** Every change triggers a pull, a three-way merge (against `SYNC.base`), then a send. The app
also pulls and merges, without writing, on start-up, when it comes back to the screen (30 s throttle) and when back
online, so progress made on another device shows up without answering a question first. Each send carries `at`, the
sheet revision it merged against; if another device wrote in between, the sheet answers `stale` (the answers still
logged) and the app pulls, merges and sends again (at most twice). The app keeps unsent answers (2,000 at most) until
the sheet confirms `log: true`, which covers only the answers whose id the sheet takes (`core.js` `logIdOk`): one it
refuses stays queued for at most 3 sends, then leaves with an Events line ([answer.md](answer.md), REE-351). A confirmed
answer leaves the queue but stays on the device about 14 days, for a restore (below, "Confirmed answers kept").

### Lighter saves on slow lines

The device keeps the saved copy at the revision it merged against (`SYNC.sd` `{rev, d}`, as a load serves it: the new
key names, no `_acct`; `sdSeen` after a load, `sdSaved` after a save, checked against the reply's `sum`). Then:

1. **No load before a save** (`skipPull`) when the copy is held at `SYNC.srv`, the account's generation is known, no
   answers are logged from a refused save (`lg`) nor is a recovery replay due after a restore (below, "Confirmed answers
   kept"), no anonymous answers wait to move, no send's reply is missing, and it
   is not the page's first sync (which still loads: `repsPulled`). The held copy is merged as a load would have brought
   it (unchanged: `mine`). If another device saved since, the save's `at` gets `stale` with the load itself (`Code.gs`
   `load_`, read once the lock is released), before anything is counted or logged, and the app merges it and saves again
   at once, its answers still queued.
2. **Only what changed**: `dz`, `core.js` `dataDelta` against the held copy (per key; per unit inside an object such as
   a subject's progress), with `sum`, the checksum of the whole data (`dataSum`: every object's keys sorted, so the order
   a copy is spelled in does not matter). The sheet rebuilds the copy (`lightData_`, `dataPatch`) and keeps it only if
   its checksum is the app's, else answers `delta` before counting or logging anything (the answer caps included); the
   app then loads again and sends its data whole until the script version changes (`SYNC.nd`: never a loop of refused
   deltas).
   **The photo memory entry by entry** (`core.js` `DZ_DEEP`: `sm`, the global level's record, one entry per
   observation met; REE-395): from the script of `DZ_SM_SHEET` on (rule D4; `sync.js` `dzDeep`), a record changed
   goes in `p` without its memory, and `m: {unit: {sm: {p, d}}}` carries the observations that changed and the ones
   gone, which the sheet applies to its own copy's memory (`dataPatch`) before the checksum decides as for every delta.
   Taken only when the memory is an object on both sides and its patch is shorter; else the record goes whole, as to an
   older script. With no photo memory (the player state switched off) the delta is the one of before, byte for byte
   (`tests/smsave.test.js`). A save is then proportional to what the answer moved: with the state on in a measure
   (`tools/syncperf.js`'s player, 1,500 answers, a memory of 400 observations), 16.0 KB of delta a save fell to 2.9 KB
   (6.5 KB to 1.8 KB as sent, gzipped).
3. **Gzipped**: `{z: base64(gzip)}` (`CompressionStream`) when longer than 1 KB, else `{lt: …}`; wrapped either way. A
   body the script cannot read answers `zip`, and the app sends it unpacked until the script version changes
   (`SYNC.nz`).
4. The sheet adds the **old key names** to what it stores (`core.js` `withLegacy`, for an app from before the rename),
   serves loads under the new names only, and takes the hold's ids from `pt` only (`hold_` `light`: not the last 500).
5. A load of the copy the device holds (`have` = its revision) comes back `same: 1` without it (`syncGet` gives it the
   copy held when it asked).
6. **Waiting on a slow line**: a save goes 3 s after the first change not sent (`SAVE_WAIT.MS`); when the last sync took
   more than `SAVE_WAIT.SLOW` (8 s), it waits twice that, at most `SAVE_WAIT.MAX` (20 s) (`syncSoon`); leaving the app
   sends it at once.

`node tools/syncperf.js` measures it (the app's `sync.js` on the in-memory script, 1,500 answers of history, 35 KB of
progress): one device, per answer, 1 request (2 HTTP round trips), 2.6 KB up and 0.9 KB down, about 1.1 s on the line at
the field link's 86 kbit/s and 400 ms, where the full load-and-save took 2 requests, about 81 KB up and 92 KB down and
11.5 s.

**Answers whose save may not have counted them.** Answers logged from a refused save (`lg`) keep the replay asked for
(rules version 0), adopted again at every load and save until a save carries them (`lgFor`; an older app's per-subject flag `lgOk` is
dropped). A save whose fate is
unknown sets the same flag (`fateUnknown`): its reply never came (the line, a request cut by the background, no answer
in `SAVE.TIMEOUT`, a reply that is not the sheet's JSON) or the script failed in it (`server`). The sheet may have logged
and written it and another device saved over it since, so a plain merge could count its answers twice; the replay of
the log counts each once by its id. A subject whose replay that load cannot adopt (no replay in the reply, an answer
queued here older than the log's last one, the fish units not in yet) waits instead of merging, its rules version back
to 0 (`mergeSubject` `waitRp`). A subject's recovery replay after a restore takes the same path (below, "Confirmed
answers kept"). Tested in `tests/lightsave.test.js` (with a property test of light devices, a classic
one and an older app on one account); the harness is `tests/syncpage.js`.

### A save that fails

`sync.js` `SAVE`, `sheetCall`, `saveFailed`, `saveOk`, `saveRetry`; `tests/savefail.test.js`.

- A failed try of a passing kind (no reply, no answer within `SAVE.TIMEOUT` 90 s, a reply that is not JSON, or the
  sheet's `busy`, `stale` again, `lock`, `server`, `save`) is tried again by itself after `SAVE.RETRY` (5, 10, 20, 40,
  60, 120, then every 300 s) while the app is in view and online.
- A try during which the app went to the background (`visibilitychange` hidden, `pagehide`, `freeze`: phones stop a
  hidden page's network) is not counted and is tried again when the app comes back, at once, without the 30 s pull
  throttle. Leaving the app sends a save still waiting for its timer.
- **"Not saved" shows only once saving has failed `SAVE.RED_N` (3) counted tries in a row over `SAVE.RED_MS` (60 s) at
  least** (with the retries above: at the 5th try, 75 s after the first failure); `pin`, `wait` and `gone` are red at
  once. The red state is the account record's `SYNC.err` (`net` for a run of failures, else the sheet's error, as
  `saveFailed` sets it). The answers stay queued meanwhile and the whole queue goes at the next try.
- The run of failures is kept in the account record (`SYNC.fail`: `n` counted, `hid` cut by the background, `at` the
  first failure, `why`, `d`), so a reload keeps counting.
- Events (kind `sync`): `save failed: <error>` when the red shows, `save recovered: <error>` when a run with a counted
  failure ends with a save (the player saw nothing). Where says what the last failed try did, e.g.
  `load · no reply · 0.4 s · try 5 · 76 s · 0 hidden` (the step: `load` the pull before the send, `save` the send; the HTTP status when a
  reply came; its seconds; the tries; seconds since the first failure; tries cut by the background). The sheet's errors
  read as `sheet said <error>`. The admin's Errors page counts only `save failed` as failed saves and shows the last
  try; To do leaves out `save recovered`.

### Confirmed answers kept

A sheet restored from its backup has lost every answer confirmed since that backup, and the queue drops an answer once
the sheet confirms it. So each device keeps the answers the sheet confirmed for about 14 days and sends them again, once,
to a restored sheet (Pierre, 2026-11-27, REE-335; [decision](../decisions/2026-11-27-keep-confirmed-answers.md)).
`sync.js` `ACKED`, `ackedBatch`, `ackedAdd`, `ackedSignal`, `ackedClear`, `anonMoved`; `tests/acked.test.js`.

- **Kept**: a reply that says `log` puts the answers of that send whose id the sheet takes in `reefid-acked`, a record
  of this device only, for the account signed in: `{n, u, L, r, h, p}`, `n` the name, `u` the sheet's address that
  confirmed them (`app.js` `SYNC_URL`), `L` the answers, each `[time confirmed, answer as queued]`. One confirmed more
  than `ACKED.DAYS` (14) ago is no longer read, nor written again. At most `ACKED.MAX` (2,000, as `LOG0` keeps); a
  storage that refuses the record keeps its newer half, then nothing (the queue's own record matters more). Read again
  and written at once at each confirmation, so another tab's confirmed answers stay in it.
- **The restore signal is a new address**: a restored sheet is a new spreadsheet with a new script, deployed at a new
  `/exec` address that the app's `SYNC_URL` then names ([BACKUP.md](../BACKUP.md) "Restore", step 5). The next sync
  reads the signal before its load (`ackedSignal`, in `syncOnce` and `syncPull`) and finds the record under another
  address: its answers move to `r`, an Events line says `sheet address changed: N confirmed answers to send again`, the
  record names the new address, so they go once, and every subject the sheet replays is marked for its recovery replay
  (below), answers kept or not.
- **Sent again**: each save carries, after the whole queue, up to `ACKED.BATCH` (500) of `r`, never more than the 2,000
  answers the sheet logs from one send (`ACKED.SEND`, `Code.gs` `logAnswers_`), and the next batch follows a save that
  leaves some (`ackedDue`, also read by `syncPull`). The sheet logs only the ids it does not hold (`freshAnswers_`,
  `newIds_`): an answer the backup kept is neither logged nor counted twice, nor counted by the cap of 3,000 new answers
  per name every 6 hours. A save with a batch answered `busy` (that cap) holds the resend `ACKED.HOLD` (6 hours), so
  the next tries carry the queue alone. Once confirmed by the new address an answer is kept again, from that time.
- **The progress catches up right after the resend** (REE-364, the integrator's call: device-only, no stored format on
  the sheet). The first load's three-way merge with the backup's older copy would leave out every answer confirmed
  since that backup, and nothing would raise the count until a later replay. So the signal marks each subject the sheet
  replays (corals, fish, sea slugs) in the record, `p: {subject: time set}`, read no longer than `ACKED.DAYS` after it
  was set. While its mark holds, a subject asks for the replay of its whole log (rules version 0: `lgFor`, `rvAsk`,
  `rvsAsk`), every sync loads first (`skipPull`), its merge adopts that replay instead of merging (`mergeSubject`
  `recovered`, else `waitRp`), and a save's reply replay is adopted at the same version (`replayAdoptS`); the sheet
  replays a save after logging its answers (`Code.gs` `doPost_`), so the reply of the save that carries the last batch
  holds them all (rule D9). The mark goes (`ackedClear`) only when that subject adopts a replay from a request that
  left nothing to send again: a load sent with `r` empty, or a save that carried every answer left in `r` and whose
  reply says `log`. A subject whose units are not in yet (another subject's `rpUnits`: one not opened on this device)
  is not asked, keeps its plain merge and keeps its mark until they are. A save whose reply's replay leaves the data
  other than the data it sent is followed at once by another (`syncOnce`), at most `ACKED.AGAIN` (5) in one sync, so
  2,000 answers sent 500 a save end with the save of the progress the last replay gives; a replay that changes nothing
  (a resend held after `busy`) brings no further save. A pull that adopts one asks for a save (`syncSoon`).
- **Not signed in**: `LOG0` already keeps every answer played on the device until sign-in. On a new address
  (`reefid-anon-url`, the one this device last knew; `anonMoved`, at start-up), those played in the last 14 days and not
  queued are put back in `ANONQ`, once, with an Events line. A device that knew no address yet takes this one.
- **Rule D7**: the record is the account's; sign-out drops it and `reefid-anon-url` (`signOutClear`), and a record of
  another name is never read or sent. While answers are still to send again, Sign out asks a second click, as for
  unsaved answers (`bindSync`). A deleted or merged account's device is told `gone` and asked to sign out.
- No script change and no gate: the sheet already skips the ids it holds. A restore that keeps the address (a partial
  restore of a tab into the live sheet, BACKUP.md step 6) gives no signal: a restore epoch said by the sheet would cover
  it, a later option that needs a script change and a gate (rule D4).

## One-time notices after the first sync

For a signed-in player, the one-time cards (the update notes `recalcNotice`, the rules versions' cards `rvNotice` with
the apology `RV_SORRY`, the apology card `sorryNotice`, a subject's card `subjHello`, the leaderboard note
`boardNotice`) and the achievements check (`achCheck`: their toasts) wait for the visit's first sync (`sync.js`
`noticeLater`); so would the card of a learned mark taken away (`progress.js` `mxLostNotice`) and the achievements it
takes back (`achRecheck`), which show and take nothing while `model.js` `MXL.QUIET` holds (a card or a recheck still
due is dropped unseen; rule D6). The waiting notices go when its pull and merge are done (`noticesGo`, from the end of `syncPush` / `syncPull`, whatever the reply: offline, an error or a refused
code shows them at once from this device's state), or after `NOTICE.WAIT` (20 s) at most. Each is then decided on the
merged state: the progress and achievements of every device, and **the notices told on any device of the account**,
`reefid-sync-told` (`core.js` `TOLD`, `toldUnion`). Its tokens: `recalc:<note id>`, `rv:<version>` (a fish rules
version as `rv:fish:<version>`, `progress.js` `rvId`), `mx:<unit>@<its s.mx>`, `sorry`, `hello:<subject>-<mode>`,
`board`, `allmet:<subject>-<reason>`, `left:<subject>` (the custom quiz's reminder). The record is written when a card
is closed (`toldAdd`, with a save), merged as the union at each sync (`toldMerge` in `mergeSaved`) and in an account
merge (`mergeUsers`), cleared at sign-out with the account's keys, and deleted and archived with the account's data
(rule D7). Each card's own device mark (`reefid-recalc`, `reefid-rv-msg`, `reefid-mx-lost`, `reefid-sorry`,
`reefid-<dev>hello-<mode>`, `reefid-board-told`) counts too; the first time this code runs on a device, the marks it
holds go to the account signed in then, never to a later one (`progress.js` `toldSeed`, `reefid-told-seeded`), so a
shared device's next player never takes them. Not signed in: no wait, no tokens, the device marks only. Any script
stores the record as it comes. Tested in `tests/notices.test.js` and `tests/pages.smoke.js` `noticesAfterSync`
(`SMOKE_ONLY=notices`).

## The opening hold

The opening hold (`model.js` `holdStep`, LEARNING.md "Held while the player falls behind") follows a signed-in player
from one device to another. The load's reply carries `hold`, its CUSUM computed by `Code.gs` `hold_` over the player's
logged answers in time order since their last progress reset (`reefid-sync-coral-reset` in the saved data), leaving out
the gentle restart's answers (`|w`; the comeback's, `|c`, count with their own logged `e`), and `holdIds`, the ids of
the player's last 500 answers counted and of every answer from the request's `pt` on (as the replay's `ids`, up to the
2,000 a queue holds), so the app never adds again the answers of a send whose reply was lost. The reply to each
successful save carries both too, computed over every answer then logged in time order, so a device that sent answers
older than another device's takes the right value at once. `HOLD.SLACK` in `Code.gs` is `INTRO.SLACK` in `model.js`
(`tests/sync.test.js` replays the app's own `holdStep` on the same answers). One path for every subject the sheet
replays (`Code.gs` `holdSubjects_`, `holdsInto_`): a light request's reply (every app since the lighter saves) also
carries `holds`, `{subject: {h, ids}}`, each subject's hold over its own answers since its own reset
(`reefid-sync-fish-reset`…), as the device keeps one hold per subject (`model.js` `HOLDK`); the replay subject's is
`hold` and `holdIds` too, and a request without `light` gets those two alone, as before. Cached per player and subject
(`hold~<subject>:` and the name) until answers are logged or moved for that name; the cache entry carries `f`, how it was
summed (`HOLD.F`), and one without it (cached by the script before v251) is read again. **Each answer counts with its
full prediction from v251** (REE-376; Pierre, 2026-12-02 07:28, «2 oui»): `hold_` sums `core.js` `holdE` of the row, its
`Expected` with the format offset `o` of its `Scoring` record (the row's `Mode` and `Choices` give the guess rate; a row
with no offset reads its `Expected` as before), and the app (`model.js` `holdRead`) reads the same from the script of
`core.js` `HOLD_SHEET` on (rule D4: a reply's own `v` for `holdSync`, the last one seen for `holdStep`), the logged `e`
alone before it. From v291 a row whose `Scoring` says `b` (the player state scored it with a format part of its own)
reads its `Expected` alone (REE-472), and the app the same from `core.js` `HOLD_STATE_SHEET` on; the script before
drops `b` when it logs the row, so such a row keeps the offset there. No new column, request field or reply field, and no rules version (rule D5): the hold decides when a
card opens and how far the photos aim lower, never the progress, so no replay changes (`tests/holdfull.test.js`: the
device and the sheet sum the same hold on the same log). The app adopts each subject's own
(`sync.js` `holdOf`, `holdAdopt`, as that subject, [record](../decisions/2026-11-20-one-hold-path-app.md)) from `holds`
when the reply carries them; in a reply without `holds`, the replay subject's
alone from `hold` and `holdIds`, the other subjects keeping the device's; a subject the reply leaves out keeps the
device's too. The app (`sync.js` `mergeSaved` for each subject it merges, every subject after a save, then `model.js`
`holdSync`) adds the answers of that subject the sheet has not confirmed yet (`SYNC.log`, without the `|w` ones and
those before its reset) and takes the result as that subject's hold (`reefid-hold`, `reefid-fish-hold`…): the same sum
over the same answers on every device. A reset made on this device and not sent yet ignores the reply's hold of that
subject. A player not signed in keeps the device's hold only.

## Full replay

Progress is recalculated from the whole answer log, automatically, whenever the progress engine changes (rule D5,
LEARNING.md "Full replay"); the log is the reference for progress (rule D9).

**The engine is the app's.** `core.js` is embedded at the end of `Code.gs` between
`// BEGIN core.js (generated by tools/sync_core.py, do not edit)` and `// END core.js`, inside a function that gives it its own `module`, so its names
stay out of the script's globals (where `TRUST`, `PHOTO_W`, `MEM`, `PLAYER0` are Code.gs's own); the script reaches it
as `CORE_`. `tools/sync_core.py --fix` writes it (and `tools/sync_gs.py --fix`, which writes all of `Code.gs` from
its parts and this block), `--check` runs in CI, and the self-updater installs it with `Code.gs` (one file). Code.gs
keeps its own `pctOf_` and the Elo of `stats_`; `CORE_` serves the replay.

**Asking.** Requests carry `rv`, the rules version this device applied (`sync.js` `rvApplied`, key
`reefid-sync-coral-rv`, synced with the progress): `GET ?…&rv=N&pt=T`, `POST {…, rv, pt}` (a save) and
`POST {anon, anonAnswers, rv, pt, reset, rvs, sreset, sstart}` (a device that never signed in). Signing in to an existing account takes the account's
`reefid-sync-coral-rv` (0 when its data has none), never the device's (`sync.js` `signIn`).

**Replaying.** When `rv` < `CORE_.RV` (`core.js` `RVS`), `replay_` replays the player's rows of the Answers tab since
their last reset (`core.js` `replayProgress`, with `stats_` `mem` and `conf`, and the units' `look` and `fam` from
`data.json` on GitHub through `subjGen_`, below; none when they cannot be read). One path for every subject (rule S1;
one-engine audit step 9): `replay_`, `rplMake_`, `boardRpl_` and `board_` take the subject's id and read its own rows,
units, variant table, rules versions and Replayed tab; the request's unprefixed `rv` is the corals' (`core.js`
`replaySubject`), and the pooled statistics are read only for a subject with `SUBJECTS` `offsets`. The reply carries
`replay: {rv, n, rec, ids}`: `rec` the replayed record per unit and `~level`, replayed with today's rules, the known mix-ups term
included (`core.js` `CF_LOGGED`: the app's own term taken out of the logged `e`), with per unit `lm`, the time of the
last miss that left its progress below the learned mark's keep rule (`core.js` `mxKeeps`), so `replayedOf` drops a mark
passed before it, as the game does; `ids` the ids of the rows replayed from the request's `pt` on (the time of the
oldest answer the device still queues) and at least the last 500, so a lost reply's answers still queued are never
counted twice. The anonymous request also carries `reset` (the device's `reefid-sync-coral-reset`): its replay counts
only the answers since. The first-launch answer's prior enters the replay at each answer (`core.js` `replayProgress`
option `starts`, `startPriorAt`; [cards.md](cards.md#replayed-with-the-progress)).

**Kept.** Replays are stored in the **Replayed** tab (the tab `SUBJECTS` coral `replayed` `tab` names; `Code.gs`
`rplTab_`): Name (or `~anon <id>`), Rules (rv), Rows (n), Since (the cache
identity, `rplSince_`: the reset in ms, then `#` and the first-launch history's fingerprint `core.js` `startFp` when
there is one, then `~` and the structure stamp when it is not `''`, below), Updated, Record
(JSON in 45,000-character chunks from column F); a row is reused while the rules version, the row count, the reset, the
fingerprint and the stamp are the same, and the reply sends that fingerprint with the replay (`fp`). The player's
Progress data and RAs copy is never written there. Admin delete, merge and rename drop the player's Replayed row. The
Answers tab is read once per request (`answerRows_`, shared by `hold_`, `stats_` and `replay_`). An app without `rv`
gets no replay. The admin shows the replayed values (Players' Progress column and "↻ saved" marks, the Journey's
Progress).

**Adopting** (`sync.js` `replayAdopt`; LEARNING.md):

- A reply to a save or an anonymous send is adopted only if the device's reset is still the one the request carried (a
  reset made while it was on its way: the next reply brings the replay from the new reset), and only if its `fp`
  matches the first-launch history the device now holds (else the save that follows carries the merged history and
  brings the right replay). The reply to an anonymous send is ignored when the device signed in or changed anonymous id
  while it was on its way (`sendAnon` keeps the id it sent).
- After an adoption the merge baseline `SYNC.base` is the sheet's replay itself, without this device's own uncounted
  answers (`core.js` `replayBase`), so this device's unsent answers stay on top at the next merge (otherwise two devices
  adopting the same log count it twice, an older app's answers are dropped, or an unsent answer is taken into the
  baseline and lost).
- `mergeSaved` keeps the device's progress over a saved copy whose `reefid-sync-coral-rv` is below the device's (an app
  from before the replay saved it, or a copy older than the replay): the copy is not merged, and the device's version
  goes back to the copy's, so its next save (`syncPull` asks for one) brings the replay of the whole log again. The
  exception is the copy this device saved or loaded last, unchanged since (the reply's `rev` is still `SYNC.srv`;
  `mergeSaved` `mine`): already part of its progress, it is never merged nor taken for an older app's.
- A replay adopted from a save's reply is followed at once by one more save carrying the adopted version (`syncOnce`),
  so the saved copy reaches the rules version and the replays stop; only when the data it leaves differs from the data
  that save sent, at most `ACKED.AGAIN` (5) such saves in one sync, whatever retries each used (REE-364).
- A reset this device made that the sheet's copy lacks, or a reset from another device while answers after it are unsent
  here, also sends the rules version back to 0, so the save that follows brings the replay since the reset.

### Other subjects' replays

A subject with `SUBJECTS` `replayed` (the fish and the sea slugs; `core.js` `replayedSubjects`) is replayed by the same
`replay_` from its own rows (`subjRows_`, from the same read of the Answers tab as `answerRows_`), into its own tab
(`Replayed <name>`, `rplTab_`), asked by `rvs` and sent in `replays` (`replays_`), with its own units:
`replayed.gen` over its `replayed.file`, else its first pool file, read from GitHub (`Code.gs` `subjFile_`). The fish's
are `core.js` `treeReplayGen` over `fish.json`: the families' and the scientific genera's `look` and family line as the
app's `treeGen` and `treeGenera` build them (`tests/fishreplay.test.js`), cached 6 hours as `sgen1:fish`; the sea slugs'
`seaslug.json`, `treeReplayGen` at the genus, cached as `sgen1:seaslug`. None of `stats_`'s photo numbers are used (a
subject with `SUBJECTS` `offsets` only: the corals); every fish answer is logged with its scoring record and replays as
the game scored it.

**The species by their scientific names** (v198;
docs/reviews/2026-11-18-species-step2-plan.md): both subjects' units also hold one unit per species under a genus
unit, `sci:` and the species id in letters and digits (`core.js` `LEVELS`, `spUnitId`, `treeSpUnits` `'sci'`:
`sci:s091`, `sci:xgoniobranchussp5`), with the other scientific species of its family as its look-alikes, its family's
line, and its genus as the unit it starts from (`from`), so a wrong pick of one counts against the species given (rule
L2) and nothing moves its genus, its family or its common-name unit. The Answers tab's patterns take such a key as
they are; a smaller fault's kind rides in the scoring record (`z`, above). `tests/scisheet.test.js` saves such answers
to the in-memory sheet and checks the replays it serves; the app's own units gain them in its app PR, so
`tests/fishreplay.test.js` compares every other unit with the app's until then.

- **Asked per subject** by the rules version the app applied to it (each subject its own list: the corals' `RVS`, the
  fish's `FISH_RVS`, `core.js` `rvsOf`, `rvOf`, so a fish replay never makes a coral device take its replay again):
  `POST {…, rvs: {fish: rv}}`, `GET ?…&rv_fish=N`, an anonymous send with `sreset` and `sstart` ({subject: the device's
  reset and first-launch record}); a signed-in player's reset and first-launch answer are the subject's keys of their
  data (`reefid-sync-fish-reset`, `reefid-sync-fish-start`). The reply carries `replays: {fish: {rv, n, rec, ids, fp}}`
  beside the corals' `replay`; an app that sends no `rvs` gets none.
- **Kept** in the subject's own tab, **Replayed Fish** for the fish (`rplTab_`, the same columns). A tab found empty,
  made by hand or by anything but `sheet_`, gets its header there too, and `find_` reads no name in an empty tab
  (`tests/fishadopt.test.js`). A record kept for a player whose key is a member every plain object inherits
  (`constructor`, `__proto__`) is never reused but made again. The rows are dropped with the corals' when an account is
  deleted, merged or archived, or a device's answers are claimed (`rplDrop_`). `Code.gs` `rplRec_` still reads a record
  kept in the older `{P, F}` form.
- **Adopted** as the corals' (`sync.js` `rvsAsk`, `rv_fish` on the load; `replayAdoptS`, run as that subject, with its
  rules version `reefid-sync-fish-rv` (`rvKey`), its reset as the cutoff, its units from `UNITS` `gen` and none of the
  corals' photo numbers; `mergeSubject` takes its rules version into the merge, `rpOn`), with no floor (rule D9: a bar
  may go down) and its own rules versions (`FISH_RVS`; a card told as `fish:<version>`, `progress.js` `rvId`, none for
  the fish's later versions). A refused save's answers (`SYNC.lg`, or a save whose fate is unknown) are not merged while
  the subject's replay cannot be adopted (its units not in yet, or no replay in the reply): its rules version goes back
  to 0 and the replay of its whole log is adopted once it can (`mergeSubject`).
- **The log is the only reference** (rule D9; LEARNING.md "The log, the only reference for progress"): `core.js`
  `replayedOf` and `replayBase` take the replay's record and answer count of a unit also when the device holds more
  answers there, and a unit the log has no answer on loses the answers the device counts on it; the level's answer
  count too (rules version 15, fish 7, sea slugs 4), the app's checkpoints counting on their own answer clock
  (`model.js` `tally`, ticked by `sync.js` `clockTick` before a merge or an adoption moves the count); no floor; no card for the recalculation (rules D5, D6); and the app never adopts
  a replay of a rules version newer than its own (`replayAdoptS`, `rvOf`), which it could not hold.
- A device that never signed in asks for the other subjects' replays as a save does (`sync.js` `sendAnon`: `rvs`, the
  structure stamps, `sreset` and `sstart` by subject; `Code.gs` `anon_` `replays_`) and adopts them (`replaysAdopt`,
  each subject's reset as sent the cutoff); signing in drops the device's fish rules version as the corals'
  (`signIn`), and sign-out clears it.

### Replays under the content editor's structure

A subject with `SUBJECTS` `structure` (the fish) has its units made from its first pool file with `curation.json`'s
circles and pairs laid over it by `core.js` `contentApply` (`subjRpl_`; the curation read from GitHub, its structure
entries kept as `scur1:fish` with their fingerprint `structFp`, the units and the stamp as `sgen6:fish:<fingerprint>`,
6 hours, so `fish.json` is read again only when the entries change; the cache names `sgen6`, `stree4` and `svar2` are
bumped when what they hold changes, so no cache of an older script is read, as `sgen4` and `stree3` were before the
scientific species; `sgen` is bumped too with a rules version that replays every player for a change of `fish.json`
itself (a look-alike pair of the instance's layer: `sgen6` with the Flounders and the Soles, `FISH_RVS` 13), so that
replay never reads units cached from the file before it; the units are about 560 KB for the fish and 100 KB for the sea slugs, in parts). The 15-minute
trigger reads the curation again before the leaderboard's replays (`subjStRefresh_`), and a device whose units hold a
stamp the sheet does not (`stn`, `sn_fish`) makes it read it at once, at most once a minute (`subjStSeen_`).

The app says the stamp its progress was replayed with (`sts: {fish: stamp}`, `st_fish`; `sync.js` `stsAsk`); when it is not the sheet's, the sheet replays the log at the same rules version, and the reply says the
stamp (`st`, left out when `''`). The app adopts it as a replay (`replayAdoptS`: the same rules version under another
stamp; no card, rule D6) and keeps the stamp with its progress data (`reefid-sync-fish-st`, `stKey`: held as a key from
its first request, `''` for the base's, so its saves always say it; a whole copy saved without it keeps another
device's, `core.js` `keepSubjectKeys`; dropped at sign-in and sign-out as the rules version, and by `core.js`
`mergeUsers`: a merged record is no replay). A saved copy under another stamp than the device's is never merged into its
progress: the rules version goes back to 0 and the replay of the whole log is adopted instead (`mergeSubject` `stOff`).
The stamp joins the Replayed tab's cache identity after a `~` in the Since cell (`rplSince_`; a row of the base's
structure reads as before), and the leaderboard replays a listed player whose saved data says another stamp
(`boardRpl_`; the public `board_` reads the stamp from the cache only, never fetching). A curation that cannot be read
replays nothing: never the base's structure in place of the editor's. With every fish answer logged with its scoring
record, the replay scores each as the game did, so what a structure change moves in a record is a unit leaving or
joining the units (a family in or out of every circle, the genera of a family leaving or joining circle 1); the pairs,
the circles' parts of the score and the path move in the app (`tests/structure.test.js`).

**The leaderboard's tree.** With the units, `subjRpl_` makes the subject's score tree (`SUBJECTS` `replayed` `tree`:
the fish's `core.js` `treeBoardTree`, `treeScoreTree` over `treeGen`'s families and `treeReplayGen`'s genera, the app's
own `UNITS` tree; with the species level, the app's species tree `treeSp`, `treeScoreTree` on; with the scientific
species, `treeScoreTree` `sci`: each species its own entry with its `sci:` unit in the scientific place, about 33,600
characters and 662 entries, a player with none answered at the same %; the sea slugs', `treeBoardTree` at their unit
rank, their 78 genera on the trunk and 206 species entries) from the same file and
curation, checked as a tree an app sends (`boardTreeOk_`) and kept as `stree4:<subject>:<fingerprint>` (made again when it
is missing beside cached units). `board_` ranks by it, from the cache only (`subjTreeKept_`), so the board's weights per
family and circle follow a circle Publish within the trigger's 15 minutes, whether a device saves or not, and a device
still on the old units cannot send the old tree back into force. When it is not cached, the board takes the tree the
apps sent (`boardUnits_`). The apps keep sending theirs (no gate). A subject whose apps send a list of units, not a tree
(the sea slugs' apps today), is ranked by that list's mean, and a list never replaces a tree kept (`boardUnitsSave_`).

**The corals too.** The subject the sheet replays (`SUBJECTS` `replay`) declares a structure (its look-alike pairs), so
its units come the same way: `subjGen_` through `subjRpl_` (`data.json` with the curation's pairs laid over it, `SUBJECTS`
coral `replayed` `gen`: `core.js` `genLooks`, cached as `sgen2:coral:<fingerprint>`, the curation's entries as
`scur1:coral`), refreshed by the same trigger (`subjStRefresh_`), and none while the curation cannot be read. The app
says its coral stamp on a load (`st_coral`, `sn_coral`), a save and an anonymous send (`sts.coral`, `stn.coral`;
`sync.js` `stsAsk`); `stMain_` reads it for `replay_`, which replays at the same rules
version when it is not the sheet's, keys the Replayed tab's Since cell by it (`rplSince_`) and says it in the reply
(`replay.st`, left out when `''`); the app adopts it as the fish's (`replayAdoptS`, `reefid-sync-coral-st`). The
leaderboard's replays (`boardRpl_`) and the admin's Players (`replayedAll_`) read the same stamp. `data.json` is thus
read three times every 6 hours (the units under the pairs, the slate, the photo pools).

## The leaderboard follows the rules

Whenever progress is recalculated, the leaderboard is recalculated for every player, whether they come back or not
(rule D8). For every subject with a board and rules versions (`core.js` `rvsOf`: the corals' `RVS`, the fish's
`FISH_RVS`, any subject's `replayed.rvs`; no per-subject code), `board_` ranks a player whose saved copy applied an older
version (its `reefid-sync-<subject>-rv` key below `rvOf`) by the progress and level their app will hold once it adopts
the replay: `core.js` `replayAdopted` (the one `sync.js` `replayAdoptS` adopts with: `replayedOf` over the saved copy,
and for a subject replayed with a floor the units kept from the copy floored and the floor's typed opportunities kept)
of the record the subject's Replayed tab keeps for today's rules, row count and reset (`boardRpl_`, the same test as
`replay_`'s reuse). The level is the replayed one too (`replayedOf`: the replay's ability and answer count), from
`ELO_MIN` answers. With no record kept yet, or a player up to date: the saved copy's. The board reads only (one read of
the Answers tab and of each Replayed tab, only once a player behind is met; nothing fetched, no lock) and stays cached 5
minutes. One path for every subject (rule S1; one-engine audit step 9): a subject's % is over the units its apps last
sent (`boardUnits_`), else the tree the sheet makes (`subjTreeKept_`), else, for the save summary's subject (`sumSubj_`:
the subject of the unprefixed fields, the corals), the "By genus" columns (`sumUnits_`); that subject alone falls back on
the RAs Progress column when its % cannot be read.

**The Level board** (REE-441; `board_`, `levelGate_`; the page, [achievements.md](achievements.md#the-leaderboard)). Beside
`rows`, the reply carries `lvl: {rows, groups, gate}` for a subject with a served model (`stmNow_`, read in the form of the
rows, `stateModelsAsk` with `idKept`) and units to count over (the board's list, or a tree's families `T.f`): the same
rows, only the players the gate lists (`core.js` `levelAdmit`), ordered by level (then progress, then name), their level
the `th` of their record whatever its answer count, in the same scopes (`groupBoards_`). A player is read from the same
progress as the Progress board (the saved copy, or the replay kept for a player behind the rules, rule D8) and is
listed when their record is on the state of today's model (`G.sv` is the model's `v`: another model's logits are not read),
their root's 90% interval through B is at most D = 20 points of expected success wide (1.25 D for a player already listed),
and a quarter of the units hold a part of their own (`st`). B is closed-form, from the served model alone (equal weight
per unit, and per species of a unit where the model has a species level; the format, photo memory and photo level
folded into the chance): `core.js` `levelRef`. Who is listed is kept in the script property `LEVEL_IN_<subject>` (the
lower-case names), written when it changed, by a board read that takes no lock; two reads at once may lose a name, which
the next read lists again while the width is at most D. The Progress rows and the 200-answer Elo are unchanged. Cached
5 minutes with the board.

The records are made ahead by the 15-minute trigger (`autoUpdate`, once it finds the script up to date, after the
one-shot migrations: `boardWarm_`): every listed player (opt-out, admin hide and archive left out) behind the rules
whose record is missing or stale gets the replay `replay_` would make (`rplMake_`, outside the script lock; `data.json`,
`fish.json` and the photo statistics fetched there if not cached), all written under one short lock (`rplPut_`), each
only if, read again under the lock, nothing it was made from changed meanwhile: the account still there under the same
name and code and listed, the same saved data, the same answers of that subject since its reset, its Replayed row as
read (rule D7: an account deleted while its replay was made never gets its row back; otherwise the record is dropped and
made again at the next run if still needed). One player's failure never stops the others' (the board falls back to the
saved copy for them). Every map keyed by a player name has no prototype, `core.js` `replayProgress`'s per-player map
too. New replays start only within `BOARD_WARM_MS` (150 s) of the run, the rest at the next run; a board that got one is
dropped from the cache, and the Deploy log counts them. The player's own next sync reuses that record (`replay_`), so
the board shows what their app then shows. After a merge that appends a rules version, the boards follow within about 30
minutes (the self-update, then the next run). `tests/board.test.js`.

## Pooled photo statistics

The photo statistics pool every trusted player's answers (photo Elo, confusions, photo memory, genus and format offsets;
LEARNING.md). They are built incrementally, so a request never reads the whole Answers tab.

**Served from a snapshot.** `?stats=1` is served by `Code.gs` `statsServed_` from the snapshot (cached 20 minutes in
parts, `statsS<VERSION>`), and by `stats_(true)` only while there is no valid snapshot (one made by this version, at most
an hour old, after the last delete, merge or archive). `stats_` keeps its own cache (`stats17`), 10 minutes, in parts
(`cacheBigPut_`: the corals' result is over the cache's 100 KB a value), stamped with the `Answers` tab's last row and
the mark of its last rewrite (`STATS_DIRTY`): a saved answer, or a row moved or deleted, makes the next call build it
again (REE-411).

**The fold** (`statsFold_`, run from the 15-minute trigger after the leaderboard's replays: `statsFoldRun_`, skipped when
the run is already 4 minutes old). It reads the rows after its cursor 2,000 at a time, at most 30,000 rows and 60 s a
run, and the next run goes on. Once it has read the last row it **settles** the answers older than a day (`STATS.LAG`)
in time order, keeps the newer ones **pending** (folded again on top at each run, for what is served) and writes the
reply, under the script lock (a delete, merge, archive or rewrite of the log since the run began, or the lock busy:
nothing written, the next run goes on). It gives exactly what `stats_` makes from the whole log
(`tests/statsfold.test.js`, at 6 to 100,000 rows a run, through every rebuild). `stats_` reads the answers oldest first
by their time, decides who is trusted on each player's whole log, leaves out `sxSet_`'s ids and checks the photos
against today's pools, so the fold **starts again from the first row** (a rebuild, in the same bounded steps, the last
reply served meanwhile) when an answer is logged older than what is settled (a device a day late), a player with settled
answers changes trust, the ids left out change, a game pool changes for a photo already folded (`statsPoolFp_`), the log
is rewritten (`statsDirty_` from `relabel_`, `dropRows_`, `anonDelete`, a one-shot migration: a sign-in's anonymous
answers, a merge, a delete), the script version changes, the snapshot is missing or unreadable, or its cursor disagrees
with the Script Property `STATS_FOLD` or its row no longer holds the answer id it read. `stats_` and the fold run one
step (`statsStep_`, `statsOut_`; `core.js` `photoEloStep` for the photo Elo, the admin's `eloReplay` the same;
`fmtPoint` and `fmtFit` for the format offsets, `fmtOffsetsOf` their sum; `ptimeStep` and `ptimeInto` for the photos'
time terms), so a change to the statistics changes both at once.

**The photos' time terms.** A photo with a time term carries three more numbers in its `photos` entry, after the five:
the time term, the enlargement term and the information its rating has gathered (`core.js` `ptimeInto`, `ptimeOut`;
LEARNING.md "The photo's time term"); a photo with neither term keeps its five. The app reads them from every `?stats=1` reply (`model.js` `ptmOf`). The corals' full replays read the time term too
(`replayProgress` photos: a right answer's time netted of it, LEARNING.md "The player's time net of the photo's"). On the real log of 2026-11-20 they add about 25% to the
corals' `photos` (79 to 99 KB) and 19% to the fish's.

**The `Stats` tab** (internal, versioned by `STATS.FMT`, 4: no other code reads it). Columns Part, Version, Updated,
Rows, Roster, Note, then the JSON in cells of at most 45,000 characters from column G (`statsPut_` adds the columns a
longer JSON needs; a new tab has 26). Row 2 is the reply served (what `?stats=1` sends, no player); row 3 the fold,
which keeps by admin id (`aid_`, never a name) each player's trust counts, ability, photo memory buckets, timed answers
and enlarging habit (the time terms' `tm`, `core.js` `ptimeNew`) and the pending answers (unit, answer, mode, photos,
choices, expectation, seconds, enlarged, rank), about 45 characters per answer row at 6,000 rows (270 KB, 7 cells) and
22 at 50,000 (1.1 MB, 25 cells) before the time terms, which add each player's timed answers (a few hundred keys) and
five numbers per rated photo; row 4 the admin's part (below). A delete, merge or archive, a change to who
is left out and `anonDelete` blank the fold and the reply at once (rule D7, SECURITY.md "Removed accounts"). Run times
measured in node on the in-memory sheet (Apps Script adds the Sheets reads and writes): a first build 0.2 s at 6,000
rows and 1.2 s at 50,000; a run with a quarter hour's new rows 0.06 s and 0.3 s.

**The replies kept** (REE-516; [the decision](../decisions/2026-12-12-offer-replay-inputs-kept.md)). From **row 5**
down, each subject's tab keeps every reply the fold writes to row 2 to be served, once, by its stamp (`keptStamp_`: 12
letters and digits of the SHA-256 of its text), so an offline replay of the offers can give a device the pooled
statistics its selection record's `ps` names (docs/spec/answer.md "Context"). A kept row: Part `kept`, Version, Updated
(ISO text to the millisecond), Rows and Roster (the fold's), Note (the stamp, then ` on <stamp>` for a delta, then the
characters of its text), then the text as gzip in base64 from column G (`zip64_`). The text is the reply whole, or a
delta on the reply kept just before it (`keptDelta_`: the entries of `photos`, `conf` and `gd` that changed or went,
the rest whole; a photo whose only change is its difficulty moved by its unit's offset, which moves every photo of a
unit answered, is one character of its unit's moves, not its entry) when that is under half its length and rebuilds
the reply to the character (`keptApply_`); whole again after 200 deltas in a row, and whenever row 2 no longer holds
the last reply kept (after a delete, merge or archive blanked it). Prepared before the fold's lock (`statsKeepPlan_`),
written under it (`statsKeepPut_`, which adds the grid rows a new row needs: a new tab has 1,000). **Retention**
(`statsKeepTrim_`, before each new row, so a failed write never stops it): **300,000 characters of text a
subject** (`KEPT.CHARS`), and 30 days and 3,000 rows at most, the oldest dropped first; the first row left, when a
delta, is first written whole from the rows before it (checked against its stamp); the newest is always kept. The kept
rows hold no player: a delete, merge or archive blanks rows 2 to 4 and leaves them (rule D7's pooled photo
statistics). Not kept: a reply `stats_` makes from the whole log while no snapshot may be served (after a new script
version, until the next trigger run; usually the same text, which the next fold keeps).

**Their size.** Measured read-only on the sheet of 2026-12-12: the corals' reply about 200,000 characters, the fish's
about 556,000; gzip in base64 takes about 23% of it (the fish's about 127,000 characters, 3 cells). The fold's history
is not kept, so how often row 2 changes is read from the Answers tab: a reply changes in each 15-minute run with new
answers of its subject, which over the 30 days to 2026-12-12 gives 78 windows for the fish (14 active days, 47 in the
last 7 days), 81 for the corals (19 active days) and 3 for the sea slugs. A delta then holds the answered photos'
entries, one character per photo of each unit answered, the pairs offered and the unit offsets: about 2,000 to 5,000
characters once zipped [estimated]. With whole rows only (the first version of this design) 30 days would have kept
about 7 million characters, near the Answers tab's whole text (about 7.2 million: 6.84 million measured over every
column but the name, typed-text and device columns), so the budget was set to 300,000 a subject: about 620,000 in
all, under 8% of the sheet's text (Answers and the Stats tabs' served rows alone hold about 8 million). It keeps about
a week of the fish (one whole row and some 40 deltas) and about three to four weeks of the corals: the replay's
extraction (`statskept.js --plan`) is run within a week to lose none, as snapshots every 3 days or less in Drive Reef_ID,
merged by stamp, a possible gap named (`tools/sheetdata/keptarchive.js`, REE-525; its
[README](../../tools/sheetdata/README.md#the-kept-pooled-statistics-replies-their-archive)). Cells: the rows fit inside the Stats tabs'
existing grids (1,000 rows each), so the spreadsheet's 1.33 million grid cells (of Google Sheets' 10 million) do not
grow, and no cell passes 45,000 characters (Sheets' limit is 50,000). Read offline only by
`tools/sheetdata/statskept.js` (its plan of ranges, the rows rebuilt and checked against their stamps, and the device's
set of replies found by `ps`); nothing served, scored or replayed reads them. The reply a device stored is the kept one
translated into the unit ids it held (`core.js` `idStats` with its `idform`): the reader leaves that to the caller.
Tests: `tests/statskept.test.js`.

**Per subject.** Every subject with game photos (`SUBJECTS` `pool`: the corals, the fish, the sea slugs) has its own
fold, snapshot and reply, made by the same rules over its own answers (`stats_(read, sid)`, `statsFold_({sid})`,
`statsServed_(sid)`; `statsSid_`, the corals by default). The fish's are in the tab `Stats Fish` (`statsTab_`), their
cursor `STATS_FOLD_fish` (`statsProp_`), their caches `statsS<VERSION>:fish` and `stats17:fish`, served by
`?stats=1&s=fish`; the sea slugs' in `Stats Sea slugs`, cursor `STATS_FOLD_seaslug`, caches `statsS<VERSION>:seaslug`
and `stats17:seaslug`. The trigger folds each subject after the other while the run is under 4 minutes. A rewrite of
the log marks every subject's fold; a delete, merge or archive blanks every one.

- The sea slugs' pool is `seaslug.json`, `seaslug-game.json` and their part of `curation.json` (`SUBJECTS` `seaslug`
  `pool`, read by `core.js` `POOLS` `entries` through each file's role, `pool` `as`, and the subject's own curation
  part, `treeCur`), their genera the units; cached as `pool4seaslug` (about 110 KB, in parts).
- The `?stats=1` reply names the subject it rates (`s`). **The app reads the sea slugs' own** (`SUBJECTS` `stats`: the
  script version that serves them; `sync.js` `loadOwnStats`, asked for the subject on screen with the corals' every 10
  minutes and when the player switches to it, kept only from that script and only from a reply naming that subject,
  stored as `reefid-photo-stats-seaslug`; `model.js` `statsJoin` joins their photo ratings, genus offsets and confusions
  to the corals' in `PSTAT`, `PGD`, `PCONF`, whose keys are the subjects' own photo and unit ids). Their draw, traps and
  data look-alikes follow their players' answers; their photo memory and format offsets stay the prior and none
  (`pmem`, `pfmt`), as the sheet's replay of them reads none.
- The fish's rows are rated at the rank each question asked (a family or a species unit as the "genus" of the
  hierarchical photo Elo, its pairs among the choices offered). **The app reads the fish's own** from v189, the same
  way (`SUBJECTS` `fish` `stats`; stored as `reefid-photo-stats-fish`): their photo ratings,
  unit offsets and pairs join the corals' in `PSTAT`, `PGD`, `PCONF` under keys of their own (photo ids, `f:`, `g:`, `s:`
  unit ids), so the fish draw, traps and look-alikes follow their players' answers. A photo shown at several ranks is
  rated under the last unit that rated it, which every reply names as each photo's 5th element from v189 (`statsOut_`,
  `core.js` `eloOf`); `model.js` `photoDiff` swaps that unit's offset for the one of the unit asked (LEARNING.md
  "Hierarchical photo Elo"). The reply also carries `mem`, `memn`
  and `fmt`, which the app ignores for the fish (`model.js` `pmem`, `pfmt`: the prior and none), as the sheet's replay of
  the fish reads no pooled number: each answer carries the scoring record it was scored with (`core.js` `scoreRec`), so
  the device's record and the sheet's replay stay equal (`tests/fishstats.test.js`). FISH_PATH.md's confusion views
  (family to family, species to family, shrunk to the family's) are not built.
- **Quota with three subjects**: one fold per subject per 15-minute run (a run reads the new rows only, a rebuild the
  whole Answers tab 2,000 rows at a time, 60 s at most a run), one `pool4` entry per subject in the script cache (the
  corals' about 43 KB, the fish's about 670 KB, the sea slugs' about 110 KB, each in parts under 100 KB), and one more
  `?stats=1` request every 10 minutes per device playing the sea slugs or the fish (served from the snapshot's cache; the
  fish's reply is about 125 KB on 2026-11-18, about 40 KB more with each photo's unit from v189, growing with the
  photos rated and the pairs offered; the served reply is cached in parts, `cacheBigPut_`).

**The other readers** use the numbers over all the data, stored, never simplified. The admin's `readStats`
(`POST {readStats, token, s}`, `s` the subject, the corals without it) is served by `statsAdmin_` from row 2 and **row 4**, the
admin part the same run writes (`Part` `admin`; both rows carry the run's start in Note, so a reader never mixes two
runs): each player's ability by admin id (`ras`, rounded as `stats_` does, less the answers of a deleted account, the
fold's `D`, and less the players archived at the time of the read, `archivedSet_`) and `skip`, with `chk: 1`; never
cached. The replays (`rplMake_` for a subject with `SUBJECTS` `offsets`, the corals; `replayedAll_`) read the pooled
statistics through `statsServed_`. Each
makes `stats_` itself when the snapshot is not served (missing, older than an hour, another version, older than the last
delete, merge or archive, or rows 2 and 4 from two runs). The other subjects' replays take no pooled statistics. In
`tests/gas.js` the snapshot is off unless a test asks for it (`opts.stats`).

## Events and pages

The app queues events (`ev`, `reefid-evq`) and sends them in batches (`sync.js` `evBatch`, `sendEvents`). The sheet's
`events_` keeps only the kinds it knows (`EVK`: `err`, `photo`, `sync`, `pulse`, `load`, `pages`, `fromhome`, `card`,
`cmp`) in the Events tab, whose admin read (`readEvents`) is the last 3,000 rows; the summaries of `pages` and the
cards-seen log (`card`, `cmp`) have a tab of their own each. Like every request, never sent from a local copy.

- **An event id is logged once.** Each event carries an id whose first 8 base36 characters are its creation time
  (`Date.now()`, `sync.js` `ev`). `events_` skips an id already in its tab (Events, or Pages for `pages` events). It
  reads the Id column of the tab's last 2000 rows (`EV_WINDOW`). When an incoming id was made before the window began
  (`evIdTime_`, `evWindowTime_`; an id without a time counts as older), the request reads the rows before the window
  too, so a retry from a device that stayed offline after a lost reply is still skipped however many rows came since.
  The window began at the median made-time of its first 200 ids plus an hour: rows are appended as they arrive and an
  old event can arrive late, so the first row's time is no bound. A normal request reads the window only; a tab of 2000
  rows or fewer is always read whole. The check assumes that most of those 200 rows were written soon after they were
  made. Answers have their own check over every id (`newIds_`).

- **The one-tap questions and the tips** log as `pulse` events: `r` as text in the Message column and `src` (the item,
  or `tip:<id>`) in the Where column; Detail keeps `r` only for `easy`, `ok`, `hard`, the codes the difficulty items
  use; a row with an empty Where counts as the first item (`PULSE0`). The admin reads them in To do › Errors
  ([cards.md](cards.md#one-tap-questions)), each subject's apart: the subject of the Page column's address
  (`admin.js` `subjOfHash`).
- **First page from Home** (`fromhome`): which page players open first from Home, so the loading tiers ("Load order in
  tiers") can follow real use. `app.js` `fromHome`, called by `route()` before it draws a page, sends one event a visit,
  the first time a Home it drew is left for another page: the page name (`core.js` `pageName`) in the Message column,
  `{s, w, tr}` in Detail (the seconds since Home was first drawn, whether the page's tier was still on its way so the
  player saw the loading bar, whether the welcome tour ran this visit; the tour's own steps are not counted). The `load`
  event's `nx` (the first page after the first page drawn) is close, but is lost when that event leaves first (at the
  first quiz photo or after 3 minutes) and counts the tour's steps. `tests/fromhome.test.js`, `tests/sync.test.js`.

### Cards seen

Which first-meeting cards a device was shown and which comparisons it opened, so a view can read what a player had been
shown before the answers that followed (REE-41; `docs/decisions/2026-12-02-cards-seen-log.md`). Two event kinds:
- `card`: `quiz.js` `introShow` sends it each time a first-meeting card is shown (`ev('card', {msg: unit, s: subject,
  st: 1 for the first cards of the path})`), never the Lab's cards page, which records nothing.
- `cmp`: `learn.js` `viewCompare` sends it when a comparison opens (`msg`: the two units, smaller first, joined by `|`;
  `s`: the subject), whatever opened it.

The sheet keeps them in the **Cards** tab, same columns as Events (`events_`, `cardClean_`): Message the unit, or the
pair, each a unit of the scheme as it is sent (`core.js` `idParts`, at most 64 characters), the smaller first, Detail
`{s, st}` (`{s}` for a comparison), Device the device's anonymous id; an empty message is dropped, and one that names no
unit of the scheme is set aside in Events (kind `aside`, see "Unit ids in both forms", the gate). The tab
is apart from Events so the 3,000-row window of the Errors page is never pushed out. `readEvents` with `cards: 1` serves
the last 10,000 rows (`CARDS_READ`), newest first, as the Pages read does, audited as `readCards` under the players right.
- **The join**: a Cards row's Device is the Device of the answers that device sent (`readAnswers` with `devs: 1`, index 25).
  A Cards row names a device, never a player, and follows the answers by device as Pages follows them by player (rule
  D7). Deleting an account, with its answers or keeping them, and the admin's `anonDelete` read the devices of the
  answers before they go and delete the Cards rows of the devices no answer left in the tab was sent from (`devsOf_`,
  `cardsDrop_`; a device that another player's or an anonymous answer still comes from keeps its rows, which follow those
  answers); the kept answers also lose their Device (`devBlank_`). An archived record's devices are left out of the
  `cards: 1` read (`cardsHidden_`), unless a live answer also comes from the device; a merge or a rename keeps the Device,
  so the rows follow the account. On the device, signing out or deleting the account drops the log still queued
  (`signOutClear`), as it drops the pages summaries.
- **Budgets, so errors are never crowded out**: the app queues the log from `CARDS_SHEET` (`sync.js`), at most `EV_LOG_MAX`
  (30) distinct a visit (a unit's card, a pair's comparison, once each) on top of `EV_MAX`, and its queue drops the log's
  oldest events first when it holds 50. The sheet counts them apart (300 a device and 6,000 in all every 6 hours: over
  the cap the log is dropped and the request's other events are kept, an Alerts line says it); the errors keep their own
  200 and 3,000. An older script answers the events as unknown kinds, which it ignores (`EVK`), so nothing is lost or
  shown wrong before the gate. `tests/cardslog.test.js`, `tests/sync.test.js`.

### Pages opened

Which pages players open and for how long, first-party, with no outside service or script (privacy: `privacy.html`
"Which pages you open", About › Privacy).

**The tally.** The app keeps a tally of the visit (`sync.js` `pagesRoute`, called at the end of `app.js` `route()` for
the page actually drawn, not a link that sent on; pure functions in `core.js` `PAGES`, `pageName`, `pageFrom`,
`pagesOpen`, `pagesStop`, `pagesResume`, `pagesTake`, `pagesSummary`). Per page name (`home`, `practice.quiz`,
`practice.custom`, `learn.units`, `learn.sheet`, `learn.look-alikes`, `learn.compare`, `identify.key`, `progress`,
`leaderboard.achievements`, `tools.…`: the address's section and page, its things and filters dropped, a page every
subject has named for the concept (REE-256); the rows logged before as `learn.genera` and `learn.genus` were renamed
once by `ONCE_` `pagenames` (the keys of `r` in each Pages row's Detail, the subject's prefix kept; `g` untouched), and
the oldest rows still hold older names, `genus`, `quiz`…, which stay as logged) it counts the times opened and the seconds
on screen (only while the app is visible). A page drawn with another subject than the corals on screen carries that
subject's prefix (`core.js` `SUBJECTS` `pv`: `fish.practice.quiz`, `fish.home`…, `pageName(h, pre)`; the corals' is
empty), and switching the subject on the same page closes one page and opens the other (`pagesRoute` keys on the hash
and the prefix). The rows from before the prefix are all read as coral pages. The admin's Journey reads it back with
`pageSubj` ("practice.quiz (Fish)"). Per genus sheet it keeps `[times, seconds, from, asked]`: `from` how its first
opening was reached (`quiz`: the answer's feedback; `learn`: Genera, a sheet, Look-alikes, Compare; `progress`: My
progress, achievements, leaderboard; `other`), from the page before it or, for the quiz feedback's link that opens a
new tab on a computer, from the link clicked (`reefid-pv-link`, 30 s); `asked` whether the genus had been asked to the
player before (`P[g].ok + ko`).

**The summary.** When the app is hidden (`visibilitychange`), `pagesSend` queues one `pages` event with the summary
(`r`, `g`, capped at 30 pages and 30 genera), the visit id `vi` (random per page load), the answers so far `na`
(`answersSoFar`), the screen `vp` (`sync.js` `pagesScreen`) and,
once the answers' feedback was shown, the four feedback-sheet numbers `fb` (ARCHITECTURE.md "The More counter"); then it
starts a fresh tally (coming back adds another summary with the same `vi`; the page still in view counts 0 times).
`pagehide` does the same, for a browser that closes or reloads a page without a hidden event first; after a hidden
event the tally is empty, so nothing is queued twice ([decision](../decisions/2026-11-23-pages-kept-copy.md)). A page
killed with no event at all (the app or the phone stopped, a crash) still loses its summary so far. The
screen `vp` is `{w, h, d, o, b}` (`core.js` `VIEWPORT`, `viewportOf`): `innerWidth` and `innerHeight` rounded to 10 px,
`devicePixelRatio` to one decimal and clamped, `o` portrait or landscape, `b` the band of the exact short side (0 ≤360,
1 361-390, 2 391-414, 3 415-600, 4 wider, since the 10 px grid cannot keep the edges); `pagesClean` rounds and clamps it
again and keeps the band only when it agrees with the rounded size. It feeds admin Players › Visits › Screens
(`admin-visits.js` `screensOf`), for designing multi-photo game formats on the screens players really use.

**Whose it is.** Each summary is queued with its owner (`o`, `core.js` `pagesOwner`: `n:<name>` signed in,
`a:<anonymous answer id>` otherwise) and kept on the device: a request (`sync.js` `evBatch`, `core.js` `pagesBatch`)
sends only the summaries of the player active now, without `o`, and drops from the queue any queued for someone else,
so a summary left waiting (offline, a failed send) is never sent under the next player. At sign-in the device's
anonymous summaries become the account's (`pagesOwn`, as its answers do), and sign-out drops the summaries still queued.
`sendEvents` adds to a request holding one the player's id: `eanon` (the device's anonymous answer id,
`reefid-anon-id`) or, signed in, `ename` / `epin`. The sheet (`events_`, `evWho_`) stores it as the admin's id of the
player (`aid_('~anon ' + id)`, or `aid_(name)` after checking the code; '' on a wrong code), never the name or the raw
id, in the Message column of the **Pages** tab (same columns as Events), the summary cleaned by `core.js` `pagesClean`
in Detail. The Pages tab follows the answers (`pagesMove_`, `pagesDrop_`): when a device's anonymous answers are claimed
at sign-in (`anon` in the first send) their summaries move to the account's id, and an admin rename, merge or delete
moves them as it moves the answers (to the new name, the merged name, or the answers' `~deleted` id); a delete with the
answers and `anonDelete` delete them (never a named player's). `POST {readEvents: 1, pages: 1, token}` reads the last
10,000 rows of that tab (`PAGES_READ`), so errors and load times never push them out of Events' 3,000-row window.

**The admin** (`admin.js` `loadPages`, `pagesRows`, `sheetsOf`): the read is kept 5 minutes, an error 30 s, and read
again when Stops or a Journey is drawn after that (`pagesFresh`, which redraws once when a new read arrives, never on a
cached one: no render and read loop); ↻ on Activity reads it again. Analyses › Learning › Stops › Genus sheets opened
(`healthSheets`: by experience band, answers so far under 50, 50-300 and over 300, the players and visits and the share
that opened at least one sheet; Without me drops your visits) and the Journey's Genus sheets opened (per genus the
times, the time, first opened before or after the genus was first asked, from where; the pages they spent most time on;
`#players/list/journey/<name>` and `#players/list/anon/<id>`). `admin.html?demo` serves a Pages tab of made-up visits.

## The Timings tab

How long the script's operations take, so the move of the answer log to another store is decided on a measured
threshold. **No player data**: one row per measured operation, `Time`, `Op` (a fixed name in the code, never built from
a request), `Ms`, `Rows` and `Cols` (what a whole-tab read read; for a request, the `Answers` rows it saw), `Version`
(the script's) and `Weight` (how many calls the row stands for); never a name, code, device, answer id or answer content
(rules D2, D7: an account's delete, merge or archive has nothing to clean there). `Code.gs` `TIM`, `timStart_`, `tim_`,
`timEnd_`, `timTrim_`.

- **Measured**: the whole-tab reads of `Answers` (`read Answers`, `logRows_`: `answerRows_` and the admin's readAnswers)
  and of its Id column (`read Answer ids`, `freshAnswers_`, `logAnswers_`), the photo statistics' build (`stats build`,
  a cache miss of `stats_`), every player's saved data (`read Progress data`, `datas_`), the leaderboard's replays
  (`board warm`), each run of the pooled statistics' fold (`stats fold`, its Rows the answer rows it read) and a read of
  its snapshot (`read Stats`, a cache miss of `?stats=1`), each admin request's `token check` (`gate_`: `caller_` and
  `can_`), and as a whole a completed `save`, an `anon save` that logged, a `load`, a public `stats` request, the admin's
  readAnswers (`admin answers`), readStats (`admin stats`, the photo ratings) and player list (`admin users`), and each
  run of the 15-minute `trigger` (`autoUpdate`).
- **Sampled per request**: 1 request in `TIM.EVERY` (50; a trigger run 1 in `TIM.EVERY_TRIGGER`, 16) keeps every row it
  measures at that weight; any other request keeps only an operation slower than `TIM.SLOW` (5 s; a trigger run
  `TIM.SLOW_TRIGGER`, 60 s) at weight 1; at most `TIM.ROWS` (8) rows a request. The rows wait in memory and are written
  at the very end of the request (`doGet` / `doPost` / `autoUpdate`'s `finally`), after every script lock is released,
  one `appendRow` each (atomic, so two requests ending together never write over each other), inside try/catch: a
  failure loses the rows, never a reply.
- **Bounded by the trigger** (`timTrim_`, its one writer of deletions): past `TIM.MAX` (4,000) rows the oldest rows are
  deleted in one `deleteRows`, back to `TIM.KEEP` (3/4) of it. The tab keeps the recent months (about 50 days at the
  expected 60 rows a day) at a fixed size, every kept row as it was logged, so the weighted figures stay unbiased; past
  twice that (a trigger that stopped) nothing more is written.
- **Read** with `tools/timings.js`: per operation the weighted count, median, p90 and max ms, the most rows read, the
  trend by day (by week past 45 days), and the quota lines (the slowest call against the 6-minute limit, the trigger's
  minutes a day against the 90 of a consumer account; the 20,000 URL fetches a day are not measured).
  `tests/timings.test.js`; the tab is off in `tests/gas.js` unless a test asks for it.

## Rights and the Audit tab

See also SECURITY.md "Rights and the Audit tab", ROADMAP "Roles, instances and cohorts",
[the decision](../decisions/2026-11-26-roles-groups-assignments.md) and its amendment of 2026-12-04 (Q460). An account's
rights are the union of two sources:

- **Its roles** (`vNEXT`, step 3 of decision 8; `Code.gs` roles part): a **role** is a row of the `Role defs` tab (Role
  id `ro:` and letters or digits, Name 1 to 40 characters unique case aside, Rights: right ids of `RIGHTS`, `players`,
  `settings`, `grant`, `content`, `live`, `cohorts`, comma separated, at least one; Added). The built-in `ro:manager`
  "Manager" (`players`, `settings`, `grant`) is fixed: never edited nor dropped, its rights the code's whatever its row
  holds (Q460 Q3). An **assignment** is a row of the `Assignments` tab (Group or Account: a group's id, or an account's
  name as the RAs tab spells it; Role; Scope; Since; Code hash: the account's when the role was given to it, blank for a
  group). Its scope is `instance:imr` (future subjects included) or a list of the instance's subjects, `subject:<id>`
  of `core.js` `SUBJECTS` by its exact id, comma separated in `SUBJECTS` order (`asgScope_`); a role holding `players`,
  `settings` or `grant` takes the instance only (`scope`). An account holds its own assignments' rights while their code
  hash is its own, and its groups' while its membership's code hash is (below, "Player groups"); `can_` reads a right
  held at a subject at that subject only, a right held at the instance at the instance and each of its subjects; a scope
  it does not know gives nothing, and an assignment a hand wrote that the script does not take (an unknown role, a role
  with no right, a scope its role does not take) gives nothing and is a Deploy log line (`rolesRead_`).
- **The admin list**: the `admin` rows of the `Roles` tab (Account, Role, Scope, Since, Code hash; `admin` at
  `platform`), kept apart from the roles (Q460 Q2). An admin holds `platform` and `grant` at every scope, never an
  instance's players or content without a role that gives them.

**Requests** (`roles_`, `roleDo_`), with the grant right at the instance (`gate_`, checked again under the script lock):
- `POST {roles: 1, token}` lists the admin list (`grants`: each `{name, id, au: its audit id, role, scope, since}`),
  every role (`defs`: `{id, n, rights, at, fixed}`) and every assignment (`asg`: `{group, role, scope, since}` or `{name,
  au, role, scope, since, off}`, `off` 1 when the account's code changed since: no right until it is given again).
- `{roleGrant | roleRevoke: {account, role, scope}, token}` changes the admin list: `admin` at `platform`; any other
  role or scope: `input`.
- `{roleMake: {n, rights}}` → `{ok, role: {id, n, rights, at}}` (`ro:` and 8 random characters; `name`, `exists`,
  `input`; a role holding `grant` only once confirmed: `confirm`).
- `{roleEdit: id, n?, rights?}` → `{ok, role}`: a rename needs no confirmation; a change of its rights answers first
  `{error: 'confirm', confirm, holders, groups}` (how many accounts hold it, through how many groups: Q5a), and once
  sent again with `confirm` writes one `rights (via <role id>)` row per account whose rights change. Adding `grant` is
  an edit of its own (`separate`); a right of the instance only while it is held at subjects: `scope`; the Manager:
  `fixed`; no such role: `role`.
- `{roleDrop: id}` → `{ok, role: id}`, only a role nobody holds (`used`; the Manager: `fixed`).
- `{assign: {role, group | account, scope}}` → `{ok, result: 'ok' | 'held'}`: given again with another scope, its scope
  changes. An account is bound to its code hash (Q460 Q5b; `user`, `archived`); a group that has members takes its first
  role only once empty (`members`: Q6, its members' rows hold no code hash; `group`). A role holding `grant` is given
  only once confirmed (`confirm`, `members`: how many would hold it).
- `{unassign: {role, group | account}}` → `{ok, result: 'ok' | 'none'}`.
No page sends the role requests yet (the Roles page, step 4, will); the admin's Groups page reads the admin list,
read-only.

The `Audit` tab (`AUDIT`: Time, Admin id, Action, Scope, Result, Target id, and from v240 Before and After at its end,
blank on the rows before) gets one row per change and capped refusals, ids only, never a name: an account by its audit
id (`auid_`: `u:` and a keyed hash of the account's generation `_acct`, one per account lifetime, never derived from its
name; the rows before hold its anonymous id `aid_`). Every privileged endpoint calls `gate_`, then `can_(caller, right,
scope)`: the admin token (`caller_`, the only caller today but a live game's start, which asks `live` at the game's
subject) passes every right.
Every rights change goes through one write, `rightsWrite_`, the only code that writes the admin list, the roles, the
assignments and the memberships of the groups that hold a role. It simulates the change, writes it, then its Audit rows
in one write of the tab (one `setValues` after the tab's last row, under the script lock its caller holds; every other
Audit write takes the same lock for its one append, `audit_`, so none is overwritten); rows that cannot be written take
the change back and answer an error (`server`), and its retry makes it. An admin grant or a membership written by a try
stopped before its row (the script killed between the two) is found by its next try, which writes that row
(`grantAudited_`, `joinsAudited_`). A role or an assignment has no such recovery (rule W27, Pierre 2026-11-30 Q-a, and
2026-12-05 06:35 Manila: «Arrête d'anticiper des problèmes sur les droits qui n'existent pas»): the few milliseconds in
which its Audit rows can be missing are accepted, the tab is the truth, a repeat of what it holds answers `held` and
writes nothing more, and any other request is a fresh one. Its rows say who, what, when, its scope, about whom, and before and after: an
account's whole rights (`grant` / `revoke admin`, `join` / `leave <group id>`, `assign` / `unassign <role id> <audit
id>`, `rights (via <group or role id>)` for each account whose rights a group's or a role's change changes; `-` for
none), a group's rights (`assign` / `unassign <role id> <group id>`, the rights its roles give it), a role's (`role
<role id>`, Before and After `<name>: <rights>`). An account's last such `ok` row (and the migration's `snapshot`) says
what it could do from then.
The guard (`seatsOf_`; decision 4 of [2026-11-26](../decisions/2026-11-26-roles-groups-assignments.md)): a change that
would take the instance's admins (live accounts on the admin list under their code) or managers (live accounts holding
`players`, `settings` and `grant` at the instance, the admin list's `grant` counting) from one or more to none answers
`{ok: false, error: 'last', seat: 'admin' | 'manager' | 'admin,manager'}`, nothing written but its row (Result `last`,
Before and After the counts). The same request with `heir` (an account's name) answers `{error: 'confirm', confirm,
heir: its audit id}`; sent again with `confirm` it gives the seat to the heir and makes the change in the same write
(`(handover)` rows: the heir on the admin list for the admin's seat; for the manager's, in one group whose roles give
the whole bundle, the instance's Managers first; `heir` when there is no such group, the heir is the account removed,
or the seat would still be empty). A confirmation (`confirmOk_`) is bound to the
caller, the request, the script's version and the rights state (every right, role, assignment, membership and holder's
code hash), for 5 minutes: anything changed since answers `confirm` again with a new one. A handover's names the heir's
account (audit id and code hash) and all the removal does (a merge's kept account, an archive's name, a delete's
answers). A player's own delete (`selfDelete`) is never stopped: the seat it empties is left empty, with a `seat <seat>
empty (self)` row (Result `vacant`), a Deploy log line and an Alerts line naming nobody (`rights: the <seat> seat left
empty by a player's own delete; only the admin token can fill it`). Standbys were cut under rule W27 on 2026-11-30; a
later PR may bring them with the Roles page.
Pierre's rights are given once to the admin's account (`rolesSeed_`): the admin list, and the Managers (the Manager role)
and Curators (the Curator role) groups. A delete, merge (its from) or archive drops the account's rights first, its own
roles included, never moves them (`rightsGone_`, rule D7). The Roles tab's other rows (`owner`, `editor`, `trainer`) are
the record of the roles before the groups carried them, read by nothing since the rights migration (below), and the
Group settings tab's Rights column read by nothing since the roles migration (below). `tests/roles.test.js`,
`tests/accountrights.test.js`, `tests/rightswrite.test.js` (every write to a rights store traced through
`rightsWrite_`, every change of anyone's rights audited, the scopes, the one write, every Audit write under the script
lock, the guard, the handover, the confirmations, the live host checked again), `tests/roleassign.test.js` (the roles,
the assignments, the roles migration).

- **The roles migration** (rule W3; `ONCE_` roles, `rolesMigrate_`, after the rights one; Q460 Q3 and Q7): each group
  whose Rights cell gives rights gets, for each scope its cell holds them at, an assignment of a role with exactly those
  rights (the subjects holding the same rights share one assignment). Exactly `players`, `settings` and `grant` at the
  instance is the Manager; any other set a role of its own, `grant` included when the cell holds it (no locked legacy
  role): `r:editor`'s `ro:curator` "Curator", `r:trainer`'s `ro:trainer` "Trainer", any other "<group name> rights".
  Memberships and their code hashes stay. It checks first that every live account keeps exactly its rights, and writes
  nothing otherwise; then `role <id> (migration)` per role, `assign <role> <group id> (migration)` per assignment and
  one `snapshot (migration)` per account holding a right (Before its rights by the cells, After by the roles: the
  same), by `script`. Until it has run, the readers and `can_` read the roles as it will make them (`rolesPlan_`), and
  the first rights change runs it first (`rolesNow_`). Its code (between `roles-migration` markers) goes once the Deploy
  log shows "one-shot roles".

## Live games

A trainer runs a quiz for a room ([design note](../reviews/2026-11-18-live-mode-design.md)). The trainer (`#live/host`,
an account in a group that carries `live`, such as Trainers, checked by `Code.gs` `lvTrainer_`, then `can_(…, 'live')`) picks a subject open to
everyone, a set (every unit in play, or an IMR lecture group: `quiz.js` `cqGroups`), the number of questions (default
10) and the time per question (default 20 s), and projects the code; students join at `#live` (`#live?code=123456`),
signed in or with a nickname.

- The trainer's page builds each question with the game's engine (`liveBuild`: `photoSet`, `distractors` with
  `LIVE.TRAPS` look-alike traps over every unit in play) and sends it. The script (`lv_`: `start`, `host`, `join`,
  `poll`, `answer`) keeps the right answer until the reveal and scores: 100 points plus up to 100 for the time left,
  timed from when the question first reached that student (`lvPoints_`, `lvAnswer_`). Each question and reveal asks the
  trainer's `live` right at the game's subject again (`lvHost_`, the account and code it started with): a right taken
  since, or a code changed, ends the game (its students see it ended) and answers `role`.
- Polled: the students every 2 s, the trainer every 1.5 s, through one module (`LIVE_CH`, the place a WebSocket service
  would go). Sessions live in the script cache only (`LV`, 6 hours at most).
- A signed-in student's answers are scored and logged by their own app like a photo-quiz answer, mode `live`
  (`liveRecord`: `scoreIn`, `scoreAnswer`, `logAnswer`), on the units they have unlocked only (rule L4); a nickname's
  are kept in the page's memory and logged only if they sign in on the end screen. Every accepted answer waits in the
  page's tab until it is logged (a subject's data that could not come is tried again at the next poll: `liveFlush`); an
  answer that never reached the script is sent again at the next poll while the question is open (`liveRecon`); a
  reveal and an answer never cross on the script (both under its lock: `lvHost_`, `lvAnswer_`).
- A trainer's reloaded game loads its own subject's data first, whatever the header shows (`hostData`).
- No gate left: every call goes to the script. `tests/liveclass.test.js`,
  `tests/live.smoke.js`.

## Player groups

A player is in any number of groups ([decision: no "apart" setting](../decisions/2026-11-18-no-apart-groups.md)), and a
group carries settings and an instance's rights ([decision: groups carry rights](../decisions/2026-11-19-groups-carry-rights.md)).
"Staff" is a group, not a role. Every setting and right only adds: a player in several groups has each of their boards,
betas and rights.

- A **group** (`Code.gs` `groupState_`) is a row of the **Group settings** tab (Group: its id, Name, Board, Apart, Beta,
  Added, Rights): Board, it has its own leaderboard; Apart, unused and written 0; Beta, `''` or the subject in beta that
  it opens to its members (`core.js` `subjGroup`); Rights, the group's rights before the roles (`right@scope` entries),
  read by nothing once the roles migration ran (`vNEXT`; "Rights and the Audit tab" above). A group's rights are those
  of the roles assigned to it (`rolesOn_`), as `right@scope` entries (`RIGHTS` at `instance:imr`, `RIGHTS_SUBJ` at
  `subject:<id>`; `rightsOf_`). The **Groups** tab keeps one row a membership (Group: the group's id, Name: the
  player's, Added, Code hash: the account's when it joined a group that holds a role, blank for the others). Ids are `g:` and 8 random characters; a group a migration made keeps its old Group cell (a subject's
  id, `cohort:<name>`, `staff`) or `r:` and its role (`r:owner`, `r:editor`, `r:trainer`).
- **Boards.** `board_` makes its one ranking (the global %, then Elo; rule D8's replays included) and splits it
  (`groupBoards_`): `rows`, the general board, everyone; `groups`, `[{id, n, rows}]`, every group with a board, the
  newest first (by Added), its members. Each keeps the ranking's order and its first 200, and the opt-out, an admin hide
  and an archive hold on all (`boardRows_`). One cache entry per subject (`board15:<subject>`) holds every
  scope; every change to a group or a membership drops every subject's (`boardsDrop_`); with the groups unreadable,
  `rows` is not split.
- **The app** learns its groups from the load and save replies: `groups` (the subjects in beta the player's groups open)
  and `gids` (their groups' ids; `sync.js` `groupsSeen`).
- **The admin** (`users_`, audited): `{userGroup: name | [names], group: id, on}`;
  `{groupMake: {n, board, apart, beta, rights}}`, `{groupEdit: id, n?, board?, apart?, beta?, rights?}`,
  `{groupDrop: id}` (an empty group only; `groupDo_`); a name is 1 to 40 characters, unique case aside; `rights` is the
  whole list, `["right@scope"]`, at one scope (an entry `rightParse_` refuses: `input`; not one scope: `scope`).
  Until the Roles page (Q4 of the REE-31 comment of 2026-12-04), `rights` makes, edits or takes the group's own role,
  the one only it holds (a new one "<group name> rights", its rights in the role, their scope in its assignment); any
  other change of a group's rights answers `moved` (a group holding the fixed Manager, a role it shares, or several
  roles: the role requests above change them). Giving `grant` is a request of its own, confirmed: `confirm` with `members` (how many would hold it), sent again with
  `confirm`; with another change of an existing group, `separate`. A change that would leave no admin or manager:
  `last` (above). The player list carries each player's `gids` and `roff` (their groups with rights
  whose membership's code hash is not the account's: rights off until they are added again; never a hash) and every
  group (`groupDefs`, with its `rights`).
- **Who changes what** (checked again under the script lock): a group's name, board or beta, the members of a group
  without rights, and the delete of a group without rights need `players`; a group's rights, the members of a group
  that carries rights and its delete (its rights taken away first, audited) need `grant` at each scope changed (the
  instance's reaches its subjects). A group that carries rights takes one name a call (a list: `input`), a live account
  (`user`, `archived`), and its membership is written with the account's code hash (`rightsWrite_`; added again, it is
  bound to the code now; `groupSet_` refuses such a group). A
  group's first right is refused while it has members (`members`: their memberships hold no code hash). A player's own
  act never joins a group that carries rights.
- **Audit rows** of the rights (`rightsWrite_`; the Scope column the right's, or the group's for a membership):
  `join <group id>` and `leave <group id>` (target the member's id; `(self)` for the caller's own account,
  `(account removed)` for rule D7, `(migration)`); for a group's rights, its role's and its assignment's rows (`role
  <role id>`, `assign <role id> <group id>`: "Rights and the Audit tab" above), then one `rights (via <group id>)` row
  per member whose rights change. The rows before the roles (`rights <group id>`, `right+` / `right-`) stay as they
  were, read by nothing. A membership written or removed without its `ok` row answers an error, and its retry writes
  that row (`joinsAudited_`); a role or an assignment is what its tab holds (rule W27: no recovery from the Audit rows). A failed `groupMake` with
  rights is taken back with its group: the same request makes it.
- Settings and rights stay in separate groups in practice (Staff a board, Trainers `live`), never mixed by the admin
  page.
- Rule D7: a merge joins every group without rights of the merged name to the kept one's, and drops its groups with
  rights, the roles given to it and its place on the admin list, each audited (`mergePlan_`; the reply's `join`,
  `drop`, `roles` and `admin`, which `{mergePlan: {from, into}, token}` gives before, writing nothing, for the warning);
  a delete and an archive take the player out of every group and drop its roles, its rights audited; a group itself
  holds no player data.

- **The migration** (rule W3; `ONCE_` groups, `groupsMigrate_`): each distinct Group cell of the earlier layout becomes
  a group of that id (a subject's id, "<subject> beta" with that subject as beta; `cohort:<name>`, "<name>" with a
  board; any other cell a group of that name), and the trainers at `instance:imr`, under the code hash of their grant,
  the group `staff`, "Staff", with a board (made only when someone holds the role), their role kept; it only adds rows.
  Until it has run, the readers read the data as it will make it (`groupsBefore_`), and the first change to a group or
  a membership runs it first, under the script lock (`groupsNow_`). Its code (between `groups-migration` markers) goes
  once the Deploy log shows "one-shot groups".
- **The rights migration** (rule W3; `ONCE_` rights, `rightsMigrate_`, after the groups one): each instance role of the
  Roles tab held by a live account becomes a group with its rights, `r:owner` "Managers" (`players`, `settings`,
  `grant`), `r:editor` "Curators" (`content`), `r:trainer` "Trainers" (`live`, `cohorts`), " (rights)" after a name a
  group already has; each grant a membership of it, its code hash and Since kept (a grant whose hash is no longer its
  account's gives nothing, as before), one `join … (migration)` Audit row each, by `script`. The admin rows stay: the
  admin list. Nothing is deleted: the Roles tab keeps every row, and the grants of accounts no longer live stay there
  only, counted in the Deploy log line. Until it has run, the readers and `can_` read the groups as it will make them
  (`rightsBefore_`), and the first change to a group, a membership or an account runs it first (`rightsNow_`). Its code
  (between `rights-migration` markers) goes once the Deploy log shows "one-shot rights".
- `tests/playergroups.test.js`, `tests/accountrights.test.js`.

## Backup to pCloud

[BACKUP.md](../BACKUP.md) says how to restore. Two time triggers (both call `backupWeekly`; Sundays and Wednesdays about 02:00, made by
`installBackup`: `BACKUP.DAYS`, `BACKUP.HOUR`; Pierre, 2026-11-27: «ok» to twice a week) and the sheet's menu **Reef ID > Back up to pCloud now** (`onOpen`,
`backupNow`) run `backup_`: every tab read through `SpreadsheetApp` and written as one `.xlsx` built in the script
(`xlsx_`: a shared-strings table, typed numbers, booleans and dates, the zone's offset asked once per hour of the log; no
formulas or formats), uploaded with `UrlFetchApp` to pCloud's HTTP API.

- **With a token** (Script Property `PCLOUD_TOKEN`, a pCloud OAuth access token, sent only as an `Authorization: Bearer`
  header to `api.pcloud.com` or `eapi.pcloud.com`): `createfolderifnotexists` `/IMR` then `reef-id-sheet-backups` (`Code.gs`
  `BACKUP`), or inside the folder `PCLOUD_FOLDER_ID`; `uploadfile`
  `reef-id-sheet-YYYY-MM-DD.xlsx`; then `listfolder` and `deletefile` for every backup-named file past the 24 newest,
  only after a successful upload. Optional `PCLOUD_HOST` (one of those two hosts; unset, the US host is tried, then the
  EU one).
- **With an upload link** (no `PCLOUD_TOKEN`; `PCLOUD_UPLOAD_CODE`, a pCloud upload link's code; `backupCode_` also takes
  a whole link): the file goes in one `uploadtolink` request (`backupLink_`: `code`, `names`, `nopartial` in the URL,
  the file as multipart, no `Authorization` header) to `PCLOUD_HOST` or by default `eapi.pcloud.com`; no folder made, no
  retention (the code can only add files: old backups are pruned by hand), logged
  `saved … (upload link; old backups are not pruned)`. Both set: the token path, every line ending `[token path; PCLOUD_UPLOAD_CODE not used]`.
- Both secrets are scrubbed from error text, and only pCloud's numeric result is logged. No new manifest scope (a scope
  added to `appsscript.json` would reach the live script through `autoUpdate` before anyone accepts it). Never in a
  request, under the script lock or in `autoUpdate`: no token, a refused token or a missing authorisation only writes
  one `pCloud backup:` line to the `Deploy log` tab (the file name and size, or the reason; never the token).
  `tests/backup.test.js`.
- **The triggers.** Apps Script does not say when a trigger fires, so `installBackup` counts the `backupWeekly` triggers:
  two, it does nothing; any other number, it removes them and makes the two (Sunday, Wednesday, 02:00). The one-shot
  `ONCE_` `backuptwice` (between `backuptwice-migration` markers; rule W3) calls it once, so the single Sunday trigger of
  before is replaced within 15 minutes of the install; run again it leaves the same two. If a trigger cannot be removed
  it makes nothing (the trigger left keeps the backup running), writes an Alerts line saying to delete every
  `backupWeekly` trigger in Apps Script Triggers and click the menu entry (which makes the two), and is marked done. Its
  code goes once the Deploy log shows "one-shot backuptwice". The trigger lines of the Deploy log (`backup triggers …`) are
  not counted as a run by `readInfra`.

### Restore rehearsal

`node --test tests/restore.test.js` (under a second, part of the fast tier) rehearses a restore on local doubles only
(REE-337; no disposable Apps Script project or sheet until Pierre answers REE-100 point B): synthetic accounts, never a
real backup or the production sheet (rules D1, D2).

1. **The cohort.** Accounts saved through `doPost` on the in-memory sheet (`tests/gas.js`), two devices and a device not
   signed in; Roles rows from before the groups, then the one-shot migrations (`once_`); a cohort group with its board
   and a group carrying the players right; the admin list; revocations (a Managers membership, an admin grant, a
   Curators membership), a hidden board, a player left out of the statistics, an admin delete that keeps the answers and
   a self-delete; a progress of 50,000 characters.
2. **The snapshot.** `xlsx_`, the file `backup_` uploads, and what the sheet answered then (every value, the answer ids,
   each account's rights, the groups, the anonymous ids). Then, on the live sheet, a self-delete, a revocation, a save
   that moves a revision on and a new account.
3. **The restore.** The file read back as an import is assumed to read it (shared strings as text, `t="b"`, the date
   style as a time in the new spreadsheet's zone; not checked against Google, rule W11) into a fresh script whose Script
   Properties hold only what is carried: `ANON_SALT`, the `ONCE_<name>` marks and `ROLES_SEED` (any non-empty value: the
   script only tests that they are set).
4. **Checked.** Every tab and value back, dates to the millisecond; the answer ids of the snapshot and no other; the
   anonymous ids, every account's rights and every group as at the snapshot; deleted accounts answered `gone`, their
   names in no tab but `Removed`; the hidden board and the left-out player as they were; `once_` changes nothing; a
   returning device answered `stale` logs its queue once, and a resend adds nothing.

The tests named `GAP` pin what the rehearsal found unsafe today, so a fix changes them on purpose: a delete or a
revocation made after the snapshot is undone; a revision number is reused, so a device that saved after the snapshot
overwrites a newer save without merging; without the `ONCE_` marks every group loses its rights until `autoUpdate`
runs the one-shots, and the rights migration then writes back a Managers membership revoked long before; without
`ROLES_SEED` the admin page's first read gives the admin account back the rights it had left; without the old
`ANON_SALT` every anonymous id changes and a player left out of the statistics counts again; a spreadsheet whose time
zone is not Manila moves every date. Recovery point: the last backup (twice a week), at most 4 days; answers confirmed
after it are not in the restored sheet, and each device that kept them sends them again to its new address ("Confirmed
answers kept" above, `tests/acked.test.js`): those confirmed more than 14 days before, or on a device not opened again,
are lost. Recovery time: not measurable here
(the import, the redeploy and the app's `SYNC_URL` change are outside the double; about 30 ms locally for this cohort).

## Versioning and deploy

- **Versions.** Every change to the script gets the next `VERSION` (line 1 says it and its date, the constant holds it),
  assigned by the integrator at merge, never by the PR (rule D3): the PR writes its history entry in
  `tools/sync/changes/<branch>.md`, and `tools/sheet_version.py --assign` writes it at the top of
  [tools/sync/HISTORY.md](../../tools/sync/HISTORY.md) (the whole history, one entry per version, newest first), sets
  line 1 and bumps `VERSION`. [docs/archive/sheet-history-detail.md](../archive/sheet-history-detail.md) (frozen) keeps
  the history as ARCHITECTURE.md once held it.
- **The script updates itself** (`autoUpdate`, a 15-minute time trigger made once by `installAutoUpdate`): when
  `tools/sync/Code.gs` on the `release` branch (only the merge train moves it, after a green train: rule D3,
  [decision](../decisions/2026-11-18-release-branch.md); GitHub answering 404 for it, the script reads `main`) has a
  higher `VERSION` and still contains `autoUpdate`, it replaces its own code and manifest
  (`tools/sync/appsscript.json`) through the Apps Script API with its own OAuth token, saves a version and points the
  web app deployment at it (the same `/exec` URL); the `Deploy log` tab records each install or error.
  **A manifest of the code's own commit** (REE-349): `Code.gs` holds `const MANIFEST_SHA256`, the SHA-256 of the
  `tools/sync/appsscript.json` of the same commit (`python3 tools/sheet_version.py --digest` writes it; `--check`, so
  `tools/check_versions.py` and CI, fail a commit where the two differ). A run that finds a higher `VERSION` reads
  `appsscript.json` from the branch after `Code.gs` and installs only when the manifest it read has the digest that
  `Code.gs` names: a train that moves the branch between the two reads (or a cache that serves each file from another
  commit) makes them differ, so nothing is installed, one Deploy log line says so, and the next run reads both again.
  A manifest that cannot be read (any answer but 200, a 404 included) or a `Code.gs` with no digest line installs
  nothing either (the latter as one with no `autoUpdate`), so a manifest change always travels with a `Code.gs`
  change. No API is asked (GitHub's API allows few unauthenticated requests from Google's shared addresses), and the
  up-to-date runs read `Code.gs` alone.
  `installAutoUpdate` checks the API at once (a standard Cloud project with the Apps Script API may be needed:
  HANDOVER.md). If the code was replaced but the deployment failed, the Script Property `AUTO_PENDING` makes the next run
  finish it. **One saved version an update** (REE-349): once the update's Apps Script version is saved its number is
  kept in the Script Property `AUTO_SAVED` `{v, ver}`, and every run that finishes the deployment deploys that version
  (after a `GET /versions/<ver>`; a 404, a version a person deleted, saves a new one) instead of saving another, so a
  deployment call that keeps failing saves no version after the first; a newer release replaces the code and the kept
  number. `tests/selfupdate.test.js` counts the versions each run saves (`minted`). After repointing, the **serving check** (REE-342, `selfServeCheck_`)
  asks each web app deployment for a reply (a GET with no parameter) and compares its `v` with the version deployed;
  the Script Property `AUTO_SERVE` keeps the result and the last version seen serving. Until it answers everywhere the
  deploy reads "NOT verified" in the Deploy log and each up-to-date run asks again (no new version, no deployment
  change); an older version still answering after 30 minutes, or a reply that is not the script's JSON (a build that
  cannot load), writes one Alerts line a day naming what answers and the last good version. It never repoints or rolls
  back: that stays a person's decision (Apps Script editor, Deploy > Manage deployments). `tests/selfupdate.test.js`
  runs the whole update against doubles of GitHub, the Apps Script API and the web apps (each serving the build it
  points at), with injected failures. A run that finds the script up to date (`autoUpdate_`) then runs the one-shot migrations (`ONCE_`), the
  leaderboard's replays made ahead (`boardWarmRun_`, which first reads the structure again, `subjStRefresh_`) and the
  pooled statistics' fold (`statsFoldRun_`); every run ends with the Timings trim (`timTrim_`).
- **The version limit** (`SELF_VERSIONS`; the 2026-11-22 incident): Google keeps at most 200 versions a project and
  each install saves one (about 10 a day); at 200 `POST /versions` answers 429 and the script cannot update itself. The
  API cannot delete a version, so only a person can free them (Apps Script editor, Project history). After each deploy
  the script counts its versions (`selfVersionsCount_`), and an up-to-date run counts at most once an hour while no
  count is kept (the install that brought the count was finished by the updater before it), the last count failed, or
  it is 170 or more (`selfVersionsRun_`, so a clean-up is seen without a deploy); from 170 it writes one line a day to the Alerts tab and
  the Deploy log with the count and what to do (`selfVersionsSave_`). A 429 at `POST /versions` reads "error: version
  limit reached: delete old versions …" in the Deploy log (counted as 200; `AUTO_PENDING` finishes the update after the
  clean-up). While the count is 170 or more the public `?stats=1` reply carries it as `vers` (the app ignores it), for
  the hourly Health check (docs/PAGES.md "Infrastructure health").
- **By hand**, before the one-time setup (HANDOVER.md) or if it fails: copy
  <https://raw.githubusercontent.com/ppericard/coral-id-imr/main/tools/sync/Code.gs> into Extensions > Apps Script, then
  Deploy > Manage deployments > Edit > New version.

## Tests

- `node tests/run.js --changed` runs the `tests/*.test.js` that cover the branch's changes (`tests/changed.js`, rule W14),
  the fast tier before a push; `node tests/run.js` runs every `tests/*.test.js` not tagged `// @slow` under `node --test`, in the machine slot of
  `tests/slot.js` (rule W24); `--all` adds the slow statistical ones, which CI runs. The first line of every test file, `require('./slot.js').testGuard();`, takes the slot for the `node --test`
  runner in a several-file run, so even a bare `node --test tests/*.test.js` waits (one file stays unlocked;
  `tests/slotguard.test.js` fails on a file without it). CI runs `node --test tests/*.test.js`.
- `tests/gas.js` runs `tools/sync/Code.gs` against an in-memory sheet; the unit tests check `core.js` (`merge3`,
  `mergeTabs`, `mergeProgress`, `accountOf`, `eloOf` against `stats_`, `confusionOf` against `stats_` `conf`,
  `confScore`, `pairConf`). `tests/sync.test.js` checks `replay_` (the embedded engine is `core.js`, stored once,
  replayed again on a new rules version or new rows, the reset, anonymous devices, the saved copy untouched), the hold,
  and that the script reads every one-tap item and code (and `shown`, `skip`, `none`) back as sent.
  `tests/replay.test.js` replays a device's log of typed and picked answers (exam included) and finds the record the app
  scored live. `tests/statsfold.test.js` checks that the pooled statistics' snapshot serves exactly what `stats_` makes
  from the whole log, after every run, at any number of rows a run and through each rebuild cause, and that a deleted
  account leaves nothing in it. The other test files are named with each part above.
- `tests/loadpost.test.js` (REE-371, "The code is never in a URL"): the app's own sync code on the in-memory sheet with
  made-up accounts. The script answers the load's POST form exactly as its GET form (no account, a wrong or bad code,
  the account, numbers and lists in the body, the failed-code counter shared); no request URL of a page at or above
  `LOADPOST_SHEET` holds a name or a code, also when its stored version is older than the script's (the probe) or the
  probe fails; below the gate, or with no version in the replies, the load is the GET as before; a script from before
  answers the body `input` and writes nothing; a scan of the app's files finds no other URL built with a code.
- `tests/pages.smoke.js` signs in against a sync script answered inside the page (a wrapped `fetch`, the script's hosts
  mapped to 127.0.0.1: nothing reaches the sheet): a name taken with another code, "Is it you?" on a device with answers
  of its own and on a fresh one, No (nothing saved or sent), Yes (signed in and merged), a new name (no question), and
  the tour's sign-in step. It checks the sheet's full replay adopted by a stale signed-in device (`replayAdoptCheck`:
  the replayed record with its own unsent answer on top, sent, not adopted twice; a version with a `msg` shows its card
  once at load, after the update note due at the same load, `RECALC`, and one without shows nothing;
  `SMOKE_ONLY=replay` runs that check alone).
