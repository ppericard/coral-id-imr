# Achievements and the leaderboard

The 🏆 page's two tabs, the leaderboard (`#leaderboard`) and the achievements (`#leaderboard/achievements`), and the
player's badge on My progress. This is the specification of what the code does now; why each part was decided is in
the PRs and [docs/decisions/](../decisions/README.md). The sheet's side (the board's ranking, its replays and groups)
is in [sync.md](sync.md#the-leaderboard-follows-the-rules); the cards' look in [DESIGN.md](../DESIGN.md) "Cards";
rule L8 keeps achievements to learning milestones.

## Achievements

**The 🏆 page's second tab** (`boardTabs()`), `#leaderboard/achievements`.

**Per subject.** Each subject shows and checks its own list (`SUBJECTS` `achs()`: the corals' `core.js` `ACH`, the
fish's `FISH_ACH`, the sea slugs' `SEASLUG_ACH`; its ? text is `UNITS` `achHelp`), all in the one synced record
(`reefid-sync-ach`) under ids of their own (the fish's start with f, the sea slugs' with ss), so a fish achievement
never counts in the corals' and back. The Contributions are one family shown on every subject (`ACH_CONTRIB`). The
record's feats (runs, corallites, hard photos) are kept by the corals' answers only (`SUBJECTS` `achFeats`: another
subject's answer neither extends nor breaks the run). `achFind(id)` finds an achievement in any list (pop-ups, the
admin's Journey).

**An achievement** has a family (its icon), a tier 1-3 (shown 🥉🥈🥇) and a test on a snapshot of the player's progress
(`achSnap()`). They pop up as they are passed, spread out over the ~300-430 questions learning a whole genus takes.
Their descriptions say what the player can now do (informational feedback motivates: Deci, Koestner & Ryan 1999,
*Psychological Bulletin* 125(6)); counts stay counts (genera met, progress %, Elo). The lists are learning milestones
only, never time or days played (rule L8):

- the corals' (`ACH`): genera met; the genera at each mastery level (`lvStep`: 5/10/20 genera at Open Water or above,
  5/10/20 at Advanced, 5/10 at Divemaster; Instructor on 1/5/10/20/all; the ids of the former quarter rungs are kept, so
  nothing earned is lost); overall progress 5-100%; runs of 10/25 right answers; the first duel won (a 2-choice
  contrast: the Duel tab, a duel in the quiz or an Again, `core.js` `contrastQ`); right with the
  corallites alone; right on a photo most players miss (`PSTAT`: half or fewer of its 5+ answers right) shown alone
  (Sharp eye); Elo 1100-1400 (the device's global level, from `ELO_MIN` = 200 answers); an IMR group fully learned; a
  bonus genus met; Coral basics done (every step seen: `proto/basics.js` calls `achBasics()`, which sets the feat
  `_basics`; `achSnap`'s `basics` reads the feat of the subject on screen, `SUBJECTS` `basics.feat`, so the three subjects'
  basics achievements are one mechanism and never cross);
- the fish's (`FISH_ACH`): families met, the families at each level, Instructor, the circles at Advanced, the global
  fish score every 10 points, the scientific genera at Open Water and Advanced, species by their common names and by their
  scientific names, Dauin's top species (circle 1 by scientific names, every circle by common names), Fish basics done (fbasics, "Fin to tail": the fish's feat `_fbasics`, set by the same `achBasics()`),
  and fpct100 "Fish god" 🔱, earned exactly when the ultimate exam is passed (REE-30, below);
- the sea slugs' (`SEASLUG_ACH`): Sea slug basics done (`ssbasics`, "Horns to gills": the sea slugs' feat `_sbasics`, set by the
  same `achBasics()`; one 📖 bronze, first in the list), genera met, genera at each level, families with every genus at Advanced, the taxonomic
  groups (the nudibranchs first), the first circle, the sea slug % every 10 points, the species at Advanced by their
  scientific names (`achSnap` `setsAdv.ssp`) and the stars among them (`achSnap` `top`: `UNITS.seaslug` `top`, the species
  `seaslug.json` marks `star`). Its ? text (`UNITS.seaslug` `achHelp`) ends the list with "and Sea slug basics done", as the
  fish's ends with "and Fish basics done".

