# Sea slug basics earns an achievement, "Horns to gills"

Date: 2026-12-03. PR: #1735. Rules or docs touched: L8, S1, D5; `core/achievements.js` `SEASLUG_ACH`, docs/spec/achievements.md, docs/spec/seaslugs.md, docs/spec/basics.md, docs/LEARNING.md "Fish achievements, around the global score".

## Context

The new-RA phone review (2026-11-22, finding 6) found that Fish basics earns "Fin to tail"
([the record](2026-11-21-fish-basics-achievement.md)) and Coral basics earns its own, while Sea slug basics, walked to its
end, set its done feat `_sbasics` and earned nothing. REE-228 asked whether the sea slugs get one like the others.

## Decision

Pierre, 2026-11-26 17:46 Manila (REE-228, docs/ANSWERS.md): «ok», a Sea slug basics achievement under the rule of Fish
basics ("Fin to tail") and Coral basics; its name is the integrator's call.

Integrator's calls (easy to correct): the id `ssbasics`, the name "Horns to gills" (the fish's goes from fin to tail, the
slug's from the rhinophores on its head to the gills at its back, the words the module teaches; "Rhinophore to gill" read
too like "Rhinophore reader", `ssq50`), one 📖 bronze (tier 1, like the other two basics achievements), first in the sea slug
list (the module is step 0 of its Learn path), and the words "You know what to look at first on a sea slug: rhinophores,
gills and cerata, and the groups they tell apart".

## Consequences

- One engine, no branch by subject (rule S1). The fish's build already made the engine generic: `progress.js` `achSnap`
  reads the feat of the subject on screen (`SUBJECTS` `basics.feat`: `_basics`, `_fbasics`, `_sbasics`) into `basics`, and
  `achBasics()` sets it when the last step is seen. The sea slugs needed only their list's entry in `SEASLUG_ACH`, reading
  the same `s.basics`; only a comment in `progress.js` changed. `tests/seaslugach.test.js` checks that the three subjects'
  basics achievements share the one test and that the feats never cross.
- Earned by finishing the module (all four steps seen), never after a number of answers or an amount of time (rule L8); not
  in `ACH_LEARN` (nothing takes it back). A player who finished Sea slug basics before this version gets it at their next
  achievement check (the feat is already held, as a fish player did at #1369).
- No progress moves: no rules version (rule D5), no `ACH_V` bump (`achCheck` tests the whole list at the next check, as the
  species ladder's two rungs did, [2026-12-02](2026-12-02-seaslug-species-ladder.md)). The sheet script only carries the id
  (`achs_` counts any saved id), so no gate on its version (rule D4); `Code.gs` carries the changed copy of `core.js` (rule
  D3, `tools/sync/changes/`).
- Not done here: the ? text of the sea slugs' achievements page (`app.js` `UNITS.seaslug` `achHelp`) does not yet say "and
  Sea slug basics done", as the fish's does. `app.js` was held by another open PR when this was built (REE-300); one
  sentence in a follow-up.
