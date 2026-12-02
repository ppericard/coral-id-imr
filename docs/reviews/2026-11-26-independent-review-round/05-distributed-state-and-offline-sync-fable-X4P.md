# ReefID review 05: distributed state and offline synchronisation

- **Perspective:** 05, distributed state and offline synchronisation: how ReefID keeps state across devices, services and
  periods of disconnection.
- **Pinned commit:** `7cbd5460db89b42e5d711f56ca8b098a4241440c` (sheet script `VERSION` 236, `tools/sync/Code.gs:69`).
  All `path:line` references are at this commit.
- **Live site:** static files only, read with `curl` on 2026-11-26 at 13:18 UTC: build 1583 (`<meta name="build">`),
  `curation-play.json` 653,658 bytes. I did not run the live app.
- **Date:** 2026-11-26.
- **Not observed:** the real sheet, its Timings, Events and Deploy log tabs, real players' devices, Safari or any iOS
  browser (I used Chromium only), the Linear workspace, Drive and `docs/reviews/`. No helper agents were used. The
  pinned checkout was left unmodified.
- **One disclosure.** My first two browser runs on the local copy let about six read-only requests reach the
  production sync script: `?stats=1&av=212`, `?board=1` and `?achs=1`, on two page loads. I saw three of them in the
  second run's network log (each answered 302, then 200) and infer the other three from the code. The local copy sends
  them by itself at every page load (section 4.7). They carried no name, code, device id or answer. I then mapped the
  script's hosts to this computer and aborted them in every later run, as rule D1 describes.

## 1. Summary

ReefID keeps two descriptions of a learner: an append-only **answer log** in a Google Sheet, and a **progress record**
derived from it, held on each device and in the sheet. The log is declared the reference (rule D9,
`docs/rules/sheet.md:171-178`), every answer has an id made once on the device, and the sheet refuses an id it already
has. That core is sound and I would keep it. It is the same shape as server-authoritative sync engines such as
Replicache, and it is why most anomalies I could provoke heal by themselves at the next replay.

The weak points follow from the same choice. Because the log is the only reference, whatever fails to reach it, or
reaches it wrongly, is lost for good and silently. I found five such edges: three reproduced, one partly, one from
reading the code.

1. A device that plays more than 2,000 answers without a successful save drops the oldest ones, from the log and then
   from the progress (reproduced, section 4.2a).
2. A device whose storage is full loses answers and progress with no message (reproduced in Chromium, 4.2b).
3. A progress reset is ordered against answers by device clocks. A resetting device five minutes fast makes another
   device's next answers vanish at the next replay (reproduced, 4.2c).
4. The only copy of the log outside Google is a weekly export whose restore has never been rehearsed. Devices discard
   answers once confirmed, so they cannot refill a restored sheet (partly reproduced, 4.2d).
5. Rows are keyed by the player's display name, so a sign-in, a rename or a merge rewrites a whole column of the log
   (code reading, 4.2e).

Around the core sits a second mechanism, the three-way merge of progress records with deltas, checksums and revision
numbers. It is carefully built and well tested, and it converged in every run of my variants of the project's own
chaos test (300 runs, 180 of them with skewed device clocks). But it is where most of the protocol's complexity
lives, and its job could be done by the log alone. Section 6 develops that alternative: the device keeps its whole
answer journal and replays it locally with the engine the sheet already runs.

On services, the binding limit is not the cell count. Every save takes one script-wide lock and reads the whole Id
column of the log, and all players share the owner's 30 simultaneous executions. That is comfortable for one institute
and it is a ceiling for a classroom live game or an open edition. There is no staging copy of the sheet: about ten
script versions a day go straight to the only environment.

"Offline" today means: the app starts and the quiz logic runs, and photos already seen can be shown. Whether that is
enough is a product question I could not settle from the repository.

## 2. Where state lives

