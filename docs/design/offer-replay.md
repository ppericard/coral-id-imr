# Offer replay: rebuilding a device's offers from the logged marks

Status: design note for REE-462, not a decision. Cut from #1875 under rule W27 (2026-12-10). This branch,
`claude/offer-replay-cli`, keeps the replay CLI as #1875 left it (`tools/studies/ree395/offerreplay.js`,
`tests/offerreplay.test.js`) as a starting point, not as the design.

## What #1875 kept

The marks of the inputs the offers over the whole tree read that the answer log does not hold, logged in the Context's
selection record beside `o`: `pl`, `ps`, `mt`, `md`, `fl`, `im` (docs/spec/answer.md "Context";
docs/decisions/2026-12-10-offer-inputs-logged.md). Pierre, 2026-12-10: marks only for now. `mt` names the effective
sets the offers read: the units met and ready, the units met among those in play, the Again's sides.

## The four findings, one root

Codex raised four findings on the CLI in three rounds, all on how it builds its engine:

1. The reserved photos' judged ease: the rated world's engine moves them into held lists with an ease of its own, and
   `model.js` `easeMid` reads them.
2. The fish's Find the X stratum always empty: the engine has no `UNITS.<subject>.tiles` (`app.js` `unitTiles`) and no
   `quiz.js` `findRank`.
3. `engineOf('seaslug')` loads the fish units and relabels them; the sea slugs' units (`g:Chromodoris`) are absent.
4. `mt` and the kept snapshot: `keep` stores the raw intro map and clock under `mt`, which names the effective sets, so
   two devices with the same sets and different intro maps overwrite each other's snapshot.

The root: the CLI imitates the app on `tools/ratedworld.js`'s engine (made for simulation), so every hook the app has and
the imitation lacks becomes a difference. Patching hooks one at a time would not end it.

## Direction

Rebuild in the app's own code, as the page loads it: the page itself (a Playwright page on the repository at the
record's build `b` and content `cv`, its storage set from the kept inputs, nothing sent: rule D1), or the app's scripts
loaded in a vm in the page's order with the page's data loads. Then the units, the tiles, `findRank`, the reserve and
the photo difficulty are the app's by construction, and a test compares a record made in that page with its rebuild.

## Open choices (Pierre's)

- **`mt`.** (a) Hash the snapshot the replay restores (the intro map and the answer clock): the replay then keeps and
  restores that snapshot, but the mark changes meaning and moves with entries the offers do not read. (b) Keep `mt` as
  it is (the effective sets) and have the replay restore those sets (keep them by the stamp and make the app read them):
  the mark keeps its meaning, the replay needs a way to set the sets in the app. A change to what a logged key means is
  his decision.
- **A comeback's recall.** On a comeback's question the offers read each unit's recall at the device's clock
  (`quiz.js` `answer` passes `model.js` `recallAt`); the answer's logged time is read at another moment. No mark restores
  it, so the CLI counts such a record as not replayable and names the missing mark (the clock the offers read). A new
  mark is his decision.
- **Keeping the inputs that have no version** (the units met and ready, the units in play, the pooled statistics) by
  their marks, for a rebuild of real rows: where and how long (the decision record's open points).
