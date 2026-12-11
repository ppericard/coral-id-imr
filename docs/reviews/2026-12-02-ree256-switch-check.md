# The id switches checked on a real extract: §4 B1-B4 for 6a, 6b and 6c (2026-12-02)

Results of the check of [REE-256](https://linear.app/reef-id/issue/REE-256)'s plan,
[2026-11-23-one-id-scheme.md](2026-11-23-one-id-scheme.md) §4 part B, run with
[tools/studies/ree256/](../../tools/studies/ree256/README.md). §3 row 6b waits for "6a live and its check on a fresh
extract clean"; its proof is §4 B1-B4 before the merge. Counts only: no name, no row (rule D2).

## What was read and run

- **The extract**: the sync sheet read through the Sheets connector, read-only, on 2026-12-02 at about 23:16 Manila: the
  Answers tab (9,068 rows, the first at 2026-11-01 17:47, the last at 2026-12-02 23:15), Progress data (19 saved copies),
  RAs columns A-F and H-J (19 accounts; the code hash not read) and the By genus header. Pseudonymised at once (P1, P2…;
  the map outside the repository), raw replies deleted after the run.
- **Since 6a's deploy (19:05)**: 682 rows, all corals; no sea slug or fish row. No row of the log holds an id already in
  the scheme's form: every sea slug row was logged in the old form and is read as the scheme's by `core.js` `idRowKept`.
- **The code**: the sheet's own script (`tools/sync/Code.gs` with its embedded `core.js`) on the in-memory sheet of
  `tests/gas.js`, two sides on the same rows, content files of `main` at `b47d8924` on both. Four runs:

| Run | Before | After |
| --- | --- | --- |
| Sea slugs, #1714 | `19e6e9f8` (main before #1714) | `5c01b690` (#1714 merged) |
| Sea slugs, live | `main` `b47d8924`, the switch off | `main` `b47d8924` as it is (v255 serving) |
| Fish, #1722 | `main` `b47d8924` | `72a3193c` (#1722's head) |
| Fish, #1722 alone | `72a3193c`, the fish's switch off | `72a3193c` as it is |

`main`'s `core.js` and `Code.gs` are those of #1722's base (`45806463`): what came after (#1720, #1721) touched neither.

## Results

The same in every run, for each subject:

| Subject | Rows | Players replayed | Answers replayed | Unit records | Saved copies | Copy keys checked | Log units checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | 5,363 | 18 | 5,363 | 567 | 19 | 13,198 | 29,648 |
| Fish | 3,537 | 9 | 3,527 (10 surprise cards are not replayed) | 402 | 10 | 10,712 (with the surprise cards met) | 19,687 (with the surprise cards') |
| Sea slugs | 168 | 2 | 168 | 33 | 2 | 662 | 936 |

The rows per subject confirm the plan's order of the switches (§2.2): the sea slugs, then the fish, then the corals.

| Check | Sea slugs (6a: #1714, and live) | Fish (6b: #1722) | Corals (not switched) |
| --- | --- | --- | --- |
| B1 replays equal after the key mapping, per unit and `~level`; row count and learned set | 2 of 2; mapped back 2 of 2 | 9 of 9; mapped back 9 of 9 | (B2) |
| B2 replays byte for byte (the subjects not switched in the run) | 2 of 2 in the fish runs | 9 of 9 in the sea slug runs | 18 of 18 in all four runs |
| B3 pooled statistics (`photos`, `gd`, `conf`, `mem`, `memn`, `fmt`, `skip`, ratings) | equal (163 photos, 169 pairs) | equal (2,820 photos, 1,534 pairs) | equal (1,629 photos, 943 pairs) |
| B3 holds | 0 differ | 0 differ | 0 differ |
| B3 board, every player by their replay: order, %, level | equal (2 listed) | equal (9 listed) | equal (16 listed) |
| B4 saved copies' keys unknown to the tables | none | none | none |
| B4 logged units unknown to the tables | none | none | none |

**No difference in B1.** Nothing stops the switch.

Counted besides (rule D9, the "before" side, the same in every run): saved copies whose answer counts differ from the
replay of the log: corals 4, fish 1, sea slugs 0; players whose board % or level the replay would move from their saved
copy's: corals 11 of 16 listed, fish 4 of 9, sea slugs 0 of 2. These follow the rules versions already out (the log is
the reference), not the id switch: they are the same with the switch off and on.

**The check finds a bug when there is one.** On this extract, a fault planted on the "after" side (the fish's genera
read as families in the kept rows; the sea slugs' species by scientific name read as by common name) made B1 fail for 6
of 9 fish players and 1 of 2 sea slug players, naming the units, and B3 and B4 fail too. `tools/studies/ree256/check.test.js`
holds the same on a synthetic extract.

## Limits (rule W11)

- The connector gives the tab's times to the minute: answers within one minute keep the tab's order, on both sides
  alike, so the comparison holds; the replays are not the live ones to the second.
- The statistics are made from the extract (no left-out players: that list is keyed by a secret salt; not the live
  Stats snapshot), frozen at the "before" side's for both replays. Only the corals' replay reads them.
- The sea slugs are ranked over their genera on the board (the units their apps send are a script property the extract
  lacks); the corals by the By genus units, the fish by their tree.
- No sea slug answer was logged in the scheme's form yet, so the real log does not exercise a new app's rows; §4 A3-A6
  cover them on synthetic data in #1714 and #1722.
- Achievements are derived by the app from the record B1 compares; they were not recomputed. §4 B5 (step 8) is not built.

## After #1722 merged (2026-12-03)

#1722 merged at 03:33 Manila; the Deploy log shows v256 deployed and answering at 03:35. The Answers tab then held
9,165 rows, the last at 2026-12-02 23:33: the 97 rows after the extract are all corals, so there is no fish row since the
switch, and no fish row in the scheme's form yet. The fish's check was run again on `main` with #1722 merged, after
Codex's findings on this PR: B4 now reads the surprise cards' rows and the saved surprise cards met, and the copies
without the RAs tab; a player one side does not replay, or a replay not made, fails the gate. Runs: the fish's switch
off then on, `b47d8924` against it, and the sea slugs' switch off then on. All three pass, with the counts above.

## Verdict

6a's check on a fresh extract is clean, and 6b's B1-B4 pass on the same extract with #1722's head. On these checks, 6b's
gate is met; its other conditions (CI, Codex, the review threads) are the integrator's to read on #1722.

## 6c (corals)

The gate of §3 row 6c ("6b live and its check clean"): §4 B1-B4 for the corals' switch, #1737 at `9bef0c00`, on a
fresh extract. Counts only: no name, no row (rule D2).

### What was read and run

- **The extract**: the sync sheet read through the Sheets connector, read-only (`get_values`, `get_spreadsheet`), on
  2026-12-03 at about 10:35 Manila: the Answers tab (9,231 rows, the first at 2026-11-01 19:54 as the connector formats
  it, the last at 2026-12-03 07:41), Progress data (19 saved copies), RAs columns A-F and H-J (19 accounts; the code hash
  not read) and the By genus header. Pseudonymised at once by `extract.js` (the map outside the repository); the raw
  replies deleted after the extract was written.
- **Since 6b's deploy (v256, 03:35)**: 66 rows, all corals; since the 6a/6b extract (23:16), 162 rows, all corals. No fish
  or sea slug row since either switch, and no row of the log holds an id in the scheme's form.
- **The code**: `main` at `aa0e6142` and #1737's head `9bef0c00`. `main`'s `core.js`, `core/*`, `Code.gs` and content files
  are those of #1737's base (`bc372896`): what merged since (#1726, #1741, #1745) touched none of them. The fish's and the
  sea slugs' switches are on in both, as on `main`. Three runs, all with `main`'s content files unless said:

| Run | Before | After |
| --- | --- | --- |
| Corals, #1737 | `main` `aa0e6142` (the corals' switch off) | `9bef0c00` (the switch on) |
| Corals, #1737 alone | `9bef0c00`, the corals' switch off (`SUBJECTS` without `scheme`) | `9bef0c00` as it is |
| Corals, #1737's content | `main` `aa0e6142` | `9bef0c00`, both sides reading `9bef0c00`'s content files (its `calibration-set.json`) |

A probe on the "after" side (run once, results unchanged) confirmed the corals' kept rows and replay records are
in the scheme's form there (`coral:genus:<Genus>`), so B1 compares two spellings, not one.

### Results

The same in all three runs:

| Subject | Rows | Players replayed | Answers replayed | Unit records | Saved copies | Copy keys checked | Log units checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Corals | 5,526 | 18 | 5,526 | 583 | 19 | 13,632 | 30,532 |
| Fish | 3,537 | 9 | 3,527 (10 surprise cards are not replayed) | 402 | 10 | 10,712 | 19,687 |
| Sea slugs | 168 | 2 | 168 | 33 | 2 | 662 | 936 |

| Check | Corals (6c: #1737) | Fish (not switched here) | Sea slugs (not switched here) |
| --- | --- | --- | --- |
| B1 replays equal after the key mapping, per unit and `~level`; row count and learned set | 18 of 18; mapped back 18 of 18 | (B2) | (B2) |
| B2 replays byte for byte | (B1) | 9 of 9 | 2 of 2 |
| B3 pooled statistics (`photos`, `gd`, `conf`, `mem`, `memn`, `fmt`, `skip`, ratings) | equal (1,636 photos, 944 pairs) | equal (2,820 photos, 1,534 pairs) | equal (163 photos, 169 pairs) |
| B3 holds | 0 differ | 0 differ | 0 differ |
| B3 board, every player by their replay: order, %, level | equal (16 listed) | equal (9 listed) | equal (2 listed) |
| B4 saved copies' keys unknown to the tables | none | none | none |
| B4 logged units unknown to the tables | none | none | none |

**No difference in B1-B4.** Nothing in them stops 6c.

Counted besides (rule D9, the "before" side, the same in every run): saved copies whose answer counts differ from the
replay of the log: corals 5, fish 1, sea slugs 0; players whose board % or level the replay would move from their saved
copy's: corals 12 of 16 listed, fish 4 of 9, sea slugs 0 of 2. They follow the rules versions already out, not the id
switch: the same with the switch off and on.

**The check finds a bug when there is one.** Two faults planted on the "after" side of the first run, each alone:

- **The corals' genera read as families** in the kept rows (Genus shown, Answered, Choices: `coral:genus:` written
  `coral:family:`): B1 fails for 18 of 18 players (mapped back 0 of 18) and names 92 unit differences; B3's statistics
  (`photos`, `gd`, `conf`) and board differ; B4 reports 45 logged units unknown to the tables. The fish's and the sea
  slugs' B2 stay 9 of 9 and 2 of 2.
- **One genus read as another** (`coral:genus:Favites` read as `coral:genus:Dipsastraea` in the same columns, both
  real units): B1 fails for 12 of 18 players, naming Favites "only before" and Dipsastraea's fields; B3's statistics
  (`photos`, `gd`, `conf`, the ratings) and board differ. B4 finds nothing, as expected: both ids are units. B1 and B3
  catch what B4 cannot.

### Limits (rule W11)

- **No answer from a switched app is in the log.** No fish row since v256 and no sea slug row since v253 (845 rows
  since 6a's deploy at 19:05, all corals), so the real
  log still holds no row in the scheme's form; the corals' rows after 6c will be the first. The synthetic tests of #1737
  (`tests/idswitchsheet.test.js`, then `idswitchcoralsheet`) and §4 A cover those rows.
- The second run (#1737 alone) turns the switch off by `SUBJECTS` only; #1737 also keys the corals' caches by the form,
  reads the summary's genera and writes the `By genus` header. The first run, `main` against the head, is the one that
  compares the script before and after as a whole.
- The check does not read back what the "after" script writes to the `By genus` tab, the summary or the caches, nor the
  Pages, Reports and Events tabs (6a's call: they keep the ids of before).
- The hold reads no unit id (Code.gs `hold_`: Expected, Right, Mode, Choices), so neither planted fault moved it; B3's
  hold check guards the rows each player is held on, not the ids.
- As for 6a and 6b: the tab's times to the minute (the same on both sides); the statistics made from the extract (no
  left-out players, not the live snapshot), frozen at the "before" side's; the sea slugs ranked over their genera on the
  board; achievements not recomputed; §4 B5 (step 8) not built.

### Verdict

6c's B1-B4 pass on a fresh extract with #1737's head `9bef0c00`, and a planted fault makes them fail. On these checks,
6c's gate is met; its other conditions (CI, Codex, the review threads, the sheet version at merge) are the integrator's
to read on #1737.
