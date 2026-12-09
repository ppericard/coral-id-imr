# The taxonomic tree above the units: one reference's full lineage, every level inert until a fit shows it informs

Date: 2026-12-07. PR: #1827. Rules or docs touched: S1, C1, C2, W15; docs/spec/data.md "The taxonomic lineage", docs/spec/tools.md (`taxonomy.py`, `tree_section.py`), docs/spec/admin-tree.md "The tree section"; REE-395 (PR 4 of the rewrite), REE-398.

## Context

The engine's rewrite (REE-395) models a tree of any depth. The game shows a few levels per subject (the coral genus, the
fish's book families, genera and species). Pierre asked whether levels above those had been considered. He then said
which groups he meant: taxonomic groups from one up-to-date reference, not the hand-made groups. The hand-made groups
are the IMR key's groups, the regional keys and the lecture groups. Until now, the repository kept the corals' WoRMS
family and the parts of WoRMS above the fish and the sea slugs that their own files hold, each from a different depth.

## Decision

Pierre, 2026-12-07, Manila time:

- 14:40: «on pourrait imaginer remonter au moins de quelques niveaux par rapport à ce qu'on présente. Par exemple pour
  les coraux, modéliser quelques niveaux de plus au dessus, qui génère des groupes potentiellement utiles?»
- 14:42: «La je ne parle pas de groupes créés à la main (clés, cours, ...) mais plutôt de groupes taxonomiques basés sur
  une référence unique à jour».
- 14:43: «Les groupes "à la main" sont aussi utiles et doivent être modélisés puisque utiles pour l'app, mais je parlais
  effectivement d'avoir aussi un arbre taxonomique potentiellement plus haut (de combien?)».
- On activating them: «récupérer l'info, mais n'activer les noeuds plus hauts que si on a suffisamment d'information pour
  calculer une différence qui n'est pas due au hasard».
- 20:49: PRs 1 to 10 of the rewrite's list approved. This record is PR 4: «The full tree: the WoRMS lineage to the subject's
  root (Cnidaria for corals), all levels inert».

What is built:

- **One reference, WoRMS.** `tools/taxonomy.py` writes `tools/taxonomy.json` `lineage`. For every genus of every subject,
  it stores WoRMS's classification with every rank WoRMS gives. It starts at the subject's root, the lowest common
  ancestor of all the subject's genera. No rank or unranked clade is added by hand. Each genus names its source. A genus
  WoRMS does not know is reported, and no second source is mixed in.
- **How high.** The root is computed by the same rule for every subject: Cnidaria for the corals (*Millepora* is a
  hydrozoan; *Heliopora* and *Tubipora* are octocorals). The fish and sea-slug roots are what the rule gives, named in the
  PR.
- **Inert.** The lineage reaches the engine's tree as the Lineage view of `data/<subject>-tree.json`. Every node and every
  level is marked `inert`. No prediction, draw or score reads it. A later PR's fit switches on a level only when the
  players' answers show a difference beyond chance, with the players as the unit.
- **Hand-made groupings** stay as they are, in the Key view and the subjects' own files, as views and groupings, not tree
  levels.

The placement of the lineage in `taxonomy.json` and in the tree section, and the `inert` marks, were chosen while building.
They are the integrator's call to check (easy to correct).

## Consequences

- Nothing changes for players. No file the game loads names the tree sections, `taxonomy.json` or the lineage.
  `tests/lineage.test.js` checks this, and checks that units, predictions and draws are identical on a fixed seed with
  the lineage handed to them or not. There is no rules version, since scoring is unchanged. There is no data version
  stamp either, because no served file changes (rule W15). The sheet does not read the tree, so rules D3 and D4 do not
  apply.
- The monthly refresh (`python3 tools/taxonomy.py`) refreshes the lineage. `--lineage` refreshes it alone, and
  `--check` (offline, CI) fails when a genus has no path to its subject's root.
- REE-398 will add species counts per node and the moves to the same `lineage` part. Its rows have room for both.
- Specified in [data.md › The taxonomic lineage](../spec/data.md#the-taxonomic-lineage) and in the tools spec.
