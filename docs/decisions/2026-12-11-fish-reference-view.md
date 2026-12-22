# Fish caps: flatfish, stingrays and seamoths are judged against the top view, their reference view

Date: 2026-12-11. PR: #1927. Rules or docs touched: judging/FISH.md "Ease", "Caps", "The typical look", "The reference
view", "Entries out of circle 1"; judging/GRID.md "The two that follow the subject"; docs/ANSWERS.md 2026-11-24 14:06
and 2026-12-11.

## Context

The first judging pass on the new Flounders family (REE-493) gave low eases: a top view `d` was capped at 4 for every
fish family, and camouflage `c` at 3 because the typical-look rule (Q456) read only photos in play, and the Flounders
had none. The judge had also counted the top view and the camouflage as shortfalls in the typed eases, so lifting the
caps alone would raise none of them. The reference poses study ([REE-275](../reviews/2026-11-24-reference-poses.md))
had read external sources showing flatfish from the eyed side, from above, and rays read on the disc's upper surface,
and Pierre had said «oui!» to a pose that depends on body shape on 2026-11-24 14:06. The ledger marked it "Applied:
pending": no code read it.

## Decision

- Pierre, 2026-12-11 21:55 Manila: «pour les Flanders, les photos prises de dessus et camouflées, c'est normal. C'est
  quasiment la référence en fait. En dessus, ça c'est sûr. Camouflé, alors ça peut être plus ou moins camouflé, mais
  donc là, il faut que tu reprennes la règle parce que c'est pas une règle générale. La vue de référence, c'est une
  règle qui dépend des genres. On a déjà, ou des familles plutôt, et on a déjà fait le tri. … c'est pas parce qu'une
  sole est vue de dessus et qu'elle est un peu camouflée qu'on peut pas la reconnaître. Au contraire, c'est hyper
  facile. … ces histoires de notes maximales, c'est par rapport à une vue de référence, et la vue de référence elle peut
  être différente de celle que tu as par défaut pour les poissons en fonction des familles.»
- 22:00: «la vue de référence par famille, on l'a déjà fait. … On s'était basé pas sur les images, nos images, on
  s'était basé sur des images de référence, des sources externes.»
- So the families are the ones the study's sources show from above, declared by taxon (`tools/fish_judge.py`
  `TOP_VIEW`), never from our photos: flatfish (Soleidae; Bothidae, Paralichthyidae, Pleuronectidae: the FishTrace WP2
  protocol and the Florida FWC photo tips) and stingrays (Dasyatidae: the FAO identification guide's disc characters).
- The Seamoths (Pegasidae), which the study found mostly from above in our photos with no source read, are in it on
  Pierre's own answer, 2026-12-12 06:18 Manila: «Pour les Seamoths, j'avais déjà donné ma réponse. C'est que les
  Seamoths, elles sont toujours surtout de dessus dans nos photos. Donc c'est pareil, c'est soit de dessus ou de 3/4 de
  dessus. Mais la pose de référence, c'est forcément ça. … Les Seamoths, ils sont au sol, ils sont sur le fond de la
  mer. Donc en fait, on ne peut pas les prendre autrement que comme ça.»
- In those families the top view caps nothing and the side view `p` takes the one step the top view takes elsewhere:
  the integrator's reading of «ces histoires de notes maximales, c'est par rapport à une vue de référence», easy to
  correct. It lowers one photo today: a Seamoth in side view typed 5, now 4 (`fish-s414-cand-609112212`, in play).
- The typical look reads a family's judged photos, candidates and reference photos included, while it has fewer than
  20 photos in play (`POOL_MIN`, declared before the shares were read): the integrator's brief, so a new family is
  seen. It adds the Flounders (81% of 119 judged photos partial or camouflaged) and changes no other family.
- The 119 Flounder photos were judged again against that view, under Pierre's 18:17 «ok pour jugement» for them
  (rule P7): 78 typed eases up, 41 the same, none down.

## Consequences

- `tools/fish_judge.py`: `TOP_VIEW`, `top_view`, `top_now`; `cap(..., top=)` with each rubric's `top4`; `pool`,
  `judged_now` and `looks_now` for the typical look. `tools/judging_fish.py` `entry` and `tools/fish_game.py`
  `ref_play` pass `top`.
- No re-judge for the Soles, Rays and Seamoths. Pierre, 2026-12-12 06:24 Manila: «Non, il n'y a pas besoin de
  rejuger. Le jugement, il y est, puisque le jugement, il a déjà établi la pose. Donc là, c'est quelque chose de
  programmatique … On doit juste … recalculer la note sur la base des éléments qu'on a déterminés … En quoi on a besoin
  d'un agent de jugement pour recalculer le score … alors qu'on a déjà tous les éléments de jugement?» Their codes were
  typed while a top view cost one step (Q458), so `tools/judging_fish.py refview` (`fish_judge.py` `ref_step`) gave
  each code from above that step back once, its typed ease one point higher, at most 5, recorded in
  `judging/fish-refview.json`; the Flounders, typed against the top view already, are excluded there (no double step).
- The re-cap (`python3 tools/judging_fish.py rep`, `one`, then `tools/fish_game.py`): 469 codes stepped (423 judged
  candidates' eases moved after the caps); in play, 257 photos one point up (Soles 144, Rays 67, Seamoths 46) and the
  Seamoth in side view from 5 to 4. Pierre's own ease and tags stay his (rule A1): the build reads them first.
- Not built: the reference level (`core.js` `refLevel`, rule P1's "reference look") still reads the profile, so no
  flatfish, ray or seamoth photo is reference level; the study's §3.1 names it too (REE-513).
- The Flounders and the Soles are no declared look-alike pair: adding one is a group in
  `tools/instances/imr/fish.json` "look", which replays every player's progress (rule in docs/rules/sheet.md; REE-514).
