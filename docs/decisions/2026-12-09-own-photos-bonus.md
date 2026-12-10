# Pierre's own photos: a bonus outside every cap, and the candidate queue weighted by units

Date: 2026-12-09. PR: #1852. Rules or docs touched: P1; docs/spec/photos.md, docs/spec/fish-photos.md,
docs/spec/admin-photos.md; changes [his observations whatever the room](2026-11-24-own-observations-everywhere.md) and
the 2026-11-01 line of [the admin comments' decisions](2026-11-18-decisions-from-admin-comments.md) (REE-412).

## Context

Rule P1 took every usable observation of Pierre's in as candidates whatever the room, but they counted in the list's
room, so a list they filled took no other observer's photo. In the admin's coral queue (`candQueue`), the room logic
also ranked them: a candidate of a full genus × view cell is left out, and every candidate weighs 1 / (1 + the colonies
its cell holds)³. His observation 419197388 (Acropora) waited there after its judging (#1849): its Colony photo in
Acropora's full Colony cell. The weighting itself was worded for genera.

## Decision

- **His photos are a bonus outside every cap.** Asked whether his photos should stop counting in the caps, Pierre,
  2026-12-09 08:48 Manila: «Oui». He accepted the integrator's argument: his photos are taken in Dauin's real
  conditions; counting them pushes other observers out, while diversity helps generalisation; as a bonus, both are
  kept. None of his, waiting or in play, counts in a list's room, target or cap: the other observers' photos fill it
  as if his were not there.
- **The queue's weighting speaks of units.** Pierre, 08:42: «si la règle parle de "genres" il faut qu'on la fasse
  évoluer». His 2026-11-01 words, «weigh the genera that really lack photos more strongly», read: weigh the units (a
  coral genus, a fish or sea slug species where the target counts) that really lack photos more strongly.
- **Outside the room in the queue too** (the integrator's call, from the 08:48 answer): a full cell, or a species at
  its target, never holds his candidates back. They are weighed by the same formula as everyone's, but the colonies
  (or observations) counted are his own in play in that cell or species: his bonus is a pool apart, so its need is
  measured within it. This adds no constant and no source rule. Nothing else about them differs (their judged weight,
  the colony they complete), so P1's "no source priority" still holds for the queue, the draw and the covers.
- **Outside the game's caps too.** Asked whether his photos also leave the caps in the game (a Key-only genus's need
  `key_need`, the games' cell cap `CELL_MAX` and the auto-sort's targets), Pierre, 2026-12-09 13:17 Manila: «J'y suis
  favorable en effet». His photos in play count in none of them, for every subject; the other observers' photos fill
  each as if his were not there; none of them limits his. The draw keeps no source priority (P1): the value draw
  decides.
- No new cap, quota or observer rule: Pierre, 08:50, «je veux justement que le moteur soit entièrement automatique et
  mathématique, en éliminant le maximum d'exceptions et de paramètres en durs». Observer diversity is left to the
  engine's offline fit (REE-412's comments).

## Design note: one count toward a target (rule W27)

Codex found sites that still counted his photos three times in a row, so the part restarts from a model rather than
site by site (integrator, rule W27; Pierre, 20:54, as the integrator relays him, not his words: build once, on the shared path). Every quantity compared with a
target, a cap or a level comes from one function giving the count toward it, `autosort.js` `towardObs` (over
`towardTarget`: a photo counts unless it is his own). That covers what is in play, what waits, what is projected after
the auto-sort, the coverage and its gaps, ✓ Validated, Where to look, Needs photos, the cells' caps and the auto-sort's
room. For a coral cell it is `cap`, given by `admin.js` `covCell`, the one constructor of every Coverage tab's cells (Games'
`covOf`, Sheets & ID Key's `renderKcov`); no tab builds a cell by hand. The Python tools hold no copy
of the rule: they run the same module under Node (Pierre, 2026-12-10 06:36 Manila: «Il n'y aurait pas juste moyen d'avoir
un module de code qui implémente la règle et qui est appelé par tous ces outils, plutôt que d'avoir à changer à chaque fois
dans chaque outil.»). `tools/toward.js` runs `autosort.js` on a batch of records, and `tools/toward.py` sends the batch
and reads the answer, one call per batch. `tools/fish_game.py` (`wink_trim`), `tools/fetch_local.py` (`colonies`, so
`key_need`; `dauin_count`; `waiting`; the shortlist's variety) and `tools/cand_gaps.py` ask it. `tests/toward.test.js`
checks that the admin and the tools give the same answer on `tests/fixtures-own-target.json`, and pins the own-photo
reads left in `tools/*.py`. The fetchers' own rooms (`fetch_fish.py`, `fetch_seaslugs.py`) are the named sites still to move. Nothing compares a raw observation count with a
target. The module names the other meaning too: `rawObs`, every observation, his included, display only. Photo stats
(the real pool of photos, corals and the tree subjects), a coverage cell's title (`covCell` `obs`) and the tree
coverage's `raw` read it. `ownObs` is his pool's fill for the queues' weight. `tests/toward.test.js` lists each reader
with its meaning. A test on the own-only case
(8 of his, 0 of others, target 8) checks that every work list agrees: a deficit of 8 now, after the auto-sort and net
of what waits; shown in Where to look, Needs photos and the Gap; not Validated. A second test checks the same on the
5+5 case.

## Consequences

- Fetch tools (one rule for every subject, S1): `fetch_fish.select` takes his first at cost 0 and counts no variety
  for him; `fetch_fish.species_room` counts his candidates apart, as `bc`, so the fish (and FishBase, `fetch_fishbase.py`)
  fill the cap as without them; `fetch_seaslugs.held` and `stages` leave his out; `fetch_local.py` keeps his out of the
  waiting count, the Dauin count for the Philippines tiers (`dauin_count`, shared with `tools/cand_gaps.py`) and the
  shortlist's variety, and the general searches no longer take an observation of his (`own_take` is his only way in).
  The candidates already in the data files stay as they are; the next bot run applies the rule.
- The game's caps: `admin.js` `covOf` gives `cap`, the other observers' colonies of a cell, which `cellFull`, the
  coverage's full and over-the-cap counts and `candQueue` read; `viewRoom` and `autosort.js` `cellRoom` leave his out
  of a cell's room and always fit his; adding his photo never asks which colony it replaces, and a colony of his is
  never offered for retiring. For the fish and sea slugs one shared count says what counts toward a species' target
  (`autosort.js` `towardTarget`, `towardObs`: never his), read by every target-based check: `treeRun`'s room
  (his sure adds always fit), `treeQueue`'s full and order, `treeNeeds` (so ✓ Validated), the coverage (`treeCov`, its
  `waitObs`), the projection (`treeAfter`, so the Gap, `admin.js` `treeX`), Where to look (`treeLook`), and the Tree's
  Needs photos filter and species headings (`admin.js`); for the corals `covOf` `cap` feeds `covLvl`, `covX`, Where to
  look (`needsOf`) and the caps. `tools/fetch_local.py` `colonies` (so
  `key_need`) leaves his out, as the admin's cap does. Nothing is written to curation.json by this change: the
  auto-sort applies it at its next pass, in Pierre's draft (rule A1). The sheet's own display of `CAP.sheet` photos a
  view is not changed.
- Admin: `admin.js` `ownBonus` in `candQueue` (never `full`, the room factor counted on his own colonies of the cell,
  the others' on the other observers') and `autosort.js` `treeQueue` (never `full`, the thinness counted on his own
  observations in play for the species, the others' on the other observers'). Its weighting
  is by units: the cell for the corals, the species for the fish and the sea slugs (`treeQueue`, thinnest species first);
  neither queue weighs a fish family or a sea slug genus as a whole.
- Rule P1 and the specs say it; the PR gives the queue check on #1849's judged data and what the next run may add.
