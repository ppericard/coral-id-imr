# The player state refitted with one shared drift and the photo parts, switched on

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
- **Read and not served**, since no decision covers them: the fish's photo memory and computed guess. Neither passes.

Pierre, 2026-12-11 21:55 Manila, after the build was put to him (his words as the integrator relayed them):

- **The switch**: «oui, on met le recalage en jeu à partir du moment où ça marche bien.»
- **Levels that move**: «On s'en fout que le niveau des joueurs qui ont un historique bouge et diminue. … La règle
  c'est que le jeu il est en mode alpha, donc c'est pas grave si ça bouge … quand je dis que c'est punitif et faux …
  c'était pas du tout le bon contexte. Donc non, s'il faut recalculer les niveaux de l'ensemble des joueurs qui ont
  un historique, on recalcule l'ensemble des niveaux. Et du coup, on le recalcule depuis le début si on peut.»
- **The scale**: «Le niveau, il faut qu'il soit normalisé correctement. Pas juste parce qu'on a peur que ça descende.
  Ça c'est un mauvais argument pour changer l'échelle des niveaux. Donc les niveaux, il faut qu'ils soient définis
  de manière objective et mathématique, sans devoir être influencés par ce que les anciens joueurs avaient vu.»
- **The size of the models**: «pour l'instant, l'histoire du coup du poids qui est envoyé à l'app, on s'en fiche …
  ce qui va peser le plus envoyé à l'app, c'est les photos. C'est pas le modèle.» And: «la difficulté par photo des
  poissons, on met tout.»

What follows from them:

- **Switched on.** `core.js` `STATE_REFIT` is true: each subject's rules end with a version that names its refitted
  model (`RVS` 21, `FISH_RVS` 13, `SEASLUG_RVS` 10, `msg: null`). The sheet serves those models (`STATE_REFIT_`,
  `stmNow_`) and keeps the models of before beside them.
- **The readers' scale is defined from the model, the same way for every subject** (the note's section 17.1,
  written before its numbers were computed): a level is the log-odds of a right answer, luck aside, on the subject's
  median photo in the standard question. The typical level a model serves is how far its pooled mean stands above
  that photo: corals 0.8375, fish 1.2767, sea slugs 1.1654 (before, the median level of the players of 2026-12-08:
  0.5712, 1.591, 0.6328). Where a new player starts stays the model's own pooled mean.
- **A scale pinned on the players' present levels was built earlier that evening and is undone** (the note's
  sections 14.1 and 15.1 keep what was measured). The integrator had asked for it on a reading of Pierre's 14:22
  words, «hyper punitif (et faux)», that Pierre set aside at 21:55.
- **Every level is recomputed from the start of each history**: a replay kept under the rules of before is never
  reused, and the sheet replays every row of a player since their own reset from an empty record (the note's
  section 18.4).
- **The fish keep their 5,954 photo nodes.**

## Consequences

- At the switch (the note's sections 9, 15.2 and 18): the fish's band goes from about ±127 points to ±72 and a miss
  moves a settled level far less. The levels shown read lower in the median, by 14 points for the corals (from −66
  to +9) and by 58 for the fish (from −103 to +34). A new player reads 1168 points in the corals (1114 before), 1255
  in the fish (1318), 1233 in the sea slugs (1127). The corals' band stays too sure (89 forecasts in 100 inside, 90
  under the numbers of before; REE-506). The `?stm=1` reply grows from 17 KB to 398 KB.
- The draw's photo ratings sit off the model's scale (the note's section 18.3): it serves the corals' and the fish's
  photos a little easier than it aims at, the sea slugs' a little harder, until the ratings are derived again or the
  draw reads the model (REE-492).
- Going back after the switch is a further rules version that names the models of before, never a version taken
  away (the note's section 18.5).
- Under a model that starts a photo from its descriptors, the sheet's replay reads the subject's game file for the
  photo records (`core.js` `statePmFiles`); under any other it reads what it did.
- The first-launch priors are read from the model being built (`served.js` `prOf`): a refit moves the pooled mean,
  and the priors with it.
- No new reply field, so no gate (rule D4). A device reads a model only when its rules version names it.
- The checklist of the agreed engine is the note's section 12: five agreed parts are still missing, each with its
  issue (REE-496 to REE-500).
