# Reviews: the admin's quality-control page and its set files

A human checks a chosen sample of what the AIs and the automatic rules decided alone, so the judging can be tuned toward
what an expert would decide and a drift shows early (REE-357; REE-252 R1-R7). Agents write each **review set** as a
file; Pierre answers it in the admin, **Inbox › To do › Reviews**. The first two sets are «What makes a 5» (REE-275)
and gold set 2 (REE-8). The draw of new rounds (a weighted lane) and the agreement read against thresholds are later
work (REE-357, PRs 2 and 2b); nothing here draws a set or switches the auto-sort.

Code: `reviews.js` (pure: shapes, answers, corrections; `tests/reviews.test.js`), `admin-reviews.js` (the pages),
`admin.js` (the view, the draft and Publish). Decision record:
[2026-11-30-reviews-page.md](../decisions/2026-11-30-reviews-page.md).

## The set files (`data/reviews/`)

`data/reviews/index.json` `{"v": 1, "sets": [<set id>, …]}` lists the sets, newest first. Each set is
`data/reviews/<set id>.json`, written by an agent in a PR from its study folder (a converter there:
`tools/studies/what-makes-a-5/to_set.py`, `tools/studies/gold-set-2/to_set.py`), **never rewritten once committed** (an
answer refers to what the item showed), never `curation.json` (rule A1). The admin reads them from the site, so a new set
shows once a Pages deploy has caught up.

| Field | What |
| --- | --- |
| `v` | 1 |
| `id` | the file's name: lower-case words joined by `-` |
| `name`, `at` | the list's line; the day the set was drawn (`YYYY-MM-DD`) |
| `issue`, `src` | optional: the Linear issue (`REE-<n>`), the study folder that wrote it |
| `criteria` | `[{k, name, help}]`: the lines an item may show; `help` is behind the admin's "?" (rule A2), never on the page. No key is `decision` |
| `judges` | `{<key>: {by, at, model, effort, rubric, note}}`: the judge configurations that took the decisions; a value not recorded is `null` (`by` is always text) |
| `items` | the items, in the order the page steps through them |

Each **item** checks one decision:

