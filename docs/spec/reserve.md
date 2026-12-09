# The exam's reserve

Each player has a reserve of their own, in every subject: per unit with a mastery exam, a few observations (a fish, a
colony: rule P4) that their exam asks first and that practice shows this player only once it has no other new photo of
their species (the take-back, below). This is the specification of
what the code does now; the rule is in [LEARNING.md › The reserve in the game](../LEARNING.md#the-reserve-in-the-game),
why it was decided in [docs/decisions/](../decisions/README.md) and the PRs; the exam itself in
[model.md › Progress and mastery](model.md#progress-and-mastery).

- **Whose and which**: `core.js` `reserveOf(X, id)` gives player `id`'s reserve over the units as built, a Set of
  species + ' ' + observation (`treeObs`; a unit with no species, a coral genus, by its key). The id (`reserveId`) is
  the account's name in lower case, else `~anon <id>`, the device's anonymous id as the sheet logs its answers (`app.js`
  `resId`). Within each species the eligible observations come in the order of `resHash` (FNV-1a with murmur3's
  finaliser) of the id, the species and the observation: the same on all of a player's devices, another order for
  another player.
- **Eligible** (`resOut`, `resCards`): an observation none of whose photos, game photo or not, is Pierre's own, of
  reference level (`refLevel`), or on a card (a unit's cover and ★ pick, its featured photos, the cover of a species or
  genus with no unit). Never by a photo's route or source (rule P1): an IMR lecture photo or a reference source's photo
  below reference level is reserved like any other.
- **How many** (`RESERVE`): up to `target` (15, three exams of `EXAM.n`) per unit with an exam (not `noex`), across its
  species in turn, never leaving a species fewer than `keep` (8) nor a unit with an exam fewer than `floor` (30) in
  practice; each such unit's floor bounds what the others take from its species. The units with the most observations
  first (a family before its genera), each topped up to the target. Only from a real surplus, learning first when
  photos are few: a thin genus inside a rich family keeps its photos, and a thinner unit reserves little or nothing (its
  exam asks the photos this player has not seen). Another player's order differs, so every photo is practised and rated
  by others.
- **Stateless**: a function of the player's id and the photos in play, so a photo added or gone moves the reserve at its
  margin only; an observation that comes into the reserve after it was seen waits behind the fresh ones in the exam.
  The sheet could compute a player's reserve the same way (the answer log's player, `reserveId`) and never needs to.
- **Out of practice**: `reserveSplit(X, R)` moves the reserved photos out of every unit's `views` and game lists (`sl`)
  into its `held` lists by view (copies marked `ho`), as new list objects; `heldOf(g, v)` reads them. `app.js`
  `reserveOn` runs both on the corals' `build` (after `applySlots`) and on every tree subject's `treeBuild` (after
  `treeCurate`, so the cards are known); `resSeen` makes the units again at the next page change when another account
  signs in without a reload. No card, sheet or list reads `held`.
- **The take-back** (`model.js` `takeBack`, in `photoSet`: the photo quiz's practice draw, and the Again, duel and
  Find the X questions it draws): a species' reserved photos join the draw like any photo, every view of them, once this
  player has no never-shown observation of that species left that this draw can show (its `keep`, a variant its unit
  still holds back), among the draw's practice photos, every view it needs together (a question draws one observation
  across its views, so a reserved colony comes back whole). The Lab reads a taken-back photo's view from the held
  lists (`proto/lab.js` `labShots`), and a kept question on one comes back without its mark (`quiz.js` `pendBuild`). Never
  shown as the exam reads it: on no unit (`shownAll`) and by observation (rule L3). The species is the photo's `sp`, else
  the unit (a coral genus). `drawPhotos` lists the held photos of each view as practice copies without their `ho` mark
  (`held`), so an answer on one is not logged `|h`. So the reserve never makes practice repeat a photo: it only puts a
  species' reserved photos after its other new ones. The Lab's photo games and Memory draw through `photoSet` too
  (`proto/lab.js` `labShots`), so they take back alike; the cards and the sheets read the views only, as before.
- **The exam** (`model.js` `examPics`: the game photos and `heldOf` of each view; `examSet`): the hardest photo of the
  first pool that has one: the player's reserved observations never shown to them, then any observation never shown to
  them, then the least seen of those never answered right, then the least seen. Never shown means on no unit
  (`shownAll`) and by observation, whatever photo or view of it was shown (rule L3). `genusDiff` and the variant groups
  (`varUnitOf`) read the views and the held lists together, so a unit's difficulty and its variant table are the
  sheet's, which has no reserve (rules D8, D9).
  A member practice took back and showed is no longer never shown, so the exam asks it only from its later pools.
- **Logged** `|h` (`quiz.js`, after `|c`, before `|kN`, `|t` and `|x`) on an exam answer whose photo is one of the
  player's reserved ones (its held copy's `ho` mark): membership, not freshness, so an analysis that needs a held-out
  answer keeps the `|h` answers whose observation is in none of that player's earlier answers. Counted like any answer,
  in the sheet's photo statistics too. No replay reads `|h` nor which photos practice draws, so the reserve needs no
  replay branch and no rules version; the take-back moves the served draw, so it raised `SEL_V` (LEARNING.md
  "Selection in shadow").
- **The simulations**: `tools/learnsim.js` gives each profile and seed its own anonymous id (`simId`), so the app
  splits its reserve; `tools/ratedworld.js` `engine` splits one per simulated player (`id`), Pierre's ★ picks kept in
  practice as the app keeps them.
- Tests: `tests/reserve.test.js`; `tests/draw.smoke.js` plays an exam answer on a reserved photo (`quiz|h|x`);
  `tests/fish.smoke.js` reads a Find the X tile taken back from the reserve as its unit's own (`tests/fxtile.js`,
  `tests/fxtile.test.js`), under a fixed anonymous id whose draw takes one back.
