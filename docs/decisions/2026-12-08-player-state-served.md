# The player state served and read everywhere, its switch still off

Date: 2026-12-08. PR: #1837. Rules or docs touched: L1, L10, L12, S1, D3, D4, D5, D8, D9; LEARNING.md "The player state", spec/model.md, spec/sync.md; REE-395.

## Context

PR 6 put the player state in the core and its photo memory followed (#1834), both switched off. The note's section 6
listed what must exist before any switch: the model served by the sheet behind a version gate, the readers of the
ability on the state's scale, the record's state through the merges and the lighter saves, the photo part for the
corals. This record is that plumbing. A later small PR turns the switch on, once the response time's own part (REE-406)
has merged.

## Decision

Pierre, 2026-12-08, Manila:

- 05:21, «ok, construis la mémoire photo puis active les deux».
- 07:39, «Ok pour b»: the corals' photo memory without its shrinkage.
- 05:28, on the level: «est-ce qu'on utilise toujours le format des Elo … je suis ouvert à des modifications».
- 05:28, on the first-launch answers: «on peut très bien faire démarrer justement à des niveaux différents, toujours avec
  une grande incertitude».
- 05:28, on the sea slugs: «J'ai du mal à voir qu'est-ce qui justifierait de ne pas utiliser le nouveau moteur pour les
  limaces de mer».
- 05:28, on the response time (the integrator's summary of his answer, not his words): it stays a dimension of the
  engine; its own part is a separate PR, and today's weight stays until that part replaces it.

What is built, the switch off:

- **The switch is a rules version** (rule D5): a subject scores with the state from the entry of its list that says
  `state: true` (`core.js` `rvState`, `stateOn`), which also replays every player's log under it (rules D8, D9). No entry
  says so. The entries planned: `RVS` 19, `FISH_RVS` 12, `SEASLUG_RVS` 9, each naming the model's version (`sv`).
- **The sheet serves the model** (rule D4): `Code.gs` `STATE_MODEL_`, generated from the studies, on `?stm=1`, which
  the app asks only while a subject's rules switch the state on and only from the script of `core.js` `STATE_SHEET`;
  no other reply changes. Every replay of a log
  takes it under such a rules version (`core.js` `stateFor`): the sheet's, the leaderboards', the device's answers on
  top, the admin's.
- **Every reader through one map.** The readers keep the photo ratings' scale, where today's Elo lives; the state's
  value x reads there as t0 + (x − c) / k (`core.js` `stateLv`), written into `th`. The level shown is Elo-type:
  1000 + 200 t0 + 174 (th − t0) (`core.js` `eloShow`; 400 / ln 10 points per logit), so a typical player shows what a
  typical player shows today.
- **The first-launch priors**: one root start per answer, estimated from the devices that gave it with shrinkage, the
  root's spread as its variance (`M.pr`).
- **The sea slugs** start from the corals' and the fish's pooled spreads, the coarser level above, until their own
  answers estimate them.
- **The response time** weighs no state step: the state is switched on with the time observed and its links to the
  ability at 0 (Pierre, 2026-12-08, REE-406 Q1: «ok»), so today's `rtWeight` stays on the Elo's steps only. The room
  for the time's part: a weight handed in as `q.st.w` (`core.js` `stateScore`, `stateStep` w: a weighted likelihood).
- **The record's parts** (`st`, `sm`, `sc`, `sv`) go through the two merges, the adoption of a replay and the lighter
  saves.

Chosen while building, the integrator's call to check (each easy to correct while the switch is off):

- The readers stay on today's scale and read the state through one map, rather than each reader rewritten on the
  state's logits: the draw compares the ability with the photos' Elo difficulty, which the state has no part for yet.
- t0, the baseline that keeps today's typical values, is measured: the median level of the devices that show one.
- The corals' points are 174 per logit of the photo ratings, so 148 per logit of their state (its logits are the
  memory's k = 1.17 of those).
- The spread within an answer for the priors' shrinkage is the fit's player spread, after a first run with the
  devices' own spread gave means of one or two devices (the study's README has both).
- The sea slugs pool every part of the coarser level, their root's mean included, with equal weight per subject.
- A smaller fault's size (`PART`) still weighs no state step, as PR 6 left it: not part of Pierre's answer of 05:28.
- A memory's key is the photo's observation, an iNaturalist address shortened to `i` and its number.

## Consequences

- Nothing changes for players, the sheet's numbers or the leaderboards while no rules version says `state: true`:
  `tests/statesrv.test.js` replays through the plumbing to the same bytes. The sheet script changes, so it takes a
  version at merge (rule D3); the app's reading of the model is gated (rule D4).
- [measured, 2026-12-08] The priors rest on 5 coral devices and 3 fish devices with a readable first answer: their
  means differ less than their noise, so every answer starts at the pooled mean for now (the study's README).
- A refit of a model is a new rules version naming its version, so every player is replayed with what the sheet serves.
- The photo memory adds one part per observation met to the global level's record: a lighter save sends that record
  whole at each save (about 14 KB for 400 observations). Since then (REE-395, the integrator's call), a script from
  `core.js` `DZ_SM_SHEET` on is sent only the observations that changed or went (docs/spec/sync.md "Lighter saves on
  slow lines").
- Specified in [LEARNING.md › The player state](../LEARNING.md#the-player-state) and
  [tools/studies/ree395/switchon/README.md](../../tools/studies/ree395/switchon/README.md).