| State | Where | Authority and merge rule | How it can be lost |
|---|---|---|---|
| Answer log | Sheet, tab `Answers`, 27 columns (`Code.gs:47`) | The reference (D9). Append only, an id logged once (`Code.gs:478-489`) | Never reached the sheet; sheet damaged since the last weekly backup |
| Unsent answers | Device `localStorage`: `reefid-account`.log, `reefid-log0`, `reefid-anonq` | Kept until the sheet confirms `log: true` | Cap of 2,000 (`quiz.js:1355-1358`); failed storage write; storage evicted |
| Progress per subject | Device `localStorage`, and sheet tab `Progress data` with a revision | Three-way merge of counters (`core/merge.js:79`), replaced by the sheet's replay when adopted | Repaired from the log at the next replay |
| Settings, notices, achievements | `reefid-sync-*` keys, saved with the progress | Per key: union, or latest by a device timestamp | Clock skew decides ties |
| Pooled photo statistics | Sheet snapshot, device cache | Recomputed from the log | Rebuildable |
| Content and curation | GitHub `main`, GitHub Pages, service worker shell, a copy in `localStorage` (`app.js:4302-4330`) | Git; the admin's Publish is a compare-and-swap with a merge | Low |
| Photos | Cloudflare R2; service worker cache, 2,500 entries (`sw.js:12-13`) | Cache first | Rebuildable while online |
| Code | Pages (app), Apps Script (script, self-updated within 15 minutes) | Version gates (rule D4) | n/a |
| Live game sessions | Script cache only, 6 hours | Server | By design |
| Backup | pCloud, weekly `.xlsx` (`docs/BACKUP.md:27`) | n/a | Up to 7 days of every tab |

## 3. What I did

- Read the sync specification (`docs/spec/sync.md`, 16,700 words), the sheet rules D1 to D9, the storage and service
  worker specifications, `sync.js`, `core/merge.js`, the save path of `Code.gs`, `sw.js` and the backup guide.
- Ran the project's own tests at the pinned commit: `mergeprop` (2 of 2), `lightsave` (13 of 13), `savefail` (6 of 6).
- Wrote four Node probes on the project's harness (`tests/syncpage.js`: the app's real `sync.js` against the real
  `Code.gs` on an in-memory sheet). Nothing left the process.
- Wrote three Chromium probes on the local copy with phone emulation (Pixel 5): storage per answer, two tabs, a full
  storage, and offline start with the service worker registered by hand.
- Compared with published work: local-first software, Replicache, Anki's sync, CRDT counters, and the documented
  limits of Apps Script, Sheets, WebKit and Web Storage (section 9).

The harness plays simplified answers (counts, a short history string, a timestamp), not the full learning model, and
the in-memory sheet is faster and more regular than Google's. My probe results are therefore about the protocol's
logic, not about real latencies.

## 4. Findings

### 4.1 The log and its idempotent ids: keep

- An answer's id is made once (`core.js` `answerId`, described at `docs/spec/sync.md:127-132`) and sent unchanged at
  every retry. The sheet logs answers before it writes progress, and skips known ids under the script lock
  (`Code.gs:378-380`, `478-489`). This is the idempotency-key pattern, and it is correctly placed.
- A save whose fate is unknown (no reply, a timeout, a script failure) flags the device (`sync.js:320-324`), which
  then asks for the replay of the whole log instead of trusting a merge. The project's property test shows why: without
  that flag, answers were counted twice in "8 to 11 runs in 40" (`tests/lightsave.test.js:345-347`).
- When a replay is adopted, the device replays its own still-unsent answers on top of the sheet's record
  (`sync.js:486-509`). Replicache describes the same step as rewinding to the server's state and replaying pending
  mutations.
- **My check.** I re-ran the project's chaos test (three devices, refused saves, lost requests, lost replies) with
  device clocks offset by ±5 minutes, then by +3 hours and −2 days, and with a stricter end condition: every device
  must hold the same record for every unit, not only the same total. Result: 0 mismatches in 5 configurations of 60
  runs each, three of them skewed (`probe_skew.js`). Ordinary play converges even under large clock skew.

### 4.2 Five edges where the log itself loses or mis-orders data