The runs and Sharp eye count only in the normal photo quiz (its Again, typed questions and slipped-in duels included),
never in the custom quiz, the Duel tab or a live game: an answer there neither extends nor breaks the run
(`achAfter(good, ph, cur)`, `achRunIn`); its other achievements count as anywhere.

Descriptions say what the player can now do ("You told two look-alikes apart"); counts stay counts. Achievements are
only added: nothing takes one back but the recount below (a learned mark taken away keeps them: below).

**Every subject's 100% achievement follows one rule** (`core.js` `achTop`, rule S1): a subject with an ultimate exam
(`achSnap` `ult` a boolean: its score tree in play, `model.js` `ultTree`) earns it exactly when the exam is passed (the
level record's `um`), the only way from 99% to 100% (Q395), whatever the % shows (an exam goes on while the % moves, so
it can pass under 99); a subject without one (`ult` null) on its own terms: the corals' `pct100` at 100%, and a tree
subject's while its tree is not in play (the sea slugs' `sspct100`: 100% with every genus learned). Today that is the
fish's fpct100 and the sea slugs' sspct100 "Every last slug" (their app plays their score tree:
[the switch](../decisions/2026-12-04-seaslug-score-switch.md)).

**A hidden achievement** (an eighth field, `hint`, in its list: fpct100 and sspct100, each subject's ultimate exam) shows on `#leaderboard/achievements`, until
it is earned, as "Hidden achievement" with ❔ and its hint, which is also its hover text, instead of its title, icon and
words; earned, it shows as any other, and pops up as any other. Pierre, 2026-11-26 13:38 Manila, on the ultimate exam
announced: «Il peut même être visualisé sous la forme d'un succès caché mais avec un hover text un peu mystérieux ^^».

**Two families.** The learning achievements (`kind: 'learn'`) and, apart, the **Contributions** (`kind: 'contrib'`,
💬, three more in `ACH`): *First feedback*, *Helping hand*, *Co-author* for the 1st, 5th and 10th report counted. They
encourage players to send feedback and show it is taken seriously, and never count in the learning: the badge's and
`#ach`'s "earned / total" count only the learning list (`progress.js` `ACH_L`), `#ach` lists the Contributions in a
section of their own below it (`ACH_C`, with the number of reports counted), and nothing in the progress or the
leaderboard reads them.

- A report counts as it is sent (`sync.js` `reportDialog` calls `progress.js` `achReport`, which calls `core.js`
  `contribAdd`), from anywhere (a game, the enlarged photo, a genus sheet, Send feedback), signed in or not, whatever the
  subject on screen. One per photo: a report on a photo already in a counted report does not count again; a report on
  no photo counts once, by its id; an "Other" report counts only with a note; nothing counts on a device still signed
  in with an account the admin deleted (the sheet answered `gone`).
- The counted reports are the record's `_fb` (each one its photos joined by a space, or `r:<id>`; at most
  `CONTRIB_MAX` = 50), synced with the rest: `mergeAch` joins two records' lists by the same rule (`contribJoin`), so
  one photo reported on two devices before they synced counts once. The snapshot's `fb` is its length.
- A report sent from Home or About before `progress.js` (tier 2) is in is counted once it comes (`need(2)`).
- Every Contributions tier shows at once: the first as the toast, the 5th and 10th as a card that stays until closed
  (`progress.js` `achCard`, `cardShow` kind `ach` with the achievement's emoji, its button deaf for 600 ms and Enter not
  pressing it, `cardCalm`; one card at a time, `cardFree`).

