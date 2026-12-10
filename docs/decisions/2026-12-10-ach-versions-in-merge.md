# Achievement versions in a merge: a version-aware merge with explicit states and one recount owner

Date: 2026-12-10. PR: #1873. Rules or docs touched: W27, S1; REE-426, REE-454; core/merge.js SAVED_MERGE ach,
core/achievements.js mergeAch, progress.js achMerge, achMigrate, achPending.

## Context

PR #1873 put one merge table in front of every merge of a player's saved keys: the admin's merge of two accounts, a
device's sync and a sign-in (REE-426; Pierre, 2026-12-10 06:57 Manila: «oui, corrige la fusion pour garder les succès
des deux»). Codex then found five problems in a row on one part of it: how a merge treats the version (`_v`) of the
achievement records it joins. Under rule W27 that part left #1873 (its PR number above until this branch has its own).
#1873 keeps the table, and its achievement rule is the device's `mergeAch` as main has it, on all three paths. That
fixes the reported bug for records of the current version.

**The need:** on every merge path, no achievement is lost or wrongly kept because of a record's version.

**The test table (the Codex cases on #1873; each runs through the three paths):**

| # | Case | Wrong today or in a former attempt | Expected |
| --- | --- | --- | --- |
| 1 | current into absent (thread 4866357318) | the result has no `_v`; a version-3 device drops every achievement | the current record, its `_v` kept |
| 2 | current into older (thread 4866580937) | labelled older; a version-3 device drops the current awards | a current record; the older side's awards recounted |
| 3 | populated unversioned into current (thread 4866904655) | labelled current, never recounted; retired awards survive | its awards recounted, never kept as they are |
| 4 | a second recount before `achPending` (thread 4866904642) | `ACHOLD` replaced; the held dates lost | the held awards merged, their earliest dates kept |
| 5 | absent side against a present one, legacy values included (thread 4866357322, the board) | fixed on #1873 | stays fixed: a regression row |

## Decision

The integrator's call (W27, after five findings): a restart from one model, built on its own branch
(`claude/ach-versions-in-merge`), its PR opened after #1873 merges.

- **Explicit states.** Each side of an achievement merge is one of: absent (no record), empty (`{}` or only `_v`),
  populated-unversioned (achievements, no `_v`), older (`_v` < `ACH_V`), current (`_v` = `ACH_V`). One core function
  classifies a record; no merge reads `_v` any other way.
- **What the merge does.** The current achievements of both sides join as `mergeAch` joins them (earliest date, best
  run, feats); the result is always labelled `ACH_V`. The achievements of a populated-unversioned or older side never
  enter the record as they are: they become held awards, `{subject: {id: date}}`, the form `ACHOLD` already has, and go
  to the recount. Absent and empty sides bring nothing but feats.
- **One recount owner.** One function owns the recount: it merges held awards into `ACHOLD` (union, earliest date per
  id) and never replaces it, and `achPending` empties it subject by subject once that subject's data is in. `achMigrate`
  goes through the same owner.
- **Where held awards travel.** On a device, `ACHOLD`. On the admin's merge of two accounts there is no device: the
  merged record must carry them to the account's next device in a form every device reads. This is a data format other
  code will follow, so it waits for Pierre before it is built (AGENTS.md: costly to undo).

## Consequences

- `core/merge.js` `SAVED_MERGE` ach calls the version-aware join; `progress.js` `achMerge`, `achMigrate` and
  `achPending` share the recount owner; the device's sync and the sign-in follow with no code of their own.
- `tests/savedmerge.test.js` runs the table above through the three paths, and the real `achMigrate` and `achPending`
  on the device's recount.
- Open: how held awards travel from the admin's merge to the account's next device (above), for Pierre.
