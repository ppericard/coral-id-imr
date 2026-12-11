# The offers' inputs logged: the marks an offline replay needs to rebuild the offers over the whole tree

Date: 2026-12-10. PR: #1875. Rules or docs touched: L11, L12, D1, D3, D4, D5; docs/spec/answer.md "Context";
LEARNING.md "Offers over the whole tree"; REE-395.

## Context

PR 8 (#1857, [the decision](2026-12-09-whole-tree-offers-shadow.md)) builds the offers over the whole tree on the phone and
logs them (`o`, in the Context's selection record `s`), because they could not be rebuilt offline: they read inputs the
answer log does not hold (`tests/offers.test.js` shows the same records giving other offers). Pierre, 2026-12-09 20:38
Manila, had asked for offline only if reproducible.

## Decision

Pierre, 2026-12-10 06:05 Manila: «s'il suffit de rajouter les versions au journal pour pouvoir recalculer, ben oui, dans
ce cas-là, on peut le faire si ça prend pas beaucoup de place».

So the selection record now logs, beside `o`, the marks of the inputs the offers read that the log does not hold
(`model.js` `offerMarks`; `core.js` `selCheck` checks each; docs/spec/answer.md "Context"). The tool that rebuilds the
offers from a logged record and the inputs found by those marks is REE-462: it was cut from this PR under rule W27
(below). Every input of `model.js` `wholeOffers`, and how a rebuild gets it:

| Input | Mark | Where the rebuild finds it |
| --- | --- | --- |
| the content (units, pairs, tiles, photos, curation) | `cv`, already logged with every answer | the repository's history of the data files |
| the engine's code | `b` (the build) and `r` (the rules version), already in the Context | the repository at that build |
| the player's records and the answers count that seeds the sample | none needed | the replay of the Answers log (`core.js` `replayProgress`, rule D9) |
| the served state model | `md`, new: a stamp of the model as served (none with no model) | `Code.gs` `STATE_MODEL_` in the repository's history, each model with or without its time block |
| the first-launch answer in force | `fl`, new: the answer itself (`new`, `imr`, `know`) | the record |
| the IMR answer, where the labels read it (the fish) | `im`, new: 1 when said | the record |
| the units in play (the settings) | `pl`, now on every record with `o` (8 characters, as the draw's) | a kept list only: no version names them |
| the pooled statistics the device held (pairs, photo ratings, offsets, photo memory, formats) | `ps`, new: a stamp of them | a kept reply only: the sheet keeps none (below) |
| the units met and ready (cards shown, closed again, Open all, the answer clock) | `mt`, new: a stamp of the effective sets the offers read (the universe's units, the units met in play, the Again's sides), not of the intro map they come from | phone-only: a kept copy only |

Each new stamp is 6 characters of a hash (`core.js` `selStamp`). What they add to an answer (measured,
`tests/offers.test.js`, `tools/answercost.js`): 14 characters for each of `ps`, `mt` and `md`, 11 or 12 for `fl`, 7
for `im`, and 16 for `pl` on a route other than the draw (which logs it already). A coral answer of the draw with the
state served and a first-launch answer: 53 or 54 characters; at most 77 (another route, an IMR fish player). The record's cap `SEL_MAX` stays 720: its longest
record, every key at its longest, is 716.

**What versions alone do not give.** Three inputs have no version a log could name:

- **The units met and ready** stay on the phone: a card shown and not answered yet, a unit closed again by One at a time,
  Open all, the answer clock's marks from other devices. They move the offers (`tests/offers.test.js`, "a card shown").
  The synced copy of the intro map holds only its latest state.
- **The units in play** come from the player's settings (the opt-in sets, the species level) and the path; the log
  names none of them.
- **The pooled statistics** the device last fetched: the sheet builds them from the whole Answers tab at each request
  (cached 10 minutes) and keeps no reply; a row deleted or moved since (rule D7, a sign-in's relabel) changes them, so
  they cannot be built again from the log as it is later.

A fourth has no mark yet: **a comeback's recall**. On a comeback's question the offers read each unit's recall at the
device's clock (`quiz.js` `answer` passes `model.js` `recallAt`), and the answer's logged time is read at another
moment, so a recall rounded into a chance can differ. A replay must count such a record (route `comeback`, or a mode
with `|c`) as not replayable, never as a difference. The missing mark, the clock the offers read, is a follow-up for
Pierre (he decided marks only for now, 2026-12-10; Codex on #1875; REE-462).

For these the marks say which input the device read: each such input moves its own mark, and only it
(`tests/offers.test.js`, "the device's other inputs move them and their marks"). So a server-side rebuild of real rows
needs those three inputs kept by their marks; keeping them is not part of this decision (below).

**The replay tool, cut under rule W27.** This PR first carried a replay CLI (`tools/studies/ree395/offerreplay.js`)
that rebuilt two made-up devices' offers byte for byte on a third engine. It drew four Codex findings in three rounds,
all on how it built its engine: it imitated the app on `tools/ratedworld.js`'s engine (the reserved photos' ease, the
fish's Find the X hooks, the sea slugs' units, the intro snapshot kept under `mt`). It is on the branch
`claude/offer-replay-cli` with a design note (docs/design/offer-replay.md there), and its follow-up is REE-462: rebuild
in the app's own code, as the page loads it. Whether a replay restores the effective sets `mt` names or `mt` should hash
the restored snapshot instead is open there, for Pierre.

**Follow-up, 2026-12-11 (REE-462).** The tool is built on the app's own code (`tools/studies/ree395/offerreplay.js`;
[the note](../reviews/2026-12-11-offer-replay.md)): it starts the app of a deploy as its page starts and gives it the
device's storage rebuilt from the log. `mt` keeps its meaning: the tool restores the units met from the log and the mark
picks the one card the log does not show, so no logged key changes. The pooled statistics remain the one input the log
cannot give (open point (a) below).

Chosen while building, the integrator's call (each easy to correct: logged only, nothing served or scored reads them):

- **Stamps for the three large inputs, values for the two small ones.** The units in play and met run to hundreds of
  ids and the statistics to thousands of numbers; a stamp names them in 6 to 8 characters. The first-launch and IMR
  answers are shorter as they are.
- **`pl` on every record with `o`**, the offers' own units in play (the same list as the draw's), rather than a second
  key.
- **The existing pattern of `selCheck`**: an unknown key is left out; a key whose value fails leaves the record out, as
  for every other key.
- **One stamp for the units met and ready**: the universe's units, the units met among those in play (the choices'
  known units) and the Again's sides (which read the units closed again), so it moves only with what the offers read.
- **The units in play read sorted** (`model.js` `offerPlay`, `OFFER_V` 2; Codex on #1875): the offers read the pool in
  its order, which `app.js` `spPlay` and `sciPlay` can change with the same members, while `pl` stamps the sorted units.
  Sorted once before anything is drawn, the offers do not move with the order and `pl` names the pool, whatever its
  order. Shadow only, nothing served moves, no character added.

## Consequences

- Players see nothing: the marks are computed beside the offers (the statistics' stamp once per reply, the units' once
  per state), and nothing served reads them. No rules version (rule D5).
- Storage: with the signed-out queue stored once (#1881), the draw smoke's localStorage peaks at about 2,527,000
  characters with the marks (2,455,589 on #1881 without them), about 2.7 M under Chromium's cap of 5,242,880.
- The sheet keeps the new keys through `selCheck` (a changes file, rule D3); an older script drops them and the app needs
  nothing back, so no gate (rule D4). No new column.
- Open for Pierre, if a server-side rebuild of real rows is wanted: (a) keep each pooled-statistics reply the sheet
  serves, by its stamp (a store of its own: its size and place are his call); (b) for the units in play and met, either
  log them (a list of 5-character tags for the units met and not yet answered, and the settings, at the cost of more
  characters on some answers) or keep the device's copies by their stamps (REE-462).