**Pop-ups.** `achCheck()` stores the new ones in `reefid-sync-ach` and pops up only the first of each family (icons;
🌱🌿🪸 are one family, 🎓👑 one, ⭐🌟 one: `achFam`) and the top tier; several at once make one toast (`achRecap`). The
others land quietly in `reefid-ach-new` (this device only, outside the synced record, so a sign-in or another device's
sync neither brings nor drops them; cleared at sign-out), with a red dot on 🏆 in the header and on 🏅 in the player's
card (`achDot`) and a "New" tag on `#leaderboard/achievements`, which clears them. A toast (`achPop`) is queued, shows
4.2 s, has confetti but under reduced motion, and never shows over a card or the tour (it waits, `achBlocked`,
`achHold`). A device with progress but no record yet gets what is already met in one recap pop-up.

**The record** (`reefid-sync-ach`, a `reefid-sync` key, so synced): `{id: time, _run, _best, _cor, _hard, _gone,
_basics, _fb, _rep, _thx, _thxAt}` (the fish's and the sea slugs' done feats `_fbasics` and `_sbasics` too). `achSnap()` builds the snapshot; `achAfter()`
runs after each answer (the run of right answers, one-off feats; `quiz.js` `recordAnswer` passes the game, `cur`);
`mergeSaved()` unions two devices' records with `achMerge` / `core.js` `mergeAch` (each achievement with its earliest
date, the best run kept, the current run this device's).

**Recount.** Records carry `_v` = `ACH_V`, and `achMerge` takes no achievement from a record of another version (its
feats yes). Raising `ACH_V` makes every device recount every subject's list once on its own progress, silently
(`achMigrate()`, `inSubject`, `core.js` `achRecount`): each achievement tested again on the current rules, those still
met keeping their date, the others locked again, the feats kept. An achievement taken out of a list goes from every
player at that recount (the new record holds only the list's ids): none is kept for those who had it. A subject whose
data is not in yet (a lazy-loaded one) keeps its achievements aside on the device (`reefid-ach-old`, cleared at
sign-out) until its data comes (`achPending`: from `app.js` `treeLoad` and before each check), so nothing untested
travels.

**A learned mark taken away** by a recalculation (`model.js` `mxRecalc`, LEARNING.md "Learned under the former model")
keeps the achievements and tells nothing (`model.js` `MXL.QUIET`). The code for the other way is kept: with `QUIET` off,
the learned-based achievements (`core.js` `ACH_LEARN`) the progress no longer meets are taken back (`progress.js`
`achRecheck`, `core.js` `achRevoke`, dated in `_gone` so the union never brings back a copy earned before) and the
player is told once by a card (`progress.js` `mxLostNotice`, `reefid-mx-lost`, each mark told also in the account's
`reefid-sync-told`).

**The list page.** `#leaderboard/achievements` lists them, earned first (newest first) with their date, then the others
by how many players hold them (the next within reach first), each with the share of signed-in players holding it (the
sheet's `GET ?achs=1`: `{n, counts}` from each player's saved `reefid-sync-ach`, counts only; `loadAchs()`, kept 5
minutes in memory). The leaderboard and the achievement shares are also kept on the device (`reefid-achs-cache`),
drawn at once, then refreshed.

## Hunts

A third kind (`kind: 'hunt'`): harder, specific learning milestones, kept apart from the subject's list, never counted in the
badge's or `#ach`'s "earned / total" (`progress.js` `ACH_L` is the `learn` kind alone) and listed in a section of their own
on `#leaderboard/achievements` between the learning list and the Contributions (`ACH_H`, with its own count), every hunt
visible from the start. They are tested at each check with the rest (`achTests`) and pop up as any achievement (the first of
a family, the top tier: 🎯 pairs and the two over them, 🐣 the young, 🎭 the phases, 🔭 rare finds).

**One rule for every tree subject, reading what its data declares** (rule S1; `core.js` `huntDef`, `huntSnap`, `huntBuild`,
`huntFor`): `UNITS` `hunt` (`app.js` `huntOf`, from the subject's file with the editor's edits and its units) gives the
definition and `achPre` (what the ids of its list share: f, ss) the start of the ids; no subject is named in the code, and a
subject that declares none of a kind gets none of it. The ids are at most 20 lowercase letters and digits, as the sheet counts
only those (`Code.gs` `achs_`). The admin's Journey names a hunt by its id from the subject's file alone (`huntNames`, called
by `admin.js` `fishLoad`; `admin-journey.js` `jAch` reads the file once for an id nothing names yet).

- **A pair hunt** for each declared species look-alike pair: the pairs of `fish.json` `lookalikes` (whatever their kind) and
  the species' own `look` rows (the sea slugs'), each unordered pair once, both species with a unit. It is hunted when both
  species are named at Advanced (80%+) by either their common or their scientific name; at least `HUNT.FILES` (3) photos
  of the class right on each side (distinct files right in any unit's record, a family, genus or species question alike; the
  class is the stage that resembles, `st`, juvenile photos only or every photo); and the pair is not a known mix-up for the
  player: on each kind of name, `confScore(pairConf(P, a, b), CONF.LOOK) < CONF.TRAP` for at least one kind (which takes 5
  offers together) and no kind with a mix-up standing. The prior is the declared look-alike's, never the pooled score, so a
  recount gives what play gave. The name and the plain description sit with the pair in the data (`tools/fish_lookalikes.json`
  `hunt`, built into `fish.json`); a pair with none gets a wording from the species' names (the sea slugs' today). Tier 2
  when every species is in circle 1, else 3.
