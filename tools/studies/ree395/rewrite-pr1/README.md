# REE-395 rewrite, PR 1: four read-only readings of the answer log

The scripts of PR 1 of the engine rewrite (the ordered PR list on REE-395, 2026-12-07, and its correction of 20:46).
The results and their reading: [docs/reviews/2026-12-07-engine-rewrite-pr1-readings.md](../../../../docs/reviews/2026-12-07-engine-rewrite-pr1-readings.md).
Nothing here changes the app, writes the sheet or reaches it from a test (rules D1, L11, L12).

**Inputs, private (rules D1, D2, L12).** Survey B's extract ([../survey-b/README.md](../survey-b/README.md)): the
Answers tab of the sync sheet, read-only through the Google Sheets connector, the replies saved in a folder outside the
repository and deleted after the run: columns B to O (`bo-*.json`), Q to W (`qw-*.json`) and Y to AC (`yac-*.json`), in
any row chunks. Never read: column A (Name), P (Typed) and X (Rejected tries). Each device id becomes D1, D2... in memory,
in order of first appearance; the labels are local to one extract. Public inputs from the checkout: `data.json`,
`curation.json`, `quality.json`, `data/metrics.json`, `fish-game.json`, `seaslug-game.json` and the photo records.

    node tools/studies/ree395/rewrite-pr1/readings.js <raw dir> [--repo <checkout>] [--json <out.json>] [--alpha <a>]

- `log.js`: the extract as rows (survey B's loader, with the app's full prediction `core.js` `holdE` and the species of
  each photo).
- `readings.js`: the four readings. 1, atypical species per unit (pooled log odds with empirical Bayes shrinkage,
  Mantel-Haenszel over devices, the wrong names given); 2, the computed guess against `plausibleK` and `confTerm`
  (log-loss and calibration per device, one device left out, the wrong name given); 3, the same photo and the mix-up pair
  after a miss, per device, by subject and `SEL_V`; 4, the stock per unit and descriptor band, the share each device has
  seen, and the burst after a unit's first answer.

Tests: `node --test tools/studies/ree395/rewrite-pr1/readings.test.js` (the computed guess, the wrong-name shares, the shrinkage, the pooled odds). It lives here, not in `tests/`: the unit suite does not run it (REE-471), so run it with the study.
