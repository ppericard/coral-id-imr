# Coral ease grid: the pose, whole and key-character lines follow the view, with one mushroom-coral line

Date: 2026-12-11. PR: #1934. Rules or docs touched: judging/GRID.md, judging/BRIEF.md "Ease: 1 to 5", docs/ANSWERS.md.

## Context

The coral grid ([2026-12-03 record](2026-12-03-coral-ease-grid.md)) asked a close-up for "readable corallites" and a
mushroom coral, in any view, for "one whole polyp from above". A mushroom coral is one polyp, so its close-up is a zoom
on the septa, not a view of corallites; and several genera are read on valleys, ridges or large septa, not on separate
corallites ([the 2026-12-04 research note](../reviews/2026-12-04-fungiidae-zoom-levels.md)). The mushroom corals and
those septal and valley genera were held out of the judging pass (#1929) until the grid was settled (REE-386).

## Decision

Option 1 of the note's proposal: the coral pose, whole and key-character lines are written by view, with no family
exception (rule S1). The colony view asks for the whole colony, or the whole mushroom coral, its growth form readable.
A close-up asks for the skeletal structure the genus is told by, facing the camera, at a zoom where it reads:
corallites with their walls and septa, valleys and ridges with their septa, or the septa with their teeth or lobes of
a mushroom coral or another single large polyp. "Whole" is the whole of what the view asks for, so a close-up that
crops the disc is not partial. Plus one line: a mushroom coral close-up with only a few teeth in frame and no landmark
(the mouth, the margin or several septa) is one mild shortfall, because the tooth size its cues rest on cannot be read
there.

Pierre, 2026-12-11 22:00 Manila, to that option: «Oui, si tu veux, je suis pas complètement convaincu, mais ok,
pourquoi pas.» Accepted, with his reservation: he is not fully convinced.

## Consequences

- `judging/GRID.md` (the coral column) and `judging/BRIEF.md` "Ease: 1 to 5" carry the lines. No code, no tag and no
  stored format change: `tools/fish_judge.py` `RUBRICS["coral"]` is unchanged.
- The held genera (the ten Fungiidae in play and Lobophyllia, Leptoria, Platygyra, Merulina, Pachyseris, Pavona,
  Hydnophora) are judged on these lines in the same PR, into `judging/coral-ease.json`, under Pierre's P7 OK of
  2026-12-11 18:17 («je t'autorise à lancer la passe de jugement»).
- The 24 Fungiidae of the calibration batch keep their codes; judging them again would need his OK (rule P7).
- His reservation stands: if the judged mushroom corals read wrong to him, the mushroom-coral line is the first thing
  to revisit (options 2 and 3 of the proposal).
