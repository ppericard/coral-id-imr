# Photo checks: game photos an agent proposes to exclude or move, applied at once

Photos that were in play and should be looked at again (an identification that changed, a photo most players miss) are
listed on one admin screen, each with what changed and its proposal. Pierre glances at them, opts out of any row, and
applies the rest in one click (REE-194). Excluding or relabelling a photo is his curation (rule A1): an agent proposes in
a file, he decides here, his Publish sends it. Nothing here writes `curation.json` but the admin's own draft.

Code: `checks.js` (pure: shape, choices, state, plan, the write of a tree subject's row; `tests/checks.test.js`),
`admin-checks.js` (the page), `admin.js` (the view in To do, its count), `admin.css` (`.adm-chk*`). Decision record:
[2026-12-01-photo-checks-screen.md](../decisions/2026-12-01-photo-checks-screen.md).

## The file (`data/photo-checks.json`)

`{"v": 1, "sets": [...]}`, written by an agent in a pull request, never `curation.json`. A set holds groups, a group its
rows (the page's grouping: photos that can be decided together sit together).

| Field | What |
| --- | --- |
| set `id`, `name`, `at`, `issue` | lower-case words joined by `-`; the list's line; the day it was drawn; optional `REE-<n>` |
| group `id`, `title`, `items` | the section's heading and its rows |
| item `f`, `subject` | the photo's name and its subject (a `core.js` `SUBJECTS` id); a photo once per set |
| item `unit`, `sp`, `common` | the photo's unit as its subject keeps it (a flat subject's genus, a tree subject's species id), its scientific name, an optional common name |
| item `img`, `big`, `o` | the photo shown (https, or a file of `img/`), the enlarged one, its iNaturalist observation (optional) |
| item `now` | what changed, or why it is listed, in a short line |
| item `act` | the proposal: `exclude`, `move` or `look` (nothing proposed) |
| item `to`, `toName` | a `move` only: the species the photo goes to (its unit id and its name), another than its own |

`checks.js` `checkProblems` checks the shape; the admin leaves a file with a problem out and says so, and
`tests/checks.test.js` fails on any, and on a photo or species that is no longer in the data.

## The page (Inbox › To do › Photo checks, `#inbox/todo/photo-checks`)

Every subject's page (`EVERY`). One section per set, a sticky bar with **Apply N**, then the groups; each row has a small
photo (tap to enlarge), the species and the link to its observation, `now`, and one segmented choice:

- **Exclude**: out of every game for good, as Remove (the flat subject's `ACT.remove`; a tree subject's
  `autosort.js` `treeExclude`, after `treeDrop` takes it out of the covers and featured photos).
- **→ species** (a `move` row): the photo goes to the species iNaturalist now gives, where the course teaches it, as that
  species' candidate (as Not this: `treeNotThis`; the photo is out of play for the old species and waits for the new one).
- **Keep**: leave it. A `look` row opens on Keep, the others on their proposal.

**Apply** takes every row not on Keep and not done, behind a confirmation (a bulk action, rule A2), and writes them into
his draft in **one Undo step** (`chkApply` folds the steps each write saves). His Publish sends them through the keys
those pages already write (`exclude`, `fish.exclude`, `fish.out`). A row is **done** when its photo is excluded or moved in
the draft and then reads Removed or Moved. The count on the view is the proposals (not the looks) not done yet; it never
joins the Inbox's count. **A Keep is not remembered**: a row stays until its photo is excluded or moved (a place to
record it would be a new part of `curation.json`, his call).