- **Look-alike hunter** (5 pairs hunted, tier 3) and **Fool me once** (a hunted pair that was mixed up before, tier 2), for a
  subject declaring at least 5 pairs.
- **Baby faces** (10) and **Growing pains** (30): species named at Advanced whose young a source says look clearly different
  (`fish.json` species `jd.d`), with 2 juvenile photos right.
- **Two-tone** (10): species named at Advanced with 2 photos right of each of their two most photographed sex or colour
  phases (a photo's `ph`).
- **Rare finds**: the 10 species seen by the fewest observers near Dauin (`present.dauinU` of 1 or more; ties by the
  commonness index, the least common first), each named at Advanced by either name. For a subject whose species carry that rank.
- **Usual suspects** is not a hunt: `fusual`, in the fish's general list beside Local legend, the 20 species most seen near
  Dauin across every circle (`present.dauinU`, ties by the commonness index), each named at Advanced by its common name
  (`achNow` `usual`).

The hunts' data is built in idle time for each tree made (`app.js` `huntSoon`, `huntOf`: null until then, so no hunt is tested
or lost meanwhile, and a recount waits for it: `progress.js` `huntReady`), never in an answer. The snapshot the lists are
tested on is `achNow`: `achSnap`'s counts, untouched, plus the hunts' part (`hunt`, `huntSnap` over the progress and the
levels) and `usual` once the data is built. Everything is read from the player's record as it is, so no
new synced field, no rules version and no `ACH_V` raise: a hunt added or a list changed is tested at the next check, and a
recount gives what play gave. The lists follow the data: a pair added to the file later is a new hunt, a pair removed leaves
at the next recount.

## Your feedback helped

When a report is **handled**, the player who sent it is thanked at their next visit.

