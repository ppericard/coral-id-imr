# Comparison 05: distributed state and offline synchronisation

- **Perspective:** 05, distributed state and offline synchronisation. Mandate given to both reviewers: "Evaluate
  ReefID's handling of state across devices, services and periods of disconnection."
- **Linear issue:** REE-325.
- **Reports:** B3V, <https://docs.google.com/document/d/1HaWWy5t1WDoSop_v7gnnchGkiFAaTVNNrwrEy9SVUSc/edit>;
  X4P, <https://docs.google.com/document/d/1jM72w5ALLS79azk9uQTs1WdFYBTdhEvQIjanc2H_pCo/edit> (read from its local
  Markdown copy).
- **Commit:** `7cbd5460db89b42e5d711f56ca8b098a4241440c` (checkout at `/home/user/reefid-review-7cbd546`).
- **Date:** 2026-11-26.
- **Not read or not checked:** I re-ran none of either report's probes; their measured numbers (X4P's 300 chaos runs,
  stub save timings and Chromium storage figures; B3V's 70,507-byte batch) are taken as reported. I checked the code
  behind every disagreement and every single-report finding I rely on below, by reading it at the pinned commit. I
  saw no real sheet, Events or Timings tab, and no device. Linear was searched read-only for existing issues.

## 1. What reading both together teaches

The two reports reach the same diagnosis by different routes. Both say the core (an append-only answer log as the
reference, rule D9, with an id made once per answer and deduplicated under the script lock) is sound and should be
kept. Both say the losses happen **on the device before the log**, where no server-side merge can help. Both
reproduced the same three client failures: the 2,000-answer cap, silently swallowed storage writes, and two tabs
overwriting one record. Both recommend an IndexedDB journal for answers, an untested restore that needs a drill, a
reset ordered by device clocks that needs another definition, and keeping Google Sheets for IMR while measuring before
any backend move.

The reports differ in emphasis. X4P ran end-to-end probes on the project's harness and in Chromium, and so
reproduced more edges (the clock-skew reset, a sheet restore), measured costs, and looked at services (lock,
executions, staging, version gates). B3V worked at function level. It traced a learner's attempt through transport,
export, sign-in and backup, and found transport and recovery gaps X4P did not see. Read together, they give a fuller
map of where an answer can be lost than either alone.

## 2. Agreements, and how much evidence they carry

| Finding | X4P | B3V | Weight |
|---|---|---|---|
| Queue capped at 2,000, oldest dropped silently | Reproduced end to end: 2,100 played offline, 2,000 logged, progress cut to 2,000 at next replay (§4.2a) | Reproduced at function level: queue held ids 2 to 2,001 | Two independent reproductions of one code fact (`quiz.js:1355-1358`, confirmed). **Established.** |
| A failed storage write is swallowed | Real Chromium quota: 11 answers counted, 6 survived reload, no message (§4.2b) | Injected throwing adapter: 1 answer in memory, 0 stored | Different methods, same code (`app.js:372-376`, `sync.js` `keptPush`, confirmed). **Established** as a mechanism; how often quotas fill is open. |
| Two tabs overwrite each other | Chromium, signed out: progress overwritten, queue intact (12 answers), repaired by replay (§4.3) | Signed in, two JS contexts: stored account held only tab B's queued attempt | **Complementary, not duplicate.** The signed-out queue survives; the signed-in queue lives inside the whole `reefid-account` object, so answers, not just progress, can be lost if both tabs end before sending. |
| Reset ordered by device clocks | Reproduced: a reset device 5 min fast makes another device's 5 later answers vanish at replay (§4.2c) | Reasoned from code (`Code.gs:779-789`, `core/replay.js`) | One reproduction plus a consistent reading. **Established mechanism**, incidence unknown (both say so). |
| Restore never rehearsed | Probe of a restore on the stub; up to 7 days at risk (§4.2d) | Code reading of exporter and restore guide (§6) | Same source document (`docs/BACKUP.md:132-135` "Not checked yet"). One piece of evidence, read twice. |
| Lock plus full Id-column scan per save | Stub timings 40 ms → 699 ms from 10k to 150k rows (§4.5) | Code reading; "no measured saturation point" (§3) | Same code; X4P's timings are on an in-memory stub, not Google. **Plausible** growth cost; real ceiling open. |

## 3. Disagreements with concrete consequences

### 3.1 How to redefine a reset

X4P proposes a script-stamped `Received` column and defining a reset as "after the last row the sheet had received
when the reset was saved". B3V says arrival order "would introduce the opposite error for late uploads" and proposes
that each attempt carry the reset generation its device last saw.

I checked the current rule: `rplMine_` keeps rows whose device `Time` is later than the reset time
(`Code.gs:779-783`), and the `LOG` header has no arrival column (`Code.gs:47`). Working through the cases:

- An answer played **before** the reset on an offline phone and uploaded **after** it: arrival order keeps it
  (wrongly); device time drops it (rightly, if the clock is right); a generation drops it.
