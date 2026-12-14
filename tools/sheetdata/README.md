# The sheet's answer log for every study: one fetch plan, one extract

Pierre, 2026-12-11 10:02 Manila (REE-482): «on devrait avoir un outil programmatique qui extrait les donnees dont on a
besoin de la feuille, sans se pose de questions a chaque fois». Every study reads the sync sheet's Answers tab through
this tool and nothing else: the agent fetches what the plan lists and chooses nothing. Read-only and offline; nothing
here reaches the sheet (rule D1).

    node tools/sheetdata/extract.js --plan <last row>
    node tools/sheetdata/extract.js <raw dir> <extract.json> --names <names.json>
    node tools/sheetdata/extract.js --check <extract.json>

1. **The fetch plan** (`--plan`). The tab's last row comes from the connector's sheet metadata
   (`gridProperties.rowCount` of the Answers tab). The plan lists each range to fetch through the Google Sheets
   connector from row 2, and the file name to save the reply under, in a folder outside the repository: column A (Name:
   the player) and Y (Device) in one reply each, B to O, R to W and AB (Context, for the bracket's reading) in chunks of
   5,000 rows. One reply for column A is
   large enough for the connector to save it to a file, so the names stay out of the agent's context. **Never P (Typed), Q (Retyped right) or X
   (Rejected tries)**, the players' typed text: the plan does not hold them. A reply too large for the agent's context is
   saved to a file by the connector; move that file to the plan's name.
2. **The extract.** Every row from the first answer, those logged before the Device column included, in one row format:
   `{r: the sheet row, p: the player, d: the device or null, bo: the 14 cells B to O, rw: the 6 cells R to W, ab: the
   Context}`. Each name
   becomes P1, P2... by first appearance, so a player's devices are one player (rule L12: the player is the unit of
   every gate); each device id becomes D1, D2... No name and no device id reaches the extract.
3. **The counts, always** (`read`): rows read (a row with a Genus shown that is not the header), kept, dropped by
   reason (`noname`: no name; `anon`: a device never signed in, "~anon <id>"; `deleted`: a deleted account's answers,
   "~deleted <id>"; the last two as the sheet's `readlog.gs` `anonFlag_` reads them, kept there for the pooled photo
   statistics only, never as a player), the players and the devices. Printed at each run; `--check` fails when they are missing,
   do not add up, or a player or device is not a pseudonym. Each study counts the rows its own fit drops in its export
   (`../studies/ree395/rewrite-pr5/prep.js` `readRecord`).
4. **The name map** (`--names`): pseudonym to name, written only to a private file outside the repository, for the
   integrator, who tells Pierre results with real names in chat (rule D2). It never goes into an export a study
   commits, a commit, a PR, Linear or a hand-back.

The replies, the extract and the name map stay outside the repository (the tool refuses a path inside it) and are
deleted after the runs. A study reads the extract through `blocks` (the cells by the column groups the studies index:
`bo`, `rw`, `cg` C to G, `l` L, `rv` R to V, `ab` AB, the player `p` and the device `y`); today
`../studies/ree395/rewrite-pr5/prep.js` (`blocksOf`), and through it `rewrite-pr6/prep.js`, `rewrite-pr5/timeprep.js`,
`photo-part/prep.js` and `rt-dimension/prep.js`; and `../studies/ree395/bracket-real/read.js` and
`../studies/ree395/offerreplay.js` (the Context, `ab`). A study that needs another column adds it to the plan here.

Tests: `tests/sheetdata.test.js` (the plan's ranges, P, Q and X never in it; the extract on made-up replies: a row
before the Device column kept, one player on two devices one player, the counts, the name map apart; `--check`).

## The kept pooled-statistics replies: their archive

