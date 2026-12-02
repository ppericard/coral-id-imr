# Codex comparison 03: data engineering and modelling

Linear: REE-323. Translated into English from the French Linear document "Comparaison indépendante Codex · REE-323 · Data engineering and modelling".

**Independent reading by Codex.** [J4N](<https://docs.google.com/document/d/1PVLR8xuBloBS5IHm3M3wFZetmdxBMzyjpBFWTo95knE/edit>) and [W9K](<https://docs.google.com/document/d/12k1Awt3wwXTaqZx63lmNgLcqnjf1-vskY9MNPzqPfok/edit>) concern [commit 7cbd546](<https://github.com/ppericard/coral-id-imr/tree/7cbd5460db89b42e5d711f56ca8b098a4241440c>). The mentions of trials, sample sizes and observations below refer to the conditions described by their authors.

### The identity that must survive a change of course

W9K shows how the identifiers of photos, taxa and accounts embed attributes that change, while the log is designed to be replayed. J4N shows why a stable identifier would solve only part of the problem: two teaching entries can point to the same accepted taxon, and a course prescription does not establish a geographic occurrence. Of the 670 fish entries, 111 have IMR as the only recorded justification of local presence. This tells us about the selection procedure; the absence of observation data does not prove the absence of the species.

**Contract to design in [REE-256](<https://linear.app/reef-id/issue/REE-256>).** Distinguish taught unit, taxonomic concept with authority, source observation and the media/rendering shown. Keep aliases and old identifiers, and the provenance of an assertion ("prescribed", "observed", "not queried"). Associate with the attempt the content and the engine actually used, with a manifest that makes them retrievable. Run the same test on an old IMR export, a synonym name and a second course that accepts a different resolution. Do not turn synonyms into wrong answers or count an accepted species twice.

**A published edition is a projection of the catalogue.** J4N applies an illustrative filter on the recorded CC0/CC BY licences: it keeps 12,828/25,287 fish media and 664/5,088 sea slug media. The 64 leading fish groups keep an image, which hides the loss of every admissible image for 31 species entries that were previously illustrated. This is a simulation of an editorial policy, not legal advice nor a check with rights holders. Before promising a public edition, produce its inventory by unit, independent observation, credit and licence, including the resources reachable by fallback.

W9K proposes machine-readable schemas, export and restore trials before a database migration. I would adopt first the event schema and the edition manifest; a rework of the catalogue or the sheet then becomes verifiable and reversible. Relate to [REE-173](<https://linear.app/reef-id/issue/REE-173>) and [REE-319](<https://linear.app/reef-id/issue/REE-319>).
