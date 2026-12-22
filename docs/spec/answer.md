# One logged answer: the contract

What one answer is, from the device that builds it to the sheet that logs and replays it and back to the device that
adopts the replay: its fields, its id, the acknowledgement, the adoption and the version signals involved. This is
today's behaviour written as one contract (REE-284; [architecture audit](../reviews/2026-11-27-architecture-audit.md)
section 3.4); the details of each part stay in [sync.md](sync.md). `tests/answercontract.test.js` checks it end to end
on synthetic answers and the in-memory sheet (`tests/gas.js`, rule D1), reads the field table below, and pins as `GAP …`
each place where today's code breaks it (last section).

## The path

1. **Built** on the device: `quiz.js` `recordAnswer` for every game's answer (`quiz.js` `answer`, and `live.js` `liveLog`
   with its own id and time), `winkAnswer` for a surprise card's. The scorer's inputs are built by `core.js` `scoreInputs`
   (from the question and the model's reads; no page state), then the scorer (`core.js` `scoreAnswer`) runs first; its
   expectation, ability and scoring record go into the entry. The visual result, the storage and the end-of-exercise
   effects stay in `recordAnswer`.
2. **Queued**: `quiz.js` `logAnswer`: the account's queue `SYNC.log` when signed in, else `LOG0` (kept until sign-in) and
   `ANONQ` (to send: the ids of `LOG0`'s answers, `sync.js` `anonLog`); each keeps the last 2,000.
3. **Sent**: `sync.js` `syncOnce` (a save: the whole queue, `answers`) or `sendAnon` (`anonAnswers`, 100 a request), each
   answer as queued (below), with `av`, `rv` (and `rvs`, `sts`), `pt` and `dev`.
4. **Logged**: `Code.gs` `doPost_` → `freshAnswers_` → `logAnswers_` (a save after the code check; `anon_` for an
   anonymous send): one Answers row per new id, under the account's name or `~anon <device id>`.
5. **Replayed**: `Code.gs` `replay_` (`rowOf_`) → `core.js` `replayProgress`, in time order, over the player's rows of one
   subject since their reset; on the device, `core.js` `logRow` for its own queued answers on top.
6. **Adopted**: `sync.js` `replayAdoptS` → `core.js` `replayAdopted` (rule D9).

## The fields

One row per key of an entry. Built by: who makes the value. The sheet keeps: what `Code.gs` `logAnswers_` writes (a value
that fails its check is written blank, never refused). Replay: whether `core.js` `logRow` and `Code.gs` `rowOf_` read it.
The enlarging mark (`zm`, row index 13) and the rank asked (`rk`, index 18, the subject's rank when blank: `core.js`
`logRank`, which reads `s`) are read only by the player state's time block, as the game gives them to it (`scoreInputs`):
so a replay keeps the pace and the enlarging habit the device kept (REE-395).
Two columns come from the send, not the entry: Name (the account's, or `~anon <id>`) and Device (`dev`, `dev_`). A key
the script does not know is not stored; a key the app does not send is blank.

| Key | Answers column | Built by | The sheet keeps | Replay |
| --- | --- | --- | --- | --- |
| `id` | Id | `core.js` `answerId` (16 characters), a live answer's `live.js` `liveAid` | a-z and 0-9 only (`core.js` `logIdOk`), its first 20 characters; the dedup key | yes |
| `t` | Time | the moment of the answer (a live answer's own `at`) | a date | yes |
| `g` | Genus shown | `recordAnswer` `target` | a unit id, 64 characters at most, blank when longer, never cut (`Code.gs` `CAP_`; an old fish entry renamed: `renameLogEntry`) | yes |
| `a` | Answered | `recordAnswer` `c` (empty for "I don't know") | as Genus shown | yes |
| `ok` | Right | the answer | 1 or 0 | yes |
| `m` | Mode | `recordAnswer` `mq` (the game and its suffixes, [sync.md](sync.md#the-answers-tab)) | 200 characters at most, blank when longer, never cut | yes |
| `ph` | Photos | the photos seen (a hint left closed out) | file stems, 400 characters | yes |
| `ch` | Choices | the units offered | 800 characters at most, blank when longer, never cut | yes |
| `e` | Expected | `scoreAnswer` `e`, to 0.01 | a number | yes |
| `th` | Ability | `scoreAnswer` `th0` | a number | yes |
| `sc` | Scoring | `core.js` `scoreLog` | `scoreRec`, its known keys only, as JSON | yes |
| `nw` | New photos | the photos new to the unit's record | a number | yes |
| `rt` | Seconds | `QCLOCK` | 0 to 600, to 0.1 | yes |
| `zm` | Enlarged | `QCLOCK` | 1 or 0 | yes |
| `tz` | UTC offset | the device's clock | whole minutes, at most 840 either way | no |
| `ty` | Typed | a typed question's text | 40 characters, control characters out | no |
| `tr` | Retyped right | a typed question's spelling step | 1 or 0 | no |
| `rj` | Rejected tries | the texts a typed answer refused | at most 10, as JSON | no |
| `s` | Subject | `SUBJ.id` (the replay of a subject takes its rows only) | a word; none is `coral` | yes |
| `rk` | Rank | `app.js` `rankOf`, else `core.js` `unitRankOf` | a word; none is the subject's rank | yes |
| `tn` | Taxon shown | `app.js` `unitName` when a unit's id is not its name | 80 characters | no |
| `ta` | Taxon answered | as Taxon shown | 80 characters | no |
| `sp` | Species shown | `app.js` `speciesShown` | 300 characters | no |
| `pa` | Photo answered | a Find the X's photo tapped | as Photos | no |
| `cv` | Content version | `quiz.js` `cvField` (`app.js` `contentVer`, `core.js` `contentVersion`) | `c` and up to 15 a-z or 0-9 | no |
| `cx` | Context | `quiz.js` `cxField` (`core.js` `ctxOf`): the app build, the subject's rules version, the record format | each field that checks (`core.js` `ctxRec`), then the script's `VERSION` as `v`, as JSON; written for every answer, one sent without `cx` included | no |
| `sl` | Context | the question's selection record: `quiz.js` `selPlan` (or `model.js` `shadowDraw` on the ordinary draw) when it is planned, `pd` added by `recordAnswer` (below, "Context") | `core.js` `selCheck`, as `s` in the Context after `v`; left out whole when a key fails or it passes 805 characters | no |
| `of` | Offered | `core.js` `offerOf` (`recordAnswer`, `winkAnswer`): every stimulus shown, with its role | `core.js` `offerRec`, as JSON: at most 12 items, a unit or a photo 80 characters, the cell 2,000; blank when one item fails | no |

A surprise card's entry (`winkAnswer`) has no `e`, `th`, `sc`, `nw` or typed fields; no reader counts it (`core.js`
`winkRow`, `winkEntry`). `tests/anslog.js` imitates the rows `logAnswers_` writes.

### Context

What produced the answer (the decision: [Context and Offered columns](../decisions/2026-11-27-answers-context-offered-columns.md)).
One JSON object, its keys in this order, each present only when it holds a value that checks:

| Key | What | Made by | The sheet keeps |
| --- | --- | --- | --- |
| `b` | the app build that recorded the answer | `sync.js` `appVer` ("<build>-<hash>": the deploy's build number, then `app.js`'s content hash; none on a copy never deployed) | 1 to 40 of A-Z, a-z, 0-9, `.`, `_`, `-` |
| `r` | the rules version of the answer's subject the device scored it under | `core.js` `rvOf` (`RVS`, `FISH_RVS`, `SEASLUG_RVS`; rule D5) | a whole number, 0 to 99,999 |
| `f` | the record format of the entry (below) | `core.js` `ANS_FMT` | a whole number, 0 to 99,999 |
| `v` | the script version that logged it | `Code.gs` `VERSION`, added by `context_`, never taken from the app | always |
| `s` | the answer's selection record: how its question was chosen (below) | the entry's `sl` | `core.js` `selCheck`: each key checked, an unknown one left out; none when the app sent none, or when a key fails, `v` or `r` is missing or it passes 805 characters (`SEL_MAX`: the record before `o`, 409 at its longest with the offers' marks, `o` at its longest and `vd` at its longest, each with its key) |

For example `{"b":"1234-ab12cd3","r":16,"f":1,"v":238}`.

**The selection record** `s` (REE-377; [docs/LEARNING.md "Selection in shadow"](../LEARNING.md#selection-in-shadow), the
design: [the note](../reviews/2026-12-02-selection-record-design.md) section 2): one JSON object, its keys in this order
(`core.js` `SEL_KEYS`), each present only when it holds a value. Made when the question is planned (`quiz.js` `selPlan`;
on the ordinary draw `model.js` `shadowDraw`, with the shadow selectors' choices), kept with the question (a kept question,
`pendRec`, included) and completed by its answer (`pd`, `recordAnswer`). Logged only: no score, replay, statistic or
reader takes it, so it has no rules version (rule D5) and no gate (an older script drops the unknown `sl`; the app needs
nothing back: rule D4).

| Key | What |
| --- | --- |
| `v` | the selection policy version (`model.js` `SEL_V`), raised whenever the served policy or a shadow selector changes; 6 where the value draw serves (`model.js` `SERVE` 2, built switched off: [docs/LEARNING.md "The value draw served"](../LEARNING.md#the-value-draw-served)), whose records carry `o` and `vd` as the question was planned, the offers it was served from and its pick, `o` with no Again (version 3, its pairs offered as duels); the custom quiz's too, its `o` holding only offers that ask a unit the player chose (its universe's sizes counted on those units) |
| `t` | the aim T at the player's level (`model.js` `aimP`), to 0.01 |
| `ta` | the temporary aim T', moved by the opening hold while it eases (`model.js` `shadowAim`), to 0.01 |
| `tb` | not sent: the bracket's target when a running balance moved it off the aim in force; the balance was cut before it was served (rule W27), and `selCheck` still keeps the key |
| `r` | the route that chose the question (`core.js` `SEL_ROUTES`): `draw` the ordinary draw; `open` a unit's first question (on one of the first cards, or due after its card); `again`; `duel` (one slipped into the quiz, or the Duel tab's); `findx` a Find the X; `exam` a mastery exam question or the ultimate exam's (its mode's `\|u` tells them apart); `comeback`; `custom` the custom quiz's draw |
| `pp` | the planned prediction for the photos, choices and format planned, to 0.01: from `v` 5 the prediction the answer will be scored with (`model.js` `planP`: the player state's chance while the subject's state is on and its model served, else the next); before it, and with no state, the scorer's expectation with the format's offset (`model.js` `plannedP`) |
| `pd` | the prediction as scored: the scorer's `e` with its format's offset (`core.js` `holdE`), to 0.01 |
| `wa` | an Again's waiting age: the answers since its mix-up was queued |
| `of` | the chances of the offers the bracket chose among, 6 at most, the first the one draw's own ([docs/LEARNING.md "The bracket"](../LEARNING.md#the-bracket)) |
| `g` | the offer generator's record, one text (`core.js` `genPack`, read back by `genRead`; `model.js` `genRec`; [the decision](../decisions/2026-12-07-selection-record-generator.md)), on the questions the bracket builds as several offers. Fields apart by a space, one entry an offer in `of`'s order: the generator's version (`model.js` `GEN_V`, raised whenever the way `photoSet` samples a question's offers changes; left out while it is 1, so a first field of 1 or 2 digits is the version and a text without one is version 1); each offer's observation as a 5-character tag, joined (`model.js` `obsTag`: a hash of its key, `p.o` else `p.f`; `tools/studies/ree395/selrecord.js` matches it against the unit's observations); each offer's share of the weight still left when it was drawn (its weight in `photoSet`'s draw, given the question's single-view and calibration coins, over the weights of the observations not yet drawn), its chance to be drawn then, by commas: each draw takes an offer by its weight among those left, so the chance of the offers in their order is the product of these shares, and the shares alone give the exact chance of the offers drawn, in their order or any, each share rounded on its own with no remainder taken by subtraction (Codex on #1830, comment 4831461931) (`tools/studies/ree395/selrecord.js` `setChance`, offline; one pass on the device); each offer's chance to be served given the offers (`model.js` `servedChances`: in a bracket the two mixed have `ph` and `1 - ph`, otherwise the one served has 1), by commas; each offer's photo memory for the player, one digit an offer, its colony's bucket (`core.js` `memBucket`: 0 new, 1 missed, shown and never right, 2 right once, 3 right twice or more); then `c` on a calibration question (rule L3's exploring share, `model.js` `CAL.RATE`). Chances to 4 significant digits, no leading 0 (the first rows, logged by the app of #1830, have 3; `genRead` reads both). One text rather than six keys: half the characters, for the answer's stored queue (`tools/answercost-budget.json`) |
| `bf` | why no offer was in the band around the aim: `hard`, `easy`, `gap` (none when one was) |
| `r0`, `s0` | when the baseline rule would have served an Again or a duel proposed before this question and not served: `r0` its route, `s0` its `[unit, chance]` when it was drawn. Without them the baseline's question is the first offer (`of`). |
| `sa`, `sb` | the shadow selectors' choices, `[unit, chance]` (route `draw` only) |
| `fb` | why selector B could not bracket: `one`, `near`, `hard`, `easy`, `gap` |
| `pl` | the pool's stamp: 8 characters of a hash of the units in play; on route `draw`, and on every record with `o` (then the units in play the offers read, the same list) |
| `ps`, `mt`, `md`, `fl`, `im` | the marks of the inputs the offers (`o`) read that the answer log does not hold (`model.js` `offerMarks`; [the decision](../decisions/2026-12-10-offer-inputs-logged.md)), on every record with `o`, so an offline replay can rebuild them (the tool: `tools/studies/ree395/offerreplay.js`): `ps` the pooled statistics the device held (`model.js` `statsStamp`: the photo ratings, the pairs, the units' offsets, the photos' time terms, the photo memory and the format offsets in force), `mt` the effective sets of the units met and ready the offers read (`model.js` `offerMetStamp`: the universe's units, the units met among those in play, the Again's sides; it names those sets, not the intro map and answer clock they come from, so two devices with the same sets and different intro maps have the same `mt`), `md` the served state model (none with no model), each 6 characters of a hash (`core.js` `selStamp`); `fl` the first-launch answer in force (`new`, `imr`, `know`; none before one); `im` 1 when the player said "I'm at IMR" and the subject's labels read it (the fish; none otherwise). With `cv` (the content), the Context's `b` and `r` and the records the replay of the log rebuilds, they name every input of the offers. About 55 characters an answer, 77 at most |
| `ck` | a comeback's clock (REE-517; [the decision](../decisions/2026-12-12-offer-replay-inputs-kept.md)): on a comeback's question, the time its offers read each unit's recall at (`model.js` `recallAt`, which `quiz.js` `answer` passes them), in ms since 1970, a whole number from 2026 to 2100 (`core.js` `CK_MIN`, `CK_MAX`); only beside `o` (`selCheck` leaves out a record with `ck` and no `o`). The logged time `t` is read at another moment, so without it a recall rounded into a chance can differ. 19 characters with its key; a comeback's record has no `sa`, `sb` or `fb`, so its longest stays within `SEL_MAX` (`tests/comebackclock.test.js`). The sheet keeps it from the script of REE-517; the app sends it from the build that adds it to `model.js` `offerTag` (after PR 10, #1920): a comeback's record with `o` and no `ck` was made by an app before it (its `b` says which) |
| `o` | the offers over the whole tree in shadow, one text (`core.js` `offPack`, read back by `offRead`; `model.js` `wholeOffers`; [docs/LEARNING.md "Offers over the whole tree"](../LEARNING.md#offers-over-the-whole-tree); [the decision](../decisions/2026-12-09-whole-tree-offers-shadow.md)), on every photo-quiz question but the custom quiz's and the ultimate exam's, made as it is answered (`quiz.js` `answer`, before the answer is scored): complete questions sampled over every unit met and in play and every format, with no unit drawn first. Seven fields apart by a space: the generator's version (`model.js` `OFFER_V`) then `s` when the chances are the player state's, `e` when they are today's scorer's (no state model served); the universe's size in each stratum, in `core.js` `OFF_S`'s order (`n` names, `a` Again, `d` duels, `f` Find the X, `t` typed), by commas; the offers, by commas, each its format (`0` to `3`: four names with that many look-alike traps; `a` an Again and `d` a duel, two names; `f` a Find the X; `t` typed), its unit's 5-character tag and its observation's (`model.js` `obsTag`), and for an Again or a duel the other unit's; their chances of a right answer, to 0.01, no leading 0; the spread of each chance's logit (the square root of the state's variance), to 0.01, or `-` for today's scorer; how many observations each one's was drawn among; each one's photo memory bucket (`core.js` `memBucket`), one digit an offer. An offer of a stratum of N cells that gives m offers was sampled with the chance m / N, its observation with 1 / its count. At most 12 offers (8 today) and 300 characters (`core.js` `OFF_MAX`); left out when the record with it would pass `SEL_MAX` |
| `vd` | what the value draw in shadow would have served of `o`'s offers, one text (`core.js` `vdPack`, read back by `vdRead`; `model.js` `valueDraw`, `valueTag`; [docs/LEARNING.md "The value draw, in shadow"](../LEARNING.md#the-value-draw-in-shadow); [the decision](../decisions/2026-12-11-value-draw-shadow.md)), on every record with `o`. Four fields apart by a space: the draw's version (`model.js` `VALUE_V`: 1, the fallback `one` served the offer of value nearest the aim; 2, it draws each offer of value by its value and its reach of the aim); the index in `o` of the offer it would have served; each of `o`'s offers' chance to be served given them, in `o`'s order, to 0.0001, no leading 0, by commas (they sum to 1 to that rounding); why it fell back, `one` (offers of value on one side of the aim only) or `nv` (no offer of value: no state served), `-` for the tilted draw. For example `1 3 .1204,.0003,0,.6113,.268,0,0,.0004 -`. At most 81 characters (`core.js` `VD_MAX`); left out when the record with it would pass `SEL_MAX`, before `o` is; the sheet leaves out a record whose `vd` has no `o` or not one chance for each of its offers |

For example `{"b":"1234-ab12cd3","r":16,"f":3,"v":263,"s":{"v":1,"t":0.85,"r":"draw","pp":0.77,"pd":0.78,"sa":["coral:genus:Montipora",0.81],"sb":["coral:genus:Porites",0.9],"pl":"k3x9a0b2"}}`.
A question the bracket built carries the generator's text after `of`, for example
`"of":[0.84,0.71,0.93],"g":"k3f9a01xzqp0c7d .412,.233,.181 .889,.111,0 010"` (about 50 characters added for three
offers). An answer of another game (live, a surprise card) has no `s`. A row with `f` 3 or more, logged by a script that keeps the
record, and no `s` means its question had none; a row logged before it (or `f` under 3) does not say. The build is the one that recorded the answer, not the one
that sent it (`av`, per request): an answer queued offline and sent after an update keeps its own. A live answer is
recorded when it is logged (`live.js` `liveFlush`), so its build is the one that logged it. Rows logged before the
column stay blank and are never filled in; from the script that added it every row has at least `v`, so a blank Context
means "logged before it" and `{"v":N}` alone an app that sent no Context.

### Offered

Every stimulus the question showed, with its role, one rule for every format (the decision, as for Context). One JSON list, in the order shown, each item `[role, unit, what]`
(`core.js` `offerOf`):

| Role | Item | What it is |
| --- | --- | --- |
| `t` | `[t, unit, photo]` | a photo of the unit asked, its file stem (a corallites hint seen included, one left closed not, as Photos) |
| `d` | `[d, unit, photo]` | a photo of another unit shown beside it as a choice: a Find the X's decoy tile |
| `a` | `[a, unit, form]` | the name asked: a Find the X's prompt |
| `c` | `[c, unit, form]` | a name offered as a choice, the right one included |
| `r` | `[r, class, names]` | a typed answer's option set, as a rule: every name the game knows for a unit of that class (its rank, then its kind of name when it has one: `genus`, `family`, `species:sci`) in the answer's content (`cv`; `quiz.js` `typeMatch`) |

The form a name showed in: `c` a common name, `s` a scientific one, then the other kind when the line under it showed
one too (`cs`, `sc`; `quiz.js` `nameForm`, by the buttons' own rule, `choiceSub`). A photo without a file id (an
iNaturalist candidate not downloaded yet) is there with an empty stem. Per format:

- **4 choices** (the photo quiz, the custom quiz, an exam, a comeback), **duel**, **Again**: `t` for each photo seen,
  then `c` for each name button (2 for a duel or an Again).
- **Find the X**: `a` (its label alone), then the four tiles in order, `t` for the unit asked's, `d` for the others.
- **Live**: `t` for each photo, then `c` for each choice, its label alone (`live.js` `liveName`).
- **Surprise card** (wink): `t` for its photo, then `c` for each of its four labels, its own text (`fish.json` wink).
- **Typed**: `t` for each photo seen, then one `r`.

For example, a Find the X: `[["a","f:Damselfishes","c"],["d","f:Wrasses","fi171204539"],["t","f:Damselfishes","fi40233250"],…]`.
The caps are sized for the long readable ids REE-311 point 9 plans (`subject:rank:Key`, at most 33 characters measured on
1,359 ids): a Find the X on such ids with 32-character photos takes about 330 characters. Logged only: no score, replay,
statistic or reader takes it, and the readers read the tab only up to Content version (`Code.gs` `READ_W`).

### Record formats

The record format `f` of the Context names the entry's keys and what each means (the table above). It is raised by one,
with its line here, whenever a key is added or removed or changes meaning, so a reader can tell a blank that means "not
recorded then" from one that means "none".

- **1** (script v239): the keys of the table above, `cx` and `of` the newest. The first format stamped: the
  rows before it carry none, their era read from the fields present.
- **2** (the subject's switch to the id scheme, REE-256): the unit fields (`g`, `a`, `ch`, a duel's `m`, the units of
  `of`) are spelt `subject:rank:Key` (`seaslug:genus:Chromodoris`). Per subject: `core.js` `ansFmtOf` gives 2 to a
  subject whose `SUBJECTS` entry says `renamed.scheme` (the sea slugs from step 6a, the fish from step 6b, the corals from step 6c) and `ANS_FMT` (1) to any other.
  A row's ids are told by their shape: the sheet logs a switched subject's answer in the scheme whoever sent it (an old
  app's are translated on receipt, and carry format 1) and reads a row logged before the switch (the old ids) as the
  scheme's, so both are read.
- **3** (`core.js` `SEL_FMT`, REE-377 step 2): format 2, and the Context's selection record `s` (above). `ansFmtOf` gives
  3 to every subject on the scheme (all three), `ANS_FMT` (1) to any other. From the script that keeps the record, a
  format-3 row without `s` is an answer whose question had no record (another game, a surprise card); a format-3 row
  logged by an older script lost it there (its `v` says which).

## The id and its deduplication

- Made once per answer on the device and kept with it until the sheet confirms it; sent as it is at every try.
- The sheet logs an id once: `freshAnswers_` reads the Id column once per send (under the script lock) and `newIds_`
  skips an id the tab has or one met earlier in the same send, compared on its first 20 characters. The flood caps count
  only the new ones, so a resend uses up nothing.
- The tab is unique by id, whatever the name: an anonymous send of an id a save already logged adds nothing. A sign-in
  moves the device's `~anon` rows to the name (`relabel_`), ids unchanged.
- The replay counts an id once (REE-351), whatever the tab holds (a hand edit, a restore): every replay reads a
  player's rows through `Code.gs` `onceById_` (the first row of an id in the tab's order), so its record, `ids` and row
  count `n` count it once, and `core.js` `replayProgress` skips a row whose id (`LOG_RID`, from `logRow` and `rowOf_`)
  that player's rows already met (rules version 16, fish 8, sea slugs 5: every device takes that replay once, rule
  D5). A row without one (the admin's `readAnswers` rows, a study's) counts as it comes. The
  device leaves out of the answers it replays on top those the replay names (`replay.ids`: the last 500, and every one
  from `pt`, the time of the oldest it queues).

## The acknowledgement

- A reply with `log: true` means that every answer of that send whose id the sheet takes (`core.js` `logIdOk`: a-z and
  0-9 only, as every id the app makes) is now in the tab, logged by it or before it. The device then drops from its
  queue those ids it sent in that request (`sync.js` `logAcked`), never an answer queued while the send was on its way.
- An entry whose id the sheet refuses (another id, or none) is never logged, so it stays queued (REE-351): sent again
  with the next sends, at most 3 in all (`REFUSED`), then dropped with an Events line (`sync` "answers whose id the
  sheet refuses, dropped after 3 sends: N"), never silently.
- Said by a save once its answers are written, even when the progress write then fails or is refused as stale (`save`
  or `stale` with `log`); by an anonymous send once logged. A capped send (`busy`), a refused code, a lock timeout or a failure before
  logging says no `log`: the queue keeps everything for the next try.
- No reply at all (a lost reply, a timeout, `server`): the fate is unknown. The queue keeps everything and the device
  asks for the replay of its whole log (`rv` 0, `SYNC.lg`) until a save carries those answers.
- A confirmed answer leaves the queue but stays on the device about 14 days (`reefid-acked`, signed in; `LOG0` keeps a
  device's answers until sign-in), and goes again, once, when the sheet answers at a new address, as a restored one
  does: the sheet's dedupe by id makes that resend add only what the restore lost ([sync.md](sync.md) "Confirmed
  answers kept").

## Adopting the replay (rule D9)

- A load or a save that says a rules version below the sheet's for that subject (`rv`, `rvs`; a structure stamp `sts`
  that differs counts too) gets `replay: {rv, n, rec, ids, fp, st}`. A request with no rules version gets none.
- The device adopts it once per rules version: its own queued answers not in `ids` are replayed on top under the same
  rules; then each unit's record is the log's (`core.js` `replayedOf`: the scorer's fields and the counts), with what
  the log cannot give kept from the device (`dd`, `dl`, `ro`, `cor`, an exam passed while the bar holds). A bar may go
  down. The version is then marked applied and the merge baseline becomes the replay (`replayBase`).
- Not adopted, and not marked: rules newer than the app knows (`rvOf`), a reset made since the request, a first-launch
  history that differs (`fp`), a queued answer older than the replay's last one (the next save logs it first), units not
  loaded yet. The next reply brings it again.
- So an answer the device scored, logged with its scoring record, replays to the state the device had: the test drives
  three answers through every stage and finds every field of the device's records unchanged by the adoption, but `u`
  (the scorer's count of the answers that moved a unit's bar, which the replay keeps for itself and nothing on the
  device reads). The adoption adds its marks `pm` and `rv`.

## How each sheet version trims an answer

- **The app sends every field** (rule D4): no gate trims the copy sent now. `pa`, `cv`, `cx` and `of` were each sent
  only from the sheet version that stored them (`PA_SHEET` 141, `CV_SHEET` 178, `CX_SHEET` and `OF_SHEET` v239), by
  a function of `core.js` that left the copy sent without them; the gate floor `SHEET_FLOOR` (`sync.js` `sheetV`, never
  below it) rose to 245 (REE-256), so each gate and that function were removed (rule W3, `tests/gates.test.js`). The queue
  is sent as it is, a save's and an anonymous send's. A new field above the floor adds its gate again, with such a trim,
  only when the app must know it was kept (below).
- **The sheet keeps what it knows**: `logAnswers_` reads only the keys of the table above and checks each; an unknown
  key, or an unknown key of the scoring record, is dropped without a gate. So a new field needs a gate only when the app
  must know it was kept. `sl` (the selection record) has none: a script before the one that keeps it drops it, and the
  row's Context `v` says which script logged it.
- **Older rows**: a column added later reads blank in the rows logged before it; every reader takes the columns by
  position and accepts a blank; a new column only ever goes at the end (`LOG`).

## The version signals

Four different signals meet in one answer, none of them a version of the answer itself:

1. **The sheet script's `VERSION`**, the `v` of every reply (rule D3): what the app reads as `sheetV`.
2. **The gates** `*_SHEET` (rule D4), with the floor `SHEET_FLOOR` (245): which fields the copy sent may carry; none is
   left above the floor.
3. **The rules versions** per subject (`core.js` `RVS`, `FISH_RVS`, `SEASLUG_RVS`; rule D5): the `rv` a request says and
   a replay carries, which decides whether a replay is sent and adopted.
4. **The content version** `cv` of each answer: the content its units were built from on the device. Logged only: the
   replay reads today's content from `main`, never the one `cv` names.

Beside them, `av` (the app's build, `sync.js` `appVer`) tells the sheet an app is old or behind (`oldApp_`, `behind_`);
the intake and the replay never read it. These feed REE-311 (a version per component). From script v239 each answer
also carries its own: the Context (above) records the build that made it, the rules version its device scored it under,
its record format and the script that logged it.

## Where the code breaks it

Each is pinned by a test named `GAP …` in `tests/answercontract.test.js` that passes on today's code:

- **The queue cap drops answers never sent.** Past 2,000 queued answers (a long time offline), `logAnswer` drops the
  oldest: "kept until the sheet confirms it" does not hold. Whether to change it waits for Pierre (the offline
  guarantee, REE-284's arbitration point).
- **The fixture writes what the sheet never does.** `tests/anslog.js` writes "I don't know" in Answered, which
  `logAnswers_` writes blank.