- **Handled** is Pierre's Done in the admin (To do › Reports ✓ Done, `curation.json` `seen` `'rep:<id>'` once
  published) **or** an agent's: **`reports-handled.json`** at the repository root, `{"<report id>": {"pr": 577, "at":
  "2026-11-05"}}`, edited in PRs when a report is carried into a PR that fixed it, a Linear issue (`"issue": "REE-N"`) or
  a repository file that answers it (`"ref": "docs/…"`); `at` is the day, and `pr` is optional (agents never write
  `curation.json`; Stand-by and Dismiss stay Pierre's, in the admin). `core.js` `handledSeen` makes one map of both,
  read by the app (`progress.js` `handledLoad`: fetched only by a device whose record holds report ids, again at most
  every 30 minutes) and the admin (`admin.js` `handledLoad`, `repHandled`, which reads the same map): an entry counts by
  its id alone, and a report in the file is shown nowhere on the Reports page and left out of the Inbox count. Pierre,
  2026-11-29 07:09, on the folded "Handled in a PR" list the page had: «est-ce qu'il apporte vraiment quelque chose?
  Je suis pas convaincu […] c'est encore un truc que je n'ouvrirai jamais de ma vie»: the fold is removed; the file,
  the PR and Linear keep the trace.
- **The thanks** is a card that stays until closed (`cardShow` kind `feedback` with 🙌, `cls: 'helped'`: kicker "Thank
  you", *Your feedback helped*, "A report you sent was looked at and handled." or "N reports you sent were…"; one OK,
  deaf for 600 ms, Enter not pressing it, `cardCalm`), shown at a calm moment (`progress.js` `achHelped`,
  `helpedCalm`): never over a question, a card, the tour, a toast or the report dialog (it waits for them, `helpedMo`);
  with a game on screen, at the break at Next when no other card took it (`helpedArm`, called at the end of `quiz.js`
  `answer`; closing it goes on to the next question). A card the safety net had to close because it was never drawn
  (`cardShow`, 2.5 s after the first frame drawn; the event `empty card closed`) is not counted as read: it is due again
  at the next check.
- **Never again and again**: at the first report handled, then every report handled since the last thanks in one card,
  at most once per 7 days (`core.js` `helpedDue`, `HELPED_GAP`; `helpedMark` on closing; the record's `_thxAt` is the
  time of the last thanks, the latest of two devices in `mergeAch`). Left unseen by leaving the page, it comes back.
- **When it is checked**: at start-up (signed in: only once the sheet's load reply and its saved record are merged,
  `sync.js` `repsSeen`, `repsPulled`, so a thanks given on another device is never repeated), when a new
  `curation.json` arrives (`app.js` route), when `reports-handled.json` is read and when the sheet lists the player's
  reports.
- **Never for an account the admin deleted**: the sheet answers its device `gone` (no `reps`), and a device holding
  `SYNC.err === 'gone'` thanks nothing and counts no Contributions; `Code.gs` `repsOf_` never returns a deleted
  account's reports, even when its name is taken again by someone else (only reports sent after the name's last
  removal, Removed tab).
- **The ids.** The record keeps the ids of the reports the player sent (`_rep`: stored as each is sent, `achReport`;
  and, signed in, from the sheet's load reply, `reps`, the ids of their own verified reports, the last 50, `repsOf_`,
  read from the script version that serves it, `sync.js` `repsSeen`) and those already thanked (`_thx`), the last 100 and
  200 (`core.js` `LIST_MAX`: more thanked kept than sent, and twice the sheet's 50 sent, so an id the sheet lists again
  never lost its thanks), synced and joined across devices like `_fb` (`core.js` `repsAdd`). An anonymous player's
  reports are matched on the device that sent them (the ids it kept). Ids only: nothing Pierre or the PR writes reaches
  the player. `#ach` adds "· N handled" to the Contributions' line.

## The badge

My progress shows the player's **badge** (`badge()`): the overall ring with its %, the initial and name, then on its own
line the units unlocked ("30/40 genera unlocked": `progress.js` `unlockText`, the subject's units opened on the path,
`model.js` `introduced`, out of `slateGenera()`, in `SUBJECTS` `many`; the header pill has no room for it, so only its
tooltip says it), the two highest levels reached (`lvSummary`), 🏆 the leaderboard place and the Elo (`#leaderboard`;
the Elo is the device's own level, `eloLine()`, shown only from `ELO_MIN` answers, with no countdown; the board brings
the place only), and 🏅 earned / total with the latest three of different kinds (`#leaderboard/achievements`). The
ring's % is the global progress (`headPct(scaleUnits())`: for the corals the one scale of every game genus, the bonus
genera included, rule L6); under the line, the fish show their score's parts (`scoreBars`) and the corals one bar, the
**IMR slate** score (`slateBar`, `UNITS` `slateName`: the % over the slate alone, Q445 A), which the header pill's
tooltip repeats. Under the
ring (`#pbrank`), linking to the leaderboard: the rank (from the board) and the Elo (always the device's own, so it does
not change when the board loads).

