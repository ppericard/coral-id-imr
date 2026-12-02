# The sea slugs' units are spelt subject:rank:Key; the device moves its ids once, the sheet translates for good

Date: 2026-12-01. PR: #1714. Rules or docs touched: docs/spec/sync.md "Unit ids in both forms", docs/spec/data.md "Unit ids and the registry", docs/spec/storage.md "Moving data written under older names", docs/spec/subjects.md, docs/spec/answer.md "Record formats", docs/reviews/2026-11-23-one-id-scheme.md §5, rule W3.

## Context

The one id scheme plan (REE-256) moves every subject's unit ids to `subject:rank:Key`, one subject at a time. Step 6a switches the sea slugs. Two questions beyond Pierre's earlier answers were the device's own stored ids (rule W3 allows no permanent dual read) and what the sheet does with old ids it receives.

## Decision

- The migration through a rules version of no rule change, replayed silently, the sea slugs first: Pierre, 2026-11-26 17:18 Manila, «ok pour les 2» (plan §0, §2.2).
- The sheet translates the old ids it receives, for good: Pierre, 2026-11-27 ~08:43, «oui» (unchanged).
- The device: at 13:15 on 2026-12-01 he said «ok» to "both for good" (the app moving its stored ids at every start, no end date). At 13:48 he changed it: «oui» to the option that follows rule W3, **the app moves the ids stored on the device once, at start-up, then no longer reads the old form** (a one-time migration like `migrateRoutes`; REE-369). The 13:48 answer replaces the 13:15 one (docs/ANSWERS.md, plan §5).
- Integrator's calls, easy to correct, no effect on a player: `idKept`/`idAsk` as the one pair of functions the sheet uses (`idIn` stays the admin's and the tools' form); the cache keys' mark `~s` for a switched subject; the Reports tab, the live game's question and the admin's reads keep the old ids; a leaderboard unit takes 64 characters.

## Consequences

- `SUBJECTS` seaslug `renamed.scheme` is the switch (rule S1: data, no per-subject code); `SEASLUG_RVS` v7; record format 2 for the subject's answers.
- The sheet keeps and computes the sea slugs in the scheme, reads every older row as the scheme's, and answers an app in the form it names (`idform`); the corals and the fish are untouched until their steps (6b, 6c).
- The device moves its stores once (`core.js` `idsMove`, marked in `reefid-ids-moved` only when every store reads back moved); the old form is never read from the device again.
- Specified in docs/spec/sync.md, data.md, storage.md, answer.md; tests: `tests/idswitch.test.js`, `tests/idswitchsheet.test.js`, `tests/idswitchdevice.test.js`.