Each subject's Stats tab keeps, from row 5, every pooled-statistics reply the sheet served, by its stamp, for the offer
replay (REE-516; `statskept.js`; [spec/sync.md](../../docs/spec/sync.md) "The replies kept"). The sheet keeps them within
300,000 characters a subject: about a week of the fish's at a busy week's pace (47 replies in the 7 days to
2026-12-12), three to four weeks of the corals'. Older ones leave the sheet. So they are copied out into **snapshots**,
in Drive Reef_ID › Studies › `REE-525 — kept pooled-statistics replies — archive` (REE-525): outside the repository and
the sheet, written by the integrator's main session (agents may write in that folder, and a subagent's Drive write
prompts Pierre: [INTEGRATOR.md](../../docs/INTEGRATOR.md#linear), the Drive Reef_ID bullet, REE-313). A snapshot holds pooled statistics only, no player and no name (rule D7): the same kind of data
the app's `?stats=1` serves to anyone. Read-only and offline: nothing here reaches the sheet (rule D1).

    node tools/sheetdata/keptarchive.js --snapshot <archive dir> <kept-coral.json> <kept-fish.json> <kept-seaslug.json> [--since <time>]
    node tools/sheetdata/keptarchive.js --snapshot <archive dir> <reef-id-sheet-YYYY-MM-DD.xlsx>
    node tools/sheetdata/keptarchive.js --archive <archive dir>

**When.** Every 3 days or less (the integrator's evening summary, both modes: [INTEGRATOR.md](../../docs/INTEGRATOR.md)
"The morning and evening summaries"): a new snapshot when the newest in the Drive folder is 3 days old or more. Weekly
would lose fish replies in a busy week (the budget holds about 6 days at the pace above).

**A run, by hand** (a few minutes, the integrator's main session):

1. In a new private folder outside the repository (`<dir>`, with an empty `<dir>/archive`), fetch the three ranges of
   `node tools/sheetdata/statskept.js --plan` through the Google Sheets connector (the sync sheet, its id in
   HANDOVER "Code.gs"), each reply saved under the plan's file name. A reply too large for the context is saved to a file
   by the connector (`{range, values}`): move that file to the plan's name. A small one (the sea slugs' today) comes
   inline: write it to its file as it came.
2. `node tools/sheetdata/keptarchive.js --snapshot <dir>/archive <dir>/kept-coral.json <dir>/kept-fish.json <dir>/kept-seaslug.json --since <time>`,
   where `<time>` is the time in the newest snapshot's name in the Drive folder (`kept-snapshot-2026-12-14T112558Z.json`:
   `2026-12-14T11:25:58Z`); for the very first snapshot, no `--since`. It writes
   `<dir>/archive/kept-snapshot-<UTC time>.json` and prints its Drive file reference
   (`sha256:<hex>:<path>`).
3. Upload it to the Drive folder with the Drive connector's `create_file`: `title` the file's name,
   `base64Content` the printed reference (the file's bytes never pass through the context), `contentMimeType`
   `application/json`, `disableConversionToGoogleType` true, `parentId` the folder's id. Then delete `<dir>`.

**The exit code.** 0: done. 2: a subject's reply missing (or a usage error): nothing written; fetch it and run again.
**3: a possible gap**: for a subject, the oldest reply the sheet still keeps is newer than the last snapshot, so the
replies kept in between may have left the sheet unread (a run missed, or a busy week). **4**: a row that does not rebuild
to its stamp (kept in the snapshot as fetched, left out of the replies). **5**: a `.json` file of the folder that does not
read as a snapshot (a download cut short, a malformed or other file), named; the others are merged, and its replies are
missing until it is downloaded again. Never silent: a 3, a 4 or a 5 goes into that
summary's problems and as a comment on REE-525, with the subject and the span the command printed. The snapshot is
uploaded all the same: what it holds is good.

**Recovering a gap.** The sheet's backups to Pierre's pCloud ([BACKUP.md](../../docs/BACKUP.md): every tab, so the Stats
tabs' kept rows, every Sunday and Wednesday at about 02:00 Manila, the longest gap four days) hold the replies of the
span. A backup holds players' data and only Pierre reaches his pCloud (agents never call it): he hands over the backups
of those days; `--snapshot <dir>/archive <the .xlsx>` reads only its Stats tabs into a snapshot (named after the
backup), which is uploaded as above; the `.xlsx` is deleted at once.

**Each reply once.** A snapshot holds the rows as the sheet held them (the first whole, then deltas): nothing is rebuilt
at the copy. The reader takes every snapshot of a folder, rebuilds each row, checks it against its stamp and keeps each
stamp once, so overlapping snapshots, a snapshot uploaded twice and a backup's snapshot beside the connector's merge to
the same replies. `--archive <dir>` prints, for each subject, the replies, the snapshots and the span, then every
possible gap between snapshots (exit 3).

**The offer replay reads it** (REE-462, `../studies/ree395/offerreplay.js`, which does not read it yet): download every
snapshot of the Drive folder into one private folder (as `.json` files; the Drive connector's download gives each file's
bytes in base64), then in code:

    const {bySid} = require('./tools/sheetdata/keptarchive.js').archive(dir); // {sid: replies, oldest first}
    const find = require('./tools/sheetdata/statskept.js').matcher(bySid, stampOfStorage, {tr}); // statskept.js

Tests: `tests/keptarchive.test.js` (made-up kept rows: overlapping snapshots merged once, a gap named, a bad row counted,
the connector's replies, a backup's `.xlsx` built by `Code.gs` `xlsx_` read through a real zip, the command's exit
codes and its refusal of a path inside the repository).
