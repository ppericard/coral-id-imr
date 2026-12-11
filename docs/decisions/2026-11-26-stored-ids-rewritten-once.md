# The stored unit ids are rewritten once into the scheme: built held, run by hand after a checked backup

Date: 2026-11-26. PR: #1939. Rules or docs touched: docs/spec/sync.md "The stored ids rewritten once", docs/BACKUP.md "The id rewrite", tools/studies/ree256/README.md, rules W3, D1, D7.

## Context

Every subject's units are spelt `subject:rank:Key` since the three switches (REE-256, steps 6a to 6c). The sheet still stores what was written before them in the ids of before the scheme: the older rows of the answer log, the Reports and Cards tabs, saved copies not saved since. It translates them at every read. The switch ends only when no code translates one spelling into the other, so those records are rewritten once, and the readers of two spellings go afterwards. The rewrite changes every player's rows and saved copy, and a code revert does not undo it.

## Decision

- The rewrite, after a backup. Pierre, 2026-11-26 17:18 Manila, to "after a 14-day window and an Answers backup to pCloud, the log, Reports cells and saved copies rewritten once": «ok pour les 2» (REE-256; docs/ANSWERS.md).
- Everything, now. Pierre, 2026-12-11 21:55 Manila: «il faut que ça soit les nouveaux identifiants partout pareil. … C'est on bascule tout vers le nouveau format, point. Tout ce qu'ils utilisent. On fait pas de choses à moitié.» The integrator's readings of these words, recorded on REE-256 the same evening: the rewrite goes ahead with its backup; the Cards tab is rewritten with the rest; the 14-day window is not waited for, because a gate at the sheet makes an old app update instead of being answered in its own spelling.
- Bare coral addresses in logged rows take `coral/` in the same pass: rule W3 (migrate the data once, in the data itself), after Pierre, 2026-12-01 13:45 Manila, on old addresses: «En alpha on s'en fout de perdre des anciens liens».
- The integrator's brief for the build: held (it never runs on its own; an explicit run after the gate is live and a fresh backup is checked), resumable, idempotent, a dry run that only counts, an inverse map kept with the backup, a report's subject from its page, its photos, then the registry, an unattributable row left as it is and counted.
- Choices made while building, not decided with Pierre, each without effect on a player and each undone by the journal or the backup:
  - the run is two functions run by hand in the Apps Script editor, and its key is a script property naming the script's version and the backup file checked;
  - "the gate is live" is read from the script's own Cards writer;
  - only the Replayed rows still in an old spelling are dropped;
  - the genus map of a page summary is left while the script itself keeps genus names there;
  - a Suggested genus, a text the player typed, moves only when it is exactly a unit's old id that the registry lists;
  - a saved copy's revision is not raised.
- Asked of Pierre in the PR, not decided here: the journal as a new tab of the sheet (`Ids rewritten`). The tab is made only by the run, which needs his hands.

## Consequences

- `tools/sync/src/once.gs` holds the rewrite between its `unitids-rewrite` markers: `unitIdsCheck` (the dry run) and `unitIdsRewrite` (the run). Installing the script changes nothing in the sheet.
- A run stores what the script's readers compute today, so no replay, hold, statistic or board moves (`tests/idrewrite.test.js`; `tools/studies/ree256/rewrite.js` on an extract).
- The steps of a run, and how to undo it, are in docs/BACKUP.md "The id rewrite". The backup made right before the run is the way back.
- It rules out: a run by the trigger, a run without a named backup, a run before the script writes its new rows in the scheme.
- Afterwards the script can read one spelling (the plan's next step), and the rewrite itself leaves the script with the readers.
