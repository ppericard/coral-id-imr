# The player state refitted with one shared drift and the photo parts, built switched off behind one switch

Date: 2026-12-11. PR: #1911. Rules or docs touched: L11, L12, S1, D3, D4, D5; LEARNING.md "The player state"; the note
[2026-12-11-engine-refit.md](../reviews/2026-12-11-engine-refit.md); REE-478, REE-485, REE-494, REE-438, REE-481.

## Context

A first run of this refit, on the morning of 2026-12-11, estimated the drift (the state's process noise: how far a
level may move between two answers) with each player weighing the same. For the corals two players of 15 carried a
value ten times today's, and the photo memory fell to nothing (the note, sections 0 to 6). Pierre asked why, and
three things followed the same day:

- REE-485's study (#1922): the difference between corals and fish is the weighting. With each answer weighing the
  same, both subjects give about 0.0001.
- REE-494's study (#1925): the photo's prior knowledge, dropped when the state was switched on, was built switched
  off and passed in the offline fit.
- The study tools now read one extract, linked by player (REE-481, #1908).

## Decision

Pierre, 2026-12-11, Manila time:

- 18:21, on one drift shared by every subject, each answer weighing the same, after the integrator explained that
  the drift says how fast a person's level changes: «Aaaaah. Ok alors».
- 18:17, «oui» to «Pour juger le guess et les éléments suivants, on ne compte que les joueurs ayant au moins 100
  réponses ?».
- 15:06 to 15:08, on the photo's prior knowledge: «Je croyais qu'on avait gardé notre a priori dans notre nouveau
  moteur bayesien???» … «oui!».
- 13:36: «Le moteur doit fonctionner pareil partout».

And before: the corals' photo memory, 2026-12-08 07:39, «Ok pour b»; the corals' computed guess, class rates only,
2026-12-10 06:46, «ok pour ta recommandation»; levels recalculated silently while the app is in alpha (2026-12-10).

What is built:

- **The refit**, on the whole log by player: one pair of process noises for every subject (0.000125 for the level),
  the corals' photo memory kept and estimated again, a difficulty per photo for the corals and the fish, the fish's
  descriptor prior, the corals' computed guess. Each part passed the fit's gate on players left out, judged on the
  players with 100 judged answers.
- **Switched off.** The sheet serves today's models. The refit's models are held beside them (`STATE_REFIT_`), and one
  constant, `core.js` `STATE_REFIT`, appends the three rules versions that name them (`RVS` 21, `FISH_RVS` 13,
  `SEASLUG_RVS` 10, `msg: null`). Switching it on is Pierre's decision, asked on the PR.
- **Read and not served**, since no decision covers them: the fish's photo memory and computed guess. Neither passes.
- **The corals' scale pinned on the present levels** (the note's sections 14.1 and 15.1). As first built, every
  coral level shown read 44 to 119 points lower at the switch, from where the scale was pinned and not from the
  players. Pierre, 2026-12-11, on his fish level falling after a few wrong answers: 14:22, «hyper punitif (et
  faux)»; 14:24, on how a level should behave, «La seule raison qui ferait tomber un niveau réel, c'est le temps
  entre les moments de pratique». His words were about another fall. The integrator read them as covering a drop that
  comes from the scale, and asked for it to be settled before the switch is put to him. Four ways of pinning the
  scale were declared with their choice rule before their rows were read. The one built moves the corals' typical
  level alone (0.5712 to 0.9087): the median level shown does not change, each of the ten players stays inside
  their own band, and a new player starts at the model's own pooled mean. The fish and the sea slugs keep today's
  typical level.

## Consequences

- Nothing changes for players until the switch.
- At the switch (the note's sections 9, 13 and 15): the fish's band goes from about ±127 points to ±72 and a miss
  moves a settled level far less; the coral levels shown keep their median (from −52 to +23 points, each inside its
  band) and a new coral player starts 0.34 logit higher against the photos; the corals' band stays too sure (89
  forecasts in 100 inside, 90 under today's numbers); the `?stm=1` reply grows from 17 KB to 398 KB.
- Under a model that starts a photo from its descriptors, the sheet's replay reads the subject's game file for the
  photo records (`core.js` `statePmFiles`); under any other it reads what it did.
- The first-launch priors are read from the model being built (`served.js` `prOf`): a refit moves the pooled mean,
  and the priors with it.
- No new reply field, so no gate (rule D4). A device reads a model only when its rules version names it.
- The checklist of the agreed engine is the note's section 12: five agreed parts are still missing, each with its
  issue (REE-496 to REE-500).
