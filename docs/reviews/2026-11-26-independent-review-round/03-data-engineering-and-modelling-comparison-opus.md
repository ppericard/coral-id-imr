# Comparison 03: data engineering and modelling

| | |
|---|---|
| **Perspective** | 03, data engineering and modelling (Linear REE-323) |
| **Reports** | J4N: <https://docs.google.com/document/d/1PVLR8xuBloBS5IHm3M3wFZetmdxBMzyjpBFWTo95knE/edit> · W9K: <https://docs.google.com/document/d/12k1Awt3wwXTaqZx63lmNgLcqnjf1-vskY9MNPzqPfok/edit> (read from the local copy) |
| **Commit** | `7cbd5460db89b42e5d711f56ca8b098a4241440c` |
| **Date** | 2026-11-26 |
| **Not read or not checked** | The real sheet (row counts, Timings), real devices, deletion time at scale, Safari eviction. W9K's photo-id drift, short-key gzip test and device-storage figures were not re-run. Linear keyword search was rate-limited; I matched issues from the full title list of team Reef ID and read REE-256, REE-176, REE-119, REE-234 and REE-157. I did not open REE-100 or any other report. |

## 1. Two reports, two layers

The two reports barely overlap, and that is the main thing we learn from reading them together.

W9K studies the **storage and engineering layer**: the answer log as an event store, identifiers, the Google Sheet as a
transactional store, field naming, file composition, the device store, backup and privacy mechanics. It is broad, with
many `path:line` citations, its own measurements and external comparisons (Fowler, Anki, Duolingo, xAPI, Darwin Core).

J4N studies the **semantic and portability layer**. It asks which facts belong to the organism and which to the course,
what "present near Dauin" means, how much material another edition could legally reuse, and whether an old answer can
still be interpreted after the content changes. It is narrower and shorter, and every number in it is reproducible.

Each report has a blind spot that the other fills. W9K treats a taxon as an entity that needs a stable key, but does not
ask whether a teaching unit *is* a taxon. J4N treats the data as a curriculum and evidence base, but does not look at the
sheet, the device store, deletion, backup or the identity of players. Neither report is wrong about what it examined.

## 2. Where they converge

Both reports trace the same code, so on these points the agreement is one body of evidence read twice. It is not two
independent confirmations. Their methods differ, though, and each point below is also visible directly in the code.

- **The log-first answer model is worth keeping.** W9K §4.1 calls it event sourcing done with care: attempt ids,
  one scorer, rules versions and the recorded scoring inputs. J4N, in its section on old answers, credits the attempt id,
  the recorded options and the content fingerprint. I confirmed the attempt-id dedupe and the logging of the content
  fingerprint in `core/rules.js:247-296` and in `docs/spec/sync.md:112-131`.
- **The content version cannot be resolved back to content.** W9K §5.5 and J4N independently recommend a release
  manifest that maps each fingerprint to a commit and its inputs. J4N adds that a fingerprint made under a draft or a
  cached curation may match no release, and should then stay explicitly unresolved. **My inference, not tested:** the
  hash is built from the deploy's `?v=` file hashes, the subject's part of the curation and the structure stamp
  (`docs/spec/sync.md:113-124`). All of these come from git, so a registry for clean releases could probably be
  rebuilt for past commits as well as written from now on. REE-176 covers only serving the value to the admin, so it
  does not cover this. REE-311 (versioning each component) is the closest home for it.
- **`data.json` is both a source and a built file.** W9K §5.4 and J4N's change 2 both point to it
  (`docs/spec/data.md:444-450`). I confirmed that removing a pair from the layer leaves it in `data.json` until someone
  removes it there as well. Both recommend moving one content family at a time to explicit inputs plus a generated
  file, with an equivalence check on the IMR fixture.
- **No store migration now.** W9K §7 says not to migrate yet but to prepare the exit. J4N says a database is not needed
  to test any of its proposals. They agree for today. They differ on what comes later (section 4a).

## 3. Discoveries made by only one report, checked

### Only in W9K (all re-checked unless noted)

- **Mixed identity schemes, and ids that carry facts** (§5.1). Corals are keyed by bare genus names, fish and sea slugs
  by prefixed ids, photos by file stems that embed a genus and a view, and players by their names. REE-256 already covers
  the unit ids, with Pierre's permission to rewrite data (`docs/ANSWERS.md:2004-2006`). Its inventory lists unit ids,
  files and log columns. It does not explicitly name **photo ids or the player key**, which W9K argues should be part of
  the same change.
- **`curation.json` is mostly machine state** (§5.4). I reproduced the shares: `fish.auto` 47.2%, `fish.seen` 14.4%,
  `fish.tags` 9.9%, `fish.add` 9.0%, `fish.ease` 7.7% of 2,185,377 characters. No existing issue covers splitting the
  owner's decisions from the machine logs.