## The leaderboard

🏆 in the header on every page (`#boardgo`), the first tab of the 🏆 page (Leaderboard / Achievements). It holds **two
boards, Level first and Progress second** (REE-441; Pierre, 2026-12-10 07:59: «le classement par niveau, ça serait bien
que ça soit par défaut»; one segmented switch, `.seg.bseg`, the page opens on Level; the choice lasts for the visit):

- **Progress**: the signed-in players by progress %, then Elo, shown only from `ELO_MIN` = 200 answers (before, the badge
  says how many answers are left: `eloLine()`). `eloScore()` = 1000 + 200 × the player's global level
  (`P['~level'].th`), which the sheet's `board_` reads from each player's saved progress, `ELO_MIN` counted on that
  record: one level shown everywhere. The player's row is highlighted and shows this device's level (`eloLine()`, as My
  progress). Unchanged by REE-441.
- **Level**: the players whom the **width gate** lists, ordered by level, best first (the Elo in bold, the % quiet), in
  the same scopes as Progress (the player's groups, then all players). The gate replaces the 200 answers (Pierre,
  2026-12-10 09:54, «ok» to option (a)): a player is listed when the 90% interval of their level, on the one common
  scale (the expected success on the subject's reference draw, in points), is at most **D = 20** wide (about 184 Elo),
  stays listed up to **1.25 D**, and has opened at least **25% of the subject's units**. The floor is provisional: it
  goes once the engine predicts a player's level on unopened units (REE-443; the low-coverage check, #1871, found the
  level overestimated by 4.6 points for fish players admitted with under 25% of the families opened). The width is the
  root's interval through B (`core.js` `levelRef`, `levelWidth`), the Elo the board shows (the level shown is the root
  Elo with its interval, #1864), and who is listed is kept by the sheet (`LEVEL_IN_<subject>`) for the exit margin. A
  signed-in player not listed is told why, and which board they are on. The player's own row shows this device's level
  (`eloNow`, with no answer count to wait for: the gate is the board's).

From the sheet's `?board=1` (`loadBoard()`, kept 1 minute in memory): `rows` (Progress) and, from the script that has the
gate (`Code.gs` `levelGate_`; D4: no gate on a version, the page shows a Level board only when the reply carries `lvl`),
`lvl: {rows, groups, gate: {d, r, floor}}`, the same row shape ordered by level. A subject whose model or units the sheet
does not have serves no `lvl`, and its page shows Progress alone, as before. The 🏆 rank on My progress is the Level
board's when the player is listed there, else the Progress board's.

**One leaderboard per subject** (`SUBJECTS` `board`), no merged ranking. The page shows the subject on screen's
(`boardSubj()`; the header's subject switch redraws it, the address stays `#leaderboard`): the corals' by coral %, the
fish's by the fish global score (My progress's ring: `model.js` `headPct`, `core.js` `treeScore` over the subject's
tree, `UNITS` `tree`), the sea slugs' by their own %, each then by that subject's Elo (its own `P['~level']`). A
subject's board is live once the sheet serves it (`boardLive`); until then the page shows the first subject's, with no
rank on My progress and no announcement. The first subject's board is
`?board=1`, another's `?board=1&s=<id>`, shown from a board reply (`boardOk()`; a subject whose board comes with a later
script, `SUBJECTS` `boardSheet`, only from a reply that says it, rule D4: an older script answers with the first
subject's board, never shown as another's). Each subject's copy is kept apart on the device
(`subjDev(id, 'board-cache')`: `reefid-board-cache`, `reefid-fish-board-cache`), drawn at once, then refreshed, fetched
with tier 4 after the quiz and its next photos.

