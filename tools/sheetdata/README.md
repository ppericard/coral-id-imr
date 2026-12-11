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
   the player) and Y (Device) in one reply each, B to O, R to W and AB (Context: the build, the rules version and the
   selection record with its offers `o`, which REE-483 reads) in chunks of 5,000 rows. One reply for column A is
   large enough for the connector to save it to a file, so the names stay out of the agent's context. **Never P (Typed), Q (Retyped right) or X
   (Rejected tries)**, the players' typed text: the plan does not hold them. A reply too large for the agent's context is
   saved to a file by the connector; move that file to the plan's name.
2. **The extract.** Every row from the first answer, those logged before the Device column included, in one row format:
   `{r: the sheet row, p: the player, d: the device or null, bo: the 14 cells B to O, rw: the 6 cells R to W, ab: the
   Context cell}` (a reply with no `values`, a chunk before the Context column, leaves `ab` blank). Each name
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
`bo`, `rw`, `cg` C to G, `l` L, `rv` R to V, the player `p` and the device `y`); today
`../studies/ree395/rewrite-pr5/prep.js` (`blocksOf`), and through it `rewrite-pr6/prep.js`, `rewrite-pr5/timeprep.js`,
`photo-part/prep.js` and `rt-dimension/prep.js`; `../studies/ree483/value.js` reads the rows' `ab` beside them. A study
that needs another column adds it to the plan here.

Tests: `tests/sheetdata.test.js` (the plan's ranges, AB in chunks, P, Q and X never in it; the extract on made-up
replies: the Context cell carried, a row before the Device column kept, one player on two devices one player, the counts, the name map apart; `--check`).
