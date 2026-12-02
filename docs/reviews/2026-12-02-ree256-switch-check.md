# The id switches checked on a real extract: §4 B1-B4 for 6a and 6b (2026-12-02)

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
of 9 fish players and 1 of 2 sea slug players, naming the units, and B3 and B4 fail too. `tests/ree256check.test.js`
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
