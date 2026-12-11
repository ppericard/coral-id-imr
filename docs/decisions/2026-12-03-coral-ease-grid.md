# Corals get a judged ease 1 to 5 on the grid the fish and sea slugs share: the nine criteria, one shared section

Date: 2026-12-03. PR: #1749. Rules or docs touched: judging/GRID.md (new), judging/BRIEF.md, judging/FISH.md, judging/SEASLUG.md,
`tools/fish_judge.py` `RUBRICS`, docs/spec/tools.md, docs/ANSWERS.md.

## Context

The fish and the sea slugs carry a judged ease from 1 to 5; the corals carry a quality from 1 to 3 (fine detail) and no
ease, so their photos have no ease term in the draw's prior and `tests/subjects_parity.test.js` declares the difference
with a reason that only restates it. No decision of Pierre's set that difference (REE-386). The grid itself was already
studied for the other two subjects: REE-275's "What makes a 5" ([the study](../reviews/2026-11-24-reference-poses.md)).

## Decision

Pierre, 2026-12-03 08:05-08:07 Manila, asked «Du coup ça serait quoi la grille? Les critères de photographie sont les
même non?» and said «ok» to the answer: the same 1 to 5 scale with the nine criteria of REE-275 (pose by body shape,
whole, key characters, sharp, size, natural colours, light, background, one subject), seven of them the same for every
subject, two following the subject and the view: the reference pose (the whole colony showing its growth form for a
colony view, readable corallites for a close-up, one whole polyp from above for a mushroom coral) and the key characters
(the growth form and the corallite structure).

How this PR writes it down is the integrator's call, easy to correct:

- **One shared section**: `judging/GRID.md` holds the nine criteria, the five levels, the code's shape and the caps once,
  with a subject table for the two that follow the subject; `FISH.md` and `SEASLUG.md` keep their own text and point to
  it, so no fish rule is reworded.
- **The coral code has the fish's seven positions** with coral letters (pose `p` or `o`, no head-on, rear or top view;
  light `g` or `d`; flag `w` only), so `core.js` `refScore` and `refLevel` read it unchanged, and the caps are the shared
  ones (no cap by view, partial 4, strong colour loss 3, monochrome, strong blur and an unclear subject 2).
- **Size uses the fish's thresholds** (a third and a sixth of the frame's width): no per-subject number.
- **A pale or bleached live colony is not a colour loss**: the tag reads the water's effect, not the coral's state.
- **Polyps out cost nothing in the "extended by day" genera**, and hide the key characters elsewhere: the fish's typical
  look (Q456) applied to a genus the rule C4 already lists.
- **The quality calibration stays for the clarity tag**: dark water, a diver or a half-filled frame never lower the
  fine-detail read, and light, colour, background and size cost ease in their own tags.

## Consequences

- The rubric is written and tested (`tests/coraljudge.test.js`); no photo is judged on it yet. Pierre gave his P7 OK for
  the pass over the 1,663 coral photos in play on 2026-12-03 10:43 («Oui, plutôt», REE-386): a calibration batch of about
  150 photos first, compared with his quality 1-3, then the rest in 3 or 4 batches of at most 400; it starts once this
  rubric has merged.
- The corals' quality 1-3 stays what the app reads until the draw and difficulty code reads the coral ease.
- Where a coral photo's ease is stored follows rule S1, as the fish's and the sea slugs': judging files, an import into
  `data/suggest.json` under a `coral` key, the admin's reading with his own adds kept (rule A1); the pass's import PR
  builds it (REE-386, the integrator's comment of 2026-12-03 10:36).
- Still to do, each waiting for an open PR's files or for the pass: the draw and difficulty code reading the coral ease
  (`model.js`, `quiz.js`, `app.js`, `core/*`), removing the parity exception in `tests/subjects_parity.test.js`, and the
  coral judging file's code field (`judging/schema.json`, `tools/judging_cand.py`).

Changed by: [2026-12-11-coral-grid-by-view.md](2026-12-11-coral-grid-by-view.md) (the pose, whole and key-character
lines follow the view; the mushroom coral's "one whole polyp from above" holds for the colony view only).
