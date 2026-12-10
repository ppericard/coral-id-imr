# Sheet and data rules: the sync sheet, players' data, progress rules

Pierre's standing rules on the sync sheet (`tools/sync/Code.gs`), players' data and changes to the progress engine.
Specs: [ARCHITECTURE.md](../ARCHITECTURE.md) "Progress sync", [SECURITY.md](../SECURITY.md) (security model and abuse
handling), [LEARNING.md](../LEARNING.md) "Full replay", [spec/sync.md](../spec/sync.md). For who may read or write
the sheet, see [AGENTS.md, Working mode](../../AGENTS.md#working-mode-the-integrator-and-the-merge-contract-pierre-2026-11-05)
and [rule D2](#d2). The index of every rule is in [README.md](README.md#the-index).

### D1

**Your tests never reach the real sheet.** The app talks to the sheet only from the deployed site (`app.js`
`SHEET_SITE`, the one opt-in); every other copy is a local copy (`app.js` `LOCAL`: any other address, `file:`, and a
browser driven by a program, `navigator.webdriver`, even on the deployed site), signed in or not, and asks the sheet
nothing, reads included: every request to it (statistics, leaderboards, signing in, saving, sending) goes through `app.js`
`sheetFetch`, which a local copy answers only from a test's `window.SHEET_STUB` (`tests/pages.smoke.js`;
`tests/sheetoff.test.js` holds it). Never work around it (a patched `SHEET_SITE` or `LOCAL`, a stubbed
`navigator.webdriver`): network mocks (`route`) miss the requests a page sends while it unloads. To test the sending
code, run it against stubs (`tests/sync.test.js`, a wrapped `fetch` as in `tests/net.smoke.js` check 11) and map the
sync script's hosts to this computer (`--host-resolver-rules=MAP script.google.com 127.0.0.1, MAP
script.googleusercontent.com 127.0.0.1`) so nothing that escapes can reach Google. If test data did reach the sheet,
tell Pierre at once: which rows, and how to remove them.
*Why:* an agent's test that served the app under a made-up host name put 100 made-up answers and 6 events in the sheet.
*Source:* Pierre, 2026-11-03.

### D2

**Player names: real in chat, anonymous in the repo.** When talking with Pierre (chat, reports, analyses he reads
there, tables included), always name players by their real names, spelled as the sheet spells them (tab RAs, column A),
never as a voice transcription of Pierre's messages renders them. Everything public or committed (code, comments, docs, tests, commits,
PR texts, GitHub comments, published pages) uses anonymous labels (P1, P2…) or made-up names, never a real player's or
staff member's name.
Names are never a reason to keep something off GitHub: a note, a study, a status or a ledger that belongs in the repo
goes there with each real name replaced by a stable pseudonym. The pseudonym is the player's anonymous id as the
admin's Players page shows it beside the name, so Pierre and the integrator can always map it back from the admin;
when that id is not at hand, use P1, P2… and keep the mapping outside the repo (STATUS records where), never in a
committed file. Raw data holding names (sheet exports) stays out of the repo and is deleted when no longer needed.
- **Data access, the details**: the sync sheet is "IMR Coral ID – RA progress" <!-- rename-app: keep -->
  (its id in HANDOVER "Code.gs"), read through the Google Sheets / Drive connector, read-only, real names included: no
  anonymisation between agents. A subagent without the connector gets what it needs downloaded by the integrator,
  analyses it, and the integrator puts the real names back against the results for Pierre (he knows the players and
  matches results to people). Real-data checks (rule L12) may be run by any agent; their data and named results are
  never committed.
- **Reports and events, the details** ([Integrator startup](../INTEGRATOR.md#integrator-startup)): the tabs are "Reports" (the players' reports)
  and "Events" (`err`, sync "save failed", old app versions); the last check's time is in STATUS; `tools/brief.py`
  cannot read the sheet, it only reminds. Rule 0 decides when the summary reaches Pierre.
*Why:* he knows the players, and real names help him understand and find problems; work kept only on one machine is
lost when the container goes. *Source:* Pierre, standing rule, restated 2026-11-04; pseudonyms 2026-11-05; tables and the sheet's spelling, 2026-11-08.

### D3

**Changing `tools/sync/Code.gs`: one changes file in the PR, `VERSION` assigned by the integrator at merge; the script
updates itself.** A PR never edits `const VERSION`, line 1 (the header: the version and its date only) nor
`tools/sync/HISTORY.md` (the history of the versions, newest first, one `## v<N> (<date>)` entry each): it adds one file,
`tools/sync/changes/<branch>.md` (its branch name, `/` as `-`), holding its history entry as HISTORY.md reads (what the
script now does and why, Pierre and the date; no version number). Where its comments or docs name the new version it
writes `vNEXT`; a new gate on the script's version (rule D4) takes `main`'s `VERSION` + 1. Right before the merge the
integrator brings the branch up to date with `main` and runs `python3 tools/sheet_version.py --assign`: `VERSION` + 1,
line 1 set to the short form for it, the entry written at the top of HISTORY.md (there only),
every gate the PR adds and every bare `vNEXT` set to it, the file removed; that head is checked and reviewed like any
other, then merged (docs/INTEGRATOR.md). The self-update reads only `const VERSION = N;`, so line 1 and HISTORY.md are for people.
`python3 tools/check_versions.py` checks both states; `main` never holds a changes file. From v11 the script updates
itself within about 15 minutes of the train that merged it (`autoUpdate`, below; Pierre's setup of 2026-11-01: HANDOVER.md "Code.gs"); check
the live `v` about 15 minutes after the train that merged it, and the sheet's "Deploy log" tab says what happened.
- **A `Code.gs` change to its comments only needs no new `VERSION`** (Pierre, 2026-11-26, REE-234): when
  `tools/sync/Code.gs` is identical to the base's once its comments are stripped, the PR adds no changes file and
  `python3 tools/sheet_version.py --check` accepts it ("comments only"); a comment changed in a `core/*.js` part reaches
  `Code.gs` through `sync_core.py --fix` and counts the same. The check reads the script as JavaScript: whatever it
  cannot read with certainty counts as a code change and asks for the changes file as before, and so do a changed
  line 1 and a comment naming what a reader of the text takes as meaning (`const VERSION`, `MANIFEST_SHA256`,
  `function autoUpdate(`, the `core.js` markers, `@OnlyCurrentDoc`) added, dropped, edited or moved. Such a change
  reaches the live script with the next version installed. The integrator also groups `Code.gs` and `core.js` changes into fewer trains, so one install
  carries several of them. *Why:* Apps Script keeps at most 200 versions of a script and each install saves one; the
  script stopped at v218 when they ran out (REE-234).
- **The script installs from the `release` branch, not from `main`** (Pierre, 2026-11-18, review R5 question h).
  `release` is a branch of the same repository that only the merge train moves (`tools/train.py`, rule W26): after
  its tree went green and its PRs are squash-merged, the train pushes the commit `main` ended on to `release`
  (creating it when missing, a fast-forward otherwise, never a force-push). Nobody else pushes it, by hand or from a
  workflow: a commit that reaches `main` without a train (the admin's Publish, the Candidate photos workflow, a fix
  pushed by hand) never reaches the live script, so the script only runs code a green train tested; the data files
  those two write (`curation.json`, `data.json`, the photo lists) stay read from `main`, as does the site. Until
  `release` exists GitHub answers 404 for it and the script reads `main` as before (only 404 does that: any other
  answer is a failed read, so a GitHub outage never makes it take `main`'s code), so the first update can never lose
  its way. `release` is always an ancestor of `main`. A `Code.gs` change merged without a train (rare, by hand) waits
  on `main` for the next train to carry it. No workflow edits `tools/sync/Code.gs` (checked 2026-11-18: the Candidate
  photos workflow stages data files only, the admin's Publish writes `curation.json` only).
- Never remove `autoUpdate` (the updater refuses such a version, so the script would stay behind) and keep
  `tools/sync/appsscript.json` in step (a new Google service = a new scope there = Pierre must accept it once: tell him).
- The app keeps working with an older script, so a change stays backward compatible (rule D4).
- `Code.gs` is generated (REE-380): the script's own code is written in its parts, `tools/sync/src/*.gs` (the order in
  `tools/sync/src/parts.txt`; `python3 tools/sync_gs.py --where N` names the part holding `Code.gs` line N), then
  `python3 tools/sync_gs.py --fix` writes `Code.gs` from them (CI runs `--check`). Line 1 and `VERSION` sit in
  `head.gs`, and `--assign` writes them there and in `Code.gs`; the deployed script stays one file. `VERSION`
  only goes up, and the join takes the newer of the two copies of those lines, so a version assigned on `main` while a
  PR waits leaves that PR's `head.gs` copy behind without failing its check (it says so; `--fix` sets the copy).
- `Code.gs` embeds `core.js` between `// BEGIN core.js` and `// END core.js` (reached as `CORE_`; the sheet replays each
  player's progress with it). `core.js` is built from its parts, `core/*.js`: write the change in its part
  (`python3 tools/sync_core.py --where N` names the part holding `core.js` line N), then run
  `python3 tools/sync_core.py --fix` (it writes `core.js` from the parts, or carries an edit made in `core.js` back into
  its part, then the copy in `Code.gs`) and add the changes file (CI runs `--check`), so the live script always runs the
  app's engine.
- **A PR that adds, renames or removes a core part changes `core/parts.txt` in the same PR** (the parts and their order:
  one plain name a line, `#` for a comment), then runs `--fix` as above. The queue runs main's `sync_core.py` on the PR's
  checkout (`trusted_root`), and that tool reads the list from the PR and accepts only plain names of plain files in
  `core/`, each once; a part named in the tool itself could never follow such a PR (REE-365). It needs no PR of its
  own first, and no change to a tool.
- The photo Elo is one step, `core.js` `photoEloStep` (`core/elo.js`, with the photo memory `MEM` and the per-unit
  offsets `GENUS_K`): the sheet's `stats_` runs it through `statsStep_`, the admin and the tools through `eloReplay`
  (`eloOf`, `genusOffsetsOf`, `photoMemOf`), so a change to it is made once, there (REE-427). The pair counts `conf` in
  `stats_` and `confusionOf()` share `confAdd`; both leave out the players the admin left out of the statistics
  (`trustOf` `ex`). `tests/core.test.js` checks the sheet and core agree.
- The sheet's `VERSION` is not stamped by the deploy (rule W15): `--assign` sets it at merge, never a PR.

*Why:* no more copy and paste by Pierre; two open PRs never collide on the number. *Source:* Pierre, 2026-11-01;
subject-neutral wording, 2026-11-06; assigned at merge, 2026-11-08 (Q305); the history out of line 1 into
`tools/sync/HISTORY.md`, 2026-11-18 (Pierre, shown the line: "Pourquoi? Juste pourquoi?"); the `release` branch,
2026-11-18 (review R5 question h); comments only and grouped `Code.gs`/`core.js` trains, 2026-11-26 17:24 Manila
(REE-234: «ok»).

### D4

**The app never gets ahead of the sheet script.** After a merge the app is live within minutes, the script only at its
next self-update (up to 15 minutes later). So any app feature that needs a sheet script version N (a new call, a new
reply field, a new rule the app relies on) turns on only when the script reports `v` >= N in its replies (load, stats),
and does exactly what it did before otherwise, silently: no error, no half-working screen, no lost answer. A change the
old script handles as it is (it stores the new value as it comes, and every number derived from it is recomputed from
the answer log, as typed answers `|t` with v27) needs no gate: say so in the PR. The PR states which script version the
app waits for. After merging a `Code.gs` change, read the sheet's "Deploy log" tab (read-only) until the new version is
deployed, and tell Pierre. This holds in the alpha phase too (rule W3).
*Source:* Pierre, 2026-11-03.

### D5

**Every change to a progress rule appends a rules version.** A change to anything that moves a player's progress (what
an answer weighs, the moving average, the ability step, the photo memory, what the replay keeps from the device:
`core.js` `replayProgress`, `replayedOf` and what they call) adds an entry at the end of `core.js` `RVS` (`v` the next
number, `at`, `why`, `msg: null`). The sync sheet then replays every player's log with the new rules at their next sign-in,
load or save, and each device adopts it once (`Code.gs` `replay_`, `sync.js` `replayAdopt`; LEARNING.md "Full
replay"). Run `python3 tools/sync_core.py --fix` and add the sheet changes file (rule D3).
- **No card: the recalculated progress replaces the old one everywhere without telling the player** (every device, the
  sheet, the leaderboards: rule D8). A rules version carries `msg: null`, and a jump to it shows no card, not even one of
  a version it skips (`core.js` `rvMsgs`). The standard card (`RV_CARD`) and the apology (`RV_SORRY`) stay only in the
  versions before rules version 10, for the record. *Source:* Pierre, 2026-11-09 ~14:45 Manila (Q330).
- **A change to an instance's circles or look-alike pairs replays every player's progress as a rules version does, keyed
  by the structure stamp instead of an RVS entry; rules D6 and D8 apply** (Pierre, 2026-11-18, "ok").
- **The leaderboards follow on their own** (rule D8): nothing to add for them, whatever the subject; `tests/board.test.js`
  checks it for every subject with a board and rules versions.

*Why:* progress is recalculated from the whole answer log, automatically, never by a human click, now and whenever the
progress engine changes. *Source:* Pierre, 2026-11-03; the changes file, 2026-11-08 (Q305); no card, 2026-11-09 ~14:45
Manila (Q330).

### D6

**A recalculation of everyone's progress is not announced** (Pierre, 2026-11-09 ~14:45 Manila, Q330): the progress is
updated everywhere without telling the player, no pop-up (`RECALC` in `progress.js` is for new features' notes, not for
this) and no rules-version card (rule D5). Until then a recalculation of everyone's progress was announced with a real
pop-up (Pierre, 2026-11-02).
- **A learned mark taken away by a recalculation is silent too** (Pierre, 2026-11-09 ~15:40 Manila, Q332): run the
  recalculation through `model.js` `mxRecalc`, which tells nothing and keeps the learned-based achievements, as a mark
  lost in play does; a card or an achievement recheck still pending from before is dropped unseen (`MXL.QUIET`).
- **Announcement cards are never held**: a card that announces a rule change, a learned mark taken away or a big new app
  version shows as soon as the player opens or reconnects to the app (once the first page is drawn and the progress is
  in, and right after a pull that brings the change), on whatever page they land on, once per account, marked seen by its
  button; no visit floor (`noOpen`) and no prompt spacing (`promptOk`). It only waits for another card or the tour
  already on screen, then follows it (`progress.js` `recalcNotice`, `mxLostNotice`, `rvNotice`), and, signed in, for
  the visit's first sync, so a card seen on another device of the account is not shown again (`sync.js`
  `noticeLater`, `core.js` `TOLD`; Pierre, 2026-11-08). The other prompts
  (sign-in nudge, one-tap question, open-all and bonus genera offers) keep `promptOk`.

*Source:* Pierre, 2026-11-02; cards never held, 2026-11-03; after the first sync, once per account, 2026-11-08; a
recalculation not announced, 2026-11-09 ~14:45 Manila (Q330); a learned mark taken away silent too, 2026-11-09 ~15:40
Manila (Q332).

### D7

**A deleted account leaves nothing in normal operation.** Deleting, merging or archiving an account cleans up every
trace tied to it (sheet tabs, reports, page summaries, log mentions, caches, analyses, the device's queues); what is kept
is either the Removed tombstone (so its devices get 'gone') or an archive that no normal feature, view or count reads,
except anonymised answers in the pooled photo statistics. A new store of player data names its delete, merge and archive
behaviour in the same PR (`Code.gs` `deleteAccount_`; ARCHITECTURE.md "Progress sync", SECURITY.md "Removed accounts").
*Why:* keeping data as an archive is fine, but archived means not used in normal operation; a test account's report,
kept after its delete, was shown in the Inbox as a live player's. *Source:* Pierre, 2026-11-05 (the deleted-accounts
audit, Q84-Q91).

### D8

**Whenever progress is recalculated, every leaderboard is recalculated with it, even for players who never reconnect.**
A new rules version of any subject (rule D5: `core.js` `RVS`, `FISH_RVS`, a future subject's `rvs`) reaches that
subject's leaderboard for every player at once: a player whose saved copy applied an older version is ranked by the
progress and level their app will hold once it adopts the replay of their log (`core.js` `replayAdopted`), a player up
to date by their saved copy. The sync script's 15-minute trigger makes
the replays ahead, outside the script lock, into the Replayed tabs (`Code.gs` `boardWarm_`), and the public board only
reads them (`board_`); never a per-subject or per-version step to remember.
*Why:* a player who has not opened the app since a rules change kept an old score on the board. *Source:* Pierre,
2026-11-09.

### D9

**The answer log is the reference for progress: trust it rather than the device.** When the sheet's replay of a
player's log is adopted, its record of a unit, and its answer count, win over what the device holds, also when the
device counts more answers there: those were counted twice. The log is the only reference: answers it does not have
are dropped, those played before it began too, and no bar is kept as a floor (a bar may go down).
*Why:* a save whose reply was lost let a device count answers twice, and the replay kept the doubles for good.
*Source:* Pierre, 2026-11-09, Q322; no exception, no floor, Q330.