| Field | What |
| --- | --- |
| `id` | unique in the set (lower-case words or numbers joined by `-`): his answers are keyed by it |
| `f`, `subject` | the photo's name and its subject (a `core.js` `SUBJECTS` id) |
| `img`, `big`, `o` | https addresses: the photo shown, the enlarged one (optional), its source page (optional); hosts in the admin's CSP |
| `sp`, `unit`, `common` | optional words of the header: species, the game unit, a common name |
| `lane` | why it was picked: `hunt` (a hard or critical case chosen to find errors) or `measure` (drawn by chance with a known weight, so an error rate and a drift can be estimated) |
| `w` | its weight: `0` in the hunt lane (it counts in no rate), above 0 in the measure lane (1 / its chance of being drawn) |
| `kind` | the kind of check: `ease` (the photo's judged ease, 1-5) or `play` (may the photo play: `in` or `out`) |
| `decision` | the decision's id, `<kind>:<f>` |
| `judge` | a key of `judges`: who took the decision |
| `shown` | the decision's value as the item shows it (an ease 1-5; `in` or `out`) |
| `doubt`, `why` | optional: the judge doubted (`true`); the reason of an `out` |
| `sid` | a `play` item's unit id (its species), what an Add writes |
| `marks` | optional: the grade the criteria marks give (5 minus the ✗), shown beside the decision when it differs |
| `lines` | `[{k, m, t, by}]`: one line per criterion shown; `m` is a mark (`ok`, `no`, `?`) with its words `t`, or the judge's value as text; `by` where the mark came from (`tag`, `eye`) |
| `note` | optional: a line under the lines |

`reviews.js` `reviewSetProblems` checks this shape; the admin leaves a set with a problem out and names it on the list,
and `tests/reviews.test.js` fails on any.

The two first sets are in the hunt lane, weight 0: «What makes a 5» was drawn seeded and stratified, one photo per family
or genus in round robin (no known chance per photo), to ask whether typed-4 photos with the reference look are 5s; gold
set 2's 42 photos were picked in a way not recorded. «What makes a 5»'s judges are the last pass over each photo's unit
(`data/suggest.json` `by`: who and when, no model or effort recorded). Gold set 2's judge is one record, "one of six
configurations": the key saying which judged each photo is lost (REE-277), so its answers give a true label per photo,
not a comparison of configurations. Its page was in French: its values are put in English by a fixed table in the
converter, its doubt notes by hand.

## His answers (`curation.json` `review`)

`review{<set id>:{<item id>:{l, g, w}}}`, written only by his clicks in the admin, sent by Publish (R1), merged key by key
like the rest of the draft; players never download it (`tools/curplay.py` `DROP`).

- `l{<line>:[1 | 0, t, 'all']}`: every line he answered, 1 agree or 0 disagree, when (Unix seconds in base 36), and
  `'all'` when **Agree with all** filled it; the decision's line under `decision`. A line not in `l` is unanswered, never
  read as agreement. An item is answered once its decision is.
- `g`: his value of the decision when he disagreed with it (his grade for an ease; the other value for in play).
- `w{<line>: text}`: his words per line, `''` for the item. Public like the rest of `curation.json`: no names (rule D2).
  Typed words reach the draft when the field is left, on Enter, and before any redraw or page exit (`ptFlush`).

What the item showed is in the set file, frozen, so an answer carries no copy of it.

## The page

**Inbox › To do › Reviews** `#inbox/todo/reviews`, every subject's page (`admin.js` `EVERY`): one row per set, its
subjects' icons, answered / items, the lines disagreed with most, the date and issue; answered sets folded under
**Answered**. The view's count is the sets still open, on the view only, never in the Inbox's count (R4).

**A set's page** `#inbox/todo/reviews/<set id>?item=<item id>` (`RV_R`), one item per screen, made for the phone: the
photo (tap: enlarged), its header (subject, unit, species, source ↗), then the decision with **Agree | Disagree**, then
each line, ✓ or ✗ with its words or the judge's value, with **Agree | Disagree** and, on a Disagree, a field for a word;
a note on the item; **Context** (folded): why it was picked, its weight, the judge configuration, the decision id. The bar,
held at the bottom of the screen: ‹, **Agree with all** (every line left blank agrees, then the next item waiting), **Skip**
(the next waiting, unanswered), ›. Keys: A, ← →. From 900 px the photo is on the left and the lines on the right. Opened
with no `?item=`, it shows the first item waiting and writes its address, so the item stays while it is answered.
A set holds every subject's items, and an item's page sits under **its own subject** (its `SUBJECTS` hash in the address and
the subject switch, read from the item's `subject`): opening an item, or stepping to one, of another subject than the one on
screen replaces the address in place and switches with it (`rvHref`, `renderRvSet`; integrator's call, 2026-12-03, after a
sea slug was shown under Corals). The list of sets stays under the subject on screen.

**Not blind**: he asked for the pre-judgement on screen (2026-11-24 14:56), so the agreement it gives is a ceiling of a
blind one (anchoring); the presses of Agree with all are counted apart from line-by-line answers (`revCounts`).

## A disagree corrects the decision (R5)

In the same click (one Undo step), in the item's subject's part of the curation (`admin.js` `partEdit`), through the same
pure writes as the admin's own pages:

- `ease`: Disagree asks his grade (1-5); the grade becomes the photo's ease (`autosort.js` `treePhotoSet`, as Photo
  review › Ease); a grade equal to the shown one is an Agree.
- `play`: Disagree on **In play** sets the photo aside (`treeReject`, as ✕ Reject); on **Out** puts it in play for its
  `sid` (`treeAdd`, as Add).
  When the photo's count in force says another species one could take for it (`core.js` `treeOther`, rule P3), an add
  cannot play: the card asks his count (One animal, Several of it, Other species, no confusion), written to his tags
  (position 6, `treeTag`) as the Tree's tag rows write it, and only then says "→ In play".
- **A correction is withdrawn with Undo; the page does not reverse it** (W27 cut, 2026-11-30). The admin's step-by-step
  Undo (Ctrl+Z, rule A2) gives the draft back exactly: the add, ease or rejection the correction replaced and the
  auto-sort's log codes. Answering Agree afterwards records the new answer only and touches no curation; a new value
  (another grade) is a new correction.

The writes are per data shape (`admin-reviews.js` `RV_FIX`, by `treeShape`, as `REVIEW_BUILD`): the tree subjects have
both kinds; the corals have none yet (no coral set exists; their writer joins with the first coral set), so a coral
item's answer would be recorded and correct nothing, as the card would say. The lines he disagrees with correct nothing
in the curation: with his words, they feed the judging's calibration (rubric, prompts, re-judges: R3), read back by the
agents from `curation.json`.

## What the page does not do yet

- Draw a round (about 20 items, mostly hunt plus a few measure items with known weights: Pierre, 2026-11-30 09:41): PR 2b
  writes those set files.
- Read agreement per field against thresholds: PR 2. A field under its threshold is flagged only, the coral auto-sort is
  not switched off (Pierre, 2026-11-30 09:41); the auto-sort applies that already (its Auto line flags the field, every
  sure decision applied: decision record 2026-11-30-reviews-page, "Applied"), so this page's figures, once they come,
  flag the same way.
- Replace the auto-sort's 1-in-20 Checks: they feed the auto-sort's agreement window per field and are drawn from its sure
  decisions; this page reads neither yet, so the Checks stay until PR 2 feeds the agreement from the sets and PR 3
  retires them (R2). They hold nothing back meanwhile: a sure add drawn as a Check is applied
  ([decision record](../decisions/2026-12-10-check-into-play.md); Pierre, 2026-12-09 20:46).
