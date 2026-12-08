# The player state switched on for the corals, the fish and the sea slugs, by one rules version each

Date: 2026-12-08. PR: #1846. Rules or docs touched: L1, L10, L11, L12, S1, D3, D4, D5, D6, D8, D9; LEARNING.md "The player state"; tools/studies/ree395/switchon/README.md; REE-395, REE-406.

## Context

The engine rewrite's player state was built switched off (#1831), with its photo memory (#1834), the plumbing that
serves the model and reads it everywhere (#1837), the light save (#1841), the response time's joint update (#1842),
its served time block (#1843), the T3 replay that judged it (#1844) and the replay inputs the game gives it (#1845).
The switch is a rules version (rule D5): this record is that step.

## Decision

Pierre, Manila:

- 2026-12-07 20:49: the engine rewrite's PRs 1 to 10 approved.
- 2026-12-08 05:21, on PR 6's switch-on questions: «ok, construis la mémoire photo puis active les deux» (the corals and
  the fish; the photo memory is #1834).
- 2026-12-08 05:28, on the sea slugs: «J'ai du mal à voir qu'est-ce qui justifierait de ne pas utiliser le nouveau moteur
  pour les limaces de mer». They switch on too, from the pooled model (#1837).
- REE-406 Q1, 2026-12-08: «ok»: the state is switched on with the time observed and its links at 0, each link switching
  on only where its test passes. His view on Q2 is not a decision: «une question juste reste une question juste, sauf si
  on est dans un mode time attack». No player-side link has a `decided` text in the model, so none moves.

What is switched on: `core.js` `RVS` 19, `FISH_RVS` 12 and `SEASLUG_RVS` 9, each `state: true`, `msg: null`, with `sv`
the version of the model the sheet serves today (`mcq3aw4`, `m13pdeql`, `m1f46p06`). Every player's log is replayed under
the state at their next sign-in, load or save, and the leaderboards with it, silently (rules D5, D6, D8, D9).

The integrator's calls (easy to correct):

- **The way back is a further rules version.** `core.js` `rvState` reads the last entry of a subject's list that says
  `state` either way, so an entry with `state: false` switches the state off again and replays every player under the
  Elo (before, an entry could only switch it on).
- **No gate** (rule D4): the app reads the model only from the script of `STATE_SHEET`, its time block from
  `STATE_TIME_SHEET`; a device without the model scores with the Elo and adopts no replay made under the state.
- The sheet reads a subject's content file once more for the state's photo records (`statePm_`, cached 6 hours).
- The admin shows a player's Elo as the app does (rule S1, one mapping): `admin.js` `eloNum` reads `core.js` `eloShow`
  on the subject's served model's scale while its rules switch the state on and the model is in, else 1000 + 200 × level
  as before (the Players page's journey, the genus medians, the one-tap level bands, the titles and the help).

## Consequences

- [measured, 2026-12-08, Answers rows 4268 to 11816, `tools/studies/ree395/switchon/levels.js`] The level players see
  (from 200 answers in a subject) changes once. Corals, 7 devices: median −32 points, largest drop −71, largest rise +73
  (3 down by 50 or more). Fish, 3 devices: median +16, largest drop −90, largest rise +67. Sea slugs: no device sees a
  level yet. The progress % does not move (0 points for every device). Devices that played before the Device column
  start cold in both replays, so these are differences between the two rules on the same rows, not the levels shown.
- An Elo achievement already earned is kept; a rise may earn one.
- The tests run the sync code with the served models held (`tests/stm.stub.js`); `tests/stateon.test.js` checks the
  draw's ability, the aim, the level shown, the board, first launch and an earlier fit's model on the real served
  models.
- To switch it off: append to each subject's list an entry `{v: next, at, why, msg: null, state: false}`, run
  `python3 tools/sync_core.py --fix`, add the sheet changes file (rule D3).