- **Deletion runs one row at a time under the global lock** (§5.2). `dropRows_` calls `sh.deleteRow` once for each
  matching row (`tools/sync/Code.gs:3037-3046`). Both the self-service path and the admin path reach it
  (`Code.gs:3433`, `3675`). W9K's concern about the 6-minute limit is an inference. It needs one timed delete on a copy
  of the sheet.
- **The sign-in code hash can be inverted** (§5.8). It is SHA-256 of the public constant `'imr-coral-id'`, the name and
  four digits (`Code.gs:8`, `66-68`), so there are 10,000 candidates for each name. This is confirmed. REE-172 ("stronger
  sign-in") is related. It belongs mainly to the security perspective.
- **Failed storage writes are swallowed** (§5.6). `app.js` `set` has an empty `catch`, and `sync.js:78-84` returns
  silently. This is confirmed. With the Safari 7-day rule and the planned domain move (REE-110, which changes the
  origin), a player who never signed in can lose progress without any signal.
- **Weekly backup, no rehearsed restore, salt not in the backup** (§5.7). This matches `docs/BACKUP.md:125-142`, which
  marks one step as not checked yet.
- **Short keys mean different things in different files** (§5.3). For example, `src` holds a URL, a file extension or a
  source tag, and `o` holds a URL or a bare number. Renaming them grows the files by about 5% gzipped. This is W9K's own
  measurement, which I did not re-run.

### Only in J4N (figures reproduced with my own script on the pinned files unless noted)

- **Two species entries share one accepted concept.** The entries `s104` *Pomacentrus opisthostigma* and `s105`
  *P. armillatus* both carry AphiaID 277163 and iNaturalist id 559534 (`fish.json:518-519`), and the reference node lists
  *armillatus* as a synonym. This is the only duplicated AphiaID among the 670 entries, and 27 entries carry a different
  accepted name in `now`. This matters for W9K's identifier proposal (section 4b).
- **"Present near Dauin" mixes two kinds of evidence.** I reproduced the counts: 111 entries have `nearBy == ["imr"]`,
  84 of them have zero nearby Research Grade observations, and 32 have `["near"]` as their only Philippine reason
  (`tools/presence.py` `near_dauin`, `ph_confirmed`). J4N's description goes slightly too far: **the data already
  records the reason** in `nearBy` and `phBy`. The conflation happens where the data is read. On the species sheet the
  player sees "Confirmed near Dauin" whenever `near` is true (`learn.js:1706`), next to a separate "On the IMR reference
  list" chip. At IMR this follows a decided rule, and IMR's own list is evidence in its own right. For another region,
  the single flag would claim more than its evidence supports.
- **Rights portability.** I reproduced both figures. CC0 or CC BY covers 12,828 of 25,287 fish rows (50.7%) and 664 of
  5,088 sea-slug rows (13.1%). The rest is CC BY-NC. This is the important correction to a careless reading of W9K §4.2.
  "100% licence coverage" means every row *has* a licence field. It does not mean that the material can travel. J4N
  also reports that 44 sea-slug species would keep no photo under this filter; I did not re-run that per-species count.
  REE-171, REE-92 (Corals of the World) and REE-173 are the related issues.
- **The exam's route should be logged when transfer is evaluated.** The `|h` reserve marker already exists
  (`docs/spec/sync.md:136-139`). The fallback tier (withheld observation, unseen observation, less familiar photo) is
  not logged. This links to REE-58 (transfer analysis) and REE-319 (specimen overlap).

## 4. Disagreements with consequences

### 4a. What the store becomes beyond IMR

W9K says the sheet cannot carry an open edition: 1,000 learners with 1,000 answers each would put 27 million cells in
the log alone, and every write scans every row. It proposes named triggers for a move to a Worker with D1 or to
Postgres behind the same HTTP contract: a second organisation, the open edition, about 50,000 log rows, or a p90 save
time above 5 s. J4N suggests that a public edition "may only need on-device practice", which would make the server log
optional.

These are two product models with opposite data consequences. In the first, learners have accounts and the open
edition needs a multi-tenant server store. In the second, there is no server log at all. Then W9K's device-store risks
(swallowed write failures, Safari eviction, the origin change) become the main risks rather than side issues. The
evidence does not settle the choice. It depends on whether open-edition learners need cross-device progress,
leaderboards or a trainer view. That is a question about people (section 6). For IMR both reports agree: keep the sheet.

Neither report used **REE-234**, but it supports W9K's concentration point. The self-updating script hit Apps Script's
200-version ceiling after about three weeks and stopped deploying until Pierre deleted versions by hand. Because the
scorer is embedded in that script, the replay engine can freeze silently. This is evidence about the platform's
operational limits. It does not show that the data model is wrong.

**A tension I found and neither report names (my reading, to check):** REE-119 plans to archive old answers before the
sheet nears its cell limit. Replays read only the Answers tab (`docs/spec/sync.md:519-524`), and rule D9 makes that tab
the only reference for progress. An archive that removes rows would therefore change what a replay produces, unless the
replay can read the archive too. REE-119's completion evidence says "the answer log intact", so the intent may already
be compatible. The design should say how before the 7-million-cell gate is reached. W9K's 50,000-row trigger would come
much earlier and would make the question moot.

### 4b. What a stable identifier names

W9K proposes "opaque, stable ids for every taxon … with the AphiaID and the iNaturalist id as attributes". J4N's
evidence refines this in a way that changes the REE-256 design. Teaching entries are not always taxa: the fish tree
holds unions, subfamilies and the remainders of larger groups. And two teaching entries can share one accepted taxon.
The key used by the log and by progress must therefore be a **teaching-unit id**, which is many-to-one with a
**taxon-concept id** kept as an attribute, plus the original name and the authority used. Keying on the AphiaID would
merge `s104` and `s105` and break the curriculum, which deliberately keeps both names. Keying on a bare taxon id would
give unions no key at all. This is established by the pinned data, and it should go into REE-256's design note as a
constraint.

### 4c. What to do first

W9K says identifiers first, because the log is small now and the cost grows with every answer. J4N says to rehearse one
small edition first: a few fish entries and one sea-slug genus, including a synonym, a course-only local inclusion and a
genus-only photo. These are not exclusive choices. The rehearsal would test the identifier design, the presence reasons
and the rights filter on one fixture. My recommendation is to write the REE-256 design note with J4N's three cases as
its test fixture, then run the rehearsal once the design exists. For IMR, J4N's proposal changes nothing in gameplay. Its
value is for a second organisation.

## 5. What holds where

| Point | IMR now | Another organisation | Open edition |
|---|---|---|---|
| Log-first model, one scorer | Established, keep | Keep | Depends on 4a |
| Mixed id schemes, names as keys | Cost grows with the log (REE-256) | Blocking: a tenant per row and opaque player ids | Blocking |
| Content version cannot be resolved | Limits analyses | Needed for shared content releases | Needed |
| Presence flag mixes evidence | Decided rule, wording only | Must separate the reasons per region | Same |
| Rights | IMR's inventory suffices | 50.7% of fish and 13.1% of sea-slug rows travel under a commercial filter | Same, plus code and compiled-data terms (`LICENSE`) |
| Sheet as the store | Adequate (both reports) | Second sheet or a migration | Inadequate if there are accounts (W9K) |
| Silent device-store failures | Minor, since the log is the reference | Minor | Major if practice is device-only |

## 6. What needs checking with real people or real systems

- Whether open-edition learners would want accounts, progress on several devices or a trainer view. This decides 4a.
- Whether trainers or Pierre work in the sheet's tabs directly (W9K §8). That would be a requirement for any
  replacement.
- Whether players read "Confirmed near Dauin" as "I will see this on a dive". Does the wording change which species
  they prioritise?
- Whether anonymous iPhone players lose progress after a week away. The events log could show this.
- Whether transfer differs between a new photo of the same individual, a new individual and a new site (J4N, linked to
  REE-58). This is a learning-outcome question that needs logged exam routes and ReefCloud-like material.
- Measurements on systems rather than people: the time to delete the largest account on a copy of the sheet, and the
  real p90 save latency from the Timings tab.

## For the synthesis

1. **REE-256 should key on teaching units, not taxa.** Log and progress ids should be opaque teaching-unit ids, with
   taxon-concept ids (AphiaID, iNaturalist) as many-to-one attributes. Photo ids and the player key belong in the same
   inventory. *Established* (the `s104`/`s105` shared AphiaID, names as keys). Applies everywhere. REE-256.
2. **Content version to manifest.** Write a release manifest at each deploy, possibly back-filled from git, and keep
   unmatched fingerprints unresolved. *Established gap*, both reports. Applies everywhere. REE-311 (REE-176 does not
   cover it).
3. **Presence and rights are per-edition facts.** Keep IMR's rule, but separate "on the training list" from "recorded
   near the site" where the data is read. Count playable material under each edition's licence filter: fish 50.7% and
   sea slugs 13.1% are CC0 or CC BY. *Established* figures. The impact is beyond IMR. REE-171, REE-173, REE-92, REE-114.
4. **The store's future depends on a product decision.** Whether an open edition has server accounts decides between
   W9K's D1/Postgres triggers and a device-only model. Reconcile REE-119's archive with replays that read the whole log.
   *Open.* Beyond IMR. REE-119, REE-234, REE-283.
5. **Cheap fixes at IMR.** Batch the deletions, report storage-write failures, rehearse a restore, and protect the code
   hash. *Established in code*, impact *plausible*. IMR. REE-172 for the code hash.
