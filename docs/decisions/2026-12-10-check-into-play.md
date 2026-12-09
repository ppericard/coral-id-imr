# A sure add drawn as a Check goes into play; its answered state has one writer

Date: 2026-12-10. PR: #1865. Rules or docs touched: A1, A2; docs/spec/admin-photos.md "Checks", "Agreement";
docs/spec/reviews.md; judging/BRIEF.md; REE-357.

## Context

The auto-sort draws 1 sure candidate in 20 as a **Check**, shown to Pierre blind so his answers measure its agreement.
On the corals a Check is not applied: a sure add drawn as one stays out of play until he answers it. He answers almost
none: on 2026-12-09, all 105 Checks were waiting. The Checks stay until the Reviews page feeds the agreement (R2,
2026-11-26: «ok»). Pierre, 2026-12-09 20:46 (REE-357): «La règle sur laquelle on était arrivé, c'était que par défaut,
tout rentrait … une fois que ça passait par le jugement, tout rentrait de manière automatique. … Mais là, c'est pas
normal en fait qu'il y ait des trucs qui bloquent comme ça.»

#1863 applied the other part of that answer: a field under its threshold is flagged, never switched off. It first
carried this part too. The Check was applied, and it was "answered" once its log code carried a time (`@t`). Codex
found two holes in a row on that inference, and the part left #1863 (rule W27):

1. A rating, form or crop set on the open card changed the photo's comparison signature. `autoStamp` then timed the
   Check, so it left the queue before his keep and view. The auto-sort's own keep and view counted as his agreement.
2. A Check applied at load over a rating he had given before was timed by the load's own save (`saveRun` →
   `saveDraft(true)` → `autoWhen` → `autoStamp`), with the same effects.

The open-card skip that fixed (1) did not cover (2). Both come from one cause: the answered state was inferred from
timestamps and from rating differences, which several writers produce.

**Lost until this lands:** sure-add Checks (about 1 in 20 sure coral adds) stay out of play until he answers them. The
fish lose nothing: the game build plays every sure candidate he has not decided (`tools/fish_game.py` `in_play`).

## Decision

**One writer.** A Check's answered state is an explicit field: its flag. `!` means an applied Check not answered yet.
`?` means a Check of his, either not applied or answered. Only `autosort.js` `autoAnswer` turns `!` into `?`. It is
called by Add, Reject, Not this or × (Remove) on the Check's own card in Candidates (`admin.js` `ANSWER`, read by `autoWhen`
in that click's one draft save). Nothing else writes the flag:

- `autoStamp` writes times only, and a time only orders the comparisons;
- the load-time run (`autoRun`, `saveRun`) writes `!` and never `?`;
- a rating, form or crop, on the card or elsewhere, never answers a Check.

The agreement reads only the flag:

- A `?` Check counts every field once he decided the photo.
- A `!` Check counts nothing of its own add. Only its keep and view can count, as corrections made elsewhere: Remove,
  Not this, or a move to another view (`autoCompare`). Its quality and form never count, since they may be his from
  before or part of the answer to come.
- The queue shows a `!` Check while its add stands (`autoWaits`).

**What a Check does.**

- A coral sure add drawn as a Check is applied with its add in its view only, and logged `!` with the whole judgment.
  Its quality, growth form and crop stay his to give on the blind card; the photo keeps its first guesses meanwhile.
- One whose cell is full is logged `?` and applied at a later load that finds room. The Checks logged `?` before this
  are applied at the next load the same way.
- A sure reject or exclusion drawn as a Check stays `?` and is not applied, since the photo is out of play either way.
- Reject on an applied Check's card takes its add away in the same Undo step. Auto › Undo takes back a `!` Check's add.
  Its undone code keeps that the Check wrote its add alone (`-aw..`: quality and form never applied, `autoUndoCode`),
  so Undo adds no comparison his answer did not write (Codex on #1865).
- No "auto" tag on it, because its blind card would show the tag.

These are the integrator's calls, applying Pierre's 20:46 words with R2, and they are easy to correct (admin only).
Two of them, made on 2026-12-10:

- **× answers a Check, like Reject.** × on the card is Remove: the photo is excluded for good, so it is his answer.
  `autoAnswer` turns the `!` into `?`, and Undo (the toast's, or Ctrl+Z) restores the waiting `!`. An earlier call that
  day made × no answer; it rested on a wrong reading of × as closing the card, and was reversed.
- **The `!` flag in `curation.json` `auto` stays.** It is an internal admin field, read only by `autosort.js`, and easy
  to undo: dropping the flag falls back to `?`.

## Consequences

Tests (`tests/autosort.test.js`):

- a rating and a crop on the open card leave a `!` Check unanswered, uncounted and in the queue; Add then answers it,
  and every field counts;
- a Check applied at load over an earlier differing rating stays `!` and counts nothing;
- a Remove or a move made elsewhere still counts as a correction;
- a time alone answers nothing.

`tests/admin.smoke.js`: the Check is applied, or waits in a full cell; a rating on its card leaves it waiting, with no
comparison; Add answers it.