- An answer played **after** the reset by a device with a wrong clock (X4P's probe): device time drops it (wrongly);
  arrival order and a generation both keep it, provided the device had already loaded the reset.
- An answer played after the reset by a device that had **not yet** seen it: device time keeps it; a generation
  marks it as from the old generation. Which is right depends on what the learner meant, as B3V notes.

A generation is the only rule that is right in the first two cases. Arrival order trades one silent error for
another, and late uploads after offline play are exactly the case IMR expects. The `Received` column is still worth
adding, but **as a diagnostic**: it measures clock skew and upload delay, and it would help reconcile a restore.
Recommendation: generation for meaning, `Received` for observation. Changing what a reset removes changes how players'
records are scored, so it needs Pierre's decision (a data format other code follows). The third case should be shown to
trainers before choosing.

### 3.2 `keepalive` and request size

X4P recommends sending the signed-in leaving save with `keepalive`, "which a 2.6 KB body allows" (§4.5). B3V shows
that the anonymous sender, which already uses `keepalive`, takes 100 answers per batch and can exceed the 64 KiB
`keepalive` body limit (70,507 bytes in a synthetic upper case with long typed guesses). Once refused, the same
too-large head of the queue is retried every time (§2).

I confirmed both sides in code. `sendAnon` slices `q.slice(0, 100)` and always sets `keepalive: true`
(`sync.js:1481-1502`). The signed-in save sends **the whole queue** (`answers: log.map(...)`, `sync.js:881`, `895`),
gzipped above 1 KB (`lightBody`, `sync.js:298-301`), without `keepalive`. So X4P's 2.6 KB holds for a save after one
answer, not after an offline spell. Adding `keepalive` as proposed would fail exactly when the queue is long. X4P's other
recommendation, batching saves, would make bodies larger still. The two reports point to one rule: **byte-bound every
request**, use `keepalive` only for a bounded departure batch, and step the batch down after a size failure. This fix is
small and independent of any storage migration. It is reproducible from code alone. Its frequency at IMR is open:
it needs long typed answers, and anonymous players.

### 3.3 Release confirmed answers, or keep them on the device?

B3V's journal releases an attempt once the server confirms its id. X4P's option B keeps every answer on the device
and replays progress locally, so every phone becomes a backup of its own log and can refill a restored sheet. This
choice decides how much a restore loses (X4P §4.2d: devices "have already thrown them away") and whether the
progress export can carry raw attempts (B3V §6). It also changes what the device stores and downloads (X4P: a few
hundred kB per player).

Neither report settles it, and it need not be settled first. Both agree on the first step, a transactional
IndexedDB journal keyed by answer id. Keeping confirmed entries in it is a retention setting on the same store. My
suggestion (a guess): ship the journal with pending-only semantics. Decide retention after the restore drill shows
the real loss window. A daily backup of the Answers tab (X4P) may make device retention unnecessary at IMR. The
project already reached the same primitive: REE-239 names IndexedDB transactions as a candidate after localStorage
proved to have no atomic cross-tab operation.

### 3.4 What "offline" should mean

X4P proposes a light step: preload the next N questions' photos while online, and have the draw prefer cached
photos when offline. B3V proposes a verified, versioned offline pack prepared for a field course. Both say this is a
product question for the people at IMR. This difference is one of scope, not fact. The cheap step comes first. The
pack becomes worth building only if trainers say sessions really happen with no connection.

## 4. Discoveries present in only one report

**X4P only, checked:**

- **Local copies still read the production script** (§4.7). Confirmed: `loadStats` (`sync.js:106`), the leaderboard
  (`progress.js:576`) and achievement counts (`progress.js:1267`) call `fetch(SYNC_URL…)` directly, not through
  `sheetFetch` (`app.js:3419-3423`). `loadStats` deliberately omits the device id when `LOCAL`, so the read was
  partly intended. But rule D1 says "the app sends nothing to the sheet from a local copy", and X4P's own first runs
  leaked six reads despite knowing the rule. These reads log nothing, but they spend the shared executions and
  contradict the stated contract. Small fix, **established**.
- **A restore can give a device a revision equal to the one it remembers**, so it trusts the restored copy
  (`sync.js:585`, `mine = j.rev === SYNC.srv`, confirmed). The proposed sheet-wide epoch would close it.
- **The log is keyed by display name.** Claims, renames and merges rewrite a column. Overlaps REE-256 (one id scheme).
  It is a format change and needs Pierre.
- **Photo-less answers are scored offline** until retries give up (§4.4). The blank Seconds cell makes this
  measurable from the log.
- **Version-gate floor at 131 against script 236**, and **no staging copy**. X4P's "about ten script versions a day"
  matches REE-234: the script hit Apps Script's 200-version limit on 2026-11-22 and stopped updating until Pierre freed
  versions. Staging is REE-81, parked by Pierre until "the infrastructure no longer holds".
- **localStorage budget**: a whole curation copy in `reefid-curation-last`, on an origin shared with the owner's other
  Pages sites. Safari's seven-day eviction hits players who never sign in hardest.
- **Planned domain move** leaves every queue and anonymous record behind (REE-110).

**B3V only, checked:**

- **The progress export omits unsent answers.** Confirmed: `travelData` exports only `KEYS.SYNC` (`reefid-sync-…`)
  keys (`core/keys.js:99-107`); queues live in `reefid-account`, `reefid-log0` and `reefid-anonq`. A player who
  exports before changing phones keeps visible progress and loses unsent attempts. **Established.**
- **Sign-in drops the anonymous keys before writing the account** (`sync.js:1845-1852`, confirmed order; the write
  is a swallowing `store.set`). The drop frees space, so failure is unlikely. Worth folding into the journal migration,
  not a separate fix.
- **Backup consistency and long cells.** The exporter reads tabs one after another without the save lock
  (`Code.gs:4418-4425`, confirmed). `Progress data` stores 45,000-character chunks (`Code.gs:110-113`), but
  `BACKUP.md`'s 32,767-character caveat names only the rebuildable `Stats` and `Replayed` tabs. If Google's import
  truncates long cells, progress fields the log cannot rebuild (X4P notes some exist) would be damaged. **Open**
  until the drill.
- **Sea-slug files sit outside the shell list.** Confirmed, and more precise than B3V: they are unversioned by design
  (`app.js:3001-3003`). The worker's revalidate branch caches them after one online visit, but every shell version
  change deletes that cache (`sw.js:2`). With frequent deploys, an offline sea-slug session is often impossible. This is
  a minor issue, since the subject is in beta.
- **Shared organisational phones**: the next person to sign in absorbs the previous anonymous answers. Incidence is
  unknown.

## 5. Choices defended well (keep)

- Client-made answer ids, deduplicated under the lock, with a fate-unknown flag that forces a replay. X4P shows the
  project's own test motivating it (double counts in 8 to 11 of 40 runs without it).
- The log as reference and the shared scoring engine on both sides (B3V). This is what makes most anomalies heal at the
  next replay.
- The admin's Publish as compare-and-swap on the file's `sha` (X4P §4.8).
- Sheets for IMR now: both reports advise against migrating for IMR alone. Both reports' conditional ingestion moves sit
  under REE-283/REE-81.
- The quiet saving indicator and retry states (B3V). Add the pending count and the oldest pending time to them.

## 6. IMR versus other organisations and an open edition

For IMR, everything in section 2 and the transport, export and local-read fixes apply now. The service limits (30
simultaneous executions shared by everyone, one lock, column scans) are plausible ceilings for a classroom live game.
They are not shown to bind IMR: no one saw the Timings tab. For another organisation, X4P's "one sheet and script per
instance" is natural isolation; B3V asks for explicit organisation membership if ingestion moves. For an open
edition, both reports agree the single-owner sheet does not fit. X4P's local-replay option B, with batched anonymous
uploads, is the more concrete design, but it is unprototyped.

## 7. To check with people or real data

- How long IMR players stay fully offline (Events `save failed`/`save recovered` durations).
- How often answers are scored with no photo (blank Seconds), and whether trainers want true offline sessions.
- Whether RAs use iPhone Safari without installing the app (eviction), and whether phones are shared.
- Lock waits during one real live game with a full room.
- What players think "Not saved yet" means, and whether they keep playing under it. This needs observation, not a
  log query.
- Whether a learner who resets on one device means to discard answers made meanwhile on another (section 3.1, case
  three).

## For the synthesis

1. **Make an answer durable on the device before it can be lost.** Stop silent drops at the 2,000 cap and on failed
   writes. Show a "not recorded" state, then move queues to an IndexedDB journal keyed by answer id. Both reports
   reproduced this independently. *Established; holds everywhere.* Related: REE-239.
2. **Byte-bound every sync request.** Use `keepalive` only for a bounded departure batch. The anonymous 100-answer
   `keepalive` batch can exceed 64 KiB, and the signed-in save sends the whole queue. *Established in code; frequency
   at IMR open.* No existing issue found.
3. **Rehearse a restore**, back up the Answers tab daily, and add a sheet epoch so devices reload after a restore.
   Include 45,000-character chunks and an answer accepted during export in the drill. Decide device retention of
   confirmed answers after the drill. *Mechanisms established, loss size open; holds everywhere.* Related: REE-81.
4. **Redefine reset by generation, not by arrival.** Add a `Received` column as a diagnostic. This changes scoring
   semantics, so it needs Pierre and a trainer check. *Mechanism established, incidence open; holds everywhere.*
5. **Close small contract gaps:** route local-copy reads through `sheetFetch` (rule D1), include pending attempts
   in the export, and treat script churn and missing staging as a real risk. *Established; IMR now, wider with
   scale.* Related: REE-234, REE-81,
   REE-110, REE-256.
