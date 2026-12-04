# The lecture photos' tool inputs move into the IMR layer; rule C8 (3) names the instance's reference list

Date: 2026-11-26. PR: #1784. Rules or docs touched: C8 (docs/rules/content.md); docs/spec/data.md "The instance's layer",
docs/spec/photos.md, docs/PAGES.md, docs/HANDOVER.md, tools/README.md.

## Context

The design note [2026-11-25-imr-layer-round-3.md](../reviews/2026-11-25-imr-layer-round-3.md) (REE-294) asked Pierre
where the lecture photos' references live (question (b)) and how rule C8 (3) reads for another edition (question (c)).
PR #1582 had already moved the lecture's photo records (`data.json` `course` and the lecture's `cmp`) into
`tools/instances/imr/course.json`, laid back into `data.json` by `tools/datajson.py`. The round 3 inventory
(docs/reviews/2026-12-04-imr-layer-round-3-inventory.md, items 14 and 16) lists what was still outside the layer: four
tool inputs about the lecture photos alone, and two archived course records in `data/excluded.json`.

## Decision

- **(b)**, Pierre, 2026-11-26 16:59 Manila, to the lecture photos' references in their own file in the IMR layer, traced
  photos included: «ok». After «La difficulté d'une refont ne doit jamais être un argument à ce stade du développement.
  Seul le résultat final et la conception doivent aider à décider» (15:05; rule W3). Built here: the part that changes
  no built file. `tools/imr_frames.json` (how the lecture framed each traced photo), `tools/lecture_cmp.tsv` (the
  lecture's comparison images), and the first build's `tools/course_views.txt` and `tools/lecture_more.tsv` move to
  `tools/instances/imr/`, beside `course.json` and `imr_sources.json`. Their readers follow (`tools/apply_cmp.py`,
  `tools/apply_imr_originals.py`, `tools/fetch_imr_originals.py`, the originals workflow's trigger path), and
  `tools/apply_cmp.py` gains `--check`, so a test can show that each reader leaves the built files as they are.
- **(c)**, Pierre, 2026-11-26 15:05 Manila, to C8's PDF read as "the instance's reference list" for another edition,
  nothing changing for IMR: «oui». C8 (3) now reads "the instance's reference list (for IMR, fish: the EventMeasure PDF)".
  The rest of C8 is unchanged: "near Dauin" and its 40 km stay as they are, since his answer was about the list only.
- **Not built here (the integrator's to schedule):** the course records served in their own file instead of copied into
  `data.json`, which the 2026-11-26 Linear record of (b) describes, and the two archived course records of
  `data/excluded.json`, whose place follows that step. Serving the file changes what the app, the admin, the Lab, the
  analyses and the sheet script read, so it touches `app.js`, the shared core and the sheet script.

## Consequences

- `data.json`, `data/excluded.json`, `tools/instances/imr/course.json` and `fish.json` are byte for byte the same, and
  players see nothing. `tests/instance.test.js` checks that the four inputs are in the layer and none in `tools/`, that
  the comparison list gives the lecture's `cmp` records, and that each reader in its check mode finds the built files
  as they are.
- The originals workflow (`.github/workflows/reefid-originals.yml`) now runs on a push that changes
  `tools/instances/imr/imr_frames.json`.
- C8 (3) changes nothing for IMR: the fish build still reads the PDF's `pdf` field (`tools/presence.py`).
- Specified in docs/spec/data.md "The instance's layer".
