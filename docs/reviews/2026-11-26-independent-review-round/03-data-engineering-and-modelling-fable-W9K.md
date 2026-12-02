# ReefID review: data engineering and modelling

| | |
|---|---|
| **Perspective** | 03, data engineering and modelling: how ReefID represents and manages data |
| **Pinned commit** | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (local checkout, served on `localhost:8103`) |
| **Live site observed** | Static files only, fetched without running the app, on 2026-11-26: `Last-Modified: Thu, 26 Nov 2026 10:23:19 GMT`, `data.json?v=7599d9cfe2`, `core.js?v=00628a7b89`. This matches the pinned commit's time (18:22 +0800). |
| **Date** | 2026-11-26 |
| **Author** | One reviewer (Claude, model `claude-fable-5-2`), no helper agents |
| **Not observed** | The real Google Sheet (row counts, cell use, the Timings tab, the real `Stats` and `Replayed` tabs), the real administration, real players' devices, the Linear workspace, the Drive folder, `docs/reviews/`. Git history beyond 50 commits was not in the checkout; I read three commit counts from the GitHub API instead. |

**One disclosure first.** The local copy, as the README says (`README.md:48`), reads the live photo statistics. My first
two page loads therefore sent six read-only `GET` requests from the app to the live sheet script (`?stats=1`, `?board`,
`?achs`, twice). I had tried the host mapping that rule D1 recommends, but it has no effect behind this sandbox's HTTPS
proxy. From the third run on I aborted every request to `script.google.com` and `script.googleusercontent.com` in the
browser. Nothing was signed in, saved or sent as an answer. I cannot tell whether those reads added rows to the script's
own `Timings` tab.

## 1. Summary

ReefID's data design has one very good idea at its centre and one weak foundation under it.

The good idea is that **the answer log is the system of record and progress is a derived value**. Each answer is an
immutable event with its own id. One scoring function runs on the device, in the sheet script and in the tools. A change
to a progress rule appends a rules version and every player's state is recomputed from the log. This is event sourcing
done with care, and it is rare in learning apps of this size. The content side is also strong on provenance: every
photo in play carries an author, a licence and a source observation, and every fish species carries a WoRMS and an
iNaturalist identifier.

The weak foundation is the **physical layer and the naming layer**. The transactional store is a Google Sheet with
positional columns behind a 12,703-line Apps Script. Entities are identified three different ways across the three
subjects. Photo ids encode a genus, a view or the word "cand", all of which change. Players are keyed by their name.
Field names are one to three letters and the same letter means different things in different files. There is no
machine-readable schema. Human decisions, machine logs and working state share one 2.8 MB file.

None of this is failing today, because the data is small: about a dozen active players and a few thousand answers
(section 3). The risk is the direction of travel. A second organisation, an open edition for independent learners and
more subjects are all on the roadmap (`docs/ROADMAP.md:190-196`), and each of them multiplies exactly the dimensions
where the current design is weakest: number of tenants, number of rows, number of identifiers.

My main recommendation is to **keep the log-first model and replace what it stands on, in stages, starting with
identifiers and a written schema while the log is still small**. I would not migrate the store now. I would make the
exit cheap now and name the triggers for it. Details are in section 7.

## 2. Method

- Read the data documentation and specifications: `docs/DATA.md`, `docs/ARCHITECTURE.md`, `docs/spec/data.md`,
  `docs/spec/sync.md`, `docs/spec/storage.md`, `docs/spec/subjects.md`, `docs/rules/sheet.md`, `docs/BACKUP.md`,
  `docs/SECURITY.md`, `docs/PAGES.md`, parts of `docs/LEARNING.md`, `docs/ROADMAP.md`, `docs/ANSWERS.md`.
- Read the code that carries the data: `tools/sync/Code.gs` (logging, replay inputs, deletion, backup, infra),
  `core/subjects.js`, `core/rules.js`, `app.js` (storage wrapper), `sync.js`, `quiz.js`, `tools/curplay.py`.
- Profiled every served content file with my own read-only scripts (record counts, key frequencies, referential
  integrity, licence coverage, identifier forms, sizes raw and gzipped).
- Played 60 quiz answers as an anonymous player on the local copy in a phone viewport (Playwright, Pixel 5 profile) and
  dumped `localStorage` before and after. Opened the fish subject and recorded what it downloads.
- Opened the administration on made-up data (`admin.html?demo`): Players, Alerts, Analyses, a player's journey.
- Measured compressed transfer sizes of the static data files on the live site with `curl` (no script execution).
- Compared with external references: Google's published limits, event-sourcing practice, Anki's review log, Duolingo's
  released learning traces, xAPI, Darwin Core, WebKit's storage policy, the local-first literature, Cloudflare's R2 and
  D1 documentation.

