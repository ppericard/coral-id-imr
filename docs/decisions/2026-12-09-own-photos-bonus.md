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
- No new cap, quota or observer rule: Pierre, 08:50, «je veux justement que le moteur soit entièrement automatique et
  mathématique, en éliminant le maximum d'exceptions et de paramètres en durs». Observer diversity is left to the
  engine's offline fit (REE-412's comments).

## Consequences

- Fetch tools (one rule for every subject, S1): `fetch_fish.select` takes his first at cost 0 and counts no variety
  for him; `fetch_fish.species_room` counts his candidates apart, as `bc`, so the fish (and FishBase, `fetch_fishbase.py`)
  fill the cap as without them; `fetch_seaslugs.held` and `stages` leave his out; `fetch_local.py` keeps his out of the
  waiting count, the Dauin count for the Philippines tiers (`dauin_count`, shared with `tools/cand_gaps.py`) and the
  shortlist's variety, and the general searches no longer take an observation of his (`own_take` is his only way in).
  The candidates already in the data files stay as they are; the next bot run applies the rule.
- One boundary, named: a Key-only coral genus's need (`key_need`) still counts his colonies in play, as the admin counts
  a cell: it is what the sheet and the Key show, curated (rule A1). The games' cell cap (`CELL_MAX`) and the fish
  target that the auto-sort fills are not changed here: adding his photo to a full cell still asks which colony it
  replaces.
- Admin: `admin.js` `ownBonus` in `candQueue` (never `full`, the room factor counted on his own colonies of the cell)
  and `autosort.js` `treeQueue` (never `full`, the thinness counted on his own observations in play for the species). The queue's order only (rule A1). Its weighting
  is by units: the cell for the corals, the species for the fish and the sea slugs (`treeQueue`, thinnest species first);
  neither queue weighs a fish family or a sea slug genus as a whole.
- Rule P1 and the specs say it; the PR gives the queue check on #1849's judged data and what the next run may add.
