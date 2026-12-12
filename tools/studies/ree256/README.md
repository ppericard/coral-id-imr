# REE-256: the switch's check on a real extract (§4 part B)

Read-only tools for the gate of each id switch of [REE-256](https://linear.app/reef-id/issue/REE-256): the design note's
§4 part B ([docs/reviews/2026-11-23-one-id-scheme.md](../../../docs/reviews/2026-11-23-one-id-scheme.md)), run on a
pseudonymised extract of the sync sheet before a switch's PR merges (step 6b waits for 6a's check clean, 6c for 6b's).
They change nothing in the app, the sheet or the rules and send nothing anywhere. The results:
[docs/reviews/2026-12-02-ree256-switch-check.md](../../../docs/reviews/2026-12-02-ree256-switch-check.md).

**Inputs, private (rules D1, D2, L12).** The integrator, or an agent it names, reads the sync sheet read-only through the
Sheets connector: the Answers tab (columns A to AC, in slices), Progress data (the saved copies), RAs columns A to F and
H to J (never G, the code hash) and the By genus header. The replies stay in a new folder outside the repository, are
pseudonymised by `extract.js` at once and deleted after the run. Nothing private is committed, and no test reads the sheet.

| File | What it does |
| --- | --- |
| `extract.js` | The connector's replies into one extract, each name replaced by P1, P2… (one per name whatever its case, a `~anon `/`~deleted ` prefix kept); the map in a file apart, for the integrator only |
| `check.js` | B1-B4 on the extract: the sheet's own script (`tools/sync/Code.gs` and its embedded `core.js`) of two checkouts on the in-memory sheet of `tests/gas.js`, the same rows on both sides, the pooled statistics frozen at the "before" side's |
| `rewrite.js` | B5, the one rewrite of the stored ids ([spec/sync.md](../../../docs/spec/sync.md#the-stored-ids-rewritten-once)) on the extract, before it runs on the sheet: the script's own pass on the in-memory sheet, every replay, hold, statistic and board compared before and after; `invert` applies a run's journal (the `Ids rewritten` tab) to the tabs of a backup or an extract |
| `fixture.js` | The made-up extract the two test files share |

    node tools/studies/ree256/extract.js <raw dir> <extract.json> <map.json> [--delete-input]
    node tools/studies/ree256/check.js <extract.json> --switched fish --before <main worktree> \
        --after <PR worktree> --files <main worktree> --out <result.json>
    node tools/studies/ree256/rewrite.js <extract.json> [--root <checkout>] [--files <checkout>] [--out <result.json>]

With `--before` alone, one checkout is both sides, the switch turned off on the "before" side (its `SUBJECTS` `renamed`
without `scheme`, as `tests/idswitchsheet.test.js` models the script before the switch). `--files`: the checkout whose
content files both sides read in place of GitHub main. The printed summary holds counts only; `--out` (outside the
repository) adds each pseudonym's differences.

**What it computes, per side, for every subject the sheet replays and every player with answers in it:** the replay
(`replay_`, from the reset and first-launch answer in the player's saved copy, an app at rules version 0), the hold
(`hold_`), the pooled statistics (`stats_`), and the board (`board_`) twice: as the saved copies say, then with every
copy behind the rules so each player is ranked by their replay (rule D8). A subject ranked neither by a tree nor by the
summary (the sea slugs) is ranked over its genera, standing in for the units its apps send (a script property the extract
lacks).

**The checks.**
- **B1**, the subject switched: each replay record equals the one before with its keys mapped (`core.js` `unitIn`: the
  entry table, then the alias table), per unit and for `~level`, with the same row count and learned set (`mx`); mapped
  back (`idDown`), as an app that does not name the subject gets it, it equals the one before too.
- **B2**, the others: replays and holds byte for byte the same.
- In B1 to B3, a player that only one side replays is a difference.
- **B3**: the pooled statistics (`photos`, `gd`, `conf`, `mem`, `memn`, `fmt`, `skip`, the ratings) equal after the
  mapping; each hold equal; the board's order, % and level equal.
- **B4**, after the switch: every unit key of every saved copy (progress and its `conf`, `off`, `fc`, `fo` maps, the
  first-meeting cards, the custom quiz, the surprise cards met) and every unit the log names (Genus shown, Answered,
  Choices, a duel's Mode, Offered; a surprise card's row too, which the replay leaves out) is a unit of its subject
  through the tables, or a known non-unit key (`~level`, a `_` feat). The copies are read without the RAs tab too.
  A replay not made on either side fails the gate. Counted besides:
  rows, players and copies per subject; copies whose answer counts differ from the replay; players whose board % or
  level the replay would move (rule D9).

**What it does not reproduce.** The tab's times as the connector formats them (to the minute: answers in one minute
keep the tab's order, the same on both sides); the statistics' left-out players (the Stats excluded tab is keyed by a
secret salt) and the live snapshot (the Stats tabs), so the corals replay with statistics made from the extract; the
achievements, which the app derives from the record B1 compares.

## B5: the one rewrite, checked on the extract before it runs on the sheet

`rewrite.js` puts the extract three times into the in-memory sheet, under the script of `--root` (default: this
checkout): as it is; rewritten by the script's own pass (`Code.gs` `unitIdsPass_`: a dry pass, the run, a second dry
pass); and rewritten with the readers of two spellings turned off (`core.js` `idRowKept` and `renameUnits` given the
identity, as the script will be once it reads one spelling). On each it computes what `check.js` computes (the replay
of every player and subject, the hold, the pooled statistics, the boards), the statistics frozen at the first sheet's.

**It passes when:** the dry pass counts what the run then writes; the pass after the run finds nothing left; every
replay, hold, statistic and board of the second and third sheets equals the first's, byte for byte (`check.js`
`judge` with no subject switched: its B2 on every subject); no unit cell of the rewritten Answers tab and no unit key
of a rewritten saved copy is left in an old spelling; and the journal gives back every cell it lists (`invert`) but
those it marks `backup`. It exits 1 otherwise. Printed: counts only.

**What it does not cover.** The extract holds the Answers tab, the saved copies and the By genus header. The Reports,
Events, Cards and Pages tabs, the stored board units and the Replayed tabs are not in it: the dry run on the sheet
itself (`unitIdsCheck`, read from the Deploy log) counts those, and `tests/idrewrite.test.js` checks them on made-up
rows. The pass is called itself, not `unitIdsRewrite`: the key and the gate protect the real sheet. After the run on
the sheet, a fresh extract through `rewrite.js` must find nothing to rewrite and no old spelling.

Tests: `node --test tools/studies/ree256/check.test.js` (synthetic extract: the pseudonymiser, a clean switch, a planted id bug found, an
unknown copy key reported) and `node --test tools/studies/ree256/rewrite.test.js` (the rewrite on the same extract, a
planted wrong spelling found, a journal applied back). They live here, not in `tests/`: the unit suite does not run
them (REE-471), so run them with the study.