Scripts, outputs and screenshots are in the scratch folder `work/03/` of this review round.

## 3. What the data system is

Four stores hold everything.

| Store | Holds | Size I measured or the project reports |
|---|---|---|
| JSON files in git, served by GitHub Pages | Content (taxa, texts, sources), photo records, the owner's curation, machine suggestions | 27 data files, 35.4 MB raw. Players' files: `data.json` 0.76 MB, `fish.json` 1.15 MB, `fish-game.json` 6.0 MB, `seaslug-game.json` 1.9 MB, `curation.json` 2.8 MB |
| Google Sheet behind an Apps Script | Accounts, the answer log, saved progress, replays, pooled statistics, reports, events, groups, audit | About 20 tabs (`docs/spec/sync.md:50-67`). The answer log has 27 columns (`tools/sync/Code.gs:47`). Real row count not visible to me |
| Cloudflare R2 | Photo files, four sizes each | 7.5 GB on 2026-11-24 (`tools/infra.json`) |
| The device (`localStorage`, Cache Storage) | Progress, settings, unsent answers, cached curation and statistics | Section 5.6 |

**Content volume** (pinned commit, my counts):

| Subject | Taxa | Photo records in play | Candidate records waiting |
|---|---|---|---|
| Corals | 39 slate genera, 27 extra genera | 269 in `views`, 118 lecture photos, and the candidates the curation names (1,362 records in `data.json` `cand`; 1,414 `add` entries in `curation.json`) | 1,213 in `data/cand.json` |
| Fish | 64 teaching entries, 67 families, 239 genera, 670 species, 1,083 reference taxa | 25,287 | `data/fish-cand.json`, 10.8 MB |
| Sea slugs | 33 families, 78 genera, 206 species | 5,088 | `data/seaslug-cand.json`, 2.4 MB |

**Behavioural volume** is small. The project's own studies report 4,593 scored answers from 12 players with 20 or more
answers between 2026-11-06 and 2026-11-20 (`docs/LEARNING.md:343-346`) and 3,513 fish answers from 9 players
(`docs/LEARNING.md:824`). That is roughly 300 to 400 answers a day.

**Age and rate of change.** The GitHub API reports the repository as created on 2026-10-31, 116 MB in size, with 1,927
commits reaching the pinned commit. `tools/sync/HISTORY.md` holds 224 sheet-script versions between v6 (2026-11-04) and
v236 (2026-11-25). `core/rules.js` holds 26 rules-version entries. The code still carries 28 distinct version gates
(`*_SHEET` constants). This is a four-week-old system evolving at about ten backend versions a day. Every judgement
below should be read with that in mind: there has been no time for anything to prove itself over months.

## 4. What is strong

### 4.1 The answer log as the source of truth

Rule D9 states it plainly: "The answer log is the reference for progress: trust it rather than the device"
(`docs/rules/sheet.md:171-177`). The supporting pieces are all present and consistent:

- **Idempotent ingestion.** Each answer gets an attempt id on the device, 16 characters from the time and the device's
  crypto (`core/rules.js:274`). The script skips an id it already holds (`tools/sync/Code.gs:478-490`). A retried send
  cannot double-count. Rule D9 exists because an earlier design did double-count.
- **One scorer.** `core.js` is built from `core/*.js` and embedded verbatim in the script (`docs/spec/sync.md:510-514`),
  with a CI check that the copies agree. The device and the server cannot drift apart in how they score.
- **Rules versions.** A change to anything that moves progress appends an entry and triggers a replay of every player's
  log (`docs/rules/sheet.md:105-124`). Leaderboards follow without a manual step (rule D8).
