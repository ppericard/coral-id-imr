# REE-248: the per-player reserve sized from the exams' structure (study script)

Read-only study tool for Linear REE-248 (the design note:
[docs/reviews/2026-12-04-reserve-from-the-exams.md](../../../docs/reviews/2026-12-04-reserve-from-the-exams.md)). It
changes nothing in the app, the sheet or the rules, fetches nothing and sends nothing anywhere. Every input is a
committed file; none is private. The output holds counts, unit names and species names only.

- `reserve.js`: each subject's units as the app builds them (through `tools/studies/ree319/units.js`), then per species
  (a coral genus is its own species): the observations in play, the eligible ones (`core.js` reserveOf itself with
  `RESERVE` lifted), today's reserve (`core.js` reserveOf, five synthetic ids), and the exams' demand in one pass (2 for
  each species unit with a box, plus its part of each unit exam's `MX_EXAM.n`, dealt in turn, the most eligible first),
  with and without the boxes. `--detail` lists the thin species and units; `--json` prints everything.

    node tools/studies/ree248/reserve.js [--ids 5] [--detail] [--json]