**The fish score's tree.** The app sends its tree with a save (`summary.boards {fish: {f, s}}`) and `board_` ranks by
`treeScore` over it (an older app's list read as before). The sheet keeps the tree in chunks (`BOARD_CHUNK_`), up to
`BOARD_TREE_MAX_` = 100,000 characters (50,000 until the fish were kept in the id scheme, REE-256 step 6b: the fish's own tree,
the one the sheet makes, is 33,553 characters in the ids before it and 53,368 in the scheme's), so one entry per species fits (`Code.gs` `boardTreePut_`, `boardTreeGet_`,
each chunk and the whole tree checked both ways, a refused or unreadable tree logged in the Deploy log, `boardLog_`).
Every save reply carries `bt`,
the checksum of the tree the sheet holds, and the app sends the tree only when it changed or the sheet holds another
(`treesSeen`, `reefid-board-trees` on the device). The species units are in the game (no gate left, `core.js`
`SHEET_FLOOR`); the tree holds one entry per species with a listed name, its unit `s:s091` as its common names (`core.js` `treeScoreTree` on). The
sheet's own copy of each subject's tree: [sync.md › The leaderboard's tree](sync.md#full-replay).

**On the board by default.** Signed-in players appear by default; ⚙ Leaderboard On/Off (`reefid-sync-board` = `{v, t}`,
sent with each sync as the summary's `board`; `mergeSaved()` takes another device's choice when it is more recent, so an
opt-out holds on every device). Players already signed in are told once (`boardNotice()`, `reefid-board-told`), on a
subject that has the leaderboard (`SUBJECTS` `board`) only; a subject switch takes the note away and it is due again
(`progress.js` `toastsOff`). The note never covers a question: it waits while a game's question is on screen, answered
or not (`.q` in the view), shows on the first page without one (Home, Learn, My progress) and, if a question opens
while it shows, is taken back, not told, and comes at the next break (`progress.js` `noticeHold`, `boardStep`; REE-210).

**The admin's 🌱**: the account the admin page is signed in to when it reads the answer log with a valid admin token
(`admin.js` `loadStats`, `aname` / `apin`; `Code.gs` `answers_`) is the admin's account, one at most, kept as its code
hash in the script's properties (`ADMIN_ACCT`, `adminAcct_`; written under the script lock with its row read again
there, `adminClaim_`, so a read under way never undoes a delete, merge or archive; another account signed in there
replaces it; a delete, a merge (its from) and an archive clear it, `adminDrop_`, rule D7). Its rows on every subject's
board carry a 4th field `1`, its load reply `admin: 1`; from that field (`core.js` `markRow`) the app shows a plain-text
🌱 after the name's element, outside its text (`core.js` `markHtml`, `.bwho` > `.bname` + `.amark`, never cut by the
name's ellipsis; title and label "Admin"), on the board and on the account line in ⚙ (`sync.js` `markSeen` from a real
load reply only, never a light save's own copy; `markMine`, `reefid-amark` under the account's name, cleared at
sign-out and by a load that finds no account under the name). No step for the admin: the account's name is unchanged.

**Group boards** ("Player groups" in [sync.md](sync.md#player-groups)). From a reply with `groups`
(`progress.js` `boardScopes`) the page shows the boards of the player's own groups first (each under its
name; `myGroups`, the load reply's `gids` kept as `reefid-groups` `ids`), then **All players** (everyone), each its own
list with the player's row marked; every other group's board in a closed **Other groups** fold (`.bmore`; an empty one
left out). My progress's rank is the player's place on the first of them that lists them. A reply with `staff` and
no `groups`: the player's cohort, **Staff**, **All players**, **Other cohorts**. A reply with neither, or no other
board: the one board, untitled.