**(a) More than 2,000 unsent answers.** The queues keep the last 2,000 (`quiz.js:1355-1358`). In my probe a
signed-in device played 2,100 answers while every request failed, then reconnected: the sheet logged 2,000, and the
device, which had counted 2,100, showed 2,000 after its first sync, because a failed save makes the next sync adopt the
replay and rule D9 drops what the log lacks. With 2,600 played, 600 were lost. The header says "Not saved yet: N
answers waiting" (`app.js:3401`) but never that the queue is full. By my estimate the likelihood is low: 2,000
answers is days of heavy play with no connection at all. A likelier path is a save refused for weeks while the
player keeps playing under a red "Not saved" line (a wrong code, a removed account). Either way the loss is silent
and takes the oldest answers.
*Change:* stop dropping. At the cap, keep every answer and tell the player to connect; 2,000 answers weigh about
0.6 MB (measured: 310 characters per queued answer, section 4.2b).

**(b) A storage write that fails.** `store.set` swallows every exception (`app.js:372-376`). I filled Chromium's
`localStorage` to its measured capacity (5,242,873 characters) after 5 answers, played 6 more, and reloaded. Before
the reload the page counted 11 answers in memory while storage held 6 in the progress and 5 in the queue, and the
screen showed no message. After the reload the app counted 6: five answers were gone from the progress and six from
the queue, so they will never reach the log. On the local copy the app itself uses 2.19 million characters at first
load, almost all of it one key, `reefid-curation-last`, a whole copy of the curation. The live site serves a smaller
file (653,658 bytes), so the live figure should be near 0.65 million characters; I did not measure it in a browser.
The quota is per origin, and the origin `ppericard.github.io` is shared with every other project site of the same
GitHub account (`docs/spec/storage.md:51-52` notes the shared origin for key names).
*Change:* make `store.set` report failure and show the existing "Not saved" state when a progress or queue write
fails; move the curation copy and the photo statistics out of `localStorage` (the service worker's shell cache
already holds the curation file, `sw.js:56`).

**(c) Device clocks order resets against answers.** A reset is stamped with the device's clock (`app.js:4165`); the
replay keeps only rows whose device time is later (`Code.gs:780-783`); the Answers tab has no arrival time. Probe:
device A, five minutes fast, resets progress; device B, with a correct clock, then plays 5 answers. Both devices and
the saved copy show 5. A replay of the log returns 0 of them. Rules versions change often (26 entries across the
subjects in `core/rules.js` since 2026-11-03), so that replay comes within days and the answers disappear from the
progress without a trace. With no skew the same sequence replays all 5.
*Change:* add a `Received` column stamped by the script (new columns go at the end, `docs/spec/sync.md:47-48`), flag
rows whose device time is far from it, and define a reset as "after the last row the sheet had received when the reset
was saved" instead of a wall-clock time.

**(d) Backup and restore.** The sheet has one copy, in the owner's Google account, exported weekly
(`docs/BACKUP.md:3-5`). The guide marks the import as not checked (`docs/BACKUP.md:132-135`) and I found no record of
a restore drill. The protocol has no notion of a restored sheet. Probe: backup taken, 4 more answers saved and
confirmed, sheet restored to the backup, play continues.
- If the other device has not saved since the restore: the 4 confirmed answers are gone from the log and, after the
  next sync, from both devices (8 played, 4 left everywhere).
- If the other device has saved exactly once: the restored sheet's revision is back at the number the first device
  remembers (3 in the probe). Its delta is refused by the checksum, which is the safeguard working, but the load that
  follows still takes the copy for the device's own because the revisions are equal (`sync.js:585`). Both devices end
  at 8 answers while the log holds 5; the next replay would cut them to 5.

