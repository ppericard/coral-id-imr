# REE-395 survey B: what the answer log can and cannot estimate

Read-only counts for survey B of the engine meta-study (plan: `docs/reviews/2026-12-04-engine-reference-meta-study-plan.md`,
section 6 B). The results and their reading: [docs/reviews/2026-12-04-engine-meta-b-log.md](../../../../docs/reviews/2026-12-04-engine-meta-b-log.md).
Nothing here fits a model, changes the app, writes the sheet or reaches it from a test (rules D1, L11).

**Inputs, private (rules D1, D2, L12).** The sync sheet ("IMR Coral ID – RA progress" <!-- rename-app: keep -->), read
read-only through the Google Sheets connector, the replies saved in a new folder outside the repository and deleted after
the run:

- the Answers tab, columns B to O (`bo-*.json`), Q to W (`qw-*.json`) and Y to AC (`yac-*.json`), in any row chunks
  (each reply's range gives its first row, so chunks are aligned by sheet row);
- the Events tab, columns A to C (`ev-ac.json`) and G (`ev-g.json`).

Never read: Answers column A (Name), P (Typed) and X (Rejected tries), the players' free text; Events column D (Message),
which can carry a name. Each device id becomes D1, D2... in memory and is never printed. The output holds aggregates only.

**Public inputs**, from the checkout: `data.json`, `curation.json`, `quality.json`, `data/metrics.json` (the corals' views,
quality, sharpness and source, `analysis.js` `photoMeta`), `fish-game.json` and `seaslug-game.json` (the judged ease,
phase and framing, `analysis.js` `photoMetaFish`), and every photo record's observation (`o`) and taxon (`t`) in the
content files.

    node tools/studies/ree395/survey-b/count.js <raw dir> [--repo <checkout>] [--json <out.json>]

**What it counts:** freshness (the newest row, its UTC offset, today's rows); devices by number of answers; answers and
devices per node at each rank asked and per species shown; per observation and per photo; per descriptor of a photo, with
the right % and right − expected (the logged Expected); per format, flag, number of choices, plausible k, name form,
look-alike choice and mix-up pair; the selection records (Context `s`, from sheet v267); returns after a miss and after a
right answer (the same photo, another photo of the same specimen, another specimen of the same species, the same unit, the
mix-up pair), by lag in answers, with the right % on return and the route that brought it; sessions (gaps of 10, 30 and
60 minutes); the one-tap pulse events.

Tests: `node --test tools/studies/ree395/survey-b/count.test.js` (the pair-return, descriptor and observation-key helpers, on synthetic inputs). It lives here, not in `tests/`: the unit suite does not run it (REE-471), so run it with the study.

**Limits.** The device is the players' stand-in: one player can use several devices, and rows logged before the Device
column (sheet row 4268, 2026-11-08 21:14) have none, so every per-player count and every sequence (returns, sessions) reads
only the later rows. Counting players over the whole log needs the Name column, pseudonymised at once; this script does
not read it.
