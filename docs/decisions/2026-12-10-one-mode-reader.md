# One mode reader: every reader of an answer's mode flags goes through core.js modeFlags

Date: 2026-12-10. PR: #1876. Rules or docs touched: D3, D4, D5, S1, L11; spec/sync.md "Mode", spec/quiz.md; REE-421.

## Context

An answer's mode carries its game and its flags (`|t`, `|kN`, `|x`...). About eight places parsed them, each with
its own regex, in the core, the sheet script, the Analyses, the admin and the tools. They disagreed: the guess rate
read `|kN` only at the end of the mode, the scorer anywhere, so an exam question logged `quiz|k3|x` was scored with
1/3 and rated by the sheet's photo Elo, trust test, format fit and hold with 1/4 (REE-421, area 1, P1 #2).

## Decision

Pierre, 2026-12-10 06:39 Manila: «Ce principe d'avoir un module pour une chose, quel que soit finalement le langage
de code, moi j'aimerais qu'il soit appliqué partout … Les bonnes pratiques, c'est jamais de copier du code pour faire
la même chose à un endroit différent». 06:49: «ok, commence à corriger les bugs P1 du moteur».

- `core.js` `modeFlags` (`core/mode.js`) is the one reader of the flags, wherever they stand; `kOf`, `guessOf`
  (1 / `kOf`, 0 typed), `fmtOf`, `findMode`, `contrastQ` and `fmtCell` are built on it.
- The sheet calls it through `CORE_`; the Analyses Worker loads `core.js` with `importScripts`; the app, the admin and
  the tools call it; a Python tool reads what a JS tool computed with it.
- How a flag is read (a whole token, `|kN` with its number as written) is the integrator's call, easy to correct.

## Consequences

`tests/modeflags.test.js` fails on a pattern on the flags anywhere but `core/mode.js`. The sheet's pooled statistics
move a little on `…|kN|x` rows (measured in #1876); players' levels and progress do not (no rules version: the
replay's scorer already read `|kN` anywhere). The sheet script takes a new version (rule D3), with no gate (rule D4).