A restore is rare. What matters is the size of the window (up to 7 days of every player's answers) and that the
devices, which held those answers, have already thrown them away.
*Change, in order of value:* (i) rehearse one restore into a scratch spreadsheet and write down what happened;
(ii) back up the Answers tab daily, since it is append-only and only new rows need copying; (iii) on a restore, change
the account generation (`_acct`) or a sheet-wide epoch so that every device reloads instead of trusting its revision;
(iv) keep confirmed answers on the device (section 6, option B), which makes every phone a backup of its own log.
Google Sheets' own version history may give a finer restore point; the guide does not mention it and I could not try it.

**(e) The log is keyed by display name.** The first column of `Answers` is the name. A device's anonymous answers are
moved to the account at its first signed-in save by reading and rewriting the whole Name column (`Code.gs:406`,
`3048-3056`); a rename or a merge does the same, and every lookup scans a column (`Code.gs:71-76`). Much careful code
exists only because the name is the key: look-alike names, reserved names such as `__proto__`, case rules, tombstones
and account generations (`docs/spec/sync.md:332-375`).
*Change:* give each account an opaque id at creation and log that id. Renames, merges and claims then touch one row,
and deleting a person's name leaves anonymous rows behind without a rewrite. This is a data format other code follows,
so it is a decision for the owner, not a quick fix.

### 4.3 The second mechanism: merging progress records

The everyday path does not replay the log. It merges counters three ways against a remembered baseline
(`core/merge.js:79`), sends only a delta with a checksum, and skips the load when the device believes it holds the
sheet's copy (`docs/spec/sync.md:391-422`). The saving is real and measured: 2.6 KB up per answer instead of about
81 KB (`docs/spec/sync.md:419-422`). The cost is state. An account record carries `base`, `pending`, `sd`, `srv`,
`rev`, `lg`, `nd`, `nz`, `acct`, `anon`, `fail` and the queue, and `mergeSubject` (`sync.js:622-750`) has to reason
about resets, rules versions, structure stamps and refused saves at once.

Two consequences:

- **Two tabs of one browser are two writers of one record.** No `storage` event is listened to
  (`docs/spec/storage.md:104-105`). Probe, not signed in: tab 1 answers 8, tab 2 (opened earlier) answers 2, tab 1
  answers 2 more. After tab 2's answers the stored progress counted 2 answers, not 10; after a reload it counted 10
  while the queue held 12. The quiz's feedback link opens a new tab on a computer (`docs/spec/sync.md:839-840`), and on
  Android an installed app shares its storage with the browser, so this is reachable. The log keeps every answer, so a
  replay repairs it. Signed in, I read the code only: each tab keeps its own account record in memory
  (`app.js:3425`) and writes it whole, so the tabs behave as two devices while open and the last writer's record is
  what a reload finds.
- **Repairs wait for the next replay.** Each anomaly above that the log can repair stays visible to the player until
  a rules version changes or a save fails. That is acceptable while rules change weekly; it would not be once the
  rules settle.

The project's property test checks answer totals with a simplified `play` (`tests/syncpage.js:134-143`). It has no
case for a full storage, a second tab, a skewed reset, a queue past its cap or a restored sheet. Each of my probes is
a few dozen lines on the existing harness and could join it.

### 4.4 Offline

- **What works.** With the service worker registered, the shell cache held 62 files, and after I cut the network the
  app reloaded, drew questions, scored answers and queued them (30 offline answers stored). The My progress page
  drew, the Genera page drew its text with none of its 66 images, and the leaderboard said "The leaderboard needs a
  connection."
- **What I could not measure.** Photos. The photo host sends no CORS header to `http://localhost`, and the worker
  asks R2 in CORS mode, so on a local copy under the worker R2 photos fail and fall back to iNaturalist originals,
  which the worker does not keep. After 25 online answers the photo cache held 2 entries. On the real site the origin
  is allowed, so this is a limit of my setup, not a defect.
- **From the code.** Photos are cached as they are viewed, up to 2,500 entries of any size. The draw does not know
  what is cached, and only the next few questions are preloaded. Offline, a question whose photo is not cached shows
  "A photo did not load (connection). Another question" once its retries give up, and its answers close then
  (`app.js:731-768`). Until then they are open: my driver, answering 250 ms after each question appeared, had all 30
  photo-less answers scored. A person is slower, but on a slow line the same window exists. The log can say how often
  it happens: such answers have a blank Seconds cell (`docs/spec/sync.md:189-192`).
- **Eviction.** Safari deletes script-written storage, service worker caches included, after seven days of browser use
  without interaction with the site, except for apps added to the home screen (WebKit; MDN). The app asks for
  persistent storage (`sync.js:2224`); what Safari does with that request I could not test. A signed-in player
  recovers from the sheet. A player who never signs in loses the progress and the anonymous id that linked their
  logged answers.

Whether true offline play matters at IMR (boats, dive sites, a weak shared connection) is a question for the people
there. If it does, the cheapest useful step is a "keep the next N questions' photos" preload while online, with the
draw preferring cached photos when `navigator.onLine` is false.

### 4.5 Service limits and throughput

- **One lock, one scan.** Every save and every anonymous send takes the script lock for up to 20 s
  (`Code.gs:146-147`, `318`) and reads the whole Id column to find duplicates (`Code.gs:478-485`). On the in-memory
  sheet one save of one answer took 40 ms with 10,000 rows in the tab, 294 ms with 50,000 and 699 ms with 150,000
  (`probe_replay.js`). Google's API will be slower; the shape is what matters: the cost of each save grows with
  everyone's history, inside a lock everyone shares.
- **One request per answer.** A save goes 3 s after an answer (`sync.js:1031`). The app lengthens the wait only after
  a sync took more than 8 s.
- **Thirty executions for everyone.** The web app runs as the deploying user (`tools/sync/appsscript.json:7`), and
  Apps Script allows 30 simultaneous executions per user. Saves, loads, statistics, the leaderboard and live-game
  polls every 2 s per student (`live.js:18`) all count. A room of 30 students polling is about 15 requests a second
  before anyone answers. I could not see the Timings tab, so I cannot say how close a class comes; the estimate needs
  one measurement in a real session or on a copy.
- **Cells.** Google's help page, fetched today through a summarising tool, reads "Up to 20 million cells or 100MB";
  the project uses 10 million and flags it "to confirm" (`docs/decisions/2026-11-18-infrastructure-health.md:34`). At
  27 columns that is about 370,000 or 740,000 answers. The specification's own sizing example is 7,700 answers
  (`docs/spec/sync.md:266-270`), so cells are years away at IMR's scale. The lock and the 30 executions come first.
- **No second environment.** The script's history has 224 entries between 2026-11-04 and 2026-11-25
  (`tools/sync/HISTORY.md`), each installed on the live sheet within 15 minutes of its merge, with one-shot data
  migrations run on live data. The tests run on an in-memory stub. A copy of the spreadsheet with its own deployment
  would give a place to run a migration, a restore and a load test first.

*Changes:* batch saves by default (every N answers, every minute, and on leaving the app; the queue already makes
this safe); send the leaving save with `keepalive`, which a 2.6 KB body allows (the anonymous send has it,
`sync.js:1502`; the signed-in one does not, `sync.js:762-783`); keep a small index of recent ids instead of scanning
the column; create the staging copy.

### 4.6 Version skew

Rule D4 (the app never gets ahead of the script) is the right rule and is enforced by a test. Its present cost is
visible: 28 distinct `*_SHEET` gates remain in the app and admin code, the oldest at version 141 (about eleven days
old), while the floor that lets a gate be deleted is 131 (`core/rules.js:235`) and the script is at 236. The
project's own rule allows the floor to reach any version merged three days earlier (`docs/spec/sync.md:27-34`). Each
gate is a second code path that the live script has not needed since a quarter of an hour after its deploy. The same
holds for the old key names still written beside the new ones on every save (`docs/spec/storage.md:136-141`). Raising
the floor weekly, by a tool that reads the Deploy log, would delete most of that.

The planned domain move deserves its own design. A new origin starts with empty storage, so every unsent queue, every
anonymous player's progress and every photo cache stays behind unless the old origin hands them over.

### 4.7 A local copy still reads the production script

The specification says a local copy "never signs in, saves or sends" (`docs/spec/sync.md:21-23`). True for writes.
But three reads bypass the guard: the statistics (`sync.js:106`), the leaderboard (`progress.js:576`) and the
achievement counts (`progress.js:1267`). Every page load of every local copy, test or agent run that has not mapped
the hosts therefore calls the live script three times and uses its shared executions. Routing these through the same guard
as `sheetFetch` (`app.js:3419-3423`) would make the isolation complete and match what reviewers and agents are told.

### 4.8 The admin's Publish: keep

The curation draft lives in IndexedDB, is merged key by key onto the latest published file, and is written with the
file's `sha` as a compare-and-swap, with one retry and a list of the choices it overrode
(`admin.js:8700-8745`, `core/merge.js:29-46`). That is a textbook optimistic-concurrency design and needs no change.

## 5. Comparison with published work

| Question | ReefID | Reference |
|---|---|---|
| Exactly-once delivery | Client-made id per answer, deduplicated under a lock | Same as Replicache's mutation ids and `lastMutationID` |
| Conflict handling | Server replay is authoritative; pending answers replayed on top | Replicache's rebase |
| Same item changed on two devices | Counters add, model fields from the device that answered | Anki keeps the card "in the state it was when it was most recently answered" and merges review history |
| Unmergeable divergence | No user-facing choice; the log decides | Anki forces a one-way sync and asks the user to pick a side |
| Counter merge | `remote + local − base`, per unit | A state-based PN-counter with one entry per device reaches the same sums without a remembered base (Shapiro et al.) |
| Offline | Opportunistic; the sheet is the primary copy | Local-first: the device's copy is primary and "the network is optional" (Kleppmann et al.) |

ReefID is closer to good practice than its unusual store suggests. It differs from the local-first model in one
respect that explains findings (a), (b) and (d): the device treats its own record of confirmed answers as disposable.

## 6. Alternatives

**A. Keep the design and close the edges.** Items (a) to (d), 4.5's batching and `keepalive`, 4.7's guard, the floor
tool and the staging copy. None changes an existing data format; the `Received` column is added at the end, as the
project's rule for the tab requires. This is what I would do first whatever comes next.

**B. Make the device log-first.** Keep every answer on the device in an IndexedDB journal, confirmed or not. Progress
becomes a local replay of that journal with `core.js`, which the sheet already runs. Sync becomes: send the answers
the sheet lacks, fetch the answers this device lacks since a cursor, replay. The union of two sets of uniquely
identified answers needs no baseline, no delta checksum and no revision bookkeeping, and two tabs share one journal
through IndexedDB transactions. A rules change is a local replay. A restored sheet is refilled by the devices.
Feasibility: the sheet-side replay of 2,900 answers, with its fixed overhead, took 0.34 s in Node here; a phone might
be several times slower, which is still acceptable at start-up. Costs and unknowns: a new device must download the
player's log (a few hundred kilobytes for thousands of answers in the lean format the admin already uses); the log is
not yet complete enough, since the replay keeps some facts from the device that no row records
(`docs/rules/sheet.md:107-109`), so cards, resets and settings would need to become rows or stay a small
last-writer-wins record; and it is a migration with a period where both protocols run. I would prototype it on the
existing harness before deciding.

**C. Change the store behind the same seam.** The live game already isolates its transport in one module "where a
WebSocket service would go" (`docs/spec/sync.md:945-946`); `sheetCall` is almost the same seam for sync. A small
database with a unique index on the answer id and per-player writes (the project already uses Cloudflare for photos;
Cloudflare's D1 offers point-in-time recovery of 7 days free and 30 days paid) removes the global lock, the column scan, the
30-execution ceiling and the weekly backup window. What it takes away is real: the owner and the agents read the
sheet directly today. A nightly export to a read-only sheet would keep that habit. I would not do this for IMR alone.

**For the two product directions.** Another organisation can get its own spreadsheet and script: one sheet per
instance is natural sharding and leaves each organisation owning its data, at the price of one `SYNC_URL` per
instance. An open edition for independent learners is the opposite case: thousands of people behind one owner's 30
executions. There, option B with optional sign-in, plus anonymous answers sent in batches at the end of a session
rather than one request per answer, fits better than scaling the sheet.

## 7. What needs checking with people or real data

- How often do players at IMR have no connection at all, and for how long? The Events tab's `save failed` and
  `save recovered` rows give durations without asking anyone.
- How many logged answers have a blank Seconds cell (answered before any photo loaded), by connection quality?
- Does one account alternate between devices within minutes? The Device column can say. If not, batching saves costs
  nothing a player would notice.
- Lock waits and `lock` errors during a live game with a full room: the Timings tab during one real session.
- Do Research Assistants use iPhones in Safari without installing the app? That decides how much the seven-day
  eviction matters. It needs a look at devices, or the Browser column of Events.
- What do players believe "Not saved yet" means, and do they keep playing? An observation, not a log query.

## 8. Limits and uncertainties

- I saw no real data and no real latency. Every throughput statement is from code, documented quotas or the in-memory
  sheet.
- The in-memory sheet stub may differ from Google Sheets in type coercion and timing; the restore probe imitates a
  restore by putting tabs back, which is not Google's import.
- The storage probes ran in Chromium only. Safari's quota accounting and eviction were not tested.
- The offline photo experience was not reproduced (section 4.4).
- The Sheets cell limit was read through a summarising fetch tool and contradicts the project's figure; someone should
  read the page directly.
- The clock-skew reset needs a wrong clock on the resetting device. I do not know how common that is on the phones in
  use.

## 9. Sources

External:

- Kleppmann, Wiggins, van Hardenberg, McGranaghan, "Local-first software: you own your data, in spite of the cloud",
  Ink & Switch, 2019. <https://www.inkandswitch.com/essay/local-first/>
- Replicache, "How Replicache Works". <https://doc.replicache.dev/concepts/how-it-works>
- Anki Manual, "Syncing with AnkiWeb". <https://docs.ankiweb.net/syncing.html>
- Shapiro, Preguiça, Baquero, Zawirski, "A comprehensive study of Convergent and Commutative Replicated Data Types",
  INRIA RR-7506, 2011. <https://inria.hal.science/inria-00555588> (cited from prior knowledge, not re-read today)
- Google, "Quotas for Google Services" (Apps Script): 30 simultaneous executions per user, 6 minutes per execution,
  90 minutes of triggers and 20,000 URL fetches a day on a consumer account.
  <https://developers.google.com/apps-script/guides/services/quotas>
- Google Drive Help, "Files you can store in Google Drive". <https://support.google.com/drive/answer/37603>
- WebKit, "Full Third-Party Cookie Blocking and More", 2020 (the seven-day cap on script-writable storage).
  <https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/>
- MDN, "Storage quotas and eviction criteria" (5 MiB of local storage per origin; Safari's seven days).
  <https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria>
- MDN, "RequestInit: keepalive" (64 KiB body limit). <https://developer.mozilla.org/en-US/docs/Web/API/RequestInit>
- MDN, "Background Synchronization API" (limited availability, so the app's retry on return is the right choice).
  <https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API>
- Cloudflare, "D1 limits". <https://developers.cloudflare.com/d1/platform/limits/>

Project evidence is cited inline as `path:line`. My probes and their raw output are in the scratch folder
`/tmp/claude-0/-home-user-coral-id-imr/2051dcd0-6436-56fa-ab62-79a52c20cbd3/scratchpad/work/05/`:

| File | What it shows |
|---|---|
| `probe_skew.js` | The project's chaos test with clock offsets and a per-unit end condition: 0 mismatches in 300 runs |
| `probe_edges.js` | Reset with a fast clock; more than 2,000 answers offline; a sheet restored from a backup |
| `probe_replay.js` | Replay time for one log; one save's cost as the Answers tab grows |
| `browser_storage.js` | 310 characters per queued answer; two tabs overwriting each other's progress |
| `browser_offline.js` | Full storage; offline start under the service worker |
| `serve.js` | The static server used for the worker run: it answers the deploy-built `curation-play.json`, missing from the checkout, with `curation.json` |
| `e4-offline-quiz.png` | Screenshot, offline: a "New genus" card for Duncanopsammia with an empty pale rectangle where its photo should be, the text and "Got it" button intact |
| `e3-full.png` | Screenshot, storage full: a quiz question whose photo frame is still black, four enabled answer buttons, an "Achievement unlocked" toast, and no storage warning anywhere |
