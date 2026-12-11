# The corals' content files are spelt in the id scheme, with the tools that write them

Date: 2026-12-11. PR: #1936. Rules or docs touched: W16, W3; docs/spec/data.md "A genus record"; docs/spec/tools.md; REE-256 (lane F2 of docs/reviews/2026-12-11-id-scheme-plan.md).

## Context

The corals' units were already `coral:genus:Acropora` in the app, the sheet's keeping and every device store (step 6c), but
`data.json`, the instance's layers and the tools that write them still named a genus by its bare name, and every reader
translated at the door.

## Decision

Pierre, 2026-12-11 21:55: «il faut que ça soit les nouveaux identifiants partout pareil. … C'est on bascule tout vers le
nouveau format, point. Tout ce qu'ils utilisent. On fait pas de choses à moitié. … On modifie tout ce qui touche, y compris
du coup les outils qui lisent les anciens identifiants.» `data.json`, the instance's coral and course layers, `picks.json`,
`tools/book_rewrite.json` and the corals' tree section name every genus by its unit id; each genus record carries its
`name`. The tools that write them make ids through `tools/genera.py` `genus_id` (`tools/unitids.py`), and `datajson.py`
refuses a genus left by its name. The hand-kept source files of the apply tools (`coral_apart.json`,
`species_notes.json`, `plain_sources.json`, `imr_sources.json`, `lecture_cmp.tsv`, `covers.txt`, `id_tips.txt`) are written
with ids too, by the same script and under the same one-to-one check (the coordinator's reading of the words above, 2026-12-11).
`BENTHIC` and `BONUS` stay names in the core, which
spells them as the data's units, until a core lane or Z1 writes them as units.

## Consequences

The readers that cannot read the scheme yet (the admin, `ratedworld.js`, `units.js`, `taxonomy.py`, F3's candidate tools)
are the lanes R3, R4, R5, F5 and F3 of the plan, and this PR merges after R3, R5 and F5. A photo's taxon (`ct`) is no longer
turned into a unit id by the reader of the bare names. Specified in docs/spec/data.md "A genus record".