- **Recorded inputs.** Each answer row stores the scoring record: the photo difficulty, memory term and offsets the
  game actually used (`docs/LEARNING.md:193-216`). This is the standard answer to the hardest problem of event
  sourcing. Fowler's description of the pattern warns that a replay must see external values as they were at the time,
  and recommends remembering them ([Fowler, Event Sourcing](https://martinfowler.com/eaaDev/EventSourcing.html)).
  ReefID does this.
- **Rich events.** A row keeps the choices offered, the expected probability, the ability, response time, whether a
  photo was enlarged, the raw typed text and the rejected tries. Compare Anki's review log, which keeps nine integers
  per review ([AnkiDroid database structure](https://github.com/ankidroid/Anki-Android/wiki/Database-Structure)), or
  Duolingo's released traces, which are session aggregates with twelve columns
  ([halflife-regression](https://github.com/duolingo/halflife-regression)). ReefID's log supports confusion analysis,
  item calibration and format effects, which those cannot.

I verified the device side of this by playing: 60 answers produced 60 queue entries of about 307 characters each, with
`id`, ISO time, unit shown, unit answered, photos, choices, `e`, `th`, `sc`, subject, rank and content version.

### 4.2 Provenance and rights on every record

Of the coral photos in `views` and `cand`, 100% carry a licence, an author, a source observation, a species and a
locality tag (1,631 of 1,631). All 25,287 fish game photos and all 5,088 sea-slug photos carry `lic`, `a`, `o` and `sp`.
Licences are limited to CC0, CC BY and CC BY-NC. Facts carry their source next to them (`msrc`, `lsrc`, `apsrc`, `src`
with title and URL), often with a retrieval date (`seaslug.json` `ensrc`). The exception is declared: the 118 lecture
photos have no licence field, and 32 have no author, which matches what the README says about their rights.

### 4.3 A real taxonomic backbone for fish and sea slugs

All 670 fish species have a WoRMS AphiaID (`ref`) and an iNaturalist taxon id, as do 205 of the 206 sea-slug species
(the last is an undescribed one). The fish file's embedded reference tree has 1,083 nodes from class to species, and I
found no species pointing outside it and no node with a missing parent.
`tools/taxonomy.json` keeps, per genus, the WoRMS status and modification date and a table of old names with what they
became. WoRMS presents the AphiaID as the stable part of its persistent identifier
([WoRMS web service](https://www.marinespecies.org/aphia.php?p=webservice)), so this is the right anchor.

### 4.4 Clear ownership of each file

`docs/DATA.md` names one writer for each file. The owner's choices are in `curation.json`, written only by the admin's
Publish with a three-way merge. Machine output is in suggestion files. The precedence is stated in one line
(`docs/spec/data.md:179`). Built files are checked byte for byte against their sources and the instance layer in CI
(`docs/spec/data.md:483-487`). This discipline is what keeps a system changing this fast from corrupting itself.

### 4.5 Privacy mechanics better than the size of the project would suggest

Anonymous ids come from a secret salt held outside the sheet (`tools/sync/Code.gs:1025-1032`). The public statistics
endpoint serves pooled numbers only (`docs/spec/sync.md:225-226`). Deletion has defined semantics for every tab (rule
D7), including self-service deletion. The app asks for persistent storage (`sync.js:2224`). The project watches its own
platform limits (`docs/PAGES.md:231-237`).

## 5. Limitations and risks

Ordered by how much they would cost to fix later rather than now.

### 5.1 Identity: three schemes, and ids that carry facts

**Taxa.** Corals are keyed by genus name in the content, in the log and in each player's progress record. `data.json`
carries no taxon identifier for them at all, although `tools/taxonomy.json` holds one. Fish use `t01` teaching ids in
the files, `f:Damselfishes`, `g:Chromis` and `s091` in the log, with a rename table and split rules in code to map old
log rows (`core/subjects.js:8-62`). Sea slugs use `s119434`, which is the iNaturalist taxon id with a prefix, and one
`x:goniobranchus-sp5`. iNaturalist deactivates taxon ids when a taxon is swapped or merged
([How taxon changes work](https://www.inaturalist.org/pages/how+taxon+changes+work)), so the sea-slug primary key is
tied to an identifier another organisation can retire.

Names as keys are fragile in this domain in particular. `tools/taxonomy.json` already lists 24 superseded coral genus
names. The day a slate genus is renamed or split, the coral log, every progress record and every pair key (`"A|B"`)
needs rewriting, as the fish already needed once.

**Photos.** Ids are file stems such as `acropora-cand-269472875` and `pocillopora-medium-306893648`. They embed the
genus, and a view or the word "cand". I measured the drift: 1,360 of the 1,414 coral photos the curation has put in
play still say `cand`, and 29 of the 269 photos listed in `data.json` `views` sit under a different view than their
stem names. The stable part, the provider's photo number, is already inside the stem. The observation field `o` is a
full URL for corals and sea slugs and a bare number for fish. `src` is a URL in one file and a file extension (`jpg`) in
another.

**Players.** The player's name is the key in every tab. A rename or a merge rewrites a whole column of the answer log
(`tools/sync/Code.gs:3047-3048`). Deleting an account with its answers deletes rows one call at a time (5.2).

The owner has already asked for one id scheme for every subject, with data rewritten if needed
(`docs/ANSWERS.md:2004-2006`), and has said that short ids are bad practice (`docs/ANSWERS.md:2368-2371`). STATUS lists
the design as decided work. My evidence supports doing it first, because the cost grows with every logged answer and
every new consumer of the ids.

### 5.2 A spreadsheet as the transactional store

The sheet works, and the engineering around it is careful. The cost is in what had to be built to make a spreadsheet
behave like a database:

- **No indexes.** Every save that carries answers reads the whole Id column of the answer log to find duplicates,
  under the global script lock (`tools/sync/Code.gs:478-485`, `docs/spec/sync.md:127-131`). Holds and replays read the whole tab, all 27 columns
  (`tools/sync/Code.gs:622-628`, `640-646`). Finding a player is a linear scan of names (`tools/sync/Code.gs:71-75`).
- **One global lock.** A request that cannot get the lock within 10 seconds answers `lock`
  (`docs/spec/sync.md:209-212`).
- **Positional columns.** "Never move or change a column" (`docs/spec/sync.md:47-48`). Readers take columns by index.
- **Blobs chunked across cells.** Progress, replays and statistics are JSON split into 45,000-character cells.
- **Hand-built incremental aggregation.** The pooled statistics need a cursor, a settle lag, pending rows, a snapshot
  format version and eight rebuild conditions (`docs/spec/sync.md:709-722`).
- **Row-by-row deletion.** `dropRows_` calls `deleteRow` once per matching row
  (`tools/sync/Code.gs:3038-3046`), and self-service deletion uses it on the answer log while holding the lock
  (`tools/sync/Code.gs:3384-3391`). Google's own guidance is to read and write in batches because alternating single
  calls is slow ([Apps Script best practices](https://developers.google.com/apps-script/guides/support/best-practices)).
  A player with a few thousand answers may not be deletable inside the 6-minute execution limit
  ([Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas)), and everyone else's saves
  wait meanwhile. This is my inference from the code; the test stub is an in-memory sheet and cannot show it. It
  deserves a measurement on a copy of the sheet.

Hard limits are far away at IMR's rate. Google raised the cell limit to 20 million in September 2026
([Workspace Updates](https://workspaceupdates.googleblog.com/2026/09/doubled-cell-limits-in-google-sheets-now-generally-available.html));
the project budgets for 10 million (`docs/PAGES.md:235`). At 27 columns that is 370,000 answers under the project's
figure, or about three years at today's rate. Latency under the lock would bind sooner than cells, but I could not see
the Timings tab, so I cannot say when.

An open edition changes the arithmetic. A thousand learners with a thousand answers each is 27 million cells in the
answer log alone. The sheet cannot carry that product direction, and neither can a design where every write scans every
row.

There is also a concentration risk: the only copy of all behavioural data sits in one personal Google account, reached
through one script deployment that updates itself from a branch.

### 5.3 No declared schema, and names that collide

Field names are abbreviations glossed in prose (`docs/DATA.md:61-71`). Across files the same key has different
meanings:

| Key | Meanings I found |
|---|---|
| `r` | photo not downloaded yet (coral photo); a rank number (species) |
| `t` | species name (photo); time (answer); title (source object) |
| `e` | judged ease (fish photo); expected probability (answer) |
| `a` | author credit (photo); unit answered (answer); side A (look-alike) |
| `ph` | colour phase (fish photo); photos shown (answer); present in the Philippines (presence) |
| `src` | original URL (coral photo); file extension (fish photo); source tag `imr` or `dauin` (fish species) |
| `o` | observation URL (coral, sea slug); observation number (fish) |

Several values are packed codes that need a decoder: the judged tags `jt` such as `p1g0sl1r`, the auto-sort log codes
such as `?aw3T@t5a1kq`, the answer `Mode` with ordered suffixes (`quiz|s|d|f|c|w|h|kN|t|x`,
`docs/spec/sync.md:134-141`).

The usual reason for short keys is bytes. I tested it on the largest player file. Renaming the 23 photo keys of
`fish-game.json` to full words grows it by 33.5% raw but by 4.9% gzipped (705 KB to 739 KB). The saving on the wire is
34 KB on a file a phone already downloads at 770 KB.

Validation is real but imperative: 336 test files assert properties of the data. No file states the shape of a record
in a form a program can read. A second consumer, such as another instance, Reef Recall (`docs/ROADMAP.md:181`) or an
analyst, has to learn the format from prose and from code.

### 5.4 Decisions, logs and working state in one file; sources and built files not always separate

`curation.json` is described as the owner's choices. By size it is mostly something else. Of 2,185,377 compact
characters, 47% is the fish auto-sort's log (`fish.auto`), and `fish.seen`, `fish.tags` and `fish.ease` add another
32%. The file is rewritten whole through the GitHub Contents API on each Publish. It has been committed 102 times in
four weeks.

Three consequences follow. The human decisions have no history of their own beyond git diffs of a 2.8 MB object: who
decided what, and when, is not a queryable fact. The players' copy has to be carved out at deploy
(`tools/curplay.py`), and a device caches it whole in `localStorage` (5.6). And the repository grows by a large blob
per Publish. GitHub recommends keeping a Pages source repository under 1 GB
([GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)); at 116
MB in four weeks this deserves a look, though I could not separate photos from data in that figure.

On the content side, `data.json` "is both the corals' source and their built file" (`docs/spec/data.md:444-445`), kept
in step with the instance layer by a writer that refuses divergent edits. The fish have a cleaner split
(`tools/fish_source.json` plus the layer gives `fish.json`). The corals' arrangement works because one tool guards it,
but it is why about fifteen `tools/apply_*.py` scripts each patch the built file in place.

### 5.5 Replays depend on things the log does not pin

A replay reads today's look-alikes and families from `data.json` on `main` and today's pooled statistics
(`docs/spec/sync.md:521-524`). The scoring record limits the damage, and the project added a content version to each
row. That value is a hash of file versions and curation (`core/rules.js:284-287`). It can tell that two answers saw
different content. It cannot say which content, because nothing maps the hash back to a commit. I found no such
registry in the repository.

Two smaller gaps of the same kind. The log has one time column, the device's clock; there is no server receipt time, so
late or mis-clocked devices can only be inferred (the statistics fold has a special case for "a device a day late").
And the app build is sent with requests but is not a column of the answer row.

### 5.6 The device store

After 60 answers on a fresh device I found 24 keys. Excluding caches, state grew by about 770 characters per answer:
two queues of 307 characters per answer each (`reefid-log0` and `reefid-anonq`, both capped at 2,000 entries,
`quiz.js:1354-1359`) and a progress record of 8,564 characters for 13 units.

The largest key is a cache of the curation: 2,185,297 characters on a local copy. On the live site it is the players'
copy; I built that from the pinned file and it is 653,657 characters. Add the cached statistics (129 KB for corals,
more with fish) and, by my estimate from these figures, a long-lived anonymous player sits near 1.5 to 2 million
characters. Browsers allow about 5 MiB of
`localStorage` per origin
([MDN, storage quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)),
and the origin `ppericard.github.io` is shared with any other project of the same account, which the storage spec
notes (`docs/spec/storage.md:51-52`).

The margin is adequate. What I would change is the failure mode: a write that fails is swallowed
(`app.js:372-377`, `sync.js:78-84`). A full store silently stops persisting progress and queued answers. I found no
event that reports it.

Two platform facts matter for people who never sign in. Safari deletes script-written storage after seven days of
browser use without a visit, unless the app is installed to the home screen
([WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). And the planned domain move
(`docs/ROADMAP.md:107`) changes the origin, which empties every device's store. Anonymous answers are safe on the
server, but they are tied to an id that lives only on the device.

One coupling is worth naming. The saved copy of a player is the device's storage keys as a JSON object
(`docs/spec/storage.md:54-56`, `135-141`). The device's key names are therefore the server's format at rest, which is
why a rename had to send every key twice.

### 5.7 Durability and recovery

The backup is weekly (`docs/BACKUP.md:27`), so up to seven days of answers can be lost with the sheet. The restore
procedure is written but, by the document's own note, one part is unchecked (`docs/BACKUP.md:132-135`), and I found no
record of a restore having been rehearsed. The secret salt is not in the backup; losing it changes every anonymous id
(`docs/BACKUP.md:126-128`). With the upload-link path the script cannot prune old backups, so pruning is manual.

The content is in a better position, since git is its history. For the photo files on R2 I searched the documentation
for a second copy and found none stated. Most could be fetched again from their sources, and the lecture photos are
also in `img/`, so the exposure is rebuild time more than loss.

A related point on delivery: photos are served from the bucket's `r2.dev` address (`core.js:5708`). Cloudflare
describes that address as rate-limited, without caching, and "intended for non-production traffic"
([R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)). The app has a fallback to each
photo's original, which softens this.

### 5.8 Privacy and governance

- The sign-in code is stored as SHA-256 of a constant that is in the public repository, the name and the four digits
  (`tools/sync/Code.gs:8`, `66-68`). There are 10,000 candidates, so anyone holding the sheet or a backup file can
  recover every code instantly. The project says the code is not a password. The privacy notice says it is kept "in a
  scrambled form", which a player could read as protection. People reuse four-digit codes.
- Backups keep deleted accounts until someone prunes them by hand (`docs/BACKUP.md:139-142`). The privacy notice
  discloses this, but there is no retention period.
- Events and page summaries have no stated retention.
- Real names are the default identifier in the sheet and in analysis sessions (rule D2). That suits one trainer who
  knows his trainees. It does not transfer to a second organisation sharing "one shared sheet for now"
  (`docs/SECURITY.md:198-199`): who the controller is, and who may see whose trainees, would need an answer first.

I am not giving a legal opinion. The Philippine Data Privacy Act and, for any player in the EU or UK, the GDPR both
expect a retention limit and a named controller; that is for the owner to check with someone qualified.

### 5.9 Analytical use

The admin's Analyses are thoughtful (precomputed every 1,000 answers per subject, with a multiple-testing correction,
`docs/spec/analyses.md:4-5`). The path to the data is the weak part. The admin downloads the whole answer log to the
browser; on made-up logs the project measured 1.93 MB at 7,700 rows, and 0.81 MB after it added its own column
packing (`docs/spec/sync.md:266-268`).
Studies on real data are run by agents reading the sheet through a connector, with real names, and nothing from them
is committed (rule D2). There is no de-identified, versioned extract with a codebook. That limits reproducibility, and
it would limit any outside validation of whether the app teaches.

### 5.10 Readiness for a second instance

The instance layer is a good start (`tools/instances/imr/`, `docs/spec/data.md:396-407`). It is resolved at build
time, there is one `tools/instance.json`, and the built files contain the IMR layer. The specification lists what is
not generic yet: presence fields named `dauin*`, nine tools with Dauin's area hard-wired, player-facing texts
(`docs/spec/data.md:382-394`), and the fish teaching tree and coral slate (`docs/spec/data.md:488-495`). The sheet
serves one instance. Today a second organisation means a fork, a second sheet and a second bucket, on a codebase that
moves seventy commits a day.

## 6. Comparison with external references

| Reference | What it does | ReefID against it |
|---|---|---|
| Event sourcing ([Fowler](https://martinfowler.com/eaaDev/EventSourcing.html)) | State rebuilt from an event log; external inputs remembered; snapshots for speed | Matches closely: log, scoring record, `Replayed` snapshots. Gap: content version not resolvable, no receipt time |
| Anki `revlog` ([schema](https://github.com/ankidroid/Anki-Android/wiki/Database-Structure)) | Nine integer columns per review in SQLite, card id as foreign key | ReefID's event is richer. Anki's store is indexed and transactional, and its keys are opaque integers |
| Duolingo traces ([dataset](https://github.com/duolingo/halflife-regression)) | 13 million rows, anonymised user id, published with a codebook | ReefID has no export or codebook; its rows hold more per event |
| xAPI ([specification](https://github.com/adlnet/xAPI-Spec/blob/master/xAPI-Data.md)) | Immutable statements with actor, verb, object, result, context; undo only by voiding | Same immutability principle. ReefID's rows are rewritten on rename, merge and delete, because the actor is a name |
| Darwin Core ([terms](https://dwc.tdwg.org/terms/)) | Recommends globally unique identifiers for taxa and occurrences, separate from names | Fish follow it. Corals use names. Photo records map easily to it if ever needed |
| Local-first software ([Kleppmann et al.](https://www.inkandswitch.com/essay/local-first/)) | The device copy is primary; servers assist | ReefID plays offline but deliberately makes the server log primary (rule D9). For graded training that is the right call: the trainer needs one truth |

The comparison that matters most is the first. ReefID already has the hard, conceptual part of a good learning-data
architecture. What it lacks is the cheap, conventional part: a store with keys, indexes and transactions.

## 7. What I would keep, change, and build instead

### Keep

- The log as the reference, the single scorer, rules versions and silent replays.
- Attempt ids and the scoring record.
- Provenance on every record, and the precedence of decisions over suggestions over defaults.
- The one-writer rule and the byte-exact build checks.
- The registry that describes each subject as data (`core/subjects.js`).

### Change now (cheap, no migration of the store)

1. **Identifiers, before anything else.** Opaque, stable ids for every taxon in every subject, with the AphiaID and
   the iNaturalist id as attributes, corals included. Photo id as provider plus the provider's number
   (`inat:269472875`, `fb:…`, `imr:p15_i4`), with genus, view and status as fields. An opaque account id as the key in
   every tab, the name in one place only. The log is a few thousand rows today; this is the cheapest it will ever be.
2. **Write the schema down in a form programs read.** One definition each for the answer event, the photo record, the
   taxon record and a curation decision (JSON Schema or typed definitions), validated in CI, with the prose tables of
   `DATA.md` generated from it. Use full words in source files. Keep compact keys in a compiled player bundle only if
   a measurement justifies it; mine suggests 5%.
3. **Make the content version resolvable.** At deploy, write a small manifest from each content version to the git
   commit. Add a server receipt time and the app build to the answer row. Those two are appended columns, which the
   current rules already allow.
4. **Split `curation.json`.** Decisions in one file; auto-sort logs, seen marks, tags and ease in others. Better, record
   decisions as appended entries (photo, decision, value, time, author) and derive the state.
5. **Backup.** Daily for the answer log. One rehearsed restore into a scratch spreadsheet. The salt kept in a second
   place. A pruning rule.
6. **Protect the code hash** with a secret from the script's properties, re-hashing at each successful sign-in. Or tell
   players in the sign-in card not to reuse a meaningful code.
7. **Batch the deletions**, and measure a delete of the largest account on a copy of the sheet.
8. **Report storage failures** as an event instead of swallowing them.
9. **A de-identified extract** (CSV or Parquet with a codebook), produced by the script or a job, as the interface for
   analyses. It also becomes the migration file.

### Prepare, and do when a trigger fires

Move the transactional store to a database behind the same HTTP contract. Triggers I would write down: a second
organisation is agreed; the open edition is decided; the answer log passes about 50,000 rows; or the 90th percentile of
saves passes the project's own 5-second budget.

A fitting target, given that photos are already on Cloudflare, is a Worker with D1 (SQLite). Its free plan allows 5 GB
and 100,000 written rows a day; one database may reach 10 GB on the paid plan, and the platform is designed for many
small databases ([D1 limits](https://developers.cloudflare.com/d1/platform/limits/),
[D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)). That maps naturally to one database per
instance. A hosted Postgres would do equally well; the choice matters less than the properties: a primary key on the
answer id, an index on account, subject and time, transactions instead of a global lock, and a tenant on every row.

Three things make this less frightening than 12,703 lines suggest. First, the engine is plain JavaScript and already
runs in three hosts; a Worker is a fourth (I did not test this). Second, the request-level tests run against a
297-line in-memory stub of the sheet (`tests/gas.js`), so the contract is already separated from the storage. Third,
because progress is derived, a migration only has to move the log and the accounts faithfully; both systems can run
side by side and their replays can be compared row for row. A good share of the script exists only to work around the
sheet (chunking, fold cursors, caches, column packing) and would not be ported.

What would be lost is real: the owner can open the sheet and read it, agents can read it through a connector, and it
costs nothing to run. A nightly export of the database into a spreadsheet would preserve the first two.

### The content side, as a longer direction

Treat content as a compiled package. Canonical sources per entity (taxa, names, media, judgements, pairs, sources) with
full field names, one base plus one overlay per instance, compiled at deploy into the compact per-subject bundles the
app loads today. The fish already work nearly this way; the corals would follow. Bundles could then be cut by circle: a
fish beginner plays four starter entries with 5,405 photos, while the file the phone eventually downloads describes
25,287 (770 KB compressed on the live site; the app does start from the small `fish-photos.json` first).

### What I would not do

- Migrate the store now. The owner's stated position, "as long as it holds, we hold" (`docs/ROADMAP.md:205`), is
  reasonable at twelve players, provided the exit is prepared.
- Adopt xAPI or Darwin Core as native formats. They are useful as mapping targets for an export, not as the working
  model.
- Move to a device-primary sync model. For training that an organisation relies on, a server-side log is the right
  authority.

## 8. Where the evidence leaves me uncertain, and what needs checking

- **Real latency and size.** I saw no real row counts and no Timings. The claim that latency will bind before the cell
  limit is reasoning, not measurement. The admin's infrastructure card holds the numbers.
- **Deletion at scale.** Inferred from code. Needs a timed test on a copy of the sheet.
- **Device storage in the field.** My measurements are from 60 answers on desktop Chromium emulating a phone. Real
  sizes for a heavy fish player, and behaviour on Safari, need real devices. Whether anonymous players on iPhones lose
  progress after a week away is a question for the events log and for people.
- **Repository growth.** 116 MB in four weeks is a fact; its composition is not known to me.
- **Plans I could not read.** The id scheme and an architecture study are tracked in Linear (referenced in
  `docs/ANSWERS.md:2363-2380` and `docs/STATUS.md`). Some of what I recommend may already be designed there.
- **Do trainers and trainees need names in the data?** The whole identity model follows from one trainer knowing his
  group. Whether another organisation would accept that, or need pseudonyms by default, has to be asked of them.
- **Does anyone need the sheet as a sheet?** If the owner or trainers work in its tabs directly, that is a requirement
  for any replacement and should be observed, not assumed.

## 9. Sources

External:

- Google, *Doubled cell limits in Google Sheets* (2026-09-10): <https://workspaceupdates.googleblog.com/2026/09/doubled-cell-limits-in-google-sheets-now-generally-available.html>
- Google, *Files you can store in Google Drive*: <https://support.google.com/drive/answer/37603>
- Google, *Quotas for Google Services* (Apps Script): <https://developers.google.com/apps-script/guides/services/quotas>
- Google, *Apps Script best practices*: <https://developers.google.com/apps-script/guides/support/best-practices>
- M. Fowler, *Event Sourcing*: <https://martinfowler.com/eaaDev/EventSourcing.html>
- AnkiDroid, *Database Structure*: <https://github.com/ankidroid/Anki-Android/wiki/Database-Structure>
- Duolingo, *halflife-regression* (Settles and Meeder 2016, data release): <https://github.com/duolingo/halflife-regression>
- ADL, *xAPI specification, Data*: <https://github.com/adlnet/xAPI-Spec/blob/master/xAPI-Data.md>
- TDWG, *Darwin Core terms*: <https://dwc.tdwg.org/terms/>
- WoRMS, *Web service and LSID*: <https://www.marinespecies.org/aphia.php?p=webservice>
- iNaturalist, *How taxon changes work*: <https://www.inaturalist.org/pages/how+taxon+changes+work>
- WebKit, *Full Third-Party Cookie Blocking and More* (seven-day cap): <https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/>
- MDN, *Storage quotas and eviction criteria*: <https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria>
- Kleppmann, Wiggins, van Hardenberg, McGranaghan, *Local-first software* (2019): <https://www.inkandswitch.com/essay/local-first/>
- Cloudflare, *R2 public buckets*: <https://developers.cloudflare.com/r2/buckets/public-buckets/>
- Cloudflare, *D1 limits* and *D1 pricing*: <https://developers.cloudflare.com/d1/platform/limits/>, <https://developers.cloudflare.com/d1/platform/pricing/>
- GitHub, *GitHub Pages limits*: <https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits>
- National Privacy Commission (Philippines), *Data Privacy Act of 2012*: <https://privacy.gov.ph/data-privacy-act/>

Project evidence is cited inline as `path:line` at the pinned commit. My own measurements:

| Measurement | Result | How |
|---|---|---|
| Licence, author, observation coverage | 100% on coral `views` and `cand`, fish and sea-slug game photos; 0 of 118 lecture photos have a licence, 86 have an author | `audit.py` over the JSON files |
| Fish taxonomy integrity | 670 of 670 species with AphiaID and iNaturalist id; 1,083 reference nodes; no missing parent | `audit.py` |
| Photo id drift | 1,360 of 1,414 curated-in coral photos keep `-cand-`; 29 of 269 `views` photos listed under another view than the stem names | `measure.py` |
| Short keys | `fish-game.json`: long keys +33.5% raw, +4.9% gzip | `measure.py` |
| `curation.json` composition | `fish.auto` 47.2%, `fish.seen` 14.4%, `fish.tags` 9.9%, `fish.add` 9.0%, `fish.ease` 7.7% | `measure.py` |
| Fish photos by species circle | 18,081 in circle 1, 416 in circle 2, 6,790 in circle 3; 5,405 under the four starter entries | `measure.py` |
| Players' curation copy | 653,657 characters, from 2,185,297 | `tools/curplay.py` run on a copy in scratch |
| Device state per answer | About 770 characters per answer over 60 answers; each queue 307 per answer | Playwright, Pixel 5 profile, local copy |
| Live transfer sizes | `fish-game.json` 770 KB, `seaslug-game.json` 228 KB, `fish.json` 211 KB, `curation-play.json` 130 KB, `data.json` 92 KB | `curl` with compression, static files only |
| Repository | Created 2026-10-31; 116 MB; 1,927 commits to the pinned commit; `curation.json` in 102, `fish-game.json` in 100, `data.json` in 91 | GitHub API |

Screenshots taken, in words: the Home page at 393 px on first launch, with the tour's first card over it ("What do you
want to start with?", the three subjects, 1 of 8); the quiz after 60 answers, showing a "New genus" card for
*Diploastrea* with its plain sentence and one IMR ID tip, the photo area empty because I had blocked the photo hosts,
and "Progress 3%" in the footer. From the admin demo I kept the page text rather than describe the images: the Players
list (15 made-up players with per-subject answers, right rate, sessions, and a "saved" mark where the saved progress
differs from the replayed one) and the Analyses overview (effects with verdicts, fitted on 3,000 answers).
