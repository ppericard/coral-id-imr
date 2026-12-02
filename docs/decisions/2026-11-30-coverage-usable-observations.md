# Coverage, every subject: the usable observations held (Obs. Dauin and Own)

Date: 2026-11-30. PR: #1660 (the Gap: REE-370). Rules or docs touched: docs/spec/admin-photos.md "Obs. Dauin, Own and
Gap: every subject's Coverage".

## Context

Pierre will dive at Dauin to photograph corals and wants to choose his targets from the admin's Coverage page. A study
(REE-358) gave him, per coral genus, the observations near Dauin, his own observations and the gap left once the sure
candidates are added; the page had none of these (REE-361).

## Decision

- The columns. Pierre, 2026-11-30 10:00, looking at Coverage › Games: «il manque une colonne "observations" et une
  colonne "Pierre"». 10:10, «ok» to the integrator's proposal «la tâche 7, les colonnes « Obs. Dauin » et « Own » pour
  les trois matières, en parallèle de la PR 1».
- Every subject at once: rule S1, recalled by Pierre at 10:03 and 10:08 («par défaut tout est commun, sauf exception»).
- From the data the app holds, not a new iNaturalist fetch. Pierre, 2026-11-30 10:14: «le problèmes c'est pas de lister
  l'ensemble des observations, c'est de lister l'ensemble des observations qu'on peut utiliser. Et donc identifier les
  gaps».
- The layout, the wording and what "usable" leaves out (candidates he rejected or excluded, coral photos he removed):
  the integrator's call (admin only, easy to correct).
- The Gap column (the third of the study) was cut from #1660 under rule W27 after three Codex findings of one class
  (the projection and the game's pool disagreeing). It came back in its own change (REE-370), built so the class cannot
  recur: the projection counts a candidate once added through the game's own per-photo rules, never a copy of them
  (corals: `poolOk` and `viewOf` on the adopted photo, the pool `gamePool` is built on; tree subjects: `treeHeld`, which
  the admin's own count `fuData` is built on, over the draft the auto-sort's run writes), and a property test compares
  it with the game's count on random drafts. Counting a Check still waiting as its add: the integrator's call (admin
  only, easy to correct).

## Consequences

Every Coverage table (the corals' Games and Sheets & ID Key, a tree subject's Games) ends with Obs. Dauin, Own and Gap,
from one renderer and one help paragraph. The Gap uses the auto-sort's own filters and caps (`autoTake`, `cellRoom`,
`treeRun`), with no second copy. No data file and no fetch tool were added. The sea slugs show the columns once their
admin lists a Coverage page (`core.js` `SUBJECTS`).
