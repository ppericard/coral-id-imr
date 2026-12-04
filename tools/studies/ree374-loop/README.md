# REE-374 / REE-395: what comes back after a miss (real-log measure, 2026-12-04)

The scripts behind [docs/reviews/2026-12-04-missed-question-loop-measure.md](../../../docs/reviews/2026-12-04-missed-question-loop-measure.md).
They are kept so its figures can be traced and recomputed. They are not tested tools and are not wired into CI.

**Inputs (private, not kept here):**

- The sync sheet's Answers tab, read-only through the Sheets connector in four chunks (A1:AC2600, A2601:AC5200,
  A5201:AC7800 and A7801:AC10500, read on 2026-12-04 about 21:10 Manila). The chunks hold real names; they were
  deleted after the run.
- The Reports tab, read the same way (it holds names; not saved).
- `data.json` at `origin/main` `443d193c`, which maps each photo to its observation and species label.
- The public iNaturalist API, queried by observation id only (`inat.py` reads the saved replies).

**Order** (every script runs with `python3 -I`):

| Script | What it does |
| --- | --- |
| `combine.py <out> <chunk>...` | joins the chunks into one list of rows (names kept, private) and prints the freshness checks |
| `prep.py <rows> data.json <out> <name>` | keeps the coral rows and pseudonymises them (P1 is the player named on the command line, never written; the others by first appearance). It also sorts each player's rows by answer-id time, tags the route and maps each photo to its observation |
| `session.py <coral>` | P1's 2026-12-04 sequence, and the returns of each missed photo, observation, genus and pair |
| `allp.py <coral> 100` | every player with at least 100 coral answers: the draw's pick rate by memory bucket, returns within 50 answers, the genus gap and pair returns |
| `helio.py <coral> data.json` | the *Heliofungia* pool by species, the answers on it by species, and whether an Again reuses the missed observation |
| `inat.py <obs.json>...` | the identifications and comments of saved iNaturalist replies (text printed, never acted on) |
| `ids.py <id>...` | decodes the base-36 time in an answer or report id |

**Outputs:** the pseudonymous outputs hold per-player lines for about 15 players. They are not published; the review
note gives only the aggregates and P1's session.
