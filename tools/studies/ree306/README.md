# REE-306: how accurate are the judging pass's growth-form guesses, per form?

Read-only. Nothing here judges a photo, writes `curation.json` (rule A1), reaches the sheet (rule D1) or changes the app.
The result and its reading are in [docs/reviews/2026-12-04-growth-form-accuracy.md](../../../docs/reviews/2026-12-04-growth-form-accuracy.md).

- `formacc.py`: the one script. Standard library only; needs Python 3 and the **full git history** (it reads
  `curation.json`, `forms.json` and `suggest.json` at past commits). Run from anywhere in a checkout:

      python3 tools/studies/ree306/formacc.py          # Markdown tables
      python3 tools/studies/ree306/formacc.py --json   # the same figures as JSON

  1. The reference inventory: which `curation.json` `gf` entries are Pierre's own clicks and which the auto-sort wrote
     with the pass's form (its log `auto`, `autosort.js`), whether any entry ever changed, how many Checks (blind
     retests) were answered, and how many lecture photos from the form slides the app holds.
  2. The guess against Pierre's own forms: confusion counts and exact (Clopper-Pearson) 95% intervals per form.
  3. The guess against itself: the same photos in the two imports of the candidate pass (`suggest.json` at `7f2a9d29`,
     2026-11-01, and `b3302efe`, 2026-11-03), per form of the later import. A reproducibility measure, not an accuracy.
  4. What a reference sample would take: the guesses in force per form, the Checks still waiting, the photos per form
     for a given interval half-width.

Inputs: all committed and public (`curation.json`, `forms.json`, `data/suggest.json`, `data.json`, git history). None
holds a player or staff name, so nothing here is private (rule D2). Outputs are aggregates plus 11 photo ids.
